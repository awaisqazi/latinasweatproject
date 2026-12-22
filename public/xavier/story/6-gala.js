// ============================================================
//  STUDIO STORY 6: GALA NIGHT (September 2026)
//  One fancy evening in three places: a courtyard at blue dusk,
//  a dinner room full of basket lamps, and a fashion show.
//
//  In this file:
//    1. the numbers and colors
//    2. the three places behind you, and the walls between them
//    3. new looks for platforms, drums, hat boxes, tables, mats and the bell
//    4. the mirror floor (it only shines)
//    5. SWING LAMP, a basket lamp you can ride (a gadget)
//    6. RUNWAY, a catwalk with footlights (a gadget, just for fun)
//    7. FLASHITO, the wind-up camera (a baddie)
//    8. the level
// ============================================================

(function () {
  const kit = Art.kit;

  // ==========================================================
  //  1. NUMBERS AND COLORS
  // ==========================================================

  // ---------- numbers to play with ----------
  const LAMP_WIDE = 108;       // how wide the flat top of a swinging lamp is
  const LAMP_PUSH = 0.6;       // how much of its swing a lamp gives to your jump
  const HOP_TIME = 1.7;        // Flashito: seconds of hopping,
  const AIM_TIME = 0.65;       //   seconds of warning before the flash,
  const FLASH_TIME = 0.3;      //   seconds of flash,
  const REST_TIME = 1.1;       //   and seconds of rest. Bop it now!
  const FLASH_REACH = 175;     // how far the flash goes
  const FLASH_PUSH = 400;      // how hard it pushes you back

  // ---------- colors ----------
  const NIGHT = "#150c22", CREAM = "#fff4e2", BRASS = "#e3aa3d", WINE = "#97305a";
  const AMBER = "#f2b04e", MINT = "#8fd6b4", BLUE = "#6a95de", YELLOW = "#f7cf4a", LEAF = "#4f8a52";
  const SARAPE = ["#d8433f", "#f2913a", "#f7cf4a", "#3f9f78", "#3b78c4", "#a13c8f"];
  const HIDDEN = "rgba(0, 0, 0, 0)";          // see-through: no grass grows at a gala
  const LAMP_LIGHT = "255, 190, 96";          // the same color as red, green, blue numbers for kit.glow

  const colors = {
    ink: NIGHT,
    sky: "#2c3a72",
    skyStops: ["#1a2049", "#2c3b75", "#54699f", "#a897b0"],
    sun: "#efe6d4", sunX: 0.8, sunY: 84, sunSize: 17,
    haze: "rgba(30, 18, 50, 0.17)",
    // a dark, shiny floor with a line of gold lights along the edge
    marks: "dots",
    cap: "#432f5a", capLight: "#ffd08a", capDark: HIDDEN, trim: "#e7a94a",
    groundTop: "#2c1d3e", groundMid: "#241734", groundDeep: "#1b112a",
    buried: "#3b2951", plant: HIDDEN, flower: HIDDEN,
    stone: "#e9dccf", stoneLight: "#fff6ea", stoneDark: "#c3afb4", mortar: "#6b5674",
    plank: BRASS, clothA: CREAM, clothB: WINE
  };

  // Things behind you are a little darker, so the game in front reads well.
  function dim(color, howMuch) { return kit.mix(color, "#2a1c38", howMuch === undefined ? 0.36 : howMuch); }


  // ==========================================================
  //  2. THE THREE PLACES
  //  Every place has a few long pictures, painted once.
  //  Two walls slide by where one place ends and the next begins.
  // ==========================================================

  const LOOP = 1600;            // each picture repeats after this many pixels
  let hallDoor = 3400;          // where you walk inside. The level moves these two to the right spot
  let curtain = 6800;           // where the fashion show starts
  let pictures = {};            // all the painted pictures
  let bigLamps = [];            // where the big basket lamps hang, so they can glow

  // The game asks for four layers. We draw our own places, so we hand it four empty ones.
  function buildLayers() {
    bigLamps = [];
    pictures = {
      clouds: softPicture(0, 250, 0.03, 0.5, paintClouds),
      towers: softPicture(56, 330, 0.08, 1, paintTowers),
      glassHall: kit.makeStrip(150, 250, 0.2, "#262b4a", paintGlassHall),
      garden: kit.makeStrip(140, 240, 0.42, "#1e2340", paintGarden),
      cityLights: softPicture(-20, 390, 0.05, 0.5, paintCityLights),
      dinnerWall: kit.makeStrip(-60, 460, 0.15, "#1f1329", paintDinnerWall),
      smallLamps: softPicture(-46, 216, 0.22, 1, paintSmallLamps),
      bigLamps: kit.makeStrip(-76, 296, 0.42, null, paintBigLamps),
      tables: kit.makeStrip(200, 180, 0.34, null, paintTables),
      showWall: kit.makeStrip(96, 270, 0.14, "#160e22", paintShowWall),
      showThings: kit.makeStrip(196, 180, 0.42, null, paintShowThings)
    };
    const empty = kit.makeStrip(0, 1, 0, null, function () {});
    return { clouds: empty, far: empty, middle: empty, near: empty };
  }

  // Like kit.makeStrip, but less sharp. Soft pictures look far away and use less memory.
  function softPicture(top, height, speed, sharp, paint) {
    return { canvas: kit.hiddenCanvas(LOOP + 4, height, sharp, paint), top: top, height: height, speed: speed };
  }

  function stamp(ctx, view, picture) {
    const y = picture.top + kit.layerY(view, picture.speed);
    const shift = ((view.x * picture.speed) % LOOP + LOOP) % LOOP;
    for (let x = -shift; x < view.w; x += LOOP) ctx.drawImage(picture.canvas, x, y, LOOP + 4, picture.height);
    const end = y + picture.height;
    if (picture.below && end < view.h) kit.box(ctx, 0, end - 1, view.w, view.h - end + 2, picture.below);
  }

  // Where on the screen is the wall between two places? It meets the hero right at worldX.
  function wallX(view, worldX) {
    const middle = view.w * 0.45;
    return middle + (worldX - view.x - middle) * 0.75;
  }

  function drawPlaces(ctx, view, t) {
    const door = wallX(view, hallDoor), drape = wallX(view, curtain);
    drawInside(ctx, view, 0, door, drawCourtyard, t);
    drawInside(ctx, view, door, drape, drawDinnerRoom, t);
    drawInside(ctx, view, drape, view.w, drawFashionShow, t);
    if (door > -80 && door < view.w + 80) drawDoorway(ctx, view, door);
    if (drape > -110 && drape < view.w + 110) drawCurtain(ctx, view, drape, t);
  }

  // Draws one place, but only between left and right. Hidden places cost nothing.
  function drawInside(ctx, view, left, right, drawPlace, t) {
    const from = Math.max(0, left), to = Math.min(view.w, right);
    if (to <= from) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, 0, to - from, view.h);
    ctx.clip();
    drawPlace(ctx, view, t);
    ctx.restore();
  }

  // ---------- place 1: the courtyard at blue dusk ----------

  function drawCourtyard(ctx, view, t) {
    stamp(ctx, view, pictures.clouds);
    stamp(ctx, view, pictures.towers);
    stamp(ctx, view, pictures.glassHall);
    drawStringLights(ctx, view, t, { speed: 0.24, tile: 250, y: 92, sag: 24, count: 10, size: 2.3, salt: 611 });
    stamp(ctx, view, pictures.garden);
    drawStringLights(ctx, view, t, { speed: 0.36, tile: 330, y: 52, sag: 34, count: 11, size: 3.4, salt: 612 });
    drawStringLights(ctx, view, t, { speed: 0.46, tile: 420, y: 12, sag: 44, count: 12, size: 4.4, salt: 613 });
  }

  function paintClouds(pen) {
    for (let i = 0; i < 11; i++) {
      const y = 24 + kit.hash(i, 601) * 180, w = 190 + kit.hash(i, 602) * 230;
      kit.wrapped(i * LOOP / 11, w, function (x) {
        pen.fillStyle = i % 2 === 0 ? "rgba(150, 166, 212, 0.24)" : "rgba(98, 112, 166, 0.34)";
        pen.beginPath();
        kit.roundBox(pen, x - w / 2, y, w, 15, 8);
        kit.roundBox(pen, x - w * 0.24, y - 10, w * 0.5, 17, 8);
        pen.fill();
      });
    }
  }

  // Made-up towers with a few lights on.
  function paintTowers(pen) {
    for (let i = 0; i < 17; i++) {
      const w = 60 + kit.hash(i, 603) * 44, h = 130 + kit.hash(i, 604) * 150;
      const wall = kit.pick(["#46537f", "#505d8b", "#3e4a76"], i, 605);
      kit.wrapped(i * LOOP / 17 + 40, 80, function (x) { paintTower(pen, x, 330 - h, w, h, wall, i); });
    }
  }

  function paintTower(pen, x, top, w, h, wall, i) {
    const left = x - w / 2;
    pen.beginPath();
    if (i % 3 === 0) pen.rect(left + w * 0.2, top - 22, w * 0.6, 24);                         // a step
    if (i % 3 === 1) kit.oval(pen, x, top, w / 2, 15);                                        // a round top
    if (i % 3 === 2) kit.polygon(pen, [left, top + 1, left, top - 24, left + w, top + 1]);    // a slanted top
    pen.fillStyle = wall;
    pen.fill();
    kit.box(pen, left, top, w, h, wall);
    kit.box(pen, left + w * 0.72, top, w * 0.28, h, kit.darker(wall, 0.14));
    for (let row = 0; row * 13 < h - 20; row++) {
      for (let column = 0; column * 11 < w - 16; column++) {
        const lit = kit.hash(i * 400 + row * 12 + column, 606);
        const glass = lit < 0.16 ? "#ffdf9f" : lit < 0.34 ? "#d9a96c" : kit.darker(wall, 0.2);
        kit.box(pen, left + 7 + column * 11, top + 13 + row * 13, 6, 6, glass);
      }
    }
  }

  // The hall you are about to enter: one long glass wall with warm light inside.
  function paintGlassHall(pen) {
    kit.box(pen, 0, 84, LOOP + 4, 170, "#363250");
    for (let i = 0; i < 20; i++) {
      const x = i * 80;
      const glass = kit.pick(["#8f6150", "#9d6c52", "#81574e"], i, 607);
      kit.box(pen, x + 4, 98, 72, 116, glass);
      kit.box(pen, x + 4, 98, 72, 34, kit.lighter(glass, 0.12));
      for (let k = 0; k < 3; k++) {                       // little basket lamps, seen from outside
        pen.beginPath();
        kit.oval(pen, x + 16 + k * 23, 110 + kit.hash(i * 3 + k, 608) * 14, 6, 4.5);
        pen.fillStyle = "#e8b468";
        pen.fill();
      }
      kit.box(pen, x + 39, 98, 2.4, 116, "#363250");
      kit.box(pen, x + 4, 140, 72, 2.4, "#363250");
    }
    kit.box(pen, 0, 76, LOOP + 4, 13, "#5d5f8a");
    kit.box(pen, 0, 76, LOOP + 4, 3, "#8488b2");
    kit.box(pen, 0, 214, LOOP + 4, 40, "#262b4a");
  }

  // Close to us: leafy trees in planters, a railing, lamp posts and tall party tables.
  function paintGarden(pen) {
    const base = 216;
    kit.box(pen, 0, base, LOOP + 4, 30, "#1e2340");
    kit.box(pen, 0, base - 44, LOOP + 4, 2.4, "#1b1f3a");
    for (let x = 0; x < LOOP; x += 10) kit.box(pen, x, base - 43, 1.6, 44, "#1b1f3a");
    for (let i = 0; i < 6; i++) {
      const spot = i * LOOP / 6;
      kit.wrapped(spot + 60, 110, function (x) { paintLeafyTree(pen, x, base, i); });
      kit.wrapped(spot + 158, 40, function (x) { paintPartyTable(pen, x, base); });
      kit.wrapped(spot + 222, 60, function (x) { paintLampPost(pen, x, base); });
    }
  }

  function paintLeafyTree(pen, x, base, i) {
    kit.box(pen, x - 4, base - 96, 8, 80, "#2f2a44");
    kit.line(pen, x, base - 78, x + 22, base - 116, 5, "#2f2a44");
    kit.line(pen, x, base - 70, x - 24, base - 112, 5, "#2f2a44");
    const greens = ["#25493f", "#2f5a49", "#3f6d53", "#557f58"];     // dark at the back, light up front
    greens.forEach(function (green, layer) {
      pen.beginPath();
      for (let k = 0; k < 15; k++) {
        const angle = kit.hash(i * 60 + layer * 15 + k, 614) * kit.TAU;
        const far = Math.sqrt(kit.hash(i * 60 + layer * 15 + k, 615)) * (1 - layer * 0.14);
        const size = 17 - layer * 3.6;
        kit.oval(pen, x - layer * 5 + Math.cos(angle) * far * 56, base - 134 - layer * 5 + Math.sin(angle) * far * 38, size, size * 0.8);
      }
      pen.fillStyle = green;
      pen.fill();
    });
    kit.box(pen, x - 28, base - 20, 56, 22, "#4a4a6e");
    kit.box(pen, x - 31, base - 23, 62, 5, "#6d6f98");
  }

  function paintPartyTable(pen, x, base) {
    kit.glow(pen, x, base - 62, 30, LAMP_LIGHT, 0.55);
    pen.beginPath();
    kit.polygon(pen, [x - 19, base - 52, x + 19, base - 52, x + 6, base - 28, x + 15, base, x - 15, base, x - 6, base - 28]);
    pen.fillStyle = "#3a2c54";
    pen.fill();
    kit.box(pen, x - 7, base - 31, 14, 5, "#b98b4a");
    pen.beginPath();
    kit.oval(pen, x, base - 52, 22, 5);
    pen.fillStyle = "#54436f";
    pen.fill();
    kit.box(pen, x - 3, base - 61, 6, 8, "#f3cf8c");
  }

  function paintLampPost(pen, x, base) {
    kit.glow(pen, x, base - 104, 58, LAMP_LIGHT, 0.6);
    kit.box(pen, x - 2, base - 84, 4, 84, "#2a2743");
    kit.box(pen, x - 8, base - 124, 16, 42, "#f0cd92");
    kit.box(pen, x - 8, base - 124, 5, 42, "#fff0c6");
    kit.box(pen, x - 10, base - 127, 20, 4, "#2a2743");
    kit.box(pen, x - 10, base - 84, 20, 4, "#2a2743");
  }

  // Warm bulbs on a hanging string. Each one breathes a tiny bit.
  function drawStringLights(ctx, view, t, row) {
    const slide = kit.layerY(view, row.speed), bulbs = [];
    ctx.beginPath();
    kit.eachTile(view, row.speed, row.tile, function (i, x) {
      const y1 = row.y + kit.hash(i, row.salt) * 30 + slide, y2 = row.y + kit.hash(i + 1, row.salt) * 30 + slide;
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + row.tile / 2, (y1 + y2) / 2 + row.sag * 2, x + row.tile, y2);
      for (let k = 0; k < row.count; k++) {
        const part = (k + 0.5) / row.count;
        const y = y1 + (y2 - y1) * part + row.sag * 4 * part * (1 - part);
        bulbs.push({ x: x + row.tile * part, y: y + row.size, big: 1 + 0.13 * Math.sin(t * 2 + i * 3 + k * 1.7) });
      }
    });
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#171b36";
    ctx.stroke();
    for (const [size, color] of [[3, "rgba(255, 190, 96, 0.16)"], [1.8, "rgba(255, 204, 120, 0.34)"], [1, "#ffe9b4"]]) {
      ctx.beginPath();
      for (const bulb of bulbs) kit.circle(ctx, bulb.x, bulb.y, row.size * size * bulb.big);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  // ---------- place 2: dinner under the basket lamps ----------

  function drawDinnerRoom(ctx, view, t) {
    stamp(ctx, view, pictures.cityLights);
    stamp(ctx, view, pictures.dinnerWall);
    stamp(ctx, view, pictures.smallLamps);
    stamp(ctx, view, pictures.tables);
    stamp(ctx, view, pictures.bigLamps);
    glowBigLamps(ctx, view, t);
  }

  function glowBigLamps(ctx, view, t) {
    const speed = pictures.bigLamps.speed, slide = pictures.bigLamps.top + kit.layerY(view, speed);
    bigLamps.forEach(function (lamp, i) {
      let x = (lamp.x - view.x * speed) % LOOP;
      while (x < -110) x += LOOP;
      for (; x < view.w + 110; x += LOOP) {
        kit.glow(ctx, x, lamp.y + slide, 104, LAMP_LIGHT, 0.3 + 0.07 * Math.sin(t * 1.4 + i * 2));
      }
    });
  }

  // The city outside the windows, all out of focus: just soft dots of light.
  function paintCityLights(pen) {
    const sky = pen.createLinearGradient(0, 0, 0, 390);
    sky.addColorStop(0, "#10153a");
    sky.addColorStop(1, "#2d2c5c");
    pen.fillStyle = sky;
    pen.fillRect(0, 0, LOOP + 4, 390);
    for (let i = 0; i < 20; i++) {
      const h = 90 + kit.hash(i, 621) * 190;
      kit.wrapped(i * 80 + 40, 60, function (x) { kit.box(pen, x - 36, 390 - h, 72, h, i % 2 ? "#1b2150" : "#222859"); });
    }
    const lights = ["255, 196, 110", "255, 226, 170", "255, 170, 90", "150, 190, 255", "240, 120, 110"];
    for (let i = 0; i < 130; i++) {
      const size = 4 + kit.hash(i, 622) * 9, y = 110 + kit.hash(i, 623) * 260;
      kit.wrapped(kit.hash(i, 624) * LOOP, 14, function (x) {
        pen.beginPath();
        kit.circle(pen, x, y, size);
        pen.fillStyle = "rgba(" + kit.pick(lights, i, 625) + ", " + (0.2 + 0.4 * kit.hash(i, 626)).toFixed(2) + ")";
        pen.fill();
      });
    }
  }

  // A dark room with lamp light on the walls and real holes for the tall windows.
  function paintDinnerWall(pen) {
    const wall = pen.createLinearGradient(0, 0, 0, 380);
    ["#1c0f1e", "#46272b", "#744732", "#5a363c"].forEach(function (color, i) { wall.addColorStop(i / 3, color); });
    pen.fillStyle = wall;
    pen.fillRect(0, 0, LOOP + 4, 382);
    for (let i = 0; i < 4; i++) {
      const x = i * 400;
      cutWindow(pen, x + 34, 96, 248, 258);
      kit.glow(pen, x + 340, 190, 100, LAMP_LIGHT, 0.4);
      kit.box(pen, x + 322, 140, 36, 170, "#80503a");       // a warm wood panel
      kit.box(pen, x + 322, 140, 5, 170, "#a3694a");
    }
    paintShinyFloor(pen, 380, 80, "#46293a", "#1f1329", ["#c98a4a", "#e0a45c", "#6f6aa8"]);
  }

  function cutWindow(pen, x, y, w, h) {
    pen.clearRect(x, y, w, h);
    const frame = "#2c1b2b";
    for (let i = 0; i <= 4; i++) kit.box(pen, x + i * w / 4 - 3, y, i % 2 ? 3.5 : 7, h, frame);
    for (const bar of [0, h * 0.36, h - 6]) kit.box(pen, x - 3, y + bar, w + 7, 6, frame);
    kit.box(pen, x - 6, y - 4, w + 13, 4, "#94614a");
  }

  // Tall soft streaks on a dark floor look like lights in a mirror.
  function paintShinyFloor(pen, top, tall, light, dark, lights) {
    const floor = pen.createLinearGradient(0, top, 0, top + tall);
    floor.addColorStop(0, light);
    floor.addColorStop(1, dark);
    pen.fillStyle = floor;
    pen.fillRect(0, top, LOOP + 4, tall);
    for (let i = 0; i < 46; i++) {
      const w = 5 + kit.hash(i, 631) * 16, h = tall * (0.4 + kit.hash(i, 632) * 0.5);
      kit.wrapped(kit.hash(i, 633) * LOOP, 24, function (x) {
        pen.globalAlpha = 0.1;
        for (const part of [1, 0.7, 0.4]) kit.box(pen, x - w * part / 2, top + 2, w * part, h * part, kit.pick(lights, i, 634));
        pen.globalAlpha = 1;
      });
    }
  }

  // ---------- basket lamps ----------

  // Five woven shapes. The top is at y = 0 and s is about half as wide as the lamp.
  function traceBasket(pen, shape, s) {
    if (shape === 0) {                               // a bell
      pen.moveTo(-s * 0.25, 0);
      pen.bezierCurveTo(-s * 0.6, s * 0.15, -s * 0.7, s * 0.5, -s * 0.85, s * 0.95);
      pen.quadraticCurveTo(0, s * 1.12, s * 0.85, s * 0.95);
      pen.bezierCurveTo(s * 0.7, s * 0.5, s * 0.6, s * 0.15, s * 0.25, 0);
      pen.closePath();
    } else if (shape === 1) {                        // a ball
      kit.oval(pen, 0, s * 0.62, s * 0.76, s * 0.62);
    } else if (shape === 2) {                        // a wide hat
      pen.moveTo(-s * 0.22, 0);
      pen.quadraticCurveTo(-s * 0.4, s * 0.36, -s * 1.1, s * 0.52);
      pen.quadraticCurveTo(0, s * 0.8, s * 1.1, s * 0.52);
      pen.quadraticCurveTo(s * 0.4, s * 0.36, s * 0.22, 0);
      pen.closePath();
    } else if (shape === 3) {                        // a long egg
      kit.oval(pen, 0, s * 0.8, s * 0.5, s * 0.8);
    } else {                                         // two cones
      kit.polygon(pen, [-s * 0.2, 0, -s * 0.85, s * 0.55, -s * 0.25, s * 1.15, s * 0.25, s * 1.15, s * 0.85, s * 0.55, s * 0.2, 0]);
    }
  }

  function paintBasket(pen, shape, s, straw) {
    pen.save();
    pen.beginPath();
    traceBasket(pen, shape, s);
    pen.fillStyle = straw;
    pen.fill();
    pen.clip();
    for (const [size, color] of [[0.75, "rgba(255, 214, 130, 0.35)"], [0.42, "rgba(255, 240, 190, 0.6)"]]) {
      pen.beginPath();
      kit.oval(pen, -s * 0.08, s * 0.58, s * size, s * size * 0.8);
      pen.fillStyle = color;
      pen.fill();
    }
    pen.beginPath();                                 // the weave: lines that lean both ways
    for (let k = -7; k <= 7; k++) {
      pen.moveTo((k * 0.24 - 0.5) * s, -2);
      pen.lineTo((k * 0.24 + 0.5) * s, s * 1.7);
      pen.moveTo((k * 0.24 + 0.5) * s, -2);
      pen.lineTo((k * 0.24 - 0.5) * s, s * 1.7);
    }
    pen.lineWidth = Math.max(0.8, s * 0.04);
    pen.strokeStyle = kit.darker(straw, 0.42);
    pen.stroke();
    for (const band of [0.02, 0.46, 0.88]) kit.box(pen, -s * 1.2, s * band, s * 2.4, s * 0.07, kit.darker(straw, 0.3));
    kit.box(pen, s * 0.42, -2, s, s * 1.8, "rgba(43, 18, 48, 0.22)");
    pen.restore();
  }

  function paintVine(pen, x, y, long, seed, green) {
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + 10, y + long * 0.5, x + 2, y + long);
    pen.lineWidth = 1.6;
    pen.strokeStyle = kit.darker(green, 0.3);
    pen.stroke();
    pen.beginPath();
    for (let k = 0; k * 7 < long; k++) {
      const side = k % 2 ? 1 : -1, bend = 9 * Math.sin(Math.PI * k * 7 / long);
      const size = 3.4 + kit.hash(seed * 20 + k, 641) * 2.6;
      kit.oval(pen, x + bend * 0.5 + side * size, y + k * 7, size, size * 0.6);
    }
    pen.fillStyle = green;
    pen.fill();
  }

  function paintSmallLamps(pen) {
    kit.box(pen, 0, 0, LOOP + 4, 50, "#1a0f1c");
    for (let i = 0; i < 30; i++) {
      const y = 64 + kit.hash(i, 642) * 84, s = 13 + kit.hash(i, 643) * 8;
      kit.wrapped(i * LOOP / 30 + kit.hash(i, 644) * 22, 50, function (x) {
        kit.box(pen, x - 0.8, 0, 1.6, y + 2, "#1a0f1c");
        kit.glow(pen, x, y + s * 0.6, s * 2.3, LAMP_LIGHT, 0.5);
        pen.save();
        pen.translate(x, y);
        paintBasket(pen, i % 5, s, kit.pick(["#a8713a", "#b57c40", "#956234"], i, 645));
        pen.restore();
        if (i % 2) paintVine(pen, x + 20, 46, 26 + kit.hash(i, 646) * 46, i, "#3a5a3c");
      });
    }
  }

  function paintBigLamps(pen) {
    for (let i = 0; i < 12; i++) {
      const y = 94 + kit.hash(i, 651) * 64, s = 30 + kit.hash(i, 652) * 14;
      const middle = i * LOOP / 12 + kit.hash(i, 653) * 40;
      bigLamps.push({ x: middle, y: y + s * 0.6 });
      kit.wrapped(middle, 60, function (x) {
        kit.box(pen, x - 1.2, 0, 2.4, y + 2, "#1a0f1c");
        pen.save();
        pen.translate(x, y);
        paintBasket(pen, (i * 3) % 5, s, kit.pick(["#c98a43", "#d6984c", "#b97a3a"], i, 654));
        pen.restore();
      });
      for (let k = 0; k < 3; k++) {
        const long = 34 + kit.hash(i * 3 + k, 655) * 74;
        kit.wrapped(middle + 36 + k * 30, 24, function (x) { paintVine(pen, x, 30, long + 38, i * 3 + k, k % 2 ? "#4d7245" : "#3d6040"); });
      }
    }
  }

  // ---------- dinner tables ----------

  function paintTables(pen) {
    for (let i = 0; i < 7; i++) {
      kit.wrapped(i * LOOP / 7 + 100, 130, function (x) {
        paintChair(pen, x - 92, 156, 1);
        paintChair(pen, x + 92, 156, -1);
        paintDinnerTable(pen, x, 160, i);
      });
    }
  }

  function paintDinnerTable(pen, x, base, i) {
    const cloth = "#a08896", top = base - 60;
    pen.beginPath();
    kit.oval(pen, x, base + 3, 84, 8);
    pen.fillStyle = "rgba(18, 8, 24, 0.4)";
    pen.fill();
    pen.beginPath();
    pen.moveTo(x - 62, top);
    pen.lineTo(x - 72, base);
    for (let k = 0; k < 6; k++) pen.quadraticCurveTo(x - 60 + k * 24, base + 7, x - 48 + k * 24, base);
    pen.lineTo(x + 62, top);
    pen.closePath();
    pen.fillStyle = cloth;
    pen.fill();
    pen.beginPath();                                    // folds in the cloth
    for (let k = 0; k < 6; k++) kit.polygon(pen, [x - 48 + k * 21, top + 8, x - 53 + k * 23, base, x - 43 + k * 22, base]);
    pen.fillStyle = "#87707f";
    pen.fill();
    pen.beginPath();
    kit.oval(pen, x, top, 64, 9);
    pen.fillStyle = "#c6b0ad";
    pen.fill();
    for (const side of [-40, 38]) {                     // glasses
      kit.box(pen, x + side - 1, top - 12, 2, 12, "#d9cdd6");
      kit.box(pen, x + side - 4, top - 22, 8, 11, "rgba(236, 226, 240, 0.55)");
    }
    kit.glow(pen, x - 20, top - 10, 24, LAMP_LIGHT, 0.7);
    kit.box(pen, x - 23, top - 9, 6, 9, "#ffdf9f");
    kit.box(pen, x + 3, top - 16, 12, 16, "#8a7694");   // a vase of yellow roses
    paintRoseBunch(pen, x + 9, top - 24, 6.5, i, dim(YELLOW, 0.18), dim(LEAF, 0.25));
  }

  function paintRoseBunch(pen, x, y, size, seed, petal, green) {
    pen.beginPath();
    for (let k = 0; k < 6; k++) kit.oval(pen, x + Math.cos(k * 1.05) * size * 2, y + 3 + Math.sin(k * 1.05) * size * 1.3, size, size * 0.6);
    pen.fillStyle = green;
    pen.fill();
    for (let k = 0; k < 6; k++) {
      const angle = k * kit.TAU / 5 + seed, far = k === 5 ? 0 : size * 1.4;
      paintRose(pen, x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.75, size, petal);
    }
  }

  function paintRose(pen, x, y, size, petal) {
    pen.beginPath();
    kit.circle(pen, x, y, size);
    pen.fillStyle = petal;
    pen.fill();
    pen.beginPath();
    pen.arc(x, y, size * 0.62, 0.4, 3.9);
    pen.moveTo(x + size * 0.3, y);
    pen.arc(x, y, size * 0.3, 0, 3.6);
    pen.lineWidth = size * 0.2;
    pen.strokeStyle = kit.mix(petal, "#a35a1c", 0.5);
    pen.stroke();
  }

  // A white folding chair, seen from the side. dir is where it looks.
  function paintChair(pen, x, base, dir) {
    const white = "#b3a0ac";
    kit.line(pen, x - dir * 14, base - 62, x + dir * 12, base, 4, white);
    kit.line(pen, x + dir * 12, base - 30, x - dir * 14, base, 4, "#94818f");
    kit.box(pen, x - 15, base - 34, 30, 5, "#cbb9bf");
    kit.line(pen, x - dir * 14, base - 60, x - dir * 8, base - 46, 9, white);
  }

  // ---------- place 3: the fashion show ----------

  function drawFashionShow(ctx, view, t) {
    stamp(ctx, view, pictures.cityLights);
    stamp(ctx, view, pictures.showWall);
    drawGlowCeiling(ctx, view, t);
    drawSpotlights(ctx, view, t);
    stamp(ctx, view, pictures.showThings);
  }

  // The ceiling is a grid of glowing panels. Near rows are big and quick, far rows small and slow.
  const ROWS = [2.9, 3.4, 4, 4.8, 5.8, 7.14];        // how far away each line of the grid is
  const PANEL = 330;                                 // how wide one panel would be right in front of you
  const PANEL_COLORS = ["#d99a45", "#c08038", "#efbd6a", "#86c4a6", "#aadcc2", "#5a86cc", "#3a2a40"];
  const PANEL_MIX = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6];      // mostly amber, some mint, a touch of blue

  function drawGlowCeiling(ctx, view, t) {
    const slide = kit.layerY(view, 0.14);
    kit.box(ctx, 0, 0, view.w, 132 + slide, "#17101f");
    PANEL_COLORS.forEach(function (color, number) {
      ctx.beginPath();
      for (let row = 0; row < ROWS.length - 1; row++) tracePanels(ctx, view, row, number, slide);
      ctx.globalAlpha = 0.86 + 0.1 * Math.sin(t * 0.8 + number * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = kit.gradient(ctx, "gala-ceiling", 0, 0, 0, 132, ["rgba(23, 16, 31, 0.05)", "rgba(23, 16, 31, 0.5)"]);
    ctx.fillRect(0, 0, view.w, 132 + slide);
  }

  // All the panels of one color in one row.
  function tracePanels(ctx, view, row, number, slide) {
    const near = ROWS[row] + 0.05, far = ROWS[row + 1] - 0.05, middle = view.w / 2;
    const yNear = 230 - 728 / near + slide, yFar = 230 - 728 / far + slide;
    const first = Math.floor((view.x - middle * far) / PANEL), last = Math.ceil((view.x + middle * far) / PANEL);
    for (let i = first; i <= last; i++) {
      if (kit.pick(PANEL_MIX, i * 5 + row, 661) !== number) continue;
      const left = i * PANEL + 13 - view.x, right = left + PANEL - 26;
      kit.polygon(ctx, [middle + left / near, yNear, middle + right / near, yNear, middle + right / far, yFar, middle + left / far, yFar]);
    }
  }

  // Two slow, soft beams.
  function drawSpotlights(ctx, view, t) {
    [["rgba(255, 206, 130, 0.09)", 0.3, 0.31], ["rgba(150, 230, 196, 0.07)", 0.72, 0.23]].forEach(function ([color, place, pace]) {
      const x = view.w * place, aim = x + Math.sin(t * pace) * 150;
      ctx.beginPath();
      kit.polygon(ctx, [x - 9, 0, x + 9, 0, aim + 90, 350, aim - 90, 350]);
      ctx.fillStyle = color;
      ctx.fill();
    });
  }

  function paintShowWall(pen) {
    const wall = pen.createLinearGradient(0, 0, 0, 212);
    wall.addColorStop(0, "#2b2138");
    wall.addColorStop(1, "#4d4058");
    pen.fillStyle = wall;
    pen.fillRect(0, 0, LOOP + 4, 214);
    for (let i = 0; i < 4; i++) {
      const x = i * 400;
      cutWindow(pen, x + 30, 48, 190, 150);
      kit.glow(pen, x + 310, 130, 110, "255, 226, 190", 0.34);      // a bright white wall, far away
      kit.box(pen, x + 262, 46, 96, 166, "#87788a");
      kit.box(pen, x + 262, 46, 96, 5, "#b3a2a6");
      if (i % 2) kit.box(pen, x + 292, 118, 36, 94, "#cfb592");     // an open door with light behind it
    }
    paintShinyFloor(pen, 212, 58, "#43344c", "#160e22", ["#d99a45", "#efbd6a", "#86c4a6", "#5a86cc"]);
  }

  // Clothes on stands, music things and empty chairs: the show is about to begin.
  function paintShowThings(pen) {
    const base = 158;
    const things = [paintDjTable, paintBlouse, paintHatStand, paintBand, paintSarape, paintClothesRail, paintChairRow, paintJacket];
    things.forEach(function (paintThing, i) {
      kit.wrapped(i * 200 + 110, 140, function (x) {
        pen.beginPath();
        kit.oval(pen, x, base + 2, 62, 6);
        pen.fillStyle = "rgba(10, 4, 18, 0.4)";
        pen.fill();
        paintThing(pen, x, base);
      });
    });
  }

  function paintDjTable(pen, x, base) {
    for (const side of [-92, 92]) {                    // speakers on poles
      kit.box(pen, x + side - 2, base - 60, 4, 60, dim("#8a83a0"));
      kit.box(pen, x + side - 17, base - 118, 34, 60, "#1d1529");
      kit.box(pen, x + side - 17, base - 118, 4, 60, "#4a3d5c");
      for (const [y, size] of [[-102, 7], [-78, 12]]) {
        pen.beginPath();
        kit.circle(pen, x + side + 1, base + y, size);
        pen.fillStyle = "#51436a";
        pen.fill();
      }
    }
    kit.box(pen, x - 56, base - 44, 112, 44, dim("#ded3da", 0.45));
    kit.box(pen, x - 60, base - 50, 120, 7, dim("#fff4ea", 0.3));
    kit.box(pen, x - 46, base - 58, 92, 9, "#1d1529");
    for (const side of [-28, 28]) {
      pen.beginPath();
      kit.oval(pen, x + side, base - 59, 17, 4.5);
      pen.fillStyle = "#5c4c74";
      pen.fill();
    }
    kit.box(pen, x - 6, base - 57, 3, 5, MINT);
    kit.box(pen, x + 1, base - 57, 3, 5, AMBER);
  }

  // A dress form: a stand with a cloth body, no head.
  function paintDressForm(pen, x, base) {
    kit.box(pen, x - 1.6, base - 60, 3.2, 58, dim(BRASS));
    kit.line(pen, x - 15, base - 1, x, base - 12, 3, dim(BRASS));
    kit.line(pen, x + 15, base - 1, x, base - 12, 3, dim(BRASS));
    pen.beginPath();
    pen.moveTo(x - 5, base - 124);
    pen.bezierCurveTo(x - 6, base - 112, x - 22, base - 116, x - 19, base - 100);
    pen.bezierCurveTo(x - 18, base - 84, x - 8, base - 82, x - 17, base - 56);
    pen.lineTo(x + 17, base - 56);
    pen.bezierCurveTo(x + 8, base - 82, x + 18, base - 84, x + 19, base - 100);
    pen.bezierCurveTo(x + 22, base - 116, x + 6, base - 112, x + 5, base - 124);
    pen.closePath();
    pen.fillStyle = dim("#d9b894");
    pen.fill();
  }

  // A white ruffled blouse with a bright sash.
  function paintBlouse(pen, x, base) {
    const white = dim("#fff8f0", 0.24);
    paintDressForm(pen, x, base);
    pen.beginPath();
    kit.polygon(pen, [x - 11, base - 78, x + 11, base - 78, x + 30, base - 14, x - 30, base - 14]);
    pen.fillStyle = "#231933";
    pen.fill();
    kit.box(pen, x - 17, base - 104, 34, 28, white);
    for (const [y, size, count] of [[-106, 7, 6], [-95, 6, 6]]) {
      pen.beginPath();
      for (let k = 0; k < count; k++) kit.circle(pen, x - 25 + k * 50 / (count - 1), base + y, size);
      pen.fillStyle = y === -106 ? white : dim("#fff8f0", 0.4);
      pen.fill();
    }
    kit.box(pen, x - 14, base - 80, 28, 8, dim("#e8d23c", 0.16));
    kit.line(pen, x + 9, base - 74, x + 14, base - 46, 6, dim("#e8d23c", 0.28));
  }

  // A poncho with sarape stripes and a fringe.
  function paintSarape(pen, x, base) {
    paintDressForm(pen, x, base);
    pen.save();
    pen.beginPath();
    kit.polygon(pen, [x - 7, base - 115, x + 7, base - 115, x + 40, base - 62, x - 40, base - 62]);
    pen.clip();
    for (let k = 0; k < 14; k++) kit.box(pen, x - 42 + k * 6, base - 118, 6.5, 60, dim(SARAPE[k % 6], 0.2));
    kit.box(pen, x - 42, base - 82, 84, 3, dim(CREAM, 0.2));
    pen.restore();
    for (let k = 0; k < 14; k++) kit.box(pen, x - 39 + k * 6, base - 62, 2, 8, dim(CREAM, 0.3));
  }

  // A dark jacket with sewn flowers, and a wide hat above it.
  function paintJacket(pen, x, base) {
    const cloth = dim("#22596a", 0.15);
    paintDressForm(pen, x, base);
    kit.line(pen, x - 19, base - 104, x - 27, base - 64, 12, cloth);
    kit.line(pen, x + 19, base - 104, x + 27, base - 64, 12, cloth);
    kit.box(pen, x - 20, base - 113, 40, 56, cloth);
    kit.box(pen, x - 1.5, base - 113, 3, 56, dim(BRASS, 0.1));
    for (const [fx, fy, color] of [[-11, -98, "#e8637f"], [11, -98, YELLOW], [-11, -76, "#f2913a"], [11, -76, "#e8637f"]]) {
      pen.beginPath();
      for (let k = 0; k < 5; k++) kit.circle(pen, x + fx + Math.cos(k * 1.257) * 4, base + fy + Math.sin(k * 1.257) * 4, 2.8);
      pen.fillStyle = dim(color, 0.15);
      pen.fill();
    }
    paintHat(pen, x, base - 130, 26, dim("#f0e2c8", 0.3), WINE);
  }

  function paintHat(pen, x, y, s, color, band) {
    pen.beginPath();
    pen.moveTo(x - s * 0.42, y);
    pen.quadraticCurveTo(x - s * 0.4, y - s * 0.75, x, y - s * 0.62);
    pen.quadraticCurveTo(x + s * 0.4, y - s * 0.75, x + s * 0.42, y);
    pen.closePath();
    kit.oval(pen, x, y, s, s * 0.22);
    pen.fillStyle = color;
    pen.fill();
    kit.box(pen, x - s * 0.42, y - s * 0.2, s * 0.84, s * 0.16, dim(band, 0.15));
  }

  function paintHatStand(pen, x, base) {
    kit.box(pen, x - 2, base - 122, 4, 122, dim("#a9713c"));
    kit.box(pen, x - 20, base - 4, 40, 5, dim("#a9713c"));
    for (const [side, y] of [[-26, -86], [26, -58]]) kit.line(pen, x, base + y + 14, x + side, base + y, 3, dim("#a9713c"));
    paintHat(pen, x, base - 120, 30, "#1f1630", BRASS);
    paintHat(pen, x - 28, base - 86, 24, dim("#efe3cf", 0.3), "#b4552f");
    paintHat(pen, x + 28, base - 58, 24, dim("#b98a55", 0.3), "#3f9f78");
  }

  // Two brass horns resting on stands, and two hand drums.
  function paintBand(pen, x, base) {
    for (const [side, y] of [[-34, -82], [-6, -58]]) {
      const hx = x + side, hy = base + y;
      kit.box(pen, hx - 1.5, hy, 3, -y, dim("#8a83a0"));
      kit.line(pen, hx - 24, hy, hx + 10, hy, 4, dim(BRASS, 0.2));
      pen.beginPath();
      kit.oval(pen, hx - 5, hy + 6, 12, 6);
      pen.lineWidth = 3;
      pen.strokeStyle = dim(BRASS, 0.3);
      pen.stroke();
      for (let k = 0; k < 3; k++) kit.box(pen, hx - 10 + k * 5, hy - 8, 3, 8, dim("#ffe0a0", 0.2));
      pen.beginPath();
      kit.polygon(pen, [hx + 8, hy - 2, hx + 26, hy - 13, hx + 26, hy + 13, hx + 8, hy + 2]);
      pen.fillStyle = dim("#f0bd55", 0.16);
      pen.fill();
    }
    for (const [side, tall] of [[34, 58], [58, 44]]) {
      const top = base - tall;
      pen.beginPath();
      kit.polygon(pen, [x + side - 13, top, x + side + 13, top, x + side + 9, base, x + side - 9, base]);
      pen.fillStyle = dim("#a5542f", 0.25);
      pen.fill();
      kit.box(pen, x + side - 13, top + 7, 26, 3, dim(BRASS, 0.2));
      pen.beginPath();
      kit.oval(pen, x + side, top, 13, 4);
      pen.fillStyle = dim("#f2dcb8", 0.24);
      pen.fill();
    }
  }

  function paintClothesRail(pen, x, base) {
    for (const side of [-58, 58]) kit.box(pen, x + side - 2, base - 112, 4, 112, dim("#cfc4d8"));
    kit.box(pen, x - 60, base - 114, 120, 4, dim("#cfc4d8"));
    ["#b8436b", "#e6d7c6", "#2f7a6e", "#d98a3a", "#4a5fae"].forEach(function (color, i) {
      const cx = x - 42 + i * 21, long = 54 + (i % 2) * 14;
      pen.beginPath();
      kit.polygon(pen, [cx - 3, base - 104, cx + 3, base - 104, cx + 11, base - 94, cx + 10, base - 104 + long, cx - 10, base - 104 + long, cx - 11, base - 94]);
      pen.fillStyle = dim(color, 0.26);
      pen.fill();
      kit.box(pen, cx - 10, base - 78, 20, 3, dim(SARAPE[i], 0.12));
      kit.box(pen, cx + 5, base - 94, 5, long - 10, "rgba(20, 8, 30, 0.25)");
    });
  }

  function paintChairRow(pen, x, base) {
    for (let k = 0; k < 4; k++) paintChair(pen, x - 63 + k * 42, base, 1);
  }

  // ---------- the walls between the places ----------

  // The outside is blue with evening, the inside is warm with lamp light.
  function drawDoorway(ctx, view, x) {
    const slide = kit.layerY(view, 0.6);
    kit.box(ctx, x - 66, 0, 132, view.h, "#46405f");
    kit.box(ctx, x - 66, 0, 11, view.h, "#7078a6");
    kit.box(ctx, x + 40, 0, 26, view.h, "#74493f");
    kit.box(ctx, x + 60, 0, 6, view.h, "#b87a4e");
    kit.box(ctx, x - 42, 120 + slide, 70, 440, "#2a1d34");
    for (const side of [-37, -5]) {
      kit.box(ctx, x + side, 126 + slide, 28, 440, "#a5704a");
      kit.box(ctx, x + side, 126 + slide, 6, 440, "#d39b62");
      kit.box(ctx, x + side, 220 + slide, 28, 4, "#2a1d34");
    }
    kit.box(ctx, x - 48, 112 + slide, 82, 9, BRASS);
    kit.glow(ctx, x - 7, 84 + slide, 64, LAMP_LIGHT, 0.8);
    ctx.beginPath();
    kit.oval(ctx, x - 7, 84 + slide, 13, 10);
    ctx.fillStyle = "#ffe2a4";
    ctx.fill();
  }

  // A heavy velvet curtain with a gold rope: now comes the show!
  function drawCurtain(ctx, view, x, t) {
    const slide = kit.layerY(view, 0.6);
    for (let i = 0; i < 10; i++) {
      const sway = Math.sin(t * 0.9 + i * 0.7) * 1.4;
      kit.box(ctx, x - 96 + i * 19 + sway, 0, 21, view.h, i % 2 ? "#6f2349" : "#58193d");
      kit.box(ctx, x - 93 + i * 19 + sway, 0, 4, view.h, "#9a3d68");
    }
    ctx.beginPath();
    for (let i = 0; i < 5; i++) kit.oval(ctx, x - 78 + i * 39, 18 + slide, 21, 34);
    ctx.fillStyle = "#7f2b55";
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 16; i++) ctx.rect(x - 96 + i * 12.3, 46 + slide + Math.abs(Math.sin(i * 1.26)) * 7, 5, 10);
    ctx.fillStyle = BRASS;
    ctx.fill();
    kit.box(ctx, x - 98, 236 + slide, 196, 8, BRASS);
    kit.box(ctx, x - 98, 236 + slide, 196, 2.4, "#ffe0a0");
    kit.box(ctx, x + 26, 244 + slide, 9, 34, "#c98f30");
    ctx.beginPath();
    kit.circle(ctx, x + 30.5, 242 + slide, 9);
    ctx.fillStyle = "#f2c560";
    ctx.fill();
  }


  // ==========================================================
  //  3. NEW LOOKS FOR THINGS
  // ==========================================================

  // Platforms are glowing ceiling panels on thin wires. A swinging lamp draws itself.
  function drawLightPanel(ctx, p, theme, t) {
    if (p.isLamp) return;
    const w = Math.max(40, p.w);
    const glass = p.moving ? BLUE : kit.pick([AMBER, MINT, AMBER], Math.round(p.homeX || 0), 671);
    const light = p.moving ? "120, 165, 240" : glass === MINT ? "150, 225, 190" : LAMP_LIGHT;
    kit.begin(ctx, p.x, p.y);
    kit.glow(ctx, w / 2, 16, w * 0.62, light, 0.32 + 0.05 * Math.sin((t || 0) * 2 + w));
    for (const x of [9, w - 9]) {
      kit.line(ctx, x, -76, x, 0, 1.6, "rgba(255, 230, 190, 0.4)");
      if (p.moving) kit.inked(ctx, function () { kit.star(ctx, x, 17, 8, 8, 5.6, (t || 0) * 3); }, BRASS, 2.2, NIGHT);
    }
    const count = Math.max(2, Math.round(w / 27)), each = (w - 6) / count;
    kit.toy(ctx, function () { kit.roundBox(ctx, 0, 0, w, 16, 4); }, BRASS, 3, NIGHT, function () {
      for (let i = 0; i < count; i++) {
        const x = 3 + i * each + 1.4;
        kit.box(ctx, x, 4.5, each - 2.8, 8.5, glass);
        kit.box(ctx, x, 4.5, (each - 2.8) * 0.45, 8.5, kit.lighter(glass, 0.42));
      }
      kit.box(ctx, 0, 1.4, w, 2.2, "#fff0c0");
      kit.box(ctx, 0, 12.6, w, 4, kit.SHADOW);
    });
    ctx.restore();
  }

  // A hand drum. Its skin throws you up. Boom!
  function drawDrum(ctx, s, t) {
    const press = Math.max(0, Math.min(1, s.squash || 0));
    const shake = Math.sin((t || 0) * 45) * 2.4 * press;
    kit.begin(ctx, s.x, s.y);
    kit.toy(ctx, function () { kit.polygon(ctx, [-31, -23, 31, -23, 23, 0, -23, 0]); }, "#c2502f", 3, NIGHT, function () {
      kit.box(ctx, -32, -7, 64, 4, BRASS);
      for (let i = 0; i < 6; i++) {                       // the zigzag rope
        kit.line(ctx, -30 + i * 10, -20, -25 + i * 10, -8, 2, CREAM);
        kit.line(ctx, -25 + i * 10, -8, -20 + i * 10, -20, 2, CREAM);
      }
      kit.box(ctx, 12, -24, 20, 25, kit.SHADOW);
    });
    kit.toy(ctx, function () { kit.oval(ctx, 0, -23 + press * 5, 33 + press * 2, 6.5); }, "#fbe6c2", 3, NIGHT, function () {
      ctx.beginPath();
      kit.oval(ctx, shake, -22 + press * 7, 17, 3);
      ctx.fillStyle = "#e3bb86";
      ctx.fill();
      kit.box(ctx, -22, -28 + press * 5, 26, 2, "#ffffff");
    });
    if (press > 0.05) {                                   // little boom lines
      ctx.globalAlpha *= press;
      for (const side of [-1, 1]) for (let k = 0; k < 2; k++) kit.line(ctx, side * (40 + k * 8), -30 - k * 4, side * (47 + k * 8), -38 - k * 4, 3, "#ffe7ac");
    }
    ctx.restore();
  }

  // A striped hat box with a ribbon. Is there a hat inside?
  function drawHatBox(ctx, b) {
    const w = b.w, h = b.h;
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, function () { kit.roundBox(ctx, 3, 9, w - 6, h - 10, 3); }, "#f6dcc4", 3, NIGHT, function () {
      for (let i = 0; i < 4; i++) kit.box(ctx, 6 + i * 10, 8, 5, h, "#c4527a");
      kit.box(ctx, w * 0.74, 8, w * 0.3, h, kit.SHADOW);
      kit.box(ctx, 0, h - 6, w, 6, kit.SHADOW);
      kit.box(ctx, 0, 13, w, 3, kit.SHADOW);
    });
    kit.toy(ctx, function () { kit.roundBox(ctx, 1, 1, w - 2, 12, 4); }, WINE, 3, NIGHT, function () {
      kit.box(ctx, 0, 2, w, 2.4, "#df86a8");
      kit.box(ctx, w * 0.74, 0, w * 0.3, 14, kit.SHADOW);
    });
    kit.box(ctx, w / 2 - 3, 4, 6, h - 7, BRASS);
    for (const side of [-1, 1]) {
      kit.inked(ctx, function () { kit.polygon(ctx, [w / 2, 19, w / 2 + side * 11, 13, w / 2 + side * 11, 26]); }, "#ffd36b", 2, NIGHT);
    }
    kit.inked(ctx, function () { kit.circle(ctx, w / 2, 19.5, 3.4); }, BRASS, 2, NIGHT);
    ctx.restore();
  }

  // Walls are banquet tables: a white cloth, a sarape runner and yellow roses.
  function drawBanquetTable(ctx, b) {
    const w = b.w, h = b.h, runner = Math.min(44, w * 0.4);
    kit.begin(ctx, b.x, b.y);
    kit.toy(ctx, function () { kit.roundBox(ctx, 0, 0, w, h, 5); }, "#f3e6de", 3, NIGHT, function () {
      for (let x = 12; x < w; x += 24) {
        ctx.beginPath();
        kit.polygon(ctx, [x, 14, x + 7, h, x - 5, h]);
        ctx.fillStyle = "#cdbac3";
        ctx.fill();
      }
      const each = runner / 6;
      for (let i = 0; i < 6; i++) kit.box(ctx, (w - runner) / 2 + i * each, 0, each + 0.5, h - 44, SARAPE[i]);
      for (let i = 0; i < 9; i++) kit.box(ctx, (w - runner) / 2 + i * runner / 9 + 1, h - 44, 2, 7, "#fff8ee");
      kit.box(ctx, w - 13, 0, 13, h, kit.SHADOW);
      kit.box(ctx, 0, 8, w, 3, kit.SHADOW);
      kit.box(ctx, 0, 1.5, w, 3.5, "#ffffff");
    });
    for (const x of [14, w - 14]) {
      kit.inked(ctx, function () { kit.oval(ctx, x - 8, 19, 6, 3.4); kit.oval(ctx, x + 8, 19, 6, 3.4); }, LEAF, 2, NIGHT);
      drawInkedRose(ctx, x, 16, 7);
    }
    ctx.restore();
  }

  function drawInkedRose(ctx, x, y, size) {
    kit.inked(ctx, function () { kit.circle(ctx, x, y, size); }, YELLOW, 2.2, NIGHT);
    paintRose(ctx, x, y, size - 0.8, YELLOW);
  }

  // The hidden treasures: rolled mats, all dressed up with a satin bow tie.
  const MATS = [
    { mat: "#2f9d7a", stripe: "#bdf0d4", inside: "#1f7a60" },
    { mat: "#d5406a", stripe: "#ffc2cf", inside: "#a02a4e" },
    { mat: "#4c79d8", stripe: "#cfe0ff", inside: "#3557a8" }
  ];

  function drawFancyMat(ctx, m, t) {
    const time = t || 0, look = MATS[(m.i || 0) % 3];
    kit.begin(ctx, m.x, m.y + Math.sin(time * 2.2 + (m.i || 0)) * 2.5);
    kit.glow(ctx, 0, 0, 36, "255, 226, 170", 0.4);
    ctx.save();
    ctx.rotate(-0.32);
    kit.toy(ctx, function () { kit.roundBox(ctx, -21, -10, 40, 20, 9); }, look.mat, 3, NIGHT, function () {
      for (const x of [-14, 5]) kit.box(ctx, x, -11, 3.4, 22, look.stripe);
      kit.box(ctx, -22, 4, 44, 8, kit.SHADOW);
      kit.box(ctx, -17, -7.4, 28, 2.4, kit.SHINE);
    });
    // the rolled end, a little spiral
    kit.inked(ctx, function () { kit.oval(ctx, 16, 0, 7, 10); }, look.stripe, 3, NIGHT);
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const angle = i * 0.72, far = 1 + i * 0.42;
      ctx.lineTo(16 + Math.cos(angle) * far * 0.66, Math.sin(angle) * far);
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = look.inside;
    ctx.stroke();
    // the bow tie
    for (const side of [-1, 1]) kit.inked(ctx, function () { kit.polygon(ctx, [-4, 0, -4 + side * 9, -7, -4 + side * 9, 7]); }, "#2a1c3a", 1.8, "#ffd98a");
    kit.inked(ctx, function () { kit.circle(ctx, -4, 0, 2.6); }, BRASS, 1.6, NIGHT);
    ctx.restore();
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const angle = time * 0.8 + i * kit.TAU / 3, size = 3.4 + 2 * Math.sin(time * 4 + i * 2);
      kit.star(ctx, Math.cos(angle) * 27, Math.sin(angle) * 24, 4, size, size * 0.3, 0);
    }
    ctx.fillStyle = "#fffbe0";
    ctx.fill();
    ctx.restore();
  }

  // ---------- the goal: a brass dinner bell under an arch of roses and lamps ----------

  function drawDinnerBell(ctx, b, t) {
    const time = t || 0, ring = Math.max(0, Math.min(1, b.ring || 0));
    kit.begin(ctx, b.x, b.y);
    kit.glow(ctx, 0, -96, 130, LAMP_LIGHT, 0.4 + 0.3 * ring);
    drawArch(ctx);
    for (const side of [-1, 1]) drawArchLamp(ctx, side * 43, -138, Math.sin(time * 1.6 + side) * 0.07 * (1 + ring * 3));
    drawBrassBell(ctx, Math.sin(time * 11) * 0.42 * ring + Math.sin(time * 1.3) * 0.02);
    if (ring > 0.02) drawDong(ctx, time, ring);
    ctx.restore();
  }

  function traceArch(ctx) {
    ctx.beginPath();
    ctx.moveTo(-74, -4);
    ctx.lineTo(-74, -118);
    ctx.bezierCurveTo(-74, -212, 74, -212, 74, -118);
    ctx.lineTo(74, -4);
  }

  function drawArch(ctx) {
    for (const [width, color] of [[12, NIGHT], [6.4, BRASS]]) {
      traceArch(ctx);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    for (const x of [-74, 74]) {
      kit.toy(ctx, function () { kit.roundBox(ctx, x - 16, -22, 32, 22, 4); }, WINE, 3, NIGHT, function () {
        kit.box(ctx, x + 6, -22, 12, 22, kit.SHADOW);
        kit.box(ctx, x - 14, -20, 26, 2.4, "#df86a8");
      });
    }
    // leaves first, then roses, all along the arch
    for (let i = 0; i < 17; i++) {
      const [x, y] = archSpot(i / 16);
      kit.inked(ctx, function () { kit.oval(ctx, x - 7, y + 4, 8, 4.4); kit.oval(ctx, x + 7, y - 4, 8, 4.4); }, i % 2 ? LEAF : "#6aa65e", 2, NIGHT);
    }
    for (let i = 0; i < 12; i++) {
      const [x, y] = archSpot((i + 0.5) / 12);
      drawInkedRose(ctx, x, y, i % 3 === 1 ? 9 : 7);
    }
  }

  // A spot on the arch. 0 is the left side, 1 is the right side.
  function archSpot(part) {
    const p = 0.03 + part * 0.94, rest = 1 - p;
    const edge = rest * rest * rest + 3 * rest * rest * p, top = 3 * rest * p;
    return [-74 * edge + 74 * (1 - edge), -118 - 94 * top];
  }

  function drawArchLamp(ctx, x, y, swing) {
    ctx.save();
    ctx.translate(x, y - 38);
    ctx.rotate(swing);
    kit.line(ctx, 0, 0, 0, 40, 2.4, NIGHT);
    ctx.translate(0, 38);
    kit.glow(ctx, 0, 11, 34, LAMP_LIGHT, 0.7);
    paintBasket(ctx, 1, 17, "#dca04e");
    ctx.beginPath();
    traceBasket(ctx, 1, 17);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = NIGHT;
    ctx.stroke();
    ctx.restore();
  }

  function drawBrassBell(ctx, swing) {
    ctx.save();
    ctx.translate(0, -160);
    ctx.rotate(swing);
    kit.inkedLine(ctx, 0, -25, 0, 14, 4, WINE);
    kit.inkedLine(ctx, 0, 60, -swing * 34, 94, 3, "#8a5a2c");
    kit.inked(ctx, function () { kit.circle(ctx, -swing * 34, 97, 6.5); }, "#a96a26", 3, NIGHT);
    kit.toy(ctx, function () {
      ctx.moveTo(-10, 14);
      ctx.bezierCurveTo(-34, 22, -24, 58, -38, 82);
      ctx.lineTo(38, 82);
      ctx.bezierCurveTo(24, 58, 34, 22, 10, 14);
      ctx.closePath();
    }, "#f7bd35", 3, NIGHT, function () {
      ctx.beginPath();
      kit.polygon(ctx, [9, 10, 15, 84, 46, 84, 46, 10]);
      ctx.fillStyle = "#cf861d";
      ctx.fill();
      kit.line(ctx, -16, 30, -23, 66, 4.6, "#fff2b8");
      kit.box(ctx, -40, 66, 80, 3, "#a96a26");
      kit.box(ctx, -40, 30, 80, 2, "#a96a26");
      // a tiny fork and spoon: dinner time!
      kit.line(ctx, -6, 40, -6, 60, 3, "#8a4f16");
      for (const x of [-9, -6, -3]) kit.line(ctx, x, 37, x, 43, 1.4, "#8a4f16");
      kit.line(ctx, 6, 46, 6, 60, 3, "#8a4f16");
      ctx.beginPath();
      kit.oval(ctx, 6, 41, 3.6, 5);
      ctx.fillStyle = "#8a4f16";
      ctx.fill();
    });
    kit.inked(ctx, function () { kit.roundBox(ctx, -42, 78, 84, 9, 4.5); }, "#ffd05a", 3, NIGHT);
    kit.inked(ctx, function () { kit.circle(ctx, 0, 13, 7); }, "#ffd05a", 3, NIGHT);
    ctx.restore();
  }

  // Curved lines fly away from the bell: DONG!
  function drawDong(ctx, time, ring) {
    ctx.globalAlpha *= ring;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff3bd";
    for (let i = 0; i < 3; i++) {
      const size = 56 + ((time * 1.6 + i / 3) % 1) * 62;
      for (const middle of [0, Math.PI]) {
        ctx.beginPath();
        ctx.arc(0, -106, size, middle - 0.6, middle + 0.6);
        ctx.stroke();
      }
    }
  }

  Art.addTheme("gala", colors, buildLayers, { front: drawPlaces }, {
    platform: drawLightPanel, spring: drawDrum, crate: drawHatBox, wall: drawBanquetTable, marble: drawFancyMat, bell: drawDinnerBell
  });


  // ==========================================================
  //  4. THE MIRROR FLOOR
  //  It is a gadget that only draws: soft streaks of light on
  //  the dark floor. polishFloor() lays it under the whole level.
  // ==========================================================

  const SHINE_COLORS = [
    ["140, 170, 240", "255, 190, 96", "255, 214, 140"],     // courtyard: evening blue and bulbs
    ["255, 176, 84", "255, 200, 110", "240, 150, 80"],      // dinner room: all amber
    ["255, 190, 96", "143, 224, 184", "120, 165, 240"]      // fashion show: amber, mint, blue
  ];
  const streakPictures = {};

  GADGETS.mirrorFloor = {
    layer: "front",
    update() {},
    draw(ctx, g, t) {
      ctx.save();
      const strength = ctx.globalAlpha;
      for (const streak of g.streaks) {
        ctx.globalAlpha = strength * streak.bright * (0.82 + 0.18 * Math.sin(t * 1.2 + streak.x));
        ctx.drawImage(streakPicture(streak.color), streak.x - streak.wide / 2, streak.y + 3, streak.wide, streak.tall);
      }
      ctx.restore();
    }
  };

  // One soft streak: bright on top, gone at the bottom. Painted once for each color.
  function streakPicture(rgb) {
    if (streakPictures[rgb]) return streakPictures[rgb];
    streakPictures[rgb] = kit.hiddenCanvas(16, 64, 1, function (pen) {
      for (let x = 0; x < 16; x++) {
        const middle = Math.sin(Math.PI * (x + 0.5) / 16), fade = pen.createLinearGradient(0, 0, 0, 64);
        fade.addColorStop(0, "rgba(" + rgb + ", " + (0.9 * middle).toFixed(2) + ")");
        fade.addColorStop(0.35, "rgba(" + rgb + ", " + (0.4 * middle).toFixed(2) + ")");
        fade.addColorStop(1, "rgba(" + rgb + ", 0)");
        pen.fillStyle = fade;
        pen.fillRect(x, 0, 1, 64);
      }
    });
    return streakPictures[rgb];
  }

  function polishFloor(t) {
    for (const piece of t.pieces) {
      if (piece.kind === "gap") continue;
      for (let from = piece.x0 + 18; from < piece.x1 - 30; from += 260) {
        const to = Math.min(piece.x1 - 18, from + 260), streaks = [];
        for (let x = from + 12; x < to - 8; x += 44) streaks.push(makeStreak(t, x));
        t.gadgets.push({ x: (from + to) / 2, up: 0, edgeY: piece.y0, kind: "mirrorFloor", clock: 0, streaks: streaks });
      }
    }
  }

  function makeStreak(t, x) {
    const place = x < hallDoor ? 0 : x < curtain ? 1 : 2;
    return {
      x: x, y: groundAt(t, x), color: kit.pick(SHINE_COLORS[place], Math.round(x), 681),
      wide: 12 + kit.hash(x, 682) * 26, tall: 70 + kit.hash(x, 683) * 90, bright: 0.14 + kit.hash(x, 684) * 0.22
    };
  }


  // ==========================================================
  //  5. SWING LAMP: a big basket lamp on a long cord
  //  Its top is flat. Stand on it and ride across a gap.
  //  "at" and "up" are where its top hangs when it is still.
  //  Options: swing (how far it goes each way), seconds (there and back),
  //           cord (how long), start (0 to 1, where in the swing it begins)
  // ==========================================================

  GADGETS.swingLamp = {
    layer: "back",

    update(world, g, h, dt) {
      if (!g.top) hangLamp(world, g);
      const top = g.top, oldX = top.x, oldY = top.y;
      const spot = lampSpot(g);
      top.x = top.homeX = spot.x - top.w / 2;
      top.y = top.homeY = spot.y;
      top.dx = top.x - oldX;                // the hero rides along with these two numbers
      top.dy = top.y - oldY;
      givePush(g, h, top.dx / dt);

      const on = h.standingOn === top;
      if (on && !g.wasOn) { g.dip = 1; Sound.play("tick"); }
      g.wasOn = on;
      g.dip = Math.max(0, (g.dip || 0) - dt * 3);
      g.lit = Math.max(0, Math.min(1, (g.lit || 0) + (on ? 4 : -1.5) * dt));
    },

    draw(ctx, g, t) { if (g.top) drawSwingLamp(ctx, g, t); }
  };

  function hangLamp(world, g) {
    g.cord = g.cord || 330;
    g.swing = g.swing || 80;
    g.seconds = g.seconds || 3.6;
    const spot = lampSpot(g), w = g.wide || LAMP_WIDE;
    g.top = { x: spot.x - w / 2, y: spot.y, w: w, homeX: spot.x - w / 2, homeY: spot.y,
              slideX: 0, slideY: 0, seconds: 1, dx: 0, dy: 0, moving: true, isLamp: true };
    world.platforms.push(g.top);
  }

  // Where is the lamp right now? It moves on a piece of a circle around its hook.
  function lampSpot(g) {
    const most = Math.asin(Math.min(0.9, g.swing / g.cord));
    g.lean = most * Math.sin((g.clock / g.seconds + (g.start || 0)) * Math.PI * 2);
    return { x: g.x + Math.sin(g.lean) * g.cord, y: g.y - g.cord + Math.cos(g.lean) * g.cord };
  }

  // Jump off while it swings your way, and you fly farther.
  function givePush(g, h, speed) {
    const justJumped = g.wasOn && !h.onGround && h.vy < -300;
    if (justJumped && speed * h.vx > 0) h.vx += speed * LAMP_PUSH;
  }

  let lampPicture = null;      // the basket under the flat top, painted once

  function paintSwingBasket(pen) {
    pen.translate(70, 4);
    pen.beginPath();
    pen.moveTo(-50, 0);
    pen.bezierCurveTo(-48, 34, -30, 54, 0, 56);
    pen.bezierCurveTo(30, 54, 48, 34, 50, 0);
    pen.closePath();
    pen.save();
    pen.clip();
    kit.box(pen, -60, -4, 120, 70, "#dc9d48");
    pen.beginPath();
    for (let k = -12; k <= 12; k++) {
      pen.moveTo(k * 11 - 22, 0);
      pen.lineTo(k * 11 + 22, 60);
      pen.moveTo(k * 11 + 22, 0);
      pen.lineTo(k * 11 - 22, 60);
    }
    pen.lineWidth = 2;
    pen.strokeStyle = "#9a5f2a";
    pen.stroke();
    for (const y of [16, 36]) kit.box(pen, -60, y, 120, 4, "#a96b30");
    kit.glow(pen, -4, 22, 42, "255, 238, 180", 0.85);
    kit.box(pen, 24, -4, 40, 70, kit.SHADOW);
    pen.restore();
    pen.lineWidth = 3;
    pen.strokeStyle = NIGHT;
    pen.stroke();
  }

  function drawSwingLamp(ctx, g, t) {
    if (!lampPicture) lampPicture = kit.hiddenCanvas(140, 68, 2, paintSwingBasket);
    const w = g.top.w, x = g.top.x + w / 2, y = g.top.y + g.dip * 4;
    const lit = g.lit || 0, hookY = g.y - g.cord;
    kit.begin(ctx, 0, 0);
    // the cord, then two strings that hold the tray like a swing
    const knotX = g.x + Math.sin(g.lean) * (g.cord - 104), knotY = hookY + Math.cos(g.lean) * (g.cord - 104);
    kit.inkedLine(ctx, g.x, hookY, knotX, knotY, 2.4, "#d8a35a");
    for (const side of [-1, 1]) kit.inkedLine(ctx, knotX, knotY, x + side * (w / 2 - 6), y + 3, 1.8, "#d8a35a");
    kit.inked(ctx, function () { kit.circle(ctx, knotX, knotY, 5); }, BRASS, 2.4, NIGHT);
    kit.inked(ctx, function () { kit.roundBox(ctx, g.x - 15, hookY - 8, 30, 9, 4); }, BRASS, 2.4, NIGHT);

    ctx.translate(x, y);
    kit.glow(ctx, 0, 30, 92 + lit * 26, LAMP_LIGHT, 0.5 + 0.35 * lit);
    ctx.save();
    ctx.translate(0, 8);
    ctx.rotate(-g.lean * 0.5);                           // the basket leans, the top stays flat
    ctx.drawImage(lampPicture, -70 * w / LAMP_WIDE, -4, 140 * w / LAMP_WIDE, 68);
    kit.inkedLine(ctx, 0, 57, Math.sin(t * 3 + g.x) * 2, 70, 3, WINE);
    ctx.restore();
    // leaves peek out under the tray
    kit.inked(ctx, function () { for (let i = 0; i < 6; i++) kit.oval(ctx, -w * 0.42 + i * w * 0.168, 13 + (i % 2) * 3, 8, 4.4); }, LEAF, 2, NIGHT);
    kit.toy(ctx, function () { kit.roundBox(ctx, -w / 2, 0, w, 11, 5); }, BRASS, 3, NIGHT, function () {
      kit.box(ctx, -w / 2, 1.4, w, 2.6, "#fff0b8");
      kit.box(ctx, -w / 2, 7, w, 5, kit.SHADOW);
      kit.box(ctx, w / 2 - 14, 0, 14, 12, kit.SHADOW);
    });
    ctx.restore();
  }


  // ==========================================================
  //  6. RUNWAY: a shiny catwalk, just for fun
  //  Lights switch on under your feet. Jump or spin for stars!
  //  Put it on flat ground. "at" is its left end. Option: wide
  // ==========================================================

  const LIGHT_GAP = 52;        // pixels from one footlight to the next
  const FOOTLIGHTS = [[AMBER, LAMP_LIGHT], [MINT, "150, 225, 190"], [BLUE, "120, 165, 240"]];

  GADGETS.runway = {
    layer: "front",

    update(world, g, h, dt) {
      g.wide = g.wide || 480;
      if (!g.lights) { g.lights = new Array(Math.floor(g.wide / LIGHT_GAP)).fill(0); g.seen = new Set(); g.stars = []; }
      g.lights = g.lights.map(function (light) { return Math.max(0, light - dt * 0.8); });
      for (const star of g.stars) star.age += dt;
      g.stars = g.stars.filter(function (star) { return star.age < 0.55; });

      const above = h.x > g.x && h.x < g.x + g.wide && h.y > g.y - 260 && h.y < g.y + 6;
      const on = above && h.onGround && !h.standingOn;
      if (on) switchOnLight(world, g, h);
      const jumped = g.wasOn && !h.onGround && h.vy < -300;
      const spun = above && h.spinning && !g.wasSpinning;
      if (jumped || spun) popStars(g, h);
      g.wasOn = on;
      g.wasSpinning = h.spinning;
    },

    draw(ctx, g, t) { if (g.lights) drawRunway(ctx, g, t); }
  };

  function switchOnLight(world, g, h) {
    const number = Math.min(g.lights.length - 1, Math.floor((h.x - g.x) / g.wide * g.lights.length));
    g.lights[number] = 1;
    g.seen.add(number);
    if (g.bravo || g.seen.size < g.lights.length) return;
    g.bravo = true;                                      // you lit every single one
    Sound.play("chime");
    say(world, h.x, g.y - 120, "What a walk!");
    dropCoins(world, h.x, g.y - 110, 8);
  }

  function popStars(g, h) {
    if (g.stars.length > 6) return;
    Sound.play("pop");
    for (let i = 0; i < 3; i++) {
      g.stars.push({ x: h.x + (i - 1) * 62 + (Math.random() - 0.5) * 30, y: h.y - 74 - Math.random() * 66, age: -i * 0.09, size: 15 + Math.random() * 9 });
    }
  }

  function drawRunway(ctx, g, t) {
    const w = g.wide, each = w / g.lights.length;
    kit.begin(ctx, g.x, g.y);
    g.lights.forEach(function (light, i) {                // beams of light, only where a lamp is on
      if (light < 0.03) return;
      const x = (i + 0.5) * each;
      ctx.beginPath();
      kit.polygon(ctx, [x - 7, 4, x + 7, 4, x + 34, -120, x - 34, -120]);
      ctx.fillStyle = "rgba(" + FOOTLIGHTS[i % 3][1] + ", " + (0.17 * light).toFixed(3) + ")";
      ctx.fill();
    });
    kit.toy(ctx, function () { kit.roundBox(ctx, 0, 0, w, 19, 5); }, "#20142f", 3, NIGHT, function () {
      for (let i = 0; i * 37 < w; i++) {                  // the shine
        const [color] = FOOTLIGHTS[i % 3];
        ctx.globalAlpha = 0.3 + 0.1 * Math.sin(t * 1.5 + i);
        ctx.beginPath();
        kit.polygon(ctx, [i * 37, 4, i * 37 + 16, 4, i * 37 + 8, 20, i * 37 - 8, 20]);
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      kit.box(ctx, 0, 1.5, w, 2.6, "#fff1cf");
    });
    g.lights.forEach(function (light, i) { drawFootlight(ctx, (i + 0.5) * each, 20, light, FOOTLIGHTS[i % 3]); });
    ctx.restore();
    for (const star of g.stars) drawFlashStar(ctx, star);
  }

  function drawFootlight(ctx, x, y, light, [color, rgb]) {
    if (light > 0.03) kit.glow(ctx, x, y - 3, 30, rgb, light);
    kit.inked(ctx, function () { ctx.arc(x, y, 7, Math.PI, 0); ctx.closePath(); }, light > 0.4 ? "#fff6d8" : kit.mix(color, "#3a2850", 0.5), 2.2, NIGHT);
    kit.box(ctx, x - 9, y, 18, 3.4, BRASS);
  }

  function drawFlashStar(ctx, star) {
    if (star.age <= 0) return;
    const pop = Math.sin(Math.PI * star.age / 0.55);
    ctx.save();
    kit.glow(ctx, star.x, star.y, star.size * 2, "255, 244, 210", pop * 0.7);
    ctx.beginPath();
    kit.star(ctx, star.x, star.y, 4, star.size * pop, star.size * pop * 0.22, star.age);
    ctx.fillStyle = "#fffdf0";
    ctx.fill();
    ctx.restore();
  }


  // ==========================================================
  //  7. FLASHITO: a wind-up camera on three tiny legs
  //  It hops, stops, blinks a warning, then FLASH! The flash only
  //  pushes you back. Touching it hurts. Bop it from above.
  // ==========================================================

  const MOODS = { hop: HOP_TIME, aim: AIM_TIME, flash: FLASH_TIME, rest: REST_TIME };
  const NEXT_MOOD = { hop: "aim", aim: "flash", flash: "rest", rest: "hop" };

  BADDIES.flashito = {
    wide: 38, tall: 50, flies: false,

    move(world, e, h, dt) {
      e.mood = e.mood || "hop";
      e.moodTime = (e.moodTime || 0) + dt;
      if (e.mood === "hop" || e.air) hopAlong(world, e, dt);
      else e.y = groundAt(world, e.x) ?? e.homeY;
      if (e.mood === "flash" && !e.pushed) pushWithFlash(world, e, h);
      if (e.moodTime > MOODS[e.mood] && !e.air) startNextMood(e, h);
    },

    draw: drawFlashito
  };

  function startNextMood(e, h) {
    const near = Math.abs(h.x - e.x) < 520;
    e.mood = NEXT_MOOD[e.mood];
    e.moodTime = 0;
    if (e.mood === "aim") {
      e.dir = h.x < e.x ? -1 : 1;                        // look at the hero, then stay that way
      e.pushed = false;
      if (near) Sound.play("tick");
    }
    if (e.mood === "flash" && near) Sound.play("pop");
  }

  function hopAlong(world, e, dt) {
    const ground = groundAt(world, e.x) ?? e.homeY;
    if (!e.air) {
      turnAtEdges(world, e);
      e.air = true;
      e.vy = -250;
    }
    e.vy += 1500 * dt;
    e.x += e.dir * 78 * dt;
    e.y += e.vy * dt;
    if (e.vy > 0 && e.y >= ground) { e.y = ground; e.air = false; }
  }

  // The flash is a wide cone in front of the camera. It pushes only once.
  function pushWithFlash(world, e, h) {
    const away = (h.x - e.x) * e.dir;
    const high = Math.abs((h.y - 22) - (e.y - 34));
    if (away < 0 || away > FLASH_REACH || high > 26 + away * 0.22) return;
    if (h.hurt || world.won) return;
    e.pushed = true;
    h.spinning = h.winding = h.drilling = false;
    if (h.onGround) h.speed = e.dir * FLASH_PUSH;
    else h.vx = e.dir * FLASH_PUSH * 0.8;
    Sound.play("whoosh");
    puff(world, h.x, h.y - 18, 6, e.dir);
  }

  function drawFlashito(ctx, e, t) {
    const mood = e.dancing ? "hop" : e.mood || "hop", part = Math.min(1, (e.moodTime || 0) / MOODS[mood]);
    const dir = e.dir < 0 ? -1 : 1;
    kit.begin(ctx, e.x, e.y);
    ctx.scale(dir, 1);
    if (mood === "aim" || mood === "flash") drawFlashCone(ctx, mood, part);
    drawTripod(ctx, e.air);
    ctx.translate(mood === "aim" ? Math.sin(t * 50) * 0.7 * part : 0, mood === "rest" ? 2 + Math.sin(t * 5) : 0);
    ctx.rotate(mood === "aim" ? 0.05 * part : mood === "flash" ? -0.12 * (1 - part) : 0);
    kit.windUpKey(ctx, -19, -32, -Math.PI / 2, t * (mood === "aim" ? 14 : 4));
    drawFlashLamp(ctx, mood, part, t);
    drawCameraBody(ctx, dir);
    drawCameraEye(ctx, mood, t);
    ctx.restore();
  }

  // First a faint cone says "stand back". Then it is bright for a moment.
  function drawFlashCone(ctx, mood, part) {
    const bright = mood === "aim" ? 0.05 + 0.13 * part : 0.62 * (1 - part);
    const reach = mood === "aim" ? FLASH_REACH * (0.4 + 0.6 * part) : FLASH_REACH;
    ctx.beginPath();
    kit.polygon(ctx, [12, -46, reach, -66 - reach * 0.12, reach * 1.05, -34, reach, -2, 12, -26]);
    ctx.fillStyle = "rgba(255, 240, 190, " + bright.toFixed(3) + ")";
    ctx.fill();
  }

  function drawTripod(ctx, inAir) {
    const spread = inAir ? 8 : 14;
    for (const x of [-spread, 1, spread]) {
      kit.inkedLine(ctx, x * 0.35, -18, x, -3, 3, "#d9cfe2");
      kit.inked(ctx, function () { kit.oval(ctx, x + 1, -2.4, 4.6, 2.6); }, BRASS, 2, NIGHT);
    }
  }

  function drawCameraBody(ctx, dir) {
    kit.toy(ctx, function () { kit.roundBox(ctx, -18, -44, 34, 28, 6); }, "#e8604f", 3, NIGHT, function () {
      kit.box(ctx, -19, -27, 36, 5, CREAM);
      if (dir > 0) kit.box(ctx, 8, -45, 10, 30, kit.SHADOW);       // the light always comes from the left
      else kit.box(ctx, -19, -45, 10, 30, kit.SHADOW);
      kit.box(ctx, -19, -20, 36, 6, kit.SHADOW);
      kit.box(ctx, -14, -41.5, 24, 2.4, "#ffc0ae");
    });
    kit.rivet(ctx, -13, -21, 1.6);
    kit.rivet(ctx, 11, -21, 1.6);
  }

  // The big round lens is its eye. It gets sleepy after a flash.
  function drawCameraEye(ctx, mood, t) {
    kit.inked(ctx, function () { kit.circle(ctx, 9, -31, 11); }, "#cfc4da", 3, NIGHT);
    kit.grumpyEye(ctx, 9, -31, 7.4, mood !== "rest");
    if (mood !== "rest") return;
    kit.inked(ctx, function () { ctx.arc(9, -31, 7.8, Math.PI * 1.02, -0.06); ctx.closePath(); }, "#e8604f", 2, NIGHT);
    for (let i = 0; i < 2; i++) {                                   // a puff of smoke from the lamp
      const rise = (t * 0.8 + i / 2) % 1;
      ctx.beginPath();
      kit.circle(ctx, -3 + Math.sin(rise * 5 + i) * 4, -62 - rise * 22, 3 + rise * 4);
      ctx.fillStyle = "rgba(235, 226, 245, " + (0.5 * (1 - rise)).toFixed(3) + ")";
      ctx.fill();
    }
  }

  function drawFlashLamp(ctx, mood, part, t) {
    const charge = mood === "aim" ? part : mood === "flash" ? 1 : 0;
    if (charge > 0) kit.glow(ctx, -3, -54, 18 + charge * 26, "255, 240, 190", 0.35 + 0.5 * charge);
    kit.inkedLine(ctx, -3, -44, -3, -50, 4, BRASS);
    kit.inked(ctx, function () { kit.roundBox(ctx, -14, -62, 22, 14, 4); }, "#8b7ba6", 2.6, NIGHT);
    kit.inked(ctx, function () { kit.roundBox(ctx, -10.5, -59, 15, 8, 2.5); }, kit.mix("#c9b98f", "#fffbe8", Math.round(charge * 5) / 5), 1.6, NIGHT);
    const warn = mood === "aim" && Math.sin(t * 24) > -0.2;
    kit.inked(ctx, function () { kit.circle(ctx, -13, -47, 3); }, warn ? "#ff4d4d" : "#7a2f3a", 1.8, NIGHT);
  }


  // ==========================================================
  //  8. THE LEVEL: courtyard, dinner, fashion show
  // ==========================================================

  addLevel({
    id: "gala", world: "Studio Story", order: 6, name: "Gala Night", year: "September 2026",
    card: "One fancy night of dinner, music and a fashion show, to raise money for the studio.",
    theme: "gala", music: "gala",

    build(t) {
      // ----- the courtyard: a first ride, low and safe -----
      t.flat(660);
      t.coinRow(5, 260);
      t.crates(540, 1, 1);
      t.up(240, 60);
      t.coinRow(4, 40);
      t.flat(560);
      t.sign(80, "Hop on the lamp\nfor a ride");
      t.gadget("swingLamp", 310, 84, { swing: 70, seconds: 4 });
      t.coinArc(5, 210, 200, 40, 130);
      t.marble(310, 325);
      t.gap(200);
      t.coinArc(5, -10, 220, 70);

      // ----- the first gap with a lamp -----
      t.flat(520);
      t.power(70, "breath", 60);
      t.platform(150, 90, 130);
      t.coinRow(3, 173, 125);
      t.pinata(400, 165);
      t.gap(370);
      t.gadget("swingLamp", 185, 14, { swing: 85, seconds: 4 });
      t.coinArc(5, 65, 240, 50, 90);

      // ----- meet Flashito, all alone -----
      t.flat(660);
      t.sign(100, "It blinks, then flashes.\nJump over it!");
      t.baddie("flashito", 420, 80);
      t.coinArc(5, 330, 180, 70, 90);
      t.down(240, 70);
      t.coinRow(4, 40);

      // ----- inside: dinner under the basket lamps -----
      hallDoor = t.x;
      t.flat(640);
      t.lantern(110);
      t.power(260, "glide", 60);
      t.wall(370, 160, 70);
      t.coinRow(3, 408, 104);
      t.gap(450);
      t.gadget("swingLamp", 122, 10, { swing: 58, seconds: 3.8 });
      t.gadget("swingLamp", 335, 30, { swing: 58, seconds: 3.8, start: 0.5 });
      t.coinRow(3, 80, 90);
      t.coinRow(3, 293, 110);

      // ----- a drum throws you up to the high panels -----
      t.flat(640);
      t.sign(80, "Drums are bouncy.\nJump on!");
      t.spring(230);
      t.platform(290, 235, 150);
      t.coinRow(3, 323, 270);
      t.platform(480, 318, 110);
      t.marble(535, 360);
      t.up(240, 80);
      t.coinRow(4, 40);
      t.flat(740);
      t.power(100, "beat", 60);
      t.crates(220, 1, 2);
      t.pinata(242, 200);
      t.baddie("flashito", 510, 80);
      t.gap(160);
      t.coinArc(5, -10, 180, 80);
      t.flat(400);
      t.platform(60, 90, 120);
      t.platform(220, 165, 120);
      t.coinRow(3, 238, 200);

      // ----- through the curtain: the fashion show -----
      curtain = t.x;
      t.flat(820);
      t.lantern(66);
      t.sign(212, "Catwalk! Jump and spin\nfor the stars");
      t.gadget("runway", 310, 0, { wide: 468 });
      t.coinArc(9, 350, 390, 60, 50);
      t.ramp(220, 60);
      t.gap(230);
      t.coinArc(6, 0, 230, 70, 110);
      t.flat(620);
      t.power(100, "band", 60);
      t.baddie("flashito", 310, 80);
      t.crates(430, 2, 1);

      // ----- lamp, panel, lamp. Look up in the middle! -----
      t.gap(570);
      t.gadget("swingLamp", 118, 10, { swing: 66, seconds: 3.8 });
      t.platform(242, 50, 100);
      t.marble(292, 285);
      t.gadget("swingLamp", 454, 24, { swing: 56, seconds: 3.8, start: 0.5 });
      t.coinRow(3, 76, 90);
      t.coinRow(3, 412, 105);

      // ----- the big catwalk, with a photographer on it -----
      t.flat(740);
      t.gadget("runway", 90, 0, { wide: 520 });
      t.baddie("flashito", 380, 110);
      t.coinArc(5, 290, 180, 70, 90);
      t.pinata(660, 190);
      t.down(260, 100);
      t.coinRow(5, 40);

      // ----- dinner is served -----
      t.flat(640);
      t.sign(140, "Dinner is served.\nRing the bell!");
      t.coinRow(4, 220);
      t.goal(440);

      polishFloor(t);
    }
  });
})();
