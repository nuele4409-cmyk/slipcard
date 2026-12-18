import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { A4, PNG_EXPORT_WIDTH_PX } from '@/config';
import type { CardRef } from './DocumentCard';
import { documentHtml } from './html';
import type { DocView } from './model';

/** Render the on-screen card to a 1080px-wide PNG in the cache directory. */
export async function capturePng(card: CardRef): Promise<string> {
  return captureRef(card, { format: 'png', quality: 1, width: PNG_EXPORT_WIDTH_PX, result: 'tmpfile' });
}

/**
 * Share the PNG through the system share sheet, where WhatsApp is the first
 * target for most owners. Throws `NoShareTarget` when sharing is unavailable.
 */
export async function sharePng(card: CardRef, title: string) {
  const uri = await capturePng(card);
  if (!(await Sharing.isAvailableAsync())) throw new Error('NoShareTarget');
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: title });
}

/**
 * Save the PNG to Photos. Returns false when the owner declines access.
 * On web there is no photo library, so the image downloads instead.
 */
export async function savePng(card: CardRef, fileName = 'slipcard'): Promise<boolean> {
  if (Platform.OS === 'web') {
    const dataUri = await captureRef(card, { format: 'png', quality: 1, width: PNG_EXPORT_WIDTH_PX, result: 'data-uri' });
    const a = document.createElement('a');
    a.href = dataUri;
    a.download = `${fileName}.png`;
    a.click();
    return true;
  }
  // Loaded on demand: the media library module has no web implementation in SDK 57.
  const { Asset, requestPermissionsAsync } = await import('expo-media-library');
  const uri = await capturePng(card);
  const { status } = await requestPermissionsAsync(true);
  if (status !== 'granted') return false;
  await Asset.create(uri);
  return true;
}

/** A4 PDF via expo-print, shared as a file. On web this opens the print dialog. */
export async function sharePdf(doc: DocView) {
  const html = documentHtml(doc);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: A4.width, height: A4.height });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${doc.title} ${doc.number}` });
}
