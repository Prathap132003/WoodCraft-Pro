import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getNetworkStateAsync } from 'expo-network';
import { enqueue, listOutbox, useOutbox, type OutboxOp, type OutboxRow } from '@/offline/outbox';
import { processOutbox } from '@/offline/sync';
import { useMe } from '@/hooks';
import { toast } from '@/store/toast';

/**
 * Queue-first writes for field work: the operation is stored on the phone,
 * then sent immediately if online. Returns the not-yet-synced ops for this
 * project so screens can show them as "pending".
 */
export function useProjectOutbox(projectId: string) {
  const me = useMe()!;
  const { t } = useTranslation();
  const pendingCount = useOutbox((s) => s.pending + s.problems);
  const [pending, setPending] = useState<OutboxRow[]>([]);

  const reload = useCallback(async () => {
    const rows = await listOutbox(me.id);
    setPending(
      rows.filter((r) => {
        const p = JSON.parse(r.payload) as { projectId?: string; project_id?: string };
        return (p.projectId ?? p.project_id) === projectId;
      }),
    );
  }, [me.id, projectId]);

  useEffect(() => {
    void reload();
  }, [reload, pendingCount]);

  const submit = useCallback(
    async (op: OutboxOp, opts: { label?: string; fileUri?: string } = {}) => {
      await enqueue(me.id, op, opts);
      const net = await getNetworkStateAsync();
      if (net.isConnected === false) toast.info(t('sync.queued'));
      await processOutbox(me.id);
      await reload();
    },
    [me.id, reload, t],
  );

  return { pending, submit, reload };
}
