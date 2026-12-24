// ============================================================
//  HERO: how the hero runs, jumps, whirls, spins and drills.
//  Each step here happens 120 times every second.
// ============================================================

const HERO_HALF = 14;    // half as wide as the hero's body
const HERO_TALL = 44;
const LONGEST_SPIN = 1.3;   // seconds. Down a hill you can spin as long as you like

// Did you turn on this move in My room? (lights.js)
const hasMove = id => typeof Lights !== "undefined" && Lights.has(id);

// Each hero is a little different. Power-ups and the things in your new home change them, too.
// name: "run", "jump", "float" or "launch". 1 means normal.
function boost(h, name) {
  const tired = name === "run" && world ? 1 - (world.tired || 0) * 0.28 : 1;
  return (h.stats[name] || 1) * Powers.boost(h, name) * (homePower(name) || 1) * tired;
}

function newHero(x, y, stats) {
  return {
    stats: stats || {}, power: null,
    x, y, vx: 0, vy: 0,          // where we are (feet) and how fast we move
    speed: 0,                    // speed along the ground
    dir: 1, angle: 0, run: 0,
    onGround: true, standingOn: null,   // null = the ground, or a box or platform
    spinning: false, winding: false, drilling: false, charge: 0, spinTime: 0,
    jumpsLeft: TWEAKS.jumpsInAir, jumpWait: 0, airTime: 0, shortHop: false,
    extraHop: true, leaf: 0.5, floating: false,       // for the moves One more step and Feather
    wound: 0, woundFor: 0, stillFor: 0, touches: 0,   // for Super jump, Lift me up, Lullaby and Big turn
    pushFor: 0, twirlFor: 0,     // for Super jump to a side, and for a little turn on the spot
    hurtTime: 0, safeTime: 0, hurt: false, happy: false,
    safeX: x, safeY: y           // the last safe place, in case we fall
  };
}

function updateHero(h, world, keys, dt) {
  h.jumpWait -= dt;
  h.hurtTime -= dt;
  h.safeTime -= dt;
  h.hurt = h.hurtTime > 0;
  h.floating = false;
  h.woundFor = h.winding ? 0.15 : h.woundFor - dt;       // a thumb that flicks up lets go of "down" a blink before it jumps
  if (h.winding) h.wound = h.charge;
  h.stillFor = h.onGround && Math.abs(h.speed) < 8 && !h.winding && !h.hurt ? h.stillFor + dt : 0;
  h.squash = Math.max(0, (h.squash || 0) - dt * 6);
  if (keys.jumpHit) h.jumpWait = 0.12;    // remembers a jump pressed a tiny bit early

  const awake = !h.hurt && !world.won;
  const push = awake ? (keys.right ? 1 : 0) - (keys.left ? 1 : 0) : 0;
  if (push !== 0) h.dir = push;

  if (awake && keys.flick) flickSpin(h, world, keys.flick);
  if (h.onGround) moveOnGround(h, world, keys, push, awake, dt);
  else            moveInAir(h, world, keys, push, awake, dt);

  h.skidding = h.onGround && !h.spinning && push !== 0 && Math.sign(h.speed) === -push && Math.abs(h.speed) > 120;
  if (h.skidding && Math.random() < 0.3) puff(world, h.x, h.y, 1, -push);

  const steps = Math.floor(h.run / 8);
  h.run += Math.abs(h.vx) * dt * 0.055;
  if (h.onGround && !h.spinning && Math.floor(h.run / 8) !== steps) Sound.play("step");
  h.x = Math.max(20, Math.min(world.length - 20, h.x));
}

// A flick of your thumb: spin that way at once, on the ground or in the air.
function flickSpin(h, world, way) {
  const before = (h.onGround ? h.speed : h.vx) * way;                       // already fast in that direction? Then keep it
  const speed = way * Math.max(before, TWEAKS.runSpeed * 1.15 * boost(h, "run"));
  Object.assign(h, { dir: way, spinning: true, winding: false, drilling: false, charge: 0, spinTime: -0.25 });
  if (h.onGround) h.speed = speed; else h.vx = speed;
  Sound.play("spin");
  puff(world, h.x - way * 12, h.y - 8, 8, -way);
}

