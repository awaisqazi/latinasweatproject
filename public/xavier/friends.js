// ============================================================
//  FRIENDS: you are not alone in a level.
//
//  1. PASS THE LIGHT: two people, one phone, one light. You take
//  turns in a level. When a lantern lights up, the phone goes to
//  the other one, and the level goes on right there: the same
//  people, the same coins, the same clock. At the bell you both dance.
//  Here you find when the phone goes over, the lantern on the
//  page "Your turn!", and the dance. The page itself is in quick.js.
//
//  2. THE FRIEND WHO WAVES: on one card in Quick play a friend waves.
//  Tap it, and you run there together. The friend waits for you at
//  every lantern, and you ring the bell. High five! Then the friend
//  waves from another card. Who is it? Look at FRIENDS_AT in plugs.js.
//
//  Is this file not in index.html? Then you take turns as before,
//  and nobody waves.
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
  const HANGS_FLAT = { deep: 112, from: 0.3, to: 0.64, message: 34 };          // the same for the friend who waves, when you hold the phone sideways: not so deep, and between the big buttons (parts of the picture). message: so much higher when a message like "New sticker" is down there
  const { INK, inked, toy, line, oval, circle, polygon, roundBox } = Art.kit;
  const PASS_IT = "Pass it on!";
  const paid = {};      // the levels that gave you their coins already


  // ==========================================================
  //  1. PASS THE LIGHT
  // ==========================================================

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

  // About half as wide as the board is.
  function boardHalf(sign) { return Math.ceil(readable(15)) * (1 + Math.max(...signWords(sign.text).split("\n").map(line => line.length)) / 4); }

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
    comeRunning(world, h, { who: Quick.other(), wears: world.waits || {}, pays: pays ? PASS.coins : 0, from: PASS.from, beside: PASS.beside, seconds: PASS.seconds });
  }

  // from: so many steps behind you. A number under 0: in front of you.   beside: so far from you the way ends.   pays: the coins you get.
  function comeRunning(world, h, how) {
    world.gadgets.push({ kind: "runner", clock: 0, met: 0, x: h.x - how.from, y: h.y, ...how });
  }

  function highFive(world, g, h) {
    const middle = (g.x + h.x) / 2;
    g.met = g.clock;
    Sound.play("heart");
    burst(world, middle, h.y - 84, 14, ["#ffd23f", "#ff5d8f", "#ffffff", "#5ad1c0"]);
    const { x, y } = fiveSpot(world, h);
    say(world, x, y, "High five!");
    if (!g.pays) return;
    Sound.play("coin");
    say(world, x, y, "+" + g.pays);
  }

  // Under your feet, or over you. So it never lies on the poster next to the bell. (These two words fly up)
  // Sideways, with the friend who waves: in the soil, too, but between the big buttons. Over you hang the bell and Xochi.
  function fiveSpot(world, h) {
    if (lotsOfSoil()) return { x: h.x, y: h.y + HANGS.deep };
    return world.race ? flatSoil(h.x, h.y) : { x: h.x, y: h.y - 100 };
  }
  function flatSoil(x, floor) {
    const left = edgeOf(-1), wide = edgeOf(1) - left;
    return { x: between(left + wide * HANGS_FLAT.from, left + wide * HANGS_FLAT.to, x), y: floor + HANGS_FLAT.deep - (toastEnd ? HANGS_FLAT.message : 0) };
  }

  // The other one runs past you, turns around and looks at you. (Behind you flies Xochi.) With less motion they are just there.
  GADGETS.runner = {
    layer: "front",
    update(world, g, h) {
      const part = calmMotion ? 1 : Math.min(1, g.clock / g.seconds);
      g.x = h.x - g.from + (g.from + g.beside) * part;
      g.y = groundAt(world, g.x) ?? h.y;
      g.runs = part < 1;
      if (!g.runs && !g.met && h.onGround) highFive(world, g, h);
    },
    draw(ctx, g, t) {
      const { hat, over, bag } = g.wears, who = typeof Closet !== "undefined" ? Closet.dress(g.who) : g.who;
      ctx.save();
      ctx.translate(g.x, g.y);
      drawFriend(ctx, who, { ...actor(g.runs ? "run" : g.met ? "happy" : "stand", t), dir: (g.runs ? g.from > -g.beside : g.beside < 0) ? 1 : -1, hat, over, bag }, t);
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


  // ==========================================================
  //  2. THE FRIEND WHO WAVES
  // ==========================================================

  // Fun to change:
  const RUN = {
    tenth: 12, back: 40,                 // your run is written down every 12 tiny steps. 40 steps back, and the race clock stands still
    wait: 160,                           // so close to a lantern the friend likes to stand
    long: 450,                           // longer than this is a long way without a good place to stop
    lead: 300, near: 170,                // so far in front of you the friend stops and waves. And so close you have to come until they run on
    hurry: 3,                            // you were at the lantern first? Then the friend comes three times as fast
    close: 30, keepUp: 1.6,              // your first time in a level: is the friend farther behind you than this? Then they run faster, but never faster than keepUp. So you get to know each other
    known: 5,                            // and also in a level you know, until the friend has this number of FASTER. But not on the way to the bell: there everybody runs as they can
    wave: 0.5, again: 2,                 // seconds: so long they wave at somebody you woke up, and so long they do not do it again
    home: 600,                           // so close to the bell the friend only runs. People stand there in every level: a friend who stops for them comes too late, and you are always first. They wave when they are at the bell
    cut: 240, most: 900, far: 640,       // a jump in a line, the longest part, and the longest way in one tenth of a second
    slowest: 0.25, fastest: 1.3,         // of the line in runs.js. The friend never runs slower or faster than that
    down: 600,                           // steps in a second: so fast the friend comes down to the floor when they stop in a jump
    easier: 2,                           // the friend was at the bell first? Next time they are slower: so many numbers back in FASTER
    first: 25, second: 10,               // coins at the bell: you were there first, or the friend was
    rings: 500                           // so close to the bell you hear "You ring it!"
  };
  // How fast the friend is. 1 is as fast as you on your best run. You were at the bell first? Then the next number comes. The friend was? Then it goes back (RUN.easier).
  // One step up and two back: so everybody is first about two of three times, however fast they run. Counted with tools/race.js.
  const FASTER = [0.65, 0.75, 0.85, 0.95, 1.05, 1.15, 1.25];
  const RING_IT = "You ring it!";                 // the friend is at the bell already, and leaves it to you
  const AT_BELL = [104, -84, 60];                 // so far from the bell the friend waits. The first place that is free
  const AT_THIS_BELL = { graduation: 40, gala: -112, popups: -112, muralpark: -270 };      // here all of these are in front of the balloons, of Doña Meche or of the cart. So the friend has a place of their own. On Ribbon Day they wait in front of the big ribbon: you go through it first
  const FIVE_AT = { villita: 40 };                // the friend stands so far from you at the high five, if it is not PASS.beside. Here a pot with flowers is on each side of the bell
  const PERSON = 60;                              // at the high five nobody else stands so close to the friend
  const FREE = { mat: 60, box: 42, cactus: 60, spring: 60, sign: 56, lantern: 46, shy: 104, person: 66, thing: 50, up: 130 };      // so far away from these things the friend stops. A shy person needs room for what they wish

  const between = (least, most, number) => Math.max(least, Math.min(most, number));

  // ---------- your runs, and who waves next ----------

  // runs: your best run in each level, part by part.   waves: the level where the friend waves.   speed: which number of FASTER it is now
  // Two open tabs: of each part the faster one stays. The speed goes up and down, so there the last bell counts, not the larger number.
  const GOOD_LINE = /^-?\d{1,6},-?\d{1,6},[gaswd]\|(?:[0-9a-z]{4}[gaswd])+$/, LONGEST_LINE = 4600;
  addBox("friends", { runs: {}, waves: "", speed: 0 }, tidyFriends, { runs: fasterRuns });

  function tidyFriends(box) {
    const goodText = text => typeof text === "string" && text.length < LONGEST_LINE && GOOD_LINE.test(text) ? text : "";
    const goodRuns = Object.entries(box.runs).filter(([, run]) => kindOf(run) === "box" && Number.isFinite(run.mark) && Array.isArray(run.line));
    box.runs = Object.fromEntries(goodRuns.slice(0, 12).map(([id, { mark, line }]) => [id, { mark, line: line.slice(0, 6).map(goodText) }]));
    box.speed = wholeNumber(box.speed, FASTER.length - 1);
    return box;
  }

  function fasterRuns(theirs, mine) {
    return Object.fromEntries(Object.keys({ ...theirs, ...mine }).map(id => [id, fasterRun(theirs[id], mine[id])]));
  }
  // Is the level built in a new way (another mark)? Then the old run is no good any more.
  function fasterRun(old, run) {
    if (!old || !run || old.mark !== run.mark) return run || old;
    return { mark: run.mark, line: run.line.map((text, i) => [text, old.line[i]].filter(Boolean).sort((a, b) => a.length - b.length)[0] || "") };
  }

  // A friend waves from a level that you finished. Never where the story is hard.
  function levelsWithFriends() {
    const best = loadBest(), hasRun = id => typeof RUNS !== "undefined" && Boolean(RUNS[id]);
    return LEVELS.filter(({ id, order }) => order && best[id] && FRIENDS_AT[id] && !HARD_LEVELS.includes(id) && hasRun(id)).sort((a, b) => a.order - b.order);
  }
  // Where does somebody wave today, and who? null: nobody, because you finished no level yet.
  function waving() {
    const all = levelsWithFriends(), level = all.find(one => one.id === boxes.friends.waves) || all[0];
    return level ? { level, who: friendAt(level.id, chosenHero.id) } : null;
  }
  function nextToWave(id) {
    const all = levelsWithFriends().map(level => level.id);
    return all[(all.indexOf(id) + 1) % all.length] || "";
  }

  // Less motion: one picture stays for a whole second, then the other one comes.
  const calmTime = t => calmMotion ? Math.floor(t) % 2 * 0.3 : t;

  // The friend is painted once. It may take a moment, and nobody waits for it.
  let friend = { id: "", hero: null };
  function heroOf(id) {
    if (friend.id !== id) {
      letGo(friend);
      const one = friend = { id, hero: null };
      findHero(id).then(hero => { one.hero = hero; if (one !== friend) letGo(one); });
    }
    return friend.hero;
  }
  // A painted hero needs lots of room in a phone. Somebody else waves now? Then the old friend is not kept, only if it is you or the one who plays with you.
  function letGo({ id, hero }) { if (hero && ![chosenHero, Quick.other()].includes(hero)) delete builtPresets[id]; }

  // ---------- how they wave ----------

  // Most friends have long arms and wave with the pose "wave" (puppet.js). The arms of Chiqui and Abani are so short that the hand would lie on their own face.
  // So these two get a longer arm while they wave, and for the high five. It goes up behind the head, the hand is high over it, and the whole friend leans along.
  // hand, other: where the two hands are, in dots on the page of a puppet (400 by 400).   arm, palm: how thick and how big, and the same colors as in heroes.js
  const WAVES = {
    chiqui: { hand: [362, 42], other: [104, 306], arm: [14, "#dba66b"], palm: [18, "#ffd23f"] },
    abani: { hand: [350, 44], other: [140, 330], arm: [12, "#e3a144"], palm: [17, "#f6bd60"] }
  };
  const SWING = { fast: 9, wide: 26, lean: 0.05 };
  function drawFriend(brush, who, h, t) {
    const five = h.happy, own = (h.pose === "wave" || five) && WAVES[who.id];      // happy: the high five at the bell
    if (!own) return drawAnyHero(brush, who, h, t);
    const { hand: [x, y], other, arm, palm } = own, swing = Math.sin(t * SWING.fast);
    const paintArm = (b, dots) => { HeroKit.limb(b, dots, ...arm); HeroKit.hand(b, dots[4], dots[5], ...palm); };
    const hands = { front: [x + swing * SWING.wide, y + Math.abs(swing) * 10], back: other, frontOut: 0.8, up: true, body: (swing - 1) * SWING.lean, head: 0.05 };
    const hop = five ? Math.abs(Math.sin(t * 6)) : 0;      // the same hop as everybody else there (poseHappy in puppet.js)
    if (five) Object.assign(hands, { lift: hop * 50, legFront: -0.3 * hop, legBack: 0.3 * hop });
    drawAnyHero(brush, { ...who, bones: { paintArm } }, { ...h, pose: "wave", hands }, t);
  }

  // ---------- a run as a line of letters ----------

  // A point is [x, y, letter]. g: on the ground, a: in the air, s: a spin, w: winding up, d: a drill.
  // First comes the first point, then five letters for each step: two across, two down, and what you do.
  const two = number => (number + 648).toString(36).padStart(2, "0"), back = letters => parseInt(letters, 36) - 648;
  function pack(points) {
    const [[x, y, letter]] = points;
    return [x, y, letter] + "|" + points.slice(1).map((point, i) => two(point[0] - points[i][0]) + two(point[1] - points[i][1]) + point[2]).join("");
  }
  function unpack(text) {
    const [first, steps] = text.split("|"), [x, y, letter] = first.split(","), points = [[Number(x), Number(y), letter]];
    for (let i = 0; i < steps.length; i += 5) {
      const last = points[points.length - 1];
      points.push([last[0] + back(steps.slice(i, i + 2)), last[1] + back(steps.slice(i + 2, i + 4)), steps[i + 4]]);
    }
    return points;
  }
  const tenthsIn = text => (text.length - text.indexOf("|") - 1) / 5 + 1;

  // One number made of the whole level. Is one hole wider? Then it is another number, and old runs do not fit any more.
  function markOf(w) {
    const numbers = [w.length, w.bell.x, ...w.lanterns.map(one => one.x), ...w.pieces.flatMap(one => [one.x0, one.x1, one.y0]), ...w.platforms.map(one => one.w)];
    return numbers.reduce((sum, number) => (sum * 31 + Math.round(number)) % 1000003, 7);
  }

  // ---------- the race clock ----------
  // It stands still while you help somebody or go back for them. So waking people never costs you anything.
  // While it runs, your run is written down, one point every tenth of a second. A lantern begins a new part.

  // You rang the bell together, and then you tap "Play it again"? The friend waves from another card by now, but this time they still run with you.
  let onceMore = "";
  plugIn("go", (how, place) => { onceMore = scene !== "quick" && world && world.id === place.id && world.race && world.race.friend ? place.id : ""; });

  plugIn("ready", world => {
    const again = onceMore === world.id;
    onceMore = "";
    if (Quick.isTurns() || world.practice || world.warmup || world.extra) return;
    world.race = { mark: markOf(world), part: 0, parts: [], points: [], good: true, clock: 0, tick: 0, went: false, runs: false, far: hero.x, hero, x: hero.x, y: hero.y };
    const here = waving();
    if (again) comeAlong(world, friendAt(world.id, chosenHero.id));
    else if (here && here.level.id === world.id && !sits) comeAlong(world, here.who);
  });

  plugIn("step", (world, h, dt) => {
    const race = world.race;
    if (!race) return;
    if (world.won) return race.rang ? dance(world) : bellRang(world, h);
    if (race.hero !== h) beginAgain(world, h);
    else if (race.y - h.y > 100) youFell(world, h);              // nobody jumps that high in one tiny step: you fell, and now you are back at the edge
    Object.assign(race, { x: h.x, y: h.y, runs: !clockStands(world, h) });
    if (race.runs) writeDown(race, h, dt);
  });

  function clockStands(world, h) {
    const race = world.race, still = Math.abs(h.vx) < 8;
    race.went = race.went || !still;                             // you have not moved yet? Then nothing has begun
    return !race.went || h.hurtTime > 0 || h.x < race.far - RUN.back || still && (world.calmFor > 0 || somebodyAsks(world, h));
  }
  function somebodyAsks(world, h) {
    return world.gadgets.some(g => g.kind === "crowd" && Math.abs(g.x - h.x) < 500 && g.folks.some(one => one.wish && !one.waking && Math.abs(g.x + one.dx - h.x) < 230));
  }

  function writeDown(race, h, dt) {
    race.clock += dt * 10;
    race.far = Math.max(race.far, h.x);
    if (race.tick++ % RUN.tenth) return;
    const letter = h.drilling ? "d" : h.winding ? "w" : h.spinning ? "s" : h.onGround ? "g" : "a";
    race.points.push([Math.round(h.x), Math.round(h.y), letter]);
  }

  // The way into the hole is cut out: everything behind the edge where you stand now. Did Xochi carry you over it, or is nothing left? Then this part does not count.
  function youFell(world, h) {
    const race = world.race, hole = world.falls.find(one => Math.abs(one.x - race.x) < 300);
    const isLost = ([x, , letter]) => x > h.x || letter === "a";
    while (race.points.length && isLost(race.points[race.points.length - 1])) race.points.pop();
    race.far = h.x;
    if (hole && hole.times > 2 || !race.points.length) race.good = false;
  }

  // Your hearts were gone, and you go on from the last lantern. The friend comes back to it, too.
  function beginAgain(world, h) {
    Object.assign(world.race, { hero: h, good: false, points: [], far: h.x, went: false });
    if (world.race.friend) backToYou(world.race.friend);
  }

  plugIn("lantern", (world, lantern) => {
    if (!world.race) return;
    const number = world.lanterns.indexOf(lantern);
    if (number < world.race.part) return;                        // you went back for an old one
    endPart(world, number);
    if (world.race.friend) letsGoOn(world, world.race.friend, hero);
  });

  // number: which lantern. The bell is the one after the last lantern. You left one out? Then these parts do not count.
  function endPart(world, number) {
    const race = world.race, isNext = number === race.part, fine = isNext && race.good && !newNumbers();
    for (let i = race.part; i <= number; i++) race.parts[i] = "";
    if (fine && isWhole(race.points)) race.parts[number] = pack(race.points);
    Object.assign(race, { part: number + 1, points: [], good: true, tick: 0 });
  }
  function isWhole(points) {
    const isStep = (point, i) => !i || Math.abs(point[0] - points[i - 1][0]) < RUN.far && Math.abs(point[1] - points[i - 1][1]) < RUN.far;
    return points.length > 1 && points.length <= RUN.most && points.every(isStep);
  }
  // Somebody changed the numbers on the page with the sliders? With gravity like on the moon everybody flies.
  function newNumbers() { return SLIDERS.some(({ name }) => TWEAKS[name] !== FIRST_NUMBERS[name]); }

  // ---------- at the bell ----------

  function bellRang(world, h) {
    const { race } = world, g = race.friend, first = Boolean(g) && (!g.there || g.behind);
    Object.assign(race, { rang: true, first, faint: document.body.classList.contains("sliding") });
    endPart(world, world.lanterns.length);
    if (g) {
      world.gadgets = world.gadgets.filter(one => one !== g);
      world.words = world.words.filter(word => word.text !== RING_IT);      // you did. Now there is room for "High five!"
      const pays = first ? RUN.first : RUN.second, from = Math.min(h.x - g.spot.x, Math.max(260, h.x - view.x + 60));      // is the friend far away? Then they come in at the edge of the picture
      world.coinCount += pays;                                   // yours at once, also when you leave while you dance
      const beside = sideAtBell(world, h);
      if (heroOf(g.who)) comeRunning(world, h, { who: heroOf(g.who), wears: {}, pays, from, beside, seconds: between(0.4, 1.2, Math.abs(from) / 450) });
    }
    keepRuns(world, Boolean(g), first);
  }

  // Everything is saved once, right here. So nothing is written in the middle of a jump.
  function keepRuns(world, together, first) {
    const { mark, parts } = world.race, box = boxes.friends, { id } = world;
    hearBox("friends");
    if (parts.some(Boolean)) box.runs[id] = fasterRun(box.runs[id], { mark, line: parts });
    if (together) box.waves = nextToWave(id);
    if (together) box.speed = between(0, FASTER.length - 1, box.speed + (first ? 1 : -RUN.easier));
    keepBox("friends");
  }

  // On which side of you is room for the friend? In front of you, or behind you when somebody stands there or the level ends there.
  function sideAtBell(world, h) {
    const beside = FIVE_AT[world.id] || PASS.beside, isClose = x => thing => Math.abs(thing.x - x) < PERSON, isSomebody = g => /friend|meche|founder/i.test(g.kind);
    const isTaken = x => world.gadgets.some(g => g.kind === "crowd" ? g.folks.some(one => isClose(x)({ x: g.x + one.dx })) : isSomebody(g) && isClose(x)(g));
    return h.x + beside * 2 > world.length || isTaken(h.x + beside) && !isTaken(h.x - beside) ? -beside : beside;
  }

  // You dance with the friend: the big buttons step back. After the dance they are as they were before. You run alone? Then nobody touches them.
  // This plug never sleeps, so they are right in every level, in the Story and in Practice, too.
  function dance({ race }) {
    const { classList } = document.body;
    if (!race.friend) return;
    if (race.dances && !classList.contains("sliding")) race.faint = false;      // you pressed one of them just now (thumbs.js). So you use them
    race.dances = true;
    classList.add("sliding");
  }
  plugIn("bank", ({ race, both }) => {
    if (both) document.body.classList.remove("sliding");
    else if (race && race.friend && race.rang) document.body.classList.toggle("sliding", race.faint);
  });

  // ---------- the friend in the level ----------

  // line: the whole run of the friend (runs.js), all parts in one.   ends: the place in the line where each part ends.
  // rests: 0, or here the friend may stop. Then it says how far it is to the next good place.   waits: where the friend waits for you at each lantern, and at the bell.
  // at: where in the line the friend is now.   may: so far the race clock let them go.   off: so far under the line they are (comeDown)
  // there: the friend waits at the lantern or at the bell.   behind: you were in front of them when they came there. At the bell you are first then: that is what you saw
  // night: the dark part of a level (lightsOut in moments.js).   door: here the friend waits before it gets dark
  function comeAlong(world, who) {
    const g = { kind: "waver", who, x: hero.x, y: hero.y, clock: 0, part: 0, at: 0, run: 0, off: 0, waveFor: 0, sinceWave: 9, sincePass: 9, faceFor: 0, faceShows: 0, faceY: 0, shine: SHINE.time, stands: true, there: false, behind: false, isAhead: true };
    Object.assign(g, theWay(world));
    g.begins = g.fits ? Math.max(0, g.line.findIndex(([x]) => x >= hero.x + 70)) : 0;      // a bit in front of you
    g.at = g.may = g.begins;
    g.night = world.gadgets.find(one => one.kind === "lightsOut");
    g.door = g.night ? g.line.findLastIndex(([x], i) => x < g.night.from && g.rests[i]) : -1;
    g.spot = spotOnLine(world, g, 0);
    world.race.friend = g;
    g.pace = paceOf(world, g);
    world.gadgets.push(g);
    if (!g.fits) return;
    say(world, g.spot.x, g.spot.y - 96, "Let's run!");
    wordsOverSigns(world);
  }

  // Is the run not from this level any more? Then the friend stands at every lantern and at the bell, and waves you in.
  function theWay(world) {
    const run = RUNS[world.id], fits = run.mark === world.race.mark, bell = bellPlace(world);
    const parts = fits ? run.line.map(unpack) : [...world.lanterns.map(one => [[one.x - 60, groundAt(world, one.x - 60) ?? one.y, "g"]]), [[bell, groundAt(world, bell), "g"]]];
    const line = [], ends = [];
    for (const part of parts) { line.push(...part); ends.push(line.length - 1); }
    if (fits) walkOn(world, line, bell);
    const good = goodPlaces(world, line), more = goodPlaces(world, line, true);
    const waits = world.lanterns.map(({ x }, i) => fits ? placeNear(line, [good, more], x, ends[i - 1] || 0, ends[i + 1]) : i);
    return { fits, line, ends, rests: waysToNext(line, good, more), waits: [...waits, line.length - 1] };
  }

  // The run ends at the rope of the bell. From there the friend walks on to their own place, or stops there before the bell. The bell is for you.
  function walkOn(world, line, to) {
    while (line[line.length - 1][0] > to + 36) line.pop();
    for (let [x, y] = line[line.length - 1]; Math.abs(to - x) > 1; line.push([x, y, "g"])) {
      x += between(-36, 36, to - x);
      y = groundAt(world, x) ?? y;
    }
  }
  function bellPlace(world) {
    if (AT_THIS_BELL[world.id]) return world.bell.x + AT_THIS_BELL[world.id];
    const { x } = world.bell, free = far => groundAt(world, x + far) !== null && isFree(world, x + far, groundAt(world, x + far));
    return x + (AT_BELL.find(free) || AT_BELL[0]);
  }

  // near: only what counts the most. A pile of leaves is fine then.
  function isFree(world, x, y, near) {
    const close = far => thing => Math.abs(thing.x + (thing.w || 0) / 2 - x) < far + (thing.w || 0) / 2 && Math.abs(thing.y - y) < FREE.up;
    const isThing = g => !["crowd", "friend", "waver"].includes(g.kind) && !/floor|paint|paving|sidewalk|runway/i.test(g.kind);      // paint on the floor is fine
    const isShy = g => g.kind === "crowd" && g.folks.some(one => one.wish && close(FREE.shy)({ x: g.x + one.dx, y: g.y }));
    return !(world.marbles.some(close(FREE.mat)) || world.powers.some(close(FREE.mat)) || world.pinatas.some(close(FREE.mat))
      || world.boxes.some(close(FREE.box)) || world.cacti.some(close(FREE.cactus)) || world.springs.some(close(FREE.spring)) || world.signs.some(close(FREE.sign)) || world.lanterns.some(close(FREE.lantern))
      || world.gadgets.some(g => isShy(g) || g.kind === "friend" && close(FREE.person)(g) || !near && isThing(g) && close(FREE.thing)(g)));
  }

  // Where may the friend stop? true or false for each point of the line. In the middle of a jump they come down first.
  function goodPlaces(world, line, near) {
    const isEdge = x => groundAt(world, x - 34) === null || groundAt(world, x + 34) === null;
    const isGood = ([x, y, letter]) => {
      const floor = groundAt(world, x), high = floor - y;
      return floor !== null && !isEdge(x) && high > -10 && high < (letter === "g" ? 10 : near ? 300 : 200) && isFree(world, x, floor, near);
    };
    return line.map(isGood);
  }
  // For each point of the line: 0, or the friend may stop here, and then it says how far it is to the next place like that.
  // Is that very far (RUN.long)? Then on this way they may also stop where some small thing stands. So they do not run away from you.
  function waysToNext(line, good, more) {
    const next = (places, i) => { const n = places.indexOf(true, i + 1); return n < 0 ? line.length - 1 : n; }, far = (i, n) => line[n][0] - line[i][0];
    let from = 0;
    const places = line.map((_, i) => {
      if (good[i]) from = i;
      return good[i] || more[i] && far(from, next(good, i)) > RUN.long;
    });
    return line.map((_, i) => places[i] ? Math.max(1, far(i, next(places, i))) : 0);
  }
  // The good place that is closest to the lantern at x. Is it far away? Then the friend takes a place where some small thing stands. (from, to: only this piece of the line)
  function placeNear(line, [good, more], x, from, to) {
    const far = i => Math.abs(line[i][0] - x), closest = list => line.map((_, i) => i).filter(i => i > from && i < to && list[i]).sort((a, b) => far(a) - far(b))[0];
    const [best, second] = [good, more].map(closest);
    if (second === undefined) return line.findIndex(point => point[0] >= x - 60);
    return best !== undefined && far(best) < RUN.wait ? best : second;
  }

  // How fast? As fast as you on your best run here, part by part. You were never here? Then slowly to the first lantern, and from there like you today. And they stay close (keepUp).
  function paceOf(world, g) {
    const { part, clock, mark } = world.race, saved = boxes.friends.runs[world.id], yours = saved && saved.mark === mark && saved.line[part];
    const start = part ? g.ends[part - 1] : 0, step = FASTER[boxes.friends.speed];
    g.isNew = !yours || boxes.friends.speed < RUN.known && part < world.lanterns.length;
    if (yours) return between(RUN.slowest, RUN.fastest, (g.ends[part] - start) / tenthsIn(yours) * step);
    return part ? between(RUN.slowest, RUN.fastest, start / clock * step) : 0.6;
  }

  // When you hold the phone sideways, the friend is small. So at the start and after each lantern a ring of light goes with them for a moment. Not when they are close to you: then it would lie on your face.
  const SHINE = { time: 1.4, up: 32, wide: 44, color: "255, 250, 225" };
  function isSideways() { return view.sky + view.soil < 100 && view.scale < 1; }      // no sky and no soil around the picture, and everything is small
  function drawShine(ctx, { spot, shine, night }) {
    const y = spot.y - SHINE.up, strong = Math.min(1, shine * 2, (Math.abs(spot.x - hero.x) - SHINE.wide) / 30);
    if (!isSideways() || strong <= 0 || night && night.dark && night.open < 1) return;      // Pop-Up Weeks: in the dark only the neighbors have lights
    Art.kit.glow(ctx, spot.x, y, SHINE.wide * 1.5, SHINE.color, strong);
    ctx.strokeStyle = "rgba(" + SHINE.color + ", " + strong + ")";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(spot.x, y, SHINE.wide, 0, 7);
    ctx.stroke();
  }

  GADGETS.waver = {
    // While the friend stands, coins are painted over them, so you see every coin. While they run, you see the friend. In the dark you always see the people with the lights first.
    get layer() { const { friend: g } = world.race; return isDark(g) || g.stands && !outside(g.spot.x) ? "back" : "front"; },
    update(world, g, h, dt) {
      if (!world.race || world.won) return;
      Object.assign(g, { x: h.x, y: h.y });                      // so that this is always drawn, also when only the face is in the picture. Where the friend really is: g.spot
      const moved = dt ? walk(world, g, h, dt) : 0, wasAhead = g.isAhead;
      g.stands = !moved;
      comeDown(world, g, dt);
      g.spot = spotOnLine(world, g, dt ? moved / dt / 10 : 0);
      g.run += Math.abs(g.spot.vx) * dt * 0.045;
      g.sinceWave += dt;
      g.sincePass += dt;
      moveFace(world, g, dt);
      if (world.race.went && !g.faceFor) g.shine -= dt;
      g.isAhead = g.spot.x > h.x;
      if (g.isAhead !== wasAhead && g.sincePass > 3) { g.sincePass = 0; Sound.play("pop"); }      // one of you ran past the other
      if (g.there && g.part === world.lanterns.length && !g.told && !g.behind && g.spot.x - h.x < RUN.rings) leaveTheBell(world, g);
    },
    draw(ctx, g, t) {
      const who = heroOf(g.who), side = outside(g.spot.x);
      if (!who) return;
      if (side) return staysOut(g) ? null : drawFaceAtEdge(ctx, who, g, side, t);
      drawShine(ctx, g);
      ctx.save();
      ctx.translate(g.spot.x, g.spot.y - (g.stands ? 3 : 0));
      drawFriend(ctx, who, poseOf(g, g.stands ? calmTime(t) : t), g.stands ? calmTime(t) : t);
      ctx.restore();
      wishesOnTop(ctx, g.spot, t);
    }
  };

  // The friend jumps past somebody who asks for something, like "Stay?". The bubble is painted once more, over the friend. So you can always read it.
  function wishesOnTop(ctx, { x, y }, t) {
    for (const crowd of world.gadgets) if (crowd.kind === "crowd") for (const one of crowd.folks) {
      const at = crowd.x + one.dx, wish = seesWish(one, at) && wishPlace(at, crowd.y - one.up);
      if (wish && Math.abs(wish.x - x) < 50 * wish.bigger + 44 && Math.abs(wish.y - y + 40) < 100 && asksForAll(crowd, one)) drawCrowdWish(ctx, one, at, crowd.y - one.up, t);
    }
  }

  // "You ring it!" As soon as all of the words fit in the picture. In the soil: over the friend hang the bell and Xochi.
  function leaveTheBell(world, g) {
    const x = Math.min(g.spot.x, world.bell.x);
    if (x + 64 > view.x + view.w) return;
    g.told = true;
    const spot = lotsOfSoil() ? { x, y: g.spot.y + HANGS.deep } : flatSoil(x, g.spot.y);
    say(world, spot.x, spot.y, RING_IT);
  }

  // Pop-Up Weeks has a dark part, and there it is about you, Xochi and the neighbors who come with their lights.
  // So the friend waits where the dark begins, without a face at the edge. When you are past the third neighbor, they come in behind you, too.
  function staysOut({ night, at, door }) {
    if (!night || at > door || night.open) return false;
    const third = night.people[2];
    return hero.x < (third ? third.home : night.to);
  }
  function isDark({ night }) { return Boolean(night) && night.dark > 0.1 && night.open < 1; }

  // Gives back how far the friend goes in this tiny step. 0: they stand and wave.
  function walk(world, g, h, dt) {
    const { race } = world, isOut = staysOut(g), goal = isOut ? Math.min(g.door, g.waits[g.part]) : g.waits[g.part], pace = (g.isNew ? keepUp(g, h) : g.pace) * 10 * dt, last = g.part ? g.ends[g.part - 1] : 0, hurries = g.at < last && g.spot.x < h.x;
    if (race.runs) g.may = Math.min(g.at + 1, g.may + pace);     // while the friend stands and waves, nothing is saved up
    if (g.at === g.door && !isOut) comeIn(g, view.x - 60);
    if (g.at >= goal) {
      if (!g.there) g.behind = placeOnLine(g).x < h.x + 5;       // side by side? Then it counts for you
      g.there = goal === g.waits[g.part];
      return 0;
    }
    if (!race.went) return 0;                                    // you stand at the start. So does the friend
    if (!g.fits && !outside(g.spot.x)) return 0;
    const from = g.at;
    if (hurries) {
      g.at = g.may = Math.min(last, g.at + Math.max(1.3, g.pace * RUN.hurry) * 10 * dt);
      return g.at - from;
    }
    const ahead = g.spot.x - h.x, point = Math.round(g.at), toNext = Math.abs(g.at - point) <= pace && point < goal - 3 ? g.rests[point] : 0;
    g.looks = ahead > (g.looks ? RUN.near : Math.max(RUN.near, RUN.lead - toNext));
    if (!g.stands && g.sinceWave > 1) g.waveFor = 0;             // no good place came in time. Then it is too late to wave
    if (toNext && (g.looks || g.waveFor > 0 || g.at > g.may + 0.01)) {
      g.waveFor -= dt;
      g.at = point;
      if (g.looks) g.may = g.at;
      return 0;
    }
    g.at = Math.min(goal, g.at + pace);
    return g.at - from;
  }

  // Your first time here: the friend stays close behind you. The farther behind, the faster. You stop, and they run on in front of you.
  function keepUp(g, h) { return between(g.pace, RUN.keepUp, g.pace + (h.x - g.spot.x - RUN.close) / 100); }

  // The lantern is lit, and off you both go. Is the friend far behind? Then they are at the edge of the picture already.
  function letsGoOn(world, g, h) {
    g.part = world.race.part;
    g.there = false;
    g.shine = SHINE.time;
    g.pace = paceOf(world, g);
    comeIn(g, Math.min(h.x - RUN.lead, view.x - 60));
  }
  // The friend is farther behind than x? Then they go on from there.
  function comeIn(g, x) {
    if (g.fits && g.spot.x < x) g.at = Math.max(g.at, g.line.findIndex(point => point[0] >= x));
    g.may = g.at;
  }
  function backToYou(g) {
    g.at = g.may = g.part ? g.waits[g.part - 1] : g.begins;
    g.there = g.looks = false;
  }

  // Somebody woke up! The friend waves at them, too.
  plugIn("woke", (world, g, one) => {
    const pal = world.race && world.race.friend;
    if (!pal || world.won || pal.sinceWave < RUN.again || outside(pal.spot.x) || world.bell.x - pal.spot.x < RUN.home) return;
    Object.assign(pal, { waveFor: RUN.wave, sinceWave: 0, looksAt: g.x + one.dx });
  });

  // Where on the line? x, y: the place.   vx, vy: how fast the line goes there, in a tenth of a second
  function placeOnLine({ line, at }) {
    const i = between(0, line.length - 1, Math.floor(at)), [x0, y0, letter] = line[i], [x1, y1] = line[i + 1] || line[i];
    const part = Math.abs(x1 - x0) > RUN.cut ? 0 : at - i;
    return { x: x0 + (x1 - x0) * part, y: y0 + (y1 - y0) * part, vx: x1 - x0, vy: y1 - y0, letter };
  }

  // The line may be high up in a jump. A friend who stands comes down from it to the floor, and a friend who runs on goes up to it again.
  // Always bit by bit (RUN.down), also where the floor ends. So the friend never flicks up or down. Is the line only a bit over the floor? Then their feet stay on the floor.
  function comeDown(world, g, dt) {
    const { x, y, letter } = placeOnLine(g), floor = groundAt(world, x), onFloor = floor !== null && (g.stands || floor - y < 12 && !inJump(letter));
    g.off += between(-RUN.down * dt, RUN.down * dt, (onFloor ? floor - y : 0) - g.off);
  }
  const inJump = letter => letter === "a" || letter === "d";

  // speed: how fast the friend goes right now, 1 is as in the line.
  function spotOnLine(world, g, speed) {
    const { x, y, vx, vy, letter } = placeOnLine(g), floor = groundAt(world, x), high = floor === null ? 99 : Math.max(0, floor - y - g.off);
    const onFloor = high < 4 && (g.stands || !inJump(letter));
    return { x, y: onFloor ? floor : floor === null ? y + g.off : floor - high, vx: vx * 10 * speed, vy: vy * 10 * speed, letter, onGround: onFloor || letter === "g", angle: onFloor ? Math.atan(slopeAt(world, x)) : 0 };
  }

  function poseOf(g, t) {
    const { x, vx, vy, letter, onGround, angle } = g.spot, look = g.waveFor > 0 ? g.looksAt : hero.x;
    if (g.stands && onGround) return { ...actor("stand", t), pose: "wave", dir: look < x ? -1 : 1 };
    return { ...actor("stand", t), vx, vy, onGround, angle, run: g.run, spinning: letter === "s" && !onGround, drilling: letter === "d", dir: vx < -20 ? -1 : 1 };
  }

  // -1: left of the picture. 1: right of it. 0: you see them. (The camera leans in, so you see a bit less.)
  const edgeOf = side => hero.x + (view.x + (side < 0 ? 0 : view.w) - hero.x) / view.zoom;
  function outside(x) { return x < edgeOf(-1) - 10 ? -1 : x > edgeOf(1) + 10 ? 1 : 0; }

  // The face is a bit higher than the friend is, and it glides there. So it is over the heads of the people, and never under the big buttons for your thumbs.
  const FACE = { up: 110, low: 0.53, foot: 0.65, deep: 0.74, air: 10, fades: 6 };      // so high over the ground, and never lower than so much of the picture. foot: on the left the big buttons are not so high. So under a sign or under Xochi the face may go down until its lower edge is here. deep: the same when you do not hold a phone sideways. air: between the face and a sign or a bubble. fades: so fast it comes and goes
  // How far down your numbers go in the picture (drawScore in game.js). left: hearts, coins, who is awake, and the row of your powers. That row is always kept free, so the face does not jump when you find one. right: your mats and the time
  const NUMBERS = { left: 190, right: 90 };
  const faceSize = () => Math.max(28, 22 / view.scale), ringSize = () => faceSize() * 1.11;      // never smaller than a finger. And with the dark ring around it
  const faceAt = side => edgeOf(side) - side * (faceSize() + 16);
  function moveFace(world, g, dt) {
    const side = outside(g.spot.x);
    g.faceFor = side ? g.faceFor + dt : 0;
    if (!side) return g.faceShows = 0;
    const top = underNumbers(side), low = Math.max(top, view.y + view.h * FACE.low - 20), end = side < 0 ? Math.max(low, view.y + view.h * (isSideways() ? FACE.foot : FACE.deep) - ringSize()) : low, was = g.faceShows > 0 ? g.faceY : null;
    const goal = freePlace(world, faceAt(side), between(Math.max(top, view.y + 190), low, g.spot.y - FACE.up), top, end, was);
    g.faceShows = between(0, 1, g.faceShows + (goal === null ? -dt : dt) * FACE.fades);
    if (was === null) g.faceY = goal;
    else g.faceY = between(top, end, was + ((goal ?? was) - was) * Math.min(1, dt * 8));
  }
  // Your numbers stand still on the glass, but the camera leans in (leanIn in game.js). Here the middle of the face is right under them.
  function underNumbers(side) {
    const middle = hero.y - 60, end = view.y - view.sky + view.notch + (side < 0 ? NUMBERS.left : NUMBERS.right);
    return middle + (end - middle) / view.zoom + ringSize() + 4;
  }
  // Nobody hides behind Xochi, and you can always read a wooden sign and the bubble of a shy person. So the face goes over them or under them, to the place that is closer.
  // Is there no room between them, your numbers and the big buttons? Then it gives back null, and the face is away for that moment.
  function freePlace(world, x, wanted, top, low, now) {
    const taken = inTheWay(world, x), isFree = y => y >= top && y <= low && !taken.some(([from, to]) => y > from && y < to), far = y => Math.abs(y - (now ?? wanted));
    if (isFree(wanted)) return wanted;
    return taken.flat().filter(isFree).sort((a, b) => far(a) - far(b))[0] ?? null;
  }
  // Each one is [from, to]: is the middle of the face between them, then it hides something.
  function inTheWay(world, x) {
    const size = faceSize(), over = size + FACE.air, list = [];
    if (Math.abs(x - buddy.x) < 70) list.push([buddy.y - 68, buddy.y + 68]);
    for (const sign of world.signs) if (Math.abs(sign.x - x) < boardHalf(sign) + size) list.push([boardTop(sign) - over, sign.y - SIGN.foot + over]);
    for (const crowd of world.gadgets) if (crowd.kind === "crowd") for (const one of crowd.folks) {
      const wish = seesWish(one, crowd.x + one.dx) && wishPlace(crowd.x + one.dx, crowd.y - one.up);
      if (wish && Math.abs(wish.x - x) < 50 * wish.bigger + size) list.push([wish.y - 17 * wish.bigger - over, crowd.y + 30]);
    }
    return list;
  }

  function drawFaceAtEdge(ctx, who, g, side, t) {
    if (!g.faceShows) return;
    ctx.save();
    ctx.globalAlpha = g.faceShows;
    drawFace(ctx, who, faceAt(side), Math.max(underNumbers(side), g.faceY), faceSize(), side, g.stands || calmMotion ? "wave" : "run", calmTime(t));
    ctx.restore();
  }

  // A round face with a small arrow. side: where the arrow points.
  function drawFace(brush, who, x, y, size, side, action, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size / 28, size / 28);
    brush.lineJoin = "round";
    inked(brush, () => polygon(brush, [side * 43, 0, side * 24, -14, side * 24, 14]), "#ffd23f", 5, INK);
    inked(brush, () => circle(brush, 0, 0, 28), "#fff4e1", 6, INK);
    brush.beginPath();
    circle(brush, 0, 0, 27);
    brush.clip();
    brush.translate(0, 25);
    brush.scale(50 / (who.size || 64), 50 / (who.size || 64));
    drawFriend(brush, who, action === "run" ? actor("run", t) : { ...actor("stand", t), pose: "wave", dir: -side }, t);
    brush.restore();
  }

  // ---------- the friend on the page of Quick play ----------

  // The page is painted again and again, and each time it comes through here (the plug "card", quick.js).
  let here = null, sits = false;                                 // where somebody waves today. sits: you tapped the friend in the big picture. Then they stay here, and you run alone
  let small = null, face = null, seat = null, firstCard = null;  // the friend on the card, the round face at the end of the row, and the button over the friend in the big picture
  let heard = "";                                                // boxes.friends.waves, when we looked the last time. Did you ring a bell in another tab? Then it is another one
  const IN_PICTURE = { floor: 22, x: 0.8, between: 0.45, veryFlat: 0.465, tall: 130, small: 104, part: 0.38, room: 80, up: 10 };      // where the friend stands in the big picture, and how tall. between: is there less room than this in front of the place? Then between you and the place. part: never more than this much of the picture, so no hand is ever over your face
  const IN_THIS_PICTURE = { graduation: 0.67, muralpark: 0.4 };  // between, for places where something nice would be behind the friend: a candle, somebody who cheers. At Graduation Night there is room in front of the big paper, and you still see its star
  const VERY_FLAT_HERE = { villita: 0.51, studio: 0.505, gala: 0.51, sweatfest: 0.52, popups: 0.49, muralpark: 0.49 };      // the same, instead of veryFlat. In a very flat picture you stand close to the friend. Here a long arm would reach your face, also when you dance

  plugIn("card", (brush, place, room) => {
    if (!small) makeButtons();
    const row = document.getElementById("quickWhere");
    const isNew = row.firstChild !== firstCard || boxes.friends.waves !== heard;      // the page was opened just now, or the friend went to another card
    if (isNew) { firstCard = row.firstChild; heard = boxes.friends.waves; here = waving(); sits = false; }
    const card = here && row.querySelector(`[data-place="${here.level.id}"]`), who = card && heroOf(friendAt(here.level.id, chosenHero.id)), t = calmTime(clock);
    if (isNew) showTheCard(row, card);
    if (who) waveOnCard(card, who, t); else leaveCard();
    pointToCard(row, who && card, who, t);
    const comes = Boolean(who) && place.id === here.level.id && boxes.quick.how === "play";
    seat.hidden = !comes;
    if (comes) drawInPicture(brush, room + 28, who, t);
  });

  function makeButtons() {
    const canvas = () => Object.assign(document.createElement("canvas"), { width: 144, height: 144 }), button = (id, action) => {
      const one = document.createElement("button");
      one.id = id;
      one.onclick = () => { Sound.unlock(); action(); };
      return one;
    };
    small = canvas();
    small.className = "waves";
    face = button("quickWaves", goToFriend);
    face.append(canvas());
    face.onfocus = walkPast;
    listenAfterFace(document.getElementById("quickWhere"));
    seat = button("quickFriend", () => { sits = !sits; Sound.play("pop"); });
    document.getElementById("quickWhere").after(face);
    document.getElementById("quickPicture").after(seat);
    document.head.append(Object.assign(document.createElement("style"), { textContent: LOOK }));
  }
  function nameIt(one, words) { if (one.getAttribute("aria-label") !== words) one.setAttribute("aria-label", words); }

  // A small friend in the corner of the card. A tap goes right through, so it still means the card.
  function leaveCard() {
    if (small.parentNode) nameIt(small.parentNode, small.parentNode.querySelector("span").textContent);
    small.remove();
  }
  function waveOnCard(card, who, t) {
    if (small.parentNode !== card) { leaveCard(); card.append(small); }
    nameIt(card, here.level.name + ". " + who.name + " is waving.");
    const picture = card.firstChild, top = picture.offsetTop + picture.offsetHeight - small.offsetHeight + 2 + "px";
    if (small.style.top !== top) small.style.top = top;
    const brush = small.getContext("2d");
    brush.clearRect(0, 0, 144, 144);
    brush.save();
    brush.translate(60, 138);
    brush.scale(118 / (who.size || 64), 118 / (who.size || 64));
    drawFriend(brush, who, { ...actor("stand", t), pose: "wave" }, t);
    brush.restore();
  }

  // On a phone you see only three cards. Is the friend not one of them, or only half of them? Then a round face at the end of the row shows the way.
  // It never lies on a card where the story is hard (HARD_LEVELS in plugs.js). There it is away until you slide the row on.
  const ROUND = { wide: 64, edge: 2, air: 6, friend: [4, 46] };      // friend: where on the card the small friend begins, and how wide they are. wide: less than half a card, so the middle of the card under it stays free for a finger. air: so far it stays away from a hard card
  function pointToCard(row, card, who, t) {
    const side = endOfRow(row, card);
    face.hidden = !side || Boolean(hardCard(row, side));
    small.style.visibility = face.hidden ? "" : "hidden";        // you never see two of them
    if (face.hidden) return;
    nameIt(face, who.name + " is waving. Go there.");
    const page = face.parentNode.getBoundingClientRect(), top = card.getBoundingClientRect().top + (card.firstChild.offsetHeight - ROUND.wide) / 2;      // on the pictures of the cards, so you can read their names
    Object.assign(face.style, { left: faceLeft(row, side) - page.left + "px", top: top - page.top + "px" });
    const brush = face.firstChild.getContext("2d");
    brush.clearRect(0, 0, 144, 144);
    drawFace(brush, who, 72 - side * 12, 72, 55, side, "wave", t);
  }
  // Where is the small friend on the card? -1: farther left than you can see. 1: farther right. 0: you see all of them, or there is no card.
  function endOfRow(row, card) {
    if (!card || isGrid(row)) return 0;
    const from = row.getBoundingClientRect(), left = card.getBoundingClientRect().left + ROUND.friend[0], right = left + ROUND.friend[1];
    return left < from.left ? -1 : right > from.right ? 1 : 0;
  }
  function isGrid(row) { return row.scrollWidth <= row.clientWidth; }      // on a tablet the cards stand in lines, and you slide them up and down
  // Where the round face begins, from the left edge of the glass.
  function faceLeft(row, side) {
    const from = row.getBoundingClientRect(), page = face.parentNode.getBoundingClientRect();
    return side < 0 ? Math.max(from.left, page.left) + ROUND.edge : Math.min(from.right, page.right) - ROUND.wide - ROUND.edge;
  }
  // The hard card under the round face. Nothing: there is none.
  function hardCard(row, side) {
    const left = faceLeft(row, side) - ROUND.air, right = left + ROUND.wide + ROUND.air * 2;
    return HARD_LEVELS.map(id => row.querySelector(`[data-place="${id}"]`)).find(card => card && card.getBoundingClientRect().left < right && card.getBoundingClientRect().right > left);
  }
  // The page opens, and right where the round face belongs is a hard card? Then the row starts a little farther on, or a little before. So you still see where the friend waves.
  // Of these two it takes the one where you see more of the card that you picked.
  function makeRoomForFace(row, card) {
    const side = endOfRow(row, card), hard = side && hardCard(row, side);
    if (!hard) return;
    const box = hard.getBoundingClientRect(), left = faceLeft(row, side) - ROUND.air, right = left + ROUND.wide + ROUND.air * 2;
    const starts = [row.scrollLeft + Math.ceil(box.right - left) + 1, row.scrollLeft - Math.ceil(right - box.left) - 1];
    if (side < 0) starts.reverse();                              // both are the same good? Then farther on, to the friend
    const cut = starts.map(start => { row.scrollLeft = start; return hardCard(row, side) ? 999 : cutOff(row, row.querySelector(".on")); });
    row.scrollLeft = starts[cut[1] < cut[0] ? 1 : 0];
  }
  // How much of this card is outside of the row?
  function cutOff(row, card) {
    const from = row.getBoundingClientRect(), box = card ? card.getBoundingClientRect() : from;
    return Math.max(0, from.left - box.left, box.right - from.right);
  }
  // The page opens. On a tablet the lines slide until you see the friend.
  function showTheCard(row, card) {
    if (!card || !isGrid(row)) return makeRoomForFace(row, card);
    const { offsetTop: top, offsetHeight: tall } = card;
    row.scrollTop = between(top + tall + ROUND.air - row.clientHeight, top - ROUND.air, row.scrollTop);
  }

  // Which way does the ring walk right now? "ArrowLeft", "ArrowUp"... "Tab" goes from button to button. No key is down? Then it is the stick of a controller.
  let keyDown = "";
  addEventListener("keydown", event => { keyDown = event.key; }, true);
  addEventListener("keyup", () => { keyDown = ""; }, true);
  function goesUp() {
    const pad = !keyDown && navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
    return keyDown === "ArrowUp" || Boolean(pad) && (pad.axes[1] < -0.4 || pad.buttons[12] && pad.buttons[12].pressed);
  }

  // With the arrow keys you walk from card to card, and the round face lies on one of them. Then you walk past it, to the next card, or up to the heroes. The card of the friend comes anyway.
  // With the Tab key the ring stays on the round face, and the next Tab goes on to Play.
  function walkPast({ relatedTarget: card }) {
    if (!card || card.parentNode.id !== "quickWhere" || keyDown === "Tab" || !face.matches(":focus-visible")) return;
    if (goesUp()) return moveRing("up");
    const middle = one => { const box = one.getBoundingClientRect(); return box.left + box.width / 2; };
    const next = middle(face) > middle(card) ? card.nextElementSibling : card.previousElementSibling;
    if (next) ring(next);
  }
  // Small fingers tap two or three times, fast. The first tap brings the row to the friend, so now another card is under the finger.
  // The next taps on this spot still mean the friend, so they pick nothing until the finger rests. Every other spot of the row listens at once.
  // (SAME_SPOT and DOUBLE_TAP are in game.js.)
  let finger = { x: 0, y: 0, at: -Infinity }, faceTap = finger, goesOn = false;      // the last tap on this page, and the last one on the round face. goesOn: this tap still belongs to the face
  function listenAfterFace(row) {
    row.parentNode.addEventListener("pointerdown", ({ clientX: x, clientY: y, timeStamp: at }) => {
      finger = { x, y, at };
      goesOn = at - faceTap.at < DOUBLE_TAP && Math.hypot(x - faceTap.x, y - faceTap.y) < SAME_SPOT;
      if (goesOn) faceTap = finger;
    }, true);
    row.addEventListener("click", event => {
      const isKey = event.isTrusted && event.detail === 0;
      if (goesOn && !isKey) event.stopPropagation();
      goesOn = false;
    }, true);
    row.addEventListener("scroll", () => { if (slides) waitForRow(row, SLIDE.still); });
  }

  // While the row slides to the friend, nobody can aim at a card. So it takes no taps until it stands still. (Less motion: it is there at once, and nothing waits.)
  const SLIDE = { begins: 300, still: 80 };                      // milliseconds: so long the row may take to begin. And when it did not move for so long, it stands still
  let slides = 0;
  function waitForRow(row, ms) {
    clearTimeout(slides);
    row.style.pointerEvents = "none";
    slides = setTimeout(() => { slides = 0; row.style.pointerEvents = ""; }, ms);
  }

  function goToFriend() {
    const row = document.getElementById("quickWhere"), card = small.parentNode;
    if (!card) return;
    faceTap = finger;
    Sound.play("select");
    if (document.activeElement === face) card.focus({ preventScroll: true });      // with keys: the face goes away now, so the card is next
    card.click();
    row.scrollTo({ left: card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2, behavior: calmMotion ? "auto" : "smooth" });
    if (!calmMotion) waitForRow(row, SLIDE.begins);
  }

  // In the big picture: you on the left, the friend on the right. Is there floor in front of the place? Then the friend stands there.
  function drawInPicture(brush, wide, who, t) {
    const view = document.getElementById("quickView"), toGlass = view.clientWidth / wide, tall = view.clientHeight / toGlass, front = tall - wide * QUICK.placeTall;
    const isFlat = front < IN_PICTURE.room, high = isFlat ? Math.min(IN_PICTURE.small, tall * IN_PICTURE.part) : Math.min(front - 4, IN_PICTURE.tall), y = tall - IN_PICTURE.floor;
    const own = IN_THIS_PICTURE[here.level.id] || IN_PICTURE.between, part = wide > tall * 2.4 ? Math.max(own, VERY_FLAT_HERE[here.level.id] || IN_PICTURE.veryFlat) : own, x = wide * (isFlat ? part : IN_PICTURE.x);      // 2.4: there you stand more to the right, too (drawActors in quick.js)
    brush.save();
    brush.translate(x, y);
    brush.fillStyle = "rgba(43, 27, 51, 0.25)";
    brush.beginPath();
    oval(brush, 0, 3, high * 0.4, 6);
    brush.fill();
    brush.translate(0, sits ? -IN_PICTURE.up * high / 96 : 0);
    brush.scale(high / (who.size || 64), high / (who.size || 64));
    drawFriend(brush, who, { ...actor("stand", t), pose: sits ? "sit" : "wave", dir: -1 }, t);
    brush.restore();
    const size = Math.max(84, high * toGlass * 1.15), left = x * toGlass - size / 2;
    const place = { left: left + "px", width: Math.min(size, view.clientWidth - left) + "px", height: Math.max(84, high * toGlass * 1.3) + "px" };
    if (seat.style.left !== place.left || seat.style.height !== place.height) Object.assign(seat.style, place);
    nameIt(seat, who.name + " runs with me");
    if (seat.getAttribute("aria-pressed") !== String(!sits)) seat.setAttribute("aria-pressed", String(!sits));
  }

  const LOOK = `
  #quickWhere button { position: relative; }
  #quickWhere .waves { position: absolute; left: 1px; width: 56px; height: 56px; aspect-ratio: auto; border: 0; background: none; pointer-events: none; }
  #quick #quickWaves { position: absolute; z-index: 2; width: 64px; height: 64px; min-height: 0; padding: 0; background: none; border: 0; border-radius: 50%; box-shadow: none; }
  #quickWaves canvas { width: 100%; height: 100%; }
  #quick #quickFriend { position: absolute; bottom: 0; min-height: 0; padding: 0; background: none; border: 0; box-shadow: none; }
  `;

  return { tookIt, paintLight, waving, markOf, FASTER, RUN };
})();
