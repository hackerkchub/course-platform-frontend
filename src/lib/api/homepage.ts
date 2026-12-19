import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import type {
  AdminHomepageOverview,
  HomepageCategory,
  HomepageFaqItem,
  HomepageSectionConfig,
  HomepageSettings,
  HomepageSuccessStory,
  HomepageTestimonial,
  PublicHomepagePayload,
} from '@/types/homepage';

export const DEFAULT_HOMEPAGE_PAYLOAD: PublicHomepagePayload = {
  settings: {
    hero: {
      badge_text: 'Structured Technical Learning',
      title: 'Master In-Demand Tech Skills With Structured Live & Guided Learning',
      subtitle:
        'Learn directly from experienced practitioners through live cohorts, recorded modules, real-world capstone projects, and verifiable assessments designed for lasting mastery.',
      primary_cta_label: 'Explore Courses',
      primary_cta_href: '/courses',
      secondary_cta_label: 'Get Started',
      secondary_cta_href: '/login',
      image_url: null,
      image_alt: 'Structured technical learning workspace on Vidyarthiwala',
    },
    banners: [
      {
        id: 'welcome-cohort-banner',
        label: 'Admissions Open',
        text: 'Explore structured software engineering, backend systems & applied AI cohorts with live faculty mentorship.',
        cta_label: 'Browse All Courses',
        cta_href: '/courses',
        is_active: true,
      },
    ],
    benefits: [
      {
        key: 'expert-faculty',
        title: 'Expert Faculty',
        description:
          'Learn directly from experienced software engineers, system architects, and industry mentors.',
        icon: 'Users',
      },
      {
        key: 'live-learning',
        title: 'Live Learning',
        description:
          'Interactive cohort classes, live architecture walkthroughs, and real-time doubt clearing.',
        icon: 'Video',
      },
      {
        key: 'recorded-classes',
        title: 'Recorded Classes',
        description:
          'Revisit every structured lecture anytime at your own pace with chapter-wise progress saving.',
        icon: 'PlayCircle',
      },
      {
        key: 'study-materials',
        title: 'Study Materials',
        description:
          'Download curated lecture notes, code repositories, cheat sheets, and implementation guides.',
        icon: 'FileText',
      },
      {
        key: 'practice-assessments',
        title: 'Practice & Assessments',
        description:
          'Reinforce concepts through module quizzes, hands-on coding tasks, and evaluated projects.',
        icon: 'ClipboardCheck',
      },
      {
        key: 'student-support',
        title: 'Student Support',
        description:
          'Dedicated academic counsellors, course Q&A forums, and personalized guidance at every step.',
        icon: 'Headphones',
      },
    ],
    why_choose: [
      {
        key: 'industry-curriculum',
        title: 'Industry-Oriented Curriculum',
        description:
          'Syllabi designed around real production engineering workflows rather than disconnected tutorials.',
        icon: 'Layers',
      },
      {
        key: 'experienced-instructors',
        title: 'Experienced Instructors',
        description:
          'Taught by vetted practitioners who mentor learners through practical architectural trade-offs.',
        icon: 'GraduationCap',
      },
      {
        key: 'practical-learning',
        title: 'Practical Learning',
        description:
          'Every core topic pairs conceptual intuition with build-from-scratch exercises and capstone work.',
        icon: 'Code',
      },
      {
        key: 'flexible-learning',
        title: 'Flexible Learning',
        description:
          'Combine live cohort interaction with structured self-paced recorded lessons across devices.',
        icon: 'Clock',
      },
      {
        key: 'career-oriented',
        title: 'Career-Oriented Courses',
        description:
          'Focus on portfolio projects, code review readiness, and verifiable completion credentials.',
        icon: 'Briefcase',
      },
      {
        key: 'affordable-education',
        title: 'Transparent & Affordable Pricing',
        description:
          'Clear upfront pricing, free starter courses, and installment options with zero hidden charges.',
        icon: 'ShieldCheck',
      },
    ],
    app_promo: {
      enabled: true,
      badge_text: 'Multi-Device Learning Portal',
      title: 'Take Your Learning Classroom Everywhere You Go',
      subtitle:
        'Access crisp recorded modules, downloadable notes, live class alerts, and quiz practice seamlessly on desktop, tablet, and mobile.',
      features: [
        'Resume video lectures seamlessly across devices',
        'Instant live session reminders & schedule tracking',
        'Downloadable notes, quizzes & progress telemetry',
      ],
      google_play_url: null,
      app_store_url: null,
      mockup_image_url: null,
    },
    footer: {
      about_text:
        'Vidyarthiwala — Seekho. Badho. Empowering learners through structured technology education, hands-on practice, and project-based mastery.',
      support_email: null,
      contact_phone: null,
      social_links: {
        linkedin: null,
        twitter: null,
        youtube: null,
        instagram: null,
        github: null,
      },
      copyright_text: 'All rights reserved.',
    },
    seo: {
      meta_title: 'Vidyarthiwala — Seekho. Badho. | Modern Technology Education',
      meta_description:
        'Learn in-demand technology skills, build real-world projects and prepare yourself for the opportunities of tomorrow with Vidyarthiwala.',
      canonical_url: null,
      og_title: 'Vidyarthiwala — Seekho. Badho.',
      og_description:
        'Learn in-demand technology skills through structured cohorts, expert faculty, hands-on projects, and verifiable assessments.',
      og_image_url: null,
    },
  },
  sections: [
    {
      section_key: 'banners',
      title: 'Announcements & Cohort Highlights',
      subtitle: null,
      badge_text: 'New Batches',
      is_visible: true,
      display_order: 1,
      config_json: null,
    },
    {
      section_key: 'hero',
      title: 'Hero Banner',
      subtitle: null,
      badge_text: null,
      is_visible: true,
      display_order: 2,
      config_json: null,
    },
    {
      section_key: 'learning_benefits',
      title: 'Everything You Need to Master Modern Skills',
      subtitle:
        'Structured lessons, live mentorship, downloadable notes, and evaluated assessments in one cohesive platform.',
      badge_text: 'Learning Ecosystem',
      is_visible: true,
      display_order: 3,
      config_json: { max_items: 6 },
    },
    {
      section_key: 'categories',
      title: 'Explore Course Categories',
      subtitle: 'Pick a domain aligned with your goals and inspect every structured curriculum track.',
      badge_text: 'Focused Tracks',
      is_visible: true,
      display_order: 4,
      config_json: { max_items: 8 },
    },
    {
      section_key: 'popular_courses',
      title: 'Popular & Featured Courses',
      subtitle: 'Real-world, project-driven programs led by experienced engineers and industry practitioners.',
      badge_text: 'Top Catalog Picks',
      is_visible: true,
      display_order: 5,
      config_json: { max_items: 6, featured_course_ids: [] },
    },
    {
      section_key: 'why_choose_us',
      title: 'A Better Way to Learn Technology',
      subtitle:
        'Practical engineering methodology built around deep concept clarity, hands-on projects, and transparent guidance.',
      badge_text: 'Why Choose Vidyarthiwala',
      is_visible: true,
      display_order: 6,
      config_json: { max_items: 6 },
    },
    {
      section_key: 'expert_faculty',
      title: 'Learn From Industry Practitioners',
      subtitle:
        'Dedicated instructors who bring real production engineering experience to every lesson and code review.',
      badge_text: 'Expert Faculty',
      is_visible: true,
      display_order: 7,
      config_json: { max_items: 6 },
    },
    {
      section_key: 'success_stories',
      title: 'Verified Milestones & Learner Outcomes',
      subtitle:
        'Published platform metrics and real learner milestones achieved through structured project-based cohorts.',
      badge_text: 'Verified Outcomes',
      is_visible: true,
      display_order: 8,
      config_json: { max_items: 4 },
    },
    {
      section_key: 'testimonials',
      title: 'Hear From Our Learners',
      subtitle: 'Authentic feedback shared by students enrolled across our technical tracks.',
      badge_text: 'Student Reviews',
      is_visible: true,
      display_order: 9,
      config_json: { max_items: 8 },
    },
    {
      section_key: 'app_promo',
      title: 'Learn Anytime, Anywhere on Mobile & Desktop',
      subtitle: 'Take structured lessons, study notes, and live class reminders wherever you go.',
      badge_text: 'Mobile Companion',
      is_visible: true,
      display_order: 10,
      config_json: null,
    },
    {
      section_key: 'faq',
      title: 'Frequently Asked Questions',
      subtitle:
        'Clear answers about course prerequisites, schedules, projects, assessments, and certificates.',
      badge_text: 'Transparent Answers',
      is_visible: true,
      display_order: 11,
      config_json: { max_items: 7 },
    },
  ],
  categories: [],
  popular_courses: [],
  instructors: [],
  testimonials: [],
  success_stories: [],
  faqs: [
    {
      id: 1,
      question: 'Do I need programming experience to join?',
      answer:
        'No prior programming experience is required for our beginner-focused programs, such as Python Fundamentals and Web Development Basics. For intermediate or advanced tracks, clear prerequisites are listed on the course page.',
      category: 'Getting Started',
      is_active: true,
      display_order: 1,
    },
    {
      id: 2,
      question: 'Which course should I start with?',
      answer:
        'If you are completely new to programming, start with Python & Problem Solving or Web Development Fundamentals. If you already know coding basics and want production skills, our Full Stack Web Development (MERN) or Data Structures & Algorithms programs are ideal.',
      category: 'Course Selection',
      is_active: true,
      display_order: 2,
    },
    {
      id: 3,
      question: 'Will I work on real projects?',
      answer:
        'Yes. Practical, project-based learning is the cornerstone of Vidyarthiwala. You will complete hands-on coding exercises, mini-projects, full-stack web applications, API integrations, and capstone projects.',
      category: 'Hands-on Learning',
      is_active: true,
      display_order: 3,
    },
    {
      id: 4,
      question: 'Will I get course materials?',
      answer:
        'Yes. Enrolled students receive full access to comprehensive learning resources, including structured module notes, code repositories, cheatsheets, and downloadable references directly within the student portal.',
      category: 'Resources',
      is_active: true,
      display_order: 4,
    },
    {
      id: 5,
      question: 'Can I track my learning progress?',
      answer:
        'Yes. Vidyarthiwala features an integrated student dashboard where you can monitor lesson completions, quiz evaluations, assignment submissions, and overall milestones in real time.',
      category: 'Progress Tracking',
      is_active: true,
      display_order: 5,
    },
    {
      id: 6,
      question: 'Are verifiable certificates available?',
      answer:
        'Yes. Upon completing all required modules, assessments, and capstone projects in a program, you receive an official Vidyarthiwala completion certificate with a verifiable credential ID.',
      category: 'Certification',
      is_active: true,
      display_order: 6,
    },
  ],
  stats: {
    published_courses: 0,
    active_categories: 0,
    active_instructors: 0,
    active_enrollments: 0,
    completed_enrollments: 0,
    issued_certificates: 0,
  },
};

