// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D ANIMALS: every animal you can play, as cute cartoon characters:
//  chubby round bodies, big heads, shiny bead eyes, rosy cheeks, little
//  smiles, cartoon shading and dark outlines. Built from simple shapes
//  (view3d/kit3d.js), like modelling clay, facing right (+x), standing
//  on the ground, in game pixels.
//
//  Each builder puts the parts in "pose" (a holder that tips, hops and
//  spins for the skills) and hands back the parts that move on their
//  own: flippers, wings, tentacles, head, legs.
//  To add an animal: write build<Name>3D and add it to ANIMAL_MODELS.
// =====================================================================

const ANIMAL_MODELS = {
  penguin: buildPenguin3D,
  seal: buildSeal3D,
  puffin: buildPuffin3D,
  octopus: buildOctopus3D,
  turtle: buildTurtle3D,
  orca: buildOrca3D,
};

// A new 3D animal. (Unknown animals get a penguin, so nothing breaks.)
function makeAnimal3D(id) {
  const outer = model();
  const pose = group(outer.userData.body);
  const build = ANIMAL_MODELS[id] || buildPenguin3D;
  outer.userData.pose = pose;
  outer.userData.parts = build(pose);
  cartoonize(pose); // view3d/kit3d.js: cartoon shading and outlines
  outer.userData.animal = id;
  outer.userData.eyes = [];
  pose.traverse(o => { if (o.userData.isEye) outer.userData.eyes.push(o); });
  outer.userData.nextBlink = frameCount + 60 + Math.random() * 120;
  return outer;
}

// Blink now and then (every 2 to 5 seconds, for about a tenth of a second).
function blinkEyes(object) {
  const d = object.userData;
  if (frameCount > d.nextBlink + 7) d.nextBlink = frameCount + 120 + Math.random() * 180;
  const closed = frameCount >= d.nextBlink;
  for (const eye of d.eyes) eye.scale.y = closed ? 0.12 : 1;
}

// The penguin: ONE smooth pear-shaped body, its head flowing into it (like
// a real penguin), spun around like a pot on a potter's wheel (lathe). The
// white tummy and face follow the body's shape exactly, with little golden
// patches on the sides of its head. Shiny bead eyes sit INTO the face (not
// sticking out), with a small beak, rosy cheeks, flat flippers, a little
// tail and orange feet.
const PENGUIN_PROFILE = [ // [how wide, how high] from the bottom up (pixels)
  [0, 0], [5, 0.6], [8.2, 2], [10, 5], [10.6, 9], [10, 13], [8.6, 16.5],
  [7.6, 19], [7.9, 21.5], [7.6, 24.5], [6.2, 27.5], [3.8, 29.8], [0, 31],
];
function buildPenguin3D(p) {
  const black = "#232838", white = "#fbf7ef", orange = "#f5a142";
  const body = PENGUIN_PROFILE;
  lathe(p, black, body);                                        // the body and head, all one shape
  const layer = (from, to, grow = 0.25) => body.filter(([, y]) => y >= from && y <= to).map(([r, y]) => [r + grow, y]);
  const front = Math.PI / 2;                                    // (+x, where it's looking)
  for (const piece of [lathe(p, white, layer(1.5, 19.5), front - 1.15, 2.3),   // white tummy...
                       lathe(p, white, layer(16.5, 27.5), front - 0.8, 1.6)]) { // ...up to a heart-shaped face
    piece.userData.noOutline = true;
  }
  for (const side of [1, -1]) {                                 // golden patches on the sides of the head
    lathe(p, "#ffd27a", layer(19, 24.5, 0.3), front + side * 1.25 - 0.2, 0.4).userData.noOutline = true;
  }
  // Eyes: on the face, sunk in so only a little shows.
  for (const side of [1, -1]) {
    const angle = 0.42, y = 23.6, r = profileRadius(body, y) + 0.25 - 0.45;
    beadEye(p, Math.cos(angle) * r, y, side * Math.sin(angle) * r, 1.7).rotation.y = -side * angle;
    const cheekAngle = 0.78, cy = 20.6, cr = profileRadius(body, cy) + 0.15;
    blush(p, Math.cos(cheekAngle) * cr, cy, side * Math.sin(cheekAngle) * cr, 1.8, 0);
  }
  const beakAt = profileRadius(body, 21.2);
  turn(spike(p, orange, beakAt + 1.9, 21, 0, 1.5, 4.4), 0, 0, -Math.PI / 2 - 0.15); // a small beak
  ball(p, orange, 3.5, 0.9, 4.2, 3.8, 1.1, 2.6);               // orange feet...
  ball(p, orange, 3.5, 0.9, -4.2, 3.8, 1.1, 2.6);
  for (const side of [1, -1]) for (const t of [-1.6, 0, 1.6]) {
    ball(p, orange, 6.8, 0.8, side * 4.2 + t, 1, 0.8, 0.9).userData.noOutline = true; // ...with little toes
  }
  turn(spike(p, black, -10.2, 2.6, 0, 2, 4), 0, 0, Math.PI / 2 + 0.5); // a little tail
  const left = turn(ball(p, black, -0.5, 11.5, 10.7, 3, 7.4, 1.2), 0.18, 0, 0.12);  // flat flippers along the sides
  const right = turn(ball(p, black, -0.5, 11.5, -10.7, 3, 7.4, 1.2), -0.18, 0, 0.12);
  return { flippers: [left, right] };
}

