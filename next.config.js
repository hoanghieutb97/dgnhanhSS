/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  // Cho phép mở trang dev từ máy khác trong mạng LAN
  allowedDevOrigins: ["192.168.1.240"],
};

module.exports = nextConfig;
