import { resolve } from "node:path";
import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [swc.vite()],
  resolve: { alias: { "@ielts/shared": resolve(import.meta.dirname, "../../packages/shared/src/index.ts") } },
});
