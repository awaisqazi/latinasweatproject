// ============================================================
//  CROWD: the people in every level, the Hush, and Xochi.
//
//  The Hush is a sleepy gray quiet. It settles wherever people
//  feel alone. When you run by, people wake up and join in, and
//  the light gets bigger. That is the whole secret of LSP.
//
//  The people copy you! Jump, and they cheer. Spin, and they
//  dance. Stand still next to them, and everybody breathes.
//  In every group one person is shy. They tell you what they
//  want: a jump, a spin, or just somebody who stays a moment.
// ============================================================

// Who is in each level, and what they are doing there.
//   poses: see people.js for all of them.   style: yoga, street, fancy or flowers.
//   hush: how gray it is at the start, 0 to 1.   spark: how big Xochi's light is at the start.
const CROWDS = {
  villita:    { style: "street", poses: ["stand", "talk", "breathe", "stand", "tree"],     group: 3, hush: 0.5,  spark: 0.25 },
  parks:      { style: "yoga",   poses: ["dog", "warrior", "tree", "reach", "jog"],        group: 3, hush: 0.42, spark: 0.35 },
  studio:     { style: "yoga",   poses: ["reach", "warrior", "breathe", "dog", "sit"],     group: 4, hush: 0.42, spark: 0.45 },
  graduation: { style: "street", poses: ["clap", "sit", "clap", "sway", "cheer"],          group: 4, hush: 0.36, spark: 0.55 },
  sweatfest:  { style: "yoga",   poses: ["dance", "pushup", "cheer", "jog", "warrior"],    group: 4, hush: 0.36, spark: 0.7 },
  gala:       { style: "fancy",  poses: ["talk", "clap", "paddle", "film", "dance"],       group: 4, hush: 0.42, spark: 0.6 },
  popups:     { style: "yoga",   poses: ["carry", "breathe", "sit", "warrior", "carry"],   group: 3, hush: 0.6,  spark: 0.1 },
  ddlm:       { style: "flowers", poses: ["breathe", "sway", "stand", "sit", "talk"],      group: 4, hush: 0.34, spark: 0.4 },
  muralpark:  { style: "street", poses: ["film", "clap", "cheer", "talk", "dance"],        group: 4, hush: 0.42, spark: 0.6 }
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
  if (!plan) return;

  let number = level.order * 100;                                        // so every level has its own people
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
  // The welcome party at the bell.
  for (let i = 0; i < 12; i++) {
    const x = world.bell.x - 430 + i * 62 + (i > 6 ? 90 : 0), y = groundAt(world, x);
    const founder = world.gadgets.some(g => g.kind === "friend" && Math.abs(g.x - x) < 46);
    if (y !== null && !founder && !somethingAt(world, x, y) && x < world.length - 40) putGroup(world, plan, x, y, 20, number += 3, 1, true);
  }
}

function putGroup(world, plan, x, y, half, number, howMany = plan.group, atBell = false) {
  const folks = [];
  for (let i = 0; i < howMany; i++) {
    const who = People.make(number + i, plan.style), dx = howMany === 1 ? 0 : -half + 27 + i * 54;
    folks.push({
      who, dx, up: 3 + (i % 2) * 5 + y - (groundAt(world, x + dx) ?? y), flip: Art.kit.hash(number + i, 41) > 0.5,
      pose: plan.poses[(number + i) % plan.poses.length], from: null, blend: 1, awake: 0, waking: false,
      wish: !atBell && i === 1 ? nextWish(world) : null
    });
  }
  world.folks += howMany;
  world.gadgets.push({ kind: "crowd", x, y, homeX: x, homeY: y, clock: 0, folks, atBell, half });
}


// ==========================================================
//  SHY PEOPLE
// ==========================================================

const WISHES = ["Jump?", "Spin?", "Stay?"];
function nextWish(world) {
  world.wishes = (world.wishes || 0) + 1;
  return world.id === "villita" && world.wishes < 3 ? "Jump?" : WISHES[(world.wishes - 1) % WISHES.length];     // the first two are easy
}

