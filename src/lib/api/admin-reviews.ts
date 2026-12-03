import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import type {
  AdminReviewItem,
  ReviewFilterParams,
  ModerateReviewPayload,
} from '@/types/admin-review';
import type { ApiResponse } from '@/types/api';

export interface ReviewsListResult {
  reviews: AdminReviewItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function normalizeAdminReviewItem(raw: AdminReviewItem): AdminReviewItem {
  const courseId = Number(raw.course?.id ?? raw.course_id ?? 0);
  const userId = Number(raw.student?.id ?? raw.user_id ?? 0);
  return {
    ...raw,
    id: Number(raw.id),
    course_id: courseId,
    course_name: raw.course?.course_name || raw.course_name || (courseId > 0 ? `Course #${courseId}` : 'Unknown Course'),
    course_slug: raw.course?.slug ?? raw.course_slug,
    user_id: userId,
    user_name: raw.student?.name || raw.user_name || (userId > 0 ? `Student #${userId}` : 'Unknown Student'),
    student_email: raw.student?.email ?? raw.student_email ?? null,
    avatar_url: raw.student?.avatar_url ?? raw.avatar_url ?? null,
  };
}

export const adminReviewsApi = {
  async getReviews(params: ReviewFilterParams = {}): Promise<ReviewsListResult> {
    const res = await apiClient.get<ApiResponse<AdminReviewItem[]> & {
      pagination?: { page: number; limit: number; total: number; totalPages?: number };
    }>(API_ENDPOINTS.reviews.adminList, { params });

    const data = res.data;
    const rawReviews = Array.isArray(data.data) ? data.data : [];
    const reviews = rawReviews.map(normalizeAdminReviewItem);
    const total = data.pagination?.total ?? reviews.length;
    const page = Number(params.page || 1);
    const limit = Number(params.limit || 20);
    const totalPages = data.pagination?.totalPages || Math.max(1, Math.ceil(total / limit));

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  },

  async moderateReview(id: number, payload: ModerateReviewPayload): Promise<AdminReviewItem> {
    const res = await apiClient.patch<ApiResponse<AdminReviewItem>>(
      API_ENDPOINTS.reviews.adminModerate(id),
      payload
    );
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to moderate review');
    }
    return normalizeAdminReviewItem(res.data.data);
  },
};
