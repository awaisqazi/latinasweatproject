// ============================================================
//  ROOMS: places where you stand still and your hands do something gentle.
//
//  A room is a list of BEATS. A beat is one thing to do:
//    watch    look and listen            tap      touch the things that glow
//    drag     move a thing to a place    move     do a class move
//    lead     move, then wait for them   stay     don't touch, just wait
//    breathe  lift your thumbs           hold     keep one finger down
//    walk     hold hands and go slowly
//  Every beat ends. If you can't do it, somebody does it with you.
//
//  Try this: change PATIENCE_ROOM and see how long a room waits for you.
// ============================================================

const PATIENCE_ROOM = 12;      // seconds without a touch, then we do it together
const SHOW_FIRST = 2.5;        // the first time a room wants your hand, the see-through thumb shows how after so many quiet seconds. Later it waits for half of PATIENCE_ROOM
const TOGETHER = 1.6;          // seconds that "together" takes
const NOT_BEFORE = 4;          // nothing is done together before this second of a beat
const ONE_MISS = 1.5;          // taps closer together than this are only one miss
const FINGER = 44;             // nothing you touch is smaller than this, in real pixels
const SLIDE = 30;              // a thumb that went this far (in pixels) did a Turn or a Fold
const REST_IS_REACH = 0.16;    // a thumb that rests this long did a Reach
const LONGEST_BEAT = 60;       // even with busy fingers no beat is longer than this. A calm room has all the time in the world
const READ_START = 2, READ_EACH_LETTER = 0.12;             // how long a line stays, in seconds
const LAST_LINE = 1.6;         // a line said at the very end of a beat stays this long
const BREATH_LONG = 4;         // one breath: two seconds in, two seconds out
const WALK_WAY = 14;           // seconds for the whole way
const WALK_STILL = 16, WALK_FULL = 90, WALK_HARD = 120;    // how far the thumb pulls, in pixels: stand still, full speed, too hard
const DONT_MOVE = "Stay. Don't move yet.";

const ROOMS = {}, HANDS = {};

function addRoom(id, plan) {
  if (ROOMS[id]) return console.warn("There are two rooms called", id);
  ROOMS[id] = plan;
}

// A chapter may need a hand nobody else has. It adds it in its own file.
function addHand(name, hand) {
  if (HANDS[name]) return console.warn("There are two hands called", name);
  HANDS[name] = hand;
}

