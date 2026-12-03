import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';

export type AdminRole = 'admin' | 'super_admin';
export type AdminAccountStatus = 'active' | 'blocked';

export interface AdministratorItem {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  phone: string | null;
  role: AdminRole;
  status: AdminAccountStatus;
  permissions: string[] | null;
  effective_permissions: string[];
  google_id_linked: boolean;
  email_verified: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdministratorSummary {
  total: number;
  super_admins: number;
  admins: number;
  active: number;
  blocked: number;
}

export interface AdministratorListResponse {
  administrators: AdministratorItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: AdministratorSummary;
  available_permissions: string[];
}

export interface GetAdministratorsParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: 'all' | AdminRole;
  status?: 'all' | AdminAccountStatus;
}

export interface CreateAdministratorPayload {
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  status: AdminAccountStatus;
  permissions?: string[];
}

export interface UpdateAdministratorPayload {
  name?: string;
  email?: string;
  phone?: string;
  role?: AdminRole;
  permissions?: string[];
}

export interface CreateAdministratorResponse {
  administrator: AdministratorItem;
  invitation_delivery_status: 'queued' | 'pending_configuration' | 'skipped_inactive';
  invitation_delivery_message: string;
}

export interface SendInvitationResponse {
  administrator: AdministratorItem;
  purpose: 'invitation' | 'password_reset';
  expires_at: string;
  delivery_status: 'queued' | 'pending_configuration';
  delivery_message: string;
}

export async function getAdministrators(
  params: GetAdministratorsParams = {}
): Promise<AdministratorListResponse> {
  const queryParams: Record<string, string | number> = {};
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;
  if (params.search && params.search.trim()) queryParams.search = params.search.trim();
  if (params.role && params.role !== 'all') queryParams.role = params.role;
  if (params.status && params.status !== 'all') queryParams.status = params.status;

  const res = await apiClient.get<{ success: boolean; data: AdministratorListResponse }>(
    API_ENDPOINTS.administrators.adminList,
    { params: queryParams }
  );
  return res.data.data;
}

export async function getAdministratorDetails(
  id: number
): Promise<{ administrator: AdministratorItem; available_permissions: string[] }> {
  const res = await apiClient.get<{
    success: boolean;
    data: { administrator: AdministratorItem; available_permissions: string[] };
  }>(API_ENDPOINTS.administrators.adminById(id));
  return res.data.data;
}

export async function createAdministrator(
  payload: CreateAdministratorPayload
): Promise<CreateAdministratorResponse> {
  const res = await apiClient.post<{
    success: boolean;
    data: CreateAdministratorResponse;
  }>(API_ENDPOINTS.administrators.adminCreate, payload);
  return res.data.data;
}

export async function updateAdministrator(
  id: number,
  payload: UpdateAdministratorPayload
): Promise<AdministratorItem> {
  const res = await apiClient.put<{
    success: boolean;
    data: { administrator: AdministratorItem };
  }>(API_ENDPOINTS.administrators.adminUpdate(id), payload);
  return res.data.data.administrator;
}

export async function updateAdministratorStatus(
  id: number,
  status: AdminAccountStatus
): Promise<AdministratorItem> {
  const res = await apiClient.patch<{
    success: boolean;
    data: { administrator: AdministratorItem };
  }>(API_ENDPOINTS.administrators.adminStatus(id), { status });
  return res.data.data.administrator;
}

export async function updateAdministratorPermissions(
  id: number,
  permissions: string[]
): Promise<AdministratorItem> {
  const res = await apiClient.patch<{
    success: boolean;
    data: { administrator: AdministratorItem };
  }>(API_ENDPOINTS.administrators.adminPermissions(id), { permissions });
  return res.data.data.administrator;
}

export async function sendAdministratorInvitation(
  id: number,
  purpose: 'invitation' | 'password_reset' = 'invitation'
): Promise<SendInvitationResponse> {
  const res = await apiClient.post<{
    success: boolean;
    data: SendInvitationResponse;
  }>(API_ENDPOINTS.administrators.adminInvite(id), { purpose });
  return res.data.data;
}
