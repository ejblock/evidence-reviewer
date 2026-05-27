const sourcePattern = /^(src|app|lib)\//;
const implementationPattern = /\.(js|jsx|ts|tsx)$/;
const testPattern = /(\.test|\.spec)\.(js|jsx|ts|tsx)$|__(tests?|specs?)\//;

export async function runTestingRules(context) {
  const testFiles = new Set(
    context.files.filter((file) => testPattern.test(file.relativePath)).map((file) => normalize(file.relativePath))
  );

  const findings = [];
  for (const file of context.files) {
    if (!sourcePattern.test(file.relativePath)) continue;
    if (!implementationPattern.test(file.relativePath)) continue;
    if (testPattern.test(file.relativePath)) continue;

    const expected = candidates(file.relativePath);
    if (expected.some((item) => testFiles.has(item))) continue;

    const exportedSymbols = file.lines.filter((line) => /^\s*export\s+/.test(line)).length;
    if (exportedSymbols === 0 && file.lines.length < 80) continue;

    findings.push({
      id: `testing-missing-${hash(file.relativePath)}`,
      source: "static",
      rule: "testing",
      title: "Important source file has no nearby test",
      severity: "low",
      confidence: 0.7,
      file: file.relativePath,
      line: 1,
      evidence: {
        snippet: file.lines.find((line) => /^\s*export\s+/.test(line))?.trim() ?? file.lines[0]?.trim() ?? "",
        reason: "The file appears to expose behavior but no matching .test or .spec file was found."
      },
      recommendation: "Add a focused unit test or integration test that covers the exported behavior."
    });
  }
  return findings;
}

function candidates(relativePath) {
  const normalized = normalize(relativePath);
  const withoutExt = normalized.replace(/\.(js|jsx|ts|tsx)$/, "");
  return [
    `${withoutExt}.test.js`,
    `${withoutExt}.test.ts`,
    `${withoutExt}.spec.js`,
    `${withoutExt}.spec.ts`,
    normalized.replace("src/", "src/__tests__/").replace(/\.(js|jsx|ts|tsx)$/, ".test.js")
  ];
}

function normalize(value) {
  return value.replaceAll("\\", "/");
}

function hash(...parts) {
  return Buffer.from(parts.join(":")).toString("base64url").slice(0, 10);
}
