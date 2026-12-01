// =====================================================================
//  BOSS: the PRAWN KING! He shows up on every boss stage (see world/map.js).
//  
//  He slowly closes in on you, then picks an attack. Every attack has a
//  WARNING first, so you can react:
//    Slam   - a red circle grows around him, then BOOM (2 damage inside it)
//    Spray  - he puffs up, then shoots a ring of bubbles (1 damage each)
//    Charge - he trembles with a red "!", then charges. If he crashes into
//             a wall, he's DAZED (double damage, and you can dive into him)
//    Summon - he glows, and shrimp minions appear that chase you
//  Below half health he gets ANGRY: faster, and attacks more often.
//  (Drawing him is in boss/boss-draw.js.)
// =====================================================================

const BOSS_SIZE = 64;              // 2 tiles wide
const BOSS_BASE_HP = 30;           // health of the first Prawn King...
const BOSS_HP_PER_LEVEL = 15;      // ...and how much tougher each later one is
const BOSS_SPEED = 0.8;            // walking speed (angry: 1.5x)
const BOSS_IDLE_TIME = 90;         // frames between attacks (angry: shorter)
const BOSS_SLAM_RADIUS = 100;      // pixels: how far the slam reaches
const BOSS_SLAM_WINDUP = 55;
const BOSS_SPRAY_WINDUP = 30;
const BOSS_CHARGE_WINDUP = 40;
const BOSS_SUMMON_WINDUP = 35;
const BOSS_CHARGE_SPEED = 6;
const BOSS_DAZE_TIME = 150;        // frames dazed after crashing into a wall
const BOSS_MAX_MINIONS = 4;        // he won't summon if this many minions are around
const BOSS_FIRE_DAMAGE = 0.04;     // per frame in fire breath
const BOSS_DIVE_DAMAGE = 4;        // diving into him while he's dazed

const boss = {
  alive: false,
  x: 0, y: 0, size: BOSS_SIZE,
  hp: 0, maxHp: 0,
  level: 1,
  facing: 1,
  walkTime: 0,
  state: "idle",     // "idle", "windup", "charging", "dazed" or "recover"
  attack: null,      // which attack it's winding up: "slam", "spray", "charge", "summon"
  timer: 0,
  chargeDX: 0, chargeDY: 0,
  angry: false,      // below half health
  hitFlash: 0,
  slamRing: 0,       // frames left of the slam's shockwave picture
};

function bossAlive() {
  return boss.alive;
}

// Put a new Prawn King near the top middle of the arena (called by world/stage.js).
function spawnBoss() {
  boss.level = Math.max(1, Math.floor(stage / BOSS_EVERY));
  boss.maxHp = BOSS_BASE_HP + (boss.level - 1) * BOSS_HP_PER_LEVEL;
  boss.hp = boss.maxHp;
  boss.x = (map[0].length / 2) * TILE - BOSS_SIZE / 2;
  boss.y = 3 * TILE;
  boss.alive = true;
  boss.state = "idle";
  boss.timer = 120; // a moment before the first attack
  boss.angry = false;
  boss.hitFlash = 0;
  boss.slamRing = 0;
  bubbles.length = 0;
  beep("roar");
}

// Remove the boss (a normal stage).
function clearBoss() {
  boss.alive = false;
  bubbles.length = 0;
}

function updateBoss() {
  updateBubbles();
  tick(boss, "slamRing");
  if (!boss.alive) return;
  tick(boss, "hitFlash");

  const speedUp = boss.angry ? 1.5 : 1;

  if (boss.state === "idle") {
    // Slowly close in on the penguin.
    const dir = directionTo(boss, player);
    if (dir.distance > 50) walk(boss, dir.x * BOSS_SPEED * speedUp, dir.y * BOSS_SPEED * speedUp, 0.1);
    boss.timer -= 1;
    if (boss.timer <= 0) startBossAttack();
  } else if (boss.state === "windup") {
    boss.timer -= 1;
    if (boss.timer <= 0) doBossAttack();
  } else if (boss.state === "charging") {
    boss.timer -= 1;
    if (stepCharge(boss)) {
      // CRASH! Dazed: now's your chance!
      boss.state = "dazed";
      boss.timer = BOSS_DAZE_TIME;
      const c = centerOf(boss);
      celebrate(c.x, c.y, { color: "#bbbbbb", particles: 20, speed: 3, shake: [8, 15], freeze: 5, beep: "bonk" });
      message = "The Prawn King is DAZED! Hit him now for double damage!";
    } else if (boss.timer <= 0) {
      endBossAttack(30);
    }
  } else if (boss.state === "dazed" || boss.state === "recover") {
    boss.timer -= 1;
    if (boss.timer <= 0) {
      boss.state = "idle";
      boss.timer = Math.round(BOSS_IDLE_TIME / speedUp);
    }
  }

  if (touching(player, boss, 10)) penguinTouchesBoss();
}

