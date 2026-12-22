// ============================================================
//  LAMP 2: POP-UP EN LA VILLITA
//  The first class on her own street. In the gray room she
//  copied a screen. Here, people copy YOU.
//
//  The level itself is in story/1-villita.js and stays as it is.
//  This file only adds to it: Doña Meche and her tamale cart, a
//  street that jumps when you jump, a few mats on the sidewalk,
//  and a poster on a pole.
//
//  In this file:  1. numbers to change   2. the pages
//                 3. the pictures on the pages   4. a friend tells a friend
//                 5. Doña Meche's cart   6. they copy you
//                 7. a mat for whoever walks by   8. the poster
// ============================================================

(function () {
  const kit = Art.kit;
  const { box, circle, oval, polygon, roundBox, line, inked, toy, glow, mix, TAU } = kit;

  // ==========================================================
  //  1. NUMBERS TO CHANGE
  // ==========================================================

  const INK = "#2b1b2e", CREAM = "#fff4e1";

  const MECHE = {
    x: 368, size: 0.75,                        // where her cart stands, and how big it is
    wakes: 0.7,                                // she is the first one on the block who wakes up. You see her gray for so many seconds
    sleeps: 54, dances: 66,                    // how far from her cart she leans, and how far she dances
    stop: 735, speed: 640, start: 3600,        // you run by? She runs, too, with her cart, up to here. You run 430, and she is faster
    pushes: 95,                                // how far behind the middle of her cart she walks
    party: -176, comes: 1.15,                  // at the end she rolls to class: so far from the bell, in so many seconds
    tall: 0.84,                                // how big she is
    talkAbout: 620,                            // Xochi tells you who she is while you are this close
    waves: 1.3,                                // how long she waves at you, in seconds
    fast: 1.5                                  // she thinks every song is too slow, so she dances faster
  };
  const COPY = {
    reach: 480,                                // who is this close copies you
    speed: 1100,                               // how fast it runs down the street, in steps each second
    high: 46,                                  // how high they jump
    long: 0.5                                  // how long one jump takes, in seconds
  };
  const POSTER = { fromBell: 128, up: 140, crooked: -0.13, near: 330, flies: 0.6 };      // come near the pole, and it flies out of her hand. She tapes every poster up a little crooked
  const MATS = { opens: 0.55, size: 1.15 };                       // seconds until a mat is rolled out, and how big it is
  const WORDS = { read: 3, wait: 1.8 };                            // seconds a line of this chapter stays, and seconds before the next one
  const NAMES = { first: 1.7, each: 1.15, all: 1.6 };              // seconds: when the waving starts, one wave, and then all three
  const SPARK = { leaves: 1.1, flies: 1.3, move: 2.4, later: 0.12 };       // seconds: when the spark leaves her pocket, how long it flies, how long one move takes, and how much later the next person does it
  const WHISPER = { run: 0.8, tell: 1.1 };                         // seconds: running to the next stoop, and whispering there


  // ==========================================================
  //  2. THE PAGES
  // ==========================================================

  // Xochi sleeps in Margarita's pocket until page 4, as small as a seed. So she is not in the air on the pages before it.
  const ASLEEP = { crowd: 0, xochi: false };
  const PAGES = [
    { words: HER.herBlocks, hush: 0.45, draw: drawHerBlock, look: { x: -30, wide: 240 }, ...ASLEEP },
    { ...BOOK.villita.pages[1], xochi: false },
    { words: "Then, in 2022, three people rolled out a few yoga mats in Little Village: Margarita, Vanessa and Vero.", hush: 0.3, draw: drawNames, look: { x: 4, wide: 250 }, ...ASLEEP },
    { words: "That was the start of the Latina Sweat Project: LSP. And I felt a spark!", draw: drawSpark, look: { x: 30, wide: 296 }, ...ASLEEP, button: "Help Xochi grow" }
  ];
  const AFTER = [
    { words: "How do people find us? A friend tells a friend.", light: 0.6, crowd: 0, draw: drawFriendTellsFriend, look: { x: 28, wide: 276 }, button: "Next" }
  ];

  addChapter({
    id: "villita", name: "Pop-Up en La Villita", year: "2022", picture: drawSmallPicture,
    steps: [["pages", PAGES], ["level", "villita"], ["pages", AFTER], ["won", "villita"]],
    things: { villita: [["villitaCart", MECHE.x], ["villitaPoster", -1], ["villitaMats", 130], ["villitaCopy", 120]] },
    dress: getTheStreetReady,
    moments: {
      cart: "That's Doña Meche. Best tamales on 26th Street, she says.",
      cloud: "See that gray cloud? That's the Hush.",
      firstCopy: "At the gray place, she copied. Here, they copy you!"
    }
  });


  // ==========================================================
  //  3. THE PICTURES ON THE PAGES
  // ==========================================================

  // Page 1: her own block. Three doors, and a gray neighbor at each one, alone. The page after the bell shows the same doors again.
  // She has one mat too many. The top one always falls.   age: how many seconds this page is open.
  function drawHerBlock(brush, wide, tall, t, age) {
    const x = wide * 0.39, floor = tall - 24, stoops = [0.14, 0.62, 0.88];
    stoops.forEach((part, i) => drawStoop(brush, wide * part, floor, DOORS[i], 0));
    stoops.forEach((part, i) => People.draw(brush, FRIENDS[i], i === 1 ? "sit" : "stand", wide * part + 10, floor - 12, t + i, { size: 0.86, awake: 0, flip: i === 2 }));
    drawMargarita(brush, age < 1.4 || age > 3 ? "holdBoth" : "talk", x, floor + 5, 0.9, t);
    for (const [i, up] of [27, 37].entries()) rolledMat(brush, x + 12, floor + 5 - up, MAT_COLORS[i], 0.04);
    const fall = Math.max(0, age - 1.4), bounce = Math.abs(Math.cos(fall * 5)) * Math.exp(-fall * 2.4);
    rolledMat(brush, x + 13 + Math.min(40, fall * 60), floor - 1 - bounce * 41, MAT_COLORS[2], fall > 0 ? Math.min(fall * 6, TAU / 2) : 0.04);
    drawPocket(brush, x, floor + 5, 0.9, t);
  }

  // Something small and warm in her pocket. We know who that is.
  function drawPocket(brush, x, y, size, t) { glow(brush, x - 11 * size, y - 31 * size, (15 + Math.sin(t * 1.6) * 1.5) * size, "255, 214, 90", 0.75); }

  // In this chapter you are Margarita, so on the pages she is "you".
  function drawMargarita(brush, pose, x, y, size, t, more = {}) {
    drawPerson(brush, "margarita", pose, x, y, t, { size, ...more }) || drawPerson(brush, "you", pose, x, y, t, { size, ...more });
  }
  const NEIGHBORHOOD = [61, 62, 63, 64, 65, 66, 67].map(number => People.make(5300 + number, "street"));
  const MAT_COLORS = ["#17b890", "#e4572e", "#f2b134"];

  // A mat that rolls out on the floor. part: 0 is a roll, 1 is flat.   side: 1 rolls to the right, -1 to the left.
  function rollOut(brush, x, y, size, part, color, side = 1) {
    if (part <= 0) return;
    const soft = 1 - (1 - part) * (1 - part), top = -34 + 66 * soft, low = -42 + 82 * soft, thick = 9 - 6.4 * soft;
    brush.save();
    brush.translate(x, y);
    brush.scale(size * side, size);
    brush.lineCap = brush.lineJoin = "round";
    inked(brush, () => polygon(brush, [-34, -4, top, -4, low, 4, -42, 4]), color, 2.2, INK);
    if (soft > 0.25) line(brush, -31, -2, top - 3, -2, 1.4, "rgba(255, 255, 255, 0.4)");
    line(brush, top, -4 - thick, low, 4 - thick, thick * 2 + 3.4, INK);          // the end that is still rolled up
    line(brush, top, -4 - thick, low, 4 - thick, thick * 2, mix(color, "#ffffff", 0.3));
    brush.restore();
  }

  // One rolled up yoga mat, seen from the side, with the little spiral at its end.
  function rolledMat(brush, x, y, color, turn, long = 38) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    inked(brush, () => roundBox(brush, -long / 2, -5.5, long, 11, 5.5), color, 2.2, INK);
    inked(brush, () => circle(brush, long / 2 - 5, 0, 5.5), mix(color, "#ffffff", 0.4), 2, INK);
    brush.beginPath();
    brush.arc(long / 2 - 5, 0, 2.2, 0, 4.6);                                 // rolled up, like a snail
    brush.lineWidth = 1.4;
    brush.stroke();
    brush.restore();
  }

  // Page 3: three people roll out three mats. Then they wave, one after another, and all together. The waving starts again and again,
  // so whoever is reading will hear each name while somebody waves.
  const FOUNDER_SPOTS = [["Margarita", 0, 6, 0.9], ["Vanessa", -84, 0, 0.76], ["Vero", 84, 0, 0.76]];
  function drawNames(brush, wide, tall, t, age) {
    const middle = wide / 2, floor = tall - 24;
    [-140, -42, 42, 140].forEach((dx, i) => People.draw(brush, NEIGHBORHOOD[i + 2], i % 2 ? "sit" : "breathe", middle + dx, floor - 5, t + i, { size: 0.86, awake: Math.max(0, Math.min(1, age - 1.4 - i * 0.2)), flip: dx > 0 }));
    const round = NAMES.each * 3 + NAMES.all, since = age - NAMES.first, now = since < 0 ? -1 : (since % round) / NAMES.each;
    FOUNDER_SPOTS.forEach(([, dx, down], i) => rollOut(brush, middle + dx + 3, floor + down, 0.92, Math.min(1, (age - 0.35 - i * 0.2) / 0.6), MAT_COLORS[i]));
    FOUNDER_SPOTS.map((one, i) => [...one, i]).reverse().forEach(([name, dx, down, size, i]) => {
      const waves = now >= 3 || Math.floor(now) === i, bends = age > 0.2 + i * 0.2 && age < 0.95 + i * 0.2, pose = waves ? "wave" : bends ? "foldDown" : "stand";
      drawFounderHere(brush, name, pose, middle + dx, floor + down, size, t + i);
      if (waves) nameOver(brush, name, middle + dx, floor + down - size * 100 - 8);
    });
    drawPocket(brush, middle, floor + 6, 0.9, t);
  }

  function drawFounderHere(brush, name, pose, x, y, size, t, more = {}) {
    if (name === "Margarita") drawMargarita(brush, pose, x, y, size, t, more);
    else drawPerson(brush, name.toLowerCase(), pose, x, y, t, { size, ...more });
  }

  // Page 4: everybody reaches up together, and something wakes up in Margarita's pocket. It flies out, and it is Xochi.
  // Her light falls on a mat with nobody on it. That one is for whoever comes next.
  const CLASS = [[-152, 0], [-92, "Vanessa"], [-32, "Margarita"], [28, "Vero"], [88, 1]], NEW_MAT = 150;
  function drawSpark(brush, wide, tall, t, age) {
    const middle = wide / 2, floor = tall - 24, fly = Math.max(0, Math.min(1, (age - SPARK.leaves) / SPARK.flies)), awake = Math.max(0, age - SPARK.leaves - SPARK.flies);
    const from = { x: middle - 42, y: floor - 24 }, to = { x: middle + NEW_MAT - 20, y: floor - 50 }, soft = fly * fly * (3 - 2 * fly);
    const at = { x: from.x + (to.x - from.x) * soft + Math.sin(soft * TAU) * 16, y: from.y + (to.y - from.y) * soft - Math.sin(soft * Math.PI) * 58 }, grown = Math.min(1, awake * 3);
    glow(brush, at.x, at.y - 26 * grown, 20 + fly * 14 + grown * 130, "255, 214, 110", 0.55 + fly * 0.35);
    if (grown) glow(brush, middle + NEW_MAT, floor, 70 * grown, "255, 244, 200", 0.8);
    CLASS.forEach(([dx], i) => rollOut(brush, middle + dx + 3, floor + 3, 0.64, 1, CLASS_COLORS[i]));
    rollOut(brush, middle + NEW_MAT, floor + 3, 0.64, Math.min(1, awake * 1.6), CLASS_COLORS[5]);
    CLASS.forEach(([dx, who], i) => {
      const beat = (age - 0.3 - Math.abs(dx + 32) / 60 * SPARK.later) / SPARK.move, up = beat > 0 && Math.floor(beat) % 2 === 0, blend = beat < 0 ? 1 : Math.min(1, beat % 1 * 4);
      const pose = up ? "reachUp" : "stand", how = { from: up ? "stand" : "reachUp", blend }, x = middle + dx, y = floor + 1;
      if (typeof who === "string") drawFounderHere(brush, who, pose, x, y, who === "Margarita" ? 0.84 : 0.76, t + i, how);
      else drawPerson(brush, NEIGHBORHOOD[who * 3 + 1], pose, x, y, t + i, { size: 0.76, ...how });
    });
    if (!fly) drawPocket(brush, middle - 32, floor + 1, 0.84, t);
    if (fly > 0 && !grown) star(brush, at.x, at.y, 13 + Math.sin(t * 18) * 3, t * 2);
    if (grown) drawPerson(brush, "xochi", awake < 1.6 ? "cheer" : "stand", to.x, at.y + (calmMotion ? 0 : Math.sin(t * 2) * 3), t, { size: 0.55 * grown * (1 + Math.max(0, 0.5 - awake) * 0.5) });
    if (awake > 0 && awake < 0.9) for (let i = 0; i < 8; i++) star(brush, to.x + Math.cos(i * TAU / 8) * (26 + awake * 60), to.y - 26 + Math.sin(i * TAU / 8) * (22 + awake * 40), 5 * (1 - awake), i);
  }
  const CLASS_COLORS = ["#4c86c6", "#e4572e", "#17b890", "#f2b134", "#d9567a", "#8a63c9"];

  function star(brush, x, y, size, turn) {
    brush.beginPath();
    kit.star(brush, x, y, 4, size, size * 0.36, turn);
    brush.lineWidth = 4;
    brush.lineJoin = "round";
    brush.strokeStyle = "#ffb52e";
    brush.stroke();
    brush.fillStyle = "#fffbe0";
    brush.fill();
  }

  function nameOver(brush, name, x, y) {
    brush.font = 'bold 13px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.lineJoin = "round";
    brush.lineWidth = 5;
    brush.strokeStyle = INK;
    brush.strokeText(name, x, y);
    brush.fillStyle = "#ffd23f";
    brush.fillText(name, x, y);
  }


  // ==========================================================
  //  4. A FRIEND TELLS A FRIEND
  //  One friend runs to the next stoop and whispers. That one
  //  wakes up, runs to the next stoop, and whispers, too.
  // ==========================================================

  const DOORS = ["#2f8f83", "#b5563f", "#4c5f9c"], STOOPS = [0.27, 0.56, 0.87];
  function drawFriendTellsFriend(brush, wide, tall, t, age) {
    const floor = tall - 24, stoops = STOOPS.map(part => wide * part);
    const told = WHISPER.run + WHISPER.tell, start = 0.5;
    const heard = [0, start + told, start + told * 2];                       // when the friend at each stoop has heard it
    stoops.forEach((x, i) => drawStoop(brush, x, floor, DOORS[i], age > heard[i] ? 1 : 0));
    stoops.forEach((x, i) => {
      const after = age - heard[i], next = stoops[i + 1], leaves = i === 0 ? start : heard[i] + 0.25;
      const way = next ? Math.max(0, Math.min(1, (age - leaves) / WHISPER.run)) : 0;
      const whispers = next && way === 1 && age < heard[i + 1] + (i ? 0.25 : 0);
      const here = x + 10 + way * ((next || x) - x - 34), up = way > 0 ? 0 : 9;
      const pose = after < 0 ? "stand" : way > 0 && way < 1 ? "jog" : whispers ? "talk" : age > heard[2] ? (i === 1 ? "clap" : "cheer") : "stand";
      People.draw(brush, FRIENDS[i], pose, here, floor - 3 - up, t + i, { size: 0.86, awake: i === 0 ? 1 : Math.max(0, Math.min(1, after * 3)) });
      if (whispers) drawWhisper(brush, here + 17, floor - 66, t);
    });
    drawPoleAndPoster(brush, wide * 0.71, floor + 6, 0.8, t);
  }
  const FRIENDS = [71, 74, 78].map(number => People.make(5300 + number, "street"));

  // Three small lines that fly from one ear to the other. Nobody hears the words. We only see them.
  function drawWhisper(brush, x, y, t) {
    brush.lineCap = "round";
    brush.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const part = (t * 1.6 + i / 3) % 1;
      brush.strokeStyle = "rgba(255, 244, 225, " + Math.sin(part * Math.PI) + ")";
      brush.beginPath();
      brush.arc(x + part * 13, y, 3 + part * 4, -0.8, 0.8);
      brush.stroke();
    }
  }

  // A front door with three steps. The light goes on when somebody there has heard about class.
  function drawStoop(brush, x, floor, color, lit) {
    inked(brush, () => brush.rect(x - 19, floor - 88, 38, 80), "#8d4f40", 2.4, INK);
    inked(brush, () => brush.rect(x - 14, floor - 82, 28, 74), lit ? color : mix(color, "#8d8a9c", 0.75), 2.2, INK);
    inked(brush, () => roundBox(brush, x - 9, floor - 77, 18, 22, 2), lit ? "#ffe08a" : "#5b586c", 2, INK);
    if (lit) glow(brush, x, floor - 66, 34, "255, 226, 140", 0.8);
    for (let i = 0; i < 3; i++) inked(brush, () => brush.rect(x - 20 - i * 5, floor - 12 + i * 4, 40 + i * 10, 5), "#cfc3b4", 1.8, INK);
  }


  // ==========================================================
  //  5. DOÑA MECHE'S CART
  // ==========================================================

  // neighbors.js paints the cart: it is the same one in every chapter. Here it is painted only once for each
  // picture we need: gray, shut, half open and open. Then the pictures are only copied.
  const LID = { gray: 0, shut: 0, half: 0.4, open: 1 }, FRAME = { left: 78, up: 156, wide: 172, tall: 164 };
  const cartPictures = {};

  function cartPicture(name) {
    if (cartPictures[name]) return cartPictures[name];
    const picture = document.createElement("canvas"), pen = picture.getContext("2d"), sharp = 2.5;
    picture.width = FRAME.wide * sharp;
    picture.height = FRAME.tall * sharp;
    pen.scale(sharp, sharp);
    drawCart(pen, FRAME.left, FRAME.up, 0, { size: MECHE.size, lid: LID[name], steam: 0 });
    if (name === "gray") {
      pen.globalCompositeOperation = "source-atop";                          // only on top of the cart, not around it
      box(pen, 0, 0, FRAME.wide, FRAME.tall, "rgba(141, 138, 156, 0.8)");
    }
    return cartPictures[name] = picture;
  }

  function copyCart(ctx, name, x, y, strength) {
    if (strength <= 0) return;
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.drawImage(cartPicture(name), x - FRAME.left, y - FRAME.up, FRAME.wide, FRAME.tall);
    ctx.restore();
  }

  GADGETS.villitaCart = {
    layer: "back",

    // g.awake: 0 is gray and still, 1 is wide awake.   g.hop: how high she is right now. The lid of the pot hops, too.
    // g.side: she stands on this side of her cart. 1 is right, -1 is left, where the handle is.   g.rolls: she is pushing.
    update(world, g, h, dt) {
      g.awake = g.awake || 0;
      if (!g.met && world.time > MECHE.wakes && Math.abs(h.x - g.x - MECHE.sleeps) < wakeReach(g.x + MECHE.sleeps, h)) wakeMeche(world, g);
      if (g.met) g.awake = Math.min(1, g.awake + dt * 2.6);
      g.puff = Math.max(0, (g.puff || 0) - dt * 0.7);
      if (world.won) rollToClass(world, g); else if (g.met) rollAlong(g, h, dt);
      const goal = g.rolls || g.x === MECHE.stop ? -1 : 1;
      g.side = g.side === undefined ? 1 : g.side + Math.sign(goal - g.side) * Math.min(Math.abs(goal - g.side), dt * 12);
      g.hop = g.met && !g.rolls ? jumpNow(world, g.x + g.side * MECHE.dances) : 0;
      // In Quick play Xochi says hello first. And nobody is told about somebody who is far behind them.
      const hello = Story.isOn() ? 0 : 1, close = Math.abs(h.x - g.x) < MECHE.talkAbout;
      if (g.met && !g.told && close && world.time > hello && xochiIsFree(world, 1.8)) { g.told = true; sayNow("cart"); }
    },

    draw(ctx, g, t) {
      const { x, awake = 0, side = 1 } = g, y = groundAt(world, x) ?? g.y, since = g.met ? g.clock - g.metAt : 0;
      const lid = g.hop > 22 || g.puff > 0.55 ? "open" : g.hop > 5 || g.puff > 0.25 ? "half" : "shut", behind = Math.abs(side) < 0.9;
      if (awake > 0) glow(ctx, x + 20, y - 70, 120, "255, 222, 140", awake * 0.5);
      if (g.rolls && side === -1) return pushAlong(ctx, g, x, y, awake, t);
      const at = x + (side > 0 ? MECHE.sleeps + Math.min(1, since * 2) * (MECHE.dances - MECHE.sleeps) : MECHE.dances + 8) * side;
      const meche = () => drawPerson(ctx, "meche", behind ? "jog" : poseOfMeche(g, since, x), at, y - g.hop, t * MECHE.fast, { size: MECHE.tall, awake, flip: behind ? g.rolls : hero.x < at });
      if (behind) meche();                                                   // she runs around her cart, on the far side
      copyCart(ctx, "gray", x, y, 1);
      copyCart(ctx, lid, x, y, awake);
      drawSteam(ctx, x - 11, y - 84, awake, g, t);
      if (!behind) meche();
    }
  };

  // She thinks every song is too slow, and so is everybody else. You run by? Then she runs, too, and she is faster.
  function rollAlong(g, h, dt) {
    if (!g.rolls && g.x === MECHE.x && h.x > g.x - 60 && h.vx > 60) { g.rolls = true; g.speed = 0; Sound.play("cartBell"); }
    if (!g.rolls || g.side > -1) return;
    const left = MECHE.stop - g.x;
    g.speed = Math.min(g.speed + MECHE.start * dt, MECHE.speed, 40 + left * 7);
    g.x = Math.min(MECHE.stop, g.x + g.speed * dt);
    if (g.x === MECHE.stop) { g.rolls = false; g.puff = 1; g.metAt = g.clock; Sound.play("lid"); }       // and she waves again
  }

  // The bell rings, and who comes rolling down the street? Class is for her, too.
  function rollToClass(world, g) {
    const goal = world.bell.x + MECHE.party;
    if (!g.party) { g.party = { from: Math.min(goal - 120, hero.x - view.w * 0.55), at: world.wonFor }; g.side = -1; g.rolls = true; Sound.play("cartBell"); }
    const part = Math.min(1, (world.wonFor - g.party.at) / MECHE.comes);
    if (!g.rolls) return;
    g.x = g.party.from + (goal - g.party.from) * (1 - (1 - part) * (1 - part));
    g.met = g.told = true;                                                   // everybody is awake now, and nobody has to be introduced any more
    g.metAt = g.metAt ?? g.clock;
    g.awake = 1;
    if (part === 1) { g.rolls = false; g.puff = 1; }
  }

  function poseOfMeche(g, since, x) {
    if (!g.met) return "lean";
    if (world.won || g.hop > 2) return "cheer";
    if (since < MECHE.waves) return "wave";
    return world.breath && Math.abs(hero.x - x) < 600 ? "breatheStand" : "dance";
  }

  function wakeMeche(world, g) {
    g.met = true;
    g.metAt = g.clock;
    g.puff = 1;
    Sound.play("join");
    Sound.play("steam");
    burst(world, g.x + 10, g.y - 90, 12, ["#ffe27a", "#ffffff", "#ffb347"]);
  }

  // Both hands on the handle, wheels turning, and the lid is dancing.
  function pushAlong(ctx, g, x, y, awake, t) {
    const rattle = calmMotion ? 0.15 : 0.2 + Math.abs(Math.sin(t * 13)) * 0.3, tilt = ((groundAt(world, x + 34) ?? y) - (groundAt(world, x - 34) ?? y)) / 68;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan(tilt));
    drawPerson(ctx, "meche", "pushCart", -MECHE.pushes, 0, t * MECHE.fast, { size: MECHE.tall, awake, cart: { size: MECHE.size, lid: rattle, steam: 0 } });
    ctx.restore();
    drawSteam(ctx, x - 11, y - 84, awake, g, t);
  }

  // Asleep there is one thin thread of steam. Awake there are fat, happy clouds.
  function drawSteam(ctx, x, y, awake, g, t) {
    ctx.fillStyle = "#fffdf4";
    for (let i = 0; i < 6; i++) {
      const part = (t * 0.32 + i / 6) % 1, big = 4 + part * (7 + awake * 9 + g.puff * 14);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, part * 6) * (1 - part) * (0.22 + awake * 0.5);
      ctx.beginPath();
      circle(ctx, x + Math.sin(part * 6 + i * 2) * 7 * (0.4 + awake), y - part * (46 + awake * 30), big);
      ctx.fill();
      ctx.restore();
    }
  }

  // Everybody else on the block sleeps until Doña Meche is up. Then the first group may wake.
  function getTheStreetReady(world) {
    if (Story.isOn()) onHero.push(drawMatsUnderHerArm);
    const cart = world.gadgets.find(g => g.kind === "villitaCart"), first = world.gadgets.find(g => g.kind === "crowd");
    if (cart && first) first.waitsFor = cart;
    const poster = world.gadgets.find(g => g.kind === "villitaPoster");
    if (poster) poster.x = world.bell.x + POSTER.fromBell;                   // on the other side of the bell, where you look when it rings
    world.gadgets.sort((a, b) => (b === cart) - (a === cart));               // she is painted first, so everybody else stands in front of her
  }


  // ==========================================================
  //  6. THEY COPY YOU
  //  crowd.js lets people cheer when you jump and dance when you
  //  spin. Here they really do it with you: your jump runs down
  //  the sidewalk like a wave, and everybody it reaches jumps, too.
  // ==========================================================

  // How high is somebody at this place right now? 0 is standing on the floor.
  function jumpNow(world, x) {
    let high = 0;
    for (const jump of world.jumps || []) {
      const far = Math.abs(x - jump.x), part = (world.time - jump.at - far / COPY.speed) / COPY.long;
      if (far < COPY.reach && part > 0 && part < 1) high = Math.max(high, Math.sin(part * Math.PI) * COPY.high);
    }
    return calmMotion ? high * 0.4 : high;
  }

  GADGETS.villitaCopy = {
    layer: "front",

    update(world, g, h, dt) {
      g.x = h.x;                                                             // it goes with you: the game only paints what is near
      if (!g.began) { g.began = true; world.jumps = []; buddy.keep = ""; if (Story.isOn()) getFirstLinesReady(g); }
      const jumps = !h.onGround && h.vy < -300;
      if (jumps && !g.inTheAir) world.jumps = [...world.jumps.slice(-3), { x: h.x, y: h.y, at: world.time }];
      g.inTheAir = !h.onGround;
      const turning = h.spinning && h.onGround;
      if (turning && !g.turning) g.turnedAt = world.time;
      g.turning = turning;
      for (const group of world.gadgets) if (group.kind === "crowd") copyYou(world, g, group, h);
      keepReading(world, dt);
      if (g.behind) sayFirstLines(world, g, h);
      if (world.time - (g.copiedAt ?? -9) < 1.2 && !g.told && Story.isOn() && xochiIsFree(world, WORDS.wait)) { g.told = true; sayNow("firstCopy"); }
    },

    draw(ctx) { drawRipples(ctx, world); }
  };

  function copyYou(world, g, group, h) {
    for (const one of group.folks) {
      one.low = one.low ?? one.up;
      if (one.awake < 1) continue;
      const x = group.x + one.dx, since = world.time - (g.turnedAt ?? -9) - Math.abs(x - h.x) / COPY.speed;
      const high = jumpNow(world, x);
      if (one.up > one.low && high === 0) Sound.play("tick");             // tap, tap, tap: the feet land one after another
      one.up = one.low + high;
      if (high > 1) g.copiedAt = world.time;
      one.flip = since > 0 && since < 0.48 ? Math.floor(since / 0.12) % 2 === 0 : h.x < x;        // they turn when you turn. Then they look at you
    }
  }

  // Two small lines of light that run away from your feet. Where they go, people jump.
  function drawRipples(ctx, world) {
    if (calmMotion) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#fff3b0";
    for (const jump of world.jumps || []) {
      const far = (world.time - jump.at) * COPY.speed, strength = 1 - far / COPY.reach;
      if (strength <= 0 || far < 20) continue;
      ctx.globalAlpha = strength * 0.8;
      ctx.lineWidth = 2 + strength * 4;
      for (const side of [-1, 1]) {
        const x = jump.x + side * far, y = groundAt(world, x);
        if (y === null) continue;
        ctx.beginPath();
        ctx.arc(x - side * 26, y - 6, 28, side > 0 ? -0.75 : Math.PI - 0.1, side > 0 ? 0.1 : Math.PI + 0.75);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // A few mats come along under her arm. Nothing to choose yet.
  function drawMatsUnderHerArm(brush, h, at) {
    if (h.spinning || h.drilling || h.hurt) return;
    brush.translate(h.x - h.dir * 2, at.hand.y + 3 + Math.abs(Math.sin((h.run || 0) * 0.5)) * 2);
    brush.scale(h.dir * 0.66, 0.66);
    brush.rotate(-0.16);
    rolledMat(brush, -2, 5, MAT_COLORS[0], 0, 46);
    rolledMat(brush, 2, -5, MAT_COLORS[1], 0, 46);
  }


  // ==========================================================
  //  7. A MAT FOR WHOEVER WALKS BY
  //  When a group wakes up, a mat rolls out in front of them, and
  //  nobody is on it. No list, no sign-up sheet. It could be yours.
  // ==========================================================

  GADGETS.villitaMats = {
    layer: "front",                                                          // on top of the sidewalk. The feet are behind it

    update(world, g, h, dt) {
      g.x = h.x;                                                             // it goes with you: the game only paints what is near
      g.spots = g.spots || findMatSpots(world);
      for (const spot of g.spots) {
        if (!spot.side && spot.group.folks.some(one => one.awake === 1)) {
          spot.side = h.x > spot.x ? -1 : 1;                                 // it rolls away from you
          if (Math.abs(h.x - spot.x) < 600) Sound.play("mat");
        }
        if (spot.side) spot.part = Math.min(1, spot.part + dt / MATS.opens);
      }
    },

    draw(ctx, g) {
      for (const spot of g.spots || []) {
        if (!spot.part || !onScreen(spot.x, 80)) continue;
        ctx.save();
        ctx.translate(spot.x, spot.y);
        ctx.rotate(spot.tilt);
        rollOut(ctx, 0, 6, MATS.size, spot.part, spot.color, spot.side);
        ctx.restore();
      }
    }
  };

  // Only the big groups get one: it was just a few mats, back then.
  function findMatSpots(world) {
    return world.gadgets.filter(g => g.kind === "crowd" && g.folks.length > 2).map((group, i) => {
      const y = groundAt(world, group.x) ?? group.y, left = groundAt(world, group.x - 40) ?? y, right = groundAt(world, group.x + 40) ?? y;
      return { group, x: group.x, y, tilt: Math.atan((right - left) / 80), color: MAT_COLORS[i % MAT_COLORS.length], part: 0, side: 0 };
    });
  }


  // ---------- Xochi's words ----------

  // Is there a quiet moment? atLeast: how long the line before was there, in seconds.
  function xochiIsFree(world, atLeast) {
    return world.time > 0.3 && !world.breath && !buddy.keep && !buddy.waiting.length && (!buddy.words || buddy.shown > atLeast);
  }

  // A line of this chapter stays for a while, so it can be read. New lines wait that long.
  function sayNow(name) {
    bookMoment(name);
    buddy.keep = Story.isOn() ? buddy.waiting[0] || "" : "";
    buddy.keepFor = WORDS.read;
  }
  function keepReading(world, dt) {
    if (!buddy.keep) return;
    if (buddy.words === buddy.keep) {
      if (!world.breath) buddy.keepFor -= dt;                                // while you breathe the words are hidden, so that does not count
      if (buddy.keepFor > 0 && buddy.left > 0.3) buddy.shown = Math.min(buddy.shown, 1.7);
      else buddy.keep = "";
    } else if (buddy.waiting[0] !== buddy.keep) buddy.keep = "";
  }

  // Xochi said hello in the opening already. So here she starts with Doña Meche, and then the gray cloud.
  function getFirstLinesReady(g) {
    buddy.talk = buddy.talk.filter(line => line.at !== "start");
    g.behind = [];                                                           // the lines of the level that stand in line behind these two
  }

  // You can run past any place in a second. So the cloud line has no place: it comes as soon as Doña Meche's line is read.
  // The lines of the level stand in line behind it, and then they come one after another. Nobody is skipped.
  function sayFirstLines(world, g, h) {
    const cart = world.gadgets.find(one => one.kind === "villitaCart");
    g.behind.push(...buddy.waiting.filter(words => words !== buddy.keep));
    buddy.waiting = buddy.waiting.filter(words => words === buddy.keep);
    if (buddy.keep || (!cart.told && h.x < cart.x + MECHE.talkAbout)) return;                    // you are still reading, or Doña Meche comes first
    if (!g.cloud) { g.cloud = true; sayNow("cloud"); return; }
    if (!xochiIsFree(world, WORDS.wait)) return;
    if (g.behind.length) buddy.waiting = [g.behind.shift()];
    else g.behind = null;                                                    // everything is said
  }


  // ==========================================================
  //  8. THE POSTER
  //  One mat, drawn by hand. No words. Taped to a pole, a little
  //  crooked. This is how people heard about the first classes.
  // ==========================================================

  GADGETS.villitaPoster = {
    layer: "back",

    // You come near, and it flies out of your hand and onto the pole.
    update(world, g, h, dt) {
      if (!g.from && h.x > g.x - POSTER.near) g.from = { x: h.x - g.x, y: h.y - 50 - g.y };
      if (!g.from || g.part === 1) return;
      g.part = Math.min(1, (g.part || 0) + dt / POSTER.flies);
      if (g.part === 1) { g.taped = g.clock; Sound.play("tape"); burst(world, g.x, g.y - POSTER.up, 6, ["#ffd23f", "#fff4e1"]); }
    },

    draw(ctx, g, t) {
      const part = calmMotion ? Math.round(g.part || 0) : g.part || 0, soft = 1 - (1 - part) * (1 - part);
      drawPole(ctx, g.x, g.y, 1);
      if (!part) return;
      const x = g.from.x * (1 - soft), y = g.from.y * (1 - soft) - POSTER.up * soft - Math.sin(soft * Math.PI) * 60, since = g.taped === undefined ? 0 : g.clock - g.taped;
      const swing = calmMotion ? 0 : Math.sin(since * 11) * 0.22 * Math.exp(-since * 2.6);
      ctx.save();
      ctx.translate(g.x + x, g.y + y);
      ctx.rotate(POSTER.crooked + swing + (1 - soft) * 5);
      ctx.scale(0.4 + soft * 0.6, 0.4 + soft * 0.6);
      paintPoster(ctx, part === 1);
      ctx.restore();
    }
  };

  function drawPole(brush, x, floor, size) {
    brush.save();
    brush.translate(x, floor);
    brush.scale(size, size);
    brush.lineCap = "butt";
    line(brush, 0, 2, 0, -210, 13, INK);
    line(brush, 0, 0, 0, -208, 8, "#a87750");
    line(brush, 2, 0, 2, -208, 3, "#8a5d3c");
    brush.restore();
  }

  function drawPoleAndPoster(brush, x, floor, size, t) {
    drawPole(brush, x, floor, size);
    brush.save();
    brush.translate(x, floor - 122 * size);
    brush.scale(size, size);
    brush.rotate(POSTER.crooked + (calmMotion ? 0 : Math.sin(t * 1.7) * 0.02));
    paintPoster(brush);
    brush.restore();
  }

  // 0, 0 is the middle of the paper.
  function paintPoster(brush, taped = true) {
    inked(brush, () => polygon(brush, [-24, -30, 24, -31, 25, 27, 17, 32, -24, 31]), CREAM, 2.6, INK);
    inked(brush, () => polygon(brush, [25, 27, 17, 32, 16, 25]), "#e3d3b4", 1.8, INK);                   // one corner curls up
    brush.lineCap = brush.lineJoin = "round";
    crayon(brush, [[-19, 17], [-10, 3], [13, 2], [7, 17], [-19, 17]], "#17876f", 2.6, "#5ec9a8");        // the mat, seen from a little above
    crayon(brush, [[7, 17], [12, 4], [15, 0], [20, 2], [19, 6], [15, 17], [7, 17]], "#17876f", 2.6, "#8fe0c4");      // its end is still rolled up
    crayon(brush, [[11, 19], [7, 17], [8, 12], [13, 11], [16, 14], [15, 18], [11, 19], [10, 16], [12, 14]], "#17876f", 2.2, "#c9f2e2");
    for (let i = 0; i < 7; i++) {                                                                         // a sun over it
      const turn = Math.PI * (1.05 + i * 0.15);
      crayon(brush, [[1 + Math.cos(turn) * 9, -9 + Math.sin(turn) * 9], [1 + Math.cos(turn) * 14, -9 + Math.sin(turn) * 14]], "#f2a02c", 2);
    }
    crayon(brush, [[-5, -8], [-3, -13], [1, -15], [5, -13], [7, -8], [-5, -8]], "#f2a02c", 2.4, "#ffd96b");
    if (taped) for (const [tx, ty, turn] of [[-22, -28, -0.7], [22, -28, 0.7]]) {                         // tape
      brush.save();
      brush.translate(tx, ty);
      brush.rotate(turn);
      box(brush, -9, -4, 18, 8, "rgba(255, 210, 63, 0.92)");
      brush.restore();
    }
  }

  // A wobbly line, like a crayon in a hurry.
  function crayon(brush, points, color, wide, inside) {
    brush.beginPath();
    points.forEach(([x, y], i) => i ? brush.lineTo(x + Math.sin(i * 7) * 0.6, y + Math.cos(i * 5) * 0.6) : brush.moveTo(x, y));
    if (inside) { brush.fillStyle = inside; brush.fill(); }
    brush.lineWidth = wide;
    brush.strokeStyle = color;
    brush.stroke();
  }


  // The small still picture for the string of lamps.
  function drawSmallPicture(brush, wide, tall) {
    const size = tall / 200;
    brush.save();
    brush.fillStyle = "#fbe0b0";
    brush.fillRect(0, 0, wide, tall);
    brush.translate(wide / 2, tall * 0.86);
    brush.fillStyle = "#d8cdbd";
    brush.fillRect(-wide, 0, wide * 2, tall);
    brush.scale(size, size);
    copyCart(brush, "shut", -26, 4, 1);
    drawSteam(brush, -37, -80, 1, { puff: 0 }, 2);
    drawPerson(brush, "meche", "wave", 46, 6, 0.4, { size: MECHE.tall });
    brush.restore();
  }
})();
