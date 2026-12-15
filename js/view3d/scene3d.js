// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D SCENE: the camera, the lights, and gluing the 2D game to the 3D
//  picture every frame:
//      3D position = (x, height, y)   (height is only for show: hops, flying)
//      3D turn     = the way it's moving (or aiming)
//  The HUD, menus and banners are still drawn in 2D, on a see-through
//  canvas on top of the 3D one; so are the health bars, "!" marks and
//  floating numbers, at the spot where each thing is on screen
//  (drawOverlay3D).
// =====================================================================

const CAMERA_FOV = 45;          // how wide the camera sees (degrees, top to bottom)
const CAMERA_HEIGHT = 7.6;      // tiles above you...
const CAMERA_BACK = 5;          // ...and this far behind (toward the bottom of the map)
const CAMERA_FOLLOW = 0.14;     // how quickly it catches up with you (1 = instantly)
const MAX_3D_PIXELS = 2200000;  // don't draw more 3D pixels than this (phones stay smooth)
const LOW_DETAIL_PIXELS = 800000; // ...or this, with Low detail 3D on (core/settings.js)

const scene3D = {
  renderer: null, scene: null, camera: null, sun: null,
  playerModel: null, playerShadow: null, butterGlow: null,
  sidekickModel: null,           // your sidekick (player/sidekick.js)
  heading: 0, last: null,        // which way you face, and where you were last frame
  playerHeight: 0,               // how high you are off the ground (hops, flying)
  creatures: null, bossHolder: null,
  look: { x: 0, y: 0 },          // where the camera looks (map pixels)
  size: "",                      // the canvas size last frame
};

// Build the 3D world (once, when Three.js has loaded: view3d/view-mode.js).
function setUp3D() {
  makeKit(); // view3d/kit3d.js
  UP_3D = new THREE.Vector3(0, 1, 0);
  const renderer = create3DRenderer();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, view.width / view.height, 0.1, 120);

  // Light: a soft sky light from above and below, and a sun for highlights.
  scene.add(new THREE.HemisphereLight("#eaf7ff", "#4a3f5c", 2.6)); // soft, a little blue from above
  const sun = new THREE.DirectionalLight("#fff1d6", 1.7);            // warm sunshine
  scene.add(sun, sun.target);
  scene.fog = new THREE.Fog("#000000", 14, 30); // far away fades into the dark

  Object.assign(scene3D, { renderer, scene, camera, sun, size: "" });
  setUpThings3D(scene);                 // view3d/things3d.js
  setUpSky3D(scene);                    // view3d/sky3d.js
  scene3D.creatures = group(scene);
  scene3D.bossHolder = group(scene);
  scene3D.playerShadow = makeShadow(12);
  scene.add(scene3D.playerShadow);
  scene3D.butterGlow = ball(scene, "#f7dc6f", 0, 0, 0, 18 * PX, 18 * PX, 18 * PX, { see: 0.35 });
  world3D.signature = "";
}

// The browser's part: a canvas for the 3D, behind the game's canvas.
// (The tests swap this for a pretend one.)
function create3DRenderer() {
  const element = document.createElement("canvas");
  element.id = "view3d";
  element.setAttribute("aria-hidden", "true");
  document.body.appendChild(element);
  const renderer = new THREE.WebGLRenderer({ canvas: element, antialias: true, powerPreference: "high-performance" });
  // Phones can take the graphics chip away (low memory, app switching).
  element.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    giveUp3D("the graphics chip stopped");
  });
  return renderer;
}

function show3DCanvas(on) {
  if (typeof document !== "undefined" && document.body && document.body.classList.toggle) {
    document.body.classList.toggle("view3d", on); // css/style.css: the game's canvas goes see-through
  }
  const element = scene3D.renderer && scene3D.renderer.domElement;
  if (element && element.style) element.style.display = on ? "block" : "none";
}

// Keep the 3D canvas exactly behind the game's canvas, the same size.
function fit3DCanvas() {
  const element = scene3D.renderer.domElement;
  const box = canvas.getBoundingClientRect();
  const left = box.left + (canvas.clientLeft || 0);
  const top = box.top + (canvas.clientTop || 0);
  const width = canvas.clientWidth || box.width;
  const height = canvas.clientHeight || box.height;
  const most = settings.lowDetail ? LOW_DETAIL_PIXELS : MAX_3D_PIXELS; // core/settings.js
  const shrink = Math.min(1, Math.sqrt(most / (canvas.width * canvas.height)));
  const pixelsWide = Math.max(1, Math.round(canvas.width * shrink));
  const pixelsHigh = Math.max(1, Math.round(canvas.height * shrink));
  const size = [left, top, width, height, pixelsWide, pixelsHigh].join(",");
  if (size === scene3D.size) return;
  scene3D.size = size;
  scene3D.renderer.setSize(pixelsWide, pixelsHigh, false);
  if (element.style) Object.assign(element.style, { left: left + "px", top: top + "px", width: width + "px", height: height + "px" });
  scene3D.camera.aspect = view.width / view.height;
  scene3D.camera.updateProjectionMatrix();
}

