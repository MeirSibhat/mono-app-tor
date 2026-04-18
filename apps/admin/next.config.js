const { withNx } = require("@nx/next/plugins/with-nx");

/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  nx: {
    svgr: false,
  },
};

module.exports = withNx(nextConfig);
