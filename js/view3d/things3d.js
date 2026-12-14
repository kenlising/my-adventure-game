// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D SMALL THINGS: items to pick up, ice cubes, fire breath, bubbles,
//  baby jellyfish, the orca's waves, sparkles and rings, the bosses'
//  warning zones, your aiming arrow and the octopus's tentacle.
//
//  The rules announce these things in their lists (pickups, iceShots,
//  flames, bubbles, waves, particles, rings); this file just keeps one 3D
//  object for each thing in a list (syncObjects), and moves it to match.
// =====================================================================

const MAX_PARTICLES_3D = 600;

const things3D = {
  root: null,
  stores: {},           // list name -> Map(thing -> 3D object)
  particles: null,      // all sparkles, drawn in one go
  aim: null,            // your aiming arrow
  tentacle: null,       // the octopus's gobbling tentacle
  warnings: null,       // the boss's danger zones
};

function setUpThings3D(scene) {
  things3D.root = group(scene);
  const particles = new THREE.InstancedMesh(kit.box, paint("#ffffff", { glow: true }), MAX_PARTICLES_3D);
  particles.count = 0;
  particles.frustumCulled = false;
  things3D.root.add(particles);
  things3D.particles = particles;
  things3D.aim = makeAimArrow3D();
  things3D.tentacle = makeTentacle3D();
  things3D.warnings = makeBossWarnings3D();
  things3D.air = setUpAir3D(things3D.root); // view3d/decor3d.js: bubbles, snow or sparks
}

// Keep one 3D object for each thing in a list.
function syncObjects(name, things, make, update) {
  const store = things3D.stores[name] || (things3D.stores[name] = new Map());
  const seen = new Set();
  for (const thing of things) {
    let object = store.get(thing);
    if (!object) {
      object = make(thing);
      store.set(thing, object);
      things3D.root.add(object);
    }
    seen.add(thing);
    update(object, thing);
  }
  for (const [thing, object] of store) {
    if (seen.has(thing)) continue;
    things3D.root.remove(object);
    forget3D(object);
    store.delete(thing);
  }
}

// Called every frame from view3d/scene3d.js.
function updateThings3D() {
  syncObjects("pickups", pickups.filter(item => item.onMap), makePickup3D, (o, item) => {
    const c = centerOf(item);
    placeAt(o, c.x, c.y);
    o.userData.body.position.y = (8 + Math.sin(frameCount * 0.08 + c.x) * 2) * PX; // bobbing
    o.userData.body.rotation.y = frameCount * 0.03;
    o.visible = !hiddenInDark3D(c.x, c.y);
  });
  syncObjects("snacks", snacks, makeSnack3D, (o, snack) => { // world/snacks.js
    const c = centerOf(snack);
    placeAt(o, c.x, c.y);
    o.userData.body.position.y = (7 + Math.sin(frameCount * 0.1 + c.x) * 1.5) * PX;
    o.userData.body.rotation.y = frameCount * 0.04;
    o.visible = !snackHidden(snack) && !hiddenInDark3D(c.x, c.y);
  });
  syncObjects("ice", iceShots, () => {
    const o = model();
    block(o.userData.body, "#aee6ff", 0, 0, 0, 10, 10, 10, { see: 0.85 });
    return o;
  }, (o, shot) => {
    const c = centerOf(shot);
    placeAt(o, c.x, c.y, 10);
    o.rotation.set(shot.spin, shot.spin * 0.7, 0);
  });
  syncObjects("flames", flames, () => {
    const o = model();
    ball(o.userData.body, "#fff176", 0, 0, 0, 1, 1, 1, { glow: true, see: 1, own: true });
    return o;
  }, (o, f) => {
    const t = f.life / FLAME_LIFE; // 1 = brand new, 0 = about to vanish
    const c = centerOf(f);
    placeAt(o, c.x, c.y, 10 + (1 - t) * 6);
    const mesh = o.userData.body.children[0];
    mesh.scale.setScalar(4 + (1 - t) * 6);
    mesh.material.color.set(t > 0.66 ? "#fff176" : t > 0.33 ? "#ff9800" : "#e53935");
    mesh.material.opacity = t;
  });
  syncObjects("bubbles", bubbles, makeBubble3D, (o, b) => {
    const c = centerOf(b);
    placeAt(o, c.x, c.y, b.jelly ? 8 : 10);
    if (b.jelly) o.userData.body.rotation.y = frameCount * 0.05;
    if (o.userData.spike) o.userData.body.rotation.y = -Math.atan2(b.dy, b.dx); // pointing the way it flies
    if (o.userData.friendly !== b.friendly) { // the turtle sent it back: it changes color
      o.userData.bubble.material = paint(b.friendly ? "#f7dc6f" : "#aadcff", { see: b.friendly ? 0.6 : 0.5 });
      o.userData.friendly = b.friendly;
    }
    o.visible = !hiddenInDark3D(c.x, c.y);
  });
  syncObjects("waves", waves, makeWave3D, (o, w) => {
    placeAt(o, w.x, w.y);
    faceDirection(o, w.dx, w.dy);
    o.userData.water.material.opacity = Math.min(1, w.life / 12) * 0.75;
  });
  syncObjects("rings", rings, () => part(null, kit.ring, paint("#ffffff", { glow: true, see: 1, own: true }), 0, 0, 0, 1), (o, r) => {
    const grown = 1 - r.life / RING_TIME;
    o.position.set(r.x * PX, 4 * PX, r.y * PX);
    o.scale.setScalar(Math.max(0.01, r.radius * grown * PX));
    o.material.color.set(r.color);
    o.material.opacity = r.life / RING_TIME;
  });
  updateParticles3D();
  updateAir3D(things3D.air);
  updateAimArrow3D();
  updateTentacle3D();
  updateBossWarnings3D();
}

