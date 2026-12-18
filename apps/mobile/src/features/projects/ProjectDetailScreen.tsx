import { useEffect, useMemo, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { measurementItemSchema, milestoneSchema, z } from '@woodcraft/shared-validation';
import { queryKeys } from '@woodcraft/shared-services';
import { PROJECT_STATUSES, TASK_STATUSES } from '@woodcraft/shared-constants';
import { area, PROJECT_STATUS_FLOW, projectStage, toMillimetres, type LengthUnit } from '@woodcraft/business-rules';
import type { ProjectStatus, TaskStatus } from '@woodcraft/shared-types';
import { formatDate, formatLength, mapsLink, telLink, timeAgo, todayISO, whatsappLink, whatsappShareLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { pickPhotos } from '@/services/media';
import { useAppMutation, useMe, useOptions } from '@/hooks';
import { clearDraft, loadDraft, saveDraft } from '@/database/db';
import { toast } from '@/store/toast';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chips,
  Divider,
  EmptyState,
  Input,
  ListItem,
  Progress,
  QueryView,
  Row,
  Screen,
  Select,
  Sheet,
  StatusBadge,
  T,
  Toggle,
} from '@/components/ui';
import { FormInput, FormSelect } from '@/components/form';
import { colors, radius, space } from '@/theme';
import { useProjectOutbox } from './useProjectOutbox';

type Tab = 'timeline' | 'photos' | 'voice' | 'measurements' | 'milestones' | 'tasks';

export function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const me = useMe()!;
  const isTeam = me.role !== 'CUSTOMER';
  const isOwner = me.role === 'OWNER';
  const [tab, setTab] = useState<Tab>('timeline');
  const [statusOpen, setStatusOpen] = useState(false);
  const project = useQuery({ queryKey: queryKeys.projects.detail(id), queryFn: () => services.projects.get(id) });

  const setLocation = useAppMutation(
    async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error(t('mobile.permissionDenied'));
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      await services.projects.setSiteLocation(id, pos.coords.latitude, pos.coords.longitude);
    },
    { invalidate: [queryKeys.projects.detail(id)], success: t('mobile.locationSaved') },
  );

  const tabs: { value: Tab; label: string }[] = [
    { value: 'timeline', label: t('projects.timeline') },
    { value: 'photos', label: t('projects.photos') },
    ...(isTeam ? [{ value: 'voice' as const, label: t('mobile.voiceNotes') }] : []),
    { value: 'measurements', label: t('measurements.title') },
    { value: 'milestones', label: t('projects.milestones') },
    ...(isTeam ? [{ value: 'tasks' as const, label: t('projects.tasks') }] : []),
  ];

  return (
    <Screen edges={[]} onRefresh={() => void project.refetch()} refreshing={project.isRefetching}>
      <QueryView query={project}>
        {(p) => {
          const map = mapsLink(p.site_lat, p.site_lng, p.site_address);
          const share = whatsappShareLink(`${p.project_number} · ${p.title}\n${t('common.status')}: ${t(`enums.projectStatus.${p.status}`)} (${p.progress_percent}%)`);
          return (
            <>
              <Stack.Screen options={{ title: p.project_number }} />
              <Card>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <T variant="heading" style={{ flex: 1 }}>
                    {p.title}
                  </T>
                  <StatusBadge status={p.status} group="projectStatus" />
                </Row>
                <T variant="caption">{t(`enums.projectType.${p.project_type}`)}</T>
                <View style={{ marginTop: space.md }}>
                  <Progress value={p.progress_percent} />
                </View>
                <StageDots status={p.status} />
                {p.description ? <T style={{ marginTop: space.md }}>{p.description}</T> : null}
                <View style={{ marginTop: space.md, gap: 4 }}>
                  {p.expected_completion_date && (
                    <T variant="caption">
                      {t('projects.expectedCompletion')}: {formatDate(p.expected_completion_date, i18n.language)}
                    </T>
                  )}
                  {p.site_address && <T variant="caption">{p.site_address}</T>}
                </View>
                <Row style={{ marginTop: space.md, flexWrap: 'wrap' }}>
                  {isTeam && <Button small variant="accent" icon="trending-up" title={t('projects.updateStatus')} onPress={() => setStatusOpen(true)} />}
                  {map && <Button small variant="secondary" icon="navigate-outline" title={t('common.openMap')} onPress={() => void Linking.openURL(map)} />}
                  {isTeam && <Button small variant="secondary" icon="locate-outline" title={t('mobile.useLocation')} loading={setLocation.isPending} onPress={() => setLocation.mutate(undefined)} />}
                  <Button small variant="ghost" icon="logo-whatsapp" title={t('common.share')} onPress={() => void Linking.openURL(share)} />
                </Row>
              </Card>

              {isTeam && p.customer && (
                <Card style={{ marginTop: space.md }}>
                  <Row>
                    <Avatar name={p.customer.full_name} />
                    <View style={{ flex: 1 }}>
                      <T variant="subheading">{p.customer.full_name}</T>
                      <T variant="caption">{p.customer.phone}</T>
                    </View>
                    {telLink(p.customer.phone) && <Button small variant="secondary" icon="call-outline" title="" onPress={() => void Linking.openURL(telLink(p.customer!.phone)!)} />}
                    {whatsappLink(p.customer.phone) && (
                      <Button small variant="whatsapp" icon="logo-whatsapp" title="" onPress={() => void Linking.openURL(whatsappLink(p.customer!.phone)!)} />
                    )}
                  </Row>
                </Card>
              )}

              <View style={{ marginTop: space.xl, marginBottom: space.md }}>
                <Chips value={tab} onChange={setTab} options={tabs} />
              </View>
              {tab === 'timeline' && <TimelineTab projectId={id} canPost={isTeam} />}
              {tab === 'photos' && <PhotosTab projectId={id} businessId={p.business_id} canUpload={isTeam} />}
              {tab === 'voice' && isTeam && <VoiceTab projectId={id} businessId={p.business_id} />}
              {tab === 'measurements' && <MeasurementsTab projectId={id} canEdit={isTeam} />}
              {tab === 'milestones' && <MilestonesTab projectId={id} canEdit={isOwner} />}
              {tab === 'tasks' && isTeam && <TasksTab projectId={id} />}

              {isTeam && (
                <StatusSheet open={statusOpen} onClose={() => setStatusOpen(false)} projectId={id} status={p.status} progress={p.progress_percent} isOwner={isOwner} />
              )}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function StageDots({ status }: { status: string }) {
  const { t } = useTranslation();
  const current = projectStage(status);
  if (status === 'CANCELLED') return null;
  return (
    <View style={styles.stages} accessibilityLabel={t(`enums.projectStatus.${status}`)}>
      {PROJECT_STATUS_FLOW.map((s, i) => (
        <View key={s} style={[styles.stage, { backgroundColor: i <= current ? colors.forest : colors.beige }]} />
      ))}
    </View>
  );
}

function PendingBadge() {
  const { t } = useTranslation();
  return <Badge tone="warning" label={t('sync.title')} />;
}

// ---------------------------------------------------------------------
function StatusSheet({ open, onClose, projectId, status, progress, isOwner }: { open: boolean; onClose: () => void; projectId: string; status: string; progress: number; isOwner: boolean }) {
  const { t } = useTranslation();
  const { submit } = useProjectOutbox(projectId);
  const [newStatus, setNewStatus] = useState(status);
  const [pct, setPct] = useState(String(progress));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setNewStatus(status);
      setPct(String(progress));
      setMessage('');
    }
  }, [open, status, progress]);

  const statuses = PROJECT_STATUSES.filter((s) => isOwner || !['APPROVED', 'CANCELLED'].includes(s));
  const save = async () => {
    const n = Number(pct);
    if (!Number.isInteger(n) || n < 0 || n > 100) return toast.error(t('validation.percent'));
    setBusy(true);
    try {
      await submit(
        { kind: 'PROJECT_STATUS', payload: { projectId, status: newStatus === status ? null : (newStatus as ProjectStatus), progress: n, message: message.trim() || null } },
        { label: `${t(`enums.projectStatus.${newStatus}`)} · ${n}%` },
      );
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('projects.updateStatus')}>
      <Select label={t('common.status')} value={newStatus} onChange={setNewStatus} options={statuses.map((s) => ({ value: s, label: t(`enums.projectStatus.${s}`) }))} />
      <Input label={`${t('projects.progress')} (%)`} value={pct} onChangeText={setPct} keyboardType="number-pad" maxLength={3} />
      <Input label={t('common.notes')} value={message} onChangeText={setMessage} multiline placeholder={t('projects.notePlaceholder')} />
      <Button title={t('common.save')} onPress={() => void save()} loading={busy} />
    </Sheet>
  );
}

// ---------------------------------------------------------------------
function TimelineTab({ projectId, canPost }: { projectId: string; canPost: boolean }) {
  const { t, i18n } = useTranslation();
  const me = useMe()!;
  const updates = useQuery({ queryKey: queryKeys.projects.updates(projectId), queryFn: () => services.projects.updates(projectId) });
  const { pending, submit } = useProjectOutbox(projectId);
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(true);
  const draftKey = `note:${projectId}`;

  useEffect(() => {
    void loadDraft<string>(me.id, draftKey).then((d) => d && setMessage(d));
  }, [me.id, draftKey]);
  useEffect(() => {
    const h = setTimeout(() => void (message ? saveDraft(me.id, draftKey, message) : clearDraft(me.id, draftKey)), 400);
    return () => clearTimeout(h);
  }, [message, me.id, draftKey]);

  const post = async () => {
    const text = message.trim();
    if (!text) return;
    setMessage('');
    await clearDraft(me.id, draftKey);
    await submit({ kind: 'PROJECT_NOTE', payload: { projectId, message: text, visible } }, { label: text.slice(0, 60) });
    void updates.refetch();
  };

  const queued = pending.filter((p) => p.kind === 'PROJECT_NOTE' || p.kind === 'PROJECT_STATUS');
  return (
    <>
      {canPost && (
        <Card style={{ marginBottom: space.md }}>
          <Input value={message} onChangeText={setMessage} multiline placeholder={t('projects.notePlaceholder')} accessibilityLabel={t('projects.addNote')} />
          <Toggle label={t('projects.visibleToCustomer')} value={visible} onChange={setVisible} />
          <Button title={t('projects.addNote')} icon="send" onPress={() => void post()} disabled={!message.trim()} />
        </Card>
      )}
      {queued.map((q) => (
        <Card key={q.op_id} style={{ marginBottom: space.sm, opacity: 0.8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T style={{ flex: 1 }}>{q.label}</T>
            <PendingBadge />
          </Row>
        </Card>
      ))}
      <Card>
        <QueryView query={updates} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('projects.noUpdates')} icon="time-outline" />}>
          {(rows) =>
            rows.map((u, i) => (
              <View key={u.id}>
                {i > 0 && <Divider />}
                <View style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.md }}>
                  <Avatar name={u.author?.full_name} size={34} />
                  <View style={{ flex: 1 }}>
                    <T variant="caption">
                      {u.author?.full_name} · {timeAgo(u.created_at, i18n.language)}
                      {canPost && !u.is_customer_visible ? ` · ${t('projects.internalOnly')}` : ''}
                    </T>
                    {u.new_status && u.old_status !== u.new_status ? (
                      <View style={{ marginTop: 4 }}>
                        <StatusBadge status={u.new_status} group="projectStatus" />
                      </View>
                    ) : null}
                    <T style={{ marginTop: 4 }}>{u.message}</T>
                  </View>
                </View>
              </View>
            ))
          }
        </QueryView>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------
function PhotosTab({ projectId, businessId, canUpload }: { projectId: string; businessId: string; canUpload: boolean }) {
  const { t } = useTranslation();
  const files = useQuery({ queryKey: queryKeys.projects.files(projectId), queryFn: () => services.projects.files(projectId) });
  const photos = useMemo(() => (files.data ?? []).filter((f) => f.kind === 'PHOTO'), [files.data]);
  const urls = useQuery({
    queryKey: ['project-file-urls', photos.map((p) => p.storage_path)],
    queryFn: () => services.files.signedUrls('project-files', photos.map((p) => p.storage_path)),
    enabled: photos.length > 0,
    staleTime: 30 * 60_000,
  });
  const { pending, submit } = useProjectOutbox(projectId);
  const queued = pending.filter((p) => p.kind === 'PROJECT_FILE' && p.file_uri && !p.file_uri.endsWith('.m4a'));
  const [visible, setVisible] = useState(true);
  const [stage, setStage] = useState<'REFERENCE' | 'PROGRESS' | 'COMPLETION'>('PROGRESS');
  const [busy, setBusy] = useState(false);

  const add = async (source: 'camera' | 'library') => {
    setBusy(true);
    try {
      const picked = await pickPhotos(source);
      if (picked === 'denied') return toast.error(t('mobile.permissionDenied'));
      if (!picked) return;
      for (const p of picked) {
        await submit(
          { kind: 'PROJECT_FILE', payload: { projectId, businessId, fileName: p.fileName, mimeType: 'image/jpeg', fileKind: 'PHOTO', stage, visible, caption: null } },
          { fileUri: p.uri, label: p.fileName },
        );
      }
      void files.refetch();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {canUpload && (
        <Card style={{ marginBottom: space.md }}>
          <Chips
            value={stage}
            onChange={setStage}
            options={(['REFERENCE', 'PROGRESS', 'COMPLETION'] as const).map((s) => ({ value: s, label: s === 'REFERENCE' ? t('enquiries.referencePhotos') : s === 'PROGRESS' ? t('projects.progress') : t('enums.projectStatus.COMPLETED') }))}
          />
          <Toggle label={t('projects.visibleToCustomer')} value={visible} onChange={setVisible} />
          <Row>
            <Button style={{ flex: 1 }} icon="camera" title={t('mobile.takePhoto')} loading={busy} onPress={() => void add('camera')} />
            <Button style={{ flex: 1 }} variant="secondary" icon="images-outline" title={t('mobile.chooseFromGallery')} disabled={busy} onPress={() => void add('library')} />
          </Row>
        </Card>
      )}
      <QueryView query={files} isEmpty={() => photos.length === 0 && queued.length === 0} empty={<EmptyState icon="camera-outline" />}>
        {() => (
          <View style={styles.grid}>
            {queued.map((q) => (
              <View key={q.op_id} style={styles.tile}>
                <Image source={{ uri: q.file_uri! }} style={styles.img} />
                <View style={styles.tileBadge}>
                  <Ionicons name="cloud-upload-outline" size={14} color={colors.white} />
                </View>
              </View>
            ))}
            {photos.map((f) => (
              <Pressable key={f.id} style={styles.tile} onPress={() => urls.data?.[f.storage_path] && void Linking.openURL(urls.data[f.storage_path]!)} accessibilityRole="imagebutton" accessibilityLabel={f.caption ?? f.file_name}>
                {urls.data?.[f.storage_path] ? <Image source={{ uri: urls.data[f.storage_path] }} style={styles.img} /> : null}
                {canUpload && !f.is_customer_visible && (
                  <View style={[styles.tileBadge, { backgroundColor: colors.wood }]}>
                    <Ionicons name="eye-off-outline" size={14} color={colors.white} />
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}
      </QueryView>
    </>
  );
}

// ---------------------------------------------------------------------
function VoicePlayer({ uri, label }: { uri: string; label: string }) {
  const { t } = useTranslation();
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  return (
    <ListItem
      left={<Ionicons name="mic-outline" size={22} color={colors.walnut} />}
      title={label}
      subtitle={status.duration ? `${Math.round(status.currentTime)}s / ${Math.round(status.duration)}s` : undefined}
      right={
        <Button
          small
          variant="secondary"
          icon={status.playing ? 'pause' : 'play'}
          title={status.playing ? t('mobile.pause') : t('mobile.play')}
          onPress={() => {
            if (status.playing) player.pause();
            else {
              if (status.didJustFinish || (status.duration && status.currentTime >= status.duration)) void player.seekTo(0);
              player.play();
            }
          }}
        />
      }
    />
  );
}

function VoiceTab({ projectId, businessId }: { projectId: string; businessId: string }) {
  const { t, i18n } = useTranslation();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const files = useQuery({ queryKey: queryKeys.projects.files(projectId), queryFn: () => services.projects.files(projectId) });
  const notes = useMemo(() => (files.data ?? []).filter((f) => f.kind === 'VOICE_NOTE'), [files.data]);
  const urls = useQuery({
    queryKey: ['voice-urls', notes.map((n) => n.storage_path)],
    queryFn: () => services.files.signedUrls('project-files', notes.map((n) => n.storage_path)),
    enabled: notes.length > 0,
    staleTime: 30 * 60_000,
  });
  const { pending, submit } = useProjectOutbox(projectId);
  const queued = pending.filter((p) => p.kind === 'PROJECT_FILE' && p.file_uri?.endsWith('.m4a'));

  const start = async () => {
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) return toast.error(t('mobile.permissionDenied'));
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };
  const stop = async () => {
    await recorder.stop();
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
    const uri = recorder.uri;
    if (!uri) return;
    const name = `voice-${new Date().toISOString().replace(/[:.]/g, '-')}.m4a`;
    await submit(
      { kind: 'PROJECT_FILE', payload: { projectId, businessId, fileName: name, mimeType: 'audio/mp4', fileKind: 'VOICE_NOTE', stage: 'PROGRESS', visible: false, caption: null } },
      { fileUri: uri, label: name },
    );
    void files.refetch();
  };

  return (
    <>
      <Card style={{ marginBottom: space.md, alignItems: 'center', gap: space.md }}>
        <Pressable
          onPress={() => void (state.isRecording ? stop() : start())}
          accessibilityRole="button"
          accessibilityLabel={state.isRecording ? t('mobile.stopRecording') : t('mobile.recordVoice')}
          style={[styles.mic, state.isRecording && { backgroundColor: colors.danger }]}
        >
          <Ionicons name={state.isRecording ? 'stop' : 'mic'} size={34} color={colors.white} />
        </Pressable>
        <T variant="subheading">
          {state.isRecording ? t('mobile.recording', { seconds: Math.floor(state.durationMillis / 1000) }) : t('mobile.recordVoice')}
        </T>
      </Card>
      <Card>
        {queued.map((q) => (
          <ListItem key={q.op_id} left={<Ionicons name="cloud-upload-outline" size={22} color={colors.warning} />} title={q.label ?? ''} right={<PendingBadge />} />
        ))}
        <QueryView query={files} isEmpty={() => notes.length === 0 && queued.length === 0} empty={<EmptyState icon="mic-outline" />}>
          {() =>
            notes.map((n) =>
              urls.data?.[n.storage_path] ? <VoicePlayer key={n.id} uri={urls.data[n.storage_path]!} label={timeAgo(n.created_at, i18n.language)} /> : null,
            )
          }
        </QueryView>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------
type ItemForm = z.input<typeof measurementItemSchema>;
const NEW_SHEET = '__new__';

function MeasurementsTab({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const { t, i18n } = useTranslation();
  const me = useMe()!;
  const opts = useOptions();
  const [unit, setUnit] = useState<LengthUnit>('ft');
  const [areaUnit, setAreaUnit] = useState<'sqft' | 'sqm'>('sqft');
  const [open, setOpen] = useState(false);
  const [sheetId, setSheetId] = useState<string>(NEW_SHEET);
  const [sheetTitle, setSheetTitle] = useState('Site measurement');
  const data = useQuery({ queryKey: queryKeys.measurements.byProject(projectId), queryFn: () => services.measurements.byProject(projectId) });
  const { pending, submit } = useProjectOutbox(projectId);
  const queued = pending.filter((p) => p.kind === 'MEASUREMENT_ITEM');
  const draftKey = `measurement:${projectId}`;
  const form = useForm<ItemForm, unknown, z.output<typeof measurementItemSchema>>({
    resolver: zodResolver(measurementItemSchema),
    defaultValues: { unit: 'ft', category: 'DOOR', quantity: 1, item_name: '', room: '', width: undefined, height: undefined, depth: '', thickness: '', notes: '' },
  });

  // Restore and continuously save the in-progress item (survives app kills).
  useEffect(() => {
    if (!open) return;
    void loadDraft<ItemForm>(me.id, draftKey).then((d) => d && form.reset(d));
    const sub = form.watch((v) => void saveDraft(me.id, draftKey, v));
    return () => sub.unsubscribe();
  }, [open, me.id, draftKey, form]);

  const w = Number(form.watch('width'));
  const h = Number(form.watch('height'));
  const q = Number(form.watch('quantity')) || 1;
  const inUnit = form.watch('unit') as LengthUnit;
  const preview = w > 0 && h > 0 ? `${area(toMillimetres(w, inUnit), toMillimetres(h, inUnit), q, 'sqft')} sq ft · ${area(toMillimetres(w, inUnit), toMillimetres(h, inUnit), q, 'sqm', 3)} m²` : '—';

  const save = form.handleSubmit(async (v) => {
    const sheetOpId = globalThis.crypto.randomUUID();
    await submit(
      {
        kind: 'MEASUREMENT_ITEM',
        payload: {
          projectId,
          measurementId: sheetId === NEW_SHEET ? null : sheetId,
          sheet: sheetId === NEW_SHEET ? { opId: sheetOpId, title: sheetTitle.trim() || 'Site measurement', taken_on: todayISO() } : null,
          item: v,
        },
      },
      { label: `${v.room ? `${v.room} · ` : ''}${v.item_name} ${v.width}×${v.height} ${v.unit}` },
    );
    await clearDraft(me.id, draftKey);
    form.reset({ unit: v.unit, category: v.category, quantity: 1, room: v.room ?? '', item_name: '', width: undefined, height: undefined, depth: '', thickness: '', notes: '' });
    void data.refetch();
    // Further items in this session go to the sheet that was just created.
    const sheets = await services.measurements.byProject(projectId).catch(() => null);
    const created = sheets?.find((s) => s.client_op_id === sheetOpId);
    if (created) setSheetId(created.id);
  });

  return (
    <>
      <Card style={{ marginBottom: space.md }}>
        <T variant="label" style={{ marginBottom: 6 }}>
          {t('measurements.displayUnit')}
        </T>
        <Chips value={unit} onChange={setUnit} options={opts.lengthUnits.map((o) => ({ value: o.value as LengthUnit, label: o.value }))} />
        <View style={{ height: space.sm }} />
        <Chips
          value={areaUnit}
          onChange={setAreaUnit}
          options={[
            { value: 'sqft', label: t('measurements.units.sqft') },
            { value: 'sqm', label: t('measurements.units.sqm') },
          ]}
        />
        {canEdit && <Button style={{ marginTop: space.md }} icon="add" title={t('measurements.addItem')} onPress={() => setOpen(true)} />}
      </Card>

      {queued.map((q2) => (
        <Card key={q2.op_id} style={{ marginBottom: space.sm }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T style={{ flex: 1 }}>{q2.label}</T>
            <PendingBadge />
          </Row>
          {q2.status !== 'pending' && <T variant="caption" color={colors.danger}>{q2.last_error}</T>}
        </Card>
      ))}

      <QueryView query={data} isEmpty={(d) => d.length === 0 && queued.length === 0} empty={<EmptyState icon="resize-outline" title={t('measurements.empty')} />}>
        {(sheets) =>
          sheets.map((m) => {
            const total = m.items.reduce((s, it) => s + area(it.width_mm, it.height_mm, it.quantity, areaUnit, 6), 0);
            return (
              <Card key={m.id} style={{ marginBottom: space.md }}>
                <T variant="subheading">{m.title}</T>
                <T variant="caption">
                  {formatDate(m.taken_on, i18n.language)} · {m.author?.full_name ?? ''}
                </T>
                {m.items.map((it) => (
                  <View key={it.id} style={{ paddingVertical: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, marginTop: space.sm }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <T variant="label" style={{ flex: 1 }}>
                        {it.room ? `${it.room} · ` : ''}
                        {it.item_name}
                      </T>
                      <T variant="caption">×{it.quantity}</T>
                    </Row>
                    <T variant="caption">
                      {t(`enums.measurementCategory.${it.category}`)} · {formatLength(it.width_mm, unit)} × {formatLength(it.height_mm, unit)}
                      {it.depth_mm ? ` × ${formatLength(it.depth_mm, unit)}` : ''}
                    </T>
                    <T variant="caption" color={colors.forest}>
                      {area(it.width_mm, it.height_mm, it.quantity, areaUnit)} {areaUnit === 'sqft' ? 'sq ft' : 'm²'}
                    </T>
                  </View>
                ))}
                <T variant="label" style={{ marginTop: space.sm, textAlign: 'right' }}>
                  {t('measurements.totalArea')}: {total.toFixed(2)} {areaUnit === 'sqft' ? 'sq ft' : 'm²'}
                </T>
              </Card>
            );
          })
        }
      </QueryView>

      <Sheet open={open} onClose={() => setOpen(false)} title={t('measurements.addItem')}>
        <Select
          label={t('mobile.sheet')}
          value={sheetId}
          onChange={setSheetId}
          options={[{ value: NEW_SHEET, label: `+ ${t('mobile.newMeasurementSheet')}` }, ...(data.data ?? []).map((m) => ({ value: m.id, label: `${m.title} · ${m.taken_on}` }))]}
        />
        {sheetId === NEW_SHEET && <Input label={t('measurements.title')} value={sheetTitle} onChangeText={setSheetTitle} />}
        <FormInput control={form.control} name="room" label={t('measurements.room')} />
        <FormInput control={form.control} name="item_name" label={t('measurements.itemName')} required />
        <FormSelect control={form.control} name="category" label={t('measurements.category')} options={opts.measurementCategories} />
        <FormSelect control={form.control} name="unit" label={t('measurements.unit')} options={opts.lengthUnits} />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="width" label={t('measurements.width')} keyboardType="decimal-pad" required />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="height" label={t('measurements.height')} keyboardType="decimal-pad" required />
          </View>
        </Row>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="depth" label={t('measurements.depth')} keyboardType="decimal-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="quantity" label={t('measurements.quantity')} keyboardType="number-pad" />
          </View>
        </Row>
        <View style={styles.preview}>
          <T variant="caption">{t('measurements.area')}</T>
          <T variant="subheading">{preview}</T>
        </View>
        <Button title={t('common.save')} onPress={() => void save()} loading={form.formState.isSubmitting} />
      </Sheet>
    </>
  );
}

// ---------------------------------------------------------------------
function MilestonesTab({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const { t, i18n } = useTranslation();
  const milestones = useQuery({ queryKey: queryKeys.projects.milestones(projectId), queryFn: () => services.projects.milestones(projectId) });
  const key = [queryKeys.projects.milestones(projectId)];
  const form = useForm<z.input<typeof milestoneSchema>, unknown, z.output<typeof milestoneSchema>>({ resolver: zodResolver(milestoneSchema), defaultValues: { title: '', due_date: '' } });
  const add = useAppMutation((v: z.output<typeof milestoneSchema>) => services.projects.addMilestone(projectId, v, milestones.data?.length ?? 0), {
    invalidate: key,
    onSuccess: () => form.reset({ title: '', due_date: '' }),
  });
  const cycle = useAppMutation((m: { id: string; status: 'PENDING' | 'IN_PROGRESS' | 'DONE' }) => services.projects.setMilestoneStatus(m.id, m.status), { invalidate: key, success: false });
  const next = { PENDING: 'IN_PROGRESS', IN_PROGRESS: 'DONE', DONE: 'PENDING' } as const;
  return (
    <Card>
      <QueryView query={milestones} isEmpty={(d) => d.length === 0 && !canEdit} empty={<EmptyState icon="flag-outline" />}>
        {(rows) =>
          rows.map((m) => (
            <ListItem
              key={m.id}
              left={
                <Pressable
                  disabled={!canEdit}
                  onPress={() => cycle.mutate({ id: m.id, status: next[m.status] })}
                  accessibilityRole="button"
                  accessibilityLabel={m.status}
                  hitSlop={10}
                >
                  <Ionicons
                    name={m.status === 'DONE' ? 'checkmark-circle' : m.status === 'IN_PROGRESS' ? 'ellipse' : 'ellipse-outline'}
                    size={26}
                    color={m.status === 'DONE' ? colors.forest : m.status === 'IN_PROGRESS' ? colors.gold : colors.muted}
                  />
                </Pressable>
              }
              title={m.title}
              subtitle={m.due_date ? formatDate(m.due_date, i18n.language) : null}
            />
          ))
        }
      </QueryView>
      {canEdit && (
        <View style={{ marginTop: space.md }}>
          <FormInput control={form.control} name="title" label={t('projects.addMilestone')} />
          <FormInput control={form.control} name="due_date" label={`${t('projects.dueDate')} (YYYY-MM-DD)`} placeholder={todayISO()} />
          <Button title={t('common.add')} icon="add" loading={add.isPending} onPress={form.handleSubmit((v) => add.mutate(v))} />
        </View>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------
function TasksTab({ projectId }: { projectId: string }) {
  const { t, i18n } = useTranslation();
  const tasks = useQuery({ queryKey: queryKeys.projects.tasks(projectId), queryFn: () => services.projects.tasks(projectId) });
  const { submit } = useProjectOutbox(projectId);
  return (
    <Card>
      <QueryView query={tasks} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="checkbox-outline" />}>
        {(rows) =>
          rows.map((task, i) => (
            <View key={task.id}>
              {i > 0 && <Divider />}
              <View style={{ paddingVertical: space.md }}>
                <T variant="subheading">{task.title}</T>
                <T variant="caption">
                  {task.assignee?.full_name ?? '—'}
                  {task.due_date ? ` · ${formatDate(task.due_date, i18n.language)}` : ''}
                </T>
                <View style={{ marginTop: space.sm }}>
                  <Chips
                    value={task.status}
                    onChange={(s: TaskStatus) =>
                      void submit(
                        { kind: 'TASK_STATUS', payload: { taskId: task.id, status: s, expectedUpdatedAt: task.updated_at } },
                        { label: `${task.title} → ${t(`enums.taskStatus.${s}`)}` },
                      ).then(() => tasks.refetch())
                    }
                    options={TASK_STATUSES.map((s) => ({ value: s, label: t(`enums.taskStatus.${s}`) }))}
                  />
                </View>
              </View>
            </View>
          ))
        }
      </QueryView>
    </Card>
  );
}

const styles = StyleSheet.create({
  stages: { flexDirection: 'row', gap: 3, marginTop: space.sm },
  stage: { flex: 1, height: 4, borderRadius: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { width: '31.5%', aspectRatio: 1, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.beige },
  img: { width: '100%', height: '100%' },
  tileBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: colors.warning, borderRadius: 10, padding: 3 },
  mic: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.walnut, alignItems: 'center', justifyContent: 'center' },
  preview: { backgroundColor: colors.goldSoft, borderRadius: radius.md, padding: space.md, marginBottom: space.lg },
});
