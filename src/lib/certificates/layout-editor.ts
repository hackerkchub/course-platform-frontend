import type {
  CertificateFontFamily,
  CertificateImageElement,
  CertificateLayoutConfig,
  CertificateLayoutElement,
  CertificateOrientation,
  CertificatePlaceholderKey,
  CertificateShapeElement,
  CertificateTextOrPlaceholderElement,
} from '@/types/admin-certificate';

export const MAX_LAYOUT_ELEMENTS = 50;
export const MAX_CERTIFICATE_ASSET_BYTES = 5 * 1024 * 1024; // 5 MB
export const CANVAS_BG_FILL_ELEMENT_ID = 'canvas-bg-fill';

export const PAGE_DIMENSIONS_BY_ORIENTATION: Record<
  CertificateOrientation,
  { widthPt: number; heightPt: number; label: string }
> = {
  landscape: { widthPt: 842, heightPt: 595, label: 'A4 Landscape (842 × 595 pt)' },
  portrait: { widthPt: 595, heightPt: 842, label: 'A4 Portrait (595 × 842 pt)' },
};

export const SUPPORTED_FONT_FAMILIES: Array<{
  value: CertificateFontFamily;
  label: string;
  cssFamily: string;
}> = [
  { value: 'NotoSans', label: 'Noto Sans (Latin)', cssFamily: 'Inter, system-ui, sans-serif' },
  {
    value: 'NotoSansDevanagari',
    label: 'Noto Sans Devanagari (Hindi + Latin fallback)',
    cssFamily: '"Noto Sans Devanagari", Inter, sans-serif',
  },
];

export const PLACEHOLDER_OPTIONS: Array<{
  key: CertificatePlaceholderKey;
  label: string;
  sampleValue: string;
}> = [
  { key: 'student_name', label: 'Student Name', sampleValue: 'Aarav Sharma' },
  { key: 'course_name', label: 'Course Title', sampleValue: 'Full Stack Web Engineering' },
  { key: 'certificate_type', label: 'Certificate Title', sampleValue: 'Certificate of Completion' },
  { key: 'certificate_number', label: 'Certificate Number', sampleValue: 'VW-2026-AB12-CD34-EF' },
  { key: 'issue_date', label: 'Issue Date', sampleValue: '15 September 2026' },
  { key: 'completion_date', label: 'Completion Date', sampleValue: '14 September 2026' },
  { key: 'organization_name', label: 'Organization Name', sampleValue: 'Vidyarthiwala' },
  { key: 'institute_name', label: 'Institute Name', sampleValue: 'Vidyarthiwala' },
  { key: 'instructor_name', label: 'Instructor / Signatory', sampleValue: 'Dr. Priya Verma' },
  { key: 'duration_or_grade', label: 'Duration / Grade (Optional)', sampleValue: '24 Hours | Grade: 94%' },
  {
    key: 'verification_url',
    label: 'Verification URL',
    sampleValue: 'https://vidyarthiwala.live/verify/preview',
  },
];