function buildSeal3D(p) {
  const grey = "#b8cad6", pale = "#eef3f6", dark = "#8ea7b6";
  ball(p, grey, -3, 8, 0, 12, 8, 9);                  // chubby body
  ball(p, pale, -1, 6, 0, 10, 5.5, 7.5);              // tummy
  for (const [x, z] of [[-8, 4], [-4, -5], [-11, -2]]) ball(p, dark, x, 14.5, z, 2, 0.8, 2); // spots
  const head = group(p);
  ball(head, grey, 8.5, 14, 0, 8.5);                  // big round head
  ball(head, pale, 15, 12, 2, 2.6, 2.3, 2.6);         // puffy muzzle
  ball(head, pale, 15, 12, -2, 2.6, 2.3, 2.6);
  ball(head, "#3d2b2b", 17.2, 13.5, 0, 1.5, 1.1, 1.7); // nose
  beadEye(head, 15.4, 16.3, 3.7, 1.9);
  beadEye(head, 15.4, 16.3, -3.7, 1.9);
  blush(head, 14.2, 12.6, 5.6, 2, 8.5);
  blush(head, 14.2, 12.6, -5.6, 2, 8.5);
  const flippers = [
    turn(ball(p, dark, 4, 2.5, 8, 4, 1.4, 2.6), 0, 0.4, 0),
    turn(ball(p, dark, 4, 2.5, -8, 4, 1.4, 2.6), 0, -0.4, 0),
  ];
  turn(ball(p, dark, -15, 4, 3, 3.6, 1.4, 2.6), 0, -0.5, 0); // tail flippers
  turn(ball(p, dark, -15, 4, -3, 3.6, 1.4, 2.6), 0, 0.5, 0);
  return { head, flippers };
}

function buildPuffin3D(p) {
  const black = "#2b2b33", white = "#fbfbfb", orange = "#ff8a3d";
  ball(p, black, 0, 9, 0, 9, 9.5, 9);                 // round body
  ball(p, white, 3.4, 8, 0, 6.6, 7.5, 7.2);           // tummy
  ball(p, black, 1.5, 20, 0, 8.6);                    // big head
  ball(p, white, 4.6, 20, 0, 5.6, 6.2, 7.2);          // white face
  beadEye(p, 8.8, 21.8, 3.4, 1.7, "#ff7043");         // dark eyes with a red-orange ring
  beadEye(p, 8.8, 21.8, -3.4, 1.7, "#ff7043");
  ball(p, "#ffd23f", 9.2, 18.4, 0, 1.3, 3.4, 2.5);    // big colorful beak: yellow...
  ball(p, "#ff5a36", 11.3, 18.4, 0, 3, 3.3, 2.1);     // ...and red-orange
  blush(p, 7.2, 17.6, 5.4, 2, 1.5);
  blush(p, 7.2, 17.6, -5.4, 2, 1.5);
  ball(p, orange, 3, 1, 3.6, 3.6, 1.6, 2.6);          // feet
  ball(p, orange, 3, 1, -3.6, 3.6, 1.6, 2.6);
  const left = ball(p, black, -0.5, 10.5, 8.6, 4.2, 6.2, 1.6); // wings
  const right = ball(p, black, -0.5, 10.5, -8.6, 4.2, 6.2, 1.6);
  return { wings: [left, right] };
}

