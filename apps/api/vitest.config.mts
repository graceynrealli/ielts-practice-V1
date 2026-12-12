import { resolve } from "node:path";
import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [swc.vite()],
  // The Postgres suites share one xp_config row, so test files run one after another.
  test: { fileParallelism: false },
  resolve: { alias: { "@ielts/shared": resolve(import.meta.dirname, "../../packages/shared/src/index.ts") } },
});
