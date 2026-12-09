// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ENEMY COMBAT: hurting, freezing, cooking and shattering shrimp,
//  and buttered shrimp fighting for you.
// =====================================================================

const FREEZE_TIME = 300;     // frames a shrimp stays frozen (60 frames = 1 second)
const FIRE_DAMAGE = 0.1;     // health lost per frame in the fire (3 / 0.1 = 30 frames to cook)
const ATTACK_DELAY = 45;     // frames between a buttered shrimp's hits
const CHILI_SHRIMP_HEAL = 2; // health you get back from eating chili shrimp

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
    celebrate(c.x, c.y, { color: "#ff8f70", particles: 14, beep: "defeat", text: "+40", textColor: "#f7dc6f", score: 40 });
    message = "A buttered shrimp defeated another shrimp!";
  }
}

// An ice cube hit a shrimp.
function freezeShrimp(shrimp) {
  if (isMiniBoss(shrimp)) return hurtMiniBoss(shrimp, MINI_BOSS_ICE_DAMAGE); // enemies/giants.js: too big to freeze
  if (!isBadShrimp(shrimp) || kindOf(shrimp).iceProof) return;
  shrimp.state = "frozen";
  shrimp.frozenTime = FREEZE_TIME;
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
  if (steamed) {
    celebrate(c.x, c.y, { color: "#ffffff", particles: 26, speed: 3.5, text: "+80 STEAMED!",
                          shake: [3, 8], freeze: 5, beep: "defeat", score: 80 });
    stats.combos += 1;
    message = "COMBO! Ice + fire = instant steamed shrimp!";
  } else {
    celebrate(c.x, c.y, { color: "#ff9800", particles: 16, speed: 3, text: "+50",
                          shake: [3, 8], beep: "defeat", score: 50 });
    message = "You made chili shrimp! Eat it when you're hurt.";
  }
}

// COMBO: belly-diving into a frozen shrimp smashes it to pieces!
function shatterShrimp(shrimp) {
  shrimp.gone = true;
  shrimpDied(shrimp);
  const c = centerOf(shrimp);
  burst(c.x, c.y, "#ffffff", 10, 2);
  celebrate(c.x, c.y, { color: "#aee6ff", particles: 30, speed: 4.5, text: "+60 SHATTER!",
                        shake: [6, 12], freeze: 6, sound: ["ice", 0.7], beep: "defeat", score: 60 });
  stats.combos += 1;
  message = "COMBO! You shattered a frozen shrimp!";
}
