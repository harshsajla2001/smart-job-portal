/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pdf-parse", "mammoth", "bcryptjs"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
