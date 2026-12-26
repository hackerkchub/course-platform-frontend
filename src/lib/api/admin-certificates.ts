import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import { mapCertificateErrorToUserMessage } from '@/lib/certificates/verification';
import type {
  AdminCertificateItem,
  AdminCertificateStatsSummary,
  AdminStudentSearchOption,
  CertificateAuditLogItem,
  CertificateLayoutConfig,
  CertificateReissueHistoryItem,
  CertificateTemplateDetails,
  CertificateTemplateItem,
  CertificateTemplateVersionItem,
  CourseCertificateMappingItem,
  CourseIssuancePolicy,
  CourseMappingDetailsResponse,
  CourseMappingStatus,
  DirectorSignatureAssetStatus,
  ManualCertificateFormPayload,
} from '@/types/admin-certificate';

function unwrapData<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    (payload as { data?: unknown }).data !== undefined
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function unwrapPaginated<T>(
  payload: { data?: T[]; pagination?: { page?: number; limit?: number; total?: number } },
  fallbackPage = 1,
  fallbackLimit = 20
): PaginatedResult<T> {
  const items = Array.isArray(payload?.data) ? payload.data : [];
  const total = Number(payload?.pagination?.total ?? items.length);
  const page = Number(payload?.pagination?.page ?? fallbackPage);
  const limit = Number(payload?.pagination?.limit ?? fallbackLimit);
  const totalPages = Math.ceil(total / Math.max(1, limit)) || 1;
  return { items, total, page, limit, totalPages };
}

// ============================================================================
// Dashboard Stats
// ============================================================================

export async function fetchAdminCertificateStats(): Promise<AdminCertificateStatsSummary> {
  const [totalRes, activeRes, revokedRes, reissuedRes, tplRes, mapRes] = await Promise.allSettled([
    apiClient.get(API_ENDPOINTS.adminCertificates.list, { params: { page: 1, limit: 1 } }),
    apiClient.get(API_ENDPOINTS.adminCertificates.list, { params: { status: 'active', page: 1, limit: 1 } }),
    apiClient.get(API_ENDPOINTS.adminCertificates.list, { params: { status: 'revoked', page: 1, limit: 1 } }),
    apiClient.get(API_ENDPOINTS.adminCertificates.list, { params: { issuance_mode: 'reissue', page: 1, limit: 1 } }),
    apiClient.get(API_ENDPOINTS.adminCertificates.templates, { params: { page: 1, limit: 1 } }),
    apiClient.get(API_ENDPOINTS.adminCertificates.mappings, { params: { mapping_status: 'active', page: 1, limit: 1 } }),
  ]);

  const extractTotal = (res: PromiseSettledResult<{ data?: { pagination?: { total?: number } } }>): number | null => {
    if (res.status !== 'fulfilled') return null;
    const raw = res.value?.data?.pagination?.total;
    return typeof raw === 'number' ? raw : raw !== undefined ? Number(raw) : null;
  };

  return {
    totalIssued: extractTotal(totalRes),
    activeCount: extractTotal(activeRes),
    revokedCount: extractTotal(revokedRes),
    reissuedCount: extractTotal(reissuedRes),
    templatesCount: extractTotal(tplRes),
    activeMappingsCount: extractTotal(mapRes),
  };
}

// ============================================================================
// Template & Version Management
// ============================================================================

export async function fetchCertificateTemplates(params: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
} = {}): Promise<PaginatedResult<CertificateTemplateItem>> {
  const page = params.page || 1;
  const limit = params.limit || 20;
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.templates, {
    params: {
      page,
      limit,
      status: params.status && params.status !== 'all' ? params.status : undefined,
      search: params.search?.trim() || undefined,
    },
  });
  return unwrapPaginated<CertificateTemplateItem>(res.data, page, limit);
}

export async function fetchCertificateTemplateById(
  templateId: number
): Promise<CertificateTemplateDetails> {
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.templateById(templateId));
  return unwrapData<CertificateTemplateDetails>(res.data);
}

