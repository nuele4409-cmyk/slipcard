import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Check, Download, Ellipsis, FileText, Pencil, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionButton, CopyButton, HoldButton, toast } from '@/components/ui/motion';
import { Button, Card, IconButton, StatusPill, Txt } from '@/components/ui/primitives';
import { SwatchPicker } from '@/components/ui/swatches';
import { RECEIPT_LAYOUT_WIDTH } from '@/config';
import { useQuery } from '@/db/client';
import { notify } from '@/lib/confirm';
import { deleteDocument, getBusiness, getDocument, setPaid, setTemplate } from '@/db/repo';
import { DocumentCard, type CardRef } from '@/document/DocumentCard';
import { savePng, sharePdf, sharePng } from '@/document/export';
import { buildDocView } from '@/document/model';
import { docStatus } from '@/document/rows';
import { formatMoney } from '@/lib/money';
import { usePro } from '@/lib/purchases';
import { isTemplateFree } from '@/templates';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation, layout, radius } from '@/theme/tokens';

/** The toast sits above the sticky share bar on this screen. */
const ABOVE_BAR = 150;

export default function Preview() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const doc = useQuery(() => getDocument(id), [id]);
  const business = useQuery(getBusiness);
  const pro = usePro();
  const card = useRef<CardRef>(null);
  const [cardHeight, setCardHeight] = useState(0);

  if (!doc) {
    return (
      <View style={[styles.missing, { backgroundColor: colors.bgCanvas }]}>
        <Txt v="title">This document was deleted.</Txt>
        <Button label="Back to documents" variant="secondary" size="M" onPress={() => router.replace('/documents')} />
      </View>
    );
  }

  const view = buildDocView(doc, business, { pro });
  const scale = Math.min(1, (width - layout.rail * 2) / RECEIPT_LAYOUT_WIDTH);
  const status = docStatus(doc);
  const isInvoice = doc.kind === 'invoice';
  const title = `${view.title} ${doc.number}`;
  // Plain-text payment details for an unpaid invoice, ready to paste into a WhatsApp chat.
  const payRows = isInvoice && doc.status === 'unpaid' ? view.payment.rows : [];
  const payText = payRows.length
    ? [
        `${doc.number} · ${formatMoney(doc.totalMinor, doc.currency, { trimZeros: true })}`,
        ...payRows.map((r) => `${r.key}: ${r.value}`),
        ...(payRows.some((r) => r.key === 'Reference') ? [] : [`Reference: ${doc.number}`]),
      ].join('\n')
    : '';

  /** Runs an export; resolves true only when it really finished (so the button may say "Saved"). */
  const attempt = async (fn: () => Promise<boolean | void>) => {
    try {
      return await fn();
    } catch (e) {
      const msg = e instanceof Error && e.message === 'NoShareTarget' ? 'Sharing is not available on this device. Try Save image instead.' : 'Something went wrong. Please try again.';
      notify('Could not export', msg);
      return false;
    }
  };

  // Share sheets don't say whether anything was sent, so those return to idle rather than claim success.
  const onShare = () => attempt(() => sharePng(card.current!, title));
  const onPdf = () => attempt(() => sharePdf(view));
  const onSave = () =>
    attempt(async () => {
      const ok = await savePng(card.current!, doc.number);
      if (!ok) notify('Photos access needed', 'Allow Slipcard to add photos in Settings to save images.');
      return ok;
    });

  const onPaid = () => {
    setPaid(doc.id, true);
    toast('Marked as paid', { bottom: ABOVE_BAR });
  };

  const onTheme = (t: string) => {
    if (!pro && !isTemplateFree(t)) return router.push('/paywall');
    setTemplate(doc.id, t);
  };

  // Holding the button is the confirmation, so there is no extra dialog.
  const onDelete = () => {
    const number = doc.number;
    deleteDocument(doc.id);
    if (router.canGoBack()) router.back();
    else router.replace('/documents');
    toast(`${number} deleted`);
  };

  const more = () => {
    const actions: { label: string; run: () => void }[] = [
      { label: 'Duplicate', run: () => router.push({ pathname: '/new', params: { duplicate: doc.id } }) },
    ];
    if (isInvoice && doc.status === 'paid')
      actions.push({
        label: 'Mark as unpaid',
        run: () => {
          setPaid(doc.id, false);
          toast('Marked as unpaid', { bottom: ABOVE_BAR });
        },
      });
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...actions.map((a) => a.label), 'Cancel'], cancelButtonIndex: actions.length },
        (i) => actions[i]?.run(),
      );
    } else if (Platform.OS === 'web') {
      const pick = window.prompt(`${title}\n\n${actions.map((a, i) => `${i + 1}. ${a.label}`).join('\n')}\n\nType a number:`);
      actions[Number(pick) - 1]?.run();
    } else {
      Alert.alert(title, undefined, [...actions.map((a) => ({ text: a.label, onPress: a.run })), { text: 'Cancel', style: 'cancel' as const }]);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <IconButton icon={ArrowLeft} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Txt v="screen" style={{ flex: 1 }} numberOfLines={1}>
          Preview
        </Txt>
        <IconButton icon={Pencil} label="Edit" onPress={() => router.push({ pathname: '/new', params: { id: doc.id } })} />
        <IconButton icon={Ellipsis} label="More actions" onPress={more} />
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: 200 + insets.bottom }]}>
        <Card style={{ gap: 14 }}>
          <View style={styles.meta}>
            <Txt v="numericId" color={colors.inkSecondary}>
              {doc.number}
            </Txt>
            <StatusPill tone={status.tone} label={status.label} />
          </View>
          <SwatchPicker value={doc.templateId} onChange={onTheme} pro={pro} />
          {payText ? (
            <View style={[styles.meta, styles.copyRow, { borderTopColor: colors.borderHairline }]}>
              <View style={{ flex: 1 }}>
                <Txt v="bodyStrong">Payment details</Txt>
                <Txt v="secondary" color={colors.inkSecondary} numberOfLines={1}>
                  To paste in a chat
                </Txt>
              </View>
              <CopyButton text={payText} onCard a11yLabel="Copy payment details" />
            </View>
          ) : null}
        </Card>

        <View style={[styles.paper, elevation.card, { width: RECEIPT_LAYOUT_WIDTH * scale, height: cardHeight * scale }]}>
          <View style={{ width: RECEIPT_LAYOUT_WIDTH, transform: [{ scale }], transformOrigin: 'top left' }} onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}>
            <DocumentCard ref={card} doc={view} />
          </View>
        </View>

        {isInvoice && doc.status === 'unpaid' ? (
          <HoldButton label={`Hold to mark paid · ${formatMoney(doc.totalMinor, doc.currency, { trimZeros: true })}`} icon={Check} onConfirm={onPaid} />
        ) : null}
        {doc.currency !== business.currency ? (
          <Txt v="secondary" color={colors.inkMuted} style={{ textAlign: 'center', fontVariant: ['tabular-nums'] }}>
            Counts as {formatMoney(doc.baseTotalMinor, business.currency, { trimZeros: true })} in your {business.currency} totals
          </Txt>
        ) : null}
        <HoldButton label={`Hold to delete ${doc.number}`} icon={Trash2} tone="danger" holdMs={1100} onConfirm={onDelete} style={{ marginTop: 8 }} />
      </ScrollView>

      <View style={[styles.bar, elevation.floating, { paddingBottom: insets.bottom + 12, backgroundColor: colors.bgCanvas }]}>
        <ActionButton label="Share on WhatsApp" onPress={onShare} />
        <View style={styles.pair}>
          <ActionButton label="Save PDF" variant="secondary" size="M" icon={FileText} onPress={onPdf} style={{ flex: 1 }} />
          <ActionButton label="Save image" doneLabel="Saved" variant="secondary" size="M" icon={Download} onPress={onSave} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: layout.rail, paddingBottom: 12 },
  body: { paddingHorizontal: layout.rail, paddingTop: 4, gap: 16 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  copyRow: { gap: 12, paddingTop: 14, borderTopWidth: 1 },
  paper: { alignSelf: 'center', borderRadius: radius.document, backgroundColor: '#FFFFFF' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: layout.rail, paddingTop: 14, gap: 10, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  pair: { flexDirection: 'row', gap: 10 },
});
