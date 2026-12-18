import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import {
  Coins,
  Database,
  FileDown,
  FileUp,
  Globe,
  Hash,
  ImagePlus,
  Landmark,
  Link2,
  Percent,
  RotateCcw,
  Signature,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { TextField } from '@/components/ui/blocks';
import { Screen, ScreenHeader } from '@/components/ui/chrome';
import { pickLogo } from '@/components/ui/LogoPicker';
import { Group, ListRow, Segmented } from '@/components/ui/lists';
import { toast } from '@/components/ui/motion';
import { Avatar, Button, Card, ICON_STROKE, IconTile, SectionHeader, Txt } from '@/components/ui/primitives';
import { SwatchPicker } from '@/components/ui/swatches';
import { useQuery } from '@/db/client';
import { getBusiness, nextNumber, updateBusiness, type BusinessPatch } from '@/db/repo';
import { seedDemo } from '@/db/seed';
import { BackupError, eraseEverything, pickBackup, restoreBackup, shareBackup } from '@/lib/backup';
import { confirmAction, notify } from '@/lib/confirm';
import { currencyInfo } from '@/lib/currencies';
import { clearOnboarded } from '@/lib/prefs';
import { formatPercent } from '@/lib/money';
import { purchasesAvailable, restore, usePro } from '@/lib/purchases';
import { isTemplateFree } from '@/templates';
import { useTheme, type ThemePref } from '@/theme/ThemeProvider';

const last4 = (s: string) => `•••• ${s.replace(/\s/g, '').slice(-4)}`;

export default function Settings() {
  const { colors, pref, setPref } = useTheme();
  const business = useQuery(getBusiness);
  const pro = usePro();
  const [busy, setBusy] = useState(false);
  // Re-seed the inline identity fields whenever the tab comes back into view.
  const [visit, setVisit] = useState(0);
  useFocusEffect(useCallback(() => setVisit((v) => v + 1), []));

  const onRestore = async () => {
    try {
      const ok = await restore();
      notify(ok ? 'Pro restored' : 'Nothing to restore', ok ? 'Welcome back.' : 'No active Pro subscription was found for this account.');
    } catch {
      notify('Not available here', 'Purchases are available in the iOS and Android apps.');
    }
  };

  const onTheme = (id: string) => {
    if (!pro && !isTemplateFree(id)) return router.push('/paywall');
    updateBusiness({ templateId: id });
  };

  const onBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await shareBackup();
      // The web build downloads the file; on phones the share sheet speaks for itself.
      if (Platform.OS === 'web') toast('Backup downloaded');
    } catch {
      notify('Could not export', 'Sharing is not available on this device.');
    } finally {
      setBusy(false);
    }
  };

  const onRestoreBackup = async () => {
    try {
      const data = await pickBackup();
      if (!data) return;
      const when = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'an earlier date';
      const n = data.documents.length;
      const ok = await confirmAction(
        'Replace everything on this phone?',
        `This backup from ${when} has ${n} ${n === 1 ? 'document' : 'documents'} and ${data.clients.length} clients. Everything here now will be replaced. Export a backup first if you want to keep it.`,
        'Replace',
        true,
      );
      if (!ok) return;
      restoreBackup(data);
      setVisit((v) => v + 1);
      toast('Backup restored');
    } catch (e) {
      notify('Could not restore', e instanceof BackupError ? e.message : 'Nothing was changed. Please try again.');
    }
  };

  const onSeed = async () => {
    if (await confirmAction('Load sample data?', 'Adds a sample business, nine clients and a week of receipts and invoices.', 'Load')) {
      seedDemo();
      toast('Sample data loaded');
    }
  };

  const onReset = async () => {
    const ok = await confirmAction(
      'Erase everything and start over?',
      'Deletes your business details, clients, items and documents on this phone, then shows the welcome screens again.',
      'Erase',
      true,
    );
    if (!ok) return;
    eraseEverything();
    clearOnboarded();
    router.replace('/welcome');
  };

  return (
    <Screen dock keyboardShouldPersistTaps="handled" header={<ScreenHeader title="Settings" />}>
      <IdentityCard key={visit} business={business} />

      {pro ? (
        <Card style={styles.proActive}>
          <IconTile icon={Sparkles} />
          <Txt v="bodyStrong" style={{ flex: 1 }}>
            Slipcard Pro is active
          </Txt>
        </Card>
      ) : (
        <Card style={{ gap: 6, backgroundColor: colors.alertBg }}>
          <Txt v="title">Your logo and signature on every document.</Txt>
          <Txt v="secondary" color={colors.inkSecondary}>
            All five themes, no “Made with Slipcard” line, and a Verified mark on receipts.
          </Txt>
          <Button label="See plans" size="M" onPress={() => router.push('/paywall')} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
        </Card>
      )}

      <View>
        <SectionHeader title="Payout details" />
        <Group>
          <ListRow
            icon={Landmark}
            title="Bank account"
            subtitle={business.accountNumber ? `${business.bankName || 'Bank'} ${last4(business.accountNumber)}` : 'Not added'}
            chevron
            onPress={() => router.push({ pathname: '/payout', params: { kind: 'bank' } })}
          />
          <ListRow
            icon={Globe}
            title="IBAN / SWIFT"
            subtitle={business.iban ? `IBAN ${last4(business.iban)}${business.swift ? ` · ${business.swift}` : ''}` : 'Not added'}
            chevron
            onPress={() => router.push({ pathname: '/payout', params: { kind: 'iban' } })}
          />
          <ListRow
            icon={Link2}
            title="Payment link"
            subtitle={business.payLink ? business.payLinkProvider || business.payLink : 'Not added'}
            chevron
            onPress={() => router.push({ pathname: '/payout', params: { kind: 'link' } })}
          />
        </Group>
      </View>

      <View>
        <SectionHeader title="Default currency & tax" />
        <Group>
          <ListRow
            icon={Coins}
            title="Currency"
            value={`${business.currency} · ${currencyInfo(business.currency).name}`}
            onPress={() => router.push({ pathname: '/business', params: { focus: 'tax' } })}
          />
          <ListRow
            icon={Percent}
            title="Tax"
            value={business.taxRateBp ? `${business.taxLabel} ${formatPercent(business.taxRateBp)}%` : 'None'}
            onPress={() => router.push({ pathname: '/business', params: { focus: 'tax' } })}
          />
          <ListRow
            icon={Hash}
            title="Numbering"
            value={`${nextNumber('invoice', business)} · ${nextNumber('receipt', business)}`}
            onPress={() => router.push({ pathname: '/business', params: { focus: 'numbering' } })}
          />
        </Group>
      </View>

      <View>
        <SectionHeader title="Brand theme & signature" />
        <Group>
          <View style={styles.themeRow}>
            <Txt v="eyebrow" color={colors.inkSecondary}>
              Default theme
            </Txt>
            <SwatchPicker value={business.templateId} onChange={onTheme} pro={pro} />
          </View>
          <ListRow
            icon={Signature}
            title="Signature"
            subtitle={business.signatureName ? business.signatureName : pro ? 'Not added' : 'Pro'}
            chevron
            onPress={() => router.push({ pathname: '/business', params: { focus: 'brand' } })}
          />
        </Group>
      </View>

      <View>
        <SectionHeader title="Backup & export" />
        <Group>
          <ListRow icon={FileDown} title={busy ? 'Preparing backup…' : 'Export backup'} subtitle="Clients, items and documents as JSON" chevron onPress={onBackup} />
          <ListRow icon={FileUp} title="Restore from backup" subtitle="Replaces what's on this phone" chevron onPress={onRestoreBackup} />
          {purchasesAvailable() ? <ListRow icon={RotateCcw} title="Restore purchases" chevron onPress={onRestore} /> : null}
          {__DEV__ ? <ListRow icon={Database} title="Load sample data" subtitle="Developer only" chevron onPress={onSeed} /> : null}
          {__DEV__ ? <ListRow icon={Trash2} title="Reset app" subtitle="Developer only · erase all, see onboarding" chevron onPress={onReset} /> : null}
        </Group>
      </View>

      <View>
        <SectionHeader title="Appearance" />
        <Segmented<ThemePref>
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          value={pref}
          onChange={setPref}
        />
      </View>

      <Txt v="secondary" color={colors.inkMuted} style={{ textAlign: 'center' }}>
        Slipcard {Constants.expoConfig?.version ?? ''} · Everything stays on this phone
      </Txt>
    </Screen>
  );
}

