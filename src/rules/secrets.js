import { shannonEntropy } from "../utils/entropy.js";

const secretPatterns = [
  {
    label: "AWS access key",
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
    severity: "critical"
  },
  {
    label: "GitHub token",
    regex: /\bgh[pousr]_[A-Za-z0-9_]{36,255}\b/g,
    severity: "critical"
  },
  {
    label: "private key",
    regex: /-----BEGIN (RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g,
    severity: "critical"
  },
  {
    label: "generic secret assignment",
    regex: /\b(api[_-]?key|secret|password|token)\b\s*[:=]\s*["']([^"']{12,})["']/gi,
    severity: "high"
  }
];

export async function runSecretRules(context) {
  const findings = [];
  for (const file of context.files) {
    file.lines.forEach((line, index) => {
      for (const pattern of secretPatterns) {
        for (const match of line.matchAll(pattern.regex)) {
          const candidate = match[2] ?? match[0];
          if (pattern.label === "generic secret assignment" && shannonEntropy(candidate) < 3.2) {
            continue;
          }
          findings.push({
            id: `secret-${hash(file.relativePath, index, pattern.label)}`,
            source: "static",
            rule: "secrets",
            title: `${pattern.label} may be committed`,
            severity: pattern.severity,
            confidence: pattern.label === "generic secret assignment" ? 0.78 : 0.95,
            file: file.relativePath,
            line: index + 1,
            evidence: {
              snippet: redact(line.trim()),
              reason: "Credential-like material appears in source control."
            },
            recommendation: "Rotate the credential if it is real, move it to a secret manager, and commit only a documented environment variable name."
          });
        }
      }
    });
  }
  return findings;
}

function redact(value) {
  return value.replace(/(["']?)([A-Za-z0-9_+/=-]{8})([A-Za-z0-9_+/=-]{8,})(["']?)/g, "$1$2...[redacted]$4");
}

function hash(...parts) {
  return Buffer.from(parts.join(":")).toString("base64url").slice(0, 10);
}