function penguinTouchesBoss() {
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

// Pick an attack (only ones that make sense right now).
function startBossAttack() {
  const choices = ["spray", "spray"];
  const dir = directionTo(boss, player);
  if (dir.distance < BOSS_SLAM_RADIUS * 1.8) choices.push("slam", "slam");
  if (canSee(boss, player)) choices.push("charge", "charge");
  const minions = enemies.filter(s => s.minion && isBadShrimp(s)).length;
  if (minions < BOSS_MAX_MINIONS) choices.push("summon");

  boss.attack = randomItem(choices);
  boss.state = "windup";
  const speedUp = boss.angry ? 1.3 : 1;
  const windups = { slam: BOSS_SLAM_WINDUP, spray: BOSS_SPRAY_WINDUP, charge: BOSS_CHARGE_WINDUP, summon: BOSS_SUMMON_WINDUP };
  boss.timer = Math.round(windups[boss.attack] / speedUp);

  if (boss.attack === "charge") {
    aimCharge(boss, player, BOSS_CHARGE_SPEED * (boss.angry ? 1.25 : 1));
    beep("charge");
  }
}

function doBossAttack() {
  const c = centerOf(boss);

  if (boss.attack === "slam") {
    boss.slamRing = 20;
    celebrate(c.x, c.y + 20, { color: "#c8b08a", particles: 24, speed: 4, shake: [10, 18], freeze: 4, beep: "bonk" }); // dust
    const p = centerOf(player);
    const inRange = Math.hypot(p.x - c.x, p.y - c.y) < BOSS_SLAM_RADIUS;
    if (inRange && !playerIsSafe()) hurtPlayer(boss, 2);
    endBossAttack(40);
  } else if (boss.attack === "spray") {
    const count = boss.angry ? 16 : 10;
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
    endBossAttack(30);
  } else if (boss.attack === "charge") {
    boss.state = "charging";
    boss.timer = 70;
  } else if (boss.attack === "summon") {
    summonMinions(boss.angry ? 3 : 2);
    endBossAttack(30);
  }
}

function endBossAttack(recoverFrames) {
  boss.state = "recover";
  boss.timer = recoverFrames;
  boss.attack = null;
}

// Call shrimp minions onto free floor tiles near the boss.
function summonMinions(count) {
  const spots = findFloorSpots(boss, { minSteps: 2, maxSteps: 4, test: spot => !shrimpOnTile(spot.col, spot.row) });
  shuffle(spots);
  for (const spot of spots.slice(0, count)) {
    // From the second Prawn King on, some minions are mantis shrimp.
    const kind = boss.level >= 2 && Math.random() < 0.35 ? "mantis" : "normal";
    const shrimp = makeShrimp(spot.col, spot.row, bestPatrolAxis(spot.col, spot.row).axis, kind);
    shrimp.minion = true; // minions chase the penguin (enemies/shrimp.js)
    enemies.push(shrimp);
    const c = tileCenter(spot.col, spot.row);
    burst(c.x, c.y, "#ff8f70", 10);
  }
  beep("summon");
  message = "The Prawn King summons his minions!";
}

// Hurt the boss. Called by weapons and buttered shrimp.
function damageBoss(amount) {
  if (!boss.alive) return;
  if (boss.state === "dazed") amount *= 2; // dazed = double damage!
  boss.hp -= amount;
  boss.hitFlash = 8;
  if (amount >= 1) {
    const c = centerOf(boss);
    floatText(c.x + (Math.random() - 0.5) * 30, c.y - 40, "-" + Math.round(amount), "#ffd700");
  }
  if (!boss.angry && boss.hp <= boss.maxHp / 2 && boss.hp > 0) {
    boss.angry = true;
    shake(6, 20);
    beep("roar");
    message = "The Prawn King is ANGRY! He's faster now!";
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

  // His leftover minions run away in a puff of smoke.
  for (const s of enemies) {
    if (s.minion && isBadShrimp(s)) {
      s.gone = true;
      const sc = centerOf(s);
      burst(sc.x, sc.y, "#cccccc", 8);
    }
  }

  // He drops a treasure chest on the nearest plain floor tile.
  const spot = findFloorSpots(boss)[0] || tileOf(boss);
  map[spot.row][spot.col] = "T";
  message = "You defeated the PRAWN KING! He dropped a treasure chest!";
  if (dropCageKey()) { // boss/cage.js
    message = "You defeated the PRAWN KING! He dropped a chest... and the CAGE KEY! Go free the " +
              ANIMALS[cagedAnimal].name + "!";
  }
}
