// ============================================================
//  GROWN PAINT: the new pieces of a thing that is Loved.
//
//  Oranges for the water, a pillow for the dog. Every piece sits
//  on its thing. Nothing stands on a new place in the room.
//
//    1. NUMBERS     how fast a piece pops up, and how the tiles look
//    2. PAINTERS    an orange, a sock, a flower
//    3. PIECES      which pieces a thing gets, and where they sit
//    4. painting them, and the sparkles
//    5. the news in My room
//
//  Try this: give a flower another color, or a sock.
//  What a Loved thing costs, and what it can do, is in grown.js.
// ============================================================

if (typeof Grown !== "undefined") (() => {
  const { TAU, INK, circle, star, box, line, lighter, glow } = Art.kit;
  const { shape, flat, block, ball, egg, corners, stampOf, stamp, LETTERS } = Home.brushes;

  // ---------- 1. numbers ----------

  // All in seconds. pop: until a piece is as big as it gets. all: from the first piece to the last one. sparkle: so long you see the little stars.
  const TIMES = { pop: 0.4, all: 0.7, sparkle: 1.5 };
  // On the tile that calls you: how long the pieces are there, and how long they are away. hop: so long the picture is in the air when they come, high: how high, in pixels.
  const TILE = { there: 1.2, away: 0.5, quick: 0.14, hop: 0.36, high: 9 };

  // How the tiles in My room look. All that is yours is yellow (.mine in index.html).
  //   grows: it can still get something new, so the yellow is lighter.   tooFew: you can not pay that yet, so its price is pale.
  //   calls: the one that calls you. It shines like the button "My room" on the first screen.
  // Xochi's words have room for two lines on a phone held upright. So the tiles under them never jump when she says something short.
  // Are the tiles under the room, and not beside it? Then they slide under its words when you scroll. There the page color goes 24 more pixels to both sides, or the light of a tile sticks out like two ears.
  const LOOK = `
    #homeList .grows { background: #ffe689; }
    #homeList .tooFew em { opacity: .68; }
    #homeList .calls:not(:active) { box-shadow: 0 4px 0 #2b1b33, 0 0 0 4px rgba(255, 226, 130, .85), 0 0 16px 8px rgba(255, 226, 130, .7); }
    @media (max-width: 640px) and (min-height: 561px) { #homeWords { min-height: 2.8em; } }
    @media (min-height: 561px), (max-width: 559px) { #homeTop { box-shadow: -24px 0 #17706a, 24px 0 #17706a; } }`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: LOOK }));

  // ---------- 2. painters. 0, 0 is the middle of the piece ----------

  function orange(b, r) {
    shape(b, "#ff8f1f", ball(0, 0, r));
    flat(b, "#fff0cf", ball(0, 0, r * 0.76));
    for (let i = 0; i < 6; i++) {                          // six little wedges
      const turn = i * TAU / 6;
      flat(b, "#ffa63d", b => { b.moveTo(Math.cos(turn) * r * 0.1, Math.sin(turn) * r * 0.1); b.arc(0, 0, r * 0.62, turn - 0.42, turn + 0.42); b.closePath(); });
    }
  }

  function sock(b, color, stripe) {
    shape(b, color, b => {
      b.moveTo(-3, -9);
      b.lineTo(5, -9);
      b.lineTo(5, 3);
      b.quadraticCurveTo(5, 9, -2, 9);
      b.quadraticCurveTo(-9, 9, -8, 4);
      b.quadraticCurveTo(-7, 1, -3, 1);
      b.closePath();
    }, () => { for (const y of [-6, 0]) box(b, -10, y, 20, 3, stripe); });
  }

  // Five round petals and a yellow heart.
  function flower(b, r, color) {
    shape(b, color, b => { for (let i = 0; i < 5; i++) circle(b, Math.sin(i * TAU / 5) * r * 0.6, -Math.cos(i * TAU / 5) * r * 0.6, r * 0.46); });
    flat(b, color, ball(0, 0, r * 0.7));
    flat(b, "#ffd23f", ball(0, 0, r * 0.36));
  }

  // Red geraniums: many small flowers make one ball.
  function geraniums(b) {
    shape(b, "#7be0c0", corners(-12, -20, 12, -20, 9, 0, -9, 0), () => box(b, 4, -20, 12, 20, "rgba(43, 18, 48, 0.16)"));
    for (const [x, y] of [[-9, -23], [9, -23], [0, -26]]) shape(b, "#4f9a55", egg(x, y, 7, 5.5));
    for (const [x, y] of [[-8, -34], [9, -35], [1, -30]]) {
      shape(b, "#d92f3a", b => { for (let i = 0; i < 6; i++) circle(b, x + Math.cos(i * TAU / 6) * 4.4, y + Math.sin(i * TAU / 6) * 4.4, 3.4); });
      flat(b, "#d92f3a", ball(x, y, 5));
      for (const [dx, dy] of [[-3, -3], [3, -2], [0, 3]]) flat(b, "#ff7f78", ball(x + dx, y + dy, 1.7));
    }
  }

  // A star of tape. It lies on the floor, so it is flat.
  function tapeStar(b, r) {
    b.scale(1, 0.5);
    flat(b, "#ffffff", b => star(b, 0, 0, 5, r, r * 0.5, 0));
    flat(b, "#ff5f8f", b => star(b, 0, 0, 5, r * 0.68, r * 0.33, 0));
  }

  // Somebody on a piece of paper: a round head, and a colored shirt. Nobody real.
  const DRAWN = [
    { skin: "#8a5a34", hair: "#2b1b2e", shirt: "#ff9ec4", bun: true }, { skin: "#c98f5a", hair: "#5a3320", shirt: "#ffd23f" },
    { skin: "#5f3a22", hair: "#1d1a22", shirt: "#7be0c0", big: true }, { skin: "#e0b084", hair: "#b5672f", shirt: "#ff8a5c" },
    { skin: "#a86f42", hair: "#1d1a22", shirt: "#8fdcff", bun: true }, { skin: "#c98f5a", hair: "#8b8f9c", shirt: "#c58bff" },
    { skin: "#5f3a22", hair: "#2b1b2e", shirt: "#ffd23f" }, { skin: "#e0b084", hair: "#5a3320", shirt: "#17b890", big: true }
  ];

  function drawnPerson(b, { skin, hair, shirt, bun, big }, x, y, size) {
    b.save();
    b.translate(x, y);
    b.scale(size, size);
    if (bun) flat(b, hair, ball(0, -8.4, 2.6));
    flat(b, hair, ball(0, -2.6, big ? 6.6 : 5.4));
    flat(b, shirt, block(-6, 2.6, 12, 8, 3.5));
    flat(b, skin, ball(0, -1, 4.5));
    b.restore();
  }

  function smallDrawing(b, i) {
    b.rotate(i % 2 ? 0.05 : -0.05);
    shape(b, "#fffaf0", block(-9.5, -11, 19, 22, 2), () => drawnPerson(b, DRAWN[i], 0, 1, 1));
  }

  // The drawing of Xochi: the sun, and three people who hold hands.
  function bigDrawing(b) {
    b.rotate(0.09);
    shape(b, "#fff2b8", block(-22, -17, 44, 35, 2), () => {
      flat(b, "#ff9a2e", ball(-18, -13, 8));
      box(b, -24, 13, 50, 8, "#8fc25a");
    });
    line(b, -12, 8, 14, 8, 2, "#8a5a34");
    [DRAWN[2], DRAWN[1], DRAWN[4]].forEach((who, i) => drawnPerson(b, who, -11 + i * 12, 4, 0.92));
    shape(b, "#e4572e", ball(0, -17, 3));
  }

  // A striped blanket over the arm of the couch.
  function blanket(b) {
    for (let x = -12; x <= 12; x += 6) line(b, x, 16, x, 22, 3, INK);
    for (let x = -12; x <= 12; x += 6) line(b, x, 15, x, 21, 1.4, "#ffd23f");
    shape(b, "#8f70c8", b => {
      b.moveTo(-15.5, 17);
      b.lineTo(-15.5, -9);
      b.quadraticCurveTo(-15.5, -19, -5, -19);
      b.lineTo(5, -19);
      b.quadraticCurveTo(15.5, -19, 15.5, -9);
      b.lineTo(15.5, 17);
      b.closePath();
    }, () => ["#ffd23f", "#ff9ec4", "#7be0c0"].forEach((color, i) => box(b, -17, -12 + i * 10, 34, 4, color)));
  }

  function pillow(b) {
    shape(b, "#ff8a5c", egg(0, 0, 27, 9));
    flat(b, "#ffc3a4", egg(0, -2, 19, 4.6));
  }

  const petal = (b, color, r) => flat(b, color, ball(0, 0, r));

  // The bulbs of the letters, each one in its own color. Every color is there two times: as it is, and brighter. So they twinkle.
  const BULB_COLORS = ["#ff4f62", "#ffab1a", "#17b890", "#3f8fe0", "#c050c8"].map(color => [color, lighter(color, 0.28)]);
  function bulb(b, i, t) {
    const bright = !calmMotion && Math.sin(t * 5 - i * 0.9) > 0 ? 1 : 0;
    flat(b, BULB_COLORS[i % 5][bright], ball(0, 0, 3.5 + bright * 0.6));
  }

  // ---------- 3. the pieces of each thing ----------

  // around: so many pieces in a ring around x, y.
  const around = (x, y, r, howMany, paint) => Array.from({ length: howMany }, (_, i) => ({ x: x + Math.sin(i * TAU / howMany) * r, y: y - Math.cos(i * TAU / howMany) * r, paint }));

  // The same place as in home.js: 0, 0 is the middle of the feet of the thing, and up is minus.
  //   x, y: where the piece sits.   paint: what it is.   A thing without a line here has no new pieces.
  // The speakers and the mirrors have pieces, but no line in GROWN. So you only see them when you give them one.
  const PIECES = {
    water: [{ x: -15, y: -73, paint: b => orange(b, 7.5) }, { x: 4, y: -65, paint: b => orange(b, 7.5) }, { x: 17, y: -85, paint: b => orange(b, 9) }],
    shoes: [{ x: -28, y: -9, paint: b => sock(b, "#ff9ec4", "#ffffff") }, { x: 0, y: -43, paint: b => sock(b, "#ffd23f", "#e4572e") }, { x: 28, y: -43, paint: b => sock(b, "#7be0c0", "#ffd23f") }],
    plants: [{ x: 10, y: 0, paint: geraniums }],
    floor: [[-91, -60], [0, -34], [91, -58]].map(([x, y]) => ({ x, y, paint: b => tapeStar(b, 15) })),      // beside the mats, so you see them when people practice there
    floorAlone: [[-40, -54], [0, -34], [40, -54]].map(([x, y]) => ({ x, y, paint: b => tapeStar(b, 15) })),      // the small floor of a tile
    desk: [{ x: 44, y: -84, paint: b => flower(b, 7.5, "#ff6f91") }, { x: 59, y: -84, paint: b => flower(b, 7.5, "#ffffff") }, { x: 51.5, y: -91, paint: b => flower(b, 7.5, "#b58cff") }],
    speakers: [...around(0, -34, 18, 10, b => petal(b, "#ff9ec4", 5)), ...around(0, -74, 11.5, 8, b => petal(b, "#7be0c0", 3.7))],
    mirrors: DRAWN.map((who, i) => ({ x: -84 + i * 24, y: -127, paint: b => smallDrawing(b, i) })),
    couch: [{ x: -66, y: 5, paint: pillow }, { x: 74, y: -37, paint: blanket }],
    letters: LETTERS.flat().map(([x, y], i) => ({ x, y, paint: (b, t) => bulb(b, i, t) })),
    board: [{ x: 35, y: -92, paint: bigDrawing }]
  };
  const TWINKLES = ["letters"];                            // these pieces move all the time. All the others are painted once and then reused
  const SPACE = { side: 30, up: 46, low: 26 };             // no piece is bigger than this, from its own middle
  const idOf = name => name === "floorAlone" ? "floor" : name;

  // ---------- 4. painting ----------

  const grew = { id: null, at: 0 };                        // what got Loved just now
  function popUp(id) { Object.assign(grew, { id, at: clock }); }

  // From 0 to 1, with a little hop at the end: it gets a bit too big first.
  function hop(part) {
    if (part <= 0) return 0;
    const back = Math.min(1, part) - 1;
    return 1 + 2.7 * back ** 3 + 1.7 * back ** 2;
  }

  // Paints the new pieces of a thing. 0, 0 is the middle of its feet.
  // big: how big all of them are, from 0 to 1. Leave it out: then it is what you have, and right after you paid they pop up one by one.
  function paint(ctx, name, sharp, t, big) {
    const list = PIECES[name], id = idOf(name);
    if (!list || big === undefined && Grown.levelOf(id) < 2) return;
    const age = big === undefined && grew.id === id ? clock - grew.at : 99, isNew = age < TIMES.sparkle;
    if (isNew) shineBehind(ctx, list, age);
    if (big < 1) for (const piece of list) paintPiece(ctx, piece, t, big);
    else if (age < TIMES.all + TIMES.pop && !calmMotion) list.forEach((piece, i) => paintPiece(ctx, piece, t, hop((age - i / list.length * TIMES.all) / TIMES.pop)));
    else if (TWINKLES.includes(name)) for (const piece of list) paintPiece(ctx, piece, t, 1);
    else stamp(ctx, stampOf("loved " + name, allPieces(list), 0, "color", sharp));
    if (isNew && !calmMotion) sparkles(ctx, list, age);
  }

  // All pieces as one still picture, the same kind as the things in home.js.
  function allPieces(list) {
    const xs = list.map(one => one.x), ys = list.map(one => one.y);
    return { left: Math.min(...xs) - SPACE.side, right: Math.max(...xs) + SPACE.side, top: Math.min(...ys) - SPACE.up, bottom: Math.max(...ys) + SPACE.low,
             parts: [b => { for (const piece of list) paintPiece(b, piece, 0, 1); }] };
  }

  function paintPiece(b, { x, y, paint }, t, big) {
    if (big <= 0) return;
    b.save();
    b.translate(x, y);
    b.scale(big, big);
    paint(b, t);
    b.restore();
  }

  // At most four of them are enough to show where the new pieces are.
  const someOf = list => list.filter((_, i) => i % Math.ceil(list.length / 4) === 0);

  function shineBehind(ctx, list, age) {
    for (const { x, y } of someOf(list)) glow(ctx, x, y, 44, "255, 226, 130", 0.9 * (1 - age / TIMES.sparkle));
  }

  // Little stars fly out all around the new pieces, and never over them.
  const STARS = 12;
  function sparkles(ctx, list, age) {
    const go = age / TIMES.sparkle, far = (1 - (1 - go) ** 3) * 26, xs = list.map(one => one.x), ys = list.map(one => one.y);
    const [left, right, top, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    ctx.beginPath();
    for (let i = 0; i < STARS; i++) {
      const turn = i * TAU / STARS, big = (i % 2 ? 6 : 8.5) * Math.sin(go * Math.PI);
      if (big > 2) star(ctx, (left + right) / 2 + Math.cos(turn) * ((right - left) / 2 + 18 + far), (top + low) / 2 + Math.sin(turn) * ((low - top) / 2 + 18 + far), 4, big, big * 0.32, 0);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#ffe27a";
    ctx.fill();
  }

  // On the tile that calls you the pieces come and go, and when they come the picture hops.
  // pieces: how big they are now, from 0 to 1. up: how high the picture is. With less motion the pieces just stay.
  function comeAndGo(t) {
    if (calmMotion) return { pieces: 1, up: 0 };
    const now = t % (TILE.there + TILE.away);
    return { pieces: now < TILE.there ? hop(now / 0.3) : Math.max(0, 1 - (now - TILE.there) / TILE.quick), up: now < TILE.hop ? Math.sin(now / TILE.hop * Math.PI) * TILE.high : 0 };
  }

  Object.assign(Grown, { paint, popUp, comeAndGo });

  // ---------- 5. the news in My room ----------

  // It comes last of all the big news, so it waits until all files are there. A big day waits? Then that comes first, and this news waits for the next visit.
  addEventListener("DOMContentLoaded", () => {
    ROOM_NEWS.push({
      id: "loved", big: true, ready: () => Boolean(nextToLove()) && !bigDayCalls(), words: "something new!", picture: flowersOnButton,
      hello: "Our things can grow. Pick something you love.", toast: "New in My room: our things can grow!"
    });
    if (typeof scene !== "undefined" && scene === "title") showHomeButton();      // the first screen was there before this news. Now its button knows it, too (as in lights.js)
  });

  // The small picture on the button "My room" of the first screen: a pot with flowers.
  function flowersOnButton(brush, wide, tall) {
    brush.translate(wide / 2, tall * 0.95);
    brush.scale(tall / 48, tall / 48);
    brush.lineJoin = brush.lineCap = "round";
    geraniums(brush);
  }
})();
