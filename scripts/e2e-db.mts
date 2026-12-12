import { mkdtempSync, realpathSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** 開発用 DB と分離した、実行ごとの SQLite ファイルを用意する。 */
export function createDisposableE2eDb(
  directory = tmpdir(),
): { databasePath: string; remove: () => void } {
  const root = mkdtempSync(path.join(realpathSync(directory), "template-e2e-"));
  const databasePath = path.join(root, "app.db");
  return {
    databasePath,
    remove: () => {
      for (const suffix of ["", "-wal", "-shm", "-journal"]) {
        rmSync(databasePath + suffix, { force: true });
      }
      rmdirSync(root);
    },
  };
}
