# Outloop technical specification

## The map

Outloop runs on one page using Three.js and WebGL 2. It opens in Body with the figure visible from head to toe. The build simplifies the surfaces of the male [Open Anatomy 3D model](CREDITS.md) and stores them in a shared coordinate system. The camera and figure stay in place as the viewer changes layers.

All seven worlds share a palette. Thin silver edges and translucent faces trace the anatomy. The heart glows red, the brain and liver gold, and the lungs a cooler hue. Separate surfaces define the stomach, intestines, kidneys, spleen, pancreas and bladder. The body has no labels or clickable markers.

| Scale | Visual elements | Layer key |
|---|---|---|
| Atoms | Nine main nuclei, electron clouds and branching chains of bonds | `atoms` |
| Cells | Neurons, heart muscle fibers, red blood cells and liver lobules | `cells` |
| Body | Skeleton, organs, arteries and veins | `body` |
| City | High-rise districts over the organs, main roads, suburban homes and fields | `city` |
| Planet | North America, China, Europe and other regions, mountain ranges, lights and routes | `planet` |
| Galaxy | The Sun at the heart, axes with tick marks, eight inclined orbits, planets and moons | `galaxy` |
| Universe | Groups of galaxies, filaments and translucent walls surrounding dark voids | `universe` |

### Shared paths and motion

The anatomical atlas defines the shape and location of each organ. In `src/streams.js`, control points along major vessels define the paths for all seven layers. Each bend and fork keeps its coordinates. The vessel width and glow vary in `src/circulation.js`. Road shadows and waves of light follow the same curves. Red blood cells fade out in the transition from Body to City. Five branches in each hand reach the fingertips and return to the palm. The depth of each path follows the hand surface in the atlas.

`src/physiology.js` defines the heartbeat and organ colors. In `src/filaments.js`, a gradient runs from orange through lime and turquoise to deep blue, anchored to the model’s coordinates. A wave travels along the network with a delay proportional to the path length from the heart. At each fork, the outgoing branches inherit the phase of the incoming wave. The wave continues from its current position during a switch.

The same palette colors molecules, cells, buildings, coastlines and star clusters at the corresponding organ locations. The network, colors and rhythms express a visual analogy. The portrayal of physiology, transportation and gravity is simplified.

### Light and shadow

Light fades gradually with distance from the body in every layer. The falloff in `src/falloff.js` follows the brightness pattern of City and smooths the density and depth of the anatomical model at several scales.

The pattern continues behind the head and shoulders and along the arms and legs. Molecular chains, cell membranes, vessel branches, city blocks, map grids and contour lines, streams of stardust and filaments of galaxy clusters fade into shadow. In Body, decorative extensions beyond the silhouette pick up the pulse at each fork. The organs, anatomical vessels and red blood cells stay inside the body. Map relief outside the continents is stylized.

### Features of each world

**Atoms and Cells.** A smooth wave of light travels through the vessels. In the lungs, paired strands representing oxygen follow the same capillary bends as red blood cells. Both their locations and the phase of their motion carry over between layers. The cells tilt around bends and change shape slightly as the pulse passes. Light also travels along bonds between nuclei.

**City.** The main roads follow the vessels. Streets radiate from the heart. Avenues connect residential blocks around courtyards, with short side streets crossing the avenues. Front gives an overhead view with the roofs aligned to building footprints. Rotating the camera reveals facades and the stepped profiles of tall buildings.

In the colored regions corresponding to organs, dense blocks rise toward the center. Small groups of houses with pitched roofs line the roads farther out. Fields separate these clusters. Zooming in reveals gardens, hedges and furrows running the length of the plots. Light from the nearest artery travels through the blocks and up to the rooftops. Small details dim as the camera pulls back. The link `?view=heart#4` opens the city center. Switch to Galaxy or Universe to find the Sun or the center of a galaxy cluster in the same spot.

**Planet.** Eleven mountain ranges rise above the continents. Their locations are approximate and the heights and profiles are stylized. Side lighting distinguishes ridges from slopes.

**Galaxy and Universe.** Streams of stars define Galaxy at a distance. Zooming in reveals the sunlit sides of planets, the thin rings of Saturn and arcs in the solar corona. Each planet moves along a short orbital arc and retains its organ’s color and approximate location. The same sites hold clusters of spiral and elliptical galaxies in Universe and nuclei surrounded by electron clouds in Atoms.

## Camera and layer controls

The camera opens in **Close-up** at the **Left oblique** angle. **Full body** frames the entire figure. **Close-up** shows the head and chest. Both preserve the current viewing angle. **Left oblique**, **Front** and **Right oblique** rotate the camera around the selected point while preserving zoom. The oblique angles are 45° to either side of Front. Links can set the framing with `view=whole`, `view=detail` or `view=heart` and the angle with `angle=-45`, `angle=0` or `angle=45`.

Scroll over the map, pinch or double-click to zoom around a point. Zoom ranges from 55% to 800%. The ruler has **+** on the left and **−** on the right. Drag to pan along the camera’s horizontal and vertical axes. Shift-drag, right-drag or use rotation mode to change the angle. Successive presses of Escape close an expanded diagram, collapse the scenario and reset the camera to **Full body** and **Front**.

