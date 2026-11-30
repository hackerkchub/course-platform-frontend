import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  BlogPost,
  BlogCategory,
  BlogTag,
  CreateBlogPayload,
  UpdateBlogPayload,
  ReviewBlogPayload,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  CreateTagPayload,
  UpdateTagPayload,
} from '@/types/blog';
import { PaginatedResponse, ApiResponse } from '@/types/api';

export interface AdminBlogListParams {
  page?: number;
  limit?: number;
  status?: string;
  category_id?: number;
  author_id?: number;
  search?: string;
  sort?: string;
  from_date?: string;
  to_date?: string;
}

export interface AdminBlogListResult {
  blogs: BlogPost[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

export interface BlogAuthor {
  id: number;
  name: string;
  email?: string;
  avatar?: string;
}

export interface AdminTagListResult {
  tags: (BlogTag & { blog_count?: number; created_at?: string })[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

/**
 * Fetch all articles with administrative filters and pagination
 */
export async function fetchAdminBlogs(
  params: AdminBlogListParams = {}
): Promise<AdminBlogListResult> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.status && params.status !== 'all') query.set('status', params.status);
  if (params.category_id) query.set('category_id', String(params.category_id));
  if (params.author_id) query.set('author_id', String(params.author_id));
  if (params.search) query.set('search', params.search);
  if (params.sort) query.set('sort', params.sort);
  if (params.from_date) query.set('from_date', params.from_date);
  if (params.to_date) query.set('to_date', params.to_date);

  const qs = query.toString();
  const url = qs ? `${API_ENDPOINTS.adminBlogs.list}?${qs}` : API_ENDPOINTS.adminBlogs.list;

  const res = await apiClient.get<PaginatedResponse<BlogPost>>(url);
  const raw = res.data?.data;
  const blogs: BlogPost[] = Array.isArray(raw)
    ? raw
    : ((raw as unknown as { data?: BlogPost[] })?.data || []);

  const total = res.data?.pagination?.total ?? blogs.length;
  const totalPages =
    res.data?.pagination?.total_pages ??
    res.data?.pagination?.totalPages ??
    (Math.ceil(total / (params.limit || 20)) || 1);

  return {
    blogs,
    total,
    totalPages,
    page: params.page || 1,
    limit: params.limit || 20,
  };
}

/**
 * Retrieve article by ID with review history
 */
export async function fetchAdminBlogById(id: number | string): Promise<BlogPost> {
  const res = await apiClient.get<ApiResponse<BlogPost>>(API_ENDPOINTS.adminBlogs.byId(id));
  return res.data.data;
}

/**
 * Create a new article with administrative privileges (draft, published, or scheduled)
 */
export async function createAdminBlog(
  payload: CreateBlogPayload
): Promise<BlogPost> {
  const res = await apiClient.post<ApiResponse<BlogPost>>(
    API_ENDPOINTS.adminBlogs.create,
    payload
  );
  return res.data.data;
}

/**
 * Update article content, metadata, is_featured, or status
 */
export async function updateAdminBlog(
  id: number | string,
  payload: UpdateBlogPayload
): Promise<BlogPost> {
  const res = await apiClient.patch<ApiResponse<BlogPost>>(
    API_ENDPOINTS.adminBlogs.update(id),
    payload
  );
  return res.data.data;
}

/**
 * Moderate article submission (Approve or Reject)
 */
export async function reviewAdminBlog(
  id: number | string,
  payload: ReviewBlogPayload
): Promise<BlogPost> {
  const res = await apiClient.post<ApiResponse<BlogPost>>(
    API_ENDPOINTS.adminBlogs.review(id),
    payload
  );
  return res.data.data;
}

/**
 * Immediately publish an approved or draft article
 */
export async function publishAdminBlog(id: number | string): Promise<BlogPost> {
  const res = await apiClient.post<ApiResponse<BlogPost>>(API_ENDPOINTS.adminBlogs.publish(id));
  return res.data.data;
}

/**
 * Unpublish a published article back to draft
 */
export async function unpublishAdminBlog(id: number | string): Promise<BlogPost> {
  const res = await apiClient.post<ApiResponse<BlogPost>>(API_ENDPOINTS.adminBlogs.unpublish(id));
  return res.data.data;
}

/**
 * Soft-delete an article
 */
export async function deleteAdminBlog(id: number | string): Promise<boolean> {
  const res = await apiClient.delete<ApiResponse<{ message: string }>>(
    API_ENDPOINTS.adminBlogs.delete(id)
  );
  return Boolean(res.data?.success);
}

// ============================================================================
// Category Administration
// ============================================================================

export async function fetchAdminCategories(): Promise<BlogCategory[]> {
  const res = await apiClient.get<ApiResponse<BlogCategory[]>>(
    API_ENDPOINTS.adminBlogs.categories
  );
  return res.data.data || [];
}

export async function createAdminCategory(payload: CreateCategoryPayload): Promise<BlogCategory> {
  const res = await apiClient.post<ApiResponse<BlogCategory>>(
    API_ENDPOINTS.adminBlogs.categories,
    payload
  );
  return res.data.data;
}

export async function updateAdminCategory(
  id: number | string,
  payload: UpdateCategoryPayload
): Promise<BlogCategory> {
  const res = await apiClient.patch<ApiResponse<BlogCategory>>(
    API_ENDPOINTS.adminBlogs.categoryById(id),
    payload
  );
  return res.data.data;
}

export async function deleteAdminCategory(id: number | string): Promise<boolean> {
  const res = await apiClient.delete<ApiResponse<{ message: string }>>(
    API_ENDPOINTS.adminBlogs.categoryById(id)
  );
  return Boolean(res.data?.success);
}

// ============================================================================
// Tag Administration
// ============================================================================

export async function fetchAdminTags(params: {
  page?: number;
  limit?: number;
  search?: string;
} = {}): Promise<AdminTagListResult> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search) query.set('search', params.search);

