import { ArrowUpRight, Plus, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { RollingMoney, RollingText, SlidingSelect } from '@/components/ui/motion';
import { Avatar, ICON_STROKE, Txt } from '@/components/ui/primitives';
import { splitMoney, type Minor } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, fonts, radius, type } from '@/theme/tokens';

const ALL = '__all';
const MAX_SIZE = 26;
const MIN_SIZE = 17;

/** Rough Inter Bold advance widths (em), tabular figures, at −0.03em tracking, with a 4% margin. */
function estimateEm(s: string) {
  let em = 0;
  for (const ch of s) em += /[0-9]/.test(ch) ? 0.66 : /[.,]/.test(ch) ? 0.3 : ch === ' ' ? 0.26 : 0.72;
  return (em - s.length * 0.03) * 1.04;
}

/** Largest size (≤ 26px) at which every figure fits its own width on one line. */
export function fitSize(items: { amount: Minor; currency: string; width: number }[]) {
  if (items.some((i) => i.width <= 0)) return MAX_SIZE;
  const sizes = items.map((i) => {
    const { main, minor } = splitMoney(i.amount, i.currency);
    return Math.floor(i.width / estimateEm(main + minor));
  });
  return Math.max(MIN_SIZE, Math.min(MAX_SIZE, ...sizes));
}

/** Bold tabular figure with muted decimals at a given size. Digits roll when the amount changes. */
export function Figure({ amount, currency, size, color, decimal }: { amount: Minor; currency: string; size: number; color: string; decimal: string }) {
  return (
    <RollingMoney
      amount={amount}
      currency={currency}
      color={color}
      decimal={decimal}
      style={{ ...styles.figure, fontSize: size, lineHeight: Math.round(size * 1.22), letterSpacing: -0.03 * size }}
    />
  );
}

/** "87% paid"; a fully paid month reads "All paid" (and stays short enough for the label beside it). */
function shareLabel(share: number) {
  const pct = Math.round(share * 100);
  return pct >= 100 ? 'All paid' : `${pct}% paid`;
}

/** Deep brand-coloured "Collected" card with % paid and currency filter pills. Tapping the label explains the figure. */
export function CollectedCard({
  label,
  palette,
  paidShare,
  currencies,
  selected,
  onSelect,
  onInfo,
  children,
}: {
  label: string;
  palette: { bg: string; label: string; decimal: string };
  paidShare: number | null;
  currencies: string[];
  selected: string | null;
  onSelect: (c: string | null) => void;
  onInfo: () => void;
  children: ReactNode;
}) {
  const pills = [{ value: ALL, short: 'All', label: 'Show all currencies' }, ...currencies.map((c) => ({ value: c, short: c, label: `Show ${c} only` }))];
  return (
    <View style={[styles.card, styles.collected, elevation.cardTinted, { backgroundColor: palette.bg }]}>
      <View style={styles.labelRow}>
        <Pressable onPress={onInfo} hitSlop={8} accessibilityRole="button" accessibilityLabel={`About ${label}`} style={styles.labelPress}>
          <Txt v="secondary" color={palette.label} numberOfLines={1} style={styles.label}>
            {label}
          </Txt>
        </Pressable>
        {paidShare !== null ? (
          <View style={styles.sharePill}>
            <RollingText label={shareLabel(paidShare)} style={styles.pillText} segments={[{ text: shareLabel(paidShare), color: '#FFFFFF' }]} />
          </View>
        ) : null}
      </View>
      {children}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillScroll} contentContainerStyle={styles.pillContent}>
        <SlidingSelect
          items={pills}
          value={selected ?? ALL}
          onChange={(p) => onSelect(p.value === ALL ? null : p.value)}
          style={styles.pills}
          itemStyle={styles.curPill}
          baseStyle={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
          thumbStyle={{ backgroundColor: '#FFFFFF', borderRadius: radius.pill }}
          renderItem={(p, on) => (
            <Txt v="status" color={on ? palette.bg : palette.label} style={styles.pillText}>
              {p.short}
            </Txt>
          )}
        />
      </ScrollView>
    </View>
  );
}