// One frame of 3D (from view3d/view-mode.js draw3DFrame).
function draw3D() {
  fit3DCanvas();
  const { scene, renderer, camera } = scene3D;
  kit.materials.get("ink").visible = !settings.lowDetail; // view3d/kit3d.js: Low detail 3D: no outlines
  updateWorld3D(scene);    // view3d/world3d.js
  updatePlayer3D();
  updateSidekick3D();
  updateCreatures3D();
  updateBoss3D();
  updateThings3D();        // view3d/things3d.js
  updateCamera3D();
  updateSky3D(camera, scene); // view3d/sky3d.js: the sky follows the camera
  renderer.render(scene, camera);
}

// The camera floats above and behind you, looking down at you, and
// glides after you instead of jumping (smoother to watch).
function updateCamera3D() {
  const cam = scene3D.camera;
  const fov = usingFirstPerson() ? FP_FOV : CAMERA_FOV; // view3d/first-person.js
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  scene3D.scene.fog.near = usingFirstPerson() ? 6 : 14;
  scene3D.scene.fog.far = usingFirstPerson() ? 24 : 30;
  const c = centerOf(player);
  const look = scene3D.look;
  if (Math.hypot(c.x - look.x, c.y - look.y) > 6 * TILE) { look.x = c.x; look.y = c.y; } // a new stage: jump there
  look.x += (c.x - look.x) * CAMERA_FOLLOW;
  look.y += (c.y - look.y) * CAMERA_FOLLOW;
  const wobble = shakeOffset(); // shared/effects.js
  const closer = 1.32 / camera.zoom; // phones zoom in (ui/screen-fit.js), so the camera comes closer
  const x = (look.x + wobble.x) * PX, z = (look.y + wobble.y) * PX;
  if (usingFirstPerson()) {
    updateFirstPersonCamera(cam, scene3D.playerHeight); // through your eyes
  } else {
    cam.position.set(x, CAMERA_HEIGHT * closer, z + CAMERA_BACK * closer);
    cam.lookAt(x, 0, z - 0.6);
  }
  cam.updateMatrixWorld();
  scene3D.sun.position.set(x - 5, 12, z + 4);
  scene3D.sun.target.position.set(x, 0, z);
}


// ---------------------------------------------------------------------
// YOU
// ---------------------------------------------------------------------

function updatePlayer3D() {
  const scene = scene3D.scene;
  if (!scene3D.playerModel || scene3D.playerModel.userData.animal !== player.animal) {
    if (scene3D.playerModel) scene.remove(scene3D.playerModel);
    scene3D.playerModel = makeAnimal3D(player.animal); // view3d/animals3d.js
    scene.add(scene3D.playerModel);
    scene3D.heading = player.facing > 0 ? 0 : Math.PI;
  }
  const o = scene3D.playerModel;
  const c = centerOf(player);

  // Turn the way you're moving (or aiming).
  const last = scene3D.last || c;
  const dx = c.x - last.x, dy = c.y - last.y;
  scene3D.last = { x: c.x, y: c.y };
  let target = null;
  if (player.aiming || player.throwAiming) target = Math.atan2(player.aimY, player.aimX);
  else if (Math.hypot(dx, dy) > 0.3 && Math.hypot(dx, dy) < TILE) target = Math.atan2(dy, dx);
  if (target !== null) scene3D.heading = turnToward(scene3D.heading, target, 0.3);
  if (usingFirstPerson()) scene3D.heading = firstPerson.heading; // (so 3D carries on facing the same way)
  o.rotation.y = -scene3D.heading;

  const usingSkill = player.skillTime > 0;
  const height = poseAnimal3D(o, usingSkill);
  scene3D.playerHeight = height;
  placeAt(o, c.x, c.y);
  // Blink after getting hurt. (In first person, you ARE the camera: no body in the way.)
  const eyes = usingFirstPerson();
  o.visible = !eyes && !(player.invincibleTime > 0 && !usingSkill && frameCount % 8 < 4);
  scene3D.playerShadow.visible = !eyes;

  const shadow = scene3D.playerShadow;
  shadow.position.set(c.x * PX, 0.02, c.y * PX);
  shadow.scale.setScalar(12 * PX * Math.max(0.4, 1 - height / 60));

  const glow = scene3D.butterGlow; // buttery! (blinks in the last 2 seconds)
  glow.visible = !eyes && player.butterTime > 0 && (player.butterTime > 120 || frameCount % 10 < 5);
  glow.position.set(c.x * PX, (12 + height) * PX, c.y * PX);
}


