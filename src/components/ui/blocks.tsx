import type { ComponentRef, ReactNode, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, layout, radius } from '@/theme/tokens';
import { Txt } from './primitives';

export function TextField({
  label,
  hint,
  trailing,
  style,
  ref,
  ...rest
}: TextInputProps & { label: string; hint?: string; trailing?: ReactNode; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt v="eyebrow" color={colors.inkSecondary}>
        {label}
      </Txt>
      <View style={[styles.field, { backgroundColor: colors.wellBg }]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.inkMuted}
          style={[styles.input, { color: colors.inkPrimary }, style]}
          {...rest}
        />
        {trailing}
      </View>
      {hint ? (
        <Txt v="secondary" color={colors.inkMuted}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

/** Outline WhatsApp mark at the 1.5 line weight, matching the Lucide set. */
export function WhatsAppLine({ size = 20, color, strokeWidth = 1.5 }: { size?: number; color: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <Path strokeWidth={strokeWidth} d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <Path
        strokeWidth={strokeWidth * 0.86}
        d="M15.6 13.9v1.3a.9.9 0 0 1-1 .9 8.6 8.6 0 0 1-3.8-1.35 8.5 8.5 0 0 1-2.6-2.6A8.6 8.6 0 0 1 6.85 8.3a.9.9 0 0 1 .9-1h1.3a.9.9 0 0 1 .87.75c.06.42.16.83.3 1.22a.9.9 0 0 1-.2.92l-.55.55a7 7 0 0 0 2.6 2.6l.55-.55a.9.9 0 0 1 .92-.2c.39.14.8.24 1.22.3a.9.9 0 0 1 .79.92z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', minHeight: layout.fieldHeight, borderRadius: radius.field, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, outlineWidth: 0, outlineColor: 'transparent', fontFamily: fonts.medium, fontSize: 15, paddingVertical: 14, fontVariant: ['tabular-nums'] },
});
