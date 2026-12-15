// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D SHRIMP AND BOSSES, with cartoon shading and outlines (like the
//  animals), and their REAL eyes: shrimp and lobsters have shiny eyes
//  on short stalks (a mantis shrimp's are green), and jellyfish have no
//  eyes you can see. Built from simple shapes (view3d/kit3d.js), facing
//  right (+x), in game pixels.
//    makeShrimp3D   every kind of shrimp (and the mini bosses, bigger),
//                   in its colors for normal / frozen / buttered, or
//                   cooked on a plate
//    makeBoss3D     the Prawn King, the Jellyfish Queen, the Lobster Emperor
// =====================================================================

// A shrimp's body: an arched row of round segments with a big round
// head, a tail fan, legs, eyes on stalks and long antennae.
// eyeColor = the eyes' color (a mantis shrimp's are green).
// Hands back the tail (it wags) and the legs.
function shrimpBody3D(p, body, outline, eyeColor = "#111111") {
  for (const [x, y, r] of [[-9.5, 5, 3.8], [-6, 7, 4.6], [-1.8, 8, 5.2], [2.8, 8.4, 5.7], [8.5, 8, 6.6]]) {
    ball(p, body, x, y, 0, r, r * 0.95, r * 0.9);
  }
  const tail = group(p);
  tail.position.set(-12.5, 4.5, 0);
  ball(tail, body, -1.5, 0, 0, 3.5, 1, 4.5);       // tail fan
  ball(tail, outline, -3, 0, 0, 1.5, 1.1, 3.5);
  const legs = [];
  for (const x of [-4, 0, 4]) {
    for (const side of [1, -1]) {
      const leg = turn(rod(p, outline, x, 2.5, side * 3.5, 0.6, 5), side * 0.5, 0, 0);
      leg.userData.noOutline = true;
      legs.push(leg);
    }
  }
  for (const side of [1, -1]) {
    stalkEye(p, 11.5, 12, side * 2.2, 1.9, outline, 3.5, eyeColor); // view3d/kit3d.js: eyes on stalks
    const antenna = turn(rod(p, outline, 19, 13, side * 1.8, 0.5, 13), side * 0.25, 0, -1.0); // up and forward
    antenna.position.z = side * 3;
    antenna.userData.noOutline = true;
  }
  return { tail, legs };
}

// Extra parts some kinds have.
function shrimpExtras3D(p, kindName, body, outline) {
  if (/mantis/i.test(kindName)) {         // two folded claws at the front, ready to strike
    for (const side of [1, -1]) turn(ball(p, outline, 13, 4.5, side * 4.5, 4.5, 1.6, 1.6), 0, side * 0.3, 0.5);
    ball(p, "#7dff7d", 7, 14.5, 0, 1.8, 1.3, 1.3); // a bright crest
  } else if (/pistol/i.test(kindName)) {  // one big snapping claw
    ball(p, outline, 13, 5, 6, 6, 3.6, 3.6);
    turn(spike(p, outline, 19.5, 5, 6, 1.8, 5), 0, 0, -Math.PI / 2);
  } else if (/hermit/i.test(kindName)) {  // a swirly shell on its back
    turn(spike(p, "#f0c27b", -4, 13, 0, 7, 13), 0, 0, 1.1);
    ball(p, "#d9a05b", -1, 10, 0, 6, 5, 6);
    ball(p, "#ffe0a8", -6.5, 16.5, 0, 2.2);
  }
}

// A pufferfish (enemies/puffer.js): a round fish that swells up into a
// spiky ball. Its spikes hide until it puffs (animateShrimp3D).
function buildPuffer3D(p, body, outline) {
  const puff = group(p);
  puff.position.y = 9;
  ball(puff, body, 0, 0, 0, 8, 7.4, 7.4);
  ball(puff, "#fff6d8", 1.5, -3, 0, 6, 3.5, 5.5);                       // pale belly
  for (const [x, y, z] of [[-3, 4, 4], [1, 6, 2], [-5, 1, -5], [2, 4, -5]]) ball(puff, "#b07d1a", x, y, z, 1.1, 1.1, 0.5); // spots
  for (const side of [1, -1]) {
    beadEye(puff, 5, 2.5, side * 4.6, 1.8);                              // view3d/kit3d.js
    turn(ball(puff, outline, -1, -1, side * 7, 2.8, 1.2, 0.6), 0, side * 0.5, 0.4); // side fins
  }
  ball(puff, "#7a4a10", 7.9, -0.5, 0, 1, 0.9, 1.1);                      // little round mouth
  const tail = group(p);
  tail.position.set(-8, 9, 0);
  ball(tail, body, -3, 0, 0, 3.5, 4.5, 1);
  // The spikes: all around, pointing out (hidden until it puffs up)
  const spikes = group(puff);
  const up = new THREE.Vector3(0, 1, 0);
  for (const lat of [-0.75, -0.25, 0.25, 0.75]) {
    for (let i = 0; i < 6; i++) {
      const lon = (i / 6) * Math.PI * 2 + lat;
      const d = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
      const s = spike(spikes, outline, d.x * 7, d.y * 7, d.z * 7, 1, 4.5);
      s.quaternion.setFromUnitVectors(up, d);
    }
  }
  spikes.visible = false;
  return { tail, legs: [], puff, spikes };
}

