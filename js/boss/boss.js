// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  BOSSES: one on every 5th stage (see world/map.js), each different:
//    Stage 5  - the PRAWN KING
//    Stage 10 - the JELLYFISH QUEEN (floats over walls!)
//    Stage 15 - the LOBSTER EMPEROR (the final boss: beat him to win!)
//
//  A boss slowly closes in on you, then picks an attack. Every attack has
//  a WARNING first, so you can react:
//    Slam   - a red circle grows around him, then BOOM (2 damage inside)
//    Spray  - he puffs up, then shoots a ring of bubbles (1 damage each)
//    Charge - he trembles with a red "!", then charges. If he crashes into
//             a wall, he's DAZED (double damage, and you can dive into him)
//    Summon - he glows, and minions appear that chase you
//    Zap    - (Queen) a ring glows around her, then stings (1 damage)
//    Sweep  - (Queen) stinging tentacles sweep around her: step over them!
//             Afterwards she's TIRED (double damage)
//    Babies - (Queen) baby jellyfish drift toward you
//    Crush  - (Emperor) a red target appears where you stand, then his
//             claws slam down there (2 damage)
//  Below half health a boss gets ANGRY: faster, and attacks more often.
//  (Drawing them is in boss/boss-draw.js.)
// =====================================================================

const BOSS_SIZE = 64;              // 2 tiles wide
const BOSS_IDLE_TIME = 90;         // frames between attacks (angry: shorter)
const BOSS_DAZE_TIME = 150;        // frames dazed after crashing into a wall (or tired)
const BOSS_MAX_MINIONS = 4;        // he won't summon if this many minions are around
const BOSS_FIRE_DAMAGE = 0.04;     // per frame in fire breath
const BOSS_DIVE_DAMAGE = 4;        // diving into him while he's dazed
const BOSS_SLAM_RADIUS = 100;      // pixels: how far the slam reaches
const BOSS_CHARGE_SPEED = 6;
const ZAP_RADIUS = 110;            // the Queen's zap
const SWEEP_TIME = 150;            // frames her tentacles sweep
const SWEEP_LENGTH = 230;          // how long her tentacles are (pixels)
const SWEEP_TURN = 0.022;          // how fast they turn (radians per frame)
const CRUSH_RADIUS = 52;           // the Emperor's claw crush

// Each boss: its name, health and speed, and which attacks it uses (the
// numbers are how likely each one is, compared with the others).
const BOSS_TYPES = {
  prawn: {
    name: "PRAWN KING", hp: 30, speed: 0.8, armor: 1, minion: "normal",
    attacks: { slam: 2, spray: 2, charge: 2, summon: 1 },
  },
  jelly: {
    name: "JELLYFISH QUEEN", hp: 55, speed: 0.7, armor: 1, flying: true,
    attacks: { zap: 2, sweep: 2, babies: 2 },
  },
  lobster: {
    name: "LOBSTER EMPEROR", hp: 90, speed: 0.9, armor: 0.5, minion: "hermit", // armored: half damage (unless dazed)
    attacks: { crush: 3, spray: 2, charge: 2, summon: 1 },
  },
};

// Which boss is on a stage.
function bossTypeFor(stageNumber) {
  if (stageNumber > 15) return endlessBossFor(stageNumber);
  if (stageNumber >= 15) return "lobster";
  if (stageNumber >= 10) return "jelly";
  return "prawn";
}

const boss = {
  alive: false,
  type: "prawn",     // a key of BOSS_TYPES
  x: 0, y: 0, size: BOSS_SIZE,
  hp: 0, maxHp: 0,
  facing: 1,
  walkTime: 0,
  state: "idle",     // "idle", "windup", "charging", "sweeping", "dazed" or "recover"
  attack: null,      // which attack it's winding up
  timer: 0,
  windup: 0,         // how long this wind-up lasts (for the warning pictures)
  chargeDX: 0, chargeDY: 0,
  angry: false,      // below half health
  hitFlash: 0,
  slamRing: 0,       // frames left of the slam / zap shockwave picture
  sweepAngle: 0,     // where the Queen's tentacles point
  crushX: 0, crushY: 0, crushRing: 0, // where the Emperor's claws come down
  winTimer: 0,       // the final boss is beaten: a moment, then you WIN
};

