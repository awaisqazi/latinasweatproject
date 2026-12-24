// ============================================================
//  SHOP: coins furnish My room. It moves with the story, and one day it is the new home at Mural Park.
//  Everything you buy shows up in the room and gives you a power.
//  The list of things, with prices and powers, is in home.js.
// ============================================================

// ---------- remembering things in this browser ----------

// Some browsers block saving. The game still works without it: then it remembers things here, until you close the page.
const notSaved = {};
function readSaved(name) {
  if (name in notSaved) return notSaved[name];
  try { return localStorage.getItem(name); } catch (error) { return null; }
}
function writeSaved(name, value) {
  try { localStorage.setItem(name, value); delete notSaved[name]; } catch (error) { notSaved[name] = value; }
}

// Reads something that was saved. Broken or strange? Then you get null.
function readThing(name) {
  try { return JSON.parse(readSaved(name)); } catch (error) { return null; }
}
const isBox = thing => Boolean(thing) && typeof thing === "object" && !Array.isArray(thing);
const goodNumber = (number, other) => Number.isFinite(number) && number >= 0 ? number : other;

// Your best time, coins and mats in every level you finished. A broken piece is left out, the good pieces stay.
function loadBest() {
  const saved = readThing("brinco-best-2"), best = {};
  for (const id in isBox(saved) ? saved : {}) {
    const one = saved[id];
    if (!isBox(one)) continue;
    const mats = Array.isArray(one.mats) ? one.mats : [];
    best[id] = { ...one, time: goodNumber(one.time, 5999), coins: goodNumber(one.coins, 0), mats: [0, 1, 2].map(i => Boolean(mats[i])) };
  }
  return best;
}


// ---------- your savings ----------

let purseText = null;            // how the purse looked in the browser when we last saw it
const savings = loadSavings();
let homePowers = addUpPowers();

function loadSavings() {
  purseText = readSaved("brinco-home");
  const saved = isBox(readThing("brinco-home")) ? readThing("brinco-home") : {};
  const before = Object.values(loadBest()).reduce((sum, level) => sum + level.coins, 0);      // played before there was a shop? Those coins count, too
  return { ...saved, coins: goodNumber(saved.coins, before), owned: Array.isArray(saved.owned) ? [...new Set(saved.owned)].filter(id => typeof id === "string") : [] };
}

function keepSavings() {
  writeSaved("brinco-home", JSON.stringify(savings));
  purseText = readSaved("brinco-home");
}

// Two open tabs share one purse. Did the other one change it? Then look again before you pay or save.
function lookInPurse() {
  if (readSaved("brinco-home") === purseText || !readSaved("brinco-home")) return;
  Object.assign(savings, loadSavings());
  homePowers = addUpPowers();
}

// The only place where coins go away. true: paid and saved. false: not enough, and nothing happened.
//   if (payCoins(5)) my.given += 5;
// take: here you get what you pay for. It is saved in one go with the coins. Is the browser full, so it can not save?
// Then on the next day everything is as before: no new thing, and all your coins.
function payCoins(howMany, take = () => {}) {
  lookInPurse();
  if (!(howMany >= 0) || savings.coins < howMany) return false;
  savings.coins -= howMany;
  take();
  keepSavings();
  return true;
}

// Buys a thing that lives in a box of its own:   buyInto("carry", "snacks", 25)      true: it is yours. false: not enough coins.
// First the thing is saved, and then the coins go. Is the browser full? Then you keep your coins, and the thing is yours until you close the page.
function buyInto(name, id, price) {
  hearBox(name);
  lookInPurse();
  if (boxes[name].owned.includes(id)) return true;         // you bought it in another tab a moment ago. Nobody pays twice
  if (savings.coins < price) return false;
  boxes[name].owned.push(id);
  if (keepBox(name)) payCoins(price);
  return true;
}

// Moves new coins from the level into your savings. It remembers what it moved, so nothing counts twice.
function bankCoins(world) {
  if (!world || world.practice || (world.extra && !world.keepsCoins)) return;
  lookInPurse();
  savings.coins += world.coinCount - (world.banked || 0);
  world.banked = world.coinCount;
  keepSavings();
  runPlugs("bank", world);
}

