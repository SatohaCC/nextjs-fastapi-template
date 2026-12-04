import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const frontend = fileURLToPath(new URL("../frontend/", import.meta.url));
const biome = createRequire(new URL("../frontend/package.json", import.meta.url)).resolve(
  "@biomejs/biome/bin/biome",
);

function lintImports(layer: string, imports: readonly string[]) {
  const directory = mkdtempSync(join(frontend, "src", layer, "biome-probe-"));
  const file = join(directory, "imports.ts");
  writeFileSync(file, imports.map((specifier) => `import "${specifier}";\n`).join(""));
  try {
    const result = spawnSync(
      process.execPath,
      [biome, "lint", "--only=style/noRestrictedImports", "--colors=off", "--max-diagnostics=50", file],
      { cwd: frontend, encoding: "utf8" },
    );
    assert.ifError(result.error);
    return result;
  } finally {
    unlinkSync(file);
    rmdirSync(directory);
  }
}

const appRestrictions = ["@/shared/ui/internal", "@tanstack/react-query", "@ui-sdk", "zod"];
const appImports = ["@/shared/ui", "@/shared/lib/api", "next/navigation"];
const cases = [
  {
    layer: "shared/ui",
    restricted: [
      "next",
      "@/features",
      "@/app",
      "@/shared/components",
      "@/shared/lib",
      "@tanstack/react-query",
    ],
    allowed: ["@ui-sdk/react/field"],
  },
  {
    layer: "shared/components",
    restricted: [
      "next",
      "@/features",
      "@/app",
      "@/shared/lib",
      "@/shared/ui/internal",
      "@ui-sdk",
      "@tanstack/react-query",
    ],
    allowed: ["@/shared/ui"],
  },
  { layer: "features", restricted: appRestrictions, allowed: appImports },
  { layer: "app", restricted: appRestrictions, allowed: appImports },
  { layer: "shared/lib", restricted: [], allowed: ["zod", "@tanstack/react-query"] },
];

for (const { layer, restricted, allowed } of cases) {
  if (restricted.length > 0) test(`${layer} の禁止 import をルート・直下・深いサブパスで検出する`, () => {
    const imports = restricted.flatMap((root) => [root, `${root}/one`, `${root}/one/two`]);

    const result = lintImports(layer, imports);

    assert.equal(result.status, 1, result.stderr);
    assert.equal(
      result.stderr.match(/lint\/style\/noRestrictedImports/g)?.length,
      imports.length,
      result.stderr,
    );
  });

  test(`${layer} の公開入口への import を許可する`, () => {
    const result = lintImports(layer, allowed);

    assert.equal(result.status, 0, result.stderr);
  });
}
