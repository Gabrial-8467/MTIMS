import { apiRequest } from '../../../lib/api-client';

export interface NotificationPref {
  id: string;
  email: boolean;
  inApp: boolean;
}

export interface NotificationSetting {
  id: string;
  enabled: boolean;
  emailChannel: boolean;
  inAppChannel: boolean;
  preferences: NotificationPref[];
}

export async function getNotificationSettingsApi(): Promise<{ setting: NotificationSetting }> {
  return apiRequest<{ setting: NotificationSetting }>('/notifications');
}

export async function saveNotificationSettingsApi(
  input: Partial<Omit<NotificationSetting, 'id'>>,
): Promise<{ setting: NotificationSetting }> {
  return apiRequest<{ setting: NotificationSetting }>('/notifications', {
    method: 'PUT',
    body: input,
  });
}
