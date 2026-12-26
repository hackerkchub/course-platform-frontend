import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth/server-auth';
import { AdminCertificatesDashboardClient } from '@/components/admin/certificates/AdminCertificatesDashboardClient';

export const metadata: Metadata = {
  title: 'Certificates Management',
  robots: { index: false, follow: false },
};

export default async function AdminCertificatesPage() {
  const user = await requireRole(['admin', 'super_admin']);
  return <AdminCertificatesDashboardClient user={user} />;
}
