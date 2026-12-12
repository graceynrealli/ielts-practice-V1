const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

// Expo auto-configures watchFolders and node_modules lookup for pnpm monorepos (SDK 52+).
const config = getDefaultConfig(__dirname);

// @ielts/shared ships CommonJS in dist/ (not built in dev or CI). Resolve it to the TypeScript
// source so Metro compiles it directly, the same way apps/web does.
const sharedEntry = path.resolve(__dirname, "../../packages/shared/src/index.ts");
const upstreamResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "@ielts/shared") {
    return { type: "sourceFile", filePath: sharedEntry };
  }
  return upstreamResolve
    ? upstreamResolve(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