function wishCameTrue(one, h, far, dt) {
  if (far > 230) { one.waited = 0; return false; }
  if (one.wish === "Jump?") return !h.onGround && h.vy < -150;
  if (one.wish === "Spin?") return h.spinning;
  one.waited = Math.abs(h.vx) < 8 && h.onGround ? (one.waited || 0) + dt : 0;
  return one.waited > 0.6;
}

function drawWish(ctx, one, x, y, t) {
  const near = Math.abs(hero.x - x);
  if (!one.wish || one.waking || near > 520) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (520 - near) / 120);
  ctx.translate(x + 6, y - 122 + Math.sin(t * 3 + x) * 3);
  ctx.beginPath();
  Art.kit.roundBox(ctx, -37, -16, 74, 32, 14);
  ctx.moveTo(-10, 15);
  ctx.lineTo(-12, 27);
  ctx.lineTo(4, 15);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#2b1b33";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = "#2b1b33";
  ctx.font = 'bold 18px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(one.wish, 0, 1);
  ctx.restore();
}


// ==========================================================
//  THE PEOPLE JOIN IN, AND COPY YOU
// ==========================================================

GADGETS.crowd = {
  layer: "back",

  update(world, g, h, dt) {
    if (Math.abs(h.x - g.x) > 1500 && !world.won) return;                // too far away to matter
    for (const one of g.folks) {
      const x = g.x + one.dx, far = Math.abs(h.x - x);
      const close = Math.abs(h.y - g.y) < 330 && (one.wish ? wishCameTrue(one, h, far, dt) : far < 190);
      if (!one.waking && (close || (g.atBell && world.won))) wakeUp(world, g, one);
      if (one.waking) one.awake = Math.min(1, one.awake + dt * 2.4);
      changePose(one, poseNow(world, g, one, far), dt);
    }
  },

  draw(ctx, g, t) {
    for (const one of g.folks) {
      if (!onScreen(g.x + one.dx, 60)) continue;
      People.draw(ctx, one.who, one.pose2 || one.pose, g.x + one.dx, g.y - one.up, t + one.dx,
        { size: 0.98, flip: one.flip, awake: one.awake, from: one.from, blend: one.blend });
      drawWish(ctx, one, g.x + one.dx, g.y - one.up, t);
    }
  }
};

function wakeUp(world, g, one) {
  one.waking = true;
  world.joined++;
  world.awake++;
  Sound.play("join");
  burst(world, g.x + one.dx, g.y - 74, one.wish ? 14 : 5, ["#ffe27a", "#ffffff", "#ffb347"]);
  if (one.wish) dropCoins(world, g.x + one.dx, g.y - 80, 3);             // a thank-you
}

// What should this person do right now? The farther away, the later they copy you, like a wave.
function poseNow(world, g, one, far) {
  if (one.awake < 1) return one.pose;
  if (world.won) return g.atBell || far < 700 ? "cheer" : one.pose;
  if (world.breath && far < 420) return "breathe";
  const mood = world.mood, since = mood ? world.time - mood.at - far / 1100 : -1;
  return since > 0 && since < 0.9 && far < 460 ? mood.pose : one.pose;
}

