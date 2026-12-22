// ============================================================
//  STORY 9: RIBBON DAY AT MURAL PARK
//
//  A victory lap! Hills, walls, movers and launches, then a
//  happy run through the new studio to the door.
//
//  In this file, from top to bottom:
//    1. colors        4. the baddie: enredo, a tape tangle
//    2. the world     5. the gadgets: ribbon, matParade ...
//    3. new looks     6. the level itself
// ============================================================

(function () {

  // The brushes we borrow from art.js.
  const { TAU, SHADOW, hash, pick, begin, mix, lighter, darker, roundBox, circle, oval, polygon, star, inked, toy,
          roundShadow, box, line, rivet, glow, makeStrip, layerY, wrapped, eachTile, paintRoundTree, windUpKey,
          grumpyEye } = Art.kit;


  // ==========================================================
  //  1. COLORS
  // ==========================================================

  const CORAL = "#F25F4C";
  const SUNNY = "#F7B32B";
  const TEAL = "#2A9D8F";
  const PURPLE = "#7B4EA3";
  const BLUE = "#3F8FD2";
  const CREAM = "#FFF4DC";
  const NAVY = "#1D2433";          // the dark outline color here
  const AIR = "#D8EBF2";           // far away things fade into this color
  const PARTY = [CORAL, SUNNY, TEAL, PURPLE, BLUE];
  const HIDDEN = "rgba(0, 0, 0, 0)";    // see-through: no grass grows indoors

  const COLORS = {
    ink: NAVY,
    sky: "#BFE3F2",
    skyStops: ["#8CCBEA", "#BFE3F2", "#DFF2F8", "#FDF5E0"],
    sun: "#FFF9E3", sunX: 0.8, sunY: 112, sunSize: 38,
    haze: "rgba(226, 243, 250, 0.16)",
    // ground: pale pavers on top, warm brick below
    cap: "#EAD3B4", capLight: "#FFF3DA", capDark: HIDDEN, trim: "#D3AF8A",
    groundTop: "#B9634F", groundMid: "#A05147", groundDeep: "#864141",
    buried: "#CB7C64", plant: HIDDEN, flower: HIDDEN,     // "paving" adds its own sprouts
    // blocks are bricks with fresh teal paint
    stone: "#4FB3A5", stoneLight: "#8DD6C9", stoneDark: "#2F8B80", mortar: "#1F5F5B",
    plank: "#E6B566", clothA: CREAM, clothB: CORAL
  };


  // ---------- small brushes used all over this file ----------

  // A thick line with a navy edge: posts, ropes, arms and legs.
  function tube(ctx, x1, y1, x2, y2, width, color) {
    line(ctx, x1, y1, x2, y2, width + 3.4, NAVY);
    line(ctx, x1, y1, x2, y2, width, color);
  }

  // Is this spot on the screen? No need to draw what nobody can see.
  function canSee(x) {
    return typeof onScreen !== "function" || onScreen(x, 140);
  }

  // A big gift bow. size is about half as wide as the bow.
  function drawBow(ctx, x, y, size, color, sway) {
    const ink = 2.6 * 20 / size;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 20, size / 20);
    for (const way of [-1, 1]) {
      const tip = way * 11 + sway;
      inked(ctx, function () {
        polygon(ctx, [way * -2, 2, tip - 4, 21, tip, 17, tip + 5, 22, way * 5, 2]);
      }, darker(color, 0.16), ink, NAVY);
    }
    for (const way of [-1, 1]) {
      toy(ctx, function () {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(way * 6, -14, way * 23, -15, way * 21, -1);
        ctx.bezierCurveTo(way * 21, 10, way * 8, 7, 0, 0);
        ctx.closePath();
      }, color, ink, NAVY, function () {
        ctx.beginPath();
        oval(ctx, way * 13, -1, 4.5, 3.2);
        ctx.fillStyle = darker(color, 0.4);
        ctx.fill();
        line(ctx, way * 7, -7, way * 15, -9.5, 2, lighter(color, 0.5));
      });
    }
    inked(ctx, function () { roundBox(ctx, -5, -5, 10, 10, 4); }, lighter(color, 0.15), ink, NAVY);
    ctx.restore();
  }

  // A round balloon with its knot. Leave out the ink for far away ones.
  function drawBalloon(ctx, x, y, size, color, ink) {
    ctx.beginPath();
    oval(ctx, x, y, size, size * 1.2);
    polygon(ctx, [x - size * 0.25, y + size * 1.42, x, y + size * 1.1, x + size * 0.25, y + size * 1.42]);
    if (ink) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - size * 0.38, y - size * 0.5, size * 0.17, size * 0.32, 0.5, 0, TAU);
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.fill();
  }

  // Little bits of paper that float down slowly.
  function flutter(world, x, y, howMany, colors) {
    for (let i = 0; i < howMany; i++) {
      world.sparkles.push({
        x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 320, vy: -80 - Math.random() * 260,
        size: 6 + Math.random() * 7, color: colors[i % colors.length],
        life: 0.9 + Math.random() * 0.9, turn: Math.random() * 6, fall: 420
      });
    }
  }


  // ==========================================================
  //  2. THE WORLD: a blue morning, brick lofts, painted walls
  // ==========================================================

  // ---------- murals ----------
  // Every mural is made up for this game: big flat shapes in one rectangle.
  // pen is already moved to its corner. c is the list of six paints.

  const MURALS = [
    // a big sun waking up behind a wave
    function (pen, w, h, c) {
      box(pen, 0, 0, w, h, c[4]);
      [c[1], c[0], c[5], c[1]].forEach(function (color, ring) {
        pen.beginPath();
        circle(pen, w * 0.36, h * 0.86, h * (0.78 - ring * 0.18));
        pen.fillStyle = color;
        pen.fill();
      });
      wave(pen, w, h, h * 0.76, h * 0.07, 1, c[2]);
      wave(pen, w, h, h * 0.89, h * 0.05, 3, c[3]);
      pen.beginPath();
      circle(pen, w * 0.82, h * 0.26, h * 0.11);
      pen.fillStyle = c[5];
      pen.fill();
    },
    // stacked waves
    function (pen, w, h, c) {
      box(pen, 0, 0, w, h, c[5]);
      [c[1], c[0], c[3], c[4], c[2]].forEach(function (color, i) {
        wave(pen, w, h, h * (0.2 + i * 0.165), h * 0.08, i * 1.7, color);
      });
    },
    // leaves that open like a fan
    function (pen, w, h, c) {
      box(pen, 0, 0, w, h, c[5]);
      pen.beginPath();
      circle(pen, w * 0.5, h * 0.42, h * 0.34);
      pen.fillStyle = c[1];
      pen.fill();
      const paints = [c[2], c[3], c[4], c[2], c[0], c[4], c[3]];
      for (let i = 0; i < 7; i++) leaf(pen, w * 0.5, h * 1.08, h * 0.98, (i - 3) * 0.42, paints[i]);
    },
    // a quilt of squares, half circles and triangles
    function (pen, w, h, c) {
      const across = 5, down = 3, tw = w / across, th = h / down;
      for (let i = 0; i < across * down; i++) {
        const x = (i % across) * tw, y = Math.floor(i / across) * th;
        const back = i % 6, front = (i + 2 + Math.floor(i / across)) % 6;
        box(pen, x, y, tw + 1, th + 1, c[back]);
        pen.beginPath();
        if (i % 3 === 0) pen.arc(x + tw / 2, y + th, Math.min(tw / 2, th) * 0.92, Math.PI, TAU);
        else if (i % 3 === 1) polygon(pen, [x, y, x + tw, y, x, y + th]);
        else circle(pen, x + tw / 2, y + th / 2, Math.min(tw, th) * 0.32);
        pen.fillStyle = c[front === back ? 5 : front];
        pen.fill();
      }
    },
    // stripes that turn a corner together
    function (pen, w, h, c) {
      box(pen, 0, 0, w, h, c[2]);
      [c[5], c[0], c[1], c[5], c[3], c[4]].forEach(function (color, i) {
        pen.beginPath();
        circle(pen, w, h, w * (0.92 - i * 0.14));
        pen.fillStyle = color;
        pen.fill();
      });
      pen.beginPath();
      star(pen, w * 0.13, h * 0.24, 8, h * 0.17, h * 0.09, 0);
      pen.fillStyle = c[1];
      pen.fill();
    }
  ];

  // Everything under a wavy line, filled with one color.
  function wave(pen, w, h, y, high, turn, color) {
    pen.beginPath();
    pen.moveTo(0, h);
    for (let i = 0; i <= 16; i++) pen.lineTo(w * i / 16, y + Math.sin(i * 0.62 + turn) * high);
    pen.lineTo(w, h);
    pen.closePath();
    pen.fillStyle = color;
    pen.fill();
  }

  function leaf(pen, x, y, long, turn, color) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    for (const way of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.quadraticCurveTo(way * long * 0.3, -long * 0.5, 0, -long);
      pen.closePath();
      pen.fillStyle = way < 0 ? color : darker(color, 0.14);
      pen.fill();
    }
    pen.restore();
  }

  // fade: 0 is fresh paint, 1 is lost in the morning air.
  function paintMural(pen, x, y, w, h, kind, fade) {
    const paints = [CORAL, SUNNY, TEAL, PURPLE, BLUE, CREAM].map(function (color) { return mix(color, AIR, fade); });
    pen.save();
    pen.beginPath();
    pen.rect(x, y, w, h);
    pen.clip();
    pen.translate(x, y);
    MURALS[kind % MURALS.length](pen, w, h, paints);
    pen.restore();
  }

  // ---------- the still layers, far to near ----------

  function paintClouds(pen) {
    for (let i = 0; i < 7; i++) {
      const y = 70 + hash(i, 601) * 150;
      const size = 15 + hash(i, 602) * 15;
      wrapped(i * 228 + hash(i, 603) * 80, size * 5, function (x) {
        pen.beginPath();
        circle(pen, x - size, y, size * 0.8);
        circle(pen, x + size * 0.3, y - size * 0.4, size * 1.1);
        circle(pen, x + size * 1.5, y, size * 0.7);
        roundBox(pen, x - size * 2.2, y, size * 4.8, size * 0.8, size * 0.4);
        pen.fillStyle = "rgba(255, 255, 255, 0.82)";
        pen.fill();
      });
    }
  }

  // A pale city, far away. Just plain made-up blocks.
  function paintSkyline(pen) {
    const tones = ["#A8D1E6", "#B3D8EA", "#9ECAE1"];
    for (let i = 0; i < 32; i++) {
      const w = 36 + hash(i, 611) * 30;
      const h = 60 + hash(i, 612) * 115;
      const roof = Math.floor(hash(i, 613) * 3);
      wrapped(i * 50 + 10, 50, function (x) {
        const top = 190 - h, left = x - w / 2;
        const tone = pick(tones, i, 614);
        box(pen, left, top, w, h + 120, tone);
        if (roof === 0) box(pen, left + w * 0.2, top - 10, w * 0.6, 12, tone);
        if (roof === 1) {
          pen.beginPath();
          polygon(pen, [left, top + 1, left + w, top - 16, left + w, top + 1]);
          pen.fillStyle = tone;
          pen.fill();
        }
        box(pen, left + w * 0.78, top, w * 0.22, h + 120, "rgba(120, 170, 200, 0.18)");
      });
    }
    box(pen, 0, 200, 1604, 100, "#B3D8EA");
  }

  // Old brick lofts. Some have big windows, some have a painted side.
  function paintLofts(pen) {
    const walls = ["#DDB3A6", "#D3A6A2", "#E3C0AC", "#CFADB0"];
    for (let i = 0; i < 8; i++) {
      const w = 150 + hash(i, 621) * 34;
      const top = 12 + hash(i, 622) * 90;
      wrapped(i * 200 + 96, 110, function (x) { paintLoft(pen, x - w / 2, top, w, pick(walls, i, 623), i); });
    }
    box(pen, 0, 240, 1604, 170, "#B9CFD6");
  }

  function paintLoft(pen, left, top, w, wall, seed) {
    box(pen, left + w * 0.62, top - 22, 30, 24, darker(wall, 0.12));       // the stairs up to the roof
    box(pen, left, top, w, 320, wall);
    paintBricks(pen, left, top + 14, w, 190, darker(wall, 0.07), seed);
    if (seed % 2 === 0) paintMural(pen, left + 12, top + 20, w - 44, 96, seed / 2 + 1, 0.55);
    else paintLoftWindows(pen, left + 12, top + 22, w - 40, wall);
    box(pen, left + w - 20, top, 20, 320, darker(wall, 0.12));
    box(pen, left - 3, top - 3, w + 6, 8, lighter(wall, 0.35));
  }

  function paintBricks(pen, left, top, w, h, color, seed) {
    for (let i = 0; i < 26; i++) {
      const row = Math.floor(hash(seed * 40 + i, 631) * h / 9);
      box(pen, left + 4 + hash(seed * 40 + i, 632) * (w - 22), top + row * 9, 13, 4.5, color);
    }
  }

  function paintLoftWindows(pen, left, top, w, wall) {
    const each = w / 3;
    for (let i = 0; i < 9; i++) {
      const x = left + (i % 3) * each + 4, y = top + Math.floor(i / 3) * 46;
      box(pen, x - 2, y - 2, each - 6, 36, lighter(wall, 0.3));
      box(pen, x, y, each - 10, 32, "#A9D3E4");
      box(pen, x, y, each - 10, 9, "#CDE8F1");
      for (let k = 1; k < 3; k++) box(pen, x + (each - 10) * k / 3 - 0.8, y, 1.6, 32, lighter(wall, 0.3));
      box(pen, x, y + 15, each - 10, 1.6, lighter(wall, 0.3));
    }
  }

  // The closest layer: four painted walls and a few trees behind a calm, low garden wall.
  // The low wall is plain on purpose. The hero runs in front of it.
  function paintMuralWalls(pen) {
    const walls = ["#C99A90", "#D3A996", "#BF9396"];
    for (let i = 0; i < 5; i++) {
      const top = 14 + hash(i, 641) * 46;
      wrapped(i * 320 + 150, 160, function (x) {
        if (i === 3) return paintTreeRow(pen, x);          // room to see the lofts and the sky
        const wall = pick(walls, i, 642);
        box(pen, x - 112, top, 224, 260, wall);
        paintMural(pen, x - 100, top + 16, 190, 150 - top, i, 0.34);
        box(pen, x + 96, top, 16, 260, darker(wall, 0.14));
        box(pen, x - 117, top - 4, 234, 10, lighter(wall, 0.4));
      });
      wrapped(i * 320 + 304, 40, function (x) {
        paintRoundTree(pen, x, 176, 19 + hash(i, 643) * 6, "#86BFAE", "#A48E80");
      });
    }
    box(pen, 0, 166, 1604, 260, "#9DC0CC");
    box(pen, 0, 166, 1604, 5, "#C4DDE5");
    box(pen, 0, 214, 1604, 3, "#8DB3C1");
  }

  function paintTreeRow(pen, x) {
    paintRoundTree(pen, x - 66, 176, 22, "#8FC6B4", "#A48E80");
    paintRoundTree(pen, x + 58, 176, 20, "#8FC6B4", "#A48E80");
    paintRoundTree(pen, x - 4, 176, 28, "#7FB9A8", "#A48E80");
  }

  function buildLayers() {
    return {
      clouds: makeStrip(0, 270, 0.03, null, paintClouds),
      far: makeStrip(90, 300, 0.09, "#B3D8EA", paintSkyline),
      middle: makeStrip(110, 400, 0.2, "#B9CFD6", paintLofts),
      near: makeStrip(130, 420, 0.42, "#9DC0CC", paintMuralWalls)
    };
  }

  // ---------- the moving bits ----------

  // Bunches of balloons that bob behind the painted walls.
  function drawBalloonBunches(ctx, view, t) {
    const slide = layerY(view, 0.3);
    eachTile(view, 0.3, 430, function (i, x) {
      const px = x + 60 + hash(i, 651) * 260 + Math.sin(t * 0.6 + i) * 8;
      const py = 120 + hash(i, 652) * 60 + Math.sin(t * 0.9 + i * 2) * 7 + slide;
      for (let k = 0; k < 3; k++) {
        const bx = px + (k - 1) * 25, by = py + Math.abs(k - 1) * 14;
        line(ctx, bx, by + 24, px, py + 230, 1.2, "rgba(255, 255, 255, 0.8)");
        drawBalloon(ctx, bx, by, 17, mix(pick(PARTY, i * 3 + k, 653), AIR, 0.38));
      }
    });
  }

  // Strings of paper flags, from pole to pole, high above the walls.
  function drawFlagStrings(ctx, view, t) {
    const slide = layerY(view, 0.42);
    eachTile(view, 0.42, 320, function (i, x) {
      const y1 = 70 + hash(i, 661) * 36 + slide;
      const y2 = 70 + hash(i + 1, 661) * 36 + slide;
      box(ctx, x - 2.5, y1 - 8, 5, 306 + slide - y1, "#7FA3B2");
      hangFlags(ctx, x, y1, x + 320, y2, 26, 9, t + i, function (k) { return mix(PARTY[(i * 2 + k + 500) % 5], AIR, 0.26); });
    });
  }

  // A string that sags in the middle, with flags hanging from it.
  function hangFlags(ctx, x1, y1, x2, y2, sag, howMany, t, colorOf) {
    const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2 + sag * 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#7FA3B2";
    ctx.stroke();
    for (let k = 0; k < howMany; k++) {
      const u = (k + 0.5) / howMany;
      const fx = x1 + (x2 - x1) * u;
      const fy = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * midY + u * u * y2;
      const blow = Math.sin(t * 2.6 + k * 0.9) * 3;
      ctx.beginPath();
      if (k % 2) polygon(ctx, [fx - 8, fy, fx + 8, fy, fx + blow, fy + 21]);
      else polygon(ctx, [fx - 8, fy, fx + 8, fy, fx + 8 + blow, fy + 19, fx + blow, fy + 14, fx - 8 + blow, fy + 19]);
      ctx.fillStyle = colorOf(k);
      ctx.fill();
    }
  }


  // ==========================================================
  //  3. NEW LOOKS for things every level has
  // ==========================================================

  // A scaffold plank. The ones that move are carried by balloons!
  function scaffoldPlank(ctx, p, theme, t) {
    const w = Math.max(40, p.w);
    begin(ctx, p.x, p.y);
    if (p.moving) drawBalloonLift(ctx, w, t || 0);
    else drawScaffoldPipes(ctx, w);
    toy(ctx, function () { roundBox(ctx, 0, 0, w, 12, 3); }, COLORS.plank, 3, NAVY, function () {
      box(ctx, 0, 7.5, w, 6, SHADOW);
      box(ctx, 0, 1, w, 2.6, "#FFE3AC");
      for (let x = 26; x < w - 24; x += 38) box(ctx, x, 5, 17, 1.4, "#B07F3E");
      box(ctx, 0, 0, 13, 12, p.moving ? TEAL : CORAL);
      box(ctx, w - 13, 0, 13, 12, p.moving ? TEAL : CORAL);
    });
    rivet(ctx, 6.5, 6, 2);
    rivet(ctx, w - 6.5, 6, 2);
    ctx.restore();
  }

  function drawScaffoldPipes(ctx, w) {
    const pipe = "#A9BAC6";
    tube(ctx, 18, 12, w - 18, 25, 2.6, pipe);
    tube(ctx, w - 18, 12, 18, 25, 2.6, pipe);
    tube(ctx, 12, 10, 12, 28, 4, pipe);
    tube(ctx, w - 12, 10, w - 12, 28, 4, pipe);
  }

  function drawBalloonLift(ctx, w, t) {
    for (const way of [0, 1]) {
      const x = way ? w - 9 : 9;
      const bx = x + Math.sin(t * 1.8 + way * 2) * 4;
      line(ctx, x, 2, bx, -62, 2, NAVY);
      drawBalloon(ctx, bx, -80, 15, way ? SUNNY : CORAL, NAVY);
    }
  }

  // A stack of brand new mats. Very bouncy.
  function matStack(ctx, s) {
    const press = Math.max(0, Math.min(1, s.squash || 0));
    const thick = 7 - press * 3;
    const colors = [PURPLE, BLUE, SUNNY, CORAL];
    begin(ctx, s.x, s.y);
    for (let i = 0; i < 4; i++) {
      const half = 31 + press * 4 - (i % 2) * 2;
      const y = -(i + 1) * thick;
      toy(ctx, function () { roundBox(ctx, -half, y, half * 2, thick, 3); }, colors[i], 2.6, NAVY, function () {
        box(ctx, -half, y + 1, half * 2, 1.8, lighter(colors[i], 0.5));
        box(ctx, half * 0.55, y, half, thick, SHADOW);
      });
    }
    // two painted arrows that say "up!"
    for (let i = 0; i < 2; i++) {
      const y = -thick * (1.4 + i * 1.5);
      ctx.beginPath();
      polygon(ctx, [-9, y + 2, 0, y - 5, 9, y + 2, 9, y + 6, 0, y - 1, -9, y + 6]);
      ctx.fillStyle = CREAM;
      ctx.fill();
    }
    ctx.restore();
  }

  // A welcome box with a bow. Spin into it!
  function welcomeBox(ctx, b) {
    const w = b.w || 44, h = b.h || 44;
    begin(ctx, b.x, b.y);
    toy(ctx, function () { roundBox(ctx, 1, 1, w - 2, h - 2, 4); }, "#FFE9C4", 3, NAVY, function () {
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        circle(ctx, 7 + (i % 3) * 15, 18 + Math.floor(i / 3) * 11, 2.2);
        ctx.fillStyle = i % 2 ? SUNNY : "#8CCBEA";
        ctx.fill();
      }
      box(ctx, w / 2 - 5, 0, 10, h, CORAL);
      box(ctx, w / 2 - 5, 0, 2.4, h, lighter(CORAL, 0.4));
      box(ctx, w * 0.8, 0, w * 0.2, h, SHADOW);
      box(ctx, 0, h - 5, w, 5, SHADOW);
      box(ctx, 0, 0, w, 11, TEAL);                       // the lid
      box(ctx, 0, 2, w, 2.4, lighter(TEAL, 0.5));
      box(ctx, 0, 11, w, 2.6, SHADOW);
    });
    drawBow(ctx, w / 2, 13, 14, CORAL, 0);
    ctx.restore();
  }

  // The hidden treasure: a rolled up mat with two straps.
  const MAT_ROLLS = [CORAL, BLUE, PURPLE];

  function rolledMat(ctx, m, t) {
    const time = t || 0;
    const which = Math.abs(m.i || 0) % 3;
    const color = MAT_ROLLS[which];
    begin(ctx, m.x, m.y + Math.sin(time * 2.2 + which) * 2.5);
    ctx.save();
    ctx.rotate(-0.2);
    toy(ctx, function () { roundBox(ctx, -20, -11, 34, 22, 6); }, color, 3, NAVY, function () {
      box(ctx, -20, -9, 34, 4, lighter(color, 0.45));
      box(ctx, -20, 4, 34, 8, SHADOW);
      box(ctx, -13, -12, 4.5, 24, CREAM);
      box(ctx, 0, -12, 4.5, 24, CREAM);
    });
    inked(ctx, function () { oval(ctx, 13, 0, 7.5, 11); }, lighter(color, 0.3), 3, NAVY);
    drawSwirl(ctx, 13, 0, darker(color, 0.3));
    ctx.restore();
    drawTwinkles(ctx, time, 25);
    ctx.restore();
  }

  // The spiral you see at the end of a rolled mat.
  function drawSwirl(ctx, x, y, color) {
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const reach = i / 18;
      const px = x + Math.cos(i * 0.72) * reach * 5, py = y + Math.sin(i * 0.72) * reach * 8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawTwinkles(ctx, t, reach) {
    ctx.fillStyle = "#FFFDEB";
    for (let i = 0; i < 3; i++) {
      const angle = t * 0.8 + i * TAU / 3;
      const size = 3.4 + 2.2 * Math.sin(t * 4 + i * 2);
      ctx.beginPath();
      star(ctx, Math.cos(angle) * reach, Math.sin(angle) * reach, 4, size, size * 0.3, 0);
      ctx.fill();
    }
  }

  // ---------- the goal: a bright doorway with a brass bell ----------
  // The game draws the bell before the "back" gadgets, so a studioWall here
  // would hide it. That is why the doorway brings its own piece of wall.

  // An archway shape: straight sides and a round top.
  function traceArch(ctx, half, sideTop) {
    ctx.moveTo(-half, 0);
    ctx.lineTo(-half, sideTop);
    ctx.arc(0, sideTop, half, Math.PI, TAU);
    ctx.lineTo(half, 0);
    ctx.closePath();
  }

  function brightDoorway(ctx, b, t) {
    const time = t || 0;
    const ring = Math.max(0, Math.min(1, b.ring || 0));
    begin(ctx, b.x, b.y);
    if (!b.onMap) drawRoomWall(ctx);          // the little picture on the map has no room
    glow(ctx, 0, -100, 118, "255, 226, 140", 0.6 + ring * 0.35);
    toy(ctx, function () { traceArch(ctx, 74, -112); }, CORAL, 3.4, NAVY, paintArchBlocks);
    toy(ctx, function () { traceArch(ctx, 51, -112); }, "#FFE9A8", 3, NAVY, function () { paintDoorLight(ctx, time); });

    ctx.save();
    ctx.translate(0, -157);
    drawBrassBell(ctx, Math.sin(time * 11) * 0.42 * ring + Math.sin(time * 1.3) * 0.03);
    ctx.restore();

    drawArchRibbon(ctx, time);
    inked(ctx, function () { roundBox(ctx, -82, -7, 164, 9, 3); }, COLORS.plank, 3, NAVY);     // the front step
    if (ring > 0.02) drawRings(ctx, time, ring);
    ctx.restore();
  }

  // Blocks of paint all the way around the arch.
  function paintArchBlocks(ctx) {
    for (let i = 0; i < 9; i++) {
      const from = Math.PI + i * Math.PI / 9, to = from + Math.PI / 9;
      ctx.beginPath();
      ctx.moveTo(0, -112);
      ctx.lineTo(Math.cos(from) * 90, -112 + Math.sin(from) * 90);
      ctx.lineTo(Math.cos(to) * 90, -112 + Math.sin(to) * 90);
      ctx.closePath();
      ctx.fillStyle = PARTY[i % 5];
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      box(ctx, -76, -112 + i * 28, 152, 28, PARTY[(i + 3) % 5]);
      box(ctx, -76, -112 + i * 28, 152, 2, SHADOW);
    }
    box(ctx, 62, -190, 14, 190, SHADOW);
    ctx.beginPath();
    ctx.arc(0, -112, 71, Math.PI, Math.PI * 1.45);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.stroke();
  }

  // Warm light pours out between two open doors.
  function paintDoorLight(ctx, t) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    for (let i = 0; i < 5; i++) {
      const lean = (i - 2) * 26 + Math.sin(t * 0.7 + i) * 3;
      ctx.beginPath();
      polygon(ctx, [lean * 0.2 - 3, -165, lean * 0.2 + 3, -165, lean + 9, 4, lean - 9, 4]);
      ctx.fill();
    }
    ctx.beginPath();
    oval(ctx, 0, -40, 24, 46);
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fill();
    for (const way of [-1, 1]) {
      ctx.beginPath();
      polygon(ctx, [way * 53, 2, way * 53, -160, way * 35, -128, way * 35, -8]);
      ctx.fillStyle = way < 0 ? TEAL : darker(TEAL, 0.2);
      ctx.fill();
      line(ctx, way * 35, -128, way * 35, -8, 2.4, NAVY);
      ctx.beginPath();
      circle(ctx, way * 40, -62, 2.4);                 // the door knob
      ctx.fillStyle = SUNNY;
      ctx.fill();
    }
  }

  function drawBrassBell(ctx, swing) {
    ctx.save();
    ctx.rotate(swing);
    tube(ctx, 0, 34, -swing * 30, 56, 2.6, "#A96A26");
    inked(ctx, function () { circle(ctx, -swing * 30, 58, 5.5); }, "#C4822E", 2.8, NAVY);
    inked(ctx, function () { roundBox(ctx, -6, -4, 12, 12, 5); }, "#E29B25", 2.8, NAVY);
    toy(ctx, function () {
      ctx.moveTo(-8, 6);
      ctx.bezierCurveTo(-23, 11, -15, 34, -27, 49);
      ctx.lineTo(27, 49);
      ctx.bezierCurveTo(15, 34, 23, 11, 8, 6);
      ctx.closePath();
    }, "#F9C440", 3, NAVY, function () {
      ctx.beginPath();
      polygon(ctx, [6, 4, 12, 26, 12, 52, 34, 52, 34, 4]);
      ctx.fillStyle = "#D8911F";
      ctx.fill();
      line(ctx, -12, 14, -19, 44, 3.6, "#FFF0AC");
    });
    inked(ctx, function () { roundBox(ctx, -30, 46, 60, 8, 4); }, "#FFD35F", 2.8, NAVY);
    ctx.restore();
  }

  // One long ribbon over the arch, with a big bow on top.
  function drawArchRibbon(ctx, t) {
    const sway = Math.sin(t * 2) * 2;
    for (const way of [-1, 1]) tube(ctx, way * 79, -112, way * 84 + sway, -72, 7, darker(CORAL, 0.1));
    for (const [wide, color] of [[11, NAVY], [7.5, CORAL]]) {
      ctx.beginPath();
      ctx.arc(0, -112, 79, Math.PI, TAU);
      ctx.lineWidth = wide;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    drawBow(ctx, 0, -192, 28, CORAL, sway);
  }

  // Rings of sound that grow out of the bell.
  function drawRings(ctx, t, ring) {
    ctx.save();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#FFF3BD";
    for (let i = 0; i < 3; i++) {
      const part = (t * 1.6 + i / 3) % 1;
      ctx.globalAlpha = ring * (1 - part);
      ctx.beginPath();
      circle(ctx, 0, -124, 40 + part * 70);
      ctx.stroke();
    }
    ctx.restore();
  }

  Art.addTheme("muralpark", COLORS, buildLayers, { back: drawBalloonBunches, front: drawFlagStrings }, {
    platform: scaffoldPlank, spring: matStack, crate: welcomeBox, marble: rolledMat, bell: brightDoorway
  });


  // ==========================================================
  //  4. THE BADDIE: enredo, a rolling tangle of measuring tape
  //  It is not mean, only messy. It slows you down. Stay inside
  //  for more than a second and it pinches. Spin to unwind it!
  // ==========================================================

  const ENREDO_SPEED = 52;
  const PINCH_AFTER = 1;        // seconds inside the tangle before it hurts

  BADDIES.enredo = {
    wide: 46, tall: 42, flies: false,

    move(world, e, h, dt) {
      const holding = e.inside > 0;
      if (holding && e.clock - e.touchedAt > 0.25) e.inside = 0;     // the hero got away
      turnAtEdges(world, e);
      const pace = holding ? 0 : e.dir * ENREDO_SPEED;               // it stops to hug you
      e.x += pace * dt;
      e.roll = (e.roll || 0) + pace * dt / 20;
      e.y = groundAt(world, e.x) ?? e.homeY;
    },

    meet(world, e, h) {
      if (h.spinning || h.drilling) { unwind(world, e, h); return true; }
      if (!e.inside) {
        e.inside = 0;
        Sound.play("tick");
        say(world, e.x, e.y - 66, "Spin!");
      }
      e.touchedAt = e.clock;
      e.inside += 1 / 120;          // this happens 120 times a second
      h.speed *= 0.965;             // sticky tape slows you a little
      h.vx *= 0.965;
      if (e.inside > PINCH_AFTER) {
        e.inside = 0;
        hurtHero(h, world, e.x);
      }
      return true;
    },

    draw(ctx, e, t) {
      const worry = e.inside || 0;                      // shakes more and more before it pinches
      begin(ctx, e.x + Math.sin(t * 60) * worry * 3, e.y - 21);
      drawLooseEnd(ctx, e.dir, t);
      windUpKey(ctx, 0, -17, 0, t * 4);
      const roll = e.roll || 0;
      for (let i = 0; i < 4; i++) drawTapeLoop(ctx, 18.5, 8 + i * 3, roll + i * 0.8);
      drawTapeFace(ctx, e.dir);
      ctx.restore();
    }
  };

  function unwind(world, e, h) {
    bopEnemy(world, e, h, e.y - 24);        // the usual bop, and then a lot more
    Sound.play("ribbon");
    flutter(world, e.x, e.y - 24, 24, [SUNNY, "#FFE08A", NAVY]);
    dropCoins(world, e.x, e.y - 24, 6);
    say(world, e.x, e.y - 66, "Unwound!");
  }

  // One loop of yellow tape with little measuring marks.
  function drawTapeLoop(ctx, long, short, turn) {
    ctx.beginPath();
    ctx.ellipse(0, 0, long, short, turn, 0, TAU);
    ctx.lineWidth = 8;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = SUNNY;
    ctx.stroke();
    ctx.save();
    ctx.lineCap = "butt";
    ctx.setLineDash([1.5, 5]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.restore();
  }

  // The end of the tape drags behind, with its tin hook.
  function drawLooseEnd(ctx, dir, t) {
    const back = dir < 0 ? 1 : -1;
    const wag = Math.sin(t * 5) * 3;
    for (const [wide, color] of [[7.5, NAVY], [4.5, SUNNY]]) {
      ctx.beginPath();
      ctx.moveTo(back * 10, 12);
      ctx.quadraticCurveTo(back * 24, 21, back * 31, 9 + wag);
      ctx.lineWidth = wide;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    inked(ctx, function () { roundBox(ctx, back * 31 - 2.5, 3 + wag, 5, 9, 1.5); }, "#D5DEE6", 2.2, NAVY);
  }

  // The tin case in the middle keeps its face the right way up.
  function drawTapeFace(ctx, dir) {
    toy(ctx, function () { circle(ctx, 0, 0, 11.5); }, TEAL, 3, NAVY, function () {
      roundShadow(ctx, -3, -3, 11, 11);
      ctx.beginPath();
      ctx.arc(0, 0, 8.6, 3.5, 4.5);
      ctx.lineWidth = 2;
      ctx.strokeStyle = lighter(TEAL, 0.6);
      ctx.stroke();
    });
    ctx.save();
    ctx.scale(dir < 0 ? -1 : 1, 1);
    grumpyEye(ctx, -2.5, -1.5, 3.2, false);
    grumpyEye(ctx, 5, -1.5, 3.2, false);
    line(ctx, -1.5, 5.6, 4.5, 5, 2, NAVY);
    ctx.restore();
  }


  // ==========================================================
  //  5. THE GADGETS
  // ==========================================================

  // ---------- ribbon ----------
  // Run through it and it only wiggles. Spin through it and SNIP!

  const RIBBON_REDS = ["#E8384F", "#FF6B6B", "#C9253D", "#FFD0D0"];

  function ribbonSize(g) {
    return g.big ? { half: 76, post: 66, tie: 46, bow: 30 } : { half: 52, post: 48, tie: 34, bow: 20 };
  }

  GADGETS.ribbon = {
    layer: "front",

    update(world, g, h, dt) {
      g.wiggle = Math.max(0, (g.wiggle || 0) - dt * 1.6);
      if (g.cutAt !== undefined) return;
      if (!heroTouches(h, g.x, g.y - 30, 16, 22)) return;
      if (h.spinning || h.drilling) cutRibbon(world, g);
      else g.wiggle = 1;
    },

    draw(ctx, g, t) {
      const size = ribbonSize(g);
      begin(ctx, g.x, g.y);
      if (g.cutAt === undefined) drawWholeRibbon(ctx, size, t, g.wiggle || 0);
      for (const way of [-1, 1]) {
        if (g.cutAt !== undefined) drawCutHalf(ctx, size, way, g.clock - g.cutAt);
        drawRibbonPost(ctx, way * size.half, size.post);
      }
      ctx.restore();
    }
  };

  function cutRibbon(world, g) {
    g.cutAt = g.clock;
    world.ribbonsCut = (world.ribbonsCut || 0) + 1;
    Sound.play("ribbon");
    Sound.play("chime");
    flutter(world, g.x, g.y - 40, g.big ? 70 : 28, g.big ? RIBBON_REDS.concat(PARTY) : RIBBON_REDS);
    dropCoins(world, g.x, g.y - 44, g.big ? 12 : 4);
    say(world, g.x, g.y - 100, g.big ? "Our new home!" : "Snip! " + world.ribbonsCut);
  }

  function drawWholeRibbon(ctx, size, t, wiggle) {
    const half = size.half, y = -size.tie;
    const sag = 7 + Math.sin(t * 2.2) * 1.5 + Math.sin(t * 34) * wiggle * 5;
    toy(ctx, function () {
      ctx.moveTo(-half, y - 5);
      ctx.quadraticCurveTo(0, y - 5 + sag * 2, half, y - 5);
      ctx.lineTo(half, y + 5);
      ctx.quadraticCurveTo(0, y + 5 + sag * 2, -half, y + 5);
      ctx.closePath();
    }, RIBBON_REDS[0], 2.8, NAVY, function () {
      ctx.beginPath();
      ctx.moveTo(-half, y - 2);
      ctx.quadraticCurveTo(0, y - 2 + sag * 2, half, y - 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#FF9C9C";
      ctx.stroke();
    });
    drawBow(ctx, 0, y + sag, size.bow, RIBBON_REDS[0], Math.sin(t * 2.6) * 1.5);
  }

  // After the snip, each half swings down from its post.
  function drawCutHalf(ctx, size, way, since) {
    const angle = Math.PI / 2 * (1 - Math.exp(-3.5 * since) * Math.cos(9 * since));
    const long = Math.min(size.half * 0.62, size.tie - 6);
    const x = way * size.half, y = -size.tie;
    tube(ctx, x, y, x - way * Math.cos(angle) * long, y + Math.sin(angle) * long, 7, RIBBON_REDS[0]);
  }

  function drawRibbonPost(ctx, x, tall) {
    inked(ctx, function () { roundBox(ctx, x - 9, -6, 18, 7, 3); }, "#C98A2B", 2.8, NAVY);
    tube(ctx, x, -6, x, -tall + 4, 4.5, SUNNY);
    line(ctx, x - 1.2, -8, x - 1.2, -tall + 6, 1.4, "#FFE9B0");
    inked(ctx, function () { circle(ctx, x, -tall, 6); }, SUNNY, 2.8, NAVY);
    ctx.beginPath();
    circle(ctx, x - 2, -tall - 2, 1.8);
    ctx.fillStyle = "#FFF6D8";
    ctx.fill();
  }

  // ---------- paving ----------
  // Paints the ground: courtyard stones outside, wooden boards inside.
  // Each piece is at most 240 wide, so the game only draws what you see.

  GADGETS.paving = {
    layer: "front",
    update(world, g) { if (!g.tops) g.tops = measureTops(world, g.from, g.to, g.flat); },
    draw(ctx, g) {
      if (!g.tops || !canSee(g.x)) return;
      ctx.save();
      ctx.lineCap = "butt";
      if (g.inside) drawFloorboards(ctx, g.tops);
      else drawPavers(ctx, g.tops);
      ctx.restore();
    }
  };

  // Remember how high the ground is, every few steps. We only do this once.
  // Flat ground only needs its two ends.
  function measureTops(world, from, to, flat) {
    const steps = flat ? 1 : Math.max(1, Math.round((to - from) / 12));
    const tops = [];
    for (let i = 0; i <= steps; i++) {
      const x = from + (to - from) * i / steps;
      tops.push({ x: x, y: groundAt(world, Math.min(x, to - 0.01)) });
    }
    return tops;
  }

  function topAt(tops, x) {
    const last = tops.length - 1;
    const spot = (x - tops[0].x) / (tops[last].x - tops[0].x) * last;
    const i = Math.max(0, Math.min(last - 1, Math.floor(spot)));
    return tops[i].y + (tops[i + 1].y - tops[i].y) * (spot - i);
  }

  // A stripe that follows the ground, from "high" to "low" pixels under it.
  function groundStripe(ctx, tops, high, low, color) {
    ctx.beginPath();
    ctx.moveTo(tops[0].x, tops[0].y + high);
    for (const p of tops) ctx.lineTo(p.x, p.y + high);
    for (let i = tops.length - 1; i >= 0; i--) ctx.lineTo(tops[i].x, tops[i].y + low);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Short lines between stones or boards, always at the same world spots.
  function groundJoints(ctx, tops, every, shift, high, low, color) {
    const end = tops[tops.length - 1].x;
    ctx.beginPath();
    for (let x = Math.ceil((tops[0].x - shift) / every) * every + shift; x < end; x += every) {
      const y = topAt(tops, x);
      ctx.moveTo(x, y + high);
      ctx.lineTo(x, y + low);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawPavers(ctx, tops) {
    groundStripe(ctx, tops, 1.5, 32, "#E8D0B0");
    paintSomeStones(ctx, tops);
    drawSprouts(ctx, tops);
    groundStripe(ctx, tops, 1.5, 5, "#FFF3DA");
    groundStripe(ctx, tops, 15, 17, "#B9936F");
    groundJoints(ctx, tops, 40, 0, 2, 16, "#B9936F");
    groundJoints(ctx, tops, 40, 20, 16, 31, "#B9936F");
    groundStripe(ctx, tops, 29, 33, "#8F5A48");
  }

  // A few stones have a splash of mural color.
  function paintSomeStones(ctx, tops) {
    const end = tops[tops.length - 1].x;
    for (let n = Math.ceil(tops[0].x / 40); n * 40 + 40 <= end; n++) {
      if (hash(n, 671) > 0.34) continue;
      const x = n * 40;
      ctx.beginPath();
      polygon(ctx, [x, topAt(tops, x) + 2, x + 40, topAt(tops, x + 40) + 2,
                    x + 40, topAt(tops, x + 40) + 16, x, topAt(tops, x) + 16]);
      ctx.fillStyle = pick(["#F3B4A2", "#F6D590", "#A9D6CB", "#C9B4DC"], n, 672);
      ctx.fill();
    }
  }

  // Tiny leaves that found a way up between the stones.
  function drawSprouts(ctx, tops) {
    const end = tops[tops.length - 1].x;
    ctx.beginPath();
    for (let n = Math.ceil(tops[0].x / 40); n * 40 < end; n++) {
      if (hash(n, 673) > 0.22) continue;
      const x = n * 40, y = topAt(tops, x);
      for (const way of [-1, 0, 1]) {
        ctx.moveTo(x - 2, y);
        ctx.quadraticCurveTo(x + way * 3 - 2, y - 6, x + way * 6, y - 11 + Math.abs(way) * 3);
        ctx.quadraticCurveTo(x + way * 3 + 2, y - 4, x + 2, y);
      }
    }
    ctx.fillStyle = TEAL;
    ctx.fill();
  }

  function drawFloorboards(ctx, tops) {
    groundStripe(ctx, tops, 1.5, 32, "#A8693C");
    groundStripe(ctx, tops, 1.5, 15, "#DFA765");
    groundStripe(ctx, tops, 1.5, 4.5, "#FFDDA6");
    groundStripe(ctx, tops, 9, 10.2, "#C58B4B");
    groundJoints(ctx, tops, 120, 0, 2, 15, "#8A5430");
    groundStripe(ctx, tops, 15, 18, "#6E4027");
    groundJoints(ctx, tops, 60, 30, 18, 31, "#8A5430");
    groundStripe(ctx, tops, 29, 33, "#6E4027");
  }

  // Lay paving on every piece of ground. Things after "roomStart" are indoors.
  function paveTheWay(t, roomStart) {
    t.pieces.forEach(function (piece, n) {
      if (piece.kind === "gap") return;
      const edge = (other) => !other || other.kind === "gap" ? 1.5 : 0;     // leave the cliff outline alone
      const from = piece.x0 + edge(t.pieces[n - 1]);
      const to = piece.x1 - edge(t.pieces[n + 1]);
      const howMany = Math.ceil((to - from) / 240);
      const each = (to - from) / howMany;
      for (let i = 0; i < howMany; i++) {
        const left = from + i * each;
        t.gadgets.push({ kind: "paving", x: left + each / 2, up: 0, edgeY: piece.y0, clock: 0,
                         from: left, to: left + each, flat: piece.kind === "flat", inside: left >= roomStart });
      }
    });
  }

  // ---------- studioWall ----------
  // The inside of the new studio: windows, murals and a wooden ceiling.
  // One piece is 240 wide. "part" counts them from the left.

  GADGETS.studioWall = {
    layer: "back",
    update() {},
    draw(ctx, g) {
      if (!canSee(g.x)) return;
      begin(ctx, g.x, g.y);
      drawRoomWall(ctx);
      if (g.part % 2) { drawBricks(ctx); drawStudioMural(ctx, g.part); }
      else if (g.part === 4) drawWelcomeBoard(ctx);
      else drawStudioWindow(ctx);
      drawTimber(ctx);
      if (g.part === 0) drawEntrance(ctx);
      ctx.restore();
    }
  };

  // 240 wide: cream paint, a teal board along the floor, a wooden ceiling, the roof.
  function drawRoomWall(ctx) {
    box(ctx, -120, -420, 241, 430, "#F5E6CD");
    box(ctx, -120, -420, 241, 110, "#EBD6B7");
    box(ctx, -120, -17, 241, 27, TEAL);
    box(ctx, -120, -19, 241, 3, "#FFFFFF");
    box(ctx, -120, -420, 241, 20, "#B97F4D");
    box(ctx, -120, -400, 241, 4, "#8E5B38");
    box(ctx, -120, -452, 241, 34, "#C98A7A");
    box(ctx, -120, -456, 241, 8, "#F0C9B4");
  }

  function drawStudioWindow(ctx) {
    box(ctx, -84, -246, 168, 122, "#FFFFFF");
    box(ctx, -78, -240, 156, 110, "#BFE3F2");
    ctx.beginPath();
    polygon(ctx, [-60, -240, -20, -240, -58, -130, -78, -130, -78, -188]);
    polygon(ctx, [20, -240, 38, -240, 0, -130, -18, -130]);
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.fill();
    for (let i = 1; i < 4; i++) box(ctx, -80 + i * 40, -240, 3, 110, "#FFFFFF");
    box(ctx, -78, -187, 156, 3, "#FFFFFF");
    box(ctx, -90, -126, 180, 6, "#E0C7A4");
  }

  function drawStudioMural(ctx, part) {
    box(ctx, -93, -250, 186, 130, "#E0C7A4");
    paintMural(ctx, -88, -245, 176, 120, part + 1, 0.22);
  }

  // Old bricks, like the ones in the real building.
  function drawBricks(ctx) {
    box(ctx, -120, -400, 241, 381, "#D9A084");
    ctx.beginPath();
    for (let row = 0; row < 24; row++) {
      const y = -396 + row * 16;
      ctx.rect(-120, y, 241, 1.6);
      for (let i = 0; i < 7; i++) ctx.rect(-120 + i * 34 + (row % 2) * 17, y, 1.6, 16);
    }
    ctx.fillStyle = "#C68A6E";
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(hash(i, 811) * 23), column = Math.floor(hash(i, 812) * 6);
      box(ctx, -118 + column * 34 + (row % 2) * 17, -394 + row * 16, 32, 14, i % 2 ? "#CF9075" : "#E3AE93");
    }
  }

  // Thick wooden posts and beams hold up the ceiling.
  function drawTimber(ctx) {
    box(ctx, -120, -322, 241, 26, "#C4864F");
    box(ctx, -120, -322, 241, 5, "#E0AB74");
    box(ctx, -120, -301, 241, 5, "#9A6236");
    for (let i = 0; i < 4; i++) {                            // the ends of the small beams above
      box(ctx, -96 + i * 60, -348, 18, 26, "#A96C3C");
      box(ctx, -96 + i * 60, -348, 18, 4, "#D09A62");
    }
    box(ctx, -132, -322, 25, 305, "#C98B54");
    box(ctx, -132, -322, 6, 305, "#E3B07B");
    box(ctx, -114, -322, 7, 305, "#A06838");
    box(ctx, -138, -300, 37, 9, "#A96C3C");
  }

  // Somebody wrote this by hand for the first night.
  function drawWelcomeBoard(ctx) {
    toy(ctx, function () { roundBox(ctx, -78, -232, 156, 92, 4); }, "#FFFDF4", 3, NAVY, function () {
      box(ctx, -78, -148, 156, 10, SHADOW);
    });
    ctx.font = 'bold 31px "Bradley Hand", "Marker Felt", "Segoe Print", "Comic Sans MS", cursive';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = NAVY;
    ctx.save();
    ctx.translate(0, -186);
    ctx.rotate(-0.05);
    ctx.fillText("Welcome", -4, -16);
    ctx.fillText("home!", 12, 18);
    ctx.restore();
  }

  // The brick edge you run past on the way in.
  function drawEntrance(ctx) {
    toy(ctx, function () { ctx.rect(-120, -452, 34, 456); }, "#C4705C", 3, NAVY, function () {
      for (let i = 0; i < 26; i++) {
        box(ctx, -120, -440 + i * 18, 34, 2, "#9C5146");
        box(ctx, i % 2 ? -110 : -96, -440 + i * 18, 2, 18, "#9C5146");
      }
      box(ctx, -96, -452, 12, 460, SHADOW);
    });
  }

  // ---------- matParade ----------
  // Every hidden mat you ever found is unrolled here, with a tin toy
  // stretching on it. There are 9 story levels with 3 mats each: 27!
  // One gadget draws one column: a mat in front and two more behind it.

  const MAT_LEVELS = [
    { theme: "villita",    color: CORAL },
    { theme: "parks",      color: "#4FA36C" },
    { theme: "studio",     color: "#F4C95D" },
    { theme: "graduation", color: "#F2A0C0" },
    { theme: "sweatfest",  color: "#E63E8C" },
    { theme: "gala",       color: "#D9A441" },
    { theme: "popups",     color: PURPLE },
    { theme: "ddlm",       color: "#F07F13" },
    { theme: "muralpark",  color: BLUE }
  ];
  const ALL_MATS = MAT_LEVELS.length * 3;
  const COLUMNS = ALL_MATS / 3;
  const COLUMN = 100;              // how wide one column is
  const LOW = 18, MIDDLE = 64, HIGH = 110;   // how tall the three wooden steps are

  GADGETS.matParade = {
    layer: "back",

    update(world, g, h) {
      if (g.found && g.clock < g.lookAgain) return;
      g.lookAgain = g.clock + 1;                // looking once a second is plenty
      g.found = findMats();
      if (countMats(g.found) === ALL_MATS && Math.abs(h.x - g.x) < 120) celebrate(world, g);
    },

    draw(ctx, g, t) {
      if (!canSee(g.x)) return;
      const found = g.found || [];
      const column = g.column || 0;
      const isFull = countMats(found) === ALL_MATS;
      begin(ctx, g.x, g.y);
      drawRoomFlags(ctx, column, isFull, t);
      drawSteps(ctx, column);
      drawMatSpot(ctx, -HIGH, column + COLUMNS * 2, found, t);
      drawMatSpot(ctx, -MIDDLE, column + COLUMNS, found, t);
      drawMatSpot(ctx, -LOW, column, found, t);
      if (column === Math.floor(COLUMNS / 2)) drawMatCount(ctx, countMats(found));
      ctx.restore();
    }
  };

  // A list of 27 spots, true for every mat that has been found.
  function findMats() {
    const spots = new Array(ALL_MATS).fill(false);
    for (const mat of matsFound()) {
      const level = MAT_LEVELS.findIndex(function (one) { return one.theme === mat.theme; });
      if (level >= 0) spots[level * 3 + mat.i] = true;
    }
    return spots;
  }

  function countMats(spots) {
    let count = 0;
    for (const found of spots) if (found) count++;
    return count;
  }

  function celebrate(world, g) {
    if (world.paradeParty) return;
    world.paradeParty = true;
    Sound.play("chime");
    flutter(world, g.x, g.y - 200, 70, PARTY);
    say(world, g.x, g.y - 130, "The whole class is here!");
  }

  // Three wide wooden steps, like a little stage.
  function drawSteps(ctx, column) {
    const half = COLUMN / 2 + 0.5;
    const steps = [[HIGH, "#EBCB9E"], [MIDDLE, "#E2BA85"], [LOW, "#D9AC72"]];
    for (const [tall, color] of steps) {
      box(ctx, -half, -tall, half * 2, tall, color);
      box(ctx, -half, -tall, half * 2, 5, "#FFE7BF");
      box(ctx, -half, -tall + 5, half * 2, 3, SHADOW);
      line(ctx, -half, -tall, half, -tall, 2.6, NAVY);
      if (column === 0) line(ctx, -half, -tall, -half, 0, 2.6, NAVY);
      if (column === COLUMNS - 1) line(ctx, half, -tall, half, 0, 2.6, NAVY);
    }
  }

  function drawMatSpot(ctx, y, spot, found, t) {
    if (!found[spot]) return drawEmptySpot(ctx, y);
    const level = Math.floor(spot / 3);
    drawFlatMat(ctx, y, MAT_LEVELS[level].color);
    drawStretcher(ctx, y - 7, level, spot % 3, t + spot * 0.7);
  }

  // Not found yet: only a dotted outline.
  function drawEmptySpot(ctx, y) {
    ctx.save();
    ctx.setLineDash([2, 5.5]);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "rgba(29, 36, 51, 0.5)";
    ctx.beginPath();
    roundBox(ctx, -41, y - 9, 82, 9, 4);
    ctx.stroke();
    ctx.beginPath();
    circle(ctx, 0, y - 26, 11);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlatMat(ctx, y, color) {
    toy(ctx, function () { roundBox(ctx, -42, y - 7, 84, 7, 3); }, color, 2.6, NAVY, function () {
      box(ctx, -42, y - 6.5, 84, 2, lighter(color, 0.5));
      box(ctx, 24, y - 7, 20, 7, SHADOW);
    });
    // one end still wants to roll up
    inked(ctx, function () { circle(ctx, 41, y - 6, 5); }, lighter(color, 0.2), 2.4, NAVY);
    ctx.beginPath();
    circle(ctx, 41, y - 6, 1.4);
    ctx.fillStyle = NAVY;
    ctx.fill();
  }

  // ---------- the tin toys on the mats ----------
  // Three stretches, and a different little hat for each level.

  function drawStretcher(ctx, y, level, pose, t) {
    const color = lighter(MAT_LEVELS[level].color, 0.32);
    ctx.save();
    ctx.translate(0, y);
    if (pose === 0) stretchTall(ctx, color, level, t);
    if (pose === 1) stretchToes(ctx, color, level, t);
    if (pose === 2) stretchBalance(ctx, color, level, t);
    ctx.restore();
  }

  // Both arms up, leaning from side to side.
  function stretchTall(ctx, color, level, t) {
    const lean = Math.sin(t * 1.2);
    for (const way of [-1, 1]) tube(ctx, way * 4, -9, way * 6, -1, 3, color);
    ctx.translate(0, -8);
    ctx.rotate(lean * 0.2);
    ctx.translate(0, 8);
    for (const way of [-1, 1]) tube(ctx, way * 7, -21, way * 6 + lean * 5, -41, 3, color);
    drawTinBody(ctx, color);
    drawTinHead(ctx, 0, -31, color, level);
  }

  // Sitting down and reaching for the toes.
  function stretchToes(ctx, color, level, t) {
    const fold = 0.42 + Math.sin(t * 1.1) * 0.24;
    const shoulderX = -10 + Math.sin(fold) * 17, shoulderY = -5 - Math.cos(fold) * 17;
    tube(ctx, -8, -4, 18, -3, 3.4, color);
    tube(ctx, 18, -3, 19, -9, 3, color);
    ctx.save();
    ctx.translate(-10, -5);
    ctx.rotate(fold);
    ctx.translate(0, 6);
    drawTinBody(ctx, color);
    drawTinHead(ctx, 0, -31, color, level);
    ctx.restore();
    tube(ctx, shoulderX, shoulderY, 15, -9, 3, color);
  }

  // Standing on one leg, hands together up high.
  function stretchBalance(ctx, color, level, t) {
    ctx.rotate(Math.sin(t * 1.7) * 0.07);
    tube(ctx, 0, -9, 0, -1, 3, color);
    tube(ctx, 4, -10, 12, -7, 3, color);
    tube(ctx, 12, -7, 2, -4, 3, color);
    for (const way of [-1, 1]) {
      tube(ctx, way * 7, -21, way * 12, -33, 3, color);
      tube(ctx, way * 12, -33, way, -45, 3, color);
    }
    drawTinBody(ctx, color);
    drawTinHead(ctx, 0, -31, color, level);
  }

  function drawTinBody(ctx, color) {
    toy(ctx, function () { oval(ctx, 0, -16, 8.5, 10); }, color, 2.4, NAVY, function () {
      box(ctx, -10, -17, 20, 4, CREAM);
      roundShadow(ctx, -3, -18, 9, 10);
    });
    rivet(ctx, 0, -10, 1.3);
  }

  function drawTinHead(ctx, x, y, color, level) {
    drawTinHat(ctx, x, y - 6, level);
    toy(ctx, function () { circle(ctx, x, y, 7); }, color, 2.4, NAVY, function () {
      roundShadow(ctx, x - 2, y - 2, 7, 7);
    });
    // closed eyes and a small smile. Very calm.
    ctx.beginPath();
    for (const way of [-1, 1]) {
      ctx.moveTo(x + way * 3 - 1.7, y - 1);
      ctx.quadraticCurveTo(x + way * 3, y + 1.4, x + way * 3 + 1.7, y - 1);
    }
    ctx.moveTo(x - 2, y + 3);
    ctx.quadraticCurveTo(x, y + 5, x + 2, y + 3);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
  }

  // One hat for each story level, in the same order as MAT_LEVELS.
  const TIN_HATS = [
    // a flower
    function (ctx) {
      for (let i = 0; i < 5; i++) {
        const angle = i * TAU / 5 - 0.3;
        inked(ctx, function () { circle(ctx, Math.cos(angle) * 3.4, -4 + Math.sin(angle) * 3.4, 2.4); }, CREAM, 1.6, NAVY);
      }
      inked(ctx, function () { circle(ctx, 0, -4, 2); }, SUNNY, 1.2, NAVY);
    },
    // two leaves
    function (ctx) {
      for (const way of [-1, 1]) {
        inked(ctx, function () {
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(way * 2, -9, way * 9, -9);
          ctx.quadraticCurveTo(way * 8, -1, 0, 0);
        }, "#6CBF5A", 1.8, NAVY);
      }
    },
    // a wind-up key
    function (ctx) { ctx.scale(0.62, 0.62); windUpKey(ctx, 0, 2, 0, 0.4); },
    // a graduation cap
    function (ctx) {
      box(ctx, -4.5, -3, 9, 4, NAVY);
      inked(ctx, function () { polygon(ctx, [-10, -4, 0, -8, 10, -4, 0, 0]); }, "#3B4A6B", 1.6, NAVY);
      line(ctx, 8, -4, 9, 3, 1.8, SUNNY);
    },
    // a small sun
    function (ctx) { inked(ctx, function () { star(ctx, 0, -4, 8, 6.5, 3.6, 0); }, "#FF8A4C", 1.8, NAVY); },
    // a fancy top hat
    function (ctx) {
      inked(ctx, function () { roundBox(ctx, -5, -11, 10, 11, 1.5); }, "#3B2A4A", 1.8, NAVY);
      box(ctx, -4.5, -4, 9, 2.4, SUNNY);
      line(ctx, -9, 0, 9, 0, 3, NAVY);
    },
    // a tiny tent
    function (ctx) {
      inked(ctx, function () { polygon(ctx, [-7, 1, 0, -10, 7, 1]); }, CREAM, 1.8, NAVY);
      box(ctx, -1.5, -5, 3, 6, CORAL);
    },
    // a marigold
    function (ctx) {
      for (const [size, color] of [[7, "#E8650F"], [5, "#FF9A1F"], [2.6, "#FFC94D"]]) {
        inked(ctx, function () { star(ctx, 0, -4, 9, size, size * 0.78, 0.2); }, color, size > 6 ? 1.6 : 0.6, NAVY);
      }
    },
    // a bow
    function (ctx) { drawBow(ctx, 0, -2, 8, CORAL, 0); }
  ];

  function drawTinHat(ctx, x, y, level) {
    ctx.save();
    ctx.translate(x, y);
    TIN_HATS[level](ctx);
    ctx.restore();
  }

  // ---------- flags and the counting board ----------

  // The flags are plain paper until all 27 mats are here. Then they light up!
  function drawRoomFlags(ctx, column, isFull, t) {
    const half = COLUMN / 2;
    if (isFull) {
      for (let k = 0; k < 2; k++) {
        const twinkle = 0.6 + 0.3 * Math.sin(t * 5 + column * 2 + k * 3);
        glow(ctx, -25 + k * 50, -246, 44, "255, 214, 110", twinkle);
      }
    }
    hangFlags(ctx, -half, -266, half, -266, 9, 4, t + column, function (k) {
      return isFull ? PARTY[(column * 4 + k) % 5] : (k % 2 ? "#E4D8C4" : "#D3C6B0");
    });
  }

  function drawMatCount(ctx, count) {
    const words = count === ALL_MATS ? "All " + ALL_MATS + " mats!" : count + " of " + ALL_MATS + " mats";
    line(ctx, -46, -250, -46, -200, 2, NAVY);
    line(ctx, 46, -250, 46, -200, 2, NAVY);
    toy(ctx, function () { roundBox(ctx, -68, -204, 136, 40, 6); }, "#2C5F66", 3, NAVY, function () {
      box(ctx, -68, -204, 136, 4, "#5E979B");
      box(ctx, -68, -170, 136, 8, SHADOW);
    });
    ctx.font = 'bold 19px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = CREAM;
    ctx.fillText(words, 0, -183);
  }


  // ==========================================================
  //  6. THE LEVEL
  // ==========================================================

  addLevel({
    id: "muralpark", world: "Studio Story", order: 9, name: "Ribbon Day at Mural Park", year: "November 2026",
    card: "We cut the ribbon at Mural Park, our new home. Classes began the next day.",
    ending: "You finished the story!",
    theme: "muralpark", music: "muralpark",

    build(t) {
      // ---------- the courtyard: meet the ribbon ----------
      t.flat(560);
      t.coinRow(5, 330);

      t.flat(460);
      t.sign(70, "Run, then hold Down\nto cut the ribbon");
      t.gadget("ribbon", 330);

      t.up(280, 80);
      t.coinRow(6, 30);

      // ---------- meet the tape tangle ----------
      t.flat(460);
      t.sign(60, "Tape tangle! Spin\nto unwind it");
      t.baddie("enredo", 310, 70);

      t.gap(150);
      t.coinArc(5, -20, 190, 70);

      // ---------- launch through the welcome boxes ----------
      t.flat(520);
      t.power(70, "heavy");
      t.sign(210, "Stand still, hold Down,\nlet go to launch");
      t.crates(330, 3, 2);
      t.pinata(400, 200);

      // ---------- a fast hill, a ribbon, a big jump ----------
      t.down(380, 130);
      t.coinRow(8, 30);
      t.flat(280);
      t.gadget("ribbon", 140);
      t.ramp(260, 95);
      t.coinRow(4, 80);
      t.gap(220);
      t.coinArc(6, 0, 220, 60, 130);

      // ---------- bounce up to the first mat ----------
      t.flat(600);
      t.lantern(80);
      t.spring(230);
      t.platform(300, 215, 180);
      t.coinRow(4, 325, 250);
      t.marble(530, 330);
      t.baddie("enredo", 470, 60);

      // ---------- ride the balloon planks ----------
      t.gap(420);
      t.mover(150, 20, 120, 110, 0, 4.5);
      t.coinArc(6, 40, 340, 60, 70);

      t.flat(480);
      t.power(70, "band");
      t.gadget("ribbon", 200);
      t.wall(350, 60, 70);
      t.coinArc(5, 290, 180, 70, 80);

      t.hill(480, 115);
      t.coinRow(10, 50);

      t.flat(340);
      t.power(70, "breath");
      t.moth(230, 130, 60);
      t.pinata(180, 210);

      t.gap(230);
      t.platform(70, 40, 90);
      t.coinRow(2, 95, 75);

      // ---------- whirl up the scaffold to the second mat ----------
      t.flat(560);
      t.lantern(70);
      t.sign(170, "Space twice\nto whirl higher");
      t.platform(230, 165, 110);
      t.platform(370, 325, 110);
      t.coinRow(2, 265, 200);
      t.marble(425, 370);
      t.gadget("ribbon", 440);

      t.dip(600, 140);
      t.coinRow(12, 60);
      t.baddie("enredo", 300, 90);

      // ---------- everybody dance ----------
      t.up(280, 110);
      t.coinRow(5, 40);
      t.flat(540);
      t.power(60, "bath");
      t.beetle(240, 60);
      t.baddie("enredo", 380, 60);
      t.gadget("ribbon", 470);

      // ---------- up and down over the big hole, third mat ----------
      t.gap(440);
      t.platform(50, 30, 90);
      t.mover(200, 70, 100, 0, 60, 3.6);
      t.platform(330, 30, 80);
      t.coinRow(2, 75, 65);
      t.coinRow(2, 350, 65);
      t.marble(250, 290);

      // ---------- the happy run home ----------
      t.flat(260);
      t.power(110, "beat");
      t.down(420, 150);
      t.coinRow(9, 30);
      t.flat(340);
      t.gadget("ribbon", 100);
      t.pinata(230, 180);

      // ---------- inside the new studio ----------
      t.flat(1440);
      const roomStart = t.start;
      for (let part = 0; part < 5; part++) t.gadget("studioWall", 120 + part * 240, 0, { part });
      for (let column = 0; column < COLUMNS; column++) t.gadget("matParade", 210 + column * COLUMN, 0, { column });
      t.coinArc(5, 190, 260, 30, 135);
      t.coinArc(5, 770, 260, 30, 135);
      t.gadget("ribbon", 1150, 0, { big: true });
      t.goal(1320);              // the doorway paints the last piece of wall

      paveTheWay(t, roomStart);
    }
  });
})();
