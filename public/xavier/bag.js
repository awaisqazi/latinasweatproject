// ============================================================
//  THE MAT BAG: yours from teacher training on.
//  After every chapter there is one more thing in it. It only
//  ever gets fuller. Nothing in it can get lost, and nothing
//  in it has a number.
//
//  MatBag.open();                   the bag opens on the floor. "Back" goes to where you came from
//  MatBag.has();                    is there anything in it yet?
//  MatBag.showButton(button, yes);  the button on the pause page, with your own bag painted on it
//  MatBag.onBack();                 a paint function for puppet.js (h.bag), or null when you don't wear it now
//  MatBag.isYou();                  is your own person playing now? Then the bag may be on them
//
//  It saves nothing. It looks at the chapters you finished
//  (boxes.story.done). So whoever is far already has everything.
// ============================================================

const MatBag = (() => {
  const { kit } = Art, { INK, TAU } = kit;
  const CREAM = "#fff6e2", GOLD = "#ffd23f", ORANGE = "#e07a4a", CLOTH = "#f0e2c8";
  const STRING = "#17706a", CORAL = "#e8705a";     // the string of your whistle and the ball in it, the same as in neighbors.js
  const MITTEN = "#e4572e";                        // a warm red
  const TEAM = ["#ffd166", "#ff7a59"];             // your team's ribbon and its knot, the same as at Sweat Fest
  const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

  // ---------- fun numbers ----------
  const BIGGEST = 1.75;                            // so big may the things get on a big screen
  const AIR = 16;                                  // the room between two things
  const LIFT = 1.14;                               // so much bigger is the thing you tapped
  const TOUCH = 44;                                // nothing is smaller than this for a finger
  const FULL = 14;                                 // with so many things in it, the bag is as round as it gets

  // ---------- the things ----------
  // from: the chapter you finish.   wide, tall: its size on the mat.   turn: how crooked it lies there.   line: what it says when you tap it.
  // only: one more rule. For example, only people in a team have a ribbon.
  // Do you want one more thing? Add a line here, and a painter with the same name in PAINT.
  const THINGS = [
    { id: "notebook", from: "training",   name: "Your notebook",         wide: 104, tall: 126, turn: -0.07, line: "I did that.", sound: "paper" },
    { id: "photo",    from: "lawn",       name: "A photo",               wide: 128, tall: 98,  turn: 0.06,  line: "Right in the middle of the city. Our city.", sound: "paper" },
    { id: "whistle",  from: "fall",       name: "Your whistle",          wide: 116, tall: 98,  turn: 0,     line: "They know your tune!" },
    { id: "drawing",  from: "fall",       name: "Xavier's drawing",      wide: 148, tall: 106, turn: -0.04, line: "Xavier drew the fall for you. You're the tall one.", sound: "paper" },
    { id: "mitten",   from: "doors",      name: "Your mitten",           wide: 64,  tall: 88,  turn: 0.22,  line: "¡Pásale! Come in, it's warm.", sound: "mat" },
    { id: "weights",  from: "loud",       name: "Two little weights",    wide: 104, tall: 78,  turn: 0,     line: "This is our kind of loud!", sound: "tick" },
    { id: "light",    from: "graduation", name: "Your light",            wide: 88,  tall: 88,  turn: 0,     line: "Here. This light is yours now.", sound: "chime" },
    { id: "paper",    from: "graduation", name: "The paper you signed",  wide: 140, tall: 100, turn: 0.05,  line: "A paper with a gold star. It says: you can teach.", sound: "paper" },
    { id: "matCard",  from: "firstclass", name: "The card with the mats", wide: 118, tall: 106, turn: -0.05, line: "No teacher behind you today. You know how.", sound: "paper" },
    { id: "ribbon",   from: "sweatfest",  name: "Your team ribbon",      wide: 88,  tall: 92,  turn: -0.08, line: "Welcome to the team!", sound: "ribbon", only: () => inATeam() },
    { id: "shoes",    from: "gala",       name: "Fancy shoes",           wide: 124, tall: 76,  turn: 0.03,  line: "A museum, in fancy shoes. We brought the party.", sound: "step" },
    { id: "tape",     from: "popups",     name: "A roll of tape",        wide: 88,  tall: 82,  turn: -0.1,  line: "The room is going in boxes. The people are not.", sound: "tape" },
    { id: "marigold", from: "ddlm",       name: "A marigold",            wide: 84,  tall: 112, turn: 0.14,  line: "This quiet isn't empty. It's full of names.", sound: "chime" },
    { id: "cut",      from: "muralpark",  name: "A piece of the ribbon", wide: 116, tall: 74,  turn: -0.06, line: "We're home.", sound: "ribbon" },
    { id: "blank",    from: "nextpage",   name: "An empty page",         wide: 104, tall: 116, turn: 0.07,  line: "And it isn't over. The next page is blank.", sound: "paper" }
  ];

  const done = () => { const { done } = boxes.story || {}; return Array.isArray(done) ? done : []; };
  const inATeam = () => Array.isArray(boxes.story.teams) && boxes.story.teams.length > 0;
  const inTheBag = () => THINGS.filter(one => done().includes(one.from) && (!one.only || one.only()));
  const has = () => inTheBag().length > 0;
  const newest = things => things.reduce((best, one) => done().indexOf(one.from) > done().indexOf(best.from) ? one : best);      // two from the same chapter? Then the first one in the table

  // Your mat gets softer the more you practice: 0 is stiff with curled corners, 1 is flat, 2 has pale marks where your feet and hands go.
  const matAge = () => done().includes("firstclass") ? 2 : done().includes("fall") ? 1 : 0;

  const yourTune = () => { const { tune } = boxes.fall || {}; return Array.isArray(tune) && tune.length ? tune : READY_TUNE; };

  // ---------- small brushes ----------

  const paint = (pen, color, trace) => { pen.fillStyle = color; pen.beginPath(); trace(); pen.fill(); };
  const line = (pen, dots, wide, color) => {
    pen.beginPath();
    dots.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y));
    pen.lineWidth = wide;
    pen.strokeStyle = color;
    pen.stroke();
  };
  const inkLine = (pen, trace, wide, color) => {
    for (const [thick, one] of [[wide + 6, INK], [wide, color]]) { pen.beginPath(); trace(); pen.lineWidth = thick; pen.strokeStyle = one; pen.stroke(); }
  };
  const sheet = (pen, wide, tall, color = CREAM) => {      // a piece of paper, with a little shade on two sides
    kit.toy(pen, () => kit.roundBox(pen, -wide / 2, -tall / 2, wide, tall, 5), color, 4, INK, () => {
      kit.box(pen, wide / 2 - 5, -tall / 2, 5, tall, "rgba(120, 76, 60, 0.13)");
      kit.box(pen, -wide / 2, tall / 2 - 5, wide, 5, "rgba(120, 76, 60, 0.13)");
    });
  };

  // ---------- the painters ----------
  // 0, 0 is the middle of the thing.

  // Small pencil people: first you copy, then you lead, then you teach.
  const PENCIL = {
    up:  [[0, -24, 0, -12], [0, -12, -5, 0], [0, -12, 5, 0], [0, -22, -9, -39], [0, -22, 9, -39]],
    out: [[1, -22, 0, -11], [0, -11, -14, 0], [0, -11, 10, -8], [10, -8, 11, 0], [1, -19, -16, -19], [1, -19, 18, -19]]
  };
  function pencilPerson(pen, move, x, y, size, color) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    for (const [x1, y1, x2, y2] of PENCIL[move]) line(pen, [[x1, y1], [x2, y2]], 3.4, color);
    pen.beginPath();
    pen.arc(0, move === "up" ? -31 : -29, 5.5, 0, TAU);
    pen.stroke();
    pen.restore();
  }

  function crayonPerson(pen, x, floor, tall, { top, skin, hair, leg, legs }, seed) {
    const head = tall * 0.15, shake = n => (kit.hash(seed, n) - 0.5) * 2.4, sits = legs === "wheels";
    for (const side of [-1, 1]) {
      const onBlade = legs === (side < 0 ? "bladeRight" : "bladeLeft"), hip = [x + side * tall * 0.05, floor - tall * 0.36], knee = [x + side * tall * 0.06, floor - tall * 0.16];
      if (sits) crayonWheel(pen, x + side * tall * 0.19, floor - tall * 0.15, tall * 0.15);
      line(pen, [hip, sits || onBlade ? knee : [x + side * tall * 0.07 + shake(side), floor]], tall * 0.09, leg);
      if (onBlade) line(pen, [knee, [x + side * tall * 0.02, floor - tall * 0.08], [x + side * tall * 0.05, floor], [x + side * tall * 0.15, floor]], 3, "#8b90a3");
    }
    for (let i = 0; i < 4; i++) line(pen, [[x - tall * 0.1 + shake(i), floor - tall * (0.36 + i * 0.09)], [x + tall * 0.1 + shake(i + 5), floor - tall * (0.4 + i * 0.09)]], tall * 0.09, top);
    paint(pen, skin, () => kit.circle(pen, x, floor - tall * 0.84, head));
    if (hair) { pen.beginPath(); pen.arc(x, floor - tall * 0.86, head, Math.PI * 0.95, TAU * 1.02); pen.lineWidth = tall * 0.07; pen.strokeStyle = hair; pen.stroke(); }
    paint(pen, INK, () => { for (const side of [-1, 1]) kit.circle(pen, x + side * head * 0.36, floor - tall * 0.85, 1.1); });
    pen.beginPath();
    pen.arc(x, floor - tall * 0.83, head * 0.5, 0.3, Math.PI - 0.3);
    pen.lineWidth = 1.2;
    pen.strokeStyle = INK;
    pen.stroke();
  }

  // One wheel of your chair.
  function crayonWheel(pen, x, y, round) {
    for (let i = 0; i < 3; i++) { const dx = Math.cos(i * TAU / 6 + 0.5) * round, dy = Math.sin(i * TAU / 6 + 0.5) * round; line(pen, [[x - dx, y - dy], [x + dx, y + dy]], 1.2, "#8b90a3"); }
    pen.beginPath();
    kit.circle(pen, x, y, round);
    pen.lineWidth = 3;
    pen.strokeStyle = "#3b3550";
    pen.stroke();
  }

  // You, in the colors of the person you made.
  function yourColors() {
    const { look } = you() || {}, colorOf = (name, other) => look && (Me.ME[name] || [])[look[name]] || other;
    const covered = look && (Me.HAIRDOS[look.hairdo] || {}).cover;          // a scarf or a cap? Then he drew that
    return { top: matHue(), skin: colorOf("skin", "#c98a5c"), hair: colorOf(covered ? "cover" : "hair", "#3b2430"), leg: "#3b3550", legs: look && look.legs };
  }

  function flower(pen, x, y, size) {
    for (const [far, many, round, color] of [[0.66, 11, 0.36, "#f5891f"], [0.4, 8, 0.32, "#ffa63a"], [0.14, 5, 0.24, "#ffc257"]]) {
      const petals = () => { for (let i = 0; i < many; i++) { const way = i / many * TAU + far; kit.circle(pen, x + Math.cos(way) * size * far, y + Math.sin(way) * size * far, size * round); } };
      if (color === "#f5891f") { pen.beginPath(); petals(); pen.lineWidth = 7; pen.strokeStyle = INK; pen.stroke(); }
      else { pen.beginPath(); petals(); pen.lineWidth = 2.6; pen.strokeStyle = "#c9551a"; pen.stroke(); }
      paint(pen, color, petals);
    }
    paint(pen, "#c9551a", () => kit.circle(pen, x, y, size * 0.13));
  }

  function whistle(pen, x, y, size, turn = 0) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(size, size);
    kit.inked(pen, () => { pen.moveTo(-34, -15); pen.lineTo(6, -15); pen.arc(8, 4, 19, -Math.PI / 2, Math.PI * 0.94); pen.lineTo(-12, -1); pen.lineTo(-34, -1); pen.closePath(); }, GOLD, 5, INK);
    paint(pen, "#fff0a8", () => kit.roundBox(pen, -30, -12, 32, 4, 2));
    paint(pen, INK, () => kit.circle(pen, 8, 4, 8));
    paint(pen, CORAL, () => kit.circle(pen, 9, 5, 4.4));
    kit.inked(pen, () => kit.roundBox(pen, -14, -22, 13, 8, 2), "#cf9f1c", 3.4, INK);
    pen.restore();
  }

  function weight(pen, x, y, size, turn) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(size, size);
    kit.inkedLine(pen, -9, 0, 9, 0, 4, "#d8d3e0");
    for (const side of [-1, 1]) {
      kit.toy(pen, () => kit.roundBox(pen, side * 12 - 5, -10, 10, 20, 4), "#7a5bb0", 2.4, INK, () => kit.box(pen, side * 12 - 6, 4, 12, 8, "#5f4390"));
      kit.box(pen, side * 12 - 2.4, -6.5, 2.4, 8, "rgba(255, 255, 255, 0.65)");
    }
    pen.restore();
  }

  function bow(pen, x, y, size, color, knot) {
    for (const side of [-1, 1]) {
      const end = [x, y, x + side * 14 * size, y + 34 * size, x + side * 20 * size, y + 27 * size, x + side * 27 * size, y + 31 * size];
      kit.inked(pen, () => kit.polygon(pen, end), kit.darker(color, 0.12), 3.6, INK);
    }
    for (const side of [-1, 1]) {
      const loop = () => {
        pen.moveTo(x, y);
        pen.bezierCurveTo(x + side * 14 * size, y - 27 * size, x + side * 34 * size, y - 20 * size, x + side * 31 * size, y);
        pen.bezierCurveTo(x + side * 30 * size, y + 17 * size, x + side * 14 * size, y + 14 * size, x, y);
      };
      kit.inked(pen, loop, color, 3.6, INK);
      pen.beginPath();
      pen.moveTo(x + side * 9 * size, y - 3 * size);
      pen.quadraticCurveTo(x + side * 20 * size, y - 12 * size, x + side * 25 * size, y - 4 * size);
      pen.lineWidth = 2.6 * size;
      pen.strokeStyle = "rgba(255, 255, 255, 0.5)";
      pen.stroke();
    }
    kit.inked(pen, () => kit.roundBox(pen, x - 7 * size, y - 8 * size, 14 * size, 15 * size, 5 * size), knot, 3.6, INK);
  }

  function gymShoe(pen, x, y, flip) {
    pen.save();
    pen.translate(x, y);
    pen.scale(flip, 1);
    const shoe = () => {
      pen.moveTo(-26, 18);
      pen.lineTo(-25, -24);
      pen.quadraticCurveTo(-14, -31, -1, -26);
      pen.lineTo(3, -7);
      pen.quadraticCurveTo(25, -5, 33, 9);
      pen.lineTo(33, 18);
      pen.closePath();
    };
    kit.toy(pen, shoe, "#f5b92e", 4, INK, () => {
      paint(pen, "#ffdf7a", () => kit.oval(pen, -13, -16, 7, 18));
      paint(pen, "#cf8f1c", () => kit.oval(pen, 2, 21, 40, 8));
      for (let i = 0; i < 26; i++) paint(pen, kit.pick(["#fffbe0", "#ffe88f", "#d98a1e"], i, 7), () => kit.circle(pen, -25 + kit.hash(i, 3) * 57, -26 + kit.hash(i, 4) * 40, 0.9 + kit.hash(i, 5)));
    });
    for (let i = 0; i < 3; i++) line(pen, [[-5 + i * 6, -17 + i * 7], [5 + i * 5, -21 + i * 7]], 3.2, "#fffdf6");
    kit.inked(pen, () => kit.roundBox(pen, -29, 14, 65, 10, 5), "#fffdf6", 3.6, INK);
    pen.restore();
  }

  function sparkle(pen, x, y, size) { paint(pen, "#fffbe0", () => kit.star(pen, x, y, 4, size, size * 0.22, 0)); }

  const NOTE_COLORS = ["#4c86c6", "#17b890", "#ffd23f", "#f2803a", "#ff5d8f"];      // the same colors as on the evening when you made it

  // Your tune hangs on the string as beads: a short note is round, a long one is long. They are where your fingers put them.
  function beads() {
    const notes = yourTune(), long = 26, short = 13, air = 5, whole = notes.reduce((sum, one) => sum + (one.long ? long : short) + air, -air), fits = Math.min(1, 100 / whole);
    let x = -whole / 2;
    return notes.map(one => {
      const wide = one.long ? long : short, middle = (x + wide / 2) * fits;
      x += wide + air;
      return { x: middle, y: -36 + (middle / 50) ** 2 * 15, turn: middle * 0.0095, wide: wide * fits, tall: 13, color: NOTE_COLORS[one.pitch] || GOLD };
    });
  }

  const PAINT = {
    notebook(pen) {
      const mine = matHue(), red = "#c8443c", teal = "#2f8a86";
      kit.inked(pen, () => kit.roundBox(pen, -50, -52, 104, 114, 7), mine, 4, INK);                         // the cover looks out from under the page
      pen.save();
      pen.translate(-2, 1);
      sheet(pen, 96, 108);
      for (let i = 0; i < 3; i++) line(pen, [[-40, -14 + i * 32], [40, -14 + i * 32]], 1.4, "rgba(76, 134, 198, 0.4)");
      pencilPerson(pen, "up", 10, -18, 0.82, red);                                                          // your teacher shows it
      pencilPerson(pen, "up", -14, -14, 0.68, INK);                                                         // you copy it
      pencilPerson(pen, "out", -15, 18, 0.72, INK);                                                         // you lead one friend
      pencilPerson(pen, "out", 19, 18, 0.62, teal);
      for (let i = 0; i < 5; i++) pencilPerson(pen, "up", -32 + i * 16, 50 - (i % 2) * 3, 0.5, [teal, "#7a5bb0", "#b8632f"][i % 3]);       // and one day it is a whole room
      paint(pen, GOLD, () => kit.star(pen, 36, -40, 5, 8, 3.8, 0.2));
      pen.restore();
      for (let i = 0; i < 6; i++) { pen.beginPath(); pen.arc(-40 + i * 16, -54, 5, 0.6, TAU - 0.9); pen.lineWidth = 3.4; pen.strokeStyle = INK; pen.stroke(); }
    },

    photo(pen) {
      sheet(pen, 124, 94, "#fffdf6");
      pen.save();
      pen.beginPath();
      pen.rect(-54, -39, 108, 72);
      pen.clip();
      kit.box(pen, -54, -39, 108, 40, "#9fd6f2");
      const towers = [[-52, 22], [-38, 30], [-25, 18], [-10, 34], [4, 24], [20, 36], [36, 20], [48, 28]];    // where a tall house stands, and how tall
      towers.forEach(([x, tall], i) => {
        kit.box(pen, x, 4 - tall, 12, tall, i % 2 ? "#7a9cc0" : "#6a8bb2");
        for (let k = 0; k < 3; k++) kit.box(pen, x + 3, 8 - tall + k * 6, 6, 2, "rgba(255, 255, 255, 0.45)");
      });
      kit.box(pen, -54, 2, 108, 34, "#7cbf5b");
      kit.box(pen, -54, 17, 108, 20, "#69ad4d");
      kit.inked(pen, () => { pen.arc(0, 4, 17, Math.PI, 0); pen.closePath(); }, "#f2b84b", 2.4, INK);        // the wooden sunrise on the stage
      for (let i = -2; i <= 2; i++) line(pen, [[i * 3, 2], [i * 7, -9 + Math.abs(i) * 2]], 1.6, "#c97a2a");
      const tops = ["#e4572e", "#17b890", "#7a5bb0", "#ff5d8f", "#ffd23f", "#4c86c6"];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
        const x = -48 + i * 12 + row % 2 * 5, y = 13 + row * 9;
        kit.box(pen, x - 4, y + 2, 8, 3, tops[(i + row * 2 + 3) % 6]);
        line(pen, [[x, y + 2], [x, y - 3]], 3, tops[(i * 5 + row) % 6]);
        for (const side of [-1, 1]) line(pen, [[x, y - 2], [x + side * 3, y - 8]], 1.2, "#8a5638");
        paint(pen, kit.pick(["#8a5638", "#c98a5c", "#a86c45", "#5e3a28"], i, row), () => kit.circle(pen, x, y - 6, 2));
      }
      line(pen, [[33, 20], [33, -30]], 2, INK);                                                              // the flag you held up
      kit.inked(pen, () => { pen.moveTo(33, -31); pen.quadraticCurveTo(42, -35, 51, -29); pen.lineTo(51, -15); pen.quadraticCurveTo(42, -20, 33, -15); pen.closePath(); }, "#2b1b33", 1.6, "#fffdf6");
      for (const side of [-1, 1]) line(pen, [[42 - side * 4, -29], [42 + side * 4, -19]], 2.2, GOLD);
      pen.restore();
    },

    whistle(pen) {
      const { INK } = kit;
      for (const [wide, color] of [[7, INK], [3.4, STRING]]) {
        pen.beginPath();
        pen.moveTo(6, 6);
        pen.bezierCurveTo(-20, 0, -70, -8, -52, -21);
        pen.quadraticCurveTo(0, -51, 52, -21);
        pen.bezierCurveTo(70, -8, 24, 0, 8, 6);
        pen.lineWidth = wide;
        pen.strokeStyle = color;
        pen.stroke();
      }
      for (const one of beads()) drawBead(pen, one);
      whistle(pen, 4, 26, 1.02, 0.06);
    },

    drawing(pen) {
      sheet(pen, 144, 102, "#fffaf0");
      for (let y = -34; y < 48; y += 11) line(pen, [[-68, y], [68, y]], 1.1, "rgba(76, 134, 198, 0.28)");
      for (let i = 0; i < 7; i++) paint(pen, INK, () => kit.circle(pen, -57 + i * 19, -46, 2));
      const people = [                                                                                      // where they stand, how tall, and their colors
        [-56, 46, { top: matColor("meche"), skin: "#c58556", hair: "#8d8797", leg: "#7a5bb0" }],
        [-38, 29, { top: "#58b56a", skin: "#a86c45", leg: "#2f7d48" }],
        [-22, 32, { top: "#f0b35a", skin: "#b97a50", hair: "#2b1b2e", leg: "#4c86c6" }],
        [-3, 66, yourColors()],                                                                             // you're the tall one
        [17, 31, { top: "#f48fb4", skin: "#d19a6c", hair: "#5a3524", leg: "#f48fb4" }],
        [34, 50, { top: "#5f9c94", skin: "#c98a5c", hair: "#2b1b2e", leg: "#3b3550" }],
        [55, 48, { top: "#4c86c6", skin: "#a86c45", hair: "#8d8797", leg: "#6b4a3f" }]
      ];
      for (let i = 1; i < people.length; i++) {                                                             // everybody holds hands with the next one
        const [x0, tall0] = people[i - 1], [x, tall] = people[i], hands = [(x0 + x) / 2, 40 - Math.min(tall, tall0) * 0.42];
        line(pen, [[x0 + tall0 * 0.08, 38 - tall0 * 0.6], hands, [x - tall * 0.08, 38 - tall * 0.6]], 2.6, "#a5673f");
      }
      people.forEach(([x, tall, look], i) => crayonPerson(pen, x, 38, tall, look, i * 13 + 5));
      for (let i = 0; i < 3; i++) line(pen, [[-43 + i * 4, 9], [-41 + i * 4, 4], [-38 + i * 4, 9]], 2, "#2f7d48");      // the dinosaur
      const string = i => [-64 + i * 12.8, -36 + Math.sin(i / 10 * Math.PI) * 6];
      line(pen, Array.from({ length: 11 }, (_, i) => string(i)), 1.8, "#3b3550");
      for (let i = 1; i < 10; i++) { const [x, y] = string(i); paint(pen, i % 2 ? "#ffd23f" : "#f2a03d", () => kit.circle(pen, x, y + 4, 3.6)); }
      line(pen, Array.from({ length: 23 }, (_, i) => [-65 + i * 5.9, 41 + i % 2 * 4]), 3, "#58b56a");
    },

    mitten(pen) {
      const hand = () => {
        pen.moveTo(-22, 22);
        pen.bezierCurveTo(-30, -8, -26, -40, -2, -41);
        pen.bezierCurveTo(16, -41, 20, -20, 18, -6);
        pen.bezierCurveTo(24, -20, 34, -13, 28, 0);                                                         // the thumb
        pen.bezierCurveTo(24, 10, 20, 14, 18, 22);
        pen.closePath();
      };
      kit.toy(pen, hand, MITTEN, 4, INK, () => {
        for (let i = 0; i < 7; i++) line(pen, [[-30, -30 + i * 8], [34, -34 + i * 8]], 2, "rgba(255, 255, 255, 0.17)");
        paint(pen, "rgba(43, 18, 48, 0.16)", () => kit.oval(pen, 22, 14, 14, 34));
        line(pen, [[-15, -22], [-17, 2]], 5, "rgba(255, 255, 255, 0.5)");
      });
      kit.toy(pen, () => kit.roundBox(pen, -26, 18, 48, 22, 8), CREAM, 4, INK, () => {                      // the warm edge
        for (let i = 0; i < 7; i++) line(pen, [[-20 + i * 6.4, 16], [-20 + i * 6.4, 42]], 1.8, "rgba(120, 76, 60, 0.28)");
      });
    },

    weights(pen) { weight(pen, 8, -14, 2.1, 0.42); weight(pen, -6, 14, 2.1, -0.2); },

    // The chapter paints the light itself, so it is really the same one. It is alive: drawThing() paints it again and again.
    light(pen, t = 0) {
      const { drawLight } = CHAPTERS.graduation || {};
      if (drawLight) return drawLight(pen, 0, 0, 1.5, t);
      kit.glow(pen, 0, 0, 56, "255, 240, 180", 0.95);
      for (let i = 0; i < 8; i++) kit.inkedLine(pen, Math.cos(i * TAU / 8) * 29, Math.sin(i * TAU / 8) * 29, Math.cos(i * TAU / 8) * 37, Math.sin(i * TAU / 8) * 37, 4, GOLD);
      for (const [size, color] of [[1.9, "#ff7f50"], [1.05, "#fff7d6"]]) {
        const flame = () => {
          pen.moveTo(0, -13 * size);
          pen.bezierCurveTo(8 * size, -4 * size, 10 * size, 10 * size, 0, 10 * size);
          pen.bezierCurveTo(-10 * size, 10 * size, -8 * size, -4 * size, 0, -13 * size);
        };
        if (size > 1.5) kit.inked(pen, flame, color, 4, INK); else paint(pen, color, flame);
      }
    },

    // The real one, with your real name on it.
    paper(pen) {
      const { drawPaper } = CHAPTERS.graduation || {}, ink = Array.isArray(boxes.story.signature) ? boxes.story.signature : [];
      if (drawPaper) return drawPaper(pen, 0, 0, 134, ink);
      sheet(pen, 134, 96);
      pen.strokeStyle = "#e9a23b";
      pen.lineWidth = 2;
      pen.strokeRect(-61, -42, 122, 84);
      kit.inked(pen, () => kit.star(pen, 0, -24, 5, 13, 6, 0), GOLD, 2.6, INK);
      pen.fillStyle = INK;
      pen.font = "bold 12px " + FONT;
      pen.textAlign = "center";
      pen.fillText("You can teach.", 0, 5);
      line(pen, [[-46, 30], [46, 30]], 1.4, "#b9a48f");
    },

    // A stamp for every class you teach. It is the very same card as in the park and on the wall of My room (cards.js).
    matCard(pen) { TeachCard.draw(pen, -57, -TeachCard.tall(114) / 2, 114); },

    ribbon(pen) { bow(pen, 0, -10, 1.32, ...TEAM); },
    shoes(pen) { gymShoe(pen, -26, -5, 1); gymShoe(pen, 22, 9, 1); sparkle(pen, -46, -25, 9); sparkle(pen, 51, -12, 11); sparkle(pen, 12, -29, 6); },

    tape(pen) {
      kit.inked(pen, () => { pen.moveTo(2, 20); pen.lineTo(38, 18); pen.lineTo(35, 24); pen.lineTo(39, 29); pen.lineTo(35, 37); pen.lineTo(-4, 38); pen.closePath(); }, "#e0b06e", 3.6, INK);
      kit.toy(pen, () => kit.circle(pen, -4, 0, 37), "#d09a56", 4, INK, () => {
        for (const round of [32, 27, 22]) { pen.beginPath(); kit.circle(pen, -4, 0, round); pen.lineWidth = 1.6; pen.strokeStyle = "rgba(120, 76, 40, 0.45)"; pen.stroke(); }
        pen.beginPath();
        pen.arc(-4, 0, 29, Math.PI * 1.05, Math.PI * 1.45);
        pen.lineWidth = 6;
        pen.strokeStyle = "rgba(255, 255, 255, 0.55)";
        pen.stroke();
      });
      kit.inked(pen, () => { kit.circle(pen, -4, 0, 18); }, "#f6e2b8", 3.6, INK);
      paint(pen, "#5b3a52", () => kit.circle(pen, -4, 0, 12.5));
    },

    marigold(pen) {
      inkLine(pen, () => { pen.moveTo(1, -12); pen.quadraticCurveTo(-4, 24, 6, 52); }, 5, "#3fae6e");
      for (const [y, side] of [[24, -1], [36, 1]]) {                                                        // two leaves
        const leaf = () => { pen.moveTo(1, y); pen.quadraticCurveTo(side * 12, y - 20, side * 30, y - 15); pen.quadraticCurveTo(side * 22, y + 5, 1, y); };
        kit.inked(pen, leaf, "#4fbf7c", 3.4, INK);
      }
      flower(pen, 0, -18, 35);
    },

    cut(pen) {
      const red = "#e8384f";
      const wave = () => {
        pen.moveTo(-54, -14);
        pen.bezierCurveTo(-34, -30, -22, 4, 2, -8);
        pen.bezierCurveTo(22, -18, 32, -26, 54, -12);
        pen.lineTo(44, 1);
        pen.lineTo(52, 14);
        pen.bezierCurveTo(32, 2, 22, 10, 2, 20);
        pen.bezierCurveTo(-22, 32, -34, -2, -52, 14);
        pen.lineTo(-44, 1);
        pen.closePath();
      };
      kit.toy(pen, wave, red, 4, INK, () => {
        paint(pen, "#c9253d", () => kit.oval(pen, -18, 14, 20, 12));
        paint(pen, "#ff7a84", () => { kit.oval(pen, 30, -10, 18, 5); kit.oval(pen, -42, -11, 9, 4); });
      });
      for (const [x, y, turn] of [[-12, -29, 0.4], [22, 27, 2.1], [38, -30, 1.2], [-36, 28, 0.9]]) {        // snip!
        pen.save();
        pen.translate(x, y);
        pen.rotate(turn);
        kit.box(pen, -4, -2.4, 8, 4.8, x > 0 ? "#ffb0b6" : red);
        pen.restore();
      }
    },

    blank(pen) {
      pen.save();
      pen.translate(-6, 0);
      sheet(pen, 86, 110);
      kit.inked(pen, () => { pen.moveTo(43, 34); pen.lineTo(43, 52); pen.lineTo(22, 55); pen.closePath(); }, "#ead9b8", 3, INK);      // the corner wants to be turned
      pen.restore();
      pen.save();
      pen.translate(12, 2);
      pen.rotate(-0.92);
      kit.inked(pen, () => { pen.moveTo(-42, -7); pen.lineTo(26, -7); pen.lineTo(44, 0); pen.lineTo(26, 7); pen.lineTo(-42, 7); pen.closePath(); }, GOLD, 3.6, INK);
      kit.box(pen, -34, -1.2, 60, 2.6, "#e0a51f");
      paint(pen, "#f6dcb4", () => kit.polygon(pen, [27, -5.4, 41, 0, 27, 5.4]));
      paint(pen, INK, () => kit.polygon(pen, [36, -2.4, 42, 0, 36, 2.4]));
      kit.inked(pen, () => kit.roundBox(pen, -50, -7, 12, 14, 4), "#ff8fae", 3.4, INK);
      pen.restore();
    }
  };

  function drawBead(pen, { x, y, turn, wide, tall, color }, big = 1) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(big, big);
    kit.inked(pen, () => kit.roundBox(pen, -wide / 2, -tall / 2, wide, tall, tall / 2), color, 3.4, INK);
    line(pen, [[-wide / 2 + 4.5, -2.4], [wide / 2 - 5.5, -2.4]], 2.2, "rgba(255, 255, 255, 0.65)");
    pen.restore();
  }

  // ---------- the bag itself ----------
  // 0, 0 is the middle of the bag. full: 0 to 1, how round it is. open: you look inside. Closed, your rolled mat sits on top.

  function paintBag(pen, { full, open }) {
    const wide = 74 + full * 20, tall = 66 + full * 16, top = -tall / 2, half = wide / 2, dip = open ? 9 : 2, mine = matHue();
    const rim = () => pen.quadraticCurveTo(0, top + dip * 2, half - 8, top);              // the edge in front hangs a little lower, so you can look inside
    const handle = (y, up) => inkLine(pen, () => { pen.moveTo(-wide * 0.24, y); pen.bezierCurveTo(-wide * 0.3, y + up, wide * 0.3, y + up, wide * 0.24, y); }, 5.4, ORANGE);
    pen.save();
    pen.lineCap = pen.lineJoin = "round";
    if (open) {
      const strap = () => {                                                                // it lies on the floor next to the bag
        pen.moveTo(half - 8, top + 10);
        pen.bezierCurveTo(half + 26, top + 18, half + 2, tall / 2 - 6, half + 14, tall / 2 + 2);
        pen.quadraticCurveTo(half + 22, tall / 2 + 7, half + 27, tall / 2 - 5);
      };
      inkLine(pen, strap, 6, ORANGE);
      handle(top - 5, -31);
      kit.inked(pen, () => { pen.moveTo(8 - half, top); pen.bezierCurveTo(-half * 0.6, top - 15, half * 0.6, top - 15, half - 8, top); pen.quadraticCurveTo(0, top + 22, 8 - half, top); }, "#4a2540", 4.6, INK);
    } else paintRoll(pen, top - 8, wide, mine);
    kit.toy(pen, () => {
      pen.moveTo(8 - half, top);
      rim();
      pen.bezierCurveTo(half - 1, -tall * 0.2, half + 5 + full * 5, tall * 0.22, half - 1, tall * 0.4);
      pen.quadraticCurveTo(half - 4, tall / 2, half - 15, tall / 2);
      pen.lineTo(15 - half, tall / 2);
      pen.quadraticCurveTo(4 - half, tall / 2, 1 - half, tall * 0.4);
      pen.bezierCurveTo(-half - 5 - full * 5, tall * 0.22, 1 - half, -tall * 0.2, 8 - half, top);
      pen.closePath();
    }, CLOTH, 4.6, INK, () => {
      paint(pen, "rgba(150, 98, 78, 0.2)", () => { pen.moveTo(half * 0.55, top); pen.quadraticCurveTo(half * 0.42, 0, half * 0.66, tall / 2 + 4); pen.lineTo(wide, tall / 2 + 4); pen.lineTo(wide, top); });
      paint(pen, "rgba(150, 98, 78, 0.18)", () => kit.oval(pen, 0, tall / 2 + 3, wide * 0.6, 9));
      for (const [x, lean] of [[-0.66, 6], [-0.42, -4], [0.36, 5], [0.72, -6]]) {        // the folds of soft cloth
        pen.beginPath();
        pen.moveTo(x * half, tall / 2 - 5);
        pen.quadraticCurveTo(x * half + lean, tall * 0.3, x * half + lean * 0.6, tall * 0.12);
        pen.lineWidth = 2.6;
        pen.strokeStyle = "rgba(150, 98, 78, 0.38)";
        pen.stroke();
      }
      for (const [down, thick, color] of [[9, 20, ORANGE], [19, 3.4, "#b95a31"]]) {        // the orange band, and its dark edge
        pen.beginPath();
        pen.moveTo(-wide, top + down - 2);
        pen.lineTo(8 - half, top + down);
        pen.quadraticCurveTo(0, top + down + dip * 2, half - 8, top + down);
        pen.lineTo(wide, top + down - 2);
        pen.lineWidth = thick;
        pen.strokeStyle = color;
        pen.stroke();
      }
      for (let i = -5; i <= 5; i++) { const x = i * wide / 11, y = top + 11 + dip * (1 - (x / half) ** 2); line(pen, [[x - 2.2, y], [x + 2.2, y]], 1.8, "rgba(255, 246, 226, 0.8)"); }
    });
    handle(top + 6 + dip, open ? 27 : -30);
    kit.inked(pen, () => kit.star(pen, 0, open ? 21 : 15, 5, 14, 6.8, 0.08), mine, 3.4, INK);
    pen.restore();
  }

  // Your own mat, rolled up. You see the end of it as a round snail.
  function paintRoll(pen, y, wide, color) {
    const long = wide + 26;
    kit.toy(pen, () => kit.roundBox(pen, -long / 2, y - 13, long, 27, 12), color, 4.4, INK, () => {
      kit.box(pen, -long / 2, y + 4, long, 12, "rgba(43, 18, 48, 0.2)");
      kit.box(pen, -long / 2 + 9, y - 8, long - 34, 4, "rgba(255, 255, 255, 0.5)");
    });
    for (const x of [-long * 0.26, long * 0.16]) kit.box(pen, x, y - 12, 7, 25, CREAM);
    kit.inked(pen, () => kit.oval(pen, -long / 2 + 9, y, 9.5, 13.5), kit.lighter(color, 0.3), 4, INK);
    pen.beginPath();
    kit.oval(pen, -long / 2 + 9.5, y + 0.5, 3.6, 6);
    pen.lineWidth = 2.6;
    pen.strokeStyle = INK;
    pen.stroke();
  }

  // What hangs on the outside: the whistle, and later two more things. side: -1 is the side everybody sees on your back.
  function paintHanging(pen, wide, tall, side) {
    const owns = id => inTheBag().some(one => one.id === id), edge = side * wide * 0.4;
    if (owns("ribbon")) bow(pen, side * wide * 0.06, -tall / 2 + 11, 0.62, ...TEAM);
    if (owns("weights")) { weight(pen, edge * 0.5, tall / 2 + 2, 1.05, 0.16); weight(pen, edge * 0.5 + 5 * side, tall / 2 + 15, 1.05, -0.12); }
    if (!owns("whistle")) return;
    inkLine(pen, () => { pen.moveTo(edge, -tall / 2 + 14); pen.quadraticCurveTo(edge + side * 8, -8, edge + side * 2, 9); }, 3, STRING);
    whistle(pen, edge + side * 2, 20, 0.72, 1.15);
  }

  const bagSize = full => ({ wide: 74 + full * 20, tall: 66 + full * 16 });
  const howFull = () => Math.min(1, inTheBag().length / FULL);

  // ---------- on your back ----------
  // puppet.js paints it behind you: first the bag, and later one strap over the shirt. Your arms, your head and your hair come after it.

  const STAYS_HOME = ["halloween", "gala"];                                              // levels without it. On Halloween your hands carry something else, and at the gala you wear your best
  // No bag on your back? Then neighbors.js hangs the whistle around your neck. In the rooms of this chapter your back stays free, too.
  // Rooms where you wear it. In a class you put it down, and we don't draw it there.
  const ON_THE_WAY = [
    "doorsHold",
    "sweatfestSetUp",
    "muralDoors",
  ];
  const SHEET = 300, SHARP = 1.25;                                                      // the small canvas with the closed bag
  let packed = { name: "" };
  const measured = new WeakMap();                                                       // what we know about every shirt we saw

  // Your own person in the Story. In Quick play: only when you play as that person.
  function isYou() {
    if (Story.isOn()) return Boolean((Story.chapter() || {}).you);
    return chosenHero.me ? Story.mySlot() >= 0 && slotOf(chosenHero) === Story.mySlot() : Boolean(boxes.story.me) && chosenHero.id === boxes.story.me;
  }
  // The colors of the bag are yours, also when somebody else is playing right now.
  const you = () => { const slot = Story.mySlot(); return slot >= 0 ? { look: Me.people()[slot] } : heroNow(); };
  const matHue = () => { const { look } = you() || {}; return look ? Me.matColor(look) : "#17b890"; };

  function isWorn() {
    if (!has() || !isYou() || scene === "card") return false;
    const room = Rooms.now();
    return room ? ON_THE_WAY.includes(room.id) : Boolean(world) && !STAYS_HOME.includes(world.id);
  }

  // Somebody asks this for every picture, and the answer hardly ever changes. So we only look twice a second, and in every new place.
  let answer = { at: 0 };
  function onBack() {
    const now = performance.now(), place = Rooms.now() || world;
    if (answer.place !== place || answer.scene !== scene || now - answer.at > 500) {
      answer = { place, scene, at: now, bag: isWorn() ? drawOnBack : null };
      if (answer.bag) packTheBag();
    }
    return answer.bag;
  }

  // The closed bag is painted once, and again when there is something new in it.
  function packTheBag() {
    const name = [matHue(), inTheBag().map(one => one.id).join()].join(" ");
    if (packed.name === name) return;
    const full = howFull(), { wide, tall } = bagSize(full);
    const picture = kit.hiddenCanvas(SHEET, SHEET, SHARP, pen => {
      pen.translate(SHEET / 2, SHEET / 2);
      pen.scale(1.15, 1.15);
      paintBag(pen, { full });
      paintHanging(pen, wide, tall, -1);
    });
    packed = { name, picture };
  }

  // Every drawing is different, so we look at the shirt itself: where is the back, and where does the strap go?
  // This happens once for every hero, and again when you change the person you made.
  function measure(hero) {
    const { body } = hero.parts, old = measured.get(body.image);
    if (old && old.words === hero.words) return old;
    const area = paintedArea(body.image), { left, top, wide, tall } = area || { left: 165 - body.left, top: 185 - body.top, wide: 70, tall: 115 };
    const fresh = { words: hero.words, x: Math.max(74, body.left + left - 30), y: Math.max(150, Math.min(290, body.top + top + tall * 0.52)), strap: null };
    // One strap from the shoulder to the hip. It is cut out along the shirt, so it is never in the air.
    if (area && !hero.noArms) fresh.strap = kit.hiddenCanvas(body.image.width, body.image.height, 1, pen => {
      inkLine(pen, () => { pen.moveTo(left + wide * 0.86, top - 6); pen.quadraticCurveTo(left + wide * 0.62, top + tall * 0.36, left - 6, top + tall * 0.7); }, 10, ORANGE);
      pen.globalCompositeOperation = "destination-in";
      pen.drawImage(body.image, 0, 0);
    });
    measured.set(body.image, fresh);
    return fresh;
  }

  // part: "bag" is behind everything, "strap" is over the shirt.
  function drawOnBack(brush, part, hero, h = {}) {
    const { x, y, strap } = hero.parts ? measure(hero) : { x: 126, y: 246 }, swing = h.onGround && Math.abs(h.vx || 0) > 40 ? Math.sin((h.run || 0) * 2) * 0.05 : 0;
    if (part === "strap") { if (strap) brush.drawImage(strap, hero.parts.body.left, hero.parts.body.top); return; }
    brush.save();
    brush.translate(x, y);
    brush.rotate(-0.1 + swing);
    brush.drawImage(packed.picture, -SHEET / 2, -SHEET / 2, SHEET, SHEET);
    brush.restore();
  }

  // ---------- the page ----------

  const LOOK = `
    #bag { padding: 0; gap: 0; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); align-content: stretch; overflow: hidden; touch-action: manipulation; }
    #bag:focus { outline: none; }
    #bag header { flex-wrap: nowrap; padding: calc(12px + var(--top)) max(calc(14px + var(--right)), 4vw) 12px max(calc(14px + var(--left)), 4vw); }
    #bag header button { flex: none; min-width: 84px; }
    #bagFloor { position: relative; overflow: hidden; border-block: 4px solid #2b1b33; background: #c98f5c; }
    #bagFloor canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    #bagFloor button { position: absolute; min-width: 0; min-height: 0; padding: 0; background: none; border: 0; box-shadow: none; border-radius: 18px; transform: none; }
    #bagFloor button:focus-visible { outline: 5px solid #fff; outline-offset: 0; box-shadow: 0 0 0 9px #2b1b33; }
    #bagWords { display: grid; place-content: center; text-align: center; text-wrap: balance; min-height: 5.2em; font-size: 23px; line-height: 1.25;
      padding: 8px max(calc(16px + var(--right)), 5vw) calc(8px + var(--bottom)) max(calc(16px + var(--left)), 5vw); }
    #toBag { display: flex; align-items: center; justify-content: center; gap: 10px; }
    #toBag[hidden] { display: none; }
    #toBag canvas { width: 40px; height: 40px; margin: -4px 0; }
    @media (max-height: 600px) and (orientation: portrait) { #pause { gap: 9px; padding-block: calc(12px + var(--top)) calc(12px + var(--bottom)); } #pause .choices { gap: 8px; } }      /* one more button has to fit */
    @media (max-width: 380px) { #bagWords { font-size: 19px; } #bag h2 { font-size: 26px; } }
    @media (min-width: 900px) and (min-height: 620px) { #bagWords { font-size: 30px; min-height: 3.6em; } }
    /* A phone held sideways: the words stand between the title and Back, so the mat gets all the room. */
    @media (max-height: 560px) and (orientation: landscape) {
      #bag { grid-template: auto minmax(0, 1fr) / auto minmax(0, 1fr) auto; }
      #bag header { display: contents; }
      #bag h2 { grid-area: 1 / 1; align-self: center; margin: 0; padding-left: max(calc(14px + var(--left)), 3vw); font-size: 24px; }
      #bagWords { grid-area: 1 / 2; min-height: 58px; padding: calc(4px + var(--top)) 16px 4px; font-size: 19px; line-height: 1.2; }
      #bag header button { grid-area: 1 / 3; align-self: center; margin: calc(6px + var(--top)) max(calc(14px + var(--right)), 3vw) 6px 0; }
      #bagFloor { grid-area: 2 / 1 / 3 / 4; border-bottom: 0; }
    }
    @media (max-height: 560px) and (max-width: 620px) and (orientation: landscape) { #bag h2 { font-size: 20px; } #bagWords { font-size: 17px; } }`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: LOOK }));

  const ARROWS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
  let page = null, floor = null, words = null, things = [], chosen = null, chosenAt = 0, size = "", ground = null, song = null;

  function make(name, more, ...inside) {
    const one = Object.assign(document.createElement(name), more);
    one.append(...inside);
    return one;
  }

  // The page is made once, the first time you open your bag.
  function build() {
    const picture = make("canvas");
    floor = make("div", { id: "bagFloor" }, picture);
    floor.brush = picture.getContext("2d");
    words = make("p", { id: "bagWords" });
    words.setAttribute("aria-live", "polite");
    page = make("section", { id: "bag", className: "menu page", tabIndex: -1, hidden: true },
      make("header", {}, make("h2", { textContent: "Your mat bag" }), make("button", { className: "leavePage", textContent: "Back", onclick: close })), floor, words);
    page.addEventListener("keydown", event => {
      if (event.code === "Escape") { event.stopPropagation(); return close(); }            // or the same key would do something on the next page, too
      if (!ARROWS[event.code]) return;
      event.preventDefault();
      moveRing(ARROWS[event.code]);
    });
    document.getElementById("pause").after(page);
  }

  function open() {
    if (!has()) return;
    if (!page) build();
    openPage("bag", fill);
    Sound.setPaused(false);                                // here you may hear something. The pause page is quiet again
    Sound.setLight(0);                                     // no light: the band plays very softly, so your things are in front
    page.focus({ preventScroll: true });
    if (!document.body.classList.contains("touching")) things.find(one => one.id === chosen).button.focus({ preventScroll: true });
    requestAnimationFrame(draw);
  }

  function close() {
    if (scene !== "bag") return;
    if (song) song.stop();
    song = ground = null;
    things = [];                                           // the small pictures need memory. Next time they are painted again
    floor.querySelectorAll("button").forEach(one => one.remove());
    Sound.play("select");
    Sound.setLight(null);                                  // the whole band again. A level with people sets its own light
    leavePage();
    setTimeout(() => { if (scene === "pause") Sound.setPaused(true); }, 150);              // let the click finish
  }

  function fill() {
    things = inTheBag().map(one => {
      const button = make("button", { onclick: () => tap(one.id) });
      button.setAttribute("aria-label", one.name);
      return { ...one, button };
    });
    floor.append(...things.map(one => one.button));
    size = "";
    choose(newest(things).id);
  }

  function choose(id) {
    chosen = id;
    chosenAt = performance.now();
    words.textContent = things.find(one => one.id === id).line;
  }

  function tap(id) {
    choose(id);
    if (song) song.stop();
    song = null;
    const { sound } = things.find(one => one.id === id);
    if (sound) return Sound.play(sound);
    song = Sound.tune(yourTune());                         // the whistle plays your tune
    song.since = performance.now();
  }

  // ---------- where everything lies ----------

  // The things lie in rows. We try one row, two rows, three rows... and keep what makes them biggest.
  const sum = (list, numberOf) => list.reduce((all, one) => all + numberOf(one), 0);
  const rowTall = row => Math.max(...row.map(one => one.tall)) + AIR;
  const rowWide = row => sum(row, one => one.wide + AIR);

  // Every row is about as long as the others, so no thing lies there all alone.
  function rowsOf(list, many) {
    const goal = sum(list, one => one.wide) / many, rows = Array.from({ length: many }, () => []);
    let used = 0;
    for (const one of list) {
      const row = Math.floor((used + one.wide / 2) / goal);
      rows[Math.min(many - 1, row)].push(one);
      used += one.wide;
    }
    return rows.filter(row => row.length);
  }

  function layOut(list, { x, y, wide, tall }, biggest) {
    const scaleOf = rows => Math.min(biggest, wide / Math.max(...rows.map(rowWide)), tall / sum(rows, rowTall));
    const ways = list.map((_, i) => rowsOf(list, i + 1));
    const rows = ways.reduce((best, one) => scaleOf(one) > scaleOf(best) ? one : best), scale = scaleOf(rows);
    const spare = (tall / scale - sum(rows, rowTall)) / (rows.length + 1);                // the free room between two rows
    let top = 0;
    for (const row of rows) {
      const air = Math.min(56, (wide / scale - rowWide(row)) / (row.length + 1)), high = rowTall(row);
      let left = (wide / scale - rowWide(row) - air * (row.length - 1)) / 2 + AIR / 2;
      top += spare;
      row.forEach((one, i) => {
        const crooked = (i % 2 ? 1 : -1) * Math.min(7, spare / 2);                        // up a bit, down a bit
        Object.assign(one, { x: x + (left + one.wide / 2) * scale, y: y + (top + high / 2 + crooked) * scale, scale });
        left += one.wide + AIR + air;
      });
      top += high;
    }
  }

  // Is the page wide? Then the bag stands on the left and the mat lies next to it. Is it tall? Then the mat lies below the bag.
  function placesFor(wide, tall) {
    const sideways = wide > tall * 1.15, edge = Math.max(8, Math.min(wide, tall) * 0.03);
    const free = matAge() === 2 ? 0.085 : 0.045;                 // both ends of an old mat stay free, because there you see where you stood
    if (sideways) {
      const bag = Math.min(wide * 0.2, tall * 0.8, 230);
      const mat = { x: edge * 2 + bag * 0.94, y: edge, wide: wide - bag * 0.94 - edge * 3, tall: tall - edge * 2.4 };
      const inside = { x: mat.x + mat.wide * free, y: mat.y + 4, wide: mat.wide * (1 - free * 2), tall: mat.tall - 8 };
      return { sideways, mat, inside, bag: { x: edge + bag * 0.5, y: tall * 0.56, size: bag / 122 } };
    }
    const bag = Math.min(wide * 0.34, tall * 0.23, 230);
    const mat = { x: edge, y: edge + bag * 0.86, wide: wide - edge * 2, tall: tall - bag * 0.86 - edge * 2.4 };
    const inside = { x: mat.x + 6, y: mat.y + mat.tall * free, wide: mat.wide - 12, tall: mat.tall * (1 - free * 2) };
    return { sideways, mat, inside, bag: { x: wide * 0.5, y: edge + bag * 0.56, size: bag / 122 } };
  }

  // Everything that lies still is painted here, once. After a turned phone it is painted again.
  function arrange(wide, tall, sharp) {
    const places = placesFor(wide, tall), few = 1.05 + 0.7 * Math.min(1, Math.min(wide, tall) / 700);
    layOut(things, places.inside, Math.min(BIGGEST, few));
    for (const one of things) {
      const { button, x, y, scale } = one, w = Math.max(TOUCH, one.wide * scale), h = Math.max(TOUCH, one.tall * scale), room = 14;
      Object.assign(button.style, { left: x - w / 2 + "px", top: y - h / 2 + "px", width: w + "px", height: h + "px" });
      if (one.id === "light") continue;
      one.picture = kit.hiddenCanvas(one.wide + room * 2, one.tall + room * 2, scale * sharp * (LIFT + 0.02), pen => { pen.translate(one.wide / 2 + room, one.tall / 2 + room); PAINT[one.id](pen); });
      one.shade = shadeOf(one.picture);
    }
    ground = kit.hiddenCanvas(wide, tall, sharp, pen => { paintFloor(pen, wide, tall); paintMat(pen, places); });
    ground.places = places;
  }

  // The same shape, all plum and four times smaller: its shadow.
  function shadeOf(picture) {
    return kit.hiddenCanvas(picture.width / 4, picture.height / 4, 1, pen => {
      pen.drawImage(picture, 0, 0, picture.width / 4, picture.height / 4);
      pen.globalCompositeOperation = "source-in";
      pen.fillStyle = "#2b1230";
      pen.fillRect(0, 0, picture.width, picture.height);
    });
  }

  function paintFloor(pen, wide, tall) {
    const board = Math.max(34, tall / 9);
    kit.box(pen, 0, 0, wide, tall, "#c98f5c");
    for (let row = 0; row * board < tall; row++) {
      for (let x = -kit.hash(row, 4) * 240, i = 0; x < wide; x += 240, i++) {
        kit.box(pen, x, row * board, 238, board - 2, kit.pick(["#cf9762", "#c78c58", "#d39d69", "#c48753"], row * 7 + i, 5));
        for (let k = 0; k < 2; k++) {                                                   // two thin lines in the wood
          const y = row * board + board * (0.3 + k * 0.36);
          line(pen, [[x + 20 + kit.hash(row, i + k) * 60, y], [x + 120 + kit.hash(i, row + k) * 90, y + board * 0.02]], 1.4, "rgba(120, 66, 40, 0.22)");
        }
        kit.box(pen, x + 238, row * board, 2, board, "rgba(90, 44, 40, 0.42)");
      }
      kit.box(pen, 0, (row + 1) * board - 2, wide, 2, "rgba(90, 44, 40, 0.42)");
    }
    pen.fillStyle = "rgba(255, 236, 176, 0.3)";                                       // the sun comes in through two windows
    for (const x of [0.02, 0.5]) { pen.beginPath(); kit.polygon(pen, [wide * x, 0, wide * (x + 0.36), 0, wide * (x + 0.52), tall, wide * (x + 0.12), tall]); pen.fill(); }
  }

  // Your mat, rolled out. Look at the corners: a new one is stiff, and an old one is soft.
  function paintMat(pen, { mat, sideways }) {
    const { x, y, wide, tall } = mat, color = matHue(), age = matAge(), curl = age ? 0 : Math.min(40, Math.min(wide, tall) * 0.16);
    const outline = (dx = 0, dy = 0) => {
      if (!curl) return kit.roundBox(pen, x + dx, y + dy, wide, tall, 14);
      const [l, t, r, b] = [x + dx, y + dy, x + wide + dx, y + tall + dy], out = curl * 0.32;
      pen.moveTo(l + curl, t); pen.lineTo(r - curl, t); pen.quadraticCurveTo(r - out, t + out, r, t + curl);
      pen.lineTo(r, b - curl); pen.quadraticCurveTo(r - out, b - out, r - curl, b);
      pen.lineTo(l + curl, b); pen.quadraticCurveTo(l + out, b - out, l, b - curl);
      pen.lineTo(l, t + curl); pen.quadraticCurveTo(l + out, t + out, l + curl, t);
      pen.closePath();
    };
    paint(pen, "rgba(43, 18, 48, 0.3)", () => outline(5, 8));
    kit.toy(pen, () => outline(), color, 5, INK, () => {
      pen.strokeStyle = "rgba(255, 255, 255, 0.34)";
      pen.lineWidth = 4;
      pen.beginPath();
      kit.roundBox(pen, x + 10, y + 10, wide - 20, tall - 20, 9);
      pen.stroke();
      paint(pen, "rgba(43, 18, 48, 0.13)", () => { pen.rect(x, y + tall - 9, wide, 9); pen.rect(x + wide - 7, y, 7, tall); });
      for (let i = 0; i < 90; i++) paint(pen, i % 2 ? "rgba(255, 255, 255, 0.12)" : "rgba(43, 18, 48, 0.09)", () => kit.circle(pen, x + kit.hash(i, 61) * wide, y + kit.hash(i, 62) * tall, 2));
      if (age === 2) paintMarks(pen, mat, sideways);
    });
    if (curl) for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) paintCurl(pen, x + cx * wide, y + cy * tall, cx ? -1 : 1, cy ? -1 : 1, curl, color);
  }

  // A corner of a stiff new mat that does not want to lie down yet. You see the pale side below.
  function paintCurl(pen, x, y, sideX, sideY, size, color) {
    pen.save();
    pen.translate(x, y);
    pen.scale(sideX, sideY);
    const curl = (far, out, nose) => {                     // from one edge of the mat to the other, around its round nose
      pen.moveTo(size, 0);
      pen.quadraticCurveTo(size * far, size * out, size * nose, size * nose);
      pen.quadraticCurveTo(size * out, size * far, 0, size);
    };
    paint(pen, "rgba(43, 18, 48, 0.28)", () => { curl(1.5, 0.7, 1.16); pen.closePath(); });                   // its shadow
    kit.inked(pen, () => { curl(1.16, 0.6, 0.96); pen.quadraticCurveTo(size * 0.32, size * 0.32, size, 0); pen.closePath(); }, kit.lighter(color, 0.42), 4.4, INK);
    pen.beginPath();
    pen.moveTo(size * 0.86, size * 0.2);
    pen.quadraticCurveTo(size * 0.5, size * 0.5, size * 0.2, size * 0.86);
    pen.lineWidth = 3;
    pen.strokeStyle = "rgba(255, 255, 255, 0.6)";
    pen.stroke();
    pen.restore();
  }

  // Two pale marks for your hands and two for your feet: that is where you stood, day after day.
  function paintMarks(pen, { x, y, wide, tall }, sideways) {
    const long = sideways ? wide : tall, across = sideways ? tall : wide, size = Math.min(across * 0.17, long * 0.078) / 40;
    pen.save();
    if (sideways) { pen.translate(x + wide, y); pen.rotate(Math.PI / 2); } else pen.translate(x, y);       // the end with your hands is up. Sideways, it is on the right
    for (const side of [-1, 1]) {
      paintMark(pen, across / 2 + side * across * 0.24, 12 + 20 * size, size, side, () => {
        kit.roundBox(pen, -11, -2, 21, 21, 9);
        for (const [fx, up] of [[-10.6, 13], [-5, 18], [0.6, 17], [6, 12]]) kit.roundBox(pen, fx, -up, 4.4, up + 6, 2.2);
      }, () => { pen.moveTo(8, 12); pen.quadraticCurveTo(15, 8, 19, 0); });                               // the thumb
      paintMark(pen, across / 2 + side * across * 0.17, long - 12 - 19 * size, size, side, () => {
        pen.moveTo(-9, -7);
        pen.bezierCurveTo(-10, -16, 8, -17, 9, -7);
        pen.bezierCurveTo(10, 2, 5, 4, 6, 12);
        pen.bezierCurveTo(7, 22, -7, 22, -6, 12);
        pen.bezierCurveTo(-5, 5, -8, 2, -9, -7);
        [[-7.4, -17, 3.6], [-1.6, -19.4, 2.7], [3, -18.6, 2.4], [6.8, -16.4, 2.1], [9.6, -13.2, 1.8]].forEach(([tx, ty, r]) => kit.circle(pen, tx, ty, r));
      });
    }
    pen.restore();
  }

  function paintMark(pen, x, y, size, side, trace, thumb) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size * -side, size);                         // left and right are each other's mirror
    pen.fillStyle = "#fffae8";
    pen.globalAlpha = 0.5;
    pen.beginPath();
    trace();
    pen.fill();
    if (thumb) { pen.beginPath(); thumb(); pen.lineWidth = 5; pen.strokeStyle = "#fffae8"; pen.stroke(); }
    pen.restore();
  }

  // ---------- every picture ----------

  function draw() {
    if (scene !== "bag") return;
    requestAnimationFrame(draw);
    const wide = floor.clientWidth, tall = floor.clientHeight, sharp = Math.min(2, devicePixelRatio || 1), now = performance.now(), { brush } = floor;
    if (!wide || !tall) return;
    if (size !== [wide, tall, sharp].join()) {
      size = [wide, tall, sharp].join();
      brush.canvas.width = Math.round(wide * sharp);
      brush.canvas.height = Math.round(tall * sharp);
      arrange(wide, tall, sharp);
    }
    brush.setTransform(sharp, 0, 0, sharp, 0, 0);
    brush.lineCap = brush.lineJoin = "round";
    brush.drawImage(ground, 0, 0, wide, tall);
    drawOpenBag(brush, ground.places.bag);
    for (const one of things) if (one.id !== chosen) drawThing(brush, one, 0, now);
    drawThing(brush, things.find(one => one.id === chosen), calmMotion ? 1 : liftOf((now - chosenAt) / 1000), now);
  }

  // It jumps up a bit too far, and then it stays up.
  const liftOf = time => time > 0.5 ? 1 : 1 - Math.exp(-time * 11) * Math.cos(time * 15);

  function drawOpenBag(brush, { x, y, size }) {
    const full = howFull(), { wide, tall } = bagSize(full);
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    paint(brush, "rgba(43, 18, 48, 0.3)", () => kit.oval(brush, 5, tall / 2 + 2, wide * 0.62, 9));
    paintBag(brush, { full, open: true });
    brush.restore();
  }

  function drawThing(brush, one, lift, now) {
    const { x, y, scale, picture, shade } = one, grow = 1 + (LIFT - 1) * lift, wide = (one.wide + 28) * scale * grow, tall = (one.tall + 28) * scale * grow;
    brush.save();
    brush.translate(x, y - lift * 7 * scale);
    if (lift > 0) kit.glow(brush, 0, 4 * scale, Math.max(wide, tall) * 0.72, "255, 240, 180", 0.85 * Math.min(1, lift));
    brush.rotate(one.turn * (1 - lift));
    if (picture) {
      const before = brush.globalAlpha;
      brush.globalAlpha = 0.32 - 0.08 * Math.min(1, lift);
      brush.drawImage(shade, -wide / 2 + (3 + lift * 4) * scale, -tall / 2 + (5 + lift * 10) * scale, wide, tall);
      brush.globalAlpha = before;
      brush.drawImage(picture, -wide / 2, -tall / 2, wide, tall);
    }
    brush.scale(scale * grow, scale * grow);
    if (one.id === "light") PAINT.light(brush, now / 1000);
    if (one.id === "whistle") drawPlaying(brush, now);
    brush.restore();
  }

  // While your tune plays, every bead jumps when its note comes.
  function drawPlaying(brush, now) {
    if (!song) return;
    const notes = yourTune(), time = (now - song.since) / 1000, units = notes.reduce((sum, one) => sum + (one.long ? 2 : 1), 0);
    if (time > song.seconds) { song = null; return; }
    let at = time / song.seconds * units, i = 0;
    while (i < notes.length - 1 && at > (notes[i].long ? 2 : 1)) at -= notes[i++].long ? 2 : 1;
    const bead = beads()[i];
    kit.glow(brush, bead.x, bead.y, 24, "255, 240, 180", 0.9);
    drawBead(brush, bead, calmMotion ? 1.2 : 1.2 + Math.sin(Math.min(1, at) * Math.PI) * 0.3);
  }

  // ---------- the button on the pause page ----------

  function showButton(button, yes) {
    button.hidden = !yes || !has();
    const picture = button.querySelector("canvas");
    if (button.hidden || !picture) return;
    const brush = picture.getContext("2d"), one = picture.width / 122;
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.clearRect(0, 0, picture.width, picture.height);
    brush.setTransform(one, 0, 0, one, picture.width / 2, picture.height * 0.56);
    paintBag(brush, { full: howFull() });
  }

  return { open, has, showButton, onBack, isYou };
})();
