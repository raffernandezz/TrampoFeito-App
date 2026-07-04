import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import {
  setupPushNotifications,
  savePushToken,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  removePushToken,
} from '@/services/notifications';
import { supabase } from '@/utils/supabase';

export function useNotifications() {
  const router = useRouter();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [notification, setNotification] = useState<Notifications.Notification | null>(null);
  const notificationListener = useRef<Notifications.EventSubscription>();
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    setupPushNotifications().then((token) => {
      setExpoPushToken(token);
    });
  }, []);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && expoPushToken) {
        savePushToken(expoPushToken);
      }
    });
    return () => subscription.unsubscribe();
  }, [expoPushToken]);

  useEffect(() => {

    notificationListener.current = addNotificationReceivedListener(notification => {
      setNotification(notification);
    });

    responseListener.current = addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;

      if (data?.type) {
        switch (data.type) {
          case 'new_message':
            break;
          case 'new_review':
            if (data.workerId) {
              router.push(`/profile/${data.workerId}`);
            }
            break;
          case 'subscription_reminder':
            router.push('/subscription');
            break;
          case 'profile_view':
            router.push('/profile/me');
            break;
          case 'favorited':
            router.push('/profile/me');
            break;
          case 'new_worker_in_area':
            router.push('/(tabs)/find-workers');
            break;
          default:
            router.push('/(tabs)');
        }
      }
    });

    return () => {
      if (notificationListener.current && typeof notificationListener.current.remove === 'function') {
        notificationListener.current.remove();
      }
      if (responseListener.current && typeof responseListener.current.remove === 'function') {
        responseListener.current.remove();
      }
    };
  }, [router]);

  const unregister = async () => {
    if (expoPushToken) {
      await removePushToken(expoPushToken);
      setExpoPushToken(null);
    }
  };

  return {
    expoPushToken,
    notification,
    unregister,
  };
}
