import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '@/utils/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export type NotificationType = 
  | 'new_message'
  | 'new_review'
  | 'subscription_reminder'
  | 'profile_view'
  | 'favorited'
  | 'new_worker_in_area'
  | 'general';

export interface PushNotificationData {
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, any>;
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  let token: string | null = null;

  if (!Device.isDevice) {
    console.warn('Push notifications só funcionam em dispositivos físicos');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Permissão para notificações não concedida');
    return null;
  }

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    
    if (!projectId) {
      console.warn('Project ID não encontrado no app.json');
    }

    const pushTokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });
    
    token = pushTokenData.data;
  } catch (error) {
    console.error('Erro ao obter push token:', error);
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notificações',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#ee4c58',
    });
  }

  return token;
}

export async function savePushToken(token: string): Promise<boolean> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return false;
    }

    const { data: existingToken } = await supabase
      .from('push_tokens')
      .select('id')
      .eq('user_id', user.id)
      .eq('token', token)
      .single();

    if (existingToken) {
      await supabase
        .from('push_tokens')
        .update({ 
          last_used: new Date().toISOString(),
          active: true 
        })
        .eq('id', existingToken.id);
    } else {
      const { error } = await supabase.from('push_tokens').insert({
        user_id: user.id,
        token: token,
        platform: Platform.OS,
        device_name: Device.modelName || 'Unknown',
        active: true,
      });

      if (error) {
        console.error('Erro ao salvar push token:', error);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Erro ao salvar push token:', error);
    return false;
  }
}

export async function removePushToken(token: string): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return;

    await supabase
      .from('push_tokens')
      .update({ active: false })
      .eq('user_id', user.id)
      .eq('token', token);

  } catch (error) {
    console.error('Erro ao remover push token:', error);
  }
}

export async function setupPushNotifications(): Promise<string | null> {
  const token = await registerForPushNotificationsAsync();
  
  if (token) {
    await savePushToken(token);
  }
  
  return token;
}

export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(callback);
}

export function addNotificationResponseReceivedListener(
  callback: (response: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

export async function scheduleLocalNotification(
  title: string,
  body: string,
  seconds: number = 1
): Promise<string> {
  return await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function getBadgeCount(): Promise<number> {
  return await Notifications.getBadgeCountAsync();
}

export async function setBadgeCount(count: number): Promise<void> {
  await Notifications.setBadgeCountAsync(count);
}
