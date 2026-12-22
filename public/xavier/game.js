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

let scene = "title";     // title, map, heroes, maker, naming, stickers, home, card, play, pause, won, over
let levelNumber = 0;
let world = null;
let hero = null;
let clock = 0;           // seconds since the page opened
let leftover = 0;

// Story levels first, in order. Then Toy Town.
LEVELS.sort((a, b) => (a.order || 99) - (b.order || 99));
for (const level of LEVELS) level.id = level.id || level.theme;

// ---------- starting a level ----------

function startLevel(number) {
  bankCoins(world);                                     // coins from the level before are safe
  levelNumber = number;
  const level = LEVELS[number];
  world = new Track();
  level.build(world);
  if (!world.bell) world.goal(200);
  world.finish();
  document.body.classList.toggle("warmup", Boolean(level.warmup));
  Object.assign(world, {
    id: level.id, warmup: Boolean(level.warmup), theme: level.theme, name: level.name, music: level.music || level.theme,
    hearts: startHearts(), coinCount: 0, marbleCount: 0, falls: [],
    looseCoins: [], sparkles: [], words: [],
    time: 0, shake: 0, freeze: 0, won: false, wonFor: 0, checkpoint: null,
    tally: { bops: 0, bopsInARow: 0, crates: 0, powers: 0, hits: 0 }
  });
  for (const p of world.platforms) p.dx = p.dy = 0;
  addFriends(world, level, chosenHero.id);
  addMoments(world, level);                             // first the big things, then the small ones, then the people
  addHomeThings(world, level);
  addLife(world, level);
  addCrowd(world, level);
  hero = newHero(120, groundAt(world, 120), chosenHero.stats);
  meetBuddy(world, hero);
  resetCoach();
  snapCamera();
  updateThings(world, hero, 0);                         // everything takes its place before the first picture
  Sound.music(world.music);
  Sound.place(level.order ? level.id : null);
  shareLight();
  const page = BOOK[level.id];
  if (level.warmup) return showPages(newThumbs() ? [{ ...page.pages[0], words: NEW_THUMBS }] : page.pages, startWarmup);
  if (page) return showPages(loadBest()[level.id] ? page.pages.slice(-1) : page.pages, () => setScene("play"));
  say(world, 330, 230, level.name);
  setScene("play");
}

// ---------- the pages of the storybook ----------

const cardBrush = document.getElementById("cardPicture").getContext("2d");
const book = { pages: [], now: 0, since: 0, after: null };

function showPages(pages, after) {
  Object.assign(book, { pages, now: 0, after });
  const level = LEVELS[levelNumber];
  document.getElementById("cardYear").textContent = level.year || "";
  document.getElementById("cardName").textContent = level.name;
  document.getElementById("cardSkip").hidden = pages.length < 2 && !level.warmup;
  document.getElementById("cardSkip").textContent = level.warmup && !newThumbs() ? "I know the moves" : level.warmup ? "Not now" : "Skip";
  showPage();
  setScene("card");
}

function showPage() {
  book.since = clock;
  const last = book.now === book.pages.length - 1;
  document.getElementById("cardText").textContent = book.pages[book.now].words;
  document.getElementById("cardGo").textContent = !last ? "Next" : world.won ? "The end" : "Let's go";
  document.getElementById("cardDots").textContent = book.pages.length > 1 ? "Page " + (book.now + 1) + " of " + book.pages.length : "";
}

function nextPage() {
  Sound.play("paper");
  if (book.now === book.pages.length - 1) return closeBook();
  book.now++;
  showPage();
}

function closeBook() {
  const after = book.after;
  book.after = null;
  if (after) after();
  if (quickTip && scene === "play") { quickTip = false; toast("Slide to run. Tap to jump!"); }
}

// The music and the sounds of the place grow with Xochi's light.
function shareLight() {
  if (CROWDS[world.id]) Sound.setLight(buddyLight(world));
}

function keepGoing() {
  const spot = world.checkpoint || { x: 120, y: groundAt(world, 120) };
  Powers.stop(world, hero);
  hero = newHero(spot.x, spot.y, chosenHero.stats);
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
  if (world.freeze > 0) { world.freeze -= dt; return; }
  updateThings(world, hero, dt);
  updateHero(hero, world, keys, dt);
  updateCrowd(world, hero, dt);
  updateBuddy(world, hero, dt);
  updateCoach(world, hero, dt);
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
    if (world.wonFor > party) levelDone();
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
  Sound.music(null);
  Sound.play("gameover");
  setScene("over");
}

