/* Kalera Catch — real 3D version (three.js r187).
 * Built following the awesome-gamedev-agent-skills catalog:
 *   router            -> three.js r187 (engine named in the task; pivot from Phaser)
 *   threejs-scene-setup -> import map (local build), WebGLRenderer,
 *                        PerspectiveCamera, setAnimationLoop + Timer,
 *                        resize handling, renderer/scene on window
 *   threejs-materials-lighting -> MeshStandardMaterial, hemisphere + key
 *                        directional light, shadows in three places,
 *                        ACESFilmicToneMapping
 *   camera-systems    -> follow camera with slight basket tracking + shake
 *   game-feel         -> particle bursts, floating text, basket squash,
 *                        red flash, camera shake, level banner
 *   game-ui-ux        -> crisp HTML overlays for HUD / menu / game over
 *   input-systems     -> one "move" action fed by keyboard AND pointer
 *                        (raycast onto the z=0 play plane)
 * Rules live in js/rules.js (shared with the old 2D version, unchanged);
 * audio in js/audio.js (WebAudio beeps, unchanged).
 * Static-host safe: relative paths only, no build step, no server needed.
 */
import * as THREE from 'three';

/* ---------------- constants ---------------- */
var PX_PER_UNIT = 72.7;          // 2D world was 800px tall; 3D fall is ~11 units
var X_MIN = -4.2, X_MAX = 4.2;   // basket travel + spawn range
var SPAWN_Y = 11;                // items appear here
var CATCH_Y = 1.5;               // item counts as caught at/below this height
var MISS_Y = 0.25;               // item is gone once it hits the ground
var BASKET_SPEED = 430 / PX_PER_UNIT; // ~5.9 units/s
var BEST_KEY = 'kalera-catch-best';

function loadBest() {
  try {
    var v = window.localStorage.getItem(BEST_KEY);
    return v ? parseInt(v, 10) || 0 : 0;
  } catch (e) { return 0; }
}
function saveBest(score) {
  try { window.localStorage.setItem(BEST_KEY, String(score)); } catch (e) { /* private mode */ }
}

/* ---------------- DOM refs ---------------- */
var hudEl = document.getElementById('hud');
var hudScore = document.getElementById('hud-score');
var hudLevel = document.getElementById('hud-level');
var hudHearts = document.getElementById('hud-hearts');
var floatLayer = document.getElementById('float-layer');
var bannerEl = document.getElementById('banner');
var flashEl = document.getElementById('flash');
var menuScreen = document.getElementById('menu-screen');
var overScreen = document.getElementById('over-screen');
var menuBest = document.getElementById('menu-best');
var overNewBest = document.getElementById('over-newbest');
var overScore = document.getElementById('over-score');
var overBest = document.getElementById('over-best');

/* ---------------- renderer / scene / camera (skill Pattern 2) ---------------- */
var canvasHost = document.getElementById('game');
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
canvasHost.appendChild(renderer.domElement);

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1026);
scene.fog = new THREE.Fog(0x0b1026, 20, 45);

var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
var camDist = 12.5;
camera.position.set(0, 7.2, camDist);
camera.lookAt(0, 3.0, -1.0);

Object.assign(window, { renderer: renderer, scene: scene });

function fitCamera() {
  var aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  // Keep the whole play lane (±4.2 + margin) visible on narrow portrait screens.
  camDist = Math.max(12.5, 8.7 / aspect);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fitCamera);
fitCamera();

/* ---------------- lights (materials-lighting Pattern 1 + 3) ---------------- */
scene.add(new THREE.HemisphereLight(0xbbddff, 0x443322, 0.9));

var sun = new THREE.DirectionalLight(0xfff2d9, 2.5);
sun.position.set(6, 12, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 40;
sun.shadow.camera.left = -9;
sun.shadow.camera.right = 9;
sun.shadow.camera.top = 14;
sun.shadow.camera.bottom = -4;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun);
scene.add(sun.target);

