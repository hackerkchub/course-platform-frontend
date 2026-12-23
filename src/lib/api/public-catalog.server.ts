import { cache } from 'react';
import { serverFetch } from './server';
import { API_ENDPOINTS } from './endpoints';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  Category,
  Subcategory,
  CourseCard,
  CourseDetailPayload,
  InstructorProfile,
} from '@/types/course';
import type { HomepageCategory } from '@/types/homepage';

function extractArray<T>(raw: unknown, nestedKey?: string): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (nestedKey && Array.isArray(obj[nestedKey])) return obj[nestedKey] as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

export function unwrapCategoryPayload(data: unknown): {
  category: Category | null;
  subcategories?: Subcategory[];
} {
  if (!data || typeof data !== 'object') return { category: null };
  const record = data as { category?: Category; subcategories?: Subcategory[] } & Partial<Category>;
  if (record.category && typeof record.category === 'object') {
    return { category: record.category, subcategories: record.subcategories };
  }
  return { category: record.name ? (record as Category) : null };
}

export function unwrapSubcategoryPayload(data: unknown): {
  subcategory: Subcategory | null;
  courses?: CourseCard[];
} {
  if (!data || typeof data !== 'object') return { subcategory: null };
  const record = data as { subcategory?: Subcategory; courses?: CourseCard[] } & Partial<Subcategory>;
  if (record.subcategory && typeof record.subcategory === 'object') {
    return { subcategory: record.subcategory, courses: record.courses };
  }
  return { subcategory: record.name ? (record as Subcategory) : null };
}

export const getServerHomepageCourses = cache(async (): Promise<CourseCard[]> => {
  try {
    const res = await serverFetch<PaginatedResponse<CourseCard>>(
      `${API_ENDPOINTS.courses.list}?limit=9`,
      { publicCache: true, revalidate: 60, tags: ['courses'] }
    );
    return extractArray<CourseCard>(res?.data);
  } catch {
    return [];
  }
});

export interface DiscoveryFeedData {
  recommended_for_you?: CourseCard[];
}

export const getServerHomepageDiscovery = cache(async (): Promise<CourseCard[]> => {
  try {
    const res = await serverFetch<DiscoveryFeedData>(
      '/api/discovery?featuredLimit=6&recommendedLimit=4',
      { publicCache: true, revalidate: 60, tags: ['courses', 'homepage'] }
    );
    const payload = res?.data as unknown as DiscoveryFeedData | undefined;
    return Array.isArray(payload?.recommended_for_you) ? payload.recommended_for_you : [];
  } catch {
    return [];
  }
});

export interface CatalogQueryResult {
  courses: CourseCard[];
  totalCourses: number;
  totalPages: number;
  unavailable: boolean;
}

export const getServerCoursesCatalog = cache(
  async (queryString: string, limit: number): Promise<CatalogQueryResult> => {
    try {
      const res = await serverFetch<PaginatedResponse<CourseCard>>(
        `${API_ENDPOINTS.courses.list}?${queryString}`,
        { publicCache: true, revalidate: 60, tags: ['courses'] }
      );
      const courses = extractArray<CourseCard>(res?.data);
      const totalCourses = res?.pagination?.total ?? courses.length;
      const totalPages =
        res?.pagination?.total_pages ??
        res?.pagination?.totalPages ??
        Math.ceil(totalCourses / limit) ??
        1;
      return { courses, totalCourses, totalPages, unavailable: false };
    } catch {
      return { courses: [], totalCourses: 0, totalPages: 1, unavailable: true };
    }
  }
);

export const getServerCoursePublicBySlug = cache(
  async (slug: string): Promise<CourseDetailPayload | null> => {
    const res = await serverFetch<ApiResponse<CourseDetailPayload>>(
      API_ENDPOINTS.courses.bySlug(slug),
      { publicCache: true, revalidate: 120, tags: ['courses', `course-${slug}`] }
    );
    return (res?.data as unknown as CourseDetailPayload) || null;
  }
);

export const getServerRelatedCourses = cache(
  async (categorySlug?: string): Promise<CourseCard[]> => {
    try {
      const fetchUrl = categorySlug
        ? `${API_ENDPOINTS.courses.list}?category=${encodeURIComponent(categorySlug)}&limit=6`
        : `${API_ENDPOINTS.courses.list}?limit=6`;
      const relRes = await serverFetch<PaginatedResponse<CourseCard>>(fetchUrl, {
        publicCache: true,
        revalidate: 120,
        tags: ['courses'],
      });
      return extractArray<CourseCard>(relRes?.data);
    } catch {
      return [];
    }
  }
);

