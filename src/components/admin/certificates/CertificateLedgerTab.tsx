'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Eye,
  FileCheck2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { SearchFilterToolbar } from '@/components/dashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { AdminCertificateDetailModal } from '@/components/admin/certificates/AdminCertificateDetailModal';
import { adminCoursesApi } from '@/lib/api/admin-courses';
import {
  extractSafeAdminError,
  fetchAdminCertificatesLedger,
  fetchCertificateTemplateById,
  fetchCertificateTemplates,
  reissueCertificateAdmin,
  revokeCertificateAdmin,
} from '@/lib/api/admin-certificates';
import {
  CertificateDownloadError,
  downloadStudentCertificatePdf,
} from '@/lib/api/certificates';
import { formatDateKolkata } from '@/lib/utils';
import type { AdminCourseItem } from '@/types/admin-course';
import type {
  AdminCertificateItem,
  CertificateTemplateItem,
  CertificateTemplateVersionItem,
} from '@/types/admin-certificate';

export interface CertificateLedgerTabProps {
  isReadOnly?: boolean;
  refreshTrigger?: number;
  onRequestCreate?: () => void;
  onMutated?: () => void;
}

function formatIssuanceModeLabel(mode?: AdminCertificateItem['issuance_mode']): string {
  if (mode === 'auto') return 'Automatic';
  if (mode === 'manual') return 'Manual';
  if (mode === 'reissue') return 'Reissued';
  if (mode === 'admin') return 'Admin';
  return mode || 'Automatic';
}

