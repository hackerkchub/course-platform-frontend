'use client';

import React, { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import {
  Award,
  Building2,
  Calendar,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BRAND_CONFIG } from '@/config/brand';
import {
  getCertificateStatusMeta,
  getVerifyPathForCertificate,
} from '@/lib/certificates/verification';
import { formatDateKolkata } from '@/lib/utils';
import type { StudentCertificateItem } from '@/types/student';

export interface CertificateDetailModalProps {
  certificate: StudentCertificateItem | null;
  isOpen: boolean;
  isLoadingDetail?: boolean;
  isDownloading?: boolean;
  onClose: () => void;
  onDownload: (cert: StudentCertificateItem) => void;
}

export function CertificateDetailModal({
  certificate,
  isOpen,
  isLoadingDetail = false,
  isDownloading = false,
  onClose,
  onDownload,
}: CertificateDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerDownOutsideRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    }
  }, [isOpen]);

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  if (!certificate) {
    return (
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="hidden open:hidden"
      />
    );
  }

  const statusMeta = getCertificateStatusMeta(certificate);
  const verifyHref = getVerifyPathForCertificate(certificate);
  const titleText = certificate.certificate_type?.trim() || 'Certificate of Completion';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={e => {
        if (dialogRef.current) {
          pointerDownOutsideRef.current = isPointerOutsideDialog(e, dialogRef.current);
        }
      }}
      onPointerUp={e => {
        if (
          pointerDownOutsideRef.current &&
          dialogRef.current &&
          isPointerOutsideDialog(e, dialogRef.current)
        ) {
          onClose();
        }
        pointerDownOutsideRef.current = false;
      }}
      className="m-auto w-[min(100%-1.5rem,38rem)] max-h-[90dvh] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 open:flex open:flex-col overflow-hidden"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 dark:border-slate-800">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
            <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 break-all">
              {certificate.certificate_number}
            </span>
          </div>
          <h1
            id={titleId}
            className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white break-words"
          >
            {certificate.course_name_snapshot}
          </h1>
          <p id={descriptionId} className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {titleText}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close certificate details"
          className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 focus-ring"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
        {isLoadingDetail && (
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>Refreshing latest certificate record…</span>
          </div>
        )}

        {statusMeta.isRevoked && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs sm:text-sm text-red-900 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-200"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Certificate Revoked</p>
              <p className="mt-0.5 opacity-90">
                This credential is no longer valid{certificate.revoked_at ? ` (revoked on ${formatDateKolkata(certificate.revoked_at)})` : ''} and PDF download is disabled.
              </p>
            </div>
          </div>
        )}

        {!statusMeta.isRevoked && statusMeta.isReissued && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs sm:text-sm text-blue-950 dark:border-blue-900/70 dark:bg-blue-950/30 dark:text-blue-100"
          >
            <Award className="w-5 h-5 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Reissued Certificate Record</p>
              <p className="mt-0.5 opacity-90">
                This credential has been reissued
                {certificate.reissue_count ? ` (${certificate.reissue_count} revision${certificate.reissue_count > 1 ? 's' : ''})` : ''}
                {certificate.last_reissued_at ? ` on ${formatDateKolkata(certificate.last_reissued_at)}` : ''}. Any earlier QR links have been superseded.
              </p>
            </div>
          </div>
        )}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Recipient Name</span>
            </dt>
            <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
              {certificate.student_name_snapshot}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Issuing Organization</span>
            </dt>
            <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
              {certificate.organization_snapshot || BRAND_CONFIG.name}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Issue Date</span>
            </dt>
            <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
              {formatDateKolkata(certificate.issued_at)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Completion Date</span>
            </dt>
            <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
              {formatDateKolkata(certificate.course_completed_at)}
            </dd>
          </div>

          {certificate.instructor_name_snapshot && (
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Instructor / Signatory
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
                {certificate.instructor_name_snapshot}
              </dd>
            </div>
          )}

          {(certificate.template_name || certificate.template_version_number) && (
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Certificate Format
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
                {certificate.template_name || 'Standard Certificate'}
                {certificate.template_version_number ? ` · v${certificate.template_version_number}` : ''}
              </dd>
            </div>
          )}
        </dl>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-slate-900/80">
        <Link
          href={verifyHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring"
        >
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
          <span>Public Verification</span>
        </Link>

        {statusMeta.canDownload && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isDownloading}
            disabled={isDownloading}
            onClick={() => onDownload(certificate)}
            className="gap-1.5"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isDownloading ? 'Preparing PDF…' : 'Download PDF'}</span>
          </Button>
        )}
      </div>
    </dialog>
  );
}

export default CertificateDetailModal;
