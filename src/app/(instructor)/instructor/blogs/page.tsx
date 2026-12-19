'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  fetchInstructorBlogs,
  submitInstructorBlogForReview,
  deleteInstructorBlog,
  InstructorBlogListResult,
} from '@/lib/api/instructor-blogs';
import { BlogPost } from '@/types/blog';
import { StatCard } from '@/components/dashboard/StatCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SubmitReviewModal } from '@/components/instructor/blog/submit-review-modal';
import {
  Newspaper,
  FileEdit,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  Send,
  AlertCircle,
  Loader2,
  BookOpen,
  Filter,
} from 'lucide-react';

export default function InstructorBlogsPage() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Metrics for overview stat cards
  const [stats, setStats] = useState({
    total: 0,
    drafts: 0,
    pending: 0,
    published: 0,
    rejected: 0,
  });

  // Action states
  const [selectedBlogForSubmit, setSelectedBlogForSubmit] = useState<BlogPost | null>(null);
  const [blogToDelete, setBlogToDelete] = useState<BlogPost | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load blogs
  const loadBlogs = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetchInstructorBlogs({
        page,
        limit,
        status: statusFilter,
        search: debouncedSearch,
      });

      setBlogs(res.blogs);
      setTotal(res.total);
      setTotalPages(res.totalPages);

      // Compute status counts if status filter is 'all'
      if (statusFilter === 'all' && !debouncedSearch) {
        const drafts = res.blogs.filter((b) => b.status === 'draft').length;
        const pending = res.blogs.filter((b) => b.status === 'pending_review').length;
        const published = res.blogs.filter((b) => b.status === 'published').length;
        const rejected = res.blogs.filter((b) => b.status === 'rejected').length;

        setStats({
          total: res.total,
          drafts,
          pending,
          published,
          rejected,
        });
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load your articles. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, [page, statusFilter, debouncedSearch]);

  // Handle submit review
  const handleConfirmSubmit = async (notes: string) => {
    if (!selectedBlogForSubmit) return;
    await submitInstructorBlogForReview(selectedBlogForSubmit.id, notes);
    setSelectedBlogForSubmit(null);
    loadBlogs();
  };

  // Handle delete draft
  const handleConfirmDelete = async () => {
    if (!blogToDelete) return;
    setIsDeleting(true);
    try {
      await deleteInstructorBlog(blogToDelete.id);
      setBlogToDelete(null);
      loadBlogs();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete article.');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Published
          </Badge>
        );
      case 'pending_review':
        return (
          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs font-semibold">
            <Clock className="w-3 h-3 mr-1" />
            Under Review
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive" className="text-xs font-semibold">
            <XCircle className="w-3 h-3 mr-1" />
            Needs Revision
          </Badge>
        );
      case 'draft':
      default:
        return (
          <Badge variant="outline" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            <FileEdit className="w-3 h-3 mr-1" />
            Draft
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Title and Create Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Blog Articles
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Draft technical tutorials, share architectural perspectives, and submit articles for Vidyarthiwala publication.
          </p>
        </div>
        <Link
          href="/instructor/blogs/new"
          className="inline-flex items-center justify-center font-medium rounded-lg h-9 px-4 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 mr-1" />
          Write New Article
        </Link>
      </div>

      {/* Metrics Overview Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
        <StatCard
          title="Total Articles"
          value={stats.total}
          icon={Newspaper}
          description="All authored articles"
        />
        <StatCard
          title="Drafts"
          value={stats.drafts}
          icon={FileEdit}
          description="In progress"
        />
        <StatCard
          title="Under Review"
          value={stats.pending}
          icon={Clock}
          description="Pending editor check"
        />
        <StatCard
          title="Published"
          value={stats.published}
          icon={CheckCircle2}
          description="Live on Vidyarthiwala"
        />
        <StatCard
          title="Needs Revision"
          value={stats.rejected}
          icon={XCircle}
          description="Feedback provided"
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by article title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus-ring"
          />
        </div>

        {/* Status Dropdown Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus-ring"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Drafts Only</option>
            <option value="pending_review">Under Review</option>
            <option value="published">Published</option>
            <option value="rejected">Needs Revision</option>
          </select>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Article Listing Table / Cards */}
      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
          <p className="text-xs text-slate-400 font-medium">Loading your articles...</p>
        </div>
      ) : blogs.length > 0 ? (
        <div className="space-y-3">
          {blogs.map((blog) => (
            <div
              key={blog.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors shadow-xs"
            >
              {/* Article Info */}
              <div className="flex items-start gap-3.5 min-w-0">
                {/* Cover Thumbnail */}
                <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700">
                  {blog.featured_image ? (
                    <Image
                      src={blog.featured_image}
                      alt={blog.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {blog.title}
                    </h3>
                    {getStatusBadge(blog.status)}
                  </div>

                  <div className="flex items-center gap-2.5 text-[11px] text-slate-400 flex-wrap">
                    {blog.category && (
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {blog.category.name}
                      </span>
                    )}
                    <span>•</span>
                    <span>{blog.reading_time_minutes} min read</span>
                    <span>•</span>
                    <span>Updated {new Date(blog.updated_at).toLocaleDateString()}</span>
                  </div>

                  {/* Rejection Alert */}
                  {blog.status === 'rejected' && blog.rejection_reason && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 line-clamp-1 italic pt-0.5">
                      Feedback: {blog.rejection_reason}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {/* Live Public Link */}
                {blog.status === 'published' && (
                  <Link
                    href={`/blog/${blog.slug}`}
                    target="_blank"
                    className="inline-flex items-center text-xs h-8 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-primary font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" />
                    View Live
                  </Link>
                )}

                {/* Edit Button */}
                <Link
                  href={`/instructor/blogs/${blog.id}/edit`}
                  className="inline-flex items-center justify-center font-medium rounded-lg h-8 px-3 text-xs gap-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                >
                  <FileEdit className="w-3.5 h-3.5 mr-1" />
                  {blog.status === 'pending_review' ? 'View Details' : 'Edit'}
                </Link>

                {/* Submit for Review Button (Draft or Rejected) */}
                {(blog.status === 'draft' || blog.status === 'rejected') && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSelectedBlogForSubmit(blog)}
                    className="text-xs h-8 bg-blue-600 text-white hover:bg-blue-700 font-medium"
                  >
                    <Send className="w-3.5 h-3.5 mr-1" />
                    Submit
                  </Button>
                )}

                {/* Delete Draft Button */}
                {blog.status === 'draft' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setBlogToDelete(blog)}
                    className="text-xs h-8 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pt-4 flex justify-center">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={total}
                pageSize={limit}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <Newspaper className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            {searchQuery || statusFilter !== 'all'
              ? 'No matching articles found'
              : 'You have not written any articles yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? 'Try modifying your search keywords or clear your active status filter.'
              : 'Share your industry expertise and architectural insights with the Vidyarthiwala community.'}
          </p>
          <div className="pt-2">
            <Link
              href="/instructor/blogs/new"
              className="inline-flex items-center justify-center font-medium rounded-lg h-9 px-4 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Write Your First Article
            </Link>
          </div>
        </div>
      )}

      {/* Submit for Review Modal */}
      {selectedBlogForSubmit && (
        <SubmitReviewModal
          isOpen={Boolean(selectedBlogForSubmit)}
          articleTitle={selectedBlogForSubmit.title}
          onClose={() => setSelectedBlogForSubmit(null)}
          onSubmit={handleConfirmSubmit}
        />
      )}

      {/* Delete Draft Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(blogToDelete)}
        title="Delete Draft Article"
        description={`Are you sure you want to delete the draft "${blogToDelete?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Draft"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setBlogToDelete(null)}
      />
    </div>
  );
}

