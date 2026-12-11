import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@ielts/shared": resolve(import.meta.dirname, "../../packages/shared/src/index.ts") } },
});
