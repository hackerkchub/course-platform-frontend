import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import type {
  AdminEnrollmentItem,
  AdminStudentProfileResponse,
  AdminStudentSearchItem,
  EnrollmentFilterParams,
  EnrollmentSource,
  EnrollmentStatus,
  CreateEnrollmentPayload,
  StudentSearchParams,
  UpdateEnrollmentPayload,
} from '@/types/admin-enrollment';
import type { ApiResponse } from '@/types/api';

export interface EnrollmentsListResult {
  enrollments: AdminEnrollmentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface StudentsSearchResult {
  students: AdminStudentSearchItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Normalizes backend enrollment payload (canonical user_* / enrollment_* fields)
 * alongside frontend UI properties (student_* / source / status / expires_at).
 */
export function normalizeAdminEnrollment(raw: AdminEnrollmentItem): AdminEnrollmentItem {
  const source = (raw.source || raw.enrollment_source || 'free') as EnrollmentSource;
  const status = (raw.status || raw.enrollment_status || 'active') as EnrollmentStatus;
  const studentName = raw.student_name ?? raw.user_name ?? null;
  const studentEmail = raw.student_email ?? raw.user_email ?? null;
  const studentPhone = raw.student_phone ?? raw.user_phone ?? null;
  const expiresAt = raw.expires_at ?? raw.access_expires_at ?? null;

  return {
    ...raw,
    student_name: studentName,
    student_email: studentEmail,
    student_phone: studentPhone,
    user_name: raw.user_name ?? studentName,
    user_email: raw.user_email ?? studentEmail,
    user_phone: raw.user_phone ?? studentPhone,
    source,
    status,
    enrollment_source: raw.enrollment_source ?? source,
    enrollment_status: raw.enrollment_status ?? status,
    expires_at: expiresAt,
    access_expires_at: raw.access_expires_at ?? expiresAt,
  };
}

export const adminEnrollmentsApi = {
  async getEnrollments(params: EnrollmentFilterParams = {}): Promise<EnrollmentsListResult> {
    const res = await apiClient.get<ApiResponse<AdminEnrollmentItem[]> & {
      pagination?: { page: number; limit: number; total: number; totalPages?: number };
    }>(API_ENDPOINTS.enrollments.adminList, { params });

    const data = res.data;
    const rawItems = Array.isArray(data.data) ? data.data : [];
    const enrollments = rawItems.map(normalizeAdminEnrollment);
    const total = data.pagination?.total ?? enrollments.length;
    const page = Number(data.pagination?.page || params.page || 1);
    const limit = Number(data.pagination?.limit || params.limit || 20);
    const totalPages = data.pagination?.totalPages || Math.max(1, Math.ceil(total / limit));

    return {
      enrollments,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  },

  async grantEnrollment(payload: CreateEnrollmentPayload): Promise<AdminEnrollmentItem> {
    const res = await apiClient.post<ApiResponse<AdminEnrollmentItem>>(
      API_ENDPOINTS.enrollments.adminGrant,
      payload
    );
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to grant enrollment');
    }
    return normalizeAdminEnrollment(res.data.data);
  },

  async updateEnrollment(id: number, payload: UpdateEnrollmentPayload): Promise<AdminEnrollmentItem> {
    const res = await apiClient.patch<ApiResponse<AdminEnrollmentItem>>(
      API_ENDPOINTS.enrollments.adminUpdate(id),
      payload
    );
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to update enrollment');
    }
    return normalizeAdminEnrollment(res.data.data);
  },

  async searchStudents(params: StudentSearchParams = {}): Promise<StudentsSearchResult> {
    const res = await apiClient.get<ApiResponse<AdminStudentSearchItem[]> & {
      pagination?: { page: number; limit: number; total: number; totalPages?: number };
    }>(API_ENDPOINTS.students.adminSearch, { params });

    const data = res.data;
    const students = Array.isArray(data.data) ? data.data : [];
    const total = data.pagination?.total ?? students.length;
    const page = Number(data.pagination?.page || params.page || 1);
    const limit = Number(data.pagination?.limit || params.limit || 10);
    const totalPages = data.pagination?.totalPages || Math.max(1, Math.ceil(total / limit));

    return {
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  },

  async getStudentProfile(studentId: number): Promise<AdminStudentProfileResponse> {
    const res = await apiClient.get<ApiResponse<AdminStudentProfileResponse>>(
      API_ENDPOINTS.students.adminProfile(studentId)
    );
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to load student profile');
    }
    return {
      ...res.data.data,
      enrollments: (res.data.data.enrollments || []).map(normalizeAdminEnrollment),
    };
  },
};
