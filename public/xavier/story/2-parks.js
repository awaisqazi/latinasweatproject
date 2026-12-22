// ============================================================
//  PARKS AND SCHOOLYARDS  (Studio Story, part 2)
//  A bright recess day: kites, swings, big hills and big jumps.
//
//  In this file, from top to bottom:
//    1. the world      (city towers, the big lawn, field house, oak, swings)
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
  //  A big class day in the park. The sun is high and the sky is
  //  really blue, so colors are bright and shadows are short.
  // ==========================================================

  const STRIP = 1600;       // every background picture repeats after this many pixels
  const NEAR_TOP = 84;      // where the closest picture sits on the screen
  const NEAR_SPEED = 0.42;
  const LAWN = 234;         // where the close grass starts, inside that picture
  const SWINGS = [180];     // where the swings stand
  const OAK_X = 1330;       // the big old oak
  const HOOP_X = 980;

  const colors = {
    ink: "#1f2740",
    sky: "#8fcdf2", skyStops: ["#3d97dd", "#77bfee", "#bfe3f6", "#eaf6ee"],
    sun: "#fffbe0", sunX: 0.3, sunY: 66, sunSize: 34,
    haze: "rgba(255, 253, 236, 0.08)",
    // thick summer grass on top, good brown earth below
    marks: "grass",
    cap: "#5fae45", capLight: "#c6ea7e", capDark: "#3f8a3b", trim: "#4b9a3c",
    groundTop: "#9d6e49", groundMid: "#885d40", groundDeep: "#714c39",
    buried: "#b28660", plant: "#4f9f3f", flower: "#fff2a8",
    stone: "#c9805f", stoneLight: "#eab48c", stoneDark: "#a4624c", mortar: "#e4cbb0",
    plank: "#e0a35c", clothA: "#fff6e2", clothB: PINK
  };

  const SHADE = "rgba(28, 76, 66, 0.24)";                            // cool green shade
  const faraway = (color, much) => kit.mix(color, "#d5ebf3", much);   // 0 = right here, 1 = all sky

  function shape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  function paintClouds(pen) {
    for (let i = 0; i < 7; i++) {
      const size = 11 + hash(i, 302) * 15, y = 48 + hash(i, 301) * 84;
      wrapped(i * STRIP / 7 + hash(i, 303) * 90, size * 5, function (x) {
        for (const [drop, color] of [[size * 0.3, "#d3e6f3"], [0, "#ffffff"]]) {
          shape(pen, color, function () {
            roundBox(pen, x - size * 2.8, y - size * 0.4 + drop, size * 5.6, size * 0.9, size * 0.45);
            circle(pen, x - size * 1.2, y - size * 0.6 + drop, size * 0.85);
            circle(pen, x + size * 0.2, y - size * 1.1 + drop, size * 1.15);
            circle(pen, x + size * 1.5, y - size * 0.4 + drop, size * 0.75);
          });
        }
      });
    }
  }

  // ---------- far away: the towers of the city, behind a wall of trees ----------

  const FAR_BASE = 150;

  function paintCity(pen) {
    for (let i = 0; i < 25; i++) wrapped(i * STRIP / 25 + 18, 50, x => paintTower(pen, x, i));
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 34; i++) {
        const size = 15 + hash(i, 311 + row) * 11, leaf = faraway(pick(["#5f9a54", "#6ea65a", "#548f55"], i, 312 + row), 0.46 - row * 0.12);
        wrapped(i * STRIP / 34 + hash(i, 313 + row) * 22, 60, x => paintLeafPuffs(pen, x, FAR_BASE - 12 + row * 10, size * 1.5, size, leaf, i));
      }
    }
    box(pen, 0, FAR_BASE, STRIP + 4, 100, "#b2d892");
  }

  // Every tower is made up. Tall ones stand together, like friends in a photo.
  function paintTower(pen, x, i) {
    const crowded = Math.max(0, Math.sin(i * 0.52)), w = 24 + hash(i, 315) * 22, h = 34 + hash(i, 316) * 34 + crowded * 62;
    const wall = pick(["#dfe3e4", "#cdd9e2", "#e6ddd2", "#bfd0dd"], i, 317), top = FAR_BASE - h;
    box(pen, x - w / 2, top, w, h, wall);
    box(pen, x + w * 0.2, top, w * 0.3, h, darker(wall, 0.09));
    if (hash(i, 318) < 0.4) box(pen, x - w * 0.28, top - 9, w * 0.56, 10, wall);
    if (hash(i, 319) < 0.25) box(pen, x - 1, top - 30, 2, 30, darker(wall, 0.12));
    if (i % 5 === 2) shape(pen, wall, () => polygon(pen, [x - w / 2, top + 1, x, top - 20, x + w / 2, top + 1]));
    for (let y = top + 7; y < FAR_BASE - 14; y += 7) box(pen, x - w * 0.42, y, w * 0.56, 2.2, darker(wall, 0.13));
  }

  // Leaves: dark puffs below, green puffs on top, sunny ones on the upper left.
  function paintLeafPuffs(pen, x, y, wide, tall, leaf, seed) {
    const puffs = [];
    for (let i = 0; i < 14; i++) {
      const reach = Math.sqrt((i + 0.5) / 14);
      puffs.push([x + Math.cos(i * 2.4) * reach * wide * 0.76, y + Math.sin(i * 2.4) * reach * tall * 0.7, Math.min(wide, tall) * (0.32 + hash(i, seed + 330) * 0.16)]);
    }
    for (const [color, dx, dy, grow] of [[darker(leaf, 0.2), 0.12, 0.26, 1], [leaf, -0.04, -0.06, 0.92], [kit.mix(leaf, "#f4f3a2", 0.36), -0.32, -0.42, 0.44]]) {
      shape(pen, color, () => { for (const [px, py, r] of puffs) circle(pen, px + dx * r, py + dy * r, r * grow); });
    }
  }

  // ---------- the big lawn, full of people on mats ----------

  const GREEN = 96;               // where the big lawn starts, inside its picture

  function paintBigLawn(pen) {
    paintFieldHouse(pen, 400, GREEN + 8);
    paintSchool(pen, 1130, GREEN + 6);
    for (const [x, size] of [[40, 30], [225, 26], [590, 34], [760, 24], [900, 32], [1330, 34], [1490, 27]]) {
      wrapped(x, 90, px => paintLawnTree(pen, px, GREEN + 10, size));
    }
    box(pen, 0, GREEN + 4, STRIP + 4, 240, "#a9d684");
    for (let i = 0; i < 20; i++) {                                    // stripes from the lawn mower
      shape(pen, "#b4de8e", () => polygon(pen, [i * 80 + 20, GREEN + 4, i * 80 + 60, GREEN + 4, i * 80 + 50, 340, i * 80 - 30, 340]));
    }
    lawnCrowd(pen, GREEN + 20, 0.3, 27, "warrior", "reach", 1);
    lawnCrowd(pen, GREEN + 40, 0.38, 36, "warrior", "reach", 2);
    lawnCrowd(pen, GREEN + 65, 0.48, 47, "warrior", "tree", 3);
    paintTeacher(pen, 830);
  }

  // A row of tiny people. On the left half they all do one pose, on the right half another.
  function lawnCrowd(pen, y, size, every, left, right, seed) {
    for (const [from, to, pose] of [[26, 770, left], [890, 1575, right]]) {
      People.paintRow(pen, { from, to, y, size, every, poses: [pose, pose, pose, "breathe"], seed: seed * 10 + from, mats: true, air: "#cfe9b8", howMuchAir: 0.49 - seed * 0.05 });
    }
  }

  // The teacher stands on a small stage, so everybody can see.
  function paintTeacher(pen, x) {
    box(pen, x - 44, GREEN + 50, 88, 5, "#f0dcb4");
    box(pen, x - 42, GREEN + 55, 84, 12, "#c9a878");
    People.draw(pen, People.make(515, "yoga"), "warrior", x, GREEN + 50, 1, { size: 0.58, air: "#cfe9b8", howMuchAir: 0.22 });
    for (const side of [-1, 1]) box(pen, x + side * 58 - 7, GREEN + 34, 14, 30, "#7f8a94");
  }

  function paintLawnTree(pen, x, base, size) {
    shape(pen, "#8b775f", () => polygon(pen, [x - size * 0.13, base, x - size * 0.07, base - size * 1.6, x + size * 0.07, base - size * 1.6, x + size * 0.13, base]));
    paintLeafPuffs(pen, x, base - size * 1.8, size * 1.1, size * 0.95, faraway(pick(["#5fa04c", "#6cab52", "#7ab35a"], Math.round(x), 323), 0.2), Math.round(x));
  }

  // The park field house: red brick, a green roof and a round window.
  function paintFieldHouse(pen, x, base) {
    const wall = faraway("#bd6a50", 0.26), roof = faraway("#4f8f73", 0.22), trim = "#f6ead4", glass = faraway("#5f7f92", 0.3);
    box(pen, x - 128, base - 46, 256, 56, wall);
    box(pen, x + 98, base - 46, 30, 56, darker(wall, 0.12));
    shape(pen, roof, () => polygon(pen, [x - 138, base - 45, x - 112, base - 70, x + 112, base - 70, x + 138, base - 45]));
    shape(pen, lighter(roof, 0.16), () => polygon(pen, [x - 138, base - 45, x - 112, base - 70, x - 44, base - 70, x - 54, base - 45]));
    box(pen, x - 128, base - 45, 256, 4, trim);
    for (const wx of [-116, -92, -68, 56, 80, 104]) { box(pen, x + wx - 2, base - 36, 17, 25, trim); box(pen, x + wx, base - 34, 13, 20, glass); box(pen, x + wx, base - 25, 13, 1.6, trim); }
    box(pen, x - 42, base - 64, 84, 74, lighter(wall, 0.12));
    box(pen, x + 26, base - 64, 16, 74, darker(wall, 0.05));
    box(pen, x - 7, base - 118, 14, 24, trim);
    shape(pen, darker(roof, 0.1), function () {
      polygon(pen, [x - 52, base - 63, x, base - 103, x + 52, base - 63]);
      polygon(pen, [x - 12, base - 117, x, base - 131, x + 12, base - 117]);
    });
    shape(pen, trim, () => { circle(pen, x, base - 76, 10); roundBox(pen, x - 18, base - 42, 36, 60, 17); });
    shape(pen, glass, () => { circle(pen, x, base - 76, 7.4); roundBox(pen, x - 15, base - 39, 30, 60, 14); });
    box(pen, x - 1, base - 40, 2, 50, trim);
  }

  // A neighborhood school: three floors, many windows, and a flag pole without a flag.
  function paintSchool(pen, x, base) {
    const wall = faraway("#d2a06a", 0.28), trim = "#f8eedb", glass = faraway("#5f7f92", 0.34);
    box(pen, x - 140, base - 84, 280, 94, wall);
    box(pen, x + 112, base - 84, 28, 94, darker(wall, 0.12));
    box(pen, x - 40, base - 94, 80, 104, lighter(wall, 0.14));
    for (const [left, top, w] of [[-144, -88, 288], [-44, -98, 88]]) box(pen, x + left, base + top, w, 6, trim);
    for (let floor = 0; floor < 3; floor++) {
      for (let i = 0; i < 9; i++) {
        if (floor === 2 && i === 4) continue;
        const wx = x - 128 + i * 29;
        box(pen, wx, base - 74 + floor * 26, 20, 16, glass);
        box(pen, wx, base - 74 + floor * 26, 20, 5, faraway("#a7d3ea", 0.2));
        box(pen, wx + 9.2, base - 74 + floor * 26, 1.6, 16, trim);
        box(pen, wx - 1, base - 58 + floor * 26, 22, 2, trim);
      }
    }
    shape(pen, trim, () => roundBox(pen, x - 14, base - 30, 28, 50, 12));
    shape(pen, faraway("#3f7f86", 0.25), () => roundBox(pen, x - 11, base - 27, 22, 50, 10));
    box(pen, x - 176, base - 116, 2, 122, "#e3e9ec");
  }

  // ---------- close by: swings, snacks, mats, a hoop and the old oak ----------

  const close = color => kit.mix(color, "#e4f0d8", 0.22);

  function paintSchoolyard(pen) {
    paintChainFence(pen, 0, 370);
    paintChainFence(pen, 850, 1130);
    box(pen, 0, LAWN, STRIP + 4, 130, "#9bcf78");
    box(pen, 0, LAWN, STRIP + 4, 3, "#c3e898");
    for (let i = 0; i < 70; i++) paintGrassTuft(pen, i * 23, LAWN + 12 + hash(i, 351) * 84, i);
    paintCourt(pen, HOOP_X);
    paintHoop(pen, HOOP_X + 66, LAWN + 12);
    for (const x of SWINGS) paintSwingFrame(pen, x, LAWN + 8);
    paintMatPile(pen, 462, LAWN + 12);
    paintSnackTable(pen, 660, LAWN + 12);
    paintOak(pen, OAK_X, LAWN + 14);
  }

  function paintGrassTuft(pen, x, y, i) {
    shape(pen, i % 3 ? "#86bf66" : "#b5e08c", () => polygon(pen, [x - 5, y, x - 4, y - 6, x - 1.5, y - 1, x, y - 8, x + 1.5, y - 1, x + 4, y - 6, x + 5, y]));
  }

  function paintChainFence(pen, from, to) {
    const tall = 66;
    pen.save();
    pen.beginPath();
    pen.rect(from, LAWN - tall, to - from, tall);
    pen.clip();
    pen.lineWidth = 1;
    pen.strokeStyle = "rgba(248, 252, 255, 0.5)";
    pen.beginPath();
    for (let x = from - tall; x <= to; x += 9) {
      pen.moveTo(x, LAWN - tall);
      pen.lineTo(x + tall, LAWN);
      pen.moveTo(x + tall, LAWN - tall);
      pen.lineTo(x, LAWN);
    }
    pen.stroke();
    pen.restore();
    for (let x = from; x <= to; x += (to - from) / Math.round((to - from) / 92)) box(pen, x - 1.7, LAWN - tall - 6, 3.4, tall + 8, "#c4d2d8");
    box(pen, from, LAWN - tall - 3, to - from, 3.4, "#dbe5e8");
  }

  // Mats to take home: big rolls, piled up like logs.
  const ROLLS = ["#8a6bc4", "#2fa79a", PINK, "#f0953f", "#4c86c6", "#7cb84f"];

  function paintMatPile(pen, x, base) {
    shape(pen, SHADE, () => oval(pen, x + 10, base + 1, 74, 6));
    let n = 0;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 6 - row; i++) paintRollEnd(pen, x - 52 + row * 10.5 + i * 21, base - 10 - row * 18, close(ROLLS[n++ % 6]));
    }
  }

  function paintRollEnd(pen, x, y, color) {
    shape(pen, color, () => circle(pen, x, y, 10.4));
    shape(pen, "rgba(30, 40, 80, 0.13)", () => { pen.arc(x, y, 10.4, -0.5, 2.2); pen.closePath(); });
    pen.beginPath();
    for (let k = 0; k <= 20; k++) pen.lineTo(x + Math.cos(k * 0.7) * (8 - k * 0.38), y + Math.sin(k * 0.7) * (8 - k * 0.38));
    pen.lineWidth = 1.7;
    pen.strokeStyle = lighter(color, 0.5);
    pen.stroke();
  }

  // One hundred snack packs for kids. Here are some of them, all in a row.
  function paintSnackTable(pen, x, base) {
    shape(pen, SHADE, () => oval(pen, x + 8, base + 1, 122, 6));
    [["stand", 90, 0.62, "street"], ["stand", 34, 0.62, "yoga"], ["talk", -40, 0.62, "street"]].forEach(([pose, dx, size, style], i) =>
      People.draw(pen, People.make(640 + i, style), pose, x + dx, base - 6, i, { size, air: "#dcedd0", howMuchAir: 0.26 }));
    box(pen, x - 108, base - 30, 216, 30, close("#3f8fc4"));
    for (let i = 1; i < 9; i++) box(pen, x - 108 + i * 24, base - 26, 1.6, 26, close("#2f77a8"));
    box(pen, x - 111, base - 33, 222, 5, "#f4faff");
    const bags = ["#e8b45c", "#ee7f9f", "#7cc3a8", "#f2d06a", "#9bb7e8"];
    for (let i = 0; i < 11; i++) {
      const bx = x - 104 + i * 19;
      box(pen, bx, base - 51, 14, 18, close(bags[i % 5]));
      shape(pen, close(darker(bags[i % 5], 0.18)), () => polygon(pen, [bx, base - 51, bx + 3.5, base - 54, bx + 7, base - 51, bx + 10.5, base - 54, bx + 14, base - 51, bx + 14, base - 47, bx, base - 47]));
      shape(pen, "#fffbef", () => star(pen, bx + 7, base - 40, 5, 3.6, 1.7, 0));
    }
    for (const [dx, pose] of [[-136, "cheer"], [130, "cheer"], [154, "stand"]]) {              // kids are half as tall
      People.draw(pen, People.make(700 + dx, "street"), pose, x + dx, base, dx, { size: 0.44, air: "#dcedd0", howMuchAir: 0.24 });
    }
  }

  function paintCourt(pen, x) {
    shape(pen, "#9fb1ba", () => polygon(pen, [x - 130, LAWN + 5, x + 96, LAWN + 5, x + 130, LAWN + 46, x - 170, LAWN + 46]));
    pen.lineWidth = 2.4;
    pen.strokeStyle = "#e8eff0";
    pen.beginPath();
    polygon(pen, [x - 124, LAWN + 9, x + 90, LAWN + 9, x + 118, LAWN + 42, x - 156, LAWN + 42]);
    pen.moveTo(x + 24, LAWN + 9);
    pen.quadraticCurveTo(x - 60, LAWN + 24, x + 30, LAWN + 42);
    pen.stroke();
  }

  function paintHoop(pen, x, base) {
    const steel = close("#6f7f8c");
    shape(pen, SHADE, () => oval(pen, x + 16, base + 1, 30, 4));
    box(pen, x, base - 128, 6, 128, steel);
    line(pen, x + 3, base - 112, x - 26, base - 122, 5, steel);
    box(pen, x - 34, base - 152, 7, 46, "#fbfdfd");                   // the backboard, seen from the side
    box(pen, x - 30, base - 152, 3, 46, "#cfd9de");
    box(pen, x - 36, base - 130, 3, 17, close("#e2574a"));
    line(pen, x - 34, base - 114, x - 60, base - 114, 3.6, close("#ee7a35"));
    pen.lineWidth = 1.2;
    pen.strokeStyle = "#ffffff";
    pen.beginPath();
    for (let i = 0; i < 4; i++) {
      pen.moveTo(x - 59 + i * 8, base - 112);
      pen.lineTo(x - 55 + i * 5, base - 93);
      pen.moveTo(x - 35 - i * 8, base - 112);
      pen.lineTo(x - 39 - i * 5, base - 93);
    }
    pen.stroke();
    shape(pen, close("#e8833a"), () => circle(pen, x - 96, base + 8, 7));      // somebody left a ball
    line(pen, x - 103, base + 8, x - 89, base + 8, 1.2, close("#8a4a2a"));
  }

  // The oak: a cool blue-green shade, with little coins of sun that fall through the leaves.
  function paintOak(pen, x, base) {
    shape(pen, SHADE, function () { for (let i = 0; i < 12; i++) oval(pen, x - 160 + i * 31, base + 3 + hash(i, 361) * 18, 32, 11); });
    shape(pen, "#c9ec9c", function () { for (let i = 0; i < 30; i++) oval(pen, x - 168 + i * 11.8, base - 5 + hash(i, 362) * 36, 3 + hash(i, 363) * 4, 1.8); });
    const bark = close("#7b5c43");
    shape(pen, bark, function () {
      pen.moveTo(x - 26, base + 4);
      pen.quadraticCurveTo(x - 12, base - 24, x - 13, base - 110);
      pen.lineTo(x + 13, base - 110);
      pen.quadraticCurveTo(x + 12, base - 24, x + 30, base + 4);
    });
    box(pen, x + 3, base - 110, 9, 98, darker(bark, 0.14));
    for (const [dx, dy, wide] of [[-84, -158, 11], [82, -160, 11], [-34, -180, 9], [36, -182, 9]]) line(pen, x, base - 92, x + dx, base + dy, wide, bark);
    paintLeafPuffs(pen, x - 100, base - 158, 72, 44, close("#4f8f3c"), 1);
    paintLeafPuffs(pen, x + 104, base - 160, 72, 44, close("#4f8f3c"), 2);
    paintLeafPuffs(pen, x - 44, base - 184, 80, 48, close("#5b9c43"), 3);
    paintLeafPuffs(pen, x + 48, base - 188, 80, 48, close("#66a749"), 4);
    People.draw(pen, People.make(880, "yoga"), "rest", x - 66, base + 6, 0, { size: 0.6, air: "#b9d9b0", howMuchAir: 0.3 });
    People.draw(pen, People.make(883, "yoga"), "breathe", x + 68, base + 8, 0, { size: 0.62, air: "#b9d9b0", howMuchAir: 0.3 });
  }

  function paintSwingFrame(pen, x, base) {
    pen.lineWidth = 5;
    pen.strokeStyle = close("#e9a93a");
    pen.beginPath();
    for (const end of [-66, 66]) {
      pen.moveTo(x + end - 16, base);
      pen.lineTo(x + end, base - 112);
      pen.lineTo(x + end + 16, base);
    }
    pen.moveTo(x - 72, base - 112);
    pen.lineTo(x + 72, base - 112);
    pen.stroke();
    shape(pen, "#c9b489", () => oval(pen, x, base + 3, 58, 7));         // worn, sandy ground under the seats
  }

  // The seats really swing, so they are drawn fresh every frame.
  function drawSwingSeats(ctx, view, t) {
    const barY = NEAR_TOP + kit.layerY(view, NEAR_SPEED) + LAWN - 104;
    kit.eachTile(view, NEAR_SPEED, STRIP, function (tile, left) {
      SWINGS.forEach(function (swingX, n) {
        const x = left + swingX;
        if (x < -120 || x > view.w + 120) return;
        for (let k = 0; k < 2; k++) {
          ctx.save();
          ctx.translate(x - 30 + k * 60, barY);
          ctx.rotate(Math.sin(t * 1.9 + k * 1.7 + n) * 0.42);
          box(ctx, -10, 0, 1.6, 78, "#f4f7f4");
          box(ctx, 8.4, 0, 1.6, 78, "#f4f7f4");
          box(ctx, -13, 77, 26, 5, k ? "#dc6b86" : "#3f8f86");
          ctx.restore();
        }
      });
    });
  }

  // Six-sided paper kites with fringe and a long ribbon tail.
  const KITES = [["#ee6f8e", "#fff4d6", "#5fb98c"], ["#f6bf4a", "#ee7f9a", "#fffaf0"], ["#ff9a5a", "#ffe9a6", "#e8638a"]];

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
      clouds: kit.makeStrip(0, 180, 0.03, null, paintClouds),
      far: kit.makeStrip(66, 200, 0.09, "#b2d892", paintCity),
      middle: kit.makeStrip(112, 330, 0.2, "#a9d684", paintBigLawn),
      near: kit.makeStrip(NEAR_TOP, 350, NEAR_SPEED, "#9bcf78", paintSchoolyard)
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
