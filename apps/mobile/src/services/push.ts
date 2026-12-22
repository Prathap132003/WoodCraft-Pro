import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { services } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/**
 * Asks for notification permission and stores this device's Expo push token
 * on the server (register_push_token re-binds a token to the current user,
 * which also handles token refresh and shared devices).
 * Returns false when push is unavailable (emulator, no EAS project id, denied).
 */
export async function registerForPush(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Triple Dot WoodCraft',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: '#B8955A',
      });
    }
    if (!Device.isDevice) return false;
    const pid = projectId();
    if (!pid) return false; // set EAS_PROJECT_ID at build time to enable remote push

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return false;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId: pid })).data;
    await services.notifications.registerPushToken(token, Platform.OS === 'ios' ? 'ios' : 'android', Device.modelName ?? undefined);
    return true;
  } catch (e) {
    console.warn('Push registration failed', e);
    return false;
  }
}

/**
 * Opens the related screen when the user taps a notification. Waits until
 * the user is signed in (the app may be cold-started by the tap) and never
 * lets a bad payload crash the app.
 */
export function usePushNavigation(ready: boolean) {
  const router = useRouter();
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || !lastResponse) return;
    const data = (lastResponse.notification.request.content.data ?? {}) as Record<string, unknown>;
    const id = setTimeout(() => {
      try {
        if (typeof data.project_id === 'string') router.push(`/projects/${data.project_id}`);
        else if (typeof data.enquiry_id === 'string') router.push(`/enquiries/${data.enquiry_id}`);
        else router.push('/notifications');
      } catch (e) {
        console.warn('Notification navigation failed', e);
      }
      void Notifications.clearLastNotificationResponseAsync?.();
    }, 300);
    return () => clearTimeout(id);
  }, [ready, lastResponse, router]);

  useEffect(() => {
    const tokenSub = Notifications.addPushTokenListener(() => void registerForPush());
    return () => tokenSub.remove();
  }, []);
}
