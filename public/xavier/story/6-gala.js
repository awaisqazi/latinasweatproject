// ============================================================
//  STUDIO STORY 6: GALA NIGHT (September 2026)
//  One fancy evening in three places: a garden terrace at the blue hour,
//  a dinner room under a ceiling of basket lamps, and a fashion show.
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
    sky: "#4a5c92",
    skyStops: ["#2c3a70", "#495d95", "#7d8bb5", "#c6b1b8"],
    sun: "#efe6d4", sunX: 0.8, sunY: 84, sunSize: 14,
    haze: "rgba(40, 26, 60, 0.08)",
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
      towers: softPicture(-14, 330, 0.08, 1, paintTowers),
      glassHall: softPicture(150, 170, 0.2, 1, paintGlassHall),
      garden: kit.makeStrip(110, 240, 0.42, "#2b3058", paintGarden),
      cityLights: softPicture(-20, 340, 0.05, 1, paintCityLights),
      dinnerWall: kit.makeStrip(-60, 440, 0.15, "#2a1822", paintDinnerWall),
      smallLamps: softPicture(-46, 230, 0.22, 1, paintSmallLamps),
      bigLamps: kit.makeStrip(-76, 296, 0.42, null, paintBigLamps),
      tables: kit.makeStrip(216, 134, 0.34, null, paintTables),
      showWall: kit.makeStrip(96, 270, 0.14, "#1b1820", paintShowWall),
      showCrowd: kit.makeStrip(196, 180, 0.36, null, paintShowCrowd)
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
    if (picture.below && end < view.h + view.soil) kit.box(ctx, 0, end - 1, view.w, view.h + view.soil - end + 2, picture.below);
  }

  // Where on the screen is the wall between two places? It meets the hero right at worldX.
  function wallX(view, worldX) {
    const middle = view.w * 0.45;
    return middle + (worldX - view.x - middle) * 0.75;
  }

  function drawPlaces(ctx, view, t) {
    const door = wallX(view, hallDoor), drape = wallX(view, curtain);
    const middle = view.x + view.w * 0.45;
    Art.themes.gala.sky = middle < hallDoor ? NIGHT_AIR : middle < curtain ? WARM_AIR : SHOW_AIR;      // the color of the air here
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
    ctx.rect(from, -view.sky, to - from, view.sky + view.h + view.soil);
    ctx.clip();
    drawPlace(ctx, view, t);
    ctx.restore();
  }

  // ---------- place 1: the garden terrace at the blue hour ----------

  const NIGHT_AIR = "#59608c", WARM_AIR = "#6b4038", SHOW_AIR = "#a7aca4";      // far people mix with these colors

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

  // Made-up towers of pale stone, very tall and very close, with a few lights on.
  function paintTowers(pen) {
    for (let i = 0; i < 13; i++) {
      const w = 88 + kit.hash(i, 603) * 60, h = 170 + kit.hash(i, 604) * 140;
      const wall = kit.pick(["#7c86aa", "#8c93b0", "#6d789f", "#959ab2"], i, 605);
      kit.wrapped(i * LOOP / 13 + 40, 90, function (x) { paintTower(pen, x, 330 - h, w, h, wall, i); });
    }
  }

  function paintTower(pen, x, top, w, h, wall, i) {
    const left = x - w / 2, column = 12, row = 15;
    if (i % 3 === 0) kit.box(pen, left + w * 0.2, top - 24, w * 0.6, 26, kit.lighter(wall, 0.06));       // a step on top
    if (i % 3 === 1) kit.box(pen, x - 1, top - 34, 2, 36, wall);                                         // a thin mast
    kit.box(pen, left, top, w, h, wall);
    kit.box(pen, left - 3, top, w + 6, 5, kit.lighter(wall, 0.18));
    for (let k = 0; (k + 1) * column < w - 4; k++) {
      for (let n = 0; n * row < h - 20; n++) {
        const lit = kit.hash(i * 900 + n * 20 + k, 606);
        const glass = lit < 0.13 ? "#ffdf9f" : lit < 0.24 ? "#e2b57c" : kit.darker(wall, 0.32);
        kit.box(pen, left + 6 + k * column, top + 13 + n * row, 6.5, 9, glass);
      }
    }
    for (let n = 3; n * row < h; n += 5) kit.box(pen, left, top + 8 + n * row, w, 2.5, kit.lighter(wall, 0.14));
    kit.box(pen, left + w * 0.76, top, w * 0.24, h, "rgba(38, 40, 88, 0.22)");
  }

  // The hall you are about to enter: one long glass wall with warm light inside.
  function paintGlassHall(pen) {
    kit.box(pen, 0, 62, LOOP + 4, 110, "#4d4a6c");
    for (let i = 0; i < 20; i++) {
      const x = i * 80;
      const glass = kit.pick(["#b57d55", "#c48b5c", "#a9734f"], i, 607);
      kit.box(pen, x + 4, 76, 72, 86, glass);
      kit.box(pen, x + 4, 76, 72, 30, kit.lighter(glass, 0.16));
      for (let k = 0; k < 3; k++) {                       // little basket lamps, seen from outside
        pen.beginPath();
        kit.oval(pen, x + 16 + k * 23, 88 + kit.hash(i * 3 + k, 608) * 12, 7, 5);
        pen.fillStyle = "#ffd98c";
        pen.fill();
      }
      kit.box(pen, x + 39, 76, 2.4, 86, "#4d4a6c");
      kit.box(pen, x + 4, 112, 72, 2.4, "#4d4a6c");
    }
    kit.box(pen, 0, 54, LOOP + 4, 13, "#7d82aa");
    kit.box(pen, 0, 54, LOOP + 4, 3, "#a9aecb");
    People.paintRow(pen, { from: 24, to: LOOP - 20, y: 162, every: 27, size: 0.44, style: "fancy", poses: ["stand", "talk", "stand"], air: "#8d6a62", howMuchAir: 0.5, seed: 41 });
  }

  // Close to us: a stone terrace with leafy trees, lamp posts, tall party tables, and guests in between.
  function paintGarden(pen) {
    const base = 214, far = 198;
    const stone = pen.createLinearGradient(0, far, 0, 240);
    stone.addColorStop(0, "#6b6f98");
    stone.addColorStop(1, "#3c4170");
    pen.fillStyle = stone;
    pen.fillRect(0, far, LOOP + 4, 42);
    kit.box(pen, 0, far, LOOP + 4, 2, "#8d90b4");
    for (let i = 0; i < 6; i++) {
      const spot = i * LOOP / 6;
      kit.wrapped(spot + 60, 110, function (x) { paintLeafyTree(pen, x, base - 6, i); });
    }
    People.paintRow(pen, { from: 20, to: LOOP - 20, y: base - 9, every: 44, size: 0.6, style: "fancy", poses: ["stand", "talk", "stand", "talk", "film"], air: NIGHT_AIR, howMuchAir: 0.44, seed: 42 });
    for (let i = 0; i < 6; i++) {
      const spot = i * LOOP / 6;
      kit.wrapped(spot + 158, 40, function (x) { paintPartyTable(pen, x, base + 4); });
      kit.wrapped(spot + 222, 60, function (x) { paintLampPost(pen, x, base); });
    }
  }

  function paintLeafyTree(pen, x, base, i) {
    kit.box(pen, x - 4, base - 96, 8, 80, "#2f2a44");
    kit.line(pen, x, base - 78, x + 22, base - 116, 5, "#2f2a44");
    kit.line(pen, x, base - 70, x - 24, base - 112, 5, "#2f2a44");
    const greens = ["#33594f", "#42705a", "#5a8a5e", "#86a866"];     // dark at the back, light up front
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
    kit.box(pen, x - 28, base - 20, 56, 22, "#5d5e86");
    kit.box(pen, x - 31, base - 23, 62, 5, "#8a8cb2");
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
    kit.ceiling(ctx, view, "28, 13, 12");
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

  // The city outside the windows: dark towers full of tiny lights, and a few soft ones close by.
  function paintCityLights(pen) {
    const sky = pen.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, "#161c44");
    sky.addColorStop(1, "#3a3b70");
    pen.fillStyle = sky;
    pen.fillRect(0, 0, LOOP + 4, 340);
    for (let i = 0; i < 22; i++) {
      const h = 130 + kit.hash(i, 621) * 170, w = 58 + kit.hash(i, 627) * 26;
      kit.wrapped(i * LOOP / 22 + 40, 60, function (x) {
        kit.box(pen, x - w / 2, 340 - h, w, h, i % 2 ? "#1d2350" : "#272d5e");
        for (let k = 0; k * 8 < w - 10; k++) {
          for (let n = 0; n * 11 < h - 14; n++) {
            const lit = kit.hash(i * 700 + n * 14 + k, 628);
            if (lit < 0.34) kit.box(pen, x - w / 2 + 6 + k * 8, 350 - h + n * 11, 3.6, 5, lit < 0.2 ? "#f0c27a" : "#8f86a0");
          }
        }
      });
    }
    const lights = ["255, 196, 110", "255, 226, 170", "255, 170, 90", "170, 200, 255"];
    for (let i = 0; i < 40; i++) {
      const size = 3 + kit.hash(i, 622) * 6, y = 210 + kit.hash(i, 623) * 120;
      kit.wrapped(kit.hash(i, 624) * LOOP, 14, function (x) {
        pen.beginPath();
        kit.circle(pen, x, y, size);
        pen.fillStyle = "rgba(" + kit.pick(lights, i, 625) + ", " + (0.25 + 0.4 * kit.hash(i, 626)).toFixed(2) + ")";
        pen.fill();
      });
    }
  }

  // A dark room with lamp light on the walls and real holes for the tall windows.
  function paintDinnerWall(pen) {
    const wall = pen.createLinearGradient(0, 0, 0, 352);
    ["#1c0d0c", "#492619", "#8b5733", "#74463a"].forEach(function (color, i) { wall.addColorStop(i / 3, color); });
    pen.fillStyle = wall;
    pen.fillRect(0, 0, LOOP + 4, 354);
    for (let i = 0; i < 4; i++) {
      const x = i * 400;
      cutWindow(pen, x + 34, 96, 268, 244);
      kit.glow(pen, x + 350, 190, 110, LAMP_LIGHT, 0.5);
      kit.box(pen, x + 336, 96, 26, 252, "#b98a68");       // a pale pillar between the windows
      kit.box(pen, x + 336, 96, 6, 252, "#dcb48a");
      kit.box(pen, x + 355, 96, 7, 252, "#8c5f48");
    }
    paintShinyFloor(pen, 352, 90, "#8a5a48", "#2a1822", ["#e0a25a", "#f0c07a", "#8f86b8"]);
    People.paintRow(pen, { from: 20, to: LOOP - 20, y: 356, every: 25, size: 0.42, style: "fancy", poses: ["stand", "talk", "stand"], air: WARM_AIR, howMuchAir: 0.5, seed: 43 });
  }

  function cutWindow(pen, x, y, w, h) {
    pen.clearRect(x, y, w, h);
    const frame = "#a08a88";
    for (let i = 0; i <= 4; i++) kit.box(pen, x + i * w / 4 - 3, y, i % 2 ? 3.5 : 7, h, frame);
    for (const bar of [0, h * 0.36, h - 6]) kit.box(pen, x - 3, y + bar, w + 7, 6, frame);
    kit.box(pen, x - 6, y - 4, w + 13, 4, "#d9c0ac");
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
        pen.globalAlpha = 0.15;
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

  const STRAWS = ["#d79a3e", "#e2ad4a", "#c9843a", "#cdb24e", "#b9743a"];

  // The far part of the ceiling: so many lamps that they almost touch.
  function paintSmallLamps(pen) {
    kit.box(pen, 0, 0, LOOP + 4, 62, "#22110f");
    for (let i = 0; i < 64; i++) {
      const row = i % 2, y = 62 + row * 34 + kit.hash(i, 642) * 34, s = 14 + row * 4 + kit.hash(i, 643) * 7;
      kit.wrapped(i * LOOP / 64 + kit.hash(i, 644) * 12, 60, function (x) {
        kit.box(pen, x - 0.8, 0, 1.6, y + 2, "#3a1f16");
        kit.glow(pen, x, y + s * 0.6, s * 2.5, "255, 180, 74", 0.55);
        pen.save();
        pen.translate(x, y);
        paintBasket(pen, (i * 2) % 5, s, kit.mix(kit.pick(STRAWS, i, 645), "#5a2e1c", 0.2));
        pen.restore();
        if (i % 3 === 0) paintVine(pen, x + 13, 56, 34 + kit.hash(i, 646) * 60, i, "#4a6a40");
      });
    }
  }

  // The near part: big glowing baskets with green plants between them.
  function paintBigLamps(pen) {
    for (let i = 0; i < 15; i++) {
      const y = 88 + kit.hash(i, 651) * 62, s = 34 + kit.hash(i, 652) * 17;
      const middle = i * LOOP / 15 + kit.hash(i, 653) * 34;
      bigLamps.push({ x: middle, y: y + s * 0.6 });
      for (let k = 0; k < 4; k++) {
        const long = 40 + kit.hash(i * 4 + k, 655) * 84;
        kit.wrapped(middle + 34 + k * 15, 24, function (x) { paintVine(pen, x, 26, long + 34, i * 4 + k, k % 2 ? "#6b8f4e" : "#4f7a48"); });
      }
      kit.wrapped(middle, 70, function (x) {
        kit.box(pen, x - 1.2, 0, 2.4, y + 2, "#2a1512");
        pen.save();
        pen.translate(x, y);
        paintBasket(pen, (i * 3) % 5, s, kit.pick(STRAWS, i, 654));
        pen.restore();
      });
    }
  }

  // ---------- dinner tables ----------

  // Two rows of round tables with guests. The near row is bigger.
  function paintTables(pen) {
    const guests = { style: "fancy", air: WARM_AIR, poses: ["stand", "talk", "stand"] };
    for (let i = 0; i < 9; i++) kit.wrapped(i * LOOP / 9 + 40, 80, function (x) { paintSmallerTable(pen, x, 98, 0.56, i); });
    People.paintRow(pen, Object.assign({ from: 20, to: LOOP - 20, y: 98, every: 38, size: 0.62, howMuchAir: 0.42, seed: 45 }, guests));
    for (let i = 0; i < 7; i++) {
      kit.wrapped(i * LOOP / 7 + 100, 130, function (x) { paintSmallerTable(pen, x, 122, 0.84, i + 20); });
    }
  }

  function paintSmallerTable(pen, x, base, size, i) {
    pen.save();
    pen.translate(x, base);
    pen.scale(size, size);
    for (const side of [-92, 92]) paintChair(pen, side, -3, side < 0 ? 1 : -1);
    [-40, -8, 30].forEach(function (side, k) {                // these guests sit behind the table
      People.draw(pen, People.make(500 + i * 3 + k, "fancy"), k === 1 ? "talk" : "stand", side, -32, i + k, { size: 0.86, air: WARM_AIR, howMuchAir: 0.32, flip: k === 2 });
    });
    paintDinnerTable(pen, 0, 0, i);
    pen.restore();
  }

  function paintDinnerTable(pen, x, base, i) {
    const cloth = "#dcc8bd", top = base - 60;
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
    pen.fillStyle = "#bda398";
    pen.fill();
    pen.beginPath();
    kit.oval(pen, x, top, 64, 9);
    pen.fillStyle = "#f3e4d3";
    pen.fill();
    for (const side of [-48, -34, 34, 47]) {             // glasses
      kit.box(pen, x + side - 1, top - 12, 2, 12, "#f3e8e2");
      kit.box(pen, x + side - 4, top - 22, 8, 11, "rgba(236, 226, 240, 0.55)");
    }
    kit.glow(pen, x - 20, top - 10, 24, LAMP_LIGHT, 0.7);
    kit.box(pen, x - 23, top - 9, 6, 9, "#ffdf9f");
    kit.box(pen, x + 3, top - 16, 12, 16, "#8a7694");   // a vase of yellow roses
    paintRoseBunch(pen, x + 9, top - 24, 6.5, i, dim(YELLOW, 0.06), dim(LEAF, 0.16));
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
    const white = "#d3c0b8";
    kit.line(pen, x - dir * 14, base - 62, x + dir * 12, base, 4, white);
    kit.line(pen, x + dir * 12, base - 30, x - dir * 14, base, 4, "#b09a94");
    kit.box(pen, x - 15, base - 34, 30, 5, "#ead8cc");
    kit.line(pen, x - dir * 14, base - 60, x - dir * 8, base - 46, 9, white);
  }

  // ---------- place 3: the fashion show ----------

  function drawFashionShow(ctx, view, t) {
    stamp(ctx, view, pictures.cityLights);
    stamp(ctx, view, pictures.showWall);
    drawGlowCeiling(ctx, view, t);
    kit.ceiling(ctx, view, "27, 24, 32", 0, 50);
    drawSpotlights(ctx, view, t);
    stamp(ctx, view, pictures.showCrowd);
  }

  // The ceiling is a grid of glowing panels. Near rows are big and quick, far rows small and slow.
  const ROWS = [2.9, 3.4, 4, 4.8, 5.8, 7.14];        // how far away each line of the grid is
  const PANEL = 330;                                 // how wide one panel would be right in front of you
  const PANEL_COLORS = ["#dba44c", "#efc878", "#c78a3c", "#a8d6bf", "#cfeadb", "#86bfa6", "#7ea4dc", "#78827f"];
  const PANEL_MIX = [0, 0, 1, 2, 3, 3, 3, 4, 4, 5, 5, 6];      // gold, mint and white-green, with a touch of blue
  const VENTS = 5;                                   // every fifth row is a gray beam with dark vents in it

  function panelColor(i, row) {
    if (((i % VENTS) + VENTS) % VENTS === 2) return PANEL_COLORS.length - 1;
    return kit.pick(PANEL_MIX, i * 5 + row, 661);
  }

  function drawGlowCeiling(ctx, view, t) {
    const slide = kit.layerY(view, 0.14);
    kit.box(ctx, 0, 0, view.w, 132 + slide, "#4b5552");
    PANEL_COLORS.forEach(function (color, number) {
      ctx.beginPath();
      for (let row = 0; row < ROWS.length - 1; row++) tracePanels(ctx, view, row, number, slide);
      ctx.globalAlpha = 0.86 + 0.1 * Math.sin(t * 0.8 + number * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    drawVents(ctx, view, slide);
    ctx.fillStyle = kit.gradient(ctx, "gala-ceiling", 0, 0, 0, 132, ["rgba(23, 26, 31, 0.28)", "rgba(23, 26, 31, 0.08)"]);
    ctx.fillRect(0, 0, view.w, 132 + slide);
  }

  // Dark slots in the gray beams.
  function drawVents(ctx, view, slide) {
    const middle = view.w / 2, last = Math.ceil((view.x + middle * 7) / PANEL);
    ctx.beginPath();
    for (let row = 0; row < ROWS.length - 1; row++) {
      const near = ROWS[row] + 0.16, far = ROWS[row + 1] - 0.16, yNear = 230 - 728 / near + slide, yFar = 230 - 728 / far + slide;
      for (let i = Math.floor((view.x - middle * 7) / PANEL); i <= last; i++) {
        if (((i % VENTS) + VENTS) % VENTS !== 2) continue;
        for (let k = 0; k < 3; k++) {
          const left = i * PANEL + 80 + k * 62 - view.x;
          kit.polygon(ctx, [middle + left / near, yNear, middle + (left + 40) / near, yNear, middle + (left + 40) / far, yFar, middle + left / far, yFar]);
        }
      }
    }
    ctx.fillStyle = "#2b3130";
    ctx.fill();
  }

  // All the panels of one color in one row.
  function tracePanels(ctx, view, row, number, slide) {
    const near = ROWS[row] + 0.05, far = ROWS[row + 1] - 0.05, middle = view.w / 2;
    const yNear = 230 - 728 / near + slide, yFar = 230 - 728 / far + slide;
    const first = Math.floor((view.x - middle * far) / PANEL), last = Math.ceil((view.x + middle * far) / PANEL);
    for (let i = first; i <= last; i++) {
      if (panelColor(i, row) !== number) continue;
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

  // A long white wall with doors, then a dark wall, then tall windows. Everything shines in the floor.
  function paintShowWall(pen) {
    const floor = 196;
    const wall = pen.createLinearGradient(0, 30, 0, floor);
    wall.addColorStop(0, "#a9b8ae");
    wall.addColorStop(1, "#dcdccd");
    pen.fillStyle = wall;
    pen.fillRect(0, 0, LOOP + 4, floor);
    for (const left of [0, 800]) {
      kit.glow(pen, left + 250, 120, 170, "255, 246, 214", 0.6);
      kit.box(pen, left + 120, 84, 74, floor - 84, "#8f999b");             // steel doors
      kit.box(pen, left + 125, 90, 31, floor - 90, "#b9c2c2");
      kit.box(pen, left + 159, 90, 31, floor - 90, "#a8b2b3");
      kit.box(pen, left + 130, 90, 5, floor - 90, "#dfe5e2");
      kit.box(pen, left + 262, 76, 50, floor - 76, "#fff9e4");             // a bright open door
      kit.box(pen, left + 256, 72, 6, floor - 72, "#8f999b");
      kit.box(pen, left + 312, 72, 6, floor - 72, "#8f999b");
      kit.box(pen, left + 256, 70, 62, 6, "#8f999b");
      kit.box(pen, left + 200, 56, 36, 10, "#7f8987");                     // a vent up high
    }
    const dark = pen.createLinearGradient(0, 30, 0, floor);
    dark.addColorStop(0, "#3b3f42");
    dark.addColorStop(1, "#5c5a58");
    pen.fillStyle = dark;
    pen.fillRect(400, 0, 330, floor);
    kit.box(pen, 730, 0, 6, floor, "#8f9994");
    cutWindow(pen, 1204, 44, 330, floor - 54);
    paintShinyFloor(pen, floor, 74, "#77746e", "#1b1820", ["#efc878", "#f6f2dc", "#cfeadb", "#7ea4dc", "#dba44c"]);
    People.paintRow(pen, { from: 14, to: LOOP - 14, y: floor + 3, every: 19, size: 0.42, style: "fancy", poses: ["stand", "clap", "stand", "talk"], air: SHOW_AIR, howMuchAir: 0.44, seed: 46 });
  }

  // Everybody stands along the runway in gowns and suits: clapping, talking, filming.
  function paintShowCrowd(pen) {
    const base = 128, guests = { style: "fancy", air: SHOW_AIR };
    for (const [from, to, seed] of [[16, 640, 47], [900, LOOP - 16, 48]]) {
      People.paintRow(pen, Object.assign({}, guests, { from: from, to: to, y: base - 20, every: 25, size: 0.58, howMuchAir: 0.46, poses: ["stand", "clap", "stand", "film", "talk"], seed: seed }));
      People.paintRow(pen, Object.assign({}, guests, { from: from + 24, to: to, y: base - 7, every: 40, size: 0.68, howMuchAir: 0.36, poses: ["clap", "stand", "talk", "stand", "film"], seed: seed + 10 }));
    }
    paintDjTable(pen, 770, base);
    mirrorInTheFloor(pen, base - 1);
  }

  // Copies the crowd upside down and very pale, like a reflection in a shiny floor.
  function mirrorInTheFloor(pen, floor) {
    const picture = pen.canvas, sharp = picture.width / (LOOP + 4), tall = 46;
    pen.save();
    pen.globalAlpha = 0.3;
    pen.translate(0, floor * 2);
    pen.scale(1, -1);
    pen.drawImage(picture, 0, (floor - tall) * sharp, picture.width, tall * sharp, 0, floor - tall, LOOP + 4, tall);
    pen.restore();
    pen.globalCompositeOperation = "destination-out";          // the reflection melts away toward you
    const fade = pen.createLinearGradient(0, floor, 0, floor + tall);
    fade.addColorStop(0, "rgba(0, 0, 0, 0)");
    fade.addColorStop(1, "rgba(0, 0, 0, 1)");
    pen.fillStyle = fade;
    pen.fillRect(0, floor, LOOP + 4, tall);
    pen.globalCompositeOperation = "source-over";
  }

  function paintDjTable(pen, x, base) {
    for (const side of [-92, 92]) {                    // speakers on poles
      kit.box(pen, x + side - 2, base - 60, 4, 60, "#5a5560");
      kit.box(pen, x + side - 17, base - 118, 34, 60, "#2f2b38");
      kit.box(pen, x + side - 17, base - 118, 4, 60, "#6a6474");
      for (const [y, size] of [[-102, 7], [-78, 12]]) {
        pen.beginPath();
        kit.circle(pen, x + side + 1, base + y, size);
        pen.fillStyle = "#57505f";
        pen.fill();
      }
    }
    const dj = People.make(512, "street");
    Object.assign(dj, { top: "#2f2a3a", hairdo: "cap" });
    People.draw(pen, dj, "talk", x, base - 12, 0.4, { size: 0.92, air: SHOW_AIR, howMuchAir: 0.18 });
    kit.box(pen, x - 56, base - 40, 112, 40, "#c9c4c0");
    kit.box(pen, x - 60, base - 46, 120, 7, "#efeae2");
    kit.box(pen, x - 40, base - 53, 80, 8, "#2f2b38");
    for (const side of [-24, 24]) {
      pen.beginPath();
      kit.oval(pen, x + side, base - 54, 14, 4);
      pen.fillStyle = "#7d7488";
      pen.fill();
    }
    kit.box(pen, x - 4, base - 52, 3, 5, MINT);
    kit.box(pen, x + 2, base - 52, 3, 5, AMBER);
  }

  // ---------- the walls between the places ----------

  // The outside is blue with evening, the inside is warm with lamp light.
  function drawDoorway(ctx, view, x) {
    const slide = kit.layerY(view, 0.6);
    const top = -view.sky, tall = view.sky + view.h + view.soil;
    kit.box(ctx, x - 66, top, 132, tall, "#46405f");
    kit.box(ctx, x - 66, top, 11, tall, "#7078a6");
    kit.box(ctx, x + 40, top, 26, tall, "#74493f");
    kit.box(ctx, x + 60, top, 6, tall, "#b87a4e");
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
      kit.box(ctx, x - 96 + i * 19 + sway, -view.sky, 21, view.sky + view.h + view.soil, i % 2 ? "#6f2349" : "#58193d");
      kit.box(ctx, x - 93 + i * 19 + sway, -view.sky, 4, view.sky + view.h + view.soil, "#9a3d68");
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
