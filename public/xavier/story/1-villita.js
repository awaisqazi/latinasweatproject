// ============================================================
//  STORY 1: POP-UP EN LA VILLITA
//  A hopeful early morning in a neighborhood park.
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

  const PEACH = "#F6C9A8";
  const CORAL = "#E8705A";
  const PLUM = "#7A3B69";
  const TEAL = "#2F8F83";
  const GOLD = "#F2B84B";
  const DARK = "#2B2233";
  const CREAM = "#FFF3DC";
  const STRIP = 1600;            // how long each background picture is

  // Far away things have more morning air in front of them.
  // 0 = right here, 1 = lost in the peach sky.
  function misty(color, howFar) { return mix(color, PEACH, howFar); }

  const colors = {
    ink: DARK,
    sky: PEACH,
    skyStops: ["#eeb1a4", "#F6C9A8", "#fbdcb6", "#fff0d2"],
    sun: "#fff8e2", sunX: 0.7, sunY: 206, sunSize: 44,
    haze: "rgba(255, 238, 214, 0.14)",
    // park grass on top, sidewalk and earth below
    cap: "#58ad83", capLight: "#bfe5a0", capDark: "#2F8F83", trim: "#358f76",
    groundTop: "#8d5074", groundMid: "#7A3B69", groundDeep: "#66305a",
    buried: "#9a5c80", plant: "#3f9d7c", flower: "#ffe3a0",
    stone: "#d98a70", stoneLight: "#f0b190", stoneDark: "#b96a5e", mortar: "#7d4256",
    plank: "#d99a5c", clothA: CREAM, clothB: TEAL
  };


  // ==========================================================
  //  2. THE WORLD BEHIND YOU
  // ==========================================================

  // Long thin clouds, still half asleep.
  function paintClouds(pen) {
    for (let i = 0; i < 8; i++) {
      const y = 34 + hash(i, 1) * 150;
      const w = 170 + hash(i, 2) * 200;
      kit.wrapped(i * STRIP / 8 + hash(i, 3) * 70, w, function (x) {
        pen.fillStyle = i % 2 === 0 ? "rgba(255, 246, 226, 0.6)" : "rgba(255, 226, 205, 0.6)";
        pen.beginPath();
        oval(pen, x, y, w / 2, 7);
        oval(pen, x + w * 0.12, y - 6, w * 0.28, 7);
        oval(pen, x - w * 0.2, y + 7, w * 0.26, 5);
        pen.fill();
      });
    }
  }

  // ---------- the far skyline: every tower is made up ----------

  function paintTowerTop(pen, x, top, w, kind) {
    pen.beginPath();
    if (kind === 0) {                                   // a round hat
      oval(pen, x, top + 1, w / 2, w * 0.36);
    } else if (kind === 1) {                            // a slanted roof
      polygon(pen, [x - w / 2, top + 1, x + w / 2, top - w * 0.5, x + w / 2, top + 1]);
    } else if (kind === 2) {                            // two small steps
      pen.rect(x - w * 0.34, top - 9, w * 0.68, 10);
      pen.rect(x - w * 0.18, top - 17, w * 0.36, 9);
    } else if (kind === 3) {                            // a water tank on legs
      pen.rect(x - w * 0.22, top - 8, 2, 9);
      pen.rect(x + w * 0.22 - 2, top - 8, 2, 9);
      roundBox(pen, x - w * 0.3, top - 22, w * 0.6, 15, 4);
    }
    pen.fill();
  }

  function paintTowerRow(pen, howMany, base, short, tall, color, salt) {
    for (let i = 0; i < howMany; i++) {
      const w = 34 + hash(i, salt) * 30;
      const h = short + hash(i, salt + 1) * (tall - short);
      const kind = Math.floor(hash(i, salt + 2) * 5);
      kit.wrapped((i + hash(i, salt + 3) * 0.5) * STRIP / howMany, 60, function (x) {
        box(pen, x - w / 2, base - h, w, h + 4, color);
        paintTowerTop(pen, x, base - h, w, kind);
        box(pen, x + w * 0.2, base - h, w * 0.3, h + 4, darker(color, 0.05));
        for (let y = base - h + 10; y < base - 14; y += 11) {      // sleepy windows
          box(pen, x - w * 0.36, y, w * 0.48, 2.4, lighter(color, 0.24));
        }
      });
    }
  }

  function paintSkyline(pen) {
    const back = misty(CORAL, 0.8);
    const front = misty(PLUM, 0.76);
    paintTowerRow(pen, 22, 220, 70, 150, back, 11);
    paintTowerRow(pen, 26, 220, 30, 88, front, 21);
    box(pen, 0, 216, STRIP + 4, 110, front);
  }

  // ---------- a street of brick two-flats with stoops ----------

  function paintHouseWindow(pen, x, y, awake, brick) {
    box(pen, x - 2, y - 3, 13, 3, misty(CREAM, 0.35));           // stone above
    box(pen, x, y, 9, 15, awake ? "#fbdf9f" : darker(brick, 0.22));
    box(pen, x, y + 7, 9, 1.2, lighter(brick, 0.3));
    box(pen, x - 2, y + 15, 13, 2.4, misty(CREAM, 0.35));        // sill
  }

  // Front steps: the best seat on the block.
  function paintStoop(pen, x, base, brick) {
    const stone = misty(CREAM, 0.42);
    box(pen, x - 6, base - 38, 12, 26, misty(TEAL, 0.42));       // door
    box(pen, x - 4, base - 35, 8, 9, "#fbdf9f");
    for (let step = 0; step < 4; step++) {
      const half = 9 + step * 2.6;
      box(pen, x - half, base - 12 + step * 3.4, half * 2, 3.6, step % 2 ? stone : lighter(stone, 0.2));
    }
    line(pen, x + 11, base - 22, x + 18, base - 4, 1.6, darker(brick, 0.3));
  }

  function paintTwoFlat(pen, x, base, w, h, brick, seed) {
    const left = x - w / 2;
    const top = base - h;
    const stone = misty(CREAM, 0.42);
    box(pen, left, top, w, h + 30, brick);
    for (let y = top + 12; y < base; y += 6) box(pen, left, y, w, 0.8, darker(brick, 0.07));
    box(pen, left + w * 0.8, top, w * 0.2, h + 30, darker(brick, 0.1));     // shady side
    box(pen, left + 5, top + 14, w * 0.52, h - 18, lighter(brick, 0.09));   // the part that sticks out
    // a flat roof with a little raised middle
    box(pen, x - w * 0.22, top - 8, w * 0.44, 9, brick);
    box(pen, x - w * 0.22 - 2, top - 10, w * 0.44 + 4, 3, stone);
    box(pen, left - 3, top, w + 6, 6, stone);
    box(pen, left - 3, top + 6, w + 6, 2, darker(brick, 0.2));
    // upstairs and downstairs
    for (let floor = 0; floor < 2; floor++) {
      const y = top + 22 + floor * (h - 26) * 0.48;
      paintHouseWindow(pen, left + 10, y, hash(seed * 5 + floor, 31) < 0.5, brick);
      paintHouseWindow(pen, left + w * 0.34, y, hash(seed * 5 + floor, 32) < 0.4, brick);
      if (floor === 0) paintHouseWindow(pen, left + w * 0.7, y, hash(seed, 33) < 0.5, brick);
    }
    paintStoop(pen, left + w * 0.76, base, brick);
  }

  function paintStreet(pen) {
    const bricks = [misty(CORAL, 0.42), misty("#c9675c", 0.42), misty(PLUM, 0.58), misty("#d98f58", 0.45)];
    const base = 196;
    const howMany = 19;
    for (let i = 0; i < howMany; i++) {
      const x = (i + 0.5) * STRIP / howMany;
      kit.wrapped(x, 60, function (px) {
        if (i % 5 === 3) {                                       // a small yard with a tree
          paintParkTree(pen, px, base + 4, 21, misty(TEAL, 0.5), misty(PLUM, 0.5));
        } else {
          paintTwoFlat(pen, px, base, 66 + hash(i, 35) * 12, 98 + hash(i, 36) * 26, pick(bricks, i, 37), i);
        }
      });
    }
    box(pen, 0, base, STRIP + 4, 8, misty(CREAM, 0.5));          // sidewalk
    box(pen, 0, base + 8, STRIP + 4, 140, misty(PLUM, 0.62));    // street
  }

  // ---------- the park: trees, a welcome arch and a paleta cart ----------

  function paintParkTree(pen, x, base, size, leaf, trunk) {
    pen.beginPath();
    polygon(pen, [x - size * 0.2, base, x - size * 0.09, base - size * 2, x + size * 0.09, base - size * 2, x + size * 0.2, base]);
    pen.fillStyle = trunk;
    pen.fill();
    paintLeafBall(pen, x, base - size * 2.1, size, darker(leaf, 0.1));
    paintLeafBall(pen, x - size * 0.16, base - size * 2.24, size * 0.84, leaf);
    paintLeafBall(pen, x - size * 0.44, base - size * 2.56, size * 0.34, lighter(leaf, 0.16));
  }

  function paintLeafBall(pen, x, y, size, color) {
    pen.beginPath();
    circle(pen, x - size * 0.72, y + size * 0.12, size * 0.62);
    circle(pen, x, y - size * 0.4, size * 0.86);
    circle(pen, x + size * 0.76, y + size * 0.1, size * 0.6);
    circle(pen, x, y + size * 0.3, size * 0.66);
    pen.fillStyle = color;
    pen.fill();
  }

  // One big hoop of clay blocks with a fan of tiles on top. No words on it.
  function paintWelcomeArch(pen, x, base) {
    const clay = misty(CORAL, 0.34);
    const middle = base - 82;
    pen.save();
    pen.lineCap = "butt";
    for (let i = 0; i < 9; i++) {                                // the fan of tiles
      const angle = Math.PI * (1.18 + i * 0.08);
      pen.beginPath();
      pen.arc(x, middle, 98, angle - 0.1, angle + 0.1);
      pen.lineWidth = i % 2 === 0 ? 26 : 18;
      pen.strokeStyle = i % 2 === 0 ? misty(GOLD, 0.35) : misty(TEAL, 0.42);
      pen.stroke();
    }
    traceHoop(pen, x, base, middle, 74, Math.PI);
    pen.lineWidth = 30;
    pen.strokeStyle = clay;
    pen.stroke();
    traceHoop(pen, x, base, middle, 74, Math.PI * 1.55);         // the shady half
    pen.strokeStyle = darker(clay, 0.1);
    pen.stroke();
    for (let i = 1; i < 12; i++) {                               // lines between the blocks
      const angle = Math.PI * (1 + i / 12);
      const c = Math.cos(angle), s = Math.sin(angle);
      line(pen, x + c * 59, middle + s * 59, x + c * 89, middle + s * 89, 1.6, darker(clay, 0.16));
    }
    traceHoop(pen, x, base, middle, 87, Math.PI);
    pen.lineWidth = 3;
    pen.strokeStyle = lighter(clay, 0.28);
    pen.stroke();
    pen.restore();
    for (const way of [-1, 1]) {                                 // a flower pot at each foot
      kit.paintBush(pen, x + way * 74, base - 24, 13, misty(TEAL, 0.32));
      box(pen, x + way * 74 - 20, base - 19, 40, 22, misty(GOLD, 0.4));
      box(pen, x + way * 74 - 20, base - 19, 40, 4, misty(CREAM, 0.3));
    }
  }

  // Starts at "from" on the curve, so we can paint only the right part.
  function traceHoop(pen, x, base, middle, size, from) {
    pen.beginPath();
    if (from === Math.PI) pen.moveTo(x - size, base);
    pen.arc(x, middle, size, from, Math.PI * 2);
    pen.lineTo(x + size, base);
  }

  // Cold paletas, even at sunrise.
  function paintPaletaCart(pen, x, base) {
    const body = misty(CREAM, 0.22);
    const wheel = misty(PLUM, 0.4);
    line(pen, x + 8, base - 40, x + 8, base - 92, 3, wheel);     // umbrella pole
    for (let i = 0; i < 6; i++) {                                // umbrella slices
      pen.beginPath();
      pen.moveTo(x + 8, base - 116);
      pen.quadraticCurveTo(x - 32 + i * 16, base - 112, x - 34 + i * 14, base - 88);
      pen.lineTo(x - 20 + i * 14, base - 88);
      pen.quadraticCurveTo(x - 16 + i * 13, base - 112, x + 8, base - 116);
      pen.fillStyle = i % 2 === 0 ? misty(CORAL, 0.25) : body;
      pen.fill();
    }
    line(pen, x - 34, base - 44, x - 50, base - 52, 3.4, wheel); // push handle
    pen.beginPath();
    roundBox(pen, x - 36, base - 48, 72, 34, 5);
    pen.fillStyle = body;
    pen.fill();
    box(pen, x - 36, base - 24, 72, 6, misty(TEAL, 0.3));
    box(pen, x - 38, base - 50, 76, 5, misty(TEAL, 0.3));
    for (let i = 0; i < 3; i++) {                                // three painted paletas
      const px = x - 20 + i * 18;
      box(pen, px - 1, base - 31, 2, 6, misty("#b5713a", 0.3));
      pen.beginPath();
      roundBox(pen, px - 4, base - 42, 8, 12, 4);
      pen.fillStyle = misty([CORAL, GOLD, TEAL][i], 0.2);
      pen.fill();
    }
    for (const wx of [x - 20, x + 20]) {
      pen.beginPath();
      circle(pen, wx, base - 9, 10);
      pen.fillStyle = wheel;
      pen.fill();
      pen.beginPath();
      circle(pen, wx, base - 9, 5.5);
      pen.fillStyle = body;
      pen.fill();
    }
  }

  function parkY(x) { return kit.hillY(x, 186, 20, 2.2); }

  function paintPark(pen) {
    const leaves = [misty(TEAL, 0.38), misty(TEAL, 0.44), misty("#5da56a", 0.42)];
    const trunk = misty(PLUM, 0.42);
    // Trees go anywhere except in front of the arch and the cart.
    for (let i = 0; i < 17; i++) {
      const x = (i + hash(i, 41) * 0.5) * STRIP / 17;
      if (Math.abs(x - 470) < 130 || Math.abs(x - 1130) < 90) continue;
      kit.wrapped(x, 60, function (px) {
        const base = parkY(px) + 8;
        if (hash(i, 42) < 0.72) paintParkTree(pen, px, base, 24 + hash(i, 43) * 12, pick(leaves, i, 44), trunk);
        else kit.paintBush(pen, px, base - 4, 17, pick(leaves, i, 44));
      });
    }
    paintWelcomeArch(pen, 470, parkY(470) + 8);
    paintPaletaCart(pen, 1130, parkY(1130) + 9);
    kit.paintHill(pen, 186, 20, 2.2, 360, misty("#5fb27e", 0.42));
    kit.paintHill(pen, 222, 16, 4.4, 360, misty(TEAL, 0.42));
  }

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 220, 0.03, null, paintClouds),
      far: kit.makeStrip(112, 320, 0.09, misty(PLUM, 0.76), paintSkyline),
      middle: kit.makeStrip(176, 340, 0.2, misty(PLUM, 0.62), paintStreet),
      near: kit.makeStrip(196, 350, 0.42, misty(TEAL, 0.42), paintPark)
    };
  }

  // ---------- things that move: paper flags and birds ----------

  const FLAGS = [misty(CORAL, 0.2), misty(TEAL, 0.35), misty(GOLD, 0.15), misty(PLUM, 0.45), CREAM];

  function drawFlagStrings(ctx, view, t) {
    const tile = 310;
    const slide = kit.layerY(view, 0.32);
    kit.eachTile(view, 0.32, tile, function (i, x) {
      const y1 = 122 + hash(i, 51) * 44 + slide;
      const y2 = 122 + hash(i + 1, 51) * 44 + slide;
      const dip = (y1 + y2) / 2 + 76;
      box(ctx, x - 2, y1 - 6, 4, 330, misty(PLUM, 0.5));
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + tile / 2, dip, x + tile, y2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = misty(PLUM, 0.4);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const u = (k + 0.8) / 8.6;
        const flagY = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * dip + u * u * y2;
        const blow = Math.sin(t * 2 + i * 1.9 + k * 0.7) * 3.5;
        drawPaperFlag(ctx, x + tile * u, flagY, blow, FLAGS[(i * 3 + k + 9000) % FLAGS.length]);
      }
    });
  }

  // A paper flag with a wavy edge and a snipped-out sun.
  function drawPaperFlag(ctx, x, y, blow, color) {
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
    ctx.beginPath();
    star(ctx, x + blow * 0.5, y + 10, 8, 5, 2.4, 0);
    ctx.fillStyle = "rgba(255, 246, 224, 0.7)";
    ctx.fill();
  }

  // Three little birds, up before everybody else.
  function drawBirds(ctx, view, t) {
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = misty(PLUM, 0.35);
    for (let i = 0; i < 3; i++) {
      const wide = view.w + 200;
      const x = (t * (20 + i * 3) + i * 74 + 160) % wide - 100;
      const y = 86 + i * 17 + Math.sin(t * 0.8 + i) * 8 + kit.layerY(view, 0.1);
      const flap = Math.sin(t * 7 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - flap);
      ctx.quadraticCurveTo(x - 4, y - 4, x, y);
      ctx.quadraticCurveTo(x + 4, y - 4, x + 9, y - flap);
      ctx.stroke();
    }
  }

  const live = {
    back(ctx, view, t) {
      drawBirds(ctx, view, t);
      drawFlagStrings(ctx, view, t);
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
      const left = g.from + i * g.wide + 2;
      const right = left + g.wide - 4;
      const middle = (left + right) / 2;
      slabs.push([left, middle, right].map(x => ({ x, y: (groundAt(world, x) ?? g.y) + 30 })));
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
      const tones = ["#c9939c", "#bd8794", "#d09ca0"];
      for (const slab of g.slabs) {
        const tone = pick(tones, Math.round(slab[0].x), 71);
        ctx.beginPath();
        traceSlab(ctx, slab, 0, 30);
        ctx.fillStyle = darker(tone, 0.22);
        ctx.fill();
        ctx.beginPath();
        traceSlab(ctx, slab, 0, 24);
        ctx.fillStyle = tone;
        ctx.fill();
        ctx.beginPath();
        traceSlab(ctx, slab, 0, 3);
        ctx.fillStyle = lighter(tone, 0.32);
        ctx.fill();
      }
    }
  };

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
      t.gadgets.push({ kind: "villitaSidewalk", x: x + wide, up: 0, edgeY: t.y, clock: 0, from: x, wide, howMany });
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
