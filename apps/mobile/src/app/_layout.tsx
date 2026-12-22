import '@/services/polyfills';
import { useEffect } from 'react';
import { Stack, useRouter, useSegments, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppError, queryKeys } from '@woodcraft/shared-services';
import { i18n } from '@/services/i18n';
import { isConfigured } from '@/services/supabase';
import { homeFor, useAuth } from '@/store/auth';
import { Button, Toaster, EmptyState, Screen } from '@/components/ui';
import { OfflineBanner } from '@/components/OfflineBanner';
import { setSyncListener, startSyncLoop } from '@/offline/sync';
import { registerForPush, usePushNavigation } from '@/services/push';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof AppError && ['FORBIDDEN', 'NOT_FOUND', 'AUTH'].includes(error.code)) && count < 2,
    },
  },
});

function RootNavigator() {
  const { t } = useTranslation();
  const { status, profile, init } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const segments = useSegments();
  usePushNavigation(status === 'signed-in');

  useEffect(() => init(), [init]);
  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync();
    if (status === 'signed-out') qc.clear(); // no cached data across users on a shared phone
  }, [status, qc]);

  // Offline queue + push registration for the signed-in user.
  useEffect(() => {
    if (!profile) return;
    setSyncListener((kinds) => {
      if (kinds.includes('TASK_STATUS')) void qc.invalidateQueries({ queryKey: queryKeys.tasks.mine });
      void qc.invalidateQueries({ queryKey: queryKeys.projects.all });
      void qc.invalidateQueries({ queryKey: ['measurements'] });
      void qc.invalidateQueries({ queryKey: ['material-requests'] });
    });
    void registerForPush();
    return startSyncLoop(profile.id);
  }, [profile, qc]);

  // Explicit role-based routing after sign-in / sign-out. Relying only on the
  // protected-route guards could leave an empty screen while the stack swaps.
  const inAuth = segments[0] === '(auth)';
  const segs = segments as string[];
  const atRoot = segs.length === 0 || (segs.length === 1 && segs[0] === 'index');
  useEffect(() => {
    if (!isConfigured || status === 'loading') return;
    const id = setTimeout(() => {
      if (status === 'signed-in' && profile && (inAuth || atRoot)) router.replace(homeFor(profile.role));
      else if (status === 'signed-out' && !inAuth) router.replace('/login');
    }, 0);
    return () => clearTimeout(id);
  }, [status, profile, inAuth, atRoot, router]);

  if (!isConfigured) {
    return (
      <Screen>
        <EmptyState icon="settings-outline" title="Backend not configured" body="Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY and rebuild the app." />
      </Screen>
    );
  }
  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.wood }} />;

  const signedIn = status === 'signed-in' && !!profile;
  const role = profile?.role;

  return (
    <>
      <Stack
        screenOptions={{
          headerTintColor: colors.wood,
          headerStyle: { backgroundColor: colors.cream },
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.cream },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Protected guard={role === 'OWNER'}>
            <Stack.Screen name="owner" options={{ headerShown: false }} />
            <Stack.Screen name="customers/new" options={{ title: t('customers.add'), presentation: 'modal' }} />
            <Stack.Screen name="customers/[id]" options={{ title: t('customers.title') }} />
            <Stack.Screen name="projects/new" options={{ title: t('projects.new'), presentation: 'modal' }} />
            <Stack.Screen name="team" options={{ title: t('settings.team') }} />
          </Stack.Protected>
          <Stack.Protected guard={role === 'STAFF'}>
            <Stack.Screen name="staff" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={role === 'CUSTOMER'}>
            <Stack.Screen name="customer" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Screen name="projects/[id]" options={{ title: t('projects.title') }} />
          <Stack.Screen name="enquiries/new" options={{ title: t('enquiries.new'), presentation: 'modal' }} />
          <Stack.Screen name="enquiries/[id]" options={{ title: t('enquiries.title') }} />
          <Stack.Screen name="notifications" options={{ title: t('notifications.title') }} />
          <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
          <Stack.Screen name="sync" options={{ title: t('sync.title') }} />
          <Stack.Screen name="designs" options={{ title: t('designs.title') }} />
          <Stack.Screen name="search" options={{ title: t('common.search') }} />
        </Stack.Protected>
      </Stack>
      {signedIn && <OfflineBanner />}
    </>
  );
}

/** Shown instead of closing the app if a screen throws. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <Screen edges={['top', 'bottom']}>
      <EmptyState icon="warning-outline" title="Something went wrong" body={error.message} />
      <Button title="Try again" onPress={() => void retry()} />
    </Screen>
  );
}

export default function RootLayout() {
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <RootNavigator />
        <Toaster />
      </QueryClientProvider>
    </I18nextProvider>
  );
}
