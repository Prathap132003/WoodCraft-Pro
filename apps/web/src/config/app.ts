/**
 * Public app-download settings. The APK link always serves the newest GitHub
 * release asset named TripleDot-WoodCraft.apk (publish each new build as a
 * release with that file name). Override with VITE_ANDROID_APK_URL if needed.
 */
export const ANDROID_APK_URL =
  (import.meta.env.VITE_ANDROID_APK_URL as string | undefined) ||
  'https://github.com/Prathap132003/WoodCraft-Pro/releases/latest/download/TripleDot-WoodCraft.apk';

export const APP_VERSION_LABEL = (import.meta.env.VITE_ANDROID_APK_VERSION as string | undefined) || '0.2.0';
