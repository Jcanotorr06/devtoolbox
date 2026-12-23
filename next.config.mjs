/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
  async rewrites() {
    return [{ source: "/manifest.json", destination: "/manifest.webmanifest" }];
  },
};

export default config;