// Your sidekick (player/sidekick.js): the same 3D animal, smaller, hopping along.
function updateSidekick3D() {
  const id = sidekick.animal;
  let o = scene3D.sidekickModel;
  if (o && o.userData.animal !== id) {
    scene3D.scene.remove(o);
    forget3D(o); // view3d/kit3d.js
    o = scene3D.sidekickModel = null;
  }
  if (!id) return;
  if (!o) {
    o = scene3D.sidekickModel = makeAnimal3D(id); // view3d/animals3d.js
    o.userData.body.scale.multiplyScalar(SIDEKICK_SCALE);
    o.add(makeShadow(8));
    o.userData.heading = sidekick.facing > 0 ? 0 : Math.PI;
    scene3D.scene.add(o);
  }
  const c = centerOf(sidekick);
  const last = o.userData.last || c;
  const dx = c.x - last.x, dy = c.y - last.y;
  o.userData.last = { x: c.x, y: c.y };
  if (Math.hypot(dx, dy) > 0.3 && Math.hypot(dx, dy) < TILE) o.userData.heading = turnToward(o.userData.heading, Math.atan2(dy, dx), 0.25);
  o.rotation.y = -o.userData.heading;
  placeAt(o, c.x, c.y);
  const pose = o.userData.pose;
  pose.position.y = Math.abs(Math.sin(sidekick.walkTime * 0.3)) * 2;
  pose.rotation.x = Math.sin(sidekick.walkTime * 0.3) * ANIMALS[id].waddle;
  pose.rotation.z = sidekick.mode === "dash" ? -0.3 : 0; // leaning in
  blinkEyes(o);
  o.visible = !hiddenInDark3D(c.x, c.y); // view3d/world3d.js
}


// ---------------------------------------------------------------------
// SHRIMP AND THE BOSS
// ---------------------------------------------------------------------

// Each shrimp gets a holder; its model is rebuilt when it changes
// kind or state (frozen, buttered, cooked).
function updateCreatures3D() {
  const store = things3D.stores.shrimp || (things3D.stores.shrimp = new Map());
  const seen = new Set();
  for (const shrimp of enemies) {
    let holder = store.get(shrimp);
    if (!holder) {
      holder = group(scene3D.creatures);
      holder.add(makeShadow(11));
      store.set(shrimp, holder);
    }
    seen.add(shrimp);
    const look = shrimp.kind + "/" + shrimp.state + "/" + (shrimp.champion || ""); // (enemies/champions.js)
    if (holder.userData.look !== look) {
      if (holder.userData.model) holder.remove(holder.userData.model);
      holder.userData.model = makeShrimp3D(shrimp); // view3d/creatures3d.js
      holder.userData.look = look;
      holder.add(holder.userData.model);
    }
    const o = holder.userData.model;
    const c = centerOf(shrimp);
    holder.visible = !hiddenInDark3D(c.x, c.y);
    holder.position.set(c.x * PX, 0, c.y * PX);
    if (shrimp.charge === "windup") holder.position.x += (Math.random() - 0.5) * 3 * PX; // trembling
    const last = holder.userData.last || c;
    const dx = c.x - last.x, dy = c.y - last.y;
    holder.userData.last = { x: c.x, y: c.y };
    const turning = holder.userData.heading ?? (shrimp.facing < 0 ? Math.PI : 0);
    const moving = Math.hypot(dx, dy) > 0.2 && Math.hypot(dx, dy) < TILE && shrimp.state !== "frozen" && shrimp.state !== "cooked";
    holder.userData.heading = moving ? turnToward(turning, Math.atan2(dy, dx), 0.2) : turning;
    if (shrimp.hole) holder.userData.heading = Math.atan2(shrimp.hole.dy, shrimp.hole.dx); // an eel always faces out of its hole (enemies/eel.js)
    o.rotation.y = -holder.userData.heading;
    animateShrimp3D(o, shrimp);
    flashModel(o, shrimp.hitFlash > 0 && shrimp.hitFlash % 4 < 2);
  }
  for (const [shrimp, holder] of store) {
    if (seen.has(shrimp)) continue;
    scene3D.creatures.remove(holder);
    forget3D(holder);
    store.delete(shrimp);
  }
}

