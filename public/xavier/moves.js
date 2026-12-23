// ============================================================
//  MOVES: how you learn to play.
//
//    1. MOVES      every move, with a tiny show of how to do it
//    2. drawMove   plays that show: the hero does it, the keys light up
//    3. the coach  sees that you are stuck, and shows the right keys
//    4. big thumbs on a touch screen: see-through thumbs, right where yours go
//    5. warm-up    a short level where you try each move once
//
//  Want to teach a new move? Add it to MOVES. It shows up on the
//  "How to play" page by itself.
// ============================================================

// show(t): what happens t seconds after the start. Then it plays again.
//   x, up: where the hero is.   pose: see actor() in puppet.js.   press: which keys are down.
//   Some shows have a wall, a crate, a beetle or friends, too.
// thumb(t): the same move on a touch screen. x, y: where the finger is (0, 0 is the middle).   down: is it on the glass?
//   say: what stands next to the big thumb.   side: which thumb ("right" if you leave it out).
//   runs: true if your other thumb keeps running while you do it.
const MOVES = {
  run: {
    name: "Run", keys: ["left", "right"], how: "Hold an arrow key.", touch: "Slide a thumb and keep it there. Slide back to turn around.", seconds: 2.6,
    say: "Slide and hold", side: "left",
    thumb: t => ({ x: t < 1.3 ? -14 + part(t, 0.05, 0.3) * 42 : 28 - part(t, 1.3, 1.5) * 52, y: 0, down: t < 2.5 }),
    show(t) {
      const back = t > 1.3, part = (back ? t - 1.3 : t) / 1.3;
      return { x: (back ? 1 : -1) * (80 - part * 160), pose: "run", dir: back ? -1 : 1, press: [back ? "left" : "right"] };
    }
  },
  jump: {
    name: "Jump", keys: ["jump"], how: "Press Space. Hold it to go higher.", touch: "Run with one thumb. Tap with the other! Hold it to go higher.", seconds: 1.9, wall: 40,
    say: "Tap!", runs: true,
    thumb: t => ({ x: 0, y: 0, down: t > 0.5 && t < 0.95 }),
    show(t) {
      const fly = part(t, 0.55, 1.25);
      return { x: -95 + t * 100, up: arc(fly) * 78, pose: inAir(fly), press: t > 0.5 && t < 0.95 ? ["jump"] : [] };
    }
  },
  whirl: {
    name: "Jump twice", keys: ["jump"], how: "In the air, press Space again. Hold it!", touch: "Tap, then tap again in the air. Hold the second one!", seconds: 2.3, wall: 92,
    say: "Tap, tap!", runs: true,
    thumb: t => ({ x: 0, y: 0, down: (t > 0.36 && t < 0.6) || (t > 0.78 && t < 1.4) }),
    show(t) {
      const one = part(t, 0.4, 1), two = part(t, 0.78, 1.7);
      const up = two > 0 ? 50 + arc(two) * 78 - two * 50 : arc(one) * 58;
      return { x: -95 + t * 82, up, pose: two > 0 && two < 1 ? "spin" : inAir(one), press: (t > 0.36 && t < 0.68) || (t > 0.78 && t < 1.4) ? ["jump"] : [] };
    }
  },
  spin: {
    name: "Spin", keys: ["right", "spin"], how: "While you run, hold the down arrow. It breaks crates!", touch: "Flick to the side, quick! You spin that way and break crates.", seconds: 2, crate: 0.95,
    say: "Flick!",
    thumb: t => ({ x: -30 + part(t, 0.38, 0.56) * 66, y: 0, down: t > 0.3 && t < 0.56 }),
    show(t) {
      const spinning = t > 0.55 && t < 1.55;
      return { x: -100 + t * 105, pose: spinning ? "spin" : "run", press: spinning ? ["right", "spin"] : ["right"] };
    }
  },
  breathe: {
    name: "Breathe together", keys: ["left", "right", "jump"], how: "Let go of everything. Stand still next to friends.", touch: "Lift your thumbs. Stand still next to friends.", seconds: 4,
    say: "Lift your thumbs",
    thumb: t => ({ x: part(t, 0.7, 1.1) * 12, y: part(t, 0.7, 1.1) * 22, down: t < 0.7 }), friends: [-62, 62],
    show(t) { return { x: 0, pose: "stand", ring: 0.5 - Math.cos(t / 4 * Math.PI * 2) / 2, awake: 1, press: [] }; }
  },
  launch: {
    name: "Launch", keys: ["spin"], how: "Stand still. Hold the down arrow. Now let go!", touch: "Stand still. Pull down and hold. Now let go!", seconds: 2.4,
    say: "Pull... let go!",
    thumb: t => ({ x: 0, y: -24 + part(t, 0.4, 0.65) * 46, down: t > 0.3 && t < 1.5 }),
    show(t) {
      if (t < 0.4) return { x: -80, pose: "stand", press: [] };
      if (t < 1.5) return { x: -80, pose: "wind", charge: Math.min(1, (t - 0.4) / 0.9), press: ["spin"] };
      return { x: -80 + (t - 1.5) * 420, pose: "spin", dust: -80, press: [] };
    }
  },
  drill: {
    name: "Drill", keys: ["jump", "spin"], how: "Jump, then press the down arrow in the air.", touch: "Jump, then flick down in the air.", seconds: 2, crate: 1.12,
    say: "Tap. Flick down!",
    thumb: t => ({ x: 0, y: t < 0.7 ? 0 : -26 + part(t, 0.86, 1) * 54, down: (t > 0.26 && t < 0.5) || (t > 0.8 && t < 1.02) }),
    show(t) {
      const rise = part(t, 0.3, 0.85), drop = part(t, 0.95, 1.12), up = 44 * (1 - drop) + Math.sin(rise * Math.PI / 2) * 46 * (1 - drop);
      return { x: 0, up, pose: drop > 0 && drop < 1 ? "drill" : rise > 0 && drop === 0 ? "jump" : "stand",
               press: t > 0.26 && t < 0.6 ? ["jump"] : t > 0.92 && t < 1.2 ? ["spin"] : [] };
    }
  },
  bop: {
    name: "Bop", keys: ["jump"], how: "Jump on top of a baddie.", touch: "Jump on top of a baddie.", seconds: 2, beetle: 1.02,
    say: "Tap!", runs: true,
    thumb: t => ({ x: 0, y: 0, down: t > 0.36 && t < 0.7 }),
    show(t) {
      const first = part(t, 0.4, 1.02), second = part(t, 1.02, 1.5), up = second > 0 ? 26 * (1 - second) + arc(second) * 46 : arc(first) * 74 + first * 26;
      return { x: -95 + t * 98, up, pose: second > 0 ? inAir(second) : inAir(first), press: t > 0.36 && t < 0.7 ? ["jump"] : [] };
    }
  },
  wake: {
    name: "Wake people up", keys: ["right"], how: "Run past them. Shy people tell you what they want.", touch: "Run past them. Shy people tell you what they want.", seconds: 2.6,
    say: "Slide to friends", side: "left",
    thumb: t => ({ x: -14 + part(t, 0.05, 0.3) * 42, y: 0, down: t < 2.5 }), friends: [-30, 24, 78],
    show(t) { return { x: -110 + t * 88, pose: "run", awake: null, press: ["right"] }; }
  }
};

