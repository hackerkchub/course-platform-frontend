import type { Metadata, Viewport } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { QueryProvider } from '@/providers/query-provider';
import { AuthProvider } from '@/providers/auth-provider';
import { WishlistProvider } from '@/providers/wishlist-provider';
import { ToastProvider } from '@/components/ui/toast';
import { verifyServerSession } from '@/lib/auth/server-auth';
import { getSiteUrl } from '@/lib/site-url';
import { BRAND_CONFIG } from '@/config/brand';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  display: 'swap',
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: BRAND_CONFIG.colors.themeColorHex,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  manifest: '/manifest.webmanifest',
  title: {
    default: BRAND_CONFIG.metaTitleDefault,
    template: BRAND_CONFIG.metaTitleTemplate,
  },
  description: BRAND_CONFIG.description,
  keywords: [
    'Vidyarthiwala',
    'software engineering',
    'web development',
    'full stack',
    'python programming',
    'data structures',
    'generative ai',
    'react course',
    'node.js',
    'project based learning',
    'certifications',
  ],
  authors: [{ name: BRAND_CONFIG.name }],
  creator: BRAND_CONFIG.name,
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: BRAND_CONFIG.name,
    title: BRAND_CONFIG.metaTitleDefault,
    description: BRAND_CONFIG.description,
    images: [
      {
        url: BRAND_CONFIG.assets.ogImage,
        width: 1200,
        height: 630,
        alt: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: BRAND_CONFIG.metaTitleDefault,
    description: BRAND_CONFIG.description,
    images: [BRAND_CONFIG.assets.ogImage],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Authoritative server-side session lookup for instant SSR hydration
  const initialUser = await verifyServerSession();

  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} scroll-smooth`}>
      <body className="min-h-screen bg-slate-50/50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans antialiased flex flex-col">
        <QueryProvider>
          <AuthProvider initialUser={initialUser}>
            <ToastProvider>
              <WishlistProvider>
                {children}
              </WishlistProvider>
            </ToastProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
