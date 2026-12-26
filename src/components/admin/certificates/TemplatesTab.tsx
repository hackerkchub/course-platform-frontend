'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  CopyPlus,
  Edit3,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Star,
} from 'lucide-react';
import { SearchFilterToolbar } from '@/components/dashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { CertificateLayoutEditor } from '@/components/admin/certificates/CertificateLayoutEditor';
import { DirectorSignatureCard } from '@/components/admin/certificates/DirectorSignatureCard';
import {
  archiveCertificateTemplate,
  createCertificateTemplate,
  createTemplateDraftVersion,
  extractSafeAdminError,
  fetchCertificateTemplateById,
  fetchCertificateTemplates,
  setDefaultCertificateTemplate,
  updateCertificateTemplateMetadata,
} from '@/lib/api/admin-certificates';
import { createStarterLayout } from '@/lib/certificates/layout-editor';
import { formatDateKolkata } from '@/lib/utils';
import type {
  CertificateOrientation,
  CertificateTemplateDetails,
  CertificateTemplateItem,
  CertificateTemplateVersionItem,
} from '@/types/admin-certificate';

export interface TemplatesTabProps {
  onMutated?: () => void;
}

export function TemplatesTab({ onMutated }: TemplatesTabProps) {
  const { toast } = useToast();

  const [templates, setTemplates] = useState<CertificateTemplateItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Create template dialog state
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newSlug, setNewSlug] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newOrientation, setNewOrientation] = useState<CertificateOrientation>('landscape');
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Selected template details & version history drawer/panel
  const [selectedDetails, setSelectedDetails] = useState<CertificateTemplateDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);

  // Visual editor state
  const [editingVersion, setEditingVersion] = useState<CertificateTemplateVersionItem | null>(null);

  // Confirmation dialogs
  const [archiveTarget, setArchiveTarget] = useState<CertificateTemplateItem | null>(null);
  const [isArchiving, setIsArchiving] = useState<boolean>(false);
  const [defaultTarget, setDefaultTarget] = useState<CertificateTemplateItem | null>(null);
  const [isSettingDefault, setIsSettingDefault] = useState<boolean>(false);
  const [isCloningVersion, setIsCloningVersion] = useState<boolean>(false);

  // Edit metadata modal
  const [metaTarget, setMetaTarget] = useState<CertificateTemplateItem | null>(null);
  const [metaName, setMetaName] = useState<string>('');
  const [metaDesc, setMetaDesc] = useState<string>('');
  const [isSavingMeta, setIsSavingMeta] = useState<boolean>(false);

  const loadTemplates = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await fetchCertificateTemplates({
        status: statusFilter,
        search: searchQuery,
        page: 1,
        limit: 50,
      });
      setTemplates(res.items || []);
    } catch (err) {
      setErrorMessage(extractSafeAdminError(err));
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const openTemplateDetails = useCallback(
    async (templateId: number) => {
      setIsLoadingDetails(true);
      try {
        const details = await fetchCertificateTemplateById(templateId);
        setSelectedDetails(details);
        return details;
      } catch (err) {
        toast({
          type: 'error',
          title: 'Failed to Load Template',
          message: extractSafeAdminError(err),
        });
        return null;
      } finally {
        setIsLoadingDetails(false);
      }
    },
    [toast]
  );

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || isCreating) return;
    setIsCreating(true);
    try {
      const res = await createCertificateTemplate({
        name: newName.trim(),
        ...(newSlug.trim() ? { slug: newSlug.trim().toLowerCase() } : {}),
        description: newDesc.trim() || null,
        initial_layout: createStarterLayout(newOrientation),
      });
      toast({
        type: 'success',
        title: 'Template Created',
        message: `${res.template.name} created with draft v1.`,
      });
      setIsCreateOpen(false);
      setNewName('');
      setNewSlug('');
      setNewDesc('');
      await loadTemplates();
      onMutated?.();
      const details = await openTemplateDetails(res.template.id);
      if (details) {
        const v1 = details.versions.find((v) => v.id === res.initial_version.id) || res.initial_version;
        setEditingVersion(v1);
      }
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Create Template',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateDraft = async (templateId: number, baseVersionId?: number) => {
    if (isCloningVersion) return;
    setIsCloningVersion(true);
    try {
      const newDraft = await createTemplateDraftVersion(templateId, {
        ...(baseVersionId ? { base_version_id: baseVersionId } : {}),
      });
      toast({
        type: 'success',
        title: 'Draft Version Created',
        message: `Created draft v${newDraft.version_number}.`,
      });
      const details = await openTemplateDetails(templateId);
      if (details) {
        setEditingVersion(newDraft);
      }
      await loadTemplates();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Create Draft',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsCloningVersion(false);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget || isArchiving) return;
    setIsArchiving(true);
    try {
      await archiveCertificateTemplate(archiveTarget.id);
      toast({
        type: 'success',
        title: 'Template Archived',
        message: `${archiveTarget.name} has been archived.`,
      });
      setArchiveTarget(null);
      if (selectedDetails?.id === archiveTarget.id) {
        setSelectedDetails(null);
        setEditingVersion(null);
      }
      await loadTemplates();
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Archive Blocked',
        message: extractSafeAdminError(err),
      });
      setArchiveTarget(null);
    } finally {
      setIsArchiving(false);
    }
  };

  const handleSetDefaultConfirm = async () => {
    if (!defaultTarget || isSettingDefault) return;
    setIsSettingDefault(true);
    try {
      await setDefaultCertificateTemplate(defaultTarget.id);
      toast({
        type: 'success',
        title: 'Default Template Updated',
        message: `${defaultTarget.name} is now the active default template for unmapped courses.`,
      });
      setDefaultTarget(null);
      await loadTemplates();
      if (selectedDetails?.id === defaultTarget.id) {
        await openTemplateDetails(defaultTarget.id);
      }
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Cannot Set Default',
        message: extractSafeAdminError(err),
      });
      setDefaultTarget(null);
    } finally {
      setIsSettingDefault(false);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metaTarget || !metaName.trim() || isSavingMeta) return;
    setIsSavingMeta(true);
    try {
      await updateCertificateTemplateMetadata(metaTarget.id, {
        name: metaName.trim(),
        description: metaDesc.trim() || null,
      });
      toast({
        type: 'success',
        title: 'Template Metadata Updated',
        message: `Updated ${metaName.trim()}.`,
      });
      setMetaTarget(null);
      await loadTemplates();
      if (selectedDetails?.id === metaTarget.id) {
        await openTemplateDetails(metaTarget.id);
      }
    } catch (err) {
      toast({
        type: 'error',
        title: 'Metadata Update Failed',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsSavingMeta(false);
    }
  };

  const filteredTemplates = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(term) ||
        t.slug.toLowerCase().includes(term)
    );
  }, [templates, searchQuery]);

  if (selectedDetails && editingVersion) {
    return (
      <CertificateLayoutEditor
        template={selectedDetails}
        version={editingVersion}
        onBack={() => setEditingVersion(null)}
        onVersionSaved={async (updatedVer) => {
          setEditingVersion(updatedVer);
          await openTemplateDetails(selectedDetails.id);
          await loadTemplates();
        }}
        onVersionCloned={async (newDraft) => {
          await openTemplateDetails(selectedDetails.id);
          setEditingVersion(newDraft);
          await loadTemplates();
        }}
        onVersionPublished={async () => {
          const fresh = await openTemplateDetails(selectedDetails.id);
          await loadTemplates();
          onMutated?.();
          if (fresh) {
            const matched = fresh.versions.find((v) => v.id === editingVersion.id);
            if (matched) setEditingVersion(matched);
          }
        }}
      />
    );
  }

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Certificate Templates &amp; Versions
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Create draft layouts, inspect PDFKit previews, manage version history, and publish immutable designs.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="primary"
          onClick={() => setIsCreateOpen(true)}
          className="gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Template</span>
        </Button>
      </div>

      <DirectorSignatureCard />

      {/* Version History & Template Detail Panel when inspected */}
      {selectedDetails && (
        <Card className="border-blue-200 dark:border-blue-900/70 bg-blue-50/20 dark:bg-slate-900">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {selectedDetails.name}
                  </h3>
                  <Badge
                    variant={
                      selectedDetails.status === 'active'
                        ? 'success'
                        : selectedDetails.status === 'draft'
                        ? 'warning'
                        : 'secondary'
                    }
                    className="capitalize"
                  >
                    {selectedDetails.status}
                  </Badge>
                  {selectedDetails.is_default && <Badge variant="primary">Active Default</Badge>}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Slug: <code className="font-mono">{selectedDetails.slug}</code>
                  {selectedDetails.description ? ` · ${selectedDetails.description}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedDetails.status !== 'archived' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    isLoading={isCloningVersion}
                    disabled={isCloningVersion}
                    onClick={() =>
                      handleCreateDraft(
                        selectedDetails.id,
                        selectedDetails.active_version_id || undefined
                      )
                    }
                    className="gap-1.5"
                  >
                    <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Draft Version</span>
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedDetails(null)}
                >
                  Close History
                </Button>
              </div>
            </div>

            {isLoadingDetails ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <ul className="space-y-2.5">
                {selectedDetails.versions.map((ver) => {
                  const isActiveVersion = selectedDetails.active_version_id === ver.id;
                  return (
                    <li
                      key={ver.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            Version v{ver.version_number}
                          </span>
                          <Badge
                            variant={
                              ver.publication_status === 'published'
                                ? 'success'
                                : ver.publication_status === 'draft'
                                ? 'warning'
                                : 'secondary'
                            }
                            className="capitalize"
                          >
                            {ver.publication_status}
                          </Badge>
                          {isActiveVersion && (
                            <Badge variant="primary">Active on Template</Badge>
                          )}
                          <Badge variant="outline" className="capitalize">
                            {ver.orientation}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Created {formatDateKolkata(ver.created_at)}
                          {ver.published_at ? ` · Published ${formatDateKolkata(ver.published_at)}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant={ver.publication_status === 'draft' ? 'primary' : 'outline'}
                          onClick={() => setEditingVersion(ver)}
                          className="gap-1.5"
                        >
                          {ver.publication_status === 'draft' ? (
                            <>
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Open Draft Editor</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Inspect / Preview</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <SearchFilterToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search templates by name or slug…"
        resultCount={filteredTemplates.length}
        totalCount={templates.length}
        onReset={() => {
          setSearchQuery('');
          setStatusFilter('all');
        }}
        filters={
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'active', 'draft', 'archived'] as const).map((st) => (
              <Button
                key={st}
                type="button"
                size="sm"
                variant={statusFilter === st ? 'primary' : 'outline'}
                onClick={() => setStatusFilter(st)}
                className="h-8 text-xs capitalize"
              >
                {st}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={loadTemplates}
              aria-label="Refresh templates list"
              className="h-8 w-8 p-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to Load Certificate Templates"
          description={errorMessage}
          onRetry={loadTemplates}
        />
      ) : filteredTemplates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Certificate Templates Found"
          description="Create your first dynamic PDFKit certificate template or adjust active filters."
          actionLabel="Create Template"
          onAction={() => setIsCreateOpen(true)}
        />
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTemplates.map((tpl) => (
            <li key={tpl.id} className="min-w-0">
              <Card className="h-full border-slate-200 dark:border-slate-800">
                <CardContent className="p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            tpl.status === 'active'
                              ? 'success'
                              : tpl.status === 'draft'
                              ? 'warning'
                              : 'secondary'
                          }
                          className="capitalize"
                        >
                          {tpl.status}
                        </Badge>
                        {tpl.is_default && (
                          <Badge variant="primary" className="gap-1">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            <span>Default</span>
                          </Badge>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 truncate max-w-[160px]">
                        {tpl.slug}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white break-words">
                        {tpl.name}
                      </h3>
                      {tpl.description && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {tpl.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                      <span>
                        Active Version:{' '}
                        <strong>
                          {tpl.active_version_number ? `v${tpl.active_version_number}` : 'Unpublished'}
                        </strong>
                      </span>
                      <span>Versions: {tpl.versions_count ?? '—'}</span>
                      <span>Mapped Courses: {tpl.mapped_courses_count ?? 0}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => openTemplateDetails(tpl.id)}
                      className="gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Versions &amp; Editor</span>
                    </Button>

                    {tpl.status !== 'archived' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setMetaTarget(tpl);
                          setMetaName(tpl.name);
                          setMetaDesc(tpl.description || '');
                        }}
                      >
                        Edit Info
                      </Button>
                    )}

                    {tpl.status === 'active' && !tpl.is_default && tpl.active_version_id && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setDefaultTarget(tpl)}
                        className="gap-1"
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Set Default</span>
                      </Button>
                    )}

                    {tpl.status !== 'archived' && !tpl.is_default && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setArchiveTarget(tpl)}
                        className="gap-1 text-red-600 hover:text-red-700 ml-auto"
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {/* Create Template Dialog */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={() => {
          if (!isCreating) setIsCreateOpen(false);
        }}
        title="Create Certificate Template"
        description="Starts in draft status with an initial editable v1 layout compatible with pdfkit-qr-v1."
      >
        <form onSubmit={handleCreateTemplate} className="space-y-3.5 text-xs">
          <Input
            label="Template Name"
            required
            minLength={2}
            maxLength={150}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Honours Executive Gold"
          />
          <Input
            label="Slug (optional)"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            placeholder="honours-executive-gold"
          />
          <div>
            <label htmlFor="new-tpl-orientation" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Initial Orientation
            </label>
            <select
              id="new-tpl-orientation"
              value={newOrientation}
              onChange={(e) => setNewOrientation(e.target.value as CertificateOrientation)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="landscape">A4 Landscape (842 × 595 pt)</option>
              <option value="portrait">A4 Portrait (595 × 842 pt)</option>
            </select>
          </div>
          <div>
            <label htmlFor="new-tpl-desc" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Description (optional)
            </label>
            <textarea
              id="new-tpl-desc"
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isCreating}
              onClick={() => setIsCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" isLoading={isCreating} disabled={isCreating}>
              Create &amp; Open Editor
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* Edit Metadata Dialog */}
      <Dialog
        isOpen={Boolean(metaTarget)}
        onClose={() => {
          if (!isSavingMeta) setMetaTarget(null);
        }}
        title="Edit Template Details"
      >
        <form onSubmit={handleSaveMetadata} className="space-y-3.5 text-xs">
          <Input
            label="Template Name"
            required
            minLength={2}
            maxLength={150}
            value={metaName}
            onChange={(e) => setMetaName(e.target.value)}
          />
          <div>
            <label htmlFor="edit-tpl-desc" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              id="edit-tpl-desc"
              rows={3}
              value={metaDesc}
              onChange={(e) => setMetaDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSavingMeta}
              onClick={() => setMetaTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" isLoading={isSavingMeta} disabled={isSavingMeta}>
              Save Metadata
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* Archive & Default Confirmations */}
      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => {
          if (!isArchiving) setArchiveTarget(null);
        }}
        onConfirm={handleArchiveConfirm}
        isLoading={isArchiving}
        variant="danger"
        title={`Archive "${archiveTarget?.name || ''}"?`}
        description="Archived templates cannot be assigned to new courses or issue new certificates. Historical snapshots remain intact."
        confirmLabel="Archive Template"
      />

      <ConfirmDialog
        isOpen={Boolean(defaultTarget)}
        onClose={() => {
          if (!isSettingDefault) setDefaultTarget(null);
        }}
        onConfirm={handleSetDefaultConfirm}
        isLoading={isSettingDefault}
        variant="warning"
        title={`Set "${defaultTarget?.name || ''}" as Active Default?`}
        description="Courses without an explicit active template mapping will use this template's published version. Existing course mappings retain priority."
        confirmLabel="Set Active Default"
      />
    </div>
  );
}

export default TemplatesTab;