// ---------- powers from the things you own ----------

function addUpPowers() {
  const powers = {};
  for (const item of Home.ITEMS) {
    if (!savings.owned.includes(item.id)) continue;
    for (const name in item.power) powers[name] = Math.max(powers[name] || 0, item.power[name]);      // two things with the same power? The stronger one counts
  }
  return powers;
}

// homePower("jump") is 1.06 with the cork floor, and 0 without it. A thing that is Loved gives something more (grown.js).
function homePower(name) { return Math.max(homePowers[name] || 0, typeof Grown !== "undefined" ? Grown.power(name) : 0); }

function startHearts() { return TWEAKS.hearts + homePower("hearts"); }

// ---------- buying ----------

const justBought = { id: null, at: 0, pointing: null };
const SAME_TAP = 0.7;            // seconds, as long as DOUBLE_TAP in game.js
const paid = { id: null, at: -99, x: 0, y: 0, tap: 0 };      // what you paid for last, and when. x, y, tap: where your finger was, and when it came down

function rememberPaid(item) { Object.assign(paid, { id: item.id, at: clock, x: firstTap.x, y: firstTap.y, tap: firstTap.at }); }

// You paid just now? Then a quick second tap on the same spot still belongs to the first one, even if the tiles moved a bit under your finger.
// A tap somewhere else is a new one, and it counts at once. Keys and a controller have no spot: for them only the same thing waits.
function isSecondTap(item) {
  if (clock - paid.at >= SAME_TAP) return false;
  const newFinger = firstTap.at > paid.tap, sameSpot = Math.hypot(firstTap.x - paid.x, firstTap.y - paid.y) < SAME_SPOT;
  return item.id === paid.id || newFinger && sameSpot;
}

// All ten things are there, and none of them waits in a box.
function homeIsReady() { return savings.owned.length === Home.ITEMS.length && !["wall", "boxes"].includes(homePlace()); }

function canBuy(item) { return !savings.owned.includes(item.id) && savings.coins >= item.cost; }

function buy(item) {
  lookInPurse();
  if (savings.owned.includes(item.id)) return Sound.play("tick");
  if (!payCoins(item.cost, () => savings.owned.push(item.id))) return tooFewCoins(item.cost);
  homePowers = addUpPowers();
  rememberPaid(item);
  Object.assign(justBought, { id: item.id, at: clock });
  Sound.play("buy");
  standAtWall(false);                                      // so you see it land
  showHome();
  tellShop(homeIsReady() ? "The home is ready. Everybody's here!" : item.name + "! " + item.gives);
  lookAtRoom();
}

function tooFewCoins(cost) {
  Sound.play("nocoins");
  tellShop("You need " + (cost - savings.coins) + " more coins for that.");
}

function lookAtRoom() { document.getElementById("homePicture").scrollIntoView({ block: "nearest", behavior: calmMotion ? "auto" : "smooth" }); }

function tellShop(words) { document.getElementById("homeWords").textContent = words; }

// ---------- a thing you have can get Loved ----------

// What this thing can get next: a line of GROWN in grown.js, or null. Not while it waits in a box.
function loveStep(item) {
  const canGrow = typeof Grown !== "undefined" && Grown.paint && !Home.isPacked(homePlace(), item.id);
  return canGrow ? Grown.next(item) : null;
}

// The cheapest thing that can get Loved with the coins you have. undefined: there is none.
function nextToLove() {
  const canPay = item => loveStep(item) && savings.coins >= loveStep(item).cost;
  return Home.ITEMS.filter(canPay).sort((a, b) => loveStep(a).cost - loveStep(b).cost)[0];
}

// Is every thing Loved that can be? Then nothing in the room has a next step any more.
function allLoved() { return typeof Grown !== "undefined" && Object.keys(GROWN).every(id => Grown.levelOf(id) === 2); }

// The tiles show it when Xochi told you about it (grown-paint.js). And not on the thing you bought just now: a quick second tap must not cost more coins.
function stepOnTile(item) { return hasCome("loved") && justBought.id !== item.id ? loveStep(item) : null; }

