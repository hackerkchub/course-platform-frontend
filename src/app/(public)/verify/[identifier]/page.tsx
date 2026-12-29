import type { Metadata } from 'next';
import { BRAND_CONFIG } from '@/config/brand';
import { getSiteUrl } from '@/lib/site-url';
import { CertificateVerificationClient } from '@/components/certificates/CertificateVerificationClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ identifier: string }>;
}): Promise<Metadata> {
  const { identifier } = await params;
  const siteUrl = getSiteUrl();
  const decoded = identifier ? decodeURIComponent(identifier) : '';
  const canonical = decoded
    ? `${siteUrl}/verify/${encodeURIComponent(decoded)}`
    : `${siteUrl}/verify`;

  return {
    title: 'Certificate Verification Result',
    description: `Public verification portal for official ${BRAND_CONFIG.name} credentials.`,
    alternates: {
      canonical,
    },
    robots: { index: false, follow: false },
    openGraph: {
      title: `Certificate Verification | ${BRAND_CONFIG.name}`,
      description: `Verify official credentials issued by ${BRAND_CONFIG.name}.`,
      url: canonical,
    },
  };
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ identifier: string }>;
}) {
  const { identifier } = await params;
  const decoded = identifier ? decodeURIComponent(identifier) : '';

  return <CertificateVerificationClient initialIdentifier={decoded} />;
}