// ---------- on the ground ----------

function moveOnGround(h, world, keys, push, awake, dt) {
  const slope = h.standingOn ? 0 : slopeAt(world, h.x);
  h.angle = Math.atan(slope);
  h.airTime = 0;

  if (awake) spinOnGround(h, world, keys, dt);
  else { h.winding = false; h.spinning = false; }

  if (h.winding) h.speed = slowDown(h.speed, 1800 * dt);
  else           changeSpeed(h, push, dt);

  if (awake && h.jumpWait > 0) return jump(h, world);

  if (h.standingOn && h.standingOn.moving) h.x += h.standingOn.dx;
  h.vx = h.speed * Math.cos(h.angle);
  h.vy = h.speed * Math.sin(h.angle);
  const pace = Math.abs(h.speed);
  if (moveSideways(h, world, h.vx * dt)) {
    if (pace > 330) bump(h, world);
    h.speed = h.vx = 0;
  }
  stayOnSurface(h, world, dt);
}

// Ran into a wall. Bonk!
function bump(h, world) {
  h.squash = 0.6;
  h.spinning = false;
  world.shake = Math.max(world.shake, 0.1);
  Sound.play("stomp");
  puff(world, h.x + h.dir * 14, h.y - 24, 6, -h.dir);
}

// How much faster in this step? Something Loved (times: 1.6) brings you to your top speed sooner, but never past it.
// So nobody jumps farther with it, and every hole stays as wide as it was.
function sooner(more, times, missing) { return Math.max(more, Math.min(missing, more * times)); }

function changeSpeed(h, push, dt) {
  const top = TWEAKS.runSpeed * boost(h, "run");
  const pace = Math.abs(h.speed), snap = homePower("snap") || 1;   // Loved shoe cubbies: you start, stop and turn in a blink

  if (push !== 0 && Math.sign(h.speed) === -push && pace > 10) {
    h.speed += push * (h.spinning ? 1900 : 2600 * snap) * dt;      // turning around
  } else if (push !== 0 && pace < top) {
    h.speed += push * sooner(TWEAKS.runPower * boost(h, "run") * (h.spinning ? 0.35 : 1) * dt, h.spinning ? 1 : snap, top - pace);   // speeding up
  } else if (pace > top) {
    h.speed = slowDown(h.speed, (h.spinning ? 260 : 420) * dt);    // too fast to push faster
  } else if (push === 0) {
    h.speed = slowDown(h.speed, (h.spinning ? 200 : 1300 * snap) * dt);   // nobody is pushing
  }

  // Hills: gravity pulls you down them. Spinning makes it much stronger.
  const steep = Math.sin(h.angle);
  if (h.spinning || pace > 60) h.speed += steep * (h.spinning ? 1300 : 420) * dt;
  h.speed = Math.max(-1150, Math.min(1150, h.speed));
}

