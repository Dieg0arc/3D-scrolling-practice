import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ─────────────────────────────────────────────────────────
   GSAP is loaded as a global <script> in index.html before
   this module runs (modules are deferred by default), so
   window.gsap and window.ScrollTrigger are available here.
   We alias them for cleaner usage.
───────────────────────────────────────────────────────── */
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;

if (!gsap || !ScrollTrigger) {
  console.error('GSAP or ScrollTrigger failed to load. Check CDN links in index.html.');
}

/* ─────────────────────────────────────────────────────────
   VARIABLES
───────────────────────────────────────────────────────── */
let model, modelSize, baseX = 0;
const rotProxy = { y: 0 };
const posProxy  = { x: 0 }; // drives model.position.x — animated on mobile

/* ─────────────────────────────────────────────────────────
   SCENE
───────────────────────────────────────────────────────── */
const scene = new THREE.Scene();

/* ─────────────────────────────────────────────────────────
   CAMERA  — FOV 60, aspect from window, near / far clipping
───────────────────────────────────────────────────────── */
const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

/* ─────────────────────────────────────────────────────────
   RENDERER
───────────────────────────────────────────────────────── */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;

const modelContainer = document.querySelector('.model-container');
if (modelContainer) {
  modelContainer.appendChild(renderer.domElement);
} else {
  console.error('.model-container not found in DOM.');
}

/* ─────────────────────────────────────────────────────────
   LIGHTS
───────────────────────────────────────────────────────── */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 3.0);
dirLight.position.set(5, 8, 5);
scene.add(dirLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 1.2);
fillLight.position.set(-5, 0, -5);
scene.add(fillLight);

/* Rim light — blue-ish from behind, creates edge glow on dark bottle */
const rimLight = new THREE.DirectionalLight(0x4488cc, 3.0);
rimLight.position.set(0, 3, -10);
scene.add(rimLight);

/* ─────────────────────────────────────────────────────────
   RESIZE — update camera aspect AND pixel ratio
───────────────────────────────────────────────────────── */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Fix: also update on resize
});

/* ─────────────────────────────────────────────────────────
   RENDER LOOP — rotation is 100 % scroll-driven via rotProxy
───────────────────────────────────────────────────────── */
(function tick() {
  requestAnimationFrame(tick);
  if (model) {
    model.rotation.y = rotProxy.y;
    model.position.x = baseX + posProxy.x;
  }
  renderer.render(scene, camera);
})();

/* ─────────────────────────────────────────────────────────
   GSAP + SCROLLTRIGGER
───────────────────────────────────────────────────────── */
gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────────────────
   SPLIT INTO CHARS
   Matches the CSS structure: .char > span
   The .char div clips the span (overflow: hidden)
   The span starts at translateY(100%) — hidden below.
   Guard: skips if already split to avoid double-processing.
───────────────────────────────────────────────────────── */
function splitIntoChars(el) {
  // Guard: if already split, return existing spans
  if (el.dataset.split === 'chars') {
    return Array.from(el.querySelectorAll('.char > span'));
  }

  const text = el.textContent;
  el.innerHTML = '';
  el.dataset.split = 'chars';
  const innerSpans = [];

  for (const char of text) {
    const charDiv = document.createElement('div');
    charDiv.className = 'char';

    const span = document.createElement('span');
    span.textContent = char === ' ' ? '\u00A0' : char; // non-breaking space for spaces

    charDiv.appendChild(span);
    el.appendChild(charDiv);
    innerSpans.push(span);
  }

  return innerSpans; // animate these
}

/* ─────────────────────────────────────────────────────────
   SPLIT INTO LINES
   Matches the CSS structure: .line > span
   Used for tooltip .title and .description.
   Guard: skips if already split.
───────────────────────────────────────────────────────── */
function splitIntoLines(el) {
  // Guard: if already split, return existing spans
  if (el.dataset.split === 'lines') {
    return Array.from(el.querySelectorAll('.line > span'));
  }

  const text = el.textContent.trim();
  el.innerHTML = '';
  el.dataset.split = 'lines';
  const innerSpans = [];

  // Split by sentence / wrap each as one line
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const linesToUse = lines.length > 1 ? lines : [text];

  for (const line of linesToUse) {
    const lineDiv = document.createElement('div');
    lineDiv.className = 'line';

    const span = document.createElement('span');
    span.textContent = line;

    lineDiv.appendChild(span);
    el.appendChild(lineDiv);
    innerSpans.push(span);
  }

  return innerSpans;
}

