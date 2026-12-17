import test from "node:test";
import assert from "node:assert/strict";
import { samples } from "../server/sample.js";
import { summarize } from "../src/analytics.js";

test("sample totals and rounding", () => {
  assert.deepEqual(summarize(samples), {
    total: 12,
    criticalActive: 2,
    completion: "33.33",
    severities: { Critical: 2, High: 4, Medium: 4, Low: 2 },
    statuses: { Open: 5, "In progress": 3, Resolved: 4 },
  });
});
test("empty workspace has zero totals", () => {
  const summary = summarize([]);
  assert.equal(summary.completion, "0.00");
  assert.equal(summary.total, 0);
  assert.equal(summary.statuses.Resolved, 0);
});
test("resolving critical findings retains severity history", () => {
  const summary = summarize([{ severity: "Critical", status: "Resolved" }]);
  assert.equal(summary.completion, "100.00");
  assert.equal(summary.criticalActive, 0);
  assert.equal(summary.severities.Critical, 1);
});
