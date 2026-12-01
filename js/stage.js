// =====================================================================
//  STAGE: the treasure chest, the staircase, and going to the next stage
//    - Open the chest (T): the game pauses and you pick 1 of 3 upgrades.
//      Then a staircase (S) appears in the vault.
//    - Walk onto the stairs: a brand-new map, with more shrimp!
//  You keep your health, upgrades and ice cubes between stages.
//  Needs map.js, player.js, the enemies/ files, weapons.js and pickups.js.
// =====================================================================

const STAGE_BANNER_TIME = 150; // frames the big "STAGE 2" title shows (2.5 seconds)
let stageBannerTime = STAGE_BANNER_TIME; // show "STAGE 1" when the game starts, too


// ---------------------------------------------------------------------
// UPGRADES: the treasure chest offers 3 of these at random.
//   name      - shown on the card
//   text      - what it does
//   canOffer  - (optional) only offer it if this says true
//   apply     - what happens when you pick it
// Add your own ideas here!
// ---------------------------------------------------------------------
const UPGRADES = [
  {
    name: "Full Heal",
    text: "Restore all your health",
    apply() { player.hp = player.maxHp; },
  },
  {
    name: "Tough Penguin",
    text: "+1 max health, and heal 1",
    canOffer: () => player.maxHp < 10,
    apply() { player.maxHp += 1; player.hp += 1; },
  },
  {
    name: "Quick Dive",
    text: "Dive recharges 1 second faster",
    canOffer: () => player.diveCooldownMax > 120,
    apply() { player.diveCooldownMax -= 60; },
  },
  {
    name: "Ice Bag",
    text: "+8 ice cubes right now",
    apply() {
      player.iceCubes += 8;
      if (player.weapon === "none") player.weapon = "ice";
    },
  },
  {
    name: "Hot Mouth",
    text: "Chili fire breath lasts 3s longer",
    apply() { player.chiliDuration += 180; },
  },
  {
    name: "Extra Butter",
    text: "Butter lasts 3s longer",
    apply() { player.butterDuration += 180; },
  },
  {
    name: "Fast Feet",
    text: "Walk 10% faster",
    canOffer: () => player.speed < 4.2,
    apply() { player.speed += 0.3; },
  },
];

let chestChoices = [];   // the 3 upgrades on offer right now
let chestSelected = 0;   // which card is highlighted (0, 1 or 2)
let chestSpot = null;    // where the chest is, so we know where to put the stairs


// Called from update.js when the penguin steps on the chest.
function openChest(col, row) {
  map[row][col] = "O"; // the chest is open now
  chestSpot = { col: col, row: row };

  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 24, speed: 3.5, text: "+200", textRise: 16,
                        shake: [4, 12], beep: "chest", score: 200 });
  // (No freeze-frame here: the upgrade menu below already pauses the game.)

  // Pick 3 different upgrades we're allowed to offer.
  const allowed = UPGRADES.filter(up => !up.canOffer || up.canOffer());
  shuffle(allowed);
  chestChoices = allowed.slice(0, 3);
  chestSelected = 0;

  setFireSound(false);
  gameState = "choosing"; // update.js pauses the game while you choose
}

// Called every frame while choosing (from update.js).
// LEFT/RIGHT or A/D to move, ENTER or SPACE to pick. Or press 1, 2 or 3.
function updateChestChoice() {
  if (justPressed("arrowleft") || justPressed("a")) {
    chestSelected = (chestSelected + chestChoices.length - 1) % chestChoices.length;
    beep("select");
  }
  if (justPressed("arrowright") || justPressed("d")) {
    chestSelected = (chestSelected + 1) % chestChoices.length;
    beep("select");
  }
  for (let i = 0; i < chestChoices.length; i++) {
    if (justPressed(String(i + 1))) {
      chestSelected = i;
      pickUpgrade();
      return;
    }
  }
  if (justPressed("enter") || justPressed(" ")) pickUpgrade();
}

function pickUpgrade() {
  const upgrade = chestChoices[chestSelected];
  upgrade.apply();
  beep("upgrade");
  placeStairs();
  gameState = "playing";
  message = upgrade.name + "! A staircase appeared. Take it to the next stage!";
}

// Put the stairs on a free floor tile right next to the chest.
function placeStairs() {
  const { col, row } = chestSpot;
  const options = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (map[row + dr] && map[row + dr][col + dc] === ".") options.push([row + dr, col + dc]);
    }
  }
  if (options.length > 0) {
    const [r, c] = randomItem(options);
    map[r][c] = "S";
  } else {
    map[row][col] = "S"; // no room? the stairs replace the chest
  }
}