// It is yours already, and now it gets its new pieces. It does not fall from the ceiling again.
function love(item, step) {
  if (!Grown.buy(item)) return tooFewCoins(step.cost);
  rememberPaid(item);
  Grown.popUp(item.id);
  Sound.play("buy");
  setTimeout(() => { if (scene === "home") Sound.play("chime"); }, 500);
  standAtWall(false);
  showHome();
  tellShop(step.says);
  lookAtRoom();
}

// ---------- who played before there was a Story? ----------

// Is this the very first visit on this phone? Then My room moves with the Story, also when you play a level first.
// The word is saved at once, so it stays true when you close the page.
const FIRST_VISIT = "first-visit";
addEventListener("DOMContentLoaded", () => {
  const somethingSaved = ["brinco-best-2", "brinco-home", "brinco-story"].some(name => readSaved(name));
  if (somethingSaved) return;
  boxes.story.seen.push(FIRST_VISIT);
  keepBox("story");
});

// Somebody who played before there was a Story has a room at Mural Park already. It stays there, just as it is.
function hadRoomBefore() {
  const { seen, done, stepName } = boxes.story;
  if (seen.includes(FIRST_VISIT)) return false;
  if (seen.includes("new-story")) return true;             // Xochi told an old friend about the Story
  const hasThings = savings.coins > 0 || savings.owned.length > 0 || Object.keys(loadBest()).length > 0;
  const storyBegan = done.length > 0 || stepName !== "";
  return hasThings && !storyBegan;
}

// ---------- where My room is ----------

// "morgan": the white studio on Morgan Street. "mural": the big room at Mural Park.
// "wall": the same studio, after the wall came. "boxes": moving day.
// From these lamps of the Story on, My room is there.
const ROOM_MOVES = { studio: "morgan", wall: "wall", popups: "boxes", muralpark: "mural" };
const BEHIND_THE_DOOR = ["studioHome:", "room:studioFull"];      // in the chapter "studio" you need the key first. These steps come after it

// Walk along the string of lamps. The last one where you have been says where the room is. "" means: no key yet.
function storyRoom() {
  let room = "", place = "";
  for (const id of LAMPS) {
    room = ROOM_MOVES[id] || room;
    if (wasInLamp(id)) place = room;
  }
  return place === "wall" && TWEAKS.showWall === false ? "morgan" : place;
}

function wasInLamp(id) {
  const { done, lamp, stepName } = boxes.story;
  if (done.includes(id)) return true;
  if (lamp !== id) return false;
  return id === "studio" ? BEHIND_THE_DOOR.includes(stepName) : stepName !== "";
}

// Before the key you see the big room of one day, as always. The key is a surprise.
function homePlace() {
  if (afterHome && Story.now().lamp === "studio") return "morgan";       // the key opened it just now
  if (hadRoomBefore()) return "mural";
  return storyRoom() || "mural";
}

// It is "Our new home" when your Story came to Mural Park. Until then it is one day, so the page says what the button says.
function homeTitle() { return storyRoom() === "mural" ? "Our new home" : "My room"; }

function homeHello() {
  if (bigDayCalls() && (!roomNews.now || roomNews.now.onPaper)) return "The string is full! Open the paper.";
  if (roomNews.now) return roomNews.now.hello;
  const place = homePlace();
  if (place === "morgan") return "Our own room! What should we put here?";
  if (place === "wall" && savings.owned.includes("couch")) return "The couch waits in a box.";
  if (place === "boxes") return "It's all in boxes. Soon!";
  if (place === "mural" && storyRoom() !== "mural" && !loadBest().popups) return "One day we'll need a new home. Let's get it ready!";
  if (homeIsReady() && allLoved()) return isQuiet() ? "Come in. Sit down for a bit." : "Everybody's here!";      // there is nothing left to pick. After a hard chapter nobody cheers
  return savings.owned.length ? "Pick something for the room." : "The room is empty. Your coins can change that!";
}

// ---------- the page ----------

const homeTiles = [];
let afterHome = null;            // the Story opened this room: the last button at the top calls this, once
const homeFrom = { scene: "", level: "", world: null };      // where you came from: Back goes there again. level: it was the won page of this level, and world is that level

