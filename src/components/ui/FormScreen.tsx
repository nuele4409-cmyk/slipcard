import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { layout } from '@/theme/tokens';
import { PaperGrain } from './chrome';
import { Button, Card, IconButton, Txt } from './primitives';

/** Stack editor: back, title, scrolling fields, and a pinned Save button. */
export function FormScreen({
  title,
  children,
  onSave,
  saveLabel = 'Save',
  canSave = true,
  scrollRef,
}: {
  title: string;
  children: ReactNode;
  onSave: () => void;
  saveLabel?: string;
  canSave?: boolean;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      <PaperGrain />
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} />
        <Txt v="title" style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>
          {title}
        </Txt>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
          {children}
        </ScrollView>
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12, backgroundColor: colors.bgCanvas }]}>
          <Button label={saveLabel} disabled={!canSave} onPress={onSave} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** A titled white card on the canvas. */
export function FormSection({ title, hint, children, onLayoutY }: { title: string; hint?: string; children: ReactNode; onLayoutY?: (y: number) => void }) {
  const { colors } = useTheme();
  return (
    <View onLayout={onLayoutY ? (e) => onLayoutY(e.nativeEvent.layout.y) : undefined}>
      <Card style={{ gap: 14 }}>
        <View style={{ gap: 2 }}>
          <Txt v="title">{title}</Txt>
          {hint ? (
            <Txt v="secondary" color={colors.inkSecondary}>
              {hint}
            </Txt>
          ) : null}
        </View>
        {children}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: layout.rail, paddingBottom: 10 },
  body: { padding: layout.rail, paddingTop: 8, gap: 14, paddingBottom: 40 },
  bar: { paddingHorizontal: layout.rail, paddingTop: 12 },
});