function levelDone() {
  Sound.play("win");
  if (everybodyJoined(world)) world.coinCount += FULL_ROOM_COINS;
  const best = saveBest(world), level = LEVELS[levelNumber], ending = (BOOK[level.id] || {}).ending;
  bankCoins(world);
  checkStickers("won", world, hero);
  if (level.warmup) thumbsLearned();
  if (level.warmup) return storyDone() === 9 ? goToMap() : startLevel(nextNewLevel());      // warm? Then on with the story
  fillWonPage(level, best);
  if (ending) showPages(ending, () => setScene("won"));
  else setScene("won");
}

const FULL_ROOM_COINS = 25;                                // a thank-you for waking up everybody
function everybodyJoined(world) { return world.folks > 0 && world.awake === world.folks; }

function fillWonPage(level, best) {
  const words = (id, text) => { document.getElementById(id).textContent = text; };
  document.getElementById("nextLevel").classList.toggle("main", level.order !== 9);       // after the story, go and see the new home
  document.getElementById("wonHome").classList.toggle("main", level.order === 9);
  words("wonTitle", level.ending || world.name + " complete!");
  words("wonCoins", world.coinCount + (world.coinCount === 1 ? " coin" : " coins"));
  words("wonMarbles", world.marbleCount + " of " + world.marbles.length + (level.order ? " yoga mats" : " marbles"));
  words("wonTime", niceTime(world.time));
  words("wonBest", "Best time: " + niceTime(best.time));
  words("wonJoined", everybodyJoined(world) ? "Everybody joined in! " + FULL_ROOM_COINS + " extra coins." : "You woke up " + world.awake + " of " + world.folks + " people.");
  document.getElementById("wonJoined").hidden = !world.folks;
  showTruth(BOOK[level.id]);
  const last = levelNumber === LEVELS.length - 1, news = shopNews();
  words("nextLevel", last ? "Back to the map" : "Next level");
  document.getElementById("wonMap").hidden = last;
  words("wonHome", news ? "New home (" + news + " new)" : "New home");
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
function heroHeight() { return !world.warmup && view.w > 700 && document.body.classList.contains("touching") ? 330 : 350; }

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
  if (scene === "maker") return;                        // the mirror page covers everything
  if (!world || ["title", "map", "heroes", "stickers", "home", "moves", "tinker"].includes(scene)) return drawTitle();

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
  const action = SHOW_OFF[Math.floor(clock / 1.6) % SHOW_OFF.length];
  if (FOUNDERS.includes(chosenHero.id)) return drawTitleTrio(action);
  const spot = titleFloor(), tall = chosenHero.me && spot.upright ? 285 : 380;         // big hair needs room under the words
  const size = Math.min(5.4, tall / (chosenHero.size || 64)) * spot.size;
  ctx.save();
  ctx.translate(view.w * (spot.upright ? 0.5 : 0.74), spot.floor);
  ctx.scale(size, size);
  drawAnyHero(ctx, chosenHero, actor(action, clock), clock);
  ctx.restore();
}

// All three founders. The one you picked stands in the middle.
function drawTitleTrio(action) {
  const others = FOUNDERS.filter(id => id !== chosenHero.id);
  const { upright, size, floor } = titleFloor();
  const spots = upright ? [0.17, 0.52, 0.86, 0.345] : [0.55, 0.76, 0.915, 0.655];
  drawFounder(ctx, others[0], "stand", view.w * spots[0], floor - 10, 2.9 * size, clock + 0.5);
  drawFounder(ctx, others[1], "stand", view.w * spots[2], floor - 10, 2.9 * size, clock + 1.1);
  drawFounder(ctx, chosenHero.id, action, view.w * spots[1], floor, 3.8 * size, clock);
  // The mascot bounces along in front.
  const hop = Math.abs(Math.sin(clock * 3.2));
  drawFounder(ctx, "mascot", hop > 0.25 ? "jump" : "stand", view.w * spots[3], floor + 12 * size - hop * 26 * size, 1.75 * size, clock);
}