const PLACEHOLDER_KEY_SET = new Set<string>(PLACEHOLDER_OPTIONS.map((p) => p.key));
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function createStarterLayout(
  orientation: CertificateOrientation = 'landscape'
): CertificateLayoutConfig {
  const { widthPt, heightPt } = PAGE_DIMENSIONS_BY_ORIENTATION[orientation];

  return {
    schema_version: 1,
    page_size: 'A4',
    orientation,
    safe_margin_pt: 24,
    background: null,
    qr: {
      enabled: true,
      x: widthPt - 132,
      y: heightPt - 132,
      size: 84,
      dark_color: '#0F172A',
      light_color: '#FFFFFF',
      quiet_zone_modules: 2,
      error_correction: 'M',
    },
    elements: [
      {
        id: 'border-outer',
        type: 'rect',
        x: 24,
        y: 24,
        width: widthPt - 48,
        height: heightPt - 48,
        stroke_color: '#1B366D',
        line_width: 4,
      },
      {
        id: 'org-header',
        type: 'placeholder',
        placeholder_key: 'organization_name',
        x: 56,
        y: 56,
        width: widthPt - 112,
        font_family: 'NotoSans',
        font_weight: 'bold',
        font_size: 16,
        color: '#1B366D',
        align: 'center',
        line_gap: 2,
        date_format: 'long',
      },
      {
        id: 'title-banner',
        type: 'text',
        text: 'CERTIFICATE OF COMPLETION',
        x: 56,
        y: 112,
        width: widthPt - 112,
        font_family: 'NotoSans',
        font_weight: 'bold',
        font_size: 28,
        color: '#0F172A',
        align: 'center',
        line_gap: 2,
        date_format: 'long',
      },
      {
        id: 'student-name',
        type: 'placeholder',
        placeholder_key: 'student_name',
        x: 56,
        y: 196,
        width: widthPt - 112,
        font_family: 'NotoSans',
        font_weight: 'bold',
        font_size: 26,
        color: '#1B366D',
        align: 'center',
        line_gap: 2,
        date_format: 'long',
      },
      {
        id: 'course-name',
        type: 'placeholder',
        placeholder_key: 'course_name',
        x: 56,
        y: 268,
        width: widthPt - 112,
        font_family: 'NotoSans',
        font_weight: 'bold',
        font_size: 18,
        color: '#334155',
        align: 'center',
        line_gap: 2,
        date_format: 'long',
      },
      {
        id: 'footer-instructor',
        type: 'placeholder',
        placeholder_key: 'instructor_name',
        x: 56,
        y: heightPt - 120,
        width: 240,
        font_family: 'NotoSans',
        font_weight: 'bold',
        font_size: 12,
        color: '#0F172A',
        align: 'left',
        line_gap: 2,
        date_format: 'long',
      },
      {
        id: 'footer-meta',
        type: 'text',
        text: 'Certificate No: {{certificate_number}} | Issued: {{issue_date}}',
        x: 56,
        y: heightPt - 74,
        width: Math.max(120, widthPt - 210),
        font_family: 'NotoSans',
        font_weight: 'normal',
        font_size: 10,
        color: '#475569',
        align: 'left',
        line_gap: 2,
        date_format: 'long',
      },
    ],
  };
}

/**
 * Validates that an image asset path is a local PNG or JPEG uploaded for certificates.
 * Explicitly rejects WebP, SVG, external URLs, and path traversal for pdfkit-qr-v1 compatibility.
 */
export function isApprovedPdfRasterAssetPath(rawPath: string): boolean {
  if (!rawPath || typeof rawPath !== 'string') return false;
  const trimmed = rawPath.trim();
  const lower = trimmed.toLowerCase();

  if (/^(https?:|data:|file:|javascript:|\/\/)/i.test(lower)) return false;
  if (trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes('\0')) return false;
  if (!lower.startsWith('/files/certificate-assets/') && !lower.startsWith('/files/images/')) {
    return false;
  }

  if (trimmed === '/files/certificate-assets/system/director-signature') {
    return true;
  }

  return lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg');
}

export interface AssetUploadClientValidation {
  valid: boolean;
  error?: string;
}

/**
 * Validates user-selected files before calling POST /api/admin/uploads (purpose=certificate_asset).
 * Note: Although upload.service.js accepts WebP at the upload layer, pdfkit-qr-v1 strictly supports
 * PNG and JPEG raster images for PDF certificate generation.
 */
export function validateCertificateAssetFile(file: {
  name: string;
  size: number;
  type?: string;
}): AssetUploadClientValidation {
  const lowerName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  if (lowerName.endsWith('.webp') || mime === 'image/webp') {
    return {
      valid: false,
      error: 'WebP assets cannot be rendered into PDF certificates. Upload PNG or JPEG instead.',
    };
  }
  if (lowerName.endsWith('.svg') || lowerName.endsWith('.svgz') || mime.includes('svg') || mime.includes('html')) {
    return {
      valid: false,
      error: 'SVG and HTML files are rejected. Upload PNG or JPEG images only.',
    };
  }

  const hasAllowedExt =
    lowerName.endsWith('.png') || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg');
  const hasAllowedMime = !mime || mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/jpg';

  if (!hasAllowedExt || !hasAllowedMime) {
    return {
      valid: false,
      error: 'Unsupported image type. Please choose a .png, .jpg, or .jpeg file.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  if (file.size > MAX_CERTIFICATE_ASSET_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 5 MB limit for certificate assets.',
    };
  }

  return { valid: true };
}

/**
 * Reads or sets the full-canvas background fill rectangle using native PDFKit rect element semantics.
 */
export function getCanvasBackgroundColor(layout: CertificateLayoutConfig): string {
  const bgRect = layout.elements.find(
    (el): el is CertificateShapeElement => el.id === CANVAS_BG_FILL_ELEMENT_ID && el.type === 'rect'
  );
  return bgRect?.fill_color || '#FFFFFF';
}

