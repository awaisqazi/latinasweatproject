// ============================================================
//  QUICK PLAY: pick who you are, pick a place, and go!
//  Nothing to read and nothing to unlock. And whatever you do
//  here, your place in the Story stays where it is.
//
//  WHO    everybody: the people you made, the founders, the
//         ready-made heroes and the ones you drew
//  WHERE  the levels, and the rooms that are games of their own.
//         A chapter brings its card along by itself, with the
//         line "quick: [...]" in its own file
//  HOW    play, practice (a turtle: nothing counts), or take turns
// ============================================================

const QUICK = {
  slower: 0.8,                 // how fast time goes in practice. 1 is as fast as always
  faces: 144,                  // how sharp the faces and cards are painted, in dots
  card: [264, 176],
  hero: 0.55,                  // how much of the picture the hero fills, from the floor up
  subject: 0.67,               // where the middle of the place is, so the hero has room on the left. 0.5 is the middle
  placeTall: 0.6,              // the place is never taller than this much of the width. What is left under it is floor for your feet
  cheer: 2.6                   // seconds of dancing when you come back from a room
};
// What the hero shows you while you pick. In a room it is the moves of the class.
const QUICK_MOVES = { level: ["stand", "jump", "dance", "spin", "happy"], room: ["stand", "reachUp", "stand", "turnOut", "stand", "foldDown"] };
const QUICK_WAYS = [["play", "Play"], ["practice", "Practice"], ["turns", "Take turns"]];

