// ============================================================
//  STUDIO STORY 4: GRADUATION NIGHT (August 2026)
//  The same studio as story 3, but now it is evening. The room
//  glows pink, candles line the mirrors, and then we dance.
//
//  In this file:
//    1. the numbers and colors you can play with
//    2. the glowing room behind you
//    3. new looks: diploma folders, balloons, parcels, mats, the arch
//    4. DISCO BALL, it throws steps made of light (a gadget)
//    5. CANDLE ROW, candles that light up as you pass (a gadget)
//    6. GLOBO, a runaway balloon with a wind-up fan (a baddie)
//    7. the level
// ============================================================

(function () {
  const kit = Art.kit;


  // ==========================================================
  //  1. NUMBERS AND COLORS
  // ==========================================================

  const LIGHT_TIME = 8;        // seconds that the steps of light stay
  const BLINK_TIME = 1.8;      // they blink this long before they go out
  const GLOBO_BOUNCE = 1040;   // how hard Globo throws you up
  const GLOBO_DRILL = 1140;    // even harder if you drill onto it
  const FLAT_TIME = 5;         // seconds until a popped Globo is full again

  const NIGHT = "#2a1433", PLUM = "#3a2748", GOLD = "#f6c445", HONEY = "#d9922b";
  const CREAM = "#fff3e4", BLUSH = "#f7a3c1", VIOLET = "#8f62c9", TEAL = "#1f9d9f";
  const ORANGE = "#f0862a", KRAFT = "#cf9a63";
  const HIDDEN = "rgba(0, 0, 0, 0)";          // see-through: no grass grows indoors
  const CANDLE_LIGHT = "255, 206, 92";        // colors for kit.glow: red, green, blue
  const PARTY_LIGHT = "255, 226, 240";

  const colors = {
    ink: NIGHT,
    sky: "#f2b4cc",
    skyStops: ["#dba0cb", "#f0b2cd", "#fbcbd7", "#e59ebd"],    // white walls in pink light
    sun: "#fff0f4", sunX: 0.5, sunY: 170, sunSize: 0,
    haze: "rgba(255, 196, 220, 0.09)",
    // the dark studio floor, with a pink edge where the light lands
    marks: "none",
    cap: "#6b5a78", capLight: "#ffbfd6", capDark: GOLD, trim: "#58496a",    // capDark: loose petals
    groundTop: "#4b2f58", groundMid: "#3f274c", groundDeep: "#331f40",
    buried: "#664676", plant: HIDDEN, flower: HIDDEN,
    stone: "#e9c6d8", stoneLight: "#fbe3ec", stoneDark: "#c79bbb", mortar: "#7d5580",
    plank: PLUM, clothA: CREAM, clothB: BLUSH
  };

  // Things far away melt into the pink air. 0 is the real color, 1 is all air.
  function pale(color, howMuch) { return kit.mix(color, "#f1bcd1", howMuch); }

  function fillShape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }


  // ==========================================================
  //  2. THE GLOWING ROOM
  //  From back to front: washes of light, the ceiling, the wall
  //  of mirrors with its candles, then things on the floor.
  // ==========================================================

  const LOOP = 1600;                          // background pictures repeat after this
  const MIRRORS = [[40, 660], [900, 560]];    // where each mirror starts, and how wide it is
  const MIRROR_TOP = 74, FOOT = 243;          // top and bottom of the mirror wall, in its own picture
  const FLOOR = 205;                          // where the floor starts in the nearest picture
  const candles = [];                         // where the wall candles are, so they can flicker

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 380, 0.03, null, paintWashes),
      far: kit.makeStrip(-90, 250, 0.09, null, paintCeiling),
      middle: kit.makeStrip(40, 320, 0.2, "#a27a9c", paintMirrorWall),
      near: kit.makeStrip(100, 300, 0.42, "#7f6088", paintNearThings)
    };
  }

  // A soft round light, bright in the middle.
  function softLight(pen, x, y, size, rgb, strength) {
    const light = pen.createRadialGradient(x, y, 2, x, y, size);
    light.addColorStop(0, "rgba(" + rgb + ", " + strength + ")");
    light.addColorStop(1, "rgba(" + rgb + ", 0)");
    pen.fillStyle = light;
    pen.fillRect(x - size, y - size, size * 2, size * 2);
  }

  // Pink light in the middle of the wall, violet in the corners. It slides very slowly.
  function paintWashes(pen) {
    for (let i = 0; i < 2; i++) {
      kit.wrapped(i * 800, 400, x => softLight(pen, x, 200, 400, "134, 96, 205", 0.8));
      kit.wrapped(i * 800 + 400, 400, x => softLight(pen, x, 190, 400, "255, 238, 242", 0.95));
    }
  }

  // ---------- the ceiling ----------

  function paintCeiling(pen) {
    kit.box(pen, 0, 0, LOOP + 4, 162, "#e3bdd6");
    for (let i = 0; i < 16; i++) kit.box(pen, i * 100 + 30, 0, 9, 158, "#d9b0cd");      // roof beams
    paintDuct(pen, 90, 17, 90);
    paintDuct(pen, 113, 38, 124);
    kit.box(pen, 0, 156, LOOP + 4, 6, "#f8dfe9");
    kit.box(pen, 0, 162, LOOP + 4, 4, "rgba(140, 80, 140, 0.14)");
    for (let i = 0; i < 4; i++) kit.wrapped(i * 400 + 200, 80, x => paintDomeLamp(pen, x, 189));
    paintFarBall(pen, 802, 189, 14);
  }

  // A fat round air duct made of silver rings.
  function paintDuct(pen, top, fat, ring) {
    const shades = ["#c79fc4", "#fbeaf2", "#e6c6dc", "#c49abf", "#a980ac"];
    const metal = pen.createLinearGradient(0, top, 0, top + fat);
    shades.forEach((color, i) => metal.addColorStop(i / 4, color));
    pen.fillStyle = metal;
    pen.fillRect(0, top, LOOP + 4, fat);
    const count = Math.round(LOOP / ring), each = LOOP / count;
    for (let i = 0; i < count; i++) {
      kit.box(pen, i * each + 12, top - 1.5, 4, fat + 3, "#d6b0d0");
      kit.box(pen, i * each + 16, top, 1.6, fat, "rgba(110, 60, 120, 0.28)");
      if (fat > 30 && i % 3 === 1) {                                                     // a vent where the air comes out
        kit.box(pen, i * each + 42, top + fat - 13, 48, 9, "#9b729f");
        for (let k = 0; k < 6; k++) kit.box(pen, i * each + 45 + k * 7.6, top + fat - 12, 4, 7, "#d9b7d3");
      }
    }
  }

  function paintDomeLamp(pen, x, y) {
    softLight(pen, x, y + 8, 74, "255, 246, 226", 0.75);
    kit.box(pen, x - 1.2, 154, 2.4, y - 166, "#a981aa");
    fillShape(pen, "#cfa6c8", function () { pen.moveTo(x - 25, y + 4); pen.bezierCurveTo(x - 23, y - 18, x + 23, y - 18, x + 25, y + 4); pen.closePath(); });
    fillShape(pen, "#eccfe0", function () { pen.moveTo(x - 25, y + 4); pen.bezierCurveTo(x - 23, y - 18, x - 4, y - 14, x - 6, y + 4); pen.closePath(); });
    fillShape(pen, "#fffaf0", function () { kit.oval(pen, x, y + 5, 23, 5); });
  }

  // A small, sleepy disco ball far away. The one you can hit has a dark outline.
  function paintFarBall(pen, x, y, size) {
    kit.box(pen, x - 1, 154, 2, y - 156, "#b48cb4");
    fillShape(pen, "#d8b6d6", function () { kit.circle(pen, x, y, size); });
    for (let row = -2; row <= 2; row++) {
      for (let k = -2; k <= 2; k++) {
        const px = x + k * 5.2 * (1 - Math.abs(row) * 0.13), py = y + row * 5;
        if (Math.hypot(px - x, py - y) > size - 3) continue;
        kit.box(pen, px - 2, py - 2, 4, 4, (row + k) % 2 === 0 ? "#fdf0f6" : "#e9cfe2");
      }
    }
  }

  // ---------- the wall of mirrors ----------

  function paintMirrorWall(pen) {
    candles.length = 0;
    const floor = pen.createLinearGradient(0, FOOT, 0, 320);
    floor.addColorStop(0, "#bd8fab");
    floor.addColorStop(1, "#a27a9c");
    pen.fillStyle = floor;
    pen.fillRect(0, FOOT, LOOP + 4, 80);
    paintFringe(pen, 726, 148);
    paintPaperMonarchs(pen);
    for (const [left, wide] of MIRRORS) paintMirror(pen, left, wide);
    kit.box(pen, 0, FOOT - 7, LOOP + 4, 7, "#f3cedd");
    kit.box(pen, 0, FOOT - 1, LOOP + 4, 2, "rgba(110, 60, 110, 0.25)");
    for (const [left, wide] of MIRRORS) paintCandleLine(pen, left + 12, wide - 24);
  }

  function paintMirror(pen, left, wide) {
    const tall = FOOT - MIRROR_TOP - 7;
    pen.save();
    pen.beginPath();
    pen.rect(left, MIRROR_TOP, wide, tall);
    pen.clip();
    const glass = pen.createLinearGradient(0, MIRROR_TOP, 0, FOOT);
    ["#dcabd3", "#f9d3e0", "#fde3e8", "#e6abc5"].forEach((color, i) => glass.addColorStop(i / 3, color));
    pen.fillStyle = glass;
    pen.fillRect(left, MIRROR_TOP, wide, tall);
    paintReflection(pen, left, wide);
    pen.restore();
    kit.box(pen, left - 3, MIRROR_TOP - 4, wide + 6, 5, "#8d5b89");        // the dark edge on top
    for (let x = left + 140; x < left + wide - 40; x += 140) kit.box(pen, x, MIRROR_TOP, 2, tall, "rgba(130, 80, 140, 0.3)");
  }

  // The other side of the room, backwards and very faint.
  function paintReflection(pen, left, wide) {
    kit.line(pen, left - 5, MIRROR_TOP + 24, left + wide + 5, MIRROR_TOP + 12, 13, "#e3b9d4");
    kit.line(pen, left - 5, MIRROR_TOP + 21, left + wide + 5, MIRROR_TOP + 9, 3.5, "#fdebf2");
    kit.box(pen, left + wide * 0.6, MIRROR_TOP + 62, 52, 76, "#cfa7dc");      // a door to the violet hallway
    kit.box(pen, left + wide * 0.6 + 6, MIRROR_TOP + 68, 40, 70, "#dcbce6");
    softLight(pen, left + wide * 0.3, MIRROR_TOP + 60, 120, "255, 250, 250", 0.8);
    kit.box(pen, left, FOOT - 48, wide, 48, "#c795b4");
    kit.box(pen, left, FOOT - 48, wide, 2, "#efc4d6");
    for (let i = 0; i < 5; i++) {
      const x = left + wide * (i + 0.6) / 5.2, size = 8 + kit.hash(i, 701) * 5;
      fillShape(pen, i % 2 ? "#ecd0a6" : "#f8e1ea", function () { kit.circle(pen, x, FOOT - 44 + kit.hash(i, 702) * 8, size); });
    }
    for (let x = left + 14; x < left + wide - 8; x += 19) {                    // candle flames, seen twice
      fillShape(pen, "rgba(255, 220, 120, 0.7)", function () { kit.oval(pen, x, FOOT - 17 - kit.hash(x, 703) * 6, 3.4, 7); });
    }
    pen.fillStyle = "rgba(255, 255, 255, 0.24)";
    for (let i = 0; i < 3; i++) {
      const x = left + wide * (i * 0.33 + 0.12);
      pen.beginPath();
      kit.polygon(pen, [x + 60, MIRROR_TOP, x + 88, MIRROR_TOP, x + 8, FOOT, x - 20, FOOT]);
      pen.fill();
    }
  }

  // Rows of little candles on the floor, right at the foot of the mirrors.
  function paintCandleLine(pen, left, wide) {
    const count = Math.floor(wide / 19);
    for (let i = 1; i < count; i += 3) softLight(pen, left + i * 19, FOOT + 4, 44, CANDLE_LIGHT, 0.62);
    for (let i = 0; i < count; i++) {
      const x = left + i * 19 + kit.hash(i + left, 711) * 8;
      const tall = 9 + kit.hash(i + left, 712) * 12, base = FOOT + 6 + kit.hash(i + left, 713) * 6;
      paintWallCandle(pen, x, base, 6.5 + kit.hash(i, 714) * 3.5, tall);
      if (i % 3 === 1) candles.push({ x: x, y: base - tall - 4, n: candles.length });
    }
  }

  function paintWallCandle(pen, x, base, wide, tall) {
    fillShape(pen, "#fbcf55", function () { kit.roundBox(pen, x - wide / 2, base - tall, wide, tall, 2); });
    kit.box(pen, x - wide / 2, base - tall, wide, tall * 0.4, "#ffeb9a");
    fillShape(pen, "#fffce6", function () { kit.oval(pen, x, base - tall - 4.5, 2.3, 4.6); });
  }

  // A curtain of shiny gold strips.
  function paintFringe(pen, left, wide) {
    const golds = [pale("#f0b94a", 0.22), pale("#d99a35", 0.26), pale("#ffe08a", 0.16), pale("#c9852c", 0.3)];
    softLight(pen, left + wide / 2, 130, 130, "255, 224, 150", 0.55);
    for (let i = 0; i < wide / 4; i++) {
      const x = left + i * 4, sway = Math.sin(i * 0.8) * 2.5;
      pen.beginPath();
      pen.moveTo(x, 40);
      pen.quadraticCurveTo(x + sway * 2, 140, x + sway, FOOT - 12 - kit.hash(i, 721) * 7);
      pen.lineWidth = 4.4;
      pen.strokeStyle = golds[Math.floor(kit.hash(i, 722) * 4)];
      pen.stroke();
    }
    for (let i = 0; i < 34; i++) {                                              // tiny sparks on the gold
      kit.box(pen, left + kit.hash(i, 723) * wide, 50 + kit.hash(i, 724) * 170, 2, 7, "rgba(255, 252, 226, 0.85)");
    }
    kit.box(pen, left - 8, 34, wide + 14, 6, "#a87a9f");
  }

  // Paper monarch butterflies climb the wall next to the mirrors.
  function paintPaperMonarchs(pen) {
    const spots = [[1492, 196, 0.8], [1518, 164, 0.95], [1552, 140, 0.8], [1512, 118, 0.7], [1562, 92, 1], [1530, 70, 0.75]];
    spots.forEach(function ([x, y, size], i) {
      drawMonarch(pen, x, y, size, 0.75 + kit.hash(i, 731) * 0.25, (kit.hash(i, 732) - 0.5) * 1.2, 0.3);
    });
  }

  // ---------- things on the floor, closer to us ----------

  function paintNearThings(pen) {
    const floor = pen.createLinearGradient(0, FLOOR, 0, 300);
    floor.addColorStop(0, "#9a7496");
    floor.addColorStop(1, "#7f6088");
    pen.fillStyle = floor;
    pen.fillRect(0, FLOOR, LOOP + 4, 96);
    kit.box(pen, 0, FLOOR, LOOP + 4, 2.5, "#c496b2");
    pen.fillStyle = "rgba(255, 208, 224, 0.13)";                                 // the shiny floor mirrors the lights
    for (let i = 0; i < 8; i++) {
      pen.beginPath();
      kit.polygon(pen, [i * 200 + 60, FLOOR + 3, i * 200 + 120, FLOOR + 3, i * 200 + 90, 300, i * 200 + 20, 300]);
      pen.fill();
    }
    const base = FLOOR + 12;
    paintLeafyPlant(pen, 96, base, 1);
    paintLooseBalloon(pen, 226, base + 2, 17, "#fff6f4");
    paintLooseBalloon(pen, 262, base + 5, 14, GOLD);
    paintDiplomaTable(pen, 400, base);
    paintBouquet(pen, 556, base, 1, 0.42);
    paintKettlebells(pen, 690, base);
    paintBalloonBunch(pen, 852, base);
    paintLeafyPlant(pen, 1010, base, 0.84);
    paintBowls(pen, 1140, base);
    paintBouquet(pen, 1278, base, 0.86, -0.4);
    paintBouquet(pen, 1312, base + 3, 1, 0.3);
    paintLooseBalloon(pen, 1430, base + 4, 16, GOLD);
    paintSunflowerVase(pen, 1520, base);
  }

  function paintLeafyPlant(pen, x, base, scale) {
    pen.save();
    pen.translate(x, base);
    pen.scale(scale, scale);
    const leaf = pale("#3f7f62", 0.36);
    for (let i = 0; i < 9; i++) {
      const lean = (i - 4) / 4, tipX = lean * 66, tipY = -178 + Math.abs(lean) * 84 + (i % 2) * 16;
      paintLeaf(pen, lean * 9, -38, tipX, tipY, 15, i % 2 ? leaf : kit.darker(leaf, 0.12));
    }
    fillShape(pen, pale("#ffffff", 0.35), function () { kit.polygon(pen, [-26, -46, 26, -46, 19, 0, -19, 0]); });
    fillShape(pen, pale("#c9a6cf", 0.2), function () { kit.polygon(pen, [6, -46, 26, -46, 19, 0, 4, 0]); });
    pen.restore();
  }

  function paintLeaf(pen, x1, y1, x2, y2, fat, color) {
    const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2 - 14;
    fillShape(pen, color, function () {
      pen.moveTo(x1, y1);
      pen.quadraticCurveTo(midX - fat, midY, x2, y2);
      pen.quadraticCurveTo(midX + fat, midY + 8, x1, y1);
    });
    pen.beginPath();
    pen.moveTo(x1, y1);
    pen.quadraticCurveTo(midX, midY + 4, x2, y2);
    pen.lineWidth = 1.5;
    pen.strokeStyle = kit.lighter(color, 0.22);
    pen.stroke();
  }

  function paintLooseBalloon(pen, x, base, size, color) {
    const soft = pale(color, 0.22), y = base - size;
    fillShape(pen, "rgba(70, 35, 80, 0.2)", function () { kit.oval(pen, x + 4, base, size, 4); });
    fillShape(pen, kit.darker(soft, 0.12), function () { kit.circle(pen, x, y, size); });
    fillShape(pen, soft, function () { kit.circle(pen, x - size * 0.12, y - size * 0.12, size * 0.84); });
    fillShape(pen, "rgba(255, 255, 255, 0.75)", function () { kit.oval(pen, x - size * 0.38, y - size * 0.42, size * 0.2, size * 0.28); });
    fillShape(pen, kit.darker(soft, 0.12), function () { kit.polygon(pen, [x + size - 2, y + 3, x + size + 5, y + 1, x + size + 4, y + 8]); });
  }

  // Three balloons tied to a little weight.
  function paintBalloonBunch(pen, x, base) {
    for (const [dx, dy, color] of [[-20, -116, "#fff6f4"], [20, -124, GOLD], [0, -152, BLUSH]]) {
      kit.line(pen, x, base - 8, x + dx, base + dy + 20, 1.6, "#c792b3");
      const soft = pale(color, 0.24);
      fillShape(pen, kit.darker(soft, 0.1), function () { kit.oval(pen, x + dx, base + dy, 19, 23); });
      fillShape(pen, soft, function () { kit.oval(pen, x + dx - 2.5, base + dy - 3, 15.5, 19); });
      fillShape(pen, "rgba(255, 255, 255, 0.7)", function () { kit.oval(pen, x + dx - 8, base + dy - 10, 3.4, 5.4); });
    }
    fillShape(pen, pale(VIOLET, 0.3), function () { kit.roundBox(pen, x - 11, base - 14, 22, 14, 4); });
  }

  // A white table with black folders, gold on their edges, waiting to be handed out.
  function paintDiplomaTable(pen, x, base) {
    const cloth = pale("#ffffff", 0.3), black = pale(PLUM, 0.22);
    fillShape(pen, cloth, function () { kit.polygon(pen, [x - 72, base - 44, x + 72, base - 44, x + 78, base, x - 78, base]); });
    for (let i = 0; i < 6; i++) kit.box(pen, x - 60 + i * 23, base - 40, 3, 38, "rgba(190, 130, 180, 0.35)");
    kit.box(pen, x - 76, base - 48, 152, 7, pale("#ffffff", 0.12));
    for (let i = 0; i < 5; i++) {
      const left = x - 58 + kit.hash(i, 741) * 7, y = base - 56 - i * 8;
      kit.box(pen, left, y, 66, 7, black);
      kit.box(pen, left, y + 4.4, 66, 1.6, pale(GOLD, 0.1));
    }
    kit.box(pen, x + 26, base - 88, 30, 40, black);                             // one stands up, so you can see its seal
    kit.box(pen, x + 28.5, base - 85.5, 25, 35, pale(GOLD, 0.1));
    kit.box(pen, x + 30, base - 84, 22, 32, black);
    fillShape(pen, pale(GOLD, 0.05), function () { kit.star(pen, x + 41, base - 68, 8, 7, 4.6, 0); });
  }

  // Flowers rolled in brown paper and tied with a ribbon.
  function paintBouquet(pen, x, base, scale, lean) {
    pen.save();
    pen.translate(x, base - 4);
    pen.rotate(lean);
    pen.scale(scale, scale);
    const leaf = pale("#4d8a62", 0.3), paper = pale(KRAFT, 0.18);
    for (let i = 0; i < 7; i++) paintLeaf(pen, 0, -40, (i - 3) * 11, -86 - (i % 2) * 9, 6, leaf);
    fillShape(pen, paper, function () { kit.polygon(pen, [-5, 0, 6, 0, 29, -66, 12, -60, 0, -70, -13, -60, -28, -66]); });
    fillShape(pen, kit.darker(paper, 0.12), function () { kit.polygon(pen, [2, 0, 6, 0, 29, -66, 12, -60]); });
    paintSunflower(pen, -14, -72, 13);
    paintSunflower(pen, 13, -74, 14);
    paintSunflower(pen, 0, -88, 12);
    fillShape(pen, pale(BLUSH, 0.05), function () { kit.roundBox(pen, -10, -27, 21, 7, 3); });
    pen.restore();
  }

  function paintSunflower(pen, x, y, size) {
    fillShape(pen, pale(GOLD, 0.08), function () { kit.star(pen, x, y, 12, size, size * 0.62, x); });
    fillShape(pen, pale("#7a4630", 0.2), function () { kit.circle(pen, x, y, size * 0.42); });
  }

  function paintSunflowerVase(pen, x, base) {
    for (const [dx, tall] of [[-22, 88], [2, 112], [24, 82]]) {
      kit.line(pen, x + dx * 0.3, base - 30, x + dx, base - tall, 3, pale("#4d8a62", 0.3));
      paintLeaf(pen, x + dx * 0.5, base - 48, x + dx * 1.6, base - 62, 5, pale("#4d8a62", 0.36));
      paintSunflower(pen, x + dx, base - tall, 17);
    }
    fillShape(pen, pale(VIOLET, 0.42), function () { kit.roundBox(pen, x - 15, base - 42, 30, 42, 8); });
    kit.box(pen, x - 10, base - 38, 4, 30, "rgba(255, 255, 255, 0.45)");
  }

  function paintKettlebells(pen, x, base) {
    for (const [dx, up, size] of [[-32, 0, 15], [0, 0, 15], [32, 0, 15], [-16, 27, 12.5], [16, 27, 12.5]]) {
      const y = base - up, iron = pale(up ? "#5b3a70" : PLUM, 0.24);
      pen.beginPath();
      pen.ellipse(x + dx, y - size * 1.85, size * 0.6, size * 0.68, 0, Math.PI * 0.9, Math.PI * 2.1);
      pen.lineWidth = size * 0.32;
      pen.strokeStyle = iron;
      pen.stroke();
      fillShape(pen, iron, function () { kit.circle(pen, x + dx, y - size * 0.92, size); });
      fillShape(pen, "rgba(255, 200, 225, 0.5)", function () { kit.oval(pen, x + dx - size * 0.38, y - size * 1.3, size * 0.26, size * 0.18); });
    }
  }

  // Three brass singing bowls on a folded cloth.
  function paintBowls(pen, x, base) {
    fillShape(pen, pale(VIOLET, 0.35), function () { kit.roundBox(pen, x - 76, base - 7, 152, 8, 4); });
    for (const [dx, size] of [[-46, 25], [8, 20], [50, 15]]) {
      const top = base - 7 - size * 1.05, brass = pale("#e0a33a", 0.14);
      fillShape(pen, brass, function () {
        pen.moveTo(x + dx - size, top);
        pen.bezierCurveTo(x + dx - size, top + size * 0.9, x + dx - size * 0.5, base - 7, x + dx, base - 7);
        pen.bezierCurveTo(x + dx + size * 0.5, base - 7, x + dx + size, top + size * 0.9, x + dx + size, top);
      });
      fillShape(pen, kit.darker(brass, 0.32), function () { kit.oval(pen, x + dx, top, size, size * 0.22); });
      kit.line(pen, x + dx - size * 0.72, top + size * 0.42, x + dx - size * 0.45, top + size * 0.74, 3, "rgba(255, 246, 205, 0.85)");
    }
  }

  // ---------- the parts that move ----------

  // Spots of light from the disco ball glide over the wall.
  function drawPartySpots(ctx, view, t) {
    const gliding = { x: view.x + t * 150, w: view.w };
    const slide = kit.layerY(view, 0.1);
    for (const color of ["rgba(255, 255, 255, 0.42)", "rgba(255, 226, 150, 0.45)"]) {
      const gold = color.includes("150");
      ctx.beginPath();
      kit.eachTile(gliding, 0.1, gold ? 170 : 104, function (i, x) {
        const y = 78 + kit.hash(i, gold ? 751 : 752) * 170 + slide, size = 6 + kit.hash(i, 753) * 6;
        kit.oval(ctx, x + kit.hash(i, 754) * 60, y, size * 1.25, size * 0.8);
      });
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  // Candle light on the wall is never quite still.
  function drawFlicker(ctx, view, t) {
    const slide = 40 + kit.layerY(view, 0.2);
    for (const c of candles) {
      let x = (c.x - view.x * 0.2) % LOOP;
      if (x < -50) x += LOOP;
      for (; x < view.w + 50; x += LOOP) {
        kit.glow(ctx, x, c.y + slide, 36, CANDLE_LIGHT, 0.5 + 0.13 * Math.sin(t * 5 + c.n * 2) + 0.07 * Math.sin(t * 13 + c.n));
      }
    }
  }

  // White cut paper, drawn once per design and then stamped.
  const paperPictures = [];

  function paperPicture(design) {
    if (!paperPictures[design]) {
      paperPictures[design] = kit.hiddenCanvas(44, 44, 2, function (pen) {
        pen.translate(22, 1);
        pen.beginPath();
        tracePaper(pen, design);
        pen.fillStyle = "rgba(255, 250, 252, 0.94)";
        pen.fill("evenodd");
      });
    }
    return paperPictures[design];
  }

  // The small shapes inside become holes.
  function tracePaper(pen, design) {
    pen.moveTo(-19, 0);
    pen.lineTo(19, 0);
    pen.lineTo(19, 28);
    for (let i = 0; i < 5; i++) {                                // pointy teeth along the bottom
      pen.lineTo(19 - (i + 0.5) * 7.6, i % 2 ? 34 : 38);
      pen.lineTo(19 - (i + 1) * 7.6, 28);
    }
    pen.closePath();
    if (design === 0) {                                          // a butterfly
      for (const side of [-1, 1]) { kit.oval(pen, side * 6, 11, 4.6, 5.4); kit.oval(pen, side * 4.6, 20, 3.2, 3.6); }
    } else if (design === 1) {                                   // a star with a ring of dots
      kit.star(pen, 0, 15, 5, 7, 3, 0);
      for (let i = 0; i < 8; i++) kit.circle(pen, Math.cos(i * kit.TAU / 8) * 12, 15 + Math.sin(i * kit.TAU / 8) * 10.5, 1.5);
    } else {                                                     // a candle
      kit.roundBox(pen, -3.4, 14, 6.8, 13, 1);
      kit.oval(pen, 0, 8, 2.6, 4.4);
      for (const x of [-11, 11]) kit.polygon(pen, [x, 9, x + 3.4, 15, x, 21, x - 3.4, 15]);
    }
  }

  function drawPaperStrings(ctx, view, t) {
    const tile = 330, slide = kit.layerY(view, 0.28);
    kit.eachTile(view, 0.28, tile, function (i, x) {
      const y1 = 52 + kit.hash(i, 761) * 22 + slide, y2 = 52 + kit.hash(i + 1, 761) * 22 + slide;
      const middle = (y1 + y2) / 2 + 52;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + tile / 2, middle, x + tile, y2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#b683ad";
      ctx.stroke();
      for (let k = 0; k < 7; k++) {
        const part = (k + 0.5) / 7, rest = 1 - part;
        ctx.save();
        ctx.translate(x + tile * part, rest * rest * y1 + 2 * part * rest * middle + part * part * y2);
        ctx.rotate((part - 0.5) * -0.24 + Math.sin(t * 1.7 + i * 2 + k * 0.8) * 0.06);
        ctx.drawImage(paperPicture((i * 2 + k + 300) % 3), -22, -1, 44, 44);
        ctx.restore();
      }
    });
  }

  // One monarch butterfly. flap: 1 is wide open, 0.2 is nearly closed. fade: 0 to 1.
  function drawMonarch(ctx, x, y, size, flap, tilt, fade) {
    const wing = pale(ORANGE, fade), edge = pale(NIGHT, fade);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(size, size);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * flap, 1);
      fillShape(ctx, edge, function () { traceWings(ctx, 1); });
      fillShape(ctx, wing, function () { traceWings(ctx, 0.76); });
      ctx.beginPath();
      ctx.moveTo(1, -2);
      ctx.lineTo(17, -13);
      ctx.moveTo(1, 0);
      ctx.lineTo(17, -5);
      ctx.moveTo(1, 2);
      ctx.lineTo(11, 11);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = edge;
      ctx.stroke();
      fillShape(ctx, "#fff6ee", function () {
        kit.circle(ctx, 19.5, -14.5, 1.3); kit.circle(ctx, 21, -9.5, 1.2); kit.circle(ctx, 13.4, 11.5, 1.1);
      });
      ctx.restore();
    }
    fillShape(ctx, edge, function () { kit.oval(ctx, 0, 0, 2, 8); });
    ctx.restore();
  }

  function traceWings(ctx, s) {
    ctx.moveTo(0, -2);
    ctx.bezierCurveTo(5 * s, -19 * s, 21 * s, -23 * s, 23 * s, -14 * s);
    ctx.bezierCurveTo(25 * s, -4 * s, 11 * s, 2 * s, 0, 1);
    ctx.bezierCurveTo(12 * s, 0, 19 * s, 7 * s, 14 * s, 14 * s);
    ctx.bezierCurveTo(9 * s, 19 * s, 2 * s, 10 * s, 0, 2);
    ctx.closePath();
  }

  // Monarchs drift through the room, and gold dust floats in the light.
  function drawMonarchs(ctx, view, t) {
    kit.eachTile(view, 0.55, 520, function (i, x) {
      const px = x + 150 + kit.hash(i, 771) * 220 + Math.sin(t * 0.5 + i * 2) * 46;
      const py = 130 + kit.hash(i, 772) * 90 + Math.sin(t * 0.9 + i) * 22;
      drawMonarch(ctx, px, py, 0.62, 0.25 + 0.75 * Math.abs(Math.sin(t * 6 + i)), Math.sin(t * 0.5 + i * 2) * 0.5, 0.18);
    });
    ctx.beginPath();
    kit.eachTile(view, 0.5, 90, function (i, x) {
      const py = 280 - ((kit.hash(i, 773) * 220 + t * 9) % 220);
      kit.circle(ctx, x + kit.hash(i, 774) * 90 + Math.sin(t * 0.6 + i) * 10, py, 1.2 + kit.hash(i, 775) * 1.2);
    });
    ctx.fillStyle = "rgba(255, 238, 180, 0.7)";
    ctx.fill();
  }

  const live = {
    back(ctx, view, t) { drawFlicker(ctx, view, t); drawPartySpots(ctx, view, t); drawPaperStrings(ctx, view, t); },
    front: drawMonarchs
  };


  // ==========================================================
  //  3. NEW LOOKS FOR THINGS
  // ==========================================================

  // A candle flame. Its bottom is at x, y.
  function drawFlame(ctx, x, y, size, t, seed) {
    const lean = Math.sin(t * 7 + seed * 3) * size * 0.14, tall = size * (1 + 0.1 * Math.sin(t * 11 + seed));
    for (const [part, color] of [[1, "#ff9d2e"], [0.62, "#fff2a6"]]) {
      fillShape(ctx, color, function () {
        ctx.moveTo(x + lean, y - tall * 1.7 * part);
        ctx.quadraticCurveTo(x + size * 0.85 * part, y - tall * 0.5 * part, x, y);
        ctx.quadraticCurveTo(x - size * 0.85 * part, y - tall * 0.5 * part, x + lean, y - tall * 1.7 * part);
      });
    }
  }

  // ---------- platforms ----------

  // A platform is a giant black folder with gold trim. Monarchs carry the ones that move.
  function drawFolder(ctx, p, theme, t) {
    if (p.light) return drawLightStep(ctx, p, t);
    const w = Math.max(40, p.w), time = t || 0;
    kit.begin(ctx, p.x, p.y);
    if (p.moving) drawCarriers(ctx, w, time);
    kit.toy(ctx, () => kit.roundBox(ctx, 5, 7, w - 10, 12, 2), CREAM, 2.6, NIGHT, function () {     // the pages inside
      kit.box(ctx, 0, 12, w, 1.3, "#dcb2c4");
      kit.box(ctx, 0, 15, w, 1.3, "#dcb2c4");
      kit.box(ctx, w - 18, 6, 18, 14, kit.SHADOW);
    });
    drawFolderCover(ctx, 17, 7, w);
    drawFolderCover(ctx, 0, 11, w);
    drawRibbonTails(ctx, w / 2, 20, time + p.x * 0.01);
    ctx.restore();
  }

  function drawFolderCover(ctx, y, tall, w) {
    kit.toy(ctx, () => kit.roundBox(ctx, 0, y, w, tall, 3.5), "#4a3560", 3, NIGHT, function () {
      kit.box(ctx, 0, y + tall - 4.6, w, 2.2, GOLD);
      kit.box(ctx, 0, y + 1.4, w, 1.8, "rgba(255, 206, 226, 0.75)");
      for (const side of [0, 1]) {                                   // gold corners
        const x = side * w, way = side ? -1 : 1;
        fillShape(ctx, HONEY, function () { kit.polygon(ctx, [x, y, x + way * 13, y, x, y + tall + 5]); });
        fillShape(ctx, GOLD, function () { kit.polygon(ctx, [x, y, x + way * 9, y, x, y + tall]); });
      }
    });
  }

  // A round gold seal with two ribbon ends that sway.
  function drawRibbonTails(ctx, x, y, t) {
    const sway = Math.sin(t * 2.4) * 2.5;
    for (const side of [-1, 1]) {
      const tip = x + side * 6 + sway;
      kit.inked(ctx, () => kit.polygon(ctx, [x - 3 + side * 2, y, x + 3 + side * 2, y, tip + 4, y + 18, tip, y + 14, tip - 4, y + 18]), BLUSH, 2, NIGHT);
    }
    kit.inked(ctx, () => kit.star(ctx, x, y + 1, 10, 8.5, 6.8, 0), GOLD, 2.2, NIGHT);
    fillShape(ctx, "#fff0b4", function () { kit.circle(ctx, x - 1, y, 3); });
  }

  function drawCarriers(ctx, w, t) {
    for (const side of [0, 1]) {
      const flap = 0.3 + 0.7 * Math.abs(Math.sin(t * 9 + side));
      drawMonarch(ctx, side ? w + 7 : -7, 12, 1.15, flap, side ? 0.35 : -0.35, 0);
    }
  }

  // A step made of light. It has little mirror squares inside.
  const LIGHT_COLORS = [["#fff3b8", "#ffd95c"], ["#ffe2ef", "#ff9cc4"], ["#efe2ff", "#c39bf2"]];

  function drawLightStep(ctx, p, t) {
    const left = p.light.shine || 0, [bright, deep] = LIGHT_COLORS[p.tone % 3];
    const dim = left < BLINK_TIME && Math.floor(left * 9) % 2 === 0;
    const open = Math.min(1, (LIGHT_TIME - left) * 5 + (p.old ? 1 : 0)), w = p.w * open;
    kit.begin(ctx, p.x + (p.w - w) / 2, p.y);
    kit.glow(ctx, w / 2, 8, p.w * 0.72, PARTY_LIGHT, dim ? 0.25 : 0.75);
    if (dim) ctx.globalAlpha *= 0.45;
    kit.toy(ctx, () => kit.roundBox(ctx, 0, 0, w, 15, 7), deep, 3, NIGHT, function () {
      const count = Math.max(2, Math.round(p.w / 14)), each = w / count;
      for (let i = 0; i < count; i++) {
        const twinkle = (i + Math.floor((t || 0) * 5)) % 4 === 0;
        kit.box(ctx, i * each + 1, 2, each - 2, 5, twinkle ? "#ffffff" : bright);
        kit.box(ctx, i * each + 1, 8.5, each - 2, 4.5, i % 2 ? bright : deep);
      }
      kit.box(ctx, 0, 0, w, 2.4, "#ffffff");
    });
    ctx.restore();
  }

  // ---------- balloons to bounce on ----------

  function drawBalloonSpring(ctx, s, t) {
    const press = Math.max(0, Math.min(1, s.squash || 0)), wobble = Math.sin((t || 0) * 32) * 2.5 * press;
    kit.begin(ctx, s.x, s.y);
    drawRoundBalloon(ctx, -23, -11, 11.5 + press * 2, 11, CREAM);
    drawRoundBalloon(ctx, 23, -11, 11.5 + press * 2, 11, BLUSH);
    drawRoundBalloon(ctx, wobble, -14 + press * 5, 20 + press * 8, 14 - press * 5, GOLD);
    kit.inked(ctx, () => kit.roundBox(ctx, -27, -5, 54, 6, 3), VIOLET, 2.6, NIGHT);          // the ribbon that holds them
    kit.box(ctx, -22, -3.6, 34, 1.6, kit.SHINE);
    ctx.restore();
  }

  function drawRoundBalloon(ctx, x, y, wide, tall, color) {
    kit.toy(ctx, () => kit.oval(ctx, x, y, wide, tall), color, 3, NIGHT, function () {
      kit.roundShadow(ctx, x - wide * 0.24, y - tall * 0.26, wide, tall);
      fillShape(ctx, "rgba(255, 255, 255, 0.8)", function () { kit.oval(ctx, x - wide * 0.42, y - tall * 0.44, wide * 0.17, tall * 0.2); });
    });
  }

  // ---------- parcels and stage blocks ----------

  // A brown paper parcel with a sunflower on top. Somebody brought a present!
  function drawParcel(ctx, b) {
    const w = b.w, h = b.h, seed = Math.round((b.homeX || b.x) + (b.homeY || b.y));
    const ribbon = kit.hash(seed, 781) < 0.5 ? BLUSH : "#b58be0";
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, () => kit.roundBox(ctx, 1, 1, w - 2, h - 2, 4), KRAFT, 3, NIGHT, function () {
      fillShape(ctx, kit.lighter(KRAFT, 0.2), function () { kit.polygon(ctx, [0, 0, w, 0, w / 2, h * 0.36]); });      // folded paper
      kit.line(ctx, 0, 0, w / 2, h * 0.36, 1.5, "#a9743f");
      kit.line(ctx, w, 0, w / 2, h * 0.36, 1.5, "#a9743f");
      kit.box(ctx, w - 9, 0, 9, h, kit.SHADOW);
      kit.box(ctx, 0, h - 6, w, 6, kit.SHADOW);
      kit.box(ctx, w / 2 - 4, 0, 8, h, ribbon);
      kit.box(ctx, 0, h * 0.56 - 4, w, 8, ribbon);
      kit.box(ctx, 0, 1.4, w, 2.2, kit.SHINE);
    });
    kit.inked(ctx, () => kit.star(ctx, w / 2, h * 0.56, 12, 13, 8, 0.1), GOLD, 2.2, NIGHT);
    kit.inked(ctx, () => kit.circle(ctx, w / 2, h * 0.56, 5), "#8a4d2f", 1.8, NIGHT);
    ctx.restore();
  }

  // A white stage block with a candle in a little arch.
  function drawStageBlock(ctx, b) {
    const w = b.w, h = b.h;
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, () => kit.roundBox(ctx, 0, 0, w, h, 5), "#f4d3e0", 3, NIGHT, function () {
      kit.box(ctx, 0, h * 0.62, w, h, "rgba(150, 100, 190, 0.2)");
      kit.box(ctx, w - 13, 0, 13, h, "rgba(110, 64, 150, 0.32)");
      kit.box(ctx, 0, 0, w, 11, "#6b5a78");
      kit.box(ctx, 0, 1.4, w, 2.6, "#ffcfe0");
      kit.box(ctx, 0, 11, w, 2.4, GOLD);
      const count = Math.max(1, Math.floor(w / 54));
      for (let i = 0; i < count; i++) drawCandleArch(ctx, w * (i + 0.5) / count, 58);
    });
    ctx.restore();
  }

  function drawCandleArch(ctx, x, base) {
    kit.inked(ctx, function () {
      ctx.moveTo(x - 12, base);
      ctx.lineTo(x - 12, base - 22);
      ctx.arc(x, base - 22, 12, Math.PI, 0);
      ctx.lineTo(x + 12, base);
      ctx.closePath();
    }, "#7a4a78", 2, NIGHT);
    kit.glow(ctx, x, base - 16, 24, CANDLE_LIGHT, 0.9);
    kit.inked(ctx, () => kit.roundBox(ctx, x - 4, base - 13, 8, 12, 2), "#ffe9a0", 1.6, NIGHT);
    drawFlame(ctx, x, base - 14, 5, 0, 1);
  }

  // ---------- the checkpoint: a tall candle stand ----------

  function drawCandleStand(ctx, l, t) {
    const lit = l.lit ? 1 : 0, wax = lit ? "#fff0b8" : "#cdb4cf";
    kit.begin(ctx, l.x, l.y);
    if (lit) kit.glow(ctx, 0, -112, 92 + Math.sin(t * 5) * 3, CANDLE_LIGHT, 0.85);
    kit.inked(ctx, () => kit.roundBox(ctx, -17, -8, 34, 8, 4), HONEY, 3, NIGHT);
    kit.inkedLine(ctx, 0, -9, 0, -76, 5, GOLD);
    ctx.beginPath();                                                   // two curly arms
    ctx.moveTo(-25, -62);
    ctx.quadraticCurveTo(-22, -40, 0, -44);
    ctx.quadraticCurveTo(22, -40, 25, -62);
    ctx.lineWidth = 8;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
    for (const [x, y, wide, tall] of [[-25, -62, 12, 18], [25, -62, 12, 18], [0, -78, 18, 26]]) {
      kit.toy(ctx, () => kit.roundBox(ctx, x - wide / 2, y - tall, wide, tall, 3), wax, 2.6, NIGHT, function () {
        kit.box(ctx, x + wide * 0.16, y - tall, wide, tall, kit.SHADOW);
        kit.box(ctx, x - wide / 2, y - tall, wide, 3.4, lit ? "#fffbe2" : "#e4d2e4");
      });
      kit.inked(ctx, () => kit.roundBox(ctx, x - wide / 2 - 4, y - 2, wide + 8, 5, 2.5), GOLD, 2.4, NIGHT);
      kit.line(ctx, x, y - tall - 1, x, y - tall - 6, 2, NIGHT);
      if (lit) drawFlame(ctx, x, y - tall - 2, wide * 0.62, t, x);
    }
    ctx.restore();
  }

  // ---------- the treasure ----------

  // A rolled yoga mat, tied with a ribbon like a diploma.
  const MATS = [
    { mat: VIOLET, stripe: "#d9bdf7", inside: "#b792e6", ribbon: GOLD },
    { mat: TEAL, stripe: "#a8ece0", inside: "#5cc4bd", ribbon: BLUSH },
    { mat: "#f2ac2c", stripe: "#fff0b0", inside: "#ffd36b", ribbon: "#b04bb0" }
  ];

  function drawRolledMat(ctx, m, t) {
    const time = t || 0, number = Math.abs(m.i || 0) % 3, look = MATS[number];
    kit.begin(ctx, m.x, m.y + Math.sin(time * 2.2 + number) * 2.5);
    ctx.save();
    ctx.rotate(-0.34 + Math.sin(time * 1.4 + number) * 0.05);
    kit.toy(ctx, () => kit.roundBox(ctx, -21, -10, 37, 20, 8), look.mat, 3, NIGHT, function () {
      for (const x of [-16, 7]) kit.box(ctx, x, -11, 3.4, 22, look.stripe);
      kit.box(ctx, -22, 4, 44, 8, kit.SHADOW);
      kit.box(ctx, -16, -7.4, 26, 2.4, kit.SHINE);
    });
    drawMatEnd(ctx, 15, look.inside);
    // the ribbon and its bow
    kit.inked(ctx, () => kit.roundBox(ctx, -7, -11, 6, 22, 2), look.ribbon, 2, NIGHT);
    for (const side of [-1, 1]) {
      kit.inked(ctx, () => kit.polygon(ctx, [-4, -11, -4 + side * 10, -18, -4 + side * 10, -8]), look.ribbon, 2, NIGHT);
    }
    kit.inked(ctx, () => kit.circle(ctx, -4, -11.5, 2.8), look.ribbon, 1.8, NIGHT);
    ctx.restore();
    drawTwinkles(ctx, time);
    ctx.restore();
  }

  // The rolled end, with a curl.
  function drawMatEnd(ctx, x, color) {
    kit.inked(ctx, () => kit.oval(ctx, x, 0, 7.4, 10), color, 2.8, NIGHT);
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const angle = i * 0.74, reach = 1 + i * 0.42;
      ctx.lineTo(x + Math.cos(angle) * reach * 0.7, Math.sin(angle) * reach);
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
  }

  function drawTwinkles(ctx, t) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const angle = t * 0.8 + i * kit.TAU / 3, size = 4 + 2.2 * Math.sin(t * 4 + i * 2);
      kit.star(ctx, Math.cos(angle) * 28, Math.sin(angle) * 25, 4, size, size * 0.32, 0);
    }
    ctx.fillStyle = "#fffdf0";
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = "#b0609a";
    ctx.stroke();
  }

  // ---------- the goal: a balloon arch around the studio bell ----------

  const ARCH = { half: 92, side: 120, lift: 12 };       // half its width, how tall the straight sides are
  let archPicture = null;                               // painted once, then stamped

  // A spot on the arch. part goes from 0 (left foot) to 1 (right foot).
  function archSpot(part, out) {
    const bend = Math.PI * ARCH.half, long = ARCH.side * 2 + bend, along = part * long, reach = ARCH.half + out;
    if (along < ARCH.side) return { x: -reach, y: -ARCH.lift - along };
    if (along > ARCH.side + bend) return { x: reach, y: -ARCH.lift - (long - along) };
    const angle = Math.PI - (along - ARCH.side) / ARCH.half;
    return { x: Math.cos(angle) * reach, y: -ARCH.lift - ARCH.side - Math.sin(angle) * reach };
  }

  function paintArch(pen) {
    pen.translate(145, 268);
    const party = [GOLD, CREAM, BLUSH, "#b58be0", GOLD, "#ffd9e6", CREAM];
    for (const [out, count, seed] of [[12, 33, 1], [-9, 29, 2]]) {
      for (let i = 0; i < count; i++) {
        const spot = archSpot((i + 0.5) / count, out + (kit.hash(i, 791 + seed) - 0.5) * 7);
        const size = 11 + kit.hash(i, 793 + seed) * 5;
        drawRoundBalloon(pen, spot.x, spot.y, size, size, kit.pick(party, i, 795 + seed));
      }
    }
    for (const part of [0.1, 0.27, 0.4, 0.6, 0.73, 0.9]) paintRosette(pen, archSpot(part, 2));
    const top = archSpot(0.5, 3);
    kit.inked(pen, () => kit.star(pen, top.x, top.y, 14, 24, 15, 0), GOLD, 2.8, NIGHT);      // a big sunflower on top
    kit.inked(pen, () => kit.circle(pen, top.x, top.y, 9), "#8a4d2f", 2.4, NIGHT);
    for (let i = 0; i < 7; i++) kit.box(pen, top.x - 5 + (i % 3) * 4.4, top.y - 5 + Math.floor(i / 3) * 4.4, 1.8, 1.8, "#d9922b");
  }

  // A wheel of folded white paper.
  function paintRosette(pen, spot) {
    kit.inked(pen, () => kit.star(pen, spot.x, spot.y, 16, 15, 12.4, 0), "#fffafc", 2.2, NIGHT);
    for (let i = 0; i < 16; i++) {
      const angle = i * kit.TAU / 16;
      kit.line(pen, spot.x + Math.cos(angle) * 4, spot.y + Math.sin(angle) * 4, spot.x + Math.cos(angle) * 12, spot.y + Math.sin(angle) * 12, 1.1, "#dcb2cc");
    }
    kit.inked(pen, () => kit.circle(pen, spot.x, spot.y, 4), GOLD, 1.8, NIGHT);
  }

  function drawArchBell(ctx, b, t) {
    const time = t || 0, ring = Math.max(0, Math.min(1, b.ring || 0));
    if (!archPicture) archPicture = kit.hiddenCanvas(290, 280, 2, paintArch);
    kit.begin(ctx, b.x, b.y);
    kit.glow(ctx, 0, -120, 150, PARTY_LIGHT, 0.6 + ring * 0.4);
    drawStudioBell(ctx, Math.sin(time * 11) * 0.38 * ring + Math.sin(time * 1.3) * 0.02);
    ctx.drawImage(archPicture, -145, -268 + Math.sin(time * 24) * 1.5 * ring, 290, 280);
    [-60, -47, 47, 60].forEach((x, i) => drawFloorCandle(ctx, x, 0, 9, i % 3 === 0 ? 20 : 13, true, time, i));
    if (ring > 0.02) drawBellWaves(ctx, time, ring);
    ctx.restore();
  }

  function drawStudioBell(ctx, swing) {
    ctx.save();
    ctx.translate(0, -204);
    ctx.rotate(swing);
    kit.inkedLine(ctx, 0, 0, 0, 26, 3.4, BLUSH);
    kit.inkedLine(ctx, 0, 66, -swing * 30, 98, 3, "#8a5a2c");
    kit.inked(ctx, () => kit.circle(ctx, -swing * 30, 101, 6), "#a96a26", 3, NIGHT);
    kit.toy(ctx, function () {
      ctx.moveTo(-10, 26);
      ctx.bezierCurveTo(-31, 33, -22, 66, -36, 88);
      ctx.lineTo(36, 88);
      ctx.bezierCurveTo(22, 66, 31, 33, 10, 26);
      ctx.closePath();
    }, "#f8c03a", 3, NIGHT, function () {
      fillShape(ctx, "#d58b1f", function () { kit.polygon(ctx, [9, 20, 14, 92, 44, 92, 44, 20]); });
      kit.line(ctx, -15, 40, -22, 72, 4.5, "#fff2b2");
      kit.box(ctx, -40, 73, 80, 3, "#a96a26");
      kit.box(ctx, -40, 44, 80, 2.4, "#a96a26");
    });
    kit.inked(ctx, () => kit.roundBox(ctx, -40, 84, 80, 9, 4.5), "#ffd566", 3, NIGHT);
    for (const side of [-1, 1]) {                                     // a pink bow
      kit.inked(ctx, () => kit.polygon(ctx, [0, 24, side * 20, 13, side * 20, 33]), BLUSH, 2.4, NIGHT);
    }
    kit.inked(ctx, () => kit.circle(ctx, 0, 24, 5), "#ffc3d8", 2.2, NIGHT);
    ctx.restore();
  }

  // Curved lines fly away from the bell: DONG!
  function drawBellWaves(ctx, t, ring) {
    ctx.save();
    ctx.globalAlpha *= ring;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fffbe0";
    for (let i = 0; i < 3; i++) {
      const size = 56 + ((t * 1.6 + i / 3) % 1) * 60;
      for (const middle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, -138, size, middle - 0.6, middle + 0.6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  Art.addTheme("graduation", colors, buildLayers, live, {
    platform: drawFolder, spring: drawBalloonSpring, crate: drawParcel, wall: drawStageBlock,
    lantern: drawCandleStand, marble: drawRolledMat, bell: drawArchBell
  });


  // ==========================================================
  //  4. DISCO BALL: bop it or whirl into it, and its light
  //     turns into real steps. They blink, then they fade.
  //     Hit the ball again and they stay longer.
  //     Option: steps, a list of [how far from the ball, how high
  //     above the ground, how wide]
  // ==========================================================

  const BALL_SIZE = 25;

  GADGETS.discoBall = {
    layer: "back",

    update(world, g, h, dt) {
      g.shine = Math.max(0, (g.shine || 0) - dt);          // seconds of light left
      g.wait = Math.max(0, (g.wait || 0) - dt);
      g.swing = Math.max(0, (g.swing || 0) - dt * 0.7);
      g.turn = (g.turn || 0) + dt * (g.shine > 0 ? 14 : 3);
      const bonk = h.spinning || h.drilling || !h.onGround;
      if (bonk && g.wait === 0 && heroTouches(h, g.x, g.y, 20, 20)) hitBall(world, g, h);
      if (g.lights && g.shine === 0) lightsOut(world, g, h);
    },

    draw: drawDiscoBall
  };

  function hitBall(world, g, h) {
    const again = g.shine > 0;
    g.shine = LIGHT_TIME;
    g.swing = 1;
    g.wait = 0.5;
    if (again) for (const step of g.lights) step.old = true;            // already open, no need to grow
    else lightsOn(world, g);
    if (h.vy > 0) { h.vy = -460; h.drilling = false; h.shortHop = false; }     // a little hop off the top
    Sound.play("chime");
    burst(world, g.x, g.y, 16, [GOLD, "#ffffff", BLUSH, "#c39bf2"]);
    say(world, g.x, g.y - 60, again ? "More light!" : "Steps of light!");
  }

  function lightsOn(world, g) {
    g.lights = g.steps.map(function ([across, up, wide], i) {
      const x = g.x + across - wide / 2, y = g.y + g.up - up;
      return { x: x, y: y, w: wide, homeX: x, homeY: y, slideX: 0, slideY: 0, dx: 0, dy: 0, light: g, tone: i };
    });
    world.platforms.push(...g.lights);
  }

  function lightsOut(world, g, h) {
    for (const step of g.lights) step.gone = true;                      // whoever stands on one falls gently
    world.platforms = world.platforms.filter(p => !p.gone);
    g.lights = null;
    if (Math.abs(h.x - g.x) < 700) Sound.play("ribbon");
  }

  // ---------- drawing the ball ----------

  // Six pictures of the ball, each turned a little more. Together they spin.
  const ballPictures = [];

  function ballPicture(number) {
    if (!ballPictures[number]) ballPictures[number] = kit.hiddenCanvas(60, 60, 2, pen => paintBall(pen, number / 6));
    return ballPictures[number];
  }

  function paintBall(pen, turned) {
    const wide = Math.PI / 9, tall = Math.PI / 8;                       // how big one little mirror is
    pen.translate(30, 30);
    kit.toy(pen, () => kit.circle(pen, 0, 0, BALL_SIZE), "#6d4a93", 3, NIGHT, function () {
      for (let row = -4; row < 4; row++) {
        for (let k = -6; k <= 5; k++) paintLittleMirror(pen, (k + turned * 2) * wide, wide, row * tall, tall, (k + row + 20) % 2);
      }
      kit.roundShadow(pen, -5, -6, BALL_SIZE + 2, BALL_SIZE + 2);
    });
  }

  // One square mirror on the round ball. Angles from the middle to the edges.
  function paintLittleMirror(pen, left, wide, top, tall, odd) {
    const a = Math.max(-1.57, left + 0.05), b = Math.min(1.57, left + wide - 0.05);
    if (b <= a) return;
    const y1 = top + 0.05, y2 = top + tall - 0.05, r = BALL_SIZE - 1;
    const point = (x, y) => [Math.sin(x) * Math.cos(y) * r, Math.sin(y) * r];
    const shade = Math.max(0, Math.min(1, 0.36 + 0.32 * Math.sin((a + b) / 2) + 0.32 * Math.sin((y1 + y2) / 2)));
    const tint = odd ? "#ffd3e6" : "#ffffff";
    fillShape(pen, kit.mix(tint, "#9a6fc4", Math.round(shade * 8) / 8), function () {
      kit.polygon(pen, [...point(a, y1), ...point(b, y1), ...point(b, y2), ...point(a, y2)]);
    });
  }

  function drawDiscoBall(ctx, g, t) {
    const on = (g.shine || 0) > 0, sway = Math.sin(t * 6) * 0.05 * (g.swing || 0) + Math.sin(t * 1.2 + g.x) * 0.012;
    kit.begin(ctx, g.x, g.y);
    if (on) drawBeams(ctx, g);
    ctx.translate(0, -400);
    ctx.rotate(sway);
    ctx.translate(0, 400);
    kit.line(ctx, 0, -400, 0, -BALL_SIZE - 4, 2.6, "#7d5a8c");
    kit.glow(ctx, 0, 0, on ? 84 : 52, PARTY_LIGHT, on ? 0.95 : 0.5 + 0.1 * Math.sin(t * 3));
    kit.inked(ctx, () => kit.roundBox(ctx, -7, -BALL_SIZE - 7, 14, 9, 3), GOLD, 2.4, NIGHT);
    ctx.drawImage(ballPicture(Math.floor(g.turn || 0) % 6), -30, -30, 60, 60);
    drawGlints(ctx, t, on);
    ctx.restore();
  }

  // Soft beams, from the ball to every step.
  function drawBeams(ctx, g) {
    const fade = Math.min(1, g.shine / BLINK_TIME);
    g.lights.forEach(function (step) {
      const x = step.x - g.x, y = step.y - g.y;
      ctx.save();
      ctx.globalAlpha *= 0.26 * fade;
      fillShape(ctx, LIGHT_COLORS[step.tone % 3][0], function () { kit.polygon(ctx, [0, -4, x + 8, y + 7, x + step.w - 8, y + 7, 0, 4]); });
      ctx.restore();
    });
  }

  function drawGlints(ctx, t, on) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const size = (on ? 8 : 5) * Math.max(0, Math.sin(t * (on ? 6 : 2.4) + i * 1.9));
      if (size > 0.4) kit.star(ctx, Math.cos(i * 2.2 + 3.6) * 17, Math.sin(i * 2.2 + 3.6) * 17, 4, size, size * 0.26, 0);
    }
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }


  // ==========================================================
  //  5. CANDLE ROW: run past and they light up, one by one.
  //     Light the whole row and you get a small present.
  //     Options: count (how many), space (between candles)
  // ==========================================================

  GADGETS.candleRow = {
    layer: "back",

    update(world, g, h, dt) {
      if (!g.row) g.row = standCandles(world, g);
      if (g.done || Math.abs(h.x - g.x) > 900) return;
      for (const candle of g.row) {
        const close = Math.abs(h.x - candle.x) < 20 && h.y < candle.y + 20 && h.y > candle.y - 160;
        if (close && !candle.lit) lightCandle(world, candle);
      }
      if (g.row.every(candle => candle.lit)) cheerForCandles(world, g, h);
    },

    draw(ctx, g, t) {
      if (!g.row) return;
      kit.begin(ctx, 0, 0);
      g.row.forEach((candle, i) => drawFloorCandle(ctx, candle.x, candle.y, 10, candle.tall, candle.lit, t, i));
      ctx.restore();
    }
  };

  // Every candle stands on the floor, even on a hill.
  function standCandles(world, g) {
    const row = [], space = g.space || 34;
    for (let i = 0; i < (g.count || 6); i++) {
      const x = g.x + i * space;
      row.push({ x: x, y: groundAt(world, x) ?? g.y, tall: 13 + kit.hash(i + Math.round(g.x), 801) * 12, lit: false });
    }
    return row;
  }

  function lightCandle(world, candle) {
    candle.lit = true;
    Sound.play("tick");
    burst(world, candle.x, candle.y - candle.tall - 6, 2, [GOLD, "#fff6c8"]);
  }

  function cheerForCandles(world, g, h) {
    g.done = true;
    const last = g.row[g.row.length - 1];
    Sound.play("chime");
    say(world, h.x, h.y - 90, "All aglow!");
    dropCoins(world, last.x, last.y - 50, 3);
  }

  function drawFloorCandle(ctx, x, y, wide, tall, lit, t, seed) {
    if (lit) kit.glow(ctx, x, y - tall - 5, 32, CANDLE_LIGHT, 0.75 + 0.1 * Math.sin(t * 6 + seed * 2));
    kit.inked(ctx, () => kit.roundBox(ctx, x - wide / 2, y - tall, wide, tall, 2.5), lit ? "#ffe07a" : "#d8bfd6", 2.4, NIGHT);
    kit.box(ctx, x - wide / 2 + 1.4, y - tall + 1.4, wide - 2.8, 3, lit ? "#fff9d2" : "#efdfee");
    kit.box(ctx, x + wide * 0.16, y - tall + 4, wide * 0.22, tall - 4, kit.SHADOW);
    kit.line(ctx, x, y - tall - 1, x, y - tall - 5, 1.8, NIGHT);
    if (lit) drawFlame(ctx, x, y - tall - 1.5, 6, t, seed);
  }


  // ==========================================================
  //  6. GLOBO: a foil balloon that ran away with a tin fan.
  //     The fan carries it up, then it sinks again.
  //     Bump into it and it hurts. Land on top and you fly!
  //     Spin into it and it goes flat, until the fan fills it.
  // ==========================================================

  BADDIES.globo = {
    wide: 40, tall: 42, flies: true,

    move(world, e, h, dt) {
      e.flat = Math.max(0, (e.flat || 0) - dt);
      e.calm = Math.max(0, (e.calm || 0) - dt);
      e.squish = Math.max(0, (e.squish || 0) - dt * 2.6);
      e.rising = Math.cos(e.clock * 1.5) > 0;
      e.y = e.homeY - Math.sin(e.clock * 1.5) * e.range;
      e.x = e.homeX + Math.sin(e.clock * 0.8) * 12;
      e.dir = h.x < e.x ? -1 : 1;                       // it always looks at you
    },

    meet(world, e, h) {
      if (e.flat > 0 || e.calm > 0) return true;        // flat, or you just bounced: nothing happens
      const onTop = !h.onGround && h.vy > 0 && h.y < e.y + 14;
      if (onTop) bounceOnGlobo(world, e, h);
      else if (h.spinning || h.drilling) popGlobo(world, e, h);
      else hurtHero(h, world, e.x);
      return true;
    },

    draw: drawGlobo
  };

  function bounceOnGlobo(world, e, h) {
    h.vy = -(h.drilling ? GLOBO_DRILL : GLOBO_BOUNCE);
    h.drilling = h.spinning = h.shortHop = false;
    h.jumpsLeft = TWEAKS.jumpsInAir;
    h.airTime = 1;
    e.squish = 1;
    e.calm = 0.4;
    Sound.play("boing");
    puff(world, e.x, e.y - 18, 8, 0);
  }

  function popGlobo(world, e, h) {
    e.flat = FLAT_TIME;
    world.tally.bops++;
    if (!h.onGround) world.tally.bopsInARow++;
    world.freeze = 0.05;
    Sound.play("pop");
    burst(world, e.x, e.y, 18, [TEAL, "#a8ece0", GOLD, "#ffffff"]);
    if (!e.paid) dropCoins(world, e.x, e.y, 2);         // it only carries coins the first time
    e.paid = true;
  }

  function drawGlobo(ctx, e, t) {
    const full = 1 - (e.flat || 0) / FLAT_TIME;         // 0 is empty, 1 is a fat balloon
    const size = 0.34 + 0.66 * full, squish = e.squish || 0, dir = e.dir < 0 ? -1 : 1;
    const wobble = Math.sin(t * 26) * 0.14 * squish;
    kit.begin(ctx, e.x, e.y);
    ctx.rotate(Math.sin(t * 1.6 + e.homeX) * 0.07);
    drawString(ctx, t);
    drawTinFan(ctx, t, e);
    ctx.save();
    ctx.translate(0, 19);                               // it grows from its knot
    ctx.scale(size * (1 + squish * 0.26 + wobble), size * (1 - squish * 0.34 - wobble));
    ctx.translate(0, -19);
    drawFoil(ctx);
    ctx.scale(dir, 1);
    drawGloboFace(ctx, e, t);
    ctx.restore();
    ctx.restore();
  }

  function drawString(ctx, t) {
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.quadraticCurveTo(5 + Math.sin(t * 5) * 2, 26, 0, 31);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
  }

  // Shiny foil with a crinkled seam around the edge.
  function drawFoil(ctx) {
    kit.inked(ctx, () => kit.polygon(ctx, [-5, 25, 0, 17, 5, 25]), "#157a80", 2.4, NIGHT);
    kit.inked(ctx, () => kit.star(ctx, 0, 0, 20, 23, 20.6, 0), "#7fdcd2", 2.8, NIGHT);
    kit.toy(ctx, () => kit.circle(ctx, 0, 0, 18), TEAL, 1.6, "#157a80", function () {
      kit.roundShadow(ctx, -5, -5, 19, 19);
      kit.line(ctx, -11, -4, -6, -11, 4, "rgba(235, 255, 250, 0.85)");
      kit.line(ctx, 10, 9, 13, 3, 2.4, "rgba(170, 240, 230, 0.6)");
    });
  }

  function drawGloboFace(ctx, e, t) {
    const happy = e.dancing || (e.squish || 0) > 0;
    kit.grumpyEye(ctx, 1, -4, 4.6, !happy);
    kit.grumpyEye(ctx, 11.5, -4, 4, !happy);
    ctx.beginPath();
    if (happy) ctx.arc(6, 5, 4, 0.1, Math.PI - 0.1);
    else ctx.arc(6, 9.5, 4, Math.PI + 0.3, kit.TAU - 0.3);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
  }

  // The little motor that carries it: a tin can, a key and a propeller.
  function drawTinFan(ctx, t, e) {
    const wide = Math.cos(t * (e.rising ? 34 : 15)) * 15;
    if (e.rising && !e.dancing) {                       // air lines under the fan: it is going up
      for (let i = 0; i < 3; i++) {
        const part = (t * 2 + i / 3) % 1;
        kit.line(ctx, (i - 1) * 9, 50 + part * 12, (i - 1) * 9, 55 + part * 12, 2.4, "rgba(255, 255, 255, " + (0.8 - part * 0.7).toFixed(2) + ")");
      }
    }
    kit.windUpKey(ctx, -8, 37, -Math.PI / 2, t * 5);
    kit.toy(ctx, () => kit.roundBox(ctx, -8, 30, 16, 13, 4), "#e5427f", 2.6, NIGHT, function () {
      kit.box(ctx, 2, 30, 7, 14, kit.SHADOW);
      kit.box(ctx, -8, 35, 16, 3, GOLD);
      kit.box(ctx, -6, 31.4, 9, 1.8, kit.SHINE);
    });
    kit.inkedLine(ctx, -wide, 47, wide, 47, 3.4, CREAM);
    kit.inked(ctx, () => kit.circle(ctx, 0, 47, 3), GOLD, 2, NIGHT);
  }


  // ==========================================================
  //  7. THE LEVEL: doors open, diplomas, then we dance
  // ==========================================================

  // Coins in rings, one inside the other, like a big round of applause.
  function applause(t, at, wide, up) {
    t.coinArc(9, at, wide, wide * 0.26, up + 46);
    t.coinArc(6, at + wide * 0.15, wide * 0.7, wide * 0.18, up);
  }

  addLevel({
    id: "graduation", world: "Studio Story", order: 4, name: "Graduation Night", year: "August 2026",
    card: "New yoga teachers, a room full of candles, and a very long line of hugs.",
    theme: "graduation", music: "graduation",

    build(t) {
      // ----- doors open: candles along the floor -----
      t.flat(820);
      t.sign(170, "Run past the candles.\nLight them all!");
      t.gadget("candleRow", 310, 0, { count: 8 });
      t.coinArc(6, 310, 240, 44, 74);
      t.crates(680, 1, 2);

      // ----- the first disco ball, nice and safe -----
      t.flat(960);
      t.sign(110, "Jump up and bop\nthe disco ball!");
      t.gadget("discoBall", 330, 118, { steps: [[120, 90, 110], [255, 170, 110], [400, 250, 130]] });
      t.coinRow(2, 430, 125);
      t.coinRow(2, 565, 205);
      t.coinRow(3, 688, 285);
      t.platform(835, 300, 120);
      t.power(895, "glide", 360);
      t.coinRow(4, 500);
      t.up(260, 70);
      t.coinRow(5, 50);
      t.flat(380);
      applause(t, 30, 320, 60);
      t.gap(170);
      t.coinArc(5, -20, 210, 70);

      // ----- meet Globo, all alone -----
      t.flat(780);
      t.sign(120, "Let it float up,\nor bounce on top!");
      t.baddie("globo", 440, 46, 100);
      t.coinRow(3, 398, 330);
      t.pinata(660, 190);
      t.down(300, 100);
      t.coinRow(6, 40);

      // ----- a quiet corner. Is something under the edge? -----
      t.flat(560);
      t.lantern(90);
      t.power(210, "breath", 60);
      t.gadget("candleRow", 310, 0, { count: 6 });
      t.gap(230);
      t.coinArc(5, -10, 250, 80);
      t.platform(58, -78, 114);
      t.marble(115, -36);

      // ----- moths love candles -----
      t.flat(680);
      t.coinRow(5, 110);
      t.beetle(270, 70);
      t.gadget("candleRow", 380, 0, { count: 4 });
      t.moth(430, 130, 60);
      t.wall(540, 112, 62);
      t.coinRow(2, 575, 96);

      // ----- monarchs carry the folders -----
      t.gap(540);
      t.mover(110, 20, 130, 45, 0, 4.4);
      t.mover(350, 45, 130, 0, 40, 3.8);
      t.coinRow(3, 133, 80);
      t.coinRow(3, 373, 130);
      t.hill(500, 100);
      t.gadget("candleRow", 114, 0, { count: 9 });
      t.coinRow(9, 80, 66);

      // ----- bounce high for a mat -----
      t.flat(740);
      t.lantern(80);
      t.baddie("globo", 330, 44, 100);
      t.platform(420, 315, 130);
      t.marble(485, 357);
      t.coinRow(1, 385, 300);
      t.crates(560, 2, 2);
      t.power(690, "band", 60);
      t.gap(190);
      t.coinArc(5, -10, 210, 80);

      // ----- the party: steps of light, then Globo, then the very top -----
      t.flat(920);
      t.sign(90, "Hit it again\nfor more light");
      t.gadget("discoBall", 300, 118, { steps: [[120, 95, 110], [250, 185, 110], [385, 270, 130]] });
      t.coinRow(2, 400, 130);
      t.coinRow(2, 530, 220);
      t.coinRow(2, 665, 305);
      t.baddie("globo", 810, 30, 340);
      t.platform(860, 470, 130);
      t.marble(925, 512);
      t.coinRow(5, 440);
      t.beetle(600, 70);
      t.gap(400);
      t.platform(130, 40, 140);
      t.coinRow(3, 158, 80);

      // ----- wind up and fly through the applause -----
      t.flat(640);
      t.power(90, "sock", 60);
      t.baddie("globo", 260, 46, 100);
      t.pinata(400, 200);
      t.sign(530, "Stand still, hold Down,\nlet go to launch!");
      t.ramp(300, 110);
      t.coinRow(4, 90);
      t.flat(620);
      applause(t, 0, 420, 130);
      t.spring(520);
      t.coinRow(1, 520, 200);

      // ----- one last row of candles, then the bell -----
      t.up(260, 90);
      t.coinRow(5, 40);
      t.flat(740);
      t.gadget("candleRow", 110, 0, { count: 9 });
      t.coinArc(7, 100, 290, 50, 76);
      t.goal(520);
    }
  });
})();
