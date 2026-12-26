import type { Metadata } from 'next';
import { requireRole } from '@/lib/auth/server-auth';
import { DashboardHeading } from '@/components/dashboard';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { CertificateLedgerTab } from '@/components/admin/certificates/CertificateLedgerTab';

export const metadata: Metadata = {
  title: 'Assigned Course Certificates',
  robots: { index: false, follow: false },
};

export default async function InstructorCertificatesPage() {
  await requireRole(['instructor', 'admin', 'super_admin']);

  return (
    <div className="space-y-6 min-w-0">
      <Breadcrumbs
        items={[
          { label: 'Instructor Portal', href: '/instructor/dashboard' },
          { label: 'Certificates' },
        ]}
        showHome
        homeHref="/instructor/dashboard"
      />
      <DashboardHeading
        eyebrow="Read-Only Access"
        title="Course Certificates"
        description="View issued certificates, version snapshots, and audit histories for courses assigned to you."
      />
      <CertificateLedgerTab isReadOnly={true} />
    </div>
  );
}
