// ============================================================
//  PUPPET: draw each body part once, and it moves by itself!
//
//  A hero is a paper puppet. Every part is drawn on the same
//  400 by 400 page, right where it belongs. Each part has a
//  joint (a pin) that it turns around, like a shoulder or a hip.
//  To run, we just swing the arms and legs around their pins.
// ============================================================

const PAGE = 400;          // the drawing page is 400 by 400
const PAGE_FLOOR = 386;    // feet stand on this line

// Painted in this order, so the last ones are in front.
const PART_LIST = [
  { id: "armBack",  label: "Back arm",  joint: { x: 172, y: 205 } },
  { id: "legBack",  label: "Back leg",  joint: { x: 184, y: 300 } },
  { id: "extra",    label: "Extra",     joint: { x: 165, y: 225 } },
  { id: "legFront", label: "Front leg", joint: { x: 216, y: 300 } },
  { id: "body",     label: "Body",      joint: { x: 200, y: 300 } },
  { id: "head",     label: "Head",      joint: { x: 200, y: 185 } },
  { id: "armFront", label: "Front arm", joint: { x: 228, y: 205 } }
];

// How the hero moves. Every number goes from 0 to 1.
// A feel can also say openArms: true. Then the arms stay clear of the face (people you make yourself do that).
const NORMAL_FEEL = { bounce: 0.5, flop: 0.5, steps: 0.5, arms: 0.5 };
const NORMAL_STATS = { run: 1, jump: 1, float: 1, launch: 1 };

// Where the wheels of a sports chair are (x, y) and how big they are (r). wheels.js paints them.
//   sit: how much lower you are in the chair.   apart: from the middle to a wheel, seen from the front.
//   slant: how much the big wheels lean.
const CHAIR = { wheel: { x: 194, y: 328, r: 58 }, caster: { x: 264, y: 371, r: 15 }, sit: 8, apart: 64, slant: 0.24 };

function newPuppet(name) {
  const hero = { id: "hero-" + Date.now(), name, kind: "puppet", size: 64, extraInFront: false,
                 feel: { ...NORMAL_FEEL }, stats: { ...NORMAL_STATS }, parts: {} };
  for (const part of PART_LIST) {
    hero.parts[part.id] = { image: blankPage(), left: 0, top: 0, x: part.joint.x, y: part.joint.y };
  }
  return hero;
}

function blankPage(wide = PAGE, tall = PAGE) {
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = tall;
  canvas.brush = canvas.getContext("2d", { willReadFrequently: true });
  canvas.brush.lineCap = canvas.brush.lineJoin = "round";
  return canvas;
}

// ---------- poses ----------
// Turns are in radians. Minus swings a hanging arm or leg forward. Plus swings it back.

function puppetPose(h, t, feel, rolls) {
  const f = { ...NORMAL_FEEL, ...feel };
  const p = { lift: 0, shake: 0, wide: 1, tall: 1, turn: 0, twist: 1,
              body: 0, head: 0, armFront: 0, armBack: 0, legFront: 0, legBack: 0, extra: 0 };

  if (rolls) return poseOnWheels(p, h, t, f);
  if (h.hurt)           poseHurt(p, t);
  else if (h.happy)     poseHappy(p, t, f);
  else if (h.dancing)   poseDance(p, t, f);
  else if (h.drilling)  poseDrill(p, t);
  else if (h.spinning)  poseSpin(p, t);
  else if (h.winding)   poseWind(p, t, h.charge || 0);
  else if (h.onGround === false) poseAir(p, t, h.vy || 0, f);
  else if (h.skidding)  poseSkid(p, t);
  else if (Math.abs(h.vx || 0) > 25) poseRun(p, h.run || 0, Math.abs(h.vx), f);
  else                  poseStand(p, t, f);
  return p;
}

function poseStand(p, t, f) {
  const breath = Math.sin(t * 2.6);
  p.tall = 1 + breath * 0.035 * f.bounce;
  p.wide = 1 - breath * 0.02 * f.bounce;
  p.head = Math.sin(t * 1.3) * 0.09 * f.flop;
  p.armFront = Math.sin(t * 2.6) * 0.14 * f.arms;
  p.armBack = -p.armFront;
  p.extra = Math.sin(t * 2.1) * 0.3 * f.flop;
}

