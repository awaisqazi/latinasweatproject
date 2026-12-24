// ============================================================
//  GAME: the loop that ties it all together.
//  Read the buttons, move everything, draw everything. Repeat!
// ============================================================

const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");
// The picture is always 540 steps tall. A tall window (like a phone held upright) shows more sky above it and more soil below.
const view = { x: 0, y: 0, w: 960, h: 540, zoom: 1, sky: 0, soil: 0 };
const STEP = 1 / 120;
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

let scene = "title";     // title, string, quick, turn, maker, changing, naming, stickers, home, bag, card, play, pause, won, over
// ... and grownups, the page for grown-ups
let levelNumber = 0;
let world = null;
let hero = null;
let clock = 0;           // seconds since the page opened
let leftover = 0;

// Story levels first, in order. Then Toy Town.
LEVELS.sort((a, b) => (a.order || 99) - (b.order || 99));
for (const level of LEVELS) level.id = level.id || level.theme;

// A level of a chapter (extra: true) brings its own people. No crowd? Then nobody stands there, only Xochi flies along.
const NOBODY = { style: "street", poses: ["stand"], group: 0, hush: 0, spark: 0.4 };
const CLASSMATES_THERE = { style: "yoga", poses: ["breathe", "reach", "tree"], group: 3 };
for (const level of LEVELS) if (level.extra) CROWDS[level.id] = { ...NOBODY, ...(level.lessons ? CLASSMATES_THERE : {}), ...level.crowd };

// Things that sit on the hero while you play: a hat, a bag. A chapter adds a painter, and a new level starts without them.
const onHero = [];

// ---------- starting a level ----------

// how.pages === false: no pages first, the Story shows its own.
function startLevel(number, how = {}) {
  Rooms.close();
  bankCoins(world);                                     // coins from the level before are safe
  levelNumber = number;
  const level = LEVELS[number];
  world = new Track();
  onHero.length = 0;
  level.build(world);
  if (!world.bell) world.goal(200);
  world.finish();
  document.body.classList.toggle("warmup", Boolean(level.lessons));
  Object.assign(world, {
    id: level.id, how, extra: Boolean(level.extra), keepsCoins: Boolean(level.keepsCoins), warmup: Boolean(level.warmup), lessons: Boolean(level.lessons),
    boards: level.boards, calm: Boolean((CHAPTERS[level.lamp] || {}).calm), theme: level.theme, name: level.name, music: level.music || level.theme,
    hearts: startHearts(), coinCount: 0, marbleCount: 0, falls: [],
    looseCoins: [], sparkles: [], words: [],
    time: 0, shake: 0, freeze: 0, won: false, wonFor: 0, checkpoint: null,
    tally: { bops: 0, bopsInARow: 0, crates: 0, powers: 0, hits: 0 }
  });
  for (const p of world.platforms) p.dx = p.dy = 0;
  addFriends(world, level, heroNow().id);
  addMoments(world, level);                             // first the big things, then the small ones, then the people
  addHomeThings(world, level);
  addLife(world, level);
  addCrowd(world, level);
  addStoryThings(world, level);
  hero = newHero(120, groundAt(world, 120), heroNow().stats);
  meetBuddy(world, hero);
  resetCoach();
  snapCamera();
  updateThings(world, hero, 0);                         // everything takes its place before the first picture
  Sound.music(world.music);
  Sound.place(level.place || (level.order ? level.id : null));
  shareLight();
  const page = BOOK[level.id];
  if (how.pages === false) return setScene("play");
  if (level.warmup) return showPages(newThumbs() ? [{ ...page.pages[0], words: NEW_THUMBS }] : page.pages, startWarmup);
  const pages = page && page.pages.filter(one => !one.story);      // a page with story: true only makes sense in the Story
  if (page) return showPages(loadBest()[level.id] ? pages.slice(-1) : pages, () => setScene("play"));
  say(world, 330, 230, level.name);
  setScene("play");
}

// ---------- rooms ----------
// A room is a place where you stand still (rooms.js). It gets a world with nothing in it.

function startRoom(id, after, how = {}) {
  if (!ROOMS[id]) { console.warn("There is no room called", id); return after(); }
  bankCoins(world);
  world = Object.assign(new Track(), {
    id, room: true, warmup: false, lessons: false, name: ROOMS[id].name, coinCount: 0, marbleCount: 0, hearts: 1, time: 0, shake: 0, freeze: 0, won: false,
    again: () => { const waiting = waitingLevel; startRoom(id, after, how); waitingLevel = waiting; }
  });
  waitingLevel = null;
  document.body.classList.remove("warmup");
  setScene("play");
  Rooms.open(id, after, how);
  nameThePause();
}

// A room in the middle of a running level, for example the fence with the lights. It opens at the start of the next tiny step.
// The level waits, with you in it and its clock standing still. After the room you stand where you stood.
let waitingLevel = null;                                 // { world, hero, spot }

function visitRoom(id, how = {}) {
  if (!world.room && !world.won) world.visit = { id, how };
}

function openVisit() {
  const { id, how } = world.visit, spot = { x: view.x, y: view.y };
  world.visit = null;
  letGoOfEverything();
  const waiting = { world, hero, spot };
  Story.visiting(id);
  startRoom(id, backToLevel, how);
  waitingLevel = waiting;
}

function backToLevel() {
  if (!waitingLevel) return;
  const { spot } = waitingLevel;
  ({ world, hero } = waitingLevel);
  waitingLevel = null;
  Object.assign(view, spot, { zoom: 1 });
  Object.assign(world, { breath: null, calmFor: 0 });
  Story.visiting(null);
  Sound.music(world.music);
  Sound.place(LEVELS[levelNumber].place || (LEVELS[levelNumber].order ? world.id : null));
  shareLight();
  setScene("play");
}

function inRoom() { return scene === "play" && Boolean(world && world.room); }

// A finger or the mouse, told in steps of the picture.
function roomTouch(kind, event) {
  const box = canvas.getBoundingClientRect();
  if (kind === "down") useTouch(event.pointerType !== "mouse");
  Rooms.touch(kind, (event.clientX - box.left) / view.scale, (event.clientY - box.top) / view.scale - view.sky, event.pointerId);
}

// ---------- the pages of the storybook ----------

const cardBrush = document.getElementById("cardPicture").getContext("2d");
const book = { pages: [], now: 0, since: 0, after: null, place: null };

// after() runs when you turned the last page, or skipped them.
// place says where the pages happen: a level, or a chapter of the Story. Both have a year, a name and a theme.
//   place.opening says this is where the chapter begins, also when a room came first.   place.skip === false hides the Skip button.   place.later = { words, go } makes a second way out of it.
// A page can have, besides everything in book.js:
//   button   the word on the button      es     the same words in Spanish
//   quote    real words somebody said    note   a small question you can tap
//   truth    one true thing: { big, after, small, es: { big, after, small } }. quiet: true is calm paper: no red, no year, and a picture only when it has a draw
//   link     "grownups" puts a plain link to the page for grown-ups under the words
//   draw     its own picture: draw(brush, wide, tall, t)
function showPages(pages, after, place = LEVELS[levelNumber]) {
  Object.assign(book, { pages, now: 0, after, place });
  document.body.classList.remove("warmup");
  const skip = document.getElementById("cardSkip");
  document.getElementById("cardName").textContent = place.name;
  skip.parentElement.classList.toggle("same", Boolean(place.later));      // two ways, and none of them is the big one
  skip.textContent = place.later ? place.later.words : place.warmup && !newThumbs() ? "I know the moves" : place.warmup ? "Not now" : "Skip";
  showPage();
  setScene("card");
}

function showPage() {
  const page = book.pages[book.now], last = book.now === book.pages.length - 1, words = (id, text) => { document.getElementById(id).textContent = text || ""; };
  book.since = clock;
  justNow = performance.now();
  words("cardYear", page.year ?? book.place.year);
  words("cardText", (Story.spanish && page.es) || page.words);
  words("cardGo", page.button || (last ? "Let's go" : "Next"));
  document.getElementById("cardSkip").hidden = !canSkip(last);
  document.getElementById("card").classList.toggle("quietName", book.now > 0 || Boolean(Story.now().step) && !book.place.opening);      // the name of the chapter is only big on its very first page
  const truth = page.truth && { ...page.truth, ...(Story.spanish && page.truth.es) };
  showPaper(page.quote || truth && { words: truth.big, under: truth.after, small: truth.small }, truth);
  showNote(page.note);
  if (hasGrownUps) document.getElementById("cardLink").hidden = (page.link || truth && truth.link) !== "grownups";
  document.getElementById("card").scrollTop = document.querySelector("#card article").scrollTop = 0;
}

// The picture is exactly as big as its place on the paper. On a very big screen it gets a bit softer, so it stays fast.
const MOST_DOTS = 900000;
function fitPagePicture() {
  const { canvas } = cardBrush, { clientWidth: wide, clientHeight: tall } = canvas;
  if (!wide || !tall) return;                              // a quiet card with only words has no picture
  const sharp = Math.min(sharpest, devicePixelRatio || 1, Math.sqrt(MOST_DOTS / (wide * tall))), size = { width: Math.round(wide * sharp), height: Math.round(tall * sharp) };
  if (canvas.width !== size.width || canvas.height !== size.height) Object.assign(canvas, size);
}

// On the last page there is nothing left to skip.
function canSkip(last) {
  const { later, warmup, skip } = book.place;
  return last ? Boolean(warmup || later && book.pages.length < 2) : Boolean(later) || skip !== false;
}

// Real words of a real person, and who said them. Or one true thing: then the first line is big and red.
function showPaper(paper, truth) {
  const box = document.getElementById("cardQuote"), quiet = Boolean(truth && truth.quiet);
  box.hidden = !paper;
  box.classList.toggle("truth", Boolean(truth) && !quiet);
  box.classList.toggle("long", Boolean(truth) && !quiet && paper.words.length > 20);
  box.classList.toggle("wide", Boolean(truth) && !quiet && paper.words.length > 8 && paper.words.length <= 20);
  document.getElementById("card").classList.toggle("quiet", quiet);
  document.getElementById("card").classList.toggle("bare", quiet && !truth.draw);      // only words, in the middle
  document.getElementById("cardText").hidden = Boolean(paper);
  if (paper) ["words", "under", "small"].forEach((name, i) => { box.children[i].textContent = paper[name] || ""; });
}

// The page for grown-ups (grownups.js). Is it not in this copy? Then no button leads to it.
const hasGrownUps = typeof GrownUps !== "undefined";

// A small question. Tap it, and it tells you. Tap again, and it folds up. It only shows after a grown-up checked it (checked: true in her-story.js).
function showNote(note) {
  const button = document.getElementById("cardNote"), box = document.getElementById("cardTell");
  const { ask, tell } = Story.spanish && note && note.es || note || {};
  const unfold = yes => { box.hidden = !yes; document.getElementById("card").classList.toggle("telling", yes); };
  button.hidden = !note || note.checked !== true;
  unfold(false);
  if (button.hidden) return;
  button.textContent = ask;
  button.onclick = () => {
    Sound.play("paper");
    unfold(box.hidden);
    box.replaceChildren(...tell.map(text => { const line = document.createElement("p"); line.textContent = text; return line; }));
    if (!box.hidden) box.scrollIntoView({ block: "nearest" });               // on a very small phone the last line would be below the edge
  };
}

