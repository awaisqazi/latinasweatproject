// ============================================================
//  FALL 2025: THE WHISTLE. The frame of the chapter.
//
//  In this file:  1. the words      every page and every true card
//                 2. brushes        houses, windows, trees, big hands
//                 3. the pages      one picture for each page
//                 4. the door       two ways to go, the same size
//                 5. the mat by the window
//                 6. into the bag   your hands pack, and light a lamp
//                 7. the chapter    the list of steps
//
//  The six things you DO in this fall have their own files:
//  fall-whistle, fall-walk, fall-cart, fall-rights, fall-kitchen
//  and fall-halloween.
//
//  This part is true, and it was a hard time. Please don't change
//  a word here without asking a grown-up who knows where it is from.
// ============================================================

(function () {
  const kit = Art.kit;
  const { box, circle, oval, polygon, roundBox, line, inked, mix, lighter, darker, hash } = kit;
  const INK = "#2b1b2e", CREAM = "#fff4e1", YELLOW = "#ffd23f", WARM = "#ffd98a", NIGHT = "#2b2a55";

  // How long somebody may think at the door. That is long on purpose. Nobody there any more? Then the tale takes the way around:
  // the hardest pages only open for somebody who chose them.
  const DOOR_WAITS = 60;
  // The two ways have to be there this long before a tap counts, in seconds. Nobody walks into a hard page by accident.
  const BUTTONS_WAIT = 1.2;
  // The tune you get when you did not make one: short, long, short.
  const READY_TUNE = [{ long: false, pitch: 1 }, { long: true, pitch: 3 }, { long: false, pitch: 1 }];


  // ==========================================================
  //  1. THE WORDS
  //  A line can have es, the same line in Spanish:
  //      { words: "...", es: "..." }
  //  A person writes it, and a person checks it. Never fill one in
  //  yourself. As long as one is missing, nobody sees any of them.
  // ==========================================================

  const DOOR = {
    hard: { words: "Can I tell you about a hard time? It was the fall of 2025, and it is true." },
    sad: { words: "Some of it is sad. You are never alone in it." },
    help: { words: "Neighbors help each other in this part. You can help, too." },
    okay: { words: "Okay. Let's go." },
    along: { words: "Walk with me" },
    around: { words: "Walk around" },
    talk: { words: "Best played with time to talk." }
  };

  // The hardest words in the game. Nothing here can be skipped, and no page turns by itself.
  // xochi: false on the sad ones: her face is made of one big smile, and here is nothing to smile about. On the second page she sits between the two, and is quiet.
  const FOUR_PAGES = [
    { words: "Three weeks after the big lawn, ICE and other immigration agents came to our neighborhoods. The government called it Operation Midway Blitz.",
      note: HER.notes.ice, light: 0.5, xochi: false, draw: onPage(drawNoon) },
    { words: "That fall, they took thousands of people away. Most had no criminal conviction before.",
      light: 0.35, xochi: false, draw: onPage(drawStoopAtDusk) },
    { words: "It was wrong, and it was cruel. People were afraid to go to work, to the store, to school.",
      light: 0.12, xochi: false, draw: onPage(drawChairsUp) },
    { words: "Now I know what the Hush really is. It's the quiet that fear leaves behind.",
      light: 0.12, xochi: false, draw: onPage(drawGrayComes) },
    { words: "But the neighbors had a plan. It started with a whistle.",
      light: 0.6, draw: onPage(drawKitchenTable), fly: [-118, 92] }
  ];

  const NEXT_MORNING = [{ words: "Look who's at the corner today.", light: 0.6, draw: onPage(drawCorner), fly: [12, 76], button: "Next" }];

  const TWO_HALLOWEENS = [
    { words: HER.twoNights, light: 0.2, draw: onPage(drawTwoHands), fly: [0, 84] },
    { words: "Halloween night, 2025. A whole street was waiting.", light: 0.5, draw: onPage(drawWholeStreet), fly: [0, 60], button: "Next" }
  ];

  const PAGES_AFTER = [
    { words: "In the middle of November, most of the agents left. Many families were still apart, and some were still afraid.", light: 0.3, xochi: false, draw: onPage(drawBareTrees) },
    { words: "And nobody was alone. The neighbors kept looking out for each other.", light: 0.5, draw: onPage(drawTwoCups) },
    { words: "And you kept training. You learned to teach that fall.", light: 0.5, draw: onPage(drawStudioAtNight), fly: [0, 66], button: "Next" }
  ];
  const DRAWING = { words: "Xavier drew the fall for you. You're the tall one." };                       // in the room where you pack

  // Walking around is just as good. It loses nothing, and nobody can see later which way you took.
  const AROUND_PAGES = [
    { words: "That fall was hard for many neighbors. They looked out for each other.", light: 0.6, draw: onPage(drawLookingOut), fly: [134, 116] },
    { words: "You can come back any time, or never. Both are fine.", light: 0.7, draw: onPage(drawAnyTime), fly: [-150, 84], button: "Go on" }
  ];

  // One true thing after each part. The kitchen has none: that was you.
  // fly: in a high picture Xochi flies far up on the left, so she covers nobody.
  const UP_LEFT = [-122, 74];
  const CARDS = {
    whistles: { big: "Whistles", after: "When immigration agents were near, neighbors blew whistles to warn each other. In Little Village, the community council gave out thousands.", draw: onPage(drawWhistleCard), fly: UP_LEFT },
    walk: { big: "13 to 32", after: "That fall, neighbors in Little Village walked children to school. The group grew from 13 students to 32.", draw: onPage(drawWalkCard), fly: UP_LEFT },
    cart: { big: "The whole cart", after: "That fall, neighbors on bikes bought everything on a tamale cart, so the seller could go home early. Then they gave the food away.", draw: onPage(drawCartCard), fly: UP_LEFT },
    doors: { big: "Open doors", after: "That fall, LSP opened the studio to the neighborhood. Neighbors came to learn their rights.", draw: onPage(drawDoorCard), fly: UP_LEFT },
    october: { big: "October 31, 2025", after: "Families on 26th Street were afraid. So neighbors walked with the kids and watched over the street, and they went trick-or-treating.", draw: onPage((brush, wide, t) => ART.halloween(brush, wide, t)), fly: UP_LEFT },
    last: { big: "September 8 to November 14, 2025", after: "The whistles, the walks to school, the tamale cart and Halloween on 26th Street all happened in those weeks.",
            small: "Doña Meche, Don Beto and the kids are made up. What the neighbors did is true.", link: "grownups", draw: onPage(drawTogetherCard), fly: UP_LEFT }
  };

  // Is every line there in Spanish? Before that, nobody sees the button.
  function spanishIsReady() {
    return [...Object.values(DOOR), ...FOUR_PAGES, ...NEXT_MORNING, ...TWO_HALLOWEENS, ...PAGES_AFTER, DRAWING, ...AROUND_PAGES].every(one => one.es);
  }
  const inWords = one => Story.spanish && one.es || one.words;


  // ==========================================================
  //  2. BRUSHES
  //  Everything is painted in steps: a page is 540 steps tall,
  //  the same as the game.
  // ==========================================================

  const FLOOR = 460;                       // where people stand on a page

  // Wraps a painter, so it gets the page in our steps, and how long we have been looking.
  let looking = { paint: null, since: 0, last: -9 };
  function onPage(paint) {
    return (brush, wide, tall, t) => {
      if (looking.paint !== paint || Math.abs(t - looking.last) > 0.6) looking = { paint, since: t, last: t };
      looking.last = t;
      brush.save();
      brush.scale(tall / 540, tall / 540);
      brush.lineJoin = brush.lineCap = "round";
      paint(brush, wide * 540 / tall, t, t - looking.since);
      brush.restore();
    };
  }

  // The still part of a page is painted once. Only the newest one is kept, so it costs almost nothing.
  const still = { name: "", picture: null };
  function stamp(brush, what, wide, paint) {
    const name = [what, Math.round(wide), brush.canvas.width].join(" ");                       // a turned phone needs a new one
    if (still.name !== name) Object.assign(still, { name, picture: kit.hiddenCanvas(wide, 540, brush.canvas.width / wide, paint) });
    brush.drawImage(still.picture, 0, 0, wide, 540);
  }

  const soft = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };      // starts slowly, ends slowly

  function fade(pen, x, y, wide, tall, colors, sideways) {
    const paint = pen.createLinearGradient(x, y, sideways ? x + wide : x, sideways ? y : y + tall);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    pen.fillStyle = paint;
    pen.fillRect(x, y, wide, tall);
  }

  function shape(pen, color, trace) { pen.beginPath(); trace(); pen.fillStyle = color; pen.fill(); }

  // The gray quiet, always the same color. howMuch is 0 to 1.
  function grayAir(pen, x, y, wide, tall, howMuch) { box(pen, x, y, wide, tall, "rgba(92, 92, 118, " + howMuch * 0.72 + ")"); }

  // ---------- a house, seen from the sidewalk ----------
  // look: brick, door, trim (colors), air (a function that puts the evening over a color), doorAt (0 to 1),
  //       windows (a list of 0 to 1), lit (which windows are warm), top, stoop: false for no steps, open: true for an open door

  const STEP_UP = 20, STEPS_UP = 3;

  function paintHouse(pen, x, wide, floor, look) {
    const air = look.air || (color => color), brick = air(look.brick), top = look.top ?? -30, stone = air(look.trim || "#e8d8bd");
    pen.save();
    pen.beginPath();
    pen.rect(x, top, wide, floor - top);
    pen.clip();
    fade(pen, x, top, wide, floor - top, [darker(brick, 0.05), brick, lighter(brick, 0.07)]);
    paintBricks(pen, x, top, wide, floor - top, brick);
    fade(pen, x + wide * 0.72, top, wide * 0.28, floor - top, ["rgba(43, 27, 51, 0)", "rgba(43, 27, 51, 0.2)"], true);
    box(pen, x, floor - 40, wide, 40, air("#b9a99a"));                                 // a stone foot
    box(pen, x, floor - 44, wide, 6, stone);
    pen.restore();
    line(pen, x, top, x, floor, 5, INK);
    line(pen, x + wide, top, x + wide, floor, 5, INK);
    if (look.top !== undefined) paintCornice(pen, x, top, wide, stone);

    let number = 0;
    for (let low = floor - 92; low > top + 90; low -= 206) {
      for (const at of look.windows || [0.24]) {
        const nearDoor = low === floor - 92 && Math.abs(at - look.doorAt) * wide < 95;
        if (!nearDoor) paintWindow(pen, x + wide * at, low, look.lit && look.lit.includes(number), air, number, look.curtain);
        number++;
      }
      box(pen, x + 3, low - 176, wide - 6, 7, stone);                                    // a band of stone between two floors
    }
    if (look.doorAt) paintFrontDoor(pen, x + wide * look.doorAt, floor, look, air, stone);
  }

  function paintBricks(pen, x, y, wide, tall, brick) {
    const dark = darker(brick, 0.17), light = lighter(brick, 0.13);
    for (let row = 0; row * 15 < tall; row++) {
      for (let k = -1; k * 34 < wide; k++) {
        const luck = hash(row * 31 + k, wide % 17);
        if (luck > 0.42) continue;
        box(pen, x + k * 34 + (row % 2) * 17 + 2, y + row * 15 + 2, 30, 11, luck < 0.2 ? dark : light);
      }
    }
  }

  function paintCornice(pen, x, top, wide, stone) {
    inked(pen, () => roundBox(pen, x - 9, top - 22, wide + 18, 26, 4), stone, 5, INK);
    for (let k = 14; k < wide - 10; k += 30) box(pen, x + k, top - 2, 13, 12, darker(stone, 0.3));
  }

  // x is the middle, low is the sill.
  function paintWindow(pen, x, low, lit, air, number, curtain) {
    const wide = 74, tall = 116, left = x - wide / 2, top = low - tall, drape = curtain || ["#e8705a", "#2f8f83", "#c98ab8", "#f2b84b"][number % 4];
    if (lit) kit.glow(pen, x, low - tall / 2, 120, "255, 214, 120", 0.55);
    kit.toy(pen, () => roundBox(pen, left, top, wide, tall, 5), lit ? WARM : air("#7f9db5"), 6, INK, () => {
      if (lit) fade(pen, left, top, wide, tall, ["#ffe9b0", WARM, "#f7b765"]);
      else shape(pen, lighter(air("#7f9db5"), 0.25), () => polygon(pen, [left + 8, low, left + 34, top, left + 56, top, left + 30, low]));
      const cloth = lit ? mix(drape, "#ffcf7a", 0.35) : darker(air(drape), 0.1);
      for (const side of [-1, 1]) shape(pen, cloth, () => {                              // two curtains, tied back
        pen.moveTo(x + side * 2, top);
        pen.quadraticCurveTo(x + side * 6, top + 62, x + side * 27, top + 74);
        pen.quadraticCurveTo(x + side * 21, low - 18, x + side * 24, low);
        pen.lineTo(x + side * 40, low);
        pen.lineTo(x + side * 40, top);
      });
    });
    line(pen, x, top + 2, x, low - 2, 4, INK);
    line(pen, left, low - tall * 0.46, left + wide, low - tall * 0.46, 4, INK);
    const stone = air("#e8d8bd");
    inked(pen, () => roundBox(pen, left - 9, low - 2, wide + 18, 12, 3), stone, 4, INK);
    inked(pen, () => roundBox(pen, left - 7, top - 16, wide + 14, 15, 3), stone, 4, INK);
  }

  function paintFrontDoor(pen, x, floor, look, air, stone) {
    const up = look.stoop === false ? 0 : STEP_UP * STEPS_UP, low = floor - up, wide = 96, tall = 204, color = air(look.door);
    inked(pen, () => roundBox(pen, x - wide / 2 - 13, low - tall - 20, wide + 26, tall + 20, 5), stone, 5, INK);
    if (look.open) {
      inked(pen, () => pen.rect(x - wide / 2, low - tall, wide, tall), WARM, 5, INK);
      fade(pen, x - wide / 2 + 3, low - tall + 3, wide - 6, tall - 3, ["#ffe9b0", "#ffd07a", "#d98a4e"]);
    } else {
      kit.toy(pen, () => pen.rect(x - wide / 2, low - tall, wide, tall), color, 5, INK, () => {
        box(pen, x + wide / 2 - 12, low - tall, 12, tall, darker(color, 0.2));
        for (const [y, h] of [[16, 66], [98, 86]]) {
          box(pen, x - wide / 2 + 14, low - tall + y, wide - 30, h, darker(color, 0.22));
          box(pen, x - wide / 2 + 18, low - tall + y + 5, wide - 36, h - 8, y === 16 && look.lit ? "#ffd07a" : lighter(color, 0.1));
        }
      });
      inked(pen, () => circle(pen, x + wide / 2 - 15, low - 92, 6), "#ffd75e", 3, INK);
    }
    if (!up) return;
    for (let i = 0; i < STEPS_UP; i++) {                                                    // the stoop
      const half = wide / 2 + 22 + (STEPS_UP - i - 1) * 22, y = floor - STEP_UP * (i + 1);
      inked(pen, () => roundBox(pen, x - half, y, half * 2, STEP_UP + (i ? 2 : 0), 3), lighter(air("#cbbcab"), 0.04), 4, INK);
      box(pen, x - half + 4, y + 3, half * 2 - 8, 5, lighter(air("#cbbcab"), 0.3));
    }
  }

  // ---------- things in a street ----------

  function paintSidewalk(pen, x, y, wide, tall, color) {
    box(pen, x, y, wide, tall, color);
    box(pen, x, y, wide, 7, lighter(color, 0.35));
    line(pen, x, y, x + wide, y, 5, INK);
    for (let k = 0; k * 150 < wide + 150; k++) line(pen, x + k * 150 + 40, y + 8, x + k * 150 + 4, y + tall, 3, darker(color, 0.16));
  }

  function paintStreetLamp(pen, x, floor, lit) {
    kit.inkedLine(pen, x, floor, x, floor - 268, 8, "#4b4a63");
    kit.inkedLine(pen, x, floor - 262, x + 40, floor - 278, 6, "#4b4a63");
    if (lit) kit.glow(pen, x + 44, floor - 262, 150, "255, 214, 120", 0.8);
    inked(pen, () => polygon(pen, [x + 26, floor - 268, x + 62, floor - 268, x + 54, floor - 286, x + 34, floor - 286]), "#4b4a63", 4, INK);
    inked(pen, () => { pen.arc(x + 44, floor - 268, 14, 0, Math.PI); pen.closePath(); }, lit ? "#fff0bd" : "#cfd6df", 4, INK);
  }

  // A tree. leaves is a list of colors. None: a bare tree in November.
  function paintTree(pen, x, floor, tall, leaves, bark = "#6b4a3f") {
    const limb = (x1, y1, turn, long, fat) => {
      const x2 = x1 + Math.sin(turn) * long, y2 = y1 - Math.cos(turn) * long;
      ends.push([x2, y2]);
      if (fat > 5) for (const more of [-0.5, 0.42]) limb(x2, y2, turn + more + (hash(ends.length, 3) - 0.5) * 0.3, long * 0.72, fat * 0.62);
      lines.push([x1, y1, x2, y2, fat]);
    }, ends = [], lines = [];
    limb(x, floor, (hash(x, 5) - 0.5) * 0.14, tall * 0.4, tall * 0.075);
    for (const [x1, y1, x2, y2, fat] of lines) line(pen, x1, y1, x2, y2, fat + 6, INK);
    for (const [x1, y1, x2, y2, fat] of lines) line(pen, x1, y1, x2, y2, fat, bark);
    if (!leaves) return;
    const puffs = ends.slice(1).map(([px, py], i) => [px, py, tall * (0.1 + hash(i, 8) * 0.05), leaves[i % leaves.length]]);
    for (const [px, py, r] of puffs) shape(pen, INK, () => circle(pen, px, py, r + 4));
    for (const [px, py, r, color] of puffs) shape(pen, color, () => circle(pen, px, py, r));
    for (const [px, py, r, color] of puffs) shape(pen, lighter(color, 0.2), () => circle(pen, px - r * 0.25, py - r * 0.3, r * 0.5));
  }

  // A pot of marigolds.
  function paintMarigolds(pen, x, floor, size) {
    const s = size;
    for (const [dx, dy] of [[-15, -34], [0, -46], [15, -35], [-7, -27], [9, -26]]) {
      line(pen, x, floor - 16 * s, x + dx * s, floor + dy * s, 5 * s, "#3f7d4c");
      inked(pen, () => circle(pen, x + dx * s, floor + dy * s, 9.5 * s), dx % 2 ? "#f59a1b" : "#ffb52e", 3, INK);
      shape(pen, "#d8641a", () => circle(pen, x + dx * s, floor + dy * s, 3.4 * s));
    }
    inked(pen, () => polygon(pen, [x - 19 * s, floor - 24 * s, x + 19 * s, floor - 24 * s, x + 13 * s, floor, x - 13 * s, floor]), "#c4694f", 4, INK);
  }

  // A cup of something warm. The steam goes up slowly.
  function drawCup(brush, x, y, size, t, color = "#e8705a") {
    if (t !== null) for (const k of [0, 1]) {
      const up = (t * 0.35 + k * 0.5) % 1;
      brush.strokeStyle = "rgba(255, 250, 235, " + (1 - up) * 0.75 + ")";
      brush.lineWidth = 3.4 * size;
      brush.beginPath();
      brush.moveTo(x + (k * 9 - 4) * size, y - (18 + up * 22) * size);
      brush.quadraticCurveTo(x + (k * 9 + 5) * size, y - (24 + up * 22) * size, x + (k * 9 - 3) * size, y - (32 + up * 22) * size);
      brush.stroke();
    }
    brush.beginPath();
    brush.arc(x + 10 * size, y - 7 * size, 6 * size, -1.3, 1.5);
    brush.strokeStyle = INK;
    brush.lineWidth = 4 * size;
    brush.stroke();
    inked(brush, () => roundBox(brush, x - 10 * size, y - 16 * size, 20 * size, 18 * size, 4 * size), color, 3.4 * size, INK);
  }

  // Your whistle. It hangs on a teal string.
  function paintWhistle(pen, x, y, size, turn = 0, color = YELLOW) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(size, size);
    inked(pen, () => { pen.moveTo(-34, -15); pen.lineTo(6, -15); pen.arc(8, 4, 19, -Math.PI / 2, Math.PI * 0.94); pen.lineTo(-12, -1); pen.lineTo(-34, -1); pen.closePath(); }, color, 5, INK);
    shape(pen, lighter(color, 0.55), () => roundBox(pen, -30, -12, 32, 4, 2));
    shape(pen, INK, () => circle(pen, 8, 4, 8));
    shape(pen, "#e8705a", () => circle(pen, 9, 5, 4.4));                                     // the little ball inside
    inked(pen, () => roundBox(pen, -14, -22, 13, 8, 2), darker(color, 0.25), 3.4, INK);
    pen.restore();
  }

  // Doña Meche's mat, rolled up, with one pink hair tie. x, y is the floor. lean is how far it tips over.
  function drawRolledMat(brush, x, y, size, color, lean = 0, tie = "#ff5d8f") {
    brush.save();
    brush.translate(x, y);
    brush.rotate(lean);
    brush.scale(size, size);
    kit.toy(brush, () => roundBox(brush, -13, -78, 26, 78, 9), color, 4.4, INK, () => {
      box(brush, 4, -80, 10, 82, darker(color, 0.22));
      box(brush, -9, -76, 4, 72, lighter(color, 0.3));
    });
    inked(brush, () => oval(brush, 0, -76, 13, 6), lighter(color, 0.16), 4, INK);
    brush.beginPath();
    brush.ellipse(0, -76, 6, 2.6, 0, 0.4, 5.6);
    brush.strokeStyle = INK;
    brush.lineWidth = 2.4;
    brush.stroke();
    if (tie) inked(brush, () => roundBox(brush, -15, -45, 30, 8, 4), tie, 3.4, INK);
    brush.restore();
  }

  // Xochi floats next to you. When you ARE Xochi, she is not here twice.
  function drawXochi(brush, x, y, t, size) { if (heroNow().id !== "mascot") drawPerson(brush, "xochi", "stand", x, y, t, { size }); }

  // Everybody reads better on a street when they have a small shadow.
  function person(brush, who, pose, x, y, t, more = {}) {
    const size = more.size || 1;
    shape(brush, "rgba(43, 27, 51, 0.22)", () => oval(brush, x + 4 * size, y + 1, 26 * size, 5 * size));
    return drawPerson(brush, who, pose, x, y, t, more);
  }

  // A big open hand that reaches into the picture. The arm comes from the top, the fingers point down.
  function paintBigHand(pen, x, y, turn, flip, skin, sleeve) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(flip ? -1 : 1, 1);
    const fingers = [[-34, 32, -0.36, 62, 25], [-12, 44, -0.1, 76, 26], [12, 44, 0.12, 72, 26], [33, 32, 0.36, 56, 23], [44, -12, 0.98, 58, 27]];
    const all = grow => {
      for (const [fx, fy, bend, long, fat] of fingers) line(pen, fx * 0.7, fy * 0.4, fx + Math.sin(bend) * long, fy + Math.cos(bend) * long, fat + grow, grow ? INK : skin);
      line(pen, 0, -260, 0, -20, 62 + grow, grow ? INK : skin);
      shape(pen, grow ? INK : skin, () => roundBox(pen, -46 - grow / 2, -46 - grow / 2, 92 + grow, 98 + grow, 34));
    };
    all(12);
    all(0);
    const crease = darker(skin, 0.22);
    pen.strokeStyle = crease;
    pen.lineWidth = 4;
    for (const [a, b, c, d, e, f] of [[-26, 12, 4, 26, 30, 4], [-24, -10, 6, 2, 24, -22]]) { pen.beginPath(); pen.moveTo(a, b); pen.quadraticCurveTo(c, d, e, f); pen.stroke(); }
    inked(pen, () => roundBox(pen, -46, -420, 92, 320, 12), sleeve, 6, INK);                // the sleeve of a work jacket
    inked(pen, () => roundBox(pen, -51, -124, 102, 30, 8), lighter(sleeve, 0.14), 6, INK);
    pen.restore();
  }

  // Words somebody says out loud, in a cream bubble. The tail points down to x2, y2.
  function drawBubble(brush, words, x, y, x2, y2) {
    brush.font = "700 32px ui-rounded, system-ui, sans-serif";
    brush.textAlign = "center";
    const wide = brush.measureText(words).width + 44;
    inked(brush, () => polygon(brush, [x - 16, y + 22, x2, y2, x + 22, y + 22]), CREAM, 5, INK);
    inked(brush, () => roundBox(brush, x - wide / 2, y - 30, wide, 60, 18), CREAM, 5, INK);
    shape(brush, CREAM, () => polygon(brush, [x - 13, y + 18, x + 2, y + 34, x + 19, y + 18]));
    brush.fillStyle = INK;
    brush.fillText(words, x, y + 11);
  }


  // People of this chapter who never come back. Made once.
  const made = {};
  const someone = (number, more) => made[number] || (made[number] = { ...People.make(5880 + number, "street", "shoes"), size: 1, ...more });


  // ==========================================================
  //  3. THE PAGES
  // ==========================================================

  // ---------- page 1: noon on 26th Street ----------
  // One parked car, far away and small. It is the only one in the whole chapter, and it never moves.

  const NOON = [
    someone(1, { hairdo: "bun", glasses: false, crown: false, skin: "#cf935f", hair: "#3a221c", top: "#d9567a", bottom: "#3d3350", cut: "skirt" }),
    someone(2, { hairdo: "short", glasses: false, crown: false, skin: "#b97a4a", hair: "#2a1a1c", top: "#f2b134", bottom: "#3a5580", cut: "pants" })
  ];

  function drawNoon(brush, wide, t) {
    const middle = wide / 2;
    stamp(brush, "noon", wide, pen => {
      Art.background(pen, { x: 700, y: 0, w: wide, h: 540 }, "villita", 0.4);                    // the street of La Villita from chapter 2
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#d8cdbd");                                         // and the same sidewalk as on the next pages
      const x = wide - 262, y = 330;
      shape(pen, "rgba(43, 27, 51, 0.25)", () => oval(pen, x + 42, y + 1, 50, 5));
      shape(pen, "#3b3a4c", () => { pen.moveTo(x, y - 4); pen.lineTo(x + 2, y - 17); pen.lineTo(x + 18, y - 20); pen.lineTo(x + 28, y - 33); pen.lineTo(x + 62, y - 33); pen.lineTo(x + 72, y - 19); pen.lineTo(x + 84, y - 16); pen.lineTo(x + 84, y - 4); });
      shape(pen, "#23222f", () => polygon(pen, [x + 23, y - 20, x + 31, y - 30, x + 59, y - 30, x + 67, y - 20]));
      for (const wheel of [17, 66]) shape(pen, "#1f1c28", () => circle(pen, x + wheel, y - 4, 7));
      grayAir(pen, 0, 0, wide, 540, 0.16);
    });
    for (const [who, pose, dx, flip] of [[NOON[0], "talk", -336, false], [NOON[1], "stand", -232, true]]) {      // neighbors who stopped and look at each other
      if (middle + dx > 50) person(brush, who, pose, middle + dx, FLOOR - 26, t, { size: 1.8, flip, face: "serious" });
    }
    const beto = { x: middle + Math.max(66, Math.min(122, wide * 0.15)), y: FLOOR - 4 };      // in a narrow picture the two stand in the middle
    person(brush, "beto", "stand", beto.x, beto.y, t, { size: 2.6, face: "serious" });      // nobody smiles while Xochi says these words
    person(brush, "vanessa", "holdHand", beto.x - 128, FLOOR - 1, t + 0.7, { size: 2.6, face: "serious", hand: { x: beto.x - 36, y: beto.y - 134 } });      // her hand lies on his shoulder
  }

  // ---------- page 2: the same street in the evening ----------

  const dusky = color => mix(color, "#40306a", 0.5);

  function drawStoopAtDusk(brush, wide, t) {
    const middle = wide / 2;
    stamp(brush, "dusk stoop", wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, ["#4a3a78", "#b8607c"]);
      paintHouse(pen, middle - 700, 398, FLOOR, { brick: "#d3a15f", door: "#e8705a", doorAt: 0.3, windows: [0.3, 0.75], lit: [1, 3], air: dusky });
      paintHouse(pen, middle - 300, 600, FLOOR, { brick: "#b4513c", door: "#2f8f83", doorAt: 0.5, windows: [0.17, 0.5, 0.83], lit: [0, 2, 3, 4], air: dusky });
      paintHouse(pen, middle + 302, 398, FLOOR, { brick: "#96463f", door: "#f2b84b", doorAt: 0.72, windows: [0.26, 0.72], lit: [0, 2], air: dusky });
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#7d6d8a");
      grayAir(pen, 0, 0, wide, 540, 0.22);
      kit.glow(pen, middle, FLOOR - 90, 330, "255, 206, 120", 0.45);
      paintStreetLamp(pen, middle + 340, FLOOR + 6, true);
      paintMarigolds(pen, middle - 318, FLOOR + 4, 1.2);
    });
    person(brush, "vanessa", "sit", middle - 176, FLOOR - 16, t, { size: 2.3, face: "serious" });
    person(brush, "beto", "sit", middle + 178, FLOOR - 16, t + 1, { size: 2.3, flip: true, face: "serious" });
    kit.glow(brush, middle, FLOOR - 66, 190, "255, 226, 140", 0.62);
    drawPerson(brush, "xochi", "stand", middle, FLOOR - 2, t, { size: 1.6, face: "serious" });          // between them, and she looks at you
  }

  // ---------- page 3: the street you woke up in 2022, with the chairs up ----------

  function drawChairsUp(brush, wide, t, age) { emptyStreet(brush, wide, t, 0.3 + soft(age / 6) * 0.12, 0, age); }

  // The very same picture. The air goes gray while you look. Then one window opens, and its light grows as long as you stay.
  function drawGrayComes(brush, wide, t, age) { emptyStreet(brush, wide, t, 0.42 + soft((age - 0.4) / 4) * 0.48, soft((age - 3.4) / 1.6), age); }

  // We stand closer to the houses than in the level, at a piece of the street without a cart and without people.
  // keeper: how far across the page she stands in her door, so an upright phone shows her, too. right: so far we see past her,
  // because there somebody walks. near: the tables around her, never in front of her.
  const CLOSER = { zoom: 2.2, shop: 64457.5, sees: 532, curb: 322, floor: 452, keeper: 0.58, right: 158, near: [[-740, 0.9], [-560, 0.88], [-370, 0.9], [-120, 0.86], [172, 0.9], [352, 0.88], [540, 0.9]] };
  const AT_DOOR = 268;                                                                  // her door, counted from the left corner of the shop
  const KEEPER = someone(3, { top: "#c8505a", cut: "pants", bottom: "#3d3350", hairdo: "bun", glasses: false, crown: false, skin: "#cf935f", hair: "#3a221c" });

  function emptyStreet(brush, wide, t, gray, open, age) {
    const zoom = Math.max(CLOSER.zoom, wide / CLOSER.sees), size = zoom / 2.2, her = Math.max(wide * CLOSER.keeper, wide - CLOSER.right * zoom), shop = { x: her - AT_DOOR * size, low: CLOSER.floor - 18 * zoom, size };
    stamp(brush, "empty street", wide, pen => {
      pen.save();
      pen.translate(0, CLOSER.floor - CLOSER.curb * zoom);
      pen.scale(zoom, zoom);
      Art.background(pen, { x: CLOSER.shop - shop.x / zoom, y: 0, w: wide / zoom, h: 540 }, "villita", 0.4);
      pen.restore();
      atShop(pen, shop, () => { paintClosedShop(pen); paintUpWindow(pen, 198, -219, 0); });
      for (const [dx, much] of CLOSER.near) paintChairsUp(pen, her + dx * size, 468, much);
    });
    grayAir(brush, 0, 0, wide, 540, gray);
    atShop(brush, shop, () => {
      if (open) {
        kit.glow(brush, 198, -262, 130 + soft((age - 5) / 14) * 330, "255, 214, 120", open * 0.8);
        paintUpWindow(brush, 198, -219, open, t);
      }
      person(brush, KEEPER, "stand", AT_DOOR, 6, t, { size: 1.42, face: "serious" });      // gray air goes under people, never over them
    });
  }

  // 0, 0 is the left corner of the shop, on the sidewalk.
  function atShop(pen, { x, low, size }, paint) {
    pen.save();
    pen.translate(x, low);
    pen.scale(size, size);
    paint();
    pen.restore();
  }

  // The store with the red awning. Its fruit stands are gone, the blind is down and the door is locked at noon.
  // In the other door the shopkeeper stands and looks out. Soft lines, so it stays a part of the street.
  function paintClosedShop(pen) {
    const far = color => mix(color, "#f7e3c6", 0.24), edge = "#6b4a52", stone = far("#efe2cb");
    fade(pen, 5, -206, 324, 206, [far("#8f5a48"), far("#9a5f4a")]);
    paintBricks(pen, 5, -206, 324, 206, far("#94594a"));
    box(pen, 5, -20, 324, 20, far("#b9a99a"));
    inked(pen, () => pen.rect(16, -142, 72, 142), stone, 3.4, edge);                                 // the locked door
    inked(pen, () => pen.rect(24, -134, 56, 134), far("#2f6f68"), 3.4, edge);
    inked(pen, () => pen.rect(33, -124, 38, 48), far("#58707f"), 3, edge);
    shape(pen, far("#a9c0ca"), () => polygon(pen, [36, -78, 50, -122, 60, -122, 46, -78]));
    line(pen, 20, -58, 84, -58, 10, edge);                                                           // a bar across, and a lock
    line(pen, 20, -58, 84, -58, 5.4, "#b9bccb");
    pen.beginPath();
    pen.arc(52, -53, 8, Math.PI, 0);
    pen.lineWidth = 4.4;
    pen.strokeStyle = INK;
    pen.stroke();
    inked(pen, () => roundBox(pen, 41, -54, 22, 20, 4), "#e8b84a", 3.4, INK);
    inked(pen, () => pen.rect(104, -132, 112, 92), stone, 3.4, edge);                                // the window, with the blind down
    inked(pen, () => pen.rect(111, -125, 98, 78), far("#c9b79c"), 3.4, edge);
    for (let y = -114; y < -50; y += 10) line(pen, 113, y, 207, y, 2, far("#a08b74"));
    inked(pen, () => pen.rect(228, -148, 80, 148), stone, 3.4, edge);                                // her doorway
    inked(pen, () => pen.rect(236, -140, 64, 140), "#5b4a58", 3.4, edge);
    fade(pen, 238, -138, 60, 138, ["#4a3b4d", "#806458"]);
    const stripes = 14, each = 334 / stripes;
    for (let i = 0; i < stripes; i++) shape(pen, i % 2 ? far("#fff6e6") : far("#c8453a"), () => {      // the awning
      const left = i * each;
      pen.moveTo(left + 3, -208); pen.lineTo(left + each + 3, -208); pen.lineTo(left + each, -160); pen.arc(left + each / 2, -160, each / 2, 0, Math.PI); pen.closePath();
    });
    line(pen, 3, -208, 337, -208, 3.4, edge);
    box(pen, 5, -147, 324, 8, "rgba(78, 44, 78, 0.18)");
  }

  // Far up, one window. open is 0 to 1: two shutters swing away, and somebody is there.
  function paintUpWindow(pen, x, low, open, t = 0) {
    const half = 30, top = low - 92;
    inked(pen, () => roundBox(pen, x - half - 8, top - 8, half * 2 + 16, 106, 4), "#efe2cb", 5, INK);
    inked(pen, () => pen.rect(x - half, top, half * 2, 90), WARM, 5, INK);
    if (open > 0.05) {
      fade(pen, x - half + 3, top + 3, half * 2 - 6, 84, ["#ffe9b0", "#ffc873"]);
      pen.save();
      pen.beginPath();
      pen.rect(x - half + 3, top + 2, half * 2 - 6, 86);
      pen.clip();
      drawPerson(pen, someone(4, { hairdo: "long", glasses: false }), calmMotion ? "stand" : "wave", x - 4, low + 52, t, { size: 1.2 });
      pen.restore();
    }
    for (const side of [-1, 1]) {
      const swing = half * (1 - open * 0.72), hinge = x + side * half * (open > 0.05 ? 1 + open * 0.62 : 1);
      inked(pen, () => polygon(pen, [hinge, top, hinge - side * swing, top + open * 7, hinge - side * swing, low - 2 - open * 7, hinge, low - 2]), "#5f8f86", 5, INK);
      for (let k = 1; k < 6; k++) line(pen, hinge - side * 5, top + k * 14.5, hinge - side * (swing - 5), top + k * 14.5, 2.6, "#3f6b64");
    }
    inked(pen, () => roundBox(pen, x - half - 14, low - 2, half * 2 + 28, 13, 3), "#efe2cb", 5, INK);
  }

  // A round table with two chairs turned over on top. Nobody sits here today.
  function paintChairsUp(pen, x, floor, size) {
    pen.save();
    pen.translate(x, floor);
    pen.scale(size, size);
    shape(pen, "rgba(43, 27, 51, 0.22)", () => oval(pen, 6, 1, 74, 8));
    kit.inkedLine(pen, 0, -4, 0, -88, 10, "#6d6a80");
    inked(pen, () => oval(pen, 0, -4, 34, 7), "#6d6a80", 5, INK);
    for (const side of [-1, 1]) {
      const cx = side * 37, wood = side < 0 ? "#d9694f" : "#e0a040";
      for (const [leg, high] of [[-8, 44], [9, 44]]) kit.inkedLine(pen, cx + leg, -116, cx + leg * 1.5 - side * 3, -116 - high, 4, darker(wood, 0.3));      // four legs in the air
      for (const leg of [-19, 19]) kit.inkedLine(pen, cx + leg, -114, cx + leg * 1.3, -170, 5, lighter(wood, 0.1));
      inked(pen, () => roundBox(pen, cx - 23, -118, 46, 14, 5), wood, 5, INK);                       // the seat, upside down
      inked(pen, () => roundBox(pen, cx + side * 17 - 5, -104, 10, 48, 4), wood, 5, INK);             // the back hangs down
    }
    inked(pen, () => oval(pen, 0, -94, 70, 11), "#f3e6cf", 5, INK);
    pen.restore();
  }

  // ---------- page 4: a kitchen table, and one kid who can not wait ----------
  // It comes again every EVERY seconds: the kid takes a breath, blows, and everybody jumps.

  const EVERY = 6.5, BLOWS = 1.3;

  function drawKitchenTable(brush, wide, t, age) {
    const middle = wide / 2, now = age % EVERY, table = 376, first = age < EVERY;
    const blown = calmMotion ? 0.35 : now - BLOWS, jump = blown > 0 && blown < 0.75 ? Math.sin(blown / 0.75 * Math.PI) : 0, hop = calmMotion ? 0 : jump;
    stamp(brush, "kitchen table", wide, pen => paintKitchen(pen, wide));
    const guests = [[someone(5, { hairdo: "long", glasses: false }), -398, 2.55], [someone(6, { hairdo: "bun", glasses: true }), -226, 2.6], [someone(7, { hairdo: "cap" }), 208, 2.6]];
    guests.forEach(([who, dx, size], i) => drawPerson(brush, who, jump > 0.1 ? "cheer" : i % 2 ? "talk" : "stand", middle + dx, 512 - hop * (34 + i * 7), t + i, { size, flip: dx > 0 }));
    drawPerson(brush, "beto", jump > 0.1 ? "cheer" : "talk", middle + 390, 512 - hop * 40, t, { size: 2.6, flip: true });
    drawPerson(brush, "fourth", "stand", middle - 6, 470 - (now < BLOWS && !calmMotion ? now * 6 : 0), t, { size: 3 });
    paintWhistle(brush, middle + 22, 330 - (now < BLOWS && !calmMotion ? now * 4 : 0), 0.62, 0.1, "#5ad1c0");
    if (jump > 0) for (const [i, color] of ["#ffd23f", "#ff5d8f", "#5ad1c0"].entries()) {                 // you SEE the whistle here. It makes no sound on a page
      brush.beginPath();
      brush.arc(middle + 56, 334, 26 + i * 24 + jump * 22, -0.75, 0.75);
      brush.lineWidth = 8;
      brush.strokeStyle = color;
      brush.stroke();
    }
    paintTableTop(brush, wide, table);
    drawBowl(brush, middle - 118, table + 24);
    for (const [i, dx] of [-440, -292, 170, 318].entries()) {
      const up = i === 2 ? jump * 96 : hop * (10 + i * 3), x = middle + dx, y = table + 30 + (i % 2) * 12;
      if (i === 2 && jump > 0) drawCoffeeUp(brush, x, y - up, jump);
      drawCup(brush, x, y - (i === 2 ? up * 0.45 : up), 1.7, jump ? null : t + i, ["#e8705a", "#4c86c6", CREAM, "#7a5bb0"][i]);
    }
    if (!first || now > BLOWS + 0.5 || calmMotion) drawBubble(brush, "Not in the kitchen!", Math.min(wide - 190, middle + 366), 66, middle + 392, 168);
  }

  // The coffee goes up. It comes down again in the same cup, because this is a cartoon.
  function drawCoffeeUp(brush, x, y, jump) {
    for (const [dx, dy, r] of [[0, -44, 17], [-17, -28, 9], [16, -30, 10], [-6, -70, 8], [10, -80, 5]]) {
      inked(brush, () => circle(brush, x + dx, y + dy * (0.6 + jump * 0.6), r), "#7a4a2c", 4, INK);
    }
  }

  function paintKitchen(pen, wide) {
    const middle = wide / 2;
    fade(pen, 0, 0, wide, 540, ["#f7c08a", "#f2a878"]);
    for (let x = 0; x < wide; x += 46) box(pen, x, 0, 23, 540, "rgba(255, 244, 225, 0.17)");                 // striped wallpaper
    inked(pen, () => roundBox(pen, middle - 560, 60, 172, 132, 6), "#7f5a48", 6, INK);                      // a shelf with plates
    for (const y of [78, 134]) { box(pen, middle - 548, y, 148, 46, "#5f4038"); line(pen, middle - 556, y + 48, middle - 392, y + 48, 6, INK); }
    for (const [i, x] of [-524, -478, -432].entries()) {
      inked(pen, () => circle(pen, middle + x, 104, 19), ["#5ad1c0", CREAM, "#ff8f6b"][i], 4, INK);
      inked(pen, () => roundBox(pen, middle + x - 13, 154, 26, 26, 5), ["#ffd23f", "#4c86c6", "#c96f9a"][i], 4, INK);
    }
    const wx = middle + 210;
    inked(pen, () => roundBox(pen, wx - 86, 46, 150, 150, 6), "#efe2cb", 6, INK);                             // the window: it is evening
    kit.toy(pen, () => pen.rect(wx - 74, 58, 126, 126), "#4a3a78", 5, INK, () => {
      fade(pen, wx - 74, 58, 126, 126, ["#3b2f63", "#a85a7c"]);
      for (const [x, y, w, h] of [[-74, 128, 40, 60], [-30, 112, 44, 76], [18, 134, 40, 60]]) { box(pen, wx + x, y, w, h, "#33284f"); box(pen, wx + x + 12, y + 14, 10, 13, WARM); }
    });
    line(pen, wx - 11, 58, wx - 11, 184, 4, INK);
    for (const side of [-1, 1]) shape(pen, "#e8705a", () => polygon(pen, side < 0 ? [wx - 90, 44, wx - 40, 44, wx - 74, 116, wx - 90, 190] : [wx + 68, 44, wx + 18, 44, wx + 52, 116, wx + 68, 190]));
    line(pen, wx - 98, 44, wx + 76, 44, 8, INK);
    line(pen, middle, 0, middle, 44, 6, INK);                                                                 // the lamp over the table
    kit.glow(pen, middle, 150, 420, "255, 232, 160", 0.95);
    inked(pen, () => { pen.moveTo(middle - 88, 112); pen.quadraticCurveTo(middle - 60, 38, middle, 38); pen.quadraticCurveTo(middle + 60, 38, middle + 88, 112); pen.closePath(); }, "#2f8f83", 6, INK);
    shape(pen, "#58b5a7", () => polygon(pen, [middle - 62, 98, middle - 36, 58, middle - 22, 52, middle - 42, 98]));
    inked(pen, () => { pen.arc(middle, 112, 20, 0, Math.PI); pen.closePath(); }, "#fff6cf", 5, INK);
  }

  function paintTableTop(pen, wide, y) {
    inked(pen, () => pen.rect(-20, y, wide + 40, 220), "#b8683f", 7, INK);
    box(pen, -20, y + 4, wide + 40, 9, "#dc925c");
    for (const [x, long, dy] of [[70, 260, 60], [420, 330, 104], [830, 280, 52], [150, 380, 134], [720, 300, 140]]) line(pen, x, y + dy, x + long, y + dy, 5, "#a0562f");
    shape(pen, "#fff4e1", () => polygon(pen, [wide / 2 - 236, y + 14, wide / 2 + 40, y + 14, wide / 2 + 70, y + 92, wide / 2 - 268, y + 92]));                                                      // a cloth under the bowl
    for (let i = 0; i < 8; i++) shape(pen, i % 2 ? "#e8705a" : "#2f8f83", () => polygon(pen, [wide / 2 - 262 + i * 41, y + 80, wide / 2 - 221 + i * 41, y + 80, wide / 2 - 241 + i * 41, y + 98]));
  }

  function drawBowl(brush, x, y) {
    const colors = ["#ffd23f", "#ff5d8f", "#4c86c6", "#5ad1c0", "#ff8f3f", "#b98af0", "#ffd23f"];
    colors.forEach((color, i) => paintWhistle(brush, x - 58 + i * 19, y - 20 - (i % 2) * 13 - (i === 3 ? 6 : 0), 0.62, i * 0.9 - 2.2, color));
    kit.toy(brush, () => { brush.moveTo(x - 84, y - 14); brush.lineTo(x + 84, y - 14); brush.quadraticCurveTo(x + 66, y + 46, x + 30, y + 48); brush.lineTo(x - 30, y + 48); brush.quadraticCurveTo(x - 66, y + 46, x - 84, y - 14); }, "#4c86c6", 6, INK, () => {
      for (let i = 0; i < 9; i++) shape(brush, CREAM, () => circle(brush, x - 74 + i * 19, y + 10, 5));
      box(brush, x + 34, y - 20, 60, 80, "rgba(43, 27, 51, 0.18)");
    });
  }

  // ---------- the morning after the first walk ----------

  function drawCorner(brush, wide, t) {
    // In a narrow picture everything moves to the right, so you are in it with both arms. Without arms you are wider.
    const wider = heroNow().noArms, shift = Math.max(0, (wider ? 362 : 284) - wide / 2), middle = wide / 2 + shift, size = 2.1, floor = FLOOR + 12;
    stamp(brush, "corner " + shift, wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, ["#8cc4e6", "#ffe3b0"]);
      kit.glow(pen, 60, 210, 300, "255, 244, 200", 0.9);
      paintTree(pen, 150, FLOOR, 400, ["#f2a03d", "#e8743b", "#f7c04f"]);
      paintHouse(pen, middle - 190, 470, FLOOR, { brick: "#b4513c", door: "#2f8f83", doorAt: 0.68, windows: [0.24, 0.68], top: 28, curtain: "#f2b84b" });
      paintHouse(pen, middle + 282, 440, FLOOR, { brick: "#d3a15f", door: "#e8705a", doorAt: 0.62, windows: [0.2, 0.62], top: 8 });
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#d8cdbd");
      for (let i = 0; i < 14; i++) shape(pen, i % 2 ? "#e8743b" : "#f2b84b", () => oval(pen, hash(i, 4) * wide, FLOOR + 14 + hash(i, 6) * 54, 9, 4));      // leaves
      line(pen, middle - 176, FLOOR - 4, middle - 176, FLOOR - 330, 14, INK);                                    // the sign at the corner
      line(pen, middle - 176, FLOOR - 4, middle - 176, FLOOR - 330, 8, "#8c8a9c");
      inked(pen, () => roundBox(pen, middle - 260, FLOOR - 344, 168, 40, 6), "#2f8f83", 5, INK);
      pen.font = "700 26px ui-rounded, system-ui, sans-serif";
      pen.textAlign = "center";
      pen.fillStyle = CREAM;
      pen.fillText("26th", middle - 176, FLOOR - 315);
    });
    // The line comes around the corner. You are in front, and everybody holds a hand.
    const line2 = [["tia", -548, false], ["dino", -470, false], ["girl", -392, false], ["xavier", -310, false], ["you", -226, false]];
    for (const [who, dx] of line2) {
      const x = middle + dx - (wider && who !== "you" ? 44 : 0);                                               // behind a wide hero the others stay a bit further back
      if (x > 14) person(brush, who, "walkHand", x, floor + 8, calmMotion ? 0 : t * 0.7 + dx, { size, reach: who === "you" ? -1 : 1 });      // no thin piece of somebody at the edge
    }
    person(brush, "dad", "handOut", middle - 34, floor, t, { size: size * 1.05, flip: true });
    const hand = handSpot("dad", "handOut", middle - 34, floor, { size: size * 1.05, reach: -1 });
    drawCup(brush, hand.x, hand.y - 4 - Math.max(0, Math.sin(t * 1.6)) * 7, 1.7, t);
  }

  // ---------- Halloween night, 1993: the two open hands ----------

  function drawTwoHands(brush, wide, t, age) {
    const middle = wide / 2, sway = calmMotion ? 0 : Math.sin(t * 1.1) * 5;
    stamp(brush, "two hands", wide, pen => {
      fade(pen, 0, 0, wide, 540, ["#241a45", "#3f2c66"]);
      for (let i = 0; i < 26; i++) shape(pen, "rgba(255, 246, 215, " + (0.4 + hash(i, 2) * 0.5) + ")", () => circle(pen, hash(i, 1) * wide, hash(i, 3) * 230, 1.6 + hash(i, 4) * 2));
      inked(pen, () => roundBox(pen, middle - 232, 34, 464, 440, 18), "#6b5a92", 7, INK);                       // the door of an airport, bright
      fade(pen, middle - 214, 52, 428, 420, ["#fff6d8", "#ffe2a0", "#ffc977"]);
      line(pen, middle - 214, 472, middle - 214, 52, 5, INK);
      line(pen, middle + 214, 472, middle + 214, 52, 5, INK);
      line(pen, middle - 214, 52, middle + 214, 52, 5, INK);
      box(pen, 0, 470, wide, 80, "#4b3a72");
      line(pen, 0, 470, wide, 470, 6, INK);
      shape(pen, "rgba(255, 217, 138, 0.75)", () => polygon(pen, [middle - 214, 473, middle + 214, 473, middle + 330, 540, middle - 330, 540]));
      kit.glow(pen, middle, 300, 380, "255, 236, 180", 0.7);
    });
    paintBigHand(brush, middle - 178, 196 + sway, -0.42, false, DAD.skin, DAD.sweater);
    paintBigHand(brush, middle + 178, 196 + sway * 0.8, 0.42, true, DAD.skin, DAD.sweater);
    drawGirlInCoat(brush, middle, 496, 1.42, sway / 5);
  }

  // The same colors as in the first chapter, where she runs to these hands.
  const DAD = { skin: "#c98a5e", sweater: "#2f8088" };
  const HERS = { skin: "#f0b78f", coat: "#ffb545", dark: "#d98431", hair: "#8f5a33", shine: "#cf9458", ribbon: "#e23b3b", shoes: "#ff6b57", ink: 3.2 };

  // She is three, and you see her from behind: a warm coat, a red ribbon, and both arms up.
  // The princess dress was for the way. 0, 0 is the floor between her shoes. sway: -1 to 1, a little wind.
  function drawGirlInCoat(brush, x, y, size, sway) {
    const { skin, coat, dark, hair, shine, ribbon, shoes, ink } = HERS;
    const form = (words, color, wide = ink) => { const edge = new Path2D(words); brush.fillStyle = color; brush.fill(edge); if (wide) { brush.lineWidth = wide; brush.strokeStyle = INK; brush.stroke(edge); } };
    const curve = (words, color, wide) => { brush.lineWidth = wide; brush.strokeStyle = color; brush.stroke(new Path2D(words)); };
    shape(brush, "rgba(43, 27, 51, 0.25)", () => oval(brush, x + 4, y + 9 * size, 34 * size, 7 * size));
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    for (const side of [-1, 1]) {
      for (const [color, more] of [[INK, ink * 2], [CREAM, 0]]) line(brush, side * 8, -12, side * 8, 3, 7 + more, color);
      inked(brush, () => oval(brush, side * 8.6, 6, 7, 4.8), shoes, ink, INK);
    }
    for (const side of [-1, 1]) {                                                                             // up, up: the sleeves, and two small hands
      const up = -98 - side * sway * 2, elbow = `M${side * 11} -61 Q${side * 29} -68 ${side * 32} ${up}`;
      curve(elbow, INK, 10 + ink * 2);
      curve(elbow, coat, 10);
      for (const [color, more] of [[INK, ink * 2], [skin, 0]]) for (const [dx, dy] of [[-4.6, -7.4], [-1.5, -9.4], [1.8, -9], [side * -7, -2]]) line(brush, side * 33, up - 6, side * 33 + dx, up - 6 + dy, 2.8 + more, color);
      shape(brush, skin, () => circle(brush, side * 33, up - 5, 4.6));
    }
    form("M-12 -68 C-16 -50 -22 -30 -26 -9 Q0 1 26 -9 C22 -30 16 -50 12 -68 Q0 -62 -12 -68 Z", coat);
    form("M-24.4 -9.6 C-20 -30 -14.6 -48 -11 -64 L-6 -63 C-9 -44 -13 -24 -14.6 -7 Z", dark, 0);
    curve("M0 -36 L0 -6 M-24 -14 Q0 -4 24 -14", dark, 2);
    form("M-11 -44 Q0 -41 11 -44 L11.6 -37.6 Q0 -34.6 -11.6 -37.6 Z", coat, ink * 0.7);
    for (const side of [-1, 1]) inked(brush, () => circle(brush, side * 7.4, -40, 2), CREAM, 1.6, INK);
    form("M-14 -70 Q0 -63 14 -70 Q18 -62 11 -58 Q0 -53 -11 -58 Q-18 -62 -14 -70 Z", CREAM);
    for (const side of [-1, 1]) inked(brush, () => oval(brush, side * 19, -80, 3.6, 4.4), skin, ink, INK);
    inked(brush, () => oval(brush, 0, -83, 19.5, 18.5), hair, ink, INK);
    curve("M-14 -88 C-11 -96 -6 -98 -1 -98", shine, 2.6);
    brush.save();                                                                                             // the ponytail swings a little
    brush.translate(0, -96);
    brush.rotate(sway * 0.05);
    form("M-5 0 C-18 2 -17 21 -12 31 C-9 39 -4 43 4 48 C3 41 9 37 11 29 C16 17 16 2 5 0 Z", hair);
    curve("M-7 5 C-13 14 -10 26 -4 35", shine, 3);
    brush.restore();
    brush.translate(0, -101);                                                                                 // the red ribbon, the same one on every page
    for (const side of [-1, 1]) form(`M0 0 C${side * 5} -14 ${side * 24} -16 ${side * 22} -2 C${side * 21} 9 ${side * 8} 8 0 0 Z`, ribbon, ink * 0.9);
    inked(brush, () => oval(brush, 0, 0, 4, 4.6), ribbon, ink * 0.9, INK);
    brush.restore();
  }

  // ---------- Halloween night, 2025: the whole street ----------
  // You look over the heads of the neighbors on this side. On the other side stand just as many. In between goes a river of small costumes.

  const FAR_SIDE = { zoom: 0.74, floor: 204, from: 560 };                                  // the houses over there: how big, where their sidewalk is, and which piece of 26th Street
  const RIVER = [[256, 0.98, 60], [318, 1.16, 71], [390, 1.38, 85]];                       // the rows of kids: where their feet are, how big they are, and how far apart
  const COSTUMES = ["ghost", "dinosaur", "princess", "taco", "cat", "tamal", "ghost", "wreath", "dinosaur", "taco", "crown", "cat"];      // cat, wreath and crown are only a hat
  const STEPS_A_SECOND = 3.4;

  function drawWholeStreet(brush, wide, t) {
    const { zoom, floor, from } = FAR_SIDE;
    stamp(brush, "whole street", wide, pen => {
      fade(pen, 0, 0, wide, floor, ["#171538", "#4a3266"]);
      pen.save();
      pen.scale(zoom, zoom);
      ART.litHouses(pen, from, wide / zoom, floor / zoom);
      pen.restore();
      box(pen, 0, floor - 3, wide, 20, "#8d82ad");                                                           // their sidewalk
      line(pen, 0, floor + 17, wide, floor + 17, 4, INK);
      fade(pen, 0, floor + 19, wide, 540 - floor, ["#54427a", "#3b3063", "#4b3a6c"]);
      for (let x = 14; x < wide; x += 96) box(pen, x, 318, 52, 5, "rgba(255, 244, 225, 0.14)");
      for (let k = 0; k * 66 < wide + 66; k++) {                                                              // the neighbors over there. Everybody has a light
        const x = k * 66 + 14, y = floor + 6 + (k % 2) * 6, side = k % 3 === 1 ? -1 : 1;
        kit.glow(pen, x, y + 6, 74, "255, 196, 96", 0.4);
        drawPerson(pen, someone(20 + k % 12), "stand", x, y, k, { size: 0.94, flip: side < 0 });
        ART.lantern(pen, x + side * 17, y - 32, 0.86, 1);
      }
    });
    const flow = calmMotion ? 0 : t * 17, kids = kidPictures(brush, wide);
    RIVER.forEach(([y, size, apart], row) => {
      const many = Math.ceil((wide + 120) / apart), across = many * apart;
      for (let i = 0; i < many; i++) {
        const number = row * 5 + i * 7, x = (i * apart + row * 23 + (hash(number, 5) - 0.5) * 16 + flow * (1 + row * 0.12)) % across - 60, step = calmMotion ? 0 : t * STEPS_A_SECOND + hash(number, 6) * 2;
        const picture = kids[number % kids.length][Math.floor(step) % 2], { wide: w, tall: h } = KID_PAPER, bob = calmMotion ? 0 : Math.abs(Math.sin(step * Math.PI)) * 3 * size;
        shape(brush, "rgba(24, 16, 48, 0.3)", () => oval(brush, x, y + 1, 15 * size, 3.6 * size));
        brush.drawImage(picture, x - w / 2 * size, y - bob - (h - 6) * size, w * size, h * size);
      }
    });
    drawThisSide(brush, wide, t);
  }

  // Every costume is painted twice, once for each foot. Then the whole river is only copied.
  const KID_PAPER = { wide: 74, tall: 88 };
  const river = { sharp: 0, kids: [] };
  function kidPictures(brush, wide) {
    const sharp = Math.min(3, brush.canvas.width / wide * 1.3);
    if (river.sharp !== sharp) Object.assign(river, { sharp, kids: COSTUMES.map((wears, i) => {
      const kid = { ...People.make(6100 + i * 3, "street"), wears: HATS[wears] ? "hat" : wears, hat: wears, tall: wears === "ghost" ? 0.8 : 0.88 + hash(i, 8) * 0.2 };
      return [-0.8, 0.8].map(step => kit.hiddenCanvas(KID_PAPER.wide, KID_PAPER.tall, sharp, pen => ART.kid(pen, kid, KID_PAPER.wide / 2, KID_PAPER.tall - 6, { step })));
    }) });
    return river.kids;
  }

  // The neighbors on this side, from behind. They hold their lights up for the kids.
  const THIS_SIDE = { y: 508, apart: 132, size: 2.05 };
  function drawThisSide(brush, wide, t) {
    const { y, apart, size } = THIS_SIDE, many = Math.ceil(wide / apart / 2);
    for (let k = -many; k <= many; k++) {
      const x = wide / 2 + (k + 0.5) * apart, look = someone(32 + (k + 60) % 9), up = (hash(k + 9, 3) - 0.5) * 16 + (calmMotion ? 0 : Math.sin(t * 1.3 + k * 2) * 3);
      const hand = { x: x + 51, y: y - 34 + up };
      line(brush, x + 35, y + 22, hand.x, hand.y, 25, INK);
      line(brush, x + 35, y + 22, hand.x, hand.y, 15, look.top);
      ART.lantern(brush, hand.x, hand.y - 4, size * 0.9, 1);
      inked(brush, () => circle(brush, hand.x, hand.y, 11), look.skin, 5, INK);
      paintFromBehind(brush, x, y + (k % 3) * 5, look);
    }
  }

  // A head and two shoulders, seen from behind.
  function paintFromBehind(pen, x, y, look) {
    const { hairdo, hair, skin, top } = look, shine = lighter(hair, 0.16);
    inked(pen, () => { pen.moveTo(x - 52, 560); pen.quadraticCurveTo(x - 54, y + 8, x - 20, y + 2); pen.lineTo(x + 20, y + 2); pen.quadraticCurveTo(x + 54, y + 8, x + 52, 560); pen.closePath(); }, top, 6, INK);
    inked(pen, () => roundBox(pen, x - 12, y - 14, 24, 24, 8), darker(skin, 0.12), 5, INK);
    for (const side of [-1, 1]) inked(pen, () => oval(pen, x + side * 31, y - 34, 6, 8), skin, 5, INK);
    if (hairdo === "bun") inked(pen, () => circle(pen, x, y - 78, 14), hair, 6, INK);
    if (hairdo === "puffs") for (const side of [-1, 1]) inked(pen, () => circle(pen, x + side * 24, y - 64, 17), hair, 6, INK);
    if (hairdo === "long") inked(pen, () => roundBox(pen, x - 31, y - 44, 62, 74, 20), hair, 6, INK);
    if (hairdo === "curls") inked(pen, () => { for (const [dx, dy] of [[-27, -30], [-25, -52], [-8, -68], [14, -66], [28, -48], [26, -26]]) circle(pen, x + dx, y + dy, 15); }, hair, 6, INK);
    inked(pen, () => circle(pen, x, y - 38, 31), hairdo === "bald" ? skin : hair, 6, INK);
    if (hairdo === "cap") inked(pen, () => { pen.moveTo(x - 32, y - 34); pen.arc(x, y - 38, 32, Math.PI * 0.97, Math.PI * 2.03); pen.closePath(); }, top === "#e8705a" ? "#4c86c6" : "#e8705a", 6, INK);
    if (hairdo === "tail") inked(pen, () => { pen.moveTo(x - 9, y - 40); pen.quadraticCurveTo(x - 20, y, x + 2, y + 34); pen.quadraticCurveTo(x + 18, y, x + 9, y - 40); pen.closePath(); }, hair, 6, INK);
    if (hairdo === "braids") for (const side of [-1, 1]) inked(pen, () => roundBox(pen, x + side * 20 - 8, y - 26, 16, 60, 8), hair, 5, INK);
    pen.beginPath();
    pen.arc(x, y - 38, 21, Math.PI * 1.1, Math.PI * 1.6);
    pen.lineWidth = 6;
    pen.strokeStyle = shine;
    pen.stroke();
  }

  // ---------- after: the middle of November ----------

  function drawBareTrees(brush, wide, t) {
    const middle = wide / 2, door = wide - 226;
    stamp(brush, "bare trees", wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, ["#8d93b8", "#c9b3b8", "#f3c9a0"]);
      const cold = color => mix(color, "#8d86a8", 0.34);
      paintHouse(pen, -60, 330, FLOOR - 26, { brick: "#d3a15f", door: "#e8705a", doorAt: 0.7, windows: [0.32, 0.7], lit: [0, 2], air: cold, top: 60 });
      paintHouse(pen, 272, 350, FLOOR - 26, { brick: "#96463f", door: "#f2b84b", doorAt: 0.32, windows: [0.32, 0.74], lit: [1, 2, 3], air: cold, top: 34 });
      paintHouse(pen, 624, 380, FLOOR - 26, { brick: "#c96f55", door: "#4c86c6", doorAt: 0.3, windows: [0.3, 0.62], lit: [1], air: cold, top: 66 });
      paintSidewalk(pen, 0, FLOOR - 26, wide, 120, "#b9b0bb");
      paintTree(pen, 262, FLOOR - 10, 430, null, "#7a625c");
      paintTree(pen, 640, FLOOR - 6, 400, null, "#7a625c");
      grayAir(pen, 0, 0, wide, 540, 0.16);
    });
    lampString(brush, -20, 84, middle - 330 + 170, 112, t);
    lampString(brush, middle - 330 + 170, 112, wide - 300, 74, t + 1);
    person(brush, someone(9, { hairdo: "cap" }), "talk", 420, FLOOR + 4, t, { size: 1.85 });                  // somebody still stops to ask how you are
    person(brush, someone(10, { hairdo: "bun" }), "stand", 506, FLOOR + 4, t + 1, { size: 1.8, flip: true });
    // Close to you: a door, and somebody's whistle on the knob.
    inked(brush, () => brush.rect(door - 34, -20, 320, 600), "#e8d8bd", 8, INK);
    kit.toy(brush, () => brush.rect(door, -20, 300, 600), "#2f8f83", 8, INK, () => {
      for (const [y, h] of [[-30, 190], [196, 90], [396, 190]]) { inked(brush, () => roundBox(brush, door + 34, y, 230, h, 6), "#37a294", 6, "#1f6b62"); }
      box(brush, door, -20, 14, 600, "#49b3a4");
    });
    const swing = calmMotion ? 0.06 : Math.sin(t * 1.3) * 0.09;
    inked(brush, () => roundBox(brush, door + 28, 308, 46, 74, 12), "#d9a83f", 6, INK);
    brush.save();
    brush.translate(door + 51, 340);
    brush.rotate(swing);
    for (const side of [-1, 1]) line(brush, side * 13, 0, side * 5, 78, 8, INK);
    for (const side of [-1, 1]) line(brush, side * 13, 0, side * 5, 78, 4.4, "#17706a");
    paintWhistle(brush, 10, 106, 1.4, 0.12);
    brush.restore();
    inked(brush, () => circle(brush, door + 51, 338, 21), "#ffd75e", 6, INK);
    shape(brush, "#fff0b8", () => circle(brush, door + 45, 331, 7));
  }

  // The street's string of lamps, still lit.
  function lampString(brush, x1, y1, x2, y2, t) {
    const many = 7, at = part => [x1 + (x2 - x1) * part, y1 + (y2 - y1) * part + Math.sin(part * Math.PI) * 44];
    brush.beginPath();
    for (let i = 0; i <= 20; i++) brush.lineTo(...at(i / 20));
    brush.lineWidth = 5;
    brush.strokeStyle = INK;
    brush.stroke();
    for (let i = 0; i < many; i++) {
      const [x, y] = at((i + 0.5) / many);
      kit.glow(brush, x, y + 17, 54, "255, 214, 120", 0.75 + Math.sin(t * 1.7 + i * 2) * 0.1);
      inked(brush, () => roundBox(brush, x - 6, y - 2, 12, 9, 2), "#4b4a63", 3.6, INK);
      inked(brush, () => circle(brush, x, y + 17, 11), "#fff0bd", 4, INK);
    }
  }

  // ---------- after: two cups on the stoop ----------

  function drawTwoCups(brush, wide, t) {
    const middle = wide / 2, x = middle - 20;
    stamp(brush, "two cups", wide, pen => {
      const late = color => mix(color, "#2b2350", 0.5);
      fade(pen, 0, 0, wide, FLOOR, ["#1d1a44", "#5a4078"]);
      paintHouse(pen, x - 800, 508, FLOOR, { brick: "#c96f55", door: "#4c86c6", doorAt: 0.66, windows: [0.36, 0.66], lit: [2], air: late });
      paintHouse(pen, x - 290, 580, FLOOR, { brick: "#9a5a42", door: matColor("meche"), doorAt: 0.5, windows: [0.16, 0.84], lit: [1], air: late });
      paintHouse(pen, x + 292, 460, FLOOR, { brick: "#d3a15f", door: "#e8705a", doorAt: 0.56, windows: [0.2, 0.56], lit: [0, 3], air: late });
      paintKitchenWindow(pen, x, 128);
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#6d5f80");
      kit.glow(pen, x, FLOOR - 40, 300, "255, 206, 120", 0.5);
      paintTree(pen, x - 372, FLOOR + 8, 380, null, "#5b4a58");
    });
    const lean = calmMotion ? 0 : Math.sin(t * 0.8) * 2;
    brush.save();                                                                                             // Doña Meche looks out of her kitchen
    brush.beginPath();
    brush.rect(x - 60, 14, 120, 112);
    brush.clip();
    drawPerson(brush, "meche", "lean", x + 4 + lean, 224, t, { size: 1.75 });
    brush.restore();
    person(brush, "vanessa", "sit", x, FLOOR - 34, t, { size: 2.4 });
    drawCup(brush, x - 124, FLOOR - 20, 1.75, t, "#e8705a");
    drawCup(brush, x + 122, FLOOR - 20, 1.75, t + 0.6, "#5ad1c0");
  }

  // Her window, right above her green door, with the pot of marigolds on the sill.
  function paintKitchenWindow(pen, x, low) {
    kit.glow(pen, x, low - 50, 210, "255, 214, 120", 0.8);
    inked(pen, () => roundBox(pen, x - 76, low - 130, 152, 140, 5), "#cbb7a0", 6, INK);
    inked(pen, () => pen.rect(x - 62, low - 118, 124, 118), WARM, 6, INK);
    fade(pen, x - 59, low - 115, 118, 112, ["#fff0c0", "#f7c679"]);
    for (const side of [-1, 1]) inked(pen, () => { pen.moveTo(x + side * 60, low - 116); pen.lineTo(x + side * 24, low - 116); pen.quadraticCurveTo(x + side * 30, low - 60, x + side * 60, low - 44); pen.closePath(); }, "#e8705a", 4, INK);
    inked(pen, () => roundBox(pen, x - 88, low - 2, 176, 15, 4), "#e8d8bd", 5, INK);
    paintMarigolds(pen, x + 58, low, 0.8);
  }

  // ---------- after: the studio window from outside, at night ----------

  function drawStudioAtNight(brush, wide, t) {
    const middle = wide / 2, left = middle - 424, right = middle + 424, sill = 402;
    stamp(brush, "studio at night", wide, pen => {
      fade(pen, 0, 0, wide, 540, ["#2a2455", "#3d3168"]);
      paintBricks(pen, 0, 0, wide, FLOOR, "#43376c");
      kit.glow(pen, middle, 250, 640, "255, 206, 120", 0.55);
      inked(pen, () => roundBox(pen, left - 18, 34, 884, sill - 16, 10), "#574a80", 8, INK);
      pen.save();
      pen.beginPath();
      pen.rect(left, 52, 848, sill - 52);
      pen.clip();
      fade(pen, left, 52, 848, 260, ["#fff3d2", "#ffe3a8"]);
      for (let i = 0; i < 4; i++) {                                                                           // the white arches
        const x = left + 18 + i * 212;
        inked(pen, () => { pen.moveTo(x, 330); pen.lineTo(x, 190); pen.arc(x + 88, 190, 88, Math.PI, 0); pen.lineTo(x + 176, 330); pen.closePath(); }, "#fffaf0", 5, "#d9b98a");
      }
      box(pen, left, 312, 848, 100, "#b9a48f");
      line(pen, left, 312, right, 312, 4, "#94806f");
      if (middle > 406) drawRolledMatSpot(pen, right - 92, 384);                                              // a narrow picture ends before that spot
      pen.restore();
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#4f4470");
      shape(pen, "rgba(255, 217, 138, 0.3)", () => polygon(pen, [left, FLOOR + 3, right, FLOOR + 3, right + 90, 540, left - 90, 540]));
    });
    brush.save();
    brush.beginPath();
    brush.rect(left, 52, 848, sill - 52);
    brush.clip();
    const move = Math.floor(t / 3.2) % 3, pose = ["breathe", "reach", "sway"][move], up = heroNow().noArms ? "breathe" : "reachUp";      // without arms you breathe with them. No chalk person fits over your head here
    for (const [who, dx, back] of [["mate1", -352, 1], ["mate2", -272, 0], ["mate5", -170, 1], ["mate3", -96, 1], ["mate4", 266, 0]]) {
      if (Math.abs(dx) + 56 > middle) continue;                                                               // a narrow picture has fewer people, and nobody is cut in half
      People.mat(brush, middle + dx, 390 - back * 12, 1.7, matColor(who));
      drawPerson(brush, who, calmMotion ? "breathe" : pose, middle + dx, 390 - back * 12, t + dx, { size: 1.72 });
    }
    People.mat(brush, middle + 134, 398, 1.8, "#7a5bb0");
    drawPerson(brush, "margarita", "wave", middle + 134, 398, t, { size: 1.85 });                             // your teacher is in the row, with everybody
    People.mat(brush, middle, 398, 1.8, matColor("you"));
    drawPerson(brush, "you", calmMotion ? "breathe" : ["breathe", up, "breathe"][move], middle, 398, t, { size: 1.8 });
    brush.restore();
    for (const x of [middle - 212, middle + 212]) line(brush, x, 52, x, sill - 2, 9, INK);
    line(brush, left, 52, left, sill, 8, INK);
    line(brush, right, 52, right, sill, 8, INK);
    inked(brush, () => roundBox(brush, left - 32, sill - 4, 912, 22, 5), "#8a7bab", 7, INK);
    for (const [x, size] of [[left + 30, 1.1], [right - 34, 1.2]]) paintMarigolds(brush, x, sill - 2, size);
  }

  // The spot by the window is still hers. It is free, and the light falls on it.
  function drawRolledMatSpot(pen, x, y) { shape(pen, "rgba(255, 246, 205, 0.8)", () => polygon(pen, [x - 66, y - 18, x + 44, y - 18, x + 74, y + 14, x - 44, y + 14])); }

  // ---------- after: what Xavier drew ----------
  // Crayon lines wobble. hash makes sure they always wobble the same way.

  function crayon(pen, points, color, fat = 8, salt = 1) {
    for (const [shift, alpha] of [[0, 0.95], [1.6, 0.45]]) {
      pen.globalAlpha = alpha;
      pen.beginPath();
      points.forEach(([x, y], i) => pen.lineTo(x + (hash(i, salt) - 0.5) * 5 + shift, y + (hash(i, salt + 9) - 0.5) * 5 - shift));
      pen.lineWidth = fat;
      pen.strokeStyle = color;
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }

  function crayonRound(pen, x, y, r, color, fat, salt, fill) {
    const points = Array.from({ length: 15 }, (_, i) => { const turn = i / 13 * Math.PI * 2, reach = r * (0.92 + hash(i, salt + 3) * 0.16); return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach]; });
    if (fill) for (let k = -r; k < r; k += 7) crayon(pen, [[x - Math.sqrt(Math.max(0, r * r - k * k)) * 0.9, y + k + 4], [x + Math.sqrt(Math.max(0, r * r - k * k)) * 0.9, y + k - 3]], fill, 7, salt + k);
    crayon(pen, points, color, fat, salt);
  }

  function crayonPerson(pen, x, floor, tall, look, salt) {
    const head = tall * 0.17, top = floor - tall, neck = top + head * 2, hip = floor - tall * 0.3;
    crayonLegs(pen, x, floor, tall, hip, look, salt);
    for (let y = neck + 4; y < hip + 4; y += 8) { const half = tall * (0.08 + (y - neck) / tall * 0.22); crayon(pen, [[x - half, y + 3], [x + half, y - 2]], look.top, 9, salt + y); }
    crayon(pen, [[x - tall * 0.05, neck], [x - tall * 0.17, hip + 4], [x + tall * 0.17, hip + 4], [x + tall * 0.05, neck]], darker(look.top, 0.3), 5, salt);
    crayonRound(pen, x, top + head, head, "#3b2a35", 5, salt, look.skin);
    if (look.hair) for (let k = 0; k < 7; k++) { const turn = Math.PI * (1.02 + k * 0.16); crayon(pen, [[x + Math.cos(turn) * head * 0.8, top + head + Math.sin(turn) * head * 0.8], [x + Math.cos(turn) * head * (look.long ? 1.3 : 1.22), top + head + Math.sin(turn) * head * 1.25]], look.hair, 8, salt + k); }
    if (look.long) for (const side of [-1, 1]) crayon(pen, [[x + side * head * 0.95, top + head * 0.7], [x + side * head * 1.12, top + head * 2.3]], look.hair, 9, salt + side * 4);
    if (look.cover) crayonCover(pen, x, top + head, head, look.cover, look.cloth, salt + 6);
    for (const side of [-1, 1]) {
      const ex = x + side * head * 0.36, ey = top + head * 0.9;
      shape(pen, "#2b1b2e", () => circle(pen, ex, ey, look.shinyEyes ? 4.6 : 3.2));
      if (look.shinyEyes) shape(pen, "#fffaf0", () => circle(pen, ex + 1.3, ey - 1.5, 2));
    }
    crayon(pen, [[x - head * 0.5, top + head * 1.3], [x - head * 0.15, top + head * 1.55], [x + head * 0.2, top + head * 1.55], [x + head * 0.55, top + head * 1.25]], "#c0392b", 4.5, salt + 2);
  }

  // Two legs. Or one leg and a running blade. Or two legs that rest in a chair.
  const METAL = "#8b90a3";
  function crayonLegs(pen, x, floor, tall, hip, { legs, leg = "#3b3550" }, salt) {
    const at = (side, more, up) => [x + side * tall * more, floor - tall * up];
    for (const side of [-1, 1]) {
      const top = [x + side * tall * 0.05, hip], onBlade = legs === (side < 0 ? "bladeRight" : "bladeLeft");      // he sees you from the front, so your right leg is on the left
      if (legs === "wheels") crayon(pen, [top, at(side, 0.05, 0.07), at(side, 0.1, 0.06)], leg, 9, salt + side);
      else if (!onBlade) crayon(pen, [top, at(side, 0.09, 0), [x + side * tall * 0.17, floor + 2]], leg, 8, salt + side);
      else {
        crayon(pen, [top, at(side, 0.07, 0.15)], leg, 8, salt + side);
        crayon(pen, [at(side, 0.07, 0.15), at(side, 0.02, 0.09), at(side, 0.05, 0.02), at(side, 0.17, 0)], METAL, 8, salt + side + 4);
      }
    }
  }

  // Your chair: the back with two handles, a foot rest, and two round wheels with a star of lines inside.
  function crayonChair(pen, x, floor, tall, color, salt) {
    const round = tall * 0.135, seat = floor - tall * 0.27;
    for (const side of [-1, 1]) {
      const back = x + side * tall * 0.15, middle = x + side * tall * 0.165, y = floor - round;
      crayon(pen, [[back, seat], [back, seat - tall * 0.27], [back + side * tall * 0.06, seat - tall * 0.29]], color, 9, salt + side);
      for (let k = 0; k < 3; k++) { const turn = k * Math.PI / 3 + 0.5, dx = Math.cos(turn) * round * 0.8, dy = Math.sin(turn) * round * 0.8; crayon(pen, [[middle - dx, y - dy], [middle + dx, y + dy]], METAL, 4, salt + k + side * 7); }
      crayonRound(pen, middle, y, round, "#3b3550", 9, salt + side * 5);
    }
    crayon(pen, [[x - tall * 0.12, floor - tall * 0.05], [x + tall * 0.12, floor - tall * 0.05]], METAL, 6, salt + 3);
  }

  // On your head: a cap, a scarf that goes all the way around, or a band over your hair.
  function crayonCover(pen, x, y, head, kind, color, salt) {
    const around = (from, to, far) => Array.from({ length: 13 }, (_, i) => { const turn = Math.PI * (from + (to - from) * i / 12); return [x + Math.cos(turn) * head * far, y + Math.sin(turn) * head * far]; });
    if (kind === "headband") return crayon(pen, [[x - head, y - head * 0.42], [x, y - head * 0.56], [x + head, y - head * 0.42]], color, 9, salt);
    if (kind === "hijab") for (const far of [1, 1.16]) crayon(pen, around(0.42, 2.58, far), color, 10, salt + far);
    else for (const far of [0.62, 0.84, 1.06]) crayon(pen, around(1.06, 1.94, far), color, 11, salt + far);
    if (kind === "hijab") return crayon(pen, [[x - head * 0.5, y + head * 1.15], [x, y + head * 1.35], [x + head * 0.5, y + head * 1.15]], color, 14, salt + 2);
    crayon(pen, [[x - head * 0.2, y - head * 0.42], [x + head * 1.5, y - head * 0.3]], darker(color, 0.2), 9, salt + 3);      // and the brim of the cap
  }

  // The whole sheet, torn out of a notebook. The painter thinks of it as SHEET.wide by SHEET.tall steps.
  const SHEET = { wide: 852, tall: 496 };
  function paintSheet(pen) {
    pen.lineJoin = pen.lineCap = "round";
    inked(pen, () => roundBox(pen, 5, 5, SHEET.wide - 10, SHEET.tall - 10, 12), "#fffaf0", 9, INK);
    for (let y = 48; y < SHEET.tall - 12; y += 29) line(pen, 14, y, SHEET.wide - 14, y, 2, "rgba(76, 134, 198, 0.24)");
    pen.save();
    pen.translate(0, -10);
    paintXaviersFall(pen, 24, SHEET.wide - 40);
    pen.restore();
    for (let y = 40; y < SHEET.tall - 20; y += 42) shape(pen, "#b98058", () => circle(pen, 24, y, 6.5));      // the holes of the rings
  }

  // You, the way he sees you: your skin, your hair, your mat, what you wear on your head, and your chair or your blade.
  const LONG_HAIR = ["braids", "locs", "long", "waves", "tail"];
  function youInCrayon() {
    const { look } = heroNow(), you = { top: matColor("you"), skin: "#c98a5c", hair: "#3b2430", leg: "#3b3550" };
    if (!look) return you;                                                                                      // a hero you drew by hand
    const colorOf = (name, other) => (Me.ME[name] || [])[look[name]] || other, covered = (Me.HAIRDOS[look.hairdo] || {}).cover;
    return { ...you, skin: colorOf("skin", you.skin), hair: covered && look.hairdo !== "headband" ? null : colorOf("hair", you.hair), long: LONG_HAIR.includes(look.hairdo), legs: look.legs,
             cover: covered ? look.hairdo : "", cloth: colorOf("cover", YELLOW), shinyEyes: look.skin > 4 };      // with a small light in them, so you see dark eyes in a dark face
  }

  // Everybody in one line, holding hands. The tall one in the middle is you.
  function paintXaviersFall(pen, left, right) {
    const floor = 420, wide = right - left, you = youInCrayon();
    const all = [
      [0.1, 176, { top: matColor("meche"), skin: "#c58556", hair: "#8d8797", leg: "#7a5bb0" }],                        // Doña Meche and her spoon
      [0.23, 110, { top: "#58b56a", skin: "#a86c45", leg: "#2f7d48" }],                                        // a very serious dinosaur
      [0.345, 122, { top: "#f0b35a", skin: "#b97a50", hair: "#2b1b2e", leg: "#4c86c6" }],                      // Xavier drew himself, too
      [0.475, 268, you],
      [0.61, 118, { top: "#f48fb4", skin: "#d19a6c", hair: "#5a3524", long: true, leg: "#f48fb4" }],
      [0.725, 196, { top: "#5f9c94", skin: "#c98a5c", hair: "#2b1b2e", long: true, leg: "#3b3550" }],          // two cups: that is Vanessa
      [0.875, 188, { top: "#4c86c6", skin: "#a86c45", hair: "#8d8797", leg: "#6b4a3f" }]                       // Don Beto and his bike
    ];
    if (you.legs === "wheels") crayonChair(pen, left + wide * 0.475, floor, 268, darker(you.top, 0.3), 60);
    const hands = all.map(([part, tall]) => [left + wide * part, floor - tall * 0.44, tall]);
    hands.slice(1).forEach(([x, y, tall], i) => {                                                               // first the arms, so nobody lets go
      const [x0, y0, tall0] = hands[i], low = Math.max(y, y0) + 6;
      crayon(pen, [[x0 + tall0 * 0.07, floor - tall0 * 0.6], [(x0 + x) / 2, low], [x - tall * 0.07, floor - tall * 0.6]], "#a5673f", 8, i + 40);
    });
    all.forEach(([part, tall, look], i) => crayonPerson(pen, left + wide * part, floor, tall, look, i * 13 + 5));
    const at = i => left + wide * all[i][0];
    crayon(pen, [[at(0) - 30, 336], [at(0) - 58, 292]], "#8c5a34", 9, 71);                                      // the spoon
    crayonRound(pen, at(0) - 62, 280, 13, "#8c5a34", 7, 72, "#8c5a34");
    for (let k = 0; k < 4; k++) crayon(pen, [[at(1) - 20 + k * 11, 312], [at(1) - 14 + k * 11, 292], [at(1) - 8 + k * 11, 312]], "#2f7d48", 7, 73 + k);
    for (const side of [-1, 1]) crayonRound(pen, at(6) + 62 + side * 28, 404, 20, "#3b3550", 6, 78 + side);
    crayon(pen, [[at(6) + 34, 400], [at(6) + 54, 366], [at(6) + 84, 368], [at(6) + 92, 402], [at(6) + 54, 366]], "#2f9c95", 7, 80);
    for (const side of [-1, 1]) { const x = at(5) + side * 42, y = side < 0 ? 300 : 296; crayon(pen, [[x - 9, y], [x - 7, y + 18], [x + 7, y + 18], [x + 9, y], [x - 9, y]], "#e8705a", 6, 82 + side); }
    crayon(pen, Array.from({ length: 24 }, (_, i) => [left + 40 + i * (wide - 80) / 23, 70 + Math.sin(i / 23 * Math.PI) * 26]), "#3b3550", 5, 84);         // the lamps
    for (let i = 1; i < 12; i++) crayonRound(pen, left + 40 + i * (wide - 80) / 12, 86 + Math.sin(i / 12 * Math.PI) * 26, 12, "#d98a1e", 5, 85 + i, "#ffd23f");
    crayon(pen, Array.from({ length: 30 }, (_, i) => [left + 26 + i * (wide - 60) / 29, 430 + (i % 2) * 7]), "#58b56a", 9, 99);                          // grass, because why not
  }

  function paintCrayon(pen, x, y, turn, color) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    inked(pen, () => { pen.moveTo(-46, -11); pen.lineTo(30, -11); pen.lineTo(50, 0); pen.lineTo(30, 11); pen.lineTo(-46, 11); pen.closePath(); }, color, 5, INK);
    box(pen, -30, -8, 42, 16, lighter(color, 0.35));
    pen.restore();
  }

  // ---------- the way around: two pages ----------

  function drawLookingOut(brush, wide, t) {
    const middle = wide / 2;
    stamp(brush, "looking out", wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, ["#7fb0d8", "#ffd9a0"]);
      paintHouse(pen, middle - 640, 330, FLOOR, { brick: "#c96f55", door: "#4c86c6", doorAt: 0.3, windows: [0.3, 0.72], top: 60 });
      paintHouse(pen, middle - 250, 500, FLOOR, { brick: "#d3a15f", door: "#e8705a", doorAt: 0.5, windows: [0.16, 0.5, 0.84], top: 34, open: true });
      paintHouse(pen, middle + 312, 380, FLOOR, { brick: "#96463f", door: "#f2b84b", doorAt: 0.7, windows: [0.28, 0.7], top: 56 });
      paintTree(pen, middle - 288, FLOOR + 4, 400, ["#f2a03d", "#f7c04f", "#e8743b"]);
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#d8cdbd");
      paintMarigolds(pen, middle - 108, FLOOR + 4, 1.2);
      paintMarigolds(pen, middle + 112, FLOOR + 4, 1.2);
    });
    person(brush, someone(11, { hairdo: "bun" }), "talk", middle - 34, FLOOR - 40, t, { size: 1.95 });
    person(brush, someone(12, { hairdo: "cap" }), "carry", middle + 60, FLOOR + 10, t, { size: 2.1, flip: true });      // a box for the neighbor
    const near = fits(wide, 270) ? 236 : 166;                                                                 // in a narrow picture the next two stand closer, and the last two stay at home
    person(brush, someone(13), "talk", middle + near, FLOOR + 10, t + 2, { size: 2.1 });
    drawCup(brush, middle + near + 32, FLOOR - 92, 1.5, t, "#5ad1c0");
    if (fits(wide, 304)) person(brush, someone(14, { size: 0.64, head: 1.3 }), "stand", middle + 304, FLOOR + 12, t, { size: 2.2, flip: true });
    if (fits(wide, 372)) person(brush, someone(15, { hairdo: "long" }), "stand", middle + 372, FLOOR + 10, t + 1, { size: 2.05, flip: true });
    person(brush, someone(16, { hairdo: "tail" }), "clap", middle - near, FLOOR + 10, t + 1, { size: 2.1 });
  }

  function drawAnyTime(brush, wide, t) {
    const middle = wide / 2, narrow = !fits(wide, 330), x = middle - (narrow ? 4 : 60);
    stamp(brush, "any time", wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, ["#8cc4e6", "#ffe3b0"]);
      paintWallWithDoor(pen, x - 330, x + 330, FLOOR, 30, x, 1, color => color);
      paintTree(pen, middle + 420, FLOOR + 4, 400, ["#f2a03d", "#f7c04f", "#e8743b"]);
      paintSidewalk(pen, 0, FLOOR, wide, 90, "#d8cdbd");
      paintMarigolds(pen, x - 150, FLOOR + 4, 1.4);
      paintMarigolds(pen, x + 330, FLOOR + 6, 1.3);
    });
    person(brush, "margarita", "wave", x + (narrow ? 156 : 176), FLOOR + 8, t, { size: 2.4, flip: true });
    person(brush, "you", "wave", x - (!narrow ? 260 : heroNow().noArms ? 148 : 166), FLOOR + 14, t, { size: heroNow().noArms ? 1.5 : 2.35 });      // in a narrow picture you stand closer, or nobody would see you
  }


  // ---------- the six true cards ----------
  // Each card shows what its words say, with the people you just met.
  // On a phone you see about 200 steps to each side of the middle, so there is everything that counts.
  // The upper left corner stays free: there Xochi flies.

  const ART = {};                          // fall-walk.js, fall-cart.js, fall-rights.js and fall-halloween.js put paintings of their rooms here
  const DAY = ["#8cc4e6", "#ffe3b0"], EVENING = ["#4a3a78", "#b8607c"], PALE_STONE = "#d8cdbd", DUSK_STONE = "#7d6d8a";
  const WHISTLE_COLORS = ["#ffd23f", "#17b890", "#ff5d8f", "#4c86c6", "#e4572e", "#5ad1c0"];

  // Nobody is cut in half at the edge of the picture. dx is counted from the middle.
  const fits = (wide, dx) => Math.abs(dx) < wide / 2 - 46;

  // A whistle on its teal string, around somebody's neck.
  function hangWhistle(brush, x, y, size, color) {
    for (const [wide, tone] of [[5.6, INK], [2.8, "#17706a"]]) {
      brush.beginPath();
      brush.moveTo(x - 7 * size, y - 55 * size);
      brush.lineTo(x + size, y - 45 * size);
      brush.lineTo(x + 8 * size, y - 55 * size);
      brush.lineWidth = wide;
      brush.strokeStyle = tone;
      brush.stroke();
    }
    paintWhistle(brush, x + 2 * size, y - 41 * size, size * 0.27, 0.12, color);
  }

  // card 1: Don Beto's corner, and a shoebox full of whistles
  function drawWhistleCard(brush, wide, t) {
    const middle = wide / 2;
    stamp(brush, "card whistles", wide, pen => {
      paintEveningStreet(pen, wide);
      kit.glow(pen, middle, FLOOR - 90, 330, "255, 206, 120", 0.5);
      inked(pen, () => roundBox(pen, middle - 8, FLOOR - 46, 132, 58, 5), "#a8683c", 5, INK);              // a crate, turned over
      for (const y of [FLOOR - 28, FLOOR - 9]) line(pen, middle - 4, y, middle + 120, y, 4, "#6e4426");
    });
    lampRow(brush, wide, 34, t);
    const others = [[-196, 30, "stand", 1], [-316, 31, "stand", 5], [-438, 32, "wave", 3], [314, 33, "stand", 0], [432, 34, "wave", 2]];
    for (const [dx, number, pose, color] of others) {
      if (!fits(wide, dx)) continue;
      person(brush, someone(number), pose, middle + dx, FLOOR + 6, t + number, { size: 2.2, flip: dx > 0 });
      hangWhistle(brush, middle + dx, FLOOR + 6, 2.2, WHISTLE_COLORS[color]);
    }
    person(brush, "beto", "talk", middle - 76, FLOOR + 10, t, { size: 2.35 });
    hangWhistle(brush, middle - 76, FLOOR + 10, 2.35, WHISTLE_COLORS[4]);
    const girl = { x: middle + 186, y: FLOOR + 14, size: 2.5 };
    person(brush, "girl", "hold", girl.x, girl.y, t, { size: girl.size, flip: true });
    const hand = handSpot("girl", "hold", girl.x, girl.y, { size: girl.size, flip: true });
    paintWhistle(brush, hand.x - 10, hand.y - 12, 0.7, -0.2, WHISTLE_COLORS[0]);
    drawFullShoebox(brush, middle + 58, FLOOR - 46);
  }

  function paintEveningStreet(pen, wide) {
    const middle = wide / 2;
    fade(pen, 0, 0, wide, FLOOR, EVENING);
    for (const [x, long, brick, door, doorAt] of [[-1100, 398, "#96463f", "#4c86c6", 0.3], [-702, 400, "#d3a15f", "#e8705a", 0.3], [-302, 602, "#b4513c", "#2f8f83", 0.3], [300, 400, "#96463f", "#f2b84b", 0.72], [700, 400, "#c96f55", "#7a5bb0", 0.3]]) {
      paintHouse(pen, middle + x, long, FLOOR, { brick, door, doorAt, windows: long > 500 ? [0.13, 0.5, 0.86] : [0.26, 0.74], lit: [0, 1, 2, 4, 5], air: dusky });
    }
    paintSidewalk(pen, 0, FLOOR, wide, 90, DUSK_STONE);
  }

  // The street's lamps, from one edge of the picture to the other.
  function lampRow(brush, wide, y, t) {
    const many = Math.max(1, Math.round(wide / 520)), each = (wide + 40) / many;
    for (let i = 0; i < many; i++) drawLampString(brush, i * each - 20, y, (i + 1) * each - 20, y, 1, t + i);
  }

  // x is the middle, y is where it stands.
  function drawFullShoebox(brush, x, y) {
    inked(brush, () => polygon(brush, [x - 58, y - 58, x + 58, y - 58, x + 66, y - 86, x - 50, y - 86]), "#f4e3c4", 5, INK);                    // the lid leans behind the box
    for (let i = 0; i < 9; i++) paintWhistle(brush, x - 44 + (i % 5) * 22 + (i > 4 ? 11 : 0), y - (i > 4 ? 52 : 64), 0.62, (hash(i, 2) - 0.5) * 1.6, WHISTLE_COLORS[(i * 5) % 6]);
    inked(brush, () => roundBox(brush, x - 58, y - 48, 116, 50, 4), "#e9d3ae", 5, INK);
    box(brush, x - 18, y - 36, 36, 22, "#c98a4b");
  }

  // card 2: the line, on its way into the school. In a wide picture it is a very long line
  function drawWalkCard(brush, wide, t) {
    const middle = wide / 2, door = middle + Math.min(152, wide / 2 - 84), size = 1.62;
    stamp(brush, "card walk", wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, DAY);
      for (const [dx, tall] of [[-640, 400], [-820, 360], [560, 400], [760, 370]]) paintTree(pen, door + dx, FLOOR + 2, tall, ["#f2a03d", "#f7c04f", "#e8743b"]);
      pen.save();
      pen.translate(door - 450 * 1.08, FLOOR + 22);
      pen.scale(1.08, 1.08);
      ART.school(pen);
      pen.restore();
      paintSidewalk(pen, 0, FLOOR, wide, 90, PALE_STONE);
    });
    person(brush, someone(35, { hairdo: "bun", glasses: true }), "wave", door + 4, FLOOR - 2, t, { size: 1.62, flip: true });                   // the teacher
    const kid = number => someone(number, { size: 0.5 + hash(number, 1) * 0.12, head: 1.32 });
    const line = [["tia", 88], ["dino", 66], ["girl", 60], ["xavier", 62], ["beto", 70], [kid(36), 72], [kid(37), 60], [kid(38), 60], [someone(39), 68], [kid(40), 70], [kid(41), 60], [kid(42), 60], [someone(43), 70]];
    let x = door;
    handInHand(brush, line.map(([who, gap]) => ({ who, x: x -= gap, y: FLOOR + 22, size, small: who.size < 0.7 || ["dino", "girl", "xavier"].includes(who) })), t);
  }

  // From the front to the back. Every pair meets in the middle, and the small one reaches up.
  function handInHand(brush, line, t) {
    line.forEach((one, i) => {
      const next = line[i + 1];
      if (!i) one.front = { x: one.x + 24 * one.size, y: one.y - 40 * one.size };
      if (next) one.back = next.front = { x: one.x + (next.x - one.x) * (one.small === next.small ? 0.5 : one.small ? 0.36 : 0.64), y: one.y - (one.small && next.small ? 25 : 34) * one.size };
    });
    for (const small of [false, true]) line.forEach((one, i) => { if (Boolean(one.small) === small) person(brush, one.who, "holdHand", one.x, one.y, t + i * 1.7, { size: one.size, hand: one.front, otherHand: one.back }); });
  }

  // card 3: neighbors on bikes buy everything there is
  function drawCartCard(brush, wide, t) {
    const middle = wide / 2;
    stamp(brush, "card cart", wide, pen => {
      fade(pen, 0, 0, wide, FLOOR, DAY);
      paintHouse(pen, middle - 1080, 400, FLOOR - 30, { brick: "#96463f", door: "#f2b84b", doorAt: 0.3, windows: [0.3, 0.74], top: 40 });
      paintHouse(pen, middle - 690, 380, FLOOR - 30, { brick: "#d3a15f", door: "#4c86c6", doorAt: 0.3, windows: [0.3, 0.74], top: 66 });
      paintHouse(pen, middle - 280, 470, FLOOR - 30, { brick: "#c96f55", door: "#2f8f83", doorAt: 0.2, windows: [0.2, 0.52, 0.84], top: 50 });
      paintHouse(pen, middle + 220, 380, FLOOR - 30, { brick: "#96463f", door: "#e8705a", doorAt: 0.7, windows: [0.26, 0.7], top: 36 });
      paintHouse(pen, middle + 640, 400, FLOOR - 30, { brick: "#d3a15f", door: "#7a5bb0", doorAt: 0.3, windows: [0.3, 0.74], top: 60 });
      paintSidewalk(pen, 0, FLOOR - 30, wide, 120, PALE_STONE);
    });
    const rider = (who, dx, y, bike, flip) => {
      person(brush, who, "rideBike", middle + dx, y, t + dx, { size: 1.85, bike, still: true, flip });
      const hand = handSpot(who, "rideBike", middle + dx, y, { size: 1.85, flip });
      ART.bag(brush, hand.x + (flip ? -14 : 14), hand.y + 40, 0.86);                                       // it hangs on the handlebar
    };
    if (fits(wide, 480)) {
      rider(someone(44), 392, FLOOR + 10, "#17b890", false);
      rider(someone(45), -420, FLOOR + 8, "#f2b134", false);
    } else if (fits(wide, 330)) {                                                                              // no room for two more bikes, but for somebody with a bag
      const who = someone(57), x = middle + 326, y = FLOOR + 10, hand = handSpot(who, "handOut", x, y, { size: 2.1, flip: true });
      person(brush, who, "handOut", x, y, t, { size: 2.1, flip: true });
      ART.bag(brush, hand.x - 4, hand.y + 30, 0.9);
    }
    drawCart(brush, middle + 116, FLOOR + 2, t, { size: 1.72, lid: 0.8, steam: 1 });
    person(brush, "meche", "handOut", middle - 14, FLOOR + 14, t, { size: 2.2, flip: true });
    rider("cyclist", -160, FLOOR + 34, "#e4572e", false);
    const hand = handSpot("meche", "handOut", middle - 14, FLOOR + 14, { size: 2.2, flip: true });
    ART.bag(brush, hand.x - 4, hand.y + 30, 0.95);
  }

  // card 4: the studio's front door is wide open, and the light lies on the sidewalk
  function drawDoorCard(brush, wide, t) {
    const middle = wide / 2, y = FLOOR + 6;
    stamp(brush, "card doors", wide, pen => ART.openStudio(pen, wide));
    drawPerson(brush, "margarita", "wave", middle + 44, y - 52, t, { size: 2 });
    const kid = someone(46, { size: 0.6, head: 1.3, hairdo: "braids", glasses: false, skin: "#cf935f", hair: "#3a221c", top: "#ffd23f", bottom: "#4c86c6", cut: "skirt" });
    const mom = someone(47, { hairdo: "long", glasses: false, skin: "#b97a4a", hair: "#2a1a1c", top: "#d9567a", bottom: "#3d3350", cut: "pants" });
    person(brush, mom, "holdHand", middle - 184, y + 4, t, { size: 2, hand: { x: middle - 138, y: y - 62 } });
    person(brush, kid, "wave", middle - 112, y + 2, t + 1, { size: 2, otherHand: { x: middle - 138, y: y - 62 } });
    person(brush, someone(48, { hairdo: "cap" }), "stand", middle + 182, y + 6, t + 1, { size: 2.05, flip: true });
    for (const [dx, number] of [[-306, 49], [-404, 50], [300, 51], [412, 52]]) if (fits(wide, dx)) person(brush, someone(number), number % 2 ? "talk" : "stand", middle + dx, y + 8, t + number, { size: 2.05, flip: dx > 0 });
  }

  // The last card: everybody who helped, under the lamps
  function drawTogetherCard(brush, wide, t) {
    const middle = wide / 2;
    stamp(brush, "card together", wide, pen => {
      paintEveningStreet(pen, wide);
      kit.glow(pen, middle, FLOOR - 110, 420, "255, 206, 120", 0.5);
    });
    lampRow(brush, wide, 40, t);
    person(brush, "meche", "wave", middle + 106, FLOOR - 10, t + 140, { size: 2.4, flip: true });
    drawCart(brush, middle + 238, FLOOR - 8, t, { size: 1.7, lid: 0.5, steam: 1 });                        // in front of her, so the whole sign can be read. The pot stays beside her face
    const all = [["dad", -304, "stand", 2.3], ["tia", -168, "stand", 2.35], ["beto", -30, "stand", 2.4], ["girl", -236, "wave", 2.4], ["dino", -100, "stand", 2.4], ["xavier", 40, "stand", 2.4]];
    for (const [number, dx] of [[53, -408], [54, -512], [55, 424], [56, 530]]) if (fits(wide, dx)) person(brush, someone(number), number % 2 ? "stand" : "wave", middle + dx, FLOOR + 4, t + number, { size: 2.25, flip: dx > 0 });
    for (const [who, dx, pose, size] of all) person(brush, who, pose, middle + dx, FLOOR + (["girl", "dino", "xavier"].includes(who) ? 22 : 6), t + dx, { size, flip: dx > 60 });
    hangWhistle(brush, middle - 30, FLOOR + 6, 2.4, WHISTLE_COLORS[0]);
    hangWhistle(brush, middle - 168, FLOOR + 6, 2.3, WHISTLE_COLORS[1]);
  }


  // ==========================================================
  //  4. THE DOOR
  //  A real door in the street, half open, warm light behind it.
  //  Two ways, side by side, the same size. Neither one is the
  //  brave one, and Xochi says the same thing to both.
  // ==========================================================

  // The wall of the house with the half open door. x is the middle of the door, size makes it bigger.
  function paintWallWithDoor(pen, left, right, floor, top, x, size, air) {
    paintHouse(pen, left, right - left, floor, { brick: "#b4513c", trim: "#e8d8bd", windows: [], top, air });
    const wide = 128 * size, tall = 268 * size, low = floor + 2, lintel = air("#e8d8bd"), door = air("#2f8f83");
    for (let at = low - tall - 84; at > top + 80; at -= 206) for (const side of [-1, 1]) paintWindow(pen, x + side * 118 * size, at, side > 0, air, side + 2);
    for (const side of [-1, 1]) {
      const wx = x + side * 226 * size;
      if (wx - 60 > left && wx + 60 < right) paintWindow(pen, wx, low - 118 * size, side < 0, air, side + 1);
    }
    inked(pen, () => roundBox(pen, x - wide / 2 - 16, low - tall - 26, wide + 32, tall + 26, 6), lintel, 6, INK);
    inked(pen, () => pen.rect(x - wide / 2, low - tall, wide, tall), WARM, 6, INK);
    fade(pen, x - wide / 2 + 3, low - tall + 3, wide - 6, tall - 4, ["#fff3cc", "#ffd98a", "#f2a35c"]);
    shape(pen, "#d98a4e", () => polygon(pen, [x - wide / 2 + 3, low, x - wide * 0.2, low - tall * 0.16, x + wide / 2 - 3, low - tall * 0.16, x + wide / 2 - 3, low]));
    line(pen, x + wide * 0.02, low - tall * 0.62, x + wide / 2 - 10, low - tall * 0.62, 7 * size, "#a8623f");            // hooks, with coats that people left
    for (const [k, color] of ["#e8705a", "#4c86c6", "#7a5bb0"].entries()) {
      const cx = x + wide * (0.1 + k * 0.135);
      inked(pen, () => roundBox(pen, cx - 9 * size, low - tall * 0.6, 19 * size, 62 * size, 7 * size), color, 4, INK);
    }
    // The door itself stands open toward you.
    const hinge = x - wide / 2, edge = hinge - wide * 0.46, more = 24 * size;
    kit.toy(pen, () => polygon(pen, [hinge, low - tall, edge, low - tall - more * 0.4, edge, low + more, hinge, low]), door, 6, INK, () => {
      for (const [a, b] of [[0.07, 0.43], [0.52, 0.92]]) shape(pen, darker(door, 0.2), () => polygon(pen, [hinge - 11 * size, low - tall + tall * a, edge + 12 * size, low - tall + tall * a - more * 0.2, edge + 12 * size, low - tall + tall * b + more * 0.6, hinge - 11 * size, low - tall + tall * b]));
      box(pen, hinge - 7 * size, low - tall - 20, 9 * size, tall + 50, "rgba(255, 233, 176, 0.75)");                      // the light catches its edge
    });
    inked(pen, () => circle(pen, edge + 13 * size, low - tall * 0.45, 7 * size), "#ffd75e", 4, INK);
    // A round wreath of marigolds over the door.
    for (let i = 0; i < 11; i++) { const turn = i / 11 * Math.PI * 2; inked(pen, () => circle(pen, x + Math.cos(turn) * 23 * size, low - tall - 34 * size + Math.sin(turn) * 17 * size, 9 * size), i % 2 ? "#f59a1b" : "#ffc02e", 3, INK); }
  }

  const evening = color => mix(color, "#46346f", 0.42);

  // Where everything is. We ask every time, because a phone can turn.
  function atDoor({ left, right, top, bottom, middle, wide, upright }) {
    if (upright) return { floor: 410, x: middle + 8, size: 1, you: middle - 206, her: middle + 158, people: 2.05, buttons: { left: left + 26, right: right - 26, y: 456, tall: 150 } };
    if (wide > 1000) return { floor: 440, x: left + 338, size: 1, you: left + 120, her: left + 494, people: 2, buttons: { left: left + 634, right: right - 40, y: 166, tall: 162 } };
    if (wide > 860) return { floor: 440, x: left + 214, size: 0.8, you: left + 62, her: left + 340, people: 1.7, buttons: { left: left + 432, right: right - 22, y: 150, tall: 146 } };      // a small phone on its side
    return { floor: 282, x: middle, size: 0.62, you: middle - 158, her: middle + 112, people: 1.3, buttons: { left: middle - 270, right: middle + 270, y: 314, tall: 108 } };
  }

  // What you can touch here: two ways, and small and plain under them the page for grown-ups and the Spanish button.
  function doorButtons(room) {
    const { buttons: { left, right, y, tall } } = atDoor(room.box), finger = Math.max(FINGER / view.scale, 36), half = (right - left - 20) / 2, list = [
      { id: "along", x: left, y, wide: half, tall, words: inWords(DOOR.along) },
      { id: "around", x: left + half + 20, y, wide: half, tall, words: inWords(DOOR.around) }
    ];
    const under = y + tall + 5, wideAll = right - left;
    list.push({ id: "grownups", small: true, x: left, y: under, wide: wideAll, tall: finger, words: "For grown-ups" });
    if (spanishIsReady()) list.push({ id: "spanish", small: true, x: left, y: under + finger, wide: wideAll, tall: finger, words: "Leer en español", on: Story.spanish });
    return list;
  }

  function drawDoorButtons(brush, room) {
    const all = doorButtons(room), letters = Math.max(25, 17.5 / view.scale), last = all[all.length - 1], { buttons } = atDoor(room.box);
    brush.textAlign = "center";
    all.forEach((one, i) => {
      if (one.small) drawPlainLink(brush, one, letters);
      else drawWay(brush, room, one);
      const more = one.small ? -2 : 7;
      if (i === room.glow) outline(brush, "#ffffff", 6, () => roundBox(brush, one.x - more, one.y - more, one.wide + more * 2, one.tall + more * 2, 18));
    });
    brush.font = "500 " + letters + "px ui-rounded, system-ui, sans-serif";
    brush.fillStyle = "rgba(255, 244, 225, 0.85)";
    brush.fillText(inWords(DOOR.talk), (buttons.left + buttons.right) / 2, last.y + last.tall + letters * 1.05);
  }

  function outline(brush, color, wide, trace) { brush.beginPath(); trace(); brush.lineWidth = wide; brush.strokeStyle = color; brush.stroke(); }

  // The same yellow button twice, each with a small round picture for everybody who can not read yet.
  function drawWay(brush, room, one) {
    const finger = room.finger, down = finger && room.beatTime > BUTTONS_WAIT && inside(one, finger.x, finger.y) ? 5 : 0, { x, y, size: r } = wayPicture(one);
    shape(brush, INK, () => roundBox(brush, one.x - 2, one.y + 5, one.wide + 4, one.tall + 3, 20));
    inked(brush, () => roundBox(brush, one.x, one.y + down, one.wide, one.tall, 18), YELLOW, 6, INK);
    brush.save();
    brush.beginPath();
    circle(brush, x, y + down, r);
    brush.clip();
    brush.drawImage(room.strip("way " + one.id, 100, 100, pen => paintWay(pen, one.id)), x - r, y + down - r, r * 2, r * 2);
    brush.restore();
    outline(brush, INK, 11, () => circle(brush, x, y + down, r));
    brush.font = "700 " + Math.max(34, 21 / view.scale) + "px ui-rounded, system-ui, sans-serif";
    brush.fillStyle = INK;
    brush.fillText(one.words, x, one.y + down + one.tall - 18, one.wide - 20);
  }

  // Plain words with a line under them, like every link.
  function drawPlainLink(brush, one, letters) {
    const words = (one.on ? "✓ " : "") + one.words, x = one.x + one.wide / 2, y = one.y + one.tall / 2;
    brush.font = "700 " + letters + "px ui-rounded, system-ui, sans-serif";
    brush.fillStyle = CREAM;
    brush.fillText(words, x, y + letters * 0.35);
    const half = brush.measureText(words).width / 2;
    line(brush, x - half, y + letters * 0.6, x + half, y + letters * 0.6, 3, CREAM);
  }

  const wayPicture = one => ({ id: one.id, x: one.x + one.wide / 2, y: one.y + 9 + (one.tall - 68) / 2, size: Math.max((one.tall - 68) / 2, FINGER / 2 / view.scale) });

  // Two small pictures: the open door, and the street with the sun at the end of it.
  function paintWay(pen, id) {
    if (id === "along") {
      fade(pen, 0, 0, 100, 100, ["#b4513c", "#c9694f"]);
      inked(pen, () => roundBox(pen, 27, 12, 52, 100, 4), "#e8d8bd", 4, INK);
      fade(pen, 34, 20, 38, 80, ["#fff3cc", "#ffd07a"]);
      inked(pen, () => polygon(pen, [34, 19, 16, 13, 16, 101, 34, 92]), "#2f8f83", 4, INK);
      return;
    }
    fade(pen, 0, 0, 100, 62, ["#8cc4e6", "#ffe3b0"]);
    kit.glow(pen, 62, 40, 44, "255, 240, 180", 1);
    inked(pen, () => circle(pen, 62, 40, 13), YELLOW, 4, INK);
    inked(pen, () => { pen.moveTo(-5, 60); pen.quadraticCurveTo(40, 48, 105, 58); pen.lineTo(105, 105); pen.lineTo(-5, 105); pen.closePath(); }, "#7bb661", 4, INK);
    inked(pen, () => { pen.moveTo(30, 105); pen.quadraticCurveTo(46, 74, 58, 55); pen.lineTo(68, 55); pen.quadraticCurveTo(70, 76, 80, 105); pen.closePath(); }, "#f0dfc4", 4, INK);
    paintMarigolds(pen, 19, 92, 0.75);
  }

  const inside = (one, x, y) => x > one.x - 6 && x < one.x + one.wide + 6 && y > one.y - 4 && y < one.y + one.tall + 6;

  // The hand of this door. A tap next to the buttons is no mistake here, and thinking is fine:
  // no thumb points at one of the two. After a very long quiet we walk around, never along: that is a choice.
  addHand("fallChoose", {
    quietIsRight: true,
    step(room) { if (room.quiet > DOOR_WAITS) room.done(); },
    tap(room, beat, x, y) { const one = doorButtons(room).find(button => inside(button, x, y)); if (one && room.beatTime > BUTTONS_WAIT) this.pick(room, one.id); },
    key(room, beat, name) {
      if (room.beatTime < BUTTONS_WAIT) return;
      const all = doorButtons(room), turn = { left: all.length - 1, right: 1 }[name];
      if (name === "jump" && room.glow >= 0) return this.pick(room, all[room.glow].id);
      room.glow = room.glow < 0 || !turn ? 0 : (room.glow + turn) % all.length;            // the first key only shows where you are
    },
    pick(room, id) {
      Sound.play("pop");
      if (id === "grownups") return GrownUps.open();                                      // and back again to this door
      if (id === "spanish") { Story.spanish = !Story.spanish; return room.say(inWords(DOOR.help)); }
      room.my.way = id;
      room.done();
    },
    play(room) { const [one] = doorButtons(room); return [["wait", BUTTONS_WAIT + 0.1], ["tap", one.x + one.wide / 2, one.y + one.tall / 2], ["wait", 0.2], ["tap", one.x + one.wide / 2, one.y + one.tall / 2]]; }
  });

  addRoom("fallDoor", {
    chapter: "fall", name: "The door", music: null, calm: true,
    start: () => ({ way: "", went: 0 }),
    beats: [
      { say: () => inWords(DOOR.hard) },
      { say: () => inWords(DOOR.sad) },
      { hand: "fallChoose", say: () => inWords(DOOR.help), start: room => { room.glow = -1; },                         // -1: no way glows before you use the keys
        spots: room => doorButtons(room).filter(one => !one.small).map(wayPicture),
        done: room => { room.my.way = room.my.way || "around"; } },
      { slow: true, seconds: 3, say: () => inWords(DOOR.okay), start: room => { room.my.went = room.time; },
        done: room => { if (room.my.way === "around" && Story.isOn()) Story.goTo("fallAround"); } }
    ],

    draw(brush, room, t) {
      const my = room.my, at = atDoor(room.box), { left, right } = room.box;
      room.painted(brush, "door", (pen, box) => paintDoorStreet(pen, box, atDoor(box)));
      const shine = 0.62 + Math.sin(t * 1.3) * 0.05 + (my.went && my.way === "along" ? soft((t - my.went) / 2.5) * 0.3 : 0);
      kit.glow(brush, at.x, at.floor - 120 * at.size, 330 * at.size, "255, 217, 138", shine);
      // You go in, or you go along the street. Both ways are warm.
      const walk = my.went ? soft((t - my.went) / 2.8) : 0, to = my.way === "around" ? right + 90 : at.x + 14, x = at.you + (to - at.you) * walk, y = at.floor + 22 - (my.way === "along" ? walk * 20 : 0);
      person(brush, "margarita", my.went ? "wave" : "stand", at.her, at.floor + 12, t, { size: at.people, flip: true });
      person(brush, "you", my.went ? "walk" : "stand", x, y, t, { size: at.people * (my.way === "along" ? 1 - walk * 0.12 : 1) });
      const xochi = { x: x + 62 * at.people, y: y - 74 * at.people + Math.sin(t * 2) * 5 };
      kit.glow(brush, xochi.x, xochi.y, 74 * at.people * 0.7, "255, 232, 150", 0.85);
      drawXochi(brush, xochi.x, xochi.y + 22 * at.people, t, at.people * 0.42);
      if (room.beat.hand === "fallChoose" && !room.together) drawDoorButtons(brush, room);
    }
  });

  function paintDoorStreet(pen, { left, top, wide, tall, bottom, upright }, at) {
    const roof = upright ? top + 150 : at.size < 1 ? top + 46 : top + 18;
    fade(pen, left, top, wide, at.floor - top, ["#4a3a78", "#b8607c", "#f29a6b"]);
    for (let i = 0; i < 16; i++) shape(pen, "rgba(255, 246, 215, 0.7)", () => circle(pen, left + hash(i, 1) * wide, top + hash(i, 2) * (roof - top + 60), 1.8 + hash(i, 3) * 1.6));
    paintHouse(pen, at.x + 338 * at.size, 420, at.floor, { brick: "#d3a15f", door: "#e8705a", doorAt: 0.5, windows: [0.5], lit: [1], air: evening, top: roof + 44 });
    paintHouse(pen, at.x - 338 * at.size - 420, 420, at.floor, { brick: "#96463f", door: "#f2b84b", doorAt: 0.5, windows: [0.5], lit: [1, 2], air: evening, top: roof + 60 });
    paintWallWithDoor(pen, at.x - 336 * at.size, at.x + 336 * at.size, at.floor, roof, at.x, at.size, evening);
    paintSidewalk(pen, left, at.floor, wide, 66, "#8f7d99");
    fade(pen, left, at.floor + 66, wide, bottom - at.floor, ["#4b3f66", "#332a4e"]);
    line(pen, left, at.floor + 66, left + wide, at.floor + 66, 5, INK);
    shape(pen, "rgba(255, 217, 138, 0.5)", () => polygon(pen, [at.x - 60 * at.size, at.floor + 3, at.x + 62 * at.size, at.floor + 3, at.x + 128 * at.size, at.floor + 64, at.x - 150 * at.size, at.floor + 64]));
    paintMarigolds(pen, at.x + 104 * at.size, at.floor + 4, 1.25 * at.size);
    if (!upright && wide > 860) fade(pen, at.her + 60, top, left + wide - at.her - 60, tall, ["rgba(43, 32, 74, 0)", "rgba(43, 32, 74, 0.86)", "rgba(43, 32, 74, 0.92)", "rgba(43, 32, 74, 0.92)"], true);      // a calm evening behind the words
  }


  // ==========================================================
  //  5. THE MAT BY THE WINDOW
  //  A September day in the training room. The row is one short,
  //  and we find out at once: she is okay, and she has jokes.
  // ==========================================================

  // How long each line stays when nobody taps, in seconds. The whole room is about half a minute.
  const STAYS = { missing: 6, tamales: 10.5, scared: 8.5, hello: 6.5 };
  // Nobody hurries here: so many steps in one second. But no walk is longer than LONGEST_WALK seconds, on a wide screen too.
  const WALKS = 170, LONGEST_WALK = 2.6;

  // Who sits where. The last one stands at the window first, in front of a mat that nobody has rolled out.
  const ROW = { mate1: "m1", mate2: "m2", mate5: "m3", mate4: "m4", mate3: "m5" }, AT_WINDOW = "mate3";
  const LEAVE = ["mate2", "mate1", "mate5", "you", "mate4", "mate3"];                                    // who is near the door goes first

  // Names for places. Everybody walks from one name to another one, so a turned phone moves nobody to a wrong spot.
  // The wall, her window and the patch of sun are where paintStudio paints them.
  function inStudio(area) {
    const { left, right, middle, bottom, upright, wide } = area, { floor: wall, window: glass, hers } = studioPlaces(area);
    const spot = (x, y, size) => ({ x, y, size }), leans = glass.x - glass.wide / 2 - 16;
    if (upright) return {
      wall, window: glass, door: left + 70, round: spot(middle - 34, 96, 1), out: spot(left + 70, wall + 16, 1.25), holder: spot(left + 168, wall + 26, 1.5), teacher: spot(left + 186, wall + 40, 1.5),
      m1: spot(left + 92, wall + 162, 1.35), m2: spot(middle - 44, wall + 138, 1.32), m3: spot(left + 84, wall + 326, 1.62), m4: spot(right - 84, wall + 356, 1.62), m5: spot(middle + 122, wall + 222, 1.4), you: spot(middle - 28, wall + 372, 2),
      look: spot(leans + 6, wall + 46, 1.35), mat: spot(leans, wall + 20, 1.4), sun: spot(hers.x - 4, hers.y + 14, 1.5), bySun: spot(hers.x + 62, hers.y + 4, 1.5)
    };
    const close = wide < 1000, s = close ? 0.86 : 1, near = bottom - 58, back = bottom - 104, x = part => left + wide * part, door = Math.max(left + 66, x(0.07));
    return {
      wall, window: glass, door, round: spot(x(0.5), 258, 0.68), out: spot(door, wall + 14, 1.15 * s), holder: spot(door + 96, wall + 20, 1.4 * s), teacher: spot(Math.max(door + 106, x(0.16)), wall + 42, 1.45 * s),
      m1: spot(x(close ? 0.2 : 0.245), near, 1.4 * s), m2: spot(x(close ? 0.3 : 0.335), back, 1.3 * s), m3: spot(x(close ? 0.385 : 0.42), near + 8, 1.42 * s), m4: spot(x(close ? 0.68 : 0.66), near + 4, 1.42 * s),
      m5: spot(x(close ? 0.585 : 0.72), back, 1.3 * s), you: spot(x(close ? 0.5 : 0.525), near + 20, 1.7 * s),
      look: spot(leans + 4, wall + 40, 1.3 * s), mat: spot(leans, wall + 16, 1.4 * s), sun: spot(hers.x - 6, hers.y + 14, 1.5 * s), bySun: spot(hers.x + 60, hers.y + 4, 1.4 * s)
    };
  }

  const stays = name => ({ from: name, to: name, since: -99, wait: 0 });

  function go(room, who, to, wait = 0) {
    const mover = room.my.people[who];
    room.my.people[who] = { from: mover.to, to, since: room.time, wait };
  }

  // Where somebody is right now, and if they are walking.
  function whereIs(room, who, at) {
    const { from, to, since, wait } = room.my.people[who], a = at[from], b = at[to], far = Math.hypot(b.x - a.x, b.y - a.y), time = room.time - since - wait;
    const part = far < 1 ? 1 : soft(time / Math.min(LONGEST_WALK, far / WALKS));
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, size: a.size + (b.size - a.size) * part, walks: part > 0 && part < 1, there: part >= 1, left: b.x < a.x };
  }

  const everybodyIsOut = room => { const at = inStudio(room.box); return LEAVE.every(who => room.my.people[who].to === "out" && whereIs(room, who, at).there); };

  // The hand of this room: look. Each line has its own time, and a tap goes on sooner.
  // until: the picture has to be finished first. There a tap waits until Margarita holds the door.
  addHand("fallLook", {
    quietIsRight: true,
    step(room, beat) { if (room.beatTime > beat.seconds && (!beat.until || beat.until(room))) room.done(); },
    tap(room, beat) { if (room.beatTime > 0.6 && !(beat.until && room.my.fetch)) room.done(); },
    key(room, beat, name) { if (name === "jump") this.tap(room, beat); },
    play: () => [["wait", 0.8], ["tap"]]
  });

  const windowBeats = [
    { hand: "drag", say: "Training today. Roll out your mat.", patience: 9,
      spots: room => { const { you } = inStudio(room.box); return [{ id: "from", x: you.x + 58 * you.size, y: you.y - 34 * you.size, size: 40 }, { id: "to", x: you.x - 44 * you.size, y: you.y + 4, size: 46 }]; },
      done: room => { room.my.rolled = room.my.rolled || room.time; Sound.play("mat"); } },
    { hand: "fallLook", seconds: STAYS.missing, say: "Doña Meche did not come. She is okay.", start: room => go(room, AT_WINDOW, ROW[AT_WINDOW]) },      // the friend steps away, and you see the mat
    { hand: "fallLook", seconds: STAYS.tamales, say: "She's at her cart on 26th Street. She says you owe her for two tamales from 2022.", start: room => { room.my.round = room.time; Sound.play("chime"); } },
    { hand: "fallLook", seconds: STAYS.scared, say: "She still has to work. And she is scared to walk to class.", start: room => { room.my.round = 0; room.my.fetch = true; } },
    { hand: "fallLook", seconds: STAYS.hello, until: everybodyIsOut, say: "We don't ask why. We go say hello.", start: room => { room.my.leaves = true; } }
  ];

  addRoom("fallWindow", {
    chapter: "fall", name: "The mat by the window", music: "studio", calm: true,
    start: () => ({
      people: { margarita: stays("teacher"), you: stays("you"), ...Object.fromEntries(Object.entries(ROW).map(([who, spot]) => [who, stays(who === AT_WINDOW ? "look" : spot)])) },
      rolled: 0, round: 0, mat: "window", fetch: false, leaves: false
    }),
    beats: windowBeats,

    // Margarita has a plan, and she finishes it, however fast somebody taps: to the window, with the mat into the sun, then to the door.
    // Only when she holds the door, the row goes out.
    step(room) {
      const my = room.my, { to } = my.people.margarita;
      if (!my.fetch || !whereIs(room, "margarita", inStudio(room.box)).there) return;
      if (to === "teacher") go(room, "margarita", "look");
      else if (to === "look") { my.mat = "carried"; go(room, "margarita", "bySun", 0.4); }
      else if (to === "bySun" && my.mat === "carried") { my.mat = "sun"; Sound.play("mat"); }
      else if (to === "bySun" && my.leaves) go(room, "margarita", "holder", 0.3);
      else if (to === "holder") { my.fetch = false; LEAVE.forEach((who, i) => go(room, who, "out", 0.2 + i * 0.45)); }
    },

    draw(brush, room, t) {
      const my = room.my, at = inStudio(room.box);
      room.painted(brush, "studio", (pen, box) => paintTrainingRoom(pen, box, inStudio(box)));
      drawSunbeam(brush, at, t);
      const green = matColor("meche");
      const things = [];                                                                                      // far things first
      for (const who in my.people) things.push({ y: whereIs(room, who, at).y, draw: () => drawStudent(brush, room, who, at, t) });
      if (my.mat === "window") things.push({ y: at.mat.y, draw: () => drawRolledMat(brush, at.mat.x, at.mat.y, at.mat.size, green, 0.12) });
      if (my.mat === "sun") things.push({ y: at.sun.y, draw: () => { kit.glow(brush, at.sun.x, at.sun.y - 40, 110, "255, 236, 170", 0.8); drawRolledMat(brush, at.sun.x, at.sun.y, at.sun.size, green, 0.06); } });
      if (!my.rolled) things.push({ y: at.you.y + 2, draw: () => drawYourRoll(brush, room, at.you) });
      things.sort((a, b) => a.y - b.y).forEach(one => one.draw());
      if (my.round) drawRoundPicture(brush, room, at.round, soft((t - my.round) / 0.7), t);
      if (room.beatNow === 1) { const ring = soft((room.beatTime - 0.8) / 0.8); drawRing(brush, at.mat.x + 4, at.mat.y - 44 * at.mat.size, 62 * at.mat.size, ring, "rgba(255, 210, 63, 0.9)"); }
    }
  });

  // One person of the row, on a mat or on the way out.
  function drawStudent(brush, room, who, at, t) {
    const now = whereIs(room, who, at), { my } = room, { to } = my.people[who], teacher = who === "margarita", you = who === "you";
    if (you ? my.rolled : !teacher && to !== "look") drawFlatMat(brush, at, who, you ? Math.min(1, (room.time - my.rolled) * 2.4) : 1);
    if (to === "out" && now.there) return;                                                                    // already outside, in the sun
    const carries = teacher && my.mat === "carried", holdsDoor = to === "holder" && now.there;
    let pose = "sit";
    if (carries) pose = "carryMat";
    else if (now.walks) pose = "walk";
    else if (teacher) pose = holdsDoor ? "holdDoor" : to === "teacher" ? "talk" : "stand";
    else if (to === "look" || (you && !my.rolled) || my.leaves) pose = "stand";
    const flip = now.walks ? now.left : teacher ? holdsDoor : to === "look" || at[to].x > at.you.x;
    person(brush, who, pose, now.x, now.y, t + now.size * 7, { size: now.size, flip, holds: carries ? "greenMat" : undefined });
  }

  // Everybody has a mat in their own color. Only one is green like this, and it is hers: a child follows it through the whole fall.
  function drawFlatMat(brush, at, who, open) {
    const place = at[ROW[who] || who], wide = place.size * 1.02;
    brush.save();
    brush.translate(place.x - 40 * wide, place.y + 3);
    brush.scale(Math.max(0.05, open), 1);
    inked(brush, () => polygon(brush, [8 * wide, -7 * wide, 76 * wide, -7 * wide, 88 * wide, 9 * wide, -8 * wide, 9 * wide]), matColor(who), 4, INK);
    brush.restore();
  }

  // Your own mat, still rolled up. It goes with your finger.
  function drawYourRoll(brush, room, you) {
    const finger = room.holding && room.finger && room.finger.y ? room.finger : null;
    drawRolledMat(brush, finger ? finger.x : you.x + 58 * you.size, finger ? finger.y + 30 : you.y + 4, you.size * 0.8, matColor("you"), finger ? 1.35 : 0.1, null);
  }

  // A small round picture. Xochi shows you: there she is, and she is fine.
  function drawRoundPicture(brush, room, { x, y, size }, open, t) {
    const r = 150 * size * open;
    if (r < 8) return;
    kit.glow(brush, x, y, r * 1.65, "255, 226, 140", 0.8);
    brush.save();
    brush.beginPath();
    circle(brush, x, y, r);
    brush.clip();
    brush.translate(x, y);
    brush.scale(size * open, size * open);
    brush.drawImage(room.strip("her corner", 304, 304, paintHerCorner), -152, -152, 304, 304);
    drawPerson(brush, "meche", "handOut", -48, 122, t, { size: 1.66, holds: "spoon" });
    drawCart(brush, 58, 126, t, { size: 0.98, lid: 0.7 });
    drawTwoFingers(brush, -112, 6 + Math.sin(t * 4) * 3, (NEIGHBORS.meche || {}).skin || "#c58556");
    brush.restore();
    for (const [color, fat] of [[INK, 17], [CREAM, 9]]) { brush.beginPath(); circle(brush, x, y, r); brush.lineWidth = fat * size; brush.strokeStyle = color; brush.stroke(); }
    drawXochi(brush, x - r * 1.16, y + r * 0.1 + Math.sin(t * 2.4) * 4, t, 0.62 * size * open);
  }

  // Two fingers up: two tamales. She has not forgotten.
  function drawTwoFingers(brush, x, y, skin) {
    for (const grow of [7, 0]) {
      const color = grow ? INK : skin;
      line(brush, x - 5, y, x - 11, y - 29, 10 + grow, color);
      line(brush, x + 6, y, x + 10, y - 29, 10 + grow, color);
      line(brush, x + 2, y + 6, x + 22, y + 48, 12 + grow, color);
      shape(brush, color, () => circle(brush, x, y + 5, 13 + grow / 2));
    }
    line(brush, x - 8, y + 4, x + 7, y + 6, 3, darker(skin, 0.3));
  }

  function paintHerCorner(pen) {
    fade(pen, 0, 0, 304, 304, ["#8cc4e6", "#ffe0ae"]);
    paintHouse(pen, -40, 180, 262, { brick: "#b4513c", door: "#2f8f83", windows: [0.5], top: 30, curtain: "#f2b84b" });
    paintHouse(pen, 142, 220, 262, { brick: "#d3a15f", door: "#e8705a", windows: [0.34, 0.8], top: 52 });
    paintSidewalk(pen, 0, 262, 304, 60, "#d8cdbd");
  }

  // The studio by day, like in every chapter. This room only adds the open door on the left.
  function paintTrainingRoom(pen, area, at) {
    paintStudio(pen, area, 0.95);
    paintOpenDoor(pen, at.door, at.wall);
  }

  // The way out: daylight, and the street behind it.
  function paintOpenDoor(pen, x, low) {
    const half = 50, tall = 218;
    inked(pen, () => roundBox(pen, x - half - 11, low - tall - 12, half * 2 + 22, tall + 12, 5), "#fffaf0", 6, INK);
    kit.toy(pen, () => pen.rect(x - half, low - tall, half * 2, tall), "#ffe9b0", 5, INK, () => {
      fade(pen, x - half, low - tall, half * 2, tall, ["#a9d5e6", "#ffe9b0"]);
      box(pen, x - 8, low - 150, 70, 110, "#c96f55");
      box(pen, x + 8, low - 122, 20, 34, "#ffe9b0");
      box(pen, x - half, low - 40, half * 2, 42, "#d8cdbd");
    });
    shape(pen, "rgba(255, 233, 176, 0.55)", () => polygon(pen, [x - half, low + 3, x + half, low + 3, x + half + 60, low + 74, x - half + 34, low + 74]));
    kit.toy(pen, () => polygon(pen, [x + half, low - tall, x + half + 30, low - tall - 8, x + half + 30, low + 16, x + half, low]), "#2f8f83", 5, INK, () => {      // the door itself, wide open
      shape(pen, "#58b5a7", () => polygon(pen, [x + half + 7, low - tall + 22, x + half + 22, low - tall + 18, x + half + 22, low - 106, x + half + 7, low - 106]));
      shape(pen, "#267267", () => polygon(pen, [x + half + 7, low - 88, x + half + 22, low - 88, x + half + 22, low - 6, x + half + 7, low - 14]));
    });
  }

  // The light that falls in, and a few specks of dust in it. The patch of sun on the floor is in paintStudio.
  function drawSunbeam(brush, at, t) {
    const { x, y } = at.sun, { x: glass, y: sill, wide, tall } = at.window, half = wide / 2;
    shape(brush, "rgba(255, 244, 205, 0.22)", () => polygon(brush, [glass - half, sill - tall * 0.7, glass + half, sill - tall * 0.7, x + half, y + 16, x - half * 1.3, y + 16]));
    for (let i = 0; i < 7; i++) {
      const down = (hash(i, 3) + t * 0.02) % 1;
      shape(brush, "rgba(255, 250, 225, 0.85)", () => circle(brush, glass - 40 + hash(i, 1) * 80 + (x - glass) * down, sill - tall * 0.6 + (y - sill + tall * 0.55) * down, 2.4));
    }
  }


  // ==========================================================
  //  6. INTO THE BAG
  //  After so many words your hands get something to do. It is
  //  evening at your table. Xavier's drawing and your whistle go
  //  into the mat bag, and then you light the lamp of this fall.
  //  There is nothing to win here, and nothing you can do wrong.
  // ==========================================================

  const LOOKS = 7;                         // seconds you look at the drawing, when nobody taps
  const LAYS_DOWN = 0.8, GOES_IN = 1.1;    // seconds: the drawing goes to the table, a thing goes into the bag
  const NEXT_WINDOW = 0.28;                // seconds from one bright window to the next one, when your lamp is on
  const BAG = { cloth: "#f0e2c8", strap: "#e07a4a", edge: "#b95a31", inside: "#4a2540", string: "#17706a", notes: ["#4c86c6", "#17b890", "#ffd23f", "#f2803a", "#ff5d8f"] };      // the colors of bag.js

  // Where everything is. We ask every time, because a phone can turn. bag is the middle of the bag, lamp the middle of the paper.
  function onYourTable({ middle, wide, upright }) {
    if (upright) return {
      table: 436, glass: { x: middle - 92, y: -70, wide: 330, tall: 396 }, lamp: { x: middle + 186, y: 118, size: 0.6 },
      big: { x: middle, y: 214, size: 0.64, turn: -0.02 }, drawing: { x: middle - 142, y: 512, size: 0.3, turn: -0.06 }, whistle: { x: middle - 132, y: 706, size: 1.35, turn: 0.1 }, bag: { x: middle + 142, y: 618, size: 2.3 }, crayons: { x: middle + 42, y: 772 }
    };
    const far = Math.min(1, wide / 1150);
    return {
      table: 338, glass: { x: middle - 60 * far, y: 24, wide: 400 * Math.max(0.8, far), tall: 258 }, lamp: { x: middle + 338 * far, y: 142, size: 0.52 },
      big: { x: middle, y: 318, size: 0.64, turn: -0.02 }, drawing: { x: middle - 340 * far, y: 396, size: 0.27, turn: -0.06 }, whistle: { x: middle - 70 * far, y: 462, size: 1.1, turn: 0.1 }, bag: { x: middle + 226 * far, y: 432, size: 1.85 }, crayons: { x: middle - 330 * far, y: 500 }
    };
  }

  // A drag into the bag. One tap is enough, too: then the thing goes in by itself.
  addHand("fallPack", {
    ...HANDS.drag,
    tap(room, beat, x, y) { if (room.spotAt(x, y)) this.arrive(room, beat); else room.miss(); },
    key(room, beat, name) { if (name === "jump" || name === "right") this.arrive(room, beat); },
    play(room) { const [from, to] = room.spots(); return [["slide", from.x, from.y, to.x, to.y, 0.3]]; }
  });

  const packs = (id, sound) => ({
    hand: "fallPack", patience: 9,
    spots: room => { const at = onYourTable(room.box), { x, y } = at[id], { bag } = at; return [{ id: "from", x, y, size: 76 }, { id: "to", x: bag.x, y: bag.y - 16 * bag.size, size: 50 * bag.size }]; },
    done(room) {
      const { my } = room, { x, y } = my.inHand || onYourTable(room.box)[id];
      my.packed[id] = { since: room.time, x, y };
      my.inHand = null;
      room.laterInRoom(GOES_IN * 0.7, () => Sound.play(sound));
    }
  });

  addRoom("fallKeep", {
    chapter: "fall", name: "Into the bag", music: null, calm: true,
    start: () => ({ laid: 0, inHand: null, packed: {}, litAt: 0 }),
    beats: [
      { hand: "fallLook", seconds: LOOKS, say: () => inWords(DRAWING), start: () => Sound.play("paper"), done: room => { room.my.laid = room.time; } },
      packs("drawing", "paper"),
      packs("whistle", "mat"),
      { hand: "tap", patience: 9, sound: null, spots: room => { const { x, y, size } = onYourTable(room.box).lamp; return [{ id: "lamp", x, y, size: 130 * size }]; },
        done: room => { room.my.litAt = room.time; Sound.play("lantern"); } },
      { slow: true, seconds: 5 }                                                                               // one window after the other
    ],
    step(room) { if (room.inHand) room.my.inHand = { ...room.inHand }; },

    draw(brush, room, t) {
      const { my, box: area } = room, at = onYourTable(area), { bag, lamp, glass } = at, lit = my.litAt ? soft((t - my.litAt) / 1.4) : 0;
      room.painted(brush, "table", (pen, area) => paintYourTable(pen, area, onYourTable(area)));
      drawStreetInWindow(brush, glass, t, my.litAt ? t - my.litAt : -1);
      if (lit < 1) box(brush, area.left, area.top, area.wide, area.tall, "rgba(46, 32, 78, " + 0.4 * (1 - lit) + ")");
      drawXochi(brush, glass.x - glass.wide * 0.3, glass.y + glass.tall + 4, t, area.upright ? 1.05 : 0.85);
      drawLampOnHook(brush, room, lamp, lit, t);
      if (lit) kit.glow(brush, bag.x - 60, at.table + 90, 420, "255, 214, 120", 0.45 * lit);

      const things = ["drawing", "whistle"].map(id => ({ id, ...keepsakeNow(room, id, at) }));
      const show = one => drawKeepsake(brush, room, one, at);
      brush.save();
      brush.translate(bag.x, bag.y);
      shape(brush, "rgba(43, 18, 48, 0.3)", () => oval(brush, 6 * bag.size, 41 * bag.size, 58 * bag.size, 8 * bag.size));
      drawBagPart(brush, room, bag, "back");
      brush.restore();
      things.filter(one => one.inside).forEach(show);
      brush.save();
      brush.translate(bag.x, bag.y);
      drawBagPart(brush, room, bag, "front");
      brush.restore();
      things.filter(one => !one.inside).sort((a, b) => Number(Boolean(a.held)) - Number(Boolean(b.held))).forEach(show);
    }
  });

  // Where a keepsake is now: on the table, in your hand, or on its way into the bag. There it gets small, goes over the edge, and a corner still looks out.
  const REST = { drawing: { x: -9, y: -40, size: 0.082, turn: -0.13 }, whistle: { x: 19, y: -31, size: 0.44, turn: 0.35 } };      // in the bag. Times the size of the bag
  function keepsakeNow(room, id, at) {
    const { my, inHand } = room, home = at[id], packed = my.packed[id], { bag } = at, blend = (a, b, part) => a + (b - a) * part;
    const between = (from, to, part) => ({ x: blend(from.x, to.x, part), y: blend(from.y, to.y, part), size: blend(from.size, to.size, part), turn: blend(from.turn, to.turn, part) });
    if (packed) {
      const part = Math.min(1, (room.time - packed.since) / GOES_IN), rest = REST[id], inBag = { x: bag.x + rest.x * bag.size, y: bag.y + rest.y * bag.size, size: rest.size * bag.size, turn: rest.turn }, over = { ...inBag, y: inBag.y - 44 * bag.size };
      return part < 0.55 ? { ...between({ ...home, ...packed }, over, soft(part / 0.55)), held: true } : { ...between(over, inBag, soft((part - 0.55) / 0.45)), inside: true };
    }
    if (id === "drawing" && room.beatNow === 0) return { ...at.big, held: true };
    if (inHand && room.beatNow === (id === "drawing" ? 1 : 2)) return { ...home, x: inHand.x, y: inHand.y, size: home.size * 1.06, held: true };
    if (id === "whistle") return home;
    const down = soft((room.time - my.laid) / LAYS_DOWN);
    return { ...between(at.big, home, down), held: down < 1 };
  }

  // Both are painted once, as big as they ever get.
  function drawKeepsake(brush, room, { id, x, y, size, turn, held, inside }, at) {
    const drawing = id === "drawing", full = drawing ? at.big.size : at.whistle.size * 1.1, [wide, tall] = drawing ? [SHEET.wide, SHEET.tall] : [170, 134];
    const picture = room.strip(id, wide * full, tall * full, pen => { pen.scale(full, full); if (drawing) paintSheet(pen); else paintYourWhistle(pen, wide / 2, tall / 2); });
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    if (drawing && !inside) shape(brush, "rgba(43, 18, 48, 0.26)", () => roundBox(brush, -wide / 2 * size + (held ? 9 : 5), -tall / 2 * size + (held ? 14 : 7), wide * size, tall * size, 8));
    brush.drawImage(picture, -wide / 2 * size, -tall / 2 * size, wide * size, tall * size);
    brush.restore();
  }

  // Your whistle on its string, and your own tune as beads: a short note is round, a long one is long.
  function paintYourWhistle(pen, x, y) {
    const notes = boxes.fall.tune.length < 3 ? READY_TUNE : boxes.fall.tune, wideOf = note => note.long ? 26 : 13, all = notes.reduce((sum, note) => sum + wideOf(note) + 5, -5), fits = Math.min(1, 100 / all);
    pen.translate(x, y);
    pen.lineCap = pen.lineJoin = "round";
    outline(pen, INK, 8, () => traceString(pen));
    outline(pen, BAG.string, 4, () => traceString(pen));
    notes.reduce((left, note) => {
      const wide = wideOf(note), middle = (left + wide / 2) * fits;
      pen.save();
      pen.translate(middle, -36 + (middle / 50) ** 2 * 15);
      pen.rotate(middle * 0.0095);
      inked(pen, () => roundBox(pen, -wide * fits / 2, -6.5, wide * fits, 13, 6.5), BAG.notes[note.pitch] || YELLOW, 3.4, INK);
      pen.restore();
      return left + wide + 5;
    }, -all / 2);
    paintWhistle(pen, 4, 26, 1.02, 0.06);
  }
  function traceString(pen) {
    pen.moveTo(6, 6);
    pen.bezierCurveTo(-20, 0, -70, -8, -52, -21);
    pen.quadraticCurveTo(0, -51, 52, -21);
    pen.bezierCurveTo(70, -8, 24, 0, 8, 6);
  }

  // The mat bag, open. First its back and the dark inside, then what falls in, then its front.
  function drawBagPart(brush, room, { size }, part) {
    const wide = 150, tall = 136;
    brush.drawImage(room.strip("bag " + part, wide * size, tall * size, pen => { pen.scale(size, size); pen.translate(wide / 2 - 10, tall / 2 + 16); paintBagPart(pen, part === "front"); }), (10 - wide / 2) * size, (-16 - tall / 2) * size, wide * size, tall * size);
  }

  function paintBagPart(pen, front) {
    const half = 45, top = -38, low = 40;
    const band = (fat, color, trace) => { outline(pen, INK, fat + 6, trace); outline(pen, color, fat, trace); };
    const handle = (y, up) => band(5, BAG.strap, () => { pen.moveTo(-21, y); pen.bezierCurveTo(-27, y + up, 27, y + up, 21, y); });
    pen.lineCap = pen.lineJoin = "round";
    if (!front) {
      band(6, BAG.strap, () => { pen.moveTo(half - 8, top + 10); pen.bezierCurveTo(half + 26, top + 18, half + 2, low - 6, half + 14, low + 2); });      // the long strap lies on the table
      handle(top - 5, -31);
      return inked(pen, () => { pen.moveTo(8 - half, top); pen.bezierCurveTo(-half * 0.6, top - 15, half * 0.6, top - 15, half - 8, top); pen.quadraticCurveTo(0, top + 22, 8 - half, top); }, BAG.inside, 3.4, INK);
    }
    const cloth = () => {
      pen.moveTo(8 - half, top);
      pen.quadraticCurveTo(0, top + 18, half - 8, top);                                                       // the edge in front hangs lower, so you can look inside
      pen.bezierCurveTo(half - 1, -16, half + 7, 17, half - 1, 32);
      pen.quadraticCurveTo(half - 4, low, half - 15, low);
      pen.lineTo(15 - half, low);
      pen.quadraticCurveTo(4 - half, low, 1 - half, 32);
      pen.bezierCurveTo(-half - 7, 17, 1 - half, -16, 8 - half, top);
      pen.closePath();
    };
    kit.toy(pen, cloth, BAG.cloth, 3.6, INK, () => {
      shape(pen, "rgba(150, 98, 78, 0.2)", () => { pen.moveTo(half * 0.55, top); pen.quadraticCurveTo(half * 0.42, 0, half * 0.66, low + 4); pen.lineTo(half + 20, low + 4); pen.lineTo(half + 20, top); });
      for (const [x, lean] of [[-30, 6], [-19, -4], [16, 5], [32, -6]]) outline(pen, "rgba(150, 98, 78, 0.38)", 2.2, () => { pen.moveTo(x, low - 5); pen.quadraticCurveTo(x + lean, 24, x + lean * 0.6, 10); });      // folds
      for (const [down, fat, color] of [[9, 18, BAG.strap], [19, 3, BAG.edge]]) outline(pen, color, fat, () => { pen.moveTo(-half - 20, top + down - 2); pen.lineTo(8 - half, top + down); pen.quadraticCurveTo(0, top + down + 18, half - 8, top + down); pen.lineTo(half + 20, top + down - 2); });
    });
    handle(top + 15, 27);
    inked(pen, () => kit.star(pen, 0, 21, 5, 13, 6.4, 0.08), matColor("you"), 2.8, INK);
  }

  // The paper lamp of this chapter, the same one as on the string of lamps. It fades from dark to bright.
  function drawLampOnHook(brush, room, { x, y, size }, lit, t) {
    const wide = 340, tall = 470, middle = 240, sway = calmMotion ? 0 : Math.sin(t * 1.2) * 0.012;
    const lamp = on => room.strip(on ? "lamp on" : "lamp off", wide * size, tall * size, pen => { pen.scale(size, size); pen.translate(wide / 2, middle); paintPaperLamp(pen, on); });
    if (lit) kit.glow(brush, x, y, 470 * size, LAMP_LOOK.light, 0.85 * lit);
    inked(brush, () => roundBox(brush, x - 9, y - 236 * size - 8, 18, 14, 4), "#d9a83f", 4, INK);
    brush.save();
    brush.translate(x, y - 236 * size);
    brush.rotate(sway);
    for (const on of [false, true]) {
      brush.globalAlpha = on ? lit : 1;
      if (brush.globalAlpha > 0) brush.drawImage(lamp(on), -wide / 2 * size, (236 - middle) * size, wide * size, tall * size);
    }
    brush.restore();
  }

  // 0, 0 is the middle of the paper. The picture is printed on it, so it takes the color of the light.
  function paintPaperLamp(pen, lit) {
    const half = LAMP_LOOK.wide, high = LAMP_LOOK.tall, ball = () => oval(pen, 0, 0, half, high);
    pen.lineCap = pen.lineJoin = "round";
    line(pen, 0, -234, 0, -high - 8, 8, INK);
    for (const [fat, color] of [[21, INK], [9, LAMP_LOOK.tassels[LAMPS.indexOf("fall") % LAMP_LOOK.tassels.length]]]) for (const x of [-16, 0, 16]) line(pen, x * 0.4, high + 14, x, high + (x ? 68 : 80), fat, color);
    for (const y of [-high - 16, high - 8]) inked(pen, () => roundBox(pen, -40, y, 80, 24, 7), "#4a3a52", 8, INK);
    pen.save();
    pen.beginPath();
    ball();
    pen.clip();
    pen.save();
    pen.translate(-half, -high);
    drawLampPicture(pen, half * 2, high * 2);
    pen.restore();
    for (let i = -3; i <= 3; i++) { const y = i / 4 * high, wide = half * Math.sqrt(1 - i * i / 16); outline(pen, "rgba(43, 27, 51, 0.13)", 4, () => { pen.moveTo(-wide, y - 7); pen.quadraticCurveTo(0, y + 15, wide, y - 7); }); }      // thin wires in the paper
    pen.globalCompositeOperation = "multiply";
    box(pen, -half, -high, half * 2, high * 2, lit ? LAMP_LOOK.warm : LAMP_LOOK.cold);
    pen.globalCompositeOperation = "source-over";
    const light = pen.createRadialGradient(0, 0, 20, 0, 0, 150);
    for (const [part, color] of lit ? [[0, "rgba(255, 246, 190, 0.36)"], [0.62, "rgba(255, 220, 120, 0.1)"], [1, "rgba(255, 140, 40, 0.6)"]] : [[0, "rgba(96, 78, 124, 0.18)"], [0.62, "rgba(96, 78, 124, 0.26)"], [1, "rgba(58, 40, 86, 0.75)"]]) light.addColorStop(part, color);
    box(pen, -half, -high, half * 2, high * 2, light);
    pen.restore();
    outline(pen, INK, 8, ball);
  }

  // ---------- the table and the window ----------

  // The houses across the street, in parts of the glass: from the left, from the top, and how wide. Two of the windows are bright already.
  const ACROSS = [[-0.02, 0.44, 0.35, "#5b3f63"], [0.33, 0.34, 0.34, "#6a4360"], [0.67, 0.48, 0.35, "#54406e"]], AWAKE = [2, 7];
  const windowsAcross = ACROSS.flatMap(([left, top, wide]) => [[0.27, 0.13], [0.73, 0.13], [0.27, 0.33], [0.73, 0.33]].map(([x, y]) => [left + wide * x, top + y]));

  function paintYourTable(pen, { left, top, bottom, wide }, { table, glass, crayons }) {
    const { x, y, wide: w, tall: h } = glass;
    fade(pen, left, top, wide, table - top, ["#7a5678", "#9a6a78"]);
    for (let i = 0; i * 46 < wide; i++) if (i % 2) box(pen, left + i * 46, top, 46, table - top, "rgba(255, 230, 200, 0.05)");      // quiet stripes on the wall
    inked(pen, () => roundBox(pen, x - w / 2 - 20, y - 20, w + 40, h + 34, 8), "#e8d8bd", 6, INK);
    inked(pen, () => pen.rect(x - w / 2, y, w, h), "#2f2a5c", 5, INK);
    pen.save();
    pen.beginPath();
    pen.rect(x - w / 2 + 3, y + 3, w - 6, h - 6);
    pen.clip();
    fade(pen, x - w / 2, y, w, h, ["#2c2858", "#5a4585", "#a8688a"]);
    for (let i = 0; i < 16; i++) shape(pen, "rgba(255, 246, 215, 0.75)", () => circle(pen, x - w / 2 + hash(i, 11) * w, y + hash(i, 12) * h * 0.34, 1.4 + hash(i, 13) * 1.3));
    for (const [from, up, broad, color] of ACROSS) {
      const a = x - w / 2 + from * w, b = y + up * h;
      inked(pen, () => pen.rect(a, b, broad * w, h), color, 4, INK);
      inked(pen, () => roundBox(pen, a - 4, b - 7, broad * w + 8, 12, 3), lighter(color, 0.18), 4, INK);
    }
    windowsAcross.forEach((_, i) => paintSmallWindow(pen, glass, i, "#39315f"));
    paintSidewalk(pen, x - w / 2, y + h * 0.95, w, h * 0.1, "#6d5f80");
    pen.restore();
    inked(pen, () => roundBox(pen, x - w / 2 - 34, y + h + 4, w + 68, 18, 5), "#f3e6cd", 6, INK);                // the sill
    paintMarigolds(pen, x + w * 0.33, y + h + 6, 1.05);
    fade(pen, left, table, wide, bottom - table, ["#d19361", "#b5723f"]);
    for (let i = 1; i < 6; i++) { const low = table + (bottom - table) * (i / 6) ** 1.35; line(pen, left, low, left + wide, low, 3.5, "rgba(120, 66, 34, 0.32)"); }
    line(pen, left, table, left + wide, table, 7, INK);
    line(pen, left, table + 7, left + wide, table + 7, 5, "rgba(255, 235, 200, 0.4)");
    paintCrayon(pen, crayons.x - 24, crayons.y - 12, -0.2, "#e4572e");                                         // Xavier forgot them here
    paintCrayon(pen, crayons.x + 34, crayons.y + 10, 0.12, "#4c86c6");
  }

  function paintSmallWindow(pen, { x, y, wide, tall }, i, color) {
    const [across, down] = windowsAcross[i], w = wide * 0.075, h = tall * 0.12;
    inked(pen, () => pen.rect(x - wide / 2 + across * wide - w / 2, y + down * tall, w, h), color, 3, INK);
  }

  // You lit your lamp. Then somebody across the street does, too, and somebody else, and everybody.
  function drawStreetInWindow(brush, glass, t, since) {
    const { x, y, wide, tall } = glass;
    windowsAcross.forEach(([across, down], i) => {
      const late = AWAKE.includes(i) ? 1 : since < 0 ? 0 : soft((since - 0.7 - (i * 5 % 12) * NEXT_WINDOW) / 0.7);
      if (!late) return;
      brush.save();
      brush.globalAlpha = late;
      paintSmallWindow(brush, glass, i, "#ffdf8c");
      kit.glow(brush, x - wide / 2 + across * wide, y + (down + 0.06) * tall, wide * 0.12, "255, 214, 120", 0.55);
      brush.restore();
    });
    brush.save();
    brush.beginPath();
    brush.rect(x - wide / 2 + 3, y + 3, wide - 6, tall - 6);
    brush.clip();
    drawLampString(brush, x - wide / 2 - 6, y + tall * 0.24, x + wide / 2 + 6, y + tall * 0.19, 1, t);           // the street's own lamps never went out
    brush.restore();
    for (const [color, fat] of [[INK, 15], ["#e8d8bd", 7]]) {
      line(brush, x, y + 2, x, y + tall - 2, fat, color);
      line(brush, x - wide / 2 + 2, y + tall * 0.56, x + wide / 2 - 2, y + tall * 0.56, fat, color);
    }
  }


  // ==========================================================
  //  7. THE CHAPTER
  // ==========================================================

  // Both ways end with the same three things: the whistle and Xavier's drawing (they are there when this lamp
  // is lit), and a tune. Making your own tune only takes the place of the ready one.
  function giveKeepsakes() {
    if (boxes.fall.tune.length < 3) boxes.fall.tune = READY_TUNE.map(note => ({ ...note }));
    keepBox("fall");
  }

  // The small still picture on the string of lamps: a whistle in front of a warm window.
  function drawLampPicture(brush, wide, tall) {
    brush.save();
    brush.scale(tall / 200, tall / 200);
    const across = wide * 200 / tall, middle = across / 2;
    fade(brush, 0, 0, across, 200, ["#3b2f63", "#b8607c"]);
    paintBricks(brush, 0, 0, across, 200, "#6a4068");
    inked(brush, () => roundBox(brush, middle - 62, 18, 124, 164, 6), "#cbb7a0", 6, INK);
    inked(brush, () => brush.rect(middle - 50, 30, 100, 140), WARM, 5, INK);
    fade(brush, middle - 47, 33, 94, 134, ["#fff0c0", "#f7b765"]);
    line(brush, middle, 30, middle, 170, 5, INK);
    line(brush, middle - 50, 96, middle + 50, 96, 5, INK);
    for (const [color, fat] of [[INK, 9], ["#17706a", 5]]) { brush.beginPath(); brush.moveTo(middle - 42, 0); brush.lineTo(middle - 4, 86); brush.lineTo(middle + 34, 0); brush.lineWidth = fat; brush.strokeStyle = color; brush.stroke(); }
    paintWhistle(brush, middle + 4, 112, 1.3, 0.2);
    brush.restore();
  }

  // Somebody closed the game on one of the hard pages? Then the door asks again. Both ways are still open.
  function leftOnHardPage() {
    const { lamp, step, stepName } = boxes.story, [kind, pages] = CHAPTERS.fall.steps[step] || [];
    return lamp === "fall" && stepName !== "" && kind === "pages" && pages === FOUR_PAGES;
  }

  addChapter({
    id: "fall", name: "The Whistle", year: "Fall 2025", theme: "villita", style: "street", seed: 5880,
    you: true, calm: true, stopHere: true, green: "kitchen", picture: drawLampPicture, art: ART,
    begin: () => boxes.gentle.on ? "fallAround" : leftOnHardPage() ? "fallStart" : "",      // the family's switch wins over any bookmark
    steps: [
      ["mark", "fallStart"],
      ["room", "fallDoor"],                                                 // "Walk around" jumps to the mark fallAround
      ["pages", FOUR_PAGES, { skip: false }],
      ["room", "fallWindow"],
      ["room", "fallWhistle"], ["card", CARDS.whistles],
      ["room", "fallWalk"], ["pages", NEXT_MORNING], ["card", CARDS.walk],
      ["room", "fallCart"], ["card", CARDS.cart],
      ["room", "fallRights"], ["card", CARDS.doors],
      ["room", "fallKitchen"],                                              // no card: this was you
      ["room", "fallLights"], ["level", "halloween"], ["room", "fallSlowEnd"],
      ["pages", TWO_HALLOWEENS, { skip: false }], ["card", CARDS.october],
      ["pages", PAGES_AFTER], ["room", "fallKeep"],                         // after so many words, something for your hands
      ["card", CARDS.last], ["jump", "fallEnd"],
      ["mark", "fallAround"],
      ["pages", () => boxes.gentle.on ? [{ ...AROUND_PAGES[0], button: "Go on" }] : AROUND_PAGES, { skip: false }],
      ["mark", "fallEnd"], ["run", giveKeepsakes]
    ]
  });
})();