const Rooms = (() => {
  const INK = "#2b1b33", CREAM = "#fff8e6", PAPER = "#fff4e1", YELLOW = "#ffd23f", RED = "#b3261e", TEAL = "#17706a";
  const LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const ruler = document.createElement("canvas").getContext("2d");      // only for measuring words
  let room = null;

  const px = howMany => howMany / view.scale;                            // from real pixels to steps of the picture
  const type = (pixels, steps) => Math.max(px(pixels), steps);           // letters: never smaller than this on a phone, and they grow with a big screen
  const ask = thing => typeof thing === "function" ? thing(room) : thing;
  const inSpanish = () => typeof Story !== "undefined" && Story.spanish;

  // ---------- open and close ----------

  function open(id, after, how = {}) {
    close();
    const plan = ROOMS[id];
    if (!plan) { console.warn("There is no room called", id); return after(); }
    room = { id, plan, how, after, my: {}, box: {}, time: 0, beatTime: 0, beatNow: -1, beat: null, you: { pose: "stand", since: 0 }, walked: 0, speed: 0,
             finger: null, fingers: [], timers: [], tunes: [], pictures: {}, voice: null, next: null, note: null, glow: 0, byKeys: !document.body.classList.contains("touching") };
    Object.assign(room, tools);
    measure();
    room.calm = Boolean(plan.calm || (CHAPTERS[plan.chapter] || {}).calm);
    document.body.dataset.calm = room.calm ? "yes" : "";
    document.body.dataset.room = "yes";
    const round = how.mode === "score" && plan.round ? plan.round(room) : null;      // a round to play again has its own start and its own beats
    room.my = round ? round.start(room) : plan.start ? plan.start(room) : {};
    room.list = [...ask(round ? round.beats : plan.beats)];
    Sound.music(plan.music || null);
    Sound.place(plan.place || null);
    nextBeat();
    if (room) runPlugs("room", room);
  }

  function close() {
    if (room) {
      for (const tune of room.tunes) tune.stop();
      for (const name in room.pictures) room.pictures[name].canvas.width = 0;        // gives the memory back at once
    }
    room = null;                                           // timers, words, fingers: everything lived in here
    document.body.dataset.calm = document.body.dataset.room = "";
  }

  function leave() {
    const { id, how, after } = room;
    close();
    if (how.mode !== "score") TeachCard.led(id, how);      // did you lead a class in there? Then it goes on your card (cards.js). A round is no class, only in a week at the studio (stampForWeek in mats.js)
    after();
  }

  // The window can turn at any moment, so nobody keeps these numbers.
  // safe is the first step below a phone's camera. In a paper room the box is only the picture on the page.
  function measure() {
    const top = -view.sky, bottom = view.h + view.soil, safe = top + (view.notch || 0);
    room.window = { left: 0, right: view.w, top, bottom, middle: view.w / 2, wide: view.w, tall: bottom - top, safe };
    const { left, right, ...at } = room.plan.paper ? (room.page = pageLayout(room.window)).picture : room.window;
    Object.assign(room.box, at, { left, right, middle: (left + right) / 2, wide: right - left, tall: at.bottom - at.top, safe: Math.max(at.top, safe) });
    room.box.upright = room.box.tall > room.box.wide;
  }

  // ---------- what a room can do ----------

  const tools = {
    // say("") takes the words away: no words, no bubble.
    say(words, who) {
      Object.assign(room, { voice: words && words.length ? voiceOf(words, who) : null, next: null });
      if (room.voice) room.voice.said = true;
    },
    later(seconds, action) { room.timers.push({ at: room.time + seconds, beat: room.beatNow, action }); },
    laterInRoom(seconds, action) { room.timers.push({ at: room.time + seconds, action }); },
    moved(pose) {
      room.you = { pose, since: room.time, before: room.you };
      let old = room.you;                                  // we remember the last few moves: the people in the back are still doing them
      for (let i = 0; i < 6 && old; i++) old = old.before;
      if (old) old.before = null;
    },
    tune(list) { const tune = Sound.tune(list); room.tunes.push(tune); return tune; },
    beatCount() { const beat = Sound.beat(); return beat && beat.count !== undefined ? beat.count : Math.floor(room.time / 0.6) % 4; },
    done: beatDone, miss, good(howMany = 1) { runPlugs("good", room, howMany); }, spots, spotAt, painted, strip
  };

  // ---------- pictures that are painted only once ----------

  // paint(pen, box) runs once for the whole window. After that the picture is only copied.
  // Did the phone turn? Then the old picture is stretched until the turning is over.
  function painted(brush, name, paint) {
    const { left, top, wide, tall } = room.box;
    brush.drawImage(pictureOf("wall " + name, wide, tall, pen => { pen.translate(-left, -top); paint(pen, room.box); }), left, top, wide, tall);
  }

  function strip(name, wide, tall, paint) { return pictureOf("strip " + name, wide, tall, paint); }

  function pictureOf(name, wide, tall, paint) {
    const sharp = canvas.width / view.w, size = [wide, tall, sharp].map(number => number.toFixed(2)).join(" ");
    const picture = room.pictures[name] || (room.pictures[name] = { canvas: document.createElement("canvas"), size: "", wanted: size, since: -9999 });
    if (picture.wanted !== size) Object.assign(picture, { wanted: size, since: performance.now() });
    if (picture.size === size || performance.now() - picture.since < 200) return picture.canvas;
    picture.size = size;
    picture.canvas.width = Math.ceil(wide * sharp);
    picture.canvas.height = Math.ceil(tall * sharp);
    const pen = picture.canvas.getContext("2d");
    pen.scale(sharp, sharp);
    paint(pen);
    return picture.canvas;
  }

  // ---------- beats ----------

  const handNow = () => HANDS[room.beat.hand || "watch"] || HANDS.watch;

  function nextBeat() {
    const said = room.voice && room.voice.said ? room.voice.since + LAST_LINE - room.time : 0;       // somebody just said something? Then we finish listening
    let beat = room.list[++room.beatNow];
    if (!beat && said <= 0) return leave();
    if (!beat) { room.beatNow--; beat = { slow: true, seconds: said }; }        // the last line of the room stays a moment, too
    const before = room.voice;
    Object.assign(room, { beat, beatTime: 0, misses: 0, missedAt: -9, quiet: 0, together: 0, glow: 0, holding: null, inHand: null, count: 0, still: 0, ring: 0, waiting: false, early: 0, note: null, wait: 0 });
    if (beat.hand && !HANDS[beat.hand]) console.warn("rooms.js has no hand called", beat.hand);
    if (handNow().start) handNow().start(room, beat);
    if (beat.start) beat.start(room);
    if (!room || room.beat !== beat || room.voice !== before) return;         // start() said something, or it went on by itself
    const words = inSpanish() && beat.sayEs ? ask(beat.sayEs) : ask(beat.say);
    const next = words ? voiceOf(words, ask(beat.who)) : beat.hand === "stay" ? voiceOf(DONT_MOVE) : null;
    if (said > 0) { room.next = { voice: next }; room.wait = next ? said : 0; } else room.voice = next;
  }

  function beatDone() {
    if (!room) return;
    const mine = room, { beat } = room, hand = handNow();
    if (hand.end) hand.end(room, beat);
    if (beat.done) beat.done(room);                        // the same ending, whoever did it
    if (room === mine) nextBeat();
  }

  // A hand that just lies on the glass, or a second tap right after the last beat, is not a mistake.
  function miss() {
    if (room.together || room.resting || room.beatTime < 0.5 || room.time - room.missedAt < ONE_MISS) return;
    room.missedAt = room.time;
    room.misses++;
    if (room.misses === 2 && room.beat.help) room.beat.help(room);       // a neighbor comes and does it next to you
    if (room.misses >= 3) doTogether();
  }

  function doTogether() {
    if (room.beatTime < NOT_BEFORE || room.together) return;
    room.together = TOGETHER;
    if (handNow().helped) handNow().helped(room, room.beat);
  }

  // ---------- one tiny step of time ----------

  // A finger that just lies there does nothing, except in the hands where that is the right thing to do.
  function busy() {
    const { finger } = room;
    return finger && (handNow().fingerIsRight || room.waiting || room.time - Math.max(finger.since, finger.movedAt) < 1);
  }

  function step(dt) {
    const mine = room, { beat } = room, hand = handNow(), same = () => room === mine && room.beat === beat;
    room.time += dt;
    if (room.note) return readNote(dt);                    // while you read a note, the room waits
    room.beatTime += dt;
    room.quiet = busy() ? 0 : room.quiet + dt;
    ringTimers();
    if (room !== mine) return;
    turnVoice();
    if (room.plan.step) room.plan.step(room, dt);
    if (!same()) return;
    if (room.together) {
      room.together = Math.max(0, room.together - dt);
      if (hand.together) hand.together(room, beat, 1 - room.together / TOGETHER);
      if (!room.together) beatDone();
      return;
    }
    feelRest();
    if (same() && hand.step) hand.step(room, beat, dt);
    if (!same()) return;
    const patience = beat.patience || Math.max(PATIENCE_ROOM, readingAll() + 4), longest = beat.most || Math.max(LONGEST_BEAT, (beat.seconds || 0) * 2);
    if (!room.calm && !room.how.practice && room.beatTime > longest) return doTogether();
    if (!hand.quietIsRight && !beat.gentle && (room.quiet > patience || room.misses >= 3)) doTogether();
  }

  function ringTimers() {
    const mine = room;
    room.timers = room.timers.filter(one => one.beat === undefined || one.beat === room.beatNow);      // the beat is over? Then its timers are, too
    for (const timer of room.timers.filter(one => one.at <= room.time)) {
      if (!room.timers.includes(timer)) continue;
      room.timers.splice(room.timers.indexOf(timer), 1);
      timer.action(room);
      if (room !== mine) return;
    }
  }

  // ---------- words ----------
  // A line can have more pieces. Each piece stays for its own reading time.

  function voiceOf(words, who) { return { words: [].concat(words), who, now: 0, since: room.time, turned: room.time }; }
  function readingTime(words) { return READ_START + READ_EACH_LETTER * words.length; }
  function readingAll() {
    const { quote } = room.beat, voice = room.next ? room.next.voice : room.voice, words = voice ? voice.words : [];
    const card = quote ? readingTime([quote.words, quote.under, quote.small].filter(Boolean).join(" ")) : 0;
    return room.wait + (words.length ? words.reduce((sum, one) => sum + readingTime(one), 0) : READ_START) + card;
  }

  function turnVoice() {
    if (room.next && (!room.voice || room.time - room.voice.since >= LAST_LINE)) {
      room.voice = room.next.voice;
      if (room.voice) room.voice.since = room.voice.turned = room.time;
      room.next = null;
    }
    const { voice } = room;
    if (voice && voice.now < voice.words.length - 1 && room.time - voice.turned > readingTime(voice.words[voice.now])) nextPiece();
  }
  function nextPiece() { room.voice.now++; room.voice.turned = room.time; }

  // ---------- notes: a small question you can tap, only if you want to ----------

  const noteHere = () => room.beat.note && room.beat.note.checked !== false ? room.beat.note : null;      // a note nobody has checked is not shown
  function openNote() { room.note = { now: 0, since: room.time }; Sound.play("paper"); }
  function turnNote() {
    if (++room.note.now >= noteHere().tell.length) room.note = null; else room.note.since = room.time;
    Sound.play("paper");
  }
  function readNote() { if (room.time - room.note.since > readingTime(noteHere().tell[room.note.now]) * 1.6) turnNote(); }

  // ---------- spots: things you can touch ----------

  // A spot with a name is a button with that word on it. All the buttons of one beat are the same size: no choice looks bigger than another.
  function spots() {
    const { left, right } = room.box, wordsOf = spot => (inSpanish() && spot.nameEs) || spot.name;
    const all = room.beat.spots ? room.beat.spots(room) : [], buttons = all.map(spot => wordsOf(spot) ? buttonSize(wordsOf(spot)) : null);
    const most = side => Math.max(...buttons.map(button => button ? button[side] : 0)), wide = most("wide"), tall = most("tall");
    return all.map((spot, i) => {
      const size = Math.max(px(FINGER / 2), spot.size || 0);
      if (!buttons[i]) return { ...spot, size };
      const button = { ...buttons[i], wide, tall }, edge = wide / 2 + px(6);
      return { ...spot, ...button, size, round: Boolean(spot.size), x: Math.max(left + edge, Math.min(right - edge, spot.x)) };      // a button never hangs over the edge
    });
  }

  function buttonSize(words) {
    const letters = type(17, 24), lines = wrapWell(words, letters, Math.min(room.box.wide * 0.44, 420) - letters * 1.6);
    return { letters, lines, wide: Math.max(px(FINGER), widest(lines, letters) + letters * 1.6), tall: Math.max(px(FINGER), lines.length * letters * 1.25 + letters * 0.9) };
  }

  function awayFrom(spot, x, y) {
    const circle = Math.hypot(spot.x - x, spot.y - y) - spot.size;
    if (!spot.lines) return circle;
    const button = Math.hypot(Math.max(0, Math.abs(spot.x - x) - spot.wide / 2), Math.max(0, Math.abs(spot.y - y) - spot.tall / 2));
    return spot.round ? Math.min(circle, button) : button;
  }

  function spotAt(x, y) {
    const near = spots().map(spot => ({ spot, away: awayFrom(spot, x, y) })).sort((a, b) => a.away - b.away)[0];
    return near && near.away < px(12) ? near.spot : null;
  }

  // ---------- fingers, mouse and keys all end up here ----------

  // kind is down, move, up or cancel. room.finger is the newest finger that is still down.
  function touch(kind, x, y, id) {
    if (!room) return;
    if (kind === "down") {
      room.byKeys = false;
      addFinger({ id, x, y });
      return send("down", x, y);
    }
    const finger = room.fingers.find(one => one.id === id);
    if (!finger) return;
    if (kind === "cancel") { forget(finger); room.holding = null; return; }         // a pause or a turned phone. That is never a mistake
    if (Math.hypot(x - finger.stillX, y - finger.stillY) > px(8)) Object.assign(finger, { stillX: x, stillY: y, movedAt: room.time });
    Object.assign(finger, { x, y });
    if (kind === "move") { slid(finger); if (room && finger.beat === room.beatNow) send("slide", x, y); return; }
    forget(finger);
    lifted(finger, x, y);
  }

  function addFinger(finger) {
    const { x, y } = finger;
    room.finger = Object.assign(finger, { startX: x, startY: y, stillX: x, stillY: y, since: room.time, movedAt: room.time, beat: room.beatNow, used: false });
    room.fingers = [finger, ...room.fingers.filter(one => one.id !== finger.id)];
  }
  function forget(finger) {
    room.fingers = room.fingers.filter(one => one !== finger);
    room.finger = room.fingers[0] || null;
  }

  // A slide is a Turn or a Fold. We know it as soon as the thumb went far enough.
  function slid(finger) {
    const dx = finger.x - finger.startX, dy = finger.y - finger.startY;
    if (finger.used || finger.beat !== room.beatNow || Math.hypot(dx, dy) < px(SLIDE)) return;
    did(finger, Math.abs(dx) > Math.abs(dy) ? "turnOut" : dy > 0 ? "foldDown" : "reachUp");
  }
  // A thumb that rests a moment is a Reach. (Not if this beat waits for another move: then you may take your time.)
  // A thumb that still creeps along does not rest: a slow slide is a slide.
  function feelRest() {
    const wanted = room.beat.move;
    if (wanted && wanted !== "any" && wanted !== "reachUp") return;
    const finger = room.fingers.find(one => !one.used && !one.name && one.beat === room.beatNow && room.time - one.movedAt >= REST_IS_REACH);
    if (finger && Math.hypot(finger.x - finger.startX, finger.y - finger.startY) < px(SLIDE / 2)) did(finger, "reachUp");
  }
  function did(finger, move) { finger.used = true; send("move", move, finger); }       // one touch is one move

  // One touch is one thing. If it ended a beat, or began in the beat before, the rest of it is thrown away.
  function lifted(finger, x, y) {
    const mine = room, { beat } = room, same = () => room === mine && room.beat === beat;
    if (room.note) return turnNote();
    if (finger.beat !== room.beatNow) return;
    const near = Math.hypot(x - finger.startX, y - finger.startY) < px(SLIDE);
    if (near && noteHere() && Math.abs(x - noteSpot().x) < noteSpot().wide / 2 + px(8) && Math.abs(y - noteSpot().y) < noteSpot().tall / 2 + px(8)) return openNote();
    room.resting = room.time - finger.since > ONE_MISS;
    if (!finger.used) { if (near) did(finger, "reachUp"); else slid(finger); }
    if (same()) send(near ? "tap" : "up", x, y);
    mine.resting = false;
  }

  // byEnter: it was the Enter key, let go. A hand can ask for it in keyUp
  function key(name, down, byEnter) {
    if (!room) return;
    const mine = room, { beat } = room, id = "key " + name, held = room.fingers.find(one => one.id === id);
    if (!down) {
      if (!held) return;                                   // it went down before this room was here
      forget(held);
      if (held.beat === room.beatNow) send("keyUp", name, byEnter);
      return;
    }
    if (room.note) return turnNote();
    if (noteHere() && name === "spin") return openNote();
    const wasByKeys = room.byKeys;
    room.byKeys = true;
    addFinger({ id, name, x: room.box.middle, y: (room.box.top + room.box.bottom) / 2 });
    if (!wasByKeys && beat.hand === "tap" && spots().length > 1) return;              // the first key only shows where the glow is
    send("key", name);
    if (room === mine && room.beat === beat) send("move", { jump: "reachUp", left: "turnOut", right: "turnOut", spin: "foldDown" }[name], room.finger || {});
    if (room === mine && room.beat === beat && handNow() === HANDS.watch) send("tap");
  }

  function send(what, ...more) {
    const hand = handNow();
    room.quiet = 0;
    if (!room.together && !room.note && hand[what]) hand[what](room, room.beat, ...more);
  }

  function letGo() { if (room) for (const finger of [...room.fingers]) touch("cancel", 0, 0, finger.id); }

  // ---------- the picture ----------

  function draw(brush) {
    measure();
    if (scene === "pause") brush.fillText = brush.strokeText = () => {};      // the break page has its own words, so the room says nothing
    if (room.plan.paper) drawPage(brush);
    brush.save();
    if (room.plan.paper) { brush.beginPath(); brush.rect(room.box.left, room.box.top, room.box.wide, room.box.tall); brush.clip(); }
    room.plan.draw(brush, room, room.time);
    delete brush.fillText;
    delete brush.strokeText;
    brush.restore();
    if (scene === "pause") return;                         // the break page has its own words
    if (!room.together && !room.note) spots().forEach((spot, i) => { if (room.holding !== "finger" || spot.id !== "from") drawSpot(brush, spot, room.byKeys ? i === room.glow : isBigButton(spot, i)); });      // it hangs on your finger? Then no ring stays where it was
    if (room.beat.quote || room.note) drawCard(brush);
    else if (noteHere()) drawButton(brush, noteSpot(), false);
    if (!room.note) drawHint(brush);
    if (room.plan.paper) drawPageWords(brush); else if (!room.together && !room.note) drawStrip(brush);        // on paper nothing covers the words, so they stay
    runPlugs("overRoom", brush, room);
  }

  // On a page of the book the first button is the yellow one, as on every page in game.js.
  function isBigButton(spot, i) { return Boolean(room.plan.paper && spot.lines && i === 0); }

  // Everything you can touch glows. With keys, the bright one is the one that Space picks.
  function drawSpot(brush, spot, picked) {
    if (spot.lines) return drawButton(brush, spot, picked);
    const grow = calmMotion ? 1 : 1 + Math.sin(room.time * 4) * 0.05, pale = room.byKeys && !picked;
    brush.save();
    for (const [color, wide] of [[INK, 13], [pale ? PAPER : YELLOW, picked ? 9 : 7]]) {
      brush.strokeStyle = color;
      brush.lineWidth = wide;
      brush.beginPath();
      brush.arc(spot.x, spot.y, spot.size * grow, 0, Math.PI * 2);
      brush.stroke();
    }
    brush.restore();
  }

  function drawButton(brush, { x, y, wide, tall, lines, letters }, picked) {
    const at = [x - wide / 2, y - tall / 2, wide, tall];
    brush.save();
    box(brush, at[0], at[1] + px(4), wide, tall, 12, INK);
    box(brush, ...at, 12, picked ? YELLOW : PAPER, px(3));
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.font = "bold " + letters + "px " + LETTERS;
    brush.fillStyle = INK;
    lines.forEach((line, i) => brush.fillText(line, x, y + (i - (lines.length - 1) / 2) * letters * 1.25));
    brush.restore();
  }

  function box(brush, x, y, wide, tall, corner, color, edge = 0) {
    brush.beginPath();
    Art.kit.roundBox(brush, x, y, wide, tall, px(corner));
    brush.fillStyle = color;
    brush.fill();
    if (!edge) return;
    brush.lineWidth = edge;
    brush.strokeStyle = INK;
    brush.stroke();
  }

  // ---------- the see-through thumb ----------

  // Missed once, or quiet for a while? Then the big thumb shows how. On a keyboard it is a key.
  function drawHint(brush) {
    const hand = handNow(), need = room.misses || room.together || room.quiet > (room.beat.showAfter || (room.beat.showsHow || room.beat === firstWithHand() ? SHOW_FIRST : Math.min(PATIENCE_ROOM, room.beat.patience || PATIENCE_ROOM) / 2));
    if (!need) return;
    if (hand.hint) { brush.save(); hand.hint(brush, room, room.beat); return brush.restore(); }
    if (hand.quietIsRight && !room.beat.showsHow || !hand.shows) return;
    const { middle, right, bottom, upright } = room.box, all = spots(), from = all[room.byKeys ? room.glow : 0], to = all[1], now = room.time % 2.4, size = Math.max(1.5, px(1.7));
    const spot = from || (upright ? { x: middle, y: bottom - px(110) } : { x: Math.min(right - px(110), middle + room.box.wide * 0.3), y: bottom - px(80) });
    const show = hand.shows(now, room.beat, from && to ? [(to.x - from.x) / size, (to.y - from.y) / size] : [0, 0]);
    if (show.low && upright) spot.y = bottom - px(room.byKeys ? 34 : 42);      // under the people, so every face stays free
    brush.save();
    brush.globalAlpha = 0.85;
    const away = from ? Math.max(spot.size, 30) + 40 : 0, under = spot.y + away + 30 < bottom ? away : -away;
    if (room.byKeys) drawKeys(brush, show.keys, now > 0.5 && now < 1.6 ? show.keys : [], spot.x, spot.y + under);
    else drawThumb(brush, show.thumb, now, spot.x, spot.y, size);
    brush.restore();
  }

  // The first beat of this room where your hand has to do something.
  function firstWithHand() {
    const canShow = hand => hand && (hand.hint || hand.shows && !hand.quietIsRight);
    if (!room.firstBeat) room.firstBeat = room.list.find(beat => canShow(HANDS[beat.hand])) || {};
    return room.firstBeat;
  }

  // ---------- the strip with the words ----------

  function wrap(text, letters, most) {
    ruler.font = "bold " + letters + "px " + LETTERS;
    const lines = [""];
    for (const word of String(text).split(" ")) {
      const longer = (lines[lines.length - 1] + " " + word).trim();
      if (ruler.measureText(longer).width > most && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    return lines;
  }
  // The same number of lines, but as narrow as possible. So no word stands alone in the last line.
  function wrapWell(text, letters, most) {
    let lines = wrap(text, letters, most);
    for (let less = most - 20; less > most / 2; less -= 20) {
      const narrow = wrap(text, letters, less);
      if (narrow.length > lines.length || widest(narrow, letters) > less) break;
      lines = narrow;
    }
    return lines;
  }
  function widest(lines, letters) { ruler.font = "bold " + letters + "px " + LETTERS; return Math.max(...lines.map(line => ruler.measureText(line).width)); }

  // The words that are on the strip now, broken into lines. The name of a neighbor stands in front, in red.
  // We measure them only when they change.
  function linesNow(letters, most) {
    const { voice } = room, name = voice.who ? nameOf(voice.who) : "", said = voice.words[voice.now], words = (name ? name + ": " : "") + (room.byKeys ? keyWords(said) : said), key = words + letters + most;
    if (!room.lines || room.lines.key !== key) {
      const lines = wrapWell(words, letters, most);
      room.lines = { key, lines, name: name ? name + ":" : "", wide: widest(lines, letters) };
    }
    return room.lines;
  }

  function writeLines(brush, { lines, name }, letters, x, y, high) {
    brush.font = "bold " + letters + "px " + LETTERS;
    brush.textAlign = "left";
    brush.textBaseline = "alphabetic";
    lines.forEach((line, i) => {
      brush.fillStyle = INK;
      const left = typeof x === "function" ? x(line) : x;
      brush.fillText(line, left, y + i * high);
      if (i === 0 && name && line.startsWith(name)) { brush.fillStyle = RED; brush.fillText(name, left, y); }
    });
  }

  // A beat where you only look and read ends by itself. This small mark says: you can also tap, and it goes on.
  const tapGoesOn = ({ slow, hand }) => !slow && (!hand || hand === "watch");
  function drawGoOn(brush, x, y, size) {
    if (!tapGoesOn(room.beat) || room.beatTime < 1) return;
    const hop = calmMotion ? 0 : Math.abs(Math.sin(room.time * 3)) * size * 0.35;
    brush.fillStyle = TEAL;
    brush.beginPath();
    brush.moveTo(x - size / 2, y - size / 2 - hop);
    brush.lineTo(x + size / 2, y - size / 2 - hop);
    brush.lineTo(x, y + size / 3 - hop);
    brush.fill();
  }

  function drawStrip(brush) {
    if (!room.voice) return;
    const { safe, middle, wide, upright } = room.box, letters = type(17, 24), high = letters * 1.3, corner = px(104);      // the Pause button sits in the corner
    const most = Math.min(upright ? wide - 90 : wide - corner * 2 - 60, 900), text = linesNow(letters, most);
    const mark = tapGoesOn(room.beat) ? 20 : 0;            // room for the small mark behind the last word
    const y = safe + px(room.how.mode === "score" ? (upright ? 88 : 56) : upright ? 62 : 10), across = text.wide + 44 + mark, tall = text.lines.length * high + 20, { who } = room.voice;
    brush.save();
    brush.lineJoin = "round";
    brush.beginPath();
    Art.kit.roundBox(brush, middle - across / 2, y, across, tall, 14);
    if (who && who.x !== undefined) {                      // a small tail points at a voice without a name
      const tail = Math.max(middle - across / 2 + 24, Math.min(middle + across / 2 - 44, who.x - 10)), lean = Math.max(-26, Math.min(26, (who.x - tail) * 0.3));
      brush.moveTo(tail, y + tall - 1);
      brush.lineTo(tail + 10 + lean, y + tall + 22);
      brush.lineTo(tail + 22, y + tall - 1);
    }
    brush.lineWidth = 7;
    brush.strokeStyle = INK;
    brush.fillStyle = CREAM;
    brush.stroke();
    brush.fill();
    writeLines(brush, text, letters, line => middle - mark / 2 - ruler.measureText(line).width / 2, y + letters * 1.2, high);
    drawGoOn(brush, middle + across / 2 - 15, y + tall - 11, 16);
    brush.restore();
  }

  // ---------- a page of the book that you can play with (paper: true) ----------

  // The same cream page as in the book: the picture, and under it (or next to it, on a flat phone) the words.
  function pageLayout(all) {
    const flat = all.tall * view.scale < 560, small = all.wide * view.scale < 640, edge = px(flat ? 8 : 12), pad = px(flat ? 12 : 16), letters = type(flat ? 17 : small ? 19 : 22, 22);
    const card = { left: edge, right: all.right - edge, top: all.safe + (flat ? edge : px(62)), bottom: all.bottom - edge }, title = room.plan.smallName ? type(17, 18) : type(flat ? 26 : 30, 32);        // the Pause button stays above the page
    const page = { card, letters, title, year: type(17, 18) };
    if (flat) {
      const split = card.left + pad + (card.right - card.left - pad * 3) * 0.6;
      return { ...page, picture: { left: card.left + pad, right: split, top: card.top + pad, bottom: card.bottom - pad },
               words: { left: split + pad, right: card.right - pad, top: card.top + px(58) } };
    }
    const words = card.bottom - pad - page.year * 1.5 - title * 1.35 - letters * 1.35 * (small ? 4 : 3);
    return { ...page, picture: { left: card.left + pad, right: card.right - pad, top: card.top + pad, bottom: words - pad },
             words: { left: card.left + pad, right: card.right - pad, top: words } };
  }

  function drawPage(brush) {
    const { left, top, wide, tall } = room.window;
    const paper = pictureOf("page", wide, tall, pen => {
      const chapter = CHAPTERS[room.plan.chapter] || {}, kept = LEVELS.find(level => level.id === chapter.id && !level.extra) || {}, { card, picture, words, title, year } = room.page;
      pen.translate(-left, -top);
      pen.save();
      Art.background(pen, { x: 0, y: 0, w: view.w, h: view.h, sky: view.sky, soil: view.soil }, kept.theme || chapter.theme || "studio", 0);
      pen.restore();
      Art.kit.box(pen, left, top, wide, tall, "rgba(43, 18, 48, .35)");
      box(pen, card.left, card.top, card.right - card.left, card.bottom - card.top, 0, PAPER, px(4));
      box(pen, picture.left, picture.top, picture.right - picture.left, picture.bottom - picture.top, 0, INK, px(6));
      const name = chapter.name || room.plan.name || "", letters = Math.min(title, title * (words.right - words.left) / widest([name], title));
      pen.fillStyle = room.plan.smallName ? "#6b5a70" : INK;                          // a small, quiet name: then you read the story first
      pen.textBaseline = "alphabetic";
      pen.font = "bold " + year + "px " + LETTERS;
      pen.fillText(room.plan.year ?? kept.year ?? chapter.year ?? "", words.left, words.top + year);
      pen.font = "bold " + letters + "px " + LETTERS;
      pen.fillText(name, words.left, words.top + year * 1.5 + title * 0.9);
    });
    brush.drawImage(paper, left, top, wide, tall);
  }

  function drawPageWords(brush) {
    if (!room.voice) return;
    const { words, letters, title, year } = room.page, wide = words.right - words.left, top = words.top + year * 1.5 + title * 1.35, text = linesNow(letters, wide);
    brush.save();
    writeLines(brush, text, letters, words.left, top + letters, letters * 1.35);
    drawGoOn(brush, words.right - 14, top + text.lines.length * letters * 1.35 + px(10), px(14));      // under the last line, never on a letter
    brush.restore();
  }

  // ---------- the cream card: her own words, or a note ----------

  function drawCard(brush) {
    const { top, bottom, wide, right } = room.box, note = room.note && noteHere(), card = note ? { words: note.ask, under: note.tell[room.note.now] } : room.beat.quote;
    const low = !room.plan.paper && room.window.tall * view.scale < 480, free = low ? wide - px(114) : wide;      // a phone on its side: the card goes all the way up, next to the Pause button
    const letters = note ? type(18, 22) : type(21, 26), most = Math.min(wide * 0.86, free, Math.max(620, px(520))) - px(44), appear = calmMotion ? 1 : Math.min(1, (note ? room.time - room.note.since : room.beatTime) * 4);
    const texts = [[card.words, letters, note ? RED : INK], [card.under, type(17, 21), INK], [card.small, type(17, 19), "#6b5a70"]].filter(([words]) => words);
    const button = !note && noteHere() ? noteSpot() : null, beside = low && button && texts.length > 1, gap = px(low ? 7 : 12), air = px(16);      // beside: in a low window the button stands next to the last words, so the card hides less of the picture
    const parts = texts.map(([words, size, color], i) => {
      const next = beside && i === texts.length - 1 ? air + button.wide : 0, lines = wrapWell(words, size, most - next);
      return { lines, size, color, next, high: Math.max(lines.length * size * 1.3, next && button.tall) };
    });
    const tall = parts.reduce((sum, part) => sum + part.high + gap, gap * 2) + (button && !beside ? button.tall + gap : 0);
    const y = Math.min((top + bottom) / 2, room.box.safe + px(low ? 10 : 66) + tall / 2);      // under the Pause button, and high enough that you still see who says it
    const middle = low ? Math.min(room.box.middle, right - px(104) - most / 2 - px(22)) : room.box.middle;
    let down = y - tall / 2 + gap * 1.5;
    brush.save();
    brush.globalAlpha = appear;
    box(brush, middle - most / 2 - px(22), y - tall / 2, most + px(44), tall, 0, PAPER, px(4));
    brush.textAlign = "center";
    brush.textBaseline = "alphabetic";
    if (button) Object.assign(button, { x: middle, y: y + tall / 2 - gap * 1.5 - button.tall / 2 });
    for (const { lines, size, color, next, high } of parts) {
      brush.font = "bold " + size + "px " + LETTERS;
      brush.fillStyle = color;
      const first = down + (high - lines.length * size * 1.3) / 2 + size;
      lines.forEach((line, i) => brush.fillText(line, middle - next / 2, first + i * size * 1.3));
      if (next) Object.assign(button, { x: middle + (widest(lines, size) + air) / 2, y: down + high / 2 });
      down += high + gap;
    }
    if (!note && !button) drawGoOn(brush, middle + most / 2 + px(4), y + tall / 2 - px(12), px(14));
    if (button) { Object.assign(room, { noteX: button.x, noteY: button.y }); drawButton(brush, button, false); }
    brush.restore();
  }

  // The button of a note: on the quote card, or low in the left corner. The middle belongs to the people.
  function noteSpot() {
    const { left, middle, bottom } = room.box, size = buttonSize(noteHere().ask);
    return { ...size, x: room.beat.quote ? room.noteX || middle : left + size.wide / 2 + px(14), y: room.beat.quote ? room.noteY || 0 : bottom - size.tall / 2 - px(18) };
  }

  // ---------- the break page ----------

  // "Breathe" on the break page: three slow breaths over everything. A touch or a key ends it.
  function breathePause() {
    const glass = document.createElement("canvas"), began = performance.now(), from = scene;
    glass.style.cssText = "position: fixed; inset: 0; width: 100%; height: 100%; z-index: 6; background: #17706a; touch-action: none;";
    const stop = event => {
      if (event) { event.preventDefault(); event.stopPropagation(); }
      glass.remove();
      removeEventListener("keydown", stop, true);
    };
    glass.addEventListener("pointerdown", stop);
    addEventListener("keydown", stop, true);
    document.body.append(glass);
    requestAnimationFrame(function paint() {
      const time = (performance.now() - began) / 1000, sharp = Math.min(2, devicePixelRatio || 1), wide = innerWidth, tall = innerHeight;
      if (!glass.isConnected) return;
      if (time > BREATH_LONG * 3 || scene !== from) return stop();
      Object.assign(glass, { width: wide * sharp, height: tall * sharp });
      const brush = glass.getContext("2d"), air = 0.5 - 0.5 * Math.cos(time / BREATH_LONG * Math.PI * 2), most = Math.min(wide, tall) * 0.36;
      brush.scale(sharp, sharp);
      Art.kit.glow(brush, wide / 2, tall / 2, most * (0.7 + air * 0.6), "255, 226, 140", 0.5);
      drawRing(brush, wide / 2, tall / 2, most * (0.45 + air * 0.5), 1);
      brush.textAlign = "center";
      brush.fillStyle = PAPER;
      brush.font = "bold 26px " + LETTERS;
      brush.fillText(time % BREATH_LONG < BREATH_LONG / 2 ? "In" : "Out", wide / 2, tall / 2 + 9);
      requestAnimationFrame(paint);
    });
    return BREATH_LONG * 3;
  }

  const isQuiet = () => Boolean(room && (room.plan.quiet || room.beat.slow));

  return { open, close, step, draw, touch, key, letGo, isQuiet, breathePause, readingAll, nextPiece, now: () => room };
})();

// ============================================================
//  THE HANDS. Each one can have:
//    start(room, beat)      when the beat begins              end(room, beat)   when it is over, whoever did it
//    step(room, beat, dt)   every tiny step of time
//    down, slide, up, tap   (room, beat, x, y)
//    move(room, beat, "reachUp" | "turnOut" | "foldDown", finger)      finger.since is the moment when it went down
//    key, keyUp             (room, beat, "left" | "right" | "jump" | "spin")
//    quietIsRight: true     no touch is no mistake            fingerIsRight: true   a finger that rests is doing it right
//    helped(room, beat)     when "together" begins            together(room, beat, part)   while it goes on, part is 0 to 1
//    shows(now, beat, way)  what the see-through thumb does    hint(brush, room, beat)      or paint your own
//    play(room, beat)       for the test tools: what a finger would do
//  It calls room.done() when it worked and room.miss() when it did not.
// ============================================================

// How the see-through thumb moves. now goes from 0 to 2.4 seconds, again and again.
const SHOW_TAP = { keys: ["jump"], thumb: now => ({ x: 0, y: 0, down: now > 0.7 && now < 1.1 }) };
const SHOW_HOLD = { keys: ["jump"], thumb: now => ({ x: 0, y: 0, down: now > 0.3 && now < 2.2 }) };
const showSlide = (keys, x, y, long = 0.35) => ({ keys, thumb: now => { const part = Math.max(0, Math.min(1, (now - 0.6) / long)); return { x: x * part, y: y * part, down: now > 0.4 && now < 0.75 + long }; } });
const SHOW_WALK = { low: true, keys: ["right"], thumb: now => ({ x: 56 * Math.max(0, Math.min(1, (now - 0.6) / 0.6)), y: 0, down: now > 0.3 && now < 2.2 }) };      // press, slide, and stay there
const SHOW_MOVES = { reachUp: SHOW_TAP, turnOut: showSlide(["right"], 46, 0), foldDown: showSlide(["spin"], 0, 40) };

addHand("watch", {
  quietIsRight: true,
  step(room, beat) {
    const reading = beat.seconds ? beat.seconds + room.wait : Rooms.readingAll();
    if (room.calm && !beat.slow ? room.quiet > Math.max(PATIENCE_ROOM, reading) : room.beatTime > reading) room.done();
  },
  // Slow: a fast tap can not skip this one. A long line: the tap shows the next piece first.
  tap(room, beat) {
    const { voice } = room;
    if (beat.slow || room.beatTime < (beat.quote ? 1.5 : 0.6)) return;
    if (voice && !voice.said && voice.now < voice.words.length - 1) { if (room.time - voice.turned > 0.4) Rooms.nextPiece(); return; }
    room.done();
  }
});

addHand("tap", {
  shows: () => SHOW_TAP,
  tap(room, beat, x, y) {
    if (!beat.spots) return this.pick(room, beat, { id: "anywhere" });
    const spot = room.spotAt(x, y);
    if (spot) this.pick(room, beat, spot); else room.miss();
  },
  key(room, beat, name) {
    const all = room.spots();
    if (name === "left") room.glow = (room.glow + all.length - 1) % Math.max(1, all.length);
    if (name === "right") room.glow = (room.glow + 1) % Math.max(1, all.length);
    if (name === "jump") this.pick(room, beat, all[room.glow] || all[0] || { id: "anywhere" });
  },
  pick(room, beat, spot) {
    if (beat.sound !== null) Sound.play(beat.sound || "pop");
    room.count++;
    if (beat.each) beat.each(room, spot.id);
    if (room.beat === beat && room.count >= (beat.times || 1)) room.done();
  }
});

// A drag is also two taps: the thing, then the place. Its spots are called "from" and "to".
// room.inHand says where the thing is while you hold it, so the room can draw it there.
addHand("drag", {
  shows: (now, beat, [x, y]) => showSlide(["jump"], x, y, 1),
  ends(room) { const all = room.spots(); return { from: all.find(spot => spot.id === "from"), to: all.find(spot => spot.id === "to") }; },
  down(room, beat, x, y) { const spot = room.spotAt(x, y); if (spot && spot.id === "from") Object.assign(room, { holding: "finger", holder: room.finger }); },
  up(room, beat, x, y) {
    if (room.holding !== "finger") return room.miss();
    const { from, to } = this.ends(room), whole = Math.hypot(to.x - from.x, to.y - from.y);
    if (Math.hypot(to.x - x, to.y - y) < Math.max(to.size, whole * 0.4)) return this.arrive(room, beat);       // close enough!
    room.holding = "tapped";                               // it stays picked up. Now you may also tap the place
    room.miss();
  },
  tap(room, beat, x, y) {
    const spot = room.spotAt(x, y);
    if (spot && spot.id === "from") room.holding = "tapped";
    else if (spot && room.holding) this.arrive(room, beat);
    else room.miss();
  },
  key(room, beat, name) { if (name === "jump") { if (room.holding) this.arrive(room, beat); else room.holding = "tapped"; } },
  arrive(room, beat) {
    Object.assign(room, { holding: null, inHand: null, count: room.count + 1 });
    if (beat.each) beat.each(room, room.count - 1);
    if (room.beat === beat && room.count >= (beat.times || 1)) room.done();
  },
  step(room) {
    const { from } = room.holding ? this.ends(room) : {}, { holder } = room;
    if (room.holding === "finger" && !room.fingers.includes(holder)) room.holding = null;
    room.inHand = !room.holding || !from ? null : room.holding === "finger" ? { x: holder.x, y: holder.y } : { x: from.x, y: from.y - 16 + Math.sin(room.time * 5) * 3 };
  },
  together(room, beat, part) { const { from, to } = this.ends(room); if (from && to) room.inHand = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }; }
});

const takesMove = (beat, move) => !beat.move || beat.move === "any" || beat.move === move;

addHand("move", {
  shows: (now, beat) => SHOW_MOVES[beat.move] || SHOW_TAP,
  move(room, beat, move) {
    if (!takesMove(beat, move)) return room.miss();
    room.moved(move);
    if (beat.each) beat.each(room, room.count);
    if (room.beat === beat && ++room.count >= (beat.times || 1)) room.done();
  },
  helped(room, beat) { room.moved(SHOW_MOVES[beat.move] ? beat.move : "reachUp"); }
});

// Do a move, then stay until their ring closes. Too soon? The ring starts again, nothing is lost.
addHand("lead", {
  shows: (now, beat) => SHOW_MOVES[beat.move] || SHOW_TAP,
  move(room, beat, move) {
    if (room.waiting) return;
    if (!takesMove(beat, move)) return room.miss();
    Object.assign(room, { waiting: true, ring: 0 });
    room.moved(move);
    const { voice } = room;
    if (beat.each) beat.each(room, room.count);
    if (!beat.say && room.voice === voice) room.say(DONT_MOVE);
  },
  down(room, beat) { this.tooSoon(room, beat); },
  key(room, beat) { this.tooSoon(room, beat); },
  tooSoon(room, beat) {
    if (!room.waiting || room.early >= 3) return;
    room.ring = 0;
    if (beat.early) beat.early(room);
    if (++room.early === 3 && beat.help) beat.help(room);
  },
  step(room, beat, dt) {
    if (!room.waiting) return;
    const rings = beat.rings || [3];
    room.quiet = 0;
    room.ring = Math.min(1, room.ring + dt / rings[room.count]);
    if (room.ring < 1) return;
    room.waiting = false;
    if (beat.closed) beat.closed(room, room.count);
    if (room.beat === beat && ++room.count >= rings.length) room.done();
  },
  helped(room) { if (!room.waiting) room.moved("reachUp"); },
  together(room, beat, part) { room.ring = Math.max(room.ring, part); }
});

addHand("stay", {
  quietIsRight: true, fingerIsRight: true,
  step(room, beat, dt) {
    room.still += dt;
    room.ring = Math.min(1, room.still / (beat.seconds || 3));
    if (room.ring === 1) room.done();
  }
});

addHand("breathe", {
  quietIsRight: true, fingerIsRight: true,
  step(room, beat, dt) {
    if (room.finger && room.beatTime < PATIENCE_ROOM) return;           // the breath waits for your thumbs. But not forever: maybe a hand just lies there
    if (room.you.pose !== "breathe") room.moved("breathe");
    room.still += dt;
    const breaths = Math.floor(room.still / BREATH_LONG);
    if (breaths > room.count) { room.count = breaths; if (beat.each) beat.each(room, breaths - 1); }
    if (room.beat === beat && breaths >= (beat.breaths || 1)) room.done();
  }
});

// gentle: the time also goes on when nobody holds. Somebody else holds it then.
addHand("hold", {
  fingerIsRight: true,
  shows: () => SHOW_HOLD,
  step(room, beat, dt) {
    if (room.finger || beat.gentle) room.still += dt;
    room.ring = Math.min(1, room.still / (beat.seconds || 2));
    if (room.ring === 1) room.done();
  },
  together(room, beat, part) { room.ring = Math.max(room.ring, part); }
});

// How far the thumb is from where it went down is how fast you go. Nobody touches? Then somebody walks with you.
// The first finger is the hand you hold. A second finger can jump over a puddle.
// beat.showsHow: the see-through thumb shows how to walk. Only where nobody stands in its way.
// beat.waits: so many seconds nobody walks with you yet, because you still find out how.
addHand("walk", {
  quietIsRight: true, fingerIsRight: true,
  shows: () => SHOW_WALK,
  start(room) {
    const before = room.list[room.beatNow - 1], goesOn = before && before.hand === "walk";      // you were walking already? Then nobody stops
    Object.assign(room, { from: room.walked, idle: goesOn ? room.idle : 0, wasLifted: false, wasFast: false, led: false });
  },
  end(room, beat) { room.walked = beat.to || 1; room.speed = 0; },
  step(room, beat, dt) {
    const arrow = room.fingers.find(one => one.name === "left" || one.name === "right"), first = this.first(room), way = beat.seconds || WALK_WAY, to = beat.to || 1;
    let pull = arrow ? (arrow.name === "right" ? 1 : -1) : first ? this.pull(room, beat, first) : 0;
    const fastest = beat.fastest || 1, slow = room.beatTime > PATIENCE_ROOM && room.walked - room.from < room.beatTime / way * fastest / 4;
    room.idle = pull ? 0 : room.idle + dt;
    if (slow) room.led = true;                             // forth and back and forth: now somebody takes your hand until you are there
    const lifted = room.led || room.idle > (beat.waits || 4);
    if (lifted) pull = Math.max(0.5, pull);
    if (lifted && !room.wasLifted && beat.lifted) beat.lifted(room);
    room.wasLifted = lifted;
    room.speed = pull * fastest;
    room.walked = Math.max(room.from, Math.min(to, room.walked + room.speed * dt / way));
    if (room.walked >= to) room.done();
  },
  first(room) { return room.fingers.filter(one => !one.name).pop(); },
  pull(room, beat, finger) {
    const most = (WALK_HARD + 10) / view.scale;
    finger.startX = Math.max(finger.x - most, Math.min(finger.x + most, finger.startX));      // so it is never far to turn around
    const far = (finger.x - finger.startX) * view.scale, hard = beat.soft && Math.abs(far) > WALK_HARD;
    if (hard && !room.wasFast && beat.tooFast) beat.tooFast(room);
    room.wasFast = hard;
    return Math.abs(far) < WALK_STILL ? 0 : Math.sign(far) * Math.min(1, Math.abs(far) / WALK_FULL) * (hard ? 0.5 : 1);
  },
  move(room, beat, name, finger) {
    if (finger.name === "left" || finger.name === "right" || (finger === this.first(room) && name !== "reachUp")) return;
    if (!room.fingers.includes(finger) || finger !== this.first(room)) { if (beat.move) beat.move(room, name); }              // a quick tap, or the second finger
  },
  together(room, beat, part) { room.walked = Math.max(room.walked, room.from + ((beat.to || 1) - room.from) * part); }
});


// ============================================================
//  HELP FOR ROOMS WITH MANY PEOPLE
// ============================================================

// Rows of people, from the back to the front. away is 0 for the row next to you.
// more.you: how much of the picture (0 to 1) stays free for you. more.far: where the last row stands, 0 is the bottom and 1 is the top.
// In the studio write far: 0.4, or they stand on the wall. more.gap: steps between two people at size 1.
// places are good spots in that row, from the middle to the sides, and never behind the person in front.
function roomRows(room, howMany, more = {}) {
  const { left, right, middle, bottom, tall, wide, upright } = room.box, many = upright ? Math.min(5, howMany) : Math.min(2, howMany), rows = [];
  const you = more.you || (upright ? 0.3 : 0.22), far = more.far || Math.max(upright ? 0.68 : 0.5, you + (many - 1) * 0.1), front = bottom - tall * you, back = bottom - tall * far;
  for (let i = 0; i < many; i++) {
    const near = many === 1 ? 1 : i / (many - 1), away = many - 1 - i, size = 0.75 + 0.75 * near, gap = (more.gap || 106) * size, places = [];
    for (let k = away % 2 ? 0.5 : 0; k * gap < wide / 2 - 34 * size; k++) places.push(...(k ? [middle - k * gap, middle + k * gap] : [middle]));
    rows.push({ y: back + (front - back) * near, size, left, right, away, places });
  }
  return rows;
}

// What somebody some rows away does now: your move, a bit later. Until it gets there they still do the one before.
function copyWave(room, away, seconds, from = room.you) {
  let now = from;
  while (now && room.time < now.since + away * seconds) now = now.before;
  return { pose: now ? now.pose : "stand", ring: Math.max(0, Math.min(1, (room.time - from.since - away * seconds) / 0.6)) };
}

// 0 is empty, 1 is full of air. It waits while a finger is down.
function roomBreath(room) { return 0.5 - 0.5 * Math.cos((room.beat && room.beat.hand === "breathe" ? room.still : room.time) / BREATH_LONG * Math.PI * 2); }

function drawRing(brush, x, y, size, howFull, color = "#ffd23f") {
  const turn = Math.PI * 2, thick = Math.max(5, Math.min(9, size * 0.28)), full = Math.max(0, Math.min(1, howFull));
  brush.save();
  brush.lineCap = "round";
  brush.strokeStyle = brush.fillStyle = "#2b1b33";
  brush.lineWidth = thick + 5;
  brush.beginPath();
  if (full < 0.02) {                                       // a dot: it has not started
    brush.arc(x, y, thick + 2.5, 0, turn);
    brush.fill();
    brush.fillStyle = color;
    brush.beginPath();
    brush.arc(x, y, thick, 0, turn);
    brush.fill();
  } else {
    brush.arc(x, y, size, -turn / 4, turn * (full - 0.25));
    brush.stroke();
    brush.strokeStyle = color;
    brush.lineWidth = thick;
    brush.stroke();
  }
  brush.restore();
}

// The small bubble of the shy people: "Jump?", "Spin?" or "Stay?"
function drawWish(brush, words, x, y, t = 0) {
  const up = calmMotion ? 0 : Math.sin(t * 2.4) * 2, letters = Math.max(22, 17 / view.scale);
  brush.save();
  brush.font = "bold " + letters + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  brush.textAlign = "center";
  const wide = brush.measureText(words).width + 28;
  brush.lineJoin = "round";
  brush.beginPath();
  Art.kit.roundBox(brush, x - wide / 2, y - 30 - letters + up, wide, letters + 16, 12);
  brush.moveTo(x - 9, y - 15 + up);
  brush.lineTo(x, y - 2 + up);
  brush.lineTo(x + 9, y - 15 + up);
  brush.strokeStyle = "#2b1b33";
  brush.lineWidth = 6;
  brush.stroke();
  brush.fillStyle = "#fff8e6";
  brush.fill();
  brush.fillStyle = "#2b1b33";
  brush.fillText(words, x, y - 25 + up);
  brush.restore();
}

// Lamps on a string. howMany (0 to 1) says how much of the string is lit.
function drawLampString(brush, x1, y1, x2, y2, howMany, t = 0) {
  const many = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 74)) + 1, sag = Math.min(46, Math.abs(x2 - x1) * 0.07), wind = calmMotion ? 0 : Math.sin(t * 1.3) * 2.5;
  const at = part => [x1 + (x2 - x1) * part + Math.sin(part * Math.PI) * wind, y1 + (y2 - y1) * part + Math.sin(part * Math.PI) * sag];
  brush.save();
  brush.strokeStyle = "#2b1b33";
  brush.lineWidth = 3.5;
  brush.beginPath();
  for (let i = 0; i <= 24; i++) brush.lineTo(...at(i / 24));
  brush.stroke();
  for (let i = 0; i < many; i++) {
    const [x, y] = at((i + 0.5) / many), lit = howMany * many > i + 0.5;
    if (lit) Art.kit.glow(brush, x, y + 14, 36, "255, 214, 110", 0.75);
    Art.kit.inked(brush, () => Art.kit.roundBox(brush, x - 5, y - 2, 10, 9, 2), "#4a3a52", 3, "#2b1b33");
    Art.kit.inked(brush, () => Art.kit.oval(brush, x, y + 16, 8.5, 10), lit ? "#ffe27a" : "#a79fb3", 3, "#2b1b33");
  }
  brush.restore();
}


