import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Downscales a photo to at most 1600px on the long side and re-encodes as
 * JPEG (≈200–500 KB) before upload. maxWidth/maxHeight also make the
 * decoder subsample huge camera images, which avoids OOM on low-RAM phones.
 */
export async function compressImage(uri: string): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri, { maxWidth: 1600, maxHeight: 1600 });
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
  return saved.uri;
}

export type PickResult = { uri: string; fileName: string }[];

/** Camera or gallery, with permission handling. Returns compressed JPEG uris. */
export async function pickPhotos(source: 'camera' | 'library'): Promise<PickResult | 'denied' | null> {
  const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return 'denied';
  const res =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.85 });
  if (res.canceled) return null;
  const out: PickResult = [];
  for (const [i, a] of res.assets.entries()) {
    const uri = await compressImage(a.uri);
    const base = (a.fileName ?? `photo-${Date.now()}-${i}`).replace(/\.\w+$/, '');
    out.push({ uri, fileName: `${base}.jpg` });
  }
  return out;
}
