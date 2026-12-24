// ============================================================
//  POWERS: eight toys that give the hero a superpower.
//  Put one in a level with  t.power(200, "bath")
//  You can have several at the same time. Try mixing them!
// ============================================================

// Fun numbers to change. "Seconds" is how long each power lasts.
const POWER_SETTINGS = {
  comesBackAfter: 12,      // seconds until a used power-up appears again

  bathSeconds: 8,
  friendBounce: 1.2,       // jumping off a dancing friend. 1 = a normal jump

  sockSeconds: 7,
  stinkReach: 220,         // how far away baddies can smell the sock

  bandSeconds: 12,
  bandUp: 1120,            // how hard the band throws you up...
  bandForward: 600,        // ...and forward

  heavySeconds: 10,
  heavyJump: 0.94,         // a heavy bell makes jumps a bit smaller
  waveReach: 170,          // how far the shake travels each way

  glideSeconds: 15,
  glideFall: 120,          // how fast you sink on the mat. Smaller = floatier

  splashSeconds: 10,
  splashRun: 1.25,         // running speed. 2 = whoa
  puddleSeconds: 3,        // how long the floor stays wet

  beatSeconds: 12,
  beatEvery: 0.5,          // seconds between ticks when no song is playing. Songs bring their own beat
  beatWindow: 0.13,        // how close to the tick you have to jump
  beatJump: 1.15,          // how much better a jump on the beat is
  beatPrize: 8,            // coins for four good jumps in a row
  beatMost: 40             // the most coins the sticks give you in one level
};

