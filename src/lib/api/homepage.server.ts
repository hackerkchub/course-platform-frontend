import { cache } from 'react';
import { serverFetch } from './server';
import { API_ENDPOINTS } from './endpoints';
import { DEFAULT_HOMEPAGE_PAYLOAD } from './homepage';
import type { PublicHomepagePayload } from '@/types/homepage';

export const getServerHomepage = cache(async (): Promise<PublicHomepagePayload> => {
  try {
    const res = await serverFetch<PublicHomepagePayload>(
      API_ENDPOINTS.homepage.public,
      { publicCache: true, revalidate: 60, tags: ['homepage'] }
    );
    if (res?.data) {
      return {
        ...DEFAULT_HOMEPAGE_PAYLOAD,
        ...res.data,
        settings: {
          ...DEFAULT_HOMEPAGE_PAYLOAD.settings,
          ...(res.data.settings || {}),
          hero: {
            ...DEFAULT_HOMEPAGE_PAYLOAD.settings.hero,
            ...(res.data.settings?.hero || {}),
          },
          app_promo: {
            ...DEFAULT_HOMEPAGE_PAYLOAD.settings.app_promo,
            ...(res.data.settings?.app_promo || {}),
          },
          footer: {
            ...DEFAULT_HOMEPAGE_PAYLOAD.settings.footer,
            ...(res.data.settings?.footer || {}),
          },
          seo: {
            ...DEFAULT_HOMEPAGE_PAYLOAD.settings.seo,
            ...(res.data.settings?.seo || {}),
          },
        },
        sections:
          Array.isArray(res.data.sections) && res.data.sections.length > 0
            ? res.data.sections
            : DEFAULT_HOMEPAGE_PAYLOAD.sections,
      };
    }
  } catch {
    // Fall back safely to cached defaults if backend is unreachable on cold start
  }

  return DEFAULT_HOMEPAGE_PAYLOAD;
});
