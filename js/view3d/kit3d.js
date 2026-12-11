// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D KIT: the "modelling clay" every 3D model is built from: balls,
//  boxes, rods, cones and flat discs. No model files at all, so the
//  download stays tiny and new animals are easy to add.
//
//  SIZES: models are built in game pixels (like the 2D drawings: an
//  animal is about 24 tall), standing on the ground (y = 0), facing
//  right (+x). model() scales them down to 3D units, where 1 unit = 1
//  tile. In 3D, the map's x stays x and the map's y becomes z.
//
//  LOOK: animals use smooth shading (soft and cute); scenery uses flat
//  shading (a toy-like, low-poly look). Shapes of the same color share
//  one material, which keeps phones fast.
//  (THREE only exists once 3D is switched on: view3d/view-mode.js.)
// =====================================================================

const PX = 1 / TILE; // one game pixel, in 3D units

let kit = null; // shared shapes and materials (made by makeKit, once THREE has loaded)

function makeKit() {
  kit = {
    sphere: new THREE.SphereGeometry(1, 16, 12),
    box: new THREE.BoxGeometry(1, 1, 1),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 10),
    cone: new THREE.ConeGeometry(1, 1, 10),
    disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), // lying flat on the ground
    ring: new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2),
    thinRing: new THREE.RingGeometry(0.97, 1, 48).rotateX(-Math.PI / 2), // a danger zone's edge
    smile: new THREE.TorusGeometry(1.5, 0.35, 6, 14, Math.PI), // half a ring: a little smile
    materials: new Map(),
  };
  // Cartoon shading: 3 flat steps of light instead of a smooth blend.
  kit.tones = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  kit.tones.minFilter = kit.tones.magFilter = THREE.NearestFilter;
  kit.tones.needsUpdate = true;
  // Cartoon outlines: dark "ink" drawn on the inside of a slightly bigger copy.
  kit.materials.set("ink", new THREE.MeshBasicMaterial({ color: "#1d1a2b", side: THREE.BackSide }));
}

// A material for a color. Options:
//   flat: true    flat shading (scenery)
//   see: 0.5      see-through (0 = invisible, 1 = solid)
//   glow: true    glows by itself (not lit by the lights): fire, lava, warnings
//   toon: true    cartoon shading (3 flat steps of light: the animals)
//   own: true     not shared, so it can fade on its own
function paint(color, options = {}) {
  const key = color + "|" + (options.flat ? "f" : "") + (options.see ?? "") + (options.glow ? "g" : "") + (options.toon ? "t" : "");
  if (!options.own && kit.materials.has(key)) return kit.materials.get(key);
  const settings = { color };
  if (options.see !== undefined) {
    settings.transparent = true;
    settings.opacity = options.see;
    settings.depthWrite = false; // see-through things don't hide what's behind them
  }
  let material;
  if (options.glow) material = new THREE.MeshBasicMaterial(settings);
  else if (options.toon) material = new THREE.MeshToonMaterial(Object.assign(settings, { gradientMap: kit.tones }));
  else material = new THREE.MeshLambertMaterial(Object.assign(settings, { flatShading: !!options.flat }));
  if (!options.own) kit.materials.set(key, material);
  return material;
}

// A new empty group (a "holder" that parts are added to).
function group(parent) {
  const g = new THREE.Group();
  if (parent) parent.add(g);
  return g;
}

// One shape, added to parent. Sizes: sx, sy, sz (the shape is 1 big, then stretched).
function part(parent, geometry, color, x, y, z, sx, sy = sx, sz = sx, options) {
  const material = typeof color === "string" ? paint(color, options) : color;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  if (parent) parent.add(mesh);
  return mesh;
}

// The shapes. r = radius (half the size), all in game pixels.
const ball = (parent, color, x, y, z, rx, ry = rx, rz = rx, options) =>
  part(parent, kit.sphere, color, x, y, z, rx, ry, rz, options);
const block = (parent, color, x, y, z, w, h, d, options) =>
  part(parent, kit.box, color, x, y, z, w, h, d, options);
const rod = (parent, color, x, y, z, r, length, options) => // standing up
  part(parent, kit.cylinder, color, x, y, z, r, length, r, options);
const spike = (parent, color, x, y, z, r, height, options) => // pointing up
  part(parent, kit.cone, color, x, y, z, r, height, r, options);

