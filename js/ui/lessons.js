// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  LESSONS: at the START of a stage (never in the middle of the action),
//  the game pauses and shows short pages about the new things on THIS
//  stage: its dangers, special rooms, items... (using the guide's pages
//  too: ui/tutorial.js). Each lesson only ever shows once (core/save.js
//  remembers). At most MAX_LESSON_PAGES pages at a time, so it's never
//  too much to read: anything left waits for the next stage that has it.
//  (Nothing can attack you meanwhile: the game is paused, and no shrimp
//  start in your starting room: world/map.js.)
//
//  To add a lesson: add a page below, then a line to LESSONS saying which
//  stages it's for. (Lesson ids: lowercase letters only.)
// =====================================================================

// Shorter ways to write a page item.
const lessonItem = (icon, name, text) => ({ icon, name, text });
const weaponKey = () => controlName("weapon"); // ui/tutorial.js: SPACE or USE
const skillKey = () => controlName("skill");   // SHIFT or the skill button


// ---------------------------------------------------------------------
// ITEMS
// ---------------------------------------------------------------------

const ICE_PAGE = { title: "ICE CUBES and combos", items: [
  lessonItem(() => drawIcePickup(0, 2), "Throw them",
    () => isTouch ? "Tap USE to throw one the way you face, or FLICK it the way you want."
                  : "Press " + weaponKey() + " to throw one the way you're facing. How many you have: top left."),
  lessonItem(() => drawShrimpIcon("normal", "frozen"), "Freeze shrimp",
    "A frozen shrimp can't move or hurt you, for a few seconds. (Ice bounces off hermit crabs' shells!)"),
  lessonItem(() => drawShrimpIcon("normal", "frozen"), "Combo: Shatter  +60",
    "Belly dive into a frozen shrimp (or land the seal's shockwave next to it) to smash it!"),
  lessonItem(() => drawSteamIcon(), "Combo: Steamed  +80",
    () => "Got a chili too? Breathe fire on a frozen shrimp: cooked instantly! (" + controlName("swap") + " switches weapons.)"),
] };

const CHILI_PAGE = { title: "CHILI peppers", items: [
  lessonItem(() => drawChiliPickup(0, 0), "Breathe fire",
    () => "Hold " + weaponKey() + " to breathe fire, for a few seconds (the timer is top left)."),
  lessonItem(() => drawChiliShrimp(), "Cook shrimp",
    "Fire cooks shrimp into CHILI SHRIMP. Walk into one to eat it: +2 health!"),
  lessonItem(() => drawNest(-16, -16, -1, -1), "Burn nests",
    "Fire is the fastest way to destroy a shrimp nest."),
  lessonItem(() => drawSteamIcon(), "Combo: Steamed  +80",
    () => "Freeze a shrimp with ice, then breathe fire on it. (" + controlName("swap") + " switches weapons.)"),
] };

const BUTTER_PAGE = { title: "BUTTER", items: [
  lessonItem(() => drawButterPickup(0, 0), "Shrimp run away",
    "Pick up butter and you're buttery: shrimp are scared of you and run off to hide."),
  lessonItem(() => drawShrimpIcon("normal", "buttered"), "Butter a shrimp",
    "Touch one to BUTTER it: it fights the other shrimp for you, using its special skill."),
  lessonItem(() => drawButterPickup(0, 0), "It wears off",
    "The timer is top left, and you blink when it's nearly gone. More butter turns up later."),
] };


// ---------------------------------------------------------------------
// DANGERS AND PLACES
// ---------------------------------------------------------------------

const URCHIN_PAGE = { title: "SEA URCHINS", items: [
  lessonItem(() => drawUrchin(-16, -16), "Spiky!",
    "Bumping into one costs 1 health, and nobody can walk through them."),
  lessonItem(() => drawShrimpIcon("mantis"), "Trick a mantis",
    "Stand behind an urchin and let a mantis shrimp charge at you: it crashes into the spikes!"),
  lessonItem(() => drawAnimalIcon("puffin"), "Fly over",
    "The puffin can fly right over them."),
] };

