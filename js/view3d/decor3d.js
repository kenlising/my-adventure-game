// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D DECORATIONS: little things that make the world prettier. They're
//  only for looks (the game's rules never see them, and you walk
//  right over them).
//    - on the floor: starfish, shells, pebbles and coral, or ice
//      crystals (Ice Cave), or glowing embers (Volcano)
//    - in the air: bubbles drifting up, snowflakes (Ice Cave) or
//      sparks (Volcano), all around you
//  Each kind of thing is drawn all in one go ("instanced"), so even a
//  hundred starfish cost the graphics chip about as much as one.
//  Where they go is worked out from the tile's position (tileNoise), so
//  the same map always looks the same, even when it's rebuilt.
// =====================================================================

const DECOR_CHANCE = 0.09;   // about 1 plain floor tile in 11 gets something
const AIR_COUNT = 45;        // bubbles / snowflakes / sparks around you
const AIR_SPREAD = 9;        // how far around you they float (tiles)

// A number from 0 to 1 that's always the same for the same tile (and k).
function tileNoise(col, row, k = 0) {
  let h = Math.imul(col + 1, 374761393) ^ Math.imul(row + 7, 668265263) ^ Math.imul(k + 3, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Which decorations each theme has.
function decorKinds() {
  if (theme.ground === "ice") return ["crystal", "crystal", "pebble"];
  if (theme.ground === "lava") return ["ember", "pebble", "pebble"];
  return ["starfish", "shell", "pebble", "coral"];
}

// Many copies of one shape, in one go. pieces = [{ x, y, z, sx, sy, sz, ry, rz, color }]
// (positions in tiles, sizes in pixels).
function addInstanced3D(root, geometry, material, pieces) {
  if (!pieces.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, pieces.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const at = new THREE.Vector3(), size = new THREE.Vector3(), color = new THREE.Color();
  pieces.forEach((d, i) => {
    e.set(d.rx || 0, d.ry || 0, d.rz || 0);
    m.compose(at.set(d.x, d.y * PX, d.z), q.setFromEuler(e), size.set(d.sx * PX, d.sy * PX, d.sz * PX));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, color.set(d.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  root.add(mesh);
  return mesh;
}

// Sprinkle decorations over the plain floor (from view3d/world3d.js).
function addDecorations3D(root, spots) {
  const kinds = decorKinds();
  const balls = [], cones = [], rods = [], glowing = [];
  for (const { col, row } of spots) {
    if (tileNoise(col, row) > DECOR_CHANCE) continue;
    const kind = kinds[Math.floor(tileNoise(col, row, 1) * kinds.length)];
    const x = col + 0.2 + tileNoise(col, row, 2) * 0.6;   // somewhere on the tile
    const z = row + 0.2 + tileNoise(col, row, 3) * 0.6;
    const turnAround = tileNoise(col, row, 4) * Math.PI * 2;
    const pick = list => list[Math.floor(tileNoise(col, row, 5) * list.length)];

    if (kind === "starfish") {        // five flat arms
      const color = pick(["#ff8a65", "#ffb74d", "#f06292", "#ffd54f"]);
      for (let i = 0; i < 5; i++) {
        const a = turnAround + (i / 5) * Math.PI * 2;
        cones.push({ x: x + Math.cos(a) * 0.09, y: 1, z: z + Math.sin(a) * 0.09, sx: 1.6, sy: 6, sz: 1,
                     rx: 0, ry: -a, rz: -Math.PI / 2, color });
      }
      balls.push({ x, y: 1, z, sx: 2, sy: 1.2, sz: 2, color });
    } else if (kind === "shell") {    // a little scallop shell
      const color = pick(["#fff3e0", "#ffe0b2", "#f8bbd0"]);
      balls.push({ x, y: 0.5, z, sx: 4, sy: 2.2, sz: 3.4, ry: turnAround, color });
      balls.push({ x: x - Math.cos(turnAround) * 0.1, y: 0.8, z: z + Math.sin(turnAround) * 0.1, sx: 1.2, sy: 1, sz: 1.6, ry: turnAround, color });
    } else if (kind === "pebble") {   // a few round pebbles
      for (let i = 0; i < 3; i++) {
        const shade = pick(["#9e9e9e", "#b0a597", "#8d8478", "#c2b8aa"]);
        const r = 1.3 + tileNoise(col, row, 10 + i) * 1.6;
        balls.push({ x: x + (tileNoise(col, row, 20 + i) - 0.5) * 0.35, y: r * 0.4, z: z + (tileNoise(col, row, 30 + i) - 0.5) * 0.35,
                     sx: r, sy: r * 0.7, sz: r, color: theme.ground === "lava" ? "#4a3a36" : shade });
      }
    } else if (kind === "coral") {    // a little branchy coral
      const color = pick(["#ff6f91", "#ff9671", "#c77dff"]);
      for (let i = 0; i < 4; i++) {
        const lean = (i - 1.5) * 0.35;
        rods.push({ x: x + Math.cos(turnAround) * lean * 0.12, y: 6, z: z + Math.sin(turnAround) * lean * 0.12,
                    sx: 1.3, sy: 9 + (i % 2) * 4, sz: 1.3, rx: lean * Math.sin(turnAround), rz: -lean * Math.cos(turnAround), color });
      }
    } else if (kind === "crystal") {  // pointy ice crystals
      for (let i = 0; i < 3; i++) {
        const h = 6 + tileNoise(col, row, 40 + i) * 8;
        const a = turnAround + i * 2.1;
        cones.push({ x: x + Math.cos(a) * 0.08, y: h / 2, z: z + Math.sin(a) * 0.08, sx: 2.2, sy: h, sz: 2.2,
                     rx: Math.sin(a) * 0.3, rz: -Math.cos(a) * 0.3, color: pick(["#d6f3ff", "#b3e5fc", "#e1f5fe"]) });
      }
    } else if (kind === "ember") {    // glowing hot rocks
      glowing.push({ x, y: 1.5, z, sx: 3, sy: 2, sz: 3, color: pick(["#ff7043", "#ffab40", "#ff5722"]) });
      balls.push({ x: x + 0.12, y: 1.2, z: z - 0.08, sx: 2.6, sy: 1.8, sz: 2.4, color: "#3e2723" });
    }
  }
  const solid = paint("#ffffff");
  addInstanced3D(root, kit.sphere, solid, balls);
  // Tall things (coral, crystals, starfish arms share the cones) would block
  // your view in first person, right at your feet: those hide then (updateWorld3D).
  const tall = [addInstanced3D(root, kit.cone, solid, cones), addInstanced3D(root, kit.cylinder, solid, rods)];
  world3D.tallDecor = tall.filter(Boolean);
  addInstanced3D(root, kit.sphere, paint("#ffffff", { glow: true }), glowing);
}


// ---------------------------------------------------------------------
// IN THE AIR: bubbles, snowflakes or sparks floating around you
// ---------------------------------------------------------------------

function setUpAir3D(parent) {
  const air = new THREE.InstancedMesh(kit.sphere, paint("#ffffff", { glow: true, see: 0.5, own: true }), AIR_COUNT);
  air.frustumCulled = false;
  parent.add(air);
  return air;
}

// Each one has its own spot in the world (so they stay put as you walk
// past), and drifts up (bubbles, sparks) or down (snow), over and over.
function updateAir3D(air) {
  const kind = theme.ground === "ice" ? "snow" : theme.ground === "lava" ? "sparks" : "bubbles";
  const look = { bubbles: ["#f0fbff", 0.7, 2.2], snow: ["#ffffff", 0.9, 1.3], sparks: ["#ffab40", 0.95, 0.9] }[kind];
  air.material.color.set(look[0]);
  air.material.opacity = look[1];
  const c = centerOf(player);
  const px = c.x / TILE, pz = c.y / TILE, span = AIR_SPREAD * 2;
  const m = new THREE.Matrix4();
  for (let i = 0; i < AIR_COUNT; i++) {
    const homeX = tileNoise(i, 1) * span, homeZ = tileNoise(i, 2) * span;
    const x = homeX + span * Math.round((px - homeX) / span); // the copy of this spot nearest to you
    const z = homeZ + span * Math.round((pz - homeZ) / span);
    const speed = 0.003 + tileNoise(i, 3) * 0.004;
    const t = (frameCount * speed + tileNoise(i, 4)) % 1;     // 0 -> 1, over and over
    const height = kind === "snow" ? (1 - t) * 2.2 : t * 2.2;
    const sway = Math.sin(frameCount * 0.03 + i) * 0.15;
    let size = look[2] * (0.6 + tileNoise(i, 5) * 0.8) * (kind === "snow" ? 1 : Math.sin(t * Math.PI) + 0.2) * PX;
    // First person: one right in front of your eyes would look huge, so it fades away.
    if (usingFirstPerson()) size *= clamp((Math.hypot(x - px, z - pz) - 0.8) / 1.2, 0, 1);
    m.makeScale(size, size, size);
    m.setPosition(x + sway, height, z);
    air.setMatrixAt(i, m);
  }
  air.instanceMatrix.needsUpdate = true;
}
