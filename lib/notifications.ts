import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';
import type { Appointment } from './types';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export interface PushRegistrationResult {
  token: string | null;
  status: 'registered' | 'web' | 'simulator' | 'denied' | 'missing_project_id' | 'error';
  message: string;
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function registerForRemotePushNotifications(
  userId: string
): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return {
      token: null,
      status: 'web',
      message: 'Remote push tokens require a physical iOS or Android device.',
    };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'DakarCare Appointments',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0D9488',
    });
  }

  if (!Device.isDevice) {
    return {
      token: null,
      status: 'simulator',
      message: 'Run on a physical phone to receive an Expo Push Token.',
    };
  }

  const granted = await requestNotificationPermissions();
  if (!granted) {
    return {
      token: null,
      status: 'denied',
      message: 'Notification permission was denied.',
    };
  }

  try {
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const tokenResponse = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();

    const token = tokenResponse.data;
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';

    const { error } = await supabase.from('push_tokens').upsert(
      {
        user_id: userId,
        token,
        platform,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      return {
        token,
        status: 'error',
        message: `Token obtained but failed to save: ${error.message}`,
      };
    }

    return {
      token,
      status: 'registered',
      message: 'Remote push token registered with Supabase.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to fetch Expo Push Token.';
    const missingProject = msg.toLowerCase().includes('projectid');
    return {
      token: null,
      status: missingProject ? 'missing_project_id' : 'error',
      message: missingProject
        ? 'Link an EAS projectId (`eas init`) to generate remote push tokens.'
        : msg,
    };
  }
}

export async function sendRemoteAppointmentPush(params: {
  appointmentId: string;
  title: string;
  body: string;
}): Promise<{ delivered: boolean; reason?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('send-push-notification', {
      body: {
        mode: 'appointment',
        appointmentId: params.appointmentId,
        title: params.title,
        body: params.body,
      },
    });
    if (error) return { delivered: false, reason: error.message };
    return {
      delivered: Boolean(data?.delivered),
      reason: data?.reason,
    };
  } catch (err) {
    return {
      delivered: false,
      reason: err instanceof Error ? err.message : 'Failed to reach push service.',
    };
  }
}

export async function sendTestRemotePush(params: {
  title: string;
  body: string;
}): Promise<{ delivered: boolean; reason?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('send-push-notification', {
      body: {
        mode: 'test',
        title: params.title,
        body: params.body,
      },
    });
    if (error) return { delivered: false, reason: error.message };
    return {
      delivered: Boolean(data?.delivered),
      reason: data?.reason,
    };
  } catch (err) {
    return {
      delivered: false,
      reason: err instanceof Error ? err.message : 'Failed to reach push service.',
    };
  }
}

export async function scheduleAppointmentReminder(
  appointment: Pick<Appointment, 'id' | 'doctor_name' | 'slot' | 'mode'>,
  delaySeconds = 5
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return null;
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'DakarCare Appointment Reminder',
        body: `${appointment.doctor_name} (${appointment.mode.toUpperCase()}) — ${appointment.slot}`,
        data: { appointmentId: appointment.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, delaySeconds),
      },
    });
    return id;
  } catch {
    return null;
  }
}
