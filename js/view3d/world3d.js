// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D MAP: the floor, the walls and the special tiles (door, key,
//  chest, stairs, urchins, nests, bars, gifts, the cage), in the
//  stage's theme colors.
//
//  Floor tiles and wall blocks are "instanced": one shape drawn many
//  times in one go, which is much faster than a separate shape for
//  each of the ~1500 tiles. The map is only rebuilt when it CHANGES
//  (a door opens, a wall crumbles, the stairs appear, a new stage).
// =====================================================================

const WALL_HEIGHT = 26;   // pixels (a bit taller than you; low enough to see over)

const world3D = {
  root: null,          // everything in the map
  signature: "",       // what the map looked like when it was last built
  animated: [],        // tiles that move (keys spin, eggs pulse): { object, step(object) }
  darkFloor: null,     // dark rooms' floor (it lights up around you)
  darkTiles: [],       // { index, col, row, color } for darkFloor
  kelp: null,          // kelp fronds (they sway)
  kelpSpots: [],
  tallDecor: [],       // coral and crystals (hidden in first person)
};

// What the map looks like, as one string (if it changes, rebuild).
function mapSignature() {
  return theme.name + "|" + settings.lowDetail + "|" + hiddenTiles.size + "|" + darkRooms.length + "|" + cagedAnimal + "|" +
         player.hasCageKey + "|" + map.map(row => row.join("")).join("/");
}

// Called every frame from view3d/scene3d.js.
function updateWorld3D(scene) {
  const signature = mapSignature();
  if (signature !== world3D.signature) {
    world3D.signature = signature;
    buildWorld3D(scene);
  }
  for (const a of world3D.animated) a.step(a.object);
  for (const mesh of world3D.tallDecor) mesh.visible = !usingFirstPerson(); // view3d/decor3d.js
  lightDarkRooms3D();
  swayKelp3D();
}