// A real octopus shape (not a jellyfish!): a soft round head with the
// eyes bulging out on its sides, a long body sac (the "mantle") leaning
// back behind it, and eight long arms spreading out on the ground,
// curling up at the tips, with pale suckers underneath.
function buildOctopus3D(p) {
  const purple = "#b26bd8", light = "#e3c1f5";
  turn(ball(p, purple, -6.5, 16, 0, 8.5, 11, 8), 0, 0, 0.75);   // the mantle, leaning back
  for (const [x, y, z] of [[-10, 20, 3], [-7, 23, -2.5], [-12, 15, -4]]) ball(p, light, x, y, z, 1.6, 1.1, 1.6); // spots
  ball(p, purple, 2, 8, 0, 7.5, 6, 8);                          // the head, where the eyes are
  for (const side of [1, -1]) {
    ball(p, purple, 4.5, 11.5, side * 5.2, 3.3, 3.3, 3);        // eye bumps on the sides
    octopusEye(p, 6.6, 12, side * 6.4, 2.2).rotation.y = -side * 0.9; // golden eyes, looking forward and out
    blush(p, 6.8, 7.6, side * 6.6, 1.8, 2);
  }
  turn(rod(p, purple, 0, 8, -8, 1.2, 4), 0.9, 0, 0);             // the siphon (its breathing tube)
  // Eight long arms, spreading out and curling up at the tips.
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const arm = group(p);
    arm.rotation.y = (i / 8) * Math.PI * 2 + Math.PI / 8;
    for (const [x, y, r] of [[5, 3.4, 3.4], [9, 2.3, 3], [12.5, 1.9, 2.5], [15.5, 2.2, 2], [17.4, 3.8, 1.6], [17.8, 5.8, 1.3]]) {
      ball(arm, purple, x, y, 0, r);
    }
    for (const x of [9, 12.5]) ball(arm, light, x, 0.6, 0, 1.1, 0.6, 1.1).userData.noOutline = true; // suckers
    tentacles.push(arm);
  }
  return { tentacles };
}

function buildTurtle3D(p) {
  const shell = "#3fae5a", plate = "#5fcf73", skin = "#8fdc8a";
  ball(p, "#f4d58d", 0, 5.5, 0, 13, 2.6, 12);         // rim under the shell
  ball(p, shell, 0, 9, 0, 12, 9, 11);                 // round shell
  for (const [x, z] of [[0, 0], [-6, 5], [6, 5], [-6, -5], [6, -5]]) {
    ball(p, plate, x, 16.5 - Math.abs(x) * 0.35, z, 3.6, 1.6, 3.6); // plates on top
  }
  const head = group(p);
  ball(head, skin, 13.5, 9.5, 0, 5.8, 5.4, 5.4);      // big head
  beadEye(head, 17.8, 11.2, 2.6, 1.5);
  beadEye(head, 17.8, 11.2, -2.6, 1.5);
  blush(head, 16.6, 8.2, 4, 1.6, 13.5);
  blush(head, 16.6, 8.2, -4, 1.6, 13.5);
  smile(head, 19.1, 8.4, 0.7);
  const legs = group(p);
  ball(legs, skin, 7, 3, 11, 4, 2.4, 3.2);            // chubby legs
  ball(legs, skin, 7, 3, -11, 4, 2.4, 3.2);
  ball(legs, skin, -7, 3, 10, 3.4, 2.2, 3);
  ball(legs, skin, -7, 3, -10, 3.4, 2.2, 3);
  turn(spike(legs, skin, -14, 5, 0, 1.6, 4), 0, 0, Math.PI / 2); // tail
  return { head, legs };
}

function buildOrca3D(p) {
  const black = "#22263a", white = "#ffffff";
  ball(p, black, 0, 9.5, 0, 14, 9, 9);                // chubby body
  ball(p, white, 3, 6.5, 0, 11, 5.5, 7);              // tummy
  ball(p, white, 7, 13.5, 6.3, 3.6, 2.2, 1.4);        // eye patches
  ball(p, white, 7, 13.5, -6.3, 3.6, 2.2, 1.4);
  beadEye(p, 11.4, 12.5, 3.8, 1.5);
  beadEye(p, 11.4, 12.5, -3.8, 1.5);
  blush(p, 10.7, 8.8, 5.6, 2, 0);
  blush(p, 10.7, 8.8, -5.6, 2, 0);
  smile(p, 14.2, 8.9, 0.8);
  const fin = turn(spike(p, black, -2, 20, 0, 3.6, 9), 0, 0, 0.35); // dorsal fin...
  fin.scale.z = 1.3; // ...thin
  turn(ball(p, black, 4, 3.5, 9, 3.6, 1.2, 3), 0, 0.4, 0); // round side fins
  turn(ball(p, black, 4, 3.5, -9, 3.6, 1.2, 3), 0, -0.4, 0);
  const tail = group(p);
  tail.position.set(-12, 9.5, 0);
  ball(tail, black, -3, 0, 0, 5, 3.6, 3.6);
  turn(ball(tail, black, -8.5, 1, 4.5, 2.6, 1, 4.6), 0, 0.5, 0); // flukes
  turn(ball(tail, black, -8.5, 1, -4.5, 2.6, 1, 4.6), 0, -0.5, 0);
  return { tail };
}


