// ============================================================
//  SWEAT FEST: a street party from sunrise into gold.
//
//  This one file brings a whole world:
//    1. the numbers and colors you can play with
//    2. the background: roofs, tents, stages, paper flags
//    3. new looks for the platform, spring, crate, mat and bell
//    4. the beat pad (a gadget) and the street paint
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
    sky: "#ee8fae",
    skyStops: ["#8468bd", "#ec8db0", "#ffb787", "#ffe9b0"],
    sun: "#fff3c4", sunX: 0.7, sunY: 218, sunSize: 62,
    haze: "rgba(255, 214, 150, 0.12)",
    // the street: gray purple asphalt with a gold painted edge
    marks: "none",
    cap: "#6a5f80", capLight: GOLD, capDark: "#4c4264", trim: "#6a5f80",
    groundTop: "#463b60", groundMid: "#3b3153", groundDeep: "#2f2745",
    buried: "#4f446b",
    plant: "rgba(0, 0, 0, 0)", flower: "rgba(0, 0, 0, 0)",   // no plants grow on a street
    // walls and planks
    stone: "#b79bd6", stoneLight: "#d9c4ee", stoneDark: "#9279b8", mortar: "#54407c",
    plank: "#e39a55", clothA: CREAM, clothB: PINK
  };


  // ==========================================================
  //  THE BACKGROUND
  //  Far things are pale. Close things are a little stronger.
  // ==========================================================

  function paintClouds(pen) {
    for (let i = 0; i < 8; i++) {
      const y = 34 + kit.hash(i, 1) * 150;
      const w = 170 + kit.hash(i, 2) * 200;
      kit.wrapped(i * 200 + kit.hash(i, 3) * 70, w, function (x) {
        pen.fillStyle = i % 2 === 0 ? "rgba(255, 226, 178, 0.5)" : "rgba(255, 186, 178, 0.45)";
        pen.beginPath();
        kit.roundBox(pen, x - w / 2, y, w, 10, 5);
        kit.roundBox(pen, x - w * 0.3, y - 8, w * 0.44, 12, 6);
        kit.roundBox(pen, x - w * 0.05, y + 7, w * 0.4, 8, 4);
        pen.fill();
      });
    }
  }

  // Far away roofs, only flat shapes. Some have a water tank on top.
  function paintFarRoofs(pen) {
    const rows = [{ color: "#f8c3ab", base: 60, count: 20 }, { color: "#efaeac", base: 92, count: 17 }];
    rows.forEach(function (row, r) {
      kit.box(pen, 0, row.base, 1604, 260, row.color);
      for (let i = 0; i < row.count; i++) {
        const seed = r * 50 + i;
        const w = 46 + kit.hash(seed, 11) * 40;
        const h = 14 + kit.hash(seed, 12) * 40;
        kit.wrapped(i * 1600 / row.count, 60, x => paintFarRoof(pen, x, row.base, w, h, row.color, seed));
      }
    });
  }

  function paintFarRoof(pen, x, base, w, h, color, seed) {
    const top = base - h;
    kit.box(pen, x - w / 2, top, w, h + 2, color);
    kit.box(pen, x - w / 2 - 2, top, w + 4, 4, kit.lighter(color, 0.25));
    if (kit.hash(seed, 13) < 0.3) paintWaterTank(pen, x, top, color);
    for (let k = 0; k < 3; k++) {
      if (kit.hash(seed * 5 + k, 14) < 0.5) kit.box(pen, x - w * 0.3 + k * 13, top + 11, 5, 7, "#ffe6b4");
    }
  }

  function paintWaterTank(pen, x, top, color) {
    kit.box(pen, x - 9, top - 14, 2, 15, color);
    kit.box(pen, x + 7, top - 14, 2, 15, color);
    kit.box(pen, x - 11, top - 32, 22, 19, color);
    pen.beginPath();
    kit.polygon(pen, [x - 13, top - 32, x, top - 41, x + 13, top - 32]);
    pen.fillStyle = color;
    pen.fill();
  }

  // The houses along the street, with round trees between them.
  function paintStreetHouses(pen) {
    const walls = ["#dd8f9b", "#d2829b", "#e39f94", "#c97da2"];
    kit.box(pen, 0, 170, 1604, 170, "#bd789f");
    for (let i = 0; i < 14; i++) {
      const w = 84 + kit.hash(i, 21) * 24;
      const h = 96 + kit.hash(i, 22) * 62;
      const x = i * 1600 / 14 + 30;
      kit.wrapped(x, 70, px => paintStreetHouse(pen, px, 190, w, h, kit.pick(walls, i, 23), i));
      if (kit.hash(i, 24) < 0.6) {
        kit.wrapped(x + 56, 50, px => kit.paintRoundTree(pen, px, 106, 19 + kit.hash(i, 25) * 8, "#b0879f", "#a56c8e"));
      }
    }
    paintRailWall(pen);
  }

  // The long railroad wall along the street. Neighbors have painted all of it.
  // These paintings are made up. Try your own!
  const WALL_TOP = 112;
  const WALL_PAINTS = ["#e8896f", "#64a8a5", "#edbd6b", "#8c69ab", "#d56a94", "#f3dcb6"];

  function paintRailWall(pen) {
    kit.box(pen, 0, WALL_TOP, 1604, 240, "#c1a3b5");
    for (let i = 0; i < 8; i++) paintWallPicture(pen, i * 200 + 5, i);
    kit.box(pen, 0, WALL_TOP - 9, 1604, 12, "#dcbfc6");       // the concrete edge on top
    kit.box(pen, 0, WALL_TOP + 3, 1604, 4, "#a5849f");
    for (let i = 0; i < 80; i++) kit.box(pen, i * 20 + 2, WALL_TOP - 27, 2, 18, "#a5849f");   // the railing
    kit.box(pen, 0, WALL_TOP - 28, 1604, 2.5, "#a5849f");
  }

  function paintWallPicture(pen, left, number) {
    const color = k => WALL_PAINTS[(number * 2 + k) % WALL_PAINTS.length];
    const middle = left + 95, floor = WALL_TOP + 116;
    pen.save();
    pen.beginPath();
    pen.rect(left, WALL_TOP, 190, 230);
    pen.clip();
    kit.box(pen, left, WALL_TOP, 190, 230, color(0));
    if (number % 4 === 0) paintBigSun(pen, middle, floor, color);
    if (number % 4 === 1) paintWings(pen, middle, WALL_TOP + 62, color);
    if (number % 4 === 2) paintSteps(pen, left, floor, color);
    if (number % 4 === 3) paintLeaves(pen, middle, floor + 14, color);
    pen.restore();
  }

  function fillShape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  function paintBigSun(pen, x, y, color) {
    for (let i = 0; i < 9; i++) {
      const turn = Math.PI + (i + 0.5) * Math.PI / 9;
      fillShape(pen, color(i % 2 + 1), () => kit.polygon(pen, [x, y, x + Math.cos(turn - 0.12) * 150, y + Math.sin(turn - 0.12) * 150,
                                                               x + Math.cos(turn + 0.12) * 150, y + Math.sin(turn + 0.12) * 150]));
    }
    [64, 48, 30].forEach((size, i) => fillShape(pen, color(i + 2), () => kit.circle(pen, x, y, size)));
  }

  function paintWings(pen, x, y, color) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        fillShape(pen, color(i + 1), () => {
          pen.moveTo(x, y + 22);
          pen.quadraticCurveTo(x + side * (92 - i * 20), y - 70 + i * 20, x + side * (88 - i * 19), y + 6 + i * 4);
          pen.quadraticCurveTo(x + side * (56 - i * 12), y + 44, x, y + 22);
        });
      }
    }
    fillShape(pen, color(5), () => kit.oval(pen, x, y + 14, 8, 30));
  }

  function paintSteps(pen, left, floor, color) {
    for (let i = 0; i < 5; i++) {
      const inset = i * 19;
      kit.box(pen, left + inset, floor - 18 - i * 21, 190 - inset * 2, 130, color(i + 1));
    }
    fillShape(pen, color(3), () => kit.star(pen, left + 95, floor - 62, 8, 15, 8, 0));
  }

  function paintLeaves(pen, x, floor, color) {
    for (let i = 0; i < 7; i++) {
      const lean = (i - 3) * 0.36;
      pen.save();
      pen.translate(x, floor);
      pen.rotate(lean);
      fillShape(pen, color(i % 3 + 1), () => {
        pen.moveTo(0, 0);
        pen.quadraticCurveTo(-24, -70, 0, -122);
        pen.quadraticCurveTo(24, -70, 0, 0);
      });
      kit.box(pen, -1.2, -104, 2.4, 100, color(4));
      pen.restore();
    }
  }

  function paintStreetHouse(pen, x, base, w, h, wall, seed) {
    const left = x - w / 2, top = base - h;
    const trim = kit.lighter(wall, 0.24);
    kit.box(pen, left, top, w, h + 30, wall);
    kit.box(pen, left + w * 0.74, top, w * 0.26, h + 30, kit.darker(wall, 0.1));
    // the roof edge, and a little raised step in the middle of it
    kit.box(pen, left - 4, top - 4, w + 8, 8, trim);
    if (kit.hash(seed, 26) < 0.6) kit.box(pen, x - w * 0.22, top - 13, w * 0.44, 10, trim);
    for (let row = 0; row < 3; row++) {
      for (let c = 0; c < 3; c++) {
        const awake = kit.hash(seed * 9 + row * 3 + c, 27) < 0.35;
        kit.paintWindow(pen, left + w * (c + 0.5) / 3 - 6, top + 18 + row * 38, 12, 21,
                        awake ? "#ffe0a4" : kit.darker(wall, 0.22), trim);
      }
    }
  }

  // Close to us: tents, one big stage, a small stage and bunches of balloons.
  function paintFestival(pen) {
    const cloths = [["#b9668f", "#d79bb0"], ["#cf8168", "#e8b494"], ["#5f9a9f", "#93bdb8"], ["#7d62a3", "#a78fc2"]];
    kit.box(pen, 0, 300, 1604, 90, "#8f5d92");
    kit.wrapped(180, 190, x => paintStage(pen, x, 300, 22));
    kit.wrapped(1010, 150, x => paintStage(pen, x, 220, 50));
    const tents = [[400, 118, 76], [520, 104, 92], [636, 122, 70], [800, 110, 84], [1200, 120, 80], [1324, 106, 66], [1446, 116, 88]];
    tents.forEach(function (tent, i) {
      const cloth = cloths[i % cloths.length];
      kit.wrapped(tent[0], 80, x => { paintTent(pen, x, tent[1], tent[2], cloth[0], cloth[1]); paintGoods(pen, x, i % 4); });
    });
    [718, 890, 1132, 1540].forEach(function (x, i) {
      kit.wrapped(x, 50, px => paintBalloonBunch(pen, px, 84 + (i % 2) * 14, i));
    });
  }

  // A market tent: a striped pointed top over a calm, shady inside.
  function paintTent(pen, x, w, peak, dark, light) {
    const left = x - w / 2, edge = 134;
    kit.box(pen, left + 5, edge, w - 10, 180, kit.mix(dark, "#6f4a80", 0.55));
    kit.box(pen, left + 3, edge, 5, 200, light);
    kit.box(pen, left + w - 8, edge, 5, 200, dark);
    kit.box(pen, left + 8, 216, w - 16, 9, light);        // the table
    kit.box(pen, left + 8, 225, w - 16, 60, dark);
    for (let i = 0; i < 7; i++) {
      const x1 = left - 5 + (w + 10) * i / 7, x2 = left - 5 + (w + 10) * (i + 1) / 7;
      pen.beginPath();
      kit.polygon(pen, [x, peak, x1, edge, x2 + 0.6, edge]);
      pen.moveTo(x2, edge - 1);
      pen.arc((x1 + x2) / 2, edge - 1, (x2 - x1) / 2, 0, Math.PI);
      pen.fillStyle = i % 2 === 0 ? dark : light;
      pen.fill();
    }
    // the right side of the top is in the shade
    pen.beginPath();
    kit.polygon(pen, [x, peak, x + w * 0.2, edge, x + w / 2 + 5, edge]);
    pen.fillStyle = "rgba(60, 25, 80, 0.13)";
    pen.fill();
    kit.box(pen, x - 1, peak - 15, 2, 17, dark);
    pen.beginPath();
    kit.polygon(pen, [x + 1, peak - 15, x + 14, peak - 10, x + 1, peak - 5]);
    pen.fillStyle = light;
    pen.fill();
  }

  // What is on each table: singing bowls, bracelets, pink exercise balls or plants.
  function paintGoods(pen, x, kind) {
    const table = 216;
    if (kind === 0) {
      for (const [dx, size] of [[-30, 13], [2, 17], [33, 11]]) {
        fillShape(pen, "#e3b25f", () => { pen.arc(x + dx, table - size * 0.75, size, 0, Math.PI); pen.closePath(); });
        fillShape(pen, "#f7d995", () => kit.oval(pen, x + dx, table - size * 0.75, size, 3));
      }
    }
    if (kind === 1) {
      for (let i = 0; i < 5; i++) {
        kit.box(pen, x - 40 + i * 18, table - 34, 3, 34, "#f0d3b4");
        for (let k = 0; k < 4; k++) fillShape(pen, WALL_PAINTS[(i + k) % 5], () => kit.oval(pen, x - 38.5 + i * 18, table - 30 + k * 7.5, 6.5, 2.6));
      }
    }
    if (kind === 2) {
      for (const [dx, up] of [[-26, 13], [0, 13], [26, 13], [-13, 35], [13, 35]]) {
        fillShape(pen, "#ec6fa4", () => kit.circle(pen, x + dx, table - up, 12.5));
        fillShape(pen, "#f7a8c8", () => kit.circle(pen, x + dx - 4, table - up - 4, 4));
      }
    }
    if (kind === 3) {
      for (const dx of [-30, 0, 30]) {
        kit.box(pen, x + dx - 8, table - 14, 16, 14, "#cf8168");
        for (const lean of [-7, 0, 7]) fillShape(pen, "#6fa383", () => kit.oval(pen, x + dx + lean, table - 23 - (lean ? 0 : 5), 4.5, 11));
      }
    }
  }

  // A stage: an arched roof, two posts, speakers and an empty dance floor.
  function paintStage(pen, x, w, top) {
    const left = x - w / 2, edge = 128;
    kit.box(pen, left + 14, edge - 40, w - 28, 230, "#7a4f86");
    // soft light from the lamps
    for (let i = 0; i < 3; i++) {
      const lamp = left + w * (i + 1) / 4;
      pen.beginPath();
      kit.polygon(pen, [lamp - 4, edge - 6, lamp + 4, edge - 6, lamp + 34, 290, lamp - 34, 290]);
      pen.fillStyle = "rgba(255, 220, 170, 0.12)";
      pen.fill();
      kit.box(pen, lamp - 5, edge - 14, 10, 12, "#a9809f");
    }
    paintStageRoof(pen, left - 12, w + 24, top, edge, "#a9588c");
    paintStageRoof(pen, left + 6, w - 12, top + 18, edge, "#c98193");
    paintStageRoof(pen, left + 26, w - 52, top + 38, edge - 4, "#7a4f86");
    kit.box(pen, left, edge - 6, 9, 200, "#a9809f");
    kit.box(pen, left + w - 9, edge - 6, 9, 200, "#8d6590");
    paintSpeakerStack(pen, left + 16);
    paintSpeakerStack(pen, left + w - 58);
    kit.box(pen, left - 4, 262, w + 8, 60, "#93608f");
    kit.box(pen, left - 4, 262, w + 8, 5, "#c98193");
  }

  function paintStageRoof(pen, left, w, top, edge, color) {
    pen.beginPath();
    pen.moveTo(left, edge);
    pen.quadraticCurveTo(left + w * 0.12, top, left + w / 2, top);
    pen.quadraticCurveTo(left + w * 0.88, top, left + w, edge);
    pen.closePath();
    pen.fillStyle = color;
    pen.fill();
  }

  function paintSpeakerStack(pen, left) {
    for (let i = 0; i < 2; i++) {
      const top = 150 + i * 56;
      kit.box(pen, left, top, 42, 53, "#66447a");
      kit.box(pen, left, top, 42, 3, "#8d6590");
      pen.beginPath();
      kit.circle(pen, left + 21, top + 32, 14);
      kit.circle(pen, left + 21, top + 11, 5);
      pen.fillStyle = "#85608f";
      pen.fill();
      pen.beginPath();
      kit.circle(pen, left + 21, top + 32, 6);
      pen.fillStyle = "#66447a";
      pen.fill();
    }
  }

  const SOFT_BALLOONS = ["#e08aa6", "#edb088", "#86b9b5", "#efc98c", "#a58cc0"];

  function paintBalloonBunch(pen, x, y, seed) {
    for (let i = 0; i < 5; i++) {
      const bx = x + (i - 2) * 13;
      const by = y - (i % 2) * 20 + Math.abs(i - 2) * 5;
      kit.line(pen, bx, by + 14, x, 215, 1, "#b98aa4");
      paintBalloon(pen, bx, by, 13, SOFT_BALLOONS[(i + seed) % SOFT_BALLOONS.length]);
    }
    kit.box(pen, x - 8, 213, 16, 100, "#8f5d92");
  }

  function paintBalloon(pen, x, y, size, color) {
    pen.beginPath();
    kit.oval(pen, x, y, size * 0.86, size);
    kit.polygon(pen, [x, y + size - 1, x + 3, y + size + 4, x - 3, y + size + 4]);
    pen.fillStyle = color;
    pen.fill();
    pen.beginPath();
    kit.oval(pen, x - size * 0.32, y - size * 0.38, size * 0.18, size * 0.28);
    pen.fillStyle = "rgba(255, 255, 255, 0.45)";
    pen.fill();
  }

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 230, 0.03, null, paintClouds),
      far: kit.makeStrip(166, 260, 0.09, "#efaeac", paintFarRoofs),
      middle: kit.makeStrip(184, 340, 0.2, "#bd789f", paintStreetHouses),
      near: kit.makeStrip(168, 390, 0.42, "#8f5d92", paintFestival)
    };
  }

  // ---------- the parts of the background that move ----------

  function liveBack(ctx, view, t) {
    drawStreetFlags(ctx, view, t);
    drawLooseBalloons(ctx, view, t);
  }

  // Strings of paper flags from one side of the street to the other.
  const SOFT_FLAGS = ["#f58fae", "#ffc27a", "#8ccbc2", "#ffe09a", "#b79ad0"];

  function drawStreetFlags(ctx, view, t) {
    const tile = 300, slide = kit.layerY(view, 0.32);
    kit.eachTile(view, 0.32, tile, function (i, x) {
      const y1 = 96 + kit.hash(i, 41) * 44 + slide;
      const y2 = 96 + kit.hash(i + 1, 41) * 44 + slide;
      const middle = (y1 + y2) / 2 + 74;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + tile / 2, middle, x + tile, y2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#c98a9f";
      ctx.stroke();
      for (let k = 0; k < 9; k++) {
        const u = (k + 0.5) / 9;
        const fy = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * middle + u * u * y2;
        const blow = Math.sin(t * 2.6 + i * 1.3 + k * 0.7) * 3.5;
        drawStreetFlag(ctx, x + tile * u, fy, blow, SOFT_FLAGS[(k + i * 9 + 9000) % 5]);
      }
    });
  }

  // One paper flag: a scalloped bottom edge and a small sun cut out of it.
  function drawStreetFlag(ctx, x, y, blow, color) {
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x + 12 + blow, y + 21);
    for (let i = 0; i < 3; i++) {
      const right = x + 12 + blow - i * 8;
      ctx.quadraticCurveTo(right - 4, y + 29, right - 8, y + 21);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    kit.star(ctx, x + blow * 0.5, y + 11, 8, 5.4, 3, 0);
    ctx.fillStyle = "rgba(255, 246, 222, 0.7)";
    ctx.fill();
  }

  // Somebody let go of a balloon. Up it floats.
  function drawLooseBalloons(ctx, view, t) {
    kit.eachTile(view, 0.25, 430, function (i, x) {
      const trip = (t * 0.03 + kit.hash(i, 51)) % 1;
      const bx = x + kit.hash(i, 52) * 340 + Math.sin(t * 0.9 + i) * 10;
      const by = 330 - trip * 400;
      kit.line(ctx, bx, by + 14, bx + Math.sin(t * 2 + i) * 4, by + 42, 1.2, "rgba(150, 90, 130, 0.6)");
      paintBalloon(ctx, bx, by, 14, SOFT_BALLOONS[(i % 5 + 5) % 5]);
    });
  }

  // The farther you run, the more golden the morning gets.
  function liveFront(ctx, view, t) {
    drawFarConfetti(ctx, view, t);
    ctx.save();
    ctx.globalAlpha = 0.2 * Math.max(0, Math.min(1, view.x / 9000));
    kit.box(ctx, 0, 0, view.w, view.h, "#ffc94f");
    ctx.restore();
  }

  function drawFarConfetti(ctx, view, t) {
    ctx.save();
    kit.eachTile(view, 0.5, 260, function (i, x) {
      for (let k = 0; k < 3; k++) {
        const seed = i * 3 + k;
        const fall = (t * 0.07 + kit.hash(seed, 61)) % 1;
        const px = x + kit.hash(seed, 62) * 260 + Math.sin(t * 1.4 + seed) * 12;
        ctx.globalAlpha = 0.55 * (1 - fall);
        kit.box(ctx, px, fall * 300 - 8, 3 + 4 * Math.abs(Math.sin(t * 3 + seed)), 4, SOFT_FLAGS[(seed % 5 + 5) % 5]);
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
  //  STREET PAINT
  //  The running lane and the chalk drawings on the road.
  //  It is only paint. It is a gadget so it can sit on the ground.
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
  }

  function drawStreetPaint(ctx, g) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    paintAlongRoad(ctx, g.road, 9, 28, "#23958f");
    paintAlongRoad(ctx, g.road, 9, 11.5, CREAM);
    paintAlongRoad(ctx, g.road, 25.5, 28, CREAM);
    if (g.doodle !== null) {
      ctx.translate(g.x, g.y + 60);
      ctx.rotate(g.tilt);
      drawDoodle(ctx, g.doodle);
    }
    ctx.restore();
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
