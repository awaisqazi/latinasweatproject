// ============================================================
//  FALL 2025, beat 1: PÁSALO.
//  A September evening on Don Beto's corner.
//
//  First Xochi says what the whistles were for. She says it once,
//  before the first note. Then the neighbors practice, softly.
//  And then they make a second thing out of the same whistle:
//  a tune that says "I'm here". You make one, too, and it stays
//  yours for the rest of the game.
//
//  Your thumb:  a tap is a short note, a longer touch is a long note.
//               lift your thumbs for one breath, and it carries far.
//
//  In this file:  1. numbers and tunes to play with   2. where things stand
//                 3. blowing and listening            4. your hand
//                 5. the beats                        6. the pictures
//
//  Try this: change BETOS, the tune Don Beto thinks is the best one.
// ============================================================

(function () {
  const kit = Art.kit;
  const { inked, inkedLine, line, box, circle, oval, polygon, roundBox, mix, hash } = kit;

  // ==========================================================
  //  1. NUMBERS AND TUNES TO PLAY WITH
  // ==========================================================

  const COMING = 1.6;              // seconds until you are at the corner
  const READ_FIRST = 5;            // the shoebox opens after this many seconds, so there is time to read
  const HE_SHOWS = 8;              // nobody touched the box? Then Don Beto holds one whistle up, so you see what it is about
  const READ_NEXT = 5.5;           // the next line stays at least this long, even with the fastest thumbs
  const HE_GIVES = 4;              // seconds without a new whistle for anybody. Then Don Beto gives the next one himself
  const HANG = { there: 1, on: 1.6, back: 2, over: 3 };       // Don Beto gets up, hangs a whistle around your neck, and sits down again
  const HOLD_FOR_LONG = 0.35;      // a thumb that stays down longer than this blows a long note
  const SHORT = 0.26, LONG = 0.62; // how long the two notes are
  const GAP = 0.2;                 // the little rest after a note
  const QUIET_BEFORE = 1.5;        // so long it is quiet before a tune comes from the left
  const APART = 0.45;              // your notes are never closer together than this. A whistle here is never fast
  const FOUR_APART = 0.5;          // four neighbors on the avenue, one after the other
  const OUT_OF_AIR = 0.9;          // nobody can blow longer than this
  const BREATH = 2;                // seconds until your breath is full
  const LEAST = 3, MOST = 5;       // how many notes your own tune has
  const TUNE_OVER = 1.6;           // so long you are quiet, and then your tune is finished

  // Five pitches, low to high. Each one has a color, so you can see a tune with the sound off.
  const NOTE_COLORS = ["#4c86c6", "#17b890", "#ffd23f", "#f2803a", "#ff5d8f"];
  const dot = pitch => ({ long: false, pitch }), bar = pitch => ({ long: true, pitch });

  const PRACTICE = [dot(1), bar(3)];               // the tune everybody practices
  const BETOS = [bar(0), dot(2), dot(4)];          // Don Beto's own tune
  const READY = [dot(1), bar(3), dot(1)];          // your tune, if you do not make one
  const KEY_LADDER = [1, 3, 2, 4, 0];              // with keys every note has another pitch. Left and Right move them
  const WIDEST = 220;                              // half of a string with five long notes on it
  const BIGGER = 1.35;                             // so much bigger are the beads while they hang over the window on the left

  // The neighbors of this evening. Everybody tries the new whistle on a different note.
  const PEOPLE = {
    one:    { ...People.make(5900, "street"), hairdo: "bun", hair: "#b9b4b8", glasses: true, top: "#8a4f7d", cut: "skirt", bottom: "#6b2f4e", skin: "#b97a4a", legs: "shoes" },
    two:    { ...People.make(5901, "street"), hairdo: "curls", hair: "#1f1720", top: "#f2b134", cut: "pants", bottom: "#3a5580", skin: "#7a4729", glasses: false, legs: "shoes" },
    three:  { ...People.make(5902, "street"), hairdo: "cap", top: "#4c86c6", hair: "#2a1a1c", cut: "pants", bottom: "#2f2a3a", skin: "#cf935f", glasses: false, legs: "shoes" },
    left:   { ...People.make(5903, "street"), hairdo: "tail", hair: "#3a221c", top: "#e4572e", skin: "#e0a878", glasses: false, legs: "shoes" },
    mom:    { ...People.make(5904, "street"), hairdo: "long", hair: "#2a1a1c", top: "#3f8f5f", skin: "#9a5f38", glasses: false, legs: "shoes" },
    grocer: { ...People.make(5905, "street"), hairdo: "short", hair: "#5a3320", top: "#c8443c", cut: "pants", bottom: "#7a5a3c", skin: "#b97a4a", glasses: true, legs: "shoes" },
    teenA:  { ...People.make(5906, "street"), hairdo: "braids", hair: "#1f1720", top: "#d9567a", cut: "pants", bottom: "#3a5580", skin: "#cf935f", size: 0.92, legs: "shoes" },
    teenB:  { ...People.make(5907, "street"), hairdo: "curls", hair: "#3a221c", top: "#17b890", cut: "shorts", bottom: "#2f2a3a", skin: "#e0a878", size: 0.95, legs: "wheels" },
    kid:    { ...People.make(5908, "street"), hairdo: "short", hair: "#2a1a1c", top: "#ffd23f", skin: "#b97a4a", size: 0.7, glasses: false, legs: "shoes" },
    parent: { ...People.make(5909, "street"), hairdo: "bun", hair: "#3a221c", top: "#7a5bb0", skin: "#b97a4a", glasses: false, legs: "shoes" }
  };
  const GETS = ["one", "two", "three"];                                            // who gets a whistle from you
  const FIRST_NOTE = { one: 0, two: 2, three: 4 };
  const WHISTLES = { one: "#ff5d8f", two: "#17b890", three: "#4c86c6", left: "#f2803a", you: "#ffd23f", beto: "#e4572e", teenA: "#17b890", teenB: "#ffd23f", kid: "#ff5d8f" };

  // ==========================================================
  //  2. WHERE THINGS STAND
  //  We ask every time, because a phone can turn.
  // ==========================================================

  const soft = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const between = (a, b, part) => a + (b - a) * part;

  // 0 is a phone held upright, 1 is a phone on its side. A tablet is somewhere in the middle.
  const sideways = where => Math.max(0, Math.min(1, (where.wide / 2 - 302) / 346));

  // Don Beto's corner, seen from the street.
  function corner(where) {
    const part = sideways(where), at = (upright, side) => where.middle + between(upright, side, part), tall = where.upright;
    const floor = where.bottom - (tall ? 215 : 66), size = tall ? 1.6 : 1.5;
    return {
      at, tall, floor, size, post: at(-178, -290), lamps: floor - (tall ? 452 : 400), beads: floor - (tall ? 352 : 300), shoebox: { x: at(40, 44), y: floor - 78 },
      you: { x: at(-152, -212), y: floor + 26, size: size * 1.08 }, betoHome: { x: at(-62, -106), y: floor + 18, size: size * 1.02 },
      beto: { x: at(-22, -22), y: floor - 74, size }, one: { x: at(-84, -88), y: floor - 34, size: size * 0.95 }, two: { x: at(86, 98), y: floor - 34, size: size * 0.95 },
      three: { x: at(146, 196), y: floor + 4, size }, grocer: { x: at(220, 420), y: floor + (tall ? 62 : 36), size: size * 1.08 }
    };
  }

  // Every window of the corner, from left to right. y is the sill.
  function cornerWindows(at) {
    const down = at.floor - 158, up = at.floor - 442, list = [
      { id: "far left", x: at.at(-520, -560), y: down, w: 84, h: 116 }, { id: "left", x: at.at(-243, -372), y: down, w: 88, h: 124 },
      { id: "beto 1", x: at.at(-118, -166), y: down, w: 66, h: 112 }, { id: "up 1", x: at.at(-112, -166), y: up, w: 66, h: 118 }, { id: "up 2", x: at.at(0, 0), y: up, w: 66, h: 118 },
      { id: "up 3", x: at.at(112, 166), y: up, w: 66, h: 118 }, { id: "beto 2", x: at.at(118, 166), y: down, w: 66, h: 112 },
      { id: "mom", x: at.at(243, 372), y: down, w: 88, h: 124 }, { id: "far right", x: at.at(520, 560), y: down, w: 84, h: 116 }
    ];
    return list;
  }

  // The wide avenue, from farther away.
  function avenue(where) {
    const part = sideways(where), at = (upright, side) => where.middle + between(upright, side, part), tall = where.upright;
    const floor = where.bottom - (tall ? 250 : 88), size = tall ? 1.02 : 1;
    return {
      at, tall, floor, size, road: between(150, 320, part), sky: floor - (tall ? 118 : 62), lamps: floor - (tall ? 415 : 346), roof: floor - (tall ? 560 : 372),
      you: { x: at(-172, -372), y: floor + 14, size: size * 1.05 }, beto: { x: at(-258, -462), y: floor + 6, size },
      teenA: { x: at(190, 380), y: floor + 6, size }, teenB: { x: at(252, 452), y: floor + 10, size }
    };
  }
  function avenueWindows(at) {
    const y = at.floor - (at.tall ? 268 : 190), high = y - (at.tall ? 150 : 128);
    return [
      { id: "kid", x: at.at(-232, -520), y, w: 84, h: 96 }, { id: "left up", x: at.at(-232, -520), y: high, w: 70, h: 84 }, { id: "left 2", x: at.at(-420, -400), y, w: 60, h: 84 },
      { id: "right 1", x: at.at(208, 398), y, w: 56, h: 84 }, { id: "right 2", x: at.at(272, 470), y, w: 56, h: 84 }, { id: "right 3", x: at.at(400, 560), y, w: 60, h: 84 },
      { id: "right up 1", x: at.at(208, 398), y: high, w: 56, h: 84 }, { id: "right up 2", x: at.at(272, 470), y: high, w: 56, h: 84 }
    ];
  }

  const isFar = room => room.my.far > 0.5;

  // Where somebody's whistle is while they blow. The ones you never see are just outside the picture.
  function mouthOf(room, who) {
    const where = room.box, at = isFar(room) ? avenue(where) : corner(where);
    if (who === "tune") return stringSpot(room);
    if (who === "away") return { x: where.right + 6, y: at.beads };
    if (who === "unseen") return { x: where.left - 6, y: at.floor - 150 };
    if (who === "left" || who === "kid") {
      const spot = (isFar(room) ? avenueWindows(at) : cornerWindows(at)).find(one => one.id === who) || at.you;
      return { x: spot.x + (who === "kid" ? 24 : 17), y: spot.y - (who === "kid" ? 24 : 30) };
    }
    const spot = who === "beto" && room.my.home && !isFar(room) ? at.betoHome : at[who] || at.you, side = facesLeft(room, who) ? -1 : 1;
    const sits = !isFar(room) && (who === "one" || who === "two" || (who === "beto" && !room.my.home));
    return lipsOf(who, spot, sits, side);
  }

  // Everybody has another head: Don Beto's is long, a hero's is big, a teen on wheels sits.
  function lipsOf(who, { x, y, size }, sits, side) {
    if (who === "you" || who === "beto") {
      const hero = who === "you" ? heroNow() : Cartoons.puppet("beto"), page = size * HERO_SIZE * (hero.size || 64) / PAGE, head = headSpot(hero);
      return { x: x + side * (head.x + 20 * head.size - 200) * page, y: y + (head.y + 42 * head.size - PAGE_FLOOR + (sits ? (PAGE_FLOOR - hero.parts.legFront.y) * 0.81 : 0)) * page };
    }
    const real = size * CROWD_SIZE * PEOPLE[who].size, [headX, headY] = People.jointsOf(sits ? "sit" : "stand", 0).head;
    return { x: x + side * (headX + 6) * real, y: y + (headY + 7) * real };
  }
  const facesLeft = (room, who) => ["two", "three", "grocer", "teenA", "teenB", "away"].includes(who) || (who === "beto" && room.my.home && !isFar(room));

  // ==========================================================
  //  3. BLOWING AND LISTENING
  // ==========================================================

  const tuneLong = notes => notes.reduce((sum, note) => sum + (note.long ? LONG : SHORT) + GAP, 0);

  // Somebody blows one note: you hear it, and a colored ring flies out of the whistle.
  // Two notes in the same blink? Then you see both and hear one, so it never sounds fast.
  function sing(room, who, note) {
    const my = room.my, tooSoon = room.time - my.heardAt < 0.25;
    show(room, who, note);
    if (tooSoon) return { stop() {} };
    my.heardAt = room.time;
    return room.tune([{ long: note.long, pitch: note.pitch }]);
  }
  function show(room, who, note) {
    const my = room.my;
    my.blowing[who] = room.time + (note.long ? LONG : SHORT);
    my.rings.push({ who, pitch: note.pitch, long: note.long, at: room.time });
    my.catEar = room.time;
  }

  // Somebody plays a whole tune, note after note.
  function playTune(room, who, notes, wait = 0) {
    room.my.playing.push({ who, notes, next: 0, at: room.time + wait });
    return wait + tuneLong(notes);
  }
  const isPlaying = (room, who) => room.my.playing.some(one => one.who === who);

  function stepTunes(room) {
    const my = room.my;
    for (const one of my.playing) {
      if (room.time < one.at) continue;
      const note = one.notes[one.next++];
      if (!note) continue;
      sing(room, one.who, note);
      one.at = room.time + (note.long ? LONG : SHORT) + GAP;
    }
    my.playing = my.playing.filter(one => one.next <= one.notes.length);
    my.rings = my.rings.filter(ring => room.time - ring.at < 1.2);
    if (my.cut && room.time >= my.cut.at) { my.cut.sound.stop(); my.cut = null; }
  }

  // The beads on their string. They hang over somebody, and then they slide on to the next one.
  function hang(room, notes, place, more = {}) { room.my.string = { notes, place, from: place, since: room.time, seconds: 1, ...more }; }
  function slide(room, place, seconds) { Object.assign(room.my.string, { from: room.my.string.place, place, since: room.time, seconds }); }

  const beadWide = note => note.long ? 64 : 30;
  const halfOf = notes => notes.reduce((sum, note) => sum + beadWide(note) + 16, -16) / 2 + 28;        // half of the whole string

  // Over the window on the left it is a bit bigger, so you see it from far away. grow says how much.
  function stringSpot(room) {
    const { my, box: where } = room, at = corner(where), string = my.string || { notes: my.mine, place: "you", from: "you", since: 0, seconds: 1 };
    const half = my.home ? WIDEST : halfOf(string.notes), edge = where.left + 8, block = between(at.you.x, at.three.x, 0.45);
    const spots = { left: Math.max(at.at(-206, -372), edge + half * BIGGER), you: Math.max(at.you.x, edge + half), right: at.three.x, block, away: where.right + 250, before: where.left - 250 };
    const part = soft((room.time - string.since) / string.seconds), overLeft = (string.from === "left" ? 1 - part : 0) + (string.place === "left" ? part : 0);
    return { x: between(spots[string.from], spots[string.place], part), y: at.beads, grow: 1 + (BIGGER - 1) * overLeft };
  }

  // A whistle flies out of the shoebox into somebody's hand. Then they try it, softly, one after the other.
  function give(room, who) {
    const my = room.my;
    if (my.given.includes(who)) return;
    my.given.push(who);
    my.handedAt = room.time;
    my.flights.push({ who, since: room.time });
    my.nextTry = Math.max(room.time + 0.65, my.nextTry + 0.45);
    room.laterInRoom(my.nextTry - room.time, () => sing(room, who, dot(FIRST_NOTE[who])));
  }

  // Who can get a whistle now. Yours comes last, and it does not come from you: Don Beto hangs it around your neck.
  function whoIsNext(room) {
    if (room.my.open < 0.9) return [];
    const at = corner(room.box), waiting = GETS.filter(who => !room.my.given.includes(who));
    return waiting.map(who => ({ id: who, x: at[who].x, y: at[who].y - (who === "three" ? 66 : 44) * at.size, size: 46 }));
  }

  function lightUp(room, ...ids) { for (const id of ids) room.my.lights[id] = room.my.lights[id] || 0.01; }
  function goal(room, goals) { Object.assign(room.my.goals, goals); }

  // Things that glide: the gray, the lamps, the lid, and how far away we look from.
  const SPEED = { gray: 0.07, lamps: 0.5, across: 0.6, open: 2.4, far: 0.65 };

  function step(room, dt) {
    const my = room.my;
    for (const name in my.goals) {
      const speed = (name === "far" && calmMotion ? 3 : name === "lamps" ? my.lampSpeed : SPEED[name]) * dt;
      my[name] += Math.max(-speed, Math.min(speed, my.goals[name] - my[name]));
    }
    for (const id in my.lights) my.lights[id] = Math.min(1, my.lights[id] + dt * 1.4);
    if (my.blow && room.beat.hand !== "fallWhistle") letGoOfNote(room);          // the finger is still down, but the game went on
    stepTunes(room);
  }

  // Nobody touched anything? Then Don Beto blows it beside you.
  function helpNow(room, beat) {
    const my = room.my;
    letGoOfNote(room);
    my.oops = null;
    if (beat.four) return blowTogether(room);
    if (beat.notes) { flyNote(room, "beto", "middle"); return playTune(room, "beto", [dot(2)]); }
    if (beat.copy) { my.mine = []; hang(room, beat.copy, "you", { hear: "beto" }); return playTune(room, "beto", beat.copy); }
    playTune(room, "beto", fillUp(my));
  }

  // ==========================================================
  //  4. YOUR HANDS
  // ==========================================================

  // Look at the shoebox and read. When the lid is open, any touch gives the first whistle away.
  addHand("fallShoebox", {
    step(room) { if (room.beatTime > READ_FIRST) goal(room, { open: 1 }); },
    tap(room, beat, x, y) {
      if (room.my.open < 0.9) { room.my.wiggle = room.time; return; }
      const spot = room.spotAt(x, y);
      if (spot) room.my.first = spot.id;
      room.done();
    },
    key(room, beat, name) { if (name === "jump") this.tap(room, beat, -9999, 0); },
    play(room) { return [["wait", READ_FIRST + 0.8], ["tap", corner(room.box).one.x, corner(room.box).one.y - 60]]; }
  });

  // Hand the others out: touch a neighbor who glows. Then Don Beto gets up, because the last one is for you.
  // Fast thumbs are fine, but it goes on only after there was time to read. Nobody touches? Then he does it all himself.
  addHand("whistleGive", {
    quietIsRight: true,
    tap(room, beat, x, y) { const spot = room.spotAt(x, y); if (spot) this.hand(room, spot); },
    key(room, beat, name) {
      const all = room.spots();
      if (name === "left" || name === "right") room.glow = (room.glow + 1) % Math.max(1, all.length);
      if (name === "jump" && all.length) this.hand(room, all[room.glow] || all[0]);
    },
    hand(room, spot) { Sound.play("pop"); room.glow = 0; give(room, spot.id); },
    step(room) {
      const my = room.my, next = whoIsNext(room)[0];
      if (next && room.time - my.handedAt > HE_GIVES) give(room, next.id);
      if (!next && my.hang === null && room.time - my.handedAt > 0.9) { my.hang = room.time; room.later(HANG.on, () => Sound.play("chime")); }
      if (my.hang !== null && room.time - my.hang > HANG.over && room.beatTime > READ_NEXT) room.done();
    },
    play(room) { const next = room.spots()[0]; return next ? [["wait", 0.5], ["tap", next.x, next.y]] : [["wait", 0.5]]; }
  });

  // The whistle. A beat says what it wants:
  //   copy: PRACTICE   the same shorts and longs     notes: 1   just one note     own: true   a tune of your own
  addHand("fallWhistle", {
    down(room, beat, x, y) { this.blow(room, beat, pitchAt(room.box, y)); },
    tap(room, beat) { this.lift(room, beat); },
    up(room, beat) { this.lift(room, beat); },
    key(room, beat, name) {
      const my = room.my;
      if (name === "left") my.higher += 4;                                           // four up in a ring of five is one down
      if (name === "right") my.higher += 1;
      if (name === "jump") this.blow(room, beat, (KEY_LADDER[my.mine.length % 5] + my.higher) % 5);
    },
    keyUp(room, beat, name) { if (name === "jump") this.lift(room, beat); },

    blow(room, beat, pitch) {
      const my = room.my;
      if (my.wait || my.blow || my.oops || isPlaying(room, "left") || room.time - my.lastNote < APART) return;
      pitch = beat.copy ? beat.copy[my.mine.length].pitch : beat.own ? otherNote(my, pitch) : pitch;      // copying? Then only short and long matter
      if (!my.mine.length) my.full = my.air > 0.95;
      my.lastNote = room.time;
      if (my.help) show(room, "beto", bar(pitch));                                  // he blows it along with you
      my.blow = { since: room.time, pitch, sound: sing(room, "you", bar(pitch)) };
    },

    // You lifted your thumb, or you are out of air: now we know if it was short or long.
    lift(room, beat) {
      const my = room.my, blow = my.blow;
      if (!blow) return;
      const long = room.time - blow.since >= HOLD_FOR_LONG;
      my.cut = { at: Math.max(room.time, blow.since + SHORT), sound: blow.sound };
      my.blowing.you = my.cut.at;
      my.blow = null;
      my.mine.push({ long: my.help && beat.copy ? beat.copy[my.mine.length].long : long, pitch: blow.pitch });
      if (beat.copy) goal(room, { lamps: 0.3 });                                    // any note at all lights your own stoop
      this.listen(room, beat);
    },

    listen(room, beat) {
      const my = room.my, mine = my.mine;
      if (beat.own) { if (mine.length >= MOST) my.wait = 0.6; return; }
      if (beat.notes) { beat.each(room); my.wait = beat.pause; return; }
      if (mine.length < beat.copy.length) return;
      const same = my.help || mine.every((note, i) => note.long === beat.copy[i].long);
      if (!same) return this.again(room, beat, false);
      if (!my.full && !my.help) return this.again(room, beat, true);
      my.wait = 0.35;
    },

    // Not quite. The beads fall down, nothing is lost, and we hear it one more time.
    // Too far: the notes were right, but there was no breath behind them. Then the tune gets only half the way.
    again(room, beat, tooFar) {
      const my = room.my;
      Object.assign(my, { oops: { tooFar, since: room.time }, air: 0, breathFrom: room.time + 9 });
      if (tooFar) { room.say("Too far! Breathe first, then blow."); slide(room, "block", 0.7); goal(room, { lamps: 0.45 }); }
      else room.say("¿Cómo?", { name: "", ...mouthOf(room, "left") });
      room.miss();
      room.later(1.9, () => {
        Object.assign(my, { mine: [], oops: null, breathFrom: room.time });
        hang(room, beat.copy, "you", { ghost: true });
        goal(room, { lamps: 0.3 });
        if (tooFar) return;
        room.say(beat.say);
        my.breathFrom += playTune(room, "left", beat.copy, 0.5);
      });
    },

    step(room, beat, dt) {
      const my = room.my;
      if (my.wait) { my.wait = Math.max(0, my.wait - dt); if (!my.wait) room.done(); return; }
      if (my.blow) {
        my.air = Math.max(0, my.air - dt * 0.7);
        if (!room.finger) return letGoOfNote(room);                                  // the finger is gone because of a pause: that note never happened
        if (room.time - my.blow.since > OUT_OF_AIR) this.lift(room, beat);
        return;
      }
      if (!my.mine.length && room.time > my.breathFrom) my.air = Math.min(1, my.air + dt / BREATH);      // lift your thumbs, and you fill up with air
      if (beat.own && my.mine.length >= LEAST && room.time - my.lastNote > TUNE_OVER) room.done();
    },

    helped: helpNow,
    hint(brush, room, beat) { if (!teaches(room) && !breathesIn(room) && !room.my.oops) drawBlowingThumb(brush, room, noteToShow(room, beat)); },

    play(room, beat) {
      const short = ["hold", 0.12], long = ["hold", 0.6], rest = ["wait", 0.4];
      if (beat.own) return [["wait", 0.3], short, rest, long, rest, short, rest, short, ["wait", 2]];
      if (beat.notes) return [["wait", 1], long, ["wait", beat.pause + 0.2]];
      return [["wait", Math.max(0, room.my.breathFrom - room.time) + BREATH + 0.3], short, rest, long, ["wait", 0.5]];
    }
  });

  // High on the glass is a high note, low on the glass is a low note.
  function pitchAt(where, y) {
    const from = where.top + where.tall * 0.25, part = (y - from) / (where.bottom - from);
    return 4 - Math.max(0, Math.min(4, Math.floor(part * 5)));
  }

  // The same note again and again sounds like something that beeps, and this tune is a hello.
  // So a finger that stays in one place walks up and down the ladder.
  function otherNote(my, pitch) {
    const last = my.mine.length ? my.mine[my.mine.length - 1].pitch : -1, again = last >= 0 && (pitch === my.asked || pitch === last);
    my.asked = pitch;
    return again ? KEY_LADDER[(KEY_LADDER.indexOf(last) + 1) % 5] : pitch;
  }

  function letGoOfNote(room) {
    const my = room.my;
    if (!my.blow) return;
    my.blow.sound.stop();
    my.blowing.you = 0;
    my.blow = null;
  }

  // The big thumb shows the next note: a short tap, or a longer touch.
  function noteToShow(room, beat) { return beat.copy ? beat.copy[Math.min(room.my.mine.length, beat.copy.length - 1)] : beat.own ? READY[room.my.mine.length % 3] : bar(2); }
  // It never shows you to blow while you have no breath yet.
  function breathesIn(room) { return Boolean(room.beat.copy && !room.my.help && !room.my.mine.length && room.my.air < 0.95 && !room.together); }
  function teaches(room) {
    const my = room.my, there = my.far === my.goals.far;
    return Boolean(room.beat.teach && there && !my.mine.length && !my.blow && !my.oops && !isPlaying(room, "left") && !room.together && !breathesIn(room));
  }

  // ---------- one whistle, and four whistles ----------

  function flyNote(room, who, to, pitch = 2) { room.my.flying.push({ who, to, pitch, since: room.time, seconds: to === "middle" ? 2.1 : 1.9 }); }

  function blowTogether(room) {
    const my = room.my;
    if (my.crossing) return;
    my.crossing = true;
    flyNote(room, "you", "over", 1);
    if (!my.blowing.you || my.blowing.you < room.time - 1) sing(room, "you", dot(1));
    [["beto", 0], ["kid", 3], ["unseen", 4]].forEach(([who, pitch], i) => room.laterInRoom(FOUR_APART * (i + 1), () => { sing(room, who, dot(pitch)); flyNote(room, who, "over", pitch); }));
    goal(room, { across: 1, gray: 0.12 });
  }

  // ==========================================================
  //  5. THE BEATS
  // ==========================================================

  // Every whistle beat starts with clean hands and an empty breath.
  function getReady(room) { Object.assign(room.my, { mine: [], blow: null, wait: 0, oops: null, help: false, air: 0, breathFrom: 0, asked: -1, playing: [], higher: 0 }); }

  // Not enough notes for a tune? Then the ready one helps out, or the tune you made another day. Gives back what was missing.
  function fillUp(my) {
    const before = my.mine.length, saved = boxes.fall.tune;
    const from = !before && saved.length >= LEAST ? saved : before < LEAST ? READY : [];
    my.asked = -1;
    for (const note of from.slice(before)) my.mine.push({ long: note.long, pitch: before ? otherNote(my, note.pitch) : note.pitch });
    return my.mine.slice(before);
  }

  function keepYourTune(room) {
    const my = room.my;
    fillUp(my);
    my.tune = my.mine.slice(0, MOST);
    boxes.fall.tune = my.tune.map(note => ({ long: note.long, pitch: note.pitch }));
    keepBox("fall");
    hang(room, my.tune, "you");
  }

  // The avenue is far behind us now, and while nobody looks at the corner it gets dark there.
  function backAtNight(room) {
    if (!room.my.home) Object.assign(room.my, { home: true, string: null, lamps: 0, lampSpeed: 0.5 });
    goal(room, { far: 0, across: 1, lamps: 0 });
  }

  // slow: true means that a fast tap can not skip it. Every line that says "you are not alone" has that,
  // because whoever just got a whistle keeps tapping.
  const beats = [
    // ---------- round 1: the shoebox ----------
    { hand: "fallShoebox", spots: whoIsNext, patience: 13, say: "When agents were near, neighbors blew whistles. It meant: look out, and stay in if you need to.",
      done(room) { goal(room, { open: 1 }); room.my.open = 1; give(room, room.my.first); } },
    { hand: "whistleGive", spots: whoIsNext, say: "Tonight nobody is near. Tonight we practice, so everybody knows how.",
      done(room) {
        for (const who of GETS) give(room, who);
        if (room.my.hang === null) room.my.hang = -9;
        goal(room, { gray: 0.3 });
      } },

    // ---------- round 2: a tune comes from the left. Pass it on ----------
    { hand: "fallWhistle", copy: PRACTICE, teach: true, say: "Blow it like they did. ¡Pásalo!",
      start(room) {
        const wait = Math.max(0, room.my.nextTry + SHORT - room.time) + QUIET_BEFORE;               // first the last neighbor is finished, then a light, then the tune
        getReady(room);
        room.later(wait - 1, () => lightUp(room, "left"));
        goal(room, { lamps: 0.2, open: 0 });
        hang(room, PRACTICE, "left", { hear: "left" });
        const heard = playTune(room, "left", PRACTICE, wait) + 0.2;
        room.my.breathFrom = room.time + heard + 0.5;                                               // your breath starts when the beads are with you
        room.later(heard, () => { room.my.string.ghost = true; slide(room, "you", 0.6); });
      },
      help(room) { room.my.help = true; },
      done(room) { lightUp(room, "left"); hang(room, PRACTICE, "you"); goal(room, { lamps: 0.45 }); } },
    { slow: true, seconds: 5.5,                                                      // the neighbor on the right, and then a block you can not see
      start(room) {
        slide(room, "right", 0.8);
        goal(room, { lamps: 0.72, gray: 0.2 });
        const answered = playTune(room, "three", PRACTICE, 0.8);
        room.later(answered + 0.2, () => { slide(room, "away", 1.2); goal(room, { lamps: 1 }); });
        playTune(room, "away", PRACTICE, answered + 1.3);
        room.later(1.6, () => { room.my.grocer = room.time; });
      },
      done(room) { goal(room, { lamps: 1, gray: 0.2 }); room.my.string = null; room.my.grocer = room.my.grocer || room.time; } },
    { slow: true, seconds: 5, say: "She heard. Her light is on.", start: room => lightUp(room, "mom"), done: room => lightUp(room, "mom") },

    // ---------- round 3: a wide avenue ----------
    { hand: "fallWhistle", notes: 1, pause: 2.6, teach: true, patience: 9, say: "One whistle is small.",
      start(room) { getReady(room); goal(room, { far: 1 }); lightUp(room, "kid"); },
      each(room) { flyNote(room, "you", "middle"); goal(room, { across: 0.42 }); room.later(1.7, () => goal(room, { across: 0 })); },
      done: room => goal(room, { far: 1, across: 0 }) },
    { hand: "fallWhistle", notes: 1, pause: 3.4, teach: true, patience: 9, four: true, say: "Four whistles can cross the street!",
      start(room) { getReady(room); room.my.crossing = false; },
      each: blowTogether,
      done: room => goal(room, { across: 1, gray: 0.12 }) },
    { slow: true, seconds: 6.2, say: "Quiet hates a whistle!",                       // everybody over there heard it. And then we go home
      start(room) {
        ["right 1", "right up 2", "right 2", "right up 1", "right 3"].forEach((id, i) => room.laterInRoom(0.3 + i * 0.35, () => lightUp(room, id)));
        room.later(1.1, () => sing(room, "teenA", dot(2)));
        room.later(1.7, () => sing(room, "teenB", dot(4)));
        room.later(4.5, () => backAtNight(room));
      },
      done: backAtNight },

    // ---------- round 4: night. A tune of your own ----------
    { slow: true, seconds: 5.5, who: "beto", say: "This tune is just ours.",
      start(room) {
        room.my.playing = [];
        hang(room, BETOS, "you", { hear: "beto" });
        playTune(room, "beto", BETOS, 1.5);
      },
      done(room) { room.my.playing = []; } },
    { hand: "fallWhistle", own: true, say: "Make one of your own. It says: I'm here.",
      start(room) { getReady(room); room.my.string = null; },
      done: keepYourTune },
    { slow: true, seconds: 5,                                                        // off it goes, lamp after lamp
      start(room) {
        Object.assign(room.my, { playing: [], lampSpeed: 0.22 });
        slide(room, "away", 4.6);
        goal(room, { lamps: 1 });
        playTune(room, "tune", room.my.tune, 0.3);
      },
      done(room) { room.my.string = null; goal(room, { lamps: 1 }); } },
    { slow: true, seconds: 6 },                                                      // six seconds of nothing at all
    { slow: true, seconds: 5,                                                        // and then, from the other side ...
      start(room) {
        hang(room, room.my.tune, "before");
        slide(room, "you", 4);
        playTune(room, "tune", room.my.tune, 0.5);
        goal(room, { gray: 0.05 });
      },
      done(room) { hang(room, room.my.tune, "you"); } },
    { slow: true, seconds: 7, say: "Somebody answered! Nobody on this block is alone tonight.",
      start: room => cornerWindows(corner(room.box)).forEach((one, i) => room.laterInRoom(0.2 + i * 0.3, () => lightUp(room, one.id))),
      done: room => lightUp(room, ...cornerWindows(corner(room.box)).map(one => one.id)) },
    { slow: true, seconds: 5, who: "beto", say: "Not bad. Mine's better.", done: room => goal(room, { gray: 0.05, lamps: 1 }) }
  ];

  // ==========================================================
  //  6. THE PICTURES
  // ==========================================================

  function draw(brush, room, t) {
    const far = soft(room.my.far);
    if (far < 1) drawCorner(brush, room, t, far < 0.35);
    if (far) pullBack(brush, room, t, far);
    if (teaches(room)) drawBlowingThumb(brush, room, noteToShow(room, room.beat));
  }

  // The picture pulls back, away from you, until you see the whole avenue.
  function pullBack(brush, room, t, far) {
    const here = corner(room.box).you, there = avenue(room.box).you, zoom = calmMotion ? 1 : between(1.65, 1, far);
    brush.save();
    brush.globalAlpha = Math.min(1, far * 1.8);
    if (!calmMotion) {
      brush.translate(between(here.x, there.x, far), between(here.y, there.y, far));
      brush.scale(zoom, zoom);
      brush.translate(-there.x, -there.y);
    }
    drawAvenue(brush, room, t, far > 0.5);
    brush.restore();
  }

  // ---------- Don Beto's corner ----------

  function drawCorner(brush, room, t, withPeople) {
    const { my, box: where } = room, at = corner(where), night = my.home;
    room.painted(brush, night ? "corner at night" : "corner in the evening", (pen, all) => paintCorner(pen, all, night));
    gray(brush, room);
    for (const one of cornerWindows(at)) drawLight(brush, one, my.lights[one.id]);
    if (my.lights.left) inWindow(brush, cornerWindows(at)[1], () => drawNeighborOnTheLeft(brush, room, { x: at.at(-250, -372), y: at.floor - 82, size: at.size }, t));
    if (my.lights.mom) inWindow(brush, cornerWindows(at)[7], () => drawPerson(brush, PEOPLE.mom, room.beatNow === 4 && room.beatTime > 1.4 ? "wave" : "stand", at.at(243, 372), at.floor - 82 + nod(room), t, { size: at.size, flip: true }));
    drawLampString(brush, where.left - 12, at.lamps, where.right + 12, at.lamps, my.lamps, t);
    if (!withPeople) return;
    drawBreath(brush, room, at.you);
    drawShoebox(brush, room, at);
    const hanging = !night && my.hang !== null && room.time - my.hang < HANG.over;
    if (night) drawBlower(brush, room, "one", "sit", { ...at.beto, size: at.one.size }, t);
    else if (!hanging) drawBlower(brush, room, "beto", "sit", at.beto, t, holdsOneUp(room, at));
    if (!night) drawBlower(brush, room, "one", "sit", at.one, t);
    drawBlower(brush, room, "two", "sit", at.two, t);
    drawBlower(brush, room, "three", room.beatNow >= 13 ? "wave" : "stand", at.three, t);
    if (my.grocer) drawGrocer(brush, room, at, t);
    if (night) drawBlower(brush, room, "beto", room.beatNow === 8 || room.beatNow === 14 ? "talk" : "stand", at.betoHome, t);
    drawYou(brush, room, comingFromTheLeft(room, at.you), t);
    if (hanging) drawHanging(brush, room, at, t);
    drawCat(brush, room, at, t);
    drawFlights(brush, room);
    drawTune(brush, room, t);
    drawRings(brush, room);
  }

  // She blows the tune. And when yours was another one, she asks, with a hand behind her ear.
  function drawNeighborOnTheLeft(brush, room, spot, t) {
    const { oops } = room.my, asks = oops && !oops.tooFar, since = asks ? room.time - oops.since : 0;
    if (!asks) return drawBlower(brush, room, "left", isPlaying(room, "left") ? "stand" : "talk", spot, t);
    const hop = since < 0.6 ? Math.abs(Math.sin(since * 10.5)) * 7 : 0;
    drawBlower(brush, room, "left", "stand", { ...spot, x: spot.x - 6, y: spot.y - hop }, 0, atEar(spot, hop));
  }

  const nod = room => room.beatNow === 4 ? Math.max(0, Math.sin(room.beatTime * 6)) * (room.beatTime < 1.2 ? 5 : 0) : 0;

  // The gray quiet lies on the street, but never on the people. It lifts while they do something together.
  function gray(brush, room) {
    const { left, top, wide, tall } = room.box;
    if (room.my.gray > 0.01) box(brush, left, top, wide, tall, "rgba(92, 92, 118, " + (room.my.gray * 0.72).toFixed(3) + ")");
  }

  // A window with somebody at home.
  function drawLight(brush, one, how) {
    if (!how) return;
    const { x, y, w, h } = one;
    brush.save();
    brush.globalAlpha *= how;
    kit.glow(brush, x, y - h / 2, w * 1.5, "255, 217, 138", 0.5);
    inked(brush, () => roundBox(brush, x - w / 2, y - h, w, h, 4), "#ffd98a", 4);
    for (const side of [-1, 1]) {
      brush.beginPath();
      brush.moveTo(x + side * (w / 2 - 2), y - h + 2);
      brush.lineTo(x + side * w * 0.12, y - h + 2);
      brush.quadraticCurveTo(x + side * w * 0.3, y - h * 0.5, x + side * (w / 2 - 2), y - h * 0.3);
      brush.fillStyle = "#f2a65e";
      brush.fill();
    }
    brush.restore();
  }

  function inWindow(brush, one, paint) {
    brush.save();
    brush.beginPath();
    brush.rect(one.x - one.w / 2 + 3, one.y - one.h + 3, one.w - 6, one.h - 5);
    brush.clip();
    paint();
    brush.restore();
  }

  // ---------- people with whistles ----------

  function shadow(brush, x, y, wide) {
    brush.beginPath();
    oval(brush, x, y + 2, wide, wide * 0.2);
    brush.fillStyle = "rgba(43, 27, 51, 0.22)";
    brush.fill();
  }

  function drawBlower(brush, room, who, pose, spot, t, hand) {
    const my = room.my, blows = my.blowing[who] > room.time, flip = facesLeft(room, who), size = spot.size;
    if (pose !== "sit") shadow(brush, spot.x, spot.y, 24 * size);
    if (blows && pose !== "sit") spot = { ...spot, y: spot.y - Math.abs(Math.sin(t * 9)) * 4 };                             // blowing makes you hop a little
    drawPerson(brush, who === "beto" ? "beto" : PEOPLE[who], blows && pose !== "sit" ? "hold" : pose, spot.x, spot.y, t + who.length * 3, { size, flip, hand: blows ? atLips(room, who, flip) : hand });
    if (who === "beto" || who === "left" || who === "teenA" || who === "teenB" || arrived(room, who)) wear(brush, room, who, spot, pose === "sit", flip, blows);
  }

  // The hand goes up to the whistle.
  function atLips(room, who, flip) {
    const { x, y } = mouthOf(room, who);
    return { x: x + (flip ? -9 : 9), y: y + 7 };
  }

  function atEar({ x, y, size }, hop) {
    const [headX, headY] = People.jointsOf("stand", 0).head, real = size * CROWD_SIZE;
    return { x: x - 6 + (headX + 16) * real, y: y - hop + (headY + 4) * real };
  }

  // The whistle hangs on its string, or somebody blows it.
  function wear(brush, room, who, spot, sits, flip, blows) {
    const { x, y, size } = spot, side = flip ? -1 : 1, up = who === "you" ? 32 : sits ? 20 : 43, neck = who === "you" ? 42 : sits ? 32 : 55;
    if (blows) { const at = mouthOf(room, who); return drawWhistle(brush, at.x + side * 7 * size, at.y, size * 0.6, WHISTLES[who], flip); }
    for (const [wide, color] of [[4.6, kit.INK], [2.4, "#17706a"]]) {
      brush.beginPath();
      brush.moveTo(x - 7 * size, y - neck * size);
      brush.lineTo(x + side * 1.5 * size, y - (up + 4) * size);
      brush.lineTo(x + 7 * size, y - neck * size);
      brush.lineWidth = wide;
      brush.strokeStyle = color;
      brush.stroke();
    }
    drawWhistle(brush, x + side * 1.5 * size, y - up * size, size * 0.46, WHISTLES[who], flip);
  }

  // A round whistle with a little ball inside.
  function drawWhistle(brush, x, y, size, color, flip) {
    brush.save();
    brush.translate(x, y);
    brush.scale(flip ? -size : size, size);
    inked(brush, () => { roundBox(brush, -17, -8, 20, 10, 2); }, color, 3.4);
    inked(brush, () => circle(brush, 6, 1, 10), color, 3.4);
    box(brush, 0, -8, 7, 4, "#2b1230");
    brush.beginPath();
    circle(brush, 7, 3, 3.4);
    brush.fillStyle = "#fff4e1";
    brush.fill();
    brush.restore();
  }

  const arrived = (room, who) => who === "you" ? room.my.hang !== null && room.time - room.my.hang > HANG.on : room.my.given.includes(who) && !room.my.flights.some(one => one.who === who && room.time - one.since < 0.6);

  function drawFlights(brush, room) {
    const at = corner(room.box);
    for (const one of room.my.flights) {
      const part = (room.time - one.since) / 0.6, to = mouthOf(room, one.who);
      if (part >= 1) continue;
      drawWhistle(brush, between(at.shoebox.x, to.x, part), between(at.shoebox.y - 20, to.y + 20, part) - Math.sin(part * Math.PI) * 70, 0.9, WHISTLES[one.who], false);
    }
  }

  // Nobody took one yet, and it is quiet? Then Don Beto holds a whistle up over the box.
  function holdsOneUp(room, at) {
    const up = room.beatNow === 0 ? soft((room.beatTime - HE_SHOWS) / 0.7) * soft(room.my.open) : 0;
    room.my.shown = up ? { x: at.shoebox.x + 4, y: at.shoebox.y - 24 - up * 46 + (up === 1 ? Math.sin(room.time * 3) * 2 : 0) } : null;
    return room.my.shown ? { x: room.my.shown.x - 6, y: room.my.shown.y } : undefined;
  }

  // The last whistle is yours. He gets up, comes down to you, hangs it around your neck, and sits down again.
  function drawHanging(brush, room, at, t) {
    const now = room.time - room.my.hang, { you, beto, betoHome } = at, seat = { x: beto.x, y: beto.y + 6 }, near = { x: you.x + 44 * you.size, y: you.y - 6 };
    const walked = now < HANG.back ? soft(now / HANG.there) : 1 - soft((now - HANG.back) / (HANG.over - HANG.back)), size = betoHome.size, flip = now < HANG.back;
    const x = between(seat.x, near.x, walked), y = between(seat.y, near.y, walked), reach = soft((now - HANG.there) / (HANG.on - HANG.there));
    const hand = now < HANG.back ? { x: between(x - 26 * size, you.x + 9 * you.size, reach), y: between(y - 40 * size, you.y - 44 * you.size, reach) } : undefined;
    shadow(brush, x, y, 24 * size);
    drawPerson(brush, "beto", walked === 1 ? "hold" : "walk", x, y, t, { size, flip, hand });
    if (now > HANG.on) return;
    for (const [wide, color] of [[4.6, kit.INK], [2.4, "#17706a"]]) {
      brush.beginPath();
      brush.moveTo(hand.x - 5, hand.y);
      brush.lineTo(hand.x, hand.y + 15);
      brush.lineTo(hand.x + 5, hand.y);
      brush.lineWidth = wide;
      brush.strokeStyle = color;
      brush.stroke();
    }
    drawWhistle(brush, hand.x, hand.y + 19, size * 0.46, WHISTLES.you, false);
  }

  // In the first picture you step up from the left.
  function comingFromTheLeft(room, spot) { return { ...spot, x: between(room.box.left - 60, spot.x, Math.min(1, room.time / COMING)) }; }

  // whistle: false, because you may be here for the second time. Then drawPerson would hang the old one on you, too.
  function drawYou(brush, room, spot, t) {
    const my = room.my, blows = Boolean(my.blow) || my.blowing.you > room.time, { x, y, size } = spot;
    shadow(brush, x, y, 26 * size);
    drawPerson(brush, "you", blows ? "hold" : room.time < COMING ? "walk" : room.beatNow === 13 ? "wave" : "stand", x, y, t, { size, whistle: false, hand: blows ? atLips(room, "you", false) : undefined });
    if (arrived(room, "you")) wear(brush, room, "you", spot, false, false, blows);
  }

  // The ring behind you is your breath. Full? Then your whistle carries three blocks.
  function drawBreath(brush, room, { x, y, size }) {
    if (room.beat.hand !== "fallWhistle" || room.together) return;
    const air = room.my.air, full = air > 0.95;
    drawRing(brush, x, y - 48 * size, 66 * size + (full ? Math.sin(room.time * 4) * 2 : 0), air, full ? "#ffd23f" : "rgba(255, 244, 225, 0.75)");
  }

  // He comes home with his groceries, hears it, and waves.
  function drawGrocer(brush, room, at, t) {
    const spot = at.grocer, part = Math.min(1, (room.time - room.my.grocer) / 2), x = between(room.box.right + 70, spot.x, part), { y, size } = spot;
    shadow(brush, x, y, 24 * size);
    drawPerson(brush, PEOPLE.grocer, part < 1 ? "walk" : room.beatNow < 5 || room.beatNow >= 13 ? "wave" : "stand", x, y, t, { size, flip: true });
    inked(brush, () => roundBox(brush, x + 12 * size, y - 42 * size, 24 * size, 30 * size, 3), "#c98a4b", 4);              // the paper bag
    for (const [dx, color] of [[17, "#3f8f5f"], [24, "#f2b134"], [30, "#e4572e"]]) inked(brush, () => circle(brush, x + dx * size, y - 44 * size, 5 * size), color, 3);
    inked(brush, () => roundBox(brush, x + 12 * size, y - 40 * size, 24 * size, 28 * size, 3), "#c98a4b", 4);
  }

  function drawShoebox(brush, room, at) {
    const { x, y } = at.shoebox, open = soft(room.my.open), wiggle = room.time - (room.my.wiggle || -9) < 0.4 ? Math.sin(room.time * 50) * 2 : 0;
    brush.save();                                                                 // the lid leans back behind the box when it is open
    brush.translate(x + wiggle - open * 8, y - 27 - open * 15);
    brush.rotate(-open * 0.24);
    if (open > 0.1) inked(brush, () => roundBox(brush, -33, -8, 66, 13, 3), "#f4e3c4", 4);
    brush.restore();
    if (room.my.shown && !room.my.home) drawWhistle(brush, room.my.shown.x, room.my.shown.y, 0.9, WHISTLES[room.my.first], false);
    if (open > 0.1) ["#ffd23f", "#17b890", "#ff5d8f", "#4c86c6"].forEach((color, i) => drawWhistle(brush, x - 18 + i * 12, y - 24 - open * 6 - (i % 2) * 4, 0.62, color, i % 2));
    inked(brush, () => roundBox(brush, x - 30 + wiggle, y - 24, 60, 24, 3), "#e9d3ae", 4);
    box(brush, x - 9 + wiggle, y - 18, 18, 11, "#c98a4b");
    if (open <= 0.1) inked(brush, () => roundBox(brush, x - 33 + wiggle, y - 33, 66, 11, 3), "#f4e3c4", 4);
  }

  // The cat of the corner. It sleeps through everything, almost.
  function drawCat(brush, room, at, t) {
    const awake = room.my.home, x = at.at(-236, -318), y = at.floor + 40, ear = room.time - (room.my.catEar || -9) < 0.3 ? 5 : 0, fur = "#4a3b57";
    brush.save();
    brush.translate(x, y);
    brush.lineJoin = "round";
    shadow(brush, 0, 0, 30);
    if (awake) {
      inkedLine(brush, -20, -4, -34, -16 + Math.sin(t * 2) * 4, 7, fur);
      inked(brush, () => oval(brush, -4, -18, 19, 20), fur, 4);
    } else inked(brush, () => oval(brush, -4, -12, 27, 14 + Math.sin(t * 1.6) * 0.8), fur, 4);
    const hx = awake ? 6 : 16, hy = awake ? -44 : -14;
    inked(brush, () => polygon(brush, [hx - 13, hy - 6, hx - 11, hy - 20 - ear, hx - 1, hy - 11, hx + 5, hy - 11, hx + 13, hy - 20, hx + 14, hy - 5]), fur, 4);
    inked(brush, () => oval(brush, hx, hy, 15, 12), fur, 4);
    for (const eye of [-5, 6]) {
      if (awake) { brush.beginPath(); circle(brush, hx + eye, hy - 1, 2.6); brush.fillStyle = "#ffd23f"; brush.fill(); }
      else line(brush, hx + eye - 3, hy, hx + eye + 3, hy, 2, "#fff4e1");
    }
    brush.restore();
  }

  // ---------- a tune is beads on a string: a dot is short, a bar is long ----------

  function drawTune(brush, room, t) {
    const { my, beat } = room, { x, y, grow } = stringSpot(room), oops = my.oops ? room.time - my.oops.since : 0;
    let notes = my.string ? my.string.notes : [], filled = notes.length;
    if (my.string && my.string.hear) { const one = my.playing.find(play => play.who === my.string.hear); if (one) filled = one.next; notes = notes.slice(0, Math.max(filled, 0)); }
    if (my.string && my.string.ghost) filled = my.mine.length;
    if (beat.hand === "fallWhistle" && beat.own) { notes = [...my.mine]; filled = notes.length; while (notes.length < LEAST || (my.blow && notes.length <= filled)) notes.push({ long: false, pitch: 2 }); }
    if (!notes.length || beat.notes) return;
    const all = notes.map((note, i) => {
      const played = i < my.mine.length && beat.hand === "fallWhistle", growing = my.blow && i === my.mine.length;
      if (growing) return { ...note, pitch: my.blow.pitch, wide: 30 + 34 * Math.min(1, (room.time - my.blow.since) / HOLD_FOR_LONG), state: "growing" };
      return { ...(played ? my.mine[i] : note), wide: beadWide(played ? my.mine[i] : note), state: i < filled ? "full" : i === filled ? "next" : "ghost" };
    });
    const whole = all.reduce((sum, one) => sum + one.wide + 16, -16), drop = oops > 0.6 ? Math.pow((oops - 0.6) * 1.5, 2) * 260 : 0, shake = oops && oops < 0.6 ? Math.sin(oops * 40) * 5 : 0;
    let left = x - whole / 2 + shake;
    brush.save();
    if (oops > 0.6) brush.globalAlpha *= Math.max(0, 1 - (oops - 0.6) * 2.4);                  // they are gone before they fall on anybody
    brush.translate(x, y);
    brush.scale(grow, grow);
    brush.translate(-x, -y);
    drawThread(brush, x + shake, y + drop, whole / 2 + 28);
    for (const one of all) {
      drawBead(brush, left + one.wide / 2, y + drop + 9 - (one.pitch - 2) * 9, one, room.time);
      left += one.wide + 16;
    }
    if (beat.own && my.mine.length >= LEAST && !my.blow) drawRing(brush, x + whole / 2 + 46, y + 8, 13, (room.time - my.lastNote) / TUNE_OVER, "#fff4e1");      // quiet now? Then it is finished
    brush.restore();
  }

  function drawThread(brush, x, y, half) {
    for (const [wide, color] of [[7, kit.INK], [3.4, "#fff4e1"]]) {
      brush.beginPath();
      brush.moveTo(x - half, y - 6);
      brush.quadraticCurveTo(x, y + 22, x + half, y - 6);
      brush.lineWidth = wide;
      brush.lineCap = "round";
      brush.strokeStyle = color;
      brush.stroke();
    }
  }

  function drawBead(brush, x, y, one, time) {
    const tall = one.state === "next" ? 30 + Math.sin(time * 5) * 3 : 30, wide = one.wide + tall - 30, trace = () => roundBox(brush, x - wide / 2, y - tall / 2, wide, tall, 15);
    if (one.state === "full" || one.state === "growing") {
      inked(brush, trace, NOTE_COLORS[one.pitch], 4.5);
      line(brush, x - wide / 2 + 11, y - 7, x + wide / 2 - 14, y - 7, 4, "rgba(255, 255, 255, 0.6)");
      return;
    }
    brush.beginPath();                                                            // not played yet: you can see through it
    trace();
    brush.fillStyle = one.state === "next" ? "rgba(255, 244, 225, 0.55)" : "rgba(255, 244, 225, 0.25)";
    brush.fill();
    brush.lineWidth = 4;
    brush.strokeStyle = "#fff4e1";
    brush.stroke();
  }

  // Every note is a small ring in its own color, so nobody needs to hear it.
  // They float up and away from the whistle like soap bubbles, so they do not lie on a face.
  function drawRings(brush, room) {
    brush.save();
    const before = brush.globalAlpha;
    for (const ring of room.my.rings) {
      const age = (room.time - ring.at) / 1.2, { x, y } = mouthOf(room, ring.who), side = facesLeft(room, ring.who) ? -1 : 1, beads = ring.who === "tune", away = room.my.home ? 5 : 34;      // at night Don Beto stands close to you
      for (let i = 0; i < (ring.long ? 3 : 1); i++) {
        const part = age * 1.25 - i * 0.12;
        if (part < 0 || part > 1) continue;
        brush.globalAlpha = before * (1 - part * part);
        brush.lineWidth = 7 - part * 3;
        brush.strokeStyle = NOTE_COLORS[ring.pitch];
        brush.beginPath();
        if (beads) circle(brush, x, y, 14 + part * 40); else circle(brush, x + side * (24 + part * away), y - part * 62, 9 + part * 24);
        brush.stroke();
      }
    }
    brush.restore();
  }

  // A big thumb taps, or stays down for a while. On a keyboard it is the Space key.
  function drawBlowingThumb(brush, room, note) {
    const at = corner(room.box), x = at.at(0, 420), y = room.box.bottom - (at.tall ? 96 : 74), round = (room.time % 2) / 2, down = round > 0.2 && round < (note.long ? 0.75 : 0.32);
    brush.save();
    brush.globalAlpha = 0.7;
    if (room.byKeys) drawKeys(brush, ["jump"], down ? ["jump"] : [], x, y);
    else {
      inked(brush, () => roundBox(brush, x - 27, y - (down ? 28 : 46), 54, 96, 27), "#fff4e1", 5);
      inked(brush, () => roundBox(brush, x - 16, y - (down ? 20 : 38), 32, 34, 15), "#ffe0c4", 3);
    }
    if (down) {
      const wide = note.long ? 30 + 60 * Math.min(1, (round - 0.2) / 0.4) : 30;
      inked(brush, () => roundBox(brush, x - wide / 2, y - 76, wide, 28, 14), "#ffd23f", 4.5);
    }
    brush.restore();
  }

  // ---------- the wide avenue ----------

  function drawAvenue(brush, room, t, withPeople) {
    const { my, box: where } = room, at = avenue(where), windows = avenueWindows(at);
    room.painted(brush, "avenue", paintAvenue);
    gray(brush, room);
    for (const one of windows) drawLight(brush, one, my.lights[one.id]);
    if (my.lights.kid) inWindow(brush, windows[0], () => {
      drawPerson(brush, PEOPLE.parent, "stand", windows[0].x - 20, windows[0].y + 42, t, { size: 1.05 });
      drawPerson(brush, PEOPLE.kid, "wave", windows[0].x + 14, windows[0].y + 24, t, { size: 1.05 });
      if (my.blowing.kid > room.time) { const spot = mouthOf(room, "kid"); drawWhistle(brush, spot.x, spot.y, 0.6, WHISTLES.kid, false); }
    });
    drawLampString(brush, at.at(-150, -330), at.lamps, at.at(150, 330), at.lamps, my.across, t);
    if (!withPeople) return;
    drawBreath(brush, room, at.you);
    drawBlower(brush, room, "beto", "stand", at.beto, t);
    drawBlower(brush, room, "teenA", room.beatNow === 7 ? "wave" : "stand", at.teenA, t);
    drawBlower(brush, room, "teenB", room.beatNow === 7 ? "wave" : "stand", at.teenB, t);
    drawYou(brush, room, at.you, t);
    drawFlying(brush, room, at);
    drawRings(brush, room);
  }

  // One note alone sinks down in the middle of the street. Four of them get over.
  function drawFlying(brush, room, at) {
    for (const one of room.my.flying) {
      const part = (room.time - one.since) / one.seconds, order = ["you", "beto", "kid", "unseen"].indexOf(one.who);
      if (part < 0 || part > 1) continue;
      const from = mouthOf(room, one.who), tired = one.to === "middle", far = tired ? 1 - Math.pow(1 - part, 2) : part, to = tired ? room.box.middle - 10 : at.teenA.x + order * 16;
      const y = between(from.y, at.floor - (tired ? 40 : 74 + order * 24), far) - Math.sin(far * Math.PI) * (tired ? 60 : 90);
      brush.save();
      brush.globalAlpha *= tired ? Math.min(1, (1 - part) * 2.4) : Math.min(1, (1 - part) * 5);
      if (!tired) for (let i = 1; i < 4; i++) { brush.beginPath(); circle(brush, between(from.x, to, Math.max(0, far - i * 0.035)), y + i, 8 - i * 1.6); brush.fillStyle = NOTE_COLORS[one.pitch]; brush.fill(); }
      drawBead(brush, between(from.x, to, far), y, { wide: 30, pitch: one.pitch, state: "full" }, room.time);
      brush.restore();
    }
  }

  // ==========================================================
  //  THE PAINTED WALLS. Each one is painted once
  // ==========================================================

  const EVENING = { sky: ["#4a3a78", "#b8607c", "#f29a6b"], air: "#5a3566", much: 0.24, glass: "#5b4a7e", walk: "#a18bab", street: "#4b3d66" };
  const NIGHT = { sky: ["#1d1a44", "#2b2554", "#3b2f63"], air: "#1d1a44", much: 0.5, glass: "#2b2a55", walk: "#6f6592", street: "#2e2750" };
  const DUSK = { sky: ["#2e2860", "#7a4a7a", "#e0805f"], air: "#33285c", much: 0.38, glass: "#453a70", walk: "#85779f", street: "#3f3560" };

  let mood = EVENING;                                                              // the light of the picture that is being painted
  const lit = (color, more = 0) => mix(color, mood.air, Math.max(0, Math.min(0.9, mood.much + more)));

  function paintSky(pen, where, low) {
    const light = pen.createLinearGradient(0, where.top, 0, low);
    mood.sky.forEach((color, i) => light.addColorStop(i / 2, color));
    pen.fillStyle = light;
    pen.fillRect(where.left, where.top, where.wide, where.tall);
    if (mood === EVENING) {
      for (let i = 0; i < 5; i++) {                                                // long thin clouds
        const x = where.left + hash(i, 61) * where.wide, y = where.top + 60 + hash(i, 62) * (low - where.top) * 0.55;
        pen.beginPath();
        oval(pen, x, y, 90 + hash(i, 63) * 70, 7);
        oval(pen, x + 30, y - 7, 50, 8);
        pen.fillStyle = "rgba(255, 190, 150, 0.35)";
        pen.fill();
      }
      return;
    }
    if (mood === NIGHT && (where.upright || where.wide > 1100)) {                    // a thin moon next to the pointed roof. On a tablet there is no sky left for it
      const x = where.left + (where.upright ? where.wide * 0.13 : 50), y = where.upright ? low - 330 : where.top + 44;
      kit.glow(pen, x, y, 90, "255, 244, 225", 0.35);
      pen.save();
      pen.beginPath();
      pen.rect(x - 40, y - 40, 80, 80);
      circle(pen, x + 12, y - 7, 21);
      pen.clip("evenodd");                                                        // everything but a bite out of the moon
      pen.beginPath();
      circle(pen, x, y, 24);
      pen.fillStyle = "#fff4e1";
      pen.fill();
      pen.restore();
    }
    for (let i = 0; i < 46; i++) {
      pen.beginPath();
      circle(pen, where.left + hash(i, 64) * where.wide, where.top + hash(i, 65) * (low - where.top) * 0.7, 1 + hash(i, 66) * 1.6);
      pen.fillStyle = "rgba(255, 244, 225, " + (0.35 + hash(i, 67) * 0.5) + ")";
      pen.fill();
    }
  }

  function paintBricks(pen, left, top, wide, tall, color, seed) {
    box(pen, left, top, wide, tall, color);
    for (let y = top; y < top + tall; y += 13) box(pen, left, y, wide, 1.4, mix(color, "#fff4e1", 0.1));
    for (let i = 0; i < wide * tall / 1500; i++) {
      const x = left + hash(i, seed) * (wide - 26), y = top + Math.floor(hash(i, seed + 1) * (tall / 13 - 1)) * 13 + 1.4;
      box(pen, x, y, 26, 11.6, hash(i, seed + 2) < 0.5 ? mix(color, kit.INK, 0.12) : mix(color, "#fff4e1", 0.09));
    }
  }

  // A dark window, with stone above and below.
  function paintWindow(pen, { x, y, w, h }) {
    const stone = lit("#e6d6bd");
    inked(pen, () => { pen.moveTo(x - w / 2 - 9, y - h); pen.quadraticCurveTo(x, y - h - 34, x + w / 2 + 9, y - h); pen.closePath(); }, stone, 4);
    inked(pen, () => roundBox(pen, x - w / 2, y - h, w, h, 4), lit(mood.glass, -0.2), 4);
    pen.beginPath();
    polygon(pen, [x - w / 2 + 6, y - h * 0.35, x + w * 0.2, y - h + 6, x + w * 0.4, y - h + 6, x - w / 2 + 6, y - h * 0.1]);
    pen.fillStyle = "rgba(255, 200, 170, 0.16)";
    pen.fill();
    line(pen, x - w / 2 + 3, y - h * 0.48, x + w / 2 - 3, y - h * 0.48, 5, stone);
    inked(pen, () => roundBox(pen, x - w / 2 - 9, y, w + 18, 11, 3), stone, 4);
  }

  function paintCornice(pen, left, top, wide, color) {
    inked(pen, () => roundBox(pen, left - 8, top, wide + 16, 14, 3), mix(color, "#fff4e1", 0.18), 4.5);
    box(pen, left, top + 16, wide, 14, color);
    for (let x = left + 6; x < left + wide - 8; x += 22) inked(pen, () => roundBox(pen, x, top + 16, 10, 16, 3), mix(color, "#fff4e1", 0.1), 2.5);
  }

  function paintDoor(pen, x, y, wide, tall, color) {
    inked(pen, () => roundBox(pen, x - wide / 2 - 11, y - tall - 12, wide + 22, tall + 12, 5), lit("#e6d6bd"), 4.5);
    inked(pen, () => roundBox(pen, x - wide / 2, y - tall, wide, tall, 3), lit(color), 4.5);
    inked(pen, () => roundBox(pen, x - wide / 2 + 13, y - tall + 14, wide - 26, tall * 0.42, 5), mood === NIGHT ? "#ffd98a" : "#e9a86a", 3.5);
    line(pen, x, y - tall + 16, x, y - tall * 0.56, 3.5, lit(color));
    inked(pen, () => roundBox(pen, x - wide / 2 + 13, y - tall * 0.44, wide - 26, tall * 0.32, 4), lit(color, 0.14), 3);
    inked(pen, () => circle(pen, x + wide / 2 - 9, y - tall * 0.46, 4.5), "#ffd23f", 2.5);
  }

  function paintCorner(pen, where, night) {
    mood = night ? NIGHT : EVENING;
    const at = corner(where), floor = at.floor;
    pen.lineJoin = pen.lineCap = "round";
    paintSky(pen, where, floor - 220);
    paintTreesBehind(pen, where, floor);
    paintCottage(pen, at);
    paintHoney(pen, at);
    paintBetosHouse(pen, at);
    for (const one of cornerWindows(at)) paintWindow(pen, one);
    paintSidewalk(pen, where, at);
    paintStoop(pen, at);
    paintBike(pen, at.at(136, 158), floor - 4);
    paintStreetLamp(pen, at.post, floor + 8);
  }

  // Round trees behind the roofs: green, and a few gold ones already.
  function paintTreesBehind(pen, where, floor) {
    for (let i = 0; i * 74 < where.wide + 80; i++) {
      const x = where.left + i * 74 + hash(i, 71) * 30, y = floor - 330 - hash(i, 72) * 60, color = i % 5 === 2 ? "#d99a3c" : i % 2 ? "#3f6f55" : "#4d7f58";
      pen.beginPath();
      for (const [dx, dy, r] of [[0, 0, 52], [-34, 24, 40], [34, 22, 42], [0, 60, 60]]) circle(pen, x + dx, y + dy, r);
      pen.fillStyle = lit(color, 0.24);
      pen.fill();
    }
  }

  // The house on the left: gray stone and a pointed roof.
  function paintCottage(pen, at) {
    const left = at.at(-470, -660), right = at.at(-180, -262), top = at.floor - 322, middle = (left + right) / 2, wall = lit("#b9a89a");
    inked(pen, () => polygon(pen, [left, at.floor, left, top, middle, top - 112, right, top, right, at.floor]), wall, 5);
    for (let y = top + 6; y < at.floor; y += 26) for (let x = left + (Math.round(y / 26) % 2) * 24; x < right - 20; x += 48) box(pen, Math.max(left + 3, x), y, Math.min(44, right - x - 4), 22, lit(hash(x, y) < 0.5 ? "#c4b4a5" : "#ad9b8e"));
    for (const [a, b] of [[left - 16, middle], [right + 16, middle]]) inkedLine(pen, a, top + 10, b, top - 118, 14, lit("#6b4a6e"));
    paintDoor(pen, at.at(-400, -478), at.floor - 34, 62, 150, "#6f6ab0");
    for (let i = 0; i < 2; i++) inked(pen, () => roundBox(pen, at.at(-400, -478) - 44 - i * 10, at.floor - 34 + i * 17, 88 + i * 20, 17, 3), lit(i ? "#cdbda6" : "#ddcdb4"), 4);
  }

  // The second stoop of the street: honey brick and a coral door.
  function paintHoney(pen, at) {
    const left = at.at(180, 262), right = at.at(470, 660), top = at.floor - 356;
    paintBricks(pen, left, top, right - left, at.floor - top, lit("#d3a15f"), 81);
    inked(pen, () => roundBox(pen, left, top, right - left, at.floor - top, 2), "rgba(0, 0, 0, 0)", 5);
    paintCornice(pen, left, top - 8, right - left, lit("#7a4c3c"));
    paintDoor(pen, at.at(400, 478), at.floor - 34, 62, 150, "#e8705a");
    for (let i = 0; i < 2; i++) inked(pen, () => roundBox(pen, at.at(400, 478) - 44 - i * 10, at.floor - 34 + i * 17, 88 + i * 20, 17, 3), lit(i ? "#cdbda6" : "#ddcdb4"), 4);
  }

  function paintBetosHouse(pen, at) {
    const left = at.at(-172, -250), wide = at.at(172, 250) - left, top = at.floor - 640;
    paintBricks(pen, left, top, wide, 640, lit("#b4513c"), 91);
    inked(pen, () => roundBox(pen, left, top, wide, 640, 2), "rgba(0, 0, 0, 0)", 5);
    paintCornice(pen, left, top - 10, wide, lit("#4f6d5e"));
    inked(pen, () => roundBox(pen, left - 3, at.floor - 366, wide + 6, 13, 2), lit("#e6d6bd"), 4);                  // stone belts
    inked(pen, () => roundBox(pen, left - 3, at.floor - 92, wide + 6, 12, 2), lit("#e6d6bd"), 4);
    for (const x of [at.at(-134, -190), at.at(134, 190)]) inked(pen, () => roundBox(pen, x - 24, at.floor - 60, 48, 30, 4), lit("#3f3560"), 4);
    paintDoor(pen, at.at(0, 0), at.floor - 78, 88, 172, "#2f8f83");
    kit.glow(pen, at.at(0, 0), at.floor - 280, 90, "255, 217, 138", 0.6);
    inked(pen, () => roundBox(pen, at.at(0, 0) - 10, at.floor - 292, 20, 24, 6), "#ffd98a", 4);                      // the lamp over the door
  }

  function paintStoop(pen, at) {
    const x = at.at(0, 0), floor = at.floor;
    pen.fillStyle = "rgba(43, 27, 51, 0.3)";
    pen.fillRect(x - 128, floor - 4, 262, 12);
    for (let i = 0; i < 4; i++) {                                                 // four steps to sit on
      const half = 74 + i * 15, y = floor - 78 + i * 20;
      inked(pen, () => roundBox(pen, x - half, y, half * 2, 21, 3), lit("#b9a48f", 0.06), 4.5);
      box(pen, x - half + 3, y + 2, half * 2 - 6, 8, lit("#e8d8bf", -0.06));
    }
    for (const side of [-1, 1]) {                                                 // the iron railing
      const top = [x + side * 82, floor - 150], low = [x + side * 134, floor - 74];
      inkedLine(pen, top[0], floor - 78, top[0], top[1], 5, "#4d3f63");
      inkedLine(pen, low[0], floor, low[0], low[1], 5, "#4d3f63");
      for (let i = 1; i < 4; i++) line(pen, between(top[0], low[0], i / 4), between(floor - 74, floor - 2, i / 4), between(top[0], low[0], i / 4), between(top[1], low[1], i / 4), 3.5, "#3a2d4e");
      inkedLine(pen, top[0], top[1], low[0], low[1], 6, "#5d4d75");
      inked(pen, () => circle(pen, low[0], low[1] - 4, 7), "#5d4d75", 3.5);
    }
  }

  // Don Beto's own bike. It leans on the railing.
  function paintBike(pen, x, y) {
    const back = [x - 34, y - 30], front = [x + 42, y - 30], seat = [x - 14, y - 70], bars = [x + 30, y - 78], low = [x + 2, y - 30];
    for (const [wx, wy] of [back, front]) {
      pen.beginPath();
      circle(pen, wx, wy, 27);
      pen.lineWidth = 9;
      pen.strokeStyle = kit.INK;
      pen.stroke();
      pen.lineWidth = 3;
      pen.strokeStyle = "#cdbfd6";
      pen.stroke();
      for (let i = 0; i < 4; i++) line(pen, wx + Math.cos(i * 0.785) * 23, wy + Math.sin(i * 0.785) * 23, wx - Math.cos(i * 0.785) * 23, wy - Math.sin(i * 0.785) * 23, 1.4, "rgba(255, 244, 225, 0.5)");
    }
    const frame = lit("#ffb02e", -0.12);
    for (const [a, b] of [[back, seat], [back, low], [seat, low], [low, bars], [[seat[0] + 4, seat[1] + 10], [bars[0] - 2, bars[1] + 10]], [front, bars]]) inkedLine(pen, a[0], a[1], b[0], b[1], 5, frame);
    inkedLine(pen, bars[0], bars[1], bars[0] + 12, bars[1] - 8, 5, "#5d4d75");
    inked(pen, () => roundBox(pen, seat[0] - 14, seat[1] - 8, 28, 9, 4), "#5a3b4e", 3.5);
    inked(pen, () => roundBox(pen, bars[0] + 4, bars[1] + 2, 26, 20, 4), lit("#c98a4b", -0.1), 3.5);
  }

  function paintStreetLamp(pen, x, y) {
    const top = y - 296;
    const pool = pen.createRadialGradient(x, y, 4, x, y, 150);
    pool.addColorStop(0, "rgba(255, 217, 138, 0.5)");
    pool.addColorStop(1, "rgba(255, 217, 138, 0)");
    pen.save();
    pen.translate(0, y * 0.72);
    pen.scale(1, 0.28);
    pen.fillStyle = pool;
    pen.fillRect(x - 160, y - 160, 320, 320);
    pen.restore();
    inkedLine(pen, x, y, x, top + 20, 8, "#4d3f63");
    inked(pen, () => roundBox(pen, x - 13, y - 26, 26, 28, 5), "#4d3f63", 4);
    kit.glow(pen, x, top, 130, "255, 217, 138", 0.8);
    inked(pen, () => circle(pen, x, top, 21), "#ffeebb", 4.5);
    inked(pen, () => roundBox(pen, x - 16, top + 18, 32, 9, 4), "#4d3f63", 4);
    inked(pen, () => polygon(pen, [x - 15, top - 16, x, top - 34, x + 15, top - 16]), "#4d3f63", 4);
  }

  function paintSidewalk(pen, where, at) {
    const { left, right, wide, bottom } = where, floor = at.floor - 6, edge = floor + (at.tall ? 108 : 48), walk = lit(mood.walk, -0.22);
    box(pen, left, floor, wide, edge - floor, walk);
    box(pen, left, floor, wide, 5, mix(walk, kit.INK, 0.4));
    for (let i = -9; i < 10; i++) line(pen, where.middle + i * 96, floor + 5, where.middle + i * 128, edge, 2.5, mix(walk, kit.INK, 0.2));
    line(pen, left, floor + (edge - floor) * 0.42, right, floor + (edge - floor) * 0.42, 2.5, mix(walk, kit.INK, 0.2));
    for (let i = 0; i < 14; i++) {                                                // a few leaves came down already
      pen.save();
      pen.translate(left + hash(i, 101) * wide, floor + 14 + hash(i, 102) * (edge - floor - 20));
      pen.rotate(hash(i, 103) * 6);
      pen.beginPath();
      oval(pen, 0, 0, 7, 3.4);
      pen.fillStyle = lit(i % 3 ? "#d99a3c" : "#5f8f55", -0.1);
      pen.fill();
      pen.restore();
    }
    inked(pen, () => pen.rect(left - 10, edge, wide + 20, 15), mix(walk, "#fff4e1", 0.22), 4.5);                       // the curb
    box(pen, left, edge + 17, wide, bottom - edge, lit(mood.street, -0.3));
    if (!at.tall) return;
    for (let i = 0; i < 9; i++) {                                                 // stripes where you can cross
      const x = where.middle - 250 + i * 62;
      pen.beginPath();
      polygon(pen, [x, edge + 34, x + 34, edge + 34, x + 38, bottom + 4, x - 4, bottom + 4]);
      pen.fillStyle = "rgba(255, 244, 225, 0.17)";
      pen.fill();
    }
  }

  // ---------- the avenue, all the way to downtown ----------

  function paintAvenue(pen, where) {
    mood = DUSK;
    const at = avenue(where), end = [where.middle, at.sky];
    pen.lineJoin = pen.lineCap = "round";
    paintSky(pen, where, at.sky);
    kit.glow(pen, end[0], end[1], at.tall ? 230 : 300, "255, 180, 120", 0.6);
    for (let i = 0; i < 15; i++) {                                                // the towers of downtown, far away
      const x = where.middle - 105 + i * 15, tall = 22 + hash(i, 111) * 62 * (1 - Math.abs(i - 7) / 11);
      box(pen, x, at.sky - tall, 13, tall + 4, "#5a3f73");
      for (let k = 0; k < 3; k++) if (hash(i, 112 + k) < 0.5) box(pen, x + 4, at.sky - tall + 7 + k * 11, 4, 4, "#ffd98a");
    }
    paintRoad(pen, where, at, end);
    for (const side of [-1, 1]) paintRowOfHouses(pen, where, at, end, side);
    paintAvenueCorner(pen, where, at, -1, "#b4513c", "#4f6d5e", 121);
    paintAvenueCorner(pen, where, at, 1, "#c98d5c", "#7a4c3c", 131);
    for (const one of avenueWindows(at)) paintWindow(pen, one);
    paintAwning(pen, where, at);
    paintDoor(pen, at.at(-226, -560), at.floor, 60, 142, "#2f8f83");
    paintStreetLamp(pen, at.at(-126, -300), at.floor + 14);
    paintStreetLamp(pen, at.at(126, 300), at.floor + 14);
  }

  function paintRoad(pen, where, at, end) {
    const { left, right, bottom, middle } = where, floor = at.floor, wide = at.road, walk = lit(mood.walk, -0.3);
    box(pen, left, at.sky, where.wide, bottom - at.sky, walk);
    pen.beginPath();
    polygon(pen, [end[0] - 6, end[1], end[0] + 6, end[1], middle + wide, floor, middle + wide * 1.5, bottom, middle - wide * 1.5, bottom, middle - wide, floor]);
    pen.fillStyle = lit(mood.street, -0.3);
    pen.fill();
    for (const side of [-1, 1]) {
      inkedLine(pen, end[0] + side * 6, end[1], middle + side * wide, floor, 5, mix(walk, "#fff4e1", 0.25));
      inkedLine(pen, middle + side * wide, floor, middle + side * wide * 1.5, bottom + 6, 8, mix(walk, "#fff4e1", 0.25));
    }
    for (let i = 0; i < 9; i++) {                                                 // the yellow line, smaller and smaller
      const near = Math.pow(0.72, i), next = near * 0.86, y = part => between(end[1], floor - 8, part);
      pen.beginPath();
      polygon(pen, [middle - 6 * near, y(near), middle + 6 * near, y(near), middle + 6 * next, y(next), middle - 6 * next, y(next)]);
      pen.fillStyle = "#f2b84b";
      pen.fill();
    }
    const deep = at.tall ? 78 : 44;                                               // the white stripes for people
    for (let i = 0; i < 9; i++) {
      const a = middle - wide * 0.94 + i * wide * 0.215, lean = (a - middle) * 0.16;
      pen.beginPath();
      polygon(pen, [a, floor + 10, a + wide * 0.115, floor + 10, a + wide * 0.13 + lean, floor + 10 + deep, a + lean, floor + 10 + deep]);
      pen.fillStyle = "rgba(255, 244, 225, 0.72)";
      pen.fill();
    }
    line(pen, left, floor + 2, middle - wide, floor + 2, 2.5, mix(walk, kit.INK, 0.25));
    line(pen, right, floor + 2, middle + wide, floor + 2, 2.5, mix(walk, kit.INK, 0.25));
  }

  // The houses get smaller and smaller down the street. That is how a flat picture looks deep.
  function paintRowOfHouses(pen, where, at, end, side) {
    const colors = ["#96463f", "#d3a15f", "#9a7f8f", "#b4684f", "#8f5a6a"], edge = where.middle + side * (at.road + 26) - end[0];
    for (let i = 4; i >= 0; i--) {
      const near = Math.pow(0.6, i), next = near * 0.6, tall = (at.floor - at.roof) * (0.62 + hash(i, side + 141) * 0.24);
      const x = part => end[0] + edge * part, low = part => between(end[1], at.floor, part), high = part => low(part) - tall * part;
      inked(pen, () => polygon(pen, [x(near), low(near), x(near), high(near), x(next), high(next), x(next), low(next)]), lit(colors[i], 0.1 + i * 0.07), 3.5);
      for (let k = 0; k < 6; k++) {                                               // some people are home already
        const part = between(next, near, 0.2 + (k % 3) * 0.3), up = 0.35 + Math.floor(k / 3) * 0.32, w = side * edge * 0.055 * near * side;
        pen.beginPath();
        polygon(pen, [x(part), low(part) - tall * part * up, x(part) + w, low(part) - tall * part * up, x(part) + w, low(part) - tall * part * (up + 0.17), x(part), low(part) - tall * part * (up + 0.17)]);
        pen.fillStyle = hash(i * 7 + k, side + 151) < 0.34 ? "#f0bd74" : lit("#3f3560", 0.1);
        pen.fill();
      }
    }
  }

  function paintAvenueCorner(pen, where, at, side, brick, metal, seed) {
    const inner = where.middle + side * (at.road + 6), outer = side < 0 ? where.left - 12 : where.right + 12, left = Math.min(inner, outer), wide = Math.abs(outer - inner);
    paintBricks(pen, left, at.roof, wide, at.floor - at.roof, lit(brick), seed);
    inked(pen, () => roundBox(pen, left, at.roof, wide, at.floor - at.roof, 2), "rgba(0, 0, 0, 0)", 5);
    paintCornice(pen, left, at.roof - 8, wide, lit(metal));
    inked(pen, () => roundBox(pen, left - 3, at.floor - (at.tall ? 176 : 150), wide + 6, 10, 2), lit("#e6d6bd"), 3.5);
  }

  // The store across the street. It is closed, but somebody lives upstairs.
  function paintAwning(pen, where, at) {
    const left = where.middle + at.road + 14, right = where.right + 10, top = at.floor - (at.tall ? 160 : 142), each = 26;
    inked(pen, () => roundBox(pen, left + 8, top + 20, right - left - 8, at.floor - top - 20, 3), lit("#5a4038"), 4.5);
    inked(pen, () => roundBox(pen, left + 20, top + 34, right - left - 20, 62, 4), lit("#6a5a8a", -0.1), 4);
    for (let i = 0; left + i * each < right; i++) {
      inked(pen, () => { const x = left + i * each; pen.moveTo(x, top); pen.lineTo(x + each, top); pen.lineTo(x + each, top + 26); pen.arc(x + each / 2, top + 26, each / 2, 0, Math.PI); pen.closePath(); }, lit(i % 2 ? "#fff4e1" : "#e8705a", -0.12), 3.5);
    }
  }

  // ==========================================================
  //  THE ROOM
  // ==========================================================

  addRoom("fallWhistle", {
    chapter: "fall", name: "Pásalo", music: null, place: null, calm: true,
    start: () => ({
      given: [], first: "one", handedAt: 0, flights: [], nextTry: 0, hang: null, shown: null,       // who has a whistle, the ones in the air, and yours
      playing: [], blowing: {}, rings: [], flying: [], string: null, tune: READY,    // everything that makes a note
      mine: [], asked: -1, blow: null, air: 0, breathFrom: 0, full: false, lastNote: -9, heardAt: -9, higher: 0, wait: 0, oops: null, help: false, cut: null,
      lights: {}, gray: 0.35, lamps: 0, across: 0, open: 0, far: 0, home: false, lampSpeed: 0.5,
      goals: { gray: 0.35, lamps: 0, across: 0, open: 0, far: 0 }
    }),
    beats, step, draw
  });
})();
