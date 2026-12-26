export type CertificatePageSize = 'A4';
export type CertificateOrientation = 'landscape' | 'portrait';
export type CertificateFontFamily = 'NotoSans' | 'NotoSansDevanagari';
export type CertificateFontWeight = 'normal' | 'bold';
export type CertificateTextAlign = 'left' | 'center' | 'right';
export type CertificateDateFormat = 'long' | 'short' | 'iso';

export type CertificatePlaceholderKey =
  | 'student_name'
  | 'course_name'
  | 'certificate_type'
  | 'certificate_number'
  | 'issue_date'
  | 'completion_date'
  | 'institute_name'
  | 'organization_name'
  | 'instructor_name'
  | 'duration_or_grade'
  | 'verification_url';

export interface CertificateTextOrPlaceholderElement {
  id?: string;
  type: 'text' | 'placeholder';
  x: number;
  y: number;
  width: number;
  height?: number;
  text?: string;
  placeholder_key?: CertificatePlaceholderKey;
  font_family: CertificateFontFamily;
  font_weight: CertificateFontWeight;
  font_size: number;
  color: string;
  align: CertificateTextAlign;
  line_gap: number;
  date_format: CertificateDateFormat;
}

export interface CertificateImageElement {
  id?: string;
  type: 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  asset_path: string;
  fit: 'contain' | 'cover';
  opacity: number;
}

export interface CertificateShapeElement {
  id?: string;
  type: 'rect' | 'line';
  x: number;
  y: number;
  width?: number;
  height?: number;
  x2?: number;
  y2?: number;
  stroke_color?: string;
  fill_color?: string;
  line_width: number;
}

export type CertificateLayoutElement =
  | CertificateTextOrPlaceholderElement
  | CertificateImageElement
  | CertificateShapeElement;

export interface CertificateBackgroundConfig {
  asset_path: string;
  opacity: number;
}

export interface CertificateQrConfig {
  enabled: boolean;
  x: number;
  y: number;
  size: number;
  dark_color: string;
  light_color: string;
  quiet_zone_modules: number;
  error_correction: 'L' | 'M' | 'Q' | 'H';
}

export interface CertificateLayoutConfig {
  schema_version: number;
  page_size: CertificatePageSize;
  orientation: CertificateOrientation;
  safe_margin_pt: number;
  background?: CertificateBackgroundConfig | null;
  qr?: CertificateQrConfig | null;
  elements: CertificateLayoutElement[];
}

export type CertificateTemplateStatus = 'draft' | 'active' | 'archived';
export type CertificateVersionPublicationStatus = 'draft' | 'published' | 'superseded';

export interface CertificateTemplateVersionItem {
  id: number;
  template_id: number;
  version_number: number;
  publication_status: CertificateVersionPublicationStatus;
  schema_version: number;
  page_size: CertificatePageSize;
  orientation: CertificateOrientation;
  page_width_pt: number;
  page_height_pt: number;
  background_asset_path?: string | null;
  font_config_json?: Record<string, unknown> | null;
  placeholder_config_json?: Record<string, unknown> | null;
  qr_config_json?: CertificateQrConfig | null;
  layout_config_json: CertificateLayoutConfig;
  published_at?: string | null;
  published_by?: number | null;
  created_by?: number | null;
  created_at: string;
  updated_at?: string | null;
}

export interface CertificateTemplateItem {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  status: CertificateTemplateStatus;
  is_default: boolean;
  active_version_id?: number | null;
  active_version_number?: number | null;
  active_version_status?: CertificateVersionPublicationStatus | null;
  versions_count?: number;
  mapped_courses_count?: number;
  created_by?: number | null;
  updated_by?: number | null;
  created_at: string;
  updated_at?: string | null;
}

export interface CertificateTemplateDetails extends CertificateTemplateItem {
  versions: CertificateTemplateVersionItem[];
}

export type CourseMappingStatus = 'active' | 'inactive';
export type CourseIssuancePolicy = 'auto' | 'manual';

