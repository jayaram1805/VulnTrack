# VulnTrack

A personal vulnerability tracker for developers handling security reviews. Record affected assets, prioritize unresolved issues, and export a remediation list. This application tracks manually entered findings. It does not scan targets.

![Dashboard with fictional sample findings](docs/dashboard.png)

## Dashboard

The four cards and both Recharts visualizations summarize every finding in the signed-in account. Hover over a severity or status to see its share of all findings. Search, sorting and filters affect only the table and CSV export. See the [mobile view](docs/mobile.png).

## Run on Windows

Install Node.js 24 LTS with npm and MongoDB Community Server 7 or later. Start the local MongoDB service. Open PowerShell in the extracted folder containing package.json.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
npm.cmd start
```

Open http://127.0.0.1:3000 and register with a test email and a unique password of 10–128 characters. Use the sample checkbox to populate your private workspace. Stop the server with Ctrl+C.

The default database is mongodb://127.0.0.1:27017/vulntrack. For Atlas, copy .env.example to .env, replace MONGODB_URI with your connection string including the database name, and allow your client IP. Keep .env private. Tests use a separate local MongoDB by default. To override this, set TEST_MONGODB_URI in the PowerShell environment to a dedicated test server with permission to create and drop temporary databases. Tests delete only their randomly named database.

For live React edits, leave the server running and run npm.cmd run dev in another terminal. Open the Vite URL. Rebuild before serving the updated interface through Express. Restart the server after editing backend code.

## Two-minute walkthrough

1. Create a High finding with a title, asset, owner and remediation notes.
2. Search by asset and filter by severity. Select the title to edit. Move the finding to In progress and then Resolved.
3. Compare the overview totals with the filtered list. Critical active counts unresolved Critical findings. Cards summarize all records even when filters are active.
4. Export CSV to download the visible rows in their current order. Clear filters and delete the test finding.
5. Sign out and back in to verify persistence. Register another account without samples to check isolation.

## Architecture

- React and Vite in src render the dashboard, forms and CSV export. shared.js defines allowed values and field lengths for both layers.
- Express in server/app.js validates input and scopes queries to the authenticated user. The MongoDB driver stores users, sessions and findings. server/index.js starts the local server and serves the build.
- Passwords use salted scrypt. An HTTP-only SameSite cookie carries a random session token. MongoDB stores its digest with a 24-hour expiry. Sign-out removes that session.
- POST /api/register, /api/login and /api/logout manage sessions. GET and POST /api/findings list and create records. PUT and DELETE /api/findings/:id change or remove an owned record. Send JSON, including an empty object for logout and deletion.

## Verification and limitations

The Node integration test exercises registration, duplicate accounts, invalid input, login, logout, persistence, deletion and cross-account isolation against MongoDB. The walkthrough above covers the UI. A create-route failure during testing was traced to a naming conflict with Node's request stream filter method. The route now uses findingSelector and the test checks for HTTP 201.

Designed for local assessment with synthetic data. Owner is a text label. Accounts do not share findings. Filtering runs in memory and concurrent edits use the last saved version. Before public hosting, add HTTPS, rate limiting, email verification, recovery, audit logs and pagination.

## AI development experience

| Code0 activity in VS Code | Verification and outcome |
| --- | --- |
| Architecture and session review | The MongoDB test checked access between accounts. A refresh check confirmed the existing HttpOnly session worked, so credentials stayed out of localStorage. |
| Chart planning and dependency selection | The plan was revised for React 19. The local dependency listing confirmed Recharts 2.15.4 and the build passed. |
| Analytics component development | Code0 generated the chart component and partial integration. Review caught a missing React mount and incorrect tooltip denominator. The repaired dashboard displayed 2 of 12 Critical findings as 16.7%. |

OpenAI Codex assisted with the base application, completed the interrupted integration and ran additional verification. See the [Code0 activity log and reproducible checks](docs/Code0.md).
