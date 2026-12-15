/** @type {import('next').NextConfig} */
const nextConfig = {
  // another folder for test builds, so they don't break npm run dev
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
