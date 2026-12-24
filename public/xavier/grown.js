// ============================================================
//  GROWN: things in My room can get Loved.
//
//  You have a thing already? Then it can grow, once. The water
//  gets oranges, the couch gets a pillow for the dog. And every
//  thing that is Loved helps you in the levels in a new way.
//
//  Try this: change a price, or a number in power.
//  The pictures are in grown-paint.js, the tiles in shop.js.
// ============================================================

// One line for each thing that can get Loved.
//   cost: in coins.   power: what it does, name and number.   gives: the line on the tile.   says: what Xochi says when you get it.
// A thing without a line here stays as it is. Its tile says "In the room". The speakers and the mirrors have none: we tried, and you could not feel it.
const GROWN = {
  water:   { cost: 160, power: { hearts: 2 },         gives: "You start with two extra hearts.",                 says: "With oranges. So fancy!" },
  shoes:   { cost: 180, power: { snap: 1.6 },         gives: "You start and stop in a blink.",                   says: "Where do all the socks come from?" },
  plants:  { cost: 200, power: { steer: 1.6 },        gives: "You can turn around in the air.",                  says: "Now it smells like the park." },
  floor:   { cost: 220, power: { thump: 170 },        gives: "Your drill shakes the floor far around you.",      says: "Stars! Stand on one." },
  desk:    { cost: 240, power: { magnet: 190 },       gives: "Coins fly from farther away.",                     says: "Flowers for everybody who comes in." },
  couch:   { cost: 300, power: { softFall: 1 },       gives: "Your first fall in a level costs no heart.",       says: "The dog has a pillow!" },
  letters: { cost: 320, power: { lanternWake: 1200 }, gives: "A lantern wakes up people all around it.",         says: "Every bulb has its own color!" },
  board:   { cost: 340, power: { compass: 2 },        gives: TWEAKS.mascotName + " shows you who still sleeps.", says: "I drew this one. That's all of us." }
};