function poseRun(p, run, pace, f) {
  const phase = run * (1.0 - 0.45 * f.steps);
  const swing = Math.sin(phase) * Math.min(1, 0.25 + pace / 260);      // slow feet take small steps
  const step = 0.4 + 0.75 * f.steps;
  const reach = 0.25 + 1.3 * f.arms;
  p.legFront = -swing * step;
  p.legBack = swing * step;
  p.armFront = swing * reach;
  p.armBack = -swing * reach;
  p.lift = Math.abs(Math.cos(phase)) * 46 * f.bounce;
  p.tall = 1 + Math.cos(phase * 2) * 0.09 * f.bounce;
  p.body = Math.min(0.24, pace / 2600);
  p.head = -p.body * 0.6 + Math.sin(phase * 2) * 0.16 * f.flop;
  p.extra = (0.25 + Math.min(1, pace / 600) * 0.7 + Math.sin(phase * 2) * 0.35) * f.flop * 1.4;
}

// Going up and coming down look different. In between, one pose melts into the other.
function poseAir(p, t, vy, f) {
  const down = Math.max(0, Math.min(1, (vy + 260) / 520)), mix = (up, fall) => up + (fall - up) * down;
  const kick = Math.sin(t * 16) * 0.2 * down;
  const wave = Math.sin(t * 22) * mix(0.05, 0.35) * (0.3 + f.arms);
  p.tall = 1 + mix(0.16, 0) * f.bounce;
  p.wide = 1 - mix(0.08, 0) * f.bounce;
  p.legFront = mix(-0.75, -0.3) + kick;
  p.legBack = mix(0.55, 0.35) - kick;
  p.armFront = mix(-1.9, -2.5) + wave;
  p.armBack = mix(-1.5, -2.8) - wave;
  if (f.openArms) p.armFront = mix(-1.7, -1.9) + wave * 0.6;           // your own face stays in sight
  p.head = mix(-0.08, 0.1);
  p.extra = mix(-0.25, 1.3) * f.flop * 1.4 + wave * 0.3;
}

function poseSkid(p, t) {
  p.body = -0.3;
  p.head = 0.15;
  p.legFront = -0.75;
  p.legBack = 0.35;
  p.armFront = -1.3 + Math.sin(t * 30) * 0.15;
  p.armBack = 0.9;
  p.extra = -0.5;
}

function poseWind(p, t, charge) {
  p.shake = Math.sin(t * 60) * 9 * charge;
  p.tall = 1 - 0.28 * charge;
  p.wide = 1 + 0.2 * charge;
  p.armFront = p.armBack = 0.5 + charge * 0.9;
  p.head = 0.12 * charge;
  p.extra = 0.4 + Math.sin(t * 40) * 0.2 * charge;
}

function poseSpin(p, t) {
  p.turn = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.6 : t * 21;
  p.wide = p.tall = 0.92;
  p.legFront = -1.25;
  p.legBack = -1.05;
  p.armFront = -1.0;
  p.armBack = -0.8;
  p.head = 0.35;
  p.extra = 0.9;
}

function poseDrill(p, t) {
  p.twist = Math.cos(t * 26);
  p.tall = 1.12;
  p.armFront = p.armBack = -2.9;
  p.extra = 1.6;
}

function poseHurt(p, t) {
  p.body = -0.3;
  p.head = -0.25 + Math.sin(t * 30) * 0.12;
  p.armFront = -1.7 + Math.sin(t * 26) * 0.3;
  p.armBack = 1.4;
  p.legFront = -0.7;
  p.legBack = 0.5;
}

function poseHappy(p, t, f) {
  const hop = Math.abs(Math.sin(t * 6));
  p.lift = hop * (30 + 60 * f.bounce);
  p.armFront = -2.7 + Math.sin(t * 14) * 0.35;
  p.armBack = -2.9 - Math.sin(t * 14) * 0.35;
  if (f.openArms) {                                    // arms up and wide, like a big Y. They never cover the face
    p.armFront = -1.85 + Math.sin(t * 14) * 0.2;
    p.armBack = 2.2 + Math.sin(t * 14) * 0.2;
  }
  p.legFront = -0.3 * hop;
  p.legBack = 0.3 * hop;
  p.head = Math.sin(t * 6) * 0.12;
  p.extra = Math.sin(t * 12) * 0.5 * f.flop;
}

