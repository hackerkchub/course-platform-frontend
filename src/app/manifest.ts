import type { MetadataRoute } from 'next';
import { BRAND_CONFIG } from '@/config/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    short_name: BRAND_CONFIG.shortName,
    description: BRAND_CONFIG.description,
    start_url: '/',
    display: 'standalone',
    background_color: BRAND_CONFIG.colors.backgroundLightHex,
    theme_color: BRAND_CONFIG.colors.themeColorHex,
    orientation: 'portrait-primary',
    icons: [
      {
        src: BRAND_CONFIG.assets.icon192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: BRAND_CONFIG.assets.icon512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
