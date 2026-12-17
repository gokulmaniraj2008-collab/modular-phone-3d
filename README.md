# Modular Phone Lab

A browser-based 3D engineering workspace for exploring a modular-smartphone concept. The Raspberry Pi Zero 2 W board outline follows its manufacturer mechanical reference; most additional modules are intentionally labelled generic and unverified.

## Run locally

Serve the repository root over HTTP (ES modules are not supported by every browser when opening a file directly):

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Three.js is loaded from jsDelivr, so an internet connection is needed to load the 3D scene.

## Build and tests

```sh
npm run build
npm test
```

The static build is written to `dist/`. The project has no npm runtime dependencies; Three.js is loaded from the import map in `index.html`.

## Workspace features

- Orbit, zoom, and pan around the exploded 3D component layout.
- Select components in the scene or component list, inspect their model notes, and move them on the horizontal plane.
- Hide or restore individual modules, save arrangements to browser local storage, and reset the original layout.
- Toggle conceptual cable paths and inspect the electrical reference panel.
- Rounded package and PCB edges, metallic connector details, a flat camera flex, optical lens rings, and a generated display mock-up.
- Responsive controls for desktop and touch devices.

## Engineering accuracy and safety

Only the Pi Zero 2 W board outline is identified as a verified mechanical reference. The other component geometry and generated screen graphics are illustrative; rounded edges and added surface detail do not make a model product-exact or dimensionally/electrically verified. Visible routes are conceptual only and must not be used as wiring instructions.

The reference panel links to Raspberry Pi manufacturer material and highlights the board's 5 V micro-USB PWR IN, 3.3 V GPIO logic, camera/flex compatibility caveat, and the fact that USB-C is not a direct replacement for the power connector. Select and verify each battery, protection/charger, boost converter, switch, display, camera, audio, haptic, and LTE module before connecting hardware. In particular, verify charging chemistry and limits, current under peak load, regulated output, connector orientation, interface voltage, RF bands, and antenna requirements. No battery-to-Pi wiring or pin-to-pin module connection is certified by this concept.

## Deployment

- **Vercel:** `vercel.json` builds the static site to `dist/`.
- **GitHub Pages:** publish the repository root from the `main` branch; use the repository's Pages settings to select `/(root)`.

The website is an interactive concept viewer, not a manufacturing-ready CAD design or an electrically validated smartphone.
