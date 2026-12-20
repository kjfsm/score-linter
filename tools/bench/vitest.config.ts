import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    benchmark: { include: ["bench/**/*.bench.ts"] },
  },
});