// ============================================================
//  MORGAN STREET STUDIO: white arches, a gray floor, and the window
//  Every room in the studio uses this wall, so it is always the same studio.
// ============================================================

// Where things are in it. Doña Meche's spot is in the light of the window.
function studioPlaces(box) {
  const floor = box.bottom - box.tall * 0.42, tall = Math.min(300, (floor - box.top) * 0.62), wide = Math.min(170, box.wide * 0.27), x = box.left + box.wide * 0.95 - wide * 0.5;
  return { floor, window: { x, y: floor - tall * 0.24, wide, tall: tall * 0.76 }, hers: { x: x - wide * 0.1, y: floor + (box.bottom - floor) * 0.24 }, roof: floor - tall * 1.12 };
}

// light goes from 0 (night) to 1 (a bright morning). Use it inside room.painted.
function paintStudio(pen, box, light = 1) {
  const { kit } = Art, { floor, window: glass, hers, roof } = studioPlaces(box), deep = box.bottom - floor, middle = box.left + box.wide / 2;
  kit.box(pen, box.left, box.top, box.wide, box.tall, "#d3dbe1");                                                // the vault
  paintArches(pen, box, roof);
  kit.box(pen, box.left, roof, box.wide, floor - roof, "#edf1f2");                                              // the wall
  kit.box(pen, box.left, roof, box.wide, 9, "#ffffff");
  kit.box(pen, box.left, roof + 9, box.wide, 5, "#b9c4ce");
  paintMirror(pen, box.left - 20, glass.x - glass.wide * 0.5 - box.wide * 0.09, floor);
  paintTallWindow(pen, glass, light);
  kit.box(pen, box.left, floor - 12, box.wide, 12, "#c6d0d8");
  kit.box(pen, box.left, floor, box.wide, deep, "#a2abb4");                                                     // the floor
  for (let i = 0; i < 6; i++) kit.box(pen, box.left, floor + deep * Math.pow(i / 6, 1.7), box.wide, 2 + i * 0.7, "rgba(84, 96, 112, 0.2)");
  for (let i = -7; i <= 7; i++) kit.line(pen, middle + i * box.wide * 0.09, floor, middle + i * box.wide * 0.24, box.bottom, 2, "rgba(84, 96, 112, 0.16)");
  kit.box(pen, box.left, floor, box.wide, 5, "#7f8893");
  pen.fillStyle = "rgba(255, 236, 170, " + 0.75 * light + ")";                                                  // the sun on her spot
  pen.beginPath();
  kit.polygon(pen, [hers.x - glass.wide * 0.55, hers.y - 26, hers.x + glass.wide * 0.4, hers.y - 26, hers.x + glass.wide * 0.55, hers.y + 40, hers.x - glass.wide * 0.8, hers.y + 40]);
  pen.fill();
  if (light < 1) kit.box(pen, box.left, box.top, box.wide, box.tall, "rgba(43, 27, 66, " + (1 - light) * 0.6 + ")");
}

