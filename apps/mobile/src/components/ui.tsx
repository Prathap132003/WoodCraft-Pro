import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { STATUS_TONE, type Tone } from '@woodcraft/shared-constants';
import { initials } from '@woodcraft/shared-utils';
import { colors, radius, serif, shadow, space, tones, TOUCH } from '@/theme';
import { useToasts } from '@/store/toast';

export type IconName = keyof typeof Ionicons.glyphMap;

// ---------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------
export function T({
  children,
  variant = 'body',
  style,
  numberOfLines,
  color,
}: {
  children: ReactNode;
  variant?: 'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'label' | 'eyebrow';
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  color?: string;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[styles[variant], color ? { color } : null, style]}
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
    >
      {children}
    </Text>
  );
}

// ---------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------
/** Scrollable screen with pull-to-refresh and keyboard handling. */
export function Screen({
  children,
  onRefresh,
  refreshing = false,
  scroll = true,
  edges = ['top'],
  contentStyle,
}: {
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.screenContent, contentStyle]}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} colors={[colors.walnut]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, right }: { title: string; subtitle?: string | null; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <T variant="title">{title}</T>
        {subtitle ? <T variant="caption" style={{ marginTop: 2 }}>{subtitle}</T> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <View style={styles.sectionHead}>
        <T variant="eyebrow">{title}</T>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Row({ children, style, gap = space.sm }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

// ---------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------
type Variant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger' | 'whatsapp';
const BTN: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.walnut, fg: colors.cream },
  accent: { bg: colors.forest, fg: colors.cream },
  secondary: { bg: colors.white, fg: colors.ink, border: colors.line },
  ghost: { bg: 'transparent', fg: colors.walnut },
  danger: { bg: colors.danger, fg: colors.white },
  whatsapp: { bg: colors.whatsapp, fg: colors.white },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  small,
}: {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const v = BTN[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        small && { minHeight: 40, paddingHorizontal: space.md },
        { backgroundColor: v.bg, borderColor: v.border ?? v.bg, borderWidth: v.border ? 1 : 0 },
        (disabled || loading) && { opacity: 0.55 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon ? <Ionicons name={icon} size={18} color={v.fg} /> : null}
      <Text style={[styles.buttonText, { color: v.fg }, small && { fontSize: 14 }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.ink, badge }: { icon: IconName; onPress: () => void; label: string; color?: string; badge?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={styles.iconButton}>
      <Ionicons name={icon} size={22} color={color} />
      {badge ? (
        <View style={styles.badgeDot}>
          <Text style={{ color: colors.white, fontSize: 10, fontWeight: '700' }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// ---------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------
export function Field({ label, error, hint, required, children }: { label?: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View style={{ marginBottom: space.lg }}>
      {label ? (
        <T variant="label" style={{ marginBottom: 6 }}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </T>
      ) : null}
      {children}
      {error ? (
        <T variant="caption" color={colors.danger} style={{ marginTop: 4 }}>
          {t(error, { defaultValue: error })}
        </T>
      ) : hint ? (
        <T variant="caption" style={{ marginTop: 4 }}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function Input({ label, error, hint, required, style, ...rest }: TextInputProps & { label?: string; error?: string; hint?: string; required?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          rest.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
          focused && { borderColor: colors.gold },
          error ? { borderColor: colors.danger } : null,
          style,
        ]}
        {...rest}
      />
    </Field>
  );
}

/** Bottom-sheet style option picker (works well with long translated labels). */
export function Select({
  label,
  value,
  options,
  onChange,
  error,
  placeholder,
  required,
}: {
  label?: string;
  value: string | null | undefined;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const current = options.find((o) => o.value === value);
  return (
    <Field label={label} error={error} required={required}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? ''} ${current?.label ?? ''}`}
        style={[styles.input, styles.select, error ? { borderColor: colors.danger } : null]}
      >
        <Text style={{ color: current ? colors.ink : colors.muted, fontSize: 16, flex: 1 }} numberOfLines={1}>
          {current?.label ?? placeholder ?? '—'}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: insets.bottom + space.md }}>
          {placeholder !== undefined && (
            <Pressable
              style={styles.option}
              onPress={() => {
                onChange('');
                setOpen(false);
              }}
            >
              <Text style={{ color: colors.muted, fontSize: 16 }}>{placeholder}</Text>
            </Pressable>
          )}
          {options.map((o) => (
            <Pressable
              key={o.value}
              style={[styles.option, o.value === value && { backgroundColor: colors.goldSoft }]}
              accessibilityRole="button"
              accessibilityState={{ selected: o.value === value }}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              <Text style={{ fontSize: 16, color: colors.ink, flex: 1 }}>{o.label}</Text>
              {o.value === value && <Ionicons name="checkmark" size={20} color={colors.forest} />}
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </Field>
  );
}

export function Chips<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: { value: V; label: string }[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.chip, active && { backgroundColor: colors.walnut, borderColor: colors.walnut }]}
          >
            <Text style={{ color: active ? colors.cream : colors.ink, fontWeight: '600', fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="checkbox" accessibilityState={{ checked: value }} style={[styles.toggle]}>
      <Ionicons name={value ? 'checkbox' : 'square-outline'} size={24} color={value ? colors.forest : colors.muted} />
      <T style={{ flex: 1 }}>{label}</T>
    </Pressable>
  );
}

// ---------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('common.close')} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          <View style={styles.grabber} />
          {title ? (
            <Row style={{ justifyContent: 'space-between', marginBottom: space.md }}>
              <T variant="heading" style={{ flex: 1 }}>
                {title}
              </T>
              <IconButton icon="close" onPress={onClose} label={t('common.close')} />
            </Row>
          ) : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  const insets = useSafeAreaInsets();
  if (toasts.length === 0) return null;
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-start', paddingTop: insets.top + 8, paddingHorizontal: space.lg }]}>
      {toasts.map((t) => (
        <Pressable
          key={t.id}
          onPress={() => dismiss(t.id)}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={[styles.toast, { borderLeftColor: t.tone === 'error' ? colors.danger : t.tone === 'success' ? colors.forest : colors.info }]}
        >
          <Ionicons
            name={t.tone === 'error' ? 'alert-circle' : t.tone === 'success' ? 'checkmark-circle' : 'information-circle'}
            size={22}
            color={t.tone === 'error' ? colors.danger : t.tone === 'success' ? colors.forest : colors.info}
          />
          <T style={{ flex: 1 }}>{t.message}</T>
        </Pressable>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------
// Data display
// ---------------------------------------------------------------------
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const c = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function StatusBadge({ status, group }: { status: string; group: string }) {
  const { t } = useTranslation();
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'} label={t(`enums.${group}.${status}`, { defaultValue: status })} />;
}

export function Progress({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: v }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${v}%` }]} />
      </View>
      <T variant="caption" style={{ width: 38, textAlign: 'right' }}>
        {v}%
      </T>
    </View>
  );
}

export function Avatar({ name, size = 40 }: { name?: string | null; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.walnut, fontWeight: '700', fontSize: size * 0.38 }}>{initials(name) || '·'}</Text>
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  right,
  onPress,
  left,
}: {
  title: string;
  subtitle?: string | null;
  right?: ReactNode;
  onPress?: () => void;
  left?: ReactNode;
}) {
  const content = (
    <>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T variant="subheading" numberOfLines={1}>
          {title}
        </T>
        {subtitle ? (
          <T variant="caption" numberOfLines={2}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
      {onPress ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.listItem, pressed && { backgroundColor: colors.cream }]}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.listItem}>{content}</View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />;
}

// ---------------------------------------------------------------------
// States
// ---------------------------------------------------------------------
export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: number | `${number}%`; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height, width, borderRadius: 8, backgroundColor: '#EDE3D4' }, style]} />;
}

export function LoadingList({ rows = 4 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ gap: space.md }}>
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i} style={{ gap: 10 }}>
          <Skeleton width="55%" />
          <Skeleton width="80%" height={12} />
        </Card>
      ))}
    </View>
  );
}