const SLIPPERY_PAGE = { title: "Slippery ICE", items: [
  lessonItem(() => drawGroundIcon("ice"), "You slide",
    "On ice you speed up, and keep sliding when you let go. Fast, but hard to stop!"),
  lessonItem(() => drawAnimalIcon(player.animal), "Tip",
    "Let go a little early, so you stop where you want."),
] };

const KELP_PAGE = { title: "KELP", items: [
  lessonItem(() => drawGroundIcon("kelp"), "Hide in it",
    "Mantis and pistol shrimp can't see you in kelp. Hide there when one is about to attack!"),
] };

const LAVA_PAGE = { title: "LAVA", items: [
  lessonItem(() => drawGroundIcon("lava"), "Hot!",
    "Standing in lava costs 1 health. Using your special skill over it is safe."),
  lessonItem(() => drawChiliPickup(0, 0), "Hot chili",
    "In the Volcano, chili fire breath lasts twice as long."),
] };

const BOSS_PAGE = { title: "The PRAWN KING!", items: [
  lessonItem(() => drawCrownIcon(), "A boss",
    "He has lots of health and big attacks, but he always warns you first. Watch him!"),
  lessonItem(() => drawWarningMark(0, 4, 26), "His warnings",
    "A red circle: a slam (get out!). Puffing up: bubbles. A red \"!\": a charge (step aside). Glowing: he calls shrimp."),
  lessonItem(() => drawDizzyStars(0, 0, 3, 12, 4, 4, 0.12), "Make him crash",
    "If his charge hits a wall, he's DAZED: hit him then for double damage!"),
  lessonItem(() => drawCageIcon(), "A caged animal?",
    () => cagedAnimal ? "He's keeping the " + ANIMALS[cagedAnimal].name.toUpperCase() + " in a cage. Beat him for the key, and set it free!" // boss/cage.js
                      : "Beat him to win his treasure chest."),
] };

// Pictures of the other bosses, for their pages (boss/boss-draw.js).
function drawBossIcon(type) {
  const saved = boss.type;
  boss.type = type;
  ctx.scale(1.3, 1.3);
  if (type === "jelly") drawJellyQueen(false, frameCount);
  else drawLobsterEmperor(false, frameCount);
  boss.type = saved;
}

const JELLY_PAGE = { title: "The JELLYFISH QUEEN!", items: [
  lessonItem(() => drawBossIcon("jelly"), "She floats",
    "Right over the walls, so she can follow you anywhere. Keep moving!"),
  lessonItem(() => drawWarningMark(0, 4, 26, "#f78fe0"), "Zap and sweep",
    "A pink ring: a zap (get out!). Faint tentacles: they're about to sweep around her. Step over them!"),
  lessonItem(() => drawDizzyStars(0, 0, 3, 12, 4, 4, 0.12), "She gets tired",
    "After a sweep she's TIRED: hit her then for double damage!"),
  lessonItem(() => drawCageIcon(), "Babies (and a cage?)",
    () => "Her baby jellyfish drift after you." + (cagedAnimal // boss/cage.js
      ? " She keeps the " + ANIMALS[cagedAnimal].name.toUpperCase() + " in a cage: beat her for the key!" : "")),
] };

const LOBSTER_PAGE = { title: "The FINAL BOSS!", items: [
  lessonItem(() => drawBossIcon("lobster"), "The Lobster Emperor",
    "Beat him and you WIN the game! His armor halves your damage..."),
  lessonItem(() => drawDizzyStars(0, 0, 3, 12, 4, 4, 0.12), "...so make him crash",
    "If his charge hits a wall he's DAZED: no armor, and double damage!"),
  lessonItem(() => drawWarningMark(0, 4, 26), "Claw crush",
    "A red target appears where you stand: his claws slam down there next. MOVE!"),
] };

