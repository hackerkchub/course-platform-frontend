import type { Metadata } from 'next';
import { BRAND_CONFIG } from '@/config/brand';
import { CertificateVerificationClient } from '@/components/certificates/CertificateVerificationClient';

export const metadata: Metadata = {
  title: 'Verify Certificate',
  description: `Verify the authenticity and status of certificates issued by ${BRAND_CONFIG.name}.`,
  robots: { index: false, follow: false },
};

export default function VerifyLookupPage() {
  return <CertificateVerificationClient />;
}
