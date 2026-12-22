// ============================================================
//  SWEAT FEST: a street party from sunrise until night.
//
//  This one file brings a whole world:
//    1. the numbers and colors you can play with
//    2. the background: the time of day, the painted wall, the tents
//    3. new looks for the platform, spring, crate, mat and bell
//    4. the beat pad (a gadget) and the road
//    5. Retumba, the grumpy speaker (a baddie)
//    6. the level itself, at the very bottom
// ============================================================

(function () {
  const kit = Art.kit;

  // ---------- fun numbers ----------
  const PULSE = 0.8;           // seconds between two glows of a beat pad when no song is playing
  const ON_THE_BEAT = 0.14;    // how close to the glow you must be, in seconds
  const PAD_JUMP = 980;        // how hard a beat pad throws you
  const PAD_BIG_JUMP = 1230;   // how hard it throws you right on the glow
  const PUFF_EVERY = 2.6;      // seconds between two puffs from Retumba
  const RING_SPEED = 300;      // how fast the sound rings fly
  const RING_REACH = 200;      // how far they get
  const RING_PUSH = 330;       // how hard they push you back

  // ---------- colors ----------
  const GOLD = "#ffd166", CORAL = "#ff7a59", PINK = "#e63e8c";
  const TEAL = "#2ec4b6", VIOLET = "#5b3fa0", SILVER = "#c9c3d8", CREAM = "#fff3d6";
  const PARTY = [GOLD, CORAL, PINK, TEAL, "#ffffff"];

  const colors = {
    ink: "#241436",
    sky: "#9fd2ee",
    skyStops: ["#4a9fdd", "#7fc2ec", "#bbdff3", "#eaf3ea"],   // a hot, clear August day
    sun: "#fff6cf", sunX: 0.5, sunY: -200, sunSize: 0,        // this sun moves, so we paint our own. See drawSkyNow
    haze: "rgba(255, 250, 235, 0.1)",
    // a concrete curb on top, then the road
    marks: "none",
    cap: "#cbc2b2", capLight: "#fbf4e2", capDark: "#a2988a", trim: "#cbc2b2",
    groundTop: "#6d6a72", groundMid: "#69666f", groundDeep: "#625f69",
    buried: "rgba(0, 0, 0, 0)",                               // no toys under this road
    plant: "rgba(0, 0, 0, 0)", flower: "rgba(0, 0, 0, 0)",    // and no plants grow on it
    // walls and planks
    stone: "#c3bbb0", stoneLight: "#e2dbcf", stoneDark: "#9d958c", mortar: "#736b68",
    plank: "#e39a55", clothA: CREAM, clothB: PINK
  };


  // ==========================================================
  //  WHAT TIME IS IT?
  //  The party starts at 7 in the morning and ends at 9 at night.
  //  The farther you run, the later it gets.
  // ==========================================================

  const DAY_LENGTH = 9900;     // how many steps from sunrise to night
  const day = { part: 0, sunrise: 1, late: 0, golden: 0, evening: 0 };   // each goes from 0 to 1

  // 0 before "from", 1 after "to", and a soft slide in between.
  function slide(now, from, to) {
    const u = Math.max(0, Math.min(1, (now - from) / (to - from)));
    return u * u * (3 - 2 * u);
  }

  function readTheClock(view) {
    const p = Math.max(0, Math.min(1, view.x / DAY_LENGTH));
    day.part = p;
    day.late = slide(p, 0.56, 0.74);
    day.sunrise = 1 - slide(p, 0.05, 0.36);
    day.evening = slide(p, 0.76, 0.93);
    day.golden = day.late * (1 - day.evening);
  }

  // Up from the left, high at noon, down on the right.
  function whereIsTheSun(view) {
    const p = day.part;
    return { x: view.w * (0.15 + p * 0.78), y: 66 + (p < 0.45 ? 240 : 1000) * (p - 0.45) * (p - 0.45) };
  }


  // ==========================================================
  //  THE BACKGROUND
  //  Far things are pale. Close things are a little stronger.
  // ==========================================================

  // How much air is in front of a thing. 0 = right here, 1 = all sky.
  const air = (color, much) => kit.mix(color, "#dbe8ea", much);

  function fillShape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  // Puffy white clouds with a flat, blue-gray belly.
  function paintClouds(pen) {
    for (let i = 0; i < 6; i++) {
      const size = 17 + kit.hash(i, 2) * 17, y = 58 + kit.hash(i, 1) * 78;
      kit.wrapped(i * 267 + kit.hash(i, 3) * 90, size * 5, function (x) {
        paintCloudPuffs(pen, x + 3, y + 5, size, "#cfe0ec");
        paintCloudPuffs(pen, x, y, size, "#ffffff");
      });
    }
  }

  function paintCloudPuffs(pen, x, y, size, color) {
    fillShape(pen, color, function () {
      kit.roundBox(pen, x - size * 2.7, y - size * 0.5, size * 5.4, size, size * 0.5);
      kit.circle(pen, x - size * 1.3, y - size * 0.6, size * 0.8);
      kit.circle(pen, x - size * 0.1, y - size * 1.1, size * 1.15);
      kit.circle(pen, x + size * 1.3, y - size * 0.5, size * 0.85);
    });
  }

  // A bunch of leaves: dark puffs, then green ones, then sunny ones on the upper left.
  function paintLeaves(pen, x, y, wide, tall, leaf, seed) {
    const puffs = [];
    for (let i = 0; i < 13; i++) {
      const turn = i * 2.4, reach = Math.sqrt((i + 0.5) / 13);
      puffs.push([x + Math.cos(turn) * reach * wide * 0.72, y + Math.sin(turn) * reach * tall * 0.7,
                  Math.min(wide, tall) * (0.3 + kit.hash(i, seed) * 0.16)]);
    }
    const layer = (color, dx, dy, grow) => fillShape(pen, color, () => {
      for (const p of puffs) kit.circle(pen, p[0] + dx * p[2], p[1] + dy * p[2], p[2] * grow);
    });
    layer(kit.darker(leaf, 0.22), 0.16, 0.24, 1);
    layer(leaf, -0.04, -0.06, 0.92);
    layer(kit.mix(leaf, "#f3ec9a", 0.34), -0.34, -0.4, 0.46);
  }

  // ---------- far away: apartments with rows of balconies ----------

  const FAR_TOP = 44, FAR_SPEED = 0.09, FAR_BASE = 146;
  const TAN = "#e3cfae", BRICK = "#c8755c";
  // where, how wide, how many floors, what color
  const BLOCKS = [[405, 232, 6, TAN], [700, 226, 7, BRICK], [905, 128, 4, TAN], [1150, 250, 5, TAN], [1322, 74, 6, BRICK]];
  const FLOOR = 17;
  let eveningWindows = null;       // the windows that light up at night

  function paintFarBlocks(pen) {
    eveningWindows = new Path2D();
    for (let i = 0; i < 30; i++) paintFarTower(pen, i);
    for (let i = 0; i < 26; i++) {
      kit.wrapped(i * 62 + kit.hash(i, 12) * 30, 60, x => paintLeaves(pen, x, FAR_BASE - 8, 34, 15 + kit.hash(i, 13) * 11, air("#8fb673", 0.45), i));
    }
    BLOCKS.forEach((b, i) => paintApartments(pen, b[0], b[1], b[2], air(b[3], 0.26), i));
    kit.box(pen, 0, FAR_BASE + 6, 1604, 120, air("#a5b98a", 0.4));
  }

  // The tall towers of downtown, almost lost in the sky.
  function paintFarTower(pen, i) {
    const w = 12 + kit.hash(i, 15) * 16, h = 18 + kit.hash(i, 16) * 42;
    kit.wrapped(i * 53 + 14, 30, function (x) {
      kit.box(pen, x, FAR_BASE - h, w, h, "#bcd6e4");
      kit.box(pen, x + w * 0.66, FAR_BASE - h, w * 0.34, h, "#aecbdc");
    });
  }

  function paintApartments(pen, x, w, floors, wall, seed) {
    const left = x - w / 2, top = FAR_BASE - floors * FLOOR - 6, trim = kit.lighter(wall, 0.4);
    kit.box(pen, left + w * 0.3, top - 11, 26, 12, kit.darker(wall, 0.06));      // the little house on the roof
    kit.box(pen, left, top, w, floors * FLOOR + 20, wall);
    kit.box(pen, left + w - 20, top, 20, floors * FLOOR + 20, kit.darker(wall, 0.16));   // the shady end
    kit.box(pen, left - 3, top - 3, w + 6, 5, trim);
    const columns = Math.floor((w - 24) / 27);
    for (let floor = 0; floor < floors; floor++) {
      const y = top + 7 + floor * FLOOR;
      for (let c = 0; c < columns; c++) {
        const cx = left + 7 + c * (w - 26) / columns;
        if ((c + seed) % 2) paintBalcony(pen, cx, y, wall); else paintTwoWindows(pen, cx, y, wall);
        const overTheTrees = FAR_TOP + y < 146;
        if (overTheTrees && kit.hash(floor * 31 + c * 7, seed + 40) < 0.6) eveningWindows.rect(cx + 1, y, c % 2 ? 7 : 6, 9);
      }
    }
  }

  function paintBalcony(pen, x, y, wall) {
    kit.box(pen, x, y - 1, 21, 13, kit.mix(wall, "#5c6b7c", 0.55));      // the glass door, in the shade
    kit.box(pen, x + 11, y - 1, 1.4, 12, kit.lighter(wall, 0.3));
    kit.box(pen, x - 1, y + 5, 23, 7, "rgba(62, 66, 82, 0.55)");         // the black railing
    kit.box(pen, x - 1, y + 12, 23, 1.8, kit.lighter(wall, 0.45));
  }

  function paintTwoWindows(pen, x, y, wall) {
    for (const dx of [1, 11]) {
      kit.box(pen, x + dx, y, 7, 10, kit.mix(wall, "#6f8598", 0.6));
      kit.box(pen, x + dx, y, 7, 3, kit.mix(wall, "#cfe6f2", 0.7));      // a bit of sky in the glass
      kit.box(pen, x + dx - 1, y + 10, 9, 1.5, kit.lighter(wall, 0.4));
    }
  }

  // ---------- the long railroad wall, full of paint ----------

  const WALL_LAYER = 104;          // where this picture sits on the screen
  const WALL_TOP = 76, WALL_FOOT = 194;
  const CONCRETE = "#c2bdb3";
  const wallPaint = color => kit.mix(color, CONCRETE, 0.24);           // old paint, a little faded
  const RED = wallPaint("#d6453d"), SEA = wallPaint("#1d9a98"), BLUE = wallPaint("#3565b0"), SUNNY = wallPaint("#f3b437");
  const ROSE = wallPaint("#ea6b9c"), MILK = wallPaint("#fff4df"), COAL = wallPaint("#3c3a49"), ORANGE = wallPaint("#ef7f3b"), GREEN = wallPaint("#5da34f");

  function paintWallStreet(pen) {
    for (let i = 0; i < 21; i++) paintWallTop(pen, i);
    paintRailing(pen);
    kit.box(pen, 0, WALL_TOP, 1604, WALL_FOOT - WALL_TOP, CONCRETE);
    for (let x = 0; x < 1600; x += 80) kit.box(pen, x, WALL_TOP, 1.6, 120, "#aaa49a");
    paintRibbon(pen, 14);
    paintBigHeart(pen, 300);
    paintShards(pen, 385, 175);
    paintFeathers(pen, 650);
    paintStoneSteps(pen, 780, 200);
    paintOpenHand(pen, 1066);
    paintWaves(pen, 1160, 205);
    paintTunnels(pen, 1392);
    paintRainStains(pen);
    kit.box(pen, 0, WALL_TOP - 8, 1604, 11, "#e6e0d3");                 // the sunny edge on top
    kit.box(pen, 0, WALL_TOP + 3, 1604, 4, "#97918a");
    paintSidewalk(pen);
    for (const [x, size] of [[245, 44], [742, 52], [1128, 42], [1586, 46]]) {
      kit.wrapped(x, 90, px => paintStreetTree(pen, px, WALL_FOOT + 3, size));
    }
  }

  // Scrubby trees and bushes that grew up there all by themselves.
  function paintWallTop(pen, i) {
    const tall = 12 + kit.hash(i, 21) * 24, leaf = kit.pick(["#86a957", "#77a05a", "#9bb45f", "#6b9455"], i, 22);
    kit.wrapped(i * 76 + kit.hash(i, 23) * 36, 60, function (x) {
      if (tall > 26) kit.box(pen, x - 2, WALL_TOP - tall - 8, 3.5, tall + 8, "#8a7a66");
      paintLeaves(pen, x, WALL_TOP - tall * 0.8, 24 + kit.hash(i, 24) * 16, tall, air(leaf, 0.2), i + 50);
    });
  }

  function paintRailing(pen) {
    for (let i = 0; i < 40; i++) kit.box(pen, i * 40 + 4, WALL_TOP - 30, 2.2, 24, "#7f8790");
    for (const up of [30, 19]) kit.box(pen, 0, WALL_TOP - up, 1604, 1.8, "#7f8790");
  }

  // Rain runs down old concrete and leaves dark stripes.
  function paintRainStains(pen) {
    for (let i = 0; i < 46; i++) {
      kit.box(pen, i * 35 + kit.hash(i, 26) * 22, WALL_TOP, 3 + kit.hash(i, 27) * 8, 12 + kit.hash(i, 28) * 38, "rgba(88, 82, 84, 0.13)");
    }
    kit.box(pen, 0, WALL_FOOT - 12, 1604, 12, "rgba(88, 82, 84, 0.16)");
  }

  function paintSidewalk(pen) {
    kit.box(pen, 0, WALL_FOOT, 1604, 60, "#b9b2aa");
    kit.box(pen, 0, WALL_FOOT - 3, 1604, 5, air("#8fae62", 0.2));        // weeds along the wall
    kit.box(pen, 0, WALL_FOOT + 2, 1604, 9, "#ddd5c6");
    for (let x = 0; x < 1600; x += 32) kit.box(pen, x, WALL_FOOT + 2, 1.2, 9, "#c3baab");
  }

  function paintStreetTree(pen, x, base, size) {
    fillShape(pen, "#8b7058", () => kit.polygon(pen, [x - 6, base, x - 3, base - size * 1.7, x + 3, base - size * 1.7, x + 6, base]));
    kit.line(pen, x, base - size * 0.9, x + size * 0.4, base - size * 1.5, 3, "#8b7058");
    paintLeaves(pen, x, base - size * 1.85, size, size * 0.82, air("#6fa34c", 0.14), Math.round(x));
  }

  // The paintings. All made up for this game. Try your own!
  const floorOf = WALL_FOOT, topOf = WALL_TOP + 5;

  // A fat red ribbon that folds up and down, with an arrow at the end.
  function paintRibbon(pen, left) {
    const folds = [0, 66, 26, 20, 50, 86, 78, 24, 104, 86, 134, 30, 158, 62, 186, 40];
    pen.lineCap = "butt";
    pen.lineJoin = "miter";
    pen.miterLimit = 3;
    for (const [wide, tip, color] of [[36, 34, COAL], [28, 28, MILK], [19, 20, RED]]) {
      pen.beginPath();
      pen.moveTo(left + folds[0], topOf + folds[1]);
      for (let i = 2; i < folds.length; i += 2) pen.lineTo(left + folds[i], topOf + folds[i + 1]);
      pen.lineWidth = wide;
      pen.strokeStyle = color;
      pen.stroke();
      fillShape(pen, color, () => kit.polygon(pen, [left + 186 + tip, topOf + 40 - tip * 0.8, left + 186 - tip * 0.75, topOf + 40 - tip, left + 186 + tip * 0.4, topOf + 40 + tip]));
    }
    pen.lineCap = pen.lineJoin = "round";
    for (const [x, y] of [[20, 32], [72, 36], [128, 42]]) kit.line(pen, left + x, topOf + y, left + x - 6, topOf + y + 18, 4, MILK);
  }

  // A glowing heart with rays all around it.
  function paintBigHeart(pen, x) {
    const y = topOf + 62;
    for (let i = 0; i < 16; i++) {
      const turn = i * Math.PI / 8, reach = i % 2 ? 50 : 60;
      fillShape(pen, i % 2 ? ORANGE : SUNNY, () => kit.polygon(pen, [x + Math.cos(turn - 0.17) * 20, y + Math.sin(turn - 0.17) * 20,
        x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.94, x + Math.cos(turn + 0.17) * 20, y + Math.sin(turn + 0.17) * 20]));
    }
    for (const [size, color] of [[1.18, MILK], [1, RED]]) {
      fillShape(pen, color, function () {
        pen.moveTo(x, y + 34 * size);
        pen.bezierCurveTo(x - 58 * size, y - 4, x - 30 * size, y - 44 * size, x, y - 14 * size);
        pen.bezierCurveTo(x + 30 * size, y - 44 * size, x + 58 * size, y - 4, x, y + 34 * size);
      });
    }
    fillShape(pen, ROSE, () => kit.oval(pen, x - 14, y - 12, 7, 9));
  }

  // Sharp pieces of blue, white and black, like broken sky.
  function paintShards(pen, left, w) {
    pen.save();
    pen.beginPath();
    kit.polygon(pen, [left, topOf + 8, left + w, topOf, left + w - 14, floorOf, left + 10, floorOf]);
    pen.clip();
    kit.box(pen, left, topOf, w, 130, kit.mix(MILK, BLUE, 0.2));
    for (let i = 0; i < 13; i++) {
      const x = left + kit.hash(i, 31) * w, y = topOf + kit.hash(i, 32) * 105, lean = (kit.hash(i, 33) - 0.5) * 120;
      fillShape(pen, [BLUE, COAL, MILK, SEA][i % 4], () => kit.polygon(pen, [x, y - 34, x + 24, y + 30, x + lean, y + 44]));
    }
    pen.restore();
  }

  // One giant wing: long feathers that open like a fan.
  function paintFeathers(pen, x) {
    const tints = [SEA, SUNNY, BLUE, ORANGE, SEA, MILK, BLUE];
    for (let i = 0; i < 9; i++) {
      pen.save();
      pen.translate(x + 60, floorOf - 6);
      pen.rotate(-1.45 + i * 0.235);
      const long = 122 - Math.abs(i - 4) * 5;
      fillShape(pen, tints[i % 7], () => { pen.moveTo(0, 0); pen.quadraticCurveTo(-19, -long * 0.7, 0, -long); pen.quadraticCurveTo(19, -long * 0.7, 0, 0); });
      fillShape(pen, COAL, () => kit.oval(pen, 0, -long * 0.72, 5.5, 10));
      fillShape(pen, MILK, () => kit.oval(pen, 0, -long * 0.72, 2.6, 5.5));
      pen.restore();
    }
  }

  // Stairs and square spirals, like carved stone.
  function paintStoneSteps(pen, left, w) {
    kit.box(pen, left, topOf + 2, w, floorOf - topOf - 2, kit.mix(COAL, SEA, 0.35));
    pen.lineCap = "butt";
    pen.lineJoin = "miter";
    for (let i = 0; i < 4; i++) {
      for (let row = 0; row < 2; row++) {
        const x = left + 8 + i * 48, y = topOf + 10 + row * 54, tint = (i + row) % 2 ? kit.mix(MILK, SEA, 0.35) : SUNNY;
        for (let step = 0; step < 4; step++) kit.box(pen, x + step * 9, y + 36 - step * 9, 9, 8 + step * 9, tint);
        pen.beginPath();
        pen.moveTo(x, y + 26);
        for (const [dx, dy] of [[0, 1], [25, 1], [25, 14], [9, 14], [9, 8]]) pen.lineTo(x + dx, y + dy);
        pen.lineWidth = 4.5;
        pen.strokeStyle = (i + row) % 2 ? ROSE : MILK;
        pen.stroke();
      }
    }
    pen.lineCap = pen.lineJoin = "round";
  }

  // A hand that says: you too!
  function paintOpenHand(pen, x) {
    fillShape(pen, SUNNY, () => kit.circle(pen, x, topOf + 62, 60));
    fillShape(pen, ORANGE, () => kit.circle(pen, x, topOf + 62, 47));
    pen.strokeStyle = wallPaint("#8e4a2f");
    for (const [lean, long] of [[-0.62, 42], [-0.24, 56], [0.06, 60], [0.36, 54]]) {
      pen.beginPath();
      pen.moveTo(x + lean * 24, topOf + 74);
      pen.lineTo(x + Math.sin(lean) * long * 1.1, topOf + 74 - Math.cos(lean) * long);
      pen.lineWidth = 13;
      pen.stroke();
    }
    pen.beginPath();
    pen.moveTo(x + 14, topOf + 90);
    pen.lineTo(x + 42, topOf + 66);
    pen.stroke();
    fillShape(pen, wallPaint("#8e4a2f"), () => kit.roundBox(pen, x - 21, topOf + 62, 40, 66, 14));
    fillShape(pen, ROSE, () => kit.star(pen, x - 1, topOf + 84, 8, 13, 6, 0));
  }

  function paintWaves(pen, left, w) {
    kit.box(pen, left, topOf + 2, w, floorOf - topOf - 2, ROSE);
    fillShape(pen, MILK, () => kit.circle(pen, left + w * 0.7, topOf + 38, 27));
    [SEA, BLUE, SEA, COAL].forEach(function (color, row) {
      const y = topOf + 52 + row * 19;
      fillShape(pen, color, function () {
        pen.moveTo(left, floorOf);
        for (let x = 0; x <= w; x += 5) pen.lineTo(left + x, y + Math.sin(x * 0.09 + row * 1.9) * 9 - 4);
        pen.lineTo(left + w, floorOf);
      });
    });
  }

  // Three dark tunnels where the street goes under the tracks.
  function paintTunnels(pen, left) {
    kit.box(pen, left, WALL_TOP + 12, 196, 9, "#a59f96");
    for (let i = 0; i < 3; i++) {
      kit.box(pen, left + 8 + i * 62, WALL_TOP + 26, 52, 92, "#76727a");
      kit.box(pen, left + 8 + i * 62, WALL_TOP + 26, 52, 14, "#615d68");
      kit.box(pen, left + 26 + i * 62, WALL_TOP + 70, 34, 48, "#a9b39a");       // daylight on the other side
      kit.box(pen, left + 60 + i * 62, WALL_TOP + 26, 10, 92, "#d6d0c4");
    }
  }

  // ---------- close to us: the street party ----------

  const NEAR_TOP = 84, NEAR_SPEED = 0.42;
  const ROAD = 218;                // where the road starts inside this picture
  const FEET = 236;                // where people and tents stand
  const TREE_X = 1010;
  const near = color => kit.mix(color, "#e6e2da", 0.26);
  // where, what color, what is inside, and how many people work there
  const TENTS = [[455, "white", paintBowls, 1], [842, "black", paintMassage, 1], [1158, "white", paintBracelets, 2], [1306, "white", paintBottles, 1]];

  function paintParty(pen) {
    paintRoad(pen);
    crowd(pen, 24, 215, FEET - 6, 0.6, ["clap", "stand", "cheer", "talk", "dance"], 3);
    paintBannerTable(pen, 306);
    for (const [x, cloth, goods, helpers] of TENTS) {
      paintTentShade(pen, x);
      for (let i = 0; i < helpers; i++) crowd(pen, x - 30 + i * 50, x - 29 + i * 50, FEET - 6, 0.64, ["talk", "stand"], x + i);
      goods(pen, x);
      paintTent(pen, x, cloth);
    }
    paintPlywood(pen, 566, 230);
    crowd(pen, 588, 780, FEET + 2, 0.56, ["reach", "breathe", "reach", "sway"], 7, 66);
    crowd(pen, 562, 800, FEET + 24, 0.64, ["dog", "pushup", "dog"], 9, 84);
    paintShadeTree(pen, TREE_X);
    crowd(pen, 930, 1110, FEET + 5, 0.58, ["sit", "breathe", "rest"], 12, 74);
    crowd(pen, 1392, 1590, FEET + 10, 0.6, ["warrior", "tree", "warrior"], 15, 80);
    for (const [x, y] of [[540, 6], [553, 9], [800, 14], [913, 12], [1096, 18], [1380, 16]]) paintPinkBall(pen, x, FEET + y);
  }

  // Tiny pale people. With "every" they also get a mat.
  function crowd(pen, from, to, y, size, poses, seed, every) {
    People.paintRow(pen, { from, to, y, size, poses, seed, every: every || 25, mats: Boolean(every), air: "#e6e2da", howMuchAir: 0.34 });
  }

  function paintRoad(pen) {
    kit.box(pen, 0, ROAD - 5, 1604, 6, "#e4dccd");                       // the curb on the other side
    kit.box(pen, 0, ROAD, 1604, 140, "#b7b0a9");
    kit.box(pen, 0, ROAD, 1604, 4, "#9a938e");
    for (let i = 0; i < 90; i++) {                                        // little stones in the asphalt
      kit.box(pen, i * 17.7, ROAD + 8 + kit.hash(i, 61) * 112, 3, 1.4, i % 2 ? "#a69f99" : "#c7c1b9");
    }
    for (let i = 0; i < 20; i++) {                                        // worn paint: some of it is gone
      const gone = kit.hash(i, 62) * 26;
      kit.box(pen, i * 80, ROAD + 66, 78 - gone, 3, "#e6cd84");
      kit.box(pen, i * 80, ROAD + 72, 74 - gone, 3, "#e6cd84");
      if (i % 2) kit.box(pen, i * 80, ROAD + 11, 60 - gone, 2.4, "#ece7de");
    }
  }

  function paintPlywood(pen, left, w) {
    fillShape(pen, "rgba(80, 66, 70, 0.22)", () => kit.polygon(pen, [left + 4, FEET - 4, left + w + 6, FEET - 4, left + w + 30, FEET + 38, left - 16, FEET + 38]));
    fillShape(pen, near("#dca866"), () => kit.polygon(pen, [left, FEET - 7, left + w, FEET - 7, left + w + 22, FEET + 34, left - 22, FEET + 34]));
    for (let i = 1; i < 4; i++) kit.line(pen, left + w * i / 4, FEET - 7, left - 22 + (w + 44) * i / 4, FEET + 34, 1.4, near("#b98a4e"));
    for (let i = 0; i < 60; i++) {                                        // chips of wood pressed together
      kit.box(pen, left + kit.hash(i, 64) * (w - 12), FEET - 4 + kit.hash(i, 65) * 34, 7, 2, i % 2 ? near("#eac48c") : near("#c8965a"));
    }
  }

  // Leaves up high, and spots of sun that fall through onto the road.
  function paintShadeTree(pen, x) {
    fillShape(pen, "rgba(74, 62, 84, 0.24)", function () {
      for (let i = 0; i < 9; i++) kit.oval(pen, x - 84 + i * 24, FEET + 6 + kit.hash(i, 66) * 16, 25, 7);
    });
    fillShape(pen, "#c9c2b8", function () {
      for (let i = 0; i < 16; i++) kit.oval(pen, x - 92 + i * 13.5, FEET + 2 + kit.hash(i, 67) * 22, 5, 1.8);
    });
    const bark = near("#7a5d47");
    fillShape(pen, bark, () => kit.polygon(pen, [x - 12, FEET + 3, x - 7, 92, x + 6, 92, x + 13, FEET + 3]));
    kit.line(pen, x, 140, x + 40, 84, 7, bark);
    kit.line(pen, x - 2, 126, x - 42, 82, 6, bark);
    paintLeaves(pen, x + 52, 70, 54, 38, near("#5f9a42"), 71);
    paintLeaves(pen, x - 48, 66, 54, 38, near("#689f48"), 72);
    paintLeaves(pen, x + 2, 48, 66, 44, near("#74ab4e"), 73);
  }

  // A pop-up tent: thin legs, a pointed cloth, and a straight edge all around.
  function paintTent(pen, x, cloth) {
    const front = cloth === "white" ? "#fdfcf6" : near("#3d404e"), side = cloth === "white" ? "#d6dbe0" : near("#2a2c39");
    const under = cloth === "white" ? "#bcc3cb" : near("#23242f");
    const eave = FEET - 80, peak = FEET - 118;
    for (const leg of [-70, 58, 74]) kit.box(pen, x + leg - 1.5, eave, 3, leg > 70 ? 74 : 80, near("#8b909c"));
    fillShape(pen, under, () => kit.polygon(pen, [x - 70, eave + 8, x + 76, eave + 4, x + 58, eave + 18, x - 52, eave + 18]));
    fillShape(pen, front, () => kit.polygon(pen, [x + 2, peak, x + 60, eave, x - 74, eave]));
    fillShape(pen, side, () => kit.polygon(pen, [x + 2, peak, x + 80, eave - 6, x + 60, eave]));
    fillShape(pen, front, () => kit.polygon(pen, [x - 74, eave - 0.5, x + 60, eave - 0.5, x + 60, eave + 12, x - 74, eave + 12]));
    fillShape(pen, side, () => kit.polygon(pen, [x + 60, eave - 0.5, x + 80, eave - 6.5, x + 80, eave + 5, x + 60, eave + 12]));
    kit.line(pen, x + 2, peak, x - 30, eave, 1, side);
  }

  function paintTentShade(pen, x) {
    fillShape(pen, "rgba(74, 62, 84, 0.24)", () => kit.polygon(pen, [x - 66, FEET - 12, x + 80, FEET - 12, x + 98, FEET + 8, x - 58, FEET + 8]));
  }

  function paintTable(pen, x, w, cloth) {
    kit.box(pen, x - w / 2, FEET - 29, w, 29, near(cloth));
    for (let i = 1; i < 6; i++) kit.box(pen, x - w / 2 + i * w / 6, FEET - 24, 1.5, 24, near(kit.darker(cloth, 0.14)));
    kit.box(pen, x - w / 2 - 2, FEET - 31, w + 4, 4, near(kit.lighter(cloth, 0.4)));
  }

  // Three white crystal bowls that hum, and a big round gong.
  function paintBowls(pen, x) {
    kit.box(pen, x - 58, FEET - 3, 112, 7, near("#c58f6a"));
    kit.line(pen, x + 14, FEET, x + 14, FEET - 60, 3, near("#4a4450"));
    kit.line(pen, x + 58, FEET, x + 58, FEET - 60, 3, near("#4a4450"));
    kit.line(pen, x + 14, FEET - 60, x + 58, FEET - 60, 3, near("#4a4450"));
    for (const [size, color] of [[21, "#8a6234"], [18.5, "#c5924a"], [11, "#e0b468"], [4, "#8a6234"]]) {
      fillShape(pen, near(color), () => kit.circle(pen, x + 36, FEET - 34, size));
    }
    for (const [dx, size] of [[-45, 11], [-20, 13.5], [6, 11]]) {
      fillShape(pen, "#fffdf6", () => kit.roundBox(pen, x + dx - size, FEET - size * 1.5, size * 2, size * 1.5, size * 0.5));
      fillShape(pen, "#d9dde4", () => { kit.oval(pen, x + dx, FEET - size * 1.5, size, 3); kit.box(pen, x + dx + size * 0.4, FEET - size * 1.3, size * 0.5, size, "#e6e8ee"); });
    }
  }

  function paintMassage(pen, x) {
    People.draw(pen, People.make(812, "yoga"), "rest", x - 4, FEET - 28, 0, { size: 0.6, air: "#e6e2da", howMuchAir: 0.3 });
    for (const dx of [-32, 32]) kit.line(pen, x + dx, FEET - 26, x + dx * 0.7, FEET, 3, near("#6b5a52"));
    fillShape(pen, near("#34343f"), () => kit.roundBox(pen, x - 44, FEET - 31, 88, 8, 4));
  }

  // Strings of beads hanging from a rack.
  function paintBracelets(pen, x) {
    paintTable(pen, x, 116, "#fbf6ea");
    const beads = ["#e4572e", "#17a398", "#f2b134", "#7a4fb0", "#d9567a", "#3b7fc4", "#2f2a3a"];
    for (let i = 0; i < 13; i++) {
      const bx = x - 42 + i * 7, top = FEET - 68 + i * 0.5, long = 24 + kit.hash(i, 68) * 7;
      kit.box(pen, bx, top, 3, long, near(beads[(i * 3) % 7]));
      for (let k = 0; k < 3; k++) fillShape(pen, near(beads[(i * 3 + k + 2) % 7]), () => kit.circle(pen, bx + 1.5, top + 7 + k * 8, 2.4));
    }
    kit.line(pen, x - 48, FEET - 70, x + 50, FEET - 63, 3.4, near("#c79a63"));
    for (const [dx, up] of [[-48, 70], [50, 63]]) kit.line(pen, x + dx, FEET - up, x + dx, FEET - 30, 3, near("#c79a63"));
  }

  // Little amber bottles on wooden steps, and a plant.
  function paintBottles(pen, x) {
    paintTable(pen, x, 112, "#4c9a94");
    for (let row = 0; row < 3; row++) {
      const y = FEET - 32 - row * 13, half = 40 - row * 5;
      kit.box(pen, x - half - 4, y, half * 2 - 14, 3.5, near("#c98f52"));
      for (let i = 0; i < 6 - row; i++) {
        const bx = x - half + i * 11;
        kit.box(pen, bx, y - 8, 6, 8, near(i % 3 === 2 ? "#f0ad4e" : "#b8701f"));
        kit.box(pen, bx + 1.6, y - 11, 2.8, 3, "#fffaf0");
        kit.box(pen, bx, y - 6, 6, 3, near("#fff0d4"));
      }
    }
    kit.box(pen, x + 34, FEET - 41, 13, 11, near("#d9806a"));
    for (const lean of [-0.7, -0.25, 0.25, 0.7]) kit.line(pen, x + 40, FEET - 41, x + 40 + lean * 15, FEET - 57 + Math.abs(lean) * 6, 3.4, near("#4f8f52"));
  }

  // Everybody who made the party, behind a banner with pink and green checks. No words on it.
  function paintBannerTable(pen, x) {
    crowd(pen, x - 84, x + 86, FEET - 6, 0.62, ["stand", "cheer", "stand", "clap"], 5, 0);
    kit.box(pen, x - 82, FEET - 32, 164, 32, near("#f4efe6"));
    const left = x - 62, top = FEET - 38, w = 124, h = 40, checks = ["#e8488c", "#36b39c", "#f7a7c4", "#f28a5a", "#2f8f7c"];
    kit.box(pen, left, top, w, h, near("#d5e27d"));
    for (let i = 0; i < 16; i++) {
      for (const y of [top, top + h - 7]) kit.box(pen, left + i * w / 16, y, w / 16 + 0.5, 7, near(checks[(i * 2 + (y > top ? 1 : 0)) % 5]));
      if (i < 4) for (const bx of [left, left + w - 8]) kit.box(pen, bx, top + 7 + i * 6.5, 8, 6.8, near(checks[(i * 3 + 1) % 5]));
    }
    fillShape(pen, near("#e8488c"), () => kit.star(pen, x - 36, top + h / 2, 4, 11, 5.5, Math.PI / 4));
    fillShape(pen, near("#4f9f4a"), () => { for (let i = 0; i < 5; i++) kit.circle(pen, x - 12 + i * 12, top + h / 2, i % 2 ? 3.4 : 4.6); });
  }

  function paintPinkBall(pen, x, y) {
    fillShape(pen, "rgba(74, 62, 84, 0.2)", () => kit.oval(pen, x + 4, y, 8, 2));
    fillShape(pen, near("#ee5f9c"), () => kit.circle(pen, x, y - 6, 6.5));
    fillShape(pen, near("#ffb3d1"), () => kit.circle(pen, x - 2, y - 8.5, 2));
  }

  // Art draws the pictures for most worlds. Our sky changes color, and it must stay behind
  // the clouds, so we draw clouds, apartments and wall ourselves and give Art empty ones.
  let pictures = null;

  function buildLayers() {
    const layers = {
      clouds: kit.makeStrip(0, 1, 0, null, () => {}), far: kit.makeStrip(0, 1, 0, null, () => {}), middle: kit.makeStrip(0, 1, 0, null, () => {}),
      ourClouds: kit.makeStrip(0, 180, 0.03, null, paintClouds),
      ourFar: kit.makeStrip(FAR_TOP, 210, FAR_SPEED, air("#a5b98a", 0.4), paintFarBlocks),
      ourWall: kit.makeStrip(WALL_LAYER, 260, 0.2, "#b9b2aa", paintWallStreet),
      near: kit.makeStrip(NEAR_TOP, 340, NEAR_SPEED, "#b7b0a9", paintParty)
    };
    // A WeakRef lets the computer throw these big pictures away after you leave the party.
    pictures = window.WeakRef ? new WeakRef(layers) : { deref: () => layers };
    return layers;
  }

  // Stamps one long picture next to itself until the screen is full.
  function drawPicture(ctx, strip, view, drift) {
    const y = strip.top + kit.layerY(view, strip.speed), end = y + strip.height;
    const shift = view.x * strip.speed + drift;
    for (let x = -(((shift % 1600) + 1600) % 1600); x < view.w; x += 1600) ctx.drawImage(strip.canvas, x, y, 1604, strip.height);
    if (strip.below && end < view.h) kit.box(ctx, 0, end - 1, view.w, view.h - end + 2, strip.below);
  }


  // ---------- the parts of the background that move ----------

  function liveBack(ctx, view, t) {
    readTheClock(view);
    drawSkyNow(ctx, view);
    const { ourClouds, ourFar, ourWall } = pictures.deref();
    drawPicture(ctx, ourClouds, view, t * 4);
    drawPicture(ctx, ourFar, view, 0);
    drawPicture(ctx, ourWall, view, 0);
    drawLightPoles(ctx, view);
  }

  // The noon sky is always there. The other skies fade in on top of it.
  const SKIES = {
    sunrise: ["#7fb0dc", "#d9bccb", "#ffc08f", "#ffdf9c"],
    late: ["#6a9fd6", "#dfb3ac", "#ffb067", "#ffd98c"],
    evening: ["#2a2466", "#63419a", "#cf5f97", "#ff9d78"]
  };

  function drawSkyNow(ctx, view) {
    for (const name in SKIES) {
      if (day[name] < 0.01) continue;
      ctx.save();
      ctx.globalAlpha *= day[name];
      ctx.fillStyle = kit.gradient(ctx, "sweatfest-sky-" + name, 0, 0, 0, 230, SKIES[name]);
      ctx.fillRect(0, 0, view.w, 330);
      ctx.restore();
    }
    const sun = whereIsTheSun(view), low = Math.max(day.sunrise, day.late);
    if (sun.y > 330) return;
    kit.glow(ctx, sun.x, sun.y, 170 + low * 90, "255, 236, 170", 0.6 + low * 0.35);
    fillShape(ctx, "#fffbe4", () => kit.circle(ctx, sun.x, sun.y, 34 + low * 8));
  }

  function liveFront(ctx, view, t) {
    drawLongShadows(ctx, view);
    drawTimeOfDay(ctx, view);
    drawStage(ctx, view, t);
    if (day.evening > 0) drawEveningWindows(ctx, view);
    drawStringLights(ctx, view, t);
    if (day.evening > 0.3) drawConfetti(ctx, view, t);
  }

  // Early and late the sun is low, so shadows are long. At noon they are short.
  // One picture of shadows does it all: we lean it and stretch it.
  let shadowShapes = null;

  function makeShadows() {
    shadowShapes = new Path2D();
    const put = (x, w) => shadowShapes.rect(x - w / 2, 0, w, 34);
    for (let i = 0; i < 8; i++) put(36 + i * 24, 9);
    for (let i = 0; i < 6; i++) put(232 + i * 28, 10);
    for (const [x] of TENTS) { put(x - 70, 4); put(x, 96); put(x + 60, 4); }
    for (const x of [600, 664, 730, 1010, 1420, 1500, 1580]) put(x, 16);
  }

  function drawLongShadows(ctx, view) {
    if (!shadowShapes) makeShadows();
    const low = Math.min(1, day.sunrise + day.golden + day.evening * 0.4);
    const lean = (0.5 - day.part) * 2 * 4.4, y = NEAR_TOP + FEET + kit.layerY(view, NEAR_SPEED);
    ctx.fillStyle = "#4b3a5c";
    kit.eachTile(view, NEAR_SPEED, 1600, function (i, x) {
      ctx.save();
      ctx.globalAlpha *= 0.14 + low * 0.2;
      ctx.transform(1, 0, lean * (0.3 + low * 0.7), 0.25 + low * 0.75, x, y);
      ctx.fill(shadowShapes);
      ctx.restore();
    });
  }

  // Two see-through colors over everything, from the top of the screen to the bottom.
  // "shade" makes things darker, like sunglasses. "light" is warm air in front of the far things.
  const TIMES = {
    sunrise: { shade: ["#ffffff", "#fff0dc", "#f0c3a2", "#d3a093", "#c39a92"], glow: "255, 214, 140",
               light: ["rgba(255, 190, 120, 0)", "rgba(255, 190, 110, 0.24)", "rgba(255, 180, 100, 0.08)", "rgba(255, 180, 110, 0)"] },
    golden:  { shade: ["#fff6ea", "#ffdcb4", "#f3b583", "#d99474", "#c08488"], glow: "255, 190, 100",
               light: ["rgba(255, 160, 80, 0)", "rgba(255, 160, 74, 0.3)", "rgba(255, 150, 80, 0.1)", "rgba(255, 160, 90, 0)"] },
    evening: { shade: ["#8f7fd0", "#a878bc", "#8f6cb4", "#7560a8", "#6a5aa2"], glow: null,
               light: ["rgba(52, 40, 120, 0.2)", "rgba(180, 80, 150, 0.2)", "rgba(110, 60, 140, 0.18)", "rgba(60, 40, 110, 0.1)"] }
  };

  function drawTimeOfDay(ctx, view) {
    const sun = whereIsTheSun(view);
    for (const name in TIMES) {
      const now = TIMES[name], strength = day[name];
      if (strength < 0.01) continue;
      wash(ctx, view, name + "-shade", strength, now.shade, "multiply");
      wash(ctx, view, name + "-light", strength, now.light, "source-over");
      if (now.glow) kit.glow(ctx, sun.x, sun.y, 300, now.glow, 0.6 * strength);     // it shines around the edges of things
    }
  }

  function wash(ctx, view, name, strength, paints, how) {
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.globalCompositeOperation = how;
    ctx.fillStyle = kit.gradient(ctx, "sweatfest-" + name, 0, 0, 0, view.h, paints);
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }

  function drawEveningWindows(ctx, view) {
    const y = FAR_TOP + kit.layerY(view, FAR_SPEED);
    ctx.save();
    keepOffTheTree(ctx, view);
    ctx.fillStyle = "#ffd98a";
    kit.eachTile(view, FAR_SPEED, 1600, function (i, x) {
      ctx.save();
      ctx.globalAlpha *= day.evening * 0.85;
      ctx.translate(x, y);
      ctx.fill(eveningWindows);
      ctx.restore();
    });
    ctx.restore();
    kit.eachTile(view, NEAR_SPEED, 1600, function (i, x) {          // a lamp in every tent
      for (const tent of TENTS) {
        const tx = x + tent[0], ty = NEAR_TOP + FEET - 52 + kit.layerY(view, NEAR_SPEED);
        if (tx > -120 && tx < view.w + 120) kit.glow(ctx, tx, ty, 105, "255, 196, 110", 0.95 * day.evening);
      }
    });
  }

  // The big tree stands in front of the apartments, so no windows may shine there.
  function keepOffTheTree(ctx, view) {
    ctx.beginPath();
    ctx.rect(0, 0, view.w, view.h);
    kit.eachTile(view, NEAR_SPEED, 1600, (i, x) => kit.oval(ctx, x + TREE_X, NEAR_TOP + 56 + kit.layerY(view, NEAR_SPEED), 104, 62));
    ctx.clip("evenodd");
  }

  // ---------- string lights from pole to pole ----------

  const POLE_GAP = 330, POLE_SPEED = 0.32;
  const poleTop = (view, i) => 104 + kit.hash(i, 41) * 26 + kit.layerY(view, POLE_SPEED);

  function drawLightPoles(ctx, view) {
    kit.eachTile(view, POLE_SPEED, POLE_GAP, function (i, x) {
      const top = poleTop(view, i);
      kit.box(ctx, x - 2.5, top - 26, 5, 260, "#7d9388");
      kit.box(ctx, x - 2, top - 26, 34, 3, "#7d9388");
      kit.box(ctx, x + 22, top - 25, 14, 5, "#dfe6e2");
    });
  }

  function drawStringLights(ctx, view, t) {
    const lit = Math.max(day.evening, day.golden * 0.5);
    kit.eachTile(view, POLE_SPEED, POLE_GAP, function (i, x) {
      if (x > view.w + 40 || x < -POLE_GAP - 40) return;                  // nobody can see this one
      const y1 = poleTop(view, i), y2 = poleTop(view, i + 1), middle = (y1 + y2) / 2 + 62;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + POLE_GAP / 2, middle, x + POLE_GAP, y2);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#54505f";
      ctx.stroke();
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const u = (k + 0.5) / 8, bx = x + POLE_GAP * u;
        const by = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * middle + u * u * y2 + 4;
        if (lit > 0.05) kit.glow(ctx, bx, by, 21, "255, 206, 120", lit * (0.75 + 0.25 * Math.sin(t * 2 + k + i)));
        kit.circle(ctx, bx, by, 3.6);
      }
      ctx.fillStyle = lit > 0.3 ? "#fff0be" : "#f6efdc";
      ctx.fill();
      if (day.evening > 0) kit.glow(ctx, x + 29, y1 - 20, 50, "255, 224, 170", day.evening * 0.8);
    });
  }

  // ---------- the DJ stage: it waits near the end of the street ----------

  const STAGE_X = 4650;

  function drawStage(ctx, view, t) {
    const x = STAGE_X - view.x * NEAR_SPEED, floor = NEAR_TOP + FEET + 4 + kit.layerY(view, NEAR_SPEED);
    if (x < -220 || x > view.w + 220) return;
    ctx.save();
    ctx.translate(x, floor);
    for (const dx of [-122, 118]) kit.box(ctx, dx, -128, 4, 112, "#6d6880");
    kit.box(ctx, -112, -110, 224, 84, "#5b4b78");                        // the dark back cloth
    drawStageLight(ctx, t);
    drawDJ(ctx, t);
    for (const dx of [-98, 98]) drawTallSpeaker(ctx, dx, t);
    fillShape(ctx, "#4a4560", () => kit.polygon(ctx, [0, -166, 134, -124, -134, -124]));   // the black tent
    fillShape(ctx, "#38334d", () => kit.polygon(ctx, [0, -166, 134, -124, 40, -124]));
    kit.box(ctx, -134, -125, 268, 13, "#3e3954");
    kit.box(ctx, -140, -28, 280, 6, "#c08f96");                          // the flat stage
    kit.box(ctx, -136, -22, 272, 22, "#4b4060");
    for (let i = -3; i <= 3; i++) kit.box(ctx, i * 38 - 1, -22, 2, 22, "#5f5376");
    ctx.restore();
  }

  // Warm lamps under the roof, and light on the back cloth. Brighter when it gets dark.
  function drawStageLight(ctx, t) {
    const bright = 0.35 + day.evening * 0.65;
    kit.glow(ctx, 0, -64, 120, "255, 150, 170", bright * 0.8);
    [-66, -22, 22, 66].forEach(function (x, i) {
      ctx.save();
      ctx.globalAlpha *= bright * (0.2 + 0.1 * Math.sin(t * 2.4 + i * 2));
      fillShape(ctx, i % 2 ? "#ffd98a" : "#ff9fc4", () => kit.polygon(ctx, [x - 3, -112, x + 3, -112, x + 26, -28, x - 26, -28]));
      ctx.restore();
      kit.glow(ctx, x, -108, 16, "255, 220, 150", bright);
    });
  }

  const dj = {};

  function drawDJ(ctx, t) {
    dj.who = dj.who || People.make(41, "yoga");
    People.draw(ctx, dj.who, "dance", 0, -28, t, { size: 0.78, air: "#8d8798", howMuchAir: 0.15 });
    kit.box(ctx, -38, -58, 76, 30, "#33313d");
    kit.box(ctx, -40, -60, 80, 4, "#8a8798");
    for (const dx of [-22, 22]) fillShape(ctx, "#c9c5d3", () => kit.oval(ctx, dx, -61, 12, 3));
  }

  function drawTallSpeaker(ctx, x, t) {
    const thump = 1 + 0.08 * Math.max(0, Math.sin(t * 7));
    kit.box(ctx, x - 2, -56, 4, 28, "#6b6d7a");
    kit.box(ctx, x - 14, -104, 28, 50, "#2f2d39");
    fillShape(ctx, "#6d6a7a", () => { kit.circle(ctx, x, -72, 10 * thump); kit.circle(ctx, x, -93, 5); });
  }

  const PAPER = ["#f58fae", "#ffc27a", "#8ccbc2", "#ffe09a", "#b79ad0"];

  function drawConfetti(ctx, view, t) {
    ctx.save();
    kit.eachTile(view, 0.5, 260, function (i, x) {
      if (x > view.w || x < -280) return;
      for (let k = 0; k < 3; k++) {
        const seed = i * 3 + k;
        const fall = (t * 0.07 + kit.hash(seed, 61)) % 1;
        const px = x + kit.hash(seed, 62) * 260 + Math.sin(t * 1.4 + seed) * 12;
        ctx.globalAlpha = 0.7 * (1 - fall) * day.evening;
        kit.box(ctx, px, fall * 300 - 8, 3 + 4 * Math.abs(Math.sin(t * 3 + seed)), 4, PAPER[(seed % 5 + 5) % 5]);
      }
    });
    ctx.restore();
  }


  // ==========================================================
  //  NEW LOOKS FOR OLD THINGS
  // ==========================================================

  // A line with many corners and an ink edge. Good for metal frames.
  function inkedPath(ctx, points, width, color) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.lineWidth = width + 3.4;
    ctx.strokeStyle = colors.ink;
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawBulb(ctx, x, y, size, lit, color) {
    if (lit) kit.glow(ctx, x, y, size * 4, "255, 214, 120", 0.6);
    kit.inked(ctx, () => kit.circle(ctx, x, y, size), lit ? kit.lighter(color, 0.35) : kit.darker(color, 0.35), 1.6, colors.ink);
  }

  // The platform is a stage riser: a deck with little lights on a metal frame.
  function drawRiser(ctx, p, theme, t) {
    const w = p.w;
    kit.begin(ctx, p.x, p.y);
    const zigzag = [];
    const steps = Math.max(4, Math.round(w / 14));
    for (let i = 0; i <= steps; i++) zigzag.push(8 + (w - 16) * i / steps, i % 2 === 0 ? 12 : 23);
    inkedPath(ctx, zigzag, 1.8, SILVER);
    inkedPath(ctx, [7, 24, w - 7, 24], 2.6, SILVER);
    kit.toy(ctx, () => kit.roundBox(ctx, 0, 0, w, 14, 4), p.moving ? PINK : VIOLET, 3, colors.ink, function () {
      kit.box(ctx, 0, 10, w, 5, kit.SHADOW);
      kit.box(ctx, 0, 1, w, 3, GOLD);
    });
    if (p.moving) drawRiserWheels(ctx, w, t);
    const bulbs = Math.max(2, Math.round(w / 20));
    for (let i = 0; i < bulbs; i++) {
      drawBulb(ctx, w * (i + 0.5) / bulbs, 8.5, 2.6, Math.floor(t * 3 + i) % 2 === 0, p.moving ? CREAM : GOLD);
    }
    ctx.restore();
  }

  // Wheels say: this one moves!
  function drawRiserWheels(ctx, w, t) {
    for (const x of [14, w - 14]) {
      kit.inked(ctx, () => kit.circle(ctx, x, 26, 7), TEAL, 2.6, colors.ink);
      const turn = t * 4;
      kit.line(ctx, x - Math.cos(turn) * 4, 26 - Math.sin(turn) * 4, x + Math.cos(turn) * 4, 26 + Math.sin(turn) * 4, 2, CREAM);
    }
  }

  // The spring is a short, round conga drum. The skin dents when you land.
  function drawConga(ctx, s, t) {
    const press = Math.max(0, Math.min(1, s.squash || 0));
    const top = -21 + press * 11;
    const belly = 33 + press * 4;
    kit.begin(ctx, s.x, s.y);
    kit.toy(ctx, function () {
      ctx.moveTo(-27, top);
      ctx.quadraticCurveTo(-belly - 4, top * 0.4, -23, 0);
      ctx.lineTo(23, 0);
      ctx.quadraticCurveTo(belly + 4, top * 0.4, 27, top);
      ctx.closePath();
    }, CORAL, 3, colors.ink, function () {
      for (let i = -2; i <= 2; i++) kit.box(ctx, i * 11 - 3, -30, 6, 32, i % 2 === 0 ? "#e85f45" : "#ff9a70");
      kit.box(ctx, -40, top * 0.36 - 2, 80, 4.5, GOLD);
      kit.box(ctx, 13, -30, 30, 32, kit.SHADOW);
      kit.box(ctx, -40, -3, 80, 4, kit.SHADOW);
    });
    for (const x of [-19, 0, 19]) kit.inkedLine(ctx, x, top + 3, x, top + 9, 2.2, SILVER);
    kit.toy(ctx, () => kit.oval(ctx, 0, top, 29, 6.5 - press * 1.5), "#fff1d2", 3, colors.ink, function () {
      kit.roundShadow(ctx, -4, top - 2, 28, 6.5);
      ctx.beginPath();
      kit.oval(ctx, 0, top + press * 2, 11, 2.6);
      ctx.fillStyle = TEAL;
      ctx.fill();
    });
    ctx.restore();
  }

  // The crate is a vendor box with an orange slice on the label.
  const BOX_PAINT = ["#ff9a4d", "#f2679f", "#3fc4b4"];

  function drawVendorBox(ctx, b) {
    const w = b.w || 44, h = b.h || 44;
    const paint = BOX_PAINT[Math.abs(Math.round(b.x / 44 + b.y / 44)) % 3];
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, () => kit.roundBox(ctx, 1, 1, w - 2, h - 2, 4), kit.darker(paint, 0.55), 3, colors.ink, function () {
      for (let i = 0; i < 3; i++) {
        const y = 2 + i * (h - 3) / 3;
        kit.box(ctx, 0, y, w, h / 3 - 3.5, paint);
        kit.box(ctx, 0, y, w, 2.2, kit.lighter(paint, 0.45));
      }
      kit.box(ctx, 1, 0, 7, h, kit.lighter(paint, 0.18));
      kit.box(ctx, w - 8, 0, 7, h, kit.darker(paint, 0.2));
      drawOrangeSlice(ctx, w / 2, h / 2 + 1);
      kit.box(ctx, w * 0.78, 0, w * 0.22, h, "rgba(43, 18, 48, 0.14)");
    });
    for (const x of [5, w - 5]) { kit.rivet(ctx, x, 7, 1.7); kit.rivet(ctx, x, h - 7, 1.7); }
    ctx.restore();
  }

  function drawOrangeSlice(ctx, x, y) {
    ctx.beginPath();
    kit.circle(ctx, x, y, 13);
    ctx.fillStyle = CREAM;
    ctx.fill();
    ctx.beginPath();
    kit.circle(ctx, x, y, 9.5);
    ctx.fillStyle = "#ff8a2e";
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const turn = i * Math.PI / 3 + 0.3;
      kit.line(ctx, x - Math.cos(turn) * 8, y - Math.sin(turn) * 8, x + Math.cos(turn) * 8, y + Math.sin(turn) * 8, 1.8, CREAM);
    }
  }

  // The hidden treasure is a rolled mat with three stripes.
  const MATS = [
    { mat: "#f0388c", stripe: "#ff9a3c" },
    { mat: "#ff8b2e", stripe: "#f0388c" },
    { mat: "#ff5f6d", stripe: "#ffd166" }
  ];

  function drawRolledMat(ctx, m, t) {
    const which = Math.abs(m.i || 0) % 3;
    const look = MATS[which];
    kit.begin(ctx, m.x, m.y + Math.sin(t * 2.2 + which) * 2.5);
    ctx.save();
    ctx.rotate(-0.3 + Math.sin(t * 1.6 + which) * 0.05);
    kit.toy(ctx, () => kit.roundBox(ctx, -20, -11, 35, 22, 6), look.mat, 3, colors.ink, function () {
      for (let i = 0; i < 3; i++) kit.box(ctx, -14 + i * 8, -12, 4.4, 24, look.stripe);
      kit.box(ctx, -22, 4, 40, 8, kit.SHADOW);
      kit.box(ctx, -22, -8.5, 40, 2.6, kit.SHINE);
    });
    // the end of the roll, with the mat curling round and round
    kit.inked(ctx, () => kit.oval(ctx, 14, 0, 6, 11), kit.lighter(look.mat, 0.3), 3, colors.ink);
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const size = 1 - i / 24;
      const px = 14 + Math.cos(i * 0.6) * 4.2 * size, py = Math.sin(i * 0.6) * 8.4 * size;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = kit.darker(look.mat, 0.4);
    ctx.stroke();
    ctx.restore();
    drawTwinkles(ctx, t);
    ctx.restore();
  }

  function drawTwinkles(ctx, t) {
    ctx.fillStyle = "#fffbe0";
    for (let i = 0; i < 3; i++) {
      const turn = t * 0.8 + i * kit.TAU / 3;
      const size = 3.4 + 2.2 * Math.sin(t * 4 + i * 2);
      ctx.beginPath();
      kit.star(ctx, Math.cos(turn) * 26, Math.sin(turn) * 23, 4, size, size * 0.3, 0);
      ctx.fill();
    }
  }

  // The goal: a brass bell hanging from a stage frame full of lights.
  function drawStageBell(ctx, b, t) {
    const ring = Math.max(0, Math.min(1, b.ring || 0));
    kit.begin(ctx, b.x, b.y);
    drawFramePost(ctx, -66);
    drawFramePost(ctx, 66);
    drawFrameTop(ctx);
    drawStageLamp(ctx, -38, 0.35, PINK, ring);
    drawStageLamp(ctx, 38, -0.35, TEAL, ring);
    for (let i = 0; i < 9; i++) {
      drawBulb(ctx, -72 + i * 18, -186, 3.6, ring > 0 || Math.floor(t * 2.5 + i) % 3 === 0, PARTY[i % 4]);
    }
    ctx.save();
    ctx.translate(0, -160);
    ctx.rotate(Math.sin(t * 11) * 0.42 * ring + Math.sin(t * 1.3) * 0.02);
    drawBrassBell(ctx);
    ctx.restore();
    if (ring > 0.02) drawBellWaves(ctx, t, ring);
    ctx.restore();
  }

  function drawFramePost(ctx, x) {
    const zigzag = [];
    for (let i = 0; i <= 10; i++) zigzag.push(x + (i % 2 === 0 ? -6 : 6), -160 + i * 15);
    inkedPath(ctx, zigzag, 1.8, SILVER);
    inkedPath(ctx, [x - 8, -170, x - 8, -8], 3.2, "#e4dff0");
    inkedPath(ctx, [x + 8, -170, x + 8, -8], 3.2, "#a79fbd");
    kit.toy(ctx, () => kit.roundBox(ctx, x - 18, -11, 36, 11, 4), VIOLET, 3, colors.ink, function () {
      kit.box(ctx, x + 4, -12, 16, 13, kit.SHADOW);
      kit.box(ctx, x - 17, -10, 34, 2.4, GOLD);
    });
  }

  function drawFrameTop(ctx) {
    const zigzag = [];
    for (let i = 0; i <= 12; i++) zigzag.push(-78 + i * 13, i % 2 === 0 ? -178 : -163);
    inkedPath(ctx, zigzag, 1.8, SILVER);
    inkedPath(ctx, [-82, -180, 82, -180], 3.2, "#e4dff0");
    inkedPath(ctx, [-82, -162, 82, -162], 3.2, "#a79fbd");
  }

  // A round stage lamp with a soft beam. lean tilts it.
  function drawStageLamp(ctx, x, lean, color, ring) {
    ctx.save();
    ctx.translate(x, -158);
    ctx.rotate(lean);
    ctx.save();
    ctx.globalAlpha *= 0.2 + ring * 0.25;
    ctx.beginPath();
    kit.polygon(ctx, [-6, 18, 6, 18, 26, 130, -26, 130]);
    ctx.fillStyle = kit.lighter(color, 0.5);
    ctx.fill();
    ctx.restore();
    kit.inkedLine(ctx, 0, -2, 0, 5, 2.4, SILVER);
    kit.toy(ctx, () => kit.roundBox(ctx, -8, 3, 16, 17, 4), color, 2.6, colors.ink, function () {
      kit.box(ctx, 2, 2, 8, 20, kit.SHADOW);
      kit.box(ctx, -9, 16, 18, 5, CREAM);
    });
    ctx.restore();
  }

  function drawBrassBell(ctx) {
    kit.inkedLine(ctx, 0, -2, 0, 14, 4, "#e29b25");
    kit.inked(ctx, () => kit.circle(ctx, 0, 79, 7), "#a96a26", 3, colors.ink);
    kit.toy(ctx, function () {
      ctx.moveTo(-12, 13);
      ctx.bezierCurveTo(-30, 20, -22, 52, -38, 70);
      ctx.lineTo(38, 70);
      ctx.bezierCurveTo(22, 52, 30, 20, 12, 13);
      ctx.closePath();
    }, "#ffc23c", 3, colors.ink, function () {
      ctx.beginPath();
      kit.polygon(ctx, [9, 8, 13, 40, 18, 74, 44, 74, 44, 8]);
      ctx.fillStyle = "#d98f1f";
      ctx.fill();
      kit.box(ctx, -40, 52, 80, 3.4, "#b06f22");
      kit.line(ctx, -15, 24, -21, 48, 4, "#fff0ac");
      ctx.beginPath();
      kit.star(ctx, 0, 36, 8, 9, 5, 0);
      ctx.fillStyle = "#b06f22";
      ctx.fill();
    });
    kit.toy(ctx, () => kit.roundBox(ctx, -42, 66, 84, 9, 4.5), GOLD, 3, colors.ink, function () {
      kit.box(ctx, 16, 64, 40, 14, "#d98f1f");
      kit.box(ctx, -38, 67.5, 48, 2, "#fff6c9");
    });
  }

  function drawBellWaves(ctx, t, ring) {
    ctx.save();
    ctx.globalAlpha *= ring;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const size = 56 + ((t * 1.6 + i / 3) % 1) * 60;
      ctx.strokeStyle = PARTY[i];
      for (const middle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, -108, size, middle - 0.6, middle + 0.6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  Art.addTheme("sweatfest", colors, buildLayers, { back: liveBack, front: liveFront }, {
    platform: drawRiser, spring: drawConga, crate: drawVendorBox, marble: drawRolledMat, bell: drawStageBell
  });


  // ==========================================================
  //  THE BEAT PAD
  //  Land on it or jump from it and it throws you up.
  //  Do it right when it glows and you fly much higher!
  // ==========================================================

  // The beat of the song: seconds since the last glow, and seconds between glows.
  function beatNow(world) {
    return Sound.beat() || { since: world.time % PULSE, every: PULSE };
  }

  // Seconds to the nearest glow. 0 means it is glowing right now.
  function awayFromBeat(world) {
    const { since, every } = beatNow(world);
    return Math.min(since, every - since);
  }

  GADGETS.beatPad = {
    layer: "front",

    update(world, g, h, dt) {
      const { since, every } = beatNow(world);
      g.glow = Math.pow(1 - awayFromBeat(world) / (every / 2), 3);
      g.untilBeat = 1 - since / every;
      g.squash = Math.max(0, (g.squash || 0) - dt * 4);

      const onPad = Math.abs(h.x - g.x) < 52 && h.y > g.y - 20 && h.y < g.y + 14;
      const landed = h.onGround && g.heroWasUp;
      const jumped = !h.onGround && !g.heroWasUp && h.vy < -200;
      g.heroWasUp = !h.onGround;
      if (onPad && (landed || jumped) && !world.won) throwHero(world, g, h);
    },

    draw(ctx, g, t) { drawBeatPad(ctx, g, t); }
  };

  function throwHero(world, g, h) {
    const perfect = awayFromBeat(world) < ON_THE_BEAT;
    if (h.onGround) h.vx = h.speed;
    leaveGround(h);
    h.spinning = h.drilling = false;
    h.airTime = 1;
    h.y = g.y - 16;
    h.vy = perfect ? -PAD_BIG_JUMP : -PAD_JUMP;
    h.jumpsLeft = TWEAKS.jumpsInAir;
    g.squash = 1;
    g.heroWasUp = true;
    Sound.play("boing");
    puff(world, g.x, g.y, 6, 0);
    if (perfect) celebrate(world, g);
  }

  function celebrate(world, g) {
    Sound.play("horn");
    burst(world, g.x, g.y - 20, 36, PARTY);
    say(world, g.x, g.y - 90, "On the beat!");
  }

  function drawBeatPad(ctx, g, t) {
    const glow = g.glow || 0, press = g.squash || 0;
    const top = -9 + press * 5;
    kit.begin(ctx, g.x, g.y);
    kit.glow(ctx, 0, top - 6, 60 + glow * 44, "255, 209, 102", 0.15 + glow * 0.75);
    drawClosingRing(ctx, top, g.untilBeat === undefined ? 1 : g.untilBeat);

    // the side of the pad, with lights all around
    kit.toy(ctx, function () {
      ctx.moveTo(-50, top);
      ctx.lineTo(-50, 2);
      ctx.bezierCurveTo(-46, 15, 46, 15, 50, 2);
      ctx.lineTo(50, top);
      ctx.closePath();
    }, VIOLET, 3, colors.ink, function () {
      kit.box(ctx, 18, -12, 40, 30, kit.SHADOW);
    });
    for (let i = -3; i <= 3; i++) {
      drawBulb(ctx, i * 14, 7.5 - Math.abs(i) * 0.9 + press * 1.5, 2.8, glow > 0.4 || (i + Math.floor(t * 4)) % 3 === 0, GOLD);
    }

    // the top: rings of color, brighter when it glows
    kit.toy(ctx, () => kit.oval(ctx, 0, top, 50, 10), PINK, 3, colors.ink, function () {
      paintPadRing(ctx, top, 37, CORAL);
      paintPadRing(ctx, top, 24, GOLD);
      paintPadRing(ctx, top, 11, CREAM);
      kit.roundShadow(ctx, -7, top - 3, 50, 10);
      ctx.globalAlpha *= glow * 0.7;
      kit.box(ctx, -52, top - 12, 104, 24, "#fff6cf");
    });
    ctx.restore();
  }

  function paintPadRing(ctx, y, wide, color) {
    ctx.beginPath();
    kit.oval(ctx, 0, y, wide, wide * 0.2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // A light ring that shrinks onto the pad. When it arrives, jump!
  function drawClosingRing(ctx, y, untilBeat) {
    ctx.save();
    ctx.globalAlpha *= 0.85 * (1 - untilBeat);
    ctx.beginPath();
    ctx.ellipse(0, y - untilBeat * 34, 50 + untilBeat * 16, 10 + untilBeat * 4, 0, 0, kit.TAU);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fff0b8";
    ctx.stroke();
    ctx.restore();
  }


  // ==========================================================
  //  THE ROAD
  //  A curb you run on, then asphalt with worn white and yellow lines
  //  and chalk drawings. It is only paint. It is a gadget so it can
  //  sit on the ground.
  // ==========================================================

  GADGETS.streetPaint = {
    layer: "front",
    update(world, g) { if (!g.road) measureRoad(world, g); },
    draw(ctx, g) { if (g.road) drawStreetPaint(ctx, g); }
  };

  // Remember the shape of the road here, so the paint follows the hills.
  function measureRoad(world, g) {
    g.road = [];
    const pieces = Math.ceil((g.to - g.from) / 16);
    for (let i = 0; i <= pieces; i++) {
      const x = g.from + (g.to - g.from) * i / pieces;
      g.road.push(x, groundAt(world, Math.min(x, g.to - 0.01)));
    }
    g.tilt = Math.atan(slopeAt(world, g.x));
    g.stones = new Path2D();                               // tiny stones in the asphalt
    for (let i = 0; i < 26; i++) {
      const x = g.from + 4 + kit.hash(i, Math.round(g.from)) * (g.to - g.from - 8);
      g.stones.rect(x, groundAt(world, x) + 40 + kit.hash(i, 71) * 200, 3.4, 1.6);
    }
    g.joints = new Path2D();                               // lines between the curb stones
    for (let x = Math.ceil(g.from / 84) * 84; x < g.to; x += 84) g.joints.rect(x, groundAt(world, x) + 2, 2, 25);
  }

  const WORN_WHITE = [70, 4, 26, 7, 48, 3, 90, 12], WORN_YELLOW = [110, 3, 40, 9, 64, 2, 22, 6];

  function drawStreetPaint(ctx, g) {
    ctx.save();
    ctx.lineJoin = "round";
    paintAlongRoad(ctx, g.road, 9, 27, "#aca395");         // the front of the curb
    paintAlongRoad(ctx, g.road, 26, 33, "#4d4a54");        // its shadow on the road
    ctx.fillStyle = "rgba(70, 62, 66, 0.55)";
    ctx.fill(g.joints);
    ctx.fillStyle = "rgba(205, 200, 200, 0.28)";
    ctx.fill(g.stones);
    lineAlongRoad(ctx, g, 46, 4.5, "rgba(244, 240, 230, 0.8)", WORN_WHITE);
    lineAlongRoad(ctx, g, 122, 4.5, "rgba(240, 190, 72, 0.85)", WORN_YELLOW);
    lineAlongRoad(ctx, g, 131, 4.5, "rgba(240, 190, 72, 0.85)", WORN_YELLOW);
    tintTheRoad(ctx, g.road);
    ctx.lineCap = "round";
    if (g.doodle !== null) {
      ctx.translate(g.x, g.y + 82);
      ctx.rotate(g.tilt);
      drawDoodle(ctx, g.doodle);
    }
    ctx.restore();
  }

  // The road changes color with the time of day too.
  function tintTheRoad(ctx, road) {
    ctx.save();
    for (const [strength, color] of [[day.sunrise * 0.2, "#f09a4e"], [day.golden * 0.2, "#e8743c"], [day.evening * 0.42, "#2c1c66"]]) {
      if (strength < 0.01) continue;
      ctx.globalAlpha = strength;
      paintAlongRoad(ctx, road, 1.5, 420, color);
    }
    ctx.restore();
  }

  // A painted line that is worn away here and there.
  function lineAlongRoad(ctx, g, deep, width, color, dashes) {
    ctx.beginPath();
    for (let i = 0; i < g.road.length; i += 2) ctx.lineTo(g.road[i], g.road[i + 1] + deep);
    ctx.lineCap = "butt";
    ctx.setLineDash(dashes);
    ctx.lineDashOffset = g.from;
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // A band of paint between two depths under the edge of the road.
  function paintAlongRoad(ctx, road, from, to, color) {
    ctx.beginPath();
    ctx.moveTo(road[0], road[1] + from);
    for (let i = 2; i < road.length; i += 2) ctx.lineTo(road[i], road[i + 1] + from);
    for (let i = road.length - 2; i >= 0; i -= 2) ctx.lineTo(road[i], road[i + 1] + to);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  const CHALK = ["rgba(255, 246, 226, 0.75)", "rgba(255, 170, 200, 0.7)", "rgba(255, 220, 140, 0.7)", "rgba(150, 232, 220, 0.65)"];

  function drawDoodle(ctx, number) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = CHALK[number % 4];
    ctx.beginPath();
    if (number % 2 === 0) traceArrow(ctx);
    else if (number % 6 === 1) kit.star(ctx, 0, 2, 5, 16, 7, 0.1);
    else if (number % 6 === 3) traceSunshine(ctx);
    else traceHeart(ctx);
    ctx.stroke();
  }

  function traceArrow(ctx) {
    ctx.moveTo(-34, 1);
    ctx.quadraticCurveTo(-4, -4, 30, 0);
    ctx.moveTo(16, -13);
    ctx.lineTo(32, 0);
    ctx.lineTo(17, 13);
  }

  function traceSunshine(ctx) {
    kit.circle(ctx, 0, 2, 8);
    for (let i = 0; i < 8; i++) {
      const turn = i * kit.TAU / 8;
      ctx.moveTo(Math.cos(turn) * 13, 2 + Math.sin(turn) * 13);
      ctx.lineTo(Math.cos(turn) * 19, 2 + Math.sin(turn) * 19);
    }
  }

  function traceHeart(ctx) {
    ctx.moveTo(0, 16);
    ctx.bezierCurveTo(-26, -2, -13, -20, 0, -6);
    ctx.bezierCurveTo(13, -20, 26, -2, 0, 16);
  }

  // Cuts the whole road into short bits and paints every one.
  // Call this last, when all the ground is there.
  function paintTheStreet(t) {
    let number = 0;
    for (const piece of t.pieces) {
      if (piece.kind === "gap") continue;
      const length = piece.x1 - piece.x0;
      const bits = Math.ceil(length / 170);
      for (let i = 0; i < bits; i++) {
        const from = piece.x0 + length * i / bits, to = piece.x0 + length * (i + 1) / bits;
        const doodle = number % 2 === 1 ? (number - 1) / 2 : null;
        t.gadget("streetPaint", (from + to) / 2 - t.start, 0, { from, to, doodle });
        number++;
      }
    }
  }


  // ==========================================================
  //  RETUMBA, the grumpy speaker
  //  It stays put and puffs rings of sound that push you back.
  //  The rings do not hurt. Bumping into its side does!
  //  Beat it: drill down on it, spin into it, or launch at it.
  // ==========================================================

  BADDIES.retumba = {
    wide: 46, tall: 50, flies: false,

    move(world, e, h, dt) {
      e.dir = h.x < e.x ? -1 : 1;                              // always stares at you
      e.boing = Math.max(0, (e.boing || 0) - dt * 4);
      const beat = e.clock % PUFF_EVERY;
      const isNear = Math.abs(h.x - e.x) < 460 && Math.abs(h.y - e.y) < 260;
      if (beat < e.lastBeat && isNear) startRing(e);
      e.lastBeat = beat;
      e.breath = isNear ? Math.max(0, 1 - (PUFF_EVERY - beat) / 0.7) : 0;   // a big breath before each puff
      if (e.ring > 0) moveRing(world, e, h, dt);
    },

    meet(world, e, h) {
      if (h.spinning || h.drilling) return false;             // the usual rules: it breaks
      const onTop = !h.onGround && h.vy > 40 && h.y < e.y - 24;
      if (onTop) bounceOffTop(e, h);
      return onTop;
    },

    draw(ctx, e, t) { drawRetumba(ctx, e, t); }
  };

  function startRing(e) {
    e.ring = 1;               // how far the ring has flown
    e.ringSide = e.dir;
    e.ringUsed = false;
    e.boing = 1;
    Sound.play("bong");
  }

  function moveRing(world, e, h, dt) {
    e.ring += RING_SPEED * dt;
    const ringX = e.x + e.ringSide * (20 + e.ring);
    const hits = Math.abs(h.x - ringX) < 20 && Math.abs(h.y - e.y) < 62;
    if (hits && !e.ringUsed && !world.won) {
      e.ringUsed = true;
      pushHero(world, h, e.ringSide);
    }
    if (e.ring > RING_REACH) e.ring = 0;
  }

  // A launch is faster than sound! Everybody else slides back.
  function pushHero(world, h, away) {
    if (h.spinning && Math.abs(h.vx) > 640) return;
    h.vx = away * RING_PUSH;
    if (h.onGround) h.speed = away * RING_PUSH;
    Sound.play("whoosh");
    puff(world, h.x, h.y - 14, 6, away);
  }

  // A plain jump on its head only bounces. It takes a drill to break tin.
  function bounceOffTop(e, h) {
    h.vy = -600;
    h.y = e.y - 54;
    h.shortHop = false;
    h.jumpsLeft = TWEAKS.jumpsInAir;
    e.boing = 1;
    Sound.play("boing");
  }

  function drawRetumba(ctx, e, t) {
    const breath = e.breath || 0, boing = e.boing || 0;
    kit.begin(ctx, e.x, e.y);
    if (e.ring > 0 && !e.dancing) drawSoundRings(ctx, e);
    for (const x of [-14, 14]) {
      kit.inked(ctx, () => kit.roundBox(ctx, x - 8, -7, 16, 7, 3), GOLD, 2.6, colors.ink);
    }
    ctx.translate(0, -5);
    ctx.rotate(breath * 0.04 * Math.sin(t * 50));          // it shakes when it breathes in
    ctx.scale(1 + breath * 0.1 + boing * 0.1, 1 + breath * 0.06 - boing * 0.14);
    kit.windUpKey(ctx, -e.dir * 13, -45, -e.dir * 0.3, t * 4);
    drawHandle(ctx, e.dir * 5);
    drawCabinet(ctx);
    drawBigCone(ctx, breath, boing);
    drawSpeakerFace(ctx, e);
    ctx.restore();
  }

  function drawHandle(ctx, x) {
    ctx.beginPath();
    ctx.moveTo(x - 9, -44);
    ctx.quadraticCurveTo(x, -59, x + 9, -44);
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = colors.ink;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = SILVER;
    ctx.stroke();
  }

  // The tin box. It is wider at the bottom, like it is sulking.
  function drawCabinet(ctx) {
    kit.toy(ctx, function () {
      ctx.moveTo(-19, -46);
      ctx.quadraticCurveTo(0, -50, 19, -46);
      ctx.quadraticCurveTo(26, -24, 25, 0);
      ctx.lineTo(-25, 0);
      ctx.quadraticCurveTo(-26, -24, -19, -46);
      ctx.closePath();
    }, "#22b3a6", 3, colors.ink, function () {
      kit.box(ctx, 12, -52, 20, 54, kit.SHADOW);
      kit.box(ctx, -30, -4.5, 60, 6, kit.SHADOW);
      kit.line(ctx, -17, -44, -21.5, -4, 3, "#a8f0e4");
      kit.line(ctx, -17, -45, 16, -45, 2.4, "#a8f0e4");
    });
    for (const x of [-19, 19]) { kit.rivet(ctx, x, -5, 1.7); kit.rivet(ctx, x * 0.82, -41, 1.7); }
  }

  // The big round cone is also its shouting mouth.
  function drawBigCone(ctx, breath, boing) {
    const size = 13.5 - breath * 3 + boing * 1.5;
    kit.inked(ctx, () => kit.circle(ctx, 0, -17, 15.5), GOLD, 2.6, colors.ink);
    kit.toy(ctx, () => kit.circle(ctx, 0, -17, Math.min(13.5, size)), PINK, 2.2, colors.ink, function () {
      kit.roundShadow(ctx, -3, -20, 13, 13);
      ctx.beginPath();
      kit.circle(ctx, 0, -17, size * 0.72);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(255, 220, 235, 0.6)";
      ctx.stroke();
    });
    kit.inked(ctx, () => kit.circle(ctx, 0, -17, 4 + boing * 4), colors.ink, 1, colors.ink);
  }

  function drawSpeakerFace(ctx, e) {
    ctx.save();
    ctx.scale(e.dir < 0 ? -1 : 1, 1);
    const cross = !e.dancing;
    kit.grumpyEye(ctx, -6, -38, 4.6, false);
    kit.grumpyEye(ctx, 9, -38, 4.6, false);
    if (cross) {
      kit.line(ctx, -13, -45.5, -2, -41.5, 3, colors.ink);
      kit.line(ctx, 5, -41.5, 16, -45.5, 3, colors.ink);
    }
    ctx.restore();
  }

  // Three curved lines, one behind the other, fading as they fly.
  function drawSoundRings(ctx, e) {
    ctx.save();
    ctx.scale(e.ringSide, 1);
    ctx.lineCap = "round";
    const fade = 1 - e.ring / RING_REACH;
    for (let i = 0; i < 3; i++) {
      const x = 20 + e.ring - i * 13;
      if (x < 22) continue;
      const tall = 18 + e.ring * 0.13 - i * 4;
      ctx.globalAlpha = Math.min(1, fade * 1.6) * (1 - i * 0.25);
      ctx.beginPath();
      ctx.ellipse(x - 12, -24, 12, tall, 0, -1.25, 1.25);
      ctx.lineWidth = 7 - i;
      ctx.strokeStyle = colors.ink;
      ctx.stroke();
      ctx.lineWidth = 3.6 - i * 0.5;
      ctx.strokeStyle = i === 0 ? CREAM : GOLD;
      ctx.stroke();
    }
    ctx.restore();
  }


  // ==========================================================
  //  THE LEVEL
  //  Three parts: the sunrise run, the market, the pachanga.
  // ==========================================================

  function sunriseRun(t) {
    t.flat(460);
    t.sign(210, "Sunrise run!\nFollow the arrows");
    t.coinRow(3, 340);
    t.up(340, 110);
    t.coinRow(7, 40);
    t.flat(300);
    t.sign(70, "hold Down to spin\ndown the hills");
    t.coinRow(2, 220);
    t.down(640, 220);
    t.coinRow(14, 30);
    t.hill(420, 80);
    t.coinRow(9, 40);
    t.ramp(300, 100);
    t.coinRow(4, 90);
    t.gap(220);
    t.coinArc(7, -10, 240, 60, 140);

    t.flat(500);
    t.power(190, "splash");
    t.spring(360);
    t.platform(385, 220, 110);          // a riser up high
    t.marble(440, 265);
    t.up(300, 110);
    t.coinRow(6, 40);
    t.down(420, 150);
    t.coinRow(9, 30);
    t.dip(480, 90);
    t.coinRow(10, 40);
  }

  function market(t) {
    t.up(300, 140);
    t.coinRow(6, 30);
    t.flat(460);
    t.lantern(60);
    t.crates(240, 1, 1);
    t.crates(284, 2, 2);
    t.coinRow(2, 385);

    t.flat(480);                         // meet the beat pad
    t.sign(90, "Beat pad: land on it\nwhen it glows");
    t.gadget("beatPad", 310);
    for (let up = 110; up <= 350; up += 60) t.coinRow(1, 310, up);

    t.gap(180);
    t.coinArc(5, -10, 200, 80);
    t.flat(620);                         // meet Retumba
    t.sign(80, "Retumba puffs rings.\nJump over them");
    t.baddie("retumba", 420, 0);
    t.coinArc(5, 340, 160, 60, 100);
    t.power(560, "bath");

    t.flat(580);                         // boxes everywhere, and a mat in the middle
    t.crates(130, 2, 2);
    t.marble(240, 30);
    t.crates(262, 2, 2);
    t.platform(400, 130, 150);
    t.coinRow(3, 433, 165);
    t.crates(410, 3, 1);
  }

  function pachanga(t) {
    t.flat(560);
    t.lantern(60);
    t.sign(190, "Pachanga time!\nBreak every pinata");
    t.power(330, "beat");
    t.gadget("beatPad", 450);
    t.pinata(450, 260);
    t.gap(200);
    t.coinArc(5, -5, 210, 80);

    t.flat(580);
    t.sign(90, "In the air,\npress Down to drill");
    t.baddie("retumba", 380, 0);
    t.coinRow(3, 460);
    t.gap(400);                          // two risers over the hole
    t.platform(50, 20, 130);
    t.platform(250, 40, 150);
    t.coinRow(2, 94, 55);
    t.coinRow(2, 304, 75);

    t.flat(640);
    t.gadget("beatPad", 200);
    t.platform(230, 330, 130);           // only a good launch gets you up here
    t.marble(295, 375);
    t.crates(390, 2, 2);
    t.pinata(530, 170);
    t.power(600, "band");

    t.up(260, 60);
    t.coinRow(5, 30);
    t.flat(640);                         // the big mix
    t.gadget("beatPad", 130);
    t.baddie("retumba", 360, 0);
    t.gadget("beatPad", 530);
    t.pinata(530, 270);
    t.flat(720);
    t.coinRow(6, 60);
    t.goal(420);
  }

  addLevel({
    id: "sweatfest", world: "Studio Story", order: 5, name: "Sweat Fest", year: "August 2026",
    card: "Sweat Fest: a sunrise run, sweat sessions, a market and a pachanga.",
    theme: "sweatfest", music: "sweatfest",
    build(t) {
      sunriseRun(t);
      market(t);
      pachanga(t);
      paintTheStreet(t);
    }
  });
})();
