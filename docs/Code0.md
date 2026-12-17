# Code0 development worksheet

These prompts are proposed activities. Record only work you actually do. Open just this project in VS Code, use synthetic data and avoid sharing secrets or unrelated repositories. In CodeZero, select the project and a chat provider.

1. Ask “Trace POST /api/findings from the React form to MongoDB. Which fields can the client control?” Compare its explanation with server/app.js and the browser Network panel.
2. Ask “Suggest a test for a 101-character title in tests/api.test.js.” Review the patch and verify that 100 succeeds and 101 fails with HTTP 400. Clean up any added records.
3. Ask “Check whether one user can update another user's finding. Explain the MongoDB selector.” Run npm.cmd test and inspect the two 404 assertions.
4. Ask “Suggest a clear-filters button for the dashboard. Keep sorting unchanged.” Inspect the diff, build again and verify that resetting a search and both filters restores all records.
5. Ask “Review CSV escaping for commas, quotes and newlines. Suggest a regression test.” Inspect an export in a text editor using synthetic notes.

For each completed activity record the prompt, summary of the suggestion, what you accepted or rejected, your independent check and actual outcome. Add 3–5 entries to README.md. Commit only reviewed files. Before publishing, inspect git status and git diff --cached for secrets.
