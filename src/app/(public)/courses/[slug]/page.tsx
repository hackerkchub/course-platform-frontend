import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { serverFetch } from '@/lib/api/server';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { hasServerAuthCookies } from '@/lib/auth/server-auth';
import {
  getServerCoursePublicBySlug,
  getServerRelatedCourses,
} from '@/lib/api/public-catalog.server';
import { CourseDetailPayload, CourseCard as CourseCardType } from '@/types/course';
import { ApiResponse } from '@/types/api';
import { CourseDetailView } from '@/components/courses/course-detail-view';
import { normalizeCourseCard } from '@/lib/courses/normalizer';
import { getSiteUrl, stripBrandTitleSuffix } from '@/lib/site-url';

const siteUrl = getSiteUrl();

interface CourseDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const course = await getServerCoursePublicBySlug(slug);
    if (!course || !course.basic) {
      return {
        title: 'Course Not Found',
      };
    }

    const cleanSeoTitle = stripBrandTitleSuffix(course.seo?.seo_title);
    const title = cleanSeoTitle || course.basic.course_name;
    const fullSocialTitle = `${title} | Vidyarthiwala`;
    const description =
      course.seo?.seo_description ||
      course.basic.short_description ||
      'Master modern software engineering with verified curriculum and veteran mentorship on Vidyarthiwala.';
    const ogImage = course.seo?.og_image_url || course.media?.thumbnail_url || `${siteUrl}/brand/vidyarthiwala-og.png`;
    const canonical = `${siteUrl}/courses/${slug}`;

    return {
      title,
      description,
      alternates: {
        canonical,
      },
      openGraph: {
        title: fullSocialTitle,
        description,
        url: canonical,
        siteName: 'Vidyarthiwala',
        images: [
          {
            url: ogImage,
            width: 1200,
            height: 630,
            alt: course.basic.course_name,
          },
        ],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: fullSocialTitle,
        description,
        images: [ogImage],
      },
    };
  } catch {
    return {
      title: 'Engineering Courses & Cohorts',
    };
  }
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { slug } = await params;

  let course: CourseDetailPayload | null = null;
  const hasAuthCookie = await hasServerAuthCookies();

  try {
    if (hasAuthCookie) {
      // Logged-in request: fetch personalized enrollment/wishlist flags uncached;
      // fall back to public cached course details only if a transient backend/429 error occurs.
      try {
        const res = await serverFetch<ApiResponse<CourseDetailPayload>>(
          API_ENDPOINTS.courses.bySlug(slug),
          { cache: 'no-store' }
        );
        course = (res?.data as unknown as CourseDetailPayload) || null;
      } catch (authErr: unknown) {
        const authStatus = (authErr as { status?: number })?.status;
        if (authStatus === 404) {
          notFound();
        }
        course = await getServerCoursePublicBySlug(slug);
      }
    } else {
      // Public/crawler request: deduplicated with generateMetadata via React cache() + ISR TTL
      course = await getServerCoursePublicBySlug(slug);
    }
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status === 404) {
      notFound();
    }
    // Safe error handling for network failures, timeouts, and backend 5xx
    throw new Error('Course catalog service is temporarily unavailable');
  }

  if (!course || !course.basic) {
    notFound();
  }

  // Fetch related courses from the same category, or popular catalog (ISR cached)
  const list = await getServerRelatedCourses(course.basic.category?.slug);
  const relatedCourses: CourseCardType[] = list
    .filter((c) => c.id !== course?.basic.id && c.slug !== course?.basic.slug)
    .slice(0, 3)
    .map((c) => normalizeCourseCard(c));

  // Structured Data (JSON-LD — pricing/offers omitted intentionally while prices are hidden publicly)
  const reviewCount = Number(course.social_proof?.reviews_summary?.review_count || 0);
  const averageRating = Number(course.social_proof?.reviews_summary?.average_rating || 0);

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
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: course.basic.mode || 'Online',
      courseWorkload: `${course.basic.duration_hours} Hours`,
    },
  };

  // Only emit aggregateRating when review_count > 0 and average_rating > 0
  if (reviewCount > 0 && averageRating > 0) {
    courseJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: averageRating.toFixed(1),
      reviewCount: reviewCount,
      bestRating: '5',
      worstRating: '1',
    };
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Courses',
        item: `${siteUrl}/courses`,
      },
      ...(course.basic.category
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: course.basic.category.name,
              item: `${siteUrl}/categories/${course.basic.category.slug}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: course.basic.course_name,
              item: `${siteUrl}/courses/${course.basic.slug}`,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 3,
              name: course.basic.course_name,
              item: `${siteUrl}/courses/${course.basic.slug}`,
            },
          ]),
    ],
  };

  return (
    <>
      {/* Inject JSON-LD Scripts */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }}
      />

      <CourseDetailView course={course} relatedCourses={relatedCourses} />
    </>
  );
}
