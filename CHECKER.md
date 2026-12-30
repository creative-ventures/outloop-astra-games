# Independent review of Outloop

Start the [local app](README.md#quick-start) and open the [viewer](http://127.0.0.1:4186/?view=shared#home). Compare the [close-up](http://127.0.0.1:4186/?view=detail#3) with the anatomical reference. Record your own observations before reading the developer’s report or looking for causes in the code.

Open the [lungs in Left oblique](http://127.0.0.1:4186/?view=heart&angle=-45#2). Press 2 and 1 to compare Cells and Atoms. Look for repeating stripes on vessels. Check that red blood cells travel inside the capillaries and that the paired strands of light continue from the same point when you switch layers. Repeat in Front and Right oblique.

## 1. Follow a route across layers

- Turn the dial through all seven worlds in both directions. Each icon should stay upright, and the selected one should stop in the red sector at the top. Check that the dial has a matte finish and that the red sector stands out against the dark green background.
- Note any layer you can recognize only by its name. Compare colors, proportions and the positions of the heart, roads and star clusters.
- Rotate the figure to a three-quarter view. Track the fork below the collarbone from Body through City and Planet to Universe and back. Check that it stays put when you quickly reverse the dial. The pulse should continue as the red blood cells fade into the glow of the streets.
- Compare each world with City at the same angle. The pattern should extend beyond the head, shoulders and arms and fade into shadow. Zoom out and look for a second outline around the figure.

## 2. Inspect the camera and geometry

- Zoom in on the chest at 2× and 4×. In City, select Front. The roofs should appear directly overhead and leave neighboring streets visible. Compare Left oblique and Right oblique for symmetry around Front, consistent zoom and visible windows.
- Switch between Full body and Close-up at an oblique angle, then return to Front. Compare high-rise blocks around the heart with fields and low houses on the forearm. Check that the outskirts fade gradually and that the slopes on the continents catch the light.
- Pick an organ and compare its location and color with the corresponding atomic nucleus, planet and galaxy cluster. Check that all eight orbits pass through their planets as the viewing angle changes.
- Rotate the model into profile, pan 160 pixels and reset the view. Look for objects extending too far beyond the figure and icons that disappear against bright areas.

## 3. Check motion and timing

Compare successive frames of blood flow, street lights, stars and planets. Measure the first transition, a second trip around the dial and zooming separately. Report the device, browser, graphics renderer, viewport dimensions, device pixel ratio, median frame interval, 95th percentile and longest interval. Identify any emulation. Measurements from `requestAnimationFrame` reflect the time between browser callbacks.

## 4. Review the scenarios

Open all six built-in examples on desktop and phone. Turn the dial and check the highlighted branch, consistent node widths and line endpoints at the square ports. At 100% on desktop each node should be 360 pixels wide.

In a local checkout, copy a valid scenario to a new filename in `scenarios/`. Run `npm run check:scenarios` and open its diagram. Edit one outcome, save the file and verify that the open diagram updates. Delete only the test copy and confirm that its menu entry disappears. These checks should work without restarting the server or reloading the tab.

## 5. Compare branches and outcomes

Open **War** in [Autoimmunity](http://127.0.0.1:4186/?lang=en&scenario=defense#5). Compare what happens to hospitals if fighting continues and after a ceasefire. Find the branches about school and direct communication. Hover over a card and trace the highlighted path back to the question.

Compare the tree with **The family budget** in **Economic crisis**. Check that each solution makes sense in the world of its analogy. Select **Back**, then **Full diagram**. Verify an initial zoom of 100%, scrolling along both axes, panning by dragging the background, and the **+**, **−** and **Fit** controls. Below 80%, select a card and check that zoom returns to 100%. Press Escape and verify that the camera position is unchanged.

## 6. Check languages and help

Switch between English, Russian, Simplified Chinese and Arabic. Check the right-to-left flow of the Arabic diagram and the legibility of its labels. Test the collapse button with the down chevron and the Escape key. Confirm that **How it works** explains how to compare two outcomes. In **For your agent**, check that **Copy** copies the entire displayed message in the current language.

## 7. Report and retest

Compare your observations with the results of `npm test` and `npm run check:scene`. For each issue, record its priority, reproduction steps and observed effect. Repeat the same steps after a fix.