/** Warm cream "Unpaid" card. */
export function UnpaidCard({ label, children, footer }: { label: string; children: ReactNode; footer: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, elevation.cardTinted, { backgroundColor: colors.unpaidCardBg }]}>
      <Txt v="secondary" color={colors.unpaidInk} numberOfLines={1} style={styles.label}>
        {label}
      </Txt>
      {children}
      <View style={styles.footer}>{footer}</View>
    </View>
  );
}

/** Half-width quick-create tile: solid icon badge, title, micro caption and a quiet ↗. */
export function ActionTile({
  icon: Icon,
  badgeBg,
  badgeInk,
  title,
  caption,
  onPress,
}: {
  icon: LucideIcon;
  badgeBg: string;
  badgeInk: string;
  title: string;
  caption: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.tile, elevation.card, { backgroundColor: colors.bgSurface, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <View style={[styles.badge, { backgroundColor: badgeBg }]}>
        <Icon size={18} color={badgeInk} strokeWidth={ICON_STROKE} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="buttonSmall" numberOfLines={1} style={{ fontSize: 14 }}>
          {title}
        </Txt>
        <Txt v="status" color={colors.inkMuted} numberOfLines={1} style={{ fontSize: 11 }}>
          {caption}
        </Txt>
      </View>
      <ArrowUpRight size={14} color={colors.inkMuted} strokeWidth={ICON_STROKE} style={styles.arrow} />
    </Pressable>
  );
}

/** "Mrs. Bisi Adeyemi" -> "Bisi"; "Kola Stores Ltd" -> "Kola". */
export function firstName(name: string) {
  const parts = name.split(/\s+/).filter((p) => p && !/^(mr|mrs|ms|miss|dr|chief|alhaji|alhaja)\.?$/i.test(p));
  return parts[0] ?? name;
}

/** One-tap repeat billing for the clients billed most often. */
export function QuickBill({
  clients,
  onBill,
  onAdd,
}: {
  clients: { id: string; name: string }[];
  onBill: (id: string) => void;
  onAdd: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.quick, elevation.card, { backgroundColor: colors.bgSurface }]}>
      <View style={styles.quickHead}>
        <Txt v="section">Quick-bill</Txt>
        <Txt v="status" color={colors.inkMuted}>
          Your regulars
        </Txt>
      </View>
      <View style={styles.quickRow}>
        {clients.map((c) => (
          <Pressable key={c.id} onPress={() => onBill(c.id)} accessibilityRole="button" accessibilityLabel={`Bill ${c.name} again`} style={styles.person}>
            <Avatar name={c.name} size={48} rich />
            <Txt v="status" numberOfLines={1}>
              {firstName(c.name)}
            </Txt>
          </Pressable>
        ))}
        <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel="Add a client" style={styles.person}>
          <View style={[styles.addCircle, { borderColor: colors.borderStrong }]}>
            <Plus size={18} color={colors.inkSecondary} strokeWidth={ICON_STROKE} />
          </View>
          <Txt v="status" color={colors.inkSecondary}>
            Client
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.hero, padding: 14, gap: 8, minHeight: 136 },
  collected: { flex: 1.15 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  labelPress: { flexShrink: 1 },
  label: { ...type.num, fontSize: 12 },
  sharePill: { height: 20, paddingHorizontal: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.14)', justifyContent: 'center' },
  pillText: { fontFamily: fonts.semibold, fontSize: 10, lineHeight: 13, fontVariant: ['tabular-nums'] },
  figure: { fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
  pillScroll: { marginTop: 'auto', marginHorizontal: -14, flexGrow: 0 },
  pillContent: { paddingHorizontal: 14 },
  pills: { flexDirection: 'row', gap: 4 },
  curPill: { height: 24, paddingHorizontal: 8, borderRadius: radius.pill, justifyContent: 'center' },
  footer: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, minHeight: 28 },
  tile: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 12 },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  arrow: { position: 'absolute', top: 10, right: 10 },
  quick: { borderRadius: radius.card, padding: 16, gap: 14 },
  quickHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  person: { width: 58, alignItems: 'center', gap: 6 },
  addCircle: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