function spinOnGround(h, world, keys, dt) {
  h.spinTime += dt;
  h.dizzy = Math.max(0, (h.dizzy || 0) - dt);
  const pace = Math.abs(h.speed), downhill = Math.sin(h.angle) * Math.sign(h.speed) > 0.08, bigTurn = hasMove("bigTurn");
  const touches = Thumbs.count() || [keys.left, keys.right, keys.jump, keys.spin].filter(Boolean).length;
  const newTouch = touches > h.touches;            // did a finger or a key come down just now?
  h.touches = touches;

  if (h.winding) {
    h.charge = Math.min(1, h.charge + dt / TWEAKS.windUpTime * (homePower("windUp") || 1));
    if (h.jumpWait > 0 && hasMove("superJump")) return;                              // the jump comes right now, so do not launch
    h.pushFor = keys.left || keys.right ? h.pushFor + dt : 0;                        // so long you push to a side already
    const canWait = hasMove("superJump") && h.pushFor < 0.6;                         // With Super jump you can wait as long as you like. A short push to a side is for the jump. A long one: you want to go there
    const longEnough = h.charge === 1 && h.spinTime > TWEAKS.windUpTime + 0.6 && !canWait;      // you may let go now!
    if (!keys.spin || longEnough) launch(h, world);
    return;
  }
  if (keys.spin && pace < 70) {                 // standing still: wind up
    h.winding = true;
    h.spinning = false;
    h.charge = h.spinTime = h.pushFor = 0;
    Sound.play("windup", 0);
    return;
  }
  const fast = pace > TWEAKS.runSpeed * 1.15;      // you were launched! Then you roll on, also when your thumb comes back to run
  if (bigTurn && newTouch && !fast && h.spinTime > 0.35 && (keys.spinHit || !keys.spin)) h.spinning = false;      // you want to do something else now
  if (keys.spinHit && !h.spinning && !h.dizzy) {   // running: spin
    h.spinning = true;
    h.spinTime = 0;
    Sound.play("spin");
  }
  const turnsOn = bigTurn && groundAt(world, h.x + h.dir * 100) !== null;      // a hole in front of you? Then a big turn ends as early as any other spin
  const calm = !keys.spin && h.spinTime > (turnsOn ? 1.4 : 0.35) && pace <= TWEAKS.runSpeed;
  const tooLong = h.spinTime > (bigTurn ? 2.5 : LONGEST_SPIN) && pace <= TWEAKS.runSpeed * 1.1 && !downhill;
  if (tooLong && h.spinning) h.dizzy = bigTurn ? 0.1 : 0.4;        // nobody can spin all day
  h.twirlFor -= dt;
  if (h.spinning && (calm || tooLong || pace < 60 && !(h.twirlFor > 0))) h.spinning = false;
}

function launch(h, world) {
  h.winding = false;
  h.woundFor = 0;
  if (h.charge < 0.2 && h.canTwirl && hasMove("dance")) return twirl(h, world);
  const onlyJumps = world.trying === "superJump";                    // in its little level you stand up again and try once more. A launch would throw you into the hole
  if (h.charge < 0.2 || onlyJumps) { h.squash = 0.5; h.charge = 0; return; }      // just a tap: nothing happens
  h.spinning = true;
  h.spinTime = 0;
  if (Powers.launched(world, h)) return;           // a power-up did something else with it
  world.launchedAt = world.time;
  h.speed = h.dir * TWEAKS.launchSpeed * boost(h, "launch") * (0.45 + 0.55 * h.charge);
  Sound.play("launch", h.charge);
  puff(world, h.x - h.dir * 14, h.y - 6, 10, -h.dir);
  h.charge = 0;
}

// Dance party: a tap on Spin beside friends is a little turn (lights.js says when: h.canTwirl).
// A hole there? Then you turn the other way. A hole on that side, too? Then you turn on the spot.
function twirl(h, world) {
  const floorThere = way => [30, 70, 110, 150].every(far => groundAt(world, h.x + way * far) !== null);
  const way = [h.dir, -h.dir].find(floorThere) || 0;
  Object.assign(h, { spinning: true, spinTime: 0, charge: 0, dir: way || h.dir, speed: way * 260, twirlFor: way ? 0 : 0.35 });
  Sound.play("spin");
  puff(world, h.x - h.dir * 12, h.y - 8, 6, -h.dir);
}

function stayOnSurface(h, world, dt) {
  const thing = h.standingOn;
  if (thing) {
    const offEdge = h.x < thing.x - HERO_HALF || h.x > thing.x + thing.w + HERO_HALF;
    if (thing.gone || offEdge) return leaveGround(h);
    h.y = thing.y;
    if (thing.flatBase && !thing.moving) Object.assign(h, { safeX: thing.x + thing.w / 2, safeY: thing.y });
    return;
  }

  const ground = groundAt(world, h.x);
  if (ground === null || ground - h.y > 24) return leaveGround(h);

  // At the top of a bump, fast heroes take off instead of hugging the ground.
  const groundFallsBy = h.vx * slopeAt(world, h.x) - h.vy;
  const grip = TWEAKS.gravity * dt * 3;
  if (groundFallsBy > grip && Math.abs(h.speed) > 300) return leaveGround(h);

  h.y = ground;
  rememberSafeSpot(h, world, ground);
}