// Where the heroes stand on the title page, and how big they are.
// On a phone held upright, they fit between the words and the Play button.
function titleFloor() {
  if (view.w >= 700) return { upright: false, size: Math.min(1, view.w / 960), floor: view.h * 0.9 };
  const top = titleSpot("#title p", "bottom"), floor = Math.min(view.h * 0.96 + view.soil, titleSpot("#playNow", "top") - 16);
  return { upright: true, size: Math.max(0.35, Math.min(0.86, (floor - top) / 330)), floor };
}

// Where something on the title page is, measured in picture steps.
function titleSpot(name, side) {
  const picture = ctx.canvas.getBoundingClientRect();
  return (document.querySelector(name).getBoundingClientRect()[side] - picture.top) / view.scale - view.sky;
}

function onScreen(x, extra = 120) {
  return x > view.x - extra && x < view.x + view.w + extra;
}

function drawWorld() {
  const w = world, theme = w.theme, t = w.time;

  for (const s of w.signs) if (onScreen(s.x, 200)) Art.sign(ctx, { ...s, text: signWords(s.text) }, theme);
  for (const l of w.lanterns) if (onScreen(l.x)) Art.lantern(ctx, l, t);
  if (onScreen(w.bell.x, 200)) Art.bell(ctx, w.bell, t);
  for (const p of w.platforms) if (onScreen(p.x + p.w / 2, 200)) Art.platform(ctx, p, theme, t);
  for (const b of w.boxes) if (b.kind === "wall" && !b.gone && onScreen(b.x)) Art.wall(ctx, b, theme);

  drawGadgets("back", t);
  drawFriendlyHush(ctx, view, w, clock);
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
  if (world.warmup) return;                                              // nothing to count while you learn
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
  ctx.save();
  if (squash > 0) {
    ctx.translate(hero.x, hero.y);
    ctx.scale(1 + squash * 0.28, 1 - squash * 0.3);
    ctx.translate(-hero.x, -hero.y);
  }
  drawAnyHero(ctx, chosenHero, hero, clock);
  if (hero.hurtTime > 0.45) {                            // ouch: one white flash
    ctx.globalCompositeOperation = "lighter";
    drawAnyHero(ctx, chosenHero, hero, clock);
  }
  ctx.restore();
}

// The page where you pick a hero. Each one gets a small moving picture.
const heroTiles = [];
const ME_NAMES = ["Me", "Me too", "Me three", "Me four"];      // the people you made, until you give them a name. There is room for four

// The look of somebody who just said bye. They wait at the end of your people until you tap "Done", in case you want them back.
let whoLeft = null;

async function showHeroes() {
  const mine = Me.people().map((look, slot) => "me-" + (slot + 1));                      // the people you made stand first
  const ids = [...mine, ...HEROES.map(one => one.id), "trompo", ...HeroShelf.all().map(one => one.id)];
  const tiles = [];
  for (const id of ids) {
    const one = await findHero(id), tile = heroTile(one, nameOfHero(one));
    tile.button.onclick = () => pickHero(one);
    tiles.push(tile);
  }
  if (whoLeft && mine.length < ME_NAMES.length) tiles.splice(mine.length, 0, comeBackTile(whoLeft));      // is there still a place?
  heroTiles.splice(0, heroTiles.length, ...tiles);
  document.getElementById("heroList").replaceChildren(...tiles.map(tile => Maker.withPencil(tile.button, tile.one.id)));
  describeHero();
}

function heroTile(one, words) {
  const button = document.createElement("button"), picture = document.createElement("canvas"), name = document.createElement("span");
  picture.width = picture.height = 180;
  name.textContent = words;
  button.append(picture, name);
  return { one, button, brush: picture.getContext("2d") };
}

function slotOf(one) { return Number(one.id.slice(3)) - 1; }      // "me-2" is slot 1
function nameOfHero(one) { return one.me ? one.look.name || ME_NAMES[slotOf(one)] : one.name || "My hero"; }

// Opens the page. First it does not listen for a moment, so the second half of a double tap does nothing.
// After "That's me!" that moment is longer: a finger that still taps there would pick somebody else.
// If it goes on and on in that same spot (or on the Enter key), it has to rest first, but never longer than STILL_TAPPING. All other taps count.
const A_MOMENT = 350, AFTER_MIRROR = 1000, STILL_TAPPING = 5000, A_REST = 1200;      // in milliseconds
const mirrorTap = { x: 0, y: 0, last: 0, until: 0 };         // where that finger is, when it last tapped, and until when we wait for it
let heroesListenAt = 0, tooEarly = false;

