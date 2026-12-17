import React from "react";
import {
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";

const severityColors = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#3b82f6",
};

const statusColors = {
  Open: "#3b82f6",
  "In progress": "#f59e0b",
  Resolved: "#10b981",
};

function ChartTip({ active, payload, total }) {
  const point = payload?.[0];
  if (!active || !point || !total) return null;
  const name = point.payload.name;
  return (
    <div className="chart-tip">
      {name} · {point.value} ({((100 * point.value) / total).toFixed(1)}%)
    </div>
  );
}

function series(counts, colors) {
  return Object.entries(counts).map(([name, value]) => ({
    name,
    value,
    fill: colors[name],
  }));
}

export default function AnalyticsDashboard({ summary }) {
  const { total, completion, severities, statuses } = summary;
  if (!total)
    return (
      <section className="analytics-empty" aria-label="Analytics">
        <h2>No findings yet</h2>
        <p>
          Your severity breakdown and remediation progress will appear here.
        </p>
      </section>
    );
  const severityData = series(severities, severityColors);
  const statusData = series(statuses, statusColors);
  return (
    <section className="analytics-grid" aria-label="Analytics dashboard">
      <article className="analytics-card">
        <h2>Findings by severity</h2>
        <div className="severity-layout">
          <div className="donut" aria-hidden="true">
            <ResponsiveContainer width="100%" height={172}>
              <PieChart>
                <Pie
                  data={severityData.filter((d) => d.value)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="69%"
                  outerRadius="96%"
                  stroke="#111a29"
                  strokeWidth={3}
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                />
                <Tooltip
                  content={<ChartTip total={total} />}
                  isAnimationActive={false}
                  allowEscapeViewBox={{ x: true }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <strong>{total}</strong> Total
            </div>
          </div>
          <ul className="severity-key" aria-label="Severity counts">
            {severityData.map(({ name, value, fill }) => (
              <li key={name}>
                <span style={{ backgroundColor: fill }} />
                {name}
                <strong>{value}</strong>
              </li>
            ))}
          </ul>
        </div>
      </article>
      <article className="analytics-card">
        <div className="line">
          <h2>Remediation status</h2>
          <strong className="completion">{completion}% resolved</strong>
        </div>
        <div aria-hidden="true">
          <ResponsiveContainer width="100%" height={142}>
            <BarChart
              data={statusData}
              layout="vertical"
              margin={{ top: 4, right: 30, left: 0, bottom: 0 }}
            >
              <XAxis hide type="number" domain={[0, "dataMax"]} />
              <YAxis
                type="category"
                dataKey="name"
                width={86}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#ced9e7", fontSize: 13 }}
                tickMargin={10}
              />
              <Tooltip
                cursor={false}
                content={<ChartTip total={total} />}
                isAnimationActive={false}
              />
              <Bar
                dataKey="value"
                barSize={15}
                radius={5}
                isAnimationActive={false}
                background={{ fill: "#202e42", radius: 5 }}
                label={{ position: "right", fill: "#edf3fb", offset: 8 }}
              >
                {statusData.map((d) => (
                  <Cell key={d.name} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-summary">
          {statuses.Open} open · {statuses["In progress"]} in progress ·{" "}
          {statuses.Resolved} of {total} resolved
        </p>
      </article>
    </section>
  );
}
