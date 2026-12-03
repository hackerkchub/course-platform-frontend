export type EnrollmentStatus = 'active' | 'expired' | 'cancelled' | 'completed';
export type EnrollmentSource = 'free' | 'admin_manual' | 'demo_convert';

export interface AdminEnrollmentItem {
  id: number;
  user_id: number;
  student_name?: string | null;
  student_email?: string | null;
  student_phone?: string | null;
  user_name?: string | null;
  user_email?: string | null;
  user_phone?: string | null;
  course_id: number;
  course_name?: string | null;
  course_slug?: string | null;
  course_code?: string | null;
  batch_id?: number | null;
  batch_name?: string | null;
  enrolled_by?: number | null;
  enrolled_by_name?: string | null;
  source: EnrollmentSource;
  status: EnrollmentStatus;
  enrollment_source?: EnrollmentSource;
  enrollment_status?: EnrollmentStatus;
  progress_percentage?: number;
  enrolled_at: string;
  expires_at?: string | null;
  access_expires_at?: string | null;
  completed_at?: string | null;
  notes?: string | null;
}

export interface EnrollmentFilterParams {
  page?: number;
  limit?: number;
  course_id?: number;
  user_id?: number;
  status?: string;
  source?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
}

export interface CreateEnrollmentPayload {
  user_id: number;
  course_id: number;
  batch_id?: number | null;
  access_expires_at?: string | null;
  notes?: string | null;
}

export interface UpdateEnrollmentPayload {
  enrollment_status?: EnrollmentStatus;
  batch_id?: number | null;
  access_expires_at?: string | null;
  notes?: string | null;
}

export interface AdminStudentSearchItem {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: 'active' | 'blocked';
  avatar_url?: string | null;
  enrollment_count: number;
  is_enrolled_in_course?: boolean;
  created_at: string;
}

export interface StudentSearchParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'active' | 'blocked';
  course_id?: number;
}

export interface AdminStudentProfileResponse {
  student: {
    id: number;
    name: string | null;
    email: string | null;
    phone: string | null;
    role: string;
    status: 'active' | 'blocked';
    avatar_url?: string | null;
    email_verified: boolean;
    last_login_at?: string | null;
    created_at: string;
    updated_at: string;
  };
  enrollments: AdminEnrollmentItem[];
  summary: {
    total_enrollments: number;
    active_enrollments: number;
    completed_enrollments: number;
  };
}