// How far are we between two moments? 0 = not yet, 1 = over.
function part(t, from, to) { return Math.max(0, Math.min(1, (t - from) / (to - from))); }
function arc(p) { return Math.sin(p * Math.PI); }
function inAir(p) { return p <= 0 || p >= 1 ? "run" : p < 0.55 ? "jump" : "fall"; }


// ==========================================================
//  PLAYING THE SHOW
// ==========================================================

const demoFriends = [3, 11, 19].map(number => People.make(number, "yoga"));

// Draws one move, 300 wide and 130 tall. x, y is the middle of the floor. The keys are on the right.
function drawMove(ctx, id, t, x, y) {
  const move = MOVES[id], now = t % move.seconds, s = { up: 0, dir: 1, press: [], ...move.show(now) }, theme = Art.themes.parks;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 150, y - 126, 184, 140);
  ctx.clip();
  ctx.translate(x - 58, y);
  ctx.scale(0.74, 0.74);
  ctx.fillStyle = "#c9b08c";
  ctx.fillRect(-124, 0, 248, 9);
  if (move.wall) Art.wall(ctx, { x: 2, y: -move.wall, w: 40, h: move.wall }, theme);
  if (move.crate && now < move.crate) Art.crate(ctx, { x: id === "drill" ? -22 : 0, y: -44, w: 44, h: 44 }, theme);
  if (move.crate && now >= move.crate) drawBits(ctx, now - move.crate);
  if (move.beetle && now < move.beetle) Art.beetle(ctx, { x: 6, y: 0, dir: -1, clock: 0 }, t);
  if (move.beetle && now >= move.beetle) drawBits(ctx, now - move.beetle);
  (move.friends || []).forEach((far, i) => {
    const awake = s.awake ?? part(s.x, far - 60, far - 10);
    People.draw(ctx, demoFriends[i], s.ring !== undefined ? "breathe" : awake > 0.5 ? "cheer" : "stand", far, -2, t, { size: 0.9, awake });
  });
  if (s.dust !== undefined) drawBits(ctx, now - 1.5, s.dust);
  if (s.ring !== undefined) {
    ctx.beginPath();
    ctx.arc(0, -36, 42 + s.ring * 36, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#17706a";
    ctx.stroke();
  }
  ctx.translate(s.x, -s.up);
  drawAnyHero(ctx, heroNow(), { ...actor(s.pose, t), dir: s.dir, charge: s.charge || 0 }, t);
  ctx.restore();
  drawHands(ctx, id, now, x + 92, y - 48);
}

