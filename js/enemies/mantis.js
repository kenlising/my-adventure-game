// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MANTIS SHRIMP (teal, from stage 2): spots you, winds up, then CHARGES
//  in a straight line for 2 damage. Dazed (and harmless) if it crashes
//  into a wall (and hurt if it's a sea urchin!). A buttered mantis
//  charges at enemy shrimp and the boss.
// =====================================================================

const MANTIS_SIGHT = 6 * TILE;   // how far it can see you (pixels)
// (How long it winds up before charging, and how fast it charges, depend
// on how hard the stage is: core/difficulty.js.)
const MANTIS_CHARGE_TIME = 45;   // the longest a charge lasts (frames)
const MANTIS_DAZE = 100;         // frames it's dazed after crashing into a wall
const MANTIS_REST = 90;          // frames before it can charge again
const MANTIS_DAMAGE = 2;         // a charge hits hard!

defineKind("mantis", {
  firstStage: 2,
  maxCount: 6,
  colors: kindColors("#26c6a6", "#0e6655"),
  minimapColor: "#26c6a6",
  act: updateMantis,
  drawExtras: drawMantisExtras,
});

// The mantis's charge, step by step: "windup" -> "charging" -> (crash?
// "dazed") -> rest. Returns true while busy (see act in enemies/kinds.js).
function updateMantis(m, target) {
  if (m.charge === "windup") {
    m.chargeTimer -= 1;
    if (m.chargeTimer <= 0) {
      m.charge = "charging";
      m.chargeTimer = MANTIS_CHARGE_TIME;
    }
    return true;
  }

  if (m.charge === "charging") {
    m.chargeTimer -= 1;
    if (stepCharge(m)) {
      // COMBO: charged into a sea urchin! (world/urchins.js)
      if (urchinTouching(m.x + m.chargeDX, m.y + m.chargeDY, m.size)) spikeShrimp(m);
      // CRASH! Dazed.
      m.charge = "dazed";
      m.chargeTimer = MANTIS_DAZE;
      const c = centerOf(m);
      burst(c.x + Math.sign(m.chargeDX) * 12, c.y + Math.sign(m.chargeDY) * 12, "#bbbbbb", 10);
      if (tileOnScreen(tileOf(m).col, tileOf(m).row)) {
        shake(4, 10);
        beep("bonk");
      }
      return true;
    }
    if (m.state === "buttered" && smashWithCharge(m)) return true;
    if (m.chargeTimer <= 0) endMantisCharge(m); // ran out of steam without hitting anything
    return true;
  }

  if (m.charge === "dazed") {
    m.chargeTimer -= 1;
    if (m.chargeTimer <= 0) endMantisCharge(m);
    return true;
  }

  // Resting after a charge: behave like a normal shrimp for now.
  if (m.chargeRest > 0) {
    m.chargeRest -= 1;
    return false;
  }

  // Can we see the target? Then wind up (aimed at where it is RIGHT NOW).
  const dir = directionTo(m, target);
  if (dir.distance < MANTIS_SIGHT && canSee(m, target) && !hiddenInKelp(target)) { // world/ground.js
    m.charge = "windup";
    m.chargeTimer = Math.round(difficulty("mantisWarning")); // core/difficulty.js
    aimCharge(m, target, difficulty("mantisSpeed") * (kindOf(m).chargeBoost || 1)); // (a giant mantis is faster)
    beep("charge");
    return true;
  }
  return false;
}

function endMantisCharge(m) {
  m.charge = "none";
  m.chargeRest = MANTIS_REST;
}

// A buttered mantis smashes the boss, or the first enemy shrimp it charges
// into (knocking it flying). Returns true if it hit something.
// (An enemy mantis hitting the penguin is handled in enemies/shrimp.js.)
function smashWithCharge(m) {
  if (bossAlive() && touching(m, boss)) {
    damageBoss(MANTIS_DAMAGE);
    shake(4, 8);
    freezeFrame(4);
    endMantisCharge(m);
    return true;
  }
  const victim = touchingBadShrimp(m)[0];
  if (!victim) return false;
  const len = Math.hypot(m.chargeDX, m.chargeDY) || 1;
  pushAway(victim, m.chargeDX / len, m.chargeDY / len, 40); // COMBO: knocked flying!
  if (urchinTouching(victim.x, victim.y, victim.size, 1)) spikeShrimp(victim); // ...into an urchin!
  freezeFrame(4);
  damageShrimp(victim, MANTIS_DAMAGE);
  shake(3, 8);
  endMantisCharge(m);
  return true;
}

// The mantis shrimp's special parts: a big folded punching claw in front,
// and two big round eyes on stalks. (Drawn facing right, like the body.)
function drawMantisExtras() {
  // Punching claw (pink with a white tip)
  ctx.fillStyle = "#e84393";
  ctx.strokeStyle = "#8e1d5a";
  ctx.lineWidth = 1;
  outlinedEllipse(11, 3, 5, 3, 0.5);
  ctx.fillStyle = "#ffffff";
  drawEllipse(14, 5, 1.8, 1.8);

  // Eye stalks with big striped eyes
  ctx.strokeStyle = "#0e6655";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, -6); ctx.lineTo(7, -10);
  ctx.moveTo(10, -6); ctx.lineTo(12, -10);
  ctx.stroke();
  for (const ex of [7, 12]) {
    ctx.fillStyle = "#f1c40f";
    drawEllipse(ex, -11, 2.5, 2.5);
    ctx.fillStyle = "#000000";
    ctx.fillRect(ex - 2.5, -11.5, 5, 1);
  }
}
