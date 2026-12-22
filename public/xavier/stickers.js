// ============================================================
//  STICKERS: little prizes for doing cool things.
//  Add your own! "won" is checked when you finish a level.
//  "now" is checked while you play. Give back true to win it.
//  tally counts things during one level: bops, crates, bopsInARow, powers, hits
// ============================================================

const STICKERS = [
  { id: "warmed-up",    name: "Warmed up",       how: "Finish the warm-up",                    won: w => w.warmup },
  { id: "first-bell",   name: "First bell",      how: "Finish any level",                      won: () => true },
  { id: "story",        name: "Story time",      how: "Finish all nine story levels",           won: () => storyDone() === 9 },
  { id: "first-mat",    name: "Mat finder",      how: "Find a hidden yoga mat or marble",      now: w => w.marbleCount > 0 },
  { id: "all-mats",     name: "Roll call",       how: "Find all 3 treasures in one level",     won: w => w.marbleCount === 3 },
  { id: "full-room",    name: "Full class",      how: "Find all 27 yoga mats",                 won: () => matsFound().length === 27 },
  { id: "coins-100",    name: "Pocket jingle",   how: "Hold 100 coins in one level",           now: w => w.coinCount >= 100 },
  { id: "no-ouch",      name: "Smooth moves",    how: "Finish a level without an ouch",        won: w => w.tally.hits === 0 },
  { id: "speedy",       name: "Zoom",            how: "Finish a level in under 50 seconds",    won: w => w.time < 50 },
  { id: "bop-3",        name: "Bop bop bop",     how: "Bop 3 baddies without landing",         now: w => w.tally.bopsInARow >= 3 },
  { id: "crates-10",    name: "Unpacker",        how: "Break 10 crates in one level",          now: w => w.tally.crates >= 10 },
  { id: "powers-3",     name: "Powered up",      how: "Use 3 power-ups in one level",          now: w => w.tally.powers >= 3 },
  { id: "peaceful",     name: "Peaceful",        how: "Finish without bopping anybody",        won: w => w.tally.bops === 0 },
  { id: "super-fast",   name: "Whoosh",          how: "Go faster than 1000",                   now: (w, h) => Math.abs(h.vx) > 1000 },
  { id: "sky-high",     name: "Sky high",        how: "Get 420 above your last safe step",     now: (w, h) => h.safeY - h.y > 420 },
  { id: "big-breath",   name: "Big breath",      how: "Stand still with a group and breathe",  now: w => w.breaths > 0 },
  { id: "deep-calm",    name: "Deep calm",       how: "Breathe with 4 groups in one level",    now: w => w.breaths >= 4 },
  { id: "everybody",    name: "Everybody up",    how: "Wake up everybody in one level",        won: w => everybodyJoined(w) },
  { id: "furnished",    name: "Welcome home",    how: "Put all ten things in My room",    won: () => savings.owned.length >= Home.ITEMS.length },
  { id: "new-friend",   name: "New friend",      how: "Finish a level as somebody new",         won: () => !Story.isOn() && chosenHero.id !== FIRST_HERO },
  { id: "my-own",       name: "I made this",     how: "Finish a level as a hero you drew",     won: () => heroNow().me || !heroNow().preset && heroNow().kind !== "top" }
];

function stickersWon() {
  const saved = readThing("brinco-stickers");
  return Array.isArray(saved) ? [...new Set(saved)].filter(id => typeof id === "string") : [];
}

function giveSticker(sticker) {
  writeSaved("brinco-stickers", JSON.stringify([...stickersWon(), sticker.id]));
  Sound.play("sticker");
  toast("New sticker: " + sticker.name + "!");
}

// when = "now" or "won"
function checkStickers(when, world, h) {
  if (world.extra || world.room || world.practice) return;                                 // chapters of the Story are not a race for stickers
  const have = world.stickersHave || (world.stickersHave = stickersWon());
  for (const sticker of STICKERS) {
    if (world.warmup && sticker.id !== "warmed-up") continue;            // the warm-up is only practice
    if (!sticker[when] || have.includes(sticker.id) || !sticker[when](world, h)) continue;
    have.push(sticker.id);
    giveSticker(sticker);
  }
}

const STICKER_COLORS = ["#ff5d8f", "#ffd23f", "#17b890", "#4cc9f0", "#ff8c42", "#8f5bd6"];

// after: where the Back button of this page goes. Without it, it goes to the first screen.
let afterStickers = null;

function goBackFromStickers() {
  if (scene !== "stickers" || !afterStickers) return false;
  const go = afterStickers;
  afterStickers = null;
  go();
  return true;
}

function showStickers(after) {
  afterStickers = after || null;
  const have = stickersWon(), box = document.getElementById("stickerList");
  box.textContent = "";
  document.getElementById("stickerCount").textContent = have.length + " of " + STICKERS.length + " so far. " + matsFound().length + " of 27 yoga mats found.";
  STICKERS.forEach((sticker, number) => {
    const item = document.createElement("div"), picture = document.createElement("canvas"), words = document.createElement("p");
    const name = document.createElement("b"), got = have.includes(sticker.id);
    picture.width = picture.height = 120;
    drawSticker(picture.getContext("2d"), number, got);
    name.textContent = sticker.name;
    words.append(name, document.createElement("br"), sticker.how);
    item.className = got ? "got" : "";
    item.append(picture, words);
    box.append(item);
  });
}

// A puffy flower shape with a star in the middle.
function drawSticker(ctx, number, got) {
  ctx.translate(60, 60);
  ctx.rotate(number * 0.4);
  ctx.beginPath();
  const petals = 6 + number % 4;
  for (let i = 0; i <= 80; i++) {
    const turn = i / 80 * Math.PI * 2, far = 44 + Math.cos(turn * petals) * 8;
    ctx.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
  }
  ctx.closePath();
  ctx.fillStyle = got ? STICKER_COLORS[number % 6] : "rgba(255,244,225,.14)";
  ctx.strokeStyle = got ? "#fff" : "rgba(255,244,225,.4)";
  ctx.lineWidth = 7;
  ctx.fill();
  ctx.stroke();
  if (!got) return;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const turn = i * Math.PI / 5, far = i % 2 ? 11 : 25;
    ctx.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
  }
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();
}
