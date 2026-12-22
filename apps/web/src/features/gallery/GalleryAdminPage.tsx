import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, ImagePlus, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { designSchema, z } from '@woodcraft/shared-validation';
import { queryKeys, toAppError, type Services } from '@woodcraft/shared-services';
import { formatINR } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { toast } from '@/stores/toast';
import { useAppMutation } from '@/hooks/useAppMutation';
import { Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState, Input, Modal, PageHeader, QueryState, Select, Textarea, cx } from '@/components/ui';

type Design = Awaited<ReturnType<Services['designs']['listAll']>>[number];
type Form = z.input<typeof designSchema>;

const MAX_BYTES = 10 * 1024 * 1024;

/** Downscales to max 1800px and re-encodes as JPEG so gallery pages stay fast. */
async function compress(file: File): Promise<{ body: Blob; type: string }> {
  if (file.size < 500 * 1024) return { body: file, type: file.type };
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.84));
  return blob ? { body: blob, type: 'image/jpeg' } : { body: file, type: file.type };
}

export function GalleryAdminPage() {
  const { t, i18n } = useTranslation();
  const [editing, setEditing] = useState<Design | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Design | null>(null);
  const designs = useQuery({ queryKey: [...queryKeys.designs.all, 'admin'], queryFn: () => services.designs.listAll() });
  const key = [queryKeys.designs.all];
  const togglePublish = useAppMutation((d: Design) => services.designs.update(d.id, { is_published: !d.is_published }), { invalidate: key, success: false });
  const remove = useAppMutation((d: Design) => services.designs.remove(d.id, d.image_paths), {
    invalidate: key,
    success: t('common.deletedSuccess'),
    onSuccess: () => setDeleting(null),
  });
  const ta = i18n.language === 'ta';

  return (
    <div className="animate-in">
      <PageHeader
        title={t('gallery.manage')}
        subtitle={t('designs.subtitle')}
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
            {t('gallery.add')}
          </Button>
        }
      />
      <QueryState query={designs} isEmpty={(d) => d.length === 0} empty={<Card><EmptyState title={t('gallery.empty')} action={<Button onClick={() => setEditing('new')}>{t('gallery.add')}</Button>} /></Card>}>
        {(rows) => (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((d) => {
              const cover = d.image_paths[0] ? services.designs.publicUrl(d.image_paths[0]) : null;
              return (
                <Card key={d.id} className="overflow-hidden">
                  <div className="relative aspect-[4/3] bg-beige">
                    {cover ? <img src={cover} alt="" loading="lazy" className="size-full object-cover" /> : <div className="wood size-full" />}
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <Badge tone={d.is_published ? 'success' : 'neutral'}>{d.is_published ? t('gallery.published') : t('gallery.hidden')}</Badge>
                      {d.is_demo && <Badge tone="warning">{t('common.demo')}</Badge>}
                    </div>
                    <span className="absolute bottom-3 right-3 rounded-full bg-wood/70 px-2.5 py-0.5 text-xs text-cream">{d.image_paths.length} 📷</span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-caramel">{ta ? d.category?.name_ta : d.category?.name_en}</p>
                    <p className="mt-0.5 font-semibold text-wood">{ta && d.title_ta ? d.title_ta : d.title}</p>
                    {d.price_estimate_min != null && (
                      <p className="text-sm text-muted">
                        {formatINR(d.price_estimate_min, { compact: true })}
                        {d.price_estimate_max != null && ` – ${formatINR(d.price_estimate_max, { compact: true })}`}
                      </p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(d)}>
                        {t('common.edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => togglePublish.mutate(d)}
                        aria-label={d.is_published ? t('gallery.hidden') : t('gallery.published')}
                        icon={d.is_published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      />
                      <Button size="sm" variant="ghost" onClick={() => setDeleting(d)} aria-label={t('common.delete')} icon={<Trash2 className="size-4 text-danger" />} />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>

      {editing && <DesignForm design={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        title={t('common.delete')}
        body={t('gallery.deleteConfirm')}
        confirmLabel={t('common.delete')}
        danger
        loading={remove.isPending}
      />
    </div>
  );
}

function DesignForm({ design, onClose }: { design: Design | null; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const businessId = useAuth((s) => s.profile!.business_id);
  const [uploading, setUploading] = useState(false);
  const categories = useQuery({ queryKey: queryKeys.designs.categories, queryFn: () => services.designs.categories() });
  // Images uploaded in this session but not saved yet – removed again on cancel.
  const [fresh, setFresh] = useState<string[]>([]);
  const form = useForm<Form, unknown, z.output<typeof designSchema>>({
    resolver: zodResolver(designSchema),
    defaultValues: design
      ? {
          category_id: design.category_id,
          title: design.title,
          title_ta: design.title_ta ?? '',
          description: design.description ?? '',
          description_ta: design.description_ta ?? '',
          dimensions: design.dimensions ?? '',
          material_info: design.material_info ?? '',
          price_estimate_min: design.price_estimate_min ?? '',
          price_estimate_max: design.price_estimate_max ?? '',
          is_published: design.is_published,
          image_paths: design.image_paths,
        }
      : { category_id: '', title: '', is_published: true, image_paths: [] },
  });
  const images = form.watch('image_paths') ?? [];
  const { errors } = form.formState;

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_BYTES * 2) {
        toast.error(`${file.name}: ${t('gallery.imageTooLarge')}`);
        continue;
      }
      try {
        const { body, type } = await compress(file);
        if (body.size > MAX_BYTES) throw new Error(t('gallery.imageTooLarge'));
        added.push(await services.designs.uploadImage(businessId, body, file.name, type));
      } catch (e) {
        toast.error(`${file.name}: ${toAppError(e).message}`);
      }
    }
    setFresh((f) => [...f, ...added]);
    form.setValue('image_paths', [...form.getValues('image_paths') ?? [], ...added].slice(0, 12), { shouldDirty: true });
    setUploading(false);
  };

  const removeImage = (path: string) => {
    form.setValue('image_paths', (form.getValues('image_paths') ?? []).filter((p) => p !== path), { shouldDirty: true });
    if (fresh.includes(path)) {
      void services.designs.removeImages([path]);
      setFresh((f) => f.filter((p) => p !== path));
    }
  };
  const makeCover = (path: string) => form.setValue('image_paths', [path, ...(form.getValues('image_paths') ?? []).filter((p) => p !== path)], { shouldDirty: true });

  const save = useAppMutation(
    async (v: z.output<typeof designSchema>) => {
      const result = design ? await services.designs.update(design.id, v) : await services.designs.create(v);
      // Images removed from an existing design are deleted from storage after a successful save.
      const removed = (design?.image_paths ?? []).filter((p) => !v.image_paths.includes(p));
      if (removed.length) await services.designs.removeImages(removed).catch(() => undefined);
      return result;
    },
    {
      invalidate: [queryKeys.designs.all],
      onSuccess: () => {
        setFresh([]);
        onClose();
      },
    },
  );

  const cancel = () => {
    if (fresh.length) void services.designs.removeImages(fresh);
    void qc.invalidateQueries({ queryKey: queryKeys.designs.all });
    onClose();
  };

  return (
    <Modal
      open
      onClose={cancel}
      size="lg"
      title={design ? t('gallery.edit') : t('gallery.add')}
      footer={
        <>
          <Button variant="secondary" onClick={cancel}>
            {t('common.cancel')}
          </Button>
          <Button loading={save.isPending} disabled={uploading} onClick={form.handleSubmit((v) => save.mutate(v))}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <span className="label">{t('gallery.images')}</span>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((p, i) => (
              <div key={p} className="group relative aspect-square overflow-hidden rounded-xl bg-beige">
                <img src={services.designs.publicUrl(p)} alt="" className="size-full object-cover" />
                {i === 0 ? (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-walnut px-2 py-0.5 text-[11px] text-cream">{t('gallery.cover')}</span>
                ) : (
                  <button type="button" onClick={() => makeCover(p)} className="absolute left-1.5 top-1.5 rounded-full bg-white/90 p-1 text-walnut" aria-label={t('gallery.makeCover')} title={t('gallery.makeCover')}>
                    <Star className="size-3.5" />
                  </button>
                )}
                <button type="button" onClick={() => removeImage(p)} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-danger" aria-label={t('gallery.removeImage')}>
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
            <label
              className={cx(
                'flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-center text-xs text-muted hover:border-caramel',
                (uploading || images.length >= 12) && 'pointer-events-none opacity-60',
              )}
            >
              <ImagePlus className="size-6 text-caramel" />
              {uploading ? t('gallery.uploading') : t('gallery.uploadImages')}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => void upload(e.target.files)} />
            </label>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t('gallery.category')}
            required
            placeholder="—"
            options={(categories.data ?? []).map((c) => ({ value: c.id, label: i18n.language === 'ta' ? c.name_ta : c.name_en }))}
            error={errors.category_id?.message}
            {...form.register('category_id')}
          />
          <div className="flex items-end pb-2">
            <Checkbox label={t('gallery.publish')} {...form.register('is_published')} />
          </div>
          <Input label={t('gallery.titleEn')} required error={errors.title?.message} {...form.register('title')} />
          <Input label={t('gallery.titleTa')} {...form.register('title_ta')} />
          <Textarea label={t('gallery.descriptionEn')} rows={3} {...form.register('description')} />
          <Textarea label={t('gallery.descriptionTa')} rows={3} {...form.register('description_ta')} />
          <Input label={t('gallery.dimensions')} placeholder="7 ft × 6 ft × 2 ft" {...form.register('dimensions')} />
          <Input label={t('gallery.material')} placeholder="BWP plywood, 1 mm laminate" {...form.register('material_info')} />
          <Input label={t('gallery.priceMin')} type="number" min={0} step="1000" error={errors.price_estimate_min?.message} {...form.register('price_estimate_min')} />
          <Input label={t('gallery.priceMax')} type="number" min={0} step="1000" error={errors.price_estimate_max?.message} {...form.register('price_estimate_max')} />
        </div>
      </div>
    </Modal>
  );
}
