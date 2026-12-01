// =====================================================================
//  ANIMALS: who you can play as. Each animal has its own health, speed
//  and SPECIAL SKILL (SHIFT, or the skill button on phones), and new
//  ones unlock as you get further (your best stage is saved: core/save.js).
//
//  Each animal lives in its own file (penguin.js, seal.js, puffin.js)
//  and adds itself here with defineAnimal(). To add a new animal, copy
//  one of those files.
// =====================================================================

const ANIMALS = {};       // every animal, by id ("penguin", "seal", ...)
const ANIMAL_ORDER = [];  // their ids, in the order they unlock (for the title screen)

// Add an animal. The settings:
//   name          "Seal"
//   unlockStage   reach this stage (in any game) to unlock it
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
//   breaksWalls   true = bumping into a cracked wall mid-skill breaks it (world/rooms.js)
//   waddle        how much it rocks side to side when walking
//   mouth         [x, y] of its mouth (for the spicy smoke puffs)
//   drawShape(usingSkill)  draw it facing right, centered on (0, 0)
//   skillPose()   (optional) move/tilt the drawing while the skill is on
function defineAnimal(id, settings) {
  ANIMALS[id] = { id, waddle: 0.15, mouth: [13, -6], contactHits: false, breaksWalls: false, ...settings };
  ANIMAL_ORDER.push(id);
  ANIMAL_ORDER.sort((a, b) => ANIMALS[a].unlockStage - ANIMALS[b].unlockStage);
}

// The animal you're playing as right now.
function animal() {
  return ANIMALS[player.animal];
}

// Can you pick this animal yet? (The first one is always unlocked.)
// (ANIMAL_ORDER.includes: only real animals, never a strange name from saved data.)
function isUnlocked(id) {
  return ANIMAL_ORDER.includes(id) && ANIMALS[id].unlockStage <= Math.max(1, bestStage); // core/save.js
}

// Which animals get unlocked by going from best stage "before" to "after"?
function animalsUnlockedBetween(before, after) {
  return ANIMAL_ORDER.filter(id => {
    const at = ANIMALS[id].unlockStage;
    return at > Math.max(1, before) && at <= after;
  });
}

// Become this animal, fresh: its own health, speed and skill. (A new game.)
function becomeAnimal(id) {
  const a = ANIMALS[id];
  player.animal = id;
  player.maxHp = a.maxHp;
  player.hp = a.maxHp;
  player.speed = a.speed;
  player.skillCooldownMax = a.skillCooldown;
  player.skillTime = 0;
  player.skillCooldown = 0;
}