// Little pieces that fly away.
function drawBits(ctx, age, x = 0) {
  if (age > 0.6) return;
  ctx.fillStyle = "#c98a4b";
  for (let i = 0; i < 8; i++) {
    const turn = i * 0.785 + 0.4, far = age * 130;
    ctx.fillRect(x + Math.cos(turn) * far - 4, -24 + Math.sin(turn) * far + age * age * 220 - 4, 8, 8);
  }
}


// ==========================================================
//  THE KEYS
//  On a keyboard we draw keys. On a touch screen we draw a thumb.
// ==========================================================

// What your hands do for this move, right now: keys on a keyboard, a thumb on a touch screen.
function drawHands(ctx, id, now, x, y) {
  const move = MOVES[id], touch = document.body.classList.contains("touching");
  if (id === "breathe") ctx.globalAlpha = 0.35;                          // press nothing!
  if (touch && move.runs) { drawThumb(ctx, runningThumb, now, x - 34, y - 8, 0.8); drawThumb(ctx, move.thumb, now, x + 32, y - 8, 0.8); }
  else if (touch) drawThumb(ctx, move.thumb, now, x, y - 10, 1);
  else drawKeys(ctx, move.keys, move.show(now).press, x, y);
  ctx.globalAlpha = 1;
}

// The thumb that keeps you running while the other one does the trick.
const runningThumb = t => ({ x: -16 + part(t, 0, 0.25) * 30, y: 0, down: true });