var fill = new THREE.DirectionalLight(0x88aaff, 0.5);
fill.position.set(-6, 4, 6);
scene.add(fill);

/* ---------------- ground, sky, set dressing ---------------- */
function makeGroundTexture() {
  var c = document.createElement('canvas');
  c.width = c.height = 512;
  var g = c.getContext('2d');
  g.fillStyle = '#1c4a2a';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(0,0,0,0.20)';
  g.lineWidth = 2;
  var i, p;
  for (i = 0; i <= 8; i++) {
    p = i * 64;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke();
  }
  var j;
  for (j = 0; j < 900; j++) {
    g.fillStyle = Math.random() < 0.5
      ? 'rgba(255,255,255,' + (0.03 + Math.random() * 0.08) + ')'
      : 'rgba(0,0,0,' + (0.04 + Math.random() * 0.09) + ')';
    g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  var tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

var ground = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 34),
  new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 1, metalness: 0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, 0, -6);
ground.receiveShadow = true;
scene.add(ground);

// Lighter lane strip down the play area.
var lane = new THREE.Mesh(
  new THREE.PlaneGeometry(10.4, 34),
  new THREE.MeshStandardMaterial({ color: 0x2a5a38, roughness: 1, metalness: 0, transparent: true, opacity: 0.45 })
);
lane.rotation.x = -Math.PI / 2;
lane.position.set(0, 0.01, -6);
lane.receiveShadow = true;
scene.add(lane);

// Night-sky stars.
(function makeSkyStars() {
  var n = 420;
  var pos = new Float32Array(n * 3);
  var i;
  for (i = 0; i < n; i++) {
    pos[i * 3] = -26 + Math.random() * 52;
    pos[i * 3 + 1] = 6 + Math.random() * 18;
    pos[i * 3 + 2] = -26 + Math.random() * 22;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var stars = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.18, sizeAttenuation: true,
    transparent: true, opacity: 0.9, depthWrite: false
  }));
  scene.add(stars);
})();

// Moon + soft glow.
var moon = new THREE.Mesh(
  new THREE.CircleGeometry(1.6, 32),
  new THREE.MeshBasicMaterial({ color: 0xf5efc8, fog: false })
);
moon.position.set(-9, 13.5, -19);
scene.add(moon);
var moonGlow = new THREE.Mesh(
  new THREE.CircleGeometry(2.6, 32),
  new THREE.MeshBasicMaterial({ color: 0xf5efc8, transparent: true, opacity: 0.14, fog: false })
);
moonGlow.position.set(-9, 13.5, -19.1);
scene.add(moonGlow);

// Distant hills as dark silhouettes.
[[-8, -14, 5.5], [0, -15, 7], [8.5, -14, 5]].forEach(function (h) {
  var hill = new THREE.Mesh(
    new THREE.SphereGeometry(h[2], 24, 12),
    new THREE.MeshStandardMaterial({ color: 0x241640, roughness: 1, metalness: 0 })
  );
  hill.scale.y = 0.32;
  hill.position.set(h[0], 0, h[1]);
  scene.add(hill);
});

/* ---------------- basket (woven look, built from primitives) ---------------- */
var basket = new THREE.Group();
(function buildBasket() {
  var wood = new THREE.MeshStandardMaterial({ color: 0xc98a3d, roughness: 0.9, metalness: 0 });
  var woodDark = new THREE.MeshStandardMaterial({ color: 0x9c6a28, roughness: 0.9, metalness: 0 });
  var rimMat = new THREE.MeshStandardMaterial({ color: 0x8a5a22, roughness: 0.85, metalness: 0 });

  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.62, 0.85, 20), wood);
  body.position.y = 0.43;
  basket.add(body);

  var rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 10, 28), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.86;
  basket.add(rim);

  // Weave rings around the tapered body.
  [[0.30, 0.75], [0.58, 0.86]].forEach(function (ring) {
    var t = new THREE.Mesh(new THREE.TorusGeometry(ring[1], 0.028, 8, 28), woodDark);
    t.rotation.x = Math.PI / 2;
    t.position.y = ring[0];
    basket.add(t);
  });

  // Handle — low half-torus arc across the rim.
  var handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 20, Math.PI), rimMat);
  handle.position.y = 0.86;
  basket.add(handle);

  basket.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } });
  basket.position.set(0, 0, 0);
  scene.add(basket);
})();

