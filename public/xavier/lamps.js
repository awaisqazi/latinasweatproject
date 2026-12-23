// ============================================================
//  LAMPS: the story on a string.
//  Every chapter is one paper lamp. When you finished it, it
//  shines, and you can play it again as often as you like.
//  When all of them shine, you know the whole story.
//
//  Look for the small green mat. It is Doña Meche's. It hangs at the
//  lamps where you have been, and shows where her mat was back then.
//
//  Which lamps there are, and in which order, is in story.js.
//  Each chapter file brings the small picture on its own lamp.
// ============================================================

const LAMP_LOOK = {
  paper: "#ffe9b0", light: "255, 208, 104", warm: "#ffe9a8",           // the paper, the shine around a lit lamp, and what the light does to the picture
  cold: "#a292bd", asleep: "96, 78, 124",                              // the evening on a dark lamp
  tassels: ["#ff5d8f", "#ffd23f", "#35a294", "#e4572e"],
  wide: 140, tall: 126,                                                // how big the paper ball is on its small canvas (360 by 440)
  oneByOne: 0.14,                                                      // seconds until the next lamp goes on, when you open this page
  lookFirst: 2                                                         // seconds. So long a dark lamp far ahead does not listen, when you open this page. And so long a finger has to rest that only goes on tapping where a button was before
};
const MORE_IS_COMING = "More of the story is on its way!";

