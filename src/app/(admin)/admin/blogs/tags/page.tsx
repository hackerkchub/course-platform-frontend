'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  fetchAdminTags,
  createAdminTag,
  updateAdminTag,
  deleteAdminTag,
} from '@/lib/api/admin-blogs';
import { BlogTag, CreateTagPayload } from '@/types/blog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Pagination } from '@/components/ui/pagination';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Search,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Newspaper,
  FolderTree,
} from 'lucide-react';

export default function AdminBlogTagsPage() {
  const [tags, setTags] = useState<(BlogTag & { blog_count?: number; created_at?: string })[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<BlogTag | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<(BlogTag & { blog_count?: number }) | null>(null);
  const [deleteBlockedMessage, setDeleteBlockedMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const loadTags = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchAdminTags({
        page,
        limit,
        search: debouncedSearch || undefined,
      });
      setTags(data.tags);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load tags');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
  }, [page, debouncedSearch]);

  const handleOpenCreate = () => {
    setEditingTag(null);
    setName('');
    setSlug('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: BlogTag) => {
    setEditingTag(t);
    setName(t.name);
    setSlug(t.slug);
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingTag) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-')
      );
    }
  };

  const handleSaveTag = async () => {
    if (!name.trim()) {
      alert('Tag name is required.');
      return;
    }

    try {
      setIsSaving(true);
      const payload: CreateTagPayload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
      };

      if (editingTag) {
        await updateAdminTag(editingTag.id, payload);
        showToast(`Tag "${name}" updated successfully.`);
      } else {
        await createAdminTag(payload);
        showToast(`Tag "${name}" created successfully.`);
      }

      setIsModalOpen(false);
      loadTags();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save tag');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (t: BlogTag & { blog_count?: number }) => {
    const articleCount = t.blog_count || 0;
    if (articleCount > 0) {
      setDeleteBlockedMessage(
        `Cannot delete tag "${t.name}": ${articleCount} article(s) are currently associated with it. Please remove this tag from those articles before deleting.`
      );
      return;
    }
    setDeleteTarget(t);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteAdminTag(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Tag deleted successfully.');
      loadTags();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete tag');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header & Subnav */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/blogs"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Tag className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Blog Tags Administration
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage article keywords, inspect tag usage counts, and maintain search taxonomy consistency.
          </p>
        </div>

        {/* Subnav & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/blogs"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-300"
          >
            <Newspaper className="w-3.5 h-3.5" />
            Articles Hub
          </Link>
          <Link
            href="/admin/blogs/categories"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-300"
          >
            <FolderTree className="w-3.5 h-3.5" />
            Categories
          </Link>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreate}
            className="bg-primary text-primary-foreground text-xs h-9 font-semibold gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Tag
          </Button>
        </div>
      </div>

      {/* Success Toast */}
      {successToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center gap-2 animate-fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-medium">{successToast}</span>
        </div>
      )}

      {/* Search Input Bar */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tags by name or slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary/20 text-slate-900 dark:text-white"
          />
        </div>
        <span className="text-xs text-slate-500 font-medium">
          Total: {total} tags
        </span>
      </div>

      {/* Tags Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-slate-500">Loading tags index...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 mx-auto" />
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">{error}</p>
        </div>
      ) : tags.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <Tag className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">No tags found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {debouncedSearch ? 'No tags match your search query.' : 'Click "Create Tag" to add your first tag.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 min-w-[180px]">Tag Name</th>
                  <th className="py-3 px-4 min-w-[180px]">Slug</th>
                  <th className="py-3 px-4 min-w-[120px] text-center">Associated Articles</th>
                  <th className="py-3 px-4 min-w-[140px]">Created Date</th>
                  <th className="py-3 px-4 text-right min-w-[100px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {tags.map((t) => {
                  const articleCount = t.blog_count || 0;
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Name */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span className="text-slate-400">#</span>
                          {t.name}
                        </span>
                      </td>

                      {/* Slug */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                        {t.slug}
                      </td>

                      {/* Associated Articles Count */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                          {articleCount} articles
                        </span>
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-4 text-slate-500 text-xs">
                        {t.created_at ? new Date(t.created_at).toLocaleDateString() : 'N/A'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(t)}
                            title="Edit Tag"
                            className="p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(t)}
                            title="Delete Tag"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Showing {tags.length} of {total} tags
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

      {/* Add / Edit Tag Dialog */}
      <Dialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTag ? 'Edit Tag' : 'Create New Tag'}
        description="Define tag keyword and URL slug for cross-article filtering."
      >
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Tag Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Microservices"
              className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              URL Slug *
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. microservices"
              className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <DialogFooter className="mt-6 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsModalOpen(false)}
            className="text-xs h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSaveTag}
            isLoading={isSaving}
            disabled={!name.trim()}
            className="bg-primary text-primary-foreground text-xs h-9 font-semibold"
          >
            {editingTag ? 'Save Changes' : 'Create Tag'}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Associated Articles Blocking Dialog */}
      <Dialog
        isOpen={Boolean(deleteBlockedMessage)}
        onClose={() => setDeleteBlockedMessage(null)}
        title="Tag Deletion Blocked"
        description="Relationship integrity preservation"
      >
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2 mt-2">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              {deleteBlockedMessage}
            </p>
          </div>
        </div>
        <DialogFooter className="mt-4 flex items-center justify-end">
          <Button
            type="button"
            size="sm"
            onClick={() => setDeleteBlockedMessage(null)}
            className="bg-primary text-primary-foreground text-xs h-9"
          >
            Understood
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Tag"
        description={`Are you sure you want to delete tag "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Tag"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