// The words slid up under the date? Then you see a line whole, or not at all.
function hideHalfLine() {
  const page = document.querySelector("#card article"), date = document.getElementById("cardYear"), edge = date.getBoundingClientRect().bottom, all = document.createRange();
  all.setStartAfter(date);
  all.setEndAfter(page.lastElementChild);
  const half = page.scrollTop > 1 && [...all.getClientRects()].find(line => line.height > 0 && line.height < 40 && line.top < edge - 1 && line.bottom > edge + 1);
  page.style.setProperty("--half", half ? Math.ceil(half.bottom - edge) + "px" : "0px");
}
document.querySelector("#card article").addEventListener("scroll", hideHalfLine);

// Two fast taps are one tap: a new page does not listen for a moment.
let justNow = 0;                                         // when this page came
function tooFast() { return performance.now() - justNow < (firstLook ? A_LOOK : A_MOMENT); }
function isFirstLook() { return firstLook && tooFast(); }      // for the page of Quick play: it listens at once, but not under a thumb that still taps in the room before

// You rang the bell and your thumbs still run and jump? Then they would turn the next page before you saw it.
// So the won page, and the first page of the book after a level, a room or the won page, listen a bit later.
// My room does it, too: a thumb that still taps "Good night" would buy the first thing for sale. Coins go away only when you mean it.
// In the Story every true card and every first page does that, also for slow thumbs: a room can end while you are still tapping in it, and the title opens right where you stopped.
// In a quiet chapter every page does it. The words there are hard, and nobody has read them in less than a second.
const A_LOOK = 1200, JUST_TAPPED = 1500;                 // milliseconds
let busyThumbs = false, firstLook = false;               // is this such a page?
function thumbsAreBusy() { return scene === "won" || Object.values(keys).some(Boolean) || Thumbs.count() > 0 || performance.now() - firstTap.at < JUST_TAPPED || [keySpot, ...tapSpots].some(spot => spot.played && performance.now() - spot.last < FORGET_SPOT); }

// Small fingers tap twice, and not always fast. Did the first tap open this page? Then the next one on the same spot was meant for the page before.
// The pages of the book are left out here. In a lively chapter you can turn them as quickly as you like.
const DOUBLE_TAP = 700, SAME_SPOT = 40;                  // milliseconds, and pixels on the glass
const firstTap = { x: 0, y: 0, at: -DOUBLE_TAP, again: false };

// A page for busy thumbs is stricter: a thumb that goes on and on in its spot has to rest first, but never longer than STILL_TAPPING.
// Only in My room it never counts before it rested, because there coins go away. After that rest it is a thumb like any other.
// Did it play the level in that spot, for example on the big arrow? Now a button may lie there, on a page that nobody has seen yet.
// So that spot does not listen at all for LONG_LOOK, and then it needs a longer rest (A_REST). Every other spot listens as always.
const LONG_LOOK = 2500, FORGET_SPOT = 3000;              // milliseconds
const newSpot = (at, x = 0, y = 0) => ({ x, y, since: at, last: -Infinity, played: false, going: false });      // since: its first tap. last: when it was touched last. played: that was in a level. going: it never rested since you played
let tapSpots = [];                                       // where fingers tapped just now
function inLevel() { return scene === "play" && !inRoom(); }

// Did the tap of now come from a thumb that never rested since you played? Then nobody looked yet, and the page it opens waits for A_LOOK, too.
let stillGoing = false;
function touchSpot(spot, at, news) {
  stillGoing = scene === "play" || spot.going && at - spot.last < A_REST;
  Object.assign(spot, { played: spot.played || inLevel(), going: stillGoing, ...news });
}

function thumbGoesOn(spot, at) {
  const early = at - justNow, rested = at - spot.last;
  const longest = scene === "home" ? Infinity : STILL_TAPPING;
  if (!busyThumbs || spot.since > justNow || early > longest) return false;
  const rest = spot.played || scene === "home" ? A_REST : DOUBLE_TAP;      // a slow finger that still taps "Good night" must not buy anything in My room
  const goesOn = rested < rest || spot.played && early < LONG_LOOK;
  if (!goesOn && scene === "home") spot.since = at;      // it rested
  return goesOn;
}

addEventListener("pointerdown", event => {
  const { clientX: x, clientY: y, timeStamp: at } = event, near = one => Math.hypot(x - one.x, y - one.y) < SAME_SPOT;
  tapSpots = tapSpots.filter(one => at - one.last < FORGET_SPOT);
  const spot = tapSpots.find(near) || newSpot(at, x, y);
  firstTap.again = busyThumbs ? thumbGoesOn(spot, at) : near(firstTap) && at - firstTap.at < DOUBLE_TAP && justNow > firstTap.at && scene !== "card";
  touchSpot(spot, at, { x, y, last: Infinity, finger: event.pointerId });      // as long as the finger is down, it did not rest at all
  if (!tapSpots.includes(spot)) tapSpots.push(spot);
  if (!firstTap.again) Object.assign(firstTap, { x, y, at });
}, true);

for (const end of ["pointerup", "pointercancel"]) addEventListener(end, event => {
  const spot = tapSpots.find(one => one.finger === event.pointerId);
  if (spot) Object.assign(spot, { x: event.clientX, y: event.clientY, last: event.timeStamp, finger: null });      // it may have moved
}, true);

addEventListener("click", event => {
  if (!firstTap.again) return;
  firstTap.again = false;
  event.preventDefault();
  event.stopPropagation();
}, true);

// The same for keys and for a controller: you still tap Space for the last jump? Then the new page waits until your keys had a rest. All of them together are one spot.
let keySpot = newSpot(0);
function keyGoesOn(at) {
  if (at - keySpot.last > FORGET_SPOT) keySpot = newSpot(at);
  const early = thumbGoesOn(keySpot, at);
  touchSpot(keySpot, at, { last: at });
  return early;
}
// In My room the arrows only look around, and that costs nothing. So they never wait. The button that presses something does.
const WAYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "up", "down", "left", "right"];      // the keys, and the controller
const onlyLooks = name => scene === "home" && WAYS.includes(name);
const waiting = new Set();                               // the keys that did not count. Letting go of them must not press a button, too

addEventListener("keydown", event => {
  if (event.target === nameBox || onlyLooks(event.code) || !KEY_NAMES[event.code] && !isEnter(event)) return;
  if (keyGoesOn(event.timeStamp)) waiting.add(event.code); else return waiting.delete(event.code);
  event.preventDefault();
  event.stopPropagation();
}, true);

addEventListener("keyup", event => { if (waiting.delete(event.code)) event.preventDefault(); }, true);

function nextPage() {
  if (tooFast()) return;
  Sound.play("paper");
  if (book.now === book.pages.length - 1) return closeBook();
  book.now++;
  busyThumbs = false;                                      // you turned a page yourself, so you are looking
  firstLook = stillGoing || isCalmNow();                   // or your thumb only goes on and on. Then this page waits, too, and so does every page of a quiet chapter
  showPage();
}

function skipPages() {
  if (tooFast()) return;
  Sound.play("select");
  if (book.place.later) book.place.later.go();
  else if (book.place.warmup) skipWarmup();
  else closeBook();
}

function closeBook() {
  const after = book.after;
  book.after = null;
  if (after) after();
  if (quickTip && scene === "play") { quickTip = false; toast(document.body.classList.contains("touching") ? "Slide to run. Tap to jump!" : "Arrow keys to run. Space to jump!"); }
}

// The music and the sounds of the place grow with Xochi's light.
function shareLight() {
  if (CROWDS[world.id]) Sound.setLight(buddyLight(world));
}

function keepGoing() {
  const spot = world.checkpoint || { x: 120, y: groundAt(world, 120) };
  Powers.stop(world, hero);
  hero = newHero(spot.x, spot.y, heroNow().stats);
  hero.safeTime = 2;
  world.hearts = startHearts();
  snapCamera();
  Sound.music(world.music);
  shareLight();
  setScene("play");
}

// Some phones can shake in your hand. iPhones can't.
function buzz(howLong) {
  if (calmMotion || Sound.muted || !navigator.vibrate) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  navigator.vibrate(howLong);
}

// ---------- one tiny step of time ----------

function step(dt) {
  if (world.visit) openVisit();
  if (world.room) { if (Rooms.now()) Rooms.step(dt); return; }
  if (world.freeze > 0) { world.freeze -= dt; return; }
  updateThings(world, hero, dt);
  updateHero(hero, world, keys, dt);
  updateCrowd(world, hero, dt);
  updateBuddy(world, hero, dt);
  updateCoach(world, hero, dt);
  runPlugs("step", world, hero, dt);
  matchMusicSpeed(Powers.boost(hero, "run") > 1.1 ? 1.12 : 1);   // fast hero, fast music
  keys.jumpHit = keys.spinHit = false;
  keys.flick = 0;
  moveCamera(dt);
  if (world.shake > (world.lastShake || 0) + 0.05) buzz(world.shake * 120);      // a new bump
  world.shake = world.lastShake = Math.max(0, world.shake - dt);

  if (hero.y > hero.safeY + 620) {
    coach.falls++;
    heroFell(hero, world);
    if (world.hearts > 0) snapCamera();
  }
  checkStickers("now", world, hero);
  if (world.hearts <= 0) return gameOver();
  if (world.won) {
    world.wonFor += dt;
    const party = (BOOK[world.id] || {}).ending ? 6 : 2.6;            // the last room is worth a longer look
    const talking = world.extra && !xochiIsDone() && world.wonFor < 9;     // in a chapter, Xochi may finish what she says
    if (world.wonFor > party && !talking) levelDone();
  }
}

let musicSpeed = 1;
function matchMusicSpeed(amount) {
  if (amount === musicSpeed) return;
  musicSpeed = amount;
  Sound.setSpeed(amount);
}

function gameOver() {
  bankCoins(world);
  if (Quick.heartsOut()) return;                           // you take turns: the other one is next, and nothing sounds sad
  Sound.music(null);
  Sound.play("gameover");
  document.getElementById("overQuit").textContent = Story.isOn() ? "Stop for now" : "Quick play";
  setScene("over");
}

function levelDone() {
  Sound.play("win");
  if (everybodyJoined(world) && !world.extra) world.coinCount += FULL_ROOM_COINS;
  if (!world.practice) runPlugs("bell", world, LEVELS[levelNumber]);         // before we save: coins from a plug count, too
  const best = saveBest(world), level = LEVELS[levelNumber], ending = (BOOK[level.id] || {}).ending;
  bankCoins(world);
  if (world.how && world.how.after) return world.how.after();      // a little level that somebody opened to try something
  if (!world.practice) lastRun = runOf(world);
  checkStickers("won", world, hero);
  if (level.lessons && !world.practice) movesLearned();
  if (Story.isOn()) return nextStep();                      // the Story knows what comes next
  if (Quick.levelOver()) return;                            // practice, turns or the warm-up
  if (level.extra) return goToMap();                         // somebody only tried it out
  if (level.warmup) return storyDone() === 9 ? goToMap() : startLevel(nextNewLevel());      // warm? Then on with the story
  fillWonPage(level, best);
  if (ending) showPages(ending, () => setScene("won"));
  else setScene("won");
}

const FULL_ROOM_COINS = 25;                                // a thank-you for waking up everybody
function everybodyJoined(world) { return world.folks > 0 && world.awake === world.folks; }

// What the won page wants to know about a run. The Story keeps it, because a room may come between the bell and that page.
let lastRun = null;
function runOf({ id, name, coinCount, marbleCount, marbles, time, folks, awake }) { return { id, name, coinCount, marbleCount, marbles, time, folks, awake }; }

