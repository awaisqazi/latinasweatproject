// ============================================================
//  THINGS: coins, crates, springs, baddies and sparkles.
// ============================================================

function updateThings(world, h, dt) {
  world.time += dt;
  movePlatforms(world, dt);
  moveEnemies(world, h, dt);
  collectCoins(world, h);
  Powers.update(world, h, dt);
  for (const g of world.gadgets) { g.clock += dt; GADGETS[g.kind].update(world, g, h, dt); }
  moveLooseCoins(world, h, dt);
  touchThings(world, h, dt);
  moveSparkles(world, dt);
}

// Is the hero's body touching a spot this big?
function heroTouches(h, x, y, halfWide, halfTall) {
  return Math.abs(h.x - x) < halfWide + HERO_HALF
      && Math.abs(h.y - HERO_TALL / 2 - y) < halfTall + HERO_TALL / 2;
}

// ---------- platforms ----------

function movePlatforms(world, dt) {
  for (const p of world.platforms) {
    const oldX = p.x, oldY = p.y;
    if (p.moving) {
      const swing = Math.sin(world.time * 2 * Math.PI / p.seconds);
      p.x = p.homeX + p.slideX * swing;
      p.y = p.homeY + p.slideY * swing;
    }
    p.dx = p.x - oldX;
    p.dy = p.y - oldY;
  }
}

// ---------- coins and marbles ----------

function collectCoins(world, h) {
  const reach = homePower("magnet");                    // the front desk calls coins over to you. Not the high ones (lights.js): they wait for a big jump
  for (const coin of world.coins) {
    if (reach && !coin.high && !coin.got && Math.hypot(coin.x - h.x, coin.y - h.y + 22) < reach) {
      coin.got = true;
      world.looseCoins.push({ x: coin.x, y: coin.y, vx: 0, vy: 0, age: 0.7 });
      continue;
    }
    if (!coin.got && heroTouches(h, coin.x, coin.y, 14, 14)) {
      coin.got = true;
      addCoin(world, coin);
    }
  }
  for (const marble of world.marbles) {
    if (!marble.got && heroTouches(h, marble.x, marble.y, 18, 18)) {
      marble.got = true;
      world.marbleCount++;
      Sound.play("marble");
      burst(world, marble.x, marble.y, 16, ["#ffffff", "#8fe3ff", "#ffd23f"]);
      say(world, marble.x, marble.y - 30, CROWDS[world.id] ? "Yoga mat!" : "Marble!");
    }
  }
}

function addCoin(world, coin) {
  world.coinCount++;
  Sound.play("coin");
  burst(world, coin.x, coin.y, 4, ["#ffe27a", "#ffffff"]);
  if (world.coinCount % TWEAKS.coinsPerHeart === 0 && world.hearts < 6 && !world.extra) {
    world.hearts++;
    Sound.play("heart");
    say(world, coin.x, coin.y - 34, "Extra heart!");
  }
}

// Coins that pop out of pinatas. They bounce, then fly to the hero.
function dropCoins(world, x, y, howMany) {
  if (world.calm) return;                                // in the quiet chapters nobody is paid
  for (let i = 0; i < howMany; i++) {
    const angle = Math.PI * (1.15 + 0.7 * (howMany === 1 ? 0.5 : i / (howMany - 1)));
    const push = 260 + (i % 3) * 90;
    world.looseCoins.push({ x, y, vx: Math.cos(angle) * push, vy: Math.sin(angle) * push, age: 0 });
  }
}

function moveLooseCoins(world, h, dt) {
  for (const coin of world.looseCoins) {
    coin.age += dt;
    if (coin.age > 0.7) {
      const pull = Math.min(1, dt * (4 + coin.age * 6));
      coin.x += (h.x - coin.x) * pull;
      coin.y += (h.y - 22 - coin.y) * pull;
    } else {
      coin.vy += 1500 * dt;
      coin.x += coin.vx * dt;
      coin.y += coin.vy * dt;
      const ground = groundAt(world, coin.x);
      if (ground !== null && coin.y > ground - 14) { coin.y = ground - 14; coin.vy *= -0.55; }
    }
    if (coin.age > 0.35 && heroTouches(h, coin.x, coin.y, 14, 14)) { coin.got = true; addCoin(world, coin); }
  }
  world.looseCoins = world.looseCoins.filter(coin => !coin.got);
}

// ---------- springs, cacti, pinatas, lanterns, the bell ----------

