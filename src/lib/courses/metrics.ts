import type { CourseDetailPayload } from '@/types/course';

export function hasPositiveCourseDuration(hours: number | null | undefined): boolean {
  const num = Number(hours);
  return Number.isFinite(num) && num > 0;
}

export function hasPositiveCourseDays(days: number | null | undefined): boolean {
  const num = Number(days);
  return Number.isFinite(num) && Math.trunc(num) > 0;
}

export function hasPositiveLessons(totalLessons: number | null | undefined): boolean {
  const num = Number(totalLessons);
  return Number.isFinite(num) && Math.trunc(num) > 0;
}

export function shouldShowCourseRating(
  ratingAvg: number | null | undefined,
  ratingCount: number | null | undefined
): boolean {
  const avg = Number(ratingAvg);
  const count = Number(ratingCount);
  return Number.isFinite(avg) && Number.isFinite(count) && avg > 0 && Math.trunc(count) > 0;
}

/**
 * Formats course duration strictly in hours (unlike utils.formatDuration which formats video seconds).
 * Returns null when duration_hours <= 0 so callers can hide missing durations cleanly.
 */
export function formatCourseHoursLabel(hours: number | null | undefined): string | null {
  if (!hasPositiveCourseDuration(hours)) {
    return null;
  }
  const num = Number(hours);
  const normalized = Number.isInteger(num) ? num : Number(num.toFixed(1));
  return `${normalized} ${normalized === 1 ? 'Hour' : 'Hours'}`;
}

/**
 * Formats course duration strictly in days with proper singular/plural wording.
 * Returns null when duration_days <= 0 / null / undefined.
 */
export function formatCourseDaysLabel(days: number | null | undefined): string | null {
  if (!hasPositiveCourseDays(days)) {
    return null;
  }
  const normalized = Math.trunc(Number(days));
  return `${normalized} ${normalized === 1 ? 'Day' : 'Days'}`;
}

/**
 * Formats configured hours and days independently without deriving one from the other.
 */
export function formatCourseDurationLabel(
  hours: number | null | undefined,
  days?: number | null | undefined
): string | null {
  const parts = [formatCourseHoursLabel(hours), formatCourseDaysLabel(days)].filter(
    (part): part is string => Boolean(part)
  );
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function buildCourseCurriculumSummary(
  totalModules: number | null | undefined,
  totalLessons: number | null | undefined,
  durationHours: number | null | undefined,
  durationDays?: number | null | undefined
): string | null {
  const parts: string[] = [];
  const mods = Number(totalModules);
  if (Number.isFinite(mods) && Math.trunc(mods) > 0) {
    const count = Math.trunc(mods);
    parts.push(`${count} ${count === 1 ? 'Module' : 'Modules'}`);
  }
  if (hasPositiveLessons(totalLessons)) {
    const count = Math.trunc(Number(totalLessons));
    parts.push(`${count} ${count === 1 ? 'Lesson' : 'Lessons'}`);
  }
  const durationLabel = formatCourseDurationLabel(durationHours, durationDays);
  if (durationLabel) {
    parts.push(`${durationLabel} total length`);
  }
  return parts.length > 0 ? parts.join(' • ') : null;
}

/**
 * Builds Schema.org Course JSON-LD without fabricating zero courseWorkload or zero AggregateRating.
 */
export function buildCourseJsonLd(
  course: CourseDetailPayload,
  siteUrl: string
): Record<string, unknown> {
  const reviewCount = Number(course.social_proof?.reviews_summary?.review_count || 0);
  const averageRating = Number(course.social_proof?.reviews_summary?.average_rating || 0);

  const courseInstance: Record<string, unknown> = {
    '@type': 'CourseInstance',
    courseMode: course.basic.mode || 'Online',
  };

  const durationLabel = formatCourseDurationLabel(
    course.basic.duration_hours,
    course.basic.duration_days
  );
  if (durationLabel) {
    courseInstance.courseWorkload = durationLabel;
  }

  const courseJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.basic.course_name,
    description: course.basic.short_description || course.basic.description,
    url: `${siteUrl}/courses/${course.basic.slug}`,
    provider: {
      '@type': 'Organization',
      name: 'Vidyarthiwala',
      url: siteUrl,
    },
    hasCourseInstance: courseInstance,
  };

  if (shouldShowCourseRating(averageRating, reviewCount)) {
    courseJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: averageRating.toFixed(1),
      reviewCount,
      bestRating: '5',
      worstRating: '1',
    };
  }

  return courseJsonLd;
}