// An eel (enemies/eel.js): a long wiggly body (most of it stays inside
// the wall, hidden by the wall itself), a head with yellow eyes, and,
// for when it's hiding, glowing eyes and bubbles at its hole.
const EEL_3D_LENGTH = 110; // pixels of body behind its head
function buildEel3D(p, body, outline) {
  const chain = [];
  for (let x = 3; x > -EEL_3D_LENGTH; x -= 4.5) {
    const r = 3.4 + 1.8 * Math.max(0, 1 + x / EEL_3D_LENGTH);
    const piece = ball(p, body, x, 6, 0, r, r * 0.9, r);
    piece.userData.baseX = x;
    chain.push(piece);
  }
  const head = group(p);
  head.position.set(8, 6.5, 0);
  ball(head, body, 0, 0, 0, 7, 5.5, 5.5);
  ball(head, "#e8f5d0", 1.5, -2.6, 0, 5, 2.2, 4);                       // pale chin
  const mouth = ball(head, "#5a1f1f", 6.2, -0.8, 0, 2.2, 2, 3);          // open when it lunges
  mouth.userData.noOutline = true;
  for (const side of [1, -1]) {
    ball(head, "#f4d03f", 3.5, 2.4, side * 3.6, 1.9).userData.noOutline = true; // yellow eyes...
    ball(head, "#111111", 4.6, 2.6, side * 4.1, 0.9).userData.noOutline = true; // ...with black middles
  }
  ball(p, outline, -6, 11.5, 0, 6, 1.4, 0.8);                           // a fin along its back
  // In its hole: glowing eyes at the opening, and bubbles rising out of it.
  const peek = group(p);
  const peekEyes = [1, -1].map(side => ball(peek, "#f4d03f", 0, 7, side * 3.5, 0.8, 1.5, 1.5, { glow: true, own: true }));
  const bubbles = [0, 1, 2].map(() => ball(peek, "#e6f8ff", 2, 8, 0, 1.6, 1.6, 1.6, { see: 0.6, own: true }));
  for (const o of [...peekEyes, ...bubbles]) o.userData.noFlash = o.userData.noOutline = true;
  return { tail: group(p), legs: [], chain, head, mouth, peek, peekEyes, bubbles };
}

// Wiggle the eel, open its mouth, and show its eyes and bubbles at its hole.
function animateEel3D(parts, eel, swim) {
  // Only as much body as shows: up to just inside its wall (a thin wall mustn't
  // show its tail on the other side), or a short eel if it has no hole.
  const back = eel.hole ? TILE / 2 - eel.reach - 14 : -26;
  for (const piece of parts.chain) {
    piece.visible = piece.userData.baseX > back;
    piece.position.z = Math.sin(swim * 0.3 + piece.userData.baseX * 0.25) * 2.5 * Math.min(1, -piece.userData.baseX / 30);
  }
  parts.mouth.visible = eel.shoot === "lunge" || eel.shoot === "aim";
  const hiding = eelInHole(eel);
  parts.peek.visible = hiding;
  if (!hiding) return;
  parts.peek.position.x = TILE / 2 - eel.reach + 0.5; // the wall's face
  const ready = eel.shoot === "aim";
  for (const eye of parts.peekEyes) {
    eye.material.color.set(ready ? "#ff5252" : "#f4d03f");
    eye.visible = eel.state !== "frozen" && (ready || frameCount % 160 > 8);
  }
  parts.bubbles.forEach((b, i) => {
    const t = (frameCount * (ready ? 0.045 : 0.012) + i / 3) % 1;
    b.position.set(3 + Math.sin(t * 7 + i) * 2, 6 + t * 30, Math.cos(t * 5 + i) * 2);
    b.material.opacity = (1 - t) * 0.7;
    b.visible = eel.state !== "frozen";
  });
}

// A mantis shrimp's eyes are green (real ones have amazing colorful eyes).
function shrimpEyeColor(shrimp) {
  return /mantis/i.test(shrimp.kind) && shrimp.state !== "cooked" && shrimp.state !== "buttered" ? "#2f6f4f" : "#111111";
}