function makePickup3D(item) {
  const o = model();
  const p = o.userData.body;
  if (item.type === "ice") {
    block(p, "#aee6ff", -3, 0, -2, 8, 8, 8, { see: 0.85 });
    block(p, "#d6f1ff", 3, 0, 2, 7, 7, 7, { see: 0.85 });
    turn(block(p, "#aee6ff", 0, 6, 0, 6, 6, 6, { see: 0.85 }), 0.4, 0.5, 0);
  } else if (item.type === "shield") { // a shimmering bubble with a shield in it
    ball(p, "#9be7ff", 0, 0, 0, 9, 9, 9, { see: 0.35 });
    block(p, "#5dade2", 0, 0, 0, 7, 8, 2);
    ball(p, "#ffffff", -3, 4, -3, 2, 1.2, 1.2);
  } else if (item.type === "chili") {
    turn(ball(p, "#ff3b1f", 0, 2, 0, 9, 3.5, 3.5), 0, 0, 0.35);
    turn(ball(p, "#ff3b1f", -7, -1, 0, 3, 2.5, 2.5), 0, 0, 0.8);
    turn(rod(p, "#27ae60", 9, 6, 0, 1.2, 5), 0, 0, -0.6);
  } else {
    rod(p, "#ecf0f1", 0, -3, 0, 10, 1.5);
    block(p, "#f7dc6f", 0, 1.5, 0, 12, 7, 8);
    block(p, "#fff3b0", 0, 5.2, 0, 11, 0.6, 7);
  }
  cartoonize(p, 0.7);
  o.add(makeShadow(8));
  return o;
}

// A little fish snack (world/snacks.js): a plump blue fish with a tail.
function makeSnack3D() {
  const o = model();
  const p = o.userData.body;
  ball(p, "#85c1e9", 1, 0, 0, 8, 5, 4.5);
  ball(p, "#d6eaf8", 2, -1.8, 0, 5.5, 2.5, 3.5);
  turn(ball(p, "#5dade2", -8, 0, 0, 1.5, 5, 3.5), 0, 0, 0);
  turn(ball(p, "#5dade2", 0, 4.5, 0, 3.5, 2.2, 0.8), 0, 0, -0.3); // back fin
  for (const side of [1, -1]) {                                     // eyes, on the sides of its head
    ball(p, "#ffffff", 5.5, 1.3, side * 3.4, 1.5, 1.5, 0.7);
    ball(p, "#111111", 5.9, 1.3, side * 3.8, 0.9, 0.9, 0.5);
  }
  cartoonize(p, 0.6);
  o.add(makeShadow(7));
  return o;
}

