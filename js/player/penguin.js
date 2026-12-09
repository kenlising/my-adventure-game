// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PENGUIN (you start with it): balanced health and speed.
//  SKILL - BELLY DIVE: flop onto your belly and slide super fast in the
//  way you're facing. Nothing can hurt you mid-slide, and you SMASH
//  frozen shrimp (and a dazed Prawn King) you slide into. No steering!
// =====================================================================

const DIVE_SPEED = 8;    // pixels per frame while sliding (walking is 3)
const DIVE_TIME = 16;    // frames the slide lasts (16 x 8 = 128 pixels = 4 tiles)

defineAnimal("penguin", {
  name: "Penguin",
  cageStage: null,      // you start with the penguin
  maxHp: 5,
  speed: 3,
  skillName: "Belly Dive",
  skillButton: "DIVE",
  skillText: "Slide fast, smash ice!",
  skillTime: DIVE_TIME,
  skillCooldown: 300,    // 5 seconds
  contactHits: true,     // what you slide into gets hit (enemies/shrimp.js, boss/boss.js)
  breaksWalls: true,     // and cracked walls crumble (world/rooms.js)
  aimReach: DIVE_SPEED * DIVE_TIME, // the slide goes this far
  startSkill: startDive,
  skillStep: diveStep,
  drawShape: drawPenguinShape, // player/penguin-draw.js
  skillPose: drawDivePose,
});

function startDive() {
  playSound("dive", 0.6);
  const c = centerOf(player);
  burst(c.x, c.y + 8, "#dddddd", 8, 2); // a puff of dust as we flop down
}

// Slide fast in the direction we're aiming.
function diveStep() {
  if (frameCount % 2 === 0) {
    const c = centerOf(player);
    burst(c.x, c.y + 6, "#e8e8e8", 2, 0.8); // a trail of little snow puffs
  }
  const len = Math.hypot(player.aimX, player.aimY);
  return { dx: (player.aimX / len) * DIVE_SPEED, dy: (player.aimY / len) * DIVE_SPEED };
}
