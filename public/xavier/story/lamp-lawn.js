// ============================================================
//  THE BIG LAWN  (chapter 7)
//  One big morning class, right in the middle of the city.
//  First you run and hand out mats. Then you stand in the crowd,
//  and a wave comes through hundreds of people. The rows behind
//  you can only get it from YOU.
//
//  What you packed in the van changes both, the run and the wave:
//    speaker      people hear you from farther away. In the wave it
//                 plays the beat, one for every row
//    mats         two people walk along with you and join your row
//    shirts       everybody who gets the wave from you turns your color
//    posters      more people come: more rows at the start
//    big speaker  people on blankets at the sides get up and join
//    snacks       two small kids run along. In the wave they copy YOU
//    blankets     people sit down at the sides and watch, all cozy
//                 (a heart waits at the snacks and at the blankets, too)
//
//  In this file, from top to bottom:
//    1. the numbers     (try changing WAVE!)
//    2. the pages
//    3. the world       (towers, trees, the sunrise stage)
//    4. the run         (people who need a mat, picnic baskets)
//    5. the crowd       (rows of people, near and far)
//    6. the wave        (when it comes, and what you do with it)
//    7. the photo       (hold the flag!)
//    8. from the stage  (for Quick play: now the wave starts with you)
//    9. the round       (30 bulbs on a string. Try changing ROUND_WAVES!)
//   10. the chapter
// ============================================================

