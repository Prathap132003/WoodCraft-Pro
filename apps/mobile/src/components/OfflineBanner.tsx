import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useNetworkState } from 'expo-network';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOutbox } from '@/offline/outbox';
import { colors } from '@/theme';

/** Small floating pill: offline state and queued/failed uploads. Tap → sync screen. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const net = useNetworkState();
  const { pending, problems, syncing } = useOutbox();
  const offline = net.isConnected === false;
  if (!offline && pending === 0 && problems === 0) return null;

  const text = problems
    ? t('sync.problems', { count: problems })
    : offline
      ? t('common.offline')
      : syncing
        ? t('sync.syncing')
        : t('sync.pending', { count: pending });

  return (
    <Pressable
      onPress={() => router.push('/sync')}
      accessibilityRole="button"
      accessibilityLiveRegion="polite"
      style={[styles.pill, { bottom: insets.bottom + 72, backgroundColor: problems ? colors.danger : offline ? colors.wood : colors.forest }]}
    >
      <Ionicons name={offline ? 'cloud-offline-outline' : problems ? 'alert-circle-outline' : 'cloud-upload-outline'} size={16} color={colors.cream} />
      <Text style={styles.text} numberOfLines={2}>
        {text}
        {offline && pending ? ` · ${t('sync.pending', { count: pending })}` : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    elevation: 4,
  },
  text: { color: colors.cream, fontSize: 13, fontWeight: '600', flex: 1 },
});
