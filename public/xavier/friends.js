// ============================================================
//  FRIENDS: two people, one phone, one light.
//
//  PASS THE LIGHT. You take turns in a level. When a lantern
//  lights up, the phone goes to the other one, and the level
//  goes on right there: the same people, the same coins, the
//  same clock. At the bell you both dance.
//
//  Here you find when the phone goes over, the lantern on the
//  page "Your turn!", and the dance. The page itself is in quick.js.
//  Is this file not in index.html? Then you take turns as before.
// ============================================================

const Friends = (() => {
  // Fun to change:
  const PASS = {
    after: 0.7,         // seconds from the lantern to the page "Your turn!"
    coins: 20,          // when you both stand at the bell. Once for each level, until you close the page
    from: 260,          // the other one comes running from so far behind you...
    seconds: 1,         // ...takes so long...
    beside: 54          // ...and stops so far in front of you
  };
  const SIGN = { near: 200, foot: 78, edge: 17, line: 19 / 15, air: 22 };      // how big a wooden sign is (art.js), and how much air a word has over it
  // "Pass it on!" stands in the middle of the picture, so many steps under its upper edge. Nobody's head comes there, also not in a Super jump, and no button.
  // sky: a phone held upright has so much sky over the picture, or more. There the words stand a bit higher, but still under a message like "New sticker".
  // room: so far around them is no other word.
  const PASS_AT = { sky: 130, upright: 44, sideways: 62, room: { x: 200, y: 34 } };
  const HANGS = { soil: 150, deep: 134 };                                      // "High five!" at the bell: how much soil it needs to stand in there, and how deep
  const { INK, inked, toy, line, oval, roundBox } = Art.kit;
  const PASS_IT = "Pass it on!";
  const paid = {};      // the levels that gave you their coins already

  // ---------- from hand to hand ----------

  // A lantern lights up. You read "Pass it on!" and not "Checkpoint!". And a moment later comes the page.
  plugIn("lantern", (world, lantern) => {
    if (!Quick.isTurns() || world.warmup || world.extra) return;
    world.passIn = PASS.after;
    world.words = world.words.filter(word => word.text !== "Checkpoint!");
    world.words.push({ ...passSpot(), text: PASS_IT, life: 1.3 });
    if (buddy.words && buddy.left > 1) world.xochiSaid = buddy.words;      // somebody was still reading that
    xochiWaits();
  });

  plugIn("step", (world, h, dt) => {
    if (!Quick.isTurns()) return;
    keepClothes(world, h);
    wordsOverSigns(world);
    if (world.both) document.body.classList.add("sliding");      // you dance: the big buttons step back
    if (world.won) { if (world.passes && !world.both) comeToTheBell(world, h); return; }
    if (!(world.passIn > 0)) return;
    holdTheWord(world);
    xochiWaits();
    world.passIn -= dt;
    if (world.passIn <= 0) Quick.pass();
  });

  // The other one tapped their face and plays now (quick.js, startTurn).
  function tookIt() {
    Object.assign(world, { passes: (world.passes || 0) + 1, passIn: 0, breath: null, calmFor: 0, words: world.words.filter(word => word.text !== PASS_IT) });
    xochiGoesOn(world);
    if (typeof Closet !== "undefined") Closet.ready();
  }

  // Each of you has a hero of your own (hero.js). The one from before waits in world.waits, with everything they put on in this level.
  function keepClothes(world, h) {
    if (world.runs === h) return;
    world.waits = world.runs;
    world.runs = h;
  }

  // ---------- words at a lantern ----------

  // A phone held upright shows lots of soil under your feet. No sign, no bell and no bubble of Xochi is there, so a word is easy to read.
  function lotsOfSoil() { return view.soil > HANGS.soil; }

  // "Pass it on!" stands still in the picture until the page comes. You run, jump or fly? Then it comes along and is never on your face.
  function passSpot() {
    return { x: view.x + view.w / 2, y: view.y + (view.sky > PASS_AT.sky ? PASS_AT.upright : PASS_AT.sideways) };
  }

  // And it is alone: a founder at the lantern only cheers now, and a word that flies by, like "Dance party!", makes room.
  function holdTheWord(world) {
    const spot = passSpot(), inTheWay = ({ x, y }) => Math.abs(x - spot.x) < PASS_AT.room.x && Math.abs(y - spot.y) < PASS_AT.room.y;
    world.words = world.words.filter(word => word.text === PASS_IT || word.text !== "High five!" && !inTheWay(word));
    for (const word of world.words) if (word.text === PASS_IT) Object.assign(word, spot);
  }

  // Xochi is quiet in that moment. What she wants to say at the lantern is for the next one, and they get all the time to read it.
  function xochiWaits() { Object.assign(buddy, { words: "", left: 1, shown: 0 }); }

  function xochiGoesOn(world) {
    if (buddy.words) return;
    if (world.xochiSaid) buddy.waiting.unshift(world.xochiSaid);
    world.xochiSaid = "";
    buddy.left = 0;
  }

  // Next to many lanterns stands a wooden sign. A new word that would lie on the board starts above it. So you can read both.
  function wordsOverSigns(world) {
    for (const word of world.words.filter(one => one.life > 1.28 && one.text !== PASS_IT)) {
      const sign = world.signs.find(one => Math.abs(one.x - word.x) < SIGN.near && word.y < one.y - SIGN.foot && word.y > boardTop(one) - SIGN.air);
      if (!sign) continue;
      world.words = world.words.filter(one => one !== word);
      say(world, word.x, boardTop(sign) - SIGN.air, word.text);
    }
  }

  function boardTop(sign) {
    return sign.y - SIGN.foot - SIGN.edge - signWords(sign.text).split("\n").length * Math.ceil(readable(15)) * SIGN.line;
  }

  // ---------- nobody is here twice ----------

  // One of you is Vanessa? Then she can not stand at a lantern, too. Another founder stands there.
  plugIn("ready", world => {
    if (!Quick.isTurns()) return;
    document.body.classList.remove("sliding");             // a new level: the big buttons are back
    const you = [chosenHero.id, Quick.other().id], stand = world.gadgets.filter(g => g.kind === "friend");
    const free = ["vanessa", "vero", "margarita"].filter(id => !you.includes(id));
    for (const g of stand) if (you.includes(g.who)) g.who = free[0];
    const twins = stand.filter(g => g.atBell).filter((g, i, all) => all.findIndex(one => one.who === g.who) < i);
    world.gadgets = world.gadgets.filter(g => !twins.includes(g) && !twins.includes(g.of));      // g.of: who wears this gown at the gala
  });

  // ---------- at the bell ----------

  // The bell rang. The coins are yours at once, also when you leave while you dance.
  function comeToTheBell(world, h) {
    world.both = true;
    const pays = !paid[world.id];
    if (pays) world.coinCount += PASS.coins;
    paid[world.id] = true;
    world.gadgets.push({ kind: "runner", who: Quick.other(), wears: world.waits || {}, pays, clock: 0, met: 0, x: h.x - PASS.from, y: h.y });
  }

  function highFive(world, g, h) {
    const middle = (g.x + h.x) / 2;
    g.met = g.clock;
    Sound.play("heart");
    burst(world, middle, h.y - 84, 14, ["#ffd23f", "#ff5d8f", "#ffffff", "#5ad1c0"]);
    const high = lotsOfSoil() ? h.y + HANGS.deep : h.y - 100;      // under your feet, or over you. So it never lies on the poster next to the bell. (These two words fly up)
    say(world, h.x, high, "High five!");
    if (!g.pays) return;
    Sound.play("coin");
    say(world, h.x, high, "+" + PASS.coins);
  }

  // The other one runs past you, turns around and looks at you. (Behind you flies Xochi.) With less motion they are just there.
  GADGETS.runner = {
    layer: "front",
    update(world, g, h) {
      const part = calmMotion ? 1 : Math.min(1, g.clock / PASS.seconds);
      g.x = h.x - PASS.from + (PASS.from + PASS.beside) * part;
      g.y = groundAt(world, g.x) ?? h.y;
      g.runs = part < 1;
      if (!g.runs && !g.met && h.onGround) highFive(world, g, h);
    },
    draw(ctx, g, t) {
      const { hat, over, bag } = g.wears, who = typeof Closet !== "undefined" ? Closet.dress(g.who) : g.who;
      ctx.save();
      ctx.translate(g.x, g.y);
      drawAnyHero(ctx, who, { ...actor(g.runs ? "run" : g.met ? "happy" : "stand", t), dir: g.runs ? 1 : -1, hat, over, bag }, t);
      ctx.restore();
    }
  };

  // ---------- the lantern on the page "Your turn!" ----------

  // The same one as in the level. x, y is where it hangs. size 1 is as big as there.
  function paintLight(brush, x, y, size, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    if (!calmMotion) brush.rotate(Math.sin(t * 2.4) * 0.12);
    line(brush, 0, 0, 0, 14, 2.4, INK);
    toy(brush, () => oval(brush, 0, 33, 17, 18), "#ffcf5a", 3, INK, () => {
      brush.beginPath();
      oval(brush, 0, 36, 9, 11);
      brush.fillStyle = "#fff6cf";
      brush.fill();
      for (const down of [-13, -6.5, 0, 6.5, 13]) paintRib(brush, 33 + down);
    });
    inked(brush, () => roundBox(brush, -8, 12, 16, 5.5, 2), "#d8452f", 2.4);
    inked(brush, () => roundBox(brush, -7, 48, 14, 5, 2), "#d8452f", 2.4);
    for (const i of [-1, 0, 1]) line(brush, i * 3, 55, i * 4, 65, 2, "#d8452f");
    brush.restore();
  }

  // One thin ring of bamboo around the paper.
  function paintRib(brush, y) {
    brush.beginPath();
    brush.moveTo(-18, y);
    brush.quadraticCurveTo(0, y + 3.5, 18, y);
    brush.lineWidth = 1.3;
    brush.strokeStyle = "#e98a2c";
    brush.stroke();
  }

  return { tookIt, paintLight };
})();
