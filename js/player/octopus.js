// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  OCTOPUS (free it from the Jellyfish Queen's cage, stage 10)
//  SKILL - GOBBLE: a tentacle shoots out and EATS a shrimp (or a sea
//  urchin, or a baby jellyfish): +1 health, and you COPY its power.
//    Quick tap: it grabs the nearest one you can see.
//    Hold to aim (or flick on phones): it grabs one that way.
//  Using the skill clears the power you had: powers never stack.
//  (A tentacle that hits a cracked wall smashes it, too.)
//
//  The powers (they last POWER_TIME):
//    shrimp  - SPEED:  you move faster
//    mantis  - CHARGE: SPACE / USE dashes the way you aim, hitting shrimp
//    pistol  - BUBBLE: SPACE / USE shoots a bubble the way you aim
//    hermit  - SHELL:  every hit does 1 less damage (pokes do nothing)
//    urchin  - SPIKY:  nothing can hurt you, and shrimp you touch get hurt
//    jelly   - STING:  SPACE / USE zaps everything around you
//  Mini bosses and bosses are too big to eat.
// =====================================================================

const GOBBLE_REACH = 112;   // how far the tentacle reaches (pixels, 3.5 tiles)
const GOBBLE_TIME = 14;     // frames for the tentacle to shoot out and back
const GOBBLE_AIM_CONE = 0.6; // when aiming, it grabs things this close to the aim (radians)
const GOBBLE_MISS_COOLDOWN = 60; // a miss only needs a second to recharge
const POWER_TIME = 600;     // frames a copied power lasts (10 seconds)
const POWER_SPEED_BOOST = 1.5;
const DASH_TIME = 16;       // the mantis power's dash
const DASH_SPEED = 9;
const DASH_DAMAGE = 2;
const POWER_COOLDOWN = { charge: 60, bubble: 25, sting: 45 }; // frames between dashes / shots
const SPIKY_DAMAGE = 1;     // touching a shrimp while spiky
const STING_RADIUS = 80;    // the jelly power's zap (pixels, 2.5 tiles)
const STING_DAMAGE = 1;

// What you get from eating each kind of thing.
const POWERS = {
  normal: { id: "speed", name: "SPEED" },
  mantis: { id: "charge", name: "MANTIS CHARGE" },
  pistol: { id: "bubble", name: "BUBBLE SHOT" },
  hermit: { id: "shell", name: "HERMIT SHELL" },
  urchin: { id: "spiky", name: "SPIKY" },
  jelly: { id: "sting", name: "JELLY STING" },
};

defineAnimal("octopus", {
  name: "Octopus",
  cageStage: 10,        // the Jellyfish Queen keeps it in a cage (boss/cage.js)
  maxHp: 6,
  speed: 2.9,
  skillName: "Gobble",
  skillButton: "EAT",
  skillText: "Eat a shrimp, copy its power!",
  skillTime: GOBBLE_TIME,
  skillCooldown: 240,   // 4 seconds
  waddle: 0.1,
  mouth: [9, -2],
  aimReach: GOBBLE_REACH,
  startSkill: startGobble,
  skillStep: gobbleStep,
  drawShape: drawOctopusShape,     // player/octopus-draw.js
  skillPose: drawGobblePose,
});


// ---------------------------------------------------------------------
// GOBBLE (the skill)
// ---------------------------------------------------------------------

function startGobble() {
  clearPower(); // powers never stack: using the skill clears the old one
  const target = pickGobbleTarget(player.skillAimed);
  player.gobble = target || { miss: true, ...gobbleMissPoint() };
  playSound("dive", 0.4);
}

// Mid-gobble: stand still while the tentacle shoots out (it eats halfway).
function gobbleStep() {
  if (player.skillTime === Math.ceil(GOBBLE_TIME / 2)) finishGobble();
  return { dx: 0, dy: 0 };
}