function makeBubble3D(b) {
  const o = model();
  const p = o.userData.body;
  if (b.spike) { // a pufferfish spike (enemies/puffer.js)
    o.userData.bubble = ball(p, b.friendly ? "#f7dc6f" : "#d9a640", 0, 0, 0, 5, 2, 2);
    o.userData.friendly = b.friendly;
    o.userData.spike = true;
    return o;
  }
  if (b.jelly) { // a baby jellyfish
    ball(p, "#f78fe0", 0, 4, 0, 7, 5, 7, { see: 0.85 });
    for (const [x, z] of [[-3, 0], [2, 3], [2, -3]]) rod(p, "#ff8fd8", x, -2, z, 0.8, 9);
    return o;
  }
  o.userData.bubble = ball(p, b.friendly ? "#f7dc6f" : "#aadcff", 0, 0, 0, 6, 6, 6, { see: b.friendly ? 0.6 : 0.5 });
  o.userData.friendly = b.friendly;
  ball(p, "#ffffff", -2, 2.5, -2, 1.5);
  return o;
}

// The orca's wave: a curved wall of water with white foam on top.
let waveShapes = null;
function makeWave3D() {
  if (!waveShapes) {
    const arc = [Math.PI / 2 - 0.9, 1.8];
    waveShapes = {
      water: new THREE.CylinderGeometry(WAVE_RADIUS, WAVE_RADIUS, 18, 16, 1, true, ...arc).translate(-WAVE_RADIUS, 9, 0),
      foam: new THREE.CylinderGeometry(WAVE_RADIUS + 1, WAVE_RADIUS + 1, 4, 16, 1, true, ...arc).translate(-WAVE_RADIUS + 3, 18, 0),
    };
  }
  const o = model();
  const water = new THREE.Mesh(waveShapes.water, paint("#5aaae6", { see: 0.75, own: true }));
  water.material.side = THREE.DoubleSide;
  const foam = new THREE.Mesh(waveShapes.foam, paint("#ffffff", { flat: true }));
  water.userData.sharedShape = foam.userData.sharedShape = true; // every wave uses these shapes
  o.userData.body.add(water, foam);
  o.userData.water = water;
  return o;
}

