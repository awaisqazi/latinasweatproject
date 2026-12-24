// ============================================================
//  CROWD: the people in every level, the Hush, and Xochi.
//
//  The Hush is a sleepy gray quiet. It settles wherever people
//  feel alone. When you run by, people wake up and join in, and
//  the light gets bigger. That is the whole secret of LSP.
//
//  The Hush watches you. Leave people behind, and it comes closer.
//  Wake them up, and it moves back. Breathe, and it smiles!
//
//  The people copy you! Jump, and they cheer. Spin, and they
//  dance. Stand still next to them, and everybody breathes.
//  In every group one person is shy. They tell you what they
//  want: a jump, a spin, or just somebody who stays a moment.
// ============================================================

// Who is in each level, and what they are doing there.
//   poses: see people.js for all of them.   style: yoga, street, fancy or flowers.
//   hush: how gray it is at the start, 0 to 1.   spark: how big Xochi's light is at the start.
//   returns: the place (0 to 1) where the Hush comes back.   friendly: the Hush walks with you.
//   wish: what every shy person here wants (when it is not a mix).
const CROWDS = {
  villita:    { style: "street", poses: ["stand", "talk", "breathe", "stand", "tree"],     group: 3, hush: 0.5,  spark: 0.25 },
  parks:      { style: "yoga",   poses: ["dog", "warrior", "tree", "reach", "jog"],        group: 3, hush: 0.42, spark: 0.35 },
  studio:     { style: "yoga",   poses: ["reach", "warrior", "breathe", "dog", "sit"],     group: 4, hush: 0.42, spark: 0.45 },
  graduation: { style: "street", poses: ["clap", "sit", "clap", "sway", "cheer"],          group: 4, hush: 0.36, spark: 0.55 },
  sweatfest:  { style: "yoga",   poses: ["dance", "pushup", "cheer", "jog", "warrior"],    group: 4, hush: 0.36, spark: 0.7 },
  gala:       { style: "fancy",  poses: ["talk", "clap", "paddle", "film", "dance"],       group: 4, hush: 0.42, spark: 0.6, returns: 0.72 },
  popups:     { style: "yoga",   poses: ["carry", "breathe", "sit", "warrior", "carry"],   group: 3, hush: 0.6,  spark: 0.1 },
  ddlm:       { style: "flowers", poses: ["breathe", "sway", "stand", "sit", "talk"],      group: 4, hush: 0.34, spark: 0.4, friendly: true, wish: "Stay?" },
  muralpark:  { style: "street", poses: ["film", "clap", "cheer", "talk", "dance"],        group: 4, hush: 0.42, spark: 0.6, friendly: true },
  warmup:     { style: "yoga",   poses: ["breathe", "reach", "tree"],                      group: 3, hush: 0,    spark: 0.15 }
};


// ==========================================================
//  FINDING A PLACE TO STAND
// ==========================================================

// Keeps a piece of floor free for one thing, so people and props never stand inside each other.
// Says how high the floor is, or null when there is no room. hill is how uneven the floor may be.
function claim(world, x, half, hill = 6) {
  world.taken = world.taken || [];
  const y = groundAt(world, x);
  if (y === null || world.taken.some(([from, to]) => x + half > from && x - half < to)) return null;
  for (let step = -half; step <= half; step += 20) {
    const floor = groundAt(world, x + step);
    if (floor === null || Math.abs(floor - y) > hill) return null;       // a gap or a hill
  }
  const near = (thing, extra) => Math.abs(thing.x + (thing.w || 0) / 2 - x) < half + extra + (thing.w || 0) / 2 && Math.abs(thing.y - y) < 130;
  if (world.boxes.some(b => near(b, 6)) || world.cacti.some(c => near(c, 20)) || world.springs.some(s => near(s, 34))) return null;
  if (world.signs.some(s => near(s, 70)) || near(world.bell, 60)) return null;
  if (world.gadgets.some(g => !/floor|paint|paving|sidewalk|runway/i.test(g.kind) && near(g, 50))) return null;     // paint on the floor is fine
  world.taken.push([x - half, x + half]);
  return y;
}

function addCrowd(world, level) {
  const plan = CROWDS[level.id];
  world.joined = world.joined || 0;
  world.folks = world.awake = 0;
  world.light = 0;
  world.lightX = 260;
  if (!plan || !plan.group) return;
  if (level.lessons) return addClassmates(world, plan);

  let number = level.seed || level.order * 100;                                  // so every level has its own people
  for (let x = 520; x < world.bell.x - 480; x += 60) {
    const half = plan.group * 27, y = claim(world, x, half);
    if (y === null) continue;
    putGroup(world, plan, x, y, half, number += plan.group);
    x += half + 250;
  }
  // Then one or two people in every spot that is still empty, on the hills, too.
  for (let x = 480; x < world.bell.x - 480; x += 40) {
    const lonely = !world.gadgets.some(g => g.kind === "crowd" && Math.abs(g.x - x) < 430);
    if (!lonely) continue;
    const pair = claim(world, x, 54, 40), y = pair ?? claim(world, x, 27, 40);
    if (y !== null) putGroup(world, plan, x, y, pair === null ? 27 : 54, number += 3, pair === null ? 1 : 2);
  }
  if (plan.party === false) return;
  // The welcome party at the bell.
  for (let i = 0; i < 12; i++) {
    const x = world.bell.x - 430 + i * 62 + (i > 6 ? 90 : 0), y = groundAt(world, x);
    const founder = world.gadgets.some(g => g.kind === "friend" && Math.abs(g.x - x) < 46);
    const inTheArch = Math.abs(Math.abs(x - world.bell.x) - 90) < 50;
    if (y !== null && !founder && !inTheArch && !somethingAt(world, x, y) && x < world.length - 40) putGroup(world, plan, x, y, 20, number += 3, 1, true);
  }
}