export interface CourseCertificateMappingItem {
  id: number;
  course_id: number;
  course_name?: string;
  course_slug?: string;
  certificate_enabled?: number | boolean;
  template_id: number;
  template_name?: string | null;
  template_slug?: string | null;
  template_status?: CertificateTemplateStatus | null;
  template_active_version_id?: number | null;
  active_template_version_id?: number | null;
  resolved_version_number?: number | null;
  resolved_version_status?: CertificateVersionPublicationStatus | null;
  issuance_policy: CourseIssuancePolicy;
  mapping_status: CourseMappingStatus;
  created_at?: string;
  updated_at?: string;
}

export interface CourseMappingDetailsResponse {
  course: {
    id: number;
    course_name: string;
    slug: string;
    status: string;
    certificate_enabled: boolean;
    certificate_type?: string | null;
  };
  mapping: CourseCertificateMappingItem | null;
  default_template: {
    id: number;
    name: string;
    slug: string;
    active_version_id: number | null;
    active_version_number: number | null;
  } | null;
}

export interface AdminCertificateItem {
  id: number;
  certificate_number: string;
  verification_token?: string;
  enrollment_id?: number | null;
  user_id: number;
  course_id: number;
  course_slug?: string | null;
  student_name_snapshot: string;
  student_email?: string | null;
  course_name_snapshot: string;
  organization_snapshot: string;
  instructor_name_snapshot?: string | null;
  course_completed_at?: string | null;
  issued_at: string;
  status: 'active' | 'revoked';
  issuance_mode?: 'auto' | 'manual' | 'admin' | 'reissue';
  issued_by?: number | null;
  issued_by_name?: string | null;
  issued_by_email?: string | null;
  manual_reason?: string | null;
  reissue_count?: number;
  last_reissued_at?: string | null;
  revoked_at?: string | null;
  revocation_reason?: string | null;
  template_id?: number | null;
  template_version_id?: number | null;
  template_name?: string | null;
  template_slug?: string | null;
  template_version_number?: number | null;
  has_pdf?: boolean;
  verification_url?: string;
  render_snapshot_json?: Record<string, unknown> | null;
}

export interface AdminStudentSearchOption {
  id: number;
  name: string | null;
  email: string | null;
  phone?: string | null;
  status: string;
  enrollment_count?: number;
  is_enrolled_in_course?: boolean;
}

export interface ManualCertificateFormPayload {
  user_id: number;
  course_id: number;
  template_id?: number | null;
  template_version_id?: number | null;
  student_name?: string;
  course_name?: string;
  instructor_name?: string | null;
  organization_name?: string;
  certificate_type?: string;
  completion_date?: string;
  issue_date?: string;
  duration_or_grade?: string | null;
  reason?: string;
}

export interface CertificateReissueHistoryItem {
  id: number;
  certificate_id: number;
  previous_certificate_number: string;
  previous_verification_token?: string;
  previous_template_version_id?: number | null;
  previous_template_version_number?: number | null;
  new_template_version_id?: number | null;
  new_template_version_number?: number | null;
  previous_pdf_sha256?: string | null;
  reissue_reason: string;
  reissued_by?: number | null;
  reissued_by_name?: string | null;
  reissued_by_email?: string | null;
  had_previous_pdf?: boolean;
  created_at: string;
}

export interface CertificateAuditLogItem {
  id: number;
  actor_id?: number | null;
  actor_name?: string | null;
  actor_role?: string | null;
  action: string;
  entity_type: string;
  entity_id: number;
  old_value?: unknown;
  new_value?: unknown;
  ip_address?: string | null;
  created_at: string;
}

export interface DirectorSignatureAssetStatus {
  exists: boolean;
  asset_path: string;
  mime_type: string | null;
  file_size_bytes: number;
  updated_at: string | null;
}

export interface AdminCertificateStatsSummary {
  totalIssued: number | null;
  activeCount: number | null;
  revokedCount: number | null;
  reissuedCount: number | null;
  templatesCount: number | null;
  activeMappingsCount: number | null;
}
