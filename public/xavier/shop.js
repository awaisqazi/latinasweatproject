// ============================================================
//  SHOP: coins furnish the new home at Mural Park.
//  Everything you buy shows up in the room and gives you a power.
//  The list of things, with prices and powers, is in home.js.
// ============================================================

// ---------- remembering things in this browser ----------

// Some browsers block saving. The game still works without it.
function readSaved(name) {
  try { return localStorage.getItem(name); } catch (error) { return null; }
}
function writeSaved(name, value) {
  try { localStorage.setItem(name, value); } catch (error) { /* that's ok */ }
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
function payCoins(howMany) {
  lookInPurse();
  if (!(howMany >= 0) || savings.coins < howMany) return false;
  savings.coins -= howMany;
  keepSavings();
  return true;
}

// Moves new coins from the level into your savings. It remembers what it moved, so nothing counts twice.
function bankCoins(world) {
  if (!world || (world.extra && !world.keepsCoins)) return;
  lookInPurse();
  savings.coins += world.coinCount - (world.banked || 0);
  world.banked = world.coinCount;
  keepSavings();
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

// homePower("jump") is 1.06 with the cork floor, and 0 without it.
function homePower(name) { return homePowers[name] || 0; }

function startHearts() { return TWEAKS.hearts + homePower("hearts"); }

// ---------- buying ----------

const justBought = { id: null, at: 0, pointing: null };

function canBuy(item) { return !savings.owned.includes(item.id) && savings.coins >= item.cost; }

function buy(item) {
  if (savings.owned.includes(item.id)) return Sound.play("tick");
  if (!payCoins(item.cost)) { Sound.play("nocoins"); return tellShop("You need " + (item.cost - savings.coins) + " more coins for that."); }
  savings.owned.push(item.id);
  keepSavings();
  homePowers = addUpPowers();
  Object.assign(justBought, { id: item.id, at: clock });
  Sound.play("buy");
  showHome();
  const done = savings.owned.length === Home.ITEMS.length;
  tellShop(done ? "The home is ready. Everybody's here!" : item.name + "! " + item.gives);
  document.getElementById("homePicture").scrollIntoView({ block: "nearest", behavior: calmMotion ? "auto" : "smooth" });
}

function tellShop(words) { document.getElementById("homeWords").textContent = words; }

// ---------- the page ----------

const homeTiles = [];

let afterHome = null;             // where Back goes, when it is not the first screen

// openHome(after): the Story waits while you look at your room, and Back calls after().
function openHome(after = null) {
  afterHome = after;
  bankCoins(world && scene !== "title" ? world : null);
  Rooms.close();
  if (!after) Story.leave();
  document.querySelector("#home h2").textContent = Story.isLit("muralpark") ? "Our new home" : "My room";
  Object.assign(justBought, { id: null, pointing: null });
  showHome();
  tellShop(!loadBest().popups ? "One day we'll need a new home. Let's get it ready!" : savings.owned.length ? "Pick something for the room." : "The room is empty. Your coins can change that!");
  setScene("home");
}

function leaveHome() { if (afterHome) afterHome(); else goToTitle(); }

function showHome() {
  const list = document.getElementById("homeList");
  list.textContent = "";
  homeTiles.length = 0;
  document.getElementById("homeCoins").textContent = savings.coins + (savings.coins === 1 ? " coin" : " coins");
  for (const item of Home.ITEMS) {
    const mine = savings.owned.includes(item.id), button = document.createElement("button"), picture = document.createElement("canvas");
    const words = document.createElement("span"), name = document.createElement("b"), gives = document.createElement("small"), price = document.createElement("em");
    picture.width = picture.height = 160;
    name.textContent = item.name;
    gives.textContent = item.gives;
    price.textContent = mine ? "In the room" : item.cost + " coins";
    words.append(name, gives, price);
    button.append(picture, words);
    button.className = mine ? "mine" : canBuy(item) ? "" : "notYet";
    button.onclick = () => buy(item);
    for (const event of ["pointerenter", "focus"]) button.addEventListener(event, () => { justBought.pointing = item.id; });
    list.append(button);
    homeTiles.push({ item, brush: picture.getContext("2d") });
  }
}

function drawHomePage() {
  const canvas = document.getElementById("homePicture"), box = canvas.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
  const wide = Math.round(box.width * sharp), tall = Math.round(box.height * sharp);
  if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
  const brush = canvas.getContext("2d");
  Home.draw(brush, wide, tall, savings.owned, clock, { newest: justBought.id, since: clock - justBought.at, pointing: justBought.pointing });
  homeTiles.forEach((tile, number) => {
    if (Math.floor(clock * 30) % homeTiles.length !== number && tile.painted) return;       // one at a time is enough
    tile.painted = true;
    tile.brush.clearRect(0, 0, 160, 160);
    Home.drawItem(tile.brush, tile.item.id, 80, 148, 142, clock);
  });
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
    const goal = 900 + i * (world.bell.x - 1800) / Home.ITEMS.length;
    for (let away = 0; away < 2400; away += 50) {
      const x = goal + (away % 100 ? -away : away), y = x < 500 || x > world.bell.x - 560 ? null : claim(world, x, 66, 12);
      if (y === null) continue;
      world.gadgets.push({ kind: "homeThing", id, x, y, homeX: x, homeY: y, clock: 0 });
      return;
    }
  });
}