// What can the tentacle grab? Enemy shrimp (not giants), sea urchins and
// the Jellyfish Queen's babies (boss/bubbles.js),
// in reach and in sight. Aimed: the nearest one that way. A tap: the nearest.
function pickGobbleTarget(aimed) {
  const c = centerOf(player);
  const options = [];
  for (const s of enemies) {
    if (s.gone || !isBadShrimp(s) || isMiniBoss(s)) continue; // enemies/shrimp.js, enemies/giants.js
    const t = centerOf(s);
    options.push({ x: t.x, y: t.y, shrimp: s });
  }
  for (const b of bubbles) {
    if (b.jelly) options.push({ ...centerOf(b), jelly: b });
  }
  forEachTile((tile, col, row) => {
    if (tile === "U") options.push({ ...tileCenter(col, row), col, row }); // world/urchins.js
  });

  const aim = Math.atan2(player.aimY, player.aimX);
  let best = null;
  for (const o of options) {
    const distance = Math.hypot(o.x - c.x, o.y - c.y);
    if (distance > GOBBLE_REACH + 12) continue;
    if (aimed) {
      let off = Math.abs(Math.atan2(o.y - c.y, o.x - c.x) - aim);
      if (off > Math.PI) off = Math.PI * 2 - off;
      if (off > GOBBLE_AIM_CONE) continue;
    }
    if (!clearLine(c, o)) continue;
    if (!best || distance < best.distance) best = { ...o, distance };
  }
  return best;
}

// Is there nothing solid in the way? (Like canSee, but sea urchins at the
// far end count as reachable.)
function clearLine(from, to) {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 8);
  for (let i = 1; i < steps; i++) {
    const tile = tileAt(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    if (isSolid(tile) && tile !== "U") return false;
  }
  return true;
}

// Nothing to grab: the tentacle shoots out the way you aimed, as far as it
// goes (or until it hits a wall).
function gobbleMissPoint() {
  const c = centerOf(player);
  const len = Math.hypot(player.aimX, player.aimY) || 1;
  for (let d = 8; d <= GOBBLE_REACH; d += 8) {
    const x = c.x + (player.aimX / len) * d;
    const y = c.y + (player.aimY / len) * d;
    if (isSolid(tileAt(x, y))) return { x, y, wall: { col: Math.floor(x / TILE), row: Math.floor(y / TILE) } };
  }
  return { x: c.x + (player.aimX / len) * GOBBLE_REACH, y: c.y + (player.aimY / len) * GOBBLE_REACH };
}

// The tentacle reached it: eat it! (Or, if it missed, maybe smash a wall.)
function finishGobble() {
  const g = player.gobble;
  if (!g) return;
  if (g.miss) {
    if (g.wall && map[g.wall.row][g.wall.col] === "C") breakCrack(g.wall.col, g.wall.row); // world/rooms.js
    player.skillCooldown = Math.min(player.skillCooldown, GOBBLE_MISS_COOLDOWN);
    return;
  }
  let kind;
  if (g.shrimp) {
    if (g.shrimp.gone) return; // something else got it first
    kind = g.shrimp.kind;
    g.shrimp.gone = true;
    shrimpDied(g.shrimp); // enemies/respawn.js: a new one comes later
  } else if (g.jelly) {
    const i = bubbles.indexOf(g.jelly);
    if (i < 0) return; // it popped first
    bubbles.splice(i, 1);
    kind = "jelly";
  } else {
    if (map[g.row][g.col] !== "U") return;
    kind = "urchin";
    map[g.row][g.col] = ".";
  }
  const power = POWERS[kind] || POWERS.normal;
  player.power = power.id;
  player.powerTime = POWER_TIME;
  player.powerCooldown = 0;
  healPlayer(1); // player/player.js
  celebrate(g.x, g.y, { color: "#c39bd3", particles: 18, text: "+40", textColor: "#f7dc6f", beep: "defeat", score: 40 });
  const c = centerOf(player);
  floatText(c.x, c.y - 30, power.name + "!", "#d7bde2");
  message = "Gobbled! You've got " + power.name + " for a while" +
            (POWER_COOLDOWN[power.id] ? " (" + controlName("weapon") + " to use it)." : "."); // ui/tutorial.js
}


// ---------------------------------------------------------------------
// THE POWERS
// ---------------------------------------------------------------------

function clearPower() {
  player.power = null;
  player.powerTime = 0;
  player.dashTime = 0;
}

