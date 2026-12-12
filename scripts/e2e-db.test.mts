import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createDisposableE2eDb } from "./e2e-db.mts";

test("指定した場所で DB を分離し、自分の DB と補助ファイルだけを削除する", (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), "template-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const existing = path.join(directory, "app.db");
  writeFileSync(existing, "existing");
  const first = createDisposableE2eDb(directory);
  const second = createDisposableE2eDb(directory);
  assert.notEqual(first.databasePath, second.databasePath);
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    writeFileSync(first.databasePath + suffix, "first");
  }
  writeFileSync(second.databasePath, "second");
  first.remove();
  assert.equal(existsSync(path.dirname(first.databasePath)), false);
  assert.equal(existsSync(second.databasePath), true);
  assert.equal(existsSync(existing), true);
  second.remove();
});
