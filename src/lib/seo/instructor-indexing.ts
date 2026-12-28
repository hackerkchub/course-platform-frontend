import type { InstructorProfile } from '@/types/course';

export interface InstructorIndexingInput {
  instructor: Pick<InstructorProfile, 'bio' | 'designation' | 'experience_years' | 'course_count'> & {
    courses_count?: number;
  };
  coursesCount?: number;
}

const MIN_SUBSTANTIAL_BIO_CHARS = 220;
const MIN_SUBSTANTIAL_BIO_WORDS = 35;

/**
 * Determines whether a public faculty/instructor profile should be indexed and included in sitemap.xml.
 *
 * Rules:
 * 1. Any instructor with >= 1 active published course is always indexable.
 * 2. Zero-course instructors remain indexable ONLY if they carry substantial unique bio content
 *    (avoiding thin 1-sentence placeholder profiles in Google's index).
 */
export function shouldIndexInstructorProfile({
  instructor,
  coursesCount,
}: InstructorIndexingInput): boolean {
  const effectiveCoursesCount =
    typeof coursesCount === 'number'
      ? coursesCount
      : Number(instructor.course_count ?? instructor.courses_count ?? 0);

  if (Number.isFinite(effectiveCoursesCount) && effectiveCoursesCount > 0) {
    return true;
  }

  const bio = (instructor.bio || '').trim();
  const bioChars = bio.length;
  const bioWords = bio ? bio.split(/\s+/).filter(Boolean).length : 0;

  return bioChars >= MIN_SUBSTANTIAL_BIO_CHARS && bioWords >= MIN_SUBSTANTIAL_BIO_WORDS;
}