// The warm-up only needs three friends to breathe with, and a few at the bell.
function addClassmates(world, plan) {
  const board = world.gadgets.find(g => g.move === "breathe"), at = board.x + 390;
  putGroup(world, plan, at, groundAt(world, at), 81, 40, 3);
  if (plan.party === false) return;
  for (let i = 0; i < 6; i++) putGroup(world, plan, world.bell.x - 380 + i * 52, world.bell.y, 20, 50 + i * 3, 1, true);
}

function putGroup(world, plan, x, y, half, number, howMany = plan.group, atBell = false) {
  const folks = [];
  for (let i = 0; i < howMany; i++) {
    const who = People.make(number + i, plan.style), dx = howMany === 1 ? 0 : -half + 27 + i * 54;
    folks.push({
      who, dx, up: 3 + (i % 2) * 5 + y - (groundAt(world, x + dx) ?? y), flip: Art.kit.hash(number + i, 41) > 0.5,
      pose: plan.poses[(number + i) % plan.poses.length], from: null, blend: 1, awake: 0, waking: false,
      wish: !atBell && i === 1 && !world.lessons ? nextWish(world, x + dx) : null
    });
  }
  world.folks += howMany;
  world.gadgets.push({ kind: "crowd", x, y, homeX: x, homeY: y, clock: 0, folks, atBell, half });
}


// ==========================================================
//  SHY PEOPLE
// ==========================================================

const WISHES = ["Jump?", "Spin?", "Stay?"];
function nextWish(world, x) {
  world.wishes = (world.wishes || 0) + 1;
  const only = CROWDS[world.id].wish;
  const easy = world.id === "villita" && world.wishes < 3;               // the first two are easy
  const wish = only || (easy ? "Jump?" : WISHES[(world.wishes - 1) % WISHES.length]);
  const danger = world.enemies.some(e => Math.abs(e.homeX - x) < e.range + 260);
  return wish === "Stay?" && danger ? (only ? null : "Jump?") : wish;    // nobody should stand still next to a baddie
}

function wishCameTrue(one, h, far, dt) {
  if (far > 230) { one.waited = 0; return false; }
  if (one.open) {                                                        // the move Open arms: a jump, a spin or a moment beside them. Everything is fine
    one.waited = Math.abs(h.vx) < 8 && h.onGround ? (one.waited || 0) + dt : 0;
    return !h.onGround && h.vy < -150 || h.spinning && h.onGround || one.waited > 0.6;
  }
  if (one.wish === "Jump?") return !h.onGround && h.vy < -150;
  if (one.wish === "Spin?") return h.spinning && h.onGround;
  one.waited = Math.abs(h.vx) < 8 && h.onGround ? (one.waited || 0) + dt : 0;
  return one.waited > 0.6;
}

// Friends side by side who wish for the same thing? Then only the one closest to you says it, or their bubbles lie on top of each other.
function asksForAll(g, one) {
  const far = friend => Math.abs(hero.x - g.x - friend.dx);
  return !g.folks.some(friend => friend.wish === one.wish && !friend.waking && Math.abs(friend.dx - one.dx) < 140 && far(friend) < far(one));
}

const seesWish = (one, x) => one.wish && !one.waking && Math.abs(hero.x - x) < 520;

// Where is the middle of the bubble? x, y: the feet of the shy person.
function wishPlace(x, y) {
  const matAbove = world.marbles.some(m => !m.got && Math.abs(m.x - x) < 80 && Math.abs(m.y - y + 122) < 60);
  const bigger = readable(18) / 18;                                      // on a phone the whole bubble grows, and its tail stays where it was
  return { x: x + 6, y: y - (matAbove ? 176 : 122) + 28 - 28 * bigger, bigger };
}

// Words that fly up, like "Sound Bath!", would go right through a wish? Then they start over it. Gives back where.
// But Xochi talks up there? Then your own words go beside hers, if that is not far. All others stay where they are, or they would fly behind hers.
function overTheWishes(world, x, y, text) {
  const half = text.length * 8, way = 60;                                // half as wide as the words, about. way: so far they fly up
  let up = y;
  for (const g of world.gadgets) if (g.kind === "crowd") for (const one of g.folks) {
    if (!seesWish(one, g.x + one.dx) || !asksForAll(g, one)) continue;
    const wish = wishPlace(g.x + one.dx, g.y - one.up), tall = 20 * wish.bigger + 16;
    if (Math.abs(wish.x - x) < half + 52 * wish.bigger && up > wish.y - tall && up - way < wish.y + tall) up = wish.y - tall;
  }
  if (up === y || !buddy.words || up - way > view.y + buddy.under) return { x, y: up };
  const beside = Math.max(x, view.x + buddy.edge + half + 60), yours = Math.abs(x - hero.x) < 60 && beside - x < 280 && beside + half < view.x + view.w;
  return beside === x || yours ? { x: beside, y: up } : { x, y };
}