function touchThings(world, h, dt) {
  for (const s of world.springs) {
    s.squash = Math.max(0, s.squash - dt * 4);
    if (h.vy >= -50 && Math.abs(h.x - s.x) < 34 && h.y > s.y - 24 && h.y < s.y + 12) bounceOnSpring(h, s);
  }
  for (const c of world.cacti) {
    if (heroTouches(h, c.x, c.y - 20, 8, 16)) hurtHero(h, world, c.x);
  }
  for (const p of world.pinatas) {
    if (!p.hit && heroTouches(h, p.x, p.y, 28, 28)) breakPinata(world, p);
  }
  for (const l of world.lanterns) {
    if (!l.lit && h.x > l.x - 44 && h.y < l.y + 120) lightLantern(world, l);      // it also works when you fly over it
  }
  const bell = world.bell;
  bell.ring = Math.max(0, bell.ring - dt * 0.35);
  if (!world.won && h.x > bell.x - 20) ringBell(world, h, bell);
}

function bounceOnSpring(h, spring) {
  const power = h.drilling ? 1200 : 1030;
  if (h.onGround) h.vx = h.speed;
  leaveGround(h);
  h.drilling = false;
  h.spinning = false;
  h.airTime = 1;
  h.y = spring.y - 25;
  h.vy = -power;
  freshJumps(h);
  spring.squash = 1;
  Sound.play("spring");
}

function breakPinata(world, p) {
  p.hit = true;
  Sound.play("pinata");
  dropCoins(world, p.x, p.y, TWEAKS.coinsInPinata);
  burst(world, p.x, p.y, 34, ["#ff5d8f", "#ffd23f", "#17b890", "#4cc9f0", "#ffffff"]);
  world.shake = 0.15;
}

function breakCrate(world, box) {
  box.gone = true;
  world.tally.crates++;
  Sound.play("crate");
  dropCoins(world, box.x + 22, box.y + 16, 1);
  burst(world, box.x + 22, box.y + 22, 12, ["#c98a4b", "#e8b878", "#8a5a30"]);
  world.shake = Math.max(world.shake, 0.08);
}

function lightLantern(world, lantern) {
  lantern.lit = true;
  world.checkpoint = { x: lantern.x, y: lantern.y };
  Sound.play("lantern");
  burst(world, lantern.x, lantern.y - 90, 18, ["#ffd23f", "#ffb347", "#ffffff"]);
  say(world, lantern.x, lantern.y - 130, "Checkpoint!");
  if (homePower("lanternHeart") && world.hearts < 6) { world.hearts++; Sound.play("heart"); }
  runPlugs("lantern", world, lantern);
}

function ringBell(world, h, bell) {
  world.won = true;
  world.wonFor = 0;
  bell.ring = 1;
  h.spinning = h.winding = h.drilling = false;
  h.happy = true;
  h.speed *= 0.4;
  h.vx *= 0.4;
  Sound.music(null);
  Sound.play("bell");
  for (let i = -3; i <= 3; i++) burst(world, bell.x + i * 90, bell.y - 200 - Math.abs(i) * 20, 14, ["#ff5d8f", "#ffd23f", "#17b890", "#4cc9f0"]);
  burst(world, bell.x, bell.y - 130, 50, ["#ff5d8f", "#ffd23f", "#17b890", "#4cc9f0", "#ffffff"]);
}

// ---------- baddies ----------

function moveEnemies(world, h, dt) {
  const pace = TWEAKS.enemySpeed;
  for (const e of world.enemies) {
    if (e.gone) continue;
    if (e.nap > 0 && !Powers.friendly(world)) {      // the move Lullaby: it sleeps, and its clock waits
      e.nap -= dt;
      e.dancing = false;
      meetEnemy(world, e, h);
      continue;
    }
    e.clock += dt * pace;
    if (Powers.friendly(world)) { e.dancing = true; continue; }   // dancing baddies are friends
    e.dancing = false;
    if (BADDIES[e.kind]) BADDIES[e.kind].move(world, e, h, dt * pace);
    if (e.kind === "beetle") moveBeetle(world, e, dt * pace);
    if (e.kind === "moth")   moveMoth(e);
    if (e.kind === "frog")   moveFrog(world, e, h, dt * pace);
    meetEnemy(world, e, h);
  }
}

function turnAtEdges(world, e) {
  if (e.x < e.homeX - e.range) e.dir = 1;
  if (e.x > e.homeX + e.range) e.dir = -1;
  if (groundAt(world, e.x + e.dir * 26) === null) e.dir *= -1;
}

function moveBeetle(world, e, dt) {
  turnAtEdges(world, e);
  e.x += e.dir * 62 * dt;
  e.y = groundAt(world, e.x) ?? e.homeY;
}