const MINIBOSS_PAGE = { title: "A MINI BOSS!", items: [
  lessonItem(() => drawShrimpIcon("normal"), "A giant shrimp",
    "It guards a big room. It's too big for the corridors, so you can always back away."),
  lessonItem(() => drawIcePickup(0, 2), "Too big to freeze or cook",
    "Ice chips it and fire burns it slowly. A belly dive or the seal's shockwave hit hard."),
  lessonItem(() => drawHeartIcon(), "Reward",
    () => cagedAnimal ? "+500 points, and the key to the " + ANIMALS[cagedAnimal].name.toUpperCase() + "'s cage!"
                      : "+500 points, and all your health back."),
] };

const OCTOPUS_PAGE = { title: "You're the OCTOPUS!", items: [
  lessonItem(() => drawAnimalIcon("octopus"), "Gobble",
    () => "Tap " + skillKey() + " to grab and EAT the nearest shrimp (or urchin, or baby jellyfish). Hold it to aim. +1 health!"),
  lessonItem(() => drawShrimpIcon("mantis"), "Copy its power",
    "Shrimp: speed. Mantis: a dash. Pistol: bubbles. Hermit: a shell. Urchin: spikes. Jellyfish: a sting!"),
  lessonItem(() => drawSkillIcon(), "One at a time",
    () => "Gobbling again clears your power. Dashes, bubbles and stings use " + weaponKey() + "."),
] };


// ---------------------------------------------------------------------
// SPECIAL ROOMS
// ---------------------------------------------------------------------

const NEST_PAGE = { title: "SHRIMP NESTS", items: [
  lessonItem(() => drawNest(-16, -16, -1, -1), "It hatches shrimp",
    "Every few seconds, until you destroy it."),
  lessonItem(() => drawChiliPickup(0, 0), "Destroy it",
    "Fire burns it fastest. Ice cubes, a belly dive, or the seal's shockwave work too."),
  lessonItem(() => drawHeartIcon(), "Reward",
    "+150 points, and +1 health."),
] };

const CRACK_PAGE = { title: "CRACKED WALLS", items: [
  lessonItem(() => drawCrack(-16, -16), "A secret room",
    "A hidden room is behind one, with a gift inside: health, ice cubes, points... or even +1 max health!"),
  lessonItem(() => drawSkillIcon(), "Break it",
    () => player.animal === "seal" ? "Land a BOUNCE next to it (" + skillKey() + ")."
        : player.animal === "puffin" ? "FLY into it (" + skillKey() + ")."
        : "BELLY DIVE into it (" + skillKey() + "). Just walking into it won't work."),
] };

const TRAP_PAGE = { title: "TRAP ROOMS", items: [
  lessonItem(() => drawBars(-16, -16), "You get locked in",
    "Step into one and bars slam over the doors! You can't get out until every shrimp inside is beaten."),
  lessonItem(() => drawShrimpIcon("normal", "buttered"), "Beat them",
    "Kill them, cook them, or butter them. Combos help!"),
  lessonItem(() => drawHeartIcon(), "Reward",
    "+250 points and +1 health once you escape."),
] };

const DARK_PAGE = { title: "DARK ROOMS", items: [
  lessonItem(() => drawDarkIcon(), "You can only see close by",
    "Shrimp could be hiding in the dark. Go slowly!"),
] };


// ---------------------------------------------------------------------
// ANIMALS AND PROGRESS
// ---------------------------------------------------------------------

const SEAL_PAGE = { title: "You're the SEAL!", items: [
  lessonItem(() => drawAnimalIcon("seal"), "Big and strong",
    "7 health, but slower than the penguin."),
  lessonItem(() => drawSkillIcon(), "Bounce",
    () => "Hold " + skillKey() + " to aim, let go to hop. Landing makes a SHOCKWAVE that knocks shrimp back and shatters frozen ones."),
] };