function buildWorld3D(scene) {
  if (world3D.root) {
    scene.remove(world3D.root);
    forget3D(world3D.root); // view3d/kit3d.js
  }
  const root = group(scene);
  world3D.root = root;
  world3D.animated = [];
  world3D.darkTiles = [];
  world3D.kelpSpots = [];

  const rows = map.length, cols = map[0].length;
  const floors = [], walls = [], rocks = [], darks = [], plainFloor = [];
  const rockColor = "#" + new THREE.Color(theme.wall).multiplyScalar(0.55).getHexString();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const tile = map[row][col];
      const hidden = isHidden(col, row); // world/rooms.js: a secret room looks like rock
      if (tile === "#" || hidden) {
        if (touchesFloor(col, row) && !hidden) walls.push({ col, row, color: theme.wall });
        else rocks.push({ col, row, color: rockColor, height: WALL_HEIGHT * (1.1 + tileNoise(col, row, 26) * 0.8) }); // rugged rock, some higher
        continue;
      }
      if (tile === "C") {
        walls.push({ col, row, color: theme.wall });
        addSpecialTile3D(root, "C", col, row);
        continue;
      }
      const ground = groundAt(col, row); // world/ground.js
      let floor = theme.floor[(row + col) % 2];
      if (ground === "ice") floor = (row + col) % 2 ? "#a9d6ea" : "#b5dff0";
      if (ground === "kelp") floor = "#1f4a3a";
      if (ground === "lava") floor = "#ff7a1a";
      if (ground === "kelp") world3D.kelpSpots.push({ col, row });
      // Floor in corners and narrow corridors is a bit darker (soft shadows: world/decor.js).
      const shade = ground === "lava" ? 1 : Math.max(0.62, 1 - wallsAround(col, row) * 0.06);
      if (tile !== "S") {
        if (inDarkRoom(col, row)) darks.push({ col, row, color: floor });
        else floors.push({ col, row, color: floor, glow: ground === "lava", shade });
      }
      if (tile === "." && !ground && !inDarkRoom(col, row)) plainFloor.push({ col, row });
      if (tile !== "." && tile !== "P" && tile !== "H" && tile !== "V") addSpecialTile3D(root, tile, col, row);
    }
  }

  // Floor: thin tiles with a little gap between them (the dark "grout"
  // underneath shows through), like a stone floor. Lava glows (it isn't lit by the lights).
  const plain = floors.filter(f => !f.glow), lava = floors.filter(f => f.glow);
  addTiles3D(root, plain, 2, -1, paint("#ffffff", { flat: true }), 0.95);
  if (lava.length) addTiles3D(root, lava, 2, -1, paint("#ffffff", { glow: true }), 0.95);
  const grout = "#" + new THREE.Color(theme.floor[0]).multiplyScalar(0.55).getHexString();
  block(root, grout, cols / 2, -1.5 * PX, rows / 2, cols, PX, rows, { flat: true });
  world3D.darkFloor = darks.length ? addTiles3D(root, darks, 2, -1, paint("#ffffff", { flat: true })) : null;
  world3D.darkTiles = darks.map((d, index) => ({ index, col: d.col, row: d.row, color: new THREE.Color(d.color) }));

  // Walls: blocks, with moss, snow or a dark crust on top (the theme's "cap"),
  // and the odd lump of it here and there.
  addTiles3D(root, walls, WALL_HEIGHT, WALL_HEIGHT / 2, paint("#ffffff", { flat: true }));
  addTiles3D(root, rocks, WALL_HEIGHT, WALL_HEIGHT / 2, paint("#ffffff", { flat: true })); // (each has its own height)
  const capDark = "#" + new THREE.Color(theme.cap).multiplyScalar(0.7).getHexString();
  const tops = walls.map(w => ({ ...w, color: theme.cap, top: WALL_HEIGHT }))
    .concat(rocks.map(r => ({ ...r, color: capDark, top: r.height })));
  addTiles3D(root, tops.map(t => ({ ...t, height: 3, y: t.top + 1.5 })), 3, WALL_HEIGHT + 1.5, paint("#ffffff", { flat: true }), 1.02);
  const lumps = [];
  for (const t of tops) {
    if (tileNoise(t.col, t.row, 21) > 0.45) continue;
    lumps.push({ x: t.col + 0.25 + tileNoise(t.col, t.row, 22) * 0.5, y: t.top + 3, z: t.row + 0.25 + tileNoise(t.col, t.row, 23) * 0.5,
                 sx: 6 + tileNoise(t.col, t.row, 24) * 5, sy: 3, sz: 5 + tileNoise(t.col, t.row, 25) * 5, color: theme.lump });
  }
  // (Low detail 3D: no lumps, floor decorations or scenery: core/settings.js.)
  if (settings.lowDetail) lumps.length = 0;
  if (theme.ground === "lava") addInstanced3D(root, kit.sphere, paint("#ffffff", { glow: true }), // glowing embers on the volcano's walls
    lumps.map(l => ({ ...l, sx: 2.5, sy: 1.5, sz: 2.5 })));
  else addInstanced3D(root, kit.sphere, paint("#ffffff", { flat: true }), lumps); // view3d/decor3d.js

  // Little things on the floor, to make it pretty (view3d/decor3d.js).
  if (settings.lowDetail) world3D.tallDecor = [];
  else addDecorations3D(root, plainFloor);

  // Past the map's edge: the sea floor, with rock spires, ice, kelp or
  // smoking peaks standing on it (view3d/sky3d.js).
  const seabed = "#" + new THREE.Color(theme.floor[0]).multiplyScalar(0.7).getHexString();
  block(root, seabed, cols / 2, -2.5 * PX, rows / 2, cols + 120, PX, rows + 120, { flat: true });
  if (!settings.lowDetail) addScenery3D(root, cols, rows);

  // Kelp fronds: three tall swaying blades on each kelp tile.
  world3D.kelp = null;
  if (world3D.kelpSpots.length) {
    const fronds = new THREE.InstancedMesh(kit.cone, paint("#2ea057", { see: 0.85 }), world3D.kelpSpots.length * 3);
    root.add(fronds);
    world3D.kelp = fronds;
  }
}

