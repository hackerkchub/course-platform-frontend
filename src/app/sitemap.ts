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
const SITEMAP_PAGE_LIMIT = 100;
const MAX_SITEMAP_PAGES = 50;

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

function logSitemapError(resource: string, err: unknown, page?: number): void {
  const payload: Record<string, unknown> = {
    event: 'sitemap_fetch_error',
    resource,
    message: err instanceof Error ? err.message : 'Unknown sitemap fetch failure',
  };
  if (typeof page === 'number') {
    payload.page = page;
  }
  if (typeof err === 'object' && err !== null && 'status' in err) {
    payload.status = (err as { status?: unknown }).status;
  }
  console.error(JSON.stringify(payload));
}

async function fetchAllPaginatedSitemapItems<T>(
  baseEndpoint: string,
  resourceName: string,
  revalidate: number
): Promise<T[]> {
  const collected: T[] = [];

  for (let page = 1; page <= MAX_SITEMAP_PAGES; page += 1) {
    try {
      const separator = baseEndpoint.includes('?') ? '&' : '?';
      const url = `${baseEndpoint}${separator}page=${page}&limit=${SITEMAP_PAGE_LIMIT}`;
      const res = await serverFetch<PaginatedResponse<T>>(url, {
        publicCache: true,
        revalidate,
      });

      const raw = res?.data;
      const items: T[] = Array.isArray(raw)
        ? raw
        : ((raw as unknown as { data?: T[] })?.data || []);

      if (items.length === 0) {
        break;
      }

      collected.push(...items);

      const rawTotalPages = res?.pagination?.total_pages ?? res?.pagination?.totalPages;
      const totalPages = typeof rawTotalPages === 'number' && Number.isFinite(rawTotalPages)
        ? Math.max(1, Math.trunc(rawTotalPages))
        : null;

      if (totalPages !== null) {
        if (page >= totalPages) {
          break;
        }
      } else if (items.length < SITEMAP_PAGE_LIMIT) {
        break;
      }
    } catch (err) {
      logSitemapError(resourceName, err, page);
      break;
    }
  }

  return collected;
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

  const courseRoutes: MetadataRoute.Sitemap = [];
  const populatedCategorySlugs = new Set<string>();
  const populatedSubcategorySlugs = new Set<string>();
  const instructorCourseCounts = new Map<number, number>();
  const seenCourseSlugs = new Set<string>();

  const courses = await fetchAllPaginatedSitemapItems<CourseCard>(
    API_ENDPOINTS.courses.list,
    'courses',
    3600
  );

  for (const course of courses) {
    if (!course.slug || seenCourseSlugs.has(course.slug)) continue;
    seenCourseSlugs.add(course.slug);

    const catSlug = course.category?.slug || course.category_slug;
    const subSlug = course.subcategory?.slug || course.subcategory_slug;
    if (catSlug) populatedCategorySlugs.add(catSlug);
    if (subSlug) populatedSubcategorySlugs.add(subSlug);

    const insId = Number(course.instructor?.id ?? 0);
    if (Number.isInteger(insId) && insId > 0) {
      instructorCourseCounts.set(insId, (instructorCourseCounts.get(insId) || 0) + 1);
    }

    courseRoutes.push({
      url: `${siteUrl}/courses/${course.slug}`,
      lastModified: resolveStableLastModified(course.updated_at, course.created_at),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    });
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
  } catch (err) {
    logSitemapError('categories', err);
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
  } catch (err) {
    logSitemapError('instructors', err);
    instructorRoutes = [];
  }

  const blogRoutes: MetadataRoute.Sitemap = [];
  const blogs = await fetchAllPaginatedSitemapItems<BlogPost>(
    API_ENDPOINTS.blogs.list,
    'blogs',
    3600
  );
  const seenBlogSlugs = new Set<string>();
  for (const blog of blogs) {
    if (blog.slug && !seenBlogSlugs.has(blog.slug) && blog.status === 'published') {
      seenBlogSlugs.add(blog.slug);
      blogRoutes.push({
        url: `${siteUrl}/blog/${blog.slug}`,
        lastModified: resolveStableLastModified(blog.updated_at, blog.published_at),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      });
    }
  }

  return [...staticRoutes, ...courseRoutes, ...categoryRoutes, ...instructorRoutes, ...blogRoutes];
}
