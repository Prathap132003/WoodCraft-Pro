import type { ReactNode } from 'react';
import { Image, ImageBackground, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { queryKeys } from '@woodcraft/shared-services';
import { services } from '@/services/supabase';
import { useMe } from '@/hooks';
import { homeFor } from '@/store/auth';
import { colors, radius, serif, shadow, space } from '@/theme';
import { IconButton, type IconName } from './ui';

export const LOGO_FULL = require('../../assets/logo-full.png');
export const LOGO_MARK = require('../../assets/logo-mark.png');
export const WOOD = require('../../assets/wood.jpg');
export const INTERIORS = {
  ownerHero: require('../../assets/interiors/m-owner-hero.jpg'),
  customerHero: require('../../assets/interiors/m-cust-hero.jpg'),
  promo: require('../../assets/interiors/m-promo.jpg'),
  living: require('../../assets/interiors/hero-living.jpg'),
  livingWide: require('../../assets/interiors/living-wide.jpg'),
};

export function NotificationBell() {
  const router = useRouter();
  const { t } = useTranslation();
  const unread = useQuery({ queryKey: queryKeys.notifications.unread, queryFn: () => services.notifications.unreadCount(), refetchInterval: 120_000 });
  return <IconButton icon="notifications-outline" color={colors.walnut} label={t('nav.notifications')} badge={unread.data ?? 0} onPress={() => router.push('/notifications')} />;
}

/** Hamburger · logo · bell – the header from the mobile mockups. */
export function BrandHeader() {
  const router = useRouter();
  const { t } = useTranslation();
  const me = useMe();
  return (
    <View style={styles.header}>
      <IconButton icon="menu" color={colors.walnut} label={t('mobile.more')} onPress={() => router.push(`${homeFor(me?.role)}/more` as never)} />
      <Image source={LOGO_FULL} style={styles.headerLogo} resizeMode="contain" accessibilityLabel="Triple Dot WoodCraft" />
      <NotificationBell />
    </View>
  );
}

/** Walnut wood-grain surface used for hero and overview cards. */
export function WoodCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ImageBackground source={WOOD} resizeMode="cover" style={[styles.wood, style]} imageStyle={{ borderRadius: radius.xl }}>
      {children}
    </ImageBackground>
  );
}

/** "▍MY PROJECTS          View All ›" section header. */
export function SectionTitle({ title, onViewAll }: { title: string; onViewAll?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionBar} />
      <Text style={styles.sectionText} accessibilityRole="header">
        {title.toUpperCase()}
      </Text>
      {onViewAll ? (
        <Pressable onPress={onViewAll} accessibilityRole="link" hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ color: colors.walnut, fontSize: 14 }}>{t('common.viewAll')}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.walnut} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Round beige icon badge. */
export function IconBadge({ icon, size = 48, dark }: { icon: IconName; size?: number; dark?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? colors.walnut : '#F1DEC6',
        borderWidth: 1,
        borderColor: dark ? '#7A4B2B' : '#E5C9A6',
      }}
    >
      <Ionicons name={icon} size={size * 0.46} color={dark ? colors.cream : colors.walnut} />
    </View>
  );
}

/** Pill button styles from the mockups (light on wood, outline on wood). */
export function PillButton({
  title,
  icon,
  onPress,
  variant = 'light',
  trailing,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'light' | 'outline' | 'dark' | 'whatsapp';
  trailing?: boolean;
}) {
  const v = {
    light: { bg: colors.cream, fg: colors.walnut, border: colors.cream },
    outline: { bg: 'transparent', fg: colors.cream, border: 'rgba(251,244,236,0.55)' },
    dark: { bg: colors.walnut, fg: colors.cream, border: colors.walnut },
    whatsapp: { bg: 'transparent', fg: colors.cream, border: 'rgba(120,200,150,0.8)' },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.pill, { backgroundColor: v.bg, borderColor: v.border }, pressed && { opacity: 0.85 }]}
    >
      {icon ? <Ionicons name={icon} size={18} color={variant === 'whatsapp' ? '#7CD39C' : v.fg} /> : null}
      <Text style={{ color: v.fg, fontWeight: '600', fontSize: 15 }} numberOfLines={1}>
        {title}
      </Text>
      {trailing ? <Ionicons name="chevron-forward" size={16} color={v.fg} /> : null}
    </Pressable>
  );
}

export const brandStyles = StyleSheet.create({
  heroTitle: { fontFamily: serif, fontSize: 30, fontWeight: '700', color: colors.cream, lineHeight: 36 },
  heroName: { fontFamily: serif, fontSize: 32, fontWeight: '700', color: '#E7C49A', lineHeight: 38 },
  heroBody: { color: 'rgba(251,244,236,0.85)', fontSize: 14, lineHeight: 20, marginTop: 6 },
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  headerLogo: { height: 64, width: 180 },
  wood: { borderRadius: radius.xl, overflow: 'hidden', ...shadow },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md, marginTop: space.xl },
  sectionBar: { width: 4, height: 20, borderRadius: 2, backgroundColor: colors.walnut },
  sectionText: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.wood, letterSpacing: 0.6 },
  pill: {
    minHeight: 46,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
