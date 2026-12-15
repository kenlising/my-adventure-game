// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ENEMY COMBAT: hurting, freezing, cooking and shattering shrimp,
//  and buttered shrimp fighting for you.
// =====================================================================

const FREEZE_TIME = 300;     // frames a shrimp stays frozen (60 frames = 1 second)
const FIRE_DAMAGE = 0.1;     // health lost per frame in the fire (3 / 0.1 = 30 frames to cook)
const ATTACK_DELAY = 45;     // frames between a buttered shrimp's hits
const CHILI_SHRIMP_HEAL = 2; // health you get back from eating chili shrimp

// ---------------------------------------------------------------------
// STREAKS: beat shrimp quickly, one after another, for more points!
// Beat the next one within STREAK_TIME to keep the streak going:
//   shrimp 1-3: normal points, 4-6: x2, 7-9: x3, 10 and on: x4.
// ---------------------------------------------------------------------
const STREAK_TIME = 240;   // frames you have to beat the next shrimp (4 seconds)
const STREAK_STEP = 3;     // every 3 shrimp, the multiplier goes up by 1...
const STREAK_MAX = 4;      // ...up to x4
const streak = { count: 0, timer: 0 };

function streakMultiplier() {
  return Math.min(STREAK_MAX, 1 + Math.floor(Math.max(0, streak.count - 1) / STREAK_STEP));
}

// A shrimp was beaten: count it in the streak, maybe drop a fish snack
// (world/snacks.js), and return the points it's worth (base x multiplier).
function shrimpBeaten(shrimp, base) {
  stats.beaten += 1;
  if (shrimp.kind === "puffer") earnTrophy("puffer"); // ui/achievements.js
  const before = streakMultiplier();
  streak.count = streak.timer > 0 ? streak.count + 1 : 1;
  streak.timer = STREAK_TIME;
  stats.bestStreak = Math.max(stats.bestStreak, streak.count); // ui/screens.js
  const times = streakMultiplier();
  if (times > before) {
    const c = centerOf(player);
    floatText(c.x, c.y - 34, "STREAK x" + times + "!", "#ff9ff3");
    beep("upgrade");
  }
  maybeDropSnack(shrimp);
  return base * times * championBeaten(shrimp); // enemies/champions.js: a champion is worth double
}

// "+80", or "+160 (x2)" during a streak.
function pointsText(points) {
  return "+" + points + (streakMultiplier() > 1 ? " (x" + streakMultiplier() + ")" : "");
}

// Called every frame (enemies/shrimp.js): too slow, and the streak ends.
function updateStreak() {
  if (tick(streak, "timer")) streak.count = 0;
}

// A new stage (world/stage.js): start counting again.
function resetStreak() {
  streak.count = 0;
  streak.timer = 0;
}

// Buttered shrimp: chase the nearest enemy shrimp and nibble it. With
// none left, nibble the boss; with no boss either, follow you like a pet.
function huntOtherShrimp(shrimp) {
  const target = nearestShrimp(shrimp, isBadShrimp, Infinity);
  if (target) {
    chase(shrimp, target, HUNT_SPEED, 0);
    tryAttack(shrimp, target);
  } else if (bossAlive()) {
    chase(shrimp, boss, HUNT_SPEED, 0);
    if (touching(shrimp, boss) && shrimp.attackCooldown === 0) {
      shrimp.attackCooldown = ATTACK_DELAY;
      damageBoss(1);
    }
  } else {
    chase(shrimp, player, shrimpSpeed(), 48);
  }
}

// The closest other shrimp that passes the "wanted" test, within
// maxDistance pixels (or null).
function nearestShrimp(shrimp, wanted, maxDistance) {
  let best = null;
  let closest = maxDistance;
  for (const other of enemies) {
    if (other !== shrimp && !other.gone && wanted(other)) {
      const d = directionTo(shrimp, other).distance;
      if (d < closest) {
        closest = d;
        best = other;
      }
    }
  }
  return best;
}

// Every enemy shrimp touching a thing (an ice cube, a flame, a bubble...).
function touchingBadShrimp(thing, forgiveness = 4) {
  return enemies.filter(s => s !== thing && !s.gone && isBadShrimp(s) && touching(s, thing, forgiveness));
}

// If the attacker is touching the target and ready, hit it for 1 health.
function tryAttack(attacker, target) {
  if (!touching(attacker, target) || attacker.attackCooldown > 0) return;
  attacker.attackCooldown = ATTACK_DELAY;
  damageShrimp(target, 1);
}

// Take health away from a shrimp (its kind's armor may soak some up),
// and handle it being defeated.
function damageShrimp(target, amount) {
  if (target.gone) return; // already defeated this frame
  target.hp -= amount * kindOf(target).armor;
  target.hitFlash = 12;
  if (target.hp > 0) return;

  target.gone = true;
  shrimpDied(target);
  if (isMiniBoss(target)) return defeatMiniBoss(target); // enemies/giants.js
  const c = centerOf(target);
  if (target.state === "buttered") {
    celebrate(c.x, c.y, { color: "#f4d03f", particles: 14, beep: "defeat" });
    message = "Oh no! One of your buttered shrimp was defeated!";
  } else {
    const points = shrimpBeaten(target, 40);
    celebrate(c.x, c.y, { color: "#ff8f70", particles: 14, beep: "defeat", text: pointsText(points), textColor: "#f7dc6f", score: points });
    message = "A buttered shrimp defeated another shrimp!";
  }
}

