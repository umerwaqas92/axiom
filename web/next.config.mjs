const API_URL = process.env.API_INTERNAL_URL || "http://localhost:8080";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Same-origin proxy so the session cookie belongs to :3000 and the
  // browser sends it automatically. The Go API stays on :8080.
  async redirects() {
    return [{ source: "/dashboar", destination: "/dashboard", permanent: false }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
