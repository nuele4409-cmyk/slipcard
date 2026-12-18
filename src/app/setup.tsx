import { getLocales } from 'expo-localization';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TextField } from '@/components/ui/blocks';
import { ChipGroup } from '@/components/ui/lists';
import { LogoPicker } from '@/components/ui/LogoPicker';
import { Button, Card, IconButton, Txt } from '@/components/ui/primitives';
import { getBusiness, updateBusiness } from '@/db/repo';
import { currencyForRegion, currencyInfo } from '@/lib/currencies';
import { setOnboarded } from '@/lib/prefs';
import { useTheme } from '@/theme/ThemeProvider';
import { layout } from '@/theme/tokens';

/** Same four pills as the builder; the detected local currency joins them if it isn't one. */
const PILL_CURRENCIES = ['NGN', 'USD', 'EUR', 'GBP'];

export default function Setup() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [b] = useState(getBusiness);
  const [name, setName] = useState(b.name);
  const [phone, setPhone] = useState(b.phone);
  const [logo, setLogo] = useState<string | null>(b.logoDataUri);
  const [currency, setCurrency] = useState(() => (b.name ? b.currency : currencyForRegion(getLocales()[0]?.regionCode, b.currency)));
  const [detected] = useState(currency);
  const choices = [...new Set<string>([...PILL_CURRENCIES, detected])];

  const done = () => {
    updateBusiness({ name: name.trim(), phone: phone.trim(), currency, logoDataUri: logo });
    setOnboarded();
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} />
        <Txt v="screen" style={{ flex: 1 }} numberOfLines={1}>
          Your business
        </Txt>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
          <Txt v="secondary" color={colors.inkSecondary} style={{ paddingHorizontal: 4 }}>
            This is what customers see at the top of every receipt. You can change it later.
          </Txt>

          <Card style={styles.card}>
            <Txt v="title">Business identity</Txt>
            <LogoPicker uri={logo} name={name} onChange={setLogo} />
            <TextField label="Business name" value={name} onChangeText={setName} placeholder="e.g. Ade Fabrics & Tailoring" autoCapitalize="words" autoFocus />
            <TextField label="Phone or WhatsApp" value={phone} onChangeText={setPhone} placeholder="+234 803 555 0142" keyboardType="phone-pad" />
          </Card>

          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <Txt v="title">Main currency</Txt>
              <Txt v="secondary" color={colors.inkMuted}>
                {currencyInfo(currency).name}
              </Txt>
            </View>
            <ChipGroup wrap onCard options={choices.map((c) => ({ value: c, label: c }))} value={currency} onChange={setCurrency} />
            <Txt v="secondary" color={colors.inkSecondary}>
              Totals roll up in this currency. You can still bill clients in others.
            </Txt>
          </Card>
        </ScrollView>
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
          <Button label="Continue" disabled={!name.trim()} onPress={done} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: layout.rail, paddingBottom: 12 },
  body: { paddingHorizontal: layout.rail, paddingTop: 4, gap: 14, paddingBottom: 32 },
  card: { gap: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  bar: { paddingHorizontal: layout.rail, paddingTop: 12 },
});
