// =====================================================================
//  THE CAGE: the Prawn King keeps an animal locked in a cage (tile "Z")
//  in the corner of his arena: the SEAL on stage 5, the PUFFIN on stage
//  10 (each animal's cageStage, player/animals.js). Beat him and he drops
//  the CAGE KEY (tile "J"). Pick it up, walk to the cage, and the animal
//  is free: you can play as it from then on (core/save.js remembers).
//  Already freed? Then there's no cage.
// =====================================================================

const CAGE_SPOT = { col: 3, row: 2 }; // the top-left corner of the arena

let cagedAnimal = null; // the animal in this stage's cage (its id), or null

// Which animal is waiting in a cage on this stage? (null = none)
function cagedAnimalFor(stageNumber) {
  if (!isBossStage(stageNumber)) return null; // world/map.js
  const id = ANIMAL_ORDER.find(a => ANIMALS[a].cageStage === stageNumber);
  return id && !isUnlocked(id) ? id : null;   // player/animals.js
}

// Called at the start of every stage (world/stage.js).
function setUpCage() {
  cagedAnimal = cagedAnimalFor(stage);
  player.hasCageKey = false;
  if (cagedAnimal) map[CAGE_SPOT.row][CAGE_SPOT.col] = "Z";
}

// The Prawn King was beaten: he drops the cage key next to his chest.
// (Called from boss/boss.js.) Returns true if he did.
function dropCageKey() {
  if (!cagedAnimal) return false;
  const spot = findFloorSpots(boss)[1] || findFloorSpots(player)[0];
  if (!spot) return false;
  map[spot.row][spot.col] = "J";
  return true;
}

// Walked onto the cage key (called from core/update.js).
function pickUpCageKey(col, row) {
  map[row][col] = ".";
  player.hasCageKey = true;
  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#cfd8dc", particles: 16, beep: "key" });
  message = "You got the CAGE KEY! Go free the " + ANIMALS[cagedAnimal].name + " (top left)!";
}

// Standing next to the cage (called from core/update.js every frame).
function checkCage(col, row) {
  for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (!map[row + dr] || map[row + dr][col + dc] !== "Z") continue;
    if (player.hasCageKey) freeCagedAnimal(col + dc, row + dr);
    else notice("cage", "The " + ANIMALS[cagedAnimal].name + " is locked in the Prawn King's cage! Beat him to get the key."); // core/config.js
  }
}

function freeCagedAnimal(col, row) {
  const name = ANIMALS[cagedAnimal].name;
  freeAnimal(cagedAnimal); // core/save.js: yours to play as, from now on
  map[row][col] = ".";
  player.hasCageKey = false;
  cagedAnimal = null;
  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 40, speed: 5, text: "FREE!", textColor: "#ffd700",
                        textRise: 30, shake: [6, 14], beep: "upgrade" });
  burst(c.x, c.y, "#ff6fb5", 16, 3); // little pink hearts... well, sparkles
  message = "You freed the " + name.toUpperCase() + "! Pick it on the title screen to play as it.";
}
