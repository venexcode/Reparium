const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:8080';

const nextConfig = {
  async rewrites() {
    return [
      { source: '/backend/:path*', destination: `${BACKEND_URL}/:path*` },
    ];
  },
};

export default nextConfig;