const Lamps = (() => {
  const { circle, oval, roundBox, inked, glow, star } = Art.kit;
  const INK = "#2b1b33", WIDE = 360, TALL = 440, X = WIDE / 2, Y = 200;
  const page = document.getElementById("lampList"), painted = {};
  let openedAt = 0, oldSpots = [], goesOn = false;

  // ---------- opening the page ----------

  // theEnd: the very last chapter is over, and no lamp is dark any more. For a moment you see only its lamp, and then all the others.
  function open(theEnd = false) {
    leaveTheGame();
    const ids = LAMPS.filter(id => CHAPTERS[id]), lamps = ids.map(lampFor);
    if (ids.length < LAMPS.length) lamps.push(lastLamp(ids.length));
    if (!Story.whereNow()) standHere(lamps[lamps.length - 1].querySelector(".swing"));      // all of them shine: you and Xochi wait at the last one
    page.replaceChildren(...lamps);
    keepBackInSight();
    page.parentElement.classList.toggle("theEnd", theEnd === true);
    setScene("string");
    lastInTheMiddle();
    showWhereYouAre(lamps, Math.max(0, ids.indexOf(Story.whereNow()) + 1 || lamps.length) - 1);
    Sound.play("lantern");
    openedAt = performance.now();
    oldSpots = tapSpots.map(({ x, y, last }) => ({ x, y, at: Math.min(last, openedAt) }));
  }

  // ---------- a finger that only goes on ----------
  // You tapped "Go on", and your finger goes on and on in that same spot? Then it means the page before, and not the lamp that hangs there now.
  // So this spot has to rest first (lookFirst). Every other spot listens, and so does the lamp where your story goes on.
  const NEAR = 60;                                         // pixels on the glass. Small fingers wander a little
  page.parentElement.addEventListener("pointerdown", ({ clientX: x, clientY: y, timeStamp: at }) => {
    const old = oldSpots.find(one => Math.hypot(x - one.x, y - one.y) < NEAR && at - one.at < LAMP_LOOK.lookFirst * 1000);
    goesOn = Boolean(old);
    if (old) Object.assign(old, { x, y, at });
  });

  // This tap did not count. But every tap gets an answer: Xochi's lamp hops and shines. There your story goes on.
  function showTheWay() {
    goesOn = false;
    const swing = page.querySelector(".here").parentElement;
    swing.animate({ filter: ["brightness(1)", "brightness(1.6)", "brightness(1)"], scale: calmMotion ? [1, 1] : [1, 1.07, 0.98, 1] }, 600);
  }

  // Is the last lamp alone in its row? Then it hangs in the middle, and the string goes from edge to edge.
  function lastInTheMiddle() {
    const columns = getComputedStyle(page).gridTemplateColumns.split(" ").length, last = page.lastElementChild, alone = columns > 1 && page.children.length % columns === 1;
    page.style.setProperty("--columns", columns);
    last.classList.toggle("alone", alone);
    if (alone) last.querySelector("svg").innerHTML = [-3, -2, -1, 0, 1, 2, 3].map(rope).join("");
  }
  addEventListener("resize", () => { if (typeof scene !== "undefined" && scene === "string") lastInTheMiddle(); });      // a phone can turn while the files are still coming. Then there is no scene yet

  // The page opens at the lamp where your story goes on, close to the middle of the picture.
  // The lamps light up one by one, and the first one is the first one you see.
  function showWhereYouAre(lamps, now) {
    const paper = page.parentElement, glass = paper.getBoundingClientRect(), here = lamps[now];
    page.style.setProperty("--air", "0px");
    paper.scrollTop = 0;
    const to = bestPlace(lamps, here, glass), most = paper.scrollHeight - paper.clientHeight;
    page.style.setProperty("--air", Math.max(0, Math.ceil(to - most)) + "px");      // near the end the page gets some evening air under it, or it could not go up that far
    paper.scrollTop = to;
    const first = Math.max(0, lamps.findIndex(lamp => lamp.getBoundingClientRect().bottom > glass.top));
    lamps.forEach((lamp, i) => { lamp.querySelector(".on").style.animationDelay = Math.max(0, i - first) * LAMP_LOOK.oneByOne + "s"; });
    if (!document.body.classList.contains("touching")) here.focus({ focusVisible: true, preventScroll: true });      // you play with keys or a controller? Then Enter goes on with your story
  }

  // How far down does the page go? The top edge of the glass never cuts through a row of lamps or through the big words:
  // the page stays at the very top, or a row begins right at the edge. Of all these places we take the one with your lamp closest to the middle.
  function bestPlace(lamps, here, glass) {
    const top = one => one.getBoundingClientRect().top - glass.top, mine = top(here), tall = here.getBoundingClientRect().height, middle = mine - (glass.height - tall) / 2;
    const words = page.parentElement.querySelector("header").getBoundingClientRect().bottom - glass.top, iSeeIt = from => from <= mine && mine + tall <= from + glass.height;
    if (mine === top(lamps[0]) || middle < words && iSeeIt(0)) return 0;      // the first row always has the big words above it
    return lamps.map(top).filter(iSeeIt).reduce((best, from) => Math.abs(from - middle) < Math.abs(best - middle) ? from : best, mine);
  }

  // The words and the buttons at the top scroll away with the lamps. Then a small Back button waits in the corner.
  function keepBackInSight() {
    const paper = page.parentElement, top = paper.querySelector("header"), back = top.querySelector(".home");
    if (paper.querySelector(".backAgain")) return;
    const again = document.createElement("div"), button = document.createElement("button");
    again.className = "backAgain";
    button.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v6h10v6H12v6L2 12z"/></svg>';      // the arrow of the mirror
    button.tabIndex = -1;                                  // the keys find the real one
    button.setAttribute("aria-hidden", "true");
    button.onclick = () => back.click();
    again.append(button);
    paper.prepend(again);
    new IntersectionObserver(all => { again.hidden = all[all.length - 1].intersectionRatio > 0.9; }, { root: paper, threshold: [0, 0.5, 0.9, 1] }).observe(back);      // half a button is no button
  }

  // How the small Back button looks. On a phone held sideways nothing hangs under it: the lamps leave a strip free at the right.
  // --edge is what is dark at the side of the evening: the phone's camera, or the rest of a very wide window (see 2.4 in game.js). --edgeLeft is the same on the other side.
  const FREE = 54, AIR = 8;                                // how wide that strip is, and the air at the left, so no name starts right at the edge
  const LOOK = `
    #lampList { padding-bottom: var(--air, 0px); }
    .lamp.alone { grid-column: 1 / -1; justify-self: center; width: calc(100% / var(--columns)); }
    .lamp.alone small { white-space: nowrap; }
    #string .lamp { padding-bottom: 8px; }
    #string .lamp:focus-visible { outline-offset: -4px; }      /* the white ring stays inside, or the edge of the glass cuts it */
    @keyframes laterOn { from { opacity: 0; visibility: hidden; } }
    #string.theEnd :is(header, .backAgain, .lamp:not(:last-child)) { animation: laterOn 1.2s 2.4s both; }
    #string { --edge: max(var(--right), 50vw - 120vh); --inside: max(16px + var(--right), 5vw); --edgeLeft: max(var(--left), 50vw - 120vh); --insideLeft: max(16px + var(--left), 5vw); }
    #string > :is(header, .backAgain) { grid-area: 1 / 1; }
    .backAgain { position: sticky; top: 0; height: 0; z-index: 2; }
    .backAgain[hidden] { display: none; }
    .backAgain button { position: absolute; top: -8px; right: calc(6px + var(--edge) - var(--inside)); width: 46px; min-width: 0; min-height: 44px; padding: 2px; display: grid; place-items: center; }
    .backAgain svg { width: 24px; fill: #2b1b33; }
    @media (max-height: 560px) and (orientation: landscape) {
      #lampList { grid-template-columns: repeat(5, 1fr); margin-right: calc(${FREE}px + var(--edge) - var(--inside)); margin-left: calc(${AIR}px + var(--edgeLeft) - var(--insideLeft)); }
      #string .lamp { padding-inline: 0; }
      #string .lamp small { font-size: 15px; }
    }
    @media (max-height: 560px) and (max-width: 699px) and (orientation: landscape) {
      #lampList { grid-template-columns: repeat(4, 1fr); }
      #string h2 { margin-right: auto; }
      #string header p { order: 3; flex: 1 0 100%; margin-top: -8px; }
      #string .lamp b { font-size: 16px; }
    }`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: LOOK }));

  // A lamp you can tap. Xochi waits at the one where your story goes on.
  function lampFor(id, i) {
    const chapter = CHAPTERS[id], lit = Story.isLit(id), lamp = makeLamp(i, chapter.name, chapter.year, picturesOf(id, i));
    lamp.classList.toggle("lit", lit);
    const here = Story.whereNow() === id, swing = lamp.querySelector(".swing");
    if (here) standHere(swing);
    else if (boxes.story.waits.lamp && boxes.story.lamp === id) swing.append(bookmark());
    else if (!lit) swing.append(chalkStar());
    if (chapter.green && (lit || here)) swing.append(greenMat(chapter.green));
    lamp.setAttribute("aria-label", chapter.name + (lit ? ". Play it again" : ""));
    lamp.onclick = () => {
      const farAhead = !here && !lit, justOpened = performance.now() - openedAt < LAMP_LOOK.lookFirst * 1000;
      if (tooFast()) return;
      if (!here && goesOn || farAhead && justOpened) return showTheWay();
      Sound.play("select");
      Story.playLamp(id);
    };
    return lamp;
  }

  // Only when a lamp in LAMPS has no chapter yet. It flickers when you tap it, and its name says: soon!
  function lastLamp(i) {
    const lamp = makeLamp(i, "The story goes on", "", picturesOf("more", i));
    lamp.id = "lastLamp";
    lamp.onclick = () => {
      if (goesOn) return showTheWay();
      Sound.play("boing");
      lamp.querySelector("b").textContent = MORE_IS_COMING;
      lamp.querySelector(".on").animate({ opacity: [0, 0.8, 0.1, 0.9, 0] }, 900);
    };
    return lamp;
  }

  const rope = n => '<path d="M' + n * 100 + ' 1 q50 33 100 0"/>';                      // one piece of the string. n: so many lamps farther to the right
  function makeLamp(i, name, year, [off, on]) {
    const lamp = document.createElement("button"), swing = document.createElement("span"), title = document.createElement("b"), small = document.createElement("small");
    lamp.innerHTML = '<svg viewBox="0 0 100 20" preserveAspectRatio="none">' + rope(0) + '</svg>';      // its piece of the string
    lamp.firstChild.innerHTML += rope(-1);                                                // the piece before it
    if (i < LAMPS.length - 1) lamp.firstChild.innerHTML += rope(1);                       // and the next one, so the string goes from edge to edge
    lamp.className = "lamp";
    lamp.style.setProperty("--i", i);
    swing.className = "swing";
    off.className = "off";
    on.className = "on";
    swing.append(off, on);
    title.textContent = name;
    small.textContent = year || "";
    lamp.append(swing, title, small);
    return lamp;
  }

  // ---------- painting ----------

  // The same lamp twice, dark and lit. They are painted once. After that the page only fades from one to the other.
  function picturesOf(id, i) {
    if (!painted[id]) painted[id] = [false, true].map(lit => canvasWith(WIDE, TALL, brush => paintLamp(brush, { lit, picture: (CHAPTERS[id] || {}).picture, tassel: LAMP_LOOK.tassels[i % LAMP_LOOK.tassels.length], dots: id === "more" })));
    return painted[id];
  }

  function canvasWith(wide, tall, paint) {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: wide, height: tall });
    paint(canvas.getContext("2d"));
    return canvas;
  }

  // One paper lamp, with its hook at the top in the middle.
  function paintLamp(brush, { lit, picture, tassel = LAMP_LOOK.tassels[0], dots = false }) {
    const { wide, tall } = LAMP_LOOK, ball = () => oval(brush, X, Y, wide, tall);
    brush.save();
    brush.lineJoin = brush.lineCap = "round";
    if (lit) for (const wideGlow of [179, 172]) glow(brush, X, Y, wideGlow, LAMP_LOOK.light, 0.95);
    brush.strokeStyle = INK;
    brush.lineWidth = 8;
    brush.beginPath();
    brush.moveTo(X, 0);
    brush.lineTo(X, Y - tall - 10);
    brush.stroke();
    paintTassel(brush, tassel);
    for (const y of [Y - tall - 16, Y + tall - 8]) inked(brush, () => roundBox(brush, X - 40, y, 80, 24, 7), "#4a3a52", 8, INK);
    brush.save();
    brush.beginPath();
    ball();
    brush.fillStyle = LAMP_LOOK.paper;
    brush.fill();
    brush.clip();
    if (picture) { brush.save(); brush.translate(X - wide, Y - tall); picture(brush, wide * 2, tall * 2); brush.restore(); }
    if (dots) paintDots(brush);
    paintRibs(brush, wide, tall);
    paintLight(brush, lit);
    brush.restore();
    brush.beginPath();
    ball();
    brush.stroke();
    brush.restore();
  }

  function paintTassel(brush, color) {
    const top = Y + LAMP_LOOK.tall + 14;
    for (const [i, x] of [-16, 0, 16].entries()) {
      brush.beginPath();
      brush.moveTo(X + x * 0.4, top);
      brush.lineTo(X + x, top + (i === 1 ? 66 : 54));
      for (const [ink, thick] of [[INK, 21], [color, 9]]) { brush.strokeStyle = ink; brush.lineWidth = thick; brush.stroke(); }
    }
    brush.strokeStyle = INK;
    brush.lineWidth = 8;
  }

  // The thin wires inside the paper. They bend a bit, so the lamp looks round.
  function paintRibs(brush, wide, tall) {
    brush.save();
    brush.strokeStyle = "rgba(43, 27, 51, 0.13)";
    brush.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      const up = i / 4, half = wide * Math.sqrt(1 - up * up), y = Y + up * tall;
      brush.beginPath();
      brush.moveTo(X - half, y - 7);
      brush.quadraticCurveTo(X, y + 15, X + half, y - 7);
      brush.stroke();
    }
    brush.restore();
  }

  // The picture is printed on the paper, so it takes its color: yellow with a light inside, or the violet of the evening.
  // Lit: bright in the middle, orange at the edge. Dark: the edge gets darker.
  function paintLight(brush, lit) {
    brush.globalCompositeOperation = "multiply";
    brush.fillStyle = lit ? LAMP_LOOK.warm : LAMP_LOOK.cold;
    brush.fillRect(0, 0, WIDE, TALL);
    brush.globalCompositeOperation = "source-over";
    const light = brush.createRadialGradient(X, Y, 20, X, Y, 150);
    light.addColorStop(0, lit ? "rgba(255, 246, 190, 0.36)" : "rgba(" + LAMP_LOOK.asleep + ", 0.18)");
    light.addColorStop(0.62, lit ? "rgba(255, 220, 120, 0.1)" : "rgba(" + LAMP_LOOK.asleep + ", 0.26)");
    light.addColorStop(1, lit ? "rgba(255, 140, 40, 0.6)" : "rgba(58, 40, 86, 0.75)");
    brush.fillStyle = light;
    brush.fillRect(0, 0, WIDE, TALL);
  }

  function paintDots(brush) {
    brush.fillStyle = "rgba(43, 27, 51, 0.4)";
    for (const x of [-46, 0, 46]) { brush.beginPath(); circle(brush, X + x, Y + 6, 13); brush.fill(); }
  }

  // "You have not been here yet": a small star, like drawn with chalk.
  function chalkStar() {
    const chalk = canvasWith(120, 120, brush => {
      brush.lineJoin = "round";
      for (const [color, wide] of [[INK, 17], ["#fff4e1", 8]]) {
        brush.beginPath();
        star(brush, 60, 62, 5, 42, 19, -0.2);
        Object.assign(brush, { strokeStyle: color, lineWidth: wide, fillStyle: INK });
        if (color === INK) brush.fill();
        brush.stroke();
      }
    });
    chalk.className = "extra";
    return chalk;
  }

  // You tapped a lamp far ahead and stopped in the middle of it. A ribbon keeps your page there. Xochi still waits where your story goes on (waits in story.js).
  function bookmark() {
    const ribbon = canvasWith(120, 200, brush => {
      brush.lineJoin = "round";
      inked(brush, () => Art.kit.polygon(brush, [28, 10, 92, 10, 92, 186, 60, 152, 28, 186]), "#e0343f", 11, INK);
      Art.kit.box(brush, 36, 16, 9, 146, "rgba(255, 255, 255, 0.32)");
      inked(brush, () => star(brush, 61, 74, 5, 25, 11.5, 0), "#ffd23f", 6, INK);
    });
    ribbon.className = "extra";
    ribbon.style.cssText = "width: 22%; right: 9%; top: 12%";
    return ribbon;
  }

  function pictureOfXochi() {
    const light = canvasWith(200, 200, brush => {
      glow(brush, 100, 100, 99, "255, 236, 150", 1);
      drawFounder(brush, "mascot", "happy", 100, 150, 1.55, 0);
    });
    light.className = "extra here";
    return light;
  }

  // Here the story goes on. Xochi floats at the lamp, and the person the story is about now waves next to it: first Margarita, later you.
  async function standHere(swing) {
    swing.append(pictureOfXochi());
    const one = await Story.findFace();
    const picture = canvasWith(200, 220, brush => drawHeroOnPage(brush, one, "wave", 100, 214, 196 / (one.size || 64), 0));
    picture.className = "extra";
    picture.style.cssText = "left: -3%; right: auto; top: 3%; width: 48%";
    swing.append(picture);
  }

  // ---------- the green mat ----------
  // green in a chapter says where it is, and here is the place of the mat in each of those pictures.
  const MAT_LIES = {
    window: [75, 116],
    kitchen: [75, 116],
    boxes: [75, 34],
    four: [106, 112],                                      // the four windows of Mural Park
  };

  function greenMat(where) {
    const picture = canvasWith(150, 140, brush => {
      const { box, line } = Art.kit, ink = (color, trace, wide = 6) => inked(brush, trace, color, wide, INK);
      const glass = (x, y, wide, tall) => {                // a window with a round top
        ink("#ffffff", () => { brush.moveTo(x - wide / 2, y); brush.lineTo(x - wide / 2, y - tall + wide / 2); brush.arc(x, y - tall + wide / 2, wide / 2, Math.PI, 0); brush.lineTo(x + wide / 2, y); brush.closePath(); });
        box(brush, x - wide / 2 + 7, y - tall + wide / 2, wide - 14, tall - wide / 2 - 7, "#ffe9a8");
        line(brush, x, y - tall + 8, x, y - 4, 4, "#ffffff");
      };
      brush.lineJoin = brush.lineCap = "round";
      if (where === "window") glass(75, 104, 66, 92);
      if (where === "four") for (const x of [22, 57, 92, 127]) glass(x, 100, 28, 58);
      if (where === "boxes") {
        ink("#d29a5c", () => brush.rect(34, 50, 82, 56));
        box(brush, 68, 53, 14, 50, "#f3dcb4");
      }
      if (where === "kitchen") {                           // her big pot, and it is warm
        for (const x of [56, 75, 94]) brush.stroke(new Path2D("M" + x + " 34 q9 -8 0 -15 q-9 -7 0 -14"));
        ink("#3f8fc2", () => roundBox(brush, 38, 50, 74, 56, 10));
        ink("#3f8fc2", () => roundBox(brush, 24, 60, 14, 14, 5));
        ink("#3f8fc2", () => roundBox(brush, 112, 60, 14, 14, 5));
        ink("#5fb0de", () => roundBox(brush, 32, 40, 86, 15, 7));
      }
      paintRoll(brush, MAT_LIES[where] || MAT_LIES.window);
    });
    picture.className = "extra";
    picture.style.cssText = "left: -4%; right: auto; top: 62%; width: 38%";
    return picture;
  }

  // Her mat, rolled up, with a hair tie around it.
  function paintRoll(brush, [x, y]) {
    const color = matColor("meche"), long = 40;
    inked(brush, () => roundBox(brush, x - long, y - 16, long * 2, 32, 15), color, 6, INK);
    inked(brush, () => circle(brush, x + long - 13, y, 10), Art.kit.lighter(color, 0.35), 4, INK);
    brush.fillStyle = "#e0457b";
    brush.fillRect(x - 18, y - 14, 9, 28);
  }

  // ---------- the evening behind the lamps ----------

  function drawSky(brush, t) {
    const { sky, soil, w, h } = view;
    Art.background(brush, { x: t * 8, y: 0, w, h, sky, soil }, "dusk", t);
    brush.fillStyle = "rgba(43, 18, 48, 0.5)";
    brush.fillRect(0, -sky, w, sky + h + soil);
  }

  // The lamp on the button of the first screen.
  function paintButton(brush, t) {
    const lean = calmMotion ? 0 : Math.sin(t * 1.7) * 0.07;
    brush.clearRect(0, 0, 200, 200);
    brush.save();
    brush.translate(100, -4);
    brush.rotate(lean);
    brush.scale(0.46, 0.46);
    brush.translate(-X, 0);
    brush.drawImage(painted.button || (painted.button = canvasWith(WIDE, TALL, pen => paintLamp(pen, { lit: true }))), 0, 0);
    brush.restore();
  }

  // ---------- somebody who played before there was a Story ----------

  const playedBefore = () => Story.isFresh() && hadRoomBefore();
  const saidOnce = name => { if (boxes.story.seen.includes(name)) return true; boxes.story.seen.push(name); keepBox("story"); return false; };

  // On the first screen, once.
  function hello() { if (playedBefore() && !saidOnce("new-story")) toast("New: a Story, and Quick play. Your coins and your room are still here.", "title"); }

  // The first tap on Story, once. Gives back true when Xochi asks something.
  function askStart() {
    if (!playedBefore() || saidOnce("asked-start")) return false;
    showPages([{ words: "The story starts earlier now. Want to see how it began?", light: 0.8, crowd: 0, xochi: 1.4, button: "From the start" }], () => Story.goOn(),
      { name: "The story", year: "", theme: "dusk", style: "street", seed: 5000, later: { words: "Later", go: open } });
    return true;
  }

  return { open, hello, askStart, drawSky, paintButton };
})();
