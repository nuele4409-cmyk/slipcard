import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextField } from '@/components/ui/blocks';
import { FormScreen, FormSection } from '@/components/ui/FormScreen';
import { Segmented } from '@/components/ui/lists';
import { CopyButton } from '@/components/ui/motion';
import { Txt } from '@/components/ui/primitives';
import { getBusiness, updateBusiness } from '@/db/repo';
import type { PayoutKind } from '@/db/schema';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, radius } from '@/theme/tokens';

const HINTS: Record<PayoutKind, string> = {
  bank: 'For local transfers: NUBAN, UK sort code, US routing number.',
  iban: 'For clients abroad: IBAN with SWIFT/BIC.',
  link: 'Paystack, Flutterwave, Stripe or PayPal links.',
};

export default function PayoutEditor() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ kind?: PayoutKind }>();
  const [b] = useState(getBusiness);
  const [kind, setKind] = useState<PayoutKind>(params.kind === 'bank' || params.kind === 'iban' || params.kind === 'link' ? params.kind : b.payoutKind);
  const [f, setF] = useState({
    bankName: b.bankName,
    accountName: b.accountName || b.name,
    accountNumber: b.accountNumber,
    bankCode: b.bankCode,
    iban: b.iban,
    swift: b.swift,
    payLink: b.payLink,
    payLinkProvider: b.payLinkProvider,
    paymentNote: b.paymentNote,
  });
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const save = () => {
    updateBusiness({ payoutKind: kind, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])) });
    router.back();
  };

  const preview =
    kind === 'iban'
      ? [['IBAN', f.iban], ['SWIFT/BIC', f.swift], ['Account name', f.accountName]]
      : kind === 'link'
        ? [['Pay online', f.payLink], ['Provider', f.payLinkProvider]]
        : [['Bank', f.bankName], ['Account', f.accountNumber], ['Account name', f.accountName], ...(f.bankCode ? [['Sort / routing', f.bankCode]] : [])];

  const filled = preview.filter(([, v]) => v.trim());

  return (
    <FormScreen title="Payout methods" onSave={save}>
      <FormSection title="Printed on invoices" hint={HINTS[kind]}>
        <Segmented<PayoutKind>
          options={[
            { value: 'bank', label: 'Local bank' },
            { value: 'iban', label: 'IBAN' },
            { value: 'link', label: 'Payment link' },
          ]}
          value={kind}
          onChange={setKind}
        />
        {kind === 'bank' ? (
          <>
            <TextField label="Bank" value={f.bankName} onChangeText={(bankName) => set({ bankName })} placeholder="e.g. GTBank" autoCapitalize="words" />
            <TextField label="Account number" value={f.accountNumber} onChangeText={(accountNumber) => set({ accountNumber })} keyboardType="number-pad" />
            <TextField label="Account name" value={f.accountName} onChangeText={(accountName) => set({ accountName })} autoCapitalize="words" />
            <TextField label="Sort code or routing number (optional)" value={f.bankCode} onChangeText={(bankCode) => set({ bankCode })} keyboardType="number-pad" />
          </>
        ) : kind === 'iban' ? (
          <>
            <TextField label="IBAN" value={f.iban} onChangeText={(iban) => set({ iban: iban.toUpperCase() })} autoCapitalize="characters" placeholder="GB29 NWBK 6016 1331 9268 19" />
            <TextField label="SWIFT / BIC" value={f.swift} onChangeText={(swift) => set({ swift: swift.toUpperCase() })} autoCapitalize="characters" />
            <TextField label="Account name" value={f.accountName} onChangeText={(accountName) => set({ accountName })} autoCapitalize="words" />
            <TextField label="Bank (optional)" value={f.bankName} onChangeText={(bankName) => set({ bankName })} autoCapitalize="words" />
          </>
        ) : (
          <>
            <TextField label="Payment link" value={f.payLink} onChangeText={(payLink) => set({ payLink })} keyboardType="url" autoCapitalize="none" placeholder="paystack.com/pay/yourname" />
            <TextField label="Provider (optional)" value={f.payLinkProvider} onChangeText={(payLinkProvider) => set({ payLinkProvider })} placeholder="Paystack" autoCapitalize="words" />
          </>
        )}
      </FormSection>

      <View style={[styles.preview, elevation.card, { backgroundColor: colors.receiptPaper }]}>
        <View style={styles.kv}>
          <Txt v="axis" color={colors.inkSecondary} style={{ flex: 1 }}>
            Payment details · preview
          </Txt>
          {filled.length ? <CopyButton text={filled.map(([k, v]) => `${k}: ${v}`).join('\n')} onCard a11yLabel="Copy payment details" /> : null}
        </View>
        {preview.map(([k, v]) => (
          <View key={k} style={styles.kv}>
            <Txt v="secondary" color={colors.inkSecondary} style={{ width: 100 }} numberOfLines={1}>
              {k}
            </Txt>
            <Txt v="numericId" style={{ flex: 1, textAlign: 'right' }} numberOfLines={1}>
              {v || '—'}
            </Txt>
          </View>
        ))}
      </View>

      <FormSection title="Note to clients" hint="Optional line under the payment details.">
        <TextField label="Note" value={f.paymentNote} onChangeText={(paymentNote) => set({ paymentNote })} placeholder="Please use the invoice number as reference." multiline />
      </FormSection>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  preview: { borderRadius: radius.card, padding: 16, gap: 10 },
  kv: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