/* ---------------- falling items (shared geo/material, pooled) ---------------- */
function starShape(points, outer, inner) {
  var shape = new THREE.Shape();
  var i, r, a, x, y;
  for (i = 0; i < points * 2; i++) {
    r = (i % 2 === 0) ? outer : inner;
    a = (i * Math.PI) / points - Math.PI / 2;
    x = Math.cos(a) * r;
    y = Math.sin(a) * r;
    if (i === 0) { shape.moveTo(x, y); } else { shape.lineTo(x, y); }
  }
  shape.closePath();
  return shape;
}

var starGeo = new THREE.ExtrudeGeometry(starShape(5, 0.55, 0.24), {
  depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, steps: 1
});
starGeo.center();
var gemGeo = new THREE.OctahedronGeometry(0.52);
gemGeo.scale(1, 1.35, 1);
var bombGeo = new THREE.SphereGeometry(0.5, 24, 18);
var fuseGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8);
var sparkGeo = new THREE.SphereGeometry(0.13, 12, 8);

var starMat = new THREE.MeshStandardMaterial({
  color: 0xffd93b, metalness: 0.55, roughness: 0.3,
  emissive: 0x664400, emissiveIntensity: 0.7
});
var gemMat = new THREE.MeshStandardMaterial({
  color: 0x35d0ff, metalness: 0.1, roughness: 0.15,
  emissive: 0x0a4a66, emissiveIntensity: 0.9
});
var bombMat = new THREE.MeshStandardMaterial({
  color: 0x1c1c26, metalness: 0.7, roughness: 0.35
});
var fuseMat = new THREE.MeshStandardMaterial({ color: 0x8a5a22, roughness: 0.9 });
var sparkMat = new THREE.MeshStandardMaterial({
  color: 0xff9d00, emissive: 0xff9d00, emissiveIntensity: 2.2
});

function buildItem(kind) {
  var g = new THREE.Group();
  if (kind === 'star') {
    var star = new THREE.Mesh(starGeo, starMat);
    g.add(star);
  } else if (kind === 'gem') {
    var gem = new THREE.Mesh(gemGeo, gemMat);
    g.add(gem);
  } else {
    var body = new THREE.Mesh(bombGeo, bombMat);
    g.add(body);
    var fuse = new THREE.Mesh(fuseGeo, fuseMat);
    fuse.position.set(0.14, 0.55, 0);
    fuse.rotation.z = -0.5;
    g.add(fuse);
    var spark = new THREE.Mesh(sparkGeo, sparkMat);
    spark.position.set(0.3, 0.68, 0);
    spark.name = 'spark';
    g.add(spark);
  }
  g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } });
  g.visible = false;
  g.userData.kind = kind;
  return g;
}

var pools = { star: [], gem: [], bomb: [] };
var items = []; // active falling groups

function getItem(kind) {
  var pool = pools[kind];
  var i, m;
  for (i = 0; i < pool.length; i++) {
    if (!pool[i].visible) { return pool[i]; }
  }
  if (pool.length >= 14) { return null; }
  m = buildItem(kind);
  pool.push(m);
  scene.add(m);
  return m;
}

function releaseItem(m) {
  m.visible = false;
  var idx = items.indexOf(m);
  if (idx !== -1) { items.splice(idx, 1); }
}
function releaseAllItems() {
  while (items.length) { releaseItem(items[0]); }
}

