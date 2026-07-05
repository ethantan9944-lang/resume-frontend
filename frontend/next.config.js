/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Disable trailing slash redirects to prevent URL issues with IP addresses
  trailingSlash: false,
}

module.exports = nextConfig

