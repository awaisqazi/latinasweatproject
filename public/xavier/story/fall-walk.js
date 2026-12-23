// ============================================================
//  FALL 2025, beat 2: THE WALKING LINE.
//  An October morning. Neighbors walk the kids to school, and
//  everybody holds a hand. Nobody runs in here.
//
//  Your thumb is your hand. Keep it down and Xavier has got you.
//  Try this: change WALK_SPEED, or HOP, and walk to school again.
// ============================================================

(function () {
  const { box, line, circle, oval, polygon, roundBox, star, inked, inkedLine, lighter, darker, hash, pick } = Art.kit;

  // ---------- numbers that are fun to change ----------

  const WALK_SPEED = 145;        // steps in one second, when your thumb pulls all the way. As fast as the smallest legs
  const SMALL_STEPS = 0.45;       // and this much of it when your thumb only rests on the glass
  const BIG = 1.45;              // how big everybody is
  const HOP = 48;                // how high you jump over the puddle
  const CRACK_HOP = 15;          // Xavier never steps on a crack
  const ONE_LATER = 0.13;        // seconds until the next one in the line does it, too
  const SNAIL_SECONDS = 4.5;     // a snail needs time
  const COME_ALONG = 1.6;        // seconds from the stoop to somebody's hand
  const AT_DOOR = 0.5;           // the high five is in the middle of going in
  const SLEEVE = 4, FIRST_SLEEVE = 10;                            // seconds without your hand, then he takes your sleeve. The first time he waits longer: you are still reading
  const DAD = { you: 0.9, beto: 2.4, chin: 3.1, nods: 4.1, opens: 4.9, seconds: 7.4 };          // the second stoop: he looks at you, at Don Beto, and only then his hand opens
  const GRAY = 0.15;             // the gray air at the start. It is gone when the line is long

  // ---------- the way to school, from the left to the right ----------

  const DOORS = { beto: 745, girl: 2420, dino: 3090, fourth: 3590 };                    // the four stoops
  const PUDDLE = 1232, PILE = 3506, CRACKS = [1412, 1480, 1556, 1622, 1700, 1764], SNAIL = 1800;
  const GATE = 3800, SHOP_DOOR = 4562;                                                   // where two more neighbors wait
  const AVENUE = 4780, AVENUE_WIDE = 780, SCHOOL_DOOR = 6020, BIKE_STAND = 4420;
  const START = 870, LEAP = 200, LEAF_LEAP = 164;                                        // so far a jump takes you: over the puddle, and over the pile of leaves
  const STOPS = { puddle: 1165, snail: 1900, girl: 2604, dino: 3280, leaves: 3424, fourth: 3860, curb: 4690, school: 6256 };
  const WAY = STOPS.school - START - LEAP - LEAF_LEAP;                                   // what you walk. The jumps are extra
  const partOfWay = stop => (STOPS[stop] - START - (STOPS[stop] > PUDDLE ? LEAP : 0) - (STOPS[stop] > PILE ? LEAF_LEAP : 0)) / WAY;

  // [what, where its left side is]. The bricks and doors of the four stoops belong to the whole fall.
  const BLOCK = [
    ["cream", -170], ["yard", 99], ["stoop1", 500], ["cream", 830], ["yard", 1099], ["sage", 1310], ["yard", 1579], ["cream", 1838], ["stoop2", 2175],
    ["sage", 2508], ["stoop3", 2845], ["yard", 3113], ["stoop4", 3345], ["garden", 3632], ["sage", 3990], ["shop", 4326], ["school", 5570], ["yard", 6407], ["cream", 6640]
  ];
  const HOUSES = {
    stoop1: { brick: "#b4513c", door: "#2f8f83", trim: "#8c3b34", seed: 1, treats: "pumpkin" },
    stoop2: { brick: "#d3a15f", door: "#e8705a", trim: "#a8743c", seed: 2, treats: "marigolds", open: true },
    stoop3: { brick: "#96463f", door: "#f2b84b", trim: "#6d3032", seed: 3, treats: "pumpkin", open: true },
    stoop4: { brick: "#c96f55", door: "#4c86c6", trim: "#98493c", seed: 4, treats: "both", open: true, somebody: true },
    cream:  { brick: "#dcc39c", door: "#7a5bb0", trim: "#b49468", seed: 5, treats: "marigolds" },
    sage:   { brick: "#9fb09a", door: "#8c3b4a", trim: "#73876f", seed: 6, treats: "pumpkin" }
  };

  const INK = "#2b1b2e", STONE = "#efe2cb", SHADE = "rgba(43, 27, 51, 0.22)", WARM = "#ffd98a", STREET = "#a79ca6";
  const FOOT = -22;              // the houses stand this far behind the line of people
  const PORCH = -84;             // the top of the steps


  // ============================================================
  //  WHO HOLDS WHOSE HAND
  // ============================================================

  // From the front to the back. The boy in the dinosaur hat is held on both sides.
  const LINE = ["xavier", "dino", "girl", "middle", "fourth", "back"];
  const GROWN_UPS = { middle: People.make(5925, "street"), back: People.make(5932, "street") };
  const GRANDPA = People.make(5930, "street"), TEACHER = People.make(5936, "street"), DRIVER = People.make(5927, "street"), PAINTER = People.make(5934, "street");
  const RIDERS = [5921, 5924, 5929].map(number => People.make(number, "street"));
  const BIKE = "#2f9c95";                                                // the color of Don Beto's bike
  const PACKS = { girl: "#d9567a", dino: "#4c86c6", fourth: "#7a5bb0" };
  const lookOf = who => typeof who === "object" ? who : GROWN_UPS[who] || NEIGHBORS[who] || FOLKS[who];

  function homes() {
    const from = (x, y) => ({ x, y, home: { x, y }, want: false, join: 0, gone: 0, goAt: 0, stride: 0, going: 0 });
    return { xavier: { ...from(START - 76, 0), want: true, join: 1 }, girl: from(DOORS.girl + 30, PORCH + 3), dino: from(DOORS.dino + 26, PORCH + 3),
             fourth: from(DOORS.fourth + 22, PORCH + 3), middle: from(SHOP_DOOR, -12), back: from(GATE, -12) };
  }

  // The pose of everybody in the line. "body" says where the two hands are. It is set right before somebody is drawn.
  let body = {};
  function inLine() {
    const { going = 0, stride = 0, left, right, lean = 0, nod = 0 } = body, swing = Math.sin(stride) * going, lift = Math.cos(stride) * going, up = Math.abs(swing) * 2.5;
    const handL = left || [-14 - swing * 10, -32 - up], handR = right || [14 + swing * 10, -32 - up];
    return { hip: [0, -33 - up], chest: [going * 1.5 + lean * 0.55, -54 - up + nod * 0.3], head: [1 + going * 2 + lean, -72 - up + nod],
             kneeL: [swing * 8 - 5, -18 - up], kneeR: [5 - swing * 8, -18 - up], footL: [swing * 13 - 6, -Math.max(0, lift) * 8], footR: [6 - swing * 13, -Math.max(0, -lift) * 8],
             elbowL: handL[1] < -64 ? [-20, -62] : elbow(-8 + lean * 0.5, handL), elbowR: handR[1] < -64 ? [20, -62] : elbow(8 + lean * 0.5, handR), handL, handR };
  }
  const elbow = (shoulder, hand) => [(shoulder + hand[0]) / 2 / 1.12, (-51 + hand[1]) / 2 + 5];

  if (!People.hasPose("fallWalkLine")) People.addPose("fallWalkLine", inLine);

  // Draws somebody of the crowd. ahead and behind are places in the street where the right and the left hand are.
  function person(brush, who, one, t, more = {}) {
    const look = lookOf(who), size = BIG * (more.big || (look.size > 0.8 ? 0.93 : 1)), real = size * CROWD_SIZE * look.size, side = more.flip ? -1 : 1, y = one.y || 0;
    const reach = hand => hand && [(hand[0] - one.x) / real * side, (hand[1] - y) / real];
    body = { going: one.going, stride: one.stride, lean: more.lean, nod: more.nod, left: reach(more.flip ? more.ahead : more.behind), right: reach(more.flip ? more.behind : more.ahead) };
    drawPerson(brush, look, "fallWalkLine", one.x, y, t, { size, flip: more.flip });
  }

  // You, Xavier and Don Beto have a drawing of their own. t is how far the legs are.
  const puppet = (brush, who, pose, one, t, more) => drawPerson(brush, who, pose, one.x, one.y || 0, one.going > 0.12 ? one.stride / 7 : t, { size: BIG, ...more });

  // Paints something onto a person: 0, 0 is between the feet, and the head is at 2, -72.
  function onto(brush, one, who, flip, paint, big = 1) {
    const size = BIG * big * CROWD_SIZE * lookOf(who).size;
    brush.save();
    brush.translate(one.x, one.y);
    brush.scale(flip ? -size : size, size);
    brush.lineJoin = brush.lineCap = "round";
    paint(brush, -Math.abs(Math.sin(one.stride) * one.going) * 2.5);
    brush.restore();
  }


  // ============================================================
  //  THE BEATS
  // ============================================================

  // The other thumb: a tap is a jump, a flick is a twirl under your arm. Everybody copies you.
  function copyMe(room, move) {
    const { finger } = room;
    if (!finger || finger.name === "left" || finger.name === "right") return;       // that is the hand you hold
    room.my[move === "turnOut" ? "twirlAt" : "jumpAt"] = room.time;
    Sound.play("bubble");
  }

  // Your arm gets long like gum. When the line stretches, a neighbor steps out of a door and joins right there.
  function tooFast(room) {
    const my = room.my;
    if (room.time - my.gumAt < 5) return;                                   // said once is enough
    my.gumAt = room.time;
    room.say("¡Espérame!", "xavier");
    if (my.line.girl.want && !my.line.middle.want) joinFromDoor(my);
  }
  function joinFromDoor(my) {
    const { middle } = my.line, near = Object.values(DOORS).filter(x => x < my.x).pop();
    middle.home = { x: near, y: PORCH + 3 };
    middle.want = true;
  }

  // No thumb? He holds his hand up and waits. After a while he takes your sleeve, and that works too.
  function takeSleeve(room, my, dt) {
    const { first } = room.beat;
    my.free = room.finger ? 0 : my.free + dt;
    if (my.sleeve || my.free < (first && !my.touched ? FIRST_SLEEVE : SLEEVE) || first && room.beatTime < 7) return;
    my.sleeve = true;
    if (!my.toldSleeve) room.say("He's got your sleeve. That works too.");
    my.toldSleeve = true;
  }

  const comeAlong = (...names) => room => { for (const name of names) room.my.line[name].want = true; };

  // Walk to the next stop.
  function walkTo(stop, more) {
    return { hand: "walk", stop, to: partOfWay(stop), seconds: WAY / WALK_SPEED, soft: true, move: copyMe, tooFast, ...more,
             start(room) { rememberWay(stop); if (more.start) more.start(room); },
             done(room) { room.my.met = true; room.my.farthest = partOfWay(stop); if (more.done) more.done(room); } };
  }

  const STOPS_THE_BUS = "Don Beto stops the bus. You bring the line.";        // said in two beats: first you only watch him, then it is your turn
  const beats = [
    { say: "Some parents were afraid to walk to school. So neighbors walked the kids together.", look: DOORS.beto + 60, done: room => { room.my.zip = 1; } },
    { say: "The parents on the block made the list: four stoops. You do the walking.", look: DOORS.beto + 90,
      start: room => { room.my.paperOut = true; Sound.play("paper"); }, done: room => { room.my.paperOut = false; } },
    walkTo("puddle", { first: true, say: "Keep your thumb down. That's his hand!", start: room => { room.my.beto.does = "toBike"; } }),
    { hand: "tap", say: "He copies you. Try it!", wish: "Jump?",
      each: room => { room.my.jumpAt = room.time; Sound.play("jump"); }, done: overThePuddle },
    walkTo("snail", { say: "Slow is fine. Go as fast as the smallest legs." }),
    { hand: "stay", seconds: SNAIL_SECONDS, say: "Stay. He's watching the snail.", wish: "Stay?", ring: true },
    walkTo("girl", { say: "Walk to the second stoop." }),
    { slow: true, seconds: DAD.seconds, say: "He doesn't know you. He knows Don Beto.", at: "girl", look: DOORS.girl + 60, start: room => room.later(DAD.chin, chinUp), done: comeAlong("girl") },
    walkTo("dino", { say: "Walk to the third stoop." }),
    { say: "His papa is far away now. His tía walks him to the door.", at: "dino", look: DOORS.dino + 80, done: comeAlong("dino") },
    walkTo("leaves", { say: "Walk to the fourth stoop." }),
    { hand: "tap", wish: "Jump?",                                          // a pile of leaves, in the middle of the way. Three kids behind you want this very much
      each: room => { room.my.jumpAt = room.time; Sound.play("jump"); }, done: overTheLeaves },
    walkTo("fourth", { say: "Walk to the fourth stoop.", done: comeAlong("fourth") }),
    walkTo("curb", { say: "Now you're a line! More neighbors every morning.", corner: true, done: comeAlong("middle", "back") }),
    { slow: true, seconds: 3.6, say: STOPS_THE_BUS, at: "curb", look: AVENUE + 60, far: true, start: room => { room.my.beto.does = "stop"; }, done: betoFirst },
    { hand: "tap", say: STOPS_THE_BUS, at: "curb", look: AVENUE + 60, far: true, each: wave },
    walkTo("school", { say: "Walk the line across.", fastest: 0.85, far: true }),
    { slow: true, seconds: 5.4, at: "school", start: goIn, done: everybodyIn },
    { say: "Everybody got to school. Every one.", at: "school" },
    { hand: "tap", who: "xavier", say: "¿Mañana?", at: "school", start: room => { room.my.asks = true; }, each: wave },
    { say: "Mañana.", at: "school", done: room => { room.my.byeAt = room.my.byeAt || room.time; } },
    { slow: true, seconds: 7, at: "school", start: walkHome, done: () => rememberWay("") }
  ];

  // ---------- your place on the way ----------
  // This is a long walk. Did you stop in the middle of it? Then it goes on where you were, and not at the first stoop.

  // COMES: who holds a hand when you set off to this stop, from the front to the back. BEHIND_YOU: how far behind you they walk.
  const COMES = { snail: [], girl: [], dino: ["girl"], leaves: ["dino", "girl"], fourth: ["dino", "girl"], curb: ["dino", "girl", "fourth"], school: ["dino", "girl", "middle", "fourth", "back"] };
  const BEHIND_YOU = [126, 176, 236, 304, 372];
  const firstTime = () => { const now = Story.isOn() && Story.now(); return Boolean(now) && now.lamp === "fall" && !Story.isLit("fall"); };

  function rememberWay(stop) {
    if (!firstTime() || (boxes.fall.walk || "") === stop) return;
    boxes.fall.walk = stop;
    keepBox("fall");
  }

  // Puts you and everybody who walks with you where you were, and starts with that beat.
  function goOnFrom(room, my, stop) {
    const names = Object.keys(STOPS), before = names[names.indexOf(stop) - 1], farther = where => names.indexOf(stop) > names.indexOf(where);
    my.farthest = room.walked = partOfWay(before);
    Object.assign(my, { from: stop, met: true, touched: true, zip: 1, over: true, leap: 1 });
    if (farther("leaves")) Object.assign(my, { leavesAt: -9, leafLeap: 1 });
    my.x = START + my.farthest * WAY + my.leap * LEAP + my.leafLeap * LEAF_LEAP;
    COMES[stop].forEach((name, i) => Object.assign(my.line[name], { x: my.x - BEHIND_YOU[i], y: 0, want: true, join: 1 }));
    my.line.xavier.x = my.x - 76;
    my.gray = GRAY * (1 - COMES[stop].length / 5);
    if (stop === "school") Object.assign(my, { cars: 1, beto: { ...my.beto, x: AVENUE + 128, y: -14, does: "stop", isThere: true } });
    else my.beto = { ...my.beto, x: my.x - 160, y: 150, does: "ride" };
    room.idle = 0;
    room.beatNow = beats.findIndex(beat => beat.stop === stop) - 1;
  }

  function overThePuddle(room) {
    if (room.time - room.my.jumpAt > 1) room.my.jumpAt = room.time;        // nobody touched? Then you jump together now
    room.my.over = true;
  }

  function overTheLeaves(room) {
    if (room.time - room.my.jumpAt > 1) room.my.jumpAt = room.time;
    room.my.leavesAt = room.time;
    Sound.play("paper");                                                   // they rustle
  }

  // Don Beto lifts his chin. That is all he has to say.
  function chinUp(room) { room.my.chinAt = room.time; Sound.play("bikeRing"); }

  // Nobody walks into the street before a grown-up stands in it. He is there already. This is only to be sure.
  function betoFirst(room) { const { beto } = room.my; Object.assign(beto, { x: Math.max(beto.x, AVENUE + 92), y: -14, isThere: true }); }

  function wave(room) { room.my.waveAt = room.time; Sound.play("chime"); }

  // One after the other, and a high five for each. Xavier is the last one.
  function goIn(room) {
    ["dino", "girl", "fourth", "xavier"].forEach((name, i) => { room.my.line[name].goAt = room.time + 0.7 + i * 0.95; });
    for (const [name, x] of [["middle", SCHOOL_DOOR - 88], ["back", SCHOOL_DOOR - 178]]) if (room.my.line[name].x < AVENUE + 700) Object.assign(room.my.line[name], { x, y: 0, want: true, join: 1 });      // nobody is left behind
    room.laterInRoom(0.1, () => room.say("¡Buenos días!", { name: "", ...onGlass(room, SCHOOL_DOOR + 66, -168) }));
  }
  // The street is quiet. The grown-ups wait for you, and you walk back together.
  function walkHome(room) {
    room.my.byeAt = room.my.byeAt || room.time;
    room.my.homeAt = room.time;
  }
  function everybodyIn(room) {
    for (const name of ["dino", "girl", "fourth", "xavier"]) {
      const one = room.my.line[name];
      Object.assign(one, { from: one.gone ? one.from : SCHOOL_DOOR + 60, goAt: Math.min(one.goAt, room.time), gone: Math.max(one.gone, name === "xavier" ? AT_DOOR + 0.12 : 1) });
    }
  }

  function start(room) {
    for (const name of ["beto", "xavier"]) Cartoons.puppet(name);           // their pictures are painted now, not while you walk
    const my = { x: START, over: false, leap: 0, leavesAt: 0, leafLeap: 0, stride: 0, going: 0, line: homes(), beto: { x: DOORS.beto - 22, y: -70, stride: 0, going: 0, does: "sit" },
             zip: 0, paper: 0, paperOut: false, met: false, held: 0, sleeve: false, keys: false, gumAt: -9, stretch: 0,
             jumpAt: -9, twirlAt: -9, waveAt: -9, chinAt: -9, free: 0, touched: false, learned: false, asks: false, homeAt: 0, byeAt: 0, cars: 0, gray: GRAY, nudge: 0, farthest: 0, ahead: 0, eye: null };
    if (firstTime() && Object.keys(COMES).includes(boxes.fall.walk)) goOnFrom(room, my, boxes.fall.walk);
    return my;
  }


  // ============================================================
  //  WHAT MOVES BY ITSELF
  // ============================================================

  const toward = (now, goal, most) => now + Math.max(-most, Math.min(most, goal - now));
  const ease = part => part * part * (3 - 2 * part);
  const between = (from, to, part) => from + (to - from) * part;

  function step(room, dt) {
    const my = room.my;
    if (room.beat.hand === "walk") { takeSleeve(room, my, dt); holdTogether(room, my, dt); } else my.free = 0;
    moveYou(room, my, dt);
    moveLine(room, my, dt);
    moveBeto(room, my, dt);
    if (room.beat.corner || room.beat.far || room.beat.at) my.cars += ((my.beto.isThere ? 1 : 0.5) - my.cars) * Math.min(1, dt * (my.beto.isThere ? 2.2 : 0.5));
    my.zip = toward(my.zip, (room.time > 1 || room.beatNow > 0) && my.line.xavier.gone <= AT_DOOR ? 1 : 0, dt / 2.4);        // inside it is warm. So you see him smile
    my.paper = toward(my.paper, my.paperOut ? 1 : 0, dt * 2.2);
    const many = LINE.filter(name => my.line[name].want).length;
    my.gray = toward(my.gray, GRAY * (1 - (many - 1) / 5), dt * 0.03);
    moveEye(room, my, dt);
  }

  // The legs move as fast as the street goes by, so nobody slides.
  function legs(one, was, dt, size = 1) {
    const speed = (one.x - was) / dt;
    one.stride += speed * dt * 0.062 / size;
    one.going = toward(one.going, Math.min(1, Math.abs(speed) / 70), dt * 6);
  }

  // Nobody walks alone here: without a hand or a sleeve you both stand still. And a line of kids never walks backwards.
  // A thumb that only rests, only taps, or slides to the left walks too: with small steps.
  function holdTogether(room, my, dt) {
    const { finger, beat } = room, was = my.farthest;
    if (finger) my.touched = true;
    if (finger && (finger.name === "right" || (finger.x - finger.startX) * view.scale > 30)) my.learned = true;      // now you know how it works
    my.nudge = finger ? 0.8 : Math.max(0, my.nudge - dt);
    let now = Math.max(was, room.walked);
    if (!my.nudge && !my.sleeve) now = was;
    else if (my.nudge && room.speed < 0.05) now = was + dt / beat.seconds * SMALL_STEPS;
    my.farthest = Math.min(beat.to, now);
    room.walked = my.farthest + (now < beat.to ? 0 : 0.01);                // there! A bit farther, so a thumb that slides left arrives, too
  }

  function moveYou(room, my, dt) {
    const { finger } = room, was = my.x, walking = room.beat.hand === "walk";
    if (finger) { my.sleeve = false; my.keys = Boolean(finger.name); }
    if (walking && (finger || my.sleeve)) my.met = true;
    const hand = my.met && (!walking || finger || my.sleeve || my.keys);
    my.held = toward(my.held, hand ? 1 : 0, dt * 6);
    my.leap = toward(my.leap, my.over ? 1 : 0, dt / 0.55);
    my.leafLeap = toward(my.leafLeap, my.leavesAt ? 1 : 0, dt / 0.55);
    if (!walking) my.farthest = Math.max(my.farthest, room.walked);
    my.x = START + my.farthest * WAY + ease(my.leap) * LEAP + ease(my.leafLeap) * LEAF_LEAP - (my.homeAt ? Math.max(0, room.time - my.homeAt - 1) * 58 : 0);
    const foot = Math.floor(my.stride / Math.PI);
    legs(my, was, dt);
    if (my.going > 0.5 && Math.floor(my.stride / Math.PI) !== foot) Sound.play("step");
    if (my.leap > 0 && my.leap < 1 || my.leafLeap > 0 && my.leafLeap < 1) my.going = 0;                          // no steps in the air
    const far = walking && finger && !finger.name ? (Math.abs(finger.x - finger.startX) * view.scale - 95) / 30 : 0;      // rooms.js calls tooFast at 120
    my.stretch = toward(my.stretch, Math.max(0, Math.min(1, far)), dt * 3);
  }

  function moveLine(room, my, dt) {
    let front = my.x, grown = true;
    for (const name of LINE) {
      const one = my.line[name], was = one.x, gap = name === "xavier" ? 76 + my.stretch * 74 : grown || GROWN_UPS[name] ? 66 : 50;
      if (one.goAt && room.time >= one.goAt) { goThroughDoor(room, name, one, dt); front -= gap; }      // the others keep their places
      else if (one.want && my.homeAt) { one.x = Math.min(one.x, my.x - (name === "middle" ? 112 : 184)); one.y = 0; }
      else if (one.want && room.beat.at === "school" && GROWN_UPS[name] && room.beatTime > 0.1) one.x = toward(one.x, SCHOOL_DOOR - (name === "middle" ? 92 : 178), dt * 110);      // a step back, so the door is free
      else if (one.want) front = followSlot(one, front, gap, dt);
      if (one.want) grown = Boolean(GROWN_UPS[name]);
      legs(one, was, dt, lookOf(name).size);
    }
    const { girl, dino, middle, back } = my.line, { at } = room.beat;
    if (at === "girl" && room.beatTime > DAD.opens) girl.want = true;      // her dad looked at Don Beto, and let go
    if (at === "dino" && room.beatTime > 2.6) dino.want = true;
    if (my.x > GATE + 230) back.want = true;
    if (my.x > SHOP_DOOR - 160) middle.want = true;
  }

  // Everybody has a place behind the one in front. Gives back where the next one looks.
  function followSlot(one, front, gap, dt) {
    one.join = toward(one.join, 1, dt / COME_ALONG);
    const slot = front - gap * ease(one.join);
    if (one.join < 1) { downTheSteps(one, slot); return slot; }
    one.x = Math.abs(slot - one.x) > 500 ? slot : one.x + (slot - one.x) * Math.min(1, dt * 10);
    one.y = 0;
    return one.x;
  }

  function downTheSteps(one, slot) {
    const down = Math.min(1, one.join / 0.45), over = ease(Math.max(0, (one.join - 0.3) / 0.7));
    one.x = between(one.home.x, slot, over);
    one.y = one.home.y * (1 - down) - Math.abs(Math.sin(down * Math.PI * 3)) * (one.home.y < -50 ? 6 : 0);
  }

  // To the door, a high five, and into the hall. Nobody fades away in this story: you see everybody walk in.
  function goThroughDoor(room, name, one, dt) {
    if (!one.gone) one.from = one.x;
    const was = one.gone, x = one.x, last = name === "xavier" && !room.my.byeAt ? AT_DOOR + 0.12 : 1;      // Xavier turns around in the door
    one.gone = toward(one.gone, last, dt / 2.1);
    if (was < AT_DOOR && one.gone >= AT_DOOR) { room.my.fiveAt = room.time; Sound.play("pop"); }
    const there = ease(Math.min(1, one.gone / AT_DOOR)), inside = ease(Math.max(0, (one.gone - AT_DOOR - 0.12) / (0.88 - AT_DOOR)));
    one.x = between(one.from, SCHOOL_DOOR + 6, there) - inside * 118;
    one.y = between(0, -22, Math.max(0, there * 2 - 1));
    one.turned = one.x < x - 0.05;
  }

  // He rolls along on the other side of the street, and leaves his bike at the shop.
  // At the big street he goes first. Always.
  function moveBeto(room, my, dt) {
    const { beto } = my, was = beto.x, goal = betoGoal(room, my, beto);
    if (goal.fast && Math.abs(goal.x - beto.x) > 900) Object.assign(beto, { x: goal.x - 260, y: goal.y });
    const far = Math.hypot(goal.x - beto.x, goal.y - beto.y), part = far ? Math.min(1, goal.fast * dt / far) : 0;
    beto.x += (goal.x - beto.x) * part;
    beto.y += (goal.y - beto.y) * part;
    legs(beto, was, dt);
    if (goal.then && part === 1) beto.does = goal.then;
    if (beto.does === "stop" && beto.x > AVENUE + 90) beto.isThere = true;
  }

  function betoGoal(room, my, beto) {
    const { upright } = room.box, tail = tailOf(my), nearGirl = room.beat.at === "girl" || room.beat.stop === "girl" && my.x > STOPS.girl - 120;
    if (beto.does === "toBike") return { x: DOORS.beto - 152, y: -4, fast: 260, then: "ride" };
    if (beto.does === "ride" && my.x > GATE + 240) return { x: BIKE_STAND, y: -14, fast: 330, then: "wait" };
    if (beto.does === "ride") {                                            // never so far away that no grown-up is in the picture
      const x = nearGirl ? DOORS.girl - (upright ? 112 : 190) : upright ? my.x - 140 : tail - 128;
      return { x, y: my.lane || 150, fast: Math.max(60, Math.min(360, Math.hypot(x - beto.x, (my.lane || 150) - beto.y) * 3)) };
    }
    if (beto.does === "wait") return my.x > SHOP_DOOR - 260 ? { x: AVENUE - 22, y: -14, fast: 170 } : { x: beto.x, y: -14, fast: 1 };
    if (beto.does === "stop" && my.homeAt) return { x: beto.x < AVENUE + 700 ? my.x - 262 : Math.min(beto.x, my.x - 262), y: 0, fast: 130 };
    if (beto.does === "stop") return tail > AVENUE + AVENUE_WIDE ? { x: SCHOOL_DOOR - 240, y: 0, fast: 160 } : { x: AVENUE + 128, y: -14, fast: 190 };
    return { ...beto, fast: 0 };
  }
  const tailOf = my => LINE.reduce((last, name) => my.line[name].join > 0 && !my.line[name].gone ? Math.min(last, my.line[name].x) : last, my.x);

  // Where we look, and from how close. Everybody in the line stays in the picture.
  function moveEye(room, my, dt) {
    const { upright } = room.box, goal = upright ? eyeUpright(room, my) : eyeSideways(room, my);
    if (room.beat.at === "girl" && !calmMotion) Object.assign(goal, eyeOnDad(room, upright));
    if (!my.eye || Math.abs(my.eye.x - goal.x) > 700) my.eye = goal;
    const part = Math.min(1, dt * 2.4);
    my.eye.x += (goal.x - my.eye.x) * part;
    my.eye.y += (goal.y - my.eye.y) * part * 0.6;
    my.eye.zoom += (goal.zoom - my.eye.zoom) * part * 0.6;
  }

  const lookAt = (room, my) => my.beto.does === "toBike" ? DOORS.beto + 40 : room.beat.look;      // wait until he has his bike

  function eyeSideways(room, my) {
    const x = (my.x + tailOf(my)) / 2 + 150, look = lookAt(room, my) || room.beat.at === "school" && !my.homeAt && SCHOOL_DOOR + 40;
    return { x: look ? (look + x) / 2 : x, y: 0, zoom: 0.84 };
  }

  // On an upright phone Don Beto rides in the lower half. When he has parked his bike, the street gets smaller, so nobody looks at an empty road.
  function eyeUpright(room, my) {
    const { beat } = room, { does } = my.beto, tail = tailOf(my), school = beat.at === "school", parked = does === "wait" || does === "stop" || my.x > GATE + 240;
    const zoom = calmMotion ? 0.92 : beat.far ? 0.8 : school ? 1.05 : 1.2 - Math.min(0.24, (my.x - tail) / 1500);
    const x = lookAt(room, my) || (school && !my.homeAt ? SCHOOL_DOOR : (my.x + tail) / 2 + 46);
    return { x, y: parked ? -128 / zoom : 0, zoom };
  }

  // First the door. Then across the street. Then the door again, and her hand is free.
  function eyeOnDad(room, upright) {
    const over = room.beatTime > DAD.beto && room.beatTime < DAD.nods;
    if (!upright) return { x: DOORS.girl + (over ? -30 : 84), y: over ? 14 : 0, zoom: 1.04 };
    return over ? { x: DOORS.girl + 20, y: 54, zoom: 1.46 } : { x: DOORS.girl + 72, y: 0, zoom: 1.36 };
  }


  // ============================================================
  //  THE PICTURE
  // ============================================================

  const floorOf = box => box.bottom - (box.upright ? 330 : 132);
  const onGlass = (room, x, y) => ({ x: room.box.middle + (x - room.my.eye.x) * room.my.eye.zoom, y: floorOf(room.box) + (y - room.my.eye.y) * room.my.eye.zoom });

  function draw(brush, room, t) {
    const { my } = room, floor = floorOf(room.box);
    if (!my.eye) moveEye(room, my, 0.01);
    const { eye } = my;
    my.lane = (room.box.bottom - floor - (room.box.upright ? 30 : 6)) / eye.zoom;
    my.left = eye.x - room.box.wide / eye.zoom / 2;
    my.right = eye.x + room.box.wide / eye.zoom / 2;
    room.painted(brush, "fallWalk morning", paintMorning);
    brush.save();
    brush.translate(room.box.middle, floor);
    brush.scale(eye.zoom, eye.zoom);
    brush.translate(-eye.x, -eye.y);
    brush.lineJoin = brush.lineCap = "round";
    paintAhead(room);
    drawBlock(brush, room);
    drawAtDoors(brush, room, my, t);
    box(brush, my.left - 4, -900, my.right - my.left + 8, 1500, "rgba(92, 92, 118, " + my.gray * 0.72 + ")");
    if (my.right > AVENUE) drawCars(brush, room, my, t);
    drawThings(brush, room, my, t);
    const inFront = my.beto.y > 0 || my.beto.does === "sit";              // so you see his hand on the zipper
    if (!inFront) drawBeto(brush, room, my, t);
    drawLine(brush, room, my, t);
    if (inFront) drawBeto(brush, room, my, t);
    brush.restore();
    drawBubbles(brush, room, my, t);
    if (my.paper > 0) drawList(brush, room, my);
    showHow(brush, room, my);
  }

  // The first try waits for you: a see-through thumb goes down, slides to the right and stays there. You see it again when you come back after a break.
  function showHow(brush, room, my) {
    const { finger, beat, box: { middle, right, bottom, upright } } = room, rests = finger && room.time - finger.since > 2.5;
    if (!beat.first && (!my.from || beat.stop !== my.from) || my.learned || my.sleeve || room.beatTime < 1.2 || finger && !rests) return;
    const pixel = 1 / view.scale, now = (room.beatTime - 1.2) % 3.2, x = upright ? middle + 10 : right - 210 * pixel, y = bottom - (upright ? 110 : 80) * pixel;
    brush.save();
    brush.globalAlpha = 0.85;
    if (room.byKeys) drawKeys(brush, ["right"], now > 0.5 && now < 2.6 ? ["right"] : [], x, y);
    else drawThumb(brush, at => ({ x: 52 * ease(Math.max(0, Math.min(1, (at - 1) / 0.7))), y: 0, down: at > 0.4 && at < 2.8 }), now, x, y, Math.max(1.5, 1.7 * pixel));
    brush.restore();
  }

  // ---------- the line of people ----------

  const hopOf = (room, later) => {
    const part = (room.time - room.my.jumpAt - later * ONE_LATER) / 0.55;
    return part > 0 && part < 1 ? Math.sin(part * Math.PI) * HOP : 0;
  };
  function crackHop(x) {
    const near = CRACKS.reduce((best, crack) => Math.min(best, Math.abs(crack - x)), 99);
    return near < 24 ? Math.cos(near / 24 * Math.PI / 2) * CRACK_HOP : 0;
  }

  function drawLine(brush, room, my, t) {
    const waving = room.time - my.waveAt < 1.7 && room.time >= my.waveAt, you = { x: my.x, y: -hopOf(room, 0), going: my.going }, list = [];
    LINE.forEach((name, i) => {
      const one = my.line[name];
      one.y = one.join < 1 || one.gone ? one.y : -Math.max(hopOf(room, i + 1), name === "xavier" ? crackHop(one.x) : 0);
      if (!one.gone) one.turned = Boolean(my.homeAt && one.going > 0.3);
      list.push({ name, i, one });
    });
    const inLine = list.filter(({ one }) => one.join > 0.86 && !one.gone);
    holdHands(room, my, you, inLine, waving, t);
    for (const { one } of list) if (!one.gone && one.y > -40) shadow(brush, one.x, 1);
    shadow(brush, you.x, 1.2);
    const seen = [...list].reverse().sort((a, b) => (b.one.gone > 0) - (a.one.gone > 0)).filter(({ one }) => one.x > my.left - 60 && one.x < my.right + 60);
    const last = seen.filter(({ name, one }) => name === "xavier" && !one.gone);                            // in front of you. So no ponytail hides his face
    if (last.length) bigPack(brush, last[0].one, facesBack(room, my, last[0].one));                        // behind everybody
    for (const { name, i, one } of seen) if (!last.length || name !== "xavier") drawOne(brush, room, my, name, i, one, waving, t);
    drawYou(brush, room, my, you, waving, t);
    for (const { name, i, one } of last) drawOne(brush, room, my, name, i, one, waving, t);
  }

  // Two people, one hand. Every pair meets in the middle, and the small one reaches up.
  function holdHands(room, my, you, inLine, waving, t) {
    let front = { x: you.x, y: you.y, grown: true };
    for (const name of LINE) my.line[name].ahead = my.line[name].behind = null;      // everybody, also who walks to the teacher now: nobody keeps an old hand
    for (const { name, i, one } of inLine) {
      const grown = Boolean(GROWN_UPS[name]);
      let hand = name === "xavier" ? yourHand(you) : front.one === my.line.xavier ? xaviersBack(front.one)
        : { x: front.x - (front.x - one.x) * (front.grown === grown ? 0.5 : front.grown ? 0.62 : 0.38), y: (front.grown || grown ? -62 : -46) + (front.y + one.y) / 2 };
      if (name === "xavier" && my.sleeve) hand = { x: you.x - 20, y: you.y - 60 };
      const letGo = waving && i % 2 === 1 || my.homeAt || name !== "xavier" && Math.abs(front.x - one.x) > 86;                     // for one wave every kid has one hand free, and one hand held
      if (name === "xavier" && my.held < 0.5) hand = { x: one.x + 20, y: one.y - 104 + Math.sin(t * 3) * 3 };          // no hand? He holds his up and waits
      if (!letGo) { one.ahead = [hand.x, hand.y]; if (front.one) front.one.behind = one.ahead; }
      front = { x: one.x, y: one.y, grown, one };
    }
  }

  const yourHand = you => handSpot("you", you.going > 0.12 ? "walkHand" : "holdHand", you.x, you.y, { size: BIG, reach: -1 });
  // Xavier is held on both sides. His other hand reaches back, a bit lower, and swings a little.
  const xaviersBack = one => ({ x: one.x - 27 - Math.sin(one.stride) * 3 * one.going, y: one.y - 40 });

  const waveHand = (one, side, t) => { const size = BIG; return [one.x + side * (25 + Math.sin(t * 11) * 6) * size * one.tall, one.y - 96 * size * one.tall]; };

  function drawOne(brush, room, my, name, i, one, waving, t) {
    if (one.gone >= 1) return;                                             // in the classroom now
    const twirl = (room.time - my.twirlAt - i * ONE_LATER) / 0.7;
    brush.save();
    if (one.gone > AT_DOOR) { brush.beginPath(); brush.rect(SCHOOL_DOOR - 63, -400, 400, 500); brush.clip(); }       // behind the left side of the door
    one.back = false;
    if (twirl > 0 && twirl < 1 && !GROWN_UPS[name]) {                      // once around, with a small hop
      const thin = 0.8 + 0.2 * Math.abs(Math.cos(twirl * Math.PI * 2));
      one.back = twirl > 0.25 && twirl < 0.75;
      brush.translate(one.x, -Math.sin(twirl * Math.PI) * 13);
      brush.scale(thin, 1);
      brush.translate(-one.x, 0);
    }
    if (name === "xavier") drawXavier(brush, room, my, one, waving, t); else drawWalker(brush, room, my, name, one, waving, t);
    brush.restore();
    if (my.homeAt && name === "middle") sweetBread(brush, one.x + 46, -84);
  }

  const highFive = one => one.gone > AT_DOOR - 0.12 && one.gone < AT_DOOR + 0.1 ? [SCHOOL_DOOR + 41, -100] : null;

  // Don Beto zips him up, or the snail is on that side, or he goes round and round.
  const facesBack = (room, my, one) => (room.beatNow < 2 || Boolean(room.beat.ring) || Boolean(one.turned)) !== Boolean(one.back);

  function drawXavier(brush, room, my, one, waving, t) {
    const five = highFive(one), first = room.beatNow < 2, atDoor = one.gone > AT_DOOR + 0.1 && !my.byeAt, waves = atDoor && my.asks || waving && !one.gone;
    const flip = !five && !atDoor && facesBack(room, my, one);
    const hand = five || !first && !waves && !one.gone && one.ahead, pose = waves ? "wave" : one.going > 0.12 ? hand ? "walkHand" : "walk" : hand ? "holdHand" : "stand";
    if (one.gone) bigPack(brush, one, flip);
    puppet(brush, "xavier", pose, one, t, { flip, hand: hand ? { x: hand[0], y: hand[1] } : undefined, otherHand: hand && !five && one.behind ? { x: one.behind[0], y: one.behind[1] } : undefined });
    collar(brush, one, flip, my.zip);
  }

  function drawWalker(brush, room, my, name, one, waving, t) {
    let { ahead, behind } = one;
    const kid = !GROWN_UPS[name], five = highFive(one), flip = !five && one.turned !== one.back;
    one.tall = lookOf(name).size;
    if (waving && !one.gone && !ahead) ahead = waveHand(one, 1, t);
    else if (waving && !one.gone && kid && !behind) behind = waveHand(one, -1, t);
    if (five) ahead = five;
    if (my.homeAt && name === "middle") { behind = null; ahead = [one.x + 44, -84]; }
    if (name === "girl" && !one.want) behind = [DOORS.girl + 8, PORCH - 46];
    if (kid) onto(brush, one, name, flip, (pen, up) => smallPack(pen, up, PACKS[name]));
    person(brush, name, one, t, { ahead, behind, flip });
  }

  function drawYou(brush, room, my, you, waving, t) {
    const walks = my.going > 0.12, hand = my.met && room.beat.at !== "school", flip = Boolean(my.homeAt && room.time > my.homeAt + 1);
    const pose = waving ? "wave" : walks ? hand ? "walkHand" : "walk" : hand ? "holdHand" : "stand";
    puppet(brush, "you", pose, { ...you, stride: my.stride }, t, { flip, reach: hand ? -1 : 1, whistle: true });       // the whistle from last night
  }

  function shadow(brush, x, size) {                                        // the sun is low on the left
    brush.fillStyle = SHADE;
    brush.beginPath();
    oval(brush, x + 22 * size, 3, 46 * size, 7 * size);
    brush.fill();
  }

  // ---------- what they wear and carry ----------

  function smallPack(pen, up, color) {
    inked(pen, () => roundBox(pen, -27, -62 + up, 26, 36, 9), color, 3.2, INK);
    inked(pen, () => roundBox(pen, -25, -43 + up, 17, 14, 5), lighter(color, 0.3), 2.2, INK);
  }

  // A backpack bigger than he is. The small one of his drawing is its front pocket now.
  function bigPack(brush, one, flip) {
    const blue = "#2f9fc4";
    brush.save();
    brush.translate(one.x, one.y - Math.abs(Math.cos(one.stride)) * 2.3 * one.going);
    if (flip) brush.scale(-1, 1);
    inked(brush, () => polygon(brush, [-19, -108, -12, -146, -5, -144, -10, -106]), "#ffd23f", 3.4, INK);                    // a ruler
    for (let i = 0; i < 4; i++) line(brush, -16.5 + i * 1.6, -114 - i * 8, -12 + i * 1.6, -113 - i * 8, 1.8, INK);
    inkedLine(brush, -36, -104, -42, -136, 6, "#e8705a");                                                                      // and a pencil
    inked(brush, () => roundBox(brush, -55, -116, 52, 106, 17), blue, 4.2, INK);
    box(brush, -48, -98, 6, 74, "rgba(255, 255, 255, 0.28)");
    inked(brush, () => { brush.moveTo(-57, -84); brush.lineTo(-57, -102); brush.quadraticCurveTo(-55, -119, -38, -119); brush.lineTo(-20, -119); brush.quadraticCurveTo(-2, -119, -1, -102); brush.lineTo(-1, -84); brush.quadraticCurveTo(-29, -72, -57, -84); brush.closePath(); }, lighter(blue, 0.25), 4, INK);
    inked(brush, () => roundBox(brush, -34, -86, 10, 16, 4), "#ffd23f", 2.8, INK);
    brush.restore();
  }

  // The collar of his jacket, zipped up to his nose. Don Beto does not take chances.
  function collar(brush, one, flip, zip) {
    if (zip < 0.05) return;
    const page = BIG * HERO_SIZE * 50 / PAGE, top = 206 - zip * 98, orange = "#f7a06c";
    brush.save();
    brush.translate(one.x, one.y - Math.abs(Math.cos(one.stride)) * 9 * page * one.going);
    brush.scale(flip ? -page : page, page);
    brush.translate(-200, -PAGE_FLOOR);
    inked(brush, () => {
      brush.moveTo(130, top);
      brush.quadraticCurveTo(206, top + 24, 276, top);
      brush.quadraticCurveTo(284, (top + 220) / 2, 258, 216);
      brush.quadraticCurveTo(204, 236, 150, 216);
      brush.quadraticCurveTo(122, (top + 220) / 2, 130, top);
      brush.closePath();
    }, orange, 11, INK);
    if (zip > 0.5) { brush.beginPath(); brush.moveTo(138, top + 56); brush.quadraticCurveTo(206, top + 78, 268, top + 56); brush.lineWidth = 5; brush.strokeStyle = "#d9743a"; brush.stroke(); }
    line(brush, 220, 222, 222, top + 20, 7, "#ffe08a");
    inked(brush, () => roundBox(brush, 215, top + 18, 14, 20, 6), "#ffd23f", 5, INK);
    brush.restore();
  }

  function sweetBread(brush, x, y) {
    for (const [dx, dy, color] of [[-9, -18, "#f7c9d4"], [9, -20, "#fff0c9"], [0, -27, "#e9b27a"]]) {
      inked(brush, () => { brush.arc(x + dx, y + dy, 12, Math.PI, 0); brush.closePath(); }, color, 3, INK);
      for (const turn of [-0.7, 0, 0.7]) line(brush, x + dx, y + dy - 1, x + dx + Math.sin(turn) * 10, y + dy - Math.cos(turn) * 10, 1.6, "rgba(120, 66, 60, 0.6)");
    }
    inked(brush, () => polygon(brush, [x - 22, y - 20, x - 12, y - 15, x - 3, y - 20, x + 8, y - 15, x + 22, y - 20, x + 19, y + 20, x - 19, y + 20]), "#d9a066", 3.4, INK);
    line(brush, x - 13, y - 8, x - 12, y + 14, 3, "#c08647");
  }

  // ---------- Don Beto ----------

  function drawBeto(brush, room, my, t) {
    const { beto, line: { xavier } } = my, { at } = room.beat, does = beto.does, legs = beto.stride / 6;
    if (does === "wait" || does === "stop") { if (my.left < BIKE_STAND + 100) bike(brush, BIKE_STAND, -10); }
    if (does === "sit" || does === "toBike") bike(brush, DOORS.beto - 152, -4);
    if (does === "sit") {                                                  // he zips the jacket. Then he shows you the list
      const zipping = my.zip < 1 && room.beatNow === 0, hand = zipping ? { x: xavier.x - 18, y: -82 - my.zip * 14 } : my.paperOut ? { x: beto.x + 54, y: -168 } : undefined;
      return puppet(brush, "beto", "swing", beto, 0.2, { hand });
    }
    shadow(brush, beto.x, does === "ride" ? 1.5 : 1.1);
    if (does === "ride") {
      const chin = room.time - my.chinAt, up = chin > 0 && chin < 1.3;
      drawPerson(brush, "beto", "rideBike", beto.x, beto.y - (up ? Math.sin(chin / 1.3 * Math.PI) * 5 : 0), legs, { size: BIG, bike: BIKE, face: up ? "up" : undefined });
      if (chin > 0 && chin < 0.9) ringing(brush, beto.x + 56, beto.y - 78, chin);
      return;
    }
    const inStreet = beto.x > AVENUE + 30 && beto.x < AVENUE + AVENUE_WIDE, waving = at === "school" && room.time - my.waveAt < 1.7;
    puppet(brush, "beto", waving ? "wave" : beto.going > 0.12 ? "walk" : "stand", beto, t, { flip: does === "toBike" || Boolean(my.homeAt && beto.going > 0.3), hand: inStreet ? { x: beto.x + 26, y: beto.y - 170 } : undefined });
  }

  // Ring, ring! Small lines around the bell on the handlebar.
  function ringing(brush, x, y, since) {
    for (let i = 0; i < 5; i++) {
      const turn = -2.7 + i * 0.62, near = 15 + (since * 5 % 1) * 6, far = near + 12;
      for (const [wide, color] of [[8, INK], [4, "#ffd23f"]]) line(brush, x + Math.cos(turn) * near, y + Math.sin(turn) * near, x + Math.cos(turn) * far, y + Math.sin(turn) * far, wide, color);
    }
  }

  // His own bike, when he is not on it.
  function bike(brush, x, y) {
    const page = BIG * HERO_SIZE * 82 / PAGE;
    brush.save();
    brush.translate(x, y);
    brush.scale(page, page);
    brush.translate(-200, -PAGE_FLOOR - 96);
    for (const near of [false, true]) drawBike(brush, 0.6, BIKE, near);
    brush.restore();
  }

  // ---------- the people in the doors and windows ----------

  function drawAtDoors(brush, room, my, t) {
    const near = (x, reach = 160) => x > my.left - reach && x < my.right + reach, { at } = room.beat, { girl, dino } = my.line, time = at ? room.beatTime : 0;
    const still = (x, y) => ({ x, y, going: 0, stride: 0 });
    if (near(DOORS.girl)) {
      const one = still(DOORS.girl - 14, PORCH - 2), acts = dadNow(at === "girl" ? time : 0);
      person(brush, "dad", one, t, { big: 0.9, ...acts, ahead: !girl.want ? [DOORS.girl + 8, PORCH - 42] : girl.join > 0.25 ? [DOORS.girl + 22, PORCH - 128 + Math.sin(t * 6) * 5] : [DOORS.girl + 24, PORCH - 66] });
    }
    if (near(DOORS.dino)) person(brush, "tia", still(DOORS.dino - 14, PORCH - 2), t, { big: 0.9, ahead: dino.want ? [DOORS.dino - 10, PORCH - 74] : [DOORS.dino + 16, PORCH - 50] });
    if (near(DOORS.fourth - 100)) atWindow(brush, GRANDPA, DOORS.fourth - 103, -234, 62, 100, t);
    if (my.right > SCHOOL_DOOR - 100) drawTeacher(brush, room, my, t, still);
  }

  // He leans over to see who you are. He looks across the street. Don Beto lifts his chin, he nods, and his hand opens.
  function dadNow(time) {
    const soft = (from, to) => ease(Math.max(0, Math.min(1, (time - from) / 0.45))) - ease(Math.max(0, Math.min(1, (time - to) / 0.45)));
    const you = soft(DAD.you, DAD.beto - 0.4), over = soft(DAD.beto, DAD.opens), nod = time > DAD.nods && time < DAD.opens ? Math.abs(Math.sin((time - DAD.nods) / (DAD.opens - DAD.nods) * Math.PI * 2)) : 0;
    return { flip: time > DAD.beto && time < DAD.opens + 0.2, lean: you * 15 + over * 12, nod: you * 5 + over * 4 + nod * 6 };
  }

  function atWindow(brush, who, x, top, wide, tall, t) {
    brush.save();
    brush.beginPath();
    brush.rect(x - wide / 2, top, wide, tall);
    brush.clip();
    person(brush, who, { x: x - 4, y: top + 146 }, t, { ahead: [x + 20, top + 26 + Math.sin(t * 5) * 5] });
    brush.restore();
  }

  function drawTeacher(brush, room, my, t, still) {
    const five = my.fiveAt && room.time - my.fiveAt < 0.3, soon = LINE.some(name => my.line[name].gone > AT_DOOR - 0.15 && my.line[name].gone < AT_DOOR + 0.1);
    const in3 = ["dino", "girl", "fourth"].filter(name => my.line[name].gone >= 1);
    in3.forEach((name, i) => faceAtGlass(brush, name, SCHOOL_DOOR - 238 + i * 40, t + i, i));
    person(brush, TEACHER, still(SCHOOL_DOOR + 78, -20), t, { flip: true, behind: null, ahead: [SCHOOL_DOOR + 104, -84], ...(soon || five ? { behind: [SCHOOL_DOOR + 42, -102] } : { behind: [SCHOOL_DOOR + 50, -60] }) });
    if (five) for (let i = 0; i < 6; i++) { const turn = i * Math.PI / 3; line(brush, SCHOOL_DOOR + 41 + Math.cos(turn) * 10, -104 + Math.sin(turn) * 10, SCHOOL_DOOR + 41 + Math.cos(turn) * 20, -104 + Math.sin(turn) * 20, 4, "#ffd23f"); }
  }

  // They are at the window already, noses on the glass.
  function faceAtGlass(brush, name, x, t, i) {
    const one = { x, y: -96, going: 0, stride: 0 };
    brush.save();
    brush.beginPath();
    brush.rect(SCHOOL_DOOR - 272, -238, 144, 106);
    brush.clip();
    one.tall = lookOf(name).size;
    person(brush, name, one, t, { ahead: [x + 16, -200 + Math.sin(t * 7) * 5] });
    brush.restore();
  }

  // ---------- bubbles, the snail, the list ----------

  function drawBubbles(brush, room, my, t) {
    const { xavier } = my.line, { beat } = room;
    if (beat.wish && !(beat.ring && room.still > 1.2) && !(room.count > 0)) {
      const at = onGlass(room, xavier.x - 44, xavier.y - 122), size = Math.max(1, 17 / view.scale / 24);
      brush.save();
      brush.translate(at.x, at.y);
      brush.scale(size, size);
      drawWish(brush, beat.wish, 0, 0, t);
      brush.restore();
    }
    if (beat.ring) { const at = onGlass(room, (my.x + xavier.x) / 2 - 30, -78); drawRing(brush, at.x, at.y, 146 * my.eye.zoom, room.ring); }
  }

  // Four little houses, each one drawn by a different hand. First Don Beto has the list, then it goes into your pocket.
  function drawList(brush, room, my) {
    const { upright, middle } = room.box, big = ease(my.paper), from = my.paperOut ? onGlass(room, my.beto.x + 50, -120) : onGlass(room, my.x + 14, -46), to = upright ? { x: middle, y: floorOf(room.box) - 345 } : { x: middle + 150, y: 236 };
    const paper = room.strip("fallWalk list", 260, 190, paintList);
    brush.save();
    brush.translate(between(from.x, to.x, big), between(from.y, to.y, big));
    brush.rotate(-0.06 * big);
    brush.scale(big * 1.12, big * 1.12);
    brush.drawImage(paper, -130, -95, 260, 190);
    brush.restore();
  }

  function paintList(pen) {
    pen.lineJoin = pen.lineCap = "round";
    inked(pen, () => polygon(pen, [12, 14, 246, 8, 250, 172, 214, 180, 14, 182]), "#fff8e8", 5, INK);
    inked(pen, () => polygon(pen, [250, 172, 222, 158, 214, 180]), "#e9dcc2", 4, INK);
    for (let y = 44; y < 170; y += 26) line(pen, 24, y, 236, y - 4, 1.6, "rgba(76, 134, 198, 0.3)");
    const house = (x, y, color, wide, wobble) => {
      for (let again = 0; again < (wide > 6 ? 1 : 2); again++) {
        const off = again * wobble;
        pen.beginPath();
        pen.moveTo(x - 24 + off, y + 26); pen.lineTo(x - 23, y - 6 + off); pen.lineTo(x + off, y - 28); pen.lineTo(x + 24, y - 5 - off); pen.lineTo(x + 23 - off, y + 27); pen.closePath();
        pen.moveTo(x - 7, y + 26); pen.lineTo(x - 7 + off, y + 6); pen.lineTo(x + 7, y + 6 + off); pen.lineTo(x + 7, y + 26);
        pen.lineWidth = wide; pen.strokeStyle = color; pen.stroke();
      }
    };
    house(66, 62, "#d9483f", 7, 0);                                        // a fat red marker
    house(178, 58, "#3a5fb0", 2.6, 3);                                     // a blue pen, two times
    house(72, 134, "#2f8f6b", 4.5, 2);                                     // a green crayon
    house(182, 132, "#5d5866", 2.4, 1.5);                                  // a pencil, very neat
    line(pen, 190, 24, 190, 14, 4, "#3a5fb0");
    for (const [x, y] of [[166, 126], [198, 126]]) { pen.strokeStyle = "#5d5866"; pen.lineWidth = 2; pen.strokeRect(x - 4, y, 9, 9); }
    pen.beginPath(); star(pen, 118, 98, 5, 11, 5, 0.2); pen.fillStyle = "#f2b84b"; pen.fill();
    for (const [a, b] of [[100, 60], [138, 60], [112, 134], [140, 134]]) line(pen, a, b, a + 8, b + 1, 3, "#c98a5e");
  }

  function drawThings(brush, room, my, t) {
    if (my.right > PUDDLE - 90 && my.left < PUDDLE + 90) puddle(brush, PUDDLE, t);
    if (my.right > SNAIL - 90 && my.left < SNAIL + 90) snail(brush, SNAIL, t, room.beat.ring ? room.still : 0);
    if (my.right > PILE - 200 && my.left < PILE + 200) pileOfLeaves(brush, PILE, my.leavesAt ? room.time - my.leavesAt : 0);
    pigeons(brush, room, my, t);
    if (my.right > 3560 && my.left < 3980) dog(brush, 3912, -6, t, my.x > 3500);
  }

  function puddle(brush, x, t) {
    inked(brush, () => oval(brush, x, 6, 58, 13), "#7fb6d6", 3.6, INK);
    line(brush, x - 34, 3, x - 4, 1, 4, "rgba(255, 250, 230, 0.85)");
    line(brush, x + 8, 8, x + 30, 7, 3, "rgba(255, 250, 230, 0.7)");
    leaf(brush, x + 24 + Math.sin(t) * 3, 4, 0.4, "#e07b1f");
  }

  // Somebody has swept all morning. since: seconds after you jumped. Then half of it is in the air, and comes down everywhere.
  const LEAF_COLORS = ["#e07b1f", "#f2b84b", "#c8443c", "#d99a3a"];
  function pileOfLeaves(brush, x, since) {
    brush.beginPath();
    oval(brush, x, 8, 82, 11);
    brush.fillStyle = SHADE;
    brush.fill();
    for (let i = 0; i < 46; i++) {
      const row = i / 46, wide = 74 * (1 - row * 0.8), flies = since > 0 && i % 2 && !calmMotion, part = flies ? Math.min(1, since / (1.1 + hash(i, 21) * 0.7)) : 0;
      const px = x + (hash(i, 22) - 0.5) * 2 * wide, py = 6 - row * 42 * (since > 0 ? 0.7 : 1), out = (hash(i, 23) - 0.4) * 190;
      brush.save();
      brush.translate(px + out * part, between(py, 10 + hash(i, 24) * 22, part) - Math.sin(part * Math.PI) * (60 + hash(i, 25) * 70));
      brush.scale(1.5, 1.5);
      leaf(brush, 0, 0, hash(i, 26) * 6 + part * 5, LEAF_COLORS[i % 4]);
      brush.restore();
    }
  }

  function leaf(pen, x, y, turn, color) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.beginPath();
    pen.moveTo(-9, 0); pen.quadraticCurveTo(0, -8, 9, 0); pen.quadraticCurveTo(0, 8, -9, 0);
    pen.fillStyle = color;
    pen.fill();
    line(pen, -12, 0, 6, 0, 1.4, darker(color, 0.35));
    pen.restore();
  }

  // A pot with big round leaves. On the lowest one, right in front of his nose, is a snail.
  function snail(brush, x, t, still) {
    const top = x - 48;
    for (const [dx, dy, wide] of [[-40, -128, 17], [2, -152, 19], [-60, -86, 15]]) bigLeaf(brush, top, -50, top + dx, dy, wide, "#4f9e58");
    bigLeaf(brush, top, -50, x + 18, -66, 13, "#74b862");
    inked(brush, () => polygon(brush, [top - 34, -48, top + 34, -48, top + 26, 0, top - 26, 0]), "#c8604a", 4, INK);
    inked(brush, () => roundBox(brush, top - 39, -56, 78, 13, 4), "#dd8063", 4, INK);
    brush.save();
    brush.translate(x - 16 + Math.min(5, still) * 2, -77);
    brush.scale(1.35, 1.35);
    inked(brush, () => { brush.moveTo(-13, 7); brush.quadraticCurveTo(6, 10, 13, 2); brush.quadraticCurveTo(20, -8, 12, -9); brush.quadraticCurveTo(5, 0, -13, 7); }, "#f0c39c", 2.4, INK);
    for (const dx of [11, 16]) { line(brush, dx, -8, dx + 2, -17 + Math.sin(t * 2 + dx) * 1.5, 2, INK); brush.beginPath(); circle(brush, dx + 2, -17 + Math.sin(t * 2 + dx) * 1.5, 2); brush.fillStyle = INK; brush.fill(); }
    inked(brush, () => circle(brush, -2, -4, 9.5), "#f2885f", 2.6, INK);
    brush.beginPath();
    for (let turn = 0; turn < 9; turn += 0.4) brush.lineTo(-2 + Math.cos(turn) * turn * 0.72, -4 + Math.sin(turn) * turn * 0.72);
    brush.lineWidth = 1.7; brush.strokeStyle = INK; brush.stroke();
    brush.restore();
  }
  // A leaf from its stem to its tip. wide is half of how wide it is.
  function bigLeaf(brush, x1, y1, x2, y2, wide, color) {
    const long = Math.hypot(x2 - x1, y2 - y1), sx = -(y2 - y1) / long * wide * 1.5, sy = (x2 - x1) / long * wide * 1.5, at = part => [between(x1, x2, part), between(y1, y2, part)], [ax, ay] = at(0.35), [bx, by] = at(0.85);
    inked(brush, () => { brush.moveTo(x1, y1); brush.bezierCurveTo(ax + sx, ay + sy, bx + sx, by + sy, x2, y2); brush.bezierCurveTo(bx - sx, by - sy, ax - sx, ay - sy, x1, y1); }, color, 3.4, INK);
    line(brush, x1, y1, ...at(0.9), 2, darker(color, 0.3));
  }

  // They eat until you are close. Then they fly up on a roof.
  function pigeons(brush, room, my, t) {
    [2215, 2262, 2306, 4022, 4070, 4112].forEach((x, i) => {
      if (x < my.left - 200 || x > my.right + 60) return;
      const near = Math.max(0, my.x + 150 - x - (i % 3) * 14), up = Math.min(1, near / 260);
      if (up >= 1) return;
      const px = x + up * 190 + Math.sin(t * 0.8 + i) * 6 * (1 - up), py = 40 - (i % 3) * 13 - ease(up) * 520, flap = up > 0 ? Math.sin(t * 22 + i) * 12 : 0, peck = up > 0 ? 0 : Math.max(0, Math.sin(t * 2.6 + i * 2)) * 7;
      brush.save();
      brush.translate(px, py);
      if (i % 2) brush.scale(-1, 1);
      line(brush, -2, -4, -3, 1, 2.4, "#d9567a"); line(brush, 4, -4, 5, 1, 2.4, "#d9567a");
      inked(brush, () => { oval(brush, 0, -11, 14, 8.5); }, "#8f93a8", 3, INK);
      inked(brush, () => circle(brush, 12, -19 + peck, 5.6), "#6f7490", 2.8, INK);
      line(brush, 17, -18 + peck, 21, -16 + peck, 3, "#f2b84b");
      if (up > 0) inked(brush, () => polygon(brush, [-6, -13, 6, -13, -4, -30 - flap]), "#b9bccb", 2.8, INK);
      else line(brush, -9, -11, 5, -9, 2.4, "#5d617a");
      brush.restore();
    });
  }

  // The dog behind the garden gate knows everybody.
  function dog(brush, x, y, t, happy) {
    const wag = Math.sin(t * (happy ? 13 : 3)) * (happy ? 0.6 : 0.2);
    brush.save();
    brush.translate(x, y);
    line(brush, 24, -30, 38, -46 + wag * 18, 10, INK); line(brush, 24, -30, 38, -46 + wag * 18, 5, "#c98a4b");
    inked(brush, () => { brush.moveTo(-14, 0); brush.quadraticCurveTo(-20, -44, 0, -46); brush.quadraticCurveTo(30, -40, 30, 0); brush.closePath(); }, "#c98a4b", 4, INK);
    inked(brush, () => oval(brush, -10, -58, 20, 17), "#c98a4b", 4, INK);
    inked(brush, () => oval(brush, 5, -58, 7, 14), "#8a5a34", 3, INK);
    inked(brush, () => oval(brush, -25, -52, 9, 7), "#f4e3c8", 3, INK);
    for (const [dx, dy, r] of [[-31, -55, 3.4], [-14, -62, 2.6]]) { brush.beginPath(); circle(brush, dx, dy, r); brush.fillStyle = INK; brush.fill(); }
    line(brush, -12, 0, -12, -20, 8, "#f4e3c8");
    brush.restore();
  }


  // ============================================================
  //  THE STREET. Every house is painted once, then only copied
  // ============================================================

  const SHARPEST = 1.8;                                                    // enough for eyes, and small enough for a phone

  // name: [how wide, how high over the floor, how deep under it, who paints it]
  const PIECES = {
    sidewalk: [646, 24, 440, paintSidewalk], avenue: [AVENUE_WIDE, 420, 0, paintAvenue], crossing: [AVENUE_WIDE, 40, 90, paintCrossing],
    yard: [290, 440, 6, paintYard], garden: [380, 440, 6, paintGarden], shop: [420, 560, 12, paintShop], school: [860, 620, 12, paintSchool],
    bus: [250, 320, 10, paintBus], truck: [210, 290, 10, paintTruck]
  };
  for (const name in HOUSES) PIECES[name] = [330, 566, 14, pen => paintHouse(pen, HOUSES[name])];

  function pictureOf(room, name) {
    const [wide, up, down, paint] = PIECES[name], fine = Math.min(1, SHARPEST / (view.scale * Math.min(2, devicePixelRatio || 1)));
    return room.strip("fallWalk " + name, wide * fine, (up + down) * fine, pen => {
      pen.scale(fine, fine);
      pen.translate(0, up);
      pen.lineJoin = pen.lineCap = "round";
      paint(pen);
    });
  }

  function piece(brush, room, name, x) {
    const [wide, up, down] = PIECES[name];
    if (x < room.my.right && x + wide > room.my.left) brush.drawImage(pictureOf(room, name), x, -up, wide, up + down);
  }

  // The whole street is painted while Don Beto zips the jacket. So nothing has to be painted while you walk.
  function paintAhead(room) {
    const names = Object.keys(PIECES), { my } = room;
    for (let i = 0; i < 3 && my.ahead <= names.length; i++, my.ahead++) {
      if (my.ahead < names.length) pictureOf(room, names[my.ahead]); else room.strip("fallWalk list", 260, 190, paintList);
    }
  }

  function drawBlock(brush, room) {
    const { left, right } = room.my;
    if (right > AVENUE) piece(brush, room, "avenue", AVENUE);
    for (let i = Math.floor(left / 640); i * 640 < right; i++) piece(brush, room, "sidewalk", i * 640);
    for (const [name, x] of BLOCK) if (HOUSES[name] || name === "shop" || name === "school") piece(brush, room, name, x);
    for (const [name, x] of BLOCK) if (name === "yard" || name === "garden") piece(brush, room, name, x);
    if (right > AVENUE) {
      box(brush, AVENUE, -36, AVENUE_WIDE, 480, STREET);
      piece(brush, room, "crossing", AVENUE);
    }
    if (left < 1000) drawLampString(brush, 470, -392, 860, -392, 0, room.time);
    for (const crack of CRACKS) if (crack > left && crack < right) { line(brush, crack - 5, -20, crack + 4, 4, 5, "#7d6f74"); line(brush, crack + 4, 4, crack - 6, 26, 5, "#7d6f74"); line(brush, crack - 6, 26, crack + 5, 56, 4, "#7d6f74"); }
  }

  // The sky, blue on top and gold below. The sun is low on the left.
  function paintMorning(pen, all) {
    const floor = floorOf(all), sky = pen.createLinearGradient(0, all.top, 0, floor);
    sky.addColorStop(0, "#8cc4e6");
    sky.addColorStop(1, "#ffe3b0");
    pen.fillStyle = sky;
    pen.fillRect(all.left, all.top, all.wide, all.tall);
    const sun = pen.createRadialGradient(all.wide * 0.16, floor - 330, 10, all.wide * 0.16, floor - 330, 330);
    sun.addColorStop(0, "rgba(255, 250, 224, 0.95)");
    sun.addColorStop(0.18, "rgba(255, 244, 200, 0.6)");
    sun.addColorStop(1, "rgba(255, 236, 180, 0)");
    pen.fillStyle = sun;
    pen.fillRect(all.left, all.top, all.wide, all.tall);
    for (let i = 0; i < 7; i++) {
      const x = hash(i, 3) * all.wide, y = all.top + 60 + hash(i, 4) * (floor - all.top - 330), w = 70 + hash(i, 5) * 90;
      pen.fillStyle = "rgba(255, 252, 242, 0.7)";
      pen.beginPath(); oval(pen, x, y, w, 8); oval(pen, x + w * 0.2, y - 9, w * 0.5, 10); oval(pen, x - w * 0.3, y - 5, w * 0.35, 8); pen.fill();
    }
  }

  // Sidewalk, curb and street, with October on it.
  function paintSidewalk(pen) {
    box(pen, 0, FOOT - 2, 646, 82, "#dccfbd");
    box(pen, 0, FOOT - 2, 646, 7, "rgba(43, 27, 51, 0.2)");
    for (let x = 80; x < 640; x += 160) { line(pen, x, FOOT, x - 14, 58, 3, "#b9a999"); line(pen, x + 3, FOOT, x - 11, 58, 1.6, "#f3e9d8"); }
    for (let i = 0; i < 34; i++) box(pen, hash(i, 1) * 636, FOOT + 8 + hash(i, 2) * 66, 5, 2, i % 2 ? "#cbbba9" : "#ebe0cf");
    box(pen, 0, 58, 646, 7, "#f4ead9");
    box(pen, 0, 65, 646, 12, "#a89a94");
    box(pen, 0, 77, 646, 3, INK);
    box(pen, 0, 80, 646, 360, STREET);
    box(pen, 0, 80, 646, 12, "rgba(43, 27, 51, 0.16)");
    for (let x = 30; x < 640; x += 160) { pen.fillStyle = "#f4e3b8"; pen.beginPath(); polygon(pen, [x + 3, 122, x + 87, 122, x + 84, 130, x, 130]); pen.fill(); }
    for (let i = 0; i < 60; i++) box(pen, hash(i, 6) * 630, 98 + hash(i, 7) * 330, 7, 2.4, i % 2 ? "#978c97" : "#b7adb5");
    for (const [x, y, w] of [[90, 210, 210], [380, 330, 230]]) { pen.fillStyle = "rgba(43, 27, 51, 0.1)"; pen.beginPath(); for (let i = 0; i < 9; i++) oval(pen, x + hash(i, x) * w, y + hash(i, y) * 70 - 35, 44, 17); pen.fill(); }
    for (let i = 0; i < 20; i++) leaf(pen, 12 + hash(i, 8) * 616, i < 7 ? FOOT + 14 + hash(i, 9) * 60 : i < 15 ? 86 + hash(i, 9) * 16 : 130 + hash(i, 9) * 260, hash(i, 10) * 6, pick(["#e07b1f", "#f2b84b", "#c8443c", "#d99a3a"], i, 11));
  }

  // ---------- houses ----------

  function bricks(pen, x, y, w, h, color, seed) {
    box(pen, x, y, w, h, color);
    for (let row = 0; row * 13 < h; row++) for (let col = -1; col * 32 < w; col++) {
      const tone = hash(row * 31 + col, seed), left = Math.max(x, x + col * 32 + (row % 2) * 16), right = Math.min(x + w, x + col * 32 + (row % 2) * 16 + 30);
      if (tone > 0.52 && right > left) box(pen, left, y + row * 13, right - left, Math.min(11, h - row * 13), tone > 0.78 ? lighter(color, 0.13) : darker(color, 0.09));
    }
  }

  // The low sun: a warm edge on the left, a slow shadow on the right.
  function sunOn(pen, x, y, w, h) {
    pen.fillStyle = "rgba(255, 226, 150, 0.24)";
    pen.beginPath(); polygon(pen, [x, y, x + w * 0.62, y, x + w * 0.24, y + h, x, y + h]); pen.fill();
    box(pen, x + w - 26, y, 26, h, "rgba(43, 27, 51, 0.14)");
  }

  function glassAt(pen, x, y, w, h, kind, seed) {
    inked(pen, () => roundBox(pen, x - 8, y - 15, w + 16, 14, 2), STONE, 3, INK);
    inked(pen, () => roundBox(pen, x, y, w, h, 3), kind === "lit" ? WARM : kind === "open" ? "#7a5140" : "#5f7f98", 4, INK);
    if (kind === "open") { box(pen, x + 2, y + 2, w - 4, h * 0.5, "#a3714e"); return sill(pen, x, y + h, w); }
    if (kind !== "lit") box(pen, x + 2, y + 2, w - 4, h * 0.44, "#a4cfe3");
    if (kind === "closed") for (const side of [0, 1]) {
      box(pen, x + 2 + side * (w / 2 - 1), y + 2, w / 2 - 3, h - 4, pick(["#f3e6cf", "#e9b8a0", "#c9d8d2"], seed, 3));
      for (let i = 1; i < 4; i++) line(pen, x + side * w / 2 + i * w / 8, y + 6, x + side * w / 2 + i * w / 8, y + h - 5, 1.6, "rgba(43, 27, 51, 0.18)");
    }
    if (kind === "half") { box(pen, x + 2, y + 2, w * 0.24, h - 4, "#fff4e1"); box(pen, x + w * 0.76 - 2, y + 2, w * 0.24, h - 4, "#fff4e1"); }
    if (kind !== "closed") { pen.fillStyle = "rgba(255, 250, 220, 0.5)"; pen.beginPath(); polygon(pen, [x + 5, y + h * 0.7, x + w * 0.62, y + 5, x + w * 0.84, y + 5, x + 5, y + h * 0.95]); pen.fill(); }
    box(pen, x + 2, y + h * 0.48, w - 4, 5, STONE);
    line(pen, x + 2, y + h * 0.48 + 6, x + w - 2, y + h * 0.48 + 6, 1.6, "rgba(43, 27, 51, 0.35)");
    sill(pen, x, y + h, w);
  }
  function sill(pen, x, y, w) { inked(pen, () => roundBox(pen, x - 8, y, w + 16, 10, 2), STONE, 3, INK); }

  // A brick two-flat with a stoop. The door is at 245.
  function paintHouse(pen, house) {
    const { brick, door, trim, seed, treats, open, somebody } = house, top = -508;
    bricks(pen, 6, top, 318, -top + FOOT, brick, seed);
    bricks(pen, 14, top + 30, 172, -top - 30 + FOOT, lighter(brick, 0.09), seed + 9);
    box(pen, 186, top + 30, 9, -top - 30 + FOOT, "rgba(43, 27, 51, 0.2)");
    sunOn(pen, 6, top, 318, -top + FOOT);
    inked(pen, () => roundBox(pen, 0, top - 34, 330, 38, 3), trim, 4, INK);
    inked(pen, () => roundBox(pen, -4, top - 44, 338, 13, 3), lighter(trim, 0.3), 4, INK);
    for (let x = 14; x < 320; x += 26) inked(pen, () => roundBox(pen, x, top - 22, 11, 22, 3), lighter(trim, 0.2), 2.4, INK);
    box(pen, 6, top + 6, 318, 10, "rgba(43, 27, 51, 0.24)");
    glassAt(pen, 26, -434, 62, 104, seed % 2 ? "half" : "closed", seed);
    glassAt(pen, 110, -434, 62, 104, seed % 3 ? "closed" : "half", seed + 1);
    glassAt(pen, 220, -434, 50, 96, seed === 3 ? "lit" : "half", seed + 2);
    glassAt(pen, 26, -234, 62, 100, seed % 3 ? "closed" : "lit", seed + 3);
    glassAt(pen, 111, -234, 62, 100, somebody ? "open" : seed % 2 ? "lit" : "closed", seed + 4);
    inked(pen, () => roundBox(pen, 2, -92, 326, 12, 2), STONE, 3, INK);
    for (const x of [34, 112]) inked(pen, () => roundBox(pen, x, -66, 46, 30, 3), "#4d6478", 3, INK);
    paintDoor(pen, 245, PORCH, door, open);
    paintSteps(pen, 245);
    if (treats !== "pumpkin") marigolds(pen, 186, -6);
    if (treats !== "marigolds") pumpkin(pen, 306, -2, 1);
    if (treats === "pumpkin") pumpkin(pen, 300, -36, 0.62);
    if (treats === "both") marigolds(pen, 24, -8);
  }

  function paintDoor(pen, x, floor, color, open) {
    inked(pen, () => roundBox(pen, x - 54, floor - 206, 108, 206, 4), STONE, 4, INK);
    inked(pen, () => roundBox(pen, x - 40, floor - 194, 80, 24, 3), open ? WARM : "#a4cfe3", 3.4, INK);
    inked(pen, () => roundBox(pen, x - 40, floor - 164, 80, 164, 2), open ? "#f0bb6c" : color, 4, INK);
    if (!open) {
      for (const [dy, h] of [[-152, 58], [-84, 34], [-42, 30]]) inked(pen, () => roundBox(pen, x - 28, floor + dy, 56, h, 4), dy === -152 ? "#a4cfe3" : darker(color, 0.14), 3, INK);
      return inked(pen, () => circle(pen, x + 31, floor - 74, 4.6), "#ffd23f", 2.6, INK);
    }
    box(pen, x - 38, floor - 30, 76, 28, "#b9733f");                       // a warm hall: a picture, a coat, a lamp
    inked(pen, () => roundBox(pen, x + 6, floor - 142, 22, 26, 2), "#5fa3a0", 2.4, INK);
    pen.fillStyle = "rgba(255, 246, 200, 0.7)"; pen.beginPath(); circle(pen, x + 2, floor - 158, 20); pen.fill();
    inked(pen, () => polygon(pen, [x - 40, floor - 164, x - 24, floor - 152, x - 24, floor - 8, x - 40, floor]), color, 4, INK);
  }

  function paintSteps(pen, x) {
    for (let i = 0; i < 5; i++) {
      const y = PORCH + i * 17, wide = 134 + i * 9;
      inked(pen, () => roundBox(pen, x - wide / 2, y, wide, 18, 2), i % 2 ? "#d9c9b2" : "#e6d8c2", 3.4, INK);
      box(pen, x - wide / 2 + 3, y + 2.4, wide - 6, 4.4, "#fbf3e3");
    }
    for (const side of [-1, 1]) {
      const top = x + side * 66, end = x + side * 88;
      for (const part of [0, 0.5, 1]) inkedLine(pen, between(top, end, part), between(-132, -56, part), between(top, end, part), between(-86, -10, part), 4, "#5d5866");
      inkedLine(pen, top, -132, end, -56, 6, "#5d5866");
    }
  }

  function pumpkin(pen, x, y, size) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    inkedLine(pen, 0, -30, 4, -40, 6, "#5d7a3c");
    for (const [dx, rx] of [[-13, 13], [13, 13], [0, 13]]) inked(pen, () => oval(pen, dx, -16, rx, 16), dx ? "#e07b1f" : "#f0953a", 3.4, INK);
    line(pen, -6, -25, -7, -12, 3, "rgba(255, 240, 200, 0.7)");
    pen.restore();
  }

  function marigolds(pen, x, y) {
    for (let i = 0; i < 9; i++) { const dx = (i % 5 - 2) * 11 + (i > 4 ? 5 : 0), dy = -34 - (i > 4 ? 13 : 0) - hash(i, 5) * 5; line(pen, x + dx * 0.5, y - 22, x + dx, y + dy, 3, "#4f8a4a"); inked(pen, () => circle(pen, x + dx, y + dy, 8), i % 2 ? "#f59a1b" : "#ffb833", 2.6, INK); }
    inked(pen, () => polygon(pen, [x - 21, y - 24, x + 21, y - 24, x + 15, y, x - 15, y]), "#c8604a", 3.4, INK);
  }

  function goldTree(pen, x, base, size, seed) {
    const paints = [["#e08a2c", "#f2b04a", "#ffd77e"], ["#d9662f", "#ee8f4a", "#ffc27a"]][seed % 2];
    inked(pen, () => { pen.moveTo(x - 13, base); pen.quadraticCurveTo(x - 7, base - size, x - 10, base - size * 1.9); pen.lineTo(x + 9, base - size * 1.9); pen.quadraticCurveTo(x + 7, base - size, x + 14, base); pen.closePath(); }, "#7a5b48", 4, INK);
    const puffs = [];
    for (let i = 0; i < 15; i++) { const reach = Math.sqrt((i + 0.5) / 15) * size * 0.72; puffs.push([x + Math.cos(i * 2.4 + seed) * reach, base - size * 2.35 + Math.sin(i * 2.4 + seed) * reach * 0.86, size * (0.27 + hash(i, seed) * 0.13)]); }
    pen.beginPath(); for (const [px, py, r] of puffs) circle(pen, px, py, r + 4); pen.fillStyle = INK; pen.fill();
    for (const [color, off, grow, some] of [[paints[0], 0, 1, 1], [paints[1], -0.12, 0.86, 1], [paints[2], -0.3, 0.5, 0]]) {      // the light comes from the upper left
      pen.beginPath();
      for (const [px, py, r] of puffs) if (some || (px - x) + (py - base + size * 2.35) < -size * 0.12) circle(pen, px + off * r, py + off * r, r * grow);
      pen.fillStyle = color;
      pen.fill();
    }
    for (let i = 0; i < 26; i++) {                                         // single leaves
      const [px, py, r] = puffs[i % 15], turn = hash(i, seed + 3) * 6.3, lx = px + Math.cos(turn) * r * 0.66, ly = py + Math.sin(turn) * r * 0.66;
      line(pen, lx, ly, lx + 5, ly - 4, 4, i % 3 ? paints[2] : darker(paints[0], 0.16));
    }
  }

  function fence(pen, from, to) {
    for (let x = from; x <= to; x += 17) { line(pen, x, -4, x, -84, 6.4, INK); line(pen, x, -6, x, -82, 2.6, "#77707f"); inked(pen, () => polygon(pen, [x - 4, -82, x, -95, x + 4, -82]), "#77707f", 2.2, INK); }
    for (const y of [-72, -20]) inkedLine(pen, from - 3, y, to + 3, y, 4, "#77707f");
  }

  // The space between two houses. It is 160 wide, and the tree leans over both roofs a little.
  function paintYard(pen) {
    pen.translate(19, 0);
    pen.fillStyle = "#93a86a"; pen.beginPath(); oval(pen, 86, -20, 40, 30); oval(pen, 160, -18, 44, 34); pen.fill();
    goldTree(pen, 124, -8, 128, 0);
    fence(pen, 52, 206);
  }

  function paintGarden(pen) {
    box(pen, 44, -46, 300, 40, "#a88a5c");
    goldTree(pen, 104, -8, 92, 1);
    for (let i = 0; i < 6; i++) {                                          // the last sunflowers of the year
      const x = 224 + i * 21, y = -128 - hash(i, 4) * 50;
      line(pen, x, -14, x, y, 7, INK); line(pen, x, -14, x, y, 3.4, "#6a9a4c");
      for (let k = 0; k < 9; k++) { const turn = k * 0.698; inked(pen, () => circle(pen, x + Math.cos(turn) * 11, y + Math.sin(turn) * 11, 5), "#ffcf4a", 1.8, INK); }
      inked(pen, () => circle(pen, x, y, 9), "#6d4030", 2.4, INK);
    }
    fence(pen, 42, 126);
    fence(pen, 218, 342);
    for (const x of [132, 212]) inked(pen, () => roundBox(pen, x - 7, -112, 14, 108, 3), "#b98352", 3.6, INK);
    inked(pen, () => { pen.arc(172, -112, 46, Math.PI, 0); pen.lineTo(208, -112); pen.arc(172, -112, 36, 0, Math.PI, true); pen.closePath(); }, "#b98352", 3.6, INK);
  }

  // The corner shop: warm windows, a striped awning, flowers and fruit. The door is at 236.
  function paintShop(pen) {
    const top = -496;
    bricks(pen, 6, top, 408, -top + FOOT, "#b98a5e", 12);
    sunOn(pen, 6, top, 408, -top + FOOT);
    inked(pen, () => roundBox(pen, 0, top - 30, 420, 34, 3), "#8c5a42", 4, INK);
    inked(pen, () => roundBox(pen, -4, top - 40, 428, 13, 3), "#c08f72", 4, INK);
    for (let i = 0; i < 4; i++) glassAt(pen, 30 + i * 98, -424, 62, 104, ["half", "closed", "lit", "half"][i], i + 20);
    inked(pen, () => roundBox(pen, 14, -238, 392, 216, 4), "#2f6f68", 4, INK);
    for (const [x, w] of [[28, 158], [290, 102]]) { inked(pen, () => roundBox(pen, x, -204, w, 116, 3), WARM, 4, INK); shelves(pen, x + 6, -196, w - 12); }
    inked(pen, () => roundBox(pen, 204, -204, 66, 182, 3), "#f0bb6c", 4, INK);
    box(pen, 207, -52, 60, 28, "#b9733f");
    for (let i = 0; i < 11; i++) inked(pen, () => { const x = 4 + i * 37.5; pen.moveTo(x + 3, -254); pen.lineTo(x + 40, -254); pen.lineTo(x + 37.5, -204); pen.arc(x + 18.75, -204, 18.75, 0, Math.PI); pen.closePath(); }, i % 2 ? "#fff4e1" : "#e8705a", 3.4, INK);
    for (let b = 0; b < 3; b++) {
      const x = 26 + b * 54, fruit = ["#e8703a", "#8dbb4a", "#f2b83f"][b];
      for (let i = 0; i < 8; i++) inked(pen, () => circle(pen, x + 8 + (i % 4) * 11 + (i > 3 ? 5 : 0), -52 - (i > 3 ? 9 : 0), 6.4), fruit, 2, INK);
      inked(pen, () => roundBox(pen, x, -50, 48, 30, 3), "#b98352", 3.2, INK);
    }
    marigolds(pen, 316, -6);
    marigolds(pen, 366, -4);
  }
  function shelves(pen, x, y, w) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < w / 15 - 1; i++) box(pen, x + 4 + i * 15, y + 34 * row + 6 + hash(i, row) * 6, 10, 22 - hash(i, row) * 6, pick(["#e8705a", "#f2b84b", "#2f8f83", "#c9785a", "#fff0c9"], i, row + 5));
      box(pen, x, y + 34 * row + 28, w, 4, "#8a6248");
    }
  }

  // A school that is glad to see you. The door is at 450, and it is open.
  function paintSchool(pen) {
    const top = -560, door = 450;
    bricks(pen, 6, top, 848, -top + FOOT, "#c0674a", 31);
    sunOn(pen, 6, top, 848, -top + FOOT);
    inked(pen, () => roundBox(pen, 0, top - 26, 860, 32, 3), "#d9c9b2", 4, INK);
    for (let floor = 0; floor < 2; floor++) for (let i = 0; i < 5; i++) {
      const x = 40 + i * 168 - (i === 2 ? 0 : 0), y = floor ? -238 : -484;
      if (floor && i === 2) continue;
      glassAt(pen, x, y, 118, floor ? 106 : 150, (i + floor) % 3 ? "lit" : "half", i);
      if (floor || i % 2) for (let k = 0; k < 3; k++) paperThing(pen, x + 22 + k * 37, y + (floor ? 24 : 40), i + k + floor);
    }
    inked(pen, () => roundBox(pen, 178, -238, 144, 106, 3), WARM, 4, INK);                                        // the window next to the door
    sill(pen, 178, -132, 144);
    inked(pen, () => { pen.moveTo(door - 96, FOOT); pen.lineTo(door - 96, -236); pen.arc(door, -236, 96, Math.PI, 0); pen.lineTo(door + 96, FOOT); pen.closePath(); }, STONE, 4.4, INK);
    for (let i = 0; i < 9; i++) { const turn = Math.PI + (i + 0.5) * Math.PI / 9; inked(pen, () => circle(pen, door + Math.cos(turn) * 82, -236 + Math.sin(turn) * 82, 8), ["#e8705a", "#f2b84b", "#2f8f83"][i % 3], 2.4, INK); }
    inked(pen, () => circle(pen, door, -262, 27), "#fff8e8", 4, INK);                                             // ten to eight. You are on time
    line(pen, door, -262, door - 10, -257, 5, INK); line(pen, door, -262, door - 16, -271, 3, INK);
    inked(pen, () => roundBox(pen, door - 66, -214, 132, 194, 3), "#f6c877", 4.4, INK);
    box(pen, door - 63, -62, 126, 40, "#c98a5e");
    for (let i = 0; i < 4; i++) { inked(pen, () => roundBox(pen, door - 54 + i * 27, -168, 22, 30, 2), ["#2f8f83", "#e8705a", "#7a5bb0", "#f2b84b"][i], 2.4, INK); inked(pen, () => circle(pen, door - 43 + i * 27, -122, 7), ["#e8705a", "#4c86c6", "#f2b84b", "#d9567a"][i], 2.4, INK); }
    inked(pen, () => polygon(pen, [door + 66, -214, door + 112, -196, door + 112, -8, door + 66, -20]), "#2f8f83", 4.4, INK);
    inked(pen, () => polygon(pen, [door + 76, -186, door + 102, -176, door + 102, -112, door + 76, -118]), "#a4cfe3", 3, INK);
    inked(pen, () => roundBox(pen, door - 118, -24, 236, 14, 3), "#e6d8c2", 3.6, INK);
    pumpkin(pen, door - 128, -4, 1.1);
    marigolds(pen, door + 316, -6);
  }

  // Things kids cut out of paper: a leaf, a hand, a pumpkin.
  function paperThing(pen, x, y, n) {
    const color = ["#e8705a", "#4c86c6", "#e07b1f", "#7a5bb0", "#2f8f83"][n % 5];
    if (n % 3 === 0) return leaf(pen, x, y, 0.7 + n, color);
    pen.fillStyle = color;
    pen.beginPath();
    if (n % 3 === 1) { circle(pen, x, y + 3, 7); for (let i = 0; i < 4; i++) oval(pen, x - 7 + i * 4.6, y - 8, 1.9, 7); } else { oval(pen, x - 5, y, 7, 8); oval(pen, x + 5, y, 7, 8); }
    pen.fill();
  }


  // ============================================================
  //  THE BIG STREET
  // ============================================================

  const FAR = { x: 372, y: -196 };                                         // where the big street ends, far away

  function paintAvenue(pen) {
    pen.fillStyle = "#cfc6b8"; pen.beginPath(); polygon(pen, [0, -30, 0, -150, 300, -212, 460, -212, 780, -150, 780, -30]); pen.fill();
    for (let i = 0; i < 9; i++) { const x = 250 + i * 28, h = 26 + hash(i, 2) * 44; box(pen, x, FAR.y - h, 30, h + 10, pick(["#d9b69a", "#cda58c", "#e3c8a6", "#c9b8a8"], i, 4)); }
    for (const side of [0, 1]) for (let i = 0; i < 4; i++) {               // houses and gold trees, smaller and smaller
      const part = [0, 0.34, 0.6, 0.8][i], next = [0.34, 0.6, 0.8, 0.94][i], x = p => between(side ? 780 : 0, FAR.x + (side ? 62 : -62), p), low = p => between(-110, -200, p), high = p => between(-400, -240, p);
      const wall = pick(["#c98a6c", "#d9b07c", "#b97a66", "#cfa58a"], i + side * 3, 7);
      pen.fillStyle = side ? lighter(wall, 0.24) : darker(wall, 0.12);
      pen.beginPath(); polygon(pen, [x(part), high(part), x(next), high(next), x(next), low(next), x(part), low(part)]); pen.fill();
      for (let k = 0; k < 3; k++) for (const level of [0.24, 0.6]) { const p = between(part, next, 0.2 + k * 0.28), h = low(p) - high(p); box(pen, x(p) - 4, high(p) + h * level, 9 * (1 - p * 0.7), h * 0.17, side ? "#a4cfe3" : "#6d8397"); }
      const tree = x(part + 0.12), size = 58 * (1 - part);
      line(pen, tree, low(part) + 14, tree, low(part) - size, 6 * (1 - part), "#7a5b48");
      pen.fillStyle = side ? "#f2b04a" : "#d9822f"; pen.beginPath(); circle(pen, tree, low(part) - size * 1.2, size * 0.6); circle(pen, tree - size * 0.4, low(part) - size, size * 0.42); circle(pen, tree + size * 0.4, low(part) - size, size * 0.42); pen.fill();
    }
    pen.fillStyle = STREET; pen.beginPath(); polygon(pen, [0, 0, 0, -36, FAR.x - 46, FAR.y, FAR.x + 46, FAR.y, 780, -36, 780, 0]); pen.fill();
    pen.fillStyle = "rgba(255, 236, 190, 0.4)"; pen.fillRect(230, -262, 290, 70);
    const lane = (from, to, color, dashed) => { for (let p = 0; p < 1; p += 0.125) { if (dashed && (p * 8) % 2) continue; const q = p + 0.125, a = [between(from, to, p), between(-36, FAR.y, p)], b = [between(from, to, q), between(-36, FAR.y, q)], w = 5 * (1 - p) + 1; line(pen, a[0], a[1], b[0], b[1], w, color); } };
    lane(132, FAR.x - 28, "#f4ead9", false);
    lane(388, FAR.x + 2, "#f4ead9", true);
    lane(586, FAR.x + 22, "#ffd23f", false);
  }

  function paintCrossing(pen) {
    box(pen, 0, -36, 780, 7, "#fff8e8");
    for (let x = 20; x < 760; x += 62) { pen.fillStyle = "#fff8e8"; pen.beginPath(); polygon(pen, [x + 6, -14, x + 38, -14, x + 34, 66, x - 2, 66]); pen.fill(); }
    for (const x of [0, 770]) box(pen, x, -20, 10, 100, "#f2b84b");
  }

  // A bus, a truck with ladders and three bikes come closer and stop. They stay behind the white line.
  function drawCars(brush, room, my, t) {
    const near = Math.min(1, my.cars), waving = room.time - my.waveAt > 0.5 && room.time - my.waveAt < 2.6, stand = (lane, way, paint) => {
      const p = near * way, size = 0.16 + p * 0.84;
      if (p < 0.03) return;
      brush.save();
      brush.globalAlpha = Math.min(1, p * 5);
      brush.translate(AVENUE + between(FAR.x - 14, lane, p), between(FAR.y, -36, p));
      brush.scale(size, size);
      paint(brush);
      brush.restore();
    };
    stand(488, 1, pen => { pen.drawImage(pictureOf(room, "truck"), -105, -290, 210, 300); behindGlass(pen, PAINTER, 26, -186, 60, 62, waving, t); });
    stand(258, 1, pen => { pen.drawImage(pictureOf(room, "bus"), -125, -320, 250, 330); behindGlass(pen, DRIVER, 52, -218, 84, 84, waving, t + 1); });
    RIDERS.forEach((who, i) => stand(28 + i * 42, 0.97 - i * 0.03, pen => rider(pen, who, waving, t + i)));
  }

  function behindGlass(pen, who, x, top, wide, tall, waving, t) {
    pen.save();
    pen.beginPath();
    pen.rect(x - wide / 2, top, wide, tall);
    pen.clip();
    person(pen, who, { x: x - 6, y: top + 132 }, t, { big: 0.9, ahead: waving ? [x + 22 + Math.sin(t * 11) * 6, top + 22] : [x + 14, top + tall - 4] });
    pen.restore();
  }

  // Somebody on a bike, seen from the front, one foot on the ground.
  function rider(pen, who, waving, t) {
    pen.save();
    pen.scale(0.86, 0.86);
    person(pen, who, { x: 0, y: -8 }, t, { ahead: waving ? [28 + Math.sin(t * 11) * 6, -146] : [26, -84], behind: [-26, -84] });
    inked(pen, () => oval(pen, 0, -30, 8, 32), "#5d5866", 4, INK);
    inkedLine(pen, 0, -58, 0, -84, 5, "#e8705a");
    inkedLine(pen, -28, -84, 28, -84, 5, "#8f8794");
    inked(pen, () => circle(pen, 0, -74, 7), "#fff0b8", 3, INK);
    pen.restore();
  }

  function paintBus(pen) {
    pen.translate(125, 0);
    for (const x of [-92, 60]) inked(pen, () => roundBox(pen, x, -34, 32, 38, 8), "#3f3850", 4, INK);
    inked(pen, () => roundBox(pen, -110, -304, 220, 286, 24), "#2f9c95", 5, INK);
    box(pen, -107, -112, 214, 26, "#fff4e1");
    box(pen, -107, -86, 214, 8, "#f2b84b");
    box(pen, 84, -286, 23, 262, "rgba(43, 27, 51, 0.16)");
    box(pen, -106, -280, 8, 250, "rgba(255, 246, 214, 0.5)");
    inked(pen, () => roundBox(pen, -72, -292, 144, 36, 8), "#3f3850", 4, INK);
    for (let i = 0; i < 7; i++) { pen.beginPath(); circle(pen, -48 + i * 16, -274 + Math.sin(i) * 5, 4.4); pen.fillStyle = "#ffb833"; pen.fill(); }
    for (const x of [-96, 6]) {
      inked(pen, () => roundBox(pen, x, -222, 92, 92, 9), "#7fa9bd", 4.4, INK);
      pen.fillStyle = "rgba(255, 250, 225, 0.6)"; pen.beginPath(); polygon(pen, [x + 8, -150, x + 46, -218, x + 60, -218, x + 14, -136]); pen.fill();
    }
    for (const x of [-84, 84]) inked(pen, () => circle(pen, x, -58, 14), "#fff0b8", 4, INK);
    inked(pen, () => roundBox(pen, -54, -70, 108, 22, 8), "#23756f", 3.4, INK);
    inked(pen, () => roundBox(pen, -114, -36, 228, 20, 8), "#5d5866", 4, INK);
    for (const side of [-1, 1]) { inkedLine(pen, side * 108, -236, side * 119, -226, 4, "#5d5866"); inked(pen, () => roundBox(pen, side * 116 - 7, -226, 14, 42, 6), "#5d5866", 3.4, INK); }
  }

  function paintTruck(pen) {
    pen.translate(105, 0);
    for (const x of [-80, 48]) inked(pen, () => roundBox(pen, x, -34, 32, 38, 8), "#3f3850", 4, INK);
    for (const [y, tilt] of [[-226, 12], [-246, -8]]) {                    // two ladders on the roof
      for (const dy of [0, 19]) inkedLine(pen, -98, y + tilt + dy, 98, y - tilt + dy, 5, "#e6d8c2");
      for (let i = 0; i < 7; i++) inkedLine(pen, -78 + i * 26, y + tilt * (1 - i / 3.2) + 2, -78 + i * 26, y + tilt * (1 - i / 3.2) + 17, 3, "#e6d8c2");
    }
    for (const x of [-70, 70]) inkedLine(pen, x, -196, x, -232, 5, "#5d5866");
    inked(pen, () => { pen.moveTo(-88, -30); pen.lineTo(-92, -116); pen.lineTo(-74, -200); pen.lineTo(74, -200); pen.lineTo(92, -116); pen.lineTo(88, -30); pen.closePath(); }, "#e8705a", 5, INK);
    inked(pen, () => polygon(pen, [-76, -122, -64, -190, 64, -190, 76, -122]), "#7fa9bd", 4.4, INK);
    pen.fillStyle = "rgba(255, 250, 225, 0.6)"; pen.beginPath(); polygon(pen, [-62, -128, -36, -186, -22, -186, -46, -128]); pen.fill();
    line(pen, -89, -112, 89, -112, 3.4, INK);
    inked(pen, () => roundBox(pen, -48, -94, 96, 34, 8), "#5d5866", 4, INK);
    for (let x = -36; x < 44; x += 14) line(pen, x, -88, x, -66, 3, "#c9c1b4");
    for (const x of [-70, 70]) inked(pen, () => circle(pen, x, -78, 13), "#fff0b8", 4, INK);
    inked(pen, () => roundBox(pen, -98, -46, 196, 20, 8), "#c9c1b4", 4, INK);
  }


  CHAPTERS.fall.art.school = paintSchool;                                 // the true card after this room shows it again
  addRoom("fallWalk", { chapter: "fall", name: "The walking line", music: "villita", place: "villita", calm: true, start, beats, step, draw });
})();