function spawnItem(kind, x, y) {
  kind = kind || window.KaleraRules.pickKindForLevel(Math.random(), run.level);
  var m = getItem(kind);
  if (!m) { return null; }
  m.position.set(
    (typeof x === 'number') ? x : X_MIN + Math.random() * (X_MAX - X_MIN),
    (typeof y === 'number') ? y : SPAWN_Y,
    (Math.random() - 0.5) * 0.7
  );
  m.rotation.set(0, Math.random() * Math.PI * 2, 0);
  m.userData.speed = (window.KaleraRules.fallSpeed(run.level) / PX_PER_UNIT) * (0.85 + Math.random() * 0.4);
  m.userData.spin = 1.6 + Math.random() * 1.4;
  m.visible = true;
  items.push(m);
  return m;
}

/* ---------------- particles (one THREE.Points pool, additive fade) ---------------- */
var P_MAX = 240;
var pGeo = new THREE.BufferGeometry();
var pPos = new Float32Array(P_MAX * 3);
var pCol = new Float32Array(P_MAX * 3);
var pBase = new Float32Array(P_MAX * 3);
var pVel = new Float32Array(P_MAX * 3);
var pLife = new Float32Array(P_MAX);
var pMaxLife = new Float32Array(P_MAX);
var pi;
for (pi = 0; pi < P_MAX; pi++) { pPos[pi * 3 + 1] = -100; }
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
var points = new THREE.Points(pGeo, new THREE.PointsMaterial({
  size: 0.22, vertexColors: true, transparent: true, opacity: 0.95,
  depthWrite: false, blending: THREE.AdditiveBlending
}));
points.frustumCulled = false;
scene.add(points);

