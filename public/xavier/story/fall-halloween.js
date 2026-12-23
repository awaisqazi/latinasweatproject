// ============================================================
//  DULCES: Halloween on 26th Street, October 31, 2025
//  Families were afraid to go out. So the neighbors stood along
//  the whole street with lights, and the kids went anyway.
//
//  In this file:  1. numbers to play with    2. the street at night
//                 3. costumes and hats       4. a hat on any hero
//                 5. the line                6. the room "The lights"
//                 7. the level "Dulces"      8. the room "The slow end"
//
//  The two rooms and the level stand on the same street, so you
//  do not see where one ends and the next one starts.
// ============================================================

(function () {

  // ---------- 1. numbers that are fun to change ----------

  const RUN_STREETS = 6;           // how long the run is, in whole pieces of street
  const WAVE = 0.12;               // you jump, and each kid jumps this many seconds after the one in front
  const KID_HOP = 66, HOP_TIME = 0.52;                       // how high and how long a kid jumps
  const LIGHTS_ON = 5.2;           // seconds until every light on the street is on
  const GRAY = 0.4;                // how gray the air is at the start. At the end there is none
  const SMALL_LEGS = 58;           // how fast the smallest legs walk
  const ASKS_AGAIN = 10, SETS_OFF = 20;                      // nobody runs? After so many seconds Xochi asks again, and then the line takes you along
  const LED_PACE = 320;            // how fast they take you along
  const TUNE_AT = 0.45;            // where in the run they whistle your tune
  const READY_TUNE = [{ long: false, pitch: 1 }, { long: true, pitch: 3 }, { long: false, pitch: 1 }];

  const HAT_NAMES = ["sheet", "cat", "crown", "wreath"];                             // they are painted in neighbors.js
  const CANDY = ["#ff5d8f", "#ffd23f", "#4cc9f0", "#8fd16a", "#ff8a4c"];

  // The line, from the front to the back. gap: how far behind the one before. big: a grown-up.
  const LINE = [
    { id: "dad", gap: 44, big: true }, { id: "xavier", gap: 40 }, { id: "girl", gap: 37 }, { id: "dino", gap: 38 }, { id: "tia", gap: 26, big: true },
    { id: "taco", gap: 42 }, { id: "ghost", gap: 37 }, { id: "pal", gap: 33 }, { id: "princess", gap: 32 }, { id: "back", gap: 27, big: true }
  ];
  LINE.reduce((far, one) => one.far = far + one.gap, 0);

  // Who is in the costumes. wears "hat": the same hat as you. They are thrilled about it.
  const look = id => FOLKS[id] || NEIGHBORS[id];
  const KIDS = {
    xavier: { ...look("xavier"), wears: "tamal", tall: 1 },
    girl: { ...look("girl"), wears: "hat", tall: 0.98 },
    dino: { ...look("dino"), wears: "dinosaur", tall: 0.96 },
    taco: { ...look("fourth"), wears: "taco", tall: 1.04 },
    ghost: { ...People.make(6001, "street"), wears: "ghost", tall: 0.76 },
    pal: { ...People.make(6012, "street"), wears: "hat", tall: 1.06 },
    princess: { ...People.make(6005, "street"), hair: "#3a221c", hairdo: "long", wears: "princess", tall: 0.7 }
  };
  const BIG = { dad: "dad", tia: "tia", back: People.make(6010, "street", "shoes"), beside: People.make(6014, "street", "shoes"), left: People.make(6016, "street", "shoes"), notToday: People.make(6019, "street", "shoes") };
  const HER_DAD = { skin: "#b97a4a", hair: "#2a1a1c", top: "#2f8f83", bottom: "#5b3d52" };

  const kit = Art.kit, { box, line, circle, oval, polygon, roundBox, star, inked, glow, hash, pick, mix, lighter, darker, TAU } = kit;
  const INK = "#2b1b2e", WARM = "#ffd98a", LAMP = "255, 196, 96";
  const between = (a, b, part) => a + (b - a) * part, part01 = n => Math.max(0, Math.min(1, n)), smooth = n => { n = part01(n); return n * n * (3 - 2 * n); };


  // ==========================================================
  //  2. THE STREET AT NIGHT
  //  One long picture, painted twice: every light off, and every
  //  light on. In the room, only so much of the second one shows.
  // ==========================================================

  const TILE = 1800, TALL = 330, FLOOR = 318;                // one piece of the street. FLOOR is where people stand in it
  const START = 850;                                         // the run starts this far down the street
  const RUN_LONG = RUN_STREETS * TILE;
  const BELL = RUN_LONG - 260;
  const FRONT = 430;                                         // here you stand when the run begins, in front of the line
  const LAMP_GAP = 60, HOOK_GAP = 300, NEAR_SPEED = 1.3;

  // what, where it starts, how wide, how tall, brick, door. The first four are the four stoops, always in this order.
  const LOTS = [
    ["house", 10, 232, 272, "#b4513c", "#2f8f83"], ["house", 250, 222, 254, "#d3a15f", "#e8705a"], ["yard", 474, 90],
    ["house", 566, 226, 276, "#96463f", "#f2b84b"], ["house", 800, 222, 258, "#c96f55", "#4c86c6"], ["house", 1030, 238, 280, "#9a5a42", matColor("meche")],
    ["house", 1276, 206, 256, "#b98a4e", "#7a5bb0"], ["shop", 1490, 226, 236, "#a8523f", "#d8452f"], ["yard", 1718, 82]
  ];
  const doorOf = lot => LOTS[lot][1] + LOTS[lot][2] - 52;    // where the door of a house is
  const MECHE = 5, LAST_HOUSE = 6;                           // Doña Meche's house, and the last house of the evening

  // People who stand along the street with a light. Every third one faces the street, easy, with a cup of coffee.
  const ALONG = [[60, 6020], [212, 6021], [330, 6022, "cup"], [520, 6023], [640, 6024], [768, 6025, "cup"], [905, 6026], [1062, 6027], [1168, 6028, "cup"], [1318, 6029], [1470, 6030], [1560, 6031, "cup"], [1690, 6032]];

  const colors = {
    ink: INK, sky: "#171538", skyStops: ["#121130", "#171538", "#241f4c", "#3a2b5f", "#4a3266"], sun: "#fff0c4", sunX: 0.5, sunY: -900, sunSize: 1,
    haze: "rgba(58, 43, 95, 0.1)", marks: "none", cap: "#8d82ad", capLight: "#c4badd", capDark: "#5d5382", trim: "#8d82ad",
    groundTop: "#453a66", groundMid: "#3b3159", groundDeep: "#32294e", buried: "#40365f", plant: "#a5603c", flower: "#f2b84b",
    stone: "#7a6c9c", stoneLight: "#a99cc8", stoneDark: "#574b78", mortar: "#3b3159", plank: "#8a6248", clothA: "#fff3dc", clothB: "#e8703a"
  };

  function shape(pen, color, trace) { pen.beginPath(); trace(); pen.fillStyle = color; pen.fill(); }
  const inkedOn = (b, color, trace, wide = 2.2) => inked(b, trace, color, wide, INK);

  // ---------- far away: roofs, water tanks and small windows ----------

  function buildNight() {
    return {
      clouds: kit.makeStrip(0, 160, 0.03, null, pen => {
        for (let i = 0; i < 7; i++) kit.wrapped(i * 230 + hash(i, 3) * 80, 150, x => shape(pen, "rgba(108, 88, 158, 0.32)", () => { oval(pen, x, 40 + hash(i, 1) * 90, 90 + hash(i, 2) * 50, 5); oval(pen, x + 24, 34 + hash(i, 1) * 90, 48, 7); }));
      }),
      far: kit.makeStrip(62, 230, 0.09, "#251d46", pen => paintRoofs(pen, 26, 150, 60, 46, "#2e2554", 1)),
      middle: kit.makeStrip(84, 260, 0.2, "#2c2350", pen => paintRoofs(pen, 15, 200, 112, 70, "#382c5e", 2)),
      near: kit.makeStrip(236, 120, 0.42, "#3a305a", pen => {
        box(pen, 0, 60, 1604, 60, "#3a305a");
        for (let i = 0; i < 44; i++) kit.wrapped(i * 37, 40, x => shape(pen, i % 3 ? "#30284f" : "#2a2247", () => circle(pen, x, 60, 18 + hash(i, 4) * 16)));
      })
    };
  }

  function paintRoofs(pen, many, base, tall, more, color, seed) {
    for (let i = 0; i < many; i++) {
      const wide = 1600 / many + 6, high = tall + hash(i, seed) * more, wall = mix(color, i % 2 ? "#1d1838" : "#54407c", 0.16);
      kit.wrapped(i * 1600 / many, wide, x => {
        box(pen, x, base - high, wide, high + 80, wall);
        box(pen, x - 2, base - high - 3, wide + 4, 4, lighter(wall, 0.12));
        if (i % 6 === 2) { shape(pen, darker(wall, 0.1), () => polygon(pen, [x + 16, base - high - 34, x + 32, base - high - 50, x + 48, base - high - 34])); box(pen, x + 19, base - high - 34, 26, 24, darker(wall, 0.1)); for (const leg of [21, 42]) line(pen, x + leg, base - high - 10, x + leg, base - high, 2, darker(wall, 0.1)); }
        for (let k = 0; k < 4; k++) if (hash(i * 5 + k, seed + 6) > 0.52) box(pen, x + 9 + (k % 2) * wide * 0.42, base - high + 14 + (k > 1 ? 30 : 0), wide * 0.16, 13, mix(wall, WARM, 0.32 + hash(k, i) * 0.4));
      });
    }
  }

  // The moon and the stars. They stand still, so they are only drawn, not moved.
  function drawMoon(b, v) {
    const y = v.sky > 90 ? -v.sky * 0.06 : 34, x = v.w * 0.8, r = v.sky > 90 ? 30 : 20;
    b.fillStyle = "rgba(255, 246, 222, 0.75)";
    for (let i = 0; i < 26; i++) { const size = 1.4 + hash(i, 7) * 1.8; b.fillRect(hash(i, 5) * v.w, -v.sky + hash(i, 6) * (v.sky + 110), size, size); }
    glow(b, x, y, r * 4, "214, 200, 255", 0.5);
    shape(b, "#fff0c4", () => circle(b, x, y, r));
    shape(b, "#ecd9a6", () => { circle(b, x - r * 0.3, y - r * 0.2, r * 0.2); circle(b, x + r * 0.28, y + r * 0.3, r * 0.26); });
  }

  // ---------- the houses, the lamps and the neighbors ----------

  // The painted pictures. The two rooms and the run share them, and each one holds on to them (street: getStreet()).
  // When nobody holds them any more, the browser may throw them away. That is what a WeakRef is for.
  let street = null;

  function getStreet() {
    const painted = street && street.deref();
    if (painted) return painted;
    const sharp = Math.min(2, view.scale * Math.min(2, devicePixelRatio || 1));
    const tile = on => kit.hiddenCanvas(TILE, TALL, sharp, pen => { pen.translate(0, FLOOR); paintStreet(pen, on); });
    const fresh = { sharp, still: {}, walk: 0, on: tile(true), off: tile(false), nearSide: [0, 1, 2, 3].map(n => kit.hiddenCanvas(340, 200, sharp, pen => { pen.translate(0, 182); paintNearSide(pen, n); })) };
    street = new WeakRef(fresh);
    return fresh;
  }

  const night = (color, on, more = 0) => mix(color, on ? "#33204e" : "#231b42", (on ? 0.3 : 0.6) + more);

  function paintStreet(pen, on) {
    const painters = { house: paintHouse, shop: paintShop, yard: paintYard };
    LOTS.forEach(([kind, ...lot], i) => painters[kind](pen, lot, on, i));
    if (on) for (let i = 0; i < TILE / 150; i++) glow(pen, 75 + i * 150, -150, 150, "255, 170, 90", 0.2);       // warm air under the string
    ALONG.forEach(([x, number, cup], i) => paintNeighbor(pen, x, number, cup, on, i));
    paintString(pen, on);
  }

  const lampAt = n => { const x = (n + 0.5) * LAMP_GAP, p = (x % HOOK_GAP) / HOOK_GAP; return [x, -262 + 4 * p * (1 - p) * 34]; };

  function paintString(pen, on) {
    pen.beginPath();
    for (let x = 0; x <= TILE; x += 20) { const p = (x % HOOK_GAP) / HOOK_GAP; pen.lineTo(x, -272 + 4 * p * (1 - p) * 34); }
    pen.lineWidth = 2;
    pen.strokeStyle = INK;
    pen.stroke();
    for (let n = 0; n < TILE / LAMP_GAP; n++) paintLamp(pen, ...lampAt(n), on);
  }

  function paintLamp(pen, x, y, on) {
    if (on) glow(pen, x, y, 30, LAMP, 0.8);
    inkedOn(pen, on ? "#ffcf5e" : "#6d6288", () => roundBox(pen, x - 7, y - 8, 14, 16, 6), 2);
    if (on) shape(pen, "#fff6d2", () => oval(pen, x - 1, y + 1, 3.6, 4.8));
    box(pen, x - 4, y - 10, 8, 3.4, INK);
  }

  function paintNeighbor(pen, x, number, cup, on, i) {
    const who = People.make(number, "street", "shoes"), more = { size: 1, flip: i % 3 === 1, air: on ? "#4a2f63" : "#231b42", howMuchAir: on ? 0.12 : 0.62 };
    if (on) glow(pen, x, -56, 74, LAMP, 0.42);
    People.draw(pen, who, cup ? "talk" : "stand", x, -1, i, more);
    if (cup) { const side = more.flip ? -1 : 1; inkedOn(pen, night("#fff4e1", on, -0.2), () => roundBox(pen, x + side * 19 - 4, -56, 8, 9, 2), 1.6); }
    else paintLantern(pen, x + (more.flip ? -17 : 17), -34, 0.8, on ? 1 : 0);
  }

  // A paper lantern on a short stick. x, y is the hand that holds it.
  function paintLantern(b, x, y, size, on) {
    b.save();
    b.translate(x, y);
    b.scale(size, size);
    if (on) glow(b, 0, -34, 52 * (0.5 + on / 2), LAMP, 0.85 * on);
    kit.inkedLine(b, 0, 6, 0, -20, 2.6, "#a9764a");
    inkedOn(b, on ? mix("#7d6f94", "#ffcf5e", Math.round(on * 8) / 8) : "#7d6f94", () => roundBox(b, -10, -46, 20, 26, 7), 2.4);
    if (on) shape(b, "#fff6d2", () => oval(b, 0, -32, 5, 7 * on));
    for (const dy of [-40, -33, -26]) line(b, -8.6, dy, 8.6, dy, 1.1, "rgba(140, 70, 40, 0.5)");
    for (const dy of [-48, -22]) inkedOn(b, "#d8452f", () => roundBox(b, -6, dy, 12, 4, 1.6), 1.6);
    b.restore();
  }

  function paintBricks(pen, left, top, wide, tall, wall, seed) {
    box(pen, left, top, wide, tall, wall);
    for (let y = top + 8; y < top + tall; y += 8) box(pen, left, y, wide, 1, darker(wall, 0.12));
    for (let i = 0; i < wide * tall / 620; i++) box(pen, left + hash(i, seed + 20) * (wide - 15), top + 9 + Math.floor(hash(i, seed + 21) * (tall / 8 - 2)) * 8, 14, 6.4, hash(i, 22) < 0.5 ? darker(wall, 0.09) : lighter(wall, 0.08));
  }

  // A window. Warm ones have curtains, and some have a paper bat or a pumpkin.
  function paintWindow(pen, x, y, wide, tall, on, warm, seed) {
    const frame = night("#efe2cb", on);
    box(pen, x - 5, y - 7, wide + 10, 7, frame);
    box(pen, x, y, wide, tall, warm ? "#f6b95e" : "#3c3766");
    if (warm) {
      box(pen, x, y, wide, tall * 0.55, WARM);
      for (const from of [x, x + wide * 0.76]) box(pen, from, y, wide * 0.24, tall, "#fff0c4");
      if (seed % 3 === 0) shape(pen, "#5b2f52", () => star(pen, x + wide / 2, y + tall * 0.3, 5, wide * 0.24, wide * 0.09, 0, 1.3));
    } else { shape(pen, "rgba(170, 160, 220, 0.3)", () => polygon(pen, [x + 2, y + tall * 0.7, x + wide * 0.7, y + 2, x + wide * 0.95, y + 2, x + 2, y + tall * 0.95])); }
    box(pen, x, y + tall * 0.48, wide, 2.6, frame);
    box(pen, x + wide / 2 - 1.3, y, 2.6, tall, frame);
    box(pen, x - 5, y + tall, wide + 10, 5, frame);
    if (warm && seed % 3 === 1) paintPumpkin(pen, x + wide / 2, y + tall, 0.8, on);
  }

  function paintPumpkin(pen, x, y, size, on) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    if (on) glow(pen, 0, -8, 30, "255, 160, 60", 0.6);
    inkedOn(pen, night("#f08a3c", on, -0.2), () => { oval(pen, -5, -8, 7, 8); oval(pen, 5, -8, 7, 8); }, 2);
    shape(pen, night("#ffa552", on, -0.2), () => oval(pen, 0, -8, 5.4, 8));
    shape(pen, on ? "#fff3a0" : INK, () => { polygon(pen, [-6, -8, -2.6, -8, -4.3, -12]); polygon(pen, [6, -8, 2.6, -8, 4.3, -12]); pen.moveTo(6, -6); pen.arc(0, -6, 6, 0, Math.PI); });
    box(pen, -1.4, -19, 3, 5, night("#5a8a4a", on));
    pen.restore();
  }

  function paintHouse(pen, [left, wide, tall, brick, doorColor], on, seed, home = false) {
    const wall = night(brick, on), stone = night("#efe2cb", on), door = left + wide - 52, half = home ? 31 : 24;
    paintBricks(pen, left, -tall, wide, tall, wall, seed);
    paintBricks(pen, left + 10, -tall + 26, wide * 0.52, tall - 26, lighter(wall, 0.06), seed + 5);
    box(pen, left + 10 + wide * 0.52, -tall + 26, 7, tall - 26, "rgba(20, 10, 40, 0.28)");
    box(pen, left - 5, -tall - 8, wide + 10, 8, lighter(stone, 0.06));                       // the edge on top
    box(pen, left - 2, -tall, wide + 4, 14, night(pick(["#4f6d5e", "#7a4c3c", "#59606c"], seed, 24), on));
    for (let x = left + 4; x < left + wide - 6; x += 17) box(pen, x, -tall + 3, 7, 13, stone);
    for (let k = 0; k < 2; k++) {                                                            // upstairs, then downstairs
      paintWindow(pen, left + 24 + k * 54, -tall + 48, 34, 58, on, hash(seed, 31 + k) < (on ? 0.8 : 0.2), seed + k);
      paintWindow(pen, left + 24 + k * 54, -118, 34, 60, on, hash(seed, 33 + k) < (on ? 0.95 : 0.3), seed + k + 1);
    }
    paintWindow(pen, door - 15, -tall + 48, 30, 54, on, on && seed % 2 === 0, seed + 2);
    box(pen, left, -31, wide, 6, stone);
    for (const x of [26, 80]) box(pen, left + x, -19, 24, 11, night("#5d7385", on));
    // the door, with its stone frame and a lamp beside it
    box(pen, door - half - 7, -136, half * 2 + 14, 106, stone);
    box(pen, door - half, -129, half * 2, 99, home ? "#ffce7a" : night(doorColor, on, -0.12));
    if (home) paintHallway(pen, door, half, doorColor, on);
    else { box(pen, door - 15, -121, 30, 32, on ? "#ffd98a" : "#3c3766"); box(pen, door - 1.4, -121, 2.8, 32, stone); circleDot(pen, door + 15, -76, 3, "#ffd98a"); }
    if (on) glow(pen, door - half - 15, -104, home ? 90 : 44, LAMP, 0.9);
    inkedOn(pen, on ? "#fff1bd" : "#6d6288", () => roundBox(pen, door - half - 20, -112, 10, 15, 4), 2);
    for (let step = 0; step < 3; step++) {
      box(pen, door - half - 12 - step * 5, -30 + step * 10, half * 2 + 24 + step * 10, 10.5, step % 2 ? stone : lighter(stone, 0.12));
      box(pen, door - half - 12 - step * 5, -30 + step * 10, half * 2 + 24 + step * 10, 2.4, lighter(stone, 0.26));
    }
    if (seed % 2 || home) paintPumpkin(pen, door + half + 22, -10, 1.05, on);
    if (!home && seed === 0) paintPumpkin(pen, door - half - 34, 0, 1.2, on);
  }
  const circleDot = (pen, x, y, r, color) => shape(pen, color, () => circle(pen, x, y, r));

  // Doña Meche's kitchen is right above her door. This light never goes off. She lives here only once, so it is a picture of its own.
  function paintHerWindow(pen, x) {
    const stone = night("#efe2cb", true);
    glow(pen, x, -196, 74, LAMP, 0.7);
    box(pen, x - 34, -240, 68, 12, stone);
    box(pen, x - 29, -228, 58, 66, WARM);
    box(pen, x - 29, -188, 58, 26, "#f4bd66");
    for (const side of [-29, 19]) box(pen, x + side, -228, 10, 66, "#fff0c4");
    for (const side of [-34, 29]) box(pen, x + side, -228, 5, 66, stone);
  }

  // The door is wide open: a warm hall, a coat on a hook, a picture on the wall.
  function paintHallway(pen, x, half, doorColor, on) {
    box(pen, x - half, -129, half * 2, 99, "#ffd98a");
    box(pen, x - half, -46, half * 2, 16, "#c98a4b");
    box(pen, x - half + 6, -112, 13, 16, "#e8705a");
    line(pen, x + half - 10, -104, x + half - 10, -72, 9, "#8a4f7d");
    shape(pen, night(doorColor, on, -0.12), () => polygon(pen, [x + half, -129, x + half + 17, -121, x + half + 17, -25, x + half, -30]));
  }

  function paintShop(pen, [left, wide, tall, brick, cloth], on, seed) {
    const wall = night(brick, on), stone = night("#efe2cb", on);
    paintBricks(pen, left, -tall, wide, tall, wall, seed);
    box(pen, left - 5, -tall - 7, wide + 10, 9, stone);
    for (let k = 0; k < 3; k++) paintWindow(pen, left + 26 + k * 66, -tall + 36, 36, 50, on, on && k !== 1, k + 1);
    box(pen, left + 10, -112, wide - 20, 112, night("#5a4038", on));
    box(pen, left + 18, -104, wide - 92, 74, on ? WARM : "#443c6c");
    for (let row = 0; row < 3; row++) {                                                      // bread and sweets in the window
      for (let i = 0; i < 9; i++) shape(pen, mix(pick(["#e2a45c", "#ff9db8", "#fff0c4", "#d98a4b"], i, row), "#2b1b42", on ? 0.05 : 0.6), () => oval(pen, left + 30 + i * 13, -86 + row * 23, 5.4, 4));
      box(pen, left + 18, -82 + row * 23, wide - 92, 2.4, night("#8a6248", on));
    }
    box(pen, left + wide - 64, -104, 42, 104, night("#2f6f68", on));
    box(pen, left + wide - 57, -96, 28, 44, on ? "#ffe3a0" : "#443c6c");
    for (let i = 0; i < 14; i++) shape(pen, night(i % 2 ? "#fff3dc" : cloth, on, -0.1), () => { const x = left + 4 + i * (wide - 8) / 14, w = (wide - 8) / 14; polygon(pen, [x, -128, x + w, -128, x + w, -106, x, -106]); pen.moveTo(x + w, -107); pen.arc(x + w / 2, -107, w / 2, 0, Math.PI); });
    if (on) glow(pen, left + 80, -60, 130, LAMP, 0.35);
  }

  function paintYard(pen, [left, wide], on, seed) {
    const x = left + wide / 2, bark = night("#7a5b48", on);
    pen.lineCap = "round";
    line(pen, x, 0, x - 2, -120, 11, bark);
    for (const [dx, dy, from] of [[-34, -170, -96], [30, -184, -104], [-16, -206, -120], [40, -138, -84], [8, -214, -118]]) line(pen, x - 1, from, x + dx, dy, 4.4, bark);
    for (let i = 0; i < 26; i++) shape(pen, night(pick(["#e8803a", "#d9a03c", "#c8523c"], i, seed), on), () => oval(pen, x - 44 + hash(i, seed + 1) * 90, -214 + hash(i, seed + 2) * 96, 5.6, 3.4));
    for (let k = left + 3; k < left + wide; k += 11) box(pen, k, -46, 2.4, 46, "#241c3f");
    box(pen, left, -42, wide, 3, "#241c3f");
    paintPumpkin(pen, x + 24, 0, 1.1, on);
  }

  // The other side of the street, close to us: neighbors with lights, and small groups who walk. Each one is a picture.
  // Number 3 is number 0 again, but darker: on an upright phone they stand right under you, and you are the bright one.
  function paintNearSide(pen, n) {
    // Only plain costumes here. There is one dinosaur on this street, and somebody holds his hand.
    const big = number => People.make(number, "street", "shoes"), air = { size: 1.42, air: "#33254f", howMuchAir: n === 3 ? 0.5 : 0.2 };
    if (n % 3 === 0) {
      [[96, 6033], [246, 6034]].forEach(([x, number], i) => {
        glow(pen, x + (i ? -20 : 20), -84, 94, LAMP, 0.45);
        People.draw(pen, big(number), i ? "talk" : "stand", x, 0, i, { ...air, flip: i === 1 });
        paintLantern(pen, x + (i ? -25 : 25), -50, 1.15, 1);
      });
      return;
    }
    People.draw(pen, big(6034 + n), "jog", 34, 0, n, air);
    ["hat", n === 1 ? "hat" : "ghost", n === 1 ? "ghost" : "hat", "hat"].forEach((wears, i) => drawKid(pen, { ...big(6036 + n + i), wears, hat: HAT_NAMES[1 + (n + i) % 3], tall: 1.3 - (i % 2) * 0.14 }, 92 + i * 56, (i % 2) * 5, { step: i % 2 ? 0.8 : -0.8 }));
    pen.globalCompositeOperation = "source-atop";
    box(pen, 0, -182, 340, 200, "rgba(51, 37, 79, 0.2)");
  }

  // ---------- putting it all on the screen. cam is the left edge, in steps of the run. G is where people stand ----------

  const groundLine = () => document.body.classList.contains("touching") && view.w > 700 ? 330 : 350;       // the same as in every level

  function drawStreet(b, cam, G, lit, t) {
    const sees = { x: cam, y: 420 - G, w: view.w, h: view.h, sky: view.sky, soil: view.soil }, bottom = view.h + view.soil + 40;
    Art.background(b, sees, "fallNight", t);
    drawHouses(b, cam, G, lit);
    const points = [], from = Math.floor((cam - 60) / 60) * 60;
    for (let x = from; x <= cam + view.w + 60; x += 60) points.push({ x, y: G });
    b.save();
    b.translate(-cam, 0);
    Art.ground(b, points, bottom, "fallNight");
    drawPavement(b, cam, G, lit);
    b.restore();
  }

  // The lit picture shows from the left up to the newest lamp, with a soft end.
  function drawHouses(b, cam, G, lit) {
    const { on, off } = getStreet(), end = lit >= 1 ? view.w + 300 : lit * (view.w + 300);
    if (lit < 1) stampStreet(b, off, cam, G, Math.max(0, end - 300), view.w);
    if (lit > 0) {
      stampStreet(b, on, cam, G, 0, end - 240);
      for (let i = 0; i < 6; i++) { b.globalAlpha = 1 - (i + 1) / 7; stampStreet(b, on, cam, G, Math.max(0, end - 240 + i * 40), end - 200 + i * 40); }
      b.globalAlpha = 1;
    }
    if (lit <= 0 || lit >= 1) return;
    const n = Math.floor((cam + START + end - 150) / LAMP_GAP), [x, y] = lampAt(((n % 30) + 30) % 30);
    glow(b, n * LAMP_GAP + 30 - START - cam, G + y, 86, LAMP, 1);                            // only the newest lamp glows
    return x;
  }

  // Copies the street from x1 to x2 of the screen.
  function stampStreet(b, picture, cam, G, x1, x2) {
    x1 = Math.max(0, x1);
    x2 = Math.min(view.w, x2);
    const sharp = picture.width / TILE;
    while (x1 < x2 - 0.01) {
      const at = (((cam + START + x1) % TILE) + TILE) % TILE, wide = Math.min(TILE - at, x2 - x1);
      b.drawImage(picture, at * sharp, 0, wide * sharp, picture.height, x1, G - FLOOR, wide + 0.4, TALL);
      x1 += Math.max(0.5, wide);
    }
  }

  // Warm spots under the lights, a white line in the middle of the street, and leaves. In steps of the run.
  function drawPavement(b, cam, G, lit) {
    const right = cam + view.w, bottom = view.h + view.soil;
    b.fillStyle = "rgba(255, 190, 100, 0.13)";
    b.beginPath();
    for (let n = Math.floor((cam + START) / TILE); n <= (right + START) / TILE; n++) for (const [x] of ALONG) {
      const at = n * TILE + x - START;
      if (at > cam - 90 && at < Math.min(right + 90, cam + lit * (view.w + 300) - 100)) { oval(b, at, G + 30, 70, 11); oval(b, at, G + 30, 40, 6.4); }
    }
    b.fill();
    b.fillStyle = "rgba(196, 186, 221, 0.2)";
    if (bottom > G + 230) for (let x = Math.floor(cam / 110) * 110; x < right; x += 110) b.fillRect(x, G + 212, 62, 7);
    for (let i = Math.floor(cam / 74); i < right / 74; i++) {
      const y = G + 24 + hash(i, 51) * Math.min(300, bottom - G - 60);
      b.fillStyle = pick(["#a5603c", "#b98238", "#8c4a4a"], i, 52);
      b.beginPath();
      b.ellipse(i * 74 + hash(i, 53) * 60, y, 6, 3, hash(i, 54) * 3, 0, TAU);
      b.fill();
    }
  }

  // They are closer than the line, so they slide by faster. The groups walk slowly, and bob a little.
  // street.walk: how many seconds they walk already. The rooms and the run count on together, so nobody jumps when one ends.
  function drawNearSide(b, cam, G, howMuch = 1) {
    if (view.sky + view.h + view.soil > view.w * 1.1) return drawNearLights(b, cam, G, howMuch);
    const { nearSide, walk } = getStreet(), y = G + Math.max(118, Math.min(270, (view.h + view.soil - groundLine()) * (view.soil > 60 ? 0.58 : 0.68))), slide = cam * (calmMotion ? 1 : NEAR_SPEED);
    b.save();
    b.globalAlpha = howMuch;
    for (const n of [1, 2, 0]) {
      const gap = n ? 1720 : 860, walked = n ? walk * 24 : 0, from = n * 860 - 400 - (n ? 390 : 0);             // n 0 stands still
      for (let i = Math.floor((slide - walked - from - 340) / gap); i * gap + from + walked - slide < view.w; i++) b.drawImage(nearSide[n], i * gap + from + walked - slide, y - 182 - (n ? Math.abs(Math.sin(walk * 4 + i + n)) * 3 : 0), 340, 200);
    }
    b.restore();
  }

  // An upright phone: only the neighbors who stand there with a light, a bit smaller. Their feet are over the Jump button,
  // nobody walks into them, and in the slow end, where the picture comes closer, the edge cuts nobody.
  const NEAR_LIGHTS = { under: 156, big: 0.8, gap: 700, from: 330 };
  function drawNearLights(b, cam, G, howMuch) {
    const picture = getStreet().nearSide[3], { under, big, gap, from } = NEAR_LIGHTS, slide = cam * (calmMotion ? 1 : NEAR_SPEED);
    b.save();
    b.globalAlpha = howMuch;
    for (let i = Math.floor((slide - from - 340) / gap); i * gap + from - slide < view.w; i++) b.drawImage(picture, i * gap + from - slide, G + under - 182 * big, 340 * big, 200 * big);
    b.restore();
  }

  function drawShade(b, x, y, wide) { b.fillStyle = "rgba(24, 14, 46, 0.36)"; b.beginPath(); b.ellipse(x, y + 1, wide, wide * 0.24, 0, 0, TAU); b.fill(); }


  // ==========================================================
  //  3. COSTUMES AND HATS
  //  A kid is 54 steps tall. 0, 0 is the floor between the feet.
  // ==========================================================

  function tube(b, x1, y1, x2, y2, wide, color) { line(b, x1, y1, x2, y2, wide + 4.2, INK); line(b, x1, y1, x2, y2, wide, color); }

  const polygonOn = (b, dots) => { for (let i = 0; i < dots.length; i += 2) b.lineTo(dots[i], dots[i + 1]); };

  function drawLegs(b, step, color, shoe = "#2f2a3a") {
    for (const side of [-1, 1]) {
      const x = side * 4.4 + side * step * 6.4, up = Math.max(0, side * step) * 4;
      tube(b, side * 4, -13, x, -4 - up, 5, side < 0 ? darker(color, 0.14) : color);
      inkedOn(b, shoe, () => oval(b, x + 1.8, -2.6 - up, 5.2, 3), 1.8);
    }
  }

  function drawFace(b, kid, serious) {
    inkedOn(b, kid.skin, () => circle(b, 0, -41, 12));
    b.fillStyle = "rgba(228, 90, 90, 0.28)";
    b.beginPath();
    oval(b, -2.4, -36.6, 2.8, 1.8);
    oval(b, 8.8, -36.6, 2.2, 1.8);
    b.fill();
    b.fillStyle = INK;
    b.beginPath();
    circle(b, 0.2, -41, 1.75);
    circle(b, 7.6, -41, 1.75);
    b.fill();
    b.beginPath();
    if (serious) { b.moveTo(1.4, -34.6); b.lineTo(6.4, -34.6); b.moveTo(-2.6, -45.4); b.lineTo(2, -44.2); b.moveTo(10, -45.4); b.lineTo(6, -44.2); }
    else b.arc(4, -37.4, 3.3, 0.2, Math.PI - 0.2);
    b.lineWidth = 1.7;
    b.strokeStyle = INK;
    b.stroke();
  }

  function drawHair(b, kid) {
    inkedOn(b, kid.hair, () => { b.moveTo(-13.4, -36); b.arc(0, -41.4, 13.4, Math.PI * 0.9, Math.PI * 1.96); b.quadraticCurveTo(6, -49, -3, -47); b.quadraticCurveTo(-9, -45, -13.4, -36); }, 1.8);
    if (kid.hairdo === "bun") inkedOn(b, kid.hair, () => circle(b, -3, -57, 5.4), 1.8);
  }
  function drawHairBehind(b, kid) {
    if (kid.hairdo === "long" || kid.hairdo === "tail") inkedOn(b, kid.hair, () => roundBox(b, -14, -46, 22, 26, 9), 1.8);
    if (kid.hairdo === "curls") inkedOn(b, kid.hair, () => { for (const [x, y] of [[-12, -44], [-12, -35], [9, -50], [0, -54], [-8, -51]]) circle(b, x, y, 6); }, 1.8);
    if (kid.hairdo === "braids") for (const side of [-1, 1]) tube(b, side * 10, -38, side * 13, -22, 4.4, kid.hair);
  }

  // The arm in front, with the bag for the sweets: a small paper pumpkin.
  function drawBagArm(b, color, skin, step) {
    const x = 13 - step * 2, y = -17;
    tube(b, 7.6, -26, x, y, 4.6, color);
    b.beginPath();
    b.arc(x, y + 5, 5, Math.PI, TAU);
    b.lineWidth = 1.6;
    b.strokeStyle = INK;
    b.stroke();
    inkedOn(b, "#ff9440", () => roundBox(b, x - 6.4, y + 4, 12.8, 10.4, 4.6), 1.9);
    b.fillStyle = INK;
    b.fillRect(x - 3.4, y + 7, 2, 2);
    b.fillRect(x + 1.6, y + 7, 2, 2);
    b.fillRect(x - 2.4, y + 10.8, 5, 1.4);
    inkedOn(b, skin, () => circle(b, x, y, 2.7), 1.6);
  }

  const WEARS = {
    // two kids who picked the same hat as you
    hat(b, kid, step) {
      const hat = kid.hat || "cat";
      if (hat !== "sheet") drawHairBehind(b, kid);
      drawLegs(b, step, kid.bottom);
      tube(b, -7.6, -26, -12 + step * 3, -16, 4.6, darker(kid.top, 0.12));
      inkedOn(b, kid.top, () => roundBox(b, -9.4, -31, 18.8, 20, 6.4));
      drawFace(b, kid);
      drawHair(b, kid);
      if (hat !== "sheet") drawBagArm(b, kid.top, kid.skin, step);
      drawHat(b, hat, 0, -41);
      if (hat === "sheet") drawBagArm(b, "#f6f2ff", kid.skin, step);
    },

    // Xavier. He will tell you about it.
    tamal(b, kid, step) {
      const husk = "#f1dfae", shade = "#c9a45e";
      inkedOn(b, "#e2c886", () => { b.moveTo(-12, -26); b.quadraticCurveTo(-21, -42, -17, -57); polygonOn(b, [-10.6, -53, -6.4, -63, -0.6, -55.6, 6, -64.6, 9.6, -54.6, 17, -58]); b.quadraticCurveTo(20, -42, 13, -26); b.closePath(); }, 2.4);      // the open end of the husk, all around his head
      for (const [x1, x2, y] of [[-12, -14.6, -52], [-8, -8, -56], [8, 8, -56], [13, 14.6, -52]]) line(b, x1, -32, x2, y, 1.3, shade);
      drawLegs(b, step, kid.bottom);
      drawFace(b, kid);
      drawHair(b, kid);
      tube(b, -11, -22, -16, -15 + step * 2, 4.4, kid.top);
      inkedOn(b, husk, () => { b.moveTo(-10, -31); b.quadraticCurveTo(-17, -20, -13, -8); b.lineTo(-8, -5); b.lineTo(-4, -9); b.lineTo(0, -4.4); b.lineTo(5, -9); b.lineTo(9, -5); b.lineTo(13, -8); b.quadraticCurveTo(17, -20, 11, -31); b.quadraticCurveTo(0, -25, -10, -31); }, 2.4);
      for (const dx of [-8, -3.4, 2, 7]) line(b, dx * 0.8, -26, dx, -11, 1.3, shade);
      inkedOn(b, "#d9b260", () => roundBox(b, -15.6, -20.4, 31.4, 4.8, 2.2), 1.8);                    // tied with a strip of husk
      inkedOn(b, "#d9b260", () => { polygon(b, [0, -18, -8, -24, -7, -14]); polygon(b, [0, -18, 8, -24, 7, -14]); }, 1.8);
      drawBagArm(b, kid.top, kid.skin, step);
    },

    // Very serious about it.
    dinosaur(b, kid, step) {
      const green = "#5fb06a", deep = "#3f8a57", spike = "#ff9a3c";
      inkedOn(b, green, () => { b.moveTo(-6, -22); b.quadraticCurveTo(-18, -12, -27, -13 - step * 2); b.quadraticCurveTo(-22, -4, -6, -7); b.closePath(); });
      inkedOn(b, spike, () => { polygon(b, [-24, -14, -21, -21, -17, -15]); polygon(b, [-17, -16, -13, -25, -9, -19]); polygon(b, [-15, -31, -20, -38, -13, -41]); polygon(b, [-14, -42, -17, -51, -9, -50]); polygon(b, [-8, -51, -6, -61, 1, -54]); }, 1.8);
      drawLegs(b, step, green, deep);
      tube(b, -7.6, -26, -13, -19, 4.8, deep);
      inkedOn(b, green, () => roundBox(b, -10.4, -32, 20.8, 22, 8));
      shape(b, "#e8f2b4", () => oval(b, 2, -20, 5.6, 8.4));
      inkedOn(b, green, () => circle(b, -0.6, -42, 15));
      drawFace(b, { skin: kid.skin }, true);
      b.beginPath();
      for (let i = 0; i < 5; i++) polygon(b, [-7 + i * 4.2, -52.4 + Math.abs(i - 2.4) * 1.3, -2.8 + i * 4.2, -52.4 + Math.abs(i - 1.4) * 1.3, -4.9 + i * 4.2, -48]);
      b.fillStyle = "#fffdf4";
      b.fill();
      for (const x of [-6, 5]) { inkedOn(b, green, () => circle(b, x, -56, 4.2), 1.8); shape(b, INK, () => circle(b, x + 1, -56, 1.7)); }
      drawBagArm(b, green, kid.skin, step);
    },

    taco(b, kid, step) {
      drawHairBehind(b, kid);
      drawLegs(b, step, kid.bottom);
      tube(b, -10, -24, -19, -17 + step * 2, 4.6, kid.top);
      inkedOn(b, "#d99a34", () => { b.moveTo(-21, -9); b.quadraticCurveTo(-21, -37, -1, -37); b.quadraticCurveTo(19, -37, 19, -9); b.closePath(); });
      inkedOn(b, "#7cc454", () => { for (let i = 0; i < 7; i++) circle(b, -17.6 + i * 5.7, -25 - Math.sin((i + 0.5) / 7 * Math.PI) * 9.4, 4.6); }, 1.8);
      for (let i = 0; i < 5; i++) inkedOn(b, i % 2 ? "#ffe9a0" : "#e8503f", () => circle(b, -12 + i * 5.7, -27 - Math.sin((i + 1) / 6 * Math.PI) * 6, 2.7), 1.5);
      drawFace(b, kid);
      drawHair(b, kid);
      inkedOn(b, "#f7c65a", () => { b.moveTo(-20, -6); b.quadraticCurveTo(-20, -28, 0, -28); b.quadraticCurveTo(20, -28, 20, -6); b.quadraticCurveTo(0, -2, -20, -6); }, 2.4);
      for (const [x, y] of [[-12, -12], [-5, -20], [3, -11], [10, -17], [-2, -7], [13, -9]]) shape(b, "#dd9c36", () => oval(b, x, y, 2, 1.3));
      drawBagArm(b, kid.top, kid.skin, step);
    },

    // A very small ghost.
    ghost(b, kid, step) {
      drawLegs(b, step, kid.bottom, "#ff5d8f");
      drawHat(b, "sheet", 0, -41);
      drawBagArm(b, "#f6f2ff", kid.skin, step);
    },

    // The smallest one: a paper crown, and a princess dress over a winter coat.
    princess(b, kid, step) {
      const coat = "#4c86c6", dress = "#ff8fb8";
      drawHairBehind(b, kid);
      drawLegs(b, step, "#6a4a86", "#7a4c3c");
      tube(b, -8, -26, -14, -18, 7, darker(coat, 0.1));
      inkedOn(b, coat, () => roundBox(b, -11, -32, 22, 18, 7));
      inkedOn(b, dress, () => { b.moveTo(-8.4, -27); b.lineTo(8.4, -27); b.lineTo(8, -20); b.quadraticCurveTo(15, -13, 16, -6); b.quadraticCurveTo(10, -9, 5.4, -5); b.quadraticCurveTo(0, -9, -5.4, -5); b.quadraticCurveTo(-10, -9, -16, -6); b.quadraticCurveTo(-15, -13, -8, -20); b.closePath(); });
      for (const [x, y] of [[-9, -11], [0, -13], [9, -11], [-4, -17], [5, -17.4]]) shape(b, "#fff3c0", () => star(b, x, y, 4, 2.6, 1, 0));
      line(b, -8, -20.4, 8, -20.4, 2, "#ffd23f");
      tube(b, 8, -26, 13.4, -17, 7, coat);
      inkedOn(b, kid.skin, () => circle(b, 14, -14.6, 2.8), 1.6);
      drawFace(b, kid);
      drawHair(b, kid);
      inkedOn(b, "#ffb3cf", () => roundBox(b, -9, -32.6, 19, 6, 3), 1.8);                     // a scarf, because it is cold
      drawHat(b, "crown", 0, -41);
    }
  };

  function drawKid(b, kid, x, y, { size = 1, step = 0, turn = 1, flip = false } = {}) {
    const big = size * kid.tall;
    b.save();
    b.translate(x, y);
    b.scale((flip ? -1 : 1) * (Math.abs(turn) < 0.08 ? 0.08 : turn) * big, big);
    b.lineCap = b.lineJoin = "round";
    WEARS[kid.wears](b, kid, step);
    b.restore();
  }

  // ---------- the four hats ----------
  // They are the hats of neighbors.js, so your hat and the hats of the two kids are the same. x, y is the middle of a head.

  const KID_HEAD = 0.25;                                     // a kid's head is a quarter as big as a head on the hero page

  function drawHat(b, id, x, y, size = KID_HEAD, turn = 0) {
    if (!HATS[id]) return;
    b.save();
    b.translate(x, y);
    b.rotate(turn);
    b.scale(size, size);
    b.lineCap = b.lineJoin = "round";
    HATS[id](b);
    b.restore();
  }

  // One sweet in its paper.
  function drawSweet(b, x, y, size, color, turn = 0) {
    b.save();
    b.translate(x, y);
    b.rotate(turn);
    b.scale(size, size);
    inkedOn(b, lighter(color, 0.3), () => { polygon(b, [-4, 0, -10, -5, -10, 5]); polygon(b, [4, 0, 10, -5, 10, 5]); }, 1.6);
    inkedOn(b, color, () => oval(b, 0, 0, 5.8, 4.8), 1.8);
    line(b, -2, -2.6, 1, -2.6, 1.4, "#ffffff");
    b.restore();
  }


  // ==========================================================
  //  4. A HAT ON ANY HERO
  //  In the rooms drawPerson puts it on, in the run puppet.js does it.
  // ==========================================================

  // You, with the whistle around your neck, and your hat.
  function drawYou(b, pose, x, y, t, size, hat, more = {}) {
    drawShade(b, x, y, 26 * size);
    drawPerson(b, "you", pose, x, y, t, { size, whistle: true, hat, ...more });
  }

  // The middle of your head when you stand there. The hat flies to it.
  function yourHead(x, y, size) {
    const one = heroNow(), big = size * HERO_SIZE, tall = one.size || 64;
    if (one.noArms) return { x, y: y - tall * 0.5 * big, size: tall * 0.0047 * big };
    const spot = headSpot(one), page = big * tall / PAGE;
    return { x: x + (spot.x - 200) * page, y: y + (spot.y - PAGE_FLOOR) * page, size: spot.size * page };
  }

  // A flipbook and the wooden top have no pieces. In a run their hat and whistle hang at the same places as in the rooms.
  function wearOnTop(b, one, hat, h) {
    const tall = one.size || 64;
    drawHat(b, hat, h.x, h.y - tall * 0.5, tall * 0.0047);
    b.translate(h.x - tall * 0.03, h.y - tall * 0.2);
    b.scale(0.14, 0.14);
    HOLDS.list.whistle(b);
  }


  // ==========================================================
  //  5. THE LINE
  //  Everybody holds on to a long rope that you can not see.
  //  You pull, and the first one comes, and then the next.
  // ==========================================================

  // spots: where everybody waits until the rope is tight.
  function newLine(spots, hat, without = []) {
    KIDS.girl.hat = KIDS.pal.hat = hat;
    return LINE.filter(one => !without.includes(one.id)).map(one => ({ ...one, x: spots(one), y: 0, pace: 0, phase: one.far * 0.3, flip: false, hop: 0, turn: 1 }));
  }

  function moveTo(one, x, dt) {
    const step = x - one.x;
    one.x = x;
    if (Math.abs(step) > 60) return;                         // that was a jump of the picture, not a walk
    one.pace += ((dt ? Math.abs(step) / dt : 0) - one.pace) * Math.min(1, dt * 12);
    one.phase += Math.abs(step) * 0.14;
    if (Math.abs(step) > 0.04) one.flip = step < 0;
  }

  // Draws one person of the line. x and y are on the screen.
  function drawOne(b, one, x, y, t, size = 1, hand = null) {
    const walks = one.pace > 9, hop = one.hop * size;
    drawShade(b, x, y, (one.big ? 20 : 14) * size * (1 - Math.min(0.5, one.hop / 160)));
    if (!one.big) return drawKid(b, KIDS[one.id], x, y - hop, { size, step: walks ? Math.sin(one.phase) * Math.min(1, one.pace / 70) : 0, turn: one.turn, flip: one.flip });
    drawPerson(b, BIG[one.id], (walks ? "walk" : hand ? "hold" : "stand") + (hand ? "Hand" : ""), x, y - hop, t + one.far, { size, flip: one.flip, hand });
  }

  // Always hand in hand: the boy in the dinosaur hat and his aunt, and the smallest one and the neighbor at the end.
  const HELD_BY = { dino: "tia", princess: "back" }, SLEEVE = { dino: "#5fb06a", princess: "#4579b4" };

  // Where the two hands meet. from is the place of the kid, to is the place of the grown-up.
  const handsMeet = (from, to, size) => ({ x: between(from[0], to[0], 0.42), y: from[1] - 27 * size });

  // The arm of the kid, up to the big hand.
  function drawKidArm(b, id, x, y, size, hand) {
    const side = hand.x < x ? -1 : 1;
    b.lineCap = "round";
    tube(b, x + side * 7 * size, y - 24 * KIDS[id].tall * size, hand.x, hand.y, 4.6 * size, SLEEVE[id]);
    inkedOn(b, KIDS[id].skin, () => circle(b, hand.x, hand.y, 3 * size), 1.8 * size);
  }

  // place(one) says where somebody is on the screen: [x, y, size]. Grown-ups are painted first, so nobody ever hides a kid.
  const PAINT_ORDER = ["dad", "tia", "back", "princess", "pal", "ghost", "taco", "dino", "girl", "xavier"];
  function drawLine(b, line, t, place) {
    const spot = one => { const [x, y, size] = place(one); return [x, y - one.hop * size, size]; };
    for (const id of PAINT_ORDER) {
      const one = line.find(two => two.id === id);
      if (!one) continue;
      const [x, y, size] = place(one), other = line.find(two => two.id === HELD_BY[one.id] || HELD_BY[two.id] === one.id);
      const near = other && Math.abs(spot(other)[0] - spot(one)[0]) < 46 * size;
      const hand = near && (one.big ? handsMeet(spot(other), spot(one), size) : handsMeet(spot(one), spot(other), size));
      drawOne(b, one, x, y, t, size, hand);
      if (hand && !one.big) drawKidArm(b, one.id, x, y - one.hop * size, size, hand);
    }
  }


  // ==========================================================
  //  6. THE ROOM "THE LIGHTS"
  // ==========================================================

  const TOP = -START;                                        // the top of the street, in steps of the run
  const doorX = lot => doorOf(lot) - START;                  // where a door is, in steps of the run
  const PORCHES = [{ id: "back", lot: 4, side: -1 }, { id: "left", lot: 6, side: 1 }];

  // Where everything stands in this window. near: the row where you are. lane: where the kids walk, with room for your light between them.
  function stage(room) {
    const { bottom, wide, upright } = room.box, G = groundLine(), below = bottom - G;
    const spots = upright ? { near: G + below * 0.82, lane: G + below * 0.27, size: Math.min(1.9, below / 250), kids: 1.36, you: wide * 0.27, beside: wide * 0.54 }
                          : { near: G + below * 0.92, lane: G + below * 0.17, size: 1.12, kids: 1, you: wide * 0.3, beside: wide * 0.72 };
    return { G, wide, ...spots };
  }

  // The others in your row. where (0 is the left edge of the picture, 1 the right edge), and who.
  const ROW = { upright: [[0.015, 6003], [0.79, 6007], [1.0, 6011]], wide: [[0.03, 6003], [0.165, 6007], [0.435, 6011], [0.575, 6015], [0.86, 6017], [0.985, 6018]] };

  const tableY = at => at.near + (at.size > 1.5 ? 6 : 2);
  const hatAt = (at, i) => ({ x: at.wide / 2 + (i - 1.5) * Math.min(150, at.wide * 0.228), y: tableY(at) - 44 * at.size });

  function wearHat(room, id) {
    const { my } = room;
    if (my.hat === id) return;
    Object.assign(my, { hat: id, hatAt: room.time });
    KIDS.girl.hat = KIDS.pal.hat = id;
    boxes.fall.hat = id;
    keepBox("fall");
  }

  function comeDown(room, id) {
    const { my } = room;
    if (id === "notToday") { my.notToday = my.notToday || room.time; return; }
    if (!my.down[id]) my.down[id] = room.time;
  }
  // The neighbor in the green door says it, in a bubble of her own. The words on top wait until she is done. That is all, and nobody asks twice.
  const STAYS_HOME = "Not today.", TALKS = 3;                // what she says, and for how many seconds you see it
  function staysHome(room) {
    room.my.saidNo = room.time;
    room.say("");
    room.later(TALKS, () => room.say("That's okay."));
  }

  // Her bubble hangs next to the window of Doña Meche, and the tail goes down to the head in the door. So everybody sees who said it.
  const HER_LETTERS = 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  function drawStaysHome(b, room, G) {
    const since = room.time - room.my.saidNo;
    if (!room.my.saidNo || since > TALKS) return;
    const x = doorX(MECHE) - room.my.cam, letters = Math.max(17 / view.scale, 24), tall = letters * 1.3 + 14;      // as big as the words on top
    b.save();
    b.globalAlpha = part01(since * 6) * part01((TALKS - since) * 6);
    b.font = "bold " + letters + HER_LETTERS;
    b.textAlign = "center";
    b.textBaseline = "alphabetic";
    b.lineJoin = "round";
    const wide = b.measureText(STAYS_HOME).width + 32, right = x - 36, low = G - 148;
    b.beginPath();
    roundBox(b, right - wide, low - tall, wide, tall, 14);
    b.moveTo(right - 34, low - 1);
    b.lineTo(x - 15, G - 118);
    b.lineTo(right - 12, low - 1);
    b.lineWidth = 7;
    b.strokeStyle = INK;
    b.stroke();
    b.fillStyle = "#fff4e1";
    b.fill();
    b.fillStyle = INK;
    b.fillText(STAYS_HOME, right - wide / 2, low - tall / 2 + letters * 0.36);
    b.restore();
  }
  const isDown = (room, id) => room.my.down[id] ? smooth((room.time - room.my.down[id]) / 1.5) : 0;

  // How the first part ends: the light is up, the kids are on their way.
  function endsAt(my, goal) { Object.assign(my, goal); }

  addRoom("fallLights", {
    chapter: "fall", name: "The lights", calm: true, quiet: true, music: null, place: "villita",

    start(room) {
      const wide = room.box.wide;
      return { hat: "", hatAt: -9, street: getStreet(), lit: 0, peek: 0, gray: GRAY, cam: TOP, lead: TOP + Math.min(330, wide * 0.5), up: 0, tapped: 0, end: 0, down: {}, notToday: 0, saidNo: 0, table: 1,
               line: newLine(one => TOP + 26 + (351 - one.far) * Math.min(0.86, wide * 0.5 / 351), boxes.fall.hat || "cat", ["princess", "back"]) };
    },

    beats: [
      // 0: pick a hat
      { hand: "tap", say: "Tap a hat to wear.", spots: room => HAT_NAMES.map((id, i) => ({ id, ...hatAt(stage(room), i), size: Math.min(62, room.box.wide * 0.105) })),
        each: wearHat, done: room => wearHat(room, room.my.hat || boxes.fall.hat || "cat") },
      // two kids picked the same one, and are thrilled about it
      { seconds: 2.2, slow: true, run(room, s) { room.my.table = 1 - smooth(s / 0.8); for (const one of room.my.line) if (KIDS[one.id] && KIDS[one.id].wears === "hat") one.hop = s > 0.7 ? Math.abs(Math.sin((s - 0.7) * 5.2)) * 17 : 0; },
        done(room) { room.my.table = 0; for (const one of room.my.line) one.hop = 0; } },
      // 1: nobody moves
      { say: "Tonight is Halloween. And families are afraid to go out." },
      // 2: small lights go on, one after another
      { say: "Look! Neighbors, all the way down the street.", run(room, s, dt) { const { my } = room; my.lit = part01(my.lit + dt / LIGHTS_ON); my.gray = Math.min(my.gray, between(GRAY, 0.26, my.lit)); }, done: room => endsAt(room.my, { lit: 1, gray: 0.26 }) },
      // 3: hold your light up
      { hand: "hold", seconds: 3.4, say: "Hold your light up. They'll walk right through.",
        run(room, s, dt) { const { my } = room; my.up = Math.max(my.up, smooth(room.together ? 1 - room.together / 1.6 : room.ring * 1.8)); my.tapped += ((room.finger ? 0.32 : 0) - my.tapped) * Math.min(1, dt * (room.finger ? 26 : 5)); if (my.up > 0.4) my.lead = Math.min(TOP + room.box.wide * 0.62, my.lead + 78 * dt); },
        done: room => endsAt(room.my, { up: 1, tapped: 0, gray: 0.2 }) },
      // 4: the grown-ups watch the street
      { say: "The grown-ups watch the street. So the kids can watch the candy.", run(room, s, dt) { const { my } = room; my.cup = smooth((s - 0.6) / 0.8); my.lead = Math.min(TOP + room.box.wide * 0.72, my.lead + 78 * dt); }, done: room => endsAt(room.my, { cup: 1 }) },
      // 5: costumes pass, and sweets drop into the bags
      { say: "A dinosaur and a taco! And a very small ghost.", run(room, s, dt) { walkOn(room, dt); room.my.sweets = s; }, done: room => { endsAt(room.my, { sweets: 0, gray: 0.1 }); walkOn(room, 99); } },
      // 6: wave, and they come down
      { hand: "tap", times: 2, say: "Doña Meche has candy. And opinions about every costume.",
        spots: room => porchSpots(room),
        each(room, id) { if (id === "notToday") { room.count--; staysHome(room); } comeDown(room, id === "anywhere" ? "back" : id); },
        done(room) { for (const one of PORCHES) comeDown(room, one.id); comeDown(room, "notToday"); room.my.gray = 0.05; } },
      // 7: no words. Don Beto takes your light, and nods toward the kids
      { seconds: 7, slow: true, start: room => { room.my.waved = room.time; lastTwo(room); }, run(room, s) { Object.assign(room.my, { beto: s, end: smooth((s - 4.4) / 2) }); }, 
        done(room) { endsAt(room.my, { beto: 7, end: 1, peek: 0, cam: 0 }); for (const one of room.my.line) Object.assign(one, { y: 0, away: false }); } }
    ],

    step(room, dt) {
      const { my } = room, beat = room.beat;
      my.cup = my.cup || 0;
      my.street.walk += dt;
      if (beat.run) beat.run(room, room.beatTime, dt);
      if (room.beatNow > 6) {                                  // on a narrow phone we look a bit to the right, so the last porch fits, and then back
        const goal = my.end ? 0 : Math.max(0, doorX(PORCHES[1].lot) + 64 - room.box.wide);
        my.cam = my.peek = my.peek + Math.max(-60 * dt, Math.min(60 * dt, goal - my.peek));
      }
      const tight = stage(room).kids;
      for (const one of my.line) {
        if (one.porch && !my.end) { if (one.id === "princess") comeOut(one, my.beto || 0, dt); continue; }
        const goal = my.end ? FRONT - one.far : Math.max(one.x, my.lead - one.far * tight);
        moveTo(one, my.end ? one.x + Math.max(-215 * dt, Math.min(215 * dt, goal - one.x)) : goal, dt);
        if (my.end && Math.abs(goal - one.x) < 1) one.flip = false;              // ready to go
      }
    },

    draw(b, room, t) {
      const { my } = room, at = stage(room), { G } = at, cam = my.cam, end = my.end, { left, top, wide, tall } = room.box;
      drawStreet(b, cam, G, my.lit, t);
      b.globalAlpha = 1 - end;
      room.painted(b, "last light", pen => paintLastLight(pen, room.box, G));                 // the sky is still a little red, low down
      b.globalAlpha = 1;
      drawPorches(b, room, at, t);
      if (my.gray > 0.01) { b.fillStyle = "rgba(92, 92, 118, " + my.gray * 0.72 + ")"; b.fillRect(left, top, wide, tall); }
      drawStaysHome(b, room, G);
      drawLine(b, my.line.filter(one => !one.away), my.lit ? t : 1, one => one.porch ? [one.x - cam, G - one.y, 1] : [one.x - cam, between(at.lane + (one.far % 3) * 3, G, end), between(at.kids, 1, end)]);
      if (my.sweets) drawSweets(b, my, at, t);
      if (end) drawNearSide(b, cam, G, end);
      drawNearRow(b, room, at, t);
    }
  });

  // The kids go on down the street, and the picture goes with them.
  function walkOn(room, dt) {
    const { my, box } = room, tight = stage(room).kids;
    my.lead = Math.min(Math.max(box.wide * 0.5 + 200 * tight, box.wide * 0.62), my.lead + 142 * dt);
    my.cam = Math.min(0, Math.max(my.cam, my.lead - box.wide * 0.8));
    if (dt > 9) my.cam = 0;
  }

  function paintLastLight(pen, { left, top, wide, bottom }, G) {
    const light = pen.createLinearGradient(0, G - 330, 0, G - 40);
    light.addColorStop(0, "rgba(224, 112, 90, 0)");
    light.addColorStop(0.62, "rgba(224, 112, 90, 0.2)");
    light.addColorStop(1, "rgba(224, 112, 90, 0)");
    pen.fillStyle = light;
    pen.fillRect(left, G - 330, wide, 290);
    const dark = pen.createLinearGradient(0, G + 60, 0, bottom);                             // the street gets darker toward you, so you stand out
    dark.addColorStop(0, "rgba(28, 18, 52, 0)");
    dark.addColorStop(1, "rgba(28, 18, 52, 0.5)");
    pen.fillStyle = dark;
    pen.fillRect(left, G + 60, wide, bottom - G - 60);
    return top;
  }

  // ---------- the porches: who waits there, and who comes down ----------

  function porchSpots(room) {
    const { G } = stage(room), { my } = room, size = 46;
    const list = PORCHES.filter(one => !my.down[one.id]).map(one => ({ id: one.id, x: doorX(one.lot) - my.cam, y: G - 74, size }));
    return my.notToday ? list : [...list, { id: "notToday", x: doorX(MECHE) - my.cam, y: G - 74, size }];
  }

  // The neighbor from the first porch goes with the line. A door opens, and the smallest one comes down the steps to that hand.
  const PORCH = doorX(4), COMES_OUT = 2.6, AT_THE_HAND = PORCH - 19;

  function lastTwo(room) {
    if (room.my.line.length === LINE.length) return;
    const two = newLine(one => one.big ? PORCH - 46 : PORCH, room.my.hat).filter(one => ["princess", "back"].includes(one.id));
    room.my.line.push(...two.map(one => ({ ...one, porch: true, away: !one.big, y: one.big ? 0 : 30 })));
  }

  function comeOut(one, s, dt) {
    one.away = s < COMES_OUT;                                // not there yet
    moveTo(one, between(PORCH, AT_THE_HAND, smooth((s - COMES_OUT - 0.3) / 1.3)), dt);
    one.y = 30 * (1 - smooth((s - COMES_OUT - 0.3) / 1.2));
    if (s > COMES_OUT + 1.7) one.flip = false;
  }

  // How much of the light is here already? It comes from the left. x is a place on the screen.
  const lightAt = (room, x) => part01((room.my.lit * (view.w + 300) - 60 - x) / 180);

  function drawPorches(b, room, { G }, t) {
    const { my } = room, waves = room.beatNow === 7;
    for (const { id, lot, side } of PORCHES) {
      const down = isDown(room, id), x = doorX(lot) - my.cam, [lampX, lampY] = lampAt(Math.floor(doorOf(lot) / LAMP_GAP));
      if (x < -120 || x > room.box.wide + 120) continue;
      if (down < 1) paintLamp(b, lampX - START - my.cam, G + lampY, false);                 // the one lamp that is still off
      if (down > 0.6) glow(b, lampX - START - my.cam, G + lampY, 80, LAMP, Math.max(0, 1.6 - (room.time - my.down[id]) * 0.4));
      const at = x + side * down * 46, up = 30 * (1 - smooth(down * 1.3)), goes = id === "back" && my.waved;
      b.save();
      b.globalAlpha = lightAt(room, x);                      // you see them when the lights go on
      if (!goes) drawPerson(b, BIG[id], down > 0 && down < 1 ? "walk" : down ? "stand" : waves ? "wave" : "stand", at, G - up, t + lot, { size: 1, flip: side < 0 });
      b.globalAlpha *= goes ? 1 - my.end : 1;                // this light stays here
      if (down > 0.7) paintLantern(b, at + side * 17, G - up - 34, 0.8, 1);
      b.restore();
    }
    drawOpenDoor(b, PORCH - my.cam, G, my.beto || 0);
    drawHerHouse(b, room, doorX(MECHE) - my.cam, G, t);
  }

  function drawOpenDoor(b, x, G, s) {
    const open = Math.min(smooth((s - COMES_OUT + 0.5) / 0.4), 1 - smooth((s - COMES_OUT - 1.6) / 0.5));
    if (open <= 0) return;
    b.save();
    b.translate(0, G);
    b.globalAlpha = open;
    glow(b, x, -80, 90, LAMP, 0.6);
    paintHallway(b, x, 24, LOTS[4][5], true);
    b.restore();
  }

  // Doña Meche leans out of her window with a bowl. In the door under it stands somebody who only looks on.
  // When Don Beto comes, both turn into painted pictures. They stay there, also in the run.
  function drawHerHouse(b, room, x, G, t) {
    const { my } = room, since = my.notToday ? room.time - my.notToday : 0, waves = part01(since * 4) * part01((NOT_TODAY - since) * 3);
    if (x < -90 || x > room.box.wide + 90) return;
    drawStill(b, my.waved ? "meche" : "window", x, G);
    if (!my.waved) paintMeche(b, x, G, t);
    b.save();
    b.globalAlpha = lightAt(room, x);
    if (my.waved && since > NOT_TODAY) drawStill(b, "notToday", x, G);
    else drawPerson(b, BIG.notToday, waves ? "wave" : "stand", x, G - 30, waves ? t : 2, { size: 1, from: "stand", blend: waves });
    b.restore();
  }
  const NOT_TODAY = 2.4;                                     // so long the hand is up

  function paintMeche(b, x, G, t) {
    b.save();
    b.beginPath();
    b.rect(x - 29, G - 228, 58, 66);
    b.clip();
    drawPerson(b, "meche", "lean", x - 4, G - 124, t, { size: 1 });
    b.restore();
    paintBowl(b, x + 12, G - 166);
    paintMarigolds(b, x - 21, G - 162);
  }

  // Painted once, 160 wide and 280 high. x is the middle, G is the street.
  const STILLS = {
    window: pen => { paintHerWindow(pen, 0); paintMarigolds(pen, -21, -162); },
    meche: pen => { paintHerWindow(pen, 0); paintMeche(pen, 0, 0, 2); },
    notToday: pen => drawPerson(pen, BIG.notToday, "stand", 0, -30, 2, { size: 1 })
  };
  function drawStill(b, name, x, G) {
    const { still, sharp } = getStreet();
    still[name] = still[name] || kit.hiddenCanvas(160, 280, sharp, pen => { pen.translate(80, 276); STILLS[name](pen); });
    b.drawImage(still[name], x - 80, G - 276, 160, 280);
  }

  function paintBowl(b, x, y) {
    for (let i = 0; i < 6; i++) drawSweet(b, x - 11 + i * 4.6, y - 9 - (i % 2) * 3.4, 0.62, CANDY[i % 5], i);
    inkedOn(b, "#17a08c", () => { b.moveTo(x - 16, y - 8); b.quadraticCurveTo(x - 13, y + 4, x, y + 4); b.quadraticCurveTo(x + 13, y + 4, x + 16, y - 8); b.closePath(); }, 2);
  }
  function paintMarigolds(b, x, y) {
    inkedOn(b, "#c8693f", () => polygon(b, [x - 6, y - 9, x + 6, y - 9, x + 4.6, y, x - 4.6, y]), 1.8);
    for (const [dx, dy] of [[-5, -13], [5, -13], [0, -17]]) { inkedOn(b, "#ff9a2e", () => circle(b, x + dx, y + dy, 4.4), 1.6); circleDot(b, x + dx, y + dy, 1.7, "#ffc65a"); }
  }

  // Sweets fly from the neighbors into the kids' bags. Nobody forgets one. Yours stays empty.
  function drawSweets(b, my, at) {
    const kids = my.line.filter(one => !one.big);
    for (let i = 0; i < 12; i++) {
      const p = (my.sweets - 0.4 - i * 0.5) / 0.8, kid = kids[i % kids.length];
      if (p <= 0 || p >= 1) continue;
      const x2 = kid.x - my.cam + 14 * at.kids, y2 = at.lane - 12 * at.kids, x1 = x2 + 34 + (i % 3) * 12, y1 = at.G - 44;
      drawSweet(b, between(x1, x2, p), between(y1, y2, p) - Math.sin(p * Math.PI) * 40, 1.5, CANDY[i % 5], p * 5 + i);
    }
  }

  // ---------- your row, close to us ----------

  function drawNearRow(b, room, at, t) {
    const { my } = room, end = my.end, { size, G } = at, s = my.beto || 0, taken = smooth((s - 1.5) / 0.7);
    const under = room.box.bottom - at.near + 170 * size, drop = end * under;                // this row sinks out of the picture, you go up to the line
    const you = { x: between(at.you, FRONT, end), y: between(at.near, G, end), size: between(size, 1 / HERO_SIZE, end) };
    const table = my.table;
    if (table < 1) { drawOthers(b, room, at, table * under + drop); drawBeside(b, room, at, t, table * under + drop); }
    // Don Beto comes from the right side of the picture
    const beto = { x: between(at.wide + 60 * size, at.you + 66 * size, smooth(s / 1.4)), y: at.near + drop };
    if (s) {
      const nod = s > 2.5 && s < 3.9 ? Math.sin((s - 2.5) * 9) * 2.4 : 0;
      drawShade(b, beto.x, beto.y, 24 * size);
      drawPerson(b, "beto", s < 1.4 ? "walk" : "hold", beto.x, beto.y + nod, t, { size, flip: s < 2.6, from: "walk", blend: part01((s - 1.4) * 4) });
    }
    const up = Math.max(my.up, my.tapped);
    if (table > 0.02) drawYou(b, "stand", at.wide / 2 - (1 - table) * (at.wide / 2 - at.you), at.near - 34 * size * table, t, size, room.time - my.hatAt > 0.7 ? my.hat : "");
    else drawYou(b, taken < 0.5 ? "liftLight" : "stand", you.x, you.y, t, you.size, my.hat, taken < 0.5 ? { from: "hold", blend: up } : { from: "hold", blend: part01((taken - 0.5) * 3) });
    if (table > 0.02) drawTable(b, at, table, my);
    if (my.hat && room.time - my.hatAt < 0.7) {                                              // the hat flies onto your head
      const p = smooth((room.time - my.hatAt) / 0.7), from = hatAt(at, HAT_NAMES.indexOf(my.hat)), to = yourHead(at.wide / 2, at.near - 34 * size, size);
      drawHat(b, my.hat, between(from.x, to.x, p), between(from.y, to.y, p) - Math.sin(p * Math.PI) * 60, between(KID_HEAD * size, to.size, p), Math.sin(p * Math.PI) * 0.5);
    }
    if (table > 0.02) return;
    const mine = lightInHand(up, you, t), around = smooth((s - 2.45) / 0.3), at1 = handSpot("beto", "hold", beto.x, beto.y, { size, flip: true }), at2 = handSpot("beto", "hold", beto.x, beto.y, { size }), his = { x: between(at1.x, at2.x, around), y: at1.y };
    paintLantern(b, between(mine.x, his.x, taken), between(mine.y, his.y, taken), size * 0.86, my.lit ? Math.max(0.35, up) : 0.35);
    drawBag(b, you.x - 31 * you.size, you.y - 28 * you.size, you.size, 0);
  }

  // Your light goes up with your thumb.
  function lightInHand(up, you, t) {
    const low = handSpot("you", "hold", you.x, you.y, { size: you.size }), high = handSpot("you", "liftLight", you.x, you.y, { size: you.size });
    return { x: between(low.x, high.x, up), y: between(low.y, high.y, up) + Math.sin(t * 2) * 1.6 };
  }

  // Your own bag. It is empty until the very end.
  function drawBag(b, x, y, size, full) {
    b.save();
    b.translate(x, y);
    b.scale(size, size);
    b.beginPath();
    b.arc(0, 0, 6, Math.PI, TAU);
    b.lineWidth = 2;
    b.strokeStyle = INK;
    b.stroke();
    if (full) drawSweet(b, 1, -3, 1.2, CANDY[0], -0.5);
    inkedOn(b, "#e7b77c", () => polygon(b, [-9, -1, 9, -1, 8, 17, -8, 17]), 2.2);
    shape(b, "rgba(90, 40, 40, 0.25)", () => polygon(b, [3, 0, 9, 0, 8, 16, 4, 16]));
    shape(b, "#ff8a3c", () => star(b, -1, 8, 5, 4.6, 2, 0));
    b.restore();
  }

  // The others in your row stand still, so each one is painted twice, and then only copied: with the lantern off, and on.
  function drawOthers(b, room, at, drop) {
    const { size } = at, wide = 120 * size, tall = 160 * size, y = at.near + drop - tall + 12 * size;
    if (y > room.box.bottom) return;
    ROW[room.box.upright ? "upright" : "wide"].forEach(([where, number], i) => {
      const x = at.wide * where, light = lightAt(room, x);
      for (const on of [0, 1]) if (on ? light > 0 : light < 1) {
        b.globalAlpha = on ? light : 1;
        b.drawImage(room.strip("row " + number + on, wide, tall, pen => paintOther(pen, number, size, on, i, where)), x - wide / 2, y, wide, tall);
      }
      b.globalAlpha = 1;
    });
  }

  function paintOther(pen, number, size, on, i, where) {
    const look = People.make(number, "street", "shoes"), flip = i % 3 === 1 || where > 0.9;                 // at the right edge the light is on the left, so you see it
    pen.scale(size, size);
    pen.translate(60, 148);
    drawShade(pen, 0, 0, 24);
    drawPerson(pen, look, "stand", 0, 0, i, { size: 1, flip });
    paintLantern(pen, flip ? -18 : 18, -34, 0.86, on);
  }

  // The neighbor beside you. He turns to the street and lifts his cup at you. The light stays in his other hand.
  function drawBeside(b, room, at, t, drop) {
    const { my } = room, { size } = at, x = at.beside, y = at.near + drop, turned = my.cup > 0.3;
    if (y > room.box.bottom + 150 * size || my.beto > 2.2) return;
    const away = my.beto ? smooth(my.beto / 2) * at.wide * 0.6 : 0;                          // makes room for Don Beto
    drawShade(b, x + away, y, 24 * size);
    drawPerson(b, BIG.beside, away ? "walk" : turned ? "talk" : "stand", x + away, y, my.lit ? t : 2, { size, flip: !away && turned });
    paintLantern(b, x + away + 18 * size, y - 34 * size, size * 0.86, lightAt(room, x));
    if (!turned || away) return;
    b.save();
    b.translate(x - 19 * size, y - (46 + my.cup * (5 + Math.sin(t * 2.4) * 1.5)) * size);
    b.scale(size, size);
    inkedOn(b, "#fff4e1", () => roundBox(b, -5, -6, 10, 11, 2.4), 2);
    box(b, -5, -2, 10, 3, "#e8705a");
    b.restore();
  }

  function drawTable(b, at, part, my) {
    const y = tableY(at) + (1 - part) * 320, { size } = at, half = Math.min(300, at.wide * 0.46);
    inkedOn(b, "#6b4a7e", () => roundBox(b, at.wide / 2 - half, y - 8 * size, half * 2, 60 * size, 6), 3);
    for (let i = 0; i < 12; i++) shape(b, i % 2 ? "#ff9a3c" : "#5b3d6e", () => { const w = half * 2 / 12, x = at.wide / 2 - half + i * w; b.moveTo(x, y + 2); b.lineTo(x + w, y + 2); b.lineTo(x + w / 2, y + 26 * size); b.closePath(); });
    inkedOn(b, "#c98a4b", () => roundBox(b, at.wide / 2 - half - 10, y - 14 * size, half * 2 + 20, 12 * size, 5), 3);
    HAT_NAMES.forEach((id, i) => {
      if (my.hat === id) return;
      const { x } = hatAt(at, i);
      if (id !== "sheet") inkedOn(b, "#8a7aa8", () => { oval(b, x, y - 32 * size, 12 * size, 13 * size); b.rect(x - 4 * size, y - 21 * size, 8 * size, 8 * size); }, 3);      // a wooden head to put a hat on
      drawHat(b, id, x - size, y - (id === "sheet" ? 50 : 32) * size, KID_HEAD * size);
    });
  }


  // ---------- the true card of this night: a page, 540 steps tall ----------
  // The street with all its lights, and the line of kids and grown-ups in the middle of it.

  const CARD = { zoom: 1.34, floor: 446, from: 640, people: 2, row: 484 };

  // The houses with every light on, from this place in the street on. sees: how much of it. G: where the people stand.
  function drawLitHouses(b, from, sees, G) {
    const { on } = getStreet(), sharp = on.width / TILE;
    for (let x = 0, at = from; x < sees; at = 0) {
      const long = Math.min(TILE - at, sees - x);
      b.drawImage(on, at * sharp, 0, long * sharp, on.height, x, G - FLOOR, long + 0.4, TALL);
      x += long;
    }
  }

  function drawHalloweenCard(b, wide, t) {
    const { zoom, floor, from, people, row } = CARD, sees = wide / zoom, G = floor / zoom;
    b.save();
    b.scale(zoom, zoom);
    Art.background(b, { x: from, y: 420 - G, w: sees, h: 540 / zoom }, "fallNight", calmMotion ? 0 : t);
    drawLitHouses(b, from, sees, G);
    Art.ground(b, [{ x: -60, y: G }, { x: sees / 2, y: G }, { x: sees + 60, y: G }], 600, "fallNight");
    b.restore();
    glow(b, wide / 2, row - 60, 380, LAMP, 0.3);
    const line = newLine(one => wide / 2 + (128 - one.far) * people, boxes.fall && boxes.fall.hat || "cat").filter(one => one.x > 60);
    line.forEach((one, i) => { one.hop = one.big || calmMotion ? 0 : Math.max(0, Math.sin(t * 2.6 - i * 0.7)) * 5; });
    drawLine(b, line, t, one => [one.x, row, people]);
  }
  Object.assign(CHAPTERS.fall.art, { halloween: drawHalloweenCard, litHouses: drawLitHouses, kid: drawKid, lantern: paintLantern });      // lamp-fall.js shows them on its pages


  // ==========================================================
  //  7. THE LEVEL "DULCES"
  //  Nothing to bump into, nothing to win. You run, and they run.
  // ==========================================================

  const GO = "Go, go, go! Jump, and they'll all jump.";
  const LINES = [["start", GO], [TUNE_AT, "They know your tune!"]];
  const LEAF_COLORS = ["#e8803a", "#d9a03c", "#c8523c"];

  Art.addTheme("fallNight", colors, buildNight, { back: drawMoon }, { bell() {} });

  const LEVEL = {
    id: "halloween", extra: true, lamp: "fall", seed: 5880, name: "Dulces", year: "October 31, 2025", theme: "fallNight", music: "villita",
    talk: LINES, crowd: { spark: 0.5 }, friends: false,
    build(t) {
      t.flat(RUN_LONG).goal(BELL);
      t.gadget("fallStreet", 0).gadget("fallLine", 0);
    }
  };
  addLevel(LEVEL);

  // The houses, and the bell in front of them.
  GADGETS.fallStreet = {
    layer: "back",
    update(world, g, h) { g.x = h.x; },
    draw(b, g, t) {
      b.save();
      b.translate(view.x, 0);
      drawHouses(b, view.x, g.homeY, 1);
      const x = doorX(MECHE) - view.x;                       // they are still there
      if (x > -90 && x < view.w + 90) for (const name of ["meche", "notToday"]) drawStill(b, name, x, g.homeY);
      b.restore();
      drawStreetBell(b, world.bell, t);                      // the engine draws the bell first, and then the houses would hide it
    }
  };

  GADGETS.fallLine = {
    update(world, g, h, dt) {
      if (!g.line) startLine(world, g, h);
      g.x = h.x;
      g.street.walk += dt;
      showWhoFollows(g, h, dt);
      lineSetsOff(world, g, h);
      copyMoves(world, g, h);
      pullTheRope(world, g, h, dt);
      if (!g.told && h.x > world.length * TUNE_AT) { g.told = true; whistleBack(world, g); }
      g.notes = g.notes.filter(note => world.time < note.at + 1.8);
      if (g.songs.length && world.time >= g.songs[0].at) Sound.tune(g.songs.shift().list);
    },
    draw(b, g, t) {
      if (!g.line) return;
      drawPavement(b, view.x, g.homeY, 1);
      b.save();
      b.translate(view.x, 0);
      drawNearSide(b, view.x, g.homeY);
      b.restore();
      for (const x of g.piles) if (onScreen(x, 60)) drawPile(b, x, g.homeY);
      drawLine(b, g.line, t, one => [one.x, g.homeY, 1]);
      for (const note of g.notes) if (t > note.at) drawNote(b, note, t - note.at);
    }
  };

  function startLine(world, g, h) {
    const hat = boxes.fall.hat || "cat", one = heroNow();
    h.x = h.safeX = FRONT;                                   // in front of the line, where you were when the lights room ended
    Object.assign(g, { street: getStreet(), line: newLine(one => FRONT - one.far, hat), side: 1, moves: [], notes: [], songs: [], piles: [], before: { ground: true, left: 0, spins: false } });
    Object.assign(g, { farthest: h.x, since: 0, patience: SETS_OFF, asked: false, led: false });
    for (let x = 900; x < RUN_LONG - 500; x += 430 + hash(x, 3) * 240) g.piles.push(x);
    if (one.kind !== "puppet") return void onHero.push((b, h) => wearOnTop(b, one, hat, h));
    h.hat = b => HATS[hat](b);                               // puppet.js draws both on you while you run
    wearWhistle(h);
  }

  // In the other levels the picture looks ahead. Here you want to see who comes behind you, also while you turn around.
  // At the bell the picture comes closer, so you stand even farther right: the smallest one has to be there, too.
  const YOU_STAND = 0.66, AT_THE_BELL = 0.78;
  function showWhoFollows(g, h, dt) {
    const place = world.won ? AT_THE_BELL : YOU_STAND, want = h.x - view.w * (g.side > 0 ? place : 1 - place), pull = Math.min(0.5, dt * 6);
    view.x -= (cameraGoal().x - want) * pull / (1 - pull);
  }

  // Nobody runs? Xochi asks again. Then the neighbor in front sets off, and the line takes you along, over every pile of leaves.
  // You slide? Then you are the one who runs, at once.
  function lineSetsOff(world, g, h) {
    const runs = keys.left || keys.right, still = world.time - g.since;
    if (h.x > g.farthest + 60) Object.assign(g, { farthest: h.x, since: world.time, asked: false });
    if (g.led && runs) Object.assign(g, { led: false, since: world.time, patience: ASKS_AGAIN });
    if (runs || world.won) return;
    if (still > ASKS_AGAIN && !g.asked && !g.led) { g.asked = true; xochiSays(GO); }
    if (still > g.patience) g.led = true;
    if (!g.led || h.winding) return;
    h.dir = 1;
    if (h.onGround) h.speed = Math.max(h.speed, LED_PACE); else h.vx = Math.max(h.vx, LED_PACE);
    if (!calmMotion && h.onGround && g.piles.some(x => g.lastX < x - 60 && h.x >= x - 60)) h.jumpWait = 0.1;
  }

  // You did something? Then it runs down the line.
  function copyMoves(world, g, h) {
    const was = g.before, add = what => { g.moves.push({ what, at: world.time }); if (g.moves.length > 12) g.moves.shift(); };
    if (was.ground && !h.onGround && h.vy < -200) add("hop");
    if (!h.onGround && h.jumpsLeft < was.left) { add("hop"); add("turn"); }
    if (h.onGround && h.spinning && !was.spins) add("turn");
    if (world.won && !g.cheered) { g.cheered = true; for (let i = 0; i < 4; i++) g.moves.push({ what: "hop", at: world.time + i * 0.7 }); }
    g.before = { ground: h.onGround, left: h.jumpsLeft, spins: h.spinning };
    g.line.forEach((one, i) => {
      const order = i - (one.id === "tia" || one.id === "back" ? 1 : 0), tall = one.big || ["dino", "princess"].includes(one.id) ? 0.5 : 0.85 + hash(i, 9) * 0.3;     // hand in hand, they jump together
      one.hop = 0;
      one.turn = 1;
      for (const move of g.moves) {
        const p = (world.time - move.at - (order + 1) * WAVE) / HOP_TIME;
        if (p <= 0 || p >= 1) continue;
        if (move.what === "hop") one.hop = Math.max(one.hop, 4 * p * (1 - p) * KID_HOP * tall);
        else if (!["dino", "princess"].includes(one.id) && !one.big) one.turn = Math.cos(smooth(p) * TAU);
      }
    });
  }

  // Nobody is ever farther behind than the rope is long, so the smallest one is always in the picture.
  function pullTheRope(world, g, h, dt) {
    const xs = g.line.map(one => one.x);
    if (h.x > Math.max(...xs) + 10) g.side = 1;
    if (h.x < Math.min(...xs) - 60) g.side = -1;
    for (const one of g.line) {
      const leads = g.led && g.side > 0 && one.id === "dad", fastest = leads ? LED_PACE * 1.4 * dt : Math.max(620, Math.abs(h.vx) * 1.3) * dt;
      const end = leads ? h.x + 50 : h.x - g.side * one.far, late = (end - one.x) * g.side;
      if (g.led && world.won && one.id === "dad") { moveTo(one, Math.max(h.x - one.far, one.x - 60 * dt), dt); continue; }      // there! He goes back to his place
      const step = late <= 0 ? 0 : late > view.w ? late : Math.min(late, fastest), before = one.x;
      moveTo(one, one.x + g.side * step, dt);
      if (!step && Math.abs(h.x - one.x) > 30 && one.pace < 5) one.flip = h.x < one.x;       // waiting? Then they look at you
      for (const x of g.piles) if ((before - x) * (one.x - x) < 0 && step < 60 && !one.hop) burst(world, x, g.homeY - 8, 3, LEAF_COLORS);
    }
    for (const x of g.piles) if (g.lastX !== undefined && (g.lastX - x) * (h.x - x) < 0 && h.y > g.homeY - 20) burst(world, x, g.homeY - 10, 9, LEAF_COLORS);
    g.lastX = h.x;
  }

  function drawPile(b, x, y) {
    for (let i = 0; i < 9; i++) inkedOn(b, LEAF_COLORS[i % 3], () => b.ellipse(x - 24 + i * 6, y - 3 - Math.sin((i + 0.5) / 9 * Math.PI) * 9 + (i % 2) * 3, 7, 3.6, hash(i, 8) * 3, 0, TAU), 1.6);
  }

  // Somebody in the line whistles your tune. Somebody farther back answers.
  function whistleBack(world, g) {
    const mine = boxes.fall.tune.length >= 3 ? boxes.fall.tune : READY_TUNE;
    const play = (id, wait) => {
      let at = world.time + wait;
      g.songs.push({ at, list: mine });
      for (const { long, pitch } of mine) { g.notes.push({ who: g.line.find(one => one.id === id), at, long, pitch: pitch || 1 }); at += long ? 0.82 : 0.46; }      // as long as the notes of Sound.tune
      return at - world.time;
    };
    play("ghost", play("xavier", 0.3) + 0.5);
  }

  function drawNote(b, { who, long, pitch }, since) {
    const x = who.x + 10 + Math.sin(since * 3) * 7, y = 420 - 66 - pitch * 9 - since * 42, fade = part01((1.8 - since) * 2);
    b.save();
    b.globalAlpha = fade * part01(since * 8);
    inkedLineNote(b, x, y);
    inkedOn(b, "#ffd23f", () => b.ellipse(x, y, long ? 9 : 6.4, 5.4, -0.3, 0, TAU), 2.4);
    b.restore();
  }
  function inkedLineNote(b, x, y) { tube(b, x + 5.4, y - 2, x + 5.4, y - 20, 2, "#ffd23f"); tube(b, x + 5.4, y - 20, x + 12, y - 15, 2, "#ffd23f"); }

  // The end of the run: a street lamp with a brass bell and a string of marigolds.
  function drawStreetBell(b, bell, t) {
    const ring = part01(bell.ring || 0), swing = Math.sin((t || 0) * 11) * 0.5 * ring + Math.sin((t || 0) * 1.4) * 0.03;
    kit.begin(b, bell.x, bell.y);
    glow(b, 0, -208, 120, LAMP, 0.9);
    inkedOn(b, "#5b4a80", () => roundBox(b, -14, -12, 28, 12, 4), 3);
    inkedOn(b, "#5b4a80", () => roundBox(b, -5, -190, 10, 182, 3), 3);
    inkedOn(b, "#ffe9a8", () => roundBox(b, -15, -226, 30, 36, 10), 3);
    inkedOn(b, "#5b4a80", () => polygon(b, [-19, -224, 19, -224, 9, -238, -9, -238]), 3);
    tube(b, 0, -160, 46, -160, 5, "#5b4a80");
    for (let i = 0; i < 9; i++) inkedOn(b, i % 2 ? "#ffb84a" : "#ff8a2e", () => circle(b, Math.sin(i * 1.4) * 5, -182 + i * 18, 6.6), 2);
    b.translate(44, -156);
    b.rotate(swing);
    inkedOn(b, "#ffcf5e", () => { b.moveTo(-6, 4); b.quadraticCurveTo(-14, 10, -18, 38); b.lineTo(18, 38); b.quadraticCurveTo(14, 10, 6, 4); b.closePath(); }, 3);
    line(b, -9, 14, -12, 32, 3, "#fff3b8");
    inkedOn(b, "#e0a23c", () => circle(b, Math.sin((t || 0) * 11 + 2) * 8 * ring, 42, 5), 2.4);
    b.restore();
  }


  // ==========================================================
  //  8. THE ROOM "THE SLOW END"
  // ==========================================================

  const LAST_PIECE = RUN_LONG - START, HOME_DOOR = LAST_PIECE + doorOf(LAST_HOUSE);          // the piece of street after the run, and the last house of the evening
  const FROM = RUN_LONG - 246, WAY = HOME_DOOR - 128 - FROM;                                  // where you are after the run, and how far it is
  const party = () => calmMotion ? 1 : 1.22;                 // how close the picture is when the bell of the run rings. Here it goes on from there
  const BETO_WAITS = HOME_DOOR - 76, LINE_LONG = LINE[LINE.length - 1].far;

  addRoom("fallSlowEnd", {
    chapter: "fall", name: "The slow end", calm: true, quiet: true, music: "villita", place: "villita",

    start(room) {
      const hat = boxes.fall.hat || "cat";
      return { hat, street: getStreet(), line: newLine(one => FROM - one.far, hat), late: 0, big: party(), aim: party(), near: 0, home: 0, wave: -1, sweet: 0 };
    },

    beats: [
      { hand: "walk", seconds: 8.4, fastest: 1, say: "Slow down. Go as fast as the smallest legs.", done: room => { room.walked = 1; } },
      { slow: true, say: "Her dad could not come out tonight. So the street walked her home.", run(room, s) { room.my.home = s; }, done: room => { room.my.home = 99; } },
      { say: "They were afraid, and they went anyway. With candy!", run(room, s) { room.my.wave = s; room.my.line.forEach((one, i) => { one.hop = one.big ? 0 : Math.max(0, Math.sin(s * 5 - i * 0.6)) * 9 * part01(4 - s); }); }, done(room) { for (const one of room.my.line) one.hop = 0; } },
      { slow: true, seconds: 7.4, who: "xavier", say: "I got eleven. Now you got one.", run(room, s) { if (room.my.sweet < LANDS && s >= LANDS) Sound.play("pop"); room.my.sweet = s; }, done: room => { room.my.sweet = 99; } }
    ],

    step(room, dt) {
      const { my } = room;
      my.street.walk += dt;
      const you = FROM + room.walked * WAY, pace = room.beatNow ? 0 : Math.max(0, room.speed) / 8.4 * WAY;
      if (room.beat.run) room.beat.run(room, room.beatTime, dt);
      my.aim += (howClose(room) - my.aim) * Math.min(1, dt * 2.6);                             // two soft steps, so the picture never jerks
      my.big += (my.aim - my.big) * Math.min(1, dt * 2.6);
      my.late = Math.max(0, Math.min(56, my.late + (pace - SMALL_LEGS) * dt * (pace > SMALL_LEGS ? 0.8 : 0.7)));       // too fast? Then she falls behind, and everybody looks back
      my.pace = pace;
      my.near = Math.min(1, my.near + dt / 1.6);
      for (const one of my.line) {
        const last = one.id === "princess" || one.id === "back";
        if (one.id === "princess" && my.home) { goHome(room, one, dt); continue; }
        let x = you - one.far - (last ? my.late : one.far * my.late / 900);
        if (my.sweet && one.far < 90) x = between(x, you - (one.id === "xavier" ? 44 : 86), smooth(my.sweet / 1.1));       // Xavier and the dad change places, so he stands next to you
        moveTo(one, x, dt);
        if (my.sweet > 1.1) one.flip = false;
        if (!last && my.late > 24) one.flip = true;
      }
    },

    draw(b, room, t) {
      const { my, box } = room, G = groundLine(), { big } = my, lean = Math.min(1.4, (big - 1) / (box.upright ? 0.42 : 0.28));
      const you = FROM + room.walked * WAY, door = HOME_DOOR + 70 - box.wide / big / 2;
      const line = Math.min(door, you - (LINE_LONG + my.late) / 2);                             // the middle between you and the neighbor at the end
      const close = between(between(line, door, smooth(my.home / 1.6)), you + 5, smooth(my.sweet / 2.4));
      const near = smooth(my.near), look = between(whereTheRunEnds(box), close, near);
      const cam = look - box.wide / 2, spot = [box.middle, G + between(60 * (big - 1), lean * (box.upright ? 86 : 16), near)];
      b.translate(...spot);
      b.scale(big, big);
      b.translate(-box.middle, -G);
      drawStreet(b, cam, G, 1, t);
      drawNearSide(b, cam, G);
      drawLastHouse(b, room, cam, G, t);
      if (cam < BELL + 160) drawStreetBell(b, { x: BELL - cam, y: G, ring: 1 - my.near }, t);
      if (my.wave >= 0) for (let i = 0; i < 3; i++) { const n = Math.floor((cam + START + my.wave * 420 - i * 180) / LAMP_GAP), [, y] = lampAt(((n % 30) + 30) % 30); glow(b, n * LAMP_GAP + 30 - START - cam, G + y, 78, LAMP, 0.8 * part01(6 - my.wave)); }
      const princess = my.line.find(one => one.id === "princess");
      drawLine(b, my.line.filter(one => one !== princess || !my.home), t, one => [one.x - cam, G, 1]);
      drawYou(b, my.pace > 6 ? "walk" : "stand", you - cam, G, t, 1 / HERO_SIZE, my.hat);
      drawBag(b, you - cam - 20, G - 20, 0.78, my.sweet >= LANDS);
      if (my.sweet) dropSweet(b, you - cam, G, my.sweet);
      if (my.home) drawHomecoming(b, my, princess, cam, G, t);
    }
  });

  // The middle of the very last picture of the run, so you do not see where the room begins.
  function whereTheRunEnds({ wide }) {
    const left = Math.min(RUN_LONG - wide, FROM - wide * AT_THE_BELL), you = FROM - left;
    return left + wide / 2 + (wide / 2 - you) * (1 - party()) / party();
  }

  // How close we look. While they walk, everybody of the line has to fit, also when the smallest one falls behind.
  function howClose({ my, box }) {
    if (calmMotion) return 1;
    const most = box.upright ? 1.42 : 1.28;
    if (my.sweet) return box.upright ? 1.75 : 1.6;           // you, Xavier and one sweet
    if (my.wave >= 0) return 1 + (most - 1) * 0.25;          // a step back, to see every lamp
    return my.home ? most : Math.min(most, box.wide / (LINE_LONG + 68 + my.late));
  }

  // Xavier's sweet flies into your bag. LANDS: when it is there.
  const LANDS = 3.2;
  function dropSweet(b, x, G, s) {
    const p = smooth((s - LANDS + 1.1) / 1.1), since = s - LANDS;
    if (p > 0 && p < 1) drawSweet(b, between(x - 42, x - 20, p), between(G - 24, G - 22, p) - Math.sin(p * Math.PI) * 34, between(1, 1.5, Math.sin(p * Math.PI)), CANDY[0], p * 4);
    if (since > 0 && since < 0.9) glow(b, x - 20, G - 24, 34, LAMP, 1 - since / 0.9);
  }

  // She walks past all her friends, takes Don Beto's hand, and goes up the steps.
  function goHome(room, one, dt) {
    const { my } = room, s = my.home, steps = HOME_DOOR - 52;
    if (!my.homeFrom) my.homeFrom = one.x;
    const x = s < 3.2 ? between(my.homeFrom, steps, smooth(s / 3.2)) : s < 5.4 ? between(steps, HOME_DOOR - 12, smooth((s - 3.2) / 2.2)) : between(HOME_DOOR - 12, HOME_DOOR, smooth((s - 5.4) / 0.7));
    moveTo(one, x, dt);
    one.y = 30 * smooth((s - 3.4) / 1.9);
    one.hop = 0;
  }

  // The last house. The porch light is on, the door is open, and her dad is one step inside.
  function drawLastHouse(b, room, cam, G, t) {
    const [, left, wide, tall] = LOTS[LAST_HOUSE], x = LAST_PIECE + left - cam;
    if (x > room.box.wide + 40) return;
    const picture = room.strip("home", wide + 60, tall + 24, pen => { pen.translate(20 - left, tall + 14); paintHouse(pen, LOTS[LAST_HOUSE].slice(1), true, 8, true); });
    b.drawImage(picture, x - 20, G - tall - 14, wide + 60, tall + 24);
    if (room.my.home) return;
    drawHerDad(b, HOME_DOOR - cam, G - 31, t, 0);
    drawBetoWaits(b, BETO_WAITS - cam, G, t, { flip: true });
  }

  // Don Beto has been here for a while, with your light. It stays in the hand on his left, also when he holds hers.
  function drawBetoWaits(b, x, y, t, { flip = false, walks = false, hand = null }) {
    const front = handSpot("beto", "hold", x, y, { flip: true }), light = flip ? front : { x: x - (walks ? 7 + Math.sin(t * 7) * 9 : 14), y: y - 22 };
    drawShade(b, x, y, 19);
    if (!flip) paintLantern(b, light.x, light.y, 0.86, 1);
    drawPerson(b, "beto", flip ? "hold" : walks ? "walkHand" : "holdHand", x, y, t, { flip, hand });
    if (flip) paintLantern(b, light.x, light.y, 0.86, 1);
  }

  function drawHomecoming(b, my, princess, cam, G, t) {
    const s = my.home, hug = smooth((s - 5.6) / 0.9), up = smooth((s - 3.4) / 1.9), x = princess.x - cam, y = G - princess.y;
    drawHerDad(b, HOME_DOOR - cam, G - 31, t, hug, () => drawKid(b, KIDS.princess, x, y - hug * 24, { step: princess.pace > 9 && hug < 0.2 ? Math.sin(princess.phase) : 0 }));
    // Don Beto gives her his free hand, walks up with her, and stays one step below. Then he turns to all the others
    const betoX = between(BETO_WAITS, HOME_DOOR - 46, up) - cam, betoY = G - 20 * up;
    const hand = s > 2.9 && hug < 0.1 ? handsMeet([x, y], [betoX, betoY], 1) : null;
    drawBetoWaits(b, betoX, betoY, t, { flip: s < 2.9 || hug > 0.6, walks: s > 3.4 && s < 5, hand });
    if (hand) drawKidArm(b, "princess", x, y, 1, hand);
  }

  // hug: 0 is arms wide open, 1 is both arms around her. between is drawn before the arms.
  function drawHerDad(b, x, y, t, hug, inFront) {
    const { skin, hair, top, bottom } = HER_DAD, bend = Math.sin(t * 1.6) * 0.8;
    b.save();
    b.translate(x, y);
    b.lineCap = b.lineJoin = "round";
    for (const side of [-5, 5]) { tube(b, side, -36, side * 1.2, -5, 9, bottom); inkedOn(b, "#5a3f3a", () => oval(b, side * 1.2 - 1, -2.8, 7, 3.4), 2); }
    inkedOn(b, top, () => roundBox(b, -13, -66, 26, 34, 9), 2.4);
    inkedOn(b, skin, () => circle(b, bend * 0.5, -78, 13), 2.4);
    inkedOn(b, hair, () => { b.moveTo(-13.6, -75); b.arc(bend * 0.5, -79, 14, Math.PI * 0.94, Math.PI * 2.02); b.quadraticCurveTo(2, -87, -13.6, -75); }, 2);
    shape(b, INK, () => { circle(b, -6, -77, 1.8); circle(b, 2.6, -77, 1.8); });
    inkedOn(b, hair, () => { b.moveTo(-7, -71.4); b.quadraticCurveTo(-2, -75, 3.4, -71.4); b.quadraticCurveTo(-2, -69.6, -7, -71.4); }, 1.2);
    b.beginPath();
    b.arc(-1.8, -70, 4, 0.2, Math.PI - 0.2);
    b.lineWidth = 1.8;
    b.strokeStyle = INK;
    b.stroke();
    b.restore();
    if (inFront) inFront();
    b.save();
    b.translate(x, y);
    b.lineCap = "round";
    for (const side of [-1, 1]) {
      const elbow = [side * between(20, 17, hug), between(-52, -46, hug)], hand = [side * between(27, 4, hug), between(-60 + bend * 2, -40, hug)];
      tube(b, side * 11, -60, ...elbow, 7, top);
      tube(b, ...elbow, ...hand, 6, top);
      inkedOn(b, skin, () => circle(b, ...hand, 3.8), 2);
    }
    b.restore();
  }
})();
