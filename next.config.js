/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['@prisma/client', 'pg'],
  allowedDevOrigins: ['192.168.1.126'],
};

module.exports = nextConfig;