function poseDance(p, t, f) {
  const beat = Math.sin(t * 7);
  p.body = beat * 0.16;
  p.head = -beat * 0.24;
  p.lift = Math.abs(Math.cos(t * 7)) * 40 * f.bounce;
  p.armFront = -1.5 + beat * 1.1;
  p.armBack = -1.5 - beat * 1.1;
  if (f.openArms) {
    p.armFront = -1.15 + beat * 0.7;
    p.armBack = 1.4 + beat * 0.8;
  }
  p.legFront = -Math.max(0, beat) * 0.6;
  p.legBack = Math.max(0, -beat) * 0.6;
  p.extra = beat * 0.7 * f.flop;
}

// ---------- poses on wheels ----------
// Same moves, but the chair does the work and the legs stay still.
//   tip: tips the chair. Minus is front wheel up.   flat: turns it like a top.
//   slide: rolls it a bit forward or back.          rev: turns the big wheels on the spot.
//   swoosh: two white lines that race around the wheels.
// Made a new move up there? Give it a line here, too. Then everybody can do it.

function poseOnWheels(p, h, t, f) {
  Object.assign(p, { tip: 0, flat: 0, slide: 0, rev: 0, swoosh: 0 });
  const pace = Math.abs(h.vx || 0);
  if (h.hurt)           rollHurt(p, t);
  else if (h.happy)     rollHappy(p, t, f);
  else if (h.dancing)   rollDance(p, t, f);
  else if (h.drilling)  rollDrill(p, t);
  else if (h.spinning)  rollSpin(p, t);
  else if (h.winding)   rollWind(p, t, h.charge || 0);
  else if (h.onGround === false) rollAir(p, t, h.vy || 0, f);
  else if (h.skidding)  rollSkid(p, t);
  else if (pace > 25)   rollAlong(p, h.run || 0, pace, f);
  else                  rollStand(p, t, f);
  if (h.onGround !== false && !h.happy) landSoftly(p, h);
  return p;
}

// Hands on the wheels, rocking a tiny bit. Nobody who rolls ever sits quite still.
function rollStand(p, t, f) {
  const breath = Math.sin(t * 2.6), rock = Math.sin(t * 1.3), trick = Math.max(0, Math.sin(t * 0.9) - 0.8) * 5;
  p.tall = 1 + breath * 0.035 * f.bounce;
  p.slide = rock * 7;
  p.tip = -trick * 0.15;                               // now and then: lean back, front wheel up
  p.armFront = 0.3 - rock * 0.13;
  p.armBack = -0.12 - rock * 0.13;
  p.body = rock * 0.03;
  p.head = Math.sin(t * 1.3) * 0.09 * f.flop;
  p.extra = Math.sin(t * 2.1) * 0.3 * f.flop;
}

// Push, push! Both hands grab the wheels at the back and send them forward.
function rollAlong(p, run, pace, f) {
  const phase = run * 0.5, strong = Math.min(1, 0.35 + pace / 400);
  const hands = Math.cos(phase + 0.6 * Math.sin(phase)) * strong;      // 1 = far back, -1 = far forward
  p.body = 0.1 + Math.min(0.3, pace / 1500) - hands * 0.1;
  p.head = -p.body * 0.55 + Math.sin(phase * 2) * 0.1 * f.flop;
  p.armFront = 0.45 + hands * (0.35 + 0.3 * f.arms);
  p.armBack = -0.4 + hands * 0.4;
  p.tip = -Math.max(0, Math.sin(phase)) * 0.1 * strong;
  p.extra = (0.35 + Math.min(1, pace / 600) * 0.7 + Math.sin(phase * 2) * 0.3) * f.flop * 1.4;
}

// A hop: the front wheel goes first. On the way down, both arms fly up.
function rollAir(p, t, vy, f) {
  const down = Math.max(0, Math.min(1, (vy + 420) / 640)), mix = (up, fall) => up + (fall - up) * down;
  const wave = Math.sin(t * 22) * mix(0.03, 0.3) * (0.3 + f.arms);
  p.tip = mix(-0.5, 0.04);
  p.body = mix(0.2, -0.06);
  p.tall = 1 + mix(0.1, 0) * f.bounce;
  p.armFront = mix(0.5, -1.8) + wave * 0.7;
  p.armBack = mix(0.1, 2.3) + wave;
  p.head = mix(0.1, 0.08);
  p.extra = mix(-0.2, 1.3) * f.flop * 1.4 + wave * 0.3;
}