// A smooth round shape made by spinning an outline around (like a pot on a
// potter's wheel). profile = [[radius, height], ...] from the bottom up, in
// pixels. phiStart / phiLength (optional) = only part of the way round
// (+x, the front, is at PI / 2), for markings like a white tummy.
function lathe(parent, color, profile, phiStart = 0, phiLength = Math.PI * 2, options) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 28, phiStart, phiLength),
                              typeof color === "string" ? paint(color, options) : color);
  if (phiLength < Math.PI * 2) mesh.material.side = THREE.FrontSide;
  if (parent) parent.add(mesh);
  return mesh;
}

// How wide a profile is at a height (for putting things on its surface).
function profileRadius(profile, y) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
    if (y <= y1) return r0 + (r1 - r0) * ((y - y0) / (y1 - y0 || 1));
  }
  return 0;
}

// Turn a shape (angles in radians) and hand it back.
function turn(mesh, x, y, z) {
  mesh.rotation.set(x, y, z);
  return mesh;
}

// A rod from point a to point b ({ x, y, z } in the parent's units).
function rodBetween(mesh, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const length = Math.hypot(dx, dy, dz) || 0.0001;
  mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  mesh.scale.y = length;
  mesh.quaternion.setFromUnitVectors(UP_3D, new THREE.Vector3(dx / length, dy / length, dz / length));
  return mesh;
}
let UP_3D = null; // (0, 1, 0), made in setUp3D

// A model: an outer holder in 3D units (place and turn it on the map),
// and an inner "body" in game pixels (build the animal in it).
function model() {
  const outer = group();
  const body = group(outer);
  body.scale.setScalar(PX);
  outer.userData.body = body;
  return outer;
}

// Where a map spot (game pixels) is in 3D.
function mapTo3D(px, py, height = 0) {
  return { x: px * PX, y: height * PX, z: py * PX };
}

// Put a model at a thing's middle, on the ground (or "height" pixels up).
function placeAt(object, x, y, height = 0) {
  object.position.set(x * PX, height * PX, y * PX);
}

// Face a direction on the map (dx, dy). Models face +x when not turned.
function faceDirection(object, dx, dy) {
  object.rotation.y = -Math.atan2(dy, dx);
}

// Turn smoothly toward an angle (the short way round).
function turnToward(current, target, amount) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * amount;
}

// Flash a whole model white (when hit), or back to its own colors.
function flashModel(object, on) {
  if (object.userData.flashing === on) return;
  object.userData.flashing = on;
  object.traverse(mesh => {
    if (!mesh.isMesh || mesh.userData.noFlash) return;
    if (on) {
      mesh.userData.ownMaterial = mesh.material;
      mesh.material = paint("#ffffff");
    } else if (mesh.userData.ownMaterial) {
      mesh.material = mesh.userData.ownMaterial;
    }
  });
}

// A soft round shadow on the ground (it shrinks when the thing is up in the air).
function makeShadow(radius) {
  const shadow = part(null, kit.disc, paint("#000000", { see: 0.3 }), 0, 0.02, 0, radius * PX);
  shadow.userData.noFlash = true;
  shadow.renderOrder = 1;
  return shadow;
}

// Done with an object (it left the game): free the graphics chip memory
// of its own shapes and materials (the shared ones stay).
function forget3D(object) {
  const sharedMaterials = new Set(kit.materials.values());
  const sharedShapes = new Set(Object.values(kit).filter(v => v && v.isBufferGeometry));
  object.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (!o.isMesh) return;
    if (!sharedMaterials.has(o.material)) o.material.dispose();
    if (!sharedShapes.has(o.geometry) && !o.userData.sharedShape) o.geometry.dispose();
  });
}


// ---------------------------------------------------------------------
// CARTOON LOOK (the animals)
// ---------------------------------------------------------------------

