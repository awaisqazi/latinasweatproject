// ============================================================
//  MOMENTS: one big scene in every story level.
//
//  You keep running, and the story happens around you. A moment
//  never stops you, pushes you or hurts you.
//
//  at = where in the level it happens. 0 is the start, 1 is the end.
//  Try this: change a number, then run there and look!
// ============================================================

const MOMENTS = {
  villita:    [{ kind: "firstClass",  at: 0.6 }],     // 2022: the very first small class
  parks:      [{ kind: "giveaway",    at: 0.7654 }],   // 2023: 750 yoga mats were given away
  studio:     [{ kind: "fullRoom",    at: 0.595 }],   // the floor fills up, mat next to mat
  graduation: [{ kind: "namesCalled", at: 0.203 }],   // new teachers stand up, one by one
  sweatfest:  [{ kind: "sunriseRun",  at: 0.042 }],   // run with a whole pack of friends
  gala:       [{ kind: "fashionShow", at: 0.6714 }],   // the fashion show, and you are in it
  popups:     [{ kind: "lightsOut",   at: 0.24 }],    // it gets dark, and people bring light
  ddlm:       [{ kind: "candlePath",  at: 0.79 }],    // candles for the people we love
  muralpark:  [{ kind: "countdown",   at: 0.95 }]     // five, four, three, two, one!
};

// The game calls this when a level starts. Toy Town has no moments.
window.addMoments = function (world, level) {
  for (const { kind, at } of MOMENTS[level.id] || []) {
    const g = { kind, x: at * world.length, y: 0, clock: 0 };
    if (!GADGETS[kind].place(world, g)) continue;          // no room here, so no moment
    world.gadgets.push(g);
    if (GADGETS[kind].drawFront) world.gadgets.push({ kind: "momentFront", of: g, x: g.x, y: g.y, clock: 0 });
  }
};