// The white bows that hold the roof, with zig-zag bars inside. The far ones are smaller and paler.
function paintArches(pen, box, roof) {
  const across = Math.max(300, Math.min(560, box.wide)), many = Math.ceil(box.wide / across), high = Math.min(150, (roof - box.top) * 0.55);
  if (roof - box.top < 40) return;
  for (const [up, size, white, shade] of [[0.62, 0.72, "#e4eaee", "#c3ced6"], [0.06, 1, "#ffffff", "#a9b5c1"]]) {
    for (let i = 0; i < many; i++) {
      const wide = across * size, x = box.left + box.wide / 2 + (i - (many - 1) / 2) * across, y = roof - 8 - (roof - box.top) * up * 0.8, bow = part => y - high * size * (0.2 + 0.8 * Math.sin(part * Math.PI));
      for (const [down, color] of [[4, shade], [0, white]]) {
        pen.strokeStyle = color;
        pen.lineWidth = 5 * size;
        pen.beginPath();
        for (let k = 0; k <= 10; k++) {                    // the zig-zag bars
          const part = k / 10, at = x + (part - 0.5) * wide;
          pen[k ? "lineTo" : "moveTo"](at, (k % 2 ? bow(part) : y) + down);
        }
        pen.stroke();
        pen.lineWidth = 9 * size;
        pen.beginPath();
        pen.moveTo(x - wide / 2, y + down);
        pen.lineTo(x + wide / 2, y + down);
        for (let k = 24; k >= 0; k--) pen.lineTo(x + (k / 24 - 0.5) * wide, bow(k / 24) + down);
        pen.stroke();
      }
    }
  }
}

