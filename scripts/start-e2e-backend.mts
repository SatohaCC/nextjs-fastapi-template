import { execFileSync, spawn } from "node:child_process";
import { closeSync, openSync } from "node:fs";
import path from "node:path";

const backendDir = path.resolve(import.meta.dirname, "../backend");
const pythonPath = process.platform === "win32"
  ? path.join(backendDir, ".venv", "Scripts", "python.exe")
  : path.join(backendDir, ".venv", "bin", "python");
const databasePath = process.env.E2E_DATABASE_PATH;
if (!databasePath || !path.isAbsolute(databasePath)) {
  throw new Error("Playwright が用意した E2E 専用 DB のパスを指定してください。");
}
// 既存ファイルが指定された場合はマイグレーションを実行しない。
closeSync(openSync(databasePath, "wx"));
const options = {
  cwd: backendDir,
  env: { ...process.env, DATABASE_PATH: databasePath },
  stdio: "inherit" as const,
};

execFileSync(pythonPath, ["-B", "-m", "alembic", "upgrade", "head"], options);

const port = process.env.E2E_BACKEND_PORT || "18000";
const server = spawn(
  pythonPath,
  ["-B", "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", port],
  options,
);
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
server.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
server.once("close", (code, signal) => {
  process.exitCode ??= code ?? (signal ? 0 : 1);
});
