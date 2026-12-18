import { Check, CircleExclamationPoint, Clock, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { formatMoney, splitMoney, type Minor } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { avatarColor, elevation, initials, layout, radius, richAvatar, tintFor, type, type AvatarTint } from '@/theme/tokens';

/** Uniform line weight for every icon in the app. */
export const ICON_STROKE = 1.5;

export type TypeVariant = Exclude<keyof typeof type, 'num'>;

/**
 * Text set in one of the design-system styles. Defaults to ink/primary.
 * Figures are tabular everywhere, so amounts, dates and IDs never jiggle
 * as they change or line up down a list.
 */
export function Txt({ v = 'body', color, style, ...rest }: TextProps & { v?: TypeVariant; color?: string }) {
  const { colors } = useTheme();
  return <Text {...rest} style={[type.num, type[v] as TextStyle, { color: color ?? colors.inkPrimary }, style]} />;
}

/**
 * An amount with its minor digits muted: ₦44,988<muted>.75</muted>.
 * Always tabular.
 */
export function Money({
  amount,
  currency,
  v = 'body',
  color,
  mutedColor,
  style,
  sign,
  numberOfLines,
}: {
  amount: Minor;
  currency: string;
  v?: TypeVariant;
  color?: string;
  mutedColor?: string;
  style?: StyleProp<TextStyle>;
  /** Prefix such as "−" for discounts. */
  sign?: string;
  numberOfLines?: number;
}) {
  const { colors } = useTheme();
  const { main, minor } = splitMoney(amount, currency);
  return (
    <Txt v={v} color={color} style={[type.num, style]} numberOfLines={numberOfLines} accessibilityLabel={`${sign ?? ''}${formatMoney(amount, currency)}`}>
      {sign}
      {main}
      {minor ? <Text style={{ color: mutedColor ?? colors.inkDecimal }}>{minor}</Text> : null}
    </Txt>
  );
}

/** White surface on the canvas: no border, one ambient shadow. */
export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const { colors } = useTheme();
  return <View style={[styles.card, elevation.card, { backgroundColor: colors.bgSurface }, padded && styles.cardPad, style]}>{children}</View>;
}

export type Tone = 'positive' | 'warning' | 'danger' | 'neutral';

export function toneColor(c: ReturnType<typeof useTheme>['colors'], tone: Tone) {
  return { positive: c.statusPositive, warning: c.statusWarning, danger: c.statusDanger, neutral: c.statusNeutral }[tone];
}

export function toneBg(c: ReturnType<typeof useTheme>['colors'], tone: Tone) {
  return { positive: c.statusPositiveBg, warning: c.statusWarningBg, danger: c.statusDangerBg, neutral: c.statusNeutralBg }[tone];
}

const TONE_ICON: Record<Tone, LucideIcon> = { positive: Check, warning: Clock, danger: CircleExclamationPoint, neutral: Clock };

/** Compact soft-tinted pill: 12px line icon + Title Case label. Mint = paid, cream = due, rose = overdue. */
export function StatusPill({ tone, label, style }: { tone: Tone; label: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const ink = toneColor(colors, tone);
  const Icon = TONE_ICON[tone];
  return (
    <View style={[styles.pill, { backgroundColor: toneBg(colors, tone) }, style]} accessibilityLabel={label}>
      <Icon size={12} color={ink} strokeWidth={ICON_STROKE + 0.5} />
      <Txt v="status" color={ink} style={type.num} numberOfLines={1}>
        {label}
      </Txt>
    </View>
  );
}

/** @deprecated Kept as an alias while screens move to pills. */
export const StatusDot = StatusPill;

/** Small neutral pill, e.g. a client's billing currency. */
export function Badge({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.wellBg }, style]}>
      <Txt v="status" color={colors.inkSecondary} style={type.num}>
        {label}
      </Txt>
    </View>
  );
}

type ButtonVariant = 'primary' | 'brand' | 'secondary' | 'ghost';

