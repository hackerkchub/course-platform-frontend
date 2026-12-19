'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  BlogPost,
  BlogCategory,
  BlogTag,
  CreateBlogPayload,
} from '@/types/blog';
import {
  createInstructorBlog,
  updateInstructorBlog,
  submitInstructorBlogForReview,
  fetchInstructorBlogCategories,
  fetchInstructorBlogTags,
  uploadInstructorBlogImage,
} from '@/lib/api/instructor-blogs';
import {
  createAdminBlog,
  updateAdminBlog,
  fetchAdminCategories,
  fetchAdminBlogAuthors,
} from '@/lib/api/admin-blogs';
import { ImageUploader } from './image-uploader';
import { SubmitReviewModal } from './submit-review-modal';
import { BlogPreviewModal } from './blog-preview-modal';
import { ReviewHistoryModal } from './review-history-drawer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Heading2,
  Heading3,
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Code,
  FileCode,
  Link as LinkIcon,
  Image as ImageIcon,
  Minus,
  Eye,
  Send,
  Save,
  Clock,
  FileText,
  AlertCircle,
  XCircle,
  History,
  CheckCircle2,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Loader2,
  Calendar,
  Star,
  User,
} from 'lucide-react';
import Link from 'next/link';

interface BlogEditorProps {
  initialBlog?: BlogPost | null;
  isEditMode?: boolean;
  isAdmin?: boolean;
}

