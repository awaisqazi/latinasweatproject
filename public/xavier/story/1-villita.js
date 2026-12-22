// ============================================================
//  STORY 1: POP-UP EN LA VILLITA
//  A hopeful early morning on a brick street in Little Village.
//  This is the very first level, so it teaches every move.
//
//  In this file:  1. colors   2. the world behind you
//                 3. new looks for old things
//                 4. the breath mat   5. the ringring   6. the level
// ============================================================

(function () {
  const kit = Art.kit;
  const { box, circle, oval, polygon, roundBox, star, line, inked, toy, mix, lighter, darker, hash, pick } = kit;

  // ==========================================================
  //  1. COLORS
  // ==========================================================

  const PEACH = "#f7e3c6";
  const CORAL = "#E8705A";
  const TEAL = "#2F8F83";
  const GOLD = "#F2B84B";
  const DARK = "#2B2233";
  const CREAM = "#FFF3DC";
  const STRIP = 1600;            // how long each background picture is

  // Far away things have more morning air in front of them.
  // 0 = right here, 1 = lost in the light.
  function misty(color, howFar) { return mix(color, PEACH, howFar); }

  const colors = {
    ink: DARK,
    sky: "#a9d5e6",
    skyStops: ["#74b9e0", "#bfe0e6", "#fbe6bd", "#ffd79c", "#ffd79c"],   // blue up high, gold down low
    sun: "#fffbe8", sunX: 0.14, sunY: 118, sunSize: 36,
    haze: "rgba(255, 244, 222, 0.1)",
    // concrete sidewalk on top, brown earth below, and weeds in the cracks
    marks: "none",
    cap: "#d8cdbd", capLight: "#fdf5e4", capDark: "#a99b8c", trim: "#d8cdbd",
    groundTop: "#8d5f4c", groundMid: "#7a5043", groundDeep: "#66423a",
    buried: "#a0705a", plant: "#6aa254", flower: "#ffd75e",
    stone: "#c4694f", stoneLight: "#e39a78", stoneDark: "#9d4f40", mortar: "#e0c3a4",
    plank: "#d99a5c", clothA: CREAM, clothB: TEAL
  };


  // ==========================================================
  //  2. THE WORLD BEHIND YOU
  //  A street in Little Village, early in the morning. The sun is
  //  low on the left, so walls glow and every shadow points right.
  // ==========================================================

  const SHADE = "rgba(78, 44, 78, 0.2)";       // the color of a morning shadow

  function shape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  // Long thin clouds, still half asleep. The sun paints their bellies gold.
  function paintClouds(pen) {
    for (let i = 0; i < 9; i++) {
      const y = 24 + hash(i, 1) * 100, w = 130 + hash(i, 2) * 190;
      kit.wrapped(i * STRIP / 9 + hash(i, 3) * 70, w, function (x) {
        for (const [drop, color] of [[4, "rgba(255, 214, 160, 0.8)"], [0, "rgba(255, 252, 244, 0.85)"]]) {
          shape(pen, color, function () {
            oval(pen, x, y + drop, w / 2, 6);
            oval(pen, x + w * 0.12, y - 7 + drop, w * 0.26, 8);
            oval(pen, x - w * 0.16, y - 3 + drop, w * 0.2, 6);
          });
        }
      });
    }
  }

  // ---------- far away: downtown, rooftops and water tanks ----------

  const FAR_BASE = 170;

  function paintFarTowns(pen) {
    for (let i = 0; i < 26; i++) {                               // the towers of downtown
      const w = 18 + hash(i, 11) * 20, h = 64 + hash(i, 12) * 62;
      kit.wrapped(i * STRIP / 26 + 20, 40, function (x) {
        box(pen, x, FAR_BASE - h, w, h, "#cfe0e2");
        box(pen, x + w * 0.62, FAR_BASE - h, w * 0.38, h, "#bfd4da");
      });
    }
    const roofs = [misty("#c8705a", 0.55), misty("#b98a66", 0.55), misty("#a8604f", 0.55), misty("#c99a6a", 0.55)];
    for (let i = 0; i < 24; i++) {
      const w = 62 + hash(i, 14) * 20, h = 34 + hash(i, 15) * 26;
      kit.wrapped(i * STRIP / 24 + 20, 60, x => paintFarRoof(pen, x, w, h, pick(roofs, i, 16), i));
    }
    box(pen, 0, FAR_BASE - 6, STRIP + 4, 90, misty("#8fa66a", 0.5));
  }

  function paintFarRoof(pen, x, w, h, wall, seed) {
    const top = FAR_BASE - h;
    box(pen, x - w / 2, top, w, h + 6, wall);
    box(pen, x + w * 0.24, top, w * 0.26, h + 6, darker(wall, 0.1));
    box(pen, x - w / 2 - 2, top - 2, w + 4, 4, lighter(wall, 0.35));
    if (hash(seed, 17) < 0.5) box(pen, x - w * 0.3, top - 13, 7, 12, darker(wall, 0.08));      // a chimney
    if (seed % 6 === 2) paintWaterTank(pen, x, top);
    for (let k = 0; k < 4; k++) box(pen, x - w * 0.4 + k * 14, top + 10, 6, 9, darker(wall, 0.2));
  }

  // A wooden barrel on long legs. Old Chicago buildings keep their water up there.
  function paintWaterTank(pen, x, top) {
    const wood = misty("#8c6450", 0.4), dark = misty("#6e4d44", 0.4);
    for (const dx of [-14, -5, 5, 13]) line(pen, x + dx * 0.8, top - 30, x + dx, top, 2, dark);
    line(pen, x - 13, top - 4, x + 11, top - 26, 1.2, dark);
    box(pen, x - 15, top - 60, 30, 31, wood);
    box(pen, x + 4, top - 60, 11, 31, darker(wood, 0.12));
    for (const y of [-52, -42, -34]) box(pen, x - 15, top + y, 30, 1.4, dark);
    shape(pen, dark, () => polygon(pen, [x - 18, top - 59, x, top - 76, x + 18, top - 59]));
  }

  // ---------- the other side of the street ----------

  const STREET_TOP = 84;           // where this picture sits on the screen
  const DOORSTEP = 220;            // where the houses stand, inside the picture
  const stone = misty("#efe2cb", 0.2);
  const glassDark = misty("#5d7385", 0.32), glassSky = misty("#a9cfe0", 0.2);

  // what, where it starts, how wide, how tall, what color
  const RED = "#b4513c", BROWN = "#9a5a42", HONEY = "#d3a15f", WINE = "#96463f", ROSE = "#c96f55";
  const BLOCK = [
    ["flat", 2, 110, 176, RED], ["flat", 114, 106, 168, HONEY], ["yard", 222, 72], ["store", 296, 152, 178, BROWN, "#c8453a"],
    ["flat", 450, 114, 182, WINE], ["flat", 566, 108, 166, ROSE], ["yard", 676, 92], ["hall", 770, 256, 150, RED], ["yard", 1028, 54],
    ["store", 1084, 144, 172, HONEY, "#2f8f6b"], ["flat", 1230, 112, 178, RED], ["flat", 1344, 104, 170, BROWN], ["flat", 1450, 108, 180, WINE], ["yard", 1560, 42]
  ];

  function paintBlock(pen) {
    const painters = { flat: paintTwoFlat, store: paintCornerStore, hall: paintHall, yard: paintYard };
    box(pen, 0, DOORSTEP, STRIP + 4, 120, "#b8aca3");                            // the street
    BLOCK.forEach(([kind, left, w, h, brick, cloth], i) => painters[kind](pen, left, w, h, brick && misty(brick, 0.28), i, cloth));
    BLOCK.forEach(([kind, left, w, h]) => { if (h) paintHouseShade(pen, left + w, h); });
    box(pen, 0, DOORSTEP, STRIP + 4, 11, "#e6dac8");                             // the sidewalk over there
    box(pen, 0, DOORSTEP + 11, STRIP + 4, 4, "#b5a698");
    for (let x = 0; x < STRIP; x += 40) box(pen, x, DOORSTEP, 1.2, 11, "#cbbdab");
    // the hall door is open, and its light falls out onto the sidewalk
    shape(pen, "rgba(255, 214, 120, 0.75)", () => polygon(pen, [HALL_DOOR - 22, DOORSTEP, HALL_DOOR + 22, DOORSTEP, HALL_DOOR + 46, DOORSTEP + 11, HALL_DOOR - 20, DOORSTEP + 11]));
  }

  // The low sun behind a tall house leaves a slanted shadow on its neighbor.
  function paintHouseShade(pen, x, h) {
    shape(pen, SHADE, () => polygon(pen, [x, DOORSTEP - h + 26, x + 22, DOORSTEP - h * 0.55, x + 34, DOORSTEP, x, DOORSTEP]));
  }

  function paintBricks(pen, left, top, w, h, brick, seed) {
    box(pen, left, top, w, h, brick);
    for (let y = top + 5; y < top + h; y += 5) box(pen, left, y, w, 0.8, lighter(brick, 0.12));
    for (let i = 0; i < w * h / 260; i++) {                                      // no two bricks are the same red
      const x = left + hash(i, seed + 20) * (w - 9), y = top + Math.floor(hash(i, seed + 21) * (h / 5 - 1)) * 5 + 0.8;
      box(pen, x, y, 9, 4.2, hash(i, 22) < 0.5 ? darker(brick, 0.09) : lighter(brick, 0.13));
    }
  }

  // A window with stone above and below. Some have curtains, and some catch the sun.
  function paintHouseWindow(pen, x, y, w, h, seed) {
    box(pen, x - 3, y - 6, w + 6, 6, stone);
    box(pen, x, y, w, h, glassDark);
    box(pen, x, y, w, h * 0.42, glassSky);
    if (hash(seed, 31) < 0.45) { box(pen, x, y, w * 0.26, h, misty(CREAM, 0.1)); box(pen, x + w * 0.74, y, w * 0.26, h, misty(CREAM, 0.1)); }
    if (hash(seed, 32) < 0.4) shape(pen, "#fff3b8", () => polygon(pen, [x + 1, y + h * 0.62, x + w * 0.7, y + 1, x + w - 1, y + 1, x + w - 1, y + h * 0.16, x + 1, y + h * 0.92]));
    box(pen, x, y + h * 0.48, w, 1.8, stone);
    box(pen, x, y, w, 2.6, SHADE);
    box(pen, x - 3, y + h, w + 6, 3, stone);
    box(pen, x - 3, y + h + 3, w + 6, 1.6, SHADE);
  }

  // The fancy edge on top of a house, held up by little blocks.
  function paintCornice(pen, left, top, w, paint) {
    box(pen, left - 5, top, w + 10, 6, lighter(paint, 0.25));
    box(pen, left - 3, top + 6, w + 6, 9, paint);
    for (let x = left; x < left + w - 4; x += 12) box(pen, x, top + 7, 5, 10, lighter(paint, 0.16));
    box(pen, left, top + 17, w, 5, SHADE);
  }

  // A brick two-flat: one family upstairs, one downstairs, and steps to sit on.
  function paintTwoFlat(pen, left, w, h, brick, seed) {
    const top = DOORSTEP - h, bay = w * 0.56, metal = misty(pick(["#4f6d5e", "#7a4c3c", "#59606c"], seed, 24), 0.25);
    box(pen, left + w * 0.3, top - 9, w * 0.34, 11, brick);                       // a raised middle on the roof
    box(pen, left + w * 0.3 - 2, top - 12, w * 0.34 + 4, 4, stone);
    paintBricks(pen, left, top, w, h, brick, seed);
    box(pen, left + 6 + bay, top + 20, 7, h - 20, SHADE);                         // shadow of the part that sticks out
    paintBricks(pen, left + 6, top + 20, bay, h - 20, lighter(brick, 0.1), seed + 5);
    paintCornice(pen, left, top, w, metal);
    for (let floor = 0; floor < 2; floor++) {
      const y = top + 36 + floor * (h - 40) * 0.47;
      for (let k = 0; k < 2; k++) paintHouseWindow(pen, left + 14 + k * bay * 0.48, y, bay * 0.3, 38, seed * 7 + floor * 2 + k);
      if (floor === 0) paintHouseWindow(pen, left + w - 27, y, 15, 34, seed * 7 + 5);
    }
    box(pen, left, DOORSTEP - 22, w, 4, stone);                                   // stone belt, then the basement
    for (const x of [16, 40]) box(pen, left + x, DOORSTEP - 15, 14, 9, glassDark);
    paintFrontSteps(pen, left + w - 21, seed);
  }

  // Front steps: the best seat on the block.
  function paintFrontSteps(pen, x, seed) {
    const door = misty(pick(["#2f6f68", "#8c3b3a", "#3f5a86", "#7a5a34"], seed, 26), 0.2);
    box(pen, x - 11, DOORSTEP - 74, 22, 5, stone);
    box(pen, x - 9, DOORSTEP - 69, 18, 48, door);
    box(pen, x - 6, DOORSTEP - 65, 12, 17, glassSky);
    box(pen, x - 9, DOORSTEP - 69, 18, 3, SHADE);
    for (let step = 0; step < 4; step++) box(pen, x - 11 - step * 1.5, DOORSTEP - 22 + step * 5.6, 22 + step * 3, 5.8, step % 2 ? stone : lighter(stone, 0.4));
    line(pen, x - 13, DOORSTEP - 42, x - 18, DOORSTEP - 16, 1.8, misty("#3c3a48", 0.3));
    line(pen, x - 18, DOORSTEP - 16, x - 18, DOORSTEP, 1.8, misty("#3c3a48", 0.3));
  }

  // The corner store: big windows, a striped awning, and fruit out front. No words on it.
  function paintCornerStore(pen, left, w, h, brick, seed, cloth) {
    const top = DOORSTEP - h, shop = DOORSTEP - 72;
    paintBricks(pen, left, top, w, h, brick, seed);
    paintCornice(pen, left, top, w, misty("#6b4a3e", 0.25));
    for (let k = 0; k < 4; k++) paintHouseWindow(pen, left + 13 + k * (w - 18) / 4, top + 38, 20, 40, seed * 9 + k);
    box(pen, left + 4, shop - 12, w - 8, 14, misty(TEAL, 0.35));                  // a painted band with diamonds
    for (let x = left + 14; x < left + w - 10; x += 16) shape(pen, misty(GOLD, 0.2), () => star(pen, x, shop - 5, 4, 5, 2.6, 0));
    box(pen, left + 6, shop, w - 12, 72, misty("#5a4038", 0.3));
    box(pen, left + 10, shop + 4, w - 58, 50, misty("#f6d58e", 0.12));            // a warm shop window
    paintShopShelves(pen, left + 10, shop + 4, w - 58);
    box(pen, left + w - 42, shop + 4, 28, 66, misty("#2f6f68", 0.25));
    box(pen, left + w - 38, shop + 9, 20, 36, glassSky);
    paintAwning(pen, left + 2, shop - 2, w - 4, misty(cloth, 0.2));
    paintFruitStand(pen, left + 14, w - 68);
  }

  function paintShopShelves(pen, x, y, w) {
    const paints = [CORAL, GOLD, TEAL, "#e8d6b0", "#b5583e"];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < w / 8 - 1; i++) box(pen, x + 4 + i * 8, y + 24 + row * 16 - hash(i, row + 27) * 5, 5.5, 12, misty(pick(paints, i, row + 28), 0.35));
      box(pen, x, y + 35 + row * 16, w, 2, misty("#8a6248", 0.3));
    }
  }

  function paintAwning(pen, left, top, w, color) {
    const stripes = Math.round(w / 13), each = w / stripes, white = misty("#ffffff", 0.12);
    for (let i = 0; i < stripes; i++) {
      const x = left + i * each;
      shape(pen, i % 2 ? white : color, function () {
        polygon(pen, [x + each * 0.12, top, x + each * 1.02, top, x + each, top + 22, x, top + 22]);
        pen.moveTo(x + each, top + 21);
        pen.arc(x + each / 2, top + 21, each / 2, 0, Math.PI);
      });
    }
    box(pen, left + 4, top + 28, w - 8, 9, SHADE);
  }

  function paintFruitStand(pen, left, w) {
    const fruit = ["#e8703a", "#8dbb4a", "#f2b83f", "#d9483f"];
    for (let b = 0; b < 3; b++) {
      const x = left + b * w / 3, wide = w / 3 - 3;
      for (let i = 0; i < 8; i++) shape(pen, misty(fruit[(b + Math.round(left)) % 4], 0.18), () => circle(pen, x + 4 + (i % 4) * (wide - 8) / 3, DOORSTEP - 21 - (i > 3 ? 4 : 0), 3.6));
      box(pen, x, DOORSTEP - 20, wide, 11, misty("#b98352", 0.22));
      box(pen, x, DOORSTEP - 16, wide, 1.4, misty("#8a5d3c", 0.22));
      box(pen, x + 2, DOORSTEP - 9, 3, 9, misty("#8a5d3c", 0.22));
    }
  }

  // The hall where it all began. The lights are on, and somebody is saying: breathe in.
  const HALL_DOOR = 898;

  function paintHall(pen, left, w, h, brick, seed) {
    const top = DOORSTEP - h, middle = left + w / 2;
    shape(pen, stone, () => polygon(pen, [left - 6, top + 6, left - 6, top - 6, left + 30, top - 6, middle, top - 58, left + w - 30, top - 6, left + w + 6, top - 6, left + w + 6, top + 6]));
    pen.save();
    pen.beginPath();
    polygon(pen, [left, DOORSTEP, left, top + 2, left + 34, top + 2, middle, top - 49, left + w - 34, top + 2, left + w, top + 2, left + w, DOORSTEP]);
    pen.clip();
    paintBricks(pen, left, top - 60, w, h + 60, brick, seed);
    pen.restore();
    for (const x of [left + 2, left + w - 14]) { box(pen, x, top + 6, 12, h - 6, lighter(brick, 0.12)); box(pen, x + 12, top + 6, 4, h - 6, SHADE); }
    shape(pen, stone, () => circle(pen, middle, top - 4, 19));                    // the round window
    shape(pen, "#ffe3a0", () => circle(pen, middle, top - 4, 14.5));
    for (let i = 0; i < 3; i++) line(pen, middle - Math.cos(i * 1.047) * 14, top - 4 - Math.sin(i * 1.047) * 14, middle + Math.cos(i * 1.047) * 14, top - 4 + Math.sin(i * 1.047) * 14, 1.6, stone);
    box(pen, left, top + 26, w, 4, stone);
    paintHallWindow(pen, left + 54, ["tree", "tree"]);
    paintHallWindow(pen, left + w - 54, ["reach", "breathe"]);
    paintHallDoor(pen, HALL_DOOR);
  }

  function traceArch(pen, x, half, top, floor) {
    pen.moveTo(x - half, floor);
    pen.lineTo(x - half, top + half);
    pen.arc(x, top + half, half, Math.PI, kit.TAU);
    pen.lineTo(x + half, floor);
    pen.closePath();
  }

  // We can see right in: a warm room, a wooden floor, a few mats, a few people.
  function paintHallWindow(pen, x, poses) {
    const top = DOORSTEP - 114, floor = DOORSTEP - 20;
    shape(pen, stone, () => traceArch(pen, x, 41, top - 6, floor + 5));
    pen.save();
    pen.beginPath();
    traceArch(pen, x, 36, top, floor);
    pen.clip();
    paintWarmRoom(pen, x - 40, top, 80, floor);
    poses.forEach(function (pose, i) {
      const px = x - 16 + i * 33;
      People.mat(pen, px, floor - 5, 0.4, i ? "#e4572e" : "#17a08c", "#ffe2a6", 0.3);
      People.draw(pen, People.make(31 + x + i * 7, "yoga"), pose, px, floor - 5, 1, { size: 0.6, air: "#ffe2a6", howMuchAir: 0.3 });
    });
    pen.restore();
    box(pen, x - 1, top, 2, floor - top, stone);
    box(pen, x - 36, top + 36, 72, 2, stone);
  }

  function paintWarmRoom(pen, left, top, w, floor) {
    box(pen, left, top, w, floor - top, "#ffe2a0");
    box(pen, left, floor - 15, w, 15, "#e9b878");
    for (const x of [18, 58]) { line(pen, left + x, top, left + x, top + 12, 1, "#b98a52"); shape(pen, "#fff8d8", () => circle(pen, left + x, top + 16, 5)); }
  }

  function paintHallDoor(pen, x) {
    const top = DOORSTEP - 92;
    shape(pen, stone, () => traceArch(pen, x, 29, top - 5, DOORSTEP));
    pen.save();
    pen.beginPath();
    traceArch(pen, x, 24, top, DOORSTEP);
    pen.clip();
    paintWarmRoom(pen, x - 40, top, 80, DOORSTEP);
    People.draw(pen, People.make(77, "yoga"), "talk", x + 2, DOORSTEP - 3, 0.3, { size: 0.64, air: "#ffe2a6", howMuchAir: 0.22 });
    pen.restore();
    for (const side of [-1, 1]) {                                                 // both doors are wide open
      shape(pen, misty("#2f6f68", 0.22), () => polygon(pen, [x + side * 24, top + 20, x + side * 36, top + 26, x + side * 36, DOORSTEP + 5, x + side * 24, DOORSTEP]));
    }
  }

  // A small garden between two houses: a fence, a bush and a tree.
  function paintYard(pen, left, w, h, brick, seed) {
    const x = left + w / 2;
    paintStreetTree(pen, x, DOORSTEP, Math.min(34, w * 0.4), misty("#7ea653", 0.3), seed);
    shape(pen, misty("#6f9a4d", 0.3), () => { oval(pen, x - w * 0.2, DOORSTEP - 6, w * 0.24, 14); oval(pen, x + w * 0.22, DOORSTEP - 4, w * 0.22, 11); });
    for (let px = left + 2; px < left + w; px += 6) box(pen, px, DOORSTEP - 24, 1.6, 24, misty("#3c3a48", 0.42));
    box(pen, left, DOORSTEP - 22, w, 1.8, misty("#3c3a48", 0.42));
  }

  // A real street tree: many little puffs, dark below and gold on the sunny side.
  function paintStreetTree(pen, x, base, size, leaf, seed) {
    const bark = misty("#7a5b48", 0.3);
    shape(pen, bark, () => polygon(pen, [x - size * 0.13, base, x - size * 0.07, base - size * 2, x + size * 0.07, base - size * 2, x + size * 0.13, base]));
    line(pen, x, base - size * 1.1, x + size * 0.45, base - size * 1.8, size * 0.09, bark);
    const puffs = [];
    for (let i = 0; i < 14; i++) {
      const reach = Math.sqrt((i + 0.5) / 14) * size * 0.8;
      puffs.push([x + Math.cos(i * 2.4) * reach, base - size * 2.3 + Math.sin(i * 2.4) * reach * 0.8, size * (0.28 + hash(i, seed + 40) * 0.14)]);
    }
    for (const [color, dx, dy, grow] of [[darker(leaf, 0.2), 0.2, 0.2, 1], [leaf, -0.04, -0.04, 0.92], [mix(leaf, "#ffeb9c", 0.45), -0.42, -0.26, 0.44]]) {
      shape(pen, color, () => { for (const [px, py, r] of puffs) circle(pen, px + dx * r, py + dy * r, r * grow); });
    }
  }

  // ---------- our side of the street: poles, trees and two carts ----------

  const NEAR_TOP = 44, NEAR_SPEED = 0.42;
  const CURB = 278;                // the near curb, inside the picture
  const POLE_GAP = 400;            // the flags hang from these poles too
  const close = color => mix(color, "#efe0cc", 0.24);

  function paintNearStreet(pen) {
    box(pen, 0, CURB - 2, STRIP + 4, 120, "#c3b7ab");
    box(pen, 0, CURB - 2, STRIP + 4, 3, "#ece2d2");
    for (let i = 0; i < 60; i++) box(pen, i * 27, CURB + 12 + hash(i, 45) * 90, 4, 1.6, i % 2 ? "#b1a59b" : "#d2c7bb");
    for (const [x, w] of [[424, 20], [716, 96], [930, 40], [1140, 80], [1500, 26]]) paintLongShade(pen, x, w);
    for (let i = 0; i < 4; i++) paintLongShade(pen, 200 + i * POLE_GAP, 7);
    paintStreetTree(pen, 424, CURB + 4, 44, close("#7fae4f"), 3);
    paintStreetTree(pen, 1500, CURB + 4, 40, close("#8ab255"), 8);
    paintNeighbors(pen, 318, ["talk", "stand"], 1);
    paintNeighbors(pen, 930, ["carry", "talk"], 2);
    paintNeighbors(pen, 1318, ["stand", "film"], 4);
    paintFruitCart(pen, 716, CURB + 5);
    paintPaletaCart(pen, 1140, CURB + 6);
    paintHydrant(pen, 540, CURB + 5);
    for (let i = 0; i < 4; i++) paintPowerPole(pen, 200 + i * POLE_GAP, i);
    paintWires(pen);
  }

  // The sun is low, so a shadow is much longer than the thing that makes it.
  function paintLongShade(pen, x, w) {
    shape(pen, SHADE, () => polygon(pen, [x - w / 2, CURB + 4, x + w / 2, CURB + 4, x + w / 2 + 150, CURB + 26, x - w / 2 + 110, CURB + 26]));
  }

  function paintNeighbors(pen, x, poses, seed) {
    poses.forEach((pose, i) => People.draw(pen, People.make(seed * 50 + i, "street"), pose, x + i * 30, CURB + 5, i, { size: 0.68, flip: i === 1, air: "#efe0cc", howMuchAir: 0.32 }));
  }

  function paintPowerPole(pen, x, i) {
    const wood = close("#80604c");
    box(pen, x - 3.5, 14, 7, CURB - 8, wood);
    box(pen, x + 0.8, 14, 2.7, CURB - 8, darker(wood, 0.14));
    for (const y of [24, 42]) box(pen, x - 30, y, 60, 4.5, wood);
    for (const dx of [-26, -10, 10, 26]) for (const y of [19, 37]) box(pen, x + dx - 1.5, y, 3, 5, close("#5d7f86"));
    if (i % 2) { shape(pen, close("#8b8f98"), () => roundBox(pen, x + 5, 54, 15, 25, 4)); box(pen, x + 14, 56, 4, 21, close("#6f737e")); }
  }

  function paintWires(pen) {
    pen.lineWidth = 1.2;
    pen.strokeStyle = "rgba(74, 58, 72, 0.6)";
    pen.beginPath();
    for (let i = -1; i < 5; i++) {
      const x = 200 + i * POLE_GAP;
      for (const [dx, y, dip] of [[-26, 20, 20], [10, 20, 26], [26, 38, 24]]) {
        pen.moveTo(x + dx, y);
        pen.quadraticCurveTo(x + dx + POLE_GAP / 2, y + dip * 2, x + dx + POLE_GAP, y);
      }
    }
    pen.stroke();
  }

  function paintUmbrella(pen, x, top, half, paints) {
    line(pen, x, top + 10, x, top + 84, 3, close("#8a7a74"));
    for (let i = 0; i < 6; i++) {
      const from = x - half + i * half / 3, to = from + half / 3;
      shape(pen, paints[i % paints.length], function () {
        pen.moveTo(x, top);
        pen.quadraticCurveTo(x + (from - x) * 0.9, top + 6, from, top + 28);
        pen.quadraticCurveTo((from + to) / 2, top + 33, to, top + 28);
        pen.quadraticCurveTo(x + (to - x) * 0.9, top + 6, x, top);
      });
    }
  }

  function paintWheel(pen, x, y, r) {
    shape(pen, close("#4d4552"), () => circle(pen, x, y, r));
    shape(pen, close("#d8cfc4"), () => circle(pen, x, y, r * 0.55));
  }

  // Mango, sandia, pepino: cut fruit in a glass box, under a big umbrella.
  function paintFruitCart(pen, x, base) {
    People.draw(pen, People.make(204, "street"), "stand", x + 26, base - 2, 1, { size: 0.7, air: "#efe0cc", howMuchAir: 0.3 });
    paintUmbrella(pen, x - 6, base - 122, 62, ["#e2574a", "#f2b63c", "#3f9f86", "#f7ead0", "#e8804a", "#4d86b8"].map(close));
    box(pen, x - 50, base - 62, 74, 26, "rgba(225, 240, 244, 0.85)");
    const cuts = ["#f2a33a", "#e2504a", "#9cc65a", "#f7d85a", "#f08a4a", "#b5d878"];
    for (let i = 0; i < 12; i++) shape(pen, close(cuts[(i * 5) % 6]), () => roundBox(pen, x - 48 + (i % 6) * 12, base - 47 + (i > 5 ? -8 : 0), 11, 10, 4));
    for (const px of [-50, -14, 22]) box(pen, x + px, base - 63, 2, 27, close("#a9b4ba"));
    box(pen, x - 54, base - 38, 82, 24, close("#e8e2da"));
    box(pen, x - 54, base - 38, 82, 5, close("#d9524a"));
    box(pen, x + 10, base - 33, 18, 19, SHADE);
    line(pen, x + 28, base - 36, x + 46, base - 44, 3.4, close("#6b6470"));
    for (const wx of [-36, 10]) paintWheel(pen, x + wx, base - 9, 9);
  }

  // Cold paletas, even at sunrise.
  function paintPaletaCart(pen, x, base) {
    const body = close("#fffaf0");
    paintUmbrella(pen, x + 6, base - 118, 44, [close("#e8705a"), body]);
    line(pen, x - 34, base - 44, x - 52, base - 54, 3.4, close("#6b6470"));
    shape(pen, body, () => roundBox(pen, x - 36, base - 50, 74, 38, 5));
    box(pen, x + 22, base - 48, 16, 34, SHADE);
    for (const y of [-52, -22]) box(pen, x - 38, base + y, 78, 5, close("#3aa79a"));
    for (let i = 0; i < 4; i++) {
      const px = x - 26 + i * 16;
      box(pen, px - 1, base - 31, 2, 7, close("#b5713a"));
      shape(pen, close(["#e8568a", "#f2b63c", "#7cb84f", "#e8705a"][i]), () => roundBox(pen, px - 4, base - 44, 8, 14, 4));
    }
    for (const wx of [-20, 20]) paintWheel(pen, x + wx, base - 9, 10);
  }

  function paintHydrant(pen, x, base) {
    const red = close("#cf4636");
    box(pen, x - 6, base - 24, 12, 24, red);
    box(pen, x + 2, base - 24, 4, 24, darker(red, 0.14));
    shape(pen, red, () => { circle(pen, x, base - 25, 6.5); roundBox(pen, x - 11, base - 19, 22, 6, 2); roundBox(pen, x - 9, base - 4, 18, 4, 1); });
  }

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 160, 0.03, null, paintClouds),
      far: kit.makeStrip(62, 230, 0.09, misty("#8fa66a", 0.5), paintFarTowns),
      middle: kit.makeStrip(STREET_TOP, 320, 0.2, "#b8aca3", paintBlock),
      near: kit.makeStrip(NEAR_TOP, 370, NEAR_SPEED, "#c3b7ab", paintNearStreet)
    };
  }

  // ---------- things that move: light, paper flags and birds ----------

  // Papel picado from pole to pole, right across the street.
  const FLAGS = ["#ee7a94", "#4fb3a2", "#f6bd4f", "#8f78bd", "#fff6e2", "#f0895a"].map(c => misty(c, 0.12));

  function drawFlagStrings(ctx, view, t) {
    const high = NEAR_TOP + 66 + kit.layerY(view, NEAR_SPEED);
    kit.eachTile(view, NEAR_SPEED, POLE_GAP, function (i, left) {
      const x = left + 200, dip = high + 78 + hash(i, 51) * 16;
      if (x > view.w + 20 || x < -POLE_GAP - 20) return;           // nobody can see this one
      ctx.beginPath();
      ctx.moveTo(x, high);
      ctx.quadraticCurveTo(x + POLE_GAP / 2, dip, x + POLE_GAP, high);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(90, 66, 80, 0.7)";
      ctx.stroke();
      const flags = [];
      for (let k = 0; k < 11; k++) {
        const u = (k + 0.7) / 11.4;
        const flagY = (1 - u) * (1 - u) * high + 2 * u * (1 - u) * dip + u * u * high;
        flags.push({ x: x + POLE_GAP * u, y: flagY, blow: Math.sin(t * 2 + i * 1.9 + k * 0.7) * 3.5, color: FLAGS[(i * 5 + k + 9000) % FLAGS.length] });
      }
      flags.forEach(flag => drawPaperFlag(ctx, flag));
      ctx.beginPath();                                             // all the little suns at once: that is faster
      for (const flag of flags) star(ctx, flag.x + flag.blow * 0.5, flag.y + 10, 8, 5, 2.4, 0);
      ctx.fillStyle = "rgba(255, 250, 232, 0.75)";
      ctx.fill();
    });
  }

  // A paper flag with a wavy edge.
  function drawPaperFlag(ctx, { x, y, blow, color }) {
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x + 12 + blow, y + 19);
    for (let i = 0; i < 3; i++) {
      const edge = x + 12 + blow - i * 8;
      ctx.quadraticCurveTo(edge - 4, y + 28, edge - 8, y + 19);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Three little birds, up before everybody else.
  function drawBirds(ctx, view, t) {
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#6d6f86";
    for (let i = 0; i < 3; i++) {
      const wide = view.w + 200;
      const x = (t * (20 + i * 3) + i * 74 + 160) % wide - 100;
      const y = 40 + i * 14 + Math.sin(t * 0.8 + i) * 8 + kit.layerY(view, 0.1);
      const flap = Math.sin(t * 7 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - flap);
      ctx.quadraticCurveTo(x - 4, y - 4, x, y);
      ctx.quadraticCurveTo(x + 4, y - 4, x + 9, y - flap);
      ctx.stroke();
    }
  }

  // The lights in the hall glow a little, like somebody breathing.
  function drawHallGlow(ctx, view, t) {
    const y = STREET_TOP + DOORSTEP - 60 + kit.layerY(view, 0.2);
    kit.eachTile(view, 0.2, STRIP, function (i, left) {
      const x = left + HALL_DOOR;
      if (x > -200 && x < view.w + 200) kit.glow(ctx, x, y, 170, "255, 214, 130", 0.42 + Math.sin(t * 1.4) * 0.08);
    });
  }

  // The low sun shines right into our eyes from the left.
  function drawSunshine(ctx, view, t) {
    kit.glow(ctx, view.w * colors.sunX, colors.sunY, 300, "255, 226, 160", 0.5);
    ctx.fillStyle = kit.gradient(ctx, "villita-morning", 0, 0, view.w, 0, ["rgba(255, 206, 120, 0.17)", "rgba(255, 214, 150, 0.04)", "rgba(120, 110, 180, 0.08)"]);
    ctx.fillRect(0, 0, view.w, view.h);
  }

  const live = {
    back(ctx, view, t) {
      drawBirds(ctx, view, t);
      drawHallGlow(ctx, view, t);
    },
    front(ctx, view, t) {
      drawFlagStrings(ctx, view, t);
      drawSunshine(ctx, view, t);
    }
  };


  // ==========================================================
  //  3. NEW LOOKS FOR OLD THINGS
  // ==========================================================

  // A plank from a picnic bench. Moving ones are painted teal.
  function drawBench(ctx, p, theme, t) {
    const w = Math.max(30, p.w || 100);
    const wood = p.moving ? "#46a596" : "#dd9f60";
    kit.begin(ctx, p.x, p.y);
    for (const x of [16, w - 16]) {                              // short iron legs
      kit.inkedLine(ctx, x, 12, x - 7, 23, 3.4, "#8c7f97");
      kit.inkedLine(ctx, x, 12, x + 7, 23, 3.4, "#b7acc0");
    }
    toy(ctx, function () { roundBox(ctx, 3, 8, w - 6, 9, 3); }, darker(wood, 0.24), 3, DARK, function () {
      box(ctx, 3, 14, w, 4, kit.SHADOW);
    });
    toy(ctx, function () { roundBox(ctx, 0, 0, w, 11, 4); }, wood, 3, DARK, function () {
      box(ctx, 0, 7.5, w, 5, kit.SHADOW);
      box(ctx, 0, 1, w, 2.6, lighter(wood, 0.5));
      for (let x = 30; x < w - 30; x += 38) box(ctx, x, 5, 20, 1.4, darker(wood, 0.26));
    });
    kit.rivet(ctx, 16, 5.5, 2.2);
    kit.rivet(ctx, w - 16, 5.5, 2.2);
    if (p.moving) drawPinwheel(ctx, w / 2, 14, (t || 0) * 3);
    ctx.restore();
  }

  function drawPinwheel(ctx, x, y, turn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      inked(ctx, function () { polygon(ctx, [0, 0, 11, -4, 6, 6]); }, i % 2 ? GOLD : CORAL, 1.8, DARK);
    }
    ctx.restore();
  }

  // A tambourine lying on the grass. Jump on it: boing!
  function drawTambourine(ctx, s, t) {
    const press = Math.max(0, Math.min(1, s.squash || 0));
    const top = -19 + press * 10;
    const half = 31 + press * 3;
    kit.begin(ctx, s.x, s.y);
    toy(ctx, function () {
      ctx.moveTo(-half, top);
      ctx.lineTo(-half, -6);
      ctx.quadraticCurveTo(0, 5, half, -6);
      ctx.lineTo(half, top);
      ctx.closePath();
    }, TEAL, 3, DARK, function () {
      box(ctx, -half, top + 7, half * 2, 2.4, lighter(TEAL, 0.4));
      box(ctx, half * 0.45, top, half, 30, kit.SHADOW);
    });
    for (let i = -1; i <= 1; i++) {                              // pairs of brass jingles
      const shake = Math.sin((t || 0) * 50 + i * 2) * 2 * press;
      const y = top * 0.38 + shake;
      inked(ctx, function () { roundBox(ctx, i * 19 - 6, y - 4.5, 12, 8, 3); }, DARK, 1.5, DARK);
      inked(ctx, function () { oval(ctx, i * 19 - 2.4, y - 0.5, 2.6, 4.8); }, GOLD, 1.8, DARK);
      inked(ctx, function () { oval(ctx, i * 19 + 2.8, y - 0.5, 2.6, 4.8); }, "#ffd98a", 1.8, DARK);
    }
    toy(ctx, function () { oval(ctx, 0, top, half + 1, 7 - press * 2); }, CREAM, 3, DARK, function () {
      kit.roundShadow(ctx, -5, top - 2, half - 1, 7);
      for (let i = 0; i < 6; i++) {                              // a painted flower
        const angle = i * Math.PI / 3;
        ctx.beginPath();
        oval(ctx, Math.cos(angle) * 11, top + Math.sin(angle) * 2.4 + press, 5.4, 1.7);
        ctx.fillStyle = CORAL;
        ctx.fill();
      }
      ctx.beginPath();
      oval(ctx, 0, top + press, 4.6, 1.5);
      ctx.fillStyle = GOLD;
      ctx.fill();
    });
    ctx.restore();
  }

  // A slatted fruit crate, packed for the market.
  const FRUIT = ["#f08a3c", "#a9cf58", "#f6c04e", "#ea5f52"];

  function drawFruitCrate(ctx, b) {
    const w = b.w || 44, h = b.h || 44;
    const wood = "#e2ab69";
    const seed = Math.round((b.x || 0) / 44) + Math.round((b.y || 0) / 44) * 7;
    kit.begin(ctx, b.x, b.y);
    toy(ctx, function () { roundBox(ctx, 1, 1, w - 2, h - 2, 4); }, "#5b3040", 3, DARK, function () {
      for (let i = 0; i < 3; i++) drawFruit(ctx, 9 + i * 13, 10, 8, pick(FRUIT, seed + i, 61));
      for (let i = 0; i < 3; i++) {                              // three slats
        const y = 15 + i * 10;
        box(ctx, 0, y, w, 8, i === 1 ? lighter(wood, 0.1) : wood);
        box(ctx, 0, y, w, 1.8, lighter(wood, 0.5));
        box(ctx, 0, y + 6.4, w, 1.6, darker(wood, 0.3));
      }
      box(ctx, 0, 0, 7, h, darker(wood, 0.1));                   // corner posts
      box(ctx, 1.5, 0, 2, h, lighter(wood, 0.4));
      box(ctx, w - 7, 0, 7, h, darker(wood, 0.28));
      ctx.beginPath();                                           // a painted orange slice
      circle(ctx, w / 2, 29, 9.5);
      ctx.fillStyle = CREAM;
      ctx.fill();
      ctx.beginPath();
      circle(ctx, w / 2, 29, 7.4);
      ctx.fillStyle = "#f08a3c";
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const c = Math.cos(i * Math.PI / 3) * 7.4, s = Math.sin(i * Math.PI / 3) * 7.4;
        line(ctx, w / 2 - c, 29 - s, w / 2 + c, 29 + s, 1.5, CREAM);
      }
    });
    for (const x of [5, w - 5]) kit.rivet(ctx, x, 19, 1.6);
    for (const x of [5, w - 5]) kit.rivet(ctx, x, 39, 1.6);
    ctx.restore();
  }

  function drawFruit(ctx, x, y, size, color) {
    inked(ctx, function () { circle(ctx, x, y, size); }, color, 2, DARK);
    ctx.beginPath();
    circle(ctx, x - size * 0.35, y - size * 0.35, size * 0.28);
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fill();
  }

  // The hidden treasure: a rolled up teal yoga mat. Each has its own stripes.
  const MAT_STRIPES = [
    { color: "#ffd98a", at: [-4], wide: 7 },                     // one fat gold stripe
    { color: "#ff9d86", at: [-7, 0], wide: 3.4 },                // two coral stripes
    { color: CREAM, at: [-9, -4, 1], wide: 2.2 }                 // three thin cream stripes
  ];

  function drawRolledMat(ctx, m, t) {
    const time = t || 0;
    const which = Math.abs(Math.floor(m.i || 0)) % 3;
    const stripes = MAT_STRIPES[which];
    kit.begin(ctx, m.x, (m.y || 0) + Math.sin(time * 2.2 + which) * 2.5);
    ctx.save();
    ctx.rotate(-0.28 + Math.sin(time * 1.6 + which) * 0.05);
    toy(ctx, function () { roundBox(ctx, -19, -10, 34, 20, 7); }, "#35a294", 3, DARK, function () {
      for (const x of stripes.at) box(ctx, x - stripes.wide / 2, -11, stripes.wide, 22, stripes.color);
      box(ctx, -20, 4, 40, 8, kit.SHADOW);
      box(ctx, -16, -7.5, 28, 2.6, kit.SHINE);
    });
    inked(ctx, function () { oval(ctx, 13, 0, 6.4, 10); }, "#8fdccb", 3, DARK);
    ctx.beginPath();                                             // the curl at the end of the roll
    for (let i = 0; i <= 26; i++) {
      const angle = i * 0.42;
      const reach = 1 - i / 30;
      const x = 13 + Math.cos(angle) * 4.6 * reach, y = Math.sin(angle) * 7.6 * reach;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#1f6e66";
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 3; i++) {                                // twinkles, because it is rare
      const angle = time * 0.8 + i * kit.TAU / 3;
      const size = 3.2 + 2.2 * Math.sin(time * 4 + i * 2);
      ctx.beginPath();
      star(ctx, Math.cos(angle) * 26, Math.sin(angle) * 23, 4, size, size * 0.3, 0);
      ctx.fillStyle = "#fffbe0";
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------- the goal: a bell in a flowery park arch ----------

  function drawParkBell(ctx, b, t) {
    const time = t || 0;
    const ring = Math.max(0, Math.min(1, b.ring || 0));
    kit.begin(ctx, b.x, b.y);
    drawArchFrame(ctx);
    ctx.save();
    ctx.translate(0, -170);
    ctx.rotate(Math.sin(time * 11) * 0.42 * ring + Math.sin(time * 1.3) * 0.02);
    drawHangingBell(ctx, Math.sin(time * 11 + 2) * 12 * ring);
    ctx.restore();
    drawArchFlowers(ctx, time);
    if (ring > 0.02) drawDongLines(ctx, time, ring);
    ctx.restore();
  }

  function traceArchCurve(ctx) {
    ctx.beginPath();
    ctx.moveTo(-60, -8);
    ctx.lineTo(-60, -122);
    ctx.arc(0, -122, 60, Math.PI, kit.TAU);
    ctx.lineTo(60, -8);
  }

  function drawArchFrame(ctx) {
    traceArchCurve(ctx);
    ctx.lineWidth = 17;
    ctx.strokeStyle = DARK;
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#e58a63";
    ctx.stroke();
    ctx.save();                                                  // light edge on the upper left
    ctx.translate(-2.6, -1);
    traceArchCurve(ctx);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#ffc9a0";
    ctx.stroke();
    ctx.restore();
    for (const x of [-60, 60]) {                                 // clay pots hold it up
      toy(ctx, function () { polygon(ctx, [x - 18, -24, x + 18, -24, x + 13, 0, x - 13, 0]); }, TEAL, 3, DARK, function () {
        box(ctx, x + 4, -24, 16, 26, kit.SHADOW);
        box(ctx, x - 20, -14, 40, 4, GOLD);
      });
      toy(ctx, function () { roundBox(ctx, x - 20, -29, 40, 8, 3); }, "#43a898", 3, DARK, function () {
        box(ctx, x - 18, -27.5, 26, 2, kit.SHINE);
      });
    }
  }

  function drawHangingBell(ctx, clapper) {
    kit.inkedLine(ctx, 0, -8, 0, 18, 3.4, CORAL);                // ribbon it hangs from
    inked(ctx, function () { circle(ctx, clapper, 78, 6.5); }, "#a5652a", 3, DARK);
    toy(ctx, function () {
      ctx.moveTo(-34, 70);
      ctx.quadraticCurveTo(-25, 60, -25, 42);
      ctx.bezierCurveTo(-25, 8, 25, 8, 25, 42);
      ctx.quadraticCurveTo(25, 60, 34, 70);
      ctx.closePath();
    }, GOLD, 3, DARK, function () {
      box(ctx, 8, 8, 30, 66, "#d28f2b");
      box(ctx, -40, 50, 80, 7, TEAL);
      for (let i = 0; i < 6; i++) {                              // cream dots on the teal band
        ctx.beginPath();
        circle(ctx, -25 + i * 10, 53.5, 1.9);
        ctx.fillStyle = CREAM;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(-1, 42, 18, 3.3, 4.4);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fff0b8";
      ctx.stroke();
    });
    for (const way of [-1, 1]) {                                 // a bow on top
      inked(ctx, function () { oval(ctx, way * 8, 13, 7.5, 4.6); }, CORAL, 2.4, DARK);
    }
    inked(ctx, function () { circle(ctx, 0, 13, 3.6); }, "#ff9d86", 2.2, DARK);
  }

  function drawArchFlowers(ctx, t) {
    const petals = [GOLD, CORAL, CREAM];
    for (let i = 0; i <= 8; i++) {
      const angle = Math.PI * (1 + i / 8);
      const x = Math.cos(angle) * 60, y = -122 + Math.sin(angle) * 60;
      const sway = Math.sin(t * 1.5 + i) * 0.12;
      for (const way of [-1, 1]) {
        inked(ctx, function () { ctx.ellipse(x + way * 8, y + 3, 8, 4, way * 0.5 + sway, 0, kit.TAU); }, "#4fae7c", 2, DARK);
      }
      inked(ctx, function () { star(ctx, x, y, 7, 8.5, 6, sway); }, petals[i % 3], 2, DARK);
      ctx.beginPath();
      circle(ctx, x, y, 2.6);
      ctx.fillStyle = i % 3 === 0 ? CORAL : "#d88a2c";
      ctx.fill();
    }
  }

  // Curved lines that fly off the bell: DONG!
  function drawDongLines(ctx, t, ring) {
    ctx.save();
    ctx.globalAlpha *= ring;
    ctx.lineWidth = 4;
    ctx.strokeStyle = CREAM;
    for (let i = 0; i < 3; i++) {
      const size = 48 + ((t * 1.5 + i / 3) % 1) * 60;
      for (const middle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, -118, size, middle - 0.55, middle + 0.55);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  Art.addTheme("villita", colors, buildLayers, live, {
    platform: drawBench,
    spring: drawTambourine,
    crate: drawFruitCrate,
    marble: drawRolledMat,
    bell: drawParkBell
  });


  // ==========================================================
  //  4. GADGETS
  // ==========================================================

  // ---------- the breath mat: stand still, breathe, coins! ----------

  const BREATH_TIME = 1;         // seconds you have to stand still
  const BREATH_COINS = 8;

  function isBreathingOn(g, h) {
    const onMat = h.onGround && Math.abs(h.x - g.x) < 54 && Math.abs(h.y - g.y) < 12;
    return onMat && Math.abs(h.speed) < 15 && !h.winding && !h.hurt;
  }

  // Every coin gets the same push, so together they make a neat arc.
  function popCoinArc(world, x, y, howMany) {
    for (let i = 0; i < howMany; i++) {
      const angle = Math.PI * (1.12 + 0.76 * i / (howMany - 1));
      world.looseCoins.push({ x, y, vx: Math.cos(angle) * 270, vy: Math.sin(angle) * 330 - 190, age: 0 });
    }
  }

  function finishBreath(world, g) {
    g.done = true;
    g.doneFor = 0;
    popCoinArc(world, g.x, g.y - 34, BREATH_COINS);
    burst(world, g.x, g.y - 40, 14, ["#8fdccb", "#ffe3a0", "#ffffff"]);
    say(world, g.x, g.y - 96, "Ahhh!");
    Sound.play("bowl");
  }

  GADGETS.breathMat = {
    layer: "front",
    update(world, g, h, dt) {
      if (g.done) { g.doneFor += dt; return; }
      g.calm = g.calm || 0;
      if (isBreathingOn(g, h)) g.calm += dt;
      else g.calm = Math.max(0, g.calm - dt * 2);
      if (g.calm >= BREATH_TIME) finishBreath(world, g);
    },
    draw(ctx, g, t) {
      kit.begin(ctx, g.x, g.y);
      if (!g.done) kit.glow(ctx, 0, -8, 78, "255, 236, 170", 0.4 + 0.15 * Math.sin(t * 2));
      drawFlatMat(ctx, g.done);
      if (g.done) drawLastRing(ctx, g.doneFor);
      else if (g.calm > 0) drawBreathRing(ctx, g.calm / BREATH_TIME);
      ctx.restore();
    }
  };

  function drawFlatMat(ctx, used) {
    const color = used ? "#5fb0a3" : "#35a294";
    toy(ctx, function () { polygon(ctx, [-48, -4, 46, -4, 54, 8, -56, 8]); }, color, 3, DARK, function () {
      box(ctx, -60, -4, 120, 2.4, "#a3e6d6");
      box(ctx, -60, 5.4, 120, 4, kit.SHADOW);
      polygonFill(ctx, [-38, -5, -31, -5, -36, 9, -44, 9], "#ffd98a");
      polygonFill(ctx, [27, -5, 34, -5, 40, 9, 32, 9], "#ffd98a");
      ctx.beginPath();                                           // a sleepy sun in the middle
      star(ctx, -1, 2.4, 10, 9, 5.5, 0);
      ctx.fillStyle = CREAM;
      ctx.fill();
    });
    inked(ctx, function () { roundBox(ctx, 45, -9, 11, 17, 5); }, "#8fdccb", 3, DARK);   // the end still wants to roll up
  }

  function polygonFill(ctx, points, color) {
    ctx.beginPath();
    polygon(ctx, points);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // The ring grows while you breathe, with one more petal every little while.
  function drawBreathRing(ctx, part) {
    const soft = part * part * (3 - 2 * part);                   // slow, quick, slow
    const size = 26 + soft * 40;
    ctx.save();
    ctx.globalAlpha *= 0.3 + part * 0.6;
    ctx.lineWidth = 4;
    ctx.strokeStyle = CREAM;
    ctx.beginPath();
    circle(ctx, 0, -26, size);
    ctx.stroke();
    ctx.fillStyle = "#ffe3a0";
    for (let i = 0; i < Math.ceil(part * 8); i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 4;
      ctx.beginPath();
      circle(ctx, Math.cos(angle) * size, -26 + Math.sin(angle) * size, 5);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLastRing(ctx, seconds) {
    if (seconds > 0.7) return;
    ctx.save();
    ctx.globalAlpha *= 1 - seconds / 0.7;
    ctx.lineWidth = 5;
    ctx.strokeStyle = CREAM;
    ctx.beginPath();
    circle(ctx, 0, -26, 66 + seconds * 110);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- sidewalk slabs under the grass: only for looks ----------

  // Remember the shape of the ground once, so drawing stays quick.
  function measureSlabs(world, g) {
    const slabs = [];
    for (let i = 0; i < g.howMany; i++) {
      const left = g.from + i * g.wide;
      const right = left + g.wide;
      const middle = (left + right) / 2;
      slabs.push([left, middle, right].map(x => ({ x, y: (groundAt(world, Math.min(x, right - 1)) ?? g.y) + 1.5 })));
    }
    return slabs;
  }

  function traceSlab(ctx, [a, b, c], top, bottom) {
    polygon(ctx, [a.x, a.y + top, b.x, b.y + top, c.x, c.y + top, c.x, c.y + bottom, b.x, b.y + bottom, a.x, a.y + bottom]);
  }

  GADGETS.villitaSidewalk = {
    layer: "front",
    update(world, g) { if (!g.slabs) g.slabs = measureSlabs(world, g); },
    draw(ctx, g) {
      if (!g.slabs) return;
      const tones = ["#d9cfc0", "#d0c5b5", "#ddd4c6"];
      for (const slab of g.slabs) {
        const tone = pick(tones, Math.round(slab[0].x), 71);
        paintSlab(ctx, slab, 0, 40, "#5d4038");                  // shadow on the earth below
        paintSlab(ctx, slab, 0, 34, darker(tone, 0.22));         // the front of the curb
        paintSlab(ctx, slab, 0, 19, tone);                       // the part you walk on
        paintSlab(ctx, slab, 0, 4.5, "#fdf6e6");                 // morning sun on the edge
        line(ctx, slab[2].x, slab[2].y + 4, slab[2].x, slab[2].y + 33, 2, darker(tone, 0.34));
      }
    }
  };

  function paintSlab(ctx, slab, top, bottom, color) {
    ctx.beginPath();
    traceSlab(ctx, slab, top, bottom);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Lay slabs under every stretch of ground, but never over a hole.
  function paveSidewalk(t) {
    let from = 0;
    for (const piece of [...t.pieces, { kind: "gap", x0: t.x, x1: t.x }]) {
      if (piece.kind !== "gap") continue;
      if (piece.x0 > from) laySlabs(t, from, piece.x0);
      from = piece.x1;
    }
  }

  function laySlabs(t, from, to) {
    const total = Math.max(1, Math.round((to - from) / 84));
    const wide = (to - from) / total;
    for (let i = 0; i < total; i += 4) {
      const howMany = Math.min(4, total - i);
      const x = from + i * wide;
      // First in the list, so the sidewalk is painted before the mats that lie on it.
      t.gadgets.unshift({ kind: "villitaSidewalk", x: x + wide, up: 0, edgeY: t.y, clock: 0, from: x, wide, howMany });
    }
  }


  // ==========================================================
  //  5. THE RINGRING: a tin phone that never stops calling
  // ==========================================================

  const QUIET_TIME = 2.4;        // seconds between rings
  const RING_TIME = 0.55;        // it shakes this long, then it hops

  BADDIES.ringring = {
    wide: 40, tall: 36, flies: false,

    move(world, e, h, dt) {
      if (e.wait === undefined) e.wait = QUIET_TIME;
      if (e.air) return hopRingring(world, e, dt);
      e.wait -= dt;
      const wasRinging = e.ringing;
      e.ringing = e.wait < RING_TIME;
      if (e.ringing && !wasRinging && Math.abs(h.x - e.x) < 460) Sound.play("chime");
      if (!e.ringing) shuffleRingring(world, e, dt);
      if (e.wait <= 0) startHop(e);
    },

    draw(ctx, e, t) { drawRingring(ctx, e, t || 0); }
  };

  function shuffleRingring(world, e, dt) {
    turnAtEdges(world, e);
    const pace = 26 + 26 * Math.abs(Math.sin(e.clock * 5));      // little steps, not a smooth slide
    e.x += e.dir * pace * dt;
    e.y = groundAt(world, e.x) ?? e.homeY;
  }

  function startHop(e) {
    e.air = true;
    e.vy = -350;
    e.wait = QUIET_TIME;
  }

  function hopRingring(world, e, dt) {
    const ground = groundAt(world, e.x) ?? e.homeY;
    e.vy += 1500 * dt;
    e.y += e.vy * dt;
    if (e.vy > 0 && e.y >= ground) {
      e.y = ground;
      e.air = false;
      e.ringing = false;
    }
  }

  function drawRingring(ctx, e, t) {
    const dir = e.dir < 0 ? -1 : 1;
    const loud = !e.dancing && (e.ringing || e.air);
    const step = (e.clock || 0) * 9;
    kit.begin(ctx, e.x, e.y);
    if (loud) drawRingLines(ctx, t);
    ctx.scale(dir, 1);
    if (e.dancing) ctx.rotate(Math.sin(t * 7) * 0.16);
    if (loud) ctx.translate(Math.sin(t * 70) * 1.6, 0);
    drawPhoneFeet(ctx, e.air ? 0 : step, e.air);
    ctx.translate(0, e.air ? -1 : -Math.abs(Math.sin(step)) * 1.4);
    drawEarpiece(ctx, loud, t);
    drawPhoneBells(ctx, loud, t);
    drawPhoneBody(ctx, dir);
    drawPhoneFace(ctx, e.dancing, loud);
    ctx.restore();
  }

  function drawPhoneFeet(ctx, step, inAir) {
    for (const i of [0, 1]) {
      const lift = inAir ? -2 : Math.max(0, Math.sin(step + i * Math.PI)) * 3;
      inked(ctx, function () { oval(ctx, -6 + i * 13, -3 - lift, 7, 3.4); }, "#c9c3d4", 2.6, DARK);
    }
  }

  // The part you hold to your ear. It flies up when the phone rings.
  function drawEarpiece(ctx, loud, t) {
    const y = loud ? -27 + Math.sin(t * 45) * 2 : -15;
    ctx.beginPath();
    ctx.moveTo(-12, -9);
    ctx.bezierCurveTo(-25, -2, -26, -8, -20, y + 5);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = DARK;
    ctx.stroke();
    ctx.save();
    ctx.translate(-20, y);
    ctx.rotate(loud ? -0.5 : 0.1);
    inked(ctx, function () { roundBox(ctx, -2.6, -4, 5.2, 12, 2.4); }, TEAL, 2.4, DARK);
    inked(ctx, function () { polygon(ctx, [-6, -9, 6, -9, 3, -3, -3, -3]); }, "#58bfae", 2.4, DARK);
    ctx.restore();
  }

  // Two brass bells for ears, and the wind-up key between them.
  function drawPhoneBells(ctx, loud, t) {
    kit.windUpKey(ctx, 0, -28, 0, t * 5);
    for (const way of [-1, 1]) {
      const rattle = loud ? Math.sin(t * 60 + way) * 1.6 : 0;
      toy(ctx, function () {
        ctx.arc(way * 9 + rattle, -29, 6.4, Math.PI, kit.TAU);
        ctx.closePath();
      }, GOLD, 2.6, DARK, function () {
        ctx.beginPath();
        circle(ctx, way * 9 - 2, -32, 2);
        ctx.fillStyle = "#fff0b8";
        ctx.fill();
      });
    }
  }

  function drawPhoneBody(ctx, dir) {
    toy(ctx, function () { roundBox(ctx, -15, -30, 30, 26, 5); }, "#8c4478", 3, DARK, function () {
      box(ctx, dir > 0 ? 7 : -15, -30, 8, 26, kit.SHADOW);       // shade stays on the right
      box(ctx, dir > 0 ? -13 : 10.4, -27, 2.6, 20, "#c985b2");   // light stays on the left
      box(ctx, -15, -9.5, 30, 3, GOLD);
    });
    kit.rivet(ctx, -11, -25.5, 1.5);
    kit.rivet(ctx, 11, -25.5, 1.5);
  }

  // The cone you talk into makes a very good nose.
  function drawPhoneFace(ctx, happy, loud) {
    toy(ctx, function () { polygon(ctx, [9, -16, 20, -21, 20, -8, 9, -12]); }, CORAL, 2.6, DARK, function () {
      box(ctx, 8, -12.5, 14, 6, kit.SHADOW);
    });
    inked(ctx, function () { oval(ctx, 20, -14.5, 2.4, 6.6); }, "#ffb49a", 2.4, DARK);
    if (happy) {
      for (const x of [-6, 4]) {                                 // smiling eyes
        ctx.beginPath();
        ctx.arc(x, -18, 3.6, Math.PI, kit.TAU);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = CREAM;
        ctx.stroke();
      }
      return;
    }
    kit.grumpyEye(ctx, -6, -19, loud ? 4.4 : 3.6, false);
    kit.grumpyEye(ctx, 4, -19, loud ? 4.8 : 4, true);
  }

  function drawRingLines(ctx, t) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = CREAM;
    for (let i = 0; i < 2; i++) {
      const size = 27 + ((t * 2.4 + i / 2) % 1) * 16;
      for (const middle of [-0.7, Math.PI + 0.7]) {
        ctx.beginPath();
        ctx.arc(0, -24, size, middle - 0.35, middle + 0.35);
        ctx.stroke();
      }
    }
  }


  // ==========================================================
  //  6. THE LEVEL
  // ==========================================================

  addLevel({
    id: "villita", world: "Studio Story", order: 1, name: "Pop-Up en La Villita", year: "2022",
    card: "It started small: a few pop-up yoga classes in Little Village.",
    theme: "villita", music: "villita",

    build(t) {
      // Run, then hop over a little wall.
      t.flat(640);
      t.sign(250, "Arrow keys to run,\nSpace to jump");
      t.coinRow(5, 400);
      t.flat(460);
      t.wall(200, 70, 50);
      t.coinArc(5, 130, 210, 60, 60);

      // The very first power-up: super speed!
      t.flat(420);
      t.sign(90, "Grab the bottle.\nIt's a power-up!");
      t.power(270, "splash");
      t.hill(420, 60);
      t.coinRow(8, 60);

      // Breathe.
      t.flat(520);
      t.sign(90, "Stand still on the mat.\nBreathe.");
      t.gadget("breathMat", 300);
      t.gap(130);
      t.coinArc(5, -30, 190, 60);

      // Meet one ringring, all alone.
      t.flat(560);
      t.sign(80, "Bop phones\nfrom above");
      t.baddie("ringring", 370, 80);
      t.up(300, 70);
      t.coinRow(6, 40);

      // Spin through fruit crates. The first mat is an easy hop away.
      t.flat(640);
      t.sign(80, "Run, then hold Down\nto spin");
      t.crates(320, 2, 2);
      t.platform(470, 85, 130);
      t.marble(535, 130);
      t.down(320, 90);
      t.coinRow(7, 30);

      // The second jump.
      t.flat(640);
      t.lantern(70);
      t.sign(200, "Space again\nin the air");
      t.platform(300, 160, 170);
      t.coinRow(4, 322, 195);
      t.pinata(550, 165);
      t.gap(170);
      t.coinArc(5, -15, 200, 75);

      // A power-up, then another ringring to try it near.
      t.flat(540);
      t.power(120, "breath");
      t.baddie("ringring", 380, 80);

      // Tambourine! The second mat is up on a high bench.
      t.flat(460);
      t.spring(120);
      t.platform(190, 235, 190);
      t.coinRow(3, 210, 270);
      t.marble(350, 285);
      t.up(320, 130);
      t.coinRow(7, 30);

      // Glide off the hilltop and catch the coins in the sky.
      t.flat(360);
      t.power(130, "glide");
      t.gap(210);
      t.platform(60, 25, 90);
      t.coinArc(5, 0, 210, 60, 75);
      t.down(400, 170);
      t.coinArc(7, 20, 340, 20, 50);

      // Launch through the crates, down the dip and off the ramp.
      t.flat(660);
      t.lantern(70);
      t.sign(210, "Stand still, hold Down,\nlet go to launch!");
      t.crates(430, 3, 2);
      t.dip(540, 100);
      t.coinRow(11, 60);
      t.ramp(260, 90);
      t.coinRow(4, 70);
      t.gap(200);
      t.coinArc(6, 0, 240, 50, 150);
      t.marble(110, 275);

      // Party in the park: play the beat, breathe once more, ring the bell.
      t.flat(860);
      t.power(130, "beat");
      t.baddie("ringring", 370, 60);
      t.baddie("ringring", 530, 60);
      t.pinata(720, 165);
      t.hill(400, 70);
      t.coinRow(8, 50);
      t.flat(820);
      t.gadget("breathMat", 190);
      t.goal(480);

      paveSidewalk(t);
    }
  });
})();
