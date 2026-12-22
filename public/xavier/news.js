// ============================================================
//  NEWS: how people find out about LSP.
//
//  First a friend tells a friend. Then there is a poster, then a
//  small TV, and one day a whole window full of TVs.
//
//  NEWS is the list of moments. In a chapter a moment is one step:
//      ["news", 3]        shows it, hangs it on the wall, and goes on
//
//  The names, the dates and the words are true. Don't change them
//  unless a grown-up says where the new ones come from.
//  A moment never gives coins. It brings PEOPLE: that is "brings".
//
//  Try this: change "seconds", or a color in the pictures below.
// ============================================================

const NEWS = [
  { lamp: "chain", seconds: 3, brings: 0, letters: "", xochi: "" },
  { lamp: "villita", seconds: 5, brings: 1, letters: "", xochi: "How do people find us? A friend tells a friend." },
  { lamp: "parks", seconds: 4, brings: 2, letters: "", xochi: "No cameras here today. Just a lot of mats!" },
  { lamp: "parks", seconds: 5, brings: 1, letters: "WTTW News. September 9, 2023. Her children's book, Homecoming: El Viaje a Mi Hogar.", xochi: "The news came! For a storybook." },
  { lamp: "studio", seconds: 4, brings: 2, letters: "", xochi: "The door is open, and the whole block came to look." },
  { lamp: "lawn", seconds: 4, brings: 2, letters: "", xochi: "People are starting to ask our name." },
];

const SEE_IT_FIRST = 0.8;       // a very quick tap comes from the picture before. It does not count yet
const READ_IT_FIRST = 2.5;     // you tapped sooner than this? Then the picture stays until now, so you see what it says, and goes on by itself
const LOOK_LONGER = 20;        // keep a finger down and the picture waits for you, up to this many seconds
const LOOK_AGAIN = 12;         // a moment you opened from the wall stays this long, or until you tap
const TURN_IT = 6;             // only the storybook frame has a back: its front stays this long, and then it waits this long for your tap
const READ_THE_BACK = 16;      // the two sentences on its back stay this long, or until you tap
const PASS_IT = 0.18;          // so long is a paper in one pair of hands before it goes on to the next
const NEW_FACES = 3;           // at most this many new people in the next class
const EMPTY_NAILS = 3;         // the wall always has this many empty nails: more will come