const Grown = (() => {
  const kit = Art.kit, { INK } = kit;

  // ---------- what is Loved? ----------

  // Loved things are saved in the box of the lights (lights.js): { water: 1 }. No box there? Then nothing can grow.
  const saved = () => (boxes.lights || {}).grown || {};

  // 0: it is not in your room.   1: it is yours, and new.   2: it is Loved.
  function levelOf(id) {
    if (!savings.owned.includes(id)) return 0;
    return GROWN[id] && saved()[id] > 0 ? 2 : 1;
  }

  // What can this thing (one of Home.ITEMS) get next? Its line of the table, or null.
  function next(item) { return boxes.lights && levelOf(item.id) === 1 && GROWN[item.id] || null; }

  // Give coins, and it is Loved. true: it is. false: not enough coins, and nothing happened.
  // First the thing is saved, and then the coins go. Is the browser full? Then you keep your coins, and it stays Loved until you close the page.
  function buy(item) {
    hearBox("lights");                                       // maybe you did it in another tab a moment ago. Nobody pays twice
    lookInPurse();
    const step = next(item);
    if (!step) return levelOf(item.id) === 2;
    if (savings.coins < step.cost) return false;
    boxes.lights.grown[item.id] = 1;
    if (keepBox("lights")) payCoins(step.cost);
    return true;
  }

  // ---------- what do Loved things do? ----------

  // Which level is this? One that is just being made has no name yet. Then levelNumber knows it (startLevel in game.js).
  const levelHere = () => !world || world.room ? null : world.id ? world : LEVELS[levelNumber];

  // Where the story is hard, and in the warm-up, everything is as if nothing was Loved. isHard() only knows it when you play already, so we look at the level, too.
  function restsNow() {
    const level = levelHere();
    return Boolean(level) && (Boolean(level.lessons) || HARD_LEVELS.includes(level.id)) || isHard();
  }

  // Grown.power("hearts") is 2 when the water is Loved, and 0 when it is not. homePower in shop.js takes the stronger one.
  const GIVER = {};                                          // GIVER.hearts is "water"
  for (const id in GROWN) for (const name in GROWN[id].power) GIVER[name] = id;

  function power(name) {
    const id = GIVER[name];
    return id && levelOf(id) === 2 && !restsNow() ? GROWN[id].power[name] : 0;
  }

  // ---------- what you see of it in a level ----------

  // So long each picture stays, in seconds.
  const SECONDS = { pillow: 1.6, shake: 0.45, glow: 5 };
  // The light that runs out of a lantern. speed: in steps a second. ahead: it is always so much faster than you, also when a power-up makes you quick. So you see who wakes up. dots: so many lights behind each other, apart: from one to the next.
  const GLOW = { speed: 640, ahead: 210, dots: 9, apart: 44, size: 13, colors: ["#ff8fb8", "#8fdcff", "#a5e15a", "#cda6ff", "#ffffff"] };      // no yellow, or they look like coins
  const marksOf = world => world.loved || (world.loved = {});

  // The couch: your first fall in a level ends on a pillow. spot: { x, y }, where you land.
  function pillow(world, spot) {
    marksOf(world).pillow = { x: spot.x, y: spot.y, age: 0 };
    say(world, spot.x + 75, spot.y - 74, "Soft landing!");      // a bit to the right. Xochi flies on the left
    burst(world, spot.x, spot.y - 10, 10, ["#ffffff", "#bfe9ff", "#ffd9ea"]);
  }

  // The floor: a row of stars hops along when you drill.
  function shakeFloor(world, x, y, reach) {
    marksOf(world).shake = { x, y, reach, age: 0 };
    world.shake = 0.3;
    for (const side of [-1, 1]) for (const far of [0.5, 0.9]) puff(world, x + side * far * reach, y, 4, side);
  }

  // The letters: little lights run out of a lantern, along the floor to both sides. Everybody they find wakes up. Who is awake already hops.
  // Shy people behind you wake up, too. But the ones in front of you only hop, and keep their wish: that one is for you.
  plugIn("lantern", (world, lantern) => {
    const reach = power("lanternWake");
    if (reach) marksOf(world).glow = { x: lantern.x, y: lantern.y, reach, age: 0, ran: 0, far: 0 };
  });

  // ran: so far the first light is. far: the same, but never more than reach. Nobody behind that wakes up.
  function runGlow(world, h, dt, glow) {
    const before = glow.far;
    glow.ran += Math.max(GLOW.speed, Math.abs(h.onGround ? h.speed : h.vx) + GLOW.ahead) * dt;
    glow.far = Math.min(glow.reach, glow.ran);
    for (const g of groups(world)) for (const one of g.folks) {
      const away = Math.abs(g.x + one.dx - glow.x);
      if (away < before || away >= glow.far || Math.abs(g.y - glow.y) > 330) continue;      // the first light is just now beside this person
      if (one.waking || one.wish && g.x + one.dx > h.x) one.hop = 1;
      else wakeUp(world, g, one);
    }
  }

  // All groups of people. Not the ones at the bell: they wake up when you ring it.
  const groups = world => world.gadgets.filter(g => g.kind === "crowd" && !g.atBell && !g.waitsFor);

  // The board: did you walk past somebody who still sleeps? Then Xochi holds up a little picture of them, and its tip shows the way back.
  // near, far: so many steps behind you.   size, tip: of the picture.   All others in seconds. up: so long you see it.   enough: you saw it that long? Then it rests.   calm: so long its place must be free before it comes, or it would only blink.   looks: from look to look.
  const SIGN = { near: 130, far: 900, size: 22, tip: 36, up: 3, enough: 1.2, rest: 6, calm: 0.4, looks: 0.2 };

  // Four places for the picture. x, y: Xochi.   r: from the middle of the picture to its edge.   she: from her feet to over her head.
  // hangs: when you jump, Xochi flies up to the numbers and to her words. This place does not go with her, it waits right under them.
  const PLACES = {
    over:   (x, y, r, she) => ({ x: x - 30, y: y - she - r }),
    words:  (x, y, r) => ({ x: x - 30, y: view.y + buddy.over - 10 - r }),      // she talks right there? Then it peeks out over her words
    beside: (x, y, r) => ({ x: x - 34 - r, y: y - 34, hangs: true }),
    under:  (x, y, r) => ({ x: x - 30, y: y + r + 12, hangs: true })
  };

  function signPlace(world, h, name) {
    const big = readable(18) / 18, r = SIGN.size * big, at = PLACES[name](buddy.x, buddy.y, r, 30 + buddyLight(world) * 15);      // big: on a phone it is bigger. Xochi grows with the light
    const x = Math.max(view.x + SIGN.tip * big + 6, at.x);      // the tip stays in the picture, too
    const above = at.hangs ? onGlass(h).filter(([left, , right]) => x + r + 3 > left && x - r - 3 < right).map(box => box[3] + r + 3) : [];
    return { x, y: Math.max(at.y, ...above), r };
  }

  // Which place is free? now: where it is already. It stays there as long as it can.   soon: so many seconds from now, too, because signs and people come closer while you run.
  function freePlace(world, h, now, soon = 0) {
    const full = keepFree(world, h, soon);
    return [now, "over", view.sky > 130 ? "words" : "beside", "under"].find(name => {      // upright there is sky over her words, but no room beside her
      if (!name || name === "words" && !buddy.words) return false;
      const { x, y, r } = signPlace(world, h, name), wide = r + (soon ? 8 : 2), tall = r + 2;
      return !full.some(([left, top, right, bottom]) => x + wide > left && x - wide < right && y + tall > top && y - tall < bottom);
    });
  }

  function lookBack(world, h, dt) {
    const sign = world.leftBehind || (world.leftBehind = { on: false, part: 0, up: 0, rest: 0, calm: 0, look: 0 }), busy = world.won || world.breath;
    sign.part = Math.max(0, Math.min(1, sign.part + (sign.on ? dt * 5 : -dt * 10)));      // it pops up, and is quickly gone
    if (sign.on) {
      const place = freePlace(world, h, sign.place);           // no place is free? Then it goes away, and never waits behind her words
      sign.up += dt;
      sign.on = Boolean(!busy && place && sign.up < SIGN.up && !sign.at.one.waking && sign.at.x < h.x - 60);
      if (sign.on) stayWithXochi(world, h, sign, place);
      else sign.rest = sign.up > SIGN.enough ? SIGN.rest : 0;      // you saw it only for a blink? Then it comes back soon
      return;
    }
    sign.rest -= dt;
    sign.look -= dt;
    if (busy || sign.rest > 0 || sign.part > 0 || sign.look > 0) return;
    sign.look = SIGN.looks;
    const at = whoSleeps(world, h), place = at && freePlace(world, h, "", 0.7);
    sign.calm = place ? sign.calm + SIGN.looks : 0;
    if (sign.calm < SIGN.calm) return;
    Object.assign(sign, { at, on: true, up: 0, calm: 0 });
    stayWithXochi(world, h, sign, place);
  }

  // The picture goes with Xochi. dx, dy: so far away from her.
  function stayWithXochi(world, h, sign, place) {
    const { x, y } = signPlace(world, h, place);
    if (place !== sign.place || place === "words" && buddy.words !== sign.words) sign.part = 0;      // another place, or it sits on new words? Then it pops up anew. It never flies through her face or her words
    Object.assign(sign, { place, words: buddy.words, dx: x - buddy.x, dy: y - buddy.y });
  }

  // The nearest one behind you. The ones in front you will meet anyway.
  function whoSleeps(world, h) {
    const asleep = groups(world).flatMap(g => g.folks.filter(one => !one.waking).map(one => ({ one, x: g.x + one.dx, y: g.y - one.up - 40 })));
    return asleep.filter(at => at.x < h.x - SIGN.near && at.x > h.x - SIGN.far && Math.abs(at.y - h.y) < 500).sort((a, b) => b.x - a.x)[0];
  }

  // The people with a name, who stand in no group: the three founders, Doña Meche and Don Beto.
  const ALONE = ["friend", "villitaCart", "studioWindow", "galaMeche", "sweatfestBeto", "sweatfestMeche"];

  // What stands still in the picture. Each one is [left, top, right, bottom]: the hearts, the coins and the people, the small pictures of your powers, and Xochi's words.
  function onGlass(h) {
    const top = view.y - view.sky + view.notch, powers = Object.values(h.power && h.power.left || {}).filter(Boolean).length;
    const list = [[view.x, top - 99, view.x + 140, top + 145]];
    if (powers) list.push([view.x, top + 145, view.x + 14 + powers * 48, top + 190]);
    if (buddy.words) list.push([view.x + buddy.start, view.y + buddy.over, view.x + buddy.edge, view.y + buddy.under + 15]);
    return list;
  }

  // The picture never lies on these. soon: they come from the right while you run, so we look that many seconds ahead.
  function keepFree(world, h, soon) {
    const letters = readable(15), early = Math.max(0, h.vx) * soon, list = [[h.x - 26, h.y - 84, h.x + 26, h.y], ...onGlass(h)];
    for (const w of world.words) list.push([w.x - w.text.length * 7 - early, w.y - 14 - 46 * soon, w.x + w.text.length * 7, w.y + 14]);      // words that fly up: "High five!"
    for (const s of world.signs) {
      const lines = signWords(s.text).split("\n"), half = Math.max(...lines.map(line => line.length)) * letters * 0.29 + letters;
      list.push([s.x - half - early, s.y - 95 - lines.length * letters * 1.27, s.x + half, s.y - 78]);
    }
    for (const g of world.gadgets) {
      if (ALONE.includes(g.kind)) list.push([g.x - 45 - early, g.y - 100, g.x + 45, g.y - 40]);
      if (g.kind === "crowd") for (const one of g.folks) list.push(...faceAndWish(g, one, g.x + one.dx, g.y - one.up, early));
    }
    return list;
  }

  function faceAndWish(g, one, x, y, early) {
    const face = [x - 22 - early, y - 98, x + 22, y - 40];
    if (!seesWish(one, x) || !asksForAll(g, one)) return [face];
    const wish = wishPlace(x, y), size = wish.bigger;
    return [face, [wish.x - 54 * size - early, wish.y - 22 * size, wish.x + 54 * size, wish.y + 30 * size]];
  }

  plugIn("step", (world, h, dt) => {
    if (power("compass") && !world.tries) lookBack(world, h, dt);      // not in the little level of a new move (lights.js): there you try only that one
    const marks = world.loved;
    for (const name in marks) {
      marks[name].age += dt;
      if (name === "glow") runGlow(world, h, dt, marks.glow);
      if (marks[name].age > SECONDS[name]) delete marks[name];
    }
  });

  // powers.js calls this. It is behind the people and behind you.
  function drawBehind(ctx, world) {
    const marks = world.loved;
    if (!marks) return;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    if (marks.glow) drawGlow(ctx, marks.glow);
    if (marks.shake) drawShake(ctx, marks.shake);
    if (marks.pillow) drawPillow(ctx, marks.pillow);
    ctx.restore();
  }

  function drawGlow(ctx, { x, reach, age, ran }) {
    for (const side of [-1, 1]) for (let i = 0; i < GLOW.dots; i++) {
      const far = ran - i * GLOW.apart, at = x + side * far, floor = far > 0 && far < reach && onScreen(at, 20) ? groundAt(world, at) : null;
      if (floor === null) continue;                          // not out of the lantern yet, all the way there already, or over a hole
      const hop = calmMotion ? 0 : Math.abs(Math.sin(age * 9 - i * 0.8)) * 16, size = GLOW.size - i * 0.9;
      ctx.globalAlpha = 1 - i / GLOW.dots * 0.8;
      kit.glow(ctx, at, floor - size - hop, size * 2.6, "255, 225, 130", 0.7);
      kit.inked(ctx, b => kit.oval(b, at, floor - size - hop, size, size), GLOW.colors[i % GLOW.colors.length], 3);
    }
    ctx.globalAlpha = 1;
  }

  function drawShake(ctx, { x, y, reach, age }) {
    const part = age / SECONDS.shake;
    for (const side of [-1, 1]) for (const [i, far] of [0.4, 0.7, 1].entries()) {
      const late = Math.max(0, Math.min(1, part * 1.6 - i * 0.2)), hop = calmMotion ? 0 : Math.sin(late * Math.PI) * 30;      // the farther away, the later it hops
      kit.inked(ctx, b => kit.star(b, x + side * reach * far, y - 8 - hop, 5, 11, 5, late * side), "#ffd23f", 2.5);
    }
  }

  function drawPillow(ctx, { x, y, age }) {
    const away = Math.max(0, age - 1.2) / 0.4, flat = age < 0.5 ? 0.6 + age * 0.8 : 1;      // you squash it first, and then it gets round again
    ctx.globalAlpha = 1 - Math.min(1, away);
    kit.toy(ctx, b => kit.oval(b, x, y - 7 * flat, 40, 13 * flat), "#ff9ec4", 3, INK, b => {
      b.fillStyle = "#fff4e1";
      for (const stripe of [-22, 0, 22]) b.fillRect(x + stripe - 4, y - 30, 8, 40);
    });
    ctx.globalAlpha = 1;
  }

  // crowd.js calls this when it draws Xochi. x, y: where she is.
  function drawSign(ctx, world, x, y, t) {
    const { part, at, dx, dy } = world.leftBehind || {}, { size, tip } = SIGN;
    if (!part) return;
    const down = Math.max(-0.5, Math.min(0.5, Math.atan2(at.y - y - dy, x + dx - at.x)));      // it points back, and only a little up or down
    const big = part * readable(18) / 18, way = Math.PI - down, swing = calmMotion ? 0 : Math.sin(t * 5) * 3;
    ctx.save();
    ctx.translate(x + dx + Math.cos(way) * swing, y + dy + Math.sin(way) * swing);
    ctx.scale(big, big);
    kit.inked(ctx, b => {
      b.arc(0, 0, size, way + 0.6, way - 0.6 + Math.PI * 2);
      b.lineTo(Math.cos(way) * tip, Math.sin(way) * tip);
      b.closePath();
    }, "#fff4e1", 3.5);
    People.draw(ctx, at.one.who, at.one.pose, 0, size - 5, t, { size: 0.42, awake: 0 });
    ctx.restore();
  }

  return { levelOf, next, buy, power, pillow, shakeFloor, drawBehind, drawSign };
})();