// Sparkles: little glowing cubes that rise and shrink as they fade.
function updateParticles3D() {
  const mesh = things3D.particles;
  const m = new THREE.Matrix4(), color = new THREE.Color();
  const count = Math.min(particles.length, MAX_PARTICLES_3D);
  for (let i = 0; i < count; i++) {
    const p = particles[i];
    const left = p.life / p.maxLife;
    const size = p.size * (0.4 + left * 0.6) * PX;
    m.makeScale(size, size, size);
    m.setPosition(p.x * PX, (8 + (1 - left) * 14) * PX, p.y * PX);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, color.set(p.color));
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

// Aiming a skill (or flicking an ice cube): glowing dashes along the floor.
function makeAimArrow3D() {
  const arrow = group(things3D.root);
  const material = paint("#aee6ff", { glow: true, see: 0.8, own: true });
  for (let i = 0; i < 6; i++) block(arrow, material, 0, 0, 0, 1, 1, 1);
  const head = spike(arrow, material, 0, 0, 0, 1, 1);
  arrow.userData = { material, head };
  return arrow;
}

function updateAimArrow3D() {
  const arrow = things3D.aim;
  const reach = player.aiming ? animal().aimReach : player.throwAiming ? ICE_AIM_REACH : 0;
  arrow.visible = reach > 0;
  if (!reach) return;
  const c = centerOf(player);
  const len = Math.hypot(player.aimX, player.aimY) || 1;
  const dx = player.aimX / len, dy = player.aimY / len;
  arrow.userData.material.opacity = 0.6 + Math.sin(frameCount * 0.25) * 0.3;
  const dashes = arrow.children.filter(o => o !== arrow.userData.head);
  dashes.forEach((dash, i) => {
    const t = 16 + (i + 0.5) * ((reach - 16) / dashes.length);
    dash.position.set((c.x + dx * t) * PX, 3 * PX, (c.y + dy * t) * PX);
    dash.scale.set(((reach - 16) / dashes.length) * 0.6 * PX, 2 * PX, 4 * PX);
    dash.rotation.set(0, -Math.atan2(dy, dx), 0);
  });
  const head = arrow.userData.head;
  head.position.set((c.x + dx * (reach + 6)) * PX, 3 * PX, (c.y + dy * (reach + 6)) * PX);
  head.scale.set(9 * PX, 14 * PX, 9 * PX);
  head.quaternion.setFromUnitVectors(UP_3D, new THREE.Vector3(dx, 0, dy));
}

// The octopus's tentacle shooting out to what it's gobbling (and back).
function makeTentacle3D() {
  const t = group(things3D.root);
  t.userData.arm = rod(t, "#8e44ad", 0, 0, 0, 2.2 * PX, 1);
  t.userData.tip = ball(t, "#d2b4de", 0, 0, 0, 3.5 * PX);
  return t;
}

function updateTentacle3D() {
  const t = things3D.tentacle;
  const g = player.gobble;
  t.visible = !!(g && player.skillTime > 0 && player.animal === "octopus");
  if (!t.visible) return;
  const c = centerOf(player);
  const half = GOBBLE_TIME / 2;
  const reach = player.skillTime > half ? (GOBBLE_TIME - player.skillTime) / half : player.skillTime / half;
  const from = mapTo3D(c.x, c.y, 8);
  const to = mapTo3D(c.x + (g.x - c.x) * reach, c.y + (g.y - c.y) * reach, 8);
  rodBetween(t.userData.arm, from, to);
  t.userData.tip.position.set(to.x, to.y, to.z);
}

// The boss's warnings: danger zones that fill up before an attack lands.
function makeBossWarnings3D() {
  const w = group(things3D.root);
  const own = color => paint(color, { glow: true, see: 0.3, own: true });
  w.userData = {
    zone: part(w, kit.disc, own("#ff3232"), 0, 0, 0, 1),
    zoneEdge: part(w, kit.thinRing, own("#ff3232"), 0, 0, 0, 1),
    sweeps: [0, 1, 2].map(() => rod(w, own("#f78fe0"), 0, 0, 0, 1, 1)),
    shock: part(w, kit.ring, own("#ffffff"), 0, 0, 0, 1),      // after a slam or zap
    crushShock: part(w, kit.ring, own("#ffffff"), 0, 0, 0, 1), // after a claw crush
  };
  return w;
}

function updateBossWarnings3D() {
  const { zone, zoneEdge, sweeps, shock, crushShock } = things3D.warnings.userData;
  zone.visible = zoneEdge.visible = false;
  sweeps.forEach(s => { s.visible = false; });
  const c = centerOf(boss);

  // The shockwave rings spreading out after a slam, zap or crush.
  const showShock = (ring, frames, x, y, radius, start, grow, color) => {
    ring.visible = frames > 0;
    if (!ring.visible) return;
    const spread = 1 - frames / 20;
    ring.position.set(x * PX, 5 * PX, y * PX);
    ring.scale.setScalar(radius * (start + spread * grow) * PX);
    ring.material.color.set(color);
    ring.material.opacity = 1 - spread;
  };
  showShock(shock, boss.slamRing, c.x, c.y, boss.type === "jelly" ? ZAP_RADIUS : BOSS_SLAM_RADIUS, 0.4, 0.8,
            boss.type === "jelly" ? "#f78fe0" : "#ffffff");
  showShock(crushShock, boss.crushRing, boss.crushX, boss.crushY, CRUSH_RADIUS, 0.6, 0.6, "#ffffff");
  if (!boss.alive) return;
  const winding = boss.state === "windup";
  const fill = winding ? 1 - boss.timer / boss.windup : 0;

  const showZone = (x, y, radius, color, see) => {
    zone.visible = zoneEdge.visible = true;
    zone.position.set(x * PX, 3 * PX, y * PX);
    zoneEdge.position.set(x * PX, 3.5 * PX, y * PX);
    zone.scale.setScalar(radius * PX);
    zoneEdge.scale.setScalar(radius * PX);
    zone.material.color.set(color);
    zoneEdge.material.color.set(color);
    zone.material.opacity = see;
    zoneEdge.material.opacity = 0.85;
  };
  if (winding && (boss.attack === "slam" || boss.attack === "zap")) {
    showZone(c.x, c.y, boss.attack === "zap" ? ZAP_RADIUS : BOSS_SLAM_RADIUS,
             boss.attack === "zap" ? "#f78fe0" : "#ff3232", 0.1 + fill * 0.25);
  }
  if (winding && boss.attack === "crush") showZone(boss.crushX, boss.crushY, CRUSH_RADIUS, "#ff2828", 0.15 + fill * 0.35);

  const sweeping = boss.state === "sweeping";
  if ((winding && boss.attack === "sweep") || sweeping) {
    sweepLines().forEach((line, i) => { // boss/boss.js
      const s = sweeps[i];
      if (!s) return;
      s.visible = true;
      s.scale.x = s.scale.z = (sweeping ? 5 : 3) * PX;
      rodBetween(s, mapTo3D(line.x1, line.y1, 6), mapTo3D(line.x2, line.y2, 6));
      s.material.opacity = sweeping ? 0.9 : 0.15 + fill * 0.3;
    });
  }
}
