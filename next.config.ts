import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';
const rawBackendUrl = (
  process.env.BACKEND_URL ||
  process.env.INTERNAL_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (isProd ? 'https://api.vidyarthiwala.live' : 'http://localhost:5000')
)
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

const backendUrl =
  isProd && /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(rawBackendUrl)
    ? 'https://api.vidyarthiwala.live'
    : rawBackendUrl;

const nextConfig: NextConfig = {
  output: 'standalone',
  env: {
    BACKEND_URL: backendUrl,
    NEXT_PUBLIC_API_BASE_URL: backendUrl,
  },
  // Verified permanent redirects only for equivalent renamed legal pages
  async redirects() {
    return [
      {
        source: '/privacy-policy',
        destination: '/privacy',
        permanent: true,
      },
      {
        source: '/terms-of-service',
        destination: '/terms',
        permanent: true,
      },
    ];
  },
  // Preserve dev /api proxy and static /files asset proxy; production API calls target BACKEND_URL directly
  async rewrites() {
    const rules = [
      {
        source: '/files/:path*',
        destination: `${backendUrl}/files/:path*`,
      },
    ];

    if (!isProd) {
      rules.unshift({
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      });
    }

    return rules;
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.vidyarthiwala.live',
        pathname: '/files/**',
      },
      {
        protocol: 'https',
        hostname: 'vidyarthiwala.live',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'api.softmaxs.com',
        pathname: '/files/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/files/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        pathname: '/files/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
