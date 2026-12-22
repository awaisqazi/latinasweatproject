// ============================================================
//  THUMBS: playing with your fingers, anywhere on the screen.
//
//    slide       run that way. Slide back to turn around, lift to stop
//    tap         jump. Keep your finger down and you go higher
//    flick       left or right: spin that way.  Up: jump
//    pull down   on the ground: wind up, then lift to launch
//                in the air: drill
//
//  The big buttons on the ground do the same things. Use what you like!
//  Change the numbers in FEEL and see how it feels.
// ============================================================

const FEEL = {
  slide: 10,        // how far a finger moves before you run (in pixels)
  turn: 24,         // how far you slide back before you turn around
  flick: 30,        // a flick is at least this long...
  flickTime: 130,   // ...in this many milliseconds
  pull: 32,         // how far down you pull to wind up or drill
  tapTime: 240,     // a touch shorter than this is a tap
  tapJump: 170,     // even the quickest tap "holds" the jump this long, so it is a real jump
  rest: 45,         // your other thumb is running? Then a finger that rests this long jumps at once
  restAlone: 160    // nobody is running: it takes a bit longer, because you may still want to slide
};

const Thumbs = (() => {
  const fingers = new Map();           // finger number -> what that finger is doing
  const held = {};                     // the keys our fingers hold down right now
  const flashes = [];                  // the bright streak behind a flick
  let tapUntil = 0, lastOnButton = false;

  // ---------- a finger comes down, moves, and goes up ----------

  function down(event) {
    const { clientX: x, clientY: y, timeStamp: time } = event, key = buttonUnder(x, y);
    const finger = { x, y, time, startX: x, startY: y, key, run: 0, far: x, path: [{ x, y, time }], jump: false, pull: false, used: Boolean(key) };
    if (key === "left" || key === "right") finger.run = key === "left" ? -1 : 1;
    if (key === "jump") finger.jumpedAt = time;
    fingers.set(event.pointerId, finger);
    lastOnButton = Boolean(key);
    document.body.classList.toggle("sliding", !key);         // the buttons step back when you don't need them
    pressKeys(time);
  }

  function move(event) {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const x = finger.x = event.clientX, y = finger.y = event.clientY, time = event.timeStamp;
    finger.path.push({ x, y, time });
    if (finger.path.length > 24) finger.path.shift();
    if (finger.key === "jump" || finger.key === "spin") finger.key = otherButton(x, y) || finger.key;
    else slide(finger, x, y, time);
    pressKeys(time);
  }

  function up(event) {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    fingers.delete(event.pointerId);
    if (finger.jumpedAt) tapUntil = Math.max(tapUntil, finger.jumpedAt + FEEL.tapJump);
    if (event.type === "pointerup" && scene === "play") letGo(finger, event.timeStamp);
    pressKeys(event.timeStamp);
  }

  function slide(finger, x, y, time) {
    const swipe = lastBit(finger, time), across = Math.abs(swipe.x) > Math.abs(swipe.y) * 1.2;
    const dx = x - finger.startX, dy = y - finger.startY;

    if (someoneElseRuns(finger) && !finger.run) {            // the other thumb runs, so this one jumps and spins
      if (across && Math.abs(swipe.x) > FEEL.flick) return flick(finger, Math.sign(swipe.x), time);
    } else if (!finger.run && !finger.pull) {
      if (Math.abs(dx) > FEEL.slide && Math.abs(dx) > Math.abs(dy)) Object.assign(finger, { run: Math.sign(dx), far: x, used: true });
    } else if (finger.run) {
      finger.far = finger.run > 0 ? Math.max(finger.far, x) : Math.min(finger.far, x);
      if ((finger.far - x) * finger.run > FEEL.turn) Object.assign(finger, { run: -finger.run, far: x });
    }

    if (across) return;
    if (swipe.y < -FEEL.flick && !finger.jump) jump(finger, time);                                      // up!
    if (swipe.y > FEEL.pull && !finger.pull) Object.assign(finger, { pull: true, jump: false, used: true, low: y });    // down!
    if (finger.pull) finger.low = Math.max(finger.low, y);
    if (finger.pull && finger.low - y > FEEL.pull) finger.pull = false;                           // pushed back up: never mind
  }

  function letGo(finger, time) {
    const swipe = lastBit(finger, time), quick = time - finger.time < FEEL.tapTime;
    const still = Math.hypot(finger.x - finger.startX, finger.y - finger.startY) < FEEL.slide + 4;
    if (finger.key || finger.pull) return;
    if (Math.abs(swipe.x) > FEEL.flick && Math.abs(swipe.x) > Math.abs(swipe.y) * 1.2) flick(finger, Math.sign(swipe.x), time);
    else if (quick && still && !finger.used) { jump(finger, time); tapUntil = time + FEEL.tapJump; }
  }

  // ---------- what fingers can do ----------

  function jump(finger, time) {
    finger.jump = finger.used = true;
    finger.jumpedAt = time;
    keys.jumpHit = true;
  }

  function flick(finger, way, time) {
    if (finger.flicked && time - finger.flicked < 260) return;          // one flick, one spin
    finger.flicked = time;
    finger.used = true;
    keys.flick = way;
    flashes.push({ x: finger.x, y: finger.y, way, born: clock });
  }

  // A finger that rests on the screen: is it a long, high jump?
  function feelRest(now) {
    for (const finger of fingers.values()) {
      if (finger.used || Math.hypot(finger.x - finger.startX, finger.y - finger.startY) > FEEL.slide / 2) continue;
      const runs = someoneElseRuns(finger), rightSide = finger.startX > innerWidth * 0.5;
      if (runs || rightSide) if (now - finger.time > (runs ? FEEL.rest : FEEL.restAlone)) jump(finger, now);
    }
    pressKeys(now);
  }

  // All fingers together decide which keys are down.
  function pressKeys(now) {
    const want = { left: false, right: false, jump: now < tapUntil, spin: false };
    for (const finger of fingers.values()) {
      if (finger.run && !finger.pull) want[finger.run < 0 ? "left" : "right"] = true;
      if (finger.pull && finger.run) want[finger.run < 0 ? "left" : "right"] = true;
      if (finger.jump || finger.key === "jump") want.jump = true;
      if (finger.pull || finger.key === "spin") want.spin = true;
    }
    for (const name in want) {
      if (want[name] === Boolean(held[name])) continue;
      held[name] = want[name];
      press(name, want[name]);
      for (const button of document.querySelectorAll('[data-key="' + name + '"]')) button.classList.toggle("down", want[name]);
    }
  }

  // ---------- small helpers ----------

  function buttonUnder(x, y) {
    const spot = document.elementFromPoint(x, y), button = spot && spot.closest("[data-key]");
    return button ? button.dataset.key : null;
  }

  function otherButton(x, y) {
    const name = buttonUnder(x, y);
    return name === "jump" || name === "spin" ? name : null;
  }

  function count() { return fingers.size; }
  function onButtons() { return lastOnButton; }              // do you like the buttons better?
  function someoneElseRuns(finger) { return [...fingers.values()].some(other => other !== finger && (other.run || other.pull)); }

  // How far did this finger move just now?
  function lastBit(finger, time) {
    const from = finger.path.find(spot => time - spot.time < FEEL.flickTime) || finger;
    return { x: finger.x - from.x, y: finger.y - from.y };
  }

  function forget() {
    fingers.clear();
    tapUntil = 0;
    for (const name in held) held[name] = false;
    for (const button of document.querySelectorAll("[data-key]")) button.classList.remove("down");
  }

  // ---------- what you see under your thumb ----------

  // From a spot on the glass to a spot in the picture.
  function onPicture(x, y) {
    const box = canvas.getBoundingClientRect();
    return { x: (x - box.left) / view.scale, y: (y - box.top) / view.scale - view.sky };
  }

  function draw(ctx) {
    if (!fingers.size && !flashes.length) return;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    for (const finger of fingers.values()) if (!finger.key) drawFinger(ctx, finger);
    for (const flash of flashes) drawFlash(ctx, flash);
    while (flashes.length && clock - flashes[0].born > 0.35) flashes.shift();
    ctx.restore();
  }

  function drawFinger(ctx, finger) {
    const { x, y } = onPicture(finger.x, finger.y);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#fff4e1";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, finger.pull ? 44 : 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 9;
    ctx.beginPath();
    if (finger.pull) { ctx.moveTo(x - 16, y + 62); ctx.lineTo(x, y + 78); ctx.lineTo(x + 16, y + 62); }
    else if (finger.run) { const tip = x + finger.run * 84; ctx.moveTo(tip - finger.run * 16, y - 17); ctx.lineTo(tip, y); ctx.lineTo(tip - finger.run * 16, y + 17); }
    ctx.stroke();
  }

  function drawFlash(ctx, flash) {
    const age = (clock - flash.born) / 0.35, { x, y } = onPicture(flash.x, flash.y), tip = x + flash.way * (30 + age * 90);
    if (age > 1) return;
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = "#ffd23f";
    for (const [up, long, wide] of [[-22, 70, 6], [0, 130, 12], [22, 70, 6]]) {
      ctx.lineWidth = wide * (1 - age * 0.6);
      ctx.beginPath();
      ctx.moveTo(tip - flash.way * long, y + up);
      ctx.lineTo(tip, y + up);
      ctx.stroke();
    }
  }

  return { down, move, up, feelRest, forget, draw, count, onButtons };
})();
