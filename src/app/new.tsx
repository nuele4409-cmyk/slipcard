import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Minus, Plus, X, type LucideIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TextField } from '@/components/ui/blocks';
import { ChipGroup, Segmented } from '@/components/ui/lists';
import { haptic, RollingMoney, RollingText, SPRING } from '@/components/ui/motion';
import { Avatar, Button, Card, Hairline, ICON_STROKE, IconButton, Txt } from '@/components/ui/primitives';
import { newId } from '@/db/client';
import {
  draftFromDocument,
  duplicateDraft,
  emptyDraft,
  getBusiness,
  getClient,
  getDocument,
  listClients,
  meaningfulLines,
  nextNumber,
  saveDocument,
  suggestedRateMicro,
  type DocumentDraft,
  type DraftLine,
} from '@/db/repo';
import type { Client, DocKind } from '@/db/schema';
import { currencyInfo } from '@/lib/currencies';
import { addDays } from '@/lib/dates';
import {
  RATE_SCALE,
  convertMinor,
  formatMoney,
  formatPercent,
  formatQuantity,
  formatRate,
  moneyToInput,
  parseMoney,
  parsePercent,
  parseQuantity,
  parseRate,
} from '@/lib/money';
import { computeTotals } from '@/lib/totals';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, fonts, layout, radius, type } from '@/theme/tokens';

const DUE_OPTIONS = [
  { days: 0, value: '0', label: 'On receipt' },
  { days: 7, value: '7', label: '7 days' },
  { days: 14, value: '14', label: '14 days' },
  { days: 30, value: '30', label: '30 days' },
];
const METHODS = ['Bank transfer', 'Cash', 'Card', 'POS', 'Mobile money'];
/** The four currencies offered as pills, plus the business base if it isn't one of them. */
const PILL_CURRENCIES = ['NGN', 'USD', 'EUR', 'GBP'];
const TAX_PRESETS = ['VAT', 'GST', 'Sales tax'] as const;
const TAX_OPTIONS = [...TAX_PRESETS, 'None' as const].map((p) => ({ value: p, label: p }));

function initialDraft(id?: string, kind?: string, duplicate?: string, clientId?: string): DocumentDraft {
  const copy = duplicate ? duplicateDraft(duplicate) : undefined;
  if (copy) return copy;
  const existing = id ? getDocument(id) : undefined;
  if (existing) return draftFromDocument(existing);
  const d = emptyDraft(kind === 'invoice' ? 'invoice' : 'receipt');
  const withDue = d.kind === 'invoice' ? { ...d, dueDate: addDays(d.issueDate, 7) } : d;
  const c = clientId ? getClient(clientId) : undefined;
  if (!c) return withDue;
  return {
    ...withDue,
    clientId: c.id,
    clientName: c.name,
    clientPhone: c.phone,
    clientEmail: c.email,
    clientAddress: c.address,
    clientTaxId: c.taxId,
  };
}

