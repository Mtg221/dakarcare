import React, { useEffect } from 'react';
import { LogBox, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { SymptomsProvider } from '../context/SymptomsContext';
import { AppointmentsProvider } from '../context/AppointmentsContext';
import { usePushNotifications } from '../hooks/usePushNotifications';

LogBox.ignoreLogs([
  '[Reanimated] Dependencies should only be used on the web and are always ignored on native.',
]);

function RootNavigation() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  usePushNotifications();

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const appointmentId = response.notification.request.content.data?.appointmentId;
      if (typeof appointmentId === 'string' && appointmentId.length > 0) {
        router.push(`/appointment/${appointmentId}`);
      }
    });
    return () => sub.remove();
  }, [router]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
        <Stack.Screen
          name="login"
          options={{ headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="doctor/[id]"
          options={{
            title: 'Doctor & Booking',
            headerBackTitle: 'Doctors',
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="appointment/[id]"
          options={{
            title: 'Appointment Details',
            headerBackTitle: 'Back',
            headerShadowVisible: false,
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <SymptomsProvider>
              <AppointmentsProvider>
                <RootNavigation />
              </AppointmentsProvider>
            </SymptomsProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