export async function createCertificateTemplate(payload: {
  name: string;
  slug?: string;
  description?: string | null;
  initial_layout?: CertificateLayoutConfig;
}): Promise<{ template: CertificateTemplateItem; initial_version: CertificateTemplateVersionItem }> {
  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.templates, payload);
  return unwrapData<{ template: CertificateTemplateItem; initial_version: CertificateTemplateVersionItem }>(res.data);
}

export async function updateCertificateTemplateMetadata(
  templateId: number,
  payload: { name?: string; description?: string | null; status?: 'draft' | 'active' | 'archived' }
): Promise<CertificateTemplateItem> {
  const res = await apiClient.patch(API_ENDPOINTS.adminCertificates.templateById(templateId), payload);
  return unwrapData<CertificateTemplateItem>(res.data);
}

export async function archiveCertificateTemplate(templateId: number): Promise<CertificateTemplateItem> {
  const res = await apiClient.delete(API_ENDPOINTS.adminCertificates.templateById(templateId));
  return unwrapData<CertificateTemplateItem>(res.data);
}

export async function setDefaultCertificateTemplate(templateId: number): Promise<CertificateTemplateItem> {
  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.templateSetDefault(templateId), {});
  return unwrapData<CertificateTemplateItem>(res.data);
}

export async function createTemplateDraftVersion(
  templateId: number,
  payload: { base_version_id?: number; layout_config_json?: CertificateLayoutConfig } = {}
): Promise<CertificateTemplateVersionItem> {
  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.templateVersions(templateId), payload);
  return unwrapData<CertificateTemplateVersionItem>(res.data);
}

export async function updateTemplateDraftVersion(
  templateId: number,
  versionId: number,
  payload: { layout_config_json: CertificateLayoutConfig }
): Promise<CertificateTemplateVersionItem> {
  const res = await apiClient.patch(
    API_ENDPOINTS.adminCertificates.templateVersionById(templateId, versionId),
    payload
  );
  return unwrapData<CertificateTemplateVersionItem>(res.data);
}

export async function publishTemplateVersion(
  templateId: number,
  versionId: number,
  activateOnTemplate = true
): Promise<{ template: CertificateTemplateItem; published_version: CertificateTemplateVersionItem }> {
  const res = await apiClient.post(
    API_ENDPOINTS.adminCertificates.templateVersionPublish(templateId, versionId),
    { activate_on_template: activateOnTemplate }
  );
  return unwrapData<{ template: CertificateTemplateItem; published_version: CertificateTemplateVersionItem }>(res.data);
}

export async function previewTemplateVersionPdf(
  templateId: number,
  versionId: number,
  payload: {
    student_name?: string;
    course_name?: string;
    instructor_name?: string;
    organization_name?: string;
    certificate_type?: string;
    layout_config_json?: CertificateLayoutConfig;
  } = {}
): Promise<{ blob: Blob; objectUrl: string }> {
  const res = await apiClient.post<Blob>(
    API_ENDPOINTS.adminCertificates.templateVersionPreview(templateId, versionId),
    payload,
    { responseType: 'blob' }
  );
  const blob = res.data;
  if (!blob || blob.size === 0) {
    throw new Error('Preview PDF returned empty content.');
  }
  const objectUrl = typeof window !== 'undefined' ? window.URL.createObjectURL(blob) : '';
  return { blob, objectUrl };
}

// ============================================================================
// Certificate Asset Upload (certificate_asset)
// ============================================================================

export async function uploadCertificateAsset(file: File): Promise<{
  path: string;
  file_type: string;
  file_size_bytes: number;
}> {
  const formData = new FormData();
  formData.append('purpose', 'certificate_asset');
  formData.append('file', file);

  const res = await apiClient.post(API_ENDPOINTS.uploads.adminUpload, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return unwrapData<{ path: string; file_type: string; file_size_bytes: number }>(res.data);
}

// ============================================================================
// Reusable Institutional Director Signature Asset
// ============================================================================

export async function fetchDirectorSignatureStatus(): Promise<DirectorSignatureAssetStatus> {
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.directorSignature);
  return unwrapData<DirectorSignatureAssetStatus>(res.data);
}

