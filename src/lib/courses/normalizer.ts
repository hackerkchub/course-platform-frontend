import type { CourseCard, CourseLevel, CourseMode } from '@/types/course';
import { resolveCoursePricing, type CoursePricingInput } from './pricing';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asNonEmptyString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Normalizes public catalog, search, discovery, and wishlist course records into
 * a single consistent CourseCard contract without inventing missing prices or ratings.
 */
export function normalizeCourseCard(rawInput: unknown): CourseCard {
  const raw = asRecord(rawInput);
  const categoryObj = asRecord(raw.category);
  const subcategoryObj = asRecord(raw.subcategory);
  const instructorObj = asRecord(raw.instructor);
  const pricingObj = asRecord(raw.pricing);
  const ratingObj = asRecord(raw.rating);
  const badgesObj = asRecord(raw.badges);
  const userStateObj = asRecord(raw.user_state);

  const pricing = resolveCoursePricing({
    price: (raw.price ?? pricingObj.price) as CoursePricingInput['price'],
    offer_price: (raw.offer_price ?? pricingObj.offer_price) as CoursePricingInput['offer_price'],
    is_free: (raw.is_free ?? pricingObj.is_free) as CoursePricingInput['is_free'],
    currency: (raw.currency ?? pricingObj.currency) as CoursePricingInput['currency'],
    pricing_status: (raw.pricing_status ?? pricingObj.pricing_status) as CoursePricingInput['pricing_status'],
  });

  const categoryName = asNonEmptyString(categoryObj.name ?? raw.category_name);
  const categorySlug = asNonEmptyString(categoryObj.slug ?? raw.category_slug);
  const subcategoryName = asNonEmptyString(subcategoryObj.name ?? raw.subcategory_name);
  const subcategorySlug = asNonEmptyString(subcategoryObj.slug ?? raw.subcategory_slug);

  const instructorName = asNonEmptyString(instructorObj.name ?? raw.instructor_name);
  const instructorId = asNumber(instructorObj.id ?? raw.instructor_id, 0);
  const instructorPhoto = asNonEmptyString(instructorObj.photo_url ?? raw.instructor_photo) || null;

  const ratingAvg = Math.max(
    0,
    asNumber(raw.rating_avg ?? ratingObj.average ?? raw.average_rating, 0)
  );
  const ratingCount = Math.max(
    0,
    Math.trunc(asNumber(raw.rating_count ?? ratingObj.count ?? raw.total_reviews, 0))
  );

  const isWishlisted = Boolean(
    raw.is_wishlisted ??
      raw.wishlisted ??
      userStateObj.is_wishlisted ??
      userStateObj.wishlisted ??
      false
  );

  const isEnrolled = Boolean(
    raw.is_enrolled ??
      raw.enrolled ??
      userStateObj.is_enrolled ??
      userStateObj.enrolled ??
      false
  );

  return {
    id: Math.trunc(asNumber(raw.id, 0)),
    course_code: asNonEmptyString(raw.course_code) || undefined,
    course_name: asNonEmptyString(raw.course_name ?? raw.name, 'Untitled Course'),
    slug: asNonEmptyString(raw.slug),
    url: asNonEmptyString(raw.url) || (asNonEmptyString(raw.slug) ? `/courses/${asNonEmptyString(raw.slug)}` : undefined),
    short_description: asNonEmptyString(raw.short_description),
    category: categoryName || categorySlug ? { name: categoryName, slug: categorySlug } : undefined,
    subcategory: subcategoryName || subcategorySlug ? { name: subcategoryName, slug: subcategorySlug } : undefined,
    category_name: categoryName || undefined,
    category_slug: categorySlug || undefined,
    subcategory_name: subcategoryName || undefined,
    subcategory_slug: subcategorySlug || undefined,
    instructor: instructorName
      ? {
          id: instructorId,
          name: instructorName,
          photo_url: instructorPhoto,
        }
      : null,
    course_level: asNonEmptyString(raw.course_level, 'beginner') as CourseLevel,
    language: asNonEmptyString(raw.language) || undefined,
    mode: (asNonEmptyString(raw.mode) || undefined) as CourseMode | undefined,
    duration_hours: Math.max(0, asNumber(raw.duration_hours, 0)),
    duration_days:
      raw.duration_days !== null &&
      raw.duration_days !== undefined &&
      raw.duration_days !== '' &&
      Number.isFinite(Number(raw.duration_days))
        ? Math.max(0, Math.trunc(asNumber(raw.duration_days, 0)))
        : null,
    total_lessons: Math.max(0, Math.trunc(asNumber(raw.total_lessons, 0))),
    thumbnail_url: asNonEmptyString(raw.thumbnail_url) || null,
    alt_text: asNonEmptyString(raw.alt_text) || null,
    price: pricing.originalPrice,
    offer_price: pricing.offerPrice,
    currency: pricing.currency,
    is_free: pricing.isFree,
    has_offer: pricing.hasOffer,
    discount_percentage: pricing.discountPercentage,
    pricing_status: pricing.status,
    rating_avg: Number(ratingAvg.toFixed(2)),
    rating_count: ratingCount,
    is_featured: Boolean(raw.is_featured ?? badgesObj.is_featured ?? false),
    is_trending: Boolean(raw.is_trending ?? badgesObj.is_trending ?? false),
    is_new: Boolean(raw.is_new ?? badgesObj.is_new ?? false),
    demo_enabled: raw.demo_enabled !== undefined ? Boolean(raw.demo_enabled) : undefined,
    next_batch_start: asNonEmptyString(raw.next_batch_start) || null,
    total_seats_available:
      raw.total_seats_available !== null && raw.total_seats_available !== undefined
        ? Math.trunc(asNumber(raw.total_seats_available, 0))
        : null,
    is_wishlisted: isWishlisted,
    is_enrolled: isEnrolled,
  };
}