// path: where the thumb is after "now" seconds. See thumb(t) in MOVES.
function drawThumb(ctx, path, now, x, y, size) {
  const thumb = path(now), lift = thumb.down ? 0 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineCap = ctx.lineJoin = "round";
  if (thumb.down) {
    ctx.beginPath();                                                     // the ring where it touches, and the way it came
    ctx.arc(thumb.x, thumb.y, 19 + Math.sin(now * 9) * 2, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#17876f";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(thumb.x, thumb.y);
    for (let ago = 0.02; ago < 0.3; ago += 0.02) {
      const before = path(Math.max(0, now - ago));
      if (!before.down) break;
      ctx.lineTo(before.x, before.y);
    }
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#ffb627";
    ctx.stroke();
  }
  ctx.translate(thumb.x + lift * 7, thumb.y + lift * 9);
  ctx.rotate(-0.28);
  ctx.beginPath();
  Art.kit.roundBox(ctx, -12, -9, 24, 62, 12);
  ctx.fillStyle = "#c98a5e";
  ctx.strokeStyle = "#2b1b33";
  ctx.lineWidth = 3.5;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  Art.kit.roundBox(ctx, -6.5, -5, 13, 13, 6);
  ctx.fillStyle = "#f0c6a4";
  ctx.fill();
  ctx.restore();
}

const KEY_SHAPES = {
  left:  new Path2D("M16 4v16L5 12z"),
  right: new Path2D("M8 4v16l11-8z"),
  jump:  new Path2D("M12 2l9 10h-5.5v10h-7V12H3z"),
  spin:  new Path2D("M12 4a8 8 0 1 0 8 8h-3.4A4.6 4.6 0 1 1 12 7.4V11l6.5-5.3L12 .4z"),
  down:  new Path2D("M12 22l9-10h-5.5V2h-7v10H3z")
};

function drawKeys(ctx, names, pressed, x, y) {
  const touch = document.body.classList.contains("touching");
  const wide = name => !touch && name === "jump" ? 86 : 46;
  const tooWide = names.reduce((sum, name) => sum + wide(name) + 8, 0) > 116;                  // then we use two rows
  const rows = tooWide ? [names.slice(0, -1), names.slice(-1)] : [names];
  rows.forEach((row, r) => {
    const all = row.reduce((sum, name) => sum + wide(name) + 8, -8);
    let left = x - all / 2;
    for (const name of row) {
      drawKey(ctx, name, left, y - 23 + (r - (rows.length - 1) / 2) * 56, wide(name), pressed.includes(name), touch);
      left += wide(name) + 8;
    }
  });
}

function drawKey(ctx, name, x, y, wide, down, touch) {
  const corner = touch && (name === "jump" || name === "spin") ? 23 : 9, drop = down ? 4 : 0;
  ctx.beginPath();
  Art.kit.roundBox(ctx, x, y + 4, wide, 46, corner);
  ctx.fillStyle = "#2b1b33";
  ctx.fill();
  ctx.beginPath();
  Art.kit.roundBox(ctx, x, y + drop, wide, 46, corner);
  ctx.fillStyle = down ? "#ffd23f" : "#ffffff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#2b1b33";
  ctx.stroke();
  ctx.fillStyle = "#2b1b33";
  if (!touch && name === "jump") {
    ctx.font = 'bold 19px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Space", x + wide / 2, y + 24 + drop);
    return;
  }
  ctx.save();
  ctx.translate(x + wide / 2 - 12, y + 11 + drop);
  ctx.fill(KEY_SHAPES[!touch && name === "spin" ? "down" : name]);
  ctx.restore();
}


// ==========================================================
//  THE "HOW TO PLAY" PAGE
// ==========================================================

const moveTiles = [];

function showMoves() {
  const list = document.getElementById("moveList"), touch = document.body.classList.contains("touching");
  list.textContent = "";
  moveTiles.length = 0;
  for (const id in MOVES) {
    const tile = document.createElement("div"), picture = document.createElement("canvas");
    const name = document.createElement("b"), words = document.createElement("p");
    name.textContent = MOVES[id].name;
    words.textContent = touch ? MOVES[id].touch : MOVES[id].how;
    tile.append(picture, name, words);
    list.append(tile);
    moveTiles.push({ id, picture });
  }
}

// Only the ones you can see are painted.
function drawMovesPage(t) {
  for (const { id, picture } of moveTiles) {
    const box = picture.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
    if (box.bottom < 0 || box.top > innerHeight) continue;
    const wide = Math.round(box.width * sharp), tall = Math.round(box.height * sharp);
    if (picture.width !== wide || picture.height !== tall) { picture.width = wide; picture.height = tall; }
    const brush = picture.getContext("2d");
    brush.setTransform(wide / 300, 0, 0, wide / 300, 0, 0);
    brush.clearRect(0, 0, 300, 160);
    drawMove(brush, id, t, 150, 128);
  }
}


// ==========================================================
//  THE COACH
//  No way forward for a few seconds? Then the right keys show up over your head.
// ==========================================================

const coach = { farthest: 0, stuck: 0, falls: 0, still: 0, lastX: 0, told: false, hint: null };
const STUCK_TIME = 4.5;                                                  // seconds before the coach helps

function resetCoach() { Object.assign(coach, { farthest: 0, stuck: 0, falls: 0, still: 0, lastX: 0, told: false, hint: null }); }

function updateCoach(world, h, dt) {
  const lesson = lessonFor(world, h);
  teachThumb(lesson ? lesson.waited > 9 && lesson.move : Thumbs.onButtons() && coach.hint);
  fadeBigThumbs(lesson ? whatToShow(world, h, lesson) : Thumbs.onButtons() || world.breath || world.won ? null : coach.hint, dt);
  coach.still = Math.abs(h.x - coach.lastX) < 0.3 ? coach.still + dt : 0;
  coach.lastX = h.x;
  if (world.won || world.breath) return;
  if (lesson) return;                                                    // the board already shows it
  if (h.x > coach.farthest + 24) { Object.assign(coach, { farthest: h.x, stuck: 0, hint: null, falls: 0 }); return; }
  coach.stuck += dt;
  if (coach.stuck > (world.lessons ? 2 : STUCK_TIME) && (h.onGround || !coach.hint)) coach.hint = whatNow(world, h);      // no new idea in the middle of a jump
  if (coach.stuck > 12 && !coach.told && SLIDERS.some(({ name }) => TWEAKS[name] !== FIRST_NUMBERS[name])) {
    coach.told = true;
    xochiSays("Is it too hard now? Pause, and put the numbers back.");
  }
}

// To breathe together you first go to your friends. Then you let go.
function whatToShow(world, h, lesson) {
  if (lesson.move !== "breathe" || world.breath) return lesson.move;
  const friends = world.gadgets.find(g => g.kind === "crowd" && !g.atBell);
  return h.x > friends.x - friends.half - 30 ? "breathe" : "wake";
}

// What is in the way?
function whatNow(world, h) {
  const box = world.boxes.find(b => !b.gone && b.x + b.w > h.x && b.x < h.x + 150 && b.y < h.y - 20 && b.y + b.h > h.y - 40);
  if (box && box.kind === "crate") return "spin";
  if (box) return h.y - box.y > 105 ? "whirl" : "jump";
  const cliff = groundAt(world, h.x + 60);
  if (cliff !== null && cliff < h.y - 40) return h.y - cliff > 105 ? "whirl" : "jump";
  for (let far = 20; far < 200; far += 20) if (groundAt(world, h.x + far) === null) return coach.falls ? "whirl" : "jump";
  if (world.enemies.some(e => !e.gone && e.x > h.x && e.x < h.x + 200)) return "bop";
  const reading = world.signs.some(sign => Math.abs(sign.x - h.x) < 200);
  return coach.still > (reading ? 8 : 1) ? "run" : null;                 // just standing there? Off you go
}

// The bubble over the hero with the keys in it.
function drawCoach(ctx, t) {
  if (!coach.hint || world.won || world.breath || (!hero.onGround && hero.y > hero.safeY + 90)) return;
  const move = MOVES[coach.hint], x = hero.x, y = hero.y - 132 + Math.sin(t * 4) * 3;
  const wide = move.keys.includes("jump") && !move.runs ? 118 : 140;
  ctx.save();
  ctx.beginPath();
  Art.kit.roundBox(ctx, x - wide / 2, y - 38, wide, 76, 14);
  ctx.fillStyle = "#fff4e1";
  ctx.strokeStyle = "#2b1b33";
  ctx.lineWidth = 4;
  ctx.fill();
  ctx.stroke();
  ctx.clip();
  if (Thumbs.onButtons() && document.body.classList.contains("touching")) drawKeys(ctx, move.keys, move.show(t % move.seconds).press, x, y - 1);
  else drawHands(ctx, coach.hint, t % move.seconds, x, y - 1);
  ctx.restore();
}

// The thumb button you need glows.
function teachThumb(id) {
  const names = id && id !== "breathe" ? MOVES[id].keys.join(" ") : "";    // to breathe, you let go
  if (document.body.dataset.teach !== names) document.body.dataset.teach = names;
}


// ==========================================================
//  THE BIG THUMBS
//  On a touch screen, see-through thumbs do the move right where your own thumbs go.
//  Put your thumb down, and the big one makes room for it.
// ==========================================================

const bigThumbs = { move: null, since: 0, left: 0, right: 0 };           // left, right: how well you can see each one, 0 to 1

function fadeBigThumbs(id, dt) {
  if (id && id !== bigThumbs.move) Object.assign(bigThumbs, { move: id, since: 0 });
  bigThumbs.since += dt;
  const move = MOVES[bigThumbs.move], fingers = Thumbs.count(), on = Boolean(id) && document.body.classList.contains("touching");
  const calm = id === "breathe", left = calm || (move && (move.runs || move.side === "left")), right = calm || (move && move.side !== "left");
  const show = {
    left: on && left && (calm || !Thumbs.running()),                     // resting your thumb is not enough. Slide!
    right: on && right && (calm || fingers < (Thumbs.running() ? 2 : 1)) // one thumb runs? Then this one still waits for you
  };
  document.body.classList.toggle("bigThumbs", show.left || show.right);  // the buttons step back, so you see what to do
  for (const side in show) bigThumbs[side] = show[side] ? Math.min(1, bigThumbs[side] + dt * 3) : Math.max(0, bigThumbs[side] - dt * 7);
}

function drawBigThumbs(ctx) {
  const move = MOVES[bigThumbs.move];
  if (!move || bigThumbs.left + bigThumbs.right < 0.01) return;
  const flat = (view.sky + view.h + view.soil) * view.scale < 480, tablet = !flat && view.w * view.scale > 700;      // flat: a phone held sideways
  const now = bigThumbs.since % move.seconds, px = (tablet ? 1.4 : 1) / view.scale;           // px: one dot of the screen
  const across = flat ? view.w * 0.36 : Math.min(view.w * 0.3, 190 * px);
  const box = canvas.getBoundingClientRect(), buttons = tablet && !world.lessons ? document.querySelectorAll("#steer, #act") : [];
  const fromEdge = side => buttons.length ? (side === "left" ? buttons[0].getBoundingClientRect().right - box.left : box.right - buttons[1].getBoundingClientRect().left) / view.scale + 80 * px : 0;
  const floor = heroHeight() + 14, wordsY = floor + (flat ? 16 : 26) * px, y = floor + (flat ? 50 : 86) * px;     // in the ground, under the hero's feet
  for (const side of ["left", "right"]) {
    if (bigThumbs[side] < 0.01) continue;
    const far = Math.max(across, fromEdge(side)), runner = side === "left" && move.runs;                       // next to the buttons, not on them
    const x = side === "left" ? far : view.w - far - (view.w < 640 && !flat ? 24 * px : 0);
    ctx.save();
    ctx.globalAlpha = bigThumbs[side] * 0.92;
    drawThumb(ctx, runner ? runningThumb : move.thumb, now, x, y, (flat ? 1.5 : 1.9) * px);
    if (bigThumbs.move !== "breathe") bigWords(ctx, runner ? "Slide" : move.say, x, wordsY, (flat ? 16 : 20) * px);
    else if (side === "left") bigWords(ctx, move.say, view.w / 2, wordsY, (flat ? 16 : 20) * px);
    ctx.restore();
  }
}

function bigWords(ctx, text, x, y, size) {
  ctx.font = "bold " + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const half = ctx.measureText(text).width / 2 + size * 0.7;
  const at = Math.max(half, Math.min(view.w - half, x));
  ctx.lineWidth = size * 0.36;
  ctx.strokeStyle = "#2b1b33";
  ctx.strokeText(text, at, y);
  ctx.fillStyle = "#fff4e1";
  ctx.fillText(text, at, y);
}


// ==========================================================
//  THE WARM-UP
//  Every class starts with one. Seven boards, seven moves, then the bell.
//  Another level can have lessons, too: { lessons: true, build(t) { buildLessons(t); } }
//  boards: { paper: "#e6e6ec" } gives its boards other colors.
// ==========================================================

const BOARD_LOOK = { paper: "#fff4e1", done: "#d9f2e1", post: "#a8713f", curtain: ["#e4572e", "#ffd23f", "#17b890"] };

const LESSON_DONE = {
  run:     (world, h, g) => h.x > g.x + 140,                             // you kept running, all the way to the coins
  jump:    (world, h, g) => h.x > g.x + 300,                             // you are over the wall
  whirl:   (world, h, g) => h.x > g.x + 340,
  spin:    (world, h, g) => world.boxes.some(box => box.kind === "crate" && box.gone && box.x > g.x && box.x < g.x + 600),     // crash!
  drill:   (world, h) => h.drilling,
  breathe: world => world.breaths > 0,
  launch:  world => world.time - world.launchedAt < 0.5
};
const WELL_DONE = ["Yes!", "¡Eso!", "Wow!", "You got it!", "Boom!", "So calm.", "Whoosh!"];
const PATIENCE = 18;                                                     // seconds. Then Xochi clears the way

// The board you are learning from right now.
function lessonFor(world, h) {
  return world.lessons ? world.gadgets.find(g => g.kind === "lesson" && !g.done && h.x > g.x - 420 && h.x < g.x + 760) : null;
}

// move: a name from MOVES.   gate: how far behind the board the way is closed (if it is).
GADGETS.lesson = {
  layer: "back",

  update(world, g, h, dt) {
    if (g.gate && !g.box) {
      g.box = { x: g.x + g.gate, y: g.y - 420, w: 26, h: 420, kind: "gate" };
      world.boxes.push(g.box);
    }
    if (g.done) { g.since += dt; return; }
    if (h.x < g.x - 420 || h.x > g.x + 760) return;                      // not here yet, or already past it
    g.waited = (g.waited || 0) + (h.x > g.x - 100 || g.move === "run" ? dt : 0);
    if (g.waited > 6 && !g.told) {                                       // not yet? Then Xochi says it out loud
      g.told = true;
      xochiSays(document.body.classList.contains("touching") ? MOVES[g.move].touch : MOVES[g.move].how);
    }
    if (LESSON_DONE[g.move](world, h, g)) finishLesson(world, g, h);
    else if (g.waited > PATIENCE && g.move !== "run") clearTheWay(world, g, h);
  },

  draw(ctx, g, t) {
    drawBoard(ctx, g, t);
    if (g.box) drawGate(ctx, g);
  }
};

// Nobody gets stuck in a warm-up. You can always try this move later.
function clearTheWay(world, g, h) {
  for (const box of world.boxes) {
    if (box.gone || box.x < g.x || box.x > g.x + 500) continue;
    if (box.kind === "crate") breakCrate(world, box);
    if (box.kind === "wall") { box.gone = true; burst(world, box.x + 40, box.y + 60, 30, ["#c97a5a", "#e0a07c", "#8a4a34"]); }
  }
  finishLesson(world, g, h);
  xochiSays("I'll help you with this one!");
}

function finishLesson(world, g, h) {
  g.done = true;
  g.since = 0;
  if (g.box) g.box.gone = true;
  buddy.joy = 1;
  buddy.waiting = [];                                                    // no more words about this one
  buddy.left = 0;
  Sound.play("lantern");
  burst(world, g.x, g.y - 180, 26, ["#ffd23f", "#ff5d8f", "#17b890", "#4cc9f0"]);
  if (g.waited < PATIENCE) say(world, h.x, h.y - 100, WELL_DONE[Object.keys(LESSON_DONE).indexOf(g.move)]);
  if (g.move !== "launch") return;
  document.body.classList.remove("warmup");                              // you know it all now. Here are the buttons, too
  if (document.body.classList.contains("touching")) xochiSays("Slide and tap, or use the buttons. You choose!");
}

function drawBoard(ctx, g, t) {
  const top = g.y - 276, dark = "#2b1b33", look = { ...BOARD_LOOK, ...world.boards };
  for (const side of [-1, 1]) Art.kit.line(ctx, g.x + side * 120, g.y, g.x + side * 120, top + 20, 12, dark);
  for (const side of [-1, 1]) Art.kit.line(ctx, g.x + side * 120, g.y, g.x + side * 120, top + 20, 6, look.post);
  ctx.beginPath();
  Art.kit.roundBox(ctx, g.x - 164, top, 328, 176, 12);
  ctx.fillStyle = g.done ? look.done : look.paper;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 6;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.font = 'bold 25px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(MOVES[g.move].name, g.x - 146, top + 24);
  drawMove(ctx, g.move, t, g.x, g.y - 118);
  if (g.done) drawCheck(ctx, g.x + 138, top + 24, Math.min(1, g.since * 4));
}

function drawCheck(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-3, 9);
  ctx.lineTo(12, -9);
  ctx.lineWidth = 7;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#17876f";
  ctx.stroke();
  ctx.restore();
}

