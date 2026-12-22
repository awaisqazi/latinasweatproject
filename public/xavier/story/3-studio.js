// ============================================================
//  STUDIO STORY 3: Morgan Street Studio
//  A warm, sunny yoga studio that goes on forever.
//  New here: a sleepy brass gong and a jumpy alarm clock.
//
//  In this file, from top to bottom:
//    1. the colors      2. the room behind you    3. the new looks
//    4. the floor       5. the gong               6. the alarm clock
//    7. the level
// ============================================================

(function () {
  const kit = Art.kit;      // all the brushes from art.js
  const TAU = Math.PI * 2;  // one full turn


  // ==========================================================
  //  1. THE COLORS
  // ==========================================================

  const CREAM = "#FFF1DC", PEACH = "#E9A37B", BRICK = "#B5523B";
  const SAGE = "#5C8A6B", GOLD = "#F4C95D", COCOA = "#3A2A2A";
  const HONEY = "#dfa35c";            // the wooden floor
  const HIDDEN = "rgba(0, 0, 0, 0)";  // see-through: no grass grows indoors

  const colors = {
    ink: COCOA,
    sky: CREAM,
    skyStops: ["#e4efe6", "#f2f5e6", "#fff4dc", "#ffe9c4"],   // the morning light outside the windows
    sun: "#fffaf0", sunX: 0.7, sunY: 150, sunSize: 0,
    haze: "rgba(255, 241, 220, 0.16)",
    marks: "none",
    cap: HONEY, capLight: "#ffdb9b", capDark: HIDDEN, trim: "#c4853f",
    groundTop: "#a4573f", groundMid: "#914a38", groundDeep: "#7c3f33",
    buried: "#b4674b", plant: HIDDEN, flower: HIDDEN,
    stone: "#e2b27a", stoneLight: "#f6d6a4", stoneDark: "#bb8449", mortar: "#7d5236",
    plank: "#d9995a", clothA: CREAM, clothB: SAGE
  };

  // Things far away look paler. 0 is the real color, 1 is the wall color.
  function pale(color, howMuch) { return kit.mix(color, "#fdeacf", howMuch); }


  // ==========================================================
  //  2. THE ROOM BEHIND YOU
  //  Outside street, then the wall with real holes for windows,
  //  then the things that stand in front of the wall.
  // ==========================================================

  const WALL_TOP = -70;    // the wall starts a little above the screen
  const MIRROR = { x: 320, y: 156, w: 176, h: 250 };   // one mirror in every 800 pixels of wall

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 260, 0.03, null, paintClouds),
      far: kit.makeStrip(120, 300, 0.09, "#f3e2c4", paintStreet),
      middle: kit.makeStrip(WALL_TOP, 580, 0.2, "#f0d2a4", paintWall),
      near: kit.makeStrip(-90, 580, 0.42, "#ebc794", paintFurniture)
    };
  }

  function paintClouds(pen) {
    pen.fillStyle = "rgba(255, 255, 255, 0.75)";
    for (let i = 0; i < 9; i++) {
      const y = 90 + kit.hash(i, 301) * 120;
      kit.wrapped(i * 178 + 60, 80, function (x) {
        pen.beginPath();
        kit.oval(pen, x, y, 52, 13);
        kit.oval(pen, x - 16, y - 10, 24, 15);
        kit.oval(pen, x + 16, y - 7, 20, 11);
        pen.fill();
      });
    }
  }

  // Faint houses and round trees across the street. You see them through the windows.
  function paintStreet(pen) {
    const walls = ["#f1d9bb", "#ecd3bd", "#f4e0be", "#e6d9bf"];
    for (let i = 0; i < 16; i++) {
      const w = 74 + kit.hash(i, 311) * 24, h = 84 + kit.hash(i, 312) * 66;
      const wall = kit.pick(walls, i, 313);
      kit.wrapped(i * 100 + 50, 64, function (x) {
        kit.box(pen, x - w / 2, 190 - h, w, h + 110, wall);
        kit.box(pen, x - w / 2 - 3, 190 - h, w + 6, 7, kit.darker(wall, 0.08));
        for (let k = 0; k < 4; k++) {
          const wx = x - 22 + (k % 2) * 28, wy = 206 - h + Math.floor(k / 2) * 34;
          kit.box(pen, wx, wy, 15, 20, "#fff6dd");
        }
      });
      if (i % 2 === 0) kit.wrapped(i * 100 + 100, 40, x => paintStreetTree(pen, x, 190));
    }
    kit.box(pen, 0, 190, 1604, 110, "#f3e2c4");
  }

  function paintStreetTree(pen, x, base) {
    kit.box(pen, x - 3, base - 40, 6, 42, "#dcc3a0");
    pen.fillStyle = "#cfdcc0";
    pen.beginPath();
    kit.circle(pen, x, base - 58, 26);
    kit.circle(pen, x - 17, base - 44, 17);
    kit.circle(pen, x + 17, base - 44, 17);
    pen.fill();
  }

  // ---------- the wall ----------

  function paintWall(pen) {
    pen.fillStyle = kit.gradient(pen, "studio-wall", 0, 0, 0, 560, ["#fff4e2", CREAM, "#fbe3c5"]);
    pen.fillRect(0, 0, 1604, 580);
    for (let i = 0; i < 4; i++) kit.wrapped(i * 400 + 120, 190, x => paintSunPatch(pen, x));
    for (let i = 0; i < 2; i++) {
      kit.wrapped(i * 800 + MIRROR.x, 110, x => paintMirror(pen, x));
      kit.wrapped(i * 800 + 720, 110, x => paintCubbies(pen, x, i));
    }
    for (let i = 0; i < 4; i++) kit.wrapped(i * 400 + 120, 110, x => paintTallWindow(pen, x));
    kit.box(pen, 0, 104, 1604, 5, "#f5dbb6");       // the rail where the lights hang
    kit.box(pen, 0, 109, 1604, 3, "rgba(150, 95, 50, 0.08)");
    kit.box(pen, 0, 468, 1604, 14, "#f6dcb6");      // the board along the bottom of the wall
    kit.box(pen, 0, 466, 1604, 3, "#fff6e6");
    kit.box(pen, 0, 482, 1604, 98, "#f0d2a4");      // the back of the floor
    for (let y = 496; y < 580; y += 18) kit.box(pen, 0, y, 1604, 1.5, "#e7c592");
  }

  // Sunshine falls through each window and leans to the right.
  function paintSunPatch(pen, x) {
    pen.fillStyle = "rgba(255, 255, 255, 0.34)";
    pen.beginPath();
    kit.polygon(pen, [x + 70, 150, x + 100, 150, x + 178, 468, x - 20, 468]);
    pen.fill();
  }

  // Cut a real hole in the wall, so the street behind slides past on its own.
  function paintTallWindow(pen, x) {
    const top = 134, w = 166, h = 262, left = x - w / 2;
    pen.beginPath();
    kit.roundBox(pen, left - 9, top - 9, w + 18, h + 18, 16);
    pen.fillStyle = "#f1d0a2";
    pen.fill();
    pen.save();
    pen.globalCompositeOperation = "destination-out";
    pen.beginPath();
    kit.roundBox(pen, left, top, w, h, 10);
    pen.fill();
    pen.restore();
    const bar = "#f4d8b0";
    kit.box(pen, x - 3, top, 6, h, bar);
    for (const y of [top + 62, top + 160]) kit.box(pen, left, y, w, 5, bar);
    kit.box(pen, left, top, 4, h, "rgba(150, 95, 50, 0.12)");       // the thick wall casts a small shade
    kit.box(pen, left, top, w, 4, "rgba(150, 95, 50, 0.12)");
    kit.box(pen, left - 18, top + h + 6, w + 36, 11, "#f3d3a6");    // the window sill
    kit.box(pen, left - 18, top + h + 6, w + 36, 3, "#fff3dd");
  }

  function paintMirror(pen, x) {
    const left = x - MIRROR.w / 2;
    pen.beginPath();
    kit.roundBox(pen, left - 8, MIRROR.y - 8, MIRROR.w + 16, MIRROR.h + 16, 10);
    pen.fillStyle = "#dfd9b8";
    pen.fill();
    pen.save();
    pen.beginPath();
    kit.roundBox(pen, left, MIRROR.y, MIRROR.w, MIRROR.h, 5);
    pen.clip();
    kit.box(pen, left, MIRROR.y, MIRROR.w, MIRROR.h, "#f4f3e3");
    // the other side of the room, very faint: a window and a bit of floor
    kit.box(pen, left + 34, MIRROR.y + 26, 66, 128, "#fdfbee");
    kit.box(pen, left + 65, MIRROR.y + 26, 3, 128, "#ece7d2");
    kit.box(pen, left + 34, MIRROR.y + 86, 66, 3, "#ece7d2");
    kit.box(pen, left, MIRROR.y + 212, MIRROR.w, 40, "#f2e2c4");
    pen.restore();
  }

  // A wall of cubbies, with a rolled mat in most of them.
  function paintCubbies(pen, x, number) {
    const cell = 40, across = 4, tall = 6, left = x - 83, top = 226;
    pen.beginPath();
    kit.roundBox(pen, left, top, 166, 246, 6);
    pen.fillStyle = "#f3d5aa";
    pen.fill();
    for (let i = 0; i < across * tall; i++) {
      const cx = left + 5 + (i % across) * (cell - 0.5), cy = top + 5 + Math.floor(i / across) * cell;
      kit.box(pen, cx, cy, cell - 5, cell - 5, "#ebc899");
      kit.box(pen, cx, cy, cell - 5, 5, "#e0ba89");
      if (kit.hash(i, 321 + number) < 0.22) continue;
      const mat = pale(kit.pick([SAGE, PEACH, GOLD, BRICK], i, 323 + number), 0.6);
      paintMatEnd(pen, cx + 17, cy + 21, 13, mat);
    }
    kit.box(pen, left, top, 166, 4, "#fdebcd");
  }

  // The end of a rolled mat: a circle with a curl inside.
  function paintMatEnd(pen, x, y, size, color) {
    pen.beginPath();
    kit.circle(pen, x, y, size);
    pen.fillStyle = color;
    pen.fill();
    traceCurl(pen, x, y, size * 0.8);
    pen.lineWidth = Math.max(1.4, size * 0.13);
    pen.strokeStyle = kit.darker(color, 0.16);
    pen.stroke();
  }

  function traceCurl(pen, x, y, size) {
    pen.beginPath();
    for (let i = 0; i <= 22; i++) {
      const angle = i * 0.62, reach = size * i / 22;
      const px = x + Math.cos(angle) * reach, py = y + Math.sin(angle) * reach;
      if (i === 0) pen.moveTo(px, py); else pen.lineTo(px, py);
    }
  }

  // ---------- things in front of the wall ----------

  const FLOOR_LINE = 456;   // where furniture stands, inside its own picture

  function paintFurniture(pen) {
    kit.box(pen, 0, FLOOR_LINE, 1604, 130, "#ebc794");
    kit.box(pen, 0, FLOOR_LINE, 1604, 4, "#f8dfb6");
    for (let i = 0; i < 16; i++) kit.box(pen, i * 100 + 40, FLOOR_LINE + 22 + (i % 3) * 26, 70, 2, "#dfb880");
    paintKettlebellRack(pen, 230);
    paintFloorPlant(pen, 520, 1);
    paintCushions(pen, 800);
    paintKettlebellRack(pen, 1080);
    paintFloorPlant(pen, 1410, 0.86);
    for (const [x, long, seed] of [[90, 84, 1], [650, 112, 2], [1240, 96, 3]]) {
      kit.wrapped(x, 60, at => paintHangingPlant(pen, at, long, seed));
    }
  }

  function paintKettlebellRack(pen, x) {
    const wood = pale("#c98a4f", 0.5), top = FLOOR_LINE - 168;
    kit.box(pen, x - 88, top, 9, 168, wood);
    kit.box(pen, x + 79, top, 9, 168, kit.darker(wood, 0.08));
    for (let row = 0; row < 3; row++) {
      const y = top + 46 + row * 56, size = 12 + row * 2.5, count = 5 - row;
      kit.box(pen, x - 92, y, 184, 8, wood);
      kit.box(pen, x - 92, y, 184, 2.5, kit.lighter(wood, 0.4));
      for (let i = 0; i < count; i++) {
        const color = pale(kit.pick([BRICK, SAGE, COCOA, GOLD], row * 5 + i, 331), 0.58);
        paintKettlebell(pen, x + (i - (count - 1) / 2) * 156 / count, y, size, color);
      }
    }
  }

  function paintKettlebell(pen, x, base, size, color) {
    pen.beginPath();
    pen.ellipse(x, base - size * 2, size * 0.66, size * 0.74, 0, Math.PI * 0.9, Math.PI * 2.1);
    pen.lineWidth = size * 0.34;
    pen.strokeStyle = color;
    pen.stroke();
    pen.beginPath();
    kit.circle(pen, x, base - size * 0.94, size);
    pen.fillStyle = color;
    pen.fill();
    pen.beginPath();
    kit.oval(pen, x - size * 0.35, base - size * 1.3, size * 0.28, size * 0.2);
    pen.fillStyle = "rgba(255, 255, 255, 0.4)";
    pen.fill();
  }

  // A tall plant with big paddle leaves in a round pot.
  function paintFloorPlant(pen, x, scale) {
    pen.save();
    pen.translate(x, FLOOR_LINE);
    pen.scale(scale, scale);
    const leaf = pale(SAGE, 0.5);
    for (let i = 0; i < 7; i++) {
      const lean = (i - 3) / 3, tipX = lean * 74, tipY = -196 + Math.abs(lean) * 62;
      paintLeaf(pen, lean * 8, -46, tipX, tipY, 21, i % 2 ? leaf : kit.darker(leaf, 0.07));
    }
    pen.beginPath();
    kit.polygon(pen, [-32, -56, 32, -56, 23, 2, -23, 2]);
    pen.fillStyle = pale(BRICK, 0.55);
    pen.fill();
    kit.box(pen, -36, -62, 72, 11, pale(BRICK, 0.48));
    pen.restore();
  }

  function paintLeaf(pen, x1, y1, x2, y2, fat, color) {
    const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2 - 12;
    pen.beginPath();
    pen.moveTo(x1, y1);
    pen.quadraticCurveTo(midX - fat, midY, x2, y2);
    pen.quadraticCurveTo(midX + fat, midY + 8, x1, y1);
    pen.fillStyle = color;
    pen.fill();
    pen.beginPath();
    pen.moveTo(x1, y1);
    pen.quadraticCurveTo(midX, midY + 4, x2, y2);
    pen.lineWidth = 1.6;
    pen.strokeStyle = kit.lighter(color, 0.25);
    pen.stroke();
  }

  function paintCushions(pen, x) {
    const pile = [[SAGE, 74], [GOLD, 68], [PEACH, 62], [BRICK, 54]];
    pile.forEach(([color, half], i) => {
      const y = FLOOR_LINE - 34 - i * 33, soft = pale(color, 0.55);
      pen.beginPath();
      kit.roundBox(pen, x - half, y, half * 2, 34, 16);
      pen.fillStyle = soft;
      pen.fill();
      kit.box(pen, x - half + 14, y + 15, half * 2 - 28, 2.4, kit.darker(soft, 0.1));
    });
  }

  function paintHangingPlant(pen, x, long, seed) {
    const leaf = pale(SAGE, 0.46), pot = 60 + long;
    for (const lean of [-20, 20]) kit.line(pen, x, 0, x + lean, pot, 2, "#e3c194");
    for (let i = 0; i < 7; i++) {
      const vx = x - 27 + i * 9, drop = 26 + kit.hash(seed * 9 + i, 341) * 48;
      kit.line(pen, vx, pot + 8, vx + (i - 3) * 2.4, pot + 14 + drop, 2.4, leaf);
      pen.fillStyle = leaf;
      for (let k = 0; k * 12 < drop; k++) {
        pen.beginPath();
        kit.oval(pen, vx + (i - 3) * k * 0.5 + (k % 2 ? 5 : -5), pot + 20 + k * 12, 6.5, 4.6);
        pen.fill();
      }
    }
    pen.beginPath();
    pen.moveTo(x - 30, pot);
    pen.quadraticCurveTo(x - 26, pot + 34, x, pot + 34);
    pen.quadraticCurveTo(x + 26, pot + 34, x + 30, pot);
    pen.closePath();
    pen.fillStyle = pale(PEACH, 0.35);
    pen.fill();
    kit.box(pen, x - 32, pot - 4, 64, 7, pale(PEACH, 0.2));
  }

  // ---------- the parts that move ----------

  // A soft stripe of light slides over each mirror as you run by.
  function drawShimmer(ctx, view, t) {
    const y = WALL_TOP + MIRROR.y + kit.layerY(view, 0.2);
    kit.eachTile(view, 0.2, 800, function (i, x) {
      const left = x + MIRROR.x - MIRROR.w / 2;
      if (left > view.w || left + MIRROR.w < 0) return;
      const slide = (t * 34 + view.x * 0.25 + i * 90) % 420 - 120;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, y, MIRROR.w, MIRROR.h);
      ctx.clip();
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.beginPath();
      kit.polygon(ctx, [left + slide, y, left + slide + 40, y, left + slide - 60, y + MIRROR.h, left + slide - 100, y + MIRROR.h]);
      kit.polygon(ctx, [left + slide + 54, y, left + slide + 64, y, left + slide - 36, y + MIRROR.h, left + slide - 46, y + MIRROR.h]);
      ctx.fill();
      ctx.restore();
    });
  }

  // Warm little bulbs on a sleepy string.
  function drawStringLights(ctx, view, t) {
    const tile = 300, slide = kit.layerY(view, 0.28);
    kit.eachTile(view, 0.28, tile, function (i, x) {
      const y = 34 + slide, dip = 62 + kit.hash(i, 351) * 18;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + tile / 2, y + dip, x + tile, y);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#dcb98c";
      ctx.stroke();
      for (let k = 0; k < 5; k++) {
        const part = (k + 0.5) / 5, bx = x + tile * part + Math.sin(t * 1.2 + i + k) * 1.5;
        const by = y + 2 * part * (1 - part) * dip + 8;
        kit.glow(ctx, bx, by, 24, "255, 205, 110", 0.5 + 0.14 * Math.sin(t * 2 + i * 3 + k * 1.7));
        ctx.beginPath();
        kit.oval(ctx, bx, by, 4.4, 5.6);
        ctx.fillStyle = "#ffe3a0";
        ctx.fill();
        kit.box(ctx, bx - 2, by - 9, 4, 4, "#d3a875");
      }
    });
  }

  // Tiny specks of dust, dancing in the sunshine.
  function drawSunDust(ctx, view, t) {
    ctx.fillStyle = "rgba(244, 201, 93, 0.5)";
    ctx.beginPath();
    kit.eachTile(view, 0.5, 120, function (i, x) {
      const px = x + kit.hash(i, 361) * 120 + Math.sin(t * 0.5 + i) * 12;
      const py = 90 + kit.hash(i, 362) * 200 + Math.sin(t * 0.7 + i * 2) * 14;
      kit.circle(ctx, px, py, 1.4 + kit.hash(i, 363) * 1.4);
    });
    ctx.fill();
  }

  const live = {
    back(ctx, view, t) { drawShimmer(ctx, view, t); drawStringLights(ctx, view, t); },
    front(ctx, view, t) { drawSunDust(ctx, view, t); }
  };


  // ==========================================================
  //  3. NEW LOOKS for shelves, springs, crates and treasures
  // ==========================================================

  const MAT_COLORS = [SAGE, PEACH, GOLD, BRICK];

  // A cubby shelf. Moving ones hang from little wheels and have arrows.
  function drawShelf(ctx, p, theme, t) {
    if (p.napper) return;        // the back of a sleeping baddie needs no shelf
    const w = p.w, rooms = Math.max(2, Math.round(w / 30)), each = (w - 8) / rooms;
    kit.begin(ctx, p.x, p.y);
    kit.toy(ctx, () => kit.roundBox(ctx, 3, 5, w - 6, 24, 4), "#8a5637", 3, COCOA, function () {
      for (let i = 0; i < rooms; i++) {
        const middle = 4 + (i + 0.5) * each;
        if ((i * 7 + Math.round(p.homeX || 0)) % 4 !== 0) paintMatEnd(ctx, middle, 19, 7.5, MAT_COLORS[(i + rooms) % 4]);
        if (i > 0) kit.box(ctx, 4 + i * each - 1.5, 5, 3, 26, "#c98a4f");
      }
      kit.box(ctx, 0, 10, w, 4, kit.SHADOW);
    });
    kit.toy(ctx, () => kit.roundBox(ctx, 0, 0, w, 11, 4), p.moving ? GOLD : "#dc9d5e", 3, COCOA, function () {
      kit.box(ctx, 0, 7.5, w, 4, kit.SHADOW);
      kit.box(ctx, 0, 1.4, w, 2.4, "#ffe6b8");
    });
    if (p.moving) drawWheels(ctx, w, t);
    ctx.restore();
  }

  function drawWheels(ctx, w, t) {
    for (const x of [14, w - 14]) {
      kit.inked(ctx, () => kit.circle(ctx, x, 31, 6.5), "#fff1dc", 2.6, COCOA);
      const turn = (t || 0) * 3;
      kit.line(ctx, x - Math.cos(turn) * 4, 31 - Math.sin(turn) * 4, x + Math.cos(turn) * 4, 31 + Math.sin(turn) * 4, 2, BRICK);
    }
  }

  // A fat round floor cushion. Boing!
  function drawCushion(ctx, s, t) {
    const press = Math.min(1, s.squash || 0);
    const high = 27 - press * 12, half = 31 + press * 5;
    kit.begin(ctx, s.x, s.y);
    kit.toy(ctx, () => kit.roundBox(ctx, -half, -high, half * 2, high, high * 0.48), SAGE, 3, COCOA, function () {
      for (let i = -4; i <= 4; i++) {        // the pleats
        ctx.beginPath();
        ctx.moveTo(i * 5, -high);
        ctx.quadraticCurveTo(i * 9.4, -high / 2, i * 5, 0);
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = "#3f6b50";
        ctx.stroke();
      }
      kit.box(ctx, half * 0.42, -high, half, high, kit.SHADOW);
      kit.box(ctx, -half, -high * 0.56, half * 2, 3.4, "#f6e2ac");
    });
    kit.toy(ctx, () => kit.oval(ctx, 0, -high + 3, half * 0.78, 5.2 - press * 1.6), "#8db796", 2.6, COCOA, function () {
      kit.box(ctx, -half, -high - 3, half * 2, 3.4, "#c5dfc4");
    });
    kit.inked(ctx, () => kit.oval(ctx, 0, -high + 3 + press * 2, 5, 2.8), GOLD, 2, COCOA);
    ctx.restore();
  }

  // A neat stack of yoga blocks: soft foam and brown cork.
  const BLOCK_COLORS = ["#efb08a", "#8db796", "#f6d27a", "#cf9763", "#d98468"];

  function drawBlocks(ctx, b) {
    const seed = Math.round((b.homeX || b.x) / 44) * 5 + Math.round((b.homeY || b.y) / 44), row = b.h / 3;
    kit.begin(ctx, b.x, b.y);
    for (let i = 0; i < 3; i++) {
      const color = BLOCK_COLORS[Math.floor(kit.hash(seed + i * 3, 371) * BLOCK_COLORS.length)];
      const nudge = (kit.hash(seed + i, 372) - 0.5) * 3;
      kit.toy(ctx, () => kit.roundBox(ctx, 2 + nudge, i * row + 0.8, b.w - 4, row - 1, 3.5), color, 2.6, COCOA, function () {
        kit.box(ctx, 0, i * row + 1.8, b.w, 2.4, kit.lighter(color, 0.5));
        kit.box(ctx, 0, (i + 1) * row - 4.4, b.w, 5, kit.SHADOW);
        kit.box(ctx, b.w - 9, i * row, 10, row, kit.SHADOW);
        ctx.fillStyle = kit.darker(color, 0.25);        // specks, like cork
        for (let k = 0; k < 4; k++) {
          ctx.fillRect(7 + kit.hash(seed + i * 4 + k, 373) * (b.w - 20), i * row + 5 + kit.hash(seed + i * 4 + k, 374) * 4, 2.4, 1.6);
        }
      });
    }
    ctx.restore();
  }

  // A strong wooden step box with a hole for your hands.
  function drawStepBox(ctx, b) {
    const wood = "#dfae72";
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, () => kit.roundBox(ctx, 0, 0, b.w, b.h, 5), wood, 3, COCOA, function () {
      for (let y = 26; y < b.h; y += 24) kit.box(ctx, 6, y, b.w - 12, 1.6, "#c08e52");
      for (let i = 0; i < 5; i++) {
        kit.box(ctx, 8 + kit.hash(i, 381) * b.w * 0.5, 16 + i * 21, b.w * 0.22, 1.4, "#cd9b5f");
      }
      ctx.beginPath();
      kit.roundBox(ctx, b.w / 2 - 14, 18, 28, 12, 6);
      ctx.fillStyle = COCOA;
      ctx.fill();
      kit.box(ctx, 0, 0, b.w, 8, "#f3cf98");
      kit.box(ctx, 0, 1.5, b.w, 2.6, "#fff0cf");
      kit.box(ctx, b.w - 11, 0, 11, b.h, kit.SHADOW);
    });
    for (const x of [8, b.w - 8]) kit.rivet(ctx, x, 14, 2);
    ctx.restore();
  }

  // The hidden treasure: a golden rolled mat with three stripes.
  const STRIPES = [BRICK, SAGE, "#c4648a"];

  function drawGoldMat(ctx, m, t) {
    const time = t || 0, number = Math.abs(m.i || 0) % 3;
    kit.begin(ctx, m.x, m.y + Math.sin(time * 2.2 + number) * 2.5);
    ctx.save();
    ctx.rotate(-0.32 + Math.sin(time * 1.5 + number) * 0.05);
    kit.toy(ctx, () => kit.roundBox(ctx, -20, -11, 41, 22, 9), "#f7c437", 3, kit.INK, function () {
      for (let i = 0; i < 3; i++) kit.box(ctx, -2 + i * 7, -12, 4, 24, STRIPES[number]);
      kit.box(ctx, -20, 4.5, 42, 7, kit.SHADOW);
      kit.box(ctx, -12, -8.4, 28, 2.8, "rgba(255, 250, 220, 0.85)");
    });
    kit.inked(ctx, () => kit.oval(ctx, -15, 0, 7.6, 11), "#ffe08a", 2.8);
    ctx.save();
    ctx.translate(-15, 0);
    ctx.scale(0.66, 1);
    traceCurl(ctx, 0, 0, 8.4);
    ctx.restore();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = "#b9751a";
    ctx.stroke();
    ctx.restore();
    drawTwinkles(ctx, time);
    ctx.restore();
  }

  function drawTwinkles(ctx, t) {
    for (let i = 0; i < 3; i++) {
      const angle = t * 0.8 + i * TAU / 3, size = 4 + 2.4 * Math.sin(t * 4 + i * 2);
      ctx.beginPath();
      kit.star(ctx, Math.cos(angle) * 27, Math.sin(angle) * 24, 4, size, size * 0.32, 0);
      ctx.fillStyle = "#fffbe0";
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = "#c98a2c";       // a thin edge, so it shows on the pale wall
      ctx.stroke();
    }
  }

  // ---------- the goal: a giant singing bowl ----------

  function drawSingingBowl(ctx, b, t) {
    const time = t || 0, ring = Math.max(0, Math.min(1, b.ring || 0));
    kit.begin(ctx, b.x, b.y);
    ctx.scale(1.3, 1.3);
    drawBowlTable(ctx);
    ctx.save();
    ctx.translate(Math.sin(time * 60) * 1.8 * ring, 0);      // it hums, so it trembles
    drawBowl(ctx);
    ctx.restore();
    drawMallet(ctx, time, ring);
    if (ring > 0.02) drawBowlWaves(ctx, time, ring);
    ctx.restore();
  }

  function drawBowlTable(ctx) {
    for (const x of [-60, 46]) kit.inked(ctx, () => kit.roundBox(ctx, x, -16, 14, 16, 3), "#a9683c", 2.6, COCOA);
    kit.toy(ctx, () => kit.roundBox(ctx, -76, -24, 152, 12, 4), "#d9995a", 2.8, COCOA, function () {
      kit.box(ctx, -76, -16, 152, 5, kit.SHADOW);
      kit.box(ctx, -76, -22.6, 152, 2.4, "#ffe0ac");
    });
    kit.toy(ctx, () => kit.roundBox(ctx, -60, -46, 120, 23, 11), BRICK, 2.8, COCOA, function () {
      kit.box(ctx, -60, -36, 120, 3.6, GOLD);
      kit.box(ctx, -52, -44, 90, 2.6, "#e58a68");
      kit.box(ctx, 30, -46, 34, 24, kit.SHADOW);
    });
    for (const x of [-60, 60]) kit.inked(ctx, () => kit.circle(ctx, x, -34, 4.4), GOLD, 2.2, COCOA);
  }

  function drawBowl(ctx) {
    kit.toy(ctx, function () {
      ctx.moveTo(-56, -112);
      ctx.bezierCurveTo(-56, -74, -40, -46, -24, -44);
      ctx.lineTo(24, -44);
      ctx.bezierCurveTo(40, -46, 56, -74, 56, -112);
      ctx.closePath();
    }, "#f3b93c", 3, COCOA, function () {
      ctx.beginPath();                       // the shady side
      ctx.moveTo(22, -114);
      ctx.bezierCurveTo(24, -80, 14, -54, 4, -42);
      ctx.lineTo(60, -42);
      ctx.lineTo(60, -114);
      ctx.fillStyle = "#d18e22";
      ctx.fill();
      ctx.beginPath();                       // the shiny side
      ctx.moveTo(-45, -98);
      ctx.quadraticCurveTo(-42, -70, -27, -55);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#fff0b4";
      ctx.stroke();
      kit.box(ctx, -60, -90, 120, 2.6, "#b0711d");
      kit.box(ctx, -60, -84, 120, 2.6, "#b0711d");
    });
    kit.toy(ctx, () => kit.oval(ctx, 0, -112, 57, 10), "#ffd873", 3, COCOA, function () {
      ctx.beginPath();
      kit.oval(ctx, 0, -110.6, 49, 7);
      ctx.fillStyle = "#9c5f1c";
      ctx.fill();
    });
  }

  // The wooden mallet rests in the bowl, then runs around the rim to make it sing.
  function drawMallet(ctx, t, ring) {
    const spin = ring > 0 ? t * 7 : 0.5;
    const x = Math.cos(spin) * 46, y = -112 + Math.sin(spin) * 6;
    kit.inkedLine(ctx, x, y - 4, x + 26, y - 50, 6, "#c98a4f");
    kit.inkedLine(ctx, x - 2, y, x + 7, y - 16, 11, BRICK);
  }

  function drawBowlWaves(ctx, t, ring) {
    ctx.save();
    ctx.globalAlpha *= ring;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#d98a2b";
    for (let i = 0; i < 3; i++) {
      const size = 66 + ((t * 1.2 + i / 3) % 1) * 62;
      for (const side of [-0.42, Math.PI - 0.42]) {
        ctx.beginPath();
        ctx.arc(0, -108, size, side - 0.4, side + 0.44);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  Art.addTheme("studio", colors, buildLayers, live, {
    platform: drawShelf, spring: drawCushion, crate: drawBlocks, wall: drawStepBox, marble: drawGoldMat, bell: drawSingingBowl
  });


  // ==========================================================
  //  4. THE FLOOR: honey boards with tape marks
  //  It is a gadget that only draws. layFloor() puts one on
  //  every 200 pixels of ground, so you never have to.
  // ==========================================================

  const TAPE = [SAGE, CREAM, BRICK];

  GADGETS.studioFloor = {
    layer: "front",
    update() {},
    draw(ctx, g) {
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "butt";
      drawBoards(ctx, g.line);
      if (g.tape !== null) drawTape(ctx, g.x, g.line[Math.floor(g.line.length / 2)].y, TAPE[g.tape]);
      ctx.restore();
    }
  };

  // Follow the top of the ground, but "drop" pixels lower.
  function traceFloor(ctx, line, drop) {
    ctx.beginPath();
    const last = line.length - 1;
    ctx.moveTo(line[0].x - 1, line[0].y + drop);         // 1 pixel extra on both ends hides the joints
    for (const spot of line) ctx.lineTo(spot.x, spot.y + drop);
    ctx.lineTo(line[last].x + 1, line[last].y + drop);
  }

  function drawBoards(ctx, line) {
    for (const [drop, width, color] of [[14.5, 26, HONEY], [3.2, 3.4, "#ffdf9f"], [14, 1.8, "#b97a38"],
                                        [25, 5, "#bd7f3d"], [28.6, 2.6, COCOA]]) {
      traceFloor(ctx, line, drop);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    // the ends of the boards, top row and bottom row taking turns
    line.forEach((spot, i) => {
      if (i % 4 === 1) kit.box(ctx, spot.x, spot.y + 5, 1.8, 9, "#b97a38");
      if (i % 4 === 3) kit.box(ctx, spot.x, spot.y + 15, 1.8, 8, "#b97a38");
    });
  }

  // An X of colored tape, like the ones that show you where to stand.
  function drawTape(ctx, x, y, color) {
    kit.line(ctx, x - 15, y + 5, x + 15, y + 20, 6, color);
    kit.line(ctx, x + 15, y + 5, x - 15, y + 20, 6, color);
    kit.line(ctx, x - 14, y + 4, x - 2, y + 10, 1.6, "rgba(255, 255, 255, 0.5)");
  }

  function layFloor(t) {
    let count = 0;
    t.pieces.forEach((piece, number) => {
      if (piece.kind === "gap") return;
      for (let x = piece.x0; x < piece.x1; x += 200) {
        const from = x === piece.x0 ? x + 1.5 : x, to = Math.min(piece.x1 - 1.5, x + 200);
        if (to - from < 4) continue;
        const line = [], steps = Math.ceil((to - from) / 14);
        for (let i = 0; i <= steps; i++) {
          const spotX = from + (to - from) * i / steps;
          line.push({ x: spotX, y: groundAt(t, spotX) });
        }
        const tape = piece.kind === "flat" && to - from > 90 && count % 3 === 1 ? count % TAPE.length : null;
        t.gadgets.push({ x: (from + to) / 2, up: 0, edgeY: piece.y0, kind: "studioFloor", clock: 0, line, tape: tape });
        count++;
      }
    });
  }


  // ==========================================================
  //  5. THE GONG
  //  Spin or jump into it. Every baddie nearby takes a nap!
  // ==========================================================

  const NAP_TIME = 4;           // seconds
  const NAP_REACH = 960;        // about one screen
  const GONG_UP = 66;           // how high the middle of the gong hangs

  GADGETS.gong = {
    layer: "back",
    update(world, g, h, dt) {
      g.ring = Math.max(0, (g.ring || 0) - dt * 0.6);
      g.wait = Math.max(0, (g.wait || 0) - dt);
      const bonk = h.spinning || h.drilling || !h.onGround;
      if (bonk && g.wait === 0 && heroTouches(h, g.x, g.y - GONG_UP, 24, 30)) hitGong(world, g);
      watchNaps(world, g, h, dt);
    },
    draw: drawGong
  };

  function hitGong(world, g) {
    g.ring = 1;
    g.wait = 1;
    Sound.play("gong");
    burst(world, g.x, g.y - GONG_UP, 12, [GOLD, "#ffffff", PEACH]);
    say(world, g.x, g.y - 160, "Shhh...");
    for (const e of world.enemies) {
      if (!e.gone && Math.abs(e.x - g.x) < NAP_REACH) startNap(world, g, e);
    }
  }

  // A napping baddie gets a flat, invisible shelf on its back, so you can stand on it.
  // Baddies that don't know how to sleep wear the "napper" costume until they wake up.
  function startNap(world, g, e) {
    const alreadyAsleep = e.sleep > 0;
    e.sleep = NAP_TIME;
    if (alreadyAsleep) return;
    if (e.kind !== "tictac") { e.wasKind = e.kind; e.kind = "napper"; }
    const flies = e.wasKind === "moth" || (BADDIES[e.wasKind] || {}).flies;
    const top = e.y - (flies ? 14 : BADDIES[e.kind].tall + 1);
    const shelf = { x: e.x - 24, y: top, w: 48, homeX: e.x - 24, homeY: top, slideX: 0, slideY: 0, dx: 0, dy: 0, napper: e };
    world.platforms.push(shelf);
    g.naps = g.naps || [];
    g.naps.push({ e, shelf });
  }

  function watchNaps(world, g, h, dt) {
    if (!g.naps) return;
    for (const nap of g.naps) {
      const e = nap.e;
      e.sleep -= dt;
      // It never wakes up right under your feet. That would be mean.
      if (e.sleep <= 0 && !e.gone && heroTouches(h, e.x, e.y - 20, 36, 44)) e.sleep = 0.05;
      if (e.gone || e.sleep <= 0) wakeUp(world, nap);
    }
    g.naps = g.naps.filter(nap => !nap.shelf.gone);
  }

  function wakeUp(world, nap) {
    nap.shelf.gone = true;
    nap.e.sleep = 0;
    if (nap.e.wasKind) { nap.e.kind = nap.e.wasKind; nap.e.wasKind = null; }
    world.platforms = world.platforms.filter(p => p !== nap.shelf);
  }

  // Asleep? Then touching is safe. Only a spin or a drill bops it.
  function safeWhileAsleep(e, h) {
    return e.sleep > 0 && !h.spinning && !h.drilling;
  }

  BADDIES.napper = {
    wide: 36, tall: 28, flies: false,
    move() {},
    meet(world, e, h) { return safeWhileAsleep(e, h); },
    draw(ctx, e, t) {
      const awake = BADDIES[e.wasKind];
      if (awake) awake.draw(ctx, e, 0); else if (Art[e.wasKind]) Art[e.wasKind](ctx, e, 0);
      drawZs(ctx, e.x + 16, e.y - 36, t);
    }
  };

  function drawZs(ctx, x, y, t) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (let i = 0; i < 3; i++) {
      const life = (t * 0.55 + i / 3) % 1;
      ctx.globalAlpha = Math.min(1, life * 5, (1 - life) * 3);
      ctx.font = "bold " + Math.round(12 + life * 10) + "px 'Trebuchet MS', Verdana, sans-serif";
      const zx = x + life * 16 + Math.sin(life * 7) * 4, zy = y - life * 40;
      ctx.lineWidth = 4;
      ctx.strokeStyle = COCOA;
      ctx.strokeText("z", zx, zy);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("z", zx, zy);
    }
    ctx.restore();
  }

  // ---------- drawing the gong ----------

  function drawGong(ctx, g, t) {
    const ring = g.ring || 0;
    kit.begin(ctx, g.x, g.y);
    drawGongFrame(ctx);
    ctx.save();
    ctx.translate(0, -122);
    ctx.rotate(Math.sin(t * 14) * 0.22 * ring + Math.sin(t * 1.4) * 0.02);
    for (const x of [-16, 16]) kit.line(ctx, x * 0.8, 0, x, 32, 2.6, COCOA);
    drawGongDisc(ctx, 0, 122 - GONG_UP);
    ctx.restore();
    if (ring > 0.02) drawGongWaves(ctx, t, ring);
    ctx.restore();
  }

  function drawGongFrame(ctx) {
    for (const x of [-50, 50]) {
      kit.inked(ctx, () => kit.roundBox(ctx, x - 15, -9, 30, 9, 4), "#a9683c", 2.8, COCOA);
      kit.toy(ctx, () => kit.roundBox(ctx, x - 5.5, -126, 11, 119, 3), "#c98a4f", 3, COCOA, function () {
        kit.box(ctx, x + 1, -126, 6, 120, kit.SHADOW);
        kit.box(ctx, x - 4, -126, 2.2, 120, "#f0bd80");
      });
    }
    kit.toy(ctx, function () {
      ctx.moveTo(-72, -138);
      ctx.quadraticCurveTo(0, -126, 72, -138);
      ctx.lineTo(68, -124);
      ctx.quadraticCurveTo(0, -112, -68, -124);
      ctx.closePath();
    }, BRICK, 3, COCOA, function () {
      ctx.beginPath();
      ctx.moveTo(-70, -135);
      ctx.quadraticCurveTo(0, -123, 70, -135);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#e58a68";
      ctx.stroke();
    });
  }

  function drawGongDisc(ctx, x, y) {
    kit.toy(ctx, () => kit.circle(ctx, x, y, 34), "#f0b43a", 3, COCOA, function () {
      kit.roundShadow(ctx, x - 7, y - 7, 34, 34, "rgba(150, 84, 20, 0.42)");
      for (const [size, color] of [[26, "#c98421"], [17, "#c98421"]]) {
        ctx.beginPath();
        kit.circle(ctx, x, y, size);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.beginPath();
      kit.circle(ctx, x, y, 11);
      ctx.fillStyle = "#ffd873";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 29.5, 3.3, 4.7);
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = "#fff3c0";
      ctx.stroke();
    });
  }

  function drawGongWaves(ctx, t, ring) {
    ctx.save();
    ctx.globalAlpha *= ring * 0.8;
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = "#d98a2b";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      kit.circle(ctx, 0, -GONG_UP, 44 + ((t * 1.3 + i / 3) % 1) * 90);
      ctx.stroke();
    }
    ctx.restore();
  }


  // ==========================================================
  //  6. TICTAC, the tin alarm clock
  //  It rests, then shakes, then dashes. Jump over the dash!
  // ==========================================================

  const REST = 1.5, SHAKE = 0.8, DASH = 0.5;   // seconds in each mood
  const DASH_SPEED = 430;

  BADDIES.tictac = {
    wide: 38, tall: 42, flies: false,
    move(world, e, h, dt) {
      if (e.sleep > 0) { e.mood = "rest"; e.moodTime = 0; return; }
      e.mood = e.mood || "rest";
      e.moodTime = (e.moodTime || 0) + dt;
      if (e.mood === "rest" && e.moodTime > REST) startShaking(world, e, h);
      if (e.mood === "shake" && e.moodTime > SHAKE) changeMood(e, "dash");
      if (e.mood === "dash") dash(world, e, dt);
      e.y = groundAt(world, e.x) ?? e.homeY;
    },
    meet(world, e, h) { return safeWhileAsleep(e, h); },
    draw: drawTictac
  };

  function changeMood(e, mood) {
    e.mood = mood;
    e.moodTime = 0;
  }

  // It looks at you first. If there is no room that way, it turns around.
  function startShaking(world, e, h) {
    changeMood(e, "shake");
    e.dir = h.x < e.x ? -1 : 1;
    if (Math.abs(e.x + e.dir * 60 - e.homeX) > e.range) e.dir *= -1;
    if (Math.abs(h.x - e.x) < 520) Sound.play("tick");
  }

  function dash(world, e, dt) {
    const next = e.x + e.dir * DASH_SPEED * dt;
    const outside = Math.abs(next - e.homeX) > e.range && Math.abs(next - e.homeX) > Math.abs(e.x - e.homeX);
    if (outside || e.moodTime > DASH || groundAt(world, next + e.dir * 24) === null) return changeMood(e, "rest");
    e.x = next;
    if (Math.random() < dt * 20) puff(world, e.x - e.dir * 14, e.y, 1, -e.dir);
  }

  function drawTictac(ctx, e, t) {
    const asleep = e.sleep > 0, mood = asleep ? "rest" : e.mood || "rest", dir = e.dir < 0 ? -1 : 1;
    const shaking = mood === "shake" ? Math.sin(t * 70) : 0;
    const waking = asleep && e.sleep < 0.8 ? Math.sin(t * 50) * 0.8 : 0;
    const step = mood === "dash" ? t * 26 : 0;
    kit.begin(ctx, e.x + shaking * 2 + waking, e.y);
    ctx.save();
    ctx.scale(dir, 1);
    if (mood === "dash") drawSpeedLines(ctx, t);
    drawClockFeet(ctx, step, mood);
    ctx.translate(0, asleep ? Math.sin(t * 2) * 0.8 + 1 : -Math.abs(Math.sin(step)) * 2);
    ctx.rotate(mood === "dash" ? 0.2 : shaking * 0.06);
    drawClockBells(ctx, mood === "shake" ? shaking : 0);
    drawClockBody(ctx, dir);
    drawClockFace(ctx, mood, asleep, t);
    ctx.restore();
    ctx.restore();
    if (asleep) drawZs(ctx, e.x + 18, e.y - 48, t);
  }

  function drawSpeedLines(ctx, t) {
    for (let i = 0; i < 3; i++) {
      const long = 14 + 8 * Math.sin(t * 30 + i * 2);
      kit.line(ctx, -26, -10 - i * 11, -26 - long, -10 - i * 11, 3, "rgba(58, 42, 42, 0.4)");
    }
  }

  function drawClockFeet(ctx, step, mood) {
    for (const side of [-1, 1]) {
      const lift = mood === "dash" ? Math.max(0, Math.sin(step + side * 1.57)) * 6 : 0;
      kit.inkedLine(ctx, side * 8, -9, side * 11, -3 - lift, 4, "#cfc4bb");
      kit.inked(ctx, () => kit.oval(ctx, side * 11 + 2, -2.5 - lift, 6, 3.2), COCOA, 1.6, COCOA);
    }
  }

  // Two brass bells and the little hammer that rattles between them.
  function drawClockBells(ctx, shake) {
    kit.inkedLine(ctx, 0, -36, shake * 5, -47, 2.6, "#cfc4bb");
    kit.inked(ctx, () => kit.circle(ctx, shake * 5, -47, 3), "#efe6dc", 2, COCOA);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 11, -37);
      ctx.rotate(side * 0.5 + shake * 0.12);
      kit.toy(ctx, function () { ctx.arc(0, 0, 8, Math.PI, 0); ctx.closePath(); }, GOLD, 2.6, COCOA, function () {
        kit.box(ctx, 2, -9, 8, 10, kit.SHADOW);
        kit.box(ctx, -5, -6, 3, 4, "#fff3c0");
      });
      ctx.restore();
    }
  }

  function drawClockBody(ctx, dir) {
    kit.toy(ctx, () => kit.circle(ctx, 0, -22, 18), "#b34a3a", 3, COCOA, function () {
      kit.roundShadow(ctx, -5 * dir, -27, 19, 19);
      ctx.beginPath();
      ctx.arc(0, -22, 15.8, dir > 0 ? 3.4 : 5, dir > 0 ? 4.5 : 6.1);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#f0957a";
      ctx.stroke();
    });
    kit.inked(ctx, () => kit.circle(ctx, 0, -22, 13), "#fff6e4", 2, COCOA);
    for (let i = 0; i < 12; i += 1) {
      const angle = i * TAU / 12, long = i % 3 === 0 ? 3 : 1.6;
      const x = Math.cos(angle), y = Math.sin(angle);
      kit.line(ctx, x * 11.4, -22 + y * 11.4, x * (11.4 - long), -22 + y * (11.4 - long), 1.3, "#b98a6a");
    }
  }

  // The clock hands are its eyebrows. The grumpier it is, the steeper they get.
  function drawClockFace(ctx, mood, asleep, t) {
    const grump = mood === "rest" ? 1.5 : 3.6;
    if (asleep) {
      for (const x of [-4, 6]) {
        ctx.beginPath();
        ctx.arc(x, -23, 3, 0.2, Math.PI - 0.2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = COCOA;
        ctx.stroke();
      }
      const breath = 1.6 + Math.sin(t * 2) * 0.8;
      kit.inked(ctx, () => kit.circle(ctx, 1.5, -15, breath), BRICK, 1.4, COCOA);
      return;
    }
    kit.grumpyEye(ctx, -4, -22.5, 3.2, false);
    kit.grumpyEye(ctx, 6, -22.5, 3.2, false);
    kit.line(ctx, 1, -26, -8, -27 - grump, 2.4, COCOA);
    kit.line(ctx, 1, -26, 11, -27 - grump, 2.4, COCOA);
    kit.line(ctx, -2.5, -15, 5.5, mood === "rest" ? -15 : -16.5, 2.2, COCOA);
  }


  // ==========================================================
  //  7. THE LEVEL
  // ==========================================================

  // The next piece of ground starts higher (or lower, with a minus).
  // The empty gap(0) gives each side its own clean edge.
  function ledge(t, height) {
    t.gap(0);
    t.y -= height;
  }

  // A tall step box right before a ledge: hop on the box, then hop up.
  function boxStep(t, long) {
    t.wall(long - 90, 90, 85);
    ledge(t, 170);
  }

  // A big pile of yoga blocks with a secret room inside.
  // Four blocks tall and seven wide. Drill in from the top, spin out the side.
  function secretPile(t, at) {
    for (let c = 0; c < 7; c++) {
      for (let r = 0; r < 4; r++) {
        const isRoom = c >= 2 && c <= 4 && r < 2;
        if (!isRoom) t.boxes.push({ ...t.spot(at + c * 44, (r + 1) * 44), w: 44, h: 44, kind: "crate" });
      }
    }
    t.marble(at + 154, 36);
    t.coinRow(2, at + 110, 74);
    t.coinRow(1, at + 194, 74);
  }

  addLevel({
    id: "studio", world: "Studio Story", order: 3, name: "Morgan Street Studio", year: "2025",
    card: "We opened Morgan Street Studio, the first yoga nonprofit studio in Pilsen.",
    theme: "studio", music: "studio",
    build(t) {

      // ---------- good morning, studio ----------
      t.flat(560);
      t.sign(290, "25 classes\na month");
      t.coinRow(3, 410);

      t.flat(540);
      t.wall(150, 80, 60);
      t.coinArc(5, 90, 200, 70, 70);
      t.power(420, "bath");

      // the first shelves: climb to the top for a golden mat
      t.flat(500);
      t.platform(60, 85, 120);
      t.platform(230, 170, 120);
      t.platform(60, 255, 120);
      t.platform(230, 340, 130);
      t.coinRow(2, 100, 119);
      t.coinRow(2, 270, 204);
      t.coinRow(2, 100, 289);
      t.marble(295, 386);

      // ---------- meet Tictac ----------
      t.flat(640);
      t.sign(90, "It shakes, then dashes.\nJump over it!");
      t.baddie("tictac", 480, 110);
      t.coinArc(5, 390, 180, 80, 60);

      // ---------- up we go ----------
      t.flat(340);
      t.coinRow(4, 60);
      boxStep(t, 340);
      t.flat(360);
      t.coinRow(4, 60);
      t.pinata(250, 190);
      t.flat(580);                       // a floor under the shelves, so a slip is no big deal
      t.spring(545);                     // missed a shelf? The bolster bounces you up
      t.platform(50, 70, 120);
      t.platform(215, 150, 120);
      t.platform(380, 230, 130);
      t.coinRow(2, 90, 104);
      t.coinRow(2, 255, 184);
      t.coinRow(2, 425, 264);
      ledge(t, 250);

      // ---------- shhh, the gong ----------
      t.flat(800);
      t.lantern(80);
      t.sign(240, "Spin into the gong.\nShhh, nap time!");
      t.gadget("gong", 420);
      t.beetle(670, 70);
      t.coinRow(3, 540);
      t.up(280, 90);
      t.coinRow(6, 30);

      // ---------- the pile of blocks ----------
      t.flat(440);
      t.sign(110, "In the air,\npress Down to drill");
      t.power(310, "heavy");
      ledge(t, -176);
      t.flat(760);
      secretPile(t, 0);
      t.coinRow(5, 60, 210);
      t.coinRow(4, 420);
      t.cactus(660);
      t.coinArc(3, 610, 100, 60, 90);

      // ---------- shelves that move ----------
      t.gap(520);
      t.platform(50, 50, 120);
      t.mover(210, 105, 130, 0, 26, 3.6);
      t.platform(385, 155, 120);
      t.coinRow(2, 90, 84);
      t.coinRow(2, 425, 189);
      ledge(t, 170);
      t.flat(400);
      t.power(110, "breath");
      t.pinata(270, 200);

      // ---------- gong and clocks together ----------
      t.flat(900);
      t.gadget("gong", 90);
      t.baddie("tictac", 370, 110);
      t.moth(550, 205, 50);
      t.baddie("tictac", 730, 110);
      t.coinArc(5, 280, 180, 80, 60);
      t.coinArc(5, 640, 180, 80, 60);

      // ---------- growing: more classes, higher and higher ----------
      t.flat(340);
      t.lantern(80);
      boxStep(t, 340);
      t.flat(300);
      t.coinRow(5, 50);
      t.flat(420);                       // a floor and a bolster here too
      t.spring(385);
      t.platform(50, 75, 120);
      t.platform(190, 155, 110);
      t.coinRow(2, 90, 109);
      t.coinRow(2, 225, 189);
      ledge(t, 170);
      t.flat(350);
      t.coinRow(6, 30);
      boxStep(t, 350);

      // ---------- the top! ----------
      t.flat(650);
      t.sign(120, "240 classes\na month");
      t.spring(290);
      t.platform(340, 240, 130);
      t.platform(510, 325, 120);
      t.coinRow(2, 380, 274);
      t.marble(570, 372);
      t.power(480, "glide");
      t.gap(210);
      t.coinArc(6, -10, 230, 90);
      t.down(500, 180);
      t.coinRow(11, 30);
      t.flat(600);
      t.pinata(110, 190);
      t.goal(340);

      layFloor(t);
    }
  });
})();
