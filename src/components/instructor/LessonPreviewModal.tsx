'use client';

import React from 'react';
import {
  X,
  Video,
  Music,
  FileText,
  Download,
  ExternalLink,
  Presentation,
  FileSpreadsheet,
  Archive,
  Paperclip,
  Eye,
} from 'lucide-react';
import { resolveAssetUrl } from '@/lib/api/config';
import { sanitizeCourseHtml } from '@/lib/sanitize';
import {
  formatFileSize,
  getLessonMediaKind,
  getSafeEmbedUrl,
  resolveLessonMediaUrl,
  resolveLessonResourceDownloadUrl,
} from '@/lib/courses/lesson-media';

export interface LessonPreviewModalProps {
  lesson: any | null;
  onClose: () => void;
}

export function LessonPreviewModal({ lesson, onClose }: LessonPreviewModalProps) {
  if (!lesson) return null;

  const mediaKind = getLessonMediaKind(lesson.content_url, lesson.lesson_type);
  const embedUrl = getSafeEmbedUrl(lesson.content_url);
  const primaryUrl = resolveLessonMediaUrl(lesson.id, lesson.content_url, 'content', false);
  const primaryDownloadUrl = resolveLessonMediaUrl(lesson.id, lesson.content_url, 'content', true);
  const posterUrl = resolveAssetUrl(lesson.thumbnail_url);
  const attachmentUrl = resolveLessonMediaUrl(lesson.id, lesson.attachment_url, 'attachment', true);
  const externalUrl =
    lesson.external_url && /^https?:\/\//i.test(lesson.external_url.trim())
      ? lesson.external_url.trim()
      : null;

  const richHtml = sanitizeCourseHtml(lesson.rich_content || '');
  const descHtml = sanitizeCourseHtml(lesson.description || '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-preview-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border bg-card p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary capitalize">
                <Eye className="h-3 w-3" />
                Lesson Preview ({lesson.lesson_type})
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  lesson.is_published
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {lesson.is_published ? 'Published to Students' : 'Draft (Hidden from Students)'}
              </span>
            </div>
            <h2 id="lesson-preview-modal-title" className="text-xl font-bold text-foreground">
              {lesson.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lesson preview"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Media Stage */}
        {(primaryUrl || embedUrl) && (
          <div className="aspect-video w-full overflow-hidden rounded-xl border bg-slate-950">
            {(mediaKind === 'youtube' || mediaKind === 'vimeo') && embedUrl ? (
              <iframe
                src={embedUrl}
                title={lesson.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : mediaKind === 'video' && primaryUrl ? (
              <video
                src={primaryUrl}
                poster={posterUrl || undefined}
                controls
                className="h-full w-full object-contain bg-black"
              />
            ) : mediaKind === 'audio' && primaryUrl ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-white">
                {posterUrl ? (
                  <img src={posterUrl} alt={lesson.title} className="h-24 w-24 rounded-xl object-cover" />
                ) : (
                  <Music className="h-12 w-12 text-blue-400" />
                )}
                <audio src={primaryUrl} controls className="w-full max-w-md" />
              </div>
            ) : mediaKind === 'pdf' && primaryUrl ? (
              <iframe
                src={primaryUrl}
                title={`PDF: ${lesson.title}`}
                className="h-full w-full border-0 bg-white"
              />
            ) : mediaKind === 'image' && primaryUrl ? (
              <div className="flex h-full w-full items-center justify-center p-4">
                <img src={primaryUrl} alt={lesson.title} className="max-h-full max-w-full object-contain" />
              </div>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center text-slate-200">
                {mediaKind === 'presentation' ? (
                  <Presentation className="h-12 w-12 text-amber-400" />
                ) : mediaKind === 'archive' ? (
                  <Archive className="h-12 w-12 text-indigo-400" />
                ) : mediaKind === 'document' ? (
                  <FileSpreadsheet className="h-12 w-12 text-emerald-400" />
                ) : (
                  <Video className="h-12 w-12 text-slate-400" />
                )}
                <p className="text-sm font-medium">{lesson.title}</p>
                {primaryUrl && (
                  <a
                    href={primaryDownloadUrl || primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Open / Download File
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Rich Text Notes */}
        {(descHtml || richHtml) && (
          <div className="rounded-xl border bg-muted/20 p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-primary" />
              Lesson Description &amp; Rich Notes
            </h3>
            {descHtml && (
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-foreground"
                dangerouslySetInnerHTML={{ __html: descHtml }}
              />
            )}
            {richHtml && (
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-foreground border-t pt-2"
                dangerouslySetInnerHTML={{ __html: richHtml }}
              />
            )}
          </div>
        )}

        {/* Attachments & Downloadable Resources */}
        {(attachmentUrl || externalUrl || (Array.isArray(lesson.resources) && lesson.resources.length > 0)) && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5 text-primary" />
              Attachments &amp; Downloadable Resources
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {attachmentUrl && (
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs hover:bg-muted/50"
                >
                  <span className="truncate font-medium">
                    {lesson.attachment_name || 'Attached Lesson File'}
                    {lesson.attachment_size ? ` (${formatFileSize(lesson.attachment_size)})` : ''}
                  </span>
                  <Download className="h-4 w-4 text-primary shrink-0" />
                </a>
              )}
              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs hover:bg-muted/50"
                >
                  <span className="truncate font-medium">{externalUrl}</span>
                  <ExternalLink className="h-4 w-4 text-primary shrink-0" />
                </a>
              )}
              {Array.isArray(lesson.resources) &&
                lesson.resources.map((r: any) => {
                  const href = resolveLessonResourceDownloadUrl(lesson.id, r.id, r.external_url);
                  if (!href) return null;
                  return (
                    <a
                      key={r.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs hover:bg-muted/50"
                    >
                      <span className="truncate font-medium">
                        {r.title} ({r.resource_type})
                      </span>
                      <Download className="h-4 w-4 text-primary shrink-0" />
                    </a>
                  );
                })}
            </div>
          </div>
        )}

        <div className="flex justify-end border-t pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-xs font-medium hover:bg-muted"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}
