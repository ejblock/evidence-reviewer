export function toMarkdown(report) {
  const lines = [
    "# Evidence Reviewer Report",
    "",
    `Generated: ${report.generatedAt}`,
    `Target: \`${report.target}\``,
    "",
    "## Summary",
    "",
    `- Files scanned: ${report.summary.scannedFileCount}`,
    `- Findings: ${report.summary.filteredFindingCount}`,
    `- Duration: ${report.durationMs}ms`,
    ""
  ];

  if (report.findings.length === 0) {
    lines.push("No findings matched the selected filters.", "");
    return lines.join("\n");
  }

  lines.push("## Findings", "");
  for (const finding of report.findings) {
    lines.push(
      `### ${finding.title}`,
      "",
      `- Severity: **${finding.severity}**`,
      `- Confidence: ${Math.round(finding.confidence * 100)}%`,
      `- Location: \`${finding.file}:${finding.line}\``,
      `- Source: ${finding.source}`,
      "",
      "Evidence:",
      "",
      "```text",
      finding.evidence.snippet,
      "```",
      "",
      finding.evidence.reason,
      "",
      `Recommendation: ${finding.recommendation}`,
      ""
    );
  }

  return lines.join("\n");
}
