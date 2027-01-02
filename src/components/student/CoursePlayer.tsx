'use client';

import React, { useEffect, useRef } from 'react';
import type { CurriculumLesson } from '@/types/student';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDuration } from '@/lib/utils';
import { resolveAssetUrl } from '@/lib/api/config';
import { sanitizeCourseHtml } from '@/lib/sanitize';
import {
  formatFileSize,
  getLessonMediaKind,
  getSafeEmbedUrl,
  resolveLessonMediaUrl,
  resolveLessonResourceDownloadUrl,
} from '@/lib/courses/lesson-media';
import {
  PlayCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  Video,
  ClipboardList,
  Music,
  FileSpreadsheet,
  Presentation,
  Archive,
  Download,
  ExternalLink,
  Paperclip,
} from 'lucide-react';

export interface CoursePlayerProps {
  lesson: CurriculumLesson | null;
  onMarkComplete: (completed: boolean) => Promise<void>;
  onPositionUpdate: (seconds: number, force?: boolean) => void;
  onPreviousLesson?: () => void;
  onNextLesson?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
  isSavingProgress?: boolean;
}

export function CoursePlayer({
  lesson,
  onMarkComplete,
  onPositionUpdate,
  onPreviousLesson,
  onNextLesson,
  hasPrevious = false,
  hasNext = false,
  isSavingProgress = false,
}: CoursePlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastReportedTimeRef = useRef<number>(0);

  // Restore playback position when lesson changes
  useEffect(() => {
    lastReportedTimeRef.current = 0;
  }, [lesson?.id]);

  // Flush playback position on unmount or lesson change
  useEffect(() => {
    const videoEl = videoRef.current;
    return () => {
      if (videoEl) {
        const currentSeconds = Math.floor(videoEl.currentTime);
        if (currentSeconds > 0 && currentSeconds !== lastReportedTimeRef.current) {
          lastReportedTimeRef.current = currentSeconds;
          onPositionUpdate(currentSeconds, true);
        }
      }
    };
  }, [lesson?.id, onPositionUpdate]);

  const handleLoadedMetadata = () => {
    const startPosition = Math.max(0, lesson?.progress?.last_position_seconds || 0);
    if (videoRef.current && startPosition > 0 && startPosition < (videoRef.current.duration || Infinity)) {
      videoRef.current.currentTime = startPosition;
    }
  };

  // Throttle time updates to avoid sending requests every tick (report at most every 15s)
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const currentSeconds = Math.floor(videoRef.current.currentTime);
    if (Math.abs(currentSeconds - lastReportedTimeRef.current) >= 15) {
      lastReportedTimeRef.current = currentSeconds;
      onPositionUpdate(currentSeconds, false);
    }
  };

  const handlePause = () => {
    if (!videoRef.current) return;
    const currentSeconds = Math.floor(videoRef.current.currentTime);
    if (currentSeconds !== lastReportedTimeRef.current) {
      lastReportedTimeRef.current = currentSeconds;
      onPositionUpdate(currentSeconds, true);
    }
  };

  const handleEnded = () => {
    if (!videoRef.current) return;
    const currentSeconds = Math.floor(videoRef.current.currentTime);
    if (currentSeconds !== lastReportedTimeRef.current) {
      lastReportedTimeRef.current = currentSeconds;
      onPositionUpdate(currentSeconds, true);
    }
  };

  if (!lesson) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-slate-900 text-white flex flex-col items-center justify-center p-8 text-center space-y-3">
        <PlayCircle className="w-16 h-16 text-slate-600 animate-pulse" />
        <h3 className="text-lg font-bold">Select a Lesson to Begin</h3>
        <p className="text-sm text-slate-400 max-w-md">
          Choose a lesson from the course syllabus on the sidebar to start streaming content.
        </p>
      </div>
    );
  }

  const isCompleted = Boolean(lesson.progress?.completed);
  const posterUrl = resolveAssetUrl(lesson.thumbnail_url);
  const primaryMediaUrl = resolveLessonMediaUrl(lesson.id, lesson.content_url, 'content', false);
  const downloadPrimaryUrl = resolveLessonMediaUrl(lesson.id, lesson.content_url, 'content', true);
  const attachmentDownloadUrl = resolveLessonMediaUrl(lesson.id, lesson.attachment_url, 'attachment', true);
  const externalLinkUrl =
    lesson.external_url && /^https?:\/\//i.test(lesson.external_url.trim())
      ? lesson.external_url.trim()
      : null;

  const mediaKind = getLessonMediaKind(lesson.content_url, lesson.lesson_type);
  const embedBaseUrl = getSafeEmbedUrl(lesson.content_url);
  const startSec = Math.max(0, lesson.progress?.last_position_seconds || 0);
  const youtubeEmbedUrl =
    mediaKind === 'youtube' && embedBaseUrl
      ? `${embedBaseUrl}${startSec > 0 ? `&start=${startSec}` : ''}`
      : embedBaseUrl;

  const sanitizedRichHtml = sanitizeCourseHtml(lesson.rich_content || '');
  const sanitizedDescriptionHtml = sanitizeCourseHtml(lesson.description || '');
  const hasResources =
    Boolean(attachmentDownloadUrl) ||
    Boolean(externalLinkUrl) ||
    (Array.isArray(lesson.resources) && lesson.resources.length > 0);

  return (
    <div className="space-y-6">
      {/* 1. Main Media Stage */}
      <div className="relative aspect-video w-full rounded-2xl bg-slate-950 overflow-hidden shadow-lg border border-slate-800">
        {(lesson.lesson_type === 'video' || mediaKind === 'video' || mediaKind === 'youtube' || mediaKind === 'vimeo') ? (
          <>
            {mediaKind === 'youtube' && youtubeEmbedUrl ? (
              <iframe
                src={youtubeEmbedUrl}
                title={lesson.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : mediaKind === 'vimeo' && embedBaseUrl ? (
              <iframe
                src={embedBaseUrl}
                title={lesson.title}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : primaryMediaUrl ? (
              <video
                ref={videoRef}
                src={primaryMediaUrl}
                poster={posterUrl || undefined}
                controls
                controlsList="nodownload"
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onPause={handlePause}
                onEnded={handleEnded}
                className="w-full h-full object-contain bg-black"
              >
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-3">
                <Video className="w-12 h-12 text-slate-600" />
                <h4 className="text-base font-semibold text-slate-200">Video Stream Unavailable</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  The video stream for this lesson is currently being updated. You can proceed with lesson notes and resources below.
                </p>
              </div>
            )}
          </>
        ) : (lesson.lesson_type === 'audio' || mediaKind === 'audio') ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-900 to-slate-950 text-white space-y-5">
            {posterUrl ? (
              <img
                src={posterUrl}
                alt={lesson.title}
                className="w-28 h-28 rounded-2xl object-cover shadow-lg border border-slate-700"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/20 flex items-center justify-center">
                <Music className="w-10 h-10 text-blue-400" />
              </div>
            )}
            <div className="space-y-1 max-w-lg">
              <Badge variant="primary" className="uppercase text-[10px] tracking-wider">Audio Lesson</Badge>
              <h2 className="text-lg font-bold">{lesson.title}</h2>
            </div>
            {primaryMediaUrl ? (
              <audio
                src={primaryMediaUrl}
                controls
                className="w-full max-w-md"
              >
                Your browser does not support audio playback.
              </audio>
            ) : (
              <p className="text-xs text-slate-400">Audio track unavailable.</p>
            )}
          </div>
        ) : mediaKind === 'pdf' && primaryMediaUrl ? (
          <div className="w-full h-full flex flex-col bg-slate-900">
            <div className="flex items-center justify-between px-4 py-2 bg-slate-950 border-b border-slate-800 text-xs text-slate-300">
              <span className="font-medium truncate">PDF Document Preview — {lesson.title}</span>
              <a
                href={downloadPrimaryUrl || primaryMediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary/90"
              >
                <Download className="w-3 h-3" />
                Download PDF
              </a>
            </div>
            <iframe
              src={primaryMediaUrl}
              title={`PDF Preview: ${lesson.title}`}
              className="w-full flex-1 border-0 bg-white"
            />
          </div>
        ) : mediaKind === 'image' && primaryMediaUrl ? (
          <div className="w-full h-full flex items-center justify-center bg-slate-950 p-4">
            <img
              src={primaryMediaUrl}
              alt={lesson.title}
              className="max-h-full max-w-full object-contain rounded-lg"
            />
          </div>
        ) : (mediaKind === 'document' || mediaKind === 'presentation' || mediaKind === 'archive') && primaryMediaUrl ? (
          <div className="w-full h-full bg-slate-900 text-slate-200 p-8 flex flex-col items-center justify-center text-center space-y-4">
            {mediaKind === 'presentation' ? (
              <Presentation className="w-14 h-14 text-amber-400" />
            ) : mediaKind === 'archive' ? (
              <Archive className="w-14 h-14 text-indigo-400" />
            ) : (
              <FileSpreadsheet className="w-14 h-14 text-emerald-400" />
            )}
            <Badge variant="secondary" className="uppercase text-xs">
              {mediaKind}
            </Badge>
            <h2 className="text-xl font-bold text-white max-w-lg">{lesson.title}</h2>
            <p className="text-xs text-slate-400 max-w-md">
              Download this lesson file to view slides, worksheets, or project assets on your device.
            </p>
            <a
              href={downloadPrimaryUrl || primaryMediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
            >
              <Download className="w-4 h-4" />
              Download {mediaKind === 'presentation' ? 'Presentation' : mediaKind === 'archive' ? 'Archive' : 'Document'}
            </a>
          </div>
        ) : lesson.lesson_type === 'article' || sanitizedRichHtml ? (
          <div className="w-full h-full bg-slate-900 text-slate-200 p-6 sm:p-10 overflow-y-auto space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              Article &amp; Reading Material
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">{lesson.title}</h2>
            <div
              className="prose prose-invert prose-sm max-w-none text-slate-200 leading-relaxed"
              dangerouslySetInnerHTML={{
                __html:
                  sanitizedRichHtml ||
                  sanitizedDescriptionHtml ||
                  '<p>Read through the syllabus instructions and downloadable resources for this module.</p>',
              }}
            />
          </div>
        ) : lesson.lesson_type === 'assignment' || lesson.lesson_type === 'quiz' ? (
          <div className="w-full h-full bg-slate-900 text-slate-200 p-8 sm:p-12 overflow-y-auto space-y-4 flex flex-col justify-center items-center text-center">
            <ClipboardList className="w-14 h-14 text-blue-400 mb-2" />
            <Badge variant="primary" className="uppercase text-xs tracking-wider">
              {lesson.lesson_type}
            </Badge>
            <h2 className="text-2xl font-bold text-white">{lesson.title}</h2>
            <p className="text-sm text-slate-400 max-w-md">
              {lesson.description ||
                'Complete the assigned task and submit your deliverables per your cohort instructor instructions.'}
            </p>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-3">
            <HelpCircle className="w-12 h-12 text-slate-600" />
            <h4 className="text-base font-semibold text-slate-200">{lesson.title}</h4>
            {externalLinkUrl ? (
              <a
                href={externalLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
              >
                <ExternalLink className="w-4 h-4" />
                Open External Learning Resource
              </a>
            ) : (
              <p className="text-xs text-slate-500">Review the lesson notes and attachments below.</p>
            )}
          </div>
        )}
      </div>

      {/* 2. Lesson Header & Navigation Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge variant="secondary" className="capitalize text-xs font-semibold">
              {lesson.lesson_type}
            </Badge>
            {lesson.duration_seconds > 0 && (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Duration: {formatDuration(lesson.duration_seconds)}
              </span>
            )}
            {isCompleted && (
              <Badge variant="success" className="text-xs gap-1">
                <CheckCircle2 className="w-3 h-3" /> Completed
              </Badge>
            )}
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {lesson.title}
          </h1>
        </div>

        {/* Completion & Next / Prev Controls */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            type="button"
            variant={isCompleted ? 'outline' : 'success'}
            size="sm"
            onClick={() => onMarkComplete(!isCompleted)}
            isLoading={isSavingProgress}
            className="text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            {isCompleted ? 'Completed' : 'Mark as Complete'}
          </Button>

          <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasPrevious}
              onClick={onPreviousLesson}
              className="text-xs px-2.5"
              aria-label="Previous lesson"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNext}
              onClick={onNextLesson}
              className="text-xs px-2.5"
              aria-label="Next lesson"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Lesson Notes & Rich Content */}
      {(sanitizedRichHtml || sanitizedDescriptionHtml) && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Lesson Notes &amp; Overview
          </h3>
          {sanitizedDescriptionHtml && (
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sanitizedDescriptionHtml }}
            />
          )}
          {sanitizedRichHtml && lesson.lesson_type !== 'article' && (
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-slate-700 dark:text-slate-200 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800"
              dangerouslySetInnerHTML={{ __html: sanitizedRichHtml }}
            />
          )}
        </div>
      )}

      {/* 4. Downloadable Lesson Attachments & Resources */}
      {hasResources && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <Paperclip className="w-3.5 h-3.5 text-primary" />
            Lesson Resources &amp; Downloads
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {attachmentDownloadUrl && (
              <a
                href={attachmentDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {lesson.attachment_name || 'Lesson Attachment'}
                  </div>
                  {Number(lesson.attachment_size || 0) > 0 && (
                    <div className="text-[11px] text-slate-500">
                      {formatFileSize(lesson.attachment_size)}
                    </div>
                  )}
                </div>
                <Download className="w-4 h-4 text-primary shrink-0" />
              </a>
            )}

            {externalLinkUrl && (
              <a
                href={externalLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    External Reference Link
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{externalLinkUrl}</div>
                </div>
                <ExternalLink className="w-4 h-4 text-primary shrink-0" />
              </a>
            )}

            {Array.isArray(lesson.resources) &&
              lesson.resources.map((res) => {
                const href = resolveLessonResourceDownloadUrl(lesson.id, res.id, res.external_url);
                if (!href || !res.is_downloadable) return null;
                return (
                  <a
                    key={res.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {res.title}
                      </div>
                      <div className="text-[11px] text-slate-500 uppercase">
                        {res.resource_type}
                        {res.file_size_bytes ? ` • ${formatFileSize(res.file_size_bytes)}` : ''}
                      </div>
                    </div>
                    {res.external_url ? (
                      <ExternalLink className="w-4 h-4 text-primary shrink-0" />
                    ) : (
                      <Download className="w-4 h-4 text-primary shrink-0" />
                    )}
                  </a>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

export default CoursePlayer;