/* ─────────────────────────────────────────────────────────
   SPLIT H2 BY LINES (respects <br> in innerHTML)
   Used for .header-2 h2 which has two lines:
     "Built For" and "Performance"
   Each line becomes a .line > span structure.
   The span slides up from yPercent:100 to yPercent:0.
   Guard: skips if already split.
───────────────────────────────────────────────────────── */
function splitH2Lines(el) {
  if (el.dataset.split === 'h2lines') {
    return Array.from(el.querySelectorAll('.line > span'));
  }

  // Split HTML by <br> tags to get the two lines
  const segments = el.innerHTML
    .split(/<br\s*\/?>/i)
    .map(s => s.trim())
    .filter(Boolean);

  el.innerHTML = '';
  el.dataset.split = 'h2lines';

  const spans = [];
  for (const seg of segments) {
    const lineDiv = document.createElement('div');
    lineDiv.className = 'line';

    const span = document.createElement('span');
    span.innerHTML = seg;

    lineDiv.appendChild(span);
    el.appendChild(lineDiv);
    spans.push(span);
  }

  return spans;
}

/* ─────────────────────────────────────────────────────────
   LOAD 3D MODEL
   Place shaker.glb in the same folder as index.html
   (download from Sketchfab — 32oz bottle used in the video).
   A grey cylinder is used as fallback if the file is missing.
───────────────────────────────────────────────────────── */
const loader = new GLTFLoader();

loader.load(
  'shaker.glb',
  (gltf) => {
    model = gltf.scene;
    scene.add(model);
    initModel();
  },
  undefined,
  () => {
    console.warn('shaker.glb not found — using fallback cylinder');
    const geo = new THREE.CylinderGeometry(0.35, 0.35, 1.8, 32);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x888888,
      metalness: 0.6,
      roughness: 0.3,
    });
    model = new THREE.Mesh(geo, mat);
    scene.add(model);
    initModel();
  }
);

/* ─────────────────────────────────────────────────────────
   INIT MODEL
───────────────────────────────────────────────────────── */
function initModel() {
  const box    = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size   = box.getSize(new THREE.Vector3());
  modelSize    = Math.max(size.x, size.y, size.z);

  model.position.sub(center);
  model.position.y += modelSize * 0.05;
  baseX = model.position.x; // store centered X so posProxy offsets from it

  setupScene();
}

/* ─────────────────────────────────────────────────────────
   SETUP SCENE  — responsive via gsap.matchMedia
───────────────────────────────────────────────────────── */
function setupScene() {
  const mm = gsap.matchMedia();

  mm.add('(min-width: 1001px)', () => {
    model.rotation.z = -0.15;
    posProxy.x = 0; // desktop: always centered
    const distance = modelSize * 1.4;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    buildScrollTimeline(false);
    return () => {
      posProxy.x = 0; // reset on breakpoint switch
      ScrollTrigger.getAll().forEach(st => st.kill());
    };
  });

  mm.add('(max-width: 1000px)', () => {
    model.rotation.z = 0;
    posProxy.x = 0; // start centered, animate right when tooltips appear
    const distance = modelSize * 1.8;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    buildScrollTimeline(true);
    return () => {
      posProxy.x = 0;
      ScrollTrigger.getAll().forEach(st => st.kill());
    };
  });
}