function openHeroes(wait) {
  const now = performance.now();
  setScene("heroes");
  heroesListenAt = now + wait;
  mirrorTap.until = wait === AFTER_MIRROR ? now + STILL_TAPPING : 0;
  return showHeroes();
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
document.getElementById("heroes").addEventListener("pointerdown", event => {
  tooEarly = isTooEarly(Math.hypot(event.clientX - mirrorTap.x, event.clientY - mirrorTap.y) < 60);
}, true);
document.getElementById("heroes").addEventListener("click", event => {
  const isKey = event.isTrusted && event.detail === 0;       // see makeMe
  if (isKey ? isTooEarly(true) : tooEarly) event.stopPropagation();       // this finger came down before we listened
  tooEarly = false;
}, true);

// Opens the mirror (maker.js). slot is the person you want to change, 0 to 3. No slot makes a new one.
// back is what happens after Back. click is what opened it. A click without a finger or a mouse (detail 0) was a key, so the mirror shows its keyboard cursor.
function makeMe(slot, click, back = () => openHeroes(A_MOMENT)) {
  if (slot === undefined && Me.people().length >= ME_NAMES.length) return fullHouse();
  const keys = Boolean(click) && click.isTrusted && click.detail === 0;      // isTrusted: not one of the clicks phone.js makes
  Maker.open({ slot, keys, bye: sayBye, back, after: async (look, place) => {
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
  drawAnyHero(brush, chosenHero, actor("dance", clock), clock);
  brush.restore();
}

// All four places are taken. The pencils wiggle: behind each one somebody can change, or say bye.
function fullHouse() {
  document.getElementById("heroName").textContent = "You made four people!";
  document.getElementById("heroAbout").textContent = "Tap a pencil. One can say bye.";
  Sound.play("boing");
  for (const pencil of document.querySelectorAll("#heroList .pencil")) {
    pencil.animate({ background: ["#ffd23f", "#ffd23f", "#fff4e1"] }, 2200);
    if (!calmMotion) pencil.animate({ rotate: ["0deg", "-14deg", "14deg", "-14deg", "14deg", "0deg"] }, { duration: 550, iterations: 2 });
  }
}

// Somebody you made leaves. The others move up one place, so you may have a new number.
async function sayBye(slot) {
  whoLeft = Me.people()[slot];
  Me.remove(slot);
  if (chosenHero.me) pickHero(await findHero(Me.people().length ? "me-" + (Me.now() + 1) : FIRST_HERO));
  openHeroes(AFTER_MIRROR);
}

// A pale picture of the one who left. One tap, and they are back.
function comeBackTile(look) {
  const tile = heroTile(Me.hero(look, "gone"), "Come back!");
  tile.button.className = "gone";
  tile.button.insertAdjacentHTML("beforeend", document.querySelector("#makerUndo svg").outerHTML);
  tile.button.onclick = async () => {
    tile.button.onclick = null;                              // only once
    whoLeft = null;
    pickHero(await findHero("me-" + (Me.save(look) + 1)));
    Sound.play("join");
    showHeroes();
  };
  return tile;
}

function pickHero(one) {
  chosenHero = one;
  HeroShelf.choose(one.id);
  if (one.me) Me.choose(slotOf(one));      // one of the people you made: that one is you now
  Sound.play("pop");
  describeHero();
}

function describeHero() {
  for (const tile of heroTiles) tile.button.classList.toggle("on", tile.one.id === chosenHero.id);
  document.getElementById("heroName").textContent = nameOfHero(chosenHero);
  const nameMe = document.getElementById("nameMe");
  nameMe.hidden = !chosenHero.me;
  nameMe.textContent = chosenHero.me && chosenHero.look.name ? "Change name" : "Give a name";
  const about = chosenHero.kind === "top" ? "A wooden top who can't stop spinning." : chosenHero.about || "Drawn by you!";
  document.getElementById("heroAbout").textContent = about + " " + statWords(chosenHero.stats);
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
    drawAnyHero(brush, tile.one, actor(picked ? "dance" : "stand", clock), clock);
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

function press(name, down) {
  if (down && !keys[name]) {
    if (name === "jump") keys.jumpHit = true;
    if (name === "spin") keys.spinHit = true;
  }
  keys[name] = down;
}

function letGoOfEverything() {
  for (const name in keys) keys[name] = false;
  Thumbs.forget();
}

addEventListener("keydown", event => {
  Sound.unlock();
  if (event.target === nameBox) return;                      // you are typing a name. Then M is only an M
  if (event.code === "KeyM") return showMute(Sound.toggleMute());
  if (scene === "maker") { mirrorTap.last = performance.now(); if (Maker.key(Maker.KEYS[event.code], event.repeat)) event.preventDefault(); return; }
  if (["moves", "tinker"].includes(scene) && event.code === "Escape") return leavePage();
  if (scene === "naming" && event.code === "Escape") return leaveNaming();
  if (event.code === "KeyP" || event.code === "Escape") return pauseOrPlay();
  if (scene === "card" && KEY_NAMES[event.code]) { event.preventDefault(); return event.repeat ? null : nextPage(); }
  const name = KEY_NAMES[event.code];
  if (!name || scene !== "play") return;
  event.preventDefault();
  useTouch(false);
  if (!event.repeat) press(name, true);
  else if (name === "left" || name === "right") keys[name] = true;      // still holding it after a menu
});
addEventListener("keyup", event => {
  const name = KEY_NAMES[event.code];
  if (name) press(name, false);
});
function takeABreak() { if (scene === "play") pauseOrPlay(); }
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
  document.body.classList.toggle("touching", on);
  document.getElementById("howTo").textContent = on
    ? "Run with one thumb and jump with the other. It works anywhere on the screen. Only one thumb free? Flick up to jump. The buttons work, too."
    : "Arrow keys to run, Space to jump, Down to spin. P to pause.";
}

addEventListener("pointerdown", event => {
  Sound.unlock();
  if (event.pointerType === "mouse") return;
  useTouch(true);
  if (scene === "play" && !event.target.closest("button")) Thumbs.down(event);
});
addEventListener("pointermove", event => { if (event.pointerType !== "mouse" && scene === "play") Thumbs.move(event); });
for (const end of ["pointerup", "pointercancel"]) addEventListener(end, Thumbs.up);
addEventListener("pointerup", () => { if (scene !== "pause") Sound.unlock(); });      // phones only allow sound after a tap ends
// phone.js keeps the phone's own tricks away, like zooming in when you tap Jump twice.
addEventListener("contextmenu", event => event.preventDefault());   // no menu on a long press
if (matchMedia("(pointer: coarse)").matches) useTouch(true);

// Signs talk about keys. On a touch screen they talk about thumbs.
const THUMB_WORDS = [
  ["Arrow keys to run,\nSpace", "Slide to run,\ntap"], ["Arrow keys", "Slide"], ["Run, then hold Down", "Flick to the side"],
  ["Stand still, hold Down", "Stand still, pull down"], ["hold Down to spin", "Flick to spin"], ["On hills, hold Down", "On hills, flick ahead"],
  ["Run and hold Down", "Flick ahead"], ["press Down", "flick down"], ["Press jump", "Tap"], ["Space", "Tap"]
];
function signWords(text) {
  if (!document.body.classList.contains("touching")) return text;
  const words = THUMB_WORDS.reduce((now, [key, thumb]) => now.replace(key, thumb), text);
  return words[0].toUpperCase() + words.slice(1);
}

// Game controllers work too: stick or d-pad, A to jump, X or B to spin.
let padWas = {};
function readGamepad() {
  const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
  if (!pad) return;
  const held = n => Boolean(pad.buttons[n] && pad.buttons[n].pressed);
  const now = {
    left: pad.axes[0] < -0.4 || held(14), right: pad.axes[0] > 0.4 || held(15),
    jump: held(0), spin: held(1) || held(2)
  };
  for (const name in now) if (now[name] !== Boolean(padWas[name])) press(name, now[name]);
  padWas = now;
}

// ---------- menus ----------

function setScene(name) {
  scene = name;
  if (name !== "play" && name !== "pause") matchMusicSpeed(1);
  letGoOfEverything();
  document.body.dataset.scene = name;
  for (const menu of document.querySelectorAll(".menu")) menu.hidden = menu.id !== name;
  const first = document.querySelector("#" + name + " button.main");
  const pressable = first && name !== "moves" && !document.body.classList.contains("touching");      // on "How to play", kids try the keys
  if (pressable) first.focus();
  else if (document.activeElement) document.activeElement.blur();
}

function pauseOrPlay() {
  if (scene === "play") {
    Sound.play("select");
    document.getElementById("skipWarmup").hidden = !world.warmup;
    setScene("pause");
    setTimeout(() => { if (scene === "pause") Sound.setPaused(true); }, 150);   // let the click finish
  }
  else if (scene === "pause") { Sound.setPaused(false); setScene("play"); }
}

function goToTitle() {
  bankCoins(world);
  Sound.place(null);
  Sound.setPaused(false);
  Sound.music("title");
  setScene("title");
}

function goToMap() {
  if (world && world.won) saveBest(world);               // left during the party? It still counts
  bankCoins(world);
  Sound.place(null);
  Sound.setPaused(false);
  Sound.music("title");
  showMap();
  setScene("map");
}

function showMap() {
  const best = loadBest();
  const story = document.getElementById("storyLevels"), toys = document.getElementById("toyLevels");
  story.textContent = toys.textContent = "";
  LEVELS.forEach((level, number) => {
    const button = document.createElement("button"), saved = best[level.id];
    const top = document.createElement("small"), bottom = document.createElement("small"), name = document.createElement("span");
    top.textContent = level.year || "";
    name.textContent = level.name;
    bottom.textContent = saved ? niceTime(saved.time) + ", " + saved.mats.filter(Boolean).length + " of 3 found" : "New!";
    button.append(mapPicture(level), top, name, bottom);
    button.classList.toggle("done", Boolean(saved));
    button.onclick = () => { Sound.play("select"); startLevel(number); };
    if (level.warmup) { bottom.textContent = "Learn the moves"; story.prepend(button); }
    else (level.order ? story : toys).append(button);
  });
  document.getElementById("matCount").textContent = matsFound().length + " of 27 yoga mats found";
}

// A small picture of each level for the map. We paint one per frame, and keep them.
const mapPictures = {};
const picturesToPaint = [];

function mapPicture(level) {
  if (mapPictures[level.id]) return mapPictures[level.id];
  const picture = document.createElement("canvas");
  picture.width = 640;
  picture.height = 280;
  mapPictures[level.id] = picture;
  picturesToPaint.push(level);
  return picture;
}

function paintNextMapPicture() {
  const level = picturesToPaint.shift();
  if (!level) return;
  const brush = mapPictures[level.id].getContext("2d"), floor = 440;
  brush.scale(0.8, 0.8);
  brush.translate(0, -130);
  Art.background(brush, { x: 500, y: 0, w: 800, h: 540 }, level.theme, 2);
  brush.fillStyle = Art.themes[level.theme].cap;
  brush.fillRect(0, floor, 800, 100);
  brush.fillStyle = "#2b1b33";
  brush.fillRect(0, floor - 2, 800, 4);
  Art.bell(brush, { x: 590, y: floor, ring: 0, onMap: true }, 2);
}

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

let quickTip = false;                                    // you skipped it? Then you get it in one line
function skipWarmup() {
  quickTip = newThumbs();
  writeSaved("brinco-warm", "1");
  thumbsLearned();
  Sound.setPaused(false);
  startLevel(nextNewLevel());
}

function nextNewLevel() {
  if (TWEAKS.startLevel > 0) return Math.min(LEVELS.length, TWEAKS.startLevel) - 1;
  const best = loadBest(), number = LEVELS.findIndex(level => !level.warmup && !best[level.id]);
  return number < 0 ? 0 : number;
}

// Little messages at the top. If a few come at once, they wait their turn.
const toasts = [];
function toast(text) {
  toasts.push(text);
  if (toasts.length === 1) showToast();
}

function showToast() {
  const box = document.getElementById("toast");
  box.hidden = toasts.length === 0;
  if (toasts.length === 0) return;
  box.textContent = toasts[0];
  setTimeout(() => { toasts.shift(); showToast(); }, 1900);
}

function showMute(muted) {
  document.getElementById("mute").textContent = muted ? "Sound is off" : "Sound is on";
}

function onClick(id, action) {
  document.getElementById(id).addEventListener("click", () => { Sound.unlock(); action(); });
}
onClick("playNow", () => startLevel(whereToStart()));
onClick("toMap", goToMap);
onClick("homeMap", goToMap);
onClick("toHeroes", () => { whoLeft = null; openHeroes(A_MOMENT); });
document.getElementById("makeMe").addEventListener("click", event => { Sound.unlock(); Sound.play("select"); makeMe(undefined, event); });
onClick("nameMe", () => { Sound.play("select"); openNaming(); });
onClick("nameDone", keepName);
onClick("nameLater", () => { Sound.play("select"); leaveNaming(); });
nameBox.addEventListener("keydown", event => {
  if (event.isComposing) return;                             // still putting a letter together, for example an accent
  if (event.key === "Enter") keepName();
  if (event.key === "Escape") leaveNaming();
});
onClick("toStickers", () => { showStickers(); setScene("stickers"); });
onClick("cardGo", nextPage);
onClick("cardPicture", nextPage);
onClick("cardSkip", () => { Sound.play("select"); if (world.warmup) skipWarmup(); else closeBook(); });
onClick("toHome", () => openHome());
onClick("wonHome", () => openHome());
onClick("mapHome", () => openHome());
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
onClick("skipWarmup", skipWarmup);
onClick("restart", () => { if (world.won) saveBest(world); Sound.setPaused(false); startLevel(levelNumber); });
onClick("quit", goToMap);
onClick("tryAgain", keepGoing);
onClick("overQuit", goToMap);
onClick("nextLevel", () => levelNumber + 1 < LEVELS.length ? startLevel(levelNumber + 1) : goToMap());
onClick("playAgain", () => startLevel(levelNumber));
onClick("wonMap", goToMap);
onClick("mute", () => showMute(Sound.toggleMute()));
onClick("pauseButton", pauseOrPlay);
for (const button of document.querySelectorAll(".drawHero")) button.addEventListener("click", () => { location.href = "draw.html"; });
for (const button of document.querySelectorAll(".home")) button.addEventListener("click", goToTitle);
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
  canvas.style.width = cssWide + "px";
  canvas.style.height = (540 + extra) * scale + "px";
  canvas.width = Math.round(cssWide * sharp);
  canvas.height = Math.round((540 + extra) * scale * sharp);
  ctx.setTransform(scale * sharp, 0, 0, scale * sharp, 0, view.sky * scale * sharp);
}
let widthBefore = innerWidth;
addEventListener("resize", () => {
  const turnedOrFolded = Math.abs(innerWidth - widthBefore) > widthBefore / 4;
  if (turnedOrFolded && document.body.classList.contains("touching")) takeABreak();
  widthBefore = innerWidth;
  fitWindow();
});
addEventListener("orientationchange", () => setTimeout(fitWindow, 350));    // iPhones report the new size a bit late
if (window.ResizeObserver) new ResizeObserver(fitWindow).observe(document.body);   // and the camera gap even later

// ---------- the loop ----------

let lastTime = 0;
function loop(now) {
  const passed = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;
  clock += passed;
  readGamepad();
  if (scene === "play") {
    keepItSmooth(passed);
    Thumbs.feelRest(performance.now());
    const slowMotion = world.won && world.wonFor < 0.5 && !calmMotion;      // the big moment at the bell
    leftover += passed * (slowMotion ? 0.35 : 1);
    while (leftover >= STEP && scene === "play") { step(STEP); leftover -= STEP; }
  }
  draw();
  if (scene === "heroes") drawHeroTiles();
  if (scene === "card") drawBookPage(cardBrush, LEVELS[levelNumber], book.pages[book.now], clock, clock - book.since);
  if (scene === "home") drawHomePage();
  if (scene === "moves") drawMovesPage(clock);
  if (scene === "tinker") drawTinkerPage(passed);
  if (scene === "maker") Maker.draw(clock);
  if (scene === "naming") drawNaming();
  if (scene === "map") paintNextMapPicture();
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
loadHero();
goToTitle();
if (location.hash === "#make-me") makeMeFromStudio();
requestAnimationFrame(loop);

// "Make me" in the Puppet Studio (draw.html) opens the game right at the mirror. Back goes back there.
function makeMeFromStudio() {
  try { history.replaceState(null, "", location.pathname + location.search); } catch (error) { /* only the address stays longer */ }
  if (Me.people().length < ME_NAMES.length) return makeMe(undefined, null, () => { location.href = "draw.html"; });
  openHeroes(A_MOMENT).then(fullHouse);
}
