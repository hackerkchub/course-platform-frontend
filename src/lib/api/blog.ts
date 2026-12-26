import { cache } from 'react';
import { serverFetch } from './server';
import { API_ENDPOINTS } from './endpoints';
import { BlogPost, BlogCategory, BlogTag, BlogListParams } from '@/types/blog';
import { PaginatedResponse, ApiResponse } from '@/types/api';

export interface BlogListResult {
  blogs: BlogPost[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

/**
 * Server-side blog fetchers for React Server Components (RSC)
 */

const getCachedPublicBlogs = cache(
  async (endpoint: string, page: number, limit: number): Promise<BlogListResult> => {
    try {
      const res = await serverFetch<PaginatedResponse<BlogPost>>(endpoint, {
        publicCache: true,
        revalidate: 60, // Revalidate every minute
      });
      const raw = res?.data;
      const blogs: BlogPost[] = Array.isArray(raw)
        ? raw
        : ((raw as unknown as { data?: BlogPost[] })?.data || []);

      const total = res?.pagination?.total ?? blogs.length;
      const totalPages =
        res?.pagination?.total_pages ??
        res?.pagination?.totalPages ??
        (Math.ceil(total / limit) || 1);

      return {
        blogs,
        total,
        totalPages,
        page,
        limit,
      };
    } catch (error) {
      console.error('[getServerPublicBlogs] Error fetching blogs:', error);
      return {
        blogs: [],
        total: 0,
        totalPages: 1,
        page,
        limit,
      };
    }
  }
);

export async function getServerPublicBlogs(params: BlogListParams = {}): Promise<BlogListResult> {
  const page = params.page || 1;
  const limit = params.limit || 12;

  const query = new URLSearchParams();
  query.set('page', String(page));
  query.set('limit', String(limit));
  if (params.category) query.set('category', params.category);
  if (params.tag) query.set('tag', params.tag);
  if (params.search) query.set('search', params.search);
  if (params.sort) query.set('sort', params.sort);

  return getCachedPublicBlogs(`${API_ENDPOINTS.blogs.list}?${query.toString()}`, page, limit);
}

export const getServerPublicFeaturedBlogs = cache(async (): Promise<BlogPost[]> => {
  try {
    const res = await serverFetch<ApiResponse<BlogPost[]>>(API_ENDPOINTS.blogs.featured, {
      publicCache: true,
      revalidate: 300,
    });
    const raw = res?.data;
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: BlogPost[] }).data)) {
      return (raw as { data: BlogPost[] }).data;
    }
    return [];
  } catch (error) {
    console.error('[getServerPublicFeaturedBlogs] Error fetching featured blogs:', error);
    return [];
  }
});

export const getServerPublicBlogBySlug = cache(async (slug: string): Promise<BlogPost | null> => {
  try {
    const res = await serverFetch<ApiResponse<BlogPost>>(API_ENDPOINTS.blogs.bySlug(slug), {
      publicCache: true,
      revalidate: 60,
    });
    const raw = res?.data;
    if (!raw) return null;
    if (typeof raw === 'object' && 'title' in raw) {
      return raw as unknown as BlogPost;
    }
    if (raw && typeof raw === 'object' && 'data' in raw) {
      return (raw as { data: BlogPost }).data || null;
    }
    return null;
  } catch {
    return null;
  }
});

export const getServerPublicCategories = cache(async (): Promise<BlogCategory[]> => {
  try {
    const res = await serverFetch<ApiResponse<BlogCategory[]>>(API_ENDPOINTS.blogs.categories, {
      publicCache: true,
      revalidate: 3600,
    });
    const raw = res?.data;
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: BlogCategory[] }).data)) {
      return (raw as { data: BlogCategory[] }).data;
    }
    return [];
  } catch (error) {
    console.error('[getServerPublicCategories] Error fetching categories:', error);
    return [];
  }
});

export const getServerPublicTags = cache(async (): Promise<BlogTag[]> => {
  try {
    const res = await serverFetch<ApiResponse<BlogTag[]>>(API_ENDPOINTS.blogs.tags, {
      publicCache: true,
      revalidate: 3600,
    });
    const raw = res?.data;
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: BlogTag[] }).data)) {
      return (raw as { data: BlogTag[] }).data;
    }
    return [];
  } catch (error) {
    console.error('[getServerPublicTags] Error fetching tags:', error);
    return [];
  }
});

export async function getServerRelatedBlogs(slug: string): Promise<BlogPost[]> {
  try {
    const res = await serverFetch<ApiResponse<BlogPost[]>>(API_ENDPOINTS.blogs.related(slug), {
      publicCache: true,
      revalidate: 300,
    });
    const raw = res?.data;
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: BlogPost[] }).data)) {
      return (raw as { data: BlogPost[] }).data;
    }
    return [];
  } catch {
    return [];
  }
}
