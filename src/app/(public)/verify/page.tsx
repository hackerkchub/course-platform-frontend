import type { Metadata } from 'next';
import { BRAND_CONFIG } from '@/config/brand';
import { getSiteUrl } from '@/lib/site-url';
import { CertificateVerificationClient } from '@/components/certificates/CertificateVerificationClient';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Verify Certificate',
  description: `Verify the authenticity and status of certificates issued by ${BRAND_CONFIG.name}.`,
  alternates: {
    canonical: `${siteUrl}/verify`,
  },
  robots: { index: false, follow: false },
};

export default function VerifyLookupPage() {
  return <CertificateVerificationClient />;
}