// The won page as a step of the Story. You closed the game right before it? Then it shows your best time, without coins.
function showWonPage(id) {
  const number = LEVELS.findIndex(level => level.id === id), level = LEVELS[number], best = loadBest()[id] || { time: 0, coins: 0, mats: [] };
  levelNumber = number;
  if (lastRun && lastRun.id === id) fillWonPage(level, best, lastRun);
  else {
    fillWonPage(level, best, { name: level.name, coinCount: 0, marbleCount: best.mats.filter(Boolean).length, marbles: [0, 1, 2], time: best.time, folks: 0, awake: 0 });
    document.getElementById("wonCoins").textContent = "";
    if (!best.time) for (const one of ["wonMarbles", "wonTime", "wonBest"]) document.getElementById(one).textContent = "";      // you never rang the bell here? Then there is no time to show
  }
  setScene("won");
}

// The next level that counts. After the last one comes -1.
function nextLevelNumber(number) { return LEVELS.findIndex((level, i) => i > number && !level.extra && !level.warmup); }

function fillWonPage(level, best, ran = world) {
  const words = (id, text) => { document.getElementById(id).textContent = text; };
  const stops = Story.stopsHere();                                        // after a heavy chapter nothing hurries you on. The lamps show the way then
  const theEnd = level.order === 9 && !Story.isOn();                      // after the ninth level, go and see your room. In the Story there is more to come
  const yellow = stops ? "wonMap" : theEnd ? "wonHome" : "nextLevel";
  for (const id of ["nextLevel", "wonHome", "wonMap"]) document.getElementById(id).classList.toggle("main", id === yellow);
  const lamps = document.getElementById("wonMap");
  if (stops) lamps.parentElement.prepend(lamps); else lamps.parentElement.append(lamps);      // the yellow one comes first
  words("wonTitle", !Story.isOn() && level.ending || ran.name + " complete!");
  words("wonCoins", ran.coinCount + (ran.coinCount === 1 ? " coin" : " coins"));
  words("wonMarbles", ran.marbleCount + " of " + ran.marbles.length + (level.order ? " yoga mats" : " marbles"));
  words("wonTime", niceTime(ran.time));
  words("wonBest", Quick.isOn() && ran.time > best.time ? "Good run! Your best is still " + niceTime(best.time) + "." : "Best time: " + niceTime(best.time));
  words("wonJoined", everybodyJoined(ran) ? "Everybody joined in! " + FULL_ROOM_COINS + " extra coins." : "You woke up " + ran.awake + " of " + ran.folks + " people.");
  document.getElementById("wonJoined").hidden = !ran.folks;
  showTruth(BOOK[level.id]);
  const last = !Story.isOn() && nextLevelNumber(LEVELS.indexOf(level)) < 0;
  words("nextLevel", Quick.isTurns() ? "Next turn" : last ? "Quick play" : Story.isOn() ? "Next" : "Next level");
  words("wonMap", Story.isOn() ? "All lamps" : "Quick play");
  lamps.hidden = last && !Quick.isTurns();
  document.getElementById("nextLevel").hidden = stops;
  document.getElementById("wonHome").hidden = Story.isOn() && !hadRoomBefore() && !storyRoom();      // no key to Morgan Street yet: it is a surprise
  nameWonHome();
}

function nameWonHome() {
  const one = roomNews(), news = shopNews(), button = document.getElementById("wonHome");
  button.textContent = one ? "My room: " + one.words : news ? "My room (" + news + " new)" : "My room";
  paintNews(button, one);
}

// One true thing about the story, after each story level.
function showTruth(page) {
  const box = document.getElementById("wonTrue");
  box.hidden = !page;
  if (!page) return;
  box.querySelector("b").textContent = page.big;
  box.querySelector("span").textContent = page.after;
  box.classList.toggle("quote", page.big.length > 20);
}

// ---------- camera ----------

function cameraGoal() {
  const lookAhead = (Math.max(-170, Math.min(170, hero.vx * 0.36)) + hero.dir * 30) * (calmMotion ? 0.4 : 1);
  return { x: hero.x + lookAhead - view.w * (view.w < 700 ? 0.4 : 0.45), y: hero.y - heroHeight() };
}

// How far down the picture the hero runs. On a phone held sideways a bit higher, above the thumb buttons.
function heroHeight() { return !world.lessons && view.w > 700 && document.body.classList.contains("touching") ? 330 : 350; }

function snapCamera() {
  const goal = cameraGoal();
  view.x = goal.x;
  view.y = goal.y;
  view.zoom = 1;
  keepCameraInside();
}

function moveCamera(dt) {
  const goal = cameraGoal();
  view.x += (goal.x - view.x) * Math.min(1, dt * 6);
  const high = hero.y - view.y;                         // a normal jump does not move the camera. A big one does
  const follow = hero.onGround ? 5 : high < heroHeight() - 150 || (hero.vy > 0 && high > heroHeight() + 15) ? 4 : 0;
  view.y += (goal.y - view.y) * Math.min(1, dt * follow);
  const close = calmMotion ? 1 : world.won ? 1.22 : world.breath ? 1.2 : hero.vx === 0 && hero.onGround ? 1.05 : 1;
  view.zoom += (close - view.zoom) * Math.min(1, dt * (close > view.zoom ? 1.3 : 4));
  keepCameraInside();
}

function keepCameraInside() {
  view.y = Math.min(hero.y - 110, Math.max(hero.y - 430, view.y));
  if (hero.y > hero.safeY + 150) view.y = Math.min(view.y, hero.safeY - 200);   // do not chase a fall
  view.x = Math.max(0, Math.min(world.length - view.w, view.x));
}

// ---------- drawing ----------

function draw() {
  if (PLUG_PAGES[scene] || ["maker", "quick", "turn", "grownups"].includes(scene)) return;      // these pages cover everything
  if (scene === "string") return Lamps.drawSky(ctx, clock);
  if (world && world.room && ["play", "pause", "still"].includes(scene)) { if (Rooms.now()) Rooms.draw(ctx); return; }      // between two rooms the last picture stays. "still" is for the test tools
  if ((scene === "card" || scene === "pause" && pausedFrom === "card") && (!world || world.id !== book.place.id)) return Art.background(ctx, { x: clock * 12, y: 0, w: view.w, h: view.h, sky: view.sky, soil: view.soil }, book.place.theme, clock);
  if (!world || world.room || ["title", "stickers", "home", "moves", "tinker"].includes(scene)) return drawTitle();

  ctx.save();
  leanIn();
  Art.background(ctx, view, world.theme, clock);
  drawHush(ctx, view, world, clock);
  ctx.save();
  if (world.shake > 0 && !calmMotion) {
    ctx.translate((Math.random() - 0.5) * world.shake * 34, (Math.random() - 0.5) * world.shake * 34);
  }
  ctx.translate(-view.x, -view.y);
  drawBreathLight(ctx, world, hero);
  drawWorld();
  drawBreath(ctx, world, hero);
  ctx.restore();
  FrontRow.draw(ctx, view, world.id);
  drawAir(ctx, view, world, hero, clock);
  ctx.translate(-view.x, -view.y);
  drawBuddyWords(ctx, view);
  ctx.restore();
  drawScore();
  if (scene === "play") drawBigThumbs(ctx);
  Thumbs.draw(ctx);
}

// The camera leans in when you stand still, breathe together or ring the bell, and leans back when you run.
function leanIn() {
  if (view.zoom < 1.005) return;
  const x = hero.x - view.x, y = hero.y - 60 - view.y;
  ctx.translate(x, y);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-x, -y);
}

// The Story button on the first screen says with a picture what it is, for kids who do not read yet.
// The small one next to it opens the string of lamps. It is there as soon as one of them shines, or you began the Story.
const storyButton = { face: null };                      // who looks out of the book

async function showStoryButton() {
  document.getElementById("storyWhere").textContent = Story.whereWords();
  document.getElementById("toLamps").hidden = Story.isFresh() && !LAMPS.some(id => CHAPTERS[id] && Story.isLit(id));
  storyButton.face = await Story.findFace();
}

// Something new waits in My room? Then its button on the first screen shines like the rail in there, and a small picture says what it is.
// So you find the way without reading. It stays until you went in.
const NEWS_PAPER = [84, 96];                             // the paper of that picture. On the screen it is a third as big

function showHomeButton() {
  const button = document.getElementById("toHome"), one = roomNews();
  button.textContent = "My room";
  button.classList.toggle("new", Boolean(one));
  button.setAttribute("aria-label", one ? "My room: " + one.words : "My room");
  paintNews(button, one);
}

// The small picture of what is new, in front of the words on a button.
function paintNews(button, one) {
  if (!one || !one.picture) return;
  const picture = document.createElement("canvas");
  [picture.width, picture.height] = NEWS_PAPER;
  one.picture(picture.getContext("2d"), ...NEWS_PAPER);
  button.prepend(picture);
}

function drawStoryButton(t) {
  const book = document.getElementById("storyPicture").getContext("2d");
  book.clearRect(0, 0, 320, 200);
  drawOpenBook(book, storyButton.face, t);
  Quick.drawButton(t);
  if (!document.getElementById("toLamps").hidden) Lamps.paintButton(document.getElementById("lampPicture").getContext("2d"), t);
}

// An open book, and somebody looks out of it.
function drawOpenBook(brush, one, t) {
  brush.save();
  brush.lineJoin = brush.lineCap = "round";
  brush.strokeStyle = "#2b1b33";
  brush.lineWidth = 7;
  const page = (side, lift, color) => {
    brush.beginPath();
    brush.moveTo(160, 186);
    brush.quadraticCurveTo(160 + side * 62, 156 - lift, 160 + side * 138, 176 - lift);
    brush.lineTo(160 + side * 138, 82 - lift);
    brush.quadraticCurveTo(160 + side * 62, 60 - lift, 160, 92);
    brush.closePath();
    brush.fillStyle = color;
    brush.fill();
    brush.stroke();
  };
  for (const side of [-1, 1]) { page(side, -8, "#e4572e"); page(side, 0, "#fff4e1"); }
  if (one) {
    const size = 150 / (one.size || 64);
    brush.save();
    brush.beginPath();
    brush.rect(0, -20, 320, 178);                         // the rest of her is still inside the book
    brush.clip();
    brush.translate(160, 196 + Math.sin(t * 2) * 3);
    brush.scale(size * 1.12, size * 1.12);
    drawAnyHero(brush, typeof Closet !== "undefined" && one.clothes ? Closet.dress(one, true) : one, actor("stand", t), t);      // findFace picked the clothes. Asked again, because closet.js empties the pages it did not need for a while
    brush.restore();
  }
  brush.beginPath();                                       // the lower edge of the pages, in front of her
  brush.moveTo(22, 170);
  brush.quadraticCurveTo(98, 142, 160, 178);
  brush.quadraticCurveTo(222, 142, 298, 170);
  brush.lineTo(298, 177);
  brush.quadraticCurveTo(222, 158, 160, 187);
  brush.quadraticCurveTo(98, 158, 22, 177);
  brush.closePath();
  brush.fillStyle = "#fff4e1";
  brush.fill();
  brush.stroke();
  brush.restore();
}