function changePose(one, pose, dt) {
  const now = one.pose2 || one.pose;
  if (pose !== now) { one.from = now; one.pose2 = pose; one.blend = 0; }
  one.blend = Math.min(1, one.blend + dt * 4);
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

// The Hush backs off a little farther after each lantern.
function spreadLight(world, h, dt) {
  const lit = world.lanterns.filter(lantern => lantern.lit).length;
  const goal = world.won ? world.length + 2000 : h.x + [300, 520, 900, 1400][Math.min(3, lit)];
  if (goal > world.lightX) world.lightX += (goal - world.lightX) * Math.min(1, dt * (world.won ? 1.6 : 2.6));
}


// ==========================================================
//  BREATHE TOGETHER
//  Stand still next to people who joined in. In... and out.
//  You get a heart, once for every group.
// ==========================================================

const BREATH = { wait: 1.1, takeIn: 2, letOut: 2.4 };                    // seconds

function breatheTogether(world, h, dt) {
  const calm = h.onGround && Math.abs(h.speed) < 8 && !h.winding && !h.hurt && !world.won;
  const group = calm && world.gadgets.find(g => g.kind === "crowd" && !g.breathed && !g.atBell && Math.abs(g.x - h.x) < g.half + 110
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
  if (!world.breath) return;
  const full = breathSize(world.breath), y = h.y - 40;
  ctx.beginPath();
  ctx.arc(h.x, y, 60 + full * 95, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.stroke();
  label(world.breath.age < BREATH.takeIn ? "Breathe in..." : "...and out", h.x, y - 175, 26, "center");
}


// ==========================================================
//  THE HUSH
// ==========================================================

// Gray air over the part of the background where nobody has joined in yet. Drawn before the world, so the game stays clear.
function drawHush(ctx, view, world, t) {
  const plan = CROWDS[world.id];
  if (!plan) return;
  const edge = world.lightX - view.x, thick = plan.hush * (1 - world.light * 0.45);
  if (edge > view.w + 80) return;

  ctx.save();
  ctx.globalAlpha = thick;
  ctx.translate(edge, 0);
  ctx.fillStyle = Art.kit.gradient(ctx, "hush", 0, 0, 520, 0, ["rgba(126, 126, 148, 0)", "rgba(126, 126, 148, 0.35)", "rgba(126, 126, 148, 0.85)", "rgba(126, 126, 148, 1)"]);
  ctx.fillRect(0, 0, Math.max(0, view.w - edge), view.h);
  ctx.restore();
  for (let i = 0; i < 9; i++) {                                          // fog that rolls along the edge and over the floor
    const drift = Math.sin(t * 0.35 + i * 1.9) * 34, low = i > 3;
    const x = edge + (low ? 90 + (i - 4) * 170 : 150 + (i % 2) * 110) + drift, y = low ? 372 + (i % 2) * 34 : 60 + i * 96;
    Art.kit.glow(ctx, x, y, low ? 150 : 130, "206, 205, 222", Math.min(1, thick * 1.5));
  }
  drawHushFace(ctx, edge + 215 + Math.sin(t * 0.5) * 12, 178 + Math.sin(t * 0.8) * 10, t, thick);
}

// A big soft cloud with sleepy eyes. It is not mean. It is just very, very quiet.
function drawHushFace(ctx, x, y, t, thick) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(0.96, thick * 2.2);
  ctx.fillStyle = "#c3c2d6";
  ctx.beginPath();
  for (const [dx, dy, r] of [[0, 0, 46], [-44, 12, 32], [44, 12, 34], [-20, -26, 32], [24, -24, 34], [0, 22, 40]]) {
    ctx.moveTo(dx + r, dy);
    ctx.arc(dx, dy + Math.sin(t * 0.9 + dx) * 2, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.strokeStyle = "#7c7b92";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const eye of [-17, 17]) {
    ctx.moveTo(eye - 9, 0);
    ctx.quadraticCurveTo(eye, 7, eye + 9, 0);
  }
  ctx.moveTo(-5, 20);
  ctx.quadraticCurveTo(0, 17, 5, 20);
  ctx.stroke();
  ctx.restore();
}


// ==========================================================
//  XOCHI, THE LITTLE LIGHT WHO FLIES WITH YOU
// ==========================================================

const buddy = { x: 0, y: 0, words: "", left: 0, waiting: [] };
let buddyPuppet = null;

function meetBuddy(world, h) {
  buddyPuppet = buddyPuppet || buildPreset(HEROES.find(one => one.id === "mascot"));
  Object.assign(buddy, { x: h.x - 60, y: h.y - 90, words: "", left: 0, waiting: [] });
  buddy.talk = ((BOOK[world.id] || {}).talk || []).map(([at, words]) => ({ at, words, said: false }));
}

// The talk list in book.js: "start", "lantern 1", "lantern 2", "bell", or a place in the level from 0 to 1.
function isTime(world, h, at) {
  if (at === "start") return world.time > 0.8;
  if (at === "lantern 1") return Boolean(world.lanterns[0] && world.lanterns[0].lit);
  if (at === "lantern 2") return Boolean(world.lanterns[1] && world.lanterns[1].lit);
  if (at === "bell") return h.x > world.bell.x - 900;
  return h.x > world.length * at;
}

function updateBuddy(world, h, dt) {
  if (!CROWDS[world.id]) return;
  const pull = Math.min(1, dt * 7);
  const sign = world.signs.find(s => Math.abs(s.x - buddy.x) < 230 && Math.abs(s.y - h.y) < 150);
  const highest = sign ? Math.min(h.y - 84, sign.y - 142) : h.y - 84;    // fly over signs, so you can read them
  buddy.x += (h.x - h.dir * 56 - buddy.x) * pull;
  buddy.y += (highest + Math.sin(world.time * 3) * 7 - buddy.y) * pull;
  for (const line of buddy.talk) {
    if (line.said || !isTime(world, h, line.at)) continue;
    line.said = true;
    buddy.waiting.push(line.words);
  }
  if (world.breath) return;                              // shh, we are breathing
  buddy.left -= dt;
  if (buddy.left <= 0) {
    buddy.words = buddy.waiting.shift() || "";
    if (buddy.words) { buddy.left = 2 + buddy.words.length * 0.05; Sound.play("chime"); }
  }
}

// How bright Xochi is. It starts with the "spark" of the level and grows with every person.
function buddyLight(world) {
  const start = CROWDS[world.id].spark;
  return start + (1 - start) * world.light;
}

function drawBuddy(ctx, world, t) {
  if (!CROWDS[world.id]) return;
  const light = buddyLight(world), flicker = 1 + Math.sin(t * 7) * 0.04, size = 0.52 + light * 0.2;
  Art.kit.glow(ctx, buddy.x, buddy.y - 16, (60 + light * 110) * flicker, "255, 205, 90", 0.5 + light * 0.4);
  Art.kit.glow(ctx, buddy.x, buddy.y - 20, (44 + light * 26) * flicker, "255, 250, 215", 1);
  if (chosenHero.id === "mascot") return;                                // you ARE Xochi, so here is only a spark
  ctx.save();
  ctx.translate(buddy.x, buddy.y);
  ctx.scale(size, size);
  drawAnyHero(ctx, buddyPuppet, { ...actor("jump", t), dir: hero.dir }, t);
  ctx.restore();
  pointToMat(ctx, world, t);
}

// With the welcome board from the new home, Xochi shows the way to hidden mats.
function pointToMat(ctx, world, t) {
  if (!homePower("compass")) return;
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

// The speech bubble. It stays with you, so you can read while you run.
function drawBuddyWords(ctx, view) {
  if (!buddy.words || world.breath) return;
  const lines = splitWords(buddy.words, 26), wide = 34 + Math.max(...lines.map(line => line.length)) * 10.6, tall = 22 + lines.length * 25;
  const x = Math.max(view.x + wide / 2 + 14, Math.min(view.x + view.w - wide / 2 - 14, buddy.x + 60));
  const bottom = Math.max(view.y + 66 + tall, buddy.y - 52), appear = Math.min(1, buddy.left * 4);
  ctx.save();
  ctx.globalAlpha = appear;
  ctx.beginPath();
  Art.kit.roundBox(ctx, x - wide / 2, bottom - tall, wide, tall, 14);
  ctx.moveTo(buddy.x + 4, bottom - 1);
  ctx.lineTo(buddy.x + 8, bottom + 15);
  ctx.lineTo(buddy.x + 24, bottom - 1);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#2b1b33";
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = "#2b1b33";
  ctx.font = 'bold 19px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, x, bottom - tall + 24 + i * 25));
  ctx.restore();
}

function splitWords(text, most) {
  const lines = [""];
  for (const word of text.split(" ")) {
    if ((lines[lines.length - 1] + " " + word).length > most) lines.push("");
    lines[lines.length - 1] = (lines[lines.length - 1] + " " + word).trim();
  }
  return lines;
}
