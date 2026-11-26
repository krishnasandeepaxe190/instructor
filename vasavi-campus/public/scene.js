// Stylised, procedural 3D campus for the hero. Illustrative only: not a survey or scale model.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const NAVY = 0x0d1c38;
const LIME = 0xd8e6a5;
const ORANGE = 0xd76c4d;

const DEFAULT_BLOCKS = [
  { id: "eee", label: "Electrical" },
  { id: "civil", label: "Civil" },
  { id: "mech", label: "Mechanical" },
  { id: "ece", label: "Electronics" },
  { id: "cse", label: "CSE · AI&ML" },
  { id: "cross", label: "IDEA Lab" },
];

// Footprints for the six department blocks around the central quadrangle.
const SLOTS = [
  { x: -23, z: -3, w: 10, h: 6.5, d: 8 },
  { x: 23, z: -3, w: 10, h: 6.5, d: 8 },
  { x: -23, z: 11, w: 10, h: 5.5, d: 8 },
  { x: 23, z: 11, w: 10, h: 5.5, d: 8 },
  { x: -9, z: 23, w: 11, h: 7.5, d: 7 },
  { x: 9, z: 23, w: 11, h: 5, d: 7 },
];

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function windowTexture(cols, rows, rand) {
  const c = document.createElement("canvas");
  c.width = cols * 32;
  c.height = rows * 32;
  const g = c.getContext("2d");
  g.fillStyle = "#1a2e55";
  g.fillRect(0, 0, c.width, c.height);
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const v = rand();
      g.fillStyle = v > 0.62 ? "#ffd9a0" : v > 0.5 ? "#d8e6a5" : "#2a4474";
      g.fillRect(k * 32 + 8, r * 32 + 7, 16, 18);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function textSprite(text, { size = 44, color = "#ffffff", bg = "rgba(13,28,56,0.78)", border = "rgba(216,230,165,0.55)" } = {}) {
  const pad = 22;
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const font = `600 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width) + pad * 2;
  c.height = size + pad * 1.4;
  g.font = font;
  g.fillStyle = bg;
  g.strokeStyle = border;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(2, 2, c.width - 4, c.height - 4, c.height / 2);
  g.fill();
  g.stroke();
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, pad, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  const scale = 0.03;
  sprite.scale.set(c.width * scale, c.height * scale, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function signTexture(text) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = "#102345";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#f4e6c8";
  g.font = '700 50px Georgia, "Times New Roman", serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text.toUpperCase(), c.width / 2, c.height / 2 + 3, c.width - 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function initCampus(canvas, { name = "Sri Vasavi Engineering College", blocks, onSelect } = {}) {
  const rand = mulberry32(2001);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(NAVY);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(NAVY, 85, 190);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 400);
  camera.position.set(56, 38, 68);

  scene.add(new THREE.HemisphereLight(0xc6d8ff, 0x0b1630, 1.15));
  const sun = new THREE.DirectionalLight(0xffe2c2, 1.5);
  sun.position.set(30, 45, 25);
  scene.add(sun);

  // Ground, lawn and paths
  const ground = new THREE.Mesh(new THREE.CircleGeometry(95, 72), new THREE.MeshStandardMaterial({ color: 0x10224a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const grid = new THREE.GridHelper(190, 76, LIME, LIME);
  grid.material.transparent = true;
  grid.material.opacity = 0.07;
  grid.position.y = 0.02;
  scene.add(grid);
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(30, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0x24544b, roughness: 1 }));
  lawn.position.set(0, 0.06, 4);
  scene.add(lawn);
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x8e9bb0, roughness: 1 });
  for (const [w, d, x, z] of [[3, 30, 0, 7], [34, 2.2, 0, 4], [3, 14, 0, 30]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), pathMat);
    p.position.set(x, 0.08, z);
    scene.add(p);
  }

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x22355c, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe9e4d4, roughness: 0.8 });
  const pickables = [];

  function building({ x, z, w, h, d }, id) {
    const tex = windowTexture(Math.max(3, Math.round(w / 1.6)), Math.max(2, Math.round(h / 1.7)), rand);
    const wall = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5, roughness: 0.85 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wall, wall, roofMat, roofMat, wall, wall]);
    mesh.position.set(x, h / 2, z);
    scene.add(mesh);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6), trimMat);
    cap.position.set(x, h + 0.17, z);
    scene.add(cap);
    if (id) {
      mesh.userData.id = id;
      mesh.userData.wall = wall;
      pickables.push(mesh);
    }
    return mesh;
  }

  // Main academic block: two wings, a taller central tower, portico and name board.
  building({ x: -12.5, z: -17, w: 15, h: 8, d: 8 });
  building({ x: 12.5, z: -17, w: 15, h: 8, d: 8 });
  building({ x: 0, z: -16.5, w: 11, h: 12.5, d: 9.5 });
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5, 14), trimMat);
    col.position.set(i * 2, 2.5, -10.4);
    scene.add(col);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 2.6), trimMat);
  canopy.position.set(0, 5.25, -10.9);
  scene.add(canopy);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.06), new THREE.MeshBasicMaterial({ map: signTexture(name) }));
  sign.position.set(0, 14.3, -11.6);
  scene.add(sign);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(22.5, 2.5, 0.3), trimMat);
  signBack.position.set(0, 14.3, -11.8);
  scene.add(signBack);

  // Department blocks, labels and data links to the shared "AI core".
  const core = new THREE.Vector3(0, 15, 5);
  const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(2.1, 40, 28), new THREE.MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 1.1, roughness: 0.4 }));
  coreMesh.position.copy(core);
  scene.add(coreMesh);
  const glow = new THREE.PointLight(ORANGE, 260, 60, 2);
  glow.position.copy(core);
  scene.add(glow);
  const rings = [3.4, 4.6].map((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 96), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.75 - i * 0.3 }));
    ring.position.copy(core);
    ring.rotation.x = Math.PI / 2 + (i ? 0.5 : -0.35);
    scene.add(ring);
    return ring;
  });

  const linkMat = new THREE.LineBasicMaterial({ color: LIME, transparent: true, opacity: 0.45 });
  const pulseGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfff1c9 });
  const pulses = [];
  const labels = [];
  const list = (Array.isArray(blocks) && blocks.length ? blocks : DEFAULT_BLOCKS).slice(0, SLOTS.length);
  list.forEach((b, i) => {
    const s = SLOTS[i];
    building(s, b.id);
    const label = textSprite(b.label);
    label.position.set(s.x, s.h + 2.6, s.z);
    scene.add(label);
    labels.push(label);
    const from = new THREE.Vector3(s.x, s.h + 0.4, s.z);
    const mid = from.clone().lerp(core, 0.5);
    mid.y = Math.max(from.y, core.y) + 7;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, core);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), linkMat));
    for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(pulseGeo, pulseMat);
      scene.add(m);
      pulses.push({ m, curve, offset: rand() + k * 0.5, speed: 0.16 + rand() * 0.08 });
    }
  });

  // Trees around the perimeter
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.4, 6);
  const crownGeo = new THREE.ConeGeometry(1.25, 3.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 1 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x4f8f72, roughness: 1 });
  const clear = (x, z) => SLOTS.every((s) => Math.abs(x - s.x) > s.w / 2 + 2 || Math.abs(z - s.z) > s.d / 2 + 2) && !(Math.abs(x) < 23 && z < -9 && z > -25) && !(Math.abs(x) < 17 && Math.abs(z - 4) < 14) && Math.abs(x) > 2.5;
  let placed = 0;
  while (placed < 70) {
    const a = rand() * Math.PI * 2;
    const r = 12 + rand() * 40;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r + 3;
    if (!clear(x, z)) continue;
    const s = 0.75 + rand() * 0.7;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 0.7 * s, z);
    trunk.scale.setScalar(s);
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.set(x, (1.4 + 1.5) * s, z);
    crown.scale.setScalar(s);
    scene.add(trunk, crown);
    placed++;
  }

  // Controls: drag to orbit on pointer devices; plain auto-rotation on touch so the page still scrolls.
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 6, 3);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.38;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 0.55;
  if (coarse) {
    controls.enabled = false;
    canvas.style.touchAction = "auto";
  }

  // Click a department block (without dragging) to open its page.
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  let hovered = null;
  function pick(ev) {
    const rect = canvas.getBoundingClientRect();
    // Account for the view offset used to shift the campus away from the headline.
    const vx = (ev.clientX - rect.left + view.x) / rect.width;
    const vy = (ev.clientY - rect.top + view.y) / rect.height;
    pointer.set(vx * 2 - 1, -(vy * 2 - 1));
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    raycaster.setFromCamera(pointer, camera);
    applyView();
    return raycaster.intersectObjects(pickables, false)[0]?.object ?? null;
  }
  canvas.addEventListener("pointerdown", (ev) => (down = { x: ev.clientX, y: ev.clientY }));
  canvas.addEventListener("pointerup", (ev) => {
    if (!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6) return;
    const hit = pick(ev);
    if (hit && onSelect) onSelect(hit.userData.id);
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (coarse || ev.buttons) return;
    const hit = pick(ev);
    if (hit === hovered) return;
    if (hovered) hovered.userData.wall.emissiveIntensity = 0.5;
    hovered = hit;
    if (hovered) hovered.userData.wall.emissiveIntensity = 1;
    canvas.style.cursor = hovered ? "pointer" : "";
  });

  // Sizing. The view offset moves the campus right (desktop) or down (mobile) so it clears the text.
  const view = { x: 0, y: 0 };
  let width = 0;
  let height = 0;
  function applyView() {
    camera.setViewOffset(width, height, view.x, view.y, width, height);
    camera.updateProjectionMatrix();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const narrow = width < 800;
    camera.fov = narrow ? 64 : 36;
    view.x = narrow ? 0 : -width * 0.25;
    view.y = narrow ? -height * 0.3 : height * 0.02;
    applyView();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let active = true;
  let raf = 0;
  const t0 = performance.now();
  function frame() {
    raf = 0;
    if (!active || document.hidden) return;
    const t = (performance.now() - t0) / 1000;
    controls.update();
    if (!reduceMotion) {
      coreMesh.scale.setScalar(1 + Math.sin(t * 2) * 0.05);
      rings[0].rotation.z = t * 0.5;
      rings[1].rotation.z = -t * 0.32;
    }
    for (const p of pulses) p.m.position.copy(p.curve.getPoint(reduceMotion ? p.offset % 1 : (t * p.speed + p.offset) % 1));
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  const start = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  document.addEventListener("visibilitychange", start);
  start();

  return {
    setActive(on) {
      active = on;
      if (on) {
        resize();
        start();
      }
    },
  };
}