// A striped curtain. It rolls up when you did the move.
function drawGate(ctx, g) {
  const open = g.done ? Math.min(1, g.since * 3) : 0, x = g.box.x, tall = 420 * (1 - open), top = g.box.y;
  if (open === 1) return;
  const colors = { ...BOARD_LOOK, ...world.boards }.curtain;
  for (let i = 0; i < 14; i++) {
    const y = top + i * 30;
    if (y > top + tall) break;
    ctx.fillStyle = colors[i % 3];
    ctx.fillRect(x, y, g.box.w, Math.min(30, top + tall - y));
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#2b1b33";
  ctx.strokeRect(x, top, g.box.w, tall);
}

// Seven boards, one move each, then a hill down to the bell.
function buildLessons(t) {
  t.flat(760);
  t.gadget("lesson", 380, 0, { move: "run" });
  t.coinRow(5, 520);

  t.flat(780);
  t.gadget("lesson", 230, 0, { move: "jump" });
  t.wall(520, 70, 76);
  t.coinArc(5, 440, 230, 70, 90);

  t.flat(860);
  t.gadget("lesson", 230, 0, { move: "whirl" });
  t.wall(560, 80, 170);
  t.coinRow(3, 565, 230);

  t.flat(920);
  t.gadget("lesson", 230, 0, { move: "spin", gate: 540 });
  t.crates(600, 2, 6);

  t.flat(900);
  t.gadget("lesson", 230, 0, { move: "drill", gate: 400 });
  t.crates(480, 2, 1);

  t.flat(860);
  t.gadget("lesson", 230, 0, { move: "breathe", gate: 530 });

  t.flat(1000);
  t.gadget("lesson", 230, 0, { move: "launch", gate: 330 });
  t.crates(720, 3, 2);

  t.down(500, 120);
  t.coinRow(9, 40);
  t.flat(1100);
  t.goal(640);
}

addLevel({
  id: "warmup", world: "Studio Story", warmup: true, lessons: true, name: "Warm-up",
  theme: "parks", music: "parks", build: buildLessons
});

BOOK.warmup = {
  pages: [{ words: "Every class starts with a warm-up. Come on, I'll show you the moves!", light: 1, hush: 0, crowd: 4, poses: ["reach", "tree", "warrior"], xochi: 1 }],
  talk: []
};
