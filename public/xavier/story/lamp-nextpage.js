// ============================================================
//  CHAPTER 19: THE NEXT PAGE. The last lamp, and the open end.
//
//  Award night. The award comes home. The last mat, by the door.
//  Chalk doors for what could come next, and one of them is yours.
//  Then class, a rest, and one last button.
//
//  The first page of this game is a girl who runs to open hands.
//  Here the open hands are yours.
//
//  In this file, from top to bottom:
//    1. tables to play with     5. the last mat
//    2. small brushes           6. the chalk doors
//    3. the big room            7. class, your sentence, the last rest
//    4. the award comes home    8. somebody is at the door
//                               9. the pages, and the chapter
//
//  Try this: put somebody else in ROW, or draw a new small
//  picture in PICTURES.
// ============================================================

(function () {
  const kit = Art.kit;
  const { TAU, hash, mix, lighter, darker, inked, toy, roundBox, circle, oval, polygon, star, box, line, glow } = kit;

  // ==========================================================
  //  1. TABLES TO PLAY WITH
  // ==========================================================

  // Who holds the golden star, one after the other, and what each of them does with it.
  // holds: at least this many seconds. A flick that comes sooner waits.
  const ROW = [
    { who: "margarita", does: "hug" },
    { who: "vero", does: "dance" },
    { who: "friend0", does: "twirl" },
    { who: "beto", does: "listen" },
    { who: "vanessa", does: "hug" },
    { who: "mate4", does: "up" },
    { who: "xavier", does: "lift", holds: 2.4 },
    { who: "friend1", does: "twirl" },
    { who: "meche", does: "polish", holds: 2.4 },
    { who: "you", does: "hug" },
    { who: "friend2", does: "up" }
  ];
  const HOLDS = 1, FLY = 0.4;            // seconds: how long everybody holds it, and how long it flies
  const LOOK_LEAST = 1.8, LOOK_MOST = 6; // seconds of the first look along the row: when you touch the glass, and when you don't

  // What could happen one day. The door it is on has a small chalk picture.
  const MAYBES = [
    { id: "teachers", picture: "paper", words: "Maybe more new teachers, every year." },
    { id: "block", picture: "houses", words: "Maybe a class on every block." },
    { id: "story", picture: "book", words: "Maybe story time, right here on the mats." },
    { id: "street", picture: "window", words: "Maybe one day, nobody on our street is afraid." },
    { id: "stay", picture: "letter", words: "Maybe a paper for every Dreamer. One that says: stay." }
  ];
  const TOYBOX = ["sun", "tree", "drum", "heart", "bike", "mat"];      // small pictures for your own door
  const MOST_PICTURES = 3, MOST_DOTS = 600;
  const LISTEN = 1.4;                    // seconds: every maybe is on the glass at least this long. A door you tap sooner waits its turn

  // Who comes to class, from the back row to the front. Margarita takes the mat next to yours.
  const CLASS = [
    ["meche", "xavier", "beto"],
    ["friend0", "mate4", "friend1"],
    ["vero", "vanessa"],
    ["you", "margarita"]
  ];
  const RINGS = [2.8, 2.8, 2.8];         // three moves, and how long each one needs to reach the back row
  const SENTENCE = 3.2;                  // seconds: how your class ends, in your own words
  const REST = 12;                       // seconds of the last rest

  // Somebody is at the door. Keep your thumb down, and they run to you. It is the hug of the first page, from the other side.
  const COME_LONG = 2.4;                 // seconds from the door to your hands
  const COME_ALONE = 6;                  // nobody touches for so long? Then they come by themselves
  const FIRST_STEPS = 0.13;              // so far they come at once, because you said "There you are!"
  const NO_WAY_BACK = 0.5;               // from here on they run on, also when you let go
  const HUG_LONG = 2.4;                  // seconds of hug, before the page turns

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", CHALK = "#eef4ff";
  const WOOD = "#c4843f", BRICK = "#bc7a58", FLOOR = "#dccfb8", DOOR = "#17706a";
  const MATS = ["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#f2b134", "#d9567a"];
  const LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';


  // ==========================================================
  //  2. SMALL BRUSHES
  // ==========================================================

  const smooth = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const between = (a, b, part) => a + (b - a) * part;

  function shape(pen, points, color) {
    pen.beginPath();
    polygon(pen, points);
    pen.fillStyle = color;
    pen.fill();
  }

  // The golden star: LSP's prize. x, y is its middle.
  function drawStar(brush, x, y, size, turn = 0) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.lineJoin = "round";
    toy(brush, () => star(brush, 0, 0, 5, size, size * 0.5), YELLOW, Math.max(2.5, size * 0.14), INK, () => {
      for (let i = 0; i < 5; i++) {                                        // every point has a dark side
        const a = -Math.PI / 2 + i * TAU / 5;
        shape(brush, [0, 0, Math.cos(a) * size, Math.sin(a) * size, Math.cos(a + TAU / 10) * size * 0.5, Math.sin(a + TAU / 10) * size * 0.5], "#eba521");
      }
      shape(brush, [-size * 0.62, -size, -size * 0.36, -size, size * 0.1, size, -size * 0.16, size], "rgba(255, 255, 255, 0.35)");
    });
    brush.restore();
  }

  // A small light from the park. Maybe you lit it, maybe somebody else did. It is in every picture of this chapter, for everybody.
  function drawLight(brush, x, y, size, t) {
    const flicker = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 5.3) * 0.05;
    glow(brush, x, y - 14 * size, 54 * size * flicker, "255, 206, 110", 0.75);
    inked(brush, () => roundBox(brush, x - 10 * size, y - 26 * size, 20 * size, 26 * size, 5 * size), "#ffe0a0", 3 * Math.min(1.3, size), INK);
    brush.fillStyle = CREAM;
    brush.fillRect(x - 7 * size, y - 13 * size, 14 * size, 10 * size);
    brush.beginPath();
    brush.moveTo(x, y - (13 + 13 * flicker) * size);
    brush.quadraticCurveTo(x + 6.5 * size, y - 16 * size, x, y - 13 * size);
    brush.quadraticCurveTo(x - 6.5 * size, y - 16 * size, x, y - (13 + 13 * flicker) * size);
    brush.fillStyle = "#f0702c";
    brush.fill();
  }

  // The same light on its own little shelf.
  function drawLightOnWall(brush, x, y, size, t) {
    inked(brush, () => polygon(brush, [x - 11 * size, y + 5 * size, x + 11 * size, y + 5 * size, x, y + 17 * size]), darker(WOOD, 0.3), 2.5, INK);
    inked(brush, () => roundBox(brush, x - 21 * size, y, 42 * size, 6 * size, 2), WOOD, 3, INK);
    drawLight(brush, x, y, size, t);
  }

  // A mat on the floor. open goes from 0 (a roll) to 1 (flat). x, y is the middle of the open mat.
  function drawMat(brush, x, y, size, color, open = 1) {
    const half = 56 * size, deep = 10 * size, lean = 9 * size, end = x - half + half * 2 * Math.max(0.04, open);
    const edge = Math.min(4.5, 2.4 + size), fat = (1 - open) * 11 * size + 3.5 * size;
    brush.save();
    brush.lineJoin = brush.lineCap = "round";
    toy(brush, () => polygon(brush, [x - half + lean, y - deep, end + lean, y - deep, end - lean, y + deep, x - half - lean, y + deep]), color, edge, INK, () => {
      line(brush, x - half - lean, y + deep * 0.55, end, y + deep * 0.55, 2.2 * size, lighter(color, 0.45));
      line(brush, x - half, y - deep * 0.6, end + lean, y - deep * 0.6, 1.6 * size, lighter(color, 0.45));
      line(brush, x - half - lean, y + deep, end, y + deep, 3 * size, darker(color, 0.3));
    });
    if (open < 0.99) {
      line(brush, end + lean, y - deep - fat * 0.5, end - lean, y + deep - fat * 0.5, fat * 2 + edge * 1.6, INK);
      line(brush, end + lean, y - deep - fat * 0.5, end - lean, y + deep - fat * 0.5, fat * 2 - edge * 0.4, darker(color, 0.12));
      drawSwirl(brush, end - lean, y + deep - fat * 0.5, fat, color, edge);
    }
    brush.restore();
  }

  // The end of a rolled mat.
  function drawSwirl(brush, x, y, r, color, edge) {
    inked(brush, () => circle(brush, x, y, r), lighter(color, 0.25), edge, INK);
    brush.beginPath();
    for (let i = 0; i < 14; i++) brush.lineTo(x + Math.cos(i * 0.8) * r * 0.05 * i, y + Math.sin(i * 0.8) * r * 0.05 * i);
    brush.lineWidth = edge * 0.6;
    brush.strokeStyle = INK;
    brush.stroke();
  }

  // A rolled mat in somebody's arms.
  function drawRoll(brush, x, y, size, color) {
    const long = 27 * size, up = 9 * size, r = 9.5 * size;
    brush.save();
    brush.lineCap = "round";
    line(brush, x - long, y + up, x + long, y - up, r * 2 + 6, INK);
    line(brush, x - long, y + up, x + long, y - up, r * 2 - 1, color);
    line(brush, x - long * 0.9, y + up - r * 0.4, x + long * 0.9, y - up - r * 0.4, 2.5 * size, lighter(color, 0.4));
    drawSwirl(brush, x - long, y + up, r, color, 3.4);
    brush.restore();
  }

  function drawShadow(brush, x, y, wide) {
    brush.beginPath();
    oval(brush, x, y, wide, wide * 0.2);
    brush.fillStyle = "rgba(74, 48, 52, 0.22)";
    brush.fill();
  }

  // A still picture for a page of the book. Only the newest one is kept.
  let still = { name: "", canvas: null };
  function pagePicture(brush, name, wide, tall, paint) {
    const size = brush.getTransform().a, now = [name, wide, tall, size].join();      // another glass, or the phone turned? Then it is painted again
    if (still.name !== now) still = { name: now, canvas: kit.hiddenCanvas(wide, tall, size, pen => paint(pen, wide, tall)) };
    brush.drawImage(still.canvas, 0, 0, still.canvas.width / size, still.canvas.height / size);      // dot on dot, so there is no gap at the edge
  }


  // ==========================================================
  //  3. THE BIG ROOM: Mural Park, in the morning
  //  Honey wood, brick, tall windows, a pale floor, and a door
  //  that is open already.
  // ==========================================================

  // Where things are. We ask every time, because a phone can turn.
  function places(area) {
    const { top, bottom, right, tall, wide, upright } = area;
    const roof = top + tall * (upright ? 0.2 : 0.1), foot = top + tall * (upright ? 0.6 : 0.56), deep = bottom - foot;
    const door = { x: right - (upright ? 128 : wide * 0.19), wide: upright ? 164 : 176, tall: (foot - roof) * (upright ? 0.74 : 0.9) };
    const spot = { x: door.x - (upright ? 26 : 50), y: foot + deep * (upright ? 0.3 : 0.34), size: upright ? 1.4 : 1.2 };      // the patch of sun
    return { roof, foot, deep, door, spot, light: { x: door.x - door.wide / 2 - (upright ? 74 : 96), y: foot - (upright ? 190 : 96) } };
  }

  // Everybody's mat: a list of { who, x, y, size, away }. away is how many rows it is from you.
  function classSpots(area) {
    const { foot, deep, door } = places(area), { left, middle, upright } = area, edge = door.x - door.wide / 2 - 10, list = [];
    const down = upright ? [0.07, 0.23, 0.46, 0.84] : [0.07, 0.22, 0.45, 0.86], sizes = upright ? [0.95, 0.94, 1.35, 1.75] : [0.82, 0.92, 1.1, 1.5];
    CLASS.forEach((people, row) => people.forEach((who, i) => {
      const front = row === CLASS.length - 1, shift = [0, 0.09, -0.05, 0][row];
      const x = front ? middle + (upright ? [80, -128] : [80, -150])[i] : left + (edge - left) * ((i + 0.5) / people.length + shift);
      list.push({ who, x, y: foot + deep * down[row], size: sizes[row], away: CLASS.length - 1 - row });
    }));
    return list;
  }

  function paintBricks(pen, x, y, wide, tall, size = 1) {
    const w = 30 * size, h = 13 * size;
    pen.save();
    pen.beginPath();
    pen.rect(x, y, wide, tall);
    pen.clip();
    box(pen, x, y, wide, tall, mix(BRICK, INK, 0.12));
    for (let row = 0; row * h < tall; row++) for (let k = -1; k * w < wide; k++) {
      const luck = hash(row * 83 + k, 631), color = luck > 0.8 ? darker(BRICK, 0.12) : luck > 0.55 ? lighter(BRICK, 0.12) : BRICK;
      box(pen, x + k * w + (row % 2) * w / 2, y + row * h, w - 1.6, h - 1.6, color);
    }
    pen.restore();
  }

  // Long boards that get wider as they come over your head, and beams that fan out from the wall.
  function paintCeiling(pen, area, roof) {
    let high = 5;
    box(pen, area.left, area.top, area.wide, roof - area.top, WOOD);
    for (let y = roof, row = 0; y > area.top; row++, y -= high, high *= 1.25) {
      box(pen, area.left, y - high, area.wide, high + 1, darker(WOOD, Math.min(0.5, 0.06 + row * 0.035)));
      for (let k = 0; k < 8; k++) box(pen, area.left + ((k + hash(row, 12)) * 187) % area.wide, y - high, 60 + hash(k, row) * 90, high, darker(WOOD, Math.min(0.55, 0.1 + row * 0.035)));
      box(pen, area.left, y - high, area.wide, Math.max(1, high * 0.08), darker(WOOD, 0.5));
    }
    const up = roof - area.top;
    for (let x = area.middle - 800; x <= area.middle + 800; x += 160) {
      const far = area.middle + (x - area.middle), near = area.middle + (x - area.middle) * (1 + up / 170), side = x < area.middle ? 1 : -1;
      shape(pen, [far + side * 6, roof - 4, far + side * 6, roof + 8, near + side * 26, area.top + 30, near + side * 26, area.top], "#7a4a28");
      shape(pen, [far - 6, roof + 8, far + 6, roof + 8, near + 26, area.top + 30, near - 26, area.top + 30], "#a9692f");
    }
    box(pen, area.left, roof - 6, area.wide, 18, darker(WOOD, 0.16));
    box(pen, area.left, roof - 6, area.wide, 4, lighter(WOOD, 0.3));
  }

  // A tall window with a pink morning in it.
  function paintMorningWindow(pen, x, y, wide, tall) {
    const sky = pen.createLinearGradient(0, y, 0, y + tall);
    ["#a9d7ea", "#cfe6e6", "#ffe3bd", "#ffd0a3"].forEach((color, i) => sky.addColorStop(i / 3, color));
    pen.save();
    pen.beginPath();
    pen.rect(x - wide / 2, y, wide, tall);
    pen.fillStyle = sky;
    pen.fill();
    pen.clip();
    for (let i = 0; i < 8; i++) {                                          // the roofs across the street
      const w = wide / 5, up = tall * (0.16 + hash(i + x, 5) * 0.24);
      box(pen, x - wide / 2 + i * w * 0.72 - 6, y + tall - up, w, up, i % 2 ? "#c79c9f" : "#b58c9c");
      box(pen, x - wide / 2 + i * w * 0.72, y + tall - up + 8, w * 0.2, 7, "#ffe9b8");
    }
    shape(pen, [x - wide * 0.3, y, x - wide * 0.05, y, x - wide * 0.45, y + tall, x - wide * 0.7, y + tall], "rgba(255, 255, 255, 0.28)");
    pen.restore();
    const frame = "#5b4048";
    for (let i = 1; i < 3; i++) box(pen, x - wide / 2 + wide * i / 3 - 2, y, 4, tall, frame);
    for (let i = 1; i < 3; i++) box(pen, x - wide / 2, y + tall * i / 3 - 2, wide, 4, frame);
    pen.lineWidth = 7;
    pen.strokeStyle = frame;
    pen.strokeRect(x - wide / 2, y, wide, tall);
    box(pen, x - wide / 2 - 10, y + tall + 2, wide + 20, 9, "#ece0ca");
    box(pen, x - wide / 2 - 10, y + tall + 9, wide + 20, 4, "#b79a80");
  }

  function paintPost(pen, x, top, foot, wide) {
    box(pen, x - wide / 2, top, wide, foot - top, WOOD);
    box(pen, x - wide / 2, top, wide * 0.22, foot - top, lighter(WOOD, 0.3));
    box(pen, x + wide * 0.22, top, wide * 0.28, foot - top, darker(WOOD, 0.28));
    shape(pen, [x - wide * 1.4, top, x + wide * 1.4, top, x + wide * 0.6, top + wide, x - wide * 0.6, top + wide], darker(WOOD, 0.12));
    for (let i = 0; i < 4; i++) box(pen, x - wide * 0.1 + (i % 2) * wide * 0.16, top + (foot - top) * (0.24 + i * 0.18), 1.6, 26, darker(WOOD, 0.35));
  }

  // A big green plant in a pot. Every room of ours has one.
  function paintPlant(pen, x, foot, tall) {
    for (let i = 0; i < 9; i++) {
      const turn = -Math.PI / 2 + (i - 4) * 0.27, far = tall * (0.72 + hash(i, 9) * 0.26), tipX = x + Math.cos(turn) * far * 0.8, tipY = foot - tall * 0.24 + Math.sin(turn) * far * 0.8;
      pen.beginPath();
      pen.moveTo(x, foot - tall * 0.24);
      pen.quadraticCurveTo(between(x, tipX, 0.5) - 17, between(foot - tall * 0.24, tipY, 0.6) - 8, tipX, tipY);
      pen.quadraticCurveTo(between(x, tipX, 0.5) + 17, between(foot - tall * 0.24, tipY, 0.6) + 4, x, foot - tall * 0.24);
      pen.fillStyle = i % 2 ? "#3f8f5f" : "#2f7a58";
      pen.fill();
    }
    shape(pen, [x - tall * 0.16, foot - tall * 0.26, x + tall * 0.16, foot - tall * 0.26, x + tall * 0.11, foot, x - tall * 0.11, foot], "#d9674a");
    box(pen, x - tall * 0.18, foot - tall * 0.29, tall * 0.36, tall * 0.06, "#e8866a");
  }

  // again: this floor comes again and again, so a spot that leaves on the right comes back on the left.
  function paintFloor(pen, area, foot, again = 0) {
    box(pen, area.left, foot, area.wide, area.bottom - foot, FLOOR);
    for (let i = 0; i < 26; i++) {
      const y = foot + 14 + hash(i, 651) * (area.bottom - foot), wide = 60 + hash(i, 652) * 120;
      pen.beginPath();
      for (const more of again ? [-again, 0, again] : [0]) oval(pen, area.left + hash(i, 653) * area.wide + more, y, wide, 5 + (y - foot) * 0.05);
      pen.fillStyle = i % 2 ? "rgba(255, 250, 236, 0.4)" : "rgba(150, 126, 98, 0.12)";
      pen.fill();
    }
    box(pen, area.left, foot - 9, area.wide, 9, "#8c5a4a");
    box(pen, area.left, foot, area.wide, 4, "rgba(80, 50, 50, 0.3)");
  }

  // Sun that falls through a window onto the floor, with the bars of the window in it.
  function paintSunOnFloor(pen, x, foot, wide, long, slide) {
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
      const a = foot + 10 + long * k / 2, b = a + long / 2 - 6, left = x - wide / 2 + wide * i / 3 + 3, w = wide / 3 - 6;
      const at = y => slide * (y - foot) / long;
      shape(pen, [left + at(a), a, left + w + at(a), a, left + w * 1.1 + at(b), b, left + at(b), b], "rgba(255, 240, 196, 0.62)");
    }
  }

  // The door. Behind it there is only light.
  function paintOpenDoor(pen, x, foot, wide, tall) {
    const l = x - wide / 2, r = x + wide / 2, top = foot - tall, leaf = wide * 0.34;
    glow(pen, x, foot - tall * 0.45, tall * 0.95, "255, 240, 190", 0.8);
    inked(pen, () => roundBox(pen, l - 15, top - 15, wide + 30, tall + 15, 6), WOOD, 6, INK);
    const light = pen.createLinearGradient(0, top, 0, foot);
    light.addColorStop(0, "#ffe3a0");
    light.addColorStop(0.55, "#fff4cf");
    light.addColorStop(1, "#fffdf2");
    inked(pen, () => pen.rect(l, top, wide, tall), light, 5, INK);
    shape(pen, [l + 3, foot - tall * 0.1, r - 3, foot - tall * 0.1, r - 3, foot - 2, l + 3, foot - 2], "rgba(255, 214, 130, 0.45)");
    for (const side of [-1, 1]) {                                          // two leaves, swung wide into the room
      const at = side < 0 ? l : r, out = at + side * leaf;
      toy(pen, () => polygon(pen, [at, top, out, top - tall * 0.05, out, foot + tall * 0.07, at, foot]), DOOR, 5, INK, () => {
        shape(pen, [at, top, at + side * leaf * 0.2, top, at + side * leaf * 0.2, foot + 20, at, foot + 20], "rgba(255, 244, 200, 0.45)");
        for (const [a, b] of [[0.1, 0.46], [0.56, 0.9]]) inked(pen, () => polygon(pen, [at + side * leaf * 0.28, top + tall * a, at + side * leaf * 0.8, top + tall * (a - 0.02), at + side * leaf * 0.8, top + tall * (b + 0.03), at + side * leaf * 0.28, top + tall * b]), lighter(DOOR, 0.14), 3, darker(DOOR, 0.5));
      });
      inked(pen, () => circle(pen, at + side * leaf * 0.9, foot - tall * 0.44, 5), YELLOW, 3, INK);
    }
  }

  // The patch of sun in front of the door. This is where the last mat goes.
  function paintPatchOfSun(pen, area) {
    const { foot, deep, door } = places(area), l = door.x - door.wide / 2, long = deep * 0.86;
    const sun = pen.createLinearGradient(0, foot, 0, foot + long);
    sun.addColorStop(0, "rgba(255, 248, 214, 0.95)");
    sun.addColorStop(0.6, "rgba(255, 236, 178, 0.7)");
    sun.addColorStop(1, "rgba(255, 232, 170, 0)");
    shape(pen, [l, foot, l + door.wide, foot, l + door.wide * 1.25 - long * 0.1, foot + long, l - door.wide * 0.15 - long * 0.38, foot + long], sun);
  }

  function paintLoft(pen, area) {
    const { roof, foot, deep, door, light } = places(area), tall = foot - roof, edge = door.x - door.wide / 2 - 50;
    paintCeiling(pen, area, roof);
    paintBricks(pen, area.left, roof + 12, area.wide, tall - 12);
    const every = area.upright ? 300 : 215, wide = area.upright ? 170 : 124, spots = [];
    for (let x = area.left + every * 0.44; x + wide / 2 < light.x - 26; x += every) spots.push(x);
    for (const x of spots) paintMorningWindow(pen, x, roof + tall * 0.13, wide, tall * 0.62);
    for (const x of spots) paintPost(pen, x + every / 2 > edge ? x - every / 2 : x + every / 2, roof + 12, foot, area.upright ? 30 : 22);
    paintFloor(pen, area, foot);
    for (const x of spots) paintSunOnFloor(pen, x, foot, wide * 0.95, deep * 0.4, 60);
    paintPatchOfSun(pen, area);
    paintOpenDoor(pen, door.x, foot, door.wide, door.tall);
    if (!area.upright) paintPlant(pen, area.right - 40, foot + 26, tall * 0.62);
  }

  // Dust that dances in the sun.
  function drawDust(brush, area, t) {
    const { spot, foot } = places(area);
    brush.fillStyle = "rgba(255, 250, 225, 0.8)";
    brush.beginPath();
    for (let i = 0; i < 12; i++) {
      const rise = (t * 0.05 + hash(i, 3)) % 1;
      circle(brush, spot.x - 70 + hash(i, 1) * 190 + Math.sin(t * 0.7 + i) * 12, between(spot.y + 40, foot - 210, rise), 1.4 + hash(i, 2) * 1.8);
    }
    brush.fill();
  }

  // The last mat. After you put it there, you see it again and again. It stays empty.
  function drawLastMat(brush, area, open) {
    const { spot } = places(area);
    glow(brush, spot.x, spot.y, 120 * spot.size, "255, 236, 160", 0.5 * open);
    drawMat(brush, spot.x, spot.y, spot.size, "#ff8f6b", open);
  }

  // "friend0" is the first friend you saved. The list is never empty, the classmates are in it, too.
  function comeAlong() { const list = MyClass.list(3); return who => who.startsWith("friend") ? list[Number(who[6]) % list.length] : who; }


  // ==========================================================
  //  4. THE AWARD COMES HOME
  //  Everybody in one long row. Flick, and the star goes on.
  // ==========================================================

  // One flick is one pair of hands. Nobody is in a hurry: a flick that comes early waits.
  addHand("nextpagePass", {
    shows: now => HANDS.move.shows(now, { move: "turnOut" }),
    move(room, beat) { this.flick(room, beat); },
    step(room, beat) {
      const my = room.my;
      if (!beat.yours && room.quiet > 4 && my.goal === my.now && my.since > 1.9) my.goal = Math.min(beat.to, my.now + 1);      // the row goes on without you, too
      if (my.now >= beat.to && my.since > FLY) room.done();
    },
    flick(room, beat) { room.my.goal = Math.min(beat.to, Math.max(room.my.goal, room.my.now + 1)); },
    play() { return [["flick", "right"], ["wait", 1.2]]; }
  });

  // First a look along the whole row. Any touch goes on. A flick knows already what comes: then the star flies at once.
  addHand("nextpageLook", {
    quietIsRight: true, fingerIsRight: true,
    move(room, beat, name) { Object.assign(room.my, { touched: true, eager: room.my.eager || name !== "reachUp" }); },
    step(room) { if (room.beatTime > (room.my.touched ? LOOK_LEAST : Math.max(LOOK_MOST, Rooms.readingAll()))) room.done(); },
    play() { return [["wait", 0.5], ["flick", "right"]]; }
  });

  const rowOf = () => ROW.filter(one => one.who !== heroNow().id);         // are you a founder? Then you are in the row only once
  const placeInRow = (room, who) => room.my.row.findIndex(one => one.who === who);

  function rowPlaces(area) {
    const { upright, bottom, tall } = area, size = upright ? 2.2 : 1.6;
    return { size, gap: size * (upright ? 78 : 88), floor: bottom - tall * (upright ? 0.22 : 0.11) };
  }

  // Where the star is while somebody holds it, for a grown-up of size 1. x is to the side, y is up.
  const HOW = {
    hug:    { pose: "hold",    at: () => [9, 46] },
    dance:  { pose: "dance",   at: t => [Math.sin(t * 5) * 9, 98 + Math.abs(Math.sin(t * 5)) * 8] },
    twirl:  { pose: "handOut", at: () => [22, 60], turn: t => t * 5 },
    listen: { pose: "hold",    at: t => [25, 72 + Math.sin(t * 6) * 1.5], turn: () => 0.25 },
    lift:   { pose: "cheer",   at: t => [Math.sin(t * 7) * 7, 112 + Math.abs(Math.sin(t * 6)) * 8], turn: t => Math.sin(t * 7) * 0.3 },
    polish: { pose: "hold",    at: t => [10 + Math.sin(t * 13) * 3, 46], turn: t => Math.sin(t * 13) * 0.16 },
    up:     { pose: "reachUp", at: () => [10, 104] }
  };

  // The star in somebody's hands. Number row.length is the shelf.
  function starSpot(room, number, t) {
    const { my } = room, { size, gap, floor } = rowPlaces(room.box), one = my.row[number];
    if (!one) return { ...shelfPlace(room), y: shelfPlace(room).y - 16 * size, turn: 0 };
    const how = HOW[one.does], [x, y] = how.at(t), small = one.who === "xavier" ? 0.7 : 1;
    return { x: number * gap + x * size * small, y: floor - y * size * small, turn: how.turn && !calmMotion ? how.turn(t) : 0 };
  }

  function shelfPlace(room) {
    const { size, gap, floor } = rowPlaces(room.box);
    return { x: (room.my.row.length - 1) * gap + gap * 1.5 + 60, y: floor - 104 * size, wide: 350 };
  }

  const shelfCandle = i => (i < 10 ? -164 + i * 13.4 : 164 - (i - 10) * 13.4);

  const passBeats = room => {
    const { row } = room.my, to = who => placeInRow(room, who), last = row.length - 1;
    return [
      { hand: "nextpageLook", say: "LSP wrote: “This win belongs to all of us.”", done: ({ my }) => { if (my.eager) my.goal = 1; } },
      { hand: "nextpagePass", to: to("xavier"), say: "Pass it on! Everybody holds it once.", done: reach(to("xavier")) },
      { hand: "nextpagePass", to: to("meche"), say: "Careful! Okay, not that careful.", done: reach(to("meche")) },
      { hand: "nextpagePass", to: to("you"), say: "She says it needs salt.", done: reach(to("you")) },
      { hand: "nextpagePass", yours: true, to: last, say: "Your hands, too.", done: reach(last) },
      { slow: true, seconds: 7, say: "And one light. It stays lit.",
        start: now => { now.my.goal = now.my.row.length; now.laterInRoom(2.2, () => { now.my.lit = now.time; Sound.play("lantern"); }); },
        done: () => News.hang(13) }
    ];
  };
  // The end of a beat, whoever did it: the star is there.
  const reach = number => ({ my }) => { my.goal = Math.max(my.goal, number); if (my.now < number) Object.assign(my, { now: number, since: 0 }); };

  function stepRow(room, dt) {
    const my = room.my, { gap } = rowPlaces(room.box), one = my.row[my.now];
    my.since += dt;
    if (my.now < my.goal && my.since > FLY + ((one && one.holds) || HOLDS)) { my.now++; my.since = 0; Sound.play("join"); }
    const first = room.box.wide / 2 - gap * 0.75, last = shelfPlace(room).x - (room.box.upright ? 60 : 120);
    const look = room.beatNow === 0 ? between((my.row.length - 2) * gap, 0, calmMotion ? 1 : smooth((room.time - 0.4) / 3)) : my.now * gap;      // first a look along the whole row
    const goal = my.now >= my.row.length - 1 && my.goal >= my.row.length - 1 ? last : Math.max(first, Math.min(last, look));
    my.cam = my.cam === null ? Math.max(first, look) : my.cam + (goal - my.cam) * Math.min(1, dt * (room.beatNow === 0 ? 9 : 3.4));
  }

  // The long wall behind the row. One piece of it is painted, and then it comes again and again.
  // No plant here: it would grow out of somebody's head.
  const BAY = 620;
  function paintBay(pen, area, last) {
    const { floor, size } = rowPlaces(area), foot = floor - 26 * size, roof = area.upright ? area.top + 150 : 34, piece = { ...area, left: 0, right: BAY, wide: BAY, middle: BAY / 2 };
    paintCeiling(pen, piece, roof);
    paintBricks(pen, 0, roof + 12, BAY, foot - roof - 12);
    const tall = foot - roof;
    if (!last) paintMorningWindow(pen, 170, roof + tall * 0.12, area.upright ? 210 : 190, tall * 0.6);
    for (const x of last ? [0, BAY] : [0, 340, BAY]) paintPost(pen, x, roof + 12, foot, 26);
    paintFloor(pen, piece, foot, BAY);
    if (!last) paintSunOnFloor(pen, 170, foot, 200, (area.bottom - foot) * 0.6, 46);
  }

  // The end of the wall: a shelf with the twenty candles of your training. The clippings hang above it.
  function paintShelf(pen, x, y) {
    for (const side of [-130, 130]) inked(pen, () => polygon(pen, [x + side - 7, y + 6, x + side + 7, y + 6, x + side + 7, y + 34, x + side - 7, y + 22]), darker(WOOD, 0.3), 3.5, INK);
    for (let i = 0; i < 20; i++) {
      const high = 20 + hash(i, 4) * 12;
      inked(pen, () => roundBox(pen, x + shelfCandle(i) - 4.6, y - high, 9.2, high, 2), i % 3 ? CREAM : "#f7c9cf", 2.4, INK);
    }
    inked(pen, () => roundBox(pen, x - 178, y, 356, 12, 3), WOOD, 4, INK);
  }

  function drawRow(brush, room, t) {
    const { my, box: area } = room, { size, gap, floor } = rowPlaces(area), end = shelfPlace(room), last = end.x - (area.upright ? 60 : 120);
    const slide = area.middle - my.cam, wall = area.middle - last + (last - my.cam) * 0.72;          // the wall is farther away, so it moves less
    const name = "bay" + Math.round(area.tall) + area.upright, bay = room.strip(name, BAY, area.tall, pen => { pen.translate(0, -area.top); paintBay(pen, area); });
    const left = wall + end.x - BAY / 2;                                   // every piece of the wall starts from the last one
    for (let x = left % BAY - BAY; x < area.right; x += BAY) if (Math.abs(x - left) > 1 && x + BAY > 0) brush.drawImage(bay, x, area.top, BAY + 1, area.tall);
    if (left < area.right) {
      const last = room.strip("last " + name, BAY, area.tall, pen => { pen.translate(0, -area.top); paintBay(pen, area, true); paintShelf(pen, BAY / 2, end.y); });
      brush.drawImage(last, left, area.top, BAY, area.tall);
      brush.save();
      brush.translate(left, 0);                                            // so the wall of clippings is painted only once
      News.drawWall(brush, BAY / 2 - 340, end.y - (area.upright ? 262 : 236), 510, 190);      // sideways a bit lower: the words are above it
      brush.restore();
      glow(brush, wall + end.x, end.y - 20, 210, "255, 226, 150", 0.55);
      drawFlames(brush, wall + end.x, end.y, t);
    }
    const star = flyingStar(room, slide, wall, t);
    glow(brush, star.x, star.y, 70 * size, "255, 214, 90", 0.85);
    my.row.forEach((one, i) => {
      const x = slide + i * gap;
      if (x < -gap || x > area.right + gap) return;
      drawShadow(brush, x, floor + 2, 30 * size);
      drawPerson(brush, my.look(one.who), rowPose(room, i), x, floor, t + i * 0.7, { size, shoes: true });
    });
    if (my.row.length - 1 > my.now || !my.lit) drawLight(brush, slide + (my.row.length - 1) * gap + 24 * size, floor - 34 * size, size * 0.6, t);
    drawStar(brush, star.x, star.y, 19 * size, star.turn);
    if (my.lit) drawLight(brush, wall + end.x + 196 - 14, end.y, 1.05, t);
    if (my.now === placeInRow(room, "meche") && my.since > FLY) drawSalt(brush, room, slide, t);
  }

  function rowPose(room, number) {
    const my = room.my;
    if (number === my.now && my.since > FLY * 0.6) return HOW[my.row[number].does].pose;
    if (number === my.now + 1 && my.goal > my.now) return "handOut";
    if (number < my.now) return number % 3 === 1 ? "cheer" : "clap";
    return number % 2 ? "stand" : "talk";
  }

  function flyingStar(room, slide, wall, t) {
    const { now, since, row } = room.my, part = smooth(since / FLY), to = starSpot(room, now, t), from = now ? starSpot(room, now - 1, t) : to;
    return { x: between(slide + from.x, (now >= row.length ? wall : slide) + to.x, part), y: between(from.y, to.y, part) - (now ? Math.sin(part * Math.PI) * 46 : 0), turn: to.turn };
  }

  // Doña Meche knows what every good thing needs.
  function drawSalt(brush, room, slide, t) {
    const spot = starSpot(room, room.my.now, t);
    brush.fillStyle = "#ffffff";
    brush.beginPath();
    for (let i = 0; i < 9; i++) { const fall = (t * 1.1 + hash(i, 5)) % 1; circle(brush, slide + spot.x - 16 + hash(i, 6) * 34, spot.y - 74 + fall * 66, 2.4); }
    brush.fill();
  }

  function drawFlames(brush, x, y, t) {
    for (const [color, big] of [["#ffb02e", 1], ["#fff3b8", 0.5]]) {
      brush.beginPath();
      for (let i = 0; i < 20; i++) {
        const high = 20 + hash(i, 4) * 12, sway = Math.sin(t * 7 + i * 2) * 0.8;
        oval(brush, x + shelfCandle(i) + sway, y - high - 7, 3.4 * big, 6.4 * big + sway * 0.5);
      }
      brush.fillStyle = color;
      brush.fill();
    }
  }

  addRoom("nextpageRow", {
    chapter: "nextpage", name: "The award comes home", music: "muralpark",
    start() {
      const row = rowOf(), look = comeAlong();
      kit.hiddenCanvas(4, 4, 1, pen => row.forEach(one => drawPerson(pen, look(one.who), "stand", 0, 0, 0)));      // everybody gets dressed before the look along the row, so it does not stutter
      return { row, look, now: 0, goal: 0, since: 9, cam: null, lit: 0 };
    },
    beats: passBeats, step: stepRow, draw: drawRow
  });


  // ==========================================================
  //  5. THE LAST MAT
  // ==========================================================

  const inYourArms = room => { const you = room.my.spots(room).find(one => one.who === "you"); return { x: you.x + 12 * you.size, y: you.y - 46 * you.size, size: you.size }; };
  const doorSpot = room => places(room.box).spot;
  const carry = room => [{ id: "from", ...inYourArms(room), size: 0 }, { id: "to", x: doorSpot(room).x, y: doorSpot(room).y, size: 0 }];
  const unroll = room => { const { x, y, size } = doorSpot(room); return [{ id: "from", x: x - 52 * size, y, size: 0 }, { id: "to", x: x + 56 * size, y, size: 0 }]; };

  const TO_ROLL = CLASS.flat().length - 1;                                 // Doña Meche brings her own

  const matBeats = [
    { say: "And that's where we are now." },
    { hand: "tap", times: Math.ceil(TO_ROLL / 2), say: "Class starts soon. Roll out the mats!",
      each: room => { room.my.rolled.push(room.time, room.time + 0.28); Sound.play("join"); Sound.play("mat"); },
      done: room => { while (room.my.rolled.length < TO_ROLL) room.my.rolled.push(room.time + room.my.rolled.length * 0.15); } },
    { hand: "drag", spots: carry, say: "One more. Put it by the door.",
      done: room => { room.my.brought = room.time; Sound.play("pop"); } },
    { hand: "drag", spots: unroll, say: "Who is it for? Somebody you haven't met yet.",
      done: room => { room.my.opened = room.time; Sound.play("mat"); Sound.play("chime"); } },
    { slow: true, seconds: 5, say: "Who is it for? Somebody you haven't met yet." }
  ];

  // How far the last mat is open: it follows your finger.
  function pulled(room) {
    const my = room.my, [from, to] = unroll(room);
    if (my.opened) return between(my.pull, 1, smooth((room.time - my.opened) / 0.5));
    return my.pull = room.beat.spots === unroll && room.inHand ? Math.max(0, Math.min(0.94, (room.inHand.x - from.x) / (to.x - from.x))) : 0;
  }

  function drawMatRoom(brush, room, t) {
    const { my, box: area } = room, at = places(area), spots = my.spots(room);
    room.painted(brush, "loft", paintLoft);
    drawLightOnWall(brush, at.light.x, at.light.y, 1, t);
    let mat = 0;
    for (const spot of spots) {
      if (spot.who === "meche") continue;                                  // she brings her own, the green one
      const since = room.time - my.rolled[mat];
      if (since > 0) drawMat(brush, spot.x, spot.y + 4 * spot.size, spot.size, matFor(spot.who, mat), smooth(since / 0.5));
      mat++;
    }
    drawDust(brush, area, t);
    const you = spots.find(one => one.who === "you"), walk = my.brought ? smooth((room.time - my.brought) / 1.1) : 0, near = at.spot;
    const x = between(you.x, near.x - 104 * near.size, walk), y = between(you.y, near.y + 22, walk), size = between(you.size, near.size * 1.05, walk);
    const inHand = room.beat.spots === carry && room.inHand, placed = my.brought && walk > 0.8;
    if (placed) drawLastMat(brush, area, pulled(room));
    drawShadow(brush, x, y + 2, 30 * size);
    drawPerson(brush, "you", walk > 0 && walk < 1 ? "walk" : placed ? "stand" : "hold", x, y, t, { size });
    if (my.rolled.length >= TO_ROLL && !placed) {
      if (inHand) drawRoll(brush, inHand.x, inHand.y, 1.7, "#ff8f6b"); else drawRoll(brush, x + 12 * size, y - 46 * size, size, "#ff8f6b");
    }
  }

  const matFor = (who, i) => who === "you" || who === "meche" ? matColor(who) : MATS[(i * 5 + 3) % MATS.length];

  addRoom("nextpageMat", {
    chapter: "nextpage", name: "The last mat", music: "muralpark",
    start: () => ({ spots: room => classSpots(room.box), rolled: [], brought: 0, opened: 0, pull: 0 }),
    beats: matBeats, draw: drawMatRoom
  });


  // ==========================================================
  //  6. THE CHALK DOORS
  //  Everything that happened is in color. What has not happened
  //  yet is chalk.
  // ==========================================================

  // Chalk pictures are lists of dots. 0, 0 is the top left corner and 1, 1 is the bottom right.
  const ring = (x, y, r, from = 0, to = 1, dots = 12) => Array.from({ length: dots + 1 }, (_, i) => { const a = (from + (to - from) * i / dots) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
  const tips = (x, y, r) => Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * TAU / 10, far = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * far, y + Math.sin(a) * far]; });
  const ray = i => { const a = i * TAU / 8; return [[0.5 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3], [0.5 + Math.cos(a) * 0.44, 0.5 + Math.sin(a) * 0.44]]; };
  const heart = (x, y, r) => Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU, s = Math.sin(a); return [x + s * s * s * r, y - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * r]; });

  const PICTURES = {
    sun: [ring(0.5, 0.5, 0.2), ...[0, 1, 2, 3, 4, 5, 6, 7].map(ray)],
    tree: [ring(0.5, 0.36, 0.28), [[0.44, 0.62], [0.44, 0.95]], [[0.56, 0.62], [0.56, 0.95]], [[0.2, 0.95], [0.8, 0.95]]],
    drum: [ring(0.5, 0.36, 0.3, 0, 1).map(([x, y]) => [x, 0.36 + (y - 0.36) * 0.36]), [[0.2, 0.36], [0.24, 0.78]], [[0.8, 0.36], [0.76, 0.78]], ring(0.5, 0.78, 0.26, 0, 0.5, 6).map(([x, y]) => [x, 0.78 + (y - 0.78) * 0.36]), [[0.34, 0.24], [0.14, 0.04]], [[0.66, 0.24], [0.86, 0.04]]],
    heart: [heart(0.5, 0.46, 0.4)],
    bike: [ring(0.24, 0.66, 0.19), ring(0.76, 0.66, 0.19), [[0.24, 0.66], [0.4, 0.34], [0.66, 0.34], [0.5, 0.66], [0.24, 0.66]], [[0.5, 0.66], [0.4, 0.34]], [[0.76, 0.66], [0.64, 0.24], [0.76, 0.2]], [[0.33, 0.28], [0.47, 0.28]]],
    mat: [ring(0.2, 0.56, 0.13), ring(0.2, 0.56, 0.05), [[0.2, 0.69], [0.95, 0.69], [0.86, 0.44], [0.2, 0.43]]],
    paper: [[[0.2, 0.08], [0.8, 0.08], [0.8, 0.92], [0.2, 0.92], [0.2, 0.08]], tips(0.5, 0.36, 0.17), [[0.32, 0.66], [0.68, 0.66]], [[0.36, 0.78], [0.64, 0.78]]],
    houses: [[[0.04, 0.9], [0.04, 0.5], [0.2, 0.32], [0.36, 0.5], [0.36, 0.9]], [[0.36, 0.9], [0.36, 0.34], [0.64, 0.34], [0.64, 0.9]], [[0.64, 0.5], [0.8, 0.32], [0.96, 0.5], [0.96, 0.9]], [[0, 0.9], [1, 0.9]], [[0.45, 0.9], [0.45, 0.68], [0.55, 0.68], [0.55, 0.9]], [[0.15, 0.6], [0.25, 0.6]], [[0.75, 0.6], [0.85, 0.6]]],
    book: [[[0.5, 0.34], [0.32, 0.24], [0.08, 0.28], [0.08, 0.76], [0.32, 0.72], [0.5, 0.82], [0.68, 0.72], [0.92, 0.76], [0.92, 0.28], [0.68, 0.24], [0.5, 0.34], [0.5, 0.82]], [[0.18, 0.42], [0.4, 0.44]], [[0.18, 0.56], [0.4, 0.58]], tips(0.72, 0.5, 0.12)],
    window: [[[0.16, 0.1], [0.84, 0.1], [0.84, 0.8], [0.16, 0.8], [0.16, 0.1]], ring(0.5, 0.8, 0.2, 0.5, 1, 8), [[0.5, 0.5], [0.5, 0.36]], [[0.33, 0.57], [0.24, 0.46]], [[0.67, 0.57], [0.76, 0.46]], [[0.06, 0.8], [0.94, 0.8]]],
    letter: [[[0.2, 0.08], [0.8, 0.08], [0.8, 0.92], [0.2, 0.92], [0.2, 0.08]], [[0.32, 0.24], [0.68, 0.24]], [[0.32, 0.36], [0.6, 0.36]], heart(0.5, 0.64, 0.17)]
  };

  // strokes: a list of lines, and each line is a list of dots.
  function drawChalk(brush, strokes, x, y, wide, tall, thick, color = CHALK) {
    const seen = brush.globalAlpha;                                        // a pale door stays pale
    brush.save();
    brush.lineCap = brush.lineJoin = "round";
    brush.strokeStyle = color;
    brush.beginPath();
    for (const dots of strokes) {
      if (dots.length === 1) dots.push([dots[0][0] + 0.004, dots[0][1]]);
      dots.forEach(([a, b], i) => i ? brush.lineTo(x + a * wide, y + b * tall) : brush.moveTo(x + a * wide, y + b * tall));
    }
    if (color === CHALK) { brush.lineWidth = thick * 1.9; brush.globalAlpha = seen * 0.28; brush.stroke(); brush.globalAlpha = seen * 0.95; }      // a little dust around it
    brush.lineWidth = thick;
    brush.stroke();
    brush.restore();
  }

  // ---------- your own door, and how it is saved ----------
  // boxes.maybe.lines is one long list of dots with a null between two lines.
  // boxes.maybe.pictures says how many of the three small pictures are on it already.

  const isDot = one => Array.isArray(one) && one.length === 2 && one.every(n => Number.isFinite(n) && n >= 0 && n <= 1);
  const goodDots = () => (Array.isArray(boxes.maybe.lines) ? boxes.maybe.lines : []).filter(one => one === null || isDot(one)).slice(0, MOST_DOTS);

  function strokesOf(dots) {
    const strokes = [[]];
    for (const dot of dots) if (dot) strokes[strokes.length - 1].push(dot); else strokes.push([]);
    return strokes.filter(one => one.length);
  }

  function saveDoor({ dots, pictures }) {
    Object.assign(boxes.maybe, { lines: dots.slice(0, MOST_DOTS), pictures });
    if (dots.length) { boxes.maybe.door = "yours"; keepBox("maybe"); }
    else keepBox("maybe", { empty: ["lines", "door"] });                   // the sponge was here: the door is nobody's again
  }
  function savedPictures() { return goodDots().length ? Math.max(0, Math.min(MOST_PICTURES, Math.floor(boxes.maybe.pictures) || 0)) : 0; }

  // The chalk never runs out. Is the door full? Then the dots that matter least go: those in the middle of a straight piece.
  // You do not see it, because the line still goes through the same corners. Nothing but corners left? Then the oldest line goes.
  // The first ones in the list, my.kept of them, always stay: your small pictures, and what you drew the last time.
  function makeRoom(my, howMany) {
    const { dots } = my, bend = i => {                                     // how much the line turns at this dot
      const a = dots[i - 1], b = dots[i], c = dots[i + 1];
      return a && b && c ? Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) : 9;      // the ends of a line stay
    };
    while (dots.length + howMany > MOST_DOTS) {
      let least = my.kept;
      for (let i = my.kept + 1; i < dots.length; i++) if (bend(i) < bend(least)) least = i;
      if (bend(least) < 9) dots.splice(least, 1); else dots.splice(my.kept, dots.indexOf(null, my.kept + 1) - my.kept);
      my.sorted = -1;
    }
  }

  // Three places on your door for three small pictures, from the top down. A door is taller than wide, so they are squashed.
  const onDoor = (dot, place) => [Math.round((0.27 + dot[0] * 0.46) * 1000) / 1000, Math.round((0.07 + place * 0.3 + dot[1] * 0.46 * DOOR_SHAPE) * 1000) / 1000];
  const DOOR_SHAPE = 0.64;               // how wide a chalk door is, if it is 1 tall

  // Everybody can ask for this picture. The title page does: CHAPTERS.nextpage.drawDoor(brush, x, foot, tall, open, t)
  // open: 0 is shut. 1 is how you left it: open a hand wide, and warm light comes out.
  function drawMyDoor(brush, x, foot, tall, open = 0, t = 0) {
    const dots = goodDots(), door = { x, foot, tall, wide: tall * DOOR_SHAPE }, left = x - door.wide / 2;
    if (!dots.length) return false;
    if (!open) box(brush, left, foot - tall, door.wide, tall, LEAF);       // there is no wall behind it here, so it brings its own wood
    drawChalkDoor(brush, door, null, open, t);
    onLeaf(brush, door, open, () => drawChalk(brush, strokesOf(dots), left, foot - tall, door.wide, tall, tall / 45));
    return true;
  }

  // The lines of your door, sorted once for every new dot.
  function linesNow(my) {
    if (my.sorted !== my.dots.length || my.sortedFrom !== my.dots) Object.assign(my, { sorted: my.dots.length, sortedFrom: my.dots, lines: strokesOf(my.dots) });
    return my.lines;
  }
  const LEAF = "#7d4a4a";                // the wood of a door that is open
  const KNOB = 0.7;                      // how far down the knob is. The small picture sits above it
  const FRAME = [[[0, 1], [0, 0], [1, 0], [1, 1]], [[-0.08, 1], [1.08, 1]], ring(0.88, KNOB, 0.035, 0, 1, 8)];

  // ---------- where the doors are ----------

  function doorPlaces(area) {
    const { left, wide, top, bottom, middle, upright, tall } = area, list = [];
    // Two, three or six doors in one row: a phone upright, a tablet, a phone on its side.
    const across = upright ? 2 : wide < 1000 ? 3 : 6, step = { 2: wide * 0.42, 3: wide * 0.29, 6: wide / 6.35 }[across], high = { 2: tall * 0.185, 3: tall * 0.33, 6: tall * 0.5 }[across];
    for (let i = 0; i < 6; i++) {
      const row = Math.floor(i / across), x = middle + (i % across - (across - 1) / 2) * step;
      list.push({ x, foot: { 2: top + tall * (0.4 + row * 0.222), 3: top + tall * (0.52 + row * 0.395), 6: bottom - tall * 0.14 }[across], tall: high, wide: high * DOOR_SHAPE });
    }
    const big = upright ? tall * 0.47 : tall * 0.72;
    list.big = { x: upright ? middle : middle, foot: upright ? top + tall * 0.69 : bottom - tall * 0.05, tall: big, wide: big * DOOR_SHAPE };
    return list;
  }

  // The place of your own door now: small on the wall, or big when it is your turn.
  function myDoorNow(room) {
    const list = doorPlaces(room.box), part = room.my.close !== null ? calmMotion ? 1 : smooth((room.time - room.my.close) / 0.7) : 0, now = {};
    for (const key of ["x", "foot", "tall", "wide"]) now[key] = between(list[5][key], list.big[key], part);
    return now;
  }

  // Your own door is pale at first. When all five are open it is your turn. (You drew on it before? Then it is ready at once.)
  const nextShut = room => [0, 1, 2, 3, 4].find(i => !room.my.open[i]);
  const myTurn = room => room.my.again || nextShut(room) === undefined;

  // The ring glows around the knob of every door that is still shut, but you may tap anywhere on a door. An open one says its words again.
  const allDoors = room => doorPlaces(room.box)
    .map(({ x, foot, tall, wide }, i) => ({ id: i < 5 ? i : "mine", x: x + wide * 0.38, y: foot - tall * (1 - KNOB), size: 0 }))
    .filter(({ id }) => id === "mine" ? myTurn(room) : !room.my.open[id] && !room.my.waiting.includes(id));
  const doorAt = (room, x, y) => doorPlaces(room.box).findIndex(door => Math.abs(x - door.x) < door.wide * 0.58 && y < door.foot + door.tall * 0.05 && y > door.foot - door.tall * 1.05);

  // Which doors were open the last time? You left in the middle, and they still are. At the end of this room they are forgotten.
  const openBefore = () => Array.isArray(boxes.maybe.opened) ? boxes.maybe.opened : [];

  // Tap a door as often as you like. Your own door goes on. Is it not your turn yet? Then a tap there opens the next maybe,
  // so nobody walks past them. Nobody taps? Then they open by themselves, one after another.
  // Fast fingers? A door you tap too soon opens only a crack and waits, until the maybe before it was on the glass long enough.
  addHand("nextpageMaybe", {
    quietIsRight: true,
    tap(room, beat, x, y) {
      const door = doorAt(room, x, y), spot = door < 0 && room.spotAt(x, y);
      if (door >= 0) this.pick(room, door < 5 ? door : "mine"); else if (spot) this.pick(room, spot.id);
    },
    key(room, beat, name) {
      const all = room.spots();
      if (!all.length) return;                                             // every door waits its turn already
      if (name === "left") room.glow = (room.glow + all.length - 1) % all.length;
      if (name === "right") room.glow = (room.glow + 1) % all.length;
      if (name === "jump") this.pick(room, all[room.glow].id);
    },
    pick(room, id) {
      const my = room.my, soon = room.time - my.told < LISTEN || my.waiting.length > 0;
      if (id === "mine" && !myTurn(room)) id = [0, 1, 2, 3, 4].find(i => !my.open[i] && !my.waiting.includes(i));
      if (id === undefined || my.waiting.includes(id) || (soon && id === my.last)) return;
      if (!soon) return this.tell(room, id);
      my.waiting.push(id);
      Sound.play("pop");
      room.glow = 0;
    },
    tell(room, id) {
      if (id === "mine") return room.done();
      const my = room.my;
      if (!my.open[id]) my.open[id] = room.time;
      Object.assign(my, { told: room.time, last: id });
      Object.assign(boxes.maybe, { door: boxes.maybe.door === "yours" ? "yours" : MAYBES[id].id, opened: MAYBES.filter((_, i) => my.open[i]).map(one => one.id) });
      keepBox("maybe");
      room.say(MAYBES[id].words);
      Sound.play("join");
      room.glow = 0;                                                       // the next door that is still shut
    },
    step(room) {
      const my = room.my;
      if (my.waiting.length && room.time - my.told >= LISTEN) return this.tell(room, my.waiting.shift());
      const next = nextShut(room), wait = 2.5 + (my.last >= 0 ? MAYBES[my.last].words.length * 0.11 : 1.5);
      if (room.quiet < 5 || room.time - my.told < wait) return;
      if (next === undefined) room.done(); else this.pick(room, next);
    },
    play(room) { const [next] = room.spots(); return next ? [["tap", next.x, next.y], ["wait", 0.5]] : [["wait", 0.5]]; }
  });

  // ---------- drawing on your own door ----------

  function toyPlaces(room) {
    const { upright, middle, left, right } = room.box, big = doorPlaces(room.box).big, reach = Math.max(78, 47 / view.scale), size = 32;
    const step = reach * 1.06, next = reach * 1.13, first = big.foot - big.tall + reach * 0.62;      // from one round place to the next one
    // Six small pictures and the sponge sit together like honeycomb: four, and three in the gaps. Upright they are two rows under the door, sideways two columns beside it.
    const list = [...TOYBOX, "rub"].map((id, i) => upright
      ? { id, size, x: middle + (i < 4 ? i - 2.5 : i - 6) * step, y: big.foot + reach * (i < 4 ? 0.92 : 1.96) }
      : { id, size, x: left + 20 + reach * (0.8 + (i % 2) * 1.08), y: first + (Math.floor(i / 2) + (i % 2) / 2) * next });
    // "Go on" is on the other side, all alone.
    list.push({ id: "ready", name: "Go on", size: reach * 0.6, ...(upright ? { x: middle + step * 2.08, y: big.foot + reach * 1.2 } : { x: right - reach * 1.4, y: big.foot - reach * 0.8 }) });
    return list;
  }

  // Three small pictures fit on your door. After that only the sponge and "Go on" glow.
  const toySpots = room => toyPlaces(room).filter(({ id }) => !PICTURES[id] || room.my.pictures < MOST_PICTURES);

  addHand("nextpageChalk", {
    quietIsRight: true,
    down(room, beat, x, y) {
      const dot = this.dotAt(room, x, y);
      if (room.spotAt(x, y) || !dot) return;
      makeRoom(room.my, 2);
      Object.assign(room.my, { drawing: room.finger.id, rested: 0 });
      room.my.dots.push(null, dot);
    },
    // While the finger is down, the chalk goes after it.
    step(room, beat, dt) {
      const { my, finger } = room;
      if (my.drawing !== null) {
        if (!finger || finger.id !== my.drawing || my.rested > 4) return this.lift(room);         // a hand that only rests on the glass does not draw
        my.rested += dt;
        const dot = this.dotAt(room, finger.x, finger.y), last = my.dots[my.dots.length - 1];
        if (!dot || Math.hypot(dot[0] - last[0], (dot[1] - last[1]) / DOOR_SHAPE) < 0.022) return;
        makeRoom(my, 1);
        my.dots.push(dot);
        my.rested = room.quiet = 0;
        return;
      }
      if (room.quiet > (my.dots.length ? 14 : PATIENCE_ROOM)) this.pick(room, my.dots.length ? "ready" : "sun");        // nobody draws? Then we draw a sun together
    },
    up(room) { this.lift(room); },
    tap(room, beat, x, y) {
      if (room.my.drawing !== null) return this.lift(room);
      const spot = room.spotAt(x, y);
      if (spot) this.pick(room, spot.id);
    },
    key(room, beat, name) {
      const all = room.spots();
      if (name === "left") room.glow = (room.glow + all.length - 1) % all.length;
      if (name === "right") room.glow = (room.glow + 1) % all.length;
      if (name === "jump") this.pick(room, all[room.glow].id);
    },
    pick(room, id) {
      const my = room.my;
      room.quiet = 0;
      if (id === "ready") return room.done();
      if (id === "rub") { Object.assign(my, { dots: [], kept: 0, pictures: 0 }); Sound.play("paper"); return saveDoor(my); }
      if (my.pictures >= MOST_PICTURES) return;
      const more = PICTURES[id].flatMap(dots => [null, ...dots.map(dot => onDoor(dot, my.pictures))]);
      makeRoom(my, more.length);
      my.dots.unshift(...more);
      my.kept += more.length;
      my.pictures++;
      room.glow = my.pictures === MOST_PICTURES ? 1 : (TOYBOX.indexOf(id) + 1) % TOYBOX.length;      // all three are there: "Go on"
      Sound.play("join");
      saveDoor(my);
    },
    // Nobody draws? Then the pencil shows how.
    hint(brush, room) {
      if (room.my.dots.length || room.my.drawing !== null) return;
      const { x, foot, tall, wide } = myDoorNow(room), dots = PICTURES.heart[0], many = 2 + Math.floor((room.time % 3) / 3 * (dots.length + 3)), [a, b] = dots[Math.min(dots.length, many) - 1];
      brush.globalAlpha = 0.6;
      drawChalk(brush, [dots.slice(0, many)], x - wide * 0.3, foot - tall * 0.75, wide * 0.6, wide * 0.6, tall / 48);
      drawPencil(brush, x - wide * 0.3 + a * wide * 0.6 + 62, foot - tall * 0.75 + b * wide * 0.6 + 86, 1, -2.2);
    },
    lift(room) {
      if (room.my.drawing === null) return;
      room.my.drawing = null;
      saveDoor(room.my);
    },
    dotAt(room, x, y) {
      const door = myDoorNow(room), a = (x - door.x) / door.wide + 0.5, b = (y - door.foot) / door.tall + 1;
      return a < 0 || b < 0 || a > 1 || b > 1 ? null : [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000];
    },
    play(room) {
      const { x, foot, tall, wide } = myDoorNow(room), all = toyPlaces(room), pick = id => ["tap", all.find(one => one.id === id).x, all.find(one => one.id === id).y];
      return [["slide", x - wide * 0.3, foot - tall * 0.2, x + wide * 0.3, foot - tall * 0.3, 0.4], pick("heart"), pick("tree"), pick("sun"), pick("ready")];
    }
  });

  const doorBeats = [
    { hand: "nextpageMaybe", spots: allDoors, most: 900, say: "Tap a chalk door.",
      done: room => { MAYBES.forEach((_, i) => { room.my.open[i] = room.my.open[i] || room.time; }); } },
    { hand: "nextpageChalk", spots: toySpots, most: 900, say: "This door is yours. What's your maybe?",
      start: room => { room.my.close = room.time; room.glow = room.my.pictures < MOST_PICTURES ? 0 : 1; },      // with keys: never start on the sponge
      done: room => { if (!room.my.dots.length) HANDS.nextpageChalk.pick(room, "sun"); saveDoor(room.my); } },
    { slow: true, seconds: 5, say: "I love it. Maybe!", start: room => { room.my.mine = room.time; Sound.play("chime"); },
      done: () => { boxes.maybe.opened = []; keepBox("maybe"); } }         // the next time all five are shut again
  ];

  function paintDoorWall(pen, area) {
    const floor = area.bottom - area.tall * (area.upright ? 0.08 : 0.12);
    paintBricks(pen, area.left, area.top, area.wide, area.tall, 1.7);
    box(pen, area.left, area.top, area.wide, area.tall, "rgba(74, 34, 52, 0.42)");                                    // the wall is in the shade, so the chalk is bright
    glow(pen, area.middle, area.top + area.tall * 0.45, area.tall * 0.62, "255, 190, 130", 0.4);
    paintFloor(pen, area, floor);
    box(pen, area.left, floor, area.wide, area.bottom - floor, "rgba(74, 34, 52, 0.26)");
  }

  // The leaf turns on its hinge, away from you. paint() is what you see on it. part: 0 is shut, 1 is open a hand wide.
  function onLeaf(brush, { x, wide }, part, paint) {
    const hinge = x - wide / 2;
    brush.save();
    brush.transform(1 - 0.3 * part, 0.07 * part, 0, 1, hinge * 0.3 * part, -0.07 * part * hinge);
    paint();
    brush.restore();
  }

  // One door. part: 0 is shut, 1 is open a hand wide.
  function drawChalkDoor(brush, door, strokes, part, t) {
    const { x, foot, tall, wide } = door, l = x - wide / 2, top = foot - tall, thick = Math.max(3.4, tall / 62);
    if (part > 0) {
      glow(brush, x + wide * 0.2, foot - tall * 0.45, tall * (0.62 + Math.sin(t * 2) * 0.015), "255, 214, 130", 0.7 * part);
      shape(brush, [l, top, l + wide, top, l + wide, foot, l, foot], "#ffe9ae");
      shape(brush, [l + wide * 0.75, top, l + wide, top, l + wide, foot, l + wide * 0.75, foot], "rgba(255, 253, 240, " + 0.8 * part + ")");
      shape(brush, [l + wide * 0.45, foot, l + wide, foot, l + wide * 1.35, foot + tall * 0.09, l + wide * 0.62, foot + tall * 0.09], "rgba(255, 233, 174, " + 0.55 * part + ")");
      onLeaf(brush, door, part, () => {
        shape(brush, [l, top, l + wide, top, l + wide, foot, l, foot], LEAF);
        drawLeaf(brush, l, top, wide, tall, thick, strokes);
      });
    } else drawLeaf(brush, l, top, wide, tall, thick, strokes);
    drawChalk(brush, FRAME.slice(0, 2), l, top, wide, tall, thick);
  }

  function drawLeaf(brush, x, y, wide, tall, thick, strokes) {
    drawChalk(brush, [[[0, 1], [0, 0], [1, 0], [1, 1]], FRAME[2]], x, y, wide, tall, thick * 0.8);
    if (strokes) drawChalk(brush, strokes, x + wide * 0.15, y + tall * 0.06, wide * 0.7, wide * 0.7, thick * 0.8);
  }

  const CRACK = 0.16;                    // a door that waits its turn is open this much
  function drawDoorRoom(brush, room, t) {
    const { my, box: area } = room, list = doorPlaces(area), far = my.close !== null ? 1 - smooth((room.time - my.close) / 0.5) : 1;
    room.painted(brush, "chalk wall", paintDoorWall);
    drawLightOnWall(brush, area.upright ? area.right - 46 : area.right - 40, area.upright ? area.bottom - area.tall * 0.13 : area.top + area.tall * 0.3, 0.95, t);
    brush.save();
    brush.globalAlpha = far;
    if (far > 0) MAYBES.forEach((maybe, i) => drawChalkDoor(brush, list[i], PICTURES[maybe.picture], my.open[i] ? Math.max(CRACK, smooth((room.time - my.open[i]) / 0.6)) : my.waiting.includes(i) ? CRACK : 0, t + i));
    brush.restore();
    const mine = myDoorNow(room), part = my.mine !== null ? smooth((room.time - my.mine - 0.5) / 0.9) : 0;
    const bright = my.again || my.close !== null ? 1 : myTurn(room) ? smooth((room.time - Math.max(...my.open)) / 0.8) : 0;      // is it your turn? Then your door gets bright, and the pencil comes
    brush.save();
    brush.globalAlpha = 0.4 + 0.6 * bright;
    drawChalkDoor(brush, mine, null, part, t);
    brush.restore();
    onLeaf(brush, mine, part, () => drawChalk(brush, linesNow(my), mine.x - mine.wide / 2, mine.foot - mine.tall, mine.wide, mine.tall, Math.max(4, mine.tall / 48)));
    brush.save();
    brush.globalAlpha = bright;
    drawPencilOnString(brush, mine, t);
    brush.restore();
    if (room.beat.spots === toySpots) for (const toy of toyPlaces(room)) drawToy(brush, toy, my.pictures >= MOST_PICTURES);
  }

  function drawToy(brush, { id, x, y }, full) {
    if (id === "rub") {                                                    // a sponge
      inked(brush, () => roundBox(brush, x - 24, y - 15, 48, 30, 8), "#f2b134", 4, INK);
      brush.beginPath();
      for (const [dx, dy] of [[-12, -4], [2, 5], [13, -5], [-4, -8], [-15, 7]]) circle(brush, x + dx, y + dy, 2.6);
      brush.fillStyle = "#b9791a";
      brush.fill();
    } else if (PICTURES[id]) {
      brush.save();
      brush.globalAlpha *= full ? 0.4 : 1;
      drawChalk(brush, PICTURES[id], x - 22, y - 22, 44, 44, 3.6);
      brush.restore();
    }
  }

  // The chalk is a pencil here, because a blank page and a pencil are yours.
  function drawPencilOnString(brush, door, t) {
    const x = door.x + door.wide / 2 + 13, y = door.foot - door.tall * 0.62, sway = Math.sin(t * 1.7) * 0.12;
    brush.save();
    brush.translate(x, y);
    brush.rotate(sway);
    line(brush, 0, 0, 0, 42, 2.6, CHALK);
    drawPencil(brush, 0, 42, 0.62, Math.PI / 2);
    brush.restore();
  }

  // x, y is the end with the rubber. It points along turn.
  function drawPencil(brush, x, y, size, turn) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, 0, -8, 16, 16, 5), "#ff8fa3", 4, INK);
    inked(brush, () => polygon(brush, [82, -8, 104, 0, 82, 8]), "#f0c39c", 4, INK);
    inked(brush, () => brush.rect(14, -8, 69, 16), YELLOW, 4, INK);
    line(brush, 17, -2.5, 80, -2.5, 3, "#fff0b0");
    line(brush, 97, 0, 103, 0, 5, INK);
    brush.restore();
  }

  addRoom("nextpageDoors", {
    chapter: "nextpage", name: "The chalk doors", music: "muralpark",
    start: () => ({ open: MAYBES.map(({ id }) => openBefore().includes(id) ? -9 : 0), waiting: [], told: -9, last: -1, close: null, mine: null, dots: goodDots(), kept: Math.min(goodDots().length, MOST_DOTS / 2), pictures: savedPictures(), again: goodDots().length > 0, drawing: null, rested: 0 }),
    beats: doorBeats, draw: drawDoorRoom
  });


  // ==========================================================
  //  7. CLASS, AND THE LAST REST
  // ==========================================================

  const COMING = 0.36, WALK_IN = 2.6;    // seconds from one person to the next, and how long everybody walks

  // In the park you chose how your classes end. Here you say it again, at the end of the very last one.
  // You never chose? Then nothing is said, and nobody waits.
  function yourWords() {
    const { yourSentence, endings } = CHAPTERS.firstclass || {}, id = yourSentence ? yourSentence() : "";
    return id ? endings.find(one => one[0] === id)[1] : "";
  }

  const restBeats = ({ my }) => [
    { slow: true, seconds: 6.4, say: "Here they come. Everybody!",
      start: room => room.my.spots(room).forEach((one, i) => { if (!isHere(one)) room.later(i * COMING + WALK_IN, () => Sound.play("join")); }) },
    { hand: "lead", rings: RINGS, say: "Tap, flick or pull down.", done: room => { room.my.taught = true; } },
    ...(my.words ? [{ slow: true, seconds: SENTENCE, start: room => { room.my.said = room.time; Sound.play("join"); } }] : []),      // only your words. Xochi says nothing here
    { slow: true, seconds: REST, start: room => { room.my.resting = room.time; Sound.music(null); Sound.play("chime"); },
      say: "The Hush? It stayed! It comes at the end of every class, when everybody lies down and rests." },
    { hand: "breathe", breaths: 2, slow: true, start: () => Sound.play("chime"),
      say: "That is the good kind of quiet. In this quiet, everybody can close their eyes." }
  ];

  const isHere = one => one.who === "you" || one.who === "margarita";      // you two are here already

  // They come through the door one after another, and everybody finds a mat.
  function walkIn(room, one, i) {
    const { door, foot } = places(room.box), part = isHere(one) || room.beatNow > 0 ? 1 : smooth((room.time - i * COMING) / WALK_IN);
    return { x: between(door.x, one.x, part), y: between(foot + 14, one.y, part), size: between(0.8, one.size, part), part };
  }

  function classPose(room, one, i) {
    const { hand } = room.beat, wave = copyWave(room, one.away, 0.6);
    if (room.my.resting) return "rest";
    if (room.my.said) return room.time - room.my.said < 0.5 + one.away * 0.2 ? "stand" : one.who === "you" ? "wave" : "clap";
    if (hand === "lead") return one.who === "you" ? room.you.pose : wave.pose;
    return room.beatNow === 0 && walkIn(room, one, i).part < 1 ? "walk" : one.away % 2 ? "wave" : "stand";
  }

  function drawClass(brush, room, t) {
    const { my, box: area } = room, at = places(area), spots = my.spots(room);
    const calm = my.resting ? smooth((room.time - my.resting) / 3) : 0;
    const everybody = room.beatNow > 0, mat = (pen, one, i) => drawMat(pen, one.x, one.y + 4 * one.size, one.size, matFor(one.who, i - 1));
    const person = (pen, one, i) => {
      const now = walkIn(room, one, i);
      drawPerson(pen, my.look(one.who), classPose(room, one, i), now.x, now.y, my.resting ? t * 0.5 : t + i, { size: now.size, flip: one.x > area.middle && !my.resting });
    };
    // Everybody sleeps now. So the rows behind you are painted once, and only you and the mat next to you still move.
    const paintClass = (pen, box) => { paintLoft(pen, box); spots.forEach((one, i) => mat(pen, one, i)); };
    if (!everybody) {
      room.painted(brush, "loft", paintLoft);
      spots.forEach((one, i) => { if (one.who !== "meche" || walkIn(room, one, i).part > 0.9) mat(brush, one, i); });
    } else if (calm < 1) {
      room.painted(brush, "class", paintClass);
      if (calm) kit.box(brush, area.left, area.top, area.wide, area.tall, "rgba(86, 62, 118, " + 0.34 * calm + ")");
    } else room.painted(brush, "quiet class", (pen, box) => { paintClass(pen, box); kit.box(pen, box.left, box.top, box.wide, box.tall, "rgba(86, 62, 118, 0.34)"); spots.forEach((one, i) => { if (one.away) person(pen, one, i); }); });
    drawLightOnWall(brush, at.light.x, at.light.y, 1, t);
    drawLastMat(brush, area, 1);                                           // still empty. It is for somebody new
    drawDust(brush, area, t);
    if (calm) drawGoodQuiet(brush, area, calm, room.beat.hand === "breathe" ? roomBreath(room) : 0, t);
    spots.forEach((one, i) => {
      if (calm >= 1 && one.away) return;
      if (everybody || isHere(one) || room.time >= i * COMING) person(brush, one, i);
    });
    if (room.beat.hand === "lead" && room.waiting) drawRing(brush, area.middle, at.foot - 40, 30, room.ring);
    if (my.said) drawSentence(brush, area, my.words, smooth((room.time - my.said) / 0.4) * (my.resting ? 1 - smooth((room.time - my.resting) / 0.25) : 1));
  }

  // The same card as in the park, and the same letters: your words, in the color of your mat.
  function drawSentence(brush, area, words, open) {
    if (!open) return;
    const least = 17.5 / view.scale, wide = Math.min(area.upright ? area.wide - 60 : area.wide - 208 / view.scale, 700);      // sideways the Pause button is next to it
    const small = Math.max(29, least), tall = small * 1.3 + 86, y = area.top + (area.upright ? 64 / view.scale : 12), size = 0.5 + open * 0.5;
    brush.save();
    brush.globalAlpha = open;
    brush.translate(area.middle, y + tall / 2);
    brush.scale(size, size);
    for (const [down, color] of [[8, INK], [0, CREAM]]) inked(brush, () => roundBox(brush, -wide / 2, down - tall / 2, wide, tall, 18), color, 6, INK);
    brush.textAlign = "center";
    brush.textBaseline = "alphabetic";
    brush.lineJoin = "round";
    brush.fillStyle = INK;
    brush.font = "bold " + small + "px " + LETTERS;
    brush.fillText("You just took a class by", 0, small + 18 - tall / 2);
    brush.font = "bold " + bigLetters(brush, wide - 64) + "px " + LETTERS;
    brush.lineWidth = 9;
    brush.strokeStyle = INK;
    brush.strokeText(words, 0, tall / 2 - 26);
    brush.fillStyle = matColor("you");
    brush.fillText(words, 0, tall / 2 - 26);
    brush.restore();
  }

  // The longest of the seven endings still fits. So all of them are the same size.
  function bigLetters(brush, wide) {
    brush.font = "bold 100px " + LETTERS;
    return Math.min(54, 100 * wide / Math.max(...CHAPTERS.firstclass.endings.map(([, words]) => brush.measureText(words).width)));
  }

  // The Hush, at the end of class. Soft and warm, with its eyes closed.
  // In the last beat it breathes, and you breathe with it.
  function drawGoodQuiet(brush, area, calm, breath, t) {
    const { roof, foot } = places(area), { upright } = area, size = (upright ? 1.2 : 0.75) * (1 + breath * 0.16);
    const x = area.left + area.wide * (upright ? 0.27 : 0.15), y = between(roof, foot, upright ? 0.66 : 0.53) + (calmMotion ? 0 : Math.sin(t * 0.8) * 6) - (1 - calm) * 120;      // sideways it is next to the words, and over nobody
    brush.save();
    brush.globalAlpha = calm;
    glow(brush, x, y, 210 * size, "255, 222, 170", 0.7);
    brush.restore();
    if (breath) drawRing(brush, x, y, 92 * size + breath * 14, 1, "rgba(255, 246, 220, 0.8)");
    drawHushFace(brush, x, y, t * 0.6, calm * 0.6, { smile: 1, size, edge: 3, color: "#ead9dc", line: "#8a6472" });
  }

  addRoom("nextpageRest", {
    chapter: "nextpage", name: "Class, and the last rest", music: "muralpark",
    start: () => ({ spots: room => classSpots(room.box).filter(one => one.who === "you" || one.who !== heroNow().id), look: comeAlong(), words: yourWords(), said: 0, taught: false, resting: 0 }),
    beats: restBeats, draw: drawClass
  });


  // ==========================================================
  //  8. SOMEBODY IS AT THE DOOR
  //  The picture of the airport door in 1993, from the other side.
  //  Then the page turns, and the next one is blank.
  // ==========================================================

  // near: 0 is in the doorway, 1 is right between your hands. We never see a face, so it can be anybody.
  function paintDoorway(pen, area) {
    const { foot, wide, tall } = doorway(area);
    box(pen, area.left, area.top, area.wide, area.tall, BRICK);
    paintBricks(pen, area.left, area.top, area.wide, foot - area.top, 1.5);
    box(pen, area.left, area.top, area.wide, foot - area.top, "rgba(74, 34, 52, 0.3)");
    paintFloor(pen, area, foot);
    box(pen, area.left, foot, area.wide, area.bottom - foot, "rgba(110, 70, 74, 0.28)");
    const sun = pen.createLinearGradient(0, foot, 0, area.bottom), l = area.middle - wide / 2;
    sun.addColorStop(0, "rgba(255, 250, 222, 1)");
    sun.addColorStop(1, "rgba(255, 226, 150, 0.55)");
    shape(pen, [l, foot, l + wide, foot, l + wide * 1.5, area.bottom, l - wide * 0.5, area.bottom], sun);
    paintOpenDoor(pen, area.middle, foot, wide, tall);
  }

  // hands: how high your palms are. there: where the feet stop, between them.
  function doorway(area) {
    const { top, bottom, tall, upright } = area, foot = top + tall * (upright ? 0.55 : 0.56);
    return { foot, wide: upright ? 270 : 230, tall: foot - top - tall * (upright ? 0.17 : 0.07), size: upright ? 1.5 : 1.15, hands: bottom - tall * (upright ? 0.2 : 0.17), there: bottom - tall * (upright ? 0.1 : 0.09) };
  }

  // Things that come closer get bigger, slowly at first and then fast. BIGGER: how much bigger they are when they are with you.
  const BIGGER = 1.9;
  const growth = near => 1 / Math.max(0.12, 1 - near * (1 - 1 / BIGGER));
  // A place on the floor in the light. side: steps to the side. near: from the door to your hands. big: how big things are there.
  function onFloor(area, side, near) {
    const { foot, size, there } = doorway(area), first = foot + 10 * size, eyes = (first * BIGGER - there) / (BIGGER - 1), grow = growth(near);
    return { x: area.middle + side * size * grow, y: eyes + (first - eyes) * grow, big: size * grow };
  }

  // A long soft shadow with both arms up: hug me! It reaches your hands before they do.
  // Half of its edge, from the middle of the legs to the neck. Each dot is [to the side, how far in front of the feet].
  const SHADOW = [[0, 0.32], [3, 0.26], [4, 0], [19, 0], [20, 0.3], [18, 0.48], [24, 0.54], [40, 0.68], [54, 0.82], [57, 0.94], [46, 0.98], [32, 0.85], [19, 0.71], [9, 0.68]];
  const SHADOW_HEAD = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * 18, 0.83 + Math.sin(i / 12 * TAU) * 0.15]);
  function drawLongShadow(brush, area, near) {
    const edge = [...SHADOW, ...SHADOW.slice(1).reverse().map(([side, ahead]) => [-side, ahead])];
    brush.fillStyle = "rgba(74, 44, 70, 0.2)";
    for (const soft of [1.1, 0.96]) {                                      // two times, so its edge is soft
      brush.beginPath();
      for (const dots of [edge, SHADOW_HEAD]) roundEdge(brush, dots.map(([side, ahead]) => onFloor(area, side * soft, near + ahead)));
      brush.fill();
    }
  }

  // A closed line around all the dots, without any corner.
  function roundEdge(brush, dots) {
    const half = i => { const a = dots[i % dots.length], b = dots[(i + 1) % dots.length]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
    brush.moveTo(...half(0));
    for (let i = 1; i <= dots.length; i++) { const { x, y } = dots[i % dots.length]; brush.quadraticCurveTo(x, y, ...half(i)); }
    brush.closePath();
  }

  // Two thin legs and two small shoes. Everything above the knees is lost in the light, so nobody has a face, and it can be anybody.
  // They are painted on a small glass of their own, because the light has to eat them away from the top.
  const FEET = { wide: 70, tall: 86, x: 35, y: 80, sharp: 6, legs: "#46283f", shoes: "#ff8f6b" };      // the shoes have the color of the last mat
  let feet = null;
  // running: 0 stands still, 1 runs. hug: 1 is in your arms, and one foot flies up.
  function paintFeet(steps, running, hug) {
    feet = feet || kit.hiddenCanvas(FEET.wide, FEET.tall, FEET.sharp, () => {});
    const pen = feet.getContext("2d");
    pen.clearRect(0, 0, FEET.wide, FEET.tall);
    pen.save();
    pen.translate(FEET.x, FEET.y);
    pen.lineCap = pen.lineJoin = "round";
    for (const side of [-1, 1]) {
      const bend = Math.max(Math.max(0, Math.sin(steps) * side) * running, side > 0 ? hug : 0), up = bend * 21;      // how far this knee is bent, and how high the foot is then
      const knee = [side * (6.5 + bend * 7), -36 - bend * 5], heel = [side * (10 - bend * 2), -9 - up];
      line(pen, side * 6, -76, ...knee, 11, FEET.legs);
      line(pen, ...knee, ...heel, 8.5, FEET.legs);
    }
    const light = pen.createLinearGradient(0, -70, 0, -30);
    [[0, 0], [0.35, 0.22], [0.7, 0.86], [1, 1]].forEach(([at, strong]) => light.addColorStop(at, "rgba(0, 0, 0, " + strong + ")"));
    pen.globalCompositeOperation = "destination-in";
    pen.fillStyle = light;
    pen.fillRect(-FEET.x, -FEET.y, FEET.wide, FEET.tall);
    pen.globalCompositeOperation = "source-over";
    for (const side of [-1, 1]) {
      const bend = Math.max(Math.max(0, Math.sin(steps) * side) * running, side > 0 ? hug : 0);
      paintShoe(pen, side * (10.5 - bend * 2), -bend * 21, side);
    }
    pen.restore();
    return feet;
  }

  // A small shoe from the front. x, y is the middle of its sole.
  function paintShoe(pen, x, y, side) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(side * -0.08);
    inked(pen, () => { pen.moveTo(-7.5, -1); pen.quadraticCurveTo(-8.5, -8, -4.5, -12.5); pen.lineTo(4.5, -12.5); pen.quadraticCurveTo(8.5, -8, 7.5, -1); pen.closePath(); }, FEET.shoes, 2.6, INK);
    line(pen, -3, -9.2, 3, -9.2, 1.7, CREAM);                              // the laces
    line(pen, -3.4, -6.4, 3.4, -6.4, 1.7, CREAM);
    line(pen, -6.6, -1.6, 6.6, -1.6, 2.4, CREAM);                          // and a light sole
    pen.restore();
  }

  function drawSomebody(brush, area, { near, steps = 0, running = 0, hop = 0, hug = 0 }) {
    const { x, y, big } = onFloor(area, 0, near), bob = (Math.abs(Math.cos(steps)) * 5 * running + hop) * big;
    drawLongShadow(brush, area, near);
    glow(brush, x, y - 84 * big - bob, 92 * big, "255, 251, 230", 0.5 + near * 0.5);      // the light comes in with them
    brush.drawImage(paintFeet(steps, running, smooth(hug * 2)), x - FEET.x * big, y - bob - FEET.y * big, FEET.wide * big, FEET.tall * big);
  }

  // Your own two hands, wide open. hug: 0 is open, 1 is around somebody.
  function drawOpenHands(brush, area, { near, hug = 0 }, t) {
    const { upright, middle } = area, size = upright ? 1.55 : 1.25, apart = between((upright ? 178 : 206) - near * (upright ? 10 : 30), upright ? 108 : 104, hug);
    const y = doorway(area).hands - near * 10 - hug * 26 * size + (calmMotion ? 0 : Math.sin(t * 1.6) * 3);
    for (const side of [-1, 1]) drawHand(brush, middle + side * apart, y, size, side, 0.16 + hug * 0.34);
  }

  function drawHand(brush, x, y, size, side, lean) {
    const { look } = heroNow(), skin = look ? Me.ME.skin[look.skin] || "#b97a4a" : "#b97a4a", sleeve = look ? Me.ME.top[look.topColor] || DOOR : DOOR;
    const fingers = [[-20, -20, -33, -66, 15], [-7, -26, -12, -80, 15.5], [8, -26, 12, -78, 15.5], [21, -18, 33, -62, 14], [-24, 14, -56, -14, 17]];
    brush.save();
    brush.translate(x, y);
    brush.scale(side < 0 ? size : -size, size);
    brush.rotate(lean);
    brush.lineCap = brush.lineJoin = "round";
    for (const [color, more] of [[INK, 7], [skin, 0]]) {                   // first everything in ink, a bit fatter. Then the skin
      line(brush, 0, 30, -22, 190, 42 + more, color);
      for (const [x1, y1, x2, y2, wide] of fingers) line(brush, x1, y1, x2, y2, wide + more, color);
      brush.beginPath();
      roundBox(brush, -31 - more / 2, -30 - more / 2, 62 + more, 66 + more, 24);
      brush.fillStyle = color;
      brush.fill();
    }
    line(brush, -18, 26, -2, -6, 3, darker(skin, 0.22));                   // the lines in your palm
    line(brush, -8, -12, 22, -8, 3, darker(skin, 0.18));
    brush.lineCap = "butt";                                                // the sleeve, with a cuff
    for (const [y1, wide, color] of [[84, 63, INK], [88, 55, sleeve]]) line(brush, -9 - (y1 - 60) * 0.1, y1, -34, 330, wide, color);
    line(brush, -13, 100, -14.5, 114, 55, lighter(sleeve, 0.22));
    brush.restore();
  }

  // who: { near, steps, running, hop, hug }
  function drawDoorwayScene(brush, area, who, t) {
    const { foot, wide, tall } = doorway(area), { hug = 0 } = who, { left, top, middle } = area;
    if (area.upright) drawLightOnWall(brush, middle - wide * 0.67, foot - tall - 46, 1.1, t); else drawLightOnWall(brush, Math.max(left + 30, middle - 270), foot - 96, 1.1, t);
    drawSomebody(brush, area, who);
    if (hug) {                                                             // the light blooms, until there is nothing but light in your arms
      const y = between(foot, doorway(area).hands, 0.4);
      brush.fillStyle = "rgba(255, 240, 196, " + 0.86 * smooth(hug * 1.3 - 0.3) + ")";
      brush.fillRect(left, top, area.wide, area.tall);
      for (const big of [1, 0.6]) glow(brush, middle, y, area.tall * (0.3 + hug * 0.42) * big, "255, 253, 238", smooth(hug * 2.2));
      drawSparks(brush, area, hug, t);
    }
    drawOpenHands(brush, area, who, t);
  }

  // Small lights fly up, as in the first hug of this game.
  function drawSparks(brush, area, hug, t) {
    for (let i = 0; i < 12; i++) {
      const part = (t * 0.32 + hash(i, 3)) % 1;
      glow(brush, area.middle + (hash(i, 4) - 0.5) * area.wide * 0.9 + Math.sin(t + i) * 12, area.top + area.tall * (1 - part), 20, "255, 214, 110", Math.sin(part * Math.PI) * smooth(hug * 2) * 0.9);
    }
  }

  // Keep your thumb down, and they run into your open hands. One small tap is a few steps. Nothing you do here is wrong.
  addHand("nextpageArms", {
    quietIsRight: true, fingerIsRight: true,
    down({ my }) { my.push = 0.4; },
    key({ my }) { my.push = 0.4; },
    step(room, beat, dt) {
      const my = room.my, down = Boolean(room.finger), before = my.steps;
      my.idle = down ? 0 : my.idle + dt;
      my.push -= dt;
      const goes = my.near < 1 && (down || my.push > 0 || my.idle > COME_ALONE || my.near < FIRST_STEPS || my.near > NO_WAY_BACK);
      my.speed += ((goes ? 1 : 0) - my.speed) * Math.min(1, dt * 8);
      my.near = Math.min(1, my.near + my.speed * dt / COME_LONG);
      my.steps += my.speed * dt * 11;
      if (Math.floor(my.steps / Math.PI) > Math.floor(before / Math.PI)) Sound.play("step");
      if (my.near < 1) return;
      my.there += dt;
      if (my.there > (down ? 0.9 : 0.35)) room.done();                     // your thumb goes up, and your arms go around them. It stays down? Then they do it anyway
    },
    // The thumb that shows how. It stands in the light, in the middle, where your hands are not.
    hint(brush, room) {
      if (room.my.near > NO_WAY_BACK) return;
      const { middle, bottom } = room.box, size = Math.max(1.5, 1.7 / view.scale), now = room.time % 2.4, y = bottom - 74 / view.scale;
      brush.globalAlpha = 0.9;
      if (room.byKeys) drawKeys(brush, SHOW_HOLD.keys, SHOW_HOLD.thumb(now).down ? SHOW_HOLD.keys : [], middle, y);
      else drawThumb(brush, SHOW_HOLD.thumb, now, middle, y, size);
    },
    play() { return [["hold", COME_LONG + 1]]; }
  });

  function drawHello(brush, room, t) {
    const { near, speed, steps, there } = room.my, hug = room.beatNow > 0 ? smooth(room.beatTime / (HUG_LONG * 0.8)) : 0;
    room.painted(brush, "doorway", paintDoorway);
    drawDoorwayScene(brush, room.box, { near: near + hug * 0.2, steps, running: speed, hop: calmMotion || hug ? 0 : Math.abs(Math.sin(there * 9)) * 5, hug }, t);
  }

  addRoom("nextpageHello", {
    chapter: "nextpage", name: "There you are!", music: "muralpark", paper: true, quiet: true, year: "",
    start: () => ({ near: 0, speed: 0, steps: 0, idle: 0, push: 0, there: 0 }),
    beats: [
      { hand: "nextpageArms", showAfter: 1.4, say: "There you are!", start: () => Sound.play("heart"), done: ({ my }) => { my.near = 1; Sound.play("hug"); } },
      { slow: true, seconds: HUG_LONG, say: "There you are!" }
    ],
    draw: drawHello
  });


  // ---------- the very last screen ----------
  // The page turns before we see a face. It turns over everything, and it is blank: only a mat in the sun.
  // Then two buttons, the same size. Each one has a small picture, for everybody who can not read yet.

  const LAST_TWO = [
    { id: "teach", words: "Teach a class", picture: (brush, x, y, size) => drawRoll(brush, x, y, size, "#ff8f6b") },
    { id: "night", words: "Good night", picture: drawMoon }
  ];
  const PAGE_TURN = 0.7;
  let goodbye = "night";                 // which of the two it was

  function drawMoon(brush, x, y, size) {
    const r = 19 * size, third = TAU / 6, inside = 1.63;                   // a big circle, and a second one bites a piece out of it
    inked(brush, () => { brush.arc(x, y, r, -third, third, true); brush.arc(x + r * 0.55, y, r * 0.87, inside, -inside); }, "#ffe9a8", 3.4, INK);
    inked(brush, () => star(brush, x + r * 0.62, y - r * 0.1, 5, r * 0.36, r * 0.17), CREAM, 2, INK);
  }

  function lastButtons({ middle, top, wide, tall, upright }) {
    const letters = Math.max(18 / view.scale, 26), across = Math.min(wide * 0.44, letters * 9.4);
    return LAST_TWO.map((one, i) => ({ ...one, letters, wide: across, tall: letters * 4.1, x: middle + (i - 0.5) * (across + letters), y: top + tall * (upright ? 0.72 : 0.75) }));
  }

  function drawLastButton(brush, { words, picture, letters, x, y, wide, tall }, color) {
    const edge = 3 / view.scale, corner = 14 / view.scale, plate = up => roundBox(brush, x - wide / 2, y - tall / 2 + up, wide, tall, corner);
    inked(brush, () => plate(edge * 1.6), INK, edge, INK);
    inked(brush, () => plate(0), color, edge, INK);
    picture(brush, x, y - letters * 0.72, letters / 27);
    brush.font = "bold " + letters + "px " + LETTERS;
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.fillStyle = INK;
    brush.fillText(words, x, y + letters * 1.2);
  }

  // This is the last choice of the whole story, so the page waits as long as you like. Only a tap on a button or a key picks.
  addHand("nextpageLastTwo", {
    quietIsRight: true,                                                    // look as long as you like
    hint() {},                                                             // no big thumb: the two buttons say it themselves
    tap(room, beat, x, y) {
      const one = lastButtons(room.box).find(button => Math.abs(x - button.x) < button.wide / 2 + 10 && Math.abs(y - button.y) < button.tall / 2 + 14);
      if (one) this.pick(room, one.id);
    },
    key(room, beat, name) {
      if (name === "left") room.glow = 0;
      if (name === "right") room.glow = 1;
      if (name === "jump") this.pick(room, LAST_TWO[room.glow].id);
    },
    pick(room, id) {
      if (room.beatTime < PAGE_TURN) return;                               // the page is still turning
      goodbye = id;
      Sound.play("pop");
      room.done();
    },
    play(room) { const [one] = lastButtons(room.box); return [["wait", 1], ["tap", one.x, one.y]]; }
  });

  function paintBlankPage(pen, area) {
    box(pen, area.left, area.top, area.wide, area.tall, CREAM);
    for (let i = 0; i < 40; i++) box(pen, area.left + hash(i, 1) * area.wide, area.top + hash(i, 2) * area.tall, 14 + hash(i, 3) * 26, 1.4, "rgba(180, 140, 100, 0.16)");
  }

  function paintLastPage(pen, area) {
    const { left, top, bottom, middle, wide, tall } = area, fold = pen.createLinearGradient(left, 0, left + 70, 0), mat = lastMat(area);
    paintBlankPage(pen, area);
    fold.addColorStop(0, "rgba(122, 82, 74, 0.34)");                       // here the page is sewn into the book
    fold.addColorStop(1, "rgba(122, 82, 74, 0)");
    pen.fillStyle = fold;
    pen.fillRect(left, top, 70, tall);
    const sun = pen.createLinearGradient(0, top, 0, mat.y + 40 * mat.size);
    [[0, 0], [0.8, 0.62], [0.9, 0.5], [1, 0]].forEach(([at, strong]) => sun.addColorStop(at, "rgba(255, 226, 130, " + strong + ")"));
    shape(pen, [middle + wide * 0.02, top, middle + wide * 0.24, top, mat.x + 122 * mat.size, mat.y + 40 * mat.size, mat.x - 108 * mat.size, mat.y + 40 * mat.size], sun);
    line(pen, left, bottom - 1, left + wide, bottom - 1, 4, "rgba(122, 82, 74, 0.3)");
  }

  const lastMat = ({ middle, top, tall, upright }) => ({ x: middle, y: top + tall * (upright ? 0.48 : 0.4), size: upright ? 2.4 : 2.1 });

  // The picture from before is still on the glass, so the new page can slide over it.
  function drawLastPage(brush, room, t) {
    const { box: area } = room, turned = smooth(room.time / PAGE_TURN), mat = lastMat(area);
    brush.save();
    if (calmMotion) brush.globalAlpha = turned; else brush.translate((1 - turned) * area.wide, 0);
    room.painted(brush, "last page", paintLastPage);
    if (turned < 1 && !calmMotion) box(brush, area.left - 6, area.top, 6, area.tall, INK);
    drawMat(brush, mat.x, mat.y, mat.size, "#ff8f6b");
    drawLight(brush, mat.x + 88 * mat.size, mat.y - 2, 1.15, t);
    lastButtons(area).forEach((button, i) => drawLastButton(brush, button, room.byKeys && i !== room.glow ? CREAM : YELLOW));
    brush.restore();
  }

  addRoom("nextpageLast", {
    chapter: "nextpage", name: "The Next Page", music: "muralpark", quiet: true,
    beats: [{ hand: "nextpageLastTwo", most: Infinity, start: () => { goodbye = "night"; Sound.play("paper"); } }], draw: drawLastPage
  });

  // The lamp is lit first. "Good night" shows the string of lamps. "Teach a class" opens Quick play,
  // and a room where you teach is picked there already: one tap on "Go", and your class begins.
  const TEACH_HERE = "gradLesson";
  addStep("nextpageGoodbye", () => {
    nextStep();
    if (goodbye !== "teach") return;
    boxes.quick.where = TEACH_HERE;
    Quick.open();
    if (!Story.whereNow()) toast("All the lamps are on!", "quick");
  });


  // ==========================================================
  //  9. THE PAGES, AND THE CHAPTER
  // ==========================================================

  // On a page the rooms look a bit farther away. close: as near as in a room you can play in.
  const FAR = 3.1;
  const howFar = (wide, tall, close) => !close ? FAR : tall > wide ? 530 / wide : 480 / tall;
  function onPage(brush, name, wide, tall, paint, live, close = false) {
    const far = howFar(wide, tall, close), area = { left: 0, top: 0, right: wide * far, bottom: tall * far, wide: wide * far, tall: tall * far, middle: wide * far / 2, upright: close && tall > wide };
    pagePicture(brush, name, wide, tall, pen => { pen.scale(1 / far, 1 / far); paint(pen, area); });
    brush.save();
    brush.scale(1 / far, 1 / far);
    if (live) live(area);
    brush.restore();
  }

  // ---------- award night ----------

  function paintStage(pen, wide, tall) {
    const floor = tall * 0.86;
    box(pen, 0, 0, wide, tall, "#4a1a3c");
    for (let x = 0; x < wide; x += 17) {                                   // the curtain, fold after fold
      box(pen, x, 0, 9, floor, "#7f2748");
      box(pen, x + 2, 0, 3, floor, "#a53a5c");
      box(pen, x + 11, 0, 5, floor, "#5f1c40");
    }
    for (let x = -10; x < wide + 20; x += 44) toy(pen, () => { pen.moveTo(x, -4); pen.lineTo(x + 44, -4); pen.quadraticCurveTo(x + 40, 24, x + 22, 25); pen.quadraticCurveTo(x + 4, 24, x, -4); }, "#952f52", 2, "#3b1433", () => box(pen, x, 17, 44, 3.4, "#e8b04a"));
    for (const x of [wide * 0.16, wide * 0.84]) shape(pen, [x, -6, x + 12, -6, wide / 2 + 76, floor, wide / 2 - 76, floor], "rgba(255, 236, 190, 0.17)");
    box(pen, 0, floor, wide, tall - floor, "#a8623f");
    for (let i = 0; i < 3; i++) box(pen, 0, floor + 3 + i * 7, wide, 1, "#7f4630");
    pen.beginPath();
    oval(pen, wide / 2, floor + 5, 118, 8);
    pen.fillStyle = "rgba(255, 232, 176, 0.4)";
    pen.fill();
  }

  // Rows of chairs, and the people in them, from behind. down: how much deeper they sit, so they do not cover the letters.
  function paintChairs(pen, wide, tall, down = 0) {
    for (let row = 0; row < 2; row++) for (let i = -1; i < 14; i++) {
      const x = i * 29 + row * 14 + 6, y = tall - 13 + row * 9 + down, who = hash(i * 7 + row, 77);
      if (who > 0.3) {
        pen.fillStyle = ["#2b1733", "#3a1f3a", "#331a2c"][Math.floor(who * 9) % 3];
        pen.beginPath();
        circle(pen, x + 11, y - 7, 7);
        if (who > 0.8) circle(pen, x + 11, y - 15, 4);                      // a bun
        if (who > 0.55 && who < 0.7) circle(pen, x + 6, y - 5, 7);          // big hair
        pen.fill();
      }
      inked(pen, () => roundBox(pen, x, y, 23, 26, 5), row ? "#5b2a52" : "#4a2246", 1.6, "#25122c");
    }
  }

  // The block, in our own lettering: this is the only place that says what the prize is for. So the letters are as big as they can be.
  // A high picture (an upright phone) has room for more lines. Then the block is as wide as the picture, and the prize itself is the biggest.
  // rows: [words, how big the letters are]
  const BLOCKS = {
    low:  { wide: 280, tall: 124, rows: [["Chicago Innovation Awards.", 17], ["November 17, 2026.", 14.5], ["A Chicago Neighborhood Award", 17], ["for the 200 Hour", 15.5], ["Yoga Teacher Training.", 17]] },
    high: { wide: 332, tall: 206, rows: [["Chicago Innovation Awards.", 22], ["November 17, 2026.", 21], ["A Chicago", 30], ["Neighborhood Award", 30], ["for the 200 Hour", 24], ["Yoga Teacher Training.", 25]] }
  };
  const HIGH_PICTURE = 300;              // a picture with so many steps from top to bottom is a high one
  const BLOCK_TOP = 38;                  // over the block there is always room for the star that stands on it

  function paintBlock(pen, x, top, floor, { wide, rows }) {
    inked(pen, () => roundBox(pen, x - wide / 2, top, wide, floor - top, 5), CREAM, 3, INK);
    box(pen, x - wide / 2 + 2, floor - 7, wide - 4, 6, "#e3cfae");
    pen.fillStyle = INK;
    pen.textAlign = "center";
    const high = rows.reduce((sum, [, size]) => sum + size * 1.12, 0);
    let y = top + (floor - 7 - top - high) / 2 - 2;                          // the lines stand in the middle of the block
    for (const [words, size] of rows) {
      pen.font = "bold " + size + "px " + LETTERS;
      y += size * 1.12;
      pen.fillText(words, x, y, wide - 14);
    }
  }

  // The same block, seen from farther away: the words are only lines.
  function paintSmallBlock(pen, x, floor) {
    inked(pen, () => roundBox(pen, x - 38, floor - 54, 76, 54, 3), CREAM, 2.5, INK);
    box(pen, x - 36.5, floor - 5, 73, 3.5, "#e3cfae");
    [48, 30, 60, 36, 44].forEach((long, i) => line(pen, x - long / 2, floor - 45 + i * 8.4, x + long / 2, floor - 45 + i * 8.4, 3, i === 2 ? "#c98a1b" : "#8b7a86"));
  }

  // On the block: Xochi at one end, the star in the middle, the light from the park at the other end.
  function drawPrize(brush, wide, tall, t) {
    const block = tall > HIGH_PICTURE ? BLOCKS.high : BLOCKS.low, floor = tall * 0.89, middle = wide / 2, top = Math.max(BLOCK_TOP, floor - block.tall);      // in a high picture the block stays low, and it stands on the stage
    pagePicture(brush, "prize", wide, tall, pen => { paintStage(pen, wide, tall); paintBlock(pen, middle, top, floor, block); paintChairs(pen, wide, tall, 7); });
    const size = Math.min(26, top / 1.9), xochi = middle - block.wide / 2 + 44, high = Math.min(0.44, top / 122);      // little room over the block? Then they are smaller
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, top + 1.5);                                       // all the light stays behind the block, so the letters are easy to read
    brush.clip();
    glow(brush, middle, top - size * 0.9, size * 2.8, "255, 220, 110", 0.8);
    drawStar(brush, middle, top - size * 0.84, size, Math.sin(t * 1.4) * 0.05);
    glow(brush, xochi, top - 44 * high, 94 * high, "255, 226, 130", 0.8);
    drawPerson(brush, "xochi", "cheer", xochi, top - 2, t, { size: high });                // she sits on the block
    drawLight(brush, middle + block.wide / 2 - 40, top - 1, Math.min(1.1, top / 44), t);
    brush.restore();
  }

  function drawMicrophone(brush, x, floor, size) {
    line(brush, x, floor, x, floor - 62 * size, 5 * size, INK);
    line(brush, x, floor, x, floor - 62 * size, 2 * size, "#b9b4c4");
    line(brush, x - 10 * size, floor, x + 10 * size, floor, 4.5 * size, INK);
    inked(brush, () => oval(brush, x, floor - 66 * size, 5 * size, 7 * size), "#8d8aa0", 2, INK);
  }

  // The camera is close to her, and the stage is still bigger than she is. back: how far she stands from the microphone.
  const SPEECH = { close: 250, size: 0.92 };      // close: so many steps of the stage are in the picture. Fewer steps: everything is bigger
  function drawSpeech(brush, wide, tall, t, back = 0) {
    const floor = tall * 0.89, x = wide / 2 - 16, block = wide / 2 + 80;
    pagePicture(brush, "speech", wide, tall, pen => { paintStage(pen, wide, tall); paintSmallBlock(pen, block, floor); paintChairs(pen, wide, tall, 5); });
    drawStar(brush, block - 10, floor - 66, 13);
    drawLight(brush, block + 22, floor - 55, 0.7, t);
    glow(brush, x - back, floor - 54, 84, "255, 238, 200", 0.6);
    drawPerson(brush, "margarita", back ? "wave" : "stand", x - back, floor - 5, t, { size: SPEECH.size });
    drawMicrophone(brush, x + 28, floor - 3, SPEECH.size * 1.09);
  }

  // Xochi is so happy that she flips. She floats beside Margarita's head.
  function drawFlip(brush, wide, tall, t) {
    const part = (t % 2.6) / 0.9, up = part < 1 ? Math.sin(part * Math.PI) * 14 : 0, x = wide / 2 - 90, y = tall * 0.89 - 82 - up;
    drawSpeech(brush, wide, tall, t);
    glow(brush, x, y - 2, 42, "255, 226, 130", 0.8);
    brush.save();
    brush.translate(x, y);
    if (part < 1 && !calmMotion) brush.rotate(smooth(part) * TAU);
    drawPerson(brush, "xochi", "cheer", 0, 20, t, { size: 0.42 });
    brush.restore();
  }

  // Card 1: the row of mats from the day you got yours. One of them lies in the sun.
  function drawFirstMats(brush, wide, tall, t) {
    onPage(brush, "first mats", wide, tall, (pen, area) => {
      paintStudio(pen, area);
      const { left, top, middle, bottom } = area, floor = bottom - area.tall * 0.42, deep = bottom - floor;
      box(pen, left, floor + 5, area.wide, deep, "rgba(255, 240, 222, 0.45)");
      pen.globalCompositeOperation = "multiply";                           // it is a memory, so the gray room is full of morning gold
      const gold = pen.createLinearGradient(0, top, 0, bottom);
      ["#ffd9a2", "#ffe6bd", "#f5bd8e"].forEach((color, i) => gold.addColorStop(i / 2, color));
      pen.fillStyle = gold;
      pen.fillRect(left, top, area.wide, area.tall);
      pen.globalCompositeOperation = "source-over";
      shape(pen, [middle - 60, floor, middle + 90, floor, middle + 230, bottom, middle - 210, bottom], "rgba(255, 236, 160, 0.8)");
      glow(pen, middle, floor + deep * 0.56, 300, "255, 240, 180", 0.6);
      for (let i = 0; i < 9; i++) drawMat(pen, middle + (i - 4) * 122, floor + deep * 0.12, 0.86, MATS[i % 6]);
      for (let i = 0; i < 6; i++) if (i !== 3) drawMat(pen, middle + (i - 3) * 190, floor + deep * 0.29, 1.35, MATS[(i + 3) % 6]);
      drawMat(pen, middle, floor + deep * 0.56, 2.5, "#ff8f6b");
    }, area => drawLightOnWall(brush, area.left + 74, area.top + 210, 1.6, t));
  }

  // Card 2: far away and small, two rows of lights on 26th Street. One candle in front.
  function drawTwoRowsOfLights(brush, wide, tall, t) {
    pagePicture(brush, "lights", wide, tall, paintNightStreet);
    drawLightOnWall(brush, 17, 78, 0.5, t);                                // the light from the park, on the first house
    drawCandle(brush, wide / 2, tall - 13, 1, t);
  }

  // A plain white candle on a small plate.
  function drawCandle(brush, x, y, size, t) {
    const sway = Math.sin(t * 3.1) * 0.8 * size, top = y - 33 * size;
    glow(brush, x, top - 8 * size, 46 * size * (1 + Math.sin(t * 7) * 0.04), "255, 206, 120", 0.85);
    inked(brush, () => oval(brush, x, y, 15 * size, 4.5 * size), "#c9b8d6", 2.4 * size, INK);
    inked(brush, () => roundBox(brush, x - 5 * size, top, 10 * size, 33 * size, 2.5 * size), "#fffaf0", 2.4 * size, INK);
    line(brush, x - 2 * size, top + 3 * size, x - 2 * size, top + 12 * size, 2.6 * size, "#e6d8d2");           // a drop of wax
    line(brush, x, top, x, top - 4 * size, 1.6 * size, INK);
    for (const [color, big] of [["#ff9b2f", 1], ["#fff0a8", 0.5]]) {
      brush.beginPath();
      brush.moveTo(x + sway, top - 17 * size * (0.55 + big * 0.45));
      brush.quadraticCurveTo(x + 6.5 * size * big, top - 5 * size, x, top - 2 * size);
      brush.quadraticCurveTo(x - 6.5 * size * big, top - 5 * size, x + sway, top - 17 * size * (0.55 + big * 0.45));
      brush.fillStyle = color;
      brush.fill();
    }
  }

  function paintNightStreet(pen, wide, tall) {
    const far = wide / 2, line0 = tall * 0.56, sky = pen.createLinearGradient(0, 0, 0, line0);
    ["#1d1a3f", "#3a2a5c", "#7b4a70"].forEach((color, i) => sky.addColorStop(i / 2, color));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, wide, tall);
    for (let i = 0; i < 26; i++) box(pen, hash(i, 1) * wide, hash(i, 2) * line0 * 0.7, 1.2, 1.2, "rgba(255, 246, 220, 0.8)");
    box(pen, 0, line0, wide, tall - line0, "#2c2343");
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {              // the houses get smaller, all the way to the end of the street
      const near = Math.pow(0.68, i), next = Math.pow(0.68, i + 1), x1 = far + side * near * wide * 0.62, x2 = far + side * next * wide * 0.62, high = 84 + hash(i + side * 9, 3) * 26;
      shape(pen, [x1, line0 - high * near, x2, line0 - high * next, x2, line0 + 62 * next, x1, line0 + 62 * near], i % 2 ? "#352650" : "#3f2c5a");
      for (let k = 0; k < 2; k++) box(pen, between(x1, x2, 0.3 + k * 0.36) - 5 * near, line0 - high * near * 0.55, 8 * near, 12 * near, hash(i * 3 + k, 8) > 0.35 ? "#ffcf7d" : "#5a4678");
    }
    shape(pen, [far - 3, line0, far + 3, line0, far + wide * 0.4, tall, far - wide * 0.4, tall], "#3a2f55");
    for (const side of [-1, 1]) for (let i = 0; i < 15; i++) {             // and one light after another
      const near = Math.pow(0.8, i), x = far + side * near * wide * 0.43, y = line0 + near * 46;
      glow(pen, x, y, 26 * near + 3, "255, 200, 96", 0.9);
      pen.beginPath();
      circle(pen, x, y, 3.2 * near + 0.6);
      pen.fillStyle = "#fff0b8";
      pen.fill();
    }
  }

  // ---------- the last pages ----------

  // The friends who are made up. They stand in front, big enough to know them again, and Xochi floats behind them.
  // [who, steps from the middle, steps closer to you]
  const MADE_UP = [["meche", -262, 0], ["beto", 262, 0], ["girl", -392, 26], ["dino", -128, 26], ["fourth", 392, 26], ["xavier", 128, 26]];
  function drawTrueStory(brush, wide, tall, t) {
    onPage(brush, "loft", wide, tall, paintLoft, area => {
      const { light, foot, deep } = places(area), middle = area.middle, size = Math.min(2.7, area.tall / 255), near = foot + deep * 0.62;      // a low picture? Then everybody is a bit smaller
      drawLightOnWall(brush, light.x, light.y, 1.3, t);                    // the last mat is not in this picture: they stand in front of it
      glow(brush, middle, foot - 60, 70 * size, "255, 226, 130", 0.7);
      drawPerson(brush, "xochi", "cheer", middle, foot + 15 * size + Math.sin(t * 1.6) * (calmMotion ? 0 : 8), t, { size: size * 0.74 });
      for (const [, x, closer] of MADE_UP) drawShadow(brush, middle + x, near + closer + 2, 24 * size);
      MADE_UP.forEach(([who, x, closer], i) => drawPerson(brush, who, "wave", middle + x, near + closer, t + i * 0.8, { size, flip: x > 0 }));
    });
  }

  function drawBlankPage(brush, wide, tall, t) {
    onPage(brush, "blank", wide, tall, paintBlankPage, area => {
      line(brush, area.middle - 250, area.bottom - 128, area.middle + 170, area.bottom - 172, 10, "rgba(120, 80, 80, 0.14)");
      drawPencil(brush, area.middle - 250, area.bottom - 150, 3.6, -0.1);
      drawLight(brush, area.right - 120, area.bottom - 90, 1.8, t);
    });
  }

  function drawOpenDoorPage(brush, wide, tall, t) {
    onPage(brush, "loft", wide, tall, paintLoft, area => {
      const { light } = places(area);
      drawLightOnWall(brush, light.x, light.y, 1.3, t);
      drawLastMat(brush, area, 1);
      drawDust(brush, area, t);
    });
  }

  function drawAtTheDoor(brush, wide, tall, t) { onPage(brush, "doorway", wide, tall, paintDoorway, area => drawDoorwayScene(brush, area, { near: 0 }, t), true); }

  // Xochi is not in these pictures. The words on the cards are not hers.
  const NO_XOCHI = { hush: 0, crowd: 0, xochi: false };
  const AWARD_NIGHT = [
    { words: "Two days after the ribbon, LSP won a prize. For the teacher training!", ...NO_XOCHI, draw: drawPrize },
    { words: HER.microphone, ...NO_XOCHI, draw: drawFlip, close: SPEECH.close, button: "Next" }
  ];
  // One small question with two answers: "In honor of", and then the word "victims".
  const honor = HER.notes.honor, victims = HER.notes.victims;      // written out like this, so tools/trim-her.js can see them
  const TWO_WORDS = { ...honor, checked: honor.checked && victims.checked, tell: [...honor.tell, victims.ask + ". " + victims.tell[0]] };

  const HER_WORDS = [
    { quote: HER.said.C[0], ...NO_XOCHI, draw: drawFirstMats },
    { quote: HER.said.C[1], note: TWO_WORDS, ...NO_XOCHI, draw: drawTwoRowsOfLights },
    { quote: HER.said.C[2], ...NO_XOCHI, draw: (brush, wide, tall, t) => drawSpeech(brush, wide, tall, t, 36), close: SPEECH.close, button: "Next" }
  ];
  const LAST_PAGES = [
    { words: "This story is true. I'm made up, and so are a few friends you met.", light: 0.4, hush: 0, crowd: 0, xochi: false, draw: drawTrueStory },
    { words: "And it isn't over. The next page is blank.", ...NO_XOCHI, draw: drawBlankPage },
    { words: "Somewhere, right now, somebody is rolling out a mat.", ...NO_XOCHI, draw: drawOpenDoorPage },
    { words: "Somebody is at the door.", ...NO_XOCHI, draw: drawAtTheDoor, button: "There you are!" }
  ];

  // The small picture on the string of lamps: an open door, and a mat in the sun.
  function drawLittleDoor(brush, wide, tall) {
    const size = tall / 200;
    brush.save();
    brush.translate(wide / 2, tall * 0.74);
    brush.scale(size, size);
    box(brush, -wide / size, -300, wide / size * 2, 300, BRICK);
    box(brush, -wide / size, 0, wide / size * 2, 200, FLOOR);
    shape(brush, [-46, 0, 46, 0, 78, 60, -96, 60], "#fff0c0");
    paintOpenDoor(brush, 0, 0, 92, 124);
    drawMat(brush, -6, 27, 0.95, "#ff8f6b");
    brush.restore();
  }

  addChapter({
    id: "nextpage", name: "The Next Page", year: "November 17, 2026", theme: "muralpark", style: "street", seed: 9900, you: true, stopHere: true,
    picture: drawLittleDoor, drawDoor: drawMyDoor,
    loft: { paint: paintLoft, places, mat: drawMat, roll: drawRoll, quiet: drawGoodQuiet, button: drawLastButton },      // the studio, for games that play in it
    steps: [
      ["pages", AWARD_NIGHT],
      ["pages", HER_WORDS, { skip: false }],
      ["room", "nextpageRow"],
      ["room", "nextpageMat"],
      ["room", "nextpageDoors"],
      ["room", "nextpageRest"],
      ["pages", LAST_PAGES, { year: "", skip: false }],               // today, whenever that is
      ["room", "nextpageHello"],
      ["room", "nextpageLast"],
      ["nextpageGoodbye"]
    ]
  });
})();