const News = (function () {
  const kit = Art.kit;
  const { TAU, hash, pick, mix, lighter, darker, roundBox, circle, oval, polygon, star, box: fill, line, inked, toy } = kit;

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", TEAL = "#17706a", CORAL = "#e4572e", GREEN = "#17b890";
  const SCREEN = "#1c4f5c", WOOD = "#b8733f", STONE = "#e6dac8", NIGHT = "#33284d";
  const SHADE = "rgba(43, 27, 51, 0.18)", SUN = "rgba(255, 232, 170, 0.28)";
  const FONT = "ui-rounded, system-ui, sans-serif";


  // ==========================================================
  //  1. SMALL HELPERS
  // ==========================================================

  const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));

  // From 0 to 1, a bit too far, and back: things that pop up. With less motion they are simply there.
  function pop(t, from, long = 0.4) {
    const part = clamp((t - from) / long) - 1;
    return calmMotion ? (t >= from ? 1 : 0) : 1 + 2.2 * part ** 3 + 1.2 * part ** 2;
  }
  // From 0 to 1, soft at both ends.
  function glide(t, from, long) {
    const part = clamp((t - from) / long);
    return calmMotion ? (t >= from ? 1 : 0) : part * part * (3 - 2 * part);
  }

  // A shape with the thick dark outline of the game. inside paints things that stay in the shape.
  function shape(pen, color, trace, wide = 5, inside) {
    if (inside) toy(pen, () => trace(pen), color, wide, INK, inside); else inked(pen, () => trace(pen), color, wide, INK);
  }
  function flat(pen, color, trace) { pen.beginPath(); trace(pen); pen.fillStyle = color; pen.fill(); }
  function curve(pen, points, wide, color) {
    pen.beginPath();
    pen.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 4) pen.quadraticCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3]);
    pen.lineWidth = wide;
    pen.strokeStyle = color;
    pen.stroke();
  }
  // Paint something moved, turned and made bigger or smaller.
  function at(pen, x, y, turn, size, paint) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.scale(size, size);
    paint(pen);
    pen.restore();
  }

  // Where things are. We ask every time, because a phone can turn. under: below the words on the strip.
  function places(box, n) {
    const up = box.upright, letters = Math.max(24, 17 / view.scale), most = up ? box.wide - 70 : Math.min(920, box.wide - 208 / view.scale);
    const lines = Math.ceil(NEWS[n].xochi.length * letters * 0.56 / most);
    return { up, letters, cx: box.middle, floor: box.bottom - (up ? 190 : 34), size: up ? 1.7 : 1.35,
             under: box.top + (up ? 62 : 10) / view.scale + lines * letters * 1.3 + 30 };
  }

  // Somebody with a soft shadow under their feet. Is this founder the player right now? Then she is not here twice.
  function person(brush, who, pose, x, y, t, more = {}) {
    if (who === heroNow().id) return false;
    if (who === "you" && heroNow().id === "mascot") more = { ...more, size: (more.size || 1) * 0.7 };       // Xochi is wide. She must not hide a face
    flat(brush, "rgba(43, 27, 51, 0.2)", () => oval(brush, x + 4, y + 1, 27 * (more.size || 1), 6 * (more.size || 1)));
    return drawPerson(brush, who, pose, x, y, t, more);
  }

  // A founder, or somebody else while the founder is the player.
  const friend = (founder, other) => founder === heroNow().id ? other : founder;

  // The people who saw it. Number 1, 2 and 3 of a moment turn up on the mats of the next class: see newFaces.
  const seen = {};
  function viewer(n, i, style = "street") {
    const name = n + style + i;
    return seen[name] || (seen[name] = People.make(7001 + n * 23 + i * 5, style));
  }


  // ==========================================================
  //  2. OUR OWN PLAIN LETTERING
  //  Who said it, when, and what for. Never a logo.
  // ==========================================================

  function wrap(brush, words, wide) {
    const lines = [""];
    for (const word of words.split(" ")) {
      const last = lines.length - 1, longer = (lines[last] + " " + word).trim();
      if (lines[last] && brush.measureText(longer).width > wide) lines.push(word); else lines[last] = longer;
    }
    return lines;
  }

  // No line with one lonely word: make the place narrower as long as we don't need more lines.
  function evenLines(brush, words, wide) {
    const lines = wrap(brush, words, wide);
    for (let less = 0.95; less > 0.4; less -= 0.05) {
      const tighter = wrap(brush, words, wide * less);
      if (tighter.length > lines.length || tighter.some(text => brush.measureText(text).width > wide * less)) break;
      lines.splice(0, lines.length, ...tighter);
    }
    return lines;
  }

  // Which lines there are and how big they are. big: the first sentence is a bit bigger, if there is room.
  function setLetters(brush, words, wide, letters, big) {
    const rows = [];
    words.match(/[^.]+\.\s*/g).forEach((part, i) => {
      const size = i ? letters : letters * big;
      brush.font = (i ? "700 " : "800 ") + size + "px " + FONT;
      for (const text of evenLines(brush, part.trim(), wide)) rows.push({ text, size, font: brush.font, kind: i ? /\d{4}\.\s*$/.test(part) ? "when" : "what" : "who" });
    });
    return { rows, tall: rows.reduce((sum, row) => sum + row.size * 1.24, 0) };
  }

  // The biggest letters that still fit. They are never smaller than "letters". We remember them, so it is done once.
  const fitted = {};
  function fitLetters(brush, words, wide, tall, letters) {
    const key = [words, Math.round(wide), Math.round(tall), letters.toFixed(1)].join();
    if (fitted[key]) return fitted[key];
    for (const [more, big] of [[1.45, 1.25], [1.3, 1.25], [1.15, 1.25], [1, 1.22], [1, 1]]) {
      const set = setLetters(brush, words, wide, letters * more, big);
      if (set.tall <= tall || big === 1) return fitted[key] = set;
    }
  }

  // Puts the words in the middle of a place. paints: { who, when, what }
  function letter(brush, words, x, y, wide, tall, letters, paints) {
    const set = fitLetters(brush, words, wide, tall, letters);
    brush.save();
    brush.textAlign = "center";
    let row = y + (tall - set.tall) / 2;
    for (const { text, size, font, kind } of set.rows) {
      brush.font = font;
      brush.fillStyle = paints[kind];
      brush.fillText(text, x + wide / 2, row + size * 0.92);
      row += size * 1.24;
    }
    brush.restore();
  }
  const ON_TV = { who: YELLOW, when: "#a9dcd2", what: CREAM }, ON_PAPER = { who: INK, when: "#a8442a", what: INK };


  // ==========================================================
  //  3. THINGS IN THE PICTURES
  // ==========================================================

  // An old round TV on two feet. x, y, wide, tall is the glass. The wooden box goes around it.
  function paintTV(pen, x, y, wide, tall, wood = WOOD, ears = true) {
    const middle = x + wide / 2;
    for (const side of [-1, 1]) {
      if (ears) kit.inkedLine(pen, middle, y - 26, middle + side * 54, y - 78, 4, "#a9aec0");
      if (ears) shape(pen, CORAL, () => circle(pen, middle + side * 54, y - 80, 6), 3);
      shape(pen, darker(wood, 0.35), () => roundBox(pen, middle + side * wide * 0.32 - 16, y + tall + 36, 32, 18, 5), 4);
    }
    shape(pen, wood, () => roundBox(pen, x - 22, y - 22, wide + 44, tall + 66, 26), 6, () => {
      fill(pen, x - 22, y - 22, wide + 44, 9, lighter(wood, 0.35));
      for (let i = 0; i < 7; i++) fill(pen, x - 22, y + i * tall / 6, wide + 44, 2, darker(wood, 0.12));
      fill(pen, x + wide + 4, y - 22, 20, tall + 70, SHADE);
    });
    shape(pen, "#4a3550", () => roundBox(pen, x - 7, y - 7, wide + 14, tall + 14, 20), 4);
    flat(pen, SCREEN, () => roundBox(pen, x, y, wide, tall, 15));
    for (const i of [0, 1]) shape(pen, i ? YELLOW : CREAM, () => circle(pen, x + wide - 14 - i * 30, y + tall + 26, 9), 3);
    for (let i = 0; i < 6; i++) fill(pen, x + 6 + i * 12, y + tall + 20, 6, 13, darker(wood, 0.4));
  }

  // The glass: it goes on with a bright line, then the words are there.
  function drawGlass(brush, words, x, y, wide, tall, t, letters) {
    const on = calmMotion ? 1 : clamp(t / 0.4);
    if (on < 1) flat(brush, "#d9f2ea", () => roundBox(brush, x + 10, y + tall / 2 - 3 - on * tall * 0.3, wide - 20, 6 + on * tall * 0.6, 6));
    else letter(brush, words, x + 14, y + 6, wide - 28, tall - 12, letters, ON_TV);
    flat(brush, "rgba(255, 255, 255, 0.09)", () => polygon(brush, [x + wide * 0.08, y + 3, x + wide * 0.26, y + 3, x + wide * 0.12, y + tall - 3, x + 3, y + tall - 3, x + 3, y + tall * 0.3]));
  }

  // A sheet of paper on tape, a little crooked. kind: "mat", or "x" with an arrow.
  function paintPoster(pen, x, y, wide, tall, kind, turn = -0.07) {
    at(pen, x, y, turn, 1, () => {
      flat(pen, SHADE, () => roundBox(pen, -wide / 2 + 7, -tall / 2 + 8, wide, tall, 3));
      shape(pen, CREAM, () => roundBox(pen, -wide / 2, -tall / 2, wide, tall, 4), 4);
      if (kind === "mat") sketchMat(pen, 0, tall * 0.04, wide * 0.36);
      else sketchX(pen, wide, tall);
      for (const side of [-1, 1]) at(pen, side * wide * 0.43, -tall * 0.46, side * 0.7, 1, () => fill(pen, -17, -7, 34, 14, "rgba(255, 210, 63, 0.85)"));
    });
  }
  // One mat, drawn with a fat pencil.
  function sketchMat(pen, x, y, s) {
    shape(pen, "#7a5bb0", () => polygon(pen, [x - s, y + s * 0.55, x - s * 0.35, y - s * 0.6, x + s, y - s * 0.6, x + s * 0.45, y + s * 0.55]), 5);
    for (let i = 1; i < 4; i++) line(pen, x - s + i * s * 0.36, y + s * 0.42, x - s * 0.35 + i * s * 0.34, y - s * 0.48, 3, "#a68ad6");
    shape(pen, "#a68ad6", () => roundBox(pen, x - s * 1.06, y + s * 0.4, s * 1.56, s * 0.34, s * 0.17), 5);
  }
  function sketchX(pen, wide, tall) {
    const s = wide * 0.24;
    for (const side of [-1, 1]) curve(pen, [-s, -tall * 0.14 - s * side, 0, -tall * 0.14 + 3, s, -tall * 0.14 + s * side], wide * 0.11, INK);
    curve(pen, [-s, tall * 0.31, 0, tall * 0.37, s, tall * 0.29], wide * 0.07, CORAL);
    curve(pen, [s * 0.45, tall * 0.2, s * 0.8, tall * 0.26, s, tall * 0.29, s * 0.8, tall * 0.34, s * 0.55, tall * 0.4], wide * 0.07, CORAL);
  }

  function paintPole(pen, x, foot, top) {
    shape(pen, "#8a5f45", () => roundBox(pen, x - 11, top, 22, foot - top, 6), 5, () => {
      fill(pen, x - 11, top, 6, foot - top, "#b98563");
      for (let y = top; y < foot; y += 46) fill(pen, x - 2 + hash(y, 3) * 8, y, 3, 22, "#6b4636");
    });
  }

  // A bubble with a round tail. Good for a whisper.
  function drawBubble(brush, x, y, wide, tall, tail = -1) {
    shape(brush, CREAM, () => roundBox(brush, x - wide / 2, y - tall / 2, wide, tall, 20), 4);
    flat(brush, CREAM, () => polygon(brush, [x + tail * wide * 0.12, y + tall / 2 - 4, x + tail * wide * 0.3, y + tall / 2 - 4, x + tail * wide * 0.36, y + tall / 2 + 15]));
    curve(brush, [x + tail * wide * 0.12, y + tall / 2, x + tail * wide * 0.2, y + tall / 2 + 10, x + tail * wide * 0.36, y + tall / 2 + 15, x + tail * wide * 0.34, y + tall / 2 + 6, x + tail * wide * 0.3, y + tall / 2], 4, INK);
  }

  function drawPigeon(brush, x, y, t, flip) {
    const peck = calmMotion ? 0 : Math.max(0, Math.sin(t * 3 + x)) * 5;
    at(brush, x, y, 0, 1, () => {
      if (flip) brush.scale(-1, 1);
      for (const leg of [-4, 5]) line(brush, leg, -9, leg + 1, 0, 3, "#d9705a");
      shape(brush, "#8f97ab", () => { brush.moveTo(-27, -15); brush.quadraticCurveTo(-8, -36, 13, -27); brush.quadraticCurveTo(20, -8, 0, -7); brush.quadraticCurveTo(-12, -7, -27, -15); }, 3.5);
      flat(brush, "#6f7690", () => oval(brush, -5, -18, 11, 5));
      shape(brush, "#a8b0c4", () => circle(brush, 15, -34 + peck, 8), 3.5);
      flat(brush, "#5aa38f", () => oval(brush, 11, -26 + peck * 0.6, 6, 4));
      flat(brush, YELLOW, () => polygon(brush, [22, -36 + peck, 30, -33 + peck, 22, -31 + peck]));
      flat(brush, INK, () => circle(brush, 17, -35 + peck, 1.8));
    });
  }

  // ---------- walls, windows and streets ----------

  function paintBricks(pen, x, y, wide, tall, color, seed = 1) {
    pen.save();
    pen.beginPath();
    pen.rect(x, y, wide, tall);
    pen.clip();
    fill(pen, x, y, wide, tall, color);
    for (let row = 0; row * 17 < tall; row++) {
      fill(pen, x, y + row * 17, wide, 1.6, lighter(color, 0.14));
      for (let i = 0; i * 44 < wide + 44; i++) {
        const left = x + i * 44 - (row % 2) * 22, dice = hash(i + row * 61, seed);
        fill(pen, left, y + row * 17, 1.6, 17, lighter(color, 0.12));
        if (dice < 0.34) fill(pen, left + 2, y + row * 17 + 2, 40, 14, dice < 0.17 ? darker(color, 0.08) : lighter(color, 0.09));
      }
    }
    pen.restore();
  }

  function paintHomeWindow(pen, x, y, wide, tall, lit, curtain = CREAM) {
    shape(pen, STONE, () => roundBox(pen, x - 9, y - 12, wide + 18, tall + 22, 4), 4);
    shape(pen, lit ? "#ffdf92" : "#48566f", () => roundBox(pen, x, y, wide, tall, 2), 4, () => {
      if (!lit) flat(pen, "rgba(255, 255, 255, 0.16)", () => polygon(pen, [x, y + tall * 0.7, x + wide * 0.8, y, x + wide, y, x + wide, y + tall * 0.2, x, y + tall]));
      for (const side of [0, 1]) flat(pen, curtain, () => polygon(pen, [x + side * wide, y, x + side * wide + (side ? -1 : 1) * wide * 0.36, y, x + side * wide + (side ? -1 : 1) * wide * 0.14, y + tall, x + side * wide, y + tall]));
    });
    line(pen, x, y + tall * 0.5, x + wide, y + tall * 0.5, 4, INK);
  }

  function paintAwning(pen, x, y, wide, tall, colors) {
    const many = Math.max(6, Math.round(wide / 52)), each = wide / many;
    flat(pen, SHADE, () => pen.rect(x + 8, y + tall, wide - 16, 30));
    for (let i = 0; i < many; i++) shape(pen, colors[i % colors.length], () => {
      pen.moveTo(x + 10 + i * (wide - 20) / many, y);
      pen.lineTo(x + 10 + (i + 1) * (wide - 20) / many, y);
      pen.lineTo(x + (i + 1) * each, y + tall);
      pen.arc(x + (i + 0.5) * each, y + tall, each / 2, 0, Math.PI);
      pen.closePath();
    }, 4);
  }

  // The sidewalk, the curb and a bit of the street.
  function paintSidewalk(pen, box, y, color = "#d8cdbd") {
    const curb = y + (box.upright ? 150 : 74);
    fill(pen, box.left, y, box.wide, box.bottom - y, color);
    fill(pen, box.left, y, box.wide, 5, INK);
    fill(pen, box.left, y + 5, box.wide, 12, SHADE);
    for (let i = -9; i < 10; i++) line(pen, box.middle + i * 112, y + 5, box.middle + i * 168, curb, 3, darker(color, 0.16));
    line(pen, box.left, y + 62, box.right, y + 62, 3, darker(color, 0.16));
    fill(pen, box.left, curb, box.wide, 16, lighter(color, 0.4));
    fill(pen, box.left, curb + 16, box.wide, 5, INK);
    fill(pen, box.left, curb + 21, box.wide, box.bottom, "#5d5368");
  }

  // The front of a shop: bricks, two windows upstairs, a striped awning and one big shop window.
  // shop: { brick, awning, inside, base }. win is the place of the big window.
  function paintShop(pen, box, win, foot, shop) {
    paintBricks(pen, box.left, box.top, box.wide, foot - box.top, shop.brick, 4);
    if (box.upright) for (const side of [-1, 1]) paintHomeWindow(pen, box.middle + side * 150 - 48, win.y - 255, 96, 118, shop.lit, shop.curtain);
    fill(pen, box.left, foot - 58, box.wide, 58, shop.base);
    fill(pen, box.left, foot - 62, box.wide, 6, INK);
    for (let x = box.middle % 90 - 90; x < box.right; x += 90) line(pen, x, foot - 56, x, foot, 3, darker(shop.base, 0.25));
    shape(pen, shop.base, () => roundBox(pen, win.x - 24, win.y - 20, win.wide + 48, win.tall + 46, 10), 6);
    shape(pen, shop.inside, () => roundBox(pen, win.x, win.y, win.wide, win.tall, 6), 5, () => fill(pen, win.x, win.y, win.wide, 26, SHADE));
    paintAwning(pen, win.x - 44, win.y - 62, win.wide + 88, 58, shop.awning);
  }

  // Sun from the upper left, or the blue of a winter evening.
  function paintLight(pen, box, color, from = 0.1) {
    flat(pen, color, () => polygon(pen, [box.left + box.wide * from, box.top, box.left + box.wide * (from + 0.36), box.top, box.right + 120, box.bottom, box.left + box.wide * 0.52, box.bottom]));
  }

  // The room of Morgan Street, seen from inside: white wall, arches, gray floor.
  function paintArches(pen, box, foot, dim = 0) {
    const wide = 232, white = mix("#f3efe6", NIGHT, dim), arch = mix("#fffdf7", NIGHT, dim);
    fill(pen, box.left, box.top, box.wide, foot - box.top, white);
    for (let x = box.middle - wide * 3.5; x < box.right; x += wide) {
      for (const [grow, color] of [[0, mix("#cfc6b8", NIGHT, dim)], [9, arch]]) flat(pen, color, () => {
        pen.moveTo(x + 16 + grow, foot);
        pen.lineTo(x + 16 + grow, foot - 330);
        pen.arc(x + wide / 2, foot - 330, wide / 2 - 16 - grow, Math.PI, 0);
        pen.lineTo(x + wide - 16 - grow, foot);
      });
    }
    fill(pen, box.left, foot, box.wide, box.bottom - foot, mix("#9aa0ab", NIGHT, dim));
    fill(pen, box.left, foot - 16, box.wide, 16, mix("#dcd5c8", NIGHT, dim));
    fill(pen, box.left, foot, box.wide, 5, INK);
    for (let i = -8; i < 9; i++) line(pen, box.middle + i * 120, foot + 5, box.middle + i * 230, box.bottom, 2.5, mix("#878d99", NIGHT, dim));
  }

  // ---------- hands ----------

  // A hand that holds the edge of something, with its sleeve. side: -1 is a left edge, 1 is a right edge.
  function drawGrip(brush, x, y, s, skin, sleeve, side) {
    at(brush, x, y, 0, 1, () => {
      brush.scale(side, 1);
      shape(brush, sleeve, () => polygon(brush, [s * 0.5, -s * 0.3, s * 3.4, s * 1.7, s * 2.9, s * 3.4, s * 0.1, s * 1.3]), 6);
      shape(brush, skin, () => roundBox(brush, -s * 0.05, -s * 0.8, s * 1.05, s * 2.1, s * 0.5), 6);
      for (let i = 3; i >= 0; i--) shape(brush, skin, () => roundBox(brush, -s * (i === 3 ? 0.62 : 0.82), -s * 0.8 + i * s * 0.5, s * 1.2, s * 0.52, s * 0.26), 5);
    });
  }

  // An arm that comes up from the bottom and holds up a phone. paint shows what is on the phone.
  function drawPhone(brush, x, y, wide, tall, turn, skin, sleeve, paint) {
    at(brush, x, y, turn, 1, () => {
      shape(brush, sleeve, () => polygon(brush, [-wide * 0.34, tall * 0.8, wide * 0.36, tall * 0.8, wide * 0.5, tall * 2.2, -wide * 0.5, tall * 2.2]), 6);
      shape(brush, skin, () => roundBox(brush, -wide * 0.3, tall * 0.3, wide * 0.62, tall * 0.62, wide * 0.24), 6);
      shape(brush, "#3c3350", () => roundBox(brush, -wide / 2, -tall / 2, wide, tall, 16), 5);
      brush.save();
      brush.beginPath();
      roundBox(brush, -wide / 2 + 9, -tall / 2 + 11, wide - 18, tall - 22, 8);
      brush.clip();
      paint(brush);
      brush.restore();
      for (let i = 0; i < 4; i++) shape(brush, skin, () => roundBox(brush, wide * 0.3, tall * 0.02 + i * tall * 0.12, wide * 0.27, tall * 0.13, tall * 0.06), 4);
      shape(brush, skin, () => roundBox(brush, -wide * 0.58, tall * 0.04, wide * 0.26, tall * 0.36, wide * 0.12), 4);
    });
  }

  // A yellow star with a kind shine.
  function paintStar(pen, x, y, s) {
    shape(pen, "#f2b134", () => star(pen, x, y, 5, s, s * 0.5, 0), 6, () => {
      flat(pen, YELLOW, () => polygon(pen, [x - s, y - s, x + s * 0.1, y - s, x - s * 0.1, y + s, x - s, y + s]));
      flat(pen, "#fff2b8", () => star(pen, x - s * 0.12, y - s * 0.1, 5, s * 0.45, s * 0.2, 0));
    });
  }


  // ==========================================================
  //  4. THE MOMENTS
  //  still(pen, box, a)          things that never move. Painted once
  //  live(brush, room, t, box, a)    people and everything that moves
  // ==========================================================

  const MOMENTS = [];

  // ---------- 0. a long gray wall with nothing on it ----------
  MOMENTS[0] = {
    still(pen, box, a) {
      const foot = a.floor - 40;
      fill(pen, box.left, box.top, box.wide, box.tall, "#a3a2ab");
      for (let x = box.middle - 780; x < box.right; x += 260) { fill(pen, x, box.top, 4, foot - box.top, "#8f8e99"); fill(pen, x + 4, box.top, 3, foot - box.top, "#b4b3bb"); }
      flat(pen, "rgba(255, 255, 255, 0.1)", () => polygon(pen, [box.left, box.top, box.middle, box.top, box.middle - 180, foot, box.left, foot]));
      fill(pen, box.left, foot, box.wide, box.bottom - foot, "#7d7c88");
      fill(pen, box.left, foot - 14, box.wide, 14, "#8f8e99");
      fill(pen, box.left, foot, box.wide, 5, INK);
      fill(pen, box.left, foot + 5, box.wide, 26, SHADE);
    },
    live() {}
  };

  // ---------- 1. a friend tells a friend ----------
  const STOOPS = [["#2f6f68", "#b5533c"], ["#c8443c", "#d59a4e"], ["#3f5a86", "#a8483f"]];
  const street1 = (box, a) => ({ foot: box.bottom - (a.up ? 385 : 96), step: a.up ? 196 : 244 });
  MOMENTS[1] = {
    still(pen, box, a) {
      const { foot, step } = street1(box, a);
      for (let i = -3; i < 4; i++) paintStoopHouse(pen, a.cx + i * step - step / 2, box.top, step, foot, STOOPS[(i + 4) % 3], i + 5);
      paintSidewalk(pen, box, foot);
      for (let i = -3; i < 4; i++) paintSteps(pen, a.cx + i * step, foot + 24);
      paintLight(pen, box, SUN, -0.05);
      const pole = a.cx + step / 2;
      if (a.up) { paintPole(pen, pole, box.bottom - 46, box.top - 20); paintPoster(pen, pole, box.bottom - 205, 196, 228, "mat"); }
      else { paintPole(pen, pole, foot + 54, box.top - 20); paintPoster(pen, pole, foot - 88, 132, 154, "mat"); }
    },
    live(brush, room, t, box, a) {
      const { foot, step } = street1(box, a), size = a.up ? 1.5 : 1.4, y = foot - 26;
      const wakes = [-1, 0.9, 2.1], heads = y - 100 * size;
      wakes.forEach((from, i) => person(brush, viewer(1, i + 1), glide(t, from, 0.5) < 1 ? "stand" : i === 2 ? "cheer" : t < wakes[i + 1] + 0.5 ? "talk" : "wave",
                                        a.cx + (i - 1) * step, y, t + i, { size, awake: glide(t, from, 0.5), flip: i === 1 && t < 1.2 }));
      const way = glide(t, 0.35, 0.7) + glide(t, 1.5, 0.75);                                  // the whisper hops from stoop to stoop
      const x = a.cx + (way - 1) * step - step * 0.02, hop = Math.sin((way % 1) * Math.PI) * 40 + Math.max(0, way - 1.6) * 100;
      at(brush, x, heads - 48 - hop, 0, pop(t, 0) * 0.98, () => { drawBubble(brush, 0, 0, 104, 74); sketchMat(brush, 1, 0, 26); });
      drawPigeon(brush, a.cx - step * 0.62, foot + (a.up ? 250 : 60), t);
      drawPigeon(brush, a.cx - step * 0.98, foot + (a.up ? 268 : 66), t + 1, true);
    }
  };
  function paintStoopHouse(pen, x, top, wide, foot, [door, brick], seed) {
    paintBricks(pen, x, top, wide, foot - top, brick, seed);
    fill(pen, x + wide - 9, top, 9, foot - top, SHADE);
    const mid = x + wide / 2, level = foot - 26;
    for (let y = level - 420; y > top - 120; y -= 190) paintHomeWindow(pen, mid - 42, y, 84, 112, hash(seed, y) < 0.4, pick([CREAM, "#f3c7a0", "#cfe6dc"], seed, 3));
    shape(pen, STONE, () => roundBox(pen, mid - 58, level - 236, 116, 250, 6), 5);
    shape(pen, door, () => roundBox(pen, mid - 44, level - 220, 88, 232, 4), 5, () => { fill(pen, mid - 44, level - 220, 88, 12, SHADE); fill(pen, mid + 30, level - 220, 14, 232, SHADE); });
    shape(pen, "#ffdf92", () => roundBox(pen, mid - 27, level - 202, 54, 60, 4), 4);
    shape(pen, YELLOW, () => circle(pen, mid + 30, level - 96, 5), 3);
  }
  function paintSteps(pen, x, foot) {
    for (let i = 0; i < 3; i++) shape(pen, i % 2 ? STONE : lighter(STONE, 0.35), () => roundBox(pen, x - 60 - i * 11, foot - 52 + i * 17, 120 + i * 22, 19, 4), 4);
  }

  // ---------- 2. posters you put up yourself ----------
  const park = (box, a) => ({ lawn: box.top + box.tall * (a.up ? 0.42 : 0.4), front: box.bottom - (a.up ? 175 : 40) });
  MOMENTS[2] = {
    still(pen, box, a) {
      const { lawn, front } = park(box, a), pole = a.up ? a.cx - 172 : a.cx - 300;
      paintSky(pen, box, lawn, ["#7cc4e2", "#c4e6e4", "#fdebc2"]);
      for (let i = 0; i < 9; i++) kit.paintRoundTree(pen, box.left + (i + 0.3) * box.wide / 8, lawn + 12, 74 + hash(i, 4) * 40, pick(["#5fa35a", "#4b9159", "#78b25c"], i, 5), "#7a5236");
      paintLawn(pen, box, lawn);
      const rows = a.up ? 4 : 3;
      for (let i = 0; i < rows; i++) {
        const near = i / rows, y = lawn + 36 + (front - lawn - 60) * near * near * 1.05 + near * 40;
        People.paintRow(pen, { from: box.left - 20, to: box.right + 40, y, every: 58 + near * 70, size: 0.5 + near * 0.62, poses: ["breathe", "sit", "reach", "reach"], style: "yoga", seed: 31 + i, mats: true });
      }
      paintPole(pen, a.cx + (a.up ? 214 : 330), lawn + 66, lawn - 190);
      paintPoster(pen, a.cx + (a.up ? 214 : 330), lawn - 70, 62, 76, "x", 0.09);
      paintPole(pen, pole, front + (a.up ? 60 : 20), a.under - 10);
      paintPoster(pen, pole + 6, a.under + (a.up ? 200 : 128), a.up ? 208 : 172, a.up ? 244 : 200, "x");
    },
    live(brush, room, t, box, a) {
      const { front } = park(box, a), size = a.up ? 1.6 : 1.4, pole = a.up ? a.cx - 172 : a.cx - 300;
      const mats = a.up ? [-30, 170] : [-20, 170, 360];
      mats.forEach((x, i) => {
        People.mat(brush, a.cx + x, front + 4, size * 0.95, pick([GREEN, CORAL, "#7a5bb0"], i, 2));
        drawPerson(brush, viewer(2, i + 1, "yoga"), i % 2 ? "breathe" : "reach", a.cx + x, front, t + i, { size });
      });
      person(brush, viewer(2, 5), "wave", pole + 74, front + (a.up ? 62 : 14), t, { size: size * 0.66, flip: true });          // a kid says hello to the poster
      drawPigeon(brush, pole, a.under - 8, t);
    }
  };
  function paintSky(pen, box, end, colors) {
    const sky = pen.createLinearGradient(0, box.top, 0, end);
    colors.forEach((color, i) => sky.addColorStop(i / (colors.length - 1), color));
    fill(pen, box.left, box.top, box.wide, end - box.top + 4, sky);
  }
  function paintLawn(pen, box, y) {
    fill(pen, box.left, y, box.wide, box.bottom - y, "#8cc152");
    for (let i = 0; i < 7; i++) if (i % 2) fill(pen, box.left, y + (box.bottom - y) * (i / 7) ** 1.6, box.wide, (box.bottom - y) * (((i + 1) / 7) ** 1.6 - (i / 7) ** 1.6), "#7fb54a");
    fill(pen, box.left, y, box.wide, 6, "#b7dc7a");
  }

  // ---------- 3. a storybook on a small TV ----------
  // The place of the big window and of the glass inside it, for every TV in a shop.
  function shopWindow(box, a, small) {
    const foot = a.floor - 30, high = a.up ? 330 : a.floor - 92 * a.size - a.under - 74, wide = a.up ? 452 : Math.min(small ? 520 : 600, box.wide - 200);
    const glass = { x: a.cx - wide / 2, y: a.up ? foot - 92 * a.size - high - 80 : a.under + 26, wide, tall: high };
    return { foot, glass, win: { x: glass.x - 46, y: glass.y - 40, wide: wide + 92, tall: high + 100 } };
  }
  const BOOKSHOP = { brick: "#d9a05b", awning: ["#2f8f6b", CREAM], inside: "#ffe3a3", base: "#2f6f68", curtain: "#f3c7a0" };
  MOMENTS[3] = {
    still(pen, box, a) {
      const { foot, glass, win } = shopWindow(box, a, true);
      paintShop(pen, box, win, foot, BOOKSHOP);
      paintSidewalk(pen, box, foot);
      paintLight(pen, box, SUN);
      paintTV(pen, glass.x, glass.y, glass.wide, glass.tall);
      paintBook(pen, glass.x + (a.up ? 58 : 2), win.y + win.tall + 8, 0.86);
      paintPlantPot(pen, glass.x + glass.wide - (a.up ? 20 : -4), win.y + win.tall + 6);
    },
    live(brush, room, t, box, a) {
      const { glass, win } = shopWindow(box, a, true), stops = win.x + (a.up ? 150 : 190), x = box.left - 60 + (stops - box.left + 60) * glide(t, 0, 1.1);
      drawGlass(brush, NEWS[3].letters, glass.x, glass.y, glass.wide, glass.tall, t - 0.5, a.letters);
      const walking = t < 1.05 && !calmMotion, bob = walking ? Math.abs(Math.sin(t * 9)) * 5 : 0;
      person(brush, viewer(3, 1), walking ? "walk" : "stand", x, a.floor + 12, t, { size: a.size });
      drawGroceries(brush, x + 27 * a.size, a.floor + 14 - 40 * a.size - bob, a.size * 0.8);
      const roll = glide(t, 1.15, 1.2);                                                       // oh no, an orange
      if (t > 1.1) at(brush, x + 60 * a.size + roll * 90, a.floor + 4 + roll * 16 - Math.max(0, 1 - roll * 4) * 40, roll * 7, 1, () => { shape(brush, "#f08a2c", () => circle(brush, 0, 0, 13), 4); line(brush, -2, -8, 2, -13, 4, "#3f8f5f"); });
    }
  };
  // Our own cover: a small house and a star. Not a copy of the real one.
  function paintBook(pen, x, y, s) {
    at(pen, x, y, -0.06, s, () => {
      shape(pen, "#fffaf0", () => roundBox(pen, -44, -128, 98, 126, 4), 5);
      shape(pen, "#4c6fb0", () => roundBox(pen, -52, -130, 98, 126, 5), 5, () => { fill(pen, -52, -130, 11, 126, darker("#4c6fb0", 0.3)); fill(pen, -52, -34, 98, 40, "#5fa35a"); });
      shape(pen, YELLOW, () => star(pen, 18, -104, 5, 15, 7, 0.2), 3.5);
      shape(pen, CREAM, () => roundBox(pen, -22, -58, 42, 34, 2), 4);
      shape(pen, CORAL, () => polygon(pen, [-30, -56, -1, -82, 28, -56]), 4);
      shape(pen, "#8a5a34", () => roundBox(pen, -7, -46, 13, 22, 2), 3);
    });
  }
  function paintPlantPot(pen, x, y) {
    for (let i = -2; i < 3; i++) curve(pen, [x, y - 40, x + i * 14, y - 80, x + i * 26, y - 96 + Math.abs(i) * 12], 15, INK), curve(pen, [x, y - 40, x + i * 14, y - 80, x + i * 26, y - 96 + Math.abs(i) * 12], 9, i % 2 ? "#4fae78" : "#2f8f5c");
    shape(pen, "#c8623f", () => polygon(pen, [x - 27, y - 44, x + 27, y - 44, x + 20, y, x - 20, y]), 5);
  }
  function drawGroceries(brush, x, y, s) {
    at(brush, x, y, 0, s, () => {
      for (const [dx, color] of [[-12, "#4fae78"], [-2, "#78b25c"], [8, "#4fae78"]]) curve(brush, [dx, -20, dx - 3, -48, dx + dx * 0.6, -62], 11, INK), curve(brush, [dx, -20, dx - 3, -48, dx + dx * 0.6, -62], 6, color);
      shape(brush, "#e0a25c", () => roundBox(brush, 10, -52, 13, 40, 6), 4);
      shape(brush, "#d9a873", () => polygon(brush, [-26, -28, 26, -28, 23, 26, -23, 26]), 5, () => fill(brush, 10, -30, 20, 60, SHADE));
      flat(brush, CREAM, () => roundBox(brush, -12, -8, 20, 16, 4));
    });
  }

  // ---------- 4. the whole block came to look ----------
  // Two windows and an open door, seen from inside.
  function openRoom(box, a) {
    const foot = a.up ? box.bottom - 260 : box.bottom - 120, tall = a.up ? 480 : foot - a.under - 6, half = a.up ? 122 : 128;
    const wide = a.up ? 152 : 230, gap = a.up ? 18 : clamp(box.wide / 2 - 372, 16, 70), top = foot - tall * 0.86, low = foot - tall * 0.36;
    return { foot, tall, half, windows: [a.cx - half - gap - wide, a.cx + half + gap].map(x => ({ x, y: top, wide, tall: low - top })) };
  }
  MOMENTS[4] = {
    still(pen, box, a) {
      const { foot, tall, half, windows } = openRoom(box, a);
      paintArches(pen, box, foot);
      if (a.up) for (const x of [-190, 0, 190]) paintLamp(pen, a.cx + x, box.top, a.under + 50 - Math.abs(x) * 0.12);
      for (const win of windows) shape(pen, "#a9dcea", () => roundBox(pen, win.x, win.y, win.wide, win.tall, 8), 6, () => paintBlockOutside(pen, win.x, win.y, win.wide, win.tall));
      shape(pen, "#a9dcea", () => pen.rect(a.cx - half, foot - tall, half * 2, tall + 3), 6, () => paintBlockOutside(pen, a.cx - half, foot - tall, half * 2, tall));
      flat(pen, "rgba(255, 238, 180, 0.6)", () => polygon(pen, [a.cx - half, foot + 5, a.cx + half, foot + 5, a.cx + half * 2.3, box.bottom, a.cx - half * 0.9, box.bottom]));
    },
    live(brush, room, t, box, a) {
      const { foot, tall, half, windows } = openRoom(box, a), size = a.up ? 1.75 : 1.5;
      windows.forEach((win, w) => {
        brush.save();
        brush.beginPath();
        brush.rect(win.x + 3, win.y + 3, win.wide - 6, win.tall + 6);
        brush.clip();
        for (let i = 0; i < 2; i++) {
          const who = w === 0 && i === 0 ? "meche" : viewer(4, w * 2 + i), up = pop(t, 0.3 + w * 0.35 + i * 0.5);
          drawPerson(brush, who, i ? "wave" : "stand", win.x + win.wide * (0.29 + i * 0.43), win.y + win.tall + (who === "meche" ? 22 : 38) * size + (1 - up) * 130, t + i + w, { size: size * 0.9, flip: w === 1 });
        }
        brush.restore();
        shape(brush, STONE, () => roundBox(brush, win.x - 12, win.y + win.tall - 4, win.wide + 24, 20, 5), 5);
        line(brush, win.x + win.wide / 2, win.y, win.x + win.wide / 2, win.y + 26, 5, INK);
      });
      person(brush, viewer(4, 9), "cheer", a.cx + half * 0.02, foot - 14, t + 1, { size: size * 0.94 });
      person(brush, viewer(4, 8), "wave", a.cx - half * 0.56, foot - 2, t, { size: size * 0.95 });
      person(brush, viewer(4, 5), "clap", a.cx + half * 0.55, foot - 4, t + 2, { size, flip: true });
      for (const side of [-1, 1]) drawOpenDoor(brush, a.cx + side * half, foot, tall, side, side < 0 ? 0.6 : 0.5);
      const kid = glide(t, 0.5, 0.9);                                                         // the smallest one is in already
      person(brush, viewer(4, 7), kid < 1 ? "walk" : "cheer", a.cx - half * 0.2 + kid * 40, foot + 8 + kid * (a.up ? 74 : 44), t, { size: size * 0.68 });
    }
  };
  function paintLamp(pen, x, top, y) {
    line(pen, x, top, x, y - 24, 4, INK);
    kit.glow(pen, x, y + 14, 70, "255, 226, 150", 0.7);
    shape(pen, "#ffe9a8", () => circle(pen, x, y + 8, 15), 4);
    shape(pen, "#2f6f68", () => polygon(pen, [x - 14, y - 26, x + 14, y - 26, x + 34, y + 6, x - 34, y + 6]), 5);
  }
  // A door leaf that is folded into the room.
  function drawOpenDoor(brush, x, foot, tall, side, open) {
    const far = side * 88 * open, drop = 30;
    shape(brush, "#2f6f68", () => polygon(brush, [x, foot - tall, x + far, foot - tall - drop * 0.4, x + far, foot + drop, x, foot + 3]), 6);
    for (const [from, to] of [[0.1, 0.5], [0.58, 0.9]]) shape(brush, from < 0.3 ? "#bfe3ea" : "#275e58", () => polygon(brush, [x + far * 0.2, foot - tall * (1 - from), x + far * 0.8, foot - tall * (1 - from), x + far * 0.8, foot - tall * (1 - to) + 8, x + far * 0.2, foot - tall * (1 - to)]), 4);
    shape(brush, YELLOW, () => circle(brush, x + far * 0.82, foot - tall * 0.44, 6), 3.5);
  }
  // Houses on the other side of the street, pale in the light.
  function paintBlockOutside(pen, x, y, wide, tall) {
    fill(pen, x, y, wide, tall, "#bfe5ec");
    [["#e3a98c", 0.42], ["#efcf98", 0.58], ["#d99c8c", 0.48]].forEach(([color, high], i) => {
      const left = x + i * wide / 3, top = y + tall * (1 - high) - 20;
      fill(pen, left, top, wide / 3 + 1, tall, color);
      fill(pen, left, top, wide / 3, 8, lighter(color, 0.4));
      for (let k = 0; k < 4; k++) fill(pen, left + wide * (0.05 + (k % 2) * 0.14), top + 26 + Math.floor(k / 2) * 46, wide * 0.09, 26, "#8fa9b8");
    });
    fill(pen, x, y + tall - 22, wide, 30, "#e6dcc8");
  }

  // ---------- 5. "Who are they?" ----------
  const lawn5 = (box, a) => ({ lawn: box.top + box.tall * (a.up ? 0.4 : 0.42) });
  MOMENTS[5] = {
    still(pen, box, a) {
      const { lawn } = lawn5(box, a);
      paintSky(pen, box, lawn, ["#63b5e0", "#a9dcec", "#eaf6e8"]);
      paintCity(pen, box, lawn);
      paintLawn(pen, box, lawn);
      paintSunStage(pen, a.cx + (a.up ? 40 : 160), lawn + 16, a.up ? 0.72 : 0.5);
      for (let i = 0; i < 5; i++) People.paintRow(pen, { from: box.left - 20, to: box.right + 40, y: lawn + 38 + i * i * 9 + i * 20, every: 34 + i * 15, size: 0.36 + i * 0.13, poses: ["reach", "reach", "breathe"], style: "yoga", seed: 61 + i, mats: true });
    },
    live(brush, room, t, box, a) {
      const kidY = box.bottom - (a.up ? 215 : 60), size = a.up ? 1.25 : 1.05, x = a.cx + (a.up ? 14 : 0);
      person(brush, viewer(5, 2), "film", x - (a.up ? 76 : 70), kidY - 6, t, { size: size * 1.4 });
      person(brush, viewer(5, 1), "talk", x, kidY, t, { size });
      const sway = calmMotion ? 0 : Math.sin(t * 1.6) * 0.02, rise = i => (1 - pop(t, 0.1 + i * 0.25, 0.5)) * 420;
      const phones = a.up ? [[-195, 250, 128, 196, -0.09], [205, 215, 136, 208, 0.08]] : [[-430, 215, 124, 176, -0.09], [330, 205, 136, 190, 0.07], [-250, 130, 104, 150, 0.05]];
      const skins = ["#b97a4a", "#e0a878", "#7a4729"], sleeves = [CORAL, "#4c86c6", "#7a5bb0"];
      phones.slice(0, a.up ? 2 : box.wide > 1000 ? 3 : 2).forEach(([dx, dy, wide, tall, turn], i) => {
        const px = clamp(a.cx + dx, box.left + 80, box.right - 86);
        drawPhone(brush, px, box.bottom - dy + rise(i), wide, tall, turn + sway * (i % 2 ? 1 : -1), skins[i], sleeves[i], paintOnPhone);
      });
      const ask = pop(t, 0.9);
      if (ask > 0.02) at(brush, x + 60, kidY - 100 * size - 26, 0, ask, () => {
        const letters = a.letters * 1.12;
        brush.font = "700 " + letters + "px " + FONT;
        const wide = brush.measureText("Who are they?").width + 44;
        drawBubble(brush, wide * 0.1, -20, wide, letters * 2);
        brush.textAlign = "center";
        brush.fillStyle = INK;
        brush.fillText("Who are they?", wide * 0.1, -20 + letters * 0.34);
      });
    }
  };
  // Towers nobody has built. A city of our own.
  function paintCity(pen, box, base) {
    for (let i = 0, x = box.left - 20; x < box.right; i++) {
      const wide = 46 + hash(i, 7) * 50, tall = 110 + hash(i, 8) * (box.upright ? 230 : 120), color = pick(["#9fc3d8", "#b4cfdc", "#8fb3cc", "#c3d3d6"], i, 9);
      fill(pen, x, base - tall, wide, tall + 4, color);
      fill(pen, x + wide * 0.68, base - tall, wide * 0.32, tall + 4, darker(color, 0.1));
      if (i % 3 === 1) flat(pen, color, () => polygon(pen, [x, base - tall + 1, x + wide / 2, base - tall - 34, x + wide, base - tall + 1]));
      for (let y = base - tall + 14; y < base - 20; y += 17) for (let k = 0; k < 3; k++) fill(pen, x + 7 + k * wide * 0.28, y, wide * 0.15, 8, lighter(color, 0.35));
      x += wide + 3;
    }
    for (let x = box.left; x < box.right; x += 62) kit.paintRoundTree(pen, x + hash(x, 2) * 30, base + 6, 46 + hash(x, 3) * 22, pick(["#5fa35a", "#6fae5e", "#4b9159"], x, 4), "#7a5236");
  }
  // The stage of the big lawn: a wooden sunrise. Its colors and its shape are the same as in the level (paintStage in story/lamp-lawn.js).
  // x, y is the middle of its front edge, down on the grass.
  function paintSunStage(pen, x, y, s) {
    const rays = ["#f2904e", "#fbd36b", "#e86a92", "#fff1d0", "#2fa79a", "#fbd36b", "#e86a92", "#fff1d0", "#f2904e"], ink = 5 / s;
    const half = (color, wide, edge) => { const trace = () => { pen.arc(0, -46, wide, Math.PI, 0); pen.closePath(); }; if (edge) shape(pen, color, trace, ink); else flat(pen, color, trace); };
    at(pen, x, y, 0, s, () => {
      for (const side of [-1, 1]) {                        // two towers of speakers
        for (let i = 0; i < 3; i++) {
          shape(pen, "#4b3f63", () => roundBox(pen, side * 268 - 30, -252 + i * 56, 60, 52, 8), ink * 0.8);
          flat(pen, "#8f83ab", () => circle(pen, side * 268, -227 + i * 56, 16));
        }
        fill(pen, side * 268 - 9, -84, 18, 60, INK);
      }
      rays.forEach((color, i) => {
        const from = Math.PI + i * Math.PI / rays.length, to = from + Math.PI / rays.length;
        shape(pen, color, () => { pen.moveTo(0, -46); pen.arc(0, -46, 252 + (i % 2) * 22, from, to); pen.closePath(); }, ink);
      });
      half("#fff8e6", 158, true);                          // the sun itself
      half("#ffe08a", 124);
      half("#ffc94d", 88);
      shape(pen, "#c9854b", () => roundBox(pen, -300, -46, 600, 52, 6), ink);
      fill(pen, -297, -43, 594, 9, "#f0b878");
      for (let i = 0; i < 11; i++) fill(pen, -270 + i * 54, -33, 3, 30, "rgba(70, 30, 40, 0.28)");
    });
  }
  function paintOnPhone(b) {
    fill(b, -90, -130, 180, 130, "#a9dcec");
    fill(b, -90, -14, 180, 150, "#8cc152");
    for (let i = 0; i < 3; i++) flat(b, [CORAL, GREEN, "#7a5bb0"][i], () => polygon(b, [-46 + i * 32, 6, -20 + i * 32, 6, -16 + i * 34, 20, -48 + i * 32, 20]));
    for (let i = 0; i < 3; i++) { const x = -34 + i * 33; flat(b, INK, () => circle(b, x, -22, 7)); curve(b, [x, -14, x, -4, x, 6], 9, INK); curve(b, [x - 13, -36, x - 10, -14, x, -12, x + 10, -14, x + 13, -36], 5, INK); }
    flat(b, CORAL, () => circle(b, 0, 58, 9));
  }


  // ==========================================================
  //  5. A MOMENT IS A SMALL ROOM
  // ==========================================================

  function drawMoment(brush, room, t, n) {
    const box = room.box, a = places(box, n), near = calmMotion ? 1 : 1.05 - 0.05 * glide(t, 0, 1.4);          // the picture comes to rest
    brush.save();
    brush.lineJoin = brush.lineCap = "round";
    brush.translate(box.middle, box.bottom);
    brush.scale(near, near);
    brush.translate(-box.middle, -box.bottom);
    room.painted(brush, "news" + n, (pen, box) => { pen.lineJoin = pen.lineCap = "round"; MOMENTS[n].still(pen, box, places(box, n)); });
    MOMENTS[n].live(brush, room, t, box, a);
    brush.restore();
    if (room.my.back !== undefined) drawBackOfFrame(brush, room, t, box, a);
    if (room.how.again && room.beat.hand === "newsLook" && room.beatTime > 1.5) drawGoOn(brush, box.right - 66, box.bottom - 56, t);
    if (t < 0.3 && !calmMotion) { brush.globalAlpha = 1 - t / 0.3; fill(brush, box.left, box.top, box.wide, box.tall, INK); brush.globalAlpha = 1; }
  }

  // You opened it from the wall, so it waits for you. This small mark says: tap, and it goes on.
  function drawGoOn(brush, x, y, t) {
    const hop = calmMotion ? 0 : Math.abs(Math.sin(t * 3)) * 9;
    shape(brush, YELLOW, () => polygon(brush, [x - 22, y - 20 - hop, x + 22, y - 20 - hop, x, y + 14 - hop]), 5);
  }

  // The frame of the storybook can be turned over. Its story is on its back.
  function drawBackOfFrame(brush, room, t, box, a) {
    const my = room.my, turned = my.back ? glide(room.time, my.turnedAt, 0.7) : 0, wide = Math.min(a.up ? 520 : 660, box.wide - 90), tall = a.up ? 420 : Math.min(330, box.bottom - a.under - 50), y = a.up ? (box.top + box.bottom) / 2 : (a.under + box.bottom) / 2;
    fill(brush, box.left, box.top, box.wide, box.tall, "rgba(43, 27, 51, 0.6)");
    at(brush, a.cx, y, 0, 1, () => {
      brush.scale(Math.max(0.03, Math.abs(Math.cos(turned * Math.PI))), 1);
      shape(brush, "#8a5a34", () => roundBox(brush, -wide / 2 - 26, -tall / 2 - 26, wide + 52, tall + 52, 10), 7);
      const back = turned > 0.5;
      shape(brush, back ? "#e2c08f" : CREAM, () => roundBox(brush, -wide / 2, -tall / 2, wide, tall, 4), 5);
      if (!back) { paintBook(brush, 4, 134, 2.05); return; }
      for (const [x, turn] of [[-wide / 2, 0.8], [wide / 2, -0.8]]) at(brush, x * 0.94, -tall * 0.45, turn, 1, () => fill(brush, -30, -9, 60, 18, "rgba(255, 250, 235, 0.75)"));
      letter(brush, HER.mothersDay + " " + HER.bookMoney, -wide / 2 + 28, -tall / 2 + 18, wide - 56, tall - 36, a.letters, { who: INK, when: INK, what: INK });
    });
  }
  const frameSpot = room => [{ id: "frame", x: room.box.middle, y: room.box.upright ? (room.box.top + room.box.bottom) / 2 : room.box.bottom - 210, size: 60 }];
  const BACK_OF_FRAME = [
    { hand: "tap", patience: TURN_IT, say: "Tap to turn it over.", spots: frameSpot, start: room => { room.my.back = 0; }, done: room => { room.my.back = 1; room.my.turnedAt = room.time; Sound.play("paper"); } },
    { hand: "newsLook", seconds: READ_THE_BACK, start: room => { room.my.back = 1; } }
  ];

  // The first time a moment goes on by itself. Opened again from the wall, it waits for you.
  function beatsOf(n, again) {
    const look = { hand: "newsLook", seconds: !again ? NEWS[n].seconds : n === 3 ? TURN_IT : LOOK_AGAIN, say: NEWS[n].xochi };
    return again && n === 3 ? [look, ...BACK_OF_FRAME] : [look];
  }

  const SONGS = { chain: null, villita: "villita", parks: "parks", studio: "studio", lawn: "parks", doors: null, loud: "studio", graduation: "studio", sweatfest: "sweatfest", gala: "gala", nextpage: "muralpark" };

  function makeRooms() {
    NEWS.forEach((one, n) => {
      one.draw = (brush, room, t) => drawMoment(brush, room, t, n);
      addRoom("news" + n, {
        chapter: one.lamp, name: "LSP in the news", music: SONGS[one.lamp] || null, calm: one.lamp === "doors" || one.lamp === "nextpage",
        start: () => ({}), beats: room => beatsOf(n, room.how.again), draw: one.draw
      });
    });
  }


  // ==========================================================
  //  6. WHO CAME BECAUSE OF IT
  // ==========================================================

  let newest = null;          // the frame that is new since the game was opened, and the friend who hung it: { n, who }

  function hang(n) {
    if (!NEWS[n] || n < 1 || boxes.news.hung.includes(n)) return;
    boxes.news.hung.push(n);
    keepBox("news");
    newest = { n, who: pick(MyClass.list(5), n, 2) };
  }

  // Up to three people who saw the news before this lamp. You can find the same faces in the pictures above.
  function newFaces(lampId) {
    const here = LAMPS.indexOf(lampId), list = [];
    const before = boxes.news.hung.filter(n => NEWS[n] && LAMPS.indexOf(NEWS[n].lamp) <= here).sort((a, b) => b - a);
    for (const n of before) for (let i = 1; i <= NEWS[n].brings; i++) if (list.length < NEW_FACES) list.push({ ...viewer(n, i, "yoga"), colors: {} });
    return list;
  }


  // ==========================================================
  //  7. THE WALL OF CLIPPINGS
  //  A small picture for each moment, 100 wide and 76 tall.
  // ==========================================================

  const CLIPPINGS = {
    1: p => { fill(p, 0, 0, 100, 76, "#d59a4e"); paintPole(p, 50, 90, -10); paintPoster(p, 50, 38, 52, 60, "mat"); },
    2: p => { fill(p, 0, 0, 100, 76, "#a9dcec"); fill(p, 0, 50, 100, 30, "#8cc152"); paintPole(p, 50, 90, -10); paintPoster(p, 50, 36, 50, 58, "x", 0.08); },
    3: p => { fill(p, 0, 0, 100, 76, "#ffe3a3"); tinyTV(p, 50, 40, 1, b => paintBook(b, 2, 22, 0.32)); },
    4: p => { fill(p, 0, 0, 100, 76, "#f3efe6"); fill(p, 0, 62, 100, 20, "#9aa0ab"); shape(p, YELLOW, () => p.rect(34, 14, 32, 50), 3); flat(p, "#fff2b8", () => polygon(p, [34, 64, 66, 64, 82, 80, 28, 80])); tinyPeople(p, [[42, 40], [58, 42]], 0.9); shape(p, "#2f6f68", () => polygon(p, [34, 14, 20, 9, 20, 70, 34, 64]), 3); shape(p, "#2f6f68", () => polygon(p, [66, 14, 80, 9, 80, 70, 66, 64]), 3); },
    5: p => { fill(p, 0, 0, 100, 76, "#a9dcec"); fill(p, 0, 46, 100, 40, "#8cc152"); shape(p, "#3c3350", () => roundBox(p, 32, 8, 36, 56, 6), 3); at(p, 50, 36, 0, 0.27, paintClip(-54, -82, 108, 160, paintOnPhone)); shape(p, "#b97a4a", () => roundBox(p, 38, 60, 24, 30, 8), 3); },
  };
  function paintClip(x, y, wide, tall, paint) { return b => { b.beginPath(); roundBox(b, x, y, wide, tall, 14); b.clip(); paint(b); }; }
  function tinyTV(p, x, y, s, paint) {
    at(p, x, y, 0, s, () => {
      for (const side of [-1, 1]) line(p, 0, -24, side * 13, -36, 3, INK);
      shape(p, WOOD, () => roundBox(p, -36, -26, 72, 54, 8), 3.5);
      shape(p, SCREEN, () => roundBox(p, -29, -20, 58, 38, 5), 3);
      paint(p);
    });
  }
  function tinyPeople(p, list, s, color = INK) { for (const [x, y] of list) { flat(p, color, () => circle(p, x, y - 4 * s, 4.6 * s)); line(p, x, y + 3 * s, x, y + 14 * s, 6 * s, color); curve(p, [x - 7 * s, y - 9 * s, x - 6 * s, y + 3 * s, x, y + 3 * s, x + 6 * s, y + 3 * s, x + 7 * s, y - 9 * s], 3 * s, color); } }
  // As big as they fit into the frame.
  function bigWords(p, words, wide, tall) {
    p.textAlign = "center";
    p.fillStyle = INK;
    for (let size = 70; size > 6; size--) {
      p.font = "800 " + size + "px " + FONT;
      const lines = evenLines(p, words, wide - 16);
      if (lines.length * size * 1.16 > tall - 12 || lines.some(text => p.measureText(text).width > wide - 16)) continue;
      lines.forEach((text, i) => p.fillText(text, wide / 2, tall / 2 + (i - (lines.length - 1) / 2) * size * 1.16 + size * 0.35));
      return;
    }
  }

  // Where every frame and every nail is. The left third of the wall stays empty: other papers hang there.
  // The wall is a grid. Everybody takes the next free place, and the frame with the words takes four of them.
  // close: everything that hangs there. Then the wall has only as many rows as that needs, and every frame gets big.
  const BIG_FRAME = 6;
  function hangingPlan(x, y, wide, tall, close) {
    const left = x + wide / 3, room = wide - wide / 3, most = NEWS.length - 1 + 3 + EMPTY_NAILS, taken = new Set();
    const rowsWith = columns => close ? rowsFor(close, columns) : Math.ceil(most / columns);
    const sizeWith = columns => Math.min(room / columns * 0.84 / 116, tall / rowsWith(columns) * 0.8 / 112);
    const columns = (close ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [3, 4, 5, 6, 7, 8, 9, 10]).sort((a, b) => sizeWith(b) - sizeWith(a))[0], size = sizeWith(columns);          // as big as they can be
    const cellW = room / columns, cellH = tall / rowsWith(columns);
    return n => {
      const more = n === BIG_FRAME ? 1 : 0, { column, row } = nextPlace(n, columns, taken);
      return { n, size, x: left + (column + 0.5 + more / 2) * cellW + (hash(n, 41) - 0.5) * cellW * 0.07, y: y + (row + 0.54 + more / 2) * cellH + (hash(n, 42) - 0.5) * cellH * 0.08,
               turn: (hash(n, 43) - 0.5) * (more ? 0.03 : 0.09), wide: 116 + more * cellW / size, tall: 92 + more * cellH / size };
    };
  }

  function nextPlace(n, columns, taken) {
    const more = n === BIG_FRAME ? 1 : 0;
    for (let cell = 0; ; cell++) {
      const column = cell % columns, row = Math.floor(cell / columns), cells = more ? [cell, cell + 1, cell + columns, cell + columns + 1] : [cell];
      if (column + more >= columns || cells.some(one => taken.has(one))) continue;
      for (const one of cells) taken.add(one);
      return { column, row };
    }
  }

  function rowsFor(list, columns) {
    const taken = new Set();
    for (const n of list) nextPlace(n, columns, taken);
    return Math.floor(Math.max(...taken) / columns) + 1;
  }

  let wall = null;          // the finished wall, painted once: { key, picture, frames }

  // more: { floor, t, size } is only for My room. Then the friend who hung the newest frame still stands next to it.
  function drawWall(brush, x, y, wide, tall, more) {
    const hung = boxes.news.hung.filter(n => NEWS[n] && n > 0).sort((a, b) => a - b);          // in the order of the story: the poster first, the star last
    const m = brush.getTransform(), sharp = clamp(Math.hypot(m.a, m.b), 0.5, 2), close = Boolean(more && more.close), key = [hung, x, y, wide, tall, sharp.toFixed(2), close].join();
    if (!wall || wall.key !== key) wall = paintWall(key, hung, x, y, wide, tall, sharp, close);
    brush.drawImage(wall.picture, x, y - 20, wide, tall + 20);
    if (more && newest) drawWhoHungIt(brush, wall.frames.find(one => one.n === newest.n), more);
  }

  function paintWall(key, hung, x, y, wide, tall, sharp, close) {
    const nails = Array.from({ length: EMPTY_NAILS }, (_, i) => NEWS.length + 1 + i);
    const where = hangingPlan(x, y, wide, tall, close && [...hung, ...nails]), frames = hung.map(where), picture = kit.hiddenCanvas(wide, tall + 20, sharp, pen => {
      pen.translate(-x, 20 - y);
      for (const frame of frames) paintFrame(pen, frame);
      for (const nail of nails) { const spot = where(nail); paintNail(pen, spot.x, spot.y - 30 * spot.size, spot.size); }
    });
    return { key, picture, frames };
  }

  // One hand is on the frame. Is it too high up? Then there is a ladder.
  function drawWhoHungIt(brush, frame, { floor, t = 0, size = 1 }) {
    if (!frame) return;
    const x = frame.x - frame.wide / 2 * frame.size - 38 * size, feet = Math.min(floor, frame.y + 58 * size);
    if (feet < floor - 8) {
      for (const side of [-1, 1]) kit.inkedLine(brush, x + side * 17 * size, feet - 6, x + side * 25 * size, floor, 6 * size, "#c98a4b");
      for (let y = feet + 2; y < floor - 8; y += 24 * size) kit.inkedLine(brush, x - 20 * size, y, x + 20 * size, y, 6 * size, "#e0a25c");
    }
    drawPerson(brush, newest.who, "handOut", x, feet, t, { size, reach: 1 });
  }

  function paintNail(pen, x, y, s) {
    line(pen, x, y, x + 7 * s, y + 10 * s, 3.4 * s, SHADE);
    shape(pen, "#c9ced8", () => circle(pen, x, y, 4.2 * s), 2.4 * s);
  }

  function paintFrame(pen, { n, x, y, size, turn, wide, tall }) {
    const w = wide / 2, h = tall / 2, glass = () => { pen.beginPath(); pen.rect(8 - w, 8 - h, wide - 16, tall - 16); };
    at(pen, x, y, turn, size, () => {
      for (const side of [-1, 1]) line(pen, 0, -h - 12, side * 26, 2 - h, 2.4, INK);
      flat(pen, SHADE, () => roundBox(pen, 6 - w, 8 - h, wide, tall + 2, 4));
      shape(pen, pick(["#b8733f", "#8a5a34", "#e9a23b", "#2f6f68", "#c8443c"], n, 12), () => roundBox(pen, -w, -h, wide, tall, 5), 4);
      pen.save();
      glass();
      pen.clip();
      pen.translate(8 - w, 8 - h);
      CLIPPINGS[n](pen, wide - 16, tall - 16);
      pen.restore();
      glass();
      pen.lineWidth = 3;
      pen.strokeStyle = INK;
      pen.stroke();
      flat(pen, "rgba(255, 255, 255, 0.16)", () => polygon(pen, [8 - w, 42 - h, 44 - w, 8 - h, 64 - w, 8 - h, 8 - w, 64 - h]));
      shape(pen, "#c9ced8", () => circle(pen, 0, -h - 13, 4), 2.4);
    });
  }


  // Which frame is under this place? The number of the moment, or null.
  function frameAt(x, y) {
    if (!wall) return null;
    const finger = 22 / view.scale, outside = (away, half) => Math.max(0, away - half);
    const near = wall.frames.map(one => {
      const dx = Math.abs(one.x - x), dy = Math.abs(one.y - y), w = one.wide / 2 * one.size, h = one.tall / 2 * one.size;
      return { n: one.n, hit: dx <= Math.max(finger, w + 4) && dy <= Math.max(finger, h + 6), away: Math.hypot(outside(dx, w), outside(dy, h)), middle: Math.hypot(dx, dy) };
    }).filter(one => one.hit).sort((a, b) => a.away - b.away || a.middle - b.middle)[0];
    return near ? near.n : null;
  }

  // From the wall of My room: look at a moment again, then after() brings you back.
  function look(n, after) {
    if (newest && newest.n === n) newest = null;          // now you have seen it. The friend can go home
    if (NEWS[n]) startRoom("news" + n, after, { again: true }); else after();
  }

  makeRooms();
  return { hang, newFaces, drawWall, frameAt, look };
})();


// ============================================================
//  HOW YOU LOOK AT THE NEWS
//  It goes on by itself. A tap goes on as soon as you had a moment
//  to look. Keep a finger down and it waits, so you can read in peace.
// ============================================================

addHand("newsLook", {
  quietIsRight: true,
  step(room, beat) {
    const looking = room.finger && room.time - room.finger.since > 0.3 && room.beatTime < beat.seconds + LOOK_LONGER;
    const goesOn = room.my.tapped === room.beatNow ? READ_IT_FIRST : beat.seconds;
    if (room.beatTime > goesOn && !looking) room.done();
  },
  tap(room) { if (room.beatTime > SEE_IT_FIRST) room.my.tapped = room.beatNow; },      // an early tap is not forgotten: see step
  up(room) { this.tap(room); },
  keyUp(room, beat, name) { if (name === "jump") this.tap(room); },
  play: () => [["wait", 1], ["tap"]]
});

// The step of a chapter: ["news", 3]. A number nobody knows goes on at once.
addStep("news", n => {
  if (!NEWS[n]) { console.warn("news.js has no moment", n); return nextStep(); }
  News.hang(n);
  startRoom("news" + n, nextStep);
});
