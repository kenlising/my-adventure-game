// =====================================================================
//  LESSONS: the first time something new happens, the game pauses and
//  shows a short page about it (using the guide's pages: ui/tutorial.js).
//  Each lesson only ever shows once (core/save.js remembers).
//  If two happen at once, one lesson shows both, one page after another.
//
//  To add a lesson: add a page below, then a line to LESSONS saying when
//  it shows. (Lesson ids: lowercase letters only.)
// =====================================================================

// Shorter ways to write a page item.
const lessonItem = (icon, name, text) => ({ icon, name, text });
const weaponKey = () => controlName("weapon"); // ui/tutorial.js: SPACE or USE
const skillKey = () => controlName("skill");   // SHIFT or the skill button


// ---------------------------------------------------------------------
// ITEMS
// ---------------------------------------------------------------------

const ICE_PAGE = { title: "You got ICE CUBES!", items: [
  lessonItem(() => drawIcePickup(0, 2), "Throw them",
    () => "Press " + weaponKey() + " to throw one the way you're facing. How many you have: top left."),
  lessonItem(() => drawShrimpIcon("normal", "frozen"), "Freeze shrimp",
    "A frozen shrimp can't move or hurt you, for a few seconds. (Ice bounces off hermit crabs' shells!)"),
  lessonItem(() => drawShrimpIcon("normal", "frozen"), "Combo: Shatter  +60",
    "Belly dive into a frozen shrimp (or land the seal's shockwave next to it) to smash it!"),
  lessonItem(() => drawSteamIcon(), "Combo: Steamed  +80",
    () => "Got a chili too? Breathe fire on a frozen shrimp: cooked instantly! (" + controlName("swap") + " switches weapons.)"),
] };

const CHILI_PAGE = { title: "You ate a CHILI!", items: [
  lessonItem(() => drawChiliPickup(0, 0), "Breathe fire",
    () => "Hold " + weaponKey() + " to breathe fire, for a few seconds (the timer is top left)."),
  lessonItem(() => drawChiliShrimp(), "Cook shrimp",
    "Fire cooks shrimp into CHILI SHRIMP. Walk into one to eat it: +2 health!"),
  lessonItem(() => drawNest(-16, -16, -1, -1), "Burn nests",
    "Fire is the fastest way to destroy a shrimp nest."),
  lessonItem(() => drawSteamIcon(), "Combo: Steamed  +80",
    () => "Freeze a shrimp with ice, then breathe fire on it. (" + controlName("swap") + " switches weapons.)"),
] };

const BUTTER_PAGE = { title: "You're BUTTERY!", items: [
  lessonItem(() => drawButterPickup(0, 0), "Shrimp run away",
    "While you're buttery, shrimp are scared of you and run off to hide."),
  lessonItem(() => drawShrimpIcon("normal", "buttered"), "Butter a shrimp",
    "Touch one to BUTTER it: it fights the other shrimp for you, using its special skill."),
  lessonItem(() => drawButterPickup(0, 0), "It wears off",
    "The timer is top left, and you blink when it's nearly gone. More butter turns up later."),
] };


// ---------------------------------------------------------------------
// DANGERS AND PLACES
// ---------------------------------------------------------------------

const URCHIN_PAGE = { title: "SEA URCHINS!", items: [
  lessonItem(() => drawUrchin(-16, -16), "Spiky!",
    "Bumping into one costs 1 health, and nobody can walk through them."),
  lessonItem(() => drawShrimpIcon("mantis"), "Trick a mantis",
    "Stand behind an urchin and let a mantis shrimp charge at you: it crashes into the spikes!"),
  lessonItem(() => drawAnimalIcon("puffin"), "Fly over",
    "The puffin can fly right over them."),
] };

const SLIPPERY_PAGE = { title: "Slippery ICE!", items: [
  lessonItem(() => drawGroundIcon("ice"), "You slide",
    "On ice you speed up, and keep sliding when you let go. Fast, but hard to stop!"),
  lessonItem(() => drawAnimalIcon(player.animal), "Tip",
    "Let go a little early, so you stop where you want."),
] };

const KELP_PAGE = { title: "KELP!", items: [
  lessonItem(() => drawGroundIcon("kelp"), "Hide in it",
    "Mantis and pistol shrimp can't see you in kelp. Hide there when one is about to attack!"),
] };

