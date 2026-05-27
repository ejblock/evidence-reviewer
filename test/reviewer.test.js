import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewProject } from "../src/reviewer.js";
import { shannonEntropy } from "../src/utils/entropy.js";

test("scanner reports evidence-backed findings for vulnerable fixture", async () => {
  const report = await reviewProject("fixtures/vulnerable-app");
  assert.equal(report.summary.scannedFileCount > 0, true);
  assert.equal(report.findings.some((finding) => finding.rule === "secrets"), true);
  assert.equal(report.findings.some((finding) => finding.rule === "js-eval"), true);
  assert.equal(report.findings.some((finding) => finding.file && finding.line > 0), true);
});

test("entropy helper gives higher score for random-looking values", () => {
  assert.equal(shannonEntropy("aaaaaaaaaaaa") < shannonEntropy("aB93xZkLmQ12"), true);
});
