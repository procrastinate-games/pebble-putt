# Pebble Putt

A six-hole garden mini-golf game built for [Procrastinate Games](https://procrastinate.games/). Finish under 16 strokes to beat par.

## Playing

Open the standalone HTML in a WebGL 2 browser or serve the complete dist directory. The game starts on the first tee. Aim by dragging anywhere toward your target, then release to putt. Longer drags hit harder. A dotted guide shows the path and an open circle marks where the pebble will stop if you miss. Drag back to your starting point to cancel.

Left and Right turn. Up and Down adjust power. Hold Shift for fine adjustments. Space or Enter puts the pebble in motion after aiming. Escape cancels. Tap the curved arrow or press R to retry the current hole without losing earlier scores. The globe switches between English and Russian.

If the sixth shot misses, that hole scores seven. After six holes the card shows the total and local record. Replay with one click or R. Preferences and the lowest round total use browser storage when available. Moving the standalone file or switching browsers may change which storage is available.

## Building and checking

Use Node 24 and npm. Run these commands from the project directory.

```sh
npm ci
npm test
npm run build
npm run qa
```

The build produces a relative static site at dist/index.html and the single-file dist/pebble-putt.html with inline fonts, JS, CSS and license notices. For development, run npm run dev. The browser check uses a local Chromium executable at /usr/bin/chromium or the path set in CHROMIUM. It starts a temporary Vite preview and saves QA frames in qa/.

The static game has no remote dependencies. Geometry, garden surfaces, particles and short sound effects are generated in code. The Nunito typeface is licensed under the SIL OFL and Three.js under MIT. No music, analytics, external accounts or publishing steps are required.

Pebble Putt adapts the Game Creator Three.js starter and EventBus by OpusGameLabs. [The template notice](licenses/Game-Creator.txt) records the exact upstream revision and its differing MIT and ISC declarations. The build includes this notice alongside the Three.js and Nunito licenses in both dist/NOTICES.txt and the standalone HTML.

[Play Pebble Putt](https://pebble-putt.procrastinate.games/)
