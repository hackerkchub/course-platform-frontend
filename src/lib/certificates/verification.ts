import type { StudentCertificateItem } from '@/types/student';

const IDENTIFIER_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/;

export interface IdentifierValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Safely trims and validates a public certificate identifier or verification token
 * against the backend verifyIdentifierParamSchema rules.
 */
export function normalizeCertificateIdentifier(raw: string): IdentifierValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, normalized: '', error: 'Please enter a certificate number or verification code.' };
  }

  const trimmed = raw.trim().replace(/\s+/g, '');
  if (trimmed.length < 3) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Certificate number must be at least 3 characters long.',
    };
  }
  if (trimmed.length > 64) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Certificate number must not exceed 64 characters.',
    };
  }
  if (!IDENTIFIER_REGEX.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Use only letters, numbers, hyphens (-), and underscores (_).',
    };
  }

  return { valid: true, normalized: trimmed };
}

export type CertificateDisplayState = 'active' | 'reissued' | 'revoked';

export interface CertificateStatusMeta {
  state: CertificateDisplayState;
  label: string;
  badgeVariant: 'success' | 'primary' | 'destructive' | 'warning';
  isReissued: boolean;
  isRevoked: boolean;
  canDownload: boolean;
}

/**
 * Derives consistent badge & download state for a student certificate item.
 */
export function getCertificateStatusMeta(
  cert: Pick<StudentCertificateItem, 'status' | 'issuance_mode' | 'reissue_count'>
): CertificateStatusMeta {
  if (cert.status === 'revoked') {
    return {
      state: 'revoked',
      label: 'Revoked',
      badgeVariant: 'destructive',
      isReissued: false,
      isRevoked: true,
      canDownload: false,
    };
  }

  const isReissued =
    cert.issuance_mode === 'reissue' || Number(cert.reissue_count || 0) > 0;
  if (isReissued) {
    return {
      state: 'reissued',
      label: 'Active (Reissued)',
      badgeVariant: 'primary',
      isReissued: true,
      isRevoked: false,
      canDownload: true,
    };
  }

  return {
    state: 'active',
    label: 'Active',
    badgeVariant: 'success',
    isReissued: false,
    isRevoked: false,
    canDownload: true,
  };
}

/**
 * Extracts a safe PDF filename from Content-Disposition headers or falls back cleanly.
 */
export function extractDownloadFilename(
  contentDisposition: string | null | undefined,
  fallbackCertNumber?: string | null
): string {
  const safeFallbackNum = String(fallbackCertNumber || 'certificate')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '_');
  const defaultName = `certificate-${safeFallbackNum}.pdf`;

  if (!contentDisposition || typeof contentDisposition !== 'string') {
    return defaultName;
  }

  // RFC 5987 UTF-8 filename*
  const utf8Match = contentDisposition.match(/filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;\r\n]+)/i);
  let candidate = '';
  if (utf8Match && utf8Match[1]) {
    try {
      candidate = decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
    } catch {
      candidate = utf8Match[1].trim();
    }
  } else {
    const stdMatch = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;\r\n]+))/i);
    candidate = (stdMatch?.[1] || stdMatch?.[2] || '').trim();
  }

  const sanitized = candidate
    .replace(/[/\\:*?"<>|\r\n]/g, '_')
    .replace(/\.{2,}/g, '_')
    .trim();

  if (!sanitized) return defaultName;
  return sanitized.toLowerCase().endsWith('.pdf') ? sanitized : `${sanitized}.pdf`;
}

/**
 * Maps backend HTTP status codes to safe, non-leaking user messages.
 */
export function mapCertificateErrorToUserMessage(
  statusCode: number | undefined,
  context: 'list' | 'detail' | 'download' | 'verify' | 'claim' = 'verify'
): string {
  switch (statusCode) {
    case 401:
      return 'Your session has expired. Please sign in again to continue.';
    case 403:
      return context === 'download' || context === 'detail'
        ? 'You do not have permission to access this certificate.'
        : 'You are not authorized to perform this action.';
    case 404:
      return context === 'verify'
        ? 'Certificate not found. Check the QR code or enter your exact certificate number.'
        : 'Certificate record could not be found.';
    case 409:
      return 'Certificate state changed while processing your request. Please refresh and try again.';
    case 429:
      return 'Too many requests in a short period. Please wait a moment before trying again.';
    case 400:
      return context === 'download'
        ? 'This certificate PDF cannot be downloaded right now.'
        : 'The provided certificate request was invalid.';
    default:
      if (statusCode && statusCode >= 500) {
        return context === 'download'
          ? 'The certificate PDF could not be retrieved or verified right now. Please try again later.'
          : 'Verification service is temporarily unavailable. Please try again.';
      }
      return 'Unable to reach the certificate service. Check your connection and retry.';
  }
}

/**
 * Converts a backend verification URL into a safe relative app path (/verify/<token>)
 * so links always stay within the active frontend origin.
 */
export function getVerifyPathForCertificate(
  cert: Pick<StudentCertificateItem, 'verification_url' | 'certificate_number'>
): string {
  const raw = cert.verification_url?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw, 'https://vidyarthiwala.live');
      if (parsed.pathname.startsWith('/verify')) {
        return `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      if (raw.startsWith('/verify')) {
        return raw;
      }
    }
  }
  return `/verify/${encodeURIComponent(cert.certificate_number)}`;
}