// openHome() from a button. In a chapter: openHome(nextStep), then the Story waits until you press "Go on".
function openHome(after) {
  Object.assign(homeFrom, { scene: after ? "" : scene, level: !after && scene === "won" ? LEVELS[levelNumber].id : "" });
  bankCoins(world && scene !== "title" ? world : null);
  Rooms.close();
  if (!after && !homeFrom.level) Story.leave();
  afterHome = after || null;
  clips.near = false;
  if (typeof News !== "undefined" && boxes.story.done.includes("villita")) News.hang(1);      // the poster of chapter 2 is the first frame
  walkIn();
  enterHome();
  showTileThatCalls();
}

// A real walk in: from a button, or home from a class. The Back of a page is not one.
// Does one tile call you? Then it is the first one in the list, so you see it right away, and your coins, too. It stays there until you walk in again.
let firstTile = null;
function walkIn() {
  meetRoomNews();
  justBought.id = null;
  firstTile = tileThatCalls();
}

function itemsInOrder() {
  const isFirst = item => item.id === firstTile;
  return [...Home.ITEMS.filter(isFirst), ...Home.ITEMS.filter(item => !isFirst(item))];
}

// In a very low window even the first tile is below the edge. Then the page is down there already.
// The title at the top is whole or it is gone, never cut in half.
const NAME_SHOWS = 40;           // pixels. So much of a tile, and you can read its name and see it shine
function showTileThatCalls() {
  const page = document.getElementById("home"), tile = document.getElementById("homeList").children[homeTiles.findIndex(tile => tile.calls)];
  if (!tile) return;
  page.scrollTop = 0;
  if (tile.getBoundingClientRect().top + NAME_SHOWS <= page.clientHeight) return;
  const underTheTitle = document.getElementById("homeTop").offsetTop;      // so far down, the picture of the room is the first thing on the page
  tile.scrollIntoView({ block: "nearest" });
  page.scrollTop = Math.max(page.scrollTop, underTheTitle);
}

function enterHome() {
  Object.assign(justBought, { id: null, pointing: null });
  countClasses();
  document.querySelector("#home h2").textContent = homeTitle();
  makeStickersButton();
  document.getElementById("homeMap").hidden = document.getElementById("homeStickers").hidden = Boolean(afterHome);      // in the Story there is one way on
  showHome();
  standAtWall(clips.near);
  setScene("home");
}

// Do you stand at the wall, or in the middle of the room? The words and the last button at the top know it, too.
// near: "clips", "paper", or false for the middle of the room.
const NEAR_WORDS = { clips: "Pick a frame to see the moment again." };
NEAR_WORDS.paper = "A paper with a gold star. It says: you can teach.";

function standAtWall(near) {
  clips.near = near;
  document.querySelector("#home .home").textContent = afterHome && !near ? "Go on" : "Back";
  tellShop(NEAR_WORDS[near] || homeHello());
}

// The Back button of this page. true: it went somewhere. false: there is nothing special, so go to the first screen.
function goBackFromHome() {
  if (scene !== "home") return false;
  const go = clips.near ? () => standAtWall(false) : afterHome || wayBack();
  if (!go) return false;
  if (!clips.near) afterHome = null;
  go();
  return true;
}

// From the won page or from the lamps you go back there. From anywhere else: null.
function wayBack() {
  const { level } = homeFrom;
  if (level) return () => showWonPage(level);
  return homeFrom.scene === "string" ? () => Lamps.open() : null;
}

// The arrow keys walk from button to button, like the stick of a controller. Escape goes back (game.js does that).
function walkWithArrows(event) {
  const way = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.code];
  if (scene !== "home" || !way || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();                                  // the page moves along with the white ring, not by itself
  useTouch(false);
  moveRing(way);
}
addEventListener("DOMContentLoaded", () => addEventListener("keydown", walkWithArrows));      // not earlier: game.js loads last

