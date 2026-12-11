import { resolve } from "node:path";

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ["@ielts/shared"],
  webpack: (webpackConfig) => {
    // Use the shared TypeScript source directly so the web app needs no prior build of the package.
    webpackConfig.resolve.alias["@ielts/shared"] = resolve(import.meta.dirname, "../../packages/shared/src/index.ts");
    return webpackConfig;
  },
};
export default config;
