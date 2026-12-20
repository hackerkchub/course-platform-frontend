import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  const publicAllow = [
    '/',
    '/courses',
    '/courses/*',
    '/categories',
    '/categories/*',
    '/instructors',
    '/instructors/*',
    '/blog',
    '/blog/*',
    '/about',
    '/why-choose-us',
    '/faq',
    '/contact',
    '/privacy',
    '/terms',
    '/refund-policy',
  ];
  const privateDisallow = [
    '/api/',
    '/admin/',
    '/instructor/',
    '/student/',
    '/dashboard/',
    '/counsellor/',
    '/unauthorized',
    '/login',
    '/search',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: publicAllow,
        disallow: privateDisallow,
      },
      {
        userAgent: ['OAI-SearchBot', 'PerplexityBot'],
        allow: publicAllow,
        disallow: privateDisallow,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
