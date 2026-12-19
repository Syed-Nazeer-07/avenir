import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const localChromium1255 = process.env.LOCALAPPDATA
  ? path.join(
      process.env.LOCALAPPDATA,
      "ms-playwright",
      "chromium-1255",
      "chrome-win64",
      "chrome.exe",
    )
  : null;

const launchExecutable =
  localChromium1255 && fs.existsSync(localChromium1255) ? localChromium1255 : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 60_000,
  reporter: [["list"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      PLAYWRIGHT_TEST: "1",
      AVENIR_DB_DRIVER: "sqlite",
      AVENIR_ALLOW_SQLITE_IN_PRODUCTION: "true",
      AVENIR_DB_PATH: "./data/e2e-avenir.db",
      AVENIR_STORAGE_DIR: "./data/e2e-storage",
    },
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(launchExecutable ? { launchOptions: { executablePath: launchExecutable } } : {}),
      },
    },
  ],
});
