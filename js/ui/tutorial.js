// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  HOW TO PLAY: a picture guide to everything in the game, page by page.
//  Open it from the title screen (H, or the HOW TO PLAY button) or from
//  the pause menu.
//  The first time something new happens, the game pauses and shows just
//  the pages about it: see ui/lessons.js.
//    LEFT / RIGHT  turn the page        ESC  close
//    On phones: tap PREV, NEXT or CLOSE.
//  The pictures are drawn by ui/tutorial-draw.js.
// =====================================================================

// The name of a control, on this device (keyboard or touch screen).
function controlName(action) {
  const names = isTouch
    ? { move: "your left thumb", weapon: "USE", swap: "SWAP", skill: "the skill button", pause: "II" }
    : { move: "the arrow keys or WASD", weapon: "SPACE", swap: "Q", skill: "SHIFT", pause: "P" };
  return names[action];
}

// The pages. Each item has a picture (icon), a name, and some text.
// (Text can be a function, when it depends on the controls or your animal.)
const TUTORIAL_PAGES = [
  {
    title: "Your goal",
    items: [
      { icon: () => drawKeyIcon(), name: "1. Find the KEY",
        text: "It's hidden somewhere far away. The minimap (top right) fills in as you explore." },
      { icon: () => drawDoorIcon(), name: "2. Open the VAULT DOOR",
        text: "Walk up to the locked door while you have the key." },
      { icon: () => drawChestIcon(), name: "3. Open the TREASURE CHEST",
        text: "+200 points, then choose: HEAL (all your health back) or UPGRADE (pick 1 of 3 random upgrades!)." },
      { icon: () => drawStairs(-16, -16), name: "4. Take the STAIRS",
        text: "On to the next stage, with more shrimp. Every 5th stage, a boss! Beat the boss on stage 15 to WIN." },
    ],
  },
  {
    title: "Moving and staying alive",
    items: [
      { icon: () => drawAnimalIcon(player.animal), name: "Move",
        text: () => "Move with " + controlName("move") + "." },
      { icon: () => drawSkillIcon(), name: () => "Special skill: " + animal().skillName,
        text: () => (isTouch ? "Tap the skill button, or FLICK it the way you want to go. "
                             : "Tap " + controlName("skill") + " to use it, or HOLD it to aim and let go. ") +
                    "You're safe during it. It recharges in a few seconds." },
      { icon: () => drawHeartIcon(), name: "Health",
        text: "A shrimp poke costs 1, a mantis charge 2. After a hit you blink: safe for a moment. No health left = game over." },
      { icon: () => drawPauseIcon(), name: "Pause",
        text: () => "Press " + controlName("pause") + " to pause: keep playing, save and quit, start over, sound, or the view (V: 3D, first person)." },
    ],
  },
  {
    title: "Items",
    items: [
      { icon: () => drawIcePickup(0, 2), name: "Ice cubes",
        text: () => "Throw with " + controlName("weapon") + ". A frozen shrimp can't move or hurt you for a while." },
      { icon: () => drawChiliPickup(0, 0), name: "Chili pepper",
        text: () => "Hold " + controlName("weapon") + " to breathe fire for a few seconds. Fire COOKS shrimp. " +
                    "Got ice too? " + controlName("swap") + " switches weapons." },
      { icon: () => drawChiliShrimp(), name: "Chili shrimp",
        text: "A cooked shrimp. Walk into it to eat it: +2 health!" },
      { icon: () => drawButterPickup(0, 0), name: "Butter",
        text: "Shrimp run from you! Touch one to BUTTER it: it fights on your side, using its special skill." },
    ],
  },
  {
    title: "Combos (bonus points!)",
    items: [
      { icon: () => drawShrimpIcon("normal", "frozen"), name: "Shatter  +60",
        text: "Smash a frozen shrimp with a belly dive (or the seal's shockwave)." },
      { icon: () => drawSteamIcon(), name: "Steamed  +80",
        text: "Breathe fire on a frozen shrimp: it's cooked instantly." },
      { icon: () => drawUrchin(-16, -16), name: "Spiked",
        text: "Stand behind a sea urchin and let a mantis shrimp charge at you. Ouch (for the mantis)!" },
      { icon: () => drawShrimpIcon("mantis", "buttered"), name: "Knockback",
        text: "A buttered mantis charges at enemy shrimp and knocks them flying." },
    ],
  },
  {
    title: "Shrimp",
    items: [
      { icon: () => drawShrimpIcon("normal"), name: "Shrimp",
        text: "Swim around and poke you. There are more every stage, and new ones keep coming." },
      { icon: () => drawShrimpIcon("mantis"), name: "Mantis shrimp (teal, from stage 2)",
        text: "Spots you, winds up (a red \"!\"), then CHARGES in a straight line. Step aside! It's dazed if it hits a wall." },
      { icon: () => drawShrimpIcon("pistol"), name: "Pistol shrimp (blue, from stage 3)",
        text: "Shoots bubbles from far away. Its claw glows just before: move out of the way." },
      { icon: () => drawShrimpIcon("hermit"), name: "Hermit crab (from stage 4)",
        text: "Ice bounces off its shell, and it's tough. Use fire!" },
    ],
  },
  {
    title: "Dangers",
    items: [
      { icon: () => drawDifficultyIcon(), name: "It gets harder",
        text: "EASY until the first boss, MEDIUM from stage 6, HARD from stage 11: more and faster shrimp, less warning." },
      { icon: () => drawCrownIcon(), name: "Bosses (stages 5, 10 and 15)",
        text: "The Prawn King, the Jellyfish Queen, then the Lobster Emperor. Watch their warnings: dazed or tired, they take double damage." },
      { icon: () => drawUrchin(-16, -16), name: "Sea urchins (from stage 2)",
        text: "Spiky! Bumping into one costs 1 health. Nobody can walk through them." },
      { icon: () => drawShrimpIcon("mantis"), name: "Mini bosses (stages 8 and 13)",
        text: "Giant shrimp guarding a big room. Too big to freeze or cook: ice chips them, fire burns them slowly." },
    ],
  },
  {
    title: "Stage themes",
    items: [
      { icon: () => drawGroundIcon("kelp"), name: "Different every game",
        text: "After stage 1, the themes come in a new random order each time you play." },
      { icon: () => drawGroundIcon("ice"), name: "Ice Cave: ice",
        text: "You slide! Fast, but hard to turn and stop." },
      { icon: () => drawGroundIcon("kelp"), name: "Kelp Forest: kelp",
        text: "Hide in it: mantis and pistol shrimp can't see you there." },
      { icon: () => drawGroundIcon("lava"), name: "Volcano: lava",
        text: "Keep out of it. But chili fire breath lasts twice as long here!" },
    ],
  },
  {
    title: "Special rooms",
    items: [
      { icon: () => drawNest(-16, -16, -1, -1), name: "Shrimp nest",
        text: "Keeps hatching shrimp until you destroy it. Fire burns it down fastest. Reward: points and health." },
      { icon: () => drawCrack(-16, -16), name: "Cracked wall",
        text: "A SECRET ROOM is behind it, with a gift! Break the wall with your special skill." },
      { icon: () => drawBars(-16, -16), name: "Trap room (from stage 6)",
        text: "Step inside and the doors slam shut! Kill (or cook, or butter) every shrimp to escape." },
      { icon: () => drawDarkIcon(), name: "Dark room",
        text: "You can only see right around you. Careful!" },
    ],
  },
  {
    title: "Animals and saving",
    items: [
      { icon: () => drawAnimalIcon("seal"), name: "Free new animals",
        text: "In cages: SEAL (stage 5), PUFFIN (8), OCTOPUS (10), TURTLE (13). Beat the guard for the key! Win for the ORCA." },
      { icon: () => drawAnimalIcon("turtle"), name: "Change animal",
        text: "Pause, then \"Change animal\": switch to any animal you've freed, upgrades and all." },
      { icon: () => drawSaveIcon(), name: "Saving",
        text: "Saves at the start of every stage (from 2). Pause, Save & quit, then CONTINUE on the title screen." },
      { icon: () => drawGameOverIcon(), name: "Game over",
        text: "The run ends, but your high score and freed animals are kept. Have fun!" },
    ],
  },
];

