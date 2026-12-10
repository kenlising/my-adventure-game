// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D ANIMALS: every animal you can play, as cute cartoon characters:
//  chubby round bodies, big heads, big shiny eyes, rosy cheeks, little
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

function buildPenguin3D(p) {
  const black = "#2a2f45", cream = "#fffaf0", orange = "#ffb347";
  ball(p, black, 0, 9, 0, 10, 10, 10);                // round body
  ball(p, cream, 3.8, 8.5, 0, 7, 8, 8);               // tummy
  ball(p, black, 0.5, 21, 0, 9.5, 9, 9.5);            // big head
  ball(p, cream, 4.6, 21, 2.7, 5.4, 6, 4.8);          // heart-shaped face
  ball(p, cream, 4.6, 21, -2.7, 5.4, 6, 4.8);
  cuteEye(p, 9, 22.5, 3.3, 2.5);
  cuteEye(p, 9, 22.5, -3.3, 2.5);
  ball(p, orange, 10.8, 19.3, 0, 2.6, 1.7, 2.3);      // round little beak
  blush(p, 9.2, 19.4, 5.6);
  blush(p, 9.2, 19.4, -5.6);
  turn(spike(p, black, -1.5, 30.5, 0, 1.6, 4), 0, 0, 0.5); // a tuft on top
  ball(p, orange, 4, 1, 4.2, 3.8, 1.6, 2.8);          // feet
  ball(p, orange, 4, 1, -4.2, 3.8, 1.6, 2.8);
  const left = ball(p, black, 0.5, 10, 9.6, 2.6, 6, 1.6);  // flippers
  const right = ball(p, black, 0.5, 10, -9.6, 2.6, 6, 1.6);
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
  cuteEye(head, 14.3, 16.3, 3.7, 2.3);
  cuteEye(head, 14.3, 16.3, -3.7, 2.3);
  blush(head, 14, 12.6, 5.6);
  blush(head, 14, 12.6, -5.6);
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
  cuteEye(p, 9, 21.8, 3.4, 2.2);
  cuteEye(p, 9, 21.8, -3.4, 2.2);
  ball(p, "#ffd23f", 9.2, 18.4, 0, 1.3, 3.4, 2.5);    // big colorful beak: yellow...
  ball(p, "#ff5a36", 11.3, 18.4, 0, 3, 3.3, 2.1);     // ...and red-orange
  blush(p, 8.4, 17.4, 5.6);
  blush(p, 8.4, 17.4, -5.6);
  ball(p, orange, 3, 1, 3.6, 3.6, 1.6, 2.6);          // feet
  ball(p, orange, 3, 1, -3.6, 3.6, 1.6, 2.6);
  const left = ball(p, black, -0.5, 10.5, 8.6, 4.2, 6.2, 1.6); // wings
  const right = ball(p, black, -0.5, 10.5, -8.6, 4.2, 6.2, 1.6);
  return { wings: [left, right] };
}

function buildOctopus3D(p) {
  const purple = "#b26bd8", light = "#d9a7f2";
  turn(ball(p, purple, -1, 14, 0, 11, 11.5, 11), 0, 0, 0.2); // big round head
  for (const [x, y, z] of [[-6, 21, 4], [-3, 24, -3], [-8, 17, -6]]) ball(p, light, x, y, z, 1.8, 1.2, 1.8); // spots
  cuteEye(p, 8.6, 13.5, 4.2, 2.9);
  cuteEye(p, 8.6, 13.5, -4.2, 2.9);
  blush(p, 8.7, 9.8, 7.2);
  blush(p, 8.7, 9.8, -7.2);
  smile(p, 10.3, 10, 0.9);
  // Eight chubby tentacles, curling up at the tips.
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const arm = group(p);
    arm.rotation.y = a;
    ball(arm, purple, 6, 3.8, 0, 3.6);
    ball(arm, purple, 10, 2.6, 0, 3);
    ball(arm, purple, 13.5, 2.3, 0, 2.4);
    ball(arm, light, 15.5, 4, 0, 1.8);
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
  cuteEye(head, 17.4, 11.2, 2.6, 1.9);
  cuteEye(head, 17.4, 11.2, -2.6, 1.9);
  blush(head, 17.2, 8.2, 4.2, 1.6);
  blush(head, 17.2, 8.2, -4.2, 1.6);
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
  cuteEye(p, 12, 12.5, 3.8, 1.9);
  cuteEye(p, 12, 12.5, -3.8, 1.9);
  blush(p, 12.7, 8.8, 5.6);
  blush(p, 12.7, 8.8, -5.6);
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
