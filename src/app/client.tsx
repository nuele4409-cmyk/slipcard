import { router, useLocalSearchParams } from 'expo-router';
import { Trash } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { TextField } from '@/components/ui/blocks';
import { FormScreen, FormSection } from '@/components/ui/FormScreen';
import { Chip, ChipRow } from '@/components/ui/lists';
import { Button, Txt } from '@/components/ui/primitives';
import { clientStats, deleteClient, getBusiness, getClient, saveClient } from '@/db/repo';
import { confirmAction } from '@/lib/confirm';
import { FEATURED_CURRENCIES, currencyInfo } from '@/lib/currencies';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

export default function ClientEditor() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [base] = useState(() => getBusiness().currency);
  const [existing] = useState(() => (id ? getClient(id) : undefined));
  const [stats] = useState(() => (id ? clientStats(id) : null));
  const [f, setF] = useState({
    name: existing?.name ?? '',
    phone: existing?.phone ?? '',
    email: existing?.email ?? '',
    address: existing?.address ?? '',
    taxId: existing?.taxId ?? '',
    currency: existing?.currency || base,
  });
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const choices = [...new Set<string>([base, f.currency, ...FEATURED_CURRENCIES])];

  const save = () => {
    saveClient({ ...f, currency: f.currency === base ? '' : f.currency }, existing?.id);
    router.back();
  };

  const remove = async () => {
    if (!(await confirmAction(`Delete ${existing!.name}?`, 'Their past documents stay as they are.', 'Delete', true))) return;
    deleteClient(existing!.id);
    router.back();
  };

  return (
    <FormScreen title={existing ? existing.name : 'New client'} onSave={save} canSave={f.name.trim() !== ''}>
      {stats && stats.count > 0 ? (
        <Txt v="secondary" color={colors.inkSecondary} style={{ fontVariant: ['tabular-nums'] }}>
          {stats.count} {stats.count === 1 ? 'document' : 'documents'}
          {stats.unpaidMinor > 0 ? ` · ${formatMoney(stats.unpaidMinor, base, { trimZeros: true })} unpaid` : ' · all paid'}
        </Txt>
      ) : null}
      <FormSection title="Contact">
        <TextField label="Name" value={f.name} onChangeText={(name) => set({ name })} autoCapitalize="words" autoFocus={!existing} />
        <TextField label="WhatsApp number" value={f.phone} onChangeText={(phone) => set({ phone })} keyboardType="phone-pad" />
        <TextField label="Email (optional)" value={f.email} onChangeText={(email) => set({ email })} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Address (optional)" value={f.address} onChangeText={(address) => set({ address })} />
      </FormSection>
      <FormSection title="Billing" hint="New documents for this client start in this currency.">
        <ChipRow>
          {choices.map((c) => (
            <Chip key={c} label={c} aside={currencyInfo(c).symbol} active={c === f.currency} onPress={() => set({ currency: c })} />
          ))}
        </ChipRow>
        <TextField label="Tax ID (optional)" value={f.taxId} onChangeText={(taxId) => set({ taxId })} placeholder="VAT No., EIN or TIN" autoCapitalize="characters" />
      </FormSection>
      {existing ? (
        <View>
          <Button label="Delete client" variant="ghost" size="M" icon={Trash} onPress={remove} />
        </View>
      ) : null}
    </FormScreen>
  );
}