function bossAlive() {
  return boss.alive;
}

// The boss's details (name, health...): see BOSS_TYPES.
function bossType() {
  return BOSS_TYPES[boss.type];
}

// Endless mode (past stage 15): a boss picked at random, never the same
// one twice in a row. (Remembered, so each stage keeps its boss.)
const endlessBosses = {}; // stage -> boss type
function endlessBossFor(stageNumber) {
  if (!endlessBosses[stageNumber]) {
    const last = endlessBosses[stageNumber - BOSS_EVERY] || "lobster"; // stage 15's was the Lobster Emperor
    endlessBosses[stageNumber] = randomItem(Object.keys(BOSS_TYPES).filter(type => type !== last));
  }
  return endlessBosses[stageNumber];
}

// Put this stage's boss near the top middle of the arena (called by world/stage.js).
function spawnBoss() {
  boss.type = bossTypeFor(stage);
  boss.maxHp = Math.round(bossType().hp * bossToughness(stage)); // core/endless.js: tougher in Endless mode
  boss.hp = boss.maxHp;
  boss.x = (map[0].length / 2) * TILE - BOSS_SIZE / 2;
  boss.y = 3 * TILE;
  boss.alive = true;
  boss.state = "idle";
  boss.timer = 120; // a moment before the first attack
  boss.angry = false;
  boss.hitFlash = 0;
  boss.slamRing = 0;
  boss.crushRing = 0;
  boss.winTimer = 0;
  bubbles.length = 0;
  beep("roar");
}

// Remove the boss (a normal stage).
function clearBoss() {
  boss.alive = false;
  boss.winTimer = 0;
  bubbles.length = 0;
}

function updateBoss() {
  updateBubbles();
  tick(boss, "slamRing");
  tick(boss, "crushRing");
  if (boss.winTimer > 0 && tick(boss, "winTimer")) winGame(); // ui/screens.js: the final boss is beaten!
  if (!boss.alive) return;
  tick(boss, "hitFlash");

  const speedUp = boss.angry ? 1.5 : 1;

  if (boss.state === "idle") {
    // Slowly close in on you.
    const dir = directionTo(boss, player);
    const speed = bossType().speed * speedUp;
    if (dir.distance > 50) {
      if (bossType().flying) floatToward(dir.x * speed, dir.y * speed);
      else walk(boss, dir.x * speed, dir.y * speed, 0.1);
    }
    boss.timer -= 1;
    if (boss.timer <= 0) startBossAttack();
  } else if (boss.state === "windup") {
    boss.timer -= 1;
    if (boss.timer <= 0) doBossAttack();
  } else if (boss.state === "charging") {
    boss.timer -= 1;
    if (stepCharge(boss)) {
      // CRASH! Dazed: now's your chance!
      bossDazed("is DAZED! Hit him now for double damage!");
    } else if (boss.timer <= 0) {
      endBossAttack(30);
    }
  } else if (boss.state === "sweeping") {
    updateSweep();
  } else if (boss.state === "dazed" || boss.state === "recover") {
    boss.timer -= 1;
    if (boss.timer <= 0) {
      boss.state = "idle";
      boss.timer = Math.round(BOSS_IDLE_TIME / speedUp);
    }
  }

  if (touching(player, boss, 10)) penguinTouchesBoss();
}

// The Queen floats over walls (but stays inside the arena).
function floatToward(dx, dy) {
  boss.x = clamp(boss.x + dx, TILE, map[0].length * TILE - TILE - boss.size);
  boss.y = clamp(boss.y + dy, TILE, map.length * TILE - TILE - boss.size);
  faceToward(boss, dx, 0.1);
  boss.walkTime += 1;
}

function bossDazed(what) {
  boss.state = "dazed";
  boss.timer = BOSS_DAZE_TIME;
  const c = centerOf(boss);
  celebrate(c.x, c.y, { color: "#bbbbbb", particles: 20, speed: 3, shake: [8, 15], freeze: 5, beep: "bonk" });
  message = "The " + titleCase(bossType().name) + " " + what;
}

