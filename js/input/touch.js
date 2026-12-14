// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TOUCH: play on a phone or tablet!
//    Left thumb  - drag anywhere on the left half to move (a joystick
//                  appears where your thumb lands)
//    Right thumb - buttons: USE (weapon), your special skill, SWAP (switch weapon)
//                  FLICK to aim: touch USE or the skill button and slide your
//                  finger the way you want, then let go. (Ice cubes are
//                  thrown when you let go; fire breath turns as you slide.)
//    Top middle  - II (pause) and the sound button
//    Menus       - just tap
//  FIRST PERSON (view3d/first-person.js): the left thumb only moves (the
//  joystick walks and steps sideways); the right thumb does the looking:
//  drag on the right half, or slide your finger while holding USE or
//  SKILL, to aim and shoot with one thumb.
//
//  The buttons press the same "keys" as the keyboard (see input/keyboard.js),
//  so the rest of the game works exactly the same.
//
//  It also asks you to turn the phone sideways if it's held upright.
//  (Fitting the game to the screen is in ui/screen-fit.js.)
// =====================================================================

// Is this a touch screen? We guess from the device at the start, and
// switch on for sure the first time someone touches the screen.
let isTouch = typeof window !== "undefined" && !!window.matchMedia &&
              window.matchMedia("(pointer: coarse)").matches;

const JOYSTICK_RADIUS = 91;   // how far the knob can move from the center (pixels)
const JOYSTICK_KNOB = 39;     // the size of the knob (pixels)
const JOYSTICK_DEADZONE = 0.35; // ignore tiny thumb wiggles (0 to 1)

// The on-screen buttons (r = how big). pos() works out where each one
// goes, so they stay in the corners whatever the screen size.
const TOUCH_BUTTONS = [
  { key: " ",     label: "USE",   r: 85, pos: () => ({ x: view.width - 110, y: view.height - 125 }) },
  { key: "shift", label: "SKILL", r: 65, pos: () => ({ x: view.width - 300, y: view.height - 80 }) },
  { key: "q",     label: "SWAP",  r: 47, pos: () => ({ x: view.width - 260, y: view.height - 250 }) },
  { key: "p",     label: "II",    r: 39, pos: () => ({ x: view.width / 2 - 55, y: 50 }) },
  { key: "m",     label: "",      r: 39, pos: () => ({ x: view.width / 2 + 55, y: 50 }) },
];

// The joystick: which finger is on it, where it started, where the knob is,
// and how far it's pushed (nx, ny: each -1 to 1).
const joystick = { touchId: null, baseX: 0, baseY: 0, knobX: 0, knobY: 0, nx: 0, ny: 0 };

// First person: a finger dragging on the right half to look around.
const lookTouch = { touchId: null, x: 0 };

// Which finger is holding which button: finger id -> { button, startX,
// startY } (where the finger first touched, to see which way it flicks).
const buttonTouches = new Map();
const FLICK_DISTANCE = 18;      // how far (game pixels) a finger slides on a button to aim with it
const FLICK_DEADZONE = 0.38;    // like the joystick: ignore a tiny bit of sideways slide


// Is a phone being held upright? (Then we ask you to turn it.)
function isPortraitPhone() {
  return isTouch && typeof window !== "undefined" && window.innerHeight > window.innerWidth;
}

// Turn a finger's position on the screen into game pixels.
function touchToCanvas(touch) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((touch.clientX - box.left) / box.width) * view.width,
    y: ((touch.clientY - box.top) / box.height) * view.height,
  };
}

// Try to go full screen and lock to landscape (works on Android;
// iPhones say no, which is fine).
function tryFullscreen() {
  const page = document.documentElement;
  if (!document.fullscreenElement && page.requestFullscreen) {
    page.requestFullscreen()
      .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape"))
      .catch(() => {});
  }
}


// ---------------------------------------------------------------------
// TOUCH EVENTS
// ---------------------------------------------------------------------