// Stickers are at the top of the page. Their Back button brings you here again.
// Levels, Stickers and Back hold hands: no room beside the title? Then all three go to the next line.
function makeStickersButton() {
  if (document.getElementById("homeStickers")) return;
  const button = document.createElement("button"), levels = document.getElementById("homeMap"), row = document.createElement("div");
  button.id = "homeStickers";
  button.textContent = "Stickers";
  row.className = "row";
  row.style.flexWrap = "nowrap";
  levels.before(row);
  row.append(levels, button, document.querySelector("#home .home"));
  for (const one of row.children) one.style.paddingInline = "clamp(8px, min(3.4vw, 2.7vh), 20px)";      // a small phone gets smaller buttons
  onClick("homeStickers", () => { Sound.play("select"); showStickers(enterHome); setScene("stickers"); });
}

// ---------- your things on the wall ----------

// The clippings, the paper you signed, and the card of 25. A tap on the clippings or on the paper: you step up to the wall.
// near: what you look at up close. last: the frame a key looked at.
const clips = { near: false, since: 0, finger: null, last: 0, picture: null };
const STEP_UP = 0.3;             // seconds
const CLICK_COMES = 0.5;         // seconds. A click comes right after the finger lets go, never later than this

const hasWall = () => homePlace() !== "boxes";
function clipsHang() { return typeof News !== "undefined" && Boolean(News.look) && boxes.news.hung.length > 0 && hasWall(); }
function paperHangs() { return boxes.story.signature.length > 0 && Boolean((CHAPTERS.graduation || {}).drawPaper) && hasWall(); }
function cardHangs() { return Boolean(TeachCard.has) && TeachCard.has() && hasWall(); }

// Every thing on the wall that you can touch has a see-through button, so a finger, the keys and a controller can all press it.
const WALL_BUTTONS = [
  { id: "homeClips", what: "clips", name: "LSP in the news", there: clipsHang, press: pressClips },
  { id: "homePaper", what: "paper", name: "Your paper", there: paperHangs, press: pressPaper },
  { id: "homeCard", what: "card", name: "Class of 25", there: () => cardHangs() && !afterHome, press: openThreeDoors }      // not while the Story waits for "Go on"
];

function makeWallButton(canvas, thing) {
  const { id, name } = thing;
  const button = document.createElement("button");
  button.id = id;
  button.setAttribute("aria-label", name);
  button.style.cssText = "position: absolute; min-width: 0; min-height: 0; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; transform: none; touch-action: pan-y";
  button.addEventListener("pointerdown", event => { clips.finger = { id: event.pointerId, x: event.clientX, y: event.clientY }; });
  button.addEventListener("pointercancel", () => { clips.finger = null; });      // the finger only moved the page
  canvas.parentElement.append(button);
  onClick(id, () => pressNearest(thing));
  return button;
}

// The finger let go and no click came? Then it slid away from the button, and we forget its spot.
// If we kept it, a key that presses another button later would open what the finger touched.
addEventListener("pointerup", event => {
  const { finger } = clips;
  if (!finger || finger.id !== event.pointerId) return;
  setTimeout(() => { if (clips.finger === finger) clips.finger = null; }, CLICK_COMES * 1000);
}, true);

// It lies on its thing. Up close it is as big as the whole picture. wide and tall are dots of the picture.
function placeWallButton(canvas, wide, tall, thing) {
  const button = document.getElementById(thing.id) || makeWallButton(canvas, thing);
  button.hidden = clips.near ? clips.near !== thing.what : !thing.there();
  if (button.hidden) return;
  const wall = clips.near ? { x: 0, y: 0, wide, tall } : Home.spotOnWall(wide, tall, homePlace(), thing.what), dot = canvas.clientWidth / wide;
  const width = Math.max(44, wall.wide * dot), height = Math.max(44, wall.tall * dot);       // never too small for a finger
  const left = canvas.offsetLeft + canvas.clientLeft + (wall.x + wall.wide / 2) * dot - width / 2;
  const top = canvas.offsetTop + canvas.clientTop + (wall.y + wall.tall / 2) * dot - height / 2;
  const edgeX = canvas.offsetLeft + canvas.clientLeft, edgeY = canvas.offsetTop + canvas.clientTop, inside = (at, from, long) => Math.max(from, Math.min(from + long, at));
  const where = { left: inside(left, edgeX, canvas.clientWidth - width), top: inside(top, edgeY, canvas.clientHeight - height), width, height }, words = JSON.stringify(where);
  if (button.dataset.where === words) return;               // it lies there already
  button.dataset.where = words;
  for (const side in where) button.style[side] = Math.round(where[side]) + "px";
}

