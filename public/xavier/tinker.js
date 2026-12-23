// ============================================================
//  TINKER: change the numbers while the game is running.
//  This page moves the same numbers you find in tweaks.js.
//  When you close the game they go back. To keep one, write it in tweaks.js.
//
//  Add a line here and you get a new slider.
// ============================================================

const SLIDERS = [
  { name: "gravity",    label: "Gravity",        from: 400, to: 3000, step: 100, small: "like the moon", big: "so heavy" },
  { name: "jumpPower",  label: "Jump power",     from: 400, to: 1200, step: 10,  small: "a tiny hop",    big: "up to the clouds" },
  { name: "jumpsInAir", label: "Jumps in the air", from: 0, to: 6,    step: 1,   small: "none",          big: "almost flying" },
  { name: "runSpeed",   label: "Run speed",      from: 200, to: 900,  step: 10,  small: "a slow walk",   big: "zoom" },
  { name: "enemySpeed", label: "Baddie speed",   from: 0,   to: 4,    step: 0.5, small: "fast asleep",   big: "wild" },
  { name: "hearts",     label: "Hearts",         from: 1,   to: 6,    step: 1,   small: "careful!",      big: "super safe" }
];
const FIRST_NUMBERS = { ...TWEAKS };                                     // how they were when the game started
const tryout = { x: 60, up: 0, vy: 0, jumps: 0, wait: 0, bug: 0, t: 0, zoom: 1, trail: [] };

function showTinker() {
  const list = document.getElementById("tinkerList");
  list.textContent = "";
  for (const slider of SLIDERS) {
    const row = document.createElement("label"), feel = document.createElement("small"), input = document.createElement("input");
    Object.assign(input, { type: "range", min: slider.from, max: slider.to, step: slider.step, value: TWEAKS[slider.name] });
    input.addEventListener("input", () => { TWEAKS[slider.name] = Number(input.value); feel.textContent = howItFeels(slider); showCode(slider); });
    feel.textContent = howItFeels(slider);
    row.append(slider.label, feel, input);
    list.append(row);
  }
  showCode(null);
}

function howItFeels(slider) {
  const now = TWEAKS[slider.name], before = FIRST_NUMBERS[slider.name];
  if (now === before) return "normal";
  const far = now > before ? (now - before) / (slider.to - before) : (before - now) / (before - slider.from);
  const word = now > before ? slider.big : slider.small;
  return far > 0.75 ? word : now > before ? "more" : "less";
}

// Shows the real line of code.
function showCode(slider) {
  const box = document.getElementById("tinkerCode"), words = document.createElement("span");
  box.textContent = slider ? slider.name + ": " + TWEAKS[slider.name] + ",  " : "";
  words.textContent = slider ? "That is the real line in tweaks.js. It was " + FIRST_NUMBERS[slider.name] + "." : "The code you change shows up here.";
  box.append(words);
}

function putItBack() {
  Sound.play("select");
  for (const { name } of SLIDERS) TWEAKS[name] = FIRST_NUMBERS[name];
  showTinker();
}


// ---------- your hero tries it out ----------

// One small step. It uses the same numbers as the real game.
function stepTryout(dt, wide) {
  const h = tryout;
  h.t += dt;
  h.wait -= dt;
  h.x += TWEAKS.runSpeed * dt;
  h.bug += TWEAKS.enemySpeed * dt;
  if (h.x > wide + 60) Object.assign(h, { x: -60, up: 0, vy: 0, wait: 0.5, trail: [] });
  if (h.up === 0 && h.vy === 0 && h.wait < 0 && h.x > wide * 0.14 && h.x < wide * 0.7) Object.assign(h, { vy: TWEAKS.jumpPower, jumps: TWEAKS.jumpsInAir, trail: [] });
  else if (h.vy < 0 && h.jumps > 0 && h.vy > -TWEAKS.gravity * 0.06) { h.vy = TWEAKS.jumpPower * 0.88; h.jumps--; }
  if (h.up > 0 || h.vy > 0) { h.vy -= TWEAKS.gravity * dt; h.up += h.vy * dt; h.trail.push([h.x, h.up]); }
  if (h.up <= 0 && h.vy < 0) Object.assign(h, { up: 0, vy: 0, wait: 0.35 });
}