export function setCanvasBackgroundColor(
  layout: CertificateLayoutConfig,
  hexColor: string | null
): CertificateLayoutConfig {
  const { widthPt, heightPt } = PAGE_DIMENSIONS_BY_ORIENTATION[layout.orientation];
  const remaining = layout.elements.filter((el) => el.id !== CANVAS_BG_FILL_ELEMENT_ID);

  if (!hexColor || hexColor.toUpperCase() === '#FFFFFF') {
    return { ...layout, elements: remaining };
  }

  const bgRect: CertificateShapeElement = {
    id: CANVAS_BG_FILL_ELEMENT_ID,
    type: 'rect',
    x: 0,
    y: 0,
    width: widthPt,
    height: heightPt,
    fill_color: hexColor,
    line_width: 1,
  };

  return {
    ...layout,
    elements: [bgRect, ...remaining],
  };
}

/**
 * Clamps all elements and QR block safely inside A4 dimensions when toggling portrait/landscape.
 */
export function switchLayoutOrientation(
  layout: CertificateLayoutConfig,
  nextOrientation: CertificateOrientation
): CertificateLayoutConfig {
  const prevSpec = PAGE_DIMENSIONS_BY_ORIENTATION[layout.orientation];
  const nextSpec = PAGE_DIMENSIONS_BY_ORIENTATION[nextOrientation];

  if (layout.orientation === nextOrientation) {
    return layout;
  }

  const scaleX = nextSpec.widthPt / prevSpec.widthPt;
  const scaleY = nextSpec.heightPt / prevSpec.heightPt;

  const elements: CertificateLayoutElement[] = layout.elements.map((el) => {
    if (el.id === CANVAS_BG_FILL_ELEMENT_ID && el.type === 'rect') {
      return {
        ...el,
        x: 0,
        y: 0,
        width: nextSpec.widthPt,
        height: nextSpec.heightPt,
      };
    }

    const nextX = Math.max(0, Math.min(nextSpec.widthPt - 20, Math.round(el.x * scaleX)));
    const nextY = Math.max(0, Math.min(nextSpec.heightPt - 16, Math.round(el.y * scaleY)));

    if (el.type === 'line') {
      return {
        ...el,
        x: nextX,
        y: nextY,
        x2: el.x2 !== undefined ? Math.max(0, Math.min(nextSpec.widthPt, Math.round(el.x2 * scaleX))) : undefined,
        y2: el.y2 !== undefined ? Math.max(0, Math.min(nextSpec.heightPt, Math.round(el.y2 * scaleY))) : undefined,
      };
    }

    const nextWidth =
      el.width !== undefined
        ? Math.max(10, Math.min(nextSpec.widthPt - nextX, Math.round(el.width * scaleX)))
        : undefined;
    const nextHeight =
      el.height !== undefined
        ? Math.max(8, Math.min(nextSpec.heightPt - nextY, Math.round(el.height * scaleY)))
        : undefined;

    return {
      ...el,
      x: nextX,
      y: nextY,
      ...(nextWidth !== undefined ? { width: nextWidth } : {}),
      ...(nextHeight !== undefined ? { height: nextHeight } : {}),
    } as CertificateLayoutElement;
  });

  const nextQr = layout.qr
    ? {
        ...layout.qr,
        x: Math.max(0, Math.min(nextSpec.widthPt - layout.qr.size, Math.round(layout.qr.x * scaleX))),
        y: Math.max(0, Math.min(nextSpec.heightPt - layout.qr.size, Math.round(layout.qr.y * scaleY))),
      }
    : null;

  return {
    ...layout,
    orientation: nextOrientation,
    qr: nextQr,
    elements,
  };
}

/**
 * Validates layout schema & A4 page bounds matching backend certificate-pdfkit.renderer.js.
 */
