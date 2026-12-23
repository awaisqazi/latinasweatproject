// ============================================================
//  LAMP 16: TIME TO MOVE, THEN POP-UP WEEKS
//  The last day on Morgan Street. A van with its doors open,
//  friends with boxes, and a couch that waits in a box. Its box
//  is wider than the door!
//  A friend hands you the last three boxes. You put them in.
//  And on top: your own mat.
//
//  Everything fits, always. If you wait, a friend helps.
//  Touch somebody, and they say hello. Touch the couch, too!
//
//  Try this: change PACK, and see what fits where.
//  Or change COUCH, and it gets stuck in the door for longer.
//
//  In this file, from top to bottom:
//    1. the numbers           4. the couch        7. the street
//    2. where things stand    5. the friends      8. new things in the level
//    3. your hands            6. the van          9. the chapter
// ============================================================

(function () {
  const kit = Art.kit;

  const INK = "#2b1b33", CREAM = "#fff4e1", GOLD = "#ffd23f", TEAL = "#2ec4b6", CARDBOARD = "#d9a566";


  // ==========================================================
  //  1. THE NUMBERS
  // ==========================================================

  // Your three boxes and your mat. x and y: the left side, and how high above the floor of the van.
  // turn: it comes in on its side, and you turn it. hand: whose handwriting it is.
  const PACK = [
    { x: -54, y: 84,  w: 104, h: 56, turn: true, hand: 2, ink: "#17876f" },
    { x: 54,  y: 0,   w: 88,  h: 66, turn: true, hand: 0, ink: "#3565b0" },
    { x: 54,  y: 66,  w: 88,  h: 58, hand: 1, ink: "#c8443c" },
    { x: 46,  y: 124, w: 100, h: 24, mat: true }
  ];
  const MAT = 3;                                // the last one in PACK
  const FRIENDS_BOX = { x: -54, y: 0, w: 104, h: 84, hand: 3, ink: "#7a4fb0" };
  const FRIENDS_BOX_IN = [0.2, 0.75];           // your friend puts this one in first, so you see how it goes. Seconds: it flies, it is in
  const FIRST_BOX = 0.7, HAND_OVER = 0.45;      // when you get your first box, and how long a box is in the air
  const FRIENDS_TAKE = 1.1;                     // you only watch? Then the friends put the next box in, this fast
  // The couch, second by second. It waits until your first box is turned, so your hands are free when it gets stuck. Then:
  // bump! Your friend hands you the next box. Back, turn it, out of the door, into the van. When all your boxes are in, they hurry.
  const COUCH = { bump: 0.7, hands: 1.1, back: 1.5, turn: 1.9, out: 2.7, inside: 3.8, done: 5, hurry: 2.5 };
  const COUCH_SPOT = { x: -100, y: 80, size: 0.92 };           // it stands on its end, all the way on the left
  const THE_END = { close: 0.7, dark: 1.7 };    // the doors of the van, and then the light in the windows
  const ANSWER = 0.9;                           // how long somebody waves back when you touch them
  const HER_HAIR = 72;                          // Margarita's ponytail swings out this far behind her. So she never stands closer to the edge of the screen
  // These two lines stay while your hands do the next thing, too. So you can pack fast and still read them.
  const FIRST_LINE = "The room is going in boxes. The people are not.", HER_LINE = "Her mat rides on the cart. Where will her window be?";

  // The big thing that went into a box when the wall came (BIG_THINGS in lamp-wall.js, the same order) is your first box now.
  // Then come the other things of your room, and then what every studio has. The couch has a box of its own.
  const BIG_THINGS = ["couch", "desk", "speakers", "board", "plants", "water"], EVERY_STUDIO = ["mats", "warm", "candles"];
  function thingsToPack() {
    const { owned } = savings, big = BIG_THINGS.filter(id => owned.includes(id)), small = Home.ITEMS.map(one => one.id).filter(id => owned.includes(id));
    return [...new Set([big[0] || "plants", ...big, ...small, ...EVERY_STUDIO])].filter(id => id !== "couch").slice(0, 3);
  }
  // Your first two boxes are too small, so the thing looks out. How big it is, and how deep its feet are in the box. (The plant has leaves of its own.)
  const LOOKS_OUT = { water: [92, 46], shoes: [76, 42], floor: [76, 25], desk: [78, 22], speakers: [96, 54], mirrors: [80, 26], letters: [80, 14], board: [80, 18], mats: [1.7, 36], warm: [1.5, 36] };

  const soft = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const mix = (a, b, part) => a + (b - a) * part;
  const fill = (pen, color, trace) => { pen.beginPath(); trace(); pen.fillStyle = color; pen.fill(); };
  const shade = (pen, x, y, wide, tall) => fill(pen, "rgba(43, 27, 51, 0.26)", () => kit.oval(pen, x, y, wide, tall));


  // ==========================================================
  //  2. WHERE THINGS STAND. We ask every time, because a phone can turn
  // ==========================================================

  // pile: where a box waits for your finger. curb: the boxes that are still left, and next to them the friend who hands them to you.
  // look: from here Vanessa and Vero watch, when the couch is in. aside: here a friend waits until the couch is out of the door.
  // boss: Margarita with her list. bossLater: she goes there when the cart comes.
  function places(box) {
    const m = box.middle, end = box.bottom, { left, right } = box;
    if (box.upright) {
      return { up: true, size: 1.22, foot: 270, door: m - 194, van: { x: m + 74, y: 556, size: 1 }, pile: { x: m - 68, y: end - 56, size: 1.3 }, you: { x: m - 198, y: end - 28, size: 1.55 },
               curb: { x: m - 238, y: 604 }, giver: { x: m - 146, y: 600 }, look: [{ x: m - 250, y: 428 }, { x: m - 184, y: 446 }], aside: { x: m - 252, y: 440 },
               meche: { x: m + 238, y: end - 24, size: 1.5, cart: 1.15, umbrella: 1 }, boss: { x: m + 228, y: 748 }, bossLater: { x: m + 228, y: Math.min(640, end - 183) } };
    }
    const roomy = box.wide > 1150, narrow = box.wide < 880, door = Math.max(left + 66, m - 268), curb = Math.max(left + 50, m - 430);
    return { up: false, size: 1.05, foot: 214, door, van: { x: m + (roomy ? 128 : 92), y: 402, size: 0.86 }, pile: { x: m - 190, y: end - 40, size: 1.1 }, you: { x: m - 306, y: end - 16, size: 1.35 },
             curb: { x: curb, y: 410 }, giver: { x: curb + 84, y: 406 }, look: [{ x: door + 70, y: 322 }, { x: door + 134, y: 334 }], aside: { x: Math.max(left + 34, door - 96), y: 288 },
             meche: { x: narrow ? right - 62 : Math.min(right - 54, m + 594), y: end - (roomy ? 16 : 6), size: 1.35, cart: narrow ? 0.9 : 1.1, umbrella: roomy ? 1 : 0 },
             boss: { x: Math.min(right - HER_HAIR, m + 366), y: 420 }, bossLater: { x: Math.min(right - HER_HAIR, m + 416), y: 292 } };
  }
  const inVan = (at, x, y) => ({ x: at.van.x + x * at.van.size, y: at.van.y - y * at.van.size });
  const high = one => one.turn ? one.w : one.h;                                 // on its side a box is as high as it is wide
  const goal = (at, one) => inVan(at, one.x + one.w / 2, one.y + high(one) / 2);
  const heap = (at, one) => ({ x: at.pile.x, y: at.pile.y - high(one) / 2 * at.pile.size });

  // Where a box is before you get it: in the arms of your friend, on the curb, and your mat under your own arm.
  function before(at, n) {
    const { size } = at.van, { curb, giver, you } = at;
    if (n === 0) return { x: giver.x + 26, y: giver.y - 44 * at.size, size: size * 0.86 };
    if (n === MAT) return { x: you.x + 14 * you.size, y: you.y - 42 * you.size, size: you.size * 0.6 };
    return { x: curb.x + (n === 1 ? 5 : 0), y: curb.y - ((n === 1 ? high(PACK[2]) : 0) + high(PACK[n]) / 2) * size, size };
  }
  const isHanded = (room, n) => room.time >= (room.my.handed[n] ?? Infinity);

  // And where it is now. A box flies in a little bow.
  function boxNow(room, at, n) {
    const from = before(at, n);
    if (!isHanded(room, n)) return from;
    const to = heap(at, PACK[n]), part = soft((room.time - room.my.handed[n]) / HAND_OVER), bow = calmMotion ? 0 : Math.sin(part * Math.PI) * 60;
    return { x: mix(from.x, to.x, part), y: mix(from.y, to.y, part) - bow, size: mix(from.size, at.pile.size * at.van.size, part), landed: part === 1 };
  }


  // ==========================================================
  //  3. YOUR HANDS
  // ==========================================================

  // Two hands of our own. They are "drag" and "tap" of rooms.js, and two things more.
  // Nobody touched anything yet? Then the friends pack, one box after the other, and you may just watch. After your first touch the next box is yours.
  // And whoever you touch says hello. Only the empty street is a miss.
  const { drag, tap, watch } = HANDS;
  const friendsTurn = (room, beat) => { room.my.friendsPack = Boolean(beat.friends) && !room.my.awake; };
  function mine(hand) {
    const ours = { ...hand, start: friendsTurn };
    for (const what of ["down", "up", "tap", "key"]) ours[what] = function (room, beat, ...where) {
      const { my } = room, asleep = my.friendsPack || !room.spots().length;     // a friend has it, or it is not here yet. That is never a mistake
      my.awake = true;
      if (what === "down") my.saidHello = !room.spotAt(...where) && touched(room, ...where);
      if (!asleep && (what === "key" || !my.saidHello) && hand[what]) hand[what].call(this, room, beat, ...where);
    };
    return ours;
  }

  // It was only a tap? Then the box is not on your finger any more, and its own spot is back before "drag" looks for it.
  const putTap = function (room, ...more) { if (room.holding === "finger") room.holding = null; drag.tap.call(this, room, ...more); };
  addHand("popupsPut", {
    ...mine({ ...drag, tap: putTap }),
    ends(room) { const at = places(room.box), one = PACK[room.my.now]; return { from: heap(at, one), to: { ...goal(at, one), size: 60 } }; },
    step(room, beat, dt) {
      const { my } = room, at = places(room.box), n = my.now, from = boxNow(room, at, n), to = goal(at, PACK[n]);
      if (!my.friendsPack) return drag.step.call(this, room, beat, dt);
      if (!from.landed) return;
      my.friendsAt = my.friendsAt || room.time;
      const part = soft((room.time - my.friendsAt) / FRIENDS_TAKE);             // it glides in, the same way as when it is done together
      room.inHand = { x: mix(from.x, to.x, part), y: mix(from.y, to.y, part) };
      if (part === 1) room.done();
    },
    play(room) { const { from, to } = this.ends(room); return room.spots().length ? [["wait", 0.3], ["tap", from.x, from.y], ["tap", to.x, to.y]] : [["wait", 0.2]]; }
  });
  // A tap turns it. A flick to the side turns it, too: that is how you do a Turn everywhere else.
  addHand("popupsTurn", {
    ...mine(tap),
    move(room, beat, move) { if (move === "turnOut" && !room.my.friendsPack) room.done(); },
    step(room) { if (room.my.friendsPack && room.beatTime > 0.6) room.done(); },
    play(room) { const [spot] = room.spots(); return spot ? [["wait", 0.3], ["tap", spot.x, spot.y]] : [["wait", 0.2]]; }
  });
  // Here you only look. Nobody can tap the words away, but everybody you touch says hello. With keys, Doña Meche waves, or you do.
  addHand("popupsLook", {
    ...watch,
    down(room, beat, x, y) { touched(room, x, y); },
    key(room) { answer(room, room.my.allIn ? "you" : "meche"); },
    play: () => [["wait", 0.8], ["tap"]]
  });


  // ---------- everybody you touch says hello ----------

  // draw() writes down where it paints everybody (my.seen, the one in front comes last). So your finger finds exactly what you see.
  const HELLO = { couch: "thump", cart: "steam", mat: "boing", margarita: "paper", meche: "cartBell", van: "horn" };       // and everybody else: pop
  const see = (room, who, x, y, wide, tall) => { room.my.seen.push({ who, x, y, wide, tall }); };                          // x: the middle, y: the floor, wide: to each side
  function touched(room, x, y) {
    const thumb = 24 / view.scale, one = [...room.my.seen].reverse().find(it => Math.abs(x - it.x) < Math.max(thumb, it.wide) && y < it.y + thumb / 2 && y > it.y - Math.max(thumb * 2, it.tall));
    if (one) answer(room, one.who);
    return Boolean(one);
  }
  function answer(room, who) {
    const { my, time } = room;
    my.hello.set(who, time);
    if (who === "couch" && my.couch > COUCH.bump && my.couch < COUCH.turn) my.couch = COUCH.turn;      // it is stuck, and you help: now they turn it
    if (time - my.sounded < 0.3) return;                                        // never more than three sounds in a second
    my.sounded = time;
    Sound.play(HELLO[who] || "pop");
  }
  // 0 is nothing. It goes up to 1 quickly, and slowly back to 0.
  function glad(room, who) { const part = (room.time - (room.my.hello.get(who) ?? -9)) / ANSWER; return part < 1 ? Math.sin(Math.PI * Math.sqrt(part)) : 0; }
  const hop = (room, who, high) => glad(room, who) * high * (calmMotion ? 0.4 : 1);

  // Two beats for a box: put it in, then turn it.
  const put = (n, more) => ({
    hand: "popupsPut", patience: 5, ...more,
    start(room) { Object.assign(room.my, { now: n, friendsAt: 0 }); if (more.start) more.start(room); },
    spots(room) {
      const at = places(room.box);
      if (room.my.friendsPack || !boxNow(room, at, n).landed) return [];
      const to = { id: "to", ...goal(at, PACK[n]), size: 60 };
      return room.holding === "finger" ? [to] : [{ id: "from", ...heap(at, PACK[n]), size: 62 }, to];         // it hangs on your finger? Then only the place in the van glows
    },
    done(room) { room.my.insideAt[n] = room.my.insideAt[n] || room.time; Sound.play(n === MAT ? "mat" : "thump"); }
  });
  const turnIt = n => ({
    hand: "popupsTurn", friends: true, patience: 4, say: room => n === 0 ? FIRST_LINE : room.my.friendsPack ? "" : "Turn it.",
    spots: room => room.my.friendsPack ? [] : [{ id: "box", ...goal(places(room.box), PACK[n]), size: 64 }],
    done(room) { room.my.turnedAt[n] = room.my.turnedAt[n] || room.time; Sound.play("tape"); if (n > 0) room.say("There!"); }
  });

  addRoom("popupsPack", {
    chapter: "popups", name: "Time to Move", music: "popups", place: "popups",
    start() {
      const things = thingsToPack();
      return { friends: MyClass.list(5), labels: things.map(paintLabel), looks: things.map(paintLooksOut), couch: 0, noises: 0, now: 0, handed: [FIRST_BOX], insideAt: [], turnedAt: [], seen: [], hello: new Map(), sounded: 0 };
    },
    beats: [
      put(0, { say: FIRST_LINE, showAfter: 2.5 }), turnIt(0),
      put(1, { friends: true, say: FIRST_LINE }), turnIt(1),
      put(2, { friends: true, start: room => { room.my.mecheAt = room.time; } }),                  // she is here before the line comes
      { hand: "popupsLook", seconds: 4.6, slow: true, say: HER_LINE },
      put(MAT, { say: HER_LINE, start: room => { room.my.handed[MAT] = room.time; } }),            // your own mat always waits for you
      { hand: "popupsLook", seconds: 4.6, slow: true, say: "Nothing left on the curb. Vámonos.", start: room => { room.my.allIn = true; } }
    ],
    step: tick,
    draw
  });

  // What goes on by itself, wherever your hands are.
  function tick(room, dt) {
    const { my, time } = room, isIn = n => Boolean(my.insideAt[n]);
    if (my.turnedAt[0]) my.couch += dt * (isIn(2) ? COUCH.hurry : 1);
    const next = my.handed.length;                         // your friend hands you the next one. Everybody looks at the couch first
    if (next < MAT && isIn(next - 1) && my.couch > COUCH.hands) my.handed[next] = time;
    const noises = [[COUCH.bump, "thump"], [COUCH.turn, "whoosh"], [COUCH.done, "thump"]];
    if (my.noises < noises.length && my.couch > noises[my.noises][0]) Sound.play(noises[my.noises++][1]);
    if (!my.allIn || my.couch < COUCH.done || my.doneAt) return;
    my.doneAt = time;
    room.later(THE_END.close + 0.7, () => { Sound.play("lid"); Sound.play("cheer"); });
  }

  function draw(brush, room, t) {
    const { box, my } = room, at = places(box), couch = couchNow(room, at), over = my.doneAt ? room.time - my.doneAt : 0, shut = over > THE_END.close + 0.8;
    my.seen = [];
    if (shut) see(room, "van", at.van.x, at.van.y + 56 * at.van.size, 170 * at.van.size, 310 * at.van.size); else seeCouch(room, at, couch);
    room.painted(brush, "street", paintStreet);
    if (couch.age < COUCH.out) drawInDoor(brush, room, at, couch);
    if (over) drawLightsOff(brush, box, at, soft((over - THE_END.dark) / 1.2));
    drawFriends(brush, room, at, couch, t);
    drawVan(brush, { ...at.van, y: at.van.y - hop(room, "van", 10) }, { close: over ? soft((over - THE_END.close) / 0.8) : 0, inside: () => drawLoad(brush, room, couch, t) });
    drawFirstFriend(brush, room, at, couch, t);
    if (couch.age >= COUCH.out) drawCouchWalk(brush, room, at, couch, t);
    if (glad(room, "couch") > 0.3 && couch.age >= COUCH.out && !over) drawBumpLines(brush, couch.x, couch.y, 62 * couch.size * at.size, 12);
    drawBoss(brush, room, at, couch, t);
    drawGiver(brush, room, at, t);
    if (my.mecheAt) drawMeche(brush, room, at, t);
    drawFriend(brush, room, "you", my.doneAt ? "cheer" : isHanded(room, MAT) ? "stand" : "carryMat", at.you.x, at.you.y, t, { size: at.you.size });
    drawYourThing(brush, room, at);
    if (room.beat.hand === "popupsTurn" && !my.friendsPack && !room.together) drawTurnArrows(brush, room, at, t);
  }


  // ---------- the boxes ----------

  // The thing that waits for you, or hangs on your finger. Nobody drags? Then rooms.js carries it for you.
  // The closer it gets to the van, the smaller it is.
  function drawYourThing(brush, room, at) {
    const { my, inHand } = room, n = my.now;
    for (const next of [n, n + 1]) {
      if (next > MAT || my.insideAt[next] || (next !== n && next === MAT) || !isHanded(room, next)) continue;
      const box = boxNow(room, at, next), held = next === n && inHand;
      if (!held) { shade(brush, box.x, at.pile.y + 3, 50 * box.size, 8); drawPacked(brush, room, next, box.x, box.y, box.size, 1, room.time); continue; }
      const from = heap(at, PACK[n]), to = goal(at, PACK[n]), far = Math.min(1, Math.hypot(held.x - to.x, held.y - to.y) / Math.hypot(from.x - to.x, from.y - to.y));
      drawPacked(brush, room, n, held.x, held.y - 8, mix(at.van.size, box.size, far) * 1.05, 1, room.time);
    }
  }

  function drawLoad(brush, room, couch, t) {
    const { my } = room;
    brush.beginPath();                                     // what sticks out of a box stays inside the van
    brush.rect(-146, -230, 292, 230);
    brush.save();
    brush.clip();
    if (room.time > FRIENDS_BOX_IN[1]) drawBox(brush, FRIENDS_BOX.x + FRIENDS_BOX.w / 2, -FRIENDS_BOX.h / 2, 1, 0, FRIENDS_BOX);
    if (couch.age >= COUCH.done) drawCouch(brush, COUCH_SPOT.x, -COUCH_SPOT.y, COUCH_SPOT.size, couch.turned);
    PACK.forEach((one, n) => {
      if (!my.insideAt[n]) return;
      const side = one.turn ? 1 - soft((room.time - (my.turnedAt[n] || room.time)) / 0.35) : 0, rocks = side === 1 && !calmMotion ? Math.sin(t * 5) * 0.05 : 0;
      drawPacked(brush, room, n, one.x + one.w / 2, -one.y - one.h / 2 - side * (one.w - one.h) / 2, 1, side + rocks, t);
    });
    brush.restore();
    if (my.insideAt[MAT]) drawStars(brush, PACK[MAT].x + 50, -PACK[MAT].y - 12, room.time - my.insideAt[MAT]);
  }

  // side: 1 lies on its side, 0 stands the right way up.
  function drawPacked(brush, room, n, x, y, size, side, t) {
    const one = PACK[n];
    if (one.mat) drawRolledMat(brush, x, y, size, matColor("you"));
    else drawBox(brush, x, y, size, one.turn ? side : 0, one, room.my.labels[n], one.turn && room.my.looks[n], t);
  }

  // A cardboard box from the front, with a picture of what is inside. Every box has a different handwriting.
  // looks: the thing that looks out of it, or "leaves" for the big plant.
  function drawBox(brush, x, y, size, side, one, label, looks, t = 0) {
    const { w, h } = one;
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.rotate(side * Math.PI / 2);
    if (looks === "leaves") drawLeaves(brush, 0, -h / 2 + 6, calmMotion ? 0 : Math.sin(t * 2.2) * 0.05);
    else if (looks) brush.drawImage(looks, -55, -h / 2 - 56, 110, 60);
    kit.toy(brush, () => kit.roundBox(brush, -w / 2, -h / 2, w, h, 4), CARDBOARD, 4, INK, () => {
      kit.box(brush, -w / 2, -h / 2, w, 9, "#eec48c");
      kit.box(brush, w / 2 - 13, -h / 2, 14, h, "rgba(90, 44, 40, 0.2)");
      kit.box(brush, -8, -h / 2, 16, 14, "#f6e2b8");
    });
    if (label) brush.drawImage(label, -w / 2 + 6, h / 2 - 45, 42, 39);
    writeOn(brush, one.hand, label ? (w - 49) / 2 - w / 2 + 45 : 0, label ? h / 2 - 25 : h / 2 - 22, one.ink);
    brush.restore();
  }

  // The paper on a box: a small picture of the thing inside. Painted once, when the room opens.
  const paintLabel = id => kit.hiddenCanvas(42, 39, 4, pen => {
    kit.inked(pen, () => kit.roundBox(pen, 2, 2, 38, 35, 3), CREAM, 2.5, INK);
    if (id === "candles") drawCandles(pen, 21, 33);
    else if (Home.ITEMS.some(one => one.id === id)) Home.drawItem(pen, id, 21, 33, 30);
    else Carry.draw(pen, id, 21, 33, 0.68, 0);
  });
  // The top of a thing that is too big for its box. The lower edge of this picture is the edge of the box.
  function paintLooksOut(id) {
    if (id === "plants" || !LOOKS_OUT[id]) return id === "plants" ? "leaves" : null;
    const [size, deep] = LOOKS_OUT[id];
    return kit.hiddenCanvas(110, 60, 3, pen => {
      if (Home.ITEMS.some(one => one.id === id)) Home.drawItem(pen, id, 55, 56 + deep, size); else Carry.draw(pen, id, 55, 56 + deep, size, 0);
    });
  }
  function drawCandles(pen, x, y) {
    for (const [dx, tall, color] of [[-9, 13, "#d9567a"], [1, 19, "#fff1d6"], [10, 10, "#7a5bb0"]]) {
      kit.inked(pen, () => kit.roundBox(pen, x + dx - 4, y - tall, 8, tall, 1.5), color, 2, INK);
      fill(pen, "#f59a1b", () => kit.oval(pen, x + dx, y - tall - 4.5, 2.4, 4));
    }
  }

  // Five people wrote on these boxes: one in loops, one in a hurry, one with a ruler, one with a heart. And on the couch: this side up!
  const WRITERS = [
    (brush, w) => { for (let i = 0; i <= 26; i++) brush.lineTo(-w + i * w / 13 + Math.sin(i * 1.2) * 4, Math.cos(i * 1.2) * 6); },
    (brush, w) => { for (let i = 0; i <= 7; i++) brush.lineTo(-w + i * w / 3.5, i % 2 ? -8 : 6 - i); },
    (brush, w) => { for (const y of [-8, 0, 8]) { brush.moveTo(-w, y); brush.lineTo(y > 0 ? w * 0.3 : w, y); } },
    (brush, w) => { brush.moveTo(0, 10); brush.bezierCurveTo(-22, -4, -12, -20, 0, -8); brush.bezierCurveTo(12, -20, 22, -4, 0, 10); brush.moveTo(-w, 18); brush.quadraticCurveTo(0, 12, w, 18); },
    (brush, w) => { for (const x of [-w, w]) { brush.moveTo(x, 13); brush.quadraticCurveTo(x + 3, 0, x, -13); brush.moveTo(x - 11, -3); brush.lineTo(x, -14); brush.lineTo(x + 11, -4); } brush.moveTo(-w - 14, 21); brush.quadraticCurveTo(0, 16, w + 14, 22); }
  ];
  function writeOn(brush, hand, x, y, color) {
    brush.save();
    brush.translate(x, y);
    brush.beginPath();
    WRITERS[hand](brush, [15, 15, 20, 30, 17][hand]);
    brush.lineWidth = [3.4, 4.6, 3.6, 3.6, 5][hand];
    brush.lineJoin = brush.lineCap = "round";
    brush.strokeStyle = color;
    brush.stroke();
    brush.restore();
  }

  function drawLeaves(brush, x, y, sway) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(sway);
    for (const [lean, tall, color] of [[-1, 34, "#2f8f5b"], [1, 36, "#2f8f5b"], [-0.45, 47, "#3fae6e"], [0.5, 46, "#3fae6e"], [0, 54, "#58c484"]]) {
      kit.inked(brush, () => { brush.moveTo(0, 0); brush.quadraticCurveTo(lean * 6 - 11, tall * -0.62, lean * 34, -tall); brush.quadraticCurveTo(lean * 26 + 11, tall * -0.4, 0, 0); }, color, 3, INK);
    }
    brush.restore();
  }

  function drawRolledMat(brush, x, y, size, color) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    kit.toy(brush, () => kit.roundBox(brush, -50, -12, 96, 24, 11), color, 4, INK, () => { kit.box(brush, -50, 2, 100, 12, kit.SHADOW); kit.box(brush, -40, -8, 78, 3, kit.SHINE); });
    for (const strap of [-26, 14]) kit.box(brush, strap, -12, 6, 24, CREAM);
    kit.inked(brush, () => kit.oval(brush, 44, 0, 8, 12), kit.lighter(color, 0.3), 3.5, INK);
    brush.beginPath();
    kit.oval(brush, 44, 0, 3, 5.5);
    brush.lineWidth = 2;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.restore();
  }

  function drawStars(brush, x, y, age) {
    if (age > 1) return;
    for (let i = 0; i < 7; i++) { const turn = i * 0.9 - 2.8, far = 20 + soft(age) * 52; fill(brush, i % 2 ? GOLD : CREAM, () => kit.star(brush, x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.8, 5, 9 * (1 - age), 4 * (1 - age), turn)); }
  }

  // Two arrows go around the box: this way!
  function drawTurnArrows(brush, room, at, t) {
    const { x, y, size } = room.spots()[0], far = size + 20, turn = calmMotion ? 0 : t * 1.6;
    brush.save();
    brush.lineCap = "round";
    for (const start of [0, Math.PI]) {
      const from = turn + start - 0.5, to = turn + start + 0.5, tip = to + 0.24, on = (angle, away) => [x + Math.cos(angle) * away, y + Math.sin(angle) * away];
      for (const [wide, color] of [[14, INK], [7, GOLD]]) { brush.beginPath(); brush.arc(x, y, far, from, to); brush.lineWidth = wide; brush.strokeStyle = color; brush.stroke(); }
      kit.inked(brush, () => kit.polygon(brush, [...on(tip, far), ...on(to, far + 15), ...on(to, far - 15)]), GOLD, 4, INK);
    }
    brush.restore();
  }


  // ==========================================================
  //  4. THE COUCH. It waits in a box, and it looks out
  // ==========================================================

  let couchPicture = null;                     // painted once: the couch from My room, in a box that is a little too small
  const paintCouch = () => kit.hiddenCanvas(184, 114, 2, pen => {
    Home.drawItem(pen, "couch", 92, 72, 180);
    kit.toy(pen, () => kit.roundBox(pen, 5, 46, 174, 64, 4), CARDBOARD, 4, INK, () => {
      kit.box(pen, 5, 46, 174, 9, "#eec48c");
      kit.box(pen, 163, 46, 16, 64, "rgba(90, 44, 40, 0.2)");
      for (const x of [22, 146]) kit.box(pen, x, 46, 15, 64, "#f6e2b8");
    });
    writeOn(pen, 4, 92, 78, "#c2562c");
  });
  function drawCouch(brush, x, y, size, turned) {
    couchPicture = couchPicture || paintCouch();
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.rotate(-turned * Math.PI / 2);
    brush.drawImage(couchPicture, -92, -60, 184, 114);
    brush.restore();
  }

  // Where the couch is now, and how it is turned.
  function couchNow(room, at) {
    const age = room.my.couch, { bump, back, turn, out, inside, done } = COUCH, deep = 0.62, door = { x: at.door, y: at.foot - 50 * at.size };
    const wiggle = calmMotion ? 0 : Math.sin(room.time * 34) * 0.09 * glad(room, "couch");                  // you touched it
    if (age < bump) return { age, ...door, size: mix(deep, 0.92, soft(age / bump)), turned: wiggle };
    if (age < back) return { age, x: door.x + (calmMotion ? 0 : Math.sin(age * 50) * 5 * (1 - (age - bump) / (back - bump))), y: door.y, size: 0.92, turned: 0, bump: age - bump };
    if (age < turn) return { age, ...door, size: mix(0.92, 0.68, soft((age - back) / (turn - back))), turned: 0 };
    if (age < out) return { age, x: door.x, y: door.y - 12 * at.size * soft((age - turn) / (out - turn)), size: 0.68, turned: soft((age - turn) / (out - turn)) };
    const mid = { x: at.door + 34, y: at.foot + (at.up ? 60 : 34) }, end = inVan(at, COUCH_SPOT.x, COUCH_SPOT.y), start = { x: door.x, y: door.y - 12 * at.size };
    if (age < inside) { const part = soft((age - out) / (inside - out)); return { age, x: mix(start.x, mid.x, part), y: mix(start.y, mid.y - 60, part), size: mix(0.68, 0.9, part), turned: 1 + wiggle }; }
    const part = soft((age - inside) / (done - inside));
    return { age, x: mix(mid.x, end.x, part), y: mix(mid.y - 60, end.y, part) - Math.sin(part * Math.PI) * 14, size: mix(0.9 * at.size, COUCH_SPOT.size * at.van.size, part) / at.size, turned: 1 + wiggle, last: part };
  }
  // In the door you can touch all of it, and later the big box.
  function seeCouch(room, at, couch) {
    const s = at.size * couch.size;
    if (couch.age < COUCH.out) see(room, "couch", at.door, at.foot, 54 * at.size, 134 * at.size); else see(room, "couch", couch.x, couch.y + 92 * s, 78 * s, 184 * s);
  }

  // Inside the door you see only what fits. The couch waits there in its box, and then it does not fit.
  function drawInDoor(brush, room, at, couch) {
    const wide = 50 * at.size, tall = 134 * at.size;
    brush.save();
    brush.beginPath();
    brush.rect(at.door - wide, at.foot - tall, wide * 2, tall);
    brush.clip();
    for (const [who, side] of [["vanessa", -1], ["vero", 1]]) drawFounderOr(brush, room, who, "stand", couch.x + side * mix(34, 26, couch.turned) * at.size, at.foot - 4 - hop(room, "couch", 34) * at.size, room.time, { size: at.size * (0.62 + couch.size * 0.3), flip: side > 0 });
    drawCouch(brush, couch.x, couch.y, couch.size * at.size, couch.turned);
    brush.restore();
    if (couch.bump !== undefined || glad(room, "couch") > 0.3) drawBumpLines(brush, at.door, at.foot - 60 * at.size, wide + 14, 18 + (couch.bump || 0) * 20);
  }
  // Bump! Three gold lines on each side.
  function drawBumpLines(brush, x, y, half, long) {
    for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) kit.inkedLine(brush, x + side * half, y + i * 18, x + side * (half + long), y + i * 30, 5, GOLD);
  }

  // They carry it together. When it is in, they step aside and watch you.
  function drawCouchWalk(brush, room, at, couch, t) {
    const carrying = couch.age < COUCH.done, aside = soft((couch.age - COUCH.done) / 1), { van } = at;
    const atVan = [{ x: van.x - 196 * van.size, y: van.y + (at.up ? 30 : 14) }, { x: van.x - 128 * van.size, y: van.y + (at.up ? 60 : 46) }];
    [["vanessa", -1], ["vero", 1]].forEach(([who, side], i) => {
      const hold = { x: couch.x + side * 48 * at.size, y: couch.y + 84 * couch.size * at.size }, from = carrying ? hold : atVan[i], to = carrying ? atVan[i] : at.look[i], part = carrying ? couch.last || 0 : aside;
      const paint = carrying ? drawFounderOr : drawFriend;    // their hands are full? Then the couch says hello
      paint(brush, room, who, part < 1 ? "walk" : room.my.doneAt ? "cheer" : "stand", mix(from.x, to.x, part), mix(from.y, to.y, part), t, { size: at.size, flip: carrying ? side > 0 : part < 1 });
    });
    if (carrying) drawCouch(brush, couch.x, couch.y, couch.size * at.size, couch.turned);
  }

  // You are Vanessa, Vero or Margarita today? Then the fifth of your class does it. Nobody is ever there twice.
  function drawFounderOr(brush, room, who, ...more) { if (!drawPerson(brush, who, ...more)) drawPerson(brush, room.my.friends[4], ...more); }

  // Everybody a finger can find. You touched them? Then they wave. Whoever waves already cheers, and with your hands full you only hop.
  const HELLO_POSE = { stand: "wave", wave: "cheer" };
  function drawFriend(brush, room, who, pose, x, y, t, more) {
    see(room, who, x, y, 30 * more.size, 112 * more.size);
    drawFounderOr(brush, room, who, glad(room, who) && HELLO_POSE[pose] || pose, x, y - hop(room, who, 12) * more.size, t, { ...more, shoes: true });
  }


  // ==========================================================
  //  5. THE FRIENDS
  // ==========================================================

  // One friend stands at the curb with the last boxes, and hands you one after the other.
  function drawGiver(brush, room, at, t) {
    const { my, time } = room, { x, y } = at.giver, left = [2, 1].filter(n => !isHanded(room, n)), gave = time - Math.max(...my.handed.slice(0, MAT).filter(when => when <= time), -9);
    drawFriend(brush, room, my.friends[0], my.doneAt ? "cheer" : !isHanded(room, 0) ? "holdBoth" : gave < 0.7 ? "handOut" : left.length ? "stand" : "wave", x, y, t, { size: at.size });
    if (left.length) shade(brush, at.curb.x, at.curb.y + 2, 52 * at.van.size, 8);
    for (const n of left) { const box = before(at, n); drawPacked(brush, room, n, box.x, box.y, box.size, 1, t); }
    if (!isHanded(room, 0)) { const box = before(at, 0); drawPacked(brush, room, 0, box.x, box.y, box.size, 1, t); }
  }

  // The couch is out of the door? Then everybody comes out after it.
  const comesOut = couch => soft((couch.age - COUCH.out - 0.2) / 0.9);
  function drawFriends(brush, room, at, couch, t) {
    const { my } = room, y = at.foot + 14, step = 46 * at.size, out = comesOut(couch);
    if (out > 0) [[1, -1], [2, 1], [3, 0]].forEach(([i, side]) => {
      const from = i === 1 ? at.aside : { x: at.door, y: at.foot - 2 };
      drawFriend(brush, room, my.friends[i], my.doneAt ? "cheer" : out < 1 ? "walk" : "wave", mix(from.x, at.door + side * step, out), mix(from.y, y + (side ? 0 : 3), out), t + i, { size: at.size * mix(i === 1 ? 0.94 : 0.8, 0.94, out) });
    });
  }

  // The box with the heart goes in first. The friend who carried it waits at the side then, until the couch is out.
  function drawFirstFriend(brush, room, at, couch, t) {
    const { my, time } = room, [from, to] = FRIENDS_BOX_IN, van = inVan(at, -70, 0), start = { x: van.x, y: van.y + 40 }, part = soft((time - from) / (to - from)), away = soft((time - to - 0.25) / 1.4);
    if (comesOut(couch) === 0) drawFriend(brush, room, my.friends[1], time < from ? "holdBoth" : away === 0 ? "handOut" : away < 1 ? "walk" : "stand", mix(start.x, at.aside.x, away), mix(start.y, at.aside.y, away), t, { size: at.size * 0.94, flip: away > 0 && away < 1 });
    if (part === 1) return;
    const end = inVan(at, FRIENDS_BOX.x + FRIENDS_BOX.w / 2, FRIENDS_BOX.h / 2), bow = calmMotion ? 0 : Math.sin(part * Math.PI) * 26;
    drawBox(brush, mix(start.x + 8, end.x, part), mix(start.y - 34 * at.size, end.y, part) - bow, at.van.size * mix(0.8, 1, part), 0, FRIENDS_BOX);
  }

  // Margarita has the plan. Her list is longer than a kid is tall, and it gets a check for everything that is in.
  // Touch her, and it rolls out: there is even more on it.
  function drawBoss(brush, room, at, couch, t) {
    const { my, time } = room, aside = my.mecheAt ? soft((time - my.mecheAt) / 1.3) : 0, x = mix(at.boss.x, at.bossLater.x, aside), y = mix(at.boss.y, at.bossLater.y, aside);      // she makes room for the cart
    see(room, "margarita", x - 12 * at.size, y, 40 * at.size, 112 * at.size);
    drawFounderOr(brush, room, "margarita", my.doneAt ? "cheer" : aside > 0 && aside < 1 ? "walk" : "hold", x, y, t, { size: at.size, flip: true });
    const s = at.size, left = x - 46 * s, top = y - 62 * s, wide = 28 * s, tall = (60 + glad(room, "margarita") * 50) * s, row = 8.4 * s;
    kit.inked(brush, () => { brush.moveTo(left, top); brush.lineTo(left + wide, top); brush.lineTo(left + wide, top + tall); brush.quadraticCurveTo(left + wide - 4, top + tall + 9, left + wide + 10, top + tall + 6); brush.lineTo(left + 8, top + tall + 8); brush.quadraticCurveTo(left - 1, top + tall + 6, left, top + tall - 4); brush.closePath(); }, CREAM, 3, INK);
    const list = [["#b5672f", couch.age >= COUCH.done], ...[0, 1, 2].map(n => [CARDBOARD, my.insideAt[n]]), [matColor("meche"), my.mecheAt && time > my.mecheAt + 1.5], [matColor("you"), my.insideAt[MAT]]];
    for (let i = list.length; 14 * s + i * row < tall; i++) list.push([CARDBOARD, true]);
    list.forEach(([color, ready], i) => {
      const line = top + 8 * s + i * row;
      kit.inked(brush, () => kit.roundBox(brush, left + 4 * s, line - 2.6 * s, 7 * s, 5.4 * s, 1.5), color, 1.6, INK);
      kit.box(brush, left + 14 * s, line - 1, 9 * s, 2.4, "#c9b8a8");
      if (ready) { brush.beginPath(); brush.moveTo(left + 14 * s, line - 1 * s); brush.lineTo(left + 17.5 * s, line + 2.6 * s); brush.lineTo(left + 25 * s, line - 5 * s); brush.lineWidth = 4; brush.lineCap = "round"; brush.strokeStyle = "#17876f"; brush.stroke(); }
    });
  }

  // Doña Meche comes by. Her green mat has the best seat. She stands in front, so she is big. Her cart is a small one.
  function drawMeche(brush, room, at, t) {
    const part = soft((room.time - room.my.mecheAt) / 1.5), { size, cart, umbrella } = at.meche, x = mix(room.box.right + 330, at.meche.x, part), y = at.meche.y;
    const handle = { x: x - 30 * size, y: y - CART.high * cart }, middle = handle.x + CART.handle * cart;
    const free = room.my.doneAt || part === 1 && glad(room, "meche");             // then she lets go of her cart
    see(room, "cart", middle, y, 58 * cart, (umbrella ? 180 : 120) * cart);
    see(room, "mat", middle - 36 * cart, y - 68 * cart, 38 * cart, 50 * cart);
    drawCart(brush, middle, y, t, { size: cart, umbrella, flip: true, roll: part < 1 ? t * 3 : 0, lid: glad(room, "cart") * 0.9 });
    drawRolledMat(brush, middle - 34 * cart, y - (88 + hop(room, "mat", 22)) * cart, 0.8 * cart, matColor("meche"));
    drawFriend(brush, room, "meche", room.my.doneAt ? "cheer" : part < 1 ? "walk" : "stand", x, y, t, { size, flip: true, hand: free ? undefined : handle });
  }


  // ==========================================================
  //  6. THE VAN, from behind. x, y: the middle of its floor
  // ==========================================================

  function drawVan(brush, { x, y, size }, { close = 0, inside }) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineJoin = "round";
    shade(brush, 0, 56, 196, 12);
    for (const side of [-1, 1]) kit.inked(brush, () => kit.roundBox(brush, side * 128 - 21, 14, 42, 44, 9), "#3c3244", 4.5, INK);
    kit.toy(brush, () => kit.roundBox(brush, -166, -258, 332, 292, 24), TEAL, 5, INK, () => {
      kit.box(brush, -166, -258, 332, 26, CREAM);
      kit.box(brush, -166, -233, 332, 5, "rgba(43, 27, 51, 0.18)");
      kit.box(brush, 146, -228, 22, 262, kit.SHADOW);
    });
    kit.inked(brush, () => kit.roundBox(brush, -146, -230, 292, 230, 7), "#4a2f4f", 4.5, INK);
    paintVanInside(brush);
    inside();
    for (const side of [-1, 1]) drawVanDoor(brush, side, close);
    for (const side of [-1, 1]) kit.inked(brush, () => kit.roundBox(brush, side * 138 - 16, 5, 32, 13, 4), close > 0.95 ? "#ff5a4d" : "#c8443c", 3.5, INK);
    kit.inked(brush, () => kit.roundBox(brush, -174, 24, 348, 14, 7), "#d9d3dd", 4.5, INK);
    brush.restore();
  }

  // Far in the back: what the friends packed before you came.
  function paintVanInside(brush) {
    kit.box(brush, -142, -226, 284, 12, "#38223f");
    kit.box(brush, -142, -14, 284, 12, "#8a5f56");
    for (const [x, y, w, h] of [[-50, 0, 60, 128], [12, 0, 62, 108], [76, 0, 64, 150], [-50, 128, 70, 46], [22, 108, 52, 62], [80, 150, 56, 40]]) {
      kit.box(brush, x, -14 - y - h, w, h, "#7d5556");
      kit.box(brush, x, -14 - y - h, w, 5, "#956a62");
      kit.box(brush, x + w / 2 - 5, -14 - y - h, 10, 14, "#a47c6d");
      kit.box(brush, x + w - 3, -14 - y - h, 3, h, "#5c3a4b");
    }
  }

  // close: 0 is wide open, 1 is shut.
  function drawVanDoor(brush, side, close) {
    const hinge = side * 158, tip = side * mix(214, 1, close), lean = Math.sin(Math.min(1, close + 0.12) * Math.PI) * 14 + (1 - close) * 8, top = -234, end = 4;
    const at = (a, b) => [mix(hinge, tip, a), mix(mix(top, top - lean, a), mix(end, end + lean, a), b)];
    kit.toy(brush, () => kit.polygon(brush, [...at(0, 0), ...at(1, 0), ...at(1, 1), ...at(0, 1)]), close > 0.5 ? TEAL : "#24a094", 4.5, INK, () => {});
    kit.inked(brush, () => kit.polygon(brush, [...at(0.18, 0.1), ...at(0.84, 0.1), ...at(0.84, 0.42), ...at(0.18, 0.42)]), "#bfe3ee", 3.5, INK);
    kit.inked(brush, () => kit.polygon(brush, [...at(0.72, 0.58), ...at(0.9, 0.58), ...at(0.9, 0.63), ...at(0.72, 0.63)]), CREAM, 3, INK);
  }


  // ==========================================================
  //  7. THE STREET. Painted once
  // ==========================================================

  // Big windows with round tops. Behind them: the white arches of the studio, for the last time.
  function windowsOf(box, at) {
    const wide = at.up ? 150 : 136, list = [];
    for (let x = at.door + 60 * at.size + 34; x < box.right; x += wide + 34) list.push(x);
    for (let x = at.door - 60 * at.size - 34 - wide; x > box.left - wide; x -= wide + 34) list.push(x);
    return { wide, list, top: at.foot - (at.up ? 236 : 178), end: at.foot - 36 };
  }
  const arch = (pen, x, top, wide, end) => { pen.moveTo(x, end); pen.lineTo(x, top + wide / 2); pen.arc(x + wide / 2, top + wide / 2, wide / 2, Math.PI, 0); pen.lineTo(x + wide, end); pen.closePath(); };

  function paintStreet(pen, box) {
    const at = places(box), roof = at.foot - 320, curb = at.foot + (at.up ? 64 : 42);
    const light = pen.createLinearGradient(0, box.top, 0, Math.max(roof, box.top + 60));
    ["#5a4a8c", "#a65c95", "#ef8f7d", "#ffc48a"].forEach((color, i) => light.addColorStop(i / 3, color));
    pen.fillStyle = light;
    pen.fillRect(box.left, box.top, box.wide, box.tall);
    kit.box(pen, box.left, roof, box.wide, at.foot - roof, "#c9a3ae");                                    // the wall: old brick, painted
    for (let row = 0; row * 13 < at.foot - roof; row++) {
      for (let x = box.left - (row % 2) * 17; x < box.right; x += 34) if (kit.hash(row, x) < 0.36) kit.box(pen, x, roof + row * 13, 31, 10, kit.pick(["#c299a8", "#d3afb6", "#bb92a2"], row, x));
    }
    kit.box(pen, box.left, roof - 10, box.wide, 18, "#efd9d3");
    kit.box(pen, box.left, roof + 8, box.wide, 5, "#96718a");
    paintWindows(pen, windowsOf(box, at));
    paintDoor(pen, at);
    kit.box(pen, box.left, at.foot - 14, at.door - 60 * at.size - box.left, 14, "#96718a");
    kit.box(pen, at.door + 60 * at.size, at.foot - 14, box.right, 14, "#96718a");
    kit.box(pen, box.left, at.foot, box.wide, curb - at.foot, "#d8bfc0");                                 // the sidewalk
    for (let x = box.left; x < box.right; x += 82) kit.box(pen, x, at.foot, 2.5, curb - at.foot, "#b99fa9");
    kit.box(pen, box.left, curb, box.wide, 10, "#a78c9a");
    kit.box(pen, box.left, curb + 9, box.wide, box.bottom - curb, "#75647f");                             // the road
    for (let i = 0; i < 90; i++) kit.box(pen, box.left + kit.hash(i, 41) * box.wide, curb + 18 + kit.hash(i, 42) * (box.bottom - curb), 5, 2, i % 2 ? "#6a5975" : "#85748d");
    for (let i = 0; i < 24; i++) {                                                                        // leaves. It is fall
      const x = box.left + kit.hash(i, 43) * box.wide, y = curb + (i % 3 ? 14 : -20) + kit.hash(i, 44) * (i % 3 ? box.bottom - curb : 14);
      fill(pen, kit.pick(["#e9973f", "#d8603f", "#f0bd52"], i, 45), () => { kit.oval(pen, x, y, 6, 2.8); });
    }
  }

  function paintWindows(pen, { wide, list, top, end }) {
    for (const x of list) {
      fill(pen, "#efd9d3", () => arch(pen, x - 9, top - 9, wide + 18, end + 8));
      pen.save();
      pen.beginPath();
      arch(pen, x, top, wide, end);
      pen.clip();
      kit.box(pen, x, top, wide, end - top, "#ffdba0");
      kit.glow(pen, x + wide / 2, top + 70, 130, "255, 246, 214", 0.9);
      for (const [dx, size, color] of [[0.5, 0.78, "#e9c493"], [0.5, 0.56, "#fff6e4"], [0.5, 0.4, "#f3cf9a"]]) fill(pen, color, () => arch(pen, x + wide * (dx - size / 2), top + wide * (0.92 - size) * 0.9, wide * size, end));      // the arches
      kit.box(pen, x, end - 26, wide, 26, "#c58f6a");
      pen.restore();
      pen.beginPath();
      arch(pen, x, top, wide, end);
      pen.moveTo(x + wide / 2, top);
      pen.lineTo(x + wide / 2, end);
      pen.moveTo(x, top + wide / 2);
      pen.lineTo(x + wide, top + wide / 2);
      pen.lineWidth = 5;
      pen.strokeStyle = "#5c3a52";
      pen.stroke();
    }
  }

  function paintDoor(pen, at) {
    const wide = 50 * at.size, tall = 134 * at.size, x = at.door;
    kit.inked(pen, () => { pen.rect(x - wide - 10, at.foot - tall - 12, wide * 2 + 20, tall + 14); }, "#5f8488", 4, INK);
    kit.box(pen, x - wide, at.foot - tall, wide * 2, tall, "#ffd79a");
    kit.glow(pen, x, at.foot - tall * 0.7, tall * 0.7, "255, 248, 220", 0.9);
    fill(pen, "#fff2dc", () => arch(pen, x - wide * 0.7, at.foot - tall * 0.8, wide * 1.4, at.foot - 14));
    fill(pen, "#eec690", () => arch(pen, x - wide * 0.5, at.foot - tall * 0.64, wide, at.foot - 14));
    kit.box(pen, x - wide, at.foot - 14, wide * 2, 14, "#c58f6a");
  }

  // At the end somebody turns the light off.
  function drawLightsOff(brush, box, at, part) {
    if (part <= 0) return;
    const { wide, list, top, end } = windowsOf(box, at);
    fill(brush, "rgba(58, 34, 74, " + (part * 0.72).toFixed(3) + ")", () => {
      for (const x of list) arch(brush, x + 2, top + 2, wide - 4, end - 2);
      brush.rect(at.door - 50 * at.size, at.foot - 134 * at.size, 100 * at.size, 134 * at.size);
    });
  }


  // ==========================================================
  //  8. NEW THINGS IN THE LEVEL. Nothing that was there moves.
  // ==========================================================

  // The van is parked on the first street. You packed it, so there is nothing to explain.
  // Xochi says her line when her first one is over. Do you run past? Then she says it right behind you.
  const XOCHI_WAITS = { short: 2.6, whole: 5 };                                      // seconds
  let parked = null;
  GADGETS.popupsVan = {
    layer: "back",
    update(world, g, h) {
      if (Math.abs(h.x - g.x) < 420) g.met = true;
      if (g.met && Story.isOn() && world.time > (h.x > g.x ? XOCHI_WAITS.short : XOCHI_WAITS.whole)) bookMoment("van");
    },
    draw(ctx, g, t) {
      parked = parked || kit.hiddenCanvas(230, 180, 2, pen => drawVan(pen, { x: 115, y: 145, size: 0.5 }, { inside: () => paintFullVan(pen) }));
      ctx.drawImage(parked, g.x - 115, g.y - 173, 230, 180);
      drawPerson(ctx, "mate4", Math.abs(hero.x - g.x) < 260 ? "wave" : "stand", g.x - 122, g.y - 3, t, { size: 0.72 });
    }
  };
  function paintFullVan(pen) {
    const things = thingsToPack();
    drawCouch(pen, COUCH_SPOT.x, -COUCH_SPOT.y, COUCH_SPOT.size, 1);
    drawBox(pen, FRIENDS_BOX.x + FRIENDS_BOX.w / 2, -FRIENDS_BOX.h / 2, 1, 0, FRIENDS_BOX);
    PACK.forEach((one, n) => {
      if (one.mat) drawRolledMat(pen, one.x + 50, -one.y - 12, 1, matColor("you"));
      else drawBox(pen, one.x + one.w / 2, -one.y - one.h / 2, 1, 0, one, paintLabel(things[n]), one.turn && paintLooksOut(things[n]));
    });
  }

  // A door, held open from the inside. You see a hand, a sleeve, and warm light.
  const DOORS = { hall: { wall: "#a96b6e", trim: "#f0d3c4", leaf: "#4c7680", light: "255, 190, 225", inside: "#ffd3ec", sleeve: "#7a4fb0", skin: "#b97a4a" }, gold: { wall: "#8a5a34", trim: "#e2b25a", leaf: "#a4632f", light: "255, 226, 150", inside: "#ffe7a8", sleeve: "#17876f", skin: "#e0a878" } };
  const doorPictures = {};
  GADGETS.popupsDoor = {
    layer: "back",
    update() {},
    draw(ctx, g, t) {
      const look = DOORS[g.look], picture = doorPictures[g.look] = doorPictures[g.look] || kit.hiddenCanvas(170, 190, 2, pen => paintHeldDoor(pen, look));
      kit.glow(ctx, g.x, g.y - 70, 130 + Math.sin(t * 1.4) * 5, look.light, 0.55);
      ctx.drawImage(picture, g.x - 85, g.y - 184, 170, 190);
    }
  };

  function paintHeldDoor(pen, look) {
    const x = 76, foot = 184;
    kit.inked(pen, () => kit.roundBox(pen, x - 48, foot - 166, 96, 166, 4), look.trim, 4, INK);
    kit.inked(pen, () => { pen.rect(x - 36, foot - 152, 72, 152); }, look.inside, 3.5, INK);
    pen.save();
    pen.beginPath();
    pen.rect(x - 34, foot - 150, 68, 150);
    pen.clip();
    kit.glow(pen, x - 10, foot - 90, 84, "255, 255, 240", 0.9);
    fill(pen, kit.mix(look.sleeve, look.inside, 0.45), () => { kit.roundBox(pen, x + 14, foot - 84, 40, 90, 16); kit.circle(pen, x + 36, foot - 98, 15); });      // somebody, mostly behind the door
    kit.box(pen, x - 36, foot - 6, 72, 8, look.wall);
    pen.restore();
    kit.inkedLine(pen, x + 24, foot - 72, x + 48, foot - 80, 9, look.sleeve);
    kit.toy(pen, () => kit.polygon(pen, [x + 36, foot - 152, x + 78, foot - 164, x + 78, foot + 3, x + 36, foot]), look.leaf, 4, INK, () => kit.box(pen, x + 64, foot - 170, 16, 176, kit.SHADOW));
    kit.inked(pen, () => kit.polygon(pen, [x + 45, foot - 138, x + 69, foot - 145, x + 69, foot - 98, x + 45, foot - 95]), look.inside, 3, INK);
    kit.inked(pen, () => kit.roundBox(pen, x + 40, foot - 86, 13, 11, 5), look.skin, 3, INK);                                                                  // and the hand that holds it
  }

  // Your own little light, in the dark part. And somebody whistles your tune first.
  const READY_TUNE = [{ long: false, pitch: 2 }, { long: true, pitch: 3 }, { long: false, pitch: 1 }];
  GADGETS.popupsYourLight = {
    layer: "front",
    update(world, g, h, dt) {
      const first = g.night.people.find(one => one.on > 0), wanted = first && !g.night.open ? g.night.dark : 0;
      Object.assign(g, { x: h.x, y: h.y, hero: h });
      g.on = Math.max(0, Math.min(1, (g.on || 0) + (wanted > 0.3 ? 2 : -2) * dt));
      if (first && !g.whistler) {
        g.whistler = first;
        g.whistledAt = g.clock;
        Sound.tune(boxes.fall.tune.length ? boxes.fall.tune : READY_TUNE);
      }
    },
    draw(ctx, g, t) {
      if (g.whistler && g.clock - g.whistledAt < 3) drawTune(ctx, g.whistler, g.clock - g.whistledAt);
      if (!g.on) return;
      const x = g.hero.x + g.hero.dir * 24, y = g.hero.y - 50, sway = calmMotion ? 0 : Math.sin(t * 9) * 1.2;
      kit.glow(ctx, x, y - 8, 120, "255, 205, 120", g.on * 0.7);
      ctx.save();
      ctx.globalAlpha = g.on;
      kit.inked(ctx, () => kit.roundBox(ctx, x - 5, y - 4, 10, 18, 2), "#fff1d6", 2.5, INK);
      kit.inked(ctx, () => { ctx.moveTo(x, y - 6); ctx.quadraticCurveTo(x - 9, y - 14, x + sway, y - 27); ctx.quadraticCurveTo(x + 9, y - 14, x, y - 6); }, GOLD, 2.5, "#e07b1f");
      ctx.restore();
    }
  };

  function drawTune(ctx, who, age) {
    const tune = boxes.fall.tune.length ? boxes.fall.tune : READY_TUNE;
    tune.forEach((note, i) => {
      const since = age - i * 0.42;
      if (since < 0 || since > 1.8) return;
      const x = who.x + 16 + i * 25, y = who.y - 92 - note.pitch * 9 - since * 16, long = note.long ? 13 : 7;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1.8 - since) * 1.6);
      kit.inkedLine(ctx, x + long - 2, y, x + long - 2, y - 22, 3, GOLD);
      kit.inked(ctx, () => kit.oval(ctx, x, y, long, 6), GOLD, 3, INK);
      ctx.restore();
    });
  }

  // The people in the dark are the friends you saved, in the very same places.
  function dress(world) {
    const night = world.gadgets.find(g => g.kind === "lightsOut"), friends = MyClass.list(12);
    if (!night || !night.people) return;
    night.people.forEach((one, i) => { if (friends[i]) one.who = friends[i]; });
    if (Story.isOn()) world.gadgets.push({ kind: "popupsYourLight", x: night.x, y: night.y, homeX: night.x, homeY: night.y, clock: 0, night });
  }


  // ==========================================================
  //  9. THE CHAPTER
  // ==========================================================

  function picture(brush, wide, tall) {
    kit.box(brush, 0, 0, wide, tall, "#c9a3ae");
    kit.box(brush, 0, tall * 0.8, wide, tall * 0.2, "#75647f");
    const size = tall / 400;
    drawVan(brush, { x: wide / 2, y: tall * 0.78, size }, { inside: () => paintFullVan(brush) });
  }

  // We left Morgan Street in September, and the pop-up weeks came in October. "Fall" is true for both.
  addChapter({
    id: "popups", name: "Pop-Up Weeks", year: "Fall 2026", you: true, green: "boxes", picture,
    steps: [["pages", () => BOOK.popups.pages.slice(0, 2)], ["room", "popupsPack"], ["pack", "van", { boxes: 2, say: "You know how to do this.", bye: "" }],
            ["pages", () => BOOK.popups.pages.slice(2)], ["level", "popups"], ["won", "popups"]],
    things: { popups: [["popupsVan", 990], ["popupsDoor", 2680, { look: "hall" }], ["popupsDoor", 7306, { look: "gold" }]] },
    moments: { van: "You know how to do this." },
    dress
  });
})();