// A new 3D shrimp, for a shrimp's current kind and state.
function makeShrimp3D(shrimp) {
  const kind = kindOf(shrimp);
  const outer = model();
  const holder = group(outer.userData.body);
  holder.scale.setScalar(shrimpDrawScale(shrimp)); // enemies/champions.js: mini bosses are bigger, split shrimp smaller
  outer.userData.holder = holder;
  outer.userData.look = shrimp.kind + "/" + shrimp.state;

  if (shrimp.state === "cooked") {        // served on a plate, in chili sauce
    rod(holder, "#ecf0f1", 0, 1, 0, 14, 2);
    rod(holder, "#e8623a", 0, 2.2, 0, 10, 0.6);
    const small = group(holder);
    small.scale.setScalar(0.65);
    small.position.y = 1.5;
    shrimpBody3D(small, ...COOKED_COLORS);
    for (const [x, z] of [[-6, 4], [2, -3], [5, 5]]) block(holder, "#58d68d", x, 3, z, 2, 1, 2).userData.noOutline = true;
    outer.userData.parts = {};
    cartoonize(holder); // view3d/kit3d.js
    return outer;
  }
  const [body, outline] = kind.colors[shrimp.state] || kind.colors.normal;
  if (shrimp.kind === "puffer") outer.userData.parts = buildPuffer3D(holder, body, outline);
  else if (shrimp.kind === "eel") outer.userData.parts = buildEel3D(holder, body, outline);
  else outer.userData.parts = shrimpBody3D(holder, body, outline, shrimpEyeColor(shrimp));
  if (shrimp.state !== "buttered" && shrimp.kind !== "puffer" && shrimp.kind !== "eel") shrimpExtras3D(holder, shrimp.kind, body, outline);
  if (shrimp.state === "frozen") {        // a block of ice around it
    const ice = block(holder, "#aadcff", 0, 9, 0, 30, 21, 20, { see: 0.45 });
    ice.userData.noFlash = true;
    outer.userData.ice = ice;
  }
  cartoonize(holder);
  if (shrimp.champion) { // enemies/champions.js: a glowing ring on the floor, and a faint glow around it
    const color = CHAMPIONS[shrimp.champion].color;
    const ring = part(holder, kit.ring, paint(color, { glow: true, see: 0.85, own: true }), 0, 0.6, 0, 15);
    const aura = ball(holder, color, 0, 8, 0, 14, 10, 14, { see: 0.1, own: true });
    ring.userData.noFlash = aura.userData.noFlash = true;
    outer.userData.aura = aura;
    outer.userData.ring = ring;
  }
  return outer;
}

// Move a shrimp's parts for this frame.
function animateShrimp3D(object, shrimp) {
  const parts = object.userData.parts;
  if (!parts.tail) return;
  const swim = shrimp.state === "frozen" ? 0 : shrimp.walkTime;
  parts.tail.rotation.y = Math.sin(swim * 0.4) * 0.35;
  parts.legs.forEach((leg, i) => { leg.rotation.z = Math.sin(swim * 0.5 + i) * 0.4; });
  // A little bounce as it scuttles along.
  object.userData.holder.position.y = shrimp.state === "frozen" ? 0 : Math.abs(Math.sin(swim * 0.25)) * 1.5;
  if (parts.puff) { // a pufferfish swells up, and its spikes come out (enemies/puffer.js)
    const puff = puffAmount(shrimp);
    parts.puff.scale.setScalar(1 + puff * 0.6);
    parts.spikes.visible = puff > 0.25;
  }
  if (parts.chain) animateEel3D(parts, shrimp, swim);
  if (object.userData.aura) { // (gently pulsing)
    const pulse = Math.sin(frameCount * 0.12);
    object.userData.aura.material.opacity = 0.08 + 0.05 * pulse;
    object.userData.ring.scale.setScalar(15 + pulse * 1.2);
  }
  if (object.userData.ice) { // blinks in its last second before thawing
    object.userData.ice.visible = !(shrimp.frozenTime <= 60 && frameCount % 10 >= 5);
  }
}


// ---------------------------------------------------------------------
// BOSSES (built at full size, about 64 pixels across)
// ---------------------------------------------------------------------

function makeBoss3D(type, angry) {
  const outer = model();
  const holder = group(outer.userData.body);
  outer.userData.holder = holder;
  outer.userData.look = type + (angry ? "/angry" : "");
  if (type === "jelly") outer.userData.parts = buildJellyQueen3D(holder);
  else if (type === "lobster") outer.userData.parts = buildLobsterEmperor3D(holder, angry);
  else {
    const king = group(holder);
    king.scale.setScalar(2.6);
    outer.userData.parts = shrimpBody3D(king, angry ? "#d63031" : "#e8603c", "#7b241c");
    crown3D(king, 8, 14.6, 0, 0.55);
  }
  cartoonize(holder, 1.2);
  return outer;
}