// "PRAWN KING" -> "Prawn King"
function titleCase(name) {
  return name.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
}

function penguinTouchesBoss() {
  if (player.skillTime > 0 && animal().touchEnemy && animal().touchEnemy(boss)) return; // player/turtle.js: the spin
  // The octopus's mantis dash (once per dash), or its spikes (now and then).
  if (player.dashTime > 0 && !player.dashHits.has(boss)) {
    player.dashHits.add(boss);
    return damageBoss(DASH_DAMAGE); // player/octopus.js
  }
  if (player.power === "spiky") {
    if ((boss.spikedTime || 0) <= frameCount) { boss.spikedTime = frameCount + 30; damageBoss(SPIKY_DAMAGE); }
    return;
  }
  if (skillHitsOnContact()) { // player/player.js: the penguin's belly dive
    if (boss.state === "dazed" && !player.skillHitBoss) {
      player.skillHitBoss = true; // one hit per dive
      const c = centerOf(boss);
      celebrate(c.x, c.y, { color: "#ffffff", particles: 20, speed: 4, shake: [6, 12], freeze: 6 });
      damageBoss(BOSS_DIVE_DAMAGE);
    }
  } else if (!playerIsSafe() && boss.state !== "dazed") {
    hurtPlayer(boss, boss.state === "charging" ? 2 : 1);
  }
}


// ---------------------------------------------------------------------
// ATTACKS
// ---------------------------------------------------------------------

// Each attack: how long its warning lasts (frames), whether it makes sense
// right now (canUse), what happens when the warning starts (begin), and
// when it hits (hit).
const BOSS_ATTACKS = {
  slam: {
    windup: 55,
    canUse: () => directionTo(boss, player).distance < BOSS_SLAM_RADIUS * 1.8,
    hit() {
      const c = centerOf(boss);
      boss.slamRing = 20;
      celebrate(c.x, c.y + 20, { color: "#c8b08a", particles: 24, speed: 4, shake: [10, 18], freeze: 4, beep: "bonk" }); // dust
      if (playerWithin(c.x, c.y, BOSS_SLAM_RADIUS)) hurtPlayer(boss, 2);
      endBossAttack(40);
    },
  },
  spray: {
    windup: 30,
    hit() {
      spawnBubbleRing(boss.angry ? 16 : 10);
      endBossAttack(30);
    },
  },
  charge: {
    windup: 40,
    canUse: () => canSee(boss, player),
    begin() {
      aimCharge(boss, player, BOSS_CHARGE_SPEED * (boss.angry ? 1.25 : 1));
      beep("charge");
    },
    hit() {
      boss.state = "charging";
      boss.timer = 70;
    },
  },
  summon: {
    windup: 35,
    canUse: () => enemies.filter(s => s.minion && isBadShrimp(s)).length < BOSS_MAX_MINIONS,
    hit() {
      summonMinions(boss.angry ? 3 : 2);
      endBossAttack(30);
    },
  },
  zap: {
    windup: 45,
    canUse: () => directionTo(boss, player).distance < ZAP_RADIUS * 1.8,
    hit() {
      const c = centerOf(boss);
      boss.slamRing = 20;
      celebrate(c.x, c.y, { color: "#f78fe0", particles: 26, speed: 4, shake: [6, 12], beep: "bonk" });
      if (playerWithin(c.x, c.y, ZAP_RADIUS)) hurtPlayer(boss, 1, "ZAP! The Jellyfish Queen's sting!");
      endBossAttack(35);
    },
  },
  sweep: {
    windup: 50,  // the tentacles show faintly first: that's your warning
    begin() {
      boss.sweepAngle = Math.atan2(player.y - boss.y, player.x - boss.x) + Math.PI / 2; // start beside you
    },
    hit() {
      boss.state = "sweeping";
      boss.timer = SWEEP_TIME;
    },
  },
  babies: {
    windup: 35,
    hit() {
      spawnBabyJellies(boss.angry ? 5 : 3);
      endBossAttack(30);
    },
  },
  crush: {
    windup: 50,
    begin() {
      const p = centerOf(player); // the claws aim where you are NOW: move!
      boss.crushX = p.x;
      boss.crushY = p.y;
    },
    hit() {
      boss.crushRing = 20;
      celebrate(boss.crushX, boss.crushY, { color: "#c0392b", particles: 24, speed: 4, shake: [10, 18], freeze: 4, beep: "bonk" });
      if (playerWithin(boss.crushX, boss.crushY, CRUSH_RADIUS)) hurtPlayer(boss, 2, "CRUNCH! The Lobster Emperor's claws!");
      endBossAttack(35);
    },
  },
};

