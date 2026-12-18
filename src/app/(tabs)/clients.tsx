import { router } from 'expo-router';
import { Plus, Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ClientSheet } from '@/components/clients/ClientSheet';
import { Screen, ScreenHeader } from '@/components/ui/chrome';
import { ChipGroup, ChipRow, Group, ListRow } from '@/components/ui/lists';
import { Button, Card, ICON_STROKE, IconButton, Money, SectionHeader, Txt } from '@/components/ui/primitives';
import { useQuery } from '@/db/client';
import { clientDirectory, getBusiness, type ClientRow } from '@/db/repo';
import { daysUntil } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

const ALL = '__all';

function owesStatus(c: ClientRow) {
  if (!c.nextDue) return { tone: 'warning' as const, label: `${c.owedCount} Unpaid` };
  const n = daysUntil(c.nextDue);
  if (n < 0) return { tone: 'danger' as const, label: 'Overdue' };
  if (n === 0) return { tone: 'warning' as const, label: 'Due today' };
  return { tone: 'warning' as const, label: `Due in ${n} ${n === 1 ? 'day' : 'days'}` };
}

/** Location if we have one, else email, else the WhatsApp number. */
function clientLine(c: ClientRow) {
  return c.address || c.email || c.phone || (c.docCount ? `${c.docCount} ${c.docCount === 1 ? 'document' : 'documents'}` : 'No documents yet');
}

export default function Clients() {
  const { colors } = useTheme();
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [currency, setCurrency] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const business = useQuery(getBusiness);
  const all = useQuery(() => clientDirectory(search.trim()), [search]);
  const base = business.currency;

  const currencies = useMemo(
    () => [...new Set(all.map((c) => c.currency || base))].sort((a, b) => (a === base ? -1 : b === base ? 1 : a.localeCompare(b))),
    [all, base],
  );
  const list = currency ? all.filter((c) => (c.currency || base) === currency) : all;
  const owing = list.filter((c) => c.owedMinor > 0).sort((a, b) => (a.nextDue ?? '9').localeCompare(b.nextDue ?? '9'));
  const owedTotal = owing.reduce((s, c) => s + c.owedMinor, 0);
  const owedCount = owing.reduce((s, c) => s + c.owedCount, 0);
  const open = all.find((c) => c.id === openId) ?? null;

  const toggleSearch = () => {
    if (searching) setSearch('');
    setSearching(!searching);
  };

  return (
    <>
      <Screen
        dock
        keyboardShouldPersistTaps="handled"
        header={
          <ScreenHeader
            title="Clients"
            right={
              <>
                <IconButton icon={searching ? X : Search} label={searching ? 'Close search' : 'Search clients'} onPress={toggleSearch} />
                <IconButton icon={Plus} label="Add client" onPress={() => router.push('/client')} />
              </>
            }
          />
        }>
        <Card style={{ gap: 4 }}>
          <Txt v="secondary" color={colors.inkSecondary}>
            Owed to you · {base}
          </Txt>
          <Money amount={owedTotal} currency={base} v="heroMetric" numberOfLines={1} />
          <Txt v="secondary" color={colors.inkSecondary} style={{ fontVariant: ['tabular-nums'] }}>
            {owedCount === 0
              ? 'Everyone is paid up.'
              : `${owedCount} unpaid ${owedCount === 1 ? 'invoice' : 'invoices'} across ${owing.length} ${owing.length === 1 ? 'client' : 'clients'}`}
          </Txt>
        </Card>

        {searching || currencies.length > 1 ? (
          <View style={{ gap: 12 }}>
            {searching ? (
              <View style={[styles.search, { backgroundColor: colors.bgSurface }]}>
                <Search size={18} color={colors.inkMuted} strokeWidth={ICON_STROKE} />
                <TextInput
                  autoFocus
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search clients"
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.input, { color: colors.inkPrimary }]}
                  accessibilityLabel="Search clients"
                />
                {search ? (
                  <Pressable onPress={() => setSearch('')} hitSlop={10} accessibilityLabel="Clear search">
                    <X size={16} color={colors.inkSecondary} strokeWidth={ICON_STROKE} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            {currencies.length > 1 ? (
              <ChipRow>
                <ChipGroup
                  options={[{ value: ALL, label: 'All' }, ...currencies.map((c) => ({ value: c, label: c }))]}
                  value={currency ?? ALL}
                  onChange={(c) => setCurrency(c === ALL || c === currency ? null : c)}
                />
              </ChipRow>
            ) : null}
          </View>
        ) : null}

        {owing.length ? (
          <View>
            <SectionHeader title="Owes you" />
            <Group>
              {owing.map((c) => (
                <ListRow
                  key={c.id}
                  title={c.name}
                  subtitle={`${c.owedCount} ${c.owedCount === 1 ? 'invoice' : 'invoices'}`}
                  avatar={{ name: c.name }}
                  amount={{ value: c.owedMinor, currency: base }}
                  status={owesStatus(c)}
                  onPress={() => setOpenId(c.id)}
                />
              ))}
            </Group>
          </View>
        ) : null}

        {list.length ? (
          <View>
            <SectionHeader title="All clients" aside={String(list.length)} />
            <View style={{ gap: 8 }}>
              {list.map((c) => (
                <Group key={c.id}>
                  <ListRow title={c.name} subtitle={clientLine(c)} avatar={{ name: c.name }} badge={c.currency || base} onPress={() => setOpenId(c.id)} />
                </Group>
              ))}
            </View>
          </View>
        ) : (
          <Card style={styles.empty}>
            <Txt v="title">{search ? 'No clients match' : 'No clients yet'}</Txt>
            <Txt v="secondary" color={colors.inkSecondary} style={{ textAlign: 'center' }}>
              {search ? 'Try a different name.' : 'Clients are saved automatically the first time you bill them.'}
            </Txt>
            {!search ? <Button label="Add a client" size="M" onPress={() => router.push('/client')} style={{ alignSelf: 'stretch', marginTop: 8 }} /> : null}
          </Card>
        )}
      </Screen>
      <ClientSheet client={open} base={base} onClose={() => setOpenId(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 16, borderRadius: radius.pill },
  input: { flex: 1, outlineWidth: 0, fontFamily: fonts.medium, fontSize: 15, paddingVertical: 0 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 28 },
});
