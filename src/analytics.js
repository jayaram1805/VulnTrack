import { levels, states } from "../shared.js";

export function summarize(rows) {
  const severities = Object.fromEntries(levels.map((name) => [name, 0]));
  const statuses = Object.fromEntries(states.map((name) => [name, 0]));
  let criticalActive = 0;
  for (const { severity, status } of rows) {
    severities[severity]++;
    statuses[status]++;
    if (severity === "Critical" && status !== "Resolved") criticalActive++;
  }
  const total = rows.length;
  const completion = total
    ? ((100 * statuses.Resolved) / total).toFixed(2)
    : "0.00";
  return { total, criticalActive, severities, statuses, completion };
}
