// ============================================================
//  LAMP 15: GALA NIGHT
//  The fanciest night, and the same people. First a page says
//  where we are. Then the news, one more page, and the level
//  you know.
//
//  New in the level: everybody dressed up, you too. Your friends
//  stand along the runway and throw flowers, only for you. And Doña
//  Meche wears a long gown and earrings as big as plates. Jump
//  next to her, and she twirls until they ring!
//
//  Try this: change GOWN, her best color for tonight.
// ============================================================

(function () {
  const kit = Art.kit, toy = HeroKit.toy, { bend, spot, zigzag, dark, light } = HeroKit;

  const GOWN = "#8a1f4f";                   // Doña Meche's best color
  const INK = "#2b1b33", GOLD = "#ffd166", CREAM = "#fff4e1", PINK = "#e63e8c", LEAF = "#3f9f78";

  const PLATES = 31;                        // how big her earrings are. Her face is about 50
  const HER_SIZE = 1.08;                    // she is the queen of this night
  const TWIRL = 1.25;                       // seconds for one twirl
  const TURNS = 2;                          //   and so many times she goes around
  const RING = 1.6;                         // so many seconds her plates ring after it
  const AT_THE_DOOR = 3432, BY_THE_BELL = 80;      // where she waits for you. Later she stands so many steps behind the bell

  const MOST_FLOWERS = 18;                    // so many flowers may lie on the runway
  const FLY_TIME = 0.75;                    // seconds a flower is in the air


  // ==========================================================
  //  1. EVERYBODY IN THEIR BEST
  //  Clothes are painted right on the pages of a paper puppet, so they fit in every pose.
  //  200 is the middle of a page, the floor is at 380. wide: a body can be slim or strong.
  // ==========================================================

  const WIDE = [0.92, 1, 1.16];                                       // the three builds, like in me.js
  const isYellow = color => ["#f2b134", "#ffd23f", GOLD].includes(color);
  const trimFor = color => isYellow(color) ? CREAM : GOLD;           // gold on gold? Nobody would see it

  // A long gown in the color of your own shirt.
  function paintGown(b, color, wide = 1) {
    const x = place => 202 + (place - 202) * wide, trim = trimFor(color);
    for (const [from, to] of [[170, 182], [234, 222]]) { bend(b, [x(from), 214, x(from + 3), 198, x(to), 186], 17, INK); bend(b, [x(from), 214, x(from + 3), 198, x(to), 187], 7, color); }
    toy(b, color, () => {
      b.moveTo(x(158), 210);
      b.quadraticCurveTo(x(180), 226, 202, 213);
      b.quadraticCurveTo(x(224), 226, x(246), 210);
      b.quadraticCurveTo(x(240), 246, x(246), 266);
      b.quadraticCurveTo(x(262), 308, x(292), 349);
      b.quadraticCurveTo(202, 369, x(112), 349);
      b.quadraticCurveTo(x(142), 308, x(158), 266);
      b.quadraticCurveTo(x(164), 246, x(158), 210);
      b.closePath();
    }, () => {
      b.fillStyle = HeroKit.SHADOW;
      b.beginPath(); zigzag(b, [x(228), 200, x(320), 200, x(320), 380, x(262), 380, x(230), 280]); b.fill();
      for (const [from, to] of [[180, 152], [202, 200], [222, 246]]) bend(b, [x(from), 284, x((from + to) / 2 + 2), 320, x(to), 366], 6, light(color, 0.3));
      for (const [sx, sy] of [[176, 236], [204, 234], [228, 240], [160, 306], [188, 322], [214, 304], [240, 326], [146, 334], [222, 338], [266, 336]]) { b.beginPath(); kit.star(b, x(sx), sy, 4, 9, 3.4, 0.2); b.fillStyle = trim; b.fill(); }
      bend(b, [x(104), 343, 202, 363, x(300), 343], 12, trim);
    });
    // a sash with a big bow on the side
    toy(b, trim, () => { b.moveTo(x(156), 256); b.quadraticCurveTo(202, 270, x(248), 256); b.lineTo(x(250), 276); b.quadraticCurveTo(202, 290, x(154), 276); b.closePath(); }, null, 9);
    paintBow(b, x(172), 272, 1.05, trim);
  }

  // A long jacket in the color of your own shirt, a white shirt and a bow tie.
  function paintJacket(b, color, wide = 1, low = 318) {
    const x = place => 202 + (place - 202) * wide, trim = trimFor(color), edge = dark(color, 0.55);
    toy(b, color, () => {
      b.moveTo(x(156), 208);
      b.quadraticCurveTo(x(160), 187, x(184), 184);
      b.lineTo(x(222), 184);
      b.quadraticCurveTo(x(244), 187, x(248), 208);
      b.quadraticCurveTo(x(242), 250, x(254), low);
      b.quadraticCurveTo(x(232), low + 9, x(210), low + 3);
      b.lineTo(x(205), low - 22);
      b.lineTo(x(198), low + 3);
      b.quadraticCurveTo(x(172), low + 9, x(150), low);
      b.quadraticCurveTo(x(164), 250, x(156), 208);
      b.closePath();
    }, () => {
      b.fillStyle = HeroKit.SHADOW;
      b.fillRect(x(232), 180, 60, 160);
      HeroKit.fill(b, "#fffdf4", () => { zigzag(b, [x(182), 178, x(224), 178, x(205), 264]); b.closePath(); });
      for (const [out, side] of [[176, 1], [230, -1]]) HeroKit.fill(b, edge, () => { zigzag(b, [x(out), 178, x(out + side * 12), 178, x(205), 262, x(205), 278, x(out + side * -7), 224, x(out + side * 4), 216, x(out + side * -5), 206]); b.closePath(); });
      bend(b, [x(205), 268, x(205), 290, x(205), low + 8], 5, edge);
      spot(b, x(217), 280, 5, 5, trim);
      bend(b, [x(168), 226, x(169), 246, x(166), 262], 6, HeroKit.SHINE);
      HeroKit.fill(b, trim, () => { zigzag(b, [x(226), 236, x(231), 224, x(236), 233, x(241), 224, x(243), 238]); b.closePath(); });      // a small cloth in the pocket
    });
    paintBow(b, x(203), 199, 0.95, trim);
  }

  function paintBow(b, x, y, size, color) {
    b.save();
    b.translate(x, y);
    b.scale(size, size);
    for (const side of [-1, 1]) toy(b, color, () => { b.moveTo(0, -3); b.quadraticCurveTo(side * 16, -20, side * 27, -14); b.quadraticCurveTo(side * 31, 0, side * 27, 14); b.quadraticCurveTo(side * 16, 19, 0, 4); b.closePath(); }, () => bend(b, [side * 8, 0, side * 14, 0, side * 20, 1], 4, dark(color, 0.35)), 8);
    toy(b, color, () => HeroKit.oval(b, 0, 0, 8, 9), null, 8);
    b.restore();
  }

  // Shiny shoes with a heel and a gold buckle. They lie right on top of the sneakers. x is the middle of the leg.
  function paintShoe(b, x, color) {
    toy(b, color, () => {
      b.moveTo(x - 21, 380);
      b.lineTo(x - 21, 356);
      b.quadraticCurveTo(x - 19, 342, x, 342);
      b.quadraticCurveTo(x + 40, 346, x + 40, 380);
      b.closePath();
    }, () => {
      HeroKit.fill(b, INK, () => { b.moveTo(x - 4, 382); b.quadraticCurveTo(x + 2, 366, x + 16, 382); b.closePath(); });      // the heel stands alone
      bend(b, [x + 14, 355, x + 24, 358, x + 31, 366], 5, "#ffffff");
    });
    toy(b, trimFor(color), () => HeroKit.roundBox(b, x - 13, 344, 19, 13, 5), null, 7);
  }

  // A puppet with new pages for the body and the shoes. one keeps its own pages.
  function dressPuppet(one, color, isGown) {
    const parts = { ...one.parts }, wide = one.look ? WIDE[one.look.build] : 1, shoes = isGown ? trimFor(color) : "#4a3f5c";
    const paintOn = (id, paint) => {
      const { image, left, top } = parts[id], page = blankPage();
      page.brush.drawImage(image, left, top);
      paint(page.brush);
      parts[id] = { ...parts[id], image: page, left: 0, top: 0 };
    };
    paintOn("body", b => isGown ? paintGown(b, color, wide) : paintJacket(b, color, wide, one.rolls ? 306 : 318));
    if (!one.rolls) {
      const blade = one.look ? one.look.legs : "";
      if (blade !== "bladeRight") paintOn("legFront", b => paintShoe(b, parts.legFront.x, shoes));
      if (blade !== "bladeLeft") paintOn("legBack", b => paintShoe(b, parts.legBack.x - 2, dark(shoes, 0.25)));
    }
    const cut = Cartoons.cutOut({ ...one, parts, cut: null, gray: null, headSpot: null, words: "gala " + (one.words || one.id) });
    for (const id of ["body", "legFront", "legBack"]) if (parts[id].image !== one.parts[id].image) parts[id].image.width = 0;      // a phone gets the memory back right away
    return cut;
  }

  // You, for this one night. Do you like skirts? Then it is a gown. Else it is a suit. Both have the color of your own shirt.
  const likesGowns = look => look.bottom === "skirt" && look.legs !== "wheels";
  function yourBest(one) {
    const { look } = one;
    if (!look) return one.plan ? founderBest(one) : one.kind === "puppet" ? withBow(one) : one;
    const isGown = likesGowns(look), color = Me.ME.top[look.topColor];
    const inSilk = Me.hero({ ...look, top: isGown ? "tank" : "long", bottom: isGown ? "skirt" : "leggings", bottomColor: 0 }, "story");      // the same pages as always. The next chapter paints your everyday clothes on them again
    return { ...dressPuppet(inSilk, color, isGown), look };
  }

  // Margarita, Vanessa and Vero dressed up, too. Each of them is painted once.
  const founders = {};
  function founderBest(one) {
    return founders[one.id] = founders[one.id] || dressPuppet(one, one.plan.top, true);
  }

  // A hero you drew keeps what you drew, and gets a gold bow under the chin.
  function withBow(one) {
    const { x, y, size } = headSpot(one), { head } = one.parts, page = blankPage(PAGE, PAGE);
    page.brush.drawImage(head.image, head.left, head.top);
    paintBow(page.brush, x, y + 70 * size, 1.25 * size, GOLD);
    return { ...one, parts: { ...one.parts, head: { ...head, image: page, left: 0, top: 0 } }, cut: null, gray: null, headSpot: headSpot(one) };
  }

  // In Quick play your hero stays who they are, and only puts something nice on top. h is the hero in the level (hero.js).
  function wearSomethingNice(h) {
    const one = heroNow(), { look, plan } = one;
    h.isNice = true;
    if (Story.isOn() || one.kind !== "puppet") return;
    if (!look && !plan || one.rolls) h.hat = b => paintBow(b, 0, 72, 1.25, GOLD);
    else h.over = b => look && !likesGowns(look) ? paintJacket(b, Me.ME.top[look.topColor], WIDE[look.build]) : paintGown(b, look ? Me.ME.top[look.topColor] : plan.top, look ? WIDE[look.build] : 1);
  }

  // Your class, in gowns and suits. A friend wears the same thing all night.
  const CLOSET = [["gown", "#14614a"], ["suit", "#22222e"], ["gown", "#1f3a68"], ["suit", "#b3213a"], ["gown", "#c79a3a"], ["suit", "#5b2a6e"]];
  const dressedUp = (look, i) => { const [cut, color] = CLOSET[i % CLOSET.length]; return { ...look, style: "fancy", cut, top: color, bottom: color, shoes: "#2f2a3a", colors: {} }; };


  // ==========================================================
  //  2. DOÑA MECHE AND HER PLATES
  // ==========================================================

  // The earrings of neighbors.js are round and gold. These are real plates, with a painted flower.
  // They hang on her like a hat does: 0, 0 is the middle of her head. One beside each cheek, on a gold hook, and they swing.
  let swing = 0, fly = 0;                   // swing: a little to the left and right.   fly: 0 to 1, how far they fly out when she twirls
  HATS.galaPlates = pen => { for (const side of [1, -1]) drawPlate(pen, side, PLATES * (side > 0 ? 0.94 : 1)); };
  const HER_BEST = { hat: "galaPlates", over: "galaGown" };

  // Her gown covers the apron. It lies over the body like every costume: 0, 0 is between the hips. When she twirls it gets wide like an umbrella.
  COSTUMES.galaGown = pen => {
    const out = 1 + fly * 0.34, up = fly * 12;
    kit.toy(pen, () => {
      pen.moveTo(-44, -104);
      pen.quadraticCurveTo(0, -66, 44, -104);
      pen.bezierCurveTo(58, -64, 50, -30, 58, -10);
      pen.quadraticCurveTo(82 * out, 26 - up, 92 * out, 62 - up);
      pen.quadraticCurveTo(0, 82, -86 * out, 62 - up);
      pen.quadraticCurveTo(-76 * out, 24 - up, -58, -10);
      pen.bezierCurveTo(-54, -36, -58, -66, -44, -104);
      pen.closePath();
    }, GOWN, 10, INK, () => {
      kit.box(pen, 34, -110, 100, 200, "rgba(43, 27, 51, 0.24)");
      for (const x of [-52, -22, 14]) kit.line(pen, x * 0.7, 6, x * out, 70, 5, kit.lighter(GOWN, 0.22));      // the folds
      for (const [x, y] of [[-34, -58], [-6, -44], [22, -60], [-58, 34], [-30, 48], [2, 26], [34, 46], [62, 30]]) { pen.beginPath(); kit.star(pen, x, y, 4, 8, 3, 0); pen.fillStyle = GOLD; pen.fill(); }
      pen.beginPath();
      pen.moveTo(-96 * out, 58 - up);
      pen.quadraticCurveTo(0, 80, 100 * out, 58 - up);
      pen.lineWidth = 11;
      pen.strokeStyle = GOLD;
      pen.stroke();
    });
    kit.inked(pen, () => { pen.moveTo(-61, -20); pen.quadraticCurveTo(0, -4, 60, -20); pen.lineTo(61, -4); pen.quadraticCurveTo(0, 14, -62, -4); pen.closePath(); }, GOLD, 8, INK);      // a gold sash
  };

  // side: 1 is the ear in front, -1 the other one. First the hook, from her ear out to the side. The plate hangs on its end.
  function drawPlate(pen, side, size) {
    const ear = side > 0 ? 50 : -46, middle = size + 9, dot = (x, y, wide, color) => { pen.beginPath(); kit.circle(pen, x, middle + y, wide); pen.fillStyle = color; pen.fill(); };
    for (const [wide, color] of [[14, INK], [6, GOLD]]) {
      pen.beginPath();
      pen.moveTo(ear, 14);
      pen.quadraticCurveTo(ear + side * 12, -16, ear + side * 30, -4);
      pen.lineWidth = wide;
      pen.lineCap = "round";
      pen.strokeStyle = color;
      pen.stroke();
    }
    pen.save();
    pen.translate(ear + side * 30, -2);
    pen.rotate(swing - side * fly * 0.95);
    kit.line(pen, 0, -2, 0, 12, 12, INK);
    kit.line(pen, 0, -2, 0, 12, 5, GOLD);
    dot(0, 0, size + 6, INK);
    dot(0, 0, size, GOLD);
    dot(0, 0, size * 0.76, CREAM);
    for (let i = 0; i < 5; i++) dot(Math.cos(i * 1.257) * size * 0.36, Math.sin(i * 1.257) * size * 0.36, size * 0.24, PINK);
    dot(0, 0, size * 0.2, "#2ec4b6");
    dot(-size * 0.62, -size * 0.62, size * 0.13, "#ffffff");
    pen.restore();
  }

  GADGETS.galaMeche = {
    layer: "back",

    update(world, g, h, dt) {
      if (!g.late && h.x > world.length * 0.8) Object.assign(g, { late: true, x: world.bell.x + BY_THE_BELL, y: groundAt(world, world.bell.x + BY_THE_BELL), seen: false });      // after dinner she goes to the bell
      const near = Math.abs(h.x - g.x) < 330 && Math.abs(h.y - g.y) < 330, trick = !h.onGround && h.vy < -300 || h.spinning && h.onGround;
      g.age = (g.age ?? 9) + dt;                                      // seconds since her last twirl began
      if (near && (!g.seen || trick || world.won) && g.age > TWIRL + (g.seen ? 0.25 : 0)) twirl(world, g);
      if (g.song && g.age > g.song * 0.16) { Sound.note("bell", [0, 2, 4, 3][g.song - 1], 0.5); g.song = g.song < 4 ? g.song + 1 : 0; }      // ding, ding, ding, ding: that is her plates
      g.near = near;
    },

    draw(ctx, g, t) {
      const part = Math.min(1, g.age / TWIRL), turning = part < 1 && !calmMotion, rings = Math.max(0, 1 - Math.max(0, g.age - TWIRL * 0.6) / RING), soft = part * part * (3 - 2 * part);
      const turn = turning ? Math.cos(soft * TURNS * Math.PI * 2) : 1;
      fly = turning ? Math.sin(part * Math.PI) : 0;
      swing = calmMotion ? 0 : Math.sin(t * 15) * 0.3 * rings * (turning ? 0.3 : 1) + Math.sin(t * 2.6) * 0.07;
      ctx.save();
      ctx.translate(g.x, 0);
      ctx.scale((turn < 0 ? -1 : 1) * Math.max(0.42, Math.abs(turn)), 1);       // nobody is flat like paper
      drawPerson(ctx, "meche", part < 1 || g.age < TWIRL + 0.6 ? "cheer" : "stand", 0, g.y - 3, t, { size: HER_SIZE, ...HER_BEST });
      ctx.restore();
      if (g.age < TWIRL + RING) for (const side of [-1, 1]) drawRinging(ctx, g.x + side * 43, g.y - 84, side, rings, t);
    }
  };

  function twirl(world, g) {
    Object.assign(g, { age: 0, seen: true, song: 1 });
    burst(world, g.x, g.y - 80, 8, [GOLD, CREAM, PINK]);
  }

  // Two small lines beside a plate: it rings.
  function drawRinging(ctx, x, y, side, loud, t) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, loud * 1.4);
    ctx.lineCap = "round";
    for (const [far, wide, color] of [[0, 5.5, INK], [0, 2.6, GOLD], [7, 5.5, INK], [7, 2.6, GOLD]]) {
      ctx.beginPath();
      ctx.arc(x - side * 6, y, 15 + far + Math.sin(t * 20) * 1.2, side > 0 ? -0.55 : Math.PI - 0.55, side > 0 ? 0.55 : Math.PI + 0.55);
      ctx.lineWidth = wide;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
  }


  // ==========================================================
  //  3. THE RUNWAY IS ALL YOURS
  //  Your friends stand along it. Jump, and they cheer. Spin, and they dance. And they throw flowers!
  // ==========================================================

  GADGETS.galaRunway = {
    layer: "back",

    update(world, g, h, dt) {
      const { show } = g;
      if (!h.isNice) wearSomethingNice(h);
      if (show.wild > g.wild) {                                       // you just did something great (moments.js)
        g.dance = h.spinning && h.onGround;
        const close = [...show.behind].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
        for (const [i, one] of close.slice(0, 3).entries()) throwFlower(g, one, h.x + h.dir * 30 + (i - 1) * 46 + Math.random() * 20, i);
      }
      g.wild = show.wild;
      if (g.wild > 0 && g.dance) for (const one of show.behind) one.pose = "dance";
      for (const flower of g.flowers) flower.age += dt;
    },

    draw(ctx, g, t) {
      for (const { from, to, age, turn, color } of g.flowers) {
        const part = Math.max(0, Math.min(1, age / FLY_TIME)), lies = part === 1;
        if (age < 0) continue;
        drawFlower(ctx, from.x + (to - from.x) * part, from.y + (g.y - 5 - from.y) * part - Math.sin(part * Math.PI) * 62, lies ? turn : turn + (1 - part) * 7, color);
      }
    }
  };

  function throwFlower(g, one, to, i) {
    const half = 220, color = [PINK, GOLD, CREAM][g.thrown++ % 3];
    g.flowers.push({ from: { x: one.x + 12, y: one.y - 74 }, to: Math.max(g.x - half, Math.min(g.x + half, to)), age: -i * 0.12, turn: Math.random() * 1.2 - 0.6 + Math.PI / 2, color });
    if (g.flowers.length > MOST_FLOWERS) g.flowers.shift();                 // the oldest one makes room
  }

  // A flower with five petals, a stem and a leaf.
  function drawFlower(ctx, x, y, turn, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.lineCap = "round";
    kit.line(ctx, 0, 4, 1, 22, 6.5, INK);
    kit.inked(ctx, () => kit.oval(ctx, 6, 15, 5.5, 3), LEAF, 2.4, INK);
    kit.line(ctx, 0, 4, 1, 22, 3, LEAF);
    const petals = () => { for (let i = 0; i < 5; i++) { const at = i * 1.257 - 1.57; ctx.moveTo(Math.cos(at) * 6 + 5, Math.sin(at) * 6 - 2); ctx.arc(Math.cos(at) * 6, Math.sin(at) * 6 - 2, 5, 0, Math.PI * 2); } };
    ctx.beginPath();
    petals();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    kit.circle(ctx, 0, -2, 3.6);
    ctx.fillStyle = color === GOLD ? "#c2502f" : GOLD;
    ctx.fill();
    ctx.restore();
  }


  // ==========================================================
  //  4. WHO IS HERE TONIGHT
  //  Faces and clothes change. Nobody moves.
  // ==========================================================

  function dress(world) {
    const friends = MyClass.list(8).map(dressedUp), crowds = world.gadgets.filter(g => g.kind === "crowd").sort((a, b) => a.x - b.x);
    const become = (one, friend) => { if (friend) one.who = friend; };      // a small class? Then the others stay who they are
    crowds.filter(g => !g.atBell).flatMap(g => g.folks).forEach((one, i) => { if (i % 2 === 0) become(one, friends[i / 2]); });      // every second person is somebody you know
    crowds.filter(g => g.atBell).flatMap(g => g.folks).forEach((one, i) => become(one, friends[i]));
    const show = world.gadgets.find(g => g.kind === "fashionShow"), here = { homeX: world.bell.x, homeY: world.bell.y, clock: 0 };
    if (show) {
      show.behind.forEach((one, i) => { become(one, friends[i]); Object.assign(one, { likes: "clap", awake: 1 }); });
      world.gadgets.push({ ...here, kind: "galaRunway", x: show.x, y: show.y, show, wild: 0, thrown: 0, flowers: [] });
    }
    for (const g of world.gadgets.filter(g => g.kind === "friend")) world.gadgets.push({ ...here, kind: "galaFounder", x: g.x, y: g.y, of: g });
    onHero.push((pen, h, at) => { if (heroNow().kind !== "puppet") paintSmallBow(pen, h.x, (at.head.y + h.y) / 2); });      // a flipbook and the wooden top get their bow here. We ask each time: when you take turns, the hero changes in the middle
  }

  // book.js draws a founder in her everyday clothes. We draw her again, right on top of it, in her best.
  GADGETS.galaFounder = {
    layer: "back",
    update() {},
    draw(ctx, { of }, t) {
      const happy = of.party || of.met && of.clock - of.met < 2.2;
      drawAnyHero(ctx, founderBest(founderPuppet(of.who)), { ...actor(happy ? "happy" : "stand", t + of.x, of.x, of.y), dir: of.dir }, t + of.x);
    }
  };

  function paintSmallBow(pen, x, y) {
    pen.translate(x, y);
    pen.scale(0.24, 0.24);
    paintBow(pen, 0, 0, 1.3, GOLD);
  }


  // ==========================================================
  //  5. THE CHAPTER
  // ==========================================================

  // The first page: everybody really is dressed up. In the back your class, and in the middle you.
  // Your class stands like in a class picture: in the gaps between the heads in front, or so high that the whole face is over them.
  const PLACES = { vanessa: -116, margarita: -62, vero: 78 };         // how far from the middle, like in book.js
  const IN_THE_BACK = [[-58, 60, "clap"], [82, 54, "dance"], [-91, 38, "talk"], [-29, 38, "clap"], [42, 38, "talk"], [119, 18, "talk"]];      // how far from the middle, how far up, what they do. Whoever is farthest away comes first
  const BEHIND_THREE = [[-61, 58, "clap"], [82, 54, "dance"], [-114, 30, "talk"], [-37, 38, "clap"], [40, 38, "talk"], [119, 18, "talk"]];      // are you Margarita? Then only three stand in front
  const HER_LIGHT = 0.8;                    // Xochi shines behind the people, so nobody is pale
  function drawAllDressedUp(brush, wide, tall, t, age) {
    const middle = wide / 2, floor = tall - 24, you = youOnPages(), rolls = look => look.legs === "wheels" ? 1 : 0;
    const friends = MyClass.list(6).map(dressedUp).sort((a, b) => rolls(a) - rolls(b));      // whoever rolls gets the last place. Nobody stands in front of it
    const isLow = floor < 150;                                              // a low and wide picture, like on a tablet: the last row comes down a little, so no head is cut off
    const xochi = { light: HER_LIGHT, flyLow: isLow ? [40 - middle, 52] : [6, 48] }, fly = xochiSpot(xochi, middle, 40, floor, t);      // she flies where no face is: on the left, or over you
    drawPageLight(brush, xochi, fly, age);
    (you ? IN_THE_BACK : BEHIND_THREE).forEach(([far, up, pose], i) => {
      const lit = Math.max(0, Math.min(1, (age - 0.4 - Math.abs(far) / 130) * 2));
      if (friends[i]) People.draw(brush, friends[i], pose, middle + far, floor - 5 - (isLow ? Math.min(up, 44) : up), t + i, { size: 0.86, awake: lit, flip: i % 3 === 1 });
    });
    const [margarita, vanessa, vero] = BOOK.gala.pages[0].who, stand = you ? PLACES : { ...PLACES, vanessa: -78, margarita: 0 };
    for (const [id, action, size] of [["vanessa", vanessa, 1], ["vero", vero, 1], ["margarita", margarita, you ? 1.08 : 1.2]]) if (!you || you.id !== id) drawHeroOnPage(brush, founderBest(founderPuppet(id)), action, middle + stand[id], floor + (id === "margarita" ? 3 : -1), size, t + stand[id]);
    if (you) drawHeroOnPage(brush, you, margarita, middle + 4, floor + 6, you.id === "mascot" ? 0.92 : 1.2, t + 0.2);
    if (!you || you.id !== "mascot") drawPageXochi(brush, xochi, fly, t);      // are you Xochi? Then she does not fly over herself
  }
  const firstPage = () => [{ ...BOOK.gala.pages[0], crowd: 0, who: null, xochi: false, close: 292, draw: drawAllDressedUp, button: "Next" }];      // xochi: false, because the picture draws her
  const nextPages = () => BOOK.gala.pages.slice(1);

  // The small picture on the string of lamps: the night windows, and two earrings.
  function picture(brush, wide, tall) {
    kit.box(brush, 0, 0, wide, tall, "#2a2a5c");
    for (let i = 0; i < 26; i++) kit.box(brush, kit.hash(i, 1) * wide, tall * (0.1 + kit.hash(i, 2) * 0.5), tall * 0.03, tall * 0.05, "#f0bd66");
    kit.box(brush, 0, tall * 0.8, wide, tall * 0.2, "#3a1f4a");
    swing = fly = 0;
    drawPerson(brush, "meche", "stand", wide / 2, tall * 0.93, 0, { size: tall / 120, ...HER_BEST });
  }

  addChapter({
    id: "gala", name: "Gala Night", year: "September 2026", you: true, picture,
    begin() { Story.meet(yourBest(Story.hero())); return ""; },       // you put on your best, wherever in this chapter you begin. The next chapter finds you as you always are
    steps: [["pages", firstPage], ["news", 12], ["pages", nextPages], ["level", "gala"], ["won", "gala"]],      // the news says "the gala", so a page tells you about it first
    things: { gala: [["galaMeche", AT_THE_DOOR]] },
    dress
  });
})();
