import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/Products',
        destination: '/products',
        permanent: false,
      },
      {
        source: '/About',
        destination: '/about',
        permanent: false,
      },
      {
        source: '/Contact',
        destination: '/contacts',
        permanent: false,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
