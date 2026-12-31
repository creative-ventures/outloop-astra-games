# Outloop

Outloop explores a question through seven connected worlds, from atoms to the universe. Follow an analogy, compare two possible outcomes and see where a different choice changes the story.

[**Open Outloop**](https://creative-ventures.github.io/outloop-astra-games/) · [Full diagram](https://creative-ventures.github.io/outloop-astra-games/?scenario=defense&branch=all#3) · [Concept](CONCEPT.md) · [Specification](SPEC.md) · [For AI agents](#for-ai-agents) · [Agent guide](MCP.md) · [Example scenario](scenarios/team-queue.json)

## Quick start

**Explore in a browser.** The viewer uses HTML, CSS, JavaScript and Three.js. Open [the live demo](https://creative-ventures.github.io/outloop-astra-games/) in a browser with WebGL 2 to explore the built-in scenarios. Choose **For your agent** to copy a message into an AI chat. You can brainstorm there without installing Outloop or connecting MCP.

**Create a local demo.** Use Node.js 24. Clone the [Outloop repository](https://github.com/creative-ventures/outloop-astra-games) with the commands below, or [download the ZIP](https://github.com/creative-ventures/outloop-astra-games/archive/refs/heads/main.zip), extract it and run the two npm commands in the extracted folder.

```sh
git clone https://github.com/creative-ventures/outloop-astra-games.git
cd outloop-astra-games
npm ci
npm start
```

Open [Outloop on your computer](http://127.0.0.1:4186/). The start command builds the viewer assets and runs an Express server on port 4186. Leave it running while you create [a scenario with JSON](#add-a-scenario-with-json) or [a diagram through MCP](#work-through-mcp). Neither the viewer nor the local service requires an API key. A connected client provides the AI model.

The hosted viewer serves static files. Scenario editing, saved revisions and the MCP endpoint run on your computer. To rebuild after changing a file under `src/`, run `npm run build` and refresh the tab.

## For AI agents

Try this prompt in a coding agent, replacing the first sentence with your own question.

> Why do small changes take my team a week to ship? Compare two explanations in chat. Then download or clone <https://github.com/creative-ventures/outloop-astra-games> and follow MCP.md to build a local demo. Create a new JSON scenario with seven branches. In the city branch, show what happens when one ticket desk handles every request. Give me links to the demo and the full diagram.

To refine the same demo, try a follow-up.

> Keep the other six branches. In the city branch, split the queue into ticket sales and refunds. Show who still has to wait, then verify the updated diagram.

### Agent instructions

Read [MCP.md](MCP.md) and work in the user's language. For brainstorming, compare two analogies in chat and explain where each breaks down. You can do this without installing anything.

When the user asks for an interactive demo, follow the [local setup](#quick-start) and choose one path.

- **Edit the interface through JSON.** Copy [team-queue.json](scenarios/team-queue.json) to `scenarios/<slug>.json`. Use the [scenario format](#add-a-scenario-with-json) to change the menu entry, question, cards and connections across all seven worlds without editing application code. Run `npm run check:scenarios`, open both links for the new file and share them with the user.
- **Save a version through MCP.** Connect to `http://127.0.0.1:4186/mcp` and read `layers://guide`. Use [publish_scenario](#work-through-mcp) for a new demo or `get_branch` and `draw_branch` for one branch. Verify and return the links from the tool.

## Explore

- [See the lungs from the left oblique view](https://creative-ventures.github.io/outloop-astra-games/?view=heart&angle=-45#2). Press 1 and 2 to follow the same flow through Atoms and Cells.
- Outloop opens in Close-up at the Left oblique angle. [See the full figure from the front](https://creative-ventures.github.io/outloop-astra-games/?view=whole&angle=0#3) or use Reset view to return to this framing. Switch between Full body and Close-up in the upper right. Choose Left oblique, Front or Right oblique beside the framing buttons. Changing the angle preserves the zoom and pivot. The framing buttons preserve the angle. In City, Front gives a straight overhead view of the street grid.
- The opening scene is Body. [Open the night city](https://creative-ventures.github.io/outloop-astra-games/?view=heart#4) and press 3 to see the circulation under the streetlights. Press 6 to compare the city centre with the Sun. Click an icon, turn the dial in the lower left or scroll over it. The selected icon comes to rest in the red sector at the top. The sequence wraps from Universe to Atoms. Keys 1 through 7 select a world and arrow keys step between neighbors. Direct links use hashes #1 through #7.
- Scroll or pinch over the scene to move the perspective camera. Double-click zooms toward the pointer. Drag to pan. Shift-drag or right-drag to rotate. The orbit button switches ordinary drag between pan and rotate on touchscreens. The ruler, + and − keys change zoom. Camera pose carries across layers.
- [Open the diagram](https://creative-ventures.github.io/outloop-astra-games/?scenario=defense#3). Turn the dial to highlight an analogy. Click a branch on the right to follow its own tree of events. Hover over a card to trace its path back to the question. In [War](https://creative-ventures.github.io/outloop-astra-games/?scenario=defense&branch=planet#5), follow what happens to hospitals when the water supply fails, how children get back to school and how dispatchers can work together before a ceasefire.
- [Full diagram](https://creative-ventures.github.io/outloop-astra-games/?scenario=defense&branch=all) opens all seven trees at 100%. Scroll in either direction or drag the background to pan. Use + and − to zoom the diagram independently of the model. Fit shows the whole diagram. Click a small card in the overview to read it at full size, or press 0 to return to 100%. Back or Escape returns to the overview.
- Choose a built-in example, local JSON file or saved version from the lower-right menu. The down arrow collapses the diagram. Compact screens start with the diagram closed unless the link specifies a scenario. [How it works](https://creative-ventures.github.io/outloop-astra-games/?scenario=onboarding#3) and [For your agent](https://creative-ventures.github.io/outloop-astra-games/?agent=1#3) sit beside the language selector. Copy the message into an agent chat to explore a question or request a local demo.
- Escape closes the menu, then the diagram, then resets the camera. F toggles the interface. Reduced-motion mode shows stationary snapshots and instant switches.

## Interface

The language menu beside Outloop switches the interface and built-in scenarios between English, [Russian](https://creative-ventures.github.io/outloop-astra-games/?lang=ru&scenario=defense&branch=planet#5), Simplified Chinese and Arabic. Use `lang=en`, `lang=ru`, `lang=zh-Hans` or `lang=ar` in a link. Arabic reads from right to left.

The matte dial in `dial.js` keeps the seven icons upright as they turn. Solid red (`#ee3123`) highlights the active icon and selected controls against a graphite green background. Science Gothic and Onest load locally. The cards in `diagram.js` use the Obsidian Canvas plugin’s square pins, inset text areas and curved links. Each card is 360 px wide at 100% on desktop. Cards shrink together on narrow screens.

## How the scene works

`src/build.mjs` reads the installed Open Anatomy 3D model, simplifies its anatomical structures, and prepares Natural Earth coastlines. See [model and data credits](CREDITS.md). The atlas is a visualization aid. Fine surfaces and irregular facets are rendered in 3D by `src/filaments.js`. `src/story.js` animates the scenario signals. The paths, timing and cross-scale stories are illustrative.

`src/atlas.js` samples the extent of the body in model space. `src/streams.js` defines the shared flow paths. `src/worker.js` prepares other worlds in the background. Three.js renders the active world and blends two aligned views during transitions. A stationary camera reuses the static pass while activity continues in a live pass. On an interrupted dial turn the next blend starts from the visible composition. The shared circulation keeps moving independently.

Each route in `src/streams.js` keeps one anatomical centreline across all seven layers. The sections in `src/circulation.js` change their width and colour while the 3D coordinates of the branches stay fixed. Blood cells fade into the glow of the streets. Each fingertip has a supply and return path fitted to the depth of the hand. The pressure wave in `src/waves.js` follows the distance from the heart through each junction, even during a switch. All seven layers share the rhythm and organ palette in `src/physiology.js`.

- `src/molecules.js` builds a branching network of bonds and electron clouds. Nine large nuclei align with the centres of the solar and cosmic layers. `src/microcosm.js` links calcium signals to heart muscle, oxygen pairs to red blood cells, charge relays to neurons and glucose rings to liver lobules.
- `src/pulmonary.js` connects the supply and return vessels in each lung. Paired light trails and red blood cells share the same curves, timing and pulse. The cells tilt and flex along the bends.
- `src/city-plan.js` lays out avenues, staggered intersections, courtyards and radial streets around the arterial origin. `src/city-view.js` keeps rooftops registered with the ground plan in the overhead view and restores perspective on rotation. `src/boulevards.js` lights the streets at different intensities by road class. `src/night-city.js` groups tall buildings and courtyard blocks over the coloured organs. In the surrounding suburbs, `src/outskirts.js` places short rows of pitched-roof houses along the edges of open fields. Orchards, hedges and wheel tracks become visible at street scale. The nearest arterial branch sets the timing of the local street lights. `src/falloff.js` spreads both elevation and illumination past the outline of the body. The fictional street map continues into shadow along the same gradients as the coasts and star streams.
- `src/planet.js` and `src/regions.js` use Natural Earth contours with separate projections. Eleven stylized mountain ranges rise above the dimly lit land. The elevation and night lights are illustrative.
- `src/solar.js` places the Sun at the heart. `src/ephemeris.js` draws eight inclined orbits about that point. Each planet moves along a short arc within the corresponding organ and takes its colour from that organ. The arrangement, periods and distances are artistic analogies.
- `src/walls.js` forms sheets and filaments around voids in the cosmic web. `src/island-worlds.js` places groups of galaxies at the same nine sites. Zoom in to see the different arm patterns and inclinations.

## Local agent

Paste the message from [For your agent](https://creative-ventures.github.io/outloop-astra-games/?agent=1) into a chat and add your question. Start by comparing two analogies. When you want an interactive diagram, ask the agent to build a demo locally using the [agent guide](MCP.md).

> Why does my team wait for approval on every small change? Explore two analogies first. Then build a local diagram with all seven branches and send me both links.

### Add a scenario with JSON

1. Copy [scenarios/team-queue.json](scenarios/team-queue.json) to a new file such as `scenarios/my-topic.json`. Use 1–60 ASCII letters, digits, hyphens or underscores in the filename before `.json`. Files must be UTF-8 and at most 2 MiB.
2. Write a short `title`, the original `question` and the shared mechanism in `idea`. Under `layers`, fill in `atoms`, `cells`, `body`, `city`, `planet`, `galaxy` and `universe`. Each needs a `title`, `analogy`, `consequence` and `solution`. Add both `ifUnchanged` and `afterSolution` for two outcomes. A custom layer can use `title` and `nodes` instead. Optional top-level fields are `focus` (defaults to `connection`) and `loop` (defaults to `idea`).
3. Run `npm run check:scenarios` to validate and print links. With `npm start` running, the menu and open diagram update automatically. The filename supplies the ID. See the [sample](http://127.0.0.1:4186/?scenario=file-team-queue#3) and [full diagram](http://127.0.0.1:4186/?scenario=file-team-queue&branch=all#3). Editing the file updates the same link. To keep a previous version, give the next file a different name.

The local server skips invalid files and reports errors through the checker and `/api/state`. The built-in examples and JSON scenarios work without an MCP client or model. The same scenarios are also available through MCP.

### Work through MCP

Use `http://127.0.0.1:4186/mcp` with a Streamable HTTP client. Ask for `brainstorm` to discuss an idea in chat. For an interactive demo use `simulate_layers` and `publish_scenario`, then share the returned `url` and `diagramUrl`. The optional `language` field selects the language for the viewer links.

To edit a single branch, call `get_branch` with `{"scenarioId":"defense","layer":"planet","language":"en"}`. Update the returned title and nodes and send the entire object to `draw_branch`. It returns an ID and a local link. Use this new ID for the next edit to keep prior changes. Each save preserves the original and the six other branches.

Each branch is a tree of 1–40 nodes. Each node has a unique string `id` (64 characters), a `label` (80) and `text` (400). Exactly one node has no `parent`. Other nodes refer to their parent by ID. Array order controls sibling order. Optional `kind` values are `analogy`, `cause`, `effect`, `solution` and `outcome`. The app adds the common question, lays out the tree and draws the connections. The optional `language` selects built-in text in `en`, `ru`, `zh-Hans` or `ar`. Custom text stays in the language supplied by the agent.

To create a new scenario, give the connected client a request like this one.

> Read get_scenario with id defense. Follow its structure for “How does trust return?” Write an analogy for each world and a solution inside that world. Call publish_scenario with question, title, idea, focus, steps, details and loop. Omit id and requestId.

Use the same keys in `steps` and `details` for all seven worlds (`atoms`, `cells`, `body`, `city`, `planet`, `galaxy`, `universe`). Each step is a short branch title. Each detail array contains five strings in this order.

1. An analogous situation in that world.
2. An immediate consequence.
3. A solution within the same world.
4. What follows from the consequence if the problem persists.
5. What follows from the solution.

For a custom structure, include `graphs` in `publish_scenario`. Each layer key can contain an object with a `nodes` array. The app builds the preview from the supplied tree and uses `details` for the other layers. The server still accepts older replies with three strings per array or no `details`. Use `idea` for the shared pattern and `loop` for a closing observation. The `simulate_layers` prompt includes a complete example.

| MCP feature | Use |
|---|---|
| `list_scenarios` | Read summaries of the examples and saved replies |
| `get_scenario` | Read a question and its seven analogies by ID |
| `get_branch` | Read a localized, editable tree by scenario and layer |
| `draw_branch` | Save a branch as a new version and return its URL |
| `list_requests` | Read pending questions submitted to the local /api/ask endpoint |
| `publish_scenario` | Show the question and seven branches in the local diagram. Supply a question or pending requestId |
| `simulate_layers` | Get a prompt with the seven-scale format and an example |
| `brainstorm` | Explore a question in chat without saving or publishing |
| `layers://guide` | Read the onboarding guide, including the JSON format |
| `layers://examples` | Read all six built-in scenarios |

### Stdio

Keep the local server running and let the client start Node.js with the absolute path to `mcp.mjs`. Replace the sample path below with the path to your checkout.

```json
{
  "mcpServers": {
    "layers": {
      "command": "node",
      "args": ["/absolute/path/to/outloop/mcp.mjs"]
    }
  }
}
```

With a sampling-capable host, the optional second argument `--sample` sends pending requests to the host model for completion. Model selection and approvals belong to that host. Incomplete replies leave the request pending. The app has no bundled model.

The server keeps local questions and replies in `.layers/history.json`. The open tab displays the latest new publication. Earlier results remain available in the scenario menu and through MCP. Built-in examples live in `locales/details-*.js`. `branches.js` assembles the localized tree from the examples and the extra paths in `narrative.js` for both the browser and MCP.

## GitHub Pages

A push to `main` builds and tests the project, then deploys the viewer to [GitHub Pages](https://creative-ventures.github.io/outloop-astra-games/). To preview the static build, run `npm run build:pages` and serve `_site/` over HTTP. The build includes the 3D assets, locales and valid JSON scenarios from the checkout. The MCP service and local history stay on your machine.

The GitHub button opens the repository in a new tab. On the public site it fetches the star count from GitHub and keeps the last successful count in the browser. The local viewer skips this request.

New JSON scenarios are ignored by Git by default. To share one on the public site, review its contents and explicitly add that file with `git add -f scenarios/my-topic.json` before committing and pushing. A local static build includes even untracked scenarios, so check the files before sharing a local copy of `_site/`.

## Verify

Run these commands from the project root. The browser check uses an installed copy of Google Chrome.

```sh
npm run build
npm test
npm run check:scenarios
npm run check:scene
```

The tests cover the 3D geometry, pulse timing, scenario validation, MCP tools, HTTP transport and stdio sampling. The Playwright check exercises the seven layers, camera controls, diagram navigation, language switching, copyable agent message, live JSON edits and compact layouts. It uses an isolated server and reports browser frame intervals for that run. See the [visual review guide](CHECKER.md) for a manual walkthrough.

## License

The [MIT License](LICENSE) covers Outloop’s original code and documentation. You can use, modify and distribute them for free, including in commercial products. Keep the copyright and license notices in all copies or substantial portions of the software.

The anatomical models, map data, fonts and third-party libraries have their own [terms and credits](CREDITS.md).
