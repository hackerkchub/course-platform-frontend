import type { UserProfile } from '@/types/auth';

export type AdminPermissionKey =
  | 'dashboard'
  | 'courses'
  | 'blogs'
  | 'categories'
  | 'instructors'
  | 'counsellors'
  | 'enrollments'
  | 'contacts'
  | 'demo_leads'
  | 'eligibility'
  | 'certificates'
  | 'reviews'
  | 'whatsapp'
  | 'notifications'
  | 'media'
  | 'homepage'
  | 'system_health'
  | 'admin_management';

export interface AdminPermissionDescriptor {
  key: AdminPermissionKey;
  label: string;
  description: string;
  superAdminOnly?: boolean;
}

export const ADMIN_PERMISSION_DESCRIPTORS: AdminPermissionDescriptor[] = [
  {
    key: 'dashboard',
    label: 'Executive Dashboard',
    description: 'View platform metrics and executive summaries',
  },
  {
    key: 'courses',
    label: 'Courses Management',
    description: 'Create, edit, publish, and organize courses',
  },
  {
    key: 'blogs',
    label: 'Blog & Editorial Hub',
    description: 'Author, edit, and publish platform blog articles',
  },
  {
    key: 'categories',
    label: 'Categories & Taxonomy',
    description: 'Manage course categories and subcategories',
  },
  {
    key: 'instructors',
    label: 'Instructors Registry',
    description: 'Manage instructor profiles and course assignments',
  },
  {
    key: 'counsellors',
    label: 'Staff & Counsellors',
    description: 'Provision and manage counsellor accounts',
  },
  {
    key: 'enrollments',
    label: 'Enrollments Ledger',
    description: 'Manage student enrollments and batch assignments',
  },
  {
    key: 'contacts',
    label: 'Contact Inquiries',
    description: 'Review, assign, and respond to contact inquiries',
  },
  {
    key: 'demo_leads',
    label: 'Demo Leads Desk',
    description: 'Manage demo session leads and counsellor routing',
  },
  {
    key: 'eligibility',
    label: 'Eligibility Rules',
    description: 'Configure course eligibility rules and checks',
  },
  {
    key: 'certificates',
    label: 'Certificates',
    description: 'View, issue, verify, and revoke student course certificates',
  },
  {
    key: 'reviews',
    label: 'Review Moderation',
    description: 'Approve, hide, or moderate student course reviews',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp Desk',
    description: 'Manage WhatsApp outreach and delivery templates',
  },
  {
    key: 'notifications',
    label: 'Notifications Hub',
    description: 'Inspect delivery logs, filters, and retry queue',
  },
  {
    key: 'media',
    label: 'Media Library',
    description: 'Upload and manage course and blog media assets',
  },
  {
    key: 'homepage',
    label: 'Homepage CMS',
    description: 'Manage homepage sections, hero, banners, testimonials, stories & FAQs',
  },
  {
    key: 'system_health',
    label: 'System Health',
    description: 'Monitor application and database health diagnostics',
  },
  {
    key: 'admin_management',
    label: 'Admin Management',
    description: 'Create and manage administrators and module access',
    superAdminOnly: true,
  },
];

export const DEFAULT_STANDARD_ADMIN_PERMISSIONS: AdminPermissionKey[] = ADMIN_PERMISSION_DESCRIPTORS
  .filter((item) => !item.superAdminOnly)
  .map((item) => item.key);

export const ADMIN_NAV_PERMISSION_BY_HREF: Record<string, AdminPermissionKey> = {
  '/admin/dashboard': 'dashboard',
  '/admin/courses': 'courses',
  '/admin/blogs': 'blogs',
  '/admin/blogs/new': 'blogs',
  '/admin/categories': 'categories',
  '/admin/instructors': 'instructors',
  '/admin/counsellors': 'counsellors',
  '/admin/enrollments': 'enrollments',
  '/admin/leads': 'demo_leads',
  '/admin/eligibility': 'eligibility',
  '/admin/certificates': 'certificates',
  '/admin/reviews': 'reviews',
  '/admin/contacts': 'contacts',
  '/admin/whatsapp': 'whatsapp',
  '/admin/notifications': 'notifications',
  '/admin/media': 'media',
  '/admin/homepage': 'homepage',
  '/admin/system': 'system_health',
  '/admin/administrators': 'admin_management',
};

export function canUserAccessAdminModule(
  user: Pick<UserProfile, 'role' | 'permissions'>,
  moduleKey: AdminPermissionKey
): boolean {
  if (user.role === 'super_admin') {
    return true;
  }
  if (user.role !== 'admin') {
    return false;
  }
  if (moduleKey === 'admin_management') {
    return false;
  }
  if (!Array.isArray(user.permissions)) {
    return true;
  }
  return user.permissions.includes(moduleKey);
}
