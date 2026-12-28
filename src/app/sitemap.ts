import { MetadataRoute } from 'next';
import { serverFetch } from '@/lib/api/server';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { CourseCard, InstructorProfile } from '@/types/course';
import type { HomepageCategory } from '@/types/homepage';
import { BlogPost } from '@/types/blog';
import { PaginatedResponse, ApiResponse } from '@/types/api';
import { getSiteUrl } from '@/lib/site-url';
import { shouldIndexInstructorProfile } from '@/lib/seo/instructor-indexing';

const STATIC_LAST_MODIFIED = '2026-12-20T00:00:00.000Z';

function resolveStableLastModified(
  updatedAt?: string | null,
  createdAt?: string | null,
  fallback: string = STATIC_LAST_MODIFIED
): string {
  const candidate = (updatedAt || createdAt || '').trim();
  if (candidate && Number.isFinite(Date.parse(candidate))) {
    return candidate;
  }
  return fallback;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${siteUrl}/courses`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/categories`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/instructors`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/why-choose-us`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/faq`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${siteUrl}/refund-policy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  let courseRoutes: MetadataRoute.Sitemap = [];
  const populatedCategorySlugs = new Set<string>();
  const populatedSubcategorySlugs = new Set<string>();
  const instructorCourseCounts = new Map<number, number>();

  try {
    const coursesRes = await serverFetch<PaginatedResponse<CourseCard>>(
      `${API_ENDPOINTS.courses.list}?limit=100`,
      { publicCache: true, revalidate: 3600 }
    );
    const raw = coursesRes?.data;
    const courses = Array.isArray(raw) ? raw : ((raw as unknown as { data?: CourseCard[] })?.data || []);
    courseRoutes = courses.map((course) => {
      const catSlug = course.category?.slug || course.category_slug;
      const subSlug = course.subcategory?.slug || course.subcategory_slug;
      if (catSlug) populatedCategorySlugs.add(catSlug);
      if (subSlug) populatedSubcategorySlugs.add(subSlug);

      const insId = Number(course.instructor?.id ?? 0);
      if (Number.isInteger(insId) && insId > 0) {
        instructorCourseCounts.set(insId, (instructorCourseCounts.get(insId) || 0) + 1);
      }

      return {
        url: `${siteUrl}/courses/${course.slug}`,
        lastModified: resolveStableLastModified(course.updated_at, course.created_at),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      };
    });
  } catch {
    courseRoutes = [];
  }

  let categoryRoutes: MetadataRoute.Sitemap = [];
  try {
    const catRes = await serverFetch<ApiResponse<HomepageCategory[]>>(
      `${API_ENDPOINTS.categories.list}?include=subcategories`,
      { publicCache: true, revalidate: 86400 }
    );
    const categories = (catRes?.data as unknown as HomepageCategory[]) || [];
    if (Array.isArray(categories)) {
      for (const cat of categories) {
        const rawCatCount = cat.total_courses ?? cat.course_count;
        const catHasCourses =
          populatedCategorySlugs.has(cat.slug) ||
          (rawCatCount !== undefined && Number(rawCatCount) > 0);

        if (catHasCourses) {
          categoryRoutes.push({
            url: `${siteUrl}/categories/${cat.slug}`,
            lastModified: resolveStableLastModified(cat.updated_at, cat.created_at),
            changeFrequency: 'weekly' as const,
            priority: 0.7,
          });
        }

        if (Array.isArray(cat.subcategories)) {
          for (const sub of cat.subcategories) {
            if (!sub.slug) continue;
            const rawSubCount = sub.total_courses ?? sub.course_count;
            const subHasCourses =
              populatedSubcategorySlugs.has(sub.slug) ||
              (rawSubCount !== undefined && Number(rawSubCount) > 0);

            if (subHasCourses) {
              categoryRoutes.push({
                url: `${siteUrl}/categories/${cat.slug}/${sub.slug}`,
                lastModified: resolveStableLastModified(sub.updated_at, sub.created_at),
                changeFrequency: 'weekly' as const,
                priority: 0.6,
              });
            }
          }
        }
      }
    }
  } catch {
    categoryRoutes = [];
  }

  let instructorRoutes: MetadataRoute.Sitemap = [];
  try {
    const insRes = await serverFetch<ApiResponse<InstructorProfile[]>>(
      API_ENDPOINTS.instructors.list,
      { publicCache: true, revalidate: 86400 }
    );
    const instructors = (insRes?.data as unknown as InstructorProfile[]) || [];
    if (Array.isArray(instructors)) {
      instructorRoutes = instructors
        .filter((ins) => {
          const coursesCount =
            instructorCourseCounts.get(Number(ins.id)) ?? Number(ins.course_count || 0);
          return shouldIndexInstructorProfile({ instructor: ins, coursesCount });
        })
        .map((ins) => ({
          url: `${siteUrl}/instructors/${ins.id}`,
          lastModified: resolveStableLastModified(ins.updated_at, ins.created_at),
          changeFrequency: 'monthly' as const,
          priority: 0.6,
        }));
    }
  } catch {
    instructorRoutes = [];
  }

  let blogRoutes: MetadataRoute.Sitemap = [];
  try {
    const blogsRes = await serverFetch<PaginatedResponse<BlogPost>>(
      `${API_ENDPOINTS.blogs.list}?limit=100`,
      { publicCache: true, revalidate: 3600 }
    );
    const raw = blogsRes?.data;
    const blogs = Array.isArray(raw)
      ? raw
      : ((raw as unknown as { data?: BlogPost[] })?.data || []);

    const seenSlugs = new Set<string>();
    for (const blog of blogs) {
      if (blog.slug && !seenSlugs.has(blog.slug) && blog.status === 'published') {
        seenSlugs.add(blog.slug);
        blogRoutes.push({
          url: `${siteUrl}/blog/${blog.slug}`,
          lastModified: resolveStableLastModified(blog.updated_at, blog.published_at),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        });
      }
    }
  } catch {
    blogRoutes = [];
  }

  return [...staticRoutes, ...courseRoutes, ...categoryRoutes, ...instructorRoutes, ...blogRoutes];
}