// On a small phone these buttons lie on each other. So a finger opens the thing whose picture is nearest to it.
// A key has no place on the picture. It opens the thing of its own button.
function pressNearest(thing) {
  const { finger } = clips, here = WALL_BUTTONS.filter(one => !document.getElementById(one.id).hidden);
  const nearest = finger && !clips.near ? here.sort((a, b) => fingerAway(finger, a) - fingerAway(finger, b))[0] : thing;
  nearest.press();
  clips.finger = null;
}

// From a finger to the picture of a thing. 0 means: right on it.
function fingerAway(finger, { what }) {
  const canvas = document.getElementById("homePicture"), box = canvas.getBoundingClientRect(), dot = canvas.clientWidth / canvas.width;
  const x = (finger.x - box.left - canvas.clientLeft) / dot, y = (finger.y - box.top - canvas.clientTop) / dot;
  const wall = Home.spotOnWall(canvas.width, canvas.height, homePlace(), what);
  return Math.hypot(Math.max(wall.x - x, 0, x - wall.x - wall.wide), Math.max(wall.y - y, 0, y - wall.y - wall.tall));
}

// A very quick second tap still belongs to the first one. It does not count yet.
const stillWalking = () => clips.near && clock - clips.since < STEP_UP + 0.1;

function pressPaper() {
  if (stillWalking()) return;
  Sound.play("select");
  if (clips.near) standAtWall(false); else stepUp("paper");
}

function pressClips() {
  if (stillWalking()) return;
  const { finger } = clips;
  clips.finger = null;
  Sound.play("select");
  if (!clips.near) return stepUp("clips");
  const number = finger ? frameUnder(finger) : nextFrame();
  if (!number) return standAtWall(false);                    // no frame there? Then you step back
  clips.last = number;
  News.look(number, backToMyRoom);
}

// You were somewhere else for a moment, and My room is still as it was.
function backToMyRoom() {
  Sound.place(null);
  Sound.music("title");
  enterHome();
}

// From here you go to a class, like the week on the paper. The Story waits, and so does the won page you came from.
// home: so the Pause page knows the way back, and a hard chapter of the Story has no say in this class (plugs.js).
function goToClass(id) {
  homeFrom.world = world;
  startRoom(id, backFromClass, { home: true });
}

// And you come home again. That is a real walk in, so something new may wait for you.
function backFromClass() {
  bankCoins(world);
  Rooms.close();
  if (homeFrom.level) world = homeFrom.world;
  clips.near = false;
  walkIn();
  backToMyRoom();
  showTileThatCalls();
}

// Your card: a park, a school gym or a library room. cards.js does the rest, and then you are back here.
function openThreeDoors() {
  Sound.play("select");
  TeachCard.open(() => { Sound.place(null); Sound.music("title"); openHome(); });
}

function stepUp(what) {
  const canvas = document.getElementById("homePicture"), copy = document.createElement("canvas");
  Object.assign(copy, { width: canvas.width, height: canvas.height });
  copy.getContext("2d").drawImage(canvas, 0, 0);
  Object.assign(clips, { since: clock, last: 0, picture: copy });
  standAtWall(what);
}

// ---------- what the classes and the training put into the room ----------

// 200 hours of training are twenty candles. After the chapter training twelve of them burn, and the last lesson lights the rest.
const FIRST_CANDLES = 12, ALL_CANDLES = 20;

function candlesLit() {
  const { done, lamp, step, signature } = boxes.story, { steps = [] } = CHAPTERS.graduation || {};
  const lesson = steps.findIndex(([kind, id]) => kind === "room" && id === "gradLesson");
  if (done.includes("graduation") || signature.length > 0 || lamp === "graduation" && step > lesson) return ALL_CANDLES;
  return done.includes("training") ? FIRST_CANDLES : 0;
}

// How many classes did you lead? Is it more than last time? Then the new pair of shoes hops into the cubbies.
const classes = { led: null, since: -99 };

function countClasses() {
  const now = TeachCard.count ? TeachCard.count() : boxes.story.stamps;
  if (classes.led !== null && now > classes.led) classes.since = clock;
  classes.led = now;
}

