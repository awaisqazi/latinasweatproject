// ============================================================
//  LIGHTS: everybody you wake up leaves a little light.
//
//  Enough lights, and a big bulb over your room can shine.
//  Every bulb is a new move! There are nine, on three strings:
//  Calm, Dance and Lead.
//
//  Try this: change a number in LIGHT_STEPS, or in NUMBERS.
//  The page My lights is in lights-page.js. The jumps and the
//  spins themselves are in hero.js: look for hasMove.
// ============================================================

// So many lights for the first bulb, for the second one, and so on. One level brings about 38.
const LIGHT_STEPS = [30, 85, 150, 215, 280, 370, 460, 555, 650];

// The nine moves, three on each string. On a string they light up from left to right.
//   string: 0 is Calm, 1 is Dance, 2 is Lead.   touch: the words for fingers.   keys: the words for keys. "" means the same words.
//   tryFrom: where you start in the little level, in steps.   Its picture and its show on the little stage are in lights-page.js.
const SKILLS = [
  { id: "feather",   string: 0, name: "Feather",       tryFrom: 2800, touch: "Jump and hold. You float like a leaf.", keys: "" },
  { id: "lullaby",   string: 0, name: "Lullaby",       tryFrom: 1560, touch: "Stand still. Noisy things take a nap.", keys: "" },
  { id: "bubble",    string: 0, name: "Bubble breath", tryFrom: 395,  touch: "Breathe with friends. A bubble keeps you safe.", keys: "" },
  { id: "bigTurn",   string: 1, name: "Big turn",      tryFrom: 330,  touch: "Flick to the side. You turn and turn, and people wake up!",
    keys: "Run, then the down arrow. You turn and turn, and people wake up!" },
  { id: "oneMore",   string: 1, name: "One more step", tryFrom: 2800, touch: "Tap, tap, tap. Three jumps!", keys: "Jump, jump, jump. Three jumps!" },
  { id: "dance",     string: 1, name: "Dance party",   tryFrom: 330,  touch: "Spin next to friends. The music comes on!", keys: "" },
  { id: "superJump", string: 2, name: "Super jump",    tryFrom: 2471, touch: "Pull down. Then flick up. Whoosh!", keys: "Hold the down arrow. Then jump. Whoosh!" },
  { id: "openArms",  string: 2, name: "Open arms",     tryFrom: 330,  touch: "Jump, spin or stay. Shy people say hi!", keys: "" },
  { id: "liftMe",    string: 2, name: "Lift me up",    tryFrom: 330,  touch: "Stand still between two friends. Then jump. Up you go!", keys: "" },
];

// High coins. A jump and a whirl do not reach them, a Super jump does. So they only hang there when you have the bulb Super jump.
// With the bulb Lift me up you can also get the ones with friends: true, because people stand there who can lift you.
// They hang close together, like grapes: one good jump under them, and you get them all.
//   at: the first coin, so many steps from the start of the level. Best where Xochi is quiet: on a phone that lies on its side her words cover the coins.
//   coins: how many hang in the bunch.
// The other levels have enough things up there already. And never in ddlm.
const HIGH_COINS = {
  villita:   [{ at: 2660, coins: 4 }, { at: 5350, coins: 5, friends: true }],
  studio:    [{ at: 4740, coins: 5, friends: true }, { at: 6400, coins: 5 }],
  gala:      [{ at: 3100, coins: 4, friends: true }, { at: 5750, coins: 4 }],
  popups:    [{ at: 5910, coins: 4, friends: true }, { at: 10560, coins: 4 }],     // not at the start: there Xochi is sad, and she talks a lot
  muralpark: [{ at: 520, coins: 5 }, { at: 7640, coins: 4, friends: true }]
};