const Quick = (() => {
  const { circle, oval, roundBox, polygon, star, inked, line, box, glow, hiddenCanvas } = Art.kit;
  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f";
  let cards = [];                                          // what the chapters bring
  let page = null, turnPage = null;                        // the two pages. They are made the first time you come here

  // ---------- what the chapters bring ----------

  // These only mean something in the Story, at their own place there. Names of chapters and of rooms.
  // The three doors of your card of 25 belong to firstclass. The way to them is the card on the wall of My room.
  const ONLY_IN_THE_STORY = ["handover", "firstclass", "nextpage", "wallNoise"];

  // Quick.add({ id: "training", room: "trainingCopy", name: "Copy Me", picture })
  // Are you in the picture yourself? Then youAt says where, from 0 (left) to 1 (right). In the big picture somebody bigger stands there: you.
  function add(card) {
    cards.push(card);
    allPlaces = null;                                      // one more: make the list again
  }

  // In a quiet chapter or a quiet room nothing is ever a game, so its card stays out.
  function mayBeHere({ id, room, name }) {
    const plan = ROOMS[room] || {}, chapters = [id, plan.chapter];
    const quiet = plan.calm || chapters.some(one => (CHAPTERS[one] || {}).calm);
    if (!quiet && ![...chapters, room].some(one => ONLY_IN_THE_STORY.includes(one))) return true;
    console.warn("This belongs to the Story, so it has no Quick play card:", name);
    return false;
  }

  // All places in the order of the story, levels and rooms mixed. First the warm-up, and Toy Town at the end.
  // The list is made once, when somebody asks for it. By then all chapters have told us about their rooms.
  let allPlaces = null;
  function places() {
    if (allPlaces) return allPlaces;
    cards = cards.filter(mayBeHere);
    const levels = LEVELS.filter(level => !level.extra);
    const warmUp = levels.filter(level => level.warmup);
    const toyTown = levels.filter(level => !level.order && !level.warmup);
    const story = LAMPS.flatMap(id => [
      ...cards.filter(card => card.id === id).map(placeOfCard),
      ...levels.filter(level => level.id === id).map(placeOfLevel)
    ]);
    allPlaces = [...warmUp.map(placeOfLevel), ...story, ...toyTown.map(placeOfLevel)];
    return allPlaces;
  }

  function placeOfCard({ room, level, name, picture, youAt }) {
    return { id: room || level, name, picture, youAt, room, number: LEVELS.findIndex(one => one.id === level) };
  }

  // The picture of a level is the one from here, or the one of its lamp, or the place itself from far away.
  function placeOfLevel(level) {
    const lamp = CHAPTERS[level.id] || {}, farAway = (brush, wide, tall) => paintFarAway(brush, wide, tall, level.theme);
    return { id: level.id, name: level.name, number: LEVELS.indexOf(level), counts: !level.warmup, picture: PICTURES[level.id] || lamp.picture || farAway };
  }

  // The place you picked last. Is it gone, or were you never here? Then the first level you have not finished.
  function placeNow() {
    const all = places(), picked = all.find(place => place.id === boxes.quick.where);
    if (picked) return picked;
    const first = whereToStart();                          // it looks into the saves, so it is asked once and not for every place
    return all.find(place => place.number === first) || all[0];
  }

  function keep(change) { Object.assign(boxes.quick, change); keepBox("quick"); }


  // ==========================================================
  //  PLAYING
  // ==========================================================

  // Two people, one phone. now: whose turn it is, 0 or 1. from: the last lantern of each, for when the hearts ran out.
  const turns = { on: false, now: 0, heroes: [], from: [null, null] };
  let lantern = 0;                                         // practice can start at a lantern: 1 or 2. 0 is the beginning

  const isOn = () => Boolean(world && world.quick) && !Story.isOn();
  const isPractice = () => boxes.quick.how === "practice";

  // Pass the light (friends.js): in a level with lanterns the phone goes over in the middle, and the level waits. waits: it waits right now.
  let waits = false;
  const passes = () => typeof Friends !== "undefined" && isOn() && turns.on && world.lanterns.length > 0 && !isHard() && !world.warmup && !world.extra;
  function pass() {
    if (!passes() || scene !== "play" || world.won) return false;
    turns.now = 1 - turns.now;
    waits = true;
    openTurn(true);
    return true;
  }

  async function go() {
    if (tooFast()) return;
    keep({ who: chosenHero.look && chosenHero.look.uid || chosenHero.id, where: placeNow().id });
    Sound.play("select");
    const both = boxes.quick.how === "turns";
    if (both && !second) await findSecond();               // a flipbook may need a moment
    if (scene !== "quick") return;                         // you tapped two times, or you went back
    Object.assign(turns, { on: both, now: 0, heroes: [chosenHero, second], from: [null, null] });
    if (both) openTurn(); else start();
  }

  function start() {
    back = goToTitle;                                      // you play now. Where you were before is long ago
    waits = false;                                         // "Start level again" on the Pause page: the old level does not wait any more
    const place = placeNow(), practice = isPractice() && !turns.on;      // you take turns, and in another tab somebody picked Practice? You go on taking turns
    if (turns.on) chosenHero = turns.heroes[turns.now];
    const how = { quick: true, practice };
    runPlugs("go", how, place);
    if (place.room) startRoom(place.room, roomOver, how);
    else startLevel(place.number, { pages: false });
    Object.assign(world, { quick: true, practice, again: start });
    if (place.room) return;
    let spot = turns.on ? turns.from[turns.now] : practice && world.lanterns[lantern - 1];
    if (turns.on && spot && spot.level !== world.id) spot = null;      // in another tab somebody picked another place? Then you start at the beginning
    if (spot) startAt(spot);
    say(world, hero.x + 210, hero.y - 210, place.name);
    runPlugs("ready", world, place);
  }

  // Not from the beginning, but from a lantern. The ones before it are lit already.
  function startAt(spot) {
    for (const one of world.lanterns) if (one.x <= spot.x) one.lit = true;
    world.checkpoint = { x: spot.x, y: spot.y };
    keepGoing();
  }

  function roomOver() {
    if (turns.on) return nextTurn();
    open();
    cheerUntil = clock + QUICK.cheer;
    Sound.play("cheer");
  }

  // The bell rang. true: we know what comes now. false: the won page, as always.
  function levelOver() {
    if (!isOn()) return false;
    const { warmup, extra } = LEVELS[levelNumber];
    turns.from[turns.now] = null;
    if (turns.on && (warmup || extra)) nextTurn();
    else if (world.practice || extra) roomOver();          // as it was when this level began. In another tab somebody may have picked something else by now
    else if (warmup) { keep({ where: LEVELS[nextNewLevel()].id }); start(); }      // warm? Then the first level you have not finished
    else return false;
    return true;
  }

  // No hearts left. When you take turns, the other one is next. With the light they go on from the last lantern. If not, you go on from yours later.
  function heartsOut() {
    if (!isOn() || !turns.on) return false;
    if (waits || pass()) return true;
    turns.from[turns.now] = world.checkpoint && { ...world.checkpoint, level: world.id };
    nextTurn();
    return true;
  }

  // The yellow button on the won page.
  function next() {
    const number = nextLevelNumber(levelNumber);
    if (turns.on && (!passes() || number < 0)) return nextTurn();
    if (number < 0) return open();
    keep({ where: LEVELS[number].id });
    if (turns.on) nextTurn(); else start();                // you both played this one? Then the other one begins the next
  }

  function nextTurn() { turns.now = 1 - turns.now; openTurn(); }


  // ==========================================================
  //  THE PAGE
  // ==========================================================

  let second = null, active = 0;                           // the other person, and who of the two picks right now
  let pickedAt = 0, cheerUntil = 0;                        // for the picture: when you picked, and how long the hero dances
  let gone = null;                                         // somebody you made just said bye
  let back = () => goToTitle();                            // what the Back button does: to the first screen, or to My room when you came from there
  const parts = {}, faces = {};                            // the pieces of the page, and the painted faces
  let tiles = [], ticket = 0, best = {};

  // how.gone: somebody may have said bye in the mirror. Then one tap brings them back.
  // how.back: where you came from. Stickers and the mirror do not say it, so it stays as it was.
  function open(how = {}) {
    leaveTheGame();
    if (turns.heroes.length) chosenHero = turns.heroes[0];      // the second one was only here for the turns
    Object.assign(turns, { on: false, heroes: [] });
    if (!page) build();
    if (how.back) back = how.back;
    if (!how.gone) whoLeft = null;
    gone = whoLeft;
    active = lantern = cheerUntil = 0;
    pickedAt = clock;
    best = loadBest();
    fillWho();
    fillWhere();
    setScene("quick");
    showPicks();
    for (const row of [parts.who, parts.where]) slideTo(row, row.querySelector(".on"), "auto");
    return findSecond();
  }

  function tag(name, id, ...inside) {
    const one = document.createElement(name);
    if (id) one.id = id;
    one.append(...inside);
    return one;
  }
  function button(words, action, id = "") {
    const one = tag("button", id, words);
    one.onclick = event => { Sound.unlock(); action(event); };
    return one;
  }
  // A button with a picture. Its name is for everybody who can not see the picture.
  function pictureButton(name, wide, tall, paint, action, id) {
    const one = button(hiddenCanvas(wide, tall, 1, paint), action, id);
    one.setAttribute("aria-label", name);
    return one;
  }

  const tapWith = (sound, action) => event => { Sound.play(sound); action(event); };      // a tap you can hear

  function build() {
    makePicture();
    makeRows();
    const header = tag("header", "", tag("h2", "", "Quick play"));
    header.append(button("Stickers", () => { showStickers(() => open()); setScene("stickers"); }), button("Back", tapWith("select", () => back())));
    header.lastChild.className = "home";
    const goButton = button("Go", go, "quickGo");
    goButton.prepend(hiddenCanvas(60, 60, 1, brush => inked(brush, () => polygon(brush, [14, 8, 54, 30, 14, 52]), INK, 8, INK)));
    goButton.className = "main";
    page = tag("section", "quick", header, parts.picture, parts.who, parts.where, parts.how, goButton);
    makeTurnPage();
    for (const one of [page, turnPage]) {
      one.className = "menu page";
      document.getElementById("card").before(one);
    }
    addEventListener("keydown", pageKey, true);            // on the whole window: after a tap with a finger no button has the ring
    watchThumbs();
    listenAfterMirror();
    document.head.append(tag("style", "", LOOK));
  }

  // The big picture. Under it: who you are, the lanterns for practice, your name tag, and the pencil that opens the mirror.
  function makePicture() {
    const pencil = tapWith("select", event => makeMe(slotOf(chosenHero), event));
    Object.assign(parts, {
      glass: tag("canvas", "quickPicture"),
      words: tag("p", "quickWords"),
      from: tag("div", "quickFrom"),
      name: pictureButton("Give a name", 72, 72, paintNameTag, tapWith("select", openNaming), "quickName"),
      mirror: pictureButton("Change how I look", 72, 72, paintSmallPencil, pencil, "quickMirror"),
      two: ["The first person", "The second person"].map((name, who) => pictureButton(name, 1, 1, () => {}, () => pickSide(who)))
    });
    parts.two.forEach((one, who) => { one.className = "quickOne"; one.dataset.who = who; });
    for (const at of [0, 1, 2]) {
      const name = at ? "Start at lantern " + at : "Start at the beginning";
      parts.from.append(pictureButton(name, 72, 72, brush => paintStart(brush, at), () => pickStart(at)));
    }
    parts.picture = tag("div", "quickGlass",
      tag("div", "quickView", parts.glass, ...parts.two),
      tag("div", "quickUnder", parts.words, parts.from, parts.name, parts.mirror));
  }

  // Who and where are two rows to slide. A mouse wheel slides them, too. How is three buttons.
  function makeRows() {
    Object.assign(parts, { who: tag("div", "quickWho"), where: tag("div", "quickWhere"), how: tag("div", "quickHow") });
    for (const row of [parts.who, parts.where]) row.addEventListener("wheel", event => {
      if (!event.deltaX && row.scrollWidth > row.clientWidth) row.scrollLeft += event.deltaY;
    }, { passive: true });
    for (const [way, name] of QUICK_WAYS) {
      const one = button(hiddenCanvas(120, 88, 1, () => {}), () => pickHow(way));
      one.append(name);
      one.dataset.way = way;
      parts.how.append(one);
    }
  }

  function makeTurnPage() {
    const face = pictureButton("Your turn", 520, 520, () => {}, startTurn, "turnFace");
    face.append(tag("b", "", "Your turn!"), tag("span", "turnName"));
    face.className = "main";
    watchFingers(face);
    parts.turnBack = button("Back", tapWith("select", leaveTurn), "turnBack");
    parts.turnBack.className = "home";
    turnPage = tag("section", "turn", face, parts.turnBack);
  }

  // Does the thumb of the first one still rest on the glass? Then a phone makes no click for the other one.
  // So we watch that finger itself, and tell the phone that it needs no click any more. (The Pause button in game.js does the same.)
  function watchFingers(face) {
    face.addEventListener("pointerup", event => {
      const still = face.contains(document.elementFromPoint(event.clientX, event.clientY));      // it did not slide away
      if (still && event.pointerType !== "mouse") startTurn();
    });
    face.addEventListener("touchend", event => { if (event.cancelable) event.preventDefault(); }, { passive: false });
  }

  // The arrow keys walk from button to button, like the stick of a controller. Escape goes back.
  function pageKey(event) {
    if (scene !== "quick" && scene !== "turn" || event.metaKey || event.ctrlKey || event.altKey) return;
    const way = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.code];
    if (!way && event.code !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (way) moveRing(way); else goBackOnePage();
  }

  // You just tapped "That's me!" in the mirror, maybe twice. That second tap is not for this page (see isTooEarly in game.js).
  // The same after a room: "Teach a class" on the last page of the Story opens this page, and here lies something else under your thumb (see isFirstLook).
  function listenAfterMirror() {
    let early = false;
    page.addEventListener("pointerdown", event => { early = isTooEarly(Math.hypot(event.clientX - mirrorTap.x, event.clientY - mirrorTap.y) < 60); }, true);
    page.addEventListener("click", event => {
      const isKey = event.isTrusted && event.detail === 0;
      if ((isKey ? isTooEarly(true) : early) || isFirstLook()) event.stopPropagation();
      early = false;
    }, true);
  }

  // ---------- who ----------

  // First the people you made, then who you played last, the founders, Xochi, all the others, and the ones you drew.
  function everybody() {
    const mine = Me.people().map((look, slot) => "me-" + (slot + 1)), ready = HEROES.map(one => one.id);
    return [...new Set([...mine, chosenHero.id, ...FOUNDERS, "mascot", ...ready, "trompo", ...HeroShelf.all().map(one => one.id)])];
  }

  function fillWho() {
    const looks = Me.people();
    tiles = everybody().map(id => {
      const slot = Number(id.slice(3)) - 1, look = id.startsWith("me-") ? looks[slot] : null, key = look ? JSON.stringify(look) : id;
      const one = { id, look, key, button: button(faceFor(key), () => pickWho(id)) };
      one.button.setAttribute("aria-label", look ? look.name || ME_NAMES[slot] : nameOfTile(id));
      return one;
    });
    const all = tiles.map(one => one.button);
    if (gone && looks.length < ME_NAMES.length) all.splice(looks.length, 0, comeBack(gone));
    all.push(chalkTile("Make somebody new", paintMirror, tapWith("select", event => makeMe(undefined, event))));
    all.push(chalkTile("Draw a hero", paintPencil, () => { location.href = "draw.html"; }));
    parts.who.replaceChildren(...all);
    paintFaces();
  }

  function nameOfTile(id) {
    const one = [...HEROES, ...HeroShelf.all()].find(hero => hero.id === id) || { name: TWEAKS.heroName };
    return one.name || "My hero";
  }

  function chalkTile(name, paint, action) {
    const one = pictureButton(name, QUICK.faces, QUICK.faces, paint, action);
    one.className = "chalk";
    return one;
  }

  function faceFor(key) { return faces[key] ? faces[key].canvas : hiddenCanvas(QUICK.faces, QUICK.faces, 1, () => {}); }

  // A whole hero is big, so only one is built for its face, then it goes away again. The one you pick is built for real.
  async function paintFaces() {
    const mine = ++ticket;
    for (const one of tiles) {
      if (faces[one.key]) continue;
      const wasBuilt = Boolean(builtPresets[one.id]), hero = one.look ? null : await findHero(one.id);
      if (mine !== ticket) return;
      const canvas = one.button.firstChild;
      paintFace(canvas.getContext("2d"), one.look, hero);
      faces[one.key] = { canvas };
      if (!wasBuilt && chosenHero !== hero && second !== hero) delete builtPresets[one.id];
      await new Promise(requestAnimationFrame);            // one for each picture of the screen, so nothing stops
      if (mine !== ticket) return;
    }
  }

  async function pickWho(id) {
    const one = await findHero(id);
    if (scene !== "quick") return;
    if (boxes.quick.how === "turns" && active) { second = one; keep({ second: id }); Sound.play("pop"); }
    else pickHero(one);
    picked = true;
    if (boxes.quick.how === "turns") active = 1 - active;
    cheerUntil = 0;
    pickedAt = clock;
    showPicks();
  }

  // You picked somebody else, and the Story is still about Margarita? Then the first screen tells you, once. So nobody wonders later.
  let picked = false, toldStory = false;
  function whoInStory() {
    if (!picked || toldStory || !Story.isHers() || chosenHero.id === "margarita") return;
    toldStory = true;
    toast("In the Story you are Margarita first. Your hero plays in Quick play.", "title");
  }

  // Who plays with you: the one from last time, or the next face in the row.
  async function findSecond() {
    const ids = everybody(), id = ids.includes(boxes.quick.second) ? boxes.quick.second : ids.find(one => one !== chosenHero.id && !one.startsWith("me-")) || ids[0];
    second = await findHero(id);
    if (scene === "quick") showPicks();
  }

  function comeBack(look) {
    const canvas = hiddenCanvas(QUICK.faces, QUICK.faces, 1, brush => { brush.globalAlpha = 0.45; paintFace(brush, look); brush.globalAlpha = 1; paintArrowBack(brush); });
    const one = button(canvas, async () => {
      one.onclick = whoLeft = null;                        // only once
      pickHero(await findHero("me-" + (Me.save(look) + 1)));
      Sound.play("join");
      open();
    });
    one.setAttribute("aria-label", "Come back!");
    one.className = "chalk";
    return one;
  }

  // ---------- where and how ----------

  let cardsToPaint = [], told = false;
  const pictures = {};                                     // the picture of each place: { canvas, you }. you: what you looked like when it was painted

  function fillWhere() {
    cardsToPaint = [];
    parts.where.replaceChildren(...places().map(place => {
      const picture = pictures[place.id] = pictures[place.id] || { canvas: hiddenCanvas(...QUICK.card, 1, () => {}), you: null }, { canvas } = picture;
      if (picture.you !== youIn(place)) cardsToPaint.push({ picture, place });
      const card = button(canvas, () => pickWhere(place));
      card.append(tag("span", "", place.name));
      card.dataset.place = place.id;
      card.setAttribute("aria-label", place.name);         // on a flat phone the name is not under the picture
      return card;
    }));
  }

  // In some rooms you are in the picture. New clothes, a new face or another hero? Then these words change, and it is painted again.
  function youIn(place) { return place.room ? heroNow().words || heroNow().id : ""; }

  function paintNextCard() {
    const { picture, place } = cardsToPaint.shift() || {};
    if (!picture) return;
    const brush = picture.canvas.getContext("2d"), [wide, tall] = QUICK.card;
    brush.clearRect(0, 0, wide, tall);
    brush.save();
    place.picture(brush, wide, tall);
    brush.restore();
    brush.save();
    brush.translate(wide - (place.room ? 40 : 38), tall - 16);
    brush.scale(0.62, 0.62);
    if (place.room) paintMat(brush, "#17b890", true); else paintShoe(brush, "#e4572e", true);
    brush.restore();
    picture.you = youIn(place);
  }

  function pickWhere(place) {
    keep({ where: place.id });
    lantern = cheerUntil = 0;
    pickedAt = clock;
    Sound.play("pop");
    showPicks();
  }

  // Practice may start at a lantern. And when you take turns, a tap on one of the two says who picks now.
  function pickStart(at) {
    lantern = at;
    Sound.play(at ? "lantern" : "tick");
    showPicks();
  }
  function pickSide(who) {
    active = who;
    Sound.play("tick");
    showPicks();
  }

  function pickHow(way) {
    keep({ how: way });
    active = lantern = cheerUntil = 0;
    pickedAt = clock;
    Sound.play("pop");
    if (way === "practice" && !told) { told = true; toast("Practice! Nothing counts here, so try anything.", "quick"); }      // Xochi says it once
    showPicks();
  }

  // Puts the yellow rings around what you picked, and the words under the picture.
  function showPicks() {
    const place = placeNow(), { how } = boxes.quick, both = how === "turns", here = both && active && second ? second : chosenHero;
    for (const one of tiles) one.button.classList.toggle("on", one.id === here.id);
    for (const card of parts.where.children) card.classList.toggle("on", card.dataset.place === place.id);
    for (const one of parts.how.children) one.classList.toggle("on", one.dataset.way === how);
    const lamps = how === "practice" && !place.room ? lanternsIn(place) : 0;
    [...parts.from.children].forEach((one, at) => { one.hidden = at > lamps; one.classList.toggle("on", at === lantern); });
    parts.from.hidden = !lamps;
    parts.from.parentNode.classList.toggle("lanterns", !parts.from.hidden);
    parts.two.forEach((one, who) => { one.hidden = !both; one.classList.toggle("on", who === active); });
    parts.mirror.hidden = parts.name.hidden = both || !chosenHero.me;
    parts.name.setAttribute("aria-label", chosenHero.me && chosenHero.look.name ? "Change name" : "Give a name");
    parts.glass.setAttribute("aria-label", nameOfHero(chosenHero) + ", " + place.name);
    const [name, about] = both ? [nameOfHero(chosenHero) + " + " + (second ? nameOfHero(second) : ""), ""] : [nameOfHero(chosenHero), how === "play" ? aboutHero(chosenHero) : ""];
    parts.words.replaceChildren(tag("b", "", name), " ", tag("span", "", about));
  }

  function aboutHero({ kind, about, me, stats }) {
    const who = kind === "top" ? "A wooden top who can't stop spinning." : about || (me ? "" : "Drawn by you!");
    return (who + " " + statWords(stats)).trim();
  }

  // How many lanterns has a level? We build it once and count them. Nobody sees it.
  const counted = {};
  function lanternsIn({ id, number }) {
    if (!(id in counted)) { const track = new Track(); LEVELS[number].build(track); counted[id] = track.lanterns.length; }
    return Math.min(2, counted[id]);
  }

  // Slides a row until the one you picked is in the middle.
  function slideTo(row, one, behavior = calmMotion ? "auto" : "smooth") {
    if (one) row.scrollTo({ left: one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2, top: one.offsetTop - (row.clientHeight - one.offsetHeight) / 2, behavior });
  }


  // ==========================================================
  //  WHOSE TURN IS IT?
  //  One big face. Its owner has to tap it, so the phone really
  //  went from hand to hand.
  // ==========================================================

  const TURN_WAIT = 700;                                   // milliseconds: the last tap of the other one is not for this page
  const BACK_SLEEPS = 1500;                                // milliseconds: so long everybody has to rest before Back listens, when a level waits

  // stay: the light goes over, and the level stays just as it is.
  function openTurn(stay = false) {
    if (stay) rememberTheRun(); else { leaveTheGame(); waits = false; }
    document.getElementById("turnName").textContent = nameOfHero(turns.heroes[turns.now]);
    turnPage.classList.toggle("waits", waits);
    parts.turnBack.disabled = waits;                       // it sleeps. drawTurn wakes it up
    setScene("turn");
    Sound.play("join");
  }

  // Somebody who still runs and jumps does not want to go back. So first every finger and every key has a rest.
  function everybodyRests() {
    const last = Math.max(justNow, keySpot.last, ...tapSpots.map(spot => spot.last));      // the last touch. A finger that is still down: Infinity (game.js)
    return performance.now() - last > BACK_SLEEPS;
  }

  // Back. Does a level wait behind this page? Then it brings you to the Pause page, as in the level: nothing gets lost, and "Keep playing" brings you here again.
  function leaveTurn() {
    if (!waits) return open();
    pausedFrom = "turn";
    showPauseButtons();
    setScene("pause");
    setTimeout(() => { if (scene === "pause") Sound.setPaused(true); }, 150);      // let the click finish
  }

  function startTurn(event) {
    const early = performance.now() - justNow;
    if (event && !event.isTrusted && keySpot.last > pressedAt) pressDown(keySpot.last, keysBefore(), { id: "keys" });      // the A button of a controller (pressRing in game.js)
    if (scene !== "turn" || early < TURN_WAIT || waits && goesOn && early < STILL_TAPPING) return;
    Sound.play("select");
    if (!waits) return start();
    waits = false;
    chosenHero = turns.heroes[turns.now];
    const { hearts } = world;                              // 0 when the light came over because they were gone
    keepGoing();
    world.hearts = Math.max(world.hearts, hearts);         // more than at the start? Then they stay. The light-up letters of My room give one at each lantern
    if (typeof Friends !== "undefined") Friends.tookIt();
  }

  // ---------- is that still the thumb that played? ----------

  // The page comes in the middle of a run, and small thumbs do not stop at once. A tap that only goes on playing must not start the turn.
  // So we remember every spot where a finger came down while you played. A tap somewhere else counts at once.
  // In such a spot the thumb has to be calm first: it is away, or it just lies there. Is the page there for a while? Then a short calm moment is enough.
  const PLAYED = { near: 40, slides: 10, forget: 3000, calm: 1200, wait: 2000, shortCalm: 400 };      // near and slides in pixels, the others in milliseconds
  // id: which finger, or "keys".   x, y: where it came down.   toX, toY: where it is now, or where it let go.   last: when it did something.   calm: how long it was calm on this page
  let spots = [];
  let pressedAt = 0, goesOn = false;                       // the last press on this page. goesOn: it was only a thumb that goes on playing

  function watchThumbs() {
    addEventListener("pointerdown", fingerDown, true);
    for (const kind of ["pointermove", "pointerup", "pointercancel"]) addEventListener(kind, fingerMoves, true);
    addEventListener("keydown", keyDown, true);
  }

  function rememberTheRun() {
    const now = performance.now();
    goesOn = false;
    spots = spots.filter(spot => spot.down || now - spot.last < PLAYED.forget);
    if (now - keySpot.last < PLAYED.forget) spots.push({ id: "keys", last: keySpot.last });      // you play with keys or a controller. All of them together are one spot (game.js)
    for (const spot of spots) spot.calm = 0;
  }

  const calmTime = (at, before) => at - Math.max(justNow, ...before.map(spot => spot.last));
  const keysBefore = () => spots.filter(spot => spot.id === "keys");

  // Somebody presses. before: the spots of the run that are right here.
  function pressDown(at, before, spot) {
    const calm = Math.max(calmTime(at, before), ...before.map(one => one.calm)), early = at - justNow;
    pressedAt = at;
    goesOn = early < TURN_WAIT || before.length > 0 && calm < (early < PLAYED.wait ? PLAYED.calm : PLAYED.shortCalm);
    if (before.length) spots.push({ ...spot, last: at, calm });
  }

  function fingerDown({ pointerId: id, pointerType, clientX: x, clientY: y, timeStamp: at }) {
    const spot = { id, x, y, toX: x, toY: y, last: at, calm: 0, down: true };
    const near = one => Math.hypot(x - one.x, y - one.y) < PLAYED.near;
    if (scene === "turn") pressDown(at, spots.filter(one => !one.down && at - one.last < PLAYED.forget && near(one)), spot);      // down: that finger lies there, so this is another one
    else if (turns.on && scene === "play" && pointerType !== "mouse") spots = [...spots.filter(one => one.down || at - one.last < PLAYED.forget), spot];
  }

  // It slides, or it lets go.
  function fingerMoves({ type, pointerId, clientX: x, clientY: y, timeStamp: at }) {
    const spot = spots.findLast(one => one.down && one.id === pointerId), lifts = type !== "pointermove";
    if (!spot || !lifts && Math.hypot(x - spot.toX, y - spot.toY) < PLAYED.slides) return;
    Object.assign(spot, { calm: Math.max(spot.calm, calmTime(at, [spot])), last: at, toX: x, toY: y, down: !lifts });
  }

  // A key that is down since the run is no new press, also when the button hears it.
  function keyDown(event) {
    if (scene !== "turn" || !KEY_NAMES[event.code] && !isEnter(event)) return;
    if (!event.repeat) pressDown(event.timeStamp, keysBefore(), { id: "keys" });
    else if (pressedAt < justNow) goesOn = true;
  }

  function drawTurn(t) {
    const canvas = turnPage.querySelector("canvas"), brush = canvas.getContext("2d"), one = turns.heroes[turns.now];
    if (parts.turnBack.disabled && everybodyRests()) parts.turnBack.disabled = false;
    brush.clearRect(0, 0, 520, 520);
    brush.save();
    brush.beginPath();
    circle(brush, 260, 260, 250);
    brush.fillStyle = "#17706a";
    brush.fill();
    brush.clip();
    glow(brush, 260, 270, 250, "255, 236, 150", 0.8);
    const size = 520 / 144, lean = calmMotion ? 0 : Math.sin(t * 3) * 0.05;
    brush.save();
    brush.translate(260, 520);
    brush.rotate(lean);
    brush.translate(-260, -520 + Math.abs(Math.sin(t * 3)) * (calmMotion ? 0 : 12));
    brush.scale(size, size);
    paintFace(brush, one.me ? one.look : null, one, t);
    brush.restore();
    if (waits) glow(brush, 404, 122, 150, "255, 236, 150", 1);
    brush.restore();
    brush.beginPath();
    circle(brush, 260, 260, 250);
    Object.assign(brush, { lineWidth: 14, strokeStyle: INK });
    brush.stroke();
    if (waits && typeof Friends !== "undefined") Friends.paintLight(brush, 404, 56, 2, t);
    const tap = t % 1.8;                                   // a big thumb shows what to do. It stands at the shoulder, so the face stays free
    drawThumb(brush, now => ({ x: 0, y: 0, down: now > 0.7 && now < 1 }), tap, 432, 388, 2);
  }


  // ==========================================================
  //  THE PICTURE: you, in the place you picked
  // ==========================================================

  const still = { key: "", canvas: document.createElement("canvas") };

  function draw(t) {
    if (scene === "turn") return drawTurn(t);
    const place = placeNow();
    paintNextCard();
    drawWays(t, place);
    const { glass } = parts, sharp = Math.min(2, devicePixelRatio || 1), wide = Math.round(glass.clientWidth * sharp), tall = Math.round(glass.clientHeight * sharp);
    if (!wide || !tall) return;
    if (glass.width !== wide || glass.height !== tall) Object.assign(glass, { width: wide, height: tall });
    const brush = glass.getContext("2d"), scale = Math.min(tall / 270, wide / 330);
    paintStill(place, wide, tall, scale);
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.drawImage(still.canvas, 0, 0);
    brush.scale(scale, scale);
    drawActors(brush, place, wide / scale, tall / scale, t);
    drawTitleWords(brush, place, wide / scale);
  }

  // The place itself does not move, so it is painted only once for each pick.
  // In a narrow picture there would be no room for you. Then the place is smaller, and you stand on the floor in front of it.
  function paintStill(place, wide, tall, scale) {
    const both = boxes.quick.how === "turns", key = [place.id, wide, tall, both, youIn(place)].join();
    if (still.key === key) return;
    Object.assign(still, { key });
    Object.assign(still.canvas, { width: wide, height: tall });
    const brush = still.canvas.getContext("2d"), high = Math.min(tall, Math.round(wide * QUICK.placeTall));
    brush.scale(scale, scale);
    brush.lineJoin = brush.lineCap = "round";
    place.picture(brush, wide / scale * (both || place.youAt ? 1 : QUICK.subject * 2), high / scale, { withYou: false });      // you stand in front, so you are not here twice
    brush.setTransform(1, 0, 0, 1, 0, 0);
    if (high < tall) paintFloor(brush, place, high - 1, wide, tall - high + 1);
    placeToasts();
  }

  // More floor, in the color it has in the picture: we take the lowest dot on the left and pull it wide.
  // When something lies in that corner, for example a mat, the color stands in FLOORS.
  const FLOORS = { wallSpace: "#8d96a3" };
  function paintFloor(brush, place, y, wide, high) {
    if (FLOORS[place.id]) box(brush, 0, y, wide, high, FLOORS[place.id]);
    else brush.drawImage(still.canvas, 1, y - 1, 1, 1, 0, y, wide, high);
  }

  // Messages stand on the lower edge of the picture, so you can still read the name of the place.
  function placeToasts() {
    const { left, bottom, width } = parts.glass.getBoundingClientRect();
    for (const [name, number] of [["Middle", left + width / 2], ["Low", bottom - 8], ["Wide", width - 16]]) document.body.style.setProperty("--picture" + name, number + "px");
  }

  function drawActors(brush, place, wide, tall, t) {
    const floor = tall - 20, both = boxes.quick.how === "turns";
    if (both) return drawTwo(brush, place, wide, tall, t);
    const x = wide * (place.youAt || (wide > tall * 2.4 ? 0.36 : 0.26));                   // in a very flat picture a bit to the right, next to your best time
    drawMe(brush, place, chosenHero, x, floor, Math.min(tall * QUICK.hero, 200), t);
    if (!isPractice()) return;
    const inFront = tall > wide * QUICK.placeTall;         // is there floor in front of the place? Then she walks there. If not, she walks behind you
    brush.save();
    brush.translate(inFront ? x + wide * 0.24 : x - 84, floor + 8);
    brush.scale(0.5, 0.5);
    drawTurtle(brush, t);
    brush.restore();
  }

  // Two people. The one with the arrow picks right now.
  function drawTwo(brush, place, wide, tall, t) {
    const floor = tall - 20, high = Math.min(tall * QUICK.hero, 200, wide * 0.36), left = wide * (place.youAt ? 0.38 : 0.16), right = wide - left, x = active ? right : left;
    glow(brush, x, floor - 60, 110, "255, 236, 150", 0.9);
    if (second) drawMe(brush, place, second, right, floor, high, t, 0.4);
    drawMe(brush, place, chosenHero, left, floor, high, t);
    drawArrow(brush, x, floor - high - 14 - Math.abs(Math.sin(t * 4)) * (calmMotion ? 0 : 10));
  }

  // In the clothes from the rail in My room. Go Gently and Día de los Muertos: there you wear your own, so the pictures show that, too.
  function dressed(who, place) { return typeof Closet === "undefined" || Closet.ownClothesAt(place) ? who : Closet.dress(who, true); }

  // One hero, moving. high: how tall. later: so that two of them do not blink at the same time.
  function drawMe(brush, place, who, x, floor, high, t, later = 0) {
    const since = t - pickedAt, moves = place.room ? QUICK_MOVES.room : QUICK_MOVES.level, beat = since * (isPractice() ? 0.6 : 1) / 1.3, part = beat % 1;
    const move = t < cheerUntil ? "dance" : moves[Math.floor(beat) % moves.length];
    const comes = calmMotion || place.room ? 1 : Math.min(1, since / 0.6);                 // you run into a new place
    const hop = move === "jump" && comes === 1 ? Math.sin(part * Math.PI) * 22 : 0;
    const at = x - (1 - comes) * (x + 90), size = high / (who.size || 64);
    if (place.room) People.mat(brush, at, floor + 5, 1.5, who.me ? Me.matColor(who.look) : "#e4572e");
    else drawShadow(brush, at, floor + 3, 46 - hop * 0.4);
    const isPose = place.room && move !== "stand" && move !== "dance";                     // a move of the class
    const h = actor(comes < 1 ? "run" : isPose ? "stand" : move, t + later);
    if (isPose) Object.assign(h, { pose: move, blend: Math.min(1, part * 5) });
    brush.save();
    brush.translate(at, floor - hop);
    brush.scale(size, size);
    drawAnyHero(brush, dressed(who, place), h, t + later);
    brush.restore();
  }

  function drawShadow(brush, x, y, wide) {
    brush.fillStyle = "rgba(43, 27, 51, 0.25)";
    brush.beginPath();
    oval(brush, x, y, wide, 7);
    brush.fill();
  }

  // The name of the place, your best time, and which mats you found there.
  // In a small picture all of it gets bigger, so the name is never lower than 15 dots of the screen.
  function drawTitleWords(brush, place, wide) {
    const dots = parts.glass.clientWidth / wide, big = Math.max(1, 0.6 / dots), room = wide / big - 28;
    brush.scale(big, big);
    writeOn(brush, place.name, 14, 24, 25, room);
    runPlugs("card", brush, place, room);
    const saved = place.counts && boxes.quick.how === "play" && best[place.id];
    if (!saved) return;
    saved.mats.forEach((got, i) => {
      brush.save();
      brush.globalAlpha = got ? 1 : 0.4;
      brush.translate(26 + i * 27, 56);
      brush.scale(0.56, 0.56);
      Art.marble(brush, { x: 0, y: 0, i }, 0);
      brush.restore();
    });
    writeOn(brush, niceTime(saved.time), 102, 57, 19, room);
  }

  // White words with a dark edge, like in the levels. Too long? Then the letters get smaller.
  function writeOn(brush, text, x, y, size, room) {
    const letters = size => { brush.font = `bold ${size}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`; };
    letters(size);
    size = Math.min(size, size * room / brush.measureText(text).width);
    letters(size);
    Object.assign(brush, { textAlign: "left", textBaseline: "middle", lineJoin: "round", lineWidth: size / 3.6, strokeStyle: INK, fillStyle: "#fff" });
    brush.strokeText(text, x, y);
    brush.fillText(text, x, y);
  }


  // ==========================================================
  //  SMALL PICTURES
  // ==========================================================

  // A face in a circle of 144 dots. People you made look out on the color of their mat.
  function paintFace(brush, look, hero, t = 0) {
    brush.save();
    if (look) {
      box(brush, 0, 0, 144, 144, Art.kit.lighter(Me.matColor(look), 0.35));
      Me.face(brush, look, 72, 78, 96);
    } else {
      box(brush, 0, 0, 144, 144, "#ffe3b0");
      const isPerson = FOUNDERS.includes(hero.id), size = (isPerson ? 236 : 122) / (hero.size || 64);      // the founders are tall, so we only see their heads
      brush.translate(72, isPerson ? 252 : 134);
      brush.scale(size, size);
      drawAnyHero(brush, hero, actor("stand", t), t);
    }
    brush.restore();
  }

  // Draws a shape twice: first with a thick light edge, so you can see it on every picture.
  function twice(brush, light, paint) {
    brush.lineJoin = brush.lineCap = "round";
    if (light) paint((trace, color, wide) => inked(brush, trace, CREAM, wide + 13, CREAM));
    paint((trace, color, wide) => inked(brush, trace, color, wide, INK));
  }

  // You run here. The middle of the sole is at 0, 0, and the toe looks to the right.
  function paintShoe(brush, color, light) {
    twice(brush, light, ink => {
      ink(() => { brush.moveTo(-44, -6); brush.quadraticCurveTo(-50, -34, -40, -52); brush.quadraticCurveTo(-28, -40, -12, -54); brush.quadraticCurveTo(2, -30, 28, -24); brush.quadraticCurveTo(50, -20, 50, -6); brush.closePath(); }, color, 6);
      ink(() => roundBox(brush, -50, -11, 104, 14, 7), "#fff", 6);
      ink(() => { for (const x of [-9, 3, 15]) { brush.moveTo(x, -45 + (x + 9) * 0.75); brush.lineTo(x - 9, -33 + (x + 9) * 0.75); } }, "#fff", 5);
    });
  }

  // You stand here: a yoga mat, rolled up at one end.
  function paintMat(brush, color, light) {
    twice(brush, light, ink => {
      ink(() => polygon(brush, [-34, -20, 40, -20, 56, 0, -34, 0]), color, 6);
      ink(() => circle(brush, -34, -18, 18), color, 6);
      ink(() => circle(brush, -34, -18, 7), "#fff", 5);
    });
  }

  // She has all the time in the world, and her shell is a yoga mat.
  function drawTurtle(brush, t) {
    const walk = calmMotion ? 0 : Math.sin(t * 4), skin = "#a8d672", shell = "#17a387";
    brush.save();
    brush.lineJoin = brush.lineCap = "round";
    brush.translate(0, -Math.abs(walk) * 2);
    for (const [x, side] of [[-34, 1], [26, -1], [-20, -1], [40, 1]]) inked(brush, () => roundBox(brush, x - 9 + walk * 5 * side, -24, 18, 25, 8), skin, 5, INK);
    inked(brush, () => polygon(brush, [-54, -26, -74, -18, -52, -14]), skin, 5, INK);
    inked(brush, () => { brush.moveTo(46, -18); brush.quadraticCurveTo(62, -30, 58, -52); brush.arc(76, -56, 20, Math.PI, 0.9); brush.quadraticCurveTo(80, -14, 46, -14); }, skin, 5, INK);
    inked(brush, () => { brush.moveTo(-60, -20); brush.bezierCurveTo(-56, -92, 46, -92, 54, -20); brush.closePath(); }, shell, 5, INK);
    for (const x of [-32, -2, 28]) inked(brush, () => polygon(brush, [x - 11, -34, x - 6, -50 - (x === -2 ? 8 : 0), x + 6, -50 - (x === -2 ? 8 : 0), x + 11, -34]), "#5fd0b0", 4, INK);
    inked(brush, () => roundBox(brush, -64, -26, 122, 11, 5), "#ffd23f", 5, INK);
    inked(brush, () => { brush.moveTo(57, -64); brush.quadraticCurveTo(76, -72, 95, -62); brush.lineTo(95, -55); brush.quadraticCurveTo(76, -64, 57, -56); brush.closePath(); }, "#ff5d8f", 4, INK);      // a headband, like on Saturday mornings
    brush.beginPath();
    circle(brush, 83, -48, 3.6);
    brush.fillStyle = INK;
    brush.fill();
    brush.beginPath();
    brush.arc(80, -43, 9, 0.5, 1.7);
    brush.lineWidth = 3.5;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.restore();
  }

  // Two thumbs of two people.
  function paintThumbs(brush, t) {
    for (const [side, skin, nail] of [[-1, "#9a5b38", "#d9a583"], [1, "#f0b98c", "#ffe3cd"]]) {
      brush.save();
      brush.translate(60 + side * 25, 94 - Math.max(0, Math.sin(t * 5 + side)) * (calmMotion ? 0 : 7));
      brush.rotate(side * -0.2);
      inked(brush, () => roundBox(brush, -17, -70, 34, 90, 17), skin, 5, INK);
      inked(brush, () => roundBox(brush, -9, -63, 18, 22, 8), nail, 3.5, INK);
      brush.restore();
    }
  }

  function drawArrow(brush, x, y) { inked(brush, () => polygon(brush, [x - 15, y - 16, x + 15, y - 16, x, y + 5]), YELLOW, 5, INK); }

  // The three ways to play. The runner is you.
  function drawWays(t, place) {
    const you = dressed(chosenHero, place);
    for (const one of parts.how.children) {
      const brush = one.firstChild.getContext("2d"), way = one.dataset.way, time = one.classList.contains("on") ? t : 0.1;
      brush.clearRect(0, 0, 120, 88);
      if (way === "turns") { paintThumbs(brush, time); continue; }
      brush.save();
      brush.translate(way === "play" ? 60 : 52, 82);
      if (way === "practice") { brush.scale(0.8, 0.8); drawTurtle(brush, time); }
      else { const size = 74 / (chosenHero.size || 64); brush.scale(size, size); drawAnyHero(brush, you, actor("run", time), time); }
      brush.restore();
    }
  }

  // Chalk on a board: a mirror for somebody new, and a pencil for the drawing studio.
  function chalk(brush, wide) { Object.assign(brush, { lineWidth: wide, strokeStyle: CREAM, fillStyle: CREAM, lineJoin: "round", lineCap: "round" }); brush.beginPath(); }
  function paintMirror(brush) {
    chalk(brush, 7);
    oval(brush, 72, 58, 31, 37);
    brush.moveTo(72, 96);
    brush.lineTo(72, 122);
    brush.stroke();
    chalk(brush, 6);
    brush.moveTo(72, 44);
    brush.lineTo(72, 74);
    brush.moveTo(57, 59);
    brush.lineTo(87, 59);                                  // a plus: one more
    brush.stroke();
  }
  function paintPencil(brush) {
    chalk(brush, 7);
    polygon(brush, [40, 106, 47, 80, 94, 33, 112, 51, 65, 98]);
    brush.moveTo(82, 45);
    brush.lineTo(100, 63);
    brush.stroke();
  }
  function paintArrowBack(brush) {
    chalk(brush, 9);
    brush.arc(74, 76, 28, -2.4, 2.4);
    brush.moveTo(30, 62);
    brush.lineTo(52, 56);
    brush.lineTo(56, 80);
    brush.stroke();
  }
  function paintSmallPencil(brush) {
    brush.scale(3, 3);
    brush.fillStyle = INK;
    brush.fill(new Path2D("M3 21l1.5-6L15.5 4l4.5 4.5L9 19.500z"));
  }
  function paintNameTag(brush) {
    inked(brush, () => roundBox(brush, 7, 14, 58, 44, 9), "#fff", 5, INK);
    box(brush, 9, 16, 54, 12, "#e4572e");
    Object.assign(brush, { lineWidth: 5, strokeStyle: INK, lineCap: "round", lineJoin: "round" });
    brush.beginPath();
    brush.moveTo(17, 46);
    for (const [x, y] of [[24, 38], [30, 48], [37, 38], [43, 47], [54, 42]]) brush.lineTo(x, y);
    brush.stroke();
  }
  function paintStart(brush, at) {
    if (!at) { brush.translate(35, 56); brush.scale(0.56, 0.56); return paintShoe(brush, "#e4572e"); }
    for (let i = 0; i < at; i++) Art.lantern(brushAt(brush, at === 1 ? 24 : 12 + i * 30, 66, 0.52), { x: 0, y: 0, lit: 1 }, 0);
  }
  function brushAt(brush, x, y, size) { brush.setTransform(size, 0, 0, size, x, y); return brush; }

  // ---------- the cards of the levels that have no lamp ----------

  function onCard(brush, wide, tall, sky, ground, paint) {
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    box(brush, 0, 0, wide, tall, sky);
    box(brush, 0, tall * 0.8, wide, tall * 0.2, ground);
    line(brush, 0, tall * 0.8, wide, tall * 0.8, 3, INK);
    brush.lineJoin = brush.lineCap = "round";
    brush.translate(wide / 2, tall * 0.86);
    const size = Math.min(wide / 264, tall / 176);
    brush.scale(size, size);
    paint();
    brush.restore();
  }

  const PICTURES = {
    // The board with a big jump on it.
    warmup: (brush, wide, tall) => onCard(brush, wide, tall, "#8fd0ee", "#8cc25f", () => {
      for (const x of [-48, 48]) inked(brush, () => roundBox(brush, x - 6, -60, 12, 66, 4), "#b5713a", 5, INK);
      inked(brush, () => roundBox(brush, -82, -132, 164, 92, 10), CREAM, 6, INK);
      Object.assign(brush, { lineWidth: 9, strokeStyle: "#17876f" });
      brush.beginPath();
      brush.moveTo(-52, -62);
      brush.quadraticCurveTo(-6, -148, 34, -72);
      brush.stroke();
      inked(brush, () => polygon(brush, [16, -82, 50, -88, 38, -56]), "#17876f", 5, INK);
      People.mat(brush, 0, 12, 1.8, "#ff5d8f");
    }),
    // Graduation Night: a candle, and the paper with a gold star.
    graduation: (brush, wide, tall) => onCard(brush, wide, tall, "#f3a9c4", "#a5718f", () => {
      for (const [x, high] of [[-86, 40], [-62, 58], [66, 52], [90, 34]]) {
        glow(brush, x, -high - 12, 34, "255, 220, 130", 0.9);
        inked(brush, () => roundBox(brush, x - 9, -high, 18, high, 4), "#fff8e6", 5, INK);
        inked(brush, () => { brush.moveTo(x, -high - 24); brush.quadraticCurveTo(x + 11, -high - 8, x, -high - 3); brush.quadraticCurveTo(x - 11, -high - 8, x, -high - 24); }, YELLOW, 4, INK);
      }
      inked(brush, () => roundBox(brush, -42, -112, 84, 110, 6), CREAM, 6, INK);
      for (const y of [-34, -22]) line(brush, -24, y, 24, y, 4, "#c9b08a");
      inked(brush, () => star(brush, 0, -68, 5, 27, 12, 0), YELLOW, 5, INK);
    }),
    dusk: (brush, wide, tall) => onCard(brush, wide, tall, "#ff9d6e", "#8b5a86", () => {
      brush.fillStyle = "#fff1a8";
      brush.beginPath();
      circle(brush, 66, -90, 26);
      brush.fill();
      for (const [x, color] of [[-108, "#e4572e"], [-72, "#17b890"], [-36, YELLOW], [0, "#4cc9f0"], [36, "#ff5d8f"], [72, "#8f5bd6"]]) inked(brush, () => polygon(brush, [x, -132, x + 32, -132, x + 16, -106]), color, 4, INK);
      brush.scale(1.45, 1.45);
      drawAnyHero(brush, { kind: "top" }, actor("stand", 0.4), 0.4);
    }),
    night: (brush, wide, tall) => onCard(brush, wide, tall, "#27396f", "#2f7f9c", () => {
      brush.fillStyle = "#fff6d0";
      for (const [x, y, size] of [[70, -108, 17], [-96, -112, 3], [-60, -70, 3], [104, -60, 3], [40, -132, 3]]) { brush.beginPath(); circle(brush, x, y, size); brush.fill(); }
      brush.translate(-14, 0);
      brush.scale(1.12, 1.12);
      Art.lantern(brush, { x: 0, y: 0, lit: 1 }, 0);
    }),
    dawn: (brush, wide, tall) => onCard(brush, wide, tall, "#ffc3cf", "#8fc48b", () => {
      Object.assign(brush, { lineWidth: 5, strokeStyle: INK });
      brush.beginPath();
      brush.moveTo(8, -58);
      brush.bezierCurveTo(30, -30, -44, -34, -60, 0);
      brush.stroke();
      brush.translate(14, -92);
      brush.rotate(0.22);
      inked(brush, () => polygon(brush, [0, -44, 36, -6, 0, 44, -36, -6]), YELLOW, 6, INK);
      inked(brush, () => polygon(brush, [0, -44, 36, -6, 0, -6]), "#e4572e", 5, INK);
      inked(brush, () => polygon(brush, [0, 44, -36, -6, 0, -6]), "#17b890", 5, INK);
    })
  };

  // A new level that brings no picture of its own: its place from far away, and the bell.
  function paintFarAway(brush, wide, tall, theme) {
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    brush.scale(tall / 400, tall / 400);
    brush.translate(0, -100);
    Art.background(brush, { x: 500, y: 0, w: wide * 400 / tall, h: 540 }, theme, 2);
    box(brush, 0, 440, wide * 400 / tall, 60, Art.themes[theme].cap);
    Art.bell(brush, { x: wide * 200 / tall, y: 440, ring: 0, onMap: true }, 2);
    brush.restore();
  }

  // ---------- the button on the first screen ----------

  // A running shoe next to a mat. Under the words is the face and the place you picked last.
  let shown = "";
  function drawButton(t) {
    const brush = document.getElementById("quickButton").getContext("2d"), hop = calmMotion ? 0 : Math.max(0, Math.sin(t * 3)) * 10;
    brush.clearRect(0, 0, 320, 200);
    brush.save();
    brush.translate(232, 176);
    brush.scale(1.5, 1.5);
    paintMat(brush, "#17b890");
    brush.restore();
    brush.save();
    brush.translate(102, 178 - hop);
    brush.rotate(-hop * 0.012);
    brush.scale(1.75, 1.75);
    paintShoe(brush, "#e4572e");
    brush.restore();
    const now = [chosenHero.id, chosenHero.me && JSON.stringify(chosenHero.look), boxes.quick.where].join();
    if (now === shown) return;
    shown = now;
    document.getElementById("quickPlace").textContent = placeNow().name;
    paintRoundFace(document.getElementById("quickFace").getContext("2d"));
  }

  function paintRoundFace(brush) {
    brush.clearRect(0, 0, 144, 144);
    brush.save();
    brush.beginPath();
    circle(brush, 72, 72, 67);
    brush.clip();
    paintFace(brush, chosenHero.me ? chosenHero.look : null, chosenHero);
    brush.restore();
    brush.beginPath();
    circle(brush, 72, 72, 67);
    Object.assign(brush, { lineWidth: 9, strokeStyle: INK });
    brush.stroke();
  }


  // ==========================================================
  //  HOW THE TWO PAGES LOOK
  // ==========================================================

  const LOOK = `
  #quick {
    --face: clamp(62px, 10.6vh, 80px);
    --card: clamp(104px, 31vw, 132px);
    --edge: 14px;
    gap: 8px;
    padding: calc(10px + var(--top)) calc(var(--edge) + var(--right)) calc(12px + var(--bottom)) calc(var(--edge) + var(--left));
    grid-template: "head" auto "glass" minmax(0, 1fr) "who" auto "where" auto "how" auto "go" auto / minmax(0, 1fr);
    align-content: stretch;
    overflow: hidden;
  }
  #quick button { min-width: 0; }
  #quick header { grid-area: head; flex-wrap: nowrap; gap: 8px; }
  #quick h2 { font-size: clamp(22px, 6.6vw, 34px); white-space: nowrap; }
  #quick header button { min-height: 44px; padding: 4px 13px; font-size: 17px; }

  /* The big picture, and the white strip under it. */
  #quickGlass {
    grid-area: glass; position: relative; min-height: 0;
    display: grid; grid-template-rows: minmax(0, 1fr) auto;
    border: 4px solid #2b1b33; background: #fff4e1; color: #2b1b33;
  }
  #quickView { position: relative; min-height: 0; overflow: hidden; }
  #quickPicture { position: absolute; inset: 0; width: 100%; height: 100%; }
  #quickUnder {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    border-top: 4px solid #2b1b33; padding: 4px 12px 5px; min-height: 54px;
  }
  #quickWords { flex: 1; font-size: 15px; line-height: 1.25; overflow-wrap: anywhere; }
  #quickWords b { font-size: 19px; }
  #quickMirror, #quickName { flex: none; width: 48px; height: 44px; min-height: 0; padding: 6px; box-shadow: none; }
  #quickMirror canvas, #quickName canvas, #quickFrom canvas { width: 100%; height: 100%; object-fit: contain; }
  #quickFrom { display: flex; gap: 7px; flex: none; }
  #quickFrom button { width: 48px; height: 44px; min-height: 0; padding: 0; box-shadow: none; }
  #quickFrom .on { background: #ffd23f; }

  /* Two people: each half of the picture is a button you do not see. */
  #quick .quickOne { position: absolute; left: 0; bottom: 0; width: 42%; height: 82%; background: none; border: 0; box-shadow: none; }
  #quick .quickOne[data-who="1"] { left: auto; right: 0; }
  .quickOne canvas { display: none; }

  /* Who and where: two rows to slide. */
  #quickWho, #quickWhere {
    display: flex; gap: 11px; position: relative;
    padding: 6px var(--edge); margin-inline: calc(-1 * var(--edge));
    overflow: auto hidden; touch-action: pan-x; overscroll-behavior: contain;
    scrollbar-width: none; -webkit-overflow-scrolling: touch;
  }
  #quickWho::-webkit-scrollbar, #quickWhere::-webkit-scrollbar { display: none; }
  #quickWho { grid-area: who; }
  #quickWho button { flex: none; width: var(--face); height: var(--face); min-height: 0; padding: 0; border-radius: 50%; overflow: hidden; box-shadow: none; }
  #quickWho canvas { width: 100%; height: 100%; }
  #quickWho .on { box-shadow: 0 0 0 6px #ffd23f; }
  #quickWho .chalk { background: none; border: 3px dashed #fff4e1; }
  #quickWhere { grid-area: where; gap: 10px; }
  #quickWhere button {
    flex: none; width: var(--card); min-height: 0; padding: 0; overflow: hidden;
    text-align: left; font-size: 16px; line-height: 1.15; box-shadow: none;
  }
  #quickWhere canvas { width: 100%; aspect-ratio: 3 / 2; border-bottom: 3px solid #2b1b33; background: #2b1b33; }
  #quickWhere span { display: block; padding: 3px 7px 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #quickWhere .on { background: #ffd23f; box-shadow: 0 0 0 5px #ffd23f; }

  /* How, and Go. */
  #quickHow { grid-area: how; display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
  #quickHow button {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    min-height: 62px; padding: 3px 4px 4px; font-size: 16px; line-height: 1.05;
  }
  #quickHow canvas { width: 54px; height: 40px; flex: none; }
  #quickHow .on { background: #ffd23f; }
  #quickGo {
    grid-area: go; display: flex; align-items: center; justify-content: center; gap: 8px;
    min-height: 62px; margin-top: 3px; font-size: 34px; line-height: 1;
  }
  #quickGo canvas { width: 1em; height: 1em; }

  /* Messages stand on the lower edge of the picture (see placeToasts). */
  body[data-scene="quick"] #toast {
    left: var(--pictureMiddle, 50%); right: auto; top: var(--pictureLow, 50%); bottom: auto;
    transform: translate(-50%, -100%); max-width: var(--pictureWide, 92vw);
  }

  /* On a phone there is no room for the lanterns and everything else. The name tag is back when you play. */
  @media (max-width: 480px), (orientation: landscape) and (max-height: 560px) { .lanterns #quickName { display: none; } }

  /* A tall phone has room for two lines, so you can read the whole name of a place. */
  @media (orientation: portrait) and (max-width: 639px) and (min-height: 660px) {
    #quick { --card: clamp(118px, 33vw, 138px); }
    #quickWhere span { white-space: normal; min-height: calc(2.3em + 7px); }
  }

  /* A very narrow phone. */
  @media (max-width: 370px) {
    #quick { --card: 110px; }
    #quickWhere span { padding-inline: 5px; }
    #quick header button { padding: 4px 9px; font-size: 16px; }
    #quickUnder { min-height: 50px; }
    #quickWords { font-size: 14px; }
    #quickWords span { display: none; }
    .lanterns #quickMirror { display: none; }
    #quickHow button { min-height: 52px; font-size: 15px; padding-inline: 1px; }
    #quickHow canvas { width: 43px; height: 31px; }
    #quickGo { min-height: 52px; font-size: 28px; }
  }

  /* A phone held sideways: the picture on the left, everything else on the right. */
  @media (orientation: landscape) and (max-height: 560px) {
    #quick {
      --face: clamp(48px, 18vh, 62px);
      --edge: 12px;
      gap: 5px 12px;
      padding: calc(6px + var(--top)) calc(var(--edge) + var(--right)) calc(9px + var(--bottom)) calc(var(--edge) + var(--left));
      grid-template: "glass head head" auto "glass who who" auto "glass where where" minmax(0, 1fr) "glass how go" auto / minmax(190px, 36%) minmax(0, 1fr) auto;
    }
    #quick h2 { font-size: 25px; }
    #quickWho, #quickWhere { padding: 5px 6px; margin-inline: -6px calc(-1 * var(--edge)); }
    #quickWho .on { box-shadow: 0 0 0 5px #ffd23f; }
    #quickWhere button { width: auto; height: 100%; aspect-ratio: 3 / 2; }
    #quickWhere canvas { height: 100%; border: 0; }
    #quickWhere span { display: none; }                    /* the name is on the big picture */
    #quickHow button { min-height: 48px; font-size: 16px; flex-direction: row; gap: 3px; }
    #quickHow canvas { width: 38px; height: 28px; }
    #quickGo { min-height: 48px; min-width: 104px; font-size: 27px; margin: 0; }
    #quickUnder { padding: 2px 8px 3px; min-height: 50px; }
    #quickWords { font-size: 16px; line-height: 1.2; }
    #quickWords b { font-size: 17px; }
    .lanterns #quickWords { display: none; }              /* you are in the picture, and your face has the ring */
    .lanterns #quickFrom { margin: auto; }
  }
  @media (orientation: landscape) and (max-height: 560px) and (max-width: 800px) {
    #quickHow button { gap: 2px; padding-inline: 2px; font-size: 15px; }
    #quickHow canvas { width: 30px; height: 22px; }
    #quickGo { min-width: 92px; }
  }
  @media (orientation: landscape) and (max-height: 560px) and (max-width: 680px) {
    .lanterns #quickMirror { display: none; }
    #quickHow { gap: 5px; }
    #quickHow button { flex-direction: column; gap: 0; padding: 1px; font-size: 14px; }
    #quickHow canvas { width: 33px; height: 24px; }
    #quickGo { min-width: 78px; font-size: 22px; }
    #quickGo canvas { display: none; }
    #quickUnder:has(#quickMirror:not([hidden])) #quickWords span { display: none; }      /* beside your two buttons there is only room for your name */
  }

  /* A tablet or a laptop: all faces and all places at once. */
  @media (orientation: landscape) and (min-width: 900px) and (min-height: 561px) {
    #quick {
      --face: 67px;
      --card: 128px;
      --edge: 26px;
      gap: 14px 26px;
      padding-block: calc(18px + var(--top)) calc(22px + var(--bottom));
      grid-template: "head head" auto "glass who" auto "glass where" minmax(0, 1fr) "how where" auto "go where" auto / minmax(0, 0.72fr) minmax(0, 1fr);
    }
    #quick header button { font-size: 19px; padding-inline: 20px; }
    #quickUnder { padding: 8px 16px; min-height: 76px; }
    #quickWords { font-size: 18px; }
    #quickWords b { font-size: 24px; }
    #quickWho, #quickWhere { flex-wrap: wrap; align-content: start; margin: 0; padding: 7px; overflow: hidden auto; touch-action: pan-y; }
    #quickWho { max-height: 268px; }
    #quickWhere { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); grid-auto-rows: max-content; gap: 12px; }
    #quickWhere button { width: auto; }
    #quickWhere button { font-size: 15px; }
    #quickWhere span { white-space: normal; min-height: 2.75em; padding-inline: 5px; }
    #quickHow button { min-height: 82px; font-size: 19px; }
    #quickHow canvas { width: 72px; height: 52px; }
    #quickGo { min-height: 74px; font-size: 40px; }
  }
  @media (orientation: portrait) and (min-width: 640px) {
    #quick { --face: 92px; --card: 176px; --edge: 24px; gap: 14px; }
    #quickWords { font-size: 18px; }
    #quickWhere button { font-size: 17px; }
    #quickHow button { min-height: 72px; font-size: 21px; }
    #quickGo { min-height: 80px; font-size: 42px; }
  }

  /* Whose turn is it? The face is as big as the page lets it be: --rest is the height that everything else needs. */
  #turn { --high: 100vh; --rest: 250px; align-content: safe center; justify-items: center; }
  @supports (height: 100dvh) { #turn { --high: 100dvh; } }      /* iPhones: only the part you can really see */
  #turn .main { display: grid; justify-items: center; gap: 4px; padding: 16px 26px 18px; font-size: 24px; max-width: 100%; }
  #turn .main canvas { width: min(62vw, calc(var(--high) - var(--rest) - var(--top) - var(--bottom)), 420px); aspect-ratio: 1; }
  #turn b { font-size: clamp(30px, 9vmin, 48px); line-height: 1.1; }
  #turnName { overflow-wrap: anywhere; }
  body[data-scene="turn"] #toast { top: calc(10px + var(--top)); bottom: auto; }

  /* A level waits: Back stands above the face, far away from Jump and Spin, and a message comes under the face. While Back sleeps you see through it. */
  #turnBack:disabled { opacity: .4; pointer-events: none; }
  body[data-scene="turn"] #turn.waits ~ #toast { top: auto; bottom: calc(8px + var(--bottom)); }
  @media (orientation: portrait), (min-height: 561px) {
    #turn.waits { justify-content: center; padding-bottom: calc(130px + var(--bottom)); }
    #turn.waits #turnBack { order: -1; justify-self: start; min-width: 110px; }
  }

  /* Sideways: the words are next to the face, and Back is next to them. */
  @media (orientation: landscape) and (max-height: 560px) {
    #turn { --rest: 72px; grid-template-columns: auto auto; justify-content: center; align-items: end; gap: 14px 18px; }
    #turn .main { grid-template: "face words" 1fr "face name" 1fr / auto auto; gap: 2px 20px; padding: 10px 24px 10px 14px; text-align: left; justify-items: start; }
    #turn .main canvas { grid-area: face; width: min(34vw, calc(var(--high) - var(--rest) - var(--top) - var(--bottom)), 420px); }
    #turn b { align-self: end; white-space: nowrap; }
    #turnName { align-self: start; max-width: 200px; }
    #turnBack { min-width: 110px; }
    #turn.waits #turnBack { align-self: start; }           /* a level waits: Back goes up, where Pause is. There is no Spin and no Jump */
    body[data-scene="turn"] #toast { left: auto; right: calc(12px + var(--right)); transform: none; max-width: 190px; }
  }
  `;

  return { add, open, whoInStory, isOn, isTurns: () => isOn() && turns.on, levelOver, heartsOut, pass, other: () => turns.heroes[1 - turns.now], next, draw, drawButton, places };
})();