export async function uploadDirectorSignatureAsset(
  file: File
): Promise<DirectorSignatureAssetStatus> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.directorSignature, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return unwrapData<DirectorSignatureAssetStatus>(res.data);
}

export async function removeDirectorSignatureAsset(): Promise<DirectorSignatureAssetStatus> {
  const res = await apiClient.delete(API_ENDPOINTS.adminCertificates.directorSignature);
  return unwrapData<DirectorSignatureAssetStatus>(res.data);
}

// ============================================================================
// Course Mappings
// ============================================================================

export async function fetchCourseCertificateMappings(params: {
  course_id?: number;
  template_id?: number;
  mapping_status?: string;
  page?: number;
  limit?: number;
} = {}): Promise<PaginatedResult<CourseCertificateMappingItem>> {
  const page = params.page || 1;
  const limit = params.limit || 20;
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.mappings, {
    params: {
      page,
      limit,
      course_id: params.course_id || undefined,
      template_id: params.template_id || undefined,
      mapping_status: params.mapping_status && params.mapping_status !== 'all' ? params.mapping_status : undefined,
    },
  });
  return unwrapPaginated<CourseCertificateMappingItem>(res.data, page, limit);
}

export async function fetchCourseCertificateMappingDetail(
  courseId: number
): Promise<CourseMappingDetailsResponse> {
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.mappingByCourse(courseId));
  return unwrapData<CourseMappingDetailsResponse>(res.data);
}

export async function upsertCourseCertificateMapping(
  courseId: number,
  payload: {
    template_id: number;
    active_template_version_id?: number | null;
    issuance_policy: CourseIssuancePolicy;
    mapping_status: CourseMappingStatus;
  }
): Promise<CourseCertificateMappingItem> {
  const res = await apiClient.put(API_ENDPOINTS.adminCertificates.mappingByCourse(courseId), payload);
  return unwrapData<CourseCertificateMappingItem>(res.data);
}

export async function updateCourseCertificateMappingStatus(
  courseId: number,
  mappingStatus: CourseMappingStatus
): Promise<CourseCertificateMappingItem> {
  const res = await apiClient.patch(API_ENDPOINTS.adminCertificates.mappingStatus(courseId), {
    mapping_status: mappingStatus,
  });
  return unwrapData<CourseCertificateMappingItem>(res.data);
}

export async function deleteCourseCertificateMapping(courseId: number): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.adminCertificates.mappingByCourse(courseId));
}

// ============================================================================
// Certificate Ledger, Reissue, Revocation, History & Audits
// ============================================================================

export async function fetchAdminCertificatesLedger(params: {
  page?: number;
  limit?: number;
  search?: string;
  certificate_number?: string;
  course_id?: number;
  template_id?: number;
  status?: string;
  issuance_mode?: string;
  issued_from?: string;
  issued_to?: string;
} = {}): Promise<PaginatedResult<AdminCertificateItem>> {
  const page = params.page || 1;
  const limit = params.limit || 20;
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.list, {
    params: {
      page,
      limit,
      search: params.search?.trim() || undefined,
      certificate_number: params.certificate_number?.trim() || undefined,
      course_id: params.course_id || undefined,
      template_id: params.template_id || undefined,
      status: params.status && params.status !== 'all' ? params.status : undefined,
      issuance_mode: params.issuance_mode && params.issuance_mode !== 'all' ? params.issuance_mode : undefined,
      issued_from: params.issued_from || undefined,
      issued_to: params.issued_to || undefined,
    },
  });
  return unwrapPaginated<AdminCertificateItem>(res.data, page, limit);
}

export async function fetchAdminCertificateById(
  certificateId: number
): Promise<AdminCertificateItem> {
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.byId(certificateId));
  return unwrapData<AdminCertificateItem>(res.data);
}

export async function fetchAdminCertificateReissueHistory(
  certificateId: number
): Promise<CertificateReissueHistoryItem[]> {
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.reissueHistory(certificateId));
  const data = unwrapData<CertificateReissueHistoryItem[]>(res.data);
  return Array.isArray(data) ? data : [];
}