let tutorialPages = TUTORIAL_PAGES; // the pages showing right now (all, or a lesson's)
let tutorialPage = 0;
let tutorialReturnTo = "title"; // the screen to go back to when it closes
let inLesson = false;           // a first-time lesson (not the whole guide)?

// Open the guide (from the title screen, or the pause menu).
function openTutorial() {
  showTutorialPages(TUTORIAL_PAGES, false);
}

// Show some pages: the whole guide, or a first-time lesson (ui/lessons.js).
function showTutorialPages(pages, lesson) {
  tutorialPages = pages;
  inLesson = lesson;
  tutorialReturnTo = gameState;
  tutorialPage = 0;
  gameState = "tutorial";
  setFireSound(false);
  beep("select");
}

function closeTutorial() {
  gameState = tutorialReturnTo;
  beep("select");
}

function turnTutorialPage(step) {
  const page = tutorialPage + step;
  if (page < 0 || page >= tutorialPages.length) return;
  tutorialPage = page;
  beep("select");
}

// Called every frame while the guide is open (from core/update.js).
function updateTutorial() {
  if (inLesson && (justPressed("escape") || justPressed("x") || justPressed("backspace"))) {
    skipAllLessons(); // ui/lessons.js: no more lessons (they're all in How to play)
    closeTutorial();
    message = "Lessons skipped. You can read them any time in How to play.";
    return;
  }
  if (justPressed("escape") || justPressed("h") || justPressed("backspace")) {
    closeTutorial();
    return;
  }
  if (justPressed("arrowleft") || justPressed("a")) {
    turnTutorialPage(-1);
    return;
  }
  // A lesson: ANY key carries on (players often just try to keep moving).
  // The whole guide: RIGHT, ENTER or SPACE.
  const next = inLesson ? Object.keys(pressed).length > 0 // input/keyboard.js
                        : justPressed("arrowright") || justPressed("d") || justPressed("enter") || justPressed(" ");
  if (next) nextTutorialPage();
}

// The next page, or close it after the last one.
function nextTutorialPage() {
  if (tutorialPage === tutorialPages.length - 1) closeTutorial();
  else turnTutorialPage(1);
}

// Where the buttons are (to draw them, and for input/touch.js).
function tutorialButtonRects() {
  const w = 150;
  const h = 42;
  const y = view.height - 62;
  const mid = view.width / 2;
  return {
    prev: { x: mid - w * 1.5 - 20, y, w, h },
    close: { x: mid - w / 2, y, w, h },
    next: { x: mid + w / 2 + 20, y, w, h },
  };
}
