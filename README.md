# VulnTrack

**[Open the live demo](https://vulntrack-jayaram1805.onrender.com/)** · [Mobile screenshot](docs/mobile.png) · [Code0 activity log](docs/Code0.md)

VulnTrack helps developers prioritize and track security findings from discovery through resolution. It tracks manually entered findings and does not scan systems.

### Try the demo

Create a test account with a fictional email address and a unique password of 10–128 characters. Leave **Include 12 sample findings** checked. The free Render service may need a moment to wake up. Use fictional data only.

![VulnTrack dashboard showing 12 findings with severity and remediation charts](docs/dashboard.png)

## Features

- Create, edit and delete findings with an affected asset, severity, status, owner and remediation notes.
- Track active Critical findings and the percentage resolved. Hover over a chart for counts and percentages.
- Search by title, asset or owner. Filter by severity and status, then export the visible rows in their current order as CSV.
- Keep findings separate by account. The overview and charts always summarize the entire signed-in workspace.

## Technology stack

| Layer | Tools | Purpose |
| --- | --- | --- |
| Interface | React 19, Vite, Lucide React | Forms, table, icons and production build |
| Charts | Recharts 2.15.4 | Severity distribution and remediation progress |
| API | Node.js 24, Express 5 | Request validation, sessions and finding operations |
| Storage | MongoDB, MongoDB Node.js driver | Users, sessions and findings |
| Hosting | Render, MongoDB Atlas | Public HTTPS demo and cloud storage |
| Testing | Node.js test runner, strict assertions, temporary MongoDB database | Analytics and API checks |

## Cloud deployment architecture

The browser sends HTTPS requests to one Render web service. Express serves the React build and handles same-origin `/api` requests. The Node.js driver connects to MongoDB Atlas from the server. The database connection string stays in the Render environment.

The hosted service uses a Render-specific startup command for the platform port, security headers, request limits and a database health check at `/healthz`. These settings are separate from the local startup script. Deployment is manual. The public demo and a default local install use separate databases.

### Application structure

- React and Vite in src render the dashboard, forms and CSV export. shared.js defines allowed values and field lengths for both layers.
- Express in server/app.js validates input and scopes queries to the authenticated user. The MongoDB driver stores users, sessions and findings. server/index.js starts the local server and serves the build.
- Passwords use salted scrypt. An HTTP-only SameSite cookie carries a random session token. MongoDB stores its digest with a 24-hour expiry. Sign-out removes that session.
- POST /api/register, /api/login and /api/logout manage sessions. GET and POST /api/findings list and create records. PUT and DELETE /api/findings/:id change or remove an owned record. Send JSON, including an empty object for logout and deletion.

## Run locally on Windows (optional)

Install Node.js 24 LTS with npm and MongoDB Community Server 7 or later. Start the local MongoDB service. Open PowerShell in the extracted folder containing package.json.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
npm.cmd start
```

Keep the terminal open. On the same computer, open `http://127.0.0.1:3000` and register with a test email and a unique password of 10–128 characters. Use the sample checkbox to populate your private workspace. Stop the server with Ctrl+C.

The default database is mongodb://127.0.0.1:27017/vulntrack. For Atlas, copy .env.example to .env, replace MONGODB_URI with your connection string including the database name, and allow your client IP. Keep .env private. Tests use a separate local MongoDB by default. To override this, set TEST_MONGODB_URI in the PowerShell environment to a dedicated test server with permission to create and drop temporary databases. Tests delete only their randomly named database.

For live React edits, leave the server running and run npm.cmd run dev in another terminal. Open the Vite URL. Rebuild before serving the updated interface through Express. Restart the server after editing backend code.

## Test results

On 17 December 2026, the production build succeeded and **4 of 4 automated tests passed** for revision `7e5bc7c`. The three [analytics tests](tests/analytics.test.js) cover sample totals and rounding, empty workspaces and resolved Critical findings. The [API integration test](tests/api.test.js) covers registration, duplicate emails, login, validation, account isolation, updates, deletion and logout.

### Live demo walkthrough

These eight checks passed in a signed-out browser session using a fictional account on the hosted site. They are separate from `npm test`.

| Check | Observed result |
| --- | --- |
| Register with samples | The dashboard loaded 12 findings, including 4 resolved. |
| Create a finding | An Open, Medium finding brought the total to 13. |
| Edit severity and status | The saved row showed Critical and Resolved. |
| Watch the charts | Completion changed from 33.33% to 30.77% on creation and 38.46% on resolution without a page reload. |
| Search and filter | Searching by title with Critical and Open returned no matches. Switching to Resolved returned just the edited row. |
| Export CSV | The browser started a download with the one-row filter applied. |
| Delete the test finding | The dashboard returned to 12 findings and 33.33% resolved. |
| Sign out and back in | The 12 original records remained and the deleted finding stayed absent. |

An earlier API creation error came from a naming collision with Node's request stream filter method. The route now uses `findingSelector`, and the API test checks for HTTP 201.

## Code0 development experience

| Code0 activity in VS Code | Verification and outcome |
| --- | --- |
| Architecture and session review | The MongoDB test checked access between accounts. A refresh check confirmed the existing HttpOnly session worked, so credentials stayed out of localStorage. |
| Chart planning and dependency selection | The plan was revised for React 19. The local dependency listing confirmed Recharts 2.15.4 and the build passed. |
| Analytics component development | Code0 generated the chart component and partial integration. Review caught a missing React mount and incorrect tooltip denominator. The repaired dashboard displayed 2 of 12 Critical findings as 16.7%. |

OpenAI Codex assisted with the base application, completed the interrupted integration and ran additional verification. See the [Code0 activity log and reproducible checks](docs/Code0.md).

## Known limitations

- Owner is a text label. Assigning a name does not grant another account access.
- Filtering runs in browser memory. There is no server-side pagination, and concurrent edits use the last saved version.
- Demo accounts have no email verification, password recovery or self-service deletion. Use synthetic data and a password you do not use elsewhere.
- Hosted rate limits are per process and reset on restart. The demo lacks an audit trail for real security incidents.
- Recharts 2 is deprecated. A future upgrade should retest tooltips, chart labels and mobile layout.
