import { router } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, ScreenHeader } from '@/components/ui/chrome';
import { ChipGroup, ChipRow, Group, ListRow } from '@/components/ui/lists';
import { Button, Card, ICON_STROKE, IconButton, SectionHeader, Txt } from '@/components/ui/primitives';
import { useQuery } from '@/db/client';
import { getBusiness, listDocuments, type DocFilter } from '@/db/repo';
import type { Document } from '@/db/schema';
import { docRow } from '@/document/rows';
import { monthName } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, layout, radius } from '@/theme/tokens';

const ANY = '__any';
const FILTERS: { value: DocFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'overdue', label: 'Overdue' },
];

/** Space the docked "Create document" pill needs above the floating nav. */
const CTA_LIFT = 12;

export default function Documents() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<DocFilter>('all');
  const [currency, setCurrency] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const business = useQuery(getBusiness);
  const docs = useQuery(() => listDocuments(filter, search.trim()), [filter, search]);
  const base = business.currency;

  const currencies = useMemo(() => [...new Set(docs.map((d) => d.currency))].sort((a, b) => (a === base ? -1 : b === base ? 1 : a.localeCompare(b))), [docs, base]);
  const shown = currency ? docs.filter((d) => d.currency === currency) : docs;

  const groups = useMemo(() => {
    const out: { title: string; total: number; items: Document[] }[] = [];
    for (const d of shown) {
      const at = new Date(d.createdAt);
      const title = `${monthName(at)} ${at.getFullYear()}`;
      let g = out.find((x) => x.title === title);
      if (!g) out.push((g = { title, total: 0, items: [] }));
      g.items.push(d);
      g.total += d.baseTotalMinor;
    }
    return out;
  }, [shown]);

  const narrowed = !!search || filter !== 'all' || !!currency;
  const dockBottom = Math.max(insets.bottom, 12) + 4;
  const ctaBottom = dockBottom + layout.dockHeight + CTA_LIFT;

  const toggleSearch = () => {
    if (searching) {
      setSearch('');
      setCurrency(null);
    }
    setSearching(!searching);
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        dock
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: ctaBottom + layout.ctaHeight + 24 }}
        header={
          <ScreenHeader
            title="Docs"
            right={<IconButton icon={searching ? X : Search} label={searching ? 'Close search' : 'Search documents'} onPress={toggleSearch} />}
          />
        }>
        <View style={{ gap: 12, marginTop: -8 }}>
          {searching ? (
            <View style={[styles.search, { backgroundColor: colors.bgSurface }]}>
              <Search size={18} color={colors.inkMuted} strokeWidth={ICON_STROKE} />
              <TextInput
                autoFocus
                value={search}
                onChangeText={setSearch}
                placeholder="Search by client or number"
                placeholderTextColor={colors.inkMuted}
                style={[styles.input, { color: colors.inkPrimary }]}
                returnKeyType="search"
                accessibilityLabel="Search documents"
              />
              {search ? (
                <Pressable onPress={() => setSearch('')} hitSlop={10} accessibilityLabel="Clear search">
                  <X size={16} color={colors.inkSecondary} strokeWidth={ICON_STROKE} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <ChipRow>
            <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />
          </ChipRow>
          {searching && currencies.length > 1 ? (
            <ChipRow>
              <ChipGroup
                options={[{ value: ANY, label: 'Any currency' }, ...currencies.map((c) => ({ value: c, label: c }))]}
                value={currency ?? ANY}
                onChange={(c) => setCurrency(c === ANY || c === currency ? null : c)}
              />
            </ChipRow>
          ) : null}
        </View>

        {groups.map((g) => (
          <View key={g.title}>
            <SectionHeader title={g.title} aside={formatMoney(g.total, base, { trimZeros: true })} />
            <Group>
              {g.items.map((d) => (
                <ListRow key={d.id} {...docRow(d, base, () => router.push(`/doc/${d.id}`))} />
              ))}
            </Group>
          </View>
        ))}

        {shown.length === 0 ? (
          <Card style={styles.empty}>
            <Txt v="title">{narrowed ? 'Nothing matches' : 'No documents yet'}</Txt>
            <Txt v="secondary" color={colors.inkSecondary} style={{ textAlign: 'center' }}>
              {narrowed ? 'Try another filter, or clear the search.' : 'Receipts and invoices you create will appear here, newest first.'}
            </Txt>
          </Card>
        ) : null}
      </Screen>
      <View pointerEvents="box-none" style={[styles.cta, { bottom: ctaBottom }]}>
        <Button label="Create document" onPress={() => router.push('/new')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 16, borderRadius: radius.pill },
  input: { flex: 1, outlineWidth: 0, fontFamily: fonts.medium, fontSize: 15, paddingVertical: 0 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 28 },
  cta: { position: 'absolute', left: layout.rail, right: layout.rail },
});
