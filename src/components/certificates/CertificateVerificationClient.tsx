'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { BRAND_CONFIG } from '@/config/brand';
import { verifyCertificatePublic, type PublicVerificationOutcome } from '@/lib/api/certificates';
import { normalizeCertificateIdentifier } from '@/lib/certificates/verification';
import { formatDateKolkata } from '@/lib/utils';
import type { PublicCertificateVerificationResult } from '@/types/student';

export interface CertificateVerificationClientProps {
  initialIdentifier?: string;
}

function formatVerificationTimestamp(iso?: string | null): string {
  if (!iso) return formatDateKolkata(new Date().toISOString());
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '—';
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
  } catch {
    return formatDateKolkata(iso);
  }
}

export function CertificateVerificationClient({
  initialIdentifier = '',
}: CertificateVerificationClientProps) {
  const router = useRouter();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const [lookupInput, setLookupInput] = useState<string>(initialIdentifier);
  const [formError, setFormError] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(initialIdentifier));
  const [outcome, setOutcome] = useState<PublicVerificationOutcome | null>(null);

  const inFlightRef = useRef<AbortController | null>(null);
  const lastSubmitAtRef = useRef<number>(0);

  const runVerification = useCallback(async (rawIdentifier: string) => {
    const trimmed = rawIdentifier.trim();
    if (!trimmed) {
      setOutcome(null);
      setIsLoading(false);
      return;
    }

    if (inFlightRef.current) {
      inFlightRef.current.abort();
    }
    const controller = new AbortController();
    inFlightRef.current = controller;

    setIsLoading(true);
    setOutcome(null);

    try {
      const result = await verifyCertificatePublic(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setOutcome(result);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
    } finally {
      if (inFlightRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    setLookupInput(initialIdentifier);
    setFormError('');
    if (initialIdentifier && initialIdentifier.trim()) {
      runVerification(initialIdentifier);
    } else {
      setOutcome(null);
      setIsLoading(false);
    }

    return () => {
      if (inFlightRef.current) {
        inFlightRef.current.abort();
      }
    };
  }, [initialIdentifier, runVerification]);

  const handleManualSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    const now = Date.now();
    if (now - lastSubmitAtRef.current < 800) {
      return;
    }

    const validation = normalizeCertificateIdentifier(lookupInput);
    if (!validation.valid) {
      setFormError(validation.error || 'Enter a valid certificate number.');
      return;
    }

    lastSubmitAtRef.current = now;
    setFormError('');
    setLookupInput(validation.normalized);

    if (validation.normalized === initialIdentifier.trim()) {
      await runVerification(validation.normalized);
    } else {
      router.push(`/verify/${encodeURIComponent(validation.normalized)}`);
    }
  };

  const renderVerificationDetails = (result: PublicCertificateVerificationResult) => {
    if (result.status === 'active' && result.is_valid) {
      return (
        <Card className="border-emerald-200 bg-white dark:border-emerald-900/70 dark:bg-slate-900 overflow-hidden shadow-md">
          <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border-b border-emerald-200/80 dark:border-emerald-900/60 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-900/70 flex items-center justify-center shrink-0 text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <Badge variant="success">Verified &amp; Authentic</Badge>
                  <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white break-words">
                    Certificate Verified
                  </h2>
                </div>
              </div>
              {result.certificate_number && (
                <div className="text-left sm:text-right min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    Certificate Number
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white break-all">
                    {result.certificate_number}
                  </span>
                </div>
              )}
            </div>
          </div>

          <CardContent className="p-5 sm:p-6 space-y-5">
            <p className="text-sm text-slate-700 dark:text-slate-300" role="status">
              {result.message}
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              {result.student_name && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <User className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Awarded To</span>
                  </dt>
                  <dd className="mt-1 font-bold text-slate-900 dark:text-white break-words">
                    {result.student_name}
                  </dd>
                </div>
              )}

              {result.course_name && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Course Completed</span>
                  </dt>
                  <dd className="mt-1 font-bold text-slate-900 dark:text-white break-words">
                    {result.course_slug ? (
                      <Link
                        href={`/courses/${result.course_slug}`}
                        className="hover:text-[#1B366D] dark:hover:text-blue-400 underline-offset-4 hover:underline focus-ring rounded"
                      >
                        {result.course_name}
                      </Link>
                    ) : (
                      result.course_name
                    )}
                  </dd>
                </div>
              )}

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Issue Date</span>
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {formatDateKolkata(result.issue_date)}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Issuing Organization</span>
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
                  {result.organization || BRAND_CONFIG.name}
                </dd>
              </div>

              {result.completion_date && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Completion Date
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {formatDateKolkata(result.completion_date)}
                  </dd>
                </div>
              )}

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Verified At</span>
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {formatVerificationTimestamp(result.verified_at)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      );
    }

    if (result.status === 'revoked') {
      return (
        <Card className="border-red-200 bg-white dark:border-red-900/70 dark:bg-slate-900 overflow-hidden shadow-md">
          <div className="bg-red-50/90 dark:bg-red-950/40 border-b border-red-200/80 dark:border-red-900/60 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-red-100 dark:bg-red-900/70 flex items-center justify-center shrink-0 text-red-700 dark:text-red-300">
                  <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <Badge variant="destructive">Revoked Credential</Badge>
                  <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    Certificate Revoked
                  </h2>
                </div>
              </div>
              {result.certificate_number && (
                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white break-all">
                  {result.certificate_number}
                </span>
              )}
            </div>
          </div>

          <CardContent className="p-5 sm:p-6 space-y-4">
            <p className="text-sm font-medium text-red-900 dark:text-red-200" role="status">
              {result.message || 'This certificate has been revoked and is no longer valid.'}
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              {result.course_name && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Course Name
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
                    {result.course_name}
                  </dd>
                </div>
              )}

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Revoked On
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {formatDateKolkata(result.revoked_at)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      );
    }

    if (result.status === 'superseded') {
      return (
        <Card className="border-amber-200 bg-white dark:border-amber-900/70 dark:bg-slate-900 overflow-hidden shadow-md">
          <div className="bg-amber-50/90 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-900/60 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-900/70 flex items-center justify-center shrink-0 text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <Badge variant="warning">Superseded / Reissued</Badge>
                  <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    Certificate Superseded
                  </h2>
                </div>
              </div>
              {result.certificate_number && (
                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white break-all">
                  {result.certificate_number}
                </span>
              )}
            </div>
          </div>

          <CardContent className="p-5 sm:p-6 space-y-4">
            <p className="text-sm font-medium text-amber-950 dark:text-amber-100" role="status">
              {result.message ||
                'A newer certificate has replaced this certificate. Please scan the latest issued document or verify by certificate number.'}
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              {result.course_name && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Course Name
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
                    {result.course_name}
                  </dd>
                </div>
              )}

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 min-w-0">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Superseded On
                </dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {formatDateKolkata(result.superseded_at)}
                </dd>
              </div>
            </dl>

            {result.certificate_number && (
              <div className="pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    router.push(`/verify/${encodeURIComponent(result.certificate_number!)}`)
                  }
                  className="gap-1.5"
                >
                  <span>Verify Latest Status by Certificate Number</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden shadow-md">
        <CardContent className="p-6 sm:p-8 text-center space-y-3" role="status">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
            <FileSearch className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Certificate Could Not Be Verified
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {result.message ||
              'No active record matched that QR link or certificate number.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Please re-scan the QR code directly from the PDF certificate or carefully re-enter the exact certificate number (for example, <code className="font-mono">VW-YYYY-XXXX-XXXX-XX</code>).
          </p>
        </CardContent>
      </Card>
    );
  };

  return (
    <section
      aria-label="Certificate Verification"
      className="w-full py-10 sm:py-14 px-4 sm:px-6"
    >
      <div className="max-w-3xl mx-auto space-y-6 min-w-0">
        <header className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1B366D]/10 px-3 py-1 text-xs font-semibold text-[#1B366D] dark:bg-blue-950/60 dark:text-blue-300">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Official {BRAND_CONFIG.name} Credential Registry</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Verify a Certificate
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Scan a certificate QR code or enter a certificate number to verify authenticity and current standing without logging in.
          </p>
        </header>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handleManualSubmit} noValidate className="space-y-3">
              <div>
                <label
                  htmlFor={inputId}
                  className="block text-sm font-semibold text-slate-900 dark:text-white"
                >
                  Certificate Number or Verification Code
                </label>
                <p id={hintId} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Enter the printed certificate number (for example VW-2026-AB12-CD34-EF) or verification token.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 min-w-0">
                  <Input
                    id={inputId}
                    type="text"
                    value={lookupInput}
                    onChange={e => {
                      setLookupInput(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="e.g. VW-2026-XXXX-XXXX-XX"
                    aria-describedby={formError ? `${hintId} ${errorId}` : hintId}
                    aria-invalid={Boolean(formError)}
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono text-sm"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isLoading}
                  disabled={isLoading}
                  className="gap-1.5 shrink-0 w-full sm:w-auto"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>{isLoading ? 'Verifying…' : 'Verify Certificate'}</span>
                </Button>
              </div>

              {formError && (
                <p id={errorId} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}
            </form>
          </CardContent>
        </Card>

        {isLoading && (
          <Card
            className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            role="status"
            aria-label="Verifying certificate"
          >
            <CardContent className="p-8 flex flex-col items-center justify-center text-center gap-3">
              <RefreshCw className="w-7 h-7 animate-spin text-[#1B366D] dark:text-blue-400" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Checking credential registry…
              </p>
            </CardContent>
          </Card>
        )}

        {!isLoading && outcome?.kind === 'error' && (
          <ErrorState
            title="Verification Service Unavailable"
            description={outcome.errorMessage}
            onRetry={() => runVerification(initialIdentifier || lookupInput)}
            retryLabel="Retry Verification"
          />
        )}

        {!isLoading && outcome?.kind === 'result' && renderVerificationDetails(outcome.data)}
      </div>
    </section>
  );
}

export default CertificateVerificationClient;
