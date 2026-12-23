// ============================================================
//  LAMP 18: ROOM TO FLOW, THEN RIBBON DAY
//  First a huge empty room: launch, and see how far you slide.
//  Then the boxes come in, and many hands carry them.
//  The level is the one you know: the ribbon, the gold scissors,
//  "We're home." And then the next morning. It is the first day
//  of classes, and the doors are so big that they need both your
//  hands and eight friends. Everybody you met comes in.
//
//  Mural Park is our new home.
//
//  Try this: change THUMB_WAY and the doors get heavier or lighter.
//  Give somebody another place to sit in GUESTS. Or change CROSSING
//  (in part 6), and the big room takes more launches. In part 7
//  is the round of Quick play: a bigger WAY, and you slide farther.
// ============================================================

(function () {
  const kit = Art.kit;
  const THUMB_WAY = 230;            // how far your thumbs have to slide, both together, in steps
  const KEY_PUSH = 0.24, KEY_HOLD = 0.8;          // what one press of an arrow does, and one second of holding it
  const TAPS_ALONE = 3;             // so many taps only shake the doors. After that your friends start to help
  const WALK_SPEED = 400;           // steps in one second for everybody who comes in
  const CART_SPEED = 200, BEHIND = 108;           // Doña Meche and her cart, and how far behind it she walks
  const SITS_DOWN = 0.35;
  const MOST_PEOPLE = 14;           // so many may move at the same time. More, and a small phone gets slow
  const NOTE_EVERY = 0.35;          // how fast the notes float up
  const FASTER = 2, FASTER_FOR = 1.1;              // you tap, and they are still on the way? Then everybody walks two times as fast, for about a second

  // The room, in its own steps. 0 is where the back wall meets the floor, more than 0 is closer to you.
  const DOOR = { x: 330, half: 132, tall: 268 };
  const LIFT = { x: 392, y: -20, wide: 104, tall: 178 };       // the elevator, across the hallway
  const WINDOWS = [800, 960, 1120, 1280];                      // she tries all four
  const PLANTS = 690, PARKED = 650, GREEN_MAT = { x: 1280, y: 38 }, OPEN_MAT = { x: 442, y: 88 };
  const ROWS = [106, 158, 208];                                // three rows of mats, from the back to the front. Behind them somebody walks along the windows
  const DOORWAY = { x: DOOR.x + 100, y: 5 };                   // here somebody stands and is not sure
  const CART_WAY = [[LIFT.x + 12, LIFT.y], [LIFT.x + 14, 6], [470, 92], [PARKED, 58]];                            // out of the elevator, to the plants
  const HER_WAY = [[LIFT.x - 26, LIFT.y - 2], [LIFT.x + 4, 6], [470, 92], [560, 75], [610, 36], [PARKED + 58, 36]];      // behind the cart, and then around it

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", TEAL = "#2a8f86", CORAL = "#e8604c";
  const BRICK = "#c67c5c", WOOD = "#c98a45", FLOOR = "#dccfb8", STEEL = "#4a4356";
  const MATS = ["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#d9567a", "#f2b134"];
  const DOOR_SPAN = [DOOR.x - DOOR.half, DOOR.x + DOOR.half];

  // Who comes in, in the order you met them. at is the second after the doors opened.
  // seats: [who, x, row, how they sit]. Who can be a name of neighbors.js, or a number for a made-up person.
  const GUESTS = [
    { at: 0.1, walk: "walk", style: "street",                  // the street from La Villita. They stand at the door already
      seats: [[6110, 740, 0, "sit"], [6111, 835, 0, "sit"], [6112, 930, 0, "breathe"], [6113, 1025, 0, "sit"], [6114, 1120, 0, "reach"]] },
    { at: 3.2, walk: "carryMat", style: "yoga",                // people with park mats under their arms
      seats: [[6121, 1225, 1, "reach"], [6122, 1118, 1, "sit"], [6123, 1012, 1, "breathe"], [6124, 906, 1, "sit"], [6125, 800, 1, "sway"]] },
    { at: 5.8, walk: "walk",                                   // your class of new teachers
      seats: [["mate1", 1305, 2, "breathe"], ["mate2", 1192, 2, "sit"], ["mate3", 1080, 2, "reach"], ["mate4", 968, 2, "sit"], ["mate5", 856, 2, "breathe"]] },
    { at: 8.6, walk: "walkHand",                               // the walking line. Everybody has a hand to hold
      seats: [["dad", 612, 1, "sit"], ["girl", 660, 1, "reach"], ["fourth", 700, 1, "sit"], ["tia", 712, 2, "sit"], ["dino", 762, 2, "breathe"], ["beto", 604, 2, "sit"], ["xavier", 654, 2, "reach"]] },
    { at: 11.4, walk: "rideBike",                              // and somebody with a helmet that is too big
      seats: [["cyclist", -245, 0, "rideBike"]] }              // all the way to the shelf, so nobody covers Margarita at her door
  ];
  const BIKE_BELL = 10.6;
  const FRIEND_SEATS = [[1395, 0], [1410, 1], [18, 1], [-90, 1], [-30, 2], [-170, 2]];


  // ==========================================================
  //  1. THE HAND: slide both thumbs apart, and the doors swing open
  //  One thumb is fine, too. Or an arrow key. A tap only shakes them.
  //  Once they are open, they stay open for this morning.
  // ==========================================================

  addHand("muralApart", {
    step(room, beat, dt) {
      const my = room.my;
      for (const finger of room.fingers) {
        const far = Math.abs(finger.x - finger.startX), before = my.far[finger.id] && my.far[finger.id].since === finger.since ? my.far[finger.id].far : 0;
        if (far > before) my.pull += (far - before) / THUMB_WAY;
        my.far[finger.id] = { since: finger.since, far: Math.max(far, before) };
      }
      if (!room.fingers.length) my.arrow = false;
      if (my.arrow) my.pull += KEY_HOLD * dt;
      if (my.helped) my.pull += dt * 0.2;                        // your friends pull a little harder
      if (my.pull >= 1) room.done();
    },
    key(room, beat, name) { if (name !== "spin") { room.my.arrow = true; room.my.pull += KEY_PUSH; } },
    keyUp(room) { room.my.arrow = false; },
    // The doors give a little, light comes through, and they swing back. So you feel: this wants to be pulled.
    tap(room) {
      room.my.shake = 1;
      if (++room.my.taps > TAPS_ALONE) room.miss();
    },
    play(room) { const { middle, bottom } = room.box; return [["slide", middle - 20, bottom - 200, middle + 150, bottom - 200, 0.4]]; }
  });


  // Two see-through thumbs that slide apart, one on each door. On a keyboard: the two arrow keys.
  // You see them from the first second, as long as nobody touches anything.
  function drawApart(brush, room) {
    if (room.beat.hand !== "muralApart" || room.fingers.length || room.together || room.my.pull > 0.9) return;
    const now = room.beatTime % 2.4, size = Math.max(1.4, 1.6 / view.scale), glide = soft(part(now - 0.6, 0.9)) * 44;
    brush.save();
    brush.globalAlpha = 0.9 * Math.min(1, now * 5, (2.4 - now) * 5);
    handles(room).forEach((spot, i) => {
      const way = i ? 1 : -1;
      if (room.byKeys) return drawKeys(brush, [i ? "right" : "left"], now > 0.6 && now < 1.7 ? ["left", "right"] : [], spot.x + way * glide * 0.4, spot.y - 74);          // above the ring
      drawThumb(brush, () => ({ x: way * glide, y: 0, down: now > 0.4 && now < 1.8 }), now, spot.x, spot.y, size);
    });
    brush.restore();
  }


  // ==========================================================
  //  2. WHAT HAPPENS, ONE BEAT AFTER THE OTHER
  // ==========================================================

  // One place to touch on each door. They move with the doors.
  const handles = room => [-1, 1].map(way => {
    const edge = doorEdge(room.my.open, way);
    return { id: way < 0 ? "left" : "right", ...toRoom(room, edge.hinge + (edge.x - edge.hinge) * 0.52, edge.y * 0.5 - 138), size: 34 };
  });
  const openMat = room => [{ id: "mat", ...toRoom(room, OPEN_MAT.x, OPEN_MAT.y), size: 40 }];

  // look: where the picture goes, a place in the room.
  // seen: true when the thing that the words tell you has happened. Only then a tap goes on. Before that, a tap makes everybody hurry.
  const BEATS = [
    { say: "First day of classes. Everybody's outside!", seconds: 5, seen: room => room.beatTime > 2, look: () => DOOR.x, start: whoIsPaintedEarly },      // a new day begins. So these words stay two seconds, even when you tap very fast
    { hand: "muralApart", spots: handles, say: "Both of them. All the way!", look: () => DOOR.x,
      start(room) { room.my.friendsAt = now(room); },
      help(room) { room.my.helped = true; },
      done(room) {
        const my = room.my;
        my.pull = 1;
        my.openedAt = now(room);
        Sound.play("cheer");
      } },
    { say: "Everybody we met came along!", seconds: 12, seen: allSit,
      look: room => room.box.upright && since(room, room.my.openedAt) > 4.6 ? 540 : DOOR.x },               // a phone sees less at once. So it looks where they sit down
    { say: "Ding, the elevator! It's Doña Meche's cart.", seconds: 5.4, seen: cartIsHere,
      look: room => room.box.upright && since(room, room.my.dingAt) > 2 ? 500 : DOOR.x + 40,
      start(room) { room.my.dingAt = now(room); Sound.play("ding"); } },
    { say: "Mural Park has a lot of windows. She tried four.", seconds: 9.6, seen: room => mecheAt(room).home > 1,
      look: room => since(room, room.my.windowAt) > 0 ? mecheAt(room).x : 500,
      start(room) { room.my.windowAt = Math.max(now(room), room.my.dingAt + 4.6); } },
    { say: HER.rememberGray, seen: room => room.beatTime > 2.5, look: () => 860 },
    { say: "And for yours.", seconds: 3.6, seen: room => room.beatTime > 2, look: () => 560 },
    // Somebody is not sure. The mat is there already, you only have to show it.
    { hand: "tap", spots: openMat, say: "There's a mat right here. Come in!", look: () => DOOR.x,
      start(room) { room.my.newAt = now(room); },
      done(room) { room.my.comeInAt = now(room); Sound.play("join"); } },
    { slow: true, seconds: 2.4, look: () => DOOR.x },
    { slow: true, seconds: 7, say: "Listen. They all know it.",
      look: room => room.my.strollAt ? youAt(room).x + 150 - 90 * strolled(room) : 470,
      start(room) {
        if (room.box.upright) room.my.strollAt = now(room);          // a phone sees less at once. So you walk along the rows, and the picture goes with you: it is your tune
        room.later(0.8, () => { room.my.tune = room.tune(yourTune()); room.my.tuneAt = now(room); });
      } }
  ];

  // The clock of the people in here. It goes like the time of the room, only faster while they hurry. (The empty room in part 6 has no clock of its own.)
  const clock = ({ my, time }) => my.clock === undefined ? time : my.clock;
  const now = room => Math.max(0.01, clock(room));               // 0 means: not yet

  // Has everybody from the street to the walking line found a mat? The one with the big helmet comes last, and nobody waits for that.
  function allSit(room) { return room.my.guests.every(one => one.painted || one.group === 4 || guestAt(room, one).there); }
  // The cart stands at the plants, and its umbrella is open.
  function cartIsHere(room) { const cart = cartAt(room); return cart.there && cart.over > CART_SPEED * 0.6; }

  // A new finger, or a key? The room answers, and whoever is still on the way walks faster for a moment.
  function hurryUp(room) {
    const { my, finger, beat } = room;
    if (beat.seen) beat.slow = !beat.seen(room);                 // slow: rooms.js does not go on when you tap
    if (finger && finger !== my.finger && beat.seen && beat.slow) {
      Object.assign(my, { hurryUntil: room.time + FASTER_FOR, hopAt: room.time });
      if (finger.name) Sound.note("bell", 2, 0.15); else echo(room, finger.x, finger.y);
    }
    my.finger = finger;
  }
  const yourTune = () => boxes.fall.tune.length ? boxes.fall.tune : READY_TUNE;           // the one you made in the fall
  function ringBikeBell() { for (const pitch of [3, 4]) Sound.note("bell", pitch, 0.2); }

  addRoom("muralDoors", {
    chapter: "muralpark", name: "Open the doors", music: "muralpark", place: "muralpark",
    start: () => ({ clock: 0, pace: 1, hurryUntil: 0, hopAt: -9, finger: null, rings: [], pull: 0, open: 0, far: {}, arrow: false, taps: 0, shake: 0, helped: false, look: DOOR.x, friendsAt: 0, openedAt: 0, bellAt: 0, dingAt: 0, windowAt: 0, strollAt: 0,
                    newAt: 0, comeInAt: 0, tuneAt: 0, tune: null, guests: guestList(), rows: null, early: [], nextEarly: 0 }),
    beats: BEATS,
    step(room, seconds) {
      const my = room.my, moved = my.open;
      hurryUp(room);
      my.pace += ((room.beat.slow && room.time < my.hurryUntil ? FASTER : 1) - my.pace) * Math.min(1, seconds * 8);
      const dt = seconds * my.pace;
      my.clock += dt;
      if (!my.bellAt && since(room, my.openedAt) > BIKE_BELL) { my.bellAt = now(room); ringBikeBell(); }
      if (room.together > 0 && room.beat.hand === "muralApart") my.pull += dt / 1.5;
      my.shake = Math.max(0, my.shake - dt * 1.7);
      my.open += (Math.min(1, my.pull + my.shake * 0.45) - my.open) * Math.min(1, dt * 5);
      if (moved < 0.06 && my.open >= 0.06) Sound.play("whoosh");
      if (room.beat.look) my.look += (room.beat.look(room) - my.look) * Math.min(1, dt * 1.7);
    },
    draw
  });

  // The friends you saved. Not enough yet? Then a few new faces help.
  function sixFriends() {
    const friends = MyClass.list().filter(look => !look.habit).slice(0, 6);
    while (friends.length < 6) friends.push(People.make(6130 + friends.length, "yoga"));
    return friends;
  }

  // Everybody who comes in, with their seat. Your saved friends hold the doors first.
  function guestList() {
    const list = [], news = News.newFaces("muralpark");
    sixFriends().forEach((who, i) => {
      const [x, row] = FRIEND_SEATS[i];
      list.push({ who, i, holds: i % 2 ? 1 : -1, place: 1 + Math.floor(i / 2), at: 0.4 + i * 0.12, walk: "walk", x, y: ROWS[row], row, sits: ["sit", "reach", "breathe"][i % 3] });
    });
    GUESTS.forEach((group, g) => group.seats.forEach(([who, x, row, sits], i) => {
      const look = typeof who === "string" ? who : g === 1 && news.length ? news.pop() : People.make(who, group.style);
      list.push({ who: look, group: g, i, at: group.at + i * 0.16, walk: group.walk, x, y: ROWS[row] - (g === 4 ? 24 : 0), row: g === 4 ? -1 : row, sits });
    }));
    for (const one of list) one.mat = MATS[(one.i * 2 + one.row + 3 + Math.round(one.x / 90)) % MATS.length];
    return list;
  }


  // ==========================================================
  //  3. WHERE EVERYTHING IS
  // ==========================================================

  // Which piece of the big room we see. We ask every time, because a phone can turn.
  function stage(room) {
    const { top, tall, wide, upright } = room.box, s = upright ? wide / 500 : tall / 587, foot = top + tall * (upright ? 0.66 : 0.63);
    const from = upright ? 60 : -340, to = 1480, seen = wide / s;
    return { s, foot, from, to, seen, upright, above: (foot - top) / s, below: (top + tall - foot) / s, left: Math.max(from, Math.min(to - seen, room.my.look - seen / 2)) };
  }
  function toRoom(room, x, y) { const { s, foot, left } = stage(room); return { x: (x - left) * s, y: foot + y * s }; }

  const sizeAt = y => 0.86 + y * 0.0029;                         // people further back are smaller
  const part = (time, seconds) => Math.max(0, Math.min(1, time / seconds));
  const soft = p => p * p * (3 - 2 * p);
  const since = (room, moment) => moment ? clock(room) - moment : -1;

  // The free edge of a door. way -1 is the left one. It swings into the room, toward you, and then to the side.
  function doorEdge(open, way) {
    const turn = open * 2.05, hinge = DOOR.x + way * DOOR.half;
    return { hinge, x: hinge - way * DOOR.half * Math.cos(turn), y: DOOR.half * Math.sin(turn) * 0.34, grow: 1 + Math.sin(turn) * 0.2 };
  }

  // Four people pull at each door: a founder at the handle, and three friends behind her.
  function pullSpot(open, way, place) {
    const edge = doorEdge(open, way);
    return { x: edge.x + way * (22 + place * (36 - open * 20)), y: edge.y + 8 + place * (12 + open * 13) };
  }

  // On a way made of straight pieces: where you are, and whether you are there.
  function along(way, far) {
    for (let i = 1; i < way.length; i++) {
      const [x1, y1] = way[i - 1], [x2, y2] = way[i], long = Math.hypot(x2 - x1, (y2 - y1) * 2);
      if (far <= long) return { x: x1 + (x2 - x1) * far / long, y: y1 + (y2 - y1) * far / long, left: x2 < x1, there: false };
      far -= long;
    }
    const [x, y] = way[way.length - 1];
    return { x, y, left: false, there: true, over: far };
  }

  function guestAt(room, one) {
    const my = room.my, time = my.openedAt ? since(room, my.openedAt) - one.at : -1;
    if (one.holds) {
      const spot = pullSpot(my.open, one.holds, one.place), side = DOOR.x + one.holds * 420, run = soft(part(since(room, my.friendsAt) - one.i * 0.08, 0.9));
      if (time < 0) return { x: side + (spot.x - side) * run, y: spot.y, left: one.holds > 0, pulls: run === 1, here: my.friendsAt > 0 };
      return { ...along([[spot.x, spot.y], [spot.x + (one.x > spot.x ? 40 : -20), 120], [one.x, one.y]], time * WALK_SPEED * 1.1), here: true };
    }
    const x = DOOR.x - 78 + one.i * 39, waits = one.group === 0;
    if (time < 0) return { x, y: -10 - (one.i % 2) * 8, left: false, waits: true, here: waits && my.open > 0.02 };
    const start = waits ? x : DOOR.x + (one.i % 2 ? 210 : -210);
    return { ...along([[start, -12], [waits ? x : DOOR.x - 50 + one.i * 22, 6], [one.x > DOOR.x ? 520 : 230, one.y * 0.7 + 34], [one.x, one.y]], time * WALK_SPEED), here: true };
  }

  // The cart rolls out of the elevator and stops at the plants.
  function cartAt(room) {
    const time = since(room, room.my.dingAt);
    return time < 0 ? null : { ...along(CART_WAY, Math.max(0, time - 1) * CART_SPEED), inLift: time < 1.1 };
  }
  // Doña Meche walks behind it, and then along the windows with the green mat.
  function mecheAt(room) {
    const my = room.my, time = since(room, my.dingAt), look = since(room, my.windowAt), starts = 1 + BEHIND / CART_SPEED;
    if (time < 0) return { here: false, x: 0 };
    if (look < 0) return { ...along(HER_WAY, Math.max(0, time - starts) * CART_SPEED), here: true, inLift: time < starts + 0.1 };
    const stops = [PARKED + 58, ...WINDOWS.map(x => x - 14)];
    let left = look;
    for (let i = 1; i < stops.length; i++) {
      const goes = (stops[i] - stops[i - 1]) / 170, waits = i < 4 ? 0.95 : 0;
      if (left < goes) return { x: stops[i - 1] + (stops[i] - stops[i - 1]) * left / goes, y: 24, here: true, walks: true };
      left -= goes;
      if (left < waits) return { x: stops[i], y: 24, here: true, tries: true };
      left -= waits;
    }
    return { x: GREEN_MAT.x, y: 36, here: true, home: left };
  }


  // ==========================================================
  //  4. THE PICTURE
  // ==========================================================

  function draw(brush, room) {
    const my = room.my, at = stage(room), t = clock(room);
    const wall = room.strip("hall " + Math.round(at.s * 100) + " " + Math.round(at.above), (at.to - at.from) * at.s, (at.above + at.below) * at.s, pen => { pen.scale(at.s, at.s); pen.translate(-at.from, at.above); paintHall(pen, at); });
    brush.save();
    brush.translate(-at.left * at.s, at.foot);
    brush.scale(at.s, at.s);
    paintEarly(brush, room);                                     // the wall comes right after it, so you never see this one
    brush.drawImage(wall, at.from, -at.above, at.to - at.from, at.above + at.below);

    const people = everybody(room, at, t);
    brush.save();
    brush.beginPath();
    brush.rect(DOOR_SPAN[0], -DOOR.tall, DOOR.half * 2, DOOR.tall + 30);
    brush.clip();
    drawLift(brush, room, people.filter(one => one.lift), t);
    people.filter(one => !one.lift && one.y < 3).forEach(one => one.draw(brush));
    brush.restore();
    drawLightWedge(brush, my.open);
    if (my.open < 0.12) drawFeet(brush, t);
    const inside = people.filter(one => one.y >= 3).concat([-1, 1].map(way => ({ y: doorEdge(my.open, way).y - 3, draw: pen => drawDoor(pen, my.open, way) })));
    inside.sort((a, b) => a.y - b.y).forEach(one => one.draw(brush));
    if (my.open < 0.05) drawVoices(brush, t);
    drawNotes(brush, room, t);
    brush.restore();
    drawRings(brush, room);
    drawApart(brush, room);
  }

  // The first picture of somebody takes longer: their paper is cut out then. And when eight of them run in at once, a small phone stumbles.
  // So while the doors are still closed, everybody who comes soon is painted behind the wall, one after the other. Later they are quick.
  const CUT_OUT = ["margarita", "vanessa", "vero", "beto", "xavier", "meche"], EARLY_EVERY = 0.04;      // in seconds
  function whoIsPaintedEarly(room) {
    const twice = (one, pose) => [{ one, pose }, { one, pose }];            // a face that is needed a second time becomes a stamp (people.js)
    const { guests } = room.my, holders = guests.filter(one => one.holds), street = guests.filter(one => one.group === 0);
    room.my.early = [...CUT_OUT.map(who => ({ who, pose: "stand" })), ...holders.flatMap(one => [...twice(one, "walk"), ...twice(one, "holdDoor")]), ...street.flatMap(one => twice(one, waitingPose(one)))];
  }
  function paintEarly(brush, room) {
    const { my } = room;
    if (!my.early.length || room.time < my.nextEarly) return;
    const { who, one, pose } = my.early.shift(), y = one ? guestAt(room, one).y : 0;                    // as big as they are when you see them
    my.nextEarly = room.time + EARLY_EVERY;
    drawPerson(brush, one ? one.who : who, pose, DOOR.x, y, 0, { size: sizeAt(y) });
  }
  const waitingPose = one => ["wave", "talk", "cheer"][one.i % 3];

  // Everybody and everything that stands on the floor, each with its y, so nobody covers the wrong one.
  function everybody(room, at, t) {
    const my = room.my, list = [], put = (y, draw, lift) => list.push({ y, draw, lift });
    const sees = x => x > at.left - 90 && x < at.left + at.seen + 90;
    const person = (who, pose, x, y, more = {}) => sees(x) && put(y, pen => drawPerson(pen, who, pose, x, y, t, { size: sizeAt(y) * (more.big || 1), ...more }), more.lift);
    const rows = my.rows || (my.rows = makeRows(at)), hop = Math.max(noteHop(room), hopNow(room.time - my.hopAt));

    // You tapped on very fast, and too many are walking? Then whoever came in first sits down right away.
    const others = 3 + [my.openedAt, my.dingAt, my.newAt].filter(Boolean).length, walking = my.guests.filter(one => !one.painted && guestAt(room, one).here);
    if (my.openedAt) while (walking.length > MOST_PEOPLE - others) paintGuest(rows, walking.shift());

    for (const one of my.guests) {
      if (one.painted) continue;
      const spot = guestAt(room, one);
      if (!spot.here) continue;
      if (spot.there && spot.over > SITS_DOWN * WALK_SPEED) { paintGuest(rows, one); continue; }      // they are home. From now on they are part of the floor picture
      const pose = spot.there ? one.sits : spot.waits ? waitingPose(one) : spot.pulls ? "holdDoor" : one.walk;
      person(one.who, pose, spot.x, spot.y, { flip: spot.left, from: one.walk, blend: spot.there ? spot.over / (SITS_DOWN * WALK_SPEED) : 1, reach: one.holds ? -one.holds : one.i % 2 ? -1 : 1, holds: one.walk === "carryMat" && !spot.there ? "mat" : undefined });
    }
    rows.forEach((row, i) => put(row.y, pen => pen.drawImage(row.canvas, row.left, row.y - ROW_UP - hop * (i % 2 ? 1 : 0.6), row.wide, ROW_TALL)));

    drawFounders(room, person, put);
    drawYou(room, person);
    drawMeche(room, person, put, t);
    drawNewcomer(room, person, put);
    return list;
  }

  // One canvas for each row of mats. Whoever sits down is painted into it, once.
  const ROW_UP = 172, ROW_TALL = 194;
  function makeRows(at) {
    const left = -340, wide = at.to - left, sharp = Math.min(2, view.scale * Math.min(2, devicePixelRatio || 1) * at.s);
    return [-1, 0, 1, 2].map(row => row < 0 ? { y: 71, left: -330, wide: 170, canvas: kit.hiddenCanvas(170, ROW_TALL, sharp, () => {}) }
                                            : { y: ROWS[row] - 1, left, wide, canvas: kit.hiddenCanvas(wide, ROW_TALL, sharp, () => {}) });
  }
  function paintGuest(rows, one) {
    const row = rows[one.row + 1], pen = row.canvas.getContext("2d"), x = one.x - row.left, y = ROW_UP + one.y - row.y, size = sizeAt(one.y);
    one.painted = true;
    if (one.row >= 0) paintMat(pen, x, y + 2, size, one.mat);
    drawPerson(pen, one.who, one.sits, x, y, one.i * 1.7, { size, flip: one.x > 900 && one.i % 2 === 0 });
  }

  // A mat you can see from the front: a flat shape with an ink edge. long 0 to 1 is how far it is rolled out.
  function paintMat(pen, x, y, size, color, long = 1) {
    const half = 42 * size * long;
    kit.inked(pen, () => kit.polygon(pen, [x - half + 6 * size, y - 7 * size, x + half - 6 * size, y - 7 * size, x + half, y + 6 * size, x - half, y + 6 * size]), color, 2.6, INK);
    if (long < 1) kit.inked(pen, () => kit.circle(pen, x + half, y - 4 * size, 9 * size * (1.2 - long * 0.7)), color, 2.6, INK);
  }

  // ---------- you, the founders, and somebody new ----------

  // First in front of the doors, then next to them. And at the very end in front of everybody.
  const strolled = room => soft(part(since(room, room.my.strollAt) - 0.5, 3.6));
  function youAt(room) {
    const away = soft(part(since(room, room.my.openedAt), 0.8)), far = strolled(room);
    return { x: DOOR.x - (room.box.upright ? 96 : 142) * away + 520 * far, y: 150 + 20 * away + 84 * far, steps: away > 0 && away < 1, strolls: far > 0 && far < 1 };
  }
  function drawYou(room, person) {
    const my = room.my, pulls = room.beat.hand === "muralApart" && my.pull > 0.02, { x, y, steps, strolls } = youAt(room);
    person("you", pulls ? "turnOut" : steps || strolls ? "walk" : my.tuneAt ? "cheer" : room.beatNow === 7 ? "wave" : "stand", x, y, { flip: steps });
  }

  // They don't say a word. Margarita keeps one door, Vanessa the other one, with a rolled mat. Vero has the speaker.
  function drawFounders(room, person, put) {
    const my = room.my, time = since(room, my.friendsAt), run = soft(part(time, 0.9));
    if (time < 0) return;
    for (const [who, way] of [["margarita", -1], ["vanessa", 1]]) {
      const spot = pullSpot(my.open, way, 0), side = DOOR.x + way * 420;
      person(who, run < 1 ? "walk" : my.tuneAt ? "clap" : "holdDoor", side + (spot.x - side) * run, spot.y, { flip: way > 0, reach: -way });
    }
    const stop = doorEdge(my.open, 1);
    if (my.openedAt) put(stop.y + 1, pen => paintRoll(pen, stop.x + 4, stop.y + 3, 0.8, CORAL, YELLOW));
    const vero = my.openedAt ? along([[DOOR.x - 210, -12], [DOOR.x, 6], [420, 130], [540, 178]], Math.max(0, since(room, my.openedAt) - 2.7) * 300) : null;
    if (vero && since(room, my.openedAt) > 2.7) person("vero", vero.there ? my.tuneAt ? "dance" : "stand" : "walk", vero.x, vero.y, { flip: vero.there });
    if (vero && vero.there) put(186, pen => Carry.draw(pen, "speaker", 498, 188, 0.9, room.time));
  }

  function drawNewcomer(room, person, put) {
    const my = room.my, long = soft(part(Math.max(since(room, my.windowAt) - 1, since(room, my.newAt)), 0.8)), here = since(room, my.newAt);      // you came here fast? Then it rolls out now
    if (long > 0) put(OPEN_MAT.y - 8, pen => { if (!my.comeInAt) kit.glow(pen, OPEN_MAT.x, OPEN_MAT.y, 92, "255, 236, 170", 0.8); paintMat(pen, OPEN_MAT.x, OPEN_MAT.y, 1.2, YELLOW, long); });
    if (here < 0) return;
    const { x, y } = DOORWAY, comes = along([[DOOR.x + 200, -12], [x, y]], here * 150), goes = my.comeInAt ? along([[x, y], [OPEN_MAT.x, OPEN_MAT.y]], since(room, my.comeInAt) * 150) : null;
    const who = my.newcomer || (my.newcomer = People.make(6143, "street", "shoes")), spot = goes || comes;
    person(who, !spot.there ? "walk" : !goes ? "stand" : my.tuneAt ? "clap" : "sit", spot.x, spot.y, { flip: !goes, from: "walk", blend: goes && goes.there ? goes.over / 60 : 1 });
  }

  // ---------- Doña Meche ----------

  function drawMeche(room, person, put, t) {
    const my = room.my, spot = mecheAt(room), cart = cartAt(room), color = matColor("meche");
    if (!spot.here) return;
    put(cart.y + 1, pen => rollCart(pen, room, cart, t), cart.inLift);
    if (since(room, my.windowAt) < 0) {
      const size = sizeAt(cart.y), handle = { x: cart.x + CART.handle * size, y: cart.y - CART.high * size }, pushes = !cart.there && !spot.inLift;
      return person("meche", spot.there ? "wave" : "walk", spot.x, spot.y, { hand: pushes ? handle : undefined, lift: spot.inLift });
    }
    const big = 1 + 0.18 * soft(part(since(room, my.windowAt), 0.8));                                    // now everybody looks at her
    if (spot.home === undefined) {
      put(spot.y + 1, pen => paintRoll(pen, spot.x + 22 * big, spot.y - 34 * big, 0.9 * big, color, "#ff5d8f"));
      return person("meche", spot.walks ? "walk" : "lean", spot.x, spot.y, { big, flip: spot.tries && Math.sin(room.time * 5) > 0 });      // she looks left, she looks right. No
    }
    const long = soft(part(spot.home, 0.9));
    put(spot.y - 4, pen => paintMat(pen, GREEN_MAT.x, GREEN_MAT.y, 1.15, color, long));
    person("meche", long < 1 ? "foldDown" : my.tuneAt ? "clap" : "sit", spot.x, spot.y, { big, from: "stand", blend: part(spot.home, 0.3) });
  }

  // Her cart is the same one in every chapter (neighbors.js). In the elevator the umbrella is folded. When she has a place, it opens.
  function rollCart(pen, room, cart, t) {
    const open = cart.there ? soft(part(cart.over / CART_SPEED, 0.6)) : 0;
    drawCart(pen, cart.x, cart.y, t, { size: sizeAt(cart.y), umbrella: open, lid: open * 0.5, roll: cart.x / 15 });
  }

  // A rolled mat, seen from the side, with a tie around it.
  function paintRoll(pen, x, y, size, color, tie) {
    kit.inked(pen, () => kit.roundBox(pen, x - 24 * size, y - 17 * size, 48 * size, 17 * size, 8 * size), color, 3, INK);
    kit.inked(pen, () => kit.oval(pen, x + 21 * size, y - 8.5 * size, 5 * size, 8.5 * size), kit.lighter(color, 0.35), 2.6, INK);
    kit.line(pen, x - 2, y - 16 * size, x - 2, y - 1, 5 * size, tie);
  }

  // ---------- the two doors ----------

  function drawDoor(pen, open, way) {
    const edge = doorEdge(open, way), spot = (u, v) => {                                 // u: from the hinge to the handle. v: from the bottom to the top
      const low = edge.y * u - 13, high = -DOOR.tall * (1 + (edge.grow - 1) * u) + edge.y * u * 0.4;
      return [edge.hinge + (edge.x - edge.hinge) * u, low + (high - low) * v];
    };
    const piece = (u1, v1, u2, v2) => kit.polygon(pen, [...spot(u1, v1), ...spot(u2, v1), ...spot(u2, v2), ...spot(u1, v2)]);
    pen.lineJoin = "round";
    kit.inked(pen, () => piece(0, 0, 1, 1), kit.mix(TEAL, "#ffe6a8", 0.16 * open), 6, INK);
    for (const [v1, v2] of [[0.06, 0.42], [0.49, 0.94]]) {
      kit.inked(pen, () => piece(0.14, v1, 0.78, v2), "#37a89c", 3, "#1d6b65");
      kit.inked(pen, () => piece(0.2, v1 + 0.03, 0.72, v2 - 0.03), TEAL, 0.1, TEAL);
    }
    kit.inked(pen, () => piece(0.86, 0.3, 0.94, 0.6), YELLOW, 3.5, INK);                 // the long handle
  }

  // Closed doors, and you know that everybody is there: light, shoes, and voices.
  function drawFeet(pen, t) {
    kit.box(pen, DOOR_SPAN[0], -13, DOOR.half * 2, 13, "#ffe9b0");
    for (let i = 0; i < 9; i++) {
      const x = DOOR_SPAN[0] + 20 + i * 28 + Math.sin(t * 2.2 + i * 1.9) * 4, up = Math.max(0, Math.sin(t * 5 + i * 2.4)) * 3;
      kit.box(pen, x - 4, -13, 8, 6, ["#3a5580", "#2f2a3a", "#7a5a3c"][i % 3]);
      kit.inked(pen, () => kit.oval(pen, x + 3, -4 - up, 9, 4.4), [CORAL, CREAM, YELLOW, "#4c86c6"][i % 4], 2.4, INK);
    }
  }

  function drawVoices(pen, t) {
    for (let i = 0; i < 3; i++) {                                                          // right through the wood
      const grow = (t * 0.7 + i / 3) % 1;
      pen.beginPath();
      pen.arc(DOOR.x, -150, 26 + grow * 74, -0.5 - Math.PI / 2, 0.5 - Math.PI / 2);
      pen.lineWidth = 6;
      pen.strokeStyle = "rgba(255, 244, 225, " + 0.75 * (1 - grow) + ")";
      pen.stroke();
    }
  }

  // The bright hallway falls into the room.
  function drawLightWedge(pen, open) {
    if (open < 0.02) return;
    const half = DOOR.half * Math.min(1, open * 1.2);
    pen.fillStyle = "rgba(255, 238, 178, " + 0.5 * open + ")";
    pen.beginPath();
    kit.polygon(pen, [DOOR.x - half, 0, DOOR.x + half, 0, DOOR.x + half * 2.1, 210, DOOR.x - half * 2.1, 210]);
    pen.fill();
    pen.fillStyle = "rgba(255, 246, 214, " + 0.5 * open + ")";
    pen.beginPath();
    kit.polygon(pen, [DOOR.x - half * 0.7, 0, DOOR.x + half * 0.7, 0, DOOR.x + half * 1.2, 150, DOOR.x - half * 1.2, 150]);
    pen.fill();
  }

  // The elevator across the hallway. Whoever is in it stands between its light and its two doors.
  function drawLift(pen, room, riders, t) {
    const time = since(room, room.my.dingAt), slide = soft(part(time - 0.25, 0.7)) * (1 - soft(part(time - 3.2, 0.9))), { x, y, wide, tall } = LIFT;
    pen.save();
    pen.beginPath();
    pen.rect(x - wide / 2, y - tall, wide, tall + 6);
    pen.clip();
    if (slide > 0) riders.forEach(one => one.draw(pen));
    for (const way of [-1, 1]) {
      const left = x + (way < 0 ? -wide / 2 : 0) + way * slide * wide / 2;
      kit.inked(pen, () => kit.roundBox(pen, left, y - tall, wide / 2, tall, 1), "#a9a4b8", 0.1, INK);
      pen.lineWidth = 4;
      pen.strokeStyle = INK;
      pen.strokeRect(left, y - tall, wide / 2, tall);
      kit.line(pen, left + 10, y - tall + 14, left + 10, y - 16, 4, "#cbc7d6");
    }
    pen.restore();
    const lit = time > 0 && time < 4.2;
    if (lit) kit.glow(pen, x, y - tall - 16, 44, "255, 226, 120", 0.9);
    kit.inked(pen, () => kit.circle(pen, x, y - tall - 16, 8), lit ? YELLOW : "#8d8797", 3.5, INK);
    const bell = since(room, room.my.bellAt);
    if (bell > 0 && bell < 1) for (let i = 0; i < 3; i++) { pen.beginPath(); pen.arc(DOOR.x - 108, -96, 14 + i * 13 + bell * 12, -0.7, 0.7); pen.lineWidth = 5; pen.strokeStyle = "rgba(43, 27, 51, " + (1 - bell) + ")"; pen.stroke(); }
  }

  // ---------- the tune ----------

  // Which note is on now, and how long ago it started.
  function noteNow(room) {
    const my = room.my, time = since(room, my.tuneAt);
    if (time < 0) return null;
    const notes = yourTune(), whole = notes.reduce((sum, note) => sum + (note.long ? 2 : 1), 0), beat = my.tune.seconds / whole;
    let at = 0;
    for (let i = 0; i < notes.length; i++) { const long = beat * (notes[i].long ? 2 : 1); if (time < at + long || i === notes.length - 1) return { i, since: time - at, starts: at }; at += long; }
  }
  // The whole floor hops a little with every note.
  function noteHop(room) { const note = noteNow(room); return note ? hopNow(note.since) : 0; }
  const hopNow = age => age < 0.34 && !calmMotion ? Math.sin(age / 0.34 * Math.PI) * 7 : 0;

  function drawNotes(pen, room, t) {
    const note = noteNow(room), notes = yourTune();
    if (!note) return;
    for (let i = 0; i < 26; i++) {
      const n = i % notes.length, started = since(room, room.my.tuneAt) - n * NOTE_EVERY - kit.hash(i, 21) * 0.5;
      if (n > note.i || started < 0 || started > 3.4) continue;
      const x = 90 + ((i * 0.618) % 1) * 1260 + Math.sin(started * 2.4 + i) * 12, y = 60 - notes[n].pitch * 14 - started * 74 + kit.hash(i, 22) * 90;
      paintNote(pen, x, y, 0.8 + kit.hash(i, 23) * 0.5, [YELLOW, CORAL, "#ff8fb4", "#7fd3c8"][i % 4], Math.min(1, (3.4 - started) * 1.6), notes[n].long);
    }
  }
  function paintNote(pen, x, y, size, color, clear, long) {
    pen.save();
    pen.globalAlpha = clear;
    pen.translate(x, y);
    pen.scale(size, size);
    kit.line(pen, 8, 0, 8, -34, 7, INK);
    if (!long) kit.line(pen, 8, -34, 20, -24, 8, INK);
    pen.beginPath();
    pen.ellipse(0, 0, 11, 8, -0.4, 0, kit.TAU);
    pen.fillStyle = color;
    pen.fill();
    pen.lineWidth = 4;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.restore();
  }


  // ==========================================================
  //  5. THE ROOM. Painted once.
  //  Wooden beams, brick, a pale floor, and morning in four windows.
  // ==========================================================

  function paintHall(pen, at) {
    const wallTop = -(at.upright ? 372 : 318), { from, to } = at, wide = to - from;
    paintBricks(pen, from, wallTop, wide, -wallTop);
    paintPanel(pen, 116, 548, wallTop);
    paintRoof(pen, at, wallTop);
    paintFloor(pen, at);
    for (const x of WINDOWS) paintWindow(pen, x);
    paintHallway(pen);
    if (at.upright) paintCalendar(pen, DOOR.x, wallTop + 30, 0.68);      // a phone sees only the doors at first. So there it hangs over them
    else { paintMatShelf(pen, -196); paintCalendar(pen, 40, -234, 1.15); }
    paintPoster(pen, 610, 1);
    for (const x of [-60, 576, 880, 1040, 1200, 1400]) if (x > from) paintPost(pen, x, wallTop);
    kit.box(pen, from, -9, wide, 9, "#8c5a45");
    paintPlant(pen, PLANTS + 26, 20, 1.05, 1);
    paintPlant(pen, PLANTS + 62, 34, 0.8, 2);
    for (const x of WINDOWS) paintSun(pen, x, at);
  }

  function paintBricks(pen, x, y, wide, tall) {
    kit.box(pen, x, y, wide, tall, BRICK);
    for (let row = 0; row * 15 < tall; row++) for (let k = 0; k * 38 < wide + 38; k++) {
      const luck = kit.hash(row * 97 + k, 11), left = x + k * 38 - (row % 2 ? 19 : 0);
      if (luck > 0.55) kit.box(pen, left, y + row * 15, 36, 13, luck > 0.84 ? "#b36a4d" : luck > 0.7 ? "#d08a69" : "#c17455");
      kit.box(pen, left + 36, y + row * 15, 2, 15, "rgba(110, 60, 48, 0.4)");
      if (k === 0) kit.box(pen, x, y + row * 15 + 13, wide, 2, "rgba(110, 60, 48, 0.4)");
    }
  }

  // A clean white wall around the big doors.
  function paintPanel(pen, left, right, top) {
    kit.inked(pen, () => kit.roundBox(pen, left, top, right - left, -top, 1), "#f5efe3", 5, INK);
    kit.box(pen, left + 3, top, right - left - 6, 34, "#e7dcc8");
    kit.box(pen, left + 3, -30, right - left - 6, 27, "#e2d6c0");
  }

  // Boards and heavy beams that come toward you.
  function paintRoof(pen, at, wallTop) {
    const { from, to, above } = at, middle = 700;
    for (let y = wallTop, high = 9, row = 0; y > -above - 60; y -= high, high *= 1.35, row++) kit.box(pen, from, y - high, to - from, high + 1, kit.darker(WOOD, 0.12 + (row % 2) * 0.05 + row * 0.02));
    for (let x = from - 200; x < to + 300; x += 150) {
      const near = middle + (x - middle) * 1.9, deep = above + 20 + wallTop;
      if (deep > 20) kit.inked(pen, () => kit.polygon(pen, [x - 9, wallTop, x + 9, wallTop, near + 34, wallTop - deep, near - 34, wallTop - deep]), "#b67838", 4, INK);
    }
    kit.toy(pen, () => kit.roundBox(pen, from - 10, wallTop - 4, to - from + 20, 26, 1), WOOD, 5, INK, () => { kit.box(pen, from, wallTop - 4, to - from, 26, WOOD); kit.box(pen, from, wallTop - 4, to - from, 6, "#e0a963"); kit.box(pen, from, wallTop + 14, to - from, 8, "#9c6530"); });
    kit.line(pen, from, wallTop + 22, to, wallTop + 22, 5, INK);
  }

  function paintPost(pen, x, top) {
    kit.toy(pen, () => kit.roundBox(pen, x - 13, top + 20, 26, -top - 18, 2), WOOD, 5, INK, () => {
      kit.box(pen, x - 13, top, 7, -top, "#e0a963");
      kit.box(pen, x + 5, top, 9, -top, "#9c6530");
      for (let i = 0; i < 5; i++) kit.line(pen, x - 2 + (i % 2) * 5, top + 60 + i * 52, x - 2 + (i % 2) * 5, top + 86 + i * 52, 2, "#9c6530");
    });
    kit.inked(pen, () => kit.polygon(pen, [x - 32, top + 22, x + 32, top + 22, x + 14, top + 48, x - 14, top + 48]), "#b67838", 5, INK);
  }

  function paintFloor(pen, at) {
    const { from, to, below } = at, floor = pen.createLinearGradient(0, 0, 0, below);
    floor.addColorStop(0, "#c9b99e");
    floor.addColorStop(0.3, FLOOR);
    floor.addColorStop(1, "#cbbb9f");
    pen.fillStyle = floor;
    pen.fillRect(from, 0, to - from, below + 4);
    for (let i = 0; i < 46; i++) {                                                          // old and a little stained. It has seen things
      const y = 14 + kit.hash(i, 41) * below, x = from + kit.hash(i, 42) * (to - from);
      pen.beginPath();
      kit.oval(pen, x, y, 40 + y * 0.5, 3 + y * 0.05);
      pen.fillStyle = i % 2 ? "rgba(255, 250, 236, 0.35)" : "rgba(140, 112, 84, 0.12)";
      pen.fill();
    }
    for (const y of [58, 126, 226]) kit.line(pen, from, y, to, y, 2, "rgba(120, 96, 74, 0.25)");
  }

  // Morning. Roofs, a water tower, and a lot of sky.
  function paintWindow(pen, x) {
    kit.toy(pen, () => kit.roundBox(pen, x - 58, -262, 116, 204, 4), "#a9dcef", 7, INK, () => {
      const sky = pen.createLinearGradient(0, -262, 0, -58);
      sky.addColorStop(0, "#8fd0ea");
      sky.addColorStop(1, "#ffe9c2");
      pen.fillStyle = sky;
      pen.fillRect(x - 60, -264, 120, 210);
      for (let i = 0; i < 6; i++) {
        const wide = 20 + kit.hash(i + x, 51) * 18, tall = 34 + kit.hash(i + x, 52) * 44;
        kit.box(pen, x - 62 + i * 21, -58 - tall, wide, tall, ["#d99a7a", "#c98068", "#e3b58d", "#b9788a"][(i + Math.round(x / 160)) % 4]);
        for (let k = 0; k < 3; k++) kit.box(pen, x - 58 + i * 21, -50 - tall + k * 14, 5, 7, "#fff0c4");
      }
      kit.line(pen, x - 40, -262, x - 58, -120, 12, "rgba(255, 255, 255, 0.35)");
      kit.line(pen, x - 18, -262, x - 58, -60, 6, "rgba(255, 255, 255, 0.3)");
    });
    for (const dx of [-19, 19]) kit.line(pen, x + dx, -260, x + dx, -60, 4.5, INK);
    for (const y of [-196, -128]) kit.line(pen, x - 56, y, x + 56, y, 4.5, INK);
    kit.inked(pen, () => kit.roundBox(pen, x - 68, -62, 136, 13, 4), "#efe3cd", 5, INK);
  }

  function paintSun(pen, x) {
    pen.fillStyle = "rgba(255, 236, 166, 0.55)";
    pen.beginPath();
    for (const [a, b] of [[-54, -21], [-17, 17], [21, 54]]) kit.polygon(pen, [x + a - 26, 12, x + b - 26, 12, x + b * 1.3 - 92, 92, x + a * 1.3 - 92, 92]);
    pen.fill();
  }

  // What you see when the doors are open: a bright hallway, and an elevator.
  function paintHallway(pen) {
    const { x, half, tall } = DOOR;
    kit.toy(pen, () => kit.roundBox(pen, x - half, -tall, half * 2, tall, 1), "#f9e3b0", 8, INK, () => {
      kit.box(pen, x - half, -tall, half * 2, tall, "#fbe8bb");
      kit.box(pen, x - half, -92, half * 2, 72, "#eccb8e");
      kit.box(pen, x - half, -20, half * 2, 24, "#d3bd97");
      kit.glow(pen, x - 40, -190, 190, "255, 252, 230", 0.8);
      for (const y of [-212, -172]) kit.inked(pen, () => kit.roundBox(pen, x - 104, y, 34 + (y === -172 ? 12 : 0), 26, 3), y === -212 ? "#7fc4bb" : "#f3a58f", 3.5, INK);
      const lift = LIFT;
      kit.inked(pen, () => kit.roundBox(pen, lift.x - lift.wide / 2 - 9, lift.y - lift.tall - 9, lift.wide + 18, lift.tall + 9, 1), "#6f687d", 4, INK);
      kit.box(pen, lift.x - lift.wide / 2, lift.y - lift.tall, lift.wide, lift.tall, "#d98f5c");
      kit.box(pen, lift.x - lift.wide / 2 + 14, lift.y - lift.tall + 12, lift.wide - 28, lift.tall - 40, "#e8a873");
      kit.box(pen, lift.x - lift.wide / 2, lift.y - 64, lift.wide, 6, "#fff0c4");
    });
    pen.lineWidth = 9;
    pen.strokeStyle = STEEL;
    pen.strokeRect(x - half - 6, -tall - 6, half * 2 + 12, tall + 8);
    pen.lineWidth = 4;
    pen.strokeStyle = INK;
    pen.strokeRect(x - half - 12, -tall - 12, half * 2 + 24, tall + 14);
  }

  // Shelves full of rolled mats, for everybody who has none.
  function paintMatShelf(pen, x) {
    kit.inked(pen, () => kit.roundBox(pen, x - 92, -176, 184, 176, 4), "#a8703a", 5, INK);
    for (let row = 0; row < 3; row++) {
      kit.box(pen, x - 84, -168 + row * 56, 168, 46, "#6d4630");
      for (let i = 0; i < 6; i++) {
        kit.inked(pen, () => kit.circle(pen, x - 69 + i * 27.6, -134 + row * 56, 12), MATS[(i * 5 + row) % 6], 3, INK);
        pen.beginPath();
        pen.arc(x - 69 + i * 27.6, -134 + row * 56, 6, 0, 4.6);
        pen.lineWidth = 2.4;
        pen.stroke();
      }
    }
  }

  // Paper with shapes on it. No words, and nobody's logo.
  function paintPoster(pen, x, kind) {
    kit.toy(pen, () => kit.roundBox(pen, x - 24, -226, 48, 64, 2), kind ? "#f6c431" : "#7fc4bb", 4, INK, () => {
      pen.beginPath();
      kit.circle(pen, x, -200, 14);
      pen.fillStyle = kind ? CORAL : CREAM;
      pen.fill();
      for (let i = 0; i < 3; i++) kit.line(pen, x - 18, -180 + i * 7, x + 18, -184 + i * 7, 4, kind ? "#2f4fa8" : CORAL);
    });
  }

  // Yesterday was the ribbon. The calendar on the wall says that today is the next day.
  function paintCalendar(pen, x, top, size) {
    pen.save();
    pen.translate(x, top);
    pen.scale(size, size);
    kit.toy(pen, () => kit.roundBox(pen, -40, 0, 80, 78, 3), CREAM, 4, INK, () => kit.box(pen, -40, 0, 80, 27, CORAL));
    kit.line(pen, -38, 27, 38, 27, 3, INK);
    Object.assign(pen, { textAlign: "center", textBaseline: "middle", fillStyle: CREAM, font: 'bold 21px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif' });
    pen.fillText("NOV", 0, 15);
    Object.assign(pen, { fillStyle: INK, font: 'bold 44px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif' });
    pen.fillText("16", 0, 54);
    pen.restore();
  }

  function paintPlant(pen, x, foot, size, seed) {
    pen.save();
    pen.translate(x, foot);
    pen.scale(size, size);
    for (let i = 0; i < 11; i++) {
      const lean = -1.25 + i * 0.25 + (kit.hash(i, 60 + seed) - 0.5) * 0.2, long = 74 + kit.hash(i, 62 + seed) * 48, tipX = Math.sin(lean) * long, tipY = -40 - Math.cos(lean) * long;
      kit.inked(pen, () => { pen.moveTo(-3, -36); pen.quadraticCurveTo(tipX * 0.5 - 13, tipY * 0.7 - 12, tipX, tipY); pen.quadraticCurveTo(tipX * 0.5 + 13, tipY * 0.7 + 8, 3, -36); }, ["#3f8a55", "#2f7350", "#63a35c"][i % 3], 3, INK);
    }
    kit.toy(pen, () => kit.polygon(pen, [-24, -40, 24, -40, 17, 0, -17, 0]), "#cf7650", 4, INK, () => kit.box(pen, 5, -40, 22, 40, "#b05f40"));
    kit.inked(pen, () => kit.roundBox(pen, -27, -46, 54, 10, 3), "#df8c66", 4, INK);
    pen.restore();
  }


  // ==========================================================
  //  6. ROOM TO FLOW
  //  One huge room, and nothing in it but an echo. You wind up and
  //  launch, and you slide and slide, and you still don't reach
  //  the wall. Then your friends run in, each one another way.
  //  And then the boxes: tap one, and as many friends as it has
  //  hand prints come and carry it where you point.
  //
  //  Try this: change CROSSING to 3 or 9. Or paint more hand
  //  prints on a box.
  // ==========================================================

  const CROSSING = 5;                                          // so many launches from the door to the far wall
  const PIECE = 570, PIECES = 7, HALL = PIECE * PIECES;        // the hall is made of pieces, like a toy train
  const FIRST_STEP = 400, WALL_STOP = HALL - 70, LAUNCH = (WALL_STOP - FIRST_STEP) / CROSSING;
  const WIND_UP = 0.7, SLIDING = 1.5;                          // seconds: to wind up all the way, and to slide until you stand
  const RUN = 390, ARMS_WIDE = 330, HURRY = 470, CARRYING = 215;                  // steps in one second
  const WALK_IN = 200, WALL_NEAR = 40;                         // and this close to the wall you touch it
  const LINE_STAYS = 4.5;                                      // "You didn't even reach the wall!" is gone before you get there
  const ENOUGH = 5;                                            // nobody touches for this long? Then the next thing happens by itself
  const TRIES = 3, WAITS_FOR_YOU = 9;                          // so many touches next to the box, or so many seconds, and your friends start without you
  const CARRY_ON = 8;                                          // so many seconds you can change your mind while they carry. Then their arms are tired
  const PLAY_WITH_FRIENDS = 8;                                 // seconds of running around, all together
  const DEEP = 0.0016;                                         // how much bigger things get when they come closer to you
  const OVERHEAD = 104;                                        // this high they carry a box

  // The boxes, in the order they come in. prints: so many hands it needs. wide: how big it is.
  const BOXES = [{ prints: 2, wide: 120 }, { prints: 6, wide: 204, heavy: true }, { prints: 4, wide: 190, last: true }];
  const PRINTS = ["#e4572e", "#17a59b", "#f2b134", "#7a5bb0", "#4c86c6", "#d9567a"];

  // The last box has the big thing that did not fit when the wall came (the same list as in lamp-wall.js).
  const BIG_THINGS = [["couch", "The couch"], ["desk", "The front desk"], ["speakers", "The big speaker"], ["board", "The welcome board"], ["plants", "The big plant"], ["water", "The water station"]];
  const FITS_IN_A_BOX = ["water", "shoes", "plants", "desk", "speakers", "board"];
  const bigThing = () => BIG_THINGS.find(([id]) => savings.owned.includes(id)) || ["plants", "The big plant"];
  const itIsBack = room => "The couch is back. And it missed you.".replace("The couch", room.my.big[1]);

  // Where everybody stands: how far from the middle of the picture, and how close to you. On a wide picture they stand further apart.
  // Two more numbers? That is another place, only for a wide picture.
  const SPOT = { pile: [-168, 92], you: [-2, 262, -48, 262], margarita: [156, 388, 195, 384], vero: [-196, 30], vanessa: [-252, 62] };
  const REST = [[-214, 186], [-186, 290], [-124, 352, -150, 352], [46, 360, 14, 356], [104, 346, 72, 354], [212, 200, 244, 60]];     // your six friends, when they wait. On a phone nobody stands between you and the box: there is the big thumb
  const GOOD_PLACES = [[22, 84], [172, 92], [124, 214]];                                                // three places that glow. But you can point anywhere
  // The end: the big thing hops to the place right in front of you, and everybody comes around it.
  const MISSED_YOU = [0, 190], HOPS = [0.7, 1.9];                                                       // from this second to that one it hops
  const AROUND = [[-134, -52], [-174, 4], [-142, 56], [134, -52], [142, 56], [176, 4]];                 // your six friends
  const BEHIND_IT = { vanessa: [-64, -66], vero: [4, -70], margarita: [74, -66] };
  const FLOPS = 3;                                                                                      // on the couch there is room for two: this friend flops down next to you
  const RUNS = [                                                                                        // each one runs another way, there and back
    [[250, 30], [-250, 44]], [[-120, 330], [-220, 110]], [[110, 90], [-230, 80]],
    [[190, 316], [-170, 330]], [[-40, 26], [236, 130]], [[90, 340], [190, 170]]
  ];

  // Running with your arms out like an airplane. And carrying something high over your head.
  const legs = (t, speed, wide, more) => {
    const k = Math.sin(t * speed), hop = Math.abs(k) * 3;
    return { hip: [0, -33 - hop], chest: [3, -53 - hop], head: [5, -71 - hop], kneeL: [k * wide, -19 - hop], kneeR: [-k * wide, -19 - hop],
             footL: [k * wide * 1.3 - 3, -Math.max(0, -k) * 10], footR: [-k * wide * 1.3 - 3, -Math.max(0, k) * 10], ...more };
  };
  const planeArms = t => { const tilt = Math.sin(t * 2.6) * 9; return { elbowL: [-16, -54 - tilt / 2], elbowR: [20, -54 + tilt / 2], handL: [-34, -55 - tilt], handR: [38, -55 + tilt] }; };
  const ARMS_UP = { chest: [0, -53], head: [0, -70], elbowL: [-19, -76], elbowR: [19, -76], handL: [-15, -98], handR: [15, -98] };
  People.addPose("muralPlane", t => legs(t, 9, 11, planeArms(t)), t => legs(0, 0, 0, { ...planeArms(t), roll: t * 7 }));
  People.addPose("muralLift", t => legs(t, 7, 6, ARMS_UP));


  // ---------- what you see of the hall ----------

  const LINE = upright => upright ? 205 : 132;                               // on this line you run and launch

  // zoom 1 is close, 0.6 is far away. cam is the place in the hall that you see in the middle.
  function hallView(room) {
    const { top, tall, wide, middle, upright } = room.box, near = upright ? wide / 640 : tall / 600, s = near * room.my.zoom, foot = top + tall * (room.my.round ? upright ? ROUND_FLOOR.upright : ROUND_FLOOR.side : upright ? 0.6 : 0.62), seen = wide / s;
    const least = seen / 2 / closer(LINE(upright)) - 30, cam = Math.max(least, Math.min(HALL - least, room.my.look));
    return { s, near, foot, seen, cam, middle, upright, wallTop: upright ? -372 : -318, above: (foot - top) / s, below: (top + tall - foot) / s,
             stretch: Math.max(1, Math.min(2.1, wide / near / 640)) };
  }
  // x is a place in the hall. y is 0 at the back wall, and more when it is closer to you. Then it is bigger, too.
  const closer = y => 1 + y * DEEP;
  const place = (at, x, y) => ({ x: (x - at.cam) * closer(y), y, size: 0.9 * closer(y) });
  const onGlass = (at, x, y) => ({ x: at.middle + (x - at.cam) * closer(y) * at.s, y: at.foot + y * at.s });
  const floorLine = (at, y) => at.upright ? y : Math.min(218, 16 + y * 0.57);                                          // a flat phone has less floor
  const spotOf = (room, [x, y, wideX = x, wideY = y]) => { const at = hallView(room), up = at.upright; return { x: room.my.base + (up ? x : wideX) * at.stretch, y: floorLine(at, up ? y : wideY) }; };

  const lineOf = room => LINE(hallView(room).upright);

  // From your finger back to the floor: never on the wall, never outside, and never on top of something else.
  function floorUnder(room, box, x, y) {
    const { my } = room, at = hallView(room), low = Math.max(46, Math.min(at.below - 30, (y - at.foot) / at.s)), edge = at.seen / 2 / closer(low) - box.wide / 2;
    const inside = want => Math.max(at.cam - edge, Math.min(at.cam + edge, want)), inTheWay = my.boxes.filter(one => one.does === "down");
    inTheWay.push({ ...spotOf(room, SPOT.you), wide: 60 });                                              // never on your toes
    if (!box.last) inTheWay.push({ ...spotOf(room, SPOT.pile), wide: 190 });                             // here the next box comes in
    let across = inside(at.cam + (x - at.middle) / at.s / closer(low));
    for (const one of [...inTheWay, ...inTheWay]) {
      const apart = (one.wide + box.wide) / 2, off = across - one.x, way = off < 0 ? -1 : 1;
      if (Math.abs(low - one.y) > 42 || Math.abs(off) >= apart) continue;
      across = inside(one.x + way * apart);
      if (Math.abs(across - one.x) < apart - 1) across = inside(one.x - way * apart);
    }
    return { x: across, y: low };
  }

  // In a straight line. True when they are there.
  function goTo(one, { x, y }, speed, dt) {
    const dx = x - one.x, dy = (y - one.y) * 2, far = Math.hypot(dx, dy), step = speed * dt;
    one.moves = far > step;
    if (Math.abs(dx) > 6 && one.moves) one.left = dx < 0;
    Object.assign(one, one.moves ? { x: one.x + dx / far * step, y: one.y + dy / far * step / 2 } : { x, y });
    return !one.moves;
  }
  const does = (one, what, room) => Object.assign(one, { does: what, since: room.time });


  // ---------- whatever you touch, it answers ----------
  // A friend hops. A box wiggles. You say hola, and the room says it back. And if nothing is there, the empty hall rings like a bell.

  // Who or what is under your finger? The nearest one.
  function whoIsThere(room, x, y) {
    const { my } = room, at = hallView(room), all = [];
    const look = (one, kind, high, size) => {
      const spot = onGlass(at, one.x, one.y), big = closer(one.y) * at.s;
      all.push({ one, kind, away: Math.hypot(spot.x - x, spot.y - high * big - y) - Math.max(24 / view.scale, size * big) });
    };
    look(my.you, "you", 44, 40);
    if (my.friendsAt) {
      for (const one of my.friends) look(one, "friend", 44, 40);
      for (const id in my.founders) if (heroNow().id !== id) look(my.founders[id], "friend", 44, 40);
    }
    for (const box of my.boxes) if (box.does === "down") look(box, "box", box.wide * 0.3, box.wide * 0.46);
    return all.filter(one => one.away < 0).sort((a, b) => a.away - b.away)[0];
  }

  function answer(room, x, y) {
    const { my } = room, found = whoIsThere(room, x, y), thing = my.boxes[2];
    if (!found) echo(room, x, y);
    else if (found.kind === "you" && !my.satAt) sayHola(room);
    else {
      const one = found.kind === "you" ? thing : found.one;                                              // you sit on it? Then it bounces with you
      one.hopAt = room.time;
      Sound.play(one === thing ? "boing" : "pop");
    }
    return found;
  }
  // From left to right it goes up, like on a piano.
  function echo(room, x, y) {
    const { left, wide } = room.box;
    room.my.rings = room.my.rings.filter(one => room.time - one.at < 0.8).concat({ x, y, at: room.time });
    Sound.note("bell", Math.max(0, Math.min(4, Math.floor((x - left) / wide * 5))), 0.15);
  }
  function sayHola(room) { room.my.heyAt = now(room); Sound.note("bell", 3, 0.3); }

  const HOP = 0.45;                                                          // seconds
  const hopsNow = (room, one) => one.hopAt > 0 && room.time - one.hopAt < HOP;
  const hopHigh = (room, one) => hopsNow(room, one) ? Math.sin((room.time - one.hopAt) / HOP * Math.PI) * 26 : 0;

  // The big thumb stands next to the thing, so you can still see it. At the right edge it is a left thumb.
  function showWhere(brush, room, spot) {
    const now = room.time % 2.4, { right, bottom } = room.box, size = Math.max(1.5, 1.7 / view.scale), away = spot.size + 46;
    brush.globalAlpha = 0.9;
    if (room.byKeys) return drawKeys(brush, ["jump"], now > 0.7 && now < 1.1 ? ["jump"] : [], spot.x, spot.y + (spot.y + away + 30 < bottom ? away : -away));
    const way = spot.x + spot.size * 0.8 + 34 * size > right ? -1 : 1;
    brush.translate(spot.x + way * spot.size * 0.8, spot.y + spot.size * 0.5);
    brush.scale(way, 1);
    drawThumb(brush, SHOW_TAP.thumb, now, 0, 0, size);
  }

  // Here you only watch. But the room still answers when you touch it.
  addHand("muralLook", {
    quietIsRight: true,
    step(room, beat) { if (room.beatTime > beat.seconds + room.wait) room.done(); },
    tap(room, beat, x, y) { answer(room, x, y); },
    up(room, beat, x, y) { answer(room, x, y); },
    key(room) { if (room.my.openAt) Object.assign(room.my.boxes[2], { hopAt: room.time }); else sayHola(room); },
    play: () => [["wait", 0.8]]
  });

  // Tap yourself, and you say hola.
  addHand("muralHola", {
    ...HANDS.tap,
    tap(room, beat, x, y) {
      if (room.spotAt(x, y)) return this.pick(room, beat, { id: "you" });
      answer(room, x, y);
      room.miss();
    },
    hint(brush, room) { showWhere(brush, room, room.spots()[0]); },
    play(room) { const [spot] = room.spots(); return [["wait", 0.3], ["tap", spot.x, spot.y]]; }
  });


  // ---------- the first hand: wind up, and let go ----------
  // Pull down, hold, let go. Slide to the side and you run. Tap and you hop. It is all like in a level.

  addHand("muralLaunch", {
    key(room, beat, name) { wind(room, pullOf(room)); if (name === "jump") hop(room); },
    slide(room) { wind(room, pullOf(room)); },
    tap(room, beat, x, y) {
      const { you, friendsAt } = room.my, found = friendsAt && whoIsThere(room, x, y);
      if (you.does === "wind") { if (!room.fingers.includes(you.by)) calmDown(you); return; }          // pushed back up: you changed your mind
      if (found && found.kind === "friend") return answer(room, x, y);
      if (!hop(room)) echo(room, x, y);
      if (!beat.free) room.miss();
    },
    helped(room) { wind(room, "friend"); },
    together(room, beat, part) { if (part > 0.28) letGo(room, 1.05); },
    // The first launch ends the beat. After that you play as long as you like, until you touch the wall.
    step(room, beat) {
      const { you, marks } = room.my, alone = beat.free === "wall";
      if (alone && room.voice && room.beatTime > LINE_STAYS) room.say("");
      if (you.does === "slide" || you.does === "wind") return;
      if (!beat.free) { if (marks.length) room.done(); return; }
      const wall = alone && you.x > WALL_STOP - WALL_NEAR;
      if (wall || room.beatTime > beat.seconds || (alone && room.quiet > ENOUGH)) room.done();
    },
    hint(brush, room) {
      const { middle, right, wide, bottom, upright } = room.box, now = room.time % 2.4;
      const x = upright ? middle : Math.min(right - 120 / view.scale, middle + wide * 0.3), y = bottom - (upright ? 130 : 84) / view.scale;
      if (room.my.you.does !== "stand") return;
      brush.globalAlpha = 0.9;
      if (room.byKeys) drawKeys(brush, ["spin"], now > 0.4 && now < 1.5 ? ["spin"] : [], x, y);
      else drawThumb(brush, MOVES.launch.thumb, now, x, y, Math.max(1.7, 1.9 / view.scale));
    },
    play: () => [["wait", 0.4], ["pull"], ["wait", 0.6]]
  });

  const calmDown = you => Object.assign(you, { does: "stand", charge: 0, high: 0, by: null });

  // The finger that pulls down, or the Down key. One pull is one launch, so a finger that launched has to come up first.
  const pullOf = room => room.fingers.find(one => one !== room.my.you.used && (one.name === "spin" || (!one.name && one.y - one.startY > Math.max(SLIDE / view.scale, Math.abs(one.x - one.startX) * 0.8))));

  function wind(room, by) {
    const { you } = room.my;
    if (!by || you.does === "wind" || you.does === "slide") return;
    does(you, "wind", room);
    Object.assign(you, { by, charge: 0, high: 0, letGo: false });
    Sound.play("windup", 0);
  }
  // A quick pull winds up a bit further by itself, so every launch goes somewhere.
  function letGo(room, seconds = SLIDING) { const { you } = room.my; if (you.does === "wind" && !you.letGo) Object.assign(you, { letGo: true, seconds }); }

  function launch(room, longest = LAUNCH) {
    const { you, marks } = room.my, power = 0.4 + 0.6 * you.charge, far = you.x + you.dir * longest * power, y = lineOf(room);
    Sound.play("launch", you.charge);
    puff(room, you.x - you.dir * 20, you.y);
    does(you, "slide", room);
    Object.assign(you, { from: you.x, to: far > WALL_STOP - WALL_NEAR ? WALL_STOP : Math.max(120, far), used: you.by, by: null });
    marks.push({ from: you.x, to: you.x, y });
  }
  function hop(room) {
    const { you } = room.my;
    if (!["stand", "run", "walkIn"].includes(you.does)) return false;
    does(you, "hop", room);
    Sound.play("jump");
    return true;
  }

  function stepYou(room, dt) {
    const { you } = room.my, plays = room.beat.hand === "muralLaunch" && !room.together, age = room.time - you.since, line = lineOf(room), most = 420 * dt;
    if (you.does === "walkIn") {                                                                         // through the door. You can pull or run from the first moment
      if (goTo(you, { x: FIRST_STEP, y: line }, WALK_IN, dt) || wayOf(room)) calmDown(you);
      return wind(room, pullOf(room));
    }
    Object.assign(you, { y: you.y + Math.max(-most, Math.min(most, line - you.y)), moves: false });
    if (you.does === "wind") {
      if (you.by !== "friend" && !room.fingers.includes(you.by)) letGo(room);
      you.charge = Math.min(1, you.charge + dt / WIND_UP);
      if ((you.letGo && you.charge > 0.35) || age > WIND_UP + 0.9) launch(room);                         // very long? Then it goes off by itself
      return;
    }
    if (you.does === "slide") return slideOn(room, Math.min(1, age / you.seconds));
    if (you.does === "hop") { you.high = Math.sin(Math.min(1, age / 0.5) * Math.PI) * 58; if (age > 0.5) calmDown(you); }
    const way = plays ? wayOf(room) : 0;
    if (way) Object.assign(you, { dir: way, x: Math.max(120, Math.min(WALL_STOP, you.x + way * RUN * dt)) });
    if (you.does !== "hop") you.does = way ? "run" : "stand";
    if (plays) wind(room, pullOf(room));                                                                 // you pulled already while you were still sliding
  }

  // Which way does a thumb or an arrow want to go? -1 is left, 1 is right, 0 is nowhere.
  function wayOf(room) {
    const arrow = room.fingers.find(one => one.name === "left" || one.name === "right"), finger = room.fingers.find(one => !one.name && one.beat === room.beatNow);
    if (arrow) return arrow.name === "left" ? -1 : 1;
    if (!finger || finger === room.my.you.used) return 0;
    const side = finger.x - finger.startX;
    return Math.abs(side) > 14 / view.scale && Math.abs(side) > Math.abs(finger.y - finger.startY) ? Math.sign(side) : 0;
  }

  function slideOn(room, part) {
    const { you, marks } = room.my;
    you.x = you.from + (you.to - you.from) * (1 - (1 - part) * (1 - part));                              // fast at first, and then slower and slower
    marks[marks.length - 1].to = you.x;
    if (part < 1) return;
    if (you.x > WALL_STOP - 1) { you.dir = -1; Sound.play("thump"); puff(room, you.x + 30, you.y); }     // five of them, and you touch the wall
    if (you.x < 121) you.dir = 1;
    calmDown(you);
  }
  function puff(room, x, y) { room.my.dust = room.my.dust.filter(one => room.time - one.at < 1).concat({ x, y, at: room.time }); }


  // ---------- the second hand: tap a box, and point ----------
  // Or drag it. And while they carry you can change your mind: they follow your finger.

  addHand("muralCarry", {
    start(room, beat) { gather(room); boxOf(room, beat).wanted = true; },
    down(room, beat, x, y) { const box = boxOf(room, beat); box.grabbed = !box.picked && Boolean(room.spotAt(x, y)); },
    up(room, beat, x, y) {
      const box = boxOf(room, beat);
      if (box.grabbed) pick(room, box);
      if (!box.picked) nextToIt(room, box, x, y); else if (!point(room, box, floorUnder(room, box, x, y))) echo(room, x, y);
    },
    tap(room, beat, x, y) {
      const box = boxOf(room, beat), spot = room.spotAt(x, y);
      if (box.picked) { if (!point(room, box, spot && spot.floor || floorUnder(room, box, x, y))) echo(room, x, y); }
      else if (spot) pick(room, box);
      else nextToIt(room, box, x, y);
    },
    key(room, beat, name) {
      const box = boxOf(room, beat), all = room.spots(), { length } = all;
      if (!length) return;
      if (name === "left") room.glow = (room.glow + length - 1) % length;
      if (name === "right") room.glow = (room.glow + 1) % length;
      if (name === "jump") { if (box.picked) point(room, box, all[room.glow].floor); else pick(room, box); }
    },
    // You only watch? Then your friends start by themselves. And also when you do a lot of other things for a long time.
    step(room, beat) {
      const box = boxOf(room, beat);
      if (box.does === "down") return room.done();
      if (box.goal || box.does === "away") return;
      if (room.time - (box.pickedAt || box.since) > WAITS_FOR_YOU) return withoutYou(room, box);
      if (room.quiet < ENOUGH) return;
      if (box.picked) point(room, box, freePlaces(room)[0]); else pick(room, box);
      room.quiet = ENOUGH - 1.5;
    },
    hint(brush, room) { const spot = room.spots()[room.glow]; if (spot) showWhere(brush, room, spot); },
    play(room) { const [spot] = room.spots(); return spot ? [["wait", 0.3], ["tap", spot.x, spot.y]] : [["wait", 0.3]]; }
  });

  const boxOf = (room, beat) => room.my.boxes[beat.box];
  const freePlaces = room => GOOD_PLACES.map(one => spotOf(room, one)).filter(one => !room.my.boxes.some(({ goal }) => goal && Math.hypot(goal.x - one.x, (goal.y - one.y) * 2) < 130));

  // First the box glows. Then the good places do.
  function boxSpots(room) {
    const box = boxOf(room, room.beat), at = hallView(room);
    if (!box || box.goal || box.does === "away") return [];
    if (box.picked) return freePlaces(room).map((floor, i) => ({ id: "place " + i, floor, ...onGlass(at, floor.x, floor.y), size: 34 }));
    const pile = spotOf(room, SPOT.pile), { x, y } = onGlass(at, pile.x, pile.y), big = closer(pile.y) * at.s;
    return [{ id: "box", x, y: y - box.wide * 0.32 * big, size: box.wide * 0.52 * big }];
  }

  // Who helps? The friend you touched, and then as many more as there are hand prints.
  function pick(room, box, helper) {
    const { friends } = room.my, first = box.last ? 2 : 0;                    // so everybody carries something
    if (box.picked) return;
    box.team = [...new Set([...friends.filter(one => one === helper), ...friends.slice(first), ...friends])].slice(0, box.prints);
    box.team.forEach((one, i) => Object.assign(one, { box, slot: slotOf(box, i), there: false }));
    Object.assign(box, { picked: true, pickedAt: room.time });
    room.glow = 0;
    Sound.play("pop");
  }
  // True when they go there. They carry for a long time already? Then they put it down where you pointed before.
  function point(room, box, goal = spotOf(room, GOOD_PLACES[0])) {
    if (["lands", "down"].includes(box.does) || (box.does === "carried" && room.time - box.since > CARRY_ON)) return false;
    box.goal = goal;
    room.my.pointedAt = room.time;
    Sound.play("tick");
    return true;
  }
  // You touched something next to the box. A friend? She helps! Yourself? You say hola, and they come. Something else? The big thumb shows how.
  function nextToIt(room, box, x, y) {
    const found = answer(room, x, y);
    if (box.does === "away") return;
    if (found && found.kind !== "box") return pick(room, box, found.one);
    if (!room.misses) room.miss();
    if (++box.tries >= TRIES) withoutYou(room, box);
  }
  function withoutYou(room, box) { pick(room, box); point(room, box, freePlaces(room)[0]); }
  // Every hand print has its person. More than two? Then they stand in two rows under the box.
  function slotOf({ prints, wide }, i) {
    const rows = prints < 3 ? 1 : 2, across = Math.ceil(prints / rows), k = i % across;
    const back = rows === 2 && i < across, shift = rows === 1 ? 0 : (back ? -0.25 : 0.25) / across;
    return { x: ((k + 0.5) / across - 0.5 + shift) * wide * 0.86, y: rows === 1 ? 0 : back ? -15 : 13 };
  }

  // The life of a box: away, comes, waits, called, lifts, carried, lands, down.
  function stepBox(room, box, dt) {
    const { vanessa, vero } = room.my.founders, age = room.time - box.since, pile = room.my.base && spotOf(room, SPOT.pile), part = seconds => soft(Math.min(1, age / seconds));
    if (box.does === "away" && box.wanted && (vanessa.out || vero.out)) { does(box, "comes", room); Sound.play("whoosh"); }
    if (box.does === "comes") {
      Object.assign(box, { x: pile.x - (1 - part(1)) * hallView(room).seen * 0.36, y: pile.y });
      if (age > 1) does(box, "waits", room);
    } else if (box.does === "waits" && box.picked) does(box, "called", room);
    else if (box.does === "called") {                                        // one hand after the other, and each one rings
      const hands = box.team.filter(one => one.there).length;
      if (hands > box.hands) Sound.note("bell", Math.min(4, hands - 1), 0.25);
      box.hands = hands;
      if (hands < box.team.length || age < 0.4) return;
      does(box, "lifts", room);
      Sound.play("whoosh");
      if (box.heavy) room.say("Many hands!");
    } else if (box.does === "lifts") {
      box.high = OVERHEAD * part(0.45);
      if (age > 0.6 && box.goal) does(box, "carried", room);
    } else if (box.does === "carried") {
      if (goTo(box, box.goal, CARRYING, dt)) does(box, "lands", room);
    } else if (box.does === "lands") {
      box.high = OVERHEAD * (1 - part(0.3));
      if (age > 0.3) setDown(room, box);
    }
  }
  function setDown(room, box) {
    does(box, "down", room);
    box.high = 0;
    for (const one of box.team) one.box = null;
    for (const way of [-1, 1]) puff(room, box.x + way * box.wide / 2, box.y);
    room.my.landedAt = room.time;
    Sound.play("thump");
  }


  // ---------- your friends, and the three who set up the room ----------

  // The middle of everybody: where you are, but never so close to a wall that somebody has no room.
  const middleOf = room => { const edge = 330 * hallView(room).stretch + 60; return Math.max(edge, Math.min(HALL - edge, room.my.you.x)); };

  // They come in behind you, from the left.
  function comeIn(room) {
    const { my } = room, at = hallView(room), left = at.cam - at.seen / 2 - 70;
    if (my.friendsAt) return;
    Object.assign(my, { friendsAt: now(room), around: middleOf(room) });
    my.friends.forEach((one, i) => Object.assign(one, { x: left - i * 74, y: RUNS[i][0][1], around: my.around }));
    ["margarita", "vero", "vanessa"].forEach((id, i) => Object.assign(my.founders[id], { x: left - 120 - i * 90, y: 40 + i * 16 }));
    Sound.music("muralpark");
    Sound.place("muralpark");
  }

  // From here on everybody stays around one place, and so does the picture.
  function gather(room) {
    const { my } = room, late = !my.friendsAt;
    if (my.base) return;
    my.base = middleOf(room);
    calmDown(my.you);
    if (!late) return;
    Object.assign(my, { look: my.base, zoom: 1 });         // you came here in one jump? Then they are here already
    comeIn(room);
    my.friends.forEach((one, i) => Object.assign(one, spotOf(room, REST[i])));
    Object.assign(my.founders.margarita, spotOf(room, SPOT.margarita));
    Object.assign(my.you, spotOf(room, SPOT.you));
    my.around = my.base;
  }

  function stepFriend(room, one, i, dt) {
    const { box } = one, { base, openAt } = room.my, carries = box && ["lifts", "carried", "lands"].includes(box.does);
    if (hopsNow(room, one) && !carries) { one.moves = false; return; }       // first the hop, and then on
    if (box) {
      const spot = { x: box.x + one.slot.x, y: box.y + one.slot.y };
      if (["comes", "waits", "called"].includes(box.does)) one.there = goTo(one, spot, HURRY, dt) && box.does === "called";
      else Object.assign(one, spot, { moves: box.does === "carried", left: Boolean(box.goal) && box.goal.x < box.x });
      return;
    }
    if (openAt) return goTo(one, sitsOnIt(room, i) ? nextToYou(room) : aroundIt(room, AROUND[i]), HURRY, dt);
    if (base) return goTo(one, spotOf(room, REST[i]), HURRY * 0.7, dt);
    const at = hallView(room), [x, y] = RUNS[i][one.turn % 2];
    if (goTo(one, { x: one.around + x * at.stretch, y: floorLine(at, y) }, ARMS_WIDE, dt)) Object.assign(one, { turn: one.turn + 1, around: middleOf(room) });       // they stay near you
  }

  // Places around the big thing. On a wide picture they are not further apart: everybody wants to be close.
  function aroundIt(room, [x, y]) { const home = spotOf(room, MISSED_YOU); return { x: home.x + x, y: Math.max(16, home.y + (hallView(room).upright ? y : y * 0.7)) }; }
  const onCouch = room => room.my.boxes[2].thing === "couch";
  const sitsOnIt = (room, i) => i === FLOPS && onCouch(room) && room.my.satAt > 0 && room.time - room.my.satAt > 0.7;
  const nextToYou = room => ({ x: room.my.boxes[2].x + 44, y: room.my.boxes[2].y + 8 });

  // Vanessa and Vero push the boxes in. Vero brings the speaker first. Margarita carries mats, and it is one too many.
  function stepFounders(room, dt) {
    const { my } = room, at = hallView(room), { margarita, vero, vanessa } = my.founders, time = room.time - my.friendsAt;
    const comes = my.boxes.find(box => box.does === "comes"), more = my.base ? my.boxes.some(box => box.does === "away") : time > PLAY_WITH_FRIENDS - 3;
    if (my.openAt) { for (const id in BEHIND_IT) { goTo(my.founders[id], aroundIt(room, BEHIND_IT[id]), 360, dt); my.founders[id].pushes = false; } return; }
    const mine = my.base ? spotOf(room, SPOT.margarita) : { x: my.around + 150 * at.stretch, y: 34 };
    const isNear = Math.abs(margarita.x - mine.x) < 40;                       // first along the wall behind everybody, and then to the front. So she never hides you
    if (goTo(margarita, isNear ? mine : { x: mine.x, y: 34 }, 250, dt)) {
      margarita.left = true;                                                 // she looks at all of you
      if (!my.dropped && time > 1 && heroNow().id !== "margarita") { my.dropped = { x: margarita.x, y: margarita.y, at: room.time }; Sound.play("mat"); }
    }
    [vanessa, vero].forEach((one, i) => {
      one.pushes = Boolean(comes && one.out);
      if (one.pushes) return Object.assign(one, { x: comes.x - comes.wide * 0.5 - 28 - i * 14, y: comes.y - 4 + i * 18, moves: true, left: false });
      if (i && !my.speaker) { if (goTo(one, { x: my.around + 176 * at.stretch, y: 24 }, 330, dt)) my.speaker = { x: one.x + 48, y: 23 }; return; }
      const home = my.base ? spotOf(room, i ? SPOT.vero : SPOT.vanessa) : { x: my.around - 80 * at.stretch, y: 44 };
      const there = goTo(one, more ? { x: at.cam - at.seen / 2 - 100, y: 70 + i * 16 } : home, 360, dt);
      one.out = more && there;                                               // outside, at the next box
    });
  }


  // ---------- what happens, one beat after the other ----------

  const youSpot = room => { const { you } = room.my, at = hallView(room), { x, y } = onGlass(at, you.x, you.y), big = closer(you.y) * at.s; return [{ id: "you", x, y: y - 68 * big, size: 82 * big }]; };
  const yourVoice = room => { const { you } = room.my, { x, y } = onGlass(hallView(room), you.x, you.y); return { name: "", x, y }; };

  const FLOW_BEATS = [
    // The door is open, and you walk in. Nobody is here yet, only you.
    { hand: "muralLaunch", say: "Go on. Launch!", showAfter: 0.5, patience: 9, start: getReady,
      done({ my }) { if (!my.marks.length) { my.you.x = FIRST_STEP + LAUNCH; my.marks.push({ from: FIRST_STEP, to: my.you.x, y: my.you.y }); } calmDown(my.you); } },
    { hand: "muralLaunch", free: "wall", gentle: true, seconds: 26, showAfter: 2.4, say: "You didn't even reach the wall!" },
    // Your voice goes all the way, and it comes back. Two times.
    { hand: "muralHola", spots: youSpot, sound: null, showAfter: 0.8, patience: 7, done(room) { room.my.holaAt = now(room); } },
    { hand: "muralLook", slow: true, seconds: 3.6, say: "Hola... hola... hola.", who: yourVoice,
      start(room) { [0, 1, 2].forEach(n => room.later(0.05 + n * 0.95, () => Sound.note("bell", 3 - n, 0.5 - n * 0.1))); } },
    { hand: "muralLaunch", free: "friends", gentle: true, seconds: PLAY_WITH_FRIENDS, showAfter: 99, start: comeIn, done: ({ my }) => calmDown(my.you) },
    ...BOXES.map(({ heavy }, box) => ({ hand: "muralCarry", box, gentle: true, showAfter: box ? 2.4 : 0.9, spots: boxSpots, say: heavy ? "This one is heavy. Who helps?" : undefined, done: room => finish(room, room.my.boxes[box]) })),
    { hand: "muralLook", slow: true, seconds: 6.2, say: itIsBack, start(room) {
      const { my } = room, { x, y } = my.boxes[2];
      Object.assign(my, { openAt: now(room), cameFrom: { x, y } });
      Sound.play("tape");
      room.later(0.5, () => Sound.play("boing"));
      room.later(2.3, () => Sound.play("cheer"));
      if (onCouch(room)) room.later(3.1, () => { my.boxes[2].hopAt = room.time; Sound.play("boing"); });            // and there comes your friend
    } }
  ];

  // Walls and people are painted the first time we need them. We do that now, so nothing stops while you fly.
  function getReady(room) {
    const pen = kit.hiddenCanvas(1, 1, 1, () => {}).getContext("2d");
    HAS_WINDOW.forEach((_, n) => pieceOf(room, hallView(room), n));
    for (const { look } of room.my.friends) drawPerson(pen, look, "muralPlane", 0, 0, 0);
    for (const id in room.my.founders) drawPerson(pen, id, "walk", 0, 0, 0);
  }

  // Whoever ended the beat: now this box stands where it belongs.
  function finish(room, box) {
    gather(room);
    if (box.does === "down") return;
    const goal = box.goal || freePlaces(room)[0] || spotOf(room, GOOD_PLACES[0]);
    Object.assign(box, goal, { goal, picked: true, high: 0, does: "down", hands: box.prints });
    for (const one of room.my.friends) one.box = null;
  }

  // On the other boxes are two more of your things. Do you own nothing yet? Then it is a speaker and the water.
  function startFlow() {
    const big = bigThing(), others = [...savings.owned, "speakers", "water"].filter((id, i, all) => id !== big[0] && FITS_IN_A_BOX.includes(id) && all.indexOf(id) === i);
    const founders = {}, things = [others[1], others[0], big[0]];
    for (const id of ["margarita", "vero", "vanessa"]) founders[id] = { x: -500, y: 40 };
    return { big, founders, look: calmMotion ? FIRST_STEP : 1500, zoom: calmMotion ? 0.8 : 0.56, base: 0, around: 0, marks: [], dust: [], rings: [], holaAt: 0, heyAt: 0, friendsAt: 0, landedAt: 0, pointedAt: 0, openAt: 0, satAt: 0, cameFrom: null, speaker: null, dropped: null,
             you: { x: DOOR.x, y: 6, dir: 1, does: "walkIn", since: 0, charge: 0, high: 0, seconds: SLIDING },
             friends: sixFriends().map(look => ({ look, x: -500, y: 40, turn: 0, around: 0, box: null })),
             boxes: BOXES.map((box, i) => ({ ...box, thing: things[i], does: "away", since: 0, x: -500, y: 90, high: 0, hands: 0, team: [], goal: null, picked: false, pickedAt: 0, tries: 0, wanted: false })) };
  }

  function stepFlow(room, dt) {
    if (room.my.round) return stepRound(room, dt);         // Quick play: part 7
    const { my } = room, { you } = my, opening = you.does === "walkIn";
    if (my.openAt) itMissedYou(room, dt);
    else if (my.base) goTo(you, spotOf(room, SPOT.you), RUN, dt);
    else stepYou(room, dt);
    if (my.friendsAt) { my.friends.forEach((one, i) => stepFriend(room, one, i, dt)); stepFounders(room, dt); }
    for (const box of my.boxes) stepBox(room, box, dt);

    // The picture follows you. When you fly away it is a bit late, so you see how fast you are.
    // And after your first launch it goes far away: look how much room is left!
    const goal = my.openAt ? spotOf(room, MISSED_YOU).x : my.base || (opening ? FIRST_STEP : you.x + you.dir * 40), wow = my.marks.length === 1 && you.does === "stand" && room.beat.free === "wall";
    const zoom = my.openAt ? 1.02 + 0.14 * soft(part(room.time - my.openAt - 0.6, 4)) : my.base ? 1 : wow ? 0.62 : opening || you.does === "slide" || my.friendsAt ? 0.82 : 0.96;
    my.look += (goal - my.look) * Math.min(1, dt * (opening ? 1.6 : calmMotion ? 12 : 5));
    if (!calmMotion) my.zoom += (zoom - my.zoom) * Math.min(1, dt * (opening ? 1.1 : 2.4));
  }

  // It hops to you, right to the front. You let yourself fall into it, or you hug it.
  function itMissedYou(room, dt) {
    const { my } = room, { you } = my, box = my.boxes[2], time = room.time - my.openAt, couch = onCouch(room), home = spotOf(room, MISSED_YOU), far = part(time - HOPS[0], HOPS[1] - HOPS[0]);
    Object.assign(box, { x: my.cameFrom.x + (home.x - my.cameFrom.x) * far, y: my.cameFrom.y + (home.y - my.cameFrom.y) * far });
    if (my.satAt || time < 0.9 || !goTo(you, { x: home.x - (couch ? 42 : 80), y: home.y + 7 }, 340, dt) || far < 1) return;
    my.satAt = room.time;
    you.left = false;
    Sound.play(couch ? "boing" : "hug");
  }

  addRoom("muralFlow", { chapter: "muralpark", name: "Room to Flow", music: null, place: null, start: startFlow, beats: FLOW_BEATS, step: stepFlow, draw: drawFlow,
                          round: () => typeof Mats === "undefined" ? null : Mats.round(ROUND) });


  // ---------- the picture ----------

  function drawFlow(brush, room, t) {
    const at = hallView(room), { my } = room, list = [], put = (y, draw) => list.push({ y, draw });
    brush.save();
    brush.translate(at.middle, at.foot);
    brush.scale(at.s, at.s);
    drawHallRoof(brush, at);
    drawHallWall(brush, room, at);
    drawHallFloor(brush, at);
    for (const way of [-1, 1]) drawHallEnd(brush, at, way);
    if (at.cam - at.seen / 2 < 760) drawOpenDoors(brush, at);
    for (const mark of my.marks) drawMark(brush, at, mark);
    if (my.round) drawRound(brush, room, at, put, t); else put(my.you.y + 0.2, pen => drawFlowYou(pen, room, at, t));
    if (my.friendsAt) { putFriends(room, at, put, t); putFounders(room, at, put, t); }
    putThings(room, at, put, t);
    list.sort((a, b) => a.y - b.y).forEach(one => one.draw(brush));
    drawPuffs(brush, room, at);
    if (my.holaAt) drawHola(brush, room, at);
    if (my.heyAt) drawHey(brush, room, at);
    brush.restore();
    drawRings(brush, room);
  }

  // Everybody a bit smaller or bigger, where they are. Somebody outside of the picture is not drawn.
  function putPerson(put, at, who, pose, one, t, more = {}) {
    const { x, y, size } = place(at, one.x, one.y);
    if (Math.abs(x) < at.seen / 2 + 90) put(one.y, pen => drawPerson(pen, who, pose, x, y - (more.up || 0) * size, t, { size, flip: one.left, ...more }));
  }
  const justLanded = ({ my, time }) => my.satAt > 0 || (my.landedAt > 0 && time - my.landedAt < 0.9);

  function putFriends(room, at, put, t) {
    const { my } = room, waiting = justLanded(room) ? ["cheer"] : ["stand", "clap", "talk"];
    my.friends.forEach((one, i) => {
      const lifts = one.box && ["lifts", "carried", "lands"].includes(one.box.does), couch = sitsOnIt(room, i) && !one.moves;
      const sits = my.satAt && !one.moves ? part(room.time - my.satAt - 1.3 - i * 0.2, 0.4) : 0;           // hooray! And then one after the other sits down
      const pose = lifts ? "muralLift" : hopsNow(room, one) ? "wave" : couch ? "swing" : sits ? "sit" : one.box && one.there ? "reachUp" : one.moves ? my.base ? "run" : "muralPlane" : waiting[i % waiting.length];
      putPerson(put, at, one.look, pose, one, t + i * 0.37, { still: lifts && !one.moves, from: "cheer", blend: couch || !sits ? 1 : sits, up: couch ? 34 : hopHigh(room, one) });
    });
  }

  function putFounders(room, at, put, t) {
    const { my } = room;
    for (const id in my.founders) {
      const one = my.founders[id], { x, y: floor, size } = place(at, one.x, one.y), up = hopHigh(room, one), y = floor - up * size, side = one.left ? -1 : 1, full = id === "margarita" || (id === "vero" && !my.speaker);
      putPerson(put, at, id, one.pushes ? "walkHand" : one.moves ? "walk" : full ? "hold" : up ? "wave" : justLanded(room) ? "clap" : "stand", one, t, { reach: 1, up });
      if (!full || heroNow().id === id) continue;
      put(one.y + 0.1, pen => {
        if (id === "vero") return Carry.draw(pen, "speaker", x + side * 28 * size, y - 26 * size, size * 0.75, t);
        for (let i = 0; i < (my.dropped ? 3 : 4); i++) paintRoll(pen, x + side * (25 + (i % 2) * 3) * size, y - (34 + i * 15) * size, size * 0.86, MATS[(i * 2 + 1) % 6], CREAM);
      });
    }
  }

  function drawFlowYou(brush, room, at, t) {
    const { my } = room, { you } = my, { x, y, size } = place(at, you.x, you.y), slide = you.does === "slide" ? Math.min(1, (room.time - you.since) / you.seconds) : 0;
    const likeInALevel = (action, more) => {
      brush.save();
      brush.translate(x, y - you.high * size);
      brush.scale(size * HERO_SIZE, size * HERO_SIZE);
      drawAnyHero(brush, heroNow(), { ...actor(action, t), dir: you.dir, bag: MatBag.onBack(), ...more }, t);
      brush.restore();
    };
    if (you.does === "wind") return likeInALevel("wind", { charge: you.charge });
    if (you.does === "run") return likeInALevel("run");
    if (you.does === "hop") return likeInALevel(room.time - you.since < 0.25 ? "jump" : "fall");
    if (slide) for (let i = 0; i < 4; i++) kit.line(brush, x - you.dir * (50 + i * 9) * size, y - (20 + i * 27) * size, x - you.dir * (60 + i * 9 + (1 - slide) * 190) * size, y - (20 + i * 27) * size, 4, "rgba(255, 246, 220, " + 0.7 * (1 - slide) + ")");
    if (slide && slide < 0.3) return likeInALevel("spin");
    if (slide) {                                                                                         // and now with your arms out, all the way until it stops
      brush.save();
      brush.translate(x, y);
      brush.rotate(-0.16 * you.dir * Math.min(1, (1 - slide) * 1.6));
      drawPerson(brush, "you", "turnOut", 0, 0, t, { size, flip: you.dir < 0 });
      return brush.restore();
    }
    const sits = my.satAt && my.boxes[2].thing === "couch", points = my.pointedAt && room.time - my.pointedAt < 1.6, calls = [my.holaAt, my.heyAt].some(at => at && room.time - at < 1);
    const pose = sits ? "swing" : my.satAt ? "hug" : you.moves ? my.base ? "run" : "walk" : calls || justLanded(room) ? "cheer" : points ? "handOut" : "stand";
    const busy = my.boxes.filter(box => box.does !== "away").pop(), looksLeft = my.base ? you.moves || my.satAt ? you.left : busy && (points && busy.goal ? busy.goal.x : busy.x) < you.x : you.dir < 0;
    drawPerson(brush, "you", pose, x, y - (sits ? 34 * size : 0), t, { size, flip: Boolean(looksLeft), from: "stand", blend: my.satAt ? (room.time - my.satAt) * 4 : 1 });
  }

  function putThings(room, at, put, t) {
    const { my } = room, { speaker, dropped } = my;
    if (speaker) put(speaker.y, pen => { const { x, y, size } = place(at, speaker.x, speaker.y); Carry.draw(pen, "speaker", x, y, size, t); });
    if (dropped) put(dropped.y + 6, pen => {                                                            // plop. It rolls a little, and there it stays
      const { x, y, size } = place(at, dropped.x, dropped.y), age = room.time - dropped.at, falls = soft(part(age, 0.4)), rolls = soft(part(age - 0.35, 1));
      paintRoll(pen, x - (28 + falls * 20 + rolls * 26) * size, y + 6 - (79 - falls * 79) * size, size * 0.86, MATS[1], CREAM);
    });
    for (const box of my.boxes) {
      if (box.does === "away") continue;
      const spot = place(at, box.x, box.y), opens = box.last && my.openAt ? room.time - my.openAt : 0;
      if (box.goal && box.does !== "down") put(1, pen => drawTarget(pen, place(at, box.goal.x, box.goal.y), box.wide, t));
      put(box.y + (box.high ? 0.5 : 0), pen => {
        pen.save();
        pen.translate(spot.x, spot.y);
        pen.scale(spot.size, spot.size);
        const shakes = (opens || hopsNow(room, box)) && !calmMotion ? Math.sin(room.time * 40) * 3 : 0;
        if (opens > 0.45) drawThingOut(pen, room, box, opens - 0.45, t); else drawFlowBox(pen, box, shakes);
        pen.restore();
      });
    }
  }

  // Here they will put it down.
  function drawTarget(pen, { x, y, size }, wide, t) {
    pen.save();
    pen.setLineDash([16, 11]);
    pen.lineDashOffset = calmMotion ? 0 : -t * 22;
    pen.beginPath();
    kit.oval(pen, x, y - 4, wide * 0.6 * size, 15 * size);
    pen.lineWidth = 6;
    pen.strokeStyle = CREAM;
    pen.stroke();
    pen.restore();
  }

  // A cardboard box: tape, a picture of what is inside, and hand prints. A print shines when its hand is there.
  function drawFlowBox(pen, { wide, high, prints, thing, hands }, shake) {
    const half = wide / 2, tall = wide * (prints > 2 ? 0.6 : 0.76), paper = tall * 0.5, top = -tall * 0.9, gap = Math.min(33, (wide - 20) / prints);
    pen.beginPath();
    kit.oval(pen, 0, 0, half * 1.05, 9);
    pen.fillStyle = "rgba(43, 27, 51, 0.2)";
    pen.fill();
    pen.save();
    pen.translate(shake, -high);
    kit.inked(pen, () => kit.polygon(pen, [-half, -tall, -half + 13, -tall - 13, half + 1, -tall - 13, half, -tall]), "#dcae77", 4.5, INK);
    kit.inked(pen, () => kit.roundBox(pen, -half, -tall, wide, tall, 3), "#c58d55", 4.5, INK);
    kit.box(pen, -11, -tall - 11, 22, 11 + tall * 0.2, "#efe0bd");
    kit.inked(pen, () => kit.roundBox(pen, -paper * 0.62, top, paper * 1.24, paper, 3), CREAM, 3, INK);
    drawBigThing(pen, thing, 0, top + paper - 5, paper * 0.86, 0);
    for (let i = 0; i < prints; i++) paintHand(pen, (i - (prints - 1) / 2) * gap, -tall * 0.17, gap / 33, PRINTS[i % 6], i < hands);
    pen.restore();
  }

  // The print of a hand, in paint.
  function paintHand(pen, x, y, size, color, shines) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    if (shines) kit.glow(pen, 0, -4, 26, "255, 246, 190", 1);
    for (const [fx, fy] of [[-7, -15], [-2.4, -18], [2.6, -17.6], [7.6, -14]]) kit.line(pen, fx * 0.75, -2, fx, fy, 4.4, color);
    kit.line(pen, -5, 3, -12.5, -3, 4.6, color);
    pen.beginPath();
    kit.oval(pen, 0, 2, 8, 7.6);
    pen.fillStyle = color;
    pen.fill();
    pen.restore();
  }

  // One of the ten things of My room. The couch comes without its rug: green is for Doña Meche's mat in here.
  function drawBigThing(pen, id, x, y, size, t) {
    pen.save();
    if (id === "couch") {
      const s = size / 206;                                                                              // in home.js the couch is 206 steps wide, with the rug
      pen.beginPath();
      for (const [left, top, wide, tall] of [[-89, -92, 178, 87], [-75, -6, 14, 10], [61, -6, 14, 10]]) pen.rect(x + left * s, y + top * s, wide * s, tall * s);
      pen.clip();
    }
    Home.drawItem(pen, id, x, y, size, t);
    pen.restore();
  }

  // The box falls flat, and there it is. It hops like a puppy until you are there. Later you can touch it, and it bounces.
  function drawThingOut(pen, room, box, age, t) {
    const { satAt } = room.my, grows = Math.min(1, age / 0.3), sat = satAt ? room.time - Math.max(satAt, box.hopAt || 0) : 9;
    const jump = calmMotion || satAt ? 0 : Math.abs(Math.sin(age * 7)) * 16, soften = sat < 0.6 && !calmMotion ? Math.sin(sat * 10.5) * 0.1 * (1 - sat / 0.6) : 0;
    kit.inked(pen, () => kit.polygon(pen, [-box.wide * 0.66, -9, box.wide * 0.62, -9, box.wide * 0.72, 9, -box.wide * 0.76, 9]), "#c58d55", 4, INK);
    pen.translate(0, -jump);
    pen.scale(grows * (1 + soften), grows * (1 - soften));
    drawBigThing(pen, box.thing, 0, 4, box.thing === "couch" ? 236 : 170, t);
  }

  // Two pale lines on the floor: this far you came.
  function drawMark(pen, at, { from, to, y }) {
    for (const low of [y - 5, y + 5]) {
      const one = place(at, from, low), two = place(at, to, low), half = at.seen / 2;
      if (Math.max(one.x, two.x) > -half && Math.min(one.x, two.x) < half) kit.line(pen, one.x, low, two.x, low, 4, "rgba(255, 251, 238, 0.75)");
    }
  }

  function drawPuffs(pen, room, at) {
    for (const { x, y, at: born } of room.my.dust) {
      const age = (room.time - born) / 0.7, spot = place(at, x, y);
      if (age < 0 || age > 1) continue;
      pen.fillStyle = "rgba(244, 234, 212, " + 0.9 * (1 - age) + ")";
      for (let i = 0; i < 6; i++) { pen.beginPath(); kit.circle(pen, spot.x + (i - 2.5) * 13 * (0.5 + age), spot.y - 6 - kit.hash(i, 71) * 30 * age, 6 + age * 9 * kit.hash(i, 72)); pen.fill(); }
    }
  }

  // Your voice goes to the far wall, comes back, and goes once more. Each time it is smaller.
  function drawHola(pen, room, at) {
    const { you, holaAt } = room.my, me = place(at, you.x, you.y), mouth = me.y - 84 * me.size, side = at.seen / 2 - 10, way = you.dir;
    [[me.x + way * 40, way, 1], [way * side, -way, 0.72], [-way * side, way, 0.5]].forEach(([x, goes, size], n) => drawVoice(pen, x, mouth, goes, size, (room.time - holaAt - n * 0.95) / 1.1));
  }
  // A short hola, to both sides.
  function drawHey(pen, room, at) {
    const { you, heyAt } = room.my, me = place(at, you.x, you.y);
    for (const way of [-1, 1]) drawVoice(pen, me.x + way * 26 * me.size, me.y - 70 * me.size, way, 0.4 * me.size, (room.time - heyAt) / 0.8);
  }
  function drawVoice(pen, x, y, goes, size, age) {
    if (age < 0 || age > 1) return;
    for (let i = 0; i < 3; i++) {
      const far = Math.max(0, age * 1.3 - i * 0.15), middle = goes > 0 ? 0 : Math.PI;
      pen.globalAlpha = far ? Math.max(0, 1 - far * far) : 0;
      for (const [color, wide] of [[INK, 17], [CREAM, 9]]) {
        pen.beginPath();
        pen.arc(x, y, (24 + far * 210) * size, middle - 0.55, middle + 0.55);
        pen.lineWidth = wide * size;
        pen.strokeStyle = color;
        pen.stroke();
      }
    }
    pen.globalAlpha = 1;
  }
  function drawRings(pen, { my, time }) { for (const { x, y, at } of my.rings) drawEcho(pen, x, y, (time - at) / 0.8); }
  // Nothing was there. So you hear the room, and two rings go out from your finger.
  function drawEcho(pen, x, y, age) {
    if (age < 0 || age > 1) return;
    for (const late of [0, 0.25]) {
      const far = age - late;
      if (far < 0) continue;
      pen.beginPath();
      pen.arc(x, y, (10 + far * 46) / view.scale, 0, kit.TAU);
      pen.lineWidth = 5 / view.scale;
      pen.strokeStyle = "rgba(255, 248, 230, " + 0.9 * (1 - far) * (1 - age) + ")";
      pen.stroke();
    }
  }


  // ---------- the hall ----------
  // The wall is painted once, in pieces, and the pieces stand next to each other. The beams, the floor and the sun
  // are drawn fresh, because they move when you move. That makes it so deep.

  const HAS_WINDOW = [[], [95, 285, 475], [95, 285], [95, 285, 475], [95, 475], [95, 285, 475], [95, 285]];        // one row for each piece. The first one has the doors

  function drawHallWall(brush, room, at) {
    const { wallTop, cam, seen } = at, first = Math.max(0, Math.floor((cam - seen / 2) / PIECE)), last = Math.min(PIECES - 1, Math.floor((cam + seen / 2) / PIECE));
    for (let n = first; n <= last; n++) brush.drawImage(pieceOf(room, at, n), n * PIECE - cam, wallTop, PIECE + 4, 6 - wallTop);
  }
  // Two pieces with the same windows are the same picture.
  const pieceOf = (room, { wallTop, near }, n) => room.strip("flow " + HAS_WINDOW[n].join(" ") + " " + wallTop, (PIECE + 4) * near, (6 - wallTop) * near, pen => { pen.scale(near, near); pen.translate(0, -wallTop); paintPiece(pen, n, wallTop); });
  function paintPiece(pen, n, wallTop) {
    paintBricks(pen, 0, wallTop, PIECE + 4, -wallTop);
    if (!n) { paintPanel(pen, 116, 548, wallTop); paintHallway(pen); }
    else for (const x of [95, 285, 475]) if (HAS_WINDOW[n].includes(x)) paintWindow(pen, x); else paintPoster(pen, x, x > 300 ? 1 : 0);
    for (const x of n ? [0, 190, 380, PIECE] : [0, PIECE]) paintPost(pen, x, wallTop);
    kit.box(pen, 0, -9, PIECE + 4, 9, "#8c5a45");
  }

  // The same doors as at the end of this chapter. Today they are open.
  function drawOpenDoors(brush, at) {
    brush.save();
    brush.translate(-at.cam, 0);
    kit.box(brush, DOOR_SPAN[0], -4, DOOR.half * 2, 6, "#d3bd97");
    drawLightWedge(brush, 1);
    for (const way of [-1, 1]) drawDoor(brush, 1, way);
    brush.restore();
  }

  function drawHallRoof(brush, at) {
    const { wallTop, above, seen, cam } = at, half = seen / 2 + 4, deep = above + wallTop, grow = 1 + deep * 0.0027;
    for (let y = wallTop, high = 10, row = 0; y > -above; y -= high, high *= 1.35, row++) kit.box(brush, -half, y - high, half * 2, high + 1, kit.darker(WOOD, 0.12 + (row % 2) * 0.05 + row * 0.02));
    for (let x = Math.max(0, Math.ceil((cam - half - 40) / 190) * 190); x < Math.min(HALL + 1, cam + half + 40); x += 190) {
      const far = x - cam, near = far * grow, thick = 9 + deep * 0.075;
      if (deep > 10) kit.inked(brush, () => kit.polygon(brush, [far - 9, wallTop, far + 9, wallTop, near + thick, -above - 4, near - thick, -above - 4]), "#b67838", 4, INK);
    }
  }

  function drawHallFloor(brush, at) {
    const { below, seen, cam, wallTop } = at, half = seen / 2 + 4, floor = brush.createLinearGradient(0, 0, 0, below);
    for (const [y, high, color] of [[-4, 26, WOOD], [-4, 6, "#e0a963"], [14, 8, "#9c6530"]]) kit.box(brush, -half, wallTop + y, half * 2, high, color);         // first the long beam on top of the wall
    for (const y of [-6, 22]) kit.line(brush, -half, wallTop + y, half, wallTop + y, 4.5, INK);
    floor.addColorStop(0, "#c9b99e");
    floor.addColorStop(0.3, FLOOR);
    floor.addColorStop(1, "#cbbb9f");
    brush.fillStyle = floor;
    brush.fillRect(-half, 0, half * 2, below + 4);
    for (let i = Math.floor((cam - half) / 74); i < (cam + half) / 74; i++) {
      const y = 14 + kit.hash(i, 81) * (below - 20), spot = place(at, i * 74 + kit.hash(i, 82) * 60, y);
      brush.beginPath();
      kit.oval(brush, spot.x, y, 44 * spot.size + y * 0.3, 4 + y * 0.05);
      brush.fillStyle = i % 2 ? "rgba(255, 250, 236, 0.22)" : "rgba(140, 112, 84, 0.09)";
      brush.fill();
    }
    for (const y of [58, 146, 270]) if (y < below) kit.line(brush, -half, y, half, y, 2, "rgba(120, 96, 74, 0.25)");
    for (let x = Math.ceil((cam - half) / 190) * 190; x < cam + half; x += 190) kit.line(brush, x - cam, 0, (x - cam) * closer(below), below, 2, "rgba(120, 96, 74, 0.22)");
    brush.fillStyle = "rgba(255, 236, 166, 0.55)";                                                       // morning, on the floor
    brush.beginPath();
    HAS_WINDOW.forEach((windows, n) => windows.forEach(w => {
      const x = n * PIECE + w - 26, corner = (dx, y) => [(x + dx - cam) * closer(y), y];
      if (Math.abs(x - cam) < half + 120) for (const [a, b] of [[-54, -21], [-17, 17], [21, 54]]) kit.polygon(brush, [...corner(a, 12), ...corner(b, 12), ...corner(b * 1.3 - 50, 96), ...corner(a * 1.3 - 50, 96)]);
    }));
    brush.fill();
  }

  // The wall at the end of the hall comes toward you.
  function drawHallEnd(brush, at, way) {
    const { wallTop, above, below, seen, cam } = at, x = (way < 0 ? 0 : HALL) - cam, half = seen / 2 + 6, far = way * (half + 900), up = x * (1 + (above + wallTop) * 0.0027);
    if (x * way > half) return;
    const shape = () => kit.polygon(brush, [x, wallTop, up, -above - 6, far, -above - 6, far, below + 6, x * closer(below), below + 6, x, 0]);
    kit.toy(brush, shape, way < 0 ? "#b06a4e" : "#a9624a", 5, INK, () => {
      for (let i = 1; i < 14; i++) kit.line(brush, x, wallTop * i / 14, x * closer(700), 700 + (wallTop - 1115) * i / 14, 2.4, "rgba(90, 46, 38, 0.35)");
      kit.line(brush, x, -4, x * closer(700), 696, 11, "#7c4c3b");
    });
  }

  // The hall with nobody in it, for the pictures outside of the room. cam is the place in the middle. 0, 0 is there, where the wall meets the floor.
  function paintStillHall(brush, at) {
    drawHallRoof(brush, at);
    for (let n = 0; n < PIECES; n++) if (Math.abs((n + 0.5) * PIECE - at.cam) < (at.seen + PIECE) / 2) { brush.save(); brush.translate(n * PIECE - at.cam, 0); paintPiece(brush, n, at.wallTop); brush.restore(); }
    drawHallFloor(brush, at);
    for (const way of [-1, 1]) drawHallEnd(brush, at, way);
    if (at.cam - at.seen / 2 < 760) drawOpenDoors(brush, at);
  }

  // ---------- two pages of the book ----------

  // A page of the book in the steps of the hall. The hall is painted once, and only the newest one is kept.
  // look: { cam, wide, above } the middle, and so many steps you see at least: from left to right, and over the floor. action(at) draws whatever moves.
  const hallPage = { name: "", picture: null };
  function onHallPage(brush, wide, tall, look, paintMore, action) {
    const foot = tall * 0.6, s = Math.min(wide / look.wide, foot / look.above), { width, height } = brush.canvas, name = [look.cam, width, height].join(" ");
    const at = { cam: look.cam, seen: wide / s, above: foot / s, below: (tall - foot) / s, wallTop: -Math.max(300, Math.min(372, foot / s - 60)) };
    const inSteps = (pen, paint) => { pen.save(); pen.translate(wide / 2, foot); pen.scale(s, s); paint(); pen.restore(); };
    if (hallPage.name !== name) Object.assign(hallPage, { name, picture: kit.hiddenCanvas(wide, tall, width / wide, pen => inSteps(pen, () => { paintStillHall(pen, at); paintMore(pen, at); })) });
    brush.drawImage(hallPage.picture, 0, 0, wide, tall);
    inSteps(brush, () => action(at));
  }

  // "Then a door opened." The big room behind it, and nothing in it. Xochi says hola, and the room says it back.
  function drawEmptyHall(brush, wide, tall, t) {
    onHallPage(brush, wide, tall, { cam: 590, wide: 900, above: 430 }, () => {}, at => {
      for (const way of [-1, 1]) for (const late of [0, 0.5]) drawVoice(brush, way * 44, at.below - 128, way, 1.2 - late * 0.6, ((t + 3.4 - late * 1.8) % 3.4) / 1.5);
    });
  }

  // Three days of setting up: mats, plants, and boxes and boxes and boxes. You and your friends have the biggest one.
  let helpers = [];
  function drawSettingUp(brush, wide, tall, t) {
    const down = at => Math.min(1.4, (at.below - 40) / 170);                                            // a flat picture has less floor
    onHallPage(brush, wide, tall, { cam: 1500, wide: 700, above: 340 }, (pen, at) => {
      helpers = sixFriends();
      for (const [x, y, big, prints, thing] of [[-196, 34, 150, 2, "shoes"], [-52, 34, 170, 4, "speakers"], [-128, -84, 140, 2, "water"], [222, 40, 160, 4, "desk"]]) {
        pen.save();
        pen.translate(x, y * (y > 0 ? down(at) : 1));
        drawFlowBox(pen, { wide: big, high: 0, prints, thing, hands: 0 }, 0);
        pen.restore();
      }
    }, at => {
      const low = down(at), box = { x: 70, y: 150 * low + 20 };
      drawPerson(brush, "vero", "walkHand", 316, 66 * low, t, { size: 1.05, flip: true, reach: -1 });
      drawPerson(brush, helpers[4], "muralLift", -262, 120 * low, t, { size: 1.15 });                     // a plant with legs
      paintPlant(brush, -262, 120 * low - 108, 1.1, 1);
      drawPerson(brush, "margarita", "hold", -150, 150 * low, t, { size: 1.2 });
      for (let i = 0; i < 4; i++) paintRoll(brush, -150 + (30 + (i % 2) * 3) * 1.2, 150 * low - (34 + i * 15) * 1.2, 1.05, MATS[(i * 2 + 1) % 6], CREAM);
      [[-76, -14], [6, -14], [84, -14]].forEach(([dx, dy], i) => drawPerson(brush, helpers[i], "muralLift", box.x + dx, box.y + dy, t + i, { size: 1.15, still: true }));
      drawPerson(brush, "you", "reachUp", box.x - 34, box.y + 14, t, { size: 1.2 });
      drawPerson(brush, helpers[3], "muralLift", box.x + 52, box.y + 12, t, { size: 1.2, still: true });
      brush.save();
      brush.translate(box.x, box.y);
      brush.scale(1.15, 1.15);
      drawFlowBox(brush, { wide: 210, high: OVERHEAD + 6 + Math.sin(t * 3) * 2, prints: 6, thing: "plants", hands: 5 }, 0);
      brush.restore();
    });
  }

  // The same bricks as all around, right where a window of this piece was. x is the middle of the window.
  function paintNoWindow(brush, { cam, wallTop }, piece, x) {
    brush.save();
    brush.translate(piece * PIECE - cam, 0);
    brush.beginPath();
    brush.rect(x - 75, -267, 150, 257);
    brush.clip();
    paintBricks(brush, 0, wallTop, PIECE + 4, -wallTop);
    brush.restore();
  }

  // The card in Quick play: a very big room, and three friends under one box.
  function drawFlowPicture(brush, wide, tall) {
    const s = tall / 470, at = { cam: 1500, seen: wide / s, wallTop: -300, above: 330, below: 140 };
    brush.save();
    brush.translate(wide / 2, tall * 0.7);
    brush.scale(s, s);
    paintStillHall(brush, at);
    for (const x of [285, 475]) paintNoWindow(brush, at, 1, x);                  // here hang the three small lamps, so the wall behind them is plain
    [-58, 0, 58].forEach((x, i) => drawPerson(brush, People.make(6130 + i, "yoga"), "muralLift", x, 62 + (i % 2) * 8, i, { size: 1.05 }));
    brush.translate(0, 66);
    drawFlowBox(brush, { wide: 204, high: OVERHEAD + 8, prints: 3, thing: "speakers", hands: 0 }, 0);
    brush.restore();
  }


  // ==========================================================
  //  7. THE ROUND  (Quick play, with the string of 30 bulbs)
  //  Two friends stand somewhere in the big empty hall and keep
  //  a mat free between them. Pull and hold: you wind up. The
  //  longer you hold, the farther you slide. Let go, and stop
  //  right next to them!
  //  Everything the round knows is in room.my.round. In the Story
  //  there is no such thing, and the room is as it always was.
  // ==========================================================

  // One line is one try. How far away from the mat may you stop? As a part of your longest slide (WAY).
  // Stop inside right and both of them light up. Inside almost it is one. At the end you have to be really good.
  const STOPS = [
    { right: 0.11,  almost: 0.2 },
    { right: 0.095, almost: 0.175 },
    { right: 0.085, almost: 0.155 },
    { right: 0.07,  almost: 0.13 },
    { right: 0.065, almost: 0.12 },
    { right: 0.055, almost: 0.105 },
    { right: 0.05,  almost: 0.1 },
    { right: 0.048, almost: 0.095 },
    { right: 0.048, almost: 0.095 },
    { right: 0.043, almost: 0.085 },
    { right: 0.043, almost: 0.085 },
    { right: 0.04,  almost: 0.08 },
    { right: 0.04,  almost: 0.08 },
    { right: 0.037, almost: 0.074 },
    { right: 0.037, almost: 0.074 },
    { right: 0.034, almost: 0.07 },
    { right: 0.034, almost: 0.07 }
  ];
  const FIRST = 0.7, CLOSE = 0.48, FAR = 0.95;                 // so far away the first two stand, also as a part of WAY. All the others wait somewhere between CLOSE and FAR
  const ELSEWHERE = 0.08;                                      // mostly not where one of your last slides ended, but at least so far away from there. So look first, then hold!

  const WAY = { upright: 360, side: 480 };                     // your longest slide in a round, in steps, on a phone held upright or sideways. Shorter means that everybody is bigger
  const WIND = 1.1, QUICKEST = 0.05, TOO_LONG = 0.6;           // seconds to wind up all the way. Even a quick pull winds up a tiny bit. And so long after WIND it goes off by itself
  const SLIDES = 1.1;                                          // seconds from letting go until you stand
  const JOY = 0.95, THEY_GO = 0.5, THEY_RUN = 0.4;             // seconds: from your stop to the next try. The next two set off a bit earlier, and so long they run
  const LIGHT_HELPS = 4;                                       // so many tries have the light on the floor. It shows where you would stop right now
  const LOST = 2;                                              // so many tries without a bulb, one after the other? Then the light comes back, and the place gets wider with every lost try, until a bulb shines
  const EASIER = 4, WIDER = 0.03;                              // how much wider each time? For one bulb you may stop as far away as so many lines higher up in STOPS, and a tiny bit more
  const APART = 100, BESIDE = 62, WIDE = 88;                   // steps between the two friends. And so close somebody stands beside you (or beside a wide one, like the X, so that you see every face)
  const ENDS = [300, 3700];                                    // nobody waits closer to a wall than this. Then you turn around
  const AT_SIDES = 145, NEAREST = 0.95;                        // you see your longest slide and so many more steps of the floor. And the picture never comes closer than this
  const ROUND_FLOOR = { upright: 0.55, side: 0.66 };           // the floor begins here. 0 is the top of the picture, 1 is the bottom
  const START = 1150;                                          // here you begin, away from the open doors
  const CHEER_AT = [-0.6, -0.45, -0.31, 0.31, 0.45, 0.6];      // at the end: so far from the middle your six friends stand, as a part of your longest slide. The middle is free for the two of you
  const LONG_QUIET = 8;                                        // nobody touched for so many seconds? Then the thumb shows it once more
  const CLICKS = 5;                                            // you hear yourself wind up: so many clicks, and each one is higher
  const WOBBLE = { long: 0.7, lean: 0.32, hop: 18 };           // a touch that is no pull makes you wobble: so many seconds, so far to the side, and so many steps up
  const BOING_EVERY = 1;                                       // seconds. You do not hear it more often than this
  const LIT_GLOW = "255, 226, 120", FLOOR_GLOW = "255, 214, 60";               // two soft lights: behind somebody who lights up, and on the floor. Red, green, blue

  // slid: where your slides ended, the newest one first. The dice pick one of the last four, and we stay away from that one.
  // So "always the same" does not work, and "short, long, short, long" brings no more than luck.
  function nextFar({ at, slid }) {
    const not = slid[Math.floor(Math.random() * Math.min(4, slid.length))];
    let far = FIRST;
    if (at) do far = CLOSE + Math.random() * (FAR - CLOSE); while (Math.abs(far - not) < ELSEWHERE);
    return far;
  }

  // How close do you have to stop this time? After some tries without a bulb it is easier to win one. But not two.
  function stopNow({ at, lost }) {
    const more = Math.max(0, lost - LOST + 1);
    return { right: STOPS[at].right, almost: STOPS[Math.max(0, at - more * EASIER)].almost + more * WIDER };
  }

  // You are in the hall already. No boxes, and nobody but your six friends: they come two and two.
  function startRound(room) {
    const my = Object.assign(startFlow(), { founders: {}, boxes: [] }), { upright } = room.box, line = LINE(upright);
    Object.assign(my.you, { x: START, y: line, does: "stand", seconds: SLIDES, wobbleAt: -9, boingAt: -9 });
    my.round = { at: 0, way: upright ? WAY.upright : WAY.side, slid: [], pair: 0, x: 0, look: 0, cameAt: 0, goAt: 0, old: null, got: 0, lost: 0, clicks: 0, early: null, thumbAt: -9, thumbSince: 0, tapped: false, over: false };
    my.friends.forEach(one => Object.assign(one, { x: -500, y: line, run: null }));
    my.zoom = roundZoom(room.box, my.round);
    for (const color of [LIT_GLOW, FLOOR_GLOW]) kit.glow(ctx, 0, 0, 0, color, 0);                         // you see nothing yet. But now both are painted, and nobody has to wait for them later
    room.my = my;
    callPair(room);
    my.look = my.round.look;
    return my;
  }

  // So near that you and your friends just fit into the picture.
  function roundZoom({ wide, tall, upright }, { way }) {
    const near = upright ? wide / 640 : tall / 600;
    return Math.min(NEAREST, wide / near / closer(LINE(upright)) / (way + AT_SIDES));
  }

  const besideYou = () => heroNow().noArms ? WIDE : BESIDE;
  const pairNow = ({ my }) => my.friends.slice(my.round.pair * 2, my.round.pair * 2 + 2);

  // The next two run to their place and keep a mat free. The two from before run off, around behind you.
  function callPair(room) {
    const { my } = room, { you, round } = my, far = nextFar(round) * round.way, before = pairNow(room), first = !round.at;
    const fits = way => you.x + way * far > ENDS[0] && you.x + way * far < ENDS[1];
    if (!fits(you.dir)) you.dir *= -1;
    if (!first) before.forEach((one, i) => runTo(room, one, Math.max(60 + i * 50, Math.min(HALL - 60 - i * 50, you.x - you.dir * (1000 + i * 60))), 26, 1.5, true));
    Object.assign(round, { old: first ? null : { x: round.x, since: room.time }, pair: round.at % 3, x: you.x + you.dir * far, cameAt: room.time, got: 0, stopped: false });
    round.look = (you.x + round.x) / 2;
    my.marks = [];
    pairNow(room).forEach((one, i) => {
      const spot = round.x + (i ? 1 : -1) * APART / 2, at = hallView(room), edge = at.seen / 2 / closer(you.y) + 60;
      if (Math.abs(one.x - my.look) > edge) Object.assign(one, { x: Math.max(40, Math.min(HALL - 40, round.look + you.dir * (edge + i * 60))), y: lineOf(room) });       // outside of the picture? Then they come from the side where you look
      runTo(room, one, spot, lineOf(room), THEY_RUN);
    });
  }

  function runTo(room, one, x, y, seconds, around) { one.run = { from: { x: one.x, y: one.y }, to: { x, y }, since: room.time, seconds, around }; }
  function stepRunner(room, one) {
    const { run } = one, done = run ? part(room.time - run.since, run.seconds) : 1;
    one.moves = done < 1;
    if (!run) return;
    const across = run.around ? done * done : done, back = run.around ? 1 - (1 - done) ** 4 : done;       // around you: first to the back, and then away. So you see her face over your head
    Object.assign(one, { x: run.from.x + (run.to.x - run.from.x) * across, y: run.from.y + (run.to.y - run.from.y) * back, left: one.moves ? run.to.x < run.from.x : room.my.you.x < one.x });
  }

  // Every tiny step of time, also at the end: your friends run, and the picture looks at the middle between you and them.
  function stepRound(room, dt) {
    const { my } = room, { you, round } = my;
    my.zoom = roundZoom(room.box, round);
    const line = lineOf(room);
    if (you.y !== line) for (const { run } of pairNow(room)) run.from.y = run.to.y = line;               // you turned the phone: your friends move to the new line too
    you.y = line;
    for (const one of my.friends) stepRunner(room, one);
    const most = hallView(room).seen / 2 / closer(you.y) - 2 * besideYou(), goal = you.dir > 0 ? Math.max(round.look, you.x - most) : Math.min(round.look, you.x + most);      // did you slide much too far? Then it follows you
    my.look += (goal - my.look) * Math.min(1, dt * (calmMotion ? 12 : 5));
  }


  // ---------- the hand: pull, hold, let go ----------

  addHand("muralRound", {
    start(room) { getReady(room); Sound.music("muralpark"); Sound.place("muralpark"); },

    // Did you pull a tiny bit too early, when the round was not listening yet? Then this is the same finger, and its pull counts.
    down(room) {
      const { round } = room.my, { finger } = room, { early } = round;
      if (early && early.id === finger.id) Object.assign(finger, { startX: early.startX, startY: early.startY });
      round.early = null;
    },
    up(room) { this.lift(room); },
    keyUp(room) { this.lift(room); },
    lift(room) { if (!room.fingers.includes(room.my.you.by)) letGo(room, SLIDES); },
    tap(room, beat, x, y) {
      const { you } = room.my;
      if (you.does === "wind" && !room.fingers.includes(you.by)) return calmDown(you);                   // you pushed back up: you changed your mind
      const friend = friendUnder(room, x, y);
      if (friend) { friend.hopAt = room.time; Sound.play("pop"); }
      else if (!answer(room, x, y)) noPull(room, beat);
    },
    // A finger that only rests, or slides to the side or up.
    move(room, beat, move, finger) {
      if (move === "foldDown" || !room.fingers.includes(finger)) return;                                // a pull. Or a tap: that one has its own answer
      if (noPull(room, beat) && room.time - room.my.you.boingAt > BOING_EVERY) { room.my.you.boingAt = room.time; Sound.play("boing"); }
    },

    step(room, beat, dt) {
      const { you, round } = room.my, early = room.fingers.find(one => one.beat === -1);
      if (early) round.early = early;
      if (you.does === "wind") return windUp(room, dt);
      if (you.does === "slide") {
        slideOn(room, Math.min(1, (room.time - you.since) / you.seconds));
        if (you.does === "stand") youStop(room);
        return;
      }
      const by = pullOf(room);
      if (!by || by.beat !== room.beatNow || room.time < round.goAt) return;
      Mats.touched(room);
      beat.showAfter = LONG_QUIET;                             // now you know how: no thumb
      Object.assign(round, { clicks: 0, tapped: false });
      wind(room, by);
    },

    // There was a break while you held. Nobody can go on in the same moment, so you begin this try again.
    standStill({ my }) { if (my.you.does === "wind") calmDown(my.you); },
    hint: drawRoundThumb,

    // for the test tools: hold just as long as it needs
    play(room) {
      const { you, round } = room.my, { middle, bottom } = room.box;
      if (you.does !== "stand" || room.time < round.goAt) return [["wait", 0.2]];
      return room.byKeys ? [["pull"]] : [["slide", middle, bottom - 200, middle, bottom - 110, holdFor(room) * 1.4]];
    }
  });

  // This was no pull. You wobble, and as soon as the finger is up, the thumb shows how it goes. From now on it begins right with the pull:
  // so you see it pull even when you tap and tap, and each tap starts its little film again.
  function noPull(room, beat) {
    const { you, round } = room.my;
    if (you.does !== "stand" || room.time < round.goAt) return false;
    beat.showAfter = 0.01;
    round.tapped = true;
    if (room.time - you.wobbleAt > WOBBLE.long) { you.wobbleAt = room.time; round.thumbAt = -9; }
    return true;
  }

  // So many seconds you have to hold, to stop right between them.
  const holdFor = ({ my: { you, round } }) => (Math.abs(round.x - you.x) / round.way - 0.4) / 0.6 * WIND;

  function friendUnder(room, x, y) {
    const at = hallView(room);
    return pairNow(room).find(one => { const spot = onGlass(at, one.x, one.y), big = closer(one.y) * at.s; return Math.hypot(spot.x - x, spot.y - 44 * big - y) < Math.max(24 / view.scale, 46 * big); });
  }

  function windUp(room, dt) {
    const { you, round } = room.my;
    if (!you.letGo && !room.fingers.includes(you.by)) return calmDown(you);                              // the finger was called away. That is no try
    you.charge = Math.min(1, you.charge + dt / WIND);
    if (you.charge * CLICKS >= round.clicks + 1) Sound.play("windup", ++round.clicks / CLICKS);
    if (!(you.letGo && you.charge > QUICKEST) && room.time - you.since <= WIND + TOO_LONG) return;
    round.slid.unshift(0.4 + 0.6 * you.charge);
    launch(room, round.way);
  }

  // You stand. How far away from the mat are you?
  function youStop(room) {
    const { my } = room, { you, round } = my, { right, almost } = stopNow(round), wider = Mats.easier(room), off = Math.abs(you.x - round.x) / round.way;
    const pair = pairNow(room).sort((a, b) => Math.abs(a.x - you.x) - Math.abs(b.x - you.x)), bulbs = off <= right * wider ? 2 : off <= almost * wider ? 1 : 0;
    const caught = !bulbs && Mats.caught(room, headOf(room, pair[0]));                                   // too far away? With a bulb of the string Lead somebody lights up after all
    round.got = bulbs || (caught ? 1 : 0);
    comeToYou(room, pair);
    pair.slice(0, bulbs).forEach(one => { room.goodAt = headOf(room, one); room.good(1); });
    pair.slice(0, round.got).forEach(one => { one.hopAt = one.litAt = room.time; });
    if (round.got) my.landedAt = room.time; else Sound.play("giggle");
    Object.assign(round, { at: round.at + 1, stopped: true, goAt: room.time + JOY, lost: round.got ? 0 : round.lost + 1 });
    Mats.tried(room);
    if (Mats.over(room)) room.done(); else room.later(THEY_GO, () => callPair(room));
  }

  // Both of them right beside you? One step is enough. Only one? The other one stays and claps. Nobody? Then they laugh, and both come to you.
  // Nobody runs through you: if both are on the same side, they stand next to each other there.
  function comeToYou(room, [near, other]) {
    const { you, round } = room.my, one = besideYou(), side = other.x < you.x ? -1 : 1, between = round.got === 2 || (near.x < you.x) !== (other.x < you.x), fast = round.got === 2 ? 0.12 : 0.22;
    runTo(room, near, you.x + (between ? -side : side) * one, near.y, fast);
    if (round.got !== 1 || !between) runTo(room, other, you.x + side * (between ? one : 2 * one), other.y, fast);
  }

  // Just above somebody's head. That is where the spark begins.
  function headOf(room, { x, y }) {
    const at = hallView(room), spot = onGlass(at, x, y);
    return { x: spot.x, y: spot.y - 128 * closer(y) * at.s };
  }

  const ROUND = {
    hand: "muralRound", worth: STOPS.map(() => 2), start: startRound,
    // On a small phone held sideways the words have to be shorter.
    say: ({ box }) => !box.upright && box.wide * view.scale < 640 ? "Pull, hold. Stop next to them!" : "Pull and hold. Stop right next to them!",
    // The last try is played: all six come and cheer behind you.
    over(room) {
      const { my } = room;
      my.round.over = true;
      my.marks = [];
      const aside = room.box.upright ? 0 : 48;                 // sideways you stand higher up, so the left three make room for your arms
      [...my.friends].sort((a, b) => a.x - b.x).forEach((one, i) => runTo(room, one, my.look + CHEER_AT[i] * my.round.way - (i < 3 ? aside : 0), i % 2 ? 40 : 84, 0.6));
    },
    you(room) { const { you } = room.my, at = hallView(room); return { ...onGlass(at, you.x, you.y), size: 0.9 * closer(you.y) * at.s }; }
  };


  // ---------- drawing it ----------

  // A high five: one hand is up, and it reaches over to you.
  People.addPose("muralFive", () => legs(0, 0, 0, { elbowL: [-14, -43], handL: [-13, -31], elbowR: [21, -68], handR: [31, -88] }));

  function drawRound(brush, room, at, put, t) {
    const { my } = room, { you, round } = my, ended = Mats.isEnd(room);
    if (!ended) drawRoundFloor(brush, room, at);
    if (!ended) put(you.y + 0.2, pen => drawWobbly(pen, room, at, t));                                   // at the end you stand in front, on your mat (mats.js)
    my.friends.forEach((one, i) => {
      const inPair = Math.floor(i / 2) === round.pair, lit = inPair && one.litAt > 0 && room.time - one.litAt < JOY;
      if (lit) put(one.y - 0.1, pen => { const { x, y, size } = place(at, one.x, one.y); kit.glow(pen, x, y - 50 * size, 90 * size, LIT_GLOW, 1 - (room.time - one.litAt) / JOY * 0.5); });
      putPerson(put, at, one.look, friendPose(room, one, inPair), one, t + i * 0.37, { up: hopHigh(room, one) });
    });
  }

  // You. Was that no pull? Oh! You hop, and you lean over to one side and to the other, less and less, and your arms help you to stay on your feet.
  // (Less motion? Then you only lean over once.)
  function drawWobbly(pen, room, at, t) {
    const { you } = room.my, { x, y, size } = place(at, you.x, you.y), age = part(room.time - you.wobbleAt, WOBBLE.long), swings = calmMotion ? 1 : 4;
    if (you.does !== "stand" || age === 1) return drawFlowYou(pen, room, at, t);
    const tips = Math.sin(age * Math.PI * swings) * (calmMotion ? 0.4 : 1 - age), high = calmMotion ? 0 : Math.sin(Math.min(1, age * 2) * Math.PI) * WOBBLE.hop;
    pen.save();
    pen.translate(x, y - high * size);
    pen.rotate(tips * WOBBLE.lean * (onWheels("you") ? 0.5 : 1));                                               // a chair does not lean over so far
    drawPerson(pen, "you", "dance", 0, 0, age * Math.PI * swings / 6, { size, flip: you.dir < 0, from: "stand", blend: Math.min(1, age * 8, (1 - age) * 3) });
    pen.restore();
  }

  function friendPose({ my: { round, you } }, one, inPair) {
    if (one.moves) return inPair && !round.stopped ? "muralPlane" : "run";
    if (round.over) return "cheer";
    if (!inPair) return "clap";
    if (!round.stopped) return you.does === "slide" ? "cheer" : "wave";
    return round.got === 2 || round.got && Math.abs(one.x - you.x) < besideYou() + 5 ? "muralFive" : round.got ? "clap" : "wave";
  }

  // The mat between them, and the light that shows where you would stop.
  function drawRoundFloor(brush, room, at) {
    const { my, time } = room, { you, round } = my, color = matColor("you"), rolls = age => calmMotion ? 1 : part(age, 0.25);
    const mat = (x, long) => { const spot = place(at, x, you.y + 3); if (long > 0) paintMat(brush, spot.x, spot.y, spot.size, color, long); };
    if (round.old) mat(round.old.x, 1 - part(time - round.old.since, 0.2));
    mat(round.x, rolls(time - round.cameAt - THEY_RUN * 0.6));
    const helps = you.does === "wind" && (Mats.helps(room, LIGHT_HELPS) || round.lost >= LOST), shown = thumbNow(room);
    if (helps) drawLight(brush, at, my, you.charge, 1);
    else if (shown && shown.charge > 0) drawLight(brush, at, my, shown.charge, shown.clear);
  }

  // A soft round light on the floor.
  function drawLight(brush, at, { you, round }, charge, clear) {
    const { x, y, size } = place(at, you.x + you.dir * round.way * (0.4 + 0.6 * charge), you.y);
    brush.save();
    brush.globalAlpha = clear;
    brush.translate(x, y);
    brush.scale(1, 0.34);
    kit.glow(brush, 0, 0, 74 * size, FLOOR_GLOW, 1);
    brush.beginPath();
    kit.circle(brush, 0, 0, 40 * size);
    for (const [color, wide] of [[INK, 11], [YELLOW, 7]]) {
      brush.lineWidth = wide * size;
      brush.strokeStyle = color;
      brush.stroke();
    }
    brush.restore();
  }


  // ---------- the see-through thumb ----------

  // It pulls down and holds, and the light on the floor runs to your friends. When the light is there, it lets go.
  // Everything here is in real pixels or in seconds.
  const THUMB = { pull: 52, big: 1.7, long: 72, edge: 8, under: 28, down: 0.4, pulls: 0.25, rest: 1.1 };

  // What the thumb does right now: where it is in its little film, and how far you would be wound up. Nothing, if nobody sees a thumb.
  function thumbNow(room) {
    const { round } = room.my, { down, pulls, rest } = THUMB, hold = holdFor(room), begins = down + pulls * 0.6, ends = begins + hold;
    if (room.time - round.thumbAt > 0.1) return null;
    const now = (room.time - round.thumbSince) % (ends + rest), charge = Math.min(hold, now - begins) / WIND;
    return { now, ends, charge, clear: Math.min(1, Math.max(0, (ends + 0.8 - now) * 3)) };
  }

  // Under you on a phone held upright, and between you and them when it is held sideways. It is never bigger than a person, and all of it is in the picture.
  function drawRoundThumb(brush, room) {
    const { my, box } = room, { you, round } = my, at = hallView(room), me = onGlass(at, you.x, you.y), them = onGlass(at, round.x - you.dir * APART / 2, you.y), px = 1 / view.scale;
    if (you.does !== "stand" || room.time < round.goAt) return;
    if (room.time - round.thumbAt > 0.1) round.thumbSince = room.time - (round.tapped ? THUMB.down : 0);
    round.thumbAt = room.time;
    const { now, ends } = thumbNow(room), size = Math.min(THUMB.big * px, 100 * 0.9 * closer(you.y) * at.s / THUMB.long);
    const x = (me.x + them.x) / 2, y = Math.min(me.y + THUMB.under * px, box.bottom - THUMB.edge * px - THUMB.long * size - THUMB.pull * px), isDown = now > THUMB.down && now < ends;
    brush.globalAlpha = 0.9;
    if (room.byKeys) return drawKeys(brush, ["spin"], isDown ? ["spin"] : [], x, y + 34);
    drawThumb(brush, time => ({ x: 0, y: part(time - THUMB.down, THUMB.pulls) * THUMB.pull * px / size, down: time > THUMB.down && time < ends }), now, x, y, size);
  }



  // ==========================================================
  //  8. THE CHAPTER
  // ==========================================================

  // The small picture under the lamp: two big doors, wide open.
  function drawLampPicture(brush, wide, tall) {
    const s = tall / 330;
    kit.box(brush, 0, 0, wide, tall, "#f5efe3");
    kit.box(brush, 0, tall * 0.86, wide, tall * 0.14, FLOOR);
    brush.save();
    brush.translate(wide / 2 - DOOR.x * s, tall * 0.88);
    brush.scale(s, s);
    paintHallway(brush);
    drawLightWedge(brush, 1);
    for (const [dx, i] of [[-70, 0], [0, 3], [64, 6]]) People.draw(brush, People.make(6110 + i, "street"), "cheer", DOOR.x + dx, -4, i, { size: 1.05 });
    for (const way of [-1, 1]) drawDoor(brush, 0.86, way);
    brush.restore();
  }

  // In the Story two pages have a picture of their own: after the first one you really stand in that empty room, and before the second one you carried the boxes.
  const [OPENS, SET_UP, ...THE_REST] = BOOK.muralpark.pages, plain = { hush: 0, crowd: 0, props: [] };
  const THE_ROOM = [{ ...OPENS, ...plain, draw: drawEmptyHall, xochi: 0.62 }];
  const NEXT_PAGES = [{ ...SET_UP, ...plain, draw: drawSettingUp, fly: [-128, 62], flyLow: [-150, 52] }, ...THE_REST];

  // Pages 2 and 3 of the old ending are told in the last chapter now.
  const EVERYBODY = BOOK.muralpark.ending.slice(0, 1);
  // She said this at the ribbon cutting. So it comes before the first day of classes, and everybody in the picture is still standing: no mats yet.
  const HER_WORDS = [{ quote: HER.said.B, light: 1, hush: 0, crowd: 9, poses: ["film", "clap", "cheer", "tree"], year: "November 15, 2026", button: "Go on" }];
  // The name and the date are the ones of the level. Change them there (9-muralpark.js), and the lamp changes, too.
  const { name, year } = LEVELS.find(level => level.id === "muralpark");

  addChapter({
    id: "muralpark", name, year, you: true, green: "four", picture: drawLampPicture,
    // "Then a door opened", says the first page. After it you are in that room.
    // The doors come last: the next chapter starts with five pages to read, so your hands get something to do first.
    steps: [["pages", THE_ROOM], ["room", "muralFlow"], ["pages", NEXT_PAGES], ["level", "muralpark"], ["pages", EVERYBODY], ["won", "muralpark"], ["pages", HER_WORDS], ["room", "muralDoors"]],
    quick: [{ room: "muralFlow", name: "Room to Flow", picture: drawFlowPicture }]
  });
})();
