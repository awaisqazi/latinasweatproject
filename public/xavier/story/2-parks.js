// ============================================================
//  PARKS AND SCHOOLYARDS  (Studio Story, part 2)
//  A bright recess day: kites, swings, big hills and big jumps.
//
//  In this file, from top to bottom:
//    1. the world      (sky, bungalows, field house, playground)
//    2. the skins      (balance beam, see-saw, milk crate, mats, bell)
//    3. the baddie     "rebote", a tin kickball that got away
//    4. the gadgets    "matCart" and "hopscotch"
//    5. the level
// ============================================================

(function () {

  const kit = Art.kit;
  const { TAU, INK, SHADOW, SHINE, hash, pick, begin, darker, lighter, roundBox, circle, oval, polygon, star,
          inked, toy, roundShadow, box, line, inkedLine, rivet, wrapped, hillY, paintHill } = kit;

  const PINK = "#E86A92", BLUSH = "#FBD9E0", BUTTER = "#F7E3A1", LEAF = "#6FBF73", PINE = "#3B7A57", NAVY = "#27324A";


  // ==========================================================
  //  1. THE WORLD
  // ==========================================================

  const STRIP = 1600;       // every background picture repeats after this many pixels
  const NEAR_TOP = 130;     // where the playground picture sits on the screen
  const NEAR_SPEED = 0.42;
  const LAWN = 238;         // where the grass starts inside the playground picture
  const SWINGS = [250, 1090];
  const DOMES = [640, 1450];

  const colors = {
    ink: "#1f2740",
    sky: "#fbd0da", skyStops: ["#f8b9ca", BLUSH, "#fdeecb", BUTTER],
    sun: "#fffdf0", sunX: 0.32, sunY: 112, sunSize: 42,
    haze: "rgba(255, 246, 224, 0.12)",
    // springy pink rubber on top, green earth below
    marks: "seams",
    cap: PINK, capLight: BLUSH, capDark: "#c14b75", trim: "#dc5c86",
    groundTop: PINE, groundMid: "#336a55", groundDeep: "#2b4d50",
    buried: "#4d9169", plant: "#4f9f63", flower: BUTTER,
    stone: "#e6ab88", stoneLight: "#f6d3ac", stoneDark: "#c98f78", mortar: "#8a5560",
    plank: "#e0a35c", clothA: "#fff6e2", clothB: PINK
  };

  function paintClouds(pen) {
    for (let i = 0; i < 7; i++) {
      const y = 46 + hash(i, 301) * 130;
      const size = 16 + hash(i, 302) * 14;
      wrapped(i * STRIP / 7 + hash(i, 303) * 80, size * 5, function (x) {
        pen.fillStyle = "rgba(255, 253, 244, 0.8)";
        pen.beginPath();
        roundBox(pen, x - size * 3, y, size * 6, size, size / 2);
        roundBox(pen, x - size * 1.9, y - size * 0.8, size * 3.2, size * 1.4, size * 0.7);
        circle(pen, x + size * 0.2, y - size * 0.8, size * 0.9);
        pen.fill();
      });
    }
  }

  // Far away: a long row of brick bungalows with trees behind them.
  function paintBungalows(pen) {
    for (let i = 0; i < 26; i++) {
      const size = 20 + hash(i, 311) * 12;
      wrapped(i * STRIP / 26 + hash(i, 312) * 30, 60, function (x) {
        pen.fillStyle = "#cbe2b6";
        pen.beginPath();
        circle(pen, x, 88 - size * 0.7, size);
        circle(pen, x + size * 0.8, 94 - size * 0.3, size * 0.75);
        pen.fill();
      });
    }
    const howMany = 17;
    for (let i = 0; i < howMany; i++) {
      wrapped(i * STRIP / howMany + 44, 70, function (x) { paintBungalow(pen, x, 128, i); });
    }
    box(pen, 0, 124, STRIP + 4, 130, "#d3e6b5");
    box(pen, 0, 124, STRIP + 4, 3, "#e4f0cb");
  }

  function paintBungalow(pen, x, base, seed) {
    const wall = pick(["#efcfbd", "#f0d8bc", "#e8c5ba", "#ecd2c4"], seed, 313);
    const roof = pick(["#cfa9a6", "#b9c3a4", "#c9b39f"], seed, 314);
    const glass = "#fff6da";
    const left = x - 36;
    box(pen, left + 50, base - 62, 7, 18, darker(roof, 0.08));
    box(pen, left, base - 34, 72, 40, wall);
    box(pen, left + 54, base - 34, 18, 40, darker(wall, 0.07));
    pen.fillStyle = roof;
    pen.beginPath();
    polygon(pen, [left - 6, base - 33, left + 14, base - 56, left + 58, base - 56, left + 78, base - 33]);
    polygon(pen, [x - 15, base - 48, x, base - 66, x + 15, base - 48]);
    pen.fill();
    box(pen, x - 6, base - 55, 12, 7, glass);
    // three front windows in a row, then a door with two steps
    for (let k = 0; k < 3; k++) box(pen, left + 7 + k * 11, base - 25, 8, 13, glass);
    box(pen, left + 47, base - 24, 11, 22, darker(roof, 0.12));
    box(pen, left + 44, base - 6, 17, 4, lighter(wall, 0.4));
  }

  // The park: rolling lawn, a field house and shady trees.
  function paintPark(pen) {
    for (let i = 0; i < 13; i++) {
      const x = i * STRIP / 13 + hash(i, 321) * 40;
      if (Math.abs(x - 470) < 170 || Math.abs(x - 1230) < 90) continue;    // room for the buildings
      wrapped(x, 90, function (px) {
        paintShadeTree(pen, px, hillY(px, 128, 22, 1.2) + 12, 24 + hash(i, 322) * 10, pick(["#9ccf9b", "#a7d5a2", "#94c898"], i, 323), "#b9a088");
      });
    }
    paintFieldHouse(pen, 470, hillY(470, 128, 22, 1.2) + 14);
    paintPicnicShelter(pen, 1230, hillY(1230, 128, 22, 1.2) + 12);
    paintHill(pen, 128, 22, 1.2, 330, "#b4dca6");
    paintHill(pen, 158, 18, 2.6, 330, "#a8d59e");
    paintHill(pen, 192, 16, 4.1, 330, "#9ccc96");
  }

  // A big old tree made of round puffs, lit from the upper left.
  function paintShadeTree(pen, x, base, size, leaf, trunk) {
    pen.fillStyle = trunk;
    pen.beginPath();
    polygon(pen, [x - size * 0.2, base, x - size * 0.13, base - size * 2, x + size * 0.13, base - size * 2, x + size * 0.24, base]);
    pen.fill();
    const puffs = [[-0.85, -2.1, 0.8], [0.85, -2.05, 0.85], [-0.4, -2.9, 0.9], [0.5, -2.85, 0.85], [0, -2.2, 0.95]];
    pen.fillStyle = darker(leaf, 0.12);
    pen.beginPath();
    for (const p of puffs) circle(pen, x + p[0] * size + size * 0.1, base + p[1] * size + size * 0.12, p[2] * size);
    pen.fill();
    pen.fillStyle = leaf;
    pen.beginPath();
    for (const p of puffs) circle(pen, x + p[0] * size - size * 0.06, base + p[1] * size - size * 0.04, p[2] * size * 0.88);
    pen.fill();
    pen.fillStyle = lighter(leaf, 0.18);
    pen.beginPath();
    circle(pen, x - size * 0.6, base - size * 3.1, size * 0.36);
    circle(pen, x - size * 1.05, base - size * 2.35, size * 0.28);
    pen.fill();
  }

  function paintFieldHouse(pen, x, base) {
    const wall = "#eabfaa", roof = "#93bda0", trim = "#fdf0d6", glass = "#fff4cc";
    // two long wings
    box(pen, x - 130, base - 50, 260, 90, wall);
    box(pen, x + 96, base - 50, 34, 90, darker(wall, 0.08));
    pen.fillStyle = roof;
    pen.beginPath();
    polygon(pen, [x - 140, base - 49, x - 114, base - 76, x + 114, base - 76, x + 140, base - 49]);
    pen.fill();
    box(pen, x - 130, base - 49, 260, 4, trim);
    for (const wx of [-118, -96, -74, 62, 84, 106]) kit.paintWindow(pen, x + wx, base - 38, 12, 22, glass, trim);
    // the tall hall in the middle, with a round window and a wide door
    box(pen, x - 44, base - 70, 88, 110, lighter(wall, 0.12));
    box(pen, x + 26, base - 70, 18, 110, darker(wall, 0.04));
    box(pen, x - 7, base - 130, 14, 26, trim);
    pen.fillStyle = darker(roof, 0.08);
    pen.beginPath();
    polygon(pen, [x - 54, base - 69, x, base - 112, x + 54, base - 69]);
    polygon(pen, [x - 12, base - 128, x, base - 144, x + 12, base - 128]);
    pen.fill();
    pen.fillStyle = glass;
    pen.beginPath();
    circle(pen, x, base - 84, 8);
    roundBox(pen, x - 17, base - 42, 34, 60, 15);
    pen.fill();
    box(pen, x - 1, base - 42, 2, 50, darker(wall, 0.2));
  }

  function paintPicnicShelter(pen, x, base) {
    for (const px of [-50, -18, 16, 48]) box(pen, x + px, base - 44, 5, 60, "#c9ad92");
    box(pen, x - 30, base - 16, 60, 4, "#c9ad92");
    pen.fillStyle = "#e5a3b0";
    pen.beginPath();
    polygon(pen, [x - 66, base - 42, x - 40, base - 70, x + 40, base - 70, x + 66, base - 42]);
    pen.fill();
    box(pen, x - 40, base - 70, 80, 3, "#f5cdd3");
  }

  // Close by: the schoolyard. Fence first, then the things to climb on.
  function paintSchoolyard(pen) {
    for (const tree of [[60, 52, 1], [450, 46, 2], [860, 56, 3], [1300, 48, 4]]) {
      wrapped(tree[0], 130, function (x) {
        paintShadeTree(pen, x, LAWN + 6, tree[1], tree[2] % 2 ? "#86c68c" : "#90cc93", "#a88f77");
      });
    }
    paintChainFence(pen);
    for (const x of DOMES) wrapped(x, 80, function (px) { paintClimbingDome(pen, px, LAWN + 4); });
    for (const x of SWINGS) paintSwingFrame(pen, x, LAWN + 4);
    box(pen, 0, LAWN, STRIP + 4, 180, "#88c890");
    box(pen, 0, LAWN, STRIP + 4, 3, "#a5d9a6");
  }

  function paintChainFence(pen) {
    const tall = 58;
    pen.lineWidth = 1;
    pen.strokeStyle = "rgba(255, 255, 250, 0.34)";
    pen.beginPath();
    for (let x = -60; x <= STRIP + 60; x += 10) {
      pen.moveTo(x, LAWN - tall);
      pen.lineTo(x + tall, LAWN);
      pen.moveTo(x + tall, LAWN - tall);
      pen.lineTo(x, LAWN);
    }
    pen.stroke();
    for (let x = 0; x <= STRIP; x += 100) box(pen, x - 1.5, LAWN - tall - 5, 3, tall + 5, "#d3e6da");
    box(pen, 0, LAWN - tall - 2, STRIP + 4, 3, "#dcebe0");
  }

  function paintClimbingDome(pen, x, base) {
    const r = 60, bar = "#eeb0bd";
    const spot = function (ring, step) {               // a joint on the dome. ring 0 = ground, 3 = top
      const high = [0, 0.5, 0.85, 1][ring];
      const wide = Math.sqrt(1 - high * high);
      return [x + Math.cos(Math.PI * step) * r * wide, base - high * r];
    };
    pen.lineWidth = 3;
    pen.strokeStyle = bar;
    pen.beginPath();
    for (let ring = 0; ring < 3; ring++) {
      const steps = 5 - ring;
      for (let i = 0; i < steps; i++) {
        const here = spot(ring, i / (steps - 1 || 1));
        const next = spot(ring, Math.min(1, (i + 1) / (steps - 1 || 1)));
        pen.moveTo(here[0], here[1]);
        pen.lineTo(next[0], next[1]);
        for (const lean of [i - 1, i]) {               // two bars up to the next ring
          const up = spot(ring + 1, Math.max(0, Math.min(1, lean / (steps - 2 || 1))));
          pen.moveTo(here[0], here[1]);
          pen.lineTo(up[0], up[1]);
        }
      }
    }
    pen.stroke();
  }

  function paintSwingFrame(pen, x, base) {
    pen.lineWidth = 4.5;
    pen.strokeStyle = "#f3dc9c";
    pen.beginPath();
    for (const end of [-66, 66]) {
      pen.moveTo(x + end - 14, base);
      pen.lineTo(x + end, base - 98);
      pen.lineTo(x + end + 14, base);
    }
    pen.moveTo(x - 72, base - 98);
    pen.lineTo(x + 72, base - 98);
    pen.stroke();
  }

  // The seats really swing, so they are drawn fresh every frame.
  function drawSwingSeats(ctx, view, t) {
    const barY = NEAR_TOP + kit.layerY(view, NEAR_SPEED) + LAWN - 94;
    kit.eachTile(view, NEAR_SPEED, STRIP, function (tile, left) {
      SWINGS.forEach(function (swingX, n) {
        const x = left + swingX;
        if (x < -120 || x > view.w + 120) return;
        for (let k = 0; k < 2; k++) {
          ctx.save();
          ctx.translate(x - 30 + k * 60, barY);
          ctx.rotate(Math.sin(t * 1.9 + k * 1.7 + n) * 0.42);
          box(ctx, -10, 0, 1.6, 66, "#f8edcf");
          box(ctx, 8.4, 0, 1.6, 66, "#f8edcf");
          box(ctx, -13, 65, 26, 5, k ? "#e9899f" : "#6fae9a");
          ctx.restore();
        }
      });
    });
  }

  // Six-sided paper kites with fringe and a long ribbon tail.
  const KITES = [["#ee8ea6", "#fdf0cf", "#8cc9a0"], ["#f2c86f", "#ee9db0", "#fff7e4"], ["#8fbfc9", "#fbe3a6", "#ec8fa4"]];

  function drawKites(ctx, view, t) {
    const speed = 0.14;
    const slide = kit.layerY(view, speed);
    kit.eachTile(view, speed, 340, function (i, x) {
      const px = x + hash(i, 331) * 220 + Math.sin(t * 0.6 + i * 2) * 12;
      const py = 78 + hash(i, 332) * 84 + Math.sin(t * 1.1 + i * 1.4) * 8 + slide;
      const paint = pick(KITES, i, 333);
      const size = 19 + hash(i, 334) * 8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + 30, py + 130, px + 96, 330 + slide);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = "rgba(255, 255, 248, 0.75)";
      ctx.stroke();
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.25 + Math.sin(t * 1.2 + i) * 0.12);
      drawKiteTail(ctx, size, paint, t + i);
      for (let k = 0; k < 6; k++) {                    // six paper wedges
        const a = k * TAU / 6, b = (k + 1) * TAU / 6;
        ctx.beginPath();
        polygon(ctx, [0, 0, Math.cos(a) * size, Math.sin(a) * size, Math.cos(b) * size, Math.sin(b) * size]);
        ctx.fillStyle = paint[k % 2];
        ctx.fill();
      }
      ctx.beginPath();
      star(ctx, 0, 0, 6, size * 0.55, size * 0.28, 0);
      ctx.fillStyle = paint[2];
      ctx.fill();
      ctx.restore();
    });
  }

  function drawKiteTail(ctx, size, paint, t) {
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(s * size * 0.4, size * 0.7);
      for (let k = 1; k <= 7; k++) ctx.lineTo(s * size * 0.3 + Math.sin(t * 4 + k * 0.8 + s) * k, size * 0.7 + k * 8);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = s < 0 ? paint[0] : paint[2];
      ctx.stroke();
    }
  }

  function buildLayers() {
    return {
      clouds: kit.makeStrip(0, 240, 0.03, null, paintClouds),
      far: kit.makeStrip(186, 250, 0.09, "#d3e6b5", paintBungalows),
      middle: kit.makeStrip(196, 330, 0.2, "#9ccc96", paintPark),
      near: kit.makeStrip(NEAR_TOP, 410, NEAR_SPEED, "#88c890", paintSchoolyard)
    };
  }


  // ==========================================================
  //  2. THE SKINS: this world's own look for everyday things
  // ==========================================================

  // A balance beam. The moving kind hangs from two little pulley wheels.
  function drawBeam(ctx, p, theme, t) {
    if (p.isCart) return;                              // the mat cart draws itself
    const w = Math.max(30, p.w || 100);
    const wood = p.moving ? "#f2c14e" : "#e0a35c";
    begin(ctx, p.x, p.y);
    for (const x of [16, w - 16]) {
      if (p.moving) drawPulley(ctx, x, 19, (t || 0) * 3);
      else {
        inkedLine(ctx, x, 12, x - 7, 25, 3.4, "#7fb7a4");
        inkedLine(ctx, x, 12, x + 7, 25, 3.4, "#7fb7a4");
      }
    }
    toy(ctx, function () { roundBox(ctx, 0, 0, w, 14, 5); }, wood, 3, INK, function () {
      box(ctx, 0, 9, w, 6, SHADOW);
      box(ctx, 0, 1, w, 2.6, lighter(wood, 0.55));
      for (let x = 30; x < w - 30; x += 34) box(ctx, x, 6, 16, 1.4, darker(wood, 0.25));
      // soft pink grips on both ends
      box(ctx, 0, 0, 14, 14, PINK);
      box(ctx, w - 14, 0, 14, 14, darker(PINK, 0.15));
      box(ctx, 0, 1, 14, 2.6, BLUSH);
    });
    ctx.restore();
  }

  function drawPulley(ctx, x, y, turn) {
    inked(ctx, function () { circle(ctx, x, y, 7); }, "#cfd9e6", 2.6);
    line(ctx, x - Math.cos(turn) * 4, y - Math.sin(turn) * 4, x + Math.cos(turn) * 4, y + Math.sin(turn) * 4, 2.2, NAVY);
  }

  // One end of a see-saw. Land on the pink seat and it throws you up.
  function drawSeeSaw(ctx, s, t) {
    const press = Math.max(0, Math.min(1, Number(s.squash) || 0));
    const seatY = -24 + press * 15;
    const farY = -8 - press * 15;
    begin(ctx, s.x, s.y);
    // half a tire under the seat: that is where the bounce comes from
    toy(ctx, function () { ctx.moveTo(-17, 0); ctx.arc(0, 0, 17, Math.PI, TAU); ctx.closePath(); }, "#4a5672", 3, INK, function () {
      ctx.beginPath();
      circle(ctx, 0, 0, 8);
      ctx.fillStyle = "#2b3350";
      ctx.fill();
      box(ctx, -12, -13, 9, 3, "rgba(255, 255, 255, 0.35)");
    });
    // the stand in the middle, then the long plank
    inked(ctx, function () { polygon(ctx, [44, 0, 55, -19, 66, 0]); }, "#7fb7a4", 3);
    inkedLine(ctx, -24, seatY + 4, 106, farY, 7, "#f2c14e");
    line(ctx, -22, seatY + 2.4, 104, farY - 1.8, 1.8, "#fff0b8");
    inked(ctx, function () { circle(ctx, 55, (seatY + farY) / 2 + 1, 4); }, "#fff6e2", 2.4);
    // handle and seat
    inkedLine(ctx, 27, seatY + 1, 27, seatY - 15, 3, "#cfd9e6");
    toy(ctx, function () { roundBox(ctx, -30, seatY - 3, 50, 10, 5); }, PINK, 3, INK, function () {
      box(ctx, -30, seatY + 3, 50, 5, SHADOW);
      box(ctx, -28, seatY - 2, 46, 2.4, BLUSH);
    });
    ctx.restore();
  }

  // A plastic milk crate with a grid of holes.
  const CRATE_COLORS = ["#4f9fd8", "#f2904e", "#f2c14e", "#57b894"];

  function drawMilkCrate(ctx, b, theme) {
    const w = b.w || 44, h = b.h || 44;
    const paint = pick(CRATE_COLORS, Math.round((b.x || 0) / 44) + Math.round((b.y || 0) / 44) * 3, 341);
    begin(ctx, b.x, b.y);
    toy(ctx, function () { roundBox(ctx, 1, 1, w - 2, h - 2, 6); }, paint, 3, INK, function () {
      ctx.fillStyle = darker(paint, 0.5);
      ctx.beginPath();
      for (let row = 0; row < 3; row++) {
        for (let hole = 0; hole < 4; hole++) {
          if (row === 0 && (hole === 1 || hole === 2)) continue;     // the handle goes here
          roundBox(ctx, w * (0.13 + hole * 0.195), h * (0.2 + row * 0.24), w * 0.145, h * 0.17, 2);
        }
      }
      roundBox(ctx, w * 0.32, h * 0.2, w * 0.35, h * 0.15, 3);
      ctx.fill();
      box(ctx, w - 7, 0, 7, h, SHADOW);
      box(ctx, 0, h - 6, w, 6, SHADOW);
      box(ctx, 0, 1.5, w, 3, lighter(paint, 0.5));
      box(ctx, 1.5, 0, 2.4, h, lighter(paint, 0.35));
    });
    ctx.restore();
  }

  // The hidden treasure: a rolled pink yoga mat with three stripes.
  const STRIPES = [BUTTER, "#8fdcc2", "#fff6e2"];

  function drawTreasureMat(ctx, m, t) {
    const time = t || 0, i = m.i || 0;
    begin(ctx, m.x, (m.y || 0) + Math.sin(time * 2.2 + i) * 2.5);
    ctx.save();
    ctx.rotate(-0.32);
    drawRolledMat(ctx, 38, 9.5, PINK, STRIPES[i % 3]);
    ctx.restore();
    ctx.fillStyle = "#fffbe0";
    for (let k = 0; k < 3; k++) {                      // twinkles, because it is special
      const angle = time * 0.8 + k * TAU / 3;
      const size = 3.4 + 2 * Math.sin(time * 4 + k * 2);
      ctx.beginPath();
      star(ctx, Math.cos(angle) * 25, Math.sin(angle) * 22, 4, size, size * 0.3, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  // A mat lying on its side, with the curly end facing us on the left.
  function drawRolledMat(ctx, wide, r, paint, stripe) {
    const left = -wide / 2;
    toy(ctx, function () { roundBox(ctx, left, -r, wide, r * 2, r * 0.8); }, paint, 3, INK, function () {
      for (let k = 0; k < 3; k++) box(ctx, left + wide * (0.42 + k * 0.17), -r, wide * 0.08, r * 2, stripe);
      box(ctx, left, r * 0.35, wide, r, SHADOW);
      box(ctx, left, -r + 1.5, wide, 2.4, SHINE);
    });
    inked(ctx, function () { oval(ctx, left + r * 0.6, 0, r * 0.62, r); }, lighter(paint, 0.35), 2.6);
    ctx.beginPath();
    for (let k = 0; k <= 14; k++) {                    // the curl
      const reach = 1 - k / 15;
      ctx.lineTo(left + r * 0.6 + Math.cos(k * 0.8) * r * 0.42 * reach, Math.sin(k * 0.8) * r * 0.7 * reach);
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = darker(paint, 0.4);
    ctx.stroke();
  }

  // The finish: a brass bell on a tall schoolyard post.
  function drawYardBell(ctx, b, t) {
    const time = t || 0;
    const ring = Math.max(0, Math.min(1, Number(b.ring) || 0));
    const swing = Math.sin(time * 9) * 0.5 * ring + Math.sin(time * 1.6) * 0.03;
    begin(ctx, b.x, b.y);

    toy(ctx, function () { roundBox(ctx, -62, -12, 44, 13, 4); }, "#d9cfc4", 3, INK, function () { box(ctx, -34, -12, 18, 14, SHADOW); });
    toy(ctx, function () { roundBox(ctx, -46, -190, 13, 180, 4); }, PINE, 3, INK, function () {
      box(ctx, -39, -190, 7, 180, SHADOW);
      box(ctx, -45, -190, 2.6, 180, "#7fc39a");
      for (let i = 0; i < 4; i++) box(ctx, -46, -60 + i * 11, 13, 5, i % 2 ? BUTTER : PINK);
    });
    // the arm, with a curl to hold it up
    ctx.beginPath();
    ctx.moveTo(-38, -138);
    ctx.quadraticCurveTo(-34, -166, -6, -172);
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = "#6fae8c";
    ctx.stroke();
    inkedLine(ctx, -40, -176, 26, -176, 7, "#6fae8c");
    inked(ctx, function () { circle(ctx, -39.5, -194, 7); }, BUTTER, 3);
    const flap = Math.sin(time * 3) * 3;
    inked(ctx, function () { polygon(ctx, [-33, -190, 0, -200 + flap, -33, -208]); }, PINK, 2.6);

    ctx.save();
    ctx.translate(4, -172);
    ctx.rotate(swing);
    drawBrassBell(ctx, -swing * 26);
    ctx.restore();

    if (ring > 0.02) {                                 // DONG!
      ctx.globalAlpha *= ring;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fffbe0";
      for (let i = 0; i < 3; i++) {
        const size = 44 + ((time * 1.6 + i / 3) % 1) * 54;
        for (const middle of [0, Math.PI]) {
          ctx.beginPath();
          ctx.arc(4, -138, size, middle - 0.55, middle + 0.55);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawBrassBell(ctx, clapper) {
    inkedLine(ctx, 0, 30, clapper, 62, 3, "#8a5a2c");
    inkedLine(ctx, clapper, 66, clapper * 1.4, 104, 2, "#fff6e2");          // the pull rope
    inked(ctx, function () { circle(ctx, clapper * 1.4, 107, 4.5); }, PINK, 2.6);
    inked(ctx, function () { circle(ctx, clapper, 63, 6); }, "#b9772c", 3);
    toy(ctx, function () {
      ctx.moveTo(-9, 6);
      ctx.bezierCurveTo(-24, 12, -18, 36, -30, 54);
      ctx.lineTo(30, 54);
      ctx.bezierCurveTo(18, 36, 24, 12, 9, 6);
      ctx.closePath();
    }, "#f5bb3a", 3, INK, function () {
      ctx.beginPath();
      polygon(ctx, [6, 4, 12, 30, 12, 56, 34, 56, 34, 4]);
      ctx.fillStyle = "#d2891f";
      ctx.fill();
      line(ctx, -13, 16, -19, 44, 4, "#fff0ac");
      box(ctx, -32, 42, 64, 3, "#a9691f");
    });
  }

  Art.addTheme("parks", colors, buildLayers, { back: drawKites, front: drawSwingSeats }, {
    platform: drawBeam, spring: drawSeeSaw, crate: drawMilkCrate, marble: drawTreasureMat, bell: drawYardBell
  });


  // ==========================================================
  //  3. THE BADDIE: rebote, a tin kickball that rolled away from recess
  //  It bounces in big slow arcs. Run under it, spin through it, or drill it.
  // ==========================================================

  const REBOTE_POWER = 610;      // bigger = higher bounces
  const REBOTE_FALL = 900;       // smaller = slower, floatier bounces

  BADDIES.rebote = {
    wide: 34, tall: 36, flies: false,

    move(world, e, h, dt) {
      turnAtEdges(world, e);
      const ground = groundAt(world, e.x) ?? e.homeY;
      e.squash = Math.max(0, (e.squash || 0) - dt * 5);
      e.roll = (e.roll || 0) + e.dir * dt * 3.4;
      e.x += e.dir * 95 * dt;
      e.vy += REBOTE_FALL * dt;
      e.y += e.vy * dt;
      if (e.y < ground) return;
      e.y = ground;                                    // boing! Up again
      e.vy = -REBOTE_POWER;
      e.squash = 1;
      if (Math.abs(h.x - e.x) < 320) Sound.play("boing");
    },

    draw(ctx, e, t) {
      const dir = e.dir < 0 ? -1 : 1;
      const flat = (e.squash || 0) * 0.22;
      begin(ctx, e.x, e.y);
      ctx.scale(1 + flat, 1 - flat);
      ctx.translate(0, -20);
      kit.windUpKey(ctx, -dir * 15, -9, -dir * 0.9, t * 5);
      drawTinBall(ctx, e.roll || 0);
      // the face looks where it is going and does not roll
      ctx.scale(dir, 1);
      kit.grumpyEye(ctx, 3, -4, 4.4, true);
      kit.grumpyEye(ctx, 13, -4, 3.8, false);
      line(ctx, 17, -9, 10, -8, 2.4, INK);
      line(ctx, 4, 7, 13, 6, 2.4, INK);
      ctx.restore();
    }
  };

  function drawTinBall(ctx, roll) {
    toy(ctx, function () { circle(ctx, 0, 0, 19); }, "#33a9b0", 3, INK, function () {
      ctx.save();
      ctx.rotate(roll);
      ctx.beginPath();                                 // a painted zigzag belt
      ctx.moveTo(-22, 0);
      for (let i = 0; i <= 8; i++) ctx.lineTo(-20 + i * 5, i % 2 ? -5 : 5);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#fff0cf";
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#ef6f4f";
      ctx.stroke();
      for (const spot of [[-8, -12], [8, -12], [-8, 12], [8, 12]]) rivet(ctx, spot[0], spot[1], 1.8);
      ctx.restore();
      roundShadow(ctx, -5, -5, 19, 19);
      ctx.beginPath();
      ctx.arc(0, 0, 15.5, 3.4, 4.5);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = "#c9f4ee";
      ctx.stroke();
    });
  }


  // ==========================================================
  //  4. THE GADGETS
  // ==========================================================

  // ---------- matCart: a wagon full of donated yoga mats ----------
  // Run or spin into it and it rolls ahead, bopping baddies and smashing crates.
  // You can stand on top of it, even while it rolls!

  const CART_HALF = 38;          // half as wide as the cart
  const CART_TALL = 56;          // how high the top step is
  const CART_TRIP = 500;         // how far one push goes

  GADGETS.matCart = {
    layer: "back",

    update(world, g, h, dt) {
      if (!g.step) addCartStep(world, g);
      const touching = heroTouches(h, g.x, g.y - 20, CART_HALF - 8, 14) && h.standingOn !== g.step;
      if (g.speed) rollCart(world, g, dt);
      else if (!touching) g.ready = true;              // you must step away before you can push again
      else if (g.ready) pushCart(world, g, h);
      g.tilt = Math.atan(slopeAt(world, g.x));
      g.step.homeX = g.x - CART_HALF;                  // the step rides along with the cart
      g.step.homeY = g.y - CART_TALL;
    },

    draw(ctx, g, t) {
      begin(ctx, g.x, g.y);
      ctx.rotate(g.tilt || 0);
      drawCart(ctx, (g.x - g.homeX) / 9);
      ctx.restore();
    }
  };

  // The top of the cart is a moving platform that nobody else draws.
  function addCartStep(world, g) {
    const x = g.x - CART_HALF, y = g.y - CART_TALL;
    g.step = { x, y, w: CART_HALF * 2, homeX: x, homeY: y, slideX: 0, slideY: 0, dx: 0, dy: 0,
               moving: true, seconds: 1, isCart: true };
    world.platforms.push(g.step);
  }

  function pushCart(world, g, h) {
    const dir = Math.sign(h.vx);
    const fastEnough = h.spinning || Math.abs(h.vx) > 120;
    if (!dir || !fastEnough || Math.sign(g.x - h.x) !== dir || cartBlocked(world, g, dir)) return;
    g.dir = dir;
    g.push = Math.max(620, Math.min(900, Math.abs(h.vx) * 1.2));
    g.speed = g.push;
    g.left = CART_TRIP;
    g.ready = false;
    Sound.play("cart");
    puff(world, g.x - dir * 30, g.y, 6, -dir);
    if (!g.pushed) say(world, g.x, g.y - 84, "¡Vámonos!");
    g.pushed = true;
  }

  function rollCart(world, g, dt) {
    const step = g.speed * dt;
    if (g.left <= 0 || cartBlocked(world, g, g.dir)) return parkCart(world, g);
    g.x += g.dir * step;
    g.y = groundAt(world, g.x);
    g.left -= step;
    g.speed = 60 + g.push * Math.sqrt(Math.max(0, g.left) / CART_TRIP);    // slows down softly

    for (const e of world.enemies) {
      const met = !e.gone && Math.abs(e.x - g.x) < CART_HALF + 16 && Math.abs(e.y - g.y) < 74;
      if (met) bopEnemy(world, e, { onGround: true }, e.y - 17);
    }
    for (const b of world.boxes) {
      if (b.kind === "crate" && !b.gone && cartMeetsBox(g, b, 0)) breakCrate(world, b);
    }
  }

  function parkCart(world, g) {
    g.speed = 0;
    Sound.play("tick");
    puff(world, g.x + g.dir * 30, g.y, 5, g.dir);
  }

  // Is there a wall, a hole or a cliff right in front of the cart?
  function cartBlocked(world, g, dir) {
    const ahead = groundAt(world, g.x + dir * (CART_HALF + 8));
    const next = groundAt(world, g.x + dir * 12);
    if (ahead === null || next === null || Math.abs(next - g.y) > 34) return true;
    return world.boxes.some(b => b.kind === "wall" && cartMeetsBox(g, b, dir * 10));
  }

  function cartMeetsBox(g, b, nudge) {
    const x = g.x + nudge;
    return x + CART_HALF > b.x && x - CART_HALF < b.x + b.w && b.y < g.y - 6 && b.y + b.h > g.y - 40;
  }

  const CART_MATS = ["#57b894", "#f2c14e", "#8b86d8", "#f2904e", "#4f9fd8", PINK, "#8fdcc2"];

  function drawCart(ctx, turn) {
    inkedLine(ctx, -36, -18, -52, -44, 3.4, "#cfd9e6");           // the pull handle
    inkedLine(ctx, -57, -42, -47, -47, 4, PINK);
    // rolled mats, seen from their curly ends: four below, three above
    for (let i = 0; i < 7; i++) {
      const top = i > 3;
      drawMatEnd(ctx, top ? -18 + (i - 4) * 18 : -27 + i * 18, top ? -42 : -29, CART_MATS[i]);
    }
    // one flat folded mat on top makes a good step
    toy(ctx, function () { roundBox(ctx, -CART_HALF, -CART_TALL, CART_HALF * 2, 9, 4); }, PINK, 3, INK, function () {
      box(ctx, -40, -51, 80, 5, SHADOW);
      box(ctx, -36, -55, 72, 2.2, BLUSH);
      for (let k = 0; k < 3; k++) box(ctx, 12 + k * 7, -57, 3.4, 12, BUTTER);
    });
    toy(ctx, function () { roundBox(ctx, -40, -23, 80, 13, 4); }, PINE, 3, INK, function () {
      box(ctx, -40, -15, 80, 6, SHADOW);
      box(ctx, -38, -22, 76, 2.4, "#8fd0a6");
      for (let k = 0; k < 4; k++) box(ctx, -30 + k * 18, -18, 9, 3, BUTTER);
    });
    for (const x of [-25, 25]) drawWheel(ctx, x, -8, turn);
  }

  function drawMatEnd(ctx, x, y, paint) {
    toy(ctx, function () { circle(ctx, x, y, 8.6); }, paint, 2.6, INK, function () { roundShadow(ctx, x - 2.5, y - 2.5, 8.6, 8.6); });
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const reach = 6.4 * (1 - k / 13);
      ctx.lineTo(x + Math.cos(k * 0.85) * reach, y + Math.sin(k * 0.85) * reach);
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = darker(paint, 0.45);
    ctx.stroke();
  }

  function drawWheel(ctx, x, y, turn) {
    inked(ctx, function () { circle(ctx, x, y, 8.5); }, "#4a5672", 3);
    inked(ctx, function () { circle(ctx, x, y, 4); }, BUTTER, 1.8);
    for (let k = 0; k < 2; k++) {
      const a = turn + k * Math.PI / 2;
      line(ctx, x - Math.cos(a) * 3.4, y - Math.sin(a) * 3.4, x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 1.4, NAVY);
    }
  }

  // ---------- hopscotch: rubber tiles that light up when you run on them ----------
  // Touch all eight and coins pop out. Put it on a flat piece of ground.

  const TILE = 30;
  const TILE_COLORS = [BUTTER, "#fff6e2", "#a9e0c4"];

  GADGETS.hopscotch = {
    layer: "front",

    update(world, g, h, dt) {
      if (!g.lit) g.lit = [0, 0, 0, 0, 0, 0, 0, 0];    // 0 = not touched yet, 1 = glowing
      if (g.done || !h.onGround || Math.abs(h.y - g.y) > 6) return;
      const number = Math.floor((h.x - g.x) / TILE);
      if (g.lit[number] !== 0) return;                 // off the tiles, or already lit
      g.lit[number] = 1;
      Sound.play("tick");
      if (g.lit.includes(0)) return;
      g.done = true;
      Sound.play("chime");
      dropCoins(world, h.x, g.y - 40, 3);
      say(world, h.x, g.y - 90, "¡Eso!");
    },

    draw(ctx, g, t) {
      begin(ctx, g.x, g.y);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 16px 'Trebuchet MS', Verdana, sans-serif";
      for (let i = 0; i < 8; i++) {
        const lit = g.lit && g.lit[i];
        const paint = lit ? "#ffffff" : TILE_COLORS[i % 3];
        inked(ctx, function () { roundBox(ctx, i * TILE + 1.5, 4, TILE - 3, 24, 4); }, paint, 2.4);
        box(ctx, i * TILE + 4, 23, TILE - 8, 3, SHADOW);
        ctx.fillStyle = lit ? PINK : NAVY;
        ctx.fillText(String(i + 1), i * TILE + TILE / 2, 15);
      }
      ctx.restore();
    }
  };


  // ==========================================================
  //  5. THE LEVEL
  // ==========================================================

  addLevel({
    id: "parks", world: "Studio Story", order: 2, name: "Parks and Schoolyards", year: "2023",
    card: "One monthly class became many, in parks and schools across the Southwest Side.",
    theme: "parks", music: "parks",

    build(t) {
      // ---- the recess bell rings: a safe start, then the first hill ----
      t.flat(540);
      t.gadget("hopscotch", 170);
      t.sign(475, "On hills, hold Down\nto zoom");
      t.up(300, 100);
      t.coinRow(6, 45);
      t.down(560, 210);
      t.coinRow(12, 40);

      // ---- meet the mat cart. It smashes the milk crates for you ----
      t.flat(620);
      t.sign(70, "Bump the mat cart\nto roll it");
      t.gadget("matCart", 210);
      t.crates(400, 2, 2);
      t.coinRow(3, 510);
      t.gap(170);
      t.coinArc(5, -10, 190, 80);

      // ---- meet rebote ----
      t.flat(560);
      t.sign(80, "Run under\nthe big bounces");
      t.baddie("rebote", 330, 110);
      t.coinRow(5, 240);
      t.power(500, "splash");
      t.dip(480, 120);
      t.coinRow(10, 50);
      t.pinata(240, 40);

      // ---- lantern 1, and a see-saw up to the first hidden mat ----
      t.flat(460);
      t.lantern(60);
      t.spring(200);
      t.platform(260, 220, 150);
      t.coinRow(2, 285, 255);
      t.marble(385, 262);

      // ---- the big hill: zoom down, fly off the ramp ----
      t.up(320, 150);
      t.coinRow(7, 40);
      t.flat(280);
      t.sign(70, "¡A volar! Space\nat the ramp top");
      t.power(200, "sock");
      t.down(700, 290);
      t.coinRow(16, 30);
      t.ramp(300, 115);
      t.coinRow(5, 70);
      t.gap(380);
      t.platform(140, 10, 110);
      t.coinArc(9, 0, 380, 110, 190);

      // ---- roll the cart into the crowd ----
      t.flat(560);
      t.gadget("matCart", 230);
      t.beetle(400, 60);
      t.baddie("rebote", 490, 80);
      t.hill(340, 100);
      t.coinRow(7, 50);
      t.power(170, "band", 210);
      t.dip(380, 120);
      t.coinRow(8, 50);
      t.moth(190, 70, 80);
      t.hill(340, 100);
      t.coinRow(7, 50);

      // ---- lantern 2. The cart parks at the edge: climb it to the second mat ----
      t.flat(580);
      t.lantern(60);
      t.sign(190, "Climb the cart\nto reach higher");
      t.gadget("matCart", 320);
      t.gap(220);
      t.coinArc(5, 0, 220, 60);
      t.platform(20, 165, 100);
      t.mover(170, 270, 100, 0, 30, 3.6);
      t.coinRow(2, 50, 200);
      t.marble(220, 350);

      // ---- a noisy corner of the yard ----
      t.flat(480);
      t.gadget("hopscotch", 90);
      t.frog(390, 50);
      t.pinata(250, 190);
      t.power(60, "breath");
      t.up(300, 150);
      t.coinRow(6, 40);
      t.flat(120);

      // ---- last hill: bowl through rebote and fly to the bell ----
      t.down(680, 280);
      t.coinRow(15, 30);
      t.baddie("rebote", 430, 90);
      t.ramp(300, 120);
      t.coinRow(5, 70);
      t.gap(380);
      t.platform(140, 10, 110);
      t.coinArc(9, 0, 380, 110, 190);
      t.marble(250, 385);
      t.flat(620);
      t.gadget("hopscotch", 130);
      t.goal(430);
    }
  });

})();
