#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { reviewProject } from "./reviewer.js";
import { toMarkdown } from "./reporters/markdown.js";
import { toHtml } from "./reporters/html.js";

const severityRank = {
  info: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
};

function usage() {
  return `Evidence Reviewer

Usage:
  node src/cli.js [target] [options]

Options:
  --json                 Print JSON report to stdout
  --markdown <file>      Write Markdown report
  --html <file>          Write HTML report
  --ai                   Enable optional OpenAI-compatible AI review
  --max-files <n>        Limit scanned files, default 300
  --severity <level>     Minimum severity: info, low, medium, high, critical
  --help                 Show this message
`;
}

function parseArgs(argv) {
  const args = {
    target: ".",
    json: false,
    markdown: null,
    html: null,
    ai: false,
    maxFiles: 300,
    severity: "info"
  };

  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help") args.help = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--ai") args.ai = true;
    else if (arg === "--markdown") args.markdown = argv[++index];
    else if (arg === "--html") args.html = argv[++index];
    else if (arg === "--max-files") args.maxFiles = Number(argv[++index]);
    else if (arg === "--severity") args.severity = argv[++index];
    else positional.push(arg);
  }

  if (positional[0]) args.target = positional[0];
  if (!Number.isFinite(args.maxFiles) || args.maxFiles < 1) {
    throw new Error("--max-files must be a positive number");
  }
  if (!(args.severity in severityRank)) {
    throw new Error("--severity must be one of info, low, medium, high, critical");
  }
  return args;
}

async function writeReport(filePath, contents) {
  await mkdir(path.dirname(path.resolve(filePath)), { recursive: true });
  await writeFile(filePath, contents, "utf8");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return;
  }

  const report = await reviewProject(args.target, {
    enableAi: args.ai,
    maxFiles: args.maxFiles
  });

  report.findings = report.findings.filter(
    (finding) => severityRank[finding.severity] >= severityRank[args.severity]
  );
  report.summary.filteredFindingCount = report.findings.length;

  if (args.markdown) await writeReport(args.markdown, toMarkdown(report));
  if (args.html) await writeReport(args.html, toHtml(report));

  if (args.json || (!args.markdown && !args.html)) {
    console.log(JSON.stringify(report, null, 2));
  }
}

main().catch((error) => {
  console.error(`error: ${error.message}`);
  process.exitCode = 1;
});
