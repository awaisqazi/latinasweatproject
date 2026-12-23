// ============================================================
//  SAVES: small boxes that remember things on this phone.
//  A box keeps what is good and throws away what is broken.
//
//  boxes.fall.hat = "cat";      change something in a box
//  keepBox("fall");             and save it
// ============================================================

// What a fresh box looks like. "story" is saved as "brinco-story", and so on.
const BOX_KEYS = {
  story:  { me: "", lamp: "opening", step: 0, stepName: "", waits: {}, done: [], seen: [], teams: [], stamps: 0, stampKinds: "", sentences: {}, signature: [] },
  class:  { friends: [] },
  carry:  { owned: [], bag: [], van: [], outfit: "", color: 0 },
  fall:   { tune: [], hat: "", carried: false, chipped: 0 },
  news:   { hung: [] },
  gentle: { on: false },
  maybe:  { door: "", lines: [], pictures: 0 },
  quick:  { who: "", where: "", how: "play", second: "" }
};

// Lists that only ever grow. Two open tabs put them together, so nothing gets lost.
const BOX_JOINS = ["done", "seen", "hung"];
// Boxes of later parts say it themselves, key by key: BOX_GROWS.mats = { best: largerOnes, knows: bothLists }. See addBox.
const BOX_GROWS = {};
// These are one thing, the bookmark. They always come from the same tab.
// waits: you tapped a lamp far ahead. So your old place { lamp, step, stepName } waits here until that lamp is done.
const BOOKMARK = ["lamp", "step", "stepName", "waits"];
let markFromOtherTab = false;            // true: the bookmark in the box comes from another open tab. story.js looks at it before it writes its own

const MOST_FRIENDS = 24, MOST_STAMPS = 25, MOST_NEWS = 13, MOST_POCKETS = 2, MOST_SEATS = 4, MOST_GIVEN = 50;
const SENTENCES = ["neighbor", "teacher", "immigrant", "city", "shy", "jump", "me"];      // how "This class is for..." can end. Every person you make has their own
const READY_TUNE = [{ long: false, pitch: 1 }, { long: true, pitch: 3 }, { long: false, pitch: 1 }];      // short, long, short: your tune until you make one

// ---------- is it good? ----------

const isId = one => typeof one === "string" && one !== "";
const isPart = one => Number.isFinite(one) && one >= 0 && one <= 1;
const isDot = one => Array.isArray(one) && isPart(one[0]) && isPart(one[1]);
const isNote = one => kindOf(one) === "box" && typeof one.long === "boolean" && [0, 1, 2, 3, 4].includes(one.pitch);
const isFriend = one => kindOf(one) === "box" && ["style", "cut", "top", "bottom", "legs", "skin", "hair", "hairdo"].every(key => isId(one[key])) && Number.isFinite(one.size);
const once = list => [...new Set(list)];
const wholeNumber = (number, most) => Number.isInteger(number) ? Math.max(0, Math.min(most, number)) : 0;
// Lines you drew are dots with a null between two lines.
const goodLines = (list, most) => list.filter(one => one === null || isDot(one)).slice(0, most);

// More checks for one box: (box) => box. They run when the page opens, and once more when all files are there.
const BOX_TIDY = {
  story(box) {
    box.done = once(box.done).filter(id => typeof LAMPS === "undefined" ? isId(id) : LAMPS.includes(id));      // only lamps that exist
    box.seen = once(box.seen).filter(isId);
    box.teams = once(box.teams).filter(isId);
    box.step = wholeNumber(box.step, 999);
    box.waits = isId(box.waits.lamp) ? { lamp: box.waits.lamp, step: wholeNumber(box.waits.step, 999), stepName: isId(box.waits.stepName) ? box.waits.stepName : "" } : {};
    box.stamps = wholeNumber(box.stamps, MOST_STAMPS);
    box.stampKinds = box.stampKinds.replace(/[^tbks]/g, "s").slice(0, MOST_STAMPS);      // one letter for each stamp: which picture is on it (cards.js)
    box.sentences = Object.fromEntries(Object.entries(box.sentences).filter(([who, ending]) => SENTENCES.includes(ending)));
    box.signature = goodLines(box.signature, 200);
    return box;
  },
  class(box) {
    box.friends = box.friends.filter(isFriend).slice(0, MOST_FRIENDS).map(({ colors, ...look }) => look);      // colors is only a memory of People.draw
    return box;
  },
  carry(box) {
    // Is it packed but not yours? Then it goes back. A thing nobody knows may come from a newer game, so it stays.
    const mayCome = id => {
      const thing = typeof CARRY === "undefined" ? null : CARRY.find(one => one.id === id);
      return isId(id) && (!thing || thing.given || thing.lent || box.owned.includes(id));
    };
    box.owned = once(box.owned).filter(isId);
    box.bag = once(box.bag).filter(mayCome).slice(0, MOST_POCKETS);
    box.van = once(box.van).filter(mayCome).slice(0, MOST_SEATS);
    box.color = wholeNumber(box.color, 99);      // which color her outfit has. carry.js knows how many there are
    return box;
  },
  fall(box) {
    box.tune = box.tune.filter(isNote).slice(0, 5);
    if (box.tune.length < 3) box.tune = READY_TUNE.map(note => ({ ...note }));
    box.chipped = wholeNumber(box.chipped, MOST_GIVEN);      // the coins you gave at the cart, only so that it stops at 50
    return box;
  },
  news(box) {
    box.hung = once(box.hung).filter(number => Number.isInteger(number) && number >= 1 && number <= MOST_NEWS);
    return box;
  },
  maybe(box) {
    box.lines = goodLines(box.lines, 600);
    box.pictures = wholeNumber(box.pictures, 3);
    return box;
  },
  quick(box) {
    if (!["play", "practice", "turns"].includes(box.how)) box.how = "play";
    return box;
  }
};

