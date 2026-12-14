import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./tests/helpers/setup-db.js"],
    testTimeout: 20000,
    hookTimeout: 120000,
  },
});