// Every frame (from updatePlayer in player/player.js): the power wears off.
function updatePower() {
  warnRunningOut(player.powerTime); // player/weapons.js
  tick(player, "powerCooldown");
  if (player.power && tick(player, "powerTime")) {
    message = "Your power wore off.";
    clearPower();
  }
}

// Does the weapon button use your power right now (instead of ice or fire)?
function powerUsesWeaponButton() {
  return player.power in POWER_COOLDOWN;
}

// The weapon button, with the mantis or pistol power (player/weapons.js).
function usePower() {
  if (player.powerCooldown > 0 || player.dashTime > 0) return;
  player.powerCooldown = POWER_COOLDOWN[player.power];
  const len = Math.hypot(player.aimX, player.aimY) || 1;
  const ax = player.aimX / len;
  const ay = player.aimY / len;
  if (player.power === "charge") {
    player.dashTime = DASH_TIME;
    player.dashHits = new Set(); // each shrimp only gets hit once per dash
    beep("charge");
  } else if (player.power === "sting") {
    sting();
  } else {
    const c = centerOf(player);
    bubbles.push({ x: c.x - 5, y: c.y - 5, size: 10, dx: ax * 5, dy: ay * 5, life: 90, friendly: true }); // boss/bubbles.js
    beep("snap");
  }
}

// The jelly power: a stinging zap ring hurts everything close by.
function sting() {
  const c = centerOf(player);
  ring(c.x, c.y, STING_RADIUS, "#f78fe0"); // shared/effects.js
  burst(c.x, c.y, "#f78fe0", 14, 3);
  beep("snap");
  for (const s of enemies) {
    if (s.gone || !isBadShrimp(s)) continue;
    const t = centerOf(s);
    if (Math.hypot(t.x - c.x, t.y - c.y) > STING_RADIUS + s.size / 2) continue;
    if (isMiniBoss(s)) hurtMiniBoss(s, STING_DAMAGE);
    else damageShrimp(s, STING_DAMAGE);
  }
  if (bossAlive()) {
    const b = centerOf(boss);
    if (Math.hypot(b.x - c.x, b.y - c.y) <= STING_RADIUS + boss.size / 2) damageBoss(STING_DAMAGE); // boss/boss.js
  }
  // Baby jellyfish nearby pop, too.
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = centerOf(bubbles[i]);
    if (bubbles[i].jelly && Math.hypot(b.x - c.x, b.y - c.y) <= STING_RADIUS) bubbles.splice(i, 1);
  }
}

// Mid-dash (the mantis power): fast, the way you aimed.
function dashStep() {
  player.dashTime -= 1;
  const len = Math.hypot(player.aimX, player.aimY) || 1;
  return { dx: (player.aimX / len) * DASH_SPEED, dy: (player.aimY / len) * DASH_SPEED };
}

// How much faster you walk (the speed power).
function powerSpeed() {
  return player.power === "speed" ? POWER_SPEED_BOOST : 1;
}

// How much a hit hurts you (the shell and spiky powers).
function powerDamage(damage) {
  if (player.power === "spiky") return 0;
  if (player.power === "shell") return Math.max(0, damage - 1);
  return damage;
}

// Bumping into a shrimp, dashing or spiky: it gets hurt instead of you.
// Returns true if the power handled it. (enemies/shrimp.js)
function powerTouchesShrimp(shrimp) {
  if (player.dashTime > 0) {
    if (player.dashHits.has(shrimp)) return true;
    player.dashHits.add(shrimp);
    if (isMiniBoss(shrimp)) hurtMiniBoss(shrimp, DASH_DAMAGE);
    else damageShrimp(shrimp, DASH_DAMAGE);
    return true;
  }
  if (player.power === "spiky") {
    if ((shrimp.spikedTime || 0) > frameCount) return true; // just hit it: give it a moment
    shrimp.spikedTime = frameCount + 30;
    if (isMiniBoss(shrimp)) hurtMiniBoss(shrimp, SPIKY_DAMAGE);
    else damageShrimp(shrimp, SPIKY_DAMAGE);
    return true;
  }
  return false;
}
