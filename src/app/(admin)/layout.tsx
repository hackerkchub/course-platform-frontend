import React from 'react';
import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth/server-auth';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import {
  ADMIN_NAV_PERMISSION_BY_HREF,
  canUserAccessAdminModule,
} from '@/lib/admin/permissions';
import type { DashboardNavConfig } from '@/types/dashboard';

export const metadata: Metadata = {
  title: 'Admin Command Center',
  robots: { index: false, follow: false },
};

const adminNavConfig: DashboardNavConfig = {
  title: 'Admin Center',
  brandHref: '/admin/dashboard',
  brandIcon: 'ShieldAlert',
  roleBadge: 'Administrator',
  roleBadgeVariant: 'destructive',
  items: [
    { label: 'Executive Dashboard', href: '/admin/dashboard', icon: 'LayoutDashboard', exact: true },
    { label: 'Courses Management', href: '/admin/courses', icon: 'BookOpen' },
    { label: 'Blog & Editorial Hub', href: '/admin/blogs', icon: 'Newspaper' },
    { label: 'Create New Blog', href: '/admin/blogs/new', icon: 'FileText' },
    { label: 'Categories & Taxonomy', href: '/admin/categories', icon: 'FolderTree' },
    { label: 'Instructors Registry', href: '/admin/instructors', icon: 'Users' },
    { label: 'Staff & Counsellors', href: '/admin/counsellors', icon: 'Headphones' },
    { label: 'Enrollments Ledger', href: '/admin/enrollments', icon: 'UserCheck' },
    { label: 'Demo Leads Desk', href: '/admin/leads', icon: 'Inbox' },
    { label: 'Eligibility Rules', href: '/admin/eligibility', icon: 'FileCheck2' },
    { label: 'Certificates', href: '/admin/certificates', icon: 'FileCheck' },
    { label: 'Review Moderation', href: '/admin/reviews', icon: 'MessageSquare' },
    { label: 'Contact Inquiries', href: '/admin/contacts', icon: 'Mail' },
    { label: 'WhatsApp Desk', href: '/admin/whatsapp', icon: 'MessageCircle' },
    { label: 'Notifications Hub', href: '/admin/notifications', icon: 'Bell' },
    { label: 'Media Library', href: '/admin/media', icon: 'Image' },
    { label: 'Homepage CMS', href: '/admin/homepage', icon: 'Layers' },
    { label: 'System Health', href: '/admin/system', icon: 'Activity' },
    { label: 'Admin Management', href: '/admin/administrators', icon: 'ShieldAlert' },
  ],
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Authoritative server-side role check strictly enforcing admin or super_admin
  const user = await requireRole(['admin', 'super_admin']);

  const filteredItems = adminNavConfig.items.filter((item) => {
    const permissionKey = ADMIN_NAV_PERMISSION_BY_HREF[item.href];
    if (!permissionKey) {
      return true;
    }
    return canUserAccessAdminModule(user, permissionKey);
  });

  const scopedNavConfig: DashboardNavConfig = {
    ...adminNavConfig,
    roleBadge: user.role === 'super_admin' ? 'Super Admin' : 'Administrator',
    items: filteredItems,
  };

  return (
    <DashboardShell user={user} navConfig={scopedNavConfig}>
      {children}
    </DashboardShell>
  );
}