(function () {
  const kit = Art.kit;
  const { TAU, hash, pick } = kit;
  const WARM = "255, 205, 130";
  const MATS = ["#17b890", "#e4572e", "#7a5bb0", "#f2b134", "#d9567a", "#4c86c6"];

  // ==========================================================
  //  LITTLE HELPERS
  // ==========================================================

  const between = (low, n, high) => Math.max(low, Math.min(high, n));
  const near = (h, x, reach) => Math.abs(h.x - x) < reach;
  const count = howMany => Array.from({ length: howMany }, (_, i) => i);        // 0, 1, 2, 3 ...

  // Turns "how far along are we" into a gentle start and a gentle stop.
  function soft(part) {
    const p = between(0, part, 1);
    return p * p * (3 - 2 * p);
  }

  // Some moments have a part in front of the ground. This paints that part.
  GADGETS.momentFront = {
    layer: "front",
    update(world, g) { g.x = g.of.x; },
    draw(ctx, g, t) { GADGETS[g.of.kind].drawFront(ctx, g.of, t); }
  };

  // Looks for a free, flat piece of floor close by. First without baddies, then anywhere.
  function findFloor(world, g, half) {
    const spot = searchFloor(world, g.x, half, true) || searchFloor(world, g.x, half, false);
    if (spot) Object.assign(g, spot);
    return Boolean(spot);
  }

  function searchFloor(world, start, half, calm) {
    for (let far = 0; far < 900; far += 20) {
      for (const x of [start - far, start + far]) {
        if (x - half < 60 || x + half > world.length - 60) continue;
        if (lowShelf(world, x, half) || (calm && baddieNear(world, x, half))) continue;
        const y = claim(world, x, half);
        if (y !== null) return { x, y };
      }
    }
    return null;
  }

  const baddieNear = (world, x, half) => world.enemies.some(e => Math.abs(e.homeX - x) < half + e.range + 30);

  // A shelf this low would be hidden behind somebody's head.
  function lowShelf(world, x, half) {
    const floor = groundAt(world, x);
    return world.platforms.some(p => p.x < x + half && p.x + p.w > x - half && Math.abs(floor - p.y) < 110);
  }

  // One after another: gives the closest one who had no turn yet, but not too fast.
  function nextOne(g, list, h, reach, wait) {
    if (g.clock - (g.lastTurn ?? -9) < wait) return null;
    let best = null;
    for (const one of list) {
      if (!one.called && near(h, one.x, reach) && (!best || Math.abs(one.x - h.x) < Math.abs(best.x - h.x))) best = one;
    }
    if (best) { best.called = true; g.lastTurn = g.clock; }
    return best;
  }

  // ---------- people ----------

  // Everybody starts gray and still. The same number is always the same person.
  function person(number, style, x, y, more) {
    return { who: People.make(number, style), x, y, size: 0.9, pose: "stand", awake: 0, off: number * 0.37, ...more };
  }

  // Call this again and again when somebody should wake up. Each person is counted once.
  function wake(world, p, dt) {
    if (!p.joined) {
      p.joined = true;
      world.joined = (world.joined || 0) + 1;
    }
    p.awake = Math.min(1, p.awake + dt * 3.5);
  }

  function show(ctx, p, t) {
    if (!onScreen(p.x, 70)) return;
    People.draw(ctx, p.who, p.pose, p.x, p.y, t + p.off,
      { size: p.size, flip: p.flip, awake: p.awake, air: p.air, howMuchAir: p.howMuchAir });
  }

  // Moves somebody a little closer to where they want to be.
  function walkTo(p, x, speed, dt) {
    const step = between(-speed * dt, x - p.x, speed * dt);
    p.x += step;
    return Math.abs(x - p.x) < 1;                           // true when they are there
  }

  // ---------- things people use ----------

  function rolledMat(ctx, x, y, color, wide = 22) {
    ctx.lineCap = "round";
    kit.line(ctx, x - wide / 2, y, x + wide / 2, y, 9, color);
    ctx.beginPath();
    kit.circle(ctx, x + wide / 2, y, 2.6);
    ctx.fillStyle = "rgba(255, 246, 230, 0.75)";
    ctx.fill();
  }

  // A mat on the floor. open: 0 is rolled up, 1 is flat.
  function openMat(ctx, x, y, color, open, wide = 58) {
    const left = x - wide / 2, right = left + wide * open;
    ctx.fillStyle = color;
    ctx.beginPath();
    kit.polygon(ctx, [left + 5, y - 5, right + 3, y - 5, right - 2, y + 3, left, y + 3]);
    ctx.fill();
    if (open >= 1) return;
    const roll = 9 - open * 5;                              // the roll gets thinner and thinner
    ctx.beginPath();
    kit.circle(ctx, right, y - roll + 2, roll);
    ctx.fill();
    ctx.beginPath();
    kit.circle(ctx, right, y - roll + 2, roll * 0.45);
    ctx.fillStyle = "rgba(255, 246, 230, 0.6)";
    ctx.fill();
  }


  // ==========================================================
  //  1. VILLITA: the first class
  //  Five mats roll open, five people step on, five lamps glow.
  // ==========================================================

  const FIRST_POSES = ["tree", "warrior", "breathe", "dog", "reach"];

  GADGETS.firstClass = {
    layer: "back",

    place(world, g) {
      if (!findFloor(world, g, 170)) return false;
      g.mats = FIRST_POSES.map((pose, i) => {
        const x = g.x + (i - 2) * 66;
        return { x, pose, color: MATS[i], age: 0, who: person(210 + i * 7, "yoga", x + 12, g.y - 7) };
      });
      return true;
    },

    update(world, g, h, dt) {
      if (nextOne(g, g.mats, h, 600, 0.13)) Sound.play("paper");
      for (const mat of g.mats) if (mat.called) unroll(world, g, mat, dt);
    },

    draw(ctx, g, t) {
      drawLampString(ctx, g);
      for (const mat of g.mats) openMat(ctx, mat.x, g.y - 4, mat.color, soft(mat.age / 0.3));
      for (const mat of g.mats) show(ctx, mat.who, t);
    }
  };

  function unroll(world, g, mat, dt) {
    const before = mat.age;
    mat.age += dt;
    if (mat.age < 0.26) return;
    wake(world, mat.who, dt);
    if (walkTo(mat.who, mat.x, 60, dt)) mat.who.y = g.y - 2;
    if (mat.age > 0.55) mat.who.pose = mat.pose;
    if (before < 0.6 && mat.age >= 0.6) Sound.play("bubble");         // click, the lamp is on
  }

  // Paper lamps on a string between two poles.
  function drawLampString(ctx, g) {
    const top = g.y - 152, wood = "#8a5160";
    for (const side of [-1, 1]) kit.line(ctx, g.x + side * 166, g.y, g.x + side * 166, top - 8, 5, wood);
    ctx.beginPath();
    ctx.moveTo(g.x - 166, top - 4);
    ctx.quadraticCurveTo(g.x, top + 22, g.x + 166, top - 4);
    ctx.lineWidth = 2;
    ctx.strokeStyle = wood;
    ctx.stroke();
    for (const mat of g.mats) {
      const far = (mat.x - g.x) / 166, y = top + 20 - 13 * far * far, on = soft((mat.age - 0.6) / 0.35);
      if (on > 0) drawLampLight(ctx, mat.x, y, g.y, on);
      ctx.beginPath();
      kit.oval(ctx, mat.x, y, 12, 13);
      ctx.fillStyle = on > 0.3 ? "#ffc247" : "#a87a80";
      ctx.fill();
      if (on <= 0.3) continue;
      ctx.beginPath();
      kit.oval(ctx, mat.x, y + 2, 7, 8);
      ctx.fillStyle = "#fff4c4";
      ctx.fill();
    }
  }

  function drawLampLight(ctx, x, y, floor, on) {
    ctx.beginPath();
    kit.polygon(ctx, [x - 9, y, x + 9, y, x + 32, floor, x - 32, floor]);
    ctx.fillStyle = "rgba(255, 244, 178, " + (0.5 * on).toFixed(2) + ")";
    ctx.fill();
    kit.glow(ctx, x, y, 44, "255, 176, 60", on);
  }


  // ==========================================================
  //  2. PARKS: the mat giveaway
  //  Mats hop from the pile into people's hands.
  // ==========================================================

  const FLY = 0.5;            // seconds a mat is in the air
  const GIVEN = 750;          // a true number, from 2023
  const PILE = [6, 6, 5, 5, 3, 2, 1];

  GADGETS.giveaway = {
    layer: "back",

    place(world, g) {
      if (!findFloor(world, g, 165)) return false;
      g.table = g.x - 98;
      g.helper = person(41, "yoga", g.table - 52, g.y - 1, { pose: "clap" });
      g.line = count(6).map(i => person(60 + i * 3, i % 2 ? "street" : "yoga", g.x - 32 + i * 39, g.y - 1,
        { flip: true, color: MATS[i % MATS.length], wait: 0.1 + i * 0.13 }));
      return true;
    },

    update(world, g, h, dt) {
      if (!g.start && near(h, g.table, 540) && Math.abs(h.y - g.y) < 240) g.start = g.clock;
      if (!g.start) return;
      const age = g.clock - g.start;
      wake(world, g.helper, dt);
      for (const p of g.line) {
        if (age > p.wait && !p.sent) { p.sent = true; Sound.play("pop"); }
        if (age > p.wait + 0.2) wake(world, p, dt);          // look up, here it comes!
        if (age > p.wait + FLY) p.pose = "cheer";
      }
      if (age > 1.5 && !g.cheered) { g.cheered = true; Sound.play("cheer"); }
    },

    draw(ctx, g, t) {
      const age = g.start ? g.clock - g.start : 0;
      show(ctx, g.helper, t);
      drawMatTable(ctx, g, soft(age / 1.4));
      for (const p of g.line) show(ctx, p, t);
      for (const p of g.line) if (age > p.wait) drawGiftMat(ctx, g, p, (age - p.wait) / FLY, t);
      if (g.start) drawMatNumber(ctx, g, Math.round(GIVEN * soft(age / 1.4)));
    }
  };

  function drawMatTable(ctx, g, given) {
    const x = g.table, top = g.y - 34;
    let left = 28 - Math.round(given * 15);                  // the pile gets smaller, top first
    PILE.forEach((wide, row) => {
      for (let i = 0; i < wide && left > 0; i++, left--) drawMatEnd(ctx, x + (i - (wide - 1) / 2) * 13, top - 7 - row * 11, row * 3 + i);
    });
    kit.box(ctx, x - 44, top, 88, 7, "#f4efe6");
    kit.box(ctx, x - 40, top + 7, 80, 27, "#d9567a");
    kit.box(ctx, x - 40, top + 7, 80, 5, "#b8436a");
  }

  // One rolled mat in the pile, seen from the end.
  function drawMatEnd(ctx, x, y, n) {
    ctx.beginPath();
    kit.circle(ctx, x, y, 6.4);
    ctx.fillStyle = MATS[n % MATS.length];
    ctx.fill();
    ctx.beginPath();
    kit.circle(ctx, x, y, 2.4);
    ctx.fillStyle = "rgba(255, 246, 230, 0.75)";
    ctx.fill();
  }

  // The mat flies in a high curve, then stays up in two happy hands.
  function drawGiftMat(ctx, g, p, part, t) {
    const size = p.size * p.who.size;
    const hop = part >= 1 ? Math.abs(Math.sin((t + p.off) * 6)) * 8 : 0;      // the same hop as the cheer pose
    const x = p.x, y = p.y - (97 + hop) * size;
    if (part >= 1) return rolledMat(ctx, x, y, p.color, 40 * size);
    const fromY = g.y - 90;
    rolledMat(ctx, g.table + (x - g.table) * part, fromY + (y - fromY) * part - Math.sin(part * Math.PI) * 58, p.color, 26);
  }

  function drawMatNumber(ctx, g, number) {
    ctx.font = 'bold 28px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 7;
    ctx.strokeStyle = kit.INK;
    ctx.strokeText(String(number), g.table, g.y - 136);
    ctx.fillStyle = "#fff6e6";
    ctx.fillText(String(number), g.table, g.y - 136);
  }


  // ==========================================================
  //  3. STUDIO: the full room
  //  People come in from both sides. Then everybody moves as one.
  // ==========================================================

  const FLOW = ["reach", "dog", "warrior", "breathe"];
  const ONE_POSE = 0.5;       // seconds, the first time. After that they take it slow

  GADGETS.fullRoom = {
    layer: "back",

    place(world, g) {
      if (!findFloor(world, g, 210)) return false;
      const back = count(7).map(i => ({ x: g.x + (i - 3) * 58, y: g.y - 17, size: 0.76 }));
      const front = count(6).map(i => ({ x: g.x + (i - 2.5) * 66, y: g.y - 3, size: 0.9 }));
      g.people = [...back, ...front].map((spot, i) => roomPerson(g, spot, i));
      return true;
    },

    update(world, g, h, dt) {
      if (!g.start && near(h, g.x, 580)) { g.start = g.clock; Sound.play("whoosh"); }
      if (!g.start) return;
      let everybody = true;
      for (const p of g.people) {
        wake(world, p, dt);
        if (g.clock - g.start < p.wait) { everybody = false; continue; }
        p.there = p.there || walkTo(p, p.spot, 420, dt);
        p.pose = p.there ? "stand" : "jog";
        p.mat = p.there ? Math.min(1, p.mat + dt * 7) : 0;
        if (p.mat < 1) everybody = false;
      }
      if (everybody && !g.full) { g.full = g.clock; Sound.play("bowl"); }
      if (g.full) flowTogether(g);
    },

    draw(ctx, g, t) {
      const x = g.x, y = g.y;
      ctx.beginPath();                                       // the floor goes back a little, like a real room
      kit.polygon(ctx, [x - 210, y, x - 192, y - 25, x + 192, y - 25, x + 210, y]);
      ctx.fillStyle = "#c58f63";
      ctx.fill();
      for (const p of g.people) if (p.mat > 0) openMat(ctx, p.spot, p.y - 1, p.color, soft(p.mat), 70 * p.size);
      const together = g.full ? g.clock - g.full : null;     // one clock for everybody
      for (const p of g.people) show(ctx, p, together === null ? t : together - p.off);
    }
  };

  // Half of the people wait on the left, half on the right.
  function roomPerson(g, spot, i) {
    const side = i % 2 ? 1 : -1, fromEdge = Math.abs(spot.x - g.x);
    return person(300 + i * 5, "yoga", g.x + side * (200 - Math.floor(i / 2) * 21), spot.y, {
      spot: spot.x, size: spot.size, flip: side > 0, mat: 0, color: MATS[(i * 5 + 2) % MATS.length], wait: fromEdge * 0.001
    });
  }

  // The next pose runs through the room like a small wave.
  function flowTogether(g) {
    const age = g.clock - g.full, turn = poseNumber(age);
    if (turn !== g.turn && turn > 0 && turn < 4) Sound.play("whoosh");
    g.turn = turn;
    for (const p of g.people) {
      p.pose = FLOW[poseNumber(Math.max(0, age - Math.abs(p.spot - g.x) * 0.0005)) % FLOW.length];
      p.flip = false;
    }
  }

  function poseNumber(age) {
    const quick = FLOW.length * ONE_POSE;
    return age < quick ? Math.floor(age / ONE_POSE) : FLOW.length + Math.floor((age - quick) / 1.3);
  }


  // ==========================================================
  //  4. GRADUATION: names are called
  //  One by one they stand up. The families clap in a wave.
  // ==========================================================

  const PETALS = ["#ff9db8", "#ffd0dc", "#fff1d6", "#e8607f"];

  GADGETS.namesCalled = {
    layer: "back",

    place(world, g) {
      if (!findFloor(world, g, 180)) return false;
      g.families = count(6).map(i => person(520 + i * 9, "fancy", g.x + (i - 2.5) * 58, g.y - 12, { size: 0.8, air: "#6b2f55", howMuchAir: 0.22 }));
      g.graduates = count(8).map(i => person(440 + i * 11, "fancy", g.x + (i - 3.5) * 45, g.y - 2, { pose: "sit", up: 0 }));
      return true;
    },

    update(world, g, h, dt) {
      const next = nextOne(g, g.graduates, h, 340, 0.14);
      if (next) callName(world, next);
      for (const p of g.graduates) {
        if (!p.called) continue;
        wake(world, p, dt);
        p.up = Math.min(1, p.up + dt * 4);
        p.pose = p.up > 0.3 ? "cheer" : "sit";
      }
      if (!g.graduates.some(p => p.called)) return;
      for (const p of g.families) { wake(world, p, dt); p.pose = inTheWave(g, p) ? "cheer" : "clap"; }
      if (!g.cheered && g.graduates.every(p => p.up === 1)) { g.cheered = true; Sound.play("cheer"); }
    },

    draw(ctx, g, t) {
      for (const p of g.families) show(ctx, p, t);
      for (const p of g.graduates) {
        if (p.up < 0.3) drawCushion(ctx, p.x, g.y);
        show(ctx, p, t);
        if (p.up >= 0.3) drawSash(ctx, p, t);
        if (p.up >= 0.3) drawCertificate(ctx, p, t);
      }
    }
  };

  function callName(world, p) {
    Sound.play("bubble");
    burst(world, p.x, p.y - 96, 6, PETALS);
  }

  // The wave runs from left to right, again and again.
  function inTheWave(g, p) {
    const spot = (g.clock * 420) % 900 - 260;
    return Math.abs(p.x - g.x - spot) < 60;
  }

  const cheerHop = (p, t) => Math.abs(Math.sin((t + p.off) * 6)) * 8;         // the same hop as the cheer pose

  function drawCushion(ctx, x, y) {
    ctx.beginPath();
    kit.oval(ctx, x, y - 3, 21, 5);
    ctx.fillStyle = "#c4577c";
    ctx.fill();
  }

  // A white sash, from one shoulder to the hip.
  function drawSash(ctx, p, t) {
    const size = p.size * p.who.size, up = cheerHop(p, t);
    kit.line(ctx, p.x - 7 * size, p.y - (57 + up) * size, p.x + 7 * size, p.y - (37 + up) * size, 5 * size, "#fff1d6");
  }

  function drawCertificate(ctx, p, t) {
    const size = p.size * p.who.size, y = p.y - (101 + cheerHop(p, t)) * size * (0.6 + 0.4 * soft(p.up));
    kit.box(ctx, p.x - 17, y - 11, 34, 23, "#fff8ea");
    kit.box(ctx, p.x - 11, y - 6, 22, 2.4, "#d9a3b4");
    kit.box(ctx, p.x - 11, y - 1, 16, 2.4, "#d9a3b4");
    ctx.beginPath();
    kit.circle(ctx, p.x + 9, y + 6, 3.6);
    ctx.fillStyle = "#e9a92f";
    ctx.fill();
  }


  // ==========================================================
  //  5. SWEAT FEST: the sunrise run
  //  Ten runners go as fast as you do. Slow down and they do, too.
  // ==========================================================

  // Where each runner likes to be: this far behind you or ahead of you.
  const PACK = [-205, -158, -110, -64, 62, 112, 164, 216, 270, 326];

  GADGETS.sunriseRun = {
    layer: "back",

    place(world, g) {
      g.from = g.x;
      g.to = endOfRoad(world, g.x) - 60;
      if (g.to - g.from < 600) return false;
      world.taken = world.taken || [];
      world.taken.push([g.from - 40, g.to + 60]);            // this road is only for runners
      g.signs = world.signs.filter(s => s.x > g.from - 100 && s.x < g.to + 100);
      g.runners = PACK.map((place, i) => person(800 + i * 7, i % 3 ? "yoga" : "street", g.from + i * 25, 0, {
        place, home: g.to - (9 - i) * 24, speed: 0, lag: 0, stride: i, doing: "wait",
        size: i % 2 ? 0.92 : 0.8, far: i % 2 ? 1 : 7
      }));
      g.runners.sort((a, b) => b.far - a.far);               // the far row is painted first
      for (const p of g.runners) p.y = groundAt(world, p.x) - p.far;
      return true;
    },

    update(world, g, h, dt) {
      g.hero = h;
      g.x = between(g.from, h.x, g.to);                      // stays with you, so it is always painted
      for (const p of g.runners) {
        if (p.awake || near(h, p.x, 330)) wake(world, p, dt);
        RUNNER[p.doing](world, g, p, h, dt);
        p.y = (groundAt(world, p.x) ?? p.y + p.far) - p.far;
      }
    },

    draw(ctx, g) {
      for (const p of g.runners) show(ctx, p, p.stride - p.off);
      for (const s of g.signs) {                             // signs stay in front, so you can always read them
        if (onScreen(s.x, 200)) Art.sign(ctx, { ...s, text: signWords(s.text) }, "sweatfest");
      }
    },

    // The sun is low, so the shadows on the street are very long.
    drawFront(ctx, g) {
      ctx.beginPath();
      for (const p of g.runners) if (p.awake > 0.5 && onScreen(p.x, 90)) longShadow(ctx, p.x, p.y + p.far + 4, p.size, p.stride);
      ctx.fillStyle = "rgba(24, 12, 48, 0.34)";
      ctx.fill();
    }
  };

  // What a runner can be doing.
  const RUNNER = {
    wait(world, g, p, h) {
      p.pose = "stand";
      if (h.x > g.from - 170 && h.x + p.place > p.x - 60) p.doing = "run";
      if (h.x > g.from - 170 && !g.started) { g.started = true; Sound.play("cheer"); }
    },

    run(world, g, p, h, dt) {
      const stopped = Math.abs(h.vx) < 60;
      p.lag += ((stopped ? 46 : 0) - p.lag) * Math.min(1, dt * 2);
      const wish = h.x + p.place - p.lag, goal = between(g.from, wish, p.home);
      const speed = (goal === wish ? h.vx : 0) + (goal - p.x) * 2.6;
      p.speed += (between(-170, speed, 800) - p.speed) * Math.min(1, dt * 6);
      move(p, dt);
      if (p.x > p.home - 14) { p.doing = "bye"; p.byeFor = 0; }
    },

    bye(world, g, p, h, dt) {
      if (!g.waved) { g.waved = true; Sound.play("cheer"); }
      p.speed = 0;
      p.pose = "cheer";
      p.stride += dt;
      p.byeFor += dt;
      if (p.byeFor > 1.6) p.doing = "goBack";
    },

    goBack(world, g, p, h, dt) {
      p.speed = -150;
      move(p, dt);
      if (p.x < p.home - 420) p.doing = "rest";
    },

    rest(world, g, p, h, dt) {
      p.pose = near(h, p.x, 300) ? "clap" : "stand";
      p.flip = h.x < p.x;
      p.stride += dt;
    }
  };

  function move(p, dt) {
    const pace = Math.abs(p.speed);
    p.x += p.speed * dt;
    p.flip = p.speed < -100;
    p.pose = pace > 35 ? "jog" : "stand";
    p.stride += dt * between(0.4, pace / 280, 1.6);          // fast legs when they go fast
  }

  // The road ends at the first ramp or hole.
  function endOfRoad(world, from) {
    const end = world.pieces.find(p => p.x0 > from && (p.kind === "gap" || p.kind === "ramp"));
    return end ? end.x0 : world.length;
  }

  // Two legs, a body and a head, stretched out over the street.
  function longShadow(ctx, x, y, size, stride) {
    const step = Math.sin(stride * 9) * 9 * size, lean = -40 * size, tall = 88 * size;
    for (const side of [-1, 1]) {
      kit.polygon(ctx, [x + side * step - 3, y, x + side * step + 4, y, x + lean * 0.5 + 5, y + tall * 0.5, x + lean * 0.5 - 5, y + tall * 0.5]);
    }
    kit.polygon(ctx, [x + lean * 0.46 - 6, y + tall * 0.46, x + lean * 0.46 + 6, y + tall * 0.46, x + lean * 0.86 + 11, y + tall * 0.86, x + lean * 0.86 - 9, y + tall * 0.86]);
    kit.circle(ctx, x + lean, y + tall, 9 * size);
  }


  // ==========================================================
  //  6. GALA: the fashion show
  //  A spotlight follows you. Jump or spin, and the crowd goes wild!
  // ==========================================================

  GADGETS.fashionShow = {
    layer: "back",

    place(world, g) {
      if (!findFloor(world, g, 234)) return false;
      // Some sit behind the runway. Some are on our side of it, in the dark.
      g.behind = count(8).map(i => person(610 + i * 7, "fancy", g.x + (i - 3.5) * 58, g.y - 3, { size: 0.86, likes: i % 2 ? "film" : "clap" }));
      g.inFront = count(6).map(i => person(680 + i * 5, "fancy", g.x + (i - 2.5) * 88, g.y + 232,
        { size: 1.55, likes: i % 2 ? "clap" : "film", air: "#0d0716", howMuchAir: 0.92 }));
      Object.assign(g, { light: 0, spot: g.x, flashes: [], nextFlash: 0, wild: 0 });
      return true;
    },

    update(world, g, h, dt) {
      const here = near(h, g.x, 290);
      g.light = between(0, g.light + (here ? 3 : -2) * dt, 1);
      g.spot += (between(g.x - 260, h.x, g.x + 260) - g.spot) * Math.min(1, dt * 9);
      for (const p of [...g.behind, ...g.inFront]) {
        if (p.awake || near(h, p.x, 330)) wake(world, p, dt);
        p.pose = g.wild > 0 ? "cheer" : p.likes;
      }
      g.wild = Math.max(0, g.wild - dt);
      if (here) listenForTricks(g, h);
      takePhotos(g, here, dt);
    },

    draw(ctx, g, t) {
      ctx.globalAlpha = g.light;
      if (g.light > 0) ctx.drawImage(beam(), g.spot - 90, g.y - 430, 180, 432);
      ctx.globalAlpha = 1;
      for (const p of g.behind) show(ctx, p, t);
      for (const flash of g.flashes) if (!flash.close) drawFlash(ctx, flash);
    },

    drawFront(ctx, g, t) {
      drawShine(ctx, g, t);
      for (const p of g.inFront) show(ctx, p, t);
      for (const flash of g.flashes) if (flash.close) drawFlash(ctx, flash);
    }
  };

  // A jump or a spin on the runway makes everybody cheer.
  function listenForTricks(g, h) {
    const jumped = !h.onGround && h.vy < -300 && !g.wasInAir, spun = h.spinning && !g.wasSpinning;
    g.wasInAir = !h.onGround;
    g.wasSpinning = h.spinning;
    if (!jumped && !spun) return;
    if (g.wild < 0.5) Sound.play("cheer", 1);
    g.wild = 1.3;
    g.nextFlash = 0;
  }

  function takePhotos(g, here, dt) {
    for (const flash of g.flashes) flash.age += dt;
    g.flashes = g.flashes.filter(flash => flash.age < 0.3);
    g.nextFlash -= dt;
    if (!here || g.nextFlash > 0) return;
    g.nextFlash = (g.wild > 0 ? 0.13 : 0.36) * (calmMotion ? 3 : 1);     // fewer for people who like it calm
    const close = Math.random() < 0.4, crowd = (close ? g.inFront : g.behind).filter(p => p.awake > 0.5);
    if (!crowd.length) return;
    const p = crowd[Math.floor(Math.random() * crowd.length)];
    g.flashes.push({ x: p.x + 13 * p.size, y: p.y - 72 * p.size, age: 0, close });
    Sound.play("photo");
  }

  // Small stars, never a big white screen. That is kinder to our eyes.
  function drawFlash(ctx, flash) {
    const left = 1 - flash.age / 0.3;
    kit.glow(ctx, flash.x, flash.y, 44, "255, 255, 255", left * 0.9);
    ctx.beginPath();
    kit.star(ctx, flash.x, flash.y, 4, 26 * left, 4 * left, 0.2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }

  // The spotlight is painted once, then stamped wherever you are.
  let beamPicture = null;
  function beam() {
    beamPicture = beamPicture || kit.hiddenCanvas(180, 432, 1, pen => {
      const light = pen.createLinearGradient(0, 0, 0, 432);
      light.addColorStop(0, "rgba(255, 244, 210, 0.02)");
      light.addColorStop(1, "rgba(255, 244, 210, 0.1)");
      pen.fillStyle = light;
      for (let i = 0; i < 6; i++) {                          // six thin layers make a soft edge
        pen.beginPath();
        kit.polygon(pen, [86 + i, 0, 94 - i, 0, 180 - i * 11, 432, i * 11, 432]);
        pen.fill();
      }
    });
    return beamPicture;
  }

  // The floor shines: a bright edge, a glint that slides along, and a pool of light at your feet.
  function drawShine(ctx, g, t) {
    kit.box(ctx, g.x - 234, g.y - 1, 468, 2.5, "rgba(255, 240, 205, " + (0.35 + 0.4 * g.light).toFixed(2) + ")");
    const glint = g.x - 234 + (t * 150) % 420;
    kit.box(ctx, glint, g.y - 1, 48, 2.5, "#ffffff");
    if (g.light <= 0) return;
    ctx.save();
    ctx.translate(g.spot, g.y + 9);
    ctx.scale(1, 0.16);
    kit.glow(ctx, 0, 0, 105, "255, 244, 210", g.light);
    ctx.restore();
  }


  // ==========================================================
  //  7. POP-UPS: lights out
  //  The hard part of the story. It gets dark, but you have a little
  //  light. Then more and more people bring theirs.
  // ==========================================================

  const DARK = "#120b24";
  const DARKEST = 0.75;       // so you still see everything a little
  const HALF_DARK = 1400;     // the dark is twice this long
  const ALONE = 1450;         // how far you walk before the first person comes

  GADGETS.lightsOut = {
    layer: "front",

    place(world, g) {
      Object.assign(g, { from: g.x - HALF_DARK, to: g.x + HALF_DARK, dark: 0, open: 0, people: [] });
      for (let x = g.from + ALONE; x < g.to + 320 && g.people.length < 12; x += 12) {
        if (!quietSpot(world, x)) continue;
        const i = g.people.length;
        g.people.push(person(900 + i * 13, "street", x, groundAt(world, x) - 1,
          { home: x, on: 0, near: 0, floor: groundAt(world, x), candle: i % 2 === 0, air: "#2a1638", howMuchAir: 0.28 }));
        x += 56;
      }
      world.taken = world.taken || [];
      world.taken.push([g.from - 420, g.to + 320]);          // nobody else stands here. It has to feel empty at first
      return true;
    },

    update(world, g, h, dt) {
      g.hero = h;
      g.x = between(g.from, h.x, g.to);                      // stays with you, so it is always painted
      if (g.open) g.open += dt;
      else {
        g.dark = soft((h.x - g.from) / 420);
        if (g.dark > 0.2 && !g.windy) { g.windy = true; Sound.play("wind"); }
        if (h.x > g.to - 30) openTheDark(world, g, h, dt);
      }
      const lit = g.people.filter(p => p.on > 0).length / Math.max(1, g.people.length);
      world.dim = g.open ? Math.max(0, 1 - g.open) * 0.3 : g.dark * (1 - lit * 0.7);        // Xochi and the music get small
      world.tired = g.open ? 0 : g.dark * (1 - lit);         // alone in the dark, every step is heavy
      if (g.dark > 0.6 && nextOne(g, g.people, h, 430, 0.24)) Sound.play("bubble");
      for (const p of g.people) if (p.called) comeCloser(world, g, p, dt);
    },

    draw(ctx, g, t) {
      const gone = g.open > 1;
      if (!gone) {
        for (const p of g.people) if (p.on < 1) show(ctx, p, t);
        drawDark(ctx, g, t);
      }
      for (const p of g.people) {
        if (!p.on || !onScreen(p.x, 90)) continue;
        const light = littleLight(g, p, t);
        if (light.on > 0) kit.glow(ctx, light.x, light.y, 78, light.color, light.on * 0.8);      // behind them
        ctx.globalAlpha = p.on;
        show(ctx, p, p.candle && !g.open ? t * 0.2 : t);     // hold a candle, stand still
        ctx.globalAlpha = 1;
        if (light.on > 0) drawLittleLight(ctx, p, light, t);
      }
    }
  };

  // No people on top of coins, signs, baddies, tents or holes.
  function quietSpot(world, x) {
    const y = groundAt(world, x);
    if (y === null || groundAt(world, x + 60) === null) return false;
    const close = (thing, reach) => Math.abs(thing.x + (thing.w || 0) / 2 - x) < reach + (thing.w || 0) / 2 && Math.abs(thing.y - y) < 130;
    return !world.signs.some(s => close(s, 100)) && !world.coins.some(c => close(c, 26)) && !world.powers.some(p => close(p, 46))
        && !world.boxes.some(b => close(b, 30)) && !world.springs.some(s => close(s, 50)) && !world.gadgets.some(o => o.kind !== "leafPile" && close(o, 74))
        && !world.enemies.some(e => Math.abs(e.homeX - x) < e.range + 80);
  }

  // A light turns on. Then that person walks out of the dark, up to the path.
  function comeCloser(world, g, p, dt) {
    p.on = Math.min(1, p.on + dt * 3);
    p.near = Math.min(1, p.near + dt * 0.8);
    wake(world, p, dt);
    const step = soft(p.near);
    p.x = p.home + 70 * (1 - step);
    p.y = p.floor - 1 - 14 * (1 - step);
    p.size = 0.66 + 0.26 * step;
    p.flip = true;
    p.pose = p.candle ? "talk" : "film";
    if (g.open > 0.25) { p.pose = "cheer"; p.howMuchAir = 0; }
  }

  function openTheDark(world, g, h, dt) {
    g.open = dt;
    Sound.play("whoosh");
    Sound.play("cheer");
    burst(world, h.x, h.y - 60, 16, ["#ffd23f", "#fff1c4", "#ffb347"]);
  }

  // Where somebody's light is, how bright it is, and its color.
  function littleLight(g, p, t) {
    const size = p.size * p.who.size, side = p.flip ? -1 : 1, on = p.on * (1 - soft(g.open / 0.6));
    if (!p.candle) return { on, x: p.x + side * 13 * size, y: p.y - 72 * size, color: "214, 232, 255" };
    const sway = Math.sin((t * 0.2 + p.off) * 5) * 5;        // the same sway as the talk pose
    return { on, x: p.x + side * 19 * size, y: p.y - (62 - sway) * size, color: WARM };
  }

  function drawLittleLight(ctx, p, light, t) {
    const { on, x, y, color } = light;
    kit.glow(ctx, x, y, 24, color, on);
    if (!p.candle) return kit.box(ctx, x - 2, y - 2, 4, 4, "#ffffff");
    kit.box(ctx, x - 3, y + 3, 6, 13, "#fff1d6");
    drawFlame(ctx, x, y + 3, 1.1, t + p.off);
  }

  // The dark. We work in real screen dots here, so the pieces fit together with no lines between them.
  function drawDark(ctx, g, t) {
    if (g.dark < 0.01) return;
    const spot = ctx.getTransform(), zoom = spot.a, wide = ctx.canvas.width, tall = ctx.canvas.height;
    const x = Math.round(g.hero.x * zoom + spot.e), y = Math.round((g.hero.y - 34) * zoom + spot.f);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = g.dark * DARKEST;
    ctx.fillStyle = DARK;
    if (g.open) drawDoors(ctx, g, x, wide, tall, zoom);
    else {
      const r = Math.round((300 + Math.sin(t * 1.7) * 9) * zoom);      // it breathes
      ctx.drawImage(lightHole(), x - r, y - r, r * 2, r * 2);
      ctx.fillRect(0, 0, wide, y - r);
      ctx.fillRect(0, y + r, wide, tall - y - r);
      ctx.fillRect(0, y - r, x - r, r * 2);
      ctx.fillRect(x + r, y - r, wide - x - r, r * 2);
    }
    ctx.restore();
  }

  // The dark slides away to both sides, with warm light at the edges.
  function drawDoors(ctx, g, x, wide, tall, zoom) {
    const gap = Math.round((130 + 1300 * soft(g.open / 1.1)) * zoom), left = x - gap, right = x + gap;
    if (left > 0) ctx.fillRect(0, 0, left, tall);
    if (right < wide) ctx.fillRect(right, 0, wide - right, tall);
    ctx.fillStyle = "#ffe2a0";
    for (const [thick, bright] of [[26, 0.2], [12, 0.35], [4, 0.95]]) {
      ctx.globalAlpha = bright;
      ctx.fillRect(left - thick * zoom / 2, 0, thick * zoom, tall);
      ctx.fillRect(right - thick * zoom / 2, 0, thick * zoom, tall);
    }
  }

  // A dark square with a soft, warm hole in the middle. Painted once.
  let holePicture = null;
  function lightHole() {
    holePicture = holePicture || kit.hiddenCanvas(256, 256, 1, pen => {
      const hole = pen.createRadialGradient(128, 128, 0, 128, 128, 127);
      hole.addColorStop(0, "rgba(255, 190, 100, 0.2)");
      hole.addColorStop(0.36, "rgba(255, 170, 90, 0.14)");
      hole.addColorStop(0.62, "rgba(92, 44, 52, 0.55)");
      hole.addColorStop(0.84, "rgba(30, 17, 42, 0.92)");
      hole.addColorStop(1, DARK);
      pen.fillStyle = hole;
      pen.fillRect(0, 0, 256, 256);
    });
    return holePicture;
  }

  function drawFlame(ctx, x, y, size, t) {
    const lean = Math.sin(t * 7) * 1.2, tall = (9 + Math.sin(t * 11) * 1.2) * size;
    ctx.beginPath();
    flameShape(ctx, x, y, 3.4 * size, tall, lean);
    ctx.fillStyle = "#ff9d2e";
    ctx.fill();
    ctx.beginPath();
    flameShape(ctx, x, y, 1.8 * size, tall * 0.6, lean * 0.6);
    ctx.fillStyle = "#fff3bd";
    ctx.fill();
  }

  function flameShape(ctx, x, y, half, tall, lean) {
    ctx.moveTo(x - half, y - half);
    ctx.quadraticCurveTo(x - half * 0.8, y - tall * 0.6, x + lean, y - tall);
    ctx.quadraticCurveTo(x + half * 0.8, y - tall * 0.6, x + half, y - half);
    ctx.quadraticCurveTo(x, y + half * 0.8, x - half, y - half);
  }


  // ==========================================================
  //  8. DÍA DE LOS MUERTOS: the candle path
  //  Quiet. Candles light up just ahead of you, and stay lit.
  // ==========================================================

  const FRAMES = ["#d9567a", "#2f8f83", "#7a5bb0", "#e08a2c", "#c8443c"];

  GADGETS.candlePath = {
    layer: "back",

    place(world, g) {
      const [from, to] = longestWalk(world, g.x, 450);
      if (to - from < 300) return false;
      Object.assign(g, { candles: [], flowers: [], frames: [], people: [], from, to });
      const floor = x => groundAt(world, x);
      for (let x = from + 14, i = 0; x < to - 10; x += 28, i++) {
        g.candles.push({ x, y: floor(x), tall: 13 + hash(i, 61) * 14, lit: 0 });
        if (i % 2 === 0) g.flowers.push({ x: x + 14, y: floor(x + 14), n: i });
        if (i % 7 === 3) g.frames.push({ x, y: floor(x), color: pick(FRAMES, i, 5), tall: 46 + (i % 3) * 8, glow: 0 });
        if (i % 7 === 6) g.people.push(person(1000 + i * 3, "flowers", x + 8, floor(x + 8) - 4, { size: 0.86, pose: i % 2 ? "stand" : "breathe" }));
      }
      world.taken = world.taken || [];
      world.taken.push([from, to]);
      return true;
    },

    update(world, g, h, dt) {
      g.x = between(g.from, h.x, g.to);                      // stays with you, so it is always painted
      for (const candle of g.candles) {
        if (!candle.lit && h.x > candle.x - 170 && h.x < candle.x + 60) lightOne(g, candle);
        if (candle.lit) candle.lit = Math.min(1, candle.lit + dt * 3);
      }
      for (const frame of g.frames) {
        if (near(h, frame.x, 150)) frame.seen = true;
        const wish = near(h, frame.x, 150) ? 1 : frame.seen ? 0.35 : 0;        // it stays a little warm after you pass
        frame.glow += (wish - frame.glow) * Math.min(1, dt * 3);
      }
      for (const p of g.people) if (p.awake || near(h, p.x, 170)) wake(world, p, dt * 0.6);
    },

    draw(ctx, g, t) {
      for (const frame of g.frames) if (onScreen(frame.x, 60)) drawBlankFrame(ctx, frame);
      for (const p of g.people) show(ctx, p, t * 0.6);
      for (const flower of g.flowers) if (onScreen(flower.x, 30)) ctx.drawImage(marigolds(), flower.x - 15, flower.y - 17, 30, 20);
      drawCandles(ctx, g.candles.filter(candle => onScreen(candle.x, 40)), t);
    }
  };

  // Walks left and right from the middle until there is a hole, a sign or something else in the way.
  function longestWalk(world, middle, most) {
    const free = x => groundAt(world, x) !== null && ![...world.signs, ...world.boxes, ...world.springs, world.bell].some(one => Math.abs(one.x - x) < 70);
    let from = middle, to = middle;
    while (free(from - 10) && from > middle - most) from -= 10;
    while (free(to + 10) && to < middle + most) to += 10;
    return [from, to];
  }

  // A tiny sound for every third candle. More would be too loud for this place.
  function lightOne(g, candle) {
    candle.lit = 0.01;
    g.howMany = (g.howMany || 0) + 1;
    if (g.howMany === 1) Sound.play("bowl");
    else if (g.howMany % 3 === 0) Sound.play("tick");
  }

  // All candles in a few big strokes: first the wax, then the light, then the flames.
  function drawCandles(ctx, candles, t) {
    ctx.fillStyle = "#fff1d6";
    for (const c of candles) ctx.fillRect(c.x - 4, c.y - c.tall, 8, c.tall);
    const lit = candles.filter(c => c.lit > 0);
    for (const c of lit) kit.glow(ctx, c.x, c.y - c.tall - 6, 36, "255, 176, 66", c.lit * 0.85);
    for (const [color, half, part] of [["#ff7f1f", 4.4, 1.25], ["#fff3bd", 2.4, 0.75]]) {
      ctx.beginPath();
      for (const c of lit) flameShape(ctx, c.x, c.y - c.tall, half * c.lit, (10 + Math.sin(t * 9 + c.x) * 1.4) * part * c.lit, Math.sin(t * 5 + c.x));
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  // An empty frame. You can think of somebody you love.
  function drawBlankFrame(ctx, frame) {
    const { x, y, tall, glow } = frame, wide = tall * 0.78, top = y - tall - 14;
    if (glow > 0.02) kit.glow(ctx, x, top + tall / 2, 74, "255, 214, 140", glow * 0.8);
    kit.line(ctx, x - 9, y, x - 3, top + 8, 4, "#8a5a3c");
    kit.line(ctx, x + 9, y, x + 3, top + 8, 4, "#8a5a3c");
    kit.box(ctx, x - wide / 2, top, wide, tall, frame.color);
    kit.box(ctx, x - wide / 2 + 3, top + 3, wide - 6, 2, "rgba(255, 255, 255, 0.4)");
    kit.box(ctx, x - wide / 2 + 7, top + 7, wide - 14, tall - 14, kit.mix("#d9c3a0", "#fff6dc", Math.round(glow * 8) / 8));
  }

  // Three marigolds in a bunch. Painted once, then stamped.
  let flowerPicture = null;
  function marigolds() {
    flowerPicture = flowerPicture || kit.hiddenCanvas(30, 20, 2, pen => {
      for (const [x, y, r, color] of [[8, 12, 7, "#e8761c"], [22, 12, 7, "#f08a1f"], [15, 9, 8, "#f7a427"]]) {
        pen.beginPath();
        for (let i = 0; i < 8; i++) kit.circle(pen, x + Math.cos(i * TAU / 8) * r * 0.62, y + Math.sin(i * TAU / 8) * r * 0.62, r * 0.42);
        kit.circle(pen, x, y, r * 0.7);
        pen.fillStyle = color;
        pen.fill();
        pen.beginPath();
        kit.circle(pen, x - 1, y - 1, r * 0.4);
        pen.fillStyle = "rgba(255, 226, 130, 0.75)";
        pen.fill();
      }
    });
    return flowerPicture;
  }


  // ==========================================================
  //  9. MURAL PARK: the countdown
  //  Five, four, three, two, one. Then the ribbon is cut!
  // ==========================================================

  const NUMBER_COLORS = { 5: "#5ac8e8", 4: "#17b890", 3: "#ffd23f", 2: "#ff9d2e", 1: "#ff5d6c" };
  const STEP_UP = 64;         // how high the wooden step in this room is

  GADGETS.countdown = {
    layer: "back",

    place(world, g) {
      const end = world.bell.x, floor = world.bell.y;
      Object.assign(g, { x: end - 480, y: floor, lift: 0, numbers: [], confetti: [] });
      for (let n = 5; n >= 1; n--) g.numbers.push({ n, x: end - 180 - (n - 1) * 290, age: 0 });
      g.crowd = count(10).map(i => person(1100 + i * 17, i % 3 ? "yoga" : "street", end - 1078 + i * 88, floor - (i % 2 ? STEP_UP : 1), { size: 0.9, flip: i > 6 }));
      g.holders = [-238, 102].map((far, i) => person(1300 + i * 9, "street", end + far, floor - 1, { size: 0.95, flip: i === 1 }));
      g.confetti = count(54).map(i => ({ x: end - 620 + hash(i, 1) * 760, up: 250 + hash(i, 2) * 330, speed: 150 + hash(i, 3) * 170, turn: hash(i, 4) * TAU, color: i % 3 }));
      world.taken = world.taken || [];
      world.taken.push([end - 1100, end + 110]);        // no other crowds here
      return true;
    },

    update(world, g, h, dt) {
      if (world.won && !g.cut) cutTheRibbon(world, g, h);
      for (const number of g.numbers) {
        if (number.age) number.age += dt;
        else if (h.x > number.x + 240) number.age = 9;       // you are far past this one already
        else if (h.x > number.x - 40 && !world.won && g.clock - (g.lastNumber ?? -9) > 0.16) sayNumber(g, number);
      }
      for (const p of [...g.crowd, ...g.holders]) if (g.cut || p.awake || near(h, p.x, 380)) wake(world, p, dt);
      if (g.holders[0].awake === 1) g.lift = Math.min(1, g.lift + dt * 3);
      world.counting = !g.cut && g.numbers.some(number => number.age > 0 && number.age < 0.75);        // shh, Xochi
      const loud = g.cut || g.clock - (g.lastNumber ?? -9) < 0.52;
      for (const p of g.crowd) p.pose = loud ? "cheer" : "clap";
      for (const p of g.holders) p.pose = "cheer";
    },

    draw(ctx, g, t) {
      const beat = g.clock - (g.lastNumber || 0);            // everybody jumps on the number, together
      for (const p of g.crowd) show(ctx, p, g.cut || p.pose === "clap" ? t : beat - p.off);
      for (const p of g.holders) show(ctx, p, g.cut ? t : -p.off);
      drawLongRibbon(ctx, g, t);
    },

    drawFront(ctx, g) {
      for (const number of g.numbers) if (number.age && number.age < 0.75) drawNumber(ctx, g, number);
      if (g.cut) drawConfetti(ctx, g, g.clock - g.cut);
    }
  };

  function sayNumber(g, number) {
    number.age = 0.001;
    g.lastNumber = g.clock;
    Sound.play("countdown", (5 - number.n) / 4);
  }

  function cutTheRibbon(world, g, h) {
    g.cut = g.clock;
    g.cutX = between(g.holders[0].x + 60, h.x, g.holders[1].x - 60);
    Sound.play("ribbon");
    Sound.play("cheer", 1);
  }

  // Pop! It jumps out big, then floats up and is gone.
  function drawNumber(ctx, g, number) {
    const { n, x, age } = number;
    const size = age < 0.12 ? 0.3 + age / 0.12 * 0.95 : 1.25 - 0.25 * soft((age - 0.12) / 0.14);
    ctx.save();
    ctx.translate(x + 130, g.y - 258 - 40 * soft((age - 0.45) / 0.3));
    ctx.scale(size, size);
    ctx.globalAlpha = 1 - soft((age - 0.5) / 0.25);
    ctx.font = 'bold 116px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 18;
    ctx.strokeStyle = kit.INK;
    ctx.strokeText(String(n), 0, 0);
    ctx.fillStyle = NUMBER_COLORS[n];
    ctx.fillText(String(n), 0, 0);
    ctx.restore();
  }

  // Where a holder's hand is. Hands go up when you come close.
  function ribbonHand(g, i) {
    const p = g.holders[i], size = p.size * p.who.size, side = i ? -1 : 1;
    return [p.x + side * 16 * size, p.y - (30 + 62 * soft(g.lift)) * size];
  }

  function drawLongRibbon(ctx, g, t) {
    const [ax, ay] = ribbonHand(g, 0), [bx, by] = ribbonHand(g, 1);
    ctx.lineCap = "round";
    if (g.cut) {
      const age = g.clock - g.cut;
      drawHalf(ctx, g, ax, ay, age);
      return drawHalf(ctx, g, bx, by, age);
    }
    const middle = (ax + bx) / 2, low = Math.max(ay, by) + 16 + Math.sin(t * 2) * 2;
    drawBand(ctx, ax, ay, middle, low + 8, bx, by);
    drawBow(ctx, middle, (ay + by) / 4 + (low + 8) / 2);
  }

  function drawBand(ctx, x1, y1, x2, y2, x3, y3) {
    for (const [color, wide, up] of [["#a81f30", 13, 1.5], ["#e0343f", 10, 0], ["#ff7a80", 2.4, -2.6]]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1 + up);
      ctx.quadraticCurveTo(x2, y2 + up, x3, y3 + up);
      ctx.lineWidth = wide;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }

  function drawBow(ctx, x, y) {
    ctx.beginPath();
    for (const side of [-1, 1]) {
      kit.polygon(ctx, [x, y, x + side * 26, y - 14, x + side * 26, y + 12]);
      kit.polygon(ctx, [x, y, x + side * 20, y + 34, x + side * 8, y + 36]);
    }
    ctx.fillStyle = "#c92a38";
    ctx.fill();
    ctx.beginPath();
    kit.circle(ctx, x, y, 7);
    ctx.fillStyle = "#ff5a62";
    ctx.fill();
  }

  // One half swings down and flutters.
  function drawHalf(ctx, g, x, y, age) {
    const fall = Math.min(1, age * age * 1.9), flap = Math.sin(age * 15) * 16 * Math.max(0, 1 - age * 0.7);
    const endX = g.cutX + (x - g.cutX) * 0.62 * soft(age / 0.9), endY = y + 14 + (g.y - 6 - y - 14) * fall;
    drawBand(ctx, x, y, (x + endX) / 2 + flap, (y + endY) / 2 + 22 - flap, endX - flap * 0.6, endY);
  }

  const GOLD = ["#ffd23f", "#f0a92a", "#fff0b0"];

  function drawConfetti(ctx, g, age) {
    GOLD.forEach((color, n) => {
      ctx.fillStyle = color;
      for (const bit of g.confetti) {
        const up = bit.up - bit.speed * age;
        if (bit.color !== n || up < 0 || !onScreen(bit.x, 20)) continue;
        const wide = 9 * Math.abs(Math.cos(bit.turn + age * 7)) + 1.5;          // turning over and over
        ctx.fillRect(bit.x + Math.sin(age * 3 + bit.turn) * 16 - wide / 2, g.y - up, wide, 7);
      }
    });
  }
})();
