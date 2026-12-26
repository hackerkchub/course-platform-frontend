import type { CourseCard as CourseCardItem, Subcategory } from '@/types/course';

export interface HomepageCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon_url?: string | null;
  banner_url?: string | null;
  total_courses?: number;
  course_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
  subcategories?: Array<
    Pick<Subcategory, 'id' | 'name' | 'slug' | 'total_courses' | 'course_count' | 'created_at' | 'updated_at'>
  >;
}

export type HomepageSectionKey =
  | 'banners'
  | 'hero'
  | 'learning_benefits'
  | 'categories'
  | 'popular_courses'
  | 'why_choose_us'
  | 'expert_faculty'
  | 'success_stories'
  | 'testimonials'
  | 'app_promo'
  | 'faq';

export interface HomepageHeroSettings {
  badge_text: string | null;
  title: string;
  subtitle: string;
  primary_cta_label: string;
  primary_cta_href: string;
  secondary_cta_label: string | null;
  secondary_cta_href: string | null;
  image_url: string | null;
  image_alt: string | null;
}

export interface HomepageBannerItem {
  id: string;
  label: string | null;
  text: string;
  cta_label: string | null;
  cta_href: string | null;
  is_active: boolean;
}

export interface HomepageFeatureCardItem {
  key: string;
  title: string;
  description: string;
  icon: string;
}

export interface HomepageAppPromoSettings {
  enabled: boolean;
  badge_text: string | null;
  title: string;
  subtitle: string;
  features: string[];
  google_play_url: string | null;
  app_store_url: string | null;
  mockup_image_url: string | null;
}

export interface HomepageFooterSettings {
  about_text: string;
  support_email: string | null;
  contact_phone: string | null;
  social_links: {
    linkedin?: string | null;
    twitter?: string | null;
    youtube?: string | null;
    instagram?: string | null;
    github?: string | null;
  };
  copyright_text: string | null;
}

export interface HomepageSeoSettings {
  meta_title: string;
  meta_description: string;
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image_url: string | null;
}

export interface HomepageSettings {
  hero: HomepageHeroSettings;
  banners: HomepageBannerItem[];
  benefits: HomepageFeatureCardItem[];
  why_choose: HomepageFeatureCardItem[];
  app_promo: HomepageAppPromoSettings;
  footer: HomepageFooterSettings;
  seo: HomepageSeoSettings;
  updated_at?: string | null;
}

export interface HomepageSectionConfig {
  id?: number | null;
  section_key: HomepageSectionKey;
  title: string;
  subtitle: string | null;
  badge_text: string | null;
  is_visible: boolean;
  display_order: number;
  config_json: {
    max_items?: number;
    featured_course_ids?: number[];
    [key: string]: unknown;
  } | null;
}

export interface HomepageInstructor {
  id: number;
  name: string;
  designation: string | null;
  experience_years: number | null;
  bio: string | null;
  photo_url: string | null;
  social_links?: Record<string, string> | null;
  status: string;
}

export interface HomepageTestimonial {
  id: number;
  student_name: string;
  student_role: string | null;
  course_name: string;
  profile_image_url: string | null;
  rating: number;
  review_text: string;
  video_url: string | null;
  is_published: boolean;
  display_order: number;
}

export interface HomepageSuccessStory {
  id: number;
  student_name: string;
  achievement_title: string;
  course_name: string | null;
  score_or_outcome: string | null;
  story_text: string;
  avatar_url: string | null;
  is_published: boolean;
  display_order: number;
}

export interface HomepageFaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  is_active: boolean;
  display_order: number;
}

export interface HomepageVerifiedStats {
  published_courses: number;
  active_categories: number;
  active_instructors: number;
  active_enrollments: number;
  completed_enrollments: number;
  issued_certificates: number;
}

export interface PublicHomepagePayload {
  settings: HomepageSettings;
  sections: HomepageSectionConfig[];
  categories: HomepageCategory[];
  popular_courses: CourseCardItem[];
  instructors: HomepageInstructor[];
  testimonials: HomepageTestimonial[];
  success_stories: HomepageSuccessStory[];
  faqs: HomepageFaqItem[];
  stats: HomepageVerifiedStats;
}

export interface AdminHomepageOverview extends PublicHomepagePayload {
  catalog_summary?: {
    categories_count: number;
    instructors_count: number;
    courses: CourseCardItem[];
  };
}
