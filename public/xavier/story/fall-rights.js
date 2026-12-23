// ============================================================
//  FALL 2025, beat 4: SCOOT CLOSER.
//  The same evening, in the studio on Morgan Street. Tonight
//  nobody does yoga. The neighbors came to learn their rights,
//  and there are more neighbors than chairs.
//
//  In this file:  1. numbers     2. where things stand
//                 3. one hand    4. the beats
//                 5. drawing     6. the paintings
//
//  Try this: change PEOPLE, or draw something else for the kids.
// ============================================================

(function () {
  const kit = Art.kit;
  const { inked, toy, roundBox, circle, oval, polygon, box, line, hash, pick, lighter, darker } = kit;

  // ==========================================================
  //  1. NUMBERS TO PLAY WITH
  // ==========================================================

  const WALK_IN = 1.9;               // seconds from the door to a chair
  const DIP = 0.5;                   // seconds until it is dark, between the room and the sidewalk
  const MAT_ON = 1.5;                // seconds you pull until the mat sits on your back
  const GRAY = { start: 0.1, evening: 0.05 };                                     // how gray it still is

  // Four of the neighbors you meet again on the sidewalk. Two of them had a paper bag from the cart this afternoon.
  const PAINTER = { ...People.make(5947, "street", "shoes"), hairdo: "cap", top: "#f4efe6", bottom: "#dcd5c8", cut: "pants" };
  const MAIL = { ...People.make(5945, "street", "shoes"), hairdo: "cap", top: "#5b8fc9", bottom: "#33415e", cut: "shorts", glasses: true };
  const BUN = { ...People.make(5953, "street", "shoes"), hairdo: "bun" };
  const FILMER = People.make(5977, "street", "shoes");

  // Eight neighbors sit in a half circle. wide and tall: x as a part of the picture, and steps up from the bottom.
  // The last three have no chair yet.
  const PEOPLE = [
    { look: BUN,                                   wide: [0.36, 140], tall: [0.27, 334] },
    { look: People.make(5946, "street", "wheels"), wide: [0.2, 100],  tall: [0.27, 212] },         // she brings her own seat
    { look: FILMER,                                wide: [0.64, 140], tall: [0.75, 326] },
    { look: People.make(5965, "street", "shoes"),  wide: [0.8, 100],  tall: [0.74, 206] },
    { look: PAINTER,                               wide: [0.1, 62],   tall: [0.09, 160] },
    { look: People.make(5978, "street", "shoes"),  wide: [0.28, 118], tall: [0.09, 292], gap: "one" },
    { look: MAIL,                                  wide: [0.72, 118], tall: [0.91, 292], gap: "two" },
    { look: People.make(5963, "street", "shoes"),  wide: [0.9, 62],   tall: [0.91, 160], gap: "three" }
  ];
  const KIDS = [
    { ...People.make(5948, "street", "shoes"), hairdo: "braids", top: "#f2b134", size: 0.62, head: 1.28 },
    { ...People.make(5949, "street", "shoes"), hairdo: "curls", top: "#d9567a", size: 0.54, head: 1.34 },
    { ...People.make(5961, "street", "shoes"), hairdo: "short", top: "#4c86c6", size: 0.58, head: 1.3 }
  ];
  const CARD_LADY = People.make(5973, "street", "shoes");
  // Four people go home. Everybody has another good place for a card.
  const GOING_HOME = [
    { id: "hat",   look: PAINTER, wide: [0.57, 84], tall: [0.13, 256] },
    { id: "phone", look: FILMER,  wide: [0.69, 66], tall: [0.38, 240] },
    { id: "sock",  look: MAIL,    wide: [0.81, 84], tall: [0.63, 256] },
    { id: "ear",   look: BUN,     wide: [0.92, 66], tall: [0.87, 240] }
  ];
  // Where the mat sits on you. Somebody without shoulders, like Xochi, carries it on top.
  const ON_BACK = { x: -1, y: 49, turn: 1.2 }, ON_TOP = { x: 0, y: 92, turn: 1.57 };
  const CHAIR_COLORS = ["#e4572e", "#17706a", "#f2b134", "#4c86c6"];

  // ==========================================================
  //  2. WHERE THINGS STAND
  //  We ask every time, because a phone can turn.
  // ==========================================================

  // From a table row to a place in the picture.
  const placeIn = (box, [part, up]) => ({ x: box.wide * part, y: box.bottom - up });

  function places(room) {
    const { box } = room, { wide, bottom, upright: tall } = box, small = wide < 1000 && !tall;
    const { floor, window: glass } = studioPlaces(box);                           // the same wall as in every studio room
    const here = (wideAt, tallAt) => placeIn(box, tall ? tallAt : wideAt);
    return {
      wide, bottom, tall, small, floor, glass, here, size: tall ? 1.12 : small ? 0.86 : 0.98,
      door: { x: wide * (tall ? 0.13 : 0.085), wide: tall ? 104 : 88, tall: tall ? 240 : 186 },
      teacher: { x: wide * (tall ? 0.26 : small ? 0.19 : 0.155), y: floor + 18, size: tall ? 1.3 : 1.15 },
      pad: { x: wide * (tall ? 0.415 : 0.45), y: floor + (tall ? 26 : 22), size: tall ? 1.12 : 0.98 },
      vanessa: { x: wide * (tall ? 0.575 : small ? 0.56 : 0.535), y: floor + (tall ? 34 : 28), size: tall ? 1.4 : 1.2 },
      food: { x: wide * (tall ? 0.868 : small ? 0.76 : 0.71), y: floor + 12, size: tall ? 0.76 : small ? 0.8 : 1 },
      mat: matPlace(glass, floor, tall, small),
      you: { ...here([small ? 0.42 : 0.43, 18], [0.37, 34]), size: tall ? 1.65 : small ? 1.3 : 1.42 },
      pile: here([small ? 0.33 : 0.35, 20], [0.12, 46]),
      kids: { ...here([0.58, 20], [0.71, 76]), apart: tall ? 58 : small ? 46 : 62 },
      mats: [here([small ? 0.44 : 0.46, 128], [0.4, 228]), here([small ? 0.58 : 0.55, 128], [0.6, 228])]
    };
  }

  // Doña Meche's mat leans by the window, where the food table does not hide it. In a narrow picture that is right under the glass.
  function matPlace(glass, floor, tall, small) {
    const left = glass.x - glass.wide / 2, right = glass.x + glass.wide / 2;
    if (tall) return { x: left + 12, y: floor + 6, size: 1.55 };
    return small ? { x: right - 36, y: floor + 6, size: 1.15 } : { x: left - 30, y: floor + 2, size: 1.22 };
  }

  function outside(room) {
    const { box } = room, { wide, bottom, upright: tall } = box, small = wide < 1000 && !tall, wall = bottom - (tall ? 400 : 150);
    const here = (wideAt, tallAt) => placeIn(box, tall ? tallAt : wideAt);
    return {
      wide, bottom, tall, small, wall, curb: wall + (tall ? 128 : 54), here, size: tall ? 1.3 : small ? 1.05 : 1.2,
      door: { x: wide * (tall ? 0.27 : 0.17), wide: tall ? 176 : 144, tall: tall ? 262 : 196 },
      you: { ...here([0.29, 26], [0.2, 56]), size: tall ? 1.7 : small ? 1.4 : 1.5 },
      lady: { ...here([small ? 0.46 : 0.43, 30], [0.57, 64]), size: tall ? 1.45 : small ? 1.2 : 1.3 },
      teacher: { ...here([small ? 0.44 : 0.41, 28], [0.55, 66]), size: tall ? 1.6 : small ? 1.35 : 1.45 }
    };
  }

  const ease = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const since = (room, when) => when === null || when === undefined ? -1 : room.time - when;      // seconds since it happened, or -1
  const isOut = room => since(room, room.my.out) >= DIP;

  // Everybody sits a little wider at first. Every new chair makes the circle closer.
  function seatOf(room, at, i) {
    const one = PEOPLE[i], spot = at.here(one.wide, one.tall), chairs = ["one", "two", "three"].filter(id => room.my.got[id] !== undefined).length;
    return { x: spot.x + (at.wide / 2 - spot.x) * 0.025 * chairs, y: spot.y, left: spot.x < at.wide / 2 };
  }
  // On the way from the door to the chair.
  function neighborNow(room, at, i) {
    const seat = seatOf(room, at, i), came = room.my.came[i];
    if (came === null) return null;
    const part = ease(since(room, came) / WALK_IN), from = { x: at.door.x, y: at.floor + 8 };
    return { x: from.x + (seat.x - from.x) * part, y: from.y + (seat.y - from.y) * part, left: seat.left, walks: part < 0.98 };
  }


  // ==========================================================
  //  3. ONE HAND THAT ONLY THIS ROOM HAS
  //  (fallGive, for the chairs, the mats and the cards, lives in fall-cart.js.)
  // ==========================================================

  // Pull down and hold: the mat goes on your back. A pull is quick. A finger, a key or a button that just holds works, too.
  addHand("fallMatOn", {
    fingerIsRight: true,
    shows: () => SHOW_MOVES.foldDown,
    step(room, beat, dt) {
      const { my, finger } = room, pulls = finger && (finger.y - finger.startY > 30 || finger.name === "spin");
      if (finger && room.beatTime > 0.8) my.matOn = Math.min(1, my.matOn + dt / MAT_ON * (pulls ? 1.6 : 1));
      if (my.matOn >= 1) room.done();
    },
    together(room, beat, part) { room.my.matOn = Math.max(room.my.matOn, part); },
    play() { return [["wait", 0.9], ["hold", MAT_ON + 0.2]]; }
  });


  // ==========================================================
  //  4. THE BEATS
  // ==========================================================

  const Give = HANDS.fallGive;                                                    // it brings two helpers: spots and inHand
  const youAreHer = () => heroNow().id === "margarita";                           // then you have the door tonight, and the ring is on you
  const teacherSpot = room => {
    const at = places(room), teacher = youAreHer() ? at.you : at.teacher;
    return [{ id: "teacher", x: teacher.x, y: teacher.y - 56 * teacher.size, size: 56 }];
  };
  const padSpot = room => { const { pad } = places(room); return [{ id: "pad", x: pad.x, y: pad.y - 112 * pad.size, size: 58 }]; };
  const kidAt = (at, i) => ({ x: at.kids.x + (i - 1) * at.kids.apart, y: at.kids.y });
  const paperSpots = room => {
    const at = places(room), hidden = [0, 1, 2].filter(i => room.my.shown[i] === null);
    return hidden.map(i => ({ id: "paper" + i, x: kidAt(at, i).x, y: at.kids.y - 36, size: 30 }));
  };

  // Three things you slide: a chair into each gap, two mats, and the cards.
  const chairSpots = room => {
    const at = places(room), pile = { id: "from", x: at.pile.x, y: at.pile.y - 36, size: 44 };
    const gaps = PEOPLE.map((one, i) => ({ id: one.gap, ...seatOf(room, at, i) })).filter(one => one.id);
    return Give.spots(room, pile, gaps.map(gap => ({ id: gap.id, x: gap.x, y: gap.y - 34, size: 42 })));
  };
  const matSpots = room => {
    const at = places(room), pile = { id: "from", x: at.pile.x, y: at.pile.y - 30, size: 44 };
    return Give.spots(room, pile, at.mats.map((mat, i) => ({ id: "mat" + i, x: mat.x, y: mat.y, size: 44 })));
  };
  const cardSpots = room => {
    const at = outside(room), stack = { id: "from", ...stackAt(at), size: at.tall ? 40 : 36 };
    return Give.spots(room, stack, GOING_HOME.map(one => {
      const spot = at.here(one.wide, one.tall);
      return { id: one.id, x: spot.x, y: spot.y - 56 * at.size, size: 44 };
    }));
  };
  // She holds the stack far out, by its end. So her face stays free.
  function stackAt(at) {
    const { x, y, size } = at.lady, hand = handSpot(CARD_LADY, "handOut", x, y, { size, flip: true });
    return { x: hand.x - 20, y: hand.y - 2 };
  }
  const pocketSpot = room => { const { you } = outside(room); return [{ id: "pocket", x: you.x + 8, y: you.y - 48 * you.size, size: 56 }]; };
  const backOf = () => heroNow().noArms ? ON_TOP : ON_BACK;

  function comeIn(room, who) { who.forEach((i, n) => { if (room.my.came[i] === null) room.my.came[i] = room.time + n * 0.35; }); }
  const COME_IN = [[0, 2, 1], [3, 4], [5, 6, 7]];                                 // who comes through the door after each hola

  const beats = [
    // ---------- inside ----------
    { say: "That fall, LSP opened the studio doors to the neighborhood." },

    { hand: "tap", times: 3, spots: teacherSpot, sound: "join", say: "Your teacher has the door. She says hola with both hands.",
      each(room) { const { my } = room; my.hola = room.time; comeIn(room, COME_IN[my.holas++] || []); },
      done: room => COME_IN.forEach(who => comeIn(room, who)) },
    { say: "Tonight is not yoga. Tonight, neighbors learn their rights." },

    { hand: "tap", times: 3, spots: padSpot, sound: "paper", say: "Vanessa is up front tonight. She has the big paper and the marker.",
      each(room) { room.my.page.push(room.time); },
      done: room => { while (room.my.page.length < 3) room.my.page.push(room.time); } },
    { say: "First we listen. Then we eat.", start: room => { room.my.points = room.time; }, done: room => { room.my.points = null; } },

    { hand: "tap", times: 3, spots: paperSpots, sound: "chime", say: "Rights are promises the law makes to every person.",
      each(room, id) { room.my.shown[id[5]] = room.time; },
      done: room => { room.my.shown = room.my.shown.map(when => when ?? room.time); } },

    { hand: "fallGive", spots: chairSpots, say: "More people than chairs. Scoot a little closer.",
      start: room => { Object.assign(room.my, { got: {}, pile: "chairs" }); },
      each: () => Sound.play("tick"),
      done: room => { for (const id of ["one", "two", "three"]) room.my.got[id] ??= room.time; room.my.pile = null; } },
    { hand: "fallGive", spots: matSpots, say: "Slide two mats out.",
      start: room => { room.my.pile = "mats"; },
      each: () => Sound.play("mat"),
      done: room => { for (const id of ["mat0", "mat1"]) room.my.got[id] ??= room.time; Object.assign(room.my, { pile: null, kidsMove: room.time }); } },

    { hand: "breathe", say: "One breath. The whole room.", start: () => Sound.play("breathe"), done: room => { room.my.breathed = true; Sound.play("bowl"); } },

    // ---------- and then, on the sidewalk ----------
    { say: "A neighbor brought little cards. They say: I know my rights.",
      start: room => { room.my.out = room.time; },
      done: room => { room.my.out = Math.min(room.my.out, room.time - DIP); } },
    { hand: "fallGive", spots: cardSpots, say: "Pass them on!",
      each: () => Sound.play("paper"),
      done: room => { for (const one of GOING_HOME) room.my.got[one.id] ??= room.time; room.my.goHome = room.time; } },
    { hand: "tap", spots: pocketSpot, sound: "paper", say: "Two are left. One for your pocket, one to give away.",
      start: room => { room.my.two = room.time; }, done: room => { room.my.pocket = room.time; } },
    { hand: "fallMatOn", move: "foldDown", say: ["Doña Meche's mat! Let's take class to her.", "Pull down and hold."],
      start: room => { room.my.teacherOut = room.time; },
      done: room => { Object.assign(room.my, { matOn: 1, matDone: room.time }); Sound.play("mat"); } },
    { slow: true, seconds: 3.5 }                                                 // a quiet look at you, with her mat
  ];

  // null means: this did not happen yet. Later it is the second when it happened.
  function start() {
    return {
      gray: GRAY.start, came: Array(8).fill(null), holas: 0, hola: null,          // the door
      page: [], points: null, shown: [null, null, null],                          // the big paper, and what the kids drew
      got: {}, pile: null, picked: false, pickedBy: null, aim: 0, kidsMove: null, breathed: false,              // chairs, mats, one breath
      out: null, goHome: null, two: null, pocket: null, teacherOut: null, matOn: 0, matDone: null               // the sidewalk
    };
  }

  function step(room, dt) {
    const { my } = room, wants = my.breathed ? 0 : my.shown.every(when => when !== null) ? GRAY.evening : GRAY.start;
    my.gray += (wants - my.gray) * Math.min(1, dt);
  }


  // ==========================================================
  //  5. DRAWING
  // ==========================================================

  function draw(brush, room, t) {
    if (isOut(room)) drawOutside(brush, room, outside(room), t); else drawInside(brush, room, places(room), t);
    const { left, top, wide, tall } = room.box, dark = darkness(room);
    if (dark > 0) box(brush, left, top, wide, tall, "rgba(28, 20, 46, " + dark + ")");
  }

  function darkness(room) {
    const time = since(room, room.my.out);
    return time < 0 ? 0 : time < DIP ? time / DIP : Math.max(0, 1 - (time - DIP) / 0.7);
  }

  function shade(brush, x, y, wide) { brush.beginPath(); oval(brush, x, y + 1, wide, wide * 0.2); brush.fillStyle = "rgba(43, 27, 51, 0.22)"; brush.fill(); }

  function person(brush, who, pose, x, y, t, size, more) {
    if (who === heroNow().id) return false;                                       // you are her tonight, so she is not here twice
    shade(brush, x, y, 22 * size);
    return drawPerson(brush, who, pose, x, y, t, { size, ...more });
  }

  function grayAir(brush, room) {
    const { left, top, wide, tall } = room.box;
    if (room.my.gray > 0.01) box(brush, left, top, wide, tall, "rgba(92, 92, 118, " + room.my.gray * 0.72 + ")");
  }

  // ---------- inside ----------

  function drawInside(brush, room, at, t) {
    const { my } = room, list = [], add = (y, paint) => list.push({ y, paint });
    room.painted(brush, "inside", paintInside);
    grayAir(brush, room);
    drawPad(brush, room, at);
    if (my.breathed || room.beat.hand === "breathe") drawRoomRing(brush, room, at);
    add(at.food.y, () => drawFood(brush, room, at, t));
    add(at.teacher.y, () => drawTeacherInside(brush, room, at, t));
    add(at.vanessa.y, () => drawVanessa(brush, room, at, t));
    PEOPLE.forEach((one, i) => addNeighbor(brush, room, at, i, add, t));
    addMatsAndKids(brush, room, at, add, t);
    if (my.pile) add(at.pile.y, () => drawPile(brush, room, at));
    add(at.you.y, () => drawYou(brush, room, at.you, t));
    list.sort((a, b) => a.y - b.y).forEach(one => one.paint());                  // from the back to the front
    if (my.points !== null) drawPointing(brush, room, at);
  }

  function drawTeacherInside(brush, room, at, t) {
    const { x, y, size } = at.teacher, said = since(room, room.my.hola), hola = said >= 0 && said < 1.3;
    person(brush, "margarita", hola ? "cheer" : "wave", x, y, t, size, { flip: x > at.door.x });
  }

  function addNeighbor(brush, room, at, i, add, t) {
    const one = PEOPLE[i], seat = seatOf(room, at, i), now = neighborNow(room, at, i), rolls = one.look.legs === "wheels";
    const hasChair = one.gap ? room.my.got[one.gap] !== undefined : !rolls;
    if (hasChair) add(seat.y - 0.5, () => drawChair(brush, seat.x, seat.y, at.size * 1.15, CHAIR_COLORS[i % 4]));
    if (!now) return;
    const sits = !now.walks && (hasChair || rolls), breathes = room.beat.hand === "breathe";
    const pose = now.walks ? "walk" : !sits ? "stand" : rolls ? breathes ? "breathe" : "stand" : breathes ? "fallChairBreath" : "fallChair";
    const flip = now.walks ? now.x > seat.x : !now.left;
    add(now.y, () => {
      if (!sits || rolls) shade(brush, now.x, now.y, 22 * at.size);
      drawPerson(brush, one.look, pose, now.x, now.y, t + i * 0.7, { size: at.size, flip, face: breathes ? "closed" : "" });
    });
  }

  // Sitting on a chair: feet on the floor, hands on the knees. For the breath the hands come together.
  function onChair(t, hands) {
    const air = Math.sin(t * 1.4) * 0.8;
    return { hip: [0, -34], chest: [1, -55 - air], head: [2, -73 - air], kneeL: [-5, -27], kneeR: [13, -26], footL: [-6, 0], footR: [14, 0], ...hands(air) };
  }
  const onKnees = air => ({ elbowL: [-13, -44 - air], elbowR: [14, -43 - air], handL: [-5, -33], handR: [12, -33] });
  const palms = air => ({ elbowL: [-14, -45 - air], elbowR: [15, -45 - air], handL: [0, -49 - air], handR: [4, -50 - air] });
  People.addPose("fallChair", t => onChair(t, onKnees));
  People.addPose("fallChairBreath", t => onChair(t, palms));

  // x, y is the floor. A folding chair, seen from the front.
  function drawChair(brush, x, y, size, color) {
    shade(brush, x, y, 24 * size);
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    for (const side of [-1, 1]) {
      kit.inkedLine(brush, side * 15, -56, side * 15, 0, 3.4, "#8d93a3");
      kit.inkedLine(brush, side * 10, -22, side * 18, -3, 3, "#6b7080");
    }
    inked(brush, () => roundBox(brush, -18, -58, 36, 14, 4), color, 3.5);
    inked(brush, () => roundBox(brush, -20, -26, 40, 8, 4), lighter(color, 0.12), 3.5);
    brush.restore();
  }

  function drawFoldedChair(brush, x, y, size, turn, color) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    for (const side of [-1, 1]) kit.inkedLine(brush, side * 14, -66, side * 14, 0, 3.4, "#8d93a3");
    inked(brush, () => roundBox(brush, -17, -68, 34, 15, 4), color, 3.5);
    inked(brush, () => roundBox(brush, -17, -46, 34, 30, 4), lighter(color, 0.12), 3.5);
    brush.restore();
  }

  // What you slide: the last three chairs, and then two mats.
  function drawPile(brush, room, at) {
    const { my } = room, { x, y } = at.pile, chairs = my.pile === "chairs", ids = chairs ? ["one", "two", "three"] : ["mat0", "mat1"];
    const left = ids.filter(id => my.got[id] === undefined).length - (my.picked ? 1 : 0);
    if (left > 0) shade(brush, x, y, 34);
    for (let i = left - 1; i >= 0; i--) {
      if (chairs) drawFoldedChair(brush, x - 12 + i * 13, y - i * 3, at.size * 0.95, 0.1 * (i - 1), CHAIR_COLORS[i]);
      else drawRoll(brush, x - 14 + i * 28, y - 20 * at.size, at.size * 1.2, 0.1, i ? "#e4572e" : "#4c86c6");
    }
    if (!my.picked) return;
    const hand = Give.inHand(room, { x, y: y - 36 });
    if (chairs) drawFoldedChair(brush, hand.x, hand.y + 34, at.size, 0.12, CHAIR_COLORS[left]);
    else drawRoll(brush, hand.x, hand.y, at.size * 1.2, 0.5, left ? "#e4572e" : "#4c86c6");
  }

  // ---------- Vanessa and the big paper ----------

  function drawVanessa(brush, room, at, t) {
    const { my } = room, { x, y, size } = at.vanessa, points = since(room, my.points), busy = my.page.some(when => since(room, when) < 0.7);
    const flip = points >= 0 ? points < 2.6 : room.beat.hand !== "breathe" && (busy || my.page.length < 3);
    const is = person(brush, "vanessa", points >= 0 || busy ? "handOut" : room.beat.hand === "breathe" ? "breathe" : "talk", x, y, t, size, { flip });
    if (!is) return;                                                             // you are Vanessa? Then the marker is yours tonight
    const side = flip ? -1 : 1, inHair = !busy;
    drawMarker(brush, x - side * (inHair ? 15 : -31) * size, y - (inHair ? 92 : 54) * size, size * 0.9, side * (inHair ? -0.7 : 0.6));
  }

  function drawMarker(brush, x, y, size, turn) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -3.5, -15, 7, 26, 3), "#e4572e", 2.6);
    inked(brush, () => roundBox(brush, -3.5, -15, 7, 9, 3), "#fff4e1", 2.6);
    brush.restore();
  }

  // Every tap draws one more picture: a paper with lines, people, a heart.
  function drawPad(brush, room, at) {
    const { x, y, size } = at.pad;
    shade(brush, x, y, 50 * size);
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    for (const side of [-1, 1]) kit.inkedLine(brush, side * 26, -150, side * 44, 0, 6, "#b9794a");
    toy(brush, () => roundBox(brush, -56, -178, 112, 128, 5), "#fffdf6", 4, kit.INK, () => {
      box(brush, -56, -178, 112, 10, "#e4572e");
      box(brush, -56, -58, 112, 8, "#e6ded0");
    });
    inked(brush, () => roundBox(brush, -60, -54, 120, 8, 3), "#8a5a34", 3.5);
    room.my.page.slice(0, 3).forEach((when, i) => {
      const grow = Math.max(0.05, ease(since(room, when) / 0.5));
      brush.save();
      brush.translate([-27, 26, 0][i], [-134, -134, -88][i]);
      brush.scale(grow, grow);
      [drawPagePaper, drawPagePeople, drawPageHeart][i](brush);
      brush.restore();
    });
    brush.restore();
  }

  function drawPagePaper(brush) {
    inked(brush, () => roundBox(brush, -15, -20, 30, 38, 3), "#ffe9b4", 3.5);
    for (let i = 0; i < 4; i++) line(brush, -9, -11 + i * 8, i === 3 ? 2 : 9, -11 + i * 8, 3, kit.INK);
  }
  function drawPagePeople(brush) {
    [[-15, "#e4572e", 0.85], [15, "#4c86c6", 0.85], [0, "#17b890", 1]].forEach(([x, color, size]) => {
      const half = 10 * size, top = -6 * size;
      inked(brush, () => {
        brush.moveTo(x - half, 18);
        brush.quadraticCurveTo(x - half, top, x, top);
        brush.quadraticCurveTo(x + half, top, x + half, 18);
        brush.closePath();
      }, color, 3);
      inked(brush, () => circle(brush, x, -12 * size, 7 * size), "#ffe9b4", 3);
    });
  }
  function drawPageHeart(brush) {
    inked(brush, () => { brush.moveTo(0, 19); brush.bezierCurveTo(-34, -2, -19, -25, 0, -9); brush.bezierCurveTo(19, -25, 34, -2, 0, 19); }, "#ff5d8f", 3.5);
  }

  // ---------- first we listen, then we eat ----------

  function drawPointing(brush, room, at) {
    const time = since(room, room.my.points), chairs = time < 2.6, grow = 1 + Math.sin(room.time * 5) * (calmMotion ? 0 : 0.04);
    const spots = chairs ? [0, 2].map(i => ({ ...seatOf(room, at, i), size: 44 * at.size })) : [{ x: at.food.x, y: at.food.y - 14, size: 92 * at.food.size }];
    for (const { x, y, size } of spots) {
      brush.beginPath();
      oval(brush, x, y - 30 * at.size, size * grow, size * 0.86 * grow);
      brush.lineWidth = 6;
      brush.strokeStyle = "#ffd23f";
      brush.stroke();
    }
  }

  // The table with food. Somebody small can not wait.
  function drawFood(brush, room, at, t) {
    const { x, y, size } = at.food, sneak = Math.max(0, Math.sin(t * 0.9)) ** 3;
    shade(brush, x, y, 84 * size);
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    drawFoodPot(brush, -40, -44, t);
    inked(brush, () => oval(brush, 18, -47, 32, 8), "#fff4e1", 3.5);
    for (let i = 0; i < 5; i++) inked(brush, () => roundBox(brush, -6 + i * 10, -60 + (i % 2) * 4, 12, 13, 5), "#f5e2ae", 3);
    if (room.my.kidsMove === null) {                                             // a small hand comes up behind the plate, and goes away again
      kit.inkedLine(brush, 62, -36, 56 - sneak * 14, -44 - sneak * 14, 6, "#b9794a");
    }
    toy(brush, () => { polygon(brush, [-84, -42, 84, -42, 88, -2, -88, -2]); }, "#e8705a", 4, kit.INK, () => {
      for (let i = 0; i < 9; i++) { brush.beginPath(); circle(brush, -80 + i * 20, -2, 10); brush.fillStyle = i % 2 ? "#ffd23f" : "#fff4e1"; brush.fill(); }
    });
    inked(brush, () => roundBox(brush, -90, -47, 180, 9, 4), "#fff4e1", 4);
    brush.restore();
  }

  function drawFoodPot(brush, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const part = (t * (calmMotion ? 0.12 : 0.25) + i / 3) % 1;
      brush.globalAlpha = Math.sin(part * Math.PI) * 0.4;
      brush.beginPath();
      circle(brush, x + (i - 1) * 9 + Math.sin(part * 5 + i) * 6, y - 40 - part * 40, 6 + part * 9);
      brush.fillStyle = "#fffaf0";
      brush.fill();
    }
    brush.globalAlpha = 1;
    const pot = [x - 24, y - 32, x + 24, y - 32, x + 21, y, x - 21, y];
    toy(brush, () => polygon(brush, pot), "#17706a", 3.5, kit.INK, () => box(brush, x - 17, y - 28, 4, 22, "rgba(255, 255, 255, 0.4)"));
    inked(brush, () => roundBox(brush, x - 27, y - 37, 54, 7, 3), "#2f8f83", 3);
  }

  // ---------- the kids ----------

  function addMatsAndKids(brush, room, at, add, t) {
    const { my } = room, moved = ease(since(room, my.kidsMove) / 1.4), k = at.size;
    at.mats.forEach((mat, i) => {
      const got = my.got["mat" + i];
      if (got !== undefined) add(at.floor + 40, () => drawOpenMat(brush, mat, k, ease(since(room, got) / 0.6), i ? "#e4572e" : "#4c86c6"));
    });
    KIDS.forEach((look, i) => {
      const from = kidAt(at, i), mat = at.mats[i > 0 ? 1 : 0], to = { x: mat.x + [0, -18, 20][i] * k, y: mat.y + [2, 0, 4][i] };
      const x = from.x + (to.x - from.x) * moved, y = from.y - 10 + (to.y - from.y + 10) * moved, shows = since(room, my.shown[i]);
      const walks = moved > 0 && moved <= 0.97, pose = walks ? "walk" : room.beat.hand === "breathe" ? "breathe" : "sit";
      add(moved ? y : at.kids.y - 2, () => {
        drawPerson(brush, look, pose, x, moved ? y : y - 14, t + i, { size: k * 1.08, flip: moved > 0 && i === 0 });
        if (shows >= 0 && !moved) drawKidPicture(brush, i, x, y - (62 + Math.sin(Math.min(1, shows) * Math.PI) * 14) * k, 0.62 + 0.38 * ease(shows / 0.4), k);
      });
    });
    if (moved < 1) add(at.kids.y, () => drawKidsTable(brush, room, at, 1 - moved));
  }

  function drawOpenMat(brush, mat, size, part, color) {
    brush.save();
    brush.translate(mat.x - 42 * size, mat.y);
    inked(brush, () => polygon(brush, [7 * size, -9 * size, (7 + 72 * part) * size, -9 * size, (1 + 84 * part) * size, 9 * size, 0, 9 * size]), color, 3.5);
    line(brush, 8 * size, 5 * size, (74 * part + 4) * size, 5 * size, 2, "rgba(255, 255, 255, 0.35)");
    if (part < 1) inked(brush, () => circle(brush, 84 * part * size, 0, 8 * size), darker(color, 0.1), 3.5);
    brush.restore();
  }

  // Low, so small people can sit on the floor.
  function drawKidsTable(brush, room, at, alpha) {
    const { x, y, apart } = at.kids, half = apart * 1.5 + 8;
    brush.save();
    brush.globalAlpha = alpha;
    shade(brush, x, y + 6, half);
    for (const side of [-1, 1]) kit.inkedLine(brush, x + side * (half - 14), y - 20, x + side * (half - 10), y + 4, 8, "#8a5a34");
    const top = [x - half + 10, y - 44, x + half - 10, y - 44, x + half, y - 18, x - half, y - 18];
    toy(brush, () => polygon(brush, top), "#e6b27a", 4, kit.INK, () => box(brush, x - half, y - 22, half * 2, 5, "#b9794a"));
    for (let i = 0; i < 3; i++) {
      const px = kidAt(at, i).x;
      if (room.my.shown[i] === null) drawKidPaper(brush, i, px, y - 31);
      kit.inkedLine(brush, px + apart * 0.32, y - 27, px + apart * 0.44, y - 35, 3.4, ["#e4572e", "#17b890", "#7a5bb0"][i]);      // a crayon
    }
    brush.restore();
  }

  function drawKidPaper(brush, i, x, y) {
    inked(brush, () => polygon(brush, [x - 15, y - 8, x + 13, y - 8, x + 16, y + 8, x - 18, y + 8]), "#fffdf6", 3);
    line(brush, x - 8, y + 2, x + 6, y - 2, 3, ["#f2b134", "#8a5a34", "#17b890"][i]);
  }

  // What they drew: the sun, a dog, and a tamal with legs.
  function drawKidPicture(brush, i, x, y, grow, size) {
    brush.save();
    brush.translate(x, y);
    brush.rotate([-0.08, 0.05, 0.1][i]);
    brush.scale(grow * size * 1.05, grow * size * 1.05);
    inked(brush, () => roundBox(brush, -23, -19, 46, 38, 3), "#fffdf6", 3.5);
    if (i === 0) {
      for (let k = 0; k < 8; k++) line(brush, Math.cos(k * 0.785) * 9, Math.sin(k * 0.785) * 9, Math.cos(k * 0.785) * 15, Math.sin(k * 0.785) * 15, 2.6, "#f2b134");
      inked(brush, () => circle(brush, 0, 0, 8), "#ffd23f", 2.4);
    } else if (i === 1) {
      for (const dx of [-9, -4, 5, 10]) line(brush, dx, 4, dx, 13, 2.8, "#8a5a34");
      inked(brush, () => roundBox(brush, -12, -4, 24, 10, 5), "#c98a4b", 2.4);
      inked(brush, () => circle(brush, 13, -7, 6), "#c98a4b", 2.4);
      line(brush, -12, -2, -17, -10, 2.8, "#8a5a34");
    } else {
      for (const dx of [-4, 5]) { line(brush, dx, 6, dx, 14, 2.6, kit.INK); line(brush, dx, 14, dx + 4, 14, 2.6, kit.INK); }
      inked(brush, () => roundBox(brush, -9, -13, 18, 21, 7), "#f5e2ae", 2.6);
      inked(brush, () => roundBox(brush, -10, -8, 20, 4, 2), "#e4572e", 2);
      for (const dx of [-3, 4]) { brush.beginPath(); circle(brush, dx, 0, 1.6); brush.fillStyle = kit.INK; brush.fill(); }
    }
    brush.restore();
  }

  // ---------- one breath: the ring goes around the whole room ----------

  function drawRoomRing(brush, room, at) {
    const part = room.my.breathed ? 1 : Math.min(1, room.still / BREATH_LONG), air = calmMotion ? 0 : roomBreath(room) * 12;
    const top = at.floor - 34, middle = (top + at.bottom) / 2 + 6, from = -Math.PI / 2, wide = at.wide * 0.47 + air, tall = (at.bottom - top) / 2 - 12 + air * 0.4;
    brush.save();
    brush.globalAlpha = room.my.breathed ? 0.6 : 1;
    brush.lineWidth = 9;
    brush.lineCap = "round";
    brush.strokeStyle = "#ffd23f";
    brush.beginPath();
    brush.ellipse(at.wide / 2, middle, wide, tall, 0, from, from + Math.PI * 2 * Math.max(0.01, part));
    brush.stroke();
    brush.restore();
  }

  // ---------- you ----------

  function youDo(room) {
    const { my, beat } = room;
    if (room.beatNow === 0 && room.beatTime < 1.6) return "walk";
    if (beat.hand === "breathe") return "breathe";
    if (since(room, my.hola) >= 0 && since(room, my.hola) < 1.2) return youAreHer() ? "cheer" : "wave";      // she says it with both hands
    if (my.matDone !== null && since(room, my.matDone) < 1.4) return "cheer";
    return my.picked || (my.two !== null && my.pocket === null) ? "handOut" : "stand";
  }

  function drawYou(brush, room, you, t) {
    const inside = !isOut(room), comes = room.beatNow === 0 ? ease(room.beatTime / 1.6) : 1;
    const x = inside ? you.x - (1 - comes) * room.box.wide * 0.25 : you.x, back = backOf();
    if (!inside && room.my.matOn >= 1) drawRoll(brush, x - back.x * you.size, you.y - back.y * you.size, you.size * 1.3, back.turn, matColor("meche"), true);
    person(brush, "you", youDo(room), x, you.y, t, you.size, { whistle: true });
  }

  // A rolled mat. Hers has a pink hair tie around the middle.
  function drawRoll(brush, x, y, size, turn, color, isHers) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -7.5, -26, 15, 46, 5), color, 2.6);
    line(brush, -3.4, -18, -3.4, 14, 1.8, "rgba(255, 255, 255, 0.35)");
    inked(brush, () => oval(brush, 0, -25, 7.5, 3.6), lighter(color, 0.2), 2.2);
    line(brush, -3, -25, 3, -24.6, 1.2, kit.INK);
    if (isHers) inked(brush, () => roundBox(brush, -9, -6, 18, 5.5, 2.6), "#ff5d8f", 2);
    brush.restore();
  }

  // ---------- the sidewalk ----------

  function drawOutside(brush, room, at, t) {
    const { my } = room, list = [], add = (y, paint) => list.push({ y, paint });
    room.painted(brush, "outside", paintOutside);
    grayAir(brush, room);
    GOING_HOME.forEach((one, i) => addGoingHome(brush, room, at, one, i, add, t));
    addLady(brush, room, at, add, t);
    if (my.teacherOut !== null) addTeacher(brush, room, at, add, t);
    add(at.you.y, () => { drawYou(brush, room, at.you, t); drawMyCards(brush, room, at); });
    list.sort((a, b) => a.y - b.y).forEach(one => one.paint());
    if (my.picked) { const hand = Give.inHand(room, stackAt(at)); drawCard(brush, hand.x, hand.y, 1.5, -0.1); }
    if ((my.teacherOut !== null || youAreHer()) && my.matOn < 1) drawMatOnItsWay(brush, room, at);
  }

  // They come out of the door, stop for a card, and go home.
  function addGoingHome(brush, room, at, one, i, add, t) {
    const { my } = room, spot = at.here(one.wide, one.tall), door = { x: at.door.x, y: at.wall + 14 }, got = since(room, my.got[one.id]);
    const part = ease((since(room, my.out) - DIP - i * 0.15) / 1.5), goes = Math.max(0, since(room, my.goHome) - 0.7 - i * 0.2);
    const x = door.x + (spot.x - door.x) * part + goes * goes * 120, y = door.y + (spot.y - door.y) * part;
    if (x > at.wide + 80) return;
    add(y, () => {
      const walks = part < 0.98 || goes > 0;
      person(brush, one.look, walks ? "walk" : got >= 0 && got < 1 ? "cheer" : one.id === "phone" ? "film" : "stand", x, y, t + i, at.size, { flip: !walks });
      if (got >= 0.35 && !(got < 1)) drawTuckedCard(brush, one.id, x, y, at.size * one.look.size, walks ? 1 : -1);
      else if (got >= 0 && got < 1) drawCard(brush, x, y - (92 + got * 8) * at.size, 1.3, Math.sin(got * 9) * 0.2);
    });
  }

  // In a hat, in a phone case, in a sock, behind an ear.
  function drawTuckedCard(brush, where, x, y, size, side) {
    const [dx, dy, turn] = { hat: [9, -86, 0.4], phone: [15, -70, 0], sock: [8, -13, 0.1], ear: [-10, -76, -0.5] }[where];
    drawCard(brush, x + side * dx * size, y + dy * size, size * (where === "phone" ? 0.62 : 0.55), side * turn);
  }

  function addLady(brush, room, at, add, t) {
    const { my } = room, goes = Math.max(0, since(room, my.goHome) - 0.6), pocketed = since(room, my.two), leaves = my.pocket === null ? 0 : since(room, my.pocket);
    const x = at.lady.x + leaves * leaves * 130, stack = 6 - GOING_HOME.filter(one => my.got[one.id] !== undefined).length - (my.picked ? 1 : 0);
    if (x > at.wide + 100) return;
    add(at.lady.y, () => {
      person(brush, CARD_LADY, leaves > 0 ? "walk" : goes > 0 && pocketed < 0 ? "stand" : "handOut", x, at.lady.y, t, at.lady.size, { flip: leaves <= 0 });
      if (pocketed >= 0) return;
      const hand = stackAt(at);
      for (let i = 0; i < stack; i++) drawCard(brush, hand.x - i * 2.5, hand.y - i * 3.5, 1.15, -0.12 + i * 0.05);
    });
  }

  // The last two are yours. One goes into your pocket. The other one looks out a little: it is for somebody.
  function drawMyCards(brush, room, at) {
    const { my } = room, { x, y, size } = at.you;
    if (my.two === null) return;
    const comes = ease(since(room, my.two) / 0.5), put = my.pocket === null ? 0 : ease(since(room, my.pocket) / 0.6);
    const from = stackAt(at), hand = handSpot("you", "handOut", x, y, { size }), pocket = { x: x + 9 * size, y: y - 31 * size };
    const show = i => {
      const hx = from.x + (hand.x + i * 24 - from.x) * comes, hy = from.y + (hand.y - i * 8 - from.y) * comes;
      drawCard(brush, hx + (pocket.x - hx) * put, hy + (pocket.y - hy) * put, 1.5 - put * 0.75, (i ? 0.16 : -0.1) + put * 0.1);
    };
    if (put < 1) show(0);
    show(1);
  }

  // The small card. On the big ones you can read the words.
  function drawCard(brush, x, y, size, turn) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -15, -10, 30, 20, 3), "#fffdf6", 2.6);
    box(brush, -15, -10, 30, 5, "#e4572e");
    if (size > 1.4) {
      brush.font = "800 5px ui-rounded, system-ui, sans-serif";
      brush.textAlign = "center";
      brush.fillStyle = kit.INK;
      brush.fillText("I know", 0, 1.4);
      brush.fillText("my rights.", 0, 7.2);
    } else { line(brush, -9, 0, 9, 0, 1.8, "#8d8797"); line(brush, -9, 5, 5, 5, 1.8, "#8d8797"); }
    brush.restore();
  }

  // Margarita comes out last. She puts out the light, and brings the green mat.
  function addTeacher(brush, room, at, add, t) {
    const { x, y, near } = teacherNow(room, at);
    add(y, () => person(brush, "margarita", near ? room.my.matOn >= 1 ? "wave" : "handOut" : "walk", x, y, t, at.teacher.size, { flip: near }));
  }
  // From the door to you.
  function teacherNow(room, at) {
    const part = ease((since(room, room.my.teacherOut) - 0.2) / 1.5), from = { x: at.door.x, y: at.wall + 14 };
    return { x: from.x + (at.teacher.x - from.x) * part, y: from.y + (at.teacher.y - from.y) * part, near: part > 0.98 };
  }

  // From her arms to your back.
  function drawMatOnItsWay(brush, room, at) {
    const { you } = at, { size } = at.teacher, on = ease(room.my.matOn), from = youAreHer() ? byTheDoor(at) : inHerArms(room, at);
    const back = backOf(), to = { x: you.x - back.x * you.size, y: you.y - back.y * you.size }, up = Math.sin(on * Math.PI) * 74 * you.size;
    const x = from.x + (to.x - from.x) * on, y = from.y + (to.y - from.y) * on - up;
    if (from.stands && on === 0) shade(brush, x + 3 * size, at.wall + 7 * size, 13 * size);
    drawRoll(brush, x, y, (size + (you.size - size) * on) * 1.3, from.turn + (back.turn - from.turn) * on, matColor("meche"), true);
  }
  function inHerArms(room, at) {
    const { x, y, near } = teacherNow(room, at), hand = handSpot("margarita", near ? "handOut" : "hold", x, y, { size: at.teacher.size, flip: near });
    return { x: hand.x, y: hand.y - 4, turn: Math.PI / 2 - 0.12 };
  }
  // You are Margarita yourself? Then you put it next to the door before, and it leans on the frame.
  function byTheDoor(at) {
    const { size } = at.teacher;
    return { x: at.door.x + at.door.wide / 2 + 12 + 14 * size, y: at.wall - 18 * size, turn: -0.14, stands: true };
  }


  // ==========================================================
  //  6. THE PAINTINGS. Made once, then only copied.
  // ==========================================================

  function shape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  function warmLight(pen, x, y, r, strength) {
    const light = pen.createRadialGradient(x, y, 4, x, y, r);
    light.addColorStop(0, "rgba(255, 217, 138, " + strength + ")");
    light.addColorStop(1, "rgba(255, 217, 138, 0)");
    pen.fillStyle = light;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // ---------- inside: the studio, at night ----------

  function paintInside(pen, view) {
    const at = places({ box: view, my: { got: {} } });
    pen.lineJoin = pen.lineCap = "round";
    paintStudio(pen, view, 0.75);
    paintEvening(pen, view, at);
    paintNight(pen, at.glass);
    paintNightDoor(pen, at);
    paintMatShelf(pen, at);
    shade(pen, at.mat.x + 4, at.mat.y, 15 * at.mat.size);
    drawRoll(pen, at.mat.x, at.mat.y - 19 * at.mat.size, at.mat.size, 0.12, matColor("meche"), true);
    paintLamps(pen, view, at);
  }

  // The white walls get the color of lamplight.
  function paintEvening(pen, view, at) {
    const warm = pen.createLinearGradient(0, view.top, 0, view.bottom);
    warm.addColorStop(0, "#a593ad");
    warm.addColorStop(Math.max(0.2, (at.floor - 250 - view.top) / view.tall), "#f2cb9c");
    warm.addColorStop(1, "#f6c793");
    pen.save();
    pen.globalCompositeOperation = "multiply";
    pen.fillStyle = warm;
    pen.fillRect(0, view.top, view.wide, view.tall);
    pen.restore();
  }

  // It is dark outside the big window. Somebody is home over there.
  function paintNight(pen, { x, y, wide, tall }) {
    const half = wide / 2, top = y - tall;
    pen.save();
    pen.beginPath();
    pen.moveTo(x - half, y);
    pen.lineTo(x - half, top + half);
    pen.arc(x, top + half, half, Math.PI, 0);
    pen.lineTo(x + half, y);
    pen.clip();
    box(pen, x - half, top, wide, tall, "rgba(43, 42, 85, 0.86)");
    for (const [px, py] of [[0.12, 0.78], [0.38, 0.86], [0.7, 0.68], [0.84, 0.8]]) box(pen, x - half + px * wide, top + py * tall, 10, 13, "#ffd98a");
    shape(pen, "#fff4c8", () => circle(pen, x + half * 0.42, top + tall * 0.24, 10));
    pen.restore();
  }

  // The door stands open. Outside it is evening.
  function paintNightDoor(pen, at) {
    const { x, wide, tall } = at.door, foot = at.floor + 4;
    box(pen, x - wide / 2 - 10, foot - tall - 12, wide + 20, tall + 12, "#c9c1b4");
    const dusk = pen.createLinearGradient(0, foot - tall, 0, foot);
    dusk.addColorStop(0, "#2a2455");
    dusk.addColorStop(1, "#8a4f7d");
    pen.fillStyle = dusk;
    pen.fillRect(x - wide / 2, foot - tall, wide, tall);
    paintHousesFarAway(pen, x - wide / 2, foot - tall * 0.56, wide, tall * 0.56);
    pen.strokeStyle = kit.INK;
    pen.lineWidth = 4;
    pen.strokeRect(x - wide / 2, foot - tall, wide, tall);
    inked(pen, () => polygon(pen, [x - wide / 2, foot - tall, x - wide / 2 - 26, foot - tall - 10, x - wide / 2 - 26, foot + 14, x - wide / 2, foot]), "#e8705a", 4);
    warmLight(pen, x, foot + 10, wide * 0.9, 0.35);
  }

  // Three dark houses. Somebody is home in each one.
  function paintHousesFarAway(pen, left, top, wide, tall) {
    for (const [from, part, down] of [[0, 0.4, 0.25], [0.4, 0.4, 0], [0.8, 0.2, 0.36]]) {
      box(pen, left + wide * from, top + tall * down, wide * part, tall * (1 - down), "#3a2b52");
    }
    const lights = [[0.12, 0.45], [0.48, 0.18], [0.65, 0.18], [0.48, 0.55], [0.86, 0.55]];
    for (const [px, py] of lights) box(pen, left + px * wide, top + py * tall, 9, 12, "#ffd98a");
  }

  // The class put its mats away for tonight.
  function paintMatShelf(pen, at) {
    const x = at.wide * (at.tall ? 0.325 : 0.29), y = at.floor + 6, r = at.tall ? 11 : 12, rows = at.tall ? 5 : 4;
    const colors = ["#e4572e", "#17b890", "#7a5bb0", "#4c86c6", "#d9567a", "#f2b134"];
    for (let row = 0; row < rows; row++) for (let i = 0; i < rows - row; i++) {
      const cx = x + (i - (rows - row - 1) / 2) * r * 2.05, cy = y - r - row * r * 1.78, color = pick(colors, i * 3 + row, 5);
      inked(pen, () => circle(pen, cx, cy, r), color, 3.5);
      pen.beginPath();
      pen.arc(cx, cy, r * 0.52, 0.4, 5.4);
      pen.lineWidth = 2.4;
      pen.strokeStyle = darker(color, 0.35);
      pen.stroke();
    }
  }

  function paintLamps(pen, view, at) {
    const wash = pen.createLinearGradient(0, at.floor - 300, 0, view.bottom);
    wash.addColorStop(0, "rgba(255, 205, 140, 0)");
    wash.addColorStop(1, "rgba(255, 196, 120, 0.12)");
    pen.fillStyle = wash;
    pen.fillRect(0, view.top, view.wide, view.tall);
    const low = at.tall ? 62 : 128;
    for (const part of at.tall ? [0.32, 0.66] : at.small ? [0.3, 0.66] : [0.24, 0.62, 0.8]) {
      const x = view.wide * part;
      warmLight(pen, x, low + 24, at.tall ? 230 : 190, 0.5);
      kit.inkedLine(pen, x, low - (at.tall ? 30 : 70), x, low, 2.4, "#4a3b52");
      shape(pen, "#fff4c8", () => oval(pen, x, low + 21, 15, 8));
      inked(pen, () => {
        pen.moveTo(x - 24, low + 20);
        pen.quadraticCurveTo(x - 20, low, x, low - 2);
        pen.quadraticCurveTo(x + 20, low, x + 24, low + 20);
        pen.closePath();
      }, "#17706a", 4);
    }
  }

  // ---------- outside: the sidewalk in front of the studio ----------

  function paintOutside(pen, view) {
    const at = outside({ box: view }), k = at.tall ? 1.25 : 1;
    paintNightSky(pen, view, at);
    paintStudioFront(pen, view, at, k);
    paintSidewalk(pen, view, at, k);
    paintTree(pen, at.wide * (at.tall ? 0.94 : 0.93), at.curb - 8, 50 * k);
    paintDoorLight(pen, view, at);
  }

  // The same front for the true card after this room: a page, 540 steps tall, with the open door in the middle.
  function paintOpenStudio(pen, wide) {
    const view = { left: 0, top: 0, wide, tall: 540, bottom: 540 }, k = 1.25;
    const at = { wide, wall: 416, curb: 506, tall: true, door: { x: wide / 2, wide: 184, tall: 276 } };
    paintBrickWall(pen, at, k);
    for (const side of [-1, 1]) for (let i = 0; i * 190 < wide / 2; i++) paintArchWindow(pen, at.door.x + side * (212 + i * 190), at.wall - 34 * k, 146, 250, i + (side > 0 ? 1 : 0));
    paintOpenDoor(pen, at, k);
    paintSidewalk(pen, view, at, k);
    paintDoorLight(pen, view, at);
  }

  function paintNightSky(pen, view, at) {
    pen.lineJoin = pen.lineCap = "round";
    const sky = pen.createLinearGradient(0, view.top, 0, at.wall);
    sky.addColorStop(0, "#2a2455");
    sky.addColorStop(1, "#8a4f7d");
    pen.fillStyle = sky;
    pen.fillRect(0, view.top, view.wide, view.tall);
    for (let i = 0; i < 26; i++) {                                                // stars
      const x = hash(i, 6) * view.wide, y = view.top + hash(i, 7) * (at.tall ? 330 : 120), light = 0.35 + hash(i, 8) * 0.5;
      shape(pen, "rgba(255, 244, 225, " + light + ")", () => circle(pen, x, y, 1.4 + hash(i, 9) * 1.4));
    }
  }

  function paintBrickWall(pen, at, k) {
    const { wall, wide } = at, top = wall - (at.tall ? 470 : 306), brick = "#7d4a48", row = 9 * k;
    box(pen, 0, top, wide, wall - top, brick);
    for (let y = top + row; y < wall; y += row) box(pen, 0, y, wide, 1.3, lighter(brick, 0.12));
    for (let i = 0; i < wide * (wall - top) / (700 * k); i++) {
      const x = hash(i, 31) * wide, y = top + Math.floor(hash(i, 32) * ((wall - top) / row - 1)) * row + 1.3;
      box(pen, x, y, 18 * k, row - 1.3, hash(i, 33) < 0.5 ? darker(brick, 0.1) : lighter(brick, 0.09));
    }
    box(pen, 0, top - 10 * k, wide, 12 * k, "#b9a6a8");
    box(pen, 0, top + 2 * k, wide, 7 * k, "rgba(43, 27, 51, 0.35)");
  }

  function paintStudioFront(pen, view, at, k) {
    const { wall, wide, door } = at;
    paintBrickWall(pen, at, k);
    // tall windows with an arch, and the warm room behind them
    const many = at.tall ? 1 : at.small ? 2 : 4, first = door.x + door.wide * 0.5 + (at.tall ? 46 : 52), step = (wide - first) / many;
    for (let i = 0; i < many; i++) {
      const x = first + step * (i + 0.5) - (at.tall ? 6 : 14);
      paintArchWindow(pen, x, wall - 34 * k, Math.min(step - 40, 190), at.tall ? 250 : 176, i);
    }
    if (at.tall) for (const part of [0.25, 0.7]) paintArchWindow(pen, wide * part, wall - 318, 104, 104, 9);
    paintOpenDoor(pen, at, k);
  }

  function traceArch(pen, x, foot, wide, tall) {
    pen.moveTo(x - wide / 2, foot);
    pen.lineTo(x - wide / 2, foot - tall + wide * 0.3);
    pen.quadraticCurveTo(x - wide / 2, foot - tall, x, foot - tall);
    pen.quadraticCurveTo(x + wide / 2, foot - tall, x + wide / 2, foot - tall + wide * 0.3);
    pen.lineTo(x + wide / 2, foot);
    pen.closePath();
  }

  function paintArchWindow(pen, x, foot, wide, tall, seed) {
    shape(pen, "#b9a6a8", () => traceArch(pen, x, foot + 6, wide + 22, tall + 18));
    pen.save();
    pen.beginPath();
    traceArch(pen, x, foot, wide, tall);
    pen.fillStyle = seed === 9 ? "#4a3b62" : "#ffd98a";
    pen.fill();
    pen.clip();
    if (seed !== 9) {
      box(pen, x - wide / 2, foot - tall * 0.3, wide, tall * 0.3, "#e8b87a");
      for (const part of [-0.3, 0.12]) {                                         // two people still talk in there
        const px = x + wide * (part + (seed % 2) * 0.1);
        shape(pen, "#c98a4b", () => { circle(pen, px, foot - tall * 0.42, 15); roundBox(pen, px - 22, foot - tall * 0.33, 44, 80, 18); });
      }
      const shine = [x - wide * 0.1, foot - tall, x + wide * 0.2, foot - tall, x - wide * 0.2, foot, x - wide * 0.5, foot];
      shape(pen, "rgba(255, 255, 255, 0.28)", () => polygon(pen, shine));
    }
    pen.restore();
    box(pen, x - 3, foot - tall + 4, 6, tall - 4, "#5a4a58");
    box(pen, x - wide / 2, foot - tall * 0.55, wide, 6, "#5a4a58");
    pen.beginPath();
    traceArch(pen, x, foot, wide, tall);
    pen.lineWidth = 4;
    pen.strokeStyle = kit.INK;
    pen.stroke();
    box(pen, x - wide / 2 - 14, foot, wide + 28, 10, "#d6c4c2");
  }

  // Both wings are open.
  function paintOpenDoor(pen, at, k) {
    const { x, wide, tall } = at.door, foot = at.wall;
    box(pen, x - wide / 2 - 12, foot - tall - 14, wide + 24, tall + 14, "#b9a6a8");
    const glow = pen.createLinearGradient(0, foot - tall, 0, foot);
    glow.addColorStop(0, "#ffe9b4");
    glow.addColorStop(1, "#ffc46a");
    pen.fillStyle = glow;
    pen.fillRect(x - wide / 2, foot - tall, wide, tall);
    box(pen, x - wide / 2, foot - tall * 0.2, wide, tall * 0.2, "#d99a5a");
    for (const side of [-1, 1]) {
      const edge = x + side * wide / 2, open = edge - side * 26;
      inked(pen, () => polygon(pen, [edge, foot - tall, open, foot - tall + 12, open, foot - 6, edge, foot]), "#e8705a", 4);
    }
    pen.lineWidth = 4;
    pen.strokeStyle = kit.INK;
    pen.strokeRect(x - wide / 2, foot - tall, wide, tall);
    // a lamp over the door
    inked(pen, () => roundBox(pen, x - 18, foot - tall - 34 * k, 36, 11, 5), "#17706a", 3.5);
    shape(pen, "#fff4c8", () => oval(pen, x, foot - tall - 21 * k, 13, 5));
  }

  function paintSidewalk(pen, view, at, k) {
    const { wall, curb, wide } = at;
    box(pen, 0, wall, wide, curb - wall, "#6d5f7d");
    box(pen, 0, wall, wide, 9 * k, "rgba(43, 27, 51, 0.3)");
    for (let x = -60; x < wide + 120; x += 92 * k) line(pen, x + 26, wall, x - 12, curb, 2.4, "#5a4d6c");
    box(pen, 0, curb - 3, wide, 5, "#8f7f9c");
    box(pen, 0, curb + 2, wide, 13 * k, "#52466a");
    box(pen, 0, curb + 2 + 13 * k, wide, view.bottom - curb, "#4a4062");
    box(pen, 0, curb + 2 + 13 * k, wide, 8, "rgba(28, 20, 46, 0.35)");
    for (let i = 0; i < 40; i++) {                                               // leaves, dark orange
      const x = hash(i, 51) * wide, y = wall + 14 + hash(i, 52) * (view.bottom - wall - 20), size = 5 + hash(i, 53) * 3;
      shape(pen, pick(["#a3552e", "#b97a32", "#8a4438"], i, 5), () => oval(pen, x, y, size, size * 0.5));
    }
  }

  // The open door throws warm light on the ground.
  function paintDoorLight(pen, view, at) {
    const { x, wide, tall } = at.door, foot = at.wall, light = pen.createLinearGradient(0, foot, 0, view.bottom);
    light.addColorStop(0, "rgba(255, 217, 138, 0.75)");
    light.addColorStop(1, "rgba(255, 217, 138, 0.08)");
    shape(pen, light, () => polygon(pen, [x - wide / 2, foot, x + wide / 2, foot, x + wide * 1.5, view.bottom, x - wide * 0.7, view.bottom]));
    warmLight(pen, x, foot - tall * 0.4, tall * 1.2, 0.4);
  }

  function paintTree(pen, x, foot, size) {
    const high = foot - size * 2.2, puffs = [], layers = [["#7d3b38", 0.16, 0.22, 1], ["#a3552e", 0, 0, 0.92], ["#c98240", -0.4, 0.1, 0.4]];
    shape(pen, "#3f2f4a", () => polygon(pen, [x - size * 0.13, foot, x - size * 0.07, high, x + size * 0.07, high, x + size * 0.13, foot]));
    for (let i = 0; i < 16; i++) {
      const reach = Math.sqrt((i + 0.5) / 16) * size * 0.95, r = size * (0.26 + hash(i, 42) * 0.16);
      puffs.push([x + Math.cos(i * 2.4) * reach, foot - size * 2.6 + Math.sin(i * 2.4) * reach * 0.8, r]);
    }
    for (const [color, dx, dy, grow] of layers) shape(pen, color, () => { for (const [px, py, r] of puffs) circle(pen, px + dx * r, py + dy * r, r * grow); });
  }


  // ==========================================================
  //  7. THE ROOM
  // ==========================================================

  CHAPTERS.fall.art.openStudio = paintOpenStudio;
  addRoom("fallRights", { chapter: "fall", name: "Scoot closer", music: "studio", place: "studio", calm: true, start, beats, step, draw });
})();