// Pick an attack this boss can use right now (some are more likely).
function startBossAttack() {
  const choices = [];
  for (const [name, weight] of Object.entries(bossType().attacks)) {
    const attack = BOSS_ATTACKS[name];
    if (attack.canUse && !attack.canUse()) continue;
    for (let i = 0; i < weight; i++) choices.push(name);
  }
  if (choices.length === 0) choices.push(Object.keys(bossType().attacks)[0]);

  boss.attack = randomItem(choices);
  boss.state = "windup";
  boss.windup = Math.round(BOSS_ATTACKS[boss.attack].windup / (boss.angry ? 1.3 : 1));
  boss.timer = boss.windup;
  if (BOSS_ATTACKS[boss.attack].begin) BOSS_ATTACKS[boss.attack].begin();
}

function doBossAttack() {
  BOSS_ATTACKS[boss.attack].hit();
}

function endBossAttack(recoverFrames) {
  boss.state = "recover";
  boss.timer = recoverFrames;
  boss.attack = null;
}

// Are you inside this circle (and not safe mid-skill)?
function playerWithin(x, y, radius) {
  const p = centerOf(player);
  return !playerIsSafe() && Math.hypot(p.x - x, p.y - y) < radius;
}

// A ring of bubbles flying out from the boss.
function spawnBubbleRing(count) {
  const c = centerOf(boss);
  const turn = Math.random() * Math.PI * 2; // so the gaps aren't always in the same place
  for (let i = 0; i < count; i++) {
    const angle = turn + (i * Math.PI * 2) / count;
    bubbles.push({
      x: c.x - BUBBLE_SIZE / 2, y: c.y - BUBBLE_SIZE / 2, size: BUBBLE_SIZE,
      dx: Math.cos(angle) * BUBBLE_SPEED, dy: Math.sin(angle) * BUBBLE_SPEED,
      life: 300,
    });
  }
  beep("bubble");
}

// The Queen's baby jellyfish: slow, and they drift after you (boss/bubbles.js).
function spawnBabyJellies(count) {
  const c = centerOf(boss);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    bubbles.push({
      x: c.x - BUBBLE_SIZE / 2 + Math.cos(angle) * 30, y: c.y - BUBBLE_SIZE / 2 + Math.sin(angle) * 30,
      size: BUBBLE_SIZE, dx: Math.cos(angle) * 0.6, dy: Math.sin(angle) * 0.6,
      life: 420, jelly: true,
    });
  }
  beep("summon");
  message = "The Jellyfish Queen sends her babies after you!";
}

// The Queen's stinging tentacles sweep around her. Touch one: 1 damage.
// When they're done, she's TIRED: double damage!
function updateSweep() {
  boss.sweepAngle += SWEEP_TURN * (boss.angry ? 1.4 : 1);
  if (!playerIsSafe() && sweepTouchesPlayer()) hurtPlayer(boss, 1, "Ouch! A stinging tentacle!");
  boss.timer -= 1;
  if (boss.timer <= 0) bossDazed("is TIRED! Hit her now for double damage!");
}

// The tentacles: lines out from the middle of the Queen (2, or 3 when angry).
function sweepLines() {
  const c = centerOf(boss);
  const count = boss.angry ? 3 : 2;
  const lines = [];
  for (let i = 0; i < count; i++) {
    const a = boss.sweepAngle + (i * Math.PI * 2) / count;
    lines.push({ x1: c.x, y1: c.y, x2: c.x + Math.cos(a) * SWEEP_LENGTH, y2: c.y + Math.sin(a) * SWEEP_LENGTH });
  }
  return lines;
}

