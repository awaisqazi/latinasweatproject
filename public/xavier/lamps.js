// ============================================================
//  LAMPS: the story on a string.
//  Every chapter is one paper lamp. When you finished it, it
//  shines, and you can play it again as often as you like.
//  The last lamp is still dark: the story goes on.
//
//  Which lamps there are, and in which order, is in story.js.
//  Each chapter file brings the small picture on its own lamp.
// ============================================================

const LAMP_LOOK = {
  paper: "#ffe9b0", light: "255, 208, 104", warm: "#ffe9a8",           // the paper, the shine around a lit lamp, and what the light does to the picture
  cold: "#a292bd", asleep: "96, 78, 124",                              // the evening on a dark lamp
  tassels: ["#ff5d8f", "#ffd23f", "#35a294", "#e4572e"],
  wide: 140, tall: 126,                                                // how big the paper ball is on its small canvas (360 by 440)
  oneByOne: 0.14                                                       // seconds until the next lamp goes on, when you open this page
};
const MORE_IS_COMING = "More of the story is on its way!";

const Lamps = (() => {
  const { circle, oval, roundBox, inked, glow, star } = Art.kit;
  const INK = "#2b1b33", WIDE = 360, TALL = 440, X = WIDE / 2, Y = 200;
  const page = document.getElementById("lampList"), painted = {};

  // ---------- opening the page ----------

  function open() {
    leaveTheGame();
    const ids = LAMPS.filter(id => CHAPTERS[id]), lamps = ids.map(lampFor);
    if (ids.length < LAMPS.length) lamps.push(lastLamp(ids.length));
    if (!Story.whereNow()) lamps[lamps.length - 1].querySelector(".swing").append(pictureOfXochi());      // all of them shine: Xochi waits at the last one
    page.replaceChildren(...lamps);
    setScene("string");
    showWhereItGoesOn(lamps.find(lamp => lamp.querySelector(".here")));
    Sound.play("lantern");
  }

  // Many lamps, or a small phone? Then the page slides to the lamp where your story goes on.
  function showWhereItGoesOn(lamp) {
    document.getElementById("string").scrollTop = 0;
    if (lamp && lamp.getBoundingClientRect().bottom > innerHeight) lamp.scrollIntoView({ block: "nearest" });
  }

  // A lamp you can tap. Xochi waits at the one where your story goes on.
  function lampFor(id, i) {
    const chapter = CHAPTERS[id], lit = Story.isLit(id), lamp = makeLamp(i, chapter.name, chapter.year, picturesOf(id, i));
    lamp.classList.toggle("lit", lit);
    if (Story.whereNow() === id) lamp.querySelector(".swing").append(pictureOfXochi());
    else if (!lit) lamp.querySelector(".swing").append(chalkStar());
    lamp.setAttribute("aria-label", chapter.name + (lit ? ". Play it again" : ""));
    lamp.onclick = () => { if (tooFast()) return; Sound.play("select"); Story.playLamp(id); };
    return lamp;
  }

  // Nobody has written this one yet. It flickers when you tap it, and its name says: soon!
  function lastLamp(i) {
    const lamp = makeLamp(i, "The story goes on", "", picturesOf("more", i));
    lamp.id = "lastLamp";
    lamp.onclick = () => {
      Sound.play("boing");
      lamp.querySelector("b").textContent = MORE_IS_COMING;
      lamp.querySelector(".on").animate({ opacity: [0, 0.8, 0.1, 0.9, 0] }, 900);
    };
    return lamp;
  }

  function makeLamp(i, name, year, [off, on]) {
    const lamp = document.createElement("button"), swing = document.createElement("span"), title = document.createElement("b"), small = document.createElement("small");
    lamp.innerHTML = '<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 1 Q50 34 100 1"/></svg>';      // its piece of the string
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

  function pictureOfXochi() {
    const light = canvasWith(200, 200, brush => {
      glow(brush, 100, 100, 99, "255, 236, 150", 1);
      drawFounder(brush, "mascot", "happy", 100, 150, 1.55, 0);
    });
    light.className = "extra here";
    return light;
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

  const playedBefore = () => Story.isFresh() && Object.keys(loadBest()).length > 0;
  const saidOnce = name => { if (boxes.story.seen.includes(name)) return true; boxes.story.seen.push(name); keepBox("story"); return false; };

  // On the first screen, once.
  function hello() { if (playedBefore() && !saidOnce("new-story")) toast("New: a Story! Your coins and your room are still here.", "title"); }

  // The first tap on Story, once. Gives back true when Xochi asks something.
  function askStart() {
    if (!playedBefore() || saidOnce("asked-start")) return false;
    showPages([{ words: "The story starts earlier now. Want to see how it began?", light: 0.8, crowd: 0, xochi: 1.4, button: "From the start" }], () => Story.goOn(),
      { name: "The story", year: "", theme: "dusk", style: "street", seed: 5000, later: { words: "Later", go: open } });
    return true;
  }

  return { open, hello, askStart, drawSky, paintButton };
})();