const TURTLE_PAGE = { title: "You're the SEA TURTLE!", items: [
  lessonItem(() => drawAnimalIcon("turtle"), "Tough but slow",
    "8 health: the toughest animal. But it's the slowest, too."),
  lessonItem(() => drawSkillIcon(), "Shell Spin",
    () => "Hold " + skillKey() + " to aim, let go to spin. You bounce off walls, nothing can hurt you, and shrimp you hit go flying!"),
  lessonItem(() => drawShrimpIcon("pistol"), "Send bubbles back",
    "Spin into a bubble and it flies back at whoever shot it!"),
] };

const ORCA_PAGE = { title: "You're the ORCA!", items: [
  lessonItem(() => drawAnimalIcon("orca"), "The champion",
    "Your reward for winning: fast, with 7 health."),
  lessonItem(() => drawSkillIcon(), "Tidal Wave",
    () => "Hold " + skillKey() + " to aim, let go to send a wave. Shrimp it hits are hurt and STUNNED (they can't move or attack)."),
  lessonItem(() => drawDizzyStars(0, 0, 3, 12, 4, 4, 0.12), "Big hits",
    "Waves hit bosses hard, pop bubbles, and smash cracked walls."),
] };

const PUFFIN_PAGE = { title: "You're the PUFFIN!", items: [
  lessonItem(() => drawAnimalIcon("puffin"), "Fast but fragile",
    "Quick on its feet, but only 4 health."),
  lessonItem(() => drawSkillIcon(), "Flutter",
    () => "Hold " + skillKey() + " to aim, let go to fly. Glide that way, or steer over shrimp, urchins and lava."),
] };

const SAVING_PAGE = { title: "Your game is SAVED", items: [
  lessonItem(() => drawSaveIcon(), "Checkpoints",
    () => "Every new stage saves your game. Pause (" + controlName("pause") + "), Save & quit, and CONTINUE later from the title screen."),
  lessonItem(() => drawGameOverIcon(), "Game over",
    "Ends the run (and its save), but your high score and freed animals are kept."),
] };

const HARDER_PAGE = { title: "It's getting HARDER!", items: [
  lessonItem(() => drawDifficultyIcon(), "Medium (from stage 6)",
    "More shrimp, and faster. Mantis and pistol shrimp give you less warning."),
  lessonItem(() => drawBars(-16, -16), "Trap rooms (from stage 6)",
    "Watch out for rooms that lock you in!"),
  lessonItem(() => drawDifficultyIcon(), "Hard (from stage 11)",
    "After the second boss: the toughest it gets. Reach stage 15 and beat the final boss to win!"),
] };


// ---------------------------------------------------------------------
// WHICH STAGES EACH LESSON IS FOR (the most important ones first, in
// case there are more than fit at once)
// ---------------------------------------------------------------------

const MAX_LESSON_PAGES = 4; // the most pages shown at the start of one stage

// A page of the guide, by its title.
function guidePage(title) {
  return TUTORIAL_PAGES.find(page => page.title === title); // ui/tutorial.js
}

// Is this tile anywhere on the map?
const mapHas = tile => map.some(row => row.includes(tile));

