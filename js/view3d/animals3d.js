// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D ANIMALS: every animal you can play, built from simple shapes
//  (view3d/kit3d.js), like modelling clay. Each one is built facing
//  right (+x), standing on the ground, in game pixels.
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
  outer.userData.animal = id;
  return outer;
}

function buildPenguin3D(p) {
  const black = "#1a1a1a", white = "#ffffff", orange = "#f39c12";
  ball(p, black, 0, 11, 0, 9, 12, 9);              // body
  ball(p, white, 3.5, 10, 0, 6.5, 9.5, 7);         // belly
  ball(p, black, 1, 23, 0, 7);                     // head
  ball(p, white, 4, 23, 0, 4.5, 5, 5.5);           // face
  ball(p, "#000000", 8.3, 24.5, 2.6, 1.3);         // eyes
  ball(p, "#000000", 8.3, 24.5, -2.6, 1.3);
  turn(spike(p, orange, 11, 22.5, 0, 1.8, 5), 0, 0, -Math.PI / 2); // beak
  ball(p, orange, 4, 1, 4, 4, 1.5, 2.5);           // feet
  ball(p, orange, 4, 1, -4, 4, 1.5, 2.5);
  const left = ball(p, black, 0, 13, 8.5, 3, 7, 1.6);  // flippers
  const right = ball(p, black, 0, 13, -8.5, 3, 7, 1.6);
  return { flippers: [left, right] };
}

function buildSeal3D(p) {
  const grey = "#8aa2b2", pale = "#c9d6de", dark = "#3d4f5c";
  ball(p, grey, 0, 8, 0, 13, 8, 8);                // body
  ball(p, pale, 2, 6, 0, 11, 5.5, 7);              // belly
  const head = group(p);
  ball(head, grey, 11, 13, 0, 6.5);
  ball(head, pale, 16, 12, 0, 3, 2.5, 3.5);        // snout
  ball(head, "#111111", 18.6, 13, 0, 1.2);         // nose
  ball(head, "#111111", 14.5, 15.5, 2.6, 1.3);     // eyes
  ball(head, "#111111", 14.5, 15.5, -2.6, 1.3);
  const flippers = [
    turn(ball(p, dark, 6, 3, 7.5, 4, 1.5, 2.5), 0, 0.4, 0),
    turn(ball(p, dark, 6, 3, -7.5, 4, 1.5, 2.5), 0, -0.4, 0),
  ];
  turn(ball(p, dark, -14, 4, 3, 4, 1.5, 2.5), 0, -0.5, 0); // tail flippers
  turn(ball(p, dark, -14, 4, -3, 4, 1.5, 2.5), 0, 0.5, 0);
  return { head, flippers };
}

function buildPuffin3D(p) {
  const black = "#1c1c1c", white = "#f2f2f2", orange = "#ff7f27";
  ball(p, black, 0, 10, 0, 8.5, 10, 8);            // body
  ball(p, "#ffffff", 3, 9, 0, 6, 8, 6.5);          // belly
  ball(p, black, 2, 20, 0, 6.5);                   // head
  ball(p, white, 4.5, 20.5, 0, 4, 4.5, 5.2);       // face
  ball(p, "#000000", 7, 22, 2.6, 1.1);             // eyes
  ball(p, "#000000", 7, 22, -2.6, 1.1);
  ball(p, "#f7c948", 7.8, 19.5, 0, 1.2, 3, 1.8);   // beak: yellow base...
  const beak = turn(spike(p, "#e8492c", 10.5, 19.5, 0, 3.2, 6), 0, 0, -Math.PI / 2); // ...big red-orange tip
  beak.scale.z = 1.8;
  ball(p, orange, 3, 1, 3.5, 3.5, 1.5, 2.2);       // feet
  ball(p, orange, 3, 1, -3.5, 3.5, 1.5, 2.2);
  const left = ball(p, black, -1, 12, 8, 5, 7, 1.5); // wings
  const right = ball(p, black, -1, 12, -8, 5, 7, 1.5);
  return { wings: [left, right] };
}

function buildOctopus3D(p) {
  const purple = "#8e44ad", light = "#a569bd";
  turn(ball(p, purple, -2, 15, 0, 9, 10.5, 9), 0, 0, 0.3); // head
  ball(p, "#ffffff", 5.5, 13, 3.6, 2.6);           // eyes
  ball(p, "#ffffff", 5.5, 13, -3.6, 2.6);
  ball(p, "#2c0b3f", 7.6, 13, 3.8, 1.3);
  ball(p, "#2c0b3f", 7.6, 13, -3.8, 1.3);
  // Eight wavy tentacles around the bottom, three blobs each.
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const arm = group(p);
    arm.rotation.y = a;
    ball(arm, purple, 5, 5, 0, 3.4);
    ball(arm, light, 9, 3, 0, 2.7);
    ball(arm, light, 12.5, 1.6, 0, 2);
    tentacles.push(arm);
  }
  return { tentacles };
}

function buildTurtle3D(p) {
  const shell = "#2e6b33", skin = "#58a65c";
  ball(p, "#c9a66b", 0, 5, 0, 13, 2.5, 12);        // rim under the shell
  ball(p, shell, 0, 7, 0, 12, 8, 11);              // shell
  for (const [x, z] of [[0, 0], [-5, 5], [5, 5], [-5, -5], [5, -5]]) {
    ball(p, "#3f8a45", x, 13.5 - Math.abs(x) * 0.25, z, 3.6, 1.6, 3.6, { flat: true }); // plates on top
  }
  const head = group(p);
  ball(head, skin, 14, 7, 0, 4.5, 4, 4);
  ball(head, "#000000", 17.3, 8.5, 2, 0.9);
  ball(head, "#000000", 17.3, 8.5, -2, 0.9);
  const legs = group(p);
  turn(ball(legs, skin, 7, 3, 11, 5, 1.5, 3), 0, 0.5, 0);
  turn(ball(legs, skin, 7, 3, -11, 5, 1.5, 3), 0, -0.5, 0);
  ball(legs, skin, -7, 3, 10, 3.5, 1.5, 2.5);
  ball(legs, skin, -7, 3, -10, 3.5, 1.5, 2.5);
  turn(spike(legs, skin, -14, 4, 0, 1.5, 4), 0, 0, Math.PI / 2); // tail
  return { head, legs };
}

function buildOrca3D(p) {
  const black = "#1c1c24", white = "#ffffff";
  ball(p, black, 0, 9, 0, 15, 8, 8);               // body
  ball(p, white, 3, 6, 0, 11, 4.5, 6);             // belly
  ball(p, white, 9, 12, 5.6, 3.2, 1.8, 1.2);       // eye patches
  ball(p, white, 9, 12, -5.6, 3.2, 1.8, 1.2);
  const fin = turn(spike(p, black, -1, 19, 0, 3.5, 10), 0, 0, 0.35); // tall dorsal fin...
  fin.scale.z = 1.1; // ...and thin
  turn(ball(p, black, 5, 3, 8, 4, 1.2, 3), 0, 0.4, 0); // side fins
  turn(ball(p, black, 5, 3, -8, 4, 1.2, 3), 0, -0.4, 0);
  const tail = group(p);
  tail.position.set(-13, 9, 0);
  ball(tail, black, -3, 0, 0, 6, 4, 4);
  turn(ball(tail, black, -9, 1, 4.5, 3, 1, 5), 0, 0.5, 0); // flukes
  turn(ball(tail, black, -9, 1, -4.5, 3, 1, 5), 0, -0.5, 0);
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
  return height;
}