// A golden crown with red jewels.
function crown3D(p, x, y, z, size) {
  const crown = group(p);
  crown.position.set(x, y, z);
  crown.scale.setScalar(size * 10);
  rod(crown, "#ffd700", 0, 0.5, 0, 0.6, 0.5);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    spike(crown, "#ffd700", Math.cos(a) * 0.5, 1.05, Math.sin(a) * 0.5, 0.16, 0.6);
    ball(crown, "#e74c3c", Math.cos(a) * 0.6, 0.5, Math.sin(a) * 0.6, 0.1);
    ball(crown, "#fff3a0", Math.cos(a) * 0.5, 1.4, Math.sin(a) * 0.5, 0.09, 0.09, 0.09, { glow: true }); // shiny tips
  }
  return crown;
}

function buildJellyQueen3D(p) {
  const bell = group(p);
  bell.position.y = 40;
  ball(bell, "#f78fe0", 0, 0, 0, 27, 21, 27, { see: 0.8 });   // the bell
  ball(bell, "#ffc8f0", 0, -3, 0, 18, 13, 18, { see: 0.6 });  // inside
  // (No eyes: real jellyfish don't have eyes you can see.)
  crown3D(bell, 0, 18, 0, 1.1);
  const tentacles = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const t = group(bell);
    t.position.set(Math.cos(a) * 16, -10, Math.sin(a) * 16);
    rod(t, "#ff8fd8", 0, -14, 0, 1.8, 28, { see: 0.85 });
    ball(t, "#ffd6f5", 0, -28, 0, 2.6, 2.6, 2.6, { see: 0.9 }); // a round tip
    tentacles.push(t);
  }
  return { bell, tentacles };
}

function buildLobsterEmperor3D(p, angry) {
  const red = angry ? "#e74c3c" : "#c0392b", dark = "#641e16", mid = "#a93226";
  ball(p, red, 4, 16, 0, 17, 11, 13);                     // shell
  for (const [x, y, r] of [[-14, 13, 9], [-24, 11, 7.5], [-32, 9.5, 6]]) ball(p, mid, x, y, 0, r, r * 0.8, r);
  const tail = group(p);
  tail.position.set(-38, 8, 0);
  ball(tail, red, -2, 0, 0, 4, 1.6, 10);                  // tail fan
  ball(p, red, 22, 17, 0, 9.5);                           // head
  for (const side of [1, -1]) {
    stalkEye(p, 25, 23, side * 3.5, 2.6, dark, 6);       // shiny eyes on stalks
    const antenna = turn(rod(p, dark, 40, 22, side * 6, 0.7, 34), side * 0.35, 0, -1.25);
    antenna.position.z = side * 9;
    antenna.userData.noOutline = true;
    for (const x of [-6, 2, 10]) turn(rod(p, dark, x, 5, side * 13, 1.1, 12), side * 0.9, 0, 0).userData.noOutline = true; // legs
  }
  const claws = [];
  for (const side of [1, -1]) {
    const claw = group(p);
    claw.position.set(24, 12, side * 15);
    turn(rod(claw, mid, 4, 0, 0, 2.4, 14), 0, 0, -Math.PI / 2 + 0.2); // arm
    ball(claw, red, 16, 0, side * 2, 10, 6, 7);                     // the big claw
    turn(spike(claw, red, 27, 1, side * 2 + side * 2.5, 2.6, 9), 0, 0, -Math.PI / 2); // pincers
    turn(spike(claw, red, 27, -1.5, side * 2 - side * 2.5, 2.2, 8), 0, 0, -Math.PI / 2);
    claws.push(claw);
  }
  crown3D(p, 14, 26.5, 0, 0.9); // (behind the eyes, so you can see them)
  return { tail, claws };
}

// Move a boss's parts for this frame.
function animateBoss3D(object) {
  const parts = object.userData.parts;
  const walk = boss.state === "dazed" ? 0 : boss.walkTime;
  if (parts.legs) { // the Prawn King is a big shrimp
    parts.tail.rotation.y = Math.sin(walk * 0.4) * 0.35;
    parts.legs.forEach((leg, i) => { leg.rotation.z = Math.sin(walk * 0.5 + i) * 0.4; });
  }
  if (parts.bell) {
    parts.bell.position.y = 40 + Math.sin(frameCount * 0.06) * 4;
    parts.tentacles.forEach((t, i) => { t.rotation.set(Math.sin(frameCount * 0.08 + i) * 0.25, 0, Math.cos(frameCount * 0.07 + i) * 0.25); });
  }
  if (parts.claws) {
    const crushing = boss.state === "windup" && boss.attack === "crush";
    parts.claws.forEach((claw, i) => {
      claw.rotation.z = crushing ? 0.6 : Math.sin(walk * 0.2 + i * Math.PI) * 0.12;
    });
    parts.tail.rotation.z = Math.sin(walk * 0.3) * 0.15;
  }
}
