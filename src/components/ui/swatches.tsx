import { Lock } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { TEMPLATES, isTemplateFree } from '@/templates';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/tokens';
import { Txt } from './primitives';

/**
 * Theme swatches. The active one gets an offset concentric ring (a canvas gap,
 * then a 1.5px ink ring); its name sits on the right. Pro themes show a small
 * lock until Pro is active.
 */
export function SwatchPicker({ value, onChange, pro, showName = true }: { value: string; onChange: (id: string) => void; pro: boolean; showName?: boolean }) {
  const { colors } = useTheme();
  const active = TEMPLATES.find((t) => t.id === value) ?? TEMPLATES[1];
  return (
    <View style={styles.wrap}>
      <View style={styles.row} accessibilityRole="radiogroup">
        {TEMPLATES.map((t) => {
          const on = t.id === active.id;
          const locked = !pro && !isTemplateFree(t.id);
          return (
            <Pressable
              key={t.id}
              onPress={() => onChange(t.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t.name}${locked ? ', Pro' : ''}`}
              hitSlop={4}
              style={[styles.ring, { borderColor: on ? colors.inkPrimary : 'transparent' }]}>
              <View style={[styles.swatch, { backgroundColor: t.swatch }]} />
              {locked && !on ? (
                <View style={[styles.lock, elevation.card, { backgroundColor: colors.bgSurface }]}>
                  <Lock size={9} color={colors.inkSecondary} strokeWidth={2} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {showName ? (
        <View style={styles.name}>
          <Txt v="buttonSmall" numberOfLines={1}>
            {active.name}
          </Txt>
          {!pro && !isTemplateFree(active.id) ? (
            <Txt v="status" color={colors.inkMuted}>
              Pro
            </Txt>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', gap: 4 },
  ring: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, padding: 3 },
  swatch: { flex: 1, borderRadius: 15 },
  name: { flex: 1, alignItems: 'flex-end' },
  lock: { position: 'absolute', right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