function moveMoth(e) {
  const swing = e.clock * 1.3;
  e.dir = Math.cos(swing) > 0 ? 1 : -1;
  e.x = e.homeX + Math.sin(swing) * e.range;
  e.y = e.homeY + Math.sin(swing * 2) * 26;
}

function moveFrog(world, e, h, dt) {
  const ground = groundAt(world, e.x) ?? e.homeY;
  if (!e.air) {
    e.y = ground;
    if (e.clock > 1.4) {
      turnAtEdges(world, e);
      e.air = true;
      e.vy = -560;
    }
    return;
  }
  e.vy += 1500 * dt;
  e.x += e.dir * 110 * dt;
  e.y += e.vy * dt;
  if (e.vy > 0 && e.y >= ground) { e.y = ground; e.air = false; e.clock = 0; }
}

function meetEnemy(world, e, h) {
  const plug = BADDIES[e.kind] || {};
  const wide = plug.wide || 34, tall = plug.tall || 28;                  // how big it is
  const middle = e.kind === "moth" || plug.flies ? e.y : e.y - 3 - tall / 2;
  if (!heroTouches(h, e.x, middle, wide / 2, tall / 2)) return;
  if (e.nap > 0 && !(h.spinning || h.drilling || !h.onGround && h.vy > 40 && h.y < middle + 14)) return;      // it sleeps, so you may walk past
  if (plug.meet && plug.meet(world, e, h)) return;                       // it has its own rules

  const fromAbove = !h.onGround && h.vy > 40 && h.y < middle + 14;
  if (h.spinning || h.drilling || fromAbove) bopEnemy(world, e, h, middle);
  else hurtHero(h, world, e.x);
}

function bopEnemy(world, e, h, middle) {
  e.gone = true;
  world.tally.bops++;
  if (!h.onGround) world.tally.bopsInARow++;
  world.freeze = 0.05;                 // a tiny stop makes it feel strong
  Sound.play("stomp");
  burst(world, e.x, middle, 16, ["#d7dde2", "#8d99a6", "#ffd23f", "#e4572e"]);
  dropCoins(world, e.x, middle, 2);
  world.shake = Math.max(world.shake, 0.08);
  if (!h.onGround) {
    h.vy = -480;
    h.drilling = false;
    h.shortHop = false;
    freshJumps(h);
  }
}

function drillThump(world, x, y) {
  const reach = homePower("thump") || 90;                  // a Loved floor shakes farther
  Sound.play("stomp");
  world.shake = 0.2;
  puff(world, x - 12, y, 7, -1);
  puff(world, x + 12, y, 7, 1);
  if (reach > 90 && typeof Grown !== "undefined") Grown.shakeFloor(world, x, y, reach);
  for (const e of world.enemies) {
    const close = Math.abs(e.x - x) < reach && Math.abs(e.y - y) < 60;
    if (!e.gone && close && !Powers.friendly(world)) bopEnemy(world, e, { onGround: true }, e.y - 17);
  }
}

// ---------- sparkles, dust and floating words ----------

function burst(world, x, y, howMany, colors) {
  for (let i = 0; i < howMany; i++) {
    const angle = Math.random() * Math.PI * 2;
    const push = 80 + Math.random() * 300;
    world.sparkles.push({
      x, y, vx: Math.cos(angle) * push, vy: Math.sin(angle) * push - 120,
      size: 3 + Math.random() * 5, color: colors[i % colors.length],
      life: 0.5 + Math.random() * 0.5, turn: Math.random() * 6, fall: 900
    });
  }
}

function puff(world, x, y, howMany, side) {
  for (let i = 0; i < howMany; i++) {
    world.sparkles.push({
      x, y: y - 4, vx: side * 120 + (Math.random() - 0.5) * 120, vy: -Math.random() * 70,
      size: 4 + Math.random() * 6, color: "rgba(255,244,225,0.75)",
      life: 0.3 + Math.random() * 0.25, turn: 0, fall: -40, round: true
    });
  }
}

function say(world, atX, atY, text) {
  const { x, y } = overTheWishes(world, atX, atY, text);                         // not on top of what a shy person asks for (crowd.js)
  for (const word of world.words) {
    if (Math.abs(word.x - x) < 220 && Math.abs(word.y - y) < 34) word.y -= 36;   // make room, no piles
  }
  world.words.push({ x, y, text, life: 1.3 });
}

function moveSparkles(world, dt) {
  for (const s of world.sparkles) {
    s.life -= dt;
    s.vy += s.fall * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.turn += dt * 8;
  }
  for (const w of world.words) { w.life -= dt; w.y -= 46 * dt; }
  world.sparkles = world.sparkles.filter(s => s.life > 0).slice(-300);
  world.words = world.words.filter(w => w.life > 0);
}
