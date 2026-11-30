// =====================================================================
//  BOSS: the PRAWN KING! He shows up on every boss stage (see map.js).
//
//  He slowly closes in on you, then picks an attack. Every attack has a
//  WARNING first, so you can react:
//    Slam   - a red circle grows around him, then BOOM (2 damage inside it)
//    Spray  - he puffs up, then shoots a ring of bubbles (1 damage each)
//    Charge - he trembles with a red "!", then charges in a straight line.
//             If he crashes into a wall, he's DAZED for a while.
//    Summon - he glows, and shrimp minions appear that chase you
//
//  How to hurt him: ice cubes, fire breath, and buttered shrimp (they
//  attack him for you). While he's DAZED he takes double damage, and
//  belly-diving into him hits hard!
//  Below half health he gets ANGRY: faster, and attacks more often.
//
//  Needs map.js, player.js, collision.js and enemies.js.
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
const BUBBLE_SPEED = 2.5;
const BUBBLE_SIZE = 12;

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

const bubbles = [];

function bossAlive() {
  return boss.alive;
}

// Put a new Prawn King near the top middle of the arena (called by stage.js).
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


// ---------------------------------------------------------------------
// UPDATE: called every frame from update.js
// ---------------------------------------------------------------------
function updateBoss() {
  updateBubbles();
  if (boss.slamRing > 0) boss.slamRing -= 1;
  if (!boss.alive) return;
  if (boss.hitFlash > 0) boss.hitFlash -= 1;

  const speedUp = boss.angry ? 1.5 : 1;

  if (boss.state === "idle") {
    // Slowly close in on the penguin.
    const dir = directionTo(boss, player);
    if (dir.distance > 50) moveBoss(dir.x * BOSS_SPEED * speedUp, dir.y * BOSS_SPEED * speedUp);
    boss.timer -= 1;
    if (boss.timer <= 0) startBossAttack();
  } else if (boss.state === "windup") {
    boss.timer -= 1;
    if (boss.timer <= 0) doBossAttack();
  } else if (boss.state === "charging") {
    boss.timer -= 1;
    const nextX = boss.x + boss.chargeDX;
    const nextY = boss.y + boss.chargeDY;
    if (hitsWall(nextX, nextY, boss.size)) {
      // CRASH! Dazed: now's your chance!
      boss.state = "dazed";
      boss.timer = BOSS_DAZE_TIME;
      const c = centerOf(boss);
      burst(c.x, c.y, "#bbbbbb", 20, 3);
      shake(8, 15);
      freezeFrame(5);
      beep("bonk");
      message = "The Prawn King is DAZED! Hit him now, or DIVE into him!";
    } else {
      boss.x = nextX;
      boss.y = nextY;
      boss.walkTime += 2;
      if (boss.timer <= 0) endBossAttack(30);
    }
  } else if (boss.state === "dazed" || boss.state === "recover") {
    boss.timer -= 1;
    if (boss.timer <= 0) {
      boss.state = "idle";
      boss.timer = Math.round(BOSS_IDLE_TIME / speedUp);
    }
  }

  // Touching the penguin
  if (touching(player, boss, 10)) {
    if (player.diveTime > 0) {
      if (boss.state === "dazed" && !player.diveHitBoss) {
        player.diveHitBoss = true; // one hit per dive
        const c = centerOf(boss);
        burst(c.x, c.y, "#ffffff", 20, 4);
        freezeFrame(6);
        shake(6, 12);
        damageBoss(BOSS_DIVE_DAMAGE);
      }
    } else if (player.invincibleTime === 0 && boss.state !== "dazed") {
      hurtPlayer(boss, boss.state === "charging" ? 2 : 1);
    }
  }
}

// Walk, sliding along walls.
function moveBoss(dx, dy) {
  if (!hitsWall(boss.x + dx, boss.y, boss.size)) boss.x += dx;
  if (!hitsWall(boss.x, boss.y + dy, boss.size)) boss.y += dy;
  if (Math.abs(dx) > 0.1) boss.facing = Math.sign(dx);
  boss.walkTime += 1;
}