/* ─────────────────────────────────────────────────────────
   BUILD SCROLL TIMELINE
───────────────────────────────────────────────────────── */
function buildScrollTimeline(isMobile = false) {

  const section   = document.querySelector('section');
  const hOne      = document.querySelector('.header-1');
  const hTwo      = document.querySelector('.header-2');
  const h2El      = hTwo.querySelector('h2');
  const mask      = document.querySelector('.circular-mask');
  const tooltips  = document.querySelector('.tooltips');

  // Tooltip elements (split into lines)
  const tip1Title = document.querySelector('.tooltip:nth-child(1) .title');
  const tip1Desc  = document.querySelector('.tooltip:nth-child(1) .description');
  const tip1Icon  = document.querySelector('.tooltip:nth-child(1) .icon');
  const tip1Div   = document.querySelector('.tooltip:nth-child(1) .divider');

  const tip2Title = document.querySelector('.tooltip:nth-child(2) .title');
  const tip2Desc  = document.querySelector('.tooltip:nth-child(2) .description');
  const tip2Icon  = document.querySelector('.tooltip:nth-child(2) .icon');
  const tip2Div   = document.querySelector('.tooltip:nth-child(2) .divider');

  // Split text — creates .char > span (for h1 header chars)
  const h1El  = hOne.querySelector('h1');
  const chars = splitIntoChars(h1El);

  // Split h2 by <br> lines — produces ["Built For", "Performance"] as .line > span
  const h2Lines = splitH2Lines(h2El);

  // Split tooltip text into .line > span
  const tip1TitleSpans = splitIntoLines(tip1Title);
  const tip1DescSpans  = splitIntoLines(tip1Desc);
  const tip2TitleSpans = splitIntoLines(tip2Title);
  const tip2DescSpans  = splitIntoLines(tip2Desc);

  /* ── Initial states ── */
  gsap.set(chars, { yPercent: 100 });
  gsap.set(h2Lines, { yPercent: 100 });
  gsap.set(hTwo, { xPercent: 100 });
  gsap.set(mask, { clipPath: 'circle(0% at 50% 50%)' });
  gsap.set(tooltips, { autoAlpha: 0 });
  gsap.set([...tip1TitleSpans, ...tip1DescSpans, ...tip2TitleSpans, ...tip2DescSpans], {
    yPercent: 100,
  });
  gsap.set([tip1Icon, tip2Icon], { yPercent: 100, overflow: 'hidden' });
  gsap.set([tip1Div, tip2Div], { scaleX: 0 });

  /* ── Main timeline ── */
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger:       section,
      start:         'top top',
      end:           '+=500%',
      pin:           true,
      scrub:         1.5,
      anticipatePin: 1,
    },
  });

  /* 1. h1 chars animate UP into view — marquee entrance */
  tl.to(chars, {
    yPercent: 0,
    stagger:  0.015,
    ease:     'power3.out',
    duration: 1,
  })

  /* 2. header-1 scrolls left — marquee exit */
  .to(hOne, {
    xPercent: -50,   // 200vw × 50% = 100vw off-screen
    ease:     'none',
    duration: 2,
  })

  /* 3. MODEL ROTATION — starts when circular mask opens, ends when
        bottle settles on the right: exactly the window between
        screenshot 1 (Built For Performance) and screenshot 2 (tooltips) */
  .to(rotProxy, {
    y:        Math.PI * 2,
    ease:     'none',
    duration: 4.15,   // covers mask-open (t=2.5) → bottle settled right (t=6.65)
  }, 2.5)             // ← start at same moment the circular mask begins to expand

  /* 4. Circular mask expands — clip-path circle grows */
  .to(mask, {
    clipPath: 'circle(150% at 50% 50%)',
    ease:     'power2.inOut',
    duration: 1.5,
  }, '-=0.5')

  /* 5. header-2 slides in from the right */
  .to(hTwo, {
    xPercent: 0,
    ease:     'power3.out',
    duration: 1,
  }, '-=1')

  /* 6. header-2 h2 lines animate up — "Built For" then "Performance" */
  .to(h2Lines, {
    yPercent: 0,
    stagger:  0.15,
    ease:     'power3.out',
    duration: 0.8,
  }, '-=0.8')

  /* hold */
  .to({}, { duration: 0.8 })

  /* 7. header-2 h2 lines exit down */
  .to(h2Lines, {
    yPercent: 100,
    stagger:  0.08,
    ease:     'power3.in',
    duration: 0.5,
  })

  /* 8. header-2 exits left */
  .to(hTwo, {
    xPercent: -100,
    ease:     'power3.in',
    duration: 0.8,
  }, '-=0.35')

  /* 9. Tooltips become visible */
  .to(tooltips, {
    autoAlpha: 1,
    duration:  0.1,
  })

  /* 9b. Mobile: slide bottle right AND spin 360° simultaneously */
  .to(posProxy, {
    x:        isMobile ? modelSize * 0.38 : 0,
    ease:     'power2.inOut',
    duration: 0.9,
  }, '<')



  /* 10. Tooltip icons slide up */
  .to([tip1Icon, tip2Icon], {
    yPercent: 0,
    stagger:  0.1,
    ease:     'power3.out',
    duration: 0.6,
  })

  /* 11. Dividers scale in */
  .to([tip1Div, tip2Div], {
    scaleX:   1,
    stagger:  0.1,
    ease:     'power3.out',
    duration: 0.5,
  }, '-=0.3')

  /* 12. Tooltip titles slide up */
  .to([...tip1TitleSpans, ...tip2TitleSpans], {
    yPercent: 0,
    stagger:  0.08,
    ease:     'power3.out',
    duration: 0.6,
  }, '-=0.3')

  /* 13. Tooltip descriptions slide up */
  .to([...tip1DescSpans, ...tip2DescSpans], {
    yPercent: 0,
    stagger:  0.08,
    ease:     'power3.out',
    duration: 0.6,
  }, '-=0.4');
}
