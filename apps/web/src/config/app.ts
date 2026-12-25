/**
 * Public app-download settings. The APK link always serves the newest GitHub
 * release asset named TripleDot-WoodCraft.apk (publish each new build as a
 * release with that file name). Override with VITE_ANDROID_APK_URL if needed.
 */
export const ANDROID_APK_URL =
  (import.meta.env.VITE_ANDROID_APK_URL as string | undefined) ||
  'https://github.com/Prathap132003/WoodCraft-Pro/releases/latest/download/TripleDot-WoodCraft.apk';

export const APP_VERSION_LABEL = (import.meta.env.VITE_ANDROID_APK_VERSION as string | undefined) || '0.2.0';

/**
 * Optional motion clips for the home page (e.g. generated in Higgsfield).
 * Put the files in apps/web/public/brand/video/ and set, for example,
 * VITE_HERO_VIDEO_URL=/brand/video/hero.mp4. When unset, photos are shown.
 */
export const HERO_VIDEO_URL = (import.meta.env.VITE_HERO_VIDEO_URL as string | undefined) || '';
export const SHOWREEL_VIDEO_URL = (import.meta.env.VITE_SHOWREEL_VIDEO_URL as string | undefined) || '';
