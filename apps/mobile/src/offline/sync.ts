import { File } from 'expo-file-system';
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { AppState } from 'react-native';
import { toAppError } from '@woodcraft/shared-services';
import { services } from '@/services/supabase';
import { getDb } from '@/database/db';
import { refreshCounts, removeOp, useOutbox, type OutboxKind, type OutboxOp, type OutboxRow } from './outbox';

const MAX_ATTEMPTS = 6;
const backoffMs = (attempts: number) => Math.min(60 * 60_000, 2 ** attempts * 15_000);

/** Runs one queued operation. Every call is idempotent on op_id server-side. */
async function execute(row: OutboxRow): Promise<void> {
  const op = { kind: row.kind, payload: JSON.parse(row.payload) } as OutboxOp;
  switch (op.kind) {
    case 'PROJECT_NOTE':
      await services.projects.addNote(op.payload.projectId, op.payload.message, op.payload.visible, row.op_id);
      return;
    case 'PROJECT_STATUS':
      await services.projects.updateStatus(op.payload.projectId, {
        status: op.payload.status,
        progress: op.payload.progress,
        message: op.payload.message,
        clientOpId: row.op_id,
      });
      return;
    case 'MEASUREMENT_ITEM': {
      let measurementId = op.payload.measurementId;
      if (!measurementId && op.payload.sheet) {
        const sheet = await services.measurements.create(op.payload.projectId, {
          title: op.payload.sheet.title,
          taken_on: op.payload.sheet.taken_on,
          clientOpId: op.payload.sheet.opId,
        });
        measurementId = sheet.id;
      }
      if (!measurementId) throw new Error('Measurement sheet missing');
      await services.measurements.addItem(measurementId, op.payload.item, row.op_id);
      return;
    }
    case 'PROJECT_FILE': {
      if (!row.file_uri) throw new Error('File missing');
      const file = new File(row.file_uri);
      if (!file.exists) throw new Error('The local file was removed before it could be uploaded');
      const body = await file.arrayBuffer();
      await services.files.uploadProjectFile(op.payload.businessId, op.payload.projectId, body, {
        fileName: op.payload.fileName,
        mimeType: op.payload.mimeType,
        sizeBytes: body.byteLength,
        kind: op.payload.fileKind,
        stage: op.payload.stage,
        caption: op.payload.caption,
        isCustomerVisible: op.payload.visible,
        clientOpId: row.op_id,
      });
      return;
    }
    case 'TASK_STATUS':
      // Rejected with CONFLICT if the task changed on the server since it was read.
      await services.projects.setTaskStatus(op.payload.taskId, op.payload.status, op.payload.expectedUpdatedAt);
      return;
    case 'MATERIAL_REQUEST':
      await services.materialRequests.create(op.payload, row.op_id);
      return;
  }
}

let running: Promise<void> | null = null;
let onSynced: ((kinds: OutboxKind[]) => void) | null = null;

/** Called after any operation reaches the server, so screens can refetch. */
export function setSyncListener(fn: (kinds: OutboxKind[]) => void) {
  onSynced = fn;
}

export function processOutbox(userId: string | undefined): Promise<void> {
  if (!userId) return Promise.resolve();
  if (running) return running;
  running = (async () => {
    const net = await getNetworkStateAsync();
    if (net.isConnected === false) return;
    useOutbox.getState().set({ syncing: true });
    const done: OutboxKind[] = [];
    try {
      const db = await getDb();
      const rows = await db.getAllAsync<OutboxRow>(
        "SELECT * FROM outbox WHERE user_id = ? AND status = 'pending' AND next_attempt_at <= ? ORDER BY created_at",
        userId,
        Date.now(),
      );
      for (const row of rows) {
        try {
          await execute(row);
          await removeOp(row);
          done.push(row.kind);
        } catch (e) {
          const err = toAppError(e);
          if (err.code === 'NETWORK') break; // keep everything queued; try again when back online
          if (err.code === 'CONFLICT') {
            // Never overwrite newer server data: park it for the user to review.
            await db.runAsync("UPDATE outbox SET status = 'conflict', last_error = ? WHERE op_id = ?", err.message, row.op_id);
            continue;
          }
          const attempts = row.attempts + 1;
          await db.runAsync(
            'UPDATE outbox SET attempts = ?, next_attempt_at = ?, last_error = ?, status = ? WHERE op_id = ?',
            attempts,
            Date.now() + backoffMs(attempts),
            err.message,
            attempts >= MAX_ATTEMPTS || err.code === 'FORBIDDEN' || err.code === 'VALIDATION' ? 'failed' : 'pending',
            row.op_id,
          );
        }
      }
    } finally {
      useOutbox.getState().set({ syncing: false });
      await refreshCounts(userId);
      if (done.length) onSynced?.(done);
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Syncs on reconnect, on returning to the foreground, and every minute while open. */
export function startSyncLoop(userId: string): () => void {
  void refreshCounts(userId);
  void processOutbox(userId);
  const net = addNetworkStateListener((s) => {
    if (s.isConnected) void processOutbox(userId);
  });
  const app = AppState.addEventListener('change', (s) => {
    if (s === 'active') void processOutbox(userId);
  });
  const timer = setInterval(() => {
    if (AppState.currentState === 'active') void processOutbox(userId);
  }, 60_000);
  return () => {
    net.remove();
    app.remove();
    clearInterval(timer);
  };
}
