// ============================================================
//  THE LAST LESSON, THEN GRADUATION NIGHT
//  First you teach a whole room. You do a move, and it travels
//  from row to row until the last row has it, too.
//  Then two pieces of news, and the level. At the bell you sign
//  your own paper.
//
//  In this file:
//    1. the numbers you can play with     5. gradPaper, the room at the bell
//    2. gradLesson, the last lesson       6. gradSign, writing your name
//    3. who stands where                  7. your light
//    4. the room itself, painted          8. news you can wave at
//                                         9. the chapter
//                                        10. the round: somebody is mixed up
//
//  Try this: change LESSON.wave, and see how your move travels.
//  Or put one more line into LOOKS, and the round gets longer.
// ============================================================

(function () {
  const kit = Art.kit;


  // ==========================================================
  //  1. NUMBERS AND COLORS
  // ==========================================================

  const LESSON = {
    wave: 0.7,                 // seconds a move needs from one row to the next
    first: [2.8, 3.4, 3],      // seconds until the last row has it, one number for each move
    again: [2.6, 2.8, 3.2],    // the same, for the second round
    wobbly: 1,                 // which move of a round wobbles. They count from 0
    look: 1.2,                 // seconds you look at the class before your one deep breath begins
    breaths: 2,                // breaths of the whole room at the end
    closest: 2.9, closestWide: 2.5,     // so many times bigger the camera makes you and the shy one. closestWide: on a phone on its side
    lastRow: 1.55,             // the same, for the last row when somebody special comes
    comes: 1.7,                // seconds she needs to her place. Then she unrolls her mat
    waves: 3.2,                // so many seconds after she came in, you go back to the front of the class
    home: 1.4                  // and so long you walk there
  };
  const COMING = { gap: 62, pause: 0.45 };                 // steps between two people of a group, and seconds between two groups
  const CANDLES = { all: 20, lit: 12, every: 0.3 };        // twelve are lit already. The last eight light up here
  const SIGN = {
    most: 200,                 // points in one signature
    step: 0.022,               // how far apart they are. 1 is the whole line
    pause: 3,                  // seconds without writing, and you are done. A ring around the star shows it. Small hands need a moment between two letters
    enough: 20,                // so many points are a name already. After that a tap on the star, or next to the paper, means: I am done
    longest: 40,               // even a very long name is done now
    wide: 2.75                 // the place to sign is this much wider than it is tall
  };
  const LIGHT_REACH = 1.2;     // with your own light, people wake up from this much farther away
  const WAVE = {
    at: ["news7", "news10"],   // the taco shop window, and the camera in the doorway
    times: 3,                  // wave so many times, and the story goes on
    long: 0.7,                 // seconds that one wave lasts
    fast: 2, slow: 0.5,        // how fast everybody moves while you wave, and while they wait for you. 1 is as fast as always
    rest: 3,                   // you waved only once or twice? Then it goes on after so many seconds, too
    patience: 7,               // seconds without a touch. Then they wave for you
    most: 25                   // a hand that lies on the glass stops the story for so many seconds, not longer
  };

  // The round of Quick play. You do a move, and so does the class. But somebody is mixed up!
  // mixed: how many of them. seconds: so long you have to find them. close: their move is only a little bit wrong.
  const LOOKS = [
    { mixed: 1, seconds: 3.4 }, { mixed: 1, seconds: 3 }, { mixed: 1, seconds: 2.7 }, { mixed: 2, seconds: 3.6 }, { mixed: 1, seconds: 2.3 }, { mixed: 1, seconds: 2 }, { mixed: 2, seconds: 3 },
    { mixed: 1, seconds: 1.8, close: true }, { mixed: 2, seconds: 2.6, close: true }, { mixed: 1, seconds: 1.8, close: true }, { mixed: 3, seconds: 2.8, close: true },
    { mixed: 2, seconds: 2, close: true }, { mixed: 3, seconds: 2.4, close: true }, { mixed: 1, seconds: 1.6, close: true }, { mixed: 3, seconds: 2, close: true },
    { mixed: 2, seconds: 1.5, close: true }, { mixed: 3, seconds: 1.8, close: true }, { mixed: 4, seconds: 2, close: true }
  ];
  const ROUND = {
    copy: 0.35,                // seconds until the class does your new move
    turn: 5,                   // how fast they change. 5 means: a fifth of a second
    see: 0.5,                  // nobody can have seen it before this second, so a tap does nothing yet
    light: 1.2, lights: 5,     // after so many seconds a soft light shows who it is, but only in the first five looks
    laugh: 1.5, laughKeys: 2.2,    // you tapped somebody who had it right? They laugh so long, and nobody listens to you. Longer than the pause and "see" together, or tapping wildly wins
    longer: 0.4,               // each new mistake in the same look makes the laugh so much longer. The next look forgets them all
    pause: 0.9,                // seconds between two looks
    kind: 14,                  // until your first touch, whoever is mixed up is easier to hit: so many pixels more on every side
    ahas: 3,                   // so many people say "Aha!"
    glass: 0.04,               // a finger on glass is always a tiny bit late. That is not your fault
    keys: 1.6                  // with keys everything takes so much longer: you have to walk to them first
  };
  const MIXED_UP = ["mate2", "dad", "dino", "tia", "meche", "beto", "girl", "fourth"];      // these can be mixed up. All the others know every move
  const noGiggle = who => !MIXED_UP.includes(who);      // whoever is never mixed up just goes on with their move

  const INK = "#2b1b2e", CREAM = "#fff4e1", GOLD = "#ffd23f", HONEY = "#e0a02c", HAIR_TIE = "#ff5d8f";
  const SMALL_MATS = ["#ff8fb0", "#ffd23f"];                                      // the two small ones, for kids
  const MATS = { beto: "#2f7f8f", xavier: "#f2b134", dad: "#8a4f7d", tia: "#e4572e", dino: "#4cc9a8" };
  const CONFETTI = ["#ff5d8f", "#ffd23f", "#17b890", "#4cc9f0"];

  const EVENING = "rgba(255, 176, 104, 0.17)";      // the low sun makes the whole studio warm
  const CEILING = "#dad4cc";                        // the ceiling in that light. In a tall window the close camera sees a bit more of it

  // ---------- small helpers ----------

  const clamp = part => Math.max(0, Math.min(1, part));
  const soft = part => { const k = clamp(part); return k * k * (3 - 2 * k); };    // starts slowly, ends slowly
  const mix = (a, b, part) => a + (b - a) * part;
  const matOf = who => MATS[who] || matColor(who);
  const isHere = who => heroNow().id !== who;                                    // a founder who is the player is not here twice


  // ==========================================================
  //  2. THE LAST LESSON
  //  First you see the door: look who comes in! Then the camera
  //  turns around, and everybody looks at you.
  // ==========================================================

  // Who walks in, one group for each mat you hand out. The first one of a group carries it.
  const GROUPS = () => [["beto", "xavier"], ["dad", "girl", "dino", "fourth", "tia"], ["vanessa"]].filter(group => isHere(group[0]));

  const mats = room => [{ id: "mats", x: doorPlace(room.box).mats, y: doorPlace(room.box).you.y - 32, size: 45 }];

  function lessonStart() {
    return {
      groups: GROUPS(), came: [], free: 0, gave: -9, meche: 0, turned: 0,        // when they walk in, when the door is free again, when you gave a mat, when the camera turned
      move: { pose: "stand", since: -9 }, before: "stand", wobble: -9, tangle: -9,
      visit: 0, shy: 0, back: 0, last: 0, helper: null, taught: false, candles: 0,
      faces: News.newFaces("graduation").slice(0, 3)                             // who read about us, and came
    };
  }

  const lessonBeats = room => [
    { hand: "tap", times: room.my.groups.length, spots: mats, say: "Tap to hand out mats.",
      each: letIn,
      done: r => { while (r.my.came.length < r.my.groups.length) letIn(r); } },
    { slow: true, start(r) { this.seconds = Math.max(0.1, r.my.free - r.time); } },             // first everybody is in
    { who: "meche", say: "Not too slow, mi cielo.", start: r => { r.my.meche = Math.max(r.time, r.my.free); Sound.play("cheer"); } },
    { hand: "breathe", breaths: 1, week: true, say: "They are all looking at you. Deep breath.", start: r => { r.my.turned = r.how.week ? -9 : r.time; r.still = -LESSON.look; Sound.play("whoosh"); } },

    { hand: "lead", rings: LESSON.first, week: true, say: "Do a move. Wait for the back row.",
      each: (r, n) => newMove(r, r.you.pose, n === LESSON.wobbly),
      early: tangle, closed: gotIt, help: helperComes,
      done: r => { newMove(r, "stand"); helperGoes(r); } },

    { hand: "walk", showsHow: true, to: 1, seconds: 3.2, fastest: 0.6, soft: true, most: 30, say: "One is shy. Go sit by them and just breathe.", start: r => { r.my.visit = r.time; } },
    { hand: "breathe", breaths: 2, say: "Breathe with them.", done: r => { r.my.shy = r.time; Sound.play("join"); } },
    ...(isHere("margarita") ? [{ slow: true, say: "Look who's in the last row!", start: sheComes }] : []),

    { hand: "lead", rings: LESSON.again, say: "Lead three more moves.",
      start: goHome,
      each: (r, n) => newMove(r, r.you.pose, n === LESSON.wobbly),                 // she is in the last row now. The wobble gets there, too
      early: tangle, closed: gotIt, help: helperComes, done: helperGoes },
    { hand: "breathe", breaths: LESSON.breaths, week: true, say: "Breathe with the whole room.", start: r => newMove(r, "breathe") },
    { slow: true, seconds: 7, say: "All the candles are lit. You're ready.", start: lightTheLast }
  ].filter(beat => beat.week || !room.how.week);                                // week: in a week at the studio they are all here already, and you only teach

  // A mat for the next group. They come in one group after the other, however fast you tap, so everybody gets a cheer.
  function letIn(room) {
    const { my } = room, group = my.groups[my.came.length], when = Math.max(room.time, my.free);
    if (!group) return;
    my.gave = room.time;
    my.came.push(when);
    my.free = when + group.length * COMING.gap * doorPlace(room.box).size / doorPlace(room.box).speed + COMING.pause;
    room.laterInRoom(when - room.time, () => { if (!my.turned) Sound.play("cheer"); });
  }

  // Nobody touched? Then somebody does the move for you, and it still travels to the last row, wobble and all.
  function lessonStep(room) {
    if (room.together && room.beat.hand === "lead" && room.my.move.pose !== room.you.pose) newMove(room, room.you.pose, true);
  }

  function newMove(room, pose, wobbly) {
    room.my.before = room.my.move.pose;
    room.my.move = { pose, since: room.time };
    if (wobbly) room.my.wobble = room.time;
  }

  // You are still next to the shy one when she comes in, so you see her together. Then you go back to your place.
  function sheComes(room) {
    room.my.last = room.time;
    room.later(LESSON.comes, () => Sound.play("mat"));
    room.later(LESSON.waves, () => goHome(room));
  }
  function goHome(room) {
    if (room.my.back) return;                              // you are on your way already
    room.my.back = room.time;
    room.moved("stand");
  }

  // Is it hard to wait? Then a neighbor comes and does it next to you. After that she goes back to her mat.
  function helperComes(room) { const { helper } = room.my; if (!helper || helper.left) room.my.helper = { came: room.time, left: 0 }; }
  function helperGoes(room) { const { helper } = room.my; if (helper && !helper.left) helper.left = room.time; }

  // You went on too soon. The last row gets its arms mixed up, giggles, and starts again.
  function tangle(room) { room.my.tangle = room.my.move.since = room.time; Sound.play("boing"); }
  function gotIt() { Sound.play("chime"); }

  function lightTheLast(room) {
    room.my.taught = true;
    room.my.candles = room.time;
    for (let i = 0; i < CANDLES.all - CANDLES.lit; i++) room.later(0.4 + i * CANDLES.every, () => Sound.note("bell", i % 5, 0.3));
    room.later(1.4, () => Sound.play("cheer"));
  }

  // How far the camera has turned: 0 is the door, 1 is the whole class.
  function cameraTurn(room) {
    if (!room.my.turned) return 0;
    return calmMotion ? 1 : soft((room.time - room.my.turned) / 0.9);
  }

  function drawLesson(brush, room, t) {
    const turn = cameraTurn(room), { wide } = room.box;
    if (!room.my.painted) { room.my.painted = true; BACK_POSES.forEach(pose => backStrip(room, classPlace(room.box), pose)); if (!room.my.round) closerWall(room, classPlace(room.box)); }      // all at once, before you look
    if (turn < 1) {
      brush.save();
      brush.translate(-turn * wide, 0);
      // While the camera turns, the first picture stands still. That is a lot less work for a phone.
      if (turn > 0) room.painted(brush, "gradDoorEnd", pen => drawDoorSide(pen, room, room.time, true));
      else drawDoorSide(brush, room, t);
      brush.restore();
    }
    if (turn > 0) {
      brush.save();
      brush.translate((1 - turn) * wide, 0);
      drawClass(brush, room, t);
      brush.restore();
    }
  }

  // ---------- the door side ----------

  function drawDoorSide(brush, room, t, still) {
    const at = doorPlace(room.box), my = room.my;
    if (still) paintDoorSide(brush, room.box); else room.painted(brush, "gradDoor", paintDoorSide);
    drawCandles(brush, room, at, t);
    if (my.meche && room.time - my.meche > at.walk * 0.8) drawMat(brush, at.window, at.far + 6, at.size, matColor("meche"), (room.time - my.meche - at.walk * 0.8) * 2.5);

    my.groups.forEach((group, i) => { if (my.came[i]) drawGroup(brush, room, at, group, my.came[i], i, t); });
    if (my.meche) drawMeche(brush, room, at, t);

    drawPile(brush, at.mats, at.you.y - 8, at.size, my.groups.length - my.came.length);
    const fresh = room.time - my.gave < 0.7;
    drawPerson(brush, "you", fresh ? "handOut" : "stand", at.you.x, at.you.y, t, { size: at.you.size, flip: true });
    drawCheering(brush, room, at, t);
  }

  // A group comes through the door and walks on to the class, on the right.
  function drawGroup(brush, room, at, group, since, number, t) {
    const age = room.time - since, lane = number % 2 ? at.far : at.near, gap = COMING.gap * at.size;
    if (age < 0) return;                                   // they still wait at the door
    group.forEach((who, i) => {
      const gone = age - i * gap / at.speed, x = at.door + gone * at.speed;
      if (gone < 0 || x > room.box.right + 90) return;
      const small = ["xavier", "girl", "dino", "fourth"].includes(who), line = group.length > 2;
      brush.save();
      brush.globalAlpha = clamp(gone * 4);
      drawPerson(brush, who, line ? "walkHand" : "walk", x, lane, t + i * 0.3, { size: at.size, reach: i ? 1 : -1, holds: small || who === "vanessa" ? "" : "mat" });
      if (who === "vanessa") SMALL_MATS.forEach((color, k) => drawRoll(brush, x + (k * 34 - 6) * at.size, lane - (40 - k * 9) * at.size, 0.62 * at.size, color));
      brush.restore();
    });
    if (age < 1.4) drawConfetti(brush, at.door + 40, at.foot - 40, age, number);
  }

  // Doña Meche has her own mat, the green one. She knows where it goes.
  function drawMeche(brush, room, at, t) {
    if (room.time < room.my.meche) return;
    const part = clamp((room.time - room.my.meche) / at.walk), x = mix(at.door, at.window, part);
    drawPerson(brush, "meche", part < 1 ? "walk" : "talk", x, at.far, t, { size: at.size, holds: part < 0.8 ? "greenMat" : "" });
  }

  // Your classmates sit in front of us. Everybody who walks in gets a cheer.
  function drawCheering(brush, room, at, t) {
    const my = room.my, last = Math.max(0, ...[my.meche, ...my.came].filter(when => when <= room.time)), glad = last && room.time - last < 1.7;
    at.friends.forEach(([who, x], i) => {
      drawMat(brush, x, at.friendsY + 8, at.friendsSize, matOf(who), 1);
      drawPerson(brush, who, glad ? "cheer" : "stand", x, at.friendsY, t + i, { size: at.friendsSize, flip: x > room.box.middle });
    });
  }

  // ---------- the class ----------

  function drawClass(brush, room, t) {
    const at = roomPlace(room), my = room.my, back = at.rows[0], look = cameraNow(room, at);
    const slide = room.box.bottom - at.rows[1].y + 115 * at.rows[1].size;           // so far down the rows in front have to go, and nobody sees them any more
    brush.save();
    brush.translate(look.x, look.y);
    brush.scale(look.size, look.size);
    if (look.y + look.size * room.box.top > room.box.top) kit.box(brush, room.box.left, room.box.top - room.box.tall, room.box.wide, room.box.tall + 2, CEILING);
    room.painted(brush, "gradClass", wallBehind(room));
    if (look.visit > 1.2) drawCloserWall(brush, room, at);
    drawCandles(brush, room, at, t);
    drawRipple(brush, room, at);
    drawMat(brush, at.shy, back.y + 5, back.size, "#8fb8de", 1);
    if (my.last) drawMat(brush, at.last, back.y + 5, back.size, matColor("margarita"), (room.time - my.last - LESSON.comes) * 1.4);
    drawBackRow(brush, room, at, look, t);

    if (room.beat.hand === "breathe" && room.walked === 1 && !my.back) drawOneBreath(brush, at, roomBreath(room), look.size);

    // From the back to the front: the rows, and everybody who can walk between them.
    const rows = at.rows.slice(1).map(row => ({ y: row.y, paint: () => drawRow(brush, room, row, slide, t) }));
    const alone = castOf(room, at, t).map(one => ({ y: one.y, paint: () => drawLeaning(brush, one, t) }));
    for (const { paint } of [...rows, { y: at.you.y - 1, paint: () => drawWaitRing(brush, room, at) }, ...alone].sort((a, b) => a.y - b.y)) paint();
    if (my.round) drawRound(brush, room, t);

    drawRings(brush, room, at);
    if (my.taught && room.time - my.candles > 1.4) drawConfetti(brush, room.box.middle, at.foot, (room.time - my.candles - 1.4) * 0.5, 7, room.box.wide * 0.8);
    brush.restore();
    if (room.beat.hand === "walk") drawWish(brush, "Stay?", look.x + at.shy * look.size, Math.max(underWords(room.box) + WISH, look.y + (back.y - 84 * back.size) * look.size), t);      // letters never grow with the camera
  }

  // Where the strip with the words ends: two lines in a narrow window, one line in a wide one. A wish needs so much room above a head.
  const underWords = box => box.safe + (box.upright ? 62 : 10) / view.scale + (box.upright || box.wide * view.scale < 680 ? 2.6 : 1.3) * Math.max(24, 17 / view.scale) + 26;
  const WISH = 64;

  const sizeOf = who => ["xavier", "girl", "dino", "fourth"].includes(who) ? 0.62 : 1;
  const seatColor = who => ({ girl: SMALL_MATS[0], fourth: SMALL_MATS[1] })[who] || matOf(who);      // the two small mats

  // While you are with the shy one, the rows in front are away. So nobody stands in your way, and no heads line the edge of the picture.
  // 0: they are here, 1: they are gone. You are almost back in your place? Then they come back, too, and you never walk through anybody.
  function rowsAway({ time, my: { visit, back } }) {
    return visit ? soft((time - visit) / 0.9) * (back ? 1 - soft((time - back - LESSON.home + 0.4) / 0.9) : 1) : 0;
  }

  // One row on its mats. To go away it slides down and out of the picture. Somebody asked for less motion? Then it fades.
  function drawRow(brush, room, row, slide, t) {
    const away = rowsAway(room);
    if (away === 1) return;
    brush.save();
    if (calmMotion) brush.globalAlpha = 1 - away; else brush.translate(0, away * slide);
    if (room.my.round) for (const [who, x] of row.people) drawOnTheFloor(brush, room, who, x, row);
    for (const [who, x] of row.people) drawMat(brush, x, row.y + 5, row.size * (sizeOf(who) < 1 ? 0.7 : 1), seatColor(who), 1);
    for (const [who, x] of row.people) drawLeaning(brush, { who, x: insideTheRoom(room, who, x, row), y: row.y, size: row.size, lean: leanOf(room, row.away, who === "xavier" ? 2 : 1), ...poseIn(room, row.away, who) }, t);
    brush.restore();
  }

  // ---------- the camera ----------
  // size: how many times bigger everything is. x and y: how far the picture is pushed then.
  // visit: the same as size, but only for your walk to the shy one.

  const WHOLE_ROOM = { size: 1, x: 0, y: 0 };
  const between = (a, b, part) => ({ size: mix(a.size, b.size, part), x: mix(a.x, b.x, part), y: mix(a.y, b.y, part) });

  function cameraNow(room, at) {
    const part = visitPart(room), look = part ? between(WHOLE_ROOM, closeToYouTwo(room, at, wayNow(room)), part) : WHOLE_ROOM, last = lastRowPart(room);
    return { ...(last ? between(look, closeToLastRow(room, at), last) : look), visit: look.size };
  }

  // When you walk to the shy one, the camera comes along. Somebody asked for less motion? Then it waits, and is there when you sit.
  function visitPart(room) {
    const { visit, last, back } = room.my, over = last || back;
    if (!visit) return 0;
    if (calmMotion) return room.walked === 1 && !over ? 1 : 0;
    return soft((room.time - visit) / 0.9) * (over ? 1 - soft((room.time - over) / 0.9) : 1);
  }

  // When she comes in, we lean toward the last row. You go home? Then we lean back. Less motion? Then we are there at once.
  function lastRowPart(room) {
    const { last, back } = room.my;
    if (!last) return 0;
    if (calmMotion) return back ? 0 : 1;
    return soft((room.time - last) / 0.8) * (back ? 1 - soft((room.time - back) / 0.9) : 1);
  }

  // As close as it can be with all of this in the picture. left, right, top and bottom: what we want to see. free: from here down to there nothing covers it.
  function closeTo(box, { left, right, top, bottom }, free, most) {
    const size = Math.max(1, Math.min(most, box.wide * 0.94 / (right - left), (free[1] - free[0]) / (bottom - top)));
    const y = Math.max(box.bottom - size * box.bottom, free[0] - size * top, (free[0] + free[1]) / 2 - size * (top + bottom) / 2);
    return {
      size, x: Math.max(box.right - size * box.right, Math.min(box.left - size * box.left, box.middle - size * (left + right) / 2)),           // never past the end of the wall
      y: box.upright ? y : Math.min(box.top - size * box.top, y)                       // a tall window may look past the top: there is more ceiling. So people are in the middle, and not over a big empty floor
    };
  }
  const freeBelow = (box, top) => [top, box.bottom - (box.upright ? 60 : 16)];
  const youWide = size => (heroNow().noArms ? 70 : 56) * size;                  // from your middle to your side, with room for a ponytail. Xochi is wider than a person

  // The left end of the picture must not cut somebody of the back row in half. How far does the camera have to go to the side for that? As little as it can.
  function stepAside(room, at, look, see) {
    const { box } = room, { size } = look, edge = (box.left - look.x) / size, people = backPeople(room, at).map(([, x]) => x);
    const first = Math.max(box.left, see.right + 4 - box.wide / size), end = Math.min(see.left, box.right - box.wide / size);            // all we want to see stays in
    const space = x => Math.min(BODY * at.rows[0].size, ...people.map(one => Math.abs(one - x)));
    let best = edge;
    for (let x = first; x <= end; x += 1) {
      const better = space(x) - space(best);
      if (better > 0.01 || (better > -0.01 && Math.abs(x - edge) < Math.abs(best - edge))) best = x;
    }
    return (edge - best) * size;
  }
  const BODY = 30;                                                             // from the middle of a person to the side, with an elbow

  // You and the shy one, under the words and under the wish.
  function closeToYouTwo(room, at, way) {
    const { box } = room, back = at.rows[0], side = 46 * back.size;
    const most = (box.wide > box.tall ? LESSON.closestWide : LESSON.closest) * (heroNow().noArms ? 0.8 : 1), free = freeBelow(box, underWords(box) + WISH);
    const see = how => {
      const you = onTheWay(at, how), half = youWide(you.size);
      return { left: Math.min(at.shy - side, you.x - half), right: Math.max(at.shy + side, you.x + half), top: back.y - 84 * back.size, bottom: you.y + 12 * you.size };
    };
    const look = closeTo(box, see(way), free, most);
    return { ...look, x: look.x + soft(way) * stepAside(room, at, closeTo(box, see(1), free, most), see(1)) };          // a little more with every step, so the camera never jumps
  }

  // Her place in the last row, the shy one, and you next to them.
  function closeToLastRow(room, at) {
    const { box } = room, you = onTheWay(at, 1), back = at.rows[0], side = 46 * back.size;
    const see = { left: at.last - 60 * back.size, right: Math.max(at.shy + side, you.x + youWide(you.size)), top: back.y - 84 * back.size, bottom: you.y + 12 * you.size };
    const look = closeTo(box, see, freeBelow(box, underWords(box)), LESSON.lastRow);
    return { ...look, x: look.x + stepAside(room, at, look, see) };
  }

  // The wall behind the two of you, painted once more for the camera that comes close. So it is not blurry.
  function closerWall(room, at) {
    if (room.how.week) return;                             // then nobody walks to the last row, and the camera stays where it is
    const { box } = room, { size, x, y } = closeToYouTwo(room, at, 1);
    return { size, x, y, picture: room.strip("gradCloser", box.wide, box.tall, pen => { pen.translate(x - box.left, y - box.top); pen.scale(size, size); paintClassSide(pen, box); }) };
  }
  function drawCloserWall(brush, room, at) {
    const { size, x, y, picture } = closerWall(room, at), { box } = room;
    brush.drawImage(picture, (box.left - x) / size, (box.top - y) / size, box.wide / size, box.tall / size);
  }

  // ---------- who does what ----------

  // Everybody who moves on their own, with a pose and a place.
  function castOf(room, at, t) {
    const my = room.my, cast = [], back = at.rows[0];
    cast.push({ who: at.shyLook, x: at.shy, y: back.y, size: back.size, lean: my.shy ? leanOf(room, back.away) : 0, ...shyPose(room, back.away) });
    if (my.last) cast.push(lastRow(room, at, back));
    if (my.helper) cast.push(helperNow(room, at));
    if (room.beat.part !== "end") cast.push(youNow(room, at));      // at the end of a round you stand in front, on your mat (mats.js)
    return cast;
  }

  // Somebody walks in from the side, does what you do, and walks back again.
  function helperNow(room, at) {
    const { came, left } = room.my.helper, part = left ? 1 - soft((room.time - left) / 1.2) : soft((room.time - came) / 0.9);
    const one = { who: HELPER, x: mix(room.box.right + 80, at.helper, part), y: at.you.y - 26, size: at.you.size * 0.8 };
    return part < 1 ? { ...one, pose: "walk", flip: !left } : { ...one, ...poseIn(room, 0) };
  }

  // What a row does now: your move, a little later. The farther back, the later.
  function poseIn(room, away, who) {
    if (room.my.round) return roundPose(room, who);
    const my = room.my, clap = my.taught ? my.candles + (away === "she" ? 0.3 : 1.3) : 0;
    if (clap && room.time > clap) return { pose: away === "she" || Math.floor(room.time - clap) % 3 === 0 ? "clap" : "cheer" };
    const wave = copyWave(room, (away === "she" ? 2 : away) + 0.6, LESSON.wave, my.move);
    return wave.ring > 0 ? { pose: wave.pose, from: my.before, blend: wave.ring } : { pose: my.before };
  }

  // A wobble travels, too. Everybody does it, very proud. Xavier does it twice.
  function leanOf(room, away, times = 1) {
    const age = room.time - room.my.wobble - (away < 0 ? 0 : (away + 0.6) * LESSON.wave), long = 1.3;
    if (age < 0 || age > long * times) return 0;
    return Math.sin(age * 11) * 0.27 * (1 - (age % long) / long);
  }

  function shyPose(room, away) {
    if (room.my.shy) return poseIn(room, away);
    return { pose: room.beat.hand === "breathe" && room.my.move.since > 0 ? "breathe" : "sit" };
  }

  // Margarita comes in at the side, unrolls a mat and does what you do. She does not help.
  function lastRow(room, at, back) {
    const age = room.time - room.my.last, x = mix(room.box.left - 60, at.last, soft(age / LESSON.comes));
    if (age < LESSON.comes) return { who: "margarita", x, y: back.y, size: back.size, pose: "walk", holds: "mat" };
    return { who: "margarita", x: at.last, y: back.y, size: back.size, lean: leanOf(room, back.away), ...(age < LESSON.waves ? { pose: "wave" } : poseIn(room, room.my.taught ? "she" : back.away)) };
  }

  // How far you are on your way: 0 is in front of the class, 1 is next to the shy one.
  function wayNow(room) { return room.my.back ? 1 - soft((room.time - room.my.back) / LESSON.home) : room.walked; }

  // You go to the shy one, more to the side at first, so you never cover them. You stop one mat away.
  function onTheWay(at, way) {
    const back = at.rows[0];
    return { x: mix(at.you.x, at.beside, Math.sin(way * Math.PI / 2)), y: mix(at.you.y, back.y + 8, way), size: mix(at.you.size, back.size * YOU_THERE, way) };
  }
  const YOU_THERE = 1.05;                                  // you are a little bit closer to us than the shy one

  // Where you are, and what you do there.
  function youNow(room, at) {
    const my = room.my, way = wayNow(room), going = room.beat.hand === "walk", you = { who: "you", ...onTheWay(at, way), lean: leanOf(room, -1) };
    if (way === 1) return { ...you, ...nextToThem(room), flip: at.beside > (my.last ? at.last : at.shy) };                                     // you look at them, and then at her
    const pose = way > 0 ? (going && Math.abs(room.speed) < 0.03 ? "stand" : "walk") : my.taught && room.time > my.candles + 2.4 ? "cheer" : room.you.pose;
    return { ...you, pose, from: my.before, blend: clamp((room.time - my.move.since) * 4), flip: way > 0 && Boolean(my.back) };
  }

  // First you two just breathe. Somebody comes in? Then you get up, and you wave back.
  function nextToThem({ time, my }) {
    const age = time - my.last;
    if (!my.last) return { pose: "breathe" };
    return age < LESSON.comes ? { pose: "stand", from: "breathe", blend: clamp(age * 4) } : { pose: "wave", from: "stand", blend: clamp((age - LESSON.comes) * 4) };
  }

  function drawLeaning(brush, one, t) {
    const { who, pose, x, y, size, lean = 0, flip, from, blend = 1, holds } = one, person = whoIsHere(who);
    brush.save();
    brush.translate(x, y);
    brush.rotate(neverTips(person) ? 0 : lean);
    drawPerson(brush, person, pose, 0, 0, t + x, { size, flip, holds, ...(from && blend < 1 ? { from, blend } : {}) });
    brush.restore();
  }

  // The classmates at the very back are one small painted strip for each pose, so a phone has less to do.
  const BACK_POSES = ["stand", "reachUp", "turnOut", "foldDown", "breathe", "clap", "cheer", "tangle"];
  const backPeople = (room, at) => room.how.week ? weekRow(room.box) : [...at.strip, ...room.my.faces.slice(0, at.faces.length).map((look, i) => [look, at.faces[i]])];

  function backStrip(room, at, pose) {
    const row = at.rows[0], tall = 170 * row.size;
    return room.strip("gradBack " + pose, room.box.wide, tall, pen => backPeople(room, at).forEach(([who, x], i) => {
      const how = pose === "tangle" ? ["turnOut", "foldDown", "reachUp"][i % 3] : pose;
      drawLeaning(pen, { who, pose: how, x: x - room.box.left, y: tall - 12, size: row.size, lean: pose === "tangle" ? (i % 2 ? 0.16 : -0.14) : 0, flip: i % 2 === 1 }, 0);
    }));
  }

  function drawBackRow(brush, room, at, look, t) {
    const my = room.my, row = at.rows[0], age = room.time - my.tangle, mixed = age < 1.5 && my.move.since === my.tangle, now = poseIn(room, row.away);
    const picture = backStrip(room, at, mixed ? "tangle" : now.blend < 0.5 ? now.from : now.pose), tall = 170 * row.size;
    const shake = calmMotion ? 0 : mixed ? Math.sin(age * 30) * 3 : leanOf(room, row.away) * 40;
    if (look.size < 1.05) brush.drawImage(picture, room.box.left + shake, row.y - tall + 12, room.box.wide, tall);
    else for (const [who, x] of backPeople(room, at)) {                              // the camera is close: then the few you see are painted fresh, so they are sharp
      const inPicture = look.x + x * look.size;
      if (inPicture > room.box.left - 60 * look.size && inPicture < room.box.right + 60 * look.size) drawLeaning(brush, { who, x, y: row.y, size: row.size, lean: leanOf(room, row.away), ...now }, t);
    }
    if (mixed) backPeople(room, at).forEach(([, x], i) => drawGiggle(brush, x, row.y - 105 * row.size, age, i));
  }

  // Ha ha! Three little lines over a giggling head.
  function drawGiggle(brush, x, y, age, number) {
    const up = Math.abs(Math.sin(age * 9 + number)) * 6;
    for (const side of [-1, 0, 1]) kit.line(brush, x + side * 9, y - 6 - up, x + side * 15, y - 17 - up, 3.4, INK);
  }

  // ---------- rings, wishes and the wave on the floor ----------

  function drawRings(brush, room, at) {
    const my = room.my, air = roomBreath(room);
    if (room.beat.hand !== "breathe" || room.time - my.turned < 1 || (room.walked && !my.back)) return;
    if (my.back) for (const row of at.rows) for (const [who, x] of row.people) if (who !== "margarita" || my.last) drawBreathRing(brush, x, row.y, row.size * sizeOf(who), air);
    drawBreathRing(brush, at.you.x, at.you.y, at.you.size * 1.1, air);
  }

  // The two of you breathe together, so there is one ring behind both.
  function drawOneBreath(brush, at, air, close) {
    const { y, size } = at.rows[0], side = Math.sign(at.beside - at.shy), from = at.shy - side * 36 * size, to = at.beside + side * (heroNow().noArms ? 60 : 36) * size;
    const x = (from + to) / 2, round = Math.abs(to - from) / 2 + air * 14 * size;
    kit.glow(brush, x, y - 34 * size, round * 1.3, "255, 226, 150", 0.35 + air * 0.5);
    brush.beginPath();
    brush.arc(x, y - 34 * size, round, 0, Math.PI * 2);
    brush.lineWidth = 7 / close;
    brush.strokeStyle = "rgba(255, 246, 214, 0.9)";
    brush.stroke();
  }

  // The big ring around you closes while your move is on its way. Closed: the last row has it, and you can go on.
  function drawWaitRing(brush, room, at) {
    if (room.beat.hand !== "lead" || room.ring < 0.02) return;
    const { x, y, size } = at.you, middle = y - 56 * size, round = 60 * size;
    brush.beginPath();
    brush.arc(x, middle, round, 0, Math.PI * 2);
    brush.lineWidth = 9;
    brush.strokeStyle = "rgba(255, 246, 214, 0.5)";
    brush.stroke();
    drawRing(brush, x, middle, round, room.ring);
  }

  // A soft ring around somebody who breathes. It gets bigger when the air comes in.
  function drawBreathRing(brush, x, y, size, air) {
    brush.beginPath();
    brush.arc(x, y - 42 * size, (32 + air * 18) * size, 0, Math.PI * 2);
    brush.lineWidth = 6;
    brush.strokeStyle = "rgba(255, 246, 214, 0.8)";
    brush.stroke();
  }

  // Your move runs over the floor to the last row. You can see where it is.
  function drawRipple(brush, room, at) {
    const part = (room.time - room.my.move.since) / (LESSON.wave * 2.6), back = at.rows[0].y;
    if (room.beat.hand !== "lead" || !room.ring || part > 1) return;
    const y = mix(at.you.y - 30, back, part), half = mix(120, room.box.wide * 0.5, part);
    brush.save();
    brush.globalAlpha = 0.75 * (1 - part * 0.6);
    brush.strokeStyle = GOLD;
    brush.lineWidth = 9 - part * 4;
    brush.lineCap = "round";
    brush.beginPath();
    brush.ellipse(room.box.middle, y + 26, half, 26, 0, Math.PI * 1.12, Math.PI * 1.88);
    brush.stroke();
    brush.restore();
  }


  // ==========================================================
  //  3. WHO STANDS WHERE
  //  We ask every time, because a phone can turn. y is the floor
  //  between somebody's feet, foot is where the wall ends.
  // ==========================================================

  // What size of window is this? up: a phone held upright, wide: a phone on its side, low: a very small phone on its side, else a tablet.
  const kindOf = box => box.upright ? "up" : box.wide > 1000 ? "wide" : view.scale < 1 ? "low" : "tablet";

  // You and your classmates stand low in the picture, so nobody hides the people who walk in.
  const DOOR_SIDE = {
    up:     { foot: 290, door: 105, tall: 262, size: 1.4,  far: 334, near: 392, youY: 566, youSize: 1.6,  friends: [0.17, 0.5, 0.83], friendsUp: 50, friendsSize: 1.5 },
    wide:   { foot: 318, door: 130, tall: 150, size: 1.1,  far: 344, near: 376, youY: 526, youSize: 1.3,  friends: [0.1, 0.62, 0.84], friendsUp: 14, friendsSize: 1.25 },
    low:    { foot: 318, door: 100, tall: 150, size: 1.05, far: 342, near: 372, youY: 526, youSize: 1.25, friends: [0.1, 0.6, 0.86],  friendsUp: 14, friendsSize: 1.2 },
    tablet: { foot: 308, door: 100, tall: 172, size: 1.05, far: 334, near: 366, youY: 526, youSize: 1.25, friends: [0.1, 0.6, 0.86],  friendsUp: 14, friendsSize: 1.25 }
  };
  function doorPlace(box) {
    const at = DOOR_SIDE[kindOf(box)], speed = Math.max(260, box.wide / 3.4), shelf = at.foot - at.tall - 22, window = windowOf(box, { ...at, shelf }).x;
    return {
      ...at, door: box.left + at.door, window, shelf, speed, walk: (window - box.left - at.door) / speed,
      mats: box.left + box.wide * (box.upright ? 0.2 : 0.25), you: { x: box.left + box.wide * (box.upright ? 0.43 : 0.36), y: at.youY, size: at.youSize },
      friends: at.friends.map((part, i) => ["mate" + [2, 4, 3][i], box.left + box.wide * part]), friendsY: box.bottom - at.friendsUp
    };
  }

  // The rows, from the back to the front. The number is how far across the room somebody stands: 0 is left, 1 is right.
  // away: how many rows away from you that is, so your move gets there later.
  const BACK = { mate1: 0.05, mate3: 0.165, mate4: 0.29, mate5: 0.53 };            // between the last two is a place for one more mat
  const LAST_MAT = 0.43;
  const NEW_FACES = [0.36, 0.228, 0.107];                                        // people who read about us, and came
  const BACK_UP = { mate1: 0.045, mate4: 0.115, mate3: 0.185, mate5: 0.535 }, NEW_FACES_UP = [0.25];      // an upright phone is narrow: one of them has room there, and nobody covers the last mat
  const SHY = People.make(5743, "yoga"), HELPER = People.make(5751, "yoga");             // the shy one, and somebody who shows you how

  const TWO_ROWS = [
    { away: 1, people: { mate2: 0.105, dad: 0.235, dino: 0.36, tia: 0.49, meche: 0.66 } },
    { away: 0, people: { beto: 0.165, xavier: 0.3, girl: 0.425, fourth: 0.57, vanessa: 0.76 } }
  ];
  // An upright phone is narrow and tall, so there are three rows, and two kids are right next to you.
  const THREE_ROWS = [
    { away: 1.3, people: { mate2: 0.12, dad: 0.32, tia: 0.52, meche: 0.74 } },
    { away: 0.6, people: { beto: 0.14, girl: 0.35, dino: 0.51, vanessa: 0.72 } },
    { away: 0, people: { xavier: 0.14, fourth: 0.8 } }
  ];
  // On its side a phone has room for one long row: half of it left of you, half of it on the right.
  const ONE_ROW = [
    { away: 0, people: { beto: 0.07, xavier: 0.136, girl: 0.202, fourth: 0.26, vanessa: 0.34, mate2: 0.642, dad: 0.722, dino: 0.79, tia: 0.85, meche: 0.954 } }
  ];

  // shelf: how high over the end of the wall the candles stand. They have to stay clear of the words and of the Pause button.
  // back and rows: [where the floor is, how big]. On an upright phone the floor is a part of the way from the wall to the bottom.
  // shy: the place by the window. side: where you sit down next to them, 1 is on the right and -1 on the left.
  const CLASS_SIDE = {
    up:     { foot: 74,  shelf: 108, back: [124, 1.08], rows: [[0.26, 1.32], [0.515, 1.66], [0.735, 2]], who: THREE_ROWS, youUp: 78, youSize: 2.1, helper: 175, shy: 0.69,  side: 1 },
    wide:   { foot: 250, shelf: 104, back: [290, 0.92], rows: [[430, 1.08]],                             who: ONE_ROW,    youUp: 10, youSize: 1.42, helper: 112, shy: 0.875, side: -1 },
    low:    { foot: 230, shelf: 84,  back: [254, 0.62], rows: [[319, 0.75], [396, 0.88]],                who: TWO_ROWS,   youUp: 12, youSize: 1.2,  helper: 130, shy: 0.82,  side: -1 },
    tablet: { foot: 198, shelf: 84,  back: [224, 0.64], rows: [[295, 0.78], [381, 0.93]],                who: TWO_ROWS,   youUp: 12, youSize: 1.25, helper: 130, shy: 0.79,  side: -1 }
  };
  function classPlace(box) {
    const kind = kindOf(box), at = CLASS_SIDE[kind], across = part => box.left + box.wide * part, down = y => y < 1 ? at.foot + (box.bottom - at.foot) * y : y;
    const row = ([y, size], away, people) => ({ y: down(y), size, away, people: Object.entries(people).filter(([who]) => isHere(who) || who === CHAIR_MAT && hasGuests()).map(([who, part]) => [who, across(part)]) });
    const back = row(at.back, 2, { margarita: LAST_MAT }), rows = [back, ...at.who.map((one, i) => row(at.rows[i], one.away, one.people))], you = { x: box.middle, y: box.bottom - at.youUp, size: at.youSize };
    // Two mats and you need room up to the wall. Xochi is wide, so then the shy one sits a bit farther in.
    const gap = (heroNow().noArms ? 108 : 92) * back.size, shy = at.side < 0 ? across(at.shy) : Math.min(across(at.shy), box.right - 8 - youWide(back.size * YOU_THERE) - gap);
    return {
      foot: at.foot, shelf: at.foot - at.shelf, rows, you, shy, beside: shy + at.side * gap, shyLook: SHY,
      strip: Object.entries(kind === "up" ? BACK_UP : BACK).map(([who, part]) => [who, across(part)]), faces: (kind === "up" ? NEW_FACES_UP : NEW_FACES).map(across), helper: box.middle + at.helper, last: across(LAST_MAT)
    };
  }


  // ==========================================================
  //  4. THE ROOM ITSELF
  //  It is the same studio as in every room, late in the day.
  // ==========================================================

  // paintStudio paints a small wall for one row. We have three rows, so we give it a box with a lower or a higher wall, and paint the rest.
  // The window always fits under the shelf with the candles.
  function wallBox(box, at) {
    const { floor } = studioPlaces(box), part = (floor - box.top) / box.tall, top = at.foot - (at.foot - at.shelf - 14) / 0.62, tall = (at.foot - top) / part;
    return { ...box, top, tall, bottom: top + tall };
  }
  const windowOf = (box, at) => studioPlaces(wallBox(box, at)).window;

  function paintRoom(pen, box, at) {
    const small = wallBox(box, at), { roof, floor } = studioPlaces(small), deep = small.bottom - floor;
    paintStudio(pen, small);
    if (roof - box.top > 40) { kit.box(pen, box.left, box.top, box.wide, roof - box.top, "#d3dbe1"); paintArches(pen, box, roof); }
    if (small.bottom < box.bottom) {                       // more floor, with the same lines
      kit.box(pen, box.left, small.bottom, box.wide, box.bottom - small.bottom, "#a2abb4");
      const x = (i, y) => box.middle + i * box.wide * (0.09 + 0.15 * (y - floor) / deep);
      for (let i = -7; i <= 7; i++) kit.line(pen, x(i, small.bottom), small.bottom, x(i, box.bottom), box.bottom, 2, "rgba(84, 96, 112, 0.16)");
    }
    kit.box(pen, box.left, box.top, box.wide, box.tall, EVENING);
  }

  function paintDoorSide(pen, box) {
    const at = doorPlace(box);
    paintRoom(pen, box, at);
    paintDoor(pen, at);
    paintShelf(pen, box, at);
  }

  function paintClassSide(pen, box) {
    const at = classPlace(box);
    paintRoom(pen, box, at);
    paintShelf(pen, box, at);
  }

  // A shelf all along the wall. The candles of your training stand on it.
  function paintShelf(pen, box, at) {
    kit.inked(pen, () => kit.roundBox(pen, box.left - 20, at.shelf, box.wide + 40, 10, 3), "#c98e5c", 4, INK);
    kit.box(pen, box.left, at.shelf + 2, box.wide, 2.6, "#f0c48f");
  }

  // The door stands wide open. A rolled mat holds it, and the evening looks in.
  function paintDoor(pen, at) {
    const wide = 150 * at.size / 1.4, left = at.door - wide / 2, top = at.foot - at.tall;
    kit.toy(pen, () => kit.roundBox(pen, left, top, wide, at.tall, 6), "#f6b27a", 6, INK, () => {
      kit.box(pen, left, top, wide, at.tall * 0.3, "#f39a7a");
      kit.box(pen, left, top + at.tall * 0.42, wide * 0.6, at.tall * 0.5, "#b4513c");                                          // the house across the street
      kit.box(pen, left + wide * 0.6, top + at.tall * 0.52, wide * 0.5, at.tall * 0.4, "#d3a15f");
      for (const [x, y] of [[0.1, 0.5], [0.36, 0.5], [0.7, 0.6]]) kit.box(pen, left + wide * x, top + at.tall * y, wide * 0.15, at.tall * 0.13, "#ffe6a0");
      kit.box(pen, left, at.foot - at.tall * 0.09, wide, at.tall * 0.1, "#c9b7ae");
    });
    kit.toy(pen, () => kit.polygon(pen, [left, top, left - 34, top + 16, left - 34, at.foot + 22, left, at.foot]), "#fff6e6", 5, INK, () => kit.box(pen, left - 26, top + 40, 16, at.tall * 0.4, "#f8c79a"));
    drawRoll(pen, left - 22, at.foot + 20, 0.9 * at.size, "#17b890");                                                           // Vanessa's trick: a mat holds the door
  }

  // ---------- a week at the studio ----------

  // Then your class is at Mural Park, so the brick room of the last chapter stands behind you.
  // That room has less floor than this one. So we cut its picture in three: ceiling, wall and floor.
  // The wall keeps its shape. Ceiling and floor get as long as we need them.
  // foot: where the wall ends. high: how high it is, in steps.
  function paintWeekWall(pen, box, foot, high) {
    const { paint, places } = CHAPTERS.nextpage.loft, real = places(box), size = high / (real.foot - real.roof);      // 0.5 is half as big as in the last chapter
    const wide = box.wide / size, loft = { ...box, left: 0, middle: wide / 2, right: wide, wide, top: 0, bottom: box.tall };
    const { roof, foot: end } = places(loft), beam = roof - 8, doors = end + 30;                                       // the wall goes from the beam down to where the open doors end
    const top = foot - (end - beam) * size, low = foot + (doors - end) * size;
    const piece = (from, to, y, down) => {                 // this much of the loft, from y down to there
      if (down <= y) return;
      pen.save();
      pen.beginPath();
      pen.rect(box.left, y, box.wide, down - y + 1);
      pen.clip();
      pen.translate(box.left, y);
      pen.scale(size, (down - y) / (to - from));
      pen.translate(0, -from);
      paint(pen, loft);
      pen.restore();
    };
    piece(0, beam, box.top, top);                          // the ceiling
    piece(doors, box.tall, low, box.bottom);               // the floor
    piece(beam, doors, top, low);                          // the wall comes last, so its edges are clean
    shadeFloor(pen, box, foot);
    const { dusk } = Rooms.now().how;                      // a class in the evening? weekdoors.js says in which color
    if (dusk) kit.box(pen, box.left, box.top, box.wide, box.tall, dusk);
  }

  // The floor of the loft is very light. In front it gets a bit darker, so you can see the rings and the light on it.
  function shadeFloor(pen, box, foot) {
    const shade = pen.createLinearGradient(0, foot, 0, box.bottom);
    shade.addColorStop(0, "rgba(84, 44, 48, 0)");
    shade.addColorStop(0.16, "rgba(84, 44, 48, 0.2)");
    pen.fillStyle = shade;
    pen.fillRect(box.left, foot, box.wide, box.bottom - foot);
  }

  const WEEK_WALL = { up: 200, wide: 190, low: 170, tablet: 150 };                 // how high the wall is, for each window
  // The last row. At Mural Park everybody has a mat, so they need a bit more room. Nobody stands behind somebody of the next row.
  const WEEK_ROW = { up: [0.08, 0.23, 0.38, 0.53], side: [0.17, 0.3, 0.425, 0.575] };
  const weekRow = box => WEEK_ROW[box.upright ? "up" : "side"].map((part, i) => ["mate" + [1, 4, 3, 5][i], box.left + box.wide * part]);

  function paintWeekSide(pen, box) {
    const { foot, rows: [back] } = classPlace(box);
    paintWeekWall(pen, box, foot, WEEK_WALL[kindOf(box)]);
    for (const [who, x] of weekRow(box)) drawMat(pen, x, back.y + 5, back.size, matOf(who), 1);
  }
  const wallBehind = room => room.how.week ? paintWeekSide : paintClassSide;

  // The people who came to your class stand in this room, too. weekdoors.js hands them over: how.guests is a list of looks.
  // They get the mats of everybody who has no name in the story, first the ones close to you, then the last row.
  const FOR_GUESTS = ["mate2", "dad", "tia", "mate4", "mate1", "mate3", "mate5", SHY];
  const CLOSE_MATS = 3;                                    // so many of them are in the rows in front. In a round these people can be mixed up and lean over
  // A wheelchair must not tip. So whoever comes in one gets Vanessa's mat: it is close to you, and in a round nobody on it is ever mixed up.
  const CHAIR_MAT = "vanessa";
  const ALL_MATS = [CHAIR_MAT, ...FOR_GUESTS];
  const ONE_MORE = People.make(5757, "yoga", "shoes");     // comes when all the others are guests already, so no mat stays empty
  const hasGuests = () => Boolean(Rooms.now() && Rooms.now().how.guests);
  const neverTips = person => Boolean(Rooms.now() && Rooms.now().how.week) && onWheels(person);

  // Who is on these mats today? First the guests. Is a mat left over? Then somebody who is always here, but nobody is here twice.
  function giveMats(guests) {
    const isGuest = who => guests.some(one => one.number === lookOf(who).number);
    const always = [...FOR_GUESTS, ONE_MORE].filter(who => !isGuest(who)).sort((a, b) => onWheels(b) - onWheels(a));      // somebody on wheels always comes, too
    const all = [...guests, ...always].slice(0, ALL_MATS.length), feet = all.filter(who => !onWheels(who)), [inFront, ...others] = all.filter(who => onWheels(who));
    return [inFront, ...feet.slice(0, CLOSE_MATS), ...others, ...feet.slice(CLOSE_MATS)];
  }

  // Who stands on the mat of this person? Without guests it is always the same one.
  function whoIsHere(who) {
    const room = Rooms.now(), mat = ALL_MATS.indexOf(who);
    if (!hasGuests() || mat < 0) return who;
    room.my.onMats = room.my.onMats || giveMats(room.how.guests);
    return room.my.onMats[mat];
  }

  // ---------- candles ----------

  // Twenty candles. Each one is ten hours of training.
  function drawCandles(brush, room, at, t) {
    if (room.how.week) return;                             // they stand on the shelf of the old studio
    const { left, wide } = room.box, gap = wide / (CANDLES.all + 0.6), size = Math.min(1.25, gap / 27);
    const lit = CANDLES.lit + (room.my.candles ? Math.floor((room.time - room.my.candles - 0.4) / CANDLES.every) + 1 : 0);
    const pale = room.my.round && !room.box.upright;       // in a wide picture the friend and the words of the round are in front of the candles. So they are pale
    brush.save();
    for (let i = 0; i < CANDLES.all; i++) {
      const x = left + gap * (i + 0.8), fresh = i >= CANDLES.lit && i === lit - 1 ? 1.5 : 1;
      if (pale) hideBehind(brush, x, at.shelf, size, i);
      drawCandle(brush, x, at.shelf, size, i < lit, t, i, fresh);
    }
    brush.restore();
  }
  // A pale candle is painted with thin color. So first we hide what is behind it, or the roof shines through.
  function hideBehind(brush, x, y, size, number) {
    const tall = candleTall(number) * size, wide = 11 * size;
    brush.globalAlpha = 1;
    kit.box(brush, x - wide / 2, y - tall, wide, tall, CEILING);
    brush.globalAlpha = 0.4;
  }
  const candleTall = number => 15 + kit.hash(number, 811) * 8;

  function drawCandle(brush, x, y, size, lit, t, number, fresh = 1) {
    const tall = candleTall(number) * size, wide = 11 * size, flick = calmMotion ? 0 : Math.sin(t * 7 + number * 2.1);
    if (lit) kit.glow(brush, x, y - tall - 7 * size, 30 * size * fresh, "255, 206, 92", 0.8 + flick * 0.08);
    kit.inked(brush, () => kit.roundBox(brush, x - wide / 2, y - tall, wide, tall, 2.5), lit ? "#ffe07a" : "#efe0d6", 3, INK);
    kit.box(brush, x + wide * 0.12, y - tall + 3, wide * 0.24, tall - 5, "rgba(43, 18, 48, 0.16)");
    kit.line(brush, x, y - tall, x, y - tall - 5 * size, 2, INK);
    if (!lit) return;
    const top = y - tall - 3 * size, high = (13 + flick * 1.6) * size * fresh;
    brush.beginPath();
    brush.moveTo(x, top - high);
    brush.bezierCurveTo(x + 6 * size, top - high * 0.4, x + 4 * size, top, x, top);
    brush.bezierCurveTo(x - 4 * size, top, x - 6 * size, top - high * 0.4, x, top - high);
    brush.fillStyle = "#fff7c4";
    brush.fill();
    brush.lineWidth = 2.6;
    brush.strokeStyle = "#e8862a";
    brush.stroke();
  }

  // ---------- mats ----------

  // A mat on the floor. open goes from 0 (rolled up) to 1 (flat).
  function drawMat(brush, x, y, size, color, open) {
    const k = clamp(open), left = x - 40 * size, right = left + 80 * size * k;
    if (k < 0.05) return;
    kit.inked(brush, () => kit.polygon(brush, [left + 6 * size, y - 7 * size, right - 2 * size * k, y - 7 * size, right + 6 * size * k, y + 7 * size, left - 6 * size, y + 7 * size]), color, 3.6, INK);
    kit.line(brush, left + 9 * size, y - 3.6 * size, right - 4 * size, y - 3.6 * size, 2, "rgba(255, 255, 255, 0.4)");
    if (k < 1) kit.inked(brush, () => kit.circle(brush, right, y - 5 * size, 11 * size * (1.2 - k)), color, 3.6, INK);
  }

  // A rolled mat, lying on its side.
  function drawRoll(brush, x, y, size, color, tie = CREAM) {
    kit.inked(brush, () => kit.roundBox(brush, x - 26 * size, y - 20 * size, 48 * size, 20 * size, 9 * size), color, 3.6, INK);
    kit.inked(brush, () => kit.circle(brush, x + 20 * size, y - 10 * size, 10 * size), kit.lighter(color, 0.25), 3.6, INK);
    brush.beginPath();
    brush.arc(x + 20 * size, y - 10 * size, 4.5 * size, 0.4, 5.2);
    brush.lineWidth = 2.2;
    brush.strokeStyle = INK;
    brush.stroke();
    kit.box(brush, x - 9 * size, y - 19 * size, 6 * size, 18 * size, tie);
  }

  // The mats you hand out. One less for each group.
  function drawPile(brush, x, y, size, left) {
    const colors = ["#4c86c6", "#e4572e", "#7a5bb0", "#f2b134"], spots = [[0, 0], [-30, 0], [30, 0], [-14, -19]];
    for (let i = 0; i < Math.min(4, left + 1); i++) drawRoll(brush, x + spots[i][0] * size, y + spots[i][1] * size, 0.95 * size, colors[i]);
  }

  // Little bits of paper that fly up and fall down. age is in seconds.
  function drawConfetti(brush, x, y, age, number, wide = 120) {
    if (age > 1.4 || calmMotion) return;
    for (let i = 0; i < 16; i++) {
      const dx = (kit.hash(i, number + 40) - 0.5) * wide * (0.4 + age), up = (90 + kit.hash(i, number + 60) * 120) * age - 170 * age * age;
      kit.box(brush, x + dx, y - up, 7, 7, CONFETTI[i % 4]);
    }
  }


  // ==========================================================
  //  5. AT THE BELL
  //  A cream paper with a gold star, and your name on it.
  // ==========================================================

  const COHORT = [6101, 6102, 6103, 6104, 6105, 6106].map(number => People.make(number, "fancy"));
  const giver = () => isHere("margarita") ? "margarita" : "vero";

  // Everything here is counted in sizes: a grown-up is 100 sizes tall, and her hand is 32 in front of her when she holds something out.
  function paperPlace(box) {
    const floor = box.upright ? 640 : 462, size = box.upright ? 2.45 : 2, half = 49 * size, high = box.upright ? 310 : 326;
    return {
      floor, size, you: box.middle - half, her: box.middle + half,
      sheet: { x: box.middle, y: high, wide: Math.min(560, box.wide - 60) },                      // big, to write on
      given: { x: box.middle, y: floor - 55 * size, wide: 44 * size },                             // between her hand and yours
      five: { x: box.middle, y: floor - 78 * size }
    };
  }
  const CLOSER = { after: 14, five: 26, hug: 27, hugWide: 15 };        // how many sizes the two of you come closer. hugWide: for a hero without arms, like Xochi
  const FRIEND_AT = [0.16, 0.5, 0.86], FRIEND_HUGS = [72, 57, 42], FRIEND_UP = [0, 17, 0];        // your class: where they stand, how close they come for the hug, and who stands farther back

  const paperBeats = [
    { say: "A paper with a gold star. It says: you can teach.", start: () => Sound.play("paper") },
    { hand: "gradSign", say: "Sign it. It's yours.", start: r => { r.my.big = r.time + 0.001; r.my.since = r.time; }, done: keepSignature },
    { hand: "tap", say: "Tap for a high five.", spots: r => r.time - r.my.signed < 0.5 ? [] : [{ id: "five", ...paperPlace(r.box).five, size: 62 }], done: r => { r.my.five = r.time; Sound.play("power"); } },
    { slow: true, seconds: 5.5, say: "Here. This light is yours now.", start: r => r.later(0.9, () => Sound.play("chime")) },
    // Xochi said it at the bell: one more hug. Okay, ten more. So here nobody has to say anything.
    { slow: true, seconds: 6, start: r => { r.my.hug = r.time; Sound.play("hug"); r.later(2, () => Sound.play("cheer")); } }
  ];

  function drawPaperRoom(brush, room, t) {
    const at = paperPlace(room.box), my = room.my, now = bellNow(room, at, t);
    room.painted(brush, "gradPaper", paintPaperRoom);
    drawFriends(brush, room, at, t);
    if (my.hug) drawTheHug(brush, room, at, now, t);
    else {
      // The paper is under the hands that hold it. Only while it flies and while you write, it is in front of everybody.
      const held = !my.big ? at.given : now.small === 1 ? now.kept : null, paper = () => { if (held) drawPaper(brush, held.x, held.y, held.wide, inkOf(my)); };
      if (!heroNow().noArms) paper();
      drawGiver(brush, room, at, now, t);
      drawYouAtBell(brush, at, now, t);
      if (heroNow().noArms) paper();
      if (!held) drawBigPaper(brush, room, at, now, t);
    }
    if (my.five) drawHighFive(brush, at.five, t - my.five);
    if (my.five) drawFlyingLight(brush, room, at, now, t);
  }

  const inkOf = my => my.ink.length ? my.ink : my.old;

  // It comes to you, big enough to write on, and then it goes to your side.
  function drawBigPaper(brush, room, at, { big, small, kept }, t) {
    const { left, top, wide, tall } = room.box, from = big < 1 ? at.given : at.sheet, to = big < 1 ? at.sheet : kept, part = big < 1 ? big : small;
    brush.globalAlpha = 0.45 * big * (1 - small) * (1 - 0.6 * almostDone(room));
    kit.box(brush, left, top, wide, tall, "#2a1433");
    brush.globalAlpha = 1;
    drawPaper(brush, mix(from.x, to.x, part), mix(from.y, to.y, part), mix(from.wide, to.wide, part), inkOf(room.my));
    if (room.beat.hand !== "gradSign") return;
    drawStarRing(brush, room, at);
    drawPencil(brush, room, at, t);
  }

  // A name is there? Then a ring lies around the star, and a tap on it means: I am done.
  // You stopped writing? Then the ring fills up. Full means: it counts. Do you write on? Then it is empty again.
  function drawStarRing(brush, room, { sheet }) {
    if (room.my.ink.length <= SIGN.enough) return;
    const one = sheet.wide / 560, x = sheet.x + STAR.x * one, y = sheet.y + STAR.y * one, full = resting(room);
    brush.beginPath();
    brush.arc(x, y, STAR.size * one, 0, Math.PI * 2);
    brush.lineWidth = 8 * one;
    brush.strokeStyle = "rgba(224, 160, 44, 0.35)";
    brush.stroke();
    if (full > 0.02) drawRing(brush, x, y, STAR.size * one, full);
  }

  // How long you have not been writing: 0 is a moment ago, 1 is long enough, and your name counts.
  function resting({ my, time }) { return my.ink.length && !my.pen && !my.toWrite.length ? clamp((time - my.since - 0.3) / (SIGN.pause - 0.3)) : 0; }

  // Where the two of you are now, and what you do.
  function bellNow(room, at, t) {
    const { my } = room, { size } = at, since = when => when ? t - when : -1, five = since(my.five), hug = soft(since(my.hug) / 0.8);
    const meet = five < 0 ? 0 : soft(five / 0.15) * (1 - soft((five - 0.55) / 0.5));                      // your two hands touch, and let go again
    const near = mix(CLOSER.after * soft(since(my.signed) / 0.9) + (CLOSER.five - CLOSER.after) * meet, heroNow().noArms ? CLOSER.hugWide : CLOSER.hug, hug) * size, you = at.you + near, her = at.her - near;
    return {
      you, her, meet, hug, big: soft(since(my.big) / 0.5), small: soft(since(my.signed) / 0.7),
      kept: { x: you - 25 * size, y: at.floor - 24 * size, wide: 38 * size },                              // at your side, under your hand
      yourPose: my.hug ? "hug" : my.signed ? "liftLight" : my.big ? "stand" : "handOut", yourBlend: my.hug ? hug : my.signed ? since(my.signed) * 3 : my.big ? 1 : (t - 1) * 3,
      herPose: my.hug ? "hug" : five > 1 ? "clap" : my.signed ? "liftLight" : my.big ? "stand" : "handOut", herBlend: my.hug ? hug : five > 1 ? (five - 1) * 4 : my.signed ? since(my.signed) * 3 : 1
    };
  }

  // The last second before the paper counts as done, the room gets brighter again. Do you want to write more? Just go on.
  function almostDone({ my, time }) { return my.ink.length && !my.pen && !my.toWrite.length ? soft((time - my.since - SIGN.pause + 1.4) / 1.4) : 0; }

  // Your hand is up. For the high five it goes to the place where the two hands meet, and for the hug all the way around the other one.
  function handNow(who, x, at, { meet, hug }, flip) {
    const { size, floor, five } = at, rest = handSpot(who, "liftLight", x, floor, { size, flip }), around = { x: x + (flip ? -40 : 40) * size, y: floor - 38 * size };
    return { x: mix(mix(rest.x, five.x, meet), around.x, hug), y: mix(mix(rest.y, five.y, meet), around.y, hug) };
  }

  function drawYouAtBell(brush, at, now, t) {
    const hand = ["liftLight", "hug"].includes(now.yourPose) ? handNow("you", now.you, at, now, false) : undefined;
    drawPerson(brush, "you", now.yourPose, now.you, at.floor + 4, t + 0.4, { size: at.size, from: now.yourPose === "hug" ? "liftLight" : "stand", blend: clamp(now.yourBlend), hand, face: now.hug > 0.6 ? "closed" : "" });
  }

  // Two big founders cost a small phone a lot of work. While she only stands there, she is one painted picture that breathes.
  function drawGiver(brush, room, at, now, t) {
    const pose = now.herPose, x = now.her;
    if (pose !== "stand" && pose !== "handOut") {
      const hand = pose === "clap" ? undefined : handNow(giver(), x, at, now, true);
      return drawPerson(brush, giver(), pose, x, at.floor, t, { size: at.size, flip: true, from: pose === "liftLight" ? "stand" : "liftLight", blend: clamp(now.herBlend), hand, face: now.hug > 0.6 ? "closed" : "" });
    }
    const wide = 170 * at.size, tall = 150 * at.size, up = calmMotion ? 0 : Math.sin(t * 2.2) * 1.5;
    const picture = room.strip("gradGiver " + pose, wide, tall, pen => drawPerson(pen, giver(), pose, wide / 2, tall - 10, 0.6, { size: at.size, flip: true }));
    brush.drawImage(picture, x - wide / 2, at.floor + 10 - tall - up, wide, tall + up);
  }

  // A real hug: your heads touch, and each of you has an arm around the other one. Her near arm is painted once more, on top of you.
  function drawTheHug(brush, room, at, now, t) {
    const { size, floor } = at, { my, box } = room, rock = calmMotion ? 0 : Math.sin((t - my.hug) * 1.8) * 0.02 * now.hug, lean = 0.05 * now.hug;
    const her = () => leaning(brush, now.her, floor, -lean, () => drawGiver(brush, room, at, now, t));
    leaning(brush, box.middle, floor, rock, () => {
      drawPaper(brush, mix(now.kept.x, now.her + 22 * size, now.hug), mix(now.kept.y, floor - 36 * size, now.hug), now.kept.wide, inkOf(my));      // in your hand, behind her back
      const you = () => leaning(brush, now.you, floor, lean, () => drawYouAtBell(brush, at, now, t));
      if (heroNow().noArms) { you(); her(); return; }
      her();
      you();
      brush.beginPath();
      brush.rect(now.her - 50 * size, floor - 48 * size, 41 * size, 21 * size);
      brush.clip();
      her();
    });
  }

  function leaning(brush, x, y, turn, paint) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.translate(-x, -y);
    paint();
    brush.restore();
  }

  // The candlelit room of the level, with a dark floor in front.
  function paintPaperRoom(pen, box) {
    const at = paperPlace(box), top = at.floor - 24;
    pen.save();
    pen.translate(0, top - 440);
    Art.background(pen, { x: 5200, y: 0, w: view.w, h: view.h, sky: view.sky + top - 440, soil: view.soil + 200 }, "graduation", 0);
    pen.restore();
    Art.ground(pen, [{ x: -60, y: top }, { x: box.middle, y: top }, { x: box.right + 60, y: top }], box.bottom + 60, "graduation");
  }

  // Your class stands on both sides, so nobody is behind the two of you. For the last hug they come in, one after the other.
  // Everybody is one small painted picture for each pose.
  function drawFriends(brush, room, at, t) {
    const { box, my } = room, size = at.size * 0.72, free = at.you - 26 * at.size - box.left, beat = Math.floor(t * 3);
    for (const place of [1, 0, 2]) for (const side of [-1, 1]) {                       // the ones farther back first
      const i = place + (side > 0 ? 3 : 0), age = my.hug ? t - my.hug - 1.1 - (2 - place) * 0.5 - (side > 0 ? 0.25 : 0) : 0, come = soft(age / 0.9);
      const out = mix(box.wide / 2 - free * FRIEND_AT[place], FRIEND_HUGS[place] * at.size, come), hop = calmMotion ? 0 : come < 1 ? Math.abs(Math.sin(come * Math.PI * 2)) * 14 : Math.sin(t * 3 + i) * 1.5;
      const pose = come > 0.6 ? "hug" : (beat + i) % 2 ? "stand" : my.five ? "cheer" : "clap";
      drawFriend(brush, room, i, pose, box.middle + side * out, at.floor - 16 - FRIEND_UP[place] * at.size - hop, size, side > 0);
    }
  }

  function drawFriend(brush, room, i, pose, x, y, size, flip) {
    const wide = 104 * size, tall = 145 * size;
    const picture = room.strip("gradFriend " + i + pose, wide, tall, pen => drawPerson(pen, COHORT[i], pose, wide / 2, tall - 8, i * 0.7, { size, flip }));
    brush.drawImage(picture, x - wide / 2, y + 8 - tall, wide, tall);
  }

  // ---------- the paper ----------

  // The paper with your name. x, y is the middle of it. Any size: big in your hands, or small on a wall.
  // On a small paper nobody can read the words. So there it has only a bigger star, and your name.
  function drawPaper(brush, x, y, wide, ink = boxes.story.signature) {
    const one = wide / 560, near = Math.max(clamp((wide - 220) / 130), clamp((lettersOf(brush, one) - 13) / 4));      // we paint it 560 wide, and make it smaller or bigger
    brush.save();
    brush.translate(x, y);
    brush.scale(one, one);
    kit.box(brush, -272, -190, 560, 400, "rgba(43, 18, 48, 0.28)");
    kit.inked(brush, () => kit.roundBox(brush, -280, -200, 560, 400, 10), CREAM, wide < 200 ? 14 : 7, INK);
    brush.strokeStyle = HONEY;
    brush.lineWidth = 5;
    brush.strokeRect(-262, -182, 524, 364);
    kit.inked(brush, () => kit.star(brush, 0, mix(-76, -128, near), 5, mix(88, 42, near), mix(42, 20, near), 0), GOLD, wide < 200 ? 11 : 5, INK);
    if (near) writeOnPaper(brush, near);
    kit.line(brush, -226, SHEET.top + SHEET.tall * 0.8, 226, SHEET.top + SHEET.tall * 0.8, 4, "#b9a48f");
    drawInk(brush, ink);
    brush.restore();
  }

  // How many pixels tall the words would be on the screen. In your mat bag a small paper can come very close.
  function lettersOf(brush, one) {
    const m = brush.getTransform();
    return 48 * one * Math.hypot(m.a, m.b) / Math.min(2, window.devicePixelRatio || 1);
  }

  function writeOnPaper(brush, seen) {
    brush.save();
    brush.globalAlpha *= seen;
    brush.fillStyle = INK;
    brush.font = 'bold 48px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    brush.textAlign = "center";
    brush.fillText("You can teach.", 0, -40);
    brush.restore();
  }

  const STAR = { x: 0, y: -129, size: 48 };                                       // the gold star on the paper of 560 by 400, with room for a ring
  const SHEET = { left: -240, top: 2, wide: 480, tall: 480 / SIGN.wide };        // where you sign, on the paper of 560 by 400

  // One soft line through all points.
  function drawInk(brush, ink) {
    const spot = ([x, y]) => [SHEET.left + x * SHEET.wide, SHEET.top + y * SHEET.tall];
    brush.strokeStyle = brush.fillStyle = "#3b2a7a";
    brush.lineWidth = 10;
    brush.lineCap = brush.lineJoin = "round";
    let stroke = [];
    for (const point of [...ink, null]) {                  // null means: here the pencil was lifted
      if (point) stroke.push(spot(point)); else { if (stroke.length) drawStroke(brush, stroke); stroke = []; }
    }
  }

  function drawStroke(brush, dots) {
    brush.beginPath();
    if (dots.length < 3) { brush.arc(...dots[0], 6, 0, Math.PI * 2); brush.fill(); brush.beginPath(); }
    brush.moveTo(...dots[0]);
    for (let i = 1; i < dots.length - 1; i++) brush.quadraticCurveTo(...dots[i], (dots[i][0] + dots[i + 1][0]) / 2, (dots[i][1] + dots[i + 1][1]) / 2);
    brush.lineTo(...dots[dots.length - 1]);
    brush.stroke();
  }

  const apart = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) / SIGN.wide);

  // The pencil stays where you stopped, and then it lies down. Nothing written for a while? Then it shows you how, very faintly.
  function drawPencil(brush, room, at, t) {
    const { ink } = room.my, idle = t - room.my.since - 4, showing = !ink.length && idle > 0;
    const point = ink.findLast(Boolean) || (showing ? scribble()[Math.floor(idle * 24) % scribble().length] : [0.06, 0.62]), one = at.sheet.wide / 560;
    const x = at.sheet.x + (SHEET.left + point[0] * SHEET.wide) * one, y = at.sheet.y + (SHEET.top + point[1] * SHEET.tall) * one;
    brush.save();
    if (showing) brush.globalAlpha = 0.6;
    const down = soft(resting(room) * 3 - 0.4);            // you stopped? Then it lies down under your name
    brush.translate(mix(x, at.sheet.x + 60 * one, down), mix(y, at.sheet.y + 184 * one, down));
    brush.rotate(mix(0.62, Math.PI / 2, down));
    brush.scale(one, one);
    kit.inked(brush, () => kit.polygon(brush, [0, 0, -13, -32, 13, -32]), "#f3d3a4", 5, INK);
    kit.inked(brush, () => kit.roundBox(brush, -13, -128, 26, 98, 3), GOLD, 5, INK);
    kit.inked(brush, () => kit.roundBox(brush, -13, -146, 26, 24, 8), HAIR_TIE, 5, INK);
    kit.box(brush, -4, -126, 6, 92, HONEY);
    brush.restore();
  }

  // ---------- the high five, and what it leaves behind ----------

  function drawHighFive(brush, { x, y }, age) {
    if (age > 0.7) return;
    const far = 40 + 90 * soft(age / 0.6);
    kit.glow(brush, x, y, 150, "255, 226, 140", 1 - age / 0.7);
    for (let i = 0; i < 10; i++) {
      const turn = i / 10 * Math.PI * 2 + 0.3;
      kit.line(brush, x + Math.cos(turn) * far * 0.6, y + Math.sin(turn) * far * 0.6, x + Math.cos(turn) * far, y + Math.sin(turn) * far, 7 * (1 - age), i % 2 ? GOLD : CREAM);
    }
  }

  // The light jumps out of the high five, and into your hand. For the hug it waits over your heads.
  function drawFlyingLight(brush, room, at, now, t) {
    const part = soft((t - room.my.five - 0.55) / 0.7), hand = handNow("you", now.you, at, { meet: now.meet, hug: 0 }, false), up = now.hug;
    const x = mix(at.five.x, hand.x, part), y = mix(at.five.y, hand.y - 13 * at.size, part) - Math.sin(part * Math.PI) * 30;
    drawLight(brush, mix(x, room.box.middle, up), mix(y, at.floor - 126 * at.size, up), 1.9, t);
  }


  // ==========================================================
  //  6. SIGNING WITH A FINGER, A MOUSE OR KEYS
  //  Any scribble counts. A point is [x, y], each from 0 to 1,
  //  and a null between two points means that you lifted your pencil.
  // ==========================================================

  // A small name for somebody who does not want to write: some loops and a long tail.
  function scribble() {
    const list = [];
    for (let i = 0; i <= 60; i++) { const k = i / 60; list.push([0.12 + k * 0.62 - Math.sin(k * 25) * 0.05, 0.5 - Math.cos(k * 25) * 0.24 * (1 - k * 0.7)]); }
    return list;
  }

  // Every key writes one letter of a secret alphabet.
  const LETTERS = {
    jump:  k => [k * 0.1 - Math.sin(k * 6.3) * 0.045, 0.5 - Math.sin(k * 3.14) * 0.38],        // Space: a tall loop
    right: k => [k * 0.12, 0.56 - Math.sin(k * 12.6) * 0.16],                                  // a wave
    left:  k => [k * 0.1 + Math.sin(k * 6.3) * 0.04, 0.55 + Math.cos(k * 6.3) * 0.14 - 0.14],  // a round one
    spin:  k => [k * 0.1, 0.4 + Math.abs(((k * 2) % 1) - 0.5) * 0.6]                           // a zigzag
  };

  addHand("gradSign", {
    quietIsRight: true,                                    // it has its own patience, further down

    down(room, beat, x, y) {
      const { my } = room, from = onSheet(room, x, y), old = my.pen && room.fingers.find(one => one.id === my.pen.id);
      if (old && room.time - my.pen.moved < 0.4) return;   // you are writing with another finger. This one just lies there
      my.since = room.time;
      // You started next to the paper? Then we push the whole line over, so it is on the paper.
      const first = from.map(part => part < 0 ? 0.12 : part > 1 ? 0.88 : part);      // a bit inside, so there is room in every direction
      my.pen = { id: room.finger.id, last: null, moved: room.time, since: room.time, off: isOffPaper(room, x, y) || isOnStar(room, x, y), push: [first[0] - from[0], first[1] - from[1]], first };
    },
    tap(room, beat, x, y) { this.lift(room, x, y, true); },
    up(room, beat, x, y) { this.lift(room, x, y, false); },
    lift(room, x, y, dot) {
      const { pen } = room.my;
      if (pen && room.fingers.some(one => one.id === pen.id)) return;      // that was another finger
      room.my.pen = null;
      if (pen && pen.off && !pen.last && dot && room.my.ink.length > SIGN.enough && room.time - pen.since < 0.4) return room.done();      // a tap on the star or next to the paper: I am done!
      if (pen && !pen.last && dot) { liftPencil(room); addInk(room, pen.first); } else if (pen) writeTo(room, pen, onSheet(room, x, y));
    },

    key(room, beat, name) {
      const { my } = room, letter = LETTERS[name];
      if (!letter || my.keyed > 0.86) return;
      my.toWrite.push(null);
      for (let i = 0; i <= 14; i++) { const [x, y] = letter(i / 14); my.toWrite.push([clamp(0.05 + my.keyed + x), clamp(y)]); }
      my.keyed += 0.13;
    },

    step(room, beat, dt) {
      const { my } = room, finger = my.pen && room.fingers.find(one => one.id === my.pen.id);
      if (my.pen && !finger) my.pen = null;
      if (finger) writeTo(room, my.pen, onSheet(room, finger.x, finger.y));
      my.ready += dt * 75;                                 // keys and the ready name are written dot by dot
      while (my.ready > 1) { my.ready--; if (!my.toWrite.length) continue; const next = my.toWrite.shift(); if (next) addInk(room, next); else liftPencil(room); }
      const quiet = room.time - my.since;
      if (!my.ink.length && !my.toWrite.length && quiet > 12) { if (my.old.length) return room.done(); my.toWrite = scribble(); }
      if (my.ink.length && !my.toWrite.length && quiet > SIGN.pause + (my.pen ? 2 : 0)) return room.done();
      if (room.beatTime > SIGN.longest || my.full) room.done();
    },

    play: room => {
      const { sheet } = paperPlace(room.box), at = (x, y) => [sheet.x + x * sheet.wide, sheet.y + y * sheet.wide];
      return [["wait", 0.7], ["slide", ...at(-0.35, 0.2), ...at(-0.2, 0.05), 0.3], ["slide", ...at(-0.2, 0.05), ...at(-0.1, 0.22), 0.3], ["slide", ...at(0, 0.1), ...at(0.3, 0.16), 0.4], ["tap", ...at(0.36, 0.2)], ["wait", SIGN.pause + 0.3]];
    }
  });

  // Where a finger is on the place to sign, from 0 to 1.
  function onSheet(room, x, y) {
    const { sheet } = paperPlace(room.box), one = sheet.wide / 560;
    return [((x - sheet.x) / one - SHEET.left) / SHEET.wide, ((y - sheet.y) / one - SHEET.top) / SHEET.tall];
  }

  function isOffPaper(room, x, y) {
    const { sheet } = paperPlace(room.box);
    return Math.abs(x - sheet.x) > sheet.wide * 0.52 || Math.abs(y - sheet.y) > sheet.wide * 0.38;
  }

  function isOnStar(room, x, y) {
    const { sheet } = paperPlace(room.box), one = sheet.wide / 560;
    return Math.hypot(x - sheet.x - STAR.x * one, y - sheet.y - STAR.y * one) < Math.max(STAR.size * one, 24 / view.scale);
  }

  // From the last dot to where the finger is now, with a dot every small step.
  function writeTo(room, pen, [x, y]) {
    const to = [clamp(x + pen.push[0]), clamp(y + pen.push[1])], from = pen.last || pen.first, far = apart(from, to), many = Math.floor(far / SIGN.step);
    if (!many) return;
    if (!pen.last) { liftPencil(room); addInk(room, from); }
    for (let i = 1; i <= many; i++) addInk(room, [mix(from[0], to[0], i / many), mix(from[1], to[1], i / many)]);
    pen.last = to;
    pen.moved = room.time;
  }

  function liftPencil(room) { const { ink } = room.my; if (ink.length && ink[ink.length - 1]) ink.push(null); }

  function addInk(room, [x, y]) {
    const { my } = room;
    my.ink.push([Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
    my.since = room.time;
    if (my.ink.length > SIGN.most * 3.9) my.full = true;     // the whole paper is full of you
  }

  // The same ending, whoever wrote it. It stays in the story box, also after the page is closed.
  function keepSignature(room) {
    const { my } = room;
    if (!my.ink.length) my.ink = my.old.length ? my.old : scribble();
    my.ink = fewer(my.ink);
    my.signed = room.time;
    boxes.story.signature = my.ink;
    keepBox("story");
    Sound.play("sticker");
  }

  // Too many points for the box? Then every second one goes, but never the end of a line.
  function fewer(ink) {
    const isEnd = i => !ink[i] || !ink[i - 1] || !ink[i + 1];
    if (ink.length <= SIGN.most) return ink;
    const list = ink.filter((point, i) => i % 2 === 0 || isEnd(i));
    return list.length < ink.length ? fewer(list) : list.slice(0, SIGN.most);
  }


  // ==========================================================
  //  7. YOUR LIGHT
  //  From now on it flies along with you, in every level.
  // ==========================================================

  // A small flame with rays, like the candles of your training. So nobody takes it for a coin.
  function drawLight(brush, x, y, size, t) {
    const flick = calmMotion ? 0 : Math.sin(t * 7) * 0.05, turn = calmMotion ? 0.2 : t * 0.5;
    brush.save();
    brush.translate(x, y + (calmMotion ? 0 : Math.sin(t * 2.4) * 2.5 * size));
    brush.scale(size, size);
    kit.glow(brush, 0, 0, 38, "255, 240, 180", 0.95);
    for (const [color, thick] of [[INK, 5.2], [GOLD, 3.4]]) {
      for (let i = 0; i < 8; i++) {
        const way = turn + i * Math.PI / 4, far = i % 2 ? 22 : 26;
        kit.line(brush, Math.cos(way) * 19, Math.sin(way) * 19, Math.cos(way) * far, Math.sin(way) * far, thick, color);
      }
    }
    kit.inked(brush, () => flame(brush, 1.25 + flick), "#ff7f50", 3.4, INK);
    flame(brush, 0.72 - flick, 4);
    brush.fillStyle = "#fff7d6";
    brush.fill();
    brush.restore();
  }

  function flame(brush, size, down = 0) {
    brush.beginPath();
    brush.moveTo(0, down - 13 * size);
    brush.bezierCurveTo(8 * size, down - 4 * size, 10 * size, down + 10 * size, 0, down + 10 * size);
    brush.bezierCurveTo(-10 * size, down + 10 * size, -8 * size, down - 4 * size, 0, down - 13 * size);
  }

  const hasLight = () => boxes.story.signature.length > 0;

  // It is the light Margarita gave to you. So when you play as her, it is not there.
  const carriesLight = () => hasLight() && heroNow().id !== "margarita";

  // You carry it low in front of you. (Xochi flies behind your head, so the two never meet.)
  GADGETS.gradLight = {
    layer: "back",
    update(world, g, h) {
      g.x = h.x;
      if (!carriesLight()) return;
      world.moreReach = LIGHT_REACH;                       // wakeReach in crowd.js reads it
      if (g.side === undefined) { g.side = h.dir; onHero.push((brush, hero, at) => { if (carriesLight()) drawLight(brush, at.hand.x + g.side * 15, at.hand.y - 2, 0.95, world.time); }); }      // we ask each time: when you take turns, the hero changes in the middle
      g.side += (h.dir - g.side) * 0.1;                    // when you turn around, it swings to the other side
    },
    draw() {}
  };


  // ==========================================================
  //  8. NEWS YOU CAN WAVE AT
  //  news.js paints the news, and most of it you only look at.
  //  In these two your hands have something to do: every tap is
  //  one wave. Your own hand comes up at the edge, and everybody
  //  in the picture waves with you.
  //  Without that there are four pictures in a row to look at.
  // ==========================================================

  addHand("gradWave", {
    fingerIsRight: true,                                   // keep a finger down and the picture waits, so you can read in peace
    shows: () => SHOW_TAP,
    down(room, beat, x) { room.my.from = x; },
    slide(room, beat, x) {                                 // left and right and left with the same finger is waving, too
      if (Math.abs(x - room.my.from) * view.scale < SLIDE * 2) return;
      room.my.from = x;
      waveOnce(room, x);
    },
    tap(room, beat, x) { waveOnce(room, x); },
    up(room, beat, x) { waveOnce(room, x); },
    key(room, beat, name) { waveOnce(room, name === "left" ? room.box.left : room.box.right); },
    helped(room) { waveOnce(room, room.box.right); },
    step(room, beat) {
      const reading = room.finger && room.time - room.finger.since > 0.3, { enough, waved } = room.my;
      if (!room.count || reading || room.beatTime < (beat.flies || 0) + READ_IT_FIRST) return;      // flies: see news.js
      if (enough ? room.time - enough > WAVE.long : room.time - waved > WAVE.rest) room.done();
    },
    play: () => [["wait", 1], ["tap"], ["wait", 0.4], ["tap"], ["wait", 0.4], ["tap"]]
  });

  // Is your finger on the left? Then your left hand waves. The last time it is both.
  function waveOnce(room, x) {
    const { my } = room, now = room.time;
    if (room.beatTime < SEE_IT_FIRST || now - my.waved < 0.25) return;      // this tap still belongs to the picture before, or to the last wave
    my.waved = now;
    const last = ++room.count === WAVE.times;
    if (last) my.enough = now;
    for (const side of [-1, 1]) {
      if (!last && (x < room.box.middle) !== (side < 0)) continue;
      const arm = my.arms[side];
      if (now > arm.until) arm.since = now;                // it is still up? Then it only stays longer
      arm.until = now + WAVE.long;
    }
    Sound.play(last ? "cheer" : "pop");
  }

  // First they walk in. Then they wait for you, and with every wave they are fast for a moment.
  function howFast(room) {
    if (room.time - room.my.waved < WAVE.long) return WAVE.fast;
    return room.time < 1.5 ? 1 : WAVE.slow;
  }

  // The same room as in news.js, with this hand. You look at it again from the wall of My room? Then it is as it always was.
  function makeItWave(id) {
    const news = ROOMS[id];
    if (!news) return;
    ROOMS[id] = {
      ...news,
      start: () => ({ clock: 0, waved: -9, enough: 0, arms: { [-1]: { since: -9, until: -9 }, 1: { since: -9, until: -9 } } }),
      beats: room => news.beats(room).map(beat => room.how.again ? beat : { ...beat, hand: "gradWave", patience: WAVE.patience, most: WAVE.most }),
      step(room, dt) { room.my.clock += dt * howFast(room); },
      draw(brush, room, t) {
        news.draw(brush, room, room.how.again ? t : room.my.clock);
        for (const side of [-1, 1]) drawMyArm(brush, room, side);
      }
    };
  }

  // Your own arm at the edge of the picture, where it hides no face and no word. On a tablet people stand there, so it is small.
  function drawMyArm(brush, { box, my, time }, side) {
    const { since, until } = my.arms[side], look = heroNow().look, skin = look && Me.ME.skin[look.skin] || "#cf935f";
    if (time > until) return;
    const out = calmMotion ? 1 : Math.min(soft((time - since) / 0.16), soft((until - time) / 0.16)), size = box.upright ? 1.25 : box.wide > 1160 ? 1.1 : 0.7;
    const part = (x, y, wide, tall, corner, color) => kit.inked(brush, () => kit.roundBox(brush, x, y, wide, tall, corner), color, 4.5, INK);
    brush.save();
    brush.translate(box.middle + side * box.wide * (box.upright ? 0.35 : 0.41), box.bottom + 14 + (1 - out) * 190 * size);
    brush.scale(-side * size, size);                       // the thumb points to the middle
    brush.rotate(calmMotion ? 0 : Math.sin((time - since) * 17) * 0.16);
    part(-19, -76, 38, 60, 10, skin);
    part(-27, -52, 54, 80, 9, "#17706a");                  // the sleeve
    for (let i = 0; i < 4; i++) part(-27 + i * 13.5, -152 - [3, 11, 9, 0][3 - i], 13.5, 60, 6.7, skin);
    brush.save();
    brush.translate(20, -88);
    brush.rotate(0.7);
    part(-7, -38, 15, 46, 7.5, skin);
    brush.restore();
    part(-27, -122, 54, 54, 17, skin);
    brush.fillStyle = skin;
    brush.fillRect(-24.5, -126, 49, 14);                   // no line between the fingers and the hand
    brush.restore();
  }
  WAVE.at.forEach(makeItWave);


  // ==========================================================
  //  9. THE CHAPTER
  // ==========================================================

  addRoom("gradLesson", { chapter: "graduation", name: "Teach a Room", music: "studio", start: lessonStart, beats: lessonBeats, step: lessonStep, draw: drawLesson,
                          round: typeof Mats !== "undefined" && teachRound });
  addRoom("gradPaper", {
    chapter: "graduation", name: "Your Paper", music: "graduation",
    start: () => ({ ink: [], old: boxes.story.signature, pen: null, toWrite: [], ready: 0, keyed: 0, since: 0 }),
    beats: paperBeats, draw: drawPaperRoom
  });

  // The picture of the first page: the door of the studio is wide open, and everybody you know comes in.
  // An upright phone has a high picture, with the roof and the candles. A low one has only the door and the people.
  function drawWhoCame(brush, wide, tall, t) {
    const high = tall > 280, floor = tall - 24, foot = floor - (high ? 78 : 50), door = high ? foot - 128 : foot - 12, across = part => wide * part;
    kit.box(brush, 0, 0, wide, foot, "#ecdccb");
    if (high) paintHighWall(brush, wide, tall, t);
    kit.box(brush, 0, foot, wide, tall, "#ab9a9c");
    kit.box(brush, 0, foot - 7, wide, 7, "#cbb9ae");
    kit.box(brush, 0, foot, wide, 3, INK);
    paintDoor(brush, { door: across(0.8), foot, tall: door, size: 0.95 });
    kit.glow(brush, across(0.25), high ? 168 : 36, 90, "255, 214, 110", 0.8);
    drawFounder(brush, "mascot", "jump", across(0.25), (high ? 176 : 44) + Math.sin(t * 1.7) * 3, 0.46, t);

    // In the back row they are still on their way. In the front row they found you.
    const size = high ? 1 : 0.86, behind = floor - (high ? 42 : 26), other = isHere("vanessa") ? "vanessa" : "mate1";
    for (const [who, pose, part, y, more] of [
      ["mate4", "clap", 0.205, behind], ["mate2", "cheer", 0.4, behind],
      ["girl", "walkHand", 0.6, behind, { flip: true, reach: 1 }], ["dad", "walkHand", 0.7, behind - 2, { flip: true, reach: -1 }], ["tia", "wave", 0.82, behind, { flip: true }],
      ["meche", "stand", 0.1, floor, { holds: "greenMat" }], ["beto", "wave", 0.3, floor + 2],
      [other, "stand", 0.9, floor + 1, { flip: true }], ["xavier", "cheer", 0.69, floor + 3, { flip: true }], ["you", "cheer", 0.5, floor + 9]
    ]) drawPerson(brush, who, pose, across(part), y, t + part * 9, { size: size * (who === "you" ? 1.15 : y < floor ? 0.9 : 1), ...more });
    if (isHere("vanessa")) SMALL_MATS.forEach((color, i) => drawRoll(brush, across(0.9) + (i * 27 - 22) * size, floor + 8 - i * 3, 0.52 * size, color));
  }

  function paintHighWall(brush, wide, tall, t) {
    kit.box(brush, 0, 0, wide, 70, "#d9cdc4");
    paintArches(brush, { left: 0, top: 0, wide, tall }, 70);
    kit.box(brush, 0, 70, wide, 6, "#fff8ee");
    kit.inked(brush, () => kit.roundBox(brush, -20, 118, wide + 40, 7, 2), "#c98e5c", 3, INK);
    for (let i = 0; i < 9; i++) drawCandle(brush, wide * (i + 0.5) / 9, 118, 0.95, i < 6, t, i);
  }

  const FIRST_PAGE = { words: "Trainees need a class to practice on. Look who came!", draw: drawWhoCame, close: 300 };

  // The picture on the lamp: a pink night full of candles, the paper with your name, and your light.
  // A lamp is small, so there are only big things on it, and no words.
  function drawLamp(brush, wide, tall) {
    const size = Math.min(wide / 280, tall / 252);
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    kit.box(brush, 0, 0, wide, tall, "#a8447a");
    brush.translate(wide / 2, tall / 2);
    brush.scale(size, size);
    kit.glow(brush, 0, 0, 170, "255, 206, 120", 0.7);
    kit.box(brush, -wide / size, 68, wide / size * 2, tall / size, "#6e2b57");
    kit.box(brush, -wide / size, 68, wide / size * 2, 6, "#e8a0b4");
    for (const [i, x] of [-117, -92, 92, 117].entries()) drawCandle(brush, x, 72, 2, true, 0, i);
    drawSmallPaper(brush, 0, 14, -0.07);
    drawLight(brush, 66, -58, 1.6, 0);
    brush.restore();
  }

  // The same paper without its words: a big star, and the line of your name.
  function drawSmallPaper(brush, x, y, turn) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(0.88, 0.88);
    kit.box(brush, -82, -58, 178, 132, "rgba(43, 18, 48, 0.3)");
    kit.inked(brush, () => kit.roundBox(brush, -88, -64, 176, 128, 6), CREAM, 7, INK);
    kit.inked(brush, () => kit.star(brush, 0, -21, 5, 36, 17, 0), GOLD, 6, INK);
    kit.line(brush, -62, 47, 62, 47, 4, "#b9a48f");
    brush.lineWidth = 7;
    brush.lineCap = brush.lineJoin = "round";
    brush.strokeStyle = "#3b2a7a";
    brush.beginPath();
    scribble().forEach(([a, b], i) => brush[i ? "lineTo" : "moveTo"](-68 + a * 150, 13 + b * 42));
    brush.stroke();
    brush.restore();
  }

  // The picture on the card of Quick play: you, a row that copies you, and candles.
  function drawLessonCard(brush, wide, tall, { withYou = true } = {}) {
    const size = tall / 230;
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    kit.box(brush, 0, 0, wide, tall, "#f4dbc1");
    kit.box(brush, 0, tall * 0.6, wide, tall * 0.4, "#ab9a9c");
    kit.box(brush, 0, tall * 0.33, wide, 7 * size, "#c98e5c");
    const big = !withYou;                                  // the big picture of Quick play: the name and the paper lamps are in the left corner, so nothing else is there
    for (let i = big ? 4 : 0; i < 9; i++) drawCandle(brush, wide * (i + 0.5) / 9, tall * 0.33, 1.1 * size, true, 0, i);
    ["mate1", "girl", "beto", "tia"].forEach((who, i) => (i || !big) && drawPerson(brush, who, "reachUp", wide * [0.1, 0.27, 0.75, 0.91][i], tall * (big && i === 1 ? 0.84 : 0.8), i, { size: 1.05 * size }));
    if (withYou) drawPerson(brush, "you", "reachUp", wide * 0.51, tall * 0.96, 0.2, { size: size });
    brush.restore();
  }

  const LATER = ["sweatfest", "gala", "popups", "ddlm", "muralpark"];

  addChapter({
    id: "graduation", name: "Graduation Night", year: "August 7, 2026", you: true, green: "window", picture: drawLamp,
    steps: [
      ["pages", [FIRST_PAGE], { year: "", theme: "studio", name: "The Last Lesson" }],
      ["room", "gradLesson"],
      ["news", 9], ["news", 10],
      ["pages", () => BOOK.graduation.pages],
      ["level", "graduation"],
      ["room", "gradPaper"],
      ["won", "graduation"]
    ],
    quick: [{ room: "gradLesson", name: "Teach a Room", picture: drawLessonCard, youAt: 0.51 }],
    things: Object.fromEntries(LATER.map(level => [level, [["gradLight", 200]]])),
    paintWeekWall,                                         // for every class of a week at the studio. lamp-loud.js has one, too
    drawPaper, drawLight, hasLight                         // for your wall and your mat bag: CHAPTERS.graduation.drawPaper(brush, x, y, wide)
  });


  // ==========================================================
  //  10. THE ROUND: SOMEBODY IS MIXED UP
  //  In Quick play you teach the same class again. You do a move,
  //  and they do it, too. But look: somebody does another one!
  //  Tap them, and they get it. Everything the round knows is in
  //  room.my.round. In the Story there is no such thing, and
  //  the room is as it always was.
  // ==========================================================

  function teachRound() {
    return Mats.round({
      hand: "gradRound", say: "Somebody is mixed up. Tap them!",
      worth: LOOKS.map(look => look.mixed),
      start: roundStart,
      over: room => { room.my.round.over = room.time; },
      you: room => roomPlace(room).you
    });
  }

  // Everybody is here already, and the camera looks at the class. No mats to hand out, and nobody is shy.
  function roundStart(room) {
    const my = lessonStart();
    const round = { look: -1, at: 0, left: 0, pause: 0, laugh: 0, wrong: 0, helped: 0, glow: 0, still: false, again: 0, mixed: {}, acts: {}, aha: null, over: 0 };
    showMoves(room);
    return Object.assign(my, { turned: -9, shy: -9, came: my.groups.map(() => -99), round });
  }

  // The first picture of a head takes longer, and braids hang a little differently in every move. So before the round begins,
  // everybody shows their moves on a page that nobody sees. Twice, because people.js keeps a head only when somebody needs it again.
  const HIDDEN = blankPage(1, 1), BRAIDS = "fourth", ALL_MOVES = ["foldDown", "turnOut", "liftLight", "reachUp", "wave", "foldDown"];
  function showMoves(room) {
    const pen = HIDDEN.brush, sharp = canvas.width / view.w, { rows, shyLook } = classPlace(room.box);
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    kit.glow(pen, 0, 0, 9, SHOWS_WHO, 1);
    for (const twice of [0, 1]) {
      drawPerson(pen, shyLook, "reachUp", 0, 0, twice, { size: rows[0].size });
      for (const { people, size } of rows.slice(1)) for (const [who] of people) if (who === BRAIDS) showAllMoves(pen, size); else drawPerson(pen, who, "reachUp", 0, 0, twice, { size });
    }
  }
  // From one move to the next in ten small steps.
  function showAllMoves(pen, size) {
    for (let i = 1; i < ALL_MOVES.length; i++) for (let part = 0; part < 10; part++) drawPerson(pen, BRAIDS, ALL_MOVES[i], 0, 0, 0, { size, from: ALL_MOVES[i - 1], blend: part / 10 });
  }

  addHand("gradRound", {
    start(room) { nextLook(room); },
    down(room, beat, x, y) { const one = Mats.nearest(Mats.waits(room) ? firstPlaces(room) : tapPlaces(room), x, y); touchOne(room, one && one.id); },
    key(room, beat, name) {
      const { round } = room.my, all = tapPlaces(room), many = all.length;
      if (name === "left") round.glow = (round.glow + many - 1) % many;
      if (name === "right") round.glow = (round.glow + 1) % many;
      touchOne(room, name === "jump" ? all[round.glow].id : null);
    },
    step: stepRound,
    standStill,
    hint: drawRoundHint,
    // For the test tools: walk to somebody who is mixed up, and tap them.
    play(room) {
      const { round } = room.my, all = tapPlaces(room), at = all.findIndex(({ id }) => stillMixed(round, id)), go = nextToYou(room);
      if (round.still) return [["tap", go.x, go.y]];
      if (round.pause || round.laugh || round.at < ROUND.see || at < 0) return [["wait", 0.1]];
      const walk = room.byKeys ? Array.from({ length: (at - round.glow + all.length) % all.length }, () => ["slide", 0, 0, 90, 0, 0.06]) : [];
      return [["wait", 0.2], ...walk, ["tap", all[at].x, all[at].y]];
    }
  });

  // Who stands where. In a round some of them stand a few steps beside their place of the Story, so nobody is cut by the edge
  // when they fold. And at the end two kids walk to the free floor between the two mats, so you are not in front of a face.
  const FOLDS = 76, YOU_FOLD = 13;                         // steps from the right edge, and from the bottom, for somebody who is 1 big
  const AT_THE_END = { girl: 0.49, fourth: 0.58 };         // a part of the width, as in TWO_ROWS
  function roomPlace(room) {
    const { box, my } = room, at = classPlace(box);
    if (!my.round) return at;
    const walks = Mats.isEnd(room) && CLASS_SIDE[kindOf(box)].who === TWO_ROWS, part = calmMotion ? 1 : soft(room.beatTime / 0.4);
    const place = (who, x, size) => walks && AT_THE_END[who] ? mix(x, box.left + box.wide * AT_THE_END[who], part) : Math.min(x, box.right - FOLDS * size * sizeOf(who));
    const rows = at.rows.map((row, i) => i ? { ...row, people: row.people.map(([who, x]) => [who, place(who, x, row.size)]) } : row);
    return { ...at, rows, you: { ...at.you, y: Math.min(at.you.y, box.bottom - YOU_FOLD * at.you.size) } };
  }

  // ---------- one look at the class ----------

  function nextLook(room) {
    const { my } = room, { round } = my, { again } = round, look = LOOKS[again ? round.look : ++round.look], moves = ["reachUp", "turnOut", "foldDown"].filter(pose => pose !== my.move.pose);
    const pose = pickSome(moves, 1)[0], before = Object.keys(round.mixed), hidden = behindTheSign(room);
    const fresh = pickSome(MIXED_UP.filter(who => who !== hidden)).sort((a, b) => before.includes(a) - before.includes(b));      // not the same person two times in a row, if there is somebody else
    if (!round.look && !again) fresh.sort((a, b) => hasFreeFloor(room, b) - hasFreeFloor(room, a));
    Object.assign(round, { at: 0, left: look.seconds * Mats.easier(room) + ROUND.glass, pause: 0, wrong: 0, still: false, again: 0, mixed: {}, acts: {} });
    for (const who of fresh.slice(0, again || look.mixed)) round.mixed[who] = { ...wrongMove(pose, look.close), right: 0 };
    newMove(room, pose);
    room.moved(pose);
  }

  // There was a break. The class waits for your next touch, and until then everybody does it right. So there is nothing to find while the clock stands still.
  // Then the same look begins again with all its time and with other people. again: how many you still had to find. 0 means the next look comes.
  function standStill(room) {
    const { round } = room.my, left = Object.keys(round.mixed).filter(who => stillMixed(round, who));
    if (round.still) return;
    for (const who of left) round.mixed[who].right = room.time;
    Object.assign(round, { still: true, again: left.length, laugh: Math.min(round.laugh, laughOf(room)) });
  }

  // A hero without arms has a small chalk person over the head (neighbors.js). Somebody may stand right behind it.
  // We could not see what they do, so they are never mixed up.
  function behindTheSign(room) {
    const { you } = roomPlace(room), one = tapPlaces(room).find(({ x, y }) => Math.abs(x - you.x) < 40 && you.y - y < 260 * you.size);
    return heroNow().noArms && one ? one.id : "";
  }

  // Does nobody stand right in front of them? Then the see-through thumb of the very first look has room, and no other hands are next to its tip.
  function hasFreeFloor(room, who) {
    const { you } = roomPlace(room), all = tapPlaces(room), one = all.find(({ id }) => id === who);
    return Boolean(one) && ![...all, { x: you.x, floor: you.y, big: you.size }].some(({ x, floor, big }) => floor > one.floor && Math.abs(x - one.x) < 36 * big);
  }

  // Some of a list, in a new order every time.
  function pickSome(list, howMany = list.length) {
    const rest = [...list];
    return Array.from({ length: howMany }, () => rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  }

  // What does somebody do who is mixed up? First a very different move. Later it is close:
  // only one arm goes up, or they lean and fold to the other side.
  function wrongMove(pose, close) {
    if (!close) return { pose: pose === "foldDown" ? "reachUp" : "foldDown" };
    return { reachUp: { pose: "liftLight" }, turnOut: { pose: "turnOut", flip: true, lean: -0.26 }, foldDown: { pose: "foldDown", flip: true } }[pose];
  }
  // Xavier has so much hair that his other hand hides behind it. Then his Reach looks like "only one arm". So he holds that hand farther out.
  CLASS_POSES.gradReach = t => ({ ...CLASS_POSES.reachUp(t), back: [84 + wavy(t, 1.4, 4), 46] });
  const poseFor = (who, pose) => who === "xavier" && pose === "reachUp" ? "gradReach" : pose;

  const stillMixed = (round, who) => Boolean(round.mixed[who] && !round.mixed[who].right);
  const allRight = round => !Object.keys(round.mixed).some(who => stillMixed(round, who));

  function stepRound(room, beat, dt) {
    const { round } = room.my;
    round.at += dt;
    if (round.laugh) {
      round.laugh = Math.max(0, round.laugh - dt);
      if (!round.laugh) nowItCounts(room);
      if (Mats.isEnd(room)) return;                        // that was the last bulb
    }
    if (round.still) return;                               // after a break the class waits for your touch
    if (round.pause) {
      round.pause = Math.max(0, round.pause - dt);
      if (!round.pause) nextLook(room);
    } else if (!Mats.waits(room)) {                        // the clock begins with your first touch
      round.left -= room.byKeys ? dt / ROUND.keys : dt;
      if (round.left <= 0) timeIsUp(room);
    }
  }

  // ---------- your finger ----------

  function touchOne(room, who) {
    const { round } = room.my;
    Mats.touched(room);
    if (round.still) return nextLook(room);                // the class waited for you, and now it goes on
    if (!who || round.pause || round.at < ROUND.see) return;
    if (stillMixed(round, who)) { if (round.laugh) round.mixed[who].found = room.time; else gotOne(room, who); }      // somebody laughs? Then they wait. But they wiggle, and there is a light: yes, me! It counts as soon as the laugh is over
    else if (!round.mixed[who]) laughs(room, who);         // you helped them a moment ago? Then a second tap is no mistake
  }

  // "Aha!" They do it right, and a spark flies up.
  function gotOne(room, who) {
    const { round } = room.my;
    round.mixed[who].right = room.time;
    if (++round.helped <= ROUND.ahas) round.aha = { who, since: room.time };
    Sound.play("pop");
    room.goodAt = headOf(room, who);
    room.good(1);
    if (Mats.over(room)) room.done(); else if (allRight(round)) lookIsOver(room);
  }

  // The laugh is over. Everybody you found in the meantime gets it now.
  function nowItCounts(room) {
    const { round } = room.my;
    for (const who of Object.keys(round.mixed)) if (!Mats.isEnd(room) && stillMixed(round, who) && round.mixed[who].found) gotOne(room, who);
  }

  // They had it right! They laugh, and they wave at you. Tap one more who had it right, and a longer laugh begins.
  // So whoever taps as fast as they can hears a lot of giggling, and whoever looks first gets the bulbs.
  // Whoever is never mixed up just goes on with their move.
  function laughs(room, who) {
    if (noGiggle(who)) return;
    const { round } = room.my, old = round.acts[who], stillWaves = old && old.giggles && room.time - old.since < old.long;
    const since = stillWaves ? old.since : room.time;      // they wave already? Then they just go on
    if (!round.laugh) Sound.play("giggle");
    if (!stillWaves) round.wrong++;                        // two quick taps on the same person are one mistake
    round.laugh = laughOf(room, round.wrong);
    round.acts[who] = { pose: "wave", since, long: room.time - since + round.laugh, giggles: true };
  }

  // How long they laugh after so many mistakes in one look.
  const laughOf = (room, wrong = 1) => (room.byKeys ? ROUND.laughKeys : ROUND.laugh) + ROUND.longer * (wrong - 1);

  // Too late? Then somebody next to them shows them how. They get it, too, only without a spark.
  // (With bulbs of the string Lead from My room, some of them send one after all: Mats.caught.)
  function timeIsUp(room) {
    const { round } = room.my;
    if (round.wrong < 2) nowItCounts(room);                // only one mistake, and then you found them? That is not too late
    if (allRight(round) || Mats.isEnd(room)) return;
    for (const row of classPlace(room.box).rows.slice(1)) for (const [who, x] of row.people) if (stillMixed(round, who)) {
      const [helper, there] = row.people.filter(([one]) => !round.mixed[one]).sort((a, b) => Math.abs(a[1] - x) - Math.abs(b[1] - x))[0] || [];
      if (helper) round.acts[helper] = { pose: "handOut", flip: there > x, since: room.time, long: ROUND.pause };
      Mats.caught(room, headOf(room, who));
    }
    for (const who in round.mixed) round.mixed[who].right = round.mixed[who].right || room.time + 0.2;
    lookIsOver(room);
  }

  function lookIsOver(room) {
    const { round } = room.my;
    Object.assign(round, { pause: ROUND.pause, laugh: Math.min(round.laugh, laughOf(room)) });
    Mats.tried(room);
    if (Mats.over(room)) room.done();
  }

  // ---------- who does what in a round ----------

  function roundPose(room, who) {      // who is nobody? Then it is the back row, and they are never mixed up
    const { my, time } = room, { round } = my, own = round.mixed[who], act = round.acts[who], age = act ? time - act.since : 0;
    const move = { ...my.move, pose: poseFor(who, my.move.pose) }, before = poseFor(who, my.before);
    const glide = (from, to, since) => since > time ? from : { ...to, from: from.pose, blend: clamp((time - since) * ROUND.turn) };
    if (round.over) return { pose: Math.floor(time - round.over) % 3 === 2 ? "clap" : "cheer" };
    let now = glide({ pose: before }, own || move, move.since + ROUND.copy);
    if (own && own.right) now = glide(own, move, own.right);
    else if (own && own.found) now = { ...now, lean: (now.lean || 0) + wiggle(time - own.found) };
    if (!act || age > act.long) return now;
    return { pose: act.pose, flip: act.flip, from: now.pose, blend: clamp(Math.min(age, act.long - age) * ROUND.turn) };      // a wave, or a hand that shows how. Then they go back
  }

  const wiggle = age => calmMotion || age > 0.5 ? 0 : Math.sin(age * 38) * 0.1 * (1 - age * 2);      // very small, and only half a second

  // Somebody who folds to the other side, right at the edge of the picture, takes a small step in. So we still see their face.
  function insideTheRoom(room, who, x, row) {
    const { round } = room.my, own = round && round.mixed[who];
    return own && own.flip && !own.right ? Math.max(x, room.box.left + 56 * row.size * sizeOf(who)) : x;
  }

  // The people you can tap, front row first. That is also the way the ring of the keys walks.
  // floor: where they stand. big: how big they are. top: the top of their head.
  function tapPlaces(room) {
    return roomPlace(room).rows.slice(1).reverse().flatMap(row => row.people.map(([who, x]) => {
      const size = row.size * sizeOf(who);
      return { id: who, x, y: row.y - 50 * size, floor: row.y, big: size, size: Math.max(44 * size, FINGER / 2 / view.scale), top: row.y - (sizeOf(who) < 1 ? 76 : 106) * row.size };
    }));
  }

  // The same people before your first touch. The see-through thumb taps right in front of the one who is mixed up, so that no hand hides them.
  // A finger that does the same lands a bit beside it. So their circle is bigger now. But whoever taps somebody else still taps somebody else.
  function firstPlaces(room) {
    const more = ROUND.kind / view.scale;
    return tapPlaces(room).map(one => stillMixed(room.my.round, one.id) ? { ...one, size: one.size + more } : one);
  }

  // The top of somebody's head. That is where the spark begins.
  function headOf(room, who) {
    const { x, top } = tapPlaces(room).find(({ id }) => id === who);
    return { x, y: top };
  }

  // ---------- light, "Aha!" and a ring for the keys ----------

  // Under their mat: the soft light that shows who it is, and with keys the ring that says who your next tap is for.
  const SHOWS_WHO = "255, 214, 80";
  function drawOnTheFloor(brush, room, who, x, row) {
    const { round } = room.my, wide = (sizeOf(who) < 1 ? 0.74 : 1) * row.size, own = round.mixed[who];
    const part = own && own.found ? 1 : Mats.helps(room, ROUND.lights) ? clamp((round.at - ROUND.light) * 2) : 0;
    brush.save();
    brush.translate(x, row.y + 4);
    brush.scale(1, 0.42);
    if (part && !round.pause && stillMixed(round, who)) kit.glow(brush, 0, 0, 88 * wide, SHOWS_WHO, part);
    if (room.byKeys && !Mats.isEnd(room) && tapPlaces(room)[round.glow].id === who) for (const [color, thick] of [[INK, 17], [GOLD, 10]]) {
      brush.beginPath();
      brush.arc(0, 0, 59 * wide, 0, Math.PI * 2);
      brush.lineWidth = thick;
      brush.strokeStyle = color;
      brush.stroke();
    }
    brush.restore();
  }

  const AHA_AT = { reachUp: 100, turnOut: 89, foldDown: 54 };      // so high over the mat the words end, for a grown person of size 1

  function drawRound(brush, room, t) {
    const { acts, aha } = room.my.round;
    tapPlaces(room).forEach(({ id, x, top }, i) => {
      const act = acts[id], age = act ? room.time - act.since : 0;
      if (act && act.giggles && age < act.long) drawGiggle(brush, x, top, age, i);
      if (aha && aha.who === id && room.time - aha.since < 0.9) sayAha(brush, room, id, t);
    });
  }

  // The words touch the hair of the one who says them, also when they fold. Does somebody stand right behind who never says it?
  // Then the words go a bit to the other side, so everybody sees who said it.
  function sayAha(brush, room, who, t) {
    const all = tapPlaces(room), one = all.find(({ id }) => id === who), { left, right } = room.box, { pose } = room.my.move;
    const behind = all.find(({ id, x, y }) => noGiggle(id) && y < one.y && Math.abs(x - one.x) < 80);
    const head = one.x + (pose === "foldDown" ? 25 * one.big : 0), x = head + (behind ? Math.sign(one.x - behind.x) * 22 : 0);
    drawWish(brush, "Aha!", Math.max(left + 48, Math.min(right - 48, x)), one.floor - AHA_AT[pose] * one.big, t);
  }

  // ---------- the see-through thumb ----------

  const HINT = {
    most: 1.2, least: 0.8, phone: 400,                     // how big it is on the glass. A phone is 400 pixels wide, and there it is 1. In a low window everybody is small, and so is the thumb
    long: 53, half: 14,                                    // from its tip to its end, and from its middle to its side, when it is 1 big
    taps: [0, 0.3, -0.3, 0.6, -0.6],                       // where it taps: in the middle of the mat (0), or more to the right or to the left (minus)
    ways: [0.3, -0.3, 0, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.4, -1.4],      // it comes from below (0), from the right, or from the left (minus)
    out: 20,                                               // so many pixels of its end may be outside of the picture: a real thumb comes from there, too
    room: 6,                                               // so many pixels between the thumb and the next face are enough
    leans: 0.28,                                           // drawThumb in moves.js paints it a bit tilted already
    heads: { reachUp: 85, turnOut: 80, foldDown: 32 }      // how high over the mat a head is in each move, for a grown person of size 1
  };

  // It taps the one who is mixed up, right at the front of their mat. So you see all of them, and what they do.
  // For a moment of each turn it is gone, and you see everybody. With keys: walk there, then press.
  // Does the class wait for you after a break? Then nobody is mixed up, and it only taps next to you: go on!
  function drawRoundHint(brush, room) {
    const { round } = room.my, now = (round.at + 1.4) % 2.4, at = round.still ? nextToYou(room) : atTheirMat(room);
    if (!at) return;
    brush.globalAlpha = 0.85;
    if (room.byKeys) return drawHintKeys(brush, room, now);
    brush.globalAlpha *= clamp(now * 5) * clamp((1.6 - now) * 5);
    brush.translate(at.x, at.y);
    brush.rotate(HINT.leans - at.way);
    drawThumb(brush, SHOW_TAP.thumb, now, 0, 0, thumbSize(room.box));
  }
  const thumbSize = ({ wide, tall }) => Math.max(HINT.least, Math.min(HINT.most, Math.min(wide, tall) * view.scale / HINT.phone)) / view.scale;

  function drawHintKeys(brush, { my, box }, now) {
    const { still } = my.round, press = now > 1.4 && now < 1.8 ? ["jump"] : !still && now < 1.4 && now % 0.7 < 0.3 ? ["right"] : [];
    drawKeys(brush, still ? ["jump"] : ["left", "right", "jump"], press, box.middle + 170, box.bottom - 70);
  }

  // On your left. When you fold, your head is on the right.
  function nextToYou(room) {
    const { x, y, size } = roomPlace(room).you;
    return { x: x - 80 * size, y: y - 55, way: -0.9 };
  }

  // The thumb can tap at many spots of the mat, and come from many sides. It takes the one where it hides no face.
  function atTheirMat(room) {
    const one = tapPlaces(room).find(({ id }) => stillMixed(room.my.round, id)), heads = headsNow(room);
    if (!one) return null;
    const far = one.size + 6 / view.scale;                 // the tip is as far from them as a tap can be
    const all = HINT.taps.flatMap(tap => HINT.ways.filter(way => Math.abs(tap - way) < 1).map(way => ({ tap, way, x: one.x + Math.sin(tap) * far, y: one.y + Math.cos(tap) * far })));
    return all.map(at => ({ ...at, free: freeAround(room.box, heads, at) })).sort((a, b) => b.free - a.free)[0];
  }

  // How much room a thumb has there: up to the next face, and up to the edge of the picture. A bit of room is enough. Then it stands almost upright, and it points at them.
  function freeAround(box, heads, { x, y, tap, way }) {
    const size = thumbSize(box), long = HINT.long * size, half = HINT.half * size, out = HINT.out / view.scale, end = x + Math.sin(way) * long;
    const toHead = head => Math.min(...[0, 0.33, 0.67, 1].map(part => Math.hypot(mix(x, end, part) - head.x, y + Math.cos(way) * long * part - head.y))) - head.size - half;
    return Math.min(HINT.room / view.scale, end - half + out - box.left, box.right + out - end - half, ...heads.map(toHead)) - Math.abs(way) * 4 - Math.abs(tap - way) * 4;
  }

  // Where all the heads are right now, yours, too. Who folds has it down at the side.
  function headsNow(room) {
    const { my } = room, { you } = roomPlace(room);
    return [...tapPlaces(room), { id: "you", x: you.x, floor: you.y, big: you.size }].map(({ id, x, floor, big }) => {
      const now = stillMixed(my.round, id) ? my.round.mixed[id] : my.move, side = now.pose !== "foldDown" ? 0 : now.flip ? -28 : 28;
      return { x: x + side * big, y: floor - (HINT.heads[now.pose] || 85) * big, size: 26 * big };
    });
  }
})();