// The title picture shows whichever hero you picked.
const SHOW_OFF = ["stand", "run", "jump", "spin", "dance", "happy"];
function drawTitle() {
  const { sky, soil } = view, all = sky + view.h + soil;
  if (chosenHero.kind === "top") {
    const spot = titleFloor(), tall = spot.upright ? sky + spot.floor + 30 : all;      // upright, it stands above the buttons
    ctx.save();
    ctx.translate(0, -sky);
    Art.portrait(ctx, view.w, tall, clock);
    ctx.fillStyle = Art.themes.dusk.groundDeep;
    if (tall < all) ctx.fillRect(0, tall - 1, view.w, all - tall + 1);
    return ctx.restore();
  }
  Art.background(ctx, { x: clock * 40, y: 0, w: view.w, h: view.h, sky, soil }, "dusk", clock);
  const shade = ctx.createLinearGradient(0, 0, view.w * 0.62, 0);     // darker behind the menu, then fading away
  shade.addColorStop(0, "rgba(43, 18, 48, 0.78)");
  shade.addColorStop(0.5, "rgba(43, 18, 48, 0.55)");
  shade.addColorStop(1, "rgba(43, 18, 48, 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, -sky, view.w * 0.62, all);
  const wall = titleFloor(), under = wall.floor - titleSpot("#title p", "bottom"), doorTall = Math.min((wall.upright ? 300 : 340) * wall.size, under * 0.9);
  const doorX = FOUNDERS.includes(chosenHero.id) && wall.upright ? view.w * 0.7 : view.w - doorTall * (wall.upright ? 0.47 : 0.42);
  if (CHAPTERS.nextpage) CHAPTERS.nextpage.drawDoor(ctx, doorX, wall.floor, doorTall, 1, clock);      // the door you drew in the last chapter stands beside your hero, under the words
  const action = SHOW_OFF[Math.floor(clock / 1.6) % SHOW_OFF.length];
  if (FOUNDERS.includes(chosenHero.id)) return drawTitleTrio(action);
  const spot = titleFloor(), room = (spot.floor - titleSpot("#title p", "bottom")) / spot.size;
  const tall = !chosenHero.me ? 380 : spot.upright ? 285 : Math.min(380, room * 0.86);   // big hair needs room under the words
  const size = Math.min(5.4, tall / (chosenHero.size || 64)) * spot.size;
  ctx.save();
  ctx.translate(spot.from ? (spot.from + view.w) / 2 : view.w * (spot.upright ? 0.5 : 0.74), spot.floor);
  ctx.scale(size, size);
  drawAnyHero(ctx, typeof Closet === "undefined" ? chosenHero : Closet.dress(chosenHero, true), actor(action, clock), clock);
  ctx.restore();
}

// All three founders. The one you picked stands in the middle.
function drawTitleTrio(action) {
  const others = FOUNDERS.filter(id => id !== chosenHero.id);
  const { upright, size, floor, from = 0 } = titleFloor(), wide = view.w - from;
  const spots = (upright ? [0.17, 0.52, 0.86, 0.345] : from ? [0.13, 0.51, 0.87, 0.3] : [0.57, 0.77, 0.92, 0.665]).map(part => from + wide * part);
  drawFounder(ctx, others[0], "stand", spots[0], floor - 10, 2.9 * size, clock + 0.5);
  drawFounder(ctx, others[1], "stand", spots[2], floor - 10, 2.9 * size, clock + 1.1);
  drawFounder(ctx, chosenHero.id, action, spots[1], floor, 3.8 * size, clock);
  // The mascot bounces along in front.
  const hop = Math.abs(Math.sin(clock * 3.2));
  drawFounder(ctx, "mascot", hop > 0.25 ? "jump" : "stand", spots[3], floor + 12 * size - hop * 26 * size, 1.75 * size, clock);
}

// Where the heroes stand on the title page, and how big they are.
// On a phone held upright, they fit between the words and the Story button.
// Held sideways they stand to the right of the buttons. Not enough room there? Then they are smaller, and from says where the room begins.
const TRIO_WIDE = 470;
function titleFloor() {
  if (view.w >= 700) {
    const size = Math.min(1, view.w / 960), from = buttonsEnd() + 8, tight = from > view.w * 0.57 - 56 * size;
    return { upright: false, size: tight ? Math.min(size, (view.w - from) / TRIO_WIDE) : size, floor: view.h * 0.9, from: tight ? from : 0 };
  }
  const top = titleSpot("#title p", "bottom"), floor = Math.min(view.h * 0.96 + view.soil, titleSpot("#storyRow", "top") - 16);
  return { upright: true, size: Math.max(0.35, Math.min(0.86, (floor - top) / 330)), floor };
}

// How far to the right the buttons of the title page go, in picture steps.
function buttonsEnd() {
  const rows = [...document.querySelectorAll("#title .row, #storyRow")].map(row => row.getBoundingClientRect().right);
  return (Math.max(...rows) - ctx.canvas.getBoundingClientRect().left) / view.scale;
}

// Where something on the title page is, measured in picture steps.
function titleSpot(name, side) {
  const picture = ctx.canvas.getBoundingClientRect();
  return (document.querySelector(name).getBoundingClientRect()[side] - picture.top) / view.scale - view.sky;
}

// On a small screen the whole picture is smaller, and the words in it, too. So there they are painted bigger.
// size: steps of the picture. Gives back at least so many steps that the letters are SMALLEST_LETTERS pixels tall.
const SMALLEST_LETTERS = 16;
function readable(size) { return Math.max(size, SMALLEST_LETTERS / view.scale); }

function drawSign(brush, sign, theme) {
  const out = sign.from ? Math.max(0, Math.min(1, (view.x - sign.from) / 220)) : 1;      // from: this sign only comes out when the picture is that far along
  if (!out) return;
  brush.save();
  brush.globalAlpha = out;
  Art.sign(brush, { ...sign, text: signWords(sign.text), letters: readable(15) }, theme);
  brush.restore();
}

function onScreen(x, extra = 120) {
  return x > view.x - extra && x < view.x + view.w + extra;
}

function drawWorld() {
  const w = world, theme = w.theme, t = w.time;

  for (const s of w.signs) if (onScreen(s.x, 200)) drawSign(ctx, s, theme);
  for (const l of w.lanterns) if (onScreen(l.x)) Art.lantern(ctx, l, t);
  if (onScreen(w.bell.x, 200)) Art.bell(ctx, w.bell, t);
  for (const p of w.platforms) if (onScreen(p.x + p.w / 2, 200)) Art.platform(ctx, p, theme, t);
  for (const b of w.boxes) if (b.kind === "wall" && !b.gone && onScreen(b.x)) Art.wall(ctx, b, theme);

  drawGadgets("back", t);
  drawFriendlyHush(ctx, view, w, clock);
  if (w.pal) for (const s of w.signs) if (onScreen(s.x, 200)) drawSign(ctx, s, theme);      // the friendly Hush floats behind the signs, so their words stay free
  const chunks = groundChunks();
  drawHoles(chunks);
  for (const chunk of chunks) Art.ground(ctx, chunk, view.y + view.h + view.soil + 60, theme);

  for (const b of w.boxes) if (b.kind === "crate" && !b.gone && onScreen(b.x)) Art.crate(ctx, b, theme);
  for (const s of w.springs) if (onScreen(s.x)) Art.spring(ctx, s, t);
  for (const c of w.cacti) if (onScreen(c.x)) Art.cactus(ctx, c, theme);
  for (const p of w.pinatas) if (!p.hit && onScreen(p.x)) Art.pinata(ctx, p, t);
  for (const c of w.coins) if (!c.got && onScreen(c.x)) Art.coin(ctx, c, t);
  for (const c of w.looseCoins) Art.coin(ctx, c, t);
  for (const m of w.marbles) if (!m.got && onScreen(m.x)) Art.marble(ctx, m, t);
  for (const p of w.powers) if (!p.got && onScreen(p.x)) Powers.drawItem(ctx, p, t);
  for (const e of w.enemies) if (!e.gone && onScreen(e.x, 260)) drawBaddie(e, t);
  drawGadgets("front", t);

  const blink = hero.safeTime > 0 && !hero.hurt && Math.floor(clock * 14) % 2 === 0;
  drawBuddy(ctx, w, t);
  Powers.drawBehind(ctx, w, hero, t);
  if (!blink) drawHero();
  drawCoach(ctx, t);
  Powers.drawFront(ctx, w, hero, t);
  drawSparkles();
}

function drawGadgets(layer, t) {
  for (const g of world.gadgets) {
    const plug = GADGETS[g.kind];
    if ((plug.layer || "front") === layer && onScreen(g.x, 900)) plug.draw(ctx, g, t, world.theme);
  }
}

// Baddies who are your friends right now hop and sway to the music.
function drawBaddie(e, t) {
  ctx.save();
  if (e.dancing) {
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(t * 7 + e.x) * 0.2);
    ctx.translate(-e.x, -e.y - Math.abs(Math.sin(t * 7 + e.x)) * 12);
  }
  if (BADDIES[e.kind]) BADDIES[e.kind].draw(ctx, e, t);
  else Art[e.kind](ctx, e, t);
  ctx.restore();
}

// Holes get darker toward the bottom, so nobody thinks they are floor.
function drawHoles(chunks) {
  let from = { x: view.x - 60, y: -Infinity };
  for (const chunk of chunks) {
    drawHole(from, chunk[0]);
    from = chunk[chunk.length - 1];
  }
  drawHole(from, { x: view.x + view.w + 60, y: -Infinity });
}

function drawHole(from, to) {
  const top = Math.max(from.y, to.y) - 6, bottom = view.y + view.h + view.soil + 60;
  if (to.x - from.x < 30 || bottom - top < 20 || top === -Infinity) return;
  const dark = ctx.createLinearGradient(0, top, 0, Math.min(bottom, top + 170));
  dark.addColorStop(0, "rgba(28, 14, 40, 0)");
  dark.addColorStop(0.35, "rgba(28, 14, 40, 0.5)");
  dark.addColorStop(1, view.soil ? "#1c0e28" : "rgba(28, 14, 40, 0.86)");
  ctx.fillStyle = dark;
  ctx.fillRect(from.x - 4, top, to.x - from.x + 8, bottom - top);
}

// The ground we can see, split up wherever there is a gap or a cliff.
function groundChunks() {
  const chunks = [];
  let points = [];
  const finishChunk = () => { if (points.length > 1) chunks.push(points); points = []; };
  const left = view.x - 60, right = view.x + view.w + 60;

  for (const p of world.pieces) {
    if (p.x1 < left || p.x0 > right) continue;
    if (p.kind === "gap") { finishChunk(); continue; }
    const from = Math.max(p.x0, Math.floor(left / 20) * 20);
    const to = Math.min(p.x1, right);
    for (let x = from; x < to; x += p.kind === "flat" ? 60 : 12) points.push({ x, y: groundAt(world, x) });
    points.push({ x: to, y: groundAt(world, to - 0.01) });
    if (p.kind === "ramp") finishChunk();
  }
  finishChunk();
  return chunks;
}

function drawSparkles() {
  for (const s of world.sparkles) {
    ctx.globalAlpha = Math.min(1, s.life * 3);
    ctx.fillStyle = s.color;
    if (s.round) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.turn);
      ctx.fillRect(-s.size / 2, -s.size / 3, s.size, s.size * 0.66);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  for (const w of world.words) {
    ctx.globalAlpha = Math.min(1, w.life * 2);
    label(w.text, w.x, w.y, 26, "center");
  }
  ctx.globalAlpha = 1;
}

