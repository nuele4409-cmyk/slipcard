import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, StatusPill, Txt } from '@/components/ui/primitives';
import { RECEIPT_LAYOUT_WIDTH } from '@/config';
import { DocumentCard } from '@/document/DocumentCard';
import { sampleDocView } from '@/document/sample';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, fonts, layout, radius } from '@/theme/tokens';

const SCALE = 0.62;

export default function Welcome() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [sample] = useState(() => sampleDocView({ templateId: 'forest', kind: 'receipt' }));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas, paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}>
      <View style={styles.stage}>
        <View style={[styles.card, elevation.card]}>
          <DocumentCard doc={sample} />
        </View>
        <View style={[styles.chip, elevation.card, { backgroundColor: colors.bgSurface }]}>
          <StatusPill tone="positive" label="Paid" />
          <Txt v="status" color={colors.inkSecondary}>
            Sent on WhatsApp
          </Txt>
        </View>
      </View>
      <View style={styles.copy}>
        <Txt v="displayLarge" style={{ letterSpacing: -1.26 }}>
          Receipts your customers trust.
        </Txt>
        <Txt v="body" color={colors.inkSecondary} style={{ fontFamily: fonts.regular }}>
          Branded invoices and receipts in any currency, ready for WhatsApp in seconds.
        </Txt>
        <Button label="Get started" onPress={() => router.push('/setup')} style={{ marginTop: 14 }} />
        <Txt v="secondary" color={colors.inkMuted} style={{ textAlign: 'center' }}>
          No account needed · Works offline
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, overflow: 'hidden', alignItems: 'center' },
  card: {
    position: 'absolute',
    top: 28,
    left: '50%',
    marginLeft: (-RECEIPT_LAYOUT_WIDTH * SCALE) / 2,
    width: RECEIPT_LAYOUT_WIDTH,
    borderRadius: radius.document,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '-4deg' }, { scale: SCALE }],
    transformOrigin: 'top left',
  },
  chip: { position: 'absolute', bottom: 18, flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingLeft: 8, paddingRight: 14, borderRadius: radius.pill },
  copy: { paddingHorizontal: layout.rail, gap: 10 },
});