function drawTinkerPage(passed) {
  const canvas = document.getElementById("tinkerPicture"), box = canvas.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
  const wide = Math.round(box.width * sharp), tall = Math.round(box.height * sharp);
  if (!wide || !tall) return;
  if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
  const peak = Math.min(420, TWEAKS.jumpPower ** 2 / TWEAKS.gravity / 2 * (1 + 0.77 * TWEAKS.jumpsInAir));      // how high can it get?
  tryout.zoom += (Math.min(1, 300 / (peak + 90)) - tryout.zoom) * Math.min(1, passed * 5);                       // so high? Then we look from farther away
  const brush = canvas.getContext("2d"), zoom = tall / 420, far = zoom * tryout.zoom, room = wide / far, floor = 370;
  for (let left = Math.min(passed, 0.05); left > 0; left -= 1 / 120) stepTryout(1 / 120, room);
  brush.setTransform(zoom, 0, 0, zoom, 0, 0);
  Art.background(brush, { x: 400, y: 60, w: wide / zoom, h: 540 }, "dusk", tryout.t);
  Art.ground(brush, [{ x: -40, y: floor }, { x: wide / zoom + 40, y: floor }], 480, "dusk");
  for (let i = 0; i < TWEAKS.hearts; i++) drawTinyHeart(brush, 30 + i * 32, 32);
  brush.setTransform(far, 0, 0, far, 0, floor * (zoom - far));             // everything smaller, but still on the floor
  brush.fillStyle = "#ffffff";
  tryout.trail.forEach(([x, up], i) => { if (i % 6 === 0) brush.fillRect(x - 3, floor - up - 36, 6, 6); });     // where it flew
  const turn = tryout.bug * 0.9, bug = room * 0.82 + Math.sin(turn) * 60;
  Art.beetle(brush, { x: bug, y: floor, dir: Math.cos(turn) < 0 ? -1 : 1, clock: 0 }, tryout.bug);
  const flying = tryout.up > 0;
  brush.save();
  brush.translate(tryout.x, floor - tryout.up);
  drawAnyHero(brush, typeof Closet === "undefined" ? chosenHero : Closet.dress(chosenHero, true), { ...actor(flying ? "jump" : "run", tryout.t), vy: -tryout.vy, vx: TWEAKS.runSpeed, run: tryout.x * 0.055 }, tryout.t);
  brush.restore();
  const roof = -floor * (zoom - far) / far;                                // the top of the picture
  if (floor - tryout.up < roof) drawUpHere(brush, tryout.x, roof + 14);
}

// The hero flew out of the picture. Here is where to look.
function drawUpHere(brush, x, y) {
  brush.beginPath();
  brush.moveTo(x, y);
  brush.lineTo(x + 22, y + 32);
  brush.lineTo(x - 22, y + 32);
  brush.closePath();
  brush.fillStyle = "#ffd23f";
  brush.strokeStyle = "#2b1b33";
  brush.lineWidth = 5;
  brush.stroke();
  brush.fill();
}

function drawTinyHeart(brush, x, y) {
  brush.save();
  brush.translate(x, y);
  brush.beginPath();
  brush.moveTo(0, 13);
  brush.bezierCurveTo(-24, -3, -12, -19, 0, -7);
  brush.bezierCurveTo(12, -19, 24, -3, 0, 13);
  brush.fillStyle = "#ff3f5e";
  brush.strokeStyle = "#2b1b33";
  brush.lineWidth = 3;
  brush.fill();
  brush.stroke();
  brush.restore();
}