export function BlogEditor({
  initialBlog,
  isEditMode = false,
  isAdmin = false,
}: BlogEditorProps) {
  const router = useRouter();

  // Form State
  const [title, setTitle] = useState(initialBlog?.title || '');
  const [slug, setSlug] = useState(initialBlog?.slug || '');
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(Boolean(initialBlog?.slug));
  const [excerpt, setExcerpt] = useState(initialBlog?.excerpt || '');
  const [content, setContent] = useState(initialBlog?.content || '');
  const [featuredImage, setFeaturedImage] = useState<string | null>(initialBlog?.featured_image || null);
  const [featuredImageAlt, setFeaturedImageAlt] = useState(initialBlog?.featured_image_alt || '');
  const [categoryId, setCategoryId] = useState<number | null>(initialBlog?.category?.id || null);
  const [tags, setTags] = useState<string[]>(initialBlog?.tags?.map((t) => t.name) || []);
  const [newTagInput, setNewTagInput] = useState('');

  // SEO State
  const [seoTitle, setSeoTitle] = useState(initialBlog?.seo?.title || '');
  const [seoDescription, setSeoDescription] = useState(initialBlog?.seo?.description || '');
  const [seoKeywords, setSeoKeywords] = useState(initialBlog?.seo?.keywords || '');
  const [seoSectionOpen, setSeoSectionOpen] = useState(false);

  // Categories & Tags Data
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [popularTags, setPopularTags] = useState<BlogTag[]>([]);

  // Admin-specific state
  const [isFeatured, setIsFeatured] = useState<boolean>(Boolean(initialBlog?.is_featured));
  const [authorId, setAuthorId] = useState<number | null>(initialBlog?.author?.id || null);
  const [authors, setAuthors] = useState<{ id: number; name: string }[]>([]);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<string>(
    initialBlog?.scheduled_publish_at ? initialBlog.scheduled_publish_at.slice(0, 16) : ''
  );

  // UI State
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  // Modals
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentStatus = initialBlog?.status || 'draft';
  const isLocked = currentStatus === 'pending_review' || currentStatus === 'published' ? (!isAdmin) : false;

  // Load categories and tags
  useEffect(() => {
    async function loadMetadata() {
      try {
        if (isAdmin) {
          const [cats, tgs, authorList] = await Promise.all([
            fetchAdminCategories().catch(() => []),
            fetchInstructorBlogTags().catch(() => []),
            fetchAdminBlogAuthors().catch(() => []),
          ]);
          setCategories(cats);
          setPopularTags(tgs);
          setAuthors(authorList);
        } else {
          const [cats, tgs] = await Promise.all([
            fetchInstructorBlogCategories(),
            fetchInstructorBlogTags(),
          ]);
          setCategories(cats);
          setPopularTags(tgs);
        }
      } catch (err) {
        console.error('Failed to load categories/tags:', err);
      }
    }
    loadMetadata();
  }, [isAdmin]);

  // Auto-generate slug from title if not manually edited
  useEffect(() => {
    if (!isSlugManuallyEdited && title && !isEditMode) {
      const generated = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-');
      setSlug(generated);
    }
  }, [title, isSlugManuallyEdited, isEditMode]);

  // Unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Content metrics
  const plainText = content.replace(/<[^>]*>/g, ' ').trim();
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  // Toolbar actions
  const insertFormatting = (prefix: string, suffix: string = '', placeholder: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea || isLocked) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end) || placeholder;

    const before = content.substring(0, start);
    const after = content.substring(end);

    const replacement = `${prefix}${selected}${suffix}`;
    const newContent = `${before}${replacement}${after}`;

    setContent(newContent);
    setIsDirty(true);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length
      );
    }, 0);
  };

  const handleInsertImage = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const res = await uploadInstructorBlogImage(file);
        insertFormatting(`\n<img src="${res.url}" alt="${file.name.replace(/\.[^.]+$/, '')}" />\n`);
      } catch {
        alert('Failed to upload image. Please try again.');
      }
    };
    input.click();
  };

  const handleInsertLink = () => {
    const url = prompt('Enter link URL (e.g. https://...):');
    if (!url) return;
    const linkText = prompt('Enter link text:', 'Link text') || url;
    insertFormatting(`[${linkText}](${url})`);
  };

  // Tag management
  const handleAddTag = (tagName: string) => {
    const clean = tagName.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setIsDirty(true);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
    setIsDirty(true);
  };

  // Save Draft
  const handleSaveDraft = async () => {
    if (!title.trim()) {
      setError('Article title is required.');
      return;
    }
    if (!content.trim()) {
      setError('Article content is required.');
      return;
    }

    setError(null);
    setIsSaving(true);

    const payload: CreateBlogPayload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content,
      featured_image: featuredImage || undefined,
      featured_image_alt: featuredImageAlt.trim() || undefined,
      category_id: categoryId || undefined,
      tags,
      seo_title: seoTitle.trim() || undefined,
      seo_description: seoDescription.trim() || undefined,
      seo_keywords: seoKeywords.trim() || undefined,
      status: 'draft',
      is_featured: isAdmin ? isFeatured : undefined,
      author_id: isAdmin ? (authorId || undefined) : undefined,
    };

    try {
      if (isAdmin) {
        if (isEditMode && initialBlog?.id) {
          await updateAdminBlog(initialBlog.id, payload);
          setSuccessMessage('Draft saved successfully.');
        } else {
          await createAdminBlog(payload);
          setSuccessMessage('Draft created successfully!');
          setIsDirty(false);
          router.push('/admin/blogs');
          return;
        }
      } else {
        if (isEditMode && initialBlog?.id) {
          await updateInstructorBlog(initialBlog.id, payload);
          setSuccessMessage('Changes saved successfully.');
        } else {
          const created = await createInstructorBlog(payload);
          setSuccessMessage('Draft created successfully!');
          setIsDirty(false);
          router.push(`/instructor/blogs/${created.id}/edit`);
          return;
        }
      }
      setIsDirty(false);
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save article.');
    } finally {
      setIsSaving(false);
    }
  };

  // Admin publish immediately
  const handlePublishNow = async () => {
    if (!title.trim()) {
      setError('Article title is required.');
      return;
    }
    if (!content.trim()) {
      setError('Article content is required.');
      return;
    }

    setError(null);
    setIsSaving(true);

    const payload: CreateBlogPayload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content,
      featured_image: featuredImage || undefined,
      featured_image_alt: featuredImageAlt.trim() || undefined,
      category_id: categoryId || undefined,
      tags,
      seo_title: seoTitle.trim() || undefined,
      seo_description: seoDescription.trim() || undefined,
      seo_keywords: seoKeywords.trim() || undefined,
      status: 'published',
      is_featured: isFeatured,
      author_id: authorId || undefined,
    };

    try {
      if (isEditMode && initialBlog?.id) {
        await updateAdminBlog(initialBlog.id, payload);
      } else {
        await createAdminBlog(payload);
      }
      setIsDirty(false);
      router.push('/admin/blogs');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to publish article.');
      setIsSaving(false);
    }
  };

  // Admin schedule publication
  const handleSchedulePublish = async () => {
    if (!title.trim()) {
      setError('Article title is required.');
      return;
    }
    if (!content.trim()) {
      setError('Article content is required.');
      return;
    }
    if (!scheduledDate) {
      setError('Publication date & time is required.');
      return;
    }

    setError(null);
    setIsSaving(true);

    const payload: CreateBlogPayload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content,
      featured_image: featuredImage || undefined,
      featured_image_alt: featuredImageAlt.trim() || undefined,
      category_id: categoryId || undefined,
      tags,
      seo_title: seoTitle.trim() || undefined,
      seo_description: seoDescription.trim() || undefined,
      seo_keywords: seoKeywords.trim() || undefined,
      status: 'scheduled',
      scheduled_publish_at: new Date(scheduledDate).toISOString(),
      is_featured: isFeatured,
      author_id: authorId || undefined,
    };

    try {
      if (isEditMode && initialBlog?.id) {
        await updateAdminBlog(initialBlog.id, payload);
      } else {
        await createAdminBlog(payload);
      }
      setIsDirty(false);
      setIsScheduleModalOpen(false);
      router.push('/admin/blogs');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to schedule article publication.');
      setIsSaving(false);
    }
  };

  // Submit for Review
  const handleSubmitForReview = async (notes: string) => {
    let articleId = initialBlog?.id;

    // If new article, first save as draft
    if (!articleId) {
      if (!title.trim() || !content.trim()) {
        setError('Please enter title and content before submitting for review.');
        return;
      }
      const created = await createInstructorBlog({
        title: title.trim(),
        slug: slug.trim() || undefined,
        excerpt: excerpt.trim() || undefined,
        content,
        featured_image: featuredImage || undefined,
        featured_image_alt: featuredImageAlt.trim() || undefined,
        category_id: categoryId || undefined,
        tags,
        seo_title: seoTitle.trim() || undefined,
        seo_description: seoDescription.trim() || undefined,
        seo_keywords: seoKeywords.trim() || undefined,
      });
      articleId = created.id;
    } else {
      // Save any pending updates first
      await updateInstructorBlog(articleId, {
        title: title.trim(),
        slug: slug.trim() || undefined,
        excerpt: excerpt.trim() || undefined,
        content,
        featured_image: featuredImage || undefined,
        featured_image_alt: featuredImageAlt.trim() || undefined,
        category_id: categoryId || undefined,
        tags,
        seo_title: seoTitle.trim() || undefined,
        seo_description: seoDescription.trim() || undefined,
        seo_keywords: seoKeywords.trim() || undefined,
      });
    }

    // Submit for review
    await submitInstructorBlogForReview(articleId, notes);
    setIsDirty(false);
    router.push('/instructor/blogs');
  };

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href={isAdmin ? '/admin/blogs' : '/instructor/blogs'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {isEditMode ? 'Edit Article' : 'Write New Article'}
              </h1>
              {isEditMode && (
                <Badge
                  variant={
                    currentStatus === 'published'
                      ? 'secondary'
                      : currentStatus === 'pending_review'
                      ? 'outline'
                      : currentStatus === 'rejected'
                      ? 'destructive'
                      : 'default'
                  }
                  className="capitalize text-xs font-semibold"
                >
                  {currentStatus.replace('_', ' ')}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {isEditMode
                ? `Last modified: ${new Date(initialBlog?.updated_at || Date.now()).toLocaleDateString()}`
                : isAdmin
                ? 'Create, manage, and publish articles directly to Vidyarthiwala.'
                : 'Draft articles are saved privately until submitted for review.'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {initialBlog?.review_history && initialBlog.review_history.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsHistoryModalOpen(true)}
              className="text-xs h-9"
            >
              <History className="w-3.5 h-3.5 mr-1.5" />
              Review History
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPreviewModalOpen(true)}
            className="text-xs h-9"
          >
            <Eye className="w-3.5 h-3.5 mr-1.5" />
            Full Preview
          </Button>

          {isAdmin ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSaveDraft}
                disabled={isSaving}
                className="text-xs h-9"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                )}
                Save Draft
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsScheduleModalOpen(true)}
                disabled={isSaving}
                className="text-xs h-9 text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              >
                <Calendar className="w-3.5 h-3.5 mr-1.5" />
                Schedule...
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={handlePublishNow}
                disabled={isSaving}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 font-medium shadow-sm"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                )}
                Publish Immediately
              </Button>
            </>
          ) : (
            !isLocked && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSaveDraft}
                  disabled={isSaving}
                  className="text-xs h-9"
                >
                  {isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Save Draft
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsSubmitModalOpen(true)}
                  disabled={isSaving}
                  className="bg-primary text-primary-foreground text-xs h-9 font-medium shadow-sm"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  Submit for Review
                </Button>
              </>
            )
          )}
        </div>
      </div>

      {/* Rejection Alert Banner (if rejected) */}
      {currentStatus === 'rejected' && initialBlog?.rejection_reason && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-sm">Editorial Revisions Requested</h3>
              <p className="text-xs leading-relaxed">
                {initialBlog.rejection_reason}
              </p>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 pt-1">
                Please make the requested adjustments below, then click &quot;Submit for Review&quot; to resubmit your article.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lock Banner (if pending review or published) */}
      {isLocked && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed">
            <h3 className="font-bold text-sm">
              {currentStatus === 'published'
                ? 'Published Article — Locked for Editorial Protection'
                : 'Article Under Editorial Review'}
            </h3>
            <p>
              {currentStatus === 'published'
                ? 'This article is published and live on Vidyarthiwala. To maintain public integrity and avoid SEO regressions, published articles cannot be directly modified by instructors. Please contact an editorial administrator if updates or corrections are required.'
                : 'This article was submitted for review and is currently being evaluated by the Vidyarthiwala editorial team. Editing is temporarily disabled. You will be notified once it is approved or if revisions are requested.'}
            </p>
          </div>
        </div>
      )}

      {/* Error & Success Toasts */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Main Form Fields */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Title, Slug, Excerpt, Content */}
        <div className="lg:col-span-2 space-y-5">
          {/* Article Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Article Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Master High-Performance Cloud Architecture with Docker"
              value={title}
              disabled={isLocked}
              onChange={(e) => {
                setTitle(e.target.value);
                setIsDirty(true);
              }}
              className="w-full text-base font-semibold px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:font-normal focus-ring"
            />
          </div>

          {/* Slug Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                URL Slug
              </label>
              <span className="text-slate-400 text-[11px]">
                https://vidyarthiwala.live/blog/<strong>{slug || 'article-slug'}</strong>
              </span>
            </div>
            <input
              type="text"
              placeholder="article-url-slug"
              value={slug}
              disabled={isLocked}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                setIsSlugManuallyEdited(true);
                setIsDirty(true);
              }}
              className="w-full text-xs font-mono px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 focus-ring"
            />
          </div>

          {/* Excerpt */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Short Summary / Excerpt
            </label>
            <textarea
              rows={2}
              placeholder="A concise 1-2 sentence overview to engage readers on catalog cards and search engines."
              value={excerpt}
              disabled={isLocked}
              onChange={(e) => {
                setExcerpt(e.target.value);
                setIsDirty(true);
              }}
              className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus-ring"
            />
          </div>

          {/* Content Editor Toolbar & Textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Article Body (Markdown / HTML) <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('write')}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    activeTab === 'write'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    activeTab === 'preview'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Preview Tab
                </button>
              </div>
            </div>

            {/* Formatting Toolbar */}
            {activeTab === 'write' && !isLocked && (
              <div className="flex items-center gap-1 p-1.5 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-t-xl overflow-x-auto">
                <button
                  type="button"
                  title="Heading 2"
                  onClick={() => insertFormatting('\n## ', '\n', 'Heading 2')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Heading 3"
                  onClick={() => insertFormatting('\n### ', '\n', 'Heading 3')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Heading3 className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                <button
                  type="button"
                  title="Bold"
                  onClick={() => insertFormatting('**', '**', 'bold text')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Italic"
                  onClick={() => insertFormatting('*', '*', 'italic text')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                <button
                  type="button"
                  title="Bullet List"
                  onClick={() => insertFormatting('\n- ', '', 'List item')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Numbered List"
                  onClick={() => insertFormatting('\n1. ', '', 'Numbered item')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Quote"
                  onClick={() => insertFormatting('\n> ', '', 'Quote text')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Quote className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
                <button
                  type="button"
                  title="Inline Code"
                  onClick={() => insertFormatting('`', '`', 'code')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Code className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Code Block"
                  onClick={() => insertFormatting('\n```javascript\n', '\n```\n', '// Code snippet')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <FileCode className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Insert Link"
                  onClick={handleInsertLink}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <LinkIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Insert Image"
                  onClick={handleInsertImage}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Divider"
                  onClick={() => insertFormatting('\n\n---\n\n')}
                  className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            )}

            {activeTab === 'write' ? (
              <textarea
                ref={textareaRef}
                rows={18}
                placeholder="Write your article content in Markdown or HTML..."
                value={content}
                disabled={isLocked}
                onChange={(e) => {
                  setContent(e.target.value);
                  setIsDirty(true);
                }}
                className={`w-full font-mono text-xs sm:text-sm p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus-ring leading-relaxed ${
                  !isLocked ? 'rounded-b-xl border-t-0' : 'rounded-xl'
                }`}
              />
            ) : (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 min-h-[400px]">
                <div
                  className="prose prose-slate dark:prose-invert max-w-none text-sm"
                  dangerouslySetInnerHTML={{ __html: content || '<p>No content to preview.</p>' }}
                />
              </div>
            )}

            {/* Live Metrics Counter Bar */}
            <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                {wordCount} words
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                ~{readingTime} min read (calculated at 200 wpm)
              </span>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Cover Image, Category, Tags, SEO */}
        <div className="space-y-6">
          {/* Cover Image Upload Card */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Featured Cover Image
            </h3>
            <ImageUploader
              value={featuredImage}
              altValue={featuredImageAlt}
              onChange={(url) => {
                setFeaturedImage(url);
                setIsDirty(true);
              }}
              onAltChange={(alt) => {
                setFeaturedImageAlt(alt);
                setIsDirty(true);
              }}
            />
          </div>

          {/* Admin: Author Attribution Card */}
          {isAdmin && (
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-slate-500" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Author Attribution
                </h3>
              </div>
              <p className="text-[11px] text-slate-400">
                Attribute this article to an instructor or leave as default admin.
              </p>
              <select
                value={authorId || ''}
                onChange={(e) => {
                  setAuthorId(e.target.value ? Number(e.target.value) : null);
                  setIsDirty(true);
                }}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus-ring"
              >
                <option value="">Current Admin User (Default)</option>
                {authors.map((auth) => (
                  <option key={auth.id} value={auth.id}>
                    {auth.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Admin: Featured Article Toggle Card */}
          {isAdmin && (
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Featured Article
                  </h3>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => {
                      setIsFeatured(e.target.checked);
                      setIsDirty(true);
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>
              <p className="text-[11px] text-slate-400">
                Pin this article as a hero featured story at the top of the Vidyarthiwala blog.
              </p>
            </div>
          )}

          {/* Category Selector Card */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Primary Category
            </h3>
            <select
              value={categoryId || ''}
              disabled={isLocked}
              onChange={(e) => {
                setCategoryId(e.target.value ? Number(e.target.value) : null);
                setIsDirty(true);
              }}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus-ring"
            >
              <option value="">Select a category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tag Selector Card */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Topic Tags
            </h3>

            {/* Active Tags */}
            <div className="flex flex-wrap gap-1.5 min-h-6">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-medium"
                >
                  #{tag}
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-red-500 ml-0.5"
                    >
                      &times;
                    </button>
                  )}
                </span>
              ))}
            </div>

            {/* Add Tag Input */}
            {!isLocked && (
              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="Add a tag..."
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag(newTagInput);
                      setNewTagInput('');
                    }
                  }}
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleAddTag(newTagInput);
                    setNewTagInput('');
                  }}
                  className="text-xs h-8"
                >
                  Add
                </Button>
              </div>
            )}

            {/* Suggested Tags */}
            {!isLocked && popularTags.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">
                  Popular Topics:
                </span>
                <div className="flex flex-wrap gap-1">
                  {popularTags.slice(0, 8).map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => handleAddTag(pt.name)}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-400"
                    >
                      +{pt.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SEO Metadata Accordion Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <button
              type="button"
              onClick={() => setSeoSectionOpen(!seoSectionOpen)}
              className="w-full flex items-center justify-between p-4 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <span>SEO Optimization</span>
              {seoSectionOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {seoSectionOpen && (
              <div className="p-5 pt-0 space-y-3.5 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label className="text-slate-600 dark:text-slate-400 font-medium">
                      Meta Title
                    </label>
                    <span className="text-[10px] text-slate-400">{seoTitle.length}/60</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Custom search title (defaults to article title)"
                    value={seoTitle}
                    disabled={isLocked}
                    onChange={(e) => {
                      setSeoTitle(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label className="text-slate-600 dark:text-slate-400 font-medium">
                      Meta Description
                    </label>
                    <span className="text-[10px] text-slate-400">{seoDescription.length}/160</span>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Search snippet description (defaults to excerpt)"
                    value={seoDescription}
                    disabled={isLocked}
                    onChange={(e) => {
                      setSeoDescription(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                    Search Keywords
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. docker, microservices, cloud, devops"
                    value={seoKeywords}
                    disabled={isLocked}
                    onChange={(e) => {
                      setSeoKeywords(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submit for Review Modal */}
      <SubmitReviewModal
        isOpen={isSubmitModalOpen}
        articleTitle={title || 'Untitled Draft'}
        onClose={() => setIsSubmitModalOpen(false)}
        onSubmit={handleSubmitForReview}
      />

      {/* Full Preview Modal */}
      <BlogPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        data={{
          title,
          excerpt,
          content,
          featured_image: featuredImage,
          category_name: selectedCategoryName,
          tags,
        }}
      />

      {/* Review History Modal */}
      {initialBlog?.review_history && (
        <ReviewHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          title={initialBlog.title}
          history={initialBlog.review_history}
          currentRejectionReason={initialBlog.rejection_reason}
        />
      )}

      {/* Schedule Publication Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Schedule Article Publication
                </h3>
                <p className="text-xs text-slate-500">
                  Select when this article should automatically go live.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Publication Date & Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={scheduledDate}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus-ring"
              />
              <p className="text-[11px] text-slate-400">
                The article will be saved in &apos;scheduled&apos; status and automatically published at this time.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsScheduleModalOpen(false)}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!scheduledDate || isSaving}
                onClick={handleSchedulePublish}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-9 font-medium shadow-sm"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Calendar className="w-3.5 h-3.5 mr-1.5" />}
                Confirm Schedule
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
