import https from "node:https";

const systemPrompt = `You are an evidence-first code reviewer.
Return only JSON with a "findings" array.
Each finding must include title, severity, confidence, file, line, evidence.snippet, evidence.reason, and recommendation.
Do not invent files, line numbers, or snippets. If evidence is insufficient, return an empty findings array.`;

export async function runOpenAiReview(context, existingFindings) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      findings: [],
      diagnostics: [
        {
          source: "openai",
          level: "info",
          message: "AI review skipped because OPENAI_API_KEY is not set."
        }
      ]
    };
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const baseUrl = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
  const bundle = buildEvidenceBundle(context, existingFindings);

  try {
    const response = await postJson(`${baseUrl}/chat/completions`, apiKey, {
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(bundle) }
      ]
    });

    const content = response.choices?.[0]?.message?.content ?? "{\"findings\":[]}";
    const parsed = JSON.parse(content);
    const findings = normalizeAiFindings(parsed.findings ?? []);
    return {
      findings,
      diagnostics: [
        {
          source: "openai",
          level: "info",
          message: `AI review completed with model ${model}.`
        }
      ]
    };
  } catch (error) {
    return {
      findings: [],
      diagnostics: [
        {
          source: "openai",
          level: "warning",
          message: `AI review failed: ${error.message}`
        }
      ]
    };
  }
}

function buildEvidenceBundle(context, existingFindings) {
  return {
    projectFiles: context.files.slice(0, 40).map((file) => ({
      file: file.relativePath,
      excerpt: file.lines.slice(0, 80).map((line, index) => `${index + 1}: ${line}`).join("\n")
    })),
    existingFindings: existingFindings.slice(0, 30)
  };
}

function normalizeAiFindings(findings) {
  return findings
    .filter((finding) => finding?.file && Number.isInteger(finding.line))
    .map((finding, index) => ({
      id: `ai-${index + 1}-${hash(finding.file, finding.line, finding.title)}`,
      source: "ai",
      rule: "ai-review",
      title: String(finding.title ?? "AI review finding"),
      severity: normalizeSeverity(finding.severity),
      confidence: clamp(Number(finding.confidence) || 0.5),
      file: String(finding.file),
      line: finding.line,
      evidence: {
        snippet: String(finding.evidence?.snippet ?? ""),
        reason: String(finding.evidence?.reason ?? "AI reviewer cited this as relevant evidence.")
      },
      recommendation: String(finding.recommendation ?? "Review the cited code and add a targeted fix.")
    }));
}

function postJson(url, apiKey, payload) {
  const body = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const request = https.request(
      url,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body)
        }
      },
      (response) => {
        let data = "";
        response.on("data", (chunk) => {
          data += chunk;
        });
        response.on("end", () => {
          if (response.statusCode < 200 || response.statusCode >= 300) {
            reject(new Error(`HTTP ${response.statusCode}: ${data.slice(0, 200)}`));
            return;
          }
          resolve(JSON.parse(data));
        });
      }
    );
    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

function normalizeSeverity(value) {
  return ["info", "low", "medium", "high", "critical"].includes(value) ? value : "medium";
}

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

function hash(...parts) {
  return Buffer.from(parts.join(":")).toString("base64url").slice(0, 10);
}
