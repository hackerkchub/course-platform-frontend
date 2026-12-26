'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileSignature,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import {
  extractSafeAdminError,
  fetchDirectorSignatureStatus,
  removeDirectorSignatureAsset,
  uploadDirectorSignatureAsset,
} from '@/lib/api/admin-certificates';
import { validateCertificateAssetFile } from '@/lib/certificates/layout-editor';
import type { DirectorSignatureAssetStatus } from '@/types/admin-certificate';

interface DirectorSignatureCardProps {
  compact?: boolean;
  onStatusChange?: (status: DirectorSignatureAssetStatus) => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DirectorSignatureCard({
  compact = false,
  onStatusChange,
}: DirectorSignatureCardProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [status, setStatus] = useState<DirectorSignatureAssetStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const [isConfirmRemoveOpen, setIsConfirmRemoveOpen] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [previewRevision, setPreviewRevision] = useState<number>(1);
  const [imgLoadFailed, setImgLoadFailed] = useState<boolean>(false);

  const onStatusChangeRef = useRef(onStatusChange);
  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const next = await fetchDirectorSignatureStatus();
      setStatus(next);
      setImgLoadFailed(false);
      setPreviewRevision((prev) => prev + 1);
      onStatusChangeRef.current?.(next);
    } catch (err) {
      setErrorMessage(extractSafeAdminError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleFileSelect = async (file: File | undefined) => {
    if (!file || isUploading) return;
    setErrorMessage('');

    const check = validateCertificateAssetFile(file);
    if (!check.valid) {
      const msg = check.error || 'Invalid Director signature image file.';
      setErrorMessage(msg);
      toast({
        type: 'error',
        title: 'Invalid Signature File',
        message: msg,
      });
      return;
    }

    setIsUploading(true);
    try {
      const next = await uploadDirectorSignatureAsset(file);
      setStatus(next);
      setImgLoadFailed(false);
      setPreviewRevision((prev) => prev + 1);
      onStatusChangeRef.current?.(next);
      toast({
        type: 'success',
        title: 'Director Signature Saved',
        message: 'Approved signature image saved persistently for all newly generated certificates.',
      });
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setErrorMessage(msg);
      toast({
        type: 'error',
        title: 'Signature Upload Failed',
        message: msg,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (isRemoving) return;
    setIsRemoving(true);
    setErrorMessage('');
    try {
      const next = await removeDirectorSignatureAsset();
      setStatus(next);
      setImgLoadFailed(false);
      setPreviewRevision((prev) => prev + 1);
      setIsConfirmRemoveOpen(false);
      onStatusChangeRef.current?.(next);
      toast({
        type: 'success',
        title: 'Director Signature Removed',
        message: 'Signature removed from new renders. Previously issued PDFs remain unchanged.',
      });
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setErrorMessage(msg);
      toast({
        type: 'error',
        title: 'Remove Failed',
        message: msg,
      });
    } finally {
      setIsRemoving(false);
    }
  };

  const previewUrl =
    status?.exists && status.asset_path
      ? `${status.asset_path}?v=${encodeURIComponent(status.updated_at || String(previewRevision))}-${previewRevision}`
      : '';

  return (
    <>
      <Card
        data-testid="director-signature-card"
        className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <CardContent className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-3'}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 flex items-center justify-center shrink-0">
                <FileSignature className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Director Signature (Reusable System Asset)
                  </h3>
                  {status?.exists ? (
                    <Badge variant="success" className="gap-1">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>Configured</span>
                    </Badge>
                  ) : (
                    <Badge variant="outline">Not Uploaded</Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Upload a transparent PNG (preferred) or JPEG for <strong className="text-slate-700 dark:text-slate-200">Director of Vidyarthiwala</strong>. Saved persistently across restarts &amp; automatically embedded in newly issued certificates without altering historical PDFs.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                data-testid="director-signature-file-input"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleFileSelect(file);
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isUploading || isLoading}
                onClick={() => fileInputRef.current?.click()}
                className="gap-1.5"
              >
                <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isUploading
                    ? 'Uploading…'
                    : status?.exists
                    ? 'Replace Signature'
                    : 'Upload Signature'}
                </span>
              </Button>

              {status?.exists && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isRemoving || isUploading}
                  onClick={() => setIsConfirmRemoveOpen(true)}
                  className="gap-1 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isLoading || isUploading}
                onClick={() => void loadStatus()}
                aria-label="Refresh Director signature status"
                className="px-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </Button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {errorMessage}
            </div>
          )}

          {/* Live Preview Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-950/50">
            <div
              className="flex h-16 w-44 items-center justify-center rounded-lg border border-slate-200 bg-[linear-gradient(45deg,#f1f5f9_25%,transparent_25%),linear-gradient(-45deg,#f1f5f9_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f1f5f9_75%),linear-gradient(-45deg,transparent_75%,#f1f5f9_75%)] bg-[length:12px_12px] bg-[position:0_0,0_6px,6px_-6px,-6px_0] bg-white p-1.5 dark:border-slate-700 shrink-0"
              aria-label="Director signature preview box"
            >
              {status?.exists && previewUrl && !imgLoadFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Director of Vidyarthiwala signature preview"
                  onError={() => setImgLoadFailed(true)}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-[11px] font-medium text-slate-400 text-center px-2">
                  {isLoading ? 'Checking…' : 'No signature image uploaded'}
                </span>
              )}
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5 min-w-0">
              {status?.exists ? (
                <>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    Active Asset: <code className="font-mono text-[11px]">{status.asset_path}</code>
                  </p>
                  <p>
                    Format: <span className="font-semibold uppercase">{status.mime_type?.replace('image/', '') || 'Image'}</span> • Size: <span className="font-semibold">{formatBytes(status.file_size_bytes)}</span>
                  </p>
                  {status.updated_at && (
                    <p className="text-[11px] text-slate-500">
                      Last updated: {new Date(status.updated_at).toLocaleString()}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    Accepted formats: Transparent PNG (recommended) or JPEG, up to 5 MB.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Certificates can still be generated cleanly without an uploaded signature; uploading once enables automatic placement on every Vidyarthiwala Navy &amp; Gold certificate.
                  </p>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={isConfirmRemoveOpen}
        onClose={() => {
          if (!isRemoving) setIsConfirmRemoveOpen(false);
        }}
        onConfirm={() => void handleConfirmRemove()}
        isLoading={isRemoving}
        variant="danger"
        title="Remove Director Signature?"
        description="Removing this asset omits the Director signature image from future certificate previews and newly issued certificates. Previously issued PDF certificates remain completely untouched."
        confirmLabel={isRemoving ? 'Removing…' : 'Remove Signature'}
      />
    </>
  );
}

export default DirectorSignatureCard;