// Pick an attack (only ones that make sense right now).
function startBossAttack() {
  const choices = ["spray", "spray"];
  const dir = directionTo(boss, player);
  if (dir.distance < BOSS_SLAM_RADIUS * 1.8) choices.push("slam", "slam");
  if (canSee(boss, player)) choices.push("charge", "charge");
  const minions = enemies.filter(s => s.minion && isBadShrimp(s)).length;
  if (minions < BOSS_MAX_MINIONS) choices.push("summon");

  boss.attack = choices[Math.floor(Math.random() * choices.length)];
  boss.state = "windup";
  const speedUp = boss.angry ? 1.3 : 1;
  const windups = { slam: BOSS_SLAM_WINDUP, spray: BOSS_SPRAY_WINDUP, charge: BOSS_CHARGE_WINDUP, summon: BOSS_SUMMON_WINDUP };
  boss.timer = Math.round(windups[boss.attack] / speedUp);

  if (boss.attack === "charge") {
    // Aim at where the penguin is NOW (it won't re-aim, so you can dodge).
    const speed = BOSS_CHARGE_SPEED * (boss.angry ? 1.25 : 1);
    boss.chargeDX = dir.x * speed;
    boss.chargeDY = dir.y * speed;
    if (Math.abs(dir.x) > 0.1) boss.facing = Math.sign(dir.x);
    beep("charge");
  }
}

