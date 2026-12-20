import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Clock, HelpCircle, ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { getSiteUrl } from '@/lib/site-url';

export function generateMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/refund-policy`;
  const title = 'Refund Policy';
  const socialTitle = 'Refund Policy | Vidyarthiwala';
  const description =
    'Transparent course enrollment refund eligibility, cohort cancellation terms, and request process for Vidyarthiwala programs.';

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: 'Vidyarthiwala',
      type: 'website',
      images: [{ url: `${siteUrl}/brand/vidyarthiwala-og.png`, width: 1200, height: 630, alt: 'Vidyarthiwala Refund Policy' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [`${siteUrl}/brand/vidyarthiwala-og.png`],
    },
  };
}

export default function RefundPolicyPage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="bg-white dark:bg-slate-950 min-h-screen">
      <section className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-700 dark:text-blue-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Transparent Student Protection</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Refund Policy
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Effective Date: December 2026 • Vidyarthiwala (
            <span className="font-mono text-xs">{siteUrl}</span>)
          </p>
        </div>
      </section>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Card className="p-6 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900 space-y-2">
          <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300 font-semibold text-sm">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Clear Evaluation Before Enrolling</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Every Vidyarthiwala program clearly outlines syllabus modules, prerequisites, instructor credentials,
            and enrollment terms prior to registration (with applicable fee details communicated transparently by our
            admissions counseling team). Eligible courses also provide demo class requests so learners can review
            curriculum alignment before committing.
          </p>
        </Card>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            1. Eligibility for Refunds
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              <strong className="text-slate-800 dark:text-slate-200">Duplicate or Erroneous Charges:</strong>{' '}
              Confirmed duplicate transactions caused by payment gateway retries are refunded 100% upon verification.
            </li>
            <li>
              <strong className="text-slate-800 dark:text-slate-200">Cancelled Live Cohorts:</strong> If Vidyarthiwala
              cancels a scheduled live cohort batch before commencement, enrolled learners may choose either a full
              refund or a complimentary transfer to the next available cohort.
            </li>
            <li>
              <strong className="text-slate-800 dark:text-slate-200">Early Self-Paced / Cohort Requests:</strong>{' '}
              Requests submitted within 7 calendar days of enrollment and before accessing more than 20% of course
              modules or downloading bulk licensed study packs are evaluated fairly by our admissions desk.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            2. Non-Refundable Situations
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Requests received after substantial curriculum consumption, completion certificate issuance, or expiration of
            applicable cohort access windows cannot be refunded unless required by consumer protection law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            3. How to Submit a Refund Inquiry
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Reach out via our{' '}
            <Link href="/contact" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
              Contact & Admissions Desk
            </Link>{' '}
            with your registered email address, course title, and transaction reference. Approved refunds are processed
            back to the original payment method within 7–10 business days.
          </p>
        </section>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            href="/faq"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600"
          >
            <HelpCircle className="w-4 h-4" />
            Read FAQs
          </Link>
        </div>
      </main>
    </div>
  );
}
