import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Minor } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, fonts, radius, type AvatarTint } from '@/theme/tokens';
import { SlidingSelect } from './motion';
import { Avatar, Badge, Hairline, ICON_STROKE, IconTile, Money, StatusPill, Txt, type Tone } from './primitives';

/** Borderless white card (radius 22, ambient shadow). Rows inside get inset dividers. */
export function Group({ children, style, inset = 68 }: { children: ReactNode; style?: StyleProp<ViewStyle>; inset?: number }) {
  const { colors } = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[styles.group, elevation.card, { backgroundColor: colors.bgSurface }, style]}>
      {rows.map((r, i) => (
        <Fragment key={r.key ?? i}>
          {i > 0 ? <Hairline inset={inset} /> : null}
          {r}
        </Fragment>
      ))}
    </View>
  );
}

export type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Leading: an avatar from a name, or an icon tile. */
  avatar?: { name: string; tint?: AvatarTint; uri?: string | null; rich?: boolean };
  /** 3px theme-colour bar on the row's left edge, echoing the document's accent. */
  accent?: string;
  /** Set the subtitle and note in the mono face (document IDs, FX notes). */
  mono?: boolean;
  icon?: LucideIcon;
  iconTone?: Tone;
  amount?: { value: Minor; currency: string };
  status?: { tone: Tone; label: string };
  /** Short muted text beside the status pill, e.g. a base-currency roll-up. */
  note?: string;
  /** Small neutral pill on the right, e.g. a currency code. */
  badge?: string;
  /** Plain trailing text instead of an amount. */
  value?: string;
  chevron?: boolean;
  onPress?: () => void;
};

export function ListRow({ title, subtitle, avatar, icon, iconTone, amount, status, note, badge, value, chevron, accent, mono, onPress }: ListRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgSurfaceSubtle }]}>
      {accent ? <View style={[styles.accent, { backgroundColor: accent }]} /> : null}
      {avatar ? <Avatar name={avatar.name} tint={avatar.tint} uri={avatar.uri} rich={avatar.rich} /> : icon ? <IconTile icon={icon} tone={iconTone} /> : null}
      <View style={styles.rowText}>
        <Txt v="bodyStrong" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="secondary" color={colors.inkSecondary} numberOfLines={1} style={mono ? styles.mono : { fontVariant: ['tabular-nums'] }}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {amount || status ? (
        <View style={styles.trailing}>
          {amount ? <Money amount={amount.value} currency={amount.currency} v="bodyStrong" /> : null}
          {status || note ? (
            <View style={styles.statusLine}>
              {note ? (
                <Txt v="status" color={colors.inkMuted} style={mono ? [styles.mono, { fontSize: 11 }] : { fontVariant: ['tabular-nums'] }} numberOfLines={1}>
                  {note}
                </Txt>
              ) : null}
              {status ? <StatusPill tone={status.tone} label={status.label} /> : null}
            </View>
          ) : null}
        </View>
      ) : badge ? (
        <Badge label={badge} />
      ) : value ? (
        <Txt v="secondary" color={colors.inkSecondary} numberOfLines={1} style={styles.value}>
          {value}
        </Txt>
      ) : null}
      {chevron ?? (!amount && !status && !badge && onPress) ? <ChevronRight size={18} color={colors.inkMuted} strokeWidth={ICON_STROKE} /> : null}
    </Pressable>
  );
}

/**
 * One selectable chip. Borderless: active is ink with white text; inactive is
 * a white pill on the canvas, or a warm well when `onCard` (inside a white card).
 */
export function Chip({ label, aside, active, onCard, onPress }: { label: string; aside?: string; active?: boolean; onCard?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const ink = active ? colors.ctaPrimaryInk : colors.inkPrimary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? colors.ctaPrimaryBg : onCard ? colors.wellBg : colors.bgSurface },
        !active && !onCard && elevation.card,
        pressed && { opacity: 0.8 },
      ]}>
      <Txt v="buttonSmall" color={ink}>
        {label}
      </Txt>
      {aside ? (
        <Txt v="buttonSmall" color={active ? ink : colors.inkMuted} style={[{ fontVariant: ['tabular-nums'] }, active && { opacity: 0.6 }]}>
          {aside}
        </Txt>
      ) : null}
    </Pressable>
  );
}

/** Horizontally scrolling chip row that bleeds to the screen edge. */
export function ChipRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ marginHorizontal: -20 }, style]} contentContainerStyle={styles.chipRow}>
      {children}
    </ScrollView>
  );
}

/** Wrapping row of chips that stays inside the card (no bleed). */
export function ChipWrap({ children }: { children: ReactNode }) {
  return <View style={styles.chipWrap}>{children}</View>;
}

/** One option in a ChipGroup. */
export type ChipOption<T extends string> = { value: T; label: string; aside?: string };

/**
 * Single-choice chips with one black pill that slides between them.
 * `value` may be null (nothing picked): the pill fades out.
 * `wrap` keeps them inside a card; otherwise put the group in a ChipRow.
 */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  onCard,
  wrap,
}: {
  options: readonly ChipOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  onCard?: boolean;
  wrap?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <SlidingSelect
      items={options}
      value={value}
      onChange={(o) => onChange(o.value)}
      style={[styles.chipGroup, wrap && styles.chipWrap]}
      itemStyle={styles.chip}
      baseStyle={[{ backgroundColor: onCard ? colors.wellBg : colors.bgSurface }, !onCard && elevation.card]}
      thumbStyle={{ backgroundColor: colors.ctaPrimaryBg, borderRadius: radius.chip }}
      renderItem={(o, on) => (
        <>
          <Txt v="buttonSmall" color={on ? colors.ctaPrimaryInk : colors.inkPrimary}>
            {o.label}
          </Txt>
          {o.aside ? (
            <Txt v="buttonSmall" color={on ? colors.ctaPrimaryInk : colors.inkMuted} style={on && { opacity: 0.6 }}>
              {o.aside}
            </Txt>
          ) : null}
        </>
      )}
    />
  );
}

/** Borderless pill toggle: a warm well with a white thumb that slides to the active option. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.wellBg }]} accessibilityRole="tablist">
      <SlidingSelect
        items={options}
        value={value}
        onChange={(o) => onChange(o.value)}
        role="tab"
        style={styles.segmentRow}
        itemStyle={styles.segment}
        thumbStyle={[{ backgroundColor: colors.bgSurface, borderRadius: radius.pill }, elevation.card]}
        renderItem={(o, on) => (
          <Txt v="buttonSmall" color={on ? colors.inkPrimary : colors.inkSecondary}>
            {o.label}
          </Txt>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 66, borderRadius: radius.card },
  rowText: { flex: 1, gap: 2 },
  trailing: { alignItems: 'flex-end', gap: 5, flexShrink: 0 },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  accent: { position: 'absolute', left: 0, top: 16, bottom: 16, width: 3, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  mono: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: -0.2 },
  value: { maxWidth: 160, textAlign: 'right' },
  chip: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, borderRadius: radius.chip },
  chipRow: { gap: 8, paddingHorizontal: 20, paddingVertical: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipGroup: { flexDirection: 'row', gap: 8 },
  segmented: { flexDirection: 'row', borderRadius: radius.pill, padding: 4, height: 46 },
  segmentRow: { flex: 1, flexDirection: 'row' },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
});
