import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { TextField } from '@/components/ui/blocks';
import { FormScreen, FormSection } from '@/components/ui/FormScreen';
import { Chip, ChipRow } from '@/components/ui/lists';
import { LogoPicker } from '@/components/ui/LogoPicker';
import { Button, Txt } from '@/components/ui/primitives';
import { getBusiness, updateBusiness } from '@/db/repo';
import { CURRENCIES, FEATURED_CURRENCIES, currencyInfo } from '@/lib/currencies';
import { formatPercent, parsePercent } from '@/lib/money';
import { usePro } from '@/lib/purchases';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

type Focus = 'brand' | 'tax' | 'numbering';

export default function BusinessEditor() {
  const { colors } = useTheme();
  const pro = usePro();
  const { focus } = useLocalSearchParams<{ focus?: Focus }>();
  const [b] = useState(getBusiness);
  const [f, setF] = useState({
    name: b.name,
    phone: b.phone,
    email: b.email,
    address: b.address,
    taxId: b.taxId,
    currency: b.currency,
    taxLabel: b.taxLabel,
    tax: b.taxRateBp ? formatPercent(b.taxRateBp) : '',
    invoicePrefix: b.invoicePrefix,
    nextInvoiceNo: String(b.nextInvoiceNo),
    receiptPrefix: b.receiptPrefix,
    nextReceiptNo: String(b.nextReceiptNo),
    signatureName: b.signatureName,
    logo: b.logoDataUri,
  });
  const [showAll, setShowAll] = useState(false);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Partial<Record<Focus, number>>>({});

  useEffect(() => {
    if (!focus) return;
    const t = setTimeout(() => {
      const y = offsets.current[focus];
      if (y != null) scroll.current?.scrollTo({ y: y - 12, animated: true });
    }, 250);
    return () => clearTimeout(t);
  }, [focus]);

  const taxBp = f.tax.trim() ? parsePercent(f.tax) : 0;
  const nextInv = Number.parseInt(f.nextInvoiceNo, 10);
  const nextRct = Number.parseInt(f.nextReceiptNo, 10);
  const valid = f.name.trim() !== '' && taxBp !== null && taxBp <= 10000 && nextInv > 0 && nextRct > 0;

  const save = () => {
    if (!valid) return;
    updateBusiness({
      name: f.name.trim(),
      phone: f.phone.trim(),
      email: f.email.trim(),
      address: f.address.trim(),
      taxId: f.taxId.trim(),
      currency: f.currency,
      taxLabel: f.taxLabel.trim(),
      taxRateBp: taxBp ?? 0,
      invoicePrefix: f.invoicePrefix,
      nextInvoiceNo: nextInv,
      receiptPrefix: f.receiptPrefix,
      nextReceiptNo: nextRct,
      signatureName: f.signatureName.trim(),
      logoDataUri: f.logo,
    });
    router.back();
  };

  const currencies = showAll ? CURRENCIES.map((c) => c.code) : [...new Set<string>([f.currency, ...FEATURED_CURRENCIES])];

  return (
    <FormScreen title="Business details" onSave={save} canSave={valid} scrollRef={scroll}>
      <FormSection title="Details" hint="Printed at the top of every document.">
        <TextField label="Business name" value={f.name} onChangeText={(name) => set({ name })} autoCapitalize="words" />
        <TextField label="Phone or WhatsApp" value={f.phone} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" />
        <TextField label="Email (optional)" value={f.email} onChangeText={(email) => set({ email })} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Address (optional)" value={f.address} onChangeText={(address) => set({ address })} placeholder="City, country" />
        <TextField label="Tax ID (optional)" value={f.taxId} onChangeText={(taxId) => set({ taxId })} placeholder="TIN, VAT No. or EIN" autoCapitalize="characters" />
      </FormSection>

      <FormSection
        title="Logo & signature"
        hint={pro ? 'Shown on every document.' : 'Saved now, shown on documents with Slipcard Pro.'}
        onLayoutY={(y) => (offsets.current.brand = y)}>
        <LogoPicker uri={f.logo} name={f.name} onChange={(logo) => set({ logo })} />
        <TextField label="Signature name" value={f.signatureName} onChangeText={(signatureName) => set({ signatureName })} placeholder="e.g. A. Olumide" autoCapitalize="words" />
        {f.signatureName.trim() ? (
          <View style={[styles.sig, { backgroundColor: colors.wellBg }]}>
            <Txt style={{ fontFamily: fonts.signature, fontSize: 34, lineHeight: 44, color: colors.inkPrimary }} numberOfLines={1}>
              {f.signatureName.trim()}
            </Txt>
            <View style={[styles.sigRule, { backgroundColor: colors.borderStrong }]} />
            <Txt v="axis" color={colors.inkSecondary}>
              Authorised signature
            </Txt>
          </View>
        ) : null}
        {!pro ? <Button label="See Slipcard Pro" variant="secondary" size="S" onPress={() => router.push('/paywall')} style={{ alignSelf: 'flex-start' }} /> : null}
      </FormSection>

      <FormSection title="Currency & tax" hint="Your main currency. Clients can still be billed in theirs." onLayoutY={(y) => (offsets.current.tax = y)}>
        <ChipRow>
          {currencies.map((c) => (
            <Chip key={c} label={c} aside={currencyInfo(c).symbol} active={c === f.currency} onPress={() => set({ currency: c })} />
          ))}
          {!showAll ? <Chip label="More…" onPress={() => setShowAll(true)} /> : null}
        </ChipRow>
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>
            <TextField label="Tax label" value={f.taxLabel} onChangeText={(taxLabel) => set({ taxLabel })} placeholder="VAT" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Default rate %" value={f.tax} onChangeText={(tax) => set({ tax })} keyboardType="decimal-pad" placeholder="0" />
          </View>
        </View>
      </FormSection>

      <FormSection title="Numbering" hint="The next document of each kind gets this number." onLayoutY={(y) => (offsets.current.numbering = y)}>
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>
            <TextField label="Invoice prefix" value={f.invoicePrefix} onChangeText={(invoicePrefix) => set({ invoicePrefix })} autoCapitalize="characters" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Next number" value={f.nextInvoiceNo} onChangeText={(nextInvoiceNo) => set({ nextInvoiceNo })} keyboardType="number-pad" />
          </View>
        </View>
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>
            <TextField label="Receipt prefix" value={f.receiptPrefix} onChangeText={(receiptPrefix) => set({ receiptPrefix })} autoCapitalize="characters" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Next number" value={f.nextReceiptNo} onChangeText={(nextReceiptNo) => set({ nextReceiptNo })} keyboardType="number-pad" />
          </View>
        </View>
      </FormSection>
      {!valid ? (
        <Txt v="secondary" color={colors.statusDanger}>
          {f.name.trim() ? 'Check the tax rate and numbering.' : 'Add your business name.'}
        </Txt>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 10 },
  sig: { borderRadius: radius.field, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 6 },
  sigRule: { height: 1 },
});