// White words with a dark edge, easy to read on anything.
function label(text, x, y, size, align = "left") {
  ctx.font = `bold ${size}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size / 4.5;
  ctx.strokeStyle = "#2b1b33";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y);
}

// Hearts, coins and mats sit in the top corners of the window.
function drawScore() {
  if (world.warmup || world.extra || world.practice) return;             // nothing to count while you learn
  if (scene === "card" || scene === "pause" && pausedFrom === "card") return;      // a page of the book is open: the level waits behind it
  ctx.save();
  ctx.translate(0, view.notch - view.sky);
  const hearts = Math.max(startHearts(), world.hearts), apart = Math.min(36, 200 / hearts);            // lots of hearts? Closer together
  for (let i = 0; i < hearts; i++) drawHeart(34 + i * apart, 34, i < world.hearts);
  Art.coin(ctx, { x: 34, y: 76 }, 0);
  label(String(world.coinCount), 56, 77, 24);
  world.marbles.forEach((m, i) => {
    ctx.globalAlpha = m.got ? 1 : 0.28;
    ctx.save();
    ctx.translate(view.w - 34 - (world.marbles.length - 1 - i) * 36, 34);
    ctx.scale(0.72, 0.72);
    Art.marble(ctx, { x: 0, y: 0, i }, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  });
  label(niceTime(world.time), view.w - 20, 77, 22, "right");
  if (world.folks && !world.warmup) drawAwake(34, 124);
  Powers.drawTimers(ctx, 34, world.folks ? 166 : 122, hero, clock);
  ctx.restore();
}

// How many people are awake, and how many there are. The picture fills up with color, like the room.
const crowdIcon = People.make(8, "yoga");
function drawAwake(x, y) {
  People.draw(ctx, crowdIcon, "stand", x, y + 14, 0, { size: 0.42, awake: world.awake / world.folks });
  label(world.awake + "/" + world.folks, 56, y + 1, 24);
}

function drawHeart(x, y, full) {
  ctx.beginPath();
  ctx.moveTo(x, y + 13);
  ctx.bezierCurveTo(x - 24, y - 3, x - 12, y - 19, x, y - 7);
  ctx.bezierCurveTo(x + 12, y - 19, x + 24, y - 3, x, y + 13);
  ctx.fillStyle = full ? "#ff3f5e" : "rgba(43,27,51,0.35)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#2b1b33";
  ctx.stroke();
}

// ---------- which hero ----------
// Ready-made heroes are in heroes.js. Ones you drew are on the shelf in puppet.js.

let chosenHero = buildPreset(HEROES.find(one => one.id === FIRST_HERO));

async function loadHero() {
  chosenHero = await findHero(HeroShelf.chosenId());
  if (await HeroShelf.rescue()) chosenHero = await findHero(HeroShelf.chosenId());   // the second copy had it
}

function drawHero() {
  const squash = hero.squash || 0;
  hero.bag = MatBag.onBack();                            // your mat bag, from teacher training on (bag.js)
  ctx.save();
  if (squash > 0) {
    ctx.translate(hero.x, hero.y);
    ctx.scale(1 + squash * 0.28, 1 - squash * 0.3);
    ctx.translate(-hero.x, -hero.y);
  }
  drawAnyHero(ctx, heroNow(), hero, clock);
  if (hero.hurtTime > 0.45) {                            // ouch: one white flash
    ctx.globalCompositeOperation = "lighter";
    drawAnyHero(ctx, heroNow(), hero, clock);
  }
  const tall = heroNow().size || 64, at = { head: { x: hero.x, y: hero.y - tall }, hand: { x: hero.x + hero.dir * tall * 0.3, y: hero.y - tall * 0.42 } };
  for (const paint of onHero) { ctx.save(); paint(ctx, hero, at); ctx.restore(); }
  ctx.restore();
}

// You pick a hero on the Quick play page (quick.js). Here are the names, and the tiles with a small moving picture.
const heroTiles = [];
const ME_NAMES = ["Me", "Me too", "Me three", "Me four"];      // the people you made, until you give them a name. There is room for four

// The look of somebody who just said bye. They wait at the end of your people until you leave the Quick play page, in case you want them back.
let whoLeft = null;

// Four people live on this phone, and somebody new is coming: which of them may change? then(slot) opens the mirror.
// back is what the Back button does. The Story has none: it can only go on.
async function askWhoChanges(then, back) {
  const backButton = document.getElementById("changingBack");
  backButton.hidden = !back;
  backButton.onclick = back;
  document.getElementById("whoChanges").replaceChildren();
  setScene("changing");
  const tiles = [];
  for (const slot of Me.people().keys()) {
    if (slot === Story.mySlot()) continue;                   // the person of your Story is never replaced
    const one = await findHero("me-" + (slot + 1)), tile = heroTile(one, nameOfHero(one));
    tile.button.onclick = () => { if (!tooFast()) then(slot); };
    tiles.push(tile);
  }
  heroTiles.splice(0, heroTiles.length, ...tiles);
  document.getElementById("whoChanges").replaceChildren(...tiles.map(tile => tile.button));
}

function heroTile(one, words) {
  const button = document.createElement("button"), picture = document.createElement("canvas"), name = document.createElement("span");
  picture.width = picture.height = 180;
  name.textContent = words;
  button.append(picture, name);
  return { one, button, brush: picture.getContext("2d") };
}

function slotOf(one) { return one.id === "story" ? Story.mySlot() : Number(one.id.slice(3)) - 1; }      // "me-2" is slot 1
function nameOfHero(one) { return one.me ? one.look.name || ME_NAMES[slotOf(one)] || ME_NAMES[0] : one.name || "My hero"; }

// Opens the page with all heroes. First it does not listen for a moment, so the second half of a double tap does nothing.
// After "That's me!" that moment is longer: a finger that still taps there would pick somebody else.
// If it goes on and on in that same spot (or on the Enter key), it has to rest first, but never longer than STILL_TAPPING. All other taps count.
const A_MOMENT = 350, AFTER_MIRROR = 1000, STILL_TAPPING = 5000, A_REST = 1200;      // in milliseconds
const mirrorTap = { x: 0, y: 0, last: 0, until: 0 };         // where that finger is, when it last tapped, and until when we wait for it
let heroesListenAt = 0;

function openHeroes(wait) {
  const now = performance.now();
  heroesListenAt = now + wait;
  mirrorTap.until = wait === AFTER_MIRROR ? now + STILL_TAPPING : 0;
  return Quick.open({ gone: true });                       // you pick a hero on the Quick play page
}

function isTooEarly(sameSpot) {
  const now = performance.now();
  const goesOn = sameSpot && now - mirrorTap.last < A_REST && now < mirrorTap.until;
  if (goesOn) mirrorTap.last = now;
  else mirrorTap.until = 0;                                  // it rested, or it went somewhere else
  return goesOn || now < heroesListenAt;
}

addEventListener("pointerdown", event => {
  if (scene === "maker" || scene === "naming") Object.assign(mirrorTap, { x: event.clientX, y: event.clientY, last: performance.now() });
}, true);

// Opens the mirror (maker.js). slot is the person you want to change, 0 to 3. No slot makes a new one.
// back is what happens after Back. click is what opened it. A click without a finger or a mouse (detail 0) was a key, so the mirror shows its keyboard cursor.
function makeMe(slot, click, back = () => openHeroes(A_MOMENT)) {
  if (slot === undefined && Me.people().length >= ME_NAMES.length) return fullHouse();
  const keys = Boolean(click) && click.isTrusted && click.detail === 0;      // isTrusted: not one of the clicks phone.js makes
  const bye = slot !== undefined && slot === Story.mySlot() ? null : sayBye;       // the Story still needs this one
  Maker.open({ slot, keys, bye, back, after: async (look, place) => {
    pickHero(await findHero("me-" + (place + 1)));
    if (slot === undefined) openNaming(); else openHeroes(AFTER_MIRROR);
  } });
}

// Somebody new needs a name! Skipping is fine: then they are "Me". The name never leaves this device.
const nameBox = document.getElementById("nameBox"), namePicture = document.getElementById("namePicture").getContext("2d");

function openNaming() {
  setScene("naming");
  nameBox.maxLength = Me.NAME_LETTERS;
  nameBox.value = chosenHero.look.name;
  if (matchMedia("(pointer: fine)").matches) nameBox.focus();      // with a real keyboard you can type right away
}

async function keepName() {
  const slot = slotOf(chosenHero), named = nameBox.value.trim() !== "";
  Me.rename(slot, nameBox.value);
  pickHero(await findHero("me-" + (slot + 1)));
  if (named) Sound.play("sticker");
  leaveNaming();
}

function leaveNaming() {
  nameBox.blur();                                            // the phone puts its keyboard away
  mirrorTap.last = performance.now();
  openHeroes(AFTER_MIRROR);
}

// You on your mat, dancing, while you think of a name.
function drawNaming() {
  const brush = namePicture, size = 300 / (chosenHero.size + 22);
  brush.clearRect(0, 0, 360, 360);
  brush.save();
  brush.translate(180, 326);
  Maker.paintMat(brush, Me.matColor(chosenHero.look), 230, 36);
  brush.scale(size, size);
  drawAnyHero(brush, typeof Closet === "undefined" ? chosenHero : Closet.dress(chosenHero, true), actor("dance", clock), clock);
  brush.restore();
}

// All four places are taken. Who should change? In the mirror they can also say bye.
function fullHouse() { askWhoChanges(slot => makeMe(slot), () => { Sound.play("select"); openHeroes(A_MOMENT); }); }

// Somebody you made leaves. The others move up one place, so you may have a new number.
async function sayBye(slot) {
  whoLeft = Me.people()[slot];
  Me.remove(slot);
  Story.movedUp(slot);
  if (chosenHero.me) pickHero(await findHero(Me.people().length ? "me-" + (Me.now() + 1) : FIRST_HERO));
  openHeroes(AFTER_MIRROR);
}

function pickHero(one) {
  chosenHero = one;
  HeroShelf.choose(one.id);
  if (one.me) Me.choose(slotOf(one));      // one of the people you made: that one is you now
  Sound.play("pop");
}

function statWords(stats) {
  const words = { run: "Fast runner.", jump: "High jumper.", float: "Floats down slowly.", launch: "Mighty launcher." };
  return Object.keys(words).filter(name => (stats[name] || 1) > 1.05).map(name => words[name]).join(" ");
}

function drawHeroTiles() {
  for (const tile of heroTiles) {
    const brush = tile.brush, picked = tile.one.id === chosenHero.id;
    brush.clearRect(0, 0, 180, 180);
    brush.save();
    const size = Math.min(2.2, (tile.one.me ? 132 : 146) / (tile.one.size || 64));       // tall heroes have to fit, too
    brush.translate(tile.one.me ? 74 : 90, 164);                   // a bit to the side, so the pencil has room
    if (tile.one.me) Maker.paintMat(brush, Me.matColor(tile.one.look), 118, 20);      // your own mat, so you find yourself faster
    brush.scale(size, size);
    drawAnyHero(brush, typeof Closet === "undefined" ? tile.one : Closet.dress(tile.one, true), actor(picked ? "dance" : "stand", clock), clock);
    brush.restore();
  }
}

// ---------- buttons and keys ----------

const keys = { left: false, right: false, jump: false, spin: false, jumpHit: false, spinHit: false, flick: 0 };     // flick: -1 or 1 when a finger flicks that way
const KEY_NAMES = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump",
  ArrowDown: "spin", KeyS: "spin", KeyX: "spin", ShiftLeft: "spin", ShiftRight: "spin"
};

// Enter presses the button with the white ring. No button has it? Then on a page and in a room it goes on, like Space.
const isEnter = event => event.code === "Enter" || event.code === "NumpadEnter";
function enterGoesOn(event) { return isEnter(event) && !(document.activeElement && document.activeElement.closest("button, a, input")); }

function press(name, down, byEnter) {
  if (down) firstTap.at = performance.now();               // a key is a tap, too
  if (inRoom()) return Rooms.key(name, down, byEnter);
  if (down && !keys[name]) {
    if (name === "jump") keys.jumpHit = true;
    if (name === "spin") keys.spinHit = true;
  }
  keys[name] = down;
}

function letGoOfEverything() {
  Rooms.letGo();
  for (const name in keys) keys[name] = false;
  Thumbs.forget();
}

addEventListener("keydown", event => {
  Sound.unlock();
  if (event.target === nameBox) return;                      // you are typing a name. Then M is only an M
  if (event.code === "KeyM") return showMute(Sound.toggleMute());
  if (scene === "maker") { mirrorTap.last = performance.now(); if (Maker.key(Maker.KEYS[event.code], event.repeat)) event.preventDefault(); return; }
  if (scene === "naming" && event.code === "Escape") return leaveNaming();
  if ((PLUG_PAGES[scene] || ["string", "home", "stickers", "moves", "tinker", "changing"].includes(scene)) && event.code === "Escape") return goBackOnePage();
  if (event.code === "KeyP" || event.code === "Escape") return pauseOrPlay();
  if (scene === "card" && (KEY_NAMES[event.code] || enterGoesOn(event))) { event.preventDefault(); return event.repeat ? null : nextPage(); }
  const name = KEY_NAMES[event.code] || inRoom() && enterGoesOn(event) && "jump";
  if (!name || scene !== "play") return;
  event.preventDefault();
  useTouch(false);
  if (!event.repeat) press(name, true);
  else if (name === "left" || name === "right") keys[name] = true;      // still holding it after a menu
});
addEventListener("keyup", event => {
  const name = KEY_NAMES[event.code] || inRoom() && isEnter(event) && "jump";
  if (name) press(name, false, isEnter(event));
});
function takeABreak() { if (scene === "play" || canRestHere() && isCalmNow()) pauseOrPlay(); }      // you looked away. A lively page just waits
addEventListener("blur", takeABreak);
addEventListener("pagehide", () => bankCoins(world));
let quietBefore = false;
document.addEventListener("visibilitychange", () => {                    // someone switched apps or tabs: no music from a hidden game
  if (!document.hidden) { if (!quietBefore) Sound.setPaused(false); return; }
  quietBefore = Sound.paused || scene === "play" || scene === "pause";   // a level comes back on the pause page, and that one is quiet
  bankCoins(world);
  takeABreak();
  Sound.setPaused(true);
});

// ---------- touch ----------
// What each finger means (slide, tap, flick...) is in thumbs.js.

function useTouch(on) {
  const changes = on !== document.body.classList.contains("touching");
  document.body.classList.toggle("touching", on);
  document.getElementById("howTo").textContent = on
    ? "Run with one thumb and jump with the other. It works anywhere on the screen. Only one thumb free? Flick up to jump. The buttons work, too."
    : "Arrow keys to run, Space to jump, Down to spin. P to pause.";
  if (changes && scene === "moves") showMoves();           // the page about the moves shows your thumbs, or your keys
}

// On these pages the arrow keys walk from button to button, like the stick of a controller. (The other pages listen by themselves.)
// "How to play" is not in the list: there you try the keys. Enter shows the ring there, too.
const ARROW_PAGES = ["title", "string", "stickers", "pause", "won", "tinker", "changing", "over"], ARROW_WAYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
addEventListener("keydown", event => {
  const way = ARROW_WAYS[event.code], typing = event.target.matches && event.target.matches("input:not([type=range]), textarea");
  if (typing || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  if (way || event.code === "Tab") useTouch(false);
  const old = document.activeElement, page = document.getElementById(scene);
  if (isEnter(event) && (ARROW_PAGES.includes(scene) || scene === "moves") && !buttonsHere().includes(old)) { event.preventDefault(); useTouch(false); return moveRing("down"); }      // no ring yet? First you see where you are
  if (!way || !ARROW_PAGES.includes(scene)) return;
  event.preventDefault();
  moveRing(way);
  if (document.activeElement === old && page && (way === "up" || way === "down")) page.scrollBy({ top: way === "up" ? -140 : 140 });      // no button that way? Then the page moves
});

addEventListener("pointerdown", event => {
  Sound.unlock();
  if (inRoom()) return event.target.closest("button") ? null : roomTouch("down", event);      // in a room the mouse is a finger, too
  if (event.pointerType === "mouse") return;
  useTouch(true);
  if (scene === "play" && !event.target.closest("button")) Thumbs.down(event);
});
addEventListener("pointermove", event => { if (inRoom()) roomTouch("move", event); else if (event.pointerType !== "mouse" && scene === "play") Thumbs.move(event); });
for (const end of ["pointerup", "pointercancel"]) addEventListener(end, event => { if (inRoom()) roomTouch(end === "pointerup" ? "up" : "cancel", event); else Thumbs.up(event); });
addEventListener("pointerup", () => { if (scene !== "pause") Sound.unlock(); });      // phones only allow sound after a tap ends
// phone.js keeps the phone's own tricks away, like zooming in when you tap Jump twice.
addEventListener("contextmenu", event => event.preventDefault());   // no menu on a long press
if (matchMedia("(pointer: coarse)").matches) useTouch(true);

// Signs talk about keys. On a touch screen they talk about thumbs.
const THUMB_WORDS = [
  ["Arrow keys to run,\nSpace", "Slide to run,\ntap"], ["Arrow keys", "Slide"], ["Run, then hold Down", "Flick to the side"],
  ["Stand still, hold Down", "Stand still, pull down"], ["hold Down to spin", "Flick to spin"], ["On hills, hold Down", "On hills,\nflick ahead"],
  ["Run and hold Down", "Flick ahead"], ["press Down", "flick down"], ["Press jump", "Tap"], ["Space", "Tap"]
];
function signWords(text) {
  if (!document.body.classList.contains("touching")) return text;
  const words = THUMB_WORDS.reduce((now, [key, thumb]) => now.replace(key, thumb), text);
  return words[0].toUpperCase() + words.slice(1);
}

// Game controllers work too: stick or d-pad, A to jump, X or B to spin.
// On a page the stick walks from button to button, and A presses the one with the white ring.
let padWas = {};
function readGamepad() {
  const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
  if (!pad) { if (Object.values(padWas).some(Boolean)) letGoOfEverything(); padWas = {}; return; }      // somebody pulled the plug
  const held = n => Boolean(pad.buttons[n] && pad.buttons[n].pressed), stick = (axis, way) => (pad.axes[axis] || 0) * way > 0.4;
  const now = {
    left: stick(0, -1) || held(14), right: stick(0, 1) || held(15), up: stick(1, -1) || held(12), down: stick(1, 1) || held(13),
    jump: held(0), spin: held(1) || held(2), start: held(9)
  };
  for (const name in now) if (now[name] !== Boolean(padWas[name])) padButton(name, now[name]);
  padWas = now;
}

function padButton(name, down) {
  if (down) { Sound.unlock(); useTouch(false); }
  if (name === "start") return down ? pauseOrPlay() : null;
  if (down && !onlyLooks(name) && keyGoesOn(performance.now())) return;
  if (scene === "play") return KEY_WORDS.includes(name) ? press(name, down) : null;
  if (!down) return KEY_WORDS.includes(name) ? press(name, false) : null;
  if (scene === "maker") return Maker.key(PAD_IN_MIRROR[name] || name);
  if (name === "jump") return pressRing();
  if (name === "spin") return goBackOnePage();
  moveRing(name);
}
const KEY_WORDS = ["left", "right", "jump", "spin"], PAD_IN_MIRROR = { jump: "hop", spin: "back" };

const buttonsHere = () => [...document.querySelectorAll("#" + scene + " :is(button, input, a)")].filter(one => one.checkVisibility() && !one.disabled);

function pressRing() {
  const all = buttonsHere(), here = all.includes(document.activeElement) ? document.activeElement : all.find(one => one.classList.contains("main")) || all[0];
  if (here) here.click();
}

function backButton() { return document.querySelector("#" + scene + " :is(.home, .leavePage, .back)"); }
function goBackOnePage() {
  const back = backButton();
  if (back && back.checkVisibility()) back.click();
}

// On a long page the Back button scrolls away with the words at the top. Then a second one waits in the corner.
const LONG_PAGES = ["home", "stickers", "moves", "tinker"], cornerBack = document.getElementById("cornerBack");
function showCornerBack() {
  const back = LONG_PAGES.includes(scene) && backButton();
  cornerBack.hidden = !back || back.getBoundingClientRect().top > -20;      // half of it is still there
  if (!cornerBack.hidden) cornerBack.textContent = back.textContent;
}
addEventListener("scroll", showCornerBack, true);

// The nearest button in that direction.
function moveRing(name) {
  const all = buttonsHere(), old = document.activeElement;
  if (!all.includes(old)) { const first = all.find(one => one.classList.contains("main")) || all[0]; return first && ring(first); }
  if (old.type === "range" && (name === "left" || name === "right")) { old[name === "left" ? "stepDown" : "stepUp"](); return old.dispatchEvent(new Event("input", { bubbles: true })); }
  const spot = one => { const box = one.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
  const from = spot(old), sideways = name === "left" || name === "right", way = name === "left" || name === "up" ? -1 : 1;
  const far = one => {
    const to = spot(one), along = (sideways ? to.x - from.x : to.y - from.y) * way, across = Math.abs(sideways ? to.y - from.y : to.x - from.x);
    return along < 8 ? Infinity : along + across * 2.5;
  };
  const best = all.reduce((best, one) => far(one) < far(best) ? one : best, old);
  if (best !== old && far(best) < Infinity) ring(best);
}
function ring(one) { one.focus({ focusVisible: true }); one.scrollIntoView({ block: "nearest" }); }

// ---------- menus ----------

function setScene(name) {
  busyThumbs = name === "home" || ["play", "won"].includes(scene) && ["won", "card"].includes(name) && thumbsAreBusy();      // My room is always such a page: coins go away there
  firstLook = busyThumbs || stillGoing && ["card", "string", "quick"].includes(name) || name === "card" && Story.isOn() && scene !== "pause";      // after a pause it is the page you were on already
  scene = name;
  justNow = performance.now();
  if (name !== "play" && name !== "pause") matchMusicSpeed(1);
  letGoOfEverything();
  document.body.dataset.scene = name;
  if (!inRoom() || name !== "play") document.body.dataset.calm = ["play", "card", "pause"].includes(name) && isCalmNow() ? "yes" : "";
  document.body.dataset.rest = canRestHere() ? "yes" : "";
  nameThePause();
  for (const menu of document.querySelectorAll(".menu")) menu.hidden = menu.id !== name;
  showCornerBack();
  const first = document.querySelector("#" + name + " button.main");
  const pressable = first && name !== "moves" && !document.body.classList.contains("touching");      // on "How to play", kids try the keys
  if (pressable) first.focus();
  else if (document.activeElement) document.activeElement.blur();
}

// In a quiet chapter the button says "Break".
function nameThePause() { document.getElementById("pauseButton").textContent = document.body.dataset.calm ? "Break" : "Pause"; }

let pausedFrom = "play";                                 // or "card", on a page of the Story
function canRestHere() { return scene === "card" && Story.isOn(); }

function pauseOrPlay() {
  if (scene === "play" || canRestHere()) {
    Sound.play("select");
    pausedFrom = scene;
    showPauseButtons();
    setScene("pause");
    setTimeout(() => { if (scene === "pause") Sound.setPaused(true); }, 150);   // let the click finish
  }
  else if (scene === "pause") { breaths.since = null; Sound.setPaused(false); setScene(pausedFrom); }
}

// Did you open this room in My room? Then the way out goes back there. A class like the week on the wall says so itself (how.home), and the Story may wait behind it.
// For all the others: not from the Story, not from Quick play, and not a room in the middle of a level.
function fromMyRoom() { return isHomeClass() || pausedFrom === "play" && Boolean(world && world.room) && !waitingLevel && !Story.isOn() && !Quick.isOn(); }
function isHomeClass() { const room = Rooms.now(); return Boolean(room && room.how.home); }

// In a quiet chapter this page is the Break: breathe, go on, go home, and nothing else.
function showPauseButtons() {
  const calm = isCalmNow(), onPage = pausedFrom === "card", standing = !onPage && Boolean(world && world.room), show = (id, yes) => { document.getElementById(id).hidden = !yes; }, words = (id, text) => { document.getElementById(id).textContent = text; };
  words("pauseTitle", calm ? "A little break" : "Paused");
  words("resume", calm ? "Keep going" : "Keep playing");
  words("quit", !onPage && world && world.how && world.how.after ? "Back" : Story.isOn() ? "Stop for now" : "Quick play");      // you only try something? Then you go back there
  words("skipWarmup", world && world.warmup ? "Skip the warm-up" : "I know the moves");
  words("restart", world && world.room ? "Start again" : "Start level again");
  show("skipWarmup", !calm && !onPage && world && world.lessons);
  show("breakBreathe", calm);
  show("breakHome", calm);
  show("restart", !calm && !onPage);                       // on a page nothing has started yet
  show("quit", !calm);
  if (fromMyRoom()) words("quit", "My room");
  MatBag.showButton(document.getElementById("toBag"), !calm && !(Rooms.now() && Rooms.now().plan.noBag));      // noBag: this room says it does not need your bag
  for (const button of document.querySelectorAll("#pause .toMoves, #pause .toTinker")) button.hidden = calm || standing;      // in a room nobody runs or jumps
  for (const button of document.querySelectorAll("#pause .fullScreen")) button.hidden = calm || !document.documentElement.requestFullscreen;
  stopBreathing();
}

function isCalmNow() {
  const room = Rooms.now();                                // a quiet room can be in a lively chapter, too
  return Boolean(room && room.calm) || (Story.isOn() ? Story.isCalm() : Boolean(world && world.calm));
}

// Three slow breaths, on the break page. Xochi's light grows and gets small again. You only breathe along.
const breaths = { since: null };
const ONE_BREATH = 8, BREATHS = 3;

function startBreathing() { Sound.play("select"); breaths.since = clock; }
function stopBreathing() {
  breaths.since = null;
  document.getElementById("breakWords").hidden = document.getElementById("breakLight").hidden = true;
}

function drawBreathing() {
  if (breaths.since === null) return;
  const time = clock - breaths.since, round = Math.floor(time / ONE_BREATH), part = (time % ONE_BREATH) / ONE_BREATH, over = round >= BREATHS;
  const words = document.getElementById("breakWords"), light = document.getElementById("breakLight"), brush = light.getContext("2d");
  words.hidden = light.hidden = false;
  words.textContent = over ? "That was good. Take all the time you need." : part < 0.5 ? "Breathe in" : "And out";
  const grown = over ? 0.45 : (1 - Math.cos(part * Math.PI * 2)) / 2;
  brush.clearRect(0, 0, 240, 240);
  Art.kit.glow(brush, 120, 120, 62 + grown * 58, "255, 210, 63", 0.8);
  drawFounder(brush, "mascot", "happy", 120, 128 + grown * 42, 0.8 + grown * 0.75, clock);
}

// The level, the room and the Story stop here. What you found is saved.
function leaveTheGame() {
  Rooms.close();
  waitingLevel = null;
  Story.leave();
  afterHome = null;                                      // My room does not wait for the Story any more
  homeFrom.level = "";                                   // and that won page is over
  if (world && world.won) saveBest(world);               // left during the party? It still counts
  bankCoins(world);
  Sound.place(null);
  Sound.setPaused(false);
  Sound.music("title");
}

function goToTitle() {
  leaveTheGame();
  showStoryButton();
  showHomeButton();
  Lamps.hello();
  Quick.whoInStory();
  setScene("title");
}

function goToMap() { return Quick.open({ back: goToTitle }); }      // all levels are on the Quick play page

// The first level you have not finished yet.
// Never played before? Then we start with the warm-up.
function isBrandNew() { return TWEAKS.startLevel === 0 && !readSaved("brinco-warm") && Object.keys(loadBest()).length === 0; }
function warmupNumber() { return LEVELS.findIndex(level => level.warmup); }

// You played before, but not since your thumbs can slide, tap and flick? Then we show you, once.
const NEW_THUMBS = "New! Now your thumbs can play anywhere on the screen: slide, tap and flick. Want to try it?";
function newThumbs() { return document.body.classList.contains("touching") && !isBrandNew() && !readSaved("brinco-thumbs"); }
function whereToStart() { return TWEAKS.startLevel === 0 && (isBrandNew() || newThumbs()) ? warmupNumber() : nextNewLevel(); }

function startWarmup() { setScene("play"); }
function thumbsLearned() { if (document.body.classList.contains("touching")) writeSaved("brinco-thumbs", "1"); }

function movesLearned() { thumbsLearned(); writeSaved("brinco-warm", "1"); }      // no more warm-up before you play

let quickTip = false;                                    // you skipped it? Then you get it in one line
function skipWarmup() {
  if (Story.isOn()) { movesLearned(); Sound.setPaused(false); bankCoins(world); return nextStep(); }
  quickTip = newThumbs();
  if (!world.practice) movesLearned();
  Sound.setPaused(false);
  bankCoins(world);
  if (Quick.levelOver()) return;
  startLevel(nextNewLevel());
}

function nextNewLevel() {
  if (TWEAKS.startLevel > 0) return Math.min(LEVELS.length, TWEAKS.startLevel) - 1;
  const best = loadBest(), number = LEVELS.findIndex(level => !level.warmup && !level.extra && !best[level.id]);
  return number < 0 ? 0 : number;
}

// Little messages at the top. If a few come at once, they wait their turn.
// In a room and in a quiet chapter they wait until it is over, so nothing ever lies on the words there.
// On the page My lights they wait, too: they would lie on its yellow button. And while you try a move, because Xochi tells you how.
// On a page of the book they hang in the air above the paper, next to Pause. In a flat window there is no air, so they wait until the book is closed.
// Messages about your card of 25 (cards.js) wait in every hard chapter, also in Día de los Muertos. The others may go first.
const toasts = [], flatWindow = matchMedia("(max-height: 560px)");
const SEEN = 1;                                          // seconds. Was it there that long? Then it does not come back later, on a page where it means nothing any more
let toastEnd = 0, toastSince = 0;                        // toastEnd 0: the first one waits
// page: these words belong to one page. You left it? Then they are gone, too.
// go: what a tap on the message does. Without it you tap right through it.   shown: runs when the message comes on the screen
function toast(text, page = "", go = null, shown = null) { const one = { text, page, go, shown }; toasts.push(one); return one; }

document.getElementById("toast").addEventListener("click", () => {
  const one = toastEnd ? toasts[0] : null;                 // the message you see right now
  if (one && one.go) { Sound.unlock(); one.go(); }
  else if (one) toastEnd = clock;                          // you read it. In My room it goes away, and nothing under it is bought
});

function toastsWait(one) { return one.aboutCard && isHard() || inRoom() || ["closet", "lights"].includes(scene) || scene === "play" && Boolean(world.trying) || scene === "card" && flatWindow.matches || ["play", "card", "pause", "won"].includes(scene) && isCalmNow(); }

function moveToasts() {
  if (toastEnd && toastsWait(toasts[0])) {
    if (clock - toastSince > SEEN) toasts.shift();
    document.getElementById("toast").hidden = true;
    toastEnd = 0;
  }
  if (toastEnd && (clock > toastEnd || toasts[0].page && toasts[0].page !== scene)) { toasts.shift(); toastEnd = 0; document.getElementById("toast").hidden = true; }
  const next = toastEnd ? -1 : toasts.findIndex(one => !toastsWait(one));      // the first one that may come here
  if (next >= 0) { toasts.unshift(...toasts.splice(next, 1)); showToast(); }
  placeToast();
}

function showToast() {
  const box = document.getElementById("toast");
  box.hidden = false;
  box.textContent = toasts[0].text;
  box.classList.toggle("go", Boolean(toasts[0].go));
  toastSince = clock;
  toastEnd = clock + Math.max(1.9, 0.8 + toasts[0].text.length * 0.06);      // long words stay longer
  if (toasts[0].shown) toasts[0].shown();
}

// On the first screen and on the page with the lamps, a message takes the place of the small words at the top for a moment.
// So it never lies on somebody's face, on a name or on a button.
function placeToast() {
  const box = document.getElementById("toast"), words = toastEnd ? document.querySelector("#" + scene + " .smallWords") : null, spot = words && words.getBoundingClientRect();
  const farDown = Boolean(words) && spot.top < 0, there = Boolean(words) && !farDown;      // farDown: you scrolled, and the small words are gone
  document.body.classList.toggle("farDown", farDown);
  document.body.classList.toggle("message", there);
  const wide = there && scene === "title" ? Math.max(spot.width, Math.min(275, innerWidth - spot.left * 2)) : there ? spot.width : 0;
  Object.assign(box.style, there ? { left: spot.left + "px", top: Math.max(6, spot.top) + "px", maxWidth: wide + "px" } : { left: "", top: "", maxWidth: "" });
}

function showMute(muted) {
  document.getElementById("mute").textContent = muted ? "Sound is off" : "Sound is on";
}

function onClick(id, action) {
  document.getElementById(id).addEventListener("click", () => { Sound.unlock(); action(); });
}
onClick("playStory", () => { Sound.play("select"); if (!Lamps.askStart()) Story.goOn(); });
onClick("toLamps", () => Lamps.open());
onClick("stringHome", () => openHome());
onClick("toQuick", () => { Sound.play("select"); goToMap(); });
onClick("homeMap", () => Quick.open({ back: backToMyRoom }));
onClick("nameDone", keepName);
onClick("nameLater", () => { Sound.play("select"); leaveNaming(); });
nameBox.addEventListener("keydown", event => {
  if (event.isComposing) return;                             // still putting a letter together, for example an accent
  if (event.key === "Enter") keepName();
  if (event.key === "Escape") leaveNaming();
});
onClick("cardGo", nextPage);
onClick("cardPicture", () => { if (performance.now() - justNow > A_LOOK) nextPage(); });      // the picture is big, and small fingers still tap from the room before. So it listens a bit later than the button
onClick("cardSkip", skipPages);
if (hasGrownUps) {
  onClick("cardLink", () => { if (!tooFast()) GrownUps.open(); });      // Back comes back to this card
  onClick("toGrownups", () => GrownUps.open(goToTitle));
}
// A page that just opened does not listen for a moment. So the second half of a double tap never presses what lies under it, and a true card is never skipped.
for (const id of ["title", "string", "won", "over"]) document.getElementById(id).addEventListener("click", event => { if (tooFast()) event.stopPropagation(); }, true);
onClick("toHome", () => openHome());
onClick("wonHome", () => openHome());
// Pages you can open from the first screen or from the pause menu. Back goes to where you came from.
let cameFrom = "title";
function openPage(name, fill) {
  if (scene === "title" || scene === "pause") cameFrom = scene;
  document.getElementById("goWarmup").hidden = cameFrom === "pause";     // you are in the middle of a level
  Sound.play("select");
  fill();
  setScene(name);
}
function leavePage() { if (cameFrom === "pause") setScene("pause"); else goToTitle(); }
for (const button of document.querySelectorAll(".toMoves")) button.addEventListener("click", () => openPage("moves", showMoves));
for (const button of document.querySelectorAll(".toTinker")) button.addEventListener("click", () => openPage("tinker", showTinker));
for (const button of document.querySelectorAll(".leavePage")) button.addEventListener("click", leavePage);
onClick("goWarmup", () => { Sound.setPaused(false); bankCoins(world); startLevel(warmupNumber()); });
onClick("tinkerBack", putItBack);
onClick("tinkerPlay", () => { if (cameFrom === "pause") { setScene("pause"); pauseOrPlay(); } else startLevel(whereToStart()); });

onClick("resume", pauseOrPlay);
onClick("toBag", () => MatBag.open());
onClick("skipWarmup", skipWarmup);
onClick("restart", () => { if (world.won) saveBest(world); Sound.setPaused(false); if (world.again) world.again(); else startLevel(levelNumber, world.how); });
onClick("quit", () => {
  bankCoins(world);
  if (pausedFrom === "play" && world.how && world.how.after) return world.how.after();      // back to where you tried something. On a page of the Story the world is still an old one
  if (fromMyRoom()) homeFromPause(); else if (Story.isOn()) goToTitle(); else goToMap();
});
onClick("breakBreathe", startBreathing);
onClick("breakHome", homeFromPause);
// backToMyRoom and backFromClass in shop.js are something else: there My room is still as it was, and the Story waits.
function homeFromPause() {
  Sound.setPaused(false);
  if (isHomeClass()) return backFromClass();
  Sound.place(null);
  Sound.music("title");
  openHome();                                              // the Story keeps its place
}
onClick("tryAgain", keepGoing);
onClick("overQuit", () => { if (Story.isOn()) goToTitle(); else goToMap(); });
onClick("nextLevel", () => { const next = nextLevelNumber(levelNumber); if (Story.isOn()) nextStep(); else if (Quick.isOn()) Quick.next(); else if (next > 0) startLevel(next); else goToMap(); });
onClick("playAgain", () => { if (Story.isOn()) Story.levelAgain(); else if (world.again) world.again(); else startLevel(levelNumber); });
onClick("wonMap", () => { if (Story.isOn()) Story.toLamps(); else goToMap(); });
onClick("mute", () => showMute(Sound.toggleMute()));
// One thumb rests on the screen and another finger taps Pause? Then a phone makes no click. So we watch that finger itself,
// and tell the phone that it needs no click any more.
const pauseButton = document.getElementById("pauseButton");
let pauseFinger = null, pausedAt = -A_MOMENT;
pauseButton.addEventListener("pointerdown", event => { pauseFinger = event.pointerId; });
pauseButton.addEventListener("pointerup", event => {
  const still = document.elementFromPoint(event.clientX, event.clientY) === pauseButton;      // it did not slide away
  if (event.pointerId === pauseFinger && still) { pausedAt = performance.now(); Sound.unlock(); pauseOrPlay(); }
  pauseFinger = null;
});
pauseButton.addEventListener("touchend", event => { if (event.cancelable) event.preventDefault(); }, { passive: false });
onClick("pauseButton", () => { if (performance.now() - pausedAt > A_MOMENT) pauseOrPlay(); });      // the click of a mouse comes right after that
onClick("cornerBack", goBackOnePage);
for (const button of document.querySelectorAll(".drawHero")) button.addEventListener("click", () => { location.href = "draw.html"; });
for (const button of document.querySelectorAll(".home")) button.addEventListener("click", () => { if (!goBackFromHome() && !goBackFromStickers()) goToTitle(); });
for (const button of document.querySelectorAll(".fullScreen")) {
  button.addEventListener("click", fullScreen);
  button.hidden = !document.documentElement.requestFullscreen;      // iPhones can't do this
}

async function fullScreen() {
  try {
    if (document.fullscreenElement) return await document.exitFullscreen();
    await document.documentElement.requestFullscreen();
    await screen.orientation.lock("landscape");                     // turns some phones sideways by itself
  } catch (error) { /* some browsers say no, and that's fine */ }
}

// ---------- saving best scores ----------

function saveBest(w) {
  if (w.extra || w.practice) return { time: w.time, coins: 0, mats: [] };  // a level of a chapter is not a race, and practice does not count
  const all = loadBest();
  const old = all[w.id] || { time: Infinity, coins: 0, mats: [] };
  const best = {
    time: Math.min(old.time, w.time),
    coins: Math.max(old.coins, w.coinCount),
    mats: w.marbles.map((mat, i) => Boolean(mat.got || old.mats[i]))
  };
  all[w.id] = best;
  writeSaved("brinco-best-2", JSON.stringify(all));
  return best;
}

// Every hidden yoga mat found in the story so far. The last level shows them all.
function matsFound() {
  const best = loadBest(), found = [];
  for (const level of LEVELS) {
    if (!level.order) continue;
    const here = world && world.id === level.id ? world.marbles.map(mat => mat.got) : [];
    for (let i = 0; i < 3; i++) {
      if (here[i] || (best[level.id] && best[level.id].mats[i])) found.push({ theme: level.theme, i });
    }
  }
  return found;
}

function storyDone() {
  const best = loadBest();
  return LEVELS.filter(level => level.order && best[level.id]).length;
}

function niceTime(seconds) {
  const s = Math.floor(seconds);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// ---------- fitting the window ----------

const HERO_SPOT = 0.56;      // in a tall window, the hero runs a bit below the middle. The thumbs get the ground under that

// If the computer can't keep up, draw with fewer pixels. If that does not help, go back.
let sharpest = 2;
const speedTest = { frames: 0, time: 0, before: 0, done: false };

function keepItSmooth(seconds) {
  if (speedTest.done || seconds >= 0.1) return;
  speedTest.frames++;
  speedTest.time += seconds;
  if (speedTest.frames < 90) return;
  const average = speedTest.time / speedTest.frames;
  speedTest.frames = speedTest.time = 0;
  const noBetter = speedTest.before && average > speedTest.before * 0.85;
  if (noBetter) { sharpest = 2; speedTest.done = true; }
  else if (average > 0.024 && sharpest > 1) { speedTest.before = average; sharpest -= 0.5; }
  else return;
  fitWindow();
}

// The picture fills the window, but stays clear of a phone's camera on the left or right.
function fitWindow() {
  const edges = getComputedStyle(document.body);
  const wide = document.body.clientWidth - parseFloat(edges.paddingLeft) - parseFloat(edges.paddingRight), tall = innerHeight;
  const shape = Math.max(wide < 640 ? 1.12 : 1.33, Math.min(2.4, wide / tall));
  const cssWide = Math.min(wide, tall * shape);
  const scale = cssWide / (540 * shape);
  const sharp = Math.min(sharpest, devicePixelRatio || 1);
  const steps = tall / scale, extra = Math.max(0, steps - 540);          // how much taller than the picture is the window?
  view.w = 540 * shape;
  view.sky = Math.max(0, Math.min(extra, steps * HERO_SPOT - 350));
  view.soil = extra - view.sky;
  view.scale = scale;
  view.notch = (parseFloat(edges.getPropertyValue("--top")) || 0) / scale;           // room for a phone's camera
  document.body.style.setProperty("--step", scale + "px");                            // so the pages of the book grow with the window, too
  canvas.style.width = cssWide + "px";
  canvas.style.height = (540 + extra) * scale + "px";
  canvas.width = Math.round(cssWide * sharp);
  canvas.height = Math.round((540 + extra) * scale * sharp);
  ctx.setTransform(scale * sharp, 0, 0, scale * sharp, 0, view.sky * scale * sharp);
}
// A phone can tell its new size two or three times while it turns. That is still one turn, so the game takes one break.
const ONE_TURN = 500;                                      // milliseconds
let widthBefore = innerWidth, turnedAt = -ONE_TURN;
addEventListener("resize", () => {
  const turnedOrFolded = Math.abs(innerWidth - widthBefore) > widthBefore / 4, now = performance.now();
  if (turnedOrFolded && now - turnedAt > ONE_TURN) {
    turnedAt = now;
    if (document.body.classList.contains("touching")) takeABreak();
  }
  widthBefore = innerWidth;
  fitWindow();
});
addEventListener("orientationchange", () => setTimeout(fitWindow, 350));    // iPhones report the new size a bit late
if (window.ResizeObserver) new ResizeObserver(fitWindow).observe(document.body);   // and the camera gap even later

// ---------- the loop ----------

let lastTime = 0, tick = 0;
function loop(now) {
  const passed = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;
  clock += passed;
  readGamepad();
  moveToasts();
  if (scene === "play") {
    keepItSmooth(passed);
    if (!world.room) Thumbs.feelRest(performance.now());
    const slowMotion = world.won && world.wonFor < 0.5 && !calmMotion;      // the big moment at the bell
    leftover += passed * (slowMotion ? 0.35 : world.practice ? QUICK.slower : 1);
    while (leftover >= STEP && scene === "play") { step(STEP); leftover -= STEP; }
  }
  if (scene !== "card" || ++tick % 3 === 0) draw();    // behind a page of the book you only see a thin edge of the world. That may move a little slower
  if (scene === "title") drawStoryButton(clock);
  if (scene === "changing") drawHeroTiles();
  if (scene === "card") {
    fitPagePicture();
    drawBookPage(cardBrush, book.place, book.pages[book.now], clock, clock - book.since);
  }
  if (scene === "home") drawHomePage();
  if (scene === "moves") drawMovesPage(clock);
  if (scene === "tinker") drawTinkerPage(passed);
  if (scene === "maker") Maker.draw(clock);
  if (scene === "quick" || scene === "turn") Quick.draw(clock);
  if (PLUG_PAGES[scene]) PLUG_PAGES[scene](clock, passed);
  if (scene === "naming") drawNaming();
  if (scene === "pause") drawBreathing();
  requestAnimationFrame(loop);
}

function checkTweaks() {
  for (const name of ["runSpeed", "runPower", "jumpPower", "gravity", "jumpsInAir", "launchSpeed", "windUpTime",
                      "drillSpeed", "hearts", "coinsPerHeart", "coinsInPinata", "enemySpeed", "startLevel"]) {
    if (!Number.isFinite(TWEAKS[name])) throw new Error('"' + name + '" in tweaks.js needs to be a number');
  }
}

checkTweaks();
document.querySelector("#title h1").textContent = TWEAKS.gameName;
document.title = TWEAKS.gameName;
fitWindow();
showMute(Sound.muted);
const heroIsHere = loadHero();                             // it may take a moment
goToTitle();
justNow = -A_MOMENT;                                      // nobody has tapped yet, so the first screen listens at once
if (location.hash === "#make-me") makeMeFromStudio();
if (location.hash === "#quick") quickFromStudio();
requestAnimationFrame(loop);

function forgetTheMark() {
  try { history.replaceState(null, "", location.pathname + location.search); } catch (error) { /* only the address stays longer */ }
}

// The Draw a hero page (draw.html) is one of the tiles of Quick play. So its Back button brings you there again.
async function quickFromStudio() {
  forgetTheMark();
  await heroIsHere;
  if (scene === "title") goToMap();
}

// "Make me" on the Draw a hero page opens the game right at the mirror. Back goes back there.
function makeMeFromStudio() {
  forgetTheMark();
  if (Me.people().length < ME_NAMES.length) return makeMe(undefined, null, () => { location.href = "draw.html"; });
  openHeroes(A_MOMENT).then(fullHouse);
}