function leaveGround(h) {
  h.onGround = false;
  h.standingOn = null;
  h.winding = false;
  h.airTime = 0;
  h.shortHop = false;
}

// If you fall, you come back here. It works while you fly over the ground, too.
function rememberSafeSpot(h, world, ground) {
  const solid = groundAt(world, h.x - 70) !== null && groundAt(world, h.x + 70) !== null;
  const clear = !world.cacti.some(c => Math.abs(c.x - h.x) < 90)
             && !world.enemies.some(e => !e.gone && Math.abs(e.x - h.x) < 150);
  const inBox = world.boxes.some(b => !b.gone && h.x > b.x - 30 && h.x < b.x + b.w + 30);
  if (solid && clear && !inBox) Object.assign(h, { safeX: h.x, safeY: ground });
}

// ---------- in the air ----------

function jump(h, world) {
  const rampHelp = Math.min(0, h.speed * Math.sin(h.angle)) * 0.6;   // ramps help you jump higher
  const wound = hasMove("superJump") && h.woundFor > 0 ? h.wound : 0;      // Super jump: how far you pulled down, 0 to 1
  const lift = h.hands ? 1 : 0;                                      // Lift me up: friends hold their hands under your feet (lights.js)
  const allTheWay = wound > 0.2 || lift > 0;                         // these two fly all the way up, also when your thumb is gone at once
  if (allTheWay) h.did = lift > wound ? "liftMe" : "superJump";      // lights.js makes the picture and the sound
  h.woundFor = 0;
  h.vx = h.speed * Math.cos(h.angle);
  leaveGround(h);
  h.vy = -TWEAKS.jumpPower * boost(h, "jump") * (1 + 0.4 * Math.max(wound, lift)) + rampHelp;      // the stronger one counts
  h.jumpWait = 0;
  h.airTime = 1;                 // no second "ground" jump
  h.shortHop = !allTheWay;       // let go early for a small hop
  h.charge = 0;
  Sound.play("jump");
  Powers.jumped(world, h);
  puff(world, h.x, h.y, 5, 0);
}

function whirl(h, world) {
  h.vy = -TWEAKS.jumpPower * boost(h, "jump") * 0.88;
  h.jumpsLeft--;
  h.jumpWait = 0;
  h.spinning = true;
  h.drilling = false;
  h.shortHop = true;
  Sound.play("whirl");
  puff(world, h.x, h.y - 10, 6, 0);
}