  const qs = query.toString();
  const url = qs ? `${API_ENDPOINTS.adminBlogs.tags}?${qs}` : API_ENDPOINTS.adminBlogs.tags;

  const res = await apiClient.get<PaginatedResponse<BlogTag & { blog_count?: number; created_at?: string }>>(url);
  const raw = res.data?.data;
  const tags = Array.isArray(raw)
    ? raw
    : ((raw as unknown as { data?: (BlogTag & { blog_count?: number })[] })?.data || []);

  const total = res.data?.pagination?.total ?? tags.length;
  const totalPages =
    res.data?.pagination?.total_pages ??
    res.data?.pagination?.totalPages ??
    (Math.ceil(total / (params.limit || 20)) || 1);

  return {
    tags,
    total,
    totalPages,
    page: params.page || 1,
    limit: params.limit || 20,
  };
}

export async function createAdminTag(payload: CreateTagPayload): Promise<BlogTag> {
  const res = await apiClient.post<ApiResponse<BlogTag>>(
    API_ENDPOINTS.adminBlogs.tags,
    payload
  );
  return res.data.data;
}

export async function updateAdminTag(
  id: number | string,
  payload: UpdateTagPayload
): Promise<BlogTag> {
  const res = await apiClient.patch<ApiResponse<BlogTag>>(
    API_ENDPOINTS.adminBlogs.tagById(id),
    payload
  );
  return res.data.data;
}

export async function deleteAdminTag(id: number | string): Promise<boolean> {
  const res = await apiClient.delete<ApiResponse<{ message: string }>>(
    API_ENDPOINTS.adminBlogs.tagById(id)
  );
  return Boolean(res.data?.success);
}

export async function fetchAdminBlogAuthors(): Promise<BlogAuthor[]> {
  const res = await apiClient.get<ApiResponse<BlogAuthor[]>>(API_ENDPOINTS.adminBlogs.authors);
  return res.data?.data || [];
}
