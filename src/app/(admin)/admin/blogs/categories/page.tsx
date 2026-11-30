'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  fetchAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from '@/lib/api/admin-blogs';
import { BlogCategory, CreateCategoryPayload } from '@/types/blog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Newspaper,
  Tag,
} from 'lucide-react';

export default function AdminBlogCategoriesPage() {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BlogCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<BlogCategory | null>(null);
  const [deleteBlockedMessage, setDeleteBlockedMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const loadCategories = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchAdminCategories();
      setCategories(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setDescription('');
    setDisplayOrder(categories.length + 1);
    setIsActive(true);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (cat: BlogCategory) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setDisplayOrder((cat as any).display_order || 0);
    setIsActive((cat as any).is_active ?? true);
    setIsModalOpen(true);
  };

  // Auto-slugify on title input if new
  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-')
      );
    }
  };

  // Save Category
  const handleSaveCategory = async () => {
    if (!name.trim()) {
      alert('Category name is required.');
      return;
    }

    try {
      setIsSaving(true);
      const payload: CreateCategoryPayload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || undefined,
        display_order: displayOrder,
        is_active: isActive,
      };

      if (editingCategory) {
        await updateAdminCategory(editingCategory.id, payload);
        showToast(`Category "${name}" updated successfully.`);
      } else {
        await createAdminCategory(payload);
        showToast(`Category "${name}" created successfully.`);
      }

      setIsModalOpen(false);
      loadCategories();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save category');
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle active status
  const handleToggleActive = async (cat: BlogCategory) => {
    try {
      const currentActive = (cat as any).is_active ?? true;
      await updateAdminCategory(cat.id, { is_active: !currentActive });
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, is_active: !currentActive } : c))
      );
      showToast(`Category "${cat.name}" ${!currentActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update category status');
    }
  };

  // Delete Click: Check Associated Articles Safety
  const handleDeleteClick = (cat: BlogCategory) => {
    const articleCount = (cat as any).blog_count || 0;
    if (articleCount > 0) {
      setDeleteBlockedMessage(
        `Cannot delete "${cat.name}": ${articleCount} article(s) are currently associated with it. Please reassign or deactivate the category instead to prevent data loss.`
      );
      return;
    }
    setDeleteTarget(cat);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteAdminCategory(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Category deleted successfully.');
      loadCategories();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete category');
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
            <FolderTree className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Blog Categories Management
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize publications into primary subject taxonomies with display hierarchy and active toggles.
          </p>
        </div>

        {/* Subnav & Action */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/blogs"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-300"
          >
            <Newspaper className="w-3.5 h-3.5" />
            Articles Hub
          </Link>
          <Link
            href="/admin/blogs/tags"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-300"
          >
            <Tag className="w-3.5 h-3.5" />
            Tags
          </Link>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreate}
            className="bg-primary text-primary-foreground text-xs h-9 font-semibold gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Category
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

      {/* Categories Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-slate-500">Loading categories taxonomy...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 mx-auto" />
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">{error}</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <FolderTree className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">No categories configured</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Click &quot;Add Category&quot; to create your first article taxonomy.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-16 text-center">Order</th>
                  <th className="py-3 px-4 min-w-[200px]">Category Name & Slug</th>
                  <th className="py-3 px-4 min-w-[260px]">Description</th>
                  <th className="py-3 px-4 min-w-[120px] text-center">Articles Count</th>
                  <th className="py-3 px-4 min-w-[120px] text-center">Status</th>
                  <th className="py-3 px-4 text-right min-w-[120px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {categories.map((cat) => {
                  const active = (cat as any).is_active ?? true;
                  const articleCount = (cat as any).blog_count || 0;
                  return (
                    <tr
                      key={cat.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Display Order */}
                      <td className="py-3.5 px-4 text-center font-mono font-semibold text-slate-500">
                        {(cat as any).display_order ?? 0}
                      </td>

                      {/* Name & Slug */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {cat.name}
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                          /{cat.slug}
                        </p>
                      </td>

                      {/* Description */}
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 text-xs">
                        {cat.description || (
                          <span className="text-slate-400 italic">No description provided</span>
                        )}
                      </td>

                      {/* Articles Count */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                          {articleCount} articles
                        </span>
                      </td>

                      {/* Active Toggle Switch */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(cat)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                              : 'bg-slate-100 text-slate-500 border-slate-300 dark:bg-slate-800 dark:border-slate-700'
                          }`}
                        >
                          {active ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              Active
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 text-slate-400" />
                              Inactive
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(cat)}
                            title="Edit Category"
                            className="p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(cat)}
                            title="Delete Category"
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
        </div>
      )}

      {/* Add / Edit Category Dialog */}
      <Dialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create New Category'}
        description="Configure taxonomy parameters for organizing public and instructor articles."
      >
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Category Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Distributed Systems"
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
              placeholder="e.g. distributed-systems"
              className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of topics covered under this taxonomy..."
              className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="cat-active"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
              />
              <label htmlFor="cat-active" className="text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                Active on Website
              </label>
            </div>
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
            onClick={handleSaveCategory}
            isLoading={isSaving}
            disabled={!name.trim()}
            className="bg-primary text-primary-foreground text-xs h-9 font-semibold"
          >
            {editingCategory ? 'Save Changes' : 'Create Category'}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Associated Articles Blocking Dialog */}
      <Dialog
        isOpen={Boolean(deleteBlockedMessage)}
        onClose={() => setDeleteBlockedMessage(null)}
        title="Category Deletion Blocked"
        description="Protection against accidental data loss"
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
        title="Delete Category"
        description={`Are you sure you want to delete category "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Category"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