type Identity = Pick<ReturnType<typeof getBusiness>, 'name' | 'address' | 'phone' | 'taxId' | 'logoDataUri'>;

/**
 * Business identity, edited in place. Fields save when they lose focus; the
 * logo saves as soon as it is picked (Pro shows it on documents).
 */
function IdentityCard({ business }: { business: Identity }) {
  const { colors } = useTheme();
  const [f, setF] = useState({ name: business.name, address: business.address, phone: business.phone, taxId: business.taxId });
  const commit = (key: keyof typeof f) => () => {
    const v = f[key].trim();
    if (v !== business[key]) updateBusiness({ [key]: v } as BusinessPatch);
  };
  const onLogo = async () => {
    const uri = await pickLogo();
    if (uri) updateBusiness({ logoDataUri: uri });
  };

  return (
    <Card style={{ gap: 16 }}>
      <View style={styles.identityHead}>
        <Pressable onPress={onLogo} accessibilityRole="button" accessibilityLabel={business.logoDataUri ? 'Change logo' : 'Add logo'}>
          {business.logoDataUri || f.name.trim() ? (
            <Avatar name={f.name || 'Business'} size={56} uri={business.logoDataUri} />
          ) : (
            <View style={[styles.logoEmpty, { backgroundColor: colors.iconWell }]}>
              <ImagePlus size={22} color={colors.inkSecondary} strokeWidth={ICON_STROKE} />
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="title" numberOfLines={1}>
            {f.name.trim() || 'Your business'}
          </Txt>
          <Txt v="secondary" color={colors.inkSecondary} numberOfLines={1}>
            {f.address || f.phone || 'Shown at the top of every document'}
          </Txt>
        </View>
        <Button label={business.logoDataUri ? 'Change logo' : 'Add logo'} variant="secondary" size="S" onPress={onLogo} />
      </View>
      <TextField label="Business name" value={f.name} onChangeText={(name) => setF({ ...f, name })} onBlur={commit('name')} autoCapitalize="words" />
      <TextField label="Address" value={f.address} onChangeText={(address) => setF({ ...f, address })} onBlur={commit('address')} placeholder="Street, city" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <TextField label="Phone" value={f.phone} onChangeText={(phone) => setF({ ...f, phone })} onBlur={commit('phone')} keyboardType="phone-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="TIN" value={f.taxId} onChangeText={(taxId) => setF({ ...f, taxId })} onBlur={commit('taxId')} autoCapitalize="characters" />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  proActive: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  themeRow: { padding: 16, gap: 10 },
  identityHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logoEmpty: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
