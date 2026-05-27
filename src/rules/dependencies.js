export async function runDependencyRules(context) {
  const findings = [];
  for (const file of context.packageFiles) {
    let packageJson;
    try {
      packageJson = JSON.parse(file.contents);
    } catch {
      findings.push({
        id: `package-json-invalid-${hash(file.relativePath)}`,
        source: "static",
        rule: "dependency-hygiene",
        title: "package.json is not valid JSON",
        severity: "medium",
        confidence: 0.98,
        file: file.relativePath,
        line: 1,
        evidence: {
          snippet: file.lines[0] ?? "",
          reason: "Invalid package metadata can break installs, CI, and dependency scanning."
        },
        recommendation: "Fix the JSON syntax and run the package manager validation command."
      });
      continue;
    }

    const rootHasLockfile = context.files.some((item) =>
      ["package-lock.json", "pnpm-lock.yaml", "yarn.lock"].includes(item.relativePath)
    );
    if (!rootHasLockfile && hasDependencies(packageJson)) {
      findings.push({
        id: `dependency-lockfile-${hash(file.relativePath)}`,
        source: "static",
        rule: "dependency-hygiene",
        title: "Dependencies are declared without a lockfile",
        severity: "medium",
        confidence: 0.88,
        file: file.relativePath,
        line: 1,
        evidence: {
          snippet: `"dependencies": ${JSON.stringify(packageJson.dependencies ?? packageJson.devDependencies ?? {})}`,
          reason: "Without a lockfile, installs may resolve different transitive versions across machines and CI."
        },
        recommendation: "Commit the appropriate lockfile for the package manager used by the project."
      });
    }

    for (const [scriptName, script] of Object.entries(packageJson.scripts ?? {})) {
      if (/curl\s+[^|]+\|\s*(sh|bash)|wget\s+[^|]+\|\s*(sh|bash)/.test(script)) {
        findings.push({
          id: `dependency-script-${hash(file.relativePath, scriptName)}`,
          source: "static",
          rule: "dependency-hygiene",
          title: "Package script pipes network content into a shell",
          severity: "high",
          confidence: 0.9,
          file: file.relativePath,
          line: findLine(file.lines, scriptName),
          evidence: {
            snippet: `"${scriptName}": "${script}"`,
            reason: "Piping downloaded content directly to a shell bypasses review and integrity checks."
          },
          recommendation: "Pin and verify install artifacts, or replace the script with a checked-in setup command."
        });
      }
    }

    for (const section of ["dependencies", "devDependencies"]) {
      for (const [name, version] of Object.entries(packageJson[section] ?? {})) {
        if (version === "*" || version === "latest") {
          findings.push({
            id: `dependency-unpinned-${hash(file.relativePath, name)}`,
            source: "static",
            rule: "dependency-hygiene",
            title: "Dependency version is not pinned to a meaningful range",
            severity: "low",
            confidence: 0.82,
            file: file.relativePath,
            line: findLine(file.lines, name),
            evidence: {
              snippet: `"${name}": "${version}"`,
              reason: "Floating versions can introduce unreviewed breaking changes."
            },
            recommendation: "Use a semver range or exact version that matches the project's update policy."
          });
        }
      }
    }
  }
  return findings;
}

function hasDependencies(packageJson) {
  return Boolean(
    Object.keys(packageJson.dependencies ?? {}).length ||
      Object.keys(packageJson.devDependencies ?? {}).length
  );
}

function findLine(lines, needle) {
  const index = lines.findIndex((line) => line.includes(needle));
  return index === -1 ? 1 : index + 1;
}

function hash(...parts) {
  return Buffer.from(parts.join(":")).toString("base64url").slice(0, 10);
}
