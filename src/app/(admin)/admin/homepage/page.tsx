'use client';

import React from 'react';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Card } from '@/components/ui/card';
import { HomepageCmsManager } from '@/components/admin/homepage-cms-manager';
import { useAuth } from '@/providers/auth-provider';
import { canUserAccessAdminModule } from '@/lib/admin/permissions';
import { ShieldAlert } from 'lucide-react';

export default function AdminHomepagePage() {
  const { user, isLoading } = useAuth();

  const hasAccess =
    !isLoading &&
    user &&
    (canUserAccessAdminModule(user, 'homepage') ||
      canUserAccessAdminModule(user, 'dashboard') ||
      canUserAccessAdminModule(user, 'courses'));

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Admin', href: '/admin/dashboard' },
          { label: 'Homepage CMS' },
        ]}
      />

      {isLoading ? (
        <Card className="p-8 text-sm text-slate-500">Loading permissions...</Card>
      ) : hasAccess ? (
        <HomepageCmsManager />
      ) : (
        <Card className="p-8 text-center space-y-2 border-red-200 dark:border-red-900">
          <ShieldAlert className="w-8 h-8 text-red-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Permission Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            You do not have permission to manage Homepage CMS settings.
          </p>
        </Card>
      )}
    </div>
  );
}
