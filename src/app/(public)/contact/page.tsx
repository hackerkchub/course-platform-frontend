import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { ContactFormCard } from '@/components/contact/contact-form';
import { getSiteUrl } from '@/lib/site-url';
import { getServerHomepage } from '@/lib/api/homepage.server';
import {
  APPROVED_BUSINESS_IDENTITY,
  buildContactPointSchema,
  buildPostalAddressSchema,
} from '@/lib/seo/organization-schema';
import {
  BookOpen,
  Video,
  Sparkles,
  ArrowRight,
  Phone,
  Mail,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  HelpCircle,
  Compass,
  Layers,
  GraduationCap,
} from 'lucide-react';

export default async function ContactPage() {
  const siteUrl = getSiteUrl();
  const homepage = await getServerHomepage();
  const footerSettings = homepage.settings.footer;

  const rawPhone =
    footerSettings.contact_phone?.trim() ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ||
    process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim();
  const supportEmail =
    footerSettings.support_email?.trim() ||
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  const contactPhone =
    footerSettings.contact_phone?.trim() ||
    process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim();

  const cleanDigits = (rawPhone || '').replace(/\D/g, '');
  const waNumber =
    cleanDigits.length === 10
      ? `91${cleanDigits}`
      : cleanDigits.startsWith('91') && cleanDigits.length === 12
      ? cleanDigits
      : cleanDigits;

  const prefilledWaMessage = encodeURIComponent(
    'Hello Vidyarthiwala Admissions Desk, I would like more information regarding course programs, cohort batches, and curriculum details.'
  );
  const waUrl = waNumber ? `https://wa.me/${waNumber}?text=${prefilledWaMessage}` : null;

  const contactPoint = buildContactPointSchema(
    siteUrl,
    footerSettings.contact_phone,
    footerSettings.support_email
  );

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact Vidyarthiwala',
    description:
      'Contact Softmaxs Solution LLP for Vidyarthiwala course inquiries, online admissions guidance, and technical learning support.',
    url: `${siteUrl}/contact`,
    publisher: {
      '@type': ['Organization', 'EducationalOrganization'],
      name: APPROVED_BUSINESS_IDENTITY.brandName,
      alternateName: APPROVED_BUSINESS_IDENTITY.alternateName,
      url: siteUrl,
      sameAs: [...APPROVED_BUSINESS_IDENTITY.approvedSameAs],
      address: buildPostalAddressSchema(),
      ...(contactPoint ? { contactPoint } : {}),
      parentOrganization: {
        '@type': 'Organization',
        name: APPROVED_BUSINESS_IDENTITY.parentOrganizationName,
        url: APPROVED_BUSINESS_IDENTITY.parentOrganizationUrl,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema).replace(/</g, '\\u003c') }}
      />

      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 pb-20">
        {/* SECTION 1: HERO */}
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/80 via-white to-transparent dark:from-blue-950/20 dark:via-slate-900 dark:to-transparent border-b border-slate-200/80 dark:border-slate-800 py-14 md:py-20">
          <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
            <div className="flex justify-center">
              <Breadcrumbs
                items={[
                  { label: 'Home', href: '/' },
                  { label: 'Contact Us' },
                ]}
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold dark:bg-blue-950 dark:text-blue-300">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>GET IN TOUCH</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Let&apos;s Connect and Help You Move Forward.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Have questions about our courses, admissions or learning programs? Our team is here to help you find the right direction.
            </p>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
          {/* SECTION 2: CONTACT INFORMATION CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900 dark:text-white text-base">
                  Email Support
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Send formal course inquiries, syllabus questions, or institutional communications.
                </p>
              </div>

              {supportEmail ? (
                <a href={`mailto:${supportEmail}?subject=Vidyarthiwala%20Inquiry`}>
                  <Button size="sm" variant="outline" className="w-full gap-2 font-semibold truncate">
                    <Mail className="w-4 h-4 shrink-0" />
                    <span className="truncate">{supportEmail}</span>
                  </Button>
                </a>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>Available via the inquiry form below</span>
                </div>
              )}
            </Card>

            <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900 dark:text-white text-base">
                  Phone Support
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Speak directly with an academic counselor regarding program tracks and schedules.
                </p>
              </div>

              {contactPhone ? (
                <a href={`tel:${contactPhone.replace(/\s+/g, '')}`}>
                  <Button size="sm" variant="outline" className="w-full gap-2 font-semibold">
                    <Phone className="w-4 h-4" />
                    <span>{contactPhone}</span>
                  </Button>
                </a>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>Request a telephone callback via form</span>
                </div>
              )}
            </Card>

            {waUrl ? (
              <Card className="p-6 rounded-2xl border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-white text-base">
                    WhatsApp Support
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Chat directly with an advisor for immediate batch schedules and syllabus queries.
                  </p>
                </div>
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="w-full">
                  <Button
                    size="sm"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-semibold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Chat on WhatsApp</span>
                  </Button>
                </a>
              </Card>
            ) : (
              <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-white text-base">
                    Online Support Desk
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Submit your question through our structured form for prompt counselor routing.
                  </p>
                </div>
                <Link href="#inquiry-form">
                  <Button size="sm" variant="outline" className="w-full gap-2 font-semibold">
                    <span>Fill Inquiry Form</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </Card>
            )}

            <Card className="p-6 rounded-2xl border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/80 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900 dark:text-white text-base">
                  Admissions Guidance
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Explore course syllabi, verify prerequisites, and book a free interactive demo class.
                </p>
              </div>
              <Link href="/courses">
                <Button size="sm" variant="primary" className="w-full gap-1.5 font-semibold">
                  <BookOpen className="w-4 h-4" />
                  <span>Browse Programs</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </Card>
          </div>

          {/* SECTION 3: CONTACT INQUIRY FORM & SIDEBAR */}
          <div id="inquiry-form" className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
            <div className="lg:col-span-1 space-y-6">
              <Card className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Admissions Process
                  </h3>
                </div>
                <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-400">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Inspect module breakdowns and prerequisite requirements on the course page.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Free courses offer instant enrollment directly from your student account.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Paid cohorts feature free demo sessions and flexible installment options.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <span>Every inquiry is routed directly to the relevant course faculty or counselor.</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Quick Questions?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Most common questions regarding certificates, payments, and curriculum are already answered in our FAQ repository.
                </p>
                <Link href="/faq">
                  <Button size="sm" variant="outline" className="w-full gap-2 font-semibold">
                    <HelpCircle className="w-4 h-4" />
                    <span>Browse FAQs</span>
                  </Button>
                </Link>
              </Card>

              <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                <p className="font-bold text-slate-900 dark:text-white">
                  {APPROVED_BUSINESS_IDENTITY.alternateName}
                </p>
                <p className="leading-relaxed">
                  {APPROVED_BUSINESS_IDENTITY.operatingOfficeSummary} We are committed to honest education and transparent online communication.
                </p>
              </div>
            </div>

            <div className="lg:col-span-2">
              <Card className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="mb-6 space-y-1">
                  <Badge variant="secondary" className="mb-2 uppercase text-xs tracking-wider">
                    Inquiry Form
                  </Badge>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Send Us a Message
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Fill out the form below. An academic counselor will review your question and respond promptly.
                  </p>
                </div>

                <ContactFormCard waUrl={waUrl} />
              </Card>
            </div>
          </div>

          {/* SECTION 4: INQUIRY GUIDANCE */}
          <section className="pt-8">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <Badge variant="secondary" className="mb-3 px-3 py-1 font-semibold uppercase text-xs tracking-wider">
                Support Pillars
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                How Can We Help You?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Explore our guidance pathways designed to assist you before, during, and after enrollment.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Compass className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Choosing the Right Course
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Evaluate skill levels, prerequisite roadmaps, and career targets to find the optimal starting track.
                  </p>
                </div>
                <Link href="/courses">
                  <Button size="sm" variant="ghost" className="p-0 text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-transparent font-semibold text-xs">
                    <span>Browse Course Catalog</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
              </Card>

              <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Course Curriculum
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Examine lesson breakdowns, lecture hours, hands-on coding labs, and evaluated capstone projects.
                  </p>
                </div>
                <Link href="/why-choose-us#approach">
                  <Button size="sm" variant="ghost" className="p-0 text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-transparent font-semibold text-xs">
                    <span>Our 5-Step Pedagogy</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
              </Card>

              <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Admission & Enrollment
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Free courses offer instant enrollment, while live cohorts feature demo bookings and installment options.
                  </p>
                </div>
                <Link href="/faq">
                  <Button size="sm" variant="ghost" className="p-0 text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-transparent font-semibold text-xs">
                    <span>Enrollment FAQs</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
              </Card>

              <Card className="p-6 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Platform Support
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Assistance with video streaming, lesson resume states, interactive quizzes, or certificate verification.
                  </p>
                </div>
                <Link href="/faq">
                  <Button size="sm" variant="ghost" className="p-0 text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-transparent font-semibold text-xs">
                    <span>Technical Support</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
              </Card>
            </div>
          </section>

          {/* SECTION 5: FAQ & COURSE DISCOVERY CTA */}
          <section className="mt-14 p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
              <div className="space-y-3 max-w-xl">
                <Badge className="bg-white/20 text-white hover:bg-white/30 border-none px-3.5 py-1 text-xs font-semibold uppercase tracking-wider">
                  Self-Service Answers
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Have More Questions?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Explore our searchable FAQ repository for immediate answers regarding curriculum, admissions, certificates, and technical requirements.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
                <Link href="/faq">
                  <Button size="lg" className="bg-white dark:bg-white text-blue-700 dark:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-50 font-bold px-6 shadow-md gap-2">
                    <HelpCircle className="w-4 h-4" />
                    <span>Browse All FAQs</span>
                  </Button>
                </Link>

                <Link href="/courses">
                  <Button
                    size="lg"
                    variant="outline"
                    className="bg-transparent dark:bg-transparent border-white/30 text-white hover:bg-white/10 font-semibold px-6 gap-2"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Explore Courses</span>
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