function rollSkid(p, t) {
  p.body = -0.24;
  p.head = 0.14;
  p.tip = -0.16 + Math.sin(t * 34) * 0.03;
  p.armFront = 0.3;
  p.armBack = 0;
  p.extra = -0.5;
}

// Pull the wheels far back, lean back, front wheel up... and let go!
function rollWind(p, t, charge) {
  p.shake = Math.sin(t * 60) * 7 * charge;
  p.slide = -40 * charge;
  p.tip = -0.52 * charge;
  p.rev = Math.sin(t * 50) * 0.12 * charge;
  p.body = 0.1 - 0.2 * charge;
  p.armFront = 0.5 + charge * 0.6;
  p.armBack = 0.1 + charge * 0.5;
  p.head = -0.1 + charge * 0.4;                        // the eyes stay on the road
  p.extra = 0.4 + Math.sin(t * 40) * 0.2 * charge;
}

// Round and round, or just a little turn when somebody asked for less motion.
function whirlAround(p, turn) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  p.flat = calm ? 0.6 : turn;
  p.swoosh = calm ? 0 : turn;
}

// Chairs do this best of all: they turn like a top, arms out.
function rollSpin(p, t) {
  whirlAround(p, t * 19);
  p.armFront = -1.45 + Math.sin(t * 11) * 0.12;
  p.armBack = 1.45 + Math.sin(t * 11) * 0.12;
  p.head = 0.08;
  p.extra = 1.1;
}

function rollDrill(p, t) {
  whirlAround(p, t * 28);
  p.tall = 1.1;
  p.armFront = -2.5;
  p.armBack = 2.5;
  p.extra = 1.7;
}

function rollHurt(p, t) {
  p.tip = -0.34 + Math.sin(t * 24) * 0.06;
  p.body = -0.12;
  p.head = -0.2 + Math.sin(t * 30) * 0.12;
  p.armFront = -1.7 + Math.sin(t * 26) * 0.3;
  p.armBack = 1.4;
}

// The best trick: balance on the big wheels with both arms up.
function rollHappy(p, t, f) {
  const hop = Math.abs(Math.sin(t * 6));
  p.lift = hop * (20 + 45 * f.bounce);
  p.tip = -0.36 + Math.sin(t * 6) * 0.1;
  p.body = 0.24;
  p.armFront = -1.85 + Math.sin(t * 14) * 0.2;
  p.armBack = 2.3 + Math.sin(t * 14) * 0.2;
  p.head = Math.sin(t * 6) * 0.12;
  p.extra = Math.sin(t * 12) * 0.5 * f.flop;
}

// Swing left, swing right, swing left, and then one whole turn.
function rollDance(p, t, f) {
  const beat = Math.sin(t * 7), bar = (t * 7 / Math.PI) % 8;
  p.flat = bar > 6 ? (bar - 6) * Math.PI : Math.sin(t * 3.5) * 0.5;
  p.tip = -Math.max(0, beat) * 0.26;
  p.body = beat * 0.14;
  p.head = -beat * 0.22;
  p.lift = Math.max(0, beat) * 16 * f.bounce;
  p.armFront = -1.2 + beat * 0.7;
  p.armBack = 1.6 + beat * 0.8;
  p.extra = beat * 0.7 * f.flop;
}

// After a fall the arms and the back catch you. On a hill you sit up straight.
function landSoftly(p, h) {
  const soft = h.squash || 0;
  p.tall *= 1 - soft * 0.22;
  if (h.spinning) return;
  p.body += soft * 0.3 - (h.angle || 0) * (h.dir || 1) * 0.6;
  p.head += soft * 0.1;
}

// game.js squashes a hero who lands. Rubber wheels stay round, so this stretches the chair back.
function keepWheelsRound(ctx, h) {
  const squash = h.squash || 0;
  ctx.scale(1 / (1 + squash * 0.28), 1 / (1 - squash * 0.3));
}

// ---------- drawing a puppet ----------

