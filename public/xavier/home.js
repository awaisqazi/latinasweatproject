// ============================================================
//  HOME: the coins you find furnish LSP's new home!
//
//  It is a loft at Mural Park: old brick, thick wooden posts,
//  tall windows. At first it is dark and empty. Every thing you
//  buy lands in the room, and gives your hero a new power.
//
//  In this file, from top to bottom:
//    1. the shop list        4. where everything stands
//    2. brushes              5. the empty room
//    3. how things look      6. people    7. draw it all
//
//  Part 7 also hangs up what the Story gave you: the clippings, the paper
//  you signed, your twenty candles and the card with 25 small mats.
//
//  Try this: change a cost, a power or a color. Save and refresh!
// ============================================================

window.Home = (function () {

  const kit = Art.kit;
  const { TAU, INK, SHADOW, hash, pick, mix, lighter, darker, roundBox, circle, oval, polygon, star, box, line } = kit;
  const friend = (window.TWEAKS && TWEAKS.mascotName) || "Xochi";


  // ==========================================================
  //  1. THE SHOP LIST
  //  gives is what the player reads. power is what the game reads.
  //  1.1 means "a little more", 2 means "twice as much".
  // ==========================================================

  const ITEMS = [
    { id: "water",    name: "Water station",     cost: 40,  gives: "You start with one extra heart.",    power: { hearts: 1 } },
    { id: "shoes",    name: "Shoe cubbies",      cost: 60,  gives: "You run a little faster.",           power: { run: 1.07 } },
    { id: "plants",   name: "Big leafy plants",  cost: 80,  gives: "You float down more slowly.",        power: { float: 1.14 } },
    { id: "floor",    name: "Bouncy cork floor", cost: 100, gives: "You jump a little higher.",          power: { jump: 1.06 } },
    { id: "desk",     name: "Front desk",        cost: 120, gives: "Coins fly to you.",                  power: { magnet: 130 } },
    { id: "speakers", name: "Speakers",          cost: 140, gives: "Power-ups last longer.",             power: { powerTime: 1.4 } },
    { id: "mirrors",  name: "Mirror wall",       cost: 150, gives: "You wind up twice as fast.",         power: { windUp: 2 } },
    { id: "couch",    name: "Comfy couch",       cost: 160, gives: "You stay safe longer after a bump.", power: { rest: 1.8 } },
    { id: "letters",  name: "Light-up letters",  cost: 180, gives: "Every lantern gives you a heart.",   power: { lanternHeart: 1 } },
    { id: "board",    name: "Welcome board",     cost: 200, gives: friend + " points to hidden mats.",   power: { compass: 1 } }
  ];


  // ==========================================================
  //  2. BRUSHES
  //  Every brush knows two ways to draw: full color, or chalk.
  //  Chalk is how a thing looks before you buy it.
  // ==========================================================

  const CHALK = "#eef4ff", PENCIL = "#574a78";      // chalk for the dark brick room, a pencil for the white one
  let chalk = false;          // true while we draw a chalk picture
  let chalkWide = 2.4;        // how thick its lines are

  // A shape with a dark outline. details are painted inside it.
  function shape(b, color, trace, details) {
    if (chalk) return chalkShape(b, trace);
    if (details) kit.toy(b, trace, color, 3, INK, details);
    else kit.inked(b, trace, color, 3);
  }

  // Rubs out what is behind, then draws only the edge.
  function chalkShape(b, trace) {
    b.beginPath();
    trace(b);
    b.globalCompositeOperation = "destination-out";
    b.fill();
    b.globalCompositeOperation = "source-over";
    b.lineWidth = chalkWide;
    b.strokeStyle = CHALK;
    b.stroke();
  }

  // A flat shape with no outline. Chalk skips it.
  function flat(b, color, trace) {
    if (chalk) return;
    b.beginPath();
    trace(b);
    b.fillStyle = color;
    b.fill();
  }

  // One fat line through a list of points, with a dark edge.
  function fatLine(b, points, wide, color) {
    const stroke = (width, paint) => {
      b.beginPath();
      points.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y));
      b.lineWidth = width;
      b.strokeStyle = paint;
      b.stroke();
    };
    stroke(wide + 5, chalk ? CHALK : INK);
    if (chalk) b.globalCompositeOperation = "destination-out";
    stroke(wide, color);
    b.globalCompositeOperation = "source-over";
  }

  const block = (x, y, w, h, r = 3) => b => roundBox(b, x, y, w, h, r);
  const ball = (x, y, r) => b => circle(b, x, y, r);
  const egg = (x, y, wide, tall) => b => oval(b, x, y, wide, tall);
  const corners = (...points) => b => polygon(b, points);


  // ==========================================================
  //  3. HOW THINGS LOOK
  //  0, 0 is the middle of the bottom, and up is minus.
  //    left, top, right, bottom: the box the picture fits in
  //    parts: still pictures, back to front. Painted once.
  //    sway:  how much each part leans in the breeze
  //    live:  the small bits that move all the time
  // ==========================================================

  const THINGS = {};
  const GLASS = "#cdeaf2", WATER = "#5bb8dc", WOOD = "#d69a55", PAPER = "#fffaf0";

  // ---------- water station: a glass jar with a tap, on a little table ----------
  THINGS.water = {
    left: -40, top: -106, right: 40, bottom: 4,
    parts: [b => {
      for (const x of [-32, 24]) shape(b, darker(WOOD, 0.2), block(x, -38, 8, 38, 2));
      shape(b, WOOD, block(-34, -17, 68, 6, 2));
      for (const x of [-20, -7]) shape(b, "#f7f1e4", block(x, -27, 12, 10, 4));          // folded towels
      shape(b, "#e4572e", block(6, -27, 14, 10, 4));
      shape(b, WOOD, block(-38, -46, 76, 9, 3), () => box(b, -38, -46, 76, 3, lighter(WOOD, 0.35)));
      shape(b, GLASS, block(-27, -94, 42, 48, 9), () => {
        box(b, -27, -82, 42, 40, WATER);
        box(b, 6, -96, 12, 52, "rgba(20, 70, 120, 0.2)");
        for (const [x, y] of [[-17, -56], [-2, -52], [-9, -64]]) lemon(b, x, y);
        box(b, -22, -90, 4, 34, "rgba(255, 255, 255, 0.75)");
      });
      shape(b, WOOD, block(-29, -101, 46, 9, 4));
      shape(b, "#8b8f9c", block(-10, -52, 8, 9, 2));                                      // the tap
      for (let i = 0; i < 3; i++) shape(b, PAPER, corners(20, -54 - i * 6, 34, -54 - i * 6, 32, -46 - i * 6, 22, -46 - i * 6));
    }],
    live(b, t) {
      b.beginPath();
      for (let i = 0; i < 4; i++) {
        const up = (t * 0.45 + i * 0.27) % 1;
        circle(b, -20 + i * 8 + Math.sin(t * 3 + i * 2) * 1.5, -53 - up * 28, 1.3 + up * 1.4);
      }
      b.fillStyle = "rgba(255, 255, 255, 0.85)";
      b.fill();
      flat(b, "#a9def0", egg(-6, -82 + Math.sin(t * 2) * 0.6, 19, 1.8));
    }
  };

  function lemon(b, x, y) {
    flat(b, "#ffd23f", ball(x, y, 5.6));
    flat(b, "#fff2a8", ball(x, y, 3.6));
  }

  // ---------- shoe cubbies ----------
  const SHOES = ["#e4572e", "#17b890", "#f2b134", "#d9567a", "#4c86c6", "#7a5bb0"];

  THINGS.shoes = {
    left: -48, top: -92, right: 48, bottom: 4,
    parts: [b => {
      shape(b, "#e9c48c", block(-46, -76, 92, 76, 4), () => {
        box(b, -46, -76, 92, 4, "#fbe3b8");
        box(b, 40, -76, 6, 76, SHADOW);
      });
      for (let i = 0; i < 6; i++) {
        const x = -40 + (i % 3) * 28, y = -69 + Math.floor(i / 3) * 34;
        shape(b, "#8a5a34", block(x, y, 24, 29, 2), () => box(b, x, y, 24, 7, SHADOW));
        shoe(b, x + 10, y + 27, SHOES[i]);
      }
    }],
    live(b, t) {                                        // these two cannot wait to go
      const tap = Math.sin(t * 6);
      for (const [x, way] of [[-16, 1], [8, -1]]) {
        b.save();
        b.translate(x - 8, -77);
        b.rotate(-Math.max(0, tap * way) * 0.3);
        shoe(b, 8, 0, "#fffaf0");
        b.restore();
      }
    }
  };

  // One more pair for every class you led. The first six stand on little boards in the cubbies. Then the cubbies are full, and a pile grows on top.
  const CLASS_SHOES = ["#ffd23f", "#4c86c6", "#e4572e", "#fffaf0", "#17b890", "#d9567a", "#7a5bb0", "#8fc25a"];
  const PILE = [7, 6, 4, 2];                              // so many pairs in each row of the pile, from the bottom to the top

  function pairSpot(i) {
    if (i < 6) return { x: -30 + (i % 3) * 28, y: -55.5 + Math.floor(i / 3) * 34, turn: 0 };
    let row = 0, k = i - 6;
    while (row < PILE.length - 1 && k >= PILE[row]) k -= PILE[row++];
    return { x: (k - (PILE[row] - 1) / 2) * 13, y: -77 - row * 9.5, turn: (hash(i, 55) - 0.5) * 0.5 };
  }

  function classShoe(b, i) {
    const { x, y, turn } = pairSpot(i);
    if (i < 6) shape(b, "#e9c48c", block(x - 10, y, 24, 3, 1));
    b.save();
    b.translate(x, y);
    b.rotate(turn);
    shoe(b, -1, 0, CLASS_SHOES[i % CLASS_SHOES.length]);
    b.restore();
  }

  // Two pictures: the pile stands behind the cubbies, the small boards are in front.
  const classShoes = howMany => ({
    left: -56, top: -124, right: 56, bottom: 4,
    parts: [b => { for (let i = 6; i < howMany; i++) classShoe(b, i); }, b => { for (let i = 0; i < Math.min(6, howMany); i++) classShoe(b, i); }]
  });

  // One sneaker. x is its middle, y is the floor.
  function shoe(b, x, y, color) {
    shape(b, color, b => {
      b.moveTo(x - 8, y - 13);
      b.lineTo(x - 1, y - 13);
      b.quadraticCurveTo(x + 2, y - 7, x + 9, y - 6);
      b.quadraticCurveTo(x + 12, y - 4, x + 11, y);
      b.lineTo(x - 8, y);
      b.closePath();
    }, () => box(b, x - 9, y - 3.5, 22, 4, "#ffffff"));
  }

  // ---------- big leafy plants, with long pointy leaves ----------
  THINGS.plants = {
    left: -66, top: -150, right: 62, bottom: 4,
    parts: [
      b => {
        shape(b, "#8a5f3c", block(-19, -84, 8, 50, 3));
        leaves(b, -15, -84, 60, 9, "#2f7f5c", 1.75, 1);
      },
      b => leaves(b, -15, -80, 50, 8, "#4fae78", 1.6, 2),
      b => leaves(b, 32, -26, 40, 8, "#8fc25a", 1.35, 3),
      b => { pot(b, -15, 40, 42, "#c8623f"); pot(b, 32, 28, 28, "#f2e3c6"); }
    ],
    sway: [0.022, 0.034, 0.05, 0]
  };

  // A fan of leaves that starts at x, y. open is how far it spreads.
  function leaves(b, x, y, long, howMany, color, open, seed) {
    for (let i = 0; i < howMany; i++) {
      const k = i % 2 ? howMany - 1 - (i >> 1) : i >> 1;                 // the outside ones first
      const turn = (k / (howMany - 1) - 0.5) * 2 * open;
      const reach = long * (0.84 + hash(k, seed) * 0.26);
      const tipX = x + Math.sin(turn) * reach, tipY = y - Math.cos(turn) * reach + Math.abs(turn) * 8;
      const midX = x + Math.sin(turn) * reach * 0.5, midY = y - Math.cos(turn) * reach * 0.62 - 3;
      const wideX = Math.cos(turn) * 5.5, wideY = Math.sin(turn) * 5.5;
      shape(b, k % 2 ? color : lighter(color, 0.14), b => {
        b.moveTo(x - 1.5, y);
        b.quadraticCurveTo(midX - wideX, midY - wideY, tipX, tipY);
        b.quadraticCurveTo(midX + wideX, midY + wideY, x + 1.5, y);
        b.closePath();
      });
    }
  }

  function pot(b, x, wide, tall, color) {
    const w = wide / 2;
    shape(b, color, corners(x - w, -tall, x + w, -tall, x + w * 0.72, 0, x - w * 0.72, 0), () => {
      box(b, x + w * 0.35, -tall, w, tall, SHADOW);
      box(b, x - w * 0.62, -tall, 4, tall, kit.SHINE);
    });
    shape(b, lighter(color, 0.12), block(x - w - 2, -tall - 4, wide + 4, 9, 3));
  }

  // ---------- bouncy cork floor: soft cork on top, little springs inside ----------
  function corkFloor(wide, deep) {
    const w = wide / 2, back = w * 0.84, top = -21, springs = Math.round(wide / 32);
    return {
      left: -w - 4, top: -deep - 25, right: w + 4, bottom: 6,
      parts: [b => {
        shape(b, "#5a3a24", block(-w + 5, -14, wide - 10, 13, 1));                         // the dark gap underneath
        for (let i = 0; i < springs; i++) coil(b, -w + 18 + i * (wide - 36) / (springs - 1));
        shape(b, "#dba768", corners(-back, top - deep, back, top - deep, w, top, -w, top), () => {
          for (let i = 0; i < wide * 0.9; i++) {                                           // cork is full of little specks
            const x = (hash(i, 41) - 0.5) * wide, y = top - hash(i, 42) * deep;
            box(b, x, y, 2 + hash(i, 43) * 3, 1.6, i % 3 ? "#b97f43" : "#f0cd94");
          }
          for (let i = -1; i <= 1; i++) line(b, i * back * 0.5, top - deep, i * w * 0.5, top, 1.6, "#b07a42");
          line(b, -w, top - deep * 0.44, w, top - deep * 0.44, 1.6, "#b07a42");
        });
        shape(b, "#b97a3e", block(-w, top - 1, wide, 8, 2), () => box(b, -w, top - 1, wide, 2.6, "#f0cd94"));
        shape(b, "#8a5a34", block(-w, -3, wide, 6, 2));
      }]
    };
  }

  function coil(b, x) {
    b.beginPath();
    b.moveTo(x - 5, -13);
    for (let i = 1; i <= 4; i++) b.lineTo(x + (i % 2 ? 5 : -5), -13 + i * 2.5);
    b.lineWidth = chalk ? 1.4 : 2.4;
    b.strokeStyle = chalk ? CHALK : "#cfd6e4";
    b.stroke();
  }

  THINGS.floor = corkFloor(250, 56);

  // ---------- front desk: white, with a big black X and an egg in the middle ----------
  THINGS.desk = {
    left: -68, top: -84, right: 68, bottom: 4,
    parts: [b => {
      shape(b, "#f6f1e6", block(-60, -58, 120, 58, 3), () => {
        box(b, 40, -58, 20, 58, "rgba(43, 18, 48, 0.16)");
        box(b, -60, -58, 120, 6, "rgba(43, 18, 48, 0.2)");
      });
      shape(b, "#ffffff", block(-66, -66, 132, 10, 3), () => box(b, -66, -59, 132, 4, "#d9d2c4"));
      shape(b, "#1d1a22", corners(-36, -60, -12, -60, 0, -46, 12, -60, 36, -60, 19, -30, 36, 0, 12, 0, 0, -14, -12, 0, -36, 0, -19, -30));
      flat(b, "#ffffff", ball(0, -30, 10));
      flat(b, "#ffc52e", ball(0, -30, 6.4));
      flat(b, "#1d1a22", block(-10, -31, 20, 2, 0));
      shape(b, "#17b890", block(42, -78, 13, 13, 3));                                      // a cup of pens
      for (const x of [45, 49, 52]) line(b, x, -78, x + (x - 48) * 0.6, -84, 2, chalk ? CHALK : INK);
    }],
    live(b, t) {                                        // ding! somebody is here
      const ring = Math.max(0, 1 - (t % 3.2) * 1.4);
      b.save();
      b.translate(-44, -66);
      b.rotate(Math.sin(t * 40) * ring * 0.16);
      shape(b, "#ffc52e", b => { b.arc(0, -2, 9, Math.PI, TAU); b.closePath(); });
      shape(b, "#b9671a", block(-11, -3, 22, 4, 2));
      flat(b, INK, ball(0, -13, 2.4));
      b.restore();
      if (ring > 0 && !chalk) soundWaves(b, -44, -76, ring);
    }
  };

  // Two little arcs that float up from something noisy.
  function soundWaves(b, x, y, power) {
    b.save();
    b.globalAlpha *= power;
    b.beginPath();
    for (const r of [8, 14]) {
      b.moveTo(x + Math.cos(-2.4) * (r + 6 - power * 6), y + Math.sin(-2.4) * (r + 6 - power * 6));
      b.arc(x, y, r + 6 - power * 6, -2.4, -0.74);
    }
    b.lineWidth = 2.4;
    b.strokeStyle = "#fff0a8";
    b.stroke();
    b.restore();
  }

  // ---------- speakers ----------
  THINGS.speakers = {
    left: -27, top: -104, right: 27, bottom: 4,
    parts: [b => {
      for (const x of [-18, 10]) shape(b, "#5d6272", block(x, -6, 8, 6, 2));
      shape(b, "#4a4460", block(-24, -98, 48, 93, 6), () => {
        box(b, 15, -98, 10, 94, SHADOW);
        box(b, -24, -98, 48, 4, "#7d7699");
      });
      shape(b, "#2b2438", ball(0, -34, 18));
      shape(b, "#2b2438", ball(0, -74, 11));
    }],
    live(b, t) {
      const thump = beat(t);
      flat(b, "#f2b134", ball(0, -34, 13 + thump * 2.6));
      flat(b, "#2b2438", ball(0, -34, 9.5 + thump * 2.4));
      flat(b, "#fff0c8", ball(0, -34, 4 + thump * 1.6));
      flat(b, "#f2b134", ball(0, -74, 7.4 + thump));
      flat(b, "#2b2438", ball(0, -74, 4 + thump * 0.8));
    }
  };

  // 1 right on the beat of the song, then it fades. No song? It makes up its own.
  function beat(t) {
    const song = window.Sound && Sound.beat ? Sound.beat() : null;
    const part = song ? song.since / song.every : (t * 1.8) % 1;
    return Math.pow(1 - Math.min(1, Math.max(0, part)), 2);
  }

  // ---------- mirror wall, with a wooden bar to hold ----------
  // A mirror shows the other side of the room: a ceiling, a wall and a floor.
  THINGS.mirrors = {
    left: -100, top: -140, right: 100, bottom: 4,
    parts: [b => {
      shape(b, "#cfe0e4", block(-96, -136, 192, 136, 2), () => {
        box(b, -96, -136, 192, 15, "#b99b7c");
        box(b, -96, -123, 192, 3, "#8f7a6c");
        for (const x of [-58, 44]) box(b, x, -121, 9, 82, "#c3ab8f");                     // wooden posts, far away
        flat(b, "#e2ded2", corners(-96, -39, 96, -39, 96, 0, -96, 0));
        box(b, -96, -40, 192, 2, "#a9b9bd");
        for (const x of [-96, -32, 32]) {                                                 // shiny stripes
          flat(b, "rgba(255, 255, 255, 0.42)", corners(x + 8, -44, x + 40, -136, x + 52, -136, x + 20, -44));
          flat(b, "rgba(255, 255, 255, 0.3)", corners(x + 27, -20, x + 62, -120, x + 62, -106, x + 33, -20));
        }
        for (const x of [-32, 32]) { line(b, x, -136, x, 0, 2, "#7d98a3"); line(b, x + 2, -136, x + 2, 0, 1.4, "#ffffff"); }
      });
      if (chalk) for (const x of [-32, 32]) line(b, x, -136, x, 0, 2, CHALK);
      bar(b);
    }],
    live(b, t) {                                        // a little star of light walks along the top
      const go = (t * 0.22) % 1, big = Math.sin(go * Math.PI * 6);
      if (big > 0) flat(b, "#ffffff", b => star(b, -80 + go * 160, -112 + (go * 7 % 1) * 20, 4, 9 * big, 2.2 * big, 0));
    }
  };

  function bar(b) {
    for (const x of [-70, 70]) fatLine(b, [[x, -50], [x, -2]], 3.4, "#b97a3e");
    fatLine(b, [[-86, -50], [86, -50]], 4, "#e9b775");
  }

  // ---------- comfy couch: brown leather, on a green rug ----------
  const LEATHER = "#b5672f";

  THINGS.couch = {
    left: -103, top: -80, right: 103, bottom: 14,
    parts: [b => {
      shape(b, "#3f8f77", corners(-86, -22, 86, -22, 100, 11, -100, 11), () => {
        for (let i = 0; i < 26; i++) flat(b, i % 3 ? "#5fb096" : "#2f7565", egg((hash(i, 51) - 0.5) * 190, -20 + hash(i, 52) * 30, 6 + hash(i, 53) * 12, 2.4));
        line(b, -94, 6, 94, 6, 2, "#d8ecd2");
      });
      for (const x of [-72, 64]) shape(b, "#5a3320", block(x, -10, 8, 10, 2));
      shape(b, LEATHER, block(-74, -74, 148, 52, 13), () => {
        box(b, -74, -74, 148, 7, lighter(LEATHER, 0.28));
        line(b, 0, -74, 0, -30, 2.4, darker(LEATHER, 0.4));
      });
      shape(b, darker(LEATHER, 0.12), block(-70, -24, 140, 17, 4));
      for (const x of [-66, 1]) shape(b, lighter(LEATHER, 0.1), block(x, -38, 65, 18, 7), () => box(b, x, -38, 65, 5, lighter(LEATHER, 0.36)));
      for (const x of [-86, 62]) shape(b, LEATHER, block(x, -52, 24, 46, 10), () => {
        box(b, x + 16, -52, 10, 46, SHADOW);
        flat(b, lighter(LEATHER, 0.34), egg(x + 11, -46, 8, 3.6));
      });
      b.save();                                         // a soft pillow
      b.translate(-46, -50);
      b.rotate(-0.24);
      shape(b, "#f7f1e4", block(-13, -13, 27, 25, 7), () => { for (const x of [-8, 0, 8]) line(b, x, -13, x, 13, 2, "#e4572e"); });
      b.restore();
    }]
  };

  // ---------- light-up letters ----------
  // A letter is a list of light bulbs. The line goes through all of them.
  const around = (x, y, r, from, to, howMany) => Array.from({ length: howMany }, (_, i) => {
    const turn = (from + (to - from) * i / (howMany - 1)) * Math.PI / 180;
    return [x + Math.cos(turn) * r, y + Math.sin(turn) * r];
  });
  const LETTERS = [
    [[-50, -50], [-50, -39], [-50, -28], [-50, -17], [-50, -7], [-40, -7], [-30, -7]],                               // L
    [...around(0, -39.5, 11, -30, -270, 7), ...around(0, -17.5, 11, -60, 150, 6)],                                   // S
    [[31, -7], [31, -17], [31, -28], ...around(40, -39, 11, 90, -90, 6), [31, -50], [31, -39], [31, -28]]             // P
  ];

  THINGS.letters = {
    left: -66, top: -64, right: 66, bottom: 4,
    parts: [b => { for (const letter of LETTERS) fatLine(b, letter, 12, "#fff3d6"); }],
    live(b, t) {
      if (chalk) return;
      for (const bright of [false, true]) {
        b.beginPath();
        LETTERS.forEach((letter, l) => letter.forEach(([x, y], i) => {
          if ((Math.sin(t * 5 - i * 0.9 - l * 1.4) > 0) === bright) circle(b, x, y, bright ? 3.2 : 2.6);
        }));
        b.fillStyle = bright ? "#ffb21f" : "#e0913a";
        b.fill();
      }
      for (const x of [-42, 0, 40]) kit.glow(b, x, -28, 46, "255, 205, 110", 0.34 + Math.sin(t * 5 + x) * 0.06);
    }
  };

  // ---------- welcome board, with real handwriting ----------
  const PEN_LETTERS = {                                 // each one starts where the last one stopped
    W: "m0 -12c1 8 3 15 5 15c2 0 3 -6 4 -10c1 5 2 10 5 10c3 0 4 -8 4 -15m0 12",
    e: "c4 -1 7 -3 6 -6c-1 -3 -6 -2 -6 3c0 5 5 6 9 3", l: "c5 -4 7 -14 4 -15c-3 -1 -4 8 -3 12c1 4 4 4 7 3",
    c: "m7 -5c-2 -3 -7 -2 -7 3c0 5 5 6 9 2", o: "m5 -7c-5 0 -6 9 -1 10c5 1 7 -9 1 -10c2 3 4 4 7 3m-1 4",
    m: "c1 -3 2 -6 3 -7l0 10c0 -6 2 -10 5 -10c2 0 2 4 2 10c0 -6 2 -10 5 -10c3 0 1 7 4 8l2 -1",
    h: "c4 -3 6 -14 4 -16c-3 -2 -4 10 -3 19c1 -7 3 -10 5 -10c4 0 1 9 4 9l2 -2", "!": "m5 -14l-2 11m-1 5l0 0.6"
  };

  function handwriting(b, words, x, y, size) {
    const path = new Path2D("M0 -3" + [...words].map(letter => PEN_LETTERS[letter]).join(""));
    b.save();
    b.translate(x, y);
    b.rotate(-0.05);
    b.scale(size, size);
    b.lineWidth = 2;
    b.strokeStyle = chalk ? CHALK : INK;
    b.stroke(path);
    b.restore();
  }

  THINGS.board = {
    left: -66, top: -88, right: 66, bottom: 4,
    parts: [b => {
      for (const x of [-46, 38]) shape(b, "#b97a3e", block(x, -10, 8, 10, 2));
      shape(b, "#fbf8f0", block(-60, -80, 120, 74, 3), () => {
        box(b, 54, -80, 6, 74, "rgba(43, 18, 48, 0.14)");
        box(b, -60, -12, 120, 6, "rgba(43, 18, 48, 0.14)");
      });
      handwriting(b, "Welcome", -50, -47, 1.12);
      handwriting(b, "home!", -45, -18, 1.12);
    }],
    live(b, t) {                                        // a paper flower that turns to say hello
      b.save();
      b.translate(41, -28);
      b.rotate(Math.sin(t * 1.7) * 0.5);
      shape(b, "#f25f7a", b => star(b, 0, 0, 6, 14, 7.5, 0));
      flat(b, "#ffd23f", ball(0, 0, 4.6));
      b.restore();
    }
  };

  // Did you add something to the shop list with no picture yet? Then it is a surprise.
  THINGS.surprise = {
    left: -34, top: -70, right: 34, bottom: 4,
    parts: [b => {
      shape(b, "#7a5bb0", block(-26, -42, 52, 42), () => box(b, -5, -42, 10, 42, "#ffd23f"));
      shape(b, "#8f70c8", block(-30, -50, 60, 12), () => box(b, -5, -50, 10, 12, "#ffd23f"));
      for (const way of [-1, 1]) shape(b, "#ffd23f", egg(way * 9, -57, 9, 6));
    }]
  };


  // ---------- packed! A thing in a box, with its picture on the front ----------

  const CARDBOARD = ["#d9a566", "#cf9858", "#e0b074"];
  for (const { id } of ITEMS) THINGS["box " + id] = packed(id);

  function packed(id) {
    const number = ITEMS.findIndex(item => item.id === id), half = 41 + number % 3 * 1.5, tall = 79;
    return {
      left: -half, top: -tall, right: half, bottom: 2,
      parts: [b => {
        shape(b, CARDBOARD[number % 3], block(-half, -tall, half * 2, tall, 4), () => {
          box(b, -half, -tall, half * 2, 8, "rgba(255, 240, 200, 0.4)");
          box(b, half - 11, -tall, 12, tall, "rgba(90, 44, 40, 0.2)");
          box(b, -8, -tall, 16, 17, "#f6e2b8");
        });
        shape(b, PAPER, block(-32, -58, 62, 50, 3));
        smallPicture(b, id, -1, -13, 52, 40);
      }]
    };
  }

  function smallPicture(b, id, x, y, wide, tall) {
    const thing = THINGS[id === "floor" ? "floorAlone" : id] || THINGS.surprise, size = Math.min(wide / (thing.right - thing.left), tall / (thing.bottom - thing.top));
    b.save();
    b.translate(x - (thing.left + thing.right) / 2 * size, y - thing.bottom * size);
    b.scale(size, size);
    chalkWide = 1.3 / size;
    for (const paint of thing.parts) paint(b);
    if (thing.live) thing.live(b, 0.4);
    chalkWide = 2.4;
    b.restore();
  }


  // ---------- stamping: each still picture is painted once, then reused ----------

  const PAD = 4;
  const stamps = {};

  // look is "color", "chalk" or "pencil". sharp is how many screen dots fit in one unit.
  function stampOf(id, thing, part, look, sharp) {
    const key = id + part + look + sharp;
    if (stamps[key]) return stamps[key];
    const w = thing.right - thing.left + PAD * 2, h = thing.bottom - thing.top + PAD * 2;
    chalk = look !== "color";
    const canvas = kit.hiddenCanvas(w, h, sharp, b => {
      b.save();
      b.translate(PAD - thing.left, PAD - thing.top);
      if (chalk) { thing.parts.forEach(paint => paint(b)); if (thing.live) thing.live(b, 0.4); }
      else thing.parts[part](b);
      b.restore();
      if (chalk) crumble(b, w, h);
      if (look === "pencil") { b.globalCompositeOperation = "source-in"; box(b, 0, 0, w, h, PENCIL); }
    });
    chalk = false;
    return stamps[key] = { canvas, x: thing.left - PAD, y: thing.top - PAD, w, h };
  }

  // Rubs tiny holes in the line, so it looks like real chalk.
  function crumble(b, w, h) {
    b.globalCompositeOperation = "destination-out";
    b.beginPath();
    for (let i = 0; i < w * h * 0.07; i++) b.rect(hash(i, 61) * w, hash(i, 62) * h, 1.5, 0.9);
    b.fill();
  }

  function stamp(ctx, picture) {
    ctx.drawImage(picture.canvas, picture.x, picture.y, picture.w, picture.h);
  }

  // How many real screen dots one unit covers. Rounded, so we do not repaint for tiny changes.
  function sharpnessOf(ctx, size) {
    const m = ctx.getTransform();
    return Math.min(4, Math.max(1, Math.ceil(Math.hypot(m.a, m.b) * size * 2) / 2));
  }

  // Draws one thing with its feet on 0, 0.
  function drawThing(ctx, id, thing, sharp, t) {
    thing.parts.forEach((paint, part) => {
      const lean = thing.sway && thing.sway[part] ? Math.sin(t * 1.3 + part * 1.1) * thing.sway[part] : 0;
      ctx.save();
      if (lean) ctx.transform(1, 0, lean, 1, 0, 0);
      stamp(ctx, stampOf(id, thing, part, "color", sharp));
      ctx.restore();
    });
    if (thing.live) thing.live(ctx, t);
  }


  // ==========================================================
  //  4. WHERE EVERYTHING STANDS
  //  Two plans: one for wide screens, one for a phone held upright.
  //  Each spot is [x, y, size]. y is where it touches the floor.
  // ==========================================================

  const WIDE = {
    wide: 960, tall: 420, ceiling: 78, floor: 272, smallest: 920,
    lights: [0, 0, 960, 98], posts: [331, 629], windows: [90, 760, 868], clips: [124, 104, 184, 88],
    paper: [648, 112, 70], card: [128, 197, 78], stay: [[640, 326], [26, 406], [706, 344], [130, 410], [936, 410]],
    week: [310, 112, 60, 64],                              // the paper of weeks.js [x, y, wide, tall]
    spots: {
      board: [[68, 344, 0.95]], desk: [[196, 368, 1]], shoes: [[256, 282, 0.92]],
      mirrors: [[480, 280, 1]], speakers: [[368, 290, 0.86], [592, 290, 0.86]], floor: [[480, 396, 1]],
      water: [[692, 286, 0.94]], letters: [[672, 402, 1]], couch: [[826, 376, 1]], plants: [[890, 300, 1]]
    },
    dancers: [[302, 402], [344, 410]],
    rail: { x: 319, y: 416, wide: 95, tall: 98, dancers: [[346, 370]] },
    redBox: { x: 353, y: 418, wide: 50, tall: 48 }, railBox: { x: 325, y: 418, wide: 107, tall: 100 },
    boxes: [[318, 404, 38, 9], [764, 288, 46, 8], [772, 254, 34, 6], [812, 292, 38, 4], [420, 330, 44, 3], [452, 336, 30, 2], [714, 324, 38, 7]]
  };

  const TALL = {
    wide: 653, tall: 560, ceiling: 88, floor: 292, smallest: 640,
    lights: [0, 0, 653, 108], posts: [190, 532], hooks: [214, 439], windows: [70, 604], clips: [212, 106, 298, 52],
    paper: [204, 172, 54], card: [111, 112, 62], stay: [[462, 478], [214, 476], [24, 472], [634, 506], [370, 552]],
    week: [460, 166, 57, 60],                              // the paper of weeks.js
    spots: {
      shoes: [[80, 304, 0.92]], mirrors: [[361, 302, 1]], speakers: [[234, 312, 0.9], [488, 312, 0.9]], water: [[574, 308, 0.94]],
      board: [[68, 398, 0.95]], desk: [[190, 420, 1]], floor: [[398, 424, 1]], plants: [[584, 426, 1]],
      couch: [[116, 536, 1.05]], letters: [[546, 536, 1.1]]
    },
    dancers: [[262, 506], [334, 530], [406, 508]],
    rail: { x: 300, y: 545, wide: 95, tall: 104, dancers: [[258, 488], [394, 508], [446, 522]] },
    redBox: { x: 334, y: 549, wide: 50, tall: 48 }, railBox: { x: 306, y: 549, wide: 107, tall: 108 },
    boxes: [[286, 470, 44, 9], [330, 480, 34, 7], [296, 434, 30, 5], [470, 330, 40, 3], [148, 318, 34, 4], [420, 536, 46, 8]]
  };

  // My room moves with the story. Every place has the same two plans: sideways, and for a phone held upright.
  // lights: where you can tap the strings of light [x, y, wide, tall]. posts: where they hang. clips: where the clippings hang.
  // hooks: where they hang when the big bulbs are there. On an upright phone the posts are too close to the edge, so three big bulbs would be squeezed.
  // rail: the clothes rail of closet.js. x is the middle of its feet, y is the floor under them. Its own list dancers: where the party dances when the rail is there.
  // redBox: the box with the red clothes, at the foot of the rail. railBox: both together, because one button is enough for them.
  // paper: the one you signed. card: 25 small mats, one for each class [x, y, wide]. stay: where people stand who liked your class so much that they stay.

  // The studio on Morgan Street. It is smaller, so everything stands closer together.
  const MORGAN_WIDE = {
    wide: 860, tall: 420, ceiling: 86, floor: 272, smallest: 820,
    lights: [0, 0, 860, 106], posts: [286, 574], door: 62, window: [742, 116, 112], letterX: [644, 158, 40], clips: [118, 114, 168, 78],
    paper: [124, 203, 58], card: [531, 108, 70], stay: [[586, 326], [20, 404], [654, 340], [112, 410], [842, 410]],
    spots: {
      board: [[60, 346, 0.95]], desk: [[178, 370, 1]], shoes: [[222, 282, 0.92]],
      mirrors: [[430, 280, 1]], speakers: [[318, 290, 0.86], [542, 290, 0.86]], floor: [[430, 396, 1]],
      water: [[634, 286, 0.94]], letters: [[608, 404, 1]], couch: [[742, 378, 1]], plants: [[800, 302, 1]]
    },
    dancers: [[262, 402], [302, 410]],
    rail: { x: 287, y: 417, wide: 80, tall: 96, dancers: [[316, 366]] },
    boxes: [[282, 406, 38, 9], [694, 290, 46, 8], [700, 256, 34, 6], [382, 330, 44, 3], [412, 336, 30, 2], [664, 326, 38, 7]]
  };
  const MORGAN_TALL = {
    wide: 590, tall: 560, ceiling: 86, floor: 300, smallest: 580,
    lights: [0, 0, 590, 106], posts: [150, 440], hooks: [193, 397], window: [506, 126, 116], clips: [140, 112, 290, 50],
    paper: [114, 172, 78], card: [12, 108, 94], stay: [[420, 480], [196, 480], [20, 474], [574, 508], [340, 554]],
    spots: {
      shoes: [[64, 312, 0.92]], mirrors: [[296, 310, 1]], speakers: [[178, 320, 0.88], [414, 320, 0.88]], water: [[502, 318, 0.94]],
      board: [[62, 404, 0.95]], desk: [[172, 424, 1]], floor: [[356, 430, 1]], plants: [[532, 432, 1]],
      couch: [[112, 540, 1.02]], letters: [[486, 540, 1.1]]
    },
    dancers: [[240, 508], [306, 532], [372, 510]],
    rail: { x: 290, y: 545, wide: 95, tall: 104, dancers: [[246, 490], [366, 512], [408, 524]] },
    boxes: [[252, 474, 44, 9], [294, 484, 34, 7], [262, 438, 30, 5], [420, 336, 40, 3], [120, 326, 34, 4], [370, 538, 46, 8]]
  };

  // The same room after the wall came. boards: where the new wall starts, at the back and in front. The couch waits in a box.
  const WALL_WIDE = {
    wide: 860, tall: 420, ceiling: 86, floor: 272, smallest: 820,
    lights: [0, 0, 860, 106], posts: [246, 470], door: 50, window: [706, 100, 112], boards: [604, 772], clips: [100, 112, 138, 78],
    paper: [438, 112, 72], card: [528, 108, 70], stay: [[496, 338], [18, 406], [620, 408], [96, 410], [464, 410]], dog: [540, 340],
    spots: {
      board: [[50, 346, 0.95]], desk: [[156, 376, 0.96]], shoes: [[186, 282, 0.84]],
      mirrors: [[352, 280, 0.88]], speakers: [[254, 290, 0.78], [450, 290, 0.78]], floor: [[352, 398, 0.94]],
      water: [[514, 286, 0.88]], letters: [[540, 408, 0.98]], couch: [[634, 368, 0.94]], plants: [[616, 322, 0.82]]
    },
    dancers: [[232, 408], [474, 372]],
    rail: { x: 708, y: 415, wide: 80, tall: 104, dancers: [[264, 410], [454, 380]] },
    boxes: [[222, 408, 38, 9], [566, 290, 40, 8], [560, 340, 38, 7], [306, 330, 44, 3], [336, 336, 30, 2]]
  };
  const WALL_TALL = {
    wide: 590, tall: 560, ceiling: 86, floor: 300, smallest: 580,
    lights: [0, 0, 590, 106], posts: [130, 350], hooks: [193, 397], window: [508, 108, 116], boards: [430, 556], clips: [112, 112, 266, 62],
    paper: [338, 184, 66], card: [10, 112, 92], stay: [[384, 480], [170, 482], [18, 474], [500, 478], [300, 556]], dog: [250, 540],
    spots: {
      shoes: [[56, 312, 0.86]], mirrors: [[242, 310, 0.86]], speakers: [[142, 320, 0.76], [342, 320, 0.76]], water: [[398, 318, 0.84]],
      board: [[54, 404, 0.9]], desk: [[152, 426, 0.94]], floor: [[322, 432, 0.92]], plants: [[446, 412, 0.84]],
      couch: [[96, 540, 1.1]], letters: [[432, 540, 1.04]]
    },
    dancers: [[196, 512], [262, 530], [330, 512]],
    rail: { x: 240, y: 539, wide: 95, tall: 104, dancers: [[232, 490], [320, 510], [362, 524]] },
    boxes: [[214, 476, 44, 9], [256, 486, 34, 7], [224, 440, 30, 5], [386, 340, 36, 3], [104, 326, 34, 4]]
  };

  // Moving day: a van from behind, with its doors open. Your boxes go in from the bottom to the top. This plan never stretches.
  const VAN_WIDE = {
    wide: 960, tall: 420, ceiling: 40, floor: 256, smallest: 900, still: true, dog: [330, 410],
    van: { y: 352, half: 270, tall: 226 }, spots: {}, stay: [[14, 398], [946, 404], [236, 412], [720, 412], [610, 414]],
    slots: [...[-208, -104, 0, 104, 208].map(x => [480 + x, 346, 1.16]), ...[-208, -104, 0, 104, 208].map(x => [480 + x, 253, 1.16])]
  };
  const VAN_TALL = {
    wide: 653, tall: 560, ceiling: 60, floor: 352, smallest: 640, still: true, dog: [352, 546],
    van: { y: 462, half: 214, tall: 300 }, spots: {}, stay: [[22, 548], [632, 548], [224, 540], [432, 534], [290, 520]],
    slots: [...[-152, -51, 51, 152].map(x => [326 + x, 455, 1.12]), ...[-104, 0, 104].map(x => [326 + x, 365, 1.12]), ...[-104, 0, 104].map(x => [326 + x, 275, 1.12])]
  };

  // packed: what is still in a box here. high: from how far up a new thing falls. pencil: is the wall white?
  // ledge: how high the shelf with your candles hangs. 1 is right where the wall ends.
  const PLACES = {
    mural:  { sideways: WIDE,        upright: TALL,        paint: paintRoom,   packed: [], high: 320, ledge: 0.86 },
    morgan: { sideways: MORGAN_WIDE, upright: MORGAN_TALL, paint: paintMorgan, packed: [], high: 320, pencil: true, ledge: 1 },
    wall:   { sideways: WALL_WIDE,   upright: WALL_TALL,   paint: paintMorgan, packed: ["couch"], high: 320, pencil: true, ledge: 1 },
    boxes:  { sideways: VAN_WIDE,    upright: VAN_TALL,    paint: paintMovingDay, packed: ITEMS.map(item => item.id), high: 34 }
  };

  // Picks a plan and stretches it, so it fills wide by tall exactly.
  function planRoom(wide, tall, place = PLACES.mural) {
    const shapeOf = wide / tall, plan = shapeOf < 1.75 ? place.upright : place.sideways;
    const w = Math.max(plan.smallest, plan.tall * shapeOf), h = w / shapeOf, extra = h - plan.tall;
    const ceiling = plan.ceiling + extra * 0.2, floor = plan.floor + extra * 0.5;
    const spread = plan.still ? 1 : Math.min(1.45, w / plan.wide), deep = plan.still ? 1 : (h - floor) / (plan.tall - plan.floor);
    return {
      place, plan, w, h, ceiling, floor, scale: wide / w,
      x: x => w / 2 + (x - plan.wide / 2) * spread,
      y: y => floor + (y - plan.floor) * deep
    };
  }

  // A new thing on your shop list has no spot yet. Then it stands in front, so far from the left. On an upright phone it is a step to the right, because the clothes rail is in the middle.
  const NEW_THING = { sideways: 0.5, upright: 0.62 };

  function spotsOf(room, id) {
    const slot = room.plan.slots && room.plan.slots[room.order.indexOf(id)];                      // in the van: what came first is at the bottom
    const spots = slot ? [slot] : room.plan.spots[id] || [[room.plan.wide * NEW_THING[room.plan === room.place.upright ? "upright" : "sideways"], room.plan.tall - 14, 0.8]];
    return spots.map(([x, y, size]) => ({ x: room.x(x), y: room.y(y), size }));
  }

  // The name of the picture: the thing itself, or a box with the thing in it.
  const nameOf = (room, id) => room.place.packed.includes(id) ? "box " + id : THINGS[id] ? id : "surprise";

  // Where something hangs on the wall: "clips", "paper" or "card". The clippings and the lights stretch with the room, paper does not. In the van there is no wall.
  // A thing that stands on the floor is a box: { x: the middle of its feet, y: the floor under them, wide, tall }. It keeps its size.
  function placeOnWall(room, what) {
    const spot = room.plan[what];
    if (!spot) return null;
    if (!Array.isArray(spot)) return { x: room.x(spot.x) - spot.wide / 2, y: room.y(spot.y) - spot.tall, wide: spot.wide, tall: spot.tall };
    const [x, y, wide, tall = wide * tallPart(what)] = spot, grow = (room.floor - room.ceiling) / (room.plan.floor - room.plan.ceiling);
    const top = room.ceiling + (y - room.plan.ceiling) * grow, left = room.x(x), right = room.x(x + wide);
    return ["clips", "lights"].includes(what) ? { x: left, y: top, wide: right - left, tall: tall * grow } : { x: (left + right - wide) / 2, y: top, wide, tall };
  }
  const tallPart = what => what === "card" ? TeachCard.tall(1) : 400 / 560;


  // ==========================================================
  //  5. THE EMPTY ROOM
  //  Painted two times: a cold blue night, and a warm evening.
  //  The more you own, the more the warm one shows.
  // ==========================================================

  const HONEY = "#cf8f4a";

  function paintRoom(pen, room, warm) {
    paintWall(pen, room);
    paintFloor(pen, room);
    paintCeiling(pen, room);
    for (const x of room.plan.posts) paintPost(pen, room.x(x), room);
    if (!warm) coolDown(pen, room);
    for (const x of room.plan.windows) paintTallWindow(pen, room.x(x), room, warm);
    if (warm) paintLampLight(pen, room);
    else for (const x of room.plan.windows) paintMoonlight(pen, room.x(x), room);
  }

  // Old brick, and one part painted white.
  function paintWall(pen, room) {
    const { w, ceiling, floor } = room, whiteEnd = room.x(room.plan.posts[0]);
    box(pen, 0, ceiling, w, floor - ceiling, "#a9674c");
    const bricks = ["#b87256", "#a45f46", "#c17f61", "#9c5a45", "#b56b4d"], whites = ["#efe6d6", "#e8decc", "#f3ebdd"];
    box(pen, 0, ceiling, whiteEnd, floor - ceiling, "#dfd4c1");
    for (let row = 0; ceiling + row * 9 < floor; row++) {
      for (let x = row % 2 ? -11 : 0, i = 0; x < w; x += 22, i++) {
        const seed = row * 90 + i;
        box(pen, x + 0.8, ceiling + row * 9 + 0.8, 20.6, 7.6, x + 11 < whiteEnd ? pick(whites, seed, 71) : pick(bricks, seed, 72));
      }
    }
    box(pen, 0, floor - 7, w, 7, "rgba(43, 18, 48, 0.3)");
  }

  // Pale, smooth concrete. The lines all run to one far away point.
  function paintFloor(pen, room) {
    const { w, h, floor } = room, middle = w / 2, far = floor - 96;
    const paint = pen.createLinearGradient(0, floor, 0, h);
    paint.addColorStop(0, "#b3a797");
    paint.addColorStop(0.35, "#cbc1b1");
    paint.addColorStop(1, "#ded6c7");
    pen.fillStyle = paint;
    pen.fillRect(0, floor, w, h - floor);
    for (let i = 0; i < 26; i++) {                      // old stains and polished spots
      pen.beginPath();
      oval(pen, hash(i, 81) * w, floor + 8 + hash(i, 82) * (h - floor), 26 + hash(i, 83) * 70, 4 + hash(i, 84) * 9);
      pen.fillStyle = i % 2 ? "rgba(255, 252, 240, 0.12)" : "rgba(90, 74, 70, 0.06)";
      pen.fill();
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 150, grow = (h - far) / (floor - far);
      line(pen, middle + x, floor, middle + x * grow, h, 1.3, "rgba(90, 74, 70, 0.2)");
    }
    for (const part of [0.2, 0.56]) line(pen, 0, floor + (h - floor) * part, w, floor + (h - floor) * part, 1.3, "rgba(90, 74, 70, 0.17)");
  }

  // Wooden planks, thick beams, and one thin pipe, just like the real loft.
  function paintCeiling(pen, room) {
    const { w, ceiling } = room, middle = w / 2, eye = ceiling + 120, grow = eye / (eye - ceiling);
    const wide = 30, half = Math.ceil(middle / wide) + 1;
    for (let i = -half; i < half; i++) {
      const a = i * wide, b = a + wide;
      pen.beginPath();
      polygon(pen, [middle + a, ceiling, middle + b + 0.6, ceiling, middle + b * grow + 0.6, 0, middle + a * grow, 0]);
      pen.fillStyle = mix("#a86a32", "#d39a58", hash(i, 91));
      pen.fill();
      line(pen, middle + a, ceiling, middle + a * grow, 0, 1.4, "rgba(74, 38, 22, 0.55)");
    }
    const shade = pen.createLinearGradient(0, 0, 0, ceiling);
    shade.addColorStop(0, "rgba(74, 34, 20, 0.05)");
    shade.addColorStop(1, "rgba(74, 34, 20, 0.5)");
    pen.fillStyle = shade;
    pen.fillRect(0, 0, w, ceiling);
    for (const x of room.plan.posts) paintLongBeam(pen, middle, room.x(x), ceiling, grow);
    paintBeam(pen, w, ceiling * 0.2, ceiling * 0.27);
    paintBeam(pen, w, ceiling * 0.86, ceiling * 0.24);
    line(pen, 0, ceiling * 0.66, w, ceiling * 0.66, 2.6, "#e6dccb");
    for (let x = 60; x < w; x += 170) line(pen, x, ceiling * 0.66, x, ceiling * 0.66 + 6, 2.6, "#e6dccb");
  }

  // A beam that goes from side to side.
  function paintBeam(pen, w, y, thick) {
    box(pen, 0, y, w, thick, HONEY);
    box(pen, 0, y, w, 2.5, "#eab878");
    box(pen, 0, y + thick * 0.7, w, thick * 0.3, "#8f5628");
    box(pen, 0, y + thick, w, 5, "rgba(50, 20, 20, 0.28)");
    for (let i = 0; i < w / 40; i++) box(pen, hash(i, y) * w, y + 4 + hash(i, y + 1) * thick * 0.5, 30 + hash(i, y + 2) * 60, 1.2, "rgba(110, 60, 26, 0.35)");
  }

  // A beam that comes toward you.
  function paintLongBeam(pen, middle, x, ceiling, grow) {
    const near = middle + (x - middle) * grow, w = 15, n = w * grow;
    pen.beginPath();
    polygon(pen, [x - w, ceiling, x + w, ceiling, near + n, 0, near - n, 0]);
    pen.fillStyle = "#b67838";
    pen.fill();
    pen.beginPath();
    polygon(pen, [x + w * 0.5, ceiling, x + w, ceiling, near + n, 0, near + n * 0.5, 0]);
    pen.fillStyle = "#8f5628";
    pen.fill();
  }

  // A big square tree trunk that holds up the roof.
  function paintPost(pen, x, room) {
    const top = room.ceiling * 1.06, bottom = room.floor + 8;
    pen.beginPath();
    oval(pen, x - 4, bottom, 26, 5);
    pen.fillStyle = "rgba(43, 18, 48, 0.3)";
    pen.fill();
    box(pen, x - 14, top, 28, bottom - top, HONEY);
    box(pen, x - 14, top, 4, bottom - top, "#eab878");
    box(pen, x + 6, top, 8, bottom - top, "#99602e");
    for (let i = 0; i < 9; i++) box(pen, x - 9 + hash(i, x) * 14, top + 16 + hash(i, x + 1) * (bottom - top - 60), 1.3, 20 + hash(i, x + 2) * 40, "rgba(110, 60, 26, 0.4)");
    pen.beginPath();                                    // the wooden shoulder on top
    polygon(pen, [x - 36, top, x + 36, top, x + 26, top + 15, x - 26, top + 15]);
    pen.fillStyle = "#b87a3b";
    pen.fill();
    box(pen, x - 36, top, 72, 3, "#eab878");
  }

  // Everything turns blue, like a room where nobody has been all day.
  function coolDown(pen, room) {
    pen.globalCompositeOperation = "multiply";
    box(pen, 0, 0, room.w, room.h, "#5f70ad");
    const dark = pen.createRadialGradient(room.w / 2, room.h * 0.62, room.h * 0.25, room.w / 2, room.h * 0.62, room.w * 0.62);
    dark.addColorStop(0, "#ffffff");
    dark.addColorStop(1, "#7f86b8");
    pen.fillStyle = dark;
    pen.fillRect(0, 0, room.w, room.h);
    pen.globalCompositeOperation = "source-over";
  }

  function windowSize(room) {
    const top = room.ceiling + 26, bottom = room.floor - 38;
    return { top, bottom, half: 32 };
  }

  function paintTallWindow(pen, x, room, warm) {
    const { top, bottom, half } = windowSize(room), tall = bottom - top;
    const arch = grow => {
      pen.beginPath();
      pen.moveTo(x - half - grow, bottom + grow * 0.3);
      pen.lineTo(x - half - grow, top + 10);
      pen.quadraticCurveTo(x, top - 12 - grow * 1.6, x + half + grow, top + 10);
      pen.lineTo(x + half + grow, bottom + grow * 0.3);
      pen.closePath();
    };
    arch(7);
    pen.fillStyle = warm ? "#7f4a3a" : "#3c3f66";
    pen.fill();
    pen.save();
    arch(0);
    pen.clip();
    const night = pen.createLinearGradient(0, top - 10, 0, bottom);
    night.addColorStop(0, warm ? "#16204a" : "#3e63b0");
    night.addColorStop(1, warm ? "#4a5a94" : "#a9c8f2");
    pen.fillStyle = night;
    pen.fillRect(x - half, top - 20, half * 2, tall + 24);
    if (!warm && x > room.w * 0.86) {                   // the moon keeps you company
      kit.glow(pen, x + 12, top + 26, 30, "230, 240, 255", 0.7);
      pen.beginPath();
      circle(pen, x + 12, top + 26, 9);
      pen.fillStyle = "#f4f8ff";
      pen.fill();
    }
    for (let i = 0; i < 5; i++) {                       // the city across the street
      const high = tall * (0.22 + hash(i, x) * 0.32), left = x - half + i * 13.5;
      box(pen, left, bottom - high, 13, high, warm ? "#101736" : "#4d6db0");
      for (let k = 0; k < 5; k++) if (hash(k, x + i) > 0.45) box(pen, left + 2.5 + (k % 2) * 5, bottom - high + 5 + k * 6, 3, 3.4, warm ? "#ffd98a" : "#d8e4ff");
    }
    for (const part of [-1 / 3, 1 / 3]) box(pen, x + half * part - 1.5, top - 20, 3, tall + 30, "#2a2536");
    for (let i = 1; i < 5; i++) box(pen, x - half, top + tall * i / 5 - 1.2, half * 2, 2.4, "#2a2536");
    pen.restore();
    box(pen, x - half - 11, bottom, half * 2 + 22, 7, warm ? "#d9c4a8" : "#8c9bd0");
    box(pen, x - half - 11, bottom + 7, half * 2 + 22, 3, "rgba(30, 12, 40, 0.35)");
  }

  // Moonlight falls through the window and lies on the floor in little squares.
  function paintMoonlight(pen, x, room) {
    const start = room.floor + 12, deep = (room.h - room.floor) * 0.62, lean = x > room.w / 2 ? -1 : 1;
    for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) {
      const at = (across, down) => [x + lean * down * 100 + (across - 1.5) * (20 + down * 14), start + down * deep];
      const a = row / 4 + 0.012, b = (row + 1) / 4 - 0.012;
      pen.beginPath();
      polygon(pen, [...at(i + 0.05, a), ...at(i + 0.95, a), ...at(i + 0.95, b), ...at(i + 0.05, b)]);
      pen.fillStyle = "rgba(190, 214, 255, 0.24)";
      pen.fill();
    }
  }

  // Two long lamps on the ceiling, and the warm light they make.
  function paintLampLight(pen, room) {
    const { w, h, ceiling, floor } = room;
    for (const part of [0.5, 0.17, 0.83]) {
      const x = w * part, light = pen.createRadialGradient(x, ceiling * 0.6, 4, x, ceiling * 0.6, h * 0.6);
      light.addColorStop(0, "rgba(255, 236, 190, 0.6)");
      light.addColorStop(0.3, "rgba(255, 220, 150, 0.2)");
      light.addColorStop(1, "rgba(255, 210, 140, 0)");
      pen.fillStyle = light;
      pen.fillRect(0, 0, w, h);
      pen.beginPath();
      polygon(pen, [x - 40, ceiling * 0.52, x + 40, ceiling * 0.52, x + 44, ceiling * 0.6, x - 44, ceiling * 0.6]);
      pen.fillStyle = "#fffbe8";
      pen.fill();
      pen.save();                                       // and a soft pool of it on the floor
      pen.translate(x, floor + (h - floor) * 0.5);
      pen.scale(1, 0.36);
      const pool = pen.createRadialGradient(0, 0, 10, 0, 0, w * 0.24);
      pool.addColorStop(0, "rgba(255, 240, 200, 0.5)");
      pool.addColorStop(1, "rgba(255, 240, 200, 0)");
      pen.fillStyle = pool;
      pen.fillRect(-w, -h, w * 2, h * 2);
      pen.restore();
    }
  }

  // ---------- Morgan Street: white arches, a gray floor and one tall window ----------
  // The story paints the same studio with paintStudio in rooms.js. Change a color there? Then change it here, too.

  function paintMorgan(pen, room, warm) {
    const { w, h, ceiling, floor, plan } = room, [x, top, wide] = plan.window, light = warm ? 1 : 0.85;
    const sill = floor - 44, glass = { x: room.x(x), y: sill, wide, tall: sill - ceiling - (top - plan.ceiling) };
    box(pen, 0, 0, w, ceiling, "#d3dbe1");
    window.paintArches(pen, { left: 0, top: 0, wide: w, tall: h, bottom: h }, ceiling);
    box(pen, 0, ceiling, w, floor - ceiling, "#edf1f2");
    box(pen, 0, ceiling, w, 6, "#ffffff");
    box(pen, 0, ceiling + 6, w, 3.5, "#b9c4ce");
    if (plan.door) paintStreetDoor(pen, room.x(plan.door), room);
    window.paintTallWindow(pen, glass, light);
    if (plan.letterX && window.MorganRoom) MorganRoom.paintSmallX(pen, room.x(plan.letterX[0]), plan.letterX[1], plan.letterX[2], INK);
    box(pen, 0, floor - 8, w, 8, "#c6d0d8");
    paintGrayFloor(pen, room);
    pen.beginPath();                                    // the sun comes in and lies down on the floor
    polygon(pen, [glass.x - wide * 0.5, floor + 10, glass.x + wide * 0.4, floor + 10, glass.x + wide * 0.3, floor + (h - floor) * 0.5, glass.x - wide * 0.95, floor + (h - floor) * 0.5]);
    pen.fillStyle = "rgba(255, 236, 170, " + 0.7 * light * light + ")";
    pen.fill();
    if (plan.boards) paintNewWall(pen, room);
    if (!warm) dimTheRoom(pen, room, true);
  }

  function paintGrayFloor(pen, { w, h, floor }) {
    const deep = h - floor, middle = w / 2;
    box(pen, 0, floor, w, deep, "#a2abb4");
    for (let i = 1; i < 6; i++) box(pen, 0, floor + deep * (i / 6) ** 1.7, w, 1.2 + i * 0.4, "rgba(84, 96, 112, 0.2)");
    for (let i = -7; i <= 7; i++) line(pen, middle + i * w * 0.09, floor, middle + i * w * 0.2, h, 1.4, "rgba(84, 96, 112, 0.18)");
    box(pen, 0, floor, w, 3, "#7f8893");
  }

  // The green street door with its round top. It stands open.
  function paintStreetDoor(pen, x, room) {
    const y = room.floor, half = 34, tall = 146, hole = more => {
      pen.beginPath();
      pen.moveTo(x - half - more, y);
      pen.lineTo(x - half - more, y - tall + half);
      pen.arc(x, y - tall + half, half + more, Math.PI, 0);
      pen.lineTo(x + half + more, y);
      pen.closePath();
    };
    hole(8);
    Object.assign(pen, { fillStyle: "#fff4e1", strokeStyle: INK, lineWidth: 3 });
    pen.fill();
    pen.stroke();
    hole(0);
    pen.stroke();
    pen.save();
    pen.clip();
    box(pen, x - half, y - tall, half * 2, tall, "#ffe9b0");
    box(pen, x - half, y - 74, half * 2, 74, "#dd8260");
    box(pen, x - half + 8, y - 52, 15, 40, "#2f9d8d");
    box(pen, x - half, y - 12, half * 2, 12, "#cfc5b4");
    pen.restore();
    kit.inked(pen, b => polygon(pen, [x + half, y - tall + half - 8, x + half + 21, y - tall + half + 5, x + half + 21, y + 7, x + half, y]), "#17706a", 3);
    for (const up of [0.62, 0.24]) box(pen, x + half + 6, y - tall * up - 12, 9, 34, "#2f9d8d");
  }

  // A pale wall made of boards, from the back of the room to the front. The top of the window still looks over it.
  function paintNewWall(pen, room) {
    const { w, h, floor, ceiling } = room, back = room.x(room.plan.boards[0]), front = room.x(room.plan.boards[1]), end = w + 20, top = ceiling + 38, near = top - 24;
    const topAt = x => top + (near - top) * (x - back) / (end - back), tape = (x1, y1, x2, y2, wide) => { for (const [more, color] of [[2.6, "#d8c6a6"], [0, "#fffaf0"]]) line(pen, x1, y1, x2, y2, wide + more, color); };
    pen.beginPath();                                    // its shadow on our floor
    polygon(pen, [back, floor, front, h, front - 30, h, back - 14, floor]);
    pen.fillStyle = "rgba(43, 27, 51, 0.2)";
    pen.fill();
    pen.beginPath();
    const trace = () => polygon(pen, [back, top, end, near, end, h + 20, front, h, back, floor]);
    kit.toy(pen, trace, "#f0e4cd", 4, INK, () => {
      const seams = [0.2, 0.45, 0.76].map(part => back + (end - back) * part), middle = top + (floor - top) * 0.5;
      box(pen, seams[0], 0, seams[1] - seams[0], h + 20, "#e9dac0");
      for (const x of seams) tape(x, topAt(x), x, h + 20, 7 + (x - back) * 0.02);
      tape(back, middle, end, middle + (end - back) * 0.34, 9);
      for (const x of seams) for (let y = topAt(x) + 14; y < h; y += 34) for (const side of [-1, 1]) line(pen, x + side * 11, y, x + side * 11 + 0.1, y, 2.6, "#bfa985");      // screws
      const shade = pen.createLinearGradient(back, 0, back + (end - back) * 0.5, 0);
      shade.addColorStop(0, "rgba(94, 66, 60, 0.36)");
      shade.addColorStop(1, "rgba(94, 66, 60, 0)");
      box(pen, back, 0, end - back, h + 20, shade);
    });
  }

  // Early in the morning, before anybody put the light on.
  function dimTheRoom(pen, room, bright) {
    pen.globalCompositeOperation = "multiply";
    const dim = pen.createRadialGradient(room.w / 2, room.h * 0.6, room.h * 0.2, room.w / 2, room.h * 0.6, room.w * 0.62);
    dim.addColorStop(0, bright ? "#fbfbff" : "#d5dcf2");
    dim.addColorStop(1, bright ? "#dde2f3" : "#a9b2da");
    pen.fillStyle = dim;
    pen.fillRect(0, 0, room.w, room.h);
    pen.globalCompositeOperation = "source-over";
  }


  // ---------- moving day: the street, and a van full of boxes ----------

  function paintMovingDay(pen, room, warm) {
    paintEveningStreet(pen, room, warm);
    paintVan(pen, room.w / 2, room.y(room.plan.van.y), room.plan.van, warm);
    if (!warm) dimTheRoom(pen, room);
  }

  function paintEveningStreet(pen, { w, h, ceiling, floor }, warm) {
    const sky = pen.createLinearGradient(0, 0, 0, ceiling), curb = floor + 30;
    ["#a65c95", "#ef8f7d", "#ffc48a"].forEach((color, i) => sky.addColorStop(i / 2, color));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, w, ceiling);
    box(pen, 0, ceiling, w, floor - ceiling, "#c9a3ae");
    for (let row = 0; row * 11 < floor - ceiling; row++) for (let x = -(row % 2) * 13; x < w; x += 26) if (hash(row, x) < 0.36) box(pen, x, ceiling + row * 11, 23, 8.5, pick(["#c299a8", "#d3afb6", "#bb92a2"], row, x));
    box(pen, 0, ceiling - 7, w, 13, "#efd9d3");
    box(pen, 0, ceiling + 6, w, 4, "#96718a");
    for (let x = w / 2 - 63 - Math.ceil(w / 280) * 140; x < w; x += 140) paintRoundWindow(pen, x, ceiling + 34, 126, floor - 34, warm);
    box(pen, 0, floor - 11, w, 11, "#96718a");
    box(pen, 0, floor, w, curb - floor, "#d8bfc0");
    for (let x = 30; x < w; x += 74) box(pen, x, floor, 2, curb - floor, "#b99fa9");
    box(pen, 0, curb, w, 7, "#a78c9a");
    box(pen, 0, curb + 7, w, h, "#75647f");
    for (let i = 0; i < 80; i++) box(pen, hash(i, 41) * w, curb + 14 + hash(i, 42) * (h - curb), 4, 1.6, i % 2 ? "#6a5975" : "#85748d");
    for (let i = 0; i < 20; i++) flat(pen, pick(["#e9973f", "#d8603f", "#f0bd52"], i, 45), egg(hash(i, 43) * w, i % 3 ? curb + 12 + hash(i, 44) * (h - curb) : floor + 6 + hash(i, 44) * 18, 5, 2.4));      // it is fall
  }

  function paintRoundWindow(pen, x, top, wide, end, warm) {
    const trace = more => b => {
      b.moveTo(x - more, end + more);
      b.lineTo(x - more, top + wide / 2);
      b.arc(x + wide / 2, top + wide / 2, wide / 2 + more, Math.PI, 0);
      b.lineTo(x + wide + more, end + more);
      b.closePath();
    };
    flat(pen, "#efd9d3", trace(6));
    kit.inked(pen, () => trace(0)(pen), warm ? "#ffe2a0" : "#d9b48c", 3);
    for (const part of [1 / 3, 2 / 3]) line(pen, x + wide * part, top + 8, x + wide * part, end, 3, INK);
    line(pen, x, top + wide / 2, x + wide, top + wide / 2, 3, INK);
  }

  // x is its middle and y the floor inside it. half and tall: how big the opening is.
  function paintVan(pen, x, y, { half, tall }, warm) {
    const TEAL = "#1f8f84", side = half + 20;
    flat(pen, "rgba(43, 18, 48, 0.3)", egg(x, y + 40, side + 24, 10));
    for (const way of [-1, 1]) kit.inked(pen, () => roundBox(pen, x + way * (half - 30) - 22, y + 6, 44, 36, 9), "#3c3244", 3.5);
    kit.toy(pen, () => roundBox(pen, x - side, y - tall - 32, side * 2, tall + 54, 24), TEAL, 4, INK, () => {
      box(pen, x - side, y - tall - 32, side * 2, 24, "#fff4e1");
      box(pen, x + side - 14, y - tall - 32, 16, tall + 60, SHADOW);
    });
    kit.toy(pen, () => roundBox(pen, x - half, y - tall, half * 2, tall, 7), "#4a2f4f", 3.5, INK, () => {
      box(pen, x - half, y - tall, half * 2, 10, "#38223f");
      for (let i = 0; i < 9; i++) {                     // far in the back: what was packed before
        const wide = half * 0.27, high = tall * (0.3 + hash(i, 6) * 0.38), left = x - half + 6 + i * (half * 2 - 12 - wide) / 8;
        box(pen, left, y - high, wide, high, "#6a4650");
        box(pen, left, y - high, wide, 4, "#7d5556");
        box(pen, left + wide - 3, y - high, 3, high, "#553548");
      }
      box(pen, x - half, y - 7, half * 2, 10, "#8a5f56");
      if (warm) kit.glow(pen, x, y - tall + 6, half * 0.9, "255, 226, 160", 0.5);
    });
    for (const way of [-1, 1]) paintVanDoor(pen, x + way * (half + 10), way, y, tall);
    kit.inked(pen, () => roundBox(pen, x - side - 6, y + 10, side * 2 + 12, 12, 6), "#d9d3dd", 3.5);
    for (const way of [-1, 1]) kit.inked(pen, () => roundBox(pen, x + way * (half + 4) - 13, y - 7, 26, 11, 4), "#c8443c", 3);
  }

  function paintVanDoor(pen, hinge, way, y, tall) {
    const at = (a, b) => [hinge + way * a * 62, y - tall - 6 - a * 9 + (tall + 8 + a * 18) * b];
    const piece = (a1, b1, a2, b2) => () => polygon(pen, [...at(a1, b1), ...at(a2, b1), ...at(a2, b2), ...at(a1, b2)]);
    kit.inked(pen, piece(0, 0, 1, 1), "#24a094", 3.5);
    kit.inked(pen, piece(0.18, 0.09, 0.84, 0.42), "#bfe3ee", 3);
    kit.inked(pen, piece(0.7, 0.58, 0.88, 0.63), "#fff4e1", 2.4);
  }


  // Remembers the last few rooms, so each size is painted only once.
  const rooms = [];
  function roomPictures(wide, tall, sharp, name) {
    const key = [wide, tall, sharp, name].join();
    let found = rooms.find(r => r.key === key);
    if (!found) {
      const room = planRoom(wide, tall, PLACES[name]);
      const paint = warm => kit.hiddenCanvas(room.w, room.h, Math.min(2, sharp * room.scale), pen => room.place.paint(pen, room, warm));
      found = { key, room, cold: paint(false), warm: paint(true) };
      rooms.push(found);
      if (rooms.length > 4) rooms.shift();
    }
    return found;
  }

  // Taped boxes, waiting to be opened. They go away while you furnish the room.
  function drawBox(ctx, x, y, size, warmth) {
    const s = size / 2, tall = size * 0.78, dim = Math.round((1 - warmth) * 5) * 0.11;
    const night = color => mix(color, "#3f4a86", dim);
    ctx.beginPath();
    oval(ctx, x + 3, y, s * 1.2, 5);
    ctx.fillStyle = "rgba(20, 14, 50, 0.3)";
    ctx.fill();
    box(ctx, x - s, y - tall, size, tall, night("#b98350"));
    box(ctx, x + s * 0.55, y - tall, s * 0.45, tall, night("#96653c"));
    ctx.beginPath();
    polygon(ctx, [x - s, y - tall, x + s, y - tall, x + s * 0.8, y - tall - 8, x - s * 0.8, y - tall - 8]);
    ctx.fillStyle = night("#d3a06a");
    ctx.fill();
    box(ctx, x - 4, y - tall - 8, 8, 8, night("#efe0bd"));
    box(ctx, x - 4, y - tall, 8, tall * 0.42, night("#e2cfa6"));
    box(ctx, x - s * 0.8, y - tall * 0.3, s * 0.6, 3, night("#7d5230"));
  }


  // ==========================================================
  //  6. PEOPLE
  //  Each visitor comes for one thing. dx and dy are how far from
  //  it they stand. party is what they do when the room is full.
  // ==========================================================

  const VISITORS = [
    { comesFor: "water",    number: 4,  dx: 46,  dy: 12,  flip: true,  pose: "film",    party: "cheer",  holds: "cup" },
    { comesFor: "shoes",    number: 23, dx: 62,  dy: 22,  flip: true,  pose: "jog",     party: "dance" },
    { comesFor: "plants",   number: 31, dx: -42, dy: 14,  flip: false, pose: "stand",   party: "clap" },
    { comesFor: "floor",    number: 12, dx: -66, dy: -42, flip: false, pose: "tree",    party: "dance",  mat: "#17b890" },
    { comesFor: "floor",    number: 7,  dx: 58,  dy: -36, flip: true,  pose: "cheer",   party: "dance",  mat: "#7a5bb0", bounces: true },
    { comesFor: "desk",     number: 16, dx: 18,  dy: -24, flip: false, pose: "stand",   party: "clap" },
    { comesFor: "desk",     number: 41, dx: 86,  dy: 8,   flip: true,  pose: "talk",    party: "dance" },
    { comesFor: "couch",    number: 26, dx: 34,  dy: 0.1, flip: true,  pose: "sit",     party: "reach",  up: 32 },
    { comesFor: "couch",    number: 9,  dx: -14, dy: 0.1, flip: false, pose: "breathe", party: "sway",   up: 32 },
    { comesFor: "letters",  number: 19, dx: -22, dy: -14, flip: false, pose: "clap",    party: "cheer" },
    { comesFor: "party",    number: 33, dx: 0,   dy: -22, flip: false, pose: "dance",   party: "dance",  at: "floor" },
    { comesFor: "party",    number: 37, dancer: 0, party: "dance", style: "street" },
    { comesFor: "party",    number: 58, dancer: 1, party: "cheer", style: "street", flip: true },
    { comesFor: "party",    number: 45, dancer: 2, party: "dance" }
  ].map(v => Object.assign(v, { who: People.make(v.number, v.style) }));

  // On moving day everybody helps. stand: where, sideways and upright.
  const HELPERS = [
    { comesFor: "water",   number: 4,  stand: [[64, 366], [44, 508]],   flip: false, pose: "film",   party: "cheer", holds: "cup" },
    { comesFor: "shoes",   number: 23, stand: [[898, 368], [610, 508]], flip: true,  pose: "stand",  party: "dance" },
    { comesFor: "couch",   number: 26, stand: [[122, 396], [104, 538]], flip: false, pose: "talk",   party: "cheer" },
    { comesFor: "desk",    number: 16, stand: [[844, 398], [552, 540]], flip: true,  pose: "cheer",  party: "clap" },
    { comesFor: "floor",   number: 7,  stand: [[184, 372], [164, 510]], flip: false, pose: "clap",   party: "dance" },
    { comesFor: "letters", number: 19, stand: [[784, 372], [492, 512]], flip: true,  pose: "stand",  party: "cheer" }
  ].map(v => Object.assign(v, { who: People.make(v.number, v.style) }));

  // Who comes here? On a thing that is still in a box nobody can sit.
  const whoComes = room => room.plan.van ? HELPERS : VISITORS.filter(v => !room.place.packed.includes(v.comesFor));

  // They came to a class that you led, and they stay. looks: a list from TeachCard.friends(). number: only so they don't all move the same way.
  const whoStays = (room, looks) => looks.slice(0, room.plan.stay.length).map((who, i) => (
    { comesFor: "class", who, number: 61 + i * 7, spot: room.plan.stay[i], flip: room.plan.stay[i][0] > room.plan.wide / 2, pose: i % 2 ? "stand" : "wave", party: i % 2 ? "clap" : "dance" }));

  // Where they dance at the party. The clothes rail needs its own place, so when it is there they stand somewhere else.
  const dancersIn = ({ plan }) => typeof Closet !== "undefined" && plan.rail && hasCome("rail") ? plan.rail.dancers : plan.dancers;

  // Where is this visitor right now? since is how long their thing has been here.
  function placeVisitor(v, room, party, since, t) {
    const spot = v.spot ? { x: room.x(v.spot[0]), y: room.y(v.spot[1]), size: 1 } : v.stand ? standOf(v, room) : v.dancer === undefined ? spotsOf(room, v.at || v.comesFor)[0] : { x: room.x(dancersIn(room)[v.dancer][0]), y: room.y(dancersIn(room)[v.dancer][1]), size: 1 };
    const goalX = spot.x + (v.dx || 0) * spot.size, y = spot.y + (v.dy || 0) * spot.size;
    const fromX = goalX > room.w / 2 ? room.w + 40 : -40;
    const walk = Math.min(1, Math.max(0, (since - 0.5) / 1.3)), here = walk >= 1;
    return {
      v, y, key: y, here,
      x: fromX + (goalX - fromX) * (1 - (1 - walk) * (1 - walk)),
      flip: here ? v.flip : goalX < fromX,
      pose: !here ? "jog" : party ? v.party : v.pose,
      up: here ? (v.up || 0) + (v.bounces ? Math.abs(Math.sin(t * 6)) * 12 : 0) : 0,
      size: 0.92 + 0.14 * (y - room.floor) / (room.h - room.floor)
    };
  }

  function standOf(v, room) {
    const [x, y] = v.stand[room.plan === room.place.upright ? 1 : 0];
    return { x: room.x(x), y: room.y(y), size: 1 };
  }

  function drawVisitor(ctx, p, t) {
    const v = p.v, time = t + v.number;
    if (p.here && v.mat) People.mat(ctx, p.x, p.y, 0.9, v.mat);
    if (!v.up) {
      ctx.beginPath();
      oval(ctx, p.x, p.y, 17 * p.size, 3.6);
      ctx.fillStyle = "rgba(43, 18, 48, 0.22)";
      ctx.fill();
    }
    People.draw(ctx, v.who, p.pose, p.x, p.y - p.up, v.bounces ? t : time, { size: p.size, flip: p.flip });
    if (v.holds === "cup" && p.pose === "film") drawCup(ctx, p, time);
  }

  // The cup sits right where the "film" pose holds its phone.
  function drawCup(ctx, p, time) {
    const s = p.size * p.v.who.size;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.flip ? -s : s, s);
    ctx.translate(13, -66 + Math.sin(time * 1.4));
    ctx.beginPath();
    polygon(ctx, [-6, -12, 6, -12, 4.6, 3, -4.6, 3]);
    ctx.fillStyle = "#e8f7fc";
    ctx.fill();
    box(ctx, -5, -6, 10, 4, WATER);
    ctx.restore();
  }

  // Somebody brought a small fluffy dog. It naps on the rug, until the music starts.
  function drawDog(ctx, spot, awake, t) {
    const fur = "#d9a56a", dark = "#8a5a3a", breath = Math.sin(t * 2) * 0.7, wag = Math.sin(t * 14) * 0.5, up = awake ? 9 : 0;
    ctx.save();
    ctx.translate(spot.x - 66 * spot.size, spot.y + 6);
    ctx.beginPath();                                    // tail
    ctx.moveTo(12, -8);
    ctx.quadraticCurveTo(22, -10 - up, 20 + (awake ? wag * 8 : 0), -14 - up);
    ctx.lineWidth = 5;
    ctx.strokeStyle = dark;
    ctx.stroke();
    flat(ctx, fur, egg(1, -8 - up * 0.3, 15, 8 + up * 0.3 + breath));
    flat(ctx, dark, egg(4, -13 - up * 0.6, 10, 4 + breath));
    flat(ctx, fur, ball(-13, -10 - up, 8));
    flat(ctx, dark, corners(-20, -14 - up, -18, -23 - up, -13, -16 - up));
    flat(ctx, dark, corners(-12, -16 - up, -7, -23 - up, -6, -13 - up));
    flat(ctx, INK, ball(-20, -9 - up, 1.8));
    if (awake) flat(ctx, INK, ball(-15, -12 - up, 1.5));
    else line(ctx, -17, -11, -13, -11, 1.4, INK);
    ctx.restore();
  }

  // The people on the cork floor, seen again in the mirror: smaller and paler.
  function drawReflections(ctx, room, people, t) {
    const spot = spotsOf(room, "mirrors")[0], s = spot.size;
    ctx.save();
    ctx.beginPath();
    ctx.rect(spot.x - 94 * s, spot.y - 134 * s, 188 * s, 132 * s);
    ctx.clip();
    for (const p of people.filter(p => p.here && (p.v.at || p.v.comesFor) === "floor")) {
      People.draw(ctx, p.v.who, p.pose, p.x * 0.8 + spot.x * 0.2, spot.y - 14 - p.up * 0.7, p.v.bounces ? t : t + p.v.number, { size: 0.74, flip: p.flip, air: "#c3dfe8", howMuchAir: 0.4 });
    }
    ctx.translate(spot.x, spot.y);
    ctx.scale(s, s);
    bar(ctx);
    ctx.restore();
  }


  // ==========================================================
  //  7. DRAW IT ALL
  // ==========================================================

  const smooth = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  const FALL = 0.3;           // seconds until a new thing hits the floor
  const HOP = 1.1;            // seconds until the shoes of your last class are in the cubbies

  // brush: the canvas pen. The room fills wide by tall, starting at 0, 0.
  // owned: a list of ids. extra: { newest, since, pointing, place, yours }
  // place: "mural", "morgan", "wall" or "boxes".
  // yours: what the Story gave you: { clips, paper, card: true or false, candles, pairs: how many, friends: looks, sinceClass: seconds since your last class }
  function draw(brush, wide, tall, owned = [], t = 0, extra) {
    extra = extra || {};
    const sharp = sharpnessOf(brush, 1);
    const { room, cold, warm } = roomPictures(wide, tall, sharp, PLACES[extra.place] ? extra.place : "mural");
    room.order = [...owned, ...ITEMS.map(item => item.id).filter(id => !owned.includes(id))];
    const newest = owned.includes(extra.newest) ? extra.newest : null, since = newest ? extra.since || 0 : 99;
    const full = ITEMS.every(item => owned.includes(item.id)), party = full && since > 1.6;
    const warmth = Math.min(1, (owned.length - (newest ? 1 - smooth((since - FALL) / 1.2) : 0)) / ITEMS.length);
    const yours = { pairs: 0, friends: [], sinceClass: 99, ...extra.yours };
    const now = { room, owned, newest, since, party, warmth, t, pointing: extra.pointing, yours, sharp: sharpnessOf(brush, room.scale) };

    brush.save();
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    brush.scale(room.scale, room.scale);
    brush.lineJoin = brush.lineCap = "round";
    brush.drawImage(cold, 0, 0, room.w, room.h);
    brush.globalAlpha = 1 - (1 - warmth) ** 2.1;          // the first few things make the biggest change
    brush.drawImage(warm, 0, 0, room.w, room.h);
    brush.globalAlpha = 1;
    sunrise(brush, room, warmth);
    hangYours(brush, now);
    drawStringLights(brush, now);
    drawWhoHungIt(brush, now);
    drawOutlines(brush, now);
    drawEverybody(brush, now);
    drawDust(brush, now);
    if (party) drawConfetti(brush, now);
    brush.restore();
  }

  // Between the cold night and the bright party, everything looks golden for a while.
  function sunrise(ctx, room, warmth) {
    const golden = warmth * (1 - warmth) * 4;
    if (golden < 0.02) return;
    ctx.globalAlpha = golden * (room.place.pencil ? 0.16 : 0.4);      // a white room needs less gold
    ctx.globalCompositeOperation = "multiply";
    box(ctx, 0, 0, room.w, room.h, "#ffd0a0");
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  // Things, people and boxes, sorted so the closest ones come last.
  function drawEverybody(ctx, now) {
    const { room, owned, newest, since, party, warmth, t, yours } = now, list = [];
    const people = whoComes(room).filter(v => owned.includes(v.comesFor) || (party && v.comesFor === "party"))
      .filter(v => v.dancer === undefined || dancersIn(room)[v.dancer])
      .map(v => placeVisitor(v, room, party, v.comesFor === newest ? since : v.comesFor === "party" ? since - 1.2 : 99, t));
    const fresh = yours.pairs % 5 === 0 ? yours.friends.length - 1 : -1;                      // was it your fifth class, or your tenth? Then somebody walks in right now
    people.push(...whoStays(room, yours.friends).map((v, i) => placeVisitor(v, room, party, i === fresh ? yours.sinceClass : 99, t)));

    for (const id of owned) for (const spot of spotsOf(room, id)) {
      list.push({ key: id === "floor" ? spot.y - 80 : spot.y, draw: () => drawOwned(ctx, now, id, spot, people) });
    }
    for (const p of people) if (since > 0.5 || p.v.comesFor !== newest) list.push({ key: p.key, draw: () => drawVisitor(ctx, p, t) });
    const bed = room.plan.dog ? { x: room.x(room.plan.dog[0]), y: room.y(room.plan.dog[1]), size: 0 } : spotsOf(room, "couch")[0];
    if (owned.includes("couch") && since > FALL) list.push({ key: bed.y + 1, draw: () => drawDog(ctx, bed, party, t) });
    for (const [x, y, size, until] of room.plan.boxes || []) {
      if (warmth * ITEMS.length < until - 0.5) list.push({ key: room.y(y), draw: () => drawBox(ctx, room.x(x), room.y(y), size, warmth) });
    }
    runPlugs("floor", ctx, now, list, what => placeOnWall(room, what));      // a plug pushes { key, draw }. key is where it touches the floor
    list.sort((a, b) => a.key - b.key).forEach(thing => thing.draw());
  }

  function drawOwned(ctx, now, id, spot, people) {
    const { newest, since, t, sharp, warmth } = now, name = nameOf(now.room, id), thing = THINGS[name];
    const drop = id === newest ? dropOf(since, now.room.place.high) : { up: 0, squash: 0 };
    kit.glow(ctx, spot.x, spot.y - 34, 150 * spot.size, "255, 214, 140", 0.6 * (1 - warmth));    // its own little light
    ctx.beginPath();
    oval(ctx, spot.x + 5, spot.y, (thing.right - thing.left) * 0.47 * spot.size, 7);
    ctx.fillStyle = "rgba(43, 18, 48, 0.24)";
    ctx.fill();
    ctx.save();
    ctx.translate(spot.x, spot.y - drop.up);
    ctx.scale(spot.size * (1 + drop.squash), spot.size * (1 - drop.squash));
    if (name === "shoes") drawClassShoes(ctx, now, 0);
    drawThing(ctx, name, thing, sharp, t);
    if (name === "shoes") drawClassShoes(ctx, now, 1);
    ctx.restore();
    if (name === "mirrors" && !drop.up) drawReflections(ctx, now.room, people, t);
    if (!drop.up) paintLoved(ctx, name, spot, sharp, t);
    if (id === newest && since > FALL && since < 1.5) drawLanding(ctx, spot, thing, since - FALL);
  }

  // Is this thing Loved? Then its new pieces are on it (grown.js, grown-paint.js). big: how big they are, from 0 to 1. Leave it out, and you see what you have.
  function paintLoved(ctx, name, { x, y, size }, sharp, t, big) {
    if (typeof Grown === "undefined" || !Grown.paint) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    Grown.paint(ctx, name, sharp, t, big);
    ctx.restore();
  }

  // part 0 is the pile behind the cubbies, part 1 are the boards in them. The newest pair hops in.
  function drawClassShoes(ctx, { yours: { pairs, sinceClass }, sharp }, part) {
    const newest = pairs - 1, hops = pairs > 0 && sinceClass < HOP && !calmMotion, still = hops ? pairs - 1 : pairs;
    if (still) stamp(ctx, stampOf("pairs " + still + " ", classShoes(still), part, "color", sharp));
    if (!hops || (newest < 6 ? 1 : 0) !== part) return;
    const go = Math.max(0, sinceClass - 0.4) / (HOP - 0.4);
    ctx.save();
    ctx.translate((1 - go) * 40, -Math.sin(Math.min(1, go) * Math.PI) * 46 - (1 - go) * 20);
    ctx.globalAlpha *= Math.min(1, go * 5);
    classShoe(ctx, newest);
    ctx.restore();
  }

  // How high a new thing still is, and how much it squashes when it lands.
  function dropOf(since, high) {
    if (since < FALL) return { up: (1 - (since / FALL) ** 2) * high, squash: -0.08 };
    const after = since - FALL;
    return { up: 0, squash: Math.exp(-after * 6) * Math.cos(after * 20) * 0.26 };
  }

  // Dust at the feet, and sparkles all around.
  function drawLanding(ctx, spot, thing, age) {
    const half = (thing.right - thing.left) / 2 * spot.size, high = -thing.top * spot.size, go = 1 - Math.exp(-age * 4);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.8 - age * 1.3);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const way = i % 2 ? 1 : -1;
      circle(ctx, spot.x + way * (half * 0.7 + go * (14 + hash(i, 101) * 46)), spot.y - 4 - go * hash(i, 102) * 20, 5 + go * 8 * hash(i, 103));
    }
    ctx.fillStyle = "#f3ead9";
    ctx.fill();
    ctx.globalAlpha = Math.max(0, 1 - age / 1.2);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const turn = i / 12 * TAU, big = (6 + hash(i, 104) * 7) * (1 - age / 1.3);
      star(ctx, spot.x + Math.cos(turn) * (half + 8 + go * 34), spot.y - high / 2 + Math.sin(turn) * (high / 2 + go * 34), 4, Math.max(0, big), Math.max(0, big * 0.3), age * 3);
    }
    ctx.fillStyle = "#ffe27a";
    ctx.fill();
    ctx.restore();
  }

  // Chalk lines that show what is still to come.
  function drawOutlines(ctx, now) {
    const { owned, newest, since, pointing, room, sharp, warmth, t } = now;
    for (const { id } of ITEMS) {
      if (owned.includes(id) && !(id === newest && since < FALL)) continue;
      const name = nameOf(room, id), thing = THINGS[name], glowing = id === pointing, breath = 0.5 + Math.sin(t * 4) * 0.5;
      for (const spot of spotsOf(room, id)) {
        ctx.save();
        ctx.translate(spot.x, spot.y);
        ctx.scale(spot.size, spot.size);
        if (glowing) kit.glow(ctx, (thing.left + thing.right) / 2, thing.top / 2, (thing.right - thing.left + 60) * 0.62, "255, 226, 130", 0.4 + breath * 0.3);
        ctx.globalAlpha = glowing ? 0.85 + breath * 0.15 : room.place.pencil ? 0.8 : 0.55 + warmth * 0.45;
        stamp(ctx, stampOf(name, thing, 0, room.place.pencil ? "pencil" : "chalk", sharp));
        ctx.restore();
      }
    }
  }

  // ---------- three strings of light ----------

  // They hang from post to post, seven small bulbs on each. The small ones turn on when the room is full.
  // Did your lights come (lights.js)? Then three bulbs on each string are big. Every big bulb is a move that you can turn on.
  const BULBS = ["#ffd23f", "#ff8a5c", "#7be0c0", "#ff9ec4"];
  const STRING_COLORS = ["#8fdcff", "#ff9ec4", "#ffd23f"];      // Calm, Dance and Lead: the color of a big bulb that shines
  const BIG = 11.5;                                             // half as wide as a big bulb
  // up: how far under the ceiling a string starts. white: the same in the white studio. low: how deep it hangs. thick: the string.
  const HANG_SMALL = { up: 14, white: 3, low: 22, thick: 1.6 }, HANG_BIG = { up: -1, white: 2, low: 8, thick: 1.8 };

  const lightsCame = () => typeof Lights !== "undefined" && hasCome("lights");

  function drawStringLights(ctx, now) {
    const { room } = now, came = lightsCame(), { up, white, low, thick } = came ? HANG_BIG : HANG_SMALL;
    if (!room.plan.posts) return;                         // on the street there is nothing to hang them on
    const inside = came && room.plan.hooks || room.plan.posts;      // where they hang inside the room. The two ends are a little outside
    const y = room.ceiling + (room.place.pencil ? white : up), hooks = [-10, ...inside.map(room.x), room.w + 10];
    ctx.beginPath();
    for (let i = 0; i < hooks.length - 1; i++) {
      ctx.moveTo(hooks[i], y);
      ctx.quadraticCurveTo((hooks[i] + hooks[i + 1]) / 2, y + low * 2, hooks[i + 1], y);
    }
    ctx.lineWidth = thick;
    ctx.strokeStyle = "#3a2a3c";
    ctx.stroke();
    const bigOnes = [];
    for (let i = 0; i < hooks.length - 1; i++) for (let k = 0; k < 7; k++) {
      const u = (k + 0.5) / 7, x = hooks[i] + (hooks[i + 1] - hooks[i]) * u, lineY = y + low * 4 * u * (1 - u);
      if (came && k % 2) bigOnes.push({ x, y: lineY + 9, color: STRING_COLORS[i], look: bulbLook(i, (k - 1) / 2) });      // small, big, small, big, small, big, small
      else drawSmallBulb(ctx, x, lineY + 5, i, k, now);
    }
    const breath = calmMotion ? 0.7 : 0.5 + Math.sin(now.t * 2.4) * 0.5;                    // 0 to 1, slowly in and out
    for (const bulb of bigOnes) glowBigBulb(ctx, bulb, breath);                             // all the light first, so no bulb gets pale
    for (const bulb of bigOnes) drawBigBulb(ctx, bulb, breath);
  }

  function drawSmallBulb(ctx, x, y, i, k, { party, t }) {
    const color = BULBS[(i * 7 + k) % 4], on = 0.75 + Math.sin(t * 3 + k * 2 + i) * 0.25;
    if (party) kit.glow(ctx, x, y, 30, "255, 206, 110", on);
    flat(ctx, party ? lighter(color, 0.25) : mix(color, "#4a4668", 0.75), egg(x, y, party ? 4.6 : 3.6, party ? 5.8 : 4.8));
  }

  // How a big bulb looks. "lit": it shines. "calls": you can turn it on now, and it breathes. "waits": the same, but it is quiet. "dark": later.
  // They light up from left to right. So the first one that is not lit is the next one.
  function bulbLook(string, place) {
    const lit = Lights.onString(string);
    if (place < lit) return "lit";
    if (place > lit || Lights.sparks() < 1) return "dark";
    return nobodyCalls() ? "waits" : "calls";
  }

  // In a visit of the Story, and after a hard chapter, nothing in the room calls you.
  // Did something else come on this visit, for example a shirt? Then the bulbs are quiet, too. One thing at a time.
  const nobodyCalls = () => Boolean(afterHome) || isQuiet() || Boolean(roomNews.now) && !roomNews.now.id.startsWith("light");

  function glowBigBulb(ctx, { x, y, look }, breath) {
    if (look === "lit") kit.glow(ctx, x, y, 46, "255, 220, 130", 0.9);
    if (look !== "calls") return;
    kit.glow(ctx, x, y, 46 + breath * 14, "255, 220, 130", 0.35 + breath * 0.65);
    kit.glow(ctx, x, y, 34, "255, 252, 230", breath);                                       // nearly white in the middle: yellow light on yellow wood is hard to see
  }

  function drawBigBulb(ctx, { x, y, color, look }, breath) {
    const lit = look === "lit", calls = look === "calls", dark = look === "dark";
    kit.inked(ctx, block(x - 4.5, y - 15, 9, 7, 2), "#6c5a75", 2.6);                        // the cap
    kit.inked(ctx, ball(x, y, BIG), lit ? color : dark ? "#5d4a63" : "#8d7392", 2.6);
    if (calls) fillWithLight(ctx, x, y, breath);
    ctx.beginPath();
    if (lit) ctx.arc(x, y, BIG * 0.62, 3.5, 4.5);                                           // a white shine on the glass
    else circle(ctx, x, y, BIG - 3.4 - (calls ? breath * 1.4 : 0));                         // a ring. It breathes, too
    ctx.lineWidth = lit ? 2.6 : calls ? 2.4 : 1.8;
    ctx.strokeStyle = lit ? "#fff" : dark ? "rgba(255, 244, 225, 0.35)" : "#fff4e1";
    ctx.stroke();
  }

  // The light wants to come in: with every breath the glass gets bright, and dark again. In a sunny room you see this better than a glow.
  function fillWithLight(ctx, x, y, breath) {
    ctx.save();
    ctx.globalAlpha *= breath * 0.9;
    flat(ctx, "#fff3c4", ball(x, y, BIG - 1.3));
    ctx.restore();
  }

  // Tiny specks that float in the light. It makes an empty room feel quiet.
  function drawDust(ctx, now) {
    const { room, t, warmth } = now;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const x = (hash(i, 111) * room.w + t * (4 + hash(i, 112) * 6)) % room.w;
      const y = room.ceiling + 20 + hash(i, 113) * (room.h - room.ceiling - 40) + Math.sin(t * 0.7 + i * 2) * 9;
      circle(ctx, x, y, 0.9 + hash(i, 114) * 1.1);
    }
    ctx.fillStyle = warmth > 0.5 ? "rgba(255, 236, 180, 0.5)" : "rgba(214, 228, 255, 0.5)";
    ctx.fill();
  }

  function drawConfetti(ctx, now) {
    const { room, t } = now, colors = ["#ff5f6d", "#ffd23f", "#2fd0a5", "#6aa8ff", "#c58bff"];
    colors.forEach((color, c) => {
      ctx.beginPath();
      for (let i = c; i < 60; i += colors.length) {
        const y = (hash(i, 121) * room.h + t * (46 + hash(i, 122) * 50)) % (room.h + 20) - 10;
        const x = hash(i, 123) * room.w + Math.sin(t * 1.6 + i) * 16, turn = t * 4 + i, w = 3 + Math.abs(Math.cos(turn)) * 3.4;
        polygon(ctx, [x - w, y - 2 + Math.sin(turn) * 2, x + w, y - 3 - Math.sin(turn) * 2, x + w, y + 3, x - w, y + 4]);
      }
      ctx.fillStyle = color;
      ctx.fill();
    });
  }

  // One thing alone, standing on the floor at x, y. size is how big its longest side is.
  // Leave size out to get it as big as it is in the room (where a person is about 85 tall).
  // big: how big its new pieces are, from 0 to 1. Leave it out, and you see what you have: only a thing that is Loved has them.
  THINGS.floorAlone = corkFloor(130, 46);

  function drawItem(ctx, id, x, y, size, t = 0, big) {
    const name = id === "floor" ? "floorAlone" : THINGS[id] ? id : "surprise", thing = THINGS[name];
    const wide = thing.right - thing.left, tall = thing.bottom - thing.top, scale = size ? size / Math.max(wide, tall) : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(size ? -(thing.left + thing.right) / 2 : 0, 0);
    ctx.lineJoin = ctx.lineCap = "round";
    const sharp = sharpnessOf(ctx, 1);
    drawThing(ctx, name, thing, sharp, t);
    paintLoved(ctx, name, { x: 0, y: 0, size: 1 }, sharp, t, big);
    ctx.restore();
  }

  // Does this thing still wait in a box, in this place?
  const isPacked = (place, id) => PLACES[place].packed.includes(id);

  // ---------- what the Story gave you hangs on the wall ----------

  function hangYours(ctx, now) {
    const { room, yours, t } = now, at = what => yours[what] ? placeOnWall(room, what) : null;
    const paper = at("paper"), card = at("card");
    if (yours.clips) hangClips(ctx, at("clips"), besideClips(now));
    if (yours.candles && room.place.ledge) drawCandles(ctx, { x: 0, y: room.ceiling * room.place.ledge, wide: room.w, shelf: true }, yours.candles, t, now.sharp);
    if (paper) hangSheet(ctx, paper, -0.05, now.sharp, "paper " + inkName(), paintPaper);
    if (card) hangCard(ctx, card, now);
    runPlugs("wall", ctx, now, what => placeOnWall(room, what));
  }

  // News keeps the left third of its wall free for other papers. Here the frames may use all of it, so the wall starts further left.
  function hangClips(ctx, wall, who) {
    if (wall && typeof News !== "undefined") News.drawWall(ctx, wall.x - wall.wide / 2, wall.y, wall.wide * 1.5, wall.tall, who);
  }

  // The friend who hung up the newest frame still stands there. Painted after the strings of light, so no bulb hangs over that face.
  const besideClips = ({ room, t }) => ({ floor: room.floor + 3, t, size: 0.8 });
  function drawWhoHungIt(ctx, now) {
    if (now.yours.clips && placeOnWall(now.room, "clips") && typeof News !== "undefined") News.drawWhoHungIt(ctx, besideClips(now));
  }

  // The card has something to do for you. So it glows a little, and now and then it swings.
  function hangCard(ctx, card, { t, sharp }) {
    const swing = calmMotion ? 0 : Math.sin(t * 7) * 0.05 * Math.max(0, 1 - (t % 5) * 1.1);
    kit.glow(ctx, card.x + card.wide / 2, card.y + card.tall / 2, card.wide * 0.95, "255, 226, 130", calmMotion ? 0.6 : 0.6 + Math.sin(t * 2.4) * 0.25);
    hangSheet(ctx, card, 0.03 + swing, sharp, "card " + TeachCard.count() + boxes.story.stampKinds, (pen, wide) => TeachCard.draw(pen, 0, 0, wide));
  }

  const inkName = () => boxes.story.signature.length + " " + boxes.story.signature.slice(0, 5);      // another name on the paper? Then it is painted again
  const paintPaper = (pen, wide, tall) => CHAPTERS.graduation.drawPaper(pen, wide / 2, tall / 2, wide);      // the Story paints it, with your real name on it

  // A sheet of paper on the wall, with a pin in two corners. It is painted once. name says what is on it.
  const sheets = {};
  function hangSheet(ctx, { x, y, wide, tall }, turn, sharp, name, paint) {
    const kind = name.split(" ")[0], key = [name, wide, sharp].join(), edge = wide * 0.06;
    if (!sheets[kind] || sheets[kind].key !== key) {
      sheets[kind] = { key, picture: kit.hiddenCanvas(wide + edge * 2, tall + edge * 2, sharp, pen => paintSheet(pen, wide, tall, edge, paint)) };
    }
    ctx.save();
    ctx.translate(x + wide / 2, y);
    ctx.rotate(turn);
    ctx.drawImage(sheets[kind].picture, -wide / 2 - edge, -edge, wide + edge * 2, tall + edge * 2);
    ctx.restore();
  }

  function paintSheet(pen, wide, tall, edge, paint) {
    pen.translate(edge, edge);
    paint(pen, wide, tall);
    pen.beginPath();
    roundBox(pen, 0, 0, wide, tall, wide * 0.03);
    pen.lineWidth = Math.max(2.4, wide * 0.012);            // a small paper far away needs a strong edge
    pen.strokeStyle = INK;
    pen.stroke();
    for (const side of [0, 1]) shape(pen, "#e4572e", ball(wide * (0.04 + side * 0.92), tall * 0.015, Math.max(2.6, wide * 0.016)));
  }

  // ---------- twenty candles: 200 hours of training, each candle is ten of them ----------

  const CANDLES = 20;
  const candleAt = (row, i) => {
    const gap = row.wide / (CANDLES + 0.6), size = Math.min(1.25, gap / 21);
    return { x: row.x + gap * (i + 0.8), y: row.y, size, tall: (15 + hash(i, 71) * 9) * size };
  };

  // lit: how many of them burn. The wax and the light are painted once, only the flames move.
  let wax = null;
  function drawCandles(ctx, row, lit, t, sharp) {
    const key = [row.wide, lit, sharp].join(), high = 64;
    if (!wax || wax.key !== key) wax = { key, picture: kit.hiddenCanvas(row.wide, high + 12, sharp, pen => {
      if (row.shelf) paintShelf(pen, high, row.wide);
      for (let i = 0; i < CANDLES; i++) paintCandle(pen, candleAt({ x: 0, y: high, wide: row.wide }, i), i < lit);
    }) };
    ctx.drawImage(wax.picture, row.x, row.y - high, row.wide, high + 12);
    for (const [part, color] of [[1.35, INK], [1, "#ff9f2e"], [0.5, "#fff3b8"]]) {
      ctx.beginPath();
      for (let i = 0; i < lit; i++) traceFlame(ctx, candleAt(row, i), part, calmMotion ? 0 : Math.sin(t * 7 + i * 1.7) * 1.6);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function paintShelf(pen, y, wide) {
    kit.inked(pen, b => roundBox(b, -9, y - 1, wide + 18, 9, 3), "#d9995a", 3);
    box(pen, 0, y + 1, wide, 2.2, "#f0c48f");
  }

  function paintCandle(pen, { x, y, tall, size }, lit) {
    if (lit) kit.glow(pen, x, y - tall - 6, 27 * size, "255, 205, 96", 0.85);
    kit.inked(pen, b => roundBox(b, x - 5.5 * size, y - tall, 11 * size, tall, 3), lit ? "#ffe9a8" : "#f2dfe0", Math.min(2.6, 3 * size));
    box(pen, x + 1.5 * size, y - tall + 3, 2.6 * size, tall - 5, SHADOW);
    line(pen, x, y - tall - 1, x, y - tall - 5, 2, INK);
  }

  function traceFlame(b, { x, y, tall, size }, part, sway) {
    const big = size * part, foot = y - tall - 3;
    b.moveTo(x + sway, foot - 13 * big - 1);
    b.quadraticCurveTo(x + 7 * big, foot - 3, x, foot + 1.5 * big);
    b.quadraticCurveTo(x - 7 * big, foot - 3, x + sway, foot - 13 * big - 1);
  }

  // Where something is on a picture of this size, so you can tap it. what: "clips", "paper" or "card".
  function spotOnWall(wide, tall, name, what) {
    const room = planRoom(wide, tall, PLACES[name]), wall = placeOnWall(room, what);
    return wall && { x: wall.x * room.scale, y: wall.y * room.scale, wide: wall.wide * room.scale, tall: wall.tall * room.scale };
  }

  // You stepped up to the wall: now the clippings, or your paper, fill the picture. size: how many dots of the picture one step of the wall is.
  let closeWall = null;
  function drawClose(brush, wide, tall, size, t, name, { what, candles }) {
    const w = wide / size, h = tall / size, floor = h - Math.min(64, h * 0.13), key = [wide, tall, size, name].join();
    if (!closeWall || closeWall.key !== key) closeWall = { key, picture: kit.hiddenCanvas(w, h, Math.min(2, size), pen => paintCloseWall(pen, w, h, floor, name)) };
    brush.save();
    brush.scale(size, size);
    brush.lineJoin = brush.lineCap = "round";
    brush.drawImage(closeWall.picture, 0, 0, w, h);
    if (what === "paper") holdPaper(brush, w, floor, size);
    else hangClips(brush, { x: 12, y: 26, wide: w - 24, tall: floor - 50 }, { floor: floor + 14, t, close: true });      // close: the frames that hang get as big as they can
    if (candles) drawCandles(brush, { x: 0, y: h - 5, wide: w }, candles, t, Math.min(2, size));
    brush.restore();
  }

  // As big as it can be over the candles.
  function holdPaper(brush, w, floor, size) {
    const wide = Math.min(w - 40, (floor - 34) / tallPart("paper"));
    hangSheet(brush, { x: (w - wide) / 2, y: 15, wide, tall: wide * tallPart("paper") }, -0.02, Math.min(2, size), "big " + inkName(), paintPaper);
  }

  // The same wall as in the room, only closer: white brick at Mural Park, smooth and white on Morgan Street.
  function paintCloseWall(pen, w, h, floor, name) {
    const brick = !PLACES[name].pencil;
    box(pen, 0, 0, w, h, brick ? "#dfd4c1" : "#edf1f2");
    if (brick) for (let row = 0; row * 27 < floor; row++) for (let x = row % 2 ? -33 : 0, i = 0; x < w; x += 66, i++) box(pen, x + 1.5, row * 27 + 1.5, 63, 24, pick(["#efe6d6", "#e8decc", "#f3ebdd"], row * 90 + i, 71));
    const light = pen.createRadialGradient(w / 2, h * 0.3, 10, w / 2, h * 0.3, Math.max(w, h) * 0.7);
    light.addColorStop(0, "rgba(255, 244, 214, 0.5)");
    light.addColorStop(1, "rgba(94, 76, 110, 0.1)");
    pen.fillStyle = light;
    pen.fillRect(0, 0, w, h);
    box(pen, 0, floor - 14, w, 14, brick ? "#b98350" : "#c6d0d8");
    box(pen, 0, floor, w, h, brick ? "#cbc1b1" : "#a2abb4");
    box(pen, 0, floor, w, 4, brick ? "#8f5628" : "#7f8893");
  }

  // brushes: grown-paint.js paints with them, so its pieces look like the things they sit on.
  const brushes = { shape, flat, block, ball, egg, corners, stampOf, stamp, LETTERS };
  return { ITEMS, draw, drawItem, spotOnWall, drawClose, isPacked, brushes };
})();
