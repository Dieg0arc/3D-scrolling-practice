# 3D Scroll Product Showcase

A scroll-driven 3D product animation built with vanilla JavaScript, Three.js, and GSAP ScrollTrigger. Inspired by high-end product landing pages (Apple, Awwwards-level UX), it renders a real `.glb` model that rotates in sync with scroll, with layered text animations, a circular reveal mask, and responsive feature tooltips.

---

## Demo

> Open `index.html` in a browser (requires a local server due to `.glb` loading — see [Running Locally](#running-locally)).

**Scroll flow:**

1. **Marquee entrance** — "SCROLL TO EXPLORE" characters animate up one by one
2. **Marquee exit** — header slides off-screen to the left
3. **Circular reveal** — a dark background expands from the center via `clip-path`
4. **3D rotation** — the bottle model completes a full 360° spin tied to scroll progress
5. **"Built For Performance"** — headline slides in from the right, then exits
6. **Feature tooltips** — icons, dividers, titles, and descriptions stagger into view
7. **Mobile layout** — model shifts right, tooltips align vertically top-to-bottom

---

## Tech Stack

| Layer | Technology |
|---|---|
| 3D Rendering | [Three.js](https://threejs.org/) v0.160.0 (ESM via importmap) |
| Animation | [GSAP](https://gsap.com/) 3.12.5 + ScrollTrigger |
| 3D Model | `shaker.glb` — a 32oz insulated bottle (GLTF binary format) |
| Font | [PP Neue Montreal](https://fonts.cdnfonts.com/) via CDN |
| Build | Zero build step — plain HTML/CSS/JS |

---

## Project Structure

```
.
├── index.html       # Entry point — importmap, CDN scripts, DOM structure
├── style.css        # Layout, animations structure, responsive breakpoints
├── script.js        # Three.js scene + GSAP scroll timeline
└── shaker.glb       # 3D model (~20 MB GLTF binary)
```

---

## Features

### Three.js Scene
- `PerspectiveCamera` with FOV 60, auto-resizing aspect ratio
- `WebGLRenderer` with antialiasing, alpha (transparent background), SRGB color space
- **Lighting rig:**
  - `AmbientLight` (0.8 intensity) — base fill
  - `DirectionalLight` (3.0) — main key light from top-right
  - `DirectionalLight` (1.2) — fill light from left
  - `DirectionalLight` blue-tinted (3.0) — rim light from behind for edge glow
- GLTF model auto-centered with `Box3` bounding box computation
- Fallback grey cylinder if `shaker.glb` is missing

### GSAP Scroll Timeline
- Section pinned for `500vh` of scroll space via `ScrollTrigger`
- `scrub: 1.5` for smooth, laggy scroll feel
- Scroll-driven rotation via `rotProxy` object (avoids direct model mutation in timeline)
- Mobile position offset via `posProxy` so the bottle shifts right when tooltips appear

### Text Splitting
Custom `splitIntoChars()` and `splitIntoLines()` functions create a `.char > span` / `.line > span` DOM structure matching the CSS `overflow: hidden` clip pattern. Characters and lines animate up from `yPercent: 100` to `yPercent: 0`, producing the classic reveal effect without a text-splitting library.

### Responsive Design
- `gsap.matchMedia()` manages two breakpoints: `≥1001px` (desktop) and `≤1000px` (mobile)
- Each breakpoint rebuilds the scroll timeline and cleans up previous `ScrollTrigger` instances
- Mobile: vertical tooltip layout, left-aligned, full-width dividers
- Desktop: side-by-side tooltips with a `15rem` gap

---

## Running Locally

Because the browser blocks loading `.glb` files from `file://` URLs, you need a local HTTP server:

```bash
# Node.js (npx)
npx serve .

# Python 3
python3 -m http.server 8080

# VS Code
# Install "Live Server" extension → right-click index.html → "Open with Live Server"
```

Then open [http://localhost:8080](http://localhost:8080) (or the port shown).

---

## Replacing the 3D Model

Drop any `.glb` file into the project folder, rename it `shaker.glb`, and reload. The scene auto-centers the model using `Box3` and scales the camera distance proportionally to `modelSize`. No hardcoded positions.

To use a different filename, update this line in `script.js`:

```js
loader.load('shaker.glb', ...)
```

---

## Customization

| What | Where |
|---|---|
| Scroll duration (how much scroll = animation) | `end: '+=500%'` in `buildScrollTimeline` |
| Rotation amount | `Math.PI * 2` (one full turn) in `tl.to(rotProxy, ...)` |
| Background color (dark reveal) | `.circular-mask { background: #0d1117 }` in `style.css` |
| Page background | `section { background-color: #e0dfdf }` in `style.css` |
| Light intensity / color | `dirLight`, `fillLight`, `rimLight` in `script.js` |
| Tooltip copy | `.tooltip` content in `index.html` |
| Font | `@import` URL in `style.css` |

---

## Browser Support

Requires a browser with support for:
- [ES Modules + Import Maps](https://caniuse.com/import-maps) (Chrome 89+, Firefox 108+, Safari 16.4+)
- WebGL (all modern browsers)
- `clip-path: circle()` (all modern browsers)

---

## Dependencies (CDN — no install needed)

```
three@0.160.0        https://cdn.jsdelivr.net/npm/three@0.160.0/
gsap@3.12.5          https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/
PP Neue Montreal     https://fonts.cdnfonts.com/css/pp-neue-montreal
```

---

## License

MIT — use freely for personal and commercial projects.