function moveInAir(h, world, keys, push, awake, dt) {
  h.airTime += dt;
  h.angle *= 1 - 8 * dt;

  if (awake && h.jumpWait > 0) {
    if (h.airTime < 0.09) return jump(h, world);       // just walked off an edge: still counts
    if (h.jumpsLeft > 0) whirl(h, world);
    else if (h.extraHop && hasMove("oneMore")) {     // One more step: a third jump, a bit smaller
      whirl(h, world);
      Object.assign(h, { extraHop: false, jumpsLeft: 0, vy: h.vy * 0.6, did: "oneMore" });
    }
  }
  if (awake && keys.spinHit && !h.drilling) {
    h.drilling = h.spinning = true;
    h.vx *= 0.35;
    h.shortHop = false;
    Sound.play("drill");
  }

  if (h.drilling) h.vy = TWEAKS.drillSpeed;
  else            h.vy = Math.min(1000, h.vy + TWEAKS.gravity / boost(h, "float") * dt);
  if (h.shortHop && !keys.jump && h.vy < -280) h.vy = -280;
  if (awake && keys.jump && !h.drilling && h.vy > 150 && hasMove("feather") && ((h.leaf -= dt) > 0 || h.jumpsLeft > 0)) {
    Object.assign(h, { vy: 150, spinning: false, floating: true });      // Feather: you fall like a leaf
    if (Math.abs(h.vx) > 480) h.vx = slowDown(h.vx, 1800 * dt);          // and a leaf is not a rocket
  }
  Powers.air(world, h, keys, dt);
  if (h.jumpsLeft > 0) h.extraHop = h.leaf > 0;                          // float as long as you like. But after a long float the whirl is your last jump

  const missing = TWEAKS.runSpeed * boost(h, "run") - h.vx * push;                 // so much slower than your top speed
  if (push !== 0 && missing > 0) h.vx += push * sooner(1300 * dt, homePower("steer") || 1, missing);      // Loved plants: you can steer in the air
  if (push === 0) h.vx = slowDown(h.vx, 260 * dt);

  if (moveSideways(h, world, h.vx * dt)) {
    if (Math.abs(h.vx) > 560) bump(h, world);
    h.vx = 0;
  }
  const below = groundAt(world, h.x);
  if (below !== null && below > h.y) rememberSafeSpot(h, world, below);
  fallOrRise(h, world, keys, dt);
}

function fallOrRise(h, world, keys, dt) {
  const oldY = h.y;
  let newY = h.y + h.vy * dt;

  for (const box of world.boxes) {
    if (box.gone || !bodyTouchesBox(h.x, newY, box)) continue;
    if (h.vy >= 0 && oldY <= box.y + 12) {
      if (box.kind === "crate" && h.drilling) { breakCrate(world, box); continue; }
      return land(h, world, keys, box.y, box);
    }
    if (h.vy < 0) {
      if (box.kind === "crate" && h.spinning) { breakCrate(world, box); continue; }
      newY = box.y + box.h + HERO_TALL;
      h.vy = 0;
    }
  }

  for (const p of world.platforms) {
    const over = h.x > p.x - 10 && h.x < p.x + p.w + 10;
    const wasAbove = oldY <= p.y - p.dy + 2;
    if (over && h.vy >= 0 && wasAbove && newY >= p.y) return land(h, world, keys, p.y, p);
  }

  const ground = groundAt(world, h.x);
  if (ground !== null && newY >= ground) {
    const comingDown = h.vy - h.vx * slopeAt(world, h.x) >= 0;
    if (comingDown) return land(h, world, keys, ground, null);
    newY = ground;
  }
  h.y = newY;
}

// You landed, or something threw you up: all your jumps are back. leaf: so long you can float and still do all of them, in seconds.
function freshJumps(h) { Object.assign(h, { jumpsLeft: TWEAKS.jumpsInAir, extraHop: true, leaf: 0.5 }); }

function land(h, world, keys, y, thing) {
  const slope = thing ? 0 : slopeAt(world, h.x);
  h.angle = Math.atan(slope);
  h.speed = h.vx * Math.cos(h.angle) + h.vy * Math.sin(h.angle) * 0.8;
  h.squash = Math.min(1, Math.max(0, h.vy - 250) / 600);   // harder landings squash more
  if (h.spinning) h.squash = Math.max(h.squash, 0.6);
  if (h.airTime > 0.05 && !h.drilling) Sound.play(h.vy > 720 ? "stomp" : "step");
  world.tally.bopsInARow = 0;
  h.y = y;
  h.vy = 0;
  h.onGround = true;
  h.standingOn = thing;
  freshJumps(h);

  if (h.drilling) {
    h.drilling = h.spinning = false;
    drillThump(world, h.x, h.y);
    Powers.landed(world, h);
  } else if (h.airTime > 0.05) {
    const pace = Math.abs(h.speed);
    h.spinning = (keys.spin && pace > 150) || pace > TWEAKS.runSpeed * 1.2;
    puff(world, h.x, h.y, 4, 0);
  }
}

// ---------- bumping into things ----------

