import { defineConfig, devices } from "@playwright/test";
import { createDisposableE2eDb } from "../scripts/e2e-db.mts";

const frontendOrigin = "http://127.0.0.1:13000";
const backendPort = 18000;
const backendOrigin = `http://127.0.0.1:${backendPort}`;
const database = createDisposableE2eDb(process.env.E2E_DATABASE_DIR?.trim() || undefined);
process.once("exit", database.remove);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "../.cache/playwright-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "../.cache/playwright-report", open: "never" }]],
  use: {
    baseURL: frontendOrigin,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // 開発用のサーバー・データと分離して、今回のワークツリーを検証する。
  webServer: [
    {
      command: "node ../scripts/start-e2e-backend.mts",
      wait: { stderr: new RegExp(`Uvicorn running on ${RegExp.escape(backendOrigin)} `) },
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        CORS_ORIGINS: frontendOrigin,
        E2E_BACKEND_PORT: String(backendPort),
        E2E_DATABASE_PATH: database.databasePath,
      },
    },
    {
      command: "pnpm dev --hostname 127.0.0.1 --port 13000",
      wait: { stdout: /Ready in / },
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        BACKEND_URL: backendOrigin,
        PLAYWRIGHT_E2E: "1",
      },
    },
  ],
});