// ---------------------------------------------------------------------
// MOVING: walking, and each animal's skill pose (from view3d/scene3d.js)
// ---------------------------------------------------------------------

// Pose the animal for this frame. "progress" goes 0 -> 1 through a skill.
function poseAnimal3D(object, usingSkill) {
  const { pose, parts, animal: id } = object.userData;
  const walk = player.walkTime;
  const a = animal();
  pose.position.set(0, Math.abs(Math.sin(walk * 0.3)) * 1.2, 0);
  pose.rotation.set(Math.sin(walk * 0.3) * a.waddle, 0, 0);
  pose.scale.set(1, 1, 1);
  const progress = usingSkill ? 1 - player.skillTime / a.skillTime : 0;
  let height = 0; // how high off the ground (pixels), for the shadow

  if (parts.flippers) {
    const flap = usingSkill ? 0 : Math.sin(walk * 0.3) * 0.25;
    parts.flippers[0].rotation.x = 0.25 + flap;
    parts.flippers[1].rotation.x = -0.25 - flap;
  }
  if (parts.tentacles) {
    parts.tentacles.forEach((arm, i) => { arm.rotation.z = Math.sin(frameCount * 0.12 + i) * 0.18; });
  }
  if (parts.tail) parts.tail.rotation.y = Math.sin(frameCount * 0.15) * 0.25;
  if (parts.head) parts.head.visible = true;
  if (parts.legs) parts.legs.visible = true;

  if (usingSkill) {
    if (id === "penguin") {          // belly dive: flat on the tummy, sliding
      pose.rotation.set(0, 0, -Math.PI / 2 * 0.92);
      pose.position.set(-11, 8, 0);
    } else if (id === "seal") {      // bounce: a big hop
      height = Math.sin(Math.PI * progress) * 26;
      pose.position.y = height;
      pose.rotation.z = (0.5 - progress) * 0.6;
    } else if (id === "puffin") {    // flutter: up in the air, flapping fast
      height = 18 + Math.sin(frameCount * 0.3) * 2;
      pose.position.y = height;
      const flap = Math.sin(frameCount * 0.9) * 0.9;
      parts.wings[0].rotation.x = 0.4 + flap;
      parts.wings[1].rotation.x = -0.4 - flap;
    } else if (id === "turtle") {    // shell spin: head and legs tucked in
      parts.head.visible = false;
      parts.legs.visible = false;
      pose.rotation.set(0, frameCount * 0.7, 0);
      pose.position.y = 1;
    } else if (id === "orca") {      // tail slap: a quick twist
      pose.rotation.set(Math.sin(progress * Math.PI * 2) * 0.5, 0, 0);
      parts.tail.rotation.z = Math.sin(progress * Math.PI) * 0.9;
    } else if (id === "octopus") {   // gobble: a squish (the tentacle: view3d/things3d.js)
      pose.scale.set(1.1, 0.9, 1.1);
    }
  } else if (id === "puffin" && parts.wings) {
    parts.wings[0].rotation.x = 0.15;
    parts.wings[1].rotation.x = -0.15;
  }

  // Squash and stretch: a bouncy walk, gentle breathing when standing
  // still, and the seal squashes down to jump and when it lands.
  let squash = 0;
  if (!usingSkill) squash = walk ? Math.sin(walk * 0.6) * 0.05 : Math.sin(frameCount * 0.06) * 0.025;
  else if (id === "seal") squash = progress < 0.15 || progress > 0.85 ? -0.12 : 0.08;
  if (!(usingSkill && id === "octopus")) pose.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6);
  blinkEyes(object);
  return height;
}
