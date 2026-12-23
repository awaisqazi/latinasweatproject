// ============================================================
//  LAMP 4: PARKS AND SCHOOLYARDS, THEN STORY TIME
//  First the level you know. The van stands at the start, and what
//  you packed changes the park:
//    mats      whoever wakes up sits down on one and keeps it
//    speaker   people hear you from farther away (LOUDER in carry.js)
//    posters   run past a pole and a poster goes up, a little crooked.
//              The next group opens its eyes and looks your way
//    shirts    three people put one on and run behind you
//    snacks    small kids cheer, and a heart waits at each lantern (carrySnacks in carry.js)
//    blankets  a breath with friends lasts longer and gives one more heart
//  Then a quiet room. One flick turns a page of her book, and
//  the kids scoot closer.
//
//  The level itself does not change: every coin is where it was.
// ============================================================

(function () {
  const kit = Art.kit, { INK } = kit;

  // Where the poles stand in the level. lean is how crooked she tapes the poster.
  const POLES = [
    ["parksPole", 1250, { lean: -0.09 }], ["parksPole", 1950, { lean: 0.07 }], ["parksPole", 3070, { lean: 0.11 }], ["parksPole", 3930, { lean: -0.06 }],
    ["parksPole", 4490, { lean: 0.08 }], ["parksPole", 6610, { lean: -0.12 }], ["parksPole", 7050, { lean: 0.06 }], ["parksPole", 8870, { lean: -0.08 }]
  ];
  const MATS = ["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#f2b134"];
  const RUNNERS = 3;                                       // how many run behind you
  const LONGER = 1.4;                                      // on a blanket a breath takes so much longer
  const KID_SIZE = 1.15;
  const CREAM = "#fff4e1", PLUM = "#5b2a6e";

  // The kids of Story Time. from is where they sit first, to is on her mat. 0, 0 is the middle of the mat, 100 is a grown-up.
  const KIDS = [
    { who: 3103, from: [-108, -10], to: [-56, -10] },
    { who: 3110, from: [-122, 26], to: [-76, 14] },
    { who: 3107, from: [-88, 60],  to: [-48, 38] },
    { who: 3122, from: [-44, 82],  to: [-12, 54], size: 0.52 },
    { who: 3127, from: [50, 78],   to: [32, 48] },
    { who: 3131, from: [92, 48],   to: [68, 22] },
    { who: 3114, from: [118, 4],   to: [84, -6] }            // 3114 rolls
  ].map(kid => ({ ...kid, look: { ...People.make(kid.who, "street"), size: kid.size || 0.62, head: 1.28 } }));

  // Their families sit and stand behind them, so nobody here is alone.
  const FAMILIES = [
    { who: 3105, x: -106, pose: "stand" }, { who: 3120, x: -70, pose: "talk" }, { who: 3128, x: 72, pose: "stand" }, { who: 3124, x: 108, pose: "stand" }
  ].map(one => ({ ...one, look: People.make(one.who, "street", "shoes") }));


  // ---------- what came along in the van ----------

  // We look into the van once, at the start of the level.
  const cameAlong = Carry.inVan;

  // Something new happened. Xochi tells it when nobody else is talking, but only while it is still fresh.
  // There are only a few poles and many people who wake up, so the poster goes first.
  const FRESH = 3, NEWS_FIRST = ["firstPoster", "firstMat"];                                 // seconds
  function sayLater(name) { world.parksNews = { ...world.parksNews, [name]: world.time }; }
  function sayNext() {
    if (world.time < 1.5 || buddy.left > 0 || buddy.waiting.length) return;
    const told = world.told || {}, news = world.parksNews || {};
    const name = NEWS_FIRST.find(one => !told[one] && one in news && world.time - news[one] < FRESH);
    if (name) bookMoment(name);
  }


  // ---------- posters on poles ----------

  GADGETS.parksPole = {
    layer: "back",
    update(world, g, h) {
      if (!Carry.tapPole(world, g, h)) return;
      lookOver(world, g.x);
      sayLater("firstPoster");
    },
    draw(ctx, g, t) {
      Carry.drawPole(ctx, g.x, g.y);
      if (g.up) Carry.drawTaped(ctx, g.x, g.y, g.lean, world.time - g.since);
    }
  };

  // The next group already looks your way: their eyes are open, and a little color is back. They still wait until you come.
  const EYES_OPEN = 0.62;
  function lookOver(world, x) {
    const next = world.gadgets.filter(g => g.kind === "crowd" && !g.atBell && g.x > x + 60).sort((a, b) => a.x - b.x)[0];
    if (next) for (const one of next.folks) if (!one.waking) Object.assign(one, { flip: true, awake: Math.max(one.awake, EYES_OPEN) });
  }


  // ---------- mats they may keep ----------

  // One helper for all groups. It walks along with you, so it is always on the picture.
  GADGETS.parksMats = {
    layer: "back",
    update(world, g, h) {
      g.x = h.x;
      if (cameAlong(world, "mats")) for (const group of world.gadgets) if (group.kind === "crowd" && !group.atBell) giveMats(group);
      sayNext();
    },
    draw(ctx, g) {
      for (const group of world.gadgets) {
        if (group.kind !== "crowd" || !onScreen(group.x, 200)) continue;
        for (const one of group.folks) if (one.mat && !one.ran) unroll(ctx, one, group);
      }
    }
  };

  function giveMats(group) {
    group.folks.forEach((one, i) => {
      if (!one.waking || one.mat) return;
      one.mat = MATS[(Math.round(group.x / 10) + i * 2) % MATS.length];
      one.matFrom = world.time + Carry.handTo(world, "mats", group.x + one.dx, group.y - one.up, 0.36, one.mat);      // it flies over from you
      one.pose = "sit";
      sayLater("firstMat");
    });
  }

  function unroll(ctx, one, group) {
    const open = Math.min(1, (world.time - one.matFrom) * 4);
    if (open <= 0) return;
    ctx.save();
    ctx.translate(group.x + one.dx - (1 - open) * 30, group.y - one.up);
    ctx.scale(open, 1);
    kit.inked(ctx, () => kit.polygon(ctx, [-25, -9, 25, -9, 30, 0, -30, 0]), one.mat, 3);
    kit.line(ctx, -22, -6.6, 22, -6.6, 1.6, "rgba(255, 250, 220, .55)");
    ctx.restore();
  }


  // ---------- three runners in cream shirts ----------

  // They follow the way you went, step by step. So they jump where you jumped.
  GADGETS.parksShirts = {
    layer: "back",
    update(world, g, h, dt) {
      g.x = h.x;
      if (!cameAlong(world, "shirts")) return;
      Carry.runBehind(world, g, h, dt);
      if (g.team.length < RUNNERS) findRunner(world, g);
    },
    draw(ctx, g, t) {
      Carry.drawBehind(ctx, g, t, (one, tall, hop) => Carry.drawX(ctx, one.x + (one.pose === "jog" ? 2 * one.dir : 0), one.y - (47 + hop) * tall, 5.4 * tall, PLUM));
    }
  };

  // One from each group, so no group is empty.
  function findRunner(world, g) {
    for (const group of world.gadgets) {
      if (group.kind !== "crowd" || group.atBell || group.folks.length < 2 || group.folks.some(one => one.ran)) continue;
      const one = group.folks.find(who => who.awake === 1 && who.hop < 0.3);
      if (!one || g.team.length >= RUNNERS) continue;
      const { colors, ...look } = one.who;
      g.team.push({ who: { ...look, top: CREAM, bottom: "#3d3350", colors: {} }, x: group.x + one.dx, y: group.y - one.up, pose: "cheer", from: null, blend: 1, dir: 1 });
      Carry.handTo(world, "shirts", group.x + one.dx, group.y - 20, 0.42);
      one.ran = true;
      one.who = { ...one.who, size: 0.0001 };                                                  // the place on the grass is empty now
      Sound.play("pop");
      burst(world, group.x + one.dx, group.y - 60, 6, [CREAM, "#ffe27a"]);
    }
  }

  // ---------- picnic blankets: a longer breath, and one more heart ----------

  // When a whole group is awake, a blanket rolls out next to it, and a heart waits over it. Stand still there and breathe.
  GADGETS.parksBlankets = {
    layer: "back",
    update(world, g, h, dt) {
      g.x = h.x;
      if (!cameAlong(world, "warm")) return;
      g.spots = g.spots || world.gadgets.filter(one => one.kind === "crowd" && !one.atBell).map(group => ({ group, ...blanketSpot(world, group) }));
      if (world.breath) world.breath.age -= dt * (1 - 1 / LONGER);            // slowly, slowly
      for (const spot of g.spots) {
        if (!spot.since && spot.group.folks.every(one => one.awake === 1)) spot.since = world.time;
        if (spot.taken || !spot.group.breathed) continue;
        spot.taken = world.time;
        Carry.giveHeart(world, spot.x, spot.y - spot.up);
      }
    },
    draw(ctx, g, t) {
      for (const spot of g.spots || []) if (spot.since && onScreen(spot.x, 100)) drawSpread(ctx, spot, t);
    }
  };

  // A flat, quiet place next to the group. No baddie, no lantern and no sign there. Is there none? Then the blanket lies right under them.
  const WIDE = 104;
  function blanketSpot(world, group) {
    for (const more of [62, 90, 118, 146]) for (const side of [1, -1]) {
      const x = group.x + side * (group.half + more), y = groundAt(world, x), ends = [-WIDE / 2, WIDE / 2].map(dx => groundAt(world, x + dx));
      if (y === null || ends.some(end => end === null || Math.abs(end - y) > 24)) continue;
      const close = (one, far) => Math.abs((one.homeX ?? one.x) + (one.w || 0) / 2 - x) < far + (one.w || 0) / 2;
      if (world.enemies.some(e => close(e, e.range + 90)) || world.lanterns.some(one => close(one, 160)) || world.signs.some(one => close(one, 84)) || world.springs.some(one => close(one, 80))) continue;
      if (world.boxes.some(one => close(one, 60)) || world.gadgets.some(one => one !== group && ["crowd", "friend", "matCart", "parksPole"].includes(one.kind) && close(one, 74 + (one.half || 0)))) continue;
      return { x, y, wide: WIDE, up: 74, tilt: Math.atan2(ends[1] - ends[0], WIDE) };
    }
    const { x, half } = group, [left, right] = [-half, half].map(dx => groundAt(world, x + dx) ?? group.y);
    return { x, y: (left + right) / 2, wide: Math.max(WIDE, half * 2 + 30), up: 122, tilt: Math.atan2(right - left, half * 2) };
  }

  function drawSpread(ctx, spot, t) {
    const open = calmMotion ? 1 : Math.min(1, (world.time - spot.since) * 3);
    ctx.save();
    ctx.translate(spot.x, spot.y - 1);
    ctx.rotate(spot.tilt);
    Carry.drawBlanket(ctx, 0, 0, spot.wide * Math.max(0.06, open), Carry.clothAt(spot.x));
    ctx.restore();
    if (!spot.taken && open === 1) Carry.drawWaiting(ctx, spot.x, spot.y - spot.up, t);
  }


  // ============================================================
  //  STORY TIME: the room, the book, and the kids
  // ============================================================

  const WALL = "#f0d9b4", WALL_LOW = "#d9b98c", WOOD = "#b9835a", WOOD_DARK = "#9c6b47", EVENING = "#3f3f7c", WARM = "255, 214, 130";
  const COVER = "#4c6fb0", DENIM = "#4668a8", GOLD = "#f6c85f";      // her book, and her bag

  // Everything stands around the middle of her mat. size 1 is a grown-up of 100 steps.
  function placesOf(box) {
    const { middle, wide, tall, bottom, upright } = box, size = Math.min(wide / 292, tall / 215);
    return { middle, size, floor: bottom - tall * (upright ? 0.4 : 0.3), spread: Math.max(0.94, Math.min(1.15, (wide / 2 - 44) / (size * 134))), deep: upright ? 1 : 0.58 };
  }

  // ---------- the room, painted once ----------

  function paintRoom(pen, box) {
    const { middle, floor, size } = box.at || placesOf(box), line = floor - 44 * size, { left, right, top, bottom } = box;
    kit.box(pen, left, top, right - left, line - top, WALL);
    kit.box(pen, left, line - 40 * size, right - left, 40 * size, WALL_LOW);
    kit.box(pen, left, line - 42 * size, right - left, 3 * size, "#fff0d2");
    kit.box(pen, left, line, right - left, bottom - line, WOOD);
    for (let y = line + 9 * size, step = 12 * size; y < bottom; y += step, step *= 1.28) kit.box(pen, left, y, right - left, 1.4 * size, WOOD_DARK);
    kit.box(pen, left, line - 1, right - left, 3 * size, INK);
    paintRug(pen, middle, floor + 18 * size, size);
    if (box.coats) return paintCoats(pen, middle + 152 * size, line - 78 * size, size);                                       // the page with her bag: nothing dark behind the book
    if (box.at) return paintWindow(pen, middle + 46 * size, line - 78 * size, size, top + 7);                                // a page has only a little wall
    paintWindow(pen, middle, line - 118 * size, size, top + 24);
    const hooks = Math.min(right - 52 * size, right - 26) - middle, high = Math.max(top + 92, line - 128 * size);
    if (box.upright || hooks > 170 * size) {                                                 // no room for coats behind the families? Then none
      paintCoats(pen, middle - hooks, high, size);
      paintCoats(pen, middle + hooks, high, size, 3);
    }
    paintNearYou(pen, box, size);
  }

  // Their shoes wait in a row, and her bag stands next to them. Only when nobody sits there.
  function paintNearYou(pen, box, size) {
    const { left, right, bottom, middle, upright } = box, { floor, spread, deep } = placesOf(box);
    const free = upright ? (bottom - floor) / size - 88 * deep : (middle - left) / size - 124 * spread - 20, small = Math.min(0.64, free / (upright ? 118 : 165));
    if (small < 0.3) return;
    drawBag(pen, left + size * (small * 104 + 8), bottom - 10 * size, size * small, 0, false);
    paintShoes(pen, right - 118 * size * small * 1.5, bottom - 12 * size, size * small * 1.5);
  }

  function paintShoes(pen, from, low, small) {
    ["#e2503f", "#4c86c6", "#f2b134", "#2f2a3a", "#e86a92"].forEach((color, i) => {
      const x = from + i * 21 * small, y = low - (i % 2) * 5 * small;
      for (const side of [0, 1]) {
        const at = x + side * 8 * small;
        kit.inked(pen, () => kit.roundBox(pen, at, y - 13 * small, 7 * small, 15 * small, 3.4 * small), color, 2.2 * small);
        kit.box(pen, at + 1.6 * small, y - 11 * small, 3.8 * small, 5 * small, INK);                 // you look into the shoe from above
        kit.box(pen, at + 1.6 * small, y - 3.6 * small, 3.8 * small, 1.4 * small, CREAM);
      }
    });
  }

  // The evening city. A few windows are lit out there, too.
  function paintWindow(pen, x, y, size, top) {
    const wide = 92 * size, tall = Math.min(116 * size, y + 62 * size - top), up = y + 62 * size - tall;
    pen.lineJoin = "round";
    kit.toy(pen, () => kit.roundBox(pen, x - wide / 2, up, wide, tall, 5 * size), EVENING, 4.5 * size, INK, () => {
      kit.box(pen, x - wide / 2, up + tall * 0.5, wide, tall * 0.5, "#6d5a94");
      kit.box(pen, x - wide / 2, up + tall * 0.72, wide, tall * 0.3, "#c98a8f");
      pen.fillStyle = "#fff2c4";
      pen.beginPath();
      for (const [dx, dy] of [[-34, 0.12], [-12, 0.24], [16, 0.1], [33, 0.3], [4, 0.38]]) kit.star(pen, x + dx * size, up + tall * dy, 4, 3.4 * size, 1.2 * size);
      pen.fill();
      for (const [dx, w, h] of [[-46, 22, 34], [-24, 16, 48], [-8, 24, 28], [16, 14, 56], [30, 20, 38]]) {
        kit.box(pen, x + dx * size, up + tall - h * size, w * size, h * size, "#2f2a55");
        for (let i = 0; i < 3; i++) if (kit.hash(dx + i, 7) > 0.3) kit.box(pen, x + (dx + 4 + (i % 2) * 7) * size, up + tall - (h - 6 - i * 9) * size, 3.4 * size, 4.4 * size, "#ffd66e");
      }
    });
    kit.box(pen, x - 1.6 * size, up, 3.2 * size, tall, INK);
    kit.box(pen, x - wide / 2, up + tall * 0.46, wide, 3.2 * size, INK);
    kit.inked(pen, () => kit.roundBox(pen, x - wide / 2 - 6 * size, up + tall - 2 * size, wide + 12 * size, 8 * size, 2 * size), "#fff0d2", 3 * size);
  }

  // Coats on hooks: people are staying a while.
  function paintCoats(pen, x, y, size, first = 0) {
    kit.inked(pen, () => kit.roundBox(pen, x - 36 * size, y - 4 * size, 72 * size, 8 * size, 3 * size), "#a9764a", 3 * size);
    ["#c8443c", "#3f8f5f", "#4c86c6", "#e9a23b", "#8a4f7d", "#3a5580"].slice(first, first + 3).forEach((color, i) => {
      const at = x + (i - 1) * 23 * size, small = i === 1 ? 0.72 : 1, long = 42 * size * small, wide = 9.5 * size * small;
      kit.toy(pen, () => {
        pen.moveTo(at - 3 * size, y + 2 * size);
        pen.lineTo(at + 3 * size, y + 2 * size);
        pen.quadraticCurveTo(at + wide, y + 8 * size, at + wide, y + long);
        pen.lineTo(at - wide, y + long);
        pen.quadraticCurveTo(at - wide, y + 8 * size, at - 3 * size, y + 2 * size);
        pen.closePath();
      }, color, 2.8 * size, INK, () => {
        kit.box(pen, at + 2 * size, y, 10 * size, long + 4, "rgba(43, 18, 48, .2)");
        kit.box(pen, at - 0.8 * size, y + 8 * size, 1.6 * size, long, "rgba(43, 18, 48, .5)");
      });
      kit.rivet(pen, at, y, 2.4 * size);
    });
  }

  function paintRug(pen, x, y, size) {
    for (const [wide, deep, color] of [[136, 60, "#b8483f"], [126, 54, "#f2c14e"], [118, 50, "#c95a4b"], [70, 30, "#d9735a"]]) {
      pen.beginPath();
      kit.oval(pen, x, y, wide * size, deep * size);
      pen.fillStyle = color;
      pen.fill();
      if (wide === 136) { pen.lineWidth = 3 * size; pen.strokeStyle = INK; pen.stroke(); }
    }
  }

  // ---------- the picture that moves ----------

  // close goes from 0 (everybody sits a bit away) to 3 (on her mat). turned is how long ago the last page turned.
  function drawStoryTime(brush, at, t, close, turned) {
    brush.save();
    brush.translate(at.middle, at.floor);
    brush.scale(at.size, at.size);
    brush.lineJoin = brush.lineCap = "round";
    kit.glow(brush, 0, -40, 170, WARM, 0.55);
    for (const one of at.families || FAMILIES) drawFamily(brush, one, at.spread, t);
    drawBigMat(brush);
    drawReader(brush, t, turned);
    const wow = Math.sin(Math.min(1, turned / 1.5) * Math.PI);                               // at every new page somebody throws their arms up
    KIDS.map((kid, i) => ({ kid, i, ...kidSpot(kid, i, close, at) })).sort((a, b) => a.y - b.y)
      .forEach(({ kid, i, x, y, hop }) => {
        brush.fillStyle = "rgba(43, 18, 48, .2)";
        brush.beginPath();
        kit.oval(brush, x, y, 19, 4);
        brush.fill();
        const up = wow > 0.02 && i % 3 === Math.ceil(close) % 3;
        drawPerson(brush, kid.look, up ? "reach" : "sit", x, y - hop, t + i * 0.7, { size: KID_SIZE, flip: x > 0, from: "sit", blend: up ? Math.min(1, wow * 1.4) : 1 });
      });
    brush.restore();
  }

  // Each page brings them one part of the way, in two small hops, one kid after the other.
  function kidSpot(kid, i, close, at) {
    const pages = Math.min(3, Math.floor(close)), part = Math.max(0, Math.min(1, (close - pages) * 1.5 - i * 0.07));
    const way = Math.min(1, (pages + part * part * (3 - 2 * part)) / 3), [x1, y1] = kid.from, [x2, y2] = kid.to;
    const fromX = x1 * at.spread, fromY = y1 * at.deep, toY = y2 * Math.max(0.78, at.deep);
    return { x: fromX + (x2 - fromX) * way, y: fromY + (toY - fromY) * way, hop: calmMotion ? 0 : Math.abs(Math.sin(part * Math.PI * 2)) * 5 };
  }

  function drawFamily(brush, one, spread, t) {
    const x = one.x * (0.35 + 0.65 * spread), y = -36;
    drawPerson(brush, one.look, one.pose, x, y, t + one.who, { size: 0.86, flip: one.x > 0 });
    brush.beginPath();                                                                         // a folding chair in front of them
    for (const [x1, y1, x2, y2] of [[-11, -44, -11, -22], [11, -44, 11, -22], [-12, -22, 10, 4], [12, -22, -10, 4]]) { brush.moveTo(x + x1, y + y1); brush.lineTo(x + x2, y + y2); }
    brush.lineWidth = 5.4;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.lineWidth = 2.4;
    brush.strokeStyle = "#c4c9d6";
    brush.stroke();
    kit.inked(brush, () => kit.roundBox(brush, x - 13, y - 46, 26, 10, 3), "#8fb3c9", 2.6);
    kit.inked(brush, () => kit.roundBox(brush, x - 14, y - 24, 28, 6, 3), "#8fb3c9", 2.6);
  }

  function drawBigMat(brush) {
    kit.toy(brush, () => kit.polygon(brush, [-76, -16, 76, -16, 94, 52, -94, 52]), "#17b890", 3.4, INK, () => {
      kit.box(brush, -96, 44, 192, 10, "rgba(43, 18, 48, .2)");
      kit.line(brush, -66, -12, 66, -12, 2, "rgba(255, 250, 220, .5)");
    });
  }

  // Her hands are together behind the book, so we only paint two thumbs on it.
  function drawReader(brush, t, turned) {
    drawPerson(brush, "you", "breathe", 0, 0, t, { face: "you" });
    drawBook(brush, 0, -8 - Math.sin(t * 1.3) * 0.5, turned);
  }

  // We only see the outside of her book: a small house and a star. What is inside is for the kids.
  function drawBook(brush, x, y, turned) {
    brush.save();
    brush.translate(x, y);
    const turn = Math.min(1, turned / 0.7);
    kit.inked(brush, () => kit.polygon(brush, [-23, -36, 0, -32, 23, -36, 23, -8, 0, -3, -23, -8]), "#fffaf0", 2.6);        // the pages peek out on top
    if (turn < 1) drawLeaf(brush, turn);
    kit.inked(brush, () => kit.polygon(brush, [-26, -33, 0, -29, 0, 0, -26, -5]), kit.darker(COVER, 0.14), 3);
    kit.toy(brush, () => kit.polygon(brush, [0, -29, 26, -33, 26, -5, 0, 0]), COVER, 3, INK, () => drawCover(brush, 13, -15));
    kit.inked(brush, () => kit.roundBox(brush, -2.4, -29.5, 4.8, 30, 2), kit.darker(COVER, 0.3), 2.2);
    for (const side of [-1, 1]) kit.inked(brush, () => kit.oval(brush, side * 26, -10, 4, 5), "#f0b78f", 2.4);                 // her thumbs
    brush.restore();
    if (turn < 1) drawSparks(brush, x, y - 40, turn);
  }

  function drawCover(brush, x, y) {
    kit.box(brush, x - 30, y + 6, 60, 30, "#5fa35a");
    kit.inked(brush, () => kit.polygon(brush, [x - 6, y + 9, x - 6, y + 1, x + 6, y + 1, x + 6, y + 9]), CREAM, 1.6);
    kit.inked(brush, () => kit.polygon(brush, [x - 9, y + 2, x, y - 6, x + 9, y + 2]), "#e2503f", 1.6);
    kit.box(brush, x - 1.6, y + 4, 3.2, 5, "#8a5a34");
    brush.beginPath();
    kit.star(brush, x + 6, y - 9, 5, 4.2, 1.9);
    brush.fillStyle = "#ffd23f";
    brush.fill();
  }

  // The page goes over the top, from one side to the other.
  function drawLeaf(brush, turn) {
    const angle = Math.PI * (1 - (1 - turn) * (1 - turn)), side = -Math.cos(angle) * 23, high = Math.sin(angle) * 26;
    kit.inked(brush, () => {
      brush.moveTo(0, -31);
      brush.quadraticCurveTo(side * 0.3, -40 - high * 0.9, side, -35 - high);
      brush.lineTo(side, -8 - high * 0.5);
      brush.lineTo(0, -4);
      brush.closePath();
    }, "#fff6e0", 2.4);
  }

  function drawSparks(brush, x, y, turn) {
    brush.save();
    brush.globalAlpha = 1 - turn;
    brush.fillStyle = "#ffe27a";
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI * (0.12 + i * 0.152), far = 12 + turn * (30 + (i % 3) * 9);
      brush.beginPath();
      kit.star(brush, x + Math.cos(angle) * far, y + Math.sin(angle) * far, 4, 5, 1.8, turn * 2);
      brush.fill();
    }
    brush.restore();
  }

  // ---------- the room ----------

  // One flick, one page. Does nobody flick? Then the big thumb comes early and shows it, turns this one page, and waits for you again.
  function turnTo(page) {
    return { hand: "move", move: "turnOut", patience: 7, say: HER.readIt + " Flick to turn the page.", done: room => turnPage(room, page) };
  }

  addRoom("parksStory", {
    chapter: "parks", name: "Story Time", music: "dusk", paper: true, smallName: true,
    start: () => ({ pages: 0, close: 0, turnedAt: -9 }),
    beats: [turnTo(1), turnTo(2), turnTo(3), { hand: "watch", seconds: 4.5, say: HER.readIt }],      // then everybody listens
    step(room, dt) {
      const { my } = room;
      my.close = Math.min(my.pages, my.close + dt * (my.pages - my.close > 1 ? 1.8 : 1.1));
    },
    draw(brush, room, t) {
      room.painted(brush, "parksRoom", paintRoom);
      drawStoryTime(brush, placesOf(room.box), t, room.my.close, room.time - room.my.turnedAt);
    }
  });

  function turnPage(room, page) {
    Object.assign(room.my, { pages: page, turnedAt: room.time });
    Sound.play("paper");
    if (page === 3) room.laterInRoom(1, () => Sound.play("heart"));                             // now they are all on her mat
  }


  // ============================================================
  //  THE PAGES AROUND THE ROOM
  // ============================================================

  function pageBox(wide, tall) {
    const size = tall / 198;
    return { left: 0, right: wide, top: 0, bottom: tall, at: { middle: wide / 2, floor: tall - 58 * size, size, spread: 1, deep: 0.7, families: [FAMILIES[1], FAMILIES[3]] } };
  }

  // Page 3 is the same room, a little later. They are all on her mat.
  function drawTogether(brush, wide, tall, t) {
    const box = pageBox(wide, tall);
    paintRoom(brush, box);
    drawStoryTime(brush, box.at, t, 3, 9);
  }

  // Page 1: the bag she carries everywhere, and something new in it.
  function drawBagPage(brush, wide, tall, t) {
    const box = { ...pageBox(wide, tall), coats: true };
    paintRoom(brush, box);
    kit.glow(brush, wide / 2, tall - 60, 120, WARM, 0.75);
    drawBag(brush, wide / 2, tall - 14, Math.min(tall / 158, wide / 176), t);                                                // on a phone the whole bag fits in, too
  }

  // It is the bag you packed for the shelter: blue cloth, two pockets with a star, and a yellow handle.
  function drawBag(brush, x, y, size, t, withBook = true) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineJoin = brush.lineCap = "round";
    brush.fillStyle = "rgba(43, 18, 48, .25)";
    brush.beginPath();
    kit.oval(brush, 4, 0, 78, 8);
    brush.fill();
    kit.inked(brush, () => kit.roundBox(brush, -67, -76, 134, 20, 7), kit.darker(DENIM, 0.42), 4);                             // it is open on top
    for (const [wide, color] of [[10, INK], [6, "#d9a441"]]) {
      brush.beginPath();
      brush.moveTo(-38, -70);
      brush.bezierCurveTo(-34, -124, 34, -124, 38, -70);
      brush.lineWidth = wide;
      brush.strokeStyle = color;
      brush.stroke();
    }
    for (const [dx, up, color, turn] of [[-45, 98, "#e4572e", -0.15], [-20, 108, "#17b890", -0.04]]) drawRolledMat(brush, dx, up, color, turn);
    if (withBook) drawBookInBag(brush, t);
    kit.toy(brush, () => {
      brush.moveTo(-68, -66);
      brush.quadraticCurveTo(0, -58, 68, -66);
      brush.quadraticCurveTo(76, -30, 71, -1);
      brush.lineTo(-71, -1);
      brush.quadraticCurveTo(-76, -30, -68, -66);
      brush.closePath();
    }, DENIM, 4.4, INK, () => {
      kit.box(brush, 48, -80, 40, 90, "rgba(43, 18, 48, .18)");
      kit.box(brush, -80, -70, 12, 80, kit.lighter(DENIM, 0.3));
    });
    drawStitches(brush, -60, -58, 60, -58);
    for (const side of [-1, 1]) drawPocket(brush, side * 33);
    brush.restore();
  }

  function drawPocket(brush, x) {
    kit.inked(brush, () => kit.roundBox(brush, x - 29, -46, 58, 38, 7), kit.lighter(DENIM, 0.16), 3.6);
    drawStitches(brush, x - 23, -39, x + 23, -39);
    brush.beginPath();
    kit.star(brush, x, -23, 5, 8, 3.7);
    brush.fillStyle = GOLD;
    brush.fill();
  }

  function drawStitches(brush, x1, y1, x2, y2) {
    brush.save();
    brush.setLineDash([5, 5]);
    kit.line(brush, x1, y1, x2, y2, 1.8, GOLD);
    brush.restore();
  }

  function drawBookInBag(brush, t) {
    brush.save();
    brush.translate(38, -76 - Math.max(0, Math.sin(t * 1.4)) * 2.5);
    brush.rotate(0.22);
    kit.inked(brush, () => kit.roundBox(brush, -17, -29, 40, 60, 2), "#fffaf0", 3);
    kit.toy(brush, () => kit.roundBox(brush, -21, -31, 40, 60, 3), COVER, 3.6, INK, () => { brush.translate(0, -12); brush.scale(1.5, 1.5); drawCover(brush, 0, 1); });
    brush.restore();
  }

  function drawRolledMat(brush, x, up, color, turn) {
    brush.save();
    brush.translate(x, -40);
    brush.rotate(turn);
    kit.toy(brush, () => kit.roundBox(brush, -11, 40 - up, 22, up, 4), color, 3.6, INK, () => kit.box(brush, 3, 30 - up, 9, up + 20, "rgba(43, 18, 48, .2)"));
    kit.inked(brush, () => kit.oval(brush, 0, 40 - up, 11, 5.4), kit.lighter(color, 0.25), 3.2);
    brush.beginPath();
    kit.oval(brush, 0, 40 - up, 5.4, 2.4);
    brush.lineWidth = 2;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.restore();
  }

  // The small picture on the string: a pole in the park with her poster on it.
  function picture(brush, wide, tall) {
    kit.box(brush, 0, 0, wide, tall, "#fbd9e0");
    brush.fillStyle = "#6fbf73";
    brush.beginPath();
    kit.oval(brush, wide / 2, tall * 1.12, wide * 0.85, tall * 0.36);
    brush.fill();
    brush.save();
    brush.translate(wide / 2, tall * 0.94);
    brush.scale(tall / 235, tall / 235);
    Carry.drawPole(brush, 0, 0);
    brush.translate(0, -124);
    brush.rotate(-0.09);
    brush.scale(1.5, 1.5);
    Carry.drawPoster(brush);
    brush.restore();
  }

  // ---------- the chapter ----------

  addChapter({
    id: "parks", name: "Parks and Schoolyards", year: "2023", picture,
    steps: [
      ["pages", BOOK.parks.pages],
      ["pack", "van"],
      ["level", "parks"],
      ["won", "parks"],
      ["run", () => News.hang(2)],                         // the parks tell this one in the level, at the second lantern
      ["pages", [{ words: HER.newBook, light: 0.3, crowd: 0, draw: drawBagPage, fly: [-110, 60], button: "Next" }]],
      ["room", "parksStory"],
      ["pages", [{ words: HER.yourHome, light: 0.3, crowd: 0, draw: drawTogether, fly: [-40, 66], button: "Next" }]],
      ["news", 3]
    ],
    things: { parks: [["carryVan", 235], ["parksMats", 0], ["parksBlankets", 0], ["parksShirts", 0], ["carrySnacks", 0], ["carryHands", 0], ...POLES] },
    // The van and the poles stand behind everybody, and the mats lie under everybody, so they are painted first.
    dress(world) {
      const under = g => ({ carryVan: 0, parksPole: 1, parksBlankets: 2, parksMats: 3 })[g.kind] ?? 4;
      world.gadgets.sort((a, b) => under(a) - under(b));
    },
    moments: { firstMat: "Take it home. It's yours.", firstPoster: "A poster! Now they know where we are." }
  });
})();
