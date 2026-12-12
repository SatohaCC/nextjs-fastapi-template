import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { findNestedServiceFiles } from "./check-backend-layout.mts";

test("サンプルのサービス直下の Python モジュールを許可し、入れ子のモジュールを検出する", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "service-layout-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "generated"));
  writeFileSync(path.join(root, "tasks.py"), "");
  writeFileSync(path.join(root, "generated", "notes.txt"), "");
  assert.deepEqual(findNestedServiceFiles(root), []);
  writeFileSync(path.join(root, "generated", "tasks.py"), "");
  assert.deepEqual(findNestedServiceFiles(root), ["generated/tasks.py"]);
});
