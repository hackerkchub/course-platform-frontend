import type { Metadata } from 'next';
import { StudentCertificatesClient } from '@/components/student/StudentCertificatesClient';

export const metadata: Metadata = {
  title: 'My Certificates',
  description: 'View, download, and verify your earned course certificates.',
  robots: { index: false, follow: false },
};

export default function StudentCertificatesPage() {
  return <StudentCertificatesClient />;
}
