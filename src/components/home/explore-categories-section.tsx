import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Layers, ArrowRight, BookOpen } from 'lucide-react';
import type { HomepageCategory, HomepageSectionConfig } from '@/types/homepage';

export function ExploreCategoriesSection({
  section,
  categories,
}: {
  section?: HomepageSectionConfig;
  categories: HomepageCategory[];
}) {
  const maxItems = Number(section?.config_json?.max_items || 8);
  const items = (categories || [])
    .filter((c) => {
      const cnt = c.total_courses ?? c.course_count;
      return cnt === undefined || Number(cnt) > 0;
    })
    .slice(0, maxItems);

  return (
    <section
      id="categories"
      className="py-16 md:py-20 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            {section?.badge_text && (
              <span className="inline-block rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {section.badge_text}
              </span>
            )}
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {section?.title || 'Explore Course Categories'}
            </h2>
            {section?.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {section.subtitle}
              </p>
            )}
          </div>
          <Link href="/categories" className="shrink-0">
            <Button variant="outline" className="rounded-full font-semibold gap-2">
              <span>Explore All Categories</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {items.map((cat) => (
              <Card
                key={cat.id}
                className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-700 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-400 overflow-hidden shrink-0">
                      {cat.icon_url ? (
                        <Image
                          src={cat.icon_url}
                          alt={cat.name}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          unoptimized
                        />
                      ) : (
                        <Layers className="w-6 h-6" aria-hidden="true" />
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      <BookOpen className="w-3 h-3 text-blue-600" aria-hidden="true" />
                      {cat.total_courses ?? 0}{' '}
                      {cat.total_courses === 1 ? 'Course' : 'Courses'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors mb-1.5">
                    {cat.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">
                    {cat.description ||
                      `Structured curriculum modules, hands-on labs, and projects in ${cat.name}.`}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  {Array.isArray(cat.subcategories) && cat.subcategories.length > 0 && (
                    <span className="text-[11px] text-slate-400">
                      {cat.subcategories.length} tracks
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center bg-white dark:bg-slate-900 border-dashed">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
              Course categories will appear automatically once published from the catalog.
            </p>
            <Link href="/courses">
              <Button size="sm" variant="primary" className="rounded-full">
                Browse Courses
              </Button>
            </Link>
          </Card>
        )}
      </div>
    </section>
  );
}