export function EmptyState({ title, body, icon = 'file-tray-outline', action }: { title?: string; body?: string; icon?: IconName; action?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}>
        <Ionicons name={icon} size={26} color={colors.gold} />
      </View>
      <T variant="subheading" style={{ textAlign: 'center' }}>
        {title ?? t('common.emptyTitle')}
      </T>
      {body ? (
        <T variant="caption" style={{ textAlign: 'center', marginTop: 4 }}>
          {body}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: space.lg }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.state} accessibilityRole="alert">
      <View style={[styles.stateIcon, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="warning-outline" size={26} color={colors.danger} />
      </View>
      <T variant="subheading">{t('common.errorTitle')}</T>
      <T variant="caption" style={{ textAlign: 'center', marginTop: 4 }}>
        {error instanceof Error ? error.message : t('common.errorBody')}
      </T>
      {onRetry ? <Button title={t('common.retry')} onPress={onRetry} variant="secondary" small style={{ marginTop: space.lg }} /> : null}
    </View>
  );
}

/** Loading / error / empty / content for a TanStack query. */
export function QueryView<T>({
  query,
  isEmpty,
  empty,
  children,
  skeleton,
}: {
  query: { isPending: boolean; isError: boolean; error: unknown; data: T | undefined; refetch: () => unknown };
  isEmpty?: (d: T) => boolean;
  empty?: ReactNode;
  skeleton?: ReactNode;
  children: (d: T) => ReactNode;
}) {
  if (query.isPending) return <>{skeleton ?? <LoadingList />}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const data = query.data as T;
  if (isEmpty?.(data)) return <>{empty ?? <EmptyState />}</>;
  return <>{children(data)}</>;
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: colors.wood, fontFamily: serif },
  heading: { fontSize: 20, fontWeight: '700', color: colors.wood, fontFamily: serif },
  subheading: { fontSize: 16, fontWeight: '600', color: colors.ink },
  body: { fontSize: 15, color: colors.ink, lineHeight: 22 },
  caption: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  eyebrow: { fontSize: 12, fontWeight: '700', color: colors.caramel, letterSpacing: 1.2, textTransform: 'uppercase' },
  screen: { flex: 1, backgroundColor: colors.cream },
  screenContent: { padding: space.lg, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginBottom: space.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: colors.line, ...shadow },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm },
  button: {
    minHeight: TOUCH,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  iconButton: { minWidth: TOUCH, minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
  badgeDot: {
    position: 'absolute',
    top: 6,
    right: 4,
    backgroundColor: colors.danger,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  input: {
    minHeight: TOUCH,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
  },
  select: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  option: { minHeight: TOUCH, paddingHorizontal: space.md, borderRadius: radius.sm, flexDirection: 'row', alignItems: 'center' },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, justifyContent: 'center' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: TOUCH },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(45,33,27,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.lg, maxHeight: '92%' },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, marginBottom: space.md },
  toast: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: space.md,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    marginBottom: space.sm,
    ...shadow,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
  progressTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.beige, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.walnut },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 60 },
  state: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: space.xl },
  stateIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
});