// Called from update.js when the penguin steps on the stairs.
function goToNextStage() {
  addScore(500);
  stage += 1;
  beep("stairs");

  buildMap();            // map.js: brand-new level (a little bigger each stage)
  placePlayerAtStart();  // player.js
  spawnShrimpFromMap();  // enemies/shrimp.js: more shrimp this time!
  resetPickups();        // pickups.js
  iceShots.length = 0;   // weapons.js: clear anything still flying
  flames.length = 0;
  clearEffects();        // shared/effects.js
  resetFog();            // fog.js: a new map to explore

  // Keep health, upgrades and ice cubes, but start the stage fresh otherwise.
  player.hasKey = false;
  player.butterTime = 0;
  player.spicyTime = 0;
  player.diveTime = 0;
  player.invincibleTime = 0;
  setFireSound(false);
  switchWeapon(); // pick a weapon we still have (or none)

  stageBannerTime = STAGE_BANNER_TIME;
  if (isBossStage(stage)) {
    spawnBoss(); // boss/boss.js
    message = "BOSS STAGE! The Prawn King appears! Watch for his warnings...";
  } else {
    clearBoss();
    // List the special kinds on this stage, like "(2 mantis, 1 pistol)".
    const special = [];
    for (const kind of specialKinds()) { // enemies/kinds.js
      const n = enemies.filter(s => s.kind === kind.name).length;
      if (n > 0) special.push(n + " " + kind.name);
    }
    const urchins = map.flat().filter(tile => tile === "U").length; // urchins.js
    if (urchins > 0) special.push(urchins + " sea urchins");
    message = "Stage " + stage + "! " + enemies.length + " shrimp lurk here" +
      (special.length > 0 ? " (" + special.join(", ") + ")" : "") + "... find the key!";
  }
}


// Called every frame from update.js.
function updateStage() {
  if (stageBannerTime > 0) stageBannerTime -= 1;
}


// ---------------------------------------------------------------------
// DRAW
// ---------------------------------------------------------------------

// The big "STAGE 2" title across the middle of the screen. Fades out at the end.
function drawStageBanner() {
  if (stageBannerTime <= 0 || gameState !== "playing") return;
  ctx.globalAlpha = Math.min(1, stageBannerTime / 30);
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, view.height / 2 - 45, view.width, 80);
  const bossStage = isBossStage(stage);
  ctx.fillStyle = bossStage ? "#ff5555" : "#ffd700";
  ctx.font = "bold 48px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("STAGE " + stage + (bossStage ? ": BOSS!" : ""), view.width / 2, view.height / 2 + 12);
  ctx.globalAlpha = 1;
}

// The 3 upgrade cards to choose from.
function drawChestChoice() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, view.width, view.height);

  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Treasure! Choose an upgrade", view.width / 2, 150);

  const cards = chestCardRects();
  const cardW = cards[0].w;
  const cardH = cards[0].h;
  const top = cards[0].y;

  chestChoices.forEach((upgrade, i) => {
    const x = cards[i].x;
    const selected = i === chestSelected;
    // The selected card pops up a little and glows.
    const y = selected ? top - 8 : top;
    ctx.fillStyle = selected ? "#3d3420" : "#222222";
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = selected ? "#ffd700" : "#555555";
    ctx.lineWidth = selected ? 3 : 1;
    ctx.strokeRect(x, y, cardW, cardH);

    ctx.fillStyle = "#888888";
    ctx.font = "14px sans-serif";
    ctx.fillText("[" + (i + 1) + "]", x + cardW / 2, y + 26);
    ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(upgrade.name, x + cardW / 2, y + 62);
    ctx.fillStyle = "#cccccc";
    ctx.font = "14px sans-serif";
    ctx.fillText(upgrade.text, x + cardW / 2, y + 100);
  });

  ctx.fillStyle = "#aaaaaa";
  ctx.font = "16px sans-serif";
  const help = isTouch ? "Tap a card to take it"
                       : "LEFT / RIGHT to choose, ENTER to take it (or press 1, 2, 3)";
  ctx.fillText(help, view.width / 2, top + cardH + 60);
}

// Where each upgrade card is on the screen: a list of { x, y, w, h }.
// (Used to draw them, and by touch.js to know which card you tapped.)
function chestCardRects() {
  const w = 200;
  const h = 150;
  const gap = 30;
  const totalW = chestChoices.length * w + (chestChoices.length - 1) * gap;
  const left = (view.width - totalW) / 2;
  return chestChoices.map((_, i) => ({ x: left + i * (w + gap), y: 200, w: w, h: h }));
}

// An opened treasure chest (tile "O"), at the tile's top-left corner (x, y).
function drawOpenChest(x, y) {
  // Lid, flipped open behind the box
  ctx.fillStyle = "#922b21";
  ctx.fillRect(x + 4, y + 4, TILE - 8, 6);
  // Box
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(x + 4, y + 12, TILE - 8, TILE - 16);
  // Dark inside, with a few leftover gold coins
  ctx.fillStyle = "#4a1410";
  ctx.fillRect(x + 6, y + 12, TILE - 12, 4);
  ctx.fillStyle = "#ffd700";
  drawEllipse(x + 11, y + 13, 2, 1.5);
  drawEllipse(x + 17, y + 14, 2, 1.5);
  drawEllipse(x + 22, y + 13, 2, 1.5);
  // Gold band
  ctx.fillRect(x + 4, y + 18, TILE - 8, 3);
}

// A staircase going down (tile "S"), with a glow so you notice it.
function drawStairs(x, y) {
  const glow = 0.3 + Math.sin(frameCount * 0.1) * 0.15;
  ctx.fillStyle = "rgba(255, 215, 0, " + glow + ")";
  ctx.fillRect(x, y, TILE, TILE);
  // Steps: each one a bit darker, like they go down into the dark
  const shades = ["#bdc3c7", "#95a5a6", "#707b7c", "#4d5656", "#2c3333"];
  shades.forEach((shade, i) => {
    ctx.fillStyle = shade;
    ctx.fillRect(x + 4 + i * 2, y + 4 + i * 5, TILE - 8 - i * 4, 5);
  });
}