function sweepTouchesPlayer() {
  const p = centerOf(player);
  return sweepLines().some(line => distanceToLine(p.x, p.y, line) < 14);
}

// How far point (px, py) is from a line from (x1, y1) to (x2, y2).
function distanceToLine(px, py, { x1, y1, x2, y2 }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// Call minions onto free floor tiles near the boss.
function summonMinions(count) {
  const spots = findFloorSpots(boss, { minSteps: 2, maxSteps: 4, test: spot => !shrimpOnTile(spot.col, spot.row) });
  shuffle(spots);
  for (const spot of spots.slice(0, count)) {
    const kind = bossType().minion;
    const shrimp = makeShrimp(spot.col, spot.row, bestPatrolAxis(spot.col, spot.row).axis, kind);
    shrimp.minion = true; // minions chase you (enemies/shrimp.js)
    enemies.push(shrimp);
    const c = tileCenter(spot.col, spot.row);
    burst(c.x, c.y, "#ff8f70", 10);
  }
  beep("summon");
  message = "The " + titleCase(bossType().name) + " calls for help!";
}


// ---------------------------------------------------------------------
// DAMAGE AND DEFEAT
// ---------------------------------------------------------------------

// Hurt the boss. Called by weapons and buttered shrimp.
function damageBoss(amount) {
  if (!boss.alive) return;
  if (boss.state === "dazed") amount *= 2;  // dazed (or tired) = double damage!
  else amount *= bossType().armor;          // the Emperor's armor halves it
  boss.hp -= amount;
  boss.hitFlash = 8;
  if (amount >= 1) {
    const c = centerOf(boss);
    if (boss.state === "dazed") { // double damage: make it SHOW
      floatText(c.x + (Math.random() - 0.5) * 30, c.y - 46, "-" + Math.round(amount) + " x2!", "#ff5c5c", 24);
    } else {
      floatText(c.x + (Math.random() - 0.5) * 30, c.y - 40, "-" + Math.round(amount), "#ffd700");
    }
  }
  if (!boss.angry && boss.hp <= boss.maxHp / 2 && boss.hp > 0) {
    boss.angry = true;
    shake(6, 20);
    beep("roar");
    message = "The " + titleCase(bossType().name) + " is ANGRY! Faster now!";
  }
  if (boss.hp <= 0) defeatBoss();
}

function defeatBoss() {
  boss.alive = false;
  const c = centerOf(boss);
  for (const color of ["#ff8f70", "#ffffff", "#e8603c"]) burst(c.x, c.y, color, 25, 5);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 25, speed: 5, text: "+1000", textRise: 40,
                        shake: [14, 40], freeze: 20, beep: "bossDown", score: 1000 });
  stats.bosses += 1;
  bubbles.length = 0;
  flashScreen();      // shared/effects.js: a white flash...
  slowMotion(90);     // ...and a moment of slow motion
  rumble("boss");     // shared/rumble.js: a long happy buzz
  if (!player.hurtThisStage) earnTrophy("flawless"); // ui/achievements.js

  // The leftover minions run away in a puff of smoke.
  for (const s of enemies) {
    if (s.minion && isBadShrimp(s)) {
      s.gone = true;
      const sc = centerOf(s);
      burst(sc.x, sc.y, "#cccccc", 8);
    }
  }

  const name = bossType().name;
  // The final boss: a moment to enjoy it, then YOU WIN.
  if (isFinalStage()) { // world/stage.js (never in Endless mode)
    boss.winTimer = 150;
    showBanner("VICTORY!", "You beat the " + titleCase(name) + "!", "#ffd700", { now: true });
    message = "You defeated the " + name + "! The shrimp caves are safe!";
    return;
  }

  // Otherwise, a treasure chest on the nearest plain floor tile.
  const spot = findFloorSpots(boss)[0] || tileOf(boss);
  map[spot.row][spot.col] = "T";
  message = "You defeated the " + name + "! A treasure chest appeared!";
  if (dropCageKey(boss)) { // boss/cage.js
    message = "You defeated the " + name + "! A chest... and the CAGE KEY! Go free the " +
              ANIMALS[cagedAnimal].name + "!";
  }
}
