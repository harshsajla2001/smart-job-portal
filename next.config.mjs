/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NEXT_STANDALONE === "true" ? { output: "standalone" } : {}),
  serverExternalPackages: ["pdf-parse", "mammoth", "bcryptjs"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