export default function Builder() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; kind?: string; duplicate?: string; client?: string }>();
  const [business] = useState(getBusiness);
  const base = business.currency;
  const [draft, setDraft] = useState<DocumentDraft>(() => initialDraft(params.id, params.kind, params.duplicate, params.client));
  const [rateText, setRateText] = useState(() => formatRate(draft.fxRateMicro));
  const [discountText, setDiscountText] = useState(() =>
    draft.discountType === 'percent' ? formatPercent(draft.discountValue) : draft.discountType === 'amount' ? moneyToInput(draft.discountValue, draft.currency) : '',
  );
  const [taxText, setTaxText] = useState(() => (draft.taxRateBp ? formatPercent(draft.taxRateBp) : ''));
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const editing = !!draft.id;
  const isInvoice = draft.kind === 'invoice';
  const noun = isInvoice ? 'invoice' : 'receipt';

  const patch = (p: Partial<DocumentDraft>) => {
    setError(null);
    setDraft((d) => ({ ...d, ...p }));
  };

  const totals = useMemo(
    () =>
      computeTotals({
        lines: meaningfulLines(draft.lines),
        discountType: draft.discountType,
        discountValue: draft.discountValue,
        taxRateBp: draft.taxRateBp,
      }),
    [draft.lines, draft.discountType, draft.discountValue, draft.taxRateBp],
  );
  const foreign = draft.currency !== base;
  const baseTotal = foreign ? convertMinor(totals.total, draft.currency, base, draft.fxRateMicro) : totals.total;

  const suggestions = useMemo(() => {
    const q = draft.clientName.trim();
    if (!showSuggestions || draft.clientId) return [];
    return listClients(q).slice(0, q ? 3 : 4);
  }, [draft.clientName, draft.clientId, showSuggestions]);

  const setCurrency = (code: string) => {
    if (code === draft.currency) return;
    const rate = code === base ? RATE_SCALE : (suggestedRateMicro(code, base) ?? RATE_SCALE);
    setRateText(formatRate(rate));
    // Amounts are kept as typed digits, re-read in the new currency's precision.
    const lines = draft.lines.map((l) => ({
      ...l,
      unitPriceMinor: parseMoney(moneyToInput(l.unitPriceMinor, draft.currency), code) ?? convertMinor(l.unitPriceMinor, draft.currency, code, RATE_SCALE),
    }));
    patch({ currency: code, fxRateMicro: rate, lines });
  };

  const pickClient = (c: Client) => {
    setShowSuggestions(false);
    patch({
      clientId: c.id,
      clientName: c.name,
      clientPhone: c.phone,
      clientEmail: c.email,
      clientAddress: c.address,
      clientTaxId: c.taxId,
    });
    if (c.currency && c.currency !== draft.currency) setCurrency(c.currency);
  };

  const updateLine = (key: string, p: Partial<DraftLine>) => patch({ lines: draft.lines.map((l) => (l.key === key ? { ...l, ...p } : l)) });
  const removeLine = (key: string) => {
    const rest = draft.lines.filter((l) => l.key !== key);
    patch({ lines: rest.length ? rest : [{ key: newId(), description: '', qtyMilli: 1000, unitPriceMinor: 0 }] });
  };
  const addLine = () => patch({ lines: [...draft.lines, { key: newId(), description: '', qtyMilli: 1000, unitPriceMinor: 0 }] });

  const dueDays = draft.dueDate ? Math.round((new Date(draft.dueDate).getTime() - new Date(draft.issueDate).getTime()) / 86_400_000) : 0;

  const taxPreset = draft.taxRateBp === 0 && !taxText ? 'None' : (TAX_PRESETS.find((p) => p.toLowerCase() === draft.taxLabel.trim().toLowerCase()) ?? null);
  const pickTax = (preset: (typeof TAX_PRESETS)[number] | 'None') => {
    if (preset === 'None') {
      setTaxText('');
      patch({ taxRateBp: 0 });
      return;
    }
    const rate = draft.taxRateBp || business.taxRateBp;
    setTaxText(rate ? formatPercent(rate) : '');
    patch({ taxLabel: preset, taxRateBp: rate });
  };

  const onPreview = () => {
    if (meaningfulLines(draft.lines).length === 0 || totals.total <= 0) {
      setError('Add at least one item with a price.');
      return;
    }
    if (foreign && !(draft.fxRateMicro > 0)) {
      setError(`Enter the ${draft.currency} to ${base} rate.`);
      return;
    }
    const id = saveDocument(draft);
    router.replace(`/doc/${id}`);
  };

  const currencyChoices = [...new Set<string>([...PILL_CURRENCIES, base, draft.currency])];
  const items = meaningfulLines(draft.lines);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Txt v="screen" numberOfLines={1}>
            {editing ? `Edit ${noun}` : `New ${noun}`}
          </Txt>
        </View>
        <Txt v="numericId" color={colors.inkSecondary}>
          {editing ? (getDocument(draft.id!)?.number ?? '') : nextNumber(draft.kind, business)}
        </Txt>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
          {!editing ? (
            <Segmented<DocKind>
              options={[
                { value: 'invoice', label: 'Invoice' },
                { value: 'receipt', label: 'Receipt' },
              ]}
              value={draft.kind}
              onChange={(k) =>
                patch({ kind: k, status: k === 'receipt' ? 'paid' : 'unpaid', dueDate: k === 'invoice' ? addDays(draft.issueDate, 7) : null })
              }
            />
          ) : null}

          <Card style={styles.card}>
            <Txt v="title">Client & currency</Txt>
            <TextField
              label={isInvoice ? 'Bill to' : 'Received from'}
              value={draft.clientName}
              placeholder="e.g. Mrs. Bisi Adeyemi"
              onFocus={() => setShowSuggestions(true)}
              onChangeText={(t) => {
                setShowSuggestions(true);
                patch({ clientName: t, clientId: null });
              }}
              autoCapitalize="words"
            />
            {suggestions.length ? (
              <View style={[styles.suggest, { backgroundColor: colors.wellBg }]}>
                {suggestions.map((c) => (
                  <Pressable key={c.id} onPress={() => pickClient(c)} accessibilityRole="button" style={({ pressed }) => [styles.suggestRow, pressed && { opacity: 0.7 }]}>
                    <Avatar name={c.name} size={32} />
                    <View style={{ flex: 1 }}>
                      <Txt v="bodyStrong" numberOfLines={1}>
                        {c.name}
                      </Txt>
                      <Txt v="secondary" color={colors.inkSecondary} numberOfLines={1}>
                        {[c.currency || base, c.phone, c.taxId].filter(Boolean).join(' · ')}
                      </Txt>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={styles.pair}>
              <View style={{ flex: 1 }}>
                <TextField label="WhatsApp number" value={draft.clientPhone} onChangeText={(t) => patch({ clientPhone: t })} keyboardType="phone-pad" placeholder="+234…" />
              </View>
              <View style={{ flex: 1 }}>
                <TextField label="Tax ID (optional)" value={draft.clientTaxId} onChangeText={(t) => patch({ clientTaxId: t })} placeholder="VAT, EIN, TIN" autoCapitalize="characters" />
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <Txt v="eyebrow" color={colors.inkSecondary}>
                Currency · {currencyInfo(draft.currency).name}
              </Txt>
              <ChipGroup wrap onCard options={currencyChoices.map((c) => ({ value: c, label: c }))} value={draft.currency} onChange={setCurrency} />
            </View>
            {foreign ? (
              <TextField
                label={`Rate · 1 ${draft.currency} in ${base}`}
                value={rateText}
                onChangeText={(t) => {
                  setRateText(t);
                  patch({ fxRateMicro: parseRate(t) ?? 0 });
                }}
                keyboardType="decimal-pad"
                hint={`Indicative. Change it to the rate you were actually paid at — totals roll up in ${base}.`}
                trailing={<Txt v="secondary" color={colors.inkMuted}>{currencyInfo(base).symbol}</Txt>}
              />
            ) : null}
          </Card>

          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <Txt v="title">Line items</Txt>
              <Txt v="numericId" color={colors.inkMuted}>
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </Txt>
            </View>
            {draft.lines.map((l, i) => (
              <View key={l.key} style={{ gap: 14 }}>
                {i > 0 ? <Hairline /> : null}
                <LineEditor
                  line={l}
                  index={i}
                  currency={draft.currency}
                  amount={totals.lineAmounts[items.findIndex((m) => m.key === l.key)] ?? 0}
                  onChange={(p) => updateLine(l.key, p)}
                  onRemove={draft.lines.length > 1 || l.description || l.unitPriceMinor ? () => removeLine(l.key) : undefined}
                />
              </View>
            ))}
            <Pressable onPress={addLine} accessibilityRole="button" style={({ pressed }) => [styles.addItem, { backgroundColor: colors.wellBg, opacity: pressed ? 0.7 : 1 }]}>
              <Plus size={18} color={colors.inkPrimary} strokeWidth={ICON_STROKE} />
              <Txt v="button">Add item</Txt>
            </Pressable>
          </Card>

          <Card style={styles.card}>
            <Txt v="title">Discount & tax</Txt>
            <Segmented<DocumentDraft['discountType']>
              options={[
                { value: 'none', label: 'No discount' },
                { value: 'percent', label: 'Percent' },
                { value: 'amount', label: 'Amount' },
              ]}
              value={draft.discountType}
              onChange={(t) => {
                setDiscountText('');
                patch({ discountType: t, discountValue: 0 });
              }}
            />
            {draft.discountType !== 'none' ? (
              <TextField
                label={draft.discountType === 'percent' ? 'Discount %' : `Discount · ${draft.currency}`}
                value={discountText}
                onChangeText={(t) => {
                  setDiscountText(t);
                  const v = draft.discountType === 'percent' ? parsePercent(t) : parseMoney(t, draft.currency);
                  patch({ discountValue: Math.max(0, v ?? 0) });
                }}
                keyboardType="decimal-pad"
                placeholder="0"
              />
            ) : null}
            <View style={{ gap: 8 }}>
              <Txt v="eyebrow" color={colors.inkSecondary}>
                Tax
              </Txt>
              <ChipGroup wrap onCard options={TAX_OPTIONS} value={taxPreset} onChange={pickTax} />
            </View>
            {taxPreset !== 'None' ? (
              <View style={styles.pair}>
                <View style={{ flex: 1 }}>
                  <TextField label="Label" value={draft.taxLabel} onChangeText={(t) => patch({ taxLabel: t })} placeholder="VAT" />
                </View>
                <View style={{ flex: 1 }}>
                  <TextField
                    label="Rate %"
                    value={taxText}
                    onChangeText={(t) => {
                      setTaxText(t);
                      patch({ taxRateBp: Math.max(0, parsePercent(t) ?? 0) });
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0"
                  />
                </View>
              </View>
            ) : null}
          </Card>

          <Card style={styles.card}>
            <Txt v="title">Payment details</Txt>
            {isInvoice ? (
              <View style={{ gap: 8 }}>
                <Txt v="eyebrow" color={colors.inkSecondary}>
                  Due
                </Txt>
                <ChipGroup
                  wrap
                  onCard
                  options={DUE_OPTIONS}
                  value={DUE_OPTIONS.find((o) => (o.days === 0 ? !draft.dueDate || dueDays === 0 : dueDays === o.days))?.value ?? null}
                  onChange={(v) => {
                    const days = Number(v);
                    patch({ dueDate: days === 0 ? draft.issueDate : addDays(draft.issueDate, days) });
                  }}
                />
              </View>
            ) : (
              <>
                <View style={{ gap: 8 }}>
                  <Txt v="eyebrow" color={colors.inkSecondary}>
                    Paid by
                  </Txt>
                  <ChipGroup
                    wrap
                    onCard
                    options={METHODS.map((m) => ({ value: m, label: m }))}
                    value={METHODS.includes(draft.paymentMethod) ? draft.paymentMethod : null}
                    onChange={(m) => patch({ paymentMethod: draft.paymentMethod === m ? '' : m })}
                  />
                </View>
                <TextField label="Reference (optional)" value={draft.paymentRef} onChangeText={(t) => patch({ paymentRef: t })} placeholder="Transfer ref, last 4 digits…" autoCapitalize="characters" />
              </>
            )}
            <TextField label="Note (optional)" value={draft.notes} onChangeText={(t) => patch({ notes: t })} placeholder="Thank you for your patronage." multiline />
          </Card>
        </ScrollView>

        <View style={[styles.sheet, elevation.floating, { paddingBottom: insets.bottom + 12, backgroundColor: colors.bgSurface }]}>
          <View style={styles.totalRow}>
            <View style={{ flex: 1 }}>
              <Txt v="secondary" color={colors.inkSecondary}>
                {isInvoice ? 'Total due' : 'Total paid'} · {draft.currency}
              </Txt>
              <RollingMoney amount={totals.total} currency={draft.currency} style={type.metric} color={colors.inkPrimary} decimal={colors.inkDecimal} />
              {foreign && draft.fxRateMicro > 0 ? (
                <Txt v="secondary" color={colors.inkSecondary} style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1}>
                  ≈ {formatMoney(baseTotal, base, { trimZeros: true })}
                </Txt>
              ) : null}
            </View>
            <Button label={editing ? 'Save' : 'Preview'} onPress={onPreview} style={{ minWidth: 132 }} />
          </View>
          {error ? (
            <Txt v="secondary" color={colors.statusDanger}>
              {error}
            </Txt>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function LineEditor({
  line,
  index,
  currency,
  amount,
  onChange,
  onRemove,
}: {
  line: DraftLine;
  index: number;
  currency: string;
  amount: number;
  onChange: (p: Partial<DraftLine>) => void;
  onRemove?: () => void;
}) {
  const { colors } = useTheme();
  const [qty, setQty] = useState(() => formatQuantity(line.qtyMilli));
  const [price, setPrice] = useState(() => (line.unitPriceMinor ? moneyToInput(line.unitPriceMinor, currency) : ''));
  const [priceCurrency, setPriceCurrency] = useState(currency);
  // Currency switches re-read the typed digits; keep the field text in step.
  if (priceCurrency !== currency) {
    setPriceCurrency(currency);
    setPrice(line.unitPriceMinor ? moneyToInput(line.unitPriceMinor, currency) : '');
  }
  const inputStyle = [styles.lineInput, { color: colors.inkPrimary }];
  // The quantity rolls when stepped; while typing, the real field shows instead.
  const [typingQty, setTypingQty] = useState(false);
  const nudge = useSharedValue(0);
  const nudgeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.get() }] }));
  const step = (dir: 1 | -1) => {
    const next = line.qtyMilli + dir * 1000;
    if (next < 1000) {
      // Already at 1: a small bump says "that's the floor".
      nudge.set(withSequence(withTiming(-3, { duration: 50 }), withTiming(3, { duration: 60 }), withSpring(0, SPRING.pop)));
      return;
    }
    haptic.select();
    setQty(formatQuantity(next));
    onChange({ qtyMilli: next });
    nudge.set(withSequence(withTiming(dir * 3, { duration: 60 }), withSpring(0, SPRING.pop)));
  };
  const well = { backgroundColor: colors.wellBg };
  return (
    <View style={styles.line}>
      <View style={[styles.lineTop, well]}>
        <TextInput
          value={line.description}
          onChangeText={(t) => onChange({ description: t })}
          placeholder={index === 0 ? 'What did they buy?' : 'Item'}
          placeholderTextColor={colors.inkMuted}
          style={[inputStyle, { flex: 1, fontFamily: fonts.medium }]}
          accessibilityLabel={`Item ${index + 1} description`}
        />
        {onRemove ? (
          <Pressable onPress={onRemove} hitSlop={10} accessibilityLabel={`Remove item ${index + 1}`}>
            <X size={16} color={colors.inkMuted} strokeWidth={ICON_STROKE} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.lineBottom}>
        <Animated.View style={[styles.lineCell, styles.qtyCell, well, nudgeStyle]}>
          <Txt v="axis" color={colors.inkMuted}>
            Qty
          </Txt>
          <View style={styles.stepRow}>
            <StepButton icon={Minus} label={`Fewer of item ${index + 1}`} onPress={() => step(-1)} dim={line.qtyMilli <= 1000} />
            <View style={styles.qtyBox}>
              <TextInput
                value={qty}
                onChangeText={(t) => {
                  setQty(t);
                  onChange({ qtyMilli: Math.max(0, parseQuantity(t) ?? 0) });
                }}
                onFocus={() => setTypingQty(true)}
                onBlur={() => {
                  setTypingQty(false);
                  setQty(formatQuantity(line.qtyMilli));
                }}
                keyboardType="decimal-pad"
                style={[inputStyle, styles.num, styles.qtyInput, !typingQty && { color: 'transparent' }]}
                accessibilityLabel={`Item ${index + 1} quantity`}
              />
              {!typingQty ? (
                <View pointerEvents="none" style={styles.qtyRoll}>
                  <RollingText label={qty} style={styles.qtyText} segments={[{ text: qty || '0', color: colors.inkPrimary }]} />
                </View>
              ) : null}
            </View>
            <StepButton icon={Plus} label={`More of item ${index + 1}`} onPress={() => step(1)} />
          </View>
        </Animated.View>
        <View style={[styles.lineCell, well, { flex: 1, minWidth: 0 }]}>
          <Txt v="axis" color={colors.inkMuted}>
            Price · {currencyInfo(currency).symbol}
          </Txt>
          <TextInput
            value={price}
            onChangeText={(t) => {
              setPrice(t);
              onChange({ unitPriceMinor: Math.max(0, parseMoney(t, currency) ?? 0) });
            }}
            placeholder="0"
            placeholderTextColor={colors.inkMuted}
            keyboardType="decimal-pad"
            style={[inputStyle, styles.num, { minWidth: 0 }]}
            accessibilityLabel={`Item ${index + 1} price`}
          />
        </View>
      </View>
      {line.qtyMilli !== 1000 && amount > 0 ? (
        <View style={styles.lineAmount}>
          <Txt v="secondary" color={colors.inkMuted}>
            {formatQuantity(line.qtyMilli)} × {formatMoney(line.unitPriceMinor, currency, { trimZeros: true })} =
          </Txt>
          <RollingMoney amount={amount} currency={currency} style={styles.amountText} color={colors.inkPrimary} decimal={colors.inkDecimal} />
        </View>
      ) : null}
    </View>
  );
}

/** 28px white circle inside the quantity well. */
function StepButton({ icon: Icon, label, onPress, dim }: { icon: LucideIcon; label: string; onPress: () => void; dim?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.step, { backgroundColor: colors.bgSurface, opacity: dim ? 0.45 : pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
      <Icon size={14} color={colors.inkPrimary} strokeWidth={ICON_STROKE + 0.5} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: layout.rail, paddingBottom: 12 },
  body: { padding: layout.rail, paddingTop: 4, gap: 14, paddingBottom: 40 },
  card: { gap: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pair: { flexDirection: 'row', gap: 10 },
  suggest: { borderRadius: radius.field, overflow: 'hidden', marginTop: -6, paddingVertical: 4 },
  suggestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8 },
  line: { gap: 8 },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, height: 48, borderRadius: radius.field },
  lineBottom: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  lineCell: { flex: 1, gap: 2, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.field },
  lineAmount: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 4 },
  amountText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  qtyCell: { flexGrow: 0, flexShrink: 0, flexBasis: 124, width: 124 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  step: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  qtyBox: { flex: 1, minWidth: 0, justifyContent: 'center' },
  qtyInput: { textAlign: 'center', minWidth: 0 },
  qtyRoll: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  lineInput: { outlineWidth: 0, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 0, minHeight: 22 },
  num: { fontFamily: fonts.medium, fontVariant: ['tabular-nums'] },
  addItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: radius.pill },
  sheet: { paddingHorizontal: layout.rail, paddingTop: 14, gap: 8, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