function drawCrowdWish(ctx, one, x, y, t) {
  if (!seesWish(one, x)) return;
  const place = wishPlace(x, y);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (520 - Math.abs(hero.x - x)) / 120);
  ctx.translate(place.x, place.y + Math.sin(t * 3 + x) * 3);
  ctx.scale(place.bigger, place.bigger);
  ctx.beginPath();
  Art.kit.roundBox(ctx, -50, -17, 100, 34, 14);
  ctx.moveTo(-10, 16);
  ctx.lineTo(-12, 28);
  ctx.lineTo(4, 16);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#2b1b33";
  ctx.lineWidth = 5;
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.stroke();
  ctx.fill();
  WISH_PICTURES[one.wish](ctx, t);
  ctx.fillStyle = "#2b1b33";
  ctx.font = 'bold 18px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(one.wish, 13, 1);
  ctx.restore();
}

// A little picture of what to do, for kids who do not read yet. The middle is at -32, 0.
const WISH_PICTURES = {
  "Jump?"(ctx, t) {
    const hop = Math.abs(Math.sin(t * 5)) * 5;
    ctx.beginPath();
    Art.kit.polygon(ctx, [-32, -10 - hop + 4, -22, 1 - hop + 4, -28, 1 - hop + 4, -28, 9 - hop + 4, -36, 9 - hop + 4, -36, 1 - hop + 4, -42, 1 - hop + 4]);
    ctx.fillStyle = "#e2503f";
    ctx.fill();
  },
  "Spin?"(ctx, t) {
    ctx.save();
    ctx.translate(-32, 0);
    ctx.rotate(t * 5);
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0.6, Math.PI * 1.85);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#17876f";
    ctx.stroke();
    ctx.beginPath();
    Art.kit.polygon(ctx, [2, -7, 14, -7, 8, 3]);
    ctx.fillStyle = "#17876f";
    ctx.fill();
    ctx.restore();
  },
  "Stay?"(ctx, t) {
    for (const side of [-1, 1]) {                                          // two feet that do not move
      ctx.beginPath();
      Art.kit.oval(ctx, -32 + side * 5.5, 3, 4, 7);
      Art.kit.circle(ctx, -32 + side * 5.5, -8, 2.6);
      ctx.fillStyle = "#7a4fa0";
      ctx.fill();
    }
  }
};


// ==========================================================
//  THE PEOPLE JOIN IN, AND COPY YOU
// ==========================================================

// How close do you have to be? People in FRONT of you wake up sooner, so you can see it happen.
// moreReach: with a light of your own you reach a little farther. (1.2 = one fifth more)
function wakeReach(x, h) {
  return ((x - h.x) * h.dir > 0 ? Math.min(420, view.w * 0.42) : 190) * (world.moreReach || 1);
}

GADGETS.crowd = {
  layer: "back",

  update(world, g, h, dt) {
    if (Math.abs(h.x - g.x) > 1500 && !world.won) return;                // too far away to matter
    if (g.waitsFor && !(g.waitsFor.awake > 0.7)) return;                 // they get up when somebody else is awake, like Doña Meche
    for (const one of g.folks) {
      const x = g.x + one.dx, far = Math.abs(h.x - x);
      const close = Math.abs(h.y - g.y) < 330 && (one.wish ? wishCameTrue(one, h, far, dt) : far < wakeReach(x, h));
      if (!one.waking && (close || (g.atBell && world.won))) wakeUp(world, g, one);
      if (one.waking) one.awake = Math.min(1, one.awake + dt * 3.4);
      one.hop = Math.max(0, (one.hop || 0) - dt * 2.4);                  // 1 = just woke up. Yippee!
      changePose(one, poseNow(world, g, one, far), dt);
    }
    const alone = !g.atBell && h.x > g.x + g.half + 240 && g.folks.some(one => !one.waking);
    g.cloud = Math.max(0, Math.min(1, (g.cloud || 0) + (alone ? dt : -dt * 2)));      // a little Hush sits down on people you leave
  },

  draw(ctx, g, t) {
    for (const one of g.folks) {
      if (!onScreen(g.x + one.dx, 60)) continue;
      const hop = Math.abs(Math.sin(one.hop * Math.PI * 1.5)) * 20 * one.hop;
      People.draw(ctx, one.who, one.pose2 || one.pose, g.x + one.dx, g.y - one.up - hop, t + one.dx,
        { size: 0.98, flip: one.flip, awake: one.awake, from: one.from, blend: one.blend });
      if (asksForAll(g, one)) drawCrowdWish(ctx, one, g.x + one.dx, g.y - one.up, t);
    }
    if (g.cloud > 0 && CROWDS[world.id].hush && !CROWDS[world.id].friendly) drawLittleHush(ctx, g, t);
  }
};

function drawLittleHush(ctx, g, t) {
  const asleep = g.folks.filter(one => !one.waking), middle = asleep.length ? asleep.reduce((sum, one) => sum + one.dx, 0) / asleep.length : 0;
  const high = asleep.some(one => one.wish) ? 176 : 132;                  // stay above what they say
  ctx.save();
  ctx.translate(g.x + middle, g.y - high - (1 - g.cloud) * 40 + Math.sin(t * 1.3 + g.x) * 4);
  ctx.scale(0.42, 0.42);
  drawHushFace(ctx, 0, 0, t + g.x, g.cloud, {});
  ctx.restore();
}

function wakeUp(world, g, one) {
  one.waking = true;
  one.hop = 1;
  world.joined++;
  world.awake++;
  MyClass.meet(one.who, world);                                          // the first new face comes to your class from now on (neighbors.js)
  buddy.joy = 1;
  world.peek = 1;                                                        // the Hush opens one eye. What was that?
  Sound.play("join");
  burst(world, g.x + one.dx, g.y - 74, one.wish ? 14 : 5, ["#ffe27a", "#ffffff", "#ffb347"]);
  if (one.wish) dropCoins(world, g.x + one.dx, g.y - 80, 3);             // a thank-you
  runPlugs("woke", world, g, one);
}