// onStage(seen) says whether the stage that's starting has that thing on
// it. ("seen" = the lessons seen BEFORE this stage started.)
const LESSONS = [
  { id: "start",    onStage: () => true,                               pages: () => [guidePage("Your goal"), guidePage("Moving and staying alive")] },
  { id: "saving",   onStage: () => stage >= 2,                         pages: () => [SAVING_PAGE] },
  { id: "harder",   onStage: () => stage >= MEDIUM_STAGE,              pages: () => [HARDER_PAGE] },   // core/difficulty.js
  { id: "boss",     onStage: () => isBossStage(stage) && bossTypeFor(stage) === "prawn", pages: () => [BOSS_PAGE] }, // boss/boss.js
  { id: "jellyboss", onStage: () => isBossStage(stage) && bossTypeFor(stage) === "jelly", pages: () => [JELLY_PAGE] },
  { id: "finalboss", onStage: () => isBossStage(stage) && bossTypeFor(stage) === "lobster", pages: () => [LOBSTER_PAGE] },
  { id: "miniboss", onStage: () => !!liveMiniBoss(),                   pages: () => [MINIBOSS_PAGE] }, // enemies/giants.js
  { id: "octopus",  onStage: () => player.animal === "octopus",        pages: () => [OCTOPUS_PAGE] },
  { id: "seal",     onStage: () => player.animal === "seal",           pages: () => [SEAL_PAGE] },
  { id: "puffin",   onStage: () => player.animal === "puffin",         pages: () => [PUFFIN_PAGE] },
  { id: "turtle",   onStage: () => player.animal === "turtle",         pages: () => [TURTLE_PAGE] },
  { id: "orca",     onStage: () => player.animal === "orca",           pages: () => [ORCA_PAGE] },
  { id: "shrimp",   onStage: () => enemies.length > 0,                 pages: () => [guidePage("Shrimp")] },
  { id: "items",    onStage: () => true,                               pages: () => [guidePage("Items")] },
  { id: "slippery", onStage: () => theme.ground === "ice",             pages: () => [SLIPPERY_PAGE] }, // world/themes.js
  { id: "kelp",     onStage: () => theme.ground === "kelp",            pages: () => [KELP_PAGE] },
  { id: "lava",     onStage: () => theme.ground === "lava",            pages: () => [LAVA_PAGE] },
  { id: "urchin",   onStage: () => mapHas("U"),                        pages: () => [URCHIN_PAGE] },   // world/urchins.js
  { id: "trap",     onStage: () => trapRooms.length > 0,               pages: () => [TRAP_PAGE] },     // world/rooms.js
  { id: "nest",     onStage: () => nests.size > 0,                     pages: () => [NEST_PAGE] },
  { id: "dark",     onStage: () => darkRooms.length > 0,               pages: () => [DARK_PAGE] },
  { id: "crack",    onStage: () => mapHas("C"),                        pages: () => [CRACK_PAGE] },
  // The details about each item, on a stage AFTER the basics (the Items page):
  { id: "ice",      onStage: seen => seen.includes("items"),           pages: () => [ICE_PAGE] },
  { id: "chili",    onStage: seen => seen.includes("items"),           pages: () => [CHILI_PAGE] },
  { id: "butter",   onStage: seen => seen.includes("items"),           pages: () => [BUTTER_PAGE] },
];

let lessonsWaiting = false; // a stage just started: show its lessons

// A stage is starting (world/stage.js, or a new game: ui/screens.js).
// Skip every lesson from now on (the lesson screen's SKIP ALL, ESC or X).
function skipAllLessons() {
  for (const lesson of LESSONS) markLessonSeen(lesson.id);
}

function startStageLessons() {
  lessonsWaiting = true;
}

// "Play again" skips the title screen, straight into stage 1: its lessons too.
if (gameState === "playing") startStageLessons();

// Called every frame from core/update.js. Right at the start of a stage,
// pause and show the lessons for what's on it (the ones you haven't seen).
function checkLessons() {
  if (!lessonsWaiting || gameState !== "playing") return;
  lessonsWaiting = false;
  const seenBefore = [...seenLessons]; // core/save.js
  const pages = [];
  for (const lesson of LESSONS) {
    if (seenBefore.includes(lesson.id) || !lesson.onStage(seenBefore)) continue;
    const lessonPages = lesson.pages();
    if (pages.length + lessonPages.length > MAX_LESSON_PAGES) continue; // too much: it waits for a later stage
    pages.push(...lessonPages);
    markLessonSeen(lesson.id);
  }
  if (pages.length > 0) showTutorialPages(pages, true); // ui/tutorial.js
}