const LAVA_PAGE = { title: "LAVA!", items: [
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


// ---------------------------------------------------------------------
// SPECIAL ROOMS
// ---------------------------------------------------------------------

const NEST_PAGE = { title: "A SHRIMP NEST!", items: [
  lessonItem(() => drawNest(-16, -16, -1, -1), "It hatches shrimp",
    "Every few seconds, until you destroy it."),
  lessonItem(() => drawChiliPickup(0, 0), "Destroy it",
    "Fire burns it fastest. Ice cubes, a belly dive, or the seal's shockwave work too."),
  lessonItem(() => drawHeartIcon(), "Reward",
    "+150 points, and +1 health."),
] };

const CRACK_PAGE = { title: "A CRACKED WALL!", items: [
  lessonItem(() => drawCrack(-16, -16), "A secret room",
    "There's a hidden room behind it, with a gift inside."),
  lessonItem(() => drawSkillIcon(), "Break it",
    () => player.animal === "seal" ? "Land a BOUNCE next to it (" + skillKey() + ")."
        : player.animal === "puffin" ? "FLY into it (" + skillKey() + ")."
        : "BELLY DIVE into it (" + skillKey() + "). Just walking into it won't work."),
] };

const GIFT_PAGE = { title: "A SECRET GIFT!", items: [
  lessonItem(() => drawGift(-16, -16), "Open it",
    "Walk onto the gift box: full health, ice cubes, points... or even +1 max health!"),
] };

const TRAP_PAGE = { title: "TRAP ROOM!", items: [
  lessonItem(() => drawBars(-16, -16), "You're locked in",
    "You can't get out until every shrimp in here is beaten."),
  lessonItem(() => drawShrimpIcon("normal", "buttered"), "Beat them",
    "Kill them, cook them, or butter them. Combos help!"),
  lessonItem(() => drawHeartIcon(), "Reward",
    "+250 points and +1 health once you escape."),
] };

const DARK_PAGE = { title: "A DARK ROOM!", items: [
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
    () => "Press " + skillKey() + " to hop. You're safe in the air, and landing makes a SHOCKWAVE: it knocks shrimp back, hurts them, and shatters frozen ones."),
] };

const PUFFIN_PAGE = { title: "You're the PUFFIN!", items: [
  lessonItem(() => drawAnimalIcon("puffin"), "Fast but fragile",
    "Quick on its feet, but only 4 health."),
  lessonItem(() => drawSkillIcon(), "Flutter",
    () => "Press " + skillKey() + " to fly for a moment: steer over shrimp, sea urchins and lava. Nothing can hurt you up there."),
] };

const SAVING_PAGE = { title: "Your game is SAVED", items: [
  lessonItem(() => drawSaveIcon(), "Checkpoints",
    () => "Every new stage saves your game. Pause (" + controlName("pause") + "), Save & quit, and CONTINUE later from the title screen."),
  lessonItem(() => drawGameOverIcon(), "Game over",
    "Ends the run (and its save), but your high score and freed animals are kept."),
] };

const HARDER_PAGE = { title: "It's getting HARDER!", items: [
  lessonItem(() => drawDifficultyIcon(), "Medium (from stage 5)",
    "More shrimp, and faster. Mantis and pistol shrimp give you less warning."),
  lessonItem(() => drawBars(-16, -16), "Trap rooms (from stage 6)",
    "Watch out for rooms that lock you in!"),
  lessonItem(() => drawDifficultyIcon(), "Hard (from stage 10)",
    "The toughest it gets. Good luck!"),
] };


// ---------------------------------------------------------------------
// WHEN EACH LESSON SHOWS (in this order, if several happen at once)
// ---------------------------------------------------------------------

// A page of the guide, by its title.
function guidePage(title) {
  return TUTORIAL_PAGES.find(page => page.title === title); // ui/tutorial.js
}

// Is there this kind of tile on screen (somewhere you've explored)?
const tileInView = tile => anyVisibleTile((col, row) => map[row][col] === tile && isExplored(col, row) && !isHidden(col, row));

const LESSONS = [
  { id: "start",    when: () => true,                                pages: () => [guidePage("Your goal"), guidePage("Moving and staying alive")] },
  { id: "saving",   when: () => stage >= 2,                          pages: () => [SAVING_PAGE] },
  { id: "harder",   when: () => stage >= MEDIUM_STAGE,               pages: () => [HARDER_PAGE] },  // core/difficulty.js
  { id: "boss",     when: () => bossAlive(),                         pages: () => [BOSS_PAGE] },    // boss/boss.js
  { id: "seal",     when: () => player.animal === "seal",            pages: () => [SEAL_PAGE] },
  { id: "puffin",   when: () => player.animal === "puffin",          pages: () => [PUFFIN_PAGE] },
  { id: "shrimp",   when: () => shrimpVisible({ state: "normal" }),  pages: () => [guidePage("Shrimp")] }, // ui/hints.js
  { id: "ice",      when: () => player.iceCubes > 0,                 pages: () => [ICE_PAGE] },
  { id: "chili",    when: () => player.spicyTime > 0,                pages: () => [CHILI_PAGE] },
  { id: "butter",   when: () => player.butterTime > 0,               pages: () => [BUTTER_PAGE] },
  { id: "urchin",   when: () => urchinOnScreen(),                    pages: () => [URCHIN_PAGE] },  // world/urchins.js
  { id: "slippery", when: () => groundOnScreen("ice"),               pages: () => [SLIPPERY_PAGE] }, // world/ground.js
  { id: "kelp",     when: () => groundOnScreen("kelp"),              pages: () => [KELP_PAGE] },
  { id: "lava",     when: () => groundOnScreen("lava"),              pages: () => [LAVA_PAGE] },
  { id: "nest",     when: () => tileInView("N"),                     pages: () => [NEST_PAGE] },    // world/rooms.js
  { id: "crack",    when: () => tileInView("C"),                     pages: () => [CRACK_PAGE] },
  { id: "gift",     when: () => tileInView("G"),                     pages: () => [GIFT_PAGE] },
  { id: "trap",     when: () => trapRooms.some(t => t.state === "closed"), pages: () => [TRAP_PAGE] },
  { id: "dark",     when: () => darkRooms.some(r => insideRoom(r, tileOf(player).col, tileOf(player).row)), pages: () => [DARK_PAGE] },
];

// Something happening for the first time? Pause and show its lesson.
// (Called every frame while playing, from core/update.js.)
function checkLessons() {
  if (gameState !== "playing") return;
  const due = LESSONS.filter(lesson => !seenLessons.includes(lesson.id) && lesson.when()); // core/save.js
  if (due.length === 0) return;
  for (const lesson of due) markLessonSeen(lesson.id);
  showTutorialPages(due.flatMap(lesson => lesson.pages()), true); // ui/tutorial.js
}
