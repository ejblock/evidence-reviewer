const jsFilePattern = /\.(mjs|cjs|js|jsx|ts|tsx)$/;

const checks = [
  {
    rule: "js-eval",
    title: "Avoid dynamic code execution",
    severity: "high",
    confidence: 0.92,
    regex: /\b(eval|Function)\s*\(/,
    reason: "Dynamic code execution can run attacker-controlled input.",
    recommendation: "Replace dynamic execution with a constrained parser, allowlist, or explicit command map."
  },
  {
    rule: "js-shell-exec",
    title: "Review shell command execution",
    severity: "high",
    confidence: 0.84,
    regex: /\b(exec|execSync|spawn|spawnSync)\s*\(/,
    reason: "Shell execution can become command injection if any argument is user-controlled.",
    recommendation: "Use argument arrays, validate inputs, and avoid shell interpolation."
  },
  {
    rule: "js-sql-interpolation",
    title: "SQL query appears to use string interpolation",
    severity: "high",
    confidence: 0.86,
    regex: /(SELECT|INSERT|UPDATE|DELETE)[\s\S]{0,80}(\$\{|'\s*\+|\+\s*')/i,
    reason: "String-built SQL queries can introduce SQL injection.",
    recommendation: "Use parameterized queries or a query builder that binds values separately."
  },
  {
    rule: "js-empty-catch",
    title: "Empty catch block hides failures",
    severity: "medium",
    confidence: 0.8,
    regex: /catch\s*\([^)]*\)\s*{\s*}/,
    reason: "Swallowed errors make production failures hard to debug.",
    recommendation: "Log the error, return a meaningful failure, or document why ignoring it is safe."
  }
];

export async function runJavaScriptRules(context) {
  const findings = [];
  for (const file of context.files.filter((item) => jsFilePattern.test(item.relativePath))) {
    file.lines.forEach((line, index) => {
      for (const check of checks) {
        if (!check.regex.test(line)) continue;
        findings.push({
          id: `${check.rule}-${hash(file.relativePath, index)}`,
          source: "static",
          rule: check.rule,
          title: check.title,
          severity: check.severity,
          confidence: check.confidence,
          file: file.relativePath,
          line: index + 1,
          evidence: {
            snippet: line.trim(),
            reason: check.reason
          },
          recommendation: check.recommendation
        });
      }
    });
  }
  return findings;
}

function hash(...parts) {
  return Buffer.from(parts.join(":")).toString("base64url").slice(0, 10);
}
