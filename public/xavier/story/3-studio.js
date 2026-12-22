// ============================================================
//  STUDIO STORY 3: Morgan Street Studio
//  A tall, bright, white yoga studio, and a very full class.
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
    const HIDDEN = "rgba(0, 0, 0, 0)";  // see-through: no grass grows indoors

  const colors = {
    ink: COCOA,
    sky: "#E9EEF1",
    skyStops: ["#D9E0E5", "#E9EEF1", "#F2F5F6", "#E9EEF1"],
    sun: "#ffffff", sunX: 0.7, sunY: 150, sunSize: 0,
    haze: "rgba(238, 244, 248, 0.1)",
    marks: "none",
    // the ground: gray floor paint on top, cool stone below
    cap: "#7F8893", capLight: "#DCE4EA", capDark: HIDDEN, trim: "#6B7480",
    groundTop: "#566180", groundMid: "#49536F", groundDeep: "#3D465F",
    buried: "#6D7998", plant: HIDDEN, flower: HIDDEN,
    stone: "#e2b27a", stoneLight: "#f6d6a4", stoneDark: "#bb8449", mortar: "#7d5236",
    plank: "#d9995a", clothA: CREAM, clothB: SAGE
  };


  // ==========================================================
  //  2. THE ROOM BEHIND YOU
  //  A tall white room with a curved roof. White trusses hold it
  //  up: they look like bows, with zig-zag bars inside.
  //
  //  This room is used twice! Here in the daytime, and again in
  //  4-graduation.js at night. So every painter gets c, a list of
  //  colors. Same room, other colors, other feeling.
  // ==========================================================

  const LOOP = 1600;                              // the pictures repeat after this
  const WALL_TOP = 100, WALL_FOOT = 262;          // the back wall on the screen
  const MIRROR_TOP = 160, MIRROR_FOOT = 253;
  const MIRRORS = [[40, 580], [840, 580]];        // where each mirror starts, and how wide it is
  const FAN_SPEED = 0.28;

  const DAY = {
    vault: "#D9E0E5", vaultDark: "#BFC9D1", vaultLight: "255, 255, 255",
    truss: "#FFFFFF", trussShade: "#A9B5C1",
    duct: ["#A3AFBA", "#FFFFFF", "#DCE3E9", "#AEB9C4", "#8E9BA8"], ductRing: "#F4F7F9", vent: "#6F7C8A",
    wall: ["#DCE4E9", "#ECF1F3", "#E3EAED"], wallShade: "#C6D0D8",
    tube: "#FFFFFF", tubeRim: "#B9C4CE", tubeGlow: "255, 255, 255",
    glass: ["#D5DFE5", "#E9F0F3", "#DDE6EA"], glassFloor: "#A7B1BA", glassEdge: "#5F6A77", barre: "#D9B78F",
    floor: "#A2ABB4", floorShine: "255, 255, 255",
    fan: "#363C49", fanGlow: "255, 252, 240", ink: "#30343F", air: "#D9E1E6"
  };

  // Like makeStrip, but the painter can use plain screen numbers.
  function strip(top, height, speed, below, paint) {
    return kit.makeStrip(top, height, speed, below, function (pen) {
      pen.translate(0, -top);
      paint(pen);
    });
  }

  function fillWith(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  // Colors that melt into each other from top to bottom.
  function melt(pen, top, bottom, list) {
    const made = pen.createLinearGradient(0, top, 0, bottom);
    list.forEach((color, i) => made.addColorStop(i / (list.length - 1), color));
    return made;
  }

  // ---------- the roof ----------

  // How high the bow is at this part of the truss. 0 is the left end, 1 is the right end.
  function bowY(y, tall, part) { return y - tall * (0.12 + 0.88 * (1 - Math.pow(2 * part - 1, 2))); }

  function traceBow(pen, left, wide, y, tall) {
    pen.moveTo(left, y);
    for (let i = 0; i <= 24; i++) pen.lineTo(left + wide * i / 24, bowY(y, tall, i / 24));
    pen.lineTo(left + wide, y);
  }

  // One truss: a straight bar, a curved bar, and zig-zag bars in between.
  function paintTruss(pen, left, wide, y, tall, thick, c) {
    const rooms = 8, bars = [];
    for (let k = 0; k < rooms; k++) {
      const x1 = left + wide * k / rooms, x2 = left + wide * (k + 1) / rooms;
      const up1 = bowY(y, tall, k / rooms), up2 = bowY(y, tall, (k + 1) / rooms);
      bars.push([x1, y, x1, up1]);
      bars.push(k % 2 ? [x1, up1, x2, y] : [x1, y, x2, up2]);
    }
    bars.push([left + wide, y, left + wide, bowY(y, tall, 1)]);
    for (const [shift, color] of [[thick * 0.32, c.trussShade], [0, c.truss]]) {     // the shady edge first
      pen.strokeStyle = color;
      pen.lineWidth = thick * 0.62;
      pen.beginPath();
      for (const [x1, y1, x2, y2] of bars) { pen.moveTo(x1 + shift, y1 + shift); pen.lineTo(x2 + shift, y2 + shift); }
      pen.stroke();
      pen.lineWidth = thick;
      pen.beginPath();
      for (let i = 0; i <= 24; i++) pen[i ? "lineTo" : "moveTo"](left + wide * i / 24 + shift * 0.4, bowY(y, tall, i / 24) + shift);
      pen.stroke();
      kit.box(pen, left, y - thick / 2 + shift, wide, thick * 1.1, color);
    }
  }

  // The curved ceiling, and the trusses farther down the room. Those are paler, so the big ones stand out.
  function paintRoof(pen, c) {
    kit.box(pen, 0, -80, LOOP + 4, 200, c.vaultDark);
    for (let i = -1; i < 4; i++) {
      const left = i * LOOP / 3, wide = LOOP / 3;
      fillWith(pen, c.vault, () => traceBow(pen, left, wide, 112, 118));
      fillWith(pen, kit.lighter(c.vault, 0.3), () => traceBow(pen, left + 50, wide - 100, 112, 78));
      kit.glow(pen, left + wide / 2, 74, 170, c.vaultLight, 0.75);
      paintTruss(pen, left + 2, wide - 4, 92, 88, 5, { truss: kit.mix(c.truss, c.vault, 0.3), trussShade: kit.mix(c.trussShade, c.vault, 0.55) });
    }
  }

  // ---------- the wall ----------

  // seen(pen, left, wide) paints who you can see in the mirror.
  function paintWall(pen, c, seen) {
    pen.fillStyle = melt(pen, WALL_TOP, WALL_FOOT, c.wall);
    pen.fillRect(0, WALL_TOP, LOOP + 4, WALL_FOOT - WALL_TOP);
    for (let x = 100; x < LOOP; x += 200) kit.glow(pen, x, 146, 96, c.tubeGlow, 0.8);
    for (const [left, wide] of MIRRORS) {
      paintMirror(pen, left, wide, c, seen);
      for (const part of [0.16, 0.5, 0.84]) paintTube(pen, left + wide * part, 146, 78, c);
    }
    for (const x of [730, 1530]) paintWallCorner(pen, x, c);
    kit.box(pen, 0, WALL_FOOT - 6, LOOP + 4, 6, kit.lighter(c.wall[2], 0.5));
    paintRoomFloor(pen, c);
    paintDuct(pen, 101, 31, c);
  }

  // A short white light tube on the wall.
  function paintTube(pen, x, y, long, c) {
    kit.glow(pen, x, y, long * 0.8, c.tubeGlow, 0.9);
    kit.box(pen, x - long / 2 + 3, y - 6, long - 6, 4, c.tubeRim);
    kit.box(pen, x - long / 2, y - 3, long, 6, c.tube);
  }

  // The wall between two mirrors: a doorway, the little black X and a box that blows cool air.
  function paintWallCorner(pen, x, c) {
    kit.box(pen, x + 26, 172, 50, WALL_FOOT - 172, c.wallShade);
    kit.box(pen, x + 31, 177, 40, WALL_FOOT - 177, kit.lighter(c.wall[1], 0.6));
    kit.box(pen, x + 31, 236, 40, WALL_FOOT - 236, c.floor);
    paintSmallX(pen, x - 48, 186, 30, c.ink);
    kit.box(pen, x - 30, 134, 58, 30, kit.lighter(c.wall[2], 0.4));
    kit.box(pen, x - 24, 139, 46, 20, c.vent);
    for (let i = 0; i < 4; i++) kit.box(pen, x - 24, 142 + i * 5, 46, 2, c.wallShade);
  }

  // LSP's shape, small and black, on the wall.
  function paintSmallX(pen, x, y, tall, color) {
    const s = tall / 100;
    fillWith(pen, color, () => kit.polygon(pen, [-53, -50, -14, -50, -5, -35, 0, -44, 5, -35, 14, -50, 53, -50, 30, -13, 35, 0, 30, 13, 50, 50,
      12, 50, 0, 32, -12, 50, -50, 50, -30, 13, -35, 0, -30, -13].map((n, i) => (i % 2 ? y : x) + n * s)));
    fillWith(pen, "#FFF9E8", () => kit.circle(pen, x, y, 15 * s));
  }

  // A long mirror. You see the room again: light, ceiling, floor and everybody in it.
  function paintMirror(pen, left, wide, c, seen) {
    const tall = MIRROR_FOOT - MIRROR_TOP;
    pen.save();
    pen.beginPath();
    pen.rect(left, MIRROR_TOP, wide, tall);
    pen.clip();
    pen.fillStyle = melt(pen, MIRROR_TOP, MIRROR_FOOT, c.glass);
    pen.fillRect(left, MIRROR_TOP, wide, tall);
    for (let i = 0; i < 6; i++) kit.box(pen, left + 30 + i * wide / 6, MIRROR_TOP + 13, 44, 3.4, c.tube);
    kit.box(pen, left + wide * 0.62, MIRROR_TOP + 26, 40, 60, kit.lighter(c.glass[1], 0.5));
    kit.box(pen, left, MIRROR_TOP + 38, wide, 2.6, c.barre);                    // the wooden bar on the other side
    kit.box(pen, left, MIRROR_TOP + 66, wide, 30, c.glassFloor);
    seen(pen, left, wide);
    pen.fillStyle = "rgba(255, 255, 255, 0.2)";
    for (let i = 0; i < 4; i++) {
      const x = left + wide * (i * 0.27 + 0.06);
      pen.beginPath();
      kit.polygon(pen, [x + 34, MIRROR_TOP, x + 62, MIRROR_TOP, x + 14, MIRROR_FOOT, x - 14, MIRROR_FOOT]);
      pen.fill();
    }
    pen.restore();
    kit.box(pen, left - 2, MIRROR_TOP - 3, wide + 4, 4, c.glassEdge);
    for (let x = left + wide / 4; x < left + wide - 9; x += wide / 4) kit.box(pen, x, MIRROR_TOP, 1.4, tall, c.wallShade);
  }

  // The fat silver air duct, made of rings.
  function paintDuct(pen, top, fat, c) {
    pen.fillStyle = melt(pen, top, top + fat, c.duct);
    pen.fillRect(0, top, LOOP + 4, fat);
    for (let i = 0; i < 16; i++) {
      kit.box(pen, i * 100 + 8, top - 1.5, 5, fat + 3, c.ductRing);
      kit.box(pen, i * 100 + 13, top, 1.6, fat, c.duct[4]);
      if (i % 4 !== 2) continue;                                               // a vent where the air comes out
      kit.box(pen, i * 100 + 34, top + fat - 13, 44, 8, c.vent);
      for (let k = 0; k < 6; k++) kit.box(pen, i * 100 + 37 + k * 7, top + fat - 12, 3.6, 6, c.duct[2]);
    }
    kit.box(pen, 0, top + fat, LOOP + 4, 5, c.wallShade);
  }

  // Gray paint, a bit shiny. The lights lie on it as long pale stripes.
  function paintRoomFloor(pen, c) {
    kit.box(pen, 0, WALL_FOOT, LOOP + 4, 90, c.floor);
    kit.box(pen, 0, WALL_FOOT, LOOP + 4, 2.4, kit.darker(c.floor, 0.18));
    pen.fillStyle = melt(pen, WALL_FOOT, 342, ["rgba(" + c.floorShine + ", 0.26)", "rgba(" + c.floorShine + ", 0)"]);
    for (let i = 0; i < 8; i++) {
      pen.beginPath();
      kit.polygon(pen, [i * 200 + 64, WALL_FOOT + 3, i * 200 + 136, WALL_FOOT + 3, i * 200 + 152, 352, i * 200 + 48, 352]);
      pen.fill();
    }
  }

  // ---------- the ceiling fans ----------
  // A black stem, slow blades, and a round light that glows like a ring.

  function drawFans(ctx, view, t, c) {
    const y = 72 + kit.layerY(view, FAN_SPEED);
    kit.eachTile(view, FAN_SPEED, 330, function (i, x) {
      const fx = x + 170, fy = y + (i % 2 ? 0 : 14);
      if (fx < -60 || fx > view.w + 60) return;
      kit.box(ctx, fx - 1.8, -60, 3.6, fy + 50, c.fan);
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {                                            // blades that turn: seen from the side
        const turn = t * 2.4 + i + k * TAU / 3;
        ctx.moveTo(fx, fy - 9);
        ctx.lineTo(fx + Math.cos(turn) * 48, fy - 9 + Math.sin(turn) * 5);
      }
      ctx.lineWidth = 5;
      ctx.strokeStyle = c.fan;
      ctx.stroke();
      kit.glow(ctx, fx, fy + 10, 74, c.fanGlow, 0.9);
      fillWith(ctx, c.fan, () => kit.oval(ctx, fx, fy, 27, 10));
      fillWith(ctx, "#FFFDF2", () => kit.oval(ctx, fx, fy + 3, 23, 6.6));
      fillWith(ctx, c.air, () => kit.oval(ctx, fx, fy + 3, 11, 2.8));
    });
  }

  // Hand the room to 4-graduation.js too.
  window.MorganRoom = {
    MIRRORS, MIRROR_TOP, MIRROR_FOOT, WALL_FOOT, strip, paintRoof, paintTruss, paintWall, paintSmallX, paintTube, drawFans
  };


  // ---------- class time! ----------

  const SITTING = ["sit", "breathe", "sit", "reach", "sway"];

  // The people in the mirror. Two rows, and very pale.
  function paintClassInMirror(pen, left, wide) {
    const look = { style: "yoga", air: DAY.air, poses: SITTING };
    People.paintRow(pen, Object.assign({ from: left + 8, to: left + wide, y: 238, every: 25, size: 0.42, howMuchAir: 0.6, seed: 4 }, look));
    People.paintRow(pen, Object.assign({ from: left + 20, to: left + wide, y: 249, every: 34, size: 0.5, howMuchAir: 0.52, seed: 7 }, look));
  }

  function paintClassroom(pen) {
    paintWall(pen, DAY, paintClassInMirror);
    const look = { from: 24, to: 1578, style: "yoga", air: DAY.air, mats: true };
    People.paintRow(pen, Object.assign({ y: 274, every: 37, size: 0.52, howMuchAir: 0.46, seed: 2, poses: SITTING }, look));
  }

  // Closest to you: the biggest truss, and the front rows with all their things.
  function paintFrontRows(pen) {
    for (const left of [0, 800]) paintTruss(pen, left, 802, 58, 128, 11, DAY);
    const colors = ["#3FB6AE", "#5B6472", "#8A6BB8", "#5B6472", "#EE8B4A", "#6B7583", "#3FB6AE", "#7A8592"];
    for (let i = 0; i < 16; i++) kit.wrapped(i * 100 + 50, 60, x => paintBigMat(pen, x, 296, veil(colors[i % 8])));
    for (let i = 0; i < 16; i++) paintMatThings(pen, i * 100 + 88, 297, i);
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 3) continue;
      People.draw(pen, People.make(60 + i, "yoga"), kit.pick(SITTING, i, 331), i * 100 + 42, 296, i, { size: 0.68, air: DAY.air, howMuchAir: 0.34, flip: i % 3 === 0 });
    }
  }

  // Things in the back look paler.
  function veil(color) { return kit.mix(color, DAY.air, 0.36); }

  // Mats lie edge to edge.
  function paintBigMat(pen, x, y, color) {
    fillWith(pen, color, () => kit.polygon(pen, [x - 40, y - 8, x + 46, y - 8, x + 54, y + 9, x - 48, y + 9]));
    kit.box(pen, x - 48, y + 8, 102, 3, kit.darker(color, 0.2));
    kit.box(pen, x - 40, y - 8, 86, 1.6, kit.lighter(color, 0.4));
  }

  // Everybody brings something: a bottle, two blocks, a notebook or a bag.
  function paintMatThings(pen, x, y, number) {
    const kind = number % 4;
    if (kind === 0 || kind === 2) paintBottle(pen, x, y + 5, veil(kit.pick(["#2FA39B", "#F0B93C", "#E86F4A", "#F4F6F7"], number, 341)));
    if (kind === 1) {
      kit.box(pen, x - 13, y - 5, 24, 10, veil("#C08B58"));
      kit.box(pen, x - 10, y - 14, 20, 9, veil("#8A6BB8"));
      kit.box(pen, x - 13, y - 5, 24, 2, veil("#E0B384"));
    }
    if (kind === 2) {
      fillWith(pen, "#FFFFFF", () => kit.polygon(pen, [x + 8, y - 1, x + 27, y - 1, x + 31, y + 6, x + 10, y + 6]));
      kit.line(pen, x + 14, y + 4, x + 25, y + 1, 1.4, veil("#E4572E"));
    }
    if (kind === 3) paintBag(pen, x - 40, y + 6, veil(kit.pick(["#3B414E", "#A4475E", "#4D6A9A"], number, 342)));
  }

  function paintBottle(pen, x, foot, color) {
    fillWith(pen, color, () => kit.roundBox(pen, x - 5, foot - 24, 10, 24, 3));
    kit.box(pen, x - 3.4, foot - 30, 6.8, 7, veil("#3B414E"));
    kit.box(pen, x - 3.4, foot - 21, 2, 17, "rgba(255, 255, 255, 0.55)");
  }

  function paintBag(pen, x, foot, color) {
    pen.beginPath();
    pen.arc(x, foot - 27, 11, Math.PI, 0);
    pen.lineWidth = 3;
    pen.strokeStyle = color;
    pen.stroke();
    fillWith(pen, color, () => kit.roundBox(pen, x - 23, foot - 28, 46, 28, 8));
    kit.box(pen, x - 23, foot - 17, 46, 2, kit.lighter(color, 0.3));
  }

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 4, 0, null, function () {}),          // no sky in here
      far: strip(-76, 188, 0.09, DAY.vault, pen => paintRoof(pen, DAY)),
      middle: strip(98, 250, 0.2, DAY.floor, paintClassroom),
      near: strip(-84, 396, 0.42, null, paintFrontRows)
    };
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

  // A soft stripe of light slides over each mirror as you run by.
  function drawShimmer(ctx, view, t) {
    const y = MIRROR_TOP + kit.layerY(view, 0.2), tall = MIRROR_FOOT - MIRROR_TOP;
    kit.eachTile(view, 0.2, 800, function (i, x) {
      const left = x + MIRRORS[0][0], wide = MIRRORS[0][1];
      if (left > view.w || left + wide < 0) return;
      const slide = left + (t * 40 + view.x * 0.25 + i * 90) % (wide + 160) - 80;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, y, wide, tall);
      ctx.clip();
      fillWith(ctx, "rgba(255, 255, 255, 0.4)", () => kit.polygon(ctx, [slide, y, slide + 34, y, slide - 10, y + tall, slide - 44, y + tall]));
      ctx.restore();
    });
  }

  const live = {
    back(ctx, view, t) { drawShimmer(ctx, view, t); drawFans(ctx, view, t, DAY); }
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
  //  4. THE FLOOR: gray paint with tape marks
  //  It is a gadget that only draws. layFloor() puts one on
  //  every 200 pixels of ground, so you never have to.
  // ==========================================================

  const TAPE = ["#3FB6AE", "#F4F6F7", "#EE8B4A"];

  GADGETS.studioFloor = {
    layer: "front",
    update() {},
    draw(ctx, g) {
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "butt";
      drawPaintedFloor(ctx, g.line);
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

  // Thick gray floor paint with a shiny edge. Long scuffs show where people practiced.
  function drawPaintedFloor(ctx, line) {
    for (const [drop, width, color] of [[14.5, 26, "#7F8893"], [3.2, 3.6, "#E6EDF2"], [25, 5, "#646D7A"], [28.6, 2.6, COCOA]]) {
      traceFloor(ctx, line, drop);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    line.forEach((spot, i) => {
      if (i % 5 === 2) kit.box(ctx, spot.x - 14, spot.y + 9 + (i % 3) * 3, 22, 1.8, "#949DA8");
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
      const edge = other => !other || other.kind === "gap" ? 1.5 : 0;       // leave the cliff outline alone
      const start = piece.x0 + edge(t.pieces[number - 1]), end = piece.x1 - edge(t.pieces[number + 1]);
      for (let x = piece.x0; x < piece.x1; x += 200) {
        const from = Math.max(start, x), to = Math.min(end, x + 200);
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
