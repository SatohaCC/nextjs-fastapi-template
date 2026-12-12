import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	classifyFailureCategory,
	evaluateFailureLogs,
	formatEvalReportMarkdown,
} from "./eval-agent-loop.mts";

test("CLI は Markdown・JSON を出力し、再発と不正な引数を終了コードで区別する", (t) => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "eval-agent-cli-"));
	t.after(() => fs.rmSync(root, { recursive: true, force: true }));
	const failuresDir = path.join(root, ".cache", "agent-failures");
	fs.mkdirSync(failuresDir, { recursive: true });
	const rows = ["constructor", "__proto__"].map((tool) =>
		JSON.stringify({ tool, target: "a.ts", errorSummary: "lint", signature: "same" }),
	);
	fs.writeFileSync(path.join(failuresDir, "sample.jsonl"), rows.join("\n"));
	const entry = fileURLToPath(new URL("./eval-agent-loop.mts", import.meta.url));
	const run = (...args: string[]) =>
		spawnSync(process.execPath, [entry, ...args], { cwd: root, encoding: "utf8" });

	const markdown = run();
	assert.equal(markdown.status, 0, markdown.stderr);
	assert.match(markdown.stdout, /^#/);
	const json = run("--json", "--strict");
	assert.equal(json.status, 1, json.stderr);
	const report = JSON.parse(json.stdout);
	assert.deepEqual(report.byTool, { constructor: 1, ["__proto__"]: 1 });
	assert.equal(run("--threshold", "3", "--strict").status, 0);
	for (const value of ["--strict", "2.5", "2junk"]) {
		const invalid = run("--threshold", value);
		assert.equal(invalid.status, 2);
		assert.match(invalid.stderr, /--threshold/);
	}
});

test("ログディレクトリが存在しない場合は空レポートを返す", () => {
	const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "eval-agent-empty-"));
	try {
		const report = evaluateFailureLogs(tmpRoot);
		assert.equal(report.totalFailures, 0);
		assert.equal(report.filesScanned, 0);
		assert.deepEqual(report.recurringSignatures, []);
		assert.equal(report.hasAlert, false);
	} finally {
		fs.rmSync(tmpRoot, { recursive: true, force: true });
	}
});

test("classifyFailureCategory が各失敗カテゴリを判定できる", () => {
	assert.equal(
		classifyFailureCategory({
			cause: "import-linter",
			errorSummary: "依存方向違反",
			target: "backend/app/domain/a.py",
		}),
		"boundary",
	);
	assert.equal(
		classifyFailureCategory({
			cause: "mypy",
			errorSummary: "Argument 1 has incompatible type",
			target: "backend/app/a.py",
		}),
		"typecheck",
	);
	assert.equal(
		classifyFailureCategory({
			cause: "biome",
			errorSummary: "format error",
			target: "frontend/src/a.ts",
		}),
		"lint",
	);
	assert.equal(
		classifyFailureCategory({
			cause: "postgres",
			errorSummary: "SQLSTATE 55P03 lock_not_available",
			target: "backend/app/infrastructure/persistence/database.py",
		}),
		"runtime",
	);
	assert.equal(
		classifyFailureCategory({
			cause: "pytest",
			errorSummary: "AssertionError",
			target: "backend/tests/test_a.py",
		}),
		"test",
	);
	assert.equal(
		classifyFailureCategory({
			errorSummary: "unknown failure",
			target: "scripts/foo.mts",
		}),
		"other",
	);
});

test("重複シグネチャを集計ししきい値以上でアラートと Markdown を生成する", () => {
	const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "eval-agent-logs-"));
	try {
		const failuresDir = path.join(tmpRoot, ".cache", "agent-failures");
		fs.mkdirSync(failuresDir, { recursive: true });
		const rows = [
			JSON.stringify({
				timestamp: "2026-12-09T00:00:00Z",
				tool: "bash",
				target: "backend/app/a.py",
				errorSummary: "mypy error",
				cause: "mypy",
				signature: "sig-mypy-1",
			}),
			JSON.stringify({
				timestamp: "2026-12-09T00:01:00Z",
				tool: "bash",
				target: "backend/app/a.py",
				errorSummary: "mypy error",
				cause: "mypy",
				signature: "sig-mypy-1",
			}),
			JSON.stringify({
				timestamp: "2026-12-09T00:02:00Z",
				tool: "bash",
				target: "frontend/src/b.ts",
				errorSummary: "biome lint",
				cause: "biome",
				signature: "sig-biome-1",
			}),
			"{invalid-json",
		];
		fs.writeFileSync(path.join(failuresDir, "2026-12-09.jsonl"), `${rows.join("\n")}\n`);

		const report = evaluateFailureLogs(tmpRoot, { threshold: 2 });
		assert.equal(report.totalFailures, 3);
		assert.equal(report.filesScanned, 1);
		assert.deepEqual(report.byCategory, { typecheck: 2, lint: 1 });
		assert.deepEqual(report.byTool, { bash: 3 });
		assert.equal(report.hasAlert, true);
		assert.equal(report.recurringSignatures.length, 1);
		assert.equal(report.recurringSignatures[0]?.signature, "sig-mypy-1");
		assert.equal(report.recurringSignatures[0]?.count, 2);

		const markdown = formatEvalReportMarkdown(report);
		assert.match(markdown, /sig-mypy-1/);
		assert.match(markdown, /警告状態: あり/);
	} finally {
		fs.rmSync(tmpRoot, { recursive: true, force: true });
	}
});
