export function toHtml(report) {
  const findings = report.findings.map(renderFinding).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Evidence Reviewer Report</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f7f8fa;
      --panel: #ffffff;
      --text: #1f2933;
      --muted: #5b6675;
      --border: #d9dee7;
      --accent: #176b87;
      --critical: #9f1239;
      --high: #b45309;
      --medium: #7c3aed;
      --low: #2563eb;
      --info: #475569;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--text);
    }
    header {
      padding: 32px clamp(20px, 5vw, 64px);
      background: #ffffff;
      border-bottom: 1px solid var(--border);
    }
    main {
      width: min(1120px, calc(100% - 40px));
      margin: 24px auto 56px;
    }
    h1 { margin: 0 0 8px; font-size: clamp(28px, 4vw, 44px); letter-spacing: 0; }
    h2 { margin: 0 0 16px; font-size: 20px; letter-spacing: 0; }
    .muted { color: var(--muted); }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
      margin-bottom: 24px;
    }
    .metric, .finding {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 18px;
    }
    .metric strong {
      display: block;
      font-size: 28px;
      margin-bottom: 4px;
    }
    .finding {
      margin-bottom: 14px;
      border-left: 5px solid var(--accent);
    }
    .finding[data-severity="critical"] { border-left-color: var(--critical); }
    .finding[data-severity="high"] { border-left-color: var(--high); }
    .finding[data-severity="medium"] { border-left-color: var(--medium); }
    .finding[data-severity="low"] { border-left-color: var(--low); }
    .finding[data-severity="info"] { border-left-color: var(--info); }
    .finding-title {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
    }
    .finding-title h3 {
      margin: 0;
      font-size: 18px;
      letter-spacing: 0;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: 2px 8px;
      border: 1px solid var(--border);
      border-radius: 999px;
      font-size: 12px;
      color: var(--muted);
      background: #f9fafb;
    }
    code, pre {
      font-family: "Cascadia Code", "SFMono-Regular", Consolas, monospace;
    }
    pre {
      overflow-x: auto;
      white-space: pre-wrap;
      background: #111827;
      color: #f9fafb;
      border-radius: 8px;
      padding: 14px;
      line-height: 1.5;
    }
    .location {
      color: var(--accent);
      font-weight: 650;
    }
  </style>
</head>
<body>
  <header>
    <h1>Evidence Reviewer Report</h1>
    <div class="muted">Generated ${escapeHtml(report.generatedAt)} for <code>${escapeHtml(report.target)}</code></div>
  </header>
  <main>
    <section class="summary" aria-label="summary">
      <div class="metric"><strong>${report.summary.scannedFileCount}</strong><span>files scanned</span></div>
      <div class="metric"><strong>${report.summary.filteredFindingCount}</strong><span>findings</span></div>
      <div class="metric"><strong>${report.durationMs}ms</strong><span>runtime</span></div>
      <div class="metric"><strong>${report.summary.aiEnabled ? "on" : "off"}</strong><span>AI pass</span></div>
    </section>
    <section>
      <h2>Findings</h2>
      ${findings || "<p>No findings matched the selected filters.</p>"}
    </section>
  </main>
</body>
</html>`;
}

function renderFinding(finding) {
  return `<article class="finding" data-severity="${escapeHtml(finding.severity)}">
  <div class="finding-title">
    <h3>${escapeHtml(finding.title)}</h3>
    <span class="badge">${escapeHtml(finding.severity)}</span>
    <span class="badge">${Math.round(finding.confidence * 100)}% confidence</span>
    <span class="badge">${escapeHtml(finding.source)}</span>
  </div>
  <p class="location">${escapeHtml(finding.file)}:${finding.line}</p>
  <pre>${escapeHtml(finding.evidence.snippet)}</pre>
  <p>${escapeHtml(finding.evidence.reason)}</p>
  <p><strong>Recommendation:</strong> ${escapeHtml(finding.recommendation)}</p>
</article>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
