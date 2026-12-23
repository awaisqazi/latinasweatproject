// ============================================================
//  LAMP 5: THE KEY TO MORGAN STREET
//  The level itself is in story/3-studio.js, and it stays as it is.
//  This file adds what the Story needs:
//    1. the numbers       2. new things in the old level
//    3. the big door      4. the room behind it
//    5. what you carry in 6. the people who come in
//    7. the two rooms     8. the chapter
//
//  First you open the door with the key. Then you are in My room,
//  and it is still empty. Then everything and everybody comes in.
//
//  Try this: make TURNS bigger, or give LOAD one more thing.
// ============================================================

(function () {
  const kit = Art.kit;


  // ==========================================================
  //  1. THE NUMBERS
  // ==========================================================

  // The big door: when each thing happens, in seconds after you tapped the key.
  const TIMES = { inside: 0.7, turned: 1.4, open: 2.5, through: 3.7 };
  const TURNS = 0.25;                       // how far the key turns. 1 is all the way around
  const FLIGHT = 0.55;                      // seconds a thing flies to its place
  const WALK_SPEED = 300;                   // steps in a second, for everybody who comes in
  const LONGEST_WALK = 2.2;                 // seconds. In a wide room they hurry a little
  const REACH_TIME = 1.6;                   // seconds that everybody reaches up
  const LOOK_AROUND = 1.2;                  // seconds you stand in the empty room
  const ONE_BREATH = 4.5;                   // seconds: everybody in, everybody out
  const SOFT = { up: 170, deep: 44, wide: 206 };                           // the floor behind the hole is so much higher. The shelf is so deep in the hole, and so long
  const PILE = { wide: 308, room: 88, wait: 10 };                          // the pile of yoga blocks, how high its secret room is, and the seconds until Xochi helps

  // Everything from your bag and from the van (carry.js). This time it all comes along.
  const LOAD = ["mats", "speaker", "posters", "shirts", "snacks", "warm"];

  // The class in the studio has the same faces as La Villita and the parks. A number is a person (people.js).
  const FROM_VILLITA = [103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122];
  const FROM_THE_PARKS = [203, 204, 205, 206, 207, 208, 209, 210, 212, 213, 215, 216, 218, 221, 224, 225, 227, 230, 233, 234];

  const CREAM = "#fff4e1", YELLOW = "#ffd23f", TEAL = "#17706a", TEAL_LIGHT = "#2f968c", SUNNY = "255, 236, 178";
  const MATS = ["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#d9567a", "#f2b134"];


  // ==========================================================
  //  2. NEW THINGS IN THE OLD LEVEL
  //  Nothing in the level moves for them. The door and the window
  //  only stand there. The other two help you, but only in the Story.
  // ==========================================================

  // Doña Meche sits by a window, on her green mat. She waves when you run by.
  GADGETS.studioWindow = {
    layer: "back",
    update(world, g, h) { g.near = Math.abs(h.x - g.x) < 240; },
    draw(ctx, g, t) {
      if (!onScreen(g.x, 200)) return;
      ctx.beginPath();                                          // a piece of white wall, so the window does not float
      traceArch(ctx, g.x, g.y, 146, 236);
      ctx.fillStyle = "#f4f6f7";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#a9b5c1";
      ctx.stroke();
      paintTallWindow(ctx, { x: g.x, y: g.y - 74, wide: 92, tall: 138 }, 1);                  // the same window as in the room (rooms.js)
      drawSunPatch(ctx, g.x - 6, g.y - 2, 78, 8);
      People.mat(ctx, g.x, g.y - 2, 1.15, matColor("meche"));
      drawPerson(ctx, "meche", world.won ? "cheer" : g.near ? "wave" : "sit", g.x, g.y - 4, t, { size: 0.98 });
    }
  };

  // The street door. A rolled mat keeps it open, all day long.
  GADGETS.studioDoor = {
    layer: "back",
    update() {},
    draw(ctx, g) {
      if (!onScreen(g.x, 200)) return;
      drawStreetDoor(ctx, g.x, g.y, 100, 178);
      drawRolledMat(ctx, g.x + 62, g.y, 0.8, "#e4572e");
    }
  };

  // One more shelf, low in the hole behind the pile of blocks. Bumped into the far side? The bolster bounces you up.
  // It stands on the floor behind the hole, and from there it knows where the shelf goes.
  GADGETS.studioSoft = {
    layer: "front",
    update(world, g) {
      if (g.shelf || !Story.isOn()) return;
      const wall = g.x - 30, x = wall - 4 - SOFT.wide, y = g.y + SOFT.up + SOFT.deep;
      g.shelf = { x, y, w: SOFT.wide, homeX: x, homeY: y, slideX: 0, slideY: 0, dx: 0, dy: 0, flatBase: true };
      world.platforms.push(g.shelf);
      world.springs.push({ x: wall - 31, y, squash: 0 });                     // so close to the wall that nobody can stand behind it
    },
    draw(ctx, g, t) { if (g.shelf) Art.platform(ctx, g.shelf, world.theme, t); }     // once more on top, because holes are dark down there
  };

  // Drilled into the secret room, and no idea how to get out? After a while Xochi opens the side.
  GADGETS.studioPile = {
    layer: "back",
    update(world, g, h, dt) {
      const inside = Story.isOn() && h.x > g.x && h.x < g.x + PILE.wide && h.y > g.y - PILE.room;
      const inTheWay = inside ? world.boxes.filter(b => b.kind === "crate" && !b.gone && b.x > h.x && b.x < g.x + PILE.wide && b.y >= g.y - PILE.room) : [];
      g.waited = inTheWay.length ? (g.waited || 0) + dt : 0;
      if (g.waited < PILE.wait) return;
      for (const block of inTheWay) breakCrate(world, block);
      xochiSays("I'll help you with this one!");
    },
    draw() {}
  };

  // Same people, same places. Only the faces change.
  function dress(world) {
    const folks = world.gadgets.filter(g => g.kind === "crowd").flatMap(g => g.folks);
    folks.forEach((one, i) => {
      const from = i % 2 ? FROM_THE_PARKS : FROM_VILLITA, number = from[Math.floor(i / 2)];
      if (number) one.who = People.make(number, "yoga");
    });
  }


  // ==========================================================
  //  3. THE BIG DOOR
  // ==========================================================

  // We ask every time where things are, because a phone can turn.
  // xochi holds the key. you, vanessa and vero are [x, y] of their feet.
  function doorPlaces(box) { return box.upright ? tallDoorPlaces(box) : wideDoorPlaces(box); }

  function tallDoorPlaces(box) {
    const floor = box.bottom - 235;
    return {
      floor, size: 1.7,
      door: { x: box.middle, floor, wide: 284, tall: 430 },
      xochi: { x: box.middle, y: floor - 442, size: 0.92 },
      key: { x: box.middle, y: floor - 350 },
      you: [box.left + 98, floor + 74],
      vanessa: [box.right - 88, floor + 66],
      vero: [box.right - 178, floor + 14]
    };
  }

  function wideDoorPlaces(box) {
    const floor = box.bottom - 84, step = Math.min(190, box.wide * 0.2);          // step: how far they stand from each other
    return {
      floor, size: 1.4,
      door: { x: box.middle, floor, wide: 232, tall: 338 },
      xochi: { x: box.middle + step * 1.08, y: floor - 236, size: 0.72 },                     // in front of plain brick, so you see the key well
      key: { x: box.middle + step * 1.08, y: floor - 166 },
      you: [box.middle - step, floor + 34],
      vanessa: [box.middle + step * 1.72, floor + 34],
      vero: [box.middle + step * 2.35, floor + 12]
    };
  }

  // A door or a window with a round top.
  function traceArch(pen, x, floor, wide, tall) {
    const half = wide / 2;
    pen.moveTo(x - half, floor);
    pen.lineTo(x - half, floor - tall + half);
    pen.arc(x, floor - tall + half, half, Math.PI, 0);
    pen.lineTo(x + half, floor);
    pen.closePath();
  }

  // Morgan Street: a brick wall with a hole in it, and the sidewalk. Behind the hole is the room.
  function paintStreet(pen, box) {
    const { floor, door } = doorPlaces(box);
    kit.box(pen, box.left, box.top, box.wide, box.tall, "#d9775a");
    paintBricks(pen, box, floor);
    kit.glow(pen, door.x, floor - door.tall * 0.6, door.tall * 1.05, "255, 214, 150", 0.75);
    paintPoster(pen, door.x - door.wide * 0.5 - 88, floor - door.tall * 0.62, 1.05, -0.07, 0);
    paintSidewalk(pen, box, floor);
    kit.inked(pen, () => traceArch(pen, door.x, floor + 3, door.wide + 58, door.tall + 30), CREAM, 6);          // the frame around the door
    kit.box(pen, door.x - door.wide / 2 - 27, floor - door.tall * 0.52, door.wide + 54, 5, "#ecd9b8");
    cutOut(pen, () => traceArch(pen, door.x, floor + 3, door.wide, door.tall));
    paintDoormat(pen, door);
  }

  // Makes a hole, so you can see what is behind the picture.
  function cutOut(pen, trace) {
    pen.save();
    pen.globalCompositeOperation = "destination-out";
    pen.beginPath();
    trace();
    pen.fill();
    pen.restore();
    pen.beginPath();
    trace();
    pen.lineWidth = 6;
    pen.strokeStyle = kit.INK;
    pen.stroke();
  }

  function paintSidewalk(pen, box, floor) {
    const deep = box.bottom - floor, curb = floor + deep * 0.72;
    kit.box(pen, box.left, floor - 16, box.wide, 18, "#a9543c");                                                // the foot of the wall
    kit.box(pen, box.left, floor, box.wide, deep, "#d8cbb6");
    kit.box(pen, box.left, floor + 3, box.wide, deep * 0.16, "rgba(43, 27, 51, 0.16)");                         // the shadow of the wall
    for (let i = -6; i <= 6; i++) kit.line(pen, box.middle + i * 118, floor, box.middle + i * 176, curb, 3, "#b9a98f");
    kit.box(pen, box.left, floor + deep * 0.4, box.wide, 3, "#b9a98f");
    kit.box(pen, box.left, curb, box.wide, box.bottom - curb, "#6d6378");                                       // the street
    kit.box(pen, box.left, curb, box.wide, 12, "#b9a98f");
    for (const y of [floor + 1, curb, curb + 12]) kit.box(pen, box.left, y, box.wide, 4, kit.INK);
  }

  function paintDoormat(pen, door) {
    kit.inked(pen, () => kit.oval(pen, door.x, door.floor + 34, door.wide * 0.46, 17), "#e9a23b", 5);
    pen.beginPath();
    kit.oval(pen, door.x, door.floor + 34, door.wide * 0.36, 11);
    pen.lineWidth = 3;
    pen.strokeStyle = CREAM;
    pen.stroke();
  }

  function paintBricks(pen, box, floor) {
    for (let row = 0, y = floor - 40; y > box.top - 30; row++, y -= 29) {
      kit.box(pen, box.left, y, box.wide, 3, "#c5654a");
      for (let i = -1, x = box.left - 30 + (row % 2) * 32; x < box.right; x += 64, i++) {
        kit.box(pen, x, y, 3, 29, "#c5654a");
        const luck = kit.hash(row * 31 + i, 7);
        if (luck > 0.84) kit.box(pen, x + 3, y + 3, 61, 26, luck > 0.92 ? "#e58c6d" : "#cb6b4f");
      }
    }
  }

  // Two halves of one round door. open goes from 0 (shut) to 1 (wide open).
  function drawDoors(brush, door, open) {
    if (open >= 1) return;
    brush.save();
    brush.beginPath();
    traceArch(brush, door.x, door.floor + 3, door.wide, door.tall);
    brush.clip();                                                 // a door never sticks out of its frame
    const half = door.wide / 2, turn = Math.max(0.05, Math.cos(open * Math.PI / 2));
    for (const side of [-1, 1]) {
      brush.save();
      brush.translate(door.x + side * half, door.floor + 3);
      brush.scale(-side * turn, 1);                               // drawn from its hinge toward the middle
      brush.lineJoin = "round";
      kit.toy(brush, () => traceHalfArch(brush, half, door.tall), kit.darker(TEAL, open * 0.35), 5, kit.INK, () => {
        kit.box(brush, 0, -door.tall, 9, door.tall, TEAL_LIGHT);
        for (const [top, tall] of [[0.6, 0.3], [0.27, 0.2]]) {      // two wooden panels
          kit.inked(brush, () => kit.roundBox(brush, half * 0.24, -door.tall * top, half * 0.54, door.tall * tall, 8), TEAL_LIGHT, 4);
        }
      });
      brush.restore();
    }
    brush.restore();
    if (open <= 0.02) drawLock(brush, lockSpot(door));
  }

  function traceHalfArch(pen, half, tall) {
    pen.moveTo(0, 0);
    pen.lineTo(0, -tall + half);
    pen.arc(half, -tall + half, half, Math.PI, Math.PI * 1.5);
    pen.lineTo(half, 0);
    pen.closePath();
  }

  function drawLock(brush, lock) {
    kit.inked(brush, () => kit.circle(brush, lock.x, lock.y, 21), "#f0b43a", 5);
    kit.inked(brush, () => kit.circle(brush, lock.x, lock.y - 4, 5), kit.INK, 2);
    kit.box(brush, lock.x - 3, lock.y - 3, 6, 13, kit.INK);
  }
  function lockSpot(door) { return { x: door.x, y: door.floor - door.tall * 0.35 }; }

  // The key hangs down from 0, 0. long squeezes it while it goes into the lock.
  function drawKey(brush, long = 1) {
    const silver = "#e8eef4", shade = "#9fb0c0";
    brush.save();
    brush.scale(1, long);
    const traceStick = () => {
      kit.roundBox(brush, -8, 44, 16, 84, 4);
      kit.roundBox(brush, 4, 86, 26, 13, 3);                     // two teeth
      kit.roundBox(brush, 4, 108, 20, 13, 3);
    };
    kit.toy(brush, traceStick, silver, 5, kit.INK, () => kit.box(brush, 2, 40, 40, 100, shade));
    kit.box(brush, -5, 82, 14, 44, silver);                      // no line where the teeth join
    kit.box(brush, 3, 88, 6, 38, shade);
    brush.restore();
    kit.toy(brush, () => kit.circle(brush, 0, 24, 29), silver, 5, kit.INK, () => kit.roundShadow(brush, -7, 17, 29, 29, shade));
    kit.inked(brush, () => kit.star(brush, 0, 24, 5, 15, 7, 0), YELLOW, 3.5);
  }

  // The yellow ribbon the key hangs on, with a bow. (x, y) is where somebody holds it.
  function drawRibbon(brush, x, y, toX, toY) {
    brush.lineCap = "round";
    for (const [wide, color] of [[13, kit.INK], [7, YELLOW]]) {
      for (const side of [-9, 9]) {
        brush.beginPath();
        brush.moveTo(x + side, y);
        brush.quadraticCurveTo((x + toX) / 2 + side * 2.4, (y + toY) / 2, toX, toY);
        brush.lineWidth = wide;
        brush.strokeStyle = color;
        brush.stroke();
      }
    }
    drawBow(brush, toX, toY);
  }
  function drawBow(brush, x, y) {
    for (const side of [-1, 1]) {
      const traceEnd = () => kit.polygon(brush, [x, y, x + side * 17, y + 36, x + side * 30, y + 28]);
      const traceLoop = () => {
        brush.moveTo(x, y);
        brush.bezierCurveTo(x + side * 12, y - 28, x + side * 48, y - 22, x + side * 36, y + 2);
        brush.bezierCurveTo(x + side * 28, y + 16, x + side * 10, y + 10, x, y);
      };
      kit.inked(brush, traceEnd, "#f2b134", 4);
      kit.inked(brush, traceLoop, YELLOW, 4);
    }
    kit.inked(brush, () => kit.circle(brush, x, y, 8), "#f2b134", 4);
  }

  // Before the tap it swings on its ribbon. After the tap it flies into the lock and turns.
  function drawKeyNow(brush, room, at, t) {
    const since = sinceKey(room), lock = lockSpot(at.door), { x, y } = at.key;
    if (since < 0) {
      const swing = calmMotion ? 0 : Math.sin(t * 2.1) * 0.13;
      kit.glow(brush, x, y + 40, 130, SUNNY, 0.6 + Math.sin(t * 3) * 0.15);
      brush.save();
      brush.translate(at.xochi.x, at.xochi.y - 34);
      brush.rotate(swing);
      drawRibbon(brush, 0, 0, 0, y - at.xochi.y + 30);
      brush.translate(0, y - at.xochi.y + 34);
      drawKey(brush);
      drawBow(brush, 0, -4);
      return brush.restore();
    }
    if (since > TIMES.turned + 0.35) return;                     // the doors take it along
    const fly = ease(since / TIMES.inside), into = ease((since - TIMES.inside * 0.8) / 0.3), turned = ease((since - TIMES.inside - 0.35) / 0.35);
    brush.save();
    brush.translate(x + (lock.x + 4 - x) * fly, y + (lock.y - y) * fly - Math.sin(fly * Math.PI) * 60);
    brush.rotate(fly * Math.PI / 2 - turned * Math.PI * 2 * TURNS);
    brush.scale(1 - fly * 0.25, 1 - fly * 0.25);
    brush.translate(0, -128 * fly + into * 62);                  // the tip looks for the lock, then it slides in
    drawKey(brush, 1 - into * 0.45);
    drawBow(brush, 0, -4);
    brush.restore();
  }

  const ease = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const sinceKey = room => room.my.tapped === null ? -1 : room.time - room.my.tapped;


  // ==========================================================
  //  4. THE ROOM BEHIND THE DOOR
  // ==========================================================

  // The wall, the mirror and Doña Meche's window are painted in rooms.js: every room in the studio has the same ones.
  const wallFoot = box => studioPlaces(box).floor;

  // Where the door to Morgan Street is, seen from inside.
  function doorSpot(box) {
    const y = wallFoot(box) + 6;
    return box.upright ? { x: box.left + 52, y, wide: 86, tall: 236 } : { x: box.left + box.wide * 0.075, y, wide: 92, tall: 204 };
  }

  function paintInside(pen, box) {
    const door = doorSpot(box);
    paintStudio(pen, box, 1);
    drawStreetDoor(pen, door.x, door.y, door.wide, door.tall);
  }

  // Light that falls on the floor.
  function drawSunPatch(pen, x, y, half, deep) {
    pen.beginPath();
    kit.polygon(pen, [x - half * 0.8, y - deep, x + half * 0.8, y - deep, x + half, y + deep, x - half * 1.1, y + deep]);
    pen.fillStyle = "rgba(255, 233, 160, 0.55)";
    pen.fill();
  }

  // The big door again, from inside: the same cream frame, the same teal. It stands open, and it is bright outside.
  function drawStreetDoor(pen, x, floor, wide, tall) {
    kit.inked(pen, () => traceArch(pen, x, floor, wide + 24, tall + 13), CREAM, 5);
    kit.toy(pen, () => traceArch(pen, x, floor, wide, tall), "#fbe3b4", 5, kit.INK, () => {
      kit.box(pen, x - wide / 2, floor - tall * 0.5, wide, tall * 0.5, "#e59a76");                    // the house across the street
      kit.box(pen, x - wide * 0.24, floor - tall * 0.38, wide * 0.26, tall * 0.24, TEAL_LIGHT);
      kit.box(pen, x - wide / 2, floor - tall * 0.14, wide, tall * 0.14, "#d8cbb6");                  // the sidewalk
      kit.glow(pen, x, floor - tall * 0.66, wide * 0.7, SUNNY, 0.9);
    });
    drawOpenLeaf(pen, x + wide / 2, floor, wide, tall);
  }

  // The open half of the door, seen from its edge.
  function drawOpenLeaf(pen, x, floor, wide, tall) {
    const leaf = [x, floor, x, floor - tall + wide * 0.42, x + 32, floor - tall + wide * 0.5, x + 32, floor + 11];
    kit.toy(pen, () => kit.polygon(pen, leaf), TEAL, 5, kit.INK, () => {
      kit.box(pen, x + 9, floor - tall * 0.7, 14, tall * 0.26, TEAL_LIGHT);
      kit.box(pen, x + 9, floor - tall * 0.34, 14, tall * 0.22, TEAL_LIGHT);
    });
    kit.inked(pen, () => kit.circle(pen, x + 25, floor - tall * 0.39, 4), YELLOW, 2.5);
  }


  // ==========================================================
  //  5. WHAT YOU CARRY IN
  // ==========================================================

  function drawRolledMat(brush, x, foot, size, color) {
    brush.save();
    brush.translate(x, foot);
    brush.scale(size, size);
    kit.toy(brush, () => kit.roundBox(brush, -30, -26, 64, 26, 12), color, 4, kit.INK, () => { kit.box(brush, -30, -9, 70, 10, kit.SHADOW); kit.box(brush, 8, -30, 7, 34, CREAM); });
    kit.inked(brush, () => kit.circle(brush, -19, -13, 13), kit.lighter(color, 0.25), 4);
    brush.beginPath();
    brush.arc(-19, -13, 5.5, 0, 4.6);
    brush.lineWidth = 3;
    brush.strokeStyle = kit.darker(color, 0.3);
    brush.stroke();
    brush.restore();
  }

  // Cream paper with one drawn mat and a sun. She tapes every poster up a little crooked.
  function paintPoster(pen, x, y, size, lean, number) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(lean);
    pen.scale(size, size);
    kit.toy(pen, () => kit.roundBox(pen, -31, -40, 62, 80, 3), CREAM, 4, kit.INK, () => {
      kit.inked(pen, () => kit.circle(pen, 0, -12, 15), YELLOW, 3);
      for (const [y2, wide] of [[22, 40], [31, 28]]) kit.box(pen, -wide / 2, y2, wide, 4, "#c9a98a");
    });
    drawRolledMat(pen, 0, 14, 0.6, MATS[number % MATS.length]);
    for (const side of [-1, 1]) kit.box(pen, side * 24 - 9, -45, 18, 10, "rgba(255, 210, 63, 0.9)");
    pen.restore();
  }

  function paintShirt(pen, x, y, size) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    pen.lineJoin = "round";
    kit.toy(pen, () => kit.polygon(pen, [-17, -86, -34, -78, -46, -52, -30, -44, -27, -52, -27, 0, 27, 0, 27, -52, 30, -44, 46, -52, 34, -78, 17, -86, 0, -76]), CREAM, 4.5, kit.INK, () => kit.box(pen, 10, -90, 40, 100, "rgba(43, 18, 48, 0.1)"));
    MorganRoom.paintSmallX(pen, 0, -40, 30, kit.INK);
    pen.restore();
  }

  // Where everything lives: how far across the room (0 to 1), how far below the foot of the wall, and how big.
  // In a wide room the posters hang right beside the window, so homeSpot asks where that is.
  const TALL_HOMES = {
    posters: [0.28, -226, 1], shirts: [0.48, -34, 0.86], mats: [0.36, 34, 0.95],
    warm: [0.51, 26, 0.82], snacks: [0.64, 30, 0.82], speaker: [0.89, 262, 1.08], new: [0.93, 20, 104]
  };
  const WIDE_HOMES = {
    posters: [0, -88, 0.82], shirts: [0.42, -34, 0.86], mats: [0.225, 24, 0.95],
    warm: [0.335, 20, 0.82], snacks: [0.68, 22, 0.82], speaker: [0.535, 20, 0.95], new: [0.965, 18, 96]
  };

  // Posters and shirts look different when they hang on the wall.
  const HUNG = {
    posters(brush) { paintPoster(brush, -26, -44, 0.92, -0.12, 1); paintPoster(brush, 28, -40, 0.92, 0.09, 3); },
    shirts(brush) { paintShirt(brush, -22, 0, 0.9); paintShirt(brush, 24, 3, 0.9); }
  };

  // The same things as in your bag and in the van (carry.js). Only on the wall they look different.
  function drawThing(brush, id, t, home) {
    if (home && HUNG[id]) HUNG[id](brush);
    else Carry.draw(brush, id, 0, 0, 2, t);
  }

  // Where each thing waits, side by side in front of you, and where it lives from now on: [x, y, size].
  // On a tall phone they wait a bit higher, away from the edge, so you see the finger that shows how.
  function waitingSpot(box, id) {
    const step = Math.min(150, box.upright ? box.wide * 0.163 : box.wide * 0.135);
    const x = box.middle + (LOAD.indexOf(id) - (LOAD.length - 1) / 2) * step;
    return box.upright ? [x, box.bottom - 62, 0.84] : [x, box.bottom - 20, 0.9];
  }

  function homeSpot(box, id) {
    const [across, down, size] = (box.upright ? TALL_HOMES : WIDE_HOMES)[id], { floor, window: glass } = studioPlaces(box);
    if (id === "posters" && !box.upright) return [glass.x - glass.wide / 2 - 62, floor + down, size];
    return [box.left + box.wide * across, wallFoot(box) + down, size];
  }

  // One thing: it waits, it flies, or it is home.
  function drawLoad(brush, room, id, t) {
    const from = waitingSpot(room.box, id), to = homeSpot(room.box, id), put = room.my.put[id];
    const sinceTap = put === undefined ? 0 : room.time - put, landed = put === undefined ? 9 : sinceTap - FLIGHT;
    const part = ease(sinceTap / FLIGHT), pop = ease((room.time - LOAD.indexOf(id) * 0.09) / 0.25);
    if (pop === 0) return;
    const squash = landed > 0 && landed < 0.4 && !calmMotion ? Math.sin(landed * 16) * 0.12 * (1 - landed / 0.4) : 0;
    const [x, y, size] = from.map((start, i) => start + (to[i] - start) * part);
    brush.save();
    brush.translate(x, y - Math.sin(part * Math.PI) * 90);
    brush.scale(size * pop * (1 + squash), size * pop * (1 - squash));
    if (part === 0) drawShadow(brush);
    drawThing(brush, id, t, part > 0.5);
    brush.restore();
  }

  // The last thing you got in My room is here, too. (The floor and the mirrors were in this room before you came.)
  function drawNewest(brush, box, t) {
    const mine = Home.ITEMS.filter(({ id }) => savings.owned.includes(id) && id !== "floor" && id !== "mirrors").map(item => item.id);
    const newest = savings.owned.filter(id => mine.includes(id)).pop(), [x, y, size] = homeSpot(box, "new");
    if (newest) Home.drawItem(brush, newest, x, y, size, t);
  }

  function drawShadow(brush) {
    brush.beginPath();
    kit.oval(brush, 0, 1, 50, 9);
    brush.fillStyle = kit.SHADOW;
    brush.fill();
  }


  // ==========================================================
  //  6. THE PEOPLE WHO COME IN
  // ==========================================================

  // after: how many things have to be in the room before this one walks in.
  // spot and wideSpot: how far across the room (0 to 1), how far from the wall, and how big.
  const COMING = [
    { who: "vanessa", after: 0, spot: [0.24, 88, 1.14], wideSpot: [0.155, 82, 1.1], pose: "stand" },
    { who: "you", after: 0, spot: [0.51, 262, 1.6], wideSpot: [0.47, 112, 1.3], pose: "stand" },
    { who: 103, after: 1, spot: [0.39, 130, 1.14], wideSpot: [0.27, 104, 1.1], pose: "sit", mat: 0 },
    { who: "vero", after: 2, spot: [0.745, 292, 1.5], wideSpot: [0.6, 108, 1.22], pose: "dance" },
    { who: 206, after: 2, spot: [0.655, 134, 1.16], wideSpot: [0.37, 74, 1.06], pose: "sit", mat: 1 },
    { who: 109, after: 3, spot: [0.11, 200, 1.26], wideSpot: [0.76, 104, 1.1], pose: "sit", mat: 2 },
    { who: 209, after: 4, spot: [0.3, 220, 1.26], wideSpot: [0.12, 176, 1.28], pose: "sit", mat: 3 },
    { who: 117, after: 6, spot: [0.19, 376, 1.56], wideSpot: [0.33, 184, 1.3], pose: "sit", mat: 4 },
    { who: 215, after: 6, spot: [0.58, 410, 1.6], wideSpot: [0.72, 184, 1.3], pose: "sit", mat: 5 },
    { who: "meche", after: 6, spot: "hers", pose: "sit", mat: "green", holds: "greenMat" }
  ];

  function spotOf(box, one) {
    if (one.spot === "hers") return { ...studioPlaces(box).hers, size: 1.16 };                          // her spot is in the light of the window
    const [across, down, size] = box.upright ? one.spot : one.wideSpot;
    return { x: box.left + box.wide * across, y: wallFoot(box) + down, size };
  }

  function walkTime(box, one) {
    const door = doorSpot(box), to = spotOf(box, one);
    return Math.max(0.5, Math.min(LONGEST_WALK, Math.hypot(to.x - door.x, to.y - door.y) / WALK_SPEED));
  }

  function drawComing(brush, room, one, t) {
    const came = room.my.came[one.who];
    if (came === undefined) return;
    const door = doorSpot(room.box), to = spotOf(room.box, one), long = walkTime(room.box, one);
    const part = Math.min(1, (room.time - came) / long), here = room.time - came - long;               // here: seconds since they are in their spot
    const x = door.x + (to.x - door.x) * part, y = door.y + 10 + (to.y - door.y - 10) * part, size = 1 + (to.size - 1) * part;
    if (one.mat !== undefined && here > 0) unrollMat(brush, x, y + 4, size * 1.25, ease(here / 0.35), one.mat === "green" ? matColor("meche") : MATS[one.mat]);
    const pose = poseOfOne(room, one, here), clock = pose === "breathe" ? sinceFull(room) - REACH_TIME : t;                      // they all start with the same breath
    drawPerson(brush, room.my.faces[one.who] || one.who, pose, x, y, clock, { size, flip: part === 1 && to.x > room.box.middle, holds: here < 0 ? one.holds : undefined });
  }

  function unrollMat(brush, x, y, size, open, color) {
    brush.save();
    brush.translate(x, y);
    brush.scale(open, 1);
    People.mat(brush, 0, 0, size, color);
    brush.restore();
  }

  const sinceFull = room => room.my.full === null ? -1 : room.time - room.my.full;

  // When everybody is here, the whole room reaches up, once. And then it breathes.
  function poseOfOne(room, one, here) {
    if (here < 0) return one.holds ? "carryMat" : "walk";
    const party = sinceFull(room);
    if (party >= 0 && party < REACH_TIME) return one.who === "you" || one.pose !== "sit" ? "cheer" : "reach";
    if (party >= REACH_TIME && one.mat !== undefined) return "breathe";
    if (one.who === "you" && room.time - room.my.lastPut < 0.7) return "reachUp";
    return one.pose;
  }

  // Everybody whose turn it is walks in, one after the other.
  function letThemIn(room) {
    const { my } = room, howMany = Object.keys(my.put).length;
    if (room.time < my.nextIn) return;
    const next = COMING.find(one => my.came[one.who] === undefined && one.after <= howMany);
    if (!next) return allHere(room);
    my.came[next.who] = room.time;
    my.nextIn = room.time + 0.35;
    my.lastHere = Math.max(my.lastHere, room.time + walkTime(room.box, next));
  }

  // The last mat is open. Now the room is full.
  function allHere(room) {
    const { my } = room;
    if (my.full !== null || Object.keys(my.came).length < COMING.length || room.time < my.lastHere + 0.6) return;
    my.full = room.time;
    Sound.play("cheer");
  }

  // The neighbors in front of you, seen from behind. The whole block wants to see this.
  const HEADS = [[0.07, 109], [0.24, 113], [0.42, 207], [0.6, 118], [0.78, 210], [0.95, 121]];
  function drawHeads(brush, room, t) {
    const { box, my } = room;
    HEADS.forEach(([part], i) => {
      const side = part < 0.5 ? part * 0.5 : 1 - (1 - part) * 0.5, across = box.upright ? part : side;                 // sideways they stand in the two corners
      drawHeadFromBehind(brush, my.heads[i], box.left + box.wide * across, box.bottom + (i % 2) * 14 + Math.sin(t * 1.3 + i * 2) * 3, box.upright ? 1.12 : 1);
    });
  }

  // They stand in the shade, so everything on them is a little darker.
  function drawHeadFromBehind(brush, who, x, y, size) {
    const cap = who.hairdo === "cap", hair = kit.darker(cap ? who.top : who.hair, 0.22), skin = kit.darker(who.skin, 0.22), shirt = kit.darker(cap ? "#f4efe6" : who.top, 0.22);
    const fill = (color, trace) => { brush.beginPath(); trace(); brush.fillStyle = color; brush.fill(); };
    const ball = (dx, dy, r, color) => fill(color, () => kit.circle(brush, dx, dy, r));
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    fill(shirt, () => kit.roundBox(brush, -56, -34, 112, 80, 34));
    kit.box(brush, -11, -52, 22, 26, skin);
    for (const side of [-1, 1]) ball(side * 32, -74, 7, skin);                                          // the ears
    ball(0, -80, 32, who.hairdo === "bald" ? skin : hair);
    if (who.hairdo === "bun") ball(0, -116, 15, hair);
    if (who.hairdo === "long") fill(hair, () => kit.roundBox(brush, -34, -84, 68, 66, 20));
    if (who.hairdo === "curls") for (let i = 0; i < 7; i++) ball(Math.cos(i * 0.9 + 0.35) * 28, -80 - Math.sin(i * 0.9 - 0.9) * 24, 15, hair);
    if (who.hairdo === "braids") for (const side of [-1, 1]) for (let i = 0; i < 4; i++) ball(side * (26 + i * 2), -62 + i * 14, 9 - i, hair);
    if (who.hairdo === "tail") { fill(hair, () => kit.oval(brush, 0, -48, 12, 34)); ball(0, -78, 8, "#e4572e"); }
    if (cap) kit.box(brush, -14, -66, 28, 6, kit.darker(hair, 0.3));
    brush.restore();
  }


  // ==========================================================
  //  7. THE TWO ROOMS
  // ==========================================================

  // ---------- the first one: the key opens the door ----------

  const keyBeats = [
    { hand: "tap", say: "Here is the key. Come in!",
      spots: room => { const { key } = doorPlaces(room.box); return [{ id: "key", x: key.x, y: key.y + 44, size: 84 }]; } },
    // Nobody has to do anything here. The door opens, and there it is: our own room, still empty.
    { slow: true, seconds: TIMES.through + LOOK_AROUND,
      start(room) {
        room.my.tapped = room.time;
        room.later(TIMES.inside + 0.35, () => Sound.play("key"));
        room.later(TIMES.turned, () => Sound.play("chime"));
        room.later(TIMES.open - 0.4, () => Sound.play("whoosh"));
      } }
  ];

  function drawKeyRoom(brush, room, t) {
    const since = sinceKey(room);
    if (since > TIMES.turned) drawInside(brush, room, since);
    if (since < TIMES.through) drawStreet(brush, room, t, since);
    else drawXochi(brush, room, t, 0);
  }

  // How far we are through the door, from 0 to 1.
  function through(since) { return ease((since - TIMES.open + 0.3) / (TIMES.through - TIMES.open + 0.3)); }

  // How big the street is while we fly through the door. With less motion it only fades away.
  function streetSize(box, door, since) {
    const biggest = Math.max(box.wide / door.wide, box.tall / door.tall) * 1.5;
    return calmMotion ? 1 : 1 + through(since) * (biggest - 1);
  }

  // The room behind the door is small at first. It grows with the door, until it is all around you.
  function drawInside(brush, room, since) {
    const { box } = room, { door } = doorPlaces(box), small = Math.max(door.tall / box.tall, door.wide / box.wide) * 1.04;
    const size = calmMotion ? 1 : Math.min(1, small * streetSize(box, door, since)), part = (size - small) / (1 - small);
    const middle = box.top + box.tall / 2, doorMiddle = door.floor - door.tall / 2;
    brush.save();
    brush.translate(door.x + (box.middle - door.x) * part, doorMiddle + (middle - doorMiddle) * part);
    brush.scale(size, size);
    brush.translate(-box.middle, -middle);
    room.painted(brush, "inside", paintInside);
    brush.restore();
  }

  function drawStreet(brush, room, t, since) {
    const { box } = room, at = doorPlaces(box), { door } = at, size = streetSize(box, door, since);
    const open = ease((since - TIMES.turned) / (TIMES.open - TIMES.turned)), part = through(since);
    const middle = box.top + box.tall / 2, doorMiddle = door.floor - door.tall / 2;
    brush.save();
    if (calmMotion) brush.globalAlpha = 1 - part;
    brush.translate(door.x + (box.middle - door.x) * part, doorMiddle + (middle - doorMiddle) * (calmMotion ? 0 : part));
    brush.scale(size, size);
    brush.translate(-door.x, -doorMiddle);
    room.painted(brush, "street", paintStreet);
    if (open > 0) {                                               // the light of the room falls on the sidewalk
      kit.glow(brush, door.x, door.floor - door.tall * 0.42, door.tall * 0.9 * open, "255, 246, 214", 0.75 * (1 - part));
      drawSunPatch(brush, door.x, door.floor + 40, door.wide * (0.3 + open * 0.34), 36);
    }
    drawDoors(brush, door, open);
    drawPeopleOutside(brush, at, since > 0, t);
    drawKeyNow(brush, room, at, t);
    drawHeads(brush, room, t);
    brush.restore();
  }

  function drawPeopleOutside(brush, at, happy, t) {
    const pose = happy ? "cheer" : "stand", { xochi, size } = at;
    drawPerson(brush, "vero", pose, ...at.vero, t, { size: size * 0.84, flip: true });
    drawPerson(brush, "vanessa", pose, ...at.vanessa, t, { size: size * 0.94, flip: true, holds: happy ? undefined : "mat" });
    drawPerson(brush, "you", happy ? "reachUp" : "stand", ...at.you, t, { size });
    kit.glow(brush, xochi.x, xochi.y - 40, 150, "255, 214, 110", 0.8);
    drawPerson(brush, "xochi", pose, xochi.x, xochi.y + (happy ? 0 : Math.sin(t * 1.7) * 4), t, { size: xochi.size });
  }

  addRoom("studioKey", {
    chapter: "studio", name: "The Key to Morgan Street", music: "studio", place: "studio",
    start: () => ({ tapped: null, heads: HEADS.map(([, number]) => People.make(number, "street")) }),
    beats: keyBeats, draw: drawKeyRoom
  });


  // ---------- the second one: everything and everybody comes in ----------

  // put: which thing went home, and when. came: who walked in, and when. full: when the last mat was open.
  function startFull() {
    const faces = {};
    for (const { who } of COMING) if (typeof who === "number") faces[who] = People.make(who, "yoga");
    return { faces, put: {}, came: {}, nextIn: 0, lastHere: 0, lastPut: -9, full: null };
  }

  const fullBeats = [
    { hand: "tap", times: LOAD.length, say: "No more picking. It all fits.", spots: whatWaits,
      each(room, id) { putAway(room, id); },
      done(room) { for (const id of LOAD) if (room.my.put[id] === undefined) putAway(room, id); } },
    // No words. Doña Meche comes in with her green mat, and everybody reaches up. A fast finger can not miss it.
    { hand: "studioArrive", slow: true },
    { slow: true, seconds: ONE_BREATH, start: () => Sound.play("breathe") }        // the whole room breathes: in, and all the way out
  ];

  // A hand that does nothing. It waits until the last mat is open and everybody has reached up.
  addHand("studioArrive", {
    quietIsRight: true, fingerIsRight: true,
    step(room) { if (sinceFull(room) >= REACH_TIME) room.done(); },
    play: () => [["wait", 0.5]]
  });

  function whatWaits(room) {
    return LOAD.filter(id => room.my.put[id] === undefined).map(id => {
      const [x, y] = waitingSpot(room.box, id);
      return { id, x, y: y - 40, size: room.box.upright ? 42 : 50 };
    });
  }

  function putAway(room, id) {
    if (!LOAD.includes(id)) return;
    room.my.put[id] = room.my.lastPut = room.time;
    const landing = { mats: "mat", shirts: "mat", warm: "mat", posters: "tape" }[id] || "join";
    room.laterInRoom(FLIGHT, () => Sound.play(landing));
  }

  // Whoever stands closer to you is drawn later. What still waits, or flies, comes last of all.
  function drawFullRoom(brush, room, t) {
    const { my, box } = room, isHome = id => my.put[id] !== undefined && room.time - my.put[id] >= FLIGHT;
    room.painted(brush, "inside", paintInside);
    drawNewest(brush, box, t);
    if (room.time - my.came.vanessa > 0.5) drawRolledMat(brush, doorSpot(box).x + 62, doorSpot(box).y + 16, 0.8, "#e4572e");
    const things = LOAD.filter(isHome).map(id => ({ y: homeSpot(box, id)[1], draw: () => drawLoad(brush, room, id, t) }));
    const people = COMING.map(one => ({ y: spotOf(box, one).y, draw: () => drawComing(brush, room, one, t) }));
    [...things, ...people].sort((a, b) => a.y - b.y).forEach(one => one.draw());
    drawXochi(brush, room, t, Object.keys(my.came).length / COMING.length);
    for (const id of LOAD) if (!isHome(id)) drawLoad(brush, room, id, t);
  }

  // Xochi flies over everybody. full goes from 0 to 1. The fuller the room, the bigger the light.
  function drawXochi(brush, room, t, full) {
    const { box } = room, size = 0.42 + full * 0.3;
    const x = box.middle + Math.sin(t * 0.7) * 26, y = wallFoot(box) - (box.upright ? 250 : 120) + Math.sin(t * 1.9) * 6;
    kit.glow(brush, x, y - 40 * size, 90 + full * 130, "255, 214, 110", 0.45 + full * 0.4);
    kit.glow(brush, x, y - 40 * size, 64 * size + 20, "255, 250, 215", 0.8);
    drawPerson(brush, "xochi", room.my.full ? "cheer" : "stand", x, y, t, { size });
  }

  addRoom("studioFull", {
    chapter: "studio", name: "The Key to Morgan Street", music: "studio", place: "studio",
    start: startFull, beats: fullBeats, draw: drawFullRoom, step: letThemIn
  });


  // ==========================================================
  //  8. THE CHAPTER
  // ==========================================================

  // The small picture on the string of lamps: a key on a yellow ribbon, and the door it opens.
  function picture(brush, wide, tall) {
    const size = tall / 300, middle = wide / size / 2, door = { x: middle, floor: 268, wide: 176, tall: 236 };
    brush.save();
    brush.scale(size, size);
    kit.box(brush, 0, 0, middle * 2, 300, "#d9775a");
    kit.box(brush, 0, 268, middle * 2, 32, "#d8cbb6");             // the sidewalk
    kit.box(brush, 0, 268, middle * 2, 4, kit.INK);
    kit.glow(brush, middle, 130, 190, "255, 214, 150", 0.8);
    kit.inked(brush, () => traceArch(brush, middle, 271, 214, 256), CREAM, 6);
    drawDoors(brush, door, 0);
    brush.translate(middle, 62);
    brush.rotate(0.1);
    brush.scale(1.25, 1.25);
    drawKey(brush);
    drawBow(brush, 0, -4);
    brush.restore();
  }

  // Right behind the door is My room, where your coins buy things. Its button "Go on" goes on with the Story.
  addStep("studioHome", () => openHome(nextStep));

  // The same words on the lamp, on the Story button and on the book pages. Outside the Story the level keeps its own name.
  const TITLE = { name: "The Key to Morgan Street", year: "August 2025" };

  addChapter({
    id: "studio", ...TITLE, green: "window", picture, dress,
    steps: [["pages", () => BOOK.studio.pages, TITLE], ["level", "studio"], ["won", "studio"], ["news", 4], ["room", "studioKey"], ["studioHome"], ["room", "studioFull"]],
    things: { studio: [["studioDoor", 64], ["studioWindow", 1512], ["studioPile", 5040], ["studioSoft", 6350]] }
  });
})();
