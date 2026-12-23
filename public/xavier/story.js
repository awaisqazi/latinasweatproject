// ============================================================
//  STORY: twenty-one lamps on one string.
//  A lamp is a chapter. A chapter is a list of STEPS, and
//  nextStep() goes to the next one. Nothing else in the game
//  moves the story forward.
//
//  Want to change a chapter? Each one has its own file:
//  story/lamp-opening.js, story/lamp-chain.js and so on.
// ============================================================

// The order of the story. Do you add a lamp of your own? As long as its chapter is not written, it is simply not there.
const LAMPS = ["opening", "chain", "villita", "shelter", "parks", "studio", "handover", "training", "lawn", "fall", "doors", "loud",
               "graduation", "firstclass", "sweatfest", "wall", "gala", "popups", "ddlm", "muralpark", "nextpage"];
const CHAPTERS = {};
const STEPS = {};
const UNWRITTEN = {};                    // chapters that are only a stand-in so far. Today every chapter is written

function addChapter(chapter) {
  if (!LAMPS.includes(chapter.id)) return console.warn("story.js has no lamp called", chapter.id);
  if (CHAPTERS[chapter.id]) return console.warn("There are two chapters called", chapter.id);
  CHAPTERS[chapter.id] = chapter;
  for (const card of chapter.quick || []) Quick.add({ id: chapter.id, ...card });
}

// A chapter that is not written yet. Only the test tools see it, never somebody who plays.
function standIn(chapter) {
  UNWRITTEN[chapter.id] = true;
  if (window.STAND_INS) addChapter(chapter);
}

// A new kind of step. action has to call nextStep() in the end.
function addStep(kind, action) { STEPS[kind] = action; }

