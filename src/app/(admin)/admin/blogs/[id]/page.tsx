'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  fetchAdminBlogById,
  reviewAdminBlog,
  publishAdminBlog,
  unpublishAdminBlog,
  updateAdminBlog,
} from '@/lib/api/admin-blogs';
import { BlogPost } from '@/types/blog';
import { sanitizeBlogHtml } from '@/lib/sanitize';
import { ContentRenderer } from '@/components/blog/content-renderer';
import { TableOfContents } from '@/components/blog/table-of-contents';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Calendar,
  Sparkles,
  Archive,
  Star,
  ExternalLink,
  History,
  AlertCircle,
  Loader2,
  User,
  Search,
  Tag,
} from 'lucide-react';

export default function AdminBlogReviewDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [blog, setBlog] = useState<BlogPost | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Action Modals State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleDateTime, setScheduleDateTime] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);

  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [confirmUnpublishOpen, setConfirmUnpublishOpen] = useState(false);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const loadBlog = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchAdminBlogById(id);
      setBlog(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load article details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBlog();
  }, [id]);

  // Toggle Featured
  const handleToggleFeatured = async () => {
    if (!blog) return;
    try {
      const newFeatured = !blog.is_featured;
      await updateAdminBlog(blog.id, { is_featured: newFeatured });
      setBlog({ ...blog, is_featured: newFeatured });
      showToast(newFeatured ? 'Article featured on homepage' : 'Article unfeatured');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to toggle featured status');
    }
  };

  // 1. Approve & Publish Immediately
  const handleApproveAndPublish = async () => {
    if (!blog) return;
    try {
      setIsProcessingAction(true);
      const updated = await reviewAdminBlog(blog.id, {
        action: 'approve',
        publish_now: true,
      });
      setBlog(updated);
      showToast('Article approved and published live on Vidyarthiwala!');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to approve article');
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 2. Approve Only (Awaiting publication trigger)
  const handleApproveOnly = async () => {
    if (!blog) return;
    try {
      setIsProcessingAction(true);
      const updated = await reviewAdminBlog(blog.id, {
        action: 'approve',
        publish_now: false,
      });
      setBlog(updated);
      showToast('Article marked as Approved. Ready for publication scheduling.');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to approve article');
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 3. Reject Submission
  const handleRejectSubmission = async () => {
    if (!blog) return;
    if (!rejectionReason.trim() || rejectionReason.trim().length < 3) {
      alert('A rejection reason of at least 3 characters is mandatory.');
      return;
    }

    try {
      setIsSubmittingReview(true);
      const updated = await reviewAdminBlog(blog.id, {
        action: 'reject',
        rejection_reason: rejectionReason.trim(),
      });
      setBlog(updated);
      setIsRejectModalOpen(false);
      setRejectionReason('');
      showToast('Rejection notice recorded. Article sent back to instructor for revision.');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to reject article');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // 4. Publish Immediately
  const handlePublishNow = async () => {
    if (!blog) return;
    try {
      setIsProcessingAction(true);
      const updated = await publishAdminBlog(blog.id);
      setBlog(updated);
      setConfirmPublishOpen(false);
      showToast('Article published live on Vidyarthiwala!');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to publish article');
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 5. Unpublish back to Draft
  const handleUnpublish = async () => {
    if (!blog) return;
    try {
      setIsProcessingAction(true);
      const updated = await unpublishAdminBlog(blog.id);
      setBlog(updated);
      setConfirmUnpublishOpen(false);
      showToast('Article unpublished back to draft.');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to unpublish article');
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 6. Schedule Publication
  const handleSchedulePublication = async () => {
    if (!blog) return;
    if (!scheduleDateTime) {
      alert('Please select a valid scheduled publication date and time.');
      return;
    }

    try {
      setIsScheduling(true);
      const isoDate = new Date(scheduleDateTime).toISOString();
      const updated = await updateAdminBlog(blog.id, {
        status: 'scheduled',
        scheduled_publish_at: isoDate,
      });
      setBlog(updated);
      setIsScheduleModalOpen(false);
      setScheduleDateTime('');
      showToast('Article scheduled for automatic publication!');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to schedule publication');
    } finally {
      setIsScheduling(false);
    }
  };

  // 7. Archive Article
  const handleArchiveArticle = async () => {
    if (!blog) return;
    try {
      setIsProcessingAction(true);
      const updated = await updateAdminBlog(blog.id, { status: 'archived' });
      setBlog(updated);
      setConfirmArchiveOpen(false);
      showToast('Article moved to archive.');
      loadBlog();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to archive article');
    } finally {
      setIsProcessingAction(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading article review dossier...</p>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="p-6 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl space-y-4 text-center">
          <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400 mx-auto" />
          <h2 className="text-base font-semibold text-red-800 dark:text-red-200">
            Article Not Found
          </h2>
          <p className="text-xs text-red-700 dark:text-red-300">
            {error || 'The requested article could not be loaded.'}
          </p>
          <Link
            href="/admin/blogs"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Articles Hub
          </Link>
        </div>
      </div>
    );
  }

  // Sanitized content and headings for TOC
  const { sanitizedHtml, headings } = sanitizeBlogHtml(blog.content || '<p>No content provided.</p>');

  return (
    <div className="space-y-6 pb-20 max-w-7xl mx-auto">
      {/* Top Breadcrumb & Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/blogs"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-slate-400">Editorial Review Dossier</span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-mono text-slate-500">ID #{blog.id}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white line-clamp-1 mt-0.5">
              {blog.title}
            </h1>
          </div>
        </div>

        {/* Featured Toggle & Public Link */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToggleFeatured}
            className={`text-xs h-9 gap-1.5 ${blog.is_featured ? 'text-amber-500 border-amber-500/30 bg-amber-500/10' : ''}`}
          >
            <Star className={`w-3.5 h-3.5 ${blog.is_featured ? 'fill-amber-500' : ''}`} />
            {blog.is_featured ? 'Featured on Homepage' : 'Mark as Featured'}
          </Button>

          {blog.status === 'published' && (
            <Link
              href={`/blog/${blog.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 text-blue-600 dark:text-blue-400"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Live Post
            </Link>
          )}
        </div>
      </div>

      {/* Success Toast */}
      {successToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-medium">{successToast}</span>
        </div>
      )}

      {/* Editorial Action Center Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Current Editorial Status:
            </span>
            <Badge
              className={`text-xs capitalize font-bold ${
                blog.status === 'published'
                  ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
                  : blog.status === 'pending_review'
                  ? 'bg-amber-500/15 text-amber-600 border-amber-500/30'
                  : blog.status === 'rejected'
                  ? 'bg-rose-500/15 text-rose-600 border-rose-500/30'
                  : blog.status === 'scheduled'
                  ? 'bg-sky-500/15 text-sky-600 border-sky-500/30'
                  : 'bg-slate-500/15 text-slate-600 border-slate-500/30'
              }`}
            >
              {blog.status.replace('_', ' ')}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            {blog.status === 'pending_review'
              ? 'Instructor submitted this article for review. Please inspect quality, technical accuracy, and formatting before deciding.'
              : blog.status === 'published'
              ? `Published live on Vidyarthiwala since ${new Date(blog.published_at || blog.updated_at).toLocaleString()}`
              : blog.status === 'scheduled'
              ? `Scheduled to automatically publish on ${new Date(blog.scheduled_publish_at || '').toLocaleString()}`
              : blog.status === 'rejected'
              ? 'Article is currently marked as needs revision. Instructor was requested to update.'
              : 'Article is in draft state.'}
          </p>
        </div>

        {/* Dynamic Action Buttons based on Status */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* Pending Review Actions */}
          {blog.status === 'pending_review' && (
            <>
              <Button
                type="button"
                size="sm"
                onClick={handleApproveAndPublish}
                disabled={isProcessingAction}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 font-semibold shadow-sm gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve & Publish Live
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleApproveOnly}
                disabled={isProcessingAction}
                className="text-xs h-9 gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Approve Only
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setIsRejectModalOpen(true)}
                disabled={isProcessingAction}
                className="text-xs h-9 gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                Reject & Request Changes
              </Button>
            </>
          )}

          {/* Approved or Draft Actions */}
          {(blog.status === 'approved' || blog.status === 'draft') && (
            <>
              <Button
                type="button"
                size="sm"
                onClick={() => setConfirmPublishOpen(true)}
                disabled={isProcessingAction}
                className="bg-primary text-primary-foreground text-xs h-9 font-semibold gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Publish Immediately
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setIsScheduleModalOpen(true)}
                disabled={isProcessingAction}
                className="text-xs h-9 gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" />
                Schedule Publication
              </Button>
            </>
          )}

          {/* Published Actions */}
          {blog.status === 'published' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmUnpublishOpen(true)}
              disabled={isProcessingAction}
              className="text-xs h-9 gap-1.5 text-amber-600 border-amber-200 dark:border-amber-800"
            >
              <Clock className="w-3.5 h-3.5" />
              Unpublish to Draft
            </Button>
          )}

          {/* Archive Action */}
          {blog.status !== 'archived' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmArchiveOpen(true)}
              disabled={isProcessingAction}
              className="text-xs h-9 text-slate-500 hover:text-purple-600"
              title="Archive article"
            >
              <Archive className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Rejection Feedback Banner (if rejected) */}
      {blog.status === 'rejected' && blog.rejection_reason && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-sm">Active Rejection Feedback:</h3>
              <p className="text-xs leading-relaxed">{blog.rejection_reason}</p>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 pt-1">
                Visible to author in their Instructor Panel. Author may edit and resubmit.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Left Column Content / Right Column Meta */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Full Rendered Article */}
        <div className="lg:col-span-8 space-y-8">
          {/* Article Header Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
              <span className="font-medium text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                {blog.category?.name || 'General Engineering'}
              </span>
              <span>•</span>
              <span>{blog.reading_time_minutes} min read</span>
              <span>•</span>
              <span>Updated: {new Date(blog.updated_at).toLocaleDateString()}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {blog.title}
            </h2>

            {blog.excerpt && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed italic border-l-2 border-primary pl-4 py-1">
                {blog.excerpt}
              </p>
            )}

            {/* Featured Cover Image */}
            {blog.featured_image && (
              <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shadow-sm mt-4">
                <Image
                  src={blog.featured_image}
                  alt={blog.featured_image_alt || blog.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 768px"
                />
              </div>
            )}
          </div>

          {/* Full Rendered Article Body */}
          <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Full Article Content
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {blog.content ? blog.content.replace(/<[^>]*>/g, '').split(/\s+/).length : 0} words
              </span>
            </div>

            <ContentRenderer sanitizedHtml={sanitizedHtml} />

            {/* Tags footer */}
            {blog.tags && blog.tags.length > 0 && (
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                <Tag className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {blog.tags.map((t) => (
                  <span
                    key={t.id}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                  >
                    #{t.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Metadata, Author, SEO & Review History */}
        <div className="lg:col-span-4 space-y-6">
          {/* Author Card */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              Author Dossier
            </h3>
            <div className="flex items-center gap-3">
              {blog.author?.avatar ? (
                <Image
                  src={blog.author.avatar}
                  alt={blog.author.name}
                  width={44}
                  height={44}
                  className="rounded-full"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-base">
                  {blog.author?.name?.charAt(0) || 'A'}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white text-sm truncate">
                  {blog.author?.name || 'Administrator'}
                </p>
                <p className="text-xs text-slate-500 truncate">{blog.author?.email || 'N/A'}</p>
                <Badge variant="outline" className="text-[10px] mt-1 capitalize">
                  {blog.author?.type || 'Instructor'}
                </Badge>
              </div>
            </div>
            {blog.instructor?.designation && (
              <p className="text-xs text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                {blog.instructor.designation}
              </p>
            )}
          </div>

          {/* Table of Contents Navigator */}
          {headings.length > 0 && (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <TableOfContents headings={headings} />
            </div>
          )}

          {/* SEO Metadata Card */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              SEO & Social Metadata
            </h3>
            <div className="space-y-2 text-xs">
              <div>
                <span className="font-semibold text-slate-500">Meta Title:</span>
                <p className="text-slate-800 dark:text-slate-200 mt-0.5">{blog.seo?.title || blog.title}</p>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Meta Description:</span>
                <p className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                  {blog.seo?.description || blog.excerpt || 'Not set'}
                </p>
              </div>
              {blog.seo?.keywords && (
                <div>
                  <span className="font-semibold text-slate-500">Keywords:</span>
                  <p className="text-slate-800 dark:text-slate-200 mt-0.5">{blog.seo.keywords}</p>
                </div>
              )}
              {blog.seo?.canonical_url && (
                <div>
                  <span className="font-semibold text-slate-500">Canonical:</span>
                  <p className="font-mono text-[11px] text-slate-500 truncate mt-0.5">{blog.seo.canonical_url}</p>
                </div>
              )}
            </div>
          </div>

          {/* Review History Audit Trail */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              Review History Audit Trail
            </h3>

            {blog.review_history && blog.review_history.length > 0 ? (
              <div className="relative pl-5 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {blog.review_history.map((item) => (
                  <div key={item.id} className="relative space-y-1 text-xs">
                    <div className="absolute -left-5 top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-white dark:border-slate-900" />
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span className="font-bold capitalize text-slate-900 dark:text-white">
                        {item.action}
                      </span>
                      <time className="text-[10px] text-slate-400">
                        {new Date(item.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>
                    {item.actor_name && (
                      <p className="text-[11px] text-slate-500">By {item.actor_name}</p>
                    )}
                    {item.notes && (
                      <p className="text-[11px] bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-800/60 leading-relaxed mt-1">
                        {item.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No review actions recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      <Dialog
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Article & Request Revisions"
        description="Provide clear, actionable editorial feedback for the instructor so they can revise the article."
      >
        <div className="space-y-3 pt-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Rejection Feedback (Mandatory, min 3 characters) *
          </label>
          <textarea
            rows={4}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="e.g. Please expand section 2 with concrete code examples and verify benchmark numbers..."
            className="w-full text-xs sm:text-sm p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
          />
        </div>
        <DialogFooter className="mt-4 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsRejectModalOpen(false)}
            className="text-xs h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleRejectSubmission}
            isLoading={isSubmittingReview}
            disabled={rejectionReason.trim().length < 3}
            className="text-xs h-9 font-semibold"
          >
            Confirm Rejection
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Schedule Modal */}
      <Dialog
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Schedule Article Publication"
        description="Select the date and time (Asia/Kolkata timezone) when this article should automatically go live."
      >
        <div className="space-y-3 pt-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Publication Date & Time (IST) *
          </label>
          <input
            type="datetime-local"
            value={scheduleDateTime}
            onChange={(e) => setScheduleDateTime(e.target.value)}
            className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <DialogFooter className="mt-4 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsScheduleModalOpen(false)}
            className="text-xs h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSchedulePublication}
            isLoading={isScheduling}
            disabled={!scheduleDateTime}
            className="bg-primary text-primary-foreground text-xs h-9 font-semibold"
          >
            Schedule Publication
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Confirm Publish Dialog */}
      <ConfirmDialog
        isOpen={confirmPublishOpen}
        title="Publish Article Now"
        description="Are you sure you want to publish this article immediately? It will become publicly visible on Vidyarthiwala with active SEO indexing."
        confirmLabel="Publish Live"
        variant="default"
        isLoading={isProcessingAction}
        onConfirm={handlePublishNow}
        onCancel={() => setConfirmPublishOpen(false)}
      />

      {/* Confirm Unpublish Dialog */}
      <ConfirmDialog
        isOpen={confirmUnpublishOpen}
        title="Unpublish Article"
        description="Are you sure you want to unpublish this article? It will be removed from the public website and returned to draft status."
        confirmLabel="Unpublish to Draft"
        variant="warning"
        isLoading={isProcessingAction}
        onConfirm={handleUnpublish}
        onCancel={() => setConfirmUnpublishOpen(false)}
      />

      {/* Confirm Archive Dialog */}
      <ConfirmDialog
        isOpen={confirmArchiveOpen}
        title="Archive Article"
        description="Are you sure you want to archive this article? It will no longer be visible in public listings or search."
        confirmLabel="Archive"
        variant="danger"
        isLoading={isProcessingAction}
        onConfirm={handleArchiveArticle}
        onCancel={() => setConfirmArchiveOpen(false)}
      />
    </div>
  );
}