(function () {
  const kit = Art.kit;
  const { TAU, hash, pick, mix, lighter, darker, box: paintBox, circle, oval, roundBox, polygon, inked, toy, inkedLine } = kit;

  // ==========================================================
  //  1. THE NUMBERS
  // ==========================================================

  const WAVE = {
    ready: [4.6, 1.8, 1.6],          // seconds to get ready before each wave
    row: [0.55, 0.5, 0.45],          // seconds each wave needs from one row to the next
    slower: 1.35,                    // after a tangle it comes this much slower
    early: 0.35, late: 0.65,         // your moment starts this much before the wave is here, and ends this much after
    kind: 1,                         // after two tangles it is longer: this much before, and this much after
    behind: 5,                       // how many rows behind you get it from you
    run: 0.3,                        // seconds from row to row behind you, once you passed it on
    rest: 0.8                        // when the cheer is back at the stage, the next wave waits this long
  };

  // One wave after the other. Every time, you stand one row farther back.
  const WAVES = [
    { move: "reachUp", say: "Here comes the wave! Do the move when it gets to you." },
    { move: "turnOut", say: "Look how far back we are now!" },
    { move: "foldDown", say: "Here comes the wave! Do the move when it gets to you.", last: "Even the last row is with us." }
  ];
  const ROWS_AHEAD = 3;              // rows between you and the stage in the first wave
  const POSTER_ROWS = 2;             // with posters so many more rows come
  const HAND = 130, LOUD_HAND = 250; // how close somebody has to be to get a mat from you, and with a speaker

  // Where we look from. far: how far you are from us. you: how big you are. high: how high up we are.
  const SHOTS = {
    upright:  [{ far: 4, you: 1.25, high: 400 }, { far: 5.1, you: 1.03, high: 448 }, { far: 6.2, you: 0.85, high: 505 }, { far: 9.5, you: 0.44, high: 880 }],
    sideways: [{ far: 4, you: 1.08, high: 285 }, { far: 5.1, you: 0.96, high: 309 }, { far: 6.2, you: 0.85, high: 338 }, { far: 9.5, you: 0.4, high: 720 }]
  };
  const ALL = 3;                     // the last shot shows the whole lawn

  const SPACE = 112;                 // from one mat to the next, when a grown-up is 100 tall
  const ROLLS = ["#17b890", "#e4572e", "#7a5bb0", "#f2b134", "#4c86c6", "#d9567a", "#2fa79a"];      // colors of mats
  const PLUM = "#2b1b33", CREAM = "#fff4e1", SUN = "#ffd23f";

  // Are you Xochi? She is as wide as three people. On this lawn she is a bit smaller, so nobody next to her is hidden.
  const AS_XOCHI = 0.7;
  const isXochi = () => heroNow().id === "mascot";
  const yourSize = () => isXochi() ? AS_XOCHI : 1;


  // ==========================================================
  //  2. THE PAGES
  // ==========================================================

  const PAGES = [
    { words: "One morning, class went downtown. To a very big lawn.", light: 0.3, draw: drawFirstPage, close: 320, who: ["happy", "stand", "stand"] },
    { words: "Your training class came along. Hundreds of other people came, too.", light: 0.3, draw: drawClassPage, close: 304 }
  ];
  const pages = () => isXochi() ? PAGES.map(page => ({ ...page, who: null, xochi: false })) : PAGES;      // then she does not fly over herself, and page 1 draws the four of you
  const WITH_XOCHI = [["vanessa", "stand", -116, -1, 1], ["vero", "stand", 78, -1, 1], ["margarita", "happy", -62, 3, 1.08], ["mascot", "happy", 4, 6, 1.2 * AS_XOCHI]];      // who, what, how far from the middle, how low, how big

  // On other pages people start out gray and wake up. Here nobody is gray, not even for a moment: this morning everybody is wide awake.
  // The middle of the page is 0, and its floor is 24 steps over the edge.
  function drawFirstPage(brush, wide, tall, t) {
    [[-89, "stand"], [-29, "wave"], [41, "talk"], [113, "stand"], [143, "wave"]].forEach(([x, pose], i) => {          // in the gaps between you and the three
      People.draw(brush, People.make(7000 + i, "yoga"), pose, wide / 2 + x, tall - 29 - (i % 2) * 3, t + i, { size: 0.86, flip: i % 3 === 1 });
    });
    if (isXochi()) WITH_XOCHI.forEach(([who, does, x, low, size], i) => drawFounder(brush, who, does, wide / 2 + x, tall - 24 + low, size, t + i * 0.4));
  }

  // Your class stands in front. Behind it are the hundreds, a bit paler, because they are farther away.
  const CLASS = [["mate2", "wave"], ["mate1", "stand"], ["mate4", "cheer"], ["you", "wave"], ["margarita", "stand"], ["mate5", "cheer"], ["mate3", "wave"]];
  let hundreds = null;                                                              // painted once
  function drawClassPage(brush, wide, tall, t) {
    if (!hundreds || hundreds.wide !== wide || hundreds.tall !== tall) hundreds = { wide, tall, picture: kit.hiddenCanvas(wide, tall, 2.4, pen => paintHundreds(pen, wide, tall - 24)) };
    brush.drawImage(hundreds.picture, 0, 0, wide, tall);
    CLASS.forEach(([who, pose], i) => {
      const x = wide / 2 + (i - 3) * 38, y = tall - 25, how = { size: 0.64 * (who === "you" ? yourSize() : 1), flip: i > 3 };
      People.mat(brush, x, y, 0.52, ROLLS[i]);
      if (!drawPerson(brush, who, pose, x, y - 1, t + i, how)) drawPerson(brush, "vero", pose, x, y - 1, t + i, how);        // are you Margarita yourself? Then Vero comes along
    });
  }
  function paintHundreds(pen, wide, floor) {
    pen.lineJoin = pen.lineCap = "round";
    paintBox(pen, 0, floor - 64, wide, 64, "#a5d67c");
    [[62, 0.2], [55, 0.23], [47, 0.26], [38, 0.3], [27, 0.35], [14, 0.41]].forEach(([up, size], row) => {
      People.paintRow(pen, { from: 4 + (row % 2) * size * 30, to: wide, y: floor - up, size, every: size * 74, poses: ["stand", "cheer", "talk", "wave"], style: "yoga", seed: 71 + row, mats: true, air: "#d9efc2", howMuchAir: 0.36 - row * 0.05 });
    });
  }


  // ==========================================================
  //  3. THE WORLD
  //  A summer morning downtown. Every tower is made up, and so
  //  is the stage. It looks like a sunrise made of wood.
  // ==========================================================

  const STRIP = 1600;                // every background picture repeats after this many steps
  const colors = {
    ink: "#2b1b33",
    sky: "#8ccff0", skyStops: ["#5fb4e8", "#9fd6f2", "#d9eef0", "#ffeecb"],
    sun: "#fff6d2", sunX: 0.24, sunY: 118, sunSize: 38,
    haze: "rgba(255, 246, 218, 0.1)",
    marks: "grass",
    cap: "#6dbb4c", capLight: "#d3ee85", capDark: "#4a963f", trim: "#54a243",
    groundTop: "#a8764c", groundMid: "#916442", groundDeep: "#79523b",
    buried: "#bd8f66", plant: "#56a544", flower: "#fff2a8",
    stone: "#c9805f", stoneLight: "#eab48c", stoneDark: "#a4624c", mortar: "#e4cbb0",
    plank: "#e0a35c", clothA: "#fff6e2", clothB: "#d9567a"
  };
  const WALLS = ["#e9d9c8", "#b9cfe0", "#d9e2e6", "#e6c4b4", "#a9c3d6", "#cfd6c9"];
  const LEAVES = ["#5a9d4a", "#6cae52", "#4f8f49", "#7dba58"];
  const GRASS = ["#8fca67", "#9bd373"];                                              // the lawn mower went up, then down

  function shape(pen, color, trace) { pen.beginPath(); trace(); pen.fillStyle = color; pen.fill(); }

  function paintCloud(pen, x, y, size) {
    for (const [drop, color] of [[size * 0.28, "#d7e8f0"], [0, "#ffffff"]]) {
      shape(pen, color, () => {
        roundBox(pen, x - size * 2.8, y - size * 0.4 + drop, size * 5.6, size * 0.9, size * 0.45);
        circle(pen, x - size * 1.2, y - size * 0.6 + drop, size * 0.85);
        circle(pen, x + size * 0.2, y - size * 1.1 + drop, size * 1.15);
        circle(pen, x + size * 1.5, y - size * 0.4 + drop, size * 0.75);
      });
    }
  }

  // One tower. The morning sun is on the left side of everything.
  function paintTower(pen, x, base, w, h, i, air) {
    const wall = mix(pick(WALLS, i, 3), "#d8ecf2", air), shade = mix(darker(pick(WALLS, i, 3), 0.2), "#c3dce8", air), glass = mix("#6f96b4", "#c9e1ea", air), warm = mix("#fff0c4", "#e9f1e6", air);
    const top = base - h, left = x - w / 2, kind = Math.floor(hash(i, 5) * 5);
    if (kind === 0) for (const [part, up] of [[0.62, 0.1], [0.34, 0.19]]) { paintBox(pen, x - w * part / 2, top - h * up, w * part, h * up + 2, wall); paintBox(pen, x + w * part * 0.14, top - h * up, w * part * 0.36, h * up + 2, shade); }
    if (kind === 1) shape(pen, wall, () => { pen.arc(x, top + 1, w / 2, Math.PI, 0); });                       // a round hat
    if (kind === 2) shape(pen, wall, () => polygon(pen, [left, top + 1, left, top - w * 0.5, left + w, top + 1]));   // cut on a slant
    if (kind === 3) { paintBox(pen, x - 1.5, top - h * 0.24, 3, h * 0.24, shade); paintBox(pen, x - w * 0.22, top - 7, w * 0.44, 8, wall); }
    paintBox(pen, left, top, w, h, wall);
    paintBox(pen, left + w * 0.64, top, w * 0.36, h, shade);
    if (kind === 4) for (let y = top + 10; y < base - 8; y += 12) paintBox(pen, left, y, w, 4.5, glass);          // long glass bands
    else for (let y = top + 9, row = 0; y < base - 8; y += 11, row++) {
      for (let k = 0; k < 4; k++) paintBox(pen, left + w * (0.09 + k * 0.23), y, w * 0.12, 5.5, hash(i * 31 + row * 7 + k, 9) > 0.82 ? warm : glass);
    }
    paintBox(pen, left, top, 2.5, h, lighter(wall, 0.5));
  }

  // The whole skyline: pale towers far away, and closer ones in front of them.
  function paintSkyline(pen, wide, base, tall, again) {
    const put = again ? (x, w, paint) => kit.wrapped(x, w, paint) : (x, w, paint) => paint(x);
    for (const [seed, every, air, share] of [[100, 46, 0.62, 1], [200, 74, 0.26, 0.74]]) {
      const many = Math.ceil(wide / every);
      for (let i = 0; i < many; i++) {
        const together = 0.5 + 0.5 * Math.sin(i * every / wide * TAU * 2 + seed), w = every * (0.62 + hash(i, seed) * 0.4), h = tall * share * (0.28 + hash(i, seed + 1) * 0.3 + together * 0.42);
        put((i + 0.5) * wide / many, w, x => paintTower(pen, x, base, w, h, i + seed, air));
      }
    }
  }

  function paintTrees(pen, wide, base, size, again) {
    const every = size * 1.5, many = Math.ceil(wide / every);
    for (let row = 0; row < 2; row++) for (let i = 0; i < many; i++) {
      const big = size * (0.8 + hash(i, 40 + row) * 0.5), leaf = mix(pick(LEAVES, i, 41 + row), "#cfe6c4", 0.34 - row * 0.2), at = (i + 0.5 * row) * wide / many;
      const paint = x => {
        shape(pen, darker(leaf, 0.16), () => { circle(pen, x, base - big * 0.7, big); circle(pen, x + big * 0.7, base - big * 0.35, big * 0.7); });
        shape(pen, leaf, () => { circle(pen, x - big * 0.14, base - big * 0.86, big * 0.84); circle(pen, x + big * 0.56, base - big * 0.5, big * 0.5); });
        shape(pen, mix(leaf, "#f6f2a0", 0.4), () => { circle(pen, x - big * 0.36, base - big * 1.14, big * 0.36); });
      };
      if (again) kit.wrapped(at, big * 2, paint); else paint(at);
    }
  }

  // ---------- the stage: a wooden sunrise ----------
  // 0, 0 is the middle of its front edge, down on the grass. People on it stand at STAGE_UP.

  const STAGE_UP = 46, RAYS = ["#f2904e", "#fbd36b", "#e86a92", "#fff1d0", "#2fa79a", "#fbd36b", "#e86a92", "#fff1d0", "#f2904e"];

  function paintStage(pen, line = 6) {
    const floor = -STAGE_UP, ink = (trace, color, wide = line) => line ? inked(pen, trace, color, wide, PLUM) : shape(pen, color, () => trace());
    for (const side of [-1, 1]) {                                                    // two towers of speakers
      ink(() => roundBox(pen, side * 268 - 9, -262, 18, 262, 6), "#e0a35c", line * 0.8);
      for (let i = 0; i < 3; i++) {
        ink(() => roundBox(pen, side * 268 - 30, -252 + i * 56, 60, 50, 8), "#4b3f63", line * 0.8);
        shape(pen, "#8f83ab", () => circle(pen, side * 268, -227 + i * 56, 16));
        shape(pen, "#2f2541", () => circle(pen, side * 268, -227 + i * 56, 8));
      }
    }
    RAYS.forEach((color, i) => {                                                     // the rays, like a fan
      const from = Math.PI + i * Math.PI / RAYS.length, to = from + Math.PI / RAYS.length, long = 252 + (i % 2) * 22;
      ink(() => { pen.moveTo(0, floor); pen.arc(0, floor, long, from, to); pen.closePath(); }, color);
      pen.beginPath();
      pen.moveTo(Math.cos((from + to) / 2) * 165, floor + Math.sin((from + to) / 2) * 165);
      pen.lineTo(Math.cos((from + to) / 2) * (long - 22), floor + Math.sin((from + to) / 2) * (long - 22));
      pen.lineWidth = 5;
      pen.strokeStyle = "rgba(90, 40, 40, 0.16)";
      pen.stroke();
    });
    ink(() => { pen.arc(0, floor, 158, Math.PI, 0); pen.closePath(); }, "#fff8e6");              // the sun itself
    shape(pen, "#ffe08a", () => { pen.arc(0, floor, 124, Math.PI, 0); pen.closePath(); });
    shape(pen, "#ffc94d", () => { pen.arc(0, floor, 88, Math.PI, 0); pen.closePath(); });
    ink(() => roundBox(pen, -300, floor, 600, STAGE_UP + 6, 6), "#c9854b");
    paintBox(pen, -297, floor + 3, 594, 9, "#f0b878");
    for (let i = 0; i < 11; i++) paintBox(pen, -270 + i * 54, floor + 13, 3, 30, "rgba(70, 30, 40, 0.28)");
    ink(() => roundBox(pen, -62, floor + 18, 124, STAGE_UP - 12, 4), "#e6a968", line * 0.7);     // two steps
    paintBox(pen, -58, floor + 34, 116, 3, "rgba(70, 30, 40, 0.35)");
  }

  // The news paints this stage, too (news.js, moment 5). So it is the same place everywhere.
  window.BigLawn = { paintStage };

  // ---------- the pictures behind the run ----------

  function paintClouds(pen) {
    for (let i = 0; i < 6; i++) { const size = 13 + hash(i, 302) * 13; kit.wrapped(i * STRIP / 6 + hash(i, 303) * 120, size * 4, x => paintCloud(pen, x, 44 + hash(i, 301) * 70, size)); }
  }
  function paintFar(pen) {
    paintSkyline(pen, STRIP, 236, 214, true);
    paintTrees(pen, STRIP, 240, 22, true);
    paintBox(pen, 0, 234, STRIP + 4, 100, "#b7dc95");
  }

  const LAWN_TOP = 58;               // where the grass starts, inside the next picture
  function paintLawn(pen) {
    paintTrees(pen, STRIP, LAWN_TOP + 8, 27, true);
    paintBox(pen, 0, LAWN_TOP + 14, STRIP + 4, 300, "#aad981");
    for (let i = 0; i < 20; i++) shape(pen, "#b7e18d", () => polygon(pen, [i * 80 + 24, LAWN_TOP + 14, i * 80 + 64, LAWN_TOP + 14, i * 80 + 50, 360, i * 80 - 36, 360]));
    const row = (y, size, every, seed, poses) => People.paintRow(pen, { from: 30, to: STRIP - 20, y, size, every, poses, seed, mats: true, air: "#cde9b4", howMuchAir: 0.44 - size * 0.3 });
    row(LAWN_TOP + 30, 0.28, 28, 61, ["stand", "talk", "sit"]);
    row(LAWN_TOP + 50, 0.37, 39, 62, ["tree", "stand", "sit", "talk"]);
    row(LAWN_TOP + 76, 0.48, 53, 63, ["sit", "stand", "warrior", "talk"]);
  }

  // Close to you: people who made themselves at home on blankets.
  const BLANKETS = [["#e4572e", "#fff1d0"], ["#4c86c6", "#fff1d0"], ["#d9567a", "#ffe08a"], ["#2fa79a", "#fff1d0"]];
  function paintClose(pen) {
    paintBox(pen, 0, 96, STRIP + 4, 260, "#9ed277");
    for (let i = 0; i < 9; i++) kit.wrapped(i * STRIP / 9 + 40, 90, x => shape(pen, "#93c96d", () => oval(pen, x, 128 + hash(i, 70) * 50, 90, 7)));
    for (let i = 0; i < 8; i++) {
      const x = 90 + i * 196 + hash(i, 71) * 40, y = 122 + (i % 2) * 20, [cloth, stripe] = BLANKETS[i % 4];
      shape(pen, "rgba(40, 90, 60, 0.18)", () => polygon(pen, [x - 66, y + 6, x + 72, y + 6, x + 84, y + 22, x - 82, y + 22]));
      shape(pen, mix(cloth, "#dff0c8", 0.24), () => polygon(pen, [x - 64, y, x + 64, y, x + 78, y + 18, x - 78, y + 18]));
      for (let k = 0; k < 4; k++) shape(pen, mix(stripe, "#dff0c8", 0.24), () => polygon(pen, [x - 48 + k * 32, y, x - 38 + k * 32, y, x - 46 + k * 38, y + 18, x - 58 + k * 38, y + 18]));
      const air = { air: "#dff0c8", howMuchAir: 0.22 };
      People.draw(pen, People.make(830 + i, "street"), i % 3 ? "sit" : "breathe", x - 30, y + 10, i, { size: 0.66, ...air });
      People.draw(pen, People.make(850 + i, "yoga"), i % 2 ? "sit" : "talk", x + 32, y + 11, i + 2, { size: 0.66, flip: true, ...air });
    }
  }

  Art.addTheme("lawn", colors, () => ({
    clouds: kit.makeStrip(0, 180, 0.03, null, paintClouds),
    far: kit.makeStrip(-6, 290, 0.08, null, paintFar),                               // the next picture covers the rest of this one,
    middle: kit.makeStrip(176, 166, 0.2, null, paintLawn),                           // and this one, too. So they can be short, and that is fast
    near: kit.makeStrip(196, 200, 0.42, "#9ed277", paintClose)
  }), {}, {
    platform() {},                                                                   // the only platform here is the top of the mat cart, and the cart draws itself
    wall: drawBasket, bell: drawLawnBell
  });

  // A picnic basket on a cloth. Jump over it!
  function drawBasket(ctx, b) {
    const x = b.x + b.w / 2, floor = b.y + b.h - 30, tall = b.h - 30, w = b.w;
    kit.begin(ctx, x, floor);
    inked(ctx, () => polygon(ctx, [-w * 0.8, 3, -w * 0.62, -7, w * 0.62, -7, w * 0.8, 3]), "#e4572e", 3, PLUM);
    for (const k of [-0.42, 0, 0.42]) shape(ctx, CREAM, () => polygon(ctx, [w * k - 5, -5.5, w * k + 5, -5.5, w * k * 1.2 + 6, 1.5, w * k * 1.2 - 6, 1.5]));
    ctx.beginPath();
    ctx.arc(0, -tall * 0.62, w * 0.34, Math.PI, 0);                                  // the handle
    ctx.lineWidth = 9; ctx.strokeStyle = PLUM; ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = "#e0a35c"; ctx.stroke();
    inkedLine(ctx, -w * 0.16, -tall * 0.6, -w * 0.3, -tall * 1.16, 5, "#f0c987");     // bread
    inked(ctx, () => circle(ctx, w * 0.17, -tall * 0.74, 7.5), "#e2503f", 2.6, PLUM);  // an apple
    toy(ctx, () => roundBox(ctx, -w / 2, -tall * 0.66, w, tall * 0.66, 7), "#c98a4b", 3, PLUM, () => {
      for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) paintBox(ctx, -w / 2 + k * 11 + (row % 2) * 5.5, -tall * 0.6 + row * 9, 7, 4, "rgba(80, 35, 30, 0.3)");
      paintBox(ctx, -w / 2, -tall * 0.66, w, 4, "#f0b878");
    });
    ctx.restore();
  }

  // The bell of the lawn hangs between two mats that somebody rolled up and stood on end.
  function drawLawnBell(ctx, b, t) {
    const ring = Math.max(0, Math.min(1, Number(b.ring) || 0)), swing = Math.sin(t * 10) * 0.45 * ring + Math.sin(t * 1.4) * 0.02;
    kit.begin(ctx, b.x, b.y);
    for (const [x, color] of [[-54, "#e86a92"], [54, "#2fa79a"]]) {
      toy(ctx, () => roundBox(ctx, x - 11, -150, 22, 152, 8), color, 3, PLUM, () => { paintBox(ctx, x + 3, -150, 9, 154, "rgba(43, 18, 48, 0.2)"); for (const y of [-112, -44]) paintBox(ctx, x - 11, y, 22, 8, CREAM); });
      inked(ctx, () => oval(ctx, x, -149, 11, 5), lighter(color, 0.4), 2.6, PLUM);
    }
    toy(ctx, () => roundBox(ctx, -76, -168, 152, 16, 6), "#e0a35c", 3, PLUM, () => { paintBox(ctx, -76, -158, 152, 7, "rgba(43, 18, 48, 0.2)"); });
    ["#f2904e", SUN, "#e86a92", CREAM, "#2fa79a"].forEach((color, i) => {
      const x = -52 + i * 26, blow = Math.sin(t * 3 + i) * 3;
      inked(ctx, () => polygon(ctx, [x - 11, -152, x + 11, -152, x + blow, -132]), color, 2.4, PLUM);
    });
    ctx.save();
    ctx.translate(0, -150);
    ctx.rotate(swing);
    inkedLine(ctx, 0, 0, 0, 20, 3, "#8a5a2c");
    inked(ctx, () => circle(ctx, -swing * 24, 68, 7), "#b9772c", 3, PLUM);
    toy(ctx, () => { ctx.moveTo(-10, 18); ctx.bezierCurveTo(-26, 26, -20, 46, -32, 62); ctx.lineTo(32, 62); ctx.bezierCurveTo(20, 46, 26, 26, 10, 18); ctx.closePath(); }, "#f5bb3a", 3, PLUM, () => {
      paintBox(ctx, 8, 14, 30, 50, "rgba(160, 90, 20, 0.4)");
      kit.line(ctx, -14, 28, -20, 54, 4, "#fff0ac");
    });
    ctx.restore();
    if (ring > 0.02) {
      ctx.globalAlpha = ring;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fffbe0";
      for (const middle of [0, Math.PI]) { ctx.beginPath(); ctx.arc(0, -108, 56 + (t * 1.6 % 1) * 40, middle - 0.5, middle + 0.5); ctx.stroke(); }
    }
    ctx.restore();
  }


  // ==========================================================
  //  4. THE RUN
  //  The lawn is filling up. Everybody you pass gets a mat.
  // ==========================================================

  const THROW = 0.34, ROLL_OUT = 0.3;                                    // seconds a mat flies, and seconds it needs to roll open
  const READY_POSES = ["reachUp", "turnOut", "breathe", "reachUp", "foldDown", "sit"];

  const came = (world, ...ids) => ids.some(id => Carry.inVan(world, id));

  // A group of people who need a mat. comes: so many steps they still have to walk until they are here.
  GADGETS.lawnFolks = {
    layer: "back",
    update(world, g, h, dt) {
      if (g.comes) g.comes = calmMotion ? 0 : Math.max(0, g.comes - 230 * dt);
      if (!g.folks) g.folks = Array.from({ length: g.many || 2 }, (_, i) => ({ who: People.make(g.seed + i, "yoga"), dx: (i - ((g.many || 2) - 1) / 2) * 92, color: pick(ROLLS, g.seed + i, 8), pose: READY_POSES[(g.seed + i) % 6], since: -1 }));
      if (g.comes) return;
      const hand = came(world, "speaker", "bigSpeaker") ? LOUD_HAND : HAND;
      for (const one of g.folks) {
        const x = g.x + one.dx, far = Math.abs(h.x - x), cart = world.gadgets.some(c => c.kind === "matCart" && c.speed && Math.abs(c.x - x) < 90);
        if (one.since >= 0) { one.since += dt; if (one.since > THROW && !one.open) { one.open = true; Sound.play("join"); burst(world, x, g.y - 70, 6, ["#ffe27a", "#ffffff", one.color]); if (came(world, "shirts")) one.shirt = world.time + Carry.handTo(world, "shirts", x, g.y - 20, 0.42); } }
        else if (cart || (far < hand && Math.abs(h.y - g.y) < 260)) { Object.assign(one, { since: 0, fromX: h.x, fromY: h.y - 60 }); if (far > HAND) Carry.sendNote(world, x, g.y - 96); }
      }
    },
    draw(ctx, g, t) {
      for (const [i, one] of (g.folks || []).entries()) {
        if (one.gone) continue;                                          // this one walks along with you now
        const x = g.x + one.dx + (g.comes || 0), y = g.y - 2, open = Math.max(0, Math.min(1, (one.since - THROW) / ROLL_OUT)), done = open === 1;
        if (!onScreen(x, 70)) continue;
        if (open > 0) unrolled(ctx, x, y, open, one.color);
        const hop = done ? Math.abs(Math.sin(Math.min(1, (one.since - THROW - ROLL_OUT) * 1.6) * Math.PI)) * 16 : 0;
        const pose = g.comes ? "walk" : done ? one.pose : one.since >= 0 ? "cheer" : i % 2 ? "stand" : "wave", side = i % 2 === 1 || g.comes > 0, top = one.shirt < world.time ? matColor("you") : undefined, blend = done ? (one.since - THROW - ROLL_OUT) * 4 : 1;
        drawPerson(ctx, one.who, pose, x, y - 1 - hop, t + i * 1.7, { size: 0.98, flip: side, from: "cheer", blend, top });
        if (top && blend >= 1) chestX(ctx, one.who, pose, x, y - 1 - hop, t + i * 1.7, 0.98, side);
        if (one.since >= 0 && one.since < THROW) flyingRoll(ctx, one, x, y, one.since / THROW);
      }
    }
  };

  // The X on somebody's shirt. It moves along with the pose.
  function chestX(pen, who, pose, x, y, t, size, flip) {
    const look = typeof who === "object" ? who : lookOf(who) || {}, tall = size * (look.size || 1), { chest, hip } = People.jointsOf(pose, t);
    if (look.legs === "wheels") return;
    Carry.drawX(pen, x + (chest[0] * 0.7 + hip[0] * 0.3) * tall * (flip ? -1 : 1), y + (chest[1] * 0.7 + hip[1] * 0.3) * tall, 4.6 * tall, CREAM);
  }

  // Mats to give away: two people like theirs so much that they roll it up again and walk along with you. Later they stand in your row.
  // Snacks: the two small kids from the first basket run along, too.
  const JOIN = 2;
  let joined = [];
  GADGETS.lawnJoiners = {
    layer: "back",
    update(world, g, h, dt) {
      g.x = h.x;
      if (!g.team) joined = [];
      Carry.runBehind(world, g, h, dt);
      if (came(world, "mats") && joined.length < JOIN) findJoiner(world, g, h);
      if (came(world, "snacks") && !g.kids) findKids(world, g);
    },
    draw(ctx, g, t) {
      Carry.drawBehind(ctx, g, t, (one, tall, hop) => { if (one.mat) drawRoll(ctx, one.x - one.dir * 4, one.y - (36 + hop) * tall, 32 * tall, 6.5 * tall, one.mat); });
    }
  };
  const runner = (who, x, y, mat) => ({ who, mat, x, y, pose: "cheer", from: null, blend: 1, dir: 1 });

  function findJoiner(world, g, h) {
    for (const group of world.gadgets) {
      if (group.kind !== "lawnFolks" || !group.folks || group.folks.some(one => one.gone)) continue;
      const one = group.folks.find(one => one.who.legs !== "wheels" && one.since > THROW + ROLL_OUT + 0.7 && Math.abs(group.x + one.dx - h.x) < 300);
      if (!one || joined.length >= JOIN) continue;
      one.gone = true;
      g.team.push(runner(one.shirt ? inShirt(one.who, matColor("you")) : one.who, group.x + one.dx, group.y, one.color));
      joined.push({ who: one.who, color: one.color });
      Sound.play("pop");
    }
  }

  function findKids(world, g) {
    const { stops = [] } = world.gadgets.find(one => one.kind === "carrySnacks") || {}, stop = stops.find(stop => stop.taken && world.time - stop.taken > 0.8);
    if (!stop) return;
    g.kids = stop.kids;
    stop.kids = [];                                                      // they are not at the basket anymore
    g.team.unshift(...g.kids.map(kid => runner(kid.look, kid.x, kid.y)));  // right behind you, so you see them on a small screen, too
    Sound.play("pop");
  }

  // A pole on the lawn. The poster goes up, and two more people read it and come over.
  GADGETS.lawnPole = {
    layer: "back",
    update(world, g, h) {
      if (Carry.tapPole(world, g, h)) world.gadgets.push({ kind: "lawnFolks", x: g.x + 88, y: g.y, homeX: g.x + 88, homeY: g.y, clock: 0, many: 2, seed: 5900 + Math.round(g.x / 10), comes: 420 });
    },
    draw(ctx, g) {
      if (!onScreen(g.x, 60) || !came(world, "posters")) return;
      Carry.drawPole(ctx, g.x, g.y);
      if (g.up) Carry.drawTaped(ctx, g.x, g.y, g.lean, world.time - g.since);
    }
  };

  // Two people sit on a picnic blanket. Did the blankets come along? Then a heart waits over it. Did the big speaker come? Then they sit only until they hear you.
  GADGETS.lawnPicnic = {
    layer: "back",
    update(world, g, h) {
      const far = Math.abs(h.x - g.x);
      if (!g.pair) g.pair = [0, 1].map(i => People.make(5950 + Math.round(g.x / 50) * 2 + i, "yoga"));
      if (came(world, "bigSpeaker") && !g.up && far < LOUD_HAND + 40) { g.up = world.time; Sound.play("join"); for (const side of [-1, 1]) Carry.sendNote(world, g.x + side * 34, g.y - 90); }
      if (came(world, "warm") && !g.taken && far < 50 && Math.abs(h.y - g.y) < 170) { g.taken = true; Carry.giveHeart(world, g.x, g.y - 118); }
    },
    draw(ctx, g, t) {
      if (!g.pair || !onScreen(g.x, 110) || !came(world, "warm", "bigSpeaker")) return;
      Carry.drawBlanket(ctx, g.x, g.y - 1, 148, Carry.clothAt(g.x));
      g.pair.forEach((who, i) => drawPerson(ctx, who, !g.up ? "sit" : world.time - g.up < 1 ? "cheer" : "dance", g.x + (i * 2 - 1) * 34, g.y - 4, t + i * 0.3, { size: 0.98, flip: i > 0 }));
      if (came(world, "warm") && !g.taken) Carry.drawWaiting(ctx, g.x, g.y - 118, t);
    }
  };

  function flyingRoll(ctx, one, x, y, part) {
    ctx.save();
    ctx.translate(one.fromX + (x - one.fromX) * part, one.fromY + (y - 8 - one.fromY) * part - Math.sin(part * Math.PI) * 60);
    ctx.rotate(part * 5);
    drawRoll(ctx, 0, 0, 34, 8, one.color);
    ctx.restore();
  }

  function drawRoll(ctx, x, y, wide, r, color) {
    toy(ctx, () => roundBox(ctx, x - wide / 2, y - r, wide, r * 2, r * 0.7), color, 3, PLUM, () => { paintBox(ctx, x - wide / 2, y + r * 0.3, wide, r, "rgba(43, 18, 48, 0.22)"); paintBox(ctx, x + wide * 0.1, y - r, wide * 0.12, r * 2, CREAM); });
    inked(ctx, () => oval(ctx, x - wide / 2 + r * 0.4, y, r * 0.55, r), lighter(color, 0.4), 2.4, PLUM);
  }

  // A mat that rolls open from left to right.
  function unrolled(ctx, x, y, open, color) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 60, y - 30, 14 + 100 * open, 60);
    ctx.clip();
    People.mat(ctx, x, y, 1.1, color);
    ctx.restore();
    if (open < 1) inked(ctx, () => circle(ctx, x - 44 + 84 * open, y - 6 + open * 3, 8 - open * 4), lighter(color, 0.2), 2.6, PLUM);
  }

  // The front of the lawn: the stage, and the three who are setting up.
  GADGETS.lawnStage = {
    layer: "back",
    update(world, g) { g.party = world.won; },
    draw(ctx, g, t) {
      if (!onScreen(g.x, 340)) return;
      if (!g.picture) g.picture = kit.hiddenCanvas(620, 330, 1.5, pen => { pen.translate(310, 322); paintStage(pen); });
      ctx.drawImage(g.picture, g.x - 310, g.y - 322, 620, 330);
      const dance = g.party ? "cheer" : "";
      drawPerson(ctx, "margarita", dance || "wave", g.x, g.y - STAGE_UP + 4, t, { size: 1.05, flip: true });
      drawPerson(ctx, "vero", dance || "stand", g.x - 172, g.y - STAGE_UP + 4, t + 0.6, { size: 0.98, flip: true });
      inked(ctx, () => roundBox(ctx, g.x - 240, g.y - STAGE_UP - 44, 34, 46, 6), "#4b3f63", 3, PLUM);                 // the speaker comes everywhere
      for (const up of [-31, -12]) inked(ctx, () => circle(ctx, g.x - 223, g.y - STAGE_UP + up, up < -20 ? 6 : 9), "#fbd36b", 2.4, PLUM);
    }
  };

  // Two little mats at the very front, for kids. Vanessa rolls them out.
  GADGETS.lawnSmallMats = {
    layer: "back",
    update() {},
    draw(ctx, g, t) {
      if (!onScreen(g.x, 160)) return;
      People.mat(ctx, g.x - 66, g.y, 0.62, "#f2b134");
      People.mat(ctx, g.x + 50, g.y, 0.62, "#7a5bb0");
      drawPerson(ctx, "vanessa", world.won ? "cheer" : "stand", g.x - 8, g.y - 2, t + 1.1, { size: 0.98, flip: true });
    }
  };

  // Doña Meche found the best spot already. Of course she did.
  GADGETS.lawnMeche = {
    layer: "back",
    update() {},
    draw(ctx, g, t) {
      if (!onScreen(g.x, 90)) return;
      People.mat(ctx, g.x, g.y - 2, 1.1, matColor("meche"));
      drawPerson(ctx, "meche", Math.abs(hero.x - g.x) < 260 || world.won ? "wave" : "stand", g.x, g.y - 3, t, { size: 1, flip: hero.x < g.x });
    }
  };

  const RUN = {
    id: "lawnRun", world: "Studio Story", extra: true, lamp: "lawn", seed: 5700, name: "The Big Lawn", year: "August 16, 2025", theme: "lawn", music: "parks",
    talk: [["start", "So many people! Who needs a mat?"]],
    crowd: { style: "yoga", poses: ["wave", "stand", "talk"], group: 2, hush: 0, spark: 0.75, party: false },
    friends: false,

    build(t) {
      let seed = 5700;
      const people = (at, many) => t.gadget("lawnFolks", at, 0, { many, seed: seed += 7 });
      t.taken = [[-1e6, 1e6]];                                             // everybody on this lawn stands in this list, so nobody else gets a place

      // the first friends, all easy
      t.flat(1000);                                                        // the van stands here (see THINGS)
      t.gadget("matCart", 470);
      people(760, 2);
      t.hill(420, 46);
      t.flat(940);
      people(150, 3);
      t.wall(440, 60, 44);                                                 // the first picnic basket, all alone
      people(690, 2);

      // down into the shade, and up again
      t.dip(460, 54);
      t.flat(1120);
      people(160, 2);
      t.wall(430, 60, 44);
      people(660, 3);
      t.wall(920, 60, 44);
      t.hill(560, 88);

      // a long flat piece for the cart
      t.flat(1500);
      t.gadget("matCart", 160);
      people(420, 3);
      people(760, 2);
      people(1080, 3);
      t.wall(1330, 60, 44);

      // two baskets, one after the other
      t.hill(480, 60);
      t.flat(1180);
      people(130, 2);
      t.wall(360, 60, 44);
      t.wall(620, 66, 52);
      people(880, 3);
      t.dip(420, 44);

      // the front of the lawn: here everybody knows Doña Meche
      t.flat(2420);
      people(150, 3);
      t.wall(420, 60, 44);
      people(660, 2);
      t.gadget("lawnMeche", 900);
      people(1120, 3);
      t.gadget("lawnSmallMats", 1400);
      t.gadget("lawnStage", 1790);
      t.goal(1930);
    }
  };
  addLevel(RUN);

  // Where the van is, and what it brings to the lawn.
  const THINGS = [
    ["carryVan", 215], ["lawnPole", 850, { lean: -0.08 }], ["lawnPole", 2212, { lean: 0.07 }], ["lawnPole", 7500, { lean: -0.05 }],
    ["lawnPicnic", 1760], ["lawnPicnic", 3655], ["lawnPicnic", 5113], ["lawnPicnic", 8880], ["carrySnacks", 0, { at: [3150, 8440] }], ["lawnJoiners", 0], ["carryHands", 0]
  ];


  // ==========================================================
  //  5. THE CROWD
  //  Hundreds of people would be too slow to draw one by one.
  //  So nine of them are painted next to each other on a strip,
  //  once for every pose, and the strip is stamped row after row.
  //  Only the people close to you really move.
  // ==========================================================

  const NINE = 9, CELL_TALL = 156, CELL_FOOT = 134;                        // nine people on one strip, and where their feet are
  const LOOKS = ["stand", "reachUp", "turnOut", "foldDown", "breathe", "cheer"];
  const FAR_AIR = "#cfe8b8";

  const sharpNow = () => view.scale * Math.min(2, devicePixelRatio || 1);                          // so many dots of the glass for one step

  // far: the small, pale strip for the rows in the back.
  // top: everybody wears a shirt in this color.
  function crowdStrip(room, pose, far, top = "") {
    const size = Math.min(far ? 0.6 : 1.3, (far ? 700 : top ? 1600 : 2200) / (NINE * SPACE * sharpNow()));      // never bigger than a phone can keep
    return room.strip("lawn " + pose + (far ? " far" : "") + top, NINE * SPACE * size, CELL_TALL * size, pen => {
      const air = far ? { air: FAR_AIR, howMuchAir: 0.2 } : {};
      pen.scale(size, size);
      pen.lineJoin = pen.lineCap = "round";
      for (let i = 0; i < NINE; i++) {
        const x = (i + 0.5) * SPACE;
        People.mat(pen, x, CELL_FOOT, 1.1, pick(ROLLS, i, 91), air.air, air.howMuchAir);
        const who = People.make(760 + i, "yoga", i === 6 ? "wheels" : undefined), now = pose === "cheer" ? 0.25 : 0;
        People.draw(pen, inShirt(who, top), pose, x, CELL_FOOT - 2, now, { size: 0.98, flip: i % 3 === 1, ...air });
        if (top) chestX(pen, who, pose, x, CELL_FOOT - 2, now, 0.98, i % 3 === 1);
      }
    });
  }

  // Stamps people from a strip, starting with cell first. x is the middle of the first person.
  function stamp(brush, strip, first, many, x, y, size, squash = 1) {
    const cell = strip.width / NINE, wide = SPACE * size, tall = CELL_TALL * size * squash;
    let now = ((first % NINE) + NINE) % NINE;
    for (let left = many; left > 0; now = 0) {
      const run = Math.min(left, NINE - now);
      brush.drawImage(strip, now * cell, 0, run * cell, strip.height, x - wide / 2, y - CELL_FOOT * size * squash, run * wide, tall);
      x += run * wide;
      left -= run;
    }
  }

  // One row. In the middle of a row there may be real people. Then gap says where the painted ones begin: so many mats to the left, and to the right.
  // hole: here two painted people are missing on each side, because somebody real sits there. more.top: the shirts.
  function drawRow(brush, room, row, pose, since, gap, { top, hole } = {}) {
    const { x, y, size, half, seed } = row, { left, right, bottom } = room.box;
    if (y - 110 * size > bottom || size <= 0.02) return;
    const strip = crowdStrip(room, pose, size < 0.5, top), hop = calmMotion ? 0 : jumpUp(since) * 12 * size, squash = calmMotion ? 1 : 1 - 0.14 * landing(since);
    const wide = SPACE * size, start = half ? 0.5 : 0, most = Math.ceil((Math.max(x - left, right - x)) / wide + 0.5);
    if (hole) {
      const put = (first, many) => many > 0 && stamp(brush, strip, seed + first + 90, many, x + first * wide, y - hop, size, squash), outside = most - hole - 1;
      put(1 - hole, hole * 2 - 1);
      put(hole + 2, outside);
      return put(-most, outside);
    }
    if (!gap) return stamp(brush, strip, seed, most * 2 + 1, x - (most - start) * wide, y - hop, size, squash);
    const [onLeft, onRight] = gap.map(from => Math.max(0, Math.ceil(most - from + 1)));
    stamp(brush, strip, seed + 4, onLeft, x - (gap[0] + onLeft - 1) * wide, y - hop, size, squash);
    stamp(brush, strip, seed, onRight, x + gap[1] * wide, y - hop, size, squash);
  }
  const jumpUp = since => since < 0 || since > 0.3 ? 0 : Math.sin(since / 0.3 * Math.PI);          // a small hop into the new move
  const landing = since => since < 0.26 || since > 0.46 ? 0 : Math.sin((since - 0.26) / 0.2 * Math.PI);

  // Somebody close to you, on a mat. With more.room it is a picture of them, without it they are really alive.
  // Every living person costs time, so only you and the ones right next to you are.
  function drawSoul(brush, one, pose, x, y, size, t, more = {}) {
    if (!more.bare) People.mat(brush, x, y, 1.1 * size, one.color || matColor(one.who));
    const hop = calmMotion ? 0 : jumpUp(more.since === undefined ? 9 : more.since) * 12 * size;
    brush.save();
    brush.translate(x, y - 2 * size - hop);
    if (more.lean) brush.rotate(more.lean);
    if (more.room) drawSoulPicture(brush, more.room, one, pose, size, more.flip, t, more.top);
    else paintSoul(brush, one, pose, size, more.flip, t, more.top);
    brush.restore();
  }

  // When a founder is the player she can not stand here, too: then spare comes.
  function paintSoul(brush, one, pose, size, flip, t, top) {
    const how = { size: size * 0.98 * (one.who === "you" ? yourSize() : 1), flip, top, holds: pose === "carryMat" ? "mat" : undefined };
    if (!drawPerson(brush, one.who, pose, 0, 0, t, how)) drawPerson(brush, one.spare, pose, 0, 0, t, how);
    if (top) chestX(brush, one.who, pose, 0, 0, t, size * 0.98, flip);
  }

  // One person in one pose, painted once. The picture breathes a little, so nobody looks frozen.
  const FRAME = { wide: 144, tall: 150, foot: 138 };
  function drawSoulPicture(brush, room, one, pose, size, flip, t, top) {
    const near = size > 1.25 ? 1.6 : size > 0.6 ? 1.2 : 0.6, big = Math.min(near, near * 420 / (FRAME.wide * sharpNow()));
    const picture = room.strip(["lawn", one.name || one.who, pose, flip ? "left" : "right", near, top].join(" "), FRAME.wide * big, FRAME.tall * big, pen => {
      pen.lineJoin = pen.lineCap = "round";
      pen.translate(FRAME.wide / 2 * big, FRAME.foot * big);
      paintSoul(pen, one, pose, big, flip, 0.3, top);
    });
    const breath = 1 + Math.sin(t * 2.6) * 0.012;
    brush.drawImage(picture, -FRAME.wide / 2 * size, -FRAME.foot * size * breath, FRAME.wide * size, FRAME.tall * size * breath);
  }


  // ---------- the lawn seen from behind you ----------

  const SKY_TOP = "#58aee4";
  function paintMorning(pen, box, ground) {
    const sky = pen.createLinearGradient(0, box.top, 0, ground);
    [SKY_TOP, "#93d0f0", "#d3ecef", "#fff0cf"].forEach((color, i) => sky.addColorStop(i / 3, color));
    pen.fillStyle = sky;
    pen.fillRect(box.left, box.top, box.wide, ground - box.top + 4);
    const sunX = box.left + box.wide * 0.13, sunY = ground - Math.min(250, (ground - box.top) * 0.66), light = pen.createRadialGradient(sunX, sunY, 8, sunX, sunY, 210);
    light.addColorStop(0, "rgba(255, 246, 200, 0.95)");
    light.addColorStop(1, "rgba(255, 246, 200, 0)");
    pen.fillStyle = light;
    pen.fillRect(box.left, box.top, box.wide, ground - box.top);
    shape(pen, "#fffbe6", () => circle(pen, sunX, sunY, 34));
    const tall = ground - box.top;
    paintCloud(pen, box.left + box.wide * 0.68, box.top + tall * 0.44, 15);
    paintCloud(pen, box.left + box.wide * 0.34, box.top + tall * 0.33, 11);
    paintCloud(pen, box.left + box.wide * 0.94, box.top + tall * 0.27, 13);
    paintSkyline(pen, box.wide, ground - 6, Math.min(265, tall * 0.62), false);
    paintTrees(pen, box.wide + 60, ground, box.upright ? 24 : 21, false);
    paintBox(pen, box.left, ground - 2, box.wide, box.bottom - ground + 2, GRASS[1]);
  }

  // One small mower band of grass for every row, with morning light from the left.
  function drawBand(brush, room, from, to, dark, light) {
    const { left, wide, bottom } = room.box, top = Math.max(room.my.ground, from), end = Math.min(bottom, to);
    if (end <= top) return;
    paintBox(brush, left, top, wide, end - top + 1, GRASS[dark ? 0 : 1]);
    if (light > 0.01) { brush.globalAlpha = light; paintBox(brush, left, top, wide, end - top + 1, "#fff6b8"); brush.globalAlpha = 1; }
  }

  const stageStrip = room => room.strip("lawn stage", 620, 330, pen => { pen.lineJoin = pen.lineCap = "round"; pen.translate(310, 322); paintStage(pen); });
  function drawStage(brush, room, x, y, size) { brush.drawImage(stageStrip(room), x - 310 * size, y - 322 * size, 620 * size, 330 * size); }


  // ==========================================================
  //  6. THE WAVE
  //  Row 0 is yours. Row -1 is in front of you, and row 1 is
  //  behind you. The wave comes from the front. Behind you
  //  nobody can see it, so they get it from you.
  // ==========================================================

  const smooth = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };

  function startLawn() {
    const extra = News.newFaces("lawn").slice(0, 3), leading = heroNow().id !== "margarita";         // are you Margarita yourself? Then Vero leads, and somebody else has her mat
    const van = {}, beside = [{ who: "mate2", color: "#ef8a3a" }, { who: "mate1", color: "#7a5bb0" }, null, { who: "meche" }, { who: "mate3", color: "#4c86c6" }];
    for (const { id } of CARRY) van[id] = Carry.isPacked(id);
    if (van.mats) [1, 5].forEach((at, i) => beside.splice(at, 0, { ...(joined[i] || { who: People.make(5707 + i, "yoga"), color: ROLLS[i * 3] }), name: "joined" + i + (joined[i] ? joined[i].who.number : ""), walks: i }));
    return {
      van, beside, top: van.shirts ? matColor("you") : "", dressed: false, beatAt: -9, sound: van.bigSpeaker ? "bigSpeaker" : van.speaker ? "speaker" : "",
      wave: -1, pace: WAVE.row[0], slow: false, kind: false, ahead: ROWS_AHEAD, aheadBefore: ROWS_AHEAD, shot: 0, shotBefore: 0, shotAt: -9, ground: 290,
      begins: 1e9, mine: null, myMove: "", passed: null, home: null, tangles: 0, tangledAt: -9, hatSide: -1, ding: -1, said: false, photoAt: null, up: 0.35,
      front: [{ who: leading ? "vero" : People.make(741, "yoga"), name: leading ? "" : "front", spare: People.make(741, "yoga"), color: "#f2b134" }, { who: "vanessa", spare: People.make(742, "yoga"), color: "#d9567a" }],
      behind: [{ who: "mate4", color: "#17b890" }, { who: "mate5", color: "#e4572e" }],
      extra: extra.map((who, i) => ({ who, name: "guest" + i, color: pick(ROLLS, i, 12) })),
      leader: { who: "margarita", spare: "vero" },
      toPaint: LOOKS.flatMap(pose => [[pose, false], [pose, true], ...(van.shirts ? [[pose, false, matColor("you")], [pose, true, matColor("you")]] : [])])
    };
  }

  // Where a row is in the picture, and how big its people are.
  function rowAt(room, k) {
    const { my, box } = room, zoom = box.upright ? box.tall / 1074 : box.tall / 540, list = box.upright ? SHOTS.upright : SHOTS.sideways;
    const from = list[my.shotBefore], to = list[my.shot], part = smooth((room.time - my.shotAt) / (calmMotion ? 0.01 : 1.3)), between = name => from[name] + (to[name] - from[name]) * part;
    const far = between("far"), away = Math.max(0.35, far - k), size = between("you") * far / away;
    return { x: box.middle, y: box.bottom - (box.upright ? 713 : 410) * zoom + between("high") * zoom * size, size: size * zoom, half: Math.abs(k) % 2 === 1, seed: Math.floor(hash(k + 20, 5) * NINE) };
  }
  const aheadNow = room => room.my.aheadBefore + (room.my.ahead - room.my.aheadBefore) * smooth((room.time - room.my.shotAt) / 0.9);

  function lookFrom(room, shot, ahead) {
    Object.assign(room.my, { shotBefore: room.my.shot, shot, shotAt: room.time, aheadBefore: room.my.ahead, ahead });
  }

  // ---------- one wave, from the stage to the last row ----------

  const comesAt = (my, k) => my.begins + (k + my.ahead + 1) * my.pace;                               // when the wave is at row k
  const homeAt = (my, k) => my.home + (WAVE.behind - k) * 0.09;                                      // and when it comes back as a cheer

  // After one tangle the next wave is slower. After two, your friend beside you goes first, and your moment is longer.
  function beginWave(room, number) {
    const { my } = room, slow = my.tangles > 0, kind = my.tangles > 1;
    Object.assign(my, { slow, kind, pace: WAVE.row[number] * (slow ? WAVE.slower : 1), wave: number, move: WAVES[number].move, begins: room.time + WAVE.ready[number], mine: null, myMove: "", passed: null, home: null, ding: -1, boomed: 0, said: false, helped: false });
    if (number) lookFrom(room, number, ROWS_AHEAD + number + (my.van.posters ? POSTER_ROWS : 0));
    else if (my.van.posters) room.later(0.9, () => lookFrom(room, 0, ROWS_AHEAD + POSTER_ROWS));                    // they saw the posters. Here they come!
  }

  // Shirts: your friends wear yours already. Whoever gets the wave from you puts one on, and keeps it on.
  function shirtOf(room, k) {
    const { my } = room;
    return my.top && (k === 0 || (k > 0 && (my.dressed || (my.passed !== null && room.time >= my.passed + k * WAVE.run)))) ? my.top : undefined;
  }

  // With a speaker you hear every row, the ones behind you, too.
  function boom(room) {
    if (!room.my.sound) return;
    room.my.beatAt = room.time;
    Sound.play("thump");
  }

  // What a row does right now, and since when. next: somebody right beside you.
  function doing(room, k, next) {
    const { my } = room, now = room.time;
    if (my.home !== null && now >= homeAt(my, k)) { const since = now - homeAt(my, k); return since < 1 ? { pose: "cheer", since } : { pose: "stand", since: since - 1 }; }
    let at = k > 0 ? my.passed === null ? 1e9 : my.passed + k * WAVE.run : comesAt(my, k) - (next && my.kind ? 0.45 : 0);
    if (k === 0 && !next) at = my.mine === null ? 1e9 : my.mine;
    if (now < at) return { pose: "stand", since: 9 };
    return { pose: k > 0 || (k === 0 && !next) ? my.myMove : my.move, since: now - at };
  }

  const opens = my => comesAt(my, 0) - (my.kind ? WAVE.kind : WAVE.early);                           // your moment starts
  const closes = my => comesAt(my, 0) + (my.kind ? WAVE.kind : WAVE.late);                           // and ends
  // Before the wave is at the row in front of you, a touch is only warming up. A little later it is too early: you could not wait!
  const warmingUp = (my, now) => now < Math.min(comesAt(my, -1), opens(my));

  // In time every touch is right: you do the move of the wave, and the rows behind you get it from you.
  // In a tangle everybody sees the move you really did.
  function passOn(room, move) {
    const { my } = room, now = room.time, inTime = now >= opens(my) && now <= closes(my);
    Object.assign(my, { mine: now, myMove: inTime ? my.move : move });
    room.moved(my.myMove);
    if (!inTime) { tangle(room); my.passed = Math.max(now, comesAt(my, 0)) + 0.6; return; }
    my.passed = now;
    Sound.play("join");
    if (!my.helped) room.say("¡Eso! You passed it on.");
  }

  // Oops! Arms bump, a hat flies, and the people behind you giggle. Nothing is lost.
  function tangle(room) {
    const { my } = room;
    if (my.helped) return;
    my.helped = true;
    my.tangles++;
    my.tangledAt = room.time;
    my.hatSide *= -1;
    Sound.play("boing");
    room.say("Oops, a tangle! Watch the row in front.");
  }

  // Every row has its own note, so you can hear the wave come closer.
  const ding = pitch => Sound.note("bell", pitch % 5, 0.35);

  addHand("lawnLink", {
    quietIsRight: true,                                                    // the wave ends by itself, so nobody has to be helped

    move(room, beat, name) {
      const { my } = room;
      if (!name || my.mine !== null) return;
      if (warmingUp(my, room.time)) return room.moved(name);               // that is always fine
      passOn(room, name);
    },

    step(room) {
      const { my } = room, now = room.time, here = comesAt(my, 0);
      const rows = Math.floor((now - my.begins) / my.pace);
      if (now >= my.begins && rows > my.ding && rows <= my.ahead) { my.ding = rows; ding(rows); boom(room); }
      if (my.mine === null && now > closes(my)) tangle(room);
      if (my.mine === null && now > here + 1.7) passOn(room, my.move);     // your friends help, and you do it with them
      if (my.passed === null) return;
      const last = my.passed + WAVE.behind * WAVE.run, behind = Math.min(WAVE.behind, Math.floor((now - my.passed) / WAVE.run));
      if (behind > (my.boomed || 0)) { my.boomed = behind; boom(room); }
      if (now > last) my.dressed = true;
      if (now > last && !my.said) { my.said = true; if (WAVES[my.wave].last) room.say(WAVES[my.wave].last); }
      if (now > last + 0.4 && my.home === null) { my.home = now; Sound.play("cheer"); }
      if (my.home !== null && now > homeAt(my, -my.ahead - 1) + WAVE.rest) room.done();
    },

    // for the test tools: wait for the wave, then do the move
    play(room) {
      const { my } = room, wait = comesAt(my, 0) - room.time;
      if (my.mine !== null) return [["wait", 0.5]];
      if (wait > 0.3) return [["wait", Math.min(wait - 0.05, 1)]];
      return [{ reachUp: ["tap", room.box.middle, room.box.bottom - 160], turnOut: ["flick", "right"], foldDown: ["pull"] }[my.move]];
    }
  });

  // ---------- drawing it ----------

  // A row lights up when the wave comes through.
  function bandLight(room, k) {
    const { my } = room, { pose, since } = doing(room, k, k === 0 && my.mine === null);
    if (pose === "stand" || my.home !== null) return 0;
    return 0.16 + 0.5 * Math.max(0, 1 - since * 1.6);
  }

  function drawLawn(brush, room, t) {
    paintAhead(room);
    const { my, box } = room, ahead = aheadNow(room), whole = my.shot === ALL, stage = rowAt(room, -ahead - 1.5);
    my.ground = stage.y - (box.upright ? 18 : 12);
    const breathing = room.beat.hand === "breathe" ? roomBreath(room) : 0;
    room.painted(brush, "lawn morning", (pen, b) => paintMorning(pen, b, b.bottom - (b.upright ? 545 : 292) * (b.upright ? b.tall / 1074 : b.tall / 540)));
    paintBox(brush, box.left, my.ground, box.wide, box.bottom - my.ground, GRASS[1]);
    for (let k = -Math.ceil(ahead); k <= WAVE.behind; k++) drawBand(brush, room, rowAt(room, k - 0.62).y, rowAt(room, k + 0.38).y, k % 2 === 0, !whole ? bandLight(room, k) : room.beat.hand === "breathe" ? breathing * 0.24 : wholeLawn(room, k).light);
    drawStage(brush, room, box.middle, stage.y, stage.size);
    const lead = my.home !== null && t > homeAt(my, -my.ahead - 1) ? "cheer" : whole ? room.beat.hand === "breathe" ? "breathe" : "wave" : t >= my.begins ? my.move : "stand";
    drawSoul(brush, my.leader, lead, box.middle, stage.y - (STAGE_UP - 4) * stage.size, stage.size * 1.12, t, { bare: true, room });
    drawBesideStage(brush, room, stage, t);
    for (let k = -Math.ceil(ahead); k <= WAVE.behind; k++) drawPeople(brush, room, k, t, ahead);
    drawHat(brush, room, t);
    drawHelp(brush, room, t);
    if (room.beat.hand === "breathe") drawBreath(brush, room, breathing);
  }

  // Every strip is painted only once. We do that early, one strip in each picture, while you wait for the first wave. So nothing stutters later.
  function paintAhead(room) {
    const next = room.my.toPaint.shift();
    if (next) crowdStrip(room, ...next);
  }

  // ---------- what came in the van ----------

  const sinceBeat = room => Math.min(1, (room.time - room.my.beatAt) / 0.5);

  // One speaker. It jumps a little with every row, and rings come out of it.
  function drawSpeaker(brush, room, id, x, y, size, t) {
    const part = sinceBeat(room), hop = calmMotion ? 0 : Math.sin(part * Math.PI) * 9 * size;
    if (part < 1) Carry.drawWaves(brush, x, y - 40 * size, 0, 1.2 * size, part * 2);
    Carry.draw(brush, id, x, y - hop, size, t);
  }

  // The big speakers and the poles with posters stand to the left and to the right of the stage.
  function drawBesideStage(brush, room, { y, size }, t) {
    const { van } = room.my, { middle } = room.box;
    for (const side of [-1, 1]) {
      if (van.posters) {
        kit.begin(brush, middle + side * 446 * size, y + 4 * size);
        brush.scale(size * 1.7, size * 1.7);
        Carry.drawPole(brush, 0, 0);
        if (calmMotion || room.time > 0.5) Carry.drawTaped(brush, 0, 0, side * 0.08, calmMotion ? 9 : room.time - 0.5);
        brush.restore();
      }
      if (van.bigSpeaker) drawSpeaker(brush, room, "bigSpeaker", middle + side * 352 * size, y + 8 * size, size * 2.6, t);
    }
  }

  // Beside your mat: the small speaker, the snacks and the blankets. There is room between two mats.
  // On a phone that lies on its side the row behind you is closer, so there they stand one mat farther away.
  function drawMyThings(brush, room, row, t) {
    const { van } = room.my, corners = room.box.upright ? [-56, 56, -168] : [-150, 150, van.mats ? 236 : 280];
    [["speaker", van.speaker && !van.bigSpeaker], ["snacks", van.snacks], ["warm", van.warm]].filter(one => one[1]).forEach(([id], i) => {
      const x = row.x + corners[i] * row.size, y = row.y + 9 * row.size, size = row.size * 0.8;
      if (id === "speaker") drawSpeaker(brush, room, id, x, y, size, t); else Carry.draw(brush, id, x, y, size * 0.86, t);
    });
  }

  // Two people at each side sit on a blanket. When they feel the big speaker, they get up and join. With only the blankets they stay, and it is cozy there.
  const SIDES = -2, GET_UP = 2.4;                                          // the row they are in, and when they get up
  function sideSpot(room) {                                                // so many mats from the middle
    const { box } = room, { you, far } = (box.upright ? SHOTS.upright : SHOTS.sideways)[0], size = you * far / (far - SIDES) * (box.upright ? box.tall / 1074 : box.tall / 540);
    return Math.max(2, Math.round(box.wide / 2 / (SPACE * size) - 1.6));
  }
  function drawSides(brush, room, row, pose, since, t) {
    const from = sideSpot(room), wide = SPACE * row.size;
    for (const side of [-1, 1]) {
      const x = row.x + side * (from + 0.5) * wide;
      Carry.drawBlanket(brush, x, row.y + 2 * row.size, wide * 1.9, Carry.clothAt(side > 0 ? 40 : 80));
      for (const i of [0, 1]) {
        const upAt = GET_UP + i * 0.3 + (side > 0 ? 0.15 : 0), age = room.time - upAt, up = room.my.van.bigSpeaker && (age > 0 || room.my.shot > 0);
        drawSoul(brush, { who: People.make(5970 + i + side, "yoga"), name: "side" + i + side }, !up ? "sit" : age < 0.9 && !room.my.shot ? "cheer" : pose, x + (i - 0.5) * wide * 0.86, row.y, row.size, t + i, { bare: true, since: up && age < 0.9 ? age : since, flip: i > 0, room });
      }
    }
  }

  // The breath is one big ring on the grass. It grows out from you until everybody is inside.
  function drawBreath(brush, room, full) {
    const you = rowAt(room, 0), tall = (0.2 + smooth(full) * 0.72) * (you.y - room.my.ground);
    brush.beginPath();
    brush.ellipse(you.x, you.y, tall * 2.3, tall, 0, 0, TAU);
    for (const [color, width] of [["rgba(43, 27, 51, 0.3)", 12], ["#fff4e1", 6]]) { brush.lineWidth = width; brush.strokeStyle = color; brush.stroke(); }
  }

  function drawPeople(brush, room, k, t, ahead) {
    const { my } = room, row = rowAt(room, k), arriving = k < -ahead + 0.99 && my.ahead > my.aheadBefore ? smooth((room.time - my.shotAt) / 0.6) : 1;
    if (row.y - 115 * row.size > room.box.bottom) return;
    let { pose, since } = doing(room, k, k === 0);
    if (my.shot === ALL) ({ pose, since } = wholeLawn(room, k));
    row.size *= arriving;
    const guests = my.extra.length, mine = my.van.mats ? 3.5 : 3, sides = k === SIDES && (my.van.bigSpeaker || my.van.warm), top = shirtOf(room, k), gap = { "-1": [1.5, 1.5], 0: [mine, mine], 1: [guests > 1 ? 2.5 : 1.5, 1.5 + (guests > 0) + (guests > 2)] }[k];
    drawRow(brush, room, row, pose, since, gap, { top, hole: sides ? sideSpot(room) : 0 });
    if (sides) drawSides(brush, room, row, pose, since, t);
    const wide = SPACE * row.size, silly = room.time - my.tangledAt, giggle = k > 0 && silly < 1.6 && !calmMotion ? Math.sin(silly * 16) * 0.05 * (1 - silly / 1.6) : 0;
    const put = (one, i, more) => drawSoul(brush, one, pose, row.x + i * wide, row.y, row.size, t + i * 1.3, { since, lean: giggle, flip: i > 0, top, ...more });
    if (k === -1) my.front.forEach((one, i) => put(one, i - 0.5, { room }));
    if (k === 1) [...my.behind, ...my.extra].forEach((one, i) => put(one, [-0.5, 0.5, 1.5, -1.5, 2.5][i], { room }));
    if (k === 0) drawMyRow(brush, room, row, pose, since, t, top);
  }

  // When you see the whole lawn, everybody breathes. Then one last wave goes to the last row all by itself, and comes home as a cheer.
  function wholeLawn(room, k) {
    const { ahead } = room.my;
    if (room.beat.hand === "breathe") return { pose: "breathe", since: room.beatTime - (k + ahead) * 0.03 };
    return lastWave(room.beatTime, k + ahead + 1, WAVE.behind - k);
  }

  // rows: how many rows are in front of this one, and behind it.
  function lastWave(now, inFront, behind) {
    const there = now - 0.7 - inFront * 0.17, home = now - 3.9 - behind * 0.13, light = since => 0.12 + 0.4 * Math.max(0, 1 - since * 1.4);
    if (home >= 0) return { pose: "cheer", since: home % 1.1, light: light(home) };                  // jumping for joy, again and again
    return there >= 0 && there < 1.1 ? { pose: "reachUp", since: there, light: light(there) } : { pose: "stand", since: 9, light: 0 };
  }

  // The two who came along for the mats walk in and roll their mat out next to you. Your friends move together a little, so there is room for them.
  const WALK_IN = 1.5, TOGETHER = 0.83;
  function drawMyRow(brush, room, row, pose, since, t, top) {
    const { my } = room, you = (my.beside.length - 1) / 2, together = my.van.mats ? 1 - (1 - TOGETHER) * (calmMotion || my.shot ? 1 : smooth(room.time / WALK_IN)) : 1, wide = SPACE * row.size * together, silly = t - my.tangledAt, bump = silly < 0.7 && !calmMotion ? Math.sin(silly / 0.7 * Math.PI) * 0.16 : 0;
    my.beside.forEach((one, i) => {
      if (!one) return;
      const near = Math.abs(i - you) === 1, other = near && my.shot !== ALL ? doing(room, 0, true) : { pose, since }, x = row.x + (i - you) * wide;
      const left = one.walks === undefined || calmMotion || my.shot ? 0 : Math.max(0, 1 - (room.time - 0.3 - one.walks * 0.5) / WALK_IN);
      if (left > 0) return drawSoul(brush, one, "carryMat", x + Math.sign(i - you) * left * room.box.wide * 0.5, row.y - Math.abs(Math.sin(t * 9 + i)) * 4 * row.size, row.size, t, { bare: true, flip: i > you, top });
      drawSoul(brush, one, other.pose, x, row.y, row.size, t + i, { since: other.since, flip: i > you, lean: near ? bump * (i < you ? 1 : -1) : 0, room: near && my.shot !== ALL ? null : room, top });
    });
    drawMyLight(brush, room, row);
    drawMyThings(brush, room, row, t);
    let mine = my.shot === ALL ? { pose, since } : doing(room, 0, false);
    if (my.mine === null && my.shot !== ALL && room.you.pose !== "stand" && t - room.you.since < 0.7) mine = { pose: room.you.pose, since: t - room.you.since };      // warming up
    if (my.van.snacks) drawSmallOnes(brush, room, row, wide, mine, t, top);
    drawSoul(brush, { who: "you", spare: "mate5" }, mine.pose, row.x, row.y, row.size, t, { since: mine.since, lean: bump * 0.5 * my.hatSide });
    if (!isXochi()) drawXochi(brush, room, row, t);
    if (silly < 0.5) drawBump(brush, row, silly / 0.5);
  }

  // The two small kids came for the snacks. They stand on small mats between the grown-ups, look at nobody but you, and do whatever you do.
  const SMALL_ONES = [3141, 3148].map((number, i) => ({ name: "small" + i, color: ["#f2b134", "#7a5bb0"][i], who: { ...People.make(number, "street"), size: 0.62, head: 1.28 } }));
  function drawSmallOnes(brush, room, row, wide, { pose, since }, t, top) {
    SMALL_ONES.forEach((one, i) => {
      const side = i ? 1 : -1, x = row.x + side * 1.5 * wide, y = row.y + 9 * row.size;
      People.mat(brush, x, y, 0.62 * row.size, one.color);
      drawSoul(brush, one, pose, x, y, row.size, t + i, { bare: true, since: since - 0.12, flip: i > 0, room, top });
    });
  }

  // The sun shines on your mat, so you always find yourself, even when the lawn is full.
  function drawMyLight(brush, room, row) {
    const light = room.strip("lawn light", 260, 80, pen => {
      pen.translate(130, 40);
      pen.scale(1, 0.29);
      const sun = pen.createRadialGradient(0, 0, 10, 0, 0, 128);
      [[0, "rgba(255, 252, 214, 1)"], [0.5, "rgba(255, 246, 168, 0.95)"], [0.72, "rgba(255, 240, 140, 0.6)"], [1, "rgba(255, 240, 140, 0)"]].forEach(stop => sun.addColorStop(...stop));
      pen.fillStyle = sun;
      pen.fillRect(-130, -138, 260, 276);
    });
    brush.drawImage(light, row.x - 112 * row.size, row.y - 34 * row.size, 224 * row.size, 69 * row.size);
  }

  // Xochi floats beside your shoulder, over the grass. There is room between two mats, and she never covers a face there.
  const XOCHI = { x: 56, y: 60, size: 0.3 };
  function drawXochi(brush, room, row, t) {
    drawSoul(brush, { who: "xochi" }, "stand", row.x + XOCHI.x * row.size, row.y - (XOCHI.y + Math.sin(t * 3) * 3) * row.size, XOCHI.size * row.size, t, { bare: true, room });
  }

  // Bonk! Three little stars where the arms met.
  function drawBump(brush, row, part) {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const angle = -Math.PI / 2 + (i - 1) * 0.8, reach = (14 + part * 34) * row.size;
      brush.globalAlpha = 1 - part;
      inked(brush, () => kit.star(brush, row.x + side * 56 * row.size + Math.cos(angle) * reach, row.y - 74 * row.size + Math.sin(angle) * reach, 5, 9 * row.size, 4 * row.size, part * 2), SUN, 2.4, PLUM);
    }
    brush.globalAlpha = 1;
  }

  // A sun hat lies on the grass at a corner of your mat. In a tangle it flies over your head to the other corner.
  const HAT = { x: 25, y: 19 };                                            // there nobody's face is behind it, however you turn the phone
  function drawHat(brush, room, t) {
    const { my } = room, row = rowAt(room, 0), part = calmMotion ? 1 : Math.max(0, Math.min(1, (t - my.tangledAt) / 0.95)), side = my.hatSide * (part * 2 - 1);
    if (my.shot === ALL) return;
    const fly = Math.sin(part * Math.PI);
    kit.begin(brush, row.x + side * (HAT.x + fly * 50) * row.size, row.y + (HAT.y - fly * 190) * row.size);
    brush.scale(row.size, row.size);
    brush.rotate(part < 1 ? part * TAU * my.hatSide : 0);
    inked(brush, () => oval(brush, 0, 0, 21, 6.5), "#f3d58a", 2.6, PLUM);
    inked(brush, () => { brush.moveTo(-11.5, -1); brush.quadraticCurveTo(-11, -15, 0, -15); brush.quadraticCurveTo(11, -15, 11.5, -1); brush.closePath(); }, "#fbe6ab", 2.6, PLUM);
    paintBox(brush, -11, -5.5, 22, 4, "#d9567a");
    brush.restore();
  }

  // After a tangle a ring closes around you. And a big thumb shows the move that comes: every wave has a new one.
  function drawHelp(brush, room, t) {
    const { my } = room;
    if (room.beat.hand !== "lawnLink" || my.mine !== null) return;
    const row = rowAt(room, 0), left = comesAt(my, 0) - t, way = (my.ahead + 1) * my.pace, y = row.y - 52 * row.size;
    if (my.slow && left < way && left > -WAVE.kind) {
      brush.lineWidth = 7;
      for (const [color, more] of [["rgba(43, 27, 51, 0.35)", 5], [SUN, 0]]) {
        brush.beginPath();
        brush.arc(row.x, y, (62 + Math.max(0, left) / way * 90) * row.size, 0, TAU);
        brush.lineWidth = 7 + more;
        brush.strokeStyle = color;
        brush.stroke();
      }
      drawRing(brush, row.x, y, 62 * row.size, 1 - Math.max(0, left) / way, "#fff4e1");
    }
    const low = !room.box.upright && my.move === "foldDown";               // on its side the glass is not tall: there the thumb pulls beside you, and not over the face behind you
    if (left < way + 2) drawShowThumb(brush, row.x - (my.move === "turnOut" ? 0 : my.hatSide * (low ? 28 : 16) * row.size), row.y + (room.box.upright ? 38 : low ? -4 : 18), my.move, (t % 1.1) / 1.1, Math.min(1, (way + 2 - left) * 2), low ? 46 : 62);
  }

  // The see-through thumb: a tap, a flick to the side, or a pull down. It is on your own mat, where the hat is not. way: how far it goes.
  function drawShowThumb(brush, x, y, move, part, clear, way) {
    const go = smooth(part * 1.4), size = Math.max(1, 0.62 / view.scale);
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.globalAlpha = 0.85 * clear * (part > 0.85 ? (1 - part) / 0.15 : 1);
    if (move === "reachUp") { brush.beginPath(); brush.arc(0, -16, 12 + go * 20, 0, TAU); brush.lineWidth = 5; brush.strokeStyle = SUN; brush.stroke(); }
    if (move === "turnOut") { inkedLine(brush, -34, -16, -34 + go * way, -16, 6, SUN); brush.translate(-28 + go * way, 0); }
    if (move === "foldDown") { inkedLine(brush, 0, -50, 0, -50 + go * way, 6, SUN); brush.translate(0, -34 + go * way); }
    if (move === "reachUp") brush.translate(0, part < 0.25 ? -10 + part * 40 : 0);
    brush.rotate(-0.24);
    inked(brush, () => roundBox(brush, -15, -30, 30, 66, 15), CREAM, 4, PLUM);
    inked(brush, () => roundBox(brush, -9, -25, 18, 19, 8), "#ffd9c2", 2.4, PLUM);
    brush.restore();
  }


  // ==========================================================
  //  7. THE PHOTO
  //  Everybody squeezes together. The big flag goes up in the
  //  back, and your thumb helps to hold it straight.
  // ==========================================================

  const FLAG_WIDE = 236, FLAG_TALL = 150;

  // Our X on a flag. The corners are measured on the real logo, like in heroes.js.
  function paintFlag(pen) {
    paintBox(pen, 0, 0, FLAG_WIDE, FLAG_TALL, "#fff6e2");
    paintBox(pen, 0, FLAG_TALL - 12, FLAG_WIDE, 12, "#ffbf5e");
    paintBox(pen, 0, 0, FLAG_WIDE, 12, "#ffbf5e");
    pen.translate(FLAG_WIDE / 2 - 72, 14);
    pen.scale(0.3, 0.3);
    const COAL = "#2a2533", limb = dots => shape(pen, COAL, () => polygon(pen, dots));
    limb([0, 0, 182, 0, 219, 57, 236, 140, 150, 190, 110, 157]);
    limb([479, 0, 305, 0, 265, 60, 244, 140, 330, 190, 367, 157]);
    limb([10, 407, 110, 268, 200, 230, 246, 322, 193, 407]);
    limb([472, 407, 290, 407, 236, 326, 236, 230, 372, 268]);
    limb([217, 60, 240, 20, 265, 63, 330, 110, 367, 157, 372, 268, 310, 312, 240, 336, 170, 312, 110, 268, 110, 157, 150, 110]);
    shape(pen, COAL, () => { pen.arc(128, 211, 57, Math.PI / 2, Math.PI * 1.5); pen.closePath(); });
    shape(pen, COAL, () => { pen.arc(354, 211, 57, -Math.PI / 2, Math.PI / 2); pen.closePath(); });
    shape(pen, "#fff6e2", () => circle(pen, 241, 213, 87));
    shape(pen, "#ffbf5e", () => { pen.arc(241, 226, 62, 0, Math.PI); pen.closePath(); });           // Xochi's big smile,
    shape(pen, COAL, () => roundBox(pen, 160, 220, 162, 11, 5));                                     // the line over it,
    for (const x of [214, 272]) {                                                                   // and two wide awake eyes
      shape(pen, COAL, () => oval(pen, x, 183, 15, 22));
      shape(pen, "#ffffff", () => circle(pen, x + 5, 175, 6));
    }
  }

  // The cloth is cut into slices, and every slice hangs a bit higher or lower than the one before. That is the wind.
  const SLICES = 12;
  function drawFlag(brush, room, x, y, size, up, t) {
    const cloth = room.strip("lawn flag", FLAG_WIDE, FLAG_TALL, paintFlag), part = cloth.width / SLICES, wide = FLAG_WIDE / SLICES;
    const wave = i => Math.sin(i * 0.6 - t * 5) * (2 + i * 0.5) * (calmMotion ? 0.4 : 1) + (1 - up) * i * 1.8;
    const slice = i => { brush.moveTo(i * wide, wave(i)); brush.lineTo((i + 1) * wide, wave(i + 1)); brush.lineTo((i + 1) * wide, FLAG_TALL + wave(i + 1)); brush.lineTo(i * wide, FLAG_TALL + wave(i)); brush.closePath(); };
    brush.save();
    brush.translate(x, y);
    brush.rotate((1 - up) * (0.3 + Math.sin(t * 2.2) * 0.08));
    brush.scale(size, size);
    inkedLine(brush, 0, 30, 0, -262, 8, "#e0a35c");
    inked(brush, () => circle(brush, 0, -268, 9), SUN, 3, PLUM);
    brush.translate(4, -256);
    brush.beginPath();                                                     // the ink line around the cloth
    for (let i = 0; i <= SLICES; i++) brush.lineTo(i * wide, wave(i));
    for (let i = SLICES; i >= 0; i--) brush.lineTo(i * wide, FLAG_TALL + wave(i));
    brush.closePath();
    brush.lineWidth = 7;
    brush.lineJoin = "round";
    brush.strokeStyle = PLUM;
    brush.stroke();
    for (let i = 0; i < SLICES; i++) {
      brush.save();
      brush.transform(1, (wave(i + 1) - wave(i)) / wide, 0, 1, i * wide, wave(i));
      brush.drawImage(cloth, i * part, 0, part, cloth.height, 0, 0, wide + (i < SLICES - 1 ? 0.7 : 0), FLAG_TALL);
      brush.restore();
    }
    brush.beginPath();                                                     // the soft shadow in the folds
    for (let i = 0; i < SLICES; i++) if (Math.cos((i + 0.5) * 0.6 - t * 5) > 0.2) slice(i);
    brush.fillStyle = "rgba(43, 27, 51, 0.1)";
    brush.fill();
    brush.restore();
  }

  // Who stands where, counted from the middle. Only the people in front are real ones.
  const STANDING = [["vanessa", -1.5], ["margarita", -0.52], ["you", 0.46], ["vero", 1.44]];
  const SITTING = [["mate2", -1.86], ["mate4", -0.95], ["mate1", -0.02], ["meche", 0.92], ["mate3", 1.84]];

  function drawPhoto(brush, room, t) {
    const { my, box } = room, zoom = box.upright ? box.tall / 1074 : box.tall / 540, floor = box.bottom, up = box.upright, at = high => floor - high * zoom, middle = box.middle;
    room.painted(brush, "lawn photo", (pen, b) => {
      paintMorning(pen, b, at(up ? 470 : 250));
      pen.save();
      pen.translate(middle, at(up ? 395 : 205));
      pen.scale(zoom * (up ? 0.94 : 0.8), zoom * (up ? 0.94 : 0.8));
      paintStage(pen, 5);
      pen.restore();
      paintBehindPhoto(pen, room, middle, at(up ? 392 : 202), zoom * (up ? 1.2 : 0.95));
      for (let i = 0; i < 4; i++) paintBox(pen, b.left, at(up ? 395 - i * 100 : 205 - i * 52), b.wide, 50 * zoom, GRASS[0]);
    });
    drawFlag(brush, room, middle + (up ? -56 : -40) * zoom, at(up ? 420 : 236), zoom * (up ? 1.18 : 0.86), my.up, t);
    const high = (up ? 520 : 340) * zoom, everybody = room.strip("lawn everybody " + Math.round(box.wide) + "x" + Math.round(box.tall), box.wide, high, pen => paintEverybody(pen, box, high, zoom, my.top));
    brush.drawImage(everybody, box.left, floor - high, box.wide, high);
    const size = (up ? 1.55 : 1.3) * zoom, wide = 86 * size, tight = up ? 1 : 1.05;
    // You are alive in this photo, and so is Doña Meche. The others try hard to hold still, so they are painted once.
    const put = (who, x, high, pose, big = 1) => drawSoul(brush, { who, spare: "mate5" }, pose, middle + x * wide * tight, at(high), size * big, still(room, t) + x, { bare: true, flip: x > 0, room: who === "you" || who === "meche" ? null : room, top: who === "you" ? undefined : my.top || undefined });
    for (const [who, x] of STANDING) put(who, x, up ? 150 : 84, who === "you" ? "cheer" : who === "margarita" ? "stand" : "wave");
    for (const [who, x] of SITTING) put(who, x, up ? 60 : 16, x > 0 && who !== "meche" ? "wave" : "sit", 0.98);
    // Your things lie on the grass, close to everybody: one on the left, one on the right, and the third next to the first.
    const edge = box.wide / 2 / zoom - 66, beside = Math.min(edge, 330), third = edge > beside + 90 ? beside + 90 : beside - 80;
    ["speaker", "snacks", "warm"].filter(id => my.van[id]).forEach((id, i) => Carry.draw(brush, id, middle + [-beside, beside, -third][i] * zoom, at(up ? 36 : 14), zoom * (up ? 1.1 : 0.9), still(room, t)));
  }

  // The posters and the big speaker are in the photo, too. They stand on the left, because the flag is on the right.
  function paintBehindPhoto(pen, { my }, middle, y, size) {
    if (my.van.posters) moveTo(pen, middle - (my.van.bigSpeaker ? 118 : 190) * size, y, size, () => { Carry.drawPole(pen, 0, 0); Carry.drawTaped(pen, 0, 0, -0.08, 9); });
    if (my.van.bigSpeaker) moveTo(pen, middle - 196 * size, y, size, () => Carry.draw(pen, "bigSpeaker", 0, 0, 2.9, 0));
  }
  function moveTo(pen, x, y, size, paint) { pen.save(); pen.translate(x, y); pen.scale(size, size); paint(); pen.restore(); }

  const still = (room, t) => room.my.photoAt === null ? t : room.my.photoAt;                         // in a photo nobody moves

  // Three rows where everybody stands shoulder to shoulder. They hold still for the photo, so they are painted only once.
  function paintEverybody(pen, box, high, zoom, top) {
    const rows = box.upright ? [[372, 1, "cheer"], [312, 1.14, "stand"], [246, 1.28, "cheer"]] : [[226, 0.86, "cheer"], [190, 0.98, "stand"], [152, 1.1, "cheer"]];
    pen.lineJoin = pen.lineCap = "round";
    rows.forEach(([up, size, pose], row) => {
      const wide = 74 * size * zoom, many = Math.ceil(box.wide / wide) + 1;
      for (let i = 0; i < many; i++) People.draw(pen, inShirt(People.make(3100 + row * 60 + i, "yoga"), top), hash(i, 95 + row) > 0.66 ? "talk" : pose, (i + row * 0.4) * wide, high - up * zoom, 0.25, { size: 0.98 * size * zoom, flip: i % 2 === 1 });
    });
  }

  const inShirt = (who, top) => top ? { ...who, top, colors: {} } : who;

  // The finished photo: the same picture, with a cream frame. It lies on a picnic cloth.
  // It never lies under the Pause button: on an upright phone it is below the button, and else it is to the left of it.
  const PAUSE = { low: 62, wide: 104 }, PRINT = { size: 0.84, edge: 22, air: 28, tilt: 0.025 };       // PAUSE and air are in pixels of the glass
  function printSpot({ upright, left, wide, tall, top, bottom, safe }) {
    const air = PRINT.air / view.scale, from = upright ? safe + PAUSE.low / view.scale : top, free = upright ? wide : wide - PAUSE.wide / view.scale;
    return { x: left + free / 2, y: (from + bottom) / 2, size: Math.min(PRINT.size, (free - air - tall * PRINT.tilt) / (wide + PRINT.edge * 2), (bottom - from - air - wide * PRINT.tilt) / (tall + PRINT.edge * 2)) };
  }
  function drawPrint(brush, room, t) {
    const { my, box } = room, since = t - my.photoAt, part = calmMotion ? 1 : smooth(since / 0.7), center = box.top + box.tall / 2, { edge } = PRINT, spot = printSpot(box), way = (from, to) => from + (to - from) * part, small = way(1, spot.size);
    paintBox(brush, box.left, box.top, box.wide, box.tall, "#fff1d8");
    for (let x = box.left; x < box.right; x += 72) paintBox(brush, x, box.top, 36, box.tall, "rgba(217, 86, 122, 0.42)");
    for (let y = box.top; y < box.bottom; y += 72) paintBox(brush, box.left, y, box.wide, 36, "rgba(217, 86, 122, 0.42)");
    brush.save();
    brush.translate(way(box.middle, spot.x), way(center, spot.y));
    brush.rotate(-PRINT.tilt * part);
    brush.scale(small, small);
    inked(brush, () => brush.rect(-box.wide / 2 - edge, -box.tall / 2 - edge, box.wide + edge * 2, box.tall + edge * 2), "#fffaf0", 6, PLUM);
    brush.beginPath();
    brush.rect(-box.wide / 2, -box.tall / 2, box.wide, box.tall);
    brush.clip();
    brush.translate(-box.middle, -center);
    drawPhoto(brush, room, my.photoAt);
    brush.restore();
    if (since < 0.4 && !calmMotion) { brush.globalAlpha = 0.8 * (1 - since / 0.4); paintBox(brush, box.left, box.top, box.wide, box.tall, "#ffffff"); brush.globalAlpha = 1; }
  }

  // The true card shows the photo again. Now it is alive, and the flag goes up once more.
  // There is no room around it, so it keeps its painted pictures in an album of its own.
  // CARD: how much of the photo you see, from the grass up and from left to right. A card has not so much sky. whole: how tall the photo is in the room.
  const CARD = { upright: { high: 790, across: 660, whole: 1074 }, sideways: { high: 500, across: 640, whole: 540 } };
  let album = null;
  function drawPhotoCard(brush, wide, tall, t, age) {
    const look = wide < tall * 1.2 ? CARD.upright : CARD.sideways, size = Math.min(tall / look.high, wide / look.across);
    brush.save();
    brush.scale(size, size);                                               // now everything is as big as in the room
    const sharp = brush.getTransform().a, packed = CARRY.filter(({ id }) => Carry.isPacked(id)).map(({ id }) => id);
    const is = [wide, tall, sharp, heroNow().id, matColor("you"), ...packed].join();
    if (!album || album.is !== is) album = { is, ...photoAlbum(wide / size, tall / size, look, sharp), my: startLawn() };
    album.my.up = calmMotion ? 1 : 0.35 + 0.65 * smooth(age - 0.4);
    if (album.box.top > 0) paintBox(brush, 0, 0, wide / size, album.box.top + 1, SKY_TOP);        // a very tall card: more sky over the photo
    drawPhoto(brush, album, t);
    brush.restore();
  }
  function photoAlbum(wide, bottom, look, sharp) {
    const box = { upright: look === CARD.upright, left: 0, right: wide, wide, middle: wide / 2, top: bottom - look.whole, bottom, tall: look.whole }, painted = {};
    const strip = (name, w, h, paint) => painted[name] = painted[name] || kit.hiddenCanvas(w, h, sharp, paint);
    const wall = paint => pen => { pen.translate(0, -box.top); paint(pen, box); };
    return { box, strip, painted: (brush, name, paint) => brush.drawImage(strip(name, wide, box.tall, wall(paint)), 0, box.top, wide + 2, box.tall + 2) };      // a bit more, so no thin line of the page shows at the edge
  }

  // The flag comes up while somebody holds it. Let go, and it only leans a little. In the finished photo it stands still.
  function holdFlag(room, dt) {
    if (!room.beat.photo || room.my.photoAt !== null) return;
    const { my } = room, goal = room.finger || room.together ? 1 : 0.35;
    my.up += (goal - my.up) * Math.min(1, dt * (goal === 1 ? 3 : 1.6));
  }

  const LAST_BEATS = [
    { hand: "breathe", breaths: 1, say: "Hundreds of people. One breath.", start: room => { room.my.dressed = true; if (room.plan.wave) lookFrom(room, ALL, Math.max(ROWS_AHEAD + 5, room.my.ahead)); Sound.play("breathe"); } },
    { hand: "watch", say: "Right in the middle of the city. Our city.", start: room => { if (room.plan.wave) room.my.home = null; } },
    { hand: "hold", seconds: 3, photo: true, say: "Hold the flag up high. Say queso!", done: room => { room.my.photoAt = room.time; room.my.up = 1; Sound.play("photo"); } },
    { hand: "watch", photo: true, slow: true, seconds: 2.8 }
  ];

  addRoom("lawnWave", {
    chapter: "lawn", name: "The wave", music: "parks", wave: true,
    start: startLawn,
    beats: [...WAVES.map((wave, i) => ({ hand: "lawnLink", say: wave.say, start: room => beginWave(room, i) })), ...LAST_BEATS],
    step(room, dt) { holdFlag(room, dt); },
    draw(brush, room, t) {
      if (room.my.photoAt !== null) return drawPrint(brush, room, t);
      if (room.beat.photo) return drawPhoto(brush, room, t);
      drawLawn(brush, room, t);
    }
  });


  // ==========================================================
  //  8. FROM THE STAGE  (Quick play)
  //  Now you are up here, and the wave starts with you.
  // ==========================================================

  const RINGS = [2.6, 3, 3.4, 3.8], STAGE_ROWS = 11;                       // every time the wave takes a bit longer

  function stageRow(room, k) {                                             // row 0 is the front row, right under the stage
    const { box } = room, zoom = box.upright ? box.tall / 1074 : box.tall / 540, size = (box.upright ? 1.02 : 0.84) * 3.4 / (3.4 + k);
    return { x: box.middle, y: box.bottom - (box.upright ? 640 : 366) * zoom + (box.upright ? 365 : 262) * zoom * size, size: size * zoom, half: k % 2 === 1, seed: Math.floor(hash(k + 60, 5) * NINE) };
  }

  // Your move needs the whole ring to get to the last row. Then it comes home as a cheer.
  function stageDoing(room, k) {
    const { my } = room, now = room.time;
    if (my.long) return roundDoing(room, k);
    if (room.beat.hand === "breathe") return { pose: "breathe", since: room.beatTime - k * 0.05 };
    if (room.beat.hand === "watch") return lastWave(room.beatTime, k, STAGE_ROWS - 1 - k);
    if (room.waiting) { const at = my.led + (k + 1) / (STAGE_ROWS + 1) * RINGS[room.count] * 0.9; return now >= at ? { pose: my.move, since: now - at } : { pose: "stand", since: 9 }; }
    const since = now - my.home - (STAGE_ROWS - 1 - k) * 0.06;
    return since >= 0 && since < 0.9 ? { pose: "cheer", since } : since < 0 ? { pose: my.move, since: 9 } : { pose: "stand", since: since - 0.9 };
  }

  function drawFromStage(brush, room, t) {
    const { my, box } = room, zoom = box.upright ? box.tall / 1074 : box.tall / 540, floor = box.bottom - (box.upright ? 190 : 84) * zoom, you = (box.upright ? 1.7 : 1.24) * zoom;
    my.ground = stageRow(room, STAGE_ROWS + 3).y;
    room.painted(brush, "lawn from stage", (pen, b) => paintMorning(pen, b, my.ground + 4));
    for (let k = STAGE_ROWS; k >= 0; k--) {
      const { pose, since, light = room.waiting && pose !== "stand" ? 0.14 + 0.5 * Math.max(0, 1 - since * 1.6) : 0 } = stageDoing(room, k);
      drawBand(brush, room, stageRow(room, k + 0.5).y, k ? stageRow(room, k - 0.5).y : box.bottom, k % 2 === 0, light);
    }
    if (my.long) drawRoundRows(brush, room);
    else for (let k = STAGE_ROWS - 1; k >= 0; k--) { const { pose, since } = stageDoing(room, k); drawRow(brush, room, stageRow(room, k), pose, since, null, { top: k < my.shirts ? my.top : undefined }); }
    drawBoards(brush, box, floor, zoom);
    if (my.long) return drawRoundYou(brush, room, t);
    if (my.sound) drawSpeaker(brush, room, my.sound, box.middle - 98 * you, floor + 34 * zoom, you * (my.van.bigSpeaker ? 1.1 : 0.9), t);
    ["snacks", "warm"].filter(id => my.van[id]).forEach((id, i) => Carry.draw(brush, id, box.middle + (88 + i * 52) * you, floor + 34 * zoom, you * 0.76, t));
    const mine = room.waiting ? my.move : room.beat.hand === "breathe" ? "breathe" : t - my.home < 1.2 ? "cheer" : "stand";
    kit.glow(brush, box.middle, floor - 50 * you, 120 * you, "255, 250, 200", 0.5);
    drawSoul(brush, { who: "you", spare: "mate5" }, mine, box.middle, floor + 40 * zoom, you, t, { since: t - room.you.since });
    if (room.waiting) drawRing(brush, box.middle, floor - 34 * zoom, 104 * you, room.ring);
  }

  // The front of the stage, from above: warm boards, and the edge.
  function drawBoards(brush, box, floor, zoom) {
    paintBox(brush, box.left, floor - 7 * zoom, box.wide, 7 * zoom, PLUM);
    paintBox(brush, box.left, floor, box.wide, box.bottom - floor, "#d9975a");
    paintBox(brush, box.left, floor, box.wide, 9 * zoom, "#f3bf85");
    for (let i = -5; i <= 5; i++) {
      brush.beginPath();
      brush.moveTo(box.middle + i * 84 * zoom, floor + 9 * zoom);
      brush.lineTo(box.middle + i * 112 * zoom, box.bottom);
      brush.lineWidth = 3;
      brush.strokeStyle = "rgba(70, 30, 40, 0.3)";
      brush.stroke();
    }
  }

  addRoom("lawnStage", {
    chapter: "lawn", name: "The Big Lawn", music: "parks",
    round: room => typeof Mats === "undefined" ? null : Mats.round(ROUND),          // in Quick play you can play it as a round, see part 9
    start: () => ({ ...startLawn(), home: -9, led: 0, move: "reachUp", shirts: 0 }),
    beats: [
      { hand: "lead", rings: RINGS, say: "Do a move, then wait.",
        early: room => room.say("Stay. Don't move yet."),
        each: room => { Object.assign(room.my, { led: room.time, move: room.you.pose }); Sound.play("join"); },
        closed: (room, n) => { room.my.home = room.time; if (room.my.top) room.my.shirts = (n + 1) * 3; Sound.play("cheer"); if (n === RINGS.length - 2) room.say("Even the last row is with us."); } },
      ...LAST_BEATS
    ],
    step(room, dt) {
      const { my } = room, rows = room.waiting ? Math.floor(room.ring / (my.long ? 1 : 0.9) * 4) : -1;                // four notes on the way to the last row. In a round your touch is the fifth
      holdFlag(room, dt);
      if (rows > my.ding && rows < 4) { ding(rows); boom(room); }
      my.ding = rows;
    },
    draw(brush, room, t) {
      if (room.my.photoAt !== null) return drawPrint(brush, room, t);
      if (room.beat.photo) return drawPhoto(brush, room, t);
      drawFromStage(brush, room, t);
    }
  });


  // ==========================================================
  //  9. THE ROUND  (Quick play, with the string of 30 bulbs)
  //  You start a wave. It runs to the last row, and then the
  //  light runs back to you. Touch again when it is at your
  //  feet: people light up, and the next wave is on its way.
  // ==========================================================

  // One line is one wave. long: how many seconds it is away. Touch inside right and two people light up, inside almost it is one.
  const ROUND_WAVES = [
    { long: 3.6, right: 0.17,  almost: 0.34 },
    { long: 3.2, right: 0.14,  almost: 0.28 },
    { long: 2.8, right: 0.12,  almost: 0.25 },
    { long: 3.4, right: 0.11,  almost: 0.22 },
    { long: 2.6, right: 0.10,  almost: 0.20 },
    { long: 3.1, right: 0.09,  almost: 0.18 },
    { long: 2.3, right: 0.09,  almost: 0.17 },
    { long: 3.6, right: 0.085, almost: 0.16 },
    { long: 2.7, right: 0.08,  almost: 0.16 },
    { long: 2.2, right: 0.08,  almost: 0.15 },
    { long: 3.3, right: 0.075, almost: 0.15 },
    { long: 2.0, right: 0.07,  almost: 0.14 },
    { long: 2.9, right: 0.07,  almost: 0.14 },
    { long: 1.8, right: 0.065, almost: 0.13 },
    { long: 3.5, right: 0.065, almost: 0.13 },
    { long: 2.4, right: 0.06,  almost: 0.12 },
    { long: 1.7, right: 0.06,  almost: 0.12 }
  ];
  // In every round the seconds are mixed anew, so nobody learns them by heart. Only waves in the same group swap: here 1 and 2, then 3 to 7, and so on.
  // We count from 0. Wave 0 is in no group, so the first one is always slow.
  const MIXED = [[1, 3], [3, 8], [8, 13], [13, 17]];
  const JUMP_LINE = [-1, 2, -2, 1, -3, 4, -4, 3];                          // who lights up, one after the other: -1 is the first person on your left, 2 is the second one on your right
  const WITH_RING = 8;                                                     // so many waves have the ring around you. Later you watch the people and the light, or you listen to the four notes
  const ASLEEP = 0.45;                                                     // in the first part of a wave a touch does nothing. So a double tap never eats a wave
  const TOO_LATE = 0.35;                                                   // so long after your moment the light goes out
  const PATIENT = 2;                                                       // so many waves tumbled and nobody lit up? Then the next one is patient, see isPatient. With 99 no wave ever is
  const BODY = 34;                                                         // half as wide as somebody who jumps with both arms up, when a grown-up is 100 tall
  const RING_FREE = 12;                                                    // steps. The ring around you never comes closer to the lower edge, so you always see all of it
  const THUMB_LONG = 64;                                                   // the see-through thumb from its tip to its lower end, when its size is 1
  const TURNS = 0.825;                                                     // at this part of a wave the light turns around and runs home
  const HOP = { long: 0.6, high: 46 };                                     // somebody lights up: so many seconds, so high
  const NOBODY = 99;                                                       // nobody touched at all

  // The same cards in a new order.
  const shuffled = list => list.map(one => [Math.random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);
  function longsOfThisRound() {
    const longs = ROUND_WAVES.map(wave => wave.long);
    for (const [from, to] of MIXED) longs.splice(from, to - from, ...shuffled(longs.slice(from, to)));
    return longs;
  }

  // No van here: what you packed makes no difference in a round.
  const startRound = () => ({
    at: 0, long: ROUND_WAVES[0].long, led: 0, move: "reachUp",             // which wave, how long it is away, when it started, and with which move
    longs: longsOfThisRound(), turn: Math.floor(Math.random() * JUMP_LINE.length),                   // the seconds of all waves, and whose turn it is to light up
    lit: 0, jumpers: [], cheers: 0, endedAt: -9, before: "stand", tumbled: false,                    // what the last wave brought: who jumps, and how many rows cheer
    tumbles: 0, rushed: false,                                             // so many waves tumbled since the last light. And did you touch a patient wave too early?
    wiggledAt: -9, home: -9, ding: -1, sound: "", photoAt: null, ground: 290,
    toPaint: [...["stand", "reachUp", "cheer", "turnOut", "foldDown"].flatMap(pose => [[pose, false], [pose, true]]), ...JUMP_LINE, "light"]
  });

  const homeIn = ({ my, time }) => my.led + my.long - time;                // in so many seconds the light is at your feet

  // Somebody who taps and taps would never see a light come home. So a patient wave does not tumble: a touch that is too early only makes you wiggle.
  // The thumb waits in the air and goes down in the right moment. Did you touch too early and then in time? One person lights up, not two.
  const isPatient = ({ my }) => my.tumbles >= PATIENT;

  addHand("lawnRound", {
    down(room) { this.press(room, room.finger); },
    key(room) { this.press(room, room.finger); },

    // You already pressed. Now we know which move it is, and the lawn does that one.
    move(room, beat, move, finger) {
      const { my } = room;
      if (finger !== my.finger || move === my.move) return;
      my.move = move;
      room.moved(move);
    },

    press(room, finger) {
      const { my } = room, off = Mats.when(finger) - my.led - my.long, asleep = finger.since < my.led + ASLEEP * my.long;
      Mats.touched(room);
      if (room.waiting && (asleep || isPatient(room) && off < -ROUND_WAVES[my.at].almost * Mats.easier(room))) {
        Object.assign(my, { wiggledAt: room.time, rushed: !asleep });
        return;
      }
      if (room.waiting) this.waveEnds(room, off);
      if (!Mats.isEnd(room)) this.waveStarts(room, finger);
    },

    waveStarts(room, finger) {
      const { my } = room;
      Object.assign(my, { finger, led: finger.since, long: my.longs[my.at], move: "reachUp", ding: -1, rushed: false });
      Object.assign(room, { waiting: true, ring: 0 });
      room.beat.showAfter = Infinity;                                      // now you know how: no thumb
      room.moved(my.move);
      if (!my.tumbled) Sound.play("join");
    },

    // The next two in the line, one on the left and one on the right. On a narrow glass the line is shorter, so you see everybody who jumps, with both arms. (0.1: a tiny step to the middle is fine.)
    nextTwo(room) {
      const { size } = stageRow(room, 0), far = Math.max(2, Math.floor(roomToJump(room, size) / (SPACE * size) + 0.1)), line = JUMP_LINE.filter(i => Math.abs(i) <= far);
      return [0, 1].map(n => line[(room.my.turn + n) % line.length]);
    },

    // off: how many seconds you were too early (less than 0) or too late. Did nobody touch? Then it is NOBODY.
    waveEnds(room, off) {
      const { my } = room, { right, almost } = ROUND_WAVES[my.at], wider = Mats.easier(room), away = Math.abs(off), [one, other] = this.nextTwo(room);
      const caught = away > almost * wider && off < NOBODY && Mats.caught(room, headOf(room, one, HOP.high));       // not in time, but somebody in the front row did it with you
      const jumpers = away <= right * wider && !my.rushed ? [one, other] : caught || away <= almost * wider ? [one] : [], before = my.lit;
      if (!caught) for (const i of jumpers) { room.goodAt = headOf(room, i); room.good(1); }
      my.lit += jumpers.length;
      my.turn += jumpers.length;
      my.tumbles = jumpers.length ? 0 : my.tumbles + (off < 0 ? 1 : 0);
      const lamp = Math.floor(my.lit / 10) > Math.floor(before / 10);      // ten more? Then the whole lawn cheers
      Object.assign(my, { at: my.at + 1, endedAt: room.time, before: my.move, jumpers, tumbled: off < 0 && !jumpers.length, cheers: lamp ? STAGE_ROWS : jumpers.length * 3 });
      if (my.tumbled) Sound.play("boing");
      room.waiting = false;
      Mats.tried(room);
      if (Mats.over(room)) room.done();
    },

    step(room, beat) {
      if (!room.waiting) return;                                           // it waits for you, as long as you like
      const { my } = room, left = homeIn(room);
      room.ring = Math.max(0, Math.min(1, 1 - left / my.long));
      if (left > -ROUND_WAVES[my.at].almost - TOO_LATE) return;
      beat.showAfter = 1;                                                  // the light went out. The thumb shows again
      this.waveEnds(room, NOBODY);
    },

    hint(brush, room) { drawRoundThumb(brush, room, room.time % 2.4); },

    // for the test tools: touch when the light is home
    play(room) {
      const left = room.waiting ? homeIn(room) + 0.04 : 0;
      return left > 0.02 ? [["wait", Math.min(left, 1)]] : [["tap", room.box.middle, room.box.bottom - 160]];
    }
  });

  const ROUND = {
    hand: "lawnRound", say: "Start a wave. Catch it when it comes back!", worth: ROUND_WAVES.map(() => 2), start: startRound,
    over(room) { room.my.home = room.time; },                              // now everybody cheers
    you(room) { const { x, y, size } = stagePlace(room); return { x, y: y - 2 * size, size: size * 0.98 * yourSize() }; }
  };

  // ---------- drawing it ----------

  const fading = (since, fast) => Math.max(0, 1 - since * fast);

  // The light runs home from the last row to your feet. At which row is it, and when is it at row k? Your feet are like a row in front of row 0.
  const LAST = STAGE_ROWS - 0.5, FEET = -0.8;
  const lightAt = room => LAST + (FEET - LAST) * (1 - homeIn(room) / room.my.long / (1 - TURNS));
  const lightReaches = (my, k) => my.led + my.long * (TURNS + (1 - TURNS) * (LAST - k) / (LAST - FEET));

  // What a row does in a round, since when, and how much light is on it.
  function roundDoing(room, k) {
    const { my } = room, now = room.time, out = now - my.led - (k + 1) / (STAGE_ROWS + 1) * 0.9 * my.long, back = now - lightReaches(my, k);
    if (Mats.isEnd(room)) { const joy = Math.max(0, now - my.home - k * 0.06); return { pose: "cheer", since: joy % 1.1, light: 0.12 + 0.4 * fading(joy, 1) }; }
    if (room.waiting && back >= 0) return { pose: my.move, since: back, light: 0.12 + 0.75 * fading(back, 4) };
    if (room.waiting && out >= 0) return { pose: my.move, since: out, light: 0.12 + 0.5 * fading(out, 1.6) };
    const joy = now - my.endedAt - k * 0.05, light = 0.4 * fading(Math.max(0, joy), 1.4);               // the new wave is not here yet. This is what the last one brought
    if (joy < 0) return { pose: my.before, since: 9, light };
    return k < my.cheers && joy < 0.8 ? { pose: "cheer", since: joy, light } : { pose: "stand", since: joy, light };
  }

  // Too early? Then the wave tumbles, and all the rows wobble and giggle.
  function wobble(room, k) {
    const { my } = room, since = room.time - my.endedAt;
    return my.tumbled && since < 0.9 && !calmMotion ? Math.sin(since * 16 + k) * 8 * (1 - since / 0.9) : 0;
  }

  function drawRoundRows(brush, room) {
    paintRoundAhead(brush, room);
    for (let k = STAGE_ROWS - 1; k >= 0; k--) {
      const { pose, since } = stageDoing(room, k), row = stageRow(room, k);
      row.x += wobble(room, k) * row.size;
      if (k) drawRow(brush, room, row, pose, since); else drawFrontRow(brush, room, row, pose, since);
    }
  }

  // Every picture is painted only once. We do that early, one at a time, while you read the words. So nothing stutters when it counts.
  function paintRoundAhead(brush, room) {
    const next = room.my.toPaint.shift(), row = stageRow(room, 0);
    if (!next) return;
    if (next === "light") return lightStrip(room);
    if (Array.isArray(next)) return crowdStrip(room, ...next);
    brush.save();
    brush.globalAlpha = 0;                                                 // nobody sees it yet
    drawJumper(brush, room, row, next, 0);
    brush.restore();
  }

  // In the front row everybody stands by themselves. So the ones who light up can jump.
  const cellOf = (row, i) => (row.seed + i + 90) % NINE;                   // which one of the nine painted people it is
  function drawFrontRow(brush, room, row, pose, since) {
    const { my, box } = room, { size } = row, wide = SPACE * size, most = Math.ceil(box.wide / 2 / wide + 0.5), joy = room.time - my.endedAt;
    const hop = calmMotion ? 0 : jumpUp(since) * 12 * size, squash = calmMotion ? 1 : 1 - 0.14 * landing(since), strip = crowdStrip(room, pose, size < 0.5);
    for (let i = -most; i <= most; i++) {
      if (joy < HOP.long && my.jumpers.includes(i)) drawJumper(brush, room, row, i, joy / HOP.long);
      else stamp(brush, strip, cellOf(row, i), 1, row.x + i * wide, row.y - hop, size, squash);
    }
  }

  // So far from the middle there is room for somebody with both arms up.
  const roomToJump = (room, size) => room.box.wide / 2 - BODY * size;

  // Somebody lights up and jumps for joy. The mat stays on the grass. part goes from 0 to 1.
  // On a narrow glass the second person stands close to the edge. They jump a bit to the middle, so you see all of them.
  function drawJumper(brush, room, row, i, part) {
    const { size } = row, cell = cellOf(row, i), mat = row.x + i * SPACE * size, up = Math.sin(part * Math.PI), high = calmMotion ? 0 : up * HOP.high * size;
    const most = roomToJump(room, size), inside = Math.max(row.x - most, Math.min(row.x + most, mat)), x = mat + (inside - mat) * (calmMotion ? 1 : up);
    const who = People.make(760 + cell, "yoga", cell === 6 ? "wheels" : undefined);                    // the same person as on the strip
    People.mat(brush, mat, row.y, 1.1 * size, pick(ROLLS, cell, 91));
    kit.glow(brush, x, row.y - 60 * size - high, 96 * size, "255, 226, 120", 1 - part * 0.6);
    drawSoul(brush, { who, name: "jumper" + i }, "cheer", x, row.y - high, size, 0, { bare: true, flip: cell % 3 === 1, room });
  }

  // The light on its way home: a bright band over the grass, and over the boards to your feet.
  const lightStrip = room => room.strip("lawn light home", 40, 90, pen => {
    const band = pen.createLinearGradient(0, 0, 0, 90);
    [[0, "rgba(255, 240, 140, 0)"], [0.5, "rgba(255, 246, 168, 0.95)"], [1, "rgba(255, 240, 140, 0)"]].forEach(stop => band.addColorStop(...stop));
    pen.fillStyle = band;
    pen.fillRect(0, 0, 50, 90);                                            // a bit too wide, so there is no pale edge
  });
  function drawLightHome(brush, room) {
    const { left, wide } = room.box, row = room.waiting ? lightAt(room) : 99;
    if (row > LAST || Mats.isEnd(room)) return;
    const { y, size } = stageRow(room, Math.max(FEET, row)), tall = 90 * size;
    brush.globalAlpha = row > FEET ? 0.85 : 0.85 * fading(-homeIn(room), 3);                       // it is home. Now it fades
    brush.drawImage(lightStrip(room), left, y - tall / 2, wide, tall);
    brush.globalAlpha = 1;
  }

  // Where the spark starts: the head of somebody in the front row. high: so high they jump.
  function headOf(room, i, high = 0) {
    const { x, y, size } = stageRow(room, 0);
    return { x: x + i * SPACE * size, y: y - (104 + high) * size };
  }

  // Where you stand on the stage, and how big you are.
  function stagePlace({ box }) {
    const zoom = box.upright ? box.tall / 1074 : box.tall / 540;
    return { x: box.middle, y: box.bottom - (box.upright ? 150 : 44) * zoom, size: (box.upright ? 1.7 : 1.24) * zoom, zoom };
  }

  // The light on your mat is brightest in the moment when you touch. At the end you are not here: there you stand beside your friend.
  function drawRoundYou(brush, room, t) {
    if (Mats.isEnd(room)) return;
    drawLightHome(brush, room);
    const { my } = room, { x, y, size, zoom } = stagePlace(room), wiggle = t - my.wiggledAt, near = room.waiting ? homeIn(room) : 9, bright = fading(Math.abs(near), 5);
    kit.glow(brush, x, y - 40 * zoom - 50 * size, (120 + bright * 40) * size, "255, 250, 200", 0.4 + bright * 0.6);
    drawSoul(brush, { who: "you", spare: "mate5" }, room.waiting ? my.move : "stand", x, y, size, t, { since: t - room.you.since, lean: wiggle < 0.35 && !calmMotion ? Math.sin(wiggle * 36) * 0.05 : 0 });
    const middle = y - 74 * zoom, big = Math.min(104 * size, room.box.bottom - RING_FREE - middle);
    if (room.waiting && (isPatient(room) || Mats.helps(room, WITH_RING))) drawRing(brush, x, middle, big, room.ring);
    const teach = room.waiting && isPatient(room) || !my.lit && near < 0.9;                          // nobody has a light yet, or this wave is patient? Then the thumb goes down in the right moment
    if (teach) drawRoundThumb(brush, room, Math.max(0, 0.9 - near));
  }

  // The see-through thumb beside you, so small that all of it is in the picture. On a keyboard it is a key. now: as in SHOW_TAP, it is down from 0.7 to 1.1.
  function drawRoundThumb(brush, room, now) {
    const { middle, bottom, upright } = room.box, x = middle + (upright ? 130 : 150), y = bottom - (upright ? 160 : 140), size = Math.min(Math.max(1.5, 1.7 / view.scale), (bottom - y) / THUMB_LONG);
    brush.save();
    brush.globalAlpha = 0.85;
    if (room.byKeys) drawKeys(brush, SHOW_TAP.keys, now > 0.7 && now < 1.1 ? SHOW_TAP.keys : [], x, y);
    else drawThumb(brush, SHOW_TAP.thumb, now, x, y, size);
    brush.restore();
  }


  // ==========================================================
  //  10. THE CHAPTER
  // ==========================================================

  // The lamp picture: the wooden sunrise, and rows of tiny mats in front of it.
  function drawLamp(brush, wide, tall) {
    const size = Math.min(wide / 640, tall / 420);
    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    paintBox(brush, 0, 0, wide, tall, "#a9dbf3");
    paintBox(brush, 0, tall * 0.62, wide, tall * 0.4, GRASS[1]);
    paintBox(brush, 0, tall * 0.76, wide, tall * 0.1, GRASS[0]);
    brush.translate(wide / 2, tall * 0.7);
    brush.scale(size, size);
    brush.lineJoin = brush.lineCap = "round";
    paintStage(brush, 6);
    for (let i = -2; i <= 2; i++) People.mat(brush, i * 120, 66, 1.3, ROLLS[i + 2]);
    brush.restore();
  }

  addChapter({
    id: "lawn", name: "The Big Lawn", year: "August 16, 2025", you: true, theme: "lawn", style: "yoga", seed: 7000,
    picture: drawLamp,
    things: { lawnRun: THINGS },
    dress(world) {                                                         // the van, the poles and the blankets stand behind everybody
      const back = g => ({ carryVan: 0, lawnPole: 1, lawnPicnic: 1 })[g.kind] ?? 2;
      world.gadgets.sort((a, b) => back(a) - back(b));
    },
    steps: [
      ["pages", pages],
      ["pack", "van"],
      ["level", "lawnRun"],
      ["room", "lawnWave"],
      ["news", 5],
      ["card", { after: "A morning class at Millennium Park. LSP called it a big milestone: from the South Side to the heart of Chicago.", big: "August 16, 2025", draw: drawPhotoCard, xochi: false }]     // her face is on the flag already
    ],
    quick: [{ room: "lawnStage", name: "The Big Lawn", picture: drawLamp }]
  });
})();