const Story = (() => {
  let on = false, chapter = null, stepNow = -1, replay = false, been = false, wanted = null, hero = null, ticket = 0, detour = null;
  BOX_TIDY.story(boxes.story);                             // now we know all lamps

  const VISIT = "visit:";                                  // a room in the middle of a level. Its bookmark is this, your clock in the level, and how many lanterns are lit: "visit:83:2"
  const nameOf = step => step ? step[0] + ":" + (["string", "number"].includes(typeof step[1]) ? step[1] : "") : "";
  const findMark = mark => chapter.steps.findIndex(step => step[0] === "mark" && step[1] === mark);

  // ---------- who am I in the Story? ----------
  // First Margarita. Later the person you made, or a hero of yours: boxes.story.me knows which one.

  // The place of this person among the people you made, 0 to 3. -1: it is not one of them.
  function mySlot() {
    const { me } = boxes.story;
    return Me.people().findIndex((look, i) => me && [look.uid, "me-" + (i + 1)].includes(me));
  }

  // null means: nobody yet. Then we ask. It is never Margarita by mistake.
  async function findMe() {
    const { me } = boxes.story, slot = mySlot();
    if (slot >= 0) return Me.hero(Me.people()[slot], "story");
    if (!me) return null;
    const found = await findHero(me);
    return found.id === me ? found : null;
  }

  // Did nobody pick another hero yet, or was it somebody you made before? Then you are this new person on the first screen and in Quick play, too.
  function becomePerson(slot, isNew) {
    boxes.story.me = Me.people()[slot].uid || "me-" + (slot + 1);
    keepBox("story");
    if (chosenHero.id === "margarita" || isNew && chosenHero.me) {
      Me.choose(slot);
      HeroShelf.choose("me-" + (slot + 1));
      findHero("me-" + (slot + 1)).then(one => { chosenHero = one; });
    }
    return Me.hero(Me.people()[slot], "story");
  }

  // Somebody said bye, and the others moved up one place.
  function movedUp(slot) {
    const mine = Number((/^me-(\d)$/.exec(boxes.story.me) || [])[1]);
    if (mine > slot + 1) { boxes.story.me = "me-" + (mine - 1); keepBox("story"); }
  }

  // The mirror. With four people on this phone somebody has to change, so first you say who.
  // wish: { title, last } are the first words and the last words of the mirror (maker.js). last: "" says nothing.
  function askWho(then, wish = {}) {
    const slot = mySlot(), full = Me.people().length >= ME_NAMES.length;
    const mirror = at => Maker.open({ ...wish, slot: at, back: false, after: (look, place) => then(hero = becomePerson(place, slot < 0)) });
    if (slot < 0 && full) return askWhoChanges(mirror);
    mirror(slot < 0 ? undefined : slot);
  }

  // ---------- opening a lamp ----------

  // The Story button: on with the bookmark, or the first lamp that is not lit yet.
  // All of them are lit? Then you see the string, or the page that says: more is on its way.
  function goOn() {
    takeBookmark();
    const id = whereNow();
    if (!id) return isWhole() ? Lamps.open() : moreIsComing();
    if (id === boxes.story.waits.lamp) comeBack();
    openLamp(id, id === boxes.story.lamp ? bookmark(id) : {});
  }

  // The lamp where your story goes on. "" when every chapter that is written is lit.
  // You left a lamp far ahead in the middle of it? Then it is still the place that waits for you.
  function whereNow() {
    const { lamp } = myPlace();
    if (CHAPTERS[lamp] && !finished(lamp)) return lamp;
    return LAMPS.find(id => CHAPTERS[id] && !isLit(id)) || "";
  }

  // You tapped a lamp on the string. A lit one you play again, and your bookmark stays where it is.
  // A dark one that is not your turn yet? You may play it, too. Your place waits, and when that lamp shines you are back there.
  // You stopped in the middle of that one? A tap on it goes on there. The Story button and Xochi stay with the place that waits.
  function playLamp(id) {
    takeBookmark();
    const now = whereNow(), waiting = myPlace() !== boxes.story;
    if (waiting && id === now) comeBack();
    else if (id !== now && !isLit(id) && !waiting) { boxes.story.waits = now === boxes.story.lamp ? placeNow() : { lamp: now, step: 0, stepName: "" }; keepBox("story"); }
    openLamp(id, id === boxes.story.lamp && !finished(id) ? bookmark(id) : { replay: id !== whereNow() && isLit(id) });
  }
  // Your bookmark, or the place that waits while the bookmark is in a lamp far ahead.
  function myPlace() {
    const { waits, done } = boxes.story;
    return CHAPTERS[waits.lamp] && !done.includes(waits.lamp) ? waits : boxes.story;
  }
  const placeNow = () => { const { lamp, step, stepName } = boxes.story; return { lamp, step, stepName }; };
  function comeBack() { Object.assign(boxes.story, boxes.story.waits, { waits: {} }); keepBox("story"); }

  // done is only full when the bookmark has nothing left to say.
  function finished(lamp) { return boxes.story.done.includes(lamp) && boxes.story.stepName === "done"; }

  // Steps were added since last time? Then the name still finds the place.
  function bookmark(lamp, { step, stepName } = boxes.story) {
    if (!CHAPTERS[lamp]) return {};
    const { steps } = CHAPTERS[lamp];
    if (stepName.startsWith(VISIT)) return { step: steps[step] ? step : 0, visit: stepName.slice(VISIT.length).split(":").map(Number) };
    if (!stepName || nameOf(steps[step]) === stepName) return { step: steps[step] ? step : 0 };
    return { step: Math.max(0, steps.findIndex(one => nameOf(one) === stepName)) };
  }

  // how.replay: this lamp is lit already. Then your bookmark stays where it is.
  // Finding a hero takes a moment. Two fast taps? Only the newest ticket starts.
  async function openLamp(id, how = {}) {
    const mine = ++ticket, next = CHAPTERS[id];
    if (!next) return moreIsComing();
    const found = how.person || (next.you ? await findMe() : await findHero("margarita"));
    if (mine !== ticket) return;
    if (!found) return whoIsIt(id, how);
    Object.assign(Story, { spanish: false });
    hero = found;
    chapter = next;
    on = true;
    replay = Boolean(how.replay);
    been = !replay && !how.step && isLit(id);              // you played this level before there was a Story
    wanted = null;
    stepNow = (how.step || 0) - 1;
    const mark = chapter.begin ? chapter.begin() : "";
    if (mark) stepNow = findMark(mark) - 1;
    nextStep();
    if (!mark && how.visit) walkOn(...how.visit);
  }

  // You closed the game in a room in the middle of this level. That room does not open again by itself:
  // you stand at your last lantern, as if you fell, and your clock goes on. So you choose if you want to go in once more.
  function walkOn(time, lanterns) {
    const lit = chapter.steps[stepNow][0] === "level" ? world.lanterns.slice(0, lanterns || 0) : [], last = lit[lit.length - 1];
    if (!last) return;                                     // no lantern yet? Then you are at the start, and that is fine
    for (const one of lit) one.lit = true;
    Object.assign(world, { time: time || 0, checkpoint: { x: last.x, y: last.y } });
    keepGoing();
  }

  // This lamp is about you, and nobody knows who you are yet. First the lamp where you sit down on the empty mat, then this one.
  // You left there without a face? Then the mirror asks, once.
  function whoIsIt(id, how) {
    if (CHAPTERS.handover && id !== "handover" && !how.asked) {
      detour = { id, how: { ...how, asked: true } };
      return openLamp("handover", { replay: Boolean(how.replay) });
    }
    askWho(person => openLamp(id, { ...how, person }));
  }

  // ---------- going on ----------

  function nextStep() {
    if (!on) return;                                       // Quick play never moves the story
    if (wanted !== null) { stepNow = wanted - 1; wanted = null; }
    const step = chapter.steps[++stepNow];
    if (!step) return lampDone();
    remember(chapter.id, stepNow, nameOf(step));
    const [kind, ...more] = step;
    if (!STEPS[kind]) { console.warn("story.js does not know the step", kind); return nextStep(); }
    STEPS[kind](...more);
  }

  function remember(lamp, step, stepName) {
    if (replay) return;
    hearBox("story");
    if (isBehind({ lamp, step, stepName })) return;
    Object.assign(boxes.story, { lamp, step, stepName });
    keepBox("story");
    markFromOtherTab = false;
  }

  // Is the game open in two tabs, and the other one is further in the story? Then its bookmark stays.
  // In one tab you may go back as you like: to the door of the fall, or to play a level again.
  const howFar = ({ lamp, step, stepName }) => LAMPS.indexOf(lamp) * 1000 + (stepName === "done" ? 999 : step);      // 1000: no chapter has that many steps
  const isBehind = place => markFromOtherTab && !boxes.story.waits.lamp && howFar(place) < howFar(boxes.story);

  // You go on from the place that is saved, no matter which tab wrote it. From here it is the bookmark of this tab.
  function takeBookmark() { hearBox("story"); markFromOtherTab = false; }

  // A room opens in the middle of this level, or it ended and you stand in the level again (no id).
  function visiting(id) {
    const lanterns = id ? Math.max(0, ...world.lanterns.map((one, i) => one.lit ? i + 1 : 0)) : 0;
    if (on) remember(chapter.id, stepNow, id ? VISIT + Math.round(world.time) + ":" + lanterns : nameOf(chapter.steps[stepNow]));
  }

  // This lamp shines from now on, and the bookmark moves to the next one you did not finish yet.
  // Did your place wait for you? Then the bookmark goes back there, and we give back "": now you see the string.
  function lightLamp() {
    const { id } = chapter, { done, waits } = boxes.story;
    if (!done.includes(id)) done.push(id);
    keepBox("story");
    if (waits.lamp && !replay && !detour) {
      if (!done.includes(waits.lamp)) { comeBack(); return ""; }
      boxes.story.waits = {};
    }
    const next = LAMPS.slice(LAMPS.indexOf(id) + 1).find(one => !done.includes(one));
    if (next) remember(next, 0, ""); else remember(id, 0, "done");
    return next;
  }

  function lampDone() {
    const next = lightLamp(), after = detour;
    detour = null;
    if (after) return openLamp(after.id, after.how);
    const skipped = next && !CHAPTERS[next] && whereNow();                  // this was the last chapter there is, but an earlier lamp is still dark
    const theEnd = chapter.id === LAMPS[LAMPS.length - 1] && !whereNow();   // the very last lamp, and all the others shine, too
    if (!next || chapter.stopHere || replay || skipped) { leave(); return Lamps.open(theEnd); }
    openLamp(next);
  }

  // Only when you added a lamp to LAMPS and its chapter is not written yet: a kind page, and it shows the way to all the levels you can play until then.
  // The bookmark waits here. When the chapter is there one day, the Story button opens it.
  function moreIsComing() {
    leave();
    Rooms.close();
    showPages([{ words: MORE_IS_COMING, light: 0.8, crowd: 0, xochi: 1.4, button: "Quick play" }], goToMap,
      { name: "To be continued", year: "", theme: "dusk", style: "street", seed: 5000, later: { words: "See you soon!", go: () => Lamps.open() } });
    Sound.place(null);
    Sound.setPaused(false);
    Sound.music("title");
  }

  // "All lamps" on the won page. Was that the last step? Then the lamp is lit first.
  function toLamps() {
    if (isLastStep()) lightLamp();
    leave();
    Lamps.open();
  }

  // Two ways through a chapter? A mark is a step you can go to.
  // goTo only remembers it. The next nextStep() goes there, so a room can end in peace.
  function goTo(mark) {
    const at = chapter ? findMark(mark) : -1;
    if (at < 0) console.warn("There is no mark called", mark); else wanted = at;
  }

  // "Play it again" on the won page: back to the level of this chapter.
  function levelAgain() {
    let at = Math.min(stepNow, chapter.steps.length - 1);
    while (at > 0 && chapter.steps[at][0] !== "level") at--;
    stepNow = at - 1;
    nextStep();
  }

  // The Story stops here. left: the chapter you came from, and the level or room that was there then. My room asks for it (plugs.js, lastPlace).
  function leave() {
    if (on) Story.left = { lamp: chapter.id, world };
    on = false;
    wanted = detour = null;
    ticket++;
    Story.spanish = false;
  }

  // ---------- questions ----------

  const isLit = id => boxes.story.done.includes(id) || Boolean(loadBest()[id]);
  const isLastStep = () => on && stepNow >= chapter.steps.length - 1;
  // Where the pages of this chapter happen: the old level with the same name, or the chapter's own place.
  // Do you know this level already? Then its first pages have a second button: one tap, and you walk past it.
  // Not if the chapter begins with a scene the old level never had. That one is new for you, too.
  const beginsOld = () => (chapter.steps.find(([kind]) => ["room", "level"].includes(kind)) || [])[0] === "level";
  function place(change) {
    const kept = LEVELS.find(level => level.id === chapter.id && !level.extra), pass = been && stepNow === 0 && beginsOld() ? { later: { words: "Been here!", go: lampDone } } : {};
    return { theme: "studio", style: "street", seed: 5000, ...(kept || chapter), ...pass, ...change };
  }

  // Nothing of the Story was played on this phone yet.
  function isFresh() { const { lamp, step, stepName, done } = boxes.story; return !done.length && lamp === LAMPS[0] && !step && !stepName; }

  const isWhole = () => LAMPS.every(id => CHAPTERS[id]);      // every chapter is written
  // The chapter where you are. After the last one there is, it is still that one, so it stays about you.
  const chapterNow = () => CHAPTERS[whereNow()] || CHAPTERS[[...LAMPS].reverse().find(id => CHAPTERS[id])] || {};
  // Is the Story still about Margarita? Then you are her in it, whoever you picked.
  const isHers = () => !chapterNow().you && !sawTheMirror();
  // In the lamp with the mirror it changes in the middle: as soon as the mirror knows you, the Story is about you.
  function sawTheMirror() {
    const id = whereNow(), { steps = [] } = CHAPTERS[id] || {}, mirror = steps.findIndex(([kind]) => kind === "maker");
    return mirror >= 0 && Boolean(boxes.story.me) && id === myPlace().lamp && bookmark(id, myPlace()).step > mirror;
  }

  // The small words under the Story button on the first screen.
  function whereWords() {
    const id = whereNow();
    if (isFresh()) return "From the start";
    if (id) return "Go on: " + CHAPTERS[id].name;
    return isWhole() ? "All the lamps are on!" : "More soon. Try Quick play!";
  }
  // The face on that button, and who waves at the lamp: Margarita, and you as soon as the Story is about you.
  // In the clothes from the rail in My room, but at a lamp where you wear your own you do that here, too.
  async function findFace() {
    const one = !isHers() && await findMe() || await findHero("margarita");
    return typeof Closet === "undefined" || Closet.ownClothesAt({ id: whereNow() }) ? one : Closet.dress(one, true);
  }

  return { goOn, openLamp, playLamp, whereNow, isFresh, nextStep, goTo, levelAgain, leave, toLamps, visiting, movedUp, askWho, mySlot, isLit, isHers, isLastStep, place, whereWords, findFace,
           isOn: () => on, hero: () => hero, chapter: () => chapter, isCalm: () => on && Boolean(chapter.calm), stopsHere: () => isLastStep() && Boolean(chapter.stopHere),
           now: () => on && { lamp: chapter.id, step: stepNow }, meet: one => { hero = one; }, spanish: false, left: {} };
})();

