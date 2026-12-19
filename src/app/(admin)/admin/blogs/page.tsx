'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  fetchAdminBlogs,
  fetchAdminBlogAuthors,
  updateAdminBlog,
  publishAdminBlog,
  unpublishAdminBlog,
  deleteAdminBlog,
  fetchAdminCategories,
} from '@/lib/api/admin-blogs';
import { BlogPost, BlogCategory } from '@/types/blog';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
  Newspaper,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  ExternalLink,
  Trash2,
  AlertCircle,
  Loader2,
  FolderTree,
  Tag,
  Star,
  Eye,
  Send,
  Calendar,
  Archive,
  Filter,
  User,
  RotateCcw,
  PlusCircle,
} from 'lucide-react';

export default function AdminBlogsDashboardPage() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [authorFilter, setAuthorFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [authors, setAuthors] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Overview metrics
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    published: 0,
    drafts: 0,
    rejected: 0,
    scheduled: 0,
  });

  // Action modals
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingFeaturedId, setTogglingFeaturedId] = useState<number | null>(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load categories & complete list of distinct authors across all articles
  useEffect(() => {
    async function initFilterOptions() {
      try {
        const [catsResult, authorsResult] = await Promise.allSettled([
          fetchAdminCategories(),
          fetchAdminBlogAuthors(),
        ]);

        if (catsResult.status === 'fulfilled') {
          setCategories(catsResult.value);
        } else {
          console.error('Failed to load filter options (categories):', catsResult.reason);
        }

        if (authorsResult.status === 'fulfilled') {
          setAuthors(authorsResult.value.map((a) => ({ id: a.id, name: a.name })));
        } else {
          console.error('Failed to load filter options (authors):', authorsResult.reason);
        }
      } catch (err) {
        console.error('Failed to load filter options:', err);
      }
    }
    initFilterOptions();
  }, []);

  // Load articles
  const loadBlogs = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const params: any = {
        page,
        limit,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (categoryFilter !== 'all') params.category_id = Number(categoryFilter);
      if (authorFilter !== 'all') params.author_id = Number(authorFilter);
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
      if (debouncedSearch) params.search = debouncedSearch;

      const [data, allData] = await Promise.all([
        fetchAdminBlogs(params),
        fetchAdminBlogs({ limit: 100 }), // Metrics overview
      ]);

      setBlogs(data.blogs);
      setTotal(data.total);
      setTotalPages(data.totalPages);

      // Compute status counts
      const allBlogs = allData.blogs;
      setStats({
        total: allData.total,
        pending: allBlogs.filter((b) => b.status === 'pending_review').length,
        published: allBlogs.filter((b) => b.status === 'published').length,
        drafts: allBlogs.filter((b) => b.status === 'draft').length,
        rejected: allBlogs.filter((b) => b.status === 'rejected').length,
        scheduled: allBlogs.filter((b) => b.status === 'scheduled').length,
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load articles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, [page, statusFilter, categoryFilter, authorFilter, fromDate, toDate, debouncedSearch]);

  const handleResetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setAuthorFilter('all');
    setFromDate('');
    setToDate('');
    setSearchQuery('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    authorFilter !== 'all' ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    Boolean(debouncedSearch);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  // Toggle Featured Status
  const handleToggleFeatured = async (blog: BlogPost) => {
    try {
      setTogglingFeaturedId(blog.id);
      const newFeatured = !blog.is_featured;
      await updateAdminBlog(blog.id, { is_featured: newFeatured });
      setBlogs((prev) =>
        prev.map((b) => (b.id === blog.id ? { ...b, is_featured: newFeatured } : b))
      );
      showToast(`Article "${blog.title.substring(0, 30)}..." ${newFeatured ? 'marked as Featured' : 'unmarked from Featured'}`);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update featured status');
    } finally {
      setTogglingFeaturedId(null);
    }
  };

  // Quick Publish
  const handleQuickPublish = async (blog: BlogPost) => {
    try {
      await publishAdminBlog(blog.id);
      showToast(`Article "${blog.title.substring(0, 30)}..." published successfully`);
      loadBlogs();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to publish article');
    }
  };

  // Quick Unpublish
  const handleQuickUnpublish = async (blog: BlogPost) => {
    try {
      await unpublishAdminBlog(blog.id);
      showToast(`Article "${blog.title.substring(0, 30)}..." unpublished back to draft`);
      loadBlogs();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to unpublish article');
    }
  };

  // Delete Article
  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      setIsDeleting(true);
      await deleteAdminBlog(deleteId);
      setDeleteId(null);
      showToast('Article deleted successfully');
      loadBlogs();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete article');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Published
          </Badge>
        );
      case 'pending_review':
        return (
          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs">
            <Clock className="w-3 h-3 mr-1" />
            Pending Review
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 text-xs">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      case 'scheduled':
        return (
          <Badge className="bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30 text-xs">
            <Calendar className="w-3 h-3 mr-1" />
            Scheduled
          </Badge>
        );
      case 'archived':
        return (
          <Badge className="bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30 text-xs">
            <Archive className="w-3 h-3 mr-1" />
            Archived
          </Badge>
        );
      default:
        return (
          <Badge className="bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30 text-xs">
            Draft
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Navigation Subnav */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Newspaper className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Blog & Editorial Command Hub
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review instructor submissions, moderate editorial workflows, manage taxonomies, and curate publications.
          </p>
        </div>

        {/* Submodule Navigation Links */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/blogs/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Create New Blog
          </Link>
          <Link
            href="/admin/blogs"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground shadow-sm"
          >
            <Newspaper className="w-3.5 h-3.5" />
            Articles Hub
          </Link>
          <Link
            href="/admin/blogs/categories"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            <FolderTree className="w-3.5 h-3.5" />
            Categories
          </Link>
          <Link
            href="/admin/blogs/tags"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            <Tag className="w-3.5 h-3.5" />
            Tags
          </Link>
          <Link
            href="/blog"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Public Blog
          </Link>
        </div>
      </div>

      {/* Toast Notification */}
      {successToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-medium">{successToast}</span>
        </div>
      )}

      {/* KPI Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <StatCard
          title="Total Articles"
          value={stats.total}
          description="All submissions"
          icon={Newspaper}
        />
        <StatCard
          title="Pending Review"
          value={stats.pending}
          description="Awaiting moderation"
          icon={Clock}
        />
        <StatCard
          title="Published"
          value={stats.published}
          description="Live on Vidyarthiwala"
          icon={CheckCircle2}
        />
        <StatCard
          title="Drafts"
          value={stats.drafts}
          description="Work in progress"
          icon={FolderTree}
        />
        <StatCard
          title="Needs Revision"
          value={stats.rejected}
          description="Feedback sent"
          icon={XCircle}
        />
        <StatCard
          title="Scheduled"
          value={stats.scheduled}
          description="Future publishing"
          icon={Calendar}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, slug, or author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary/20 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs sm:text-sm py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending_review">Pending Review</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="rejected">Rejected / Needs Revision</option>
              <option value="scheduled">Scheduled</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Author Filter */}
          <div className="flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={authorFilter}
              onChange={(e) => {
                setAuthorFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs sm:text-sm py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Authors</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Filters */}
          <div className="flex items-center gap-1.5 text-xs bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none text-xs"
              title="From Date"
              aria-label="From Date"
            />
            <span className="text-slate-400">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none text-xs"
              title="To Date"
              aria-label="To Date"
            />
          </div>

          {/* Reset Filters Button */}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="text-xs h-9 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Main Articles Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-slate-500">Loading articles queue...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 mx-auto" />
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">{error}</p>
        </div>
      ) : blogs.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <Newspaper className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">No articles found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {debouncedSearch || statusFilter !== 'all' || categoryFilter !== 'all'
              ? 'Try adjusting your search terms or filters.'
              : 'No articles have been created yet.'}
          </p>
          <div className="pt-2">
            <Link
              href="/admin/blogs/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Create New Blog
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-12 text-center">Featured</th>
                  <th className="py-3 px-4 min-w-[260px]">Article Details</th>
                  <th className="py-3 px-4 min-w-[130px]">Status</th>
                  <th className="py-3 px-4 min-w-[140px]">Author</th>
                  <th className="py-3 px-4 min-w-[120px]">Category</th>
                  <th className="py-3 px-4 min-w-[120px]">Last Updated</th>
                  <th className="py-3 px-4 text-right min-w-[160px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {blogs.map((blog) => (
                  <tr
                    key={blog.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors group"
                  >
                    {/* Featured Toggle Star */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(blog)}
                        disabled={togglingFeaturedId === blog.id}
                        title={blog.is_featured ? 'Click to unfeature' : 'Click to feature on homepage'}
                        className={`p-1 rounded-md transition-colors ${
                          blog.is_featured
                            ? 'text-amber-500 hover:text-amber-600 bg-amber-500/10'
                            : 'text-slate-300 dark:text-slate-700 hover:text-amber-400'
                        }`}
                      >
                        {togglingFeaturedId === blog.id ? (
                          <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                        ) : (
                          <Star className={`w-4 h-4 ${blog.is_featured ? 'fill-amber-500' : ''}`} />
                        )}
                      </button>
                    </td>

                    {/* Article Details */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start gap-3">
                        <div className="relative w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800">
                          {blog.featured_image ? (
                            <Image
                              src={blog.featured_image}
                              alt={blog.title}
                              fill
                              className="object-cover"
                              sizes="48px"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Newspaper className="w-5 h-5 opacity-40" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/admin/blogs/${blog.id}`}
                            className="font-semibold text-slate-900 dark:text-white hover:text-primary transition-colors line-clamp-1 text-sm"
                          >
                            {blog.title}
                          </Link>
                          <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                            /{blog.slug}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                            <span>{blog.reading_time_minutes} min read</span>
                            <span>•</span>
                            <span>{blog.view_count} views</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(blog.status)}
                    </td>

                    {/* Author */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {blog.author?.avatar ? (
                          <Image
                            src={blog.author.avatar}
                            alt={blog.author.name}
                            width={24}
                            height={24}
                            className="rounded-full shrink-0"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                            {blog.author?.name?.charAt(0) || 'A'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-200 truncate text-xs">
                            {blog.author?.name || 'Administrator'}
                          </p>
                          <span className="inline-block text-[10px] uppercase font-semibold text-slate-400">
                            {blog.author?.type || 'Instructor'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md font-medium">
                        {blog.category?.name || 'Uncategorized'}
                      </span>
                    </td>

                    {/* Last Updated */}
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      <time>
                        {new Date(blog.updated_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </time>
                      {blog.published_at && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                          Pub: {new Date(blog.published_at).toLocaleDateString()}
                        </p>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Review / Inspect Detail */}
                        <Link
                          href={`/admin/blogs/${blog.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Review
                        </Link>

                        {/* Quick Publish / Unpublish */}
                        {blog.status === 'published' ? (
                          <button
                            type="button"
                            onClick={() => handleQuickUnpublish(blog)}
                            title="Unpublish back to draft"
                            className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-lg transition-colors"
                          >
                            <Clock className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleQuickPublish(blog)}
                            title="Publish immediately"
                            className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Live Public Link */}
                        {blog.status === 'published' && (
                          <Link
                            href={`/blog/${blog.slug}`}
                            target="_blank"
                            title="Open public page"
                            className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}

                        {/* Delete Draft/Article */}
                        <button
                          type="button"
                          onClick={() => setDeleteId(blog.id)}
                          title="Delete article"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Showing {blogs.length} of {total} articles
              </span>
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        title="Delete Article"
        description="Are you sure you want to delete this article? It will be removed from all editorial listings and public views."
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete Article'}
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
