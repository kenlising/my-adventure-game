// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  THE ENDLESS SHOP: in Endless mode (past stage 15), taking the stairs
//  opens the shop before the next stage.
//    PEARLS: you earn 1 pearl for every 250 points you score in Endless
//    mode (your score itself never goes down).
//    UP / DOWN to choose, ENTER or SPACE to buy, ESC (or "Leave") to go on.
//    On phones: tap what you want.
// =====================================================================

const PEARL_POINTS = 250; // points for each pearl

let pearls = 0;          // pearls you have
let pearlProgress = 0;   // points toward the next pearl

// Every time you score (ui/screens.js addScore): pearls, in Endless mode.
function earnPearls(points) {
  if (!endlessMode || points <= 0) return; // core/endless.js
  pearlProgress += points;
  while (pearlProgress >= PEARL_POINTS) {
    pearlProgress -= PEARL_POINTS;
    pearls += 1;
  }
}

// What's for sale. can() = is it any use to you right now?
const SHOP_ITEMS = [
  { name: "Heal 2", text: "Get 2 health back", cost: 4,
    can: () => player.hp < player.maxHp,
    buy() { healPlayer(2); } },                                               // player/player.js
  { name: "Ice cubes x8", text: "A bag of 8 ice cubes", cost: 3,
    can: () => true,
    buy() { player.iceCubes += 8; if (player.weapon === "none") player.weapon = "ice"; } },
  { name: "Bubble shield", text: "Blocks the next hit", cost: 5,
    can: () => player.shield === 0,
    buy() { player.shield = 1; } },                                           // world/pickups.js
  { name: "+1 max health", text: "And heal 1", cost: 12,
    can: () => player.maxHp < 10 + gentleHp(),                                // core/settings.js
    buy() { player.maxHp += 1; player.hp += 1; } },
  { name: "Mystery upgrade", text: "A random upgrade you can still get", cost: 15,
    can: () => availableUpgrades().length > 0,                                // world/chest.js
    buy() {
      const upgrade = randomItem(availableUpgrades());
      upgrade.apply();
      message = "Mystery upgrade: " + upgrade.name + "! (" + upgrade.text + ")";
    } },
];

// Taking the stairs (core/update.js): in Endless mode, shop first.
function takeStairs() {
  goalAtStairs(); // world/goals.js (before the shop, so its reward is yours to spend)
  if (endlessMode && stage >= FINAL_STAGE) { // world/stage.js
    openMenu("shop"); // ui/menus.js
    setFireSound(false);
    message = "Welcome to the shop! Spend your pearls.";
  } else {
    goToNextStage(); // world/stage.js
  }
}

// Leave the shop: on to the next stage.
function leaveShop() {
  gameState = "playing";
  goToNextStage();
}

// Buy row i, if you can.
function buyShopItem(i) {
  const item = SHOP_ITEMS[i];
  if (!item) return leaveShop(); // the last row: "Leave"
  if (pearls < item.cost || !item.can()) {
    beep("bonk");
    message = pearls < item.cost ? "Not enough pearls for that yet." : "You don't need that right now.";
    return;
  }
  pearls -= item.cost;
  const before = message;
  item.buy();
  if (message === before) message = item.name + "! (" + pearls + " pearls left)";
  stats.bought += 1;
  earnTrophy("shopper"); // ui/achievements.js
  beep("upgrade");
}

MENU_SCREENS.shop = {
  update() {
    if (justPressed("escape") || justPressed("backspace")) return leaveShop();
    moveMenuChoice(SHOP_ITEMS.length + 1);
    if (justPressed("enter") || justPressed(" ")) buyShopItem(menuChoice);
  },
  draw() {
    darkenScreen(0.85); // ui/screens.js
    centerText("THE SHOP", 78, 38, "#ffd700", true);
    centerText("Pearls: " + pearls + "     (1 pearl for every " + PEARL_POINTS + " points)", 110, 17, "#aee6ff");
    shopRowRects().forEach((rect, i) => {
      const item = SHOP_ITEMS[i];
      const selected = i === menuChoice;
      drawMenuButton(rect, "", selected); // ui/screens.js
      if (!item) {
        ctx.textAlign = "center";
        ctx.font = "bold 17px sans-serif";
        ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
        ctx.fillText("Leave: on to stage " + (stage + 1), rect.x + rect.w / 2, rect.y + 26);
        return;
      }
      const ok = pearls >= item.cost && item.can();
      ctx.textAlign = "left";
      ctx.font = "bold 17px sans-serif";
      ctx.fillStyle = !ok ? "#777777" : selected ? "#ffd700" : "#ffffff";
      ctx.fillText(item.name, rect.x + 16, rect.y + 20);
      ctx.font = "12px sans-serif";
      ctx.fillStyle = ok ? "#bbbbbb" : "#666666";
      ctx.fillText(item.can() ? item.text : "You don't need this right now", rect.x + 16, rect.y + 36);
      ctx.textAlign = "right";
      ctx.font = "bold 17px sans-serif";
      ctx.fillStyle = pearls >= item.cost ? "#aee6ff" : "#ff7675";
      ctx.fillText(item.cost + " pearls", rect.x + rect.w - 16, rect.y + 27);
    });
    const help = isTouch ? "Tap what you want to buy" : "UP / DOWN: choose  ·  ENTER: buy  ·  ESC: leave";
    centerText(help, view.height - 40, 15, "#cccccc");
  },
  tap(p) {
    const i = menuRowAt(p, shopRowRects()); // ui/menus.js
    if (i < 0) return;
    menuChoice = i;
    buyShopItem(i);
  },
};

function shopRowRects() {
  return menuRowRects(SHOP_ITEMS.length + 1, 135, 520, 46, 8);
}