const nextStep = Story.nextStep;
// The hero to draw and to move. In the Story that is Margarita first, and later you.
function heroNow() {
  const one = Story.isOn() && Story.hero() || chosenHero;
  return typeof Closet === "undefined" ? one : Closet.dress(one);      // in the clothes from the rail in My room
}


// ============================================================
//  THE STEPS
// ============================================================

addStep("pages", (list, more = {}) => showPages(typeof list === "function" ? list() : list, nextStep, Story.place(more)));
addStep("level", id => {
  const number = LEVELS.findIndex(level => level.id === id);
  if (number < 0) { console.warn("There is no level called", id); return nextStep(); }
  startLevel(number, { pages: false });
});
addStep("ending", id => {
  const pages = (BOOK[id] || {}).ending;
  if (pages) showPages(pages, nextStep, Story.place()); else nextStep();
});
addStep("won", id => showWonPage(id));
addStep("room", id => startRoom(id, nextStep));
// One true thing, big, on cream paper: ["card", { big, after, small }]. It can have more:
//   es: { big, after, small }   the same in Spanish, for the pages somebody wants to read in Spanish
//   link: "grownups"            the small line under it that opens the page for grown-ups
//   fly: [-122, 74]             where Xochi flies in the picture. flyLow is the same for a low picture (book.js)
//   quiet: true                 calm paper: plum letters, no year and no name. The only picture is one it brings: draw(brush, wide, tall, t)
// Is the big thing the year of the chapter? Then the small year above it stays away, so nobody reads it twice.
addStep("card", card => {
  const noYear = card.quiet || card.big === Story.place().year;
  showPages([{ truth: card, light: card.quiet ? 0 : 0.6, draw: card.draw, fly: card.fly, flyLow: card.flyLow, xochi: card.xochi, crowd: 0, button: "Go on" }], nextStep, Story.place({ skip: false, ...(card.quiet && { name: "" }), ...(noYear && { year: "" }) }));
});
addStep("maker", wish => Story.askWho(nextStep, wish));
addStep("mark", () => nextStep());
addStep("jump", mark => { Story.goTo(mark); nextStep(); });
addStep("run", action => { action(); nextStep(); });


// ============================================================
//  NEW THINGS IN OLD LEVELS
// ============================================================

// Xochi says a line of the chapter, once in every run. For example when you meet the cart.
function bookMoment(name) {
  const level = LEVELS[levelNumber], line = ((CHAPTERS[level.lamp || level.id] || {}).moments || {})[name];
  world.told = world.told || {};
  if (!line || world.told[name]) return;                   // she says it only once in every run
  world.told[name] = true;
  xochiSays(line);
}

// Puts the things of every chapter into the level. They come after the people, so nobody moves.
function addStoryThings(world, level) {
  for (const id in CHAPTERS) {
    const { things = {}, dress } = CHAPTERS[id];
    for (const [kind, x, more] of things[level.id] || []) {
      const at = x < 0 ? world.bell.x + x : x, y = groundAt(world, at);
      world.gadgets.push({ kind, x: at, y, homeX: at, homeY: y, clock: 0, ...more });
    }
    if (dress && (id === level.id || id === level.lamp)) dress(world);
  }
}
