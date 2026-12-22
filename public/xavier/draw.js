// ============================================================
//  PUPPET STUDIO: draw each body part once, and it moves!
//
//  How it fits together:
//    puppet.js      makes the parts swing, and saves heroes
//    draw-tools.js  the pen, the paint bucket, shapes, stickers
//    this file      the page: steps, buttons, undo and saving
//
//  Fun things to change are right at the top.
// ============================================================

(function () {

  const box = window.PaintBox;
  const INK = box.INK;

  const PEN_SIZES = [7, 16, 36];            // small, medium, big
  const EDGE_SIZES = [4, 8, 14];            // the ink line around a shape
  const STICKER_SIZES = [38, 72, 124];
  const MOST_UNDO = 30;
  const SECONDS_TO_CHANGE_YOUR_MIND = 5;    // after Delete

  const STEPS = {
    body:     { label: "Body",      say: "Just the body first. Trace the dots!",       done: "Nice body!",   next: "head" },
    head:     { label: "Head",      say: "Now the head. It looks this way.",           done: "Hello there!", next: "armFront" },
    armFront: { label: "Front arm", say: "Draw one arm, hanging down.",                done: "Good arm!",    next: "legFront" },
    armBack:  { label: "Back arm",  say: "Draw the back arm your own way.",            done: "Good arm!",    next: "legFront" },
    legFront: { label: "Front leg", say: "Draw one leg. The foot is on the red line.", done: "Good leg!",    next: "extra" },
    legBack:  { label: "Back leg",  say: "Draw the back leg your own way.",            done: "Good leg!",    next: "extra" },
    extra:    { label: "Extra",     say: "Add a tail or a cape. Or just tap Next.",    done: "So fun!",      next: "joints" },
    joints:   { label: "Pins",      say: "Your hero bends at the dots. Drag one!",                            next: "try" },
    try:      { label: "Try it",    say: "Pick a move, then change how it feels." }
  };
  const FRONT_OF = { armBack: "armFront", legBack: "legFront" };   // back parts copy these

  const FRAME_NAMES = {
    5: ["Stand", "Run", "Run again", "Jump", "Spin"],
    8: ["Stand", "Run 1", "Run 2", "Run 3", "Run 4", "Jump", "Fall", "Spin"]
  };

  const ACTIONS = { stand: "Stand", run: "Run", jump: "Jump", fall: "Fall", spin: "Spin",
                    wind: "Wind up", drill: "Drill", hurt: "Ouch", happy: "Happy", dance: "Dance" };
  const SHOW = ["stand", "run", "jump", "happy", "run", "dance", "spin"];   // the stage does these by itself

  const FEELS = [
    { id: "bounce", label: "Bouncy", low: "Smooth", high: "Boingy" },
    { id: "flop",   label: "Floppy", low: "Stiff",  high: "Wobbly" },
    { id: "steps",  label: "Steps",  low: "Tiny",   high: "Giant" },
    { id: "arms",   label: "Arms",   low: "Calm",   high: "Wild" }
  ];
  const MOODS = {
    Brave:  { bounce: 0.4,  flop: 0.25, steps: 0.85, arms: 0.6 },
    Sleepy: { bounce: 0.12, flop: 0.9,  steps: 0.15, arms: 0.08 },
    Zippy:  { bounce: 0.75, flop: 0.6,  steps: 0.35, arms: 0.95 }
  };

  const WHO = ["A teapot", "A sleepy cloud", "A taco", "A pencil", "A grumpy sock", "A pineapple", "A robot made of spoons",
               "A tiny volcano", "A mailbox", "A snail with a rocket shell", "A lost button", "A moon with legs",
               "A melting paleta", "A nervous cactus", "A drum", "A burrito in a blanket", "A lamp"];
  const TWIST = ["who is scared of puddles", "who only eats lightning", "wearing roller skates", "with a very long scarf",
                 "who hums when nervous", "with springs for legs", "who glows in the dark", "looking for a best friend",
                 "with a hat that is way too big", "who thinks every day is a party", "with one giant shoe"];
  const FIRST_NAMES = ["Captain", "Professor", "Little", "Super", "Queen", "Sir", "Don", "Tiny", "Doctor", "Big"];
  const LAST_NAMES = ["Pepino", "Button", "Waffle", "Churro", "Chispa", "Mango", "Zapato", "Bumble", "Noodle", "Fizz", "Tamal", "Wiggles"];

  // Little line drawings for the buttons. Each one is 24 by 24.
  const ICONS = {
    home: '<path d="M15 4l-8 8 8 8"/>',
    undo: '<path d="M8 4L3 9l5 5M3 9h11a6 6 0 010 12h-3"/>',
    redo: '<path d="M16 4l5 5-5 5M21 9H10a6 6 0 000 12h3"/>',
    pen: '<path d="M4 20l1.500-5L16 4.500 19.500 8 9 18.500zM14 6.500l3.500 3.500"/>',
    rubber: '<path d="M9 20l-5-5L14 4.500l6 6L11 20zM9 9.500l6 6M9 20h11"/>',
    fill: '<path d="M10 4l8 8-7 7-8-8zM8 2l4 4M20 14c1.500 2.500 2 3.500 2 4.500a2 2 0 01-4 0c0-1 .5-2 2-4.500z"/>',
    circle: '<circle cx="12" cy="12" r="8.500"/>',
    box: '<path d="M4 5h16v14H4z"/>',
    triangle: '<path d="M12 4l9 16H3z"/>',
    bean: '<path d="M9 3c7-1 12 4 12 9s-5 10-12 9c-5-1-6-5-3-7 1.500-1.500 1.500-3 0-4C3 8 4 4 9 3z"/>',
    sticker: '<path d="M12 3l2.600 5.800 6.200.7-4.600 4.200 1.300 6.200L12 16.800l-5.500 3.100 1.300-6.200L3.200 9.500l6.200-.7z"/>',
    move: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
    joints: '<path d="M6 5l7 7-3 8"/><circle cx="6" cy="5" r="2.500" fill="#ffd23f"/><circle cx="13" cy="12" r="2.500" fill="#ffd23f"/><circle cx="10" cy="20" r="2.500" fill="#ffd23f"/>',
    try: '<path d="M7 4l13 8-13 8z" fill="#ffd23f"/>',
    eye: '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="2.500" fill="#2b1b33"/>',
    tick: '<path d="M4 13l5 5L20 6"/>'
  };

  // What moves around while "Show me" plays. Each one is 48 by 48, and "tip" is the spot that touches the page.
  const HANDS = {
    pencil: { tip: [4, 44], paint: '<path d="M4 44l4-14L32 6l10 10-24 24z" fill="#ffd23f"/><path d="M4 44l4-14 10 10z" fill="#fff4e1"/>' +
                                   '<path d="M4 44l2-6 4 4z" fill="var(--paint)"/><path d="M32 6l3-3c3-2 12 7 10 10l-3 3z" fill="#ff5d8f"/>' },
    bucket: { tip: [7, 45], paint: '<path d="M22 11c4-10 18-8 18 4" fill="none"/><path d="M10 20L28 7l15 17-15 13z" fill="#fff4e1"/>' +
                                   '<path d="M10 20L28 7c3 5-2 9-7 11-6 2-8 6-8 12 0 8 0 15-6 15s-5-8-3-13c1-5 3-9 6-12z" fill="var(--paint)"/>' },
    finger: { tip: [14, 5], paint: '<path d="M14 4c-3 0-4 2-4 4v19l-3-3c-3-2-6 1-4 4l8 13c1 2 3 3 6 3h11c5 0 9-4 9-9V24c0-4-5-4-6-1 0-4-6-4-6-1 0-4-7-4-7-1V8c0-2-1-4-4-4z" fill="#fff4e1"/>' }
  };

  // ---------- what the studio remembers ----------

  let hero = null;              // the hero on the page
  let frames = null;            // for flipbooks: one page per picture
  let own = {};                 // own.armBack is true when the back arm is drawn by hand
  let step = "body";
  let tool = "pen", size = 1, color = box.COLORS[4], sticker = box.STICKERS[0];
  let mirror = false, ghost = true, lefty = false;
  let areas = {};               // which part of each page has paint on it
  let finished = new Set();     // parts that already got their finishing sound
  let action = null, showFrom = 0;    // what the stage is doing. null means a bit of everything
  let screen = "start";

  const get = id => document.getElementById(id);
  const all = path => [...document.querySelectorAll(path)];
  const page = get("page"), ink = page.getContext("2d");
  const stage = get("stage"), show = stage.getContext("2d");

  const isBook = () => Boolean(frames);
  const isPage = id => id !== "joints" && id !== "try";
  const isCopy = id => own[id] === false;          // a back part that still copies the front one
  const pageOf = id => isBook() ? frames[Number(id.slice(5))] : hero.parts[id].image;
  const allPages = () => isBook() ? frames.map((frame, i) => "frame" + i) : PART_LIST.map(part => part.id);
  const hasPaint = () => allPages().some(id => areas[id]);
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function read(key) { try { return localStorage.getItem(key); } catch (error) { return null; } }
  function write(key, value) { try { localStorage.setItem(key, value); return true; } catch (error) { return false; } }

  let lastNoise = 0;
  function noise(name) {
    lastNoise = performance.now();
    if (window.Sound) Sound.play(name);
  }

  function copyPage(from) {
    const copy = blankPage(from.width, from.height);
    copy.brush.drawImage(from, 0, 0);
    return copy;
  }

  function wipe(canvas) { canvas.brush.clearRect(0, 0, canvas.width, canvas.height); }

  // ---------- talking to the kid ----------
  // Messages show up where the prompt is, then the prompt comes back.

  let sayTimer = 0;
  function say(text, seconds = 5) {
    clearTimeout(sayTimer);
    get("prompt").textContent = text;
    if (screen !== "studio") all(".say").forEach(place => { place.textContent = text; });
    if (screen === "studio") sayTimer = setTimeout(showPrompt, seconds * 1000);
  }

  function showPrompt() {
    clearTimeout(sayTimer);
    sayTimer = 0;
    let text = isBook() && isPage(step) ? "Redraw this picture: " + frameName(step) + "." : STEPS[step].say;
    if (!isBook() && isPage(step) && areas[step]) text = donePrompt();
    if (isBook() && step === "try") text = "Pick a move and watch your pictures go.";
    if (isCopy(step)) text = "This one copies the front one by itself.";
    if (step === "joints" && !hasPaint()) text = "Draw a part first, then come back to pin it.";
    get("prompt").textContent = text;
  }

  // Once a part has paint on it, it is good enough. So say that.
  function donePrompt() {
    const back = backOf(step);
    return STEPS[step].done + (back && isCopy(back) ? " The other one copies it." : " Color it, change it, or tap Next.");
  }

  function frameName(id) {
    const number = Number(id.slice(5)), names = FRAME_NAMES[frames.length];
    return names ? names[number] : "Picture " + (number + 1);
  }

  // ============================================================
  //  OPENING A HERO
  // ============================================================

  function newId() { return "hero-" + Date.now() + "-" + Math.floor(Math.random() * 1000); }

  function startNewHero() {
    const names = HeroShelf.all().map(one => one.name);
    let number = 1;
    while (names.includes("Hero " + number)) number++;
    const fresh = newPuppet("Hero " + number);
    fresh.id = newId();
    openHero(fresh, "body");
    if (read("brinco-draw-seen")) return;
    write("brinco-draw-seen", "yes");
    startDemo();                          // the very first time, "Show me" plays by itself
  }

  // A real copy with its own pages, so the first one can never be changed by mistake.
  function copyOfHero(from, name) {
    const copy = newPuppet(name.slice(0, 20));
    Object.assign(copy, { id: newId(), size: from.size || 64, extraInFront: Boolean(from.extraInFront), armsUp: Boolean(from.armsUp),
                          feel: { ...NORMAL_FEEL, ...from.feel }, stats: { ...NORMAL_STATS, ...from.stats } });
    for (const part of PART_LIST) {
      const mine = copy.parts[part.id], theirs = from.parts[part.id];
      mine.x = theirs.x;
      mine.y = theirs.y;
      mine.image.brush.drawImage(theirs.image, theirs.left || 0, theirs.top || 0);
    }
    return copy;
  }

  function openHero(which, firstStep) {
    hero = which;
    frames = hero.kind === "flipbook" ? cutStrip(hero.strip) : null;
    own = isBook() ? {} : { armBack: !looksLikeACopy("armBack"), legBack: !looksLikeACopy("legBack") };
    past.length = future.length = 0;
    areas = {};
    packedPages = {};
    needsPacking = new Set(allPages());
    needsSaving = false;
    finished = new Set();
    if (isBook()) hero.strip = blankPage(PAGE * frames.length, PAGE);
    lookAt(allPages());
    pinned = {};
    if (!isBook()) for (const id of allPages()) if (areas[id]) pinned[id] = "kept";
    if (hero.pinned) pinned = { ...hero.pinned };
    allPages().forEach(id => { if (areas[id]) finished.add(id); });
    get("studio").classList.toggle("book", isBook());
    get("everyFrame").hidden = get("everyFrameText").hidden = isBook();
    get("name").value = hero.name;
    get("ideaText").textContent = "";
    ideaName = "";
    buildRail();
    showFeel();
    showScreen("studio");
    goTo(firstStep, true);
  }

  // Saved heroes don't say if a back arm was a copy, so we make a copy and compare.
  function looksLikeACopy(back) {
    const front = hero.parts[FRONT_OF[back]], mine = hero.parts[back], test = blankPage();
    box.darkCopy(front.image, test, Math.round(mine.x - front.x), Math.round(mine.y - front.y));
    const a = test.brush.getImageData(0, 0, PAGE, PAGE).data;
    const b = mine.image.brush.getImageData(0, 0, PAGE, PAGE).data;
    let painted = 0, different = 0;
    for (let n = 0; n < a.length; n += 4) {
      if (!a[n + 3] && !b[n + 3]) continue;
      painted++;
      const solid = Math.min(a[n + 3], b[n + 3]) > 200;
      if (Math.abs(a[n + 3] - b[n + 3]) > 24 || (solid && Math.abs(a[n] - b[n]) + Math.abs(a[n + 1] - b[n + 1]) > 24)) different++;
    }
    return different <= painted * 0.02;
  }

  // Cuts a row of square pictures into pages.
  function cutStrip(strip) {
    const tall = strip.height, howMany = Math.max(1, Math.round(strip.width / tall));
    return Array.from({ length: howMany }, (nothing, i) => {
      const frame = blankPage();
      frame.brush.drawImage(strip, i * tall, 0, tall, tall, 0, 0, PAGE, PAGE);
      return frame;
    });
  }

  // ============================================================
  //  UNDO AND REDO
  //  Before every change we keep a note: the pages it touches, the
  //  pins, the feel and the name. Undo puts the note back.
  // ============================================================

  const past = [], future = [];

  function note(ids) {
    const pages = {}, pins = {};
    for (const id of ids) pages[id] = copyPage(pageOf(id));
    if (!isBook()) for (const part of PART_LIST) pins[part.id] = { x: hero.parts[part.id].x, y: hero.parts[part.id].y };
    return { step, pages, pins, pinned: { ...pinned }, own: { ...own }, name: hero.name, feel: { ...hero.feel }, extraInFront: hero.extraInFront };
  }

  function keep(before) {
    past.push(before);
    if (past.length > MOST_UNDO) past.shift();
    future.length = 0;
  }

  function timeTravel(from, to) {
    if (job || !hero) return;
    const old = from.pop();
    if (!old) return say(from === past ? "Nothing to undo yet." : "Nothing to redo.");
    const now = note(Object.keys(old.pages));
    now.step = old.step;
    to.push(now);

    Object.assign(hero, { name: old.name, feel: { ...old.feel }, extraInFront: old.extraInFront });
    own = { ...old.own };
    pinned = { ...old.pinned };
    for (const id in old.pins) Object.assign(hero.parts[id], old.pins[id]);
    for (const id in old.pages) {
      wipe(pageOf(id));
      pageOf(id).brush.drawImage(old.pages[id], 0, 0);
    }
    carry = null;
    get("name").value = hero.name;
    showFeel();
    changed([...Object.keys(old.pages), ...Object.keys(own)], false);
    goTo(old.step, true);
  }

  // Call this after any change. It updates copies, little pictures and the save file.
  // Undo says movePins is false, because it already put the pins back.
  function changed(ids, movePins = true) {
    const touched = new Set(ids);
    lookAt(ids.filter(id => !isCopy(id)));
    if (movePins && !isBook()) placePins(ids);
    for (const back in FRONT_OF) {
      if (isCopy(back) && (touched.has(FRONT_OF[back]) || touched.has("body"))) touched.add(back);
    }
    copyTheFronts();
    const copies = [...touched].filter(isCopy);
    if (copies.length) lookAt(copies);
    for (const id of touched) needsPacking.add(id);
    behindIsOld = pageIsOld = true;
    showRail();
    showButtons();
    if (!sayTimer) showPrompt();
    saveSoon();
  }

  function copyTheFronts() {
    for (const back in own) {
      if (own[back]) continue;
      const front = hero.parts[FRONT_OF[back]], mine = hero.parts[back];
      box.darkCopy(front.image, mine.image, Math.round(mine.x - front.x), Math.round(mine.y - front.y));
    }
  }

  function lookAt(ids) {
    for (const id of ids) areas[id] = paintedArea(pageOf(id));
    if (isBook()) fillStrip();
  }

  // The strip is what the game plays. An empty picture borrows the one before it.
  function fillStrip() {
    wipe(hero.strip);
    let last = frames.findIndex((frame, i) => areas["frame" + i]);
    frames.forEach((frame, i) => {
      if (areas["frame" + i]) last = i;
      if (last >= 0) hero.strip.brush.drawImage(frames[last], i * PAGE, 0);
    });
  }

  // ============================================================
  //  FINGERS, PENS AND THE MOUSE ON THE PAGE
  //  "job" is what the finger is doing right now.
  // ============================================================

  let job = null;
  let hover = null;                 // where a mouse or pen floats over the page
  let lastPen = -9999;              // so a resting hand doesn't draw while using a pen
  const fingers = new Map();        // every finger on the page, by number

  function spotOf(event) {
    const edge = page.getBoundingClientRect(), line = page.clientLeft;
    return { x: (event.clientX - edge.left - line) / page.clientWidth * PAGE,
             y: (event.clientY - edge.top - line) / page.clientHeight * PAGE,
             wide: penWidth(event) };
  }

  // Pens can feel how hard you press.
  function penWidth(event) {
    const press = event.pointerType === "pen" && event.pressure > 0 ? 0.35 + event.pressure * 1.3 : 1;
    return PEN_SIZES[size] * (tool === "rubber" ? 1.6 : 1) * press;
  }

  // One screen pixel, measured in page units.
  const pixel = () => PAGE / (page.clientWidth || PAGE);

  page.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (document.activeElement) document.activeElement.blur();
    if (event.pointerType === "pen") {
      lastPen = event.timeStamp;
      if (job && job.touch) dropJob();
      fingers.clear();
    }
    if (event.pointerType === "touch" && event.timeStamp - lastPen < 1500) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (closedDemo && step !== "joints" && tool !== "pen" && tool !== "rubber") return;    // this tap was only to stop the demo
    fingers.set(event.pointerId, spotOf(event));
    try { page.setPointerCapture(event.pointerId); } catch (error) { /* that's ok */ }
    hover = null;
    if (!job) startJob(event, spotOf(event));
    else if (job.kind === "move" && fingers.size === 2) startPinch();
  });

  page.addEventListener("pointermove", event => {
    if (event.pointerType === "pen") lastPen = event.timeStamp;
    if (!fingers.has(event.pointerId)) {
      hover = event.pointerType === "touch" ? null : spotOf(event);
      pageIsOld = true;
      return;
    }
    fingers.set(event.pointerId, spotOf(event));
    if (!job) return;
    if (job.kind === "line") {
      if (event.pointerId !== job.finger) return;
      const steps = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
      for (const one of steps.length ? steps : [event]) box.growLine(pageOf(step).brush, job.line, spotOf(one));
      if (near(spotOf(event), job.from) > 8 * pixel()) job.onlyATap = false;
      pageIsOld = true;
    } else {
      job.moved = true;            // everyFrame() does the rest, once per picture
    }
  });

  page.addEventListener("pointerup", event => liftFinger(event));
  page.addEventListener("lostpointercapture", event => liftFinger(event));   // just in case
  page.addEventListener("pointercancel", event => {
    if (fingers.delete(event.pointerId) && job && job.finger === event.pointerId) dropJob();
  });
  page.addEventListener("pointerleave", () => { hover = null; pageIsOld = true; });

  function startJob(event, spot) {
    const finger = event.pointerId, touch = event.pointerType === "touch";
    if (step === "joints") return startPin(finger, touch, spot);
    if (isCopy(step)) {
      if (tool === "move") { switchToPartAt(spot); return; }
      return say("Tap \"Make the other one different\" to draw on this one.");
    }
    if (tool === "fill") return pourPaint(spot);
    if (tool === "move") return startMove(finger, touch, spot);

    const before = note([step]);
    if (tool === "pen" || tool === "rubber") {
      const rubber = tool === "rubber" || (event.buttons & 32) > 0;    // some pens have an eraser on the end
      const line = box.startLine(pageOf(step).brush, spot, { color, rubber, mirror: mirrorHere() });
      job = { kind: "line", finger, touch, before, line, from: spot, onlyATap: closedDemo };
    } else {
      job = { kind: tool === "sticker" ? "sticker" : "shape", shape: tool, finger, touch, before, from: spot, moved: true };
    }
    pageIsOld = true;
  }

  function continueJob() {
    if (!job || !job.moved) return;
    job.moved = false;
    if (job.kind === "shape") previewShape();
    if (job.kind === "sticker") previewSticker();
    if (job.kind === "move") moveCarried();
    if (job.kind === "pin") movePin();
    pageIsOld = true;
  }

  function liftFinger(event) {
    if (event.pointerType === "pen") lastPen = event.timeStamp;
    const known = fingers.has(event.pointerId);
    if (known && job && job.kind !== "line") continueJob();
    fingers.delete(event.pointerId);
    if (!known || !job) return;
    if (job.kind === "move" && fingers.size) return keepDraggingWithOneFinger();
    if (job.finger !== event.pointerId && job.kind !== "move") return;

    const done = job;
    if (done.kind === "line") box.endLine(pageOf(step).brush, done.line);
    if (done.kind === "sticker" && !onThePage(spotOf(event))) return dropJob();
    if (done.kind === "line" && done.onlyATap) return dropJob();      // it stopped the demo, so it leaves no dot
    job = null;
    if (done.kind === "sticker") noise("pop");
    if (done.kind === "move" && !done.reallyMoved) { switchToPartAt(done.from); return; }
    if (done.kind === "pin" && !done.reallyMoved) return;
    if (done.kind !== "move") carry = null;
    keep(done.before);
    if (done.kind === "pin") {
      pinned[done.id] = "hand";
      if (done.back && !pinned[done.back]) pinned[done.back] = "kept";
      return changed([done.id], false);
    }
    changed([step]);
    if (done.kind === "move") steadyCarry();
  }

  // Oops, that was a resting hand (or the tablet took over). Put everything back.
  function dropJob() {
    const old = job.before;
    job = null;
    for (const id in old.pages) { wipe(pageOf(id)); pageOf(id).brush.drawImage(old.pages[id], 0, 0); }
    for (const id in old.pins) Object.assign(hero.parts[id], old.pins[id]);
    carry = null;
    copyTheFronts();
    pageIsOld = true;
  }

  const onThePage = spot => spot.x > 0 && spot.y > 0 && spot.x < PAGE && spot.y < PAGE;

  // ---------- fill, shapes and stickers ----------

  const canMirror = () => step === "body" || step === "head";
  const mirrorHere = () => mirror && canMirror();

  function pourPaint(spot) {
    const before = note([step]), brush = pageOf(step).brush;
    let worked = box.fillArea(brush, spot.x, spot.y, color);
    if (worked && mirrorHere()) box.fillArea(brush, PAGE - spot.x, spot.y, color);
    if (!worked) return say("That spot is open, so the paint would spill. Close the line, then fill inside.");
    keep(before);
    noise("splash");
    changed([step]);
  }

  // Shapes and stickers start from the old page every time, so you can drag before you decide.
  function freshPage() {
    wipe(pageOf(step));
    pageOf(step).brush.drawImage(job.before.pages[step], 0, 0);
    return pageOf(step).brush;
  }

  function previewShape() {
    const to = fingers.get(job.finger) || job.from, brush = freshPage();
    let from = job.from, end = to;
    if (Math.hypot(to.x - from.x, to.y - from.y) < 10) {            // just a tap makes a middle-sized one
      from = { x: job.from.x - 42, y: job.from.y - 42 };
      end = { x: job.from.x + 42, y: job.from.y + 42 };
    }
    box.drawShape(brush, job.shape, from, end, { color, edge: EDGE_SIZES[size], mirror: mirrorHere() });
  }

  function previewSticker() {
    const spot = fingers.get(job.finger) || job.from, brush = freshPage();
    if (onThePage(spot)) box.stick(brush, sticker, spot.x, spot.y, stickerLook(spot));
  }

  function stickerLook(spot) {
    const area = areas[step];
    const onPaint = area && spot.x > area.left && spot.x < area.left + area.wide && spot.y > area.top && spot.y < area.top + area.tall;
    return { color, size: STICKER_SIZES[size], mirror: mirrorHere(), onPaint };
  }

  // ---------- moving, turning and resizing a part ----------
  // "carry" is the part you picked up. We keep the first picture of it,
  // so moving it ten times never makes it blurry.

  let carry = null;

  function pickUp() {
    if (carry && carry.id === step) return carry;
    const area = areas[step];
    if (!area) return null;
    const back = Object.keys(own).find(id => isCopy(id) && FRONT_OF[id] === step);
    const pinOf = id => ({ x: hero.parts[id].x, y: hero.parts[id].y });
    carry = { id: step, area, picture: copyPage(pageOf(step)), at: { x: 0, y: 0, turn: 0, size: 1 },
              middle: { x: area.left + area.wide / 2, y: area.top + area.tall / 2 },
              pin: isBook() ? null : pinOf(step), back, backPin: back ? pinOf(back) : null };
    return carry;
  }

  // Where does a dot of the picture end up after moving, turning and resizing?
  function carried(spot) {
    const { middle, at } = carry, x = (spot.x - middle.x) * at.size, y = (spot.y - middle.y) * at.size;
    return { x: middle.x + at.x + x * Math.cos(at.turn) - y * Math.sin(at.turn),
             y: middle.y + at.y + x * Math.sin(at.turn) + y * Math.cos(at.turn) };
  }

  // The pin may have found a better spot, so remember where that is on the first picture.
  function steadyCarry() {
    if (!carry || !carry.pin) return;
    const { middle, at } = carry, pin = hero.parts[step];
    const x = (pin.x - middle.x - at.x) / at.size, y = (pin.y - middle.y - at.y) / at.size;
    carry.pin = { x: middle.x + x * Math.cos(at.turn) + y * Math.sin(at.turn),
                  y: middle.y - x * Math.sin(at.turn) + y * Math.cos(at.turn) };
    if (!carry.back) return;
    const back = hero.parts[carry.back];
    carry.backPin = { x: back.x - pin.x + carry.pin.x, y: back.y - pin.y + carry.pin.y };
  }

  // The turn and resize dots sit outside the part, so your finger doesn't hide it.
  function moveHandles() {
    const { area, at } = carry, away = 30 * pixel() / at.size;
    const inside = spot => ({ x: clamp(spot.x, 18, PAGE - 18), y: clamp(spot.y, 18, PAGE - 18) });
    return { turn: inside(carried({ x: carry.middle.x, y: area.top - away * 1.5 })),
             size: inside(carried({ x: area.left + area.wide + away * 0.8, y: area.top + area.tall + away * 0.8 })) };
  }

  function startMove(finger, touch, spot) {
    const before = note([step]);
    let way = "drag";
    if (pickUp()) {
      const handles = moveHandles(), reach = 32 * pixel();
      if (near(spot, handles.size) < reach) way = "size";
      if (near(spot, handles.turn) < Math.min(reach, near(spot, handles.size))) way = "turn";
    }
    job = { kind: "move", way, finger, touch, before, from: spot, start: carry && { ...carry.at } };
  }

  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angleOf = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

  function twoFingers() {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.max(8, near(a, b)), turn: angleOf(a, b) };
  }

  function startPinch() {
    if (!carry) return;
    job.way = "pinch";
    job.start = { ...carry.at };
    job.pinch = twoFingers();
  }

  function keepDraggingWithOneFinger() {
    [[job.finger, job.from]] = [...fingers];
    job.way = "drag";
    job.start = carry && { ...carry.at };
  }

  function moveCarried() {
    if (!carry || !job.start) return;
    const at = carry.at, start = job.start, finger = fingers.get(job.finger) || [...fingers.values()][0];
    if (!finger) return;
    if (!job.reallyMoved && job.way !== "pinch" && near(finger, job.from) < 6 * pixel()) return;
    job.reallyMoved = true;
    const middle = { x: carry.middle.x + start.x, y: carry.middle.y + start.y };

    if (job.way === "drag") {
      at.x = start.x + finger.x - job.from.x;
      at.y = start.y + finger.y - job.from.y;
    }
    if (job.way === "turn") at.turn = start.turn + angleOf(middle, finger) - angleOf(middle, job.from);
    if (job.way === "size") at.size = clamp(start.size * near(middle, finger) / Math.max(8, near(middle, job.from)), 0.2, 4);
    if (job.way === "pinch" && fingers.size > 1) {
      const now = twoFingers(), first = job.pinch;
      at.size = clamp(start.size * now.far / first.far, 0.2, 4);
      const turn = now.turn - first.turn, grow = at.size / start.size;
      const x = (middle.x - first.x) * grow, y = (middle.y - first.y) * grow;
      at.turn = start.turn + turn;
      at.x = now.x + x * Math.cos(turn) - y * Math.sin(turn) - carry.middle.x;
      at.y = now.y + x * Math.sin(turn) + y * Math.cos(turn) - carry.middle.y;
    }
    paintCarried();
  }

  function paintCarried() {
    const { at, middle, picture } = carry, canvas = pageOf(step), brush = canvas.brush;
    wipe(canvas);
    brush.save();
    brush.imageSmoothingQuality = "high";
    brush.translate(middle.x + at.x, middle.y + at.y);
    brush.rotate(at.turn);
    brush.scale(at.size, at.size);
    brush.drawImage(picture, -middle.x, -middle.y);
    brush.restore();
    if (!carry.pin) return;
    // The pin comes along, and so does the pin of the back copy.
    const pin = carried(carry.pin);
    setPin(step, pin.x, pin.y);
    if (carry.back && !pinned[carry.back]) {
      const spot = backSpot(carry.back);
      setPin(carry.back, spot.x, spot.y);
    } else if (carry.back && pinned[carry.back] === "kept") {
      setPin(carry.back, carry.backPin.x + pin.x - carry.pin.x, carry.backPin.y + pin.y - carry.pin.y);
    }
    copyTheFronts();
  }

  // In move mode, a tap on a faded part picks that one.
  function switchToPartAt(spot) {
    if (isBook() || !onThePage(spot)) return;
    const hit = id => {
      if (!areas[id]) return false;
      const dots = pageOf(id).brush.getImageData(Math.floor(spot.x), Math.floor(spot.y), 1, 1).data;
      return dots[3] > 30;
    };
    if (!isCopy(step) && hit(step)) return;
    const found = paintOrder(hero).reverse().find(id => id !== step && hit(id));
    if (!found) return;
    noise("select");
    goTo(found);
  }

  // ---------- pins (joints) ----------
  // The yellow dot stands a little away from its pin, so your finger doesn't hide the pin.

  const PINS = {
    head:     { label: "Neck",          x: 0,   y: -44 },
    body:     { label: "Waist",         x: 0,   y: -36 },
    armFront: { label: "Shoulder",      x: 46,  y: -16 },
    armBack:  { label: "Back shoulder", x: -46, y: -34 },
    legFront: { label: "Hip",           x: 48,  y: 10 },
    legBack:  { label: "Back hip",      x: -48, y: 16 },
    extra:    { label: "Extra",         x: -62, y: 18 }
  };

  // Arms and legs show their dot on the outside. Then dots that are too close push each other away.
  function pinDots() {
    const partner = { armFront: "armBack", armBack: "armFront", legFront: "legBack", legBack: "legFront" };
    const dots = PART_LIST.map(part => part.id).filter(id => areas[id]).map(id => {
      const { [id]: pin, [partner[id]]: other } = (demo && demo.hero || hero).parts;
      const flipped = other && (id === "armFront" || id === "legFront" ? pin.x < other.x : pin.x > other.x);
      return { id, pin, x: pin.x + PINS[id].x * (flipped ? -1 : 1), y: pin.y + PINS[id].y };
    });
    const apart = 48 * pixel();
    for (let round = 0; round < 12; round++) {
      dots.forEach((a, i) => dots.slice(i + 1).forEach(b => {
        const far = near(a, b), push = (apart - far) / 2;
        if (push <= 0) return;
        const x = far ? (b.x - a.x) / far : 1, y = far ? (b.y - a.y) / far : 0;
        a.x -= x * push; a.y -= y * push;
        b.x += x * push; b.y += y * push;
      }));
      for (const dot of dots) { dot.x = clamp(dot.x, 20, PAGE - 20); dot.y = clamp(dot.y, 20, PAGE - 20); }
    }
    return dots;
  }

  function setPin(id, x, y) {
    hero.parts[id].x = Math.round(clamp(x, 0, PAGE));
    hero.parts[id].y = Math.round(clamp(y, 0, PAGE));
  }

  function startPin(finger, touch, spot) {
    const reach = 30 * pixel();             // 30 each way makes a 60 pixel target
    const close = pinDots().map(dot => ({ dot, far: Math.min(near(spot, dot), near(spot, dot.pin) + reach / 3) }))
      .filter(one => one.far < reach).sort((a, b) => a.far - b.far)[0];
    if (!close) return;
    const back = Object.keys(own).find(id => isCopy(id) && FRONT_OF[id] === close.dot.id && pinned[id] !== "hand");
    job = { kind: "pin", id: close.dot.id, back, finger, touch, from: spot, before: note([]) };
    pageIsOld = true;
  }

  function movePin() {
    const finger = fingers.get(job.finger), was = job.before.pins;
    if (!finger) return;
    if (!job.reallyMoved && near(finger, job.from) < 3 * pixel()) return;
    job.reallyMoved = true;
    setPin(job.id, was[job.id].x + finger.x - job.from.x, was[job.id].y + finger.y - job.from.y);
    const moved = hero.parts[job.id];
    if (job.back) setPin(job.back, was[job.back].x + moved.x - was[job.id].x, was[job.back].y + moved.y - was[job.id].y);
    copyTheFronts();
  }

  function putPinsBack() {
    keep(note([]));
    pinned = {};
    changed(allPages());
  }

  // ---------- smart pins ----------
  // A part finds its own pin by looking at its paint. Arms and legs hang from
  // their top, and a head turns on its neck. "pinned" remembers the pins that
  // stay put: "hand" means you dragged it, "kept" means it came with the hero.

  let pinned = {};
  const TINY = 4;                                      // we look at a copy 4 times smaller, because it is quick
  const tiny = blankPage(PAGE / TINY, PAGE / TINY);

  function placePins(ids) {
    const touched = new Set(ids);
    if (touched.has("body")) touched.add("extra");     // the extra holds on to the body
    for (const id of touched) {
      if (isCopy(id)) continue;
      if (!areas[id] && pinned[id] === "kept") delete pinned[id];
      if (!pinned[id]) movePinTo(id, smartSpot(id));
    }
    for (const back in FRONT_OF) {
      const front = FRONT_OF[back];
      if (!isCopy(back) || ![front, back, "body"].some(id => touched.has(id))) continue;
      if (!areas[front] && pinned[back] === "kept") delete pinned[back];
      if (!pinned[back]) movePinTo(back, backSpot(back));
    }
  }

  const movePinTo = (id, spot) => setPin(id, spot.x, spot.y);
  const normalSpot = id => PART_LIST.find(part => part.id === id).joint;
  const middleOf = area => ({ x: area.left + area.wide / 2, y: area.top + area.tall / 2 });
  const bodyMiddle = () => areas.body ? middleOf(areas.body) : { x: PAGE / 2, y: 244 };
  const average = (spots, side) => spots.reduce((sum, spot) => sum + spot[side], 0) / spots.length;

  function smartSpot(id) {
    const area = areas[id], normal = normalSpot(id), spots = area ? paintedSpots(id) : [];
    if (!spots.length) return normal;
    if (id === "head") return bottomMiddle(spots, area);
    if (id === "body") return isInside(spots, normal) ? normal : bottomMiddle(spots, area);
    if (id === "extra") return closestPaint(spots, bodyMiddle());
    return topMiddle(spots, area);
  }

  // Every little square with paint on it, measured on the big page.
  function paintedSpots(id) {
    wipe(tiny);
    tiny.brush.drawImage(pageOf(id), 0, 0, tiny.width, tiny.height);
    const dots = tiny.brush.getImageData(0, 0, tiny.width, tiny.height).data, spots = [];
    for (let i = 0; i * 4 < dots.length; i++) {
      if (dots[i * 4 + 3] < 40) continue;
      spots.push({ x: (i % tiny.width + 0.5) * TINY, y: (Math.floor(i / tiny.width) + 0.5) * TINY });
    }
    return spots;
  }

  function topMiddle(spots, area) {
    const slab = spots.filter(spot => spot.y <= area.top + Math.max(8, area.tall * 0.12));
    return { x: average(slab.length ? slab : spots, "x"), y: area.top + clamp(area.tall * 0.1, 5, 15) };
  }

  function bottomMiddle(spots, area) {
    const x = middleOf(area).x, below = spots.filter(spot => Math.abs(spot.x - x) <= Math.max(6, area.wide * 0.12));
    const bottom = below.length ? Math.max(...below.map(spot => spot.y)) : area.top + area.tall;
    return { x, y: bottom - clamp(area.tall * 0.08, 4, 12) };
  }

  // The closest paint, then a small step in: the middle of all the paint around it.
  function closestPaint(spots, target) {
    let best = spots[0];
    for (const spot of spots) if (near(spot, target) < near(best, target)) best = spot;
    const around = spots.filter(spot => near(spot, best) < 16);
    return { x: average(around, "x"), y: average(around, "y") };
  }

  // Is there paint on all four sides of this spot?
  function isInside(spots, { x, y }) {
    const row = spots.filter(spot => Math.abs(spot.y - y) <= TINY), column = spots.filter(spot => Math.abs(spot.x - x) <= TINY);
    return row.some(spot => spot.x <= x + 2) && row.some(spot => spot.x >= x - 2)
        && column.some(spot => spot.y <= y + 2) && column.some(spot => spot.y >= y - 2);
  }

  // The back arm hangs on the other side of the body, as far from the middle as the front one.
  function backSpot(back) {
    if (!areas[FRONT_OF[back]]) return normalSpot(back);
    const front = hero.parts[FRONT_OF[back]], x = bodyMiddle().x * 2 - front.x;
    return { x: Math.abs(x - front.x) < 24 ? front.x - 24 : x, y: front.y };
  }

  // ============================================================
  //  SHOWING THE PAGE
  // ============================================================

  let pageIsOld = true, behindIsOld = true;
  const behind = blankPage();        // all the other parts, painted once

  // Dotted lines that show where each part goes on an empty page.
  const GUIDES = {
    body(b)     { b.ellipse(200, 244, 50, 64, 0, 0, Math.PI * 2); },
    head(b)     { b.ellipse(200, 122, 66, 64, 0, 0, Math.PI * 2); },
    armFront(b) { limb(b, 228, 205, 246, 288, 15); },
    armBack(b)  { limb(b, 172, 205, 156, 288, 15); },
    legFront(b) { leg(b, 216); },
    legBack(b)  { leg(b, 184); },
    extra(b)    { b.moveTo(166, 214); b.bezierCurveTo(130, 196, 116, 262, 70, 236); b.bezierCurveTo(74, 276, 124, 290, 164, 240); b.closePath(); }
  };

  function limb(b, x1, y1, x2, y2, fat) {
    const turn = Math.atan2(y2 - y1, x2 - x1);
    b.arc(x1, y1, fat, turn + Math.PI / 2, turn - Math.PI / 2);
    b.arc(x2, y2, fat + 3, turn - Math.PI / 2, turn + Math.PI / 2);
    b.closePath();
  }

  function leg(b, x) {
    b.moveTo(x - 15, 300);
    b.arc(x, 300, 15, Math.PI, 0);
    b.lineTo(x + 15, 358);
    b.quadraticCurveTo(x + 40, 360, x + 40, 384);
    b.lineTo(x - 15, 384);
    b.closePath();
  }

  function dotted(b, id, wide, gap, paint) {
    b.save();
    b.beginPath();
    GUIDES[id](b);
    b.setLineDash([0.1, gap]);
    b.lineCap = "round";
    b.lineWidth = wide;
    b.strokeStyle = paint;
    b.stroke();
    b.restore();
  }

  function paintBehind() {
    behindIsOld = false;
    wipe(behind);
    if (isBook()) {
      const number = isPage(step) ? Number(step.slice(5)) : 0;
      if (ghost && number > 0) behind.brush.drawImage(frames[number - 1], 0, 0);
      return;
    }
    for (const id of paintOrder(hero)) if (id !== step || !isPage(step)) behind.brush.drawImage(pageOf(id), 0, 0);
  }

  function showPage() {
    pageIsOld = false;
    if (behindIsOld || step === "joints") paintBehind();
    const zoom = page.width / PAGE, dot = pixel();
    ink.setTransform(zoom, 0, 0, zoom, 0, 0);
    ink.imageSmoothingQuality = "high";
    ink.fillStyle = "#ffffff";
    ink.fillRect(0, 0, PAGE, PAGE);
    ink.fillStyle = "#e4572e";
    ink.fillRect(0, PAGE_FLOOR, PAGE, 2.5);

    ink.globalAlpha = step === "joints" ? 1 : 0.2;
    ink.drawImage(behind, 0, 0);
    ink.globalAlpha = 1;
    if (step === "joints") return showPins(dot);

    if (!isBook() && (!areas[step] || demo) && !job) {
      dotted(ink, step, 5, 13, "rgba(43, 27, 51, .38)");
      if (step === "head") showThisWay();
    }
    if (mirrorHere() && tool !== "move") showMirrorLine();
    if (demo) ink.globalAlpha = 0.2;                 // your own drawing waits while the demo plays
    ink.drawImage(pageOf(step), 0, 0);
    ink.globalAlpha = 1;
    if (demo) return showExample();
    if (isCopy(step)) return;
    if (tool === "move" && pickUp()) showMoveBox(dot);
    else if (hover && !job) showBrushSpot(dot);
  }

  // An arrow next to the empty head, because heroes look to the right.
  function showThisWay() {
    ink.beginPath();
    ink.moveTo(292, 122); ink.lineTo(336, 122);
    ink.moveTo(321, 107); ink.lineTo(337, 122); ink.lineTo(321, 137);
    ink.lineCap = ink.lineJoin = "round";
    ink.lineWidth = 6;
    ink.strokeStyle = "rgba(43, 27, 51, .38)";
    ink.stroke();
  }

  function showMirrorLine() {
    ink.save();
    ink.setLineDash([8, 8]);
    ink.strokeStyle = "#17b890";
    ink.lineWidth = 2;
    ink.beginPath();
    ink.moveTo(PAGE / 2, 0);
    ink.lineTo(PAGE / 2, PAGE);
    ink.stroke();
    ink.restore();
  }

  function showBrushSpot(dot) {
    if (tool === "sticker") {
      ink.globalAlpha = 0.55;
      box.stick(ink, sticker, hover.x, hover.y, { ...stickerLook(hover), mirror: false, onPaint: false });
      ink.globalAlpha = 1;
      return;
    }
    if (tool !== "pen" && tool !== "rubber") return;
    ink.beginPath();
    ink.arc(hover.x, hover.y, PEN_SIZES[size] * (tool === "rubber" ? 0.8 : 0.5), 0, Math.PI * 2);
    ink.lineWidth = 1.5 * dot;
    ink.strokeStyle = "rgba(43, 27, 51, .6)";
    ink.stroke();
  }

  function showMoveBox(dot) {
    const { left, top, wide, tall } = carry.area;
    const corners = [[left, top], [left + wide, top], [left + wide, top + tall], [left, top + tall]].map(([x, y]) => carried({ x, y }));
    const handles = moveHandles(), topMiddle = carried({ x: left + wide / 2, y: top });
    ink.save();
    ink.strokeStyle = "#17706a";
    ink.lineWidth = 2.5 * dot;
    ink.setLineDash([7 * dot, 6 * dot]);
    ink.beginPath();
    corners.forEach(corner => ink.lineTo(corner.x, corner.y));
    ink.closePath();
    ink.moveTo(topMiddle.x, topMiddle.y);
    ink.lineTo(handles.turn.x, handles.turn.y);
    ink.moveTo(corners[2].x, corners[2].y);
    ink.lineTo(handles.size.x, handles.size.y);
    ink.stroke();
    ink.restore();
    showDot(handles.turn, 17 * dot, dot);
    showDot(handles.size, 17 * dot, dot);
    ink.save();
    ink.strokeStyle = INK;
    ink.lineWidth = 2.6 * dot;
    ink.lineCap = ink.lineJoin = "round";
    ink.translate(handles.turn.x, handles.turn.y);        // a round arrow
    ink.scale(dot, dot);
    ink.lineWidth = 2.6;
    ink.beginPath();
    ink.arc(0, 0, 7, -2.4, 2.2);
    ink.moveTo(-9, -8); ink.lineTo(-5, -5); ink.lineTo(-10, -1);
    ink.stroke();
    ink.restore();
    ink.save();
    ink.translate(handles.size.x, handles.size.y);        // a two-way arrow
    ink.scale(dot, dot);
    ink.strokeStyle = INK;
    ink.lineWidth = 2.6;
    ink.lineCap = "round";
    ink.beginPath();
    ink.moveTo(-6, -6); ink.lineTo(6, 6);
    ink.moveTo(-6, 0); ink.lineTo(-6, -6); ink.lineTo(0, -6);
    ink.moveTo(6, 0); ink.lineTo(6, 6); ink.lineTo(0, 6);
    ink.stroke();
    ink.restore();
  }

  function showDot(spot, big, dot, paint = "#ffd23f") {
    ink.beginPath();
    ink.arc(spot.x, spot.y, big, 0, Math.PI * 2);
    ink.fillStyle = paint;
    ink.fill();
    ink.lineWidth = 3 * dot;
    ink.strokeStyle = INK;
    ink.stroke();
  }

  function showPins(dot) {
    const dots = pinDots();
    ink.lineCap = "round";
    for (const one of dots) {
      for (const [wide, paint] of [[6, "#ffffff"], [3, INK]]) {
        ink.beginPath();
        ink.moveTo(one.x, one.y);
        ink.lineTo(one.pin.x, one.pin.y);
        ink.lineWidth = wide * dot;
        ink.strokeStyle = paint;
        ink.stroke();
      }
      showDot(one.pin, 5 * dot, dot, "#e4572e");
    }
    ink.font = "bold " + 14 * dot + "px 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif";
    ink.textAlign = "center";
    ink.lineJoin = "round";
    for (const one of dots) {
      const held = (job || demo || {}).id === one.id;
      showDot(one, (held ? 21 : 16) * dot, dot, held ? "#ff8c42" : "#ffd23f");
    }
    for (const one of dots) {                         // names go last, so no dot covers them
      const down = PINS[one.id].y < -20 ? -23 * dot : 33 * dot;
      ink.lineWidth = 5 * dot;
      ink.strokeStyle = "#ffffff";
      ink.strokeText(PINS[one.id].label, one.x, one.y + down);
      ink.fillStyle = INK;
      ink.fillText(PINS[one.id].label, one.x, one.y + down);
    }
  }

  // ============================================================
  //  SHOW ME: a short demo of this step
  //  It only plays on top. Your drawing, your pins, your sliders
  //  and Undo never notice it.
  // ============================================================

  let demo = null;                  // the demo that is playing right now
  let closedDemo = false;           // did this very tap stop a demo?

  const canShow = () => !isBook() && !isCopy(step) && (step !== "joints" || hasPaint());

  function startDemo() {
    if (job || demo || !canShow()) return;
    closeSheets();
    if (step === "try") { scrollTo(0, 0); get("feel").scrollTop = 0; }
    demo = step === "joints" ? pinDemo() : step === "try" ? feelDemo() : drawingDemo();
    demo.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    get("skip").hidden = !demo.lesson;
    say(demo.words, 60);
    showButtons();
  }

  function stopDemo() {
    if (!demo) return;
    demo = null;
    get("hand").hidden = get("skip").hidden = true;
    pageIsOld = true;
    showFeel();
    showTools();
    showButtons();
    showPrompt();
  }

  // Runs for every picture. If you asked your computer for less motion, you see one still picture.
  function playDemo(t) {
    if (!demo.started) demo.started = t;
    const seconds = t - demo.started, wasDrawing = Boolean(demo.lesson);
    if (seconds > (demo.still ? 3.5 : demo.ends)) {
      stopDemo();
      if (wasDrawing && !areas[step]) say("Now it's your turn!", 3);
      return;
    }
    demo.play(demo.still ? demo.best : seconds);
    pageIsOld = true;
  }

  // Draw steps: a pencil and a paint bucket make an example.
  function drawingDemo() {
    const lesson = box.startLesson(step), ends = lesson.ends + 1.3;
    return { lesson, ends, best: lesson.ends, seeThrough: 0, words: "Watch! Then it's your turn.", play(seconds) {
      const spot = box.playLesson(lesson, seconds);
      demo.seeThrough = 0.9 * clamp((ends - seconds) / 0.4, 0, 1);
      if (!spot) { get("hand").hidden = true; return; }
      moveHand(spot.tool === "fill" ? "bucket" : "pencil", onScreen(spot), spot.color);
      if (demo.tool === spot.tool && demo.color === spot.color) return;
      Object.assign(demo, { tool: spot.tool, color: spot.color });
      showTools();                                   // the button it uses lights up
    } };
  }

  function showExample() {
    ink.globalAlpha = demo.seeThrough;
    ink.drawImage(demo.lesson.page, 0, 0);
    ink.globalAlpha = 1;
  }

  // Pins: a finger drags one dot to the belly, and a pretend hero shows what happens.
  function pinDemo() {
    const id = ["armFront", "legFront", "head", "extra", "armBack", "legBack", "body"].find(one => areas[one]);
    const pin = { ...hero.parts[id] }, home = hero.parts[id];
    const to = id === "body" ? { x: home.x, y: home.y - 70 } : bodyMiddle();
    const pretendHero = { ...hero, parts: { ...hero.parts, [id]: pin } };
    return { id, hero: pretendHero, move: "dance", ends: 6, best: 3, words: "Drag a dot, and look at your hero!", play(seconds) {
      const way = slide(seconds, [[0.8, 0], [1.8, 1], [4, 1], [5, 0]]);
      pin.x = home.x + (to.x - home.x) * way;
      pin.y = home.y + (to.y - home.y) * way;
      moveHand("finger", onScreen(pinDots().find(one => one.id === id)));
    } };
  }

  // Feel: a finger moves the first slider all the way, and then puts it back.
  function feelDemo() {
    const slider = get("feel").querySelector("input"), id = slider.dataset.feel, mine = hero.feel[id];
    const pretendHero = { ...(hasPaint() ? hero : dottedPuppet()), feel: { ...hero.feel } };
    return { hero: pretendHero, move: "run", ends: 6, best: 2.4, words: "Slide it, and look at your hero!", play(seconds) {
      const now = slide(seconds, [[0.7, mine], [1.7, 1], [2.9, 1], [3.9, 0], [4.7, 0], [5.6, mine]]);
      slider.value = now * 100;
      pretendHero.feel[id] = now;
      const edge = slider.getBoundingClientRect();
      moveHand("finger", { x: edge.left + 19 + now * (edge.width - 38), y: edge.top + edge.height / 2 });
    } };
  }

  // Goes softly from one number to the next. Each stop is [seconds, number].
  function slide(seconds, stops) {
    const next = stops.findIndex(stop => seconds < stop[0]);
    if (next < 1) return stops[next < 0 ? stops.length - 1 : 0][1];
    const [from, start] = stops[next - 1], [to, end] = stops[next], part = (seconds - from) / (to - from);
    return start + (end - start) * part * part * (3 - 2 * part);
  }

  // Where on the screen is this spot of the page?
  function onScreen(spot) {
    const edge = page.getBoundingClientRect(), zoom = page.clientWidth / PAGE;
    return { x: edge.left + page.clientLeft + spot.x * zoom, y: edge.top + page.clientTop + spot.y * zoom };
  }

  function moveHand(kind, spot, paint = INK) {
    const hand = get("hand"), { tip } = HANDS[kind], big = clamp(page.clientWidth / 5, 54, 78) / 48;
    if (hand.dataset.kind !== kind) {
      hand.dataset.kind = kind;
      hand.innerHTML = '<svg viewBox="0 0 48 48" style="left:' + -tip[0] + "px;top:" + -tip[1] + 'px">' + HANDS[kind].paint + "</svg>";
    }
    hand.hidden = false;
    hand.style.setProperty("--paint", paint);
    hand.style.transform = "translate(" + spot.x + "px, " + spot.y + "px) scale(" + (lefty ? -big : big) + ", " + big + ")";
  }

  // ============================================================
  //  THE STAGE: the whole hero, always moving
  // ============================================================

  let walked = 0, lastTime = 0;

  // A dotted hero stands in until the first line is drawn.
  let dottedHero = null;
  function dottedPuppet() {
    if (dottedHero) return dottedHero;
    dottedHero = newPuppet("Dots");
    for (const part of PART_LIST) dotted(dottedHero.parts[part.id].image.brush, part.id, 9, 18, INK);
    return dottedHero;
  }

  // Jumping and falling need some up and down, so here is a pretend jump.
  const JUMP_HIGH = 0.32;
  function pretend(what, t) {
    if (what === "jump") {
      const part = t % 1.25 / 0.95;
      if (part > 1) return { h: actor("stand", t), up: 0 };
      return { h: actor(part < 0.5 ? "jump" : "fall", t), up: Math.sin(part * Math.PI) * JUMP_HIGH };
    }
    if (what === "fall") return { h: actor("fall", t), up: 0.3 + Math.sin(t * 3) * 0.05 };
    if (what === "drill") return { h: actor("drill", t), up: 0.22 };
    return { h: actor(what, t), up: 0 };
  }

  // How far above the floor does this hero ever get? 1 is a whole page high.
  // Arms and extras can swing up over the head, so they count from their pin.
  function highest(who, spots, moves) {
    const bounce = who.feel ? who.feel.bounce : 0.5;
    let reach = 0.97;
    for (const id in spots) {
      const area = spots[id], part = who.parts && who.parts[id];
      if (!area || !part || !/^(arm|extra)/.test(id)) continue;
      const wide = Math.max(Math.abs(area.left - part.x), Math.abs(area.left + area.wide - part.x));
      const tall = Math.max(Math.abs(area.top - part.y), Math.abs(area.top + area.tall - part.y));
      reach = Math.max(reach, (PAGE_FLOOR - part.y + Math.hypot(wide, tall)) / PAGE);
    }
    const tops = { jump: JUMP_HIGH + reach * (1 + 0.16 * bounce), fall: 0.35 + reach, drill: 0.22 + reach * 1.12,
                   happy: 0.08 + 0.15 * bounce + reach, dance: 0.1 * bounce + reach, run: 0.12 * bounce + reach * (1 + 0.09 * bounce) };
    return Math.max(...moves.map(move => tops[move] || reach * 1.04));
  }

  // The biggest size where the hero never leaves the picture.
  function bestSize(who, spots, moves, wide, ground, want) {
    return Math.min(want, wide, (ground - 6) / highest(who, spots, moves));
  }

  // "tall" is how tall the whole page of the hero should be on this canvas.
  function drawActor(ctx, who, what, t, x, ground, tall) {
    const { h, up } = pretend(what, t), zoom = tall / (who.size || 64);
    ctx.save();
    ctx.fillStyle = "rgba(43, 27, 51, .25)";
    ctx.beginPath();
    ctx.ellipse(x, ground + 2, tall * 0.2 * (1 - up), tall * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, ground - up * tall);
    ctx.scale(zoom, zoom);
    drawAnyHero(ctx, who, h, t);
    ctx.restore();
  }

  function paintScene(ctx, wide, tall, ground, walk) {
    ctx.fillStyle = "#ffb38a";
    ctx.fillRect(0, 0, wide, tall);
    ctx.fillStyle = "#ffe0a6";
    ctx.beginPath();
    ctx.arc(wide * 0.8, tall * 0.24, tall * 0.1, 0, Math.PI * 2);
    ctx.fill();
    hills(ctx, wide, ground, tall * 0.42, walk * 0.25, "#f08f86");
    hills(ctx, wide, ground, tall * 0.24, walk * 0.6, "#d9688a");
    ctx.fillStyle = "#7a4a5e";
    ctx.fillRect(0, ground, wide, tall - ground);
    ctx.fillStyle = "#96637a";
    for (let x = -(walk % 90); x < wide; x += 90) ctx.fillRect(x, ground + (tall - ground) * 0.4, 44, 5);
  }

  function hills(ctx, wide, ground, big, walk, paint) {
    const apart = big * 1.7;
    ctx.fillStyle = paint;
    ctx.beginPath();
    for (let x = -(walk % apart) - apart; x < wide + apart; x += apart) {
      ctx.moveTo(x + big, ground);
      ctx.ellipse(x, ground, big, big * 0.8, 0, Math.PI, 0);
    }
    ctx.fill();
  }

  function whatNow(t) {
    return demo && demo.move || action || SHOW[Math.floor((t - showFrom) / 2.3) % SHOW.length];
  }

  function showStage(t) {
    const zoom = screenDots(), wide = stage.width / zoom, tall = stage.height / zoom, ground = tall * 0.84;
    const what = whatNow(t);
    if (what === "run") walked += Math.min(0.05, t - lastTime) * tall * 1.1;
    lastTime = t;
    show.setTransform(zoom, 0, 0, zoom, 0, 0);
    paintScene(show, wide, tall, ground, walked);
    const drawn = hasPaint() || (job && job.kind !== "pin");
    const who = demo && demo.hero || (drawn ? hero : dottedPuppet()), everyMove = step === "try";
    const size = bestSize(who, drawn ? areas : {}, everyMove ? Object.keys(ACTIONS) : SHOW, wide * (everyMove ? 0.68 : 0.8), ground, tall * 0.72);
    drawActor(show, who, what, t, wide / 2, ground, size);
  }

  const screenDots = () => Math.min(2, window.devicePixelRatio || 1);

  // ============================================================
  //  STEPS AND THE ROW OF PARTS
  // ============================================================

  function railSteps() {
    return isBook() ? [...allPages(), "try"] : Object.keys(STEPS);
  }

  function icon(name, className = "") {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" class="' + className + '">' + ICONS[name] + "</svg>";
  }

  function buildRail() {
    get("rail").replaceChildren(...railSteps().map(id => {
      const button = document.createElement("button");
      button.dataset.step = id;
      if (isPage(id)) {
        const small = document.createElement("canvas");
        small.width = 112;
        small.height = 84;
        button.append(small);
      } else {
        button.innerHTML = icon(id);
      }
      button.append(isBook() && isPage(id) ? frameName(id) : STEPS[id].label);
      button.insertAdjacentHTML("beforeend", icon("tick", "tick"));
      button.onclick = () => goTo(id);
      return button;
    }));
    showRail();
  }

  function showRail() {
    for (const button of get("rail").children) {
      const id = button.dataset.step, small = button.querySelector("canvas"), area = areas[id];
      button.classList.toggle("on", id === step);
      button.querySelector(".tick").style.display = isPage(id) && area ? "" : "none";
      if (!small) continue;
      const brush = small.getContext("2d");
      brush.clearRect(0, 0, small.width, small.height);
      if (!area) continue;
      const zoom = Math.min(108 / area.wide, 80 / area.tall, 1);
      brush.imageSmoothingQuality = "high";
      brush.drawImage(pageOf(id), area.left, area.top, area.wide, area.tall,
                      56 - area.wide * zoom / 2, 42 - area.tall * zoom / 2, area.wide * zoom, area.tall * zoom);
    }
  }

  function goTo(id, quietly) {
    if (job) return;
    stopDemo();
    finishTyping();
    if (!quietly && id !== step && areas[step] && !finished.has(step)) {
      finished.add(step);
      noise("paper");
    }
    step = id;
    carry = null;
    hover = null;
    closeSheets();
    behindIsOld = pageIsOld = true;
    get("studio").dataset.step = isPage(id) ? "page" : id;
    (id === "try" ? get("tryStage") : get("stageSpot")).append(stage);
    if (id !== "try") action = null;
    showPrompt();
    showRail();
    showButtons();
    const mine = get("rail").querySelector(".on");
    if (mine && mine.scrollIntoView) mine.scrollIntoView({ block: "nearest", inline: "center" });
    scrollTo(0, 0);   // on a phone the Try it page is long: always start at the hero
    fitEverything();
  }

  function goNext() {
    const steps = railSteps();
    goTo(isBook() ? steps[Math.min(steps.length - 1, steps.indexOf(step) + 1)] : STEPS[step].next || "try");
  }

  function backOf(id) { return Object.keys(FRONT_OF).find(back => FRONT_OF[back] === id) || (FRONT_OF[id] ? id : null); }

  function makeOtherDifferent() {
    const back = isBook() ? null : backOf(step);
    if (!back) return;
    keep(note([back]));
    own[back] = !own[back];
    carry = null;
    changed([back]);
    if (own[back]) { goTo(back); say("Now change this one any way you like."); }
    else { showPrompt(); say("Back to matching. It copies the front one again."); }
  }

  function startOver() {
    if (!isPage(step) || isCopy(step)) return;
    keep(note([step]));
    wipe(pageOf(step));
    carry = null;
    changed([step]);
    say("Fresh page! Undo brings the old one back.");
  }

  function copyFrameBefore() {
    const number = Number(step.slice(5));
    if (!number) return;
    keep(note([step]));
    wipe(pageOf(step));
    pageOf(step).brush.drawImage(frames[number - 1], 0, 0);
    carry = null;
    changed([step]);
    say("Copied! Now move the arms and legs a little.");
  }

  // Only changes words that are different. Safari loses a tap if its button gets new words halfway.
  function setWords(button, words) { if (button.textContent !== words) button.textContent = words; }

  // Which buttons are awake right now?
  function showButtons() {
    if (!hero) return;
    const onPage = isPage(step), back = isBook() ? null : backOf(step);
    // Next turns yellow when this step has enough. Until then, Show me is the yellow one.
    const enough = isBook() || !onPage || step === "extra" || Boolean(areas[step]) || isCopy(step);
    get("next").classList.toggle("ready", enough);
    for (const one of all(".showMe")) {
      one.hidden = !canShow();
      one.classList.toggle("on", Boolean(demo) || !enough);
      setWords(one.querySelector("span"), demo ? "Stop" : "Show me");
    }
    get("undo").disabled = !past.length;
    get("redo").disabled = !future.length;
    setWords(get("next"), !isBook() && step === "extra" ? "Next: pins" : step === "joints" ? "Next: try it" : "Next");
    get("other").hidden = !back;
    if (back) setWords(get("other"), own[back] ? "Make them match again" : "Make the other one different");
    get("inFront").hidden = isBook() || step !== "extra";
    setWords(get("inFront"), hero.extraInFront ? "Put it behind" : "Put it in front");
    get("copyBefore").hidden = !isBook() || step === "frame0";
    get("ghost").hidden = !isBook() || step === "frame0";
    get("ideaHere").hidden = isBook() || step !== "body";
    get("again").hidden = !onPage || isCopy(step);
    setWords(get("again"), isBook() ? "Start this picture over" : "Start this part over");
    get("mirror").disabled = !canMirror();
    setWords(get("mirror"), "Mirror: " + (mirrorHere() ? "on" : "off"));
    get("mirror").classList.toggle("on", mirrorHere());
    page.style.cursor = tool === "move" || step === "joints" ? "grab" : "crosshair";
  }

  // ============================================================
  //  TOOLS, COLORS AND SHEETS
  // ============================================================

  function pickTool(name) {
    tool = name;
    carry = null;
    pageIsOld = true;
    closeSheets();
    showTools();
    if (name === "sticker") openStickers();
    if (name === "move") say("Drag to move. The dots turn it and make it bigger. Tap another part to pick it.");
    showButtons();
  }

  // Lights up the tool and the color you picked. While a demo plays, it lights up what the demo uses.
  function showTools() {
    const { tool: name, color: hex } = demo && demo.tool ? demo : { tool, color };
    all("[data-tool]").forEach(button => button.classList.toggle("on", button.dataset.tool === name));
    all("#colors button").forEach(button => button.classList.toggle("on", button.dataset.color === hex));
  }

  function pickSize(number) {
    size = number;
    all("[data-size]").forEach(button => button.classList.toggle("on", Number(button.dataset.size) === number));
  }

  function pickColor(hex) {
    color = hex;
    showTools();
    if (tool === "rubber" || tool === "move") pickTool("pen");
    if (!get("stickerSheet").hidden) paintStickers();
  }

  function colorButton(hex, click) {
    const button = document.createElement("button");
    button.style.background = hex;
    button.dataset.color = hex;
    button.setAttribute("aria-label", "Color " + hex);
    button.onclick = click;
    return button;
  }

  function closeSheets() { all(".sheet").forEach(sheet => { sheet.hidden = true; }); }

  function openStickers() {
    get("stickerSheet").hidden = false;
    paintStickers();
  }

  function paintStickers() {
    [...get("stickers").children].forEach((button, number) => {
      const one = box.STICKERS[number], small = button.firstChild, brush = small.getContext("2d");
      button.classList.toggle("on", one === sticker);
      brush.setTransform(1, 0, 0, 1, 0, 0);
      brush.clearRect(0, 0, 120, 120);
      box.stick(brush, one, 60, 60, { color: color === "#ffffff" && one.hugs ? "#8d99a6" : color, size: 108 });
    });
  }

  function buildStickers() {
    for (const one of box.STICKERS) {
      const button = document.createElement("button"), small = document.createElement("canvas");
      small.width = small.height = 120;
      button.append(small);
      button.setAttribute("aria-label", one.name);
      button.title = one.name;
      button.onclick = () => { sticker = one; closeSheets(); say("Press on the page, drag to the right spot, and let go."); };
      get("stickers").append(button);
    }
  }

  // ---------- swap a color on the whole hero ----------

  let swapFrom = null;

  function openSwap() {
    closeSheets();
    if (!hasPaint()) return say("Paint something first, then you can swap its colors.");
    get("swapSheet").hidden = false;
    swapFrom = null;
    showSwapColors();
  }

  function showSwapColors() {
    const pages = allPages().filter(id => !isCopy(id)).map(pageOf);
    get("swapFrom").replaceChildren(...box.findColors(pages).map(hex => colorButton(hex, event => {
      swapFrom = hex;
      for (const other of get("swapFrom").children) other.classList.toggle("on", other === event.currentTarget);
    })));
  }

  function swapInto(hex) {
    if (!swapFrom) return say("First tap the color that should change.");
    const ids = allPages().filter(id => !isCopy(id)), before = note(ids);
    const swapped = ids.filter(id => box.swapColor(pageOf(id), swapFrom, hex));
    for (const id of ids) if (!swapped.includes(id)) delete before.pages[id];
    if (!swapped.length || hex === swapFrom) return;
    keep(before);
    carry = null;
    changed(swapped);
    swapFrom = null;
    showSwapColors();
  }

  // ============================================================
  //  HOW IT FEELS, AND WHAT IT IS CALLED
  // ============================================================

  let sliding = false;

  function buildFeel() {
    const sliders = FEELS.map(feel => {
      const label = document.createElement("label");
      label.innerHTML = "<b>" + feel.label + "</b><input type='range' min='0' max='100'><i>" + feel.low + "</i><i>" + feel.high + "</i>";
      const slider = label.querySelector("input");
      slider.dataset.feel = feel.id;
      slider.oninput = () => {
        if (!sliding) keep(note([]));
        sliding = true;
        hero.feel[feel.id] = slider.value / 100;
        if (!action || action === "stand") pickAction("run");
      };
      slider.onchange = () => { sliding = false; changed([]); };
      return label;
    });
    get("feel").prepend(...sliders);
    for (const mood in MOODS) {
      const button = document.createElement("button");
      button.textContent = mood;
      button.onclick = () => setFeel(MOODS[mood]);
      get("moods").append(button);
    }
  }

  function showFeel() {
    all("[data-feel]").forEach(slider => { slider.value = hero.feel[slider.dataset.feel] * 100; });
  }

  function setFeel(feel) {
    keep(note([]));
    hero.feel = { ...feel };
    if (!action || action === "stand") pickAction("run");
    showFeel();
    changed([]);
  }

  function mixItUp() {
    const feel = {};
    for (const one of FEELS) feel[one.id] = Math.round(Math.random() * 100) / 100;
    setFeel(feel);
  }

  function pickAction(name) {
    action = name;
    [...get("actions").children].forEach(button => button.classList.toggle("on", button.dataset.action === name));
  }

  let ideaName = "";
  function giveIdea() {
    const idea = pick(WHO) + " " + pick(TWIST) + ".";
    let name = pick(FIRST_NAMES) + " " + pick(LAST_NAMES);
    if (step === "try") get("ideaText").textContent = idea + " Or maybe " + name + "?";
    else say(idea + " It could be called " + name + ".", 12);
    // Only fill in the name if nobody typed one yet.
    if (/^Hero \d+$/.test(hero.name) || hero.name === ideaName) { rename(name); ideaName = name; }
  }

  // Some tablets keep the name box open, so check it before leaving.
  function finishTyping() { if (hero && step === "try") rename(get("name").value); }

  function rename(name) {
    name = name.trim().slice(0, 20);
    if (name && name !== hero.name) { keep(note([])); hero.name = name; changed([]); }
    get("name").value = hero.name;
  }

  // ============================================================
  //  SAVING: by itself, after every line
  // ============================================================

  let needsSaving = false, saveTimer = 0, warnedAt = -99999;
  let needsPacking = new Set(), packedPages = {};    // only pack the pages that changed

  function saveSoon() {
    needsSaving = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 900);
  }

  function saveNow() {
    clearTimeout(saveTimer);
    if (!hero || !needsSaving) return true;
    if (job) { saveSoon(); return true; }             // never in the middle of a line
    if (!hasPaint() && !HeroShelf.all().some(one => one.id === hero.id)) return true;
    const packed = packQuickly(), shelf = HeroShelf.read();
    const spot = shelf.heroes.findIndex(one => one.id === hero.id);
    if (spot < 0) shelf.heroes.push(packed); else shelf.heroes[spot] = packed;
    if (HeroShelf.write(shelf)) { needsSaving = false; return true; }
    if (performance.now() - warnedAt > 60000) {
      warnedAt = performance.now();
      say("I can't save by myself right now. Go to Try it and tap Save file to keep your hero safe.", 9);
    }
    return false;
  }

  // packHero does the real work. Pages that did not change come from last time.
  const oneDot = blankPage(1, 1);
  function packQuickly() {
    if (isBook()) return packHero(hero);
    const parts = {};
    for (const id in hero.parts) {
      const { x, y, image } = hero.parts[id];
      parts[id] = { x, y, left: 0, top: 0, image: needsPacking.has(id) ? image : oneDot };
    }
    const packed = packHero({ ...hero, parts });
    for (const id in packed.parts) {
      const { png, left, top } = packed.parts[id];
      if (needsPacking.has(id)) packedPages[id] = png ? { png, left, top } : {};
      else Object.assign(packed.parts[id], packedPages[id]);
    }
    needsPacking.clear();
    return { ...packed, pinned: { ...pinned } };       // so your own pins are still yours tomorrow
  }

  function playAsMyHero() {
    finishTyping();
    if (!hasPaint()) return say("Draw a part first, then your hero can play!");
    const saved = HeroShelf.save(hero);
    needsSaving = true;                               // once more, to add which pins are yours
    if (saved && saveNow() && HeroShelf.choose(hero.id)) location.href = "index.html";
    else say("There is no room to save your hero. Delete an old one in All heroes, or tap Save file.", 9);
  }

  function saveFile() {
    finishTyping();
    if (!hasPaint()) return say("Draw something first!");
    const link = document.createElement("a");
    const words = hero.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    link.download = (words || "my-hero") + ".json";
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ ...packHero(hero), pinned })], { type: "application/json" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    say("Saved " + link.download + ". Open file brings it back.");
  }

  // ---------- opening files ----------

  async function openFile(file) {
    try {
      const isPicture = /^image/.test(file.type) || /\.png$/i.test(file.name);
      const made = isPicture ? await bookFromFile(file) : await unpackHero(checkPacked(JSON.parse(await file.text())));
      openHero(made, "try");
      saveSoon();
      say(made.name + " is here!");
    } catch (error) {
      say(error.kind || "That file did not open. Try a hero file you saved here, or a PNG with 5 or 8 squares in a row.");
    }
  }

  async function bookFromFile(file) {
    const address = URL.createObjectURL(file);
    try { return await bookFromPicture(address, file.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ")); }
    finally { URL.revokeObjectURL(address); }
  }

  async function bookFromPicture(address, name) {
    const strip = await pictureToPage(address), howMany = strip.width / strip.height;
    if (Math.abs(howMany - 5) > 0.05 && Math.abs(howMany - 8) > 0.05) {
      throw Object.assign(new Error("wrong shape"), { kind: "That picture needs to be 5 or 8 squares in a row." });
    }
    return { id: newId(), name: name.slice(0, 20) || "My hero", kind: "flipbook", size: 64, extraInFront: false,
             feel: { ...NORMAL_FEEL }, stats: { ...NORMAL_STATS }, strip };
  }

  // Files can be broken or silly, so only keep what a hero really needs.
  function checkPacked(file) {
    const number = (value, normal, low, high) => Number.isFinite(value) ? clamp(value, low, high) : normal;
    const picture = value => typeof value === "string" && value.startsWith("data:image/png");
    const clean = { id: newId(), name: String(file.name || "My hero").slice(0, 20), kind: file.kind,
                    size: number(file.size, 64, 32, 128), extraInFront: Boolean(file.extraInFront), feel: {}, stats: {} };
    for (const id in NORMAL_FEEL) clean.feel[id] = number(file.feel && file.feel[id], 0.5, 0, 1);
    for (const id in NORMAL_STATS) clean.stats[id] = number(file.stats && file.stats[id], 1, 0.5, 2);
    if (file.kind === "flipbook" && picture(file.strip)) return { ...clean, strip: file.strip };
    if (file.kind !== "puppet" || !file.parts) throw new Error("not a hero");
    clean.parts = {};
    for (const part of PART_LIST) {
      const saved = file.parts[part.id] || {};
      clean.parts[part.id] = { x: number(saved.x, part.joint.x, 0, PAGE), y: number(saved.y, part.joint.y, 0, PAGE) };
      if (picture(saved.png)) {
        Object.assign(clean.parts[part.id], { png: saved.png, left: number(saved.left, 0, -PAGE, PAGE), top: number(saved.top, 0, -PAGE, PAGE) });
      }
    }
    if (file.pinned) {
      clean.pinned = {};
      for (const part of PART_LIST) if (["hand", "kept"].includes(file.pinned[part.id])) clean.pinned[part.id] = file.pinned[part.id];
    }
    return clean;
  }

  // The drawing page used to work another way. Bring that old hero along, one time only.
  async function bringOldHero() {
    const old = read("brinco-hero") || read("brinco-boxes");
    if (!old || read("brinco-old-hero-moved")) return;
    try {
      const book = await bookFromPicture(old, "My first hero");
      if (HeroShelf.save(book)) write("brinco-old-hero-moved", "yes");
    } catch (error) { /* it was not a picture we know */ }
  }

  // ============================================================
  //  DRAW EVERY FRAME: turn the puppet into 8 pictures
  // ============================================================

  function drawEveryFrame() {
    finishTyping();
    if (!hasPaint()) return say("Draw your puppet first. Then you can redraw every picture.");
    needsSaving = true;
    if (!saveNow()) return;
    const book = bakePuppet();
    openHero(book, "frame0");
    saveSoon();
    say("Eight pictures, ready to redraw. Your puppet is safe in All heroes.", 8);
  }

  function bakePuppet() {
    const oneTurn = 1.35 - 0.7 * hero.feel.steps;       // see poseRun in puppet.js
    const running = part => ({ ...actor("run", 0), run: (0.5 + part * Math.PI / 2) / oneTurn });
    const poses = [actor("stand", 0), running(0), running(1), running(2), running(3), actor("jump", 0), actor("fall", 0), actor("spin", 0)];

    // Paint on extra big pages first, in case a hat or an arm sticks out.
    const middle = PAGE, floor = PAGE * 1.5;
    const bigPages = poses.map(pose => {
      const big = blankPage(PAGE * 2, PAGE * 2);
      drawPuppet(big.brush, { ...hero, size: PAGE }, { ...pose, x: middle, y: floor }, 0);
      return big;
    });
    let fit = 1;
    for (const area of bigPages.map(paintedArea)) {
      if (!area) continue;
      const side = Math.max(middle - area.left, area.left + area.wide - middle), up = floor - area.top;
      fit = Math.min(fit, (PAGE / 2 - 3) / side, (PAGE_FLOOR - 3) / up);
    }
    fit = Math.max(0.5, fit);

    const strip = blankPage(PAGE * poses.length, PAGE);
    bigPages.forEach((big, i) => {
      strip.brush.save();
      strip.brush.beginPath();
      strip.brush.rect(i * PAGE, 0, PAGE, PAGE);
      strip.brush.clip();
      strip.brush.imageSmoothingQuality = "high";
      strip.brush.drawImage(big, i * PAGE + PAGE / 2 - middle * fit, PAGE_FLOOR - floor * fit, big.width * fit, big.height * fit);
      strip.brush.restore();
    });
    return { id: newId(), name: (hero.name.slice(0, 11) + " flipbook"), kind: "flipbook", size: Math.round((hero.size || 64) / fit),
             extraInFront: false, feel: { ...hero.feel }, stats: { ...hero.stats }, strip };
  }

  // ============================================================
  //  THE FIRST PAGE, REMIX AND MY HEROES
  // ============================================================

  let previews = [];           // little stages: { canvas, who, action, scene }
  const openedHeroes = {};     // saved heroes that are unpacked already
  const presets = () => typeof HEROES === "undefined" ? [] : HEROES;

  function showScreen(name) {
    screen = name;
    for (const id of ["start", "pick", "studio"]) get(id).hidden = id !== name;
    if (name !== "studio") previews = [];
    scrollTo(0, 0);
  }

  function goHome() {
    finishTyping();
    if (hero && !saveNow()) {
      if (!confirm("This hero is not saved yet. Leave anyway? (Stay, then tap Save file on Try it, to keep it.)")) return;
    }
    if (hero) delete openedHeroes[hero.id];
    clearTimeout(sayTimer);
    clearTimeout(saveTimer);
    hero = frames = null;
    showStart();
  }

  function showStart() {
    showScreen("start");
    get("start").querySelector(".say").textContent = "Draw each body part once. Then your hero runs, jumps and dances by itself.";
    const [mine, me, remix, saved] = all("#choices canvas");
    previews = [
      { canvas: mine, who: dottedPuppet(), action: "happy" },
      { canvas: me, who: Me.hero(Me.look() || Me.start(), "me-card"), action: "happy" },      // you, if you made yourself already
      { canvas: remix, list: presets(), action: "run" },
      { canvas: saved, packed: HeroShelf.all().slice(-1)[0], action: "dance" }
    ];
    unpackPreviews();
    fitEverything();
  }

  function showRemix() {
    showScreen("pick");
    get("pickTitle").textContent = "Remix a hero";
    get("pickOpen").hidden = true;
    get("pickText").textContent = presets().length ? "Pick one. You get your own copy, so change anything you like."
                                                   : "No ready-made heroes here yet. Go back and draw your own!";
    get("heroes").replaceChildren(...presets().map(preset => {
      const card = heroCard({ preset, action: "stand" }, preset.name, preset.about);
      card.querySelector("div").append(button("Remix me", () => openHero(copyOfHero(buildPreset(preset), "My " + preset.name), "body"), "main"));
      card.querySelector(".main").style.gridColumn = "1 / -1";
      return card;
    }));
    fitEverything();
  }

  function showMine() {
    showScreen("pick");
    const shelf = HeroShelf.read();
    get("pickTitle").textContent = "My heroes";
    get("pickOpen").hidden = false;
    get("pickText").textContent = shelf.heroes.length ? "Everything you made is here." : "No heroes yet. Go back and draw one, or open a file you saved.";
    get("heroes").replaceChildren(...shelf.heroes.map(packed => {
      const card = heroCard({ packed, action: "stand" }, packed.name, packed.id === shelf.chosen ? "Playing in the game now" : "");
      card.querySelector("div").append(
        button("Play", () => playSaved(packed.id), "main"),
        button("Change", () => changeSaved(packed)),
        button("Copy", () => copySaved(packed)),
        button("Delete", () => deleteSaved(packed)));
      return card;
    }));
    unpackPreviews();
    fitEverything();
  }

  function heroCard(preview, name, about) {
    const card = document.createElement("article"), canvas = document.createElement("canvas");
    const title = document.createElement("h3"), text = document.createElement("p");
    title.textContent = name;
    text.textContent = about || "";
    text.hidden = !about;
    card.append(canvas, title, text, document.createElement("div"));
    canvas.addEventListener("pointerenter", () => { preview.action = "dance"; });
    canvas.addEventListener("pointerleave", () => { preview.action = "stand"; });
    previews.push(Object.assign(preview, { canvas, scene: true }));
    return card;
  }

  function button(words, click, className = "") {
    const made = document.createElement("button");
    made.textContent = words;
    made.className = className;
    made.onclick = click;
    return made;
  }

  async function unpackPreviews() {
    for (const preview of [...previews]) if (preview.packed) preview.who = await openSaved(preview.packed);
  }

  async function openSaved(packed) {
    if (!openedHeroes[packed.id]) {
      try { openedHeroes[packed.id] = await unpackHero(packed); } catch (error) { return null; }
    }
    return openedHeroes[packed.id];
  }

  // Looking for paint takes a moment, so each hero on a shelf is only looked at once.
  const seenPaint = new WeakMap();
  function paintOf(who) {
    if (!who.parts) return {};
    if (!seenPaint.has(who)) {
      const found = {};
      for (const id in who.parts) if (/^(arm|extra)/.test(id)) found[id] = paintedArea(who.parts[id].image);
      seenPaint.set(who, found);
    }
    return seenPaint.get(who);
  }

  function drawPreviews(t) {
    let builtOne = false;                    // building a ready-made hero takes a moment, so one at a time
    const zoom = screenDots();
    for (const preview of previews) {
      if (preview.list && preview.list.length) preview.preset = preview.list[Math.floor(t / 3) % preview.list.length];
      if (preview.preset && preview.preset !== preview.builtFrom && !builtOne) {
        builtOne = true;
        preview.builtFrom = preview.preset;
        try { preview.who = buildPreset(preview.preset); } catch (error) { console.warn("This hero has a mistake: " + preview.preset.id, error); }
      }
      const edge = preview.canvas.getBoundingClientRect();
      if (edge.bottom < 0 || edge.top > innerHeight) continue;
      const ctx = preview.canvas.getContext("2d"), wide = preview.canvas.width / zoom, tall = preview.canvas.height / zoom;
      const ground = preview.scene ? tall * 0.86 : tall * 0.94;
      ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
      ctx.clearRect(0, 0, wide, tall);
      if (preview.scene) paintScene(ctx, wide, tall, ground, 40);
      if (!preview.who && !preview.preset && !preview.packed) preview.who = dottedPuppet();
      if (!preview.who) continue;
      const tallest = bestSize(preview.who, paintOf(preview.who), ["stand", preview.scene ? "dance" : preview.action], wide * 0.9, ground, tall * 0.82);
      drawActor(ctx, preview.who, preview.action, t, wide / 2, ground, tallest);
    }
  }

  // ---------- the buttons under a saved hero ----------

  function playSaved(id) {
    if (HeroShelf.choose(id)) location.href = "index.html";
    else say("This browser won't let me save your pick. Try the game's hero page.");
  }

  async function changeSaved(packed) {
    const saved = await openSaved(packed);
    if (!saved) return say("Oh no, this one did not open. Its file may be broken.");
    delete openedHeroes[packed.id];
    openHero(saved, saved.kind === "flipbook" ? "frame0" : "body");
  }

  function copySaved(packed) {
    const shelf = HeroShelf.read(), spot = shelf.heroes.findIndex(one => one.id === packed.id);
    const copy = { ...packed, id: newId(), name: packed.name.slice(0, 18) + " 2" };
    shelf.heroes.splice(spot + 1, 0, copy);
    const worked = HeroShelf.write(shelf);
    showMine();
    if (!worked) say("There is no room for a copy. Delete one you don't need first.");
  }

  let gone = null, goneTimer = 0;
  function deleteSaved(packed) {
    const shelf = HeroShelf.read();
    gone = { packed, spot: shelf.heroes.findIndex(one => one.id === packed.id), wasChosen: shelf.chosen === packed.id };
    HeroShelf.remove(packed.id);
    showMine();
    get("goneText").textContent = packed.name + " is gone.";
    get("gone").hidden = false;
    clearTimeout(goneTimer);
    goneTimer = setTimeout(() => { gone = null; get("gone").hidden = true; }, SECONDS_TO_CHANGE_YOUR_MIND * 1000);
  }

  function bringBack() {
    clearTimeout(goneTimer);
    get("gone").hidden = true;
    if (!gone) return;
    const shelf = HeroShelf.read();
    shelf.heroes.splice(Math.max(0, gone.spot), 0, gone.packed);
    if (gone.wasChosen) shelf.chosen = gone.packed.id;
    const worked = HeroShelf.write(shelf);
    gone = null;
    if (screen !== "studio") showMine();
    if (!worked) say("I could not bring it back. The browser is out of room.");
  }

  // ============================================================
  //  FITTING THE SCREEN
  // ============================================================

  function fitCanvas(canvas, wide, tall) {
    const zoom = screenDots(), w = Math.max(1, Math.round(wide * zoom)), h = Math.max(1, Math.round(tall * zoom));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }

  function fitEverything() {
    if (screen !== "studio") {
      for (const { canvas } of previews) fitCanvas(canvas, canvas.clientWidth, canvas.clientHeight);
      return;
    }
    const room = get("paper");
    if (room.clientWidth) {
      const side = Math.max(200, Math.floor(Math.min(room.clientWidth, room.clientHeight)));
      page.style.width = page.style.height = side + "px";
      fitCanvas(page, side - 8, side - 8);
      get("skip").style.left = (room.clientWidth - side) / 2 + 12 + "px";       // in the empty corner of the page
      get("skip").style.bottom = (room.clientHeight - side) / 2 + 14 + "px";
    }
    fitCanvas(stage, stage.clientWidth, stage.clientHeight);
    pageIsOld = true;
  }

  // ============================================================
  //  BUTTONS
  // ============================================================

  function showLefty() {
    document.body.classList.toggle("lefty", lefty);
    all(".leftyButton").forEach(one => { one.textContent = "Lefty: " + (lefty ? "on" : "off"); one.classList.toggle("on", lefty); });
  }

  function showMute() { if (window.Sound) get("mute").textContent = Sound.muted ? "Sound is off" : "Sound is on"; }

  function wireButtons() {
    all("svg[data-icon]").forEach(svg => { svg.setAttribute("viewBox", "0 0 24 24"); svg.innerHTML = ICONS[svg.dataset.icon]; });
    all("[data-tool]").forEach(one => { one.onclick = () => pickTool(one.dataset.tool); });
    all("[data-size]").forEach(one => { one.onclick = () => pickSize(Number(one.dataset.size)); });
    for (const hex of box.COLORS) {
      get("colors").append(colorButton(hex, () => pickColor(hex)));
      get("swapTo").append(colorButton(hex, () => swapInto(hex)));
    }
    for (const name in ACTIONS) {
      const one = button(ACTIONS[name], () => pickAction(name));
      one.dataset.action = name;
      get("actions").append(one);
    }

    const clicks = {
      chooseNew: startNewHero, chooseMe: () => { location.href = "index.html#make-me"; }, chooseRemix: showRemix, chooseMine: showMine, pickBack: showStart, bringBack,
      home: goHome, undo: () => timeTravel(past, future), redo: () => timeTravel(future, past),
      next: goNext, other: makeOtherDifferent, again: startOver, copyBefore: copyFrameBefore,
      swap: openSwap, mixUp: mixItUp, pinsBack: putPinsBack, play: playAsMyHero, saveFile, everyFrame: drawEveryFrame,
      mirror: () => { mirror = !mirror; showButtons(); pageIsOld = true; },
      ghost: () => {
        ghost = !ghost;
        get("ghost").textContent = "Ghost: " + (ghost ? "on" : "off");
        get("ghost").classList.toggle("on", ghost);
        behindIsOld = pageIsOld = true;
      },
      inFront: () => { keep(note([])); hero.extraInFront = !hero.extraInFront; changed([]); },
      mute: () => { if (window.Sound) Sound.toggleMute(); showMute(); }
    };
    for (const id in clicks) get(id).onclick = clicks[id];
    all(".idea").forEach(one => { one.onclick = giveIdea; });
    all(".showMe").forEach(one => { one.onclick = () => { if (demo) stopDemo(); else startDemo(); }; });
    all(".closeSheet").forEach(one => { one.onclick = closeSheets; });
    all(".toGame").forEach(one => { one.onclick = () => { location.href = "index.html"; }; });
    all(".leftyButton").forEach(one => { one.onclick = () => { lefty = !lefty; write("brinco-lefty", lefty ? "yes" : "no"); showLefty(); fitEverything(); }; });
    all(".open").forEach(one => { one.onchange = () => { if (one.files[0]) openFile(one.files[0]); one.value = ""; }; });

    get("mix").oninput = event => pickColor(event.target.value);
    get("name").onchange = event => rename(event.target.value);
    get("name").onkeydown = event => { if (event.key === "Enter") event.target.blur(); };
    stage.onclick = () => {
      if (step === "try") return;
      const t = performance.now() / 1000;             // jump ahead to the next move
      showFrom -= 2.3 - (t - showFrom) % 2.3;
      noise("select");
    };
  }

  // While one hand is drawing, the other hand can't press buttons by accident.
  document.addEventListener("click", event => { if (job) { event.stopPropagation(); event.preventDefault(); } }, true);

  // A little click for every button that did not make its own sound.
  document.addEventListener("click", event => {
    if (event.target.closest("button, label.button") && performance.now() - lastNoise > 80) noise("select");
  });
  // A tap anywhere stops the demo. The Show me button does that by itself.
  const onShowMe = event => Boolean(event.target.closest && event.target.closest(".showMe"));
  document.addEventListener("pointerdown", event => {
    if (window.Sound) Sound.unlock();
    closedDemo = Boolean(demo) && !onShowMe(event);
    if (closedDemo) stopDemo();
  }, true);
  addEventListener("keydown", event => {
    if (window.Sound) Sound.unlock();
    if (event.key === "Escape" || !onShowMe(event)) stopDemo();
    if (screen !== "studio" || event.target === get("name") || !(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    if (key === "y" || event.shiftKey) timeTravel(future, past); else timeTravel(past, future);
  });
  addEventListener("contextmenu", event => { if (event.target !== get("name")) event.preventDefault(); });
  addEventListener("resize", fitEverything);
  addEventListener("pagehide", saveNow);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveNow();
    if (window.Sound) Sound.setPaused(document.hidden);
  });

  // ============================================================
  //  GO!
  // ============================================================

  function everyFrame(now) {
    const t = now / 1000;
    if (screen === "studio") {
      continueJob();
      if (demo) playDemo(t);
      if (pageIsOld && step !== "try") showPage();
      showStage(t);
    } else {
      drawPreviews(t);
    }
    requestAnimationFrame(everyFrame);
  }

  lefty = read("brinco-lefty") === "yes";
  buildStickers();
  buildFeel();
  wireButtons();
  pickSize(1);
  pickColor(color);
  pickTool("pen");
  showLefty();
  showMute();
  if (window.Sound) Sound.music("draw");
  if (window.ResizeObserver) new ResizeObserver(() => fitEverything()).observe(get("paper"));
  showStart();
  HeroShelf.rescue().then(bringOldHero).then(() => { if (screen === "start") showStart(); });
  requestAnimationFrame(everyFrame);
})();
