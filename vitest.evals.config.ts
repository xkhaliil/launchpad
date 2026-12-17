import { defineConfig } from "vitest/config";

/** `npm run evals`: real AI requests, kept apart from `npm test`. */
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["evals/**/*.eval.ts"],
    setupFiles: ["evals/setup.ts"],
    testTimeout: 30 * 60_000,
    fileParallelism: false,
  },
});
