/**
 * Course Platform - Phase 4 Student Panel Data Contracts
 * Strongly typed interfaces mapping directly to verified backend responses.
 */

export type EnrollmentStatus = 'active' | 'completed' | 'expired' | 'cancelled';

export interface EnrollmentCourse {
  id: number;
  course_name: string;
  slug: string;
  thumbnail_url?: string | null;
}

export interface EnrollmentBatch {
  id: number;
  name: string;
}

export interface StudentEnrollment {
  enrollment_id: number;
  course: EnrollmentCourse;
  batch?: EnrollmentBatch | null;
  enrollment_status: EnrollmentStatus;
  enrolled_at: string;
  access_expires_at?: string | null;
  completed_at?: string | null;
  progress_percentage: number;
  last_lesson_id?: number | null;
}

export interface StudentEnrollmentsResponse {
  items: StudentEnrollment[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type LessonType =
  | 'video'
  | 'article'
  | 'quiz'
  | 'assignment'
  | 'audio'
  | 'document'
  | 'presentation'
  | 'resource';

export interface LessonProgress {
  completed: boolean;
  last_position_seconds: number;
  updated_at?: string | null;
}

export interface StudentLessonContentBlock {
  id: number;
  content_type: string;
  title: string;
  body?: string | null;
  is_required?: boolean;
  display_order?: number;
}

export interface StudentLessonResource {
  id: number;
  title: string;
  resource_type: string;
  file_name?: string | null;
  file_path?: string | null;
  file_size_bytes?: number;
  mime_type?: string | null;
  external_url?: string | null;
  is_downloadable?: boolean;
  display_order?: number;
}

export interface CurriculumLesson {
  id: number;
  module_id: number;
  title: string;
  description?: string | null;
  lesson_type: LessonType;
  content_url?: string | null;
  thumbnail_url?: string | null;
  rich_content?: string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  attachment_size?: number;
  external_url?: string | null;
  contents?: StudentLessonContentBlock[];
  resources?: StudentLessonResource[];
  duration_seconds: number;
  is_preview: boolean;
  display_order: number;
  progress?: LessonProgress;
}

export interface CurriculumModule {
  id: number;
  title: string;
  description?: string | null;
  display_order: number;
  lessons: CurriculumLesson[];
}

export interface StudentCurriculumResponse {
  course_id: number;
  enrollment: {
    id: number;
    status: EnrollmentStatus | string;
    access_expires_at?: string | null;
  };
  modules: CurriculumModule[];
}

export interface SaveProgressPayload {
  completed?: boolean;
  last_position_seconds?: number;
}

export interface SaveProgressResponse {
  lesson_id: number;
  completed: boolean;
  last_position_seconds: number;
  course_completed: boolean;
}

export interface WishlistCourse {
  id: number;
  course_name: string;
  slug: string;
  url?: string;
  thumbnail_url?: string | null;
  price: number | null;
  offer_price?: number | null;
  currency?: string;
  is_free: boolean;
  has_offer?: boolean;
  discount_percentage?: number;
  pricing_status?: 'free' | 'paid' | 'discounted' | 'invalid';
  course_level?: string;
  mode?: string;
  duration_hours?: number;
  rating_avg?: number;
  rating_count?: number;
  wishlisted: boolean;
  is_wishlisted?: boolean;
  wishlisted_at: string;
  instructor?: {
    id: number;
    name: string;
    photo_url?: string | null;
  } | null;
}

export interface WishlistResponse {
  courses: WishlistCourse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type DemoStatus = 'pending' | 'contacted' | 'scheduled' | 'completed' | 'cancelled';
export type DemoType = 'live' | 'recorded';

export interface DemoRequest {
  id: number;
  course_id: number;
  course_name?: string;
  reference_no?: string;
  preferred_demo_type: DemoType;
  preferred_date?: string | null;
  preferred_time?: string | null;
  scheduled_at?: string | null;
  meeting_link?: string | null;
  status: DemoStatus;
  created_at: string;
}

export interface DemoSettings {
  demo_enabled: boolean;
  demo_request_enabled: boolean;
  demo_type?: DemoType | null;
  demo_duration_minutes?: number;
  demo_schedule?: string | null;
  time_slots?: string[] | null;
  accepting_requests: boolean;
  allowed_demo_types?: DemoType[] | null;
  meeting_platform?: string | null;
  form_title?: string | null;
  submit_button_text?: string | null;
  success_message?: string | null;
}

export interface BookDemoPayload {
  student_name: string;
  email: string;
  phone: string;
  city?: string | null;
  current_qualification?: string | null;
  experience_level?: string | null;
  preferred_demo_type: DemoType;
  preferred_date?: string | null;
  preferred_time?: string | null;
  message?: string | null;
  consent: true;
}

export interface EligibilityQuestion {
  key: string;
  question: string;
  field_type: 'text' | 'select' | 'radio' | 'number';
  options?: string[];
  required?: boolean;
}

export interface EligibilityConfiguration {
  course_id: number;
  eligibility_enabled: boolean;
  minimum_qualification?: string | null;
  minimum_percentage?: number | null;
  eligible_streams?: string[] | null;
  minimum_age?: number | null;
  maximum_age?: number | null;
  required_skills?: string[] | null;
  experience_required?: 'fresher_allowed' | 'experience_required' | null;
  custom_questions?: EligibilityQuestion[] | null;
  disclaimer?: string | null;
}

export interface EligibilityResult {
  has_checked: boolean;
  id?: number | null;
  result: 'eligible' | 'not_eligible' | null;
  eligible: boolean | null;
  message?: string | null;
  failed_rules?: string[] | null;
  checked_at?: string | null;
}

export interface SubmitEligibilityResponse {
  id: number;
  result: 'eligible' | 'not_eligible';
  eligible: boolean;
  message?: string | null;
  failed_rules: string[];
  checked_at: string;
}

export interface CourseReview {
  id: number;
  course_id?: number;
  user_id?: number;
  rating: number;
  title?: string | null;
  text?: string | null;
  user_name?: string;
  user_avatar?: string | null;
  avatar_url?: string | null;
  created_at: string;
  updated_at?: string | null;
  is_verified_enrollment?: boolean;
  moderation_status?: 'pending' | 'approved' | 'rejected';
  helpful_count?: number;
}

export interface StudentReviewItem extends CourseReview {
  course_id: number;
  course_name: string;
  course_slug: string;
  thumbnail_url?: string | null;
  course_thumbnail_url?: string | null;
  moderation_status: 'pending' | 'approved' | 'rejected';
}

export interface CourseReviewsSummary {
  average_rating: number;
  total_reviews: number;
  breakdown?: Record<number, number>;
  distribution?: Record<number, number>;
}

export interface CourseReviewsResponse {
  reviews: CourseReview[];
  summary: CourseReviewsSummary;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    total_pages?: number;
    totalPages?: number;
  };
}

export interface SubmitReviewPayload {
  rating: number;
  title?: string;
  text?: string;
}

export interface CourseMaterial {
  id: number;
  title: string;
  description?: string | null;
  file_type?: string | null;
  file_size_bytes?: number | null;
  requires_enrollment: boolean;
  is_preview: boolean;
  download_url: string;
}

export interface SelfEnrollPayload {
  batch_id?: number | null;
}

export interface SelfEnrollResponse {
  enrollment_id: number;
  course_id: number;
  batch_id: number | null;
  enrollment_status: EnrollmentStatus;
  enrolled_at: string;
  access_expires_at: string | null;
}

export type CertificateStatus = 'active' | 'revoked';
export type CertificateIssuanceMode = 'auto' | 'manual' | 'admin' | 'reissue';

export interface StudentCertificateItem {
  id: number;
  certificate_number: string;
  course_id: number;
  course_slug?: string | null;
  course_name_snapshot: string;
  student_name_snapshot: string;
  organization_snapshot: string;
  instructor_name_snapshot?: string | null;
  certificate_type?: string | null;
  course_completed_at?: string | null;
  issued_at: string;
  status: CertificateStatus;
  issuance_mode?: CertificateIssuanceMode;
  reissue_count?: number;
  last_reissued_at?: string | null;
  revoked_at?: string | null;
  template_id?: number | null;
  template_version_id?: number | null;
  template_name?: string | null;
  template_slug?: string | null;
  template_version_number?: number | null;
  has_pdf?: boolean;
  verification_url: string;
}

export interface StudentCertificatesResponse {
  items: StudentCertificateItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface StudentEligibleCourseItem {
  enrollment_id: number;
  course_id: number;
  course_name: string;
  course_slug: string;
  certificate_enabled: boolean;
  certificate_type?: string;
  instructor_name?: string | null;
  enrollment_status: EnrollmentStatus | string;
  completed_at?: string | null;
  total_lessons: number;
  completed_lessons: number;
  required_assessments_count: number;
  passed_assessments_count: number;
  is_course_completed: boolean;
  is_certificate_eligible: boolean;
}

export interface StudentEligibleCoursesResponse {
  eligible_count: number;
  eligible_courses: StudentEligibleCourseItem[];
}

export type PublicVerificationStatus = 'active' | 'revoked' | 'superseded' | 'not_found';

export interface PublicCertificateVerificationResult {
  is_valid: boolean;
  status: PublicVerificationStatus;
  certificate_number?: string;
  student_name?: string;
  course_name?: string;
  course_slug?: string;
  completion_date?: string | null;
  issue_date?: string | null;
  organization?: string | null;
  instructor_name?: string | null;
  revoked_at?: string | null;
  superseded_at?: string | null;
  verified_at?: string | null;
  message: string;
}
