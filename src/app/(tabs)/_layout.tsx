import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { FloatingDock } from '@/components/ui/chrome';
import { isOnboarded } from '@/lib/prefs';

export default function TabsLayout() {
  if (!isOnboarded()) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <FloatingDock
          active={state.routes[state.index].name}
          onTab={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
        />
      )}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="documents" />
      <Tabs.Screen name="clients" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
