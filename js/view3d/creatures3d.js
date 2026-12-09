// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D SHRIMP AND BOSSES, built from simple shapes (view3d/kit3d.js),
//  facing right (+x), in game pixels.
//    makeShrimp3D   every kind of shrimp (and the mini bosses, bigger),
//                   in its colors for normal / frozen / buttered, or
//                   cooked on a plate
//    makeBoss3D     the Prawn King, the Jellyfish Queen, the Lobster Emperor
// =====================================================================

// A shrimp's body: an arched row of round segments, a tail fan, legs,
// eyes and long antennae. Hands back the tail (it wags) and the legs.
function shrimpBody3D(p, body, outline) {
  for (const [x, y, r] of [[-9, 5, 3.5], [-5.5, 7, 4.2], [-1.5, 8, 4.8], [3, 8, 5.2], [8, 7, 5.6]]) {
    ball(p, body, x, y, 0, r, r * 0.95, r * 0.9);
  }
  const tail = group(p);
  tail.position.set(-12, 4.5, 0);
  ball(tail, body, -1.5, 0, 0, 3.5, 1, 4.5);       // tail fan
  ball(tail, outline, -3, 0, 0, 1.5, 1.1, 3.5);
  const legs = [];
  for (const x of [-4, 0, 4]) {
    for (const side of [1, -1]) {
      const leg = turn(rod(p, outline, x, 2.5, side * 3.5, 0.6, 5), side * 0.5, 0, 0);
      legs.push(leg);
    }
  }
  ball(p, "#000000", 11, 10, 3, 1.4);              // eyes
  ball(p, "#000000", 11, 10, -3, 1.4);
  for (const side of [1, -1]) {                    // antennae, up and forward
    const antenna = turn(rod(p, outline, 17, 12, side * 1.8, 0.5, 13), side * 0.25, 0, -1.0);
    antenna.position.z = side * 3;
  }
  return { tail, legs };
}

// Extra parts some kinds have.
function shrimpExtras3D(p, kindName, body, outline) {
  if (/mantis/i.test(kindName)) {         // two folded claws at the front, ready to strike
    for (const side of [1, -1]) turn(ball(p, outline, 12.5, 5.5, side * 4, 4.5, 1.6, 1.6), 0, side * 0.3, 0.5);
    ball(p, "#7dff7d", 11, 11.5, 0, 1.6, 1.2, 1.2); // a bright crest
  } else if (/pistol/i.test(kindName)) {  // one big snapping claw
    ball(p, outline, 13, 6, 5, 6, 3.6, 3.6);
    turn(spike(p, outline, 19, 6, 5, 1.8, 5), 0, 0, -Math.PI / 2);
  } else if (/hermit/i.test(kindName)) {  // a spiral shell on its back
    turn(spike(p, "#d7a86e", -4, 13, 0, 7, 13, { flat: true }), 0, 0, 1.1);
    ball(p, "#b9874d", -1, 10, 0, 6, 5, 6, { flat: true });
  }
}

// A new 3D shrimp, for a shrimp's current kind and state.
function makeShrimp3D(shrimp) {
  const kind = kindOf(shrimp);
  const outer = model();
  const holder = group(outer.userData.body);
  holder.scale.setScalar(kind.drawScale || 1); // mini bosses are bigger
  outer.userData.holder = holder;
  outer.userData.look = shrimp.kind + "/" + shrimp.state;

  if (shrimp.state === "cooked") {        // served on a plate, in chili sauce
    rod(holder, "#ecf0f1", 0, 1, 0, 14, 2);
    rod(holder, "#d35400", 0, 2.2, 0, 10, 0.6);
    const small = group(holder);
    small.scale.setScalar(0.65);
    small.position.y = 1.5;
    shrimpBody3D(small, ...COOKED_COLORS);
    for (const [x, z] of [[-6, 4], [2, -3], [5, 5]]) block(holder, "#58d68d", x, 3, z, 2, 1, 2);
    outer.userData.parts = {};
    return outer;
  }
  const [body, outline] = kind.colors[shrimp.state] || kind.colors.normal;
  outer.userData.parts = shrimpBody3D(holder, body, outline);
  if (shrimp.state !== "buttered") shrimpExtras3D(holder, shrimp.kind, body, outline);
  if (shrimp.state === "frozen") {        // a block of ice around it
    const ice = block(holder, "#aadcff", 0, 9, 0, 28, 20, 20, { see: 0.45 });
    ice.userData.noFlash = true;
    outer.userData.ice = ice;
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
    crown3D(king, 8, 13.5, 0, 0.55);
  }
  return outer;
}

// A golden crown with red jewels.
function crown3D(p, x, y, z, size) {
  const crown = group(p);
  crown.position.set(x, y, z);
  crown.scale.setScalar(size * 10);
  rod(crown, "#ffd700", 0, 0.5, 0, 0.6, 0.5, { flat: true });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    spike(crown, "#ffd700", Math.cos(a) * 0.5, 1.05, Math.sin(a) * 0.5, 0.16, 0.6, { flat: true });
    ball(crown, "#e74c3c", Math.cos(a) * 0.6, 0.5, Math.sin(a) * 0.6, 0.1);
  }
  return crown;
}

function buildJellyQueen3D(p) {
  const bell = group(p);
  bell.position.y = 40;
  ball(bell, "#f78fe0", 0, 0, 0, 27, 21, 27, { see: 0.8 });   // the bell
  ball(bell, "#ffc8f0", 0, -3, 0, 18, 13, 18, { see: 0.6 });  // inside
  ball(bell, "#4a235a", 16, 2, 8, 2.6);                       // eyes
  ball(bell, "#4a235a", 16, 2, -8, 2.6);
  crown3D(bell, 0, 18, 0, 1.1);
  const tentacles = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const t = group(bell);
    t.position.set(Math.cos(a) * 16, -10, Math.sin(a) * 16);
    rod(t, "#ff8fd8", 0, -14, 0, 1.8, 28, { see: 0.85 });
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
  ball(p, red, 22, 17, 0, 9);                             // head
  for (const side of [1, -1]) {
    turn(rod(p, dark, 27, 25, side * 4, 0.8, 7), side * 0.2, 0, 0); // eye stalks
    ball(p, "#000000", 27.5, 28.5, side * 4.6, 1.8);
    const antenna = turn(rod(p, dark, 40, 22, side * 6, 0.7, 34), side * 0.35, 0, -1.25);
    antenna.position.z = side * 9;
    for (const x of [-6, 2, 10]) turn(rod(p, dark, x, 5, side * 13, 1.1, 12), side * 0.9, 0, 0); // legs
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
  crown3D(p, 22, 25, 0, 0.9);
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