// What should this person do right now? The farther away, the later they copy you, like a wave.
function poseNow(world, g, one, far) {
  if (one.hop > 0) return "cheer";
  if (one.awake < 1) return one.pose;
  if (world.won) return g.atBell || far < 700 ? "cheer" : one.pose;
  if (world.breath && far < 420) return "breathe";
  const mood = world.mood, since = mood ? world.time - mood.at - far / 1100 : -1;
  return since > 0 && since < 0.9 && far < 460 ? mood.pose : one.pose;
}

function changePose(one, pose, dt) {
  const now = one.pose2 || one.pose;
  if (pose !== now) { one.from = now; one.pose2 = pose; one.blend = 0; }
  one.blend = Math.min(1, one.blend + dt * (one.hop > 0 ? 9 : 4));
}

// Every step: watch the hero, spread the light, and breathe together.
function updateCrowd(world, h, dt) {
  if (!world.folks) return;
  if (!h.onGround && h.vy < -300) world.mood = { pose: "cheer", at: world.time };
  if (h.spinning && h.onGround) world.mood = { pose: "dance", at: world.time };
  const share = Math.min(1, world.awake / world.folks * 1.1);
  world.light += (share - world.light) * Math.min(1, dt * 1.5);
  if (Math.floor(world.time * 4) !== Math.floor((world.time - dt) * 4)) shareLight();        // four times a second
  spreadLight(world, h, dt);
  breatheTogether(world, h, dt);
}

// At the gala, the Hush goes away. And then, near the end...
function hushIsBack(world, h) {
  const place = CROWDS[world.id].returns;
  return Boolean(place) && h.x > world.length * place;
}

// How far away does the Hush stay? Farther after each lantern, closer when you leave people behind.
function hushDistance(world, h) {
  const plan = CROWDS[world.id], lit = world.lanterns.filter(lantern => lantern.lit).length;
  if (hushIsBack(world, h)) return 90;
  let met = 0, up = 0;
  for (const g of world.gadgets) {
    if (g.kind !== "crowd" || g.atBell || g.x > h.x - 200) continue;
    met += g.folks.length;
    up += g.folks.filter(one => one.waking).length;
  }
  const kind = met ? up / met : 1;                                       // 1 = you woke up everybody so far
  world.creeping = met > 5 && kind < 0.6 && !CROWDS[world.id].friendly;
  return [300, 520, 900, 1400][Math.min(3, lit)] * Math.max(0.2, kind * 1.6 - 0.6);
}

function spreadLight(world, h, dt) {
  world.peek = Math.max(0, (world.peek || 0) - dt * 0.8);
  if (!world.hushFar || Math.floor(world.time * 4) !== Math.floor((world.time - dt) * 4)) world.hushFar = hushDistance(world, h);
  const away = world.won && !hushIsBack(world, h);
  const goal = away ? world.length + 2000 : h.x + world.hushFar;
  const speed = world.won ? 1.6 : goal > world.lightX ? 2.6 : 0.7;       // it comes back slowly
  world.lightX += (goal - world.lightX) * Math.min(1, dt * speed);
}


// ==========================================================
//  BREATHE TOGETHER
//  Stand still next to people who joined in. In... and out.
//  You get a heart and coins, once for every group.
// ==========================================================

const BREATH = { wait: 0.8, takeIn: 1.5, letOut: 1.7, coins: 10 };       // seconds, and a thank-you

function breatheTogether(world, h, dt) {
  const handsOff = !keys.left && !keys.right && !keys.jump && !keys.spin && Thumbs.count() === 0;                // really let go!
  const calm = handsOff && h.onGround && Math.abs(h.speed) < 8 && !h.winding && !h.hurt && !world.won;
  const group = calm && world.gadgets.find(g => g.kind === "crowd" && !g.breathed && !g.atBell && Math.abs(g.x - h.x) < g.half + 200
    && Math.abs(g.y - h.y) < 60 && g.folks.every(one => one.awake === 1 || one.wish));
  if (!group) { world.calmFor = 0; world.breath = null; return; }

  world.calmFor = (world.calmFor || 0) + dt;
  if (world.calmFor < BREATH.wait) return;
  if (!world.breath) {
    world.breath = { x: group.x, y: group.y, age: 0 };
    Sound.play("breathe");
  }
  world.breath.age += dt;
  if (world.breath.age < BREATH.takeIn + BREATH.letOut) return;
  group.breathed = true;
  world.breath = null;
  world.calmFor = 0;
  world.breaths = (world.breaths || 0) + 1;
  if (world.hearts < 6) world.hearts++;
  Sound.play("heart");
  burst(world, h.x, h.y - 60, 16, ["#ff5d8f", "#ffd23f", "#ffffff"]);
  say(world, h.x, h.y - 110, "That feels good!");
  if (!world.calm) world.coinCount += BREATH.coins;
  runPlugs("breathed", world, h);
}

// How full of air is everybody? 0 is empty, 1 is full.
function breathSize(breath) {
  if (breath.age < BREATH.takeIn) return Math.sin(breath.age / BREATH.takeIn * Math.PI / 2);
  return Math.max(0, Math.cos((breath.age - BREATH.takeIn) / BREATH.letOut * Math.PI / 2));
}

// Warm light behind everybody. This one is drawn first.
function drawBreathLight(ctx, world, h) {
  if (!world.breath) return;
  const full = breathSize(world.breath);
  Art.kit.glow(ctx, h.x, h.y - 40, 160 + full * 260, "255, 240, 190", 0.4 + full * 0.5);
}

