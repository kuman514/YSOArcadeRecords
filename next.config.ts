import type { NextConfig } from 'next';

const isProduction = process.env.NODE_ENV === 'production';
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/**
 * 콘텐츠 보안 정책(CSP). 프로덕션에서만 적용한다. 개발 모드(turbopack)는 HMR을
 * 위해 inline/eval 스크립트와 웹소켓을 사용하므로, 엄격한 CSP가 개발 환경을
 * 깨뜨리는 것을 피한다.
 *
 * Next.js는 하이드레이션용 inline 스크립트를, next/image와 react-toastify는
 * inline 스타일을 사용하므로 script-src/style-src에 'unsafe-inline'이 필요하다.
 * nonce 기반 CSP로의 전환은 향후 개선 과제로 남겨둔다.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`,
  "font-src 'self' data:",
  "media-src 'self'",
  `connect-src 'self' ${supabaseOrigin}`,
  'frame-src https://www.youtube.com https://www.youtube-nocookie.com',
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  ...(isProduction
    ? [
        {
          key: 'Content-Security-Policy',
          value: contentSecurityPolicy,
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    serverActions: {
      bodySizeLimit: '5mb',
    },
  },
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: supabaseOrigin.split('https://')[1]!,
        port: '',
        pathname: '/storage/**',
        search: '',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  webpack: (config) => {
    // @ts-expect-error 타입 에러 무시
    const fileLoaderRule = config.module.rules.find((rule) =>
      rule.test?.test?.('.svg')
    );

    config.module.rules.push(
      {
        ...fileLoaderRule,
        test: /\.svg$/i,
        resourceQuery: /url/,
      },
      {
        test: /\.svg$/i,
        issuer: fileLoaderRule.issuer,
        resourceQuery: { not: [...fileLoaderRule.resourceQuery.not, /url/] },
        use: [
          {
            loader: '@svgr/webpack',
            options: {
              typescript: true,
              ext: 'tsx',
            },
          },
        ],
      }
    );
    fileLoaderRule.exclude = /\.svg$/i;
    return config;
  },
};

export default nextConfig;
