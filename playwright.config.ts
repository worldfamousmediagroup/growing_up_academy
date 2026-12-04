import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the local Supabase stack (`npx supabase start`) and
 * a production build. iPad is the primary device for children.
 */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    // Set PLAYWRIGHT_CHROMIUM_PATH to use a preinstalled Chromium instead of `npx playwright install`.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "ipad", use: { ...devices["iPad (gen 7) landscape"], browserName: "chromium" } },
  ],
  webServer: {
    command: "npm run start -- -p 3000",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Turns on the database-free Academy World test page (/design-fixtures/world).
    env: { WORLD_FIXTURES: "on" },
  },
});
