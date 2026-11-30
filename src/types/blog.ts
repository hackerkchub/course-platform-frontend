export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon_url?: string | null;
  display_order?: number;
  is_active?: boolean | number;
  blog_count?: number;
}

export interface BlogTag {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
}

export interface BlogAuthor {
  id: number | null;
  name: string;
  email?: string;
  avatar?: string | null;
  type: 'admin' | 'instructor';
}

export interface BlogInstructor {
  id: number | null;
  name: string;
  designation?: string | null;
  photo?: string | null;
}

export interface BlogSeo {
  title?: string;
  description?: string;
  keywords?: string;
  canonical_url?: string;
  og_image_url?: string;
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  featured_image_alt?: string | null;
  category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  author: BlogAuthor;
  instructor?: BlogInstructor | null;
  status: 'draft' | 'pending_review' | 'approved' | 'published' | 'rejected' | 'archived' | 'scheduled';
  is_featured: boolean;
  reading_time_minutes: number;
  view_count: number;
  share_count: number;
  rejection_reason?: string | null;
  published_at: string | null;
  scheduled_publish_at?: string | null;
  seo?: BlogSeo;
  tags?: BlogTag[];
  review_history?: BlogReviewHistoryItem[];
  created_at: string;
  updated_at: string;
}

export interface BlogReviewHistoryItem {
  id: number;
  blog_id: number;
  actor_id?: number | null;
  actor_name?: string | null;
  actor_role?: string | null;
  action: 'submit' | 'approve' | 'reject' | 'publish' | 'archive' | 'auto_publish' | 'system_publish' | string;
  previous_status: string;
  new_status: string;
  notes?: string | null;
  created_at: string;
}

export interface CreateBlogPayload {
  title: string;
  slug?: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  featured_image_alt?: string;
  category_id?: number | null;
  tags?: string[];
  is_featured?: boolean;
  status?: string;
  scheduled_publish_at?: string | null;
  author_id?: number | null;
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string;
}

export interface UpdateBlogPayload extends Partial<CreateBlogPayload> {
  status?: string;
  is_featured?: boolean;
  scheduled_publish_at?: string | null;
}

export interface ReviewBlogPayload {
  action: 'approve' | 'reject';
  rejection_reason?: string;
  publish_now?: boolean;
}

export interface CreateCategoryPayload {
  name: string;
  slug?: string;
  description?: string | null;
  icon_url?: string | null;
  display_order?: number;
  is_active?: boolean;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export interface CreateTagPayload {
  name: string;
  slug?: string;
}

export type UpdateTagPayload = Partial<CreateTagPayload>;

export interface BlogListParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  tag?: string;
  sort?: 'newest' | 'oldest' | 'popular' | 'title';
  is_featured?: boolean;
}
