'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Download,
  History,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  fetchAdminCertificateAudits,
  fetchAdminCertificateById,
  fetchAdminCertificateReissueHistory,
} from '@/lib/api/admin-certificates';
import { formatDateKolkata } from '@/lib/utils';
import type {
  AdminCertificateItem,
  CertificateAuditLogItem,
  CertificateReissueHistoryItem,
} from '@/types/admin-certificate';

export interface AdminCertificateDetailModalProps {
  certificate: AdminCertificateItem | null;
  isOpen: boolean;
  isReadOnly?: boolean;
  isDownloading?: boolean;
  onClose: () => void;
  onDownload: (cert: AdminCertificateItem) => void;
  onRequestReissue?: (cert: AdminCertificateItem) => void;
  onRequestRevoke?: (cert: AdminCertificateItem) => void;
}

export function AdminCertificateDetailModal({
  certificate,
  isOpen,
  isReadOnly = false,
  isDownloading = false,
  onClose,
  onDownload,
  onRequestReissue,
  onRequestRevoke,
}: AdminCertificateDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerDownOutsideRef = useRef(false);
  const titleId = useId();

  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'reissues' | 'audits'>('overview');
  const [freshCert, setFreshCert] = useState<AdminCertificateItem | null>(certificate);
  const [reissueHistory, setReissueHistory] = useState<CertificateReissueHistoryItem[]>([]);
  const [audits, setAudits] = useState<CertificateAuditLogItem[]>([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState<boolean>(false);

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

  useEffect(() => {
    setFreshCert(certificate);
    setActiveSubTab('overview');
    if (!certificate || !isOpen) return;

    let cancelled = false;
    setIsLoadingMeta(true);
    Promise.allSettled([
      fetchAdminCertificateById(certificate.id),
      fetchAdminCertificateReissueHistory(certificate.id),
      fetchAdminCertificateAudits(certificate.id),
    ])
      .then(([detailRes, histRes, auditRes]) => {
        if (cancelled) return;
        if (detailRes.status === 'fulfilled') setFreshCert(detailRes.value);
        if (histRes.status === 'fulfilled') setReissueHistory(histRes.value);
        else setReissueHistory([]);
        if (auditRes.status === 'fulfilled') setAudits(auditRes.value.items || []);
        else setAudits([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMeta(false);
      });

    return () => {
      cancelled = true;
    };
  }, [certificate, isOpen]);

  const isPointerOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  if (!freshCert) {
    return <dialog ref={dialogRef} aria-labelledby={titleId} className="hidden" />;
  }

  const isRevoked = freshCert.status === 'revoked';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        if (dialogRef.current) pointerDownOutsideRef.current = isPointerOutside(e, dialogRef.current);
      }}
      onPointerUp={(e) => {
        if (pointerDownOutsideRef.current && dialogRef.current && isPointerOutside(e, dialogRef.current)) {
          onClose();
        }
        pointerDownOutsideRef.current = false;
      }}
      className="m-auto w-[min(100%-1.5rem,44rem)] max-h-[90dvh] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 open:flex open:flex-col overflow-hidden"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isRevoked ? 'destructive' : 'success'} className="capitalize">
              {freshCert.status}
            </Badge>
            {freshCert.issuance_mode && (
              <Badge variant="outline" className="capitalize">
                Mode: {freshCert.issuance_mode}
              </Badge>
            )}
            <span className="font-mono text-xs font-semibold text-slate-500 break-all">
              {freshCert.certificate_number}
            </span>
          </div>
          <h1 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white break-words">
            {freshCert.student_name_snapshot} — {freshCert.course_name_snapshot}
          </h1>
        </div>

        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close certificate record details"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 focus-ring"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-100 px-5 py-2 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40 overflow-x-auto">
        {(
          [
            { key: 'overview', label: 'Snapshot & Template' },
            { key: 'reissues', label: `Reissue History (${reissueHistory.length})` },
            { key: 'audits', label: `Audit Logs (${audits.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveSubTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              activeSubTab === t.key
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm">
        {activeSubTab === 'overview' && (
          <div className="space-y-4">
            {isRevoked && (
              <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-red-900 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Revoked on {formatDateKolkata(freshCert.revoked_at)}</span>
                </p>
                {freshCert.revocation_reason && (
                  <p className="text-xs opacity-90">Reason: {freshCert.revocation_reason}</p>
                )}
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                <dt className="text-slate-500 dark:text-slate-400">Student Name</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white break-words">
                  {freshCert.student_name_snapshot}
                </dd>
                {freshCert.student_email && (
                  <dd className="text-slate-500 truncate">{freshCert.student_email}</dd>
                )}
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                <dt className="text-slate-500 dark:text-slate-400">Course &amp; Organization</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white break-words">
                  {freshCert.course_name_snapshot}
                </dd>
                <dd className="text-slate-500">{freshCert.organization_snapshot}</dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                <dt className="text-slate-500 dark:text-slate-400">Template Version</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {freshCert.template_name || 'Legacy / Unlinked'}
                  {freshCert.template_version_number ? ` · v${freshCert.template_version_number}` : ''}
                </dd>
                {typeof freshCert.render_snapshot_json?.duration_or_grade === 'string' &&
                  freshCert.render_snapshot_json.duration_or_grade && (
                    <dd className="text-slate-500">
                      Duration / Grade: {freshCert.render_snapshot_json.duration_or_grade}
                    </dd>
                  )}
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                <dt className="text-slate-500 dark:text-slate-400">Dates &amp; Reissues</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                  Issued: {formatDateKolkata(freshCert.issued_at)}
                </dd>
                <dd className="text-slate-500">
                  Completed: {formatDateKolkata(freshCert.course_completed_at)} · Reissues: {freshCert.reissue_count ?? 0}
                </dd>
                <dd className="text-slate-500">
                  {freshCert.enrollment_id
                    ? `Enrollment #${freshCert.enrollment_id}`
                    : 'Manual / Non-Enrolled Record'}
                </dd>
              </div>
            </dl>

            {(freshCert.issuance_mode === 'manual' ||
              freshCert.manual_reason ||
              freshCert.issued_by_name) && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-100 space-y-1">
                <p className="font-semibold">
                  Manual Issuance Record
                  {freshCert.issued_by_name
                    ? ` · Issued by ${freshCert.issued_by_name}${
                        freshCert.issued_by_email ? ` (${freshCert.issued_by_email})` : ''
                      }`
                    : ''}
                </p>
                {freshCert.manual_reason && (
                  <p className="opacity-90 break-words">
                    Reason: {freshCert.manual_reason}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeSubTab === 'reissues' && (
          isLoadingMeta ? (
            <Skeleton className="h-24 w-full" />
          ) : reissueHistory.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No reissue revisions recorded for this certificate.
            </p>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {reissueHistory.map((h) => (
                <li
                  key={h.id}
                  className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <span>
                        v{h.previous_template_version_number || '?'} → v{h.new_template_version_number || '?'}
                      </span>
                    </span>
                    <span className="text-slate-500">{formatDateKolkata(h.created_at)}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">Reason: {h.reissue_reason}</p>
                  <p className="text-[11px] text-slate-500">
                    Reissued by: {h.reissued_by_name || 'Administrator'}
                    {h.had_previous_pdf ? ' · Prior PDF preserved cleanly' : ''}
                  </p>
                </li>
              ))}
            </ul>
          )
        )}

        {activeSubTab === 'audits' && (
          isLoadingMeta ? (
            <Skeleton className="h-24 w-full" />
          ) : audits.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No audit log entries found for this certificate.
            </p>
          ) : (
            <ul className="space-y-2 text-xs">
              {audits.map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span className="font-mono">{log.action}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Actor: {log.actor_name || 'System / Public Verify'}
                      {log.actor_role ? ` (${log.actor_role})` : ''}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {formatDateKolkata(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
        {!isRevoked && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={isDownloading}
            disabled={isDownloading}
            onClick={() => onDownload(freshCert)}
            className="gap-1.5"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </Button>
        )}

        {!isReadOnly && !isRevoked && onRequestReissue && (
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => {
              onClose();
              onRequestReissue(freshCert);
            }}
            className="gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reissue</span>
          </Button>
        )}

        {!isReadOnly && !isRevoked && onRequestRevoke && (
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() => {
              onClose();
              onRequestRevoke(freshCert);
            }}
            className="gap-1.5"
          >
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Revoke</span>
          </Button>
        )}

        <Button type="button" size="sm" variant="ghost" onClick={onClose} className="gap-1">
          <RefreshCw className="w-3 h-3 hidden" aria-hidden="true" />
          <span>Close</span>
        </Button>
      </div>
    </dialog>
  );
}

export default AdminCertificateDetailModal;
