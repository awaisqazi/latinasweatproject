// ============================================================
//  STUDIO STORY 7: POP-UP WEEKS (October 2026)
//  Time to move! Classes pop up around the neighborhood.
//
//  In this file:
//    1. the colors and the three places: the street, the hall, the golden room
//    2. new looks for platforms, cushions, boxes, mats and the bell
//    3. RAFAGA, the wind-up fan (a baddie)
//    4. POP TENT, the folded canopy you can spring open (a gadget)
//    5. LEAF PILE, something to kick (a gadget, just for fun)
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
  //  1. THREE PLACES
  //  With no studio, class moved into other people's rooms:
  //  first the street at sunset, then an artists' hall in pink light,
  //  then a small golden room at night.
  //  A wall slides by where one place ends and the next begins.
  // ==========================================================

  const LOOP = 1600;           // background pictures repeat after this many pixels
  let hallDoor = 2790;         // where you walk into the artists' hall. The level sets these two
  let goldDoor = 6740;         // where you walk into the golden room
  const HIDDEN = "rgba(0, 0, 0, 0)";        // see-through: no grass grows indoors

  const colors = {
    ink: NIGHT,
    sky: "#e88a5c",
    skyStops: ["#80508c", "#d56f74", "#f4a45a", "#fcd98c"],
    sun: "#fff0bd", sunX: 0.3, sunY: 168, sunSize: 44,
    haze: "rgba(255, 200, 150, 0.06)",
    marks: "seams",
    plank: MARIGOLD, clothA: CREAM, clothB: PURPLE
  };

  // What the ground is made of in each place: a pale sidewalk, worn wooden planks, a shiny copper floor.
  // sky is the color of the air. Far people can mix with it.
  const FLOORS = [
    { sky: "#e88a5c", cap: "#d9ccc0", capLight: "#fbf1de", trim: "#b5a2a0", groundTop: "#4d3a5e", groundMid: "#3f2e50", groundDeep: "#322342", buried: "#66507a",
      stone: "#b8687a", stoneLight: "#d58c8c", stoneDark: "#935070", mortar: "#54345c" },
    { sky: "#cfa5ae", cap: "#c08f7c", capLight: "#f0cdb8", trim: "#8f6156", groundTop: "#4f3349", groundMid: "#422a40", groundDeep: "#352036", buried: "#6b4c64",
      stone: "#ead8de", stoneLight: "#fff3f5", stoneDark: "#c5a6b4", mortar: "#8d6a7e" },
    { sky: "#b9763f", cap: "#b9693c", capLight: "#f3b573", trim: "#7f4429", groundTop: "#472733", groundMid: "#3a1f2b", groundDeep: "#2d1723", buried: "#643a42",
      stone: "#b98a5a", stoneLight: "#e0b67e", stoneDark: "#8c5f3e", mortar: "#4f3024" }
  ];
  Object.assign(colors, FLOORS[0], { capDark: "#a8949a", plant: "#e2852f", flower: GOLD });

  // ---------- pictures ----------
  // Big pictures are painted when you come near a place, and thrown away when you are far from it.
  // top: where it sits on the screen. speed: 0 is stuck to the sky, 1 moves with the ground.
  // soft: far things can be less sharp, which saves memory.

  const PLACES = [
    { clouds: { top: 0, height: 250, speed: 0.03, soft: 0.6, paint: paintClouds },
      roofs: { top: 170, height: 150, speed: 0.09, soft: 1, paint: paintFar },
      park: { top: 200, height: 130, speed: 0.2, soft: 1, paint: paintPark },
      houses: { top: 96, height: 300, speed: 0.42, paint: paintStreet } },
    { wall: { top: 84, height: 192, speed: 0.31, paint: paintHallWall },
      near: { top: 0, height: 330, speed: 0.5, paint: paintHallNear } },
    { wall: { top: -30, height: 312, speed: 0.46, paint: paintGoldWall },
      floor: { top: 246, height: 100, speed: 0.6, paint: paintGoldFloor } }
  ];

  function pictureOf(place, name) {
    const picture = PLACES[place][name];
    if (picture.canvas) return picture;
    picture.canvas = picture.soft
      ? kit.hiddenCanvas(LOOP + 4, picture.height, picture.soft, picture.paint)
      : kit.makeStrip(picture.top, picture.height, picture.speed, null, picture.paint).canvas;
    return picture;
  }

  // Paints at most one picture each frame, so the game never stops to think.
  function keepPicturesReady(view) {
    const edges = [-9999, hallDoor, goldDoor, 99999];
    let painted = false;
    PLACES.forEach(function (pictures, place) {
      const away = Math.max(edges[place] - (view.x + view.w), view.x - edges[place + 1]);
      for (const name in pictures) {
        if (away > 1700 && pictures[name].canvas) {
          pictures[name].canvas.width = 0;                  // gives the memory back right away
          pictures[name].canvas = null;
        } else if (away < 900 && !pictures[name].canvas && !painted) {
          pictureOf(place, name);
          painted = true;
        }
      }
    });
  }

  function stamp(ctx, view, place, name) {
    const picture = pictureOf(place, name);
    const y = picture.top + kit.layerY(view, picture.speed);
    const shift = ((view.x * picture.speed) % LOOP + LOOP) % LOOP;
    for (let x = -shift; x < view.w; x += LOOP) ctx.drawImage(picture.canvas, x, y, LOOP + 4, picture.height);
  }

  // The game asks for four layers. We draw our own places, so we hand it four empty ones.
  function buildLayers() {
    const empty = kit.makeStrip(0, 1, 0, null, function () {});
    return { clouds: empty, far: empty, middle: empty, near: empty };
  }

  // ---------- walking from place to place ----------

  // Where on the screen is the wall between two places? It meets the hero right at worldX.
  function wallX(view, worldX) {
    const middle = view.w * 0.45;
    return middle + (worldX - view.x - middle) * 0.75;
  }

  function drawPlaces(ctx, view, t) {
    keepPicturesReady(view);
    layTheFloor(view);
    const hall = wallX(view, hallDoor), gold = wallX(view, goldDoor);
    drawInside(ctx, view, 0, hall, drawStreet, t);
    drawInside(ctx, view, hall, gold, drawHall, t);
    drawInside(ctx, view, gold, view.w, drawGoldRoom, t);
    drawWallBetween(ctx, view, hall, "hall", 176, paintHallDoorway);
    drawWallBetween(ctx, view, gold, "gold", 236, paintGoldDoorway);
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

  const wallPictures = {};
  function drawWallBetween(ctx, view, x, name, wide, paint) {
    if (x < -wide || x > view.w + wide) return;
    if (!wallPictures[name]) wallPictures[name] = kit.hiddenCanvas(wide, 620, 1.5, paint);
    const top = -40 + kit.layerY(view, 0.6);
    if (view.sky) ctx.drawImage(wallPictures[name], 0, 0, wide * 1.5, 60, x - wide / 2, -view.sky, wide, view.sky + top + 40);       // the wall goes on, up there
    ctx.drawImage(wallPictures[name], x - wide / 2, top, wide, 620);
  }

  // The ground slowly changes color while you walk through a door.
  let floorNow = "";
  function layTheFloor(view) {
    const middle = view.x + view.w * 0.45;
    const part = door => Math.round(Math.max(0, Math.min(1, (middle - door) / 420 + 0.5)) * 8) / 8;
    const inHall = part(hallDoor), inGold = part(goldDoor);
    if (floorNow === inHall + "/" + inGold) return;
    floorNow = inHall + "/" + inGold;
    const theme = Art.themes.popups;
    for (const name in FLOORS[0]) theme[name] = kit.mix(kit.mix(FLOORS[0][name], FLOORS[1][name], inHall), FLOORS[2][name], inGold);
    const outside = inHall < 0.5;
    theme.capDark = outside ? "#a8949a" : HIDDEN;
    theme.plant = outside ? "#e2852f" : HIDDEN;
    theme.flower = outside ? GOLD : HIDDEN;
  }

  // 0 is the street, 1 is the hall, 2 is the golden room.
  function placeAt(x) { return x < hallDoor ? 0 : x < goldDoor ? 1 : 2; }

  // ---------- how a room looks deep ----------
  // far = 1 is right next to the hero, 3 is three times as far away.
  // Far things are smaller, slower, and closer to the height of your eyes.

  const EYES = 205;

  function deepX(view, x, far) { return view.w / 2 + (x - view.x - view.w / 2) / far; }
  function deepY(view, high, far) { return EYES - high / far + kit.layerY(view, 1 / far); }

  // Lines that run away from you, on a floor (high is minus) or a ceiling (high is plus).
  function traceDeepLines(ctx, view, every, high, near, far) {
    const reach = view.w / 2 * far + every, middle = view.x + view.w / 2;
    for (let i = Math.floor((middle - reach) / every); i * every < middle + reach; i++) {
      ctx.moveTo(deepX(view, i * every, far), deepY(view, high, far));
      ctx.lineTo(deepX(view, i * every, near), deepY(view, high, near));
    }
  }

  // Calls drawAt(x) for every copy of a spot on a repeating picture that you can see now.
  function eachCopy(view, speed, spot, reach, drawAt) {
    let x = (spot - view.x * speed) % LOOP;
    while (x < -reach) x += LOOP;
    for (; x < view.w + reach; x += LOOP) drawAt(x);
  }


  // ==========================================================
  //  PLACE 1: THE STREET, one autumn evening
  // ==========================================================

  const ROAD = 306;            // the curb across the street, on the screen

  function drawStreet(ctx, view, t) {
    stamp(ctx, view, 0, "clouds");
    stamp(ctx, view, 0, "roofs");
    stamp(ctx, view, 0, "park");
    kit.box(ctx, 0, ROAD + kit.layerY(view, 0.42), view.w, view.h + view.soil, "#8d6278");
    stamp(ctx, view, 0, "houses");
    drawGarlands(ctx, view, t);
    drawWindowGlow(ctx, view, t);
    drawDriftingLeaves(ctx, view, t);
  }

  function paintClouds(pen) {
    for (let i = 0; i < 8; i++) {
      const y = 40 + kit.hash(i, 501) * 170;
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
    kit.paintHill(pen, 66, 34, 0.8, 160, "#eeb07c");
    kit.paintHill(pen, 104, 30, 2.6, 160, "#e09a7c");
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

  // The park behind the houses: round autumn trees.
  function paintPark(pen) {
    const leaves = ["#e0944f", "#dcaa55", "#cb6a58", "#d98450"];
    kit.paintHill(pen, 86, 30, 4.2, 140, "#c47e74");
    for (let i = 0; i < 26; i++) {
      kit.wrapped(i * LOOP / 26 + kit.hash(i, 521) * 26, 70, function (x) {
        const base = kit.hillY(x, 86, 30, 4.2) + 16;
        kit.paintRoundTree(pen, x, base, 15 + kit.hash(i, 522) * 11, kit.pick(leaves, i, 523), "#94566a");
      });
    }
    kit.paintHill(pen, 116, 20, 4.2, 140, "#b27078");
  }

  // ---------- the houses across the street ----------
  // The sun goes down behind them, so their fronts are in soft shade and their lamps are on.

  const houseWindows = [];     // where the lit windows are, so they can flicker
  const BRICKS = ["#a86a72", "#94688a", "#b27a68", "#857395", "#b98b72"];

  function paintStreet(pen) {
    const base = ROAD - 96 - 12;
    houseWindows.length = 0;
    kit.box(pen, 0, base - 26, LOOP + 4, 30, "#9c6a78");           // a low garden wall between the houses
    for (let i = 0; i < 9; i++) {
      const wide = 116 + kit.hash(i, 531) * 30;
      const middle = i * LOOP / 9 + 66;
      kit.wrapped(middle, 100, function (x) { paintHouse(pen, x, base, wide, i); });
    }
    paintRoad(pen, base);
    for (let i = 0; i < 9; i++) {
      kit.wrapped(i * LOOP / 9 + 156, 60, function (x) { paintStreetTree(pen, x, base + 9, i); });
    }
    for (const spot of [250, 1060]) kit.wrapped(spot, 90, function (x) { paintHandCart(pen, x, base + 17); });
    paintMovers(pen, base + 14);
  }

  function paintRoad(pen, base) {
    kit.box(pen, 0, base, LOOP + 4, 13, "#d3a99d");                // the sidewalk over there
    kit.box(pen, 0, base, LOOP + 4, 2, "#ecc6ae");
    kit.box(pen, 0, base + 13, LOOP + 4, 5, "#a87a84");            // the curb
    kit.box(pen, 0, base + 18, LOOP + 4, 100, "#8d6278");
    for (let x = 0; x < LOOP; x += 50) kit.box(pen, x, base + 2, 1.4, 11, "#b98d8a");
    for (let i = 0; i < 9; i++) {                                  // long shadows that lie down on the road
      kit.wrapped(i * LOOP / 9 + 156, 120, function (x) {
        pen.beginPath();
        kit.polygon(pen, [x - 3, base + 10, x + 3, base + 10, x + 66, base + 110, x + 30, base + 110]);
        pen.fillStyle = "rgba(70, 36, 84, 0.18)";
        pen.fill();
      });
    }
    for (let i = 0; i < 90; i++) {                                 // fallen leaves along the curb
      kit.box(pen, kit.hash(i, 535) * LOOP, base + 6 + Math.pow(kit.hash(i, 536), 2) * 30, 5, 3, kit.pick(["#e9a24c", "#d9703f", "#f0c066"], i, 537));
    }
  }

  function paintHouse(pen, x, base, w, i) {
    const wall = BRICKS[i % 5], kind = [0, 1, 2, 0, 1, 0, 2, 1, 0][i];
    const tall = [150, 104, 132][kind] + kit.hash(i, 532) * 18;
    const left = x - w / 2, top = base - tall;
    if (kind === 1) {                                              // a cottage with a pointed roof
      pen.beginPath();
      kit.polygon(pen, [left - 6, top + 2, x, top - 50, left + w + 6, top + 2]);
      pen.fillStyle = kit.darker(wall, 0.24);
      pen.fill();
      pen.beginPath();
      kit.polygon(pen, [left + 6, top + 4, x, top - 40, left + w - 6, top + 4]);
      pen.fillStyle = kit.lighter(wall, 0.06);
      pen.fill();
      paintHouseWindow(pen, x - 8, top - 22, 16, 22, wall, i * 9 + 8);
    } else {                                                       // a flat roof with a fancy edge
      kit.box(pen, left + 16, top - 16, 12, 18, kit.darker(wall, 0.2));
      kit.box(pen, left - 5, top - 7, w + 10, 10, kit.lighter(wall, 0.22));
      kit.box(pen, left - 5, top - 7, w + 10, 2.4, "#f3c39a");
      for (let k = 0; k * 12 < w - 6; k++) kit.box(pen, left + 3 + k * 12, top + 3, 5, 6, kit.lighter(wall, 0.16));
    }
    kit.box(pen, left, top + 2, w, tall, wall);
    paintBrickMarks(pen, left, top + 14, w, tall - 16, wall, i);
    kit.box(pen, left + w * 0.8, top + 2, w * 0.2, tall, kit.darker(wall, 0.1));
    kit.box(pen, left, top + 2, 2.5, tall, "#e9b08e");
    kit.box(pen, left, base - 12, w, 12, kit.darker(wall, 0.18));
    if (kind === 2) paintShopFront(pen, left, base, w, wall, i);
    else paintFrontDoor(pen, left + w * 0.74, base, wall, i);
    const rows = kind === 0 ? 2 : 1, count = 3;
    for (let row = 0; row < rows; row++) {
      for (let k = 0; k < count; k++) {
        const onDoor = kind !== 2 && k === 2 && row === rows - 1;
        if (!onDoor) paintHouseWindow(pen, left + w * (k + 0.5) / count - 9, top + 22 + row * 58, 18, 32, wall, i * 9 + row * 3 + k);
      }
    }
  }

  function paintBrickMarks(pen, x, y, w, h, wall, i) {
    pen.fillStyle = kit.darker(wall, 0.09);
    for (let k = 0; k < 26; k++) {
      const column = Math.floor(kit.hash(i * 40 + k, 538) * (w - 12) / 10), row = Math.floor(kit.hash(i * 40 + k, 539) * h / 5);
      pen.fillRect(x + 3 + column * 10, y + row * 5, 8, 2.6);
    }
  }

  function paintHouseWindow(pen, x, y, w, h, wall, n) {
    const lit = kit.hash(n, 534) < 0.55;
    kit.box(pen, x - 3, y - 5, w + 6, 4, kit.lighter(wall, 0.3));             // a stone over the window
    kit.box(pen, x - 2, y - 1, w + 4, h + 3, kit.lighter(wall, 0.18));
    kit.box(pen, x, y, w, h, lit ? "#f5bd72" : "#6f5878");
    if (lit) {
      kit.box(pen, x, y, w * 0.24, h, "#fbd9a0");                             // curtains
      kit.box(pen, x + w * 0.76, y, w * 0.24, h, "#fbd9a0");
      if (y > 10) houseWindows.push({ x: x + w / 2, y: y + h / 2, n: n });
    } else kit.box(pen, x, y, w, h * 0.3, "#8a6c86");
    kit.box(pen, x, y + h * 0.5, w, 1.6, kit.lighter(wall, 0.18));
    kit.box(pen, x - 3, y + h, w + 6, 3, kit.lighter(wall, 0.26));
  }

  function paintFrontDoor(pen, x, base, wall, i) {
    kit.box(pen, x - 13, base - 52, 26, 52, kit.lighter(wall, 0.24));
    kit.box(pen, x - 10, base - 40, 20, 34, kit.pick(["#7a4a5c", "#4f7480", "#8f5340"], i, 540));
    kit.box(pen, x - 10, base - 49, 20, 7, "#f5bd72");
    for (let k = 0; k < 3; k++) kit.box(pen, x - 14 - k * 3, base - 9 + k * 3, 28 + k * 6, 3.4, kit.mix("#dcb3a4", wall, k * 0.14));
  }

  // A corner shop with a striped awning. No name on it.
  function paintShopFront(pen, left, base, w, wall, i) {
    kit.box(pen, left + 6, base - 52, w - 12, 46, kit.lighter(wall, 0.2));
    kit.box(pen, left + 10, base - 46, w * 0.54, 34, "#f3b46c");
    kit.box(pen, left + 10, base - 24, w * 0.54, 12, "#c88657");
    for (let k = 0; k < 5; k++) kit.box(pen, left + 15 + k * 12, base - 32 + (k % 2) * 3, 7, 9, kit.pick(["#c8596a", "#e0a04a", "#6f8f8a"], i + k, 541));
    kit.box(pen, left + w * 0.72, base - 46, 20, 40, "#7a4a5c");
    kit.box(pen, left + w * 0.72 + 3, base - 42, 14, 20, "#f3b46c");
    const count = 8, each = (w - 4) / count;
    for (let k = 0; k < count; k++) {
      pen.beginPath();
      kit.polygon(pen, [left + 6 + k * (w - 12) / count, base - 66, left + 6 + (k + 1) * (w - 12) / count, base - 66, left + 2 + (k + 1) * each, base - 48, left + 2 + k * each, base - 48]);
      kit.circle(pen, left + 2 + (k + 0.5) * each, base - 48, each / 2);
      pen.fillStyle = k % 2 ? "#f3dcc4" : kit.pick(["#c96a6a", "#5f8a8c"], i, 542);
      pen.fill();
    }
  }

  function paintStreetTree(pen, x, base, i) {
    const leaf = kit.pick(["#e8a548", "#d9713f", "#eebb58", "#c95f4a"], i, 543), size = 19 + kit.hash(i, 544) * 7;
    kit.box(pen, x - 2.5, base - 62, 5, 62, "#7d4c60");
    kit.line(pen, x, base - 44, x + 12, base - 62, 3, "#7d4c60");
    kit.line(pen, x, base - 38, x - 11, base - 58, 3, "#7d4c60");
    for (const [color, shift, scale] of [[kit.darker(leaf, 0.16), 0, 1], [leaf, -4, 0.8], [kit.lighter(leaf, 0.24), -8, 0.4]]) {
      pen.beginPath();
      for (let k = 0; k < 9; k++) {
        const angle = k * 2.4 + i, far = Math.sqrt(k / 9) * size * 1.25 * scale;
        kit.circle(pen, x + shift + Math.cos(angle) * far, base - 78 + shift + Math.sin(angle) * far * 0.8, size * 0.5 * scale + 3);
      }
      pen.fillStyle = color;
      pen.fill();
    }
  }

  // Our things are on the move: boxes and rolled mats on a hand cart.
  function paintHandCart(pen, x, base) {
    pen.beginPath();
    kit.oval(pen, x, base + 2, 48, 4);
    pen.fillStyle = "rgba(70, 36, 84, 0.25)";
    pen.fill();
    kit.line(pen, x + 40, base - 12, x + 58, base - 44, 3, "#7a5068");
    for (const [bx, by, w, h] of [[-38, -40, 30, 27], [-7, -36, 26, 23], [-30, -62, 26, 22]]) paintCardBox(pen, x + bx, base + by, w, h);
    ["#e39a4a", "#a56a9c", "#5f9a98", "#e07a6a"].forEach(function (mat, k) {       // rolled mats, standing up
      kit.box(pen, x + 21 + k * 6, base - 50 - (k % 2) * 7, 6.4, 38 + (k % 2) * 7, mat);
      pen.beginPath();
      kit.oval(pen, x + 24.2 + k * 6, base - 50 - (k % 2) * 7, 3.2, 2);
      pen.fillStyle = kit.lighter(mat, 0.35);
      pen.fill();
    });
    kit.box(pen, x - 44, base - 14, 92, 5, "#5f8488");
    for (const side of [-28, 30]) {
      pen.beginPath();
      kit.circle(pen, x + side, base - 5, 7);
      pen.fillStyle = "#6d4a62";
      pen.fill();
      pen.beginPath();
      kit.circle(pen, x + side, base - 5, 2.6);
      pen.fillStyle = "#e8c19a";
      pen.fill();
    }
  }

  function paintCardBox(pen, x, y, w, h) {
    kit.box(pen, x, y, w, h, "#d3a06f");
    kit.box(pen, x + w * 0.76, y, w * 0.24, h, "#bb8861");
    kit.box(pen, x, y, w, 2, "#ecc394");
    kit.box(pen, x + w * 0.4, y, w * 0.16, h * 0.5, "#efd6ac");
  }

  // Neighbors help carry.
  function paintMovers(pen, base) {
    const air = { size: 0.6, air: "#cf9484", howMuchAir: 0.4 };
    [[150, "carry", 0], [186, "carry", 0], [348, "talk", 1], [640, "carry", 0], [706, "stand", 0], [742, "talk", 1], [966, "carry", 0], [1158, "carry", 1], [1390, "talk", 0], [1424, "stand", 1]]
      .forEach(function ([spot, pose, flip], i) {
        kit.wrapped(spot, 40, function (x) { People.draw(pen, People.make(700 + i, "street"), pose, x, base, 1 + i, Object.assign({ flip: flip === 1 }, air)); });
      });
  }

  // ---------- things that move on the street ----------

  // Marigold garlands and cut-paper banners between tall poles.
  function drawGarlands(ctx, view, t) {
    const tile = 300;
    const slide = kit.layerY(view, 0.42);
    kit.eachTile(view, 0.42, tile, function (i, x) {
      const y1 = 104 + kit.hash(i, 541) * 44 + slide;
      const y2 = 104 + kit.hash(i + 1, 541) * 44 + slide;
      kit.box(ctx, x - 2.5, y1 - 8, 5, ROAD + 6 + slide - y1, "#80507c");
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

  // Lamp light in the windows, never quite still.
  function drawWindowGlow(ctx, view, t) {
    const slide = 96 + kit.layerY(view, 0.42);
    houseWindows.forEach(function (lamp, i) {
      if (i % 3) return;
      eachCopy(view, 0.42, lamp.x, 40, function (x) {
        kit.glow(ctx, x, lamp.y + slide, 34, "255, 196, 96", 0.42 + 0.06 * Math.sin(t * 3 + lamp.n * 2));
      });
    });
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


  // ==========================================================
  //  PLACE 2: THE ARTISTS' HALL
  //  A high old white ceiling, round columns, and pink light on everything.
  // ==========================================================

  const HALL_FAR = 3.2;        // how far away the back wall is
  const HALL_HIGH = 352;       // the ceiling is this high above your eyes
  const PINK_LIGHT = "246, 120, 226";
  const BROWN_PAPER = ["#a87454", "#b98360", "#96654b"];

  function drawHall(ctx, view, t) {
    drawHallCeiling(ctx, view);
    drawPlankFloor(ctx, view);
    stamp(ctx, view, 1, "wall");
    drawDiscoDots(ctx, view, t);
    drawPaperDiamonds(ctx, view, t);
    stamp(ctx, view, 1, "near");
    kit.ceiling(ctx, view, "92, 58, 96");
    drawDiscoBall(ctx, view, t);
  }

  function drawHallCeiling(ctx, view) {
    const end = deepY(view, HALL_HIGH, HALL_FAR) + 2;
    ctx.fillStyle = kit.gradient(ctx, "pop-hall-ceiling", 0, 0, 0, 104, ["#93698c", "#b688a6", "#dcb0c6"]);
    ctx.fillRect(0, 0, view.w, end);
    // wide beams that run away from you, each with a dark side
    for (const [shift, wide, color] of [[0, 64, "#cfa2bb"], [64, 26, "#83607c"]]) {
      ctx.beginPath();
      const every = 760, reach = view.w / 2 * HALL_FAR + every, middle = view.x + view.w / 2;
      for (let i = Math.floor((middle - reach) / every); i * every < middle + reach; i++) {
        const x = i * every + shift;
        kit.polygon(ctx, [deepX(view, x, HALL_FAR), end, deepX(view, x + wide, HALL_FAR), end,
                          deepX(view, x + wide, 1.5), deepY(view, HALL_HIGH, 1.5), deepX(view, x, 1.5), deepY(view, HALL_HIGH, 1.5)]);
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
    // beams that go across
    for (const [far, thick] of [[2.05, 9], [2.55, 6]]) {
      const y = deepY(view, HALL_HIGH, far);
      kit.box(ctx, 0, y, view.w, thick, "#cda0b9");
      kit.box(ctx, 0, y + thick, view.w, thick * 0.4, "#8a6582");
    }
    // thin old pipes
    ctx.beginPath();
    traceDeepLines(ctx, view, 430, HALL_HIGH - 26, 1.4, HALL_FAR);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f3dce4";
    ctx.stroke();
  }

  // Wide, worn planks that run to the back wall.
  function drawPlankFloor(ctx, view) {
    const top = deepY(view, -143, HALL_FAR) - 2;
    ctx.fillStyle = kit.gradient(ctx, "pop-planks", 0, 240, 0, 520, ["#c99ba6", "#ad7f89", "#835a68"]);
    ctx.fillRect(0, top, view.w, view.h + view.soil - top);
    ctx.beginPath();
    traceDeepLines(ctx, view, 74, -143, 0.4, HALL_FAR);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(110, 66, 80, 0.32)";
    ctx.stroke();
  }

  // The back of the hall: a white wall with prints, high windows, and one wall washed in magenta.
  function paintHallWall(pen) {
    const floor = 166, high = 11;
    kit.box(pen, 0, high, LOOP + 4, floor - high, "#ad8399");
    for (let i = 0; i < 12; i++) if (i !== 4 && i !== 5) paintHighWindow(pen, 12 + i * 88, high + 12);
    const white = pen.createLinearGradient(0, high + 50, 0, floor);        // the white wall, not as high as the room
    white.addColorStop(0, "#f0c9da");
    white.addColorStop(1, "#dcb9c6");
    pen.fillStyle = white;
    pen.fillRect(0, high + 50, 1062, floor - high - 50);
    kit.box(pen, 0, high + 50, 1062, 3, "#fff3f4");
    kit.box(pen, 1062, high, LOOP - 1062 + 4, floor - high, "#f0c6e6");    // the tall pink wall
    kit.box(pen, 1062, high, 7, floor - high, "#c793b7");
    for (const spot of [1290, 1500]) kit.glow(pen, spot, 60, 230, PINK_LIGHT, 0.72);
    kit.glow(pen, 1190, 40, 120, "255, 214, 250", 0.9);
    kit.glow(pen, 640, 90, 260, PINK_LIGHT, 0.42);
    kit.glow(pen, 210, 90, 200, PINK_LIGHT, 0.3);
    kit.box(pen, 0, high, 10, floor - high, "#b988ab");                    // the corner of the room
    paintPrints(pen, 96, high + 66);
    paintPrints(pen, 1420, high + 50);
    paintPoster(pen, 300, 92, 46, 34, 1);
    paintPoster(pen, 372, 84, 22, 32, 2);
    kit.box(pen, 470, 84, 34, floor - 84, "#cf7f47");                      // an orange door
    kit.box(pen, 474, 90, 26, 34, "#dd9660");
    kit.box(pen, 497, 126, 3, 6, "#7f4a38");
    paintPoster(pen, 566, 88, 24, 34, 3);
    paintPoster(pen, 606, 96, 34, 26, 4);
    paintPoster(pen, 820, 86, 40, 50, 5);
    paintPoster(pen, 884, 92, 24, 30, 6);
    paintPoster(pen, 1240, 74, 74, 62, 7);
    for (const [x, y, s, turn] of [[1108, 44, 27, 0.35], [1172, 34, 23, -0.7], [1146, 92, 31, -0.25], [1352, 40, 22, 0.6], [676, 96, 17, 0.2], [712, 120, 14, 1.2]]) paintCurl(pen, x, y, s, turn);
    kit.box(pen, 1186, floor - 38, 26, 38, "#fbe9f4");                     // a white stand
    kit.box(pen, 1206, floor - 38, 6, 38, "#d9b3cd");
    kit.box(pen, 0, floor - 5, LOOP + 4, 5, "#c79fae");
    for (let i = 0; i < 6; i++) kit.wrapped(i * LOOP / 6 + 20, 20, function (x) { paintColumn(pen, x, high, floor + 2, 13); });
    People.paintRow(pen, { from: 30, to: LOOP - 30, y: floor + 9, every: 58, size: 0.36, poses: ["sit", "breathe", "sit", "reach"], air: "#d3aab6", howMuchAir: 0.5, seed: 11, mats: true });
  }

  function paintHighWindow(pen, x, y) {
    kit.box(pen, x, y, 76, 34, "#7d5f78");
    kit.box(pen, x + 3, y + 3, 70, 28, "#eef4e6");
    kit.box(pen, x + 3, y + 18, 70, 13, "#cfe0d2");
    for (const bar of [19, 37, 55]) kit.box(pen, x + bar, y, 2.4, 34, "#7d5f78");
  }

  // Small colored prints, taped up in crooked rows.
  function paintPrints(pen, x, y) {
    for (let i = 0; i < 15; i++) {
      const px = x + (i % 5) * 26 + kit.hash(i + x, 552) * 7, py = y + Math.floor(i / 5) * 27 + kit.hash(i + x, 553) * 8;
      if (kit.hash(i + x, 554) < 0.14) continue;
      paintPoster(pen, px, py, 14 + kit.hash(i + x, 555) * 9, 15 + kit.hash(i + x, 559) * 8, i + x);
    }
  }

  // One sheet of paper with a simple shape on it.
  function paintPoster(pen, x, y, w, h, n) {
    const papers = ["#f3d9cd", "#dc8a72", "#9a9fc4", "#cf7088", "#e9bd80", "#a5b0a6", "#f8e6e6"];
    const inks = ["#a84f68", "#5b6490", "#f0d2b4", "#6d4a72", "#c07a56"];
    const shape = Math.floor(kit.hash(n, 556) * 4), s = Math.min(w, h) * 0.3, mx = x + w / 2, my = y + h / 2;
    kit.box(pen, x + 1.5, y + 2, w, h, "rgba(120, 70, 100, 0.25)");
    kit.box(pen, x, y, w, h, kit.pick(papers, n, 557));
    pen.beginPath();
    if (shape === 0) kit.circle(pen, mx, my, s);
    if (shape === 1) { pen.moveTo(mx, my - s * 1.2); pen.quadraticCurveTo(mx + s * 1.6, my, mx, my + s * 1.2); pen.quadraticCurveTo(mx - s * 1.6, my, mx, my - s * 1.2); }
    if (shape === 2) for (let k = -1; k <= 1; k++) pen.rect(x + w * 0.18, my + k * s * 0.8 - 1.5, w * 0.64, 3);
    if (shape === 3) for (let k = 0; k < 5; k++) kit.circle(pen, mx + Math.cos(k * 1.257) * s * 0.7, my + Math.sin(k * 1.257) * s * 0.7, s * 0.5);
    pen.fillStyle = kit.pick(inks, n, 558);
    pen.fill();
  }

  // A curly piece of carved wood, like a wave or a wing.
  function paintCurl(pen, x, y, s, turn) {
    pen.save();
    pen.translate(x + 4, y + 5);
    pen.rotate(turn);
    pen.beginPath();
    traceCurl(pen, s);
    pen.fillStyle = "rgba(120, 50, 110, 0.28)";                  // its shadow on the wall
    pen.fill();
    pen.translate(-4, -5);
    pen.beginPath();
    traceCurl(pen, s);
    pen.fillStyle = "#8d5a42";
    pen.fill();
    pen.beginPath();
    pen.moveTo(-s * 1.1, -s * 0.25);                                       // the grain of the wood
    pen.quadraticCurveTo(-s * 0.4, s * 0.2, s * 0.1, -s * 0.2);
    pen.moveTo(s * 0.35, s * 0.05);
    pen.quadraticCurveTo(s * 0.7, -s * 0.4, s * 1.15, -s * 0.4);
    pen.moveTo(-s * 0.3, s * 0.45);
    pen.quadraticCurveTo(-s * 0.1, s * 0.15, s * 0.2, s * 0.1);
    pen.lineWidth = s * 0.1;
    pen.strokeStyle = "#c08a62";
    pen.stroke();
    pen.restore();
  }

  function traceCurl(pen, s) {
    pen.moveTo(-s * 1.4, -s * 0.6);
    pen.quadraticCurveTo(-s, -s * 0.15, -s * 0.55, -s * 0.45);
    pen.bezierCurveTo(-s * 0.2, -s * 0.8, s * 0.2, -s * 0.6, s * 0.3, -s * 0.2);
    pen.bezierCurveTo(s * 0.6, -s * 0.7, s * 1.1, -s * 0.9, s * 1.45, -s * 0.35);
    pen.quadraticCurveTo(s * 1.05, -s * 0.2, s * 0.95, s * 0.2);
    pen.bezierCurveTo(s * 0.7, s * 0.6, s * 0.35, s * 0.2, s * 0.15, s * 0.5);
    pen.bezierCurveTo(-s * 0.05, s * 0.95, -s * 0.5, s * 0.8, -s * 0.5, s * 0.3);
    pen.quadraticCurveTo(-s, s * 0.35, -s * 1.4, -s * 0.6);
  }

  // A round white column. The light comes from the right, so its left side is in the shade.
  function paintColumn(pen, x, top, base, w) {
    const bands = ["#a57f97", "#c9a4b6", "#ead0da", "#fbeaf0", "#f6cdea"];
    bands.forEach(function (color, i) { kit.box(pen, x - w / 2 + i * w / 5, top, w / 5 + 0.5, base - top, color); });
    kit.box(pen, x - w * 0.9, top, w * 1.8, w * 0.3, "#e2c3d0");             // a square cap on top
    pen.beginPath();
    kit.polygon(pen, [x - w * 0.8, top + w * 0.3, x + w * 0.8, top + w * 0.3, x + w * 0.5, top + w * 0.85, x - w * 0.5, top + w * 0.85]);
    pen.fillStyle = "#cfaabd";
    pen.fill();
    kit.box(pen, x - w * 0.62, base - w * 0.3, w * 1.24, w * 0.3, "#b98fa3");
  }

  // Closer to you: big columns, dome lamps, tree-trunk stools, and people on their mats.
  function paintHallNear(pen) {
    const base = 283;
    for (const spot of [180, 580, 980, 1380]) kit.wrapped(spot, 60, function (x) { paintDomeLamp(pen, x, 74); });
    const crowd = { size: 0.5, poses: ["sit", "breathe", "sit", "reach", "sway"], air: "#cfa5ae", howMuchAir: 0.36, mats: true };
    People.paintRow(pen, Object.assign({ from: 40, to: LOOP - 40, y: base + 6, every: 88, seed: 21 }, crowd));
    for (let i = 0; i < 4; i++) {
      kit.wrapped(i * 400 + 20, 60, function (x) {
        pen.beginPath();
        kit.oval(pen, x + 4, base + 2, 26, 5);
        pen.fillStyle = "rgba(90, 44, 74, 0.25)";
        pen.fill();
        paintColumn(pen, x, 12, base, 26);
        if (i % 2 === 0) paintTrunk(pen, x, base + 8, 58, 40);             // one wraps around the column
        paintTrunk(pen, x + (i % 2 ? 52 : 78), base + 14, 26, 22);
      });
    }
    People.paintRow(pen, Object.assign({}, crowd, { from: 96, to: LOOP - 60, y: base + 26, every: 132, seed: 34, size: 0.6 }));
  }

  // A stool cut from a tree, with bark stripes.
  function paintTrunk(pen, x, base, w, h) {
    kit.box(pen, x - w / 2, base - h, w, h, "#8c5f58");
    for (let k = 0; k * 5 < w; k++) kit.box(pen, x - w / 2 + k * 5, base - h, 2, h, k % 3 ? "#7a504e" : "#a37468");
    kit.box(pen, x + w * 0.24, base - h, w * 0.26, h, "rgba(70, 30, 56, 0.22)");
    pen.beginPath();
    kit.oval(pen, x, base, w / 2, w * 0.1);
    pen.fillStyle = "#7a504e";
    pen.fill();
    pen.beginPath();
    kit.oval(pen, x, base - h, w / 2, w * 0.13);
    pen.fillStyle = "#c89a84";
    pen.fill();
  }

  function paintDomeLamp(pen, x, y) {
    kit.box(pen, x - 1, 0, 2, y - 20, "#8f6d84");
    kit.box(pen, x - 6, y - 26, 12, 14, "#7f6477");
    pen.beginPath();
    pen.arc(x, y + 6, 24, Math.PI, kit.TAU);
    pen.closePath();
    pen.fillStyle = "#b79bab";
    pen.fill();
    pen.beginPath();
    pen.arc(x, y + 6, 24, Math.PI * 1.62, kit.TAU);
    pen.lineTo(x, y + 6);
    pen.fillStyle = "#8d7186";
    pen.fill();
    kit.line(pen, x - 15, y - 4, x - 8, y - 11, 3, "#efdbe5");
    pen.beginPath();
    kit.oval(pen, x, y + 6, 24, 4);
    pen.fillStyle = "#fff0f6";
    pen.fill();
  }

  // Brown paper diamonds on threads, with ribbons on both ends. They turn a tiny bit in the air.
  function drawPaperDiamonds(ctx, view, t) {
    const speed = 0.42, slide = kit.layerY(view, speed), diamonds = [];
    kit.eachTile(view, speed, 78, function (i, x) {
      if (((i % 9) + 9) % 9 > 5) return;                        // six in a row, then a rest
      diamonds.push({ x: x, y: 128 + kit.hash(i, 561) * 26 + slide + Math.sin(t * 0.9 + i) * 1.5, wide: 27 * (0.9 + 0.1 * Math.sin(t * 0.7 + i * 2)), n: i });
    });
    ctx.beginPath();
    for (const d of diamonds) { ctx.moveTo(d.x, d.y - 90); ctx.lineTo(d.x, d.y - 11); }
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#f7e4ea";
    ctx.stroke();
    ctx.beginPath();
    for (const d of diamonds) {
      const blow = Math.sin(t * 1.3 + d.n * 2) * 2.5;
      for (const side of [-1, 1]) {
        ctx.moveTo(d.x + side * d.wide, d.y);
        ctx.quadraticCurveTo(d.x + side * d.wide + blow, d.y + 14, d.x + side * d.wide - blow, d.y + 27);
      }
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#7b4d5e";
    ctx.stroke();
    BROWN_PAPER.forEach(function (paper, color) {
      ctx.beginPath();
      for (const d of diamonds) if (((d.n % 3) + 3) % 3 === color) kit.polygon(ctx, [d.x - d.wide, d.y, d.x, d.y - 13, d.x + d.wide, d.y, d.x, d.y + 13]);
      ctx.fillStyle = paper;
      ctx.fill();
    });
    ctx.beginPath();
    for (const d of diamonds) kit.polygon(ctx, [d.x - d.wide * 0.5, d.y, d.x, d.y - 6.5, d.x + d.wide * 0.5, d.y, d.x, d.y + 6.5]);
    ctx.fillStyle = "rgba(255, 226, 206, 0.3)";
    ctx.fill();
  }

  const DISCO = 390;           // where the disco ball hangs on the repeating picture

  function drawDiscoBall(ctx, view, t) {
    const y = 88 + kit.layerY(view, 0.46);
    eachCopy(view, 0.46, DISCO, 60, function (x) {
      kit.box(ctx, x - 0.7, 0, 1.4, y - 16, "#8f6d84");
      kit.glow(ctx, x, y, 46, "255, 226, 250", 0.5);
      ctx.beginPath();
      kit.circle(ctx, x, y, 18);
      ctx.fillStyle = "#a58aa2";
      ctx.fill();
      ctx.beginPath();                                          // little mirrors that light up one after another
      for (let row = -2; row <= 2; row++) {
        const half = Math.sqrt(1 - row * row / 7) * 16;
        for (let k = -2; k <= 2; k++) if (Math.sin(t * 2 + row * 2.1 + k * 1.7) > -0.1) ctx.rect(x + half * k / 2.6 - 2.4, y + row * 6.4 - 2.4, 4.8, 4.8);
      }
      ctx.fillStyle = "#fbeaf6";
      ctx.fill();
    });
  }

  // Spots of light from the disco ball walk slowly along the walls.
  function drawDiscoDots(ctx, view, t) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const x = ((kit.hash(i, 565) * 1500 + t * (9 + i % 4 * 3) - view.x * 0.31) % (view.w + 60) + view.w + 60) % (view.w + 60) - 30;
      kit.oval(ctx, x, 104 + kit.hash(i, 566) * 130, 6, 4);
    }
    ctx.fillStyle = "rgba(255, 244, 252, 0.5)";
    ctx.fill();
  }

  // The way into the hall: a brick wall, a wide open door, and pink light falling out.
  function paintHallDoorway(pen) {
    kit.box(pen, 0, 0, 84, 620, "#9b5f66");
    for (let row = 0; row < 62; row++) {
      for (let k = 0; k < 5; k++) if (kit.hash(row * 5 + k, 567) < 0.6) kit.box(pen, k * 20 - (row % 2) * 10, row * 10, 18, 8, kit.pick(["#a96b6e", "#8f5661", "#b07570"], row * 5 + k, 568));
    }
    kit.box(pen, 0, 0, 5, 620, "#e0a08c");
    kit.box(pen, 84, 0, 92, 620, "#7a4a60");
    kit.box(pen, 84, 0, 92, 128, "#a96b6e");
    kit.box(pen, 78, 122, 98, 12, "#e4c0b4");                    // the stone over the door
    kit.box(pen, 92, 134, 58, 486, "#f7cbe8");
    kit.glow(pen, 124, 250, 130, PINK_LIGHT, 0.7);
    pen.beginPath();                                             // the door itself, wide open
    kit.polygon(pen, [92, 134, 116, 148, 116, 620, 92, 620]);
    pen.fillStyle = "#4c7680";
    pen.fill();
    pen.beginPath();
    kit.polygon(pen, [97, 160, 111, 168, 111, 280, 97, 280]);
    pen.fillStyle = "#f3c39a";
    pen.fill();
    kit.box(pen, 84, 134, 8, 486, "#5f3f58");
    kit.box(pen, 150, 0, 26, 620, "#e9cbd6");                    // and the white inside
    kit.box(pen, 150, 0, 5, 620, "#b98fa3");
    kit.box(pen, 170, 0, 6, 620, "#fdf0f4");
    kit.glow(pen, 42, 176, 60, "255, 200, 110", 0.8);            // a lamp by the door
    kit.box(pen, 36, 166, 12, 18, "#ffe6b0");
    kit.box(pen, 33, 162, 18, 5, "#5a3a50");
  }

  // ==========================================================
  //  PLACE 3: THE GOLDEN ROOM, at night
  //  Peeling ochre paint, plants everywhere, and warm round lamps.
  // ==========================================================

  const LAMP_LIGHT = "255, 206, 120";
  const GOLD_FLOOR = 301;      // where the wall meets the floor, on the painted picture

  function drawGoldRoom(ctx, view, t) {
    const floor = 270 + kit.layerY(view, 0.46);
    ctx.fillStyle = kit.gradient(ctx, "pop-copper", 0, 268, 0, 520, ["#c98a4e", "#a9643a", "#7a412e"]);
    ctx.fillRect(0, floor, view.w, view.h + view.soil - floor);
    ctx.fillStyle = "#3a2018";
    ctx.fillRect(0, 0, view.w, 60);
    stamp(ctx, view, 2, "wall");
    drawLampShine(ctx, view);
    stamp(ctx, view, 2, "floor");
    ctx.fillStyle = kit.gradient(ctx, "pop-gold-evening", 0, 0, 0, 230, ["rgba(38, 14, 20, 0.42)", "rgba(38, 14, 20, 0)"]);
    ctx.fillRect(0, 0, view.w, 230);
    kit.ceiling(ctx, view, "38, 16, 18");
    drawGlobeLamps(ctx, view, t);
    drawCandleLight(ctx, view, t);
  }

  function paintGoldWall(pen) {
    const wall = pen.createLinearGradient(0, 104, 0, GOLD_FLOOR);
    ["#a87a34", "#c99a45", "#a9763c"].forEach(function (color, i) { wall.addColorStop(i / 2, color); });
    pen.fillStyle = wall;
    pen.fillRect(0, 104, LOOP + 4, GOLD_FLOOR - 104);
    paintPeeling(pen);
    paintOldCeiling(pen);
    kit.box(pen, 0, GOLD_FLOOR - 9, LOOP + 4, 9, "#6b4228");
    kit.box(pen, 0, GOLD_FLOOR - 9, LOOP + 4, 2, "#a8703f");
    paintCubbies(pen, 34, 156);
    paintOldMirror(pen, 300, 132);
    paintRestTable(pen, 400);
    paintHalfMoonMirror(pen, 650);
    paintScreen(pen, 776, 216);
    paintGlassDoors(pen, 984);
    paintClimber(pen, 1168, 122, 172, 5);
    paintPottedPlant(pen, 1230, GOLD_FLOOR, 1.2, 3);
    paintCabinet(pen, 1330);
    paintTallWindow(pen, 1496);
  }

  // Old paint that comes off in flakes: every layer shows another color.
  function paintPeeling(pen) {
    const layers = [["#a5762f", 90, 22], ["#ddb75c", 130, 15], ["#ead49a", 80, 9], ["#875f2e", 90, 7], ["#c79f52", 90, 8]];
    layers.forEach(function ([color, count, size], layer) {
      for (let i = 0; i < count; i++) {
        const n = layer * 200 + i, cluster = Math.floor(kit.hash(n, 571) * 15);
        const px = cluster * LOOP / 15 + (kit.hash(n, 572) - 0.5) * 130, py = 112 + Math.pow(kit.hash(n, 573), 1.3) * 176;
        kit.wrapped((px + LOOP) % LOOP, 50, function (x) { paintFlake(pen, x, py, size * (0.4 + kit.hash(n, 574)), n, color); });
      }
    });
  }

  function paintFlake(pen, x, y, size, n, color) {
    for (const [shift, paint] of [[1.6, "rgba(84, 50, 24, 0.35)"], [0, color]]) {
      pen.beginPath();
      for (let k = 0; k < 15; k++) {
        const angle = k * kit.TAU / 15, far = size * (0.55 + kit.hash(n * 15 + k, 575) * 0.6);
        pen.lineTo(x + shift + Math.cos(angle) * far, y + shift + Math.sin(angle) * far * 1.25);
      }
      pen.closePath();
      pen.fillStyle = paint;
      pen.fill();
    }
  }

  // A dark ceiling with big old water stains. The stains are flat because we see them from below.
  function paintOldCeiling(pen) {
    const ceiling = pen.createLinearGradient(0, 0, 0, 98);
    ceiling.addColorStop(0, "#3a2018");
    ceiling.addColorStop(1, "#7d5430");
    pen.fillStyle = ceiling;
    pen.fillRect(0, 0, LOOP + 4, 98);
    for (let i = 0; i < 130; i++) {
      const y = 6 + kit.hash(i, 581) * 88, size = 8 + kit.hash(i, 582) * 30;
      const color = kit.pick(["rgba(40, 20, 16, 0.5)", "rgba(40, 20, 16, 0.4)", "rgba(196, 146, 78, 0.45)", "rgba(224, 182, 110, 0.38)"], i, 583);
      kit.wrapped(kit.hash(i, 584) * LOOP, 50, function (x) {
        pen.beginPath();
        for (let k = 0; k < 9; k++) {
          const angle = k * kit.TAU / 9, far = size * (0.5 + kit.hash(i * 9 + k, 585) * 0.7);
          pen.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.26);
        }
        pen.fillStyle = color;
        pen.fill();
      });
    }
    kit.box(pen, 0, 94, LOOP + 4, 5, "#a87842");
    kit.box(pen, 0, 99, LOOP + 4, 6, "#5d3a22");
  }

  // A huge wooden shelf of little square mail boxes, with a jungle on top.
  function paintCubbies(pen, x, top) {
    const across = 13, down = 8, cell = 16, w = across * cell + 8, base = GOLD_FLOOR;
    kit.box(pen, x + 5, top + 4, w, base - top - 4, "rgba(60, 30, 18, 0.35)");
    kit.box(pen, x, top, w, base - top, "#6a3d25");
    kit.box(pen, x, top, w, 3, "#a0673c");
    for (let row = 0; row < down; row++) {
      for (let k = 0; k < across; k++) {
        const cx = x + 5 + k * cell, cy = top + 6 + row * cell, n = row * across + k;
        kit.box(pen, cx, cy, cell - 2.4, cell - 2.4, "#371d17");
        kit.box(pen, cx, cy + cell - 4.4, cell - 2.4, 2, "#8a5633");
        const what = kit.hash(n, 586);
        if (what < 0.16) kit.box(pen, cx + 4, cy + 5, 4, 7, kit.pick(["#e8d6ae", "#b7683c", "#7c9a86"], n, 587));
        else if (what < 0.3) for (let b = 0; b < 3; b++) kit.box(pen, cx + 2 + b * 3, cy + 3 + b, 2.4, 9 - b, kit.pick(["#c9a15c", "#8f4b3a", "#d8c79c", "#5f7f76"], n + b, 588));
        else if (what < 0.42) paintLeaves(pen, cx + 7, cy + 6, 5, 5, n, "#6f9455");
      }
    }
    for (let i = 0; i < 9; i++) paintLeaves(pen, x + 14 + i * 24, top - 6 - kit.hash(i, 589) * 12, 15, 9, i, i % 2 ? "#5f8a4c" : "#48703f");
    kit.box(pen, x + w * 0.5 - 16, top - 28, 32, 27, "#7d4b2c");      // an old wooden box
    kit.box(pen, x + w * 0.5 - 11, top - 23, 22, 14, "#e0b469");
    for (let i = 0; i < 7; i++) paintVine(pen, x + 10 + i * 34, top - 2, 22 + kit.hash(i, 590) * 52, i, i % 2 ? "#6d9853" : "#517a44");
    paintClimber(pen, x + w + 14, top - 10, 150, 9);
  }

  // A bunch of pointed leaves.
  function paintLeaves(pen, x, y, size, count, seed, green) {
    for (const [color, scale] of [[kit.darker(green, 0.2), 1], [green, 0.8]]) {
      pen.beginPath();
      for (let k = 0; k < count; k++) {
        const angle = -Math.PI * (0.08 + 0.84 * (k + kit.hash(seed * 20 + k, 591) * 0.6) / count), far = size * scale * (0.7 + kit.hash(seed * 20 + k, 592) * 0.6);
        const tx = x + Math.cos(angle) * far, ty = y + Math.sin(angle) * far, bend = far * 0.28;
        pen.moveTo(x, y);
        pen.quadraticCurveTo((x + tx) / 2 - Math.sin(angle) * bend, (y + ty) / 2 + Math.cos(angle) * bend, tx, ty);
        pen.quadraticCurveTo((x + tx) / 2 + Math.sin(angle) * bend, (y + ty) / 2 - Math.cos(angle) * bend, x, y);
      }
      pen.fillStyle = color;
      pen.fill();
    }
  }

  function paintVine(pen, x, y, long, seed, green) {
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + 7, y + long * 0.5, x + 1, y + long);
    pen.lineWidth = 1.4;
    pen.strokeStyle = kit.darker(green, 0.3);
    pen.stroke();
    pen.beginPath();
    for (let k = 0; k * 6 < long; k++) {
      const side = k % 2 ? 1 : -1, size = 3 + kit.hash(seed * 20 + k, 593) * 2.6;
      kit.oval(pen, x + 5 * Math.sin(Math.PI * k * 6 / long) + side * size, y + k * 6, size, size * 0.68);
    }
    pen.fillStyle = green;
    pen.fill();
  }

  // A plant that climbs up a pole almost to the ceiling.
  function paintClimber(pen, x, top, tall, seed) {
    kit.box(pen, x - 11, top + tall - 20, 22, 26, "#a8583a");
    kit.box(pen, x - 13, top + tall - 22, 26, 6, "#c97a50");
    ["#36582f", "#4c7540", "#6a944c", "#8db563"].forEach(function (color, layer) {      // dark leaves behind, light ones in front
      pen.beginPath();
      for (let k = 0; k < 34 - layer * 6; k++) {
        const n = seed * 200 + layer * 40 + k, part = kit.hash(n, 594), wide = (27 - layer * 5) * (0.55 + 0.45 * Math.sin(part * 3 + 0.3));
        const lx = x - layer + (kit.hash(n, 595) - 0.5) * 2 * wide, ly = top + part * (tall - 22), size = 7 - layer * 0.8;
        pen.moveTo(lx, ly + size * 1.3);
        pen.quadraticCurveTo(lx - size * 1.3, ly - size * 0.3, lx, ly - size * 0.6);
        pen.quadraticCurveTo(lx + size * 1.3, ly - size * 0.3, lx, ly + size * 1.3);
      }
      pen.fillStyle = color;
      pen.fill();
    });
  }

  function paintPottedPlant(pen, x, base, size, seed) {
    paintLeaves(pen, x, base - 26 * size, 46 * size, 9, seed, "#5f8f50");
    pen.beginPath();
    kit.polygon(pen, [x - 13 * size, base - 28 * size, x + 13 * size, base - 28 * size, x + 9 * size, base, x - 9 * size, base]);
    pen.fillStyle = "#b5623e";
    pen.fill();
    kit.box(pen, x - 14 * size, base - 30 * size, 28 * size, 6 * size, "#cf8054");
  }

  // White, carved old woodwork with a tall mirror in it.
  function paintOldMirror(pen, x, top) {
    const base = GOLD_FLOOR;
    kit.box(pen, x - 8, top, 92, 12, "#efe2c4");
    kit.box(pen, x - 3, top + 12, 82, base - top - 12, "#dccba6");
    for (const side of [0, 63]) { kit.box(pen, x + side, top + 12, 13, base - top - 12, "#f3e8cd"); kit.box(pen, x + side + 5, top + 20, 2, base - top - 34, "#cbb68c"); }
    kit.box(pen, x + 17, top + 20, 42, 30, "#4a2a22");                 // a little dark picture
    kit.box(pen, x + 22, top + 25, 32, 20, "#8a6a4c");
    kit.box(pen, x + 14, top + 58, 48, 78, "#6e4128");
    kit.box(pen, x + 18, top + 62, 40, 70, "#c9b489");
    pen.beginPath();
    kit.polygon(pen, [x + 18, top + 110, x + 58, top + 78, x + 58, top + 132, x + 18, top + 132]);
    pen.fillStyle = "#a98a5c";
    pen.fill();
    kit.line(pen, x + 24, top + 88, x + 40, top + 68, 3, "#efe3c0");
    kit.box(pen, x + 8, top + 142, 62, 6, "#efe2c4");
  }

  // A soft table for resting, with a blanket and a white pillow.
  function paintRestTable(pen, x) {
    const base = GOLD_FLOOR;
    paintLeaves(pen, x + 126, base - 40, 60, 9, 12, "#547f48");
    for (const side of [10, 104]) kit.line(pen, x + side, base - 34, x + side + (side < 50 ? -6 : 6), base, 4, "#6b4228");
    kit.box(pen, x, base - 44, 116, 13, "#7b4a32");
    pen.beginPath();
    pen.moveTo(x + 26, base - 46);
    pen.lineTo(x + 116, base - 46);
    pen.lineTo(x + 119, base - 16);
    pen.quadraticCurveTo(x + 70, base - 8, x + 24, base - 17);
    pen.fillStyle = "#8c5a42";
    pen.fill();
    pen.beginPath();
    kit.roundBox(pen, x - 2, base - 56, 34, 13, 6);
    pen.fillStyle = "#f7ecd6";
    pen.fill();
    kit.box(pen, x + 40, 172, 34, 64, "#8a5030");                      // a wooden rack on the wall
    for (let k = 0; k < 4; k++) kit.box(pen, x + 44 + k * 7.4, 176, 4, 56, "#b87a49");
  }

  // The half-round mirror over the cabinet, with all kinds of small plants in front.
  function paintHalfMoonMirror(pen, x) {
    const base = GOLD_FLOOR, top = base - 60;
    kit.box(pen, x - 84, top, 76, 60, "#f0e4c8");                      // white counter on the left
    kit.box(pen, x - 84, top, 76, 4, "#fff6e0");
    kit.box(pen, x - 12, top + 8, 104, 52, "#94552d");                 // wooden cabinet on the right
    kit.box(pen, x - 14, top + 4, 108, 6, "#c48347");
    for (let k = 0; k < 4; k++) { kit.box(pen, x - 8 + k * 25, top + 16, 22, 38, "#a96838"); kit.box(pen, x - 8 + k * 25, top + 16, 22, 2, "#cf8f55"); }
    pen.beginPath();
    pen.arc(x, top + 1, 66, Math.PI, kit.TAU);
    pen.closePath();
    pen.fillStyle = "#5a3522";
    pen.fill();
    pen.beginPath();
    pen.arc(x, top + 1, 60, Math.PI, kit.TAU);
    pen.closePath();
    pen.fillStyle = "#ead6a4";
    pen.fill();
    for (const [side, tone] of [[-60, "#d2b678"], [20, "#d9c084"]]) {
      pen.save();
      pen.clip();
      pen.beginPath();
      kit.polygon(pen, [x + side, top, x + side + 30, top - 70, x + side + 48, top - 70, x + side + 22, top]);
      pen.fillStyle = tone;
      pen.fill();
      pen.restore();
      pen.beginPath();
      pen.arc(x, top + 1, 60, Math.PI, kit.TAU);
      pen.closePath();
    }
    for (let k = 1; k < 4; k++) kit.line(pen, x, top, x + Math.cos(Math.PI * (1 + k / 4)) * 62, top + Math.sin(Math.PI * (1 + k / 4)) * 62, 2.4, "#5a3522");
    for (let k = 0; k < 6; k++) {
      const px = x - 52 + k * 21;
      kit.box(pen, px - 5, top - 9, 10, 10, kit.pick(["#c96f45", "#e8d9b2", "#8a5636"], k, 596));
      paintLeaves(pen, px, top - 8, 13 + kit.hash(k, 597) * 9, 6, k + 40, k % 2 ? "#6b9650" : "#4d7843");
    }
    paintPottedPlant(pen, x - 72, top, 0.8, 7);
    kit.box(pen, x - 1, 105, 1.4, 20, "#6b4228");                      // one more plant hangs above
    paintLeaves(pen, x - 40, 148, 26, 9, 8, "#6b9650");
    kit.box(pen, x - 41, 105, 1.4, 44, "#6b4228");
    paintVine(pen, x - 46, 146, 34, 3, "#6b9650");
    paintVine(pen, x - 34, 146, 26, 4, "#517a44");
  }

  function paintScreen(pen, x, top) {
    for (const [side, tone] of [[0, "#a4632f"], [26, "#8a5028"]]) {
      kit.box(pen, x + side, top, 26, GOLD_FLOOR - top, tone);
      kit.box(pen, x + side + 5, top + 7, 16, 30, kit.lighter(tone, 0.16));
      kit.box(pen, x + side + 5, top + 43, 16, 34, kit.lighter(tone, 0.16));
    }
  }

  // Tall double doors with glass. Outside it is night.
  function paintGlassDoors(pen, x) {
    const top = 112, base = GOLD_FLOOR + 1, wood = "#8f5a30", light = "#c98a4c";
    paintCurtain(pen, x - 108, 122, 62, base - 128);
    paintCurtain(pen, x + 118, 122, 40, base - 128);
    kit.box(pen, x - 44, top - 6, 160, base - top + 6, wood);
    kit.box(pen, x - 44, top - 6, 160, 5, light);
    kit.box(pen, x - 34, top + 4, 140, 36, "#33405e");                 // the window above the doors
    kit.box(pen, x - 34, top + 4, 140, 14, "#f0e6cc");
    for (const side of [-36, 38]) {
      kit.box(pen, x + side, top + 48, 70, base - top - 48, light);
      kit.box(pen, x + side + 9, top + 57, 52, 96, "#2f3c5b");
      kit.box(pen, x + side + 12, top + 57, 20, 70, "#46536f");         // a house over there
      kit.box(pen, x + side + 16, top + 68, 9, 13, "#f2c46e");
      kit.box(pen, x + side + 9, top + 130, 52, 23, "#4a4a5e");
      kit.box(pen, x + side + 9, top + 158, 52, 24, wood);
      kit.box(pen, x + side, top + 48, 3, base - top - 48, "#e3aa68");
    }
    kit.line(pen, x - 20, top + 140, x + 8, top + 76, 5, "rgba(255, 236, 190, 0.2)");
    kit.box(pen, x + 30, top + 118, 4, 18, "#4a2a22");
    kit.box(pen, x + 40, top + 118, 4, 18, "#4a2a22");
  }

  function paintCurtain(pen, x, y, w, h) {
    kit.box(pen, x - 4, y - 5, w + 8, 4, "#6b4228");
    kit.box(pen, x, y, w, h, "#f6ead0");
    for (let k = 0; k * 11 < w; k++) kit.box(pen, x + k * 11 + 6, y, 4, h, "#ddcaa0");
  }

  // A tall window with a curtain half open, and a plant on the sill.
  function paintTallWindow(pen, x) {
    kit.box(pen, x - 52, 116, 104, 134, "#8f5a30");
    kit.box(pen, x - 45, 123, 90, 120, "#33405e");
    kit.box(pen, x - 30, 160, 34, 83, "#47546f");
    kit.box(pen, x - 22, 176, 9, 13, "#f2c46e");
    kit.box(pen, x - 1.5, 123, 3, 120, "#8f5a30");
    kit.box(pen, x - 45, 164, 90, 3, "#8f5a30");
    paintCurtain(pen, x + 8, 122, 42, 146);
    kit.box(pen, x - 58, 246, 116, 7, "#c98a4c");
    for (const side of [-40, -16]) paintLeaves(pen, x + side, 246, 26, 7, side + 60, "#6b9650");
  }

  // A low cabinet with candles and a leaning chair next to it.
  function paintCabinet(pen, x) {
    const base = GOLD_FLOOR;
    kit.box(pen, x - 44, base - 46, 96, 46, "#7d4727");
    kit.box(pen, x - 48, base - 50, 104, 6, "#b87a49");
    for (const side of [-38, 8]) kit.box(pen, x + side, base - 38, 36, 32, "#935831");
    for (const [side, tall] of [[-34, 16], [-22, 24], [-10, 13], [34, 20]]) {
      kit.box(pen, x + side - 3, base - 50 - tall, 6, tall, "#fff2d2");
      kit.glow(pen, x + side, base - 54 - tall, 16, LAMP_LIGHT, 0.8);
      pen.beginPath();
      kit.oval(pen, x + side, base - 54 - tall, 2, 4);
      pen.fillStyle = "#fffbe0";
      pen.fill();
    }
    paintLeaves(pen, x + 14, base - 50, 26, 8, 21, "#5f8f50");
    kit.box(pen, x - 30, 150, 60, 48, "#6b4228");                      // a picture of flowers
    kit.box(pen, x - 25, 155, 50, 38, "#efdca6");
    for (let k = 0; k < 5; k++) { pen.beginPath(); kit.circle(pen, x - 14 + k * 7, 170 + (k % 2) * 7, 5); pen.fillStyle = k % 2 ? "#c96f45" : "#d9984a"; pen.fill(); }
  }

  // On the shiny floor: people in a circle, purple blocks, mugs, candles and white flowers.
  function paintGoldFloor(pen) {
    const air = { air: "#b9763f", howMuchAir: 0.34, mats: true };
    People.paintRow(pen, Object.assign({ from: 30, to: LOOP - 30, y: 40, every: 84, seed: 51, size: 0.52, poses: ["breathe", "sit", "reach", "breathe", "stand"] }, air));
    for (let i = 0; i < 34; i++) {
      const x = 20 + i * LOOP / 34 + kit.hash(i, 601) * 14, y = 58 + kit.hash(i, 602) * 26, what = i % 5;
      if (what === 0) paintBlocks(pen, x, y);
      if (what === 1 || what === 3) paintWhiteFlower(pen, x, y, i);
      if (what === 2) paintMug(pen, x, y, i);
      if (what === 4) paintFloorCandle(pen, x, y);
    }
    People.paintRow(pen, Object.assign({ from: 70, to: LOOP - 60, y: 84, every: 210, seed: 63, size: 0.62, poses: ["sit", "reach", "breathe"] }, air));
  }

  function paintBlocks(pen, x, y) {
    for (const [up, shift] of [[0, 0], [8, 2]]) {
      kit.box(pen, x + shift - 10, y - 8 - up, 20, 8, "#8a5478");
      kit.box(pen, x + shift - 10, y - 8 - up, 20, 2, "#b37f9e");
    }
  }

  function paintWhiteFlower(pen, x, y, i) {
    const dir = i % 2 ? 1 : -1;
    kit.line(pen, x, y, x + dir * 20, y + 4, 1.8, "#7c8a4c");
    pen.beginPath();
    for (let k = 0; k < 5; k++) kit.circle(pen, x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 2, 2.6);
    pen.fillStyle = "#fff3dc";
    pen.fill();
  }

  function paintMug(pen, x, y, i) {
    const color = kit.pick(["#5f8a94", "#e9d9b8", "#c8663f"], i, 603);
    pen.beginPath();
    kit.circle(pen, x + 6, y - 5, 3);
    pen.lineWidth = 1.6;
    pen.strokeStyle = color;
    pen.stroke();
    kit.box(pen, x - 5, y - 10, 10, 10, color);
    kit.box(pen, x - 5, y - 10, 10, 2, kit.lighter(color, 0.4));
  }

  function paintFloorCandle(pen, x, y) {
    kit.glow(pen, x, y - 12, 24, LAMP_LIGHT, 0.8);
    kit.box(pen, x - 3.5, y - 9, 7, 9, "#fff0cc");
    pen.beginPath();
    kit.oval(pen, x, y - 12, 1.8, 3.6);
    pen.fillStyle = "#fffbe4";
    pen.fill();
  }

  // Round white lamps, and the light they leave on the floor.
  const LAMP_SPEED = 0.52, LAMP_EVERY = 340;

  function drawGlobeLamps(ctx, view, t) {
    kit.eachTile(view, LAMP_SPEED, LAMP_EVERY, function (i, x) {
      const y = 104 + kit.hash(i, 604) * 26 + kit.layerY(view, LAMP_SPEED);
      kit.box(ctx, x - 1.2, 0, 2.4, y, "#4a2a1e");
      kit.glow(ctx, x, y, 150, LAMP_LIGHT, 0.5 + 0.03 * Math.sin(t * 1.3 + i * 2));
      ctx.beginPath();
      kit.circle(ctx, x, y, 15);
      ctx.fillStyle = "#fff8e2";
      ctx.fill();
    });
  }

  function drawLampShine(ctx, view) {
    kit.eachTile(view, LAMP_SPEED, LAMP_EVERY, function (i, x) {
      ctx.save();
      ctx.translate(x, 306 + kit.layerY(view, LAMP_SPEED));
      ctx.scale(1, 0.34);
      kit.glow(ctx, 0, 0, 150, "255, 214, 140", 0.62);
      ctx.restore();
    });
  }

  function drawCandleLight(ctx, view, t) {
    eachCopy(view, 0.46, 1310, 60, function (x) { kit.glow(ctx, x, 198 + kit.layerY(view, 0.46), 60, LAMP_LIGHT, 0.4 + 0.1 * Math.sin(t * 7)); });
  }

  // Out of the pink hall, past one slice of night street, and into the golden room.
  function paintGoldDoorway(pen) {
    kit.box(pen, 0, 0, 34, 620, "#ead0da");
    kit.box(pen, 0, 0, 6, 620, "#fdf0f4");
    kit.box(pen, 26, 0, 8, 620, "#a57f97");
    const sky = pen.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, "#28305a");
    sky.addColorStop(1, "#5a527e");
    pen.fillStyle = sky;
    pen.fillRect(34, 0, 96, 620);
    for (let i = 0; i < 9; i++) kit.box(pen, 40 + kit.hash(i, 605) * 84, 50 + kit.hash(i, 606) * 110, 2, 2, "#f3e6c8");
    kit.box(pen, 34, 236, 54, 110, "#3d3a63");
    kit.box(pen, 84, 210, 46, 136, "#474270");
    for (const [x, y] of [[46, 252], [64, 252], [96, 228], [112, 256], [64, 286]]) kit.box(pen, x, y, 9, 13, "#f0bd66");
    kit.box(pen, 34, 344, 96, 276, "#4b4268");
    kit.glow(pen, 74, 212, 54, LAMP_LIGHT, 0.8);
    kit.box(pen, 72.5, 214, 3, 132, "#2a2444");
    pen.beginPath();
    kit.circle(pen, 74, 210, 8);
    pen.fillStyle = "#fff0c4";
    pen.fill();
    kit.box(pen, 130, 0, 106, 620, "#b98a3a");
    kit.box(pen, 130, 0, 6, 620, "#5d3a22");
    kit.box(pen, 230, 0, 6, 620, "#dcb25a");
    kit.box(pen, 140, 118, 84, 502, "#6b4228");
    kit.box(pen, 140, 118, 84, 6, "#c98a4c");
    kit.box(pen, 149, 130, 66, 490, "#f7d78c");
    kit.glow(pen, 182, 250, 120, "255, 230, 160", 0.9);
    pen.beginPath();                                                   // a wooden door with glass, wide open
    kit.polygon(pen, [149, 130, 176, 146, 176, 620, 149, 620]);
    pen.fillStyle = "#a4632f";
    pen.fill();
    pen.beginPath();
    kit.polygon(pen, [154, 150, 171, 160, 171, 300, 154, 300]);
    pen.fillStyle = "#45527a";
    pen.fill();
  }

  // One list of moving things. The game calls this every frame, before anything you can touch.
  const live = { back: drawPlaces };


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
      size: 7 + Math.random() * 4, color: PILES[placeAt(e.x)][Math.floor(Math.random() * 4)],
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
  //  5. LEAF PILE: run through it and everything flies up
  // ==========================================================

  // What lies on the floor here: leaves on the street, paper scraps in the hall, flower petals in the golden room.
  const PILES = [LEAF_COLORS, ["#e7a08a", "#f7e6cf", "#9a9fc4", "#d8708a"], ["#fff3dc", "#f0c25a", "#e78f3a", "#fff3dc"]];

  function traceScrap(ctx, place, size) {
    if (place === 1) kit.polygon(ctx, [-size, -size * 0.5, size * 0.8, -size * 0.6, size, size * 0.5, -size * 0.8, size * 0.6]);
    else traceLeaf(ctx, place === 2 ? size * 0.8 : size);
  }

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
          size: 8 + Math.random() * 4, color: PILES[placeAt(g.x)][i % 4], life: 0.9 + Math.random() * 0.4, turn: i, fall: 320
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
        kit.inked(ctx, function () { traceScrap(ctx, placeAt(g.x), 8); }, PILES[placeAt(g.x)][i % 4], 1.6, NIGHT);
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
      hallDoor = t.x;
      t.down(260, 90);
      t.coinRow(5, 40);

      // ----- Week 2, inside the artists' hall: a tent before the big gap -----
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
      t.mover(110, 20, 150, 40, 0, 4.4);
      t.mover(365, 45, 150, 0, 30, 3.8);
      t.coinRow(3, 130, 80);
      t.coinRow(3, 393, 140);
      goldDoor = t.x;
      t.hill(560, 110);
      t.coinRow(10, 70);

      // ----- the golden room: cushions up high -----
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

      // ----- one last windy floor, then the bell -----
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
