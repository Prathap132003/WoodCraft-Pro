/**
 * Public app-download settings. The Android APK link points at the latest
 * EAS build; override with VITE_ANDROID_APK_URL in Vercel without a code change.
 */
export const ANDROID_APK_URL =
  (import.meta.env.VITE_ANDROID_APK_URL as string | undefined) ||
  'https://expo.dev/artifacts/eas/C3hQ4brPAwtHar6MCUkE978ksrQmUOD0DPYKC77sn-s.apk';

export const APP_VERSION_LABEL = (import.meta.env.VITE_ANDROID_APK_VERSION as string | undefined) || '0.1';
