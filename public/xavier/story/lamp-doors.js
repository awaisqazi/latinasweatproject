// ============================================================
//  CHAPTER 9: THE DOORS STAYED OPEN. January 30, 2026.
//
//  You hold a door. People come in out of the cold.
//  Your arm gets tired, and then a mitten lands on the door
//  above your hand. Let go too early? The mitten is there.
//  On this day this door can not close.
//
//  In this file, from top to bottom:
//    1. who comes in, and when     2. where things stand
//    3. the winter street          4. the door and the mittens
//    5. people in winter, a dog    6. every touch gets an answer
//    7. the room at the door       8. the rest
//    9. the pages                 10. the chapter
//
//  Try this: change ARM_LASTS, or let somebody else come in.
// ============================================================

(function () {
  const kit = Art.kit, TAU = Math.PI * 2;
  const INK = "#2b1b33", CREAM = "#fff4e1", WARM = "255, 206, 120";


  // ==========================================================
  //  1. WHO COMES IN, AND WHEN
  //  All times are seconds. People come on their own time,
  //  whether you hold the door or not.
  // ==========================================================

  const FIRST_TURN = 45;          // then the mitten lands
  const WARM_UP = 8;              // so long somebody else holds the door for you
  const HER_LINE = 11, HER_STEP = 14.5;        // the last one in: first you hear about her, then you only look. Nothing makes this faster
  const ARM_LASTS = 40;           // so long your arm can hold the door alone
  const GOING_IN = 1.1;           // from the step into the room
  const NEXT_IN_LINE = 0.85;      // how far apart people in a line walk
  const HAND_OVER = 1;            // so long two people have the door together. Then the first one walks on

  // People nobody has seen before. Long coats, and hats against the cold.
  const inCoat = (number, coat, pants, more) => ({ ...People.make(number, "street", "shoes"), cut: "suit", top: coat, bottom: pants, glasses: false, ...more });
  const HAS_DOG = CLASSMATES.find(one => one.habit === "dog");
  const GUESTS = {
    first: inCoat(9051, "#3d6fa8", "#2f2a3a", { hairdo: "short", hair: "#b9b4b8", glasses: true, hat: "doorsKnit" }),
    last:  inCoat(9055, "#e39a2d", "#3a5580", { hairdo: "braids", hair: "#1f1720", skin: "#e0a878" }),
    rolls: { ...inCoat(9053, "#d9567a", "#2f2a3a", { hairdo: "tail", skin: "#cf935f" }), legs: "wheels" },
    mate:  inCoat(9056, "#2f8f83", "#4a4a5a", { hairdo: HAS_DOG.hairdo, hair: HAS_DOG.hair, skin: HAS_DOG.skin, glasses: HAS_DOG.glasses })
  };
  // The neighbor who opens the door on the pages. When you start, she is still there.
  const HELPER = inCoat(9052, "#7a5bb0", "#3a5580", { hairdo: "curls", hair: "#2a1a1c", skin: "#9a5f38" });

  // at: when they start down the street. way: how long they walk. spot: where they stay in the doorway, so you can see them.
  // mitten: whoever came in last turns around and has the door when you let go. The one before walks on into the room.
  const BY_THE_DOOR = [66, 0.94];
  const COMING = [
    { who: [HELPER], at: -20, way: 5, spot: BY_THE_DOOR, mitten: "#ffd23f" },                      // she is inside already
    { who: ["beto"], at: 2, way: 5.6, waits: 1.6, shout: "Don Beto!", say: "Cold. Nice door.", by: "beto", spot: BY_THE_DOOR, brings: "wheel", mitten: "#4c86c6" },
    { who: ["dad", "girl", "dino", "xavier", "tia"], at: 9, way: 6.2, shout: "Xavier!", say: "It's warm in here!", by: "xavier", stamps: "xavier", spots: { xavier: [20, 1.02] } },
    { who: [GUESTS.mate], at: 16.6, way: 5.4 },                      // somebody from your class, the one who always brings the dog
    { who: [GUESTS.first], at: 20.5, way: 5.4, shout: "¡Pásale!", say: "¡Pásale! Come in, it's warm.", spot: BY_THE_DOOR, mitten: "#fff4e1" },
    { who: [GUESTS.last], at: 33, way: 5.6, shout: "¡Pásale!", spot: BY_THE_DOOR, mitten: "#17b890" }
  ];
  const WHILE_YOU_REST = [{ who: [GUESTS.rolls], at: -2.4, way: 5.6, shout: "¡Pásale!" }];
  const LAST_IN = { at: 2.5, way: 18, waits: 99, far: 5 };      // Doña Meche. She stops at the step until she is ready
  const STOPS = { early: 26, inside: -40 };                       // she stops a little to the left of the door, so you see Xavier. Then she stands inside, next to him

  const GUST = { at: 29.5, long: 3.4 };                           // the wind leans on the door
  const TIRED_AT = 39;

  // The dog comes along with somebody from your class, and then it stays at the door with you.
  // The wind takes the hat of the man with the glasses. Guess who wears it now.
  const DOG_COMES = { at: 17.3, way: 5.4, sits: 1.3 };
  const HAT = { off: GUST.at + 0.6, flies: 1.5, laugh: 3.2 };

  // An answer changes nothing else. Nobody walks faster because of it, and the door stays open anyway.
  const ANSWER = {
    snow: 0.9, scarf: 1.3, wave: 1.7, dog: 1.3, lid: 1.1, puff: 0.7,       // so many seconds each one takes
    newSnow: 9,                                                          // so long until there is snow on you again
    wiggle: 60, again: 1                                                 // the thumb that holds the door may wiggle, too: so far, and once a second
  };

  // Everybody who has the door for a while, in this order. from: when they are inside and turn around.
  const KEEPERS = COMING.filter(one => one.mitten);
  KEEPERS.forEach((one, i) => {
    one.from = one.at + one.way + (one.waits || 0) + GOING_IN;
    if (i > 0) KEEPERS[i - 1].leaves = one.from + HAND_OVER;
  });


  // ==========================================================
  //  2. WHERE THINGS STAND
  //  Asked again in every picture, because a phone can turn.
  // ==========================================================

  function places(box) {
    const up = box.upright, u = up ? 1.22 : 1, wide = 156 * u, tall = 262 * u;
    const floor = box.bottom - (up ? 262 : 100), door = box.left + box.wide * (up ? 0.36 : 0.51);              // on a tall phone the door is more to the left, so all of you fits next to it
    const corner = box.left + box.wide * (up ? 0.125 : box.wide > 1000 ? 0.3 : 0.2), size = 1.55 * u, near = floor + 34 * u;
    return {
      u, wide, tall, floor, door, size, near, corner,
      hinge: door + wide / 2,
      far: { x: box.left + box.wide * (up ? 0.07 : 0.12), y: near - 124 * size },     // where the street gets so small that you can't see it
      turn: corner - 44 * u,                                                        // here people come around the corner
      twoTurn: up ? box.left + 165 : corner - 44 * u, beside: up ? 56 : 74,         // two next to each other need more room at the corner of a tall phone
      step: door - 14 * u, roof: floor - 640 * u
    };
  }

  // A place on the way to the door. part 0 is far down the street, 1 is the step. size gets bigger as they come closer.
  function onTheWay(at, part, far = 3.3) {
    const BEND = 0.6, away = part < BEND ? Math.pow(far, 1 - part / BEND) : 1, along = Math.max(0, (part - BEND) / (1 - BEND));
    return { x: at.far.x + (at.turn - at.far.x) * Math.pow(1 / away, at.swing || 1) + (at.step - at.turn) * along, y: at.far.y + (at.near - at.far.y) / away, size: at.size / away };
  }

  // A place on the door. along: 0 at the hinge, 1 at the edge. high: 0 at the floor, 1 at the top. turned: 0 is shut, 180 is wide open.
  function onDoor(at, along, high, turned) {
    const angle = turned * Math.PI / 180, out = Math.sin(angle) * along;
    return { x: at.hinge - Math.cos(angle) * at.wide * along, y: at.floor + out * at.wide * 0.3 - at.tall * high * (1 + out * 0.17) };
  }


  // ==========================================================
  //  3. THE WINTER STREET. Painted once.
  // ==========================================================

  function melt(pen, top, bottom, list) {
    const made = pen.createLinearGradient(0, top, 0, bottom);
    list.forEach((color, i) => made.addColorStop(i / (list.length - 1), color));
    return made;
  }
  function shape(pen, color, points) {
    pen.beginPath();
    kit.polygon(pen, points);
    pen.fillStyle = color;
    pen.fill();
  }

  function paintStreet(pen, box) {
    const at = places(box);
    pen.fillStyle = melt(pen, Math.max(box.top, at.roof - 200), at.far.y + 20, ["#7f9ccb", "#b9cbe6", "#f7dcc4"]);
    pen.fillRect(box.left, box.top, box.wide, box.tall);
    kit.glow(pen, at.far.x, at.far.y - 20, 260 * at.u, "255, 226, 178", 0.9);
    paintFarHouses(pen, box, at);
    paintGround(pen, box, at);
    paintAcross(pen, box, at);
    paintSideWall(pen, at);
    paintFront(pen, box, at);
    paintDoorway(pen, at);
    paintSnow(pen, box, at);
  }

  function paintFarHouses(pen, box, at) {
    for (let i = 0; i < 7; i++) {
      const wide = 34 + kit.hash(i, 41) * 26, tall = 46 + kit.hash(i, 42) * 60, x = at.far.x - 130 + i * 40;
      kit.box(pen, x, at.far.y - tall, wide, tall + 14, kit.pick(["#8c86ad", "#a08fb0", "#7d83ad"], i, 43));
      kit.box(pen, x - 2, at.far.y - tall - 5, wide + 4, 6, "#eef3fb");
      for (let k = 0; k < 2; k++) kit.box(pen, x + 8 + k * 14, at.far.y - tall + 14, 7, 10, "#ffdf9a");
    }
  }

  // The sidewalk goes down the side street and around the corner. The road is on the left and in front of you.
  function paintGround(pen, box, at) {
    kit.box(pen, box.left, at.far.y, box.wide, box.bottom - at.far.y, "#c9cbdc");
    const curb = at.near + 62 * at.u, bend = at.turn - 120 * at.u;
    shape(pen, "#777a98", [at.far.x - 6, at.far.y, at.far.x, at.far.y, bend, curb - 34, bend + 60, curb, box.right, curb, box.right, box.bottom, box.left - 400, box.bottom]);
    for (const [wide, color] of [[20, INK], [13, "#e9ecf6"]]) {
      pen.beginPath();
      pen.moveTo(at.far.x, at.far.y + 2);
      pen.lineTo(bend, curb - 34);
      pen.quadraticCurveTo(bend + 14, curb, bend + 80, curb);
      pen.lineTo(box.right + 20, curb);
      pen.lineWidth = wide;
      pen.strokeStyle = color;
      pen.stroke();
    }
    pen.save();
    pen.globalAlpha = 0.5;
    for (let x = at.corner - 40; x < box.right + 60; x += 118 * at.u) kit.line(pen, x + 14, at.floor + 4, x - 26, curb - 10, 2.5, "#8f90ab");
    kit.line(pen, at.corner - 10, at.near + 14 * at.u, box.right, at.near + 14 * at.u, 2.5, "#8f90ab");
    pen.restore();
  }

  // Across the street: the little taqueria. Its window is warm, and a small TV is on in there.
  function paintAcross(pen, box, at) {
    const side = box.left - 60, high = 300 * at.u, low = 62 * at.u;
    const spot = (part, up) => [side + (at.far.x - 26 - side) * part, at.far.y + (low - (low + high) * up) * (1 - part)];
    const piece = (color, a, b, down, up) => shape(pen, color, [...spot(a, down), ...spot(b, down), ...spot(b, up), ...spot(a, up)]);
    piece(INK, 0, 0.9, -0.02, 1.03);
    piece("#2f8f83", 0, 0.88, 0, 1);
    piece("#eef3fb", 0, 0.9, 0.97, 1.03);
    piece("#ffd98a", 0.34, 0.74, 0.2, 0.52);
    piece("#4c86c6", 0.56, 0.68, 0.34, 0.47);
    piece("#fff4e1", 0.58, 0.66, 0.36, 0.45);
    for (let i = 0; i < 8; i++) piece(i % 2 ? "#fff4e1" : "#e4572e", 0.28 + i * 0.065, 0.28 + (i + 1) * 0.065, 0.52, 0.66);
    piece("#eef3fb", 0.27, 0.81, 0.655, 0.69);
  }

  const BRICK = "#b4583f";
  function paintBricks(pen, x, y, wide, tall, color, salt) {
    kit.box(pen, x, y, wide, tall, color);
    for (let row = 0; row * 17 < tall - 15; row++) {                   // whole rows only, so no brick sticks out at the bottom
      const top = y + row * 17;
      for (let left = x - (row % 2) * 24; left < x + wide; left += 48) {
        const dice = kit.hash(Math.round(left - x) + row * 91, salt);
        if (dice > 0.34) continue;
        const from = Math.max(x, left), to = Math.min(x + wide, left + 45);
        if (to > from) kit.box(pen, from, top + 1, to - from, 14, dice > 0.18 ? kit.lighter(color, 0.12) : kit.darker(color, 0.12));
      }
      kit.box(pen, x, top + 15.5, wide, 1.8, kit.darker(color, 0.24));
    }
  }

  // The wall that runs down the side street. The farther away, the smaller.
  function paintSideWall(pen, at) {
    const end = 0.8, spot = (part, up) => { const x = at.corner + (at.far.x - at.corner) * part, foot = at.floor + (at.far.y + 4 - at.floor) * part, head = at.roof + (at.far.y - 40 - at.roof) * part; return [x, foot + (head - foot) * up]; };
    const piece = (color, a, b, down, up) => shape(pen, color, [...spot(a, down), ...spot(b, down), ...spot(b, up), ...spot(a, up)]);
    piece(INK, 0, end + 0.02, 0, 1.01);
    piece("#7d3c3f", 0, end, 0.004, 1);
    piece("#6c3340", 0, end, 0.004, 0.1);
    for (const [a, b] of [[0.14, 0.28], [0.4, 0.5], [0.6, 0.67]]) for (const down of [0.2, 0.56]) {
      piece(INK, a - 0.02, b + 0.015, down - 0.012, down + 0.2);
      piece(down < 0.4 ? "#ffd98a" : "#93a8cf", a, b, down, down + 0.185);
      piece("#eef3fb", a - 0.025, b + 0.02, down - 0.03, down);
    }
  }

  function paintFront(pen, box, at) {
    const { u } = at, wide = box.right - at.corner + 40;
    pen.save();
    pen.lineJoin = "round";
    paintBricks(pen, at.corner, Math.max(at.roof, box.top - 20), wide, at.floor - Math.max(at.roof, box.top - 20), BRICK, 44);
    kit.box(pen, at.corner, at.floor - 40 * u, wide, 40 * u, "#8d8fae");                                   // the stone foot of the house
    kit.box(pen, at.corner, at.floor - 42 * u, wide, 4, INK);
    kit.box(pen, at.corner, at.floor - 38 * u, wide, 5, "#b4b6cf");
    for (let i = 0; i < 4; i++) paintUpperWindow(pen, at.corner + (66 + i * 168) * u, at.floor - 610 * u, u, i);
    paintBigWindow(pen, box, at);
    kit.inked(pen, () => kit.roundBox(pen, at.corner - 16, at.roof - 26 * u, wide + 40, 34 * u, 6), "#d8b48c", 5, INK);
    kit.line(pen, at.corner, at.roof, at.corner, at.floor, 5, INK);
    kit.line(pen, at.corner - 2, at.floor, box.right + 20, at.floor, 5, INK);
    pen.restore();
  }

  function paintUpperWindow(pen, x, y, u, i) {
    kit.toy(pen, () => kit.roundBox(pen, x, y, 96 * u, 138 * u, 10), i % 3 === 1 ? "#93a8cf" : "#ffd98a", 5, INK, () => {
      kit.box(pen, x, y, 96 * u, 26 * u, "rgba(43, 27, 51, .16)");
      if (i % 3 !== 1) for (const side of [0, 72]) kit.box(pen, x + side * u, y, 24 * u, 138 * u, "#e07a55");           // curtains
      kit.box(pen, x + 45 * u, y, 6 * u, 138 * u, "#f4e3cd");
      kit.box(pen, x, y + 62 * u, 96 * u, 6 * u, "#f4e3cd");
    });
    kit.inked(pen, () => kit.roundBox(pen, x - 10 * u, y + 134 * u, 116 * u, 14 * u, 4), "#d8b48c", 4, INK);
    kit.inked(pen, () => { pen.moveTo(x - 8 * u, y + 136 * u); pen.quadraticCurveTo(x + 10 * u, y + 118 * u, x + 46 * u, y + 126 * u); pen.quadraticCurveTo(x + 84 * u, y + 116 * u, x + 104 * u, y + 136 * u); pen.closePath(); }, "#f7faff", 3.5, INK);
  }

  // The big studio window: frosted at the bottom, and warm behind it.
  function paintBigWindow(pen, box, at) {
    const { u } = at, x = at.hinge + 176 * u, y = at.floor - 262 * u, wide = 330, tall = 196 * u;
    if (x > box.right - 30) return;
    kit.toy(pen, () => kit.roundBox(pen, x, y, wide, tall, 8), "#ffd991", 6, INK, () => {
      kit.glow(pen, x + wide * 0.45, y + tall * 0.4, 190, "255, 246, 214", 0.9);
      for (const [px, tint] of [[60, "#c98f6a"], [128, "#b57e76"], [214, "#c79468"], [286, "#a98285"]]) {                  // people behind the frosted glass
        shape(pen, tint, [x + px - 30, y + tall, x + px - 20, y + tall - 62, x + px + 20, y + tall - 62, x + px + 30, y + tall]);
        kit.inked(pen, () => kit.circle(pen, x + px, y + tall - 80, 18), tint, 0.01, tint);
      }
      kit.box(pen, x, y + tall * 0.42, wide, tall, "rgba(255, 246, 226, .5)");
      shape(pen, "rgba(255, 255, 255, .3)", [x + 40, y, x + 96, y, x + 20, y + tall, x - 36, y + tall]);
      kit.box(pen, x + wide / 2 - 4, y, 8, tall, "#17706a");
    });
    kit.inked(pen, () => kit.roundBox(pen, x - 12, y + tall - 4, wide + 24, 16, 4), "#17706a", 5, INK);
    kit.inked(pen, () => { pen.moveTo(x - 8, y + tall - 3); pen.quadraticCurveTo(x + 60, y + tall - 24, x + 150, y + tall - 11); pen.quadraticCurveTo(x + 260, y + tall - 26, x + wide + 8, y + tall - 3); pen.closePath(); }, "#f7faff", 4, INK);
  }

  // Through the open door: a warm room, mats from wall to wall, and the window with a clean spot in front of it.
  function paintDoorway(pen, at) {
    const { u, wide, tall, floor } = at, left = at.door - wide / 2, top = floor - tall;
    kit.inked(pen, () => kit.roundBox(pen, left - 17 * u, top - 68 * u, wide + 34 * u, tall + 68 * u, 10), "#17706a", 6, INK);
    kit.toy(pen, () => kit.roundBox(pen, left, top - 52 * u, wide, 42 * u, 6), "#ffe9b8", 5, INK, () => window.MorganRoom && MorganRoom.paintSmallX(pen, at.door, top - 31 * u, 28 * u, INK));
    pen.save();
    pen.beginPath();
    pen.rect(left, top, wide, tall);
    pen.clip();
    pen.fillStyle = melt(pen, top, floor, ["#ffe0a0", "#fff0cd", "#ffd592"]);
    pen.fillRect(left, top, wide, tall);
    kit.glow(pen, at.door, top + tall * 0.34, 150 * u, "255, 252, 232", 1);
    kit.inked(pen, () => { pen.moveTo(at.door + 12 * u, floor - 84 * u); pen.lineTo(at.door + 12 * u, floor - 160 * u); pen.arc(at.door + 37 * u, floor - 160 * u, 25 * u, Math.PI, 0); pen.lineTo(at.door + 62 * u, floor - 84 * u); pen.closePath(); }, "#cfe3f5", 3, "#b98a55");
    kit.box(pen, left, floor - 74 * u, wide, 74 * u, "#c5a98a");
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3), y = floor - (62 - row * 21) * u, size = 0.62 + row * 0.2;
      People.mat(pen, left + (i % 3 * 60 + 22 - row * 8) * u, y, size * u * 0.8, ["#e4572e", "#17b890", "#7a5bb0", "#4c86c6", "#f2b134"][(i * 2 + row) % 5]);
    }
    pen.restore();
    kit.inked(pen, () => pen.rect(left, top, wide, tall), "rgba(0, 0, 0, 0)", 5, INK);
    kit.inked(pen, () => kit.roundBox(pen, left - 26 * u, floor - 4 * u, wide + 52 * u, 16 * u, 4), "#e3d2bd", 5, INK);        // one step
    kit.inked(pen, () => kit.polygon(pen, [left - 20 * u, floor - 2 * u, left + 70 * u, floor - 2 * u, left + 58 * u, floor + 30 * u, left - 44 * u, floor + 30 * u]), "#d99b5c", 4, INK);        // and a ramp for wheels
  }

  // The warm light on the sidewalk. bright is 0 when the door is shut.
  function drawSpill(brush, at, bright) {
    const { u, wide, floor } = at, left = at.door - wide / 2;
    if (bright > 0.02) shape(brush, "rgba(255, 214, 128, " + 0.5 * bright + ")", [left + 4, floor + 12 * u, left + wide, floor + 12 * u, left + wide + 20 * u, floor + 92 * u, left - 70 * u, floor + 92 * u]);
  }

  // Snow lies on the curb, in the corners and at the bottom of the picture.
  function paintSnow(pen, box, at) {
    const { u } = at, heap = (x, y, wide, tall) => kit.toy(pen, () => {
      pen.moveTo(x, y);
      pen.bezierCurveTo(x + wide * 0.08, y - tall * 0.9, x + wide * 0.26, y - tall, x + wide * 0.4, y - tall * 0.72);
      pen.bezierCurveTo(x + wide * 0.55, y - tall * 1.25, x + wide * 0.8, y - tall * 1.05, x + wide * 0.86, y - tall * 0.5);
      pen.quadraticCurveTo(x + wide * 0.97, y - tall * 0.5, x + wide, y);
      pen.closePath();
    }, "#f7faff", 5, INK, () => { pen.fillStyle = "#c3d0ea"; pen.beginPath(); pen.ellipse(x + wide * 0.62, y + 4, wide * 0.52, tall * 0.42, -0.04, 0, TAU); pen.fill(); });
    heap(at.hinge + 158 * u, at.floor + 12 * u, 190 * u, 34 * u);
    heap(at.corner + 6 * u, at.floor + 8 * u, 46 * u, 26 * u);
    const curb = at.near + 66 * u;
    heap(at.door - 170 * u, curb + 26 * u, 230 * u, 44 * u);
    heap(at.hinge + 90 * u, curb + 34 * u, 330 * u, 58 * u);
    heap(at.turn - 210 * u, curb + 10 * u, 120 * u, 36 * u);
    if (!box.upright) return;
    for (const [x, y, wide] of [[40, 150, 90], [300, 176, 120], [470, 132, 70], [150, 208, 60]]) { pen.beginPath(); pen.ellipse(box.left + x, curb + y - 40, wide, 9, 0, 0, TAU); pen.fillStyle = "#aeb8d6"; pen.fill(); }
  }


  // ==========================================================
  //  4. THE DOOR AND THE MITTENS
  // ==========================================================

  const OPEN = 114, A_HAND = 13, SHUT = 0;         // how far the door is turned

  // A wooden door with frosted glass. You can see through the paper-thin side of it when it stands open.
  function drawDoor(brush, at, turned, glass) {
    const spot = (along, high) => { const { x, y } = onDoor(at, along, high, turned); return [x, y]; };
    const piece = (a, b, low, high) => kit.polygon(brush, [...spot(a, low), ...spot(b, low), ...spot(b, high), ...spot(a, high)]);
    const [x0, y0] = spot(1, 0), [x1, y1] = spot(1, 1), thick = turned > 8 ? 9 * at.u : 0;
    if (thick) kit.inked(brush, () => kit.polygon(brush, [x0, y0, x0 + thick, y0 - 3, x1 + thick, y1 + 3, x1, y1]), "#8a4f2c", 4, INK);
    kit.inked(brush, () => piece(0, 1, 0.012, 1), "#c9803f", 5, INK);
    kit.inked(brush, () => piece(0.13, 0.87, 0.36, 0.92), "#ffeecb", 4, INK);
    if (glass) {
      brush.save();
      brush.beginPath();
      piece(0.13, 0.87, 0.36, 0.92);
      brush.clip();
      glass();
      brush.restore();
      kit.inked(brush, () => piece(0.13, 0.87, 0.36, 0.92), "rgba(0, 0, 0, 0)", 4, INK);
    }
    kit.inked(brush, () => piece(0.13, 0.87, 0.06, 0.28), "#b06a30", 3.5, INK);
    kit.inked(brush, () => piece(0.6, 0.92, 0.305, 0.335), "#ffd23f", 3, INK);
  }

  // A round, warm mitten. angle turns it, side is where the thumb is.
  function drawMitten(brush, x, y, size, color, angle = 0, side = 1) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(angle);
    brush.scale(size * side, size);
    kit.inked(brush, () => kit.roundBox(brush, -6, 2, 10, 17, 5), color, 3, INK);
    kit.inked(brush, () => kit.roundBox(brush, -11, -14, 20, 27, 9), color, 3, INK);
    kit.line(brush, -6, -7, -6, 3, 2.6, "rgba(255, 255, 255, .5)");
    brush.restore();
  }

  // A thick coat sleeve from the shoulder to the hand.
  function drawSleeve(brush, from, to, wide, color) {
    brush.save();
    brush.lineCap = "round";
    for (const [more, paint] of [[5, INK], [0, color]]) {
      brush.beginPath();
      brush.moveTo(from.x, from.y);
      brush.quadraticCurveTo((from.x + to.x) / 2, Math.max(from.y, to.y) + wide * 0.35, to.x, to.y);
      brush.lineWidth = wide + more;
      brush.strokeStyle = paint;
      brush.stroke();
    }
    brush.restore();
  }


  // ==========================================================
  //  5. PEOPLE IN WINTER, AND A DOG
  // ==========================================================

  const KIDS = { xavier: 0.62, girl: 0.62, dino: 0.62, fourth: 0.62 };
  const SCARVES = { beto: "#e4572e", dad: "#f2b134", girl: "#d9567a", dino: "#f2b134", xavier: "#17b890", tia: "#7a5bb0", vanessa: "#ffd23f", margarita: "#e4572e", vero: "#17b890", you: "#e4572e" };

  // Where a head is, and how big. headSpot of neighbors.js has to draw somebody to find out, so we ask once for each pose and keep it.
  const HEADS = new Map();
  function headNow(who, pose, x, y, size, way = 1) {
    if (!HEADS.has(who)) HEADS.set(who, {});
    const known = HEADS.get(who), head = known[pose] = known[pose] || headSpot(who, pose, 0, 0) || { x: 0, y: -80, size: 0.3 };
    return { x: x + head.x * size * way, y: y + head.y * size, size: head.size * size };
  }

  function drawBundled(brush, who, pose, x, y, t, size, more = {}) {
    drawShadow(brush, x, y, size * (KIDS[who] || 1), size);
    if (!drawPerson(brush, who, pose, x, y, t, { size, ...more })) return false;
    const way = more.flip ? -1 : 1, head = headNow(who, pose, x, y, size, way), chin = head.y + 66 * head.size;
    if (wearsScarf(who)) drawScarf(brush, head.x * 0.6 + x * 0.4, y - (y - chin) * 0.85, head.size * 3.6, way, SCARVES[who] || (who.top === "#d9567a" ? "#ffd23f" : "#e4572e"), t, more.flap || 0);
    if (!more.warm) drawBreath(brush, head.x + 58 * head.size * way, head.y + 44 * head.size, head.size * 3.5, way, t + x * 0.01);
    return true;
  }
  function drawShadow(brush, x, y, wide, tall = wide) {
    brush.fillStyle = "rgba(43, 27, 51, .2)";
    brush.beginPath();
    brush.ellipse(x, y + 1, 26 * wide, 6 * tall, 0, 0, TAU);
    brush.fill();
  }

  // A drawing, Xochi or a flipbook has no neck for a scarf.
  function wearsScarf(who) {
    const one = who === "you" ? heroNow() : null;
    return !one || Boolean(one.look) || ["margarita", "vanessa", "vero"].includes(one.id);
  }

  // flap: 0 it hangs down, 1 the wind has it.
  function drawScarf(brush, x, y, size, way, color, t, flap) {
    const blow = calmMotion ? 0 : Math.sin(t * 3) * 3, flutter = calmMotion ? 0 : Math.sin(t * 21) * 0.3;
    brush.save();
    brush.translate(x, y);
    brush.scale(size * way, size);
    brush.save();
    brush.translate(-8, 3);
    brush.rotate(flap * (0.95 + flutter));
    brush.scale(1 + flap * 0.5, 1);
    kit.inked(brush, () => { brush.moveTo(0, -3); brush.quadraticCurveTo(-10, 3 + blow, -17, 13 + blow); brush.lineTo(-8, 17 + blow); brush.quadraticCurveTo(0, 9, 7, 1); brush.closePath(); }, kit.darker(color, 0.14), 2.4, INK);
    brush.restore();
    kit.inked(brush, () => kit.roundBox(brush, -12, -4.5, 24, 10, 5), color, 2.4, INK);
    brush.restore();
  }

  // Breath you can see: a small cloud that grows and is gone.
  function drawBreath(brush, x, y, size, way, t) {
    if (calmMotion) return;
    const part = (t % 2.6) / 1.5;
    if (part > 1) return;
    brush.fillStyle = "rgba(255, 255, 255, " + 0.75 * (1 - part) + ")";
    brush.beginPath();
    kit.circle(brush, x + part * 15 * size * way, y - part * 6 * size, (2.5 + part * 5) * size);
    kit.circle(brush, x + (part * 22 + 5) * size * way, y - (part * 9 + 2) * size, (1.8 + part * 3.4) * size);
    brush.fill();
  }

  // The first picture of somebody takes a phone a blink longer. So we look for all the heads before the room opens. Nobody sees it.
  function meetEverybody(people, pose) {
    HEADS.clear();                                    // maybe you are somebody else today
    people.forEach(who => headNow(who, pose, 0, 0, 1));
  }

  // Doña Meche: a thick shawl, a pot of soup in her arms, and the green mat under one of them. The shawl ends under her chin, so you see her smile.
  // lid: 0 to 1, how high the lid of the pot jumps.
  function drawMeche(brush, x, y, t, size, walks, hasPot = true, lid = 0) {
    const green = matColor("meche"), sway = walks ? Math.sin(t * 2.2) * 1.6 : 0, head = headNow("meche", walks ? "walk" : "stand", x, y, size);
    drawShadow(brush, x, y, size);
    if (!drawPerson(brush, "meche", walks ? "walk" : "stand", x, y, walks ? t * 0.42 : t, { size })) return;
    brush.save();
    brush.translate(x, y + sway);
    brush.scale(size, size);
    drawRolledMat(brush, -20, -40, 1, green, -0.12);
    kit.toy(brush, () => { brush.moveTo(-12, -51); brush.quadraticCurveTo(2, -46, 15, -51); brush.quadraticCurveTo(25, -42, 22, -27); brush.quadraticCurveTo(2, -19, -19, -27); brush.quadraticCurveTo(-22, -42, -12, -51); brush.closePath(); }, "#b3213a", 2.6, INK, () => {
      for (const [dy, color] of [[-37, "#ffd23f"], [-31, "#f4efe6"]]) kit.line(brush, -24, dy, 26, dy, 2.6, color);
    });
    if (hasPot) drawPot(brush, 11, -32, 1, t, lid);
    for (const hx of [-3, 25]) kit.inked(brush, () => kit.circle(brush, hx, -36, 4), (NEIGHBORS.meche || {}).skin || "#b97a4a", 2.2, INK);
    brush.restore();
    drawBreath(brush, head.x + 58 * head.size, head.y + 44 * head.size, size, 1, t + 1);
  }

  function drawPot(brush, x, y, size, t, jump = 0) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    kit.toy(brush, () => kit.roundBox(brush, -14, -10, 28, 20, 5), "#4c86c6", 2.6, INK, () => { kit.box(brush, -14, 3, 28, 8, "#3a6ba6"); kit.box(brush, -10, -7, 3, 12, "rgba(255, 255, 255, .6)"); });
    const lid = (calmMotion ? 0 : Math.max(0, Math.sin(t * 6)) * 1.4) + jump * 4.5;
    kit.inked(brush, () => kit.roundBox(brush, -16, -14.5 - lid, 32, 6, 3), "#6ba4dc", 2.6, INK);
    kit.inked(brush, () => kit.circle(brush, 0, -17 - lid, 2.8), "#ffd23f", 2.2, INK);
    brush.strokeStyle = "rgba(255, 255, 255, .7)";
    brush.lineWidth = 2.6;
    brush.beginPath();
    for (const sx of [7, 13]) { const w = Math.sin(t * 2 + sx) * 2.5; brush.moveTo(sx, -19); brush.quadraticCurveTo(sx + 4 + w, -24, sx + 5 - w * 0.4, -30); }
    brush.stroke();
    brush.restore();
  }

  function drawRolledMat(brush, x, y, size, color, angle) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(angle);
    brush.scale(size, size);
    kit.inked(brush, () => kit.roundBox(brush, -8, -8, 48, 14, 6), color, 2.6, INK);
    kit.inked(brush, () => kit.circle(brush, -6, -1, 8), kit.lighter(color, 0.2), 2.6, INK);
    kit.inked(brush, () => kit.circle(brush, -6, -1, 3.2), color, 1.8, kit.darker(color, 0.5));
    brush.restore();
  }

  function drawWheel(brush, x, y, r) {
    brush.beginPath();
    kit.circle(brush, x, y, r);
    for (const [wide, color] of [[r * 0.3 + 4, INK], [r * 0.3, "#5d5a70"]]) { brush.lineWidth = wide; brush.strokeStyle = color; brush.stroke(); }
    brush.beginPath();
    for (let i = 0; i < 6; i++) { const turn = i * TAU / 6; brush.moveTo(x, y); brush.lineTo(x + Math.cos(turn) * r * 0.85, y + Math.sin(turn) * r * 0.85); }
    brush.lineWidth = 1.6;
    brush.strokeStyle = "#e9ecf6";
    brush.stroke();
    kit.inked(brush, () => kit.circle(brush, x, y, r * 0.2), "#ffd23f", 2, INK);
  }

  // A warm knitted hat with a big pompom. It fits on every head, like the hats of neighbors.js: 0, 0 is the middle of the head.
  HATS.doorsKnit = b => {
    const { toy, oval, bend, roundBox, shade } = HeroKit;
    toy(b, "#ffd23f", () => { b.moveTo(-58, -22); b.bezierCurveTo(-60, -86, -28, -112, 4, -112); b.bezierCurveTo(36, -112, 68, -86, 66, -22); b.closePath(); },
      () => { shade(b, -10, -50, 66, 66); bend(b, [-70, -58, 4, -74, 78, -58], 13, "#e4572e"); bend(b, [-70, -84, 4, -100, 78, -84], 8, CREAM); });
    toy(b, "#e4572e", () => roundBox(b, -67, -40, 142, 30, 14), () => { for (let x = -50; x < 70; x += 20) bend(b, [x, -38, x - 2, -25, x, -12], 5, "#b93f1f"); });
    toy(b, CREAM, () => oval(b, 4, -120, 23, 21), () => shade(b, -2, -127, 22, 20));
  };
  function drawHat(brush, { x, y, size, turn = 0, way = 1 }) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size * way, size);
    brush.rotate(turn);
    brush.lineCap = brush.lineJoin = "round";
    HATS.doorsKnit(brush);
    brush.restore();
  }

  // The dog. Lines from here to there, and how wide: first the body, then the legs. head and tail are places.
  const DOG = {
    trot:  { bones: [[-13, -21, 11, -23, 15], [-12, -15, -12, -3, 6], [-9, -14, -9, -3, 6], [9, -15, 9, -3, 6], [12, -16, 12, -3, 6]], head: [21, -36], tail: [-20, -24, -29, -37] },
    sit:   { bones: [[-8, -11, 5, -28, 16], [-9, -7, -1, -4, 9], [3, -24, 6, -3, 6], [9, -26, 12, -3, 6]], head: [11, -44], tail: [-16, -6, -28, -14] },
    sleep: { bones: [[-13, -9, 9, -9, 17], [-10, -4, 0, -3, 6], [10, -4, 25, -3, 6]], head: [22, -11], tail: [-21, -7, -31, -3] }
  };
  // looks: 1 to the right, -1 to the left. glad: 0 to 1. hat: it wears the knitted hat, and hop makes the hat jump.
  function drawDog(brush, x, y, size, pose, t, looks, { glad = 0, hat = false, hop = 0, air = 0 } = {}) {
    const dog = DOG[pose], [hx, hy] = dog.head, [tx, ty, endX, endY] = dog.tail, sleeps = pose === "sleep";
    const wag = calmMotion || sleeps ? 0 : Math.sin(t * (8 + glad * 10)) * (3 + glad * 4), up = calmMotion ? 0 : pose === "trot" ? Math.abs(Math.sin(t * 11)) * 3 : Math.abs(Math.sin(glad * Math.PI * 2)) * 7;
    const legs = dog.bones.map(([x1, y1, x2, y2, wide], i) => pose === "trot" && i > 0 ? [x1, y1, x2 + Math.sin(t * 11 + i * 2.4) * 7, y2, wide] : [x1, y1, x2, y2, wide]);
    const lines = [[tx, ty, endX + wag, endY - glad * 5, 5], ...legs, [hx, hy, hx + 1, hy, 19], [hx + 6, hy + 3, hx + 12, hy + 4, 9]];
    drawShadow(brush, x, y, size * 0.9, size);
    brush.save();
    brush.translate(x, y - up * size);
    brush.scale(size * looks, size * (1 + air * 0.08));
    brush.lineCap = brush.lineJoin = "round";
    for (const [more, color] of [[6, INK], [0, "#d58b46"]]) for (const [x1, y1, x2, y2, wide] of lines) kit.line(brush, x1, y1, x2, y2, wide + more, color);
    kit.line(brush, hx + 7, hy + 5, hx + 11, hy + 5, 6, "#fbe3c2");
    if (hat) drawHat(brush, { x: hx - 1, y: hy - 5 - hop * 9, size: 0.235, turn: -0.12 });
    kit.line(brush, hx - 6, hy - 3, hx - 10, hy + 9, 10, INK);                                       // one floppy ear
    kit.line(brush, hx - 6, hy - 3, hx - 10, hy + 8, 5.5, "#8a4f2a");
    if (sleeps) kit.line(brush, hx + 2, hy + 1, hx + 6, hy + 1, 2, INK);
    for (const [dx, dy, r] of [[4, -1, sleeps ? 0 : 1.9], [15.5, 2, 2.6]]) { brush.fillStyle = INK; brush.beginPath(); kit.circle(brush, hx + dx, hy + dy, r); brush.fill(); }
    if (glad > 0 && !sleeps) kit.inked(brush, () => brush.ellipse(hx + 8, hy + 11, 2.6, 4, 0, 0, TAU), "#ff8fa8", 1.8, INK);
    brush.restore();
  }


  // ==========================================================
  //  6. EVERY TOUCH GETS AN ANSWER
  //  Holding a door is slow. So the picture answers each touch at once:
  //  the snow falls off you, somebody waves, your scarf flaps.
  //  Touch somebody, and that one answers. Doña Meche has her hands
  //  full, so only the lid of her pot says hello.
  // ==========================================================

  const noAnswers = () => ({ snow: -9, scarf: -9, dog: -9, lid: -9 });
  const answerNow = (room, name) => { const part = (room.time - room.my.since[name]) / ANSWER[name]; return part < 1 ? Math.sin(Math.PI * Math.min(1, Math.sqrt(part))) : 0; };        // quickly up, slowly down
  const waves = (room, who) => room.time - (room.my.waves.get(who) ?? -9) < ANSWER.wave;

  function touched(room, x, y) {
    const { my } = room, at = places(room.box), people = peopleNow(room, at);
    if (x !== undefined) my.puffs = [...my.puffs.slice(-4), { x, y, since: room.time }];
    const one = x === undefined ? null : whoIsThere(room, at, people, x, y), who = one ? one.who : "";
    if (who === "dog") return answer(room, "dog", "boing");
    if (who === "meche") return answer(room, "lid", "lid");
    if (one && who !== "you" && canWave(room, one)) return wave(room, who);
    if (my.snow > 0.4) { my.snow = 0; return answer(room, "snow", "paper"); }
    my.turn = !my.turn;
    const near = people.filter(one => canWave(room, one)).sort((a, b) => farFrom(room, a, x, at) - farFrom(room, b, x, at))[0];
    if (near && my.turn && who !== "you") wave(room, near.who); else answer(room, "scarf", "ribbon");
  }
  function answer(room, name, sound) { room.my.since[name] = room.time; softly(room, sound); }
  function wave(room, who) { room.my.waves.set(who, room.time); softly(room, "pop"); }

  // Never more than three sounds in a second, and none while somebody hums.
  function softly(room, sound) {
    const { my, time } = room;
    if (time - my.sounded < 0.33 || my.hum && time < my.hum.since + my.hum.long) return;
    my.sounded = time;
    Sound.play(sound);
  }

  // Whoever has the door, the pot or snow on the boots can not wave right now. Did somebody just wave? Then the next one does.
  const canWave = (room, one) => !["dog", "meche"].includes(one.who) && one.where !== "foot" && !one.goes && reachOf(room, one) < 0.04;
  const farFrom = (room, one, x, at) => Math.abs(one.x - (x ?? at.step)) + (waves(room, one.who) ? 2000 : 0);

  // The one in front counts. Everybody is at least as wide as a thumb.
  function whoIsThere(room, at, people, x, y) {
    const thumb = 24 / view.scale, all = [...people, { who: "you", size: at.size, ...youNow(room, at) }].sort((a, b) => a.y - b.y);
    return all.reverse().find(one => {
      const size = one.size * (KIDS[one.who] || 1), tall = (one.who === "dog" ? 66 : 112) * size;
      if (one.where === "in" && Math.abs(x - at.door) > at.wide / 2) return false;                  // the wall is in front of them
      return Math.abs(x - one.x) < Math.max(thumb, 32 * size) && y < one.y + thumb / 2 && y > one.y - Math.max(thumb * 2, tall);
    });
  }

  // The snow comes back slowly. And a thumb that holds the door and wiggles is a touch, too.
  function stepAnswers(room, dt) {
    const { my, time } = room;
    my.snow = Math.min(1, my.snow + dt / ANSWER.newSnow);
    for (const { id, name, x, y } of room.fingers) {
      const old = my.felt.get(id);
      if (name || old && Math.hypot(x - old.x, y - old.y) < ANSWER.wiggle / view.scale) continue;
      if (old && time - old.time < ANSWER.again) continue;
      if (old) touched(room, x, y);
      my.felt.set(id, { x, y, time });
    }
    for (const id of my.felt.keys()) if (!room.fingers.some(one => one.id === id)) my.felt.delete(id);
  }

  // The hands of rooms.js, and every touch gets its answer. doorsWarm: somebody else has the door, and you only look.
  const answers = { down(room, beat, x, y) { touched(room, x, y); }, key(room) { touched(room); } };
  addHand("doorsHold", { ...HANDS.hold, ...answers, play: () => [["tap"], ["wait", 0.6], ["hold", 6]] });
  addHand("doorsWarm", { ...HANDS.watch, ...answers, play: () => [["wait", 0.8], ["tap"]] });

  // Flakes that fly away from one place. part: 0 to 1. With less motion they only fall.
  function drawFlying(brush, x, y, part, howMany, far, size) {
    if (part >= 1) return;
    brush.save();
    brush.globalAlpha = Math.min(1, (1 - part) * 2.4);
    brush.fillStyle = "#ffffff";
    brush.strokeStyle = "#8fa3cf";
    brush.lineWidth = 2;
    for (let i = 0; i < howMany; i++) {
      const turn = (i + kit.hash(i, 91) * 0.7) * TAU / howMany, out = (calmMotion ? 0.8 : 1 - Math.pow(1 - part, 2.6)) * far * (0.65 + kit.hash(i, 92) * 0.5);
      brush.beginPath();
      kit.circle(brush, x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.8 + part * part * 46, size * (0.6 + kit.hash(i, 93) * 0.7) * (1 - part * 0.4));
      brush.fill();
      brush.stroke();
    }
    brush.restore();
  }
  function drawPuffs(brush, room) {
    for (const puff of room.my.puffs) drawFlying(brush, puff.x, puff.y, (room.time - puff.since) / ANSWER.puff, 9, 50 / view.scale, 5.5);
  }

  // The snow on your head and on your arm. A touch, and it is gone.
  function drawSnowOnYou(brush, room, head, shoulder, hand, size) {
    const { snow, held } = room.my, heap = (x, y, wide, tall) => kit.inked(brush, () => { brush.moveTo(x - wide, y); brush.bezierCurveTo(x - wide, y - tall, x - wide * 0.3, y - tall * 1.25, x, y - tall); brush.bezierCurveTo(x + wide * 0.4, y - tall * 1.35, x + wide, y - tall * 0.8, x + wide, y); brush.quadraticCurveTo(x, y + tall * 0.35, x - wide, y); brush.closePath(); }, "#ffffff", 3, INK);
    if (snow > 0.12) heap(head.x, head.y - 60 * head.size, 34 * head.size * (0.4 + snow * 0.6), 20 * head.size * snow);
    if (snow > 0.12 && held > 0.6 && shoulder) heap((shoulder.x + hand.x) / 2, (shoulder.y + hand.y) / 2 + 3 * size, 8 * size * (0.4 + snow * 0.6), 5.5 * size * snow);
    drawFlying(brush, head.x, head.y - 40 * head.size, (room.time - room.my.since.snow) / ANSWER.snow, 14, 74 * size, 3.6 * size);
  }


  // ==========================================================
  //  7. THE ROOM AT THE DOOR
  // ==========================================================

  // Your tune from the fall. Doña Meche hums the first three notes of it.
  const READY_TUNE = [{ long: false, pitch: 0 }, { long: false, pitch: 2 }, { long: true, pitch: 4 }];
  const threeNotes = () => { const mine = boxes.fall.tune.slice(0, 3); return mine.length === 3 ? mine : READY_TUNE; };

  function humming(room, where) {
    const tune = room.tune(threeNotes());
    room.my.hum = { since: room.time, long: Math.max(1.8, tune.seconds || 0), where };
  }

  // Tells the room when to say what. The people walk by themselves: their place is worked out from the time.
  function callOut(room, list) {
    for (const one of list) {
      const there = one.at + one.way;
      if (there < 0) continue;
      room.later(there - 0.9, () => { if (one.shout) room.my.chalk = { words: one.shout, since: room.time }; Sound.play("join"); });
      if (one.say) room.later(there + (one.stamps ? 4.4 : one.by ? 0.2 : -0.9), () => room.say(one.say, one.by));
    }
  }

  const HER_NAME = "DOÑA MECHE!";                    // at the top of his voice
  const twoHands = room => room.fingers.length > 1;
  const isYours = room => room.beat.hand === "doorsHold";
  const mittenPerson = room => { const at = places(room.box); return { name: "", x: at.hinge - 20, y: at.floor - at.tall * 0.5 }; };

  // gentle: the time goes on when nobody holds, because then the mitten holds.
  const atTheDoor = [
    { hand: "doorsHold", gentle: true, seconds: FIRST_TURN, say: "Thumb down. Don't let go!",
      start(room) {
        callOut(room, COMING);
        room.later(GUST.at, () => { room.say("Whoa! Hold on!"); Sound.play("wind"); });
        room.later(HAT.off + HAT.flies, () => Sound.play("giggle"));                           // the hat is on the dog
        room.later(TIRED_AT, () => { if (room.my.arm < 0.5) room.say("Your arm is tired. That's okay."); });
      } },

    { hand: "doorsWarm", slow: true, seconds: WARM_UP, who: mittenPerson, say: "I've got it. Go get warm.",
      start(room) { Sound.play("pop"); callOut(room, WHILE_YOU_REST); },
      done(room) { room.my.arm = 1; } },

    { hand: "doorsHold", gentle: true, slow: true, seconds: HER_LINE, say: "One more is coming. She walks slow, and she is carrying soup.",
      start(room) { room.later(0.5, () => { Sound.play("lid"); humming(room, "far"); }); } },

    { hand: "doorsHold", gentle: true, slow: true, seconds: HER_STEP,                  // no words. Here she comes
      start(room) { room.later(LAST_IN.at + LAST_IN.way + 1.4 - HER_LINE, () => humming(room, "step")); } },

    { hand: "doorsHold", gentle: true, slow: true, seconds: 5.5, who: "xavier", say: HER_NAME,
      start(room) { room.my.chalk = { words: HER_NAME, since: room.time, loud: true }; Sound.play("cheer"); } }
  ];

  const glide = (now, goal, speed, dt) => now + (goal - now) * Math.min(1, speed * dt);
  const bump = (time, from, long) => { const part = (time - from) / long; return part > 0 && part < 1 ? Math.sin(part * Math.PI) : 0; };
  const gustNow = room => room.beatNow === 0 ? bump(room.beatTime, GUST.at, GUST.long) : 0;
  const doorTime = room => room.beatNow === 0 ? room.beatTime : 999;

  // Whoever came in last has the door when you let go.
  function keeperNow(room) {
    const now = doorTime(room);
    return KEEPERS.reduce((newest, one, i) => now >= one.from ? i : newest, 0);
  }
  function stepMittens(room, held, dt) {
    const { reach } = room.my, now = keeperNow(room), hasIt = reach[now] > 0.8;
    KEEPERS.forEach((one, i) => {
      const helps = !held && (i === now || !hasIt && reach[i] > 0.4);                         // the old mitten stays until the new one is there. So the door is never alone
      reach[i] = glide(reach[i], helps ? 1 : 0, helps ? 11 : held ? 2.4 : 6, dt);             // it is there in a blink, and it takes its time to go
    });
  }

  function stepDoor(room, dt) {
    const my = room.my, held = isYours(room) && Boolean(room.finger);
    my.held = glide(my.held, held ? 1 : 0, 9, dt);
    stepMittens(room, held, dt);
    const wish = OPEN - A_HAND * (isYours(room) ? 1 - my.held : 0.35) + gustNow(room) * (room.box.upright ? 5 : 15);
    my.turned = glide(my.turned, wish, 7, dt);
    const change = held && !twoHands(room) ? -1 / ARM_LASTS : held ? 0.2 : 0.16;               // two people, two hands: it never gets tired
    my.arm = Math.max(0.07, Math.min(1, my.arm + change * dt));
  }

  // Where one person is now: on the way, at the step, going in, or inside.
  function walkerNow(at, one, i, now, far) {
    const start = one.at + i * NEXT_IN_LINE, who = one.who ? one.who[i] : "", stamps = one.stamps === who ? 2.2 : 0;
    const time = now - start, waits = (i === 0 ? one.waits || 0 : 0) + stamps, there = time - one.way;
    if (time < 0) return null;
    if (there < 0) return { ...onTheWay(at, time / one.way, far), pose: "walk", where: "out" };
    if (stamps && there < stamps) {                                                           // over to your foot: stamp, stamp
      const part = Math.min(1, there / 0.5);
      return { x: at.step + (at.hinge + 20 * at.u - at.step) * part, y: at.near + 26 * at.u * part, size: at.size * (1 + 0.04 * part), pose: part < 1 ? "walk" : "stand", where: "foot", stamping: there - 0.5 };
    }
    if (there < waits) return { x: at.step, y: at.near, size: at.size, pose: "stand", where: "out" };
    const from = stamps ? at.hinge - 18 * at.u : at.step, part = Math.min(1, (there - waits) / GOING_IN), [dx, small] = (one.spots || {})[who] || one.spot || [-10, 0.86];
    const goal = { x: at.door + dx * at.u * 0.9, y: at.floor - 6 - (1 - small) * 60 };
    const stays = (one.spots || {})[who] || one.spot, on = stays ? 0 : Math.max(0, there - waits - GOING_IN) * 120 * at.u;       // some stay near the door, some go on into the room
    if (on > at.wide) return null;
    return { x: from + (goal.x - from) * part - on, y: at.near + (goal.y - at.near) * part, size: at.size * (1 + (small - 1) * part), pose: part < 1 || on ? "walk" : "stand", where: "in", inside: part === 1, goes: on > 0 };
  }

  // Everybody who can be seen now, the farthest first.
  function peopleNow(room, at) {
    const list = [], { beatNow, beatTime } = room;
    const add = (group, now) => group.forEach(one => one.who.forEach((who, i) => {
      const spot = walkerNow(at, one, i, now), on = one.leaves ? Math.max(0, now - one.leaves) * 80 * at.u : 0;             // somebody else has the door now: on into the warm room
      if (spot && on < at.wide) list.push({ who, one, ...spot, x: spot.x - on, y: spot.y - Math.min(on, 12), ...(on && { pose: "walk", goes: true }) });
    }));
    add(COMING, doorTime(room));
    if (beatNow === 1) add(WHILE_YOU_REST, beatTime);
    if (beatNow === 0 && beatTime > FIRST_TURN + WHILE_YOU_REST[0].at) add(WHILE_YOU_REST, beatTime - FIRST_TURN);
    const dog = dogNow(room, at);
    if (dog) list.push({ who: "dog", one: {}, ...dog });
    if (beatNow > 1) addLastTwo(list, at, room.box.left, beatNow === 2 ? beatTime : HER_LINE + (beatNow === 3 ? beatTime : 99), beatNow === 4 ? beatTime : -1);
    return list.sort((a, b) => a.y - b.y);
  }

  // The dog trots behind its friend. Then it sits down next to the door and stays there, all day long.
  function dogNow(room, at) {
    const time = doorTime(room) - DOG_COMES.at, there = time - DOG_COMES.way, part = Math.min(1, there / DOG_COMES.sits), sits = { x: at.hinge + 50 * at.u, y: at.near + 52 * at.u };
    if (time < 0) return null;
    if (there < 0) return { ...onTheWay(at, time / DOG_COMES.way), pose: "trot", looks: 1, where: "out" };
    return { x: at.step + (sits.x - at.step) * part, y: at.near + (sits.y - at.near) * part, size: at.size, pose: part < 1 ? "trot" : "sit", looks: part < 1 ? 1 : -1, where: "foot" };
  }

  // The hat: first it is on his head (then this is null), then it flies, then the dog has it.
  const hatTime = room => doorTime(room) - HAT.off, dogHasHat = room => hatTime(room) >= HAT.flies;
  const allLaugh = room => dogHasHat(room) && hatTime(room) < HAT.flies + HAT.laugh;
  function flyingHat(room, at) {
    const part = hatTime(room) / HAT.flies;
    if (part < 0 || part >= 1) return null;
    const his = walkerNow(at, COMING.find(one => one.who[0] === GUESTS.first), 0, HAT.off), from = headNow(GUESTS.first, "stand", his.x, his.y, his.size), dog = dogNow(room, at);
    const to = { x: dog.x + dog.looks * DOG.sit.head[0] * dog.size, y: dog.y + (DOG.sit.head[1] - 5) * dog.size, size: 0.235 * dog.size }, mix = (a, b) => a + (b - a) * part;
    return { x: mix(from.x, to.x) + Math.sin(part * Math.PI) * 84 * at.u, y: mix(from.y, to.y) - Math.sin(part * Math.PI) * 150 * at.u, size: mix(from.size, to.size), way: dog.looks, turn: calmMotion ? 0 : -part * TAU };
  }

  // Doña Meche, and Vanessa next to her. They walk slowly on purpose. inTime counts when she goes in.
  // She goes first, and then she stands inside next to Xavier, where you can see her. Vanessa claps for her on the step.
  function addLastTwo(list, at, left, now, inTime) {
    const spot = walkerNow({ ...at, step: at.step - STOPS.early * at.u, turn: at.twoTurn, swing: at.twoTurn === at.turn ? 1 : 4 }, LAST_IN, 0, now, LAST_IN.far);
    if (!spot) return;
    const { size, pose } = spot, part = Math.max(0, Math.min(1, (inTime - 1.4) / 2.6)), to = (from, goal) => from + (goal - from) * part;
    list.push({ who: "vanessa", one: {}, where: "out", pose: part === 1 ? "clap" : pose, slow: true, x: Math.max(left + 34 * size, spot.x - at.beside * size), y: spot.y - 5 * size, size });        // never out of the picture
    list.push({ who: "meche", one: {}, where: part > 0 ? "in" : "out", pose: part > 0 && part < 1 ? "walk" : pose, x: to(spot.x, at.door + STOPS.inside * at.u), y: to(spot.y, at.floor - 8), size: to(size, size * 0.88) });
  }

  function drawWalker(brush, room, one, t) {
    const glad = answerNow(room, "dog");
    if (one.who === "dog") return drawDog(brush, one.x, one.y, one.size, one.pose, t, glad && one.pose === "sit" ? 1 : one.looks, { glad: Math.max(glad, allLaugh(room) ? 0.5 : 0), hat: dogHasHat(room), hop: glad });
    if (one.who === "meche") return drawMeche(brush, one.x, one.y, t, one.size, one.pose === "walk", true, answerNow(room, "lid"));
    let pose = one.pose, up = 0, hand = null;
    const laughs = allLaugh(room) && one.inside, seesHer = room.beatNow === 4 && one.inside, head = headNow(one.who, "stand", one.x, one.y, one.size, one.goes ? -1 : 1);
    if (laughs || seesHer) pose = "clap";
    if (one.who === "xavier" && one.inside && !laughs) {                                      // he looks around, and waves now and then. He cheers for one person only
      pose = seesHer ? "cheer" : Math.sin(t * 0.9) > 0.4 ? "wave" : "stand";
      if (seesHer && !calmMotion) up = Math.abs(Math.sin(room.beatTime * 6)) * 15 * one.size * Math.max(0, 1 - room.beatTime / 3.4);
    }
    if (one.where === "foot" && one.stamping > 0) { up = Math.abs(Math.sin(one.stamping * 9)) * 7; drawStamps(brush, one, one.stamping); }
    if (waves(room, one.who) && pose !== "cheer") {                                           // you touched them: hello! Whoever walks keeps walking
      if (pose === "walk") hand = { x: head.x + 74 * head.size, y: head.y - (20 + Math.sin(t * 10) * 14) * head.size }; else pose = "wave";
    }
    const hatFlies = one.who === GUESTS.first && hatTime(room) > 0;
    if (hatFlies && !dogHasHat(room) && one.inside) hand = { x: head.x + 40 * head.size, y: head.y - 58 * head.size };       // where is my hat?
    const holdsIt = !one.goes && reachOf(room, one) > 0.04;
    if (holdsIt) { pose = "holdDoor"; hand = mittenAt(room, places(room.box), one); }
    drawBundled(brush, one.who, pose, one.x, one.y - up, one.slow ? t * 0.42 : t + one.x * 0.003, one.size, { warm: one.inside, flip: one.goes, hand, ...(hatFlies && { hat: "" }) });
    if (one.one.brings === "wheel") drawWheel(brush, one.x - 15 * one.size, one.y - 34 * one.size, 17 * one.size);
    if (laughs) drawLaugh(brush, head.x, head.y - 74 * head.size, one.size, t);
  }

  // Snow flies off his boots. Some of it lands on your foot.
  function drawStamps(brush, one, time) {
    brush.fillStyle = "#ffffff";
    brush.strokeStyle = "#a9b8dc";
    brush.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) {
      const part = (time * 1.9 + i * 0.37) % 1, side = i % 3 ? 1 : -1;
      brush.beginPath();
      kit.circle(brush, one.x + side * (6 + part * (26 + i * 4)), one.y - Math.sin(part * Math.PI) * (12 + i * 3), 3.4);
      brush.fill();
      brush.stroke();
    }
  }

  function drawLaugh(brush, x, y, size, t) {
    for (let i = -1; i <= 1; i++) {
      const far = 7 + Math.abs(Math.sin(t * 9 + i)) * 5;
      kit.inkedLine(brush, x + i * 13 * size, y + Math.abs(i) * 5, x + i * (13 * size + far * 0.8), y - far + Math.abs(i) * 5, 4.5, "#ffd23f");
    }
  }

  // How far somebody's arm is on its way to the door, 0 to 1.
  const reachOf = (room, one) => room.my.reach[KEEPERS.indexOf(one.one)] || 0;

  // Where their mitten is now, on its way to the door or on it.
  function mittenAt(room, at, one) {
    const above = onDoor(at, 0.95, 0.52, room.my.turned), from = { x: one.x + 4 * one.size, y: one.y - 47 * one.size }, m = reachOf(room, one);
    return { from, x: from.x + (above.x - from.x) * m, y: from.y + (above.y - from.y) * m - Math.sin(m * Math.PI) * 24 };
  }

  // The door, your hand on it, and the mitten above your hand.
  function drawDoorAndYou(brush, room, at, people, t) {
    const my = room.my, gust = gustNow(room), grip = onDoor(at, 0.97, 0.36, my.turned), { size } = at;
    drawDoor(brush, at, my.turned);
    for (const one of people) {
      if (reachOf(room, one) < 0.04) continue;
      const hand = mittenAt(room, at, one);
      drawSleeve(brush, hand.from, hand, 15 * at.u, (one.who === "beto" ? NEIGHBORS.beto : one.who).top);
      drawMitten(brush, hand.x + 3, hand.y, 1.15 * at.u, one.one.mitten, 1.35);
    }
    const you = youNow(room, at), warms = room.beatNow === 1, shakes = answerNow(room, "snow"), flap = Math.max(answerNow(room, "scarf"), gust);
    if (gust > 0.1 && !calmMotion) for (const dx of [-22, 6]) kit.line(brush, you.x + dx - gust * 24, you.y + 4, you.x + dx, you.y + 4, 3.5, "#9aa3c4");       // your feet slid
    if (!calmMotion) you.x += Math.sin(t * 46) * 3.4 * shakes;                                                                                     // brrr!
    if (!calmMotion && !wearsScarf("you")) you.y -= Math.abs(Math.sin(flap * Math.PI)) * 9;                                                      // no scarf? Then a small hop
    const pose = my.held > 0.5 ? "holdDoor" : "stand", hand = yourHand(room, you, grip, warms, size, t), head = headNow("you", pose, you.x, you.y, size, -1);
    drawBundled(brush, "you", pose, you.x, you.y, t, size, { flip: true, hand, flap });
    drawYourHands(brush, room, at, you, grip, warms, hand);
    drawSnowOnYou(brush, room, head, wearsScarf("you") && yourShoulder(you, size), hand, size);
  }

  // Where you stand. The wind pushes you a little.
  function youNow(room, at) {
    const my = room.my, up = room.box.upright, grip = onDoor(at, 0.97, 0.36, my.turned);
    return { x: grip.x + (up ? 45 : 48) * at.size + gustNow(room) * (up ? 6 : 20) + (1 - my.held) * 10, y: at.floor + 48 * at.u };
  }
  const yourShoulder = (you, size) => ({ x: you.x - 10 * size, y: you.y - 40 * size });

  // On the door, or down, or close to your face where you blow into your mittens.
  function yourHand(room, you, grip, warms, size, t) {
    const { held } = room.my, rest = warms ? { x: you.x - 13 * size, y: you.y - 47 * size + Math.sin(t * 5) * 2 } : { x: you.x - 17 * size, y: you.y - 26 * size };
    return { x: rest.x + (grip.x + 5 - rest.x) * held, y: rest.y + (grip.y - rest.y) * held };
  }

  // A thick winter sleeve and a mitten, over your own arm.
  function drawYourHands(brush, room, at, you, grip, warms, hand) {
    const my = room.my, { size } = at, color = "#e4572e", sleeve = "#5b2a6e";
    const shoulder = yourShoulder(you, size);
    if (!wearsScarf("you")) { if (isYours(room)) drawArmRing(brush, room, grip); return; }                 // a drawing or Xochi leans on the door, no sleeve
    if (twoHands(room) && isYours(room)) {                                                                // two people, two hands
      const lower = onDoor(at, 0.97, 0.205, my.turned);                                                   // under the ring, so you can see it
      drawSleeve(brush, { x: you.x - 6 * size, y: you.y - 34 * size }, { x: lower.x + 5, y: lower.y }, 8 * size, sleeve);
      drawMitten(brush, lower.x + 4, lower.y, 1.05 * at.u, color, -1.3, -1);
    }
    drawSleeve(brush, shoulder, hand, 8 * size, sleeve);
    drawMitten(brush, hand.x - 3 * my.held, hand.y + 3 * my.held, 1.25 * at.u, color, my.held > 0.5 ? -1.3 : -0.3, -1);
    if (warms) drawMitten(brush, hand.x + 11 * size, hand.y + 2, 1.1 * at.u, color, 0.3);
    if (isYours(room)) drawArmRing(brush, room, grip);
  }

  // The ring around your hand is your arm. It gets smaller, slowly. Nobody holds? Then it says: here.
  function drawArmRing(brush, room, grip) {
    const { my, time } = room, size = 25 + my.arm * 13;
    if (my.held < 0.5) return drawRing(brush, grip.x, grip.y, 36 * (1 + Math.sin(time * 4) * 0.08), 1, "#ffd23f");
    drawRing(brush, grip.x, grip.y, size, 1, "rgba(43, 27, 51, .45)");
    drawRing(brush, grip.x, grip.y, size, my.arm, my.arm < 0.3 ? "#ff8a5c" : "#ffd23f");
  }

  // Big chalk letters on the bricks. Each one is painted once, before the room opens.
  const chalkStrip = (room, words) => room.strip("chalk " + words, 460, 120, pen => paintChalk(pen, words, 460, 120));
  function drawChalk(brush, room, at) {
    const { chalk } = room.my, age = chalk ? room.time - chalk.since : 99, long = chalk && chalk.loud ? 5.2 : 3.6;
    if (age > long) return;
    const strip = chalkStrip(room, chalk.words), { left, right, upright: up } = room.box, shake = chalk.loud && !calmMotion && age < 1.4 ? Math.sin(age * 50) * 3 : 0;
    const letters = Math.min(460, chalk.words.length * 40 + 40), from = up ? left + 10 : at.hinge + 26, to = right - (up ? 10 : 14);        // so wide are the words, and here is free brick. In a wide window that is next to the door's sign, never on it
    const full = Math.min((to - from) / letters, at.u * (up ? 1 : 0.8) * (chalk.loud ? 1.08 : 0.94)), half = letters * full / 2;
    const size = calmMotion ? full : full * (1 - Math.max(0, 0.25 - age) * 1.6);                       // it grows, like a shout. Never bigger than the free brick, not for one blink
    const middle = Math.max(from + half, Math.min(to - half, up ? Math.max(at.door, left + 230 * full + 10) : at.hinge + 280));
    brush.save();
    brush.globalAlpha = Math.min(1, age * 6, (long - age) * 2);
    brush.translate(middle + shake, at.floor - at.tall - (up ? 128 * at.u : 56));
    brush.rotate(-0.045);
    brush.scale(size, size);
    brush.drawImage(strip, -230, -60, 460, 120);
    brush.restore();
  }

  function paintChalk(pen, words, wide, tall) {
    let size = 76;
    const font = () => { pen.font = "900 " + size + "px ui-rounded, \"Arial Rounded MT Bold\", \"Trebuchet MS\", sans-serif"; };
    font();
    while (pen.measureText(words).width > wide - 30) { size -= 3; font(); }
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.lineJoin = "round";
    pen.lineWidth = 13;
    pen.strokeStyle = "rgba(43, 27, 51, .55)";
    pen.strokeText(words, wide / 2, tall / 2);
    pen.fillStyle = "#fffdf4";
    pen.fillText(words, wide / 2, tall / 2);
    pen.globalCompositeOperation = "destination-out";                       // chalk never fills every little hole
    for (let i = 0; i < 420; i++) { pen.globalAlpha = 0.25 + kit.hash(i, 53) * 0.45; pen.fillRect(kit.hash(i, 51) * wide, kit.hash(i, 52) * tall, 2 + kit.hash(i, 54) * 5, 1.4); }
  }

  // Small notes in the air, so you see the humming, too.
  function drawHum(brush, room, at) {
    const { hum } = room.my;
    if (!hum || room.time > hum.since + hum.long + 1.4) return;
    const age = room.time - hum.since;
    const from = hum.where === "far" ? { x: room.box.left + 26, y: at.far.y - 34 * at.u } : { x: at.step - STOPS.early * at.u + 24 * at.size, y: at.near - 92 * at.size };
    threeNotes().forEach((note, i) => {
      const since = age - i * hum.long / 3;
      if (since < 0) return;
      const x = from.x + (i * 34 + Math.min(1, since) * 22) * at.u, y = from.y - (note.pitch * 7 + since * 12) * at.u;
      brush.save();
      brush.globalAlpha = Math.max(0, Math.min(1, since * 5, 2.4 - since));
      kit.inkedLine(brush, x + 7 * at.u, y, x + 7 * at.u, y - 28 * at.u, 3, CREAM);
      kit.inkedLine(brush, x + 7 * at.u, y - 28 * at.u, x + 17 * at.u, y - 21 * at.u, 3, CREAM);
      kit.inked(brush, () => brush.ellipse(x, y, 9 * at.u, 6.5 * at.u, -0.4, 0, TAU), "#ffd23f", 3.4, INK);
      brush.restore();
    });
  }

  // Snow comes down slowly. A gust makes it fly.
  function drawWinterAir(brush, room, t) {
    if (calmMotion) return;
    const { box } = room, gust = gustNow(room);
    brush.fillStyle = "rgba(255, 255, 255, .85)";
    brush.beginPath();
    for (let i = 0; i < 34; i++) {
      const fall = 26 + kit.hash(i, 61) * 26, x = box.left + (kit.hash(i, 62) * box.wide + t * (9 + kit.hash(i, 63) * 12) + room.my.blown * 160) % box.wide, y = box.top + (kit.hash(i, 64) * box.tall + t * fall) % box.tall;
      kit.circle(brush, x, y, 1.8 + kit.hash(i, 65) * 2.2);
    }
    brush.fill();
    if (gust < 0.05) return;
    const at = places(box);
    brush.save();
    brush.globalAlpha = gust * 0.8;
    brush.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const x = box.left - 200 + (t * 620 + i * 260) % (at.hinge - box.left + 200), y = at.floor - at.tall * (0.1 + i * 0.17);
      brush.beginPath();
      brush.moveTo(x, y);
      brush.bezierCurveTo(x + 50, y - 16, x + 90, y + 14, x + 150, y - 4);
      brush.lineWidth = 5;
      brush.strokeStyle = "#ffffff";
      brush.stroke();
    }
    brush.restore();
  }

  function drawDoorRoom(brush, room, t) {
    const at = places(room.box), people = peopleNow(room, at);
    room.painted(brush, "street", paintStreet);
    drawSpill(brush, at, 1);
    brush.save();
    brush.beginPath();
    brush.rect(at.door - at.wide / 2 + 2, at.floor - at.tall, at.wide - 4, at.tall + 60 * at.u);          // whoever is inside is behind the wall
    brush.clip();
    for (const one of people) if (one.where === "in") drawWalker(brush, room, one, t);
    brush.restore();
    for (const one of people) if (one.where === "out") drawWalker(brush, room, one, t);
    drawDoorAndYou(brush, room, at, people, t);
    for (const one of people) if (one.where === "foot") drawWalker(brush, room, one, t);
    const hat = flyingHat(room, at);
    if (hat) drawHat(brush, hat);
    drawPuffs(brush, room);
    drawChalk(brush, room, at);
    drawHum(brush, room, at);
    drawWinterAir(brush, room, t);
  }

  addRoom("doorsHold", {
    chapter: "doors", name: "The door", music: "studio", calm: true,
    start(room) {
      meetEverybody(["you", "beto", "xavier", "vanessa", "meche", GUESTS.first], "stand");
      for (const one of COMING) if (one.shout) chalkStrip(room, one.shout);
      chalkStrip(room, HER_NAME);
      return { held: 0, reach: KEEPERS.map((one, i) => i ? 0 : 1), arm: 1, turned: OPEN - A_HAND, blown: 0, chalk: null, hum: null,
               since: noAnswers(), waves: new Map(), puffs: [], felt: new Map(), snow: 1, turn: false, sounded: -9 };
    },
    beats: atTheDoor,
    step(room, dt) { stepDoor(room, dt); stepAnswers(room, dt); room.my.blown += gustNow(room) * dt * 3; },
    draw: drawDoorRoom
  });


  // ==========================================================
  //  8. THE REST
  //  Inside. She rolls out the green mat, and the whole room
  //  does the last breath of a class. Nobody has to do anything.
  // ==========================================================

  function insideSpots(box) {
    const up = box.upright, slim = !up && box.wide < 1000, floor = studioPlaces(box).floor, size = up ? 1.6 : 1.34, x = part => box.left + box.wide * part;
    const founders = ["vero", "margarita", "vanessa"].filter(who => who !== heroNow().id), wide = [...(slim ? founders.slice(-1) : founders), "beto"];       // whoever you are is not here twice
    return {
      up, floor, size, u: up ? 1.1 : 0.95, front: floor + (up ? 262 : 128), kids: box.bottom - (up ? 74 : 22),
      rows: up ? [[floor + 50, 0.84], [floor + 104, 1.02]] : [[floor + 26, 0.66], [floor + 66, 0.84]],
      you: x(up ? 0.27 : slim ? 0.57 : 0.615), her: x(up ? 0.73 : 0.805), kid: [x(up ? 0.24 : slim ? 0.47 : 0.4), x(up ? 0.74 : 0.71)], dog: x(up ? 0.49 : slim ? 0.22 : 0.505),
      friends: up ? [[founders[founders.length - 1], x(0.15), floor + 172], ["beto", x(0.48), floor + 166], [founders[0], x(0.86), floor + 172]]
        : wide.map((who, i) => [who, x(slim ? 0.1 + i * 0.235 : 0.07 + i * 0.405 / (wide.length - 1)), floor + 128]),
      small: up ? 1.12 : 1.34, door: x(up ? 0.17 : 0.13), shelf: x(up ? 0.46 : 0.33)
    };
  }

  function paintInside(pen, box) {
    const at = insideSpots(box);
    paintStudio(pen, box, 0.96);
    if (at.up) {                                                       // a tall phone sees more of the wall
      drawLampString(pen, box.left - 20, at.floor - 408, box.right + 20, at.floor - 408, 1);
      if (window.MorganRoom) MorganRoom.paintSmallX(pen, box.left + box.wide * 0.45, at.floor - 272, 50, "#5b2a6e");
    }
    paintSunOnHerSpot(pen, box, at);
    paintInsideDoor(pen, at);
    paintShelfAndCoats(pen, at);
  }

  // The sun comes in through the tall window and reaches her spot. On the sill stands a plant.
  function paintSunOnHerSpot(pen, box, at) {
    const { window: glass } = studioPlaces(box), { u, floor } = at, x = glass.x + glass.wide * 0.3, foot = glass.y + 6;
    shape(pen, "rgba(255, 233, 170, .5)", [glass.x - glass.wide * 0.5, floor + 5, glass.x + glass.wide * 0.5, floor + 5, at.her + 92 * at.size, at.front + 22, at.her - 74 * at.size, at.front + 22]);
    for (const [dx, dy, turn] of [[-10, -34, -0.6], [0, -42, 0], [11, -34, 0.6]]) kit.inked(pen, () => pen.ellipse(x + dx * u, foot + dy * u, 7 * u, 14 * u, turn, 0, TAU), "#4fae5b", 3, INK);
    kit.inked(pen, () => kit.polygon(pen, [x - 14 * u, foot - 22 * u, x + 14 * u, foot - 22 * u, x + 10 * u, foot + 1, x - 10 * u, foot + 1]), "#e4572e", 3.5, INK);
  }

  // The door is open here, too. Outside: snow, and the taqueria with its small TV. Nobody looks at it.
  function paintInsideDoor(pen, at) {
    const { u, floor } = at, x = at.door, wide = 104 * u, tall = 196 * u, left = x - wide / 2, top = floor - tall;
    kit.inked(pen, () => kit.roundBox(pen, left - 12 * u, top - 12 * u, wide + 24 * u, tall + 14 * u, 6), "#17706a", 5, INK);
    kit.toy(pen, () => pen.rect(left, top, wide, tall), "#b9cbe6", 4, INK, () => {
      kit.box(pen, left, top + 34 * u, wide * 0.92, 100 * u, "#2f8f83");
      kit.box(pen, left, top + 28 * u, wide * 0.94, 9 * u, "#f7faff");
      for (let i = 0; i < 6; i++) kit.box(pen, left + 6 * u + i * 13 * u, top + 62 * u, 13 * u, 15 * u, i % 2 ? CREAM : "#e4572e");
      kit.inked(pen, () => kit.roundBox(pen, left + 10 * u, top + 77 * u, 70 * u, 40 * u, 3), "#ffd98a", 3, INK);
      kit.inked(pen, () => kit.roundBox(pen, left + 40 * u, top + 84 * u, 30 * u, 22 * u, 3), "#4c86c6", 2.6, INK);
      kit.box(pen, left + 44 * u, top + 88 * u, 22 * u, 13 * u, CREAM);
      kit.box(pen, left, top + 134 * u, wide, 70 * u, "#8a8dab");
      kit.box(pen, left, top + 130 * u, wide, 10 * u, "#f7faff");
      kit.box(pen, left, top + 168 * u, wide, 40 * u, "#dfe4f2");
    });
    shape(pen, "rgba(226, 238, 255, .55)", [left, floor + 4, left + wide, floor + 4, left + wide + 34 * u, floor + 46 * u, left + 6 * u, floor + 46 * u]);
  }

  // Shoes in the shelf, and all the coats in one big pile.
  function paintShelfAndCoats(pen, at) {
    const { u, floor } = at, x = at.shelf - 66 * u, y = floor + 8;
    kit.inked(pen, () => kit.roundBox(pen, x, y - 62 * u, 122 * u, 62 * u, 5), "#c9803f", 5, INK);
    for (let i = 0; i < 6; i++) {
      const cx = x + (8 + (i % 3) * 36) * u, cy = y - (i < 3 ? 56 : 29) * u;
      kit.box(pen, cx, cy, 33 * u, 23 * u, "#8a4f2c");
      for (const side of [0, 14]) kit.inked(pen, () => kit.roundBox(pen, cx + (3 + side) * u, cy + 11 * u, 12 * u, 11 * u, 4), kit.pick(["#e4572e", "#4c86c6", "#f4efe6", "#17b890", "#5b2a6e", "#ffd23f"], i, 73), 2, INK);
    }
  }

  function drawCoats(brush, at, air) {
    const { u, floor } = at, x = at.shelf + 94 * u, y = floor + 10 * u;
    [[0, 0, 62, 24, "#3d6fa8"], [-16, -15, 48, 22, "#7a5bb0"], [18, -17, 46, 20, "#e4572e"], [2, -32, 44, 19, "#2f8f83"], [-8, -46, 30, 15, "#f2b134"]].forEach(([dx, dy, wide, tall, color], i) => {
      const up = dy * u * (1 + air * 0.1);
      kit.toy(brush, () => kit.oval(brush, x + dx * u, y + up, wide * u * 0.62, tall * u * 0.62), color, 3.5, INK, () => { brush.fillStyle = "rgba(43, 27, 51, .2)"; brush.beginPath(); brush.ellipse(x + dx * u + 6, y + up + tall * 0.4 * u, wide * 0.62 * u, tall * 0.34 * u, 0, 0, TAU); brush.fill(); });
      if (i % 2) kit.inked(brush, () => kit.circle(brush, x + (dx + 7) * u, y + up - 2, 2.6 * u), "#ffd23f", 2, INK);
    });
    kit.inked(brush, () => { brush.arc(x - 9 * u, y - (57 + air * 5) * u, 12 * u, Math.PI, 0); brush.closePath(); }, "#17b890", 3.5, INK);                 // somebody's hat on top
    kit.inked(brush, () => kit.circle(brush, x - 9 * u, y - (70 + air * 5) * u, 4.5 * u), CREAM, 3, INK);
  }

  // One row of mats and people, painted once. The whole row breathes together.
  function drawRow(brush, room, n, pose, air, seen) {
    const [y, size] = insideSpots(room.box).rows[n], { left, wide } = room.box, tall = 74 * size;
    const strip = room.strip("row " + n + pose + Math.round(wide), wide, tall, pen => {
      const every = 98 * size, colors = ["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#d9567a", "#f2b134"];
      for (let i = 0, x = -10 + n * 34; x < wide + 60; x += every, i++) {
        People.mat(pen, x, tall - 6 * size, size * 1.1, colors[(i * 5 + n * 2) % 6]);
        People.draw(pen, People.make(5920 + n * 40 + i, "yoga"), pose, x, tall - 7 * size, i, { size: size * 0.96 });
      }
    });
    if (seen <= 0) return;                              // it is painted already, and waits for its turn
    const grown = tall * (1 + air * 0.07);
    brush.save();
    brush.globalAlpha = seen;
    brush.drawImage(strip, left, y + 6 * size - grown, wide, grown);
    brush.restore();
  }

  // Round letters z. The same snore as in the shelter, a long time ago. They come with every breath out.
  const SNORE = { breath: 4, out: 1.9, lives: 3.2 };              // one breath, when it goes out, and how long a letter flies
  function drawSnore(brush, x, y, time) {
    for (let i = 0; i < 9; i++) {
      const born = SNORE.out + Math.floor(i / 3) * SNORE.breath + (i % 3) * 0.55, up = (time - born) / SNORE.lives;
      if (up < 0 || up > 1) continue;
      const size = 13 + up * 24, nx = x + up * 62 + Math.sin(up * 7) * 9, ny = y - up * 176;
      brush.save();
      brush.globalAlpha = Math.min(1, up * 9, (1 - up) * 3);
      brush.lineJoin = brush.lineCap = "round";
      for (const [wide, color] of [[12, INK], [5.6, CREAM]]) {
        brush.beginPath();
        brush.moveTo(nx - size / 2, ny - size / 2);
        brush.lineTo(nx + size / 2, ny - size / 2);
        brush.lineTo(nx - size / 2, ny + size / 2);
        brush.lineTo(nx + size / 2, ny + size / 2);
        brush.lineWidth = wide;
        brush.strokeStyle = color;
        brush.stroke();
      }
      brush.restore();
    }
  }

  // A child who carried the mat to her kitchen reads another line than a child who walked around the fall.
  const whoIsHere = () => boxes.fall.carried ? "Look who walked here." : "She brought her own mat.";

  const inTheRoom = [
    { slow: true, seconds: 7, say: whoIsHere, start: () => Sound.play("join"), done(room) { room.my.pot = room.my.there = true; } },
    { who: "meche", say: "Slow song again?", start(room) { room.my.rolled = room.time; Sound.play("mat"); }, done(room) { room.my.down = room.time; } },
    { hand: "breathe", breaths: 3, say: "Lift your thumbs. The whole room is breathing.", start: () => Sound.play("breathe"), each: (room, n) => { if (n < 2) Sound.play("breathe"); } },
    { slow: true, seconds: 8,                                         // no words. Somebody snores, and Xavier has to look who it is
      start(room) {
        Sound.music(null);
        for (const breath of [0, 1]) room.later(SNORE.out - 0.74 + breath * SNORE.breath, () => Sound.play("snore"));      // 0.74: a snore goes in first, and then out
      } }
  ];

  // How much air is in the room, 0 to 1.
  function airNow(room) {
    if (room.beat.hand === "breathe") return roomBreath(room);
    return room.beatNow > 2 ? 0.5 - 0.5 * Math.cos(room.beatTime / 4 * TAU) : 0;
  }

  function drawRestRoom(brush, room, t) {
    const { my, box } = room, at = insideSpots(box), air = airNow(room), lies = my.down === null ? 0 : Math.min(1, (t - my.down) / 0.9);
    room.painted(brush, "inside", paintInside);
    drawDoorKeeper(brush, at, t);
    if (my.pot || room.beatTime > 2.6) drawShelfPot(brush, at, t);
    drawCoats(brush, at, air);
    at.rows.forEach((row, n) => { drawRow(brush, room, n, "sit", 0, 1 - lies); drawRow(brush, room, n, "rest", air, lies); });
    if (air > 0.02) kit.glow(brush, box.middle, at.front - 40, box.wide * (0.34 + air * 0.2), WARM, 0.18 + air * 0.3);
    if (room.beat.hand === "breathe") drawRing(brush, (at.you + at.her) / 2, at.front - 36 * at.size, (44 + air * 56) * at.size, 1, "#ffe9b0");        // breathe with this ring
    const snores = room.beatNow > 2;
    for (const [who, x, y] of at.friends) drawResting(brush, who, x, y, at.small, t, lies, snores && who === "beto" ? air * 3.2 : air);
    drawHerSpot(brush, room, at, t, lies, air);
    drawResting(brush, "you", at.you, at.front, at.size, t, lies, air);
    drawKids(brush, at, t, lies, air, snores ? peekNow(room.beatTime) : 0);
    if (snores) { const [, x, y] = at.friends.find(one => one[0] === "beto"); drawSnore(brush, x + 34 * at.small, y - 30 * at.small, room.beatTime); }
  }

  // Somebody on a mat. First they sit, then they lie down, and then they breathe.
  function drawResting(brush, who, x, y, size, t, lies, air) {
    const mat = who === "girl" ? "#e4572e" : matColor(who), small = KIDS[who] || 1;
    const more = { size, from: "sit", blend: lies };
    drawBigMat(brush, x, y, size * small * 1.12, mat);
    brush.save();
    brush.translate(x, y);
    brush.scale(1, 1 + air * 0.07);
    drawPerson(brush, who, lies > 0 ? "rest" : "sit", 0, 0, t + x, more);
    brush.restore();
  }

  function drawBigMat(brush, x, y, size, color) {
    kit.inked(brush, () => kit.polygon(brush, [x - 46 * size, y - 8 * size, x + 46 * size, y - 8 * size, x + 54 * size, y + 7 * size, x - 56 * size, y + 7 * size]), color, 3.5, INK);
    kit.line(brush, x - 44 * size, y - 5 * size, x + 45 * size, y - 5 * size, 2, "rgba(255, 255, 255, .5)");
  }

  // He lifts his head, finds out who snores, laughs without a sound, and lies down again. 0 to 1.
  const peekNow = time => Math.max(0, Math.min(1, (time - 2.5) / 0.45, (6.3 - time) / 0.7));

  // Two small mats at the front, and the dog between them. It still wears the hat.
  function drawKids(brush, at, t, lies, air, peek) {
    drawResting(brush, "xavier", at.kid[0], at.kids, at.size, t, lies - peek, peek > 0 ? 0 : air);
    if (peek > 0.9) drawLaugh(brush, at.kid[0] + 4, at.kids - 66 * at.size, at.size * 0.7, t);
    drawResting(brush, "girl", at.kid[1], at.kids, at.size, t, lies, air);
    drawDog(brush, at.dog, at.kids, at.size, lies > 0.6 ? "sleep" : "sit", t, 1, { hat: true, air });
  }

  // Doña Meche walks in, the pot goes on the shelf, and the green mat goes down on the clean spot.
  function drawHerSpot(brush, room, at, t, lies, air) {
    const { my } = room, walk = my.there ? 1 : Math.min(1, room.beatTime / 5.6);
    if (my.rolled === null) {
      drawSwept(brush, at, t);
      const x = at.door + 60 * at.u + (at.her - at.door - 60 * at.u) * walk, y = at.floor + 26 + (at.front - at.floor - 26) * Math.pow(walk, 1.3), size = at.u + (at.size - at.u) * walk;
      return drawMeche(brush, x, y, t, size, walk < 1, !my.pot && room.beatTime < 2.6);
    }
    const open = Math.min(1, (t - my.rolled) / 0.7), size = at.size * 1.12, green = matColor("meche");
    brush.save();
    brush.beginPath();
    brush.rect(at.her - 60 * size, at.front - 30 * size, 120 * size * open + 4, 50 * size);
    brush.clip();
    drawBigMat(brush, at.her, at.front, size, green);
    brush.restore();
    if (open < 1) return drawPerson(brush, "meche", "stand", at.her + 4, at.front, t, { size: at.size }), drawRolledMat(brush, at.her - 60 * size + 120 * size * open, at.front - 4, 1.2, green, 0.1);
    brush.save();
    brush.translate(at.her, at.front);
    brush.scale(1, 1 + air * 0.07);
    drawPerson(brush, "meche", lies > 0 ? "rest" : "sit", 0, 0, t, { size: at.size, from: "sit", blend: lies });
    brush.restore();
  }

  // Somebody has already swept her spot. It shines, and the broom still leans there.
  function drawSwept(brush, at, t) {
    for (let i = 0; i < 5; i++) {
      const glint = calmMotion ? 0.7 : Math.max(0, Math.sin(t * 2.4 + i * 1.7)), x = at.her + (i - 2) * 38, y = at.front - 4 - (i % 2) * 16;
      if (glint > 0.05) kit.inked(brush, () => kit.star(brush, x, y, 4, 11 * glint, 3.4 * glint), "#fffbe6", 2, "#e0a93a");
    }
    const bx = at.her + 74 * at.size, by = at.front - 6;
    kit.inkedLine(brush, bx, by - 14 * at.size, bx + 16, by - 92 * at.size, 6, "#d99b5c");
    kit.inked(brush, () => kit.polygon(brush, [bx - 8, by - 20 * at.size, bx + 9, by - 18 * at.size, bx + 15, by + 4, bx - 20, by + 2]), "#ffd23f", 3.5, INK);
    for (const dx of [-9, -1, 7]) kit.line(brush, bx + dx * 0.6, by - 14 * at.size, bx + dx, by, 2, "#c98a2c");
  }

  // The mitten has the door now, and it stays open.
  function drawDoorKeeper(brush, at, t) {
    const x = at.door + 66 * at.u, size = at.u * 1.12, y = at.floor + 12, hand = { x: x + 22 * at.u, y: y - 76 * at.u };
    kit.inked(brush, () => kit.polygon(brush, [x - 12 * at.u, y - 6, x + 26 * at.u, y + 14 * at.u, x + 26 * at.u, y - 196 * at.u, x - 12 * at.u, y - 192 * at.u]), "#c9803f", 5, INK);
    kit.inked(brush, () => kit.polygon(brush, [x - 6 * at.u, y - 84 * at.u, x + 20 * at.u, y - 80 * at.u, x + 20 * at.u, y - 182 * at.u, x - 6 * at.u, y - 180 * at.u]), "#ffeecb", 3.5, INK);
    const px = x + 56 * at.u;
    drawBundled(brush, GUESTS.last, "holdDoor", px, y + 6, t, size, { flip: true, warm: true, hand });
    drawSleeve(brush, { x: px - 7 * size, y: y - 48 * size }, hand, 7 * size, GUESTS.last.top);
    drawMitten(brush, hand.x, hand.y, 0.9 * at.u, KEEPERS[KEEPERS.length - 1].mitten, -1.3, -1);
  }

  function drawShelfPot(brush, at, t) { drawPot(brush, at.shelf - 8 * at.u, at.floor + 8 - 72 * at.u, 1.25 * at.u, t); }

  addRoom("doorsRest", {
    chapter: "doors", name: "The rest", music: "studio", calm: true,
    start(room) {
      meetEverybody(["you", "meche", "xavier", ...insideSpots(room.box).friends.map(one => one[0])], "rest");
      return { pot: false, there: false, rolled: null, down: null };
    },
    beats: inTheRoom,
    draw: drawRestRoom
  });


  // ==========================================================
  //  9. THE PAGES
  //  The same street and the same door, only closer.
  // ==========================================================

  const PAGE_BOX = { left: 0, right: 1190, top: 0, bottom: 540, middle: 595, wide: 1190, tall: 540, upright: false };
  const pageNow = { name: "", since: 0, size: "", still: null };          // only the picture of the page you read is kept

  // Paints the street once for this page. zoom 1 shows all of it. x, y is what stands in the middle.
  function onPage(brush, wide, tall, t, name, zoom, x, y, action, paint = paintStreet) {
    const { width, height } = brush.canvas, size = [name, width, height].join(" ");
    if (pageNow.name !== name) Object.assign(pageNow, { name, since: t });
    if (pageNow.size !== size) Object.assign(pageNow, { size, still: kit.hiddenCanvas(wide, tall, width / wide, pen => { look(pen); paint(pen, PAGE_BOX); }) });        // another page, or the phone was turned
    function look(pen) { pen.translate(wide / 2, tall / 2); pen.scale(zoom * tall / 540, zoom * tall / 540); pen.translate(-x, -y); }
    brush.drawImage(pageNow.still, 0, 0, wide, tall);
    brush.save();
    look(brush);
    action(places(PAGE_BOX), t - pageNow.since);
    brush.restore();
  }

  // People in the cold, close to each other. Nobody on this page is a stranger who comes to the door later.
  const ON_THE_STREET = inCoat(9054, "#3f8f5f", "#2f2a3a", { hairdo: "bun", hair: "#7c4a26", skin: "#7a4729" });
  const STREET_PEOPLE = [["tia", 330, 470, "talk"], [ON_THE_STREET, 408, 462, "stand"], ["beto", 488, 474, "wave"], ["cyclist", 700, 464, "talk"], ["dad", 784, 476, "stand"]];
  const CLOSE_TOGETHER = [[ON_THE_STREET, 424, 462, "stand"], ["cyclist", 588, 462, "talk"], ["tia", 356, 492, "talk"], ["dad", 668, 490, "stand"], ["beto", 506, 502, "wave"]];        // a phone sees less of the street. There they stand in two rows
  function drawStreetPage(brush, wide, tall, t) {
    onPage(brush, wide, tall, t, "street", 1.2, 514, 316, at => {
      drawDoor(brush, at, SHUT);
      (isHigh(tall) ? CLOSE_TOGETHER : STREET_PEOPLE).forEach(([who, x, y, pose], i) => drawBundled(brush, who, pose, x, y, t + i * 1.3, 1.45, { flip: i % 2 === 1 }));
      drawFlakes(brush, t);
    });
  }

  // The vote. Through the frosted glass: a circle of people, and hands going up. You can't tell who is who.
  function drawVotePage(brush, wide, tall, t) {
    onPage(brush, wide, tall, t, "vote", 1.72, 640, 316, (at, age) => {
      drawDoor(brush, at, SHUT, () => drawShapes(brush, at, age));
      drawFlakes(brush, t);
    });
  }
  function drawShapes(brush, at, age) {
    const left = at.hinge - at.wide * 0.87, wide = at.wide * 0.74, foot = at.floor - at.tall * 0.34;
    kit.glow(brush, left + wide / 2, foot - 80, 110, "255, 206, 120", 0.9);
    [[0.1, 0.92, 1], [0.32, 1.06, 2], [0.55, 1.1, 0], [0.76, 1.02, 3], [0.95, 0.9, 1.5]].forEach(([part, size, when], i) => {
      const x = left + wide * part, up = Math.max(0, Math.min(1, (age - 0.8 - when * 0.7) * 1.6)), color = ["#b98a86", "#a8798a", "#c4937c"][i % 3];
      for (const [soft, clear] of [[1.22, 0.3], [1.1, 0.4], [1, 0.75]]) {                         // soft edges, like behind frosted glass
        brush.save();
        brush.globalAlpha = clear;
        brush.strokeStyle = brush.fillStyle = color;
        brush.lineCap = "round";
        brush.beginPath();
        brush.ellipse(x, foot + 4, 17 * size * soft, 44 * size * soft, 0, 0, TAU);
        brush.moveTo(x + 11 * size * soft, foot - 58 * size);
        brush.arc(x, foot - 58 * size, 11 * size * soft, 0, TAU);
        brush.fill();
        brush.beginPath();
        brush.moveTo(x + 9 * size, foot - 28 * size);
        brush.quadraticCurveTo(x + 21 * size, foot - (22 + up * 14) * size, x + 17 * size, foot - (6 + up * 84) * size);
        brush.lineWidth = 8 * size * soft;
        brush.stroke();
        brush.restore();
      }
    });
  }

  // The door opens from inside.
  function drawOpenPage(brush, wide, tall, t) {
    onPage(brush, wide, tall, t, "open", 1.45, 640, 330, (at, age) => {
      const part = calmMotion ? 1 : Math.max(0, Math.min(1, (age - 0.4) / 1.9)), turned = OPEN * (1 - Math.pow(1 - part, 2.4)), hand = onDoor(at, 0.93, 0.44, turned);
      drawSpill(brush, at, part);
      if (part > 0.6) kit.glow(brush, at.door - 30, at.floor - 60, 150, WARM, (part - 0.6) * 0.7);
      drawHelper(brush, at, t, hand);
      drawDoor(brush, at, turned);
      drawHelperArm(brush, at, hand);
      drawFlakes(brush, t);
    });
  }

  // Very close: a hand holds the door out to you.
  function drawYoursPage(brush, wide, tall, t) {
    onPage(brush, wide, tall, t, "yours", 2.5, 706, 326, at => {
      const turned = OPEN + (calmMotion ? 0 : Math.sin(t * 1.4) * 1.4), hand = onDoor(at, 0.96, 0.47, turned);
      drawSpill(brush, at, 1);
      drawHelper(brush, at, t, hand);
      drawDoor(brush, at, turned);
      drawHelperArm(brush, at, hand);
      drawRing(brush, onDoor(at, 0.97, 0.3, turned).x, onDoor(at, 0.97, 0.3, turned).y, 17 + (calmMotion ? 0 : Math.sin(t * 3) * 1.6), 1);          // here is room for your hand
      drawFlakes(brush, t);
    });
  }

  // The neighbor who opens the door, with her yellow mitten. She still has the door when your turn begins.
  function drawHelper(brush, at, t, hand, who = HELPER) { drawBundled(brush, who, "holdDoor", at.hinge - 40, at.floor - 5, t, 1.5, { warm: true, hand }); }
  function drawHelperArm(brush, at, hand, who = HELPER, mitten = KEEPERS[0].mitten) {
    drawSleeve(brush, { x: at.hinge - 34, y: at.floor - 78 }, { x: hand.x - 5, y: hand.y + 1 }, 13, who.top);
    drawMitten(brush, hand.x + 1, hand.y, 1.05, mitten, 1.35);
  }

  // The true card. It is evening, and the door is still open: whoever came in last has it. The light falls out on the snow.
  function drawStillOpen(brush, wide, tall, t) {
    const zoom = Math.min(1.28, wide * 540 / tall / 372);                    // a very narrow picture is a little farther away, so nobody is cut off
    onPage(brush, wide, tall, t, "still open", zoom, 604, Math.min(312, 540 - 270 / zoom), at => {
      const hand = onDoor(at, 0.93, 0.5, OPEN);
      drawSpill(brush, at, 1);
      kit.glow(brush, at.door, at.floor - 70, 190, WARM, 0.5);
      drawMeche(brush, at.door - 14, at.floor - 6, t, 1.5, false, false);
      drawHelper(brush, at, t, hand, GUESTS.last);
      drawDoor(brush, at, OPEN);
      drawHelperArm(brush, at, hand, GUESTS.last, KEEPERS[KEEPERS.length - 1].mitten);
      drawBundled(brush, "xavier", "wave", at.door + 14, at.near + 2, t, 1.5);
      drawBundled(brush, "you", "wave", at.door - (wearsScarf("you") ? 78 : 104), at.near + 10, t + 1, 1.5);        // a drawing or Xochi is wider, and nobody hides behind them
      drawDog(brush, at.hinge + 34, at.near + 22, 1.5, "sit", t, -1, { glad: 0.4, hat: true });
      drawFlakes(brush, t);
    }, paintEvening);
  }

  // The same street, a few hours later. Only what has a light inside stays bright.
  function paintEvening(pen, box) {
    const at = places(box), { u, wide, tall, floor } = at, left = at.door - wide / 2;
    paintStreet(pen, box);
    pen.beginPath();
    pen.rect(box.left, box.top - 200, box.wide, box.tall + 400);
    pen.rect(left, floor - tall, wide, tall);                          // the open door
    pen.rect(left, floor - tall - 52 * u, wide, 42 * u);               // the sign above it
    pen.rect(at.hinge + 176 * u, floor - 262 * u, 330, 196 * u);       // the big window
    pen.fillStyle = "rgba(44, 34, 96, .5)";
    pen.fill("evenodd");
  }

  function drawFlakes(brush, t) {
    if (calmMotion) return;
    brush.fillStyle = "rgba(255, 255, 255, .9)";
    brush.beginPath();
    for (let i = 0; i < 40; i++) kit.circle(brush, (kit.hash(i, 81) * 1190 + t * (8 + kit.hash(i, 82) * 12)) % 1190, (kit.hash(i, 83) * 540 + t * (22 + kit.hash(i, 84) * 20)) % 540, 1.6 + kit.hash(i, 85) * 2);
    brush.fill();
  }

  // The date of this day already stands on top of every page: see "year" at the end of this file.
  const PLAIN_FIRST = { words: "All over the country, people stood up and said: ICE out.", light: 0.6, draw: drawStreetPage, fly: [-84, 84] };
  const GENTLE_FIRST = { words: "A day when neighbors stood up for each other.", light: 0.6, draw: drawStreetPage, fly: [-84, 84] };        // the family tells that part, or you walked around the fall
  const NEXT_PAGES = [
    { words: "The LSP team took a vote. Should the doors stay open today?", light: 0.6, draw: drawVotePage, fly: [134, 90] },
    { words: "The doors stayed open. For everybody.", light: 0.9, draw: drawOpenPage, fly: [134, 90] },
    { words: "A sanctuary is a room where everybody is welcome. Today that's this room, and you get the door.", light: 0.9, draw: drawYoursPage, fly: [-122, 60] }
  ];


  // ==========================================================
  //  10. THE CHAPTER
  // ==========================================================

  // The small picture on the string of lamps: an open door, and light on the snow.
  function drawSmallPicture(brush, wide, tall) {
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    const zoom = Math.max(wide / 1100, tall / 400), at = places(PAGE_BOX);
    brush.translate(wide / 2, tall / 2);
    brush.scale(zoom, zoom);
    brush.translate(-at.door - 30, -at.floor + 122);
    paintStreet(brush, PAGE_BOX);
    drawSpill(brush, at, 1);
    drawDoor(brush, at, OPEN);
    brush.restore();
  }

  addChapter({
    id: "doors", name: "The Doors Stayed Open", year: "January 30, 2026", theme: "studio", style: "street", seed: 5900, you: true, calm: true, green: "window",
    picture: drawSmallPicture,
    steps: [
      ["pages", () => [boxes.gentle.on || !boxes.fall.carried ? GENTLE_FIRST : PLAIN_FIRST, ...NEXT_PAGES]],          // whoever walked around the fall does not meet that word here
      ["room", "doorsHold"],
      ["room", "doorsRest"],
      ["news", 6],
      ["card", { big: "January 30, 2026", after: "The LSP team voted to keep the doors open. Every class that day was open to everybody.", draw: drawStillOpen }]
    ]
  });
})();
