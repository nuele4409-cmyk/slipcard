import { FileText, House, Settings, Users, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { elevation, layout, radius } from '@/theme/tokens';
import { SlidingSelect } from './motion';
import { ICON_STROKE, Txt } from './primitives';

const GRAIN = require('../../../assets/textures/grain.png');

/** Fine paper grain over the canvas at 1.5%, so the background reads as stationery. */
export function PaperGrain() {
  return <Image source={GRAIN} resizeMode="repeat" style={[StyleSheet.absoluteFill, { opacity: 0.015, width: '100%', height: '100%' }]} pointerEvents="none" />;
}

/**
 * Scrolling canvas for a tab or stack screen. Pads for the status bar and,
 * when `dock` is set, leaves clearance so the last card never sits under the
 * floating dock.
 */
export function Screen({ children, dock, header, ...rest }: ScrollViewProps & { dock?: boolean; header?: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      <PaperGrain />
      <ScrollView
        {...rest}
        contentContainerStyle={[
          { paddingTop: insets.top + 8, paddingHorizontal: layout.rail, paddingBottom: (dock ? layout.dockClearance : 32) + insets.bottom, gap: 24 },
          rest.contentContainerStyle,
        ]}>
        {header}
        {children}
      </ScrollView>
    </View>
  );
}

/** Screen title row: 26/32 Bold at −0.025em, 40px circle actions on the right. */
export function ScreenHeader({ title, subtitle, left, right }: { title?: string; subtitle?: string; left?: ReactNode; right?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
        {left}
        {title ? (
          <View style={{ flex: 1 }}>
            <Txt v="screen" numberOfLines={1}>
              {title}
            </Txt>
            {subtitle ? (
              <Txt v="numericId" color={colors.inkSecondary}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
        ) : null}
      </View>
      {right ? <View style={{ flexDirection: 'row', gap: 8 }}>{right}</View> : null}
    </View>
  );
}

export type DockTab = { name: string; label: string; icon: LucideIcon };

export const DOCK_TABS: DockTab[] = [
  { name: 'index', label: 'Home', icon: House },
  { name: 'documents', label: 'Docs', icon: FileText },
  { name: 'clients', label: 'Clients', icon: Users },
  { name: 'settings', label: 'Settings', icon: Settings },
];

/**
 * Centred floating navigation pill. The active highlight is a rubber pill:
 * its leading edge races ahead and the trailing edge catches up, so it
 * stretches between tabs. Creating documents lives on the screens themselves.
 */
export function FloatingDock({ active, onTab }: { active: string; onTab: (name: string) => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const items = DOCK_TABS.map((t) => ({ ...t, value: t.name }));
  return (
    <View pointerEvents="box-none" style={[styles.dockWrap, { bottom: Math.max(insets.bottom, 12) + 4 }]}>
      <View style={[styles.dock, elevation.floating, { backgroundColor: colors.dockBg }]}>
        <SlidingSelect
          items={items}
          value={active}
          onChange={(t) => onTab(t.name)}
          role="tab"
          stretch
          style={styles.dockRow}
          itemStyle={styles.tab}
          thumbStyle={{ backgroundColor: colors.wellBg, borderRadius: radius.pill }}
          renderItem={(t, on) => {
            const Icon = t.icon;
            return (
              <>
                <Icon size={20} color={on ? colors.inkPrimary : colors.inkMuted} strokeWidth={ICON_STROKE} />
                <Txt v="axis" color={on ? colors.inkPrimary : colors.inkMuted}>
                  {t.label}
                </Txt>
              </>
            );
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: 12 },
  dockWrap: { position: 'absolute', left: layout.rail, right: layout.rail, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  dock: { flexDirection: 'row', height: layout.dockHeight, borderRadius: radius.pill, padding: 6 },
  dockRow: { flexDirection: 'row', gap: 2 },
  tab: { width: 66, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.pill },
});