function updateBoss3D() {
  const holder = scene3D.bossHolder;
  holder.visible = boss.alive;
  if (!boss.alive) return;
  const look = boss.type + (boss.angry ? "/angry" : "");
  if (holder.userData.look !== look) {
    forget3D(holder);
    holder.clear();
    holder.userData.model = makeBoss3D(boss.type, boss.angry); // view3d/creatures3d.js
    holder.userData.look = look;
    holder.add(holder.userData.model, makeShadow(30));
    holder.userData.glow = ball(holder, "#ffd700", 0, 22 * PX, 0, 1, 1, 1, { see: 0.3, own: true });
  }
  const o = holder.userData.model;
  const c = centerOf(boss);
  holder.position.set(c.x * PX, 0, c.y * PX);
  if (boss.state === "windup" && boss.attack === "charge") holder.position.x += (Math.random() - 0.5) * 5 * PX;

  const last = holder.userData.last || c;
  const dx = c.x - last.x, dy = c.y - last.y;
  holder.userData.last = { x: c.x, y: c.y };
  let heading = holder.userData.heading ?? (boss.facing < 0 ? Math.PI : 0);
  if (Math.hypot(dx, dy) > 0.2 && Math.hypot(dx, dy) < TILE) heading = turnToward(heading, Math.atan2(dy, dx), 0.15);
  else if (boss.facing) heading = turnToward(heading, boss.facing < 0 ? Math.PI : 0, 0.05);
  holder.userData.heading = heading;
  o.rotation.y = -heading;
  // Puffing up before spraying bubbles.
  const puff = boss.state === "windup" && boss.attack === "spray" ? 1 + (1 - boss.timer / boss.windup) * 0.15 : 1;
  o.scale.setScalar(puff);
  animateBoss3D(o);
  flashModel(o, boss.hitFlash > 0 && boss.hitFlash % 4 < 2);

  // Glowing: about to summon (gold), or the Queen about to zap (pink).
  const glow = holder.userData.glow;
  const glowing = boss.state === "windup" && ["summon", "babies", "zap"].includes(boss.attack);
  glow.visible = glowing;
  if (glowing) {
    glow.material.color.set(boss.attack === "zap" ? "#f78fe0" : "#ffd700");
    glow.material.opacity = 0.25 + Math.sin(frameCount * 0.4) * 0.12;
    glow.scale.setScalar(44 * PX);
    glow.position.y = (boss.type === "jelly" ? 40 : 22) * PX;
  }
}


// ---------------------------------------------------------------------
// 2D ON TOP: health bars, "!" marks, dizzy stars and floating numbers,
// drawn where each thing is on screen. (From core/draw.js.)
// ---------------------------------------------------------------------

// Where a map spot (and a height in pixels) lands on the screen, or null if it's off screen.
function screenSpot3D(x, y, height = 0) {
  const camera = scene3D.camera;
  const v = new THREE.Vector3(x * PX, height * PX, y * PX);
  if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -camera.near) return null; // behind the camera
  v.project(camera);
  if (v.z > 1 || v.z < -1) return null;
  return { x: (v.x + 1) / 2 * view.width, y: (1 - v.y) / 2 * view.height };
}

// The other way round: the map spot (map pixels) under a point on the
// screen (game pixels), at about shrimp height. For aiming with the mouse
// (input/mouse.js). null if that point looks at the sky.
const MOUSE_AIM_HEIGHT = 8; // pixels above the floor (about the middle of a shrimp)
function mapSpotUnderScreen3D(sx, sy) {
  const camera = scene3D.camera;
  if (!camera) return null;
  const ndcX = (sx / view.width) * 2 - 1, ndcY = 1 - (sy / view.height) * 2;
  const near = new THREE.Vector3(ndcX, ndcY, -1).unproject(camera);
  const far = new THREE.Vector3(ndcX, ndcY, 1).unproject(camera);
  const level = MOUSE_AIM_HEIGHT * PX;
  if (Math.abs(far.y - near.y) < 1e-9) return null;
  const t = (level - near.y) / (far.y - near.y); // how far along the line it crosses that height
  if (t < 0 || t > 1) return null;
  return { x: (near.x + (far.x - near.x) * t) / PX, y: (near.z + (far.z - near.z) * t) / PX };
}