function drawPuppet(ctx, hero, h, t) {
  const p = puppetPose(h, t, hero.feel, hero.rolls);
  if (hero.armsUp) p.armFront = (p.armBack = Math.max(-0.35, Math.min(0.35, p.armBack * 0.3))) * -1;   // these arms already point up
  const scale = (hero.size || 64) / PAGE;
  const middle = -PAGE_FLOOR + 215;

  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.translate(h.x || 0, h.y || 0);
  if (hero.rolls) keepWheelsRound(ctx, h);
  ctx.rotate(hero.rolls ? h.angle || 0 : hillLean(h));       // wheels always stand flat on the hill
  ctx.scale((h.dir || 1) * scale, scale);
  ctx.translate(p.shake, footDrop(hero, p) - p.lift);
  if (p.turn) { ctx.translate(0, middle); ctx.rotate(p.turn); ctx.translate(0, -middle); }
  if (!hero.rolls) ctx.scale(p.wide * p.twist, p.tall);
  ctx.translate(-PAGE / 2, -PAGE_FLOOR);
  if (hero.rolls) drawOnWheels(ctx, hero, h, p);
  else for (const id of paintOrder(hero)) drawPart(ctx, hero, id, p);
  ctx.restore();
}

// On a hill, a runner leans with it. Standing still, you stand up straight.
function hillLean(h) {
  return (h.angle || 0) * (h.spinning ? 1 : 0.15 + 0.5 * Math.min(1, Math.abs(h.vx || 0) / 300));
}

function paintOrder(hero) {
  const order = PART_LIST.map(part => part.id);
  if (hero.armsUp) return ["extra", "armBack", "armFront", "legBack", "legFront", "body", "head"];   // arms grow out from behind
  if (!hero.extraInFront) return order;
  return [...order.filter(id => id !== "extra"), "extra"];
}

function drawPart(ctx, hero, id, p) {
  const part = hero.parts[id];
  if (!part || !part.image) return;
  ctx.save();
  if (id !== "legFront" && id !== "legBack" && hero.parts.body) turnAround(ctx, hero.parts.body, p.body);
  if (id !== "body") turnAround(ctx, part, p[id]);
  ctx.drawImage(part.image, part.left, part.top);
  ctx.restore();
}

// ---------- drawing somebody who rolls ----------

// The far wheel, the person, the near wheel, and the near arm on top.
function drawOnWheels(ctx, hero, h, p) {
  const side = Math.cos(p.flat), front = Math.sin(p.flat) * (side < 0 ? -1 : 1);
  const wide = (side < 0 ? -1 : 1) * Math.max(0.62, Math.abs(side));                  // nobody is flat like paper
  const roll = rolledSoFar(hero, h, p);
  ctx.translate(p.slide - 14, 0);                      // so the middle of the chair is the middle of the hero
  turnAround(ctx, CHAIR.wheel, p.tip);
  if (p.swoosh) drawSwoosh(ctx, p.swoosh, Math.PI);
  drawWheel(ctx, hero.parts.wheelBack, side, -front, roll);
  sitDown(ctx, hero, p, wide, ["armBack", "legBack", "extra", "body", "legFront", "head"]);
  drawWheel(ctx, hero.parts.wheel, side, front, roll);
  sitDown(ctx, hero, p, wide, ["armFront"]);
  if (p.swoosh) drawSwoosh(ctx, p.swoosh, 0);
}

// A white line that races around the wheels. from 0 is the half in front, from Math.PI the half behind.
function drawSwoosh(ctx, turn, from) {
  const start = from + (turn * 0.7) % 1.6;
  ctx.beginPath();
  ctx.ellipse(PAGE / 2, 350, 128, 26, 0, start, start + 1.5);
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255, 253, 244, 0.8)";
  ctx.stroke();
}

// How far did the big wheels turn? It fits the distance: hero.js adds 0.055 to run for every step you move.
function rolledSoFar(hero, h, p) {
  const radius = CHAIR.wheel.r * hero.size / PAGE;
  return (h.run || 0) / 0.055 / radius + p.slide / CHAIR.wheel.r + p.rev;
}

// A big wheel. side is 1 when you see all of it, and 0 when the chair looks at you.
function drawWheel(ctx, part, side, front, roll) {
  const { x, y } = CHAIR.wheel, middle = PAGE / 2 + 2;
  ctx.save();
  ctx.translate(middle + (x - middle + part.behind) * side + CHAIR.apart * front, y);
  ctx.rotate(-CHAIR.slant * front);
  ctx.scale(Math.max(0.26, Math.abs(side)) * 0.94, 1);
  ctx.rotate(side < 0 ? -roll : roll);
  ctx.drawImage(part.image, part.left, part.top);
  ctx.restore();
}