export const getServerCategoriesWithSubcategories = cache(async (): Promise<HomepageCategory[]> => {
  try {
    const res = await serverFetch<ApiResponse<HomepageCategory[]>>(
      `${API_ENDPOINTS.categories.list}?include=subcategories`,
      { publicCache: true, revalidate: 300, tags: ['categories'] }
    );
    return extractArray<HomepageCategory>(res?.data);
  } catch {
    return [];
  }
});

export const getServerCategoriesList = cache(async (): Promise<Category[]> => {
  try {
    const res = await serverFetch<ApiResponse<Category[]>>(API_ENDPOINTS.categories.list, {
      publicCache: true,
      revalidate: 300,
      tags: ['categories'],
    });
    return extractArray<Category>(res?.data);
  } catch {
    return [];
  }
});

export const getServerCategoryBySlug = cache(async (slug: string) => {
  const res = await serverFetch<ApiResponse<Category | { category: Category }>>(
    API_ENDPOINTS.categories.bySlug(slug),
    { publicCache: true, revalidate: 300, tags: ['categories', `category-${slug}`] }
  );
  return unwrapCategoryPayload(res?.data);
});

export const getServerSubcategoriesByCategorySlug = cache(async (slug: string): Promise<Subcategory[]> => {
  const res = await serverFetch<ApiResponse<Subcategory[]>>(
    API_ENDPOINTS.subcategories.byCategorySlug(slug),
    { publicCache: true, revalidate: 300, tags: ['categories', `category-${slug}`] }
  );
  return extractArray<Subcategory>(res?.data);
});

export const getServerCategoryCourses = cache(
  async (slug: string, limit = 24): Promise<CourseCard[]> => {
    const res = await serverFetch<PaginatedResponse<CourseCard>>(
      `${API_ENDPOINTS.courses.list}?category=${encodeURIComponent(slug)}&limit=${limit}`,
      { publicCache: true, revalidate: 120, tags: ['courses', `category-${slug}`] }
    );
    return extractArray<CourseCard>(res?.data);
  }
);

export const getServerSubcategoryBySlug = cache(async (slug: string, subSlug: string) => {
  const res = await serverFetch<ApiResponse<Subcategory | { subcategory: Subcategory }>>(
    API_ENDPOINTS.subcategories.detail(slug, subSlug),
    { publicCache: true, revalidate: 300, tags: ['categories', `category-${slug}-${subSlug}`] }
  );
  return unwrapSubcategoryPayload(res?.data);
});

export const getServerSubcategoryCourses = cache(
  async (slug: string, subSlug: string, limit = 24): Promise<CourseCard[]> => {
    const res = await serverFetch<PaginatedResponse<CourseCard>>(
      `${API_ENDPOINTS.courses.list}?category=${encodeURIComponent(slug)}&subcategory=${encodeURIComponent(subSlug)}&limit=${limit}`,
      { publicCache: true, revalidate: 120, tags: ['courses', `category-${slug}-${subSlug}`] }
    );
    return extractArray<CourseCard>(res?.data);
  }
);

export const getServerInstructorsList = cache(async (): Promise<InstructorProfile[]> => {
  try {
    const res = await serverFetch<ApiResponse<InstructorProfile[]>>(
      API_ENDPOINTS.instructors.list,
      { publicCache: true, revalidate: 300, tags: ['instructors'] }
    );
    return extractArray<InstructorProfile>(res?.data);
  } catch {
    return [];
  }
});

export const getServerInstructorById = cache(
  async (id: number): Promise<InstructorProfile | null> => {
    const res = await serverFetch<ApiResponse<InstructorProfile>>(
      API_ENDPOINTS.instructors.byId(id),
      { publicCache: true, revalidate: 300, tags: ['instructors', `instructor-${id}`] }
    );
    return (res?.data as unknown as InstructorProfile) || null;
  }
);

export const getServerInstructorCourses = cache(
  async (id: number, limit = 12): Promise<CourseCard[]> => {
    const res = await serverFetch<PaginatedResponse<CourseCard>>(
      `${API_ENDPOINTS.courses.list}?instructor_id=${id}&limit=${limit}`,
      { publicCache: true, revalidate: 120, tags: ['courses', `instructor-${id}`] }
    );
    return extractArray<CourseCard>(res?.data);
  }
);