var tmpColor = new THREE.Color();
function burst(x, y, z, hex, count) {
  tmpColor.set(hex);
  var placed = 0;
  var i;
  for (i = 0; i < P_MAX && placed < count; i++) {
    if (pLife[i] > 0) { continue; }
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pVel[i * 3] = (Math.random() - 0.5) * 4.5;
    pVel[i * 3 + 1] = 1 + Math.random() * 3.5;
    pVel[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    pBase[i * 3] = tmpColor.r; pBase[i * 3 + 1] = tmpColor.g; pBase[i * 3 + 2] = tmpColor.b;
    pMaxLife[i] = 0.45 + Math.random() * 0.25;
    pLife[i] = pMaxLife[i];
    placed++;
  }
}
function updateParticles(dt) {
  var i, f;
  for (i = 0; i < P_MAX; i++) {
    if (pLife[i] <= 0) { continue; }
    pLife[i] -= dt;
    if (pLife[i] <= 0) { pPos[i * 3 + 1] = -100; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; }
    pVel[i * 3 + 1] -= 7 * dt;
    pPos[i * 3] += pVel[i * 3] * dt;
    pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
    pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    f = pLife[i] / pMaxLife[i];
    pCol[i * 3] = pBase[i * 3] * f;
    pCol[i * 3 + 1] = pBase[i * 3 + 1] * f;
    pCol[i * 3 + 2] = pBase[i * 3 + 2] * f;
  }
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.color.needsUpdate = true;
}

/* ---------------- floating +points text (projected HTML) ---------------- */
var floats = [];
var projV = new THREE.Vector3();
function floatText(worldPos, msg, color) {
  var el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = msg;
  el.style.color = color;
  floatLayer.appendChild(el);
  floats.push({ el: el, pos: worldPos.clone(), life: 0.8, max: 0.8 });
}
function updateFloats(dt) {
  var i, f, sx, sy;
  for (i = floats.length - 1; i >= 0; i--) {
    f = floats[i];
    f.life -= dt;
    if (f.life <= 0) {
      f.el.remove();
      floats.splice(i, 1);
      continue;
    }
    f.pos.y += dt * 1.4;
    projV.copy(f.pos).project(camera);
    sx = (projV.x * 0.5 + 0.5) * window.innerWidth;
    sy = (-projV.y * 0.5 + 0.5) * window.innerHeight;
    f.el.style.transform = 'translate(' + sx + 'px,' + sy + 'px) translate(-50%,-50%)';
    f.el.style.opacity = String(f.life / f.max);
  }
}

var bannerTimer = null;
function showBanner(text) {
  bannerEl.textContent = text;
  bannerEl.classList.add('show');
  if (bannerTimer) { clearTimeout(bannerTimer); }
  bannerTimer = setTimeout(function () { bannerEl.classList.remove('show'); }, 1100);
}

function redFlash() {
  flashEl.style.transition = 'none';
  flashEl.style.opacity = '0.45';
  void flashEl.offsetWidth; // restart the transition
  flashEl.style.transition = 'opacity .45s ease-out';
  flashEl.style.opacity = '0';
}

/* ---------------- game state ---------------- */
var run = window.KaleraRules.createRun();
run.best = loadBest();
var state = 'menu'; // 'menu' | 'playing' | 'over'
var isOver = false;
var overTimer = 0;
var spawnIn = 0.5;
var shakeT = 0;
var squashT = 0;
var pointerTargetX = null;
var keys = {};
var basketVX = 0;
var elapsed = 0;

// Menu ambience: a few items bobbing above the basket.
var ambient = [];
(function makeAmbient() {
  var defs = [
    ['star', -2.6, 4.6], ['gem', -1.2, 6.2], ['star', 0.2, 5.2],
    ['gem', 1.6, 6.6], ['star', 2.8, 4.4]
  ];
  defs.forEach(function (d, i) {
    var m = buildItem(d[0]);
    m.position.set(d[1], d[2], 0);
    m.userData.baseY = d[2];
    m.userData.phase = i * 1.3;
    m.visible = true;
    scene.add(m);
    ambient.push(m);
  });
})();

/* ---------------- HUD ---------------- */
function updateScore() { hudScore.textContent = 'SCORE ' + run.score; }
function updateLevel() { hudLevel.textContent = 'LEVEL ' + run.level; }
function updateLives() {
  var h = '';
  var i;
  for (i = 0; i < 3; i++) {
    h += (i < run.lives) ? '♥' : '<span class="lost">♥</span>';
  }
  hudHearts.innerHTML = h;
}
function refreshHud() { updateScore(); updateLevel(); updateLives(); }

/* ---------------- flow ---------------- */
function startGame() {
  window.KaleraAudio.unlock();
  run = window.KaleraRules.createRun();
  run.best = loadBest();
  isOver = false;
  overTimer = 0;
  spawnIn = 0.5;
  shakeT = 0;
  pointerTargetX = null;
  releaseAllItems();
  ambient.forEach(function (m) { m.visible = false; });
  basket.position.x = 0;
  basket.rotation.z = 0;
  basket.scale.set(1, 1, 1);
  menuScreen.classList.add('hidden');
  overScreen.classList.add('hidden');
  hudEl.style.display = 'flex';
  refreshHud();
  state = 'playing';
}

function gameOver() {
  if (isOver) { return; }
  isOver = true;
  var isNewBest = run.score > run.best;
  if (isNewBest) { saveBest(run.score); }
  window.KaleraAudio.gameOver();
  overTimer = 0.65;
  // Remember the outcome for when the overlay shows.
  gameOver._score = run.score;
  gameOver._best = Math.max(run.score, run.best);
  gameOver._isNewBest = isNewBest;
}

function showGameOver() {
  state = 'over';
  hudEl.style.display = 'none';
  overScore.textContent = 'Score: ' + gameOver._score;
  overBest.textContent = 'Best: ' + gameOver._best;
  overNewBest.classList.toggle('hidden', !(gameOver._isNewBest && gameOver._score > 0));
  overScreen.classList.remove('hidden');
}

function onCatch(m) {
  var kind = m.userData.kind;
  var p = m.position;
  releaseItem(m);

  if (kind === 'bomb') {
    run.lives -= 1;
    updateLives();
    window.KaleraAudio.bomb();
    burst(p.x, p.y, p.z, 0xff4d6d, 18);
    redFlash();
    shakeT = 0.22;
    floatText(new THREE.Vector3(p.x, p.y, p.z), '−1 LIFE', '#ff4d6d');
    if (run.lives <= 0) { gameOver(); }
    return;
  }

  var pts = window.KaleraRules.pointsFor(kind);
  run.score += pts;
  run.caught += 1;
  updateScore();
  if (kind === 'gem') {
    window.KaleraAudio.gem();
    burst(p.x, p.y, p.z, 0x35d0ff, 18);
    floatText(new THREE.Vector3(p.x, p.y, p.z), '+' + pts, '#4de3ff');
  } else {
    window.KaleraAudio.catch();
    burst(p.x, p.y, p.z, 0xffd93b, 14);
    floatText(new THREE.Vector3(p.x, p.y, p.z), '+' + pts, '#ffd93b');
  }
  squashT = 0.09;

  var newLevel = window.KaleraRules.levelFor(run.caught);
  if (newLevel > run.level) {
    run.level = newLevel;
    updateLevel();
    window.KaleraAudio.level();
    showBanner('LEVEL ' + newLevel + ' — FASTER!');
  }
}

/* ---------------- input: one "move" action, keyboard + pointer ---------------- */
var raycaster = new THREE.Raycaster();
var ndc = new THREE.Vector2();
var planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
function pointerToWorldX(clientX, clientY) {
  var rect = renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  var hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(planeZ0, hit)) {
    return THREE.MathUtils.clamp(hit.x, X_MIN, X_MAX);
  }
  return null;
}

