// ============================================================
//  STUDIO STORY 8: DÍA DE LOS MUERTOS (Fall 2026)
//  A day in the park to remember the people we love, with
//  marigolds, music and movement. It is warm, never spooky:
//  the painted calaveras are friendly papier-mache decorations.
//
//  In this file:
//    1. the colors and the flowers
//    2. pictures: the altar, the calaveras, the crosses ...
//    3. the park and the big white tent behind you
//    4. new looks for platforms, balls, crates, mats and the bell
//    5. OFRENDA CANDLE, light them all for a petal path (a gadget)
//    6. PETAL SWIRL, petals to run through (a gadget, just for fun)
//    7. CUERVITO, the wind-up crow who took a flower (a baddie)
//    8. the level
// ============================================================

(function () {
  const kit = Art.kit;

  // The colors of this world
  const MARIGOLD = "#F5891F", GOLD = "#FFC53D", PINK = "#E4518F", PURPLE = "#7C46A5";
  const TEAL = "#23A29B", RED = "#CF3F3F", GREEN = "#3E9B5F";
  const CREAM = "#FFF3DC", LACE = "#FFFAF0", BRASS = "#F4B62F", NIGHT = "#2A1430";
  const PAPER = [PINK, PURPLE, TEAL, MARIGOLD];                 // cut paper
  const SARAPE = [PINK, GOLD, TEAL, CREAM, PURPLE, MARIGOLD, GREEN, RED];   // striped cloth
  const PETALS = [MARIGOLD, GOLD, "#FFDD7A", "#E8651C"];

  // ---------- numbers to play with ----------
  const PATH_SPEED = 0.14;   // seconds between one petal step and the next
  const SWIRL_TIME = 1.7;    // how long petals dance after you run through
  const CROW_SEES = 170;     // how close you can get before the crow hops
  const CROW_HOP = 360;      // how strong its hop is
  const GOLDEN_FROM = 3500;  // the light starts to turn golden here ...
  const GOLDEN_FULL = 9400;  // ... and is all candlelight here


  // ==========================================================
  //  1. THE COLORS AND THE FLOWERS
  // ==========================================================

  const colors = {
    ink: NIGHT,
    sky: "#f1e9d8",
    skyStops: ["#e3ddd0", "#f0e8d7", "#f9f0dc", "#fdf4de"],     // a pale cream sky, late in the fall
    sun: "#fffaf0", sunX: 0.14, sunY: 128, sunSize: 30,
    haze: "rgba(255, 240, 210, 0.10)",
    // cool green grass over plum colored earth
    marks: "grass",
    cap: "#7fb069", capLight: "#c6e08f", capDark: "#4c8455", trim: "#558f58",
    groundTop: "#6d4258", groundMid: "#5c364d", groundDeep: "#4b2b42",
    buried: "#855570", plant: "#4f9458", flower: MARIGOLD,
    stone: "#c98d6b", stoneLight: "#e3b189", stoneDark: "#a86f58", mortar: "#6d4258",
    plank: "#c9824a", clothA: CREAM, clothB: PINK
  };

  // Things in the background fade into the warm light. 0 = real color, 1 = all light.
  function soft(color, howMuch) { return kit.mix(color, "#f6e6c6", howMuch === undefined ? 0.28 : howMuch); }

  // Every flower in this world is one of these. Each is painted once, then stamped.
  const FLOWERS = {
    orange: { petal: MARIGOLD, light: "#FFB347", heart: "#C9551A", ink: true },
    gold:   { petal: GOLD, light: "#FFE28A", heart: "#D98A1E", ink: true },
    farOrange: { petal: "#f29a45", light: "#fbbd6e", heart: "#d9793a" },      // far = in the background
    farGold:   { petal: "#f9cf6c", light: "#fde6a4", heart: "#e6a94c" },
    farPink:   { petal: "#e98bb2", light: "#f5b7cf", heart: "#c9648f" },
    farPurple: { petal: "#9d79bb", light: "#bea1d3", heart: "#7a5a9b" }
  };
  const flowerStamps = {};

  function flower(ctx, x, y, size, kind) {
    if (!flowerStamps[kind]) flowerStamps[kind] = kit.hiddenCanvas(64, 64, 1, pen => paintFlower(pen, FLOWERS[kind]));
    ctx.drawImage(flowerStamps[kind], x - size, y - size, size * 2, size * 2);
  }

  // Two rings of ruffles and a dark middle.
  function paintFlower(pen, look) {
    if (look.ink) paintRuffle(pen, 17, 14, NIGHT, 11);
    paintRuffle(pen, 17, 9, look.petal, 11);
    paintRuffle(pen, 9, 7, look.light, 8);
    paintRuffle(pen, 3, 4, look.heart, 5);
  }

  function paintRuffle(pen, far, size, color, count) {
    pen.beginPath();
    kit.circle(pen, 32, 32, far);
    for (let i = 0; i < count; i++) {
      const a = i * kit.TAU / count + far;
      kit.circle(pen, 32 + Math.cos(a) * far, 32 + Math.sin(a) * far, size);
    }
    pen.fillStyle = color;
    pen.fill();
  }

  // ---------- small shapes used all over this file ----------

  function traceHeart(ctx, x, y, size) {
    ctx.moveTo(x, y + size);
    ctx.bezierCurveTo(x - size * 1.7, y - size * 0.1, x - size * 0.8, y - size * 1.4, x, y - size * 0.45);
    ctx.bezierCurveTo(x + size * 0.8, y - size * 1.4, x + size * 1.7, y - size * 0.1, x, y + size);
    ctx.closePath();
  }

  function tracePetal(ctx, x, y, size, turn) {
    ctx.moveTo(x + Math.cos(turn) * size, y + Math.sin(turn) * size);
    ctx.ellipse(x, y, size, size * 0.56, turn, 0, kit.TAU);
  }

  // Fill a shape, then paint details that stay inside it. No ink: for backgrounds.
  function plain(pen, trace, color, details) {
    pen.save();
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
    pen.clip();
    if (details) details();
    pen.restore();
  }

  function dot(pen, x, y, size, color) {
    pen.beginPath();
    kit.circle(pen, x, y, size);
    pen.fillStyle = color;
    pen.fill();
  }

  // Woven stripes, wide and thin. fade makes them paler.
  function paintSarape(pen, x, y, w, h, fade) {
    const widths = [7, 3, 9, 3, 6, 4, 8, 3];
    for (let i = 0, at = 0; at < w; at += widths[i % 8], i++) {
      kit.box(pen, x + at, y, Math.min(widths[i % 8], w - at) + 0.4, h, fade ? soft(SARAPE[i % 8], fade) : SARAPE[i % 8]);
    }
  }

  // One sheet of cut paper, hanging from y = 0. The little shapes inside become holes.
  function traceSheet(ctx, half, tall, design) {
    ctx.moveTo(-half, 0);
    ctx.lineTo(half, 0);
    ctx.lineTo(half, tall);
    for (let i = 0; i < 4; i++) {
      const right = half - i * half / 2;
      ctx.quadraticCurveTo(right - half / 4, tall + half * 0.55, right - half / 2, tall);
    }
    ctx.closePath();
    const y = tall * 0.5, big = half * 0.42;
    if (design === 0) traceHeart(ctx, 0, y, big);
    if (design === 1) {                                                     // a flower
      for (let i = 0; i < 6; i++) kit.circle(ctx, Math.cos(i * kit.TAU / 6) * big, y + Math.sin(i * kit.TAU / 6) * big, big * 0.4);
      kit.circle(ctx, 0, y, big * 0.35);
    }
    if (design === 2) {                                                     // three diamonds
      for (const x of [-half * 0.5, 0, half * 0.5]) {
        const tip = x === 0 ? big : big * 0.6;
        kit.polygon(ctx, [x, y - tip, x + tip * 0.55, y, x, y + tip, x - tip * 0.55, y]);
      }
    }
  }

  // A monarch butterfly. size = how far one wing reaches. flap goes up and up with time.
  function drawMonarch(ctx, x, y, size, flap, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.scale(size / 24, size / 24);
    const open = 0.3 + 0.7 * Math.abs(Math.sin(flap));
    for (const way of [-1, 1]) {
      ctx.save();
      ctx.scale(way * open, 1);
      ctx.beginPath();                               // dark wings
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(5, -18, 25, -21, 24, -6);
      ctx.bezierCurveTo(23, 3, 10, 4, 0, 1);
      ctx.bezierCurveTo(16, 2, 21, 13, 11, 17);
      ctx.bezierCurveTo(4, 18, 1, 9, 0, 0);
      ctx.fillStyle = NIGHT;
      ctx.fill();
      ctx.beginPath();                               // orange glass in between
      ctx.ellipse(9, -7, 6.5, 3.2, -0.7, 0, kit.TAU);
      ctx.moveTo(22, -7);
      ctx.ellipse(17, -7, 4.6, 3.6, -0.4, 0, kit.TAU);
      ctx.moveTo(14, 9);
      ctx.ellipse(9, 9, 5.4, 4.2, 0.8, 0, kit.TAU);
      ctx.fillStyle = MARIGOLD;
      ctx.fill();
      ctx.beginPath();
      kit.circle(ctx, 22, -11, 1.1);
      kit.circle(ctx, 22, -3, 1.1);
      kit.circle(ctx, 14.5, 14, 1.1);
      ctx.fillStyle = LACE;
      ctx.fill();
      ctx.restore();
    }
    kit.line(ctx, 0, -7, 0, 8, 3.4, NIGHT);
    ctx.restore();
  }


  // ==========================================================
  //  2. PICTURES: things that stand on the grass behind you.
  //     Each one is painted once, on its own hidden canvas.
  // ==========================================================

  const pictures = {};

  function keepPicture(name, w, h, sharp, paint) {
    pictures[name] = { canvas: kit.hiddenCanvas(w, h, sharp, paint), w: w, h: h };
  }

  // x is the middle of the picture, foot is where it stands.
  function stamp(ctx, name, x, foot) {
    const p = pictures[name];
    ctx.drawImage(p.canvas, x - p.w / 2, foot - p.h, p.w, p.h);
  }

  function paintPictures(sharp) {
    keepPicture("ceiling", BAY, 300, sharp, paintCeiling);
    keepPicture("tentEnd", END_WIDE, 300, sharp, paintTentEnd);
    keepPicture("pole", 44, 140, sharp, paintPole);
    keepPicture("strand", 24, 104, sharp, paintStrand);
    for (let i = 0; i < 6; i++) keepPicture("sheet" + i, 40, 46, sharp, pen => paintSheet(pen, i));
    keepPicture("ofrenda", 460, 236, sharp, paintOfrenda);
    keepPicture("goldCalavera", 140, 172, sharp, pen => paintCalavera(pen, "#e2b140", "#8a4f7d", ["farOrange", "farPurple"]));
    keepPicture("orangeCalavera", 140, 172, sharp, pen => paintCalavera(pen, "#ee9a55", "#fbd98a", ["farOrange", "farGold"]));
    keepPicture("whiteCalavera", 140, 172, sharp, pen => paintCalavera(pen, "#fdf8ee", "#e98bb2", ["farOrange", "farPink"]));
    keepPicture("pinkCross", 92, 150, sharp, pen => paintCross(pen, "#f0a3c6", RED, TEAL));
    keepPicture("tealCross", 92, 150, sharp, pen => paintCross(pen, TEAL, PINK, GOLD));
    keepPicture("redCross", 92, 150, sharp, pen => paintCross(pen, RED, PINK, GOLD));
    keepPicture("greenCross", 92, 150, sharp, pen => paintCross(pen, GREEN, GOLD, GOLD));
    keepPicture("banda", 190, 150, sharp, paintBanda);
    keepPicture("facePaints", 190, 116, sharp, paintFacePaints);
    keepPicture("vegetables", 240, 200, sharp, paintVegetables);
    keepPicture("mats", 260, 58, sharp, paintMatsAndBalls);
  }

  // ---------- the altar: five wide steps full of flowers, candles and frames ----------

  function paintOfrenda(pen) {
    const middle = 230, foot = 230, stepTall = 30;
    const width = step => 440 - step * 76;
    for (let step = 0; step < 5; step++) {
      const w = width(step), top = foot - (step + 1) * stepTall;
      if (step % 2 === 0) paintSarape(pen, middle - w / 2, top, w, stepTall, 0.34);
      else kit.box(pen, middle - w / 2, top, w, stepTall, soft(step === 1 ? PURPLE : PINK, 0.4));
      kit.box(pen, middle - w / 2 - 3, top - 2, w + 6, 6, LACE);                  // a white cloth on every step
      for (let x = middle - w / 2 + 5; x < middle + w / 2; x += 10) dot(pen, x, top + 4, 5, LACE);
      kit.box(pen, middle + w / 2 - 14, top + 4, 14, stepTall - 4, "rgba(120, 60, 50, 0.14)");
    }
    paintFlowerArch(pen, middle, 104, 84, 88, 22, 9);
    paintCrossShape(pen, middle, 26, 56, 40, 13, soft(TEAL, 0.2));
    pen.beginPath();
    traceHeart(pen, middle, 45, 5);
    pen.fillStyle = soft(PINK, 0.1);
    pen.fill();
    for (let step = 4; step >= 0; step--) {
      const count = Math.floor(width(step) / 27), each = width(step) / count;
      for (let k = 0; k < count; k++) {
        paintOffering(pen, middle - width(step) / 2 + (k + 0.5) * each, foot - (step + 1) * stepTall - 2, (k + step * 2) % 4, k + step * 20);
      }
    }
    for (let x = 14; x < 450; x += 15) flower(pen, x, 227, 9, x % 4 === 0 ? "farGold" : "farOrange");
  }

  function paintOffering(pen, x, y, kind, n) {
    if (kind === 1) return paintWaxCandle(pen, x, y, 15 + kit.hash(n, 811) * 9);
    if (kind === 3) return paintFrame(pen, x, y, kit.hash(n, 812));
    flower(pen, x - 7, y - 5, 8, "farOrange");
    flower(pen, x + 7, y - 5, 8, "farOrange");
    flower(pen, x, y - 13, 8, kind === 0 ? "farOrange" : "farGold");
  }

  function paintWaxCandle(pen, x, y, tall) {
    kit.glow(pen, x, y - tall - 5, 15, "255, 214, 120", 0.7);
    kit.box(pen, x - 4, y - tall, 8, tall, "#fff6e0");
    kit.box(pen, x + 1, y - tall, 3, tall, "#f2dcb0");
    pen.beginPath();
    kit.oval(pen, x, y - tall - 5, 2.4, 5);
    pen.fillStyle = "#ffc957";
    pen.fill();
  }

  // A picture frame for someone we love. Just a warm shape inside.
  function paintFrame(pen, x, y, n) {
    kit.box(pen, x - 11, y - 27, 22, 27, soft(n < 0.5 ? "#b3703a" : "#d29a34", 0.2));
    kit.box(pen, x - 7.5, y - 23.5, 15, 20, "#f9e2b4");
    pen.beginPath();
    kit.oval(pen, x, y - 13.5, 4.6, 6.6);
    pen.fillStyle = "#eec183";
    pen.fill();
  }

  // Flowers in a half circle, standing on y.
  function paintFlowerArch(pen, x, y, wide, tall, count, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.PI + i / (count - 1) * Math.PI;
      flower(pen, x + Math.cos(a) * wide, y + Math.sin(a) * tall, i % 4 === 1 ? size + 2 : size, i % 3 === 1 ? "farGold" : "farOrange");
    }
  }

  // ---------- painted crosses ----------

  function paintCrossShape(pen, x, top, tall, wide, thick, color) {
    const arm = top + tall * 0.24;
    pen.beginPath();
    kit.roundBox(pen, x - thick / 2, top, thick, tall, 3);
    kit.roundBox(pen, x - wide / 2, arm, wide, thick, 3);
    pen.fillStyle = color;
    pen.fill();
  }

  function paintCross(pen, wood, heart, bloom) {
    kit.box(pen, 43, 116, 6, 34, soft("#a8683c"));
    paintCrossShape(pen, 46, 6, 122, 84, 27, soft(kit.darker(wood, 0.28), 0.24));     // a darker edge
    paintCrossShape(pen, 46, 9, 116, 78, 21, soft(wood, 0.2));
    for (let i = 0; i < 9; i++) dot(pen, 46 + (i % 2 ? 7.5 : -7.5), 64 + i * 6.4, 1.5, soft(bloom, 0.1));
    for (const [x, y] of [[17, 47], [75, 47], [46, 20], [46, 108]]) {
      for (let i = 0; i < 6; i++) dot(pen, x + Math.cos(i * kit.TAU / 6) * 4.6, y + Math.sin(i * kit.TAU / 6) * 4.6, 2.6, soft(bloom, 0.1));
      dot(pen, x, y, 2.4, soft(heart, 0.1));
    }
    const rings = [[13, bloom], [10, LACE], [7.5, heart]];
    for (const [size, color] of rings) {
      pen.beginPath();
      traceHeart(pen, 46, 48, size);
      pen.fillStyle = soft(color, 0.08);
      pen.fill();
    }
  }

  // ---------- big papier-mache calaveras: round, painted and smiling ----------

  function paintCalavera(pen, face, ring, crown) {
    plain(pen, () => kit.roundBox(pen, 36, 124, 68, 50, 6), soft(PINK), function () {
      paintSarape(pen, 36, 124, 68, 50, 0.3);                       // it sits on a stool with a striped cloth
      kit.box(pen, 36, 124, 68, 7, "rgba(90, 40, 50, 0.18)");
    });
    plain(pen, function () {
      pen.moveTo(22, 78);
      pen.bezierCurveTo(22, 18, 118, 18, 118, 78);
      pen.bezierCurveTo(118, 102, 103, 104, 100, 118);
      pen.quadraticCurveTo(97, 134, 70, 134);
      pen.quadraticCurveTo(43, 134, 40, 118);
      pen.bezierCurveTo(37, 104, 22, 102, 22, 78);
    }, face, function () {
      kit.roundShadow(pen, 60, 70, 56, 66, "rgba(120, 60, 60, 0.16)");
      dot(pen, 42, 58, 9, "rgba(255, 255, 255, 0.35)");
    });
    for (const x of [48, 92]) paintFlowerEye(pen, x, 84, ring);
    const dark = "#7a4a63";
    pen.save();                                                     // the nose is a small heart upside down
    pen.translate(70, 104);
    pen.rotate(Math.PI);
    pen.beginPath();
    traceHeart(pen, 0, 0, 5);
    pen.fillStyle = dark;
    pen.fill();
    pen.restore();
    paintStitchedSmile(pen, dark);
    for (const x of [33, 107]) for (let i = 0; i < 5; i++) dot(pen, x + Math.cos(i * kit.TAU / 5) * 4, 104 + Math.sin(i * kit.TAU / 5) * 4, 2, "#e98bb2");
    pen.beginPath();
    traceHeart(pen, 70, 62, 6);
    pen.fillStyle = "#d8638f";
    pen.fill();
    for (let i = 0; i < 11; i++) {                                  // the crown: leaves, then flowers
      const a = Math.PI * (1.1 + 0.8 * i / 10);
      dot(pen, 70 + Math.cos(a) * 55, 76 + Math.sin(a) * 50, 6, "#8fb27a");
    }
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.12 + 0.76 * i / 8);
      flower(pen, 70 + Math.cos(a) * 50, 74 + Math.sin(a) * 46, i === 4 ? 14 : 12, crown[i % 2]);
    }
  }

  function paintFlowerEye(pen, x, y, ring) {
    for (let i = 0; i < 12; i++) dot(pen, x + Math.cos(i * kit.TAU / 12) * 14, y + Math.sin(i * kit.TAU / 12) * 14, 4, ring);
    dot(pen, x, y, 13, "#6b4260");
    flower(pen, x, y, 10, "farOrange");
  }

  function paintStitchedSmile(pen, color) {
    pen.beginPath();
    pen.moveTo(46, 112);
    pen.quadraticCurveTo(70, 132, 94, 112);
    for (let i = 1; i < 8; i++) {
      const part = i / 8, x = 46 + part * 48, y = 112 + 40 * part * (1 - part);
      pen.moveTo(x, y - 3.5);
      pen.lineTo(x, y + 3.5);
    }
    pen.lineWidth = 2.2;
    pen.strokeStyle = color;
    pen.stroke();
  }

  // ---------- a tuba and a drum, waiting for the band ----------

  function paintBanda(pen) {
    const brass = soft("#dc9f2c", 0.12), shine = "#fbe2a0", shade = soft("#a8702a", 0.15);
    plain(pen, () => kit.roundBox(pen, 2, 130, 186, 22, 4), soft(RED), () => paintSarape(pen, 2, 130, 186, 22, 0.3));
    // the wide mouth of the tuba, then its round pipes
    pen.beginPath();
    pen.moveTo(54, 96);
    pen.bezierCurveTo(56, 58, 46, 32, 18, 20);
    pen.lineTo(104, 14);
    pen.bezierCurveTo(82, 34, 78, 60, 78, 96);
    pen.fillStyle = brass;
    pen.fill();
    kit.line(pen, 60, 88, 48, 36, 4, shine);
    pen.beginPath();
    pen.ellipse(61, 17, 43, 9, -0.07, 0, kit.TAU);
    pen.fillStyle = shade;
    pen.fill();
    for (const [size, thick] of [[31, 13], [15, 8]]) {
      for (const [color, w, lift] of [[brass, thick, 0], [shine, 2.5, -thick * 0.22]]) {
        pen.beginPath();
        kit.oval(pen, 70, 96 + lift, size, size * 0.92);
        pen.lineWidth = w;
        pen.strokeStyle = color;
        pen.stroke();
      }
    }
    for (let i = 0; i < 3; i++) kit.box(pen, 58 + i * 9, 76, 6, 24, i % 2 ? shine : "#f3cf80");
    // the drum
    kit.box(pen, 118, 84, 62, 40, soft(RED, 0.2));
    kit.box(pen, 166, 84, 14, 40, "rgba(90, 30, 40, 0.16)");
    pen.beginPath();
    for (let i = 0; i <= 6; i++) pen.lineTo(118 + i * 62 / 6, i % 2 ? 122 : 88);
    pen.lineWidth = 2;
    pen.strokeStyle = "#fbe8c4";
    pen.stroke();
    for (const y of [82, 120]) kit.box(pen, 114, y, 70, 6, soft(TEAL, 0.2));
    pen.beginPath();
    kit.oval(pen, 149, 82, 35, 7);
    pen.fillStyle = "#fff4dd";
    pen.fill();
    kit.line(pen, 136, 80, 168, 66, 3, soft("#a8683c"));
    dot(pen, 134, 80, 4.5, "#fff9ea");
  }

  // ---------- a table of face paints ----------

  function paintFacePaints(pen) {
    kit.box(pen, 16, 106, 7, 10, soft(NIGHT, 0.5));
    kit.box(pen, 167, 106, 7, 10, soft(NIGHT, 0.5));
    plain(pen, () => kit.roundBox(pen, 6, 46, 178, 64, 4), soft(PURPLE), function () {
      paintSarape(pen, 6, 46, 178, 64, 0.32);
      kit.box(pen, 6, 46, 178, 6, "rgba(90, 40, 50, 0.2)");
    });
    // a tilted tray, every square another color
    const paints = [RED, MARIGOLD, GOLD, GREEN, TEAL, "#4f86c6", PURPLE, PINK, LACE];
    pen.beginPath();
    kit.polygon(pen, [34, 14, 122, 14, 134, 46, 22, 46]);
    pen.fillStyle = soft(NIGHT, 0.4);
    pen.fill();
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 9; k++) {
        const wide = 88 + row * 8;
        kit.box(pen, 78 - wide / 2 + 3 + k * (wide - 4) / 9, 18 + row * 9, wide / 9 - 3, 6.5, soft(paints[(k + row * 2) % 9], 0.12));
      }
    }
    // brushes in a jar
    for (let i = 0; i < 4; i++) {
      kit.line(pen, 154, 40, 146 + i * 6, 12 + (i % 2) * 5, 2.4, soft("#a8683c"));
      dot(pen, 146 + i * 6, 11 + (i % 2) * 5, 3, soft(paints[i * 2], 0.1));
    }
    kit.box(pen, 145, 26, 18, 20, "rgba(255, 255, 255, 0.75)");
    kit.box(pen, 145, 34, 18, 12, "rgba(120, 190, 200, 0.6)");
  }

  // ---------- boxes of fresh vegetables under a dark canopy ----------

  function paintVegetables(pen) {
    const orange = soft("#e8692c", 0.2), cloth = "#a39a9c";
    for (const x of [18, 218]) kit.box(pen, x, 48, 5, 152, orange);
    kit.line(pen, 20, 60, 120, 40, 3, orange);
    kit.line(pen, 220, 60, 120, 40, 3, orange);
    pen.beginPath();
    pen.moveTo(8, 50);
    pen.quadraticCurveTo(80, 38, 120, 8);
    pen.quadraticCurveTo(160, 38, 232, 50);
    pen.lineTo(232, 62);
    pen.lineTo(8, 62);
    pen.fillStyle = cloth;
    pen.fill();
    pen.beginPath();
    kit.polygon(pen, [120, 8, 160, 34, 232, 50, 232, 62, 130, 62]);
    pen.fillStyle = "rgba(60, 30, 50, 0.13)";
    pen.fill();
    for (let i = 0; i < 9; i++) {
      const column = i % 3, row = Math.floor(i / 3);
      if (row === 2 && column === 1) continue;
      const x = 42 + column * 54, y = 172 - row * 32;
      if (row === 2 || column === 1 && row === 1) paintGreens(pen, x + 24, y + 2, i);
      kit.box(pen, x, y, 49, 29, column === 1 ? "#d3aa7c" : "#fbf5e6");
      kit.box(pen, x + 37, y, 12, 29, "rgba(90, 50, 50, 0.10)");
      kit.box(pen, x + 16, y + 6, 17, 5, "rgba(90, 50, 50, 0.22)");
      kit.box(pen, x + 8, y + 17, 26, 4, soft(GREEN, 0.35));
    }
  }

  function paintGreens(pen, x, y, n) {
    for (let k = 0; k < 8; k++) {
      const lean = (k - 3.5) * 5.6;
      kit.line(pen, x + lean, y + 4, x + lean * 1.25, y - 9 - kit.hash(n * 8 + k, 821) * 8, 5, k % 2 ? "#96bb74" : "#7fab69");
    }
  }

  // ---------- yoga mats on the grass, with pink balls ----------

  function paintMatsAndBalls(pen) {
    const mats = [[8, PURPLE], [92, TEAL], [176, "#5b8fc9"]];
    for (const [x, color] of mats) {
      pen.beginPath();
      kit.polygon(pen, [x + 14, 36, x + 80, 36, x + 68, 54, x - 4, 54]);
      pen.fillStyle = soft(color, 0.3);
      pen.fill();
      kit.box(pen, x + 14, 36, 66, 2, "rgba(255, 255, 255, 0.4)");
    }
    for (const [x, y, size] of [[52, 32, 14], [226, 34, 13]]) {
      plain(pen, () => kit.circle(pen, x, y, size), soft("#ee6fa5", 0.12), function () {
        kit.roundShadow(pen, x - 3, y - 4, size, size, "rgba(120, 30, 80, 0.18)");
        dot(pen, x - 5, y - 6, 3, "rgba(255, 255, 255, 0.6)");
      });
    }
    paintWaxCandle(pen, 146, 47, 10);
  }


  // ==========================================================
  //  3. THE PARK AND THE BIG WHITE TENT
  //  The still layers are the park. The tent moves with the
  //  closest layer: you walk up to it, and then you are inside.
  // ==========================================================

  const LOOP = 1600;             // park pictures repeat after this many pixels
  const NEAR = 0.42;             // how fast the closest layer moves
  const FOOT = 336;              // where background things stand on the grass
  const BAY = 400;               // from one tent pole to the next
  const TENT_START = 800;        // where the first pole is, counted in the closest layer
  const END_WIDE = 260;          // the open end of the tent, left of the first pole
  const CEILING_TOP = -70;       // the ceiling starts a little above the screen
  const EDGE = 276;              // the low edge of the ceiling, inside its own picture

  function buildLayers() {
    const layers = {
      clouds: kit.makeStrip(0, 240, 0.03, null, paintClouds),
      far: kit.makeStrip(150, 250, 0.09, "#dfdcb9", paintFarTrees),
      middle: kit.makeStrip(180, 330, 0.2, "#bccb91", paintPark),
      near: kit.makeStrip(290, 260, NEAR, "#a0b97c", paintGrass)
    };
    paintPictures((layers.near.canvas.width || 1604) / 1604);       // just as sharp as the layers
    return layers;
  }

  function paintClouds(pen) {
    for (let i = 0; i < 8; i++) {
      const y = 30 + kit.hash(i, 831) * 150, w = 190 + kit.hash(i, 832) * 220;
      kit.wrapped(i * LOOP / 8 + kit.hash(i, 833) * 60, w, function (x) {
        pen.fillStyle = i % 2 ? "rgba(255, 255, 255, 0.55)" : "rgba(212, 203, 190, 0.35)";
        pen.beginPath();
        kit.roundBox(pen, x - w / 2, y, w, 16, 8);
        kit.roundBox(pen, x - w * 0.24, y - 10, w * 0.5, 18, 9);
        pen.fill();
      });
    }
  }

  function paintFarTrees(pen) {
    const leaves = ["#ead3a0", "#e6c49d", "#d6d4aa", "#e2ca9c"];
    kit.paintHill(pen, 96, 12, 1.2, 250, "#e4dfbf");
    for (let i = 0; i < 40; i++) {
      kit.wrapped(i * LOOP / 40 + kit.hash(i, 841) * 16, 40, function (x) {
        kit.paintRoundTree(pen, x, kit.hillY(x, 96, 12, 1.2) + 6, 11 + kit.hash(i, 842) * 9, kit.pick(leaves, i, 843), "#d6c3a4");
      });
    }
    kit.paintHill(pen, 110, 10, 3.4, 250, "#dfdcb9");
  }

  // Yellow and rust trees, a path, lamps, and two more small tents far off.
  function paintPark(pen) {
    const leaves = ["#e9bd62", "#d58a62", "#e2a35c", "#a9bb84", "#edc977"];
    kit.paintHill(pen, 92, 14, 2.2, 330, "#cbd6a4");
    for (let i = 0; i < 17; i++) {
      kit.wrapped(i * LOOP / 17 + kit.hash(i, 851) * 34, 60, function (x) {
        kit.paintRoundTree(pen, x, kit.hillY(x, 92, 14, 2.2) + 8, 15 + kit.hash(i, 852) * 12, kit.pick(leaves, i, 853), "#ab8a76");
      });
    }
    for (const at of [430, 1180]) kit.wrapped(at, 90, x => paintSmallTent(pen, x, kit.hillY(x, 92, 14, 2.2) + 20));
    kit.paintHill(pen, 122, 10, 0.4, 330, "#c2cf98");
    pen.beginPath();
    for (let x = -10; x <= LOOP + 14; x += 10) pen.lineTo(x, kit.hillY(x, 134, 8, 1.4));
    pen.lineWidth = 9;
    pen.strokeStyle = "#e7dfc2";
    pen.stroke();
    kit.paintHill(pen, 146, 8, 3.1, 330, "#bccb91");
  }

  function paintSmallTent(pen, x, base) {
    for (const side of [-44, 41]) kit.box(pen, x + side, base - 28, 3, 30, "#e6dcc6");
    pen.beginPath();
    kit.polygon(pen, [x - 52, base - 26, x - 22, base - 46, x, base - 36, x + 22, base - 46, x + 52, base - 26, x + 52, base - 20, x - 52, base - 20]);
    pen.fillStyle = "#fffaf0";
    pen.fill();
  }

  // The closest grass, with a few petals on it. It stays calm, because you run in front of it.
  function paintGrass(pen) {
    kit.paintHill(pen, 20, 9, 0.9, 260, "#b3c88b");
    kit.paintHill(pen, 25, 9, 0.9, 260, "#a9c083");
    kit.paintHill(pen, 74, 12, 2.7, 260, "#a0b97c");
    for (let i = 0; i < 90; i++) {
      const y = 40 + kit.hash(i, 861) * 200;
      kit.wrapped(kit.hash(i, 862) * LOOP, 10, function (x) {
        pen.beginPath();
        if (i % 3 === 0) tracePetal(pen, x, y, 4, kit.hash(i, 863) * 3);
        else kit.polygon(pen, [x - 4, y, x - 2, y - 8, x, y, x + 2, y - 10, x + 4, y]);
        pen.fillStyle = i % 3 === 0 ? "#dfb068" : "#94af71";
        pen.fill();
      });
    }
  }

  // ---------- the tent ----------

  // Cloth slices fan out from a high spot (x, y) to the spots in the list.
  function paintCloth(pen, x, y, rim) {
    for (let i = 0; i + 1 < rim.length; i++) {
      const [ax, ay] = rim[i], [bx, by] = rim[i + 1];
      const high = Math.max(0, 1 - (ay + by) / 2 / EDGE);                     // darker up high, bright near the edge
      const cloth = kit.mix("#fef2d4", "#e4bf80", (i % 2 ? 0.12 : 0.36) + high * 0.36);
      pen.beginPath();
      kit.polygon(pen, [x, y, ax, ay, bx, by]);
      pen.fillStyle = cloth;
      pen.fill();
      pen.lineWidth = 1;
      pen.strokeStyle = cloth;
      pen.stroke();
    }
    for (const [rx, ry] of rim) {
      kit.line(pen, x, y, rx, ry, 1.8, "rgba(150, 100, 45, 0.20)");
      kit.line(pen, x - 1.6, y + 1, rx - 1.6, ry + 1, 1.2, "rgba(255, 255, 245, 0.5)");
    }
  }

  // One bay of the ceiling. The next bay starts where this one ends.
  function paintCeiling(pen) {
    const middle = BAY / 2, peak = 122;
    const rim = [[0, -4], [0, 100], [0, 196]];
    for (let x = 0; x <= BAY; x += BAY / 5) rim.push([x, EDGE]);
    rim.push([BAY, 196], [BAY, 100], [BAY, -4], [BAY * 0.66, -4], [BAY * 0.33, -4], [0, -4]);
    paintCloth(pen, middle, peak, rim);
    kit.glow(pen, middle, 206, 190, "255, 214, 130", 0.6);
    for (const [color, w] of [["#d9bf8f", 5], ["#f8ecd0", 1.8]]) {            // the frame that holds it up
      kit.line(pen, 0, EDGE - 8, middle, peak, w, color);
      kit.line(pen, BAY, EDGE - 8, middle, peak, w, color);
      kit.line(pen, middle * 0.5, 194, middle * 1.5, 194, w, color);
      kit.line(pen, middle, peak, middle, 194, w, color);
    }
    for (const left of [0, middle]) {
      for (let k = 0; k <= 14; k++) {
        const part = k / 14;
        flower(pen, left + part * middle, SWAG_TOP + SWAG_DIP * 4 * part * (1 - part), k % 5 === 2 ? 10 : 8.5, k % 5 === 2 ? "farGold" : "farOrange");
      }
    }
    paintEdge(pen, 0, BAY);
  }

  const SWAG_TOP = 204, SWAG_DIP = 26;       // the flower chain painted on the ceiling

  // The low edge of the tent: a white band with a row of lace.
  function paintEdge(pen, x, w) {
    kit.box(pen, x, EDGE - 11, w, 13, LACE);
    kit.box(pen, x, EDGE - 13, w, 2, "rgba(150, 100, 45, 0.16)");
    for (let left = x; left < x + w - 1; left += 40) {
      const middle = left + 20, y = EDGE + 1;
      pen.beginPath();
      pen.moveTo(middle + 20, y);
      pen.arc(middle, y, 20, 0, Math.PI);
      pen.closePath();
      kit.circle(pen, middle, y + 8, 2.6);
      for (let i = 0; i < 5; i++) kit.circle(pen, middle + Math.cos(i * Math.PI / 4) * 8, y + 7 + Math.sin(i * Math.PI / 4) * 6, 1.7);
      for (let i = 1; i < 7; i++) kit.circle(pen, middle + Math.cos(i * Math.PI / 7) * 16, y + Math.sin(i * Math.PI / 7) * 16, 1.4);
      pen.fillStyle = LACE;
      pen.fill("evenodd");
    }
  }

  // Where the tent begins: the roof sweeps down to a corner, and you can look inside.
  function paintTentEnd(pen) {
    function sweep() {
      pen.moveTo(22, EDGE - 4);
      pen.bezierCurveTo(100, 240, 190, 130, 232, -20);
    }
    function outline(w, color) {
      pen.beginPath();
      sweep();
      pen.lineWidth = w;
      pen.strokeStyle = color;
      pen.stroke();
    }
    outline(34, "#efe2c8");                                                  // the outside of the roof
    outline(26, "#f8efdc");
    plain(pen, function () {
      sweep();
      pen.lineTo(END_WIDE + 1, -20);
      pen.lineTo(END_WIDE + 1, EDGE);
      pen.lineTo(22, EDGE);
      pen.closePath();
    }, "#f7e4bb", function () {
      paintCloth(pen, 240, -14, [[20, EDGE], [68, EDGE], [116, EDGE], [164, EDGE], [212, EDGE], [END_WIDE + 2, EDGE], [END_WIDE + 2, 60]]);
    });
    outline(11, LACE);
    paintEdge(pen, 20, END_WIDE - 20);
  }

  // A white pole with marigolds winding around it: some behind, some in front.
  function paintPole(pen) {
    for (const front of [false, true]) {
      if (front) {
        kit.box(pen, 18, 0, 8, 140, LACE);
        kit.box(pen, 23, 0, 3, 140, "#e3d0a8");
      }
      for (let i = 0; i < 16; i++) {
        const a = i * 0.85;
        if ((Math.cos(a) > -0.2) === front) flower(pen, 22 + Math.sin(a) * 9, 8 + i * 8.4, front ? 9 : 7.5, i % 4 === 0 ? "farGold" : "farOrange");
      }
    }
  }

  function paintStrand(pen) {
    kit.line(pen, 12, 0, 12, 96, 1.4, "#c9a86a");
    for (let i = 0; i < 9; i++) flower(pen, 12, 8 + i * 11, i === 8 ? 10 : 8, i % 3 === 2 ? "farGold" : "farOrange");
  }

  function paintSheet(pen, i) {
    pen.translate(20, 2);
    pen.beginPath();
    traceSheet(pen, 17, 30, i % 3);
    pen.fillStyle = soft([PINK, PURPLE, TEAL, MARIGOLD, "#3f8f8f", "#c7407c"][i], 0.24);
    pen.fill("evenodd");
  }

  // ---------- the parts that move ----------

  // 0 in the day, 1 when the tent is all golden candlelight.
  function goldenLight(view) {
    return Math.max(0, Math.min(1, (view.x - GOLDEN_FROM) / (GOLDEN_FULL - GOLDEN_FROM)));
  }

  function drawTent(ctx, view, t) {
    const slide = kit.layerY(view, NEAR), top = CEILING_TOP + slide;
    const start = TENT_START - view.x * NEAR;
    if (start > -4 && start - END_WIDE < view.w) {
      ctx.drawImage(pictures.tentEnd.canvas, start - END_WIDE, top, END_WIDE + 1, 300);
      kit.line(ctx, start - END_WIDE + 22, top + EDGE - 6, start - END_WIDE - 44, FOOT + slide, 2, "#cdbb95");
      stamp(ctx, "pole", start - END_WIDE + 24, FOOT + slide);
    }
    kit.eachTile(view, NEAR, BAY, function (i, x) {
      if (i * BAY < TENT_START || x > view.w) return;
      ctx.drawImage(pictures.ceiling.canvas, x, top, BAY + 1, 300);
      stamp(ctx, "pole", x, FOOT + slide);
      if (i % 2 === 0) drawStrands(ctx, x, top, t, i);
      else drawPapers(ctx, x, top + 122, t, i);
    });
  }

  // Marigolds on strings, hanging from the ceiling and swaying a little.
  function drawStrands(ctx, x, top, t, i) {
    for (const [at, y] of [[60, 20], [100, 26], [140, 20], [260, 20], [300, 26], [340, 20]]) {
      ctx.save();
      ctx.translate(x + at, top + SWAG_TOP + y);
      ctx.rotate(Math.sin(t * 1.1 + i + at * 0.02) * 0.045);
      const size = at % 100 === 0 ? 0.8 : 0.6;
      ctx.drawImage(pictures.strand.canvas, -12 * size, 0, 24 * size, 104 * size);
      ctx.restore();
    }
  }

  // A long string of cut paper from pole to pole.
  function drawPapers(ctx, x, y, t, i) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + BAY / 2, y + 90, x + BAY, y);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#b99a68";
    ctx.stroke();
    for (let k = 0; k < 9; k++) {
      const part = (k + 0.5) / 9;
      ctx.save();
      ctx.translate(x + BAY * part, y + 180 * part * (1 - part) - 1);
      ctx.rotate((part - 0.5) * -0.35 + Math.sin(t * 1.8 + i + k * 0.9) * 0.07);
      ctx.drawImage(pictures["sheet" + (k * 5 + i) % 6].canvas, -20, -2, 40, 46);
      ctx.restore();
    }
  }

  // What stands where, counted in the closest layer. The bell is at about 4920.
  const SCENE = [
    ["vegetables", 170], ["mats", 410], ["goldCalavera", 668],
    ["facePaints", 960], ["pinkCross", 1110], ["banda", 1400],
    ["orangeCalavera", 1720], ["tealCross", 1850], ["ofrenda", 2270],
    ["mats", 2640], ["whiteCalavera", 2850], ["greenCross", 2990],
    ["facePaints", 3210], ["banda", 3480], ["redCross", 3640], ["goldCalavera", 3760],
    ["mats", 3980], ["pinkCross", 4170], ["orangeCalavera", 4290], ["ofrenda", 4560],
    ["whiteCalavera", 5090], ["greenCross", 5215], ["mats", 5400]
  ];
  const ALTAR_LIGHTS = [[-150, -52], [-64, -112], [0, -176], [70, -112], [156, -52]];

  function drawScene(ctx, view, t) {
    const foot = FOOT + kit.layerY(view, NEAR), warm = goldenLight(view);
    for (const [name, spot] of SCENE) {
      const x = spot - view.x * NEAR, half = pictures[name].w / 2;
      if (x + half < 0 || x - half > view.w) continue;
      stamp(ctx, name, x, foot + (name === "mats" ? 8 : 0));
      if (/Calavera/.test(name)) drawMonarch(ctx, x + 27, foot - 140, 13, Math.sin(t * 0.8 + spot) * 2 + 1.5, 0.35);
    }
    // golden light over everything, and then the candles glow through it
    if (warm > 0) {
      ctx.globalAlpha = 0.36 * warm;
      kit.box(ctx, 0, 0, view.w, view.h, "#cf7a2a");
      ctx.globalAlpha = 1;
    }
    for (const [name, spot] of SCENE) {
      const x = spot - view.x * NEAR;
      if (name !== "ofrenda" || x < -260 || x > view.w + 260) continue;
      ALTAR_LIGHTS.forEach(function ([dx, dy], i) {
        kit.glow(ctx, x + dx, foot + dy, 74, "255, 206, 110", 0.26 + 0.34 * warm + 0.06 * Math.sin(t * 4 + i * 2));
      });
    }
  }

  // Petals that float by, and two monarchs passing through.
  function drawDriftingPetals(ctx, view, t) {
    const wide = view.w + 80;
    for (let i = 0; i < 12; i++) {
      const along = kit.hash(i, 871) * wide + t * (16 + i * 2) - view.x * (0.5 + i * 0.02);
      const x = ((along % wide) + wide) % wide - 40;
      const y = (kit.hash(i, 872) * 560 + t * (15 + kit.hash(i, 873) * 12)) % 560 - 20 + Math.sin(t * 1.2 + i) * 12;
      ctx.beginPath();
      tracePetal(ctx, x, y, 5, Math.sin(t + i * 2) * 1.3 + i);
      ctx.fillStyle = i % 3 ? "#f3a552" : "#f9d078";
      ctx.fill();
    }
    for (let i = 0; i < 2; i++) {
      const along = i * 620 + 200 + t * (22 + i * 9) - view.x * 0.55;
      const x = ((along % wide) + wide) % wide - 40;
      drawMonarch(ctx, x, 220 + i * 40 + Math.sin(t * 1.4 + i * 3) * 26, 10, t * 7 + i, 0.5 + Math.sin(t * 1.4) * 0.3);
    }
  }

  const live = {
    back: drawTent,
    front(ctx, view, t) { drawScene(ctx, view, t); drawDriftingPetals(ctx, view, t); }
  };


  // ==========================================================
  //  4. NEW LOOKS FOR THINGS
  // ==========================================================

  // A flower shelf: striped cloth on top, cut paper below. Moving ones are carried by monarchs.
  function drawShelf(ctx, p, theme, t) {
    if (p.isPetals) return drawPetalStep(ctx, p, t || 0);
    const w = Math.max(40, p.w), time = t || 0;
    kit.begin(ctx, p.x, p.y);
    if (p.moving) for (const x of [-7, w + 7]) drawMonarch(ctx, x, 3, 25, time * 9 + x, x < 0 ? -0.25 : 0.25);
    const count = Math.max(2, Math.round((w - 10) / 25)), each = (w - 10) / count;
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate(5 + (i + 0.5) * each, 11);
      ctx.rotate(Math.sin(time * 2 + i + (p.homeX || 0)) * 0.05);
      ctx.beginPath();
      traceSheet(ctx, each / 2 - 1, 15, 2 - i % 3);
      ctx.fillStyle = PAPER[i % 4];
      ctx.fill("evenodd");
      ctx.lineWidth = 2;
      ctx.strokeStyle = NIGHT;
      ctx.stroke();
      ctx.restore();
    }
    kit.toy(ctx, function () { kit.roundBox(ctx, 0, 0, w, 14, 5); }, CREAM, 3, NIGHT, function () {
      paintSarape(ctx, 0, 0, w, 15);
      kit.box(ctx, 0, 9.5, w, 6, kit.SHADOW);
      kit.box(ctx, 4, 1.8, w - 8, 2.2, kit.SHINE);
    });
    if (!p.moving) for (const x of [2, w - 2]) flower(ctx, x, 9, 10, "orange");
    ctx.restore();
  }

  // The path that candles make: glowing marigold petals you can stand on.
  const petalStamps = {};

  function drawPetalStep(ctx, p, t) {
    const w = Math.round(p.w), grow = p.grow === undefined ? 1 : p.grow;
    if (!petalStamps[w]) petalStamps[w] = kit.hiddenCanvas(w + 24, 48, 2, pen => paintPetalStep(pen, w));
    const rise = (1 - grow) * (1 - grow) * 110;                         // they float up from below
    kit.begin(ctx, p.x, p.y + rise);
    ctx.globalAlpha *= Math.min(1, grow * 1.6);
    kit.glow(ctx, w / 2, 10, w * 0.78, "255, 190, 70", 0.55 + 0.12 * Math.sin(t * 2.4 + p.x));
    ctx.drawImage(petalStamps[w], -12, -8, w + 24, 48);
    for (let i = 0; i < 3; i++) {                                       // a few petals let go
      const part = (t * 0.4 + i / 3 + p.x * 0.01) % 1;
      ctx.globalAlpha = Math.min(1, grow) * (1 - part);
      ctx.beginPath();
      tracePetal(ctx, w * (0.2 + i * 0.3) + Math.sin(t * 2 + i) * 6, 24 + part * 34, 5, t + i);
      ctx.fillStyle = PETALS[i];
      ctx.fill();
    }
    ctx.restore();
  }

  function paintPetalStep(pen, w) {
    pen.translate(12, 8);
    for (let x = 12; x < w - 8; x += 12) {
      const low = Math.sin((x / w) * Math.PI) * 8;
      kit.inked(pen, () => tracePetal(pen, x, 10 + low, 9, 0.5 + x), PETALS[Math.round(x / 12) % 4], 2, NIGHT);
    }
    for (const part of [0.24, 0.5, 0.76]) flower(pen, w * part, 12, 10.5, part === 0.5 ? "gold" : "orange");
    for (let x = 7, i = 0; x <= w - 5; x += 11, i++) {                  // the flat top row, where you stand
      kit.inked(pen, () => tracePetal(pen, x, 5, 9, i % 2 ? 0.16 : -0.16), PETALS[(i * 3) % 4], 2.4, NIGHT);
      kit.line(pen, x - 4, 3, x + 3, 2.6, 1.6, "rgba(255, 255, 240, 0.7)");
    }
  }

  // A pink exercise ball. It squashes flat, then sends you up.
  function drawBall(ctx, s, t) {
    const press = Math.max(0, Math.min(1, s.squash || 0));
    const wobble = Math.sin((t || 0) * 34) * 3 * press;
    const half = 27 + press * 9 + wobble, tall = 19 - press * 9 - wobble * 0.5, y = -tall - 3;
    kit.begin(ctx, s.x, s.y);
    kit.toy(ctx, function () { kit.roundBox(ctx, -37, -6, 74, 6, 3); }, TEAL, 3, NIGHT, function () {
      kit.box(ctx, -37, -3, 74, 4, kit.SHADOW);
    });
    kit.toy(ctx, function () { kit.oval(ctx, 0, y, half, tall); }, "#f56aa6", 3, NIGHT, function () {
      kit.roundShadow(ctx, -6, y - 5, half, tall);
      for (const ring of [0.35, 0.68, 1]) {                             // the grooves around the ball
        ctx.beginPath();
        kit.oval(ctx, 0, y, half * ring - 2, tall);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = "#c9397b";
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(-half * 0.42, y - tall * 0.5, half * 0.24, tall * 0.18, -0.4, 0, kit.TAU);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fill();
    });
    ctx.restore();
  }

  // A crate of green vegetables. The tops peek out.
  function drawProduceCrate(ctx, b) {
    const w = b.w, h = b.h, wood = "#d79a56";
    const leeks = kit.hash(Math.round((b.homeX || b.x) / 44), 881) < 0.5;
    kit.begin(ctx, b.x, b.y);
    for (let i = 0; i < 5; i++) {
      const x = 7 + i * (w - 14) / 4, lean = (i - 2) * 2.4;
      if (leeks) {
        kit.line(ctx, x, 14, x + lean, -4, 8.6, NIGHT);
        kit.line(ctx, x, 14, x + lean, -4, 5, i % 2 ? "#4fae5c" : "#79c860");
        kit.line(ctx, x, 14, x + lean * 0.4, 6, 5, "#f3f7dc");
      } else {
        kit.inked(ctx, function () { kit.circle(ctx, x, 5 - (i % 2) * 3, 7.5); }, i % 2 ? "#3f9d55" : "#6cc05c", 2.6, NIGHT);
        kit.line(ctx, x - 3, 2 - (i % 2) * 3, x, -0.5 - (i % 2) * 3, 2, "#c9ee9c");
      }
    }
    kit.toy(ctx, function () { kit.roundBox(ctx, 1, 9, w - 2, h - 10, 3); }, kit.darker(wood, 0.5), 3, NIGHT, function () {
      for (let i = 0; i < 3; i++) {
        kit.box(ctx, 0, 9 + i * 12, w, 9.5, wood);
        kit.box(ctx, 0, 9.6 + i * 12, w, 2, kit.lighter(wood, 0.45));
      }
      for (const x of [0, w - 8]) kit.box(ctx, x, 9, 8, h, kit.darker(wood, x ? 0.26 : 0.1));
      ctx.beginPath();
      traceHeart(ctx, w / 2, 26, 5.5);
      ctx.fillStyle = RED;
      ctx.fill();
    });
    for (const x of [5, w - 5]) for (const y of [15, 38]) kit.rivet(ctx, x, y, 1.6);
    ctx.restore();
  }

  // A low wooden stage with a striped blanket over it.
  function drawStage(ctx, b) {
    const w = b.w, h = b.h, wood = "#c9824a";
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, function () { kit.roundBox(ctx, 0, 0, w, h, 5); }, wood, 3, NIGHT, function () {
      for (let x = 22; x < w; x += 24) kit.box(ctx, x, 12, 2, h, kit.darker(wood, 0.4));
      const left = w * 0.16, wide = w * 0.68, long = Math.min(h - 22, 52);
      paintSarape(ctx, left, 0, wide, long);
      for (let x = left + 3; x < left + wide; x += 6) kit.line(ctx, x, long, x, long + 6, 2, CREAM);
      kit.box(ctx, left, long - 9, wide, 3, NIGHT);
      kit.box(ctx, 0, 0, w, 3, kit.SHINE);
      kit.box(ctx, 0, 10, w, 4, kit.SHADOW);
      kit.box(ctx, w - 12, 0, 12, h, kit.SHADOW);
    });
    ctx.restore();
  }

  // The hidden treasures: rolled yoga mats, each with a marigold tucked in its strap.
  const MATS = [
    { mat: TEAL, strap: GOLD, inside: "#8fe0d6" },
    { mat: PINK, strap: CREAM, inside: "#ffb5d2" },
    { mat: PURPLE, strap: GOLD, inside: "#c9a4e6" }
  ];

  function drawRolledMat(ctx, m, t) {
    const time = t || 0, look = MATS[(m.i || 0) % 3];
    kit.begin(ctx, m.x, m.y + Math.sin(time * 2.2 + (m.i || 0)) * 2.5);
    ctx.save();
    ctx.rotate(-0.3);
    kit.toy(ctx, function () { kit.roundBox(ctx, -20, -9.5, 37, 19, 8); }, look.mat, 3, NIGHT, function () {
      kit.box(ctx, -21, 4, 42, 7, kit.SHADOW);
      kit.box(ctx, -15, -7, 26, 2.3, kit.SHINE);
      for (const x of [-13, 2]) kit.box(ctx, x, -10, 4, 21, look.strap);
    });
    kit.inked(ctx, function () { kit.oval(ctx, 15, 0, 7, 9.5); }, look.inside, 3, NIGHT);
    ctx.beginPath();                                                     // the rolled end, a little spiral
    for (let i = 0; i <= 16; i++) {
      const a = i * 0.72, r = 1 + i * 0.38;
      ctx.lineTo(15 + Math.cos(a) * r * 0.72, Math.sin(a) * r);
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
    flower(ctx, -5, -8, 9, "orange");
    ctx.restore();
    ctx.beginPath();                                                     // twinkles, because mats are rare
    for (let i = 0; i < 3; i++) {
      const a = time * 0.8 + i * kit.TAU / 3, size = 3.2 + 2 * Math.sin(time * 4 + i * 2);
      kit.star(ctx, Math.cos(a) * 26, Math.sin(a) * 24, 4, size, size * 0.3, 0);
    }
    ctx.fillStyle = "#fffbe0";
    ctx.fill();
    ctx.restore();
  }

  // ---------- the goal: a brass bell in an arch full of marigolds ----------

  let archPicture = null;

  function drawBellArch(ctx, b, t) {
    const time = t || 0, ring = Math.max(0, Math.min(1, b.ring || 0));
    if (!archPicture) archPicture = kit.hiddenCanvas(220, 250, 2, paintArch);
    kit.begin(ctx, b.x, b.y);
    kit.glow(ctx, 0, -120, 150, "255, 206, 110", 0.4 + 0.08 * Math.sin(time * 2));
    // cut paper across the top, on both sides of the bell
    [[-57, -168], [-34, -184], [34, -184], [57, -168]].forEach(function ([x, y], i) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 2.2 + i * 1.4) * (0.07 + ring * 0.25));
      ctx.beginPath();
      traceSheet(ctx, 10.5, 29, i % 3);
      ctx.fillStyle = PAPER[i];
      ctx.fill("evenodd");
      ctx.lineWidth = 2;
      ctx.strokeStyle = NIGHT;
      ctx.stroke();
      ctx.restore();
    });
    drawBrassBell(ctx, Math.sin(time * 11) * 0.4 * ring + Math.sin(time * 1.3) * 0.02);
    ctx.drawImage(archPicture, -110, -246, 220, 250);
    drawMonarch(ctx, 46, -222, 17, Math.sin(time * 0.9) * 2 + 1.5 + ring * time * 6, 0.3);
    if (ring > 0.02) drawRingLines(ctx, time, ring);
    ctx.restore();
  }

  // Two posts and a half circle, thick with flowers. Middle of the ground is (110, 246).
  function paintArch(pen) {
    const x = 110, foot = 246, wide = 80, tall = 126;
    function trace() {
      pen.moveTo(x - wide, foot - 10);
      pen.lineTo(x - wide, foot - tall);
      pen.arc(x, foot - tall, wide, Math.PI, 0);
      pen.lineTo(x + wide, foot - 10);
    }
    for (const [w, color] of [[23, NIGHT], [17, "#4c9a56"]]) {
      pen.beginPath();
      trace();
      pen.lineWidth = w;
      pen.strokeStyle = color;
      pen.stroke();
    }
    const long = (tall - 14) * 2 + wide * Math.PI;
    for (let i = 0, along = 0; along <= long; i++, along += 7.5) {
      const spot = onArch(along, x, foot - 14, wide, tall - 14), side = i % 2 ? 7 : -7;
      flower(pen, spot.x + spot.outX * side, spot.y + spot.outY * side, i % 5 === 0 ? 13 : 11.5, i % 4 === 1 ? "gold" : "orange");
    }
    for (const way of [-1, 1]) {                                        // two clay pots hold it up
      const px = x + way * wide;
      kit.toy(pen, () => kit.polygon(pen, [px - 21, foot - 22, px + 21, foot - 22, px + 15, foot, px - 15, foot]), "#d9713f", 3, NIGHT, function () {
        kit.box(pen, px + 5, foot - 24, 20, 26, kit.SHADOW);
        kit.box(pen, px - 22, foot - 13, 44, 3, CREAM);
      });
      kit.inked(pen, () => kit.roundBox(pen, px - 24, foot - 28, 48, 8, 3), "#ec8a54", 3, NIGHT);
    }
  }

  // A spot on the arch, and which way is out. "along" walks up, around and down again.
  function onArch(along, x, foot, wide, tall) {
    const curve = wide * Math.PI;
    if (along < tall) return { x: x - wide, y: foot - along, outX: -1, outY: 0 };
    if (along > tall + curve) return { x: x + wide, y: foot - tall + (along - tall - curve), outX: 1, outY: 0 };
    const a = Math.PI + (along - tall) / wide;
    return { x: x + Math.cos(a) * wide, y: foot - tall + Math.sin(a) * wide, outX: Math.cos(a), outY: Math.sin(a) };
  }

  function drawBrassBell(ctx, swing) {
    ctx.save();
    ctx.translate(0, -194);
    ctx.rotate(swing);
    kit.inkedLine(ctx, 0, 0, 0, 22, 4, RED);
    kit.inkedLine(ctx, 0, 60, -swing * 34, 98, 3, "#8a5a2c");
    kit.inked(ctx, function () { kit.circle(ctx, -swing * 34, 100, 6.5); }, "#a96a26", 3, NIGHT);
    kit.toy(ctx, function () {
      ctx.moveTo(-12, 20);
      ctx.bezierCurveTo(-32, 26, -22, 64, -38, 86);
      ctx.lineTo(38, 86);
      ctx.bezierCurveTo(22, 64, 32, 26, 12, 20);
      ctx.closePath();
    }, BRASS, 3, NIGHT, function () {
      ctx.beginPath();
      kit.polygon(ctx, [9, 14, 15, 90, 46, 90, 46, 14]);
      ctx.fillStyle = "#cf8a1f";
      ctx.fill();
      kit.line(ctx, -16, 34, -22, 68, 4.5, "#fff0ac");
      kit.box(ctx, -40, 71, 80, 3, "#a96a26");
      ctx.beginPath();
      traceHeart(ctx, 0, 51, 9);
      ctx.fillStyle = "#a96a26";
      ctx.fill();
    });
    kit.inked(ctx, function () { kit.roundBox(ctx, -42, 82, 84, 8, 4); }, "#ffd25e", 3, NIGHT);
    ctx.restore();
  }

  // Curved lines fly away from the bell when it rings.
  function drawRingLines(ctx, time, ring) {
    ctx.globalAlpha *= ring;
    for (let i = 0; i < 3; i++) {
      const size = 56 + ((time * 1.6 + i / 3) % 1) * 60;
      for (const middle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, -136, size, middle - 0.6, middle + 0.6);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fff3bd";
        ctx.stroke();
      }
    }
  }

  Art.addTheme("ddlm", colors, buildLayers, live, {
    platform: drawShelf, spring: drawBall, crate: drawProduceCrate, wall: drawStage, marble: drawRolledMat, bell: drawBellArch
  });


  // ==========================================================
  //  5. OFRENDA CANDLE: a tall candle in painted glass.
  //     Run past it and it lights, and it stays lit.
  //     Options:
  //       group   candles with the same number belong together
  //       path    give this to ONE candle of the group. A list of
  //               petal steps: [how far right, how far up, how wide],
  //               measured from that candle. They float up when the
  //               whole group is lit, and they stay.
  // ==========================================================

  const GLASS = [PINK, TEAL, PURPLE, RED, "#3f7fc4"];

  GADGETS.ofrendaCandle = {
    layer: "back",

    update(world, g, h, dt) {
      const close = Math.abs(h.x - g.x) < 30 && h.y < g.y + 20 && h.y > g.y - 110;
      if (close && !g.lit) lightCandle(world, g);
      if (g.lit) g.warm = Math.min(1, (g.warm || 0) + dt * 2.5);
      if (g.steps) growPath(world, g, dt);
    },

    draw: drawGlassCandle
  };

  function lightCandle(world, g) {
    g.lit = true;
    Sound.play("chime");
    burst(world, g.x, g.y - 68, 10, [GOLD, "#fff3bd", MARIGOLD]);
    const group = world.gadgets.filter(other => other.kind === "ofrendaCandle" && other.group === g.group);
    const lit = group.filter(candle => candle.lit).length;
    if (lit < group.length) return say(world, g.x, g.y - 100, lit + " of " + group.length);

    const maker = group.find(candle => candle.path);
    if (maker) startPath(world, maker);
    else say(world, g.x, g.y - 100, "All lit!");
    Sound.play("ribbon");
    for (const candle of group) burst(world, candle.x, candle.y - 60, 8, PETALS);
  }

  function startPath(world, g) {
    say(world, g.x, g.y - 100, "Petal path!");
    g.flow = 0;
    g.steps = g.path.map(function ([along, up, wide]) {
      const x = g.x + along, y = g.y - up;
      return { x, y, w: wide, homeX: x, homeY: y, slideX: 0, slideY: 0, dx: 0, dy: 0, isPetals: true, grow: 0 };
    });
  }

  // One step after another becomes a real platform.
  function growPath(world, g, dt) {
    g.flow += dt;
    g.steps.forEach(function (step, n) {
      if (g.flow < n * PATH_SPEED) return;
      if (!step.placed) {
        step.placed = true;
        world.platforms.push(step);
        Sound.play("bubble");
        burst(world, step.x + step.w / 2, step.y + 10, 5, PETALS);
      }
      step.grow = Math.min(1, step.grow + dt * 1.7);
    });
  }

  function drawGlassCandle(ctx, g, t) {
    const warm = g.warm || 0, glass = GLASS[((g.group || 1) - 1) % GLASS.length];
    const flicker = Math.sin(t * 9 + g.x) * 0.5 + Math.sin(t * 23 + g.x) * 0.3;
    kit.begin(ctx, g.x, g.y);
    if (warm > 0) kit.glow(ctx, 0, -52, 84 + flicker * 3, "255, 200, 96", 0.75 * warm);
    kit.inkedLine(ctx, 0, -56, 0, -66, 1.6, "#6b4a3a");                       // the wick
    kit.toy(ctx, function () { kit.roundBox(ctx, -14, -60, 28, 58, 6); }, kit.mix(glass, "#ffd27a", warm > 0.5 ? 0.3 : 0), 3, NIGHT, function () {
      kit.box(ctx, -14, -60, 28, 11, "#fff6df");                              // wax at the top
      kit.box(ctx, -14, -50, 28, 3, GOLD);
      kit.box(ctx, -14, -13, 28, 3, GOLD);
      ctx.beginPath();                                                        // a painted heart with rays
      kit.star(ctx, 0, -31, 12, 13, 9.5, 0);
      ctx.fillStyle = warm > 0 ? "#fff0b5" : GOLD;
      ctx.fill();
      ctx.beginPath();
      traceHeart(ctx, 0, -31, 6.5);
      ctx.fillStyle = glass === RED ? PURPLE : RED;
      ctx.fill();
      kit.box(ctx, 6, -60, 9, 60, kit.SHADOW);
      kit.box(ctx, -10, -57, 3, 46, kit.SHINE);
    });
    for (const x of [-15, 0, 15]) flower(ctx, x, -4, 8.5, x ? "orange" : "gold");
    if (warm > 0) drawFlame(ctx, 0, -64, warm, flicker);
    else drawInvite(ctx, t, g.x);
    ctx.restore();
  }

  function drawFlame(ctx, x, y, size, flicker) {
    for (const [wide, tall, color] of [[7, 19, MARIGOLD], [4, 12, "#fff3b0"]]) {
      ctx.beginPath();
      ctx.moveTo(x + flicker, y - tall * size);
      ctx.quadraticCurveTo(x + wide * 1.5 * size, y - 2, x, y + 2);
      ctx.quadraticCurveTo(x - wide * 1.5 * size, y - 2, x + flicker, y - tall * size);
      if (color === MARIGOLD) { ctx.lineWidth = 4; ctx.strokeStyle = NIGHT; ctx.stroke(); }
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  // A small twinkle over the wick says "light me".
  function drawInvite(ctx, t, seed) {
    const size = 4 + 2.5 * Math.sin(t * 3 + seed);
    ctx.beginPath();
    kit.star(ctx, 0, -78, 4, size, size * 0.3, 0);
    ctx.fillStyle = "#fffbe0";
    ctx.fill();
  }


  // ==========================================================
  //  6. PETAL SWIRL: run through the petals and they dance
  // ==========================================================

  GADGETS.petalSwirl = {
    layer: "front",

    update(world, g, h, dt) {
      g.swirl = Math.max(0, (g.swirl || 0) - dt);
      const ran = h.onGround && Math.abs(h.vx) > 140 && heroTouches(h, g.x, g.y - 6, 26, 8);
      if (!ran || g.swirl > 0) return;
      g.swirl = SWIRL_TIME;
      g.push = h.vx < 0 ? -1 : 1;
      Sound.play("paper");
    },

    draw(ctx, g, t) {
      if (!restingPetals) restingPetals = [kit.hiddenCanvas(120, 32, 2, paintLoosePetals), kit.hiddenCanvas(120, 32, 2, paintPetalHeap)];
      kit.begin(ctx, g.x, g.y);
      ctx.drawImage(restingPetals[0], -60, -28, 120, 32);                    // a few always stay on the grass
      if (g.swirl > 0) {
        const part = 1 - g.swirl / SWIRL_TIME;                               // 0 = just kicked, 1 = blown away
        for (let i = 0; i < 16; i++) drawDancingPetal(ctx, i, part, g.push, t);
      } else {
        ctx.drawImage(restingPetals[1], -60, -28, 120, 32);
      }
      ctx.restore();
    }
  };

  let restingPetals = null;      // two small pictures, painted once

  function paintLoosePetals(pen) {
    for (let i = 0; i < 9; i++) {
      const x = 60 + (kit.hash(i, 891) - 0.5) * 98, y = 25 - kit.hash(i, 892) * 4;
      kit.inked(pen, () => tracePetal(pen, x, y, 6.5, kit.hash(i, 893) * 3), PETALS[i % 4], 1.6, NIGHT);
    }
  }

  function paintPetalHeap(pen) {
    for (let i = 0; i < 20; i++) {
      const along = (i - 9.5) / 9.5, high = (1 - along * along) * 13 * kit.hash(i, 894);
      kit.inked(pen, () => tracePetal(pen, 60 + along * 34, 24 - high, 7, i), PETALS[i % 4], 1.6, NIGHT);
    }
  }

  // Around and up, wider and wider, until the wind has them.
  function drawDancingPetal(ctx, i, part, push, t) {
    const turn = i * 0.9 + part * 9 * push, wide = 14 + part * 40 + (i % 3) * 7;
    const x = Math.cos(turn) * wide + push * part * 60;
    const y = -8 - part * (70 + i * 6) + Math.sin(turn) * wide * 0.25;
    ctx.globalAlpha = 1 - part * part;
    ctx.beginPath();
    tracePetal(ctx, x, y, 7, turn + t * 3);
    ctx.fillStyle = PETALS[i % 4];
    ctx.fill();
    ctx.globalAlpha = 1;
  }


  // ==========================================================
  //  7. CUERVITO: a cheeky tin wind-up crow with a stolen flower.
  //     It struts, crouches when you come near, hops and flaps
  //     back. Bop it and the marigold drops back to the grass.
  // ==========================================================

  BADDIES.cuervito = {
    wide: 38, tall: 36, flies: false,

    move(world, e, h, dt) {
      e.wait = Math.max(0, (e.wait || 0) - dt);
      if (e.air) return flapBack(world, e, dt);
      if (e.crouch > 0) {
        e.crouch -= dt;
        if (e.crouch <= 0) hopAway(world, e, h);
        return;
      }
      const near = Math.abs(h.x - e.x) < CROW_SEES && Math.abs(h.y - e.y) < 120;
      if (near && e.wait === 0) {
        e.crouch = 0.24;                             // a tiny warning before the hop
        e.dir = h.x < e.x ? -1 : 1;
        return;
      }
      turnAtEdges(world, e);
      e.x += e.dir * 56 * dt;
      e.y = groundAt(world, e.x) ?? e.homeY;
    },

    meet(world, e, h) {
      const middle = e.y - 21;
      const fromAbove = !h.onGround && h.vy > 40 && h.y < middle + 14;
      if (!h.spinning && !h.drilling && !fromAbove) return false;            // the normal rules: ouch
      bopEnemy(world, e, h, middle);
      dropFlower(world, e);
      return true;
    },

    draw: drawCrow
  };

  function hopAway(world, e, h) {
    const away = h.x < e.x ? 1 : -1, landing = e.x + away * 100;
    const safe = groundAt(world, landing) !== null && groundAt(world, landing + away * 30) !== null
              && Math.abs(landing - e.homeX) < e.range + 110;
    e.hopX = safe ? away * 150 : 0;                  // no room? then straight up
    e.vy = -CROW_HOP;
    e.air = true;
    if (Math.abs(h.x - e.x) < 400) Sound.play("whoosh");
  }

  function flapBack(world, e, dt) {
    e.vy += 1150 * dt;
    e.x += e.hopX * dt;
    e.y += e.vy * dt;
    const ground = groundAt(world, e.x) ?? e.homeY;
    if (e.vy < 0 || e.y < ground) return;
    e.y = ground;
    e.air = false;
    e.wait = 1.3;
  }

  // The flower falls, and one more coin with it.
  function dropFlower(world, e) {
    const x = e.x + e.dir * 28;
    world.gadgets.push({ kind: "savedFlower", x, y: e.y - 28, homeX: x, homeY: e.y, vy: -240, vx: e.dir * 50, clock: 0 });
    dropCoins(world, e.x, e.y - 24, 1);
    burst(world, x, e.y - 28, 10, PETALS);
    say(world, e.x, e.y - 74, "Flower saved!");
  }

  // The marigold you saved. It lands softly and stays there.
  GADGETS.savedFlower = {
    layer: "front",
    update(world, g, h, dt) {
      if (g.landed) return;
      g.vy += 700 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      const ground = groundAt(world, g.x);
      if (ground !== null && g.vy > 0 && g.y > ground - 9) { g.y = ground - 9; g.landed = true; }
      if (g.y > g.homeY + 900) g.landed = true;
    },
    draw(ctx, g, t) {
      kit.glow(ctx, g.x, g.y, 26, "255, 200, 96", 0.4 + 0.1 * Math.sin(t * 3));
      flower(ctx, g.x, g.y, 12, "orange");
    }
  };

  function drawCrow(ctx, e, t) {
    const tin = "#4b4f96", light = "#7f86d0", low = e.crouch > 0 ? 0.84 : 1;
    const walking = !e.air && !(e.crouch > 0);
    const step = walking ? Math.sin(e.clock * 11) : 0;
    kit.begin(ctx, e.x, e.y);
    ctx.scale(e.dir < 0 ? -1 : 1, low);
    // legs: long proud steps, tucked up in the air
    for (const way of [-1, 1]) {
      const footX = 2 + way * (3 + step * 6), footY = e.air ? -7 : -1.5 - Math.max(0, way * step) * 4;
      kit.inkedLine(ctx, way * 3, -14, footX, footY, 2.6, MARIGOLD);
      kit.inkedLine(ctx, footX - 2, footY, footX + 6, footY, 2.6, MARIGOLD);
    }
    ctx.translate(0, walking ? -Math.abs(step) * 1.6 : 0);
    // three tail feathers
    [[-34, -36, TEAL], [-37, -29, PINK], [-35, -21, TEAL]].forEach(function ([x, y, color]) {
      kit.inked(ctx, function () {
        ctx.moveTo(-10, -26);
        ctx.quadraticCurveTo(x + 8, y - 6, x, y);
        ctx.quadraticCurveTo(x + 10, y + 4, -10, -18);
        ctx.closePath();
      }, color, 2.6, NIGHT);
    });
    kit.windUpKey(ctx, -7, -32, -0.35, e.clock * 5);
    // a round tin body with painted dots
    kit.toy(ctx, function () { kit.oval(ctx, 0, -21, 17, 12.5); }, tin, 3, NIGHT, function () {
      kit.roundShadow(ctx, -4, -25, 17, 12);
      ctx.beginPath();
      kit.oval(ctx, 9, -14, 11, 7);
      ctx.fillStyle = GOLD;
      ctx.fill();
      for (let i = 0; i < 4; i++) dot(ctx, 2 + i * 4.4, -15 + (i % 2) * 2.4, 1.3, RED);
      kit.line(ctx, -10, -29, 2, -31.5, 2.4, light);
    });
    drawCrowWing(ctx, e, light);
    drawCrowHead(ctx, e, t, tin, light);
    ctx.restore();
  }

  function drawCrowWing(ctx, e, color) {
    ctx.save();
    ctx.translate(-1, -25);
    ctx.rotate(e.air ? 0.9 + Math.sin(e.clock * 34) * 0.7 : 0.05);
    kit.toy(ctx, function () {
      ctx.moveTo(4, -3);
      ctx.quadraticCurveTo(-10, -9, -21, 3);
      ctx.lineTo(-14, 4);
      ctx.lineTo(-13, 9);
      ctx.lineTo(-6, 6);
      ctx.quadraticCurveTo(4, 9, 6, 1);
      ctx.closePath();
    }, color, 2.6, NIGHT, function () {
      kit.box(ctx, -22, 4, 30, 8, kit.SHADOW);
      dot(ctx, 0, 0.5, 2.2, GOLD);
    });
    ctx.restore();
  }

  function drawCrowHead(ctx, e, t, tin, light) {
    ctx.save();
    ctx.translate(13, -34);
    ctx.rotate(e.air ? -0.15 : Math.sin(e.clock * 11) * 0.07);              // it nods when it struts
    for (const lean of [-7, -2, 3]) kit.inkedLine(ctx, lean * 0.4 - 1, -8, lean - 3, -14.5, 2.4, PINK);
    kit.inked(ctx, function () { kit.polygon(ctx, [6, 0, 19, 1.5, 6, 6]); }, "#d9861f", 2.4, NIGHT);
    kit.toy(ctx, function () { kit.circle(ctx, 0, 0, 10); }, tin, 3, NIGHT, function () {
      kit.roundShadow(ctx, -2, -3, 10, 10);
      kit.line(ctx, -5, -6, 0, -7.6, 2.2, light);
    });
    flower(ctx, 21, 1, 9.5, "orange");                                      // the stolen marigold
    kit.inked(ctx, function () { kit.polygon(ctx, [6, -5, 21, 0, 6, 1.5]); }, GOLD, 2.4, NIGHT);
    kit.grumpyEye(ctx, 2.5, -2.5, 4.4, !e.dancing);
    ctx.restore();
  }


  // ==========================================================
  //  8. THE LEVEL
  // ==========================================================

  addLevel({
    id: "ddlm", world: "Studio Story", order: 8, name: "Día de los Muertos", year: "Fall 2026",
    card: "At La Villita Park, we remembered the people we love with marigolds, music and movement.",
    theme: "ddlm", music: "ddlm",

    build(t) {
      // ----- a pale morning in the park -----
      t.flat(640);
      t.gadget("petalSwirl", 240);
      t.coinRow(5, 290);
      t.gadget("petalSwirl", 550);

      // ----- the first two candles make a path to the coins -----
      t.flat(740);
      t.sign(60, "Light every candle.\nWatch the petals rise!");
      t.gadget("ofrendaCandle", 220, 0, { group: 1 });
      t.gadget("ofrendaCandle", 370, 0, { group: 1, path: [[80, 80, 88], [200, 150, 88], [320, 215, 110]] });
      t.coinRow(2, 473, 114);
      t.coinRow(2, 593, 184);
      t.coinRow(3, 703, 250);
      t.up(280, 80);
      t.coinRow(5, 40);

      // ----- meet the crow, all alone -----
      t.flat(560);
      t.sign(80, "A flower thief!\nBop it from above");
      t.baddie("cuervito", 350, 70);
      t.gap(150);
      t.coinArc(5, -20, 190, 70);

      // ----- under the tent: crates of vegetables -----
      t.flat(500);
      t.power(90, "glide");
      t.crates(240, 2, 2);
      t.coinRow(2, 262, 122);
      t.gadget("petalSwirl", 420);
      t.down(300, 110);
      t.coinRow(6, 30);

      // ----- a pink ball, two candles, the first mat -----
      t.flat(960);
      t.lantern(80);
      t.gadget("ofrendaCandle", 190, 0, { group: 2 });
      t.sign(320, "Bounce on\nthe pink ball");
      t.spring(440);
      t.platform(500, 225, 150);
      t.gadget("ofrendaCandle", 575, 225, { group: 2, path: [[95, 65, 88], [210, 130, 88], [325, 200, 96]] });
      t.coinRow(2, 687, 325);
      t.coinRow(2, 802, 390);
      t.marble(948, 470);
      t.baddie("cuervito", 720, 70);

      // ----- two flower shelves over a hole -----
      t.gap(400);
      t.platform(70, 20, 110);
      t.platform(240, 40, 110);
      t.coinRow(2, 104, 56);
      t.coinRow(2, 274, 76);
      t.flat(520);
      t.power(90, "band");
      t.pinata(230, 190);
      t.beetle(380, 70);

      // ----- the pretty one: a petal bridge over the whole valley -----
      t.flat(520);
      t.gadget("ofrendaCandle", 140, 0, { group: 3 });
      t.gadget("ofrendaCandle", 280, 0, { group: 3 });
      t.gadget("ofrendaCandle", 420, 0, {
        group: 3,
        path: [[90, 50, 92], [212, 105, 92], [334, 145, 92], [456, 160, 92], [578, 145, 92], [700, 80, 92]]
      });
      t.dip(780, 150);
      t.coinArc(12, 40, 660, 118, 80);
      t.coinRow(8, 210);

      // ----- monarchs carry you, and the second mat -----
      t.flat(370);
      t.lantern(90);
      t.gadget("petalSwirl", 250);
      t.gap(540);
      t.mover(100, 20, 130, 60, 0, 4.4);
      t.mover(350, 50, 130, 0, 50, 3.8);
      t.coinRow(3, 120, 80);
      t.coinRow(3, 373, 140);
      t.marble(415, 335);

      // ----- up on the little stage, then a candle high above -----
      t.flat(760);
      t.power(90, "splash");
      t.wall(230, 170, 75);
      t.gadget("ofrendaCandle", 315, 75, { group: 4 });
      t.sign(470, "Space twice\nto whirl higher");
      t.platform(540, 165, 120);
      t.gadget("ofrendaCandle", 600, 165, { group: 4, path: [[95, 65, 88], [210, 130, 88], [325, 195, 96]] });
      t.coinRow(2, 712, 265);
      t.coinRow(2, 827, 330);
      t.marble(973, 402);
      t.gap(200);
      t.coinArc(5, -10, 220, 70);

      // ----- a hill, and two crows at once -----
      t.flat(260);
      t.power(130, "breath");
      t.hill(520, 110);
      t.coinRow(9, 80);
      t.flat(680);
      t.baddie("cuervito", 220, 50);
      t.pinata(400, 200);
      t.baddie("cuervito", 590, 40);

      // ----- the last walk, all candlelight -----
      t.down(320, 90);
      t.coinRow(6, 40);
      t.flat(1000);
      t.sign(60, "We remember you,\ncon cariño");
      for (let i = 0; i < 5; i++) t.gadget("ofrendaCandle", 200 + i * 110, 0, { group: 5 });
      t.gadget("petalSwirl", 255);
      t.gadget("petalSwirl", 475);
      t.goal(760);
    }
  });
})();
