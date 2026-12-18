import { BadgeCheck, Check } from 'lucide-react-native';
import type { ComponentRef, Ref } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { RECEIPT_LAYOUT_WIDTH } from '@/config';
import { splitMoney } from '@/lib/money';
import { fonts, radius, type } from '@/theme/tokens';
import type { DocView } from './model';

/**
 * The invoice / receipt artifact, laid out at a fixed 360pt width so the PNG
 * export is identical on every phone (captured at 3× = 1080px).
 *
 * v2 anatomy, top to bottom: 3px accent bar · light identity header with a
 * 44px circular logo · hairline · title + tabular ID · status dot · meta ·
 * items · subtotals · total between full-width hairlines · payment (+ Paid
 * seal) · signature slot · footer.
 */
export type CardRef = ComponentRef<typeof View>;

export function DocumentCard({ doc, style, ref }: { doc: DocView; style?: StyleProp<ViewStyle>; ref?: Ref<CardRef> }) {
  const t = doc.template;
  const ink = { color: t.ink };
  const muted = { color: t.muted };
  const rule = { backgroundColor: t.rule };
  const statusColor = doc.status.tone === 'paid' ? t.stampPaid : doc.status.tone === 'overdue' ? '#C0362C' : t.stampUnpaid;

  const amount = (value: number, styleOverride?: StyleProp<TextStyle>, sign?: string) => {
    const { main, minor } = splitMoney(value, doc.currency);
    return (
      <Text style={[s.amount, ink, styleOverride]}>
        {sign}
        {main}
        {minor ? <Text style={muted}>{minor}</Text> : null}
      </Text>
    );
  };

  return (
    <View ref={ref} collapsable={false} style={[s.card, style]}>
      <View style={[s.accent, { backgroundColor: t.accent }]} />

      {/* Identity */}
      <View style={s.header}>
        <View style={s.identity}>
          <View style={[s.logo, { borderColor: t.rule }]}>
            {doc.merchant.logoDataUri ? (
              <Image source={{ uri: doc.merchant.logoDataUri }} style={s.logoImg} />
            ) : (
              <Text style={[s.monogram, { color: t.accent }]}>{doc.merchant.initials}</Text>
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[s.bizName, ink]} numberOfLines={2}>
              {doc.merchant.name}
            </Text>
            {doc.merchant.contact ? (
              <Text style={[s.small, muted]} numberOfLines={1}>
                {doc.merchant.contact}
              </Text>
            ) : null}
            {doc.merchant.taxId ? <Text style={[s.small, muted, s.num]}>{doc.merchant.taxId}</Text> : null}
          </View>
        </View>
        <View style={[s.rule, rule]} />
        <View style={s.titleRow}>
          <Text style={[s.title, ink]}>{doc.title}</Text>
          <Text style={[s.id, ink]}>{doc.number}</Text>
        </View>
      </View>

      {/* Body */}
      <View style={s.body}>
        <View style={s.statusRow}>
          <View style={[s.dot, { backgroundColor: statusColor }]} />
          <Text style={[s.micro, { color: statusColor }]}>{doc.status.text}</Text>
        </View>

        <View style={s.meta}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[s.micro, muted]}>{doc.client.label}</Text>
            <Text style={[s.metaValue, ink]} numberOfLines={2}>
              {doc.client.name}
            </Text>
            {doc.client.lines.map((l) => (
              <Text key={l} style={[s.small, muted, s.num]} numberOfLines={1}>
                {l}
              </Text>
            ))}
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={[s.micro, muted]}>{doc.dates.label}</Text>
            <Text style={[s.metaValue, ink, s.num]}>{doc.dates.value}</Text>
            {doc.dates.detail ? <Text style={[s.small, muted, s.num]}>{doc.dates.detail}</Text> : null}
          </View>
        </View>

        <View>
          <View style={[s.itemsHead, { borderBottomColor: t.rule }]}>
            <Text style={[s.micro, muted, { flex: 1 }]}>Item</Text>
            <Text style={[s.micro, muted, s.qtyCol]}>Qty</Text>
            <Text style={[s.micro, muted, s.amtCol, { textAlign: 'right' }]}>Amount</Text>
          </View>
          {doc.lines.map((l, i) => (
            <View key={i} style={[s.line, i < doc.lines.length - 1 && { borderBottomColor: t.rule, borderBottomWidth: 1 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[s.lineDesc, ink]}>{l.description}</Text>
                {l.note ? <Text style={[s.small, muted, s.num]}>{l.note}</Text> : null}
              </View>
              <Text style={[s.lineDesc, ink, s.num, s.qtyCol]}>{l.qty}</Text>
              <View style={s.amtCol}>
                {amount(l.amount, { textAlign: 'right' })}
              </View>
            </View>
          ))}
        </View>

        <View style={[s.subtotals, { borderTopColor: t.rule }]}>
          {doc.subtotals.map((r) => (
            <View key={r.label} style={s.subRow}>
              <Text style={[s.small, muted]}>{r.label}</Text>
              {amount(r.amount, [s.small, { color: t.ink }], r.sign)}
            </View>
          ))}
        </View>
      </View>

      {/* Total, framed by full-width hairlines — no filled box */}
      <View style={[s.total, { borderColor: t.rule }]}>
        <View>
          <Text style={[s.totalLabel, ink]}>{doc.total.label}</Text>
          <Text style={[s.micro, muted]}>{doc.currency}</Text>
        </View>
        {amount(doc.total.amount, s.totalAmount)}
      </View>

      {/* Payment */}
      {doc.payment.rows.length > 0 ? (
        <View style={s.payment}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[s.micro, muted]}>{doc.payment.label}</Text>
            {doc.payment.rows.map((r) => (
              <View key={r.key} style={s.payRow}>
                <Text style={[s.small, muted, s.payKey]} numberOfLines={1}>
                  {r.key}
                </Text>
                <Text style={[s.small, ink, s.num, { flex: 1 }]} numberOfLines={1}>
                  {r.value}
                </Text>
              </View>
            ))}
          </View>
          {doc.paid ? <PaidSeal color={t.stampPaid} /> : null}
        </View>
      ) : null}

      {/* Signature slot */}
      {doc.signature ? (
        <View style={s.signature}>
          <View style={{ width: 150, gap: 6 }}>
            <Text style={[s.signatureMark, ink]} numberOfLines={1}>
              {doc.signature}
            </Text>
            <View style={[{ height: 1 }, rule]} />
            <Text style={[s.micro, muted]}>Authorised signature</Text>
          </View>
          {doc.verification ? (
            <View style={s.verify}>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Text style={[s.micro, { color: t.stampPaid }]}>Verified</Text>
                <Text style={[s.micro, muted, s.num]}>{doc.verification}</Text>
              </View>
              <View style={[s.verifyRing, { borderColor: t.stampPaid }]}>
                <BadgeCheck size={16} color={t.stampPaid} strokeWidth={1.75} />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={[s.footer, { borderTopColor: t.rule }]}>
        <Text style={[s.small, muted]}>Thank you for your business</Text>
        {doc.madeWith ? <Text style={[s.small, muted]}>Made with Slipcard</Text> : null}
      </View>
    </View>
  );
}

/** Minimal geometric seal: octagon, inner octagon, check, "Paid". */
function PaidSeal({ color }: { color: string }) {
  const oct = (r: number, c = 24) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI / 8) * (2 * i + 1);
      return `${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  return (
    <View style={{ alignItems: 'center', gap: 6 }} accessibilityLabel="Paid">
      <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={48} height={48} style={StyleSheet.absoluteFill}>
          <Polygon points={oct(23.5)} fill="none" stroke={color} strokeWidth={1.25} />
          <Polygon points={oct(19)} fill="none" stroke={color} strokeWidth={0.75} opacity={0.6} />
        </Svg>
        <Check size={20} color={color} strokeWidth={1.75} />
      </View>
      <Text style={[s.micro, { color }]}>Paid</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { width: RECEIPT_LAYOUT_WIDTH, backgroundColor: '#FFFFFF', borderRadius: radius.document, overflow: 'hidden' },
  accent: { height: 3 },
  header: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 18, gap: 16 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logo: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#FFFFFF' },
  logoImg: { width: 44, height: 44 },
  monogram: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.15 },
  bizName: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: -0.15 },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  num: { fontVariant: ['tabular-nums'] },
  rule: { height: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { ...type.screen, fontFamily: fonts.semibold },
  id: { ...type.numericId },
  body: { paddingHorizontal: 24, paddingBottom: 20, gap: 20 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  micro: { ...type.eyebrow },
  meta: { flexDirection: 'row', gap: 16 },
  metaValue: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  itemsHead: { flexDirection: 'row', paddingBottom: 8, borderBottomWidth: 1 },
  qtyCol: { width: 36, textAlign: 'right' },
  amtCol: { width: 104, alignItems: 'flex-end' },
  line: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, gap: 0 },
  lineDesc: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  amount: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, fontVariant: ['tabular-nums'] },
  subtotals: { borderTopWidth: 1, paddingTop: 12, gap: 6 },
  subRow: { flexDirection: 'row', justifyContent: 'space-between' },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 20, borderTopWidth: 1, borderBottomWidth: 1 },
  totalLabel: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  totalAmount: { ...type.heroMetric, fontSize: 30, lineHeight: 36 },
  payment: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 20 },
  payRow: { flexDirection: 'row', gap: 12 },
  payKey: { width: 90 },
  signature: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, paddingTop: 6, paddingBottom: 16 },
  signatureMark: { fontFamily: fonts.signature, fontSize: 30, lineHeight: 34 },
  verify: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifyRing: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12, paddingBottom: 14, borderTopWidth: 1 },
});