// ---------- opening the boxes ----------

const boxes = {}, boxTexts = {};         // boxTexts: how each box looked in the browser when we last saw it
for (const name in BOX_KEYS) boxes[name] = openBox(name);
addEventListener("DOMContentLoaded", () => { for (const name in BOX_TIDY) BOX_TIDY[name](boxes[name]); });

// A new part brings its own box:   addBox("mats", { best: {}, knows: [] }, box => box, { best: largerOnes, knows: bothLists });
//   fresh   what an empty box looks like          tidy    throws broken things away. A thing it only does not know stays
//   grows   how two open tabs put a key together. Before a number grows: hearBox("mats"), then add, then keepBox("mats")
function addBox(name, fresh, tidy, grows = {}) {
  if (BOX_KEYS[name]) return console.warn("There are two boxes called", name);
  BOX_KEYS[name] = fresh;
  BOX_GROWS[name] = grows;
  if (tidy) BOX_TIDY[name] = tidy;
  boxes[name] = openBox(name);
}

// What one tab has and what the other one has, together. Nothing ever gets less.
function bothLists(theirs, mine) { return once([...theirs, ...mine]); }
function largerOnes(theirs, mine) {
  const larger = (a, b) => Math.max(Number(a) || 0, Number(b) || 0);
  if (kindOf(mine) !== "box") return larger(theirs, mine);
  return Object.fromEntries(Object.keys({ ...theirs, ...mine }).map(key => [key, larger(theirs[key], mine[key])]));
}

function openBox(name) {
  boxTexts[name] = readSaved("brinco-" + name);
  return tidyBox(name, readBox(boxTexts[name]));
}

function readBox(text) {
  try { return JSON.parse(text); } catch (error) { return null; }      // broken? Then it starts fresh
}

function tidyBox(name, saved) {
  const fresh = JSON.parse(JSON.stringify(BOX_KEYS[name])), box = { ...fresh };
  if (kindOf(saved) === "box") {
    Object.assign(box, saved, fresh);                      // things from a newer game stay in the box
    for (const key in fresh) if (kindOf(saved[key]) === kindOf(fresh[key])) box[key] = saved[key];
  }
  return BOX_TIDY[name] ? BOX_TIDY[name](box) : box;
}

function kindOf(thing) {
  if (Array.isArray(thing)) return "list";
  if (thing === null || thing === undefined || Number.isNaN(thing)) return "nothing";
  return typeof thing === "object" ? "box" : typeof thing;
}

// ---------- saving ----------

// Gives back false when the browser can't save. Then the box lives until you close the page.
// keepBox("maybe", { empty: ["lines"] }) empties a list on purpose, also when another tab has something in it.
function keepBox(name, { empty = [] } = {}) {
  const box = boxes[name], text = readSaved("brinco-" + name);
  for (const key of empty) box[key] = JSON.parse(JSON.stringify(BOX_KEYS[name][key]));
  if (text && text !== boxTexts[name]) joinBox(name, text, empty);
  try { localStorage.setItem("brinco-" + name, JSON.stringify(box)); } catch (error) { return false; }
  boxTexts[name] = JSON.stringify(box);
  return true;
}

// Another tab saved this box, too. What you changed here is yours. The rest comes from there, and lists that only grow are put together.
function joinBox(name, text, empty) {
  const box = boxes[name], theirs = tidyBox(name, readBox(text)), before = tidyBox(name, readBox(boxTexts[name]));
  const changed = key => JSON.stringify(box[key]) !== JSON.stringify(before[key]), newMark = BOOKMARK.some(changed);
  if (name === "story" && !newMark && BOOKMARK.some(key => JSON.stringify(theirs[key]) !== JSON.stringify(box[key]))) markFromOtherTab = true;
  for (const key in theirs) {
    if (empty.includes(key)) continue;
    const grow = (BOX_GROWS[name] || {})[key];
    if (grow) box[key] = grow(theirs[key], box[key]);
    else if (BOX_JOINS.includes(key) && Array.isArray(theirs[key]) && Array.isArray(box[key])) box[key] = once([...theirs[key], ...box[key]]);
    else if (!(BOOKMARK.includes(key) ? newMark : changed(key))) box[key] = theirs[key];
  }
}

// Did another tab save this box since we last looked? Then its news comes in here.
function hearBox(name, text = readSaved("brinco-" + name)) {
  if (!text || text === boxTexts[name]) return;
  joinBox(name, text, []);
  boxTexts[name] = text;
}

// Two open tabs: when the other one saves something, this one hears about it.
addEventListener("storage", event => {
  const name = String(event.key).replace("brinco-", "");
  if (BOX_KEYS[name] && event.key === "brinco-" + name && event.newValue) hearBox(name, event.newValue);
  if (event.key === "brinco-home" && typeof lookInPurse === "function") lookInPurse();
});
