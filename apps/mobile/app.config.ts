import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * APP_VARIANT: development | preview | production (set per EAS profile).
 * EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY are public values
 * baked into the bundle. Never put a service-role key here.
 */
const variant = process.env.APP_VARIANT ?? 'development';
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
// Plain-HTTP backends (a local Supabase on the LAN) are allowed only outside production.
const allowCleartext = variant !== 'production' && supabaseUrl.startsWith('http://');

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: variant === 'production' ? 'Triple Dot WoodCraft' : `Triple Dot WoodCraft (${variant})`,
  slug: 'woodcraft-pro',
  owner: 'prathap132003',
  scheme: 'woodcraftpro',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#FBF4EC',
  ios: {
    supportsTablet: true,
    bundleIdentifier: variant === 'production' ? 'com.woodcraftpro.app' : `com.woodcraftpro.app.${variant}`,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: variant === 'production' ? 'com.woodcraftpro.app' : `com.woodcraftpro.app.${variant}`,
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#F8EFE6',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Location is requested only while the app is in use; no background location.
    blockedPermissions: ['android.permission.ACCESS_BACKGROUND_LOCATION'],
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-secure-store',
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 260, backgroundColor: '#FBF4EC' },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Triple Dot WoodCraft uses your photos to attach reference and site pictures to projects.',
        cameraPermission: 'Triple Dot WoodCraft uses the camera to capture site and progress photos.',
        microphonePermission: false,
      },
    ],
    [
      'expo-location',
      { locationWhenInUsePermission: 'Triple Dot WoodCraft saves a site location only when you tap “Use current location”.' },
    ],
    [
      'expo-audio',
      { microphonePermission: 'Triple Dot WoodCraft records voice notes that you attach to projects.', recordAudioAndroid: true },
    ],
    ['expo-notifications', { color: '#B07A4A' }],
    ['expo-build-properties', { android: { usesCleartextTraffic: allowCleartext } }],
  ],
  experiments: { typedRoutes: false },
  extra: {
    variant,
    // Expo (EAS) project – used for cloud builds and push notification tokens.
    eas: { projectId: process.env.EAS_PROJECT_ID ?? 'ec1ef2e9-97aa-4778-9c11-9efaf4bb32d3' },
  },
});
