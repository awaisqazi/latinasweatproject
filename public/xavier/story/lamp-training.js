// ============================================================
//  TWO HUNDRED HOURS: COPY, THEN LEAD.
//  You learn to teach. First Margarita shows a move and you copy it.
//  Then YOU add a move, and the whole room copies you.
//  After that you lead one friend: do a move, then wait for them.
//
//  Nobody can do it wrong in here. Wobbly counts.
//
//  Try this: change SHOW and she goes faster. Change RINGS and your
//  friend needs more time. Change WAVE and see your move travel.
// ============================================================

(function () {
  const kit = Art.kit;

  // ---------- numbers that are fun to change ----------

  const FIRST_MOVES = ["reachUp", "foldDown"];       // the two moves she begins with. All the others are yours
  const ROUNDS = 3;                                  // in each round the flow gets one move longer
  const SHOW = [1.35, 1.15, 1.05];                   // seconds for each move she shows: round 1, 2 and 3
  const WAVE = 0.32;                                 // so long your move needs to get to the next row
  const RINGS = [2.4, 2.8, 2.2];                     // seconds your friend needs for each move. On the last one they get stuck
  const LAST_RINGS = [3, 4];                         // after the breath they can do longer ones, too
  const LATE = 0.5;                                  // half a beat: then your friend begins
  const CANDLES = 20, CANDLES_EACH = 6;              // 200 hours: each candle is ten of them
  const FRIEND = "mate2";                            // the one with the orange mat
  const HURRY = 6;                                   // nobody touched for a whole round? Then the next ones wait only this long
  const XOCHI = 0.7;                                 // are you Xochi? She is as wide as three people. So big she is on a mat, and nobody behind her is hidden

  // Who is in the room. at is how far to the right, for a tall window and for a wide one.
  // Everybody does the move a little bit differently, on purpose: lean is how crooked.
  const CLASS = [
    { who: "mate5", at: [0.1, 0.075], row: "back", lean: 0.05, mat: "#4c86c6" },
    { who: "mate1", at: [0.28, 0.2], row: "back", lean: -0.07, mat: "#e07b5a" },
    { who: "mate2", at: [0.93, 0.655], row: "back", lean: 0.06 },
    { who: "mate4", at: [0.14, 0.13], row: "middle", lean: -0.03, mat: "#3fb6ae" },
    { who: "mate3", at: [0.89, 0.745], row: "front", lean: 0.08, mat: "#d9567a", dog: true },
    { who: "meche", row: "sun", lean: -0.05 }                          // her green mat is the one in the sun by the window
  ];
  const NEW_FACES = [[0.7, 0.94], [0.19, 0.46], [0.37, 0.58]];        // people who heard about us and came today

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", WOOD = "#d9995a";


  // ==========================================================
  //  WHERE THINGS ARE. We ask every time, because a phone can turn.
  // ==========================================================

  const wallEnd = box => studioPlaces(box).floor;

  function copyPlaces(box) {
    const { upright, wide, left, bottom } = box, wall = wallEnd(box), way = upright ? 0 : 1, { hers } = studioPlaces(box);
    return {
      wall, way, x: at => at ? left + wide * at[way] : hers.x,
      sun: { y: hers.y, size: 1.15, away: 0.4 },                        // Doña Meche thinks every song is too slow. So she is always the first

      back: { y: wall + (upright ? 44 : 46), size: upright ? 0.95 : 0.9, away: 2 },
      middle: { y: wall + (upright ? 158 : 134), size: upright ? 1.3 : 1.25, away: 1 },
      front: { y: wall + (upright ? 285 : 134), size: upright ? 1.3 : 1.25, away: 1 },
      far: { y: wall + 24, size: 0.78, away: 3 },
      teacher: { x: left + wide * [0.56, 0.355][way], y: wall + (upright ? 78 : 74), size: upright ? 1.5 : 1.35 },
      you: { x: left + wide * (upright ? 0.4 : wide < 1000 ? 0.5 : 0.56), y: bottom - (upright ? 146 : 34), size: upright ? 2.1 : 1.75 },
      page: pagePlace(box)
    };
  }

  // The notebook hangs in front of the mirror, under the candles.
  function pagePlace(box) {
    const { upright, wide, left } = box, wall = wallEnd(box);
    return upright ? { x: left + wide * 0.335, y: wall - 186, size: 1.08 } : { x: left + 180, y: wall - 142, size: 0.88 };
  }

  // You and your friend stand a bit to the left, so the sun by the window stays free for Doña Meche.
  function leadPlaces(box) {
    const { upright, wide, left, right, bottom, middle } = box, wall = wallEnd(box), { hers } = studioPlaces(box), narrow = !upright && wide < 1000;
    const apart = upright ? 122 : 160, center = middle - (upright ? 34 : 0), pairY = wall + 52, x = at => left + wide * at;
    const pairs = (upright ? [0.07, 0.2, 0.34, 0.945] : narrow ? [0.06, 0.17, 0.4, 0.945] : [0.09, 0.19, 0.7, 0.785]).map(x);
    return {
      wall, hers, pairs, pairY, floor: bottom - (upright ? 125 : 40), size: upright ? 1.9 : 1.7, you: center - apart, friend: center + apart,
      teacher: { x: middle, y: wall + (upright ? 84 : 66), size: 1.15 },
      dog: upright || narrow ? { x: right - 38, y: wall + (upright ? 150 : 112) } : { x: pairs[3] - 48, y: pairY + 34 },
      page: pagePlace(box),
      bag: { x: upright ? left + 62 : Math.max(left + 50, middle - apart - 210), y: bottom - (upright ? 34 : 46) }
    };
  }


  // ==========================================================
  //  LESSON 1: COPY
  // ==========================================================

  // Three moves you can choose from. They are pictures to touch, or you just do the move.
  const ALL_MOVES = ["reachUp", "turnOut", "foldDown"];
  function moveSpots(room) {
    const { box } = room, at = copyPlaces(box), size = Math.max(38, 24 / view.scale), gap = size * 2 + 22;
    return ALL_MOVES.map((id, i) => box.upright
      ? { id, size, x: box.middle + (i - 1) * (gap + 12), y: box.bottom - size - 16 }
      : { id, size, x: at.x([0, 0.76]) + (i - 1) * gap, y: at.wall - 112 });
  }

  // She shows, and you watch. Want to try it at the same time? Go on! It just does not count yet.
  addHand("trainingWatch", {
    quietIsRight: true,
    move(room, beat, move) { room.moved(move); },
    step(room, beat) {
      const now = Math.floor(room.beatTime / SHOW[beat.round]);
      if (now !== room.count && now < beat.many) room.count = now;      // no bell here. The bells are for YOUR moves
      if (room.beatTime > beat.many * SHOW[beat.round] + 0.2) room.done();
    },
    play: () => [["wait", 0.5]]
  });

  // Now you. A wrong move is not wrong: it wobbles, everybody smiles, and it counts.
  addHand("trainingFollow", {
    move(room, beat, move) {
      const my = room.my, right = move === my.flow[room.count];
      my.quietBeats = 0;
      room.moved(move);
      if (room.count >= beat.many) return;
      bell(room.count);
      if (!right) { my.wobbleAt = room.time; room.say("Wobbly counts."); }
      room.count++;
      beat.move = my.flow[room.count];
      my.nextAt = room.time + (right ? 0.7 : 1.6);
    },
    step(room, beat) { if (room.count >= beat.many && room.time > room.my.nextAt) room.done(); },
    play: (room, beat) => [room.count < beat.many ? fingerFor(beat.move) : ["wait", 0.3], ["wait", 0.25]]
  });

  // Your own move. Whatever you pick is right.
  addHand("trainingYours", {
    down(room, beat, x, y) { const spot = room.spotAt(x, y); room.my.picked = spot ? spot.id : ""; },
    move(room, beat, move) {
      const my = room.my, { picked } = my;
      my.picked = "";                                                   // a picture counts for one touch only
      if (my.mine || room.beatTime < 0.4) return;                       // so a fast finger does not choose by accident
      my.quietBeats = 0;
      my.mine = (move === "reachUp" && picked) || move;
      my.nextAt = room.time + 0.3;
      room.moved(my.mine);
    },
    step(room) {
      if (room.my.mine) { if (room.time > room.my.nextAt) room.done(); return; }
      room.glow = Math.floor(room.beatTime / 0.9) % 3;                  // the light goes round: this one? Or this one?
    },
    play: () => [["wait", 0.5], ["flick", "right"], ["wait", 0.4]]
  });

  function fingerFor(move) { return { reachUp: ["tap"], turnOut: ["flick", "right"], foldDown: ["pull"] }[move]; }

  function copyBeats() {
    const beats = [];
    for (let round = 0; round < ROUNDS; round++) {
      const many = FIRST_MOVES.length + round;                          // 2 and yours, 3 and yours, 4 and yours
      const show = { hand: "trainingWatch", part: "show", round, many, say: "Watch. Then you.",
        start: room => { room.my.mine = ""; room.count = -1; room.moved("stand"); } };
      const follow = { hand: "trainingFollow", part: "follow", round, many, say: "Watch. Then you.",
        start: room => { follow.move = room.my.flow[0]; follow.patience = patienceFor(room); },
        done: room => { if (room.count < many) { room.my.quietBeats++; room.moved(room.my.flow[many - 1]); } } };
      const yours = { hand: "trainingYours", part: "yours", round, spots: moveSpots, say: "Your turn. Add a move of your own!",
        start(room) { room.my.picked = ""; yours.patience = patienceFor(room); Sound.play("select"); },
        done(room) {
          const my = room.my;
          if (!my.mine) { my.quietBeats++; room.moved(my.mine = ["turnOut", "reachUp", "foldDown"][round]); }
          my.flow.push(my.mine);
        } };
      const copied = { part: "copied", round, slow: true, seconds: 2.6, say: "They copied YOUR move!",
        start: room => { Sound.play("join"); room.later(WAVE * 3, () => Sound.play("cheer")); } };
      beats.push(show, follow, yours, copied);
    }
    beats.push({ part: "candles", slow: true, seconds: 3, start: room => { room.moved("cheer"); lightCandles(room, 0); }, done: room => { room.my.lit = CANDLES_EACH; } });
    return beats;
  }

  // Somebody only wants to watch? Then we do not make them wait so long every time. One touch, and there is time again.
  function patienceFor(room) { return room.my.quietBeats >= 2 ? HURRY : 0; }

  // What Margarita does. She waits for you. She never has a chime.
  function teacherNow(room) {
    const { my, beat, time } = room, since = time - room.you.since, copy = late => glide(room.you.pose, since - late);
    if (beat.part === "show") {
      const n = Math.floor(room.beatTime / SHOW[beat.round]), inside = room.beatTime - n * SHOW[beat.round];
      return n < beat.many && inside < SHOW[beat.round] - 0.2 ? glide(my.flow[n], inside) : glide("stand", 1);
    }
    if (beat.part === "follow") {
      if (room.count >= beat.many || (room.count > 0 && since < 0.7)) return copy(0.06);
      const helps = beat.round === 0 || Math.min(since, room.beatTime) > 2.5;     // you forgot? She shows it again
      return helps ? glide(my.flow[room.count], room.beatTime < since ? room.beatTime : since - 0.7) : glide("stand", 1);
    }
    if (beat.part === "yours") return { pose: "handOut", face: "you", reach: 1 };                                      // her finger points at you
    if (beat.part === "copied" && since > 2) return { pose: "clap", face: "you" };
    if (beat.part === "candles") return { pose: "clap", face: "you" };
    return copy(WAVE);
  }

  // From standing into a move, softly.
  function glide(pose, since) { return since <= 0 ? { pose: "stand" } : { pose, from: "stand", blend: Math.min(1, since * 5) }; }

  // Everybody else copies YOU, row after row, like a wave.
  function classNow(room, away) {
    const wave = copyWave(room, away, WAVE);
    if (room.beat.part === "candles") return { pose: "clap" };
    return { pose: wave.pose, from: "stand", blend: Math.min(1, wave.ring * 3) };
  }

  function drawCopy(brush, room, t) {
    const { my } = room, at = copyPlaces(room.box), people = [];
    room.painted(brush, "copy room", (pen, box) => paintCopyRoom(pen, box, my));
    drawLitCandles(brush, room, t);
    drawFlow(brush, room, at.page, t, my.flow, FIRST_MOVES.length + (room.beat.round ?? ROUNDS - 1) + 1);
    my.faces.forEach((look, i) => people.push({ who: look, x: at.x(NEW_FACES[i]), row: at.far, lean: (i - 1) * 0.05 }));
    for (const one of CLASS) if (one.who !== my.teacher) people.push({ ...one, x: at.x(one.at), row: at[one.row] });
    for (const one of people.sort((a, b) => a.row.y - b.row.y)) {
      const now = classNow(room, one.row.away), quick = one.row === at.sun ? 2 : 1, sway = calmMotion ? 0 : Math.sin(t * 2.3 * quick + one.x) * 0.012;
      put(brush, one.who, one.x, one.row.y, t + one.x, { ...now, size: one.row.size, lean: now.pose === "stand" ? 0 : one.lean + sway, flip: one.x > room.box.middle });
      if (one.who === "mate5" && now.pose === "stand") drawHum(brush, one.x + 24, one.row.y - 118 * one.row.size, t);
      if (one.dog) drawDog(brush, one.x - 74 * one.row.size, one.row.y + 26, one.row.size * 0.95, now.pose, t, -1);
    }
    const teacher = teacherNow(room), wobble = wobbleNow(room);
    put(brush, my.teacher, at.teacher.x, at.teacher.y, t, { ...teacher, size: at.teacher.size, lean: -wobble * 0.7 });    // when you wobble, she does, too
    if (room.beat.part === "yours") drawYourLight(brush, at.you, t);
    drawThumbMark(brush, room, at.you, t);
    put(brush, "you", at.you.x, at.you.y, t, { ...glide(room.you.pose, t - room.you.since + 0.03), size: at.you.size * yourSize(), lean: wobble });
    if (room.beat.part === "yours" && !room.together) for (const spot of room.spots()) drawMovePicture(brush, spot);
    if (room.beat.part === "copied") drawShouts(brush, room, at);
  }

  function wobbleNow(room) {
    const since = room.time - room.my.wobbleAt;
    return since > 2 || calmMotion ? 0 : Math.sin(since * 13) * Math.exp(-since * 2.2) * 0.17;
  }


  // ==========================================================
  //  LESSON 2: LEAD ONE FRIEND
  // ==========================================================

  const stay = "Stay. Don't move yet.", gotIt = "¡Eso! They got it.";

  // Things that happen in every beat where you lead.
  const leading = {
    each(room) { room.my.asked = room.you.pose; Sound.play("whirl", 0.2); room.say(stay); },
    early(room) { room.my.earlyAt = room.time; Sound.play("boing"); room.say(stay); },           // they stumble, laugh and wave you back
    closed(room) { theyGotIt(room); }
  };

  function theyGotIt(room) {
    const move = room.my.asked || room.you.pose;
    Object.assign(room.my, { found: move, asked: "", closedAt: room.time, stuck: false });
    room.my.led.push(move);                                                    // it goes into your notebook
    room.say(gotIt);
    Sound.play("chime");
  }

  // Did somebody help you? Then the notebook is just as full.
  function fillPage(room, howMany) { while (room.my.led.length < howMany) room.my.led.push(ALL_MOVES[room.my.led.length % 3]); }

  const leadBeats = [
    { ...leading, hand: "lead", rings: RINGS, say: "Now lead one friend. Do a move, then wait.",
      each(room, n) { leading.each(room); if (n === RINGS.length - 1) room.my.stuck = true; },    // this one is hard
      closed(room, n) { if (n < RINGS.length - 1) theyGotIt(room); },
      done(room) { fillPage(room, RINGS.length - 1); Object.assign(room.my, { asked: room.my.asked || "turnOut", stuck: true }); } },
    { hand: "breathe", breaths: 1, part: "find it", say: "Lift your thumbs, breathe once, and they find it.", done: theyGotIt },
    { ...leading, hand: "lead", rings: LAST_RINGS, say: gotIt, done(room) { room.my.asked = ""; fillPage(room, RINGS.length + LAST_RINGS.length); } },
    { slow: true, seconds: 2.8, say: "So many candles! Tomorrow, class goes downtown.",
      start(room) { room.my.finished = room.time; room.moved("cheer"); lightCandles(room, CANDLES_EACH); room.later(PACK.at, () => Sound.play("whoosh")); },
      done(room) { room.my.lit = CANDLES_EACH * 2; } }
  ];

  // Your friend. They begin half a beat later, and they are wobbly until the ring closes.
  function friendNow(room) {
    const { my, time, beat } = room, since = time - room.you.since;
    if (my.finished) return { pose: "cheer" };
    if (my.teacher === my.friend && time < GIVE.at + 0.4) return { pose: "handOut" };                // your friend is the teacher today, so the notebook comes from them
    if (time - my.earlyAt < 1) return { pose: "wave", laughs: true, shaky: 1 };
    if (time - my.closedAt < 1.1) return { pose: "cheer" };
    if (my.asked && (since > LATE || my.stuck && beat.part)) return { pose: my.asked, from: "stand", blend: Math.min(1, 0.35 + ringNow(room) * 0.8), shaky: 1 - ringNow(room) };
    if (!my.asked && my.found && since > LATE) return { pose: my.found };
    return { pose: "stand" };
  }

  // Stuck? Then the ring stops in the middle. One slow breath, and it closes.
  function ringNow(room) {
    if (room.beat.part === "find it") return 0.5 + 0.5 * Math.min(1, room.still / 4);
    return room.my.stuck ? Math.min(0.5, room.ring) : room.ring;
  }

  function drawLead(brush, room, t) {
    const { my, box } = room, at = leadPlaces(box), friend = friendNow(room), breathing = room.beat.part === "find it";
    room.painted(brush, "lead room", paintLeadRoom);
    drawLitCandles(brush, room, t);
    const book = bookNow(room, at), drawBook = () => drawFlow(brush, room, book, t, my.led, RINGS.length + LAST_RINGS.length);
    if (!book.flies) drawBook();
    drawPairs(brush, room, at, t);
    const proud = t - my.closedAt < 1.4 || my.finished;
    if (my.teacher !== my.friend) put(brush, my.teacher, at.teacher.x, at.teacher.y, t, { pose: t < GIVE.at + 0.4 ? "handOut" : proud ? "clap" : "stand", size: at.teacher.size, face: "you" });

    const turned = Math.min(1, t / 1.1), away = (1 - turned) * (1 - turned);                       // they turn their mat to face you
    brush.save();
    brush.translate(at.friend + away * 90, at.floor + 6);
    brush.rotate(calmMotion ? 0 : away * 0.3);
    drawMat(brush, 0, 0, at.size, matColor(my.friend));
    brush.restore();
    if (breathing) drawBreath(brush, room, at);
    const shaky = calmMotion ? 0 : (friend.shaky || 0) * Math.sin(t * 11) * 0.09;
    put(brush, my.friend, at.friend + away * 60, at.floor, t, { ...friend, size: at.size, flip: my.teacher === my.friend || turned > 0.45, lean: shaky });
    put(brush, "you", at.you, at.floor, t, { ...glide(room.you.pose, t - room.you.since + 0.03), size: at.size * yourSize() });

    const top = at.floor - at.size * 118 - 34;
    if (friend.laughs) drawLaugh(brush, at.friend, at.floor - at.size * 84, at.size, t);
    if (my.asked) {
      brush.fillStyle = "rgba(255, 244, 225, 0.88)";                                              // so the candles behind it do not disturb
      brush.beginPath();
      kit.circle(brush, at.friend, top, 31);
      brush.fill();
      drawRing(brush, at.friend, top, 25, 1, "rgba(43, 27, 51, 0.28)");
      drawRing(brush, at.friend, top, 25, ringNow(room));
    }
    if (t - my.closedAt < 0.9) drawSparks(brush, at.friend, top, t - my.closedAt);
    if (book.flies) drawBook();                             // on its way it is in front of everybody, and it goes into the bag from behind
    drawBag(brush, at.bag.x, at.bag.y, my.color);
  }

  // Margarita gives you the notebook, and it opens on the wall. At the end it closes and hops into your bag: the first thing in there.
  const GIVE = { at: 0.7, seconds: 0.9 }, PACK = { at: 0.9, seconds: 1 };
  function bookNow(room, at) {
    const { my, time } = room;
    if (my.finished) {                                      // from the wall into the bag
      const way = softly(time - my.finished, PACK), bag = { x: at.bag.x + 4, y: at.bag.y - 62, size: 1 }, around = Math.sin(way * Math.PI);
      const book = between(at.page, bag, way);              // it closes quickly and flies past you, not over your face
      return { ...book, x: book.x - around * 70, y: book.y - around * 40, open: Math.pow(1 - way, 3), turn: way * 0.14, flies: way > 0 };
    }
    const way = softly(time, GIVE), who = my.teacher === my.friend ? { x: at.friend + 60 * Math.pow(1 - Math.min(1, time / 1.1), 2), y: at.floor, size: at.size, flip: true } : at.teacher;
    const hand = handSpot(my.teacher, "handOut", who.x, who.y, who);
    return { ...between({ ...hand, size: 0.75 }, at.page, way), open: way, turn: (1 - way) * 0.1, flies: way < 1 };
  }

  // 0 before it starts, 1 when it is there, and slow at both ends. With less motion it is just there.
  function softly(time, { at, seconds }) {
    const part = Math.max(0, Math.min(1, (time - at) / (calmMotion ? 0.01 : seconds)));
    return part * part * (3 - 2 * part);
  }
  function between(a, b, way) { return { x: a.x + (b.x - a.x) * way, y: a.y + (b.y - a.y) * way, size: a.size + (b.size - a.size) * way }; }


  // Behind you the others practice, too: two and two. Doña Meche is always a bit faster than her partner.
  function drawPairs(brush, room, at, t) {
    const now = clock => { const inside = clock % 3.4; return { pose: inside < 2.4 ? ALL_MOVES[Math.floor(clock / 3.4) % 3] : "stand", from: "stand", blend: Math.min(1, inside * 3) }; };
    ["mate1", "mate5", "mate4", "mate3"].forEach((who, i) => put(brush, who, at.pairs[i], at.pairY, t + i, { ...now(t + 10.2 + (i > 1 ? 1.9 : 0) - (i % 2) * 0.8), size: 0.9, flip: i % 2 === 1 }));
    put(brush, "meche", at.hers.x, at.hers.y, t, { ...now(t + 11.9), size: 1.15 });
    drawDog(brush, at.dog.x, at.dog.y, 0.9, now(t + 11.3).pose, t, -1);
  }


  // ==========================================================
  //  THE CANDLES. Each one is ten hours.
  // ==========================================================

  // One long shelf, high on the wall. There everybody can see all twenty. Sideways it ends before the Pause button.
  function candleSpot(box, i) {
    const { roof } = studioPlaces(box), from = box.left + 24, to = box.right - (box.upright ? 24 : 116 / view.scale), size = box.upright ? 1.2 : 0.92;
    return { x: from + (to - from) * (i + 0.5) / CANDLES, y: roof + (box.upright ? 17 : 20), tall: (15 + kit.hash(i, 71) * 9) * size, size };
  }

  // Six more, one after the other.
  function lightCandles(room, from) {
    room.my.lit = from;
    for (let i = 0; i < CANDLES_EACH; i++) room.later(0.25 + i * 0.34, () => { room.my.lit = from + i + 1; room.my.litAt = room.time; Sound.note("bell", i % 5, 0.3); });
  }

  // The newest one flares up for a moment.
  function drawLitCandles(brush, room, t) {
    const { lit, litAt } = room.my;
    for (let i = 0; i < lit; i++) {
      const { x, y, tall, size } = candleSpot(room.box, i), fresh = i === lit - 1 && !calmMotion ? Math.max(0, 1 - (t - litAt) / 0.5) : 0;
      paintCandle(brush, x, y, tall, size, true);
      kit.glow(brush, x, y - tall - 8, 40 * (1 + fresh * 0.6), "255, 205, 96", 0.8 + (calmMotion ? 0 : Math.sin(t * 6 + i * 2) * 0.08));
      drawFlame(brush, x, y - tall - 3, calmMotion ? 0 : Math.sin(t * 7 + i * 1.7) * 1.6, size * (1 + fresh * 0.7));
    }
  }

  function paintCandle(brush, x, y, tall, size, lit) {
    kit.inked(brush, () => kit.roundBox(brush, x - 5.5 * size, y - tall, 11 * size, tall, 3), lit ? "#ffe9a8" : "#f2dfe0", 3, INK);
    kit.box(brush, x + 1.5 * size, y - tall + 3, 2.6 * size, tall - 5, "rgba(43, 27, 51, 0.16)");
    kit.line(brush, x, y - tall - 1, x, y - tall - 5, 2, INK);
  }

  function drawFlame(brush, x, y, sway, big = 1) {
    for (const [part, color] of [[1.35, INK], [1, "#ff9f2e"], [0.5, "#fff3b8"]]) {
      const size = part * big;
      brush.beginPath();
      brush.moveTo(x + sway, y - 13 * size - 1);
      brush.quadraticCurveTo(x + 7 * size, y - 3, x, y + 1.5 * size);
      brush.quadraticCurveTo(x - 7 * size, y - 3, x + sway, y - 13 * size - 1);
      brush.fillStyle = color;
      brush.fill();
    }
  }


  // ==========================================================
  //  THE NOTEBOOK. Your flow, drawn with a pencil.
  // ==========================================================

  // Little pencil people: head, back, arms and legs as lines.
  const PENCIL = {
    stand: { head: [0, -34], lines: [[0, -27, 0, -13], [0, -13, -5, 0], [0, -13, 5, 0], [0, -25, -8, -14], [0, -25, 8, -14]] },
    reachUp: { head: [0, -31], lines: [[0, -24, 0, -12], [0, -12, -5, 0], [0, -12, 5, 0], [0, -22, -10, -40], [0, -22, 10, -40]] },
    turnOut: { head: [1, -29], lines: [[1, -22, 0, -11], [0, -11, -15, 0], [0, -11, 10, -8], [10, -8, 11, 0], [1, -19, -17, -19], [1, -19, 19, -19]] },
    foldDown: { head: [9, -9], lines: [[-3, -26, 5, -14], [-3, -26, -14, 0], [-3, -26, -8, 0], [5, -14, 18, 0], [5, -14, 13, 0]] },
    breathe: { head: [0, -28], lines: [[0, -21, 0, -7], [0, -7, -13, -2], [0, -7, 13, -2], [-13, -2, 5, 0], [13, -2, -5, 0], [0, -18, -8, -12], [0, -18, 8, -12]] }
  };

  function pencilPerson(brush, move, x, y, size, color) {
    const { head, lines } = PENCIL[move] || PENCIL.stand;
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    brush.strokeStyle = color;
    brush.lineWidth = 3.4;
    brush.beginPath();
    for (const [x1, y1, x2, y2] of lines) { brush.moveTo(x1, y1); brush.lineTo(x2, y2); }
    brush.moveTo(head[0] + 5.5, head[1]);
    brush.arc(head[0], head[1], 5.5, 0, Math.PI * 2);
    brush.stroke();
    brush.restore();
  }

  // What the thumb does: a tap, a flick to the side, a pull down.
  function thumbSign(brush, move, x, y, size, color, wide = 3) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    brush.strokeStyle = brush.fillStyle = color;
    brush.lineWidth = wide;
    if (move === "foldDown") brush.rotate(Math.PI / 2);
    brush.beginPath();
    if (move === "reachUp") {
      kit.circle(brush, 0, 0, 3.4);
      brush.fill();
      brush.beginPath();
      kit.circle(brush, 0, 0, 8);
    } else for (const [x1, y1, x2, y2] of [[-10, 0, 10, 0], [10, 0, 4, -6], [10, 0, 4, 6]]) { brush.moveTo(x1, y1); brush.lineTo(x2, y2); }
    brush.stroke();
    brush.restore();
  }

  // moves is what is drawn already, slots is how many places there are on the page. open: 0 is closed and small, 1 is open.
  function drawFlow(brush, room, place, t, moves, slots) {
    const { my, beat } = room, { open = 1, turn = 0 } = place, step = 62, wide = slots * step + 34, tall = 108, leads = moves === my.led, w = 44 + (wide - 44) * open, h = 56 + (tall - 56) * open;
    brush.save();
    brush.translate(place.x, place.y);
    brush.scale(place.size, place.size);
    brush.rotate(turn - 0.012);
    drawPaper(brush, -w / 2, -h / 2, w, h);
    if (open < 0.9) {                                       // a star in your color is on the cover
      kit.inked(brush, () => kit.star(brush, 0, 4, 5, 13, 6, 0), my.color, 3, INK);
      return brush.restore();
    }
    for (let i = 0; i < slots; i++) {
      const x = -wide / 2 + 17 + step * (i + 0.5), yours = leads || i >= FIRST_MOVES.length, move = moves[i];
      const shown = move && (beat.part !== "show" || i <= room.count || i < slots - 2);
      const now = (beat.part === "show" || beat.part === "follow") && i === room.count, empty = i === moves.length && (leads || i === slots - 1);
      if (now || (empty && (leads || beat.part === "yours"))) { brush.fillStyle = "rgba(255, 210, 63, 0.75)"; brush.beginPath(); kit.oval(brush, x, 2, 28, 42); brush.fill(); }
      if (empty) drawEmptySlot(brush, x, t);
      if (!shown) continue;
      const hop = now && !calmMotion ? Math.abs(Math.sin(t * 5)) * 3 : 0;
      pencilPerson(brush, move, x, 22 - hop, 1.28, yours ? kit.darker(my.color, 0.25) : INK);
      thumbSign(brush, move, x, 37, 0.62, yours ? kit.darker(my.color, 0.25) : "#8a7a86", 3.4);
    }
    brush.restore();
  }

  // An empty place in the flow. It is waiting for your move.
  function drawEmptySlot(brush, x, t) {
    brush.save();
    brush.strokeStyle = "#a8959c";
    brush.lineWidth = 3;
    brush.setLineDash([6, 7]);
    brush.lineDashOffset = calmMotion ? 0 : -t * 8;
    brush.beginPath();
    kit.circle(brush, x, 0, 21);
    brush.stroke();
    brush.restore();
    brush.fillStyle = "#e9a23b";
    brush.beginPath();
    kit.star(brush, x, 0, 5, 9, 4, 0);
    brush.fill();
  }

  // Cream paper with a shadow, pale lines and a spiral on top.
  function drawPaper(brush, x, y, wide, tall) {
    brush.fillStyle = "rgba(43, 27, 51, 0.2)";
    brush.beginPath();
    kit.roundBox(brush, x + 5, y + 8, wide, tall, 9);
    brush.fill();
    kit.inked(brush, () => kit.roundBox(brush, x, y, wide, tall, 9), CREAM, 4.5, INK);
    for (const down of [0.42, 0.66, 0.88]) kit.line(brush, x + 10, y + tall * down, x + wide - 10, y + tall * down, 1.5, "#e6d3c4");
    const rings = Math.max(3, Math.round(wide / 24) - 1);
    for (let i = 0; i < rings; i++) {
      const at = x + wide * (i + 0.5) / rings;
      kit.line(brush, at, y - 7, at, y + 7, 6, INK);
      kit.line(brush, at, y - 6, at, y + 5, 2.4, "#cfd6dc");
    }
  }

  // The pictures you can touch when it is your turn.
  function drawMovePicture(brush, { id, x, y, size }) {
    const s = size / 38;
    kit.inked(brush, () => kit.circle(brush, x, y, size - 2), CREAM, 5, INK);
    pencilPerson(brush, id, x, y + 13 * s, 1.05 * s, INK);
    thumbSign(brush, id, x, y + 24 * s, 0.55 * s, "#c8443c", 4);
  }


  // ==========================================================
  //  SMALL DRAWINGS
  // ==========================================================

  const isXochi = () => heroNow().id === "mascot";
  const yourSize = () => isXochi() ? XOCHI : 1;

  // Draws somebody who leans a little. more is what drawPerson takes, plus lean.
  function put(brush, who, x, y, t, { pose, lean = 0, shaky, laughs, ...more }) {
    if (!lean) return drawPerson(brush, who, pose, x, y, t, more);
    brush.save();
    brush.translate(x, y);
    brush.rotate(lean);
    drawPerson(brush, who, pose, 0, 0, t, more);
    brush.restore();
  }

  function drawMat(brush, x, y, size, color) {
    const s = size;
    kit.inked(brush, () => kit.polygon(brush, [x - 42 * s, y - 8 * s, x + 42 * s, y - 8 * s, x + 50 * s, y + 7 * s, x - 50 * s, y + 7 * s]), kit.darker(color, 0.28), 4, INK);
    brush.fillStyle = color;
    brush.beginPath();
    kit.polygon(brush, [x - 41 * s, y - 7 * s, x + 41 * s, y - 7 * s, x + 48 * s, y + 4 * s, x - 48 * s, y + 4 * s]);
    brush.fill();
    kit.line(brush, x - 39 * s, y - 5.4 * s, x + 39 * s, y - 5.4 * s, 1.6 * s, kit.lighter(color, 0.4));
  }

  // The dog came along. It knows all the moves, and it is best at one of them.
  const DOG = {
    stand: { bones: [[-13, -20, 11, -22, 15], [-14, -14, -15, -3, 6], [-9, -13, -8, -3, 6], [9, -14, 8, -3, 6], [13, -15, 14, -3, 6]], head: [21, -34], tail: [-20, -22, -29, -35] },
    reachUp: { bones: [[-9, -14, 3, -30, 15], [-9, -8, 1, -3, 7], [-11, -7, -4, -3, 7], [6, -32, 14, -43, 6], [8, -30, 19, -40, 6]], head: [6, -46], tail: [-17, -12, -29, -17] },
    foldDown: { bones: [[-12, -26, 12, -13, 15], [-14, -20, -15, -3, 6], [-9, -19, -9, -3, 6], [13, -9, 27, -3, 6], [15, -10, 31, -3, 6]], head: [23, -17], tail: [-18, -30, -24, -45] }
  };

  function drawDog(brush, x, y, size, move, t, looks = 1) {
    const dog = DOG[move] || DOG.stand, wag = calmMotion ? 0 : Math.sin(t * 13) * 4, side = move === "turnOut" ? -looks : looks, [hx, hy] = dog.head;
    const bones = [[...dog.tail.slice(0, 2), dog.tail[2] + wag, dog.tail[3], 5], ...dog.bones, [hx, hy, hx + 1, hy, 19], [hx + 6, hy + 3, hx + 12, hy + 4, 9]];
    brush.save();
    brush.translate(x, y);
    brush.scale(size * side, size);
    brush.lineCap = brush.lineJoin = "round";
    for (const [more, color] of [[6, INK], [0, "#d58b46"]]) for (const [x1, y1, x2, y2, wide] of bones) kit.line(brush, x1, y1, x2, y2, wide + more, color);
    kit.line(brush, hx + 7, hy + 5, hx + 11, hy + 5, 6, "#fbe3c2");
    kit.line(brush, hx - 5, hy - 6, hx - 9, hy + 7, 10, INK);                                       // one floppy ear
    kit.line(brush, hx - 5, hy - 6, hx - 9, hy + 6, 5.5, "#8a4f2a");
    for (const [dx, dy, r] of [[4, -2, 1.9], [15.5, 2, 2.6]]) { brush.fillStyle = INK; brush.beginPath(); kit.circle(brush, hx + dx, hy + dy, r); brush.fill(); }
    brush.restore();
  }

  // One of your classmates hums all the time. Two small notes fly up.
  function drawHum(brush, x, y, t) {
    if (calmMotion) return;
    for (const shift of [0, 1.1]) {
      const part = ((t + shift) % 2.2) / 2.2, nx = x + shift * 9 + Math.sin(part * 6) * 5, ny = y - part * 30;
      brush.save();
      brush.globalAlpha = Math.sin(part * Math.PI);
      brush.lineCap = "round";
      brush.fillStyle = INK;
      brush.beginPath();
      kit.oval(brush, nx, ny, 5, 4);
      brush.fill();
      kit.line(brush, nx + 4, ny, nx + 4, ny - 16, 2.6, INK);
      kit.line(brush, nx + 4, ny - 16, nx + 11, ny - 12, 3.4, INK);
      brush.restore();
    }
  }

  // It is your turn: the sun finds your mat.
  function drawYourLight(brush, you, t) {
    const beat = calmMotion ? 0.5 : 0.5 + Math.sin(t * 4) * 0.5;
    brush.save();
    brush.globalAlpha = 0.55 + beat * 0.45;
    brush.strokeStyle = YELLOW;
    brush.lineWidth = 8;
    brush.beginPath();
    kit.oval(brush, you.x, you.y + 4, you.size * (56 + beat * 5), you.size * (15 + beat * 2));
    brush.stroke();
    brush.restore();
    kit.glow(brush, you.x, you.y - 40, you.size * 90, "255, 226, 130", 0.5);
  }

  // Chalk on the floor next to you: this is how your thumb does it. In the first round, or when you wait for long.
  function drawThumbMark(brush, room, you, t) {
    const { beat, count } = room, waited = Math.min(room.beatTime, room.time - room.you.since);
    if (beat.part !== "follow" || count >= beat.many || room.together || waited < (beat.round ? 2.8 : 0.3)) return;
    const move = beat.move, go = calmMotion ? 0.5 : (t % 1.2) / 1.2, x = you.x - you.size * 74, y = you.y - you.size * 30;
    brush.save();
    brush.globalAlpha = move === "reachUp" ? 1 : 0.45 + Math.sin(go * Math.PI) * 0.55;
    const size = 2.5 * (move === "reachUp" ? 0.92 + Math.sin(go * Math.PI) * 0.16 : 1);
    const dx = move === "turnOut" ? (go - 0.5) * 24 : 0, dy = move === "foldDown" ? (go - 0.5) * 30 : 0;
    thumbSign(brush, move, x + dx, y + dy, size, INK, 6.4);
    thumbSign(brush, move, x + dx, y + dy, size, CREAM, 3.4);
    brush.restore();
  }

  // The room shouts when it copies you.
  function drawShouts(brush, room, at) {
    const shouts = [[at.x([0.17, 0.13]), at.middle.y - at.middle.size * 100, -0.1, 0.35], [at.x() + 8, at.sun.y - at.sun.size * 114, 0.08, 0.6],
                    [at.x([0.29, 0.21]), at.back.y - at.back.size * 128, 0.06, 0.9], [at.x([0.72, 0.745]), at.back.y - at.back.size * 128, -0.07, 1.05]];
    for (const [x, y, turn, after] of shouts) {
      const age = room.beatTime - after;
      if (age <= 0 || age > 1.9) continue;
      const pop = calmMotion ? 1 : Math.min(1, age * 6) * (1 + Math.max(0, 0.3 - age) * 0.8);
      brush.save();
      brush.translate(x, y - (calmMotion ? 0 : age * 9));
      brush.rotate(turn);
      brush.scale(pop, pop);
      brush.font = "900 " + Math.max(30, 20 / view.scale) + "px ui-rounded, system-ui, sans-serif";
      brush.textAlign = "center";
      brush.lineJoin = "round";
      brush.lineWidth = 9;
      brush.strokeStyle = INK;
      brush.strokeText("¡Eso!", 0, 0);
      brush.fillStyle = YELLOW;
      brush.fillText("¡Eso!", 0, 0);
      brush.restore();
    }
  }

  // Small lines around a head that laughs.
  function drawLaugh(brush, x, y, size, t) {
    const hop = calmMotion ? 0 : Math.abs(Math.sin(t * 12)) * 5;
    brush.save();
    brush.lineCap = "round";
    for (const side of [-1, 1]) for (const turn of [-0.5, 0, 0.5]) {
      const a = turn, r1 = 27 * size + hop, r2 = r1 + 13;
      kit.line(brush, x + side * Math.cos(a) * r1, y + Math.sin(a) * r1, x + side * Math.cos(a) * r2, y + Math.sin(a) * r2, 5, INK);
    }
    brush.restore();
  }

  function drawSparks(brush, x, y, age) {
    const far = 24 + age * 60;
    brush.save();
    brush.globalAlpha = Math.max(0, 1 - age / 0.9);
    for (let i = 0; i < 8; i++) kit.inked(brush, () => kit.star(brush, x + Math.cos(i * 0.785) * far, y + Math.sin(i * 0.785) * far, 4, 10, 4, 0), YELLOW, 2.5, INK);
    brush.restore();
  }

  // One breath for two: a soft ring around you both.
  function drawBreath(brush, room, at) {
    const air = roomBreath(room), size = at.size * (44 + air * 24);
    for (const x of [at.you, at.friend]) {
      kit.glow(brush, x, at.floor - at.size * 46, size * 1.6, "255, 244, 205", 0.35 + air * 0.5);
      drawRing(brush, x, at.floor - at.size * 46, size, 1, "rgba(255, 250, 232, 0.9)");
    }
  }

  function drawBag(brush, x, y, color) {
    kit.inked(brush, () => kit.roundBox(brush, x - 40, y - 66, 74, 21, 10), color, 4.5, INK);          // your rolled mat looks out
    brush.beginPath();
    kit.circle(brush, x + 27, y - 55.5, 5);
    brush.lineWidth = 3;
    brush.strokeStyle = INK;
    brush.stroke();
    kit.toy(brush, () => kit.roundBox(brush, x - 36, y - 48, 72, 60, 13), "#f0e2c8", 4.5, INK, () => {
      kit.box(brush, x + 16, y - 48, 24, 60, "rgba(43, 27, 51, 0.12)");
      kit.box(brush, x - 36, y - 48, 72, 9, "#e07a4a");
    });
    brush.beginPath();
    brush.arc(x - 2, y - 36, 19, Math.PI * 0.05, Math.PI * 0.95);
    brush.lineWidth = 4;
    brush.stroke();
  }


  // ==========================================================
  //  THE ROOM. Painted once.
  // ==========================================================

  function paintRoom(pen, box) {
    paintStudio(pen, box, 1);
    const { hers } = studioPlaces(box);
    drawMat(pen, hers.x, hers.y + 4, 1.05, matColor("meche"));
    // The shelf with twenty candles.
    const first = candleSpot(box, 0), last = candleSpot(box, CANDLES - 1), left = first.x - 20, wide = last.x - first.x + 40, { y } = first;
    kit.box(pen, left + 4, y + 10, wide - 8, 8, "rgba(43, 27, 51, 0.16)");
    kit.inked(pen, () => kit.roundBox(pen, left, y - 1, wide, 11, 4), WOOD, 4, INK);
    kit.box(pen, left + 3, y + 1.5, wide - 6, 2.5, kit.lighter(WOOD, 0.4));
    for (let i = 0; i < CANDLES; i++) { const one = candleSpot(box, i); paintCandle(pen, one.x, one.y, one.tall, one.size, false); }
  }

  // Whoever stands at the front today took their mat along.
  function paintCopyRoom(pen, box, { faces, teacher }) {
    const at = copyPlaces(box), colors = ["#8a6bb8", "#4c86c6", "#e07b5a"];
    paintRoom(pen, box);
    kit.glow(pen, at.you.x, at.you.y, at.you.size * 130, "255, 246, 222", 0.8);
    faces.forEach((look, i) => drawMat(pen, at.x(NEW_FACES[i]), at.far.y + 3, at.far.size, colors[i]));
    for (const one of CLASS) if (one.at && one.who !== teacher) drawMat(pen, at.x(one.at), at[one.row].y + 4, at[one.row].size, one.mat || matColor(one.who));
    drawMat(pen, at.teacher.x, at.teacher.y + 4, at.teacher.size, teacher === "margarita" ? "#c8443c" : matColor(teacher));
    drawMat(pen, at.you.x, at.you.y + 6, at.you.size, matColor("you"));
  }

  function paintLeadRoom(pen, box) {
    const at = leadPlaces(box), colors = ["#e07b5a", "#4c86c6", "#3fb6ae", "#d9567a"];
    paintRoom(pen, box);
    kit.glow(pen, (at.you + at.friend) / 2, at.floor, 330, "255, 246, 222", 0.75);
    at.pairs.forEach((x, i) => drawMat(pen, x, at.pairY + 4, 0.72, colors[i]));
    drawMat(pen, at.you, at.floor + 6, at.size, matColor("you"));
  }


  // ==========================================================
  //  THE TWO PAGES BEFORE, AND THE SMALL PICTURES
  // ==========================================================

  // Twenty candles on two shelves, and none is lit yet. You stand in the middle, under them. Margarita is at the side, with a match next to the first candle of the lower shelf.
  function drawCandlePage(brush, wide, tall, t) {
    const left = 104, step = (wide - left - 14) / 10, shelves = [34, 72], her = { x: 66, y: tall - 22, size: 0.88 }, hand = handSpot("margarita", "liftLight", her.x, her.y, her);
    for (let i = 0; i < CANDLES; i++) {
      if (i % 10 === 0) kit.inked(brush, () => kit.roundBox(brush, left - 4, shelves[i / 10], step * 10 + 8, 6, 2), WOOD, 2.4, INK);
      paintCandle(brush, left + step * (i % 10 + 0.5), shelves[i < 10 ? 0 : 1], 16 + kit.hash(i, 71) * 8, 0.86, false);
    }
    drawPerson(brush, "you", "stand", wide / 2, tall - 18, t + 1, { size: 0.86 * yourSize() });
    const tip = { x: hand.x + 9, y: hand.y - 21 };
    kit.line(brush, hand.x, hand.y, tip.x, tip.y, 5.5, INK);
    kit.line(brush, hand.x, hand.y, tip.x, tip.y, 2.6, "#f3cf94");
    drawPerson(brush, "margarita", "liftLight", her.x, her.y, t, { size: her.size });
    kit.glow(brush, tip.x, tip.y - 6, 40, "255, 205, 96", 0.9);
    drawFlame(brush, tip.x, tip.y, calmMotion ? 0 : Math.sin(t * 7) * 1.4);
  }

  // Your notebook with three drawings: copy, lead, teach.
  function drawNotebookPage(brush, wide, tall) {
    const x = 74, y = 20, w = wide - 104, h = 112, third = w / 3, red = "#c8443c";
    drawPaper(brush, x, y, w, h);
    const floor = y + h - 24, one = i => x + third * (i + 0.5);
    pencilPerson(brush, "reachUp", one(0) + 14, floor - 14, 1.25, red);                    // she shows, you copy
    pencilPerson(brush, "reachUp", one(0) - 18, floor, 1, INK);
    pencilPerson(brush, "turnOut", one(1) - 17, floor, 1, INK);                             // you lead one friend
    pencilPerson(brush, "turnOut", one(1) + 19, floor, 0.9, "#2f8a86");
    drawRing(brush, one(1) + 20, floor - 42, 7, 0.75, "#e9a23b");
    for (let i = 0; i < 5; i++) pencilPerson(brush, "reachUp", one(2) + (i - 2) * 15, floor - 33 - (i % 2) * 4, 0.6, ["#2f8a86", "#7a5bb0", "#b8632f"][i % 3]);
    pencilPerson(brush, "reachUp", one(2), floor + 6, 1.05, INK);                         // you teach a room
  }

  // Are you Xochi? Then she stands next to Margarita on the first page, and she does not fly over herself.
  const pages = () => [
    { words: "Teacher training is 200 hours. Each candle is ten of them.", light: 0.6, crowd: 0, poses: ["stand"], draw: drawCandlePage, low: true, look: { x: 13, wide: 318 }, flyLow: [88, 124], xochi: isXochi() ? false : undefined },
    { words: "First you copy, then you lead. Then you teach.", light: 0.8, crowd: 0, poses: ["stand"], draw: drawNotebookPage, low: true }
  ];

  // A small wall with an arch and a warm floor, for the lamp and for Quick play.
  function paintSmallRoom(brush, wide, tall, paint) {
    const s = tall / 100, middle = wide / 2 / s;
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    brush.scale(s, s);
    kit.box(brush, 0, 0, wide / s, 100, "#efe7da");
    kit.box(brush, 0, 66, wide / s, 34, "#a9a3a6");
    for (let i = -2; i <= 2; i++) {
      const x = middle + i * 58;
      kit.inked(brush, () => { brush.moveTo(x - 20, 66); brush.lineTo(x - 20, 34); brush.arc(x, 34, 20, Math.PI, 0); brush.lineTo(x + 20, 66); }, "#fff8df", 2.6, "#cbbfae");
      brush.fillStyle = "rgba(255, 226, 150, 0.5)";
      brush.beginPath();
      kit.polygon(brush, [x - 18, 68, x + 16, 68, x + 2, 100, x - 44, 100]);
      brush.fill();
    }
    paint(middle);
    brush.restore();
  }

  // Two mats that face each other, and one candle.
  function drawTwoMats(brush, wide, tall) {
    paintSmallRoom(brush, wide, tall, middle => {
      for (const [side, who, color] of [[-1, "mate1", "#4c86c6"], [1, "mate2", "#ee8b4a"]]) {
        drawMat(brush, middle + side * 33, 87, 0.56, color);
        drawPerson(brush, who, "turnOut", middle + side * 33, 85, 1, { size: 0.55, flip: side > 0 });
      }
      kit.glow(brush, middle, 66, 20, "255, 205, 96", 0.9);
      paintCandle(brush, middle, 80, 9, 1, true);
      drawFlame(brush, middle, 68, 0);
    });
  }

  // One in front, and everybody copies.
  function drawCopyPicture(brush, wide, tall) {
    paintSmallRoom(brush, wide, tall, middle => {
      [["mate5", -42], ["mate3", 42], ["mate1", -21], ["mate4", 21]].forEach(([who, x], i) => drawPerson(brush, who, "reachUp", middle + x, i < 2 ? 72 : 76, i, { size: i < 2 ? 0.36 : 0.42, flip: x > 0 }));
      drawMat(brush, middle, 93, 0.6, "#ee8b4a");
      drawPerson(brush, "mate2", "reachUp", middle, 91, 1, { size: 0.62 });
    });
  }


  // ==========================================================
  //  PLUG IT IN
  // ==========================================================

  // Soft bells, one step higher each time.
  function bell(number) { Sound.note("bell", Math.max(0, number) % 5, 0.5); }

  // Are you Margarita today, in Quick play? Then she is not here twice: a classmate stands at the front.
  function whoIsHere() {
    const teacher = heroNow().id === "margarita" ? FRIEND : "margarita";
    return { teacher, friend: FRIEND, color: matColor("you"), lit: 0, litAt: -9, wobbleAt: -9 };
  }

  addRoom("trainingCopy", {
    chapter: "training", name: "Copy Me", music: "studio", place: "studio",
    start: () => ({ ...whoIsHere(), flow: [...FIRST_MOVES], mine: "", picked: "", nextAt: 0, quietBeats: 0, faces: News.newFaces("training").slice(0, NEW_FACES.length) }),
    beats: copyBeats, draw: drawCopy
  });

  addRoom("trainingLead", {
    chapter: "training", name: "Lead a friend", music: "studio", place: "studio",
    start: () => ({ ...whoIsHere(), lit: CANDLES_EACH, led: [], asked: "", found: "", stuck: false, earlyAt: -9, closedAt: -9, finished: 0 }),
    beats: leadBeats, draw: drawLead
  });

  addChapter({
    id: "training", name: "Two Hundred Hours", year: "August 2025", theme: "studio", style: "yoga", seed: 5600, you: true, green: "window",
    picture: drawTwoMats,
    steps: [["pages", pages], ["room", "trainingCopy"], ["room", "trainingLead"]],
    quick: [{ room: "trainingCopy", name: "Copy Me", picture: drawCopyPicture }]
  });
})();
