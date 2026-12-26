'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DashboardHeading, DashboardSection, SearchFilterToolbar } from '@/components/dashboard';
import { Badge } from '@/components/ui/badge';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { CertificateDetailModal } from '@/components/student/CertificateDetailModal';
import {
  CertificateDownloadError,
  claimStudentCertificate,
  downloadStudentCertificatePdf,
  fetchStudentCertificateDetail,
  fetchStudentCertificates,
  fetchStudentEligibleCertificates,
} from '@/lib/api/certificates';
import {
  getCertificateStatusMeta,
  getVerifyPathForCertificate,
  mapCertificateErrorToUserMessage,
} from '@/lib/certificates/verification';
import { formatDateKolkata } from '@/lib/utils';
import type {
  StudentCertificateItem,
  StudentEligibleCourseItem,
} from '@/types/student';

type StatusFilter = 'all' | 'active' | 'reissued' | 'revoked';

export function StudentCertificatesClient() {
  const { toast } = useToast();

  const [certificates, setCertificates] = useState<StudentCertificateItem[]>([]);
  const [eligibleCourses, setEligibleCourses] = useState<StudentEligibleCourseItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [errorStatusCode, setErrorStatusCode] = useState<number | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [selectedCertificate, setSelectedCertificate] = useState<StudentCertificateItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  const [downloadingIds, setDownloadingIds] = useState<Record<number, boolean>>({});
  const [claimingCourseIds, setClaimingCourseIds] = useState<Record<number, boolean>>({});

  const loadCertificatesData = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    setErrorStatusCode(undefined);
    setErrorMessage('');

    try {
      const [certRes, eligibleRes] = await Promise.allSettled([
        fetchStudentCertificates({ page: currentPage, limit: 12 }),
        fetchStudentEligibleCertificates(),
      ]);

      if (certRes.status === 'rejected') {
        const reason = certRes.reason;
        const status = axios.isAxiosError(reason) ? reason.response?.status : undefined;
        setIsError(true);
        setErrorStatusCode(status);
        setErrorMessage(mapCertificateErrorToUserMessage(status, 'list'));
        setCertificates([]);
      } else {
        setCertificates(certRes.value.items || []);
        setTotalPages(certRes.value.totalPages || 1);
        setTotalCount(certRes.value.total || 0);
      }

      if (eligibleRes.status === 'fulfilled') {
        setEligibleCourses(eligibleRes.value.eligible_courses || []);
      } else {
        setEligibleCourses([]);
      }
    } catch {
      setIsError(true);
      setErrorMessage(mapCertificateErrorToUserMessage(undefined, 'list'));
    } finally {
      setIsLoading(false);
    }
  }, [currentPage]);

  useEffect(() => {
    loadCertificatesData();
  }, [loadCertificatesData]);

  const filteredCertificates = useMemo(() => {
    return certificates.filter(item => {
      const meta = getCertificateStatusMeta(item);
      if (statusFilter !== 'all' && meta.state !== statusFilter) {
        return false;
      }

      const term = searchQuery.trim().toLowerCase();
      if (!term) return true;

      return (
        item.course_name_snapshot?.toLowerCase().includes(term) ||
        item.certificate_number?.toLowerCase().includes(term) ||
        item.organization_snapshot?.toLowerCase().includes(term)
      );
    });
  }, [certificates, searchQuery, statusFilter]);

  const handleOpenDetail = useCallback(
    async (cert: StudentCertificateItem) => {
      setSelectedCertificate(cert);
      setIsDetailOpen(true);
      setIsLoadingDetail(true);

      try {
        const fresh = await fetchStudentCertificateDetail(cert.id);
        setSelectedCertificate(fresh);
      } catch (err) {
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status === 401 || status === 403) {
          toast({
            type: 'error',
            title: 'Access Notice',
            message: mapCertificateErrorToUserMessage(status, 'detail'),
          });
        }
      } finally {
        setIsLoadingDetail(false);
      }
    },
    [toast]
  );

  const handleDownloadPdf = useCallback(
    async (cert: StudentCertificateItem) => {
      if (cert.status === 'revoked' || downloadingIds[cert.id]) {
        return;
      }

      setDownloadingIds(prev => ({ ...prev, [cert.id]: true }));
      try {
        const { filename } = await downloadStudentCertificatePdf(
          cert.id,
          cert.certificate_number
        );
        toast({
          type: 'success',
          title: 'Certificate Downloaded',
          message: `Saved ${filename}`,
        });
      } catch (err) {
        const message =
          err instanceof CertificateDownloadError
            ? err.message
            : mapCertificateErrorToUserMessage(undefined, 'download');
        toast({
          type: 'error',
          title: 'Download Failed',
          message,
        });
      } finally {
        setDownloadingIds(prev => {
          const next = { ...prev };
          delete next[cert.id];
          return next;
        });
      }
    },
    [downloadingIds, toast]
  );

  const handleClaimCertificate = useCallback(
    async (course: StudentEligibleCourseItem) => {
      if (claimingCourseIds[course.course_id]) return;

      setClaimingCourseIds(prev => ({ ...prev, [course.course_id]: true }));
      try {
        await claimStudentCertificate(course.course_id);
        toast({
          type: 'success',
          title: 'Certificate Issued',
          message: `Your certificate for ${course.course_name} is ready.`,
        });
        await loadCertificatesData();
      } catch (err) {
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        toast({
          type: 'error',
          title: 'Could Not Claim Certificate',
          message: mapCertificateErrorToUserMessage(status, 'claim'),
        });
      } finally {
        setClaimingCourseIds(prev => {
          const next = { ...prev };
          delete next[course.course_id];
          return next;
        });
      }
    },
    [claimingCourseIds, loadCertificatesData, toast]
  );

  return (
    <div className="space-y-6 min-w-0">
      <Breadcrumbs
        items={[
          { label: 'Student Portal', href: '/student/dashboard' },
          { label: 'Certificates' },
        ]}
        showHome
        homeHref="/"
      />

      <DashboardHeading
        eyebrow="Verified Credentials"
        title="My Certificates"
        description="View earned course certificates, download official signed PDFs, or open public verification links."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadCertificatesData}
            disabled={isLoading}
            className="h-9 gap-1.5"
            aria-label="Refresh certificates"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        }
      />

      {!isLoading && !isError && eligibleCourses.length > 0 && (
        <DashboardSection
          title="Ready to Claim"
          description="You have met all course completion and assessment requirements for the following programs."
          variant="card"
        >
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {eligibleCourses.map(course => {
              const isClaiming = Boolean(claimingCourseIds[course.course_id]);
              return (
                <li
                  key={course.course_id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20 min-w-0"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{course.certificate_type || 'Certificate Ready'}</span>
                    </div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white break-words">
                      {course.course_name}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    isLoading={isClaiming}
                    disabled={isClaiming}
                    onClick={() => handleClaimCertificate(course)}
                    className="shrink-0 w-full sm:w-auto"
                  >
                    {isClaiming ? 'Issuing…' : 'Claim Certificate'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </DashboardSection>
      )}

      <DashboardSection
        title="Issued Certificates"
        description="Official records linked to your completed cohorts and verified assessments."
        variant="card"
      >
        <div className="space-y-4">
          <SearchFilterToolbar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by course or certificate number…"
            resultCount={filteredCertificates.length}
            totalCount={totalCount}
            onReset={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
            filters={
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter certificates by status">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'active', label: 'Active' },
                    { key: 'reissued', label: 'Reissued' },
                    { key: 'revoked', label: 'Revoked' },
                  ] as const
                ).map(item => (
                  <Button
                    key={item.key}
                    type="button"
                    size="sm"
                    variant={statusFilter === item.key ? 'primary' : 'outline'}
                    className="h-8 text-xs"
                    onClick={() => setStatusFilter(item.key)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            }
          />

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Loading certificates">
              {[1, 2, 3, 4].map(slot => (
                <div
                  key={slot}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <div className="pt-2 flex gap-2">
                    <Skeleton className="h-9 w-28 rounded-lg" />
                    <Skeleton className="h-9 w-28 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title={
                errorStatusCode === 401
                  ? 'Session Expired'
                  : 'Unable to Load Certificates'
              }
              description={errorMessage}
              onRetry={errorStatusCode === 401 ? undefined : loadCertificatesData}
            >
              {errorStatusCode === 401 && (
                <Link href="/login?returnUrl=%2Fstudent%2Fcertificates">
                  <Button size="sm" variant="primary">
                    Sign In Again
                  </Button>
                </Link>
              )}
            </ErrorState>
          ) : filteredCertificates.length === 0 ? (
            <EmptyState
              icon={Award}
              title={
                searchQuery || statusFilter !== 'all'
                  ? 'No Matching Certificates'
                  : 'No Certificates Earned Yet'
              }
              description={
                searchQuery || statusFilter !== 'all'
                  ? 'No certificates match your active search or status filter.'
                  : 'Complete your enrolled lessons and required assessments to unlock verified PDF certificates.'
              }
              actionLabel={
                searchQuery || statusFilter !== 'all' ? 'Reset Filters' : undefined
              }
              onAction={
                searchQuery || statusFilter !== 'all'
                  ? () => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }
                  : undefined
              }
            >
              {!searchQuery && statusFilter === 'all' && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link href="/student/courses">
                    <Button size="sm" variant="primary" className="gap-1.5">
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                      <span>Continue My Courses</span>
                    </Button>
                  </Link>
                  <Link href="/student/dashboard">
                    <Button size="sm" variant="outline">
                      Back to Dashboard
                    </Button>
                  </Link>
                </div>
              )}
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCertificates.map(cert => {
                const statusMeta = getCertificateStatusMeta(cert);
                const verifyPath = getVerifyPathForCertificate(cert);
                const isDownloading = Boolean(downloadingIds[cert.id]);
                const certTitle = cert.certificate_type?.trim() || 'Certificate of Completion';

                return (
                  <li key={cert.id} className="min-w-0">
                    <Card className="h-full border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:shadow-md transition-shadow">
                      <CardContent className="p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
                        <div className="space-y-3 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant={statusMeta.badgeVariant}>
                              {statusMeta.label}
                            </Badge>
                            <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 break-all">
                              {cert.certificate_number}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#1B366D] dark:text-blue-400 flex items-center gap-1.5">
                              <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{certTitle}</span>
                            </p>
                            <h2 className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-white break-words">
                              {cert.course_name_snapshot}
                            </h2>
                          </div>

                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                              <dt className="sr-only">Issued on</dt>
                              <dd className="truncate">Issued {formatDateKolkata(cert.issued_at)}</dd>
                            </div>
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                              <dt className="sr-only">Organization</dt>
                              <dd className="truncate">{cert.organization_snapshot}</dd>
                            </div>
                          </dl>

                          {statusMeta.isRevoked && (
                            <p className="text-xs text-red-700 dark:text-red-300 flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Revoked certificate — download disabled</span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDetail(cert)}
                            className="gap-1.5 flex-1 sm:flex-initial"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Details</span>
                          </Button>

                          {statusMeta.canDownload && (
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              isLoading={isDownloading}
                              disabled={isDownloading}
                              onClick={() => handleDownloadPdf(cert)}
                              className="gap-1.5 flex-1 sm:flex-initial"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isDownloading ? 'Downloading…' : 'Download PDF'}</span>
                            </Button>
                          )}

                          <Link
                            href={verifyPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 focus-ring ml-auto"
                            aria-label={`Verify certificate ${cert.certificate_number} publicly`}
                          >
                            <span>Verify</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}

          {!isLoading && !isError && totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </div>
      </DashboardSection>

      <CertificateDetailModal
        certificate={selectedCertificate}
        isOpen={isDetailOpen}
        isLoadingDetail={isLoadingDetail}
        isDownloading={
          selectedCertificate ? Boolean(downloadingIds[selectedCertificate.id]) : false
        }
        onClose={() => setIsDetailOpen(false)}
        onDownload={handleDownloadPdf}
      />
    </div>
  );
}

export default StudentCertificatesClient;
