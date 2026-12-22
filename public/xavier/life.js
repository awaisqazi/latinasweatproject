// ============================================================
//  LIFE: the world notices you.
//
//  Pigeons, paletas, a sleepy dog, somebody with a hula hoop.
//  They never hurt, block, push or help. They are just alive!
//  At first they are gray and still. Come close, and they wake up.
//
//  Try this: move the words around, or put a thing in another
//  level. A second word picks a kind, like "toss frisbee".
// ============================================================

// What lives in each level, from the start to the bell.
const LIFE = {
  villita:    ["pigeons", "dog", "paletaCart", "biker", "clothesLine laundry", "cat", "jumpRope", "clothesLine papel", "pigeons", "toss ball", "paletaCart"],
  parks:      ["bubbleKid", "toss frisbee", "flutter dandelions", "hooper", "dog", "jumpRope", "biker", "flutter dandelions", "bubbleKid", "toss frisbee", "hooper"],
  studio:     ["littleTable bottles", "bigBall", "speaker", "balancer papers", "soundBowls", "clothesLine towels", "bigBall", "littleTable bottles", "balancer papers", "speaker", "soundBowls"],
  graduation: ["balloons", "candleSteps roses", "proudGrad", "photographer", "toss bouquet", "flutter petals", "balloons", "proudGrad", "candleSteps roses", "photographer", "toss bouquet"],
  sweatfest:  ["littleTable cups", "rocker", "toss ball", "soundBowls", "hooper", "dj", "bubbleKid", "rocker", "littleTable cups", "soundBowls", "dj"],
  gala:       ["photographer", "band trio", "balancer tray", "littleTable glasses", "balloons", "photographer", "band trio", "littleTable glasses", "balancer tray", "photographer"],
  popups:     ["pigeons", "handCart", "flutter leaves", "balancer boxes", "clothesLine diamonds", "littleTable mugs", "dog", "clothesLine diamonds", "littleTable mugs", "cat", "balancer boxes"],
  ddlm:       ["flutter marigolds", "facePainter", "band duo", "butterflies", "clothesLine papel", "littleTable mugs", "flutter marigolds", "band duo", "facePainter", "butterflies", "candleSteps marigolds"],
  muralpark:  ["balancer boxes", "handCart", "lightLadder", "sockKids", "letters", "balancer plant", "balloons", "sockKids", "lightLadder"]
};

