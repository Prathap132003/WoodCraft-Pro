import { create } from 'zustand';
import { Directory, File, Paths } from 'expo-file-system';
import type { MeasurementItemValues, MaterialRequestValues } from '@woodcraft/shared-validation';
import type { ProjectStatus, TaskStatus } from '@woodcraft/shared-types';
import { getDb } from '@/database/db';

/** Every queued write carries a unique op id that the server uses for idempotency. */
export type OutboxOp =
  | { kind: 'PROJECT_NOTE'; payload: { projectId: string; message: string; visible: boolean } }
  | { kind: 'PROJECT_STATUS'; payload: { projectId: string; status: ProjectStatus | null; progress: number | null; message: string | null } }
  | {
      kind: 'MEASUREMENT_ITEM';
      payload: {
        projectId: string;
        measurementId: string | null;
        sheet: { opId: string; title: string; taken_on: string } | null;
        item: MeasurementItemValues;
      };
    }
  | {
      kind: 'PROJECT_FILE';
      payload: {
        projectId: string;
        businessId: string;
        fileName: string;
        mimeType: string;
        fileKind: 'PHOTO' | 'VOICE_NOTE';
        stage: 'REFERENCE' | 'PROGRESS' | 'COMPLETION';
        visible: boolean;
        caption: string | null;
      };
    }
  | { kind: 'TASK_STATUS'; payload: { taskId: string; status: TaskStatus; expectedUpdatedAt: string } }
  | { kind: 'MATERIAL_REQUEST'; payload: MaterialRequestValues };

export type OutboxKind = OutboxOp['kind'];

export interface OutboxRow {
  op_id: string;
  user_id: string;
  kind: OutboxKind;
  payload: string;
  file_uri: string | null;
  label: string | null;
  status: 'pending' | 'failed' | 'conflict';
  attempts: number;
  next_attempt_at: number;
  last_error: string | null;
  created_at: number;
}

/** Counts for the offline banner / sync screen. */
export const useOutbox = create<{ pending: number; problems: number; syncing: boolean; set: (p: Partial<{ pending: number; problems: number; syncing: boolean }>) => void }>(
  (set) => ({ pending: 0, problems: 0, syncing: false, set: (p) => set(p) }),
);

export async function refreshCounts(userId: string | undefined) {
  if (!userId) return useOutbox.getState().set({ pending: 0, problems: 0 });
  const db = await getDb();
  const rows = await db.getAllAsync<{ status: string; n: number }>(
    'SELECT status, COUNT(*) AS n FROM outbox WHERE user_id = ? GROUP BY status',
    userId,
  );
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n]));
  useOutbox.getState().set({ pending: by.pending ?? 0, problems: (by.failed ?? 0) + (by.conflict ?? 0) });
}

const outboxDir = () => {
  const dir = new Directory(Paths.document, 'outbox');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
};

/**
 * Queues a write. Attached files are copied into the app's document
 * directory first, so they survive cache clean-ups until uploaded.
 */
export async function enqueue(userId: string, op: OutboxOp, opts: { label?: string; fileUri?: string; opId?: string } = {}) {
  const opId = opts.opId ?? globalThis.crypto.randomUUID();
  let storedUri: string | null = null;
  if (opts.fileUri) {
    const src = new File(opts.fileUri);
    const ext = src.name.includes('.') ? src.name.slice(src.name.lastIndexOf('.')) : '';
    const dest = new File(outboxDir(), `${opId}${ext}`);
    src.copy(dest);
    storedUri = dest.uri;
  }
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO outbox (op_id, user_id, kind, payload, file_uri, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    opId,
    userId,
    op.kind,
    JSON.stringify(op.payload),
    storedUri,
    opts.label ?? null,
    Date.now(),
  );
  await refreshCounts(userId);
  return opId;
}

export async function listOutbox(userId: string): Promise<OutboxRow[]> {
  const db = await getDb();
  return db.getAllAsync<OutboxRow>('SELECT * FROM outbox WHERE user_id = ? ORDER BY created_at', userId);
}

export async function removeOp(row: OutboxRow) {
  const db = await getDb();
  await db.runAsync('DELETE FROM outbox WHERE op_id = ?', row.op_id);
  if (row.file_uri) {
    try {
      const f = new File(row.file_uri);
      if (f.exists) f.delete();
    } catch {
      /* file already gone */
    }
  }
  await refreshCounts(row.user_id);
}

export async function retryOp(row: OutboxRow) {
  const db = await getDb();
  await db.runAsync("UPDATE outbox SET status = 'pending', attempts = 0, next_attempt_at = 0, last_error = NULL WHERE op_id = ?", row.op_id);
  await refreshCounts(row.user_id);
}