function bodyTouchesBox(x, y, box) {
  return x + HERO_HALF > box.x && x - HERO_HALF < box.x + box.w
      && y - 1 > box.y && y - HERO_TALL < box.y + box.h;
}

// Moves left or right. Says true if something solid was in the way.
function moveSideways(h, world, amount) {
  let x = h.x + amount;
  let bumped = false;

  for (const box of world.boxes) {
    if (box.gone || !bodyTouchesBox(x, h.y, box)) continue;
    if (box.kind === "crate" && h.spinning) { breakCrate(world, box); continue; }
    const fromLeft = h.x < box.x + box.w / 2;
    x = fromLeft ? box.x - HERO_HALF : box.x + box.w + HERO_HALF;
    if (fromLeft === amount > 0) bumped = true;
  }

  // Cliff sides: the ground next to us is much higher than our feet.
  for (const side of [-1, 1]) {
    const ground = groundAt(world, x + side * HERO_HALF);
    if (ground === null || h.y - ground < 30) continue;
    x = Math.sign(amount) === side ? h.x : x - side * 1.5;
    if (Math.sign(amount) === side) bumped = true;
  }
  h.x = x;
  return bumped;
}

function slowDown(value, amount) {
  return Math.abs(value) <= amount ? 0 : value - Math.sign(value) * amount;
}

// ---------- ouch ----------

function hurtHero(h, world, fromX) {
  if (h.safeTime > 0 || world.won || TWEAKS.cantGetHurt) return;
  if (Powers.saves(world, h, fromX)) return;       // a power-up took the hit
  if (!world.extra && !world.practice) world.hearts--;      // a level of a chapter has no hearts to lose, and practice neither
  world.tally.hits++;
  Sound.play("hurt");
  leaveGround(h);
  h.spinning = h.drilling = false;
  h.hurtTime = 0.55;
  h.safeTime = 1.8 * (homePower("rest") || 1);
  h.vx = (h.x < fromX ? -1 : 1) * 230;
  h.vy = -400;
  h.y -= 2;
  world.shake = 0.25;
}

// Fell down a hole. The first time you come back to the edge. The second time you get more room to run.
// The third time in the same hole, Xochi carries you across.
function heroFell(h, world) {
  let hole = world.falls.find(old => Math.abs(old.x - h.x) < 300);
  if (!hole) world.falls.push(hole = { x: h.x, times: 0 });
  const times = ++hole.times;
  world.tally.hits++;
  Sound.play("fall");
  const costsHeart = times < 3 && !world.extra && !world.practice && !TWEAKS.cantGetHurt;
  const soft = costsHeart && !world.softFell && homePower("softFall") > 0;      // a Loved couch: your first fall in a level costs no heart
  if (soft) world.softFell = true;
  else if (costsHeart && !Powers.saves(world, h, null)) world.hearts--;
  if (world.hearts <= 0) return;

  const spot = placeAfterFall(h, world, times);
  Powers.stop(world, h);
  Object.assign(h, newHero(spot.x, spot.y, h.stats));
  h.safeTime = 2;
  h.hurtTime = 0.45;                                                 // a moment to breathe before you run again
  if (soft && typeof Grown !== "undefined") Grown.pillow(world, spot);      // you see why it cost nothing
}

function placeAfterFall(h, world, times) {
  const edge = { x: h.safeX, y: h.safeY };
  if (times === 1) return edge;
  if (times === 2) return solidGround(world, h.safeX - 170, h.safeX - 160) || edge;
  xochiSays("I've got you!");
  return solidGround(world, h.x, h.x + 1200) || edge;
}

// The first good piece of floor between here and there.
function solidGround(world, from, to) {
  for (let x = Math.max(80, from); x < to; x += 10) {
    const y = groundAt(world, x), inBox = world.boxes.some(b => !b.gone && x > b.x - 30 && x < b.x + b.w + 30);
    if (y !== null && !inBox && [-60, 60].every(far => Math.abs((groundAt(world, x + far) ?? 1e9) - y) < 60)) return { x, y };
  }
  return null;
}
