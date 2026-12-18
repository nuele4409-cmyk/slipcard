import { router } from 'expo-router';
import { Pencil, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Group, ListRow } from '@/components/ui/lists';
import { Avatar, Badge, Button, Hairline, IconButton, Money, Txt } from '@/components/ui/primitives';
import { useQuery } from '@/db/client';
import { clientHistory, type ClientRow } from '@/db/repo';
import { docRow } from '@/document/rows';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, radius, type } from '@/theme/tokens';

/** Bottom sheet with a client's totals, billing details and past documents. */
export function ClientSheet({ client, base, onClose }: { client: ClientRow | null; base: string; onClose: () => void }) {
  return (
    <Modal visible={!!client} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {client ? <SheetBody client={client} base={base} onClose={onClose} /> : null}
    </Modal>
  );
}

function SheetBody({ client, base, onClose }: { client: ClientRow; base: string; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const history = useQuery(() => clientHistory(client.id), [client.id]);
  const currency = client.currency || base;
  const subtitle = client.address || client.email || client.phone;

  const go = (href: Parameters<typeof router.push>[0]) => {
    onClose();
    router.push(href);
  };

  return (
    <View style={styles.root}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: colors.bgCanvas, paddingBottom: insets.bottom + 16 }]}>
        <View style={[styles.grabber, { backgroundColor: colors.inkMuted }]} />
        <View style={styles.head}>
          <Avatar name={client.name} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="title" numberOfLines={1}>
              {client.name}
            </Txt>
            {subtitle ? (
              <Txt v="secondary" color={colors.inkSecondary} numberOfLines={1}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
          <IconButton icon={X} label="Close" onPress={onClose} />
        </View>

        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: colors.bgSurface }]}>
            <Txt v="secondary" color={colors.inkSecondary}>
              Total billed · {base}
            </Txt>
            <Money amount={history.billedMinor} currency={base} v="heroMetric" numberOfLines={1} />
            {history.owedMinor > 0 ? (
              <Txt v="secondary" color={colors.statusDanger} style={type.num}>
                {formatMoney(history.owedMinor, base, { trimZeros: true })} still unpaid
              </Txt>
            ) : (
              <Txt v="secondary" color={colors.inkSecondary}>
                {history.docs.length ? 'All paid up.' : 'Nothing billed yet.'}
              </Txt>
            )}
            <Hairline style={{ marginVertical: 8 }} />
            <Detail label="Tax ID / VAT" value={client.taxId || 'Not added'} muted={!client.taxId} />
            <View style={styles.detail}>
              <Txt v="secondary" color={colors.inkSecondary}>
                Default currency
              </Txt>
              <Badge label={currency} />
            </View>
          </View>

          {history.docs.length ? (
            <View style={{ gap: 8 }}>
              <Txt v="eyebrow" color={colors.inkSecondary} style={{ paddingHorizontal: 4 }}>
                Past documents
              </Txt>
              <Group>
                {history.docs.slice(0, 8).map((d) => (
                  <ListRow key={d.id} {...docRow(d, base, () => go(`/doc/${d.id}`))} avatar={undefined} title={d.kind === 'invoice' ? 'Invoice' : 'Receipt'} />
                ))}
              </Group>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.actions}>
          <Button label="Edit" variant="secondary" icon={Pencil} onPress={() => go({ pathname: '/client', params: { id: client.id } })} style={{ flex: 1 }} />
          <Button label="New invoice" onPress={() => go({ pathname: '/new', params: { kind: 'invoice', client: client.id } })} style={{ flex: 1.4 }} />
        </View>
      </View>
    </View>
  );
}

function Detail({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.detail}>
      <Txt v="secondary" color={colors.inkSecondary}>
        {label}
      </Txt>
      <Txt v="body" color={muted ? colors.inkMuted : colors.inkPrimary} style={type.num} numberOfLines={1}>
        {value}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: layout.rail, paddingTop: 10, gap: 16 },
  grabber: { width: 36, height: 5, borderRadius: 3, alignSelf: 'center', opacity: 0.4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  card: { borderRadius: radius.card, padding: 18, gap: 4 },
  detail: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 34, gap: 12 },
  actions: { flexDirection: 'row', gap: 10 },
});
