import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';

export interface NotificationSettingItem {
  id: number;
  event_type: string;
  email_enabled: boolean;
  sms_enabled?: boolean;
  whatsapp_enabled: boolean;
  inapp_enabled: boolean;
  notify_super_admin: boolean;
  notify_counsellor: boolean;
  notify_instructor: boolean;
  notify_student: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationSummaryCounts {
  total: number;
  delivered: number;
  pending: number;
  failed: number;
  skipped: number;
}

export interface NotificationLogItem {
  id: number;
  user_id?: number | null;
  type: string;
  event_type?: string | null;
  event_id?: string | null;
  template_name?: string | null;
  title?: string | null;
  channel: 'email' | 'sms' | 'whatsapp' | 'inapp';
  recipient: string;
  recipient_name?: string | null;
  recipient_role?: string | null;
  payload?: any;
  status: 'queued' | 'processing' | 'sent' | 'failed' | 'skipped';
  retry_count: number;
  max_retries: number;
  failure_type?: 'permanent' | 'temporary' | 'skipped' | null;
  diagnostic_detail?: string | null;
  sent_at?: string | null;
  next_retry_at?: string | null;
  error_message?: string | null;
  created_at: string;
}

export interface NotificationLogsResponse {
  logs: NotificationLogItem[];
  total: number;
  summary: NotificationSummaryCounts;
  eventTypes: string[];
}

export async function fetchNotificationSettings(): Promise<NotificationSettingItem[]> {
  const res = await apiClient.get<{ success: boolean; data: NotificationSettingItem[] }>(
    API_ENDPOINTS.notifications.adminSettings
  );
  return res.data.data;
}

export async function updateNotificationSetting(
  eventType: string,
  updates: Partial<NotificationSettingItem>
): Promise<NotificationSettingItem> {
  const res = await apiClient.patch<{ success: boolean; data: NotificationSettingItem }>(
    API_ENDPOINTS.notifications.adminUpdateSetting(eventType),
    updates
  );
  return res.data.data;
}

export async function fetchNotificationLogs(params: {
  channel?: string;
  status?: string;
  eventType?: string;
  recipientRole?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<NotificationLogsResponse> {
  const res = await apiClient.get(API_ENDPOINTS.notifications.adminLogs, { params });
  return res.data;
}

export async function retryNotificationLog(id: number): Promise<any> {
  const res = await apiClient.post(API_ENDPOINTS.notifications.adminRetry(id));
  return res.data;
}

export async function recordWhatsAppConsent(data: {
  phone: string;
  status: 'opted_in' | 'opted_out';
  source?: string;
  evidence?: string;
  reason?: string;
}): Promise<any> {
  const res = await apiClient.post(API_ENDPOINTS.notifications.whatsappConsent, data);
  return res.data;
}