function paintMirror(pen, left, right, floor) {
  const { kit } = Art, tall = 176, y = floor - 30 - tall;
  if (right - left < 60) return;
  kit.box(pen, left, y, right - left, tall, "#5f6a77");
  kit.box(pen, left + 5, y + 5, right - left - 10, tall - 10, "#dbe5ea");
  kit.box(pen, left + 5, y + tall * 0.72, right - left - 10, tall * 0.28 - 5, "#b4bec7");
  pen.save();
  pen.beginPath();
  pen.rect(left + 5, y + 5, right - left - 10, tall - 10);
  pen.clip();
  for (let x = left; x < right; x += 190) kit.line(pen, x + 60, y + tall, x + 130, y, 26, "rgba(255, 255, 255, 0.45)");
  pen.restore();
  kit.line(pen, left, y + tall * 0.62, right + 6, y + tall * 0.62, 8, "#8d6a45");                               // the wooden bar
  kit.line(pen, left, y + tall * 0.62 - 1.5, right + 6, y + tall * 0.62 - 1.5, 4.5, "#d9b78f");
}

// A tall window with a round top. By day we see the sky, at night the city.
function paintTallWindow(pen, { x, y, wide, tall }, light) {
  const { kit } = Art, half = wide / 2, top = y - tall, trace = more => {
    pen.beginPath();
    pen.moveTo(x - half - more, y + more);
    pen.lineTo(x - half - more, top + half);
    pen.arc(x, top + half, half + more, Math.PI, 0);
    pen.lineTo(x + half + more, y + more);
    pen.closePath();
  };
  trace(10);
  pen.fillStyle = "#ffffff";
  pen.fill();
  pen.lineWidth = 4;
  pen.strokeStyle = "#8e9ba8";
  pen.stroke();
  pen.save();
  trace(0);
  pen.clip();
  kit.box(pen, x - half, top, wide, tall, kit.mix("#2a2455", "#bfe4f5", light));
  kit.box(pen, x - half, top + tall * 0.55, wide, tall * 0.45, kit.mix("#3b2f63", "#fbe9c4", light));
  for (const [far, high, color] of [[0, 0.34, "#c98a6b"], [0.3, 0.24, "#a86a5c"], [0.62, 0.4, "#d3a15f"]]) kit.box(pen, x - half + wide * far, y - tall * high, wide * 0.38, tall * high, kit.mix("#241d44", color, light * 0.8 + 0.1));
  pen.restore();
  for (const [x1, y1, x2, y2] of [[x, top, x, y], [x - half, top + tall * 0.42, x + half, top + tall * 0.42], [x - half, top + tall * 0.72, x + half, top + tall * 0.72]]) kit.line(pen, x1, y1, x2, y2, 6, "#ffffff");
  kit.box(pen, x - half - 16, y + 6, wide + 32, 11, "#ffffff");
  kit.box(pen, x - half - 16, y + 15, wide + 32, 4, "#8e9ba8");
}
