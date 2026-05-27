# Portfolio Talking Points

## Elevator Pitch

Evidence Reviewer is an AI-ready code review assistant that treats review comments as claims requiring evidence. It combines deterministic static checks with an optional LLM pass, then emits JSON, Markdown, and HTML reports with precise file and line references.

## Problem

AI review tools can be useful, but developers often lose time when comments are vague, unverifiable, or not tied to the code. This project focuses on making review findings inspectable and repeatable.

## Engineering Highlights

- Dependency-free Node implementation for simple setup and easy auditing
- Rule engine with consistent evidence schema
- Optional OpenAI-compatible reviewer guarded by strict JSON parsing
- CLI ergonomics with severity filtering and multiple report formats
- Test fixture that demonstrates security, dependency, and reliability findings

## Possible Extensions

- GitHub Actions integration that annotates pull requests
- SARIF output for GitHub code scanning
- Baseline mode to track new findings only
- More language-specific rules for Python, Java, Go, and SQL
- Web dashboard for historical review trends