window.addEventListener('keydown', function (e) {
  window.KaleraAudio.unlock();
  keys[e.code] = true;
  if (e.code === 'Enter' || e.code === 'Space') {
    if (state === 'menu' || state === 'over') { startGame(); }
    e.preventDefault();
  }
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });

renderer.domElement.addEventListener('pointerdown', function (e) {
  window.KaleraAudio.unlock();
  pointerTargetX = pointerToWorldX(e.clientX, e.clientY);
});
renderer.domElement.addEventListener('pointermove', function (e) {
  if (e.buttons > 0) { pointerTargetX = pointerToWorldX(e.clientX, e.clientY); }
});
renderer.domElement.addEventListener('pointerup', function () { pointerTargetX = null; });
renderer.domElement.addEventListener('pointercancel', function () { pointerTargetX = null; });

document.getElementById('play-btn').addEventListener('click', startGame);
document.getElementById('again-btn').addEventListener('click', startGame);

/* ---------------- menu best line ---------------- */
(function showMenuBest() {
  var best = loadBest();
  menuBest.textContent = best > 0 ? 'Best score: ' + best : 'No best score yet — set one!';
})();

/* ---------------- main loop (skill Pattern 3: Timer + setAnimationLoop) ---------------- */
var timer = new THREE.Timer();
timer.connect(document);

