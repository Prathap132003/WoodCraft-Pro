import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  CheckCircle2,
  Circle,
  CircleDot,
  Eye,
  EyeOff,
  ImagePlus,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Ruler,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import {
  measurementItemSchema,
  measurementSchema,
  milestoneSchema,
  projectNoteSchema,
  projectStatusUpdateSchema,
  taskSchema,
  z,
} from '@woodcraft/shared-validation';
import { queryKeys, toAppError } from '@woodcraft/shared-services';
import { PROJECT_STATUSES, TASK_STATUSES } from '@woodcraft/shared-constants';
import { area, projectStage, PROJECT_STATUS_FLOW, toMillimetres, type LengthUnit } from '@woodcraft/business-rules';
import type { ProjectStatus, TaskStatus } from '@woodcraft/shared-types';
import { formatDate, formatINR, formatLength, mapsLink, telLink, timeAgo, todayISO, whatsappLink, whatsappShareLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { toast } from '@/stores/toast';
import { useAppMutation } from '@/hooks/useAppMutation';
import { useOptions } from '@/hooks/useLabels';
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Checkbox,
  DescriptionList,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  QueryState,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
  cx,
} from '@/components/ui';

type Mode = 'owner' | 'staff' | 'customer';
type TabKey = 'timeline' | 'milestones' | 'tasks' | 'photos' | 'measurements' | 'team';

export function ProjectDetailPage({ mode }: { mode: Mode }) {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<TabKey>('timeline');
  const [statusOpen, setStatusOpen] = useState(false);
  const project = useQuery({ queryKey: queryKeys.projects.detail(id), queryFn: () => services.projects.get(id) });
  const back = mode === 'owner' ? '/owner/projects' : mode === 'staff' ? '/staff' : '/customer';

  const tabs: { value: TabKey; label: string }[] = [
    { value: 'timeline', label: t('projects.timeline') },
    { value: 'milestones', label: t('projects.milestones') },
    ...(mode !== 'customer' ? [{ value: 'tasks' as const, label: t('projects.tasks') }] : []),
    { value: 'photos', label: t('projects.photos') },
    { value: 'measurements', label: t('measurements.title') },
    ...(mode === 'owner' ? [{ value: 'team' as const, label: t('projects.assignedStaff') }] : []),
  ];

  return (
    <QueryState query={project}>
      {(p) => {
        const share = whatsappShareLink(`${p.project_number} · ${p.title}\n${t('common.status')}: ${t(`enums.projectStatus.${p.status}`)} (${p.progress_percent}%)`);
        return (
          <div className="space-y-6 animate-in">
            <PageHeader
              back={back}
              title={p.title}
              subtitle={`${p.project_number} · ${t(`enums.projectType.${p.project_type}`)}`}
              actions={
                <>
                  {mode !== 'customer' && (
                    <Button variant="accent" onClick={() => setStatusOpen(true)}>
                      {t('projects.updateStatus')}
                    </Button>
                  )}
                  {mode === 'owner' && (
                    <ButtonLink to={`/owner/projects/${id}/edit`} variant="secondary" icon={<Pencil className="size-4" />}>
                      {t('common.edit')}
                    </ButtonLink>
                  )}
                  <a href={share} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium hover:border-gold">
                    <MessageCircle className="size-4" /> {t('common.share')}
                  </a>
                </>
              }
            />

            <StageTracker status={p.status} />

            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="space-y-6 p-6 lg:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={p.status} group="projectStatus" />
                  <div className="w-1/2">
                    <ProgressBar value={p.progress_percent} label={t('projects.progress')} />
                  </div>
                </div>
                {p.description && <p className="whitespace-pre-line leading-relaxed">{p.description}</p>}
                <DescriptionList
                  items={[
                    { label: t('projects.startDate'), value: p.start_date ? formatDate(p.start_date, i18n.language) : null },
                    { label: t('projects.expectedCompletion'), value: p.expected_completion_date ? formatDate(p.expected_completion_date, i18n.language) : null },
                    ...(p.actual_completion_date ? [{ label: t('projects.actualCompletion'), value: formatDate(p.actual_completion_date, i18n.language) }] : []),
                    ...(mode === 'owner' ? [{ label: t('projects.budget'), value: p.budget != null ? formatINR(p.budget) : null }] : []),
                    {
                      label: t('projects.siteAddress'),
                      value: p.site_address ? (
                        <a href={mapsLink(p.site_lat, p.site_lng, p.site_address)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-walnut">
                          <MapPin className="size-4" /> {p.site_address}
                        </a>
                      ) : null,
                    },
                  ]}
                />
              </Card>
              {mode !== 'customer' && p.customer && (
                <Card className="p-6">
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t('projects.customer')}</h3>
                  <div className="flex items-center gap-3">
                    <Avatar name={p.customer.full_name} size={44} />
                    <div>
                      <p className="font-medium">{p.customer.full_name}</p>
                      <p className="text-sm text-muted">{p.customer.phone}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    {telLink(p.customer.phone) && (
                      <a href={telLink(p.customer.phone)!} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm hover:border-gold">
                        <Phone className="size-4" /> {t('common.call')}
                      </a>
                    )}
                    {whatsappLink(p.customer.phone) && (
                      <a href={whatsappLink(p.customer.phone)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f7a4d] px-3 py-2 text-sm text-white">
                        <MessageCircle className="size-4" /> {t('common.whatsapp')}
                      </a>
                    )}
                  </div>
                </Card>
              )}
            </div>

            <div>
              <Tabs value={tab} onChange={setTab} tabs={tabs} />
            </div>
            {tab === 'timeline' && <TimelinePanel projectId={id} mode={mode} />}
            {tab === 'milestones' && <MilestonesPanel projectId={id} mode={mode} />}
            {tab === 'tasks' && mode !== 'customer' && <TasksPanel projectId={id} mode={mode} />}
            {tab === 'photos' && <PhotosPanel projectId={id} businessId={p.business_id} mode={mode} />}
            {tab === 'measurements' && <MeasurementsPanel projectId={id} mode={mode} />}
            {tab === 'team' && mode === 'owner' && <TeamPanel projectId={id} />}

            {mode !== 'customer' && (
              <StatusModal open={statusOpen} onClose={() => setStatusOpen(false)} projectId={id} status={p.status} progress={p.progress_percent} mode={mode} />
            )}
          </div>
        );
      }}
    </QueryState>
  );
}