function doBossAttack() {
  const c = centerOf(boss);

  if (boss.attack === "slam") {
    boss.slamRing = 20;
    shake(10, 18);
    freezeFrame(4);
    beep("bonk");
    burst(c.x, c.y + 20, "#c8b08a", 24, 4); // dust
    const p = centerOf(player);
    const inRange = Math.hypot(p.x - c.x, p.y - c.y) < BOSS_SLAM_RADIUS;
    if (inRange && player.diveTime === 0 && player.invincibleTime === 0) hurtPlayer(boss, 2);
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
  const t = tileOf(boss);
  const spots = [...floodFill(t.col, t.row).values()].filter(spot =>
    spot.steps >= 2 && spot.steps <= 4 && map[spot.row][spot.col] === "." &&
    !enemies.some(e => { const et = tileOf(e); return et.col === spot.col && et.row === spot.row; })
  );
  shuffle(spots);
  for (const spot of spots.slice(0, count)) {
    // From the second Prawn King on, some minions are mantis shrimp.
    const kind = boss.level >= 2 && Math.random() < 0.35 ? "mantis" : "normal";
    const shrimp = makeShrimp(spot.col, spot.row, bestPatrolAxis(spot.col, spot.row).axis, kind);
    shrimp.minion = true; // minions chase the penguin (enemies.js)
    enemies.push(shrimp);
    burst(spot.col * TILE + TILE / 2, spot.row * TILE + TILE / 2, "#ff8f70", 10);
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
  for (const color of ["#ffd700", "#ff8f70", "#ffffff", "#e8603c"]) burst(c.x, c.y, color, 25, 5);
  floatText(c.x, c.y - 40, "+1000", "#ffd700");
  shake(14, 40);
  freezeFrame(20);
  beep("bossDown");
  addScore(1000);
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

  // He drops a treasure chest! (If his spot isn't plain floor, use the nearest one.)
  const t = tileOf(boss);
  let spot = { col: t.col, row: t.row };
  if (map[t.row][t.col] !== ".") {
    const floor = [...floodFill(t.col, t.row).values()].find(s => map[s.row][s.col] === ".");
    if (floor) spot = floor;
  }
  map[spot.row][spot.col] = "T";
  message = "You defeated the PRAWN KING! He dropped a treasure chest!";
}


// ---------------------------------------------------------------------
// BUBBLES: the boss's spray attack, and pistol shrimp shots.
// Most bubbles hurt the penguin. "Friendly" bubbles (shot by a buttered
// pistol shrimp) only hurt enemy shrimp and the boss instead.
// ---------------------------------------------------------------------
function updateBubbles() {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.x += b.dx;
    b.y += b.dy;
    b.life -= 1;
    const c = centerOf(b);
    if (b.life <= 0 || hitsWall(b.x, b.y, b.size)) {
      burst(c.x, c.y, "#bde8ff", 5, 1.5); // pop!
      bubbles.splice(i, 1);
      continue;
    }
    if (b.friendly) {
      const victim = enemies.find(s => !s.gone && isBadShrimp(s) && touching(s, b, 2));
      if (victim || (bossAlive() && touching(boss, b, 2))) {
        if (victim) damageShrimp(victim, 1);
        else damageBoss(1);
        burst(c.x, c.y, "#f7dc6f", 6, 1.5);
        bubbles.splice(i, 1);
      }
    } else if (touching(player, b, 2) && player.diveTime === 0 && player.invincibleTime === 0) {
      hurtPlayer(b, 1);
      burst(c.x, c.y, "#bde8ff", 6, 1.5);
      bubbles.splice(i, 1);
    }
  }
}


// ---------------------------------------------------------------------
// DRAW
// ---------------------------------------------------------------------
function drawBoss() {
  // Bubbles
  for (const b of bubbles) {
    const c = centerOf(b);
    // Friendly bubbles (from your buttered pistol shrimp) are golden.
    ctx.fillStyle = b.friendly ? "rgba(247, 220, 111, 0.55)" : "rgba(170, 220, 255, 0.45)";
    drawEllipse(c.x, c.y, 6, 6);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    drawEllipse(c.x - 2, c.y - 2, 1.5, 1.5); // shine
  }

  const c = centerOf(boss);

  // Slam shockwave: a white ring spreading out
  if (boss.slamRing > 0) {
    const spread = 1 - boss.slamRing / 20;
    ctx.strokeStyle = "rgba(255, 255, 255, " + (1 - spread) + ")";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, BOSS_SLAM_RADIUS * (0.4 + spread * 0.8), 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!boss.alive) return;

  // Slam warning: the danger zone fills up red
  if (boss.state === "windup" && boss.attack === "slam") {
    const fill = 1 - boss.timer / BOSS_SLAM_WINDUP;
    ctx.fillStyle = "rgba(255, 50, 50, " + (0.1 + fill * 0.25) + ")";
    drawEllipse(c.x, c.y, BOSS_SLAM_RADIUS, BOSS_SLAM_RADIUS);
    ctx.strokeStyle = "rgba(255, 80, 80, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, BOSS_SLAM_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(c.x, c.y);
  if (boss.state === "windup" && boss.attack === "charge") {
    ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); // trembling
  }
  let scale = 2.6;
  if (boss.state === "windup" && boss.attack === "spray") scale *= 1 + (1 - boss.timer / BOSS_SPRAY_WINDUP) * 0.15; // puffing up
  ctx.scale(boss.facing * scale, scale);

  // Summon warning: a golden glow
  if (boss.state === "windup" && boss.attack === "summon") {
    ctx.fillStyle = "rgba(255, 215, 0, " + (0.25 + Math.sin(frameCount * 0.4) * 0.15) + ")";
    drawEllipse(0, 0, 20, 20);
  }

  // Body: royal red-orange, or deep red when angry, white when hit
  let body = boss.angry ? "#d63031" : "#e8603c";
  if (boss.hitFlash > 0 && boss.hitFlash % 4 < 2) body = "#ffffff";
  drawShrimpBody(body, "#7b241c", boss.state === "dazed" ? 0 : boss.walkTime);
  drawCrown();
  ctx.restore();

  // Charge warning "!"
  if (boss.state === "windup" && boss.attack === "charge") {
    ctx.fillStyle = "#ff3b3b";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", c.x, c.y - 48);
  }

  // Dazed: stars circling his head
  if (boss.state === "dazed") {
    ctx.fillStyle = "#ffd700";
    for (let i = 0; i < 5; i++) {
      const angle = frameCount * 0.1 + (i * Math.PI * 2) / 5;
      drawStar(c.x + Math.cos(angle) * 28, c.y - 44 + Math.sin(angle) * 6, 5);
    }
  }
}

// A golden crown with red jewels, on the shrimp's head (drawn facing right,
// in the shrimp's own small coordinates; drawBoss scales it up).
function drawCrown() {
  ctx.fillStyle = "#ffd700";
  ctx.strokeStyle = "#b7950b";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(3, -8);
  ctx.lineTo(3, -14);
  ctx.lineTo(5.5, -11);
  ctx.lineTo(8, -15);
  ctx.lineTo(10.5, -11);
  ctx.lineTo(13, -14);
  ctx.lineTo(13, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e74c3c";
  drawEllipse(8, -10, 1.2, 1.2);
  drawEllipse(5, -9.5, 0.8, 0.8);
  drawEllipse(11, -9.5, 0.8, 0.8);
}

// The boss's name and health bar at the top of the screen.
function drawBossBar() {
  if (!boss.alive) return;
  const w = 320;
  const x = (canvas.width - w) / 2;
  const y = 62;
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(x - 10, y - 24, w + 20, 44);
  ctx.fillStyle = boss.angry ? "#ff5555" : "#ffd700";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  const title = "PRAWN KING" + (boss.level > 1 ? " " + toRoman(boss.level) : "") + (boss.angry ? "  (ANGRY!)" : "");
  ctx.fillText(title, canvas.width / 2, y - 6);
  ctx.fillStyle = "#300";
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = boss.angry ? "#ff3b3b" : "#e8603c";
  ctx.fillRect(x, y, w * Math.max(0, boss.hp / boss.maxHp), 10);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
}

// 2 -> "II", 3 -> "III" (kings have Roman numerals!)
function toRoman(n) {
  const parts = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [value, letters] of parts) {
    while (n >= value) { out += letters; n -= value; }
  }
  return out;
}