function drawBreath(ctx, world, h) {
  if (!world.breath) return drawAlmostBreath(ctx, world, h);
  const full = breathSize(world.breath), y = h.y - 40;
  ctx.beginPath();
  ctx.arc(h.x, y, 60 + full * 95, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.stroke();
  label(world.breath.age < BREATH.takeIn ? "Breathe in..." : "...and out", h.x, y - 175, 26, "center");
}

// You stand still next to friends: a ring starts to close. Wait for it!
function drawAlmostBreath(ctx, world, h) {
  const ready = (world.calmFor || 0) / BREATH.wait;
  if (ready < 0.2) return;
  ctx.beginPath();
  ctx.arc(h.x, h.y - 40, 60, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, ready));
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.stroke();
}


// ==========================================================
//  THE HUSH
// ==========================================================

// Gray air over the part of the background where nobody has joined in yet. Drawn before the world, so the game stays clear.
function drawHush(ctx, view, world, t) {
  const plan = CROWDS[world.id];
  if (!plan || !plan.hush || plan.friendly) return;                      // a friendly Hush: see below
  const back = hushIsBack(world, hero), hiding = plan.returns && !back && world.lanterns[1] && world.lanterns[1].lit;
  const edge = world.lightX - view.x, thick = back ? 0.6 : plan.hush * (1 - world.light * 0.45);
  if (edge > view.w + 80) return;

  ctx.save();
  ctx.globalAlpha = thick;
  ctx.translate(edge, 0);
  ctx.fillStyle = Art.kit.gradient(ctx, "hush", 0, 0, 520, 0, ["rgba(126, 126, 148, 0)", "rgba(126, 126, 148, 0.35)", "rgba(126, 126, 148, 0.85)", "rgba(126, 126, 148, 1)"]);
  ctx.fillRect(0, -view.sky, Math.max(0, view.w - edge), view.sky + view.h + view.soil);
  ctx.restore();
  for (let i = 0; i < 9; i++) {                                          // fog that rolls along the edge and over the floor
    const drift = Math.sin(t * 0.35 + i * 1.9) * 34, low = i > 3;
    const x = edge + (low ? 90 + (i - 4) * 170 : 150 + (i % 2) * 110) + drift, y = low ? 372 + (i % 2) * 34 : 60 + i * 96;
    Art.kit.glow(ctx, x, y, low ? 150 : 130, "206, 205, 222", Math.min(1, thick * 1.5));
  }
  if (hiding) return;                                                    // gone! Or is it?
  const near = world.breath ? breathSize(world.breath) * 60 : 0;         // it likes it when you breathe
  if (back) return drawHushFace(ctx, edge + 230 + Math.sin(t * 0.5) * 12, 190 + Math.sin(t * 0.8) * 10, t, 1, { watch: 1, size: 1.45 });
  drawHushFace(ctx, edge + 215 - near + world.peek * 30 + Math.sin(t * 0.5) * 12, 178 + Math.sin(t * 0.8) * 10, t, thick,
    { smile: world.breath ? 1 : 0, peek: world.peek, watch: world.creeping && !world.breath ? 1 : 0 });
}

// On Día de los Muertos the Hush is not far away. It floats next to you, and slowly turns from gray to warm.
// It comes along to the new home, too. When you ring the bell there, it settles down above everybody.
function drawFriendlyHush(ctx, view, world, t) {
  if (!(CROWDS[world.id] || {}).friendly) return;
  const pal = world.pal || (world.pal = { x: view.x + view.w + 260, y: view.y + 150, t });
  const follow = Math.min(1, Math.max(0, t - pal.t) * 3.4);
  pal.t = t;
  const nextX = world.won ? hero.x - Math.min(490, view.w * 0.5) : Math.min(hero.x + 240, view.x + view.w - 90);
  pal.x += (nextX - pal.x) * follow * (world.won ? 0.35 : 1);
  pal.y += (Math.max(view.y + 130, hero.y - 215) - pal.y) * follow;
  const x = pal.x, y = pal.y + Math.sin(t * 0.8) * 9;
  const warm = world.id === "ddlm" ? Math.max(0, Math.min(1, (hero.x / world.length - 0.09) * 12)) : 1;
  Art.kit.glow(ctx, x, y, 150, "255, 214, 130", 0.8 * warm);
  drawHushFace(ctx, x, y, t, 1, { smile: 1, peek: world.peek, color: Art.kit.mix("#c3c2d6", "#ffe3ae", warm), line: Art.kit.mix("#7c7b92", "#8a5a3c", warm), edge: 3 });
}

