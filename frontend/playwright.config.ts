import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const frontendOrigin = "http://127.0.0.1:13000";
const backendPort = 18000;
const backendOrigin = `http://127.0.0.1:${backendPort}`;

const databasePath = join(tmpdir(), `template-e2e-${randomUUID()}.db`);

process.once("exit", () => {
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    rmSync(databasePath + suffix, { force: true });
  }
});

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
      command: `pnpm -C ../backend exec python -B -m uvicorn app.main:app --host 127.0.0.1 --port ${backendPort} --log-level info`,
      wait: { stderr: new RegExp(`Uvicorn running on ${RegExp.escape(backendOrigin)} `) },
      reuseExistingServer: false,
      timeout: 30_000,
      env: { CORS_ORIGINS: frontendOrigin, DATABASE_PATH: databasePath },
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