function StageTracker({ status }: { status: string }) {
  const { t } = useTranslation();
  const current = projectStage(status);
  if (status === 'CANCELLED') return <Badge tone="danger">{t('enums.projectStatus.CANCELLED')}</Badge>;
  return (
    <ol className="flex gap-1 overflow-x-auto pb-1" aria-label={t('projects.progress')}>
      {PROJECT_STATUS_FLOW.map((s, i) => (
        <li key={s} className="min-w-24 flex-1" aria-current={i === current ? 'step' : undefined}>
          <div className={cx('h-1.5 rounded-full', i <= current ? 'bg-gradient-to-r from-gold to-forest' : 'bg-beige')} />
          <p className={cx('mt-1.5 truncate text-[11px]', i === current ? 'font-semibold text-walnut' : 'text-muted')}>{t(`enums.projectStatus.${s}`)}</p>
        </li>
      ))}
    </ol>
  );
}

function StatusModal({
  open,
  onClose,
  projectId,
  status,
  progress,
  mode,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  status: string;
  progress: number;
  mode: Mode;
}) {
  const { t } = useTranslation();
  const form = useForm<z.input<typeof projectStatusUpdateSchema>, unknown, z.output<typeof projectStatusUpdateSchema>>({
    resolver: zodResolver(projectStatusUpdateSchema),
    values: { status, progress, message: '', customer_visible: true },
  });
  const statuses = PROJECT_STATUSES.filter((s) => mode === 'owner' || !['APPROVED', 'CANCELLED'].includes(s));
  const save = useAppMutation(
    (v: z.output<typeof projectStatusUpdateSchema>) =>
      services.projects.updateStatus(projectId, {
        status: v.status === status ? null : (v.status as ProjectStatus),
        progress: v.progress,
        message: v.message,
        customerVisible: v.customer_visible,
      }),
    { invalidate: [queryKeys.projects.all, queryKeys.dashboard], onSuccess: onClose },
  );
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('projects.updateStatus')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button loading={save.isPending} onClick={form.handleSubmit((v) => save.mutate(v))}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select label={t('common.status')} options={statuses.map((s) => ({ value: s, label: t(`enums.projectStatus.${s}`) }))} {...form.register('status')} />
        <Input label={`${t('projects.progress')} (%)`} type="number" min={0} max={100} step={5} error={form.formState.errors.progress?.message} {...form.register('progress')} />
        <Textarea label={t('common.notes')} rows={3} placeholder={t('projects.notePlaceholder')} {...form.register('message')} />
        <Checkbox label={t('projects.visibleToCustomer')} {...form.register('customer_visible')} />
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------
function TimelinePanel({ projectId, mode }: { projectId: string; mode: Mode }) {
  const { t, i18n } = useTranslation();
  const updates = useQuery({ queryKey: queryKeys.projects.updates(projectId), queryFn: () => services.projects.updates(projectId) });
  const form = useForm<z.input<typeof projectNoteSchema>, unknown, z.output<typeof projectNoteSchema>>({
    resolver: zodResolver(projectNoteSchema),
    defaultValues: { message: '', is_customer_visible: true },
  });
  const add = useAppMutation((v: z.output<typeof projectNoteSchema>) => services.projects.addNote(projectId, v.message, v.is_customer_visible, crypto.randomUUID()), {
    invalidate: [queryKeys.projects.updates(projectId), queryKeys.projects.latestUpdates],
    success: false,
    onSuccess: () => form.reset({ message: '', is_customer_visible: true }),
  });

  return (
    <Card>
      {mode !== 'customer' && (
        <form onSubmit={form.handleSubmit((v) => add.mutate(v))} className="space-y-3 border-b border-line/70 p-5">
          <Textarea rows={2} aria-label={t('projects.addNote')} placeholder={t('projects.notePlaceholder')} error={form.formState.errors.message?.message} {...form.register('message')} />
          <div className="flex items-center justify-between">
            <Checkbox label={t('projects.visibleToCustomer')} {...form.register('is_customer_visible')} />
            <Button type="submit" size="sm" loading={add.isPending}>
              {t('projects.addNote')}
            </Button>
          </div>
        </form>
      )}
      <QueryState query={updates} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('projects.noUpdates')} />}>
        {(rows) => (
          <ol className="relative space-y-6 p-6 before:absolute before:bottom-6 before:left-[39px] before:top-6 before:w-px before:bg-line">
            {rows.map((u) => (
              <li key={u.id} className="relative flex gap-4">
                <Avatar name={u.author?.full_name} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-medium">{u.author?.full_name}</span>{' '}
                    <span className="text-muted">· {timeAgo(u.created_at, i18n.language)}</span>
                    {mode !== 'customer' && !u.is_customer_visible && (
                      <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted">
                        <EyeOff className="size-3" /> {t('projects.internalOnly')}
                      </span>
                    )}
                  </p>
                  {u.new_status && u.old_status !== u.new_status && (
                    <div className="mt-1">
                      <StatusBadge status={u.new_status} group="projectStatus" />
                    </div>
                  )}
                  <p className="mt-1 whitespace-pre-line text-[15px]">{u.message}</p>
                  {u.progress_percent != null && <p className="mt-1 text-xs text-muted">{t('projects.progress')}: {u.progress_percent}%</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </QueryState>
    </Card>
  );
}

// ---------------------------------------------------------------------
function MilestonesPanel({ projectId, mode }: { projectId: string; mode: Mode }) {
  const { t, i18n } = useTranslation();
  const milestones = useQuery({ queryKey: queryKeys.projects.milestones(projectId), queryFn: () => services.projects.milestones(projectId) });
  const form = useForm<z.input<typeof milestoneSchema>, unknown, z.output<typeof milestoneSchema>>({ resolver: zodResolver(milestoneSchema) });
  const key = [queryKeys.projects.milestones(projectId)];
  const add = useAppMutation((v: z.output<typeof milestoneSchema>) => services.projects.addMilestone(projectId, v, milestones.data?.length ?? 0), {
    invalidate: key,
    onSuccess: () => form.reset({ title: '', description: '', due_date: '' }),
  });
  const setStatus = useAppMutation((v: { id: string; status: 'PENDING' | 'IN_PROGRESS' | 'DONE' }) => services.projects.setMilestoneStatus(v.id, v.status), {
    invalidate: key,
    success: false,
  });
  const remove = useAppMutation((mid: string) => services.projects.deleteMilestone(mid), { invalidate: key, success: t('common.deletedSuccess') });
  const next = { PENDING: 'IN_PROGRESS', IN_PROGRESS: 'DONE', DONE: 'PENDING' } as const;

  return (
    <Card>
      <QueryState query={milestones} isEmpty={(d) => d.length === 0 && mode !== 'owner'} empty={<EmptyState />}>
        {(rows) => (
          <ul className="divide-y divide-line/70">
            {rows.map((m) => {
              const Icon = m.status === 'DONE' ? CheckCircle2 : m.status === 'IN_PROGRESS' ? CircleDot : Circle;
              return (
                <li key={m.id} className="flex items-center gap-4 px-5 py-4">
                  <button
                    disabled={mode !== 'owner'}
                    onClick={() => setStatus.mutate({ id: m.id, status: next[m.status] })}
                    className={cx('shrink-0', m.status === 'DONE' ? 'text-forest' : m.status === 'IN_PROGRESS' ? 'text-gold' : 'text-muted', mode === 'owner' && 'hover:scale-110')}
                    aria-label={m.status}
                  >
                    <Icon className="size-6" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cx('font-medium', m.status === 'DONE' && 'text-muted line-through')}>{m.title}</p>
                    {m.description && <p className="text-sm text-muted">{m.description}</p>}
                  </div>
                  {m.due_date && <span className="text-sm text-muted">{formatDate(m.due_date, i18n.language)}</span>}
                  {mode === 'owner' && (
                    <button onClick={() => remove.mutate(m.id)} className="rounded-lg p-1.5 text-muted hover:bg-danger-soft hover:text-danger" aria-label={t('common.delete')}>
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
      {mode === 'owner' && (
        <form onSubmit={form.handleSubmit((v) => add.mutate(v))} className="grid gap-3 border-t border-line/70 p-5 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <Input label={t('projects.addMilestone')} placeholder="e.g. Carcass fabrication" error={form.formState.errors.title?.message} {...form.register('title')} />
          <Input label={t('projects.dueDate')} type="date" {...form.register('due_date')} />
          <Button type="submit" loading={add.isPending} icon={<Plus className="size-4" />}>
            {t('common.add')}
          </Button>
        </form>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------
function TasksPanel({ projectId, mode }: { projectId: string; mode: Mode }) {
  const { t, i18n } = useTranslation();
  const tasks = useQuery({ queryKey: queryKeys.projects.tasks(projectId), queryFn: () => services.projects.tasks(projectId) });
  const team = useQuery({ queryKey: queryKeys.staff.team, queryFn: () => services.staff.team(), enabled: mode === 'owner' });
  const form = useForm<z.input<typeof taskSchema>, unknown, z.output<typeof taskSchema>>({ resolver: zodResolver(taskSchema), defaultValues: { priority: 'MEDIUM' } });
  const key = [queryKeys.projects.tasks(projectId), queryKeys.tasks.mine];
  const add = useAppMutation((v: z.output<typeof taskSchema>) => services.projects.addTask(projectId, v), {
    invalidate: key,
    onSuccess: () => form.reset({ title: '', priority: 'MEDIUM', assigned_to: '', due_date: '' }),
  });
  const setStatus = useAppMutation((v: { id: string; status: TaskStatus }) => services.projects.setTaskStatus(v.id, v.status), { invalidate: key, success: false });

  return (
    <Card>
      <QueryState query={tasks} isEmpty={(d) => d.length === 0 && mode !== 'owner'} empty={<EmptyState />}>
        {(rows) => (
          <ul className="divide-y divide-line/70">
            {rows.map((task) => (
              <li key={task.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className={cx('font-medium', task.status === 'DONE' && 'text-muted line-through')}>{task.title}</p>
                  <p className="text-sm text-muted">
                    {task.assignee?.full_name ?? '—'}
                    {task.due_date && ` · ${formatDate(task.due_date, i18n.language)}`} · {t(`projects.priorities.${task.priority}`)}
                  </p>
                </div>
                <select
                  value={task.status}
                  onChange={(e) => setStatus.mutate({ id: task.id, status: e.target.value as TaskStatus })}
                  className="h-9 rounded-lg border border-line bg-white px-2 text-sm"
                  aria-label={t('common.status')}
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {t(`enums.taskStatus.${s}`)}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      {mode === 'owner' && (
        <form onSubmit={form.handleSubmit((v) => add.mutate(v))} className="grid gap-3 border-t border-line/70 p-5 sm:grid-cols-2 lg:grid-cols-[1fr_200px_160px_140px_auto] lg:items-end">
          <Input label={t('projects.addTask')} error={form.formState.errors.title?.message} {...form.register('title')} />
          <Select
            label={t('projects.assignee')}
            placeholder="—"
            options={(team.data ?? []).filter((p) => p.role === 'STAFF').map((p) => ({ value: p.id, label: p.full_name }))}
            {...form.register('assigned_to')}
          />
          <Input label={t('projects.dueDate')} type="date" {...form.register('due_date')} />
          <Select
            label={t('projects.priority')}
            options={(['LOW', 'MEDIUM', 'HIGH'] as const).map((p) => ({ value: p, label: t(`projects.priorities.${p}`) }))}
            {...form.register('priority')}
          />
          <Button type="submit" loading={add.isPending} icon={<Plus className="size-4" />}>
            {t('common.add')}
          </Button>
        </form>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------
const MAX_UPLOAD = 15 * 1024 * 1024;

/** Downscales large photos in the browser before upload (JPEG, longest side 2000px). */
async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.size < 600 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', 0.82));
}

function PhotosPanel({ projectId, businessId, mode }: { projectId: string; businessId: string; mode: Mode }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [visible, setVisible] = useState(true);
  const files = useQuery({ queryKey: queryKeys.projects.files(projectId), queryFn: () => services.projects.files(projectId) });
  const photos = useMemo(() => (files.data ?? []).filter((f) => f.kind === 'PHOTO' || f.mime_type?.startsWith('image/')), [files.data]);
  const urls = useQuery({
    queryKey: ['project-file-urls', photos.map((p) => p.storage_path)],
    queryFn: () => services.files.signedUrls('project-files', photos.map((p) => p.storage_path)),
    enabled: photos.length > 0,
    staleTime: 30 * 60 * 1000,
  });

  const onFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setUploading(true);
    let ok = 0;
    for (const file of Array.from(list)) {
      if (file.size > MAX_UPLOAD) {
        toast.error(`${file.name} > 15 MB`);
        continue;
      }
      try {
        const body = await compressImage(file);
        const name = body === file ? file.name : file.name.replace(/\.\w+$/, '') + '.jpg';
        await services.files.uploadProjectFile(businessId, projectId, body, {
          fileName: name,
          mimeType: body === file ? file.type : 'image/jpeg',
          sizeBytes: body.size,
          kind: 'PHOTO',
          stage: 'PROGRESS',
          isCustomerVisible: visible,
          clientOpId: crypto.randomUUID(),
        });
        ok++;
      } catch (e) {
        toast.error(`${file.name}: ${toAppError(e).message}`);
      }
    }
    setUploading(false);
    if (ok) toast.success(`${ok} ✓`);
    await qc.invalidateQueries({ queryKey: queryKeys.projects.files(projectId) });
  };

  return (
    <Card>
      {mode !== 'customer' && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 p-5">
          <Checkbox label={t('projects.visibleToCustomer')} checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <label className={cx('inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-walnut px-4 text-sm font-medium text-cream hover:bg-wood', uploading && 'pointer-events-none opacity-60')}>
            {uploading ? <Camera className="size-4 animate-pulse" /> : <ImagePlus className="size-4" />}
            {t('projects.uploadPhotos')}
            <input type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={(e) => void onFiles(e.target.files)} />
          </label>
        </div>
      )}
      <QueryState query={files} isEmpty={() => photos.length === 0} empty={<EmptyState icon={<Camera className="size-6" />} />}>
        {() => (
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((f) => (
              <figure key={f.id} className="group relative overflow-hidden rounded-2xl bg-beige">
                <a href={urls.data?.[f.storage_path]} target="_blank" rel="noreferrer" className="block aspect-[4/3]">
                  {urls.data?.[f.storage_path] && <img src={urls.data[f.storage_path]} alt={f.caption ?? f.file_name} loading="lazy" className="size-full object-cover transition group-hover:scale-105" />}
                </a>
                {mode !== 'customer' && (
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 p-1 text-muted" title={f.is_customer_visible ? t('projects.visibleToCustomer') : t('projects.internalOnly')}>
                    {f.is_customer_visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </span>
                )}
              </figure>
            ))}
          </div>
        )}
      </QueryState>
    </Card>
  );
}

// ---------------------------------------------------------------------
function MeasurementsPanel({ projectId, mode }: { projectId: string; mode: Mode }) {
  const { t, i18n } = useTranslation();
  const opts = useOptions();
  const [displayUnit, setDisplayUnit] = useState<LengthUnit>('ft');
  const [areaUnit, setAreaUnit] = useState<'sqft' | 'sqm'>('sqft');
  const [addTo, setAddTo] = useState<string | null>(null);
  const data = useQuery({ queryKey: queryKeys.measurements.byProject(projectId), queryFn: () => services.measurements.byProject(projectId) });
  const key = [queryKeys.measurements.byProject(projectId)];

  const sheetForm = useForm<z.input<typeof measurementSchema>, unknown, z.output<typeof measurementSchema>>({
    resolver: zodResolver(measurementSchema),
    defaultValues: { title: 'Site measurement', taken_on: todayISO() },
  });
  const createSheet = useAppMutation((v: z.output<typeof measurementSchema>) => services.measurements.create(projectId, { ...v, clientOpId: crypto.randomUUID() }), {
    invalidate: key,
    onSuccess: (m) => setAddTo(m.id),
  });
  const removeItem = useAppMutation((id: string) => services.measurements.deleteItem(id), { invalidate: key, success: t('common.deletedSuccess') });

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <Select label={t('measurements.displayUnit')} value={displayUnit} onChange={(e) => setDisplayUnit(e.target.value as LengthUnit)} options={opts.lengthUnits} className="w-44" />
        <Select
          label={t('measurements.area')}
          value={areaUnit}
          onChange={(e) => setAreaUnit(e.target.value as 'sqft' | 'sqm')}
          options={[
            { value: 'sqft', label: t('measurements.units.sqft') },
            { value: 'sqm', label: t('measurements.units.sqm') },
          ]}
          className="w-44"
        />
        {mode !== 'customer' && (
          <form onSubmit={sheetForm.handleSubmit((v) => createSheet.mutate(v))} className="ml-auto flex flex-wrap items-end gap-2">
            <Input label={t('measurements.title')} {...sheetForm.register('title')} className="w-48" />
            <Input label={t('measurements.takenOn')} type="date" {...sheetForm.register('taken_on')} className="w-40" />
            <Button type="submit" loading={createSheet.isPending} icon={<Ruler className="size-4" />}>
              {t('measurements.add')}
            </Button>
          </form>
        )}
      </Card>

      <QueryState query={data} isEmpty={(d) => d.length === 0} empty={<Card><EmptyState icon={<Ruler className="size-6" />} title={t('measurements.empty')} /></Card>}>
        {(sheets) => (
          <div className="space-y-4">
            {sheets.map((m) => {
              const total = m.items.reduce((sum, it) => sum + area(it.width_mm, it.height_mm, it.quantity, areaUnit, 6), 0);
              return (
                <Card key={m.id}>
                  <CardHeader
                    title={m.title}
                    subtitle={`${formatDate(m.taken_on, i18n.language)} · ${m.author?.full_name ?? ''}`}
                    action={
                      mode !== 'customer' && (
                        <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => setAddTo(m.id)}>
                          {t('measurements.addItem')}
                        </Button>
                      )
                    }
                  />
                  {m.items.length === 0 ? (
                    <EmptyState title={t('measurements.empty')} />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[720px] text-sm">
                        <thead className="bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
                          <tr>
                            <th className="px-5 py-2.5">{t('measurements.room')}</th>
                            <th className="px-3 py-2.5">{t('measurements.itemName')}</th>
                            <th className="px-3 py-2.5">{t('measurements.width')}</th>
                            <th className="px-3 py-2.5">{t('measurements.height')}</th>
                            <th className="px-3 py-2.5">{t('measurements.depth')}</th>
                            <th className="px-3 py-2.5 text-right">{t('measurements.quantity')}</th>
                            <th className="px-3 py-2.5 text-right">{t('measurements.area')}</th>
                            <th className="px-3 py-2.5" />
                          </tr>
                        </thead>
                        <tbody>
                          {m.items.map((it) => (
                            <tr key={it.id} className="border-t border-line/60">
                              <td className="px-5 py-3 text-muted">{it.room ?? '—'}</td>
                              <td className="px-3 py-3">
                                <p className="font-medium">{it.item_name}</p>
                                <p className="text-xs text-muted">{t(`enums.measurementCategory.${it.category}`)}</p>
                              </td>
                              <td className="px-3 py-3 tabular-nums">{formatLength(it.width_mm, displayUnit)}</td>
                              <td className="px-3 py-3 tabular-nums">{formatLength(it.height_mm, displayUnit)}</td>
                              <td className="px-3 py-3 tabular-nums">{formatLength(it.depth_mm, displayUnit)}</td>
                              <td className="px-3 py-3 text-right tabular-nums">{it.quantity}</td>
                              <td className="px-3 py-3 text-right tabular-nums">
                                {area(it.width_mm, it.height_mm, it.quantity, areaUnit)} {areaUnit === 'sqft' ? 'sq ft' : 'm²'}
                              </td>
                              <td className="px-3 py-3 text-right">
                                {mode !== 'customer' && (
                                  <button onClick={() => removeItem.mutate(it.id)} className="rounded-lg p-1.5 text-muted hover:bg-danger-soft hover:text-danger" aria-label={t('common.delete')}>
                                    <Trash2 className="size-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-line bg-cream/40 font-semibold">
                            <td colSpan={6} className="px-5 py-3 text-right">
                              {t('measurements.totalArea')}
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums">
                              {total.toFixed(2)} {areaUnit === 'sqft' ? 'sq ft' : 'm²'}
                            </td>
                            <td />
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>

      {addTo && <MeasurementItemModal measurementId={addTo} projectId={projectId} onClose={() => setAddTo(null)} />}
    </div>
  );
}

function MeasurementItemModal({ measurementId, projectId, onClose }: { measurementId: string; projectId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const opts = useOptions();
  const form = useForm<z.input<typeof measurementItemSchema>, unknown, z.output<typeof measurementItemSchema>>({
    resolver: zodResolver(measurementItemSchema),
    defaultValues: { unit: 'ft', category: 'DOOR', quantity: 1 },
  });
  const w = Number(form.watch('width'));
  const h = Number(form.watch('height'));
  const q = Number(form.watch('quantity')) || 1;
  const unit = form.watch('unit') as LengthUnit;
  const preview =
    w > 0 && h > 0
      ? `${area(toMillimetres(w, unit), toMillimetres(h, unit), q, 'sqft')} sq ft · ${area(toMillimetres(w, unit), toMillimetres(h, unit), q, 'sqm', 3)} m²`
      : null;
  const add = useAppMutation((v: z.output<typeof measurementItemSchema>) => services.measurements.addItem(measurementId, v, crypto.randomUUID()), {
    invalidate: [queryKeys.measurements.byProject(projectId)],
    onSuccess: () => form.reset({ unit: form.getValues('unit'), category: form.getValues('category'), quantity: 1, room: form.getValues('room') }),
  });
  const { errors } = form.formState;

  return (
    <Modal
      open
      onClose={onClose}
      title={t('measurements.addItem')}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button loading={add.isPending} onClick={form.handleSubmit((v) => add.mutate(v))}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={t('measurements.room')} placeholder="Master bedroom" {...form.register('room')} />
        <Input label={t('measurements.itemName')} required error={errors.item_name?.message} {...form.register('item_name')} />
        <Select label={t('measurements.category')} options={opts.measurementCategories} {...form.register('category')} />
        <Select label={t('measurements.unit')} options={opts.lengthUnits} {...form.register('unit')} />
        <Input label={t('measurements.width')} type="number" step="any" min={0} inputMode="decimal" required error={errors.width?.message} {...form.register('width')} />
        <Input label={t('measurements.height')} type="number" step="any" min={0} inputMode="decimal" required error={errors.height?.message} {...form.register('height')} />
        <Input label={t('measurements.depth')} type="number" step="any" min={0} inputMode="decimal" error={errors.depth?.message} {...form.register('depth')} />
        <Input label={t('measurements.thickness')} type="number" step="any" min={0} inputMode="decimal" error={errors.thickness?.message} {...form.register('thickness')} />
        <Input label={t('measurements.quantity')} type="number" min={1} step={1} error={errors.quantity?.message} {...form.register('quantity')} />
        <div className="flex items-end">
          <p className="w-full rounded-xl bg-gold-soft px-4 py-3 text-sm">
            <span className="text-muted">{t('measurements.area')}: </span>
            <span className="font-semibold tabular-nums">{preview ?? '—'}</span>
          </p>
        </div>
        <Textarea className="sm:col-span-2" rows={2} label={t('common.notes')} {...form.register('notes')} />
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------
function TeamPanel({ projectId }: { projectId: string }) {
  const { t } = useTranslation();
  const [worker, setWorker] = useState('');
  const assigned = useQuery({ queryKey: queryKeys.projects.staff(projectId), queryFn: () => services.projects.assignedStaff(projectId) });
  const workers = useQuery({ queryKey: queryKeys.staff.all, queryFn: () => services.staff.workers() });
  const key = [queryKeys.projects.staff(projectId)];
  const assign = useAppMutation((id: string) => services.projects.assignWorker(projectId, id), { invalidate: key, onSuccess: () => setWorker('') });
  const unassign = useAppMutation((id: string) => services.projects.unassign(id), { invalidate: key });
  const assignedIds = new Set((assigned.data ?? []).map((a) => a.worker?.id));
  const available = (workers.data ?? []).filter((w) => w.is_active && !assignedIds.has(w.id));

  return (
    <Card>
      <QueryState query={assigned} isEmpty={(d) => d.length === 0} empty={<EmptyState />}>
        {(rows) => (
          <ul className="divide-y divide-line/70">
            {rows.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3.5">
                <Avatar name={a.worker?.full_name} />
                <div className="flex-1">
                  <p className="font-medium">{a.worker?.full_name}</p>
                  <p className="text-sm text-muted">
                    {a.worker?.trade}
                    {a.worker?.profile_id ? '' : ' · no app login'}
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => unassign.mutate(a.id)} icon={<UserMinus className="size-4" />}>
                  {t('projects.unassign')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <div className="flex flex-wrap items-end gap-2 border-t border-line/70 p-5">
        <Select
          className="min-w-60 flex-1"
          label={t('projects.assignStaff')}
          value={worker}
          onChange={(e) => setWorker(e.target.value)}
          placeholder="—"
          options={available.map((w) => ({ value: w.id, label: `${w.full_name} · ${w.trade}` }))}
        />
        <Button disabled={!worker} loading={assign.isPending} onClick={() => assign.mutate(worker)} icon={<UserPlus className="size-4" />}>
          {t('projects.assignStaff')}
        </Button>
      </div>
    </Card>
  );
}
