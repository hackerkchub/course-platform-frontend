import axios from 'axios';
import { apiClient } from './client';
import { getClientApiBaseUrl } from './config';
import { API_ENDPOINTS } from './endpoints';
import {
  extractDownloadFilename,
  mapCertificateErrorToUserMessage,
  normalizeCertificateIdentifier,
} from '@/lib/certificates/verification';
import type {
  PublicCertificateVerificationResult,
  StudentCertificateItem,
  StudentCertificatesResponse,
  StudentEligibleCoursesResponse,
} from '@/types/student';

function extractEnvelopeData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload && (payload as { data?: unknown }).data !== undefined) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/**
 * Fetches paginated certificates belonging to the authenticated student.
 */
export async function fetchStudentCertificates(params: {
  page?: number;
  limit?: number;
} = {}): Promise<StudentCertificatesResponse> {
  const page = params.page || 1;
  const limit = params.limit || 12;

  const res = await apiClient.get(API_ENDPOINTS.certificates.myList, {
    params: { page, limit },
  });

  const payload = res.data;
  const items: StudentCertificateItem[] = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.data?.items)
    ? payload.data.items
    : [];
  const pagination = payload?.pagination || payload?.meta || {};
  const total = Number(pagination?.total ?? payload?.data?.total ?? items.length);
  const resolvedLimit = Number(pagination?.limit ?? limit);
  const totalPages = Math.ceil(total / resolvedLimit) || 1;

  return {
    items,
    total,
    page: Number(pagination?.page ?? page),
    limit: resolvedLimit,
    totalPages,
  };
}

/**
 * Fetches courses where the authenticated student has met all completion criteria
 * and can claim an eligible certificate.
 */
export async function fetchStudentEligibleCertificates(): Promise<StudentEligibleCoursesResponse> {
  const res = await apiClient.get(API_ENDPOINTS.certificates.myEligible);
  const data = extractEnvelopeData<StudentEligibleCoursesResponse>(res.data);
  return {
    eligible_count: Number(data?.eligible_count || 0),
    eligible_courses: Array.isArray(data?.eligible_courses) ? data.eligible_courses : [],
  };
}

/**
 * Fetches authorized details for a single certificate owned by the student.
 */
export async function fetchStudentCertificateDetail(
  certificateId: number
): Promise<StudentCertificateItem> {
  const res = await apiClient.get(API_ENDPOINTS.certificates.byId(certificateId));
  return extractEnvelopeData<StudentCertificateItem>(res.data);
}

/**
 * Claims an eligible certificate for a completed course.
 */
export async function claimStudentCertificate(
  courseId: number
): Promise<StudentCertificateItem> {
  const res = await apiClient.post(API_ENDPOINTS.certificates.claim(courseId));
  return extractEnvelopeData<StudentCertificateItem>(res.data);
}

export class CertificateDownloadError extends Error {
  statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'CertificateDownloadError';
    this.statusCode = statusCode;
  }
}

async function extractBlobErrorMessage(blob: unknown, statusCode?: number): Promise<string> {
  if (typeof Blob !== 'undefined' && blob instanceof Blob && typeof blob.text === 'function') {
    try {
      const text = await blob.text();
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed?.message && !/[/\\]|sql|errno|stack|path/i.test(parsed.message)) {
        if (/integrity|revoked|not available|expired/i.test(parsed.message)) {
          return parsed.message;
        }
      }
    } catch {
      // Fall through to safe status-mapped message
    }
  }
  return mapCertificateErrorToUserMessage(statusCode, 'download');
}

/**
 * Downloads the persisted PDF binary for an issued certificate, preserving the backend filename
 * while shielding internal paths and checking blob integrity.
 */
export async function downloadStudentCertificatePdf(
  certificateId: number,
  fallbackCertNumber?: string | null
): Promise<{ filename: string; sizeBytes: number }> {
  try {
    const res = await apiClient.get<Blob>(API_ENDPOINTS.certificates.download(certificateId), {
      responseType: 'blob',
    });

    const blob = res.data;
    if (!blob || blob.size === 0) {
      throw new CertificateDownloadError(
        'The downloaded certificate PDF appears empty or unavailable.',
        500
      );
    }

    const headerValue =
      (res.headers && typeof res.headers === 'object'
        ? (res.headers['content-disposition'] as string | undefined) ||
          (res.headers['Content-Disposition'] as string | undefined)
        : undefined) || undefined;

    const filename = extractDownloadFilename(headerValue, fallbackCertNumber);

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blobUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1500);
    }

    return { filename, sizeBytes: blob.size };
  } catch (err) {
    if (err instanceof CertificateDownloadError) {
      throw err;
    }
    if (axios.isAxiosError(err)) {
      const status = err.response?.status;
      const safeMessage = await extractBlobErrorMessage(err.response?.data, status);
      throw new CertificateDownloadError(safeMessage, status);
    }
    throw new CertificateDownloadError(
      mapCertificateErrorToUserMessage(undefined, 'download')
    );
  }
}

export type PublicVerificationOutcome =
  | {
      kind: 'result';
      data: PublicCertificateVerificationResult;
    }
  | {
      kind: 'error';
      statusCode?: number;
      errorMessage: string;
      retryable: boolean;
    };

/**
 * Queries the unauthenticated public verification endpoint without triggering student session
 * interceptors or exposing internal API errors.
 */
export async function verifyCertificatePublic(
  rawIdentifier: string,
  signal?: AbortSignal
): Promise<PublicVerificationOutcome> {
  const checked = normalizeCertificateIdentifier(rawIdentifier);
  if (!checked.valid) {
    return {
      kind: 'result',
      data: {
        is_valid: false,
        status: 'not_found',
        message: checked.error || 'Certificate could not be verified.',
      },
    };
  }

  const baseUrl = getClientApiBaseUrl();
  const endpointUrl = `${baseUrl}${API_ENDPOINTS.certificates.verify(checked.normalized)}`;

  try {
    const res = await fetch(endpointUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });

    if (res.status === 404) {
      return {
        kind: 'result',
        data: {
          is_valid: false,
          status: 'not_found',
          message:
            'Certificate could not be verified. Check the QR code or verify your certificate number.',
        },
      };
    }

    if (res.status === 400) {
      return {
        kind: 'result',
        data: {
          is_valid: false,
          status: 'not_found',
          message: 'Please check your certificate number format and try again.',
        },
      };
    }

    if (!res.ok) {
      return {
        kind: 'error',
        statusCode: res.status,
        errorMessage: mapCertificateErrorToUserMessage(res.status, 'verify'),
        retryable: res.status >= 500 || res.status === 429,
      };
    }

    const body = (await res.json()) as {
      success?: boolean;
      data?: PublicCertificateVerificationResult;
    };

    const payload = body?.data;
    if (!payload || !payload.status) {
      return {
        kind: 'error',
        statusCode: 500,
        errorMessage: mapCertificateErrorToUserMessage(500, 'verify'),
        retryable: true,
      };
    }

    return {
      kind: 'result',
      data: {
        ...payload,
        verified_at: payload.verified_at || new Date().toISOString(),
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    return {
      kind: 'error',
      errorMessage: mapCertificateErrorToUserMessage(undefined, 'verify'),
      retryable: true,
    };
  }
}