function handleTouchStart(e) {
  e.preventDefault(); // stop the browser from scrolling or zooming
  if (!isTouch) {
    isTouch = true;
    fitScreen(); // ui/screen-fit.js: switch to the full-screen phone layout
  }
  unlockAudio(); // shared/sound.js

  for (const touch of e.changedTouches) {
    const p = touchToCanvas(touch);

    // Menus: tap a card or a button.
    if (MENU_SCREENS[gameState]) { // ui/menus.js: settings, trophies, the shop
      MENU_SCREENS[gameState].tap(p);
      continue;
    }
    if (gameState === "title") {
      tryFullscreen();
      tapTitle(p);
      continue;
    }
    if (gameState === "won") { // ui/screens.js: KEEP GOING (Endless) or TITLE SCREEN
      const b = victoryButtonRects();
      if (pointInRect(p, b.endless)) tapKey("enter");
      else if (pointInRect(p, b.title)) tapKey("escape");
      continue;
    }
    if (gameState === "gameover") {
      tapKey("enter"); // play again
      continue;
    }
    if (gameState === "tutorial") {
      const b = tutorialButtonRects(); // ui/tutorial.js
      if (pointInRect(p, b.prev)) tapKey("arrowleft");
      else if (pointInRect(p, b.close)) tapKey("escape");
      else if (pointInRect(p, b.next) || inLesson) tapKey("enter"); // a lesson: tap ANYWHERE to carry on
      continue;
    }
    if (gameState === "choosing") {
      if (chest.phase === "pick") {
        chestCardRects().forEach((card, i) => { // world/chest-draw.js
          if (pointInRect(p, { ...card, y: card.y - 10, h: card.h + 10 })) {
            chest.selected = i;
            tapKey("enter");
          }
        });
      } else if (chest.phase === "upgrade") {
        upgradeCardRects().forEach((card, i) => { // world/chest-draw.js: tap the upgrade you want
          if (pointInRect(p, { ...card, y: card.y - 10, h: card.h + 10 })) {
            chest.choice = i;
            tapKey("enter");
          }
        });
      }
      continue;
    }
    if (gameState === "paused" && pickingAnimal) { // ui/pause.js: "Change animal"
      const index = titleCardRects().findIndex(rect => pointInRect(p, rect)); // ui/title.js
      if (index >= 0) pickAnimal(index);
      else pickingAnimal = false; // tapped somewhere else: back to the pause menu
      continue;
    }
    if (gameState === "paused") {
      let onButton = false;
      pauseButtonRects().forEach((rect, i) => { // ui/pause.js
        if (pointInRect(p, rect)) {
          pauseChoice = i;
          tapKey("enter");
          onButton = true;
        }
      });
      // Tapped somewhere else (not II or the sound button either)? Keep playing.
      if (!onButton && !buttonAt(p)) {
        resumeGame(); // ui/pause.js
        continue;
      }
      // (the II and sound buttons still work, below)
    }

    // Did we hit a button?
    const button = buttonAt(p);
    if (button) {
      buttonTouches.set(touch.identifier, { button, startX: p.x, startY: p.y, lastX: p.x });
      if (button.key === " " && player.weapon === "ice" && !powerUsesWeaponButton()) {
        player.throwAiming = true; // ice: thrown when you let go, the way you flicked
      } else {
        pressKey(button.key);
      }
      continue;
    }

    if (gameState === "paused") continue;

    // Left half of the screen: start the joystick right where the thumb is.
    if (p.x < view.width / 2 && joystick.touchId === null) {
      joystick.touchId = touch.identifier;
      joystick.baseX = p.x;
      joystick.baseY = p.y;
      joystick.knobX = p.x;
      joystick.knobY = p.y;
      joystick.nx = joystick.ny = 0;
    } else if (p.x >= view.width / 2 && lookTouch.touchId === null && usingFirstPerson()) {
      // First person, right half: drag to look around (view3d/first-person.js).
      lookTouch.touchId = touch.identifier;
      lookTouch.x = p.x;
    }
  }
}

function handleTouchMove(e) {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    // A finger sliding on USE or the skill button: aim that way.
    const hold = buttonTouches.get(touch.identifier);
    if (hold && (hold.button.key === " " || hold.button.key === "shift")) {
      const p = touchToCanvas(touch);
      if (usingFirstPerson()) lookByDrag(p.x - hold.lastX); // first person: slide on the button to aim
      else aimByFlick(p.x - hold.startX, p.y - hold.startY);
      hold.lastX = p.x;
    }
    if (touch.identifier === joystick.touchId) {
      const p = touchToCanvas(touch);
      moveJoystick(p.x, p.y);
    }
    if (touch.identifier === lookTouch.touchId) {
      const p = touchToCanvas(touch);
      lookByDrag(p.x - lookTouch.x); // view3d/first-person.js
      lookTouch.x = p.x;
    }
  }
}

