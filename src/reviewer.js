import { stat } from "node:fs/promises";
import path from "node:path";
import { discoverFiles, readTextFiles } from "./scanner.js";
import { runSecretRules } from "./rules/secrets.js";
import { runJavaScriptRules } from "./rules/javascript.js";
import { runDependencyRules } from "./rules/dependencies.js";
import { runTestingRules } from "./rules/testing.js";
import { runOpenAiReview } from "./ai/openaiReviewer.js";

const ruleSets = [
  runSecretRules,
  runJavaScriptRules,
  runDependencyRules,
  runTestingRules
];

export async function reviewProject(targetPath, options = {}) {
  const startedAt = new Date();
  const root = path.resolve(targetPath);
  const rootStat = await stat(root);
  if (!rootStat.isDirectory()) {
    throw new Error(`Target must be a directory: ${targetPath}`);
  }

  const files = await discoverFiles(root, {
    maxFiles: options.maxFiles ?? 300
  });
  const textFiles = await readTextFiles(files);

  const context = {
    root,
    files: textFiles,
    packageFiles: textFiles.filter((file) => file.relativePath.endsWith("package.json"))
  };

  const findings = [];
  for (const runRules of ruleSets) {
    findings.push(...(await runRules(context)));
  }

  const aiDiagnostics = [];
  if (options.enableAi) {
    const aiResult = await runOpenAiReview(context, findings);
    findings.push(...aiResult.findings);
    aiDiagnostics.push(...aiResult.diagnostics);
  }

  const sortedFindings = findings
    .map((finding, index) => ({ ...finding, id: finding.id ?? `finding-${index + 1}` }))
    .sort(compareFindings);

  const completedAt = new Date();
  return {
    tool: {
      name: "Evidence Reviewer",
      version: "1.0.0"
    },
    target: root,
    generatedAt: completedAt.toISOString(),
    durationMs: completedAt.getTime() - startedAt.getTime(),
    summary: summarize(sortedFindings, textFiles, aiDiagnostics),
    findings: sortedFindings,
    diagnostics: aiDiagnostics
  };
}

function summarize(findings, files, diagnostics) {
  const bySeverity = {};
  for (const finding of findings) {
    bySeverity[finding.severity] = (bySeverity[finding.severity] ?? 0) + 1;
  }
  return {
    scannedFileCount: files.length,
    findingCount: findings.length,
    filteredFindingCount: findings.length,
    bySeverity,
    aiEnabled: diagnostics.some((item) => item.source === "openai")
  };
}

function compareFindings(a, b) {
  const severity = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
  return (
    severity[b.severity] - severity[a.severity] ||
    a.file.localeCompare(b.file) ||
    a.line - b.line
  );
}