// Everything that sits in the chair. tall is a breath: it only moves the person, never the chair.
function sitDown(ctx, hero, p, wide, ids) {
  for (const id of ids) {
    ctx.save();
    ctx.translate(PAGE / 2 + 2, 0);
    ctx.scale(wide, 1);
    ctx.translate(-PAGE / 2 - 2, 0);
    if (id === "legFront") drawSmallWheel(ctx, hero, p);
    if (id !== "legFront" && id !== "legBack") {
      ctx.translate(0, CHAIR.sit + 300 * (1 - p.tall));
      ctx.scale(1, p.tall);
    }
    drawPart(ctx, hero, id, p);
    ctx.restore();
  }
}

function drawSmallWheel(ctx, hero, p) {
  const part = hero.parts.caster;
  ctx.drawImage(part.image, CHAIR.caster.x + part.left, CHAIR.caster.y + part.top);
}

function turnAround(ctx, joint, turn) {
  ctx.translate(joint.x, joint.y);
  ctx.rotate(turn);
  ctx.translate(-joint.x, -joint.y);
}

// When the legs swing out, the feet lift. This lowers the hero so a foot still touches the floor.
function footDrop(hero, p) {
  if (p.turn || p.twist !== 1) return 0;
  const drop = id => (PAGE_FLOOR - hero.parts[id].y) * (1 - Math.cos(p[id]));
  return hero.parts.legFront && hero.parts.legBack ? Math.min(drop("legFront"), drop("legBack")) : 0;
}

// ---------- flipbooks (drawn frame by frame) ----------
// A row of square pictures. 5 pictures: stand, run, run, jump, spin.
// 8 pictures: stand, run, run, run, run, jump, fall, spin.

function flipbookNumber(h, t, howMany) {
  const long = howMany >= 8;
  if (h.spinning || h.winding || h.drilling) return long ? 7 : 4;
  if (h.onGround === false || h.happy) return long ? ((h.vy || 0) > 0 ? 6 : 5) : 3;
  if (Math.abs(h.vx || 0) > 30) return 1 + Math.floor((h.run || 0) / (long ? 1.6 : 3.1)) % (long ? 4 : 2);
  return 0;
}

function drawFlipbook(ctx, hero, h, t) {
  const box = hero.strip.height || hero.strip.naturalHeight;
  const wide = hero.strip.width || hero.strip.naturalWidth;
  if (!box) return;
  const howMany = Math.max(1, Math.floor(wide / box));
  const number = Math.min(flipbookNumber(h, t, howMany), howMany - 1);
  const size = hero.size || 64;

  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.translate(h.x || 0, (h.y || 0) - size / 2 + size * (PAGE - PAGE_FLOOR) / PAGE);
  ctx.scale(h.dir || 1, 1);
  if (h.spinning || h.drilling) ctx.rotate(t * 21); else ctx.rotate(hillLean(h) * (h.dir || 1));
  if (h.winding) ctx.scale(1 + (h.charge || 0) * 0.15, 1 - (h.charge || 0) * 0.2);
  ctx.drawImage(hero.strip, number * box, 0, box, box, -size / 2, -size / 2, size, size);
  ctx.restore();
}

// ---------- any hero at all ----------

function drawAnyHero(ctx, hero, h, t) {
  if (hero && hero.kind === "puppet") drawPuppet(ctx, hero, h, t);
  else if (hero && hero.kind === "flipbook") drawFlipbook(ctx, hero, h, t);
  else Art.hero(ctx, h, t);
}

// A pretend hero doing one thing, for movies and menus.
// Actions: stand run jump fall spin wind drill hurt happy dance
function actor(action, t, x = 0, y = 0) {
  const h = { x, y, dir: 1, vx: 0, vy: 0, angle: 0, run: t * 15, onGround: true, charge: 0 };
  if (action === "run")  h.vx = 380;
  if (action === "jump") { h.onGround = false; h.vy = -300; }
  if (action === "fall") { h.onGround = false; h.vy = 300; }
  if (action === "spin") h.spinning = true;
  if (action === "wind") { h.winding = true; h.charge = t % 1; }
  if (action === "drill") { h.drilling = h.spinning = true; h.onGround = false; h.vy = 900; }
  if (action === "hurt") h.hurt = true;
  if (action === "happy") h.happy = true;
  if (action === "dance") h.dancing = true;
  return h;
}

