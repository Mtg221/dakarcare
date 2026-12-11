import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  registerForRemotePushNotifications,
  type PushRegistrationResult,
} from '../lib/notifications';

export function usePushNotifications() {
  const { user } = useAuth();
  const { notificationsEnabled } = useTheme();
  const [registration, setRegistration] = useState<PushRegistrationResult>({
    token: null,
    status: 'web',
    message: 'Not registered yet.',
  });
  const [registering, setRegistering] = useState(false);

  const register = useCallback(async () => {
    if (!user || !notificationsEnabled) return;
    setRegistering(true);
    const result = await registerForRemotePushNotifications(user.id);
    setRegistration(result);
    setRegistering(false);
  }, [user, notificationsEnabled]);

  useEffect(() => {
    if (user && notificationsEnabled) {
      register();
    }
  }, [user, notificationsEnabled, register]);

  return {
    expoPushToken: registration.token,
    pushStatus: registration.status,
    pushMessage: registration.message,
    registering,
    registerPushToken: register,
  };
}