// An ice cube hit a shrimp.
function freezeShrimp(shrimp) {
  if (isMiniBoss(shrimp)) return hurtMiniBoss(shrimp, MINI_BOSS_ICE_DAMAGE); // enemies/giants.js: too big to freeze
  if (!isBadShrimp(shrimp) || kindOf(shrimp).iceProof) return;
  shrimp.state = "frozen";
  shrimp.frozenTime = FREEZE_TIME + player.freezeBonus; // (Deep Freeze: world/chest.js)
  resetSkills(shrimp); // a frozen shrimp can't charge or shoot
  const c = centerOf(shrimp);
  celebrate(c.x, c.y, { color: "#aee6ff", particles: 12, sound: ["ice", 0.5] });
  message = "Frozen solid!";
}

// Called every frame a shrimp is in the fire breath.
function burnShrimp(shrimp) {
  if (!isBadShrimp(shrimp)) return;
  if (isMiniBoss(shrimp)) return hurtMiniBoss(shrimp, MINI_BOSS_FIRE_DAMAGE); // too big to cook: it just burns

  // COMBO: fire on a FROZEN shrimp makes a burst of steam that cooks it
  // instantly! (Ice first, then fire.)
  const steamed = shrimp.state === "frozen";
  shrimp.hp = steamed ? 0 : shrimp.hp - FIRE_DAMAGE;
  if (shrimp.hp > 0) return;

  shrimp.hp = 0;
  shrimp.state = "cooked";
  resetSkills(shrimp);
  shrimpDied(shrimp); // a new shrimp will show up somewhere later
  stats.cooked += 1;
  const c = centerOf(shrimp);
  const points = shrimpBeaten(shrimp, steamed ? 80 : 50);
  if (steamed) {
    celebrate(c.x, c.y, { color: "#ffffff", particles: 26, speed: 3.5, text: pointsText(points) + " STEAMED!",
                          shake: [3, 8], freeze: 5, beep: "defeat", score: points });
    stats.combos += 1;
    message = "COMBO! Ice + fire = instant steamed shrimp!";
  } else {
    celebrate(c.x, c.y, { color: "#ff9800", particles: 16, speed: 3, text: pointsText(points),
                          shake: [3, 8], beep: "defeat", score: points });
    message = "You made chili shrimp! Eat it when you're hurt.";
  }
}

// YOU hit a shrimp (a bop: player/weapons.js, or the belly dive): it
// loses health (its armor may soak some up), flashes, and gets knocked
// back (dirX, dirY = which way, push = how many pixels). Beaten = +points.
function hitShrimp(shrimp, damage, dirX, dirY, push, points = 30) {
  if (isMiniBoss(shrimp)) return hurtMiniBoss(shrimp, damage); // enemies/giants.js
  if (!isBadShrimp(shrimp)) return;
  shrimp.hp -= damage * kindOf(shrimp).armor;
  shrimp.hitFlash = 12;
  pushAway(shrimp, dirX, dirY, push); // shared/motion.js (stops at walls)
  if (urchinTouching(shrimp.x, shrimp.y, shrimp.size, 1)) spikeShrimp(shrimp); // world/urchins.js: COMBO, into the spikes!
  if (shrimp.gone || shrimp.hp > 0) return;
  shrimp.gone = true;
  shrimpDied(shrimp);
  const c = centerOf(shrimp);
  const score = shrimpBeaten(shrimp, points);
  celebrate(c.x, c.y, { color: "#ff8f70", particles: 14, beep: "defeat", text: pointsText(score), textColor: "#f7dc6f", score });
  message = streakMultiplier() > 1 ? "You beat a shrimp! Streak: " + streak.count + "!" : "You beat a shrimp!";
}

// The belly dive slams into a shrimp: it's knocked flying and sees stars
// (once per dive, so sliding through it doesn't hit it every frame).
const DIVE_SHRIMP_DAMAGE = 1;
const DIVE_SHRIMP_PUSH = 40;
const DIVE_STUN_TIME = 45;   // frames of dizzy stars
function diveIntoShrimp(shrimp) {
  if (player.skillShrimpHits.has(shrimp)) return;
  player.skillShrimpHits.add(shrimp);
  resetSkills(shrimp); // knocks a mantis out of its charge
  const dir = directionTo(player, shrimp);
  const c = centerOf(shrimp);
  celebrate(c.x, c.y, { color: "#ffffff", particles: 10, speed: 3, shake: [3, 6], beep: "bonk" });
  hitShrimp(shrimp, DIVE_SHRIMP_DAMAGE, dir.x, dir.y, DIVE_SHRIMP_PUSH, 40);
  if (!shrimp.gone) {
    shrimp.stunTime = DIVE_STUN_TIME;
    message = "BONK! Your dive knocked the shrimp silly!";
  }
}

// COMBO: belly-diving into a frozen shrimp smashes it to pieces!
function shatterShrimp(shrimp) {
  shrimp.gone = true;
  shrimpDied(shrimp);
  const c = centerOf(shrimp);
  burst(c.x, c.y, "#ffffff", 10, 2);
  const points = shrimpBeaten(shrimp, 60);
  celebrate(c.x, c.y, { color: "#aee6ff", particles: 30, speed: 4.5, text: pointsText(points) + " SHATTER!",
                        shake: [6, 12], freeze: 6, sound: ["ice", 0.7], beep: "defeat", score: points });
  stats.combos += 1;
  message = "COMBO! You shattered a frozen shrimp!";
}