window.Powers = (function () {
  const S = POWER_SETTINGS;
  const kit = Art.kit;
  const { TAU, INK, SHADOW } = kit;

  // seconds: 0 means "until you use it". glow is red, green, blue.
  const LIST = [
    { id: "bath",   name: "Sound Bath",    seconds: S.bathSeconds,   glow: "255, 205, 90",
      about: "Baddies become dancing friends. Bounce on them!" },
    { id: "breath", name: "Deep Breath",   seconds: 0,               glow: "150, 225, 255",
      about: "A bubble that takes one hit, or floats you out of a hole." },
    { id: "sock",   name: "Stinky Sock",   seconds: S.sockSeconds,   glow: "165, 225, 90",
      about: "Pee-yew! Baddies run away from you." },
    { id: "band",   name: "Stretchy Band", seconds: S.bandSeconds,   glow: "255, 130, 180",
      about: "Wind up and let go to fly up in a big arc." },
    { id: "heavy",  name: "Heavy Bell",    seconds: S.heavySeconds,  glow: "180, 150, 255",
      about: "Drill into the floor to shake everything near you." },
    { id: "glide",  name: "Mat Glide",     seconds: S.glideSeconds,  glow: "110, 230, 190",
      about: "Hold jump while you fall to ride the wind." },
    { id: "splash", name: "Splash Bottle", seconds: S.splashSeconds, glow: "90, 190, 255",
      about: "Run extra fast. Baddies slip on your wet trail." },
    { id: "beat",   name: "Beat Sticks",   seconds: S.beatSeconds,   glow: "255, 165, 90",
      about: "Jump right on the tick for higher jumps and coins." }
  ];
  const INFO = {};
  for (const power of LIST) INFO[power.id] = power;


  // ==========================================================
  //  THE POWER BOX: remembers which powers are on.
  //  It lives in the world, so it is still there after a fall.
  // ==========================================================

  function boxOf(world) {
    if (!world.powerBox) {
      world.powerBox = {
        left: {},            // seconds left for each power that is on, like { bath: 4.2 }
        time: 0, heard: {},
        gliding: false,      // riding the mat right now?
        arc: null,           // a stretchy launch that is about to happen
        rescue: null,        // the bubble is lifting us out of a hole
        beat: 0, streak: 0,  // the ticking clock, and good jumps in a row
        waves: [], puddles: [], tumblers: []
      };
    }
    return world.powerBox;
  }

  // how: { seconds: 4, words: "Dance party!" } gives you a short one with its own words. A longer one that you have already stays.
  function give(world, h, id, how = {}) {
    const box = boxOf(world);
    if (!INFO[id]) return;
    const seconds = (how.seconds || INFO[id].seconds) * (homePower("powerTime") || 1) || Infinity;
    box.left[id] = how.seconds ? Math.max(box.left[id] || 0, seconds) : seconds;
    h.power = box;
    if (id === "beat") box.beat = box.streak = 0;
    Sound.play("power");
    if (id === "bath") Sound.play("bong");
    if (id === "breath") Sound.play("bubble");
    say(world, h.x, h.y - 74, how.words || INFO[id].name + "!");
  }

  function endPower(world, h, id) {
    const box = boxOf(world);
    delete box.left[id];
    if (id === "bath") {
      stopDancing(world);
      h.safeTime = Math.max(h.safeTime, 1);    // time to step away from old friends
    }
    if (id === "breath") box.rescue = null;
    if (id === "beat") box.streak = 0;
  }

  // Lets go of whatever move is happening. The timers keep going, so a fall does not
  // waste your power. Say true at the end to switch every power off.
  function stop(world, h, everything) {
    const box = boxOf(world);
    box.gliding = false;
    box.arc = box.rescue = null;
    box.streak = 0;
    if (!everything) return;
    for (const id in box.left) endPower(world, h, id);
    box.waves = [];
    box.puddles = [];
    box.tumblers = [];
  }

  // Plays a sound, but not again until "wait" seconds have passed.
  function playSometimes(box, name, wait) {
    if (box.time - (box.heard[name] ?? -99) < wait) return;
    box.heard[name] = box.time;
    Sound.play(name);
  }

  // Asked many times every step, so it is tiny.
  function powerBoost(h, name) {
    const left = h.power && h.power.left;
    if (!left) return 1;
    if (name === "run" && left.splash) return S.splashRun;
    if (name === "jump" && left.heavy) return S.heavyJump;
    return 1;
  }


  // ==========================================================
  //  EVERY STEP
  // ==========================================================

  function update(world, h, dt) {
    const box = boxOf(world);
    h.power = box;                       // a brand new hero gets the box back here
    if (world.won) return stop(world, h, true);
    box.time += dt;
    if (h.onGround) box.gliding = false;

    pickUpItems(world, h, dt);
    runTimers(world, h, box, dt);

    if (box.left.bath) danceTogether(world, h, box, dt);
    else moveScaredBaddies(world, h, box, dt);
    if (box.left.bath) bounceOnFriends(world, h, box);
    if (box.left.breath) watchForHoles(world, h, box, dt);
    if (box.left.splash) leaveWetTrail(world, h, box);
    if (box.left.beat) keepTheBeat(box, dt);

    moveWaves(world, box, dt);
    dryPuddles(world, box, dt);
    moveTumblers(world, box, dt);
  }

  function pickUpItems(world, h, dt) {
    for (const p of world.powers) {
      if (p.got) {
        p.wait -= dt;
        if (p.wait <= 0) { p.got = false; p.grow = 0; }
        continue;
      }
      p.grow = Math.min(1, (p.grow ?? 1) + dt * 4);
      if (!INFO[p.id] || !heroTouches(h, p.x, p.y, 20, 20)) continue;
      p.got = true;
      p.wait = S.comesBackAfter;
      world.tally.powers++;              // stickers count these
      give(world, h, p.id);
      burst(world, p.x, p.y, 14, ["#ffffff", "#ffe27a", "rgb(" + INFO[p.id].glow + ")"]);
    }
  }

  function runTimers(world, h, box, dt) {
    for (const id in box.left) {
      box.left[id] -= dt;
      if (box.left[id] > 0) continue;
      endPower(world, h, id);
      Sound.play("powerEnd");
    }
  }


  // ==========================================================
  //  BADDIE HELPERS
  // ==========================================================

  function flies(e) {
    return e.kind === "moth" || Boolean(BADDIES[e.kind] && BADDIES[e.kind].flies);
  }

  function sizeOf(e) {
    const plug = BADDIES[e.kind] || {};
    const wide = plug.wide || 34, tall = plug.tall || 28;
    return { wide, tall, middle: flies(e) ? e.y : e.y - 3 - tall / 2 };
  }

  // What is this baddie walking on at x? A platform, a box, the ground, or null for a hole.
  function floorUnder(world, x, y) {
    for (const p of world.platforms) if (x > p.x && x < p.x + p.w && Math.abs(p.y - y) < 12) return p.y;
    for (const b of world.boxes) if (!b.gone && x > b.x && x < b.x + b.w && Math.abs(b.y - y) < 12) return b.y;
    return groundAt(world, x);
  }

  // Can it take this step? Gives how much the floor goes down, or "ledge" or "wall".
  function lookAhead(world, x, y, step) {
    const here = floorUnder(world, x, y), next = floorUnder(world, x + step, y);
    if (here === null || next === null || next - here > 30) return "ledge";
    if (here - next > 30 || boxInTheWay(world, x, y, step)) return "wall";
    return next - here;
  }

  function boxInTheWay(world, x, y, step) {
    const touches = (b, at, half) => at + half > b.x && at - half < b.x + b.w;
    return world.boxes.some(b => !b.gone && y > b.y + 12 && y - 20 < b.y + b.h
                                 && touches(b, x + step, 16) && !touches(b, x, 8));
  }

  // Moves a baddie and its home together. It walks back when things are calm again.
  function shove(e, x, y) {
    if (!e.trueHome) e.trueHome = { x: e.homeX, y: e.homeY };
    e.x += x;
    e.y += y;
    e.homeX += x;
    e.homeY += y;
  }

  function goHome(e, dt) {
    if (!e.trueHome) return;
    e.homeX += nudge(e.trueHome.x - e.homeX, 80 * dt);
    e.homeY += nudge(e.trueHome.y - e.homeY, 80 * dt);
    if (e.homeX === e.trueHome.x && e.homeY === e.trueHome.y) delete e.trueHome;
  }

  // A step toward something, but never bigger than "most".
  function nudge(distance, most) {
    return Math.max(-most, Math.min(most, distance));
  }

  // Head over heels! The real baddie is gone, and this copy spins away.
  function tumble(world, e, vx, vy) {
    const look = { ...e, x: 0, y: flies(e) ? 0 : sizeOf(e).tall / 2, dancing: false };
    boxOf(world).tumblers.push({ look, x: e.x, y: sizeOf(e).middle, vx, vy, turn: 0, age: 0 });
    e.gone = true;
    dropCoins(world, e.x, e.y - 20, 2);
  }

  function moveTumblers(world, box, dt) {
    for (const b of box.tumblers) {
      b.age += dt;
      b.vy += 1500 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += (b.vx < 0 ? -11 : 11) * dt;
      const ground = groundAt(world, b.x);
      if (b.vy < 0 || ground === null || b.y < ground - 12) continue;
      b.done = true;
      Sound.play("pop");
      puff(world, b.x, ground, 8, 0);
      burst(world, b.x, ground - 14, 10, ["#d7dde2", "#ffd23f", "#ffffff"]);
    }
    box.tumblers = box.tumblers.filter(b => !b.done && b.age < 2);
  }


  // ==========================================================
  //  1. SOUND BATH: everybody dance
  // ==========================================================

  function danceTogether(world, h, box, dt) {
    let onFloor = 0, inSky = 0;
    for (const e of world.enemies) {
      if (e.gone) continue;
      if (!e.dance) e.dance = { clock: e.clock, y: e.y };
      if (e.air) comeDown(world, e, dt);
      const near = Math.abs(e.x - h.x) < 340 && Math.abs(e.y - h.y) < 240;
      if (box.left.sock && near) {
        if (flies(e)) circleAbove(e, h, inSky++, dt);
        else          joinRing(world, e, h, onFloor++, dt);
      }
      const beat = box.time * Math.PI * 2 + e.homeX;
      e.clock = e.dance.clock;                       // its own plans wait until the song is over
      e.dir = Math.sin(beat / 2) > 0 ? 1 : -1;
      e.y = e.dance.y - Math.abs(Math.sin(beat)) * 9;
    }
  }

  // A baddie that was in the middle of a hop floats down first.
  function comeDown(world, e, dt) {
    const floor = groundAt(world, e.x) ?? e.homeY;
    e.dance.y = Math.min(floor, e.dance.y + 320 * dt);
    if (e.dance.y < floor) return;
    e.air = false;
    e.vy = e.dance.clock = 0;
  }

  // Bath and sock together: friends dance around you, but not too close!
  function joinRing(world, e, h, number, dt) {
    const side = number % 2 ? 1 : -1;
    const spot = h.x + side * (135 + Math.floor(number / 2) * 48);
    const step = nudge(spot - e.x, 190 * dt);
    const floor = lookAhead(world, e.x, e.dance.y, step);
    if (typeof floor !== "number") return;
    shove(e, step, 0);
    e.dance.y += floor;
  }

  function circleAbove(e, h, number, dt) {
    const angle = Math.PI * (0.5 + (number % 2 ? 1 : -1) * Math.ceil(number / 2) * 0.17);
    const stepX = nudge(h.x + Math.cos(angle) * 170 - e.x, 190 * dt);
    const stepY = nudge(h.y - 50 - Math.sin(angle) * 120 - e.dance.y, 190 * dt);
    shove(e, stepX, stepY);
    e.dance.y += stepY;
  }

  function stopDancing(world) {
    for (const e of world.enemies) {
      if (!e.dance) continue;
      e.y = e.dance.y;
      e.clock = e.dance.clock;
      delete e.dance;
    }
  }

  function bounceOnFriends(world, h, box) {
    if (h.onGround || h.vy < 40) return;
    for (const e of world.enemies) {
      const size = sizeOf(e);
      if (e.gone || h.y > size.middle + 14) continue;
      if (!heroTouches(h, e.x, size.middle, size.wide / 2, size.tall / 2)) continue;
      h.vy = -TWEAKS.jumpPower * S.friendBounce * boost(h, "jump");
      h.drilling = h.spinning = h.shortHop = false;
      freshJumps(h);
      playSometimes(box, "bong", 0.1);
      dropCoins(world, e.x, size.middle - 14, 1);
      burst(world, e.x, size.middle - 14, 8, ["#ffd23f", "#fff2b0"]);
      return;
    }
  }


  // ==========================================================
  //  2. DEEP BREATH: a bubble that looks after you
  // ==========================================================

  // Did something just hurt us? True means a power took the hit. fromX is null for a hole.
  function saves(world, h, fromX) {
    const box = boxOf(world);
    if (!box.left.breath) return false;
    if (box.rescue && fromX !== null) { h.safeTime = 1; return true; }   // already on the way up
    popBubble(world, h);
    return true;
  }

  function popBubble(world, h) {
    endPower(world, h, "breath");
    h.safeTime = Math.max(h.safeTime, 1.6);
    freshJumps(h);
    Sound.play("pop");
    burst(world, h.x, h.y - 24, 18, ["#ffffff", "#bff0ff", "#8fe3ff"]);
    say(world, h.x, h.y - 74, "Phew!");
  }

  function watchForHoles(world, h, box, dt) {
    if (box.rescue) {
      box.rescue.time += dt;
      const ground = groundAt(world, h.x);
      const overLand = ground !== null && groundAt(world, h.x - 18) !== null && groundAt(world, h.x + 18) !== null;
      const safe = h.onGround || (overLand && h.y < ground - 4);
      if (safe || box.rescue.time > 7) popBubble(world, h);
      return;
    }
    const piece = pieceAt(world, h.x);
    if (h.onGround || h.vy < 0 || piece.kind !== "gap" || h.y < piece.y0 + 130) return;
    if (world.platforms.some(p => p.y > h.y && h.x > p.x - 20 && h.x < p.x + p.w + 20)) return;
    box.rescue = { time: 0, top: piece.y0 - 80 };
    Sound.play("bubble");
  }

  // The bubble lifts you. Steer if you like, or it drifts back to the last safe place.
  function floatUp(h, keys, rescue) {
    const push = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    h.drilling = h.spinning = h.shortHop = false;
    h.vy = nudge((rescue.top - h.y) * 4, 340);
    h.vx = push ? push * 230 : nudge((h.safeX - h.x) * 3, 170);
  }


  // ==========================================================
  //  3. STINKY SOCK: pee-yew
  // ==========================================================

  function moveScaredBaddies(world, h, box, dt) {
    for (const e of world.enemies) {
      if (e.gone || e.nap > 0) continue;                       // it sleeps (the move Lullaby), so it smells nothing
      const smells = box.left.sock && Math.abs(e.x - h.x) < S.stinkReach && Math.abs(e.y - h.y) < 160;
      e.scared = Boolean(smells);
      if (smells) runAway(world, e, h, box, dt);
      else goHome(e, dt);
    }
  }

  function runAway(world, e, h, box, dt) {
    const away = e.x < h.x ? -1 : 1;
    const near = 1 - Math.abs(e.x - h.x) / S.stinkReach;       // 1 = right next to us
    const step = away * (190 + 380 * near) * dt;
    e.dir = away;
    playSometimes(box, "toot", 1.6);
    if (flies(e)) return shove(e, step, -40 * dt);

    const floor = lookAhead(world, e.x, e.y, step);
    if (floor === "ledge") return tumble(world, e, away * 150, -300);
    if (floor === "wall") {
      e.x -= away;                                             // do not squeeze into the wall
      if (near > 0.6) faint(world, e);                         // nowhere to go!
      return;
    }
    shove(e, step, 0);
    if (!e.air) e.y += floor;
  }

  function faint(world, e) {
    say(world, e.x, e.y - 50, "Pee-yew!");
    tumble(world, e, 0, -380);
  }


  // ==========================================================
  //  4. STRETCHY BAND: a launch that goes up
  // ==========================================================

  function bandThrow(h) {
    const power = (0.45 + 0.55 * h.charge) * boost(h, "launch");
    return { vx: h.dir * S.bandForward * power, vy: -S.bandUp * power };
  }

  // True means "we did the launch, the normal one can rest".
  function launched(world, h) {
    const box = boxOf(world);
    if (!box.left.band) return false;
    box.arc = bandThrow(h);            // air() uses this at the very next step
    leaveGround(h);
    h.airTime = 1;
    h.y -= 26;                         // clear of the floor, so nothing holds us down
    h.speed = h.charge = 0;
    Sound.play("twang");
    puff(world, h.x, h.y + 20, 12, -h.dir);
    return true;
  }


  // ==========================================================
  //  5. HEAVY BELL: shake the floor
  // ==========================================================

  function landed(world, h) {
    const box = boxOf(world);
    if (!box.left.heavy) return;
    box.waves.push({ x: h.x, y: h.y, reach: 0 });
    Sound.play("gong");
    world.shake = 0.35;
  }

  function moveWaves(world, box, dt) {
    for (const wave of box.waves) {
      wave.reach += dt * S.waveReach / 0.3;
      const reach = Math.min(wave.reach, S.waveReach);
      for (const e of world.enemies) {
        const hit = Math.abs(e.x - wave.x) < reach && Math.abs(e.y - wave.y) < 70;
        if (hit && !e.gone && !box.left.bath) bopEnemy(world, e, { onGround: true }, sizeOf(e).middle);
      }
      for (const b of world.boxes) {
        const hit = Math.abs(b.x + b.w / 2 - wave.x) < reach && b.y < wave.y + 10 && b.y + b.h > wave.y - 100;
        if (hit && !b.gone && b.kind === "crate") breakCrate(world, b);
      }
    }
    box.waves = box.waves.filter(wave => wave.reach < S.waveReach * 1.5);
  }


  // ==========================================================
  //  6. MAT GLIDE (and everything else that happens in the air)
  // ==========================================================

  function air(world, h, keys, dt) {
    const box = boxOf(world);
    if (box.arc) {
      h.vx = box.arc.vx;
      h.vy = box.arc.vy;
      box.arc = null;
    }
    if (box.rescue) return floatUp(h, keys, box.rescue);

    const wasGliding = box.gliding;
    box.gliding = Boolean(box.left.glide && keys.jump && !h.drilling && h.vy > S.glideFall);
    if (!box.gliding) return;
    h.vy = S.glideFall;
    h.spinning = false;
    if (!wasGliding) playSometimes(box, "whoosh", 0.5);
  }


  // ==========================================================
  //  7. SPLASH BOTTLE: fast feet, wet floor
  // ==========================================================

  function leaveWetTrail(world, h, box) {
    const last = box.puddles[box.puddles.length - 1];
    const riding = h.standingOn && h.standingOn.moving;
    if (!h.onGround || riding || Math.abs(h.speed) < 60) return;
    if (last && last.age < 0.5 && Math.abs(last.x - h.x) < 24) return;
    box.puddles.push({ x: h.x, y: h.y, slope: h.angle, age: 0 });
    playSometimes(box, "splash", 1.5);
    for (let i = 0; i < 3; i++) {
      world.sparkles.push({
        x: h.x - h.dir * 10, y: h.y - 5, vx: -h.dir * (40 + Math.random() * 130), vy: -90 - Math.random() * 130,
        size: 2 + Math.random() * 2.5, color: "#a9e6ff", life: 0.4, turn: 0, fall: 900, round: true
      });
    }
  }

  function dryPuddles(world, box, dt) {
    for (const p of box.puddles) p.age += dt;
    box.puddles = box.puddles.filter(p => p.age < S.puddleSeconds);
    if (box.left.bath || !box.puddles.length) return;          // friends do not slip
    for (const e of world.enemies) {
      if (e.gone || e.air || flies(e)) continue;
      const wet = box.puddles.some(p => Math.abs(p.x - e.x) < 18 && Math.abs(p.y - e.y) < 22);
      if (!wet) continue;
      Sound.play("whoosh");
      say(world, e.x, e.y - 50, "Whoops!");
      tumble(world, e, e.dir * 120, -520);
    }
  }


  // ==========================================================
  //  8. BEAT STICKS: jump on the tick
  // ==========================================================

  function keepTheBeat(box, dt) {
    box.beat += dt;
    const { since, every } = beatNow(box);
    if (box.lastSince - since > every / 2) Sound.play("tick");   // we just passed a beat
    box.lastSince = since;
  }

  // The beat of the song. With no song, we count our own.
  function beatNow(box) {
    return Sound.beat() || { since: box.beat % S.beatEvery, every: S.beatEvery };
  }

  // How far is the nearest tick, in seconds?
  function tickDistance(box) {
    const { since, every } = beatNow(box);
    return Math.min(since, every - since);
  }

  function jumped(world, h) {
    const box = boxOf(world);
    if (!box.left.beat) return;
    if (tickDistance(box) > S.beatWindow) { box.streak = 0; return; }
    h.vy *= S.beatJump;
    box.streak++;
    const prize = box.streak >= 4;
    Sound.play("chime", box.streak / 4);
    say(world, h.x, h.y - 74, prize ? "Super beat!" : "On the beat!");
    const coins = Math.min(prize ? S.beatPrize : 1, S.beatMost - (world.beatCoins || 0));
    world.beatCoins = (world.beatCoins || 0) + coins;
    dropCoins(world, h.x, h.y - 40, coins);
    burst(world, h.x, h.y - 10, prize ? 24 : 8, ["#ffb35a", "#ffe27a", "#ff5d8f"]);
    if (prize) box.streak = 0;
  }


  // ==========================================================
  //  ICONS: each one is about 40 pixels, with 0,0 in the middle
  // ==========================================================

  // A thick wiggly or bendy line with an ink edge.
  function inkedCurve(ctx, trace, width, color) {
    for (const [w, c] of [[width + 4, INK], [width, color]]) {
      ctx.beginPath();
      trace(ctx);
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
  }

  function softCurve(ctx, trace, width, color) {
    ctx.beginPath();
    trace(ctx);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  const ICONS = {

    // a brass singing bowl on a cushion
    bath(ctx, t) {
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.globalAlpha *= 0.5 + 0.5 * Math.sin(t * 5 - i * 1.6);
        softCurve(ctx, () => ctx.ellipse(-3, -8, 11 + i * 6, 6 + i * 4, 0, 3.5, 5.6), 2.4, "#ffe27a");
        ctx.restore();
      }
      kit.toy(ctx, () => kit.roundBox(ctx, -15, 11, 30, 8, 4), "#e8425a", 2.6, INK, () => {
        kit.box(ctx, 3, 9, 16, 12, SHADOW);
        kit.box(ctx, -12, 12.5, 12, 1.8, "#ff9aa5");
      });
      kit.toy(ctx, () => {
        ctx.moveTo(-17, -2);
        ctx.bezierCurveTo(-16, 18, 16, 18, 17, -2);
        ctx.closePath();
      }, "#eda72f", 2.8, INK, () => {
        kit.box(ctx, -20, 3, 40, 2.4, "#b9671a");
        kit.roundShadow(ctx, -6, -5, 17, 17);
        softCurve(ctx, () => ctx.arc(-1, -3, 13, 2.2, 2.9), 2.4, "#fff2b0");
      });
      kit.inked(ctx, () => kit.oval(ctx, 0, -2, 17, 4.4), "#8a4b1c", 2.6);
      kit.inkedLine(ctx, 7, -4, 16, -17, 3, "#c98a4b");
      kit.inked(ctx, () => kit.circle(ctx, 7, -4, 4.4), "#fff0cf", 2.4);
    },

    // a bubble with a curl of breath inside
    breath(ctx, t) {
      kit.toy(ctx, () => kit.circle(ctx, -1, 1, 16), "#9fe2fb", 2.6, INK, () => {
        kit.roundShadow(ctx, -5, -3, 16, 16, "rgba(43, 90, 160, 0.30)");
        softCurve(ctx, () => {
          ctx.moveTo(-13, 5);
          ctx.bezierCurveTo(-4, 9, 9, 8, 8, -1);
          ctx.bezierCurveTo(7, -8, -3, -7, -2, -1);
          ctx.quadraticCurveTo(-1, 2, 2, 1);
        }, 3.2, "#ffffff");
      });
      ctx.beginPath();
      ctx.ellipse(-8, -8, 4.4, 2.6, -0.8, 0, TAU);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      const lift = Math.sin(t * 2.4) * 1.5;
      kit.inked(ctx, () => kit.circle(ctx, 15, -12 + lift, 4.6), "#d6f6ff", 2.2);
      kit.inked(ctx, () => kit.circle(ctx, 18, -3 - lift, 2.6), "#d6f6ff", 1.8);
    },

    // one very old sock
    sock(ctx, t) {
      for (let i = 0; i < 2; i++) {
        const x = 12 + i * 6, sway = Math.sin(t * 5 + i * 2) * 2.4;
        inkedCurve(ctx, () => {
          ctx.moveTo(x, 1 - i * 2);
          ctx.bezierCurveTo(x + 5 + sway, -4, x - 5 + sway, -9, x + sway, -15);
        }, 2.4, "#a4e04a");
      }
      kit.toy(ctx, () => {
        ctx.moveTo(-13, -17);
        ctx.lineTo(3, -17);
        ctx.lineTo(3, 1);
        ctx.bezierCurveTo(8, 6, 18, 4, 17, 12);
        ctx.bezierCurveTo(16, 19, 4, 17, -5, 17);
        ctx.bezierCurveTo(-15, 17, -14, 7, -13, 1);
        ctx.closePath();
      }, "#fff0cf", 2.8, INK, () => {
        for (let i = 0; i < 3; i++) kit.box(ctx, -16, -9 + i * 7, 20, 3.4, i % 2 ? "#17b890" : "#ff7a4d");
        kit.box(ctx, -16, -19, 22, 6.5, "#ff7a4d");
        ctx.fillStyle = "#ff7a4d";
        ctx.beginPath();
        kit.circle(ctx, 17, 13, 7);
        kit.circle(ctx, -14, 15, 6);
        ctx.fill();
        kit.box(ctx, -1, -20, 5, 22, SHADOW);
        kit.box(ctx, -16, 14, 36, 6, SHADOW);
      });
      kit.inked(ctx, () => kit.circle(ctx, 8, 10.5, 2.6), "#7a4a6a", 1.4);    // a hole
      drawFly(ctx, -16 + Math.sin(t * 6) * 3, -14 + Math.cos(t * 8) * 3, t);
    },

    // a stretchy band with two wooden handles
    band(ctx, t) {
      const pull = Math.sin(t * 6) * 1.6;
      inkedCurve(ctx, () => {
        ctx.moveTo(-12, -10);
        ctx.bezierCurveTo(-17, 21 + pull, 17, 21 + pull, 12, -10);
      }, 6, "#ff5d9e");
      softCurve(ctx, () => {
        ctx.moveTo(-13, -8);
        ctx.bezierCurveTo(-17, 18 + pull, 3, 17 + pull, 6, 12 + pull);
      }, 1.8, "#ffc0da");
      for (const x of [-12, 12]) {
        kit.toy(ctx, () => kit.roundBox(ctx, x - 7.5, -17, 15, 8, 4), "#d99a55", 2.6, INK, () => {
          kit.box(ctx, x - 9, -12, 18, 5, SHADOW);
          kit.box(ctx, x - 5, -15.6, 7, 1.8, "#ffe2b4");
          kit.box(ctx, x + 2, -18, 2.6, 10, "#17b890");
        });
      }
    },

    // a very heavy bell with a handle on top
    heavy(ctx) {
      inkedCurve(ctx, () => {
        ctx.moveTo(-7, 0);
        ctx.bezierCurveTo(-14, -20, 14, -20, 7, 0);
      }, 5.4, "#8a93b8");
      kit.toy(ctx, () => {
        ctx.moveTo(-9, 18);
        ctx.bezierCurveTo(-22, 8, -14, -7, 0, -7);
        ctx.bezierCurveTo(14, -7, 22, 8, 9, 18);
        ctx.closePath();
      }, "#7a5bd6", 2.8, INK, () => {
        kit.box(ctx, -20, 12, 40, 3, "#ffd23f");
        kit.roundShadow(ctx, -5, 1, 16, 15);
        ctx.beginPath();
        kit.star(ctx, 0, 4, 5, 6.4, 3, 0);
        ctx.fillStyle = "#fff0cf";
        ctx.fill();
        softCurve(ctx, () => ctx.arc(0, 6, 12.5, 3.4, 4.3), 2.6, "#cdbcff");
      });
    },

    // a yoga mat that thinks it can fly
    glide(ctx, t) {
      const wave = Math.sin(t * 5) * 1.6;
      for (let i = 0; i < 2; i++) {
        kit.line(ctx, -14 + i * 9, 14 + i * 4, 1 + i * 10, 14 + i * 4, 2.4, "#eafff6");
      }
      kit.toy(ctx, () => {
        ctx.moveTo(-19, -3 + wave);
        ctx.bezierCurveTo(-10, -13 - wave, -3, 6 + wave, 10, -7);
        ctx.lineTo(14, 1);
        ctx.bezierCurveTo(2, 14 + wave, -7, -3 - wave, -14, 6 + wave);
        ctx.closePath();
      }, "#17b890", 2.8, INK, () => {
        softCurve(ctx, () => {
          ctx.moveTo(-17, 1.5 + wave);
          ctx.bezierCurveTo(-9, -8 - wave, -2, 10 + wave, 12, -3);
        }, 2.6, "#ffe27a");
        kit.box(ctx, -4, 3, 22, 10, SHADOW);
      });
      kit.toy(ctx, () => kit.circle(ctx, 13, -5, 7), "#17b890", 2.8, INK, () => {
        kit.roundShadow(ctx, 11, -7, 7, 7);
        softCurve(ctx, () => { ctx.arc(13, -5, 3.6, 0.4, 5); }, 2, "#c8ffe9");
      });
    },

    // a water bottle that sloshes
    splash(ctx, t) {
      const slosh = Math.sin(t * 5) * 2;
      ctx.save();
      ctx.rotate(0.22);
      kit.toy(ctx, () => kit.roundBox(ctx, -9, -9, 18, 27, 6), "#d9f5ff", 2.8, INK, () => {
        ctx.beginPath();
        kit.polygon(ctx, [-12, -1 + slosh, 12, -1 - slosh, 12, 20, -12, 20]);
        ctx.fillStyle = "#2f9df0";
        ctx.fill();
        kit.box(ctx, 3.5, -10, 8, 30, SHADOW);
        kit.box(ctx, -6, -6, 2.6, 18, "rgba(255, 255, 255, 0.8)");
      });
      kit.toy(ctx, () => kit.roundBox(ctx, -6.5, -16, 13, 7.5, 2.5), "#ffd23f", 2.6, INK, () => {
        kit.box(ctx, 1.5, -18, 8, 12, SHADOW);
      });
      ctx.restore();
      drawDrop(ctx, -15, -7 + slosh, 4.4);
      drawDrop(ctx, 17, 6 - slosh, 3.6);
      drawDrop(ctx, -14, 9 - slosh * 0.5, 3);
    },

    // two wooden sticks that go tick
    beat(ctx, t) {
      const tap = Math.max(0, Math.cos(t * TAU * 2)) * 0.12;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.rotate(0.62 - tap);
        kit.inkedLine(ctx, 0, 18, 0, -11, 4.6, side < 0 ? "#e2a35e" : "#c98a4b");
        kit.line(ctx, 0, 16, 0, 9, 4.6, side < 0 ? "#ff5d8f" : "#17b890");
        kit.inked(ctx, () => kit.oval(ctx, 0, -14, 4, 5), "#ffe2b4", 2.4);
        ctx.restore();
      }
      kit.inked(ctx, () => kit.star(ctx, 0, -14, 4, 6 + tap * 24, 2.4, 0), "#ffe27a", 2);
    }
  };

  function drawFly(ctx, x, y, t) {
    const flap = Math.sin(t * 60) * 1.2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.ellipse(x - 2.4, y - 3 + flap, 2.8, 1.7, 0.6, 0, TAU);
    ctx.ellipse(x + 2.4, y - 3 - flap, 2.8, 1.7, -0.6, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    kit.oval(ctx, x, y, 3, 2.4);
    ctx.fillStyle = INK;
    ctx.fill();
  }

  function drawDrop(ctx, x, y, size) {
    kit.inked(ctx, () => {
      ctx.moveTo(x, y - size * 1.7);
      ctx.bezierCurveTo(x + size * 1.5, y, x + size * 0.8, y + size, x, y + size);
      ctx.bezierCurveTo(x - size * 0.8, y + size, x - size * 1.5, y, x, y - size * 1.7);
    }, "#6cc8ff", 2);
  }


  // ==========================================================
  //  DRAWING: items, timers and effects
  // ==========================================================

  function drawItem(ctx, p, t) {
    const info = INFO[p.id];
    if (!info || p.got) return;
    const time = t || 0, grow = p.grow ?? 1;
    kit.begin(ctx, p.x, p.y + Math.sin(time * 2.6 + p.x * 0.02) * 5);
    ctx.scale(grow, grow);
    kit.glow(ctx, 0, 0, 42 + Math.sin(time * 4) * 3, info.glow, 0.85);
    ctx.fillStyle = "#fffbe0";
    for (let i = 0; i < 3; i++) {
      const angle = time * 1.1 + i * TAU / 3;
      const size = 3.4 + 1.8 * Math.sin(time * 5 + i * 2);
      ctx.beginPath();
      kit.star(ctx, Math.cos(angle) * 28, Math.sin(angle) * 28, 4, size, size * 0.3, 0);
      ctx.fill();
    }
    ctx.rotate(Math.sin(time * 1.7 + p.x) * 0.08);
    ICONS[p.id](ctx, time);
    ctx.restore();
  }

  // Small icons in a row. The ring around each one shrinks as time runs out.
  function drawTimers(ctx, x, y, h, t) {
    const left = h.power && h.power.left;
    if (!left) return;
    let place = x;
    for (const info of LIST) {
      if (!left[info.id]) continue;
      drawOneTimer(ctx, place, y, info, left[info.id], t || 0);
      place += 48;
    }
  }

  function drawOneTimer(ctx, x, y, info, seconds, t) {
    const part = info.seconds ? Math.min(1, seconds / info.seconds) : 1;
    const hurry = seconds < 2.5 && Math.sin(t * 16) > 0;          // blinks near the end
    kit.begin(ctx, x, y);
    ctx.beginPath();
    kit.circle(ctx, 0, 0, 19);
    ctx.fillStyle = "rgba(43, 18, 48, 0.55)";
    ctx.fill();
    softCurve(ctx, () => ctx.arc(0, 0, 19, 0, TAU), 6.5, INK);
    softCurve(ctx, () => ctx.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + TAU * part), 3.6,
              hurry ? "#ffffff" : "rgb(" + info.glow + ")");
    ctx.scale(0.62, 0.62);
    ICONS[info.id](ctx, t);
    ctx.restore();
  }

  // ---------- behind the hero ----------

  function drawBehind(ctx, world, h, t) {
    if (typeof Lights !== "undefined") Lights.drawBehind(ctx, world, h, t);
    if (typeof Grown !== "undefined") Grown.drawBehind(ctx, world);
    const box = boxOf(world), left = box.left;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    for (const p of box.puddles) drawPuddle(ctx, p);
    for (const wave of box.waves) drawWave(ctx, wave);
    for (const b of box.tumblers) drawTumbler(ctx, b, t);
    if (left.bath) drawGoldRings(ctx, h, box.time);
    if (left.sock) drawStink(ctx, h, box.time);
    if (left.heavy && h.drilling) kit.glow(ctx, h.x, h.y - 20, 60, INFO.heavy.glow, 0.9);
    if (left.band && h.winding) drawStretch(ctx, h);
    if (box.gliding) drawFlyingMat(ctx, h, box.time);
    ctx.restore();
  }

  function drawPuddle(ctx, p) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (S.puddleSeconds - p.age) * 1.5) * 0.8;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.slope || 0);
    ctx.beginPath();
    kit.oval(ctx, 0, 1, 17, 4);
    ctx.fillStyle = "#4db4f5";
    ctx.fill();
    kit.line(ctx, -9, -0.5, 1, -0.5, 1.8, "#e2f8ff");
    ctx.restore();
  }

  // Two bumps of dust and light that race away from the drill.
  function drawWave(ctx, wave) {
    const reach = Math.min(wave.reach, S.waveReach);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, 1.5 - wave.reach / S.waveReach));
    for (const side of [-1, 1]) {
      const x = wave.x + side * reach;
      inkedCurve(ctx, () => ctx.arc(x - side * 20, wave.y, 24, side > 0 ? -1.3 : Math.PI + 0.1,
                                    side > 0 ? -0.1 : Math.PI + 1.3), 5, "#ffd23f");
      softCurve(ctx, () => ctx.arc(x - side * 42, wave.y, 22, side > 0 ? -1.2 : Math.PI + 0.1,
                                   side > 0 ? -0.1 : Math.PI + 1.2), 4, "#cdbcff");
    }
    ctx.restore();
  }

  function drawTumbler(ctx, b, t) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.turn);
    const plug = BADDIES[b.look.kind];
    if (plug) plug.draw(ctx, b.look, t);
    else Art[b.look.kind](ctx, b.look, t);
    ctx.restore();
  }

  function drawGoldRings(ctx, h, time) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const part = (time * 0.55 + i / 3) % 1;
      ctx.globalAlpha = (1 - part) * 0.75;
      softCurve(ctx, () => ctx.arc(h.x, h.y - 24, 26 + part * 150, 0, TAU), 5 - part * 3, "#ffd45c");
    }
    ctx.restore();
  }

  function drawStink(ctx, h, time) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 4; i++) {
      const x = h.x - 27 + i * 18, sway = Math.sin(time * 5 + i * 1.7) * 6;
      const y = h.y - 30 - (i % 2) * 12;
      softCurve(ctx, () => {
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 10 + sway, y - 10, x - 10 + sway, y - 20, x + sway, y - 32);
      }, 4, i % 2 ? "#a4e04a" : "#7cc23a");
    }
    ctx.restore();
  }

  // The band stretches behind you, and dots show where you will fly.
  function drawStretch(ctx, h) {
    const back = h.x - h.dir * (16 + h.charge * 26);
    kit.inkedLine(ctx, h.x + h.dir * 24, h.y, h.x + h.dir * 24, h.y - 40, 4, "#d99a55");
    for (const y of [-36, -10]) {
      inkedCurve(ctx, () => { ctx.moveTo(h.x + h.dir * 24, h.y + y); ctx.lineTo(back, h.y - 22); },
                 5 - h.charge * 2, "#ff5d9e");
    }
    const go = bandThrow(h), pull = TWEAKS.gravity / boost(h, "float");
    ctx.save();
    ctx.fillStyle = "#fff3f8";
    for (let i = 1; i <= 9; i++) {
      const s = i * 0.11;
      ctx.globalAlpha = 0.9 - i * 0.08;
      ctx.beginPath();
      kit.circle(ctx, h.x + go.vx * s, h.y - 26 + go.vy * s + pull * s * s / 2, 5 - i * 0.3);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlyingMat(ctx, h, time) {
    const wave = Math.sin(time * 11) * 3;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.scale(h.dir < 0 ? -1 : 1, 1);
    for (let i = 0; i < 3; i++) kit.line(ctx, -50 - i * 9, 2 + i * 7, -34 - i * 4, 2 + i * 7, 2.6, "rgba(255, 255, 255, 0.75)");
    kit.toy(ctx, () => {
      ctx.moveTo(-36, wave);
      ctx.bezierCurveTo(-18, -7 - wave, 4, 6 + wave, 33, -7);
      ctx.lineTo(35, 1);
      ctx.bezierCurveTo(6, 14 + wave, -16, 1 - wave, -34, 8 + wave);
      ctx.closePath();
    }, "#17b890", 3, INK, () => {
      softCurve(ctx, () => {
        ctx.moveTo(-36, 3 + wave);
        ctx.bezierCurveTo(-18, -4 - wave, 4, 9 + wave, 35, -3);
      }, 2.6, "#ffe27a");
    });
    kit.toy(ctx, () => kit.circle(ctx, 35, -6, 6.5), "#17b890", 3, INK, () => {
      softCurve(ctx, () => ctx.arc(35, -6, 3.2, 0.4, 5), 2, "#c8ffe9");
    });
    ctx.restore();
  }

  // ---------- in front of the hero ----------

  function drawFront(ctx, world, h, t) {
    if (typeof Lights !== "undefined") Lights.drawFront(ctx, world, h, t);
    const box = boxOf(world), left = box.left;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    if (left.bath) for (const e of world.enemies) if (!e.gone && e.dance) drawFriend(ctx, e, h, box);
    if (left.sock) {
      drawFly(ctx, h.x + Math.cos(box.time * 4) * 30, h.y - 46 + Math.sin(box.time * 6.5) * 13, t);
    }
    if (left.beat) drawBeatSticks(ctx, h, box);
    if (left.breath) drawBubble(ctx, h, box);
    ctx.restore();
  }

  // Dancing friends get a gold ring and a music note. If it stinks, they hold their noses.
  function drawFriend(ctx, e, h, box) {
    const size = sizeOf(e), beat = box.time * 2 + e.homeX * 0.01;
    const part = beat % 1, top = size.middle - size.tall / 2;
    ctx.save();
    ctx.globalAlpha = 1 - part;
    softCurve(ctx, () => ctx.ellipse(e.x, top - 5, 10 + part * 16, 3 + part * 5, 0, 0, TAU), 3, "#ffd45c");
    ctx.restore();
    drawNote(ctx, e.x + Math.sin(beat * 3) * 12, top - 18 - part * 8);
    if (box.left.sock && Math.abs(e.x - h.x) < 340) drawHeldNose(ctx, e, size);
  }

  function drawNote(ctx, x, y) {
    kit.line(ctx, x + 3, y, x + 3, y - 12, 2.4, INK);
    kit.line(ctx, x + 3, y - 12, x + 9, y - 9, 3, INK);
    kit.inked(ctx, () => kit.oval(ctx, x, y, 3.8, 3), "#ffd23f", 2);
  }

  function drawHeldNose(ctx, e, size) {
    const nose = e.x + e.dir * size.wide * 0.46;
    kit.inkedLine(ctx, e.x + e.dir * 2, size.middle + 8, nose, size.middle + 2, 3, "#ffd98f");
    kit.inked(ctx, () => kit.circle(ctx, nose, size.middle, 4.4), "#fff0cf", 2.4);
  }

  // Sticks that close on every tick, and a ring that shrinks to show when to jump.
  function drawBeatSticks(ctx, h, box) {
    const now = beatNow(box), part = now.since / now.every;      // 0 = right on the tick
    const open = Math.sin(part * Math.PI) * 0.5;
    const onBeat = tickDistance(box) <= S.beatWindow;
    ctx.save();
    ctx.globalAlpha = 0.35 + part * 0.6;
    softCurve(ctx, () => ctx.arc(h.x, h.y - 24, 34 + (1 - part) * 34, 0, TAU), 3.4, onBeat ? "#ffffff" : "#ffb35a");
    ctx.restore();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(h.x + side * 13, h.y - 66);
      ctx.rotate(side * (open - 0.55));
      kit.inkedLine(ctx, 0, 8, 0, -14, 4, side < 0 ? "#e2a35e" : "#c98a4b");
      ctx.restore();
    }
    if (onBeat) kit.inked(ctx, () => kit.star(ctx, h.x, h.y - 84, 4, 9, 3.4, 0), "#ffe27a", 2.2);
    for (let i = 0; i < box.streak; i++) {
      kit.inked(ctx, () => kit.circle(ctx, h.x - 12 + i * 12, h.y - 100, 3.6), "#ff5d8f", 2);
    }
  }

  function drawBubble(ctx, h, box) {
    const breath = Math.sin(box.time * 1.8);                     // slowly in, slowly out
    const wide = 36 + breath * 2 + (box.rescue ? 5 : 0), tall = 38 - breath * 1.5 + (box.rescue ? 3 : 0);
    const y = h.y - 24;
    ctx.beginPath();
    kit.oval(ctx, h.x, y, wide, tall);
    ctx.fillStyle = "rgba(150, 225, 255, 0.2)";
    ctx.fill();
    softCurve(ctx, () => kit.oval(ctx, h.x, y, wide, tall), 4.5, "rgba(35, 80, 140, 0.35)");
    softCurve(ctx, () => kit.oval(ctx, h.x, y, wide, tall), 2.4, "#d9f7ff");
    softCurve(ctx, () => ctx.ellipse(h.x, y, wide - 7, tall - 7, 0, 3.5, 4.5), 4, "rgba(255, 255, 255, 0.9)");
    softCurve(ctx, () => ctx.ellipse(h.x, y, wide - 6, tall - 6, 0, 0.5, 1.1), 2.6, "rgba(255, 190, 230, 0.8)");
  }


  // ==========================================================
  //  Hand it all to the game
  // ==========================================================

  return {
    list: LIST.map(({ id, name, about, seconds }) => ({ id, name, about, seconds })),
    boost: powerBoost,
    friendly: world => Boolean(world.powerBox && world.powerBox.left.bath),
    give, update, saves, stop, launched, jumped, air, landed,
    drawItem, drawBehind, drawFront, drawTimers
  };
})();
