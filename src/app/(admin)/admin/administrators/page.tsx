import React from 'react';
import { requireRole } from '@/lib/auth/server-auth';
import AdministratorsManagementClient from '@/components/admin/AdministratorsManagementClient';

export default async function AdminAdministratorsPage() {
  const user = await requireRole(['super_admin']);

  return <AdministratorsManagementClient currentUserId={user.id} />;
}