function updatePlaying(dt) {
  // Movement: keyboard wins while held, otherwise pointer drag.
  var dir = 0;
  if (keys.ArrowLeft || keys.KeyA) { dir = -1; }
  else if (keys.ArrowRight || keys.KeyD) { dir = 1; }

  var prevX = basket.position.x;
  if (dir !== 0) {
    pointerTargetX = null;
    basket.position.x += dir * BASKET_SPEED * dt;
  } else if (pointerTargetX !== null) {
    var dx = pointerTargetX - basket.position.x;
    if (Math.abs(dx) < 0.06) {
      basket.position.x = pointerTargetX;
    } else {
      basket.position.x += THREE.MathUtils.clamp(dx * 10, -BASKET_SPEED, BASKET_SPEED) * dt;
    }
  }
  basket.position.x = THREE.MathUtils.clamp(basket.position.x, X_MIN, X_MAX);
  basketVX = (basket.position.x - prevX) / Math.max(dt, 0.001);
  basket.rotation.z = THREE.MathUtils.clamp(-basketVX * 0.02, -0.14, 0.14);

  // Basket squash juice.
  if (squashT > 0) {
    squashT -= dt;
    var k = Math.sin(Math.max(0, (0.09 - Math.max(squashT, 0)) / 0.09) * Math.PI) * 0.15;
    basket.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5);
  } else {
    basket.scale.set(1, 1, 1);
  }

  // Spawning.
  if (!isOver) {
    spawnIn -= dt;
    if (spawnIn <= 0) {
      spawnItem();
      spawnIn = (window.KaleraRules.spawnDelay(run.level) * (0.75 + Math.random() * 0.5)) / 1000;
    }
  }

  // Falling items.
  var i, m;
  for (i = items.length - 1; i >= 0; i--) {
    m = items[i];
    m.position.y -= m.userData.speed * dt;
    m.rotation.y += m.userData.spin * dt;
    if (m.userData.kind === 'bomb') {
      var spark = m.getObjectByName('spark');
      if (spark) {
        var s = 1 + Math.sin(elapsed * 18 + i) * 0.25;
        spark.scale.set(s, s, s);
      }
    }
    if (m.position.y <= CATCH_Y) {
      var caught = Math.abs(m.position.x - basket.position.x) <= 1.05 &&
        Math.abs(m.position.z) <= 0.95;
      if (caught) { onCatch(m); continue; }
      if (m.position.y <= MISS_Y) { releaseItem(m); }
    }
  }

  // Game-over delay.
  if (isOver) {
    overTimer -= dt;
    if (overTimer <= 0) { showGameOver(); }
  }
}

renderer.setAnimationLoop(function () {
  timer.update(); // no argument: visibility reset is handled (r186/r187 note)
  var dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  elapsed += dt;

  if (state === 'menu') {
    // Gentle ambience behind the menu: bobbing items, slow camera drift.
    var i;
    for (i = 0; i < ambient.length; i++) {
      var a = ambient[i];
      a.position.y = a.userData.baseY + Math.sin(elapsed * 1.2 + a.userData.phase) * 0.35;
      a.rotation.y += dt * 1.2;
    }
    basket.position.x = Math.sin(elapsed * 0.5) * 0.6;
    basket.rotation.z = Math.cos(elapsed * 0.5) * 0.03;
  } else if (state === 'playing') {
    updatePlaying(dt);
  }

  updateParticles(dt);
  updateFloats(dt);

  // Camera: slight follow toward the basket + shake decay.
  var targetCamX = basket.position.x * 0.22;
  camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 4);
  camera.position.z = camDist;
  camera.position.y = 7.2;
  if (shakeT > 0) {
    shakeT -= dt;
    var mag = 0.25 * Math.max(shakeT, 0) / 0.22;
    camera.position.x += (Math.random() - 0.5) * mag;
    camera.position.y += (Math.random() - 0.5) * mag;
  }
  camera.lookAt(basket.position.x * 0.12, 3.0, -1.0);

  renderer.render(scene, camera);
});

/* ---------------- debug / smoke-test hooks ---------------- */
window.KaleraGame = {
  get state() { return state; },
  get run() { return { score: run.score, lives: run.lives, level: run.level, caught: run.caught, best: run.best }; },
  basketX: function () { return basket.position.x; },
  itemCount: function () { return items.length; },
  spawn: function (kind, x, y) { return spawnItem(kind, x, y); },
  setLives: function (n) { run.lives = n; updateLives(); },
  start: function () { startGame(); }
};
