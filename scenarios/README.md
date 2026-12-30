# Outloop scenarios

Each valid JSON file here adds one entry to the local scenario menu.

1. Copy [team-queue.json](team-queue.json) to a new filename such as `my-topic.json`.
2. Replace the title, question, shared idea and seven branches. Each branch needs `title`, `analogy`, `consequence` and `solution`. Include `ifUnchanged` and `afterSolution` together or omit both.
3. Run `npm run check:scenarios` from the project root. It checks every file and prints links to the viewer and the full diagram.

With `npm start` running, the local viewer picks up edits automatically. Each filename has its own link, so use a new name to preserve an earlier version.

See the [agent guide](../MCP.md#create-a-demo-with-one-json-file) for the full format and custom trees.