function whatIsYours() {
  return { clips: clipsHang(), paper: paperHangs(), card: cardHangs(), candles: candlesLit(), pairs: classes.led, sinceClass: clock - classes.since, friends: TeachCard.friends ? TeachCard.friends() : [] };
}

// ---------- up close ----------

function frameUnder(finger) {
  const canvas = document.getElementById("homePicture"), box = canvas.getBoundingClientRect();
  return News.frameAt((finger.x - box.left - canvas.clientLeft) / view.scale, (finger.y - box.top - canvas.clientTop) / view.scale);
}

// A key has no place on the picture. So it shows one frame after the other, and then you step back.
function nextFrame() { return [...boxes.news.hung].sort((a, b) => a - b).find(number => number > clips.last); }

// The wall comes closer while the room fades away.
function drawWallPage(brush, wide, tall, sharp) {
  const part = (clock - clips.since) / STEP_UP, wall = Home.spotOnWall(wide, tall, homePlace(), clips.near);
  Home.drawClose(brush, wide, tall, sharp * view.scale, clock, homePlace(), { what: clips.near, candles: candlesLit() });
  if (part >= 1 || calmMotion) clips.picture = null;
  if (!clips.picture || !wall) return;
  const x = wall.x + wall.wide / 2, y = wall.y + wall.tall / 2, grow = 1 + part * 2;
  brush.save();
  brush.globalAlpha = 1 - part;
  brush.translate(x, y);
  brush.scale(grow, grow);
  brush.drawImage(clips.picture, -x, -y);
  brush.restore();
}

// A thing that is Loved still does what it did when it was new. So its tile tells both. The water and the desk are not here: their line in grown.js says it all.
const BOTH_GIFTS = {
  shoes: "You run faster, start and stop in a blink.",
  plants: "You float longer and can turn in the air.",
  floor: "You jump higher. Your drill shakes the floor.",
  couch: "You stay safe longer, and your first fall costs no heart.",
  letters: "A lantern gives you a heart and wakes up people.",
  board: TWEAKS.mascotName + " shows you hidden mats and who still sleeps."
};

// What is on a tile, and how it looks. Yellow ("mine") is always yours, even when you can not pay the next step. Gray ("notYet") is not yours, and costs more than you have.
// step: what this thing can get next. "grows" and "tooFew" are in grown-paint.js: a lighter yellow, and a pale price.
function tileOf(item) {
  const mine = savings.owned.includes(item.id), step = mine ? stepOnTile(item) : null;
  if (!mine) return { look: canBuy(item) ? "" : "notYet", gives: item.gives, price: item.cost + " coins" };
  if (step) return { look: "mine grows" + (savings.coins >= step.cost ? "" : " tooFew"), gives: "Next: " + step.gives, price: step.cost + " coins", step };
  const loved = typeof Grown !== "undefined" && Grown.levelOf(item.id) === 2;
  const gives = loved ? BOTH_GIFTS[item.id] || GROWN[item.id].gives : item.gives;
  return { look: "mine", gives, price: homePlace() === "boxes" ? "" : loved || allLoved() ? "Everybody loves it!" : "In the room" };      // the speakers and the mirrors can not grow. They say it when all the others do
}

// Do the three bulbs on the paper with the week call you? Then the big day comes first, and no tile calls (weekbigday.js).
function bigDayCalls() { return typeof Weeks !== "undefined" && Boolean(Weeks.bigDay) && Weeks.bigDay.calls(); }

// Only one tile calls you: the next thing you can pay. None does it in a visit of the Story, after a hard chapter, when something else is new in the room, or when a big day waits.
function tileThatCalls() {
  const otherNews = roomNews.now && roomNews.now.id !== "loved";
  const item = afterHome || isQuiet() || otherNews || bigDayCalls() ? null : nextToLove();
  return item && stepOnTile(item) ? item.id : null;
}

// Is the white ring of the keys and the controller on this tile? A very old iPhone does not know the question. Then there is no ring.
function hasRing(tile) {
  try { return tile.matches(":focus-visible"); } catch (error) { return false; }
}