export function CertificateLedgerTab({
  isReadOnly = false,
  refreshTrigger = 0,
  onRequestCreate,
  onMutated,
}: CertificateLedgerTabProps) {
  const { toast } = useToast();

  const [items, setItems] = useState<AdminCertificateItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Filter options
  const [templates, setTemplates] = useState<CertificateTemplateItem[]>([]);
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);

  // Active filter values
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [certNumberFilter, setCertNumberFilter] = useState<string>('');
  const [courseFilter, setCourseFilter] = useState<string>('');
  const [templateFilter, setTemplateFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [issuanceModeFilter, setIssuanceModeFilter] = useState<string>('all');
  const [issuedFrom, setIssuedFrom] = useState<string>('');
  const [issuedTo, setIssuedTo] = useState<string>('');

  // Detail & Download state
  const [detailTarget, setDetailTarget] = useState<AdminCertificateItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [downloadingIds, setDownloadingIds] = useState<Record<number, boolean>>({});

  // Reissue Modal State
  const [reissueTarget, setReissueTarget] = useState<AdminCertificateItem | null>(null);
  const [reissueReason, setReissueReason] = useState<string>('');
  const [reissueVersionId, setReissueVersionId] = useState<string>('');
  const [reissueRefreshSnapshots, setReissueRefreshSnapshots] = useState<boolean>(true);
  const [reissueVersions, setReissueVersions] = useState<CertificateTemplateVersionItem[]>([]);
  const [isReissuing, setIsReissuing] = useState<boolean>(false);

  // Revoke Modal State
  const [revokeTarget, setRevokeTarget] = useState<AdminCertificateItem | null>(null);
  const [revokeReason, setRevokeReason] = useState<string>('');
  const [isRevoking, setIsRevoking] = useState<boolean>(false);

  // Load filter metadata cleanly only when admin permissions allow
  useEffect(() => {
    if (isReadOnly) return;
    Promise.allSettled([
      fetchCertificateTemplates({ page: 1, limit: 100 }),
      adminCoursesApi.getCourses({ page: 1, limit: 100 }),
    ]).then(([tplRes, courseRes]) => {
      if (tplRes.status === 'fulfilled') setTemplates(tplRes.value.items || []);
      if (courseRes.status === 'fulfilled') setCourses(courseRes.value.courses || []);
    });
  }, [isReadOnly]);

  const loadLedger = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await fetchAdminCertificatesLedger({
        page,
        limit: 15,
        search: searchQuery,
        certificate_number: certNumberFilter,
        course_id: courseFilter ? Number(courseFilter) : undefined,
        template_id: templateFilter ? Number(templateFilter) : undefined,
        status: statusFilter,
        issuance_mode: issuanceModeFilter,
        issued_from: issuedFrom || undefined,
        issued_to: issuedTo || undefined,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setErrorMessage(extractSafeAdminError(err));
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    searchQuery,
    certNumberFilter,
    courseFilter,
    templateFilter,
    statusFilter,
    issuanceModeFilter,
    issuedFrom,
    issuedTo,
  ]);

  useEffect(() => {
    loadLedger();
  }, [loadLedger, refreshTrigger]);

  // Load published template versions when opening reissue modal
  useEffect(() => {
    const tid = reissueTarget?.template_id;
    if (!reissueTarget || !tid || isReadOnly) {
      setReissueVersions([]);
      return;
    }

    fetchCertificateTemplateById(tid)
      .then((details) => {
        setReissueVersions(
          (details.versions || []).filter((v) => v.publication_status !== 'draft')
        );
      })
      .catch(() => setReissueVersions([]));
  }, [reissueTarget, isReadOnly]);

  const handleDownloadPdf = async (cert: AdminCertificateItem) => {
    if (cert.status === 'revoked' || downloadingIds[cert.id]) return;
    setDownloadingIds((prev) => ({ ...prev, [cert.id]: true }));
    try {
      const { filename } = await downloadStudentCertificatePdf(cert.id, cert.certificate_number);
      toast({
        type: 'success',
        title: 'Certificate PDF Ready',
        message: `Downloaded ${filename}`,
      });
    } catch (err) {
      toast({
        type: 'error',
        title: 'Download Failed',
        message:
          err instanceof CertificateDownloadError
            ? err.message
            : extractSafeAdminError(err),
      });
    } finally {
      setDownloadingIds((prev) => {
        const next = { ...prev };
        delete next[cert.id];
        return next;
      });
    }
  };

  const handleConfirmReissue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reissueTarget || isReissuing || isReadOnly) return;
    const trimmedReason = reissueReason.trim();
    if (trimmedReason.length < 5) {
      toast({
        type: 'error',
        title: 'Reason Required',
        message: 'Please provide a reissue reason of at least 5 characters.',
      });
      return;
    }

    setIsReissuing(true);
    try {
      const updated = await reissueCertificateAdmin(reissueTarget.id, {
        reason: trimmedReason,
        ...(reissueVersionId
          ? {
              template_id: reissueTarget.template_id || undefined,
              template_version_id: Number(reissueVersionId),
            }
          : {}),
        refresh_snapshots: reissueRefreshSnapshots,
      });
      toast({
        type: 'success',
        title: 'Certificate Reissued',
        message: `${updated.certificate_number} token rotated and replacement PDF stored.`,
      });
      setReissueTarget(null);
      setReissueReason('');
      setReissueVersionId('');
      await loadLedger();
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Reissue Failed',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsReissuing(false);
    }
  };

  const handleConfirmRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTarget || isRevoking || isReadOnly) return;
    const trimmedReason = revokeReason.trim();
    if (trimmedReason.length < 3) {
      toast({
        type: 'error',
        title: 'Reason Required',
        message: 'Revocation reason must be at least 3 characters.',
      });
      return;
    }

    setIsRevoking(true);
    try {
      await revokeCertificateAdmin(revokeTarget.id, trimmedReason);
      toast({
        type: 'success',
        title: 'Certificate Revoked',
        message: `${revokeTarget.certificate_number} is now revoked on public verification.`,
      });
      setRevokeTarget(null);
      setRevokeReason('');
      await loadLedger();
      onMutated?.();
    } catch (err) {
      toast({
        type: 'error',
        title: 'Revocation Failed',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsRevoking(false);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCertNumberFilter('');
    setCourseFilter('');
    setTemplateFilter('');
    setStatusFilter('all');
    setIssuanceModeFilter('all');
    setIssuedFrom('');
    setIssuedTo('');
    setPage(1);
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isReadOnly ? 'Assigned Course Certificates' : 'Certificate Issuance Ledger'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isReadOnly
              ? 'Read-only access to issued certificates within your assigned courses.'
              : 'Search issued records, inspect version snapshots and audits, reissue certificates, or revoke invalid credentials.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isReadOnly && onRequestCreate && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={onRequestCreate}
              className="h-9 gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+ Create Certificate</span>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={loadLedger}
            disabled={isLoading}
            className="h-9 gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <SearchFilterToolbar
          searchValue={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search student, course, or certificate number…"
          resultCount={items.length}
          totalCount={total}
          onReset={resetFilters}
          filters={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'all', label: 'All Status' },
                    { key: 'active', label: 'Active' },
                    { key: 'revoked', label: 'Revoked' },
                  ] as const
                ).map((s) => (
                  <Button
                    key={s.key}
                    type="button"
                    size="sm"
                    variant={statusFilter === s.key ? 'primary' : 'outline'}
                    onClick={() => {
                      setStatusFilter(s.key);
                      setPage(1);
                    }}
                    className="h-8 text-xs"
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-2">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'auto', label: 'Automatic' },
                    { key: 'manual', label: 'Manual' },
                  ] as const
                ).map((m) => (
                  <Button
                    key={m.key}
                    type="button"
                    size="sm"
                    variant={issuanceModeFilter === m.key ? 'primary' : 'outline'}
                    onClick={() => {
                      setIssuanceModeFilter(m.key);
                      setPage(1);
                    }}
                    className="h-8 text-xs"
                  >
                    {m.label}
                  </Button>
                ))}
              </div>
            </div>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            label="Exact Cert #"
            placeholder="VW-2026-..."
            value={certNumberFilter}
            onChange={(e) => {
              setCertNumberFilter(e.target.value);
              setPage(1);
            }}
          />

          <div>
            <label htmlFor="ledger-mode" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Issuance Mode
            </label>
            <select
              id="ledger-mode"
              value={issuanceModeFilter}
              onChange={(e) => {
                setIssuanceModeFilter(e.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="all">All</option>
              <option value="auto">Automatic</option>
              <option value="manual">Manual</option>
              <option value="admin">Admin</option>
              <option value="reissue">Reissued (Token Superseded)</option>
            </select>
          </div>

          {!isReadOnly && (
            <>
              <div>
                <label htmlFor="ledger-course" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Course
                </label>
                <select
                  id="ledger-course"
                  value={courseFilter}
                  onChange={(e) => {
                    setCourseFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">All Courses</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.course_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ledger-template" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Template
                </label>
                <select
                  id="ledger-template"
                  value={templateFilter}
                  onChange={(e) => {
                    setTemplateFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">All Templates</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Input
              label="From"
              type="date"
              value={issuedFrom}
              onChange={(e) => {
                setIssuedFrom(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="To"
              type="date"
              value={issuedTo}
              onChange={(e) => {
                setIssuedTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to Load Certificate Ledger"
          description={errorMessage}
          onRetry={loadLedger}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No Certificate Records Found"
          description="Try broadening your search, date range, or status filters."
          actionLabel="Clear Filters"
          onAction={resetFilters}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((cert) => {
            const isRevoked = cert.status === 'revoked';
            const isDownloading = Boolean(downloadingIds[cert.id]);
            return (
              <li key={cert.id} className="min-w-0">
                <Card className="border-slate-200 dark:border-slate-800">
                  <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={isRevoked ? 'destructive' : 'success'} className="capitalize">
                          {cert.status}
                        </Badge>
                        {cert.issuance_mode && (
                          <Badge variant={cert.issuance_mode === 'manual' ? 'primary' : 'outline'}>
                            {formatIssuanceModeLabel(cert.issuance_mode)}
                          </Badge>
                        )}
                        {Number(cert.reissue_count || 0) > 0 && (
                          <Badge variant="primary">Reissued ×{cert.reissue_count}</Badge>
                        )}
                        <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 break-all">
                          {cert.certificate_number}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white break-words">
                        {cert.student_name_snapshot} — {cert.course_name_snapshot}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>Issued {formatDateKolkata(cert.issued_at)}</span>
                        {cert.issued_by_name && (
                          <span>Issued by: {cert.issued_by_name}</span>
                        )}
                        {cert.template_name && (
                          <span>
                            Template: {cert.template_name}
                            {cert.template_version_number ? ` v${cert.template_version_number}` : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setDetailTarget(cert);
                          setIsDetailOpen(true);
                        }}
                        className="gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Details</span>
                      </Button>

                      {!isRevoked && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          isLoading={isDownloading}
                          disabled={isDownloading}
                          onClick={() => handleDownloadPdf(cert)}
                          className="gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PDF</span>
                        </Button>
                      )}

                      {!isReadOnly && !isRevoked && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              setReissueTarget(cert);
                              setReissueReason('');
                              setReissueVersionId('');
                            }}
                            className="gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reissue</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setRevokeTarget(cert);
                              setRevokeReason('');
                            }}
                            className="gap-1"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Revoke</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && !errorMessage && totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <AdminCertificateDetailModal
        certificate={detailTarget}
        isOpen={isDetailOpen}
        isReadOnly={isReadOnly}
        isDownloading={detailTarget ? Boolean(downloadingIds[detailTarget.id]) : false}
        onClose={() => setIsDetailOpen(false)}
        onDownload={handleDownloadPdf}
        onRequestReissue={(c) => {
          setReissueTarget(c);
          setReissueReason('');
          setReissueVersionId('');
        }}
        onRequestRevoke={(c) => {
          setRevokeTarget(c);
          setRevokeReason('');
        }}
      />

      {/* Reissue Dialog */}
      <Dialog
        isOpen={Boolean(reissueTarget)}
        onClose={() => {
          if (!isReissuing) setReissueTarget(null);
        }}
        title={`Reissue Certificate ${reissueTarget?.certificate_number || ''}`}
        description="Reissue keeps the same certificate number and historical PDF file, rotates the QR verification token, marks prior verification links as superseded, and logs an immutable history entry."
      >
        <form onSubmit={handleConfirmReissue} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="reissue-reason" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Mandatory Reissue Reason (min 5 characters)
            </label>
            <textarea
              id="reissue-reason"
              required
              minLength={5}
              rows={3}
              value={reissueReason}
              onChange={(e) => setReissueReason(e.target.value)}
              placeholder="e.g. Updated student name spelling / refreshed certificate layout v2"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {reissueVersions.length > 0 && (
            <div>
              <label htmlFor="reissue-ver" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Target Template Version (Optional)
              </label>
              <select
                id="reissue-ver"
                value={reissueVersionId}
                onChange={(e) => setReissueVersionId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">Use course&apos;s current active template version</option>
                {reissueVersions.map((v) => (
                  <option key={v.id} value={v.id}>
                    Version v{v.version_number} ({v.publication_status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={reissueRefreshSnapshots}
              onChange={(e) => setReissueRefreshSnapshots(e.target.checked)}
            />
            <span>Refresh student, course, and signatory snapshot names from latest profile</span>
          </label>

          <DialogFooter>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isReissuing}
              onClick={() => setReissueTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="primary"
              isLoading={isReissuing}
              disabled={isReissuing}
            >
              {isReissuing ? 'Reissuing…' : 'Confirm Reissue'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => {
          if (!isRevoking) setRevokeTarget(null);
        }}
        title={`Revoke Certificate ${revokeTarget?.certificate_number || ''}`}
        description="Revocation immediately sets public verification status to revoked and blocks PDF downloads while preserving all historical audit records."
      >
        <form onSubmit={handleConfirmRevoke} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="revoke-reason" className="block font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Mandatory Revocation Reason
            </label>
            <textarea
              id="revoke-reason"
              required
              minLength={3}
              rows={3}
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="Document internal audit finding (not shown publicly)…"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isRevoking}
              onClick={() => setRevokeTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="destructive"
              isLoading={isRevoking}
              disabled={isRevoking}
            >
              {isRevoking ? 'Revoking…' : 'Confirm Revocation'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}

export default CertificateLedgerTab;
