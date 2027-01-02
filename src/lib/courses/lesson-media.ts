import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { getClientApiBaseUrl, resolveAssetUrl } from '@/lib/api/config';

export type ResolvedMediaKind =
  | 'youtube'
  | 'vimeo'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'document'
  | 'presentation'
  | 'archive'
  | 'image'
  | 'link'
  | 'none';

export function getSafeEmbedUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (/^(?:javascript|vbscript|data):/i.test(trimmed)) {
    return null;
  }

  const ytMatch = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i
  );
  if (ytMatch?.[1]) {
    return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`;
  }

  const vimeoMatch = trimmed.match(
    /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|))(\d+)/i
  );
  if (vimeoMatch?.[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?dnt=1`;
  }

  return null;
}

export function getLessonMediaKind(
  url?: string | null,
  lessonType?: string | null,
  mimeType?: string | null
): ResolvedMediaKind {
  const raw = (url || '').trim();
  const mime = (mimeType || '').toLowerCase();
  if (!raw) return 'none';

  const embed = getSafeEmbedUrl(raw);
  if (embed?.includes('youtube-nocookie.com')) return 'youtube';
  if (embed?.includes('player.vimeo.com')) return 'vimeo';

  const cleanPath = raw.split('?')[0].toLowerCase();

  if (mime.startsWith('video/') || /\.(mp4|webm)$/.test(cleanPath)) return 'video';
  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/.test(cleanPath)) return 'audio';
  if (mime === 'application/pdf' || /\.pdf$/.test(cleanPath)) return 'pdf';
  if (mime.includes('presentation') || mime.includes('powerpoint') || /\.(ppt|pptx)$/.test(cleanPath)) {
    return 'presentation';
  }
  if (
    mime.includes('word') ||
    mime.includes('msword') ||
    mime.includes('spreadsheet') ||
    /\.(doc|docx|xlsx)$/.test(cleanPath)
  ) {
    return 'document';
  }
  if (mime.includes('zip') || /\.zip$/.test(cleanPath)) return 'archive';
  if (mime.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/.test(cleanPath)) return 'image';

  if (lessonType === 'video') return 'video';
  if (lessonType === 'audio') return 'audio';
  if (lessonType === 'presentation') return 'presentation';
  if (lessonType === 'document') return 'document';
  return 'link';
}

/**
 * Resolves a lesson's stored content_url / attachment_url to an authenticated stream/download URL
 * when stored in private server storage (/private/...), or a public asset/external URL otherwise.
 */
export function resolveLessonMediaUrl(
  lessonId: number,
  rawUrl?: string | null,
  kind: 'content' | 'attachment' = 'content',
  download = false
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(?:javascript|vbscript|data):/i.test(trimmed)) return null;

  if (trimmed.startsWith('/private/')) {
    const base = getClientApiBaseUrl();
    const path = API_ENDPOINTS.instructorPortal.lessonMedia(lessonId, kind, download);
    return `${base}${path}`;
  }

  if (trimmed.startsWith('/files/') || trimmed.startsWith('files/')) {
    return resolveAssetUrl(trimmed);
  }

  return trimmed;
}

export function resolveLessonResourceDownloadUrl(
  lessonId: number,
  resourceId: number,
  externalUrl?: string | null
): string | null {
  if (externalUrl && /^https?:\/\//i.test(externalUrl.trim())) {
    return externalUrl.trim();
  }
  const base = getClientApiBaseUrl();
  return `${base}${API_ENDPOINTS.instructorPortal.lessonResourceDownload(lessonId, resourceId)}`;
}

export function formatFileSize(bytes?: number | null): string {
  const value = Number(bytes || 0);
  if (value <= 0) return '0 KB';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}
