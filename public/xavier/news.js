// ============================================================
//  NEWS: how people find out about LSP.
//
//  First a friend tells a friend. Then there is a poster, then a
//  small TV, and every time more people know our name.
//
//  NEWS is the list of moments. In a chapter a moment is one step:
//      ["news", 3]        shows it, hangs it on the wall, and goes on
//
//  The names, the dates and the words are true. Don't change them
//  unless a grown-up says where the new ones come from.
//  A moment never gives coins. It brings PEOPLE: that is "brings".
//  song: what the band plays.   calm: this is a quiet one.
//  big: on the wall this one gets a frame as big as four others.
//  flies: so many seconds the paper is on its way. Before that nobody can read it.
//  \u00a0 in the letters is a space that keeps two words on one line.
//
//  Try this: change "seconds", or a color in the pictures below.
// ============================================================

const NEWS = [
  { lamp: "chain", seconds: 3, brings: 0, letters: "", xochi: "" },
  { lamp: "villita", song: "villita", seconds: 5, brings: 1, letters: "", xochi: "How do people find us? A friend tells a friend." },
  { lamp: "parks", song: "parks", seconds: 4, brings: 2, letters: "", xochi: "No cameras here today. Just a lot of mats!" },
  { lamp: "parks", song: "parks", seconds: 5, brings: 1, letters: "WTTW News. September 9, 2023. Her children's book, Homecoming: El Viaje a Mi Hogar.", xochi: "The news came! For a storybook." },
  { lamp: "studio", song: "studio", seconds: 4, brings: 2, letters: "", xochi: "The door is open, and the whole block came to look." },
  { lamp: "lawn", song: "parks", seconds: 4, brings: 2, letters: "", xochi: "People are starting to ask our name." },
  { lamp: "doors", calm: true, big: true, seconds: 5, brings: 0, letters: "CBS News Chicago. January 30, 2026. The day the doors stayed open.", xochi: "The news came. But look who came first." },
  { lamp: "loud", song: "studio", seconds: 5, brings: 2, letters: "NBC 5 Chicago. March 2026. A story about LSP for Women's History Month.", xochi: "We're on TV! In the taco shop window!" },
  { lamp: "loud", song: "studio", flies: 0.5, seconds: 5, brings: 2, letters: "Chicago Reader, Best of Chicago 2025. Best Latina-owned inclusive wellness studio.", xochi: "We're in the paper! It says: best." },
  { lamp: "graduation", song: "studio", flies: 1, seconds: 5, brings: 1, letters: "Negocios Now, 40 Under 40. March 14, 2026. Margarita, for her work with the community.", xochi: "Shh. She hasn't seen it yet." },
  { lamp: "graduation", song: "studio", flies: 0.8, seconds: 5, brings: 2, letters: "WGN, Daytime Chicago. Making yoga accessible to all.", also: "WGN9, Around Town. 2026. A visit to the studio.", xochi: "They said: yoga is for everybody. Wave!" },
  { lamp: "sweatfest", song: "sweatfest", flies: 1.2, seconds: 5, brings: 2, letters: "Chicago Reader. August 21, 2026. Graduation night at the Pilsen studio.", xochi: "They wrote about your night!" },
  { lamp: "gala", song: "gala", seconds: 8, brings: 3, letters: "ABC7 Chicago, Windy\u00a0City\u00a0Weekend. September 25, 2026. How a community came together.", xochi: "On TV, the same day as the gala!" },
  { lamp: "nextpage", song: "muralpark", calm: true, seconds: 8, brings: 0, letters: "Chicago Innovation Awards. November 17, 2026. A Chicago Neighborhood Award for the 200 Hour Yoga Teacher Training.", xochi: "That's the training YOU did!" }
];