// ---------- ready-made heroes ----------
// heroes.js gives each part a paint function. This runs them onto real pages.

const builtPresets = {};

function buildPreset(preset) {
  if (builtPresets[preset.id]) return builtPresets[preset.id];
  const hero = newPuppet(preset.name);
  Object.assign(hero, { id: preset.id, about: preset.about, preset: true, size: preset.size || 64,
                        extraInFront: Boolean(preset.extraInFront), armsUp: Boolean(preset.armsUp), rolls: Boolean(preset.rolls),
                        feel: { ...NORMAL_FEEL, ...preset.feel }, stats: { ...NORMAL_STATS, ...preset.stats } });
  for (const part of PART_LIST) {
    const joint = preset.joints && preset.joints[part.id];
    if (joint) Object.assign(hero.parts[part.id], joint);
    const paint = preset.paint[part.id];
    if (!paint) continue;
    const brush = hero.parts[part.id].image.brush;
    brush.save();
    paint(brush);
    brush.restore();
  }
  if (hero.rolls) buildWheels(hero, preset);
  builtPresets[preset.id] = hero;
  return hero;
}

// Wheels get small pages of their own, with the middle of the wheel in the middle of the page.
// Painting the same hero again uses the same pages.
function buildWheels(hero, preset) {
  for (const id of ["wheelBack", "wheel", "caster"]) {
    const far = (id === "caster" ? CHAIR.caster.r : CHAIR.wheel.r) + 2;
    const image = hero.parts[id] ? hero.parts[id].image : blankPage(far * 2, far * 2), brush = image.brush;
    brush.save();
    brush.clearRect(0, 0, far * 2, far * 2);
    brush.translate(far, far);
    preset.paint[id](brush);
    brush.restore();
    hero.parts[id] = { image, left: -far, top: -far, behind: id === "wheelBack" ? -24 : 0 };
  }
}

// ---------- packing heroes small enough to save ----------

function paintedArea(canvas) {
  const dots = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let left = canvas.width, right = -1, top = canvas.height, bottom = -1;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (dots[(y * canvas.width + x) * 4 + 3] < 8) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y);   bottom = Math.max(bottom, y);
    }
  }
  return right < 0 ? null : { left, top, wide: right - left + 1, tall: bottom - top + 1 };
}

function packHero(hero) {
  const { id, name, kind, size, extraInFront, armsUp, feel, stats } = hero;
  const packed = { id, name, kind, size, extraInFront, armsUp, feel, stats };
  if (kind === "flipbook") return { ...packed, strip: hero.strip.toDataURL("image/png") };
  packed.parts = {};
  for (const part of PART_LIST) {
    const from = hero.parts[part.id], area = paintedArea(from.image);
    packed.parts[part.id] = { x: from.x, y: from.y };
    if (!area) continue;
    const small = blankPage(area.wide, area.tall);
    small.brush.drawImage(from.image, -area.left, -area.top);
    Object.assign(packed.parts[part.id], { png: small.toDataURL("image/png"),
                                           left: from.left + area.left, top: from.top + area.top });
  }
  return packed;
}

// Pictures take a moment to open, so this gives back a promise.
async function unpackHero(packed) {
  const hero = { ...packed, feel: { ...NORMAL_FEEL, ...packed.feel }, stats: { ...NORMAL_STATS, ...packed.stats } };
  if (packed.kind === "flipbook") {
    hero.strip = await pictureToPage(packed.strip);
    return hero;
  }
  hero.parts = newPuppet("").parts;
  for (const part of PART_LIST) {
    const saved = packed.parts[part.id];
    if (!saved) continue;
    const mine = hero.parts[part.id];
    mine.x = saved.x;
    mine.y = saved.y;
    if (!saved.png) continue;
    const picture = await pictureToPage(saved.png);
    mine.image.brush.drawImage(picture, saved.left, saved.top);
  }
  return hero;
}

