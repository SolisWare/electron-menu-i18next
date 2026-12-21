/**
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      // Run the existing suites against the TypeScript source for coverage only.
      { find: "@solisware/electron-menu-i18next", replacement: fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
      { find: /^(?:\.\.\/)+framework\/test-framework\.mjs$/, replacement: "vitest" },
    ],
  },
  test: {
    include: ["test/{functionality,integration}/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.d.ts"],
      reporter: process.env.GITHUB_ACTIONS === "true"
        ? ["text", "json-summary"]
        : ["text", "html", "lcov"],
      reportsDirectory: "test-results/coverage",
      thresholds: {
        branches: 75,
        functions: 75,
        lines: 75,
        statements: 75,
      },
      watermarks: {
        branches: [60, 75],
        functions: [60, 75],
        lines: [60, 75],
        statements: [60, 75],
      },
    },
  },
});
