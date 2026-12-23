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
          roundShadow, box, line, rivet, glow, makeStrip, layerY, wrapped, eachTile, windUpKey,
          grumpyEye, gradient } = Art.kit;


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
  const PARTY = [CORAL, SUNNY, TEAL, PURPLE, BLUE];
  const HIDDEN = "rgba(0, 0, 0, 0)";    // see-through: no grass grows indoors

  const COLORS = {
    ink: NAVY,
    sky: "#223A78",
    skyStops: ["#223A78", "#2B4488", "#3A5298", "#4A64AC"],
    sun: "#FFF6D8", sunX: 0.13, sunY: 82, sunSize: 17,          // tonight it is the moon
    haze: "rgba(255, 226, 180, 0.07)",
    // ground: a pale concrete floor on top, old brick and shadow below
    cap: "#D9CDB8", capLight: "#FBF4E6", capDark: HIDDEN, trim: "#BCAE96",
    groundTop: "#8F5148", groundMid: "#7A4344", groundDeep: "#63383F",
    buried: "#A5685A", plant: HIDDEN, flower: HIDDEN,
    // blocks are bricks with fresh white paint
    stone: "#EADFCB", stoneLight: "#FFFBF0", stoneDark: "#C9B898", mortar: "#8C7760",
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
  //  2. THE WORLD: a November night in a big old loft
  //
  //  First the street at blue hour, where friends carry in the
  //  boxes. Then through the door, and you are inside: wooden
  //  ceiling, thick posts, brick, and everybody is there.
  //
  //  From far to near:
  //    far      the city at night, seen through the windows
  //    middle   the ceiling, the back wall and the crowd
  //    beams    the ceiling beams. They move, so the room feels deep
  //    near     thick posts, the front desk, the sofa, the plants
  //    front    the long red ribbon, the candles, and the street
  // ==========================================================

  const WOOD = "#C4843F";          // honey colored ceiling boards
  const BRICK = "#BC7A58";
  const PANEL = "#F3EFE6";         // white wall panels
  const FLOOR = "#DCCFB8";         // pale, worn concrete
  const BLACK = "#2B2933";
  const SHAPE_BLACK = "#4A4344";    // black things in the back are a bit softer, so the hero stays in front
  const NIGHT = "#1B2850";
  const LIT_AIR = "#EBCFA2";       // warm light in the air. Far things fade into it
  const LAMP = "255, 236, 190";    // the color of the glow, for kit.glow

  const WALL_TOP = 104, WALL_FOOT = 262;     // where the back wall starts and ends on the screen
  const FAR_SPEED = 0.16, NEAR_SPEED = 0.32;
  const POST_EVERY = 400;                    // steps from one thick post to the next

  function soft(color, howMuch) { return mix(color, LIT_AIR, howMuch); }

  // Like makeStrip, but the painter can use plain screen numbers.
  function strip(top, height, speed, below, paint) {
    return makeStrip(top, height, speed, below, function (pen) {
      pen.translate(0, -top);
      paint(pen);
    });
  }

  function shape(pen, points, color) {
    pen.beginPath();
    polygon(pen, points);
    pen.fillStyle = color;
    pen.fill();
  }

  // ---------- the city at night, far behind the glass ----------

  function paintNightCity(pen) {
    box(pen, 0, 90, 1604, 160, NIGHT);
    box(pen, 0, 175, 1604, 80, "#26366A");
    for (let i = 0; i < 40; i++) {
      const w = 26 + hash(i, 611) * 26, top = 218 - 20 - hash(i, 612) * 66;
      wrapped(i * 40 + 12, 40, function (x) {
        box(pen, x - w / 2, top, w, 140, i % 3 ? "#131D40" : "#182449");
        for (let k = 0; k < 7; k++) {
          if (hash(i * 9 + k, 613) > 0.5) continue;
          const lit = hash(i * 9 + k, 614) > 0.3 ? "#FFCE7D" : "#BFD6FF";
          box(pen, x - w / 2 + 4 + (k % 3) * (w - 8) / 3, top + 7 + Math.floor(k / 3) * 12, 3.4, 4.6, lit);
        }
      });
    }
  }

  // ---------- the back of the room ----------

  function paintRoom(pen) {
    paintCeilingBoards(pen);
    paintBackWall(pen);
    paintFloor(pen);
    paintGuests(pen);
  }

  // Long boards. They get thinner as they go away from you.
  function paintCeilingBoards(pen) {
    let y = WALL_TOP, high = 3;
    for (let row = 0; y > -50; row++, y -= high, high *= 1.22) {
      const dark = Math.min(0.42, 0.04 + row * 0.03);
      box(pen, 0, y - high, 1604, high + 1, darker(WOOD, dark));
      for (let k = 0; k < 9; k++) {
        const w = 70 + hash(row * 9 + k, 621) * 110, tint = hash(row * 9 + k, 622);
        wrapped(k * 178 + hash(row, 623) * 170, 190, function (x) {
          box(pen, x, y - high, w, high, tint > 0.5 ? darker(WOOD, dark + 0.1) : darker(WOOD, Math.max(0, dark - 0.08)));
        });
      }
      box(pen, 0, y - high, 1604, Math.max(1, high * 0.09), darker(WOOD, dark + 0.26));
    }
    // light from the lamps bounces off the wood
    for (let i = 0; i < 6; i++) wrapped(i * 267 + 120, 190, function (x) { glow(pen, x, 72, 150, "255, 214, 140", 0.5); });
  }

  // Eight pieces of wall, 200 wide: white panels, brick, elevators, windows.
  function paintBackWall(pen) {
    const pieces = ["panel", "panel", "brick", "lift", "brick", "window", "window", "window"];
    paintBrickWall(pen, 0, WALL_TOP, 1604, WALL_FOOT - WALL_TOP, 0.24);
    for (let i = 0; i < 8; i++) {
      const x = i * 200 + 100;
      if (pieces[i] === "panel") paintPanel(pen, x);
      if (pieces[i] === "lift") paintElevators(pen, x);
      if (pieces[i] === "window") for (const way of [-1, 1]) paintNightWindow(pen, x + way * 45, 128, 66, 90);
      if (i === 2) paintPoster(pen, x - 30, 150, 38, 48, 0, 0.3);
      if (i === 4) paintPoster(pen, x + 34, 146, 40, 50, 1, 0.3);
    }
    for (let i = 0; i <= 8; i++) paintPost(pen, i * 200, WALL_TOP + 12, WALL_FOOT, 15, 0.34);
    box(pen, 0, WALL_TOP - 2, 1604, 15, soft(darker(WOOD, 0.12), 0.24));       // the beam along the wall
    box(pen, 0, WALL_TOP - 2, 1604, 3, soft(lighter(WOOD, 0.3), 0.24));
    box(pen, 0, WALL_TOP + 10, 1604, 3, soft(darker(WOOD, 0.4), 0.24));
  }

  // Old bricks in rows, a few of them darker or lighter. fade: 0 is close, 1 is lost in the light.
  function paintBrickWall(pen, x, y, w, h, fade) {
    const wide = 20, high = 8;
    box(pen, x, y, w, h, soft(BRICK, fade));
    for (let row = 0; row * high < h; row++) {
      for (let k = 0; k * wide < w; k++) {
        const luck = hash(row * 83 + k, 631);
        if (luck < 0.62) continue;
        const shift = row % 2 ? wide / 2 : 0;
        const color = luck > 0.86 ? darker(BRICK, 0.13) : lighter(BRICK, 0.13);
        box(pen, x + k * wide + shift, y + row * high, Math.min(wide, w - k * wide - shift), high, soft(color, fade));
      }
    }
    pen.beginPath();
    for (let row = 0; row * high < h; row++) {
      pen.rect(x, y + row * high, w, 0.9);
      for (let k = 0; k * wide < w; k++) pen.rect(x + k * wide + (row % 2 ? wide / 2 : 0), y + row * high, 0.9, high);
    }
    pen.fillStyle = soft(darker(BRICK, 0.2), fade + 0.1);
    pen.fill();
  }

  // A white wall that stands in front of the bricks, with a light above it.
  function paintPanel(pen, x) {
    box(pen, x - 101, WALL_TOP + 22, 202, WALL_FOOT - WALL_TOP - 22, PANEL);
    box(pen, x - 101, WALL_TOP + 22, 202, 4, "#FFFFFF");
    box(pen, x - 1, WALL_TOP + 24, 1.4, WALL_FOOT - WALL_TOP - 24, "#DDD6C8");
    glow(pen, x, 150, 120, "255, 255, 255", 0.6);
  }

  // Two black elevator doors.
  function paintElevators(pen, x) {
    for (const way of [-1, 1]) {
      const left = x + way * 44 - 26;
      box(pen, left - 4, 154, 60, WALL_FOOT - 154, soft("#8F8A8A", 0.2));
      box(pen, left, 158, 52, WALL_FOOT - 158, soft(BLACK, 0.1));
      box(pen, left + 3, 158, 5, WALL_FOOT - 158, soft(BLACK, 0.26));
      box(pen, left + 25, 158, 2, WALL_FOOT - 158, soft("#8F8A8A", 0.2));
      box(pen, left + 19, 147, 14, 4, "#FFD27A");               // "it is here!"
    }
    box(pen, x - 4, 204, 8, 14, soft("#D9D4CC", 0.1));
  }

  // Tall windows. The glass is really a hole, so you see the city behind it.
  function paintNightWindow(pen, x, y, w, h) {
    const frame = soft("#5B4A48", 0.22);
    box(pen, x - w / 2 - 4, y - 7, w + 8, 7, soft(darker(BRICK, 0.2), 0.2));
    box(pen, x - w / 2 - 3, y, w + 6, h + 3, frame);
    for (let i = 0; i < 6; i++) {
      const across = w / 3, down = h / 2;
      pen.clearRect(x - w / 2 + (i % 3) * across + 1.5, y + Math.floor(i / 3) * down + 1.5, across - 3, down - 3);
    }
    shape(pen, [x - w * 0.3, y, x - w * 0.12, y, x - w * 0.4, y + h, x - w * 0.5, y + h, x - w * 0.5, y + h * 0.6], "rgba(255, 224, 170, 0.16)");
    box(pen, x - w / 2 - 6, y + h + 2, w + 12, 5, soft("#E8DCC6", 0.2));
  }

  // A thick square post with a chunky bracket on top.
  function paintPost(pen, x, top, foot, w, fade) {
    const wood = soft(WOOD, fade), shade = soft(darker(WOOD, 0.3), fade), light = soft(lighter(WOOD, 0.35), fade);
    box(pen, x - w / 2, top, w, foot - top, wood);
    box(pen, x - w / 2, top, w * 0.2, foot - top, light);
    box(pen, x + w * 0.24, top, w * 0.26, foot - top, shade);
    pen.beginPath();
    pen.rect(x - w * 0.12, top + w * 1.4, 1.2, (foot - top) * 0.35);        // cracks in the old wood
    pen.rect(x + w * 0.08, top + (foot - top) * 0.5, 1.2, (foot - top) * 0.3);
    pen.fillStyle = shade;
    pen.fill();
    shape(pen, [x - w * 1.5, top, x + w * 1.5, top, x + w * 1.3, top + w * 0.5, x + w * 0.62, top + w * 0.8,
                x - w * 0.62, top + w * 0.8, x - w * 1.3, top + w * 0.5], wood);
    box(pen, x - w * 1.45, top, w * 2.9, w * 0.14, light);
    shape(pen, [x - w * 1.3, top + w * 0.5, x + w * 1.3, top + w * 0.5, x + w * 0.62, top + w * 0.8, x - w * 0.62, top + w * 0.8], shade);
  }

  // Bright paper posters, painted by hand. Only shapes and squiggles, no words.
  const POSTER_PAINTS = [["#F6C431", "#D8392F", "#2F4FA8"], ["#F6C431", "#2F4FA8", "#D8392F"], ["#FF8A5C", "#2A7F78", "#D8392F"]];

  function paintPoster(pen, x, y, w, h, kind, fade) {
    const paints = POSTER_PAINTS[kind % 3].map(function (color) { return soft(color, fade); });
    box(pen, x - w / 2, y, w, h, paints[0]);
    wavyBand(pen, x - w / 2 + w * 0.05, y + h * 0.07, w * 0.9, h * 0.86, soft("#FFFBEF", fade * 0.6));
    // three blocks of color, a fat wave, and a row of short sticks
    for (let k = 0; k < 3; k++) box(pen, x - w * 0.34 + k * w * 0.24, y + h * (0.2 + (k % 2) * 0.03), w * 0.2, h * 0.17, paints[1 + k % 2]);
    pen.beginPath();
    pen.moveTo(x - w * 0.32, y + h * 0.53);
    for (let k = 0; k < 3; k++) pen.quadraticCurveTo(x - w * (0.22 - k * 0.21), y + h * (k % 2 ? 0.66 : 0.4), x - w * (0.11 - k * 0.21), y + h * 0.53);
    pen.lineWidth = h * 0.09;
    pen.strokeStyle = paints[2];
    pen.stroke();
    pen.beginPath();
    for (let k = 0; k < 5; k++) {
      pen.moveTo(x - w * 0.3 + k * w * 0.15, y + h * 0.68);
      pen.lineTo(x - w * 0.3 + k * w * 0.15 + (k % 2 ? 1 : -1) * w * 0.02, y + h * 0.8);
    }
    pen.lineWidth = h * 0.06;
    pen.strokeStyle = paints[1];
    pen.stroke();
  }

  function wavyBand(pen, x, y, w, h, color) {
    pen.beginPath();
    pen.moveTo(x, y);
    for (let i = 0; i <= 12; i++) pen.lineTo(x + w * i / 12, y + (i % 2) * h * 0.3);
    for (let i = 12; i >= 0; i--) pen.lineTo(x + w * i / 12, y + h - (i % 2) * h * 0.3);
    pen.closePath();
    pen.fillStyle = color;
    pen.fill();
  }

  // Smooth, pale and a little stained. Lamps and windows leave soft light on it.
  function paintFloor(pen) {
    box(pen, 0, WALL_FOOT, 1604, 90, FLOOR);
    box(pen, 0, WALL_FOOT, 1604, 3, darker(FLOOR, 0.24));
    for (let i = 0; i < 26; i++) {
      const y = WALL_FOOT + 12 + hash(i, 651) * 62, wide = 40 + hash(i, 652) * 80;
      wrapped(i * 62, 130, function (x) {
        pen.beginPath();
        oval(pen, x, y, wide, 3 + (y - WALL_FOOT) * 0.09);
        pen.fillStyle = i % 2 ? "rgba(255, 250, 236, 0.35)" : "rgba(150, 126, 98, 0.13)";
        pen.fill();
      });
    }
  }

  // Everybody came! They stand along the wall, and more of them sit on the floor.
  const STANDING = ["clap", "film", "talk", "stand", "clap", "film", "cheer"];
  const SEATED = ["sit", "sway", "sit", "reach"];

  function paintGuests(pen) {
    const look = { style: "street", air: LIT_AIR };
    People.paintRow(pen, Object.assign({ from: 26, to: 1580, y: 266, every: 21, size: 0.47, howMuchAir: 0.56, seed: 3, poses: STANDING }, look));
    People.paintRow(pen, Object.assign({ from: 34, to: 1572, y: 274, every: 33, size: 0.53, howMuchAir: 0.46, seed: 5, poses: STANDING }, look));
    People.paintRow(pen, Object.assign({ from: 60, to: 1550, y: 288, every: 40, size: 0.6, howMuchAir: 0.4, seed: 8, poses: SEATED }, look));
  }

  // ---------- the beams under the ceiling ----------
  // Each beam starts at the back wall and comes toward you, over your head.
  // The front end moves faster than the back end. That trick makes the room deep.

  function drawBeams(ctx, view) {
    const middle = view.w / 2, yBack = WALL_TOP - 2 + layerY(view, FAR_SPEED), yFront = -34 + layerY(view, 0.42);
    eachTile(view, FAR_SPEED, 100, function (i, x) {
      const far = x + 50, near = middle + (far - middle) * 2.7;
      const side = far < middle ? 1 : -1;                         // the side that looks at you
      shape(ctx, [far + side * 4, yBack - 3, far + side * 4, yBack + 5, near + side * 13, yFront + 26, near + side * 13, yFront], "#7A4A28");
      shape(ctx, [far - 4, yBack + 5, far + 4, yBack + 5, near + 13, yFront + 26, near - 13, yFront + 26], i % 2 ? "#AC6D33" : "#A3652E");
    });
  }

  // ---------- close to you: posts, lamps and furniture ----------

  function paintLoft(pen) {
    for (const [x, long] of [[300, 150], [700, 190], [1100, 150], [1500, 120]]) paintLightTube(pen, x, 74, long);
    paintLetters(pen, 240, 304);
    paintPlant(pen, 372, 306, 128, 3);
    paintFrontDesk(pen, 660, 304);
    paintSofa(pen, 1090, 306);
    paintPhotoTable(pen, 1452, 304);
    for (let i = 0; i < 4; i++) {
      const x = i * POST_EVERY + 100;
      paintPostShadow(pen, x);
      paintPost(pen, x, 52, 306, 27, 0.12);
    }
    box(pen, 0, 24, 1604, 29, soft(WOOD, 0.1));                   // the big beam that the posts hold up
    box(pen, 0, 24, 1604, 5, soft(lighter(WOOD, 0.35), 0.1));
    box(pen, 0, 46, 1604, 7, soft(darker(WOOD, 0.34), 0.1));
    for (let i = 0; i < 4; i++) for (const way of [-1, 1]) rivetDot(pen, i * POST_EVERY + 100 + way * 16, 38);
  }

  function rivetDot(pen, x, y) {
    pen.beginPath();
    circle(pen, x, y, 2.4);
    pen.fillStyle = soft(darker(WOOD, 0.6), 0.1);
    pen.fill();
  }

  function paintPostShadow(pen, x) {
    shape(pen, [x - 12, 304, x + 14, 304, x + 70, 324, x + 26, 324], "rgba(120, 92, 66, 0.22)");
  }

  // A long white light tube on two thin wires.
  function paintLightTube(pen, x, y, long) {
    glow(pen, x, y, long * 0.85, LAMP, 0.62);
    for (const way of [-1, 1]) box(pen, x + way * long * 0.4, y - 30, 1.2, 30, "#6E4A2C");
    box(pen, x - long / 2, y - 3, long, 3, "#E6DCCB");
    box(pen, x - long / 2, y, long, 5.5, "#FFFFFF");
  }

  // LSP's own shape: a big black X with something like an egg in the middle.
  function paintBigX(pen, x, foot, tall, color) {
    const s = tall / 100;
    pen.save();
    pen.translate(x, foot - 50 * s);
    pen.scale(s, s);
    shape(pen, [-53, -50, -14, -50, -5, -35, 0, -44, 5, -35, 14, -50, 53, -50, 30, -13, 35, -4, 35, 4, 30, 13, 50, 50,
                12, 50, 0, 32, -12, 50, -50, 50, -30, 13, -35, 4, -35, -4, -30, -13], color);
    pen.beginPath();
    circle(pen, 0, 2, 14);
    pen.fillStyle = "#FFF9E8";
    pen.fill();
    pen.beginPath();
    pen.arc(0, 3, 8, 0, Math.PI);
    pen.fillStyle = "#F2A93B";
    pen.fill();
    box(pen, -14, 1, 28, 1.8, color);
    pen.restore();
  }

  // The white front desk, the "Welcome home!" board, the posters and the plants.
  function paintFrontDesk(pen, x, foot) {
    paintPlant(pen, x + 118, foot - 2, 150, 1);
    paintPlant(pen, x + 170, foot, 118, 2);
    const guests = [[-96, "clap"], [-58, "talk"], [34, "cheer"], [74, "clap"]];
    guests.forEach(function (one, i) {
      People.draw(pen, People.make(40 + i, "street"), one[1], x + one[0], foot - 14, i, { size: 0.8, air: LIT_AIR, howMuchAir: 0.3 });
    });
    box(pen, x - 126, foot - 52, 232, 52, soft("#F7F3EA", 0.05));        // the desk
    box(pen, x - 130, foot - 57, 240, 7, "#FFFFFF");
    box(pen, x + 70, foot - 50, 36, 50, soft("#DAD2C2", 0.1));
    for (const [left, color] of [[74, "#C7A15F"], [90, "#7E9A6D"]]) box(pen, x + left, foot - 40, 11, 16, soft(color, 0.3));
    paintWelcome(pen, x - 118, foot);
    paintBigX(pen, x + 14, foot + 3, 82, SHAPE_BLACK);
    paintPoster(pen, x + 82, foot - 44, 38, 45, 0, 0.12);
    paintPoster(pen, x - 152, foot - 40, 34, 41, 1, 0.12);
  }

  // Somebody wrote this by hand for the first night.
  function paintWelcome(pen, x, foot) {
    box(pen, x, foot - 50, 92, 50, "#FFFDF4");
    box(pen, x, foot - 50, 92, 1.6, "#D9CFBC");
    box(pen, x + 90.5, foot - 50, 1.6, 50, "#D9CFBC");
    writeWelcome(pen, x + 45, foot - 27, 18.5, BLACK);
  }

  function writeWelcome(pen, x, y, size, color) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(-0.05);
    pen.font = "bold " + size + 'px "Bradley Hand", "Marker Felt", "Segoe Print", "Comic Sans MS", cursive';
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = color;
    pen.fillText("Welcome", -size * 0.13, -size * 0.52);
    pen.fillText("home!", size * 0.39, size * 0.58);
    pen.restore();
  }

  // Big, green and spiky, in a clay pot.
  function paintPlant(pen, x, foot, tall, seed) {
    const top = foot - tall * 0.52;
    for (let i = 0; i < 15; i++) {
      const lean = -1.45 + i * 0.207 + (hash(i, 660 + seed) - 0.5) * 0.2, long = tall * (0.42 + hash(i, 670 + seed) * 0.2);
      const tipX = x + Math.sin(lean) * long, tipY = top - Math.cos(lean) * long * 0.92 + Math.abs(lean) * tall * 0.08;
      const midX = x + Math.sin(lean) * long * 0.5, midY = top - Math.cos(lean) * long * 0.62;
      pen.beginPath();
      pen.moveTo(x - 3, top + 4);
      pen.quadraticCurveTo(midX - 4, midY - 5, tipX, tipY);
      pen.quadraticCurveTo(midX + 4, midY + 5, x + 3, top + 4);
      pen.fillStyle = soft(["#3F7A4B", "#2F6A48", "#5C9355"][i % 3], 0.2);
      pen.fill();
    }
    box(pen, x - 3, top, 6, tall * 0.4, soft("#8A6A46", 0.2));
    shape(pen, [x - 19, foot - 26, x + 19, foot - 26, x + 14, foot, x - 14, foot], soft("#B9653F", 0.15));
    box(pen, x - 21, foot - 30, 42, 7, soft("#CE7B50", 0.15));
  }

  // A soft brown leather sofa on a green rug, with candles and the standing X.
  function paintSofa(pen, x, foot) {
    pen.beginPath();
    oval(pen, x + 10, foot + 2, 170, 11);
    pen.fillStyle = soft("#4F8468", 0.2);
    pen.fill();
    pen.beginPath();
    oval(pen, x + 10, foot + 1, 140, 7);
    pen.fillStyle = soft("#79A584", 0.2);
    pen.fill();
    paintBigX(pen, x - 122, foot - 6, 100, SHAPE_BLACK);
    const leather = soft("#A8623A", 0.1);
    pen.beginPath();
    roundBox(pen, x - 68, foot - 58, 156, 44, 12);
    pen.fillStyle = leather;
    pen.fill();
    for (const left of [-58, 11]) {
      pen.beginPath();
      roundBox(pen, x + left, foot - 32, 67, 18, 6);
      pen.fillStyle = lighter(leather, 0.16);
      pen.fill();
    }
    for (const left of [-78, 76]) {
      pen.beginPath();
      roundBox(pen, x + left, foot - 44, 22, 38, 9);
      pen.fillStyle = darker(leather, 0.14);
      pen.fill();
    }
    box(pen, x - 60, foot - 14, 140, 9, darker(leather, 0.28));
    paintCandleTable(pen, x + 134, foot);
  }

  function paintCandleTable(pen, x, foot) {
    glow(pen, x, foot - 60, 60, "255, 196, 110", 0.8);
    box(pen, x - 2.5, foot - 42, 5, 40, "#EFE7DA");
    shape(pen, [x - 14, foot, x, foot - 6, x + 14, foot], "#EFE7DA");
    box(pen, x - 22, foot - 45, 44, 4, "#FFFFFF");
    for (const [at, tall] of [[-10, 16], [2, 22], [12, 12]]) {
      box(pen, x + at - 4, foot - 45 - tall, 8, tall, "#FFE9BC");
      pen.beginPath();
      oval(pen, x + at, foot - 50 - tall, 2.6, 5);
      pen.fillStyle = "#FFB43B";
      pen.fill();
    }
  }

  // Family photos on a striped woven cloth.
  const CLOTH = ["#C8313C", "#F2B134", "#2E7F78", "#7B3F86", "#E8622E", "#2F4FA8", "#E94F86", "#3F9A57"];

  function paintPhotoTable(pen, x, foot) {
    for (let i = 0; i < 26; i++) box(pen, x - 78 + i * 6, foot - 46, 6.4, 38, soft(CLOTH[i % 8], 0.14));
    box(pen, x - 80, foot - 48, 160, 5, soft("#F4E3C0", 0.1));
    for (let i = 0; i < 26; i++) box(pen, x - 77 + i * 6, foot - 9, 2, 6, soft(CLOTH[(i + 3) % 8], 0.14));
    for (let i = 0; i < 5; i++) {
      const left = x - 68 + i * 28, tall = 22 + (i % 2) * 5;
      box(pen, left, foot - 48 - tall, 22, tall, i % 2 ? "#4A3A34" : "#FFFFFF");
      box(pen, left + 3, foot - 45 - tall, 16, tall - 6, soft(["#9DB6C4", "#D8B38E", "#B7C39B"][i % 3], 0.2));
      pen.beginPath();
      circle(pen, left + 8, foot - 32 - tall * 0.4, 3);
      circle(pen, left + 14, foot - 32 - tall * 0.4, 3);
      pen.fillStyle = "#6B4A3C";
      pen.fill();
    }
    glow(pen, x + 56, foot - 74, 36, "255, 200, 120", 0.7);
  }

  // Letters full of little light bulbs. L S P!
  const LETTERS = [
    [[-9, -34], [-9, 0], [10, 0]],
    [[9, -29], [2, -34], [-7, -31], [-8, -23], [0, -17], [8, -11], [7, -3], [-2, 0], [-9, -5]],
    [[-8, 0], [-8, -34], [3, -34], [9, -26], [3, -17], [-8, -17]]
  ];

  function paintLetters(pen, x, foot) {
    drawLetterShapes(pen, x, foot);
    for (const way of [-1, 1]) paintFloorCandle(pen, x + way * 82, foot);
  }

  function drawLetterShapes(pen, x, foot) {
    glow(pen, x, foot - 18, 100, "255, 206, 110", 0.8);
    LETTERS.forEach(function (points, i) {
      for (const [wide, color] of [[13, "#A8662E"], [8, "#FFFBEA"]]) {
        pen.beginPath();
        points.forEach(function (p, n) { pen[n ? "lineTo" : "moveTo"](x - 38 + i * 38 + p[0] * 1.15, foot - 6 + p[1] * 1.15); });
        pen.lineWidth = wide;
        pen.strokeStyle = color;
        pen.stroke();
      }
    });
  }

  function paintFloorCandle(pen, x, foot) {
    glow(pen, x, foot - 18, 34, "255, 190, 100", 0.8);
    box(pen, x - 5, foot - 15, 10, 15, "#FFE9BC");
    pen.beginPath();
    oval(pen, x, foot - 20, 2.6, 5);
    pen.fillStyle = "#FFB43B";
    pen.fill();
  }

  // ---------- the long red ribbon ----------
  // It hangs from post to post in front of the desk and moves a little.

  function drawLongRibbon(ctx, view, t) {
    const y = 214 + layerY(view, NEAR_SPEED);
    eachTile(view, NEAR_SPEED, 1600, function (i, x) {
      const from = x + 500, to = x + 900;
      if (to < -20 || from > view.w + 20) return;
      const sag = 74 + Math.sin(t * 1.1) * 5, twist = Math.sin(t * 1.7) * 3;
      ctx.beginPath();
      ctx.moveTo(from, y);
      ctx.quadraticCurveTo((from + to) / 2 + twist * 4, y + sag, to, y - 4);
      ctx.lineTo(to, y + 6);
      ctx.quadraticCurveTo((from + to) / 2 + twist * 4, y + sag + 14, from, y + 11);
      ctx.closePath();
      ctx.fillStyle = "#D5303F";
      ctx.fill();
      line(ctx, from + 4, y + 12, from - 5 + twist, y + 46, 7, "#B92536");
      line(ctx, to - 4, y + 7, to + 6 + twist, y + 42, 7, "#B92536");
    });
  }

  // People hold up phones. Now and then one of them flashes.
  function drawPhoneFlashes(ctx, view, t) {
    const y = 236 + layerY(view, FAR_SPEED);
    ctx.fillStyle = "#FFFFFF";
    eachTile(view, FAR_SPEED, 230, function (i, x) {
      const moment = (t * 0.5 + hash(i, 681) * 7) % 2.6;
      if (moment > 0.16) return;
      ctx.beginPath();
      star(ctx, x + hash(i, 682) * 200, y - hash(i, 683) * 6, 4, 15, 3, 0);
      ctx.fill();
    });
  }

  // ---------- outside: blue hour in November ----------

  const DOOR = 1480;                // the street ends here, and the room begins
  const STREET_SPEED = 0.3;
  const STREET = "#97A3CB";         // cool evening light on the ground
  let streetPicture = null;         // painted in buildLayers

  function dusky(color, howMuch) { return mix(color, "#5E6DA6", howMuch); }

  function paintStreet(pen) {
    paintBareTree(pen, 70, 296, 150);
    paintWarehouse(pen, 300, 58, 1310, 298);
    paintWaterTower(pen, 470, 58);
    paintVan(pen, 178, 300);
    paintBareTree(pen, 268, 298, 120);
    box(pen, 0, 296, 1604, 60, STREET);
    box(pen, 0, 296, 1604, 4, "#C3CBE6");
    for (const x of [390, 640, 890, 1140, 1390]) shape(pen, [x - 34, 300, x + 34, 300, x + 62, 350, x - 62, 350], "rgba(255, 214, 140, 0.3)");
    const helpers = [[236, 11], [318, 14], [404, 17], [462, 23], [560, 29], [830, 31], [872, 37]];
    helpers.forEach(function (one, i) {                       // friends carry in the boxes
      const resting = i === 3 || i === 6, foot = 308 + (i % 2) * 4;
      People.draw(pen, People.make(one[1], "street"), resting ? "talk" : "carry", one[0], foot, i, { size: 0.66, air: "#5E6DA6", howMuchAir: 0.3 });
      if (!resting) paintMovingBox(pen, one[0] + 3, foot - 24, i % 3 === 1 ? 2 : 1);
    });
  }

  // One or two paper boxes, held in front of the tummy.
  function paintMovingBox(pen, x, y, howMany) {
    for (let i = 0; i < howMany; i++) {
      const w = 27 - i * 6, h = 18 - i * 3, top = y - (i + 1) * 17 + i * 2 + 10;
      box(pen, x - w / 2, top, w, h, "#D9A263");
      box(pen, x - w / 2, top, w, 3, "#F0C48A");
      box(pen, x + w * 0.24, top, w * 0.26, h, "#B27D4C");
      box(pen, x - 3, top, 5, h, "#F6E3C2");
    }
  }

  // Four floors of old brick with big warm windows.
  function paintWarehouse(pen, x, top, w, foot) {
    const wall = dusky("#9A5548", 0.34);
    box(pen, x, top, w, foot - top, wall);
    pen.beginPath();
    for (let i = 0; i < 420; i++) pen.rect(x + 6 + hash(i, 691) * (w - 30), top + 12 + Math.floor(hash(i, 692) * (foot - top - 20) / 7) * 7, 13, 3);
    pen.fillStyle = darker(wall, 0.12);
    pen.fill();
    box(pen, x - 8, top - 8, w + 16, 12, lighter(wall, 0.24));
    box(pen, x - 4, top + 4, w + 8, 5, darker(wall, 0.24));
    for (let i = 0; i * 84 + 70 < w; i++) {
      for (let row = 0; row < 3; row++) paintWarmWindow(pen, x + 16 + i * 84, top + 22 + row * 72, 58, 52, i * 3 + row, wall);
    }
  }

  function paintWarmWindow(pen, x, y, w, h, seed, wall) {
    const lit = hash(seed, 693) > 0.22;
    box(pen, x - 4, y - 7, w + 8, 7, lighter(wall, 0.16));
    box(pen, x - 3, y, w + 6, h + 3, darker(wall, 0.4));
    box(pen, x, y, w, h, lit ? "#FFC772" : "#3A4A83");
    if (lit) {
      box(pen, x, y, w, h * 0.24, "#D99A52");                  // you can see the wooden ceiling!
      box(pen, x + 6, y + h * 0.3, w - 12, 3, "#FFFFFF");
      if (seed % 3 === 0) People.draw(pen, People.make(seed, "street"), "talk", x + w * 0.6, y + h + 6, seed, { size: 0.5, air: "#C8803F", howMuchAir: 0.7 });
    }
    pen.beginPath();
    for (let k = 1; k < 4; k++) pen.rect(x + w * k / 4 - 1, y, 2, h);
    pen.rect(x, y + h * 0.5, w, 2);
    pen.fillStyle = darker(wall, 0.4);
    pen.fill();
    box(pen, x - 5, y + h + 2, w + 10, 5, lighter(wall, 0.2));
  }

  function paintWaterTower(pen, x, foot) {
    const wood = dusky("#5B4650", 0.4);
    for (const leg of [-20, -7, 7, 20]) box(pen, x + leg - 1.5, foot - 34, 3, 34, wood);
    box(pen, x - 24, foot - 36, 48, 4, wood);
    box(pen, x - 21, foot - 70, 42, 34, lighter(wood, 0.12));
    box(pen, x + 8, foot - 70, 13, 34, wood);
    shape(pen, [x - 25, foot - 69, x, foot - 88, x + 25, foot - 69], wood);
  }

  function paintBareTree(pen, x, foot, tall) {
    const bark = dusky("#3A2E48", 0.3);
    function branch(x1, y1, long, lean, wide) {
      const x2 = x1 + Math.sin(lean) * long, y2 = y1 - Math.cos(lean) * long;
      line(pen, x1, y1, x2, y2, wide, bark);
      if (wide < 1.4) return;
      branch(x2, y2, long * 0.7, lean - 0.45, wide * 0.6);
      branch(x2, y2, long * 0.72, lean + 0.36, wide * 0.6);
    }
    branch(x, foot, tall * 0.36, 0.03, 7);
  }

  // A plain white van with its back door open. More boxes!
  function paintVan(pen, x, foot) {
    const white = "#C9D2EC";
    pen.beginPath();
    roundBox(pen, x - 88, foot - 66, 128, 58, 9);
    pen.fillStyle = white;
    pen.fill();
    box(pen, x - 80, foot - 56, 26, 20, "#4A5B94");
    box(pen, x - 88, foot - 24, 128, 5, "#A9B5DA");
    box(pen, x + 14, foot - 60, 26, 46, "#3C4678");
    box(pen, x + 18, foot - 34, 19, 20, "#C99255");
    box(pen, x + 21, foot - 50, 14, 16, "#DBA768");
    for (const wheel of [-60, 14]) {
      pen.beginPath();
      circle(pen, x + wheel, foot - 7, 11);
      pen.fillStyle = "#333B63";
      pen.fill();
    }
  }

  // Draws the street over everything on the left side of the door.
  // Only in the real game: the map and the story book always show the room.
  function drawStreet(ctx, view) {
    const door = DOOR - view.x;
    if (door < -30 || ctx.canvas.id !== "screen") return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -view.sky, Math.max(0, door), view.sky + view.h + view.soil);
    ctx.clip();
    ctx.fillStyle = gradient(ctx, "blue-hour", 0, 0, 0, 300, ["#223A78", "#4A64AC", "#8E90C8", "#F0B7A6"]);
    ctx.fillRect(0, -view.sky, view.w, view.sky + view.h);
    ctx.beginPath();
    circle(ctx, view.w * 0.13, 82, 17);
    ctx.fillStyle = "#FFF6D8";
    ctx.fill();
    const y = streetPicture.top + layerY(view, STREET_SPEED);
    ctx.drawImage(streetPicture.canvas, -view.x * STREET_SPEED, y, 1604, streetPicture.height);
    box(ctx, 0, y + streetPicture.height - 1, view.w, view.h + view.soil, STREET);
    glow(ctx, door - 10, 240 - view.y, 170, "255, 206, 120", 0.7);
    ctx.restore();
    drawDoorWall(ctx, door, 340 - view.y, view.sky);
  }

  // The brick wall, cut open like a doll house, with the doorway you run through.
  function drawDoorWall(ctx, x, floor, sky) {
    const high = floor - 138, all = high + sky + 20;           // the top of the doorway, and all the wall above it
    box(ctx, x - 20, high - all, 40, all, "#A2604E");
    ctx.beginPath();
    for (let row = 0; row * 13 < all; row++) {
      ctx.rect(x - 20, high - row * 13, 40, 1.6);
      ctx.rect(x + (row % 2 ? -8 : 7), high - row * 13, 1.6, 13);
    }
    ctx.fillStyle = "#7E4740";
    ctx.fill();
    box(ctx, x + 12, high - all, 8, all, "rgba(40, 24, 50, 0.25)");
    box(ctx, x - 28, high, 56, 15, "#8A5A33");
    box(ctx, x - 28, high, 56, 4, "#C98E50");
    box(ctx, x - 20, high + 15, 9, 138, "#8A5A33");
    box(ctx, x + 11, high + 15, 9, 138, "#6F4628");
  }

  function buildLayers() {
    streetPicture = strip(-40, 390, STREET_SPEED, STREET, paintStreet);
    return {
      clouds: makeStrip(0, 4, 0, null, function () {}),          // no clouds in here!
      far: strip(100, 150, 0.09, NIGHT, paintNightCity),
      middle: strip(-44, 396, FAR_SPEED, FLOOR, paintRoom),
      near: strip(20, 310, NEAR_SPEED, null, paintLoft)
    };
  }

  function drawBehindLoft(ctx, view) { drawBeams(ctx, view); }

  function drawInFrontOfLoft(ctx, view, t) {
    drawLongRibbon(ctx, view, t);
    drawPhoneFlashes(ctx, view, t);
    Art.kit.ceiling(ctx, view, "46, 26, 24", 0, 40);
    drawStreet(ctx, view);
  }

  // A string that sags in the middle, with flags hanging from it.
  function hangFlags(ctx, x1, y1, x2, y2, sag, howMany, t, colorOf) {
    const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2 + sag * 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#8A6A4A";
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
    if (!b.onMap) {                           // the little picture on the map has no room
      drawRoomWall(ctx);
      drawCeilingBeam(ctx);
    }
    glow(ctx, 0, -100, 118, "255, 226, 140", 0.6 + ring * 0.35);
    toy(ctx, function () { traceArch(ctx, 74, -112); }, "#C4705C", 3.4, NAVY, paintArchBlocks);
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

  // Old bricks all the way around the arch.
  const ARCH_BRICKS = ["#C97A62", "#B5634F", "#D68F72"];

  function paintArchBlocks(ctx) {
    for (let i = 0; i < 9; i++) {
      const from = Math.PI + i * Math.PI / 9, to = from + Math.PI / 9;
      ctx.beginPath();
      ctx.moveTo(0, -112);
      ctx.lineTo(Math.cos(from) * 90, -112 + Math.sin(from) * 90);
      ctx.lineTo(Math.cos(to) * 90, -112 + Math.sin(to) * 90);
      ctx.closePath();
      ctx.fillStyle = ARCH_BRICKS[i % 3];
      ctx.fill();
    }
    for (let i = 0; i < 7; i++) {
      box(ctx, -76, -112 + i * 16, 152, 16, ARCH_BRICKS[(i + 1) % 3]);
      box(ctx, -76, -112 + i * 16, 152, 2, SHADOW);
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
      ctx.fillStyle = way < 0 ? "#A8703F" : "#8A5A33";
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

  Art.addTheme("muralpark", COLORS, buildLayers, { back: drawBehindLoft, front: drawInFrontOfLoft }, {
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
  // Paints the ground: evening paving stones outside, pale concrete inside.
  // Each piece is at most 240 wide, so the game only draws what you see.

  GADGETS.paving = {
    layer: "front",
    update(world, g) { if (!g.tops) g.tops = measureTops(world, g.from, g.to, g.flat); },
    draw(ctx, g) {
      if (!g.tops || !canSee(g.x)) return;
      ctx.save();
      ctx.lineCap = "butt";
      if (g.inside) drawConcrete(ctx, g.tops);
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
    const last = tops[tops.length - 1], tuck = 0.5;      // a tiny overlap hides the joint to the next piece
    ctx.moveTo(tops[0].x - tuck, tops[0].y + high);
    for (const p of tops) ctx.lineTo(p.x, p.y + high);
    ctx.lineTo(last.x + tuck, last.y + high);
    ctx.lineTo(last.x + tuck, last.y + low);
    for (let i = tops.length - 1; i >= 0; i--) ctx.lineTo(tops[i].x, tops[i].y + low);
    ctx.lineTo(tops[0].x - tuck, tops[0].y + low);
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
    groundStripe(ctx, tops, 1.5, 32, "#A9B0CF");
    paintSomeStones(ctx, tops);
    groundStripe(ctx, tops, 1.5, 5, "#DDE2F5");
    groundStripe(ctx, tops, 15, 17, "#7580AB");
    groundJoints(ctx, tops, 40, 0, 2, 16, "#7580AB");
    groundJoints(ctx, tops, 40, 20, 16, 31, "#7580AB");
    groundStripe(ctx, tops, 29, 33, "#4E4A70");
  }

  // The warm windows shine on some of the stones, and a few leaves are left from fall.
  function paintSomeStones(ctx, tops) {
    const end = tops[tops.length - 1].x;
    for (let n = Math.ceil(tops[0].x / 40); n * 40 + 40 <= end; n++) {
      if (hash(n, 671) > 0.4) continue;
      const x = n * 40;
      ctx.beginPath();
      polygon(ctx, [x, topAt(tops, x) + 2, x + 40, topAt(tops, x + 40) + 2,
                    x + 40, topAt(tops, x + 40) + 16, x, topAt(tops, x) + 16]);
      ctx.fillStyle = pick(["#C9C3D2", "#E0C6B4", "#98A1C6"], n, 672);
      ctx.fill();
      if (hash(n, 673) > 0.4) continue;
      ctx.beginPath();
      ctx.ellipse(x + 14, topAt(tops, x + 14) - 1, 7, 2.6, -0.3, 0, TAU);
      ctx.fillStyle = pick(["#D9853B", "#C25A3A", "#E2A93F"], n, 674);
      ctx.fill();
    }
  }

  // One thick slab of pale concrete, worn smooth by a hundred years of feet.
  function drawConcrete(ctx, tops) {
    groundStripe(ctx, tops, 1.5, 32, "#A99C86");
    groundStripe(ctx, tops, 1.5, 23, "#DACEB9");
    paintWornSpots(ctx, tops);
    groundStripe(ctx, tops, 1.5, 5, "#FBF4E6");
    groundJoints(ctx, tops, 240, 60, 3, 23, "#B3A58D");
    groundStripe(ctx, tops, 21, 24, "#BCAE96");
    groundStripe(ctx, tops, 30, 33, "#5E3A3C");
  }

  function paintWornSpots(ctx, tops) {
    const end = tops[tops.length - 1].x;
    ctx.beginPath();
    for (let n = Math.ceil(tops[0].x / 34); n * 34 + 30 < end; n++) {
      if (hash(n, 675) > 0.5) continue;
      const x = n * 34 + 14, y = topAt(tops, x) + 9 + hash(n, 676) * 9;
      ctx.moveTo(x + 13, y);
      ctx.ellipse(x, y, 5 + hash(n, 677) * 9, 1.6, 0, 0, TAU);
    }
    ctx.fillStyle = "#C6B89F";
    ctx.fill();
  }

  // Lay paving on every piece of ground: stones up to the door, concrete after it.
  function paveTheWay(t, door) {
    t.pieces.forEach(function (piece, n) {
      if (piece.kind === "gap") return;
      const edge = (other) => !other || other.kind === "gap" ? 1.5 : 0;     // leave the cliff outline alone
      const from = piece.x0 + edge(t.pieces[n - 1]);
      const to = piece.x1 - edge(t.pieces[n + 1]);
      if (from < door && to > door) {
        paveOnePiece(t, piece, from, door, false);
        paveOnePiece(t, piece, door, to, true);
      } else {
        paveOnePiece(t, piece, from, to, from >= door);
      }
    });
  }

  function paveOnePiece(t, piece, from, to, inside) {
    const howMany = Math.ceil((to - from) / 240);
    const each = (to - from) / howMany;
    for (let i = 0; i < howMany; i++) {
      const left = from + i * each;
      t.gadgets.push({ kind: "paving", x: left + each / 2, up: 0, edgeY: piece.y0, clock: 0,
                       from: left, to: left + each, flat: piece.kind === "flat", inside: inside });
    }
  }

  // ---------- studioWall ----------
  // The big wall at the end: bricks, night windows, posters and thick timber.
  // One piece is 240 wide. "part" counts them from the left.

  GADGETS.studioWall = {
    layer: "back",
    update() {},
    draw(ctx, g) {
      if (!canSee(g.x)) return;
      begin(ctx, g.x, g.y);
      drawRoomWall(ctx);
      if (g.part === 4) drawWelcomeBoard(ctx);
      else drawBricks(ctx);
      if (g.part === 0 || g.part === 2) drawNightWindow(ctx, g.part);
      if (g.part === 1) drawPosterRow(ctx);
      if (g.part === 3) drawBulbLetters(ctx);
      drawTimber(ctx);
      if (g.part === 0) drawEntrance(ctx);
      ctx.restore();
    }
  };

  // 240 wide: a white wall panel, and the wooden ceiling above it.
  function drawRoomWall(ctx) {
    box(ctx, -120, -290, 241, 300, PANEL);
    box(ctx, -120, -9, 241, 19, "#D8D0C2");
    box(ctx, -120, -700, 241, 412, darker(WOOD, 0.4));
    let y = -290;
    for (let row = 0; row < 11; row++) {
      const high = 6 + row * 2.8;
      y -= high;
      box(ctx, -120, y, 241, high - 1.4, darker(WOOD, 0.04 + row * 0.028 + (row % 3) * 0.04));
    }
    glow(ctx, 0, -326, 110, LAMP, 0.7);
    box(ctx, -66, -330, 132, 7, "#FFFFFF");
    box(ctx, -66, -333, 132, 3, "#E6DCCB");
  }

  // The city goes to sleep, but nobody in here does.
  function drawNightWindow(ctx, part) {
    box(ctx, -80, -250, 160, 130, "#5B4148");
    box(ctx, -74, -244, 148, 118, NIGHT);
    for (let i = 0; i < 6; i++) {
      const tall = 26 + hash(i + part * 6, 821) * 48;
      box(ctx, -74 + i * 25, -126 - tall, 23, tall, "#131D40");
      for (let k = 0; k < 3; k++) {
        box(ctx, -70 + i * 25 + (k % 2) * 9, -120 - tall + k * 11, 4, 5, hash(i * 3 + k + part, 822) > 0.35 ? "#FFCE7D" : "#26366A");
      }
    }
    shape(ctx, [-50, -244, -26, -244, -56, -126, -74, -126, -74, -160], "rgba(255, 224, 170, 0.14)");
    for (let i = 1; i < 4; i++) box(ctx, -76 + i * 37, -244, 4, 118, "#5B4148");
    box(ctx, -74, -188, 148, 4, "#5B4148");
    box(ctx, -86, -122, 172, 7, "#E8DCC6");
  }

  function drawPosterRow(ctx) {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(-54 + i * 62, -248 + (i % 2) * 8);
      ctx.rotate((i - 1) * 0.03);
      paintPoster(ctx, 0, 0, 52, 68, i, 0);
      ctx.restore();
    }
  }

  function drawBulbLetters(ctx) {
    ctx.save();
    ctx.translate(6, -176);
    ctx.scale(1.25, 1.25);
    drawLetterShapes(ctx, 0, 6);
    ctx.restore();
  }

  // Old bricks, like the ones in the real building.
  function drawBricks(ctx) {
    box(ctx, -120, -290, 241, 281, "#CC8E6C");
    ctx.beginPath();
    for (let row = 0; row < 18; row++) {
      const y = -290 + row * 16;
      ctx.rect(-120, y, 241, 1.6);
      for (let i = 0; i < 7; i++) ctx.rect(-120 + i * 34 + (row % 2) * 17, y, 1.6, 16);
    }
    ctx.fillStyle = "#B47656";
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(hash(i, 811) * 17), column = Math.floor(hash(i, 812) * 6);
      box(ctx, -118 + column * 34 + (row % 2) * 17, -288 + row * 16, 32, 14, i % 2 ? "#BD7D5B" : "#D8A07E");
    }
  }

  // Thick wooden posts and beams hold up the ceiling.
  function drawTimber(ctx) {
    drawCeilingBeam(ctx);
    box(ctx, -134, -270, 28, 261, "#C48748");
    box(ctx, -134, -270, 6, 261, "#E0AC72");
    box(ctx, -114, -270, 8, 261, "#98602F");
    shape(ctx, [-158, -270, -82, -270, -88, -258, -106, -250, -134, -250, -152, -258], "#B37335");      // the chunky bracket
    box(ctx, -158, -270, 76, 4, "#DDA468");
  }

  function drawCeilingBeam(ctx) {
    box(ctx, -120, -296, 241, 27, "#BE7D3E");
    box(ctx, -120, -296, 241, 5, "#DDA468");
    box(ctx, -120, -274, 241, 5, "#8F5729");
  }

  // The same words as on the front desk, but big.
  function drawWelcomeBoard(ctx) {
    toy(ctx, function () { roundBox(ctx, -78, -240, 156, 96, 4); }, "#FFFDF4", 3, NAVY, function () {
      box(ctx, -78, -152, 156, 10, SHADOW);
    });
    writeWelcome(ctx, 0, -192, 32, NAVY);
  }

  // The brick edge of the last room. You run past it.
  function drawEntrance(ctx) {
    toy(ctx, function () { ctx.rect(-120, -700, 34, 704); }, "#C4705C", 3, NAVY, function () {
      for (let i = 0; i < 39; i++) {
        box(ctx, -120, -692 + i * 18, 34, 2, "#9C5146");
        box(ctx, i % 2 ? -110 : -96, -692 + i * 18, 2, 18, "#9C5146");
      }
      box(ctx, -96, -700, 12, 708, SHADOW);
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
    ending: "You finished the story!",
    theme: "muralpark", music: "muralpark",

    build(t) {
      // ---------- the courtyard: meet the ribbon ----------
      t.pal = { x: 360, y: 205, t: 0 };                        // the friendly Hush is here already (crowd.js moves it). Or it would fly in from the right, over the words on the first sign
      t.flat(560);
      t.coinRow(5, 330);

      t.flat(460);
      t.sign(230, "Run, then hold Down\nto cut the ribbon");      // not closer to the first two people: somebody shy says "Stay?" there, right over their heads
      t.taken = [[560, 700]];                                  // this piece of floor stays free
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
      for (let part = 0; part < 5; part++) t.gadget("studioWall", 120 + part * 240, 0, { part });
      for (let column = 0; column < COLUMNS; column++) t.gadget("matParade", 210 + column * COLUMN, 0, { column });
      t.coinArc(5, 190, 260, 30, 135);
      t.coinArc(5, 770, 260, 30, 135);
      t.gadget("ribbon", 1150, 0, { big: true });
      t.goal(1320);              // the doorway paints the last piece of wall

      paveTheWay(t, DOOR);
    }
  });
})();
