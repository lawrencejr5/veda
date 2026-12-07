import { Drawer } from 'expo-router/drawer';

import { VedaDrawerContent } from '@/components/navigation/VedaDrawerContent';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function DrawerLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  return (
    <Drawer
      drawerContent={(props) => <VedaDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        drawerStyle: {
          backgroundColor: colors.background,
          width: 300,
          borderRightWidth: 1,
          borderRightColor: colors.border,
        },
        overlayColor: colors.overlay,
        swipeEdgeWidth: 48,
      }}
    >
      <Drawer.Screen name="index" options={{ title: 'Home' }} />
      <Drawer.Screen name="schedules" options={{ title: 'Schedules' }} />
      <Drawer.Screen name="goals" options={{ title: 'Goals' }} />
      <Drawer.Screen name="insights" options={{ title: 'Insights' }} />
      <Drawer.Screen name="profile" options={{ title: 'Profile' }} />
    </Drawer>
  );
}