// A big soft cloud with sleepy eyes. It is not mean. It is just very, very quiet.
// smile: 0 or 1.   peek: 1 = one eye open.   watch: 1 = both eyes open, looking at you.   Every now and then it yawns.
function drawHushFace(ctx, x, y, t, thick, { smile = 0, peek = 0, watch = 0, size = 1, edge = 0, color = "#c3c2d6", line = "#7c7b92" } = {}) {
  const yawn = smile || peek || watch ? 0 : Math.max(0, Math.sin(t * 0.55) - 0.86) * 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.globalAlpha = Math.min(0.96, thick * 2.2);
  ctx.fillStyle = color;
  ctx.strokeStyle = line;
  ctx.lineWidth = edge * 2;
  ctx.beginPath();
  for (const [dx, dy, r] of [[0, 0, 46], [-44, 12, 32], [44, 12, 34], [-20, -26, 32], [24, -24, 34], [0, 22, 40]]) {
    ctx.moveTo(dx + r, dy);
    ctx.arc(dx, dy + Math.sin(t * 0.9 + dx) * 2, r, 0, Math.PI * 2);
  }
  if (edge) ctx.stroke();                                                // the fill covers the inside half
  ctx.fill();
  ctx.fillStyle = ctx.strokeStyle = line;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (!watch) { ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-17, 7, -8, 0); }
  if (peek < 0.15 && !watch) { ctx.moveTo(8, 0); ctx.quadraticCurveTo(17, 7, 26, 0); }
  if (yawn < 0.1) { ctx.moveTo(-5 - smile * 5, 20 - smile * 2); ctx.quadraticCurveTo(0, 17 + smile * 12, 5 + smile * 5, 20 - smile * 2); }
  ctx.stroke();
  if (peek >= 0.15 && !watch) { ctx.beginPath(); Art.kit.circle(ctx, 17, 1, 6); ctx.fill(); }
  if (watch) for (const eye of [-17, 17]) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); Art.kit.circle(ctx, eye, 0, 9.5); ctx.fill();
    ctx.fillStyle = line;
    ctx.beginPath(); Art.kit.circle(ctx, eye - 3.5, 2.5, 5); ctx.fill();   // looking down at you
  }
  if (yawn >= 0.1) { ctx.beginPath(); ctx.ellipse(0, 21, 5 + yawn * 3, 3 + yawn * 8, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}


// ==========================================================
//  XOCHI, THE LITTLE LIGHT WHO FLIES WITH YOU
// ==========================================================

// speed: how fast Xochi flies.   joy: 1 = somebody just woke up!   far: so far her words make room.   start, edge, over, under: here her bubble ends in the picture, on the left, on the right, on top and below.   list: lines that belong together. Each one gets its full time.
const buddy = { x: 0, y: 0, speed: 0, joy: 0, words: "", left: 0, shown: 0, far: 0, start: 0, edge: 0, over: 0, under: 0, waiting: [], list: [] };
const XOCHI_EDGE = 56;                                                   // Xochi's middle stays this far away from the edge of the picture
const GO_BACK = "Some people are still asleep. Should we go back?";      // the one line that can not wait: soon the bell rings
let buddyPuppet = null;

function meetBuddy(world, h) {
  const talk = LEVELS[levelNumber].talk || (BOOK[world.id] || {}).talk || [];      // a level of a chapter brings its own words
  buddyPuppet = buddyPuppet || buildPreset(HEROES.find(one => one.id === "mascot"));
  Object.assign(buddy, { x: h.x - 60, y: h.y - 90, speed: 0, joy: 0, words: "", left: 0, shown: 0, aside: false, waiting: [], list: [], bellRang: false });
  buddy.talk = talk.map(([at, words]) => ({ at, words: whatToSay(world, at, words), said: false }));
}

// Some lines change with what you did.
function whatToSay(world, at, words) {
  const early = ["villita", "parks", "studio"].includes(world.id);
  if (at === "bell" && early) return () => asleepSoFar(world) > world.folks * 0.4 ? GO_BACK : words;
  if (world.id === "muralpark" && at === "lantern 1" && savings.owned.length) return () => ["See? They put your things in here!"].concat([].concat(words).slice(1));
  if (world.id === "villita" && at === "start" && !Story.isOn()) return () => "I'm Xochi! " + words;      // in the Story she said hello in the opening
  if (words.includes(HER.likeHerStreet) && !Story.isOn()) return () => words[0];          // "her" is Margarita. Only the Story has told you about her street
  return () => words;
}

// Say something right now. The rest of a list is told after it.
function xochiSays(words) {
  const later = linesOfAList();
  if (later.length) buddy.list.push(words);              // then this line gets its full time, too
  buddy.waiting = [words, ...later];
  buddy.left = 0;
}
function xochiIsDone() { return buddy.left <= 0 && buddy.waiting.length === 0; }

// Everybody you could have met before the bell, and who still sleeps.
function asleepSoFar(world) {
  return world.gadgets.filter(g => g.kind === "crowd" && !g.atBell).reduce((sum, g) => sum + g.folks.filter(one => !one.waking).length, 0);
}

// The talk list: "start", "lantern 1", "lantern 2", "bell" (almost there), "won" (it rings), or a place in the level from 0 to 1.
// In a level with lessons also "board 1", "board 2"...: you just did what this board shows.
function isTime(world, h, at) {
  if (at === "won") return world.won;
  if (at === "start") return world.time > 0.8 && !world.words.some(word => word.text === world.name);      // first you can read the name of the level
  if (at === "lantern 1") return Boolean(world.lanterns[0] && world.lanterns[0].lit);
  if (at === "lantern 2") return Boolean(world.lanterns[1] && world.lanterns[1].lit);
  if (at === "bell") return h.x > world.bell.x - 1500;
  if (String(at).startsWith("board ")) return Boolean((world.gadgets.filter(g => g.kind === "lesson")[at.slice(6) - 1] || {}).done);
  return h.x > world.length * at && h.onGround && !h.hurt;
}

function updateBuddy(world, h, dt) {
  if (!CROWDS[world.id]) return;
  const pull = Math.min(1, dt * 7);
  const sign = world.signs.find(s => Math.abs(s.x - buddy.x) < 230 && Math.abs(s.y - h.y) < 150);
  const highest = sign ? Math.min(h.y - 84, sign.y - 124 - 28 * readable(15) / 15) : h.y - 84;      // fly over signs, so you can read them
  const before = buddy.x, board = lessonFor(world, h);                   // in the warm-up, Xochi waits on the next board
  const inside = x => Math.max(view.x + XOCHI_EDGE, Math.min(view.x + view.w - XOCHI_EDGE, x)), goal = inside(board ? board.x + 128 : h.x - h.dir * 56);
  buddy.x += (goal - buddy.x) * (board ? pull * 0.6 : pull);
  if (!board) buddy.x = inside(buddy.x);                 // on a narrow phone she stays in the picture, also when you are fast
  if (dt > 0) buddy.speed += ((buddy.x - before) / dt - buddy.speed) * Math.min(1, dt * 8);
  buddy.joy = Math.max(0, buddy.joy - dt * 1.6);
  buddy.y += ((board ? board.y - 262 : highest) + Math.sin(world.time * 3) * 7 - buddy.y) * pull;
  if (world.won && !buddy.bellRang) Object.assign(buddy, { bellRang: true, waiting: [], list: [] });      // the bell rings! What was still waiting is old news now
  for (const line of buddy.talk) {
    if (line.said || !isTime(world, h, line.at)) continue;
    line.said = true;
    hearNews(line.words());
  }
  if (world.creeping && !world.warned && world.time > 6) {
    world.warned = true;
    hearNews("The Hush is creeping up. Somebody back there is still asleep!");
  }
  if (world.breath) return;                              // shh, we are breathing
  buddy.left -= dt;
  buddy.shown += dt;
  const enough = buddy.shown > 1.8 && !buddy.list.includes(buddy.words);                // a line of a list stays, so you can read it
  const hurry = buddy.waiting.length && (enough || buddy.waiting[0] === GO_BACK);       // news!
  if (buddy.left <= 0 || hurry) {
    buddy.words = buddy.waiting.shift() || "";
    buddy.shown = 0;
    buddy.aside = typeof Lights !== "undefined" && Lights.highUp(world, h);            // coins hang high up there? Then these words stay beside them, or over them if there is lots of sky
    if (buddy.words) { buddy.left = 2 + buddy.words.length * 0.05; Sound.play("chime"); }
  }
}

// Only the newest line waits. Old news is boring. But lines that belong together are all told, one after the other.
function hearNews(words) {
  const lines = [].concat(words), later = linesOfAList();
  buddy.waiting = words === GO_BACK ? [words, ...later] : [...later, ...lines];
  if (lines.length > 1 || words === GO_BACK) buddy.list.push(...lines);
}
const linesOfAList = () => buddy.waiting.filter(line => buddy.list.includes(line));      // the ones that still wait

// How bright Xochi is. It starts with the "spark" of the level and grows with every person.
function buddyLight(world) {
  const start = CROWDS[world.id].spark;
  return (start + (1 - start) * world.light) * (1 - (world.dim || 0) * 0.9);
}

function drawBuddy(ctx, world, t) {
  if (!CROWDS[world.id]) return;
  const light = buddyLight(world), flicker = 1 + Math.sin(t * 7) * 0.04, size = 0.32 + light * 0.44;
  Art.kit.glow(ctx, buddy.x, buddy.y - 16, (34 + light * 146) * flicker, "255, 205, 90", 0.5 + light * 0.4);
  Art.kit.glow(ctx, buddy.x, buddy.y - 20, (26 + light * 50) * flicker, "255, 250, 215", 1);
  if (heroNow().id === "mascot") return pointToMat(ctx, world, t);      // you ARE Xochi, so here is only a spark. It shows the way, too
  ctx.save();
  ctx.translate(buddy.x, buddy.y);
  ctx.rotate(Math.max(-0.4, Math.min(0.4, buddy.speed * 0.0007)));         // leans into the wind
  const pop = size * (1 + Math.sin(buddy.joy * Math.PI) * 0.22), flap = 1 + Math.sin(t * 9) * 0.05;
  ctx.scale(pop * (2 - flap), pop * flap);
  drawAnyHero(ctx, buddyPuppet, { ...actor(buddy.joy > 0.1 ? "happy" : "jump", t), dir: Math.abs(buddy.speed) > 40 ? Math.sign(buddy.speed) : hero.dir }, t);
  ctx.restore();
  pointToMat(ctx, world, t);
}

// With the welcome board from the new home, Xochi shows the way to hidden mats. Is the board Loved? Then she shows you who still sleeps, too (grown.js).
function pointToMat(ctx, world, t) {
  if (!homePower("compass")) return;
  if (homePower("compass") > 1 && typeof Grown !== "undefined") Grown.drawSign(ctx, world, buddy.x, buddy.y, t);
  const mat = world.marbles.filter(one => !one.got && Math.hypot(one.x - hero.x, one.y - hero.y) < 760)
    .sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
  if (!mat) return;
  const angle = Math.atan2(mat.y - buddy.y, mat.x - buddy.x);
  for (let i = 0; i < 3; i++) {
    const reach = 40 + ((t * 60 + i * 26) % 78);
    ctx.globalAlpha = 1 - (reach - 40) / 78;
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    Art.kit.star(ctx, buddy.x + Math.cos(angle) * reach, buddy.y - 12 + Math.sin(angle) * reach, 4, 9, 3, 0);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Where the last heart ends, seen from the left edge of the picture. drawScore in game.js paints them. More hearts, more room.
function heartsEnd() {
  if (world.warmup || world.extra || world.practice) return 0;           // no hearts up there
  const hearts = Math.max(startHearts(), world.hearts);
  return 50 + (hearts - 1) * Math.min(36, 200 / hearts);
}

// The speech bubble. It stays at the top, so you can read while you run.
function drawBuddyWords(ctx, view) {
  if (!buddy.words || world.breath || world.counting || !["play", "still"].includes(scene)) return;      // a page is open? Then its words are the ones to read
  const lesson = lessonFor(world, hero), tower = view.sky > 130, above = lesson && tower;      // sitting on a warm-up board? Then the words go next to Xochi...
  const onBoard = lesson && !above;                                        // ...or above, if there is lots of sky
  const letters = readable(19), high = letters * (onBoard ? 1.21 : 1.32);
  const flat = !tower && letters > 20, little = flat && world.tries;       // a phone held sideways: the Pause button sits in the corner on the right. little: the little level of a new move (lights.js)
  const most = buddy.aside ? (tower ? 25 : 19) : view.w < 620 ? 19 : 34;                        // letters on one line
  const half = Math.max(17, buddy.words.length / 2 + 4);                                        // two lines, about as long as each other
  ctx.save();
  ctx.font = "bold " + letters + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const widthOf = lines => 34 + Math.max(...lines.map(line => ctx.measureText(line).width));
  let lines = splitWords(buddy.words, onBoard ? half : world.tries ? Math.min(most, half) : most);
  const hearts = !tower && !onBoard && !world.tries ? heartsEnd() + 14 : 0, room = view.w / view.zoom - hearts - 176 / view.scale;      // room: from the last heart to the Pause button
  for (let fewer = most; hearts && widthOf(lines) > room && fewer > 14;) lines = splitWords(buddy.words, --fewer);      // lots of hearts on a small phone? Then shorter lines
  const wide = widthOf(lines), tall = (onBoard ? 12 : 22) + lines.length * high;
  const edge = (side, from) => from + (side - from) / view.zoom;           // the camera leans in, so you see a bit less of the picture
  const left = edge(view.x, hero.x), right = edge(view.x + view.w, hero.x), top = edge(view.y, hero.y - 60);
  const powers = tower && buddy.aside ? Object.values(hero.power && hero.power.left || {}).filter(Boolean).length : 0;      // words up high start beside the small pictures of your powers
  const least = left + wide / 2 + (tower || world.tries ? 12 + powers * 50 : Math.max(view.w > 620 ? 140 : 130, hearts));        // not on top of the hearts and coins. In the little level of a new move there are none
  const free = little || buddy.aside ? least : buddy.x + 60;               // in the little level the words go to the left, so you see what comes on the right
  const last = right - wide / 2 - (tower ? 12 : flat ? 200 / view.scale : 92);
  let x = Math.max(least, Math.min(last, free));
  if (world.tries && !tower) x += roomForPlanks(world, x, wide, last);
  let bottom = Math.min(view.y + (flat ? 20 : view.w > 620 ? 88 : 64) + tall, buddy.y - 40);     // up high, out of the way
  const over = Math.max(view.y + 14, view.y - view.sky + view.notch + 152 + tall);               // over the high coins, but under the number of people who are awake
  if (tower) bottom = Math.min(bottom, buddy.aside ? over : view.y + 150);                       // lots of sky? Then many lines grow up, not down
  else bottom = Math.max(bottom, top + tall + (hearts && !flat ? 24 : 6));       // but never past the edge of the picture. On a tablet and a laptop the Pause button sits up there, so the letters stay under it
  const side = buddy.x - wide - 52 > left ? -1 : 1;                        // left of Xochi, or right if there is no room
  if (onBoard) { x = buddy.x + side * (wide / 2 + 48); bottom = top + 8 + tall; }
  if (above) bottom = buddy.y - 46;
  Object.assign(buddy, { start: x - wide / 2 - view.x, edge: x + wide / 2 - view.x, over: bottom - tall - view.y, under: bottom - view.y });
  ctx.globalAlpha = Math.min(1, buddy.left * 4, buddy.shown * 7);
  ctx.beginPath();
  Art.kit.roundBox(ctx, x - wide / 2, bottom - tall, wide, tall, 14);
  const tail = Math.max(x - wide / 2 + 18, Math.min(x + wide / 2 - 40, buddy.x + 4)), end = x - side * (wide / 2 - 1);
  if (onBoard) {
    ctx.moveTo(end, bottom - 30);
    ctx.lineTo(end - side * 15, bottom - 14);
    ctx.lineTo(end, bottom - 12);
  } else {
    ctx.moveTo(tail, bottom - 1);
    ctx.lineTo(tail + 4, bottom + 15);
    ctx.lineTo(tail + 20, bottom - 1);
  }
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#2b1b33";
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = "#2b1b33";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, x, bottom - tall + (onBoard ? 6 : 11) + (i + 0.5) * high));
  ctx.restore();
}

// In the little level a plank with coins hangs up there. Then the words go right beside it, if there is room. Gives back how far.
function roomForPlanks(world, x, wide, last) {
  let to = x;
  for (const p of world.platforms) if (Math.abs(p.x + p.w / 2 - to) < (p.w + wide) / 2 + 14) to = p.x + p.w + wide / 2 + 14;
  const far = to > last ? 0 : to - x;
  buddy.far = buddy.shown < 0.1 ? far : buddy.far + (far - buddy.far) * 0.2;      // while you read, they slide there softly
  return buddy.far;
}

function splitWords(text, most) {
  const lines = [""];
  for (const word of text.split(" ")) {
    if ((lines[lines.length - 1] + " " + word).length > most) lines.push("");
    lines[lines.length - 1] = (lines[lines.length - 1] + " " + word).trim();
  }
  return lines;
}