export async function fetchAdminCertificateAudits(
  certificateId: number,
  params: { page?: number; limit?: number } = {}
): Promise<PaginatedResult<CertificateAuditLogItem>> {
  const page = params.page || 1;
  const limit = params.limit || 25;
  const res = await apiClient.get(API_ENDPOINTS.adminCertificates.audits(certificateId), {
    params: { page, limit },
  });
  return unwrapPaginated<CertificateAuditLogItem>(res.data, page, limit);
}

export async function reissueCertificateAdmin(
  certificateId: number,
  payload: {
    reason: string;
    template_id?: number;
    template_version_id?: number;
    refresh_snapshots?: boolean;
  }
): Promise<AdminCertificateItem> {
  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.reissue(certificateId), payload);
  return unwrapData<AdminCertificateItem>(res.data);
}

export async function revokeCertificateAdmin(
  certificateId: number,
  reason: string
): Promise<AdminCertificateItem> {
  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.revoke(certificateId), { reason });
  return unwrapData<AdminCertificateItem>(res.data);
}

// ============================================================================
// Manual Certificate Creation & Issuance
// ============================================================================

export async function searchStudentsForCertificate(params: {
  search?: string;
  course_id?: number;
  page?: number;
  limit?: number;
} = {}): Promise<PaginatedResult<AdminStudentSearchOption>> {
  const page = params.page || 1;
  const limit = params.limit || 15;
  const res = await apiClient.get(API_ENDPOINTS.students.adminSearch, {
    params: {
      page,
      limit,
      status: 'active',
      search: params.search?.trim() || undefined,
      course_id: params.course_id || undefined,
    },
  });
  return unwrapPaginated<AdminStudentSearchOption>(res.data, page, limit);
}

export async function previewManualCertificatePdf(
  payload: ManualCertificateFormPayload
): Promise<{ blob: Blob; objectUrl: string }> {
  try {
    const res = await apiClient.post<Blob>(
      API_ENDPOINTS.adminCertificates.manualPreview,
      payload,
      { responseType: 'blob' }
    );
    const blob = res.data;
    if (!blob || blob.size === 0) {
      throw new Error('Preview PDF returned empty content.');
    }
    const objectUrl = typeof window !== 'undefined' ? window.URL.createObjectURL(blob) : '';
    return { blob, objectUrl };
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      'response' in err &&
      (err as { response?: { data?: unknown } }).response?.data instanceof Blob
    ) {
      const resp = (err as { response: { status?: number; data: Blob } }).response;
      try {
        const text = await resp.data.text();
        const parsed = JSON.parse(text) as { message?: string };
        if (parsed?.message && !/[/\\]|sql|errno|stack/i.test(parsed.message)) {
          throw new Error(parsed.message);
        }
      } catch (inner) {
        if (inner instanceof Error && inner.message && !inner.message.includes('JSON')) {
          throw inner;
        }
      }
      throw new Error(mapCertificateErrorToUserMessage(resp.status, 'detail'));
    }
    throw err;
  }
}

export async function manualIssueCertificateAdmin(
  payload: ManualCertificateFormPayload & { reason: string }
): Promise<AdminCertificateItem> {
  const res = await apiClient.post(API_ENDPOINTS.adminCertificates.manualIssue, payload);
  return unwrapData<AdminCertificateItem>(res.data);
}

export function extractSafeAdminError(error: unknown, statusCode?: number): string {
  if (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    (error as { response?: { status?: number; data?: { message?: string } } }).response
  ) {
    const resp = (error as { response?: { status?: number; data?: { message?: string } } }).response;
    const msg = resp?.data?.message;
    if (msg && !/[/\\]|sql|errno|stack/i.test(msg)) {
      return msg;
    }
    return mapCertificateErrorToUserMessage(resp?.status ?? statusCode, 'detail');
  }
  return mapCertificateErrorToUserMessage(statusCode, 'detail');
}
