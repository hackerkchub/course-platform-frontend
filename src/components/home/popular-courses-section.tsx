'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CourseCard } from '@/components/courses/course-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CourseCard as CourseCardType } from '@/types/course';
import type { HomepageCategory, HomepageSectionConfig } from '@/types/homepage';

export function PopularCoursesSection({
  section,
  courses,
  categories,
}: {
  section?: HomepageSectionConfig;
  courses: CourseCardType[];
  categories: HomepageCategory[];
}) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const maxItems = Number(section?.config_json?.max_items || 6);

  const filterCategories = useMemo(() => {
    const slugsWithCourses = new Set(
      (courses || []).map((c) => c.category?.slug).filter(Boolean)
    );
    return (categories || [])
      .filter((c) => slugsWithCourses.has(c.slug))
      .slice(0, 5);
  }, [categories, courses]);

  const filteredCourses = useMemo(() => {
    const list =
      selectedCategorySlug === 'all'
        ? courses
        : courses.filter((c) => c.category?.slug === selectedCategorySlug);
    return list.slice(0, maxItems);
  }, [courses, selectedCategorySlug, maxItems]);

  return (
    <section
      id="courses"
      className="py-16 md:py-20 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-2 max-w-2xl">
            {section?.badge_text && (
              <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                {section.badge_text}
              </span>
            )}
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {section?.title || 'Popular & Featured Courses'}
            </h2>
            {section?.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {section.subtitle}
              </p>
            )}
          </div>

          <Link href="/courses" className="shrink-0">
            <Button variant="primary" className="rounded-full font-semibold gap-2">
              <span>View All Courses</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {/* Category Filter Tabs */}
        {filterCategories.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter popular courses by category"
            className="flex flex-wrap items-center gap-2 mb-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategorySlug === 'all'}
              onClick={() => setSelectedCategorySlug('all')}
              className={cn(
                'px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors focus-ring',
                selectedCategorySlug === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-600 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
              )}
            >
              All Programs
            </button>
            {filterCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategorySlug === cat.slug}
                onClick={() => setSelectedCategorySlug(cat.slug)}
                className={cn(
                  'px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors focus-ring',
                  selectedCategorySlug === cat.slug
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-600 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <Card className="p-10 text-center bg-slate-50 dark:bg-slate-900 border-dashed">
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              No published courses matched this filter yet.
            </p>
            <Link href="/courses" className="inline-block mt-4">
              <Button size="sm" variant="outline" className="rounded-full">
                Open Full Catalog
              </Button>
            </Link>
          </Card>
        )}
      </div>
    </section>
  );
}
