import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  BlogPost,
  BlogCategory,
  BlogTag,
  CreateBlogPayload,
  UpdateBlogPayload,
} from '@/types/blog';
import { PaginatedResponse, ApiResponse } from '@/types/api';

export interface InstructorBlogListParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface InstructorBlogListResult {
  blogs: BlogPost[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

/**
 * Fetch instructor's own articles with filters and pagination
 */
export async function fetchInstructorBlogs(
  params: InstructorBlogListParams = {}
): Promise<InstructorBlogListResult> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.status && params.status !== 'all') query.set('status', params.status);
  if (params.search) query.set('search', params.search);

  const qs = query.toString();
  const url = qs ? `${API_ENDPOINTS.instructorBlogs.list}?${qs}` : API_ENDPOINTS.instructorBlogs.list;

  const res = await apiClient.get<PaginatedResponse<BlogPost>>(url);
  const raw = res.data?.data;
  const blogs: BlogPost[] = Array.isArray(raw)
    ? raw
    : ((raw as unknown as { data?: BlogPost[] })?.data || []);

  const total = res.data?.pagination?.total ?? blogs.length;
  const totalPages =
    (res.data?.pagination?.total_pages ??
      res.data?.pagination?.totalPages ??
      Math.ceil(total / (params.limit || 10))) || 1;

  return {
    blogs,
    total,
    totalPages,
    page: params.page || 1,
    limit: params.limit || 10,
  };
}

/**
 * Retrieve article detail by ID including review history
 */
export async function fetchInstructorBlogById(id: number | string): Promise<BlogPost> {
  const res = await apiClient.get<ApiResponse<BlogPost>>(API_ENDPOINTS.instructorBlogs.byId(id));
  return res.data.data;
}

/**
 * Create a new draft article
 */
export async function createInstructorBlog(payload: CreateBlogPayload): Promise<BlogPost> {
  const res = await apiClient.post<ApiResponse<BlogPost>>(API_ENDPOINTS.instructorBlogs.create, payload);
  return res.data.data;
}

/**
 * Update an existing draft or rejected article
 */
export async function updateInstructorBlog(
  id: number | string,
  payload: UpdateBlogPayload
): Promise<BlogPost> {
  const res = await apiClient.patch<ApiResponse<BlogPost>>(
    API_ENDPOINTS.instructorBlogs.update(id),
    payload
  );
  return res.data.data;
}

/**
 * Submit an article for editorial admin review
 */
export async function submitInstructorBlogForReview(
  id: number | string,
  notes?: string
): Promise<BlogPost> {
  const res = await apiClient.post<ApiResponse<BlogPost>>(
    API_ENDPOINTS.instructorBlogs.submit(id),
    { notes: notes || '' }
  );
  return res.data.data;
}

/**
 * Soft-delete a draft article
 */
export async function deleteInstructorBlog(id: number | string): Promise<boolean> {
  const res = await apiClient.delete<ApiResponse<{ message: string }>>(
    API_ENDPOINTS.instructorBlogs.delete(id)
  );
  return Boolean(res.data?.success);
}

/**
 * Upload cover or in-body article image
 */
export async function uploadInstructorBlogImage(file: File): Promise<{ url: string; filename: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await apiClient.post<ApiResponse<{ url: string; filename: string }>>(
    API_ENDPOINTS.instructorBlogs.uploadImage,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return res.data.data;
}

/**
 * Fetch categories for the blog editor
 */
export async function fetchInstructorBlogCategories(): Promise<BlogCategory[]> {
  const res = await apiClient.get<ApiResponse<BlogCategory[]>>(API_ENDPOINTS.instructorBlogs.categories);
  return res.data.data || [];
}

/**
 * Fetch popular tags for the blog editor
 */
export async function fetchInstructorBlogTags(): Promise<BlogTag[]> {
  const res = await apiClient.get<ApiResponse<BlogTag[]>>(API_ENDPOINTS.instructorBlogs.tags);
  return res.data.data || [];
}

