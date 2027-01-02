'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Upload,
  Trash2,
  Image as ImageIcon,
  FileText,
  Link2,
  Paperclip,
  Plus,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  createInstructorLesson,
  updateInstructorLesson,
  uploadInstructorCourseFile,
  deleteInstructorCourseFile,
  createInstructorLessonResource,
  deleteInstructorLessonResource,
} from '@/lib/api/instructor-portal';
import { resolveAssetUrl } from '@/lib/api/config';
import { formatFileSize } from '@/lib/courses/lesson-media';
import { RichTextEditor } from '@/components/instructor/RichTextEditor';
import type { LessonType } from '@/types/admin-course';

export interface LessonEditorModalProps {
  isOpen: boolean;
  courseId: number;
  moduleId: number | null;
  moduleTitle?: string;
  initialLesson?: any | null;
  defaultDisplayOrder: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const LESSON_TYPE_OPTIONS: Array<{ value: LessonType; label: string }> = [
  { value: 'video', label: 'Video Lecture' },
  { value: 'audio', label: 'Audio Lecture' },
  { value: 'document', label: 'Document / PDF' },
  { value: 'presentation', label: 'Presentation (PPT / PPTX)' },
  { value: 'article', label: 'Rich Text Article / Notes' },
  { value: 'assignment', label: 'Assignment / Exercise' },
  { value: 'quiz', label: 'Quiz / Assessment' },
  { value: 'resource', label: 'Downloadable Resource' },
];

export function LessonEditorModal({
  isOpen,
  courseId,
  moduleId,
  moduleTitle,
  initialLesson,
  defaultDisplayOrder,
  onClose,
  onSaved,
}: LessonEditorModalProps) {
  const isEditing = Boolean(initialLesson?.id);

  // Core metadata
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [lessonType, setLessonType] = useState<LessonType>('video');
  const [durationMinutes, setDurationMinutes] = useState<number>(10);
  const [displayOrder, setDisplayOrder] = useState<number>(defaultDisplayOrder);
  const [isPublished, setIsPublished] = useState<boolean>(true);
  const [isPreview, setIsPreview] = useState<boolean>(false);

  // Content & media URLs
  const [contentUrl, setContentUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [richContent, setRichContent] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentMime, setAttachmentMime] = useState('');
  const [attachmentSize, setAttachmentSize] = useState<number>(0);
  const [externalUrl, setExternalUrl] = useState('');

  // Upload progress & errors
  const [thumbProgress, setThumbProgress] = useState<number | null>(null);
  const [mediaProgress, setMediaProgress] = useState<number | null>(null);
  const [attachmentProgress, setAttachmentProgress] = useState<number | null>(null);
  const [resourceProgress, setResourceProgress] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Multi-resource attachments for existing lessons (or queued during creation)
  const [resources, setResources] = useState<any[]>([]);
  const [newResTitle, setNewResTitle] = useState('');
  const [newResType, setNewResType] = useState('pdf');
  const [newResFilePath, setNewResFilePath] = useState('');
  const [newResFileName, setNewResFileName] = useState('');
  const [newResMime, setNewResMime] = useState('');
  const [newResSize, setNewResSize] = useState(0);
  const [newResExternalUrl, setNewResExternalUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (initialLesson) {
      setTitle(initialLesson.title || '');
      setDescription(initialLesson.description || '');
      setLessonType((initialLesson.lesson_type || 'video') as LessonType);
      setDurationMinutes(
        initialLesson.duration_minutes !== undefined
          ? Number(initialLesson.duration_minutes)
          : Math.round(Number(initialLesson.duration_seconds || 0) / 60)
      );
      setDisplayOrder(Number(initialLesson.display_order ?? defaultDisplayOrder));
      setIsPublished(initialLesson.is_published !== undefined ? Boolean(initialLesson.is_published) : true);
      setIsPreview(Boolean(initialLesson.is_preview ?? initialLesson.is_free_preview));
      setContentUrl(initialLesson.content_url || '');
      setThumbnailUrl(initialLesson.thumbnail_url || '');
      setRichContent(initialLesson.rich_content || '');
      setAttachmentUrl(initialLesson.attachment_url || '');
      setAttachmentName(initialLesson.attachment_name || '');
      setAttachmentMime(initialLesson.attachment_mime || '');
      setAttachmentSize(Number(initialLesson.attachment_size || 0));
      setExternalUrl(initialLesson.external_url || '');
      setResources(Array.isArray(initialLesson.resources) ? initialLesson.resources : []);
    } else {
      setTitle('');
      setDescription('');
      setLessonType('video');
      setDurationMinutes(10);
      setDisplayOrder(defaultDisplayOrder);
      setIsPublished(true);
      setIsPreview(false);
      setContentUrl('');
      setThumbnailUrl('');
      setRichContent('');
      setAttachmentUrl('');
      setAttachmentName('');
      setAttachmentMime('');
      setAttachmentSize(0);
      setExternalUrl('');
      setResources([]);
    }
    setNewResTitle('');
    setNewResFilePath('');
    setNewResExternalUrl('');
  }, [isOpen, initialLesson, defaultDisplayOrder]);