// Many same-shaped boxes in one go: tiles = [{ col, row, color, shade }].
// size = how much of the tile each one covers (1 = all of it).
function addTiles3D(root, tiles, height, y, material, size = 1) {
  if (!tiles.length) return null;
  const mesh = new THREE.InstancedMesh(kit.box, material, tiles.length);
  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  tiles.forEach((t, i) => {
    const h = t.height || height;                      // (rocks have their own height...)
    const middle = t.y !== undefined ? t.y : t.height ? h / 2 : y; // (...and stand on the ground)
    m.makeScale(size, h * PX, size);
    m.setPosition(t.col + 0.5, middle * PX, t.row + 0.5);
    mesh.setMatrixAt(i, m);
    const shade = (0.93 + tileNoise(t.col, t.row, 7) * 0.12) * (t.shade || 1); // a tiny bit lighter or darker
    mesh.setColorAt(i, color.set(t.color).multiplyScalar(shade));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  root.add(mesh);
  return mesh;
}

// Dark rooms: black, except the floor near you (world/rooms-draw.js does
// the same in 2D).
function lightDarkRooms3D() {
  const mesh = world3D.darkFloor;
  if (!mesh) return;
  const p = centerOf(player);
  const black = new THREE.Color("#000000"), lit = new THREE.Color();
  for (const t of world3D.darkTiles) {
    const d = Math.hypot((t.col + 0.5) * TILE - p.x, (t.row + 0.5) * TILE - p.y);
    const light = clamp(1 - (d - DARK_LIGHT * 0.55) / (DARK_LIGHT * 0.45), 0.04, 1);
    mesh.setColorAt(t.index, lit.copy(black).lerp(t.color, light));
  }
  mesh.instanceColor.needsUpdate = true;
}

// Is a spot hidden in a dark room's darkness? (Things there aren't drawn.)
function hiddenInDark3D(x, y) {
  const col = Math.floor(x / TILE), row = Math.floor(y / TILE);
  if (!inDarkRoom(col, row)) return false;
  const p = centerOf(player);
  return Math.hypot(x - p.x, y - p.y) > DARK_LIGHT;
}

function swayKelp3D() {
  const fronds = world3D.kelp;
  if (!fronds) return;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const s = new THREE.Vector3(2 * PX, 30 * PX, 2 * PX), at = new THREE.Vector3();
  const eyes = usingFirstPerson(), me = centerOf(player);
  let i = 0;
  for (const { col, row } of world3D.kelpSpots) {
    for (let k = 0; k < 3; k++) {
      const sway = Math.sin(frameCount * 0.04 + col + row + k) * 0.18;
      e.set(sway, 0, sway * 0.6);
      at.set(col + 0.2 + k * 0.3, 15 * PX, row + 0.25 + ((k * 7) % 3) * 0.25);
      // First person: a frond right in front of your eyes would block the view, so it shrinks away.
      const near = eyes ? clamp((Math.hypot(at.x - me.x * PX, at.z - me.y * PX) - 0.5) / 0.8, 0, 1) : 1;
      s.set(2 * PX * near, 30 * PX * near, 2 * PX * near);
      m.compose(at, q.setFromEuler(e), s);
      fronds.setMatrixAt(i++, m);
    }
  }
  fronds.instanceMatrix.needsUpdate = true;
}


// ---------------------------------------------------------------------
// SPECIAL TILES
// ---------------------------------------------------------------------

function addSpecialTile3D(root, tile, col, row) {
  const outer = model();
  outer.position.set(col + 0.5, 0, row + 0.5);
  const p = outer.userData.body;
  const spin = (speed, bob) => world3D.animated.push({ object: outer, step: o => {
    o.userData.body.rotation.y = frameCount * speed;
    o.userData.body.position.y = (Math.sin(frameCount * 0.08) * bob) * PX;
  } });

  if (tile === "D") {                       // locked wooden door
    block(p, "#8b5a2b", 0, WALL_HEIGHT / 2, 0, 30, WALL_HEIGHT, 26, { flat: true });
    block(p, "#5d3a1a", 0, WALL_HEIGHT / 2, 0, 31, 3, 27, { flat: true });
    block(p, "#ffd700", 0, 12, 13.5, 4, 6, 1);
    block(p, "#ffd700", 0, 12, -13.5, 4, 6, 1);
  } else if (tile === "K" || tile === "J") { // a key (gold, or the cage key in silver)
    const key = group(p);
    key.position.y = 12;
    const metal = tile === "K" ? "#ffd700" : "#d0d6dc";
    const loop = new THREE.Mesh(new THREE.TorusGeometry(4, 1.5, 8, 16), paint(metal));
    loop.position.x = -6;
    key.add(loop);
    block(key, metal, 3, 0, 0, 13, 2.6, 2.6);
    block(key, metal, 7, -2.5, 0, 2.5, 4, 2.4);
    spin(0.05, 3);
  } else if (tile === "T") {                // treasure chest
    block(p, "#c0392b", 0, 8, 0, 24, 16, 18, { flat: true });
    block(p, "#a93226", 0, 18, 0, 25, 5, 19, { flat: true });
    block(p, "#ffd700", 0, 10, 0, 25, 3, 19);
    block(p, "#ffd700", 12.6, 12, 0, 1, 5, 4);
  } else if (tile === "O") {                // opened chest
    block(p, "#c0392b", 0, 8, 0, 24, 16, 18, { flat: true });
    block(p, "#f7dc6f", 0, 15.5, 0, 22, 1, 16, { glow: true });
    turn(block(p, "#a93226", -12, 24, 0, 4, 18, 19, { flat: true }), 0, 0, 0.3);
  } else if (tile === "S") {                // stairs down into the dark
    block(p, "#1a1a1a", 0, -12, 0, 32, 24, 32, { flat: true });
    ["#bdc3c7", "#95a5a6", "#707b7c", "#4d5656", "#2c3333"].forEach((shade, i) => {
      block(p, shade, 0, -2 - i * 4, -12 + i * 6, 28, 4, 6, { flat: true });
    });
    const glow = rod(p, "#ffd700", 0, 1, 0, 17, 2, { see: 0.35, glow: true, own: true });
    world3D.animated.push({ object: glow, step: o => { o.material.opacity = 0.2 + Math.sin(frameCount * 0.1) * 0.12; } });
  } else if (tile === "U") {                // sea urchin: a spiky ball
    ball(p, "#3d1f4f", 0, 9, 0, 8, 7, 8);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, tilt = (i % 2 ? 0.5 : 1.1);
      const s = spike(p, "#5b2c6f", Math.cos(a) * 7 * Math.sin(tilt), 9 + Math.cos(tilt) * 7, Math.sin(a) * 7 * Math.sin(tilt), 1.3, 8, { flat: true });
      s.quaternion.setFromUnitVectors(UP_3D, new THREE.Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)));
    }
    world3D.animated.push({ object: outer, step: o => { o.userData.body.rotation.y = frameCount * 0.01; } });
  } else if (tile === "N") {                // shrimp nest: a sandy mound with pink eggs
    ball(p, "#b08a5a", 0, 4, 0, 14, 9, 12, { flat: true });
    ball(p, "#4a3520", -6, 9, 4, 2.5, 2, 2.5);
    const eggs = group(p);
    for (const [x, z] of [[-1, -4], [4, -2], [-4, 3]]) ball(eggs, "#ff9fb0", x, 12, z, 3, 2.5, 3);
    world3D.animated.push({ object: eggs, step: o => {
      const nest = nests.get(row + "," + col);
      const soon = nest ? 1 - nest.hatchTimer / NEST_HATCH_TIME : 0;
      o.scale.setScalar(1 + Math.sin(frameCount * (0.1 + soon * 0.3)) * 0.15);
    } });
  } else if (tile === "C") {                // cracked wall: dark cracks on its sides
    for (const side of [1, -1]) {
      turn(block(p, "#000000", 2, WALL_HEIGHT * 0.55, side * 16.2, 2, 18, 0.5), 0, 0, 0.6);
      turn(block(p, "#000000", side * 16.2, WALL_HEIGHT * 0.45, -2, 0.5, 16, 2), 0.5, 0, 0);
      turn(block(p, "#000000", -3, WALL_HEIGHT + 0.2, side * 4, 14, 0.5, 1.6), 0, 0.8 * side, 0);
    }
  } else if (tile === "B") {                // iron bars over a trap room's exit
    for (let i = -2; i <= 2; i++) {
      rod(p, "#9aa3ab", i * 6, WALL_HEIGHT / 2, 0, 1.3, WALL_HEIGHT);
      rod(p, "#9aa3ab", 0, WALL_HEIGHT / 2, i * 6, 1.3, WALL_HEIGHT);
    }
    block(p, "#7f8c8d", 0, WALL_HEIGHT, 0, 30, 2, 30, { flat: true });
  } else if (tile === "G") {                // a secret gift
    block(p, "#ff6fb5", 0, 8, 0, 18, 16, 18, { flat: true });
    block(p, "#ffd700", 0, 8, 0, 19, 16.5, 4);
    block(p, "#ffd700", 0, 8, 0, 4, 16.5, 19);
    ball(p, "#ffd700", 0, 18, 0, 4, 2.5, 4);
    spin(0.02, 1.5);
  } else if (tile === "Z") {                // the cage, with an animal inside
    block(p, "#c9a54a", 0, 1.5, 0, 28, 3, 28);
    for (let i = -2; i <= 2; i++) {
      for (const side of [1, -1]) {
        rod(p, "#a1887f", i * 6.5, 14, side * 14, 1.1, 28);
        rod(p, "#a1887f", side * 14, 14, i * 6.5, 1.1, 28);
      }
    }
    block(p, "#8d6e63", 0, 28, 0, 30, 2.5, 30, { flat: true });
    if (cagedAnimal) {
      const inside = makeAnimal3D(cagedAnimal); // view3d/animals3d.js
      inside.scale.setScalar(0.8);
      inside.rotation.y = -Math.PI / 2;
      outer.add(inside);
      world3D.animated.push({ object: inside, step: o => {
        o.position.y = Math.abs(Math.sin(frameCount * 0.12)) * 3 * PX; // hopping: let me out!
        blinkEyes(o); // view3d/animals3d.js
      } });
    }
    if (!player.hasCageKey) block(p, "#ffd700", 0, 10, 15, 8, 7, 2); // padlock
  }
  if (tile !== "S" && tile !== "C") cartoonize(p, 0.8); // view3d/kit3d.js: cartoon outlines (not on holes and cracks)
  root.add(outer);
}
