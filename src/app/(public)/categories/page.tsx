import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';
import { getServerCategoriesWithSubcategories } from '@/lib/api/public-catalog.server';
import type { HomepageCategory } from '@/types/homepage';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Layers, ArrowRight, Sparkles, BookOpen } from 'lucide-react';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Course Categories & Curriculum Tracks',
  description:
    'Browse all structured technology learning tracks, engineering disciplines, and cohort specializations on Vidyarthiwala.',
  alternates: {
    canonical: `${siteUrl}/categories`,
  },
  openGraph: {
    title: 'Course Categories & Curriculum Tracks | Vidyarthiwala',
    description:
      'Browse all structured technology learning tracks, engineering disciplines, and cohort specializations on Vidyarthiwala.',
    url: `${siteUrl}/categories`,
    siteName: 'Vidyarthiwala',
    type: 'website',
    images: [
      {
        url: `${siteUrl}/brand/vidyarthiwala-og.png`,
        width: 1200,
        height: 630,
        alt: 'Vidyarthiwala Course Categories',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Course Categories & Curriculum Tracks | Vidyarthiwala',
    description:
      'Browse all structured technology learning tracks, engineering disciplines, and cohort specializations on Vidyarthiwala.',
    images: [`${siteUrl}/brand/vidyarthiwala-og.png`],
  },
};

export default async function CategoriesDirectoryPage() {
  const rawCategories: HomepageCategory[] = await getServerCategoriesWithSubcategories();
  const categories: HomepageCategory[] = rawCategories.filter((cat) => {
    const cnt = cat.total_courses ?? cat.course_count;
    return cnt === undefined || Number(cnt) > 0;
  });

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Categories', item: `${siteUrl}/categories` },
    ],
  };

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Vidyarthiwala Course Categories',
    url: `${siteUrl}/categories`,
    numberOfItems: categories.length,
    itemListElement: categories.map((cat, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: cat.name,
      url: `${siteUrl}/categories/${cat.slug}`,
    })),
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }}
      />

      <section className="bg-gradient-to-b from-blue-50/80 via-white to-transparent dark:from-blue-950/20 dark:via-slate-900 dark:to-transparent border-b border-slate-200/80 dark:border-slate-800 py-10 md:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Categories' }]} />

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold dark:bg-blue-950 dark:text-blue-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Structured Learning Tracks</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Explore Course Categories
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Discover specialized curriculum tracks across software engineering, cloud systems, and applied technology education.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {categories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <Card
                key={cat.id}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-5 hover:shadow-lg transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <Layers className="w-5 h-5" />
                    </div>
                    {typeof cat.total_courses === 'number' && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {cat.total_courses} {cat.total_courses === 1 ? 'Course' : 'Courses'}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    <Link href={`/categories/${cat.slug}`} className="hover:text-blue-600 transition-colors">
                      {cat.name}
                    </Link>
                  </h2>

                  {cat.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  )}

                  {Array.isArray(cat.subcategories) &&
                    cat.subcategories.filter((sub) => {
                      const subCnt = sub.total_courses ?? sub.course_count;
                      return subCnt === undefined || Number(subCnt) > 0;
                    }).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cat.subcategories
                        .filter((sub) => {
                          const subCnt = sub.total_courses ?? sub.course_count;
                          return subCnt === undefined || Number(subCnt) > 0;
                        })
                        .slice(0, 5)
                        .map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/categories/${encodeURIComponent(cat.slug)}/${encodeURIComponent(sub.slug)}`}
                            className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 transition-colors"
                          >
                            {sub.name}
                          </Link>
                        ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                  <Link href={`/categories/${encodeURIComponent(cat.slug)}`}>
                    <Button size="sm" variant="primary" className="rounded-xl gap-1.5 font-semibold">
                      <span>Explore Track</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <BookOpen className="w-10 h-10 text-blue-600 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Browse Our Full Course Catalog
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Explore all active technology programs and cohorts across our curriculum catalog.
            </p>
            <Link href="/courses">
              <Button variant="primary" className="rounded-xl font-semibold gap-2">
                <span>View All Courses</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
