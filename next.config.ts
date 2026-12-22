import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  compress: true,
  htmlLimitedBots: /.*/,
  experimental: {
    cpus: 1,
    workerThreads: false,
  },
  serverExternalPackages: [
    'mongodb',
    '@aws-sdk/client-s3',
    'sharp',
    'pdf-parse',
    'pdfjs-dist',
    '@napi-rs/canvas',
    'mammoth',
    'exceljs',
  ],
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'pub-e908bcd9e763481eb2c8ac2e24869f18.r2.dev',
      },
      {
        protocol: 'https',
        hostname: '**.r2.dev',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/:lang/solutions/ux-product-design',
        destination: '/:lang/solutions/ux-and-product-design',
        permanent: true,
      },
      {
        source: '/solutions/ux-product-design',
        destination: '/en/solutions/ux-and-product-design',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