function showHome() {
  const list = document.getElementById("homeList"), calls = tileThatCalls();
  const ring = [...list.children].findIndex(hasRing);      // on which tile is it?
  list.textContent = "";
  homeTiles.length = 0;
  for (const id of ["homeCoins", "homePurse"]) document.getElementById(id).textContent = savings.coins + (savings.coins === 1 ? " coin" : " coins");
  for (const item of itemsInOrder()) {
    const button = document.createElement("button"), picture = document.createElement("canvas"), { look, step, ...text } = tileOf(item);
    const words = document.createElement("span"), name = document.createElement("b"), gives = document.createElement("small"), price = document.createElement("em");
    picture.width = picture.height = 160;
    name.textContent = item.name;
    gives.textContent = text.gives;
    price.textContent = text.price;
    words.append(name, gives, price);
    button.append(picture, words);
    button.className = look + (calls === item.id ? " calls" : "");
    button.onclick = () => isSecondTap(item) ? null : step ? love(item, step) : buy(item);
    for (const event of ["pointerenter", "focus"]) button.addEventListener(event, () => { justBought.pointing = item.id; });
    list.append(button);
    homeTiles.push({ item, brush: picture.getContext("2d"), step, calls: calls === item.id, still: Boolean(calls) && calls !== item.id });
  }
  if (ring >= 0) list.children[ring].focus({ focusVisible: true, preventScroll: true });      // all tiles are new, and the ring is where it was
}

function drawHomePage() {
  const canvas = document.getElementById("homePicture"), box = canvas.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
  const wide = Math.round(box.width * sharp), tall = Math.round(box.height * sharp);
  if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
  const brush = canvas.getContext("2d");
  for (const thing of WALL_BUTTONS) placeWallButton(canvas, wide, tall, thing);
  if (clips.near) drawWallPage(brush, wide, tall, sharp);
  else Home.draw(brush, wide, tall, savings.owned, clock, { newest: justBought.id, since: clock - justBought.at, pointing: justBought.pointing, place: homePlace(), yours: whatIsYours() });
  homeTiles.forEach((tile, number) => {
    if (Math.floor(clock * 30) % homeTiles.length !== number && tile.painted && !tile.calls) return;       // one at a time is enough. The one that calls you is painted every time
    tile.painted = true;
    drawTile(tile);
  });
}

// Does one tile call you? Then all the others hold still, at a moment when nothing on them jumps or rings.
const HOLD_STILL = 2.62;

// Every tile shows the thing as you have it. Only the one that calls you hops, and shows the new pieces that it can get.
function drawTile({ item, brush, calls, still }) {
  const loved = typeof Grown !== "undefined" && Grown.levelOf(item.id) === 2;
  const { pieces, up } = calls ? Grown.comeAndGo(clock) : { pieces: loved ? 1 : 0, up: 0 };      // pieces: how big the new ones are, from 0 to 1
  brush.clearRect(0, 0, 160, 160);
  Home.drawItem(brush, item.id, 80, 148, 142, still ? HOLD_STILL : clock, pieces);
  if (calls) brush.canvas.style.translate = "0 " + -up + "px";
}

// How many things could you buy right now?
function shopNews() { return Home.ITEMS.filter(canBuy).length; }

// In the last level, the things you bought are really there.
GADGETS.homeThing = {
  layer: "back",
  update() {},
  draw(ctx, g, t) { if (onScreen(g.x, 160)) Home.drawItem(ctx, g.id, g.x, g.y - 2, null, t); }
};

function addHomeThings(world, level) {
  if (level.id !== "muralpark") return;
  savings.owned.forEach((id, i) => {
    Home.drawItem(ctx, id, -9999, 0, null);                // once, far outside of the picture: then it is painted already, and nothing has to wait for it while you run
    const goal = 900 + i * (world.bell.x - 1800) / Home.ITEMS.length;
    for (let away = 0; away < 2400; away += 50) {
      const x = goal + (away % 100 ? -away : away), y = x < 500 || x > world.bell.x - 560 ? null : claim(world, x, 66, 12);
      if (y === null) continue;
      world.gadgets.push({ kind: "homeThing", id, x, y, homeX: x, homeY: y, clock: 0 });
      return;
    }
  });
}
