import { router } from 'expo-router';
import { BadgeCheck, Check, Palette, Signature, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Segmented } from '@/components/ui/lists';
import { RollingText } from '@/components/ui/motion';
import { Button, IconButton, Txt } from '@/components/ui/primitives';
import { getBusiness } from '@/db/repo';
import { DocumentCard } from '@/document/DocumentCard';
import { sampleDocView } from '@/document/sample';
import { notify } from '@/lib/confirm';
import { buy, loadPlans, restore, yearlySaving, type Plan } from '@/lib/purchases';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, fonts, layout, radius, type } from '@/theme/tokens';

const CARD_SCALE = 0.46;
const BENEFITS = [
  { icon: Signature, text: 'Your brand logo and signature on every document' },
  { icon: Palette, text: 'All five themes, including Charcoal and Monochrome' },
  { icon: BadgeCheck, text: 'A VERIFIED mark on receipts, and no “Made with” line' },
];

export default function Paywall() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selected, setSelected] = useState<Plan['id']>('yearly');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [samples] = useState(() => {
    const business = getBusiness();
    return {
      back: sampleDocView({ templateId: 'terracotta', kind: 'invoice', business }),
      mid: sampleDocView({ templateId: 'charcoal', kind: 'invoice', business }),
      front: sampleDocView({ templateId: 'forest', kind: 'receipt', business }),
    };
  });

  useEffect(() => {
    loadPlans().then(setPlans);
  }, []);

  const plan = plans.find((p) => p.id === selected);
  const saving = yearlySaving(plans);

  const onBuy = async () => {
    if (!plan || busy) return;
    setBusy('buy');
    try {
      if (await buy(plan)) router.back();
    } catch (e) {
      const cancelled = typeof e === 'object' && e !== null && 'userCancelled' in e && (e as { userCancelled?: boolean }).userCancelled;
      if (!cancelled) {
        notify(
          'Purchase unavailable',
          e instanceof Error && e.message === 'PurchasesUnavailable' ? 'Subscriptions are available in the iOS and Android apps.' : 'The store could not complete the purchase. Please try again.',
        );
      }
    } finally {
      setBusy(null);
    }
  };

  const onRestore = async () => {
    if (busy) return;
    setBusy('restore');
    try {
      const ok = await restore();
      if (ok) router.back();
      else notify('Nothing to restore', 'No active Pro subscription was found for this account.');
    } catch {
      notify('Not available here', 'Restoring purchases works in the iOS and Android apps.');
    } finally {
      setBusy(null);
    }
  };

  const cardW = 360 * CARD_SCALE;
  const fan = (rotate: string, dx: number, dy: number, z: number) => ({
    position: 'absolute' as const,
    left: '50%' as const,
    marginLeft: -cardW / 2 + dx,
    top: dy,
    zIndex: z,
    width: 360,
    transform: [{ rotate }, { scale: CARD_SCALE }],
    transformOrigin: 'top left',
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }}>
        <View style={[styles.close, { paddingHorizontal: layout.rail }]}>
          <IconButton icon={X} label="Close" onPress={() => router.back()} />
        </View>

        <View style={styles.stage}>
          <View style={[styles.glow, { backgroundColor: colors.spotlightGlow }]} />
          <View style={fan('-9deg', -78, 34, 1)}>
            <DocumentCard doc={samples.back} style={elevation.paper} />
          </View>
          <View style={fan('8deg', 70, 26, 2)}>
            <DocumentCard doc={samples.mid} style={elevation.paper} />
          </View>
          <View style={fan('0deg', 0, 0, 3)}>
            <DocumentCard doc={samples.front} style={elevation.paper} />
          </View>
          <View style={[styles.sigChip, elevation.floating, { backgroundColor: colors.bgSurface }]}>
            <Signature size={14} color={colors.inkPrimary} strokeWidth={1.5} />
            <Txt v="status">Your signature, on every page</Txt>
          </View>
        </View>

        <View style={styles.copy}>
          <Txt v="eyebrow" color={colors.inkSecondary}>
            Slipcard Pro
          </Txt>
          <Txt v="headline">Look established on every receipt.</Txt>
          <View style={{ gap: 12, marginTop: 8 }}>
            {BENEFITS.map((b) => (
              <View key={b.text} style={styles.benefit}>
                <View style={[styles.check, { backgroundColor: colors.statusPositiveBg }]}>
                  <Check size={14} color={colors.statusPositive} strokeWidth={2} />
                </View>
                <Txt v="body" style={{ flex: 1 }}>
                  {b.text}
                </Txt>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.plans}>
          <Segmented<Plan['id']>
            options={[
              { value: 'yearly', label: 'Yearly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
            value={selected}
            onChange={setSelected}
          />
          {plan ? (
            <View style={[styles.priceCard, elevation.card, { backgroundColor: colors.bgSurface }]}>
              <View style={styles.priceRow}>
                <RollingText label={`${plan.perMonth} a month`} style={type.heroMetric} segments={[{ text: plan.perMonth, color: colors.inkPrimary }]} />
                <Txt v="secondary" color={colors.inkSecondary} style={styles.perMonth}>
                  /month
                </Txt>
                {selected === 'yearly' && saving ? (
                  <Animated.View entering={ZoomIn.springify().stiffness(520).damping(16)} exiting={FadeOut.duration(120)} style={[styles.badge, { backgroundColor: colors.statusPositiveBg }]}>
                    <Txt v="buttonSmall" color={colors.statusPositive}>
                      Save {saving}%
                    </Txt>
                  </Animated.View>
                ) : null}
              </View>
              <Txt v="secondary" color={colors.inkSecondary}>
                {selected === 'yearly' ? `${plan.price} billed once a year · 7 days free` : 'Billed every month · cancel anytime'}
              </Txt>
            </View>
          ) : null}
        </View>

        <View style={{ paddingHorizontal: layout.rail, gap: 12 }}>
          <Button label={selected === 'yearly' ? 'Start 7-day free trial' : 'Continue'} loading={busy === 'buy'} disabled={!plan} onPress={onBuy} />
          <Txt v="secondary" color={colors.inkMuted} style={{ textAlign: 'center' }}>
            {selected === 'yearly' ? `Free for 7 days, then ${plan?.price ?? ''} a year. ` : ''}Cancel anytime in your store settings.
          </Txt>
          <Pressable onPress={onRestore} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'center' }}>
            <Txt v="buttonSmall" color={colors.inkSecondary} style={{ fontFamily: fonts.medium }}>
              {busy === 'restore' ? 'Restoring…' : 'Restore purchases'}
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  close: { flexDirection: 'row', justifyContent: 'flex-end' },
  stage: { height: 440, marginTop: 4, overflow: 'hidden' },
  glow: { position: 'absolute', left: '15%', right: '15%', top: 40, bottom: 20, borderRadius: 200, opacity: 0.6 },
  sigChip: {
    position: 'absolute',
    bottom: 6,
    alignSelf: 'center',
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  copy: { paddingHorizontal: layout.rail, gap: 8, marginTop: 20 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  plans: { paddingHorizontal: layout.rail, gap: 10, marginTop: 28, marginBottom: 20 },
  priceCard: { borderRadius: radius.card, padding: 18, gap: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  perMonth: { marginTop: 10 },
  badge: { marginLeft: 'auto', height: 28, paddingHorizontal: 10, borderRadius: radius.pill, justifyContent: 'center' },
});
