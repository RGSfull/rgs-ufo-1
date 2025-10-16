/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@node-rs/argon2'],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.externals = config.externals || []
      config.externals.push({ '@node-rs/argon2': 'commonjs2 @node-rs/argon2' })
    }
    return config
  },
  eslint: { ignoreDuringBuilds: true },
}

export default nextConfig