The matte dial in the lower left controls the layers. Its seven icons stay upright as the dial rotates. The selected icon stops in the red sector at the top. The dial can turn through multiple revolutions in either direction. Click an icon, turn the dial, scroll over it, use the arrow keys or press 1–7.

A layer transition lasts 720 ms. A rapid turn starts the next transition from the current visible composition. The shared network keeps moving. With reduced motion enabled, the viewer shows still scenes and switches instantly.

## Rendering

A background worker prepares geometry for neighboring worlds. With a stationary camera, the engine caches the static part of the scene and updates the flow, heartbeat, breathing and star motion. Rendering pauses when the tab is hidden. If frames slow down during camera motion, the engine temporarily lowers the resolution and restores it when the camera stops.

## Analogy diagrams

The interface and six built-in examples support English, Russian, Simplified Chinese and Arabic. The selector beside the logo remembers the choice. The `lang` query parameter accepts `en`, `ru`, `zh-Hans` and `ar`. Arabic diagrams read from right to left. Active controls use red `#ee3123` against a dark green background. Science Gothic and Onest load locally.

In the overview to the right of the figure, the question connects to seven analogies. The dial and keyboard controls highlight the branch for the selected layer. At 100% on desktop, all nodes are 360 pixels wide. On a phone, all nodes shrink to the same width. Text determines their height. Curved lines connect square ports in the style of Obsidian Canvas.

Selecting a branch opens it at 100%. The question leads to the analogy. Each consequence or solution can have further branches. Hovering over a card highlights its path back to the question. The red **Full diagram** button shows the shared question and all seven trees. The figure remains visible at its current angle through the frosted background.

Scroll along either axis or drag the background to pan. **+**, **−** and **Fit** change the diagram zoom independently of the camera. In **Fit**, the layer labels provide shortcuts to the analogies. On wide screens, hovering shows a full-size card. **Back** and Escape return to the overview.

On narrow screens the overview starts collapsed unless the link specifies a scenario. The lower-right menu lists the built-in examples, JSON scenarios and saved versions available to the viewer. The down chevron and Escape collapse the overview. **For your agent** and **How it works** sit beside the language selector. On compact screens the buttons read **AI** and **?**.

Use `?lang=en&scenario=defense&branch=planet#5` to open **War** at the scale of humanity. Set `branch=all` for all seven branches. Both `agent=1` and `mcp=1` open a single copyable message that tells an agent how to discuss an idea in chat and build a local demo on request. Older links using `chat` as the scenario parameter still work.

`src/story.js` gives each scenario its rhythm. Opposing streams turn back in Autoimmunity. Lights queue at an obstacle in Blockage. Exchange resumes between two sides in Trust. The phase of the motion survives a layer switch.

## Local scenarios and MCP

Use the agent’s chat to ask a new question. A scenario created by an agent uses the same diagram as the built-in examples. The viewer has no free-text question field.

With the local server running, each `scenarios/<slug>.json` file automatically appears in the menu as `file-<slug>`. The server detects additions, edits and deletions. The viewer polls for changes, refreshes the menu and updates an open diagram when its file changes. Run `npm run check:scenarios` to validate the files and print local links. Editing a branch through MCP saves a separate version in local history and leaves the original JSON intact.

The built-in examples live in `locales/details-*.js`. The `scenarios.js` module assembles the English examples. For both the viewer and MCP, `branches.js` builds trees with extra nodes from `narrative.js`. The [MCP tools](MCP.md) let an agent read a branch, revise it and save a new version.

`server.mjs` serves the viewer, the local request queue and the Streamable HTTP endpoint. `agent.mjs` defines the tools, resources, prompts and validation rules. `mcp.mjs` provides stdio access and supports optional sampling by the client. The [README](README.md) includes setup commands and an example client configuration.

## Acceptance checks

1. Zoom and pan without changing layers. Switch layers and compare the position of the same feature.
2. Move from Universe to Atoms and back with the dial. Test clicking, turning, scrolling and keyboard control. Check that the selected icon stops in the upper red sector, the camera keeps its angle, and resetting shows the whole figure down to the feet.
3. Compare the routes in Planet, City and Body. Check the fade beyond the figure and look for stray markers or planes.
4. Open **How it works** and all six built-in examples. Check the center of the map, the seven connections and the current branch highlight. Open a branch, compare both outcomes and return with **Back**. Test **Full diagram**, zoom and camera position. Open **For your agent** and check that **Copy** copies exactly the message shown. Repeat on a narrow screen.
5. Use a test client to check the local MCP tools and verify that incomplete and duplicate replies are rejected. Add, edit and remove a test JSON file while the viewer is open. Check that the listing and the open diagram track the changes.
6. Zoom in on a hand and rotate the figure. Check both paths in each finger. Switch layers with 1–7 during a pulse. Verify the continuity of the wave and the alignment of the colored regions around the brain, lungs, heart and abdomen.

See [CHECKER.md](CHECKER.md) for the independent review procedure.