(function () {
  const kit = Art.kit;
  const { TAU, hash, pick, mix } = kit;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

  // Each place has its own air. A little of the air color goes into everything
  // here, so LIFE always stays behind the things you can touch.
  // white: how white things look there, so a white towel still shows in a white room.
  // clothes: what people wear.  bits: what floats by.  fall: how fast, and minus goes up.
  const PLACES = {
    villita:    { air: "#fbd9b4", clothes: "street",  bits: "paper", colors: ["#fff3dc", "#f7a072", "#6bb8a0", "#f6cf6b"], count: 14, fall: 16, drift: -14 },
    parks:      { air: "#dcebd0", clothes: "street",  bits: "fluff", colors: ["#ffffff"], count: 18, fall: 7, drift: 22 },
    studio:     { air: "#e4e7ee", white: "#dcd6e0", clothes: "yoga",    bits: "dust",  colors: ["#ffffff", "#ffe08a"], count: 20, fall: 5, drift: 6 },
    graduation: { air: "#f0bcd2", clothes: "fancy",   bits: "petal", colors: ["#f07fa8", "#fbd0de", "#ffffff"], count: 14, fall: 26, drift: 12, dots: 9 },
    sweatfest:  { air: "#ecd6c2", clothes: "yoga",    bits: "paper", colors: ["#ff8fb8", "#ffd76a", "#7fd6c4", "#ffffff"], count: 18, fall: 24, drift: -12 },
    gala:       { air: "#3d4778", clothes: "fancy",   bits: "dust",  colors: ["#ffd98a", "#fff0c4"], count: 22, fall: -13, drift: 5 },
    popups:     { air: "#e2b09a", clothes: "street",  bits: "leaf",  colors: ["#d9622b", "#f0a03a", "#a8482f", "#f6cf6b"], count: 16, fall: 34, drift: -30,
                  indoors: { from: 2790, bits: "dust", colors: ["#fff6dc", "#ffd98a"], fall: 6, drift: 5 } },
    ddlm:       { air: "#f3e6cd", white: "#e6d9dc", clothes: "flowers", bits: "petal", colors: ["#f08a1d", "#ffb636", "#d8641a"], count: 18, fall: 28, drift: -16 },
    muralpark:  { air: "#ecd3b2", clothes: "street",  bits: "paper", colors: ["#ffffff", "#f7a9b8", "#8fd0e6", "#ffd76a"], count: 18, fall: 22, drift: 14 }
  };


  // ==========================================================
  //  1. PUTTING THEM IN A LEVEL
  // ==========================================================

  const APART = 440;          // the smallest step from one thing to the next

  window.addLife = function (world, level) {
    const list = LIFE[level.id], place = PLACES[level.id];
    if (!list || !place) return;
    const from = 560, to = lastSpot(world) - 60, every = (to - from) / list.length, waiting = [], used = [];
    world.lifePeople = 0;

    const put = (words, i, reach) => {
      const [kind, second] = words.split(" "), plug = GADGETS[kind];
      if (!plug || !plug.isLife) return console.warn("LIFE does not know a", kind);
      const what = plug.choices.includes(second) ? second : plug.choices[0];      // a word we don't know? Take the first one
      const spot = findRoom(world, from + every * (i + 0.5), plug, reach, from, to, used);
      if (!spot) return waiting.push([words, i]);
      used.push(spot.x);
      const people = plug.people(what).map((p, n) => ({
        y: 0, size: 1, ...p, who: makePerson((level.seed || level.order * 100) + i * 7 + n, place.clothes, p.size < 0.9, p.cut), awake: 0, clock: hash(i, n) * 6
      }));
      world.lifePeople += people.length;
      world.gadgets.push({ kind, what, x: spot.x, y: spot.y, homeX: spot.x, homeY: spot.y, clock: hash(i, 3) * 5, number: i, people,
                           awake: 0, lean: 0, speed: 0, moved: 0, hi: 99 });
    };

    // The widest things choose first, because they need the most floor.
    const room = words => (GADGETS[words.split(" ")[0]] || {}).half || 0;
    const order = list.map((words, i) => [words, i]).sort((a, b) => room(b[0]) - room(a[0]) || a[1] - b[1]);
    for (const [words, i] of order) put(words, i, every * 0.8);
    // Whoever found no room may look all over the level. Still nothing? Then they stay home.
    for (const [words, i] of waiting.splice(0)) put(words, i, to);
  };

  // Somebody from people.js. Kids never have gray hair. cut asks for some clothes, like "suit".
  function makePerson(number, clothes, kid, cut) {
    let who = People.make(number, clothes);
    for (let tries = 1; cut && clothes === "fancy" && who.cut !== cut && tries < 20; tries++) who = People.make(number + tries * 31, clothes);
    if (kid && who.hair === "#b9b4b8") who.hair = "#5a3320";
    return who;
  }

  // Nothing right by the bell. At Mural Park, nothing inside the painted room.
  function lastSpot(world) {
    const wall = world.gadgets.find(g => g.kind === "studioWall");
    return Math.min(world.bell.x - 420, wall ? wall.x - 200 : Infinity);
  }

  // Looks at the best place first, then a bit left and a bit right of it.
  function findRoom(world, best, { half, tall }, reach, from, to, used) {
    for (let step = 0; step <= reach; step += 20) {
      for (const x of [best + step, best - step]) {
        if (x - half < from - 60 || x + half > to + 60) continue;
        if (used.some(other => Math.abs(other - x) < APART) || blocked(world, x, half, tall)) continue;
        const y = claim(world, x, half);
        if (y !== null) return { x, y };
      }
    }
    return null;
  }

  // Lanterns, low shelves and wide gadgets need some space, too.
  function blocked(world, x, half, tall) {
    const floor = groundAt(world, x);
    const over = (left, right) => x + half > left && x - half < right;
    if (world.lanterns.some(l => over(l.x - 55, l.x + 55))) return true;
    if (world.platforms.some(p => over(p.x - 10, p.x + p.w + 10) && floor - p.y < tall + 30 && floor - p.y > -40)) return true;
    return world.gadgets.some(g => {
      if (g.kind === "popTent") return over(g.x - 130, g.x + 130);
      if (g.kind === "matCart" || g.kind === "gong") return over(g.x - 80, g.x + 80);
      if (g.kind === "runway") return over(g.x - 20, g.x + (g.wide || 480) + 20);
      if (g.kind === "candleRow") return over(g.x - 40, g.x + (g.count || 6) * 60);
      return false;
    });
  }


  // ==========================================================
  //  2. WHAT THEY ALL SHARE
  // ==========================================================

  // Makes a new kind of life. half = how much room it needs on each side.
  // plug: { choices, people, sound, tall, update, draw }.  choices are the second words you can use.
  // In draw, 0, 0 is the floor in the middle of it.
  function life(name, half, plug) {
    GADGETS[name] = {
      layer: plug.layer || "back", isLife: true, half, tall: plug.tall || 110, choices: plug.choices || [],
      people: what => typeof plug.people === "function" ? plug.people(what) : plug.people || [],
      update(world, g, h, dt) {
        if (Math.abs(h.x - g.x - g.moved) > 1500) return;                // too far away to matter
        notice(world, g, h, dt, plug.sound);
        if (plug.update) plug.update(world, g, h, dt);
      },
      draw(ctx, g, t, theme) {
        if (!onScreen(g.x + g.moved, half + 130)) return;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.lineJoin = ctx.lineCap = "round";
        plug.draw(ctx, g, colorsFor(theme, g.awake), g.clock, theme);
        ctx.restore();
      }
    };
  }

  // Did the hero come by? Then wake up, and feel the wind.
  //   g.awake  0 = gray, 1 = bright        g.lean  swings when the hero rushes by
  //   g.hi     seconds since you passed    g.near  is the hero close right now?
  function notice(world, g, h, dt, sound) {
    const away = Math.abs(h.x - g.x - g.moved), high = Math.abs(h.y - g.y);
    g.near = away < wakeReach(g.x + g.moved, h) && high < 280;
    if (g.near && !g.met) { g.met = true; g.metAt = g.clock; }
    if (g.met) g.awake = Math.min(1, g.awake + dt * 2);
    g.hi += dt;
    if (away < 90 && high < 220 && !g.said) {
      g.said = true;
      g.hi = 0;
      if (sound && Sound.play) Sound.play(sound);
    }
    if (away > 700) g.said = false;                                      // ready to say hi again
    swing(g, windAt(g, h, g.moved), dt);
    for (const p of g.people) wakePerson(world, g, p, h, dt);
  }

  function wakePerson(world, g, p, h, dt) {
    if (!p.met && Math.abs(h.x - g.x - g.moved - p.x) < wakeReach(g.x + g.moved + p.x, h) && Math.abs(h.y - g.y) < 280) {
      p.met = true;
      world.joined = (world.joined || 0) + 1;                            // one more person joined in!
    }
    if (!p.met) return;
    p.awake = Math.min(1, p.awake + dt * 2);
    p.clock += dt;
  }

  // How hard does the hero rush by this spot? 1 is full speed to the right.
  function windAt(g, h, x = 0) {
    const far = Math.abs(h.x - g.x - x);
    if (far > 110 || Math.abs(h.y - g.y) > 190) return 0;
    return clamp((h.vx || 0) / 430, -1.4, 1.4) * (1 - far / 110);
  }

  // Push it, and it swings back and forth until it is calm again.
  function swing(s, push, dt) {
    s.speed += (push * 80 - s.lean * 55 - s.speed * 3) * dt;
    s.lean += s.speed * dt;
  }

  // One little swing for every towel, bottle or mug.
  function swingEach(g, h, spots, dt) {
    if (!g.swings) g.swings = spots.map(() => ({ lean: 0, speed: 0 }));
    spots.forEach((x, i) => swing(g.swings[i], windAt(g, h, x), dt));
  }
  const leanOf = (g, i) => g.swings ? g.swings[i].lean : 0;

  // ---------- colors ----------

  const COLORS = {
    red: "#e4572e", pink: "#ee6f9e", yellow: "#ffd23f", orange: "#f59a1b", rust: "#d8641a", green: "#3f9c5f", leaf: "#7cc46a", teal: "#25ab9b",
    blue: "#4c86c6", sky: "#a9dcec", purple: "#7a5bb0", wood: "#c98a4b", woodDark: "#8d5c38", white: "#fffaf0", cream: "#f6e2bd", gray: "#a9a4b4",
    dark: "#3b2b45", gold: "#e5ae3f", fur: "#cf9150", furDark: "#a46a37", furLight: "#edc48e", bird: "#94a0b8", birdDark: "#6d7891", neck: "#5fa394"
  };
  const shelf = {};

  // The colors of this place, from sleepy gray (0) to bright (1). Mixed once, then kept.
  function colorsFor(theme, awake) {
    const step = Math.round(awake * 6), key = theme + step;
    if (shelf[key]) return shelf[key];
    const place = PLACES[theme], sleepy = (6 - step) / 6 * 0.72, c = {};
    for (const name in COLORS) {
      const color = name === "white" && place.white || COLORS[name];
      c[name] = mix(mix(color, "#837f94", sleepy), place.air, 0.16);
    }
    return shelf[key] = c;
  }

  // ---------- small brushes ----------

  function fill(ctx, color) { ctx.fillStyle = color; ctx.fill(); }
  function dot(ctx, x, y, r, color) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); fill(ctx, color); }
  function oval(ctx, x, y, rx, ry, color, turn = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); fill(ctx, color); }
  function slab(ctx, x, y, w, h, r, color) { ctx.beginPath(); kit.roundBox(ctx, x, y, w, h, r); fill(ctx, color); }
  function shape(ctx, color, points) { ctx.beginPath(); kit.polygon(ctx, points); fill(ctx, color); }
  function pen(ctx, color, wide) { ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.stroke(); }
  function line(ctx, x1, y1, x2, y2, wide, color) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); pen(ctx, color, wide); }
  function bend(ctx, x1, y1, cx, cy, x2, y2, wide, color) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); pen(ctx, color, wide); }
  function ring(ctx, x, y, rx, ry, wide, color, from = 0, to = TAU) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, from, to); pen(ctx, color, wide); }

  // Paint with a turned or moved brush, then put it back.
  function moved(ctx, x, y, turn, paint) {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    paint();
    ctx.restore();
  }

  // ---------- people ----------

  function person(ctx, g, i, theme, pose, x, y) {
    const p = g.people[i], place = PLACES[theme];
    People.draw(ctx, p.who, pose || p.pose, x ?? p.x, y ?? p.y, p.clock, { awake: p.awake, size: p.size, flip: p.flip, air: place.air, howMuchAir: 0.1 });
  }

  // Paint something a person is holding. Inside, 0, 0 is between their feet and they look to the right.
  function held(ctx, g, i, paint, x, y) {
    const p = g.people[i], size = p.size * p.who.size;
    ctx.save();
    ctx.translate(x ?? p.x, y ?? p.y);
    ctx.scale(p.flip ? -size : size, size);
    paint(p.clock, p.awake > 0.5);
    ctx.restore();
  }

  // Where the hands are in these poses. The same sums as in people.js.
  const talkHand = t => -48 + Math.sin(t * 5) * 5;
  const cheerHop = t => Math.abs(Math.sin(t * 6)) * 8;

  // ---------- music ----------

  // 1 right on the beat, then it fades to 0.
  function thump(t) {
    const beat = Sound.beat && Sound.beat();
    const part = beat && beat.every ? beat.since / beat.every : (t * 2) % 1;
    return Math.pow(1 - clamp(part, 0, 1), 2);
  }

  // Little notes that float up and fade away.
  function notes(ctx, g, c, t, x, y, wide = 40) {
    if (g.awake < 0.95) return;
    const colors = [c.pink, c.yellow, c.teal, c.white];
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.38 + i / 4) % 1, nx = x + (hash(i, 5) - 0.5) * wide + Math.sin(k * 7 + i) * 8 + g.lean * 20 * k, ny = y - k * 62;
      ctx.globalAlpha = Math.min(1, k * 5, (1 - k) * 2.5);
      oval(ctx, nx, ny, 4.6, 3.6, colors[i], -0.4);
      ctx.beginPath();
      ctx.moveTo(nx + 3.8, ny - 1);
      ctx.lineTo(nx + 3.8, ny - 15);
      ctx.quadraticCurveTo(nx + 10, ny - 13, nx + 9, ny - 7);
      pen(ctx, colors[i], 2);
    }
    ctx.globalAlpha = 1;
  }

  function heart(ctx, x, y, size, color) {
    ctx.beginPath();
    ctx.moveTo(x, y + size);
    ctx.bezierCurveTo(x - size * 1.7, y - size * 0.2, x - size * 0.8, y - size * 1.3, x, y - size * 0.4);
    ctx.bezierCurveTo(x + size * 0.8, y - size * 1.3, x + size * 1.7, y - size * 0.2, x, y + size);
    fill(ctx, color);
  }


  // ==========================================================
  //  3. ANIMALS
  // ==========================================================

  // Pigeons peck. Run at them and they flap away. Later they come back.
  life("pigeons", 66, {
    update(world, g, h, dt) {
      if (!g.birds) g.birds = [-52, -26, -4, 24, 50].map((home, i) => ({ home, x: home, y: 0, dir: i % 2 ? 1 : -1, up: 0, wait: 0 }));
      for (const [i, b] of g.birds.entries()) {
        const away = h.x - g.x - b.x;
        const scared = Math.abs(away) < 86 && Math.abs(h.y - g.y) < 120 && Math.abs(h.vx) > 110;
        if (b.up === 0 && scared) {
          b.up = 1;
          b.wait = 4 + i * 0.4;
          b.dir = h.vx > 0 ? 1 : -1;
          if (!g.flapped) Sound.play("paper");
          g.flapped = true;
        }
        if (b.up === 1) {                                  // up and away
          b.x += b.dir * (190 + i * 24) * dt;
          b.y = Math.max(-560, b.y - (210 + hash(i, 4) * 90) * dt);
          b.wait -= dt;
          if (b.wait <= 0 && Math.abs(h.x - g.x) > 330) { b.up = 2; b.x = b.home - b.dir * 260; b.y = -330; }
        }
        if (b.up === 2) {                                  // home again
          b.x += (b.home - b.x) * dt * 1.7;
          b.y += (0 - b.y) * dt * 1.5;
          if (b.y > -2) { b.up = 0; b.x = b.home; b.y = 0; g.flapped = false; }
        }
      }
    },
    draw(ctx, g, c, t) {
      (g.birds || []).forEach((b, i) => {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(b.dir * 1.25, 1.25);
        if (b.up) flyingBird(ctx, c, t * 17 + i * 2); else peckingBird(ctx, c, g.awake > 0.5 ? t + i * 1.7 : 0, i);
        ctx.restore();
      });
    }
  });

  function peckingBird(ctx, c, t, i) {
    const peck = Math.max(0, Math.sin(t * 2.4 + i)) > 0.55 ? Math.abs(Math.sin(t * 12)) : 0;
    line(ctx, -1, -5, -2, 0, 1.4, c.red);
    line(ctx, 3, -5, 3, 0, 1.4, c.red);
    shape(ctx, c.birdDark, [-6, -12, -18, -7, -7, -6]);
    oval(ctx, 0, -10, 9.5, 6.2, c.bird, -0.2);
    oval(ctx, -3, -10, 6.5, 3.6, c.birdDark, 0.1);
    bend(ctx, 6, -12, 8 + peck * 3, -15 + peck * 6, 8 + peck * 5, -18 + peck * 13, 5, c.neck);
    dot(ctx, 8 + peck * 5, -19 + peck * 13, 3.7, c.bird);
    shape(ctx, c.orange, [11 + peck * 5, -20 + peck * 13, 15.5 + peck * 4, -18 + peck * 14, 11 + peck * 5, -17 + peck * 13]);
    dot(ctx, 9 + peck * 5, -19.6 + peck * 13, 0.9, c.dark);
  }

  function flyingBird(ctx, c, flap) {
    const up = Math.sin(flap) * 13;
    shape(ctx, c.birdDark, [-1, -12, -8, -12 - up, 4, -10]);
    oval(ctx, 0, -10, 10, 4.6, c.bird, -0.25);
    shape(ctx, c.birdDark, [-8, -9, -17, -5, -8, -6]);
    dot(ctx, 9.5, -14, 3.6, c.neck);
    shape(ctx, c.orange, [12, -15, 16, -13.5, 12, -12.5]);
    shape(ctx, c.white, [5, -11, -7, -12 - up, -5, -9]);
  }

  // A sleepy dog. It wakes up, wags, and trots along with you for a while.
  life("dog", 34, {
    update(world, g, h, dt) {
      if (!g.dog) g.dog = { x: g.x, y: g.y, dir: -1, mode: "nap", time: 0, turn: 0 };
      const d = g.dog, away = h.x - d.x, far = Math.abs(away);
      d.time += dt;
      const go = mode => { d.mode = mode; d.time = 0; };
      if (d.mode === "nap" && g.awake > 0.95) go("sit");
      if (d.mode === "sit") {
        if (far > 8 && far < 900) d.dir = away > 0 ? 1 : -1;
        if (!d.tired && d.time > 0.3 && far > 80 && far < 420) go("trot");
        if (d.tired && far > 800) go("home");
      }
      if (d.mode === "trot") {
        d.dir = away > 0 ? 1 : -1;
        const pace = clamp((far - 56) * 3.4, 0, 330);
        if (!dogStep(world, g, d, pace * dt) || d.trotted > 1100) { d.tired = true; go("sit"); }
        else if (pace < 30) go("sit");
      }
      if (d.mode === "home") {
        d.dir = g.x > d.x ? 1 : -1;
        if (Math.abs(g.x - d.x) < 6 || !dogStep(world, g, d, 170 * dt)) { d.tired = false; d.trotted = 0; go("sit"); }
      }
      g.moved = d.x - g.x;
    },
    draw(ctx, g, c, t) {
      const d = g.dog;
      if (!d) return;
      ctx.translate(g.moved, d.y - g.y);
      ctx.rotate(d.turn);
      ctx.scale(d.dir, 1);
      if (d.mode === "nap") sleepingDog(ctx, c, t); else if (d.mode === "sit") sittingDog(ctx, c, t, g.near); else trottingDog(ctx, c, t);
    }
  });

  // One small step. Says no at a hole, a wall, or too far from home.
  function dogStep(world, g, d, step) {
    const x = d.x + d.dir * step, nose = x + d.dir * 30, floor = groundAt(world, nose), here = groundAt(world, x);
    if (floor === null || here === null || Math.abs(floor - d.y) > 34) return false;
    if (nose < 200 || nose > world.bell.x - 330 || Math.abs(x - g.x) > 900) return false;
    if (world.boxes.some(b => !b.gone && nose > b.x - 6 && nose < b.x + b.w + 6 && b.y < d.y && b.y + b.h > d.y - 40)) return false;
    d.trotted = (d.trotted || 0) + step;
    d.x = x;
    d.y = here;
    d.turn = Math.atan(slopeAt(world, x));
    return true;
  }

  function sleepingDog(ctx, c, t) {
    const breath = Math.sin(t * 2) * 0.8;
    bend(ctx, -20, -7, -30, -3, -20, -2, 5, c.furDark);
    oval(ctx, -2, -10 - breath * 0.5, 22, 10 + breath, c.fur);
    oval(ctx, 19, -8, 10, 8, c.fur);
    oval(ctx, 27, -5, 6, 4.4, c.furLight);
    oval(ctx, 14, -9, 4.4, 8, c.furDark, 0.5);
    dot(ctx, 32, -6.5, 2.2, c.dark);
    ring(ctx, 22, -10, 2.4, 1.6, 1.6, c.dark, 0.2, Math.PI - 0.2);
    slab(ctx, 6, -4.5, 17, 4.5, 2, c.furLight);
  }

  function dogHead(ctx, c, x, y, happy) {
    dot(ctx, x, y, 10.5, c.fur);
    oval(ctx, x + 9, y + 3.5, 7.5, 5, c.furLight);
    if (happy) oval(ctx, x + 9, y + 10, 2.8, 4.5, c.pink);
    dot(ctx, x + 15.5, y + 1.5, 2.4, c.dark);
    dot(ctx, x + 4.5, y - 2.5, 1.8, c.dark);
    oval(ctx, x - 5, y + 1, 4.6, 9, c.furDark, 0.25);
  }

  function sittingDog(ctx, c, t, happy) {
    const wag = Math.sin(t * (happy ? 17 : 4)) * (happy ? 9 : 3);
    bend(ctx, -14, -7, -26, -8, -27 + wag * 0.4, -20 + wag * 0.5, 5.5, c.furDark);
    oval(ctx, -7, -11, 13, 11, c.fur);
    oval(ctx, 3, -20, 10, 15, c.fur, 0.2);
    slab(ctx, 4, -16, 6.5, 16, 3, c.furLight);
    oval(ctx, -5, -3, 10, 3.4, c.furDark);
    shape(ctx, c.red, [-4, -31, 13, -30, 7, -19]);
    dogHead(ctx, c, 7, -40, happy);
  }

  function trottingDog(ctx, c, t) {
    const k = Math.sin(t * 17), hop = Math.abs(k) * 3;
    for (const [x, way, color] of [[-13, -1, c.furDark], [12, 1, c.furDark], [-9, 1, c.fur], [16, -1, c.fur]]) line(ctx, x, -15 - hop, x + k * way * 9, -1.5, 5, color);
    bend(ctx, -19, -24 - hop, -30, -28 - hop, -30, -38 + k * 5, 5.5, c.furDark);
    oval(ctx, 0, -21 - hop, 21, 9.5, c.fur);
    shape(ctx, c.red, [10, -31 - hop, 24, -26 - hop, 13, -17 - hop]);
    dogHead(ctx, c, 22, -36 - hop, true);
  }

  // A cat on a stool. It opens one eye. Stay a moment, and it purrs.
  life("cat", 30, {
    update(world, g, h, dt) { g.stay = g.near && Math.abs(h.vx) < 40 ? (g.stay || 0) + dt : 0; },
    draw(ctx, g, c, t) {
      const [fur, dark] = g.number % 2 ? [c.dark, mix("#1d1524", "#837f94", 0.2)] : [c.orange, c.rust];
      const breath = Math.sin(t * 1.8) * 0.9, flick = Math.sin(t * (g.hi < 2 ? 9 : 1.6)) * (g.hi < 2 ? 7 : 3), peek = g.met && g.hi < 5 || g.stay > 0.4;
      line(ctx, -13, -26, -19, 0, 4, c.woodDark);
      line(ctx, 13, -26, 19, 0, 4, c.woodDark);
      line(ctx, -16, -11, 16, -11, 3, c.woodDark);
      slab(ctx, -22, -34, 44, 9, 4.5, c.teal);
      bend(ctx, -17, -38, -30, -34, -25 + flick, -14, 6, dark);
      oval(ctx, -1, -44 - breath * 0.5, 20, 11 + breath, fur);
      for (const x of [-10, -3, 4]) bend(ctx, x, -54, x + 3, -50, x + 1, -46, 2.2, dark);
      const x = 14, y = -52 + (peek ? -2 : 0);
      shape(ctx, dark, [x - 9, y - 4, x - 8, y - 16, x - 1, y - 8]);
      shape(ctx, dark, [x + 1, y - 8, x + 8, y - 16, x + 9, y - 4]);
      oval(ctx, x, y, 10.5, 9, fur);
      ring(ctx, x - 4, y, 2.4, 1.6, 1.6, c.white, 0.2, Math.PI - 0.2);
      if (peek) { oval(ctx, x + 4.5, y - 0.5, 3.2, 3.6, c.leaf); oval(ctx, x + 4.5, y - 0.5, 1, 3.2, c.dark); }
      else ring(ctx, x + 4.5, y, 2.4, 1.6, 1.6, c.white, 0.2, Math.PI - 0.2);
      shape(ctx, c.pink, [x - 0.8, y + 3, x + 2.6, y + 3, x + 0.9, y + 5]);
      if (g.stay > 0.9) for (let i = 0; i < 2; i++) {                    // purr, purr
        const k = (t * 0.6 + i / 2) % 1;
        ctx.globalAlpha = 1 - k;
        heart(ctx, x + 6 + Math.sin(k * 6 + i) * 6, y - 18 - k * 36, 5, c.pink);
        ctx.globalAlpha = 1;
      }
    }
  });

  // Monarchs rest on the flowers. They rise, dance around you, and go home.
  life("butterflies", 56, {
    update(world, g, h, dt) {
      if (!g.wings) g.wings = [-40, -26, -12, 2, 16, 30, 42].map((x, i) => ({ x, y: -30 - hash(i, 6) * 18, homeX: x, homeY: -30 - hash(i, 6) * 18 }));
      const hx = h.x - g.x, dance = g.near || (g.hi < 7 && Math.abs(hx) < 420);
      g.wings.forEach((b, i) => {
        const turn = g.clock * (1.3 + hash(i, 7) * 0.6) + i * 2.7;
        const toX = dance ? hx + Math.cos(turn) * (50 + i * 12) : b.homeX, toY = dance ? h.y - g.y - 74 + Math.sin(turn * 1.4) * 34 : b.homeY;
        b.fly = dance || Math.abs(b.y - b.homeY) > 5;
        b.x += (toX - b.x) * Math.min(1, dt * (1.4 + hash(i, 8)));
        b.y += (toY - b.y) * Math.min(1, dt * (1.6 + hash(i, 9)));
      });
    },
    draw(ctx, g, c, t) {
      oval(ctx, -20, -12, 27, 14, c.green);
      oval(ctx, 20, -11, 28, 13, c.green);
      oval(ctx, 0, -18, 24, 16, c.leaf);
      for (let i = 0; i < 9; i++) marigold(ctx, -44 + i * 11, -20 - hash(i, 6) * 15 + g.lean * 2, 6.4, i % 2 ? c.orange : c.rust, c.yellow);
      (g.wings || []).forEach((b, i) => {
        const open = b.fly ? Math.abs(Math.sin(t * 13 + i)) : 0.25 + Math.abs(Math.sin(t * 1.1 + i)) * 0.5;
        monarch(ctx, c, b.x, b.y, open, b.fly ? Math.sin(t * 2 + i) * 0.5 : -0.3);
      });
    }
  });

  function marigold(ctx, x, y, r, color, middle) {
    ctx.beginPath();
    kit.star(ctx, x, y, 7, r, r * 0.72, x);
    fill(ctx, color);
    dot(ctx, x, y, r * 0.42, middle);
  }

  function monarch(ctx, c, x, y, open, turn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    for (const [grow, color] of [[1, c.dark], [0.66, c.orange]]) {         // dark wings, then orange ones inside
      ctx.beginPath();
      for (const side of [-1, 1]) {
        const w = side * (2 + open * 7);
        kit.oval(ctx, w, -4, (1.5 + open * 6.5) * grow, 7.5 * grow);
        kit.oval(ctx, w * 0.8, 4, (1 + open * 4.4) * grow, 4.8 * grow);
      }
      fill(ctx, color);
    }
    line(ctx, 0, -6, 0, 6, 2.2, c.dark);
    ctx.restore();
  }


  // ==========================================================
  //  4. THINGS THAT FEEL THE WIND YOU MAKE
  // ==========================================================

  // A line between two poles. Everything on it swings when you run by.
  const PEGS = [-62, -31, 0, 31, 62];
  life("clothesLine", 86, {
    choices: ["laundry", "papel", "towels", "diamonds"],
    tall: 145,
    update(world, g, h, dt) { swingEach(g, h, PEGS, dt); },
    draw(ctx, g, c, t) {
      for (const x of [-84, 84]) { line(ctx, x, 0, x, -138, 4, c.wood); dot(ctx, x, -139, 4, c.woodDark); }
      bend(ctx, -84, -134, 0, -108, 84, -134, 1.8, c.woodDark);
      PEGS.forEach((x, i) => {
        const y = -121 - 13 * (x / 84) ** 2, lean = leanOf(g, i) * 0.75 + Math.sin(t * 1.5 + i * 0.8) * 0.06 * g.awake;
        ctx.save();
        ctx.translate(x, y);
        ctx.transform(1, 0, -lean, 1 - Math.abs(lean) * 0.18, 0, 0);
        HANGING[g.what](ctx, c, i);
        ctx.restore();
      });
    }
  });

  const HANGING = {
    laundry(ctx, c, i) {
      if (i === 0) { shape(ctx, c.blue, [-11, 0, 11, 0, 17, 9, 11, 13, 9, 10, 9, 31, -9, 31, -9, 10, -11, 13, -17, 9]); dot(ctx, 0, 18, 4, c.white); }
      if (i === 1) for (const x of [-6, 6]) { slab(ctx, x - 3.5, 0, 7, 17, 2, c.yellow); slab(ctx, x - 3.5, 13, 12, 7, 3.4, c.yellow); slab(ctx, x - 3.5, 3, 7, 3, 0, c.red); }
      if (i === 2) { shape(ctx, c.pink, [-7, 0, 7, 0, 7, 13, 15, 37, -15, 37, -7, 13]); slab(ctx, -7, 11, 14, 4, 1, c.white); }
      if (i === 3) { slab(ctx, -13, 0, 26, 33, 1, c.white); slab(ctx, -13, 22, 26, 5, 0, c.teal); }
      if (i === 4) shape(ctx, c.purple, [-10, 0, 10, 0, 12, 34, 3, 34, 0, 12, -3, 34, -12, 34]);
    },
    papel(ctx, c, i) {
      const color = [c.pink, c.yellow, c.teal, c.orange, c.purple][i];
      shape(ctx, color, [-13, 0, 13, 0, 13, 29, 8.7, 24, 4.3, 30, 0, 24, -4.3, 30, -8.7, 24, -13, 29]);
      marigold(ctx, 0, 11, 6, c.white, color);
      for (const x of [-9, 9]) { dot(ctx, x, 5, 1.8, c.white); dot(ctx, x, 18, 1.8, c.white); }
    },
    towels(ctx, c, i) {
      const color = [c.white, c.teal, c.cream, c.pink, c.sky][i], long = 30 + (i % 2) * 8;
      slab(ctx, -13, 0, 26, long, 2, color);
      slab(ctx, -13, long - 10, 26, 2.6, 0, i % 2 ? c.white : c.teal);
      slab(ctx, -13, long - 6, 26, 2.6, 0, i % 2 ? c.white : c.teal);
    },
    diamonds(ctx, c, i) {
      const long = 20 + (i % 2) * 12;
      line(ctx, 0, 0, 0, long + 26, 1.2, c.woodDark);
      for (let n = 0; n < 3; n++) {
        const y = long + n * 15 - 12, w = 8.5 - n * 1.6;
        shape(ctx, [c.pink, c.teal, c.yellow, c.red, c.purple][(i + n) % 5], [0, y - 9, w, y, 0, y + 9, -w, y]);
        shape(ctx, c.white, [0, y - 9, w, y, 0, y]);
      }
    }
  };

  // Things lying on the floor or growing there. Run through, and up they go!
  life("flutter", 90, {
    choices: ["leaves", "petals", "marigolds", "dandelions"],
    layer: "front",
    update(world, g, h, dt) {
      if (!g.bits) g.bits = makeBits(g.what);
      const seeds = g.what === "dandelions", hx = h.x - g.x, low = h.y > g.y - 40;
      for (const b of g.bits) {
        if (b.up) flyBit(g, b, seeds, dt);
        else if (low && Math.abs(hx - b.x) < 24 && Math.abs(h.vx) > 70 && !b.rest) {
          b.up = true;
          b.age = 0;
          b.vx = h.vx * (0.25 + b.wild * 0.4);
          b.vy = seeds ? -60 - b.wild * 90 : -130 - b.wild * 230;
          if (!g.rustled) { g.rustled = true; Sound.play("paper"); }
        }
        if (b.rest) b.rest = Math.max(0, b.rest - dt);
      }
      if (Math.abs(hx) > 700) g.rustled = false;
    },
    draw(ctx, g, c, t) {
      const spots = [-78, -56, -34, -12, 10, 32, 54, 76];
      if (g.what === "dandelions") spots.forEach((x, i) => {
        bend(ctx, x, 0, x + 1, -14, x + (g.lean + Math.sin(t + i) * 0.1) * 8, -22 - (i % 3) * 7, 2, c.green);
        dot(ctx, x + g.lean * 8, -22 - (i % 3) * 7, 3, c.gold);
      });
      const colors = { leaves: [c.rust, c.orange, c.red, c.yellow], petals: [c.pink, c.white, c.pink, c.red], marigolds: [c.orange, c.rust, c.yellow, c.orange] }[g.what];
      (g.bits || []).forEach((b, i) => {
        if (!colors) return seed(ctx, c, b, g, t);
        const turn = b.up ? t * (3 + b.wild * 5) + i : b.wild * 6;
        oval(ctx, b.x, b.y - 2.5, g.what === "leaves" ? 6.5 : 5, b.up ? 1.5 + Math.abs(Math.sin(turn * 1.3)) * 2.6 : 2.4, colors[i % 4], b.up ? turn : (b.wild - 0.5) * 0.7);
      });
    }
  });

  function makeBits(what) {
    const bits = [];
    for (let i = 0; i < 24; i++) {
      const wild = hash(i, 11);
      if (what === "dandelions") {
        const stem = i % 8, turn = Math.floor(i / 8) * 1.7 + stem;
        bits.push({ wild, homeX: -78 + stem * 22 + Math.cos(turn) * 6, homeY: -22 - (stem % 3) * 7 + Math.sin(turn) * 6 });
      } else bits.push({ wild, homeX: -88 + i * 7.3 + wild * 8, homeY: 0 });
    }
    for (const b of bits) { b.x = b.homeX; b.y = b.homeY; }
    return bits;
  }

  function flyBit(g, b, seeds, dt) {
    b.age += dt;
    b.vx *= 1 - dt * 1.4;
    b.vy += (seeds ? -b.vy * 1.5 - 14 : 330 - Math.max(0, b.vy) * 4.6) * dt;
    if (!seeds && Math.abs(b.x) > 70) b.vx -= (b.x - Math.sign(b.x) * 70) * 11 * dt;          // swirl back, do not leave
    b.x += (b.vx + Math.sin(b.age * 5 + b.wild * 9) * (seeds ? 18 : 46)) * dt;
    b.y += b.vy * dt;
    if (seeds && b.age > 5) { b.up = false; b.x = b.homeX; b.y = b.homeY; b.rest = 4; }          // a new one has to grow
    if (!seeds && b.y > 0) { b.up = false; b.y = 0; b.x = clamp(b.x, -88, 88); }
  }

  function seed(ctx, c, b, g, t) {
    if (b.rest) return;
    const x = b.x + (b.up ? 0 : g.lean * 8), y = b.y;
    ctx.globalAlpha = b.up ? clamp(5 - b.age, 0, 1) : 1;
    if (b.up) line(ctx, x, y, x - 1, y + 6, 1, c.gray);
    dot(ctx, x, y, b.up ? 2.6 : 5, c.white);
    ctx.globalAlpha = 1;
  }

  // Balloons that bump into each other when you pass.
  const BUNCH = [[-21, -92], [18, -98], [-3, -116], [-30, -122], [26, -128]];
  life("balloons", 38, {
    tall: 150,
    draw(ctx, g, c, t, theme) {
      const colors = theme === "gala" ? [c.gold, c.white, c.yellow, c.white, c.gold] : [c.pink, c.yellow, c.white, c.teal, c.purple];
      const spots = BUNCH.map(([x, y], i) => [
        x + g.lean * (26 + i * 5) + Math.sin(t * 1.3 + i * 2) * 3 * g.awake,
        y + Math.abs(g.lean) * 9 + Math.sin(t * 1.9 + i) * 3 * g.awake
      ]);
      spots.forEach(([x, y]) => bend(ctx, 0, -12, x * 0.2, y * 0.5, x, y + 19, 1.3, c.gray));
      spots.forEach(([x, y], i) => {
        const turn = g.lean * 0.4;
        shape(ctx, colors[i], [x, y + 17, x - 4, y + 23, x + 4, y + 23]);
        oval(ctx, x, y, 16.5, 19.5, colors[i], turn);
        oval(ctx, x - 6, y - 7, 3.4, 5.4, "rgba(255,255,255,0.55)", 0.5);
      });
      slab(ctx, -9, -14, 18, 14, 3, c.gold);
      line(ctx, -9, -7, 9, -7, 2.4, c.white);
    }
  });

  // A big soft ball. Bump it, and it rolls and bobs.
  life("bigBall", 84, {
    sound: "pop",
    update(world, g, h, dt) {
      if (!g.balls) g.balls = [{ x: -26, r: 32, vx: 0, turn: 0, bob: 0, bobSpeed: 0 }, { x: 44, r: 20, vx: 0, turn: 1, bob: 0, bobSpeed: 0 }];
      for (const b of g.balls) {
        const touching = Math.abs(h.x - g.x - b.x) < b.r + 10 && h.y > g.y - b.r * 2 && h.y < g.y + 10;
        if (touching && !b.touched) { b.vx = clamp(h.vx * 0.5, -190, 190); b.bobSpeed = 3.2; }
        b.touched = touching;
        b.vx *= 1 - dt * 0.9;
        b.x += b.vx * dt;
        b.turn += b.vx * dt / b.r;
        if (b.x < -80 + b.r || b.x > 80 - b.r) { b.x = clamp(b.x, -80 + b.r, 80 - b.r); b.vx *= -0.7; b.bobSpeed = 1.6; }
        b.bobSpeed += (-b.bob * 170 - b.bobSpeed * 3) * dt;
        b.bob += b.bobSpeed * dt;
      }
    },
    draw(ctx, g, c) {
      (g.balls || []).forEach((b, i) => {
        ctx.save();
        ctx.translate(b.x, 0);
        ctx.scale(1 + b.bob * 0.5, 1 - b.bob * 0.5);
        ctx.translate(0, -b.r);
        dot(ctx, 0, 0, b.r, i ? c.pink : c.teal);
        ctx.rotate(b.turn);
        for (const k of [-0.8, -0.38, 0.38, 0.8]) {                       // the ridges
          const x = b.r * k, y = b.r * Math.sqrt(1 - k * k) * 0.94;
          bend(ctx, x, -y, x * 0.55, 0, x, y, 1.8, "rgba(255,255,255,0.45)");
        }
        ctx.rotate(-b.turn);
        ring(ctx, 0, 0, b.r - 4, b.r - 4, 5, "rgba(43,18,48,0.10)", 0.1, 1.9);
        oval(ctx, -b.r * 0.4, -b.r * 0.46, b.r * 0.24, b.r * 0.14, "rgba(255,255,255,0.7)", -0.7);
        ctx.restore();
      });
    }
  });

  // A small table. The things on it wobble, one after the other.
  const PLACES_ON_TABLE = [-32, -16, 0, 16, 32];
  life("littleTable", 54, {
    choices: ["cups", "mugs", "bottles", "glasses"],
    people: what => what === "cups" || what === "mugs" ? [{ x: 0, pose: "talk" }] : [],
    sound: "tick",
    update(world, g, h, dt) { swingEach(g, h, PLACES_ON_TABLE, dt); },
    draw(ctx, g, c, t, theme) {
      const top = g.what === "bottles" ? -22 : -42;
      if (g.people.length) person(ctx, g, 0, theme, g.hi < 1.6 ? "cheer" : "talk");
      for (const x of [-38, 38]) line(ctx, x, top, x * 1.05, 0, 4.5, c.woodDark);
      if (g.what !== "bottles") {                                         // a tablecloth
        shape(ctx, { cups: c.teal, mugs: c.red, glasses: c.white }[g.what], [-46, top, 46, top, 48, -16, -48, -16]);
        line(ctx, -46, -21, 46, -21, 2.4, g.what === "glasses" ? c.gold : c.white);
      }
      slab(ctx, -48, top - 3, 96, 6, 3, c.wood);
      if (g.what === "glasses") return glassTower(ctx, g, c, t, top - 3);
      PLACES_ON_TABLE.forEach((x, i) => moved(ctx, x, top - 3, leanOf(g, i) * 0.55, () => ON_TABLE[g.what](ctx, c, i, t, g, leanOf(g, i))));
    }
  });

  const ON_TABLE = {
    bottles(ctx, c, i) {
      const color = [c.teal, c.pink, c.blue, c.yellow, c.purple][i], tall = 25 + (i % 2) * 6;
      slab(ctx, -5.5, -tall, 11, tall, 3.5, color);
      slab(ctx, -3.6, -tall - 6, 7.2, 7, 2, c.dark);
      slab(ctx, -3.4, -tall + 4, 2.4, tall - 9, 1.2, "rgba(255,255,255,0.5)");
    },
    mugs(ctx, c, i, t, g, lean) {
      ring(ctx, 6, -7, 3.6, 3.6, 2.2, c.white);
      slab(ctx, -6, -13, 12, 13, 2.6, [c.white, c.yellow, c.teal, c.white, c.orange][i]);
      if (g.awake < 0.95) return;
      ctx.globalAlpha = 0.5;                               // steam leans with the wind
      const bow = Math.sin(t * 2.2 + i * 1.4) * 4;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.bezierCurveTo(-5 + bow, -23, 5 - bow + lean * 14, -30, lean * 34 + bow * 0.5, -40);
      pen(ctx, c.white, 2.8);
      ctx.globalAlpha = 1;
    },
    cups(ctx, c, i, t, g) {
      shape(ctx, c.white, [-5.5, -13, 5.5, -13, 4, 0, -4, 0]);
      oval(ctx, 0, -13, 5.5, 1.8, c.sky);
      const s = g.hi - i * 0.07;
      if (s > 0 && s < 0.6) for (const way of [-1, 0.2, 1]) dot(ctx, way * s * 34, -15 - s * 105 + s * s * 210, 2.5, c.sky);     // splash!
    }
  };

  // Six glasses in a tower, with tiny bubbles. Clink!
  function glassTower(ctx, g, c, t, top) {
    let n = 0;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++, n++) {
      const x = (i - (2 - row) / 2) * 17, y = top - row * 21;
      moved(ctx, x + leanOf(g, 1 + n % 3) * row * 2.4, y, leanOf(g, 1 + n % 3) * 0.16, () => {
        line(ctx, -4, -1, 4, -1, 1.8, c.white);
        line(ctx, 0, -1, 0, -10, 1.8, c.white);
        shape(ctx, c.gold, [-8, -20, 8, -20, 3, -10, -3, -10]);
        line(ctx, -8, -20.6, 8, -20.6, 1.8, c.white);
      });
    }
    if (g.awake > 0.95) for (let i = 0; i < 12; i++) {
      const k = (t * (0.24 + hash(i, 12) * 0.2) + hash(i, 13)) % 1;
      ctx.globalAlpha = (1 - k) * 0.9;
      ring(ctx, (hash(i, 14) - 0.5) * 48 + Math.sin(k * 8 + i) * 5 + g.lean * 24 * k, top - 24 - k * 92, 1.6 + hash(i, 15) * 2.4, 1.6 + hash(i, 15) * 2.4, 1.4, c.yellow);
    }
    ctx.globalAlpha = 1;
  }

  // Candles light up one by one, and lean when you run by.
  // roses: tall glasses on the floor, with roses.  marigolds: two steps under an arch of marigolds.
  const CANDLES = {
    roses:     [[-52, 0, 24], [-35, 0, 40], [-17, 0, 28], [1, 0, 52], [19, 0, 33], [36, 0, 44], [53, 0, 22]],
    marigolds: [[-48, 20, 18], [-36, 20, 12], [-24, 40, 24], [-13, 40, 15], [24, 40, 20], [36, 20, 13], [48, 20, 19]]
  };
  life("candleSteps", 60, {
    choices: ["roses", "marigolds"],
    sound: "chime",
    draw(ctx, g, c, t) {
      const roses = g.what === "roses", lit = g.met ? Math.min(7, Math.floor((g.clock - g.metAt) / 0.16)) : 0;
      if (lit) kit.glow(ctx, 0, -48, 92, "255, 196, 110", 0.07 * lit);
      if (!roses) ofrenda(ctx, g, c, t);
      CANDLES[g.what].forEach(([x, y, tall], i) => {
        slab(ctx, x - 4.5, -y - tall, 9, tall, 2, i % 2 ? c.white : c.cream);
        if (i < lit) flame(ctx, x, -y - tall, g.lean + Math.sin(t * 9 + i * 2) * 0.1, 1 + Math.sin(t * 13 + i) * 0.12);
        if (roses) { slab(ctx, x - 7.5, -tall - 20, 15, tall + 20, 3, "rgba(255,255,255,0.26)"); line(ctx, x - 4.6, -tall - 14, x - 4.6, -8, 1.6, "rgba(255,255,255,0.6)"); }
      });
      for (let i = 0; i < 9; i++) roses
        ? rose(ctx, c, -58 + i * 14.5, -4 - (i % 2) * 3, i % 3 ? c.pink : c.red)
        : i % 2 || marigold(ctx, -54.5 + i * 13.6, -5, 7, i % 4 ? c.orange : c.rust, c.yellow);
    }
  });

  function rose(ctx, c, x, y, color) {
    dot(ctx, x, y, 5.6, color);
    ring(ctx, x, y, 2.4, 2.4, 1.3, c.white, 0, 4);
  }

  // Two steps with cut paper, a frame with a heart, sweet bread, and an arch of marigolds.
  function ofrenda(ctx, g, c, t) {
    for (let i = 0; i < 15; i++) {
      const turn = Math.PI * (1 + i / 14), sway = Math.sin(t * 1.4 + i * 0.5) * 0.8 + g.lean * 5 * Math.abs(Math.sin(turn));
      dot(ctx, Math.cos(turn) * 62 + sway, -14 + Math.sin(turn) * 96, i % 2 ? 8 : 7, i % 2 ? c.orange : c.rust);
    }
    for (const [w, y, cloth, paper] of [[33, 40, c.pink, c.yellow], [57, 20, c.purple, c.teal]]) {
      slab(ctx, -w, -y, w * 2, y, 2, cloth);
      const points = [-w, -y, w, -y], teeth = Math.round(w / 5.5);
      for (let i = 0; i <= teeth; i++) points.push(w - i * w * 2 / teeth, -y + (i % 2 ? 11 : 6));
      shape(ctx, paper, points);
    }
    slab(ctx, -6, -66, 21, 26, 2, c.gold);
    slab(ctx, -3, -63, 15, 20, 1, c.white);
    heart(ctx, 4.5, -53, 4.6, c.red);
    oval(ctx, 0, -23, 11, 5.4, c.wood);
    for (const x of [-5, 0, 5]) dot(ctx, x, -26, 1.9, c.cream);
  }

  function flame(ctx, x, y, lean, size) {
    const tip = lean * 13;
    for (const [w, h, color] of [[4.4, 15, "#ffb13b"], [2.2, 8, "#fff3c0"]]) {
      ctx.beginPath();
      ctx.moveTo(x - w, y - 4);
      ctx.quadraticCurveTo(x - w * 0.6 + tip * 0.3, y - h * 0.6, x + tip * h / 15, y - 2 - h * size);
      ctx.quadraticCurveTo(x + w * 0.9 + tip * 0.3, y - h * 0.6, x + w, y - 4);
      ctx.arc(x, y - 4, w, 0, Math.PI);
      fill(ctx, color);
    }
  }


  // ==========================================================
  //  5. PEOPLE AT PLAY
  // ==========================================================

  // Somebody blows soap bubbles. Touch one and it pops!
  life("bubbleKid", 36, {
    people: [{ x: 0, pose: "talk", size: 0.8 }],
    update(world, g, h, dt) {
      g.bubbles = g.bubbles || [];
      g.nextBubble = (g.nextBubble || 0) - dt * (g.hi < 1.5 ? 4 : 1);
      if (g.awake > 0.95 && g.nextBubble <= 0 && g.bubbles.length < 12) {
        g.nextBubble = 0.5;
        g.blown = (g.blown || 0) + 1;
        const wild = hash(g.blown, 16);
        g.bubbles.push({ x: 26, y: -48, vx: 24 + wild * 50, vy: -12 - hash(g.blown, 17) * 24, r: 5 + wild * 9, age: 0 });
      }
      for (const b of g.bubbles) {
        b.age += dt;
        b.vx += (windAt(g, h, b.x) * 260 - b.vx * 0.5) * dt;
        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(b.age * 3 + b.r) * 10) * dt;
        if (!b.pop && b.age > 0.4 && heroTouches(h, g.x + b.x, g.y + b.y, b.r, b.r)) {
          b.pop = b.age;
          if (!g.popped) { g.popped = true; Sound.play("pop"); }
        }
      }
      if (Math.abs(h.x - g.x) > 700) g.popped = false;
      g.bubbles = g.bubbles.filter(b => b.pop ? b.age < b.pop + 0.2 : b.age < 6);
    },
    draw(ctx, g, c, t, theme) {
      person(ctx, g, 0, theme);
      held(ctx, g, 0, (time, up) => {
        const y = up ? talkHand(time) : -30, x = up ? 19 : 12;
        line(ctx, x, y, x + 8, y - 12, 2, c.purple);
        ring(ctx, x + 10.5, y - 16, 4.6, 5, 2, c.purple);
      });
      for (const b of g.bubbles || []) {
        if (b.pop) {
          const k = (b.age - b.pop) / 0.2;
          for (let i = 0; i < 6; i++) dot(ctx, b.x + Math.cos(i) * b.r * (1 + k), b.y + Math.sin(i) * b.r * (1 + k), 1.8 * (1 - k), c.white);
          continue;
        }
        ctx.globalAlpha = Math.min(1, 6 - b.age);
        dot(ctx, b.x, b.y, b.r, "rgba(255,255,255,0.26)");
        ring(ctx, b.x, b.y, b.r, b.r, 1.8, b.r > 9 ? c.pink : c.blue);
        ring(ctx, b.x, b.y, b.r * 0.6, b.r * 0.6, 2, "#ffffff", 3.4, 4.5);
        ctx.globalAlpha = 1;
      }
    }
  });

  // One hula hoop. When you pass, three!
  life("hooper", 42, {
    people: [{ x: 0, pose: "dance" }],
    update(world, g, h, dt) { g.more = clamp((g.more || 0) + (g.hi < 5 ? dt * 3 : -dt * 2), 0, 2); },
    draw(ctx, g, c, t, theme) {
      const p = g.people[0], up = p.awake > 0.5, s = p.who.size, beat = Math.sin(p.clock * 5);
      const hoops = [[-34, c.pink, 1], [-21, c.yellow, clamp(g.more || 0, 0, 1)], [-48, c.teal, clamp((g.more || 0) - 1, 0, 1)]].filter(hoop => hoop[2] > 0);
      const half = back => hoops.forEach(([y, color, show], i) => {
        const x = up ? beat * 6 * s * (i ? -0.7 : 1) : 0, high = up ? y * s * show : -3, tilt = up ? Math.cos(p.clock * 5 + i) * 0.13 : 0;
        moved(ctx, x, high, tilt, () => ring(ctx, 0, 0, 30 * s, 8.5 * s, 4, color, back ? Math.PI : 0, back ? TAU : Math.PI));
      });
      half(true);
      person(ctx, g, 0, theme);
      half(false);
    }
  });

  // Two friends turn the rope, one friend jumps. You make them go faster!
  life("jumpRope", 88, {
    people: [{ x: -76, pose: "talk" }, { x: 76, pose: "talk", flip: true }, { x: 0, pose: "stand", size: 0.8 }],
    update(world, g, h, dt) { if (g.awake > 0.95) g.turn = (g.turn || 0) + dt * (g.hi < 3 ? 8.4 : 5.4); },
    draw(ctx, g, c, t, theme) {
      const awake = g.awake > 0.95, turn = g.turn || 0, high = Math.cos(turn), hand = g.people.slice(0, 2).map(p => (p.awake > 0.5 ? talkHand(p.clock) : -30) * p.who.size);
      const reach = 57, middle = awake ? -52 - high * 50 : -2, hop = awake ? Math.max(0, -Math.cos(turn + 0.5)) * 21 : 0;
      const rope = () => bend(ctx, -reach, hand[0], 0, middle * 2 - (hand[0] + hand[1]) / 2, reach, hand[1], 3, c.red);
      if (Math.sin(turn) > 0) rope();
      person(ctx, g, 2, theme, "stand", 0, -hop);
      if (Math.sin(turn) <= 0) rope();
      person(ctx, g, 0, theme);
      person(ctx, g, 1, theme);
    }
  });

  // Two people toss something back and forth. Higher when you pass!
  life("toss", 84, {
    choices: ["ball", "frisbee", "bouquet"],
    tall: 135,
    people: [{ x: -70, pose: "clap" }, { x: 70, pose: "clap", flip: true }],
    update(world, g, h, dt) {
      if (g.awake < 0.95) return;
      g.toss = (g.toss || 0) + dt * 0.72;
      if (g.toss >= 2) g.toss -= 2;
      const part = g.toss % 1;
      if (part < 0.05) g.high = g.hi < 2.2 ? 74 : 34;                    // how high this throw goes
    },
    draw(ctx, g, c, t, theme) {
      const toss = g.toss || 0, right = toss < 1, k = toss % 1, x = (right ? k - 0.5 : 0.5 - k) * 106, y = -66 - 4 * (g.high || 34) * k * (1 - k);
      const throwing = i => g.awake > 0.95 && (i === (right ? 0 : 1) ? k < 0.22 : k > 0.76);
      person(ctx, g, 0, theme, throwing(0) ? "cheer" : "clap");
      person(ctx, g, 1, theme, throwing(1) ? "cheer" : "clap");
      if (g.awake < 0.5) moved(ctx, -40, 0, 0, () => TOSSED[g.what](ctx, c, 0));
      else moved(ctx, x, y, 0, () => TOSSED[g.what](ctx, c, t));
    }
  });

  const TOSSED = {
    ball(ctx, c, t) {
      dot(ctx, 0, -12, 13, c.pink);
      moved(ctx, 0, -12, t * 3, () => { ring(ctx, 0, 0, 5, 12, 2.4, c.white); });
      oval(ctx, -4.5, -17, 3.4, 2.2, "rgba(255,255,255,0.7)", -0.6);
    },
    frisbee(ctx, c, t) {
      moved(ctx, 0, -5, Math.sin(t * 7) * 0.18, () => {
        oval(ctx, 0, 1.6, 16, 5, c.rust);
        oval(ctx, 0, -0.6, 16, 4.6, c.orange);
        oval(ctx, 0, -1, 9, 2.4, c.yellow);
      });
    },
    bouquet(ctx, c, t) {
      moved(ctx, 0, -14, t * 5, () => {
        shape(ctx, c.cream, [-9, -2, 9, -2, 2, 19, -2, 19]);
        [[-8, -5], [8, -5], [0, -11], [0, -2]].forEach(([x, y], i) => dot(ctx, x, y, 6.4, [c.pink, c.white, c.red, c.pink][i]));
        line(ctx, -5, 8, 5, 8, 3, c.gold);
      });
    }
  };

  // Kids sliding in their socks. Wheee!
  life("sockKids", 88, {
    people: [{ x: -66, pose: "warrior", size: 0.74 }, { x: 40, pose: "warrior", size: 0.8 }],
    draw(ctx, g, c, t, theme) {
      const socks = [c.pink, c.yellow];
      g.people.forEach((p, i) => {
        if (p.awake < 0.6) return person(ctx, g, i, theme, "stand");
        // First run, then slide, then hooray, then walk back.
        const k = (p.clock * (g.hi < 3 ? 0.36 : 0.26) + i * 0.5) % 1;
        let x = -76 + i * 8;
        if (k < 0.2) x += k * 170;
        else if (k < 0.5) x += 34 + Math.sin((k - 0.2) / 0.3 * Math.PI / 2) * 104;
        else if (k < 0.68) x += 138;
        else x += 138 * (1 - (k - 0.68) / 0.32);
        const pose = k < 0.2 ? "jog" : k < 0.5 ? "warrior" : k < 0.68 ? "cheer" : "jog", s = p.size * p.who.size;
        p.flip = k >= 0.68;
        person(ctx, g, i, theme, pose, x);
        if (pose !== "warrior") return;
        for (const foot of [-26, 22]) slab(ctx, x + foot * s - 5, -8, 12, 7, 3.4, socks[i]);
        for (const y of [-4, -12, -20]) line(ctx, x - 34 - (1 - k) * 20, y, x - 28 - y, y, 1.8, c.white);
      });
    }
  });

  // A person in a rocking chair. They rock harder when you rush by. Wheee!
  life("rocker", 54, {
    people: [{ x: 0, pose: "sit" }],
    draw(ctx, g, c, t, theme) {
      const rock = Math.sin(t * 2.3) * (g.hi < 4 ? 0.17 : 0.06) * g.awake + g.lean * 0.05;
      moved(ctx, 0, 0, rock, () => {
        bend(ctx, -46, -9, 0, 9, 44, -9, 5, c.woodDark);                  // the round feet
        line(ctx, -22, -2, -20, -26, 5, c.wood);
        line(ctx, 24, -3, 22, -46, 5, c.wood);
        for (let i = 0; i < 4; i++) line(ctx, -22 + i * 7, -26, -44 + i * 9, -88 - (i % 3 ? 5 : 0), 6.4, i % 2 ? c.white : c.teal);      // the striped back
        line(ctx, -32, -50, 14, -50, 5, c.wood);
        moved(ctx, 0, -25, -0.14, () => person(ctx, g, 0, theme, g.hi < 2.4 ? "reach" : "sit", 2, 0));
        slab(ctx, -27, -28, 54, 7, 3.5, c.teal);
        line(ctx, -2, -49, 27, -46, 5, c.wood);                           // the arm rest is in front
      });
      const drink = g.people[0].who.number % 2 ? c.yellow : c.pink;       // a cold drink on the floor
      shape(ctx, c.sky, [48, -14, 58, -14, 56, 0, 50, 0]);
      line(ctx, 54, -13, 57, -22, 1.8, drink);
    }
  });


  // ==========================================================
  //  6. PEOPLE WITH SOMETHING IN THEIR HANDS
  // ==========================================================

  // Ding ding! A cart full of paletas.
  life("paletaCart", 62, {
    people: [{ x: 40, pose: "talk", flip: true }],
    sound: "chime",
    draw(ctx, g, c, t, theme) {
      moved(ctx, -18, -48, g.lean * 0.09, () => {                        // the umbrella
        line(ctx, 0, 0, 0, -62, 3.4, c.woodDark);
        for (const [w, color] of [[46, c.pink], [30, c.white], [13, c.pink]]) { ctx.beginPath(); ctx.ellipse(0, -52, w, 25, 0, Math.PI, TAU); fill(ctx, color); }
        for (let i = 0; i < 6; i++) dot(ctx, -38.5 + i * 15.4, -51.5, 7.6, i % 2 ? c.white : c.pink);
      });
      person(ctx, g, 0, theme, g.hi < 1.7 ? "cheer" : "talk");
      held(ctx, g, 0, (time, up) => {                                     // one paleta, for you
        if (!up) return;
        const cheer = g.hi < 1.7, x = cheer ? 19 + Math.sin(time * 9) * 3 : 19, y = cheer ? -92 - cheerHop(time) : talkHand(time);
        line(ctx, x, y, x, y - 8, 2.6, c.wood);
        slab(ctx, x - 5, y - 25, 10, 18, 5, c.red);
        slab(ctx, x - 5, y - 16, 10, 9, 3, c.orange);
      });
      for (const x of [-38, 2]) { dot(ctx, x, -10, 10, c.dark); dot(ctx, x, -10, 6, c.gray); dot(ctx, x, -10, 2, c.dark); }
      slab(ctx, -54, -48, 68, 34, 5, c.white);
      slab(ctx, -54, -24, 68, 7, 0, c.teal);
      slab(ctx, -57, -52, 74, 7, 3, c.teal);
      [c.pink, c.yellow, c.leaf, c.orange].forEach((color, i) => {
        slab(ctx, -46 + i * 14, -42, 8, 12, 4, color);
        line(ctx, -42 + i * 14, -30, -42 + i * 14, -27, 2, c.wood);
      });
      bend(ctx, 14, -44, 22, -50, 27, -44, 3.4, c.woodDark);
      const jingle = g.hi < 1.6 ? Math.sin(t * 30) * (1.6 - g.hi) * 0.5 : 0;
      for (let i = 0; i < 3; i++) moved(ctx, 5 + i * 8, -54, jingle * (i % 2 ? -1 : 1), () => {
        shape(ctx, c.gold, [-1.5, 0, 1.5, 0, 4.4, 8, -4.4, 8]);
        dot(ctx, 0, 9, 1.8, c.woodDark);
      });
      if (g.hi < 1.4) for (const k of [0.4, 0.9]) ring(ctx, 13, -54, 12 + (g.hi + k) * 9, 12 + (g.hi + k) * 9, 2, c.gold, 3.5, 4.7);
    }
  });

  // Somebody rides a bicycle, far behind everything. They wave.
  life("biker", 36, {
    people: [{ x: 0, pose: "jog" }],
    update(world, g, h, dt) {
      if (!g.road) g.road = longRoad(world, g);
      if (!g.met || g.road[1] - g.road[0] < 80) return;
      g.dir = g.dir || 1;
      const pace = g.near ? 150 : 95, end = g.dir > 0 ? g.road[1] : g.road[0];
      if ((end - g.moved) * g.dir < 4) g.dir *= -1;
      g.moved += g.dir * pace * dt;
      g.people[0].x = g.moved;
    },
    draw(ctx, g, c, t, theme) {
      ctx.translate(g.moved, -3);
      ctx.scale(0.7 * (g.dir || 1), 0.7);
      ctx.globalAlpha = 0.85;
      const roll = g.moved / 14 * (g.dir || 1);
      for (const x of [-25, 25]) {
        ring(ctx, x, -17, 16, 16, 3.4, c.dark);
        moved(ctx, x, -17, roll, () => { line(ctx, -14, 0, 14, 0, 1.2, c.gray); line(ctx, 0, -14, 0, 14, 1.2, c.gray); });
      }
      const tubes = [[-25, -17, -8, -40], [-8, -40, 18, -44], [-8, -40, 0, -17], [0, -17, 18, -44], [25, -17, 17, -52], [-25, -17, 0, -17]];
      for (const [x1, y1, x2, y2] of tubes) line(ctx, x1, y1, x2, y2, 3.6, c.teal);
      bend(ctx, 17, -52, 24, -58, 26, -50, 3.4, c.dark);
      slab(ctx, -16, -45, 17, 5, 2.5, c.dark);
      person(ctx, g, 0, theme, g.met ? "jog" : "stand", -5, -11);
      slab(ctx, 22, -50, 17, 13, 3, c.wood);                             // a basket of flowers
      for (const [x, color] of [[25, c.pink], [31, c.yellow], [36, c.white]]) dot(ctx, x, -52, 4.6, color);
      ctx.globalAlpha = 1;
    }
  });

  // How far can the bicycle go before a hole or a hill?
  function longRoad(world, g) {
    const reach = way => {
      let far = 0;
      while (far < 520) {
        const y = groundAt(world, g.x + way * (far + 50));
        if (y === null || Math.abs(y - g.y) > 6) break;
        far += 20;
      }
      return way * far;
    };
    return [reach(-1), reach(1)];
  }

  // Someone carries something wobbly. Rush by, and they have to balance!
  life("balancer", 44, {
    choices: ["boxes", "plant", "papers", "tray"],
    tall: 125,
    people: what => [{ x: 0, pose: what === "tray" ? "talk" : "carry", cut: "suit" }],
    sound: "paper",
    draw(ctx, g, c, t, theme) {
      const tip = g.lean * 0.2, load = LOADS[g.what];
      moved(ctx, 0, 0, tip * 0.35, () => {
        person(ctx, g, 0, theme, g.what === "tray" && g.hi < 1.8 ? "cheer" : null);
        held(ctx, g, 0, (time, up) => load(ctx, g, c, time, up, tip));
      });
    }
  });

  const LOADS = {
    // Glasses on a tray: first in one hand, then high over the head.
    tray(ctx, g, c, time, up, tip) {
      const high = up && g.hi < 1.8;
      const x = high ? 0 : up ? 21 : 14, y = high ? -99 - cheerHop(time) : up ? talkHand(time) - 6 : -36;
      moved(ctx, x, y, tip * 1.3, () => {
        oval(ctx, 0, 0, 23, 4.6, c.gold);
        oval(ctx, 0, -1.4, 20, 3.2, c.yellow);
        [-12, 0, 12].forEach((gx, i) => moved(ctx, gx, -2, tip * (1.4 + i * 0.3), () => {
          line(ctx, 0, 0, 0, -6, 1.8, c.white);
          shape(ctx, i % 2 ? c.pink : c.orange, [-5, -16, 5, -16, 3, -6, -3, -6]);
          line(ctx, -5, -17, 5, -17, 1.8, c.white);
        }));
      });
    },
    // A box of papers. They fly up, and land right back in the box.
    papers(ctx, g, c, time, up) {
      const k = clamp(g.hi / 2.3, 0, 1), out = Math.sin(k * Math.PI);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 5 + out * (i - 2.5) * 17 + g.lean * 12 * out, y = -57 - i * 1.6 - out * (34 + hash(i, 18) * 46);
        moved(ctx, x * (k < 1 ? 1 : 0.35), y, out * Math.sin(g.hi * 5 + i * 2) * 0.8 + (hash(i, 19) - 0.5) * 0.16, () => {
          slab(ctx, -9, -5, 18, 11, 1, i % 3 ? c.white : c.cream);
          line(ctx, -5, -1, 5, -1, 1.2, c.gray);
          line(ctx, -5, 2.4, 3, 2.4, 1.2, c.gray);
        });
      }
      slab(ctx, -15, -54, 30, 24, 2, c.teal);
    },
    // A plant so big that you can hardly see who carries it.
    plant(ctx, g, c, time) {
      const sway = i => (g.lean * 26 + Math.sin(time * 1.6 + i) * 2) * (0.7 + hash(i, 20) * 0.6);
      [-52, -36, -20, -4, 12, 28, 44].forEach((x, i) => {
        const tall = 62 - Math.abs(x + 4) * 0.55, tx = x * 0.8 + sway(i), ty = -54 - tall;
        ctx.beginPath();
        ctx.moveTo(-5, -52);
        ctx.quadraticCurveTo(x * 0.35 - 11, -54 - tall * 0.7, tx, ty);
        ctx.quadraticCurveTo(x * 0.35 + 13, -54 - tall * 0.5, 5, -52);
        fill(ctx, i % 2 ? c.green : c.leaf);
      });
      shape(ctx, c.rust, [-17, -56, 17, -56, 12, -28, -12, -28]);
      slab(ctx, -19, -60, 38, 7, 2, c.red);
    },
    // Two more boxes on top. Whoa, whoa!
    boxes(ctx, g, c, time, up, tip) {
      moved(ctx, 0, -54, tip * 0.8, () => {
        slab(ctx, -14, -21, 28, 21, 2, c.wood);
        slab(ctx, -3, -21, 6, 21, 0, c.cream);
        moved(ctx, tip * 14, -21, tip * 1.2, () => {
          slab(ctx, -10, -17, 20, 17, 2, c.teal);
          slab(ctx, -10, -10, 20, 4, 0, c.white);
          dot(ctx, -3, -19, 3.4, c.white);
          dot(ctx, 3, -19, 3.4, c.white);
        });
      });
    }
  };

  // A friend rolls a hand cart full of boxes along with you.
  life("handCart", 84, {
    people: [{ x: -58, pose: "stand" }],
    sound: "tick",
    update(world, g, h, dt) {
      g.dir = g.dir || 1;
      g.roll = g.roll ?? -34;
      const end = 34 * g.dir, left = (end - g.roll) * g.dir;
      g.rolling = g.awake > 0.95 && g.hi < 9 && left > 1;
      if (g.rolling) g.roll += g.dir * Math.min(74, 20 + left * 3) * dt;
      if (left <= 1 && Math.abs(h.x - g.x) > 600) g.dir *= -1;           // next time, the other way
      g.people[0].flip = g.dir < 0;
      g.people[0].x = g.roll - g.dir * 26;
    },
    draw(ctx, g, c, t, theme) {
      const roll = g.roll ?? -34, dir = g.dir || 1, bump = g.rolling ? Math.sin(t * 22) * 0.8 : 0;
      person(ctx, g, 0, theme, g.rolling ? "jog" : g.awake > 0.95 && g.hi < 11 ? "cheer" : "stand");
      ctx.translate(roll, bump);
      ctx.scale(dir, 1);
      line(ctx, -8, -12, -16, -52, 3.8, c.red);
      line(ctx, -16, -52, -22, -53, 4.4, c.dark);
      slab(ctx, -10, -15, 58, 5, 2, c.red);
      const tip = g.lean * 0.1;
      moved(ctx, 6, -15, tip * 0.4, () => {
        slab(ctx, -10, -24, 24, 24, 2, c.wood);
        slab(ctx, 0, -24, 5, 24, 0, c.cream);
        slab(ctx, 16, -20, 22, 20, 2, c.teal);
        slab(ctx, 16, -12, 22, 4, 0, c.white);
        moved(ctx, 4, -24, tip * 1.4, () => { slab(ctx, -9, -18, 26, 18, 2, c.yellow); slab(ctx, 2, -18, 5, 18, 0, c.white); });
      });
      for (const x of [2, 38]) { dot(ctx, x, -6, 6.6, c.dark); moved(ctx, x, -6, roll / 6, () => line(ctx, -3, 0, 3, 0, 2, c.gray)); }
    }
  });

  // Smile! Click. Two friends jump for the picture.
  life("photographer", 60, {
    people: [{ x: -44, pose: "film", cut: "suit" }, { x: 20, pose: "stand", flip: true }, { x: 48, pose: "stand", flip: true }],
    sound: "tick",
    draw(ctx, g, c, t, theme) {
      const flash = g.hi > 0.25 && g.hi < 0.55 ? 1 - (g.hi - 0.25) / 0.3 : 0;
      person(ctx, g, 1, theme, g.hi < 2.4 ? "cheer" : "talk");
      person(ctx, g, 2, theme, g.hi < 2.6 ? "cheer" : "clap");
      person(ctx, g, 0, theme);
      held(ctx, g, 0, (time, up) => {
        const y = up ? -69 + Math.sin(time * 1.4) : -34;
        slab(ctx, 5, y - 8, 19, 15, 3, c.dark);
        slab(ctx, 9, y - 12, 8, 5, 2, c.dark);
        slab(ctx, 5, y - 4, 19, 3, 0, c.gray);
        dot(ctx, 22, y, 5.4, c.gray);
        dot(ctx, 23, y, 3, c.sky);
        if (!flash || calmMotion) return;
        kit.glow(ctx, 28, y - 6, 70, "255, 250, 225", flash * 0.8);
        ctx.beginPath();
        kit.star(ctx, 28, y - 6, 4, 24 * flash, 5 * flash, 0.4);
        fill(ctx, "#ffffff");
      });
    }
  });

  // "Look, I did it!" One new teacher, one proud friend.
  life("proudGrad", 46, {
    people: [{ x: -14, pose: "stand" }, { x: 32, pose: "stand", flip: true }],
    sound: "chime",
    draw(ctx, g, c, t, theme) {
      person(ctx, g, 1, theme, "clap");
      person(ctx, g, 0, theme, "cheer");
      held(ctx, g, 0, (time, up) => {
        const y = up ? -101 - cheerHop(time) : -40;
        moved(ctx, up ? 0 : 6, y, up ? Math.sin(time * 4) * 0.05 : 0.1, () => {
          slab(ctx, -24, -15, 48, 31, 2, c.gold);
          slab(ctx, -21, -12, 42, 25, 1, c.white);
          for (const [w, ly] of [[22, -6], [30, -1], [16, 4]]) line(ctx, -w / 2, ly, w / 2, ly, 1.8, c.gray);
          dot(ctx, 13, 7, 4.4, c.pink);
          shape(ctx, c.pink, [10, 9, 16, 9, 17, 17, 13, 14, 9, 17]);
        });
      });
      if (g.hi < 2.4) for (let i = 0; i < 14; i++) {                      // hooray!
        const s = g.hi - hash(i, 21) * 0.3;
        if (s < 0) continue;
        ctx.globalAlpha = clamp(2.1 - s, 0, 1);
        const x = -14 + (hash(i, 22) - 0.5) * 150 * Math.min(1, s * 1.6), y = -112 - s * 120 * (0.5 + hash(i, 23)) + s * s * 74;
        moved(ctx, x, y, s * 6 + i, () => slab(ctx, -3.4, -2, 6.8, 4, 0, [c.pink, c.yellow, c.white, c.teal][i % 4]));
      }
      ctx.globalAlpha = 1;
    }
  });

  // Flowers and dots, one stroke at a time. Stay a moment and see the new face!
  life("facePainter", 62, {
    people: [{ x: -38, pose: "talk" }, { x: 11, y: -13, pose: "sit", flip: true }],
    draw(ctx, g, c, t, theme) {
      const p = g.people[1], done = g.met ? clamp((g.clock - g.metAt - 0.6) / 1.4, 0, 1) : 0, happy = done === 1 && g.hi < 6;
      slab(ctx, -6, -14, 32, 6, 3, c.wood);
      line(ctx, -1, -10, -4, 0, 4, c.woodDark);
      line(ctx, 21, -10, 24, 0, 4, c.woodDark);
      person(ctx, g, 0, theme, happy ? "cheer" : "talk");
      person(ctx, g, 1, theme, happy ? "reach" : "sit");
      if (p.awake > 0.5) held(ctx, g, 1, time => {
        const y = happy ? -48 : -47 - Math.sin(time * 1.4) * 0.8;
        for (const [n, x] of [0.5, 8].entries()) {
          if (done * 2 > n) for (let i = 0; i < 7; i++) dot(ctx, x + Math.cos(i * 0.9) * 3.7, y + 1.5 + Math.sin(i * 0.9) * 3.7, 1.7, n ? c.orange : c.pink);
          if (done * 2 > n) dot(ctx, x, y + 1.5, 1.9, c.dark);
        }
        if (done > 0.6) { heart(ctx, 4.3, y - 7, 2.6, c.red); for (const x of [-4, 12]) dot(ctx, x, y + 6.5, 1.4, c.teal); }
      });
      held(ctx, g, 0, (time, up) => {
        if (!up || happy) return;
        const y = talkHand(time);
        line(ctx, 19, y, 33, y - 5, 2.4, c.wood);
        dot(ctx, 34, y - 5.4, 2.4, c.pink);
      });
      line(ctx, 48, -28, 48, 0, 4, c.woodDark);                            // paint pots and brushes
      line(ctx, 38, 0, 58, 0, 4, c.woodDark);
      slab(ctx, 33, -32, 32, 5, 2.5, c.wood);
      [c.pink, c.orange, c.teal].forEach((color, i) => { slab(ctx, 35 + i * 7, -38, 6, 6, 1, c.white); slab(ctx, 35 + i * 7, -39, 6, 3, 1, color); });
      slab(ctx, 56, -41, 7, 9, 1, c.purple);
      for (const x of [57, 60, 63]) line(ctx, x, -41, x + g.lean * 5 + (x - 60) * 0.5, -51, 1.6, c.wood);
    }
  });

  // A friend on a ladder hangs lights. They turn on, one by one.
  life("lightLadder", 84, {
    tall: 165,
    people: [{ x: 0, y: -44, pose: "cheer" }, { x: 34, pose: "talk", flip: true }],
    sound: "chime",
    draw(ctx, g, c, t, theme) {
      const lit = g.met ? Math.floor((g.clock - g.metAt) / 0.13) : 0, s = g.people[0].who.size, up = g.people[0].awake > 0.5;
      const top = up ? -44 - 97 * s : -128;
      for (const x of [-82, 82]) { line(ctx, x, 0, x, -160, 4, c.wood); dot(ctx, x, -161, 4, c.woodDark); }
      for (const side of [-1, 1]) line(ctx, side * 20, 0, side * 6, -62, 4.4, c.woodDark);
      for (const [y, w] of [[-14, 17], [-29, 13.5], [-44, 10]]) line(ctx, -w, y, w, y, 4, c.wood);
      // Little hops would look scary up here, so this friend moves slowly.
      const p = g.people[0];
      const calm = { awake: p.awake, air: PLACES[theme].air, howMuchAir: 0.1 };
      People.draw(ctx, p.who, "cheer", 0, -44, up ? Math.sin(p.clock * 2) * 0.05 : 0, calm);
      person(ctx, g, 1, theme, g.hi < 2 ? "clap" : "talk");
      const sag = g.lean * 12;
      for (const side of [-1, 1]) {
        bend(ctx, side * 82, -156, side * 46 + sag, top + 22, side * 12, top, 2, c.dark);
        for (let i = 1; i < 6; i++) {
          const k = i / 6, a = (1 - k) * (1 - k), b = 2 * k * (1 - k), e = k * k, n = side < 0 ? i - 1 : 10 - i;
          const x = a * side * 82 + b * (side * 46 + sag) + e * side * 12, y = a * -156 + b * (top + 22) + e * top + 6;
          if (n < lit) kit.glow(ctx, x, y, 17, "255, 214, 120", 0.75);
          oval(ctx, x, y, 4.4, 5.6, n < lit ? [c.yellow, c.pink, c.teal][n % 3] : c.gray, 0);
          dot(ctx, x, y - 5.4, 2.2, c.dark);
        }
      }
    }
  });


  // ==========================================================
  //  7. MUSIC AND LIGHTS
  // ==========================================================

  // Crystal bowls. The sound makes rings, like a stone in a pond.
  const BOWLS = [[-46, 19], [42, 17], [68, 12]];
  life("soundBowls", 72, {
    people: [{ x: 0, pose: "breathe" }],
    sound: "bowl",
    draw(ctx, g, c, t, theme) {
      People.mat(ctx, 0, -2, 1.1, c.purple);
      person(ctx, g, 0, theme, g.hi < 4 ? "sway" : "breathe");
      BOWLS.forEach(([x, r], i) => {
        if (g.hi < 5) for (const wait of [0, 0.6, 1.2]) {
          const s = (g.hi - wait - i * 0.25) / 2;
          if (s <= 0 || s >= 1) continue;
          ctx.globalAlpha = (1 - s) * 0.8;
          ring(ctx, x, -r * 1.5, r + s * 60, (r + s * 60) * 0.36, 2.2, c.white);
        }
        ctx.globalAlpha = 1;
        const shake = g.hi < 2 ? Math.sin(t * 40) * (2 - g.hi) * 0.4 : 0;
        ctx.beginPath();
        ctx.moveTo(x - r + shake, -r * 1.5);
        ctx.bezierCurveTo(x - r + shake, 2, x + r + shake, 2, x + r + shake, -r * 1.5);
        fill(ctx, [c.white, c.pink, c.sky][i]);
        oval(ctx, x + shake, -r * 1.5, r, r * 0.27, c.gray);
        oval(ctx, x + shake, -r * 1.5 + 1, r * 0.84, r * 0.19, c.cream);
        bend(ctx, x - r * 0.6, -r * 1.05, x - r * 0.52, -r * 0.6, x - r * 0.26, -r * 0.4, 2.6, "rgba(255,255,255,0.8)");
      });
    }
  });

  // Boom, boom. A speaker on a stand, right on the beat of the song.
  life("speaker", 34, {
    draw(ctx, g, c, t) {
      const boom = g.awake * thump(t) * (g.hi < 4 ? 1 : 0.5);
      line(ctx, 0, -20, -17, 0, 4, c.dark);
      line(ctx, 0, -20, 17, 0, 4, c.dark);
      moved(ctx, 0, -18, g.lean * 0.1, () => {
        slab(ctx, -21 - boom, -62 - boom * 2, 42 + boom * 2, 62 + boom * 2, 5, c.dark);
        dot(ctx, 0, -46, 8 + boom, c.gray);
        dot(ctx, 0, -46, 4 + boom, c.dark);
        dot(ctx, 0, -20, 14 + boom * 1.8, c.gray);
        dot(ctx, 0, -20, 9 + boom * 1.8, c.purple);
        dot(ctx, 0, -20, 3.6 + boom, c.dark);
      });
      notes(ctx, g, c, t, 0, -88);
    }
  });

  // The DJ. Two records, big headphones.
  life("dj", 58, {
    people: [{ x: 0, pose: "dance" }],
    draw(ctx, g, c, t, theme) {
      const boom = g.awake * thump(t);
      person(ctx, g, 0, theme, g.hi < 2 ? "cheer" : "dance");
      held(ctx, g, 0, (time, up) => {
        const beat = Math.sin(time * 5), cheer = g.hi < 2;
        const x = !up ? 7 : cheer ? 0 : beat * 3, y = !up ? -68 : cheer ? -72 - cheerHop(time) : -72 - Math.abs(beat) * 4;
        ring(ctx, x, y - 1, 15.5, 16, 3.6, c.yellow, Math.PI * 1.02, Math.PI * 1.98);
        for (const side of [-1, 1]) oval(ctx, x + side * 14.5, y + 2, 4, 6.4, c.yellow);
      });
      shape(ctx, c.purple, [-54, -44, 54, -44, 50, 0, -50, 0]);
      shape(ctx, c.pink, [-54, -32, -36, -14, -18, -32, 0, -14, 18, -32, 36, -14, 54, -32, 53, -24, 36, -7, 18, -24, 0, -7, -18, -24, -36, -7, -53, -24]);
      slab(ctx, -58, -49, 116, 7, 3, c.dark);
      for (const x of [-32, 32]) {
        oval(ctx, x, -51 - boom, 18, 5, c.dark);
        oval(ctx, x, -51.6 - boom, 6, 1.8, c.yellow);
        oval(ctx, x + Math.cos(t * 6) * 12, -51.4 - boom + Math.sin(t * 6) * 3, 2, 1, c.white);
      }
      [c.teal, c.yellow, c.pink].forEach((color, i) => {                  // little lights that jump
        const up = (i + Math.floor(t * 4)) % 3 * 3 * g.awake;
        slab(ctx, -9 + i * 7, -53 - up, 4, 6 + up, 1, color);
      });
      notes(ctx, g, c, t, 0, -100, 110);
    }
  });

  // Music, live! A guitar, a drum, a horn.
  const BANDS = {
    trio: [["horn", -44, "talk", true], ["guitar", 0, "talk"], ["horn", 44, "talk"]],
    duo:  [["guitar", -26, "talk"], ["drum", 30, "clap"]]
  };
  life("band", 80, {
    choices: ["duo", "trio"],
    people: what => BANDS[what].map(([, x, pose, flip]) => ({ x, pose, flip, cut: "suit" })),
    draw(ctx, g, c, t, theme) {
      const boom = g.awake * thump(t);
      BANDS[g.what].forEach(([tool], i) => {
        const p = g.people[i];
        person(ctx, g, i, theme, null, p.x, -boom * 3 * (i % 2 ? 1 : 0.6));
        held(ctx, g, i, (time, up) => INSTRUMENTS[tool](ctx, c, time, up, boom), p.x, -boom * 3 * (i % 2 ? 1 : 0.6));
      });
      notes(ctx, g, c, t, 0, -92, 130);
    }
  });

  const INSTRUMENTS = {
    guitar(ctx, c, time, up) {
      moved(ctx, 5, -38, up ? -0.12 : 0.3, () => {
        slab(ctx, -42, -3, 34, 5, 2, c.woodDark);
        slab(ctx, -49, -4.5, 9, 8, 2, c.dark);
        oval(ctx, -5, 0, 8.5, 9, c.wood);
        oval(ctx, 7, 0, 11.5, 12, c.wood);
        dot(ctx, 1, 0, 4, c.dark);
        slab(ctx, 10, -4.5, 3, 9, 1, c.dark);
        line(ctx, -40, -0.6, 10, -0.6, 1, c.cream);
      });
      if (up) dot(ctx, 9, -38 + Math.sin(time * 10) * 5, 4, c.fur);
    },
    horn(ctx, c, time, up) {
      moved(ctx, up ? 9 : 14, up ? -66 : -34, up ? 0.1 + Math.sin(time * 3) * 0.12 : 0.9, () => {
        slab(ctx, 0, -2, 30, 4, 2, c.gold);
        ring(ctx, 14, 3, 8, 4.4, 2.8, c.gold);
        for (const x of [10, 14, 18]) line(ctx, x, -7, x, 1, 2.6, c.yellow);
        shape(ctx, c.gold, [28, -2, 40, -10, 40, 10, 28, 2]);
        oval(ctx, 40, 0, 3, 10, c.yellow);
      });
    },
    drum(ctx, c, time, up, boom) {
      slab(ctx, -17, -43, 34, 41, 4, c.red);
      for (const x of [-17, -5.7, 5.6]) { line(ctx, x, -39, x + 5.6, -7, 1.8, c.white); line(ctx, x + 5.6, -7, x + 11.3, -39, 1.8, c.white); }
      slab(ctx, -18, -8, 36, 6, 2, c.woodDark);
      oval(ctx, 0, -43 + boom, 18, 5, c.woodDark);
      oval(ctx, 0, -44 + boom, 16, 4, c.cream);
    }
  };

  // Big letters that say hello. Each one lights up as you go by.
  // Every stroke is [from x, from y, to x, to y, how many bulbs]. 0 is left or top, 1 is right or bottom.
  const LETTERS = {
    H: [[0, 0, 0, 1, 4], [1, 0, 1, 1, 4], [0, 0.5, 1, 0.5, 1]],
    O: [[0, 0, 1, 0, 2], [1, 0, 1, 1, 3], [1, 1, 0, 1, 2], [0, 1, 0, 0, 3]],
    L: [[0, 0, 0, 1, 4], [0, 1, 1, 1, 2]],
    A: [[0, 1, 0.5, 0, 4], [0.5, 0, 1, 1, 4], [0.22, 0.62, 0.78, 0.62, 1]]
  };
  life("letters", 76, {
    sound: "chime",
    draw(ctx, g, c, t) {
      const since = g.met ? g.clock - g.metAt : -1;
      [..."HOLA"].forEach((letter, i) => {
        const on = since > 0.3 + i * 0.22, hop = g.hi - i * 0.12, jump = hop > 0 && hop < 0.4 ? Math.sin(hop / 0.4 * Math.PI) * 9 : 0;
        const x = -67 + i * 37, w = 21, tall = 44, y = -tall - 8 - jump;
        if (on) kit.glow(ctx, x + w / 2, y + tall / 2, 44, "255, 206, 120", 0.55);
        ctx.beginPath();
        for (const [a, b, d, e] of LETTERS[letter]) { ctx.moveTo(x + a * w, y + b * tall); ctx.lineTo(x + d * w, y + e * tall); }
        pen(ctx, [c.red, c.teal, c.yellow, c.pink][i], 14);
        pen(ctx, c.white, 8.5);
        ctx.beginPath();
        for (const [a, b, d, e, bulbs] of LETTERS[letter]) for (let n = 0; n < bulbs; n++) {
          const k = (n + 0.5) / bulbs, twinkle = on && (Math.floor(t * 3) + n) % 2 ? 3.4 : 2.7;
          kit.circle(ctx, x + (a + (d - a) * k) * w, y + (b + (e - b) * k) * tall, twinkle);
        }
        fill(ctx, on ? "#ffc233" : c.gray);
      });
    }
  });


  // ==========================================================
  //  8. THE AIR
  //  Tiny things that float in front of everything: petals, leaves,
  //  fluff, sun dust. They drift with the camera and dodge you.
  // ==========================================================

  let airTime = 0, gust = 0;

  window.drawAir = function (ctx, view, world, hero, t) {
    let place = PLACES[world.theme];
    if (!place) return;
    if (place.indoors && hero.x > place.indoors.from) place = { ...place, ...place.indoors };      // no leaves inside
    const passed = clamp(t - airTime, 0, 0.1);
    airTime = t;
    gust += ((hero.vx || 0) - gust) * Math.min(1, passed * 4);           // the wind you make comes a bit late
    ctx.save();
    ctx.lineCap = "round";
    if (place.dots) drawPartyDots(ctx, view, place, t);
    const wide = view.w + 80, tall = view.sky + view.h + 60, wrap = (n, size) => ((n % size) + size) % size;
    const howMany = (calmMotion ? place.count / 3 : place.count) * (1 + view.sky / view.h);           // fewer for people who like it calm
    for (let i = 0; i < howMany; i++) {
      const near = 0.45 + hash(i, 31) * 0.6;                             // near bits are bigger and faster
      let x = wrap(hash(i, 32) * wide + t * place.drift * near - view.x * near, wide) - 40 + Math.sin(t * 1.2 + i * 2) * 12;
      let y = wrap(hash(i, 33) * tall + t * place.fall * near - view.y * near * 0.6, tall) - 30 - view.sky;
      const dx = x - (hero.x - view.x), dy = y - (hero.y - 34 - view.y), far = Math.hypot(dx, dy);
      if (far < 120 && !calmMotion) {                                                   // whoosh, make way!
        const push = (1 - far / 120) * Math.min(1, Math.abs(gust) / 300);
        x += dx / (far + 1) * 46 * push - gust * 0.05 * push;
        y += dy / (far + 1) * 46 * push - 20 * push;
      }
      const floor = groundAt(world, x + view.x);                         // nothing floats inside the ground
      const show = Math.min(1, (y + view.sky + 30) / 60, (floor === null ? view.h + view.soil : floor - view.y) / 40 - y / 40);
      ctx.globalAlpha = Math.max(0, show) * (0.45 + near * 0.4);
      if (show > 0 && far > 30) drawBit(ctx, place, i, x, y, near, t * (1 + hash(i, 34)) + i + gust * 0.004);
    }
    ctx.restore();
  };

  function drawBit(ctx, place, i, x, y, near, turn) {
    const color = place.colors[i % place.colors.length], flip = Math.abs(Math.sin(turn * 1.7));
    if (place.bits === "dust") return dot(ctx, x, y, 1.1 + near * 1.5 * (0.6 + flip * 0.4), color);
    if (place.bits === "petal") return oval(ctx, x, y, 6 * near, (1.4 + flip * 2.6) * near, color, turn);
    if (place.bits === "leaf") {
      const w = 9 * near, h = (1.6 + flip * 4) * near, ax = Math.cos(turn) * w, ay = Math.sin(turn) * w;
      ctx.beginPath();
      ctx.moveTo(x - ax, y - ay);
      ctx.quadraticCurveTo(x - ay / w * h, y + ax / w * h, x + ax, y + ay);
      ctx.quadraticCurveTo(x + ay / w * h, y - ax / w * h, x - ax, y - ay);
      return fill(ctx, color);
    }
    if (place.bits === "fluff") {
      line(ctx, x, y, x - 2 * near, y + 9 * near, 1.2, color);
      for (const a of [-0.9, -0.3, 0.3, 0.9]) line(ctx, x, y, x + Math.sin(a) * 6 * near, y - Math.cos(a) * 6 * near, 1.2, color);
      return;
    }
    const wx = Math.cos(turn) * 4.6 * near, wy = Math.sin(turn) * 4.6 * near, thin = (1 + flip * 3.4) / 4.6;          // a bit of paper
    const hx = -wy * thin, hy = wx * thin;
    shape(ctx, color, [x - wx - hx, y - wy - hy, x + wx - hx, y + wy - hy, x + wx + hx, y + wy + hy, x - wx + hx, y - wy + hy]);
  }

  // Soft dots from a mirror ball, sliding over the walls.
  function drawPartyDots(ctx, view, place, t) {
    const wide = view.w + 160;
    for (let i = 0; i < place.dots; i++) {
      const x = (((hash(i, 41) * wide + t * 26 - view.x * 0.25) % wide) + wide) % wide - 80, y = 40 + hash(i, 42) * 250;
      ctx.globalAlpha = 0.13 + Math.sin(t * 2 + i * 1.8) * 0.06;
      oval(ctx, x, y, 13 + hash(i, 43) * 9, 9 + hash(i, 43) * 6, i % 3 ? "#ffffff" : "#ffd98a", -0.3);
    }
  }
})();
