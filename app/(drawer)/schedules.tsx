import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeHeader } from '@/components/home/HomeHeader';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function SchedulesScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <HomeHeader title="Schedules" showBrandDot={false} />
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.text }]}>Schedules</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Upcoming routines and reminders
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontFamily: 'font-bold',
    fontSize: 24,
  },
  subtitle: {
    fontFamily: 'font-regular',
    marginTop: 8,
    fontSize: 15,
  },
});