function drawOverlay3D() {
  if (!scene3D.camera) return;
  // Your bubble shield (world/pickups.js): a shimmering ring around you (not in first person: it's all around you).
  if (player.shield > 0 && !usingFirstPerson()) {
    const pc = centerOf(player), spot = screenSpot3D(pc.x, pc.y, 12);
    if (spot) {
      ctx.strokeStyle = "rgba(190, 240, 255, 0.85)";
      ctx.lineWidth = 2;
      strokeCircle(spot.x, spot.y, 26 + Math.sin(frameCount * 0.12) * 1.5);
    }
  }
  const sizeUp = 1.3; // labels are a bit bigger than in the world
  // First person: only label what you can actually see (not things behind walls).
  const seen = thing => !usingFirstPerson() || canSee(player, thing); // shared/collision.js
  for (const shrimp of enemies) {
    const c = centerOf(shrimp);
    if (hiddenInDark3D(c.x, c.y) || !seen(shrimp)) continue;
    if (eelInHole(shrimp)) { // an eel in its hole (enemies/eel.js): only its warning
      const m = holeMouth(shrimp), at = screenSpot3D(m.x, m.y, 34);
      if (at && shrimp.shoot === "aim") drawWarningMark(at.x, at.y, 22);
      continue;
    }
    const big = shrimpDrawScale(shrimp); // enemies/champions.js
    const s = screenSpot3D(c.x, c.y, 26 * big);
    if (!s) continue;
    if (shrimp.state !== "cooked") {
      drawHealthBar(s.x, s.y, 20 * sizeUp, shrimp.hp / shrimp.maxHp, shrimp.state === "buttered" ? "#f4d03f" : undefined);
    }
    if (shrimp.charge === "windup") drawWarningMark(s.x, s.y - 6, 22);
    if (shrimp.kind === "puffer" && shrimp.shoot === "aim") drawWarningMark(s.x, s.y - 6, 22); // enemies/puffer.js
    if (settings.contrast) { // core/settings.js: a bright ring at its feet
      const feet = screenSpot3D(c.x, c.y, 0);
      if (feet) drawContrastRing(feet.x, feet.y, 16 * big, isBadShrimp(shrimp) ? "#ff2d2d" : "#ffe600");
    }
    if (isNoticing(shrimp)) drawWarningMark(s.x, s.y - 6, 22, "#ffd700"); // enemies/notice.js: spotted you!
    if (shrimp.charge === "dazed" || shrimp.stunTime > 0) drawDizzyStars(s.x, s.y - 4, 3, 12, 4, 4, 0.12);
    if (shrimp.state === "normal" && player.butterTime > 0) drawWarningMark(s.x + 14, s.y + 8, 16, "#ffffff"); // scared!
  }
  for (const nest of nests.values()) {
    if (nest.hp >= NEST_HP || !seen({ x: nest.col * TILE, y: nest.row * TILE, size: TILE })) continue;
    const s = screenSpot3D((nest.col + 0.5) * TILE, (nest.row + 0.5) * TILE, 26);
    if (s) drawHealthBar(s.x, s.y, 24 * sizeUp, nest.hp / NEST_HP);
  }
  if (boss.alive && seen(boss)) {
    const c = centerOf(boss);
    const s = screenSpot3D(c.x, c.y, boss.type === "jelly" ? 80 : 60);
    if (s && boss.state === "windup" && boss.attack === "charge") drawWarningMark(s.x, s.y, 36);
    if (s && boss.state === "dazed") drawDizzyStars(s.x, s.y + 6, 5, 30, 7, 6, 0.1);
  }
  const p = centerOf(player);
  const me = usingFirstPerson() ? null : screenSpot3D(p.x, p.y, 34); // (first person: your health is in the corner)
  if (me) drawHealthBar(me.x, me.y, 24 * sizeUp, player.hp / player.maxHp);
  if (usingFirstPerson() && gameState === "playing") drawFirstPersonAim(); // view3d/first-person.js: the crosshair and target

  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  for (const t of floatingTexts) {
    const s = screenSpot3D(t.x, t.y, 24);
    if (!s) continue;
    ctx.globalAlpha = Math.min(1, t.life / 20);
    ctx.strokeStyle = "#000";
    ctx.strokeText(t.text, s.x, s.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}
