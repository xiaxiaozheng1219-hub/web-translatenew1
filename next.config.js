/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  // 静态导出时跳过 API 路由
  trailingSlash: true,
}

module.exports = nextConfig