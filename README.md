# Evidence Reviewer

Evidence Reviewer is a portfolio-grade AI code review assistant that produces actionable findings with file paths, line numbers, snippets, confidence scores, and suggested fixes.

It works in two modes:

- **Deterministic offline review** using built-in static rules for security, reliability, dependency hygiene, and test coverage signals.
- **Optional AI review** using an OpenAI-compatible chat completions endpoint when `OPENAI_API_KEY` is available.

The design goal is simple: AI can help review code, but every claim should be tied to evidence a developer can inspect.

## Features

- Secret and credential leak detection
- Risky JavaScript patterns such as `eval`, dynamic `Function`, shell execution, and SQL string interpolation
- Dependency hygiene checks for lockfiles, risky scripts, and unpinned dependencies
- Test coverage heuristics for changed or important source files
- JSON, Markdown, and self-contained HTML reports
- Optional AI findings constrained to a strict evidence schema
- Zero runtime dependencies

## Quick Start

```bash
node src/cli.js fixtures/vulnerable-app --html reports/demo.html --markdown reports/demo.md
```

Review the generated report:

```bash
node src/cli.js . --json
```

## Optional AI Pass

Set an API key and enable AI review:

```bash
$env:OPENAI_API_KEY="..."
node src/cli.js . --ai --markdown reports/ai-review.md
```

Optional environment variables:

- `OPENAI_MODEL`, default `gpt-4.1-mini`
- `OPENAI_BASE_URL`, default `https://api.openai.com/v1`

The AI pass receives a compact evidence bundle and must return structured JSON. Invalid or unsupported AI output is preserved as a diagnostic instead of being trusted blindly.

## CLI

```bash
node src/cli.js [target] [options]
```

Options:

- `--json` prints JSON to stdout
- `--markdown <file>` writes a Markdown report
- `--html <file>` writes an HTML report
- `--ai` enables the optional AI review pass
- `--max-files <n>` limits scanned files, default `300`
- `--severity <level>` filters output: `info`, `low`, `medium`, `high`, `critical`
- `--help` shows usage

## Example Finding

```json
{
  "id": "sec-js-eval-1",
  "title": "Avoid eval with dynamic input",
  "severity": "high",
  "confidence": 0.92,
  "file": "src/server.js",
  "line": 42,
  "evidence": {
    "snippet": "eval(req.body.expression)",
    "reason": "Dynamic code execution can run attacker-controlled input."
  },
  "recommendation": "Replace eval with a constrained parser or explicit command map."
}
```

## Architecture

```text
src/cli.js
  parses arguments and writes reports

src/reviewer.js
  discovers files, runs rules, optionally runs AI review

src/rules/
  deterministic rules that produce evidence-backed findings

src/reporters/
  JSON, Markdown, and HTML renderers

src/ai/openaiReviewer.js
  optional OpenAI-compatible review pass
```

## Why This Is Portfolio-Relevant

This project demonstrates:

- Developer tooling design
- Static analysis and evidence modeling
- Security-minded engineering
- AI integration with guardrails
- Testable architecture without framework bloat
- Practical reporting UX

## Development

Run tests:

```bash
node --test
```

Run the demo scan:

```bash
node src/cli.js fixtures/vulnerable-app --html reports/demo.html --markdown reports/demo.md
```

## License

MIT
