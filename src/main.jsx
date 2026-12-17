import { summarize } from "./analytics.js";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  Plus,
  Download,
  Search,
  LogOut,
  ChevronRight,
  Layers,
  TriangleAlert,
  CircleCheck,
  Clock3,
  X,
  LayoutDashboard,
} from "lucide-react";
import { levels, states, limits } from "../shared.js";
import "./style.css";

const AnalyticsDashboard = React.lazy(
  () => import("./components/AnalyticsDashboard.jsx"),
);

async function api(path = "findings", method = "GET", body) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
  return data;
}
function download(rows) {
  const keys = [
    "title",
    "asset",
    "severity",
    "status",
    "owner",
    "notes",
    "updated",
  ];
  const quote = (v) =>
    '"' +
    String(v)
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const csv = [
    keys.join(","),
    ...rows.map((row) => keys.map((k) => quote(row[k])).join(",")),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "findings.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const logo = (
  <strong className="brand">
    <ShieldCheck size={30} />
    VulnTrack
  </strong>
);
function Auth({ run, busy, error }) {
  const [register, set] = useState(true);
  return (
    <section className="auth">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const { email, password, seed } = e.target.elements;
          run(async () => {
            await api(register ? "register" : "login", "POST", {
              email: email.value,
              password: password.value,
              seed: !!seed?.checked,
            });
          });
        }}
      >
        {logo}
        <h1>{register ? "Create your workspace" : "Welcome back"}</h1>
        <p>Track security findings from discovery to resolution.</p>
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength={10}
            maxLength={128}
            placeholder="10 characters or more"
            required
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        {register && (
          <label>
            <input name="seed" type="checkbox" defaultChecked /> Include 12
            sample findings
          </label>
        )}
        {error}
        <button className="primary" disabled={busy}>
          {register ? "Create account" : "Sign in"}
        </button>
        <button type="button" onClick={() => set(!register)}>
          {register ? "Already registered? Sign in" : "Create an account"}
        </button>
      </form>
    </section>
  );
}
function Select({ values, value, onChange, all }) {
  return (
    <select
      aria-label={all}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {all && <option value="">{all}</option>}
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
function Editor({ item, close, run, error, busy }) {
  const [draft, set] = useState(item);
  const field = (k) => (v) => set({ ...draft, [k]: v });
  const id = item._id;
  const path = id ? "findings/" + id : "findings";
  return (
    <dialog
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api(path, id ? "PUT" : "POST", draft));
        }}
      >
        <div className="line">
          <h2>{id ? "Edit finding" : "New finding"}</h2>
          <button
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        {Object.keys(limits).map((k) => {
          const Input = k === "notes" ? "textarea" : "input";
          return (
            <label key={k}>
              {k === "notes" ? "Remediation notes" : k}
              <Input
                required={["title", "asset"].includes(k)}
                maxLength={limits[k]}
                value={draft[k] || ""}
                onChange={(e) => field(k)(e.target.value)}
              />
            </label>
          );
        })}
        <div className="line">
          <label>
            Severity
            <Select
              values={levels}
              value={draft.severity}
              onChange={field("severity")}
            />
          </label>
          <label>
            Status
            <Select
              values={states}
              value={draft.status}
              onChange={field("status")}
            />
          </label>
        </div>
        {error}
        <div className="line">
          {id && (
            <button
              type="button"
              disabled={busy}
              className="danger"
              onClick={() => {
                if (confirm("Permanently delete this finding?"))
                  run(() => api(path, "DELETE", {}));
              }}
            >
              Delete
            </button>
          )}
          <button disabled={busy} className="primary">
            Save finding
          </button>
        </div>
      </form>
    </dialog>
  );
}
function Dashboard({ data, run, error, busy, edit, item }) {
  const [q, search] = useState(""),
    [level, filter] = useState(""),
    [status, choose] = useState(""),
    [sort, order] = useState("Latest updated");
  const { rows, email } = data;
  const visible = rows.filter(
    (r) =>
      (!level || level === r.severity) &&
      (!status || status === r.status) &&
      [r.title, r.asset, r.owner]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (sort === "Severity first")
    visible.sort(
      (a, b) => levels.indexOf(a.severity) - levels.indexOf(b.severity),
    );
  const summary = React.useMemo(() => summarize(rows), [rows]);
  const cards = [
    ["Total findings", summary.total, Layers],
    ["Critical active", summary.criticalActive, TriangleAlert],
    ["In progress", summary.statuses["In progress"], Clock3],
    ["Resolved", summary.statuses.Resolved, CircleCheck],
  ];
  return (
    <>
      <header>
        <nav>
          {logo}
          <span className="tab">
            <LayoutDashboard size={17} />
            Dashboard
          </span>
          <small>{email}</small>
          <button
            title="Sign out"
            disabled={busy}
            onClick={() => run(() => api("logout", "POST", {}), true)}
          >
            <LogOut size={17} />
          </button>
        </nav>
      </header>
      <main>
        <div className="line">
          <div>
            <h1>Security overview</h1>
            <p>Monitor vulnerabilities and track remediation.</p>
          </div>
          <div className="actions">
            <button
              disabled={!visible.length}
              onClick={() => download(visible)}
            >
              <Download />
              Export CSV
            </button>
            <button
              className="primary"
              onClick={() => edit({ severity: "Medium", status: "Open" })}
            >
              <Plus />
              New finding
            </button>
          </div>
        </div>
        <section className="cards">
          {cards.map(([name, n, Icon], i) => (
            <article key={name}>
              <div>
                <span>{name}</span>
                <b>{n}</b>
              </div>
              <i className={"c" + i}>
                <Icon />
              </i>
            </article>
          ))}
        </section>
        {!item && error}
        <React.Suspense fallback={<p>Loading analytics…</p>}>
          <AnalyticsDashboard summary={summary} />
        </React.Suspense>
        <section className="panel">
          <div className="toolbar">
            <h2>
              Findings <em>{visible.length}</em>
            </h2>
            <div className="search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search findings…"
                aria-label="Search findings"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <Select
              all="All severities"
              values={levels}
              value={level}
              onChange={filter}
            />
            <Select
              all="All statuses"
              values={states}
              value={status}
              onChange={choose}
            />
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option>Latest updated</option>
              <option>Severity first</option>
            </select>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Finding",
                    "Severity",
                    "Status",
                    "Owner",
                    "Updated",
                    "",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r._id} onClick={() => edit(r)}>
                    <td>
                      <button className="title">{r.title}</button>
                      <small>{r.asset}</small>
                    </td>
                    <td>
                      <span className={"badge " + r.severity}>
                        {r.severity}
                      </span>
                    </td>
                    <td>
                      <span className={"state s" + states.indexOf(r.status)}>
                        {r.status}
                      </span>
                    </td>
                    <td>{r.owner || "Unassigned"}</td>
                    <td>
                      {new Date(r.updated).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!visible.length && (
            <p className="empty">
              {rows.length
                ? "No matches. Try changing the search or filters."
                : "Add your first finding to start tracking."}
            </p>
          )}
        </section>
      </main>
      {item && (
        <Editor {...{ item, run, error, busy }} close={() => edit(null)} />
      )}
    </>
  );
}
function App() {
  const [data, set] = useState(null),
    [busy, lock] = useState(true),
    [message, warn] = useState(""),
    [item, edit] = useState(null);
  async function run(action, logout = false) {
    lock(true);
    warn("");
    try {
      await action();
      edit(null);
      set(logout ? null : await api());
    } catch (e) {
      if (e.status === 401) {
        set(null);
        edit(null);
      }
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    api()
      .then(set)
      .catch((e) => {
        if (e.status !== 401) warn(e.message);
      })
      .finally(() => lock(false));
  }, []);
  const error = message && <p role="alert">{message}</p>;
  return data ? (
    <Dashboard {...{ data, busy, run, error, item, edit }} />
  ) : (
    <Auth {...{ run, busy, error }} />
  );
}
createRoot(document.getElementById("root")).render(<App />);
