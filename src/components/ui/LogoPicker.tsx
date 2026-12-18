import * as ImagePicker from 'expo-image-picker';
import { ImagePlus } from 'lucide-react-native';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';

import { initials } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { ICON_STROKE, Txt } from './primitives';

/** Square crop → small JPEG data URI, so the logo can be inlined into PDFs. */
export async function pickLogo(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: true });
  if (res.canceled || !res.assets[0]?.base64) return null;
  const a = res.assets[0];
  const bytes = (a.base64!.length * 3) / 4;
  if (bytes > 600_000) {
    Alert.alert('Logo too large', 'Choose a smaller image, or crop closer to the logo.');
    return null;
  }
  return `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}`;
}

/** 64px circular logo slot in a warm well. */
export function LogoPicker({ uri, name, onChange }: { uri: string | null; name: string; onChange: (uri: string | null) => void }) {
  const { colors } = useTheme();
  const choose = async () => {
    const next = await pickLogo();
    if (next) onChange(next);
  };
  return (
    <View style={styles.row}>
      <Pressable onPress={choose} accessibilityRole="button" accessibilityLabel={uri ? 'Change logo' : 'Add logo'} style={[styles.logo, { backgroundColor: colors.iconWell }]}>
        {uri ? (
          <Image source={{ uri }} style={styles.img} />
        ) : name.trim() ? (
          <Txt v="title" color={colors.inkPrimary}>
            {initials(name)}
          </Txt>
        ) : (
          <ImagePlus size={22} color={colors.inkSecondary} strokeWidth={ICON_STROKE} />
        )}
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <Pressable onPress={choose} hitSlop={6} accessibilityRole="button">
          <Txt v="buttonSmall">{uri ? 'Change logo' : 'Add your logo'}</Txt>
        </Pressable>
        <Txt v="secondary" color={colors.inkSecondary}>
          {uri ? 'Shown in a circle on every document.' : 'Until then, your initials stand in.'}
        </Txt>
        {uri ? (
          <Pressable onPress={() => onChange(null)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Remove logo">
            <Txt v="secondary" color={colors.statusDanger}>
              Remove
            </Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logo: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
});