export async function fetchPublicCategoriesWithSubcategories(): Promise<HomepageCategory[]> {
  try {
    const res = await apiClient.get<{ success: boolean; data: HomepageCategory[] }>(
      `${API_ENDPOINTS.categories.list}?include=subcategories`
    );
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch {
    return [];
  }
}

export const homepageAdminApi = {
  async getOverview(): Promise<AdminHomepageOverview> {
    const res = await apiClient.get<{ success: boolean; data: AdminHomepageOverview }>(
      API_ENDPOINTS.homepage.adminOverview
    );
    return res.data.data;
  },

  async updateSettings(payload: Partial<HomepageSettings>): Promise<HomepageSettings> {
    const res = await apiClient.put<{ success: boolean; data: { settings: HomepageSettings } }>(
      API_ENDPOINTS.homepage.adminSettings,
      payload
    );
    return res.data.data.settings;
  },

  async updateSections(sections: HomepageSectionConfig[]): Promise<HomepageSectionConfig[]> {
    const res = await apiClient.put<{ success: boolean; data: { sections: HomepageSectionConfig[] } }>(
      API_ENDPOINTS.homepage.adminSections,
      { sections }
    );
    return res.data.data.sections;
  },

  async createTestimonial(
    payload: Omit<HomepageTestimonial, 'id'>
  ): Promise<HomepageTestimonial> {
    const res = await apiClient.post<{
      success: boolean;
      data: { testimonial: HomepageTestimonial };
    }>(API_ENDPOINTS.homepage.adminTestimonials, payload);
    return res.data.data.testimonial;
  },

  async updateTestimonial(
    id: number,
    payload: Partial<HomepageTestimonial>
  ): Promise<HomepageTestimonial> {
    const res = await apiClient.put<{
      success: boolean;
      data: { testimonial: HomepageTestimonial };
    }>(API_ENDPOINTS.homepage.adminTestimonialById(id), payload);
    return res.data.data.testimonial;
  },

  async deleteTestimonial(id: number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.homepage.adminTestimonialById(id));
  },

  async createSuccessStory(
    payload: Omit<HomepageSuccessStory, 'id'>
  ): Promise<HomepageSuccessStory> {
    const res = await apiClient.post<{
      success: boolean;
      data: { success_story: HomepageSuccessStory };
    }>(API_ENDPOINTS.homepage.adminSuccessStories, payload);
    return res.data.data.success_story;
  },

  async updateSuccessStory(
    id: number,
    payload: Partial<HomepageSuccessStory>
  ): Promise<HomepageSuccessStory> {
    const res = await apiClient.put<{
      success: boolean;
      data: { success_story: HomepageSuccessStory };
    }>(API_ENDPOINTS.homepage.adminSuccessStoryById(id), payload);
    return res.data.data.success_story;
  },

  async deleteSuccessStory(id: number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.homepage.adminSuccessStoryById(id));
  },

  async createFaq(payload: Omit<HomepageFaqItem, 'id'>): Promise<HomepageFaqItem> {
    const res = await apiClient.post<{ success: boolean; data: { faq: HomepageFaqItem } }>(
      API_ENDPOINTS.homepage.adminFaqs,
      payload
    );
    return res.data.data.faq;
  },

  async updateFaq(id: number, payload: Partial<HomepageFaqItem>): Promise<HomepageFaqItem> {
    const res = await apiClient.put<{ success: boolean; data: { faq: HomepageFaqItem } }>(
      API_ENDPOINTS.homepage.adminFaqById(id),
      payload
    );
    return res.data.data.faq;
  },

  async deleteFaq(id: number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.homepage.adminFaqById(id));
  },

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('purpose', 'image');
    const res = await apiClient.post<{
      success: boolean;
      data: { url?: string; file_url?: string; path?: string };
    }>(API_ENDPOINTS.uploads.adminUpload, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data.url || res.data.data.file_url || res.data.data.path || '';
  },
};
