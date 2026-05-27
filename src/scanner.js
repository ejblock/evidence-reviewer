import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ignoredDirs = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".next",
  ".turbo",
  "vendor"
]);

const textExtensions = new Set([
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".json",
  ".md",
  ".yml",
  ".yaml",
  ".env",
  ".example",
  ".py",
  ".rb",
  ".go",
  ".java",
  ".cs",
  ".sql",
  ".sh",
  ".ps1",
  ".dockerfile"
]);

export async function discoverFiles(root, options = {}) {
  const maxFiles = options.maxFiles ?? 300;
  const found = [];

  async function walk(current) {
    if (found.length >= maxFiles) return;
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (found.length >= maxFiles) return;
      const absolutePath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!ignoredDirs.has(entry.name)) await walk(absolutePath);
      } else if (entry.isFile() && shouldRead(entry.name)) {
        found.push({
          absolutePath,
          relativePath: path.relative(root, absolutePath).replaceAll("\\", "/")
        });
      }
    }
  }

  await walk(root);
  return found;
}

export async function readTextFiles(files) {
  const output = [];
  for (const file of files) {
    const contents = await readFile(file.absolutePath, "utf8").catch(() => null);
    if (contents === null || contents.includes("\u0000")) continue;
    output.push({
      ...file,
      contents,
      lines: contents.split(/\r?\n/)
    });
  }
  return output;
}

function shouldRead(fileName) {
  const lower = fileName.toLowerCase();
  if (lower === "dockerfile" || lower.endsWith(".dockerfile")) return true;
  if (lower.startsWith(".env")) return true;
  return textExtensions.has(path.extname(lower));
}
