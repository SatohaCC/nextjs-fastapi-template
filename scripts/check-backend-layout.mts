import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function findNestedServiceFiles(directory: string): string[] {
  const services = path.resolve(directory);
  return readdirSync(services, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".py") && entry.parentPath !== services)
    .map((entry) => path.relative(services, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const services = path.resolve(import.meta.dirname, "../backend/app/services");
  for (const file of findNestedServiceFiles(services)) {
    console.error(`app/services/${file}: サービスの Python モジュールは app/services 直下に配置してください。`);
    process.exitCode = 1;
  }
}