function pictureToPage(address) {
  return new Promise((done, failed) => {
    const picture = new Image();
    picture.onload = () => {
      const page = blankPage(picture.naturalWidth, picture.naturalHeight);
      page.brush.drawImage(picture, 0, 0);
      done(page);
    };
    picture.onerror = () => failed(new Error("That picture did not open."));
    picture.src = address;
  });
}

// ---------- a second copy of your heroes ----------
// The browser has two places to save things. We use both, in case one gets lost.

const HeroBackup = {
  asked: false,

  open() {
    return new Promise((done, failed) => {
      const box = indexedDB.open("brinco", 1);
      box.onupgradeneeded = () => box.result.createObjectStore("copies");
      box.onsuccess = () => done(box.result);
      box.onerror = box.onblocked = () => failed(box.error);
    });
  },
  async keep(words, hasHeroes) {
    if (hasHeroes) this.askToStay();
    try { (await this.open()).transaction("copies", "readwrite").objectStore("copies").put(words, "shelf"); }
    catch (error) { /* the first copy is still there */ }
  },
  async find() {
    try {
      const look = (await this.open()).transaction("copies").objectStore("copies").get("shelf");
      return await new Promise(done => { look.onsuccess = () => done(look.result); look.onerror = () => done(null); });
    } catch (error) { return null; }
  },
  // Browsers sometimes tidy up old saves. This asks them to leave ours alone.
  askToStay() {
    if (this.asked || !navigator.storage || !navigator.storage.persist) return;
    this.asked = true;
    navigator.storage.persist().catch(() => {});
  }
};

// ---------- the hero shelf: saved in this browser ----------

const FIRST_HERO = "margarita";                  // who you play as until you pick somebody

const HeroShelf = {
  read() {
    try { return JSON.parse(localStorage.getItem("brinco-shelf")) || { chosen: FIRST_HERO, heroes: [] }; }
    catch (error) { return { chosen: FIRST_HERO, heroes: [] }; }
  },
  write(shelf) {
    const words = JSON.stringify(shelf);
    HeroBackup.keep(words, shelf.heroes.length > 0);
    try { localStorage.setItem("brinco-shelf", words); return true; }
    catch (error) { return false; }              // full, or saving is blocked
  },
  // If the shelf is gone or broken, bring back the second copy. Do this before reading it.
  async rescue() {
    try { if (JSON.parse(localStorage.getItem("brinco-shelf")).heroes) return false; }
    catch (error) { /* missing or broken: look for the copy */ }
    const words = await HeroBackup.find();
    if (!words) return false;
    try { localStorage.setItem("brinco-shelf", words); return true; }
    catch (error) { return false; }
  },
  all() { return this.read().heroes; },          // packed heroes
  save(hero) {                                   // adds it, or replaces the one with the same id
    const shelf = this.read(), packed = packHero(hero);
    const spot = shelf.heroes.findIndex(other => other.id === hero.id);
    if (spot < 0) shelf.heroes.push(packed); else shelf.heroes[spot] = packed;
    return this.write(shelf);
  },
  remove(id) {
    const shelf = this.read();
    shelf.heroes = shelf.heroes.filter(hero => hero.id !== id);
    if (shelf.chosen === id) shelf.chosen = FIRST_HERO;
    return this.write(shelf);
  },
  choose(id) { const shelf = this.read(); shelf.chosen = id; return this.write(shelf); },
  chosenId() { return this.read().chosen; }
};

// Finds a hero by id: a ready-made one, a saved one, or the wooden top.
// If it is not there any more, you get the first hero.
// "me-1" to "me-4" are the people you made yourself (me.js).
async function findHero(id) {
  const look = typeof Me !== "undefined" && /^me-[1-4]$/.test(id) ? Me.people()[id.slice(3) - 1] : null;
  if (look) return Me.hero(look, id);
  const presets = typeof HEROES === "undefined" ? [] : HEROES;
  const preset = presets.find(one => one.id === id);
  if (preset) return buildPreset(preset);
  const saved = HeroShelf.all().find(one => one.id === id);
  if (saved) { try { return await unpackHero(saved); } catch (error) { /* use the first hero */ } }
  if (id === "trompo") return { id, name: TWEAKS.heroName, kind: "top", stats: { ...NORMAL_STATS } };
  return buildPreset(presets.find(one => one.id === FIRST_HERO) || presets[0]);
}