const Lights = (() => {
  const kit = Art.kit, { TAU, INK } = kit;
  const WHITE = "#ffffff", SKY = "#8fdcff", PINK = "#ff9ec4", GOLD = "#ffd23f", CREAM = "#fff4e1";
  const limit = number => Math.max(0, Math.min(1, number));

  // Numbers to play with. far: in steps. The others are seconds.
  const NUMBERS = {
    lullaby: { still: 0.4, far: 260, high: 200, sleep: 3 },
    bigTurn: { far: 420 },
    dance: { far: 160, long: 4, again: 14, shout: { ahead: 230, high: 150 } },      // shout: where the words "Dance party!" come up
    liftMe: { still: 0.5, far: 70, beside: 42, walk: 170 },
    highCoins: { apart: 28, up: 1.83, bow: 0.07, reach: 58, most: 300, behind: 250, ahead: 1500 },      // apart: from coin to coin. up: so many of your own jumps high. bow: so much higher in the middle. reach: from your feet to a coin over your head. most: any higher, and you do not see them on a phone that lies on its side. behind, ahead: so far from a bunch Xochi's words make room for it
    tryIt: { read: 3, thumb: 1, cheer: 1.6, plank: 400 }      // the little level. read: so long you can read before a move begins that needs no thumb. thumb: then the big thumb shows you how. cheer: so long after "You did it!" a small bell shows you the way back. plank: so near to the plank with the coins Xochi's words make room for it, in steps
  };
  // Where the big thumb shows you how, so that it never lies on a button. x: 0 is the left side of the screen, 1 the right side. y: so far under the floor, in dots.
  // flick: x for a thumb that flicks, a bit farther left. All the others stay over 0.5: a thumb that rests on the left half does not jump (thumbs.js).
  // keys: y for the keys, if you have a keyboard.   grows: on a tablet all of it is bigger.
  const THUMB_AT = {
    upright:  { x: 0.57, flick: 0.48, y: 34, keys: 74, size: 1.9, grows: 1 },
    sideways: { x: 0.545, flick: 0.48, y: 30, keys: 50, size: 1.25, grows: 1 },
    tablet:   { x: 0.62, flick: 0.48, y: 74, keys: 74, size: 1.9, grows: 1.4 }
  };
  const BRINGS = { person: 1, breath: 5, everybody: 10, oldLevel: 38 };      // so many lights

  // ==========================================================
  //  1. THE BOX WITH YOUR LIGHTS
  // ==========================================================

  // light: all lights, ever.   lit: the moves you turned on, in that order.   grown: for things that grow, later.   began: you got the lights for your old levels.
  addBox("lights", { light: 0, lit: [], grown: {}, began: false }, box => {
    box.light = wholeNumber(box.light, 99999);
    box.lit = once(box.lit.filter(isId));                     // a move that this game does not know stays. A newer game wrote it
    box.grown = Object.fromEntries(Object.entries(box.grown).filter(([, step]) => Number.isInteger(step) && step > 0));
    return box;
  }, { light: largerOnes, lit: bothLists, grown: largerOnes });

  const isLit = id => boxes.lights.lit.includes(id);
  const count = () => boxes.lights.light;
  const onString = string => SKILLS.filter(one => one.string === string && isLit(one.id)).length;

  const reached = () => LIGHT_STEPS.filter(step => count() >= step).length;      // so many bulbs you may have by now

  // How many bulbs may you turn on now?
  function sparks() { return Math.max(0, reached() - SKILLS.filter(one => isLit(one.id)).length); }

  // "lit": it shines.   "ready": you can turn it on.   "next": it is the next one on its string.   "later": first the one before it.
  function stateOf(id) {
    if (isLit(id)) return "lit";
    const { string } = SKILLS.find(one => one.id === id), next = SKILLS.find(one => one.string === string && !isLit(one.id));
    if (next.id !== id) return "later";
    return sparks() > 0 ? "ready" : "next";
  }

  function turnOn(id) {
    hearBox("lights");                                       // maybe you did something in another tab
    if (stateOf(id) !== "ready") return false;
    boxes.lights.lit.push(id);
    keepBox("lights");
    return true;
  }

  function add(number) {
    const more = Math.floor(Number(number)) || 0;
    if (more <= 0) return;
    hearBox("lights");
    boxes.lights.light = Math.min(99999, count() + more);
    keepBox("lights");
  }

  // Can you do this move right now? Not in the warm-up, and not where the story is hard.
  function has(id) { return isLit(id) && Boolean(world) && !world.lessons && !isHard(); }

  // You played before there were lights? Then you get the lights of all the levels you finished. Once.
  function giveOldLights() {
    hearBox("lights");
    if (boxes.lights.began) return;
    const old = Object.keys(loadBest()).filter(id => LEVELS.some(level => level.id === id && level.order && !level.extra) && !HARD_LEVELS.includes(id));
    boxes.lights.began = true;
    boxes.lights.light = Math.min(99999, count() + BRINGS.oldLevel * old.length);
    keepBox("lights");
  }

  // ==========================================================
  //  2. COUNTING
  // ==========================================================

  // In a level the lights wait in the world. They come into your box together with the coins.
  function collect(w, number) { if (w.id !== "tryout") w.lights = (w.lights || 0) + number; }

  plugIn("woke", w => collect(w, BRINGS.person));
  plugIn("breathed", w => collect(w, BRINGS.breath));
  plugIn("bell", w => { if (everybodyJoined(w)) collect(w, BRINGS.everybody); });
  plugIn("round", ({ bulbs }) => add(bulbs));
  plugIn("week", ({ people }) => add(people));
  plugIn("bank", w => {
    const all = Number(w && w.lights) || 0, more = all - (Number(w && w.lightsBanked) || 0);
    if (more <= 0) return;
    w.lightsBanked = all;
    add(more);
  });

  // ==========================================================
  //  3. WHAT THE MOVES DO IN A LEVEL
  // ==========================================================

  // Everything that you see of a move. Numbers from 0 (not there) to 1 (all there), and lists of things that are gone in a blink.
  function marksOf(w) {
    if (!w.marks) w.marks = { feather: 0, quiet: 0, turn: 0, arrow: 0, hands: 0, thumb: 0, floated: 0, woken: 0, partyAt: 0, partyEnd: 0, shout: null, steps: [], stripes: [], sparks: [], lifters: [], home: 0 };
    return w.marks;
  }

  // A group near you with two people or more who are awake. more: how far beside the group you may stand.
  function friendsHere(w, h, more) {
    return w.gadgets.find(g => g.kind === "crowd" && Math.abs(g.x - h.x) < g.half + more && Math.abs(g.y - h.y) < 60 && g.folks.filter(one => one.awake === 1).length >= 2);
  }

  // How wide is the ring of the big turn in the picture? On a phone it is a bit smaller than the place where people wake up.
  const ringWide = () => Math.min(NUMBERS.bigTurn.far, view.w * 0.44);
  const likesSpins = one => one.wish === "Spin?" || one.open;

  // Wakes up everybody around a spot { x, y }. Shy people, too, if they like a spin and you see the ring under them. shy: all of the shy ones. Gives back where they stand.
  function wakeAround(w, spot, far, shy) {
    const woken = [];
    for (const g of w.gadgets) {
      if (g.kind !== "crowd" || g.atBell || g.waitsFor || Math.abs(g.y - spot.y) > 330) continue;
      for (const one of g.folks) {
        const reach = !one.wish || shy ? far : likesSpins(one) ? ringWide() : 0;
        if (one.waking || Math.abs(g.x + one.dx - spot.x) > reach) continue;
        wakeUp(w, g, one);
        woken.push({ x: g.x + one.dx, y: g.y - one.up - 40 });
      }
    }
    return woken;
  }

  const turning = h => h.spinning && h.onGround;
  const isStill = (h, move) => h.stillFor > NUMBERS[move].still;

  // Every move that is lit does this 120 times a second.
  const EVERY_STEP = {
    feather(w, h, dt, marks) {
      if (h.onGround) marks.floated = 0;
      if (!h.floating) return;
      if (!marks.floated) Sound.play("ribbon");              // once for each jump
      marks.floated += dt;
      if (marks.floated > 0.35) youDidIt(w, "feather");
    },

    lullaby(w, h) {
      const { far, high, sleep } = NUMBERS.lullaby;
      if (!isStill(h, "lullaby") || Powers.friendly(w)) return;
      const near = w.enemies.filter(e => canNap(w, e) && Math.abs(e.x - h.x) < far && Math.abs(e.y - h.y) < high);
      if (near.some(e => !(e.nap > 0))) { Sound.play("snore"); youDidIt(w, "lullaby"); }
      for (const e of near) {
        Object.assign(e, { nap: sleep, ringing: false, ring: 0, breath: 0, blowing: false });      // no ringing, no blowing, no big boom
        if (e.mood) Object.assign(e, { mood: "rest", moodTime: 0 });
      }
    },

    bigTurn(w, h, dt, marks) {
      if (!turning(h)) { marks.woken = 0; return; }
      const before = marks.woken, people = wakeAround(w, h, NUMBERS.bigTurn.far, false);
      marks.woken += people.length;
      for (const { x, y } of people) marks.sparks.push({ x, y, fromX: h.x, fromY: h.y - 24, age: 0 });      // your light flies over to them
      if (before < 3 && marks.woken >= 3) Sound.play("chime");
      if (h.spinTime > 0.5) youDidIt(w, "bigTurn");
    },

    dance(w, h, dt, marks) {
      const { far, long, again } = NUMBERS.dance;
      if (w.time < marks.partyEnd) w.mood = { pose: "dance", at: w.time - 0.45 };      // the people go on dancing until the music stops
      if ((CROWDS[w.id] || {}).friendly) return;             // the Hush walks with you there
      h.canTwirl = Boolean(friendsHere(w, h, far));          // then a tap on Spin is a little turn, too (hero.js)
      if (!turning(h) || w.time < marks.partyAt || !h.canTwirl) return;
      Powers.give(w, h, "bath", { seconds: long, words: "Dance party!" });
      marks.shout = w.words.at(-1);                          // its words fly along in front of you (moveMarks)
      marks.shout.y = h.y - NUMBERS.dance.shout.high;
      marks.partyAt = w.time + again;
      marks.partyEnd = w.time + h.power.left.bath;
      youDidIt(w, "dance");
    },

    superJump(w, h, dt, marks) {
      const full = h.winding && h.charge === 1;
      if (full && !marks.full) Sound.play("ding");           // now! Jump!
      marks.full = full;
    },

    openArms(w, h, dt, marks) {
      if (marks.saidHi) return;
      marks.saidHi = true;
      if ((CROWDS[w.id] || {}).wish) return;                 // here they all want the same thing
      for (const g of w.gadgets) if (g.kind === "crowd") for (const one of g.folks) if (one.wish && !one.waking) {
        one.open = true;                                     // now everything is fine for them (crowd.js)
        if (w.id !== "villita") one.wish = "Hi!";            // in the first level Xochi says: "Do what they ask!" So there they go on asking
      }
    },

    liftMe(w, h, dt, marks) {
      if (w.tries && w.tries.id !== "liftMe") return;        // in the little level of another move nobody lifts you, or you can not see what that move does
      h.hands = isStill(h, "liftMe") && !h.standingOn && friendsHere(w, h, NUMBERS.liftMe.far) || null;      // hero.js looks at this when you jump
      if (h.hands && !(marks.lifters.length && marks.lifters[0].g === h.hands)) callLifters(w, h, marks);
      marks.wait = h.hands ? 0.7 : (marks.wait || 0) - dt;
      marks.lifters = marks.lifters.filter(friend => !moveLifter(w, h, friend, marks.wait < 0, dt));
    }
  };

  // hero.js writes down what kind of jump it was: h.did.
  const JUMPS = {
    superJump(w, h, marks) {
      Sound.play("boing");
      marks.stripes.push({ age: 0 });
      if (h.wound > 0.3) youDidIt(w, "superJump");
    },
    oneMore(w, h, marks) {
      marks.steps.push({ x: h.x, y: h.y, age: 0 });
      youDidIt(w, "oneMore");
    },
    liftMe(w, h, marks) {
      Sound.play("join");
      marks.stripes.push({ age: 0 });
      youDidIt(w, "liftMe");
    }
  };

  plugIn("step", (w, h, dt) => {
    if (!boxes.lights.lit.length) return;
    const marks = marksOf(w), jump = JUMPS[h.did];
    if (!marks.hung) hangHighCoins(w, h, marks);
    pickBunches(w, marks);
    if (w.won) return moveMarks(w, h, dt, marks);      // the bell rang: no more moves, and the marks go out softly
    if (w.id === "tryout") teach(w, h);
    for (const id in EVERY_STEP) if (has(id)) EVERY_STEP[id](w, h, dt, marks);
    h.did = null;
    if (jump) { jump(w, h, marks); marks.arrow = 0; }
    moveMarks(w, h, dt, marks);
  });

  // Once, when a level begins: the bunches of HIGH_COINS. They are coins like all the others.
  function hangHighCoins(w, h, marks) {
    Object.assign(marks, { hung: true, bunches: [] });
    const { apart, up, bow, reach, most } = NUMBERS.highCoins;
    const jump = (TWEAKS.jumpPower * boost(h, "jump")) ** 2 / TWEAKS.gravity / 2;      // how high you jump. Somebody who jumps higher gets higher coins
    for (const { at, coins, friends } of HIGH_COINS[w.id] || []) {
      if (!has("superJump") && !(friends && has("liftMe"))) continue;
      const floor = groundAt(w, at + (coins - 1) * apart / 2);
      if (floor === null) continue;                            // never over a hole
      const lowest = floor - Math.min(most, jump * up + reach);
      const bunch = Array.from({ length: coins }, (_, i) => ({ x: at + i * apart, y: lowest - Math.sin(i / (coins - 1) * Math.PI) * jump * bow, high: true }));      // high: the front desk of My room does not call these (things.js)
      w.coins.push(...bunch);
      marks.bunches.push(bunch);
    }
  }

  // You got one coin of a bunch? Then all the others fly to you, one after the other.
  function pickBunches(w, marks) {
    for (const bunch of marks.bunches.filter(coins => coins.some(coin => coin.got))) {
      const others = bunch.filter(coin => !coin.got);
      others.forEach((coin, i) => {
        coin.got = true;
        w.looseCoins.push({ x: coin.x, y: coin.y, vx: 0, vy: 0, age: 0.7 - i * 0.05 });      // from 0.7 on a loose coin flies to you (things.js)
      });
      marks.bunches.splice(marks.bunches.indexOf(bunch), 1);
    }
  }

  // Does something hang high up near you, or will you be there soon? Xochi asks this before she talks (crowd.js), so her words do not cover it.
  function highUp(w, h) {
    const { behind, ahead } = NUMBERS.highCoins, isNear = ({ x }) => x > h.x - behind && x < h.x + ahead;
    if (w.tries) return w.platforms.some(p => Math.abs(p.x + p.w / 2 - h.x) < NUMBERS.tryIt.plank);      // the plank with the coins in the little level
    return Boolean(w.marks) && (w.marks.bunches || []).some(coins => coins.some(isNear));
  }

  plugIn("breathed", (w, h) => {
    if (!has("bubble")) return;
    Powers.give(w, h, "breath");
    youDidIt(w, "bubble");
  });

  plugIn("woke", (w, g, one) => {
    if (!one.open) return;
    Sound.play("giggle");
    youDidIt(w, "openArms");
  });

  // ---------- Lullaby: who can sleep? ----------

  // Not in the middle of a hop. The clock in the studio has a nap of its own (e.sleep).
  function canNap(w, e) {
    const inTheSky = e.kind === "moth" || (BADDIES[e.kind] || {}).flies, floor = groundAt(w, e.x) ?? e.homeY;
    return !e.gone && !e.air && !e.scared && !(e.sleep > 0) && (inTheSky || Math.abs(e.y - floor) < 4);
  }

  // ---------- Lift me up: two friends come and hold their hands under your feet ----------

  People.addPose("giveALift", t => {
    const w = Math.sin(t * 3) * 0.8;                          // they bend their knees, and their hands make a step
    return { hip: [-7, -23 + w], chest: [2, -40 + w], head: [7, -58 + w], kneeL: [-9, -14], kneeR: [6, -17], footL: [-13, 0], footR: [2, 0],
             elbowL: [9, -25 + w], elbowR: [15, -27 + w], handL: [20, -11 + w], handR: [23, -11 + w] };
  });

  function callLifters(w, h, marks) {
    for (const { g, one, home, flip } of marks.lifters) { stepAside(w, g, one, home - one.dx); one.flip = flip; }      // the two from the group before go home at once
    const g = h.hands, from = one => g.x + one.dx - h.x, near = g.folks.filter(one => one.awake === 1).sort((a, b) => Math.abs(from(a)) - Math.abs(from(b)));
    const first = near[0], second = near.slice(1).find(one => from(one) * from(first) < 0) || near[1];      // one from each side of you, if there is one
    const two = [first, second].sort((a, b) => a.dx - b.dx);
    marks.lifters = two.map((one, i) => ({ g, one, side: i ? 1 : -1, home: one.dx, flip: one.flip, body: { pose: one.pose2 || one.pose, blend: 1 } }));
  }

  // Walks a bit along the floor. false: there is no floor.
  function stepAside(w, g, one, far) {
    const here = groundAt(w, g.x + one.dx), there = groundAt(w, g.x + one.dx + far);
    if (here === null || there === null) return false;
    one.dx += far;
    one.up += here - there;
    if (one.low !== undefined) one.low += here - there;      // in La Villita people hop when you hop. This is where their feet land
    return true;
  }

  // To you, and later home again. true: this friend is home.
  function moveLifter(w, h, friend, goHome, dt) {
    const { g, one, side, home, flip, body } = friend, { beside, walk } = NUMBERS.liftMe;
    const goal = goHome ? home : h.hands ? h.x + side * beside - g.x : one.dx, way = goal - one.dx, most = walk * dt;
    const walks = Math.abs(way) > 0.5 && stepAside(w, g, one, Math.max(-most, Math.min(most, way)));
    if (goHome && !walks) { one.flip = flip; return true; }
    one.flip = walks ? way < 0 : side > 0;
    changePose(body, walks ? "walk" : h.hands ? "giveALift" : "cheer", dt);
    Object.assign(one, { pose2: body.pose2 || body.pose, from: body.from, blend: body.blend });
    return false;
  }

  // ==========================================================
  //  4. WHAT YOU SEE
  // ==========================================================

  // All of it comes softly and goes softly.
  function moveMarks(w, h, dt, marks) {
    const fade = (name, on) => { marks[name] = limit(marks[name] + (on && !w.won ? 7 : -4) * dt); };
    fade("feather", h.floating);
    fade("quiet", isStill(h, "lullaby") && has("lullaby"));
    fade("turn", turning(h) && has("bigTurn"));
    fade("arrow", h.winding && has("superJump"));
    fade("hands", Boolean(h.hands));
    fade("thumb", needsThumb(w));
    fade("home", w.didIt && w.time > w.didIt + NUMBERS.tryIt.cheer && w.bell.x > view.x + view.w);
    if (marks.shout) keepInFront(h, marks.shout);
    for (const step of marks.steps) if (step.age < 0.1 && step.age + dt >= 0.1) Sound.play("ding");
    for (const list of [marks.steps, marks.stripes, marks.sparks]) for (const one of list) one.age += dt;
    marks.steps = marks.steps.filter(one => one.age < 0.4);
    marks.stripes = marks.stripes.filter(one => one.age < 0.35);
    marks.sparks = marks.sparks.filter(one => one.age < 0.4);
  }

  // Words that fly along in front of you, inside the picture. So Xochi does not stand on them, and you can read them while you turn.
  function keepInFront(h, word) {
    const half = 100;                                          // half as wide as the words
    word.x = Math.max(view.x + half, Math.min(view.x + view.w - half, h.x + h.dir * NUMBERS.dance.shout.ahead));
  }

  // On a phone the small things are a bit bigger, like the letters.
  const bigger = () => Math.min(1.5, readable(13) / 13);

  // Behind you.
  function drawBehind(ctx, w, h, t) {
    if (!w.marks) return;
    const { quiet, turn, feather, hands, steps, stripes } = w.marks;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    if (quiet) drawQuiet(ctx, h, quiet);
    if (turn) drawTurn(ctx, h, turn, t);
    if (hands) kit.glow(ctx, h.x, h.y - 6, 60, "255, 205, 90", hands);
    if (feather) drawAir(ctx, h, feather);
    for (const step of steps) drawStep(ctx, step);
    if (!calmMotion) for (const one of stripes) drawStripes(ctx, h, one.age / 0.35);
    ctx.restore();
  }

  // In front of you.
  function drawFront(ctx, w, h, t) {
    if (!w.marks) return;
    const { feather, arrow, hands, thumb, sparks, home } = w.marks;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    for (const e of w.enemies) if (isAsleep(e) && !e.gone && onScreen(e.x, 60)) drawZs(ctx, e, t);
    if (feather) drawFeathers(ctx, h, feather, t);
    if (!calmMotion) for (const spark of sparks) drawSpark(ctx, spark);
    if (arrow) drawArrow(ctx, h, arrow, h.charge, t);
    else if (hands) drawArrow(ctx, h, hands, 1, t);           // now! Jump!
    if (thumb) drawTheWay(ctx, w, h, thumb);
    if (home) drawWayBack(ctx, h, home, t);
    ctx.restore();
  }

  // Lullaby: a soft round light on the floor. In it, noisy things sleep.
  function drawQuiet(ctx, h, part) {
    const wide = NUMBERS.lullaby.far * (0.5 + 0.5 * part);
    ctx.beginPath();
    kit.oval(ctx, h.x, h.y, wide, wide * 0.12);
    ctx.globalAlpha = part * 0.22;
    ctx.fillStyle = SKY;
    ctx.fill();
    ctx.globalAlpha = part * 0.6;
    ctx.lineWidth = 3;
    ctx.strokeStyle = SKY;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Three letters z, from small to big, and they float up.
  function drawZs(ctx, e, t) {
    const size = bigger(), tall = (BADDIES[e.kind] || {}).tall || 28, up = e.kind === "moth" || (BADDIES[e.kind] || {}).flies ? tall / 2 : tall;
    ctx.save();
    ctx.translate(e.x + 12, e.y - up - 4);
    ctx.scale(size, size);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    [[0, 0, 11], [9, -11, 14], [21, -24, 18]].forEach(([x, y, letter], i) => {
      const float = calmMotion ? 0 : Math.sin(t * 2.2 - i) * 2.5;
      ctx.font = '900 ' + letter + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.strokeText("z", x + float, y);
      ctx.fillStyle = SKY;
      ctx.fillText("z", x + float, y);
    });
    ctx.restore();
  }

  // Big turn: a ring of warm light on the floor, and eight dots that go round with you.
  function drawTurn(ctx, h, part, t) {
    const wide = ringWide() * (0.4 + 0.6 * part), tall = wide * 0.13, y = h.y - 2, dot = 5.5 * bigger();
    ctx.beginPath();
    kit.oval(ctx, h.x, y, wide, tall);
    ctx.globalAlpha = part * 0.16;
    ctx.fillStyle = PINK;
    ctx.fill();
    ctx.globalAlpha = part * 0.75;
    ctx.lineWidth = 5;
    ctx.strokeStyle = PINK;
    ctx.stroke();
    ctx.globalAlpha = part;
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * TAU + (calmMotion ? 0 : t * 5);
      kit.inked(ctx, () => kit.circle(ctx, h.x + Math.cos(angle) * wide, y + Math.sin(angle) * tall, dot * (1 + Math.sin(angle) * 0.25)), i % 2 ? WHITE : GOLD, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  // Big turn: a little light flies from you to somebody who wakes up.
  function drawSpark(ctx, spark) {
    const part = spark.age / 0.4;
    ctx.beginPath();
    for (let back = 0; back < 0.3; back += 0.05) ctx.lineTo(...sparkAt(spark, part - back));      // its tail
    ctx.globalAlpha = Math.min(1, (1 - part) * 4);
    ctx.lineWidth = 6;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
    kit.inked(ctx, () => kit.circle(ctx, ...sparkAt(spark, part), 7 * bigger()), CREAM, 3);
    ctx.globalAlpha = 1;
  }

  // Where is the little light? part: 0 is with you, 1 is with them. It flies in a bow.
  function sparkAt({ x, y, fromX, fromY }, part) {
    const p = limit(part), way = p * (2 - p);
    return [fromX + (x - fromX) * way, fromY + (y - fromY) * way - Math.sin(way * Math.PI) * 46];
  }

  // Feather: the air under your arms.
  function drawAir(ctx, h, part) {
    ctx.globalAlpha = part * 0.6;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(h.x + side * 20, h.y - 78);
      ctx.quadraticCurveTo(h.x + side * 44, h.y - 62, h.x + side * 40, h.y - 30);
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = WHITE;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // [how far beside you, how high over your feet, color]
  const FEATHERS = [[-36, 62, WHITE], [38, 50, SKY], [-30, 18, WHITE]];
  function drawFeathers(ctx, h, part, t) {
    const size = bigger();
    ctx.globalAlpha = part;
    FEATHERS.forEach(([far, up, color], i) => {
      const swing = Math.sin(t * 3 + i * 2);
      ctx.save();
      ctx.translate(h.x + far + swing * 7, h.y - up + Math.abs(swing) * 5);
      ctx.rotate(swing * 0.6 + 0.5);
      ctx.scale(size, size);
      kit.inked(ctx, () => { ctx.moveTo(0, 11); ctx.quadraticCurveTo(-9, 0, 0, -12); ctx.quadraticCurveTo(9, 0, 0, 11); }, color, 2.2);
      kit.line(ctx, 0, 14, 0, -6, 2, INK);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // One more step: for a blink there is a step under your foot.
  function drawStep(ctx, { x, y, age }) {
    const part = 1 - age / 0.4;
    kit.glow(ctx, x, y + 2, 44, "255, 205, 90", part);
    ctx.globalAlpha = Math.min(1, part * 2);
    kit.inked(ctx, () => kit.roundBox(ctx, x - 19, y, 38, 9, 4), GOLD, 2.6);
    kit.line(ctx, x - 12, y + 3, x + 8, y + 3, 2, CREAM);
    ctx.globalAlpha = 1;
  }

  // Super jump: the arrow over your head fills from below. Full? It blinks. The same arrow blinks when two friends are ready to throw you up.
  function drawArrow(ctx, h, part, charge, t) {
    const size = bigger(), bright = charge === 1 && (calmMotion || Math.floor(t * 6) % 2 === 0);
    ctx.save();
    ctx.globalAlpha = part;
    ctx.translate(h.x, h.y - 74);
    ctx.scale(size, size);
    kit.toy(ctx, () => kit.polygon(ctx, [0, -26, 14, -11, 6, -11, 6, 2, -6, 2, -6, -11, -14, -11]), bright ? CREAM : "#5a4668", 3.4, INK,
      () => { if (!bright) kit.box(ctx, -15, 2 - 28 * charge, 30, 28, GOLD); });
    ctx.restore();
  }

  // Whoosh! Five yellow stripes under your feet.
  function drawStripes(ctx, h, part) {
    ctx.globalAlpha = 1 - part * part;
    for (let i = -2; i <= 2; i++) {
      const x = h.x + i * 11, top = h.y + 8 + Math.abs(i) * 8 + part * 16;
      kit.inkedLine(ctx, x, top, x, top + 34, 5, GOLD);
    }
    ctx.globalAlpha = 1;
  }

  // Open arms: the little picture in the bubble "Hi!". Its middle is at -32, 0.
  WISH_PICTURES["Hi!"] = (ctx, t) => {
    const wave = Math.sin(t * 5) * 2;
    ctx.beginPath();
    kit.circle(ctx, -32, -6, 4.4);
    ctx.fillStyle = "#c2417c";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-44, -7 - wave);
    ctx.quadraticCurveTo(-39, 3, -32, 3);
    ctx.quadraticCurveTo(-25, 3, -20, -7 + wave);
    ctx.moveTo(-32, 3);
    ctx.lineTo(-32, 11);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#c2417c";
    ctx.stroke();
  };

  // ---------- somebody noisy who sleeps ----------

  const isAsleep = e => e.nap > 0 && !e.dancing;

  // These four paint their own eyes, so we close them here: [x, y, how big]. The others ask kit.grumpyEye for an eye.
  const EYES = { beetle: [[17.5, -13, 3.8]], moth: [[16, -0.5, 4]], frog: [[4, -28.5, 3.8], [15, -27.5, 3.8]], enredo: [[-2.5, -22.5, 3.2], [5, -22.5, 3.2]] };

  function closedEye(ctx, x, y, size) {
    kit.inked(ctx, () => kit.circle(ctx, x, y, size), "#e6d6ee", 1.8);
    ctx.beginPath();
    ctx.arc(x, y - size * 0.1, size * 0.72, 0.3, Math.PI - 0.3);
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // Gives back a new way to paint it: awake as always, asleep a bit flat, with closed eyes, and nothing on it turns.
  function sleepy(kind, paint) {
    return (ctx, e, t, ...more) => {
      if (!isAsleep(e)) return paint(ctx, e, t, ...more);
      const breath = calmMotion ? 0 : Math.sin(clock * 2.4 + e.homeX) * 0.02, openEye = kit.grumpyEye;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.scale(1.05, 0.88 + breath);
      ctx.translate(-e.x, -e.y);
      kit.grumpyEye = closedEye;
      paint(ctx, e, 0, ...more);
      kit.grumpyEye = openEye;
      ctx.translate(e.x, e.y);
      ctx.scale(e.dir < 0 ? -1 : 1, 1);
      for (const [x, y, size] of EYES[kind] || []) closedEye(ctx, x, y, size);
      ctx.restore();
    };
  }

  function teachThemToSleep() {
    for (const kind in BADDIES) if (kind !== "napper") BADDIES[kind].draw = sleepy(kind, BADDIES[kind].draw);
    for (const kind of ["beetle", "moth", "frog"]) Art[kind] = sleepy(kind, Art[kind]);
  }

  // ==========================================================
  //  5. TRY IT: a tiny path where you can try a new move
  // ==========================================================

  // It pays nothing, costs nothing and counts no lights.
  addLevel({
    id: "tryout", extra: true, seed: 6400, name: "Try it", year: "", theme: "parks", music: "parks",
    crowd: { style: "yoga", poses: ["reach", "tree", "stand", "warrior", "breathe"], group: 4, hush: 0, spark: 0.8 },
    build(t) {
      t.flat(1500);                                              // friends
      t.flat(620).beetle(330, 60);                               // somebody noisy
      t.flat(620).platform(300, 232, 190).coinRow(4, 330, 270);  // a high shelf
      t.flat(300).gap(420).flat(900);                            // a wide hole
      t.goal(560);
    }
  });

  const onTouch = () => document.body.classList.contains("touching");
  const howTo = ({ touch, keys }) => onTouch() ? touch : keys || touch;

  // Back to the page My lights. It is not there? Then to My room.
  function comeBack() { if (Lights.open) Lights.open(); else openHome(); }

  function tryIt(id) {
    const move = SKILLS.find(one => one.id === id);
    leaveTheGame();                                            // maybe the Story still stands at its last page. In a hard chapter no move works
    startLevel(LEVELS.findIndex(level => level.id === "tryout"), { pages: false, after: comeBack });
    Object.assign(world, { tries: move, trying: id, howTo: howTo(move), again: () => tryIt(id) });      // trying: empty as soon as it worked. again: the button "Start level again"
    Object.assign(world, { warned: true, sameShirt: true });   // there is no Hush here, so Xochi does not talk about it. And no words "Same as you!" (closet.js): they would fly over what you read
    if (id !== "bubble") for (const g of world.gadgets) g.breathed = true;      // no slow breath: it would hide the words that tell you what to do
    hero = newHero(move.tryFrom, groundAt(world, move.tryFrom), heroNow().stats);
    if (id === "liftMe") standBetweenFriends();
    if (id === "bubble") for (const one of firstFriends().folks) one.wish = null;      // nobody beside you asks for a jump: here you stand still
    meetBuddy(world, hero);
    snapCamera();
    xochiSays(world.howTo);
  }

  // These three work when you only stand there. So first you have a moment to read.
  const BY_ITSELF = ["lullaby", "bubble", "openArms"];

  // Xochi's words stay until the move worked, and the coach does not tell you to do something else.
  function teach(w, h) {
    if (w.trying && buddy.words === w.howTo) buddy.left = 1;
    if (w.trying && xochiIsDone()) xochiSays(w.howTo);        // she had to say something else? Then once more
    if (w.trying || !xochiIsDone()) Object.assign(coach, { stuck: 0, hint: null });
    if (!BY_ITSELF.includes(w.trying) || w.time > NUMBERS.tryIt.read) return;
    h.stillFor = w.calmFor = 0;                                // you still read, so standing still does nothing yet
    for (const g of w.gadgets) if (g.kind === "crowd") for (const one of g.folks) one.waited = 0;
  }

  // A big thumb shows you how, until your own thumb does something. For a move where you rest it is the other way round: it comes when you do not let go.
  function needsThumb(w) {
    if (!w.trying || !w.tries.thumb || w.time < NUMBERS.tryIt.thumb) return false;
    const busy = keys.left || keys.right || keys.jump || keys.spin;
    return w.tries.rests ? onTouch() && (busy || Thumbs.count() > 0) : !busy;
  }

  // It is the thumb of the page My lights (lights-page.js), in the ground under your feet. Its place is in THUMB_AT.
  // On a keyboard you see the keys.
  function drawTheWay(ctx, w, h, part) {
    const { thumb, seconds, caps, press } = w.tries, now = Math.max(0, w.time - NUMBERS.tryIt.thumb) % seconds;
    const wide = view.w * view.scale, tall = (view.sky + view.h + view.soil) * view.scale;      // the screen, in dots
    const flat = tall < 480, at = THUMB_AT[flat ? "sideways" : wide > 700 ? "tablet" : "upright"];
    const dot = at.grows * Math.min(1, flat ? tall / 340 : wide / 402) / view.scale;             // one dot of the screen. On a small phone the thumb is smaller, too, like the buttons
    ctx.save();
    ctx.globalAlpha = part * 0.92;
    ctx.translate(view.x + view.w * (thumb(0).x ? at.flick : at.x), h.safeY + (onTouch() ? at.y : at.keys) * dot);
    ctx.scale(dot, dot);
    if (onTouch()) drawThumb(ctx, t => upAndAway(thumb(t)), now, 0, 0, at.size);
    else drawKeys(ctx, caps, press(now), 0, 0);
    ctx.restore();
  }

  // It worked. Now a small bell with an arrow at the edge of the picture says: over there you ring the bell, and then you are back on the page My lights.
  function drawWayBack(ctx, h, part, t) {
    const size = bigger() * (view.sky ? 1 : 0.85), right = h.x + (view.x + view.w - h.x) / view.zoom;      // the camera leans in, so you see a bit less of the picture
    const pause = h.y + (view.y - h.y) / view.zoom + 98;      // under the Pause button
    const nudge = calmMotion ? 0 : Math.sin(t * 5) * 4, swing = calmMotion ? 0 : Math.sin(t * 5) * 0.16;
    ctx.save();
    ctx.globalAlpha = part;
    ctx.translate(right - 42 * size, Math.max(h.safeY - 212, pause + 24 * size));
    ctx.scale(size, size);
    kit.glow(ctx, -26, 0, 78, "255, 250, 215", part);
    kit.inked(ctx, () => kit.polygon(ctx, [22 + nudge, 0, 4 + nudge, -16, 4 + nudge, -7, -12 + nudge, -7, -12 + nudge, 7, 4 + nudge, 7, 4 + nudge, 16]), GOLD, 3.4);
    ctx.translate(-46, -20);
    ctx.rotate(swing);
    kit.inked(ctx, () => kit.circle(ctx, 0, 39, 5.5), "#a96a26", 3);
    kit.inked(ctx, () => { ctx.moveTo(-17, 32); ctx.bezierCurveTo(-9, 22, -13, 0, 0, 0); ctx.bezierCurveTo(13, 0, 9, 22, 17, 32); ctx.closePath(); }, GOLD, 3.4);
    kit.inked(ctx, () => kit.roundBox(ctx, -21, 29, 42, 7, 3.5), GOLD, 3.4);
    ctx.restore();
  }

  // A thumb that lets go moves up, not down: under it are the buttons, or the end of the screen. But only a bit, or it covers your friends.
  const upAndAway = at => at.down ? at : { ...at, y: Math.max(-22, -Math.abs(at.y)) };

  const firstFriends = () => world.gadgets.find(one => one.kind === "crowd");      // the first group on the tiny path

  // Lift me up needs two friends who are awake already.
  function standBetweenFriends() {
    const g = firstFriends();
    for (const one of g.folks) if (!one.wish) { wakeUp(world, g, one); one.awake = 1; }
    const [left, right] = g.folks.filter(one => !one.wish).slice(-2);
    hero.x = g.x + (left.dx + right.dx) / 2;
    hero.y = groundAt(world, hero.x);
  }

  // The first time it works, everybody is happy for you.
  function youDidIt(w, id) {
    if (w.trying !== id) return;
    w.trying = "";
    w.didIt = w.time;
    Sound.play("cheer");
    if (!calmMotion) burst(w, hero.x, hero.y - 60, 24, [GOLD, WHITE, SKY, PINK]);
    xochiSays("¡Eso! You did it!");                          // and then she is quiet: the small bell shows you the way back (drawWayBack)
  }

  addEventListener("DOMContentLoaded", () => {
    giveOldLights();
    if (scene === "title") showHomeButton();                 // the first screen was there before these lights. Now its button knows that something waits in My room
    teachThemToSleep();
  });

  return { count, sparks, has, add, onString, friendsHere, highUp, stateOf, turnOn, tryIt, drawBehind, drawFront };
})();
