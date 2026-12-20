import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { serverFetch } from '@/lib/api/server';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { getServerHomepage } from '@/lib/api/homepage.server';
import { getSiteUrl } from '@/lib/site-url';
import { BRAND_CONFIG } from '@/config/brand';
import { Button } from '@/components/ui/button';
import { HomepageSectionRenderer } from '@/components/home/homepage-section-renderer';
import { FaqAccordion } from '@/components/home/faq-accordion';
import type { CourseCard as CourseCardType } from '@/types/course';
import type { PaginatedResponse } from '@/types/api';
import {
  Search,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Code2,
  BookOpen,
  Layers,
  CheckCircle2,
  Compass,
  Award,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const homepage = await getServerHomepage();
  const seo = homepage.settings.seo;

  const rawTitle = seo.meta_title?.trim() || BRAND_CONFIG.metaTitleDefault;
  const description =
    seo.meta_description ||
    'Learn in-demand technology skills, build real-world projects and prepare yourself for the opportunities of tomorrow with Vidyarthiwala.';
  const canonical = seo.canonical_url || siteUrl;
  const ogTitle = seo.og_title || rawTitle;
  const ogDescription = seo.og_description || description;
  const ogImage = seo.og_image_url || '/brand/vidyarthiwala-og.png';

  return {
    title: {
      absolute: rawTitle,
    },
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      siteName: 'Vidyarthiwala',
      type: 'website',
      images: [{ url: ogImage, alt: ogTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },
  };
}

interface DiscoveryFeedData {
  recommended_for_you?: CourseCardType[];
}

export default async function HomePage() {
  const siteUrl = getSiteUrl();

  const [homepage, fallbackCoursesRes, discoveryRes] = await Promise.all([
    getServerHomepage(),
    serverFetch<PaginatedResponse<CourseCardType>>(`${API_ENDPOINTS.courses.list}?limit=9`, {
      cache: 'no-store',
    }).catch(() => null),
    serverFetch<DiscoveryFeedData>(
      '/api/discovery?featuredLimit=6&recommendedLimit=4',
      { cache: 'no-store' }
    ).catch(() => null),
  ]);

  const fallbackCoursesRaw = fallbackCoursesRes?.data;
  const featuredCourses: CourseCardType[] =
    homepage.popular_courses && homepage.popular_courses.length > 0
      ? homepage.popular_courses
      : Array.isArray(fallbackCoursesRaw)
        ? fallbackCoursesRaw
        : (fallbackCoursesRaw as { data?: CourseCardType[] } | undefined)?.data || [];

  const recommendedPrograms: CourseCardType[] =
    discoveryRes?.data?.recommended_for_you || [];

  const mergedHomepage = {
    ...homepage,
    popular_courses: featuredCourses,
  };

  const hero = mergedHomepage.settings.hero;
  const stats = mergedHomepage.stats;

  // Schema.org Structured Data (Organization, WebSite, FAQPage)
  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Vidyarthiwala',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Vidyarthiwala',
    url: siteUrl,
    logo: `${siteUrl}/brand/vidyarthiwala-mark.png`,
    description:
      mergedHomepage.settings.footer.about_text ||
      'Vidyarthiwala — Seekho. Badho. Modern technology education and project-based engineering courses.',
  };

  const faqSchema =
    mergedHomepage.faqs && mergedHomepage.faqs.length > 0
      ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: mergedHomepage.faqs
          .filter((f) => f.is_active !== false)
          .slice(0, 10)
          .map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
      }
      : null;

  const heroSlot = (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-blue-50/40 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200/80 dark:border-slate-800">
      {/* Subtle Decorative Radial Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Hero Copy, CTAs & Course Search */}
          <div className="lg:col-span-7 min-w-0 space-y-6 animate-slide-up">
            {hero.badge_text && (
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span>{hero.badge_text}</span>
              </div>
            )}

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
              {hero.title}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {hero.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href={hero.primary_cta_href || '/courses'}>
                <Button
                  size="lg"
                  variant="primary"
                  className="rounded-full px-7 font-bold shadow-md shadow-blue-600/20 gap-2"
                >
                  <span>{hero.primary_cta_label || 'Explore Courses'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>

              {hero.secondary_cta_label && hero.secondary_cta_href && (
                <Link href={hero.secondary_cta_href}>
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full px-7 font-bold border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500"
                  >
                    {hero.secondary_cta_label}
                  </Button>
                </Link>
              )}
            </div>

            {/* Instant Search Bar */}
            <form
              action="/search"
              method="GET"
              role="search"
              aria-label="Search courses on Vidyarthiwala"
              className="w-full max-w-xl pt-2"
            >
              <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-lg shadow-slate-200/60 dark:shadow-none focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                <Search className="w-5 h-5 text-slate-400 ml-3 shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  name="q"
                  placeholder="What do you want to learn? e.g. React, Python, Data Engineering..."
                  aria-label="Search courses"
                  className="min-w-0 w-full bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                <Button type="submit" size="sm" variant="primary" className="rounded-xl px-4 shrink-0">
                  Search
                </Button>
              </div>
            </form>

            {/* Qualitative Standards + Verified Platform Counters */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Practical Learning
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Industry-Relevant Skills
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Project-Based Approach
              </span>
              {stats.published_courses > 0 && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  {stats.published_courses} Live & Guided Courses
                </span>
              )}
            </div>
          </div>

          {/* Hero Visual Column (Admin-Uploaded Image or Crisp Learning Preview) */}
          <div className="lg:col-span-5 min-w-0">
            {hero.image_url ? (
              <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl bg-white dark:bg-slate-900">
                <Image
                  src={hero.image_url}
                  alt={hero.image_alt || hero.title}
                  width={640}
                  height={520}
                  priority
                  fetchPriority="high"
                  className="w-full h-auto max-h-[460px] object-cover"
                  unoptimized
                />
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xl shadow-slate-200/70 dark:shadow-none space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#173D70] to-blue-600 text-white flex items-center justify-center shadow-sm">
                      <GraduationCap className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Structured Learning Tracks
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Interactive Cohorts & Self-Paced Labs
                      </p>
                    </div>
                  </div>
                  <Award className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
                </div>

                {/* Live Category Snapshot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(mergedHomepage.categories || []).slice(0, 4).map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 hover:border-blue-400 hover:bg-blue-50/40 dark:hover:border-blue-700 transition-colors group"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Compass className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 truncate">
                          {cat.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {cat.total_courses ?? 0}{' '}
                        {cat.total_courses === 1 ? 'Program' : 'Programs'}
                      </p>
                    </Link>
                  ))}
                  {(!mergedHomepage.categories || mergedHomepage.categories.length === 0) && (
                    <>
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                        <div className="flex items-center gap-2 mb-1">
                          <Code2 className="w-4 h-4 text-blue-600" aria-hidden="true" />
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Hands-On Modules
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Concept + project walkthroughs
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
                        <div className="flex items-center gap-2 mb-1">
                          <Layers className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Evaluated Assessments
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Verified certificates on completion
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Verified Program Highlight */}
                {recommendedPrograms.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Featured Curriculum
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {recommendedPrograms[0].course_name}
                      </p>
                    </div>
                    <Link
                      href={`/courses/${recommendedPrograms[0].slug}`}
                      className="text-xs font-bold text-blue-600 hover:underline shrink-0"
                    >
                      Inspect →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );

  const whyChooseMethodologySlot = (
    <div className="space-y-8">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          Why Choose Vidyarthiwala
        </span>
        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          A Better Way to Learn Technology
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Every cohort pairs structured concept explanations with practical system building and
          personalized feedback.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
            Step 01 • Core Clarity
          </p>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
            Learn the Fundamentals
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Master underlying mental models, architecture trade-offs, and debugging discipline with
            vetted instructors instead of memorizing syntax.
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
            Step 02 • Applied Mastery
          </p>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
            Build Projects
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Turn concepts into real full-stack applications, coding assignments, evaluated capstones,
            and verifiable completion credentials.
          </p>
        </div>
      </div>
    </div>
  );

  const faqMaxItems = Number(
    mergedHomepage.sections.find((s) => s.section_key === 'faq')?.config_json?.max_items || 7
  );

  const faqSlot = (
    <>
      <FaqAccordion faqs={mergedHomepage.faqs} maxItems={faqMaxItems} />
      <div className="mt-8 text-center">
        <Link href="/faq">
          <Button variant="outline" className="rounded-full font-semibold gap-2">
            <span>View All FAQs</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </>
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <HomepageSectionRenderer
        homepage={mergedHomepage}
        heroSlot={heroSlot}
        whyChooseMethodologySlot={whyChooseMethodologySlot}
        faqSlot={faqSlot}
      />
    </>
  );
}
