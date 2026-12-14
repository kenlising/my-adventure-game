// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ANIMALS: who you can play as. Each animal has its own health, speed
//  and SPECIAL SKILL (SHIFT, or the skill button on phones), and new
//  ones unlock as you get further (your best stage is saved: core/save.js).
//
//  Each animal lives in its own file (penguin.js, seal.js, puffin.js, ...)
//  and adds itself here with defineAnimal(). To add a new animal, copy
//  one of those files.
// =====================================================================

const ANIMALS = {};       // every animal, by id ("penguin", "seal", ...)
const ANIMAL_ORDER = [];  // their ids, in the order they unlock (for the title screen)

// Add an animal. The settings:
//   name          "Seal"
//   cageStage     the stage where a boss or mini boss keeps it in a cage
//                 for you to free (boss/cage.js). null = no cage.
//   winReward     true = you get it by beating the final boss (ui/screens.js)
//   maxHp, speed  health, and walking speed (pixels per frame)
//   skillName     "Bounce" (the title screen and HUD)
//   skillButton   a short label for the skill button on phones, like "DIVE"
//   skillText     what the skill does, in a few words (the title screen)
//   skillTime     frames the skill lasts
//   skillCooldown frames before it can be used again
//   startSkill()  (optional) when the skill starts
//   skillStep()   every frame while it's on: returns where to move, { dx, dy }
//                 (add "flying: true" to fly over sea urchins)
//   endSkill()    (optional) when it ends (the seal lands!)
//   contactHits   true = bumping into things mid-skill hits them (the penguin's dive)
//   touchEnemy(target)  (optional) mid-skill, bumped into a shrimp or the boss:
//                 return true if the skill dealt with it (the turtle's spin)
//   breaksWalls   true = bumping into a cracked wall mid-skill breaks it (world/rooms.js)
//   aimReach      how long the aiming arrow is (about how far the skill goes, pixels)
//   waddle        how much it rocks side to side when walking
//   mouth         [x, y] of its mouth (for the spicy smoke puffs)
//   drawShape(usingSkill)  draw it facing right, centered on (0, 0)
//   skillPose()   (optional) move/tilt the drawing while the skill is on
function defineAnimal(id, settings) {
  ANIMALS[id] = { id, waddle: 0.15, mouth: [13, -6], contactHits: false, breaksWalls: false, aimReach: 96, ...settings };
  ANIMAL_ORDER.push(id);
  const order = id => (ANIMALS[id].winReward ? 999 : ANIMALS[id].cageStage || 0);
  ANIMAL_ORDER.sort((a, b) => order(a) - order(b));
}

// The animal you're playing as right now.
function animal() {
  return ANIMALS[player.animal];
}

// Can you pick this animal yet? Yes if you start with it, or once you've
// freed it from its cage (core/save.js remembers which you've freed).
// (ANIMAL_ORDER.includes: only real animals, never a strange name from saved data.)
function isUnlocked(id) {
  if (!ANIMAL_ORDER.includes(id)) return false;
  const a = ANIMALS[id];
  return (!a.cageStage && !a.winReward) || freedAnimals.includes(id);
}

// Become this animal, fresh: its own health, speed and skill. (A new game.)
function becomeAnimal(id) {
  const a = ANIMALS[id];
  player.animal = id;
  player.maxHp = a.maxHp + gentleHp(); // core/settings.js: gentle mode gives extra health
  player.hp = player.maxHp;
  player.speed = a.speed;
  player.skillCooldownMax = a.skillCooldown;
  player.skillTime = 0;
  player.skillCooldown = 0;
  clearPower(); // player/octopus.js
}

// Change animal in the middle of a game (the pause menu: ui/pause.js).
// You keep your upgrades and the same share of your health, and the new
// animal's skill starts recharging (so switching can't skip a cooldown).
function switchAnimal(id) {
  if (!isUnlocked(id) || id === player.animal) return false;
  const old = animal();
  const healthShare = player.hp / player.maxHp;
  const extraHp = player.maxHp - old.maxHp;                         // health upgrades
  const extraSpeed = player.speed - old.speed;                      // speed upgrades
  const fasterSkill = old.skillCooldown - player.skillCooldownMax;  // skill upgrades
  becomeAnimal(id);
  const a = animal();
  player.maxHp = Math.max(1, a.maxHp + extraHp);
  player.hp = clamp(Math.round(healthShare * player.maxHp), 1, player.maxHp);
  player.speed = a.speed + extraSpeed;
  player.skillCooldownMax = Math.max(60, a.skillCooldown - fasterSkill);
  player.skillCooldown = player.skillCooldownMax;
  player.aiming = false;
  player.gobble = null;
  rememberAnimal(id); // core/save.js
  return true;
}