function handleTouchEnd(e) {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    if (touch.identifier === joystick.touchId) {
      joystick.touchId = null;
      joystick.nx = joystick.ny = 0;
      setJoystickKeys(0, 0); // let go: stop moving
    }
    if (touch.identifier === lookTouch.touchId) lookTouch.touchId = null;
    const hold = buttonTouches.get(touch.identifier);
    if (hold) {
      if (hold.button.key === " " && player.throwAiming) {
        player.throwAiming = false;
        tapKey(" "); // let go: throw the ice cube (the way you flicked)
      } else {
        releaseKey(hold.button.key);
      }
      buttonTouches.delete(touch.identifier);
    }
  }
}

// The title screen: tap an animal to pick it, then NEW GAME or CONTINUE.
function tapTitle(p) {
  titleCardRects().forEach((rect, i) => { // ui/title.js
    if (pointInRect(p, rect) && titleChoice !== i) moveTitleChoice(i - titleChoice);
  });
  const buttons = titleButtonRects();
  if (pointInRect(p, buttons.newGame)) tapKey("enter");
  if (buttons.continue && pointInRect(p, buttons.continue)) tapKey("c");
  if (pointInRect(p, buttons.howTo)) tapKey("h");
  if (buttons.endless && pointInRect(p, buttons.endless)) tapKey("e");
  if (pointInRect(p, buttons.view)) tapKey("v");
  if (pointInRect(p, buttons.settings)) tapKey("o");
  if (pointInRect(p, buttons.trophies)) tapKey("t");
}

// A flick: turn your aim the way the finger slid (8 directions, like the
// arrow keys), once it has slid far enough.
function aimByFlick(dx, dy) {
  if (usingFirstPerson()) return; // first person: you aim where you look (view3d/first-person.js)
  const dist = Math.hypot(dx, dy);
  if (dist < FLICK_DISTANCE) return;
  const nx = dx / dist;
  const ny = dy / dist;
  player.aimX = Math.abs(nx) > FLICK_DEADZONE ? Math.sign(nx) : 0;
  player.aimY = Math.abs(ny) > FLICK_DEADZONE ? Math.sign(ny) : 0;
  player.aimMoved = true; // it was aimed (the octopus grabs that way)
  if (player.aimX !== 0) player.facing = player.aimX;
}

// Which button (if any) is at this point? Buttons are a bit bigger than
// they look, so they're easy to hit with a thumb.
function buttonAt(p) {
  // Only the pause and sound buttons work while paused.
  const usable = gameState === "paused"
    ? TOUCH_BUTTONS.filter(b => b.key === "p" || b.key === "m")
    : TOUCH_BUTTONS;
  for (const button of usable) {
    const c = button.pos();
    if (Math.hypot(p.x - c.x, p.y - c.y) <= button.r + 12) return button;
  }
  return null;
}

// Move the knob toward the thumb (but no further than the edge of the
// joystick), then work out which direction keys that means.
function moveJoystick(x, y) {
  let dx = x - joystick.baseX;
  let dy = y - joystick.baseY;
  const dist = Math.hypot(dx, dy);
  if (dist > JOYSTICK_RADIUS) {
    dx = (dx / dist) * JOYSTICK_RADIUS;
    dy = (dy / dist) * JOYSTICK_RADIUS;
  }
  joystick.knobX = joystick.baseX + dx;
  joystick.knobY = joystick.baseY + dy;
  joystick.nx = dx / JOYSTICK_RADIUS;
  joystick.ny = dy / JOYSTICK_RADIUS;
  setJoystickKeys(joystick.nx, joystick.ny);
}

// Turn a joystick direction (each from -1 to 1) into arrow "keys".
// Pushing diagonally holds two arrows at once, just like on a keyboard.
function setJoystickKeys(nx, ny) {
  const set = (k, on) => (on ? pressKey(k) : releaseKey(k));
  set("arrowleft",  nx < -JOYSTICK_DEADZONE);
  set("arrowright", nx >  JOYSTICK_DEADZONE);
  set("arrowup",    ny < -JOYSTICK_DEADZONE);
  set("arrowdown",  ny >  JOYSTICK_DEADZONE);
}

// The window lost focus: let go of the joystick and the buttons.
function releaseAllTouches() {
  joystick.touchId = null;
  joystick.nx = joystick.ny = 0;
  lookTouch.touchId = null;
  buttonTouches.clear();
  player.throwAiming = false;
}

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("blur", releaseAllTouches);
  window.addEventListener("touchstart", handleTouchStart, { passive: false });
  window.addEventListener("touchmove", handleTouchMove, { passive: false });
  window.addEventListener("touchend", handleTouchEnd, { passive: false });
  window.addEventListener("touchcancel", handleTouchEnd, { passive: false });
}