export function validateLayoutConfig(layout: CertificateLayoutConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (layout.page_size !== 'A4') {
    errors.push('Page size must be A4.');
  }
  if (layout.orientation !== 'landscape' && layout.orientation !== 'portrait') {
    errors.push('Orientation must be landscape or portrait.');
  }

  const pageSpec =
    PAGE_DIMENSIONS_BY_ORIENTATION[layout.orientation] || PAGE_DIMENSIONS_BY_ORIENTATION.landscape;

  if (layout.background?.asset_path && !isApprovedPdfRasterAssetPath(layout.background.asset_path)) {
    errors.push('Background image must be a local PNG or JPEG uploaded via Certificate Assets.');
  }

  if (layout.qr?.enabled) {
    if (
      layout.qr.x < 0 ||
      layout.qr.y < 0 ||
      layout.qr.x + layout.qr.size > pageSpec.widthPt ||
      layout.qr.y + layout.qr.size > pageSpec.heightPt
    ) {
      errors.push('QR code block exceeds printable A4 page dimensions.');
    }
    if (!HEX_COLOR_RE.test(layout.qr.dark_color) || !HEX_COLOR_RE.test(layout.qr.light_color)) {
      errors.push('QR colors must be valid 6-digit hex codes.');
    }
  }

  if (layout.elements.length > MAX_LAYOUT_ELEMENTS) {
    errors.push(`Layout cannot exceed ${MAX_LAYOUT_ELEMENTS} elements.`);
  }

  layout.elements.forEach((el, index) => {
    const label = el.id || `Element #${index + 1}`;
    if (el.x < 0 || el.y < 0 || el.x >= pageSpec.widthPt || el.y >= pageSpec.heightPt) {
      errors.push(`${label} starts outside A4 ${layout.orientation} page bounds.`);
    }
    if (el.type === 'placeholder' && (!el.placeholder_key || !PLACEHOLDER_KEY_SET.has(el.placeholder_key))) {
      errors.push(`${label} uses an unsupported placeholder key.`);
    }
    if ((el.type === 'text' || el.type === 'placeholder') && !HEX_COLOR_RE.test(el.color)) {
      errors.push(`${label} text color must be a valid 6-digit hex code.`);
    }
    if (el.type === 'image' && !isApprovedPdfRasterAssetPath(el.asset_path)) {
      errors.push(`${label} must use an uploaded PNG or JPEG asset.`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function resolveSampleTextForCanvas(
  el: CertificateTextOrPlaceholderElement
): string {
  const sampleMap: Record<string, string> = {};
  for (const opt of PLACEHOLDER_OPTIONS) {
    sampleMap[opt.key] = opt.sampleValue;
  }

  if (el.type === 'placeholder') {
    return (el.placeholder_key && sampleMap[el.placeholder_key]) || `[${el.placeholder_key || 'placeholder'}]`;
  }

  const raw = el.text || '';
  if (/\{\{\s*duration_or_grade\s*\}\}/i.test(raw) && !sampleMap.duration_or_grade) {
    return '';
  }
  return raw.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => sampleMap[key] || '');
}

export function createNewElement(
  kind: 'text' | 'placeholder' | 'rect' | 'line' | 'image',
  orientation: CertificateOrientation,
  assetPath = ''
): CertificateLayoutElement {
  const { widthPt, heightPt } = PAGE_DIMENSIONS_BY_ORIENTATION[orientation];
  const uid = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  if (kind === 'text') {
    const item: CertificateTextOrPlaceholderElement = {
      id: uid,
      type: 'text',
      text: 'Custom Certificate Text',
      x: 72,
      y: Math.round(heightPt * 0.55),
      width: Math.min(360, widthPt - 144),
      font_family: 'NotoSans',
      font_weight: 'normal',
      font_size: 14,
      color: '#334155',
      align: 'center',
      line_gap: 2,
      date_format: 'long',
    };
    return item;
  }

  if (kind === 'placeholder') {
    const item: CertificateTextOrPlaceholderElement = {
      id: uid,
      type: 'placeholder',
      placeholder_key: 'certificate_type',
      x: 72,
      y: 160,
      width: Math.min(360, widthPt - 144),
      font_family: 'NotoSans',
      font_weight: 'bold',
      font_size: 16,
      color: '#1B366D',
      align: 'center',
      line_gap: 2,
      date_format: 'long',
    };
    return item;
  }

  if (kind === 'rect') {
    return {
      id: uid,
      type: 'rect',
      x: 40,
      y: 40,
      width: widthPt - 80,
      height: heightPt - 80,
      stroke_color: '#F08020',
      line_width: 2,
    };
  }

  if (kind === 'line') {
    return {
      id: uid,
      type: 'line',
      x: 56,
      y: heightPt - 132,
      x2: 260,
      y2: heightPt - 132,
      stroke_color: '#94A3B8',
      line_width: 1.5,
    };
  }

  const imgEl: CertificateImageElement = {
    id: uid,
    type: 'image',
    x: 64,
    y: 48,
    width: 96,
    height: 48,
    asset_path: assetPath,
    fit: 'contain',
    opacity: 1,
  };
  return imgEl;
}
