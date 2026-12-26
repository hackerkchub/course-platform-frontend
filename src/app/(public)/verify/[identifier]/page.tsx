import type { Metadata } from 'next';
import { BRAND_CONFIG } from '@/config/brand';
import { CertificateVerificationClient } from '@/components/certificates/CertificateVerificationClient';

export const metadata: Metadata = {
  title: 'Certificate Verification Result',
  description: `Public verification portal for official ${BRAND_CONFIG.name} credentials.`,
  robots: { index: false, follow: false },
  openGraph: {
    title: `Certificate Verification | ${BRAND_CONFIG.name}`,
    description: `Verify official credentials issued by ${BRAND_CONFIG.name}.`,
  },
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ identifier: string }>;
}) {
  const { identifier } = await params;
  const decoded = identifier ? decodeURIComponent(identifier) : '';

  return <CertificateVerificationClient initialIdentifier={decoded} />;
}