/**
 * Pill button. Primary and brand CTAs are text-only (icons are ignored);
 * secondary white pills may carry a leading line icon.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'L',
  icon: Icon,
  loading,
  disabled,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress?: PressableProps['onPress'];
  variant?: ButtonVariant;
  /** L = 50 tall (full CTA), M = 44, S = 34. All full-radius. */
  size?: 'L' | 'M' | 'S';
  icon?: LucideIcon | ((p: { size: number; color: string }) => ReactNode);
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const bg = { primary: colors.ctaPrimaryBg, brand: colors.ctaBrandBg, secondary: colors.bgSurface, ghost: 'transparent' }[variant];
  const ink = { primary: colors.ctaPrimaryInk, brand: colors.ctaBrandInk, secondary: colors.inkPrimary, ghost: colors.inkPrimary }[variant];
  const height = { L: layout.ctaHeight, M: 44, S: 34 }[size];
  const showIcon = Icon && (variant === 'secondary' || variant === 'ghost');
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.button,
        {
          height,
          backgroundColor: bg,
          borderRadius: radius.pill,
          paddingHorizontal: size === 'S' ? 14 : 22,
          opacity: disabled ? 0.35 : pressed ? 0.86 : 1,
        },
        variant === 'secondary' && elevation.card,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={ink} />
      ) : (
        <>
          {showIcon ? <Icon size={size === 'S' ? 16 : 18} color={ink} strokeWidth={ICON_STROKE} /> : null}
          <Txt v={size === 'S' ? 'buttonSmall' : 'button'} color={ink} numberOfLines={1}>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

/** 40px borderless white circle. */
export function IconButton({ icon: Icon, onPress, label, style }: { icon: LucideIcon; onPress?: () => void; label: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, elevation.card, { backgroundColor: colors.bgSurface, opacity: pressed ? 0.7 : 1 }, style]}>
      <Icon size={20} color={colors.inkPrimary} strokeWidth={ICON_STROKE} />
    </Pressable>
  );
}

/** Monogram or logo circle. `rich` swaps the pale tint for a deep editorial tone with white initials. */
export function Avatar({ name, size = 40, tint, uri, rich }: { name: string; size?: 40 | 22 | 32 | 48 | 56; tint?: AvatarTint; uri?: string | null; rich?: boolean }) {
  const { colors } = useTheme();
  const bg = rich ? richAvatar(name) : avatarColor(colors, tint ?? tintFor(name));
  return (
    <View style={[styles.center, { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: bg }]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} />
      ) : (
        <Txt v={size >= 56 ? 'title' : size >= 32 ? 'buttonSmall' : 'axis'} color={rich ? '#FFFFFF' : colors.inkPrimary}>
          {initials(name)}
        </Txt>
      )}
    </View>
  );
}

/** Line icon in a warm 40px well. */
export function IconTile({ icon: Icon, tone }: { icon: LucideIcon; tone?: Tone }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, { width: 40, height: 40, borderRadius: radius.icon, backgroundColor: colors.iconWell }]}>
      <Icon size={20} color={tone ? toneColor(colors, tone) : colors.inkPrimary} strokeWidth={ICON_STROKE} />
    </View>
  );
}

/** Title Case label above a group. */
export function SectionHeader({ title, aside, onAside }: { title: string; aside?: string; onAside?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Txt v="title">{title}</Txt>
      {aside ? (
        <Pressable onPress={onAside} disabled={!onAside} hitSlop={8} accessibilityRole={onAside ? 'button' : undefined}>
          <Txt v="secondary" color={onAside ? colors.inkPrimary : colors.inkSecondary} style={[type.num, onAside && { fontFamily: 'Inter_500Medium' }]}>
            {aside}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Divider inside a card. */
export function Hairline({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ height: 1, marginLeft: inset, backgroundColor: colors.borderHairline }, style]} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card },
  cardPad: { padding: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: radius.pill, alignSelf: 'flex-end' },
  badge: { height: 22, paddingHorizontal: 8, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
});
