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

function puppetPose(h, t, feel, rolls, bones) {
  const f = { ...NORMAL_FEEL, ...feel };
  const p = { lift: 0, shake: 0, wide: 1, tall: 1, turn: 0, twist: 1,
              body: 0, head: 0, armFront: 0, armBack: 0, legFront: 0, legBack: 0, extra: 0 };

  if (h.pose) return classPose(p, h, t, rolls, bones);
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

// ---------- class poses, for rooms ----------
// In a room nobody runs. People reach, fold, wave, carry and hold hands. h.pose says which one: h.pose = "reachUp".
//
// A class pose says where the HANDS are, and the arms find their own way there. Places are dots on the 400 by 400 page.
//   front, back: the two hands. The shoulders are near 240, 208 and 164, 208. The mouth is near 218, 150.
//   body, head, legFront, legBack, extra: turns, as above.     up: arms go behind the head, so they never cover a face
//   near: the back arm comes to the front, too (for clapping, or a big pot).     free: the hands do not lean with the body
//   both: the back hand holds the thing, too (a weight in each hand)
//   sit: how you are down: "cross", "edge" (a stoop), "bike" or "lie".     down: how far the hips go down
// Try this: change two numbers, and look at everybody do it.

const CLASS_POSES = {
  stand:       t => ({ front: [264 + wavy(t, 2.6, 3), 288], back: [138 - wavy(t, 2.6, 3), 288], tall: 1 + wavy(t, 2.6, 0.012), head: wavy(t, 1.3, 0.04), extra: wavy(t, 2.1, 0.12) }),
  walk:        t => walking(t, { front: [240 + wavy(t, 7, 46), 278], back: [172 - wavy(t, 7, 46), 278] }),
  run:         t => ({ ...walking(t * 2.1, {}), body: 0.16, lift: Math.abs(wavy(t, 14.7, 26)), front: [312, 196 + wavy(t, 15, 10)], back: [292, 176 - wavy(t, 15, 10)], extra: 0.9 + wavy(t, 15, 0.2) }),
  talk:        t => ({ front: [312 + wavy(t, 3.1, 8), 212 + wavy(t, 5, 18)], back: [134, 268], backOut: 1.5, head: wavy(t, 2.3, 0.08), body: wavy(t, 1.6, 0.03), extra: wavy(t, 2.1, 0.2) }),
  wave:        t => ({ front: [322 + wavy(t, 9, 20), 108 + Math.abs(wavy(t, 9, 6))], frontOut: 1, back: [138, 288], body: -0.05, head: 0.08, extra: wavy(t, 9, 0.12) }),
  reachUp:     t => ({ front: [286 + wavy(t, 1.4, 4), 26], back: [122 + wavy(t, 1.4, 4), 22], up: true, straight: true, tall: 1.05, lift: 8, head: -0.13, extra: 0.1 }),
  turnOut:     t => ({ front: [350, 204 + wavy(t, 1.3, 3)], back: [56, 206 + wavy(t, 1.3, 3)], straight: true, legFront: -0.66, legBack: 0.62, lift: 12, head: 0.06, extra: 0.25 }),
  foldDown:    t => ({ front: [330, 372], back: [306, 372], straight: true, free: true, body: 1.32 + wavy(t, 1.2, 0.03), head: 0.42, slide: -62, legFront: 0.08, legBack: 0.08, extra: -1.5 }),
  breathe:     t => ({ sit: "cross", front: [232, 250], back: [196, 252], near: true, frontOut: 1.5, backOut: 1.5, closed: true, ...breathing(t) }),
  breatheStand: t => ({ front: [232, 246], back: [196, 248], near: true, frontOut: 1.5, backOut: 1.5, closed: true, ...breathing(t) }),
  sit:         t => ({ sit: "cross", front: [292, 290], back: [112, 290], head: wavy(t, 1.1, 0.04), tall: 1 + wavy(t, 1.6, 0.01) }),
  swing:       t => ({ sit: "edge", front: [262, 300], back: [140, 300], head: wavy(t, 1.7, 0.09), extra: wavy(t, 3.4, 0.14), kick: wavy(t, 3.4, 0.5) }),
  rest:        t => ({ sit: "lie", front: [262, 296], back: [142, 296], closed: "asleep", tall: 1 + wavy(t, 1.4, 0.008) }),
  hold:        t => ({ front: [292, 236 + wavy(t, 1.6, 2)], back: [138, 288], head: wavy(t, 1.3, 0.04), extra: wavy(t, 2.1, 0.12) }),
  holdBoth:    t => ({ front: [282, 246 + wavy(t, 1.6, 2)], back: [212, 250 + wavy(t, 1.6, 2)], near: true, body: -0.03, extra: wavy(t, 2.1, 0.12) }),
  handOut:     t => ({ front: [344, 206 + wavy(t, 2.2, 3)], back: [140, 282], body: 0.08, head: -0.02, extra: 0.2 }),
  holdHand:    t => ({ front: [298, 272], back: [138, 288], head: wavy(t, 1.3, 0.05), extra: wavy(t, 2.1, 0.12) }),
  walkHand:    t => walking(t, { front: [298, 272], back: [168 - wavy(t, 7, 40), 280] }),
  holdDoor:    t => ({ front: [340, 172], straight: true, back: [138, 284], body: 0.14, legFront: 0.12, legBack: 0.34, head: -0.12, extra: 0.3 }),
  liftLight:   t => ({ front: [292 + wavy(t, 1.2, 3), 44], straight: true, up: true, back: [138, 288], head: -0.14, tall: 1.03 }),
  liftWeight:  t => { const high = Math.max(0, wavy(t, 3, 1)); return { front: [296, 206 - high * 150], back: [116, 206 - high * 150], frontOut: 1.3, backOut: 1.3, up: true, both: true, tall: 1 + high * 0.04, head: -0.06 * high }; },
  carryMat:    t => ({ front: [276, 276], frontOut: 1.4, back: [138, 288], body: -0.05, head: wavy(t, 1.3, 0.04), extra: wavy(t, 2.1, 0.12) }),
  lean:        t => ({ front: [318, 262], back: [284, 268], near: true, body: 0.24, head: -0.2 + wavy(t, 1.3, 0.05), extra: 0.3 }),
  pushCart:    t => walking(t, { front: [330, 236], back: [306, 242], near: true, body: 0.12 }),
  rideBike:    t => ({ sit: "bike", front: [312, 236], back: [296, 240], near: true, body: 0.2, head: -0.14, spin: t * 6, lift: 96, extra: 0.8 + wavy(t, 8, 0.15) }),
  cheer:       t => { const hop = Math.abs(wavy(t, 6, 1)); return { front: [306 + wavy(t, 9, 10), 44], back: [98 + wavy(t, 9, 10), 44], up: true, lift: hop * 40, head: wavy(t, 6, 0.1), legFront: -0.25 * hop, legBack: 0.25 * hop, extra: wavy(t, 12, 0.3) }; },
  dance:       t => { const beat = wavy(t, 6, 1); return { front: [306, 176 - beat * 74], back: [98, 176 + beat * 74], frontOut: 1.3, backOut: 1.3, body: beat * 0.12, head: -beat * 0.16, lift: Math.abs(wavy(t, 6, 14)), legFront: -Math.max(0, beat) * 0.45, legBack: Math.max(0, -beat) * 0.45, extra: beat * 0.5 }; },
  clap:        t => { const apart = Math.abs(wavy(t, 9, 26)); return { front: [262 + apart, 212], back: [240 - apart, 214], near: true, frontOut: 1, backOut: 0.55, lift: Math.abs(wavy(t, 4.5, 8)), head: wavy(t, 4.5, 0.06) }; },
  hug:         t => ({ front: [330, 214], back: [318, 196], near: true, body: 0.1, head: 0.06 + wavy(t, 1.4, 0.03), extra: wavy(t, 1.4, 0.1) })
};

const wavy = (t, speed, size) => Math.sin(t * speed) * size;

function walking(t, more) {
  const step = wavy(t, 7, 1);
  return { legFront: -step * 0.5, legBack: step * 0.5, lift: Math.abs(Math.cos(t * 7)) * 9, body: 0.05, head: -0.02, extra: 0.25 + wavy(t, 14, 0.12), ...more };
}

// You get a little taller and wider, and then softer again.
function breathing(t) { const air = wavy(t, 1.55, 1); return { tall: 1 + air * 0.03, wide: 1 + air * 0.012, head: -air * 0.03 }; }

const POSE_START = { front: [264, 288], back: [138, 288], frontOut: 1, backOut: 1, down: 0, slide: 0, sit: "", kick: 0, spin: 0 };

// From one class pose to another. h.from is the older one, and h.blend goes from 0 to 1.
function classPose(p, h, t, rolls, bones) {
  const one = poseNumbers(p, h.pose, t), old = h.from && h.blend < 1 && h.from !== h.pose ? poseNumbers(p, h.from, t) : null;
  if (old) {
    for (const name in one) {
      if (typeof one[name] === "number" && typeof old[name] === "number") one[name] = old[name] + (one[name] - old[name]) * h.blend;
    }
    for (const arm of ["front", "back"]) one[arm] = one[arm].map((place, i) => old[arm][i] + (place - old[arm][i]) * h.blend);
    one.lies = one.sit === "lie" ? h.blend : old.sit === "lie" ? 1 - h.blend : 0;
    if (h.blend < 0.5) Object.assign(one, { sit: old.sit, up: old.up, near: old.near, free: old.free });
    if (one.lies && one.sit !== "lie") Object.assign(one, { body: one.lies, head: one.lies * -0.4, slide: one.lies * -70 });      // on the way down (or up) you lean over
  }
  if (h.hands) Object.assign(one, h.hands);                            // somebody holds your hand, or you hold a pot
  if (rolls) keepSeat(one);
  else if (!bones) drawnLegs(one);
  else if (bones.skirt && one.body > 0.8) { one.body = 0.86; one.slide *= 0.6; one.head += 0.1; }       // in a long skirt you bow, and your hands go to your knees
  return one;
}

function poseNumbers(p, name, t) {
  const one = { ...p, ...POSE_START, ...(CLASS_POSES[name] || CLASS_POSES.stand)(t), class: true };
  one.down = { cross: 46, edge: 74 }[one.sit] || 0;
  one.lies = one.sit === "lie" ? 1 : 0;                                // how far down you are, from 0 to 1
  return one;
}

// Legs that you drew can not bend. So they turn: a split on the floor, or two feet that hang over the edge.
function drawnLegs(p) {
  if (p.sit === "cross") Object.assign(p, { legFront: -1.38, legBack: 1.38, down: 0 });
  if (p.sit === "edge") Object.assign(p, { legFront: -0.9 - p.kick * 0.5, legBack: -0.7 + p.kick * 0.5, down: 66 });
  if (p.sit === "bike") Object.assign(p, { legFront: -0.55 + Math.cos(p.spin) * 0.3, legBack: -0.55 - Math.cos(p.spin) * 0.3 });
}

// The same pose in a chair: the arms and the back do it, and the legs stay where they are.
function keepSeat(p) {
  Object.assign(p, { tip: 0, flat: 0, rev: 0, swoosh: 0, lift: 0, down: 0, slide: 0, legFront: 0, legBack: 0 });
  if (p.sit === "lie") Object.assign(p, { body: -0.22, head: -0.1, front: [262, 296], back: [146, 296] });       // lean back and close your eyes
  p.body = Math.min(p.body, 0.85);                                     // fold over your knees
  p.sit = "";
}

// ---------- live arms and legs ----------
// People have bones: we know how thick an arm is and what color the sleeve has. So the arms are drawn fresh in every pose.
// A hero you drew has no bones. Then your own drawing of the arm turns to the place, and gets a bit longer.

const ARM_BONE = 47;       // from the shoulder to the elbow, and from the elbow to the hand

function handPlace(hero, id, p) {
  const front = id === "armFront", joint = hero.parts[id], [x, y] = front ? p.front : p.back;
  const wider = joint.x - (front ? 240 : 164), hip = hero.parts.body || { x: 202, y: 300 };
  if (!p.free) return [x + wider, y];
  const turn = -p.body, dx = x - hip.x, dy = y - hip.y;                // the brush leans with the body. This place does not
  return [hip.x + dx * Math.cos(turn) - dy * Math.sin(turn), hip.y + dx * Math.sin(turn) + dy * Math.cos(turn)];
}

// Where the elbow is, so that both halves of the arm fit. out says how much it points away from the body.
function elbowPlace(joint, hand, front, out, straight) {
  const dx = hand[0] - joint.x, dy = hand[1] - joint.y, far = Math.hypot(dx, dy) || 1, bone = Math.max(ARM_BONE, far / 2 * 1.02);
  const bend = Math.sqrt(bone * bone - far * far / 4) * (straight ? 0.25 : 1) * out * (front ? 1 : -1);
  return [joint.x + dx / 2 + dy / far * bend, joint.y + dy / 2 - dx / far * bend];
}

function drawLiveArm(ctx, hero, id, p) {
  const joint = hero.parts[id], front = id === "armFront", hand = handPlace(hero, id, p);
  if (!hero.bones) return turnArmTo(ctx, hero, id, hand);
  const [ex, ey] = elbowPlace(joint, hand, front, front ? p.frontOut : p.backOut, p.straight);
  const soft = [2 * ex - (joint.x + hand[0]) / 2, 2 * ey - (joint.y + hand[1]) / 2];         // the curve goes right through the elbow
  const paint = b => hero.bones.paintArm(b, [joint.x, joint.y, ...soft, ...hand]);
  if (front || p.near) paint(ctx); else HeroKit.farLeg(paint, 0)(ctx);
}

// Your own drawing of an arm: it hangs down on the page. We turn it to the hand, and stretch it a little.
function turnArmTo(ctx, hero, id, [x, y]) {
  if (y < 140) x += (x - 202) * 0.7;                                   // up and a little out, so the head does not hide it
  const part = hero.parts[id], front = id === "armFront", hangs = Math.atan2(80, front ? 22 : -26);
  const turn = Math.atan2(y - part.y, x - part.x) - hangs, long = Math.max(0.8, Math.min(1.5, Math.hypot(x - part.x, y - part.y) / 84));
  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.rotate(turn + hangs);
  ctx.scale(long, 1);
  ctx.rotate(-hangs);
  ctx.translate(-part.x, -part.y);
  ctx.drawImage(part.image, part.left, part.top);
  ctx.restore();
}

// Legs that are folded, dangle from a stoop, or turn the pedals.
function drawLiveLegs(ctx, hero, p, far) {
  const { bones } = hero, hip = { x: hero.parts[far ? "legBack" : "legFront"].x, y: 304 };
  if (!bones || p.sit === "lie" || bones.skirt && p.sit === "cross") return;
  const spots = {
    cross: far ? [312, 262, 322, 326, 188, 314] : [92, 262, 82, 326, 216, 314],
    edge: [hip.x + 84, 292, hip.x + 88, 318, hip.x + 72 + p.kick * (far ? -46 : 46), 366],
    bike: pedalLeg(hip, p.spin + (far ? Math.PI : 0))
  }[p.sit];
  const paint = b => bones.paintLeg(b, [hip.x, p.sit === "cross" ? 290 : hip.y, ...spots], far);
  if (far) HeroKit.farLeg(paint, 0)(ctx); else paint(ctx);
}

function pedalLeg(hip, turn) {
  const foot = [PEDALS.x + Math.cos(turn) * PEDALS.r, PEDALS.y + Math.sin(turn) * PEDALS.r];
  return [(hip.x + foot[0]) / 2 + 40, (hip.y + foot[1]) / 2 - 22, foot[0], foot[1] - 14];
}
const PEDALS = { x: 232, y: 424, r: 26 };                              // under the seat of a bike. The bike itself is in neighbors.js

// Another face for the same head: "closed" eyes, "asleep" (a small smile, too), eyes that look at "you", or "serious". It is painted once and kept.
function headFor(hero, face) {
  const head = hero.parts.head;
  if (!face || !hero.paintHead && !hero.headWith) return head;
  hero.heads = hero.heads || {};
  if (hero.headWith) return { ...head, ...(hero.heads[face] = hero.heads[face] || hero.headWith(face)) };
  if (!hero.heads[face]) {
    const page = blankPage(head.image.width, head.image.height);
    page.brush.translate(-head.left, -head.top);
    HeroKit.setFace(face);
    hero.paintHead(page.brush);
    HeroKit.setFace("");
    hero.heads[face] = page;
  }
  return { ...head, image: hero.heads[face] };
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

// Some heroes can not lift an arm: a flipbook, the wooden top, Xochi, or a drawing without arms. Then the whole picture does the move.
function hasNoArms(hero) {
  if (hero.kind !== "puppet") return true;
  return Boolean(hero.armsUp) || !["armFront", "armBack"].some(id => hero.parts[id] && hero.parts[id].image && paintedArea(hero.parts[id].image));
}

// ---------- drawing a puppet ----------

function drawPuppet(ctx, hero, h, t) {
  const p = puppetPose(h, t, hero.feel, hero.rolls, hero.bones);
  if (h.face) p.face = h.face;
  if (hero.armsUp && !p.class) p.armFront = (p.armBack = Math.max(-0.35, Math.min(0.35, p.armBack * 0.3))) * -1;   // these arms already point up
  const scale = (hero.size || 64) / PAGE;
  const middle = -PAGE_FLOOR + 215, onTheMat = p.sit === "lie", soft = onTheMat && headIsFree(hero);

  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.translate(h.x || 0, h.y || 0);
  if (hero.rolls) keepWheelsRound(ctx, h);
  ctx.rotate(hero.rolls ? h.angle || 0 : hillLean(h));       // wheels always stand flat on the hill
  ctx.scale((h.dir || 1) * scale, scale);
  ctx.translate(p.shake, footDrop(hero, p) - p.lift);
  if (p.turn) { ctx.translate(0, middle); ctx.rotate(p.turn); ctx.translate(0, -middle); }
  if (!hero.rolls) ctx.scale(p.wide * p.twist, p.tall);
  if (onTheMat && !soft) { ctx.translate(0, -70); ctx.rotate(Math.PI / 2); ctx.scale(-1, 1); ctx.translate(0, 190); }    // the whole picture lies on its side
  ctx.translate(-PAGE / 2, -PAGE_FLOOR);
  if (!hero.rolls && !onTheMat) drawBag(ctx, hero, h, p, "bag");
  if (hero.rolls) drawOnWheels(ctx, hero, h, p);
  else if (soft) drawLying(ctx, hero, h, p);
  else if (p.class) drawInPose(ctx, hero, h, p);
  else for (const id of paintOrder(hero)) {
    drawPart(ctx, hero, id, p);
    if (id === "body") drawBag(ctx, hero, h, p, "strap");
    if (id === "body" && h.over) { ctx.save(); turnAround(ctx, hero.parts.body, p.body); h.over(ctx); ctx.restore(); }
    if (id === "head" && h.hat) drawHat(ctx, hero, h, p);
  }
  ctx.restore();
}

// h.bag is a paint function, too: your mat bag (bag.js). First the bag, behind everything. Later its strap, right on the shirt.
function drawBag(ctx, hero, h, p, part) {
  if (!h.bag) return;
  ctx.save();
  if (!hero.rolls) ctx.translate(p.class && p.slide || 0, p.class && p.down || 0);
  turnAround(ctx, hero.parts.body, p.body || 0);
  h.bag(ctx, part, hero, h);
  ctx.restore();
}

// A class pose has its own order: folded legs lie in front, and arms that reach up go behind the head.
function drawInPose(ctx, hero, h, p) {
  const sits = p.sit && p.sit !== "lie" && hero.bones, order = [];
  if (!p.near) order.push("armBack");
  if (p.both) order.push("otherThing");
  if (!sits) order.push("legBack");
  order.push("extra");
  if (!sits) order.push("legFront");
  order.push("body");
  if (h.over) order.push("over");
  if (sits) order.push("farLeg", "nearLeg");
  if (p.near) order.push("armBack");
  order.push(...(p.up ? ["thing", "armFront", "head"] : ["head", "thing", "armFront"]));
  if (hero.extraInFront) order.splice(order.indexOf("extra"), 1) && order.push("extra");
  if (p.up && !hero.bones) order.push(...["armBack", "armFront"].map(id => order.splice(order.indexOf(id), 1)[0]));        // drawn arms are short: they go over the head
  ctx.translate(p.slide, p.down);
  for (const id of order) {
    if (id === "farLeg" || id === "nearLeg") drawLiveLegs(ctx, hero, p, id === "farLeg");
    else if (id === "thing" || id === "otherThing") drawThing(ctx, hero, h, p, id === "thing" ? "armFront" : "armBack");
    else if (id === "over") { ctx.save(); turnAround(ctx, hero.parts.body, p.body); h.over(ctx); ctx.restore(); }
    else drawPart(ctx, hero, id, p);
    if (id === "body" && h.bag) { ctx.save(); turnAround(ctx, hero.parts.body, p.body); h.bag(ctx, "strap", hero, h); ctx.restore(); }
    if (id === "head" && h.hat) drawHat(ctx, hero, h, p);
  }
}

// ---------- lying down ----------
// The end of every class. You lie on your mat like everybody in the crowd does (rest in people.js): the legs are stretched out,
// one arm lies at your side, and the head rests on its cheek. The whole picture on its side would look like a doll that fell over.
// Places are dots on the 400 by 400 page again, and the floor is 386. Try this: make tilt bigger, or lift one hand.

const LYING = {
  hip: [116, 348],                    // the hips on the mat
  thin: 0.8,                          // from the side a body is not as wide as from the front
  legs: [[118, 344, 1.5], [112, 362, 1.62]],        // the far leg and the near one: where it starts, and how it turns
  shoulders: [[228, 336], [222, 346]],              // the far one and the near one
  hands: [[186, 376], [128, 374]],
  head: 0.8,                          // how far the head is from the neck. 1 is as far as when you stand
  tilt: 0.3,                          // how much it leans on the cheek
  hair: 1.15,                         // long hair falls over your back, down to the mat. 1.57 would be flat
  onMat: 0.4                          // hair that is longer than that lies on the mat in front of you. So it looks shorter
};

// Is the head a piece of its own, on top of the body? A bowl or a drum has the face on its belly. Then the whole picture lies on its side.
function headIsFree({ parts: { head, body } }) {
  if (!head || !head.image || !body || !body.image) return false;
  return head.top + head.image.height - body.top < head.image.height * 0.7;
}

function drawLying(ctx, hero, h, p) {
  const flat = Math.max(0, p.lies * 2 - 1), tilt = LYING.tilt * flat, { body, extra = {} } = hero.parts;      // flat: 0 is halfway down, 1 is on the mat
  const head = headFor(hero, p.face || "asleep"), spot = headSpot(hero), at = lyingHead(hero, spot, flat);
  const onHead = paint => { ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(tilt); ctx.translate(-spot.x, -spot.y); paint(); ctx.restore(); };
  const onBody = paint => { ctx.save(); ctx.translate(...LYING.hip); ctx.rotate(at.turn); ctx.scale(at.thin, 1); ctx.translate(-body.x, -body.y); paint(); ctx.restore(); };

  if (extra.y < 195) onTheFloor(ctx, () => onHead(() => { turnAround(ctx, extra, (LYING.hair - hangsOut(extra)) * flat - tilt); drawPiece(ctx, extra); }));      // hair
  else if (hero.standsBehind) drawPiece(ctx, { ...extra, left: 62, top: PAGE_FLOOR - 12 - extra.image.height });
  else if (!hero.bones) onBody(() => drawPiece(ctx, extra));                             // a tail that you drew
  for (const [id, place] of [["legBack", LYING.legs[0]], ["legFront", LYING.legs[1]]]) lyingLeg(ctx, hero.parts[id], place);
  lyingArm(ctx, hero, "armBack", 0);
  onBody(() => { drawPiece(ctx, body); if (h.over) h.over(ctx); });
  onTheFloor(ctx, () => onHead(() => drawPiece(ctx, head)));
  if (h.hat) onHead(() => { ctx.translate(spot.x, spot.y); ctx.scale(spot.size, spot.size); h.hat(ctx); });
  lyingArm(ctx, hero, "armFront", 1);
}

// Where the head is, how the body turns, and how thin it is. A big skirt is thinner, so it stays on the mat.
function lyingHead(hero, spot, flat) {
  const { body, head } = hero.parts, turn = (1 + flat) * Math.PI / 4, [x, y] = LYING.hip, neck = Math.max(80, body.y - head.y), high = 66 * spot.size;
  const wide = body.image ? body.left + body.image.width - body.x : 0;
  return {
    turn, thin: Math.min(LYING.thin, 46 / Math.max(1, wide)),
    x: x + Math.sin(turn) * neck + high * LYING.head * (1 + flat) / 2,
    y: Math.min(PAGE_FLOOR - high, y - Math.cos(turn) * neck - high * (1 - flat))
  };
}

// Hair can be longer than the way down to the floor. So it is painted in two rounds: first what is over the floor, and then
// what would be under it. That piece is squeezed flat, because it lies on the mat in front of you.
function onTheFloor(ctx, paint) {
  for (const [top, tall, squeeze] of [[-400, 402, 1], [1, 400, LYING.onMat]]) {
    ctx.save();
    ctx.translate(0, PAGE_FLOOR);
    ctx.scale(1, squeeze);
    ctx.beginPath();
    ctx.rect(-400, top, 1200, tall);
    ctx.clip();
    ctx.translate(0, -PAGE_FLOOR);
    paint();
    ctx.restore();
  }
}

function drawPiece(ctx, part) { if (part && part.image) ctx.drawImage(sideOf(ctx, part), part.left, part.top); }

// A hero who looks left is the same picture, turned around. Words on a shirt would read backwards then.
// So a shirt with words has another picture for looking left (cloth.js). Is the brush turned around right now? Then we take that one.
function sideOf(ctx, part) {
  if (!part.other) return part.image;
  const { a, b, c, d } = ctx.getTransform();
  return a * d - b * c < 0 ? part.other : part.image;
}

// How far to the left a piece of hair hangs from its pin. 0 is straight down.
function hangsOut({ image, left, top, x, y }) {
  return image ? Math.atan2(x - left - image.width / 2, Math.max(1, top + image.height / 2 - y)) : 0;
}

// The toes look up.
function lyingLeg(ctx, leg, [x, y, turn]) {
  if (!leg) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(-1, 1);
  ctx.translate(-leg.x, -leg.y);
  drawPiece(ctx, leg);
  ctx.restore();
}

function lyingArm(ctx, hero, id, number) {
  const arm = hero.parts[id], [x, y] = LYING.shoulders[number], [handX, handY] = LYING.hands[number];
  if (!arm) return;
  ctx.save();
  if (hero.bones) {
    const paint = b => hero.bones.paintArm(b, [x, y, (x + handX) / 2 + 6, handY + 14, handX, handY]);
    if (number) paint(ctx); else HeroKit.farLeg(paint, 0)(ctx);
  } else if (arm.image) {
    ctx.translate(x - arm.x, y - arm.y);
    turnArmTo(ctx, hero, id, [handX - x + arm.x, handY - y + arm.y]);
  }
  ctx.restore();
}

// Where the middle of the head is on the page, and how big the head is. 1 is a founder without her bigger head.
function headSpot(hero) {
  if (hero.headSpot) return hero.headSpot;
  const { headSize } = hero.bones || {}, head = hero.parts.head;
  if (headSize) return hero.headSpot = { x: 204 + 6 * headSize, y: 178 - 66 * headSize, size: headSize };
  const area = head && head.image && paintedArea(head.image) || { left: 140, top: 40, wide: 120, tall: 140 };
  return hero.headSpot = { x: (head ? head.left : 0) + area.left + area.wide / 2, y: (head ? head.top : 0) + area.top + area.tall * 0.52, size: Math.max(0.6, Math.min(1.6, area.wide / 124)) };
}

// h.hat is a paint function, too: (brush) => ... 0, 0 is the middle of the head, and the head is about 104 wide and 132 tall.
function drawHat(ctx, hero, h, p) {
  const spot = headSpot(hero);
  ctx.save();
  turnAround(ctx, hero.parts.body, p.body);
  turnAround(ctx, hero.parts.head, p.head);
  ctx.translate(spot.x, spot.y);
  ctx.scale(spot.size, spot.size);
  h.hat(ctx);
  ctx.restore();
}

// h.thing is a small paint function: (brush, x, y) => ... It gets the place of the front hand, and stands up straight there.
function drawThing(ctx, hero, h, p, hand = "armFront") {
  if (!h.thing || !hero.parts[hand]) return;
  const { x, y } = hero.parts.body, [hx, hy] = handPlace(hero, hand, p);
  ctx.save();
  turnAround(ctx, { x, y }, p.body);
  ctx.translate(hx, hy);
  ctx.rotate(-p.body);
  h.thing(ctx);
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
  const part = id === "head" ? headFor(hero, p.face || (p.closed === true ? "closed" : p.closed)) : hero.parts[id];
  if (!part || !part.image) return;
  ctx.save();
  if (id !== "legFront" && id !== "legBack" && hero.parts.body) turnAround(ctx, hero.parts.body, p.body);
  if (p.class && (id === "armFront" || id === "armBack")) {
    drawLiveArm(ctx, hero, id, p);
    return ctx.restore();
  }
  if (id !== "body") turnAround(ctx, part, p[id]);
  ctx.drawImage(sideOf(ctx, part), part.left, part.top);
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
  sitDown(ctx, hero, p, wide, ["bag", "armBack", "legBack", "extra", "body", "strap", "legFront", "head"], h);
  drawWheel(ctx, hero.parts.wheel, side, front, roll);
  if (h.over) sitDown(ctx, hero, p, wide, ["over"], h);
  if (h.hat) sitDown(ctx, hero, p, wide, ["hat"], h);
  if (h.thing) sitDown(ctx, hero, p, wide, ["thing"], h);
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
function sitDown(ctx, hero, p, wide, ids, h) {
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
    if (id === "thing") drawThing(ctx, hero, h, p);
    else if (id === "bag" || id === "strap") drawBag(ctx, hero, h, p, id);
    else if (id === "hat") drawHat(ctx, hero, h, p);
    else if (id === "over") { turnAround(ctx, hero.parts.body, p.body); h.over(ctx); }
    else drawPart(ctx, hero, id, p);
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
  if (h.bag && !(hero && hero.kind === "puppet")) drawBagBehind(ctx, hero || {}, h);
  if (hero && hero.kind === "puppet") drawPuppet(ctx, hero, h, t);
  else if (hero && hero.kind === "flipbook") drawFlipbook(ctx, hero, h, t);
  else Art.hero(ctx, h, t);
}

// A flipbook and the wooden top have no parts. Their bag is just behind them, and it stays upright when they spin.
function drawBagBehind(ctx, hero, h) {
  const scale = (hero.size || 64) / PAGE;
  ctx.save();
  ctx.translate(h.x || 0, h.y || 0);
  ctx.scale((h.dir || 1) * scale, scale);
  ctx.translate(-PAGE / 2, -PAGE_FLOOR);
  h.bag(ctx, "bag", hero, h);
  ctx.restore();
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
  Object.assign(hero, { bones: preset.bones, plan: preset.plan, paintHead: preset.founder === undefined && !preset.hasFaces ? null : preset.paint.head });
  hero.noArms = hasNoArms(hero);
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
    hero.noArms = true;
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
  hero.noArms = hasNoArms(hero);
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
  // A broken shelf is an empty shelf. A broken hero is left out, and the good ones stay.
  read() {
    try {
      const shelf = JSON.parse(localStorage.getItem("brinco-shelf"));
      const isHero = one => one && typeof one === "object" && typeof one.id === "string" && (one.kind === "flipbook" ? typeof one.strip === "string" : one.parts && typeof one.parts === "object");
      return { ...shelf, chosen: typeof shelf.chosen === "string" ? shelf.chosen : FIRST_HERO, heroes: Array.isArray(shelf.heroes) ? shelf.heroes.filter(isHero) : [] };
    } catch (error) { return { chosen: FIRST_HERO, heroes: [] }; }          // nothing saved yet, or it is broken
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
  if (id === "trompo") return { id, name: TWEAKS.heroName, kind: "top", noArms: true, stats: { ...NORMAL_STATS } };
  return buildPreset(presets.find(one => one.id === FIRST_HERO) || presets[0]);
}