const SEE_IT_FIRST = 0.8;       // a very quick tap comes from the picture before. It does not count yet
const READ_IT_FIRST = 2.5;     // the words are there. You tapped sooner than this? Then the picture stays until now, so you see what it says, and goes on by itself
const READ_MORE_FIRST = 4;     // the same for a moment with letters in its picture. That is more to read, so it stays longer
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
      for (const text of evenLines(brush, part.trim(), wide)) rows.push({ text, size, font: brush.font, wide: brush.measureText(text).width, kind: i ? /\d{4}\.\s*$/.test(part) ? "when" : "what" : "who" });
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
      if (set.tall <= tall && set.rows.every(row => row.wide <= wide) || big === 1) return fitted[key] = set;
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

  // ---------- 6. January 30, 2026. Quiet. Nobody inside looks at the TV ----------
  const TAQUERIA = { brick: "#b5533c", awning: ["#d9403a", CREAM], inside: "#ffd98a", base: "#7d2f3d", curtain: "#f3c7a0", lit: true };
  function throughDoor(box, a) {
    const foot = a.up ? box.bottom - 420 : box.bottom - 150, top = a.up ? a.under + 10 : a.under - 4, wide = a.up ? 452 : Math.min(690, box.wide - 260);
    return { foot, top, door: { x: a.cx - wide / 2, y: top, wide, tall: foot - top }, glass: { x: a.cx - wide / 2 + 44, y: top + (a.up ? 78 : 40), wide: wide - 88, tall: a.up ? 250 : foot - top - 128 } };
  }
  MOMENTS[6] = {
    still(pen, box, a) {
      const { foot, door, glass } = throughDoor(box, a);
      paintArches(pen, box, foot, 0.2);
      shape(pen, TAQUERIA.brick, () => pen.rect(door.x, door.y, door.wide, door.tall + 3), 6, () => {
        const win = { x: glass.x - 30, y: glass.y - 30, wide: glass.wide + 60, tall: glass.tall + 84 };
        paintShop(pen, { left: door.x, right: door.x + door.wide, top: door.y - 80, bottom: foot, middle: a.cx, wide: door.wide, upright: false }, win, foot - 24, TAQUERIA);
        fill(pen, door.x, door.y, door.wide, door.tall, "rgba(51, 40, 90, 0.42)");                           // evening outside
        paintTV(pen, glass.x, glass.y, glass.wide, glass.tall);
        fill(pen, door.x, foot - 24, door.wide, 40, "#8d8ab0");
        for (let x = door.x; x < door.x + door.wide; x += 46) flat(pen, "#eef2fb", () => oval(pen, x + 20, foot - 22, 34, 8 + hash(x, 2) * 5));      // snow on the curb
      });
      flat(pen, "rgba(255, 206, 120, 0.42)", () => polygon(pen, [box.left, foot + 5, box.right, foot + 5, box.right, box.bottom, box.left, box.bottom]));       // the lamps in here are warm
    },
    live(brush, room, t, box, a) {
      const { foot, door, glass } = throughDoor(box, a);
      drawGlass(brush, NEWS[6].letters, glass.x, glass.y, glass.wide, glass.tall, 9, a.letters);
      drawSnow(brush, door, foot, t, glass);
      drawOpenDoor(brush, door.x, foot, door.tall, -1, a.up ? 0.62 : 0.8);
      const open = a.up ? 0.62 : 0.8, edge = door.x + door.wide + 88 * open, hand = foot - door.tall * 0.36;
      drawHolder(brush, edge, hand, foot + 30, a.up ? 1.9 : 1.6);
      drawOpenDoor(brush, door.x + door.wide, foot, door.tall, 1, open);
      drawMitten(brush, edge - 20, hand);
      // The end of a class: rows of mats, and everybody lies the same way. Doña Meche is in the middle of the front row, and her pot is next to her.
      const size = a.up ? 1.5 : 1.15, near = a.up ? 1 : Math.min(1, (box.wide / 2 - 90) / 330);
      const rows = a.up ? [[-136, 84], [118, 84], [-136, 186], [118, 186], [-20, 290]] : [[-330, 50], [-110, 50], [110, 50], [330, 50], [-220, 122], [0, 122], [220, 122]];
      const who = a.up ? [viewer(6, 1), "beto", "xavier", "you", "meche"] : [viewer(6, 1), "beto", viewer(6, 2), viewer(6, 3), "xavier", "meche", "you"];
      rows.forEach(([dx, dy], i) => drawResting(brush, who[i], a.cx + dx * near, foot + dy, size * (1 + dy / 1600), t));
      drawWarmPot(brush, a.cx + (a.up ? 124 : 108 * near), foot + (a.up ? 296 : 128), size * 1.3, t);
    }
  };
  // Snow falls outside, slowly.
  function drawSnow(brush, door, foot, t, glass) {
    for (let i = 0; i < 60; i++) {
      const part = (hash(i, 51) + (calmMotion ? 0 : t * (0.05 + hash(i, 52) * 0.05))) % 1, x = door.x + 14 + hash(i, 53) * (door.wide - 28) + Math.sin(part * 9 + i) * 8, y = door.y + 12 + part * (foot - door.y - 34);
      if (x > glass.x - 20 && x < glass.x + glass.wide + 20 && y > glass.y - 20 && y < glass.y + glass.tall + 40) continue;         // never on the words
      flat(brush, "rgba(255, 255, 255, 0.85)", () => circle(brush, x, y, 2.5 + hash(i, 54) * 3));
    }
  }
  // Somebody lies on a mat, and their breath goes slowly up and down. The whole room breathes together.
  function drawResting(brush, who, x, y, size, t) {
    const small = who === "xavier" ? 0.72 : 1, m = size * 1.16 * small;
    shape(brush, matColor(who), () => polygon(brush, [x - 46 * m, y - 9 * m, x + 48 * m, y - 9 * m, x + 56 * m, y + 8 * m, x - 56 * m, y + 8 * m]), 4);
    line(brush, x - 43 * m, y - 6 * m, x + 46 * m, y - 6 * m, 2.5, "rgba(255, 255, 255, 0.5)");
    at(brush, x, y, 0, 1, () => { brush.scale(1, 1 + (calmMotion ? 0 : Math.sin(t * 1.5) * 0.035)); drawPerson(brush, who, "rest", 0, 0, t, { size }); });
  }
  // The blue pot she brought. It is still warm.
  function drawWarmPot(brush, x, y, s, t) {
    flat(brush, SHADE, () => oval(brush, x + 3, y, 20 * s, 5 * s));
    shape(brush, "#4c86c6", () => roundBox(brush, x - 14 * s, y - 20 * s, 28 * s, 20 * s, 5 * s), 4, () => fill(brush, x - 14 * s, y - 8 * s, 28 * s, 8 * s, "#3a6ba6"));
    shape(brush, "#6ba4dc", () => roundBox(brush, x - 16 * s, y - 25 * s, 32 * s, 6 * s, 3 * s), 4);
    shape(brush, YELLOW, () => circle(brush, x, y - 28 * s, 3 * s), 3);
    const w = calmMotion ? 0 : Math.sin(t * 2) * 3;
    for (const dx of [-5, 6]) curve(brush, [x + dx * s, y - 34 * s, x + dx * s + 6 + w, y - 40 * s, x + dx * s - w, y - 47 * s], 4, "rgba(255, 255, 255, 0.75)");
  }
  // Somebody stands behind the door and holds it. You see a mitten, a sleeve, a bit of a winter coat and a boot.
  // Nobody says who it is.
  function drawHolder(brush, edge, hand, floor, s) {
    const shoulder = floor - 82 * s;
    shape(brush, "#5a4030", () => roundBox(brush, edge - 24, floor - 20, 24 + 13 * s, 21, 9), 5);
    shape(brush, "#4c6fb0", () => roundBox(brush, edge - 44, shoulder, 44 + 9 * s, 72 * s, 15), 6, () => fill(brush, edge - 44, shoulder + 62 * s, 90, 30, SHADE));
    const sleeve = [edge - 12, shoulder + 20 * s, edge + 52, (shoulder + hand) / 2 + 22 * s, edge - 2, hand + 4];
    curve(brush, sleeve, 40, INK);
    curve(brush, sleeve, 28, "#5d82c6");
  }
  function drawMitten(brush, x, y) {
    shape(brush, CREAM, () => roundBox(brush, x + 6, y - 22, 22, 54, 9), 5);
    shape(brush, CORAL, () => { roundBox(brush, x - 32, y - 20, 44, 46, 21); }, 6);
    shape(brush, CORAL, () => roundBox(brush, x - 24, y - 34, 18, 30, 9), 5);
    flat(brush, CREAM, () => star(brush, x - 10, y + 5, 6, 10, 5, 0));
  }

  // ---------- 7. the TV in the taco shop window ----------
  MOMENTS[7] = {
    still(pen, box, a) {
      const { foot, glass, win } = shopWindow(box, a);
      paintShop(pen, box, win, foot, TAQUERIA);
      paintSidewalk(pen, box, foot);
      if (!a.up) paintTacoSign(pen, win.x + win.wide + 96, win.y + 60);
      paintLight(pen, box, SUN, 0);
      paintTV(pen, glass.x, glass.y, glass.wide, glass.tall);
    },
    live(brush, room, t, box, a) {
      const { glass } = shopWindow(box, a), gap = Math.min(a.up ? 104 : 132, (box.wide / 2 - 40 * a.size) / 2.35), far = calmMotion ? 0 : 1;       // the last one in the row stays in the picture
      drawGlass(brush, NEWS[7].letters, glass.x, glass.y, glass.wide, glass.tall, t - 0.2, a.letters);
      const people = [[viewer(7, 1), -2.25, "clap"], ["meche", -1.25, "cheer"], ["you", -0.3, "cheer"], [viewer(7, 2), 0.62, "talk"], ["beto", 1.5, "clap"], [viewer(7, 5), 2.35, "wave"]];
      people.forEach(([who, place, pose], i) => {
        const from = place < 0 ? -1 : 1, come = glide(t, i * 0.14, 0.7), x = a.cx + place * gap + from * (1 - come) * 260 * far;
        person(brush, who, come < 1 ? "walk" : pose, x, a.floor + (i % 2) * 18, t + i, { size: a.size, flip: place > 0 });
      });
      person(brush, "xavier", "cheer", a.cx + gap * 0.18, a.floor + (a.up ? 84 : 30), t + 0.4, { size: a.size });
      drawPigeon(brush, box.left + 70, a.floor + (a.up ? 76 : 26), t);
    }
  };
  function paintTacoSign(pen, x, y) {
    line(pen, x - 40, y - 62, x + 48, y - 62, 8, INK);
    for (const dx of [-26, 34]) line(pen, x + dx, y - 62, x + dx, y - 26, 4, INK);
    shape(pen, "#78b25c", () => { for (let i = 0; i < 5; i++) circle(pen, x - 36 + i * 20, y - 18 - Math.sin((i + 0.5) / 5 * Math.PI) * 22, 13); }, 4);
    for (let i = 0; i < 3; i++) shape(pen, "#d9483f", () => circle(pen, x - 18 + i * 22, y - 28, 8), 3);
    shape(pen, "#f2b84b", () => { pen.moveTo(x - 54, y + 16); pen.arc(x + 4, y + 16, 56, Math.PI, TAU); pen.closePath(); }, 5, () => { for (const [dx, dy] of [[-24, 0], [6, -18], [30, 2]]) flat(pen, "#d08f2e", () => circle(pen, x + dx, y + dy, 4)); });
  }

  // ---------- 8. the newspaper box on the corner ----------
  function corner(box, a) {
    const wide = a.up ? 520 : Math.min(660, box.wide - 210), tall = a.up ? 360 : box.bottom - a.under - 184, y = a.under + (a.up ? 175 : 94);
    return { foot: box.bottom - (a.up ? 240 : 96), paper: { x: a.cx - wide / 2, y, wide, tall } };
  }
  MOMENTS[8] = {
    still(pen, box, a) {
      const { foot, paper } = corner(box, a);
      paintSky(pen, box, foot, ["#8fcbe2", "#d5ebe4", "#fde9c0"]);
      paintBricks(pen, box.left, a.under - 40, a.cx - box.left - (a.up ? 130 : 250), foot - a.under + 40, "#c56f4f", 3);
      paintBricks(pen, a.cx + (a.up ? 140 : 270), a.under - 10, box.right, foot - a.under + 10, "#dba35f", 6);
      for (const [x, lit] of [[a.cx - (a.up ? 262 : 500), true], [a.cx + (a.up ? 170 : 400), false]]) paintHomeWindow(pen, x, a.under + (a.up ? 34 : 60), a.up ? 78 : 96, a.up ? 100 : 124, lit);
      paintSidewalk(pen, box, foot);
      const top = paper.y + paper.tall - 34, half = a.up ? 190 : 220;
      shape(pen, CORAL, () => roundBox(pen, a.cx - half, top, half * 2, box.bottom - top - (a.up ? 90 : -30), 16), 6, () => {
        fill(pen, a.cx - half, top, half * 2, 12, "#ff8a63");
        fill(pen, a.cx + half - 34, top, 40, 600, SHADE);
      });
      shape(pen, INK, () => roundBox(pen, a.cx - half + 34, top + 62, half * 2 - 130, 20, 8), 3);
      shape(pen, "#c9ced8", () => circle(pen, a.cx + half - 58, top + 72, 19), 5);
      line(pen, a.cx + half - 58, top + 62, a.cx + half - 58, top + 82, 5, INK);
      if (a.up) for (const side of [-1, 1]) shape(pen, "#8f2f22", () => roundBox(pen, a.cx + side * (half - 46) - 18, box.bottom - 94, 36, 40, 5), 5);
    },
    live(brush, room, t, box, a) {
      const { paper } = corner(box, a), size = a.up ? 2 : 1.5, open = 0.16 + 0.84 * pop(t, 0.15, 0.5), rise = pop(t, 0.3, 0.5);
      const gap = a.up ? 158 : 190;
      [viewer(8, 1), viewer(8, 2), viewer(8, 4)].forEach((who, i) => drawPerson(brush, who, "stand", a.cx + (i - 1) * gap, paper.y + 50 * size + (1 - rise) * 80 + (calmMotion ? 0 : Math.sin(t * 2 + i * 2) * 3), t + i, { size, flip: i === 2 }));
      brush.save();
      brush.translate(a.cx, 0);
      brush.scale(open, 1);
      drawOpenPaper(brush, -paper.wide / 2, paper.y, paper.wide, paper.tall);
      brush.restore();
      if (t > 0.55) letter(brush, NEWS[8].letters, paper.x + 24, paper.y + 14, paper.wide - 48, paper.tall - 92, a.letters, ON_PAPER);
      if (t > 0.6) for (const [dx, skin] of [[-0.5, viewer(8, 1).skin], [0.5, viewer(8, 4).skin]]) drawFingers(brush, a.cx + dx * (paper.wide - 70), paper.y - 4, skin);
      drawPigeon(brush, a.cx + (a.up ? 232 : 330), box.bottom - (a.up ? 100 : 24), t, true);
    }
  };
  // Four fingers over the top edge of a paper.
  function drawFingers(brush, x, y, skin) { for (let i = 0; i < 4; i++) shape(brush, skin, () => roundBox(brush, x - 30 + i * 15, y - 8, 15, 30, 7), 3.5); }
  // A big sheet with a fold in the middle and gray lines nobody has to read.
  function drawOpenPaper(brush, x, y, wide, tall) {
    shape(brush, "#fffaf0", () => { brush.moveTo(x, y + 8); brush.quadraticCurveTo(x + wide / 4, y - 10, x + wide / 2, y + 6); brush.quadraticCurveTo(x + wide * 0.75, y - 10, x + wide, y + 8); brush.lineTo(x + wide, y + tall); brush.quadraticCurveTo(x + wide * 0.75, y + tall - 14, x + wide / 2, y + tall); brush.quadraticCurveTo(x + wide / 4, y + tall - 14, x, y + tall); brush.closePath(); }, 6, () => {
      fill(brush, x + wide / 2, y - 20, wide / 2, tall + 40, "rgba(43, 27, 51, 0.05)");
      for (let i = 0; i < 4; i++) for (const side of [0, 1]) fill(brush, x + 26 + side * wide / 2, y + tall - 66 + i * 13, wide / 2 - 52 - hash(i, side) * 50, 5, "#cfc5bb");
      fill(brush, x + 20, y + tall - 80, wide - 40, 4, INK);
    });
    line(brush, x + wide / 2, y + tall - 76, x + wide / 2, y + tall - 3, 3, "#cfc5bb");
  }

  // ---------- 9. she hasn't seen it yet ----------
  function backRow(box, a) {
    const foot = a.up ? box.bottom - 420 : box.bottom - 170, wide = a.up ? 372 : 430, feet = a.floor + (a.up ? 0 : 20);
    const hands = feet - 114 * a.size, tall = Math.min(392, hands - a.under - 6);                    // it ends at their hands, so you see them grin
    return { foot, feet, cover: { x: a.up ? box.left + 26 : a.cx - 330, y: hands - tall, wide, tall } };
  }
  MOMENTS[9] = {
    still(pen, box, a) {
      const { foot } = backRow(box, a);
      paintArches(pen, box, foot);
      paintLight(pen, box, "rgba(255, 232, 170, 0.2)", 0.2);
    },
    live(brush, room, t, box, a) {
      const { foot, feet, cover } = backRow(box, a), far = { x: a.up ? box.right - 126 : Math.min(cover.x + cover.wide + 190, box.right - 122), y: foot + (a.up ? 62 : 46), size: a.up ? 1.4 : 1.3 };
      const pose = calmMotion || Math.sin(t * 1.3) < 0.4 ? "stand" : "talk";
      if (!person(brush, "margarita", pose, far.x, far.y, t, { size: far.size })) person(brush, "you", pose, far.x, far.y, t, { size: far.size });
      drawLongList(brush, far.x + 26 * far.size, far.y - 46 * far.size, far.size, far.y);
      const row = [viewer(9, 1), "you", "mate2", "mate1"], gap = a.up ? 106 : 146, from = cover.x + cover.wide / 2 - gap * 1.5, now = Math.min(3, Math.floor(t / PASS_IT));
      const big = glide(t, PASS_IT * 4, 0.35);
      row.forEach((who, i) => person(brush, who === "you" && heroNow().id === "margarita" ? "mate3" : who, big > 0 || i === now ? "cheer" : "stand", from + i * gap, feet + (i % 2) * 6, calmMotion ? 0 : t * 0.35 + i, { size: a.size, flip: i > 1 }));
      const small = { x: from + clamp(t / PASS_IT, 0, 3) * gap, y: feet - 96 * a.size - 40 }, size = 0.3 + 0.7 * big;                    // from hand to hand, then up
      const x = small.x + (cover.x + cover.wide / 2 - small.x) * big, y = small.y + (cover.y + cover.tall / 2 - small.y) * big;
      at(brush, x, y, (1 - big) * 0.3 - 0.02, size, () => {
        drawMagazine(brush, cover.wide, cover.tall, a.up ? 112 : 46);
        if (big > 0.5) letter(brush, NEWS[9].letters, -cover.wide / 2 + 20, -cover.tall / 2 + 14, cover.wide - 40, cover.tall - (a.up ? 128 : 66), a.letters, { who: CREAM, when: YELLOW, what: CREAM });
      });
    }
  };
  // sun: how high the small sun on the cover shines.
  function drawMagazine(brush, wide, tall, sun = tall * 0.24) {
    shape(brush, "#fffaf0", () => roundBox(brush, -wide / 2 + 9, -tall / 2 + 9, wide, tall, 6), 5);
    shape(brush, "#8a3f6b", () => roundBox(brush, -wide / 2, -tall / 2, wide, tall, 6), 6, () => {
      fill(brush, -wide / 2, -tall / 2, 13, tall, "#6f2f55");
      for (let i = 0; i < 9; i++) flat(brush, i % 2 ? "#e9a23b" : YELLOW, () => polygon(brush, [0, tall / 2 + sun * 0.5, wide * (i / 8 - 0.5) * 1.5 - 14, tall / 2 - sun, wide * (i / 8 - 0.5) * 1.5 + 14, tall / 2 - sun]));
      flat(brush, CORAL, () => circle(brush, 0, tall / 2 + sun * 0.25, sun * 0.8));
    });
  }
  // Her list. It is long. Then it is on the floor, and it goes on.
  function drawLongList(brush, x, y, s, floor) {
    const wide = 36 * s, end = floor + 14;
    shape(brush, "#fffaf0", () => { brush.moveTo(x - 4, y - 24 * s); brush.lineTo(x - 4 + wide, y - 27 * s); brush.lineTo(x + wide + 2, end - 20); brush.quadraticCurveTo(x + wide + 4, end + 6, x + wide * 1.7, end); brush.lineTo(x + wide * 1.7, end + 15); brush.quadraticCurveTo(x - 6, end + 24, x - 2, end - 16); brush.closePath(); }, 4);
    for (let i = 0; y + i * 13 < end - 24; i++) {
      line(brush, x + 12 * s, y - 12 * s + i * 13, x + 27 * s, y - 12.6 * s + i * 13, 3, "#b3a8b0");
      curve(brush, [x + 1.5 * s, y - 13 * s + i * 13, x + 3 * s, y - 9 * s + i * 13, x + 8 * s, y - 17 * s + i * 13], 3, i < 5 ? GREEN : "#e6dcd0");
    }
  }

  // ---------- 10. wave into the camera ----------
  // We stand in the doorway, right behind the camera. So the row waves into it, and at you.
  function filmRoom(box, a) {
    const post = a.up ? 26 : box.wide > 1000 ? 60 : 30, wide = a.up ? 264 : Math.min(330, (box.wide - post * 2 - 60) / 2), tall = a.up ? Math.max(204, a.letters * 8.2) : 196;
    const s = a.up ? 1.5 : box.wide > 1000 ? 1.12 : 0.9;
    return { foot: box.bottom - (a.up ? 372 : 150), feet: box.bottom - (a.up ? 262 : 44), post, size: a.up ? 1.85 : 1.35,
             camera: { s, foot: box.bottom + s * (a.up ? 100 : 125) },
             cards: [-1, 1].map(side => ({ x: a.cx + side * (wide / 2 + (a.up ? 8 : 16)) - wide / 2, y: a.under + (a.up ? 14 : 10), wide, tall })) };
  }
  MOMENTS[10] = {
    still(pen, box, a) {
      const { foot, post } = filmRoom(box, a);
      paintArches(pen, box, foot);
      flat(pen, "rgba(255, 238, 180, 0.55)", () => polygon(pen, [box.left + post, box.bottom, box.right - post, box.bottom, a.cx + box.wide * 0.3, foot + 5, a.cx - box.wide * 0.2, foot + 5]));
      for (const side of [-1, 1]) {                                                             // the two posts of the open door
        const x = side < 0 ? box.left - 20 : box.right - post;
        shape(pen, "#2f6f68", () => pen.rect(x, box.top - 20, post + 20, box.tall + 40), 6, () => fill(pen, side < 0 ? box.left + post - 9 : box.right - post, box.top, 9, box.tall, "#4f9188"));
        for (const y of [0.3, 0.72]) shape(pen, YELLOW, () => roundBox(pen, side < 0 ? box.left + post - 12 : box.right - post - 4, box.top + box.tall * y, 16, 44, 4), 4);
      }
    },
    live(brush, room, t, box, a) {
      const { feet, post, size, camera, cards } = filmRoom(box, a);
      cards.forEach((card, i) => {
        const drop = pop(t, 0.15 + i * 0.3);
        at(brush, card.x + card.wide / 2, card.y - 16, (1 - drop) * 0.5 + (i ? 0.02 : -0.02), 1, () => {
          brush.globalAlpha = clamp(drop * 3);
          for (const side of [-1, 1]) line(brush, 0, -10, side * card.wide * 0.36, 18, 4, INK);
          shape(brush, CREAM, () => roundBox(brush, -card.wide / 2, 16, card.wide, card.tall, 8), 5);
          shape(brush, YELLOW, () => circle(brush, 0, -12, 7), 4);
          letter(brush, i ? NEWS[10].also : NEWS[10].letters, -card.wide / 2 + 14, 22, card.wide - 28, card.tall - 12, a.letters, ON_PAPER);
        });
      });
      const gap = Math.min(a.up ? 101 : 150, (box.wide / 2 - post - 46) / 2.6), spots = a.up ? [-2.4, -1.5, -0.55, 0.42, 1.45, 2.4] : [-2.6, -1.76, -0.92, 0.88, 1.72, 2.6];
      const row = [viewer(10, 1), viewer(10, 2), "you", "xavier", "beto", "meche"];
      row.forEach((who, i) => person(brush, who, i % 2 ? "wave" : "cheer", a.cx + spots[i] * gap, feet + (i % 2) * 12, t + i * 0.7, { size, flip: i > 2 }));
      drawCameraBack(brush, a.cx, camera.foot, camera.s, t);
    }
  };
  // The camera from behind. Its small screen shows what it sees, and that is us.
  function drawCameraBack(brush, x, foot, s, t) {
    at(brush, x, foot, 0, s, () => {
      for (const leg of [-62, 0, 62]) kit.inkedLine(brush, 0, -140, leg, -2, 9, "#7d8496");
      shape(brush, "#59606c", () => roundBox(brush, -20, -160, 40, 36, 6), 5);
      shape(brush, "#59606c", () => roundBox(brush, -7, -264, 14, 20, 3), 4);
      shape(brush, "#a8703f", () => roundBox(brush, -38, -290, 76, 32, 15), 5, () => fill(brush, -38, -290, 76, 9, "#c98d58"));       // a fuzzy microphone
      shape(brush, "#4a4560", () => roundBox(brush, -68, -250, 136, 102, 14), 6, () => { fill(brush, -68, -250, 136, 11, "#6f6a86"); fill(brush, 50, -250, 20, 102, SHADE); });
      shape(brush, SCREEN, () => roundBox(brush, -55, -231, 84, 62, 8), 4);
      const hop = i => calmMotion ? 0 : Math.abs(Math.sin(t * 4 + i)) * 4;
      tinyPeople(brush, [-36, -13, 10].map((dx, i) => [dx, -202 - hop(i)]), 1.35, CREAM);
      if (calmMotion || t % 1 < 0.6) flat(brush, "#ff5a4a", () => circle(brush, 47, -220, 7));
      for (const y of [-198, -178]) shape(brush, "#a9aec0", () => circle(brush, 47, y, 6), 3);
    });
  }
  // One camera on three legs. Nobody is behind it.
  function paintCamera(pen, x, foot, s) {
    at(pen, x, foot, 0, s, () => {
      flat(pen, SHADE, () => oval(pen, 6, 0, 76, 11));
      for (const leg of [-62, 0, 62]) kit.inkedLine(pen, 0, -140, leg, -2, 9, "#7d8496");
      shape(pen, "#59606c", () => roundBox(pen, -18, -156, 36, 26, 6), 5);
      shape(pen, "#4a4560", () => roundBox(pen, -62, -248, 124, 96, 14), 6, () => { fill(pen, -62, -248, 124, 12, "#6f6a86"); fill(pen, 42, -248, 24, 96, SHADE); });
      shape(pen, "#a8703f", () => roundBox(pen, -34, -278, 68, 26, 12), 5);                     // a fuzzy microphone
      shape(pen, "#2f2a3a", () => circle(pen, -6, -200, 40), 5);
      shape(pen, "#3f7f96", () => circle(pen, -6, -200, 27), 4, () => flat(pen, "#8fd0dc", () => circle(pen, -16, -210, 13)));
    });
  }

  // ---------- 11. they wrote about your night ----------
  function morning(box, a) {
    const foot = a.floor - 34, feet = a.floor + (a.up ? 0 : 18), hands = feet - 116 * a.size, wide = a.up ? 500 : Math.min(620, box.wide - 200), tall = a.up ? 350 : hands - a.under - 4;
    return { foot, feet, paper: { x: a.cx - wide / 2, y: hands - tall, wide, tall } };
  }
  MOMENTS[11] = {
    still(pen, box, a) {
      const { foot } = morning(box, a);
      paintSky(pen, box, foot, ["#7fb6dc", "#f6c9b0", "#ffdf9c"]);
      flat(pen, "#fff3c9", () => circle(pen, a.cx - (a.up ? 170 : 420), foot - 190, 58));
      for (let i = 0; i * 120 < box.wide + 120; i++) kit.paintSmallHouse(pen, box.left + i * 120, foot, 122, (a.up ? 400 : 180) + hash(i, 4) * (a.up ? 130 : 90), pick(["#cf8f79", "#dcae83", "#b98088", "#c99a8c"], i, 5), "#8a5a63", "#ffe6a6", i + 3);
      paintSidewalk(pen, box, foot, "#cfc4bd");
      paintFlags(pen, box, a.under + (a.up ? 0 : -20));
      if (box.wide > 1000) for (const side of [-1, 1]) paintFoldedTent(pen, a.cx + side * 540, foot + 24, side < 0 ? CORAL : TEAL);
      paintLight(pen, box, "rgba(255, 214, 140, 0.24)", -0.2);
    },
    live(brush, room, t, box, a) {
      const { feet, paper } = morning(box, a), row = [viewer(11, 1), "beto", viewer(11, 2), "xavier", friend("vero", "mate1"), "you"], last = row.length - 1;
      const side = Math.min(1, (box.wide / 2 - 80) / 340);                                     // on a tablet the row moves together a little, so a wide hero at the end is not cut
      const spots = a.up ? [-240, -148, -56, 24, 106, 206] : [-340, -204, -68, 68, 204, 340].map(x => x * side);      // upright there is little room: the child needs less of it, and you get more
      const now = Math.min(last, Math.floor(t / PASS_IT)), big = glide(t, PASS_IT * last, 0.35);
      const hand = way => { const i = Math.min(last - 1, Math.floor(way)); return a.cx + spots[i] + (spots[i + 1] - spots[i]) * (way - i); };      // 2.5 is halfway between the third and the fourth
      row.forEach((who, i) => person(brush, who, big > 0.5 ? "cheer" : i === now ? "handOut" : "stand", hand(i), feet + (i % 2) * 6, t + i, { size: a.size }));
      const way = clamp(t / PASS_IT, 0, last), small = { x: hand(way) + 20, y: feet - 40 * a.size - (calmMotion ? 0 : Math.abs(Math.sin(way * Math.PI)) * 34) };
      const size = 0.16 + 0.84 * big, x = small.x + (a.cx - small.x) * big, y = small.y + (paper.y + paper.tall / 2 - small.y) * big;
      at(brush, x, y, (1 - big) * 0.2, size, () => {
        drawOpenPaper(brush, -paper.wide / 2, -paper.tall / 2, paper.wide, paper.tall);
        if (big > 0.5) letter(brush, NEWS[11].letters, -paper.wide / 2 + 24, -paper.tall / 2 + 12, paper.wide - 48, paper.tall - 96, a.letters, ON_PAPER);
      });
    }
  };
  function paintFlags(pen, box, y) {
    const many = Math.ceil(box.wide / 62), at = i => [box.left + i * 62, y + Math.sin(i / many * Math.PI * 2 + 0.4) * 16];
    for (let i = 0; i < many; i++) line(pen, ...at(i), ...at(i + 1), 4, INK);
    for (let i = 0; i < many; i++) { const [x, top] = at(i); shape(pen, pick([CORAL, YELLOW, GREEN, "#d9567a", "#4c86c6"], i, 6), () => polygon(pen, [x + 9, top, x + 53, top, x + 53, top + 46, x + 42, top + 36, x + 31, top + 46, x + 20, top + 36, x + 9, top + 46]), 4); }
  }
  // Nobody has put it up yet. It is early.
  function paintFoldedTent(pen, x, y, color) {
    for (const dx of [-22, 0, 22]) kit.inkedLine(pen, x + dx, y, x + dx * 0.7, y - 150, 6, "#c9ced8");
    shape(pen, color, () => { pen.moveTo(x - 34, y - 60); pen.quadraticCurveTo(x - 30, y - 170, x, y - 190); pen.quadraticCurveTo(x + 30, y - 170, x + 34, y - 60); pen.quadraticCurveTo(x + 17, y - 46, x, y - 60); pen.quadraticCurveTo(x - 17, y - 46, x - 34, y - 60); }, 5);
    line(pen, x - 30, y - 108, x + 31, y - 108, 7, CREAM);
  }

  // ---------- 12. a whole window of TVs, and the whole street stops ----------
  const TV_SHOP = { brick: "#8a4f63", awning: [YELLOW, "#e07b1f"], inside: "#5a3f63", base: "#43304f", curtain: "#f3c7a0", lit: true };
  const SMALL_TVS = [["star", "#c8443c"], ["mat", "#3f8f5f"], ["people", "#4c6fb0"], ["heart", "#b8733f"]];
  function tvWall(box, a) {
    const shop = shopWindow(box, a), side = box.wide > 1000 && !a.up ? 170 : 0, { glass } = shop;
    if (a.up) { glass.tall = 306; glass.y += 40; shop.win = { x: box.left + 30, y: glass.y - 190, wide: box.wide - 60, tall: 190 + glass.tall + 60 }; }
    else shop.win = { x: glass.x - 46 - side, y: glass.y - 40, wide: glass.wide + 92 + side * 2, tall: glass.tall + 100 };
    shop.small = a.up ? [0, 1, 2].map(i => ({ x: a.cx - 226 + i * 160, y: glass.y - 146, wide: 132, tall: 76 }))
                      : side ? [0, 1, 2, 3].map(i => ({ x: i % 2 ? glass.x + glass.wide + 58 : glass.x - 58 - 118, y: glass.y + 4 + (i > 1) * (glass.tall / 2 + 14), wide: 118, tall: glass.tall / 2 - 50 })) : [];
    return shop;
  }
  MOMENTS[12] = {
    still(pen, box, a) {
      const { foot, glass, win, small } = tvWall(box, a);
      paintShop(pen, { ...box, upright: false }, win, foot, TV_SHOP);
      paintSidewalk(pen, box, foot, "#d9bfae");
      small.forEach((one, i) => paintSmallTV(pen, one, SMALL_TVS[i]));
      paintLight(pen, box, "rgba(255, 190, 110, 0.24)", 0.02);
      paintTV(pen, glass.x, glass.y, glass.wide, glass.tall, "#d08a3e", !a.up);
      const back = a.up ? 9 : 14;                                                              // the back row is painted. It is a big crowd
      for (let i = 0; i < back; i++) { const x = box.left + (i + 0.5) * box.wide / back; drawPerson(pen, viewer(12, i === 2 ? 3 : 20 + i, i % 3 ? "street" : "fancy"), pick(["stand", "clap", "talk"], i, 3), x, a.floor - 16, i, { size: a.size * 0.94, flip: x > a.cx }); }
    },
    live(brush, room, t, box, a) {
      const { glass } = tvWall(box, a), low = box.bottom - (a.up ? 60 : 24), size = a.up ? 2.1 : 1.3, gap = a.up ? 128 : 150;      // the people you know stand in front, and you see their shoes
      drawGlass(brush, NEWS[12].letters, glass.x, glass.y, glass.wide, glass.tall, t - 0.15, a.letters);
      const front = [[viewer(12, 1, "fancy"), -2, "clap"], ["meche", -1, "cheer"], ["you", 0.04, "cheer"], ["beto", 1.05, "clap"], [viewer(12, 2, "fancy"), 2.05, "wave"]];
      if (box.wide > 1000) front.unshift([viewer(12, 4), -3, "cheer"], [viewer(12, 5), 3.05, "clap"]);
      front.forEach(([who, place, pose], i) => {
        const come = glide(t, 0.1 + i * 0.1, 0.6), from = place < 0 ? -1 : 1;
        person(brush, who, come < 1 ? "walk" : pose, a.cx + place * gap + from * (1 - come) * 300, low + (i % 2) * 14, t + i, { size, flip: place > 0 });
      });
      person(brush, "xavier", "cheer", a.cx + gap * 0.55, low + (a.up ? 24 : 16), t + 0.3, { size });
    }
  };
  function paintSmallTV(pen, { x, y, wide, tall }, [kind, color]) {
    shape(pen, color, () => roundBox(pen, x - 11, y - 11, wide + 22, tall + 34, 13), 5, () => fill(pen, x + wide, y - 12, 14, tall + 40, SHADE));
    shape(pen, SCREEN, () => roundBox(pen, x, y, wide, tall, 9), 4);
    const mx = x + wide / 2, my = y + tall / 2, s = tall * 0.32;
    if (kind === "star") flat(pen, YELLOW, () => star(pen, mx, my + 2, 5, s * 1.15, s * 0.55, 0));
    if (kind === "mat") sketchMat(pen, mx, my, s * 1.05);
    if (kind === "heart") flat(pen, "#f0788c", () => { pen.moveTo(mx, my + s); pen.bezierCurveTo(mx - s * 2, my - s * 0.2, mx - s * 0.9, my - s * 1.5, mx, my - s * 0.4); pen.bezierCurveTo(mx + s * 0.9, my - s * 1.5, mx + s * 2, my - s * 0.2, mx, my + s); });
    if (kind === "people") for (let i = -1; i < 2; i++) { flat(pen, CREAM, () => circle(pen, mx + i * s, my - s * 0.2, s * 0.26)); curve(pen, [mx + i * s - s * 0.34, my - s * 0.8, mx + i * s - s * 0.3, my + s * 0.1, mx + i * s, my + s * 0.2, mx + i * s + s * 0.3, my + s * 0.1, mx + i * s + s * 0.34, my - s * 0.8], s * 0.16, CREAM); line(pen, mx + i * s, my + s * 0.15, mx + i * s, my + s * 0.9, s * 0.3, CREAM); }
    for (const i of [0, 1]) flat(pen, CREAM, () => circle(pen, x + wide - 8 - i * 15, y + tall + 12, 4.5));
  }

  // ---------- 13. not watched. Held ----------
  function heldBlock(box, a) {
    const wide = a.up ? 470 : Math.min(640, box.wide - 240), tall = a.up ? Math.max(296, a.letters * 11.4) : 250, y = box.bottom - tall - (a.up ? 134 : 26);
    return { x: a.cx - wide / 2, y, wide, tall };
  }
  MOMENTS[13] = {
    still(pen, box, a) {
      const block = heldBlock(box, a), foot = block.y + (a.up ? 74 : 90);
      paintBricks(pen, box.left, box.top, box.wide, box.tall, "#a8573f", 9);
      for (let x = a.cx - (a.up ? 258 : 560); x < box.right; x += a.up ? 344 : 380) {
        shape(pen, "#5a3a2c", () => roundBox(pen, x - 14, a.under - 60, 200, a.up ? 330 : 260, 6), 6);
        for (let i = 0; i < 6; i++) shape(pen, i < 3 ? "#cdeaf0" : "#e6f4ee", () => pen.rect(x + (i % 3) * 58, a.under - 46 + Math.floor(i / 3) * (a.up ? 152 : 118), 54, a.up ? 146 : 112), 4);
      }
      fill(pen, box.left, foot + 22, box.wide, box.bottom - foot, "#a9714a");
      for (let i = -9; i < 10; i++) line(pen, a.cx + i * 90, foot + 24, a.cx + i * 190, box.bottom, 3, "#8f5c3b");
      fill(pen, box.left, foot + 20, box.wide, 6, INK);
      fill(pen, box.left, box.top, box.wide, box.tall, "rgba(255, 214, 140, 0.16)");
      kit.glow(pen, a.cx, block.y - 80, a.up ? 290 : 260, "255, 226, 140", 0.8);
      const people = a.up ? [[viewer(13, 1), -240], ["mate1", -140], ["mate3", 140], [friend("vero", "mate2"), 236]] : [["mate1", -376], [viewer(13, 1), -480], ["mate5", -584], [friend("vero", "mate2"), 380], ["mate3", 484], [viewer(13, 2), 584]];
      people.filter(([who, dx]) => a.up || Math.abs(dx) < box.wide / 2 - 40).forEach(([who, dx], i) => drawPerson(pen, who, "clap", a.cx + dx, foot + 44, i, { size: a.up ? 1.9 : 1.6, flip: dx > 0 }));
    },
    live(brush, room, t, box, a) {
      const block = heldBlock(box, a), hero = heroNow(), skin = hero.look && Me.ME.skin[hero.look.skin] || "#cf935f";              // these are YOUR hands
      const lift = (1 - pop(t, 0, 0.6)) * 160 + (calmMotion ? 0 : Math.sin(t * 1.5) * 3), y = block.y + lift, s = a.up ? 86 : 70;
      paintStar(brush, a.cx, y - s * 0.72, s);
      shape(brush, WOOD, () => roundBox(brush, block.x, y, block.wide, block.tall, 14), 7, () => {
        fill(brush, block.x, y, block.wide, 14, lighter(WOOD, 0.4));
        for (let i = 1; i < 6; i++) curve(brush, [block.x, y + i * block.tall / 6, a.cx, y + i * block.tall / 6 + (i % 2 ? 12 : -9), block.x + block.wide, y + i * block.tall / 6], 3, darker(WOOD, 0.12));
        fill(brush, block.x + block.wide - 24, y, 24, block.tall, SHADE);
      });
      shape(brush, CREAM, () => roundBox(brush, block.x + 38, y + 24, block.wide - 76, block.tall - 46, 8), 4);
      letter(brush, NEWS[13].letters, block.x + 50, y + 28, block.wide - 100, block.tall - 54, a.letters, ON_PAPER);
      const grip = a.up ? 44 : 42;
      drawGrip(brush, block.x + 6, y + block.tall * 0.52, grip, skin, TEAL, -1);
      drawGrip(brush, block.x + block.wide - 6, y + block.tall * 0.52, grip, skin, TEAL, 1);
    }
  };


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
    { hand: "newsLook", flies: 0, reads: READ_IT_FIRST, seconds: READ_THE_BACK, start: room => { room.my.back = 1; } }
  ];

  // The first time a moment goes on by itself. Opened again from the wall, it waits for you.
  function beatsOf(n, again) {
    const look = { hand: "newsLook", flies: NEWS[n].flies || 0, reads: !again && NEWS[n].letters ? READ_MORE_FIRST : READ_IT_FIRST, seconds: !again ? NEWS[n].seconds : n === 3 ? TURN_IT : LOOK_AGAIN, say: NEWS[n].xochi };
    return again && n === 3 ? [look, ...BACK_OF_FRAME] : [look];
  }

  function makeRooms() {
    NEWS.forEach((one, n) => {
      one.draw = (brush, room, t) => drawMoment(brush, room, t, n);
      addRoom("news" + n, {
        chapter: one.lamp, name: "LSP in the news", music: one.song || null, calm: Boolean(one.calm),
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
    6: (p, wide, tall) => { fill(p, 0, 0, wide, tall, CREAM); bigWords(p, "The day the doors stayed open.", wide, tall); },        // only words. So this frame is the big one
    7: p => { fill(p, 0, 0, 100, 76, TAQUERIA.brick); paintAwning(p, 2, -4, 96, 12, TAQUERIA.awning); tinyTV(p, 50, 46, 1, b => tinyPeople(b, [[-15, 2], [0, 0], [15, 2]], 0.8, CREAM)); },
    8: p => { fill(p, 0, 0, 100, 76, "#8fcbe2"); at(p, 50, 40, -0.05, 0.16, b => drawOpenPaper(b, -260, -190, 520, 380)); at(p, 50, 30, -0.05, 1, b => flat(b, YELLOW, () => star(b, 0, 0, 5, 15, 7, 0))); },
    9: p => { fill(p, 0, 0, 100, 76, "#f3efe6"); at(p, 50, 39, 0.06, 0.18, b => drawMagazine(b, 300, 360)); at(p, 50, 26, 0.06, 1, b => flat(b, CREAM, () => star(b, 0, 0, 5, 12, 6, 0))); },
    10: p => { fill(p, 0, 0, 100, 76, "#bfe5ec"); fill(p, 0, 64, 100, 20, "#9aa0ab"); paintCamera(p, 50, 74, 0.25); },
    11: p => { fill(p, 0, 0, 100, 76, "#f6c9b0"); at(p, 50, 40, 0.05, 0.16, b => drawOpenPaper(b, -260, -180, 520, 360)); at(p, 50, 31, 0.05, 1, b => { shape(b, INK, () => polygon(b, [-24, -4, 0, -14, 24, -4, 0, 6]), 2); shape(b, INK, () => roundBox(b, -12, 1, 24, 10, 3), 2); line(b, 18, -3, 20, 12, 3, "#e9a23b"); }); },
    12: p => { fill(p, 0, 0, 100, 76, TV_SHOP.inside); SMALL_TVS.forEach((one, i) => at(p, 8 + (i % 2) * 46, 8 + Math.floor(i / 2) * 34, 0, 0.36, b => paintSmallTV(b, { x: 0, y: 0, wide: 104, tall: 62 }, one))); }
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
  // The wall is a grid. Everybody takes the next free place, and a big frame takes four of them.
  // close: everything that hangs there. Then the wall has only as many rows as that needs, and every frame gets big.
  const isBig = n => Boolean(NEWS[n]) && Boolean(NEWS[n].big);
  function hangingPlan(x, y, wide, tall, close) {
    const left = x + wide / 3, room = wide - wide / 3, most = NEWS.length - 1 + 3 + EMPTY_NAILS, taken = new Set();
    const rowsWith = columns => close ? rowsFor(close, columns) : Math.ceil(most / columns);
    const sizeWith = columns => Math.min(room / columns * 0.84 / 116, tall / rowsWith(columns) * 0.8 / 112);
    const columns = (close ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [3, 4, 5, 6, 7, 8, 9, 10]).sort((a, b) => sizeWith(b) - sizeWith(a))[0], size = sizeWith(columns);          // as big as they can be
    const cellW = room / columns, cellH = tall / rowsWith(columns);
    return n => {
      const more = isBig(n) ? 1 : 0, { column, row } = nextPlace(n, columns, taken);
      return { n, size, x: left + (column + 0.5 + more / 2) * cellW + (hash(n, 41) - 0.5) * cellW * 0.07, y: y + (row + 0.54 + more / 2) * cellH + (hash(n, 42) - 0.5) * cellH * 0.08,
               turn: (hash(n, 43) - 0.5) * (more ? 0.03 : 0.09), wide: 116 + more * cellW / size, tall: 92 + more * cellH / size };
    };
  }

  function nextPlace(n, columns, taken) {
    const more = isBig(n) ? 1 : 0;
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

  // more: { floor, t, size } is only for My room. There the friend who hung the newest frame still stands next to it: first the ladder, and later drawWhoHungIt.
  function drawWall(brush, x, y, wide, tall, more) {
    const hung = boxes.news.hung.filter(n => NEWS[n] && n > 0).sort((a, b) => a - b);          // in the order of the story: the poster first, the star last
    const m = brush.getTransform(), sharp = clamp(Math.hypot(m.a, m.b), 0.5, 2), close = Boolean(more && more.close), key = [hung, x, y, wide, tall, sharp.toFixed(2), close].join();
    if (!wall || wall.key !== key) wall = paintWall(key, hung, x, y, wide, tall, sharp, close);
    brush.drawImage(wall.picture, x, y - 20, wide, tall + 20);
    if (more) drawLadder(brush, more);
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

  // Where that friend stands: one hand is on the newest frame. null: nobody is here.
  function whoStands({ floor, size = 1 }) {
    const frame = newest && wall && wall.frames.find(one => one.n === newest.n);
    return frame ? { x: frame.x - frame.wide / 2 * frame.size - 38 * size, feet: Math.min(floor, frame.y + 58 * size) } : null;
  }

  // Is the frame too high up? Then there is a ladder.
  function drawLadder(brush, more) {
    const { floor, size = 1 } = more, { x, feet } = whoStands(more) || { feet: floor };
    if (feet >= floor - 8) return;
    for (const side of [-1, 1]) kit.inkedLine(brush, x + side * 17 * size, feet - 6, x + side * 25 * size, floor, 6 * size, "#c98a4b");
    for (let y = feet + 2; y < floor - 8; y += 24 * size) kit.inkedLine(brush, x - 20 * size, y, x + 20 * size, y, 6 * size, "#e0a25c");
  }

  // My room calls this after the strings of light, so no bulb hangs over this face.
  function drawWhoHungIt(brush, more) {
    const at = whoStands(more), { t = 0, size = 1 } = more;
    if (at) drawPerson(brush, newest.who, "handOut", at.x, at.feet, t, { size, reach: 1 });
  }

  function paintNail(pen, x, y, s) {
    line(pen, x, y, x + 7 * s, y + 10 * s, 3.4 * s, SHADE);
    shape(pen, "#c9ced8", () => circle(pen, x, y, 4.2 * s), 2.4 * s);
  }

  function paintFrame(pen, { n, x, y, size, turn, wide, tall }) {
    const w = wide / 2, h = tall / 2, glass = () => { pen.beginPath(); pen.rect(8 - w, 8 - h, wide - 16, tall - 16); };
    at(pen, x, y, turn, size, () => {
      if (n === 13) return paintAwardShelf(pen);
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

  // The last one is not in a frame. It stands on a small shelf, with one light next to it.
  function paintAwardShelf(pen) {
    shape(pen, WOOD, () => roundBox(pen, -56, 30, 112, 11, 3), 4);
    for (const side of [-1, 1]) shape(pen, darker(WOOD, 0.25), () => polygon(pen, [side * 38, 41, side * 48, 41, side * 38, 54]), 3);
    shape(pen, darker(WOOD, 0.1), () => roundBox(pen, -34, 6, 52, 24, 3), 4);
    fill(pen, -26, 13, 36, 3, CREAM);
    fill(pen, -26, 20, 26, 3, CREAM);
    paintStar(pen, -8, -18, 27);
    kit.glow(pen, 38, 8, 26, "255, 214, 120", 0.8);
    shape(pen, "#fff4e1", () => roundBox(pen, 31, 12, 14, 18, 3), 3);
    flat(pen, "#ff9d2e", () => { pen.moveTo(38, -4); pen.quadraticCurveTo(46, 9, 38, 11); pen.quadraticCurveTo(30, 9, 38, -4); });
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
  return { hang, newFaces, drawWall, drawWhoHungIt, frameAt, look };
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
    const goesOn = room.my.tapped === room.beatNow ? Math.min(beat.seconds, beat.flies + beat.reads) : beat.seconds;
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