// A natural cute eye: a shiny black bead, set INTO the face (only a little
// bit shows), with a white sparkle. (The animals use these: big white
// cartoon eyes looked like they were popping out of their heads.)
// Put it just inside the head's surface, facing forward (+x). r = how big.
// ring (optional) = a colored ring around the eye (like a puffin's).
function beadEye(parent, x, y, z, r, ring = null) {
  const eye = group(parent);
  eye.position.set(x, y, z);
  eye.userData.isEye = true; // (so it can blink: view3d/animals3d.js)
  if (ring) ball(eye, ring, -r * 0.12, 0, 0, r * 0.4, r * 1.35, r * 1.1).userData.noOutline = true;
  ball(eye, "#1d1a2b", 0, 0, 0, r * 0.45, r, r * 0.8).userData.noOutline = true;
  ball(eye, "#ffffff", r * 0.38, r * 0.38, 0, r * 0.2, r * 0.26, r * 0.22, { glow: true }).userData.noOutline = true;
  return eye;
}

// A real octopus eye: golden, with a sideways bar-shaped pupil.
function octopusEye(parent, x, y, z, r) {
  const eye = group(parent);
  eye.position.set(x, y, z);
  eye.userData.isEye = true;
  ball(eye, "#e8c547", 0, 0, 0, r * 0.45, r, r * 0.85).userData.noOutline = true;   // golden
  block(eye, "#1d1a2b", r * 0.36, -r * 0.05, 0, r * 0.2, r * 0.32, r * 1.05).userData.noOutline = true; // the bar pupil
  ball(eye, "#ffffff", r * 0.4, r * 0.45, 0, r * 0.16, r * 0.2, r * 0.18, { glow: true }).userData.noOutline = true;
  return eye;
}

// A real shrimp (or lobster) eye: a shiny round eye on a short stalk.
// (x, y, z) = where the stalk starts on the head; it leans forward,
// up and out. color = the eye's color (black, or a mantis shrimp's green).
function stalkEye(parent, x, y, z, r, stalkColor, length = 4, color = "#111111") {
  const side = Math.sign(z) || 1;
  const tip = { x: x + length * 0.6, y: y + length * 0.6, z: z + side * length * 0.5 };
  const stalk = rodBetween(rod(parent, stalkColor, 0, 0, 0, r * 0.4, 1), { x, y, z }, tip);
  stalk.userData.noOutline = true;
  const eye = group(parent);
  eye.position.set(tip.x, tip.y, tip.z);
  ball(eye, color, 0, 0, 0, r).userData.noOutline = true;
  ball(eye, "#ffffff", r * 0.55, r * 0.5, side * r * 0.2, r * 0.3, r * 0.3, r * 0.3, { glow: true }).userData.noOutline = true;
  return eye;
}

// Rosy cheeks. headX (optional) = the middle of the head it's on: the
// cheek turns to lie flat on the side of the face.
function blush(parent, x, y, z, r = 2, headX = null) {
  const cheek = ball(parent, "#ff8fab", x, y, z, r * 0.35, r * 0.6, r);
  if (headX !== null) cheek.rotation.y = -Math.atan2(z, x - headX);
  cheek.userData.noOutline = true;
  return cheek;
}

// A little smile on the front (+x).
function smile(parent, x, y, size = 1) {
  const mouth = part(parent, kit.smile, "#3b1f2b", x, y, 0, size);
  mouth.rotation.set(0, Math.PI / 2, Math.PI); // a "U", facing forward
  mouth.userData.noOutline = true;
  return mouth;
}

// Make a finished model cartoony: cartoon shading, and dark outlines
// around every part bigger than "tiny". (Outlines are drawn as a slightly
// bigger copy of each part, inside-out, in dark ink.)
function cartoonize(root, thickness = 0.9) {
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const mesh of meshes) {
    const m = mesh.material;
    if (m.isMeshLambertMaterial && !m.transparent) mesh.material = paint("#" + m.color.getHexString(), { toon: true });
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    const half = { x: (box.max.x - box.min.x) / 2 * mesh.scale.x, y: (box.max.y - box.min.y) / 2 * mesh.scale.y,
                   z: (box.max.z - box.min.z) / 2 * mesh.scale.z }; // how big it really is (pixels)
    // (No outline on tiny bits, or on see-through things: you'd see the ink inside.)
    if (mesh.userData.noOutline || m.transparent || Math.max(half.x, half.y, half.z) < 1.2) continue;
    const line = new THREE.Mesh(mesh.geometry, kit.materials.get("ink"));
    line.scale.set((half.x + thickness) / half.x, (half.y + thickness) / half.y, (half.z + thickness) / half.z);
    line.userData.noFlash = true;
    mesh.add(line);
  }
  return root;
}
