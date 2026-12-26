'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Link2,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { SearchFilterToolbar } from '@/components/dashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminCoursesApi } from '@/lib/api/admin-courses';
import {
  deleteCourseCertificateMapping,
  extractSafeAdminError,
  fetchCertificateTemplateById,
  fetchCertificateTemplates,
  fetchCourseCertificateMappings,
  updateCourseCertificateMappingStatus,
  upsertCourseCertificateMapping,
} from '@/lib/api/admin-certificates';
import type { AdminCourseItem } from '@/types/admin-course';
import type {
  CertificateTemplateItem,
  CertificateTemplateVersionItem,
  CourseCertificateMappingItem,
  CourseIssuancePolicy,
  CourseMappingStatus,
} from '@/types/admin-certificate';

export interface CourseMappingsTabProps {
  onMutated?: () => void;
}

export function CourseMappingsTab({ onMutated }: CourseMappingsTabProps) {
  const { toast } = useToast();

  const [mappings, setMappings] = useState<CourseCertificateMappingItem[]>([]);
  const [templates, setTemplates] = useState<CertificateTemplateItem[]>([]);
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Upsert Modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedVersionId, setSelectedVersionId] = useState<string>(''); // '' = always latest active published version
  const [issuancePolicy, setIssuancePolicy] = useState<CourseIssuancePolicy>('auto');
  const [mappingStatus, setMappingStatus] = useState<CourseMappingStatus>('active');
  const [templateVersions, setTemplateVersions] = useState<CertificateTemplateVersionItem[]>([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [removeTarget, setRemoveTarget] = useState<CourseCertificateMappingItem | null>(null);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [mapRes, tplRes, courseRes] = await Promise.all([
        fetchCourseCertificateMappings({
          mapping_status: statusFilter,
          page: 1,
          limit: 100,
        }),
        fetchCertificateTemplates({ page: 1, limit: 100 }),
        adminCoursesApi.getCourses({ page: 1, limit: 100 }),
      ]);
      setMappings(mapRes.items || []);
      setTemplates(tplRes.items || []);
      setCourses(courseRes.courses || []);
    } catch (err) {
      setErrorMessage(extractSafeAdminError(err));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Fetch versions belonging strictly to selectedTemplateId (prevents cross-template mismatch)
  useEffect(() => {
    const tid = Number(selectedTemplateId);
    if (!tid || !isModalOpen) {
      setTemplateVersions([]);
      return;
    }

    let cancelled = false;
    setIsLoadingVersions(true);
    fetchCertificateTemplateById(tid)
      .then((details) => {
        if (cancelled) return;
        const eligibleVersions = (details.versions || []).filter(
          (v) => v.publication_status !== 'draft'
        );
        setTemplateVersions(eligibleVersions);
        if (
          selectedVersionId &&
          !eligibleVersions.some((v) => String(v.id) === selectedVersionId)
        ) {
          setSelectedVersionId('');
        }
      })
      .catch(() => {
        if (!cancelled) setTemplateVersions([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingVersions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTemplateId, isModalOpen, selectedVersionId]);

  const activeDefaultTemplate = useMemo(
    () => templates.find((t) => t.is_default && t.status === 'active') || null,
    [templates]
  );

  const eligibleTemplates = useMemo(
    () =>
      templates.filter(
        (t) => t.status === 'active' && Boolean(t.active_version_id)
      ),
    [templates]
  );

  const filteredMappings = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return mappings;
    return mappings.filter(
      (m) =>
        (m.course_name || '').toLowerCase().includes(term) ||
        (m.template_name || '').toLowerCase().includes(term)
    );
  }, [mappings, searchQuery]);

  const openUpsertModal = (existing?: CourseCertificateMappingItem) => {
    if (existing) {
      setSelectedCourseId(String(existing.course_id));
      setSelectedTemplateId(String(existing.template_id));
      setSelectedVersionId(
        existing.active_template_version_id ? String(existing.active_template_version_id) : ''
      );
      setIssuancePolicy(existing.issuance_policy);
      setMappingStatus(existing.mapping_status);
    } else {
      setSelectedCourseId(courses[0] ? String(courses[0].id) : '');
      setSelectedTemplateId(eligibleTemplates[0] ? String(eligibleTemplates[0].id) : '');
      setSelectedVersionId('');
      setIssuancePolicy('auto');
      setMappingStatus('active');
    }
    setIsModalOpen(true);
  };

  const handleSaveMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    const courseId = Number(selectedCourseId);
    const templateId = Number(selectedTemplateId);
    if (!courseId || !templateId || isSaving) return;

    setIsSaving(true);
    try {
      await upsertCourseCertificateMapping(courseId, {
        template_id: templateId,
        active_template_version_id: selectedVersionId ? Number(selectedVersionId) : null,
        issuance_policy: issuancePolicy,
        mapping_status: mappingStatus,
      });
      toast({
        type: 'success',
        title: 'Course Mapping Saved',
        message: 'Certificate template resolution updated for this course.',
      });
      setIsModalOpen(false);
      await loadData();
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Invalid Mapping',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (item: CourseCertificateMappingItem) => {
    const nextStatus: CourseMappingStatus =
      item.mapping_status === 'active' ? 'inactive' : 'active';
    try {
      await updateCourseCertificateMappingStatus(item.course_id, nextStatus);
      toast({
        type: 'success',
        title: nextStatus === 'active' ? 'Mapping Activated' : 'Mapping Paused',
        message:
          nextStatus === 'active'
            ? `${item.course_name || 'Course'} mapping is now active.`
            : `${item.course_name || 'Course'} mapping paused — issuance is blocked until reactivated or removed.`,
      });
      await loadData();
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Update Status',
        message: extractSafeAdminError(err),
      });
    }
  };

  const handleRemoveConfirm = async () => {
    if (!removeTarget || isRemoving) return;
    setIsRemoving(true);
    try {
      await deleteCourseCertificateMapping(removeTarget.course_id);
      toast({
        type: 'success',
        title: 'Mapping Removed',
        message: `${removeTarget.course_name || 'Course'} now uses the platform active default template.`,
      });
      setRemoveTarget(null);
      await loadData();
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Remove Mapping',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Course-to-Template Mappings
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Configure explicit templates, pinned versions, and automatic vs. manual issuance policies per course.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="primary"
          disabled={eligibleTemplates.length === 0}
          onClick={() => openUpsertModal()}
          className="gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Assign Course Template</span>
        </Button>
      </div>

      {/* Explicit Resolution Policy Callout */}
      <div
        role="note"
        className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 space-y-1.5"
      >
        <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
          <Info className="w-4 h-4 text-[#1B366D] dark:text-blue-400 shrink-0" aria-hidden="true" />
          <span>Template Resolution &amp; Fallback Rules</span>
        </div>
        <p>
          • An <strong>explicit course mapping</strong> always takes precedence over the default template.
        </p>
        <p>
          • The <strong>active default template</strong> (
          {activeDefaultTemplate ? (
            <strong>
              {activeDefaultTemplate.name} v{activeDefaultTemplate.active_version_number}
            </strong>
          ) : (
            <span className="text-red-600 dark:text-red-400 font-semibold">None configured</span>
          )}
          ) is used <strong>only</strong> when no explicit course mapping exists.
        </p>
        <p>
          • Inactive mappings, archived templates, or unpublished draft versions block certificate issuance rather than falling back silently.
        </p>
      </div>

      <SearchFilterToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search mappings by course or template name…"
        resultCount={filteredMappings.length}
        totalCount={mappings.length}
        onReset={() => {
          setSearchQuery('');
          setStatusFilter('all');
        }}
        filters={
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'active', 'inactive'] as const).map((st) => (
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
              aria-label="Refresh course mappings"
              onClick={loadData}
              className="h-8 w-8 p-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to Load Course Mappings"
          description={errorMessage}
          onRetry={loadData}
        />
      ) : filteredMappings.length === 0 ? (
        <EmptyState
          icon={Link2}
          title="No Explicit Course Mappings"
          description={
            activeDefaultTemplate
              ? `Unmapped courses currently use "${activeDefaultTemplate.name}". Assign a course mapping to customize its template or policy.`
              : 'Assign a template mapping or publish and set an active default template first.'
          }
          actionLabel={eligibleTemplates.length > 0 ? 'Assign Mapping' : undefined}
          onAction={eligibleTemplates.length > 0 ? () => openUpsertModal() : undefined}
        />
      ) : (
        <ul className="space-y-3">
          {filteredMappings.map((m) => {
            const hasWarning =
              m.mapping_status !== 'active' ||
              m.template_status !== 'active' ||
              !m.resolved_version_number ||
              m.resolved_version_status === 'draft';

            return (
              <li key={m.course_id} className="min-w-0">
                <Card
                  className={`border-slate-200 dark:border-slate-800 ${
                    hasWarning ? 'border-amber-300 dark:border-amber-800' : ''
                  }`}
                >
                  <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white break-words">
                          {m.course_name || `Course #${m.course_id}`}
                        </h3>
                        <Badge
                          variant={m.mapping_status === 'active' ? 'success' : 'secondary'}
                          className="capitalize"
                        >
                          {m.mapping_status}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          Policy: {m.issuance_policy}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span>
                          Template: <strong>{m.template_name}</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Resolved Version:{' '}
                          {m.resolved_version_number ? `v${m.resolved_version_number}` : 'Unpublished'}{' '}
                          {m.active_template_version_id ? '(Pinned)' : '(Tracks Active)'}
                        </span>
                      </div>

                      {hasWarning ? (
                        <p className="text-xs font-medium text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {m.mapping_status !== 'active'
                              ? 'Mapping paused: certificate issuance is blocked until activated or removed.'
                              : m.template_status !== 'active'
                              ? `Mapped template is "${m.template_status}": issuance blocked.`
                              : 'No valid published version attached: issuance blocked.'}
                          </span>
                        </p>
                      ) : (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Ready for certificate issuance</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openUpsertModal(m)}
                      >
                        Edit Mapping
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleStatus(m)}
                        className="gap-1"
                      >
                        {m.mapping_status === 'active' ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Activate</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setRemoveTarget(m)}
                        className="gap-1 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Revert to Default</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {/* Create / Edit Course Mapping Dialog */}
      <Dialog
        isOpen={isModalOpen}
        onClose={() => {
          if (!isSaving) setIsModalOpen(false);
        }}
        title="Assign Course Certificate Mapping"
        description="Only active published templates and versions belonging to the selected template can be assigned."
      >
        <form onSubmit={handleSaveMapping} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="map-course" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Course
            </label>
            <select
              id="map-course"
              required
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Select a course…</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="map-template" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Active Published Template
            </label>
            <select
              id="map-template"
              required
              value={selectedTemplateId}
              onChange={(e) => {
                setSelectedTemplateId(e.target.value);
                setSelectedVersionId('');
              }}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Select an active template…</option>
              {eligibleTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (Active v{t.active_version_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="map-version" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Version Resolution Mode
            </label>
            <select
              id="map-version"
              disabled={isLoadingVersions || !selectedTemplateId}
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 disabled:opacity-60"
            >
              <option value="">Always use template&apos;s active published version</option>
              {templateVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  Pin to v{v.version_number} ({v.publication_status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="map-policy" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Issuance Policy
              </label>
              <select
                id="map-policy"
                value={issuancePolicy}
                onChange={(e) => setIssuancePolicy(e.target.value as CourseIssuancePolicy)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="auto">Auto on Completion</option>
                <option value="manual">Manual Approval</option>
              </select>
            </div>

            <div>
              <label htmlFor="map-status" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Mapping Status
              </label>
              <select
                id="map-status"
                value={mappingStatus}
                onChange={(e) => setMappingStatus(e.target.value as CourseMappingStatus)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive (Paused)</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSaving}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" isLoading={isSaving} disabled={isSaving}>
              Save Mapping
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => {
          if (!isRemoving) setRemoveTarget(null);
        }}
        onConfirm={handleRemoveConfirm}
        isLoading={isRemoving}
        variant="warning"
        title={`Remove Explicit Mapping for "${removeTarget?.course_name || ''}"?`}
        description="Once removed, this course will revert to the platform's active default certificate template."
        confirmLabel="Revert to Default"
      />
    </div>
  );
}

export default CourseMappingsTab;
