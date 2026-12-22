// ============================================================
//  STUDIO STORY 7: POP-UP WEEKS (October 2026)
//  Time to move! Classes pop up around the neighborhood.
//
//  In this file:
//    1. the colors and the evening background
//    2. new looks for platforms, cushions, boxes, mats and the bell
//    3. RAFAGA, the wind-up fan (a baddie)
//    4. POP TENT, the folded canopy you can spring open (a gadget)
//    5. LEAF PILE, leaves to kick (a gadget, just for fun)
//    6. the level
// ============================================================

(function () {
  const kit = Art.kit;

  // The colors of this world
  const MARIGOLD = "#F28C28", GOLD = "#F6C445", PURPLE = "#8E3B8C";
  const PINK = "#D9416B", TEAL = "#2C5E6E", NIGHT = "#231A2B", CREAM = "#FFF1D6";
  const LEAF_COLORS = [MARIGOLD, GOLD, "#C9502F", "#B9763A"];

  // ---------- numbers to play with ----------
  const WIND_REACH = 230;    // how far the fan blows
  const WIND_PUSH = 150;     // how hard it blows
  const BLOW_TIME = 2.6;     // seconds of wind before it turns around
  const TURN_TIME = 0.8;     // seconds to turn
  const TENT_WIDE = 160;     // how wide an open canopy is
  const TENT_TALL = 96;      // how high it stands
  const TENT_BOUNCE = 1.25;  // jumps from a canopy are this much stronger


  // ==========================================================
  //  1. THE EVENING
  // ==========================================================

  const LOOP = 1600;         // background pictures repeat after this many pixels
  const candles = [];        // where the candle windows are, so they can flicker

  const colors = {
    ink: NIGHT,
    sky: "#e88a5c",
    skyStops: ["#80508c", "#d56f74", "#f4a45a", "#fcd98c"],
    sun: "#fff0bd", sunX: 0.3, sunY: 215, sunSize: 46,
    haze: "rgba(255, 200, 130, 0.10)",
    // a pale sidewalk with leaves on it
    marks: "seams",
    cap: "#d9ccc0", capLight: "#fbf1de", capDark: "#a8949a", trim: "#b5a2a0",
    groundTop: "#4d3a5e", groundMid: "#3f2e50", groundDeep: "#322342",
    buried: "#66507a", plant: "#e2852f", flower: GOLD,
    // brick ledges
    stone: "#b8687a", stoneLight: "#d58c8c", stoneDark: "#935070", mortar: "#54345c",
    plank: MARIGOLD, clothA: CREAM, clothB: PURPLE
  };

  function paintClouds(pen) {
    for (let i = 0; i < 8; i++) {
      const y = 50 + kit.hash(i, 501) * 170;
      const w = 150 + kit.hash(i, 502) * 200;
      kit.wrapped(i * LOOP / 8 + kit.hash(i, 503) * 70, w, function (x) {
        pen.fillStyle = i % 2 === 0 ? "rgba(255, 205, 150, 0.45)" : "rgba(226, 130, 130, 0.40)";
        pen.beginPath();
        kit.roundBox(pen, x - w / 2, y, w, 11, 6);
        kit.roundBox(pen, x - w * 0.2, y - 9, w * 0.45, 13, 7);
        pen.fill();
      });
    }
  }

  // Far away: soft hills and a sleepy line of rooftops.
  function paintFar(pen) {
    kit.paintHill(pen, 66, 34, 0.8, 270, "#eeb07c");
    kit.paintHill(pen, 104, 30, 2.6, 270, "#e09a7c");
    for (let i = 0; i < 30; i++) {
      const w = 26 + kit.hash(i, 511) * 24;
      const h = 14 + kit.hash(i, 512) * 26;
      kit.wrapped(i * LOOP / 30, 40, function (x) {
        const base = kit.hillY(x, 104, 30, 2.6) + 10;
        kit.box(pen, x - w / 2, base - h, w, h + 10, "#d68c7c");
        kit.box(pen, x - w / 2 - 2, base - h - 3, w + 4, 4, "#cb7f79");
        if (kit.hash(i, 513) < 0.6) kit.box(pen, x - 5, base - h + 7, 4, 5, "#ffdf9d");
        if (kit.hash(i, 514) < 0.5) kit.box(pen, x + 4, base - h + 7, 4, 5, "#ffdf9d");
      });
    }
  }

  // The park: autumn trees, a winding path, and little lamps.
  function paintPark(pen) {
    const leaves = ["#dd8a4e", "#d8a052", "#c56e5a", "#cf7b4c"];
    kit.paintHill(pen, 100, 34, 4.2, 340, "#bd7672");
    for (let i = 0; i < 22; i++) {
      kit.wrapped(i * LOOP / 22 + kit.hash(i, 521) * 26, 70, function (x) {
        const base = kit.hillY(x, 100, 34, 4.2) + 12;
        kit.paintRoundTree(pen, x, base, 16 + kit.hash(i, 522) * 10, kit.pick(leaves, i, 523), "#94566a");
      });
    }
    kit.paintHill(pen, 140, 30, 4.2, 340, "#a9667a");
    paintPath(pen);
    for (let i = 0; i < 8; i++) {
      kit.wrapped(i * LOOP / 8 + 60, 50, function (x) {
        const base = kit.hillY(x, 140, 30, 4.2) + 26;
        kit.box(pen, x - 1.5, base - 44, 3, 44, "#7d4a6e");
        kit.glow(pen, x, base - 47, 24, "255, 210, 120", 0.7);
        pen.beginPath();
        kit.circle(pen, x, base - 47, 5);
        pen.fillStyle = "#ffe3a0";
        pen.fill();
      });
    }
  }

  function paintPath(pen) {
    pen.beginPath();
    for (let x = -10; x <= LOOP + 14; x += 10) {
      const y = kit.hillY(x, 140, 30, 4.2) + 46 + Math.sin(x / LOOP * kit.TAU * 4) * 12;
      if (x === -10) pen.moveTo(x, y); else pen.lineTo(x, y);
    }
    pen.lineWidth = 15;
    pen.strokeStyle = "#cf9188";
    pen.stroke();
  }

  // Close to us: flat rooftops with candles in the windows.
  function paintRooftops(pen) {
    const walls = ["#5d5479", "#4f5f78", "#69507a"];
    const count = 8;
    kit.box(pen, 0, 262, LOOP + 4, 48, "#54506f");       // the street between the buildings
    candles.length = 0;
    for (let i = 0; i < count; i++) {
      const w = 150 + kit.hash(i, 531) * 34;
      const top = 66 + kit.hash(i, 532) * 66;
      const wall = kit.pick(walls, i, 533);
      const middle = i * LOOP / count + 90;
      kit.wrapped(middle, 110, function (x) { paintBuilding(pen, x, top, w, wall, i); });
      for (let k = 0; k < 3; k++) {
        if (hasCandle(i, k)) candles.push({ x: middle - w / 2 + w * (k + 0.5) / 3, y: top + 44, n: i * 3 + k });
      }
    }
  }

  function hasCandle(building, window) { return kit.hash(building * 7 + window, 534) < 0.6; }

  function paintBuilding(pen, x, top, w, wall, i) {
    const left = x - w / 2;
    // a garden box or a small stair house on the roof
    if (i % 2 === 0) {
      kit.box(pen, left + 18, top - 30, 40, 32, kit.darker(wall, 0.1));
      kit.box(pen, left + 14, top - 34, 48, 6, kit.lighter(wall, 0.12));
    } else {
      kit.box(pen, left + w - 66, top - 9, 46, 10, "#7d5672");
      for (let k = 0; k < 4; k++) kit.paintBush(pen, left + w - 60 + k * 12, top - 8, 9, k % 2 ? "#c9803f" : "#c9943f");
    }
    kit.box(pen, left, top, w, 300, wall);
    kit.box(pen, left + w * 0.74, top, w * 0.26, 300, kit.darker(wall, 0.12));
    kit.box(pen, left - 5, top - 4, w + 10, 9, kit.lighter(wall, 0.16));
    kit.box(pen, left - 5, top + 5, w + 10, 3, kit.darker(wall, 0.18));
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 3; k++) {
        const wx = left + w * (k + 0.5) / 3;
        const candle = row === 0 && hasCandle(i, k);
        kit.paintWindow(pen, wx - 10, top + 26 + row * 62, 20, 30, candle ? "#e9a45f" : kit.darker(wall, 0.24), kit.lighter(wall, 0.1));
        if (candle) paintCandle(pen, wx, top + 56);
      }
    }
  }

  function paintCandle(pen, x, y) {
    kit.box(pen, x - 2.5, y - 10, 5, 10, "#fff3d8");
    pen.beginPath();
    kit.oval(pen, x, y - 14, 2.2, 4);
    pen.fillStyle = "#fffbe0";
    pen.fill();
  }

  // ---------- things that move in the background ----------

  // Marigold garlands and cut-paper banners between tall poles.
  function drawGarlands(ctx, view, t) {
    const tile = 300;
    const slide = kit.layerY(view, 0.42);
    kit.eachTile(view, 0.42, tile, function (i, x) {
      const y1 = 104 + kit.hash(i, 541) * 44 + slide;
      const y2 = 104 + kit.hash(i + 1, 541) * 44 + slide;
      kit.box(ctx, x - 2.5, y1 - 8, 5, 330, "#80507c");
      const curve = { x: x, tile: tile, y1: y1, y2: y2, middle: (y1 + y2) / 2 + 84 };
      if (i % 2 === 0) drawMarigolds(ctx, curve, t, i);
      else drawBanners(ctx, curve, t, i);
    });
  }

  // A spot on a hanging string. part goes from 0 (left) to 1 (right).
  function onString(curve, part) {
    const rest = 1 - part;
    return {
      x: curve.x + curve.tile * part,
      y: rest * rest * curve.y1 + 2 * part * rest * curve.middle + part * part * curve.y2
    };
  }

  function drawString(ctx, curve) {
    ctx.beginPath();
    ctx.moveTo(curve.x, curve.y1);
    ctx.quadraticCurveTo(curve.x + curve.tile / 2, curve.middle, curve.x + curve.tile, curve.y2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#80507c";
    ctx.stroke();
  }

  function drawMarigolds(ctx, curve, t, i) {
    drawString(ctx, curve);
    const sizes = [[7.5, "#e08038"], [4.4, "#f2ab4c"]];      // dark petals, then a light middle
    for (const [size, color] of sizes) {
      ctx.beginPath();
      for (let k = 0; k < 19; k++) {
        const spot = onString(curve, (k + 0.5) / 19);
        kit.circle(ctx, spot.x, spot.y + 4 + Math.sin(t * 1.5 + i + k * 0.5) * 1.2, k % 5 === 2 ? size + 2 : size);
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function drawBanners(ctx, curve, t, i) {
    drawString(ctx, curve);
    const paper = ["#c9608a", "#eda658", "#96618f", "#64899a", "#f0c268"];
    for (let k = 0; k < 6; k++) {
      const spot = onString(curve, (k + 0.8) / 6.6);
      ctx.save();
      ctx.translate(spot.x, spot.y);
      ctx.rotate(Math.sin(t * 2 + i + k * 0.9) * 0.07);
      ctx.beginPath();
      traceBanner(ctx, (i + k) % 3);
      ctx.fillStyle = kit.pick(paper, i * 6 + k, 542);
      ctx.fill("evenodd");
      ctx.restore();
    }
  }

  // One sheet of cut paper. The small shapes inside become holes.
  function traceBanner(ctx, design) {
    ctx.moveTo(-17, 0);
    ctx.lineTo(17, 0);
    ctx.lineTo(17, 27);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(12.75 - i * 8.5, 37, 8.5 - i * 8.5, 27);
    ctx.closePath();
    if (design === 0) {                                      // a little sun
      kit.circle(ctx, 0, 14, 4);
      for (let i = 0; i < 8; i++) kit.circle(ctx, Math.cos(i * kit.TAU / 8) * 9, 14 + Math.sin(i * kit.TAU / 8) * 9, 1.8);
    } else if (design === 1) {                               // a candle flame with diamonds
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(9, 15, 0, 22);
      ctx.quadraticCurveTo(-9, 15, 0, 4);
      for (const x of [-11, 11]) kit.polygon(ctx, [x, 9, x + 3, 14, x, 19, x - 3, 14]);
    } else {                                                 // a flower
      for (let i = 0; i < 6; i++) kit.circle(ctx, Math.cos(i * kit.TAU / 6) * 7, 14 + Math.sin(i * kit.TAU / 6) * 7, 2.8);
      kit.circle(ctx, 0, 14, 2);
    }
  }

  // Candle light in the windows, never quite still.
  function drawCandleGlow(ctx, view, t) {
    const slide = 240 + kit.layerY(view, 0.42);
    for (const candle of candles) {
      let x = (candle.x - view.x * 0.42) % LOOP;
      if (x < -40) x += LOOP;
      for (; x < view.w + 40; x += LOOP) {
        kit.glow(ctx, x, candle.y + slide, 32, "255, 196, 96", 0.5 + 0.12 * Math.sin(t * 5 + candle.n * 2) + 0.06 * Math.sin(t * 13 + candle.n));
      }
    }
  }

  function traceLeaf(ctx, size) {
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(0, -size * 0.85, size, 0);
    ctx.quadraticCurveTo(0, size * 0.85, -size, 0);
  }

  // Leaves that drift across the evening.
  function drawDriftingLeaves(ctx, view, t) {
    const wide = view.w + 80;
    for (let i = 0; i < 14; i++) {
      const far = 0.5 + kit.hash(i, 551) * 0.4;
      const along = kit.hash(i, 552) * wide + t * (26 + i * 3) - view.x * far;
      const x = ((along % wide) + wide) % wide - 40;
      const y = (kit.hash(i, 553) * 600 + t * (18 + kit.hash(i, 554) * 16)) % 600 - 30 + Math.sin(t * 1.4 + i) * 14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 1.1 + i * 2) * 1.2 + i);
      ctx.beginPath();
      traceLeaf(ctx, 5 + far * 4);
      ctx.fillStyle = kit.mix(LEAF_COLORS[i % 4], "#f4a45a", 0.3);
      ctx.fill();
      ctx.restore();
    }
  }

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 270, 0.03, null, paintClouds),
      far: kit.makeStrip(170, 270, 0.09, "#e09a7c", paintFar),
      middle: kit.makeStrip(205, 340, 0.2, "#a9667a", paintPark),
      near: kit.makeStrip(240, 310, 0.42, "#54506f", paintRooftops)
    };
  }

  const live = {
    back: drawGarlands,
    front(ctx, view, t) { drawCandleGlow(ctx, view, t); drawDriftingLeaves(ctx, view, t); }
  };


  // ==========================================================
  //  2. NEW LOOKS FOR THINGS
  // ==========================================================

  // Platforms are canopy tops. An open tent draws its own, on top of its legs.
  function drawPlatform(ctx, p, theme, t) {
    if (!p.isTent) drawCanopy(ctx, p, t);
  }

  function drawCanopy(ctx, p, t) {
    const w = Math.max(40, p.w);
    const cloth = p.cloth || (p.moving ? PINK : kit.pick([MARIGOLD, PURPLE, "#3F8797"], Math.round(p.homeX || 0), 571));
    const sag = (p.dip || 0) * 9;
    kit.begin(ctx, p.x, p.y + (p.lower || 0));
    if (p.moving) for (const x of [16, w - 16]) drawPinwheel(ctx, x, 24, t * 4);

    // the hanging edge, one scallop per stripe
    const count = Math.max(3, Math.round(w / 20));
    const each = w / count;
    for (let i = 0; i < count; i++) {
      kit.inked(ctx, function () {
        ctx.moveTo(i * each, 11);
        ctx.lineTo((i + 1) * each, 11);
        ctx.lineTo((i + 1) * each, 17);
        ctx.quadraticCurveTo((i + 0.5) * each, 29, i * each, 17);
        ctx.closePath();
      }, i % 2 === 0 ? cloth : CREAM, 2, NIGHT);
    }
    // the stretched top
    kit.toy(ctx, function () {
      ctx.moveTo(8, 0);
      ctx.quadraticCurveTo(w / 2, sag, w - 8, 0);
      ctx.lineTo(w, 13);
      ctx.lineTo(0, 13);
      ctx.closePath();
    }, CREAM, 3, NIGHT, function () {
      ctx.beginPath();
      for (let i = 0; i < count; i += 2) kit.polygon(ctx, [i * each, 14, (i + 1) * each, 14, (i + 1) * each, -1, i * each, -1]);
      ctx.fillStyle = cloth;
      ctx.fill();
      kit.box(ctx, 0, 9, w, 5, kit.SHADOW);
      kit.box(ctx, 4, 1.5, w - 8, 2.4, kit.SHINE);
      kit.box(ctx, w - 14, 0, 14, 14, kit.SHADOW);
    });
    ctx.restore();
  }

  // Pinwheels under a canopy say "I move".
  function drawPinwheel(ctx, x, y, turn) {
    for (let i = 0; i < 4; i++) {
      const a = turn + i * kit.TAU / 4;
      kit.inked(ctx, function () {
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
        ctx.lineTo(x + Math.cos(a + 0.8) * 8, y + Math.sin(a + 0.8) * 8);
        ctx.closePath();
      }, i % 2 === 0 ? GOLD : PURPLE, 2, NIGHT);
    }
    kit.rivet(ctx, x, y, 2.4);
  }

  // A stack of floor cushions. Boing!
  function drawCushions(ctx, s, t) {
    const press = Math.max(0, Math.min(1, s.squash || 0));
    const cushions = [[33, TEAL], [31, PINK], [28, GOLD]];
    const tall = 9.5 - press * 4;
    kit.begin(ctx, s.x, s.y);
    cushions.forEach(function ([half, color], i) {
      const wide = half + press * 5;
      const y = -(i + 1) * tall;
      const wobble = Math.sin((t || 0) * 30 + i * 2) * 2 * press;
      kit.toy(ctx, function () { kit.roundBox(ctx, -wide + wobble, y, wide * 2, tall + 1, 5); }, color, 3, NIGHT, function () {
        kit.box(ctx, -wide, y + tall * 0.62, wide * 2 + 4, tall, kit.SHADOW);
        kit.box(ctx, -wide + 5, y + 2, wide * 1.2, 2, kit.SHINE);
        kit.box(ctx, wide * 0.55, y, wide, tall + 2, kit.SHADOW);
      });
      kit.inked(ctx, function () { kit.circle(ctx, wobble, y + tall * 0.5, 2.6); }, CREAM, 1.8, NIGHT);
    });
    ctx.restore();
  }

  // A cardboard moving box with a star on it.
  function drawMovingBox(ctx, b) {
    const w = b.w, h = b.h, card = "#d6a468";
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, function () { kit.roundBox(ctx, 1, 1, w - 2, h - 2, 3); }, card, 3, NIGHT, function () {
      kit.box(ctx, w * 0.74, 0, w * 0.26, h, kit.darker(card, 0.16));
      kit.box(ctx, 0, h - 6, w, 6, kit.SHADOW);
      kit.box(ctx, 0, 1.5, w, 2.4, kit.SHINE);
      // the lid folds and a strip of tape
      kit.box(ctx, 0, 11, w, 1.8, kit.darker(card, 0.35));
      kit.box(ctx, w / 2 - 5, 0, 10, 16, "#f3dcae");
      kit.box(ctx, w / 2 - 5, 14.5, 10, 1.5, kit.darker(card, 0.2));
      ctx.beginPath();
      kit.star(ctx, w / 2, h * 0.64, 5, 10, 4.8, 0);
      ctx.fillStyle = PURPLE;
      ctx.fill();
    });
    ctx.restore();
  }

  // The hidden treasures: rolled mats in marigold and purple, 3 stripes.
  const MATS = [
    { mat: MARIGOLD, stripe: PURPLE, inside: GOLD },
    { mat: PURPLE, stripe: GOLD, inside: PINK },
    { mat: GOLD, stripe: "#B0508F", inside: MARIGOLD }
  ];

  function drawRolledMat(ctx, m, t) {
    const time = t || 0;
    const look = MATS[(m.i || 0) % 3];
    kit.begin(ctx, m.x, m.y + Math.sin(time * 2.2 + (m.i || 0)) * 2.5);
    ctx.save();
    ctx.rotate(-0.35);
    kit.toy(ctx, function () { kit.roundBox(ctx, -19, -9, 36, 18, 8); }, look.mat, 3, NIGHT, function () {
      for (let i = 0; i < 3; i++) kit.box(ctx, -13 + i * 7, -10, 3.6, 20, look.stripe);
      kit.box(ctx, -20, 3.5, 40, 7, kit.SHADOW);
      kit.box(ctx, -15, -6.5, 24, 2.2, kit.SHINE);
    });
    // the rolled end, a little spiral
    kit.inked(ctx, function () { kit.oval(ctx, 14, 0, 7, 9); }, look.inside, 3, NIGHT);
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const a = i * 0.72, r = 1 + i * 0.36;
      ctx.lineTo(14 + Math.cos(a) * r * 0.72, Math.sin(a) * r);
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
    ctx.restore();
    // twinkles, because mats are rare
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = time * 0.8 + i * kit.TAU / 3;
      const size = 3.2 + 2 * Math.sin(time * 4 + i * 2);
      kit.star(ctx, Math.cos(a) * 25, Math.sin(a) * 23, 4, size, size * 0.3, 0);
    }
    ctx.fillStyle = "#fffbe0";
    ctx.fill();
    ctx.restore();
  }

  // The goal: our bell on a handcart, packed and ready to roll.
  function drawBellCart(ctx, b, t) {
    const time = t || 0;
    const ring = Math.max(0, Math.min(1, b.ring || 0));
    kit.begin(ctx, b.x, b.y);
    // handle, then the cart bed
    kit.inkedLine(ctx, 66, -34, 104, -66, 5, "#c47f3a");
    kit.inkedLine(ctx, 98, -72, 111, -60, 6, PINK);
    drawPackedThings(ctx);
    for (const x of [-46, 46]) {
      kit.toy(ctx, function () { kit.roundBox(ctx, x - 5, -154, 10, 116, 3); }, "#c47f3a", 3, NIGHT, function () {
        kit.box(ctx, x + 1, -154, 5, 118, kit.SHADOW);
        kit.box(ctx, x - 4, -154, 2, 118, "#f0b878");
      });
    }
    kit.toy(ctx, function () { kit.roundBox(ctx, -58, -160, 116, 12, 5); }, PURPLE, 3, NIGHT, function () {
      kit.box(ctx, -58, -153, 116, 6, kit.SHADOW);
      kit.box(ctx, -54, -158.5, 100, 2.2, kit.SHINE);
    });
    kit.toy(ctx, function () { kit.roundBox(ctx, -76, -42, 152, 16, 4); }, TEAL, 3, NIGHT, function () {
      kit.box(ctx, -76, -33, 152, 8, kit.SHADOW);
      kit.box(ctx, -72, -40.5, 140, 2.4, kit.SHINE);
      for (let i = 0; i < 6; i++) { ctx.beginPath(); kit.star(ctx, -60 + i * 24, -33.5, 4, 5, 2.4, 0); ctx.fillStyle = GOLD; ctx.fill(); }
    });
    for (const x of [-44, 44]) drawCartWheel(ctx, x, -18, ring * time * 2);
    drawBellItself(ctx, Math.sin(time * 11) * 0.4 * ring + Math.sin(time * 1.3) * 0.02);
    drawCartGarland(ctx, time);
    if (ring > 0.02) drawDong(ctx, time, ring);
    ctx.restore();
  }

  function drawPackedThings(ctx) {
    kit.inked(ctx, function () { kit.roundBox(ctx, -72, -62, 24, 21, 3); }, "#d6a468", 3, NIGHT);
    kit.inked(ctx, function () { kit.roundBox(ctx, 52, -54, 22, 13, 6); }, MARIGOLD, 3, NIGHT);
    kit.box(ctx, 58, -53, 3, 11, PURPLE);
    kit.box(ctx, 64, -53, 3, 11, PURPLE);
  }

  function drawCartWheel(ctx, x, y, turn) {
    kit.inked(ctx, function () { kit.circle(ctx, x, y, 17); }, "#c47f3a", 3, NIGHT);
    kit.inked(ctx, function () { kit.circle(ctx, x, y, 11.5); }, CREAM, 2, NIGHT);
    for (let i = 0; i < 3; i++) {
      const a = turn + i * Math.PI / 3 + 0.3;
      kit.line(ctx, x - Math.cos(a) * 11, y - Math.sin(a) * 11, x + Math.cos(a) * 11, y + Math.sin(a) * 11, 3, "#c47f3a");
    }
    kit.inked(ctx, function () { kit.circle(ctx, x, y, 4); }, GOLD, 2, NIGHT);
  }

  function drawBellItself(ctx, swing) {
    ctx.save();
    ctx.translate(0, -148);
    ctx.rotate(swing);
    kit.inkedLine(ctx, 0, 40, -swing * 30, 78, 3, "#8a5a2c");
    kit.inked(ctx, function () { kit.circle(ctx, -swing * 30, 80, 6); }, "#a96a26", 3, NIGHT);
    kit.toy(ctx, function () {
      ctx.moveTo(-9, 4);
      ctx.bezierCurveTo(-28, 12, -20, 46, -33, 68);
      ctx.lineTo(33, 68);
      ctx.bezierCurveTo(20, 46, 28, 12, 9, 4);
      ctx.closePath();
    }, "#f7bd35", 3, NIGHT, function () {
      ctx.beginPath();
      kit.polygon(ctx, [8, 0, 13, 70, 40, 70, 40, 0]);
      ctx.fillStyle = "#d48a1c";
      ctx.fill();
      kit.line(ctx, -14, 18, -20, 52, 4, "#fff0ac");
      kit.box(ctx, -34, 54, 68, 3, "#a96a26");
      ctx.beginPath();
      kit.star(ctx, 0, 34, 8, 9, 5, 0);
      ctx.fillStyle = "#a96a26";
      ctx.fill();
    });
    kit.inked(ctx, function () { kit.roundBox(ctx, -36, 64, 72, 8, 4); }, "#ffd05a", 3, NIGHT);
    ctx.restore();
  }

  function drawCartGarland(ctx, time) {
    for (let i = 0; i < 11; i++) {
      const part = i / 10;
      const x = -56 + part * 112;
      const y = -146 + Math.sin(part * Math.PI) * 15 + Math.sin(time * 2 + i) * 0.8;
      kit.inked(ctx, function () { kit.circle(ctx, x, y, 5.6); }, i % 2 ? GOLD : MARIGOLD, 2, NIGHT);
    }
  }

  // Curved lines fly away from the bell: DONG!
  function drawDong(ctx, time, ring) {
    ctx.globalAlpha *= ring;
    for (let i = 0; i < 3; i++) {
      const size = 54 + ((time * 1.6 + i / 3) % 1) * 56;
      for (const middle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, -108, size, middle - 0.6, middle + 0.6);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fff3bd";
        ctx.stroke();
      }
    }
  }

  Art.addTheme("popups", colors, buildLayers, live, {
    platform: drawPlatform, spring: drawCushions, crate: drawMovingBox, marble: drawRolledMat, bell: drawBellCart
  });


  // ==========================================================
  //  3. RAFAGA: a tin fan that blows one way, then turns around
  //     The wind only pushes. Touching the fan is what hurts.
  // ==========================================================

  BADDIES.rafaga = {
    wide: 38, tall: 54, flies: false,

    move(world, e, h, dt) {
      const round = BLOW_TIME + TURN_TIME;
      const now = e.clock % round;
      const turning = Math.max(0, (now - BLOW_TIME) / TURN_TIME);       // 0 = blowing, 1 = done turning
      const before = Math.floor(e.clock / round) % 2 === 0 ? -1 : 1;
      e.face = before * Math.cos(turning * Math.PI);                    // slides from one side to the other
      e.dir = e.face < 0 ? -1 : 1;

      const wasBlowing = e.blowing;
      e.blowing = turning === 0;
      const heroNear = Math.abs(h.x - e.x) < 480;
      if (!heroNear) return;
      if (e.blowing && !wasBlowing) Sound.play("wind");
      if (e.blowing) { pushWithWind(world, e, h, dt); blowLeaves(world, e, dt); }
    },

    // Spinning into its front? The wind throws you back, no ouch.
    meet(world, e, h) {
      const inFront = (h.x - e.x) * e.dir > 0;
      if (!inFront || !h.spinning || !h.onGround) return false;
      h.speed = e.dir * 420;
      h.spinning = false;
      h.safeTime = Math.max(h.safeTime, 0.5);
      Sound.play("whoosh");
      puff(world, h.x, h.y - 20, 8, e.dir);
      return true;
    },

    draw: drawFan
  };

  // Is the hero in the wind? It gets wider and weaker farther away.
  function pushWithWind(world, e, h, dt) {
    const away = (h.x - e.x) * e.dir;
    if (away < 0 || away > WIND_REACH || h.hurt || world.won) return;
    const above = Math.abs((h.y - 22) - (e.y - 34));
    if (above > 34 + away * 0.22) return;
    const power = WIND_PUSH * (1 - 0.6 * away / WIND_REACH);
    moveSideways(h, world, e.dir * power * dt);
  }

  function blowLeaves(world, e, dt) {
    if (Math.random() > dt * 9) return;
    world.sparkles.push({
      x: e.x + e.dir * 26, y: e.y - 14 - Math.random() * 40,
      vx: e.dir * (190 + Math.random() * 130), vy: -20 - Math.random() * 50,
      size: 7 + Math.random() * 4, color: LEAF_COLORS[Math.floor(Math.random() * 4)],
      life: 0.9, turn: Math.random() * 6, fall: 50
    });
  }

  function drawFan(ctx, e, t) {
    const face = e.face === undefined ? -1 : e.face;
    const squeeze = Math.sign(face || 1) * Math.max(0.3, Math.abs(face));
    const blowing = e.blowing && !e.dancing;
    const shake = blowing ? Math.sin(t * 40) * 0.6 : 0;
    kit.begin(ctx, e.x, e.y);
    if (blowing) drawWind(ctx, e.dir, t);
    if (e.dancing) ctx.rotate(Math.sin(t * 7) * 0.16);

    // the foot and the neck
    kit.toy(ctx, function () { kit.roundBox(ctx, -18, -9, 36, 9, 4); }, PINK, 3, NIGHT, function () {
      kit.box(ctx, 4, -9, 16, 10, kit.SHADOW);
      kit.box(ctx, -14, -7.5, 20, 2, kit.SHINE);
    });
    kit.inkedLine(ctx, 0, -10, 0, -20, 6, GOLD);

    ctx.translate(shake, 0);
    ctx.scale(squeeze, 1);
    kit.windUpKey(ctx, -15, -38, -Math.PI / 2, t * 5);
    // a round tin head with a grumpy face
    kit.toy(ctx, function () { kit.circle(ctx, -3, -36, 14); }, "#4A97A6", 3, NIGHT, function () {
      kit.roundShadow(ctx, -3 - 4 * e.dir, -40, 14, 14);
      kit.box(ctx, -18, -29, 30, 3.5, GOLD);
      kit.line(ctx, -11, -44, -5, -47, 2.6, "#d4f1f2");
    });
    kit.grumpyEye(ctx, 0, -39, 4.4, !e.dancing);
    drawBlades(ctx, 15, -36, t * (blowing ? 26 : 7));
    ctx.restore();
  }

  // The round cage, seen from the side, with three blades inside.
  function drawBlades(ctx, x, y, turn) {
    kit.inked(ctx, function () { kit.oval(ctx, x, y, 8, 23); }, "#3b2c4c", 3, NIGHT);
    [GOLD, PINK, CREAM].forEach(function (color, i) {
      const a = turn + i * kit.TAU / 3;
      kit.line(ctx, x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 17, 5, color);
    });
    ctx.beginPath();
    kit.oval(ctx, x, y, 3.2, 23);
    kit.oval(ctx, x, y, 7, 12);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#e9e2ee";
    ctx.stroke();
    kit.inked(ctx, function () { kit.circle(ctx, x + 2, y, 3.6); }, MARIGOLD, 2, NIGHT);
  }

  // Curly white lines show where the wind goes.
  function drawWind(ctx, dir, t) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fffaf0";
    for (let i = 0; i < 6; i++) {
      const part = (t * 1.1 + i * 0.37) % 1;
      const x = 26 + part * (WIND_REACH - 60);
      const y = -34 + (i - 2.5) * (9 + part * 9);
      ctx.globalAlpha = 0.75 * Math.sin(part * Math.PI);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 14, y - 5, x + 26, y);
      ctx.quadraticCurveTo(x + 38, y + 5, x + 42, y - 3);
      ctx.stroke();
    }
    ctx.restore();
  }


  // ==========================================================
  //  4. POP TENT: a folded canopy. Spin into it or drill it,
  //     and it springs open. It stays open for the whole level.
  //     Options: week (the number on its flag), wide, tall
  // ==========================================================

  const WEEK_CLOTH = [PURPLE, MARIGOLD, PINK, PURPLE, "#3F8797"];

  GADGETS.popTent = {
    layer: "back",

    update(world, g, h, dt) {
      g.rattle = Math.max(0, (g.rattle || 0) - dt * 0.8);
      if (g.top) return bounceOnTent(world, g, h, dt);
      if (!heroTouches(h, g.x, g.y - 15, 26, 13)) return;
      if (h.spinning || h.drilling) openTent(world, g, h);
      else if (g.rattle === 0) { g.rattle = 1; say(world, g.x, g.y - 60, "Spin!"); Sound.play("tick"); }
    },

    draw(ctx, g, t) {
      if (g.top) drawOpenTent(ctx, g, t);
      else drawFoldedTent(ctx, g, t);
    }
  };

  // Pop! The canopy becomes a real platform and tosses the hero up.
  function openTent(world, g, h) {
    const w = g.wide || TENT_WIDE, tall = g.tall || TENT_TALL;
    g.pop = 0;
    g.top = {
      x: g.x - w / 2, y: g.y - tall, w: w, homeX: g.x - w / 2, homeY: g.y - tall,
      slideX: 0, slideY: 0, dx: 0, dy: 0, isTent: true, cloth: WEEK_CLOTH[g.week || 0], dip: 0, lower: tall
    };
    world.platforms.push(g.top);

    const pace = h.onGround ? h.speed : h.vx;
    leaveGround(h);
    h.vx = Math.max(-100, Math.min(100, pace));
    h.vy = -820;
    h.spinning = h.drilling = false;
    h.jumpsLeft = TWEAKS.jumpsInAir;
    h.airTime = 1;

    Sound.play("boing");
    burst(world, g.x, g.y - tall, 22, [MARIGOLD, GOLD, PINK, PURPLE, "#ffffff"]);
    dropCoins(world, g.x, g.y - tall - 10, 3);
    say(world, g.x, g.y - tall - 50, g.week ? "Week " + g.week + "!" : "Pop!");
    if (g.week) cheerForAllWeeks(world, g);
  }

  function cheerForAllWeeks(world, g) {
    const weeks = world.gadgets.filter(other => other.kind === "popTent" && other.week);
    if (!weeks.every(tent => tent.top)) return;
    say(world, g.x, g.y - 210, "All the pop-ups!");
    Sound.play("chime");
    dropCoins(world, g.x, g.y - 160, 10);
  }

  // The cloth dips when you land, and jumps from it go extra high.
  function bounceOnTent(world, g, h, dt) {
    const top = g.top;
    g.pop = Math.min(1, g.pop + dt * 3.2);
    top.lower = (g.tall || TENT_TALL) * (1 - springy(g.pop));
    top.dip = Math.max(0, top.dip - dt * 3);

    const on = h.standingOn === top;
    const justJumped = g.wasOn && !h.onGround && h.vy < -400;
    if (on && !g.wasOn) {
      top.dip = 1;
      if (g.wasDrilling) { leaveGround(h); h.vy = -1000; h.airTime = 1; h.jumpsLeft = TWEAKS.jumpsInAir; Sound.play("boing"); }
    }
    if (justJumped) { h.vy *= TENT_BOUNCE; top.dip = 1; Sound.play("boing"); }
    g.wasOn = on && h.onGround;
    g.wasDrilling = h.drilling;
  }

  // Goes from 0 to 1, but shoots past 1 a bit and comes back, like a spring.
  function springy(part) {
    return 1 - Math.cos(part * Math.PI * 2.5) * (1 - part) * (1 - part);
  }

  // Folded: a striped bundle with straps and a small numbered flag.
  function drawFoldedTent(ctx, g, t) {
    const cloth = WEEK_CLOTH[g.week || 0];
    const shake = Math.sin(t * 40) * 0.09 * (g.rattle || 0);
    const breathe = 1 + Math.sin(t * 3 + g.x) * 0.025;
    kit.begin(ctx, g.x, g.y);
    kit.glow(ctx, 0, -16, 58, "255, 214, 120", 0.4 + 0.12 * Math.sin(t * 3));
    ctx.rotate(shake);
    ctx.scale(1, breathe);
    drawWeekFlag(ctx, 24, -20, g.week, t);
    for (const y of [-19, -11]) kit.inkedLine(ctx, -41, y, 41, y, 4, "#d9d4e2");
    kit.toy(ctx, function () { kit.roundBox(ctx, -33, -28, 66, 27, 11); }, CREAM, 3, NIGHT, function () {
      for (let i = 0; i < 4; i++) kit.box(ctx, -33 + i * 19, -30, 9.5, 32, cloth);
      kit.box(ctx, -34, -9, 68, 10, kit.SHADOW);
      kit.box(ctx, -26, -25, 46, 2.6, kit.SHINE);
    });
    for (const x of [-18, 14]) kit.inked(ctx, function () { kit.roundBox(ctx, x - 3, -30, 7, 30, 2); }, TEAL, 2.2, NIGHT);
    // an arrow that says "I go up"
    kit.inked(ctx, function () { kit.polygon(ctx, [-2, -23, 7, -13, 2, -13, 2, -6, -6, -6, -6, -13, -11, -13]); }, GOLD, 2, NIGHT);
    ctx.restore();
  }

  function drawWeekFlag(ctx, x, y, week, t) {
    if (!week) return;
    const blow = Math.sin(t * 4 + week) * 2;
    kit.inkedLine(ctx, x, y, x, y - 38, 2.6, "#c47f3a");
    kit.inked(ctx, function () { kit.polygon(ctx, [x, y - 40, x + 28, y - 30 + blow, x, y - 18]); }, GOLD, 2.4, NIGHT);
    ctx.font = "bold 13px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = NIGHT;
    ctx.fillText(String(week), x + 9, y - 29 + blow * 0.3);
  }

  // Open: four thin legs, two mats rolled out, class is on!
  function drawOpenTent(ctx, g, t) {
    const half = g.top.w / 2;
    const tall = (g.tall || TENT_TALL) - g.top.lower;
    kit.begin(ctx, g.x, g.y);
    kit.glow(ctx, 0, -tall * 0.5, 80, "255, 206, 120", 0.35 * g.pop);
    kit.inkedLine(ctx, -half + 26, -2, -half + 26, -tall + 14, 2.4, "#a9a3b5");
    kit.inkedLine(ctx, half - 26, -2, half - 26, -tall + 14, 2.4, "#a9a3b5");
    drawOpenMat(ctx, -30, MARIGOLD, g.pop);
    drawOpenMat(ctx, 30, PURPLE, g.pop);
    for (const x of [-half + 9, half - 9]) {
      kit.inkedLine(ctx, x, -3, x, -tall + 14, 4, "#d9d4e2");
      kit.inked(ctx, function () { kit.roundBox(ctx, x - 7, -5, 14, 5, 2); }, TEAL, 2.4, NIGHT);
    }
    drawWeekFlag(ctx, half - 9, -tall + 4, g.week, t);
    ctx.restore();
    drawCanopy(ctx, g.top, t);
  }

  function drawOpenMat(ctx, x, color, howOpen) {
    const half = 6 + 18 * howOpen;
    kit.inked(ctx, function () { kit.roundBox(ctx, x - half, -5, half * 2, 5, 2); }, color, 2.2, NIGHT);
    kit.box(ctx, x - half + 3, -4, half, 1.4, kit.SHINE);
  }


  // ==========================================================
  //  5. LEAF PILE: run through it and the leaves fly up
  // ==========================================================

  GADGETS.leafPile = {
    layer: "front",
    update(world, g, h, dt) {
      g.rest = Math.max(0, (g.rest || 0) - dt);
      const kicked = h.onGround && Math.abs(h.vx) > 150 && heroTouches(h, g.x, g.y - 6, 24, 8);
      if (!kicked || g.rest > 0) return;
      g.rest = 1.2;
      Sound.play("paper");
      for (let i = 0; i < 10; i++) {
        world.sparkles.push({
          x: g.x + (i - 5) * 7, y: g.y - 8, vx: h.vx * 0.35 + (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 190,
          size: 8 + Math.random() * 4, color: LEAF_COLORS[i % 4], life: 0.9 + Math.random() * 0.4, turn: i, fall: 320
        });
      }
    },
    draw(ctx, g, t) {
      const full = 1 - (g.rest || 0) / 1.2 * 0.6;              // flatter just after a kick
      kit.begin(ctx, g.x, g.y);
      for (let i = 0; i < 13; i++) {
        const along = (kit.hash(i, 561) - 0.5) * 2;
        const high = (1 - along * along) * 15 * full * kit.hash(i, 562);
        ctx.save();
        ctx.translate(along * 40, -3 - high);
        ctx.rotate(kit.hash(i, 563) * 3 + Math.sin(t * 1.5 + i) * 0.06);
        kit.inked(ctx, function () { traceLeaf(ctx, 8); }, LEAF_COLORS[i % 4], 1.6, NIGHT);
        ctx.restore();
      }
      ctx.restore();
    }
  };


  // ==========================================================
  //  6. THE LEVEL: four stops, like four pop-up weeks
  // ==========================================================

  addLevel({
    id: "popups", world: "Studio Story", order: 7, name: "Pop-Up Weeks", year: "October 2026",
    card: "Time to move. We kept teaching, with pop-up classes around the neighborhood.",
    theme: "popups", music: "popups",

    build(t) {
      // ----- Week 1: the first tent, nice and safe -----
      t.flat(780);
      t.gadget("leafPile", 220);
      t.coinRow(5, 280);
      t.sign(490, "Run and hold Down:\npop the tent open");
      t.gadget("popTent", 670, 0, { week: 1 });
      t.flat(420);
      t.coinRow(4, 130);
      t.platform(50, 180, 130);
      t.coinRow(3, 73, 215);
      t.platform(250, 260, 130);
      t.coinRow(3, 273, 295);

      t.up(280, 80);
      t.coinRow(5, 50);
      t.flat(400);
      t.crates(180, 2, 2);
      t.gap(170);
      t.coinArc(5, -20, 210, 70);

      // ----- meet the fan, all alone -----
      t.flat(740);
      t.sign(110, "Wind only pushes.\nHop over the fan!");
      t.gadget("leafPile", 300);
      t.baddie("rafaga", 460, 0);
      t.coinArc(5, 370, 180, 70, 80);
      t.down(260, 90);
      t.coinRow(5, 40);

      // ----- Week 2: a tent before the big rooftop gap -----
      t.flat(560);
      t.power(120, "glide", 60);
      t.gadget("popTent", 340, 0, { week: 2 });
      t.gap(440);
      t.platform(80, 20, 110);
      t.platform(255, 30, 140);
      t.coinRow(2, 115, 60);
      t.coinRow(2, 305, 70);
      t.coinArc(7, 20, 390, 50, 200);
      t.flat(340);
      t.lantern(90);
      t.gadget("leafPile", 250);

      // ----- Week 3: the tent waits up on a ledge -----
      t.up(240, 70);
      t.coinRow(4, 40);
      t.flat(660);
      t.sign(60, "In the air, press Down\non the tent");
      t.wall(200, 170, 70);
      t.gadget("popTent", 285, 70, { week: 3, wide: 150 });
      t.platform(420, 270, 130);
      t.marble(485, 312);
      t.coinRow(3, 440, 34);
      t.gap(190);
      t.coinArc(5, -10, 210, 80);

      // ----- moving along: a fan, then moving canopies -----
      t.flat(700);
      t.power(100, "breath", 60);
      t.sign(220, "Bop the fan,\nor spin from behind");
      t.baddie("rafaga", 440, 0);
      t.pinata(590, 190);
      t.gap(560);
      t.mover(110, 20, 130, 60, 0, 4.4);
      t.mover(370, 50, 130, 0, 45, 3.8);
      t.coinRow(3, 130, 80);
      t.coinRow(3, 393, 140);
      t.hill(560, 110);
      t.coinRow(10, 70);

      // ----- cushions up to a roof -----
      t.flat(600);
      t.lantern(80);
      t.spring(240);
      t.platform(300, 240, 150);
      t.coinRow(3, 333, 275);
      t.platform(480, 330, 100);
      t.marble(530, 375);
      t.power(430, "band", 60);
      t.gap(180);
      t.coinArc(5, -10, 200, 80);

      // ----- Week 4: the highest route of all -----
      t.flat(760);
      t.sign(90, "Jump higher\nfrom a canopy");
      t.gadget("popTent", 310, 0, { week: 4 });
      t.platform(440, 270, 130);
      t.coinRow(3, 463, 305);
      t.platform(630, 360, 120);
      t.marble(690, 402);
      t.beetle(560, 60);
      t.gap(400);
      t.platform(130, 40, 140);
      t.coinRow(3, 158, 80);

      // ----- one last windy street, then the bell -----
      t.flat(800);
      t.power(100, "sock", 60);
      t.crates(240, 1, 2);
      t.baddie("rafaga", 520, 0);
      t.pinata(680, 200);
      t.down(260, 110);
      t.coinRow(5, 40);
      t.flat(700);
      t.gadget("leafPile", 160);
      t.coinRow(4, 220);
      t.goal(440);
    }
  });
})();
