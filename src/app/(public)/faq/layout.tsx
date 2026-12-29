import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/site-url';

const siteUrl = getSiteUrl();
const ogImage = `${siteUrl}/brand/vidyarthiwala-og.png`;

export const metadata: Metadata = {
  title: 'Frequently Asked Questions — Help & Student Support',
  description:
    'Find clear answers to common questions about Vidyarthiwala technology courses, curriculum, enrollment, payments, hands-on projects, certificates, and student support.',
  alternates: {
    canonical: `${siteUrl}/faq`,
  },
  openGraph: {
    title: 'Frequently Asked Questions | Vidyarthiwala — Help & Student Support',
    description:
      'Find answers about Vidyarthiwala courses, learning experience, enrollment and platform features.',
    url: `${siteUrl}/faq`,
    siteName: 'Vidyarthiwala',
    type: 'website',
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: 'Vidyarthiwala Frequently Asked Questions',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Frequently Asked Questions | Vidyarthiwala — Help & Student Support',
    description:
      'Find answers about Vidyarthiwala courses, learning experience, enrollment and platform features.',
    images: [ogImage],
  },
};

export default function FAQLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