  if (!isOpen) return null;

  async function handleUploadThumbnail(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setThumbProgress(0);
    try {
      const prev = thumbnailUrl;
      const res = await uploadInstructorCourseFile(courseId, file, 'lesson_thumbnail', setThumbProgress);
      setThumbnailUrl(res.path);
      if (prev && prev.startsWith('/files/images/lessons/')) {
        deleteInstructorCourseFile(courseId, prev).catch(() => {});
      }
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to upload thumbnail image (.jpg, .png, .webp)');
    } finally {
      setThumbProgress(null);
    }
  }

  async function handleUploadPrimaryMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setMediaProgress(0);
    try {
      const prev = contentUrl;
      const res = await uploadInstructorCourseFile(courseId, file, 'lesson_media', setMediaProgress);
      setContentUrl(res.path);
      if (prev && prev.startsWith('/private/course-content/')) {
        deleteInstructorCourseFile(courseId, prev).catch(() => {});
      }
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to upload lesson media file');
    } finally {
      setMediaProgress(null);
    }
  }

  async function handleUploadAttachment(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setAttachmentProgress(0);
    try {
      const prev = attachmentUrl;
      const res = await uploadInstructorCourseFile(courseId, file, 'lesson_resource', setAttachmentProgress);
      setAttachmentUrl(res.path);
      setAttachmentName(res.original_name || file.name);
      setAttachmentMime(res.file_type);
      setAttachmentSize(res.file_size_bytes);
      if (prev && prev.startsWith('/private/course-content/')) {
        deleteInstructorCourseFile(courseId, prev).catch(() => {});
      }
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to upload lesson attachment');
    } finally {
      setAttachmentProgress(null);
    }
  }

  async function handleUploadExtraResourceFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setResourceProgress(0);
    try {
      const res = await uploadInstructorCourseFile(courseId, file, 'lesson_resource', setResourceProgress);
      setNewResFilePath(res.path);
      setNewResFileName(res.original_name || file.name);
      setNewResMime(res.file_type);
      setNewResSize(res.file_size_bytes);
      if (!newResTitle.trim()) {
        setNewResTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (ext === 'pdf') setNewResType('pdf');
      else if (['ppt', 'pptx'].includes(ext)) setNewResType('presentation');
      else if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) setNewResType('audio');
      else if (['mp4', 'webm'].includes(ext)) setNewResType('video');
      else if (ext === 'zip') setNewResType('archive');
      else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) setNewResType('image');
      else setNewResType('document');
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to upload downloadable resource');
    } finally {
      setResourceProgress(null);
    }
  }

  async function handleAddResourceItem() {
    if (!newResTitle.trim() || (!newResFilePath.trim() && !newResExternalUrl.trim())) {
      setFormError('Resource title and either an uploaded file or external URL are required.');
      return;
    }

    const resourcePayload = {
      title: newResTitle.trim(),
      resource_type: newResType,
      file_name: newResFileName || undefined,
      file_path: newResFilePath || undefined,
      file_size_bytes: newResSize || 0,
      mime_type: newResMime || undefined,
      external_url: newResExternalUrl.trim() || undefined,
      is_downloadable: true,
    };

    if (isEditing && initialLesson?.id) {
      try {
        const res = await createInstructorLessonResource(initialLesson.id, resourcePayload);
        const created = res?.data || res;
        setResources((prev) => [...prev, created]);
      } catch (err: any) {
        setFormError(err?.response?.data?.message || 'Failed to attach resource to lesson');
        return;
      }
    } else {
      setResources((prev) => [...prev, { ...resourcePayload, _pending: true }]);
    }

    setNewResTitle('');
    setNewResFilePath('');
    setNewResFileName('');
    setNewResMime('');
    setNewResSize(0);
    setNewResExternalUrl('');
  }

  async function handleRemoveResourceItem(index: number, item: any) {
    if (isEditing && item.id && !item._pending) {
      try {
        await deleteInstructorLessonResource(item.id);
      } catch (err: any) {
        setFormError(err?.response?.data?.message || 'Failed to remove resource');
        return;
      }
    }
    if (item.file_path && item.file_path.startsWith('/private/course-content/')) {
      deleteInstructorCourseFile(courseId, item.file_path).catch(() => {});
    }
    setResources((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Lesson title is required.');
      return;
    }
    if (!isEditing && !moduleId) {
      setFormError('Parent module is missing.');
      return;
    }

    try {
      setIsSaving(true);
      setFormError(null);
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        lesson_type: lessonType,
        content_url: contentUrl.trim() || null,
        thumbnail_url: thumbnailUrl.trim() || null,
        rich_content: richContent || null,
        attachment_url: attachmentUrl.trim() || null,
        attachment_name: attachmentName.trim() || null,
        attachment_mime: attachmentMime.trim() || null,
        attachment_size: Number(attachmentSize || 0),
        external_url: externalUrl.trim() || null,
        duration_seconds: Math.max(0, Math.round(Number(durationMinutes || 0) * 60)),
        display_order: Math.max(0, Number(displayOrder || 0)),
        is_published: isPublished,
        is_preview: isPreview,
      };

      let savedLessonId = initialLesson?.id;
      if (isEditing) {
        await updateInstructorLesson(initialLesson.id, payload);
      } else {
        const res = await createInstructorLesson(Number(moduleId), payload);
        savedLessonId = res?.data?.id || res?.id;
      }

      // Attach any queued downloadable resources after creating new lesson
      if (savedLessonId) {
        const pendingResources = resources.filter((r) => r._pending);
        for (const r of pendingResources) {
          await createInstructorLessonResource(savedLessonId, {
            title: r.title,
            resource_type: r.resource_type,
            file_name: r.file_name,
            file_path: r.file_path,
            file_size_bytes: r.file_size_bytes,
            mime_type: r.mime_type,
            external_url: r.external_url,
            is_downloadable: true,
          });
        }
      }

      await onSaved();
      onClose();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to save lesson');
    } finally {
      setIsSaving(false);
    }
  }

  const anyUploadRunning =
    thumbProgress !== null ||
    mediaProgress !== null ||
    attachmentProgress !== null ||
    resourceProgress !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-editor-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border bg-card p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lesson editor"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 pr-8">
          <h2 id="lesson-editor-heading" className="text-xl font-bold text-foreground">
            {isEditing ? 'Edit Lesson Content' : 'Add New Lesson'}
          </h2>
          {moduleTitle && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Module: <span className="font-semibold text-foreground">{moduleTitle}</span>
            </p>
          )}
        </div>

        {formError && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Core Lesson Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="lesson-title" className="block text-xs font-semibold text-foreground mb-1">
                Lesson Title <span className="text-rose-500">*</span>
              </label>
              <input
                id="lesson-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Introduction to Neural Networks & Tensors"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label htmlFor="lesson-type" className="block text-xs font-semibold text-foreground mb-1">
                Content Format / Lesson Type
              </label>
              <select
                id="lesson-type"
                value={lessonType}
                onChange={(e) => setLessonType(e.target.value as LessonType)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                {LESSON_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lesson-duration" className="block text-xs font-semibold text-foreground mb-1">
                  Duration (min)
                </label>
                <input
                  id="lesson-duration"
                  type="number"
                  min={0}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value || 0))}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>
              <div>
                <label htmlFor="lesson-order" className="block text-xs font-semibold text-foreground mb-1">
                  Sequence #
                </label>
                <input
                  id="lesson-order"
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value || 0))}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 rounded-xl border bg-muted/30 px-4 py-3 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary"
              />
              Publish Lesson (visible to enrolled students)
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isPreview}
                onChange={(e) => setIsPreview(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary"
              />
              Free Preview Lesson
            </label>
          </div>

          {/* 2. Lesson Thumbnail + Primary Media Upload/URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Thumbnail uploader */}
            <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  Lesson Thumbnail / Poster
                </span>
                {thumbnailUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (thumbnailUrl.startsWith('/files/images/lessons/')) {
                        deleteInstructorCourseFile(courseId, thumbnailUrl).catch(() => {});
                      }
                      setThumbnailUrl('');
                    }}
                    className="text-[11px] text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              {thumbnailUrl && (
                <img
                  src={resolveAssetUrl(thumbnailUrl)}
                  alt="Lesson thumbnail preview"
                  className="h-28 w-full rounded-lg object-cover border"
                />
              )}

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>{thumbnailUrl ? 'Replace Thumbnail' : 'Upload Thumbnail (JPG/PNG/WEBP)'}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={handleUploadThumbnail}
                  className="sr-only"
                />
              </label>

              {thumbProgress !== null && (
                <div role="status" aria-live="polite" className="space-y-1">
                  <progress value={thumbProgress} max={100} className="w-full h-2" />
                  <span className="text-[11px] text-muted-foreground">Uploading thumbnail... {thumbProgress}%</span>
                </div>
              )}
            </div>

            {/* Primary Media Uploader / Video Link */}
            <div className="rounded-xl border p-4 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Upload className="h-4 w-4 text-primary" />
                  Primary Media / Lecture File
                </span>
                {contentUrl && contentUrl.startsWith('/private/course-content/') && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteInstructorCourseFile(courseId, contentUrl).catch(() => {});
                      setContentUrl('');
                    }}
                    className="text-[11px] text-rose-600 hover:underline"
                  >
                    Delete File
                  </button>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>{contentUrl ? 'Replace Uploaded File' : 'Upload Video / Audio / PDF / PPT / Doc'}</span>
                <input
                  type="file"
                  accept=".mp4,.webm,.mp3,.wav,.ogg,.m4a,.pdf,.doc,.docx,.ppt,.pptx,.xlsx,.zip,.jpg,.jpeg,.png,.webp"
                  onChange={handleUploadPrimaryMedia}
                  className="sr-only"
                />
              </label>

              {mediaProgress !== null && (
                <div role="status" aria-live="polite" className="space-y-1">
                  <progress value={mediaProgress} max={100} className="w-full h-2" />
                  <span className="text-[11px] text-muted-foreground">Uploading media... {mediaProgress}%</span>
                </div>
              )}

              <div>
                <label htmlFor="lesson-content-url" className="block text-[11px] text-muted-foreground mb-1">
                  Or enter YouTube / Vimeo / Direct Media URL
                </label>
                <input
                  id="lesson-content-url"
                  type="text"
                  value={contentUrl}
                  onChange={(e) => setContentUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or /private/course-content/..."
                  className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          {/* 3. Summary & Rich Text Content */}
          <div className="space-y-3">
            <div>
              <label htmlFor="lesson-description" className="block text-xs font-semibold text-foreground mb-1">
                Short Lesson Summary
              </label>
              <textarea
                id="lesson-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief overview of what students learn in this lesson..."
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label htmlFor="lesson-rich-content" className="block text-xs font-semibold text-foreground mb-1 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Formatted Lesson Article / Study Notes / Assignment Instructions
              </label>
              <RichTextEditor
                id="lesson-rich-content"
                value={richContent}
                onChange={setRichContent}
              />
            </div>
          </div>

          {/* 4. Primary Attachment & External Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border p-4 bg-muted/15">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-primary" />
                  Primary Worksheet / Attachment
                </span>
                {attachmentUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (attachmentUrl.startsWith('/private/course-content/')) {
                        deleteInstructorCourseFile(courseId, attachmentUrl).catch(() => {});
                      }
                      setAttachmentUrl('');
                      setAttachmentName('');
                      setAttachmentMime('');
                      setAttachmentSize(0);
                    }}
                    className="text-[11px] text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                <Upload className="h-3.5 w-3.5 text-primary" />
                <span>{attachmentUrl ? 'Replace Attachment' : 'Upload Worksheet / PDF / ZIP'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xlsx,.zip,.jpg,.jpeg,.png,.webp,.mp3,.wav"
                  onChange={handleUploadAttachment}
                  className="sr-only"
                />
              </label>
              {attachmentProgress !== null && (
                <progress value={attachmentProgress} max={100} className="w-full h-2" />
              )}
              {attachmentUrl && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 truncate">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span>{attachmentName || attachmentUrl}</span>
                  {attachmentSize > 0 && <span>({formatFileSize(attachmentSize)})</span>}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="lesson-external-url" className="block text-xs font-semibold text-foreground mb-1 flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5 text-primary" />
                External Reference URL
              </label>
              <input
                id="lesson-external-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://docs.example.com/guide"
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs text-foreground"
              />
            </div>
          </div>

          {/* 5. Multiple Downloadable Lesson Resources */}
          <div className="rounded-xl border p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Additional Downloadable Lesson Resources ({resources.length})
            </h4>

            {resources.length > 0 && (
              <div className="space-y-2">
                {resources.map((res, idx) => (
                  <div
                    key={res.id || `${res.title}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-foreground">{res.title}</span>
                      <span className="ml-2 rounded bg-background px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground border">
                        {res.resource_type}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveResourceItem(idx, res)}
                      aria-label={`Remove ${res.title}`}
                      className="text-rose-600 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
              <input
                type="text"
                value={newResTitle}
                onChange={(e) => setNewResTitle(e.target.value)}
                placeholder="Resource title (e.g. Slides PDF)"
                className="sm:col-span-2 rounded-lg border bg-background px-2.5 py-1.5 text-xs"
              />
              <select
                value={newResType}
                onChange={(e) => setNewResType(e.target.value)}
                className="rounded-lg border bg-background px-2.5 py-1.5 text-xs"
              >
                <option value="pdf">PDF</option>
                <option value="presentation">Presentation</option>
                <option value="document">Document / Sheet</option>
                <option value="archive">Code Archive (ZIP)</option>
                <option value="audio">Audio</option>
                <option value="video">Video</option>
                <option value="image">Image</option>
                <option value="link">External Link</option>
              </select>
              <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                <Upload className="h-3 w-3 text-primary" />
                <span>{newResFilePath ? 'File Ready' : 'Upload File'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xlsx,.zip,.mp3,.wav,.ogg,.m4a,.mp4,.webm,.jpg,.jpeg,.png,.webp"
                  onChange={handleUploadExtraResourceFile}
                  className="sr-only"
                />
              </label>
            </div>

            {resourceProgress !== null && (
              <progress value={resourceProgress} max={100} className="w-full h-1.5" />
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={newResExternalUrl}
                onChange={(e) => setNewResExternalUrl(e.target.value)}
                placeholder="Or external URL (optional if file uploaded)"
                className="flex-1 rounded-lg border bg-background px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddResourceItem}
                disabled={resourceProgress !== null}
                className="inline-flex items-center justify-center gap-1 rounded-lg border bg-secondary px-3 py-1.5 text-xs font-semibold hover:bg-secondary/80"
              >
                <Plus className="h-3.5 w-3.5" />
                Attach Resource
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || anyUploadRunning}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSaving ? 'Saving Lesson...' : isEditing ? 'Save Lesson Changes' : 'Create Lesson'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
