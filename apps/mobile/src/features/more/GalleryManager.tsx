import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { File } from 'expo-file-system';
import { designSchema, z } from '@woodcraft/shared-validation';
import { queryKeys, toAppError } from '@woodcraft/shared-services';
import { services } from '@/services/supabase';
import { pickPhotos } from '@/services/media';
import { useAppMutation, useMe } from '@/hooks';
import { toast } from '@/store/toast';
import { Button, Row, Sheet, T, Toggle } from '@/components/ui';
import { FormInput, FormSelect } from '@/components/form';
import { colors, radius, space } from '@/theme';

type Form = z.input<typeof designSchema>;

/** Owner: add a design with photos straight from the phone camera or gallery. */
export function AddDesignSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const me = useMe()!;
  const [photos, setPhotos] = useState<{ uri: string; fileName: string }[]>([]);
  const categories = useQuery({ queryKey: queryKeys.designs.categories, queryFn: () => services.designs.categories() });
  const form = useForm<Form, unknown, z.output<typeof designSchema>>({
    resolver: zodResolver(designSchema),
    defaultValues: { category_id: '', title: '', title_ta: '', price_estimate_min: '', price_estimate_max: '', dimensions: '', material_info: '', is_published: true, image_paths: [] },
  });
  const published = form.watch('is_published');

  const add = async (source: 'camera' | 'library') => {
    const picked = await pickPhotos(source);
    if (picked === 'denied') return toast.error(t('mobile.permissionDenied'));
    if (picked) setPhotos((p) => [...p, ...picked].slice(0, 12));
  };

  const save = useAppMutation(
    async (v: z.output<typeof designSchema>) => {
      const paths: string[] = [];
      try {
        for (const p of photos) {
          const body = await new File(p.uri).arrayBuffer();
          paths.push(await services.designs.uploadImage(me.business_id, body, p.fileName, 'image/jpeg'));
        }
        return await services.designs.create({ ...v, image_paths: paths });
      } catch (e) {
        await services.designs.removeImages(paths).catch(() => undefined);
        throw toAppError(e);
      }
    },
    {
      invalidate: [queryKeys.designs.all],
      onSuccess: () => {
        setPhotos([]);
        form.reset();
        onClose();
      },
    },
  );

  return (
    <Sheet open={open} onClose={onClose} title={t('gallery.add')}>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 560 }}>
        <T variant="label" style={{ marginBottom: 6 }}>
          {t('gallery.images')}
        </T>
        <Row style={{ marginBottom: space.md }}>
          <Button small variant="secondary" icon="camera-outline" title={t('mobile.takePhoto')} onPress={() => void add('camera')} />
          <Button small variant="secondary" icon="images-outline" title={t('mobile.chooseFromGallery')} onPress={() => void add('library')} />
        </Row>
        {photos.length > 0 && (
          <ScrollView horizontal contentContainerStyle={{ gap: space.sm, marginBottom: space.md }}>
            {photos.map((p, i) => (
              <View key={p.uri}>
                <Image source={{ uri: p.uri }} style={{ width: 86, height: 86, borderRadius: radius.sm }} />
                {i === 0 && (
                  <View style={{ position: 'absolute', left: 4, top: 4, backgroundColor: colors.walnut, borderRadius: 8, paddingHorizontal: 6 }}>
                    <T variant="caption" color={colors.cream}>
                      {t('gallery.cover')}
                    </T>
                  </View>
                )}
                <Pressable
                  onPress={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
                  accessibilityRole="button"
                  accessibilityLabel={t('gallery.removeImage')}
                  style={{ position: 'absolute', right: 2, top: 2, backgroundColor: colors.white, borderRadius: 12 }}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={22} color={colors.danger} />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}
        <FormSelect
          control={form.control}
          name="category_id"
          label={t('gallery.category')}
          required
          options={(categories.data ?? []).map((c) => ({ value: c.id, label: i18n.language === 'ta' ? c.name_ta : c.name_en }))}
        />
        <FormInput control={form.control} name="title" label={t('gallery.titleEn')} required />
        <FormInput control={form.control} name="title_ta" label={t('gallery.titleTa')} />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="price_estimate_min" label={t('gallery.priceMin')} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput control={form.control} name="price_estimate_max" label={t('gallery.priceMax')} keyboardType="numeric" />
          </View>
        </Row>
        <FormInput control={form.control} name="dimensions" label={t('gallery.dimensions')} />
        <FormInput control={form.control} name="material_info" label={t('gallery.material')} />
        <Toggle label={t('gallery.publish')} value={!!published} onChange={(v) => form.setValue('is_published', v)} />
        <Button title={t('common.save')} loading={save.isPending} onPress={form.handleSubmit((v) => save.mutate(v))} style={{ marginTop: space.md }} />
      </ScrollView>
    </Sheet>
  );
}

/** Owner actions under each design card: show/hide and delete. */
export function DesignOwnerActions({ id, published, imagePaths }: { id: string; published: boolean; imagePaths: string[] }) {
  const { t } = useTranslation();
  const toggle = useAppMutation(() => services.designs.update(id, { is_published: !published }), { invalidate: [queryKeys.designs.all], success: false });
  const remove = useAppMutation(() => services.designs.remove(id, imagePaths), { invalidate: [queryKeys.designs.all], success: t('common.deletedSuccess') });
  return (
    <Row style={{ marginTop: space.sm }}>
      <Button small variant="secondary" icon={published ? 'eye-off-outline' : 'eye-outline'} title={published ? t('gallery.hidden') : t('gallery.published')} loading={toggle.isPending} onPress={() => toggle.mutate(undefined)} />
      <Button
        small
        variant="ghost"
        icon="trash-outline"
        title={t('common.delete')}
        loading={remove.isPending}
        onPress={() =>
          Alert.alert(t('common.delete'), t('gallery.deleteConfirm'), [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('common.delete'), style: 'destructive', onPress: () => remove.mutate(undefined) },
          ])
        }
      />
    </Row>
  );
}
