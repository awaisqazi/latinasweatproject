// ============================================================
//  LAMP 0: SOMEBODY IS WAITING
//  Seven pages, from a big moon to a city bus. In the middle there is
//  something for your thumb: keep it down and she runs. Let go: the hug!
//
//  In this file, from top to bottom:
//    1. numbers to play with     2. colors and small brushes
//    3. the girl                 4. big hands
//    5. Xochi's two pages        6. the moon
//    7. the stoop                8. the office door
//    9. the bus                 10. the hug, a room
//   11. turning the pages       12. the night behind the pages, and the chapter
//
//  All seven pages have the same big paper, so they are rooms (rooms.js), too.
//  Every page paints itself: draw(brush, see, t, age). see says which part of the picture
//  fits on this screen, age is how many seconds the page is open.
//  Shapes are written in short: M = start here, L = a line to,
//  C and Q = a bend to, Z = close it. Then x and y, again and again.
// ============================================================

(function () {
  const kit = Art.kit, TAU = Math.PI * 2;

  // ==========================================================
  //  1. NUMBERS TO PLAY WITH
  // ==========================================================

  const RUN_LONG = 2.4;         // seconds from her first step to the big hands
  const SHE_KNOWS_THE_WAY = 6;  // you had time to read, and then nobody touches for so long? Then she runs by herself
  const NO_WAY_BACK = 0.5;      // from here on she runs on, also when you let go
  const HOLD_ON = 2.5;          // a thumb that never lets go gets its hug, too
  const HUG_LONG = 3.4;         // seconds of hug
  const SHOW_ME = 6;            // after so many quiet seconds you see how to turn a page. It never turns by itself

  // ==========================================================
  //  2. COLORS AND SMALL BRUSHES
  // ==========================================================

  const INK = "#2b1b33", CREAM = "#fff4e1", SUN = "#ffd23f", GOLD = "#ffe39a";
  const SKIN = "#f0b78f", HAIR = "#8f5a33", HAIR_LIGHT = "#cf9458", RIBBON = "#e23b3b";           // the same as Margarita's in heroes.js
  const DRESS = "#f58fb4", DRESS_LIGHT = "#ffc3d6", DRESS_DARK = "#c9608f", SASH = "#ffd23f";
  const COAT = "#ffb545", COAT_DARK = "#d98431", TIGHTS = "#fff4e1";                                 // the coat she travels in
  const WOOL = "#f2dcb2", WOOL_DARK = "#cfa878", WOOL_LIGHT = "#fff6df";                                    // the sleeve on the page with the moon
  const DAD_SKIN = "#c98a5e", DAD_DARK = "#a5683f", SWEATER = "#2f8088", SWEATER_DARK = "#1f5d68", SWEATER_LIGHT = "#55a9ac", JEANS = "#40508a";

  const paths = {};
  const path = words => paths[words] || (paths[words] = new Path2D(words));

  // Colors a shape, paints details that stay inside, then inks the edge.
  function shape(pen, words, color, line = 3, details = null) {
    const edge = path(words);
    pen.fillStyle = color;
    pen.fill(edge);
    if (details) {
      pen.save();
      pen.clip(edge);
      details(pen);
      pen.restore();
    }
    if (!line) return;
    pen.lineWidth = line;
    pen.strokeStyle = INK;
    pen.stroke(edge);
  }
  function oval(pen, x, y, wide, tall, color, line = 3, details = null) {
    kit.toy(pen, one => kit.oval(one, x, y, wide, tall), color, line || 0.01, line ? INK : color, details || (() => {}));
  }
  function stroke(pen, words, color, width) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke(path(words));
  }

  // An arm or a leg: a bendy tube with ink around it. dots is x, y, x, y ... and the middle one is the elbow.
  function limb(pen, dots, width, color, line = 3) {
    for (const [paint, wide] of [[INK, width + line * 2], [color, width]]) {
      pen.beginPath();
      pen.moveTo(dots[0], dots[1]);
      if (dots.length > 4) pen.quadraticCurveTo(...dots.slice(2)); else pen.lineTo(dots[2], dots[3]);
      pen.strokeStyle = paint;
      pen.lineWidth = wide;
      pen.stroke();
    }
  }

  // Moves the pen to a place, and puts it back after.
  function at(pen, x, y, size, action, turn = 0) {
    pen.save();
    pen.lineCap = pen.lineJoin = "round";
    pen.translate(x, y);
    pen.rotate(turn);
    if (typeof size === "number") pen.scale(size, size); else pen.scale(...size);
    action(pen);
    pen.restore();
  }

  function fade(pen, x1, y1, x2, y2, colors) {
    const light = pen.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => light.addColorStop(i / (colors.length - 1), color));
    return light;
  }
  function shine(pen, x, y, far, rgb, strong) {
    const light = pen.createRadialGradient(x, y, 0, x, y, far);
    light.addColorStop(0, "rgba(" + rgb + "," + strong + ")");
    light.addColorStop(0.5, "rgba(" + rgb + "," + strong * 0.4 + ")");
    light.addColorStop(1, "rgba(" + rgb + ",0)");
    pen.fillStyle = light;
    pen.fillRect(x - far, y - far, far * 2, far * 2);
  }

  const between = (low, value, high) => Math.max(low, Math.min(high, value));
  const soft = part => { const p = between(0, part, 1); return p * p * (3 - 2 * p); };      // starts slowly, ends slowly
  const mix = (from, to, part) => from + (to - from) * part;

  // ---------- what you see of a page ----------
  // Every page has its own small steps. look says what has to fit in, on every screen:
  //   x: the middle     foot: the lower edge     wide, tall: at least so many steps
  // A tall phone sees more sky and more floor, a wide screen sees more to the left and to the right.
  // So everything is painted from see.left to see.right and from see.top to see.bottom.
  const isTall = box => box.tall > box.wide * 0.85;
  function lookAt(box, { x, foot, wide, tall }) {
    const size = Math.min(box.wide / wide, box.tall / tall), half = box.wide / size / 2, high = box.tall / size;
    return { size, upright: isTall(box), left: x - half, right: x + half, top: foot - high, bottom: foot, middle: x, wide: half * 2, tall: high };
  }

  // Paints a page into the box of a room. see.still(name, paint) paints something that stands still: only once, then it is copied.
  function paintPage(brush, room, { draw, tall, flat }, t) {
    const { box } = room, see = lookAt(box, isTall(box) ? tall : flat), { size } = see, x = box.left - see.left * size, y = box.top - see.top * size;
    see.still = (name, paint) => {
      brush.save();
      brush.scale(1 / size, 1 / size);
      brush.translate(-x, -y);
      room.painted(brush, name, pen => at(pen, x, y, size, () => paint(pen, see)));
      brush.restore();
    };
    at(brush, x, y, size, () => draw(brush, see, t, room.beatTime));
  }

  // How long this page has been open. With less motion you see the end of everything at once.
  const timeOn = (age = 60) => calmMotion ? 60 : age;

  // Night, or the light behind somebody: paints a person on a small paper first, colors the whole person, and puts it on the picture.
  let paper = null;
  function tinted(brush, left, top, wide, tall, color, action) {
    const sharp = brush.getTransform().a, w = Math.ceil(wide * sharp), h = Math.ceil(tall * sharp);
    paper = paper || document.createElement("canvas");
    if (paper.width < w || paper.height < h) Object.assign(paper, { width: w, height: h });
    const pen = paper.getContext("2d");
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, w, h);
    pen.setTransform(sharp, 0, 0, sharp, -left * sharp, -top * sharp);
    pen.lineCap = pen.lineJoin = "round";
    action(pen);
    pen.globalCompositeOperation = "source-atop";
    pen.fillStyle = color;
    pen.fillRect(left, top, wide, tall);
    pen.globalCompositeOperation = "source-over";
    brush.drawImage(paper, 0, 0, w, h, left, top, w / sharp, h / sharp);
  }


  // ==========================================================
  //  3. THE GIRL
  //  100 steps tall, x and y are the floor under her.
  //  You see her from behind: we don't know yet who she is.
  // ==========================================================

  function mirrored(pen, action) {
    action(1);
    pen.save();
    pen.scale(-1, 1);
    action(-1);
    pen.restore();
  }

  function bow(pen, x, y, size, color, line, tails = true) {
    at(pen, x, y, size, () => {
      if (tails) mirrored(pen, () => shape(pen, "M-1 0 C-8 9 -12 17 -13 27 L-7 24 L-3 29 C-2 18 0 9 2 0 Z", color, line / size));
      mirrored(pen, () => shape(pen, "M0 0 C-5 -13 -25 -14 -23 -1 C-22 10 -8 8 0 0 Z", color, line / size, () => {
        pen.fillStyle = "rgba(43, 27, 51, .18)";
        pen.fill(path("M0 0 C-10 2 -18 4 -23 0 C-22 10 -8 8 0 0 Z"));
      }));
      oval(pen, 0, 0, 4.5, 5, color, line / size);
    });
  }

  // The back of her head: honey brown hair, a high ponytail and a red ribbon. It is the same ribbon on every page.
  function backOfHead(pen, line, swing, long, light, around = false) {
    mirrored(pen, () => oval(pen, 19, -80, 3.6, 4.4, SKIN, line));
    oval(pen, 0, -83, 19.5, 18.5, HAIR, line, () => {
      kit.roundShadow(pen, -4, -87, 19.5, 18.5, "rgba(43, 27, 51, .3)");
      stroke(pen, "M-14 -90 C-10 -98 -4 -99 0 -99", HAIR_LIGHT, 2.4);
      if (light) kit.roundShadow(pen, -3.5, -81, 19.5, 19.5, light);
      if (around) kit.roundShadow(pen, 3.5, -81, 19.5, 19.5, light);
    });
    at(pen, 0, -96, [1, long], () => {
      shape(pen, "M-5 0 C-18 2 -17 21 -12 31 C-9 39 -4 43 4 48 C3 41 9 37 11 29 C16 17 16 2 5 0 Z", HAIR, line, () => {
        stroke(pen, "M-7 5 C-13 14 -10 26 -4 35", HAIR_LIGHT, 3);
        stroke(pen, "M2 4 C-2 16 1 28 3 40", "rgba(43, 27, 51, .3)", 2);
        if (light) stroke(pen, "M8 2 C16 12 12 26 8 34", light, 2.6);
      });
    }, swing);
    bow(pen, 0, -96, 0.62, RIBBON, line * 0.9);
  }

  // Her hand. Open: four fingers and a thumb, with one line around all of it.
  function smallHand(pen, x, y, side, open, line) {
    if (!open) { oval(pen, x, y, 4.6, 4.6, SKIN, line); return; }
    for (const [color, more] of [[INK, line * 2], [SKIN, 0]]) {
      for (const [toX, toY] of [[-4.4, -7.4], [-1.6, -9], [1.6, -8.8], [4.4, -6.8]]) kit.line(pen, x + toX * 0.5, y - 2, x + toX, y + toY, 2.7 + more, color);
      kit.line(pen, x - side * 2, y + 1, x - side * 6.4, y - 2.4, 2.9 + more, color);
      oval(pen, x, y, 4.4 + more / 2, 4.6 + more / 2, color, 0);
    }
  }

  // A princess dress that is much too long. She wore it on the way (the page with the moon).
  function princessDress(pen, line, { sway = 0, light = "", around = false, train = true, feet = false }) {
    at(pen, 0, -50, 1, () => {                                        // the skirt swings around her waist
      pen.translate(0, 50);
      if (train) shape(pen, "M-34 -3 C-52 2 -50 12 -32 11 C-14 16 16 16 34 11 C52 12 52 2 34 -3 Z", DRESS_DARK, line);
      shape(pen, "M-11 -50 C-15 -38 -33 -20 -37 2 Q-30 9 -23 4 Q-16 11 -8 5 Q0 12 8 5 Q16 11 23 4 Q30 9 37 2 C33 -20 15 -38 11 -50 Z", DRESS, line, () => {
        pen.fillStyle = DRESS_DARK;
        pen.fill(path("M-40 10 L-11 -50 L-6 -50 C-12 -30 -22 -10 -22 12 Z"));
        for (const fold of ["M-5 -44 C-9 -24 -10 -10 -9 6", "M4 -44 C7 -24 9 -10 8 6", "M9 -46 C17 -28 23 -12 24 5"]) stroke(pen, fold, DRESS_DARK, 1.8);
        if (light) stroke(pen, "M14 -44 C24 -28 33 -14 35 4", light, 5);
        if (around) stroke(pen, "M-14 -44 C-24 -28 -33 -14 -35 4", light, 5);
      });
      shape(pen, "M-11 -51 C-14 -40 -26 -28 -29 -16 Q-23 -10 -17 -15 Q-12 -8 -6 -13 Q0 -7 6 -13 Q12 -8 17 -15 Q23 -10 29 -16 C26 -28 14 -40 11 -51 Z", DRESS_LIGHT, line * 0.7, () => {
        pen.fillStyle = "rgba(201, 96, 143, .45)";
        pen.fill(path("M-32 -10 L-11 -51 L-5 -51 C-9 -38 -17 -24 -17 -8 Z"));
        for (const [dotX, dotY] of [[-14, -24], [-4, -30], [6, -22], [15, -28], [9, -38], [-6, -18], [21, -20]]) oval(pen, dotX, dotY, 1.2, 1.2, CREAM, 0);
        if (light) stroke(pen, "M13 -46 C20 -34 26 -26 28 -18", light, 4);
        if (around) stroke(pen, "M-13 -46 C-20 -34 -26 -26 -28 -18", light, 4);
      });
    }, sway * 0.08);
    shape(pen, "M-12 -68 Q0 -63 12 -68 L11 -49 Q0 -46 -11 -49 Z", DRESS, line, () => {
      pen.fillStyle = DRESS_DARK;
      pen.fillRect(-14, -70, 8, 26);
      if (light) { pen.fillStyle = light; pen.fillRect(8, -70, 6, 26); }
    });
    stroke(pen, "M-3 -62 L3 -58 M3 -62 L-3 -58 M-3 -57 L3 -53 M3 -57 L-3 -53", CREAM, 1.2);
    mirrored(pen, side => oval(pen, 15.5, -63, 8.4, 7.4, DRESS_LIGHT, line, () => {
      kit.roundShadow(pen, 15.5 - 3 * side, -66, 8.4, 7.6, "rgba(201, 96, 143, .6)");
      if (light && (side > 0 || around)) kit.roundShadow(pen, 13, -62, 8.6, 8, light);
    }));
    bow(pen, 0, -48, 0.86, SASH, line, !feet);
  }

  // A warm coat for a long trip, with a soft collar. front: you see the buttons. Else you see its back, with a small belt.
  function winterCoat(pen, line, { sway = 0, light = "", around = false, front = false }) {
    at(pen, 0, -62, 1, () => {
      pen.translate(0, 62);
      shape(pen, "M-12 -68 C-16 -50 -22 -30 -26 -9 Q0 1 26 -9 C22 -30 16 -50 12 -68 Q0 -62 -12 -68 Z", COAT, line, () => {
        pen.fillStyle = COAT_DARK;
        pen.fill(path("M-32 4 L-15 -72 L-7 -72 C-9 -44 -13 -22 -15 4 Z"));
        stroke(pen, front ? "M0 -62 L0 0" : "M0 -40 L0 0", COAT_DARK, 2);
        stroke(pen, "M-28 -13 Q0 -3 28 -13", COAT_DARK, 1.8);
        if (light) stroke(pen, "M12 -62 C17 -44 22 -28 25 -10", light, 4.4);
        if (around) stroke(pen, "M-12 -62 C-17 -44 -22 -28 -25 -10", light, 4.4);
      });
      if (front) {
        for (const y of [-51, -38, -25]) oval(pen, 4.6, y, 2.6, 2.6, CREAM, line * 0.55);
        stroke(pen, "M10 -29 L18 -31 M-10 -29 L-17 -31", COAT_DARK, 2.6);
      } else {
        shape(pen, "M-11 -44 Q0 -41 11 -44 L11.6 -37.6 Q0 -34.6 -11.6 -37.6 Z", COAT, line * 0.7);
        for (const x of [-7.4, 7.4]) oval(pen, x, -40, 2, 2, CREAM, line * 0.5);
      }
      shape(pen, "M-14 -70 Q0 -63 14 -70 Q18 -62 11 -58 Q0 -53 -11 -58 Q-18 -62 -14 -70 Z", CREAM, line, () => stroke(pen, "M-13 -61 Q0 -55 13 -61", "rgba(217, 132, 49, .35)", 2.4));
    }, sway * 0.05);
  }

  // She is three. You see her from behind. more:
  //   coat          true: the warm coat of the airport. Else the princess dress
  //   left, right   where her hands are       run   a number that grows while she runs
  //   sway          the wind in the dress     line  how thick the ink is
  //   light         a color: light that falls on her right side. around: true, and it is on her left side, too
  //   hug           her arms go around somebody       tilt  how far her head leans
  function smallGirl(pen, x, y, size, more = {}) {
    const { left = [-27, -36], right = [27, -36], run = null, sway = 0, line = 3, light = "", train = true, swing = sway * 2, feet = false, around = false, hug = false, tilt = 0, coat = false } = more;
    at(pen, x, y, size, () => {
      for (const side of [-1, 1]) {                                     // small shoes. When she runs, you see them kick
        if (run === null && !feet && !coat) continue;
        const kick = run === null ? (feet ? 6 + Math.sin(swing * 9 + side) * 3 : 0) : Math.max(0, Math.sin(run + (side > 0 ? Math.PI : 0))) * 17;
        limb(pen, [side * 9, -12, side * 9, 8 - kick], coat ? 7 : 6, coat ? TIGHTS : SKIN, line);
        oval(pen, side * 9.5, 10 - kick, 6, run === null ? 4 : 5.5, "#ff6b57", line);
      }
      for (const [side, hand] of [[-1, left], [1, right]]) {
        if (!hand) continue;                                             // this arm is painted somewhere else
        const elbow = hug ? [side * 34, -57] : [side * 27, mix(-54, hand[1], 0.35)];
        limb(pen, [side * (coat ? 12 : 15), -61, ...elbow, ...hand], coat ? 10 : 6.5, coat ? COAT : SKIN, line);
        if (hug) at(pen, ...hand, 1.1, () => smallHand(pen, 0, 0, side, true, line), side * 1.15); else smallHand(pen, hand[0], hand[1], side, hand[1] < -70, line);
      }
      if (coat) winterCoat(pen, line, { sway, light, around }); else princessDress(pen, line, { sway, light, around, train, feet });
      at(pen, 0, -64, 1.1, () => { pen.translate(0, 64); backOfHead(pen, line, swing * 0.12, 1, light, around); }, tilt);
    });
  }

  // On the stoop she has the face of the whole Story: neighbors.js keeps Margarita as a girl. Only her clothes are painted here.
  // 0, 0 is her neck. turn: her head moves. swing: her ponytail.
  function herHead(pen, who, size, t, turn = 0, swing = 0) {
    const girl = Cartoons.puppet(who), hair = girl.parts.extra, head = headFor(girl, t % 3.7 < 0.12 ? "closed" : "");
    at(pen, 0, 0, size, () => {
      pen.translate(-head.x, -head.y);
      at(pen, hair.x, hair.y, 1, () => pen.drawImage(hair.image, hair.left - hair.x, hair.top - hair.y), swing);
      pen.drawImage(head.image, head.left, head.top);
    }, turn);
  }

  // The same person, many years later, still from behind. She wears the colors she wears today.
  function grownWoman(pen, x, y, size, more = {}) {
    const { line = 3, light = "", swing = 0, folder = true, arms = true, droop = 0 } = more;
    at(pen, x, y, size, () => {
      for (const side of [-1, 1]) {
        limb(pen, [side * 6.5, -34, side * 7, -6], 9, "#bd7430", line);
        shape(pen, side < 0 ? "M-14 -1 C-15 -9 0 -9 -1 -1 Z" : "M14 -1 C15 -9 0 -9 1 -1 Z", "#ff6b57", line);
      }
      if (arms) {
        limb(pen, [-15, -57, -23, -46, -19, -32 + droop * 2], 7, "#453d63", line);
        oval(pen, -19, -29 + droop * 2, 4.4, 4.4, SKIN, line);
      }
      if (folder) {
        at(pen, 23, -32 + droop * 5, 1, () => {
          shape(pen, "M-11 -12 L-3 -12 L0 -15 L11 -15 L11 13 L-11 13 Z", SUN, line, () => { pen.fillStyle = "rgba(43, 27, 51, .16)"; pen.fillRect(-12, 6, 24, 8); });
          stroke(pen, "M-6 -7 L7 -7", CREAM, 2.4);
        }, 0.1 + droop * 0.22);
      }
      if (arms) {
        limb(pen, [15, -57, 24, -48, 21, -37 + droop * 3], 7, "#453d63", line);
        oval(pen, 21, -34 + droop * 3, 4.4, 4.4, SKIN, line);
      }
      shape(pen, "M-15 -61 C-17 -48 -13 -42 -15 -29 Q0 -25 15 -29 C13 -42 17 -48 15 -61 Q0 -68 -15 -61 Z", "#453d63", line, () => {
        pen.fillStyle = "rgba(20, 12, 34, .3)";
        pen.fillRect(-18, -70, 10, 46);
        stroke(pen, "M-15 -32 Q0 -28 15 -32", SUN, 2);
        if (light) stroke(pen, "M15 -62 C17 -48 13 -42 15 -30", light, 4);
      });
      at(pen, 0, droop * 3.5, 1, () => backOfHead(pen, line, swing, 1.12, light), droop * 0.07);
    });
  }


  // ==========================================================
  //  4. BIG HANDS
  //  The wrist is at 0, 0 and the fingers point down.
  //  Each finger: where it starts, where it ends, how thick it is.
  // ==========================================================

  const OPEN = { fingers: [[27, 72, 50, 126, 22], [9, 84, 19, 152, 24], [-10, 84, -12, 157, 24], [-27, 76, -42, 138, 23]], thumb: [-28, 32, -64, 40, -82, 84, 25] };
  const AROUND = { fingers: [[27, 74, 32, 122, 22], [9, 82, 11, 146, 24], [-10, 82, -11, 150, 24], [-28, 76, -34, 134, 23]], thumb: [-26, 30, -58, 36, -66, 72, 24] };
  const POINT = { fingers: [[24, 74, 14, 92, 24], [8, 80, 2, 100, 25], [-9, 80, -12, 102, 25], [-27, 72, -31, 146, 23]], thumb: [-24, 30, -46, 44, -34, 76, 24] };
  const PALM = "M-24 -26 C-26 4 -44 18 -42 50 C-41 84 -26 96 0 96 C28 96 42 82 41 52 C40 20 25 4 24 -26 Z";

  // inside: do we see the palm, or the back of the hand?   ink: how thick the edge is
  function bigHand(pen, x, y, size, turn, flip, { fingers, thumb }, inside, ink = 7) {
    at(pen, x, y, [size * flip, size], () => {
      const edge = ink * 2 / size;
      const all = (width, color, moveX = 0, moveY = 0) => {
        for (const [x1, y1, x2, y2, wide] of fingers) kit.line(pen, x1 + moveX, y1 + moveY, x2 + moveX, y2 + moveY, wide + width, color);
        pen.beginPath();
        pen.moveTo(thumb[0] + moveX, thumb[1] + moveY);
        pen.quadraticCurveTo(thumb[2] + moveX, thumb[3] + moveY, thumb[4] + moveX, thumb[5] + moveY);
        pen.lineWidth = thumb[6] + width;
        pen.stroke();
      };
      pen.lineWidth = edge;
      pen.strokeStyle = INK;
      pen.stroke(path(PALM));
      all(edge, INK);
      for (const [x1, y1, x2, y2, wide] of fingers) {
        if (!inside) kit.line(pen, x1, y1, x2, y2, wide + edge * 0.5, INK);                       // fingers side by side: a thin line between them
        kit.line(pen, x1, y1, x2, y2, wide, DAD_DARK);
        kit.line(pen, x1 - 2, y1 - 1, x2 - 2, y2 - 1, wide - 7, DAD_SKIN);
      }
      if (inside) {
        pen.lineWidth = thumb[6];
        pen.strokeStyle = DAD_DARK;
        thumbLine(pen, thumb, 0);
        pen.lineWidth = thumb[6] - 7;
        pen.strokeStyle = DAD_SKIN;
        thumbLine(pen, thumb, -2);
      }
      shape(pen, PALM, DAD_SKIN, 0, () => {
        pen.fillStyle = DAD_DARK;
        pen.fill(path("M44 -30 L24 -30 C24 10 34 22 33 54 C32 78 20 92 -6 98 L44 100 Z"));
      });
      if (inside) palmLines(pen, fingers); else backLines(pen, fingers, thumb, edge);
    }, turn);
  }

  function thumbLine(pen, [x1, y1, x2, y2, x3, y3], move) {
    pen.beginPath();
    pen.moveTo(x1 + move, y1 + move);
    pen.quadraticCurveTo(x2 + move, y2 + move, x3 + move, y3 + move);
    pen.stroke();
  }

  // The lines in an open hand. Everybody has them.
  function palmLines(pen, fingers) {
    pen.fillStyle = "rgba(255, 214, 170, .5)";
    pen.fill(path("M-34 40 C-30 26 -14 22 -8 34 C-4 48 -18 66 -30 62 C-36 58 -37 48 -34 40 Z"));
    stroke(pen, "M-2 26 C2 44 -6 64 -24 72", DAD_DARK, 3.4);
    stroke(pen, "M-30 78 C-10 66 12 66 30 74", DAD_DARK, 3);
    for (const [x1, y1, x2, y2] of fingers) kit.line(pen, mix(x1, x2, 0.5) - 5, mix(y1, y2, 0.5), mix(x1, x2, 0.5) + 4, mix(y1, y2, 0.5) - 1, 2.4, DAD_DARK);
  }

  // The back of a hand: the thumb lies on top, then knuckles and nails.
  function backLines(pen, fingers, thumb, edge) {
    pen.lineWidth = thumb[6] + edge * 0.9;
    pen.strokeStyle = INK;
    pen.beginPath();
    pen.moveTo(mix(thumb[0], thumb[2], 0.75), mix(thumb[1], thumb[3], 0.75) + 2);
    pen.quadraticCurveTo(thumb[2], thumb[3], thumb[4], thumb[5]);
    pen.stroke();
    pen.lineWidth = thumb[6];
    pen.strokeStyle = DAD_SKIN;
    thumbLine(pen, thumb, 0);
    for (const [x1, y1, x2, y2] of fingers) {
      stroke(pen, "M" + (x1 - 6) + " " + (y1 + 1) + " Q" + x1 + " " + (y1 + 7) + " " + (x1 + 6) + " " + (y1 + 1), DAD_DARK, 3);
      const turn = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
      at(pen, x2, y2, 1, () => kit.inked(pen, one => kit.roundBox(one, -6, -5, 12, 13, 6), "#f0c39c", 0.01, "#f0c39c"), turn);
    }
    at(pen, thumb[4], thumb[5], 1, () => kit.inked(pen, one => kit.roundBox(one, -6, -5, 12, 13, 6), "#f0c39c", 0.01, "#f0c39c"), 0.2);
    pen.fillStyle = "rgba(255, 214, 170, .4)";
    pen.fill(path("M-30 34 C-28 20 -12 10 4 12 C-2 26 -8 48 -20 60 C-30 58 -34 46 -30 34 Z"));
  }

  // A sleeve from far outside down to the wrist, with a knitted cuff.
  const HIS = [SWEATER, SWEATER_DARK, SWEATER_LIGHT], WOOLEN = [WOOL, WOOL_DARK, WOOL_LIGHT];        // the colors of a sleeve: the wool, its shadow, its light
  function sleeve(pen, x1, y1, bendX, bendY, x2, y2, wide, line, [wool, dark, light] = HIS) {
    limb(pen, [x1, y1, bendX, bendY, x2, y2], wide, wool, line);
    for (const [color, off, thick] of [[dark, 0.36, 0.26], [light, -0.26, 0.14]]) {
      pen.beginPath();
      pen.moveTo(x1 + wide * off, y1);
      pen.quadraticCurveTo(bendX + wide * off, bendY + wide * off * 0.4, x2 + wide * off, y2);
      pen.lineWidth = wide * thick;
      pen.strokeStyle = color;
      pen.stroke();
    }
  }

  function cuff(pen, x, y, wide, turn, line, [wool, dark] = HIS) {
    at(pen, x, y, wide / 100, () => {
      shape(pen, "M-58 -26 Q0 -36 58 -26 L54 14 Q0 26 -54 14 Z", dark, line * 100 / wide);
      for (let i = -3; i < 4; i++) kit.line(pen, i * 14, -23, i * 13, 11, 5, wool);
    }, turn);
  }


  // ==========================================================
  //  5. XOCHI'S TWO PAGES
  // ==========================================================

  const NIGHT = ["#17143c", "#2b2566", "#4d3a85"];

  // Somewhere in the picture, always the same places. down: how far down the stars go, 0 to 1.
  function paintStars(pen, { left, top, wide, tall }, down, howMany, seed, big = 1) {
    for (let i = 0; i < howMany; i++) {
      const x = left + kit.hash(i, seed) * wide, y = top + kit.hash(i, seed + 1) * tall * down, bright = kit.hash(i, seed + 2);
      pen.fillStyle = bright > 0.6 ? "#fff6d8" : "#a99be0";
      pen.beginPath();
      if (bright > 0.88) kit.star(pen, x, y, 4, 3.6 * big, 0.9 * big, 0); else kit.circle(pen, x, y, (0.4 + bright * 0.7) * big);
      pen.fill();
    }
  }

  // Xochi stands at 0, 0 on a small dark hill.
  function paintStarNight(pen, see) {
    const { left, right, top, bottom, wide, tall } = see;
    pen.fillStyle = fade(pen, 0, top, 0, bottom, NIGHT);
    pen.fillRect(left, top, wide, tall);
    paintStars(pen, see, 0.86, see.upright ? 110 : 70, 11);
    pen.fillStyle = "#231a4d";
    pen.beginPath();
    pen.moveTo(left, bottom);
    pen.lineTo(left, -6);
    pen.quadraticCurveTo(0, -30, right, -6);
    pen.lineTo(right, bottom);
    pen.fill();
  }

  // Xochi with every part in your hands: turns is how far each part turns.
  function xochi(brush, x, y, size, turns = {}) {
    const hero = founderPuppet("mascot");
    at(brush, x, y, size / 400, () => {
      brush.translate(-200, -386);
      for (const id of ["extra", "armBack", "armFront", "legBack", "legFront", "body", "head"]) {
        const part = hero.parts[id];
        brush.save();
        brush.translate(part.x, part.y);
        brush.rotate(turns[id] || 0);
        brush.drawImage(part.image, part.left - part.x, part.top - part.y);
        brush.restore();
      }
    });
  }

  function drawHola(brush, see, t, age) {
    see.still("stars", paintStarNight);
    const now = timeOn(age), pop = soft((now - 0.5) / 0.5), wave = Math.sin(now * 7) * soft((now - 1) * 2) * soft((3.4 - now) * 2);
    const big = see.upright ? 168 : 128, y = mix(see.top + see.tall * 0.2, big * -0.48, soft(now / 0.6)), glow = big / 128;      // a small light comes down, and pop!
    lightRays(brush, 0, big * -0.48, 180 * glow, t, pop);
    kit.glow(brush, 0, y, (30 + pop * 120) * glow, "255, 214, 110", 0.9);
    kit.glow(brush, 0, y, (16 + pop * 66) * glow, "255, 250, 215", 1);
    if (pop > 0.02) xochi(brush, 0, -Math.abs(Math.sin(t * 2.2)) * 3, big * pop, { armFront: 0.12 + wave * 0.3, armBack: -0.06, head: Math.sin(t * 1.4) * 0.07 });
  }

  // Rays of light around her. Painted once, then they only turn.
  let rays = null;
  function lightRays(brush, x, y, far, t, strong) {
    rays = rays || kit.hiddenCanvas(300, 300, 1.5, pen => {
      for (let i = 0; i < 14; i++) {
        const turn = i / 14 * TAU, half = i % 2 ? 0.11 : 0.07, long = i % 2 ? 150 : 126;
        const light = pen.createRadialGradient(150, 150, 0, 150, 150, long);
        ["rgba(255, 232, 160, .5)", "rgba(255, 226, 140, .22)", "rgba(255, 226, 140, 0)"].forEach((color, n) => light.addColorStop(n / 2, color));
        pen.fillStyle = light;
        pen.beginPath();
        pen.moveTo(150, 150);
        pen.arc(150, 150, long, turn - half, turn + half);
        pen.fill();
      }
    });
    at(brush, x, y, far / 150, () => { brush.globalAlpha = strong; brush.drawImage(rays, -150, -150, 300, 300); }, calmMotion ? 0 : t * 0.12);
  }

  function drawShrug(brush, see, t, age) {
    see.still("stars", paintStarNight);
    const now = timeOn(age), up = Math.max(soft((now - 0.6) * 4) * soft((1.7 - now) * 4), soft((now - 2.6) * 4) * soft((4 - now) * 4));
    const big = see.upright ? 138 : 116, glow = big / 116;
    lightRays(brush, 0, big * -0.43, 180 * glow, t, 1);
    kit.glow(brush, 0, big * -0.43, 150 * glow, "255, 214, 110", 0.9);
    kit.glow(brush, 0, big * -0.43, 82 * glow, "255, 250, 215", 1);
    chalkFriends(brush, see, t, now);
    brush.save();
    brush.scale(1 + up * 0.06, 1 - up * 0.07);
    xochi(brush, 0, 0, big, { armFront: 0.3 * up, armBack: -0.3 * up, head: 0.24 * up, body: 0 });
    brush.restore();
  }

  // The friends who are made up, too. So far they are only chalk. On a tall page they are in the sky over her.
  // Each row: where on a wide page, where on a tall page (x, y, size), when it comes, the drawing.
  const CHALK = [
    [[-164, 0, 0.98], [-108, -150, 0.98], 1.1, "M9 -58 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M13.5 -70 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M10 -47 L26 -47 L33 -13 L3 -13 Z M12 -34 L24 -34 L26 -13 M12 -34 L10 -13 M26 -43 Q36 -38 42 -34 M12 -13 L12 0 M24 -13 L24 0 M42 -34 L86 -34 L82 -12 L46 -12 Z M46 -6 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M70 -6 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M52 -34 L52 -46 L76 -46 L76 -34 M49 -46 Q64 -55 79 -46 M64 -52 L64 -84 M38 -80 Q64 -106 90 -80 Q81 -86 73 -80 Q64 -86 55 -80 Q47 -86 38 -80"],
    [[80, 0, 0.98], [22, -156, 0.98], 1.5, "M1 -60 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M0 -62 Q3 -74 13 -72 Q20 -70 20 -63 L27 -62 M2 -49 L18 -49 L18 -24 L2 -24 Z M5 -24 L4 0 M15 -24 L17 0 M18 -45 Q26 -40 34 -38 M20 -12 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M58 -12 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M32 -12 L42 -32 L62 -32 L70 -12 M42 -32 L50 -12 L32 -12 M50 -12 L62 -32 L60 -39 L52 -40 M37 -35 L47 -35"]
  ];
  function chalkFriends(brush, see, t, now) {
    for (const [onWide, onTall, when, drawing] of CHALK) {
      const [x, y, size] = see.upright ? onTall : onWide;
      at(brush, x, y, size, () => {
        brush.globalAlpha = soft((now - when) * 2) * 0.9;
        brush.setLineDash([5, 3.4]);
        brush.lineDashOffset = calmMotion ? 0 : Math.floor(t * 4) * 2;             // chalk that can't quite sit still
        stroke(brush, drawing, CREAM, 2);
      });
    }
  }


  // ==========================================================
  //  6. THE MOON
  // ==========================================================

  // Where she stands and how big she is, and where the moon is and how big. On a tall page the moon hangs over her.
  const TALL_NIGHT = { girl: 2, size: 1, moonX: 34, moonY: -2, big: 52 }, FLAT_NIGHT = { girl: -34, size: 0.96, moonX: 66, moonY: 64, big: 57 };
  function nightOf(see) {
    const night = see.upright ? TALL_NIGHT : FLAT_NIGHT;
    return { ...night, moonY: Math.max(night.moonY, see.top + night.big + 7) };      // the whole moon is always in the picture
  }
  const GRASS = 151;                                                   // here she stands

  function paintMoonNight(pen, see) {
    const { left, right, top, bottom, wide, tall } = see, { moonX, moonY, big } = nightOf(see);
    pen.fillStyle = fade(pen, 0, top, 0, bottom, ["#15123a", "#2c2769", "#5b4391", "#94649f"]);
    pen.fillRect(left, top, wide, tall);
    paintStars(pen, see, 0.75, see.upright ? 80 : 90, 21, see.upright ? 0.8 : 1);
    shine(pen, moonX, moonY, big * 3, "255, 232, 178", 0.6);
    oval(pen, moonX, moonY, big + 5, big + 5, "rgba(255, 240, 200, .25)", 0);
    oval(pen, moonX, moonY, big, big, "#fff0c6", 0, () => {
      kit.roundShadow(pen, moonX - 7, moonY - 7, big, big, "rgba(233, 178, 112, .4)");
      for (const [x, y, r] of [[-22, -20, 13], [16, -32, 7], [26, 2, 15], [-12, 20, 9], [-38, 8, 6], [4, -4, 5], [6, 36, 8]]) {
        oval(pen, moonX + x, moonY + y, r, r * 0.92, "rgba(236, 190, 122, .5)", 0);
        oval(pen, moonX + x + r * 0.12, moonY + y + r * 0.14, r * 0.78, r * 0.7, "rgba(255, 236, 190, .5)", 0);
      }
    });
    const from = left - 10, to = right + 10, part = p => mix(from, to, p);
    pen.fillStyle = "#43357f";                                         // far hills, and the near one
    pen.fill(new Path2D(["M", from, bottom, "L", from, 126, "C", part(0.15), 111, part(0.3), 118, part(0.42), 124, "C", part(0.56), 111, part(0.75), 104, to, 122, "L", to, bottom, "Z"].join(" ")));
    const near = ["M", from, 137, "C", part(0.2), 125, part(0.56), 129, to, 142].join(" "), hill = new Path2D(near + " L " + to + " " + bottom + " L " + from + " " + bottom + " Z");
    pen.fillStyle = "#2a1f58";
    pen.fill(hill);
    pen.save();
    pen.clip(hill);
    pen.translate(moonX - 20, 132);
    pen.scale(1, 0.16);
    shine(pen, 0, 0, 150, "255, 226, 170", 0.42);                      // moonlight on the grass
    pen.restore();
    pen.strokeStyle = "#b7a0e6";
    pen.lineWidth = 2;
    pen.stroke(new Path2D(near));
    for (let i = 0; i < 22; i++) tuft(pen, left + kit.hash(i, 5) * wide, 144 + kit.hash(i, 6) * (bottom - 146), 0.7 + kit.hash(i, 7) * 0.6, i % 3 ? "#44347f" : "#8c76c4");
  }

  function tuft(pen, x, y, size, color) {
    at(pen, x, y, size, () => stroke(pen, "M0 0 Q-1 -4 -4 -6 M0 0 L0 -8 M0 0 Q1 -4 4 -6", color, 1.5));
  }

  function drawMoonNight(brush, see, t) {
    see.still("moon", paintMoonNight);
    const wind = Math.sin(t * 1.3) + Math.sin(t * 2.9) * 0.4, { girl, size, moonX, moonY, big } = nightOf(see);
    for (let i = 0; i < 7; i++) {                                        // a few stars that blink
      const on = Math.max(0, Math.sin(t * (0.9 + i * 0.13) + i * 2)), x = see.left + kit.hash(i, 41) * see.wide, y = see.top + kit.hash(i, 42) * see.tall * 0.4;
      if (Math.hypot(x - moonX, y - moonY) > big + 8) kit.glow(brush, x, y, 7, "255, 246, 214", on);
    }
    at(brush, moonX - 232, moonY - 72, 1, () => {
      brush.translate(calmMotion ? 0 : Math.sin(t * 0.12) * 22, 0);
      brush.fillStyle = "rgba(108, 84, 168, .92)";
      brush.fill(path("M176 100 C184 92 198 93 204 97 C212 86 236 88 242 96 C256 90 274 94 280 100 C292 98 304 101 308 105 L168 105 C168 102 172 100 176 100 Z"));
      brush.fillStyle = "rgba(160, 134, 214, .8)";
      brush.fill(path("M250 52 C258 46 270 47 274 51 C282 44 298 46 302 52 C310 51 318 53 320 56 L240 56 C240 53 246 52 250 52 Z"));
    });
    at(brush, girl, GRASS, size, () => {
      brush.fillStyle = "rgba(20, 13, 48, .5)";
      brush.fill(path("M-33 -3 C-72 10 -118 26 -148 44 L-39 44 C-6 23 24 9 36 -1 Z"));          // her long shadow
      tinted(brush, -150, -190, 210, 206, "rgba(48, 34, 122, .24)", pen => handInHand(pen, wind));
    });
  }

  // Somebody grown-up is right next to her. Her small hand holds on to two big fingers. She stands at 0, 0.
  function handInHand(pen, wind) {
    const hold = [-37, -73], line = 2.7;
    limb(pen, [-13, -61, -28, -57, hold[0] + 3, hold[1] + 5], 6.5, SKIN, line);                                       // her arm goes up
    sleeve(pen, -150, -192, -112, -172, -65, -122, 25, line, WOOLEN);
    bigHand(pen, -61, -117, 0.3, -0.52, -1, OPEN, true, line);
    cuff(pen, -64, -121, 27, -0.74, line, WOOLEN);
    smallGirl(pen, 0, 0, 1, { left: null, right: [25, -38], sway: wind * 0.5, light: "#fff6d8", line });
    oval(pen, hold[0], hold[1], 5.8, 5.2, SKIN, line, () => {});         // her fist, around the fingers
    stroke(pen, "M" + (hold[0] - 3.4) + " " + (hold[1] - 1.6) + " l6.4 1.4 M" + (hold[0] - 3.2) + " " + (hold[1] + 1.4) + " l5.8 1.2", "#c07c58", 1.2);
  }


  // ==========================================================
  //  7. THE STOOP
  // ==========================================================

  const WALK = 140;                                                    // the lower edge of the brick house

  function paintStoop(pen, see) {
    const { left, top } = see, floor = WALK, first = Math.floor(top / 8), begin = Math.floor(left / 18) - 1;
    pen.fillStyle = "#b8553f";                                         // a brick house
    pen.fillRect(left, top, 128 - left, floor - top);
    for (let row = first; row < 18; row++) for (let i = begin; i < 8; i++) {
      const x = i * 18 + (row & 1) * 9 + 1, wide = Math.min(16, 128 - x);
      pen.fillStyle = kit.hash(row * 9 + i, 4) > 0.5 ? "#c9654b" : "#a94a37";
      if (wide > 0) pen.fillRect(x, row * 8 + 1, wide, 6);
    }
    kit.line(pen, 128, top, 128, floor, 3, INK);
    if (top < -20) windowUpstairs(pen);
    kit.inked(pen, one => kit.roundBox(one, 24, 16, 60, 92, 6), CREAM, 3, INK);                    // the door is open. It mostly is
    kit.toy(pen, one => one.rect(31, 24, 46, 84), "#ffd27a", 3, INK, () => {
      shine(pen, 62, 50, 46, "255, 250, 215", 1);
      pen.fillStyle = "#e79a4a";
      pen.fillRect(31, 92, 46, 16);
      kit.line(pen, 60, 24, 60, 34, 1.6, INK);
      pen.fillStyle = "#e4572e";
      pen.beginPath();
      pen.arc(60, 42, 8, Math.PI, 0);
      pen.fill();
    });
    shape(pen, "M31 24 L50 31 L50 108 L31 108 Z", "#1f8a7a", 3, () => {
      pen.fillStyle = "#17706a";
      pen.fill(path("M31 24 L37 26 L37 108 L31 108 Z"));
    });
    kit.inked(pen, one => { one.moveTo(39, 36); one.lineTo(46, 38.5); one.lineTo(46, 58); one.lineTo(39, 57); one.closePath(); }, "#ffe39a", 2, INK);
    oval(pen, 46, 74, 2.2, 2.6, SUN, 1.6);
    for (let i = 0; i < 4; i++) kit.inked(pen, one => one.rect(14 + i * -2, 104 + i * 9, 92 + i * 9, 12), i % 2 ? "#cfc4b6" : "#ded4c6", 2.4, INK);
    kit.toy(pen, one => kit.roundBox(one, 116, 92, 62, floor - 90, 4), "#d9cfc2", 3, INK, () => {     // the wall next to the steps
      pen.fillStyle = "rgba(43, 27, 51, .16)";
      pen.fillRect(116, 104, 62, 60);
    });
    kit.inked(pen, one => kit.roundBox(one, 110, 86, 74, 12, 4), "#efe6d8", 3, INK);
    for (const [x, y, flower] of [[12, 104, "#ff5d8f"], [99, 122, "#ffd23f"]]) {                  // flowers on the steps
      for (const [leafX, leafY] of [[-5, -13], [5, -14], [0, -18]]) oval(pen, x + leafX, y + leafY, 5, 5, "#3f8f5f", 2.2);
      for (const [dotX, dotY] of [[-5, -15], [4, -17], [0, -21]]) oval(pen, x + dotX, y + dotY, 2.6, 2.6, flower, 0);
      shape(pen, "M" + (x - 7) + " " + (y - 9) + " L" + (x + 7) + " " + (y - 9) + " L" + (x + 5) + " " + y + " L" + (x - 5) + " " + y + " Z", "#c9654b", 2.4);
    }
  }

  // Only a tall page can see it: a window over the door, with curtains and flowers.
  function windowUpstairs(pen) {
    kit.inked(pen, one => kit.roundBox(one, 24, -60, 60, 58, 5), CREAM, 3, INK);
    kit.toy(pen, one => one.rect(31, -53, 46, 44), "#ffd27a", 3, INK, () => {
      shine(pen, 54, -34, 40, "255, 250, 215", 0.9);
      pen.fillStyle = "#f59ac0";
      pen.fill(path("M28 -56 L50 -56 C48 -38 42 -24 28 -18 Z M80 -56 L58 -56 C60 -38 66 -24 80 -18 Z"));
      kit.line(pen, 54, -54, 54, -8, 2, INK);
    });
    for (const [x, flower] of [[33, "#ff5d8f"], [44, "#ffd23f"], [55, "#ffffff"], [66, "#ff5d8f"], [76, "#ffd23f"]]) {
      oval(pen, x, -8, 6, 6, "#3f8f5f", 2.2);
      oval(pen, x, -10, 2.6, 2.6, flower, 0);
    }
    kit.inked(pen, one => kit.roundBox(one, 22, -7, 64, 11, 3), "#1f8a7a", 3, INK);
  }

  // The other side of the street, a bit pale because it is farther away. Each house: how wide, how high, its wall, what is in it.
  const HOUSES = [[50, 62, "#cf7f68", "home"], [58, 46, "#edc68e", "bakery"], [42, 72, "#bdb4ab", "home"], [60, 48, "#7fb0b8", "laundry"], [52, 64, "#dba871", "home"]];

  function paintStreet(pen, see) {
    const foot = 98, { top, bottom, wide } = see;
    pen.fillStyle = fade(pen, 0, top, 0, foot, ["#7fc0dd", "#bfe0e6", "#fbeccb"]);
    pen.fillRect(see.left, top, wide, foot - top);
    pen.fillStyle = "rgba(255, 252, 240, .9)";
    for (const [x, y, long] of [[232, 12, 46], [330, 24, 40], [178, 26, 30], [172, -30, 52], [214, -50, 34]]) { pen.beginPath(); kit.roundBox(pen, x - long / 2, y, long, 6, 3); kit.roundBox(pen, x - long / 4, y - 4, long / 2, 8, 4); pen.fill(); }
    let left = 118;
    HOUSES.forEach(([long, high, wall, inside], i) => { paintHouse(pen, left, foot, long, high, wall, inside, i); left += long + 1; });
    pen.fillStyle = "#d8cdbd";                                          // the far sidewalk, the street, and a line on it
    pen.fillRect(110, foot, see.right, 5);
    pen.fillStyle = "#b3a9ab";
    pen.fillRect(110, foot + 5, see.right, 26);
    pen.fillStyle = "rgba(255, 246, 214, .75)";
    for (let x = 120; x < see.right; x += 26) pen.fillRect(x, foot + 15, 13, 1.6);
    pen.fillStyle = "#e6dccd";                                          // the sidewalk on her side
    pen.fillRect(see.left, 128, wide, bottom - 128);
    pen.fillStyle = "#c2b6a8";
    pen.fillRect(see.left, 128, wide, 3.4);
    for (let i = -2; i < 10; i++) kit.line(pen, i * 44 - 30, 193, i * 44 + 6, 131, 1.4, "#cfc3b4");
    for (const y of [145, 164]) kit.line(pen, see.left, y, see.right, y, 1.2, "#cfc3b4");
    for (const [x, big] of [[170, 1], [272, 0.86]]) {                    // two trees
      kit.line(pen, x, foot + 2, x, foot - 14, 2.6, "#8a6a55");
      for (const [dx, dy, r] of [[-7, -20, 8], [7, -19, 8], [0, -27, 9]]) oval(pen, x + dx * big, foot + dy * big, r * big, r * big, "#8dbb7c", 0);
      oval(pen, x - 3, foot - 28 * big, 4 * big, 3 * big, "#b5d79c", 0);
    }
    for (const [x1, x2, y] of [[112, 236, 19], [236, 366, 21]]) {          // paper flags over the street
      stroke(pen, "M" + x1 + " " + y + " Q" + (x1 + x2) / 2 + " " + (y + 20) + " " + x2 + " " + y, "#9c8a8a", 0.9);
      for (let i = 1; i < 10; i++) {
        const part = i / 10, x = mix(x1, x2, part), drop = y + 40 * part * (1 - part);
        pen.fillStyle = ["#ff8f7a", "#ffd769", "#7ccbb9", "#f59ac0", "#a993d8"][i % 5];
        pen.fill(path("M" + (x - 4) + " " + drop + " h8 v7 l-2 2 l-2 -2 l-2 2 l-2 -2 Z"));
      }
    }
    kit.line(pen, 236, foot + 4, 236, 10, 2.6, "#93796c");               // a pole with wires
    kit.line(pen, 226, 15, 246, 15, 2, "#93796c");
    for (const y of [14, 16]) stroke(pen, "M110 " + (y - 6) + " Q170 " + (y + 10) + " 228 " + y + " M244 " + y + " Q300 " + (y + 12) + " 370 " + (y - 4), "rgba(110, 90, 95, .7)", 0.7);
  }

  function paintHouse(pen, x, foot, wide, high, wall, inside, number) {
    const top = foot - high, dark = "rgba(90, 50, 50, .22)", glass = "#fff0c0";
    pen.fillStyle = wall;
    pen.fillRect(x, top, wide, high);
    pen.fillStyle = "rgba(255, 246, 226, .5)";                            // the edge of the roof
    pen.fillRect(x - 1, top, wide + 2, 4);
    pen.fillStyle = dark;
    pen.fillRect(x, top + 4, wide, 1.6);
    pen.fillRect(x + wide - 4, top + 4, 4, high);
    if (inside === "home") {
      const rows = high > 68 ? 3 : 2, doorX = x + (number % 2 ? 6 : wide - 17);
      for (let row = 0; row < rows; row++) for (let i = 0; i < 3; i++) {
        const left = x + 6 + i * (wide - 12) / 3, y = top + 10 + row * 19;
        if (row === rows - 1 && Math.abs(left - doorX) < 12) continue;
        pen.fillStyle = "rgba(255, 246, 226, .8)";
        pen.fillRect(left, y, 9, 12);
        pen.fillStyle = (row + i + number) % 3 ? "#8fb4c4" : glass;
        pen.fillRect(left + 1.4, y + 1.4, 6.2, 9.2);
      }
      pen.fillStyle = ["#3f8f83", "", "#a14d45", "", "#5a6fae"][number];
      pen.fillRect(doorX, foot - 19, 10, 16);
      pen.fillStyle = "rgba(255, 246, 226, .8)";
      pen.fillRect(doorX - 3, foot - 3, 16, 3);
      return;
    }
    const baker = inside === "bakery", low = foot - 26;                    // a shop: a big window, a door and an awning
    pen.fillStyle = "rgba(255, 246, 226, .85)";
    pen.fillRect(x + 4, low, wide - 9, 23);
    pen.fillStyle = glass;
    pen.fillRect(x + 6, low + 2, wide - 26, 19);
    pen.fillStyle = baker ? "#b8604a" : "#4d7f8c";
    pen.fillRect(x + wide - 17, low + 4, 10, 20);
    if (baker) for (let i = 0; i < 10; i++) oval(pen, x + 10 + (i % 5) * 5.6, low + 10 + Math.floor(i / 5) * 8, 2.4, 1.9, ["#f08fb0", "#f2c14e", "#b9764a"][i % 3], 0);      // sweet bread
    else for (let i = 0; i < 3; i++) { oval(pen, x + 12 + i * 11, low + 12, 4.6, 5, "#eef4f4", 0); oval(pen, x + 12 + i * 11, low + 12, 3, 3.2, "#79a9b8", 0); }                    // washing machines
    for (let i = 0; i < 8; i++) { pen.fillStyle = i % 2 ? "#fff6e4" : baker ? "#5fae8f" : "#f0936b"; pen.beginPath(); kit.roundBox(pen, x + 1 + i * (wide - 3) / 8, low - 5, (wide - 3) / 8, 10, 2); pen.fill(); }
    pen.fillStyle = "rgba(255, 246, 226, .8)";                            // a window on top, somebody lives there
    for (const left of [10, wide / 2, wide - 20]) pen.fillRect(x + left - 1.4, top + 7, 11, 9);
    pen.fillStyle = "#8fb4c4";
    for (const left of [10, wide / 2, wide - 20]) pen.fillRect(x + left, top + 8.4, 8.2, 6.2);
  }

  // An old car, long and square, like they were then.
  function oldCar(pen, x, y, size, color) {
    at(pen, x, y, size, () => {
      pen.fillStyle = "rgba(70, 50, 60, .25)";
      pen.fillRect(-27, 5, 56, 2.4);
      shape(pen, "M-28 4 L-28 -6 L-19 -8 L-12 -17 L9 -17 L16 -8 L28 -6 L29 4 Z", color, 1.6, () => { pen.fillStyle = "rgba(255, 250, 235, .55)"; pen.fillRect(-30, -4, 60, 2); });
      shape(pen, "M-15 -8 L-10 -14.4 L-2 -14.4 L-2 -8 Z M1 -8 L1 -14.4 L7.6 -14.4 L12.4 -8 Z", "#d6eef0", 1.2);
      for (const wheel of [-17, 17]) { oval(pen, wheel, 4, 4.6, 4.6, "#4a4050", 1.4); oval(pen, wheel, 4, 1.8, 1.8, "#e6dfd4", 0); }
    });
  }

  // Whoever leaves the picture comes back on the other side.
  const around = (from, speed, t) => 104 + ((from + t * speed) % 300 + 300) % 300;

  function drawStoop(brush, see, t) {
    see.still("street", paintStreet);
    oldCar(brush, around(60, 26, t), 109, 0.6, "#e98f7f");
    oldCar(brush, around(150, 21, t), 121, 0.68, "#86b8cc");
    for (const [i, pose, speed, from, y, size] of WALKERS) People.draw(brush, walkers[i], pose, around(from, speed, t), 162 - y, t * (pose === "jog" ? 0.7 : 1) + i, { size, flip: speed < 0, ink: true });
    see.still("stoop", paintStoop);
    littleMargarita(brush, 146, 88, 0.9, t);
  }

  // Who comes by: number, pose, steps in a second, where it starts, how far up, size.
  const WALKERS = [[1, "walk", 11, 130, 27, 0.68], [2, "walk", -9, 250, 24, 0.7], [3, "jog", 24, 20, 22, 0.54], [4, "walk", 10, 210, 20, 0.74]];
  const walkers = [0, 1, 2, 3, 4].map(i => People.make(5040 + i * 3, "street"));

  // About eight years old, and looking at us at last. x, y is where she sits.
  function littleMargarita(pen, x, y, size, t) {
    at(pen, x, y, size, () => {
      for (const side of [-1, 1]) {                                    // legs that never stop
        const swing = Math.sin(t * 4 + (side > 0 ? 2 : 0)) * 7;
        limb(pen, [side * 8, -2, side * 10, 12, side * 10 + swing * 0.5, 30], 9, "#5f6fb8", 2.8);
        at(pen, side * 10 + swing * 0.55, 34, 1, () => shape(pen, "M-7 -5 C-3 -8 4 -8 7 -4 L9 4 L-8 4 Z", "#ff6b57", 2.8, () => { pen.fillStyle = CREAM; pen.fillRect(-10, 1, 22, 5); }), swing * 0.03);
      }
      mirrored(pen, () => {                                            // hands flat on the wall
        limb(pen, [12, -32, 25, -20, 21, -2], 6.6, SKIN, 2.8);
        oval(pen, 21.5, -0.5, 5, 3.8, SKIN, 2.8);
        limb(pen, [12, -32, 16, -29, 19.5, -23], 9.5, SUN, 2.8);
      });
      shape(pen, "M-14 -37 C-17 -22 -15 -10 -15 1 Q0 6 15 1 C15 -10 17 -22 14 -37 Q0 -42 -14 -37 Z", SUN, 2.8, () => {
        pen.fillStyle = "rgba(222, 120, 40, .35)";
        pen.fillRect(6, -44, 14, 52);
      });
      pen.fillStyle = "#e4572e";
      pen.beginPath();
      kit.star(pen, 0, -18, 5, 7, 3.2, 0);
      pen.fill();
      at(pen, 0, -36, 1, () => herHead(pen, "margarita8", 0.3, t, Math.sin(t * 1.4) * 0.05, Math.sin(t * 2) * 0.08));
    });
  }

  // ==========================================================
  //  8. THE OFFICE DOOR. The first gray in the game
  // ==========================================================

  // Where the door is and where she stands. On a tall page everything is closer.
  const TALL_OFFICE = { x: 226, top: 6, wide: 78, foot: 134, she: 172, floor: 163, size: 1.3 }, FLAT_OFFICE = { x: 236, top: 26, wide: 74, foot: 134, she: 120, floor: 157, size: 1.12 };
  const officeOf = see => see.upright ? TALL_OFFICE : FLAT_OFFICE;

  function paintOffice(pen, see) {
    const { left, right, top, bottom, wide } = see, door = officeOf(see), { foot } = door;
    pen.fillStyle = fade(pen, 0, top, 0, bottom, ["#8d8a9c", "#a9a6b6"]);
    pen.fillRect(left, top, wide, bottom - top);
    for (let x = Math.ceil((left + 10) / 52) * 52 - 10; x < right; x += 52) kit.line(pen, x, top, x, foot, 2, "#827e92");
    pen.fillStyle = "#74708a";
    pen.fillRect(left, foot - 8, wide, 8);
    pen.fillStyle = fade(pen, 0, foot, 0, bottom, ["#8a8699", "#6d697f"]);
    pen.fillRect(left, foot, wide, bottom - foot);
    kit.line(pen, left, foot, right, foot, 2.4, INK);
    if (top < -20) {                                                   // a lamp on the ceiling. It gives no light to speak of
      kit.line(pen, 172, top, 172, top + 12, 2.4, INK);
      kit.inked(pen, one => kit.roundBox(one, 136, top + 12, 72, 9, 3), "#c4c1d2", 2.6, INK);
    }
    kit.inked(pen, one => kit.roundBox(one, door.x - 10, door.top - 10, door.wide + 20, foot - door.top + 10, 4), "#5f5b74", 3, INK);
  }

  function drawOffice(brush, see, t, age) {
    const now = timeOn(age), open = 1 - soft((now - 3.1) / 0.5);
    see.still("office", paintOffice);
    const { x, top, foot, wide: doorWide, she, floor, size } = officeOf(see), gap = doorWide * open, low = foot + 34;      // low: how far its light goes
    brush.save();
    brush.beginPath();
    brush.rect(x, top, doorWide, foot - top);
    brush.clip();
    brush.fillStyle = "#ffe6a6";                                       // warm light in there
    brush.fillRect(x, top, doorWide, foot - top);
    brush.fillStyle = "#fff3cf";                                       // two windows and a desk
    brush.fillRect(x + 10, top + 14, 22, 34);
    brush.fillRect(x + 42, top + 14, 22, 34);
    brush.fillStyle = "#ffcf70";
    brush.fillRect(x, foot - 26, doorWide, 26);
    brush.fillStyle = "#e0a04c";
    brush.fillRect(x + 36, foot - 44, 40, 5);
    brush.fillRect(x + 42, foot - 44, 4, 24);
    brush.restore();
    if (open > 0.01) {                                                  // and it falls on the floor
      brush.fillStyle = "rgba(255, 226, 150, .55)";
      brush.beginPath();
      brush.moveTo(x + doorWide - gap, foot);
      brush.lineTo(x + doorWide, foot);
      brush.lineTo(x + doorWide - 10, low);
      brush.lineTo(x + doorWide - 10 - gap * 1.7, low);
      brush.fill();
    }
    for (let i = 0; i < 3; i++) {                                       // one by one they walk in
      const way = (now + 1.2 - i * 0.95) / 2.1, far = mix(see.upright ? 96 : 40, x + doorWide * 0.62, way);
      if (way < 0 || way > 1.12) continue;
      brush.save();
      brush.globalAlpha = between(0, (1.12 - way) * 9, 1);
      People.draw(brush, clerks[i], "jog", far, foot + 5 - soft((way - 0.8) * 5) * 6, now * 0.75 + i, { size: see.upright ? 0.96 : 0.84, ink: true });
      at(brush, far + 11, foot - 34, 0.7, () => shape(brush, "M-11 -12 L-3 -12 L0 -15 L11 -15 L11 13 L-11 13 Z", ["#7fc4c9", "#f3a26b", "#c9b4ea"][i], 3.4), 0.1);
      brush.restore();
    }
    shutDoor(brush, x, top, doorWide, foot, open);
    brush.fillStyle = "rgba(78, 76, 100, " + 0.34 * (1 - open) + ")";
    brush.fillRect(see.left, see.top, see.wide, see.tall);
    warmWindows(brush, x, top, t, soft((now - 3.6) / 0.6));
    grownWoman(brush, she, floor, size, { swing: Math.sin(t * 1.6) * 0.04, droop: soft((now - 3.6) / 0.8), light: open > 0.02 ? "rgba(255, 226, 150, " + open + ")" : "" });
  }
  const clerks = [0, 1, 2].map(i => People.make(5070 + i * 7, "street"));

  // Two sleepy windows and a slot. If a door could say no, it would look like this.
  function shutDoor(brush, x, top, wide, foot, open) {
    if (open > 0.99) return;
    const shut = wide * (1 - open);
    brush.save();
    brush.beginPath();
    brush.rect(x, top, wide, foot - top);
    brush.clip();
    brush.translate(x - wide + shut, top);
    const tall = foot - top;
    kit.inked(brush, one => one.rect(0, 0, wide, tall), "#7b7791", 3, INK);
    brush.fillStyle = "rgba(43, 27, 51, .16)";
    brush.fillRect(wide - 14, 0, 14, tall);
    for (const left of DOOR_WINDOWS) kit.inked(brush, one => kit.roundBox(one, left, 16, 23, 34, 3), "#5f5b74", 2.6, INK);
    kit.inked(brush, one => kit.roundBox(one, 20, 64, 34, 8, 3), "#4a4660", 2.6, INK);
    oval(brush, 65, 76, 3, 3, "#c4c1d2", 2);
    brush.restore();
  }

  // In there it is warm, and everybody is busy. This is painted last, over the gray.
  const DOOR_WINDOWS = [10, 41];
  function warmWindows(brush, x, top, t, bright) {
    if (bright <= 0) return;
    brush.save();
    brush.globalAlpha = bright;
    brush.translate(x, top);
    DOOR_WINDOWS.forEach((left, i) => {
      const who = left + 11.5 + Math.sin(t * 0.8 + i * 2) * 2.5;
      kit.toy(brush, one => one.rect(left + 1.4, 31, 20.2, 17.6), "#ffdf8a", 0.01, "#ffdf8a", () => {
        oval(brush, who, 42, 5, 5.6, "#a9713c", 0);
        oval(brush, who, 53, 9, 6.5, "#a9713c", 0);
      });
      kit.line(brush, left, 30, left + 23, 30, 2.6, INK);
    });
    brush.restore();
  }


  // ==========================================================
  //  9. THE BUS
  // ==========================================================

  function paintBus(pen, see) {
    const { left, right, top, bottom, wide } = see;
    pen.fillStyle = "#6f7489";
    pen.fillRect(left, top, wide, bottom + 4 - top);
    pen.fillStyle = "#5b6076";
    pen.fillRect(left, 108, wide, bottom);
    kit.line(pen, left, 108, right, 108, 3, INK);
    pen.fillStyle = "#858aa0";
    pen.fillRect(left, top - 4, wide, 16 - top);
    if (top < -12) for (let x = 9; x < right; x += 62) {                 // over the windows: old gray papers nobody reads
      kit.inked(pen, one => kit.roundBox(one, x, -26, 54, 28, 2), "#9a9eb0", 2.4, INK);
      kit.line(pen, x + 8, -17, x + 34, -17, 3, "#7f849b");
      kit.line(pen, x + 8, -8, x + 44, -8, 3, "#7f849b");
    }
    kit.line(pen, left, 12, right, 12, 2.4, INK);
    pen.globalCompositeOperation = "destination-out";                  // holes for the windows: the city goes by behind them
    for (const [x, long] of BUS_WINDOWS) { pen.beginPath(); kit.roundBox(pen, x, 24, long, 72, 12); pen.fill(); }
    pen.globalCompositeOperation = "source-over";
    for (const [x, long] of BUS_WINDOWS) {
      for (const [color, line] of [[INK, 9], ["#a3a8bb", 4]]) {
        pen.beginPath();
        kit.roundBox(pen, x, 24, long, 72, 12);
        pen.strokeStyle = color;
        pen.lineWidth = line;
        pen.stroke();
      }
    }
  }
  const BUS_WINDOWS = [[-40, 88], [66, 132], [300, 120]];

  function paintGrayCity(pen, wide, tall) {
    pen.fillStyle = fade(pen, 0, 0, 0, tall, ["#b4b8c6", "#9a9eb0"]);
    pen.fillRect(0, 0, wide, tall);
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * wide, w = 14 + kit.hash(i, 3) * 20, h = 22 + kit.hash(i, 4) * 48;
      pen.fillStyle = i % 2 ? "#8489a0" : "#767b93";
      pen.fillRect(x, tall - h, Math.min(w, wide - x), h);
    }
  }

  let grayCity = null;
  function drawBus(brush, see, t, age) {
    const now = timeOn(age), bright = soft((now - 0.3) / 1.2), bump = calmMotion ? 0 : Math.sin(t * 9) * 0.5 + Math.max(0, Math.sin(t * 1.7) - 0.9) * 10;
    grayCity = grayCity || kit.hiddenCanvas(600, 80, 2, pen => paintGrayCity(pen, 600, 80));
    for (let x = -100 - ((t * 46) % 600); x < see.right; x += 600) brush.drawImage(grayCity, x, 20, 600, 80);
    brush.strokeStyle = "rgba(255, 255, 255, .5)";
    brush.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {                                      // rain on the glass
      const x = see.left + kit.hash(i, 8) * see.wide, y = 22 + (kit.hash(i, 9) * 80 + t * (8 + i % 5 * 5)) % 78;
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x - 2.5, y + 5);
      brush.stroke();
    }
    brush.save();
    brush.translate(0, bump);
    see.still("bus", paintBus);
    kit.glow(brush, 256, 60, 130 * bright + 10, "255, 226, 130", 0.95 * bright);
    kit.glow(brush, 256, 60, 70 * bright + 10, "255, 246, 200", 0.8 * bright);
    flyer(brush, 256, 60, see.upright ? 1.1 : 1, t);
    for (const x of see.upright ? [198] : [34, 202, 338]) strap(brush, x, t);
    grownBust(brush, 146, 178, t, bright);
    for (const x of [-10, 100, 232, 346]) seat(brush, x);
    brush.restore();
  }

  // One bright paper, taped up a little crooked.
  function flyer(brush, x, y, size, t) {
    at(brush, x, y, size, () => {
      brush.fillStyle = "rgba(43, 27, 51, .3)";
      brush.fillRect(-26, -34, 58, 78);
      shape(brush, "M-29 -40 L29 -40 L29 40 L-29 40 Z", SUN, 3, () => {
        brush.fillStyle = "#fff0a8";
        brush.fillRect(-30, -18, 60, 60);
        oval(brush, 0, 8, 19, 19, "#ff8f5e", 0);
      });
      brush.fillStyle = INK;
      brush.font = "800 17px ui-rounded, system-ui, sans-serif";
      brush.textAlign = "center";
      brush.fillText("YOGA", 0, -23);
      kit.line(brush, -17, 31, 17, 31, 6, "#17706a");                    // a mat, and somebody on it
      brush.lineCap = "round";
      stroke(brush, "M0 29 L0 8 M0 20 L8 16 L1 13 M0 10 L-9 0 L-1 -9 M0 10 L9 0 L1 -9", INK, 4);
      oval(brush, 0, 0, 4.6, 4.6, INK, 0);
      for (const [tapeX, tapeY, turn] of [[-27, -38, -0.7], [27, -39, 0.7]]) at(brush, tapeX, tapeY, 1, () => { brush.fillStyle = "rgba(255, 250, 235, .85)"; brush.fillRect(-10, -4, 20, 8); }, turn);
    }, 0.1 + Math.sin(t * 2.1) * 0.012);
  }

  function strap(brush, x, t) {
    at(brush, x, 10, 1, () => {
      kit.inkedLine(brush, 0, 0, 0, 15, 3.4, "#4a4f66");
      brush.beginPath();
      kit.oval(brush, 0, 23, 7, 8);
      brush.strokeStyle = INK;
      brush.lineWidth = 6;
      brush.stroke();
      brush.strokeStyle = "#c9cdd9";
      brush.lineWidth = 2.6;
      brush.stroke();
    }, Math.sin(t * 2.4 + x) * 0.1);
  }

  function seat(brush, x) {
    kit.toy(brush, one => kit.roundBox(one, x, 122, 92, 70, 16), "#3f5d86", 3.4, INK, () => {
      brush.fillStyle = "rgba(20, 12, 34, .25)";
      brush.fillRect(x + 66, 110, 40, 90);
      stroke(brush, "M" + (x + 14) + " 132 L" + (x + 60) + " 132", "#6b8bb5", 4);
    });
  }

  // We sit right behind her.
  function grownBust(brush, x, y, t, bright) {
    grownWoman(brush, x, y + 24, 1.6, { folder: false, line: 2.2, swing: -0.04 + Math.sin(t * 2.4) * 0.03, light: "rgba(255, 224, 120, " + bright + ")" });
  }


  // ==========================================================
  //  10. THE HUG
  //  It looks like a page, but your thumb is in it. Three beats:
  //  she runs, the hug, and a finger that is bigger than her hand.
  // ==========================================================

  // Where everything is. It is asked in every picture, so a turned phone just works.
  function stage(room) {
    const { top, bottom, tall, wide, middle, upright } = room.box, big = upright ? Math.min(tall / 640, wide / 520) : tall / 490;      // everything grows with the picture
    return {
      middle, foot: top + tall * (upright ? 0.5 : 0.56), doorTop: top + tall * (upright ? 0.24 : 0.12), doorHalf: (upright ? 150 : 176) * big,
      from: bottom - tall * (upright ? 0.08 : 0.07), to: top + tall * (upright ? 0.72 : 0.86),
      girl: tall * (upright ? 0.0024 : 0.0033), hand: (upright ? 1.12 : 0.92) * big, handX: (upright ? 172 : 196) * big, handY: top + tall * (upright ? 0.3 : 0.24)
    };
  }

  // ---------- the airport ----------

  function paintAirport(pen, room) {
    const { left, right, top, bottom, wide, upright } = room.box, { middle, foot, doorTop, doorHalf } = stage(room), high = foot - doorTop;
    pen.fillStyle = fade(pen, 0, top, 0, foot, ["#2c2760", "#5a4a94", "#7c68ac"]);
    pen.fillRect(left, top, wide, foot - top);
    for (const side of [-1, 1]) airportWindow(pen, side, middle + side * (doorHalf + 44), side < 0 ? left + 44 : right - 44, doorTop + high * 0.12, high * 0.62);
    pen.fillStyle = fade(pen, 0, foot, 0, bottom, ["#8271b4", "#40377a"]);
    pen.fillRect(left, foot, wide, bottom - foot);
    for (let i = -9; i < 10; i++) kit.line(pen, middle + i * 60, foot, middle + i * 260, bottom, 3, "rgba(255, 255, 255, .1)");      // floor tiles
    for (let i = 0; i < 6; i++) { const y = foot + (bottom - foot) * Math.pow(i / 6, 1.7); kit.line(pen, left, y, right, y, 3, "rgba(255, 255, 255, .1)"); }
    pen.fillStyle = "#3f3576";
    pen.fillRect(left, foot - 16, wide, 16);
    kit.line(pen, left, foot, right, foot, 7, INK);
    shine(pen, middle, mix(doorTop, foot, 0.55), doorHalf * 2.7, "255, 226, 140", 0.75);
    if (upright) airportSign(pen, middle, doorTop - 52);

    // the door: two sheets of glass stand open, and behind them it is bright
    kit.inked(pen, one => kit.roundBox(one, middle - doorHalf - 18, doorTop - 18, doorHalf * 2 + 36, high + 18, 18), SWEATER, 7, INK);
    kit.line(pen, middle - doorHalf - 6, doorTop - 9, middle + doorHalf + 6, doorTop - 9, 5, SWEATER_LIGHT);
    kit.toy(pen, one => one.rect(middle - doorHalf, doorTop, doorHalf * 2, high), "#fff3c4", 7, INK, () => {
      shine(pen, middle, foot - high * 0.3, doorHalf * 1.6, "255, 255, 246", 1);
      pen.fillStyle = "rgba(255, 206, 120, .5)";
      for (let i = 0; i < 9; i++) {                                      // a city made of light
        const w = 22 + kit.hash(i, 61) * 20, h = high * (0.16 + kit.hash(i, 62) * 0.34 * (1 - Math.abs(i - 4) / 7));
        pen.fillRect(middle - doorHalf + i * doorHalf * 0.23, foot - h, w, h);
      }
      for (const side of [-1, 1]) {
        const x = middle + side * doorHalf * 0.86;
        pen.fillStyle = "rgba(143, 208, 220, .55)";
        pen.fillRect(x - doorHalf * 0.15, doorTop, doorHalf * 0.3, high);
        kit.line(pen, x - side * doorHalf * 0.15, doorTop, x - side * doorHalf * 0.15, foot, 6, INK);
        kit.line(pen, x - 8, doorTop + high * 0.2, x + 8, doorTop + high * 0.1, 5, "rgba(255, 255, 255, .8)");
      }
    });
    for (const [spread, strong] of [[1.95, 0.55], [1.15, 0.55]]) {       // its light on the floor
      pen.fillStyle = fade(pen, 0, foot, 0, bottom, ["rgba(255, 240, 180, " + strong + ")", "rgba(255, 220, 140, .12)"]);
      pen.beginPath();
      pen.moveTo(middle - doorHalf * 0.72 * Math.min(1, spread), foot + 3);
      pen.lineTo(middle + doorHalf * 0.72 * Math.min(1, spread), foot + 3);
      pen.lineTo(middle + doorHalf * spread, bottom);
      pen.lineTo(middle - doorHalf * spread, bottom);
      pen.fill();
    }
  }

  // Outside it is evening. On one side a plane is resting, on the other side a tower blinks.
  function airportWindow(pen, side, x1, x2, y, tall) {
    const from = Math.min(x1, x2), wide = Math.abs(x2 - x1);
    if (wide < 50) return;
    kit.toy(pen, one => kit.roundBox(one, from, y, wide, tall, 12), "#3a2f7c", 7, INK, () => {
      pen.fillStyle = fade(pen, 0, y, 0, y + tall, ["#2c2566", "#6b4694", "#e08a86"]);
      pen.fillRect(from, y, wide, tall);
      for (let i = 0; i < 18; i++) oval(pen, from + kit.hash(i, 71 + side) * wide, y + kit.hash(i, 73 + side) * tall * 0.45, 1.8, 1.8, "#d8cdf5", 0);
      if (side < 0) airplane(pen, from + Math.max(wide * 0.5, 130 - wide * 0.2), y + tall * 0.72, Math.min(1.1, tall / 190), 0);
      else {
        const x = from + wide * 0.5, foot = y + tall;
        shape(pen, "M" + (x - 9) + " " + foot + " L" + (x - 6) + " " + (foot - tall * 0.45) + " L" + (x + 6) + " " + (foot - tall * 0.45) + " L" + (x + 9) + " " + foot + " Z", "#8c80c4", 4);
        shape(pen, "M" + (x - 20) + " " + (foot - tall * 0.45) + " L" + (x - 26) + " " + (foot - tall * 0.6) + " L" + (x + 26) + " " + (foot - tall * 0.6) + " L" + (x + 20) + " " + (foot - tall * 0.45) + " Z", GOLD, 4);
        shine(pen, x, foot - tall * 0.52, 60, "255, 226, 140", 0.7);
      }
      pen.fillStyle = "#332a68";
      pen.fillRect(from, y + tall - 12, wide, 12);
    });
    kit.line(pen, from + 10, y + 10, from + 10, y + tall * 0.4, 4, "rgba(255, 255, 255, .25)");
  }

  function airportSign(pen, x, y) {
    kit.inked(pen, one => kit.roundBox(one, x - 40, y - 22, 80, 40, 10), SUN, 6, INK);
    at(pen, x + 2, y - 3, 1.1, () => { pen.fillStyle = INK; pen.fill(path("M-20 3 L-14 0 L-4 0 L-12 -14 L-7 -14 L6 0 L16 0 C22 1 22 6 16 6 L6 6 L-7 18 L-12 18 L-4 6 L-14 6 L-20 9 Z")); });
  }

  // ---------- she runs ----------

  function drawRun(brush, room, t) {
    room.painted(brush, "airport", pen => paintAirport(pen, room));
    const my = room.my, here = stage(room), { top } = room.box, leap = room.beatNow === 1 ? soft(room.beatTime / 0.3) : 0;
    const way = my.run, floor = mix(here.from, here.to, way), size = here.girl * mix(1, 0.86, way), there = way >= 1 && !leap ? 1 : 0;
    const bob = Math.abs(Math.sin(my.steps)) * 9 * my.speed + there * Math.abs(Math.sin(t * 7)) * 9 + leap * 70 * size / 2.2;
    dust(brush, room, t);
    const arms = () => { for (const side of [-1, 1]) bigArm(brush, here, side, leap, top, t); };
    if (!leap) arms();                                                   // she is in front of his hands, until they close around her
    brush.fillStyle = "rgba(52, 34, 84, .3)";                            // the light is in front of her, so her shadow falls behind her
    brush.beginPath();
    kit.oval(brush, here.middle, floor + 13 * size, 36 * size * (1 - leap * 0.4), 14 * size * (1 - leap * 0.4));
    brush.fill();
    const up = there || leap ? 1 : soft(way * 3), swing = Math.sin(my.steps) * my.speed;
    const hands = side => [side * mix(27, 24, up), mix(-36, -99, up) + Math.sin(my.steps + side) * 6 * my.speed];
    tinted(brush, here.middle - 62 * size, floor - bob - 122 * size, 124 * size, 150 * size, "rgba(66, 40, 120, " + mix(0.3, 0.1, way) + ")", pen =>
      smallGirl(pen, here.middle, floor - bob, size, { coat: true, left: hands(-1), right: hands(1), run: way > 0 ? my.steps : null, train: way < 0.02, line: 2.8,
        light: "#fff3c4", around: true, sway: swing * 0.8 + Math.sin(t * 2) * 0.15, swing: swing * 3 }));
    if (leap) arms();
  }

  // Somebody big, on his knees, with both arms open. No face: she can see it, and that is enough.
  function bigArm(brush, here, side, close, top, t) {
    const { hand } = here, calling = Math.sin(t * 2.6) * 0.06, x = here.middle + side * (here.handX - close * 72 * hand), y = here.handY + close * 70 * hand, turn = side * (0.34 + calling + close * 0.12);
    sleeve(brush, here.middle + side * (here.handX + 190 * hand), top - 170, x + side * 118 * hand, y - 160 * hand, x + side * 13 * hand, y - 24 * hand, 92 * hand, 7);
    bigHand(brush, x, y, hand, turn, -side, OPEN, true);
    cuff(brush, x + side * 11 * hand, y - 26 * hand, 92 * hand, turn, 7);
  }

  // Small bits of light over the floor.
  function dust(brush, room, t) {
    const { middle, foot } = stage(room), { bottom } = room.box;
    for (let i = 0; i < 12; i++) {
      const part = (t * 0.06 + kit.hash(i, 81)) % 1, far = 1 - part;
      kit.glow(brush, middle + (kit.hash(i, 82) - 0.5) * (260 + far * 260) + Math.sin(t + i * 2) * 10, mix(foot, bottom, far) - 60 * kit.hash(i, 83), 11, "255, 250, 220", Math.sin(part * Math.PI) * 0.8);
    }
  }

  // The thumb that shows how.
  function drawHow(brush, room, t) {
    const my = room.my, { right, bottom } = room.box, big = Math.max(1 / view.scale, 1.25), there = my.run >= 1;
    if (room.beatNow > 0 || (there && !room.finger) || (!there && my.run > 0.06 && my.speed > 0.5)) return;
    const pressed = !there && t % 1.8 < 1.2, x = right - 82 * big, y = bottom - 90 * big, words = there ? "Let go" : "Hold";
    if (pressed && !room.byKeys) {
      brush.beginPath();
      kit.circle(brush, x + 3 * big, y - 14 * big, (20 + (t % 1.8) * 13) * big);
      brush.strokeStyle = "rgba(255, 210, 63, " + (1 - (t % 1.8) / 1.3) + ")";
      brush.lineWidth = 6 * big;
      brush.stroke();
    }
    if (room.byKeys) at(brush, x, y + 14 * big, big, () => drawKeys(brush, ["jump"], pressed ? ["jump"] : [], 0, 0));        // no finger here? Then you see the key
    else at(brush, x, y + (pressed ? 0 : -15 * big), big, () => {
      shape(brush, "M-14 36 L-14 -4 C-14 -26 14 -26 14 -4 L14 36 Z", CREAM, 4.5, () => { brush.fillStyle = "rgba(43, 27, 51, .14)"; brush.fillRect(5, -30, 12, 70); });
      shape(brush, "M-7.5 -4 C-7.5 -19 7.5 -19 7.5 -4 Q0 1 -7.5 -4 Z", "#ffd9c2", 2.4);
    }, -0.14);
    brush.save();
    brush.font = "800 " + 21 * big + "px ui-rounded, system-ui, sans-serif";
    brush.textAlign = "center";
    brush.lineJoin = "round";
    brush.lineWidth = 7 * big;
    brush.strokeStyle = INK;
    brush.fillStyle = CREAM;
    brush.strokeText(words, x, y + 60 * big);
    brush.fillText(words, x, y + 60 * big);
    brush.restore();
  }

  // ---------- the hug ----------

  function paintWarm(pen, room) {
    const { left, top, wide, tall, middle } = room.box;
    pen.fillStyle = "#ffcf7d";
    pen.fillRect(left, top, wide, tall);
    shine(pen, middle, top + tall * 0.36, Math.max(wide, tall) * 0.62, "255, 250, 225", 1);
  }

  // His sweater. Somebody knitted it: every stitch is a small V.
  const SWEATER_EDGE = "M-66 -200 C-66 -110 -58 -46 -57 -4 Q0 12 57 -4 C58 -46 66 -110 66 -200";
  function paintSweater(pen) {
    pen.translate(110, 190);
    shape(pen, SWEATER_EDGE + " Z", SWEATER, 0, () => {
      for (let y = -190; y < 12; y += 8) for (let x = -72; x < 74; x += 9) stroke(pen, "M" + x + " " + y + " l4.5 5 l4.5 -5", "rgba(25, 80, 92, .34)", 1.5);
      pen.fillStyle = "rgba(24, 74, 86, .45)";
      pen.fill(path("M32 -210 L90 -210 L90 20 L40 20 C50 -60 44 -130 32 -210 Z"));
      stroke(pen, "M-61 -200 C-61 -110 -53 -46 -52 -6", SWEATER_LIGHT, 4);
    });
  }

  let sweater = null;
  function drawHug(brush, room, t, now) {
    room.painted(brush, "warm", pen => paintWarm(pen, room));
    const { top, tall, middle, upright, wide } = room.box, size = upright ? Math.min(tall * 0.0058, wide * 0.0088) : tall * 0.0076, feet = top + tall * (upright ? 0.77 : 0.9);
    const squeeze = 1 + 0.06 * Math.exp(-now * 3) * Math.cos(now * 14), rock = calmMotion ? 0 : Math.sin(now * 1.7) * 0.022, line = 7 / size;
    sweater = sweater || kit.hiddenCanvas(220, 210, 4, paintSweater);
    at(brush, middle, feet, [size * squeeze, size / squeeze], () => {
      brush.drawImage(sweater, -110, -190, 220, 210);
      stroke(brush, SWEATER_EDGE, INK, line);
      mirrored(brush, () => shape(brush, "M0 0 C-26 -22 -74 -20 -96 8 C-108 28 -96 50 -72 50 C-44 50 -14 34 0 18 Z", JEANS, line, () => {      // he is down on his knees
        stroke(brush, "M-86 14 C-76 -2 -54 -10 -36 -6", "#6d80c0", 4.4);
        stroke(brush, "M-92 34 C-84 42 -70 44 -56 40 M-88 26 C-80 34 -70 36 -60 33", "#2f3c70", 1.8);
      }));
      smallGirl(brush, 0, 16, 1.06, { left: [-47, -72], right: [47, -72], coat: true, hug: true, tilt: 0.12 + rock, line: line * 0.94, train: false, feet: true, light: "#ffe9b0", sway: rock * 16, swing: Math.sin(now * 3) * 0.7 });
      hugArm(brush, 1, -44, line, now);
      hugArm(brush, -1, -20, line, now);
    }, rock);
    for (let i = 0; i < 14; i++) {                                       // small lights fly up
      const part = (now * 0.3 + kit.hash(i, 3)) % 1, x = middle + (kit.hash(i, 4) - 0.5) * wide * 0.95;
      kit.glow(brush, x + Math.sin(t + i) * 12, top + tall * (1 - part), 20, "255, 255, 235", Math.sin(part * Math.PI));
    }
  }

  // One arm comes around from the side, and a big warm hand lies on her back.
  function hugArm(pen, side, y, line, now) {
    const pat = side > 0 && !calmMotion ? Math.max(0, Math.sin(now * 5)) * 1.6 : 0;           // pat, pat
    pen.save();
    pen.scale(side, 1);
    limb(pen, [72, -205, 100, y + 14, 54, y + 2], 27, SWEATER, line);
    stroke(pen, "M" + (side > 0 ? 80 : 64) + " -200 C" + (side > 0 ? 86 : 78) + " " + (y - 30) + " 70 " + (y - 2) + " 38 " + (y - 6), side > 0 ? "rgba(24, 74, 86, .5)" : SWEATER_LIGHT, 4);
    bigHand(pen, 33 + pat * 0.3, y - pat, 0.27, Math.PI / 2 + 0.06, 1, AROUND, false, line);
    cuff(pen, 36, y, 29, Math.PI / 2 + 0.06, line);
    pen.restore();
  }

  // ---------- one big finger ----------

  function paintEvening(pen, room) {
    const { left, top, bottom, wide, tall } = room.box, foot = bottom - tall * 0.17;
    pen.fillStyle = fade(pen, 0, top, 0, foot, ["#17143f", "#3a2f7c", "#7d4f98", "#e08a86", "#ffc680"]);
    pen.fillRect(left, top, wide, foot - top);
    pen.save();
    pen.translate(left, top);
    paintStars(pen, { left: 0, top: 0, wide, tall }, 0.55, Math.round(wide * tall / 7000), 31);
    pen.restore();
    for (let i = 0; i < wide / 24; i++) {                                // the city, far away, with its first lights on
      const w = 22 + kit.hash(i, 91) * 20, h = tall * (0.03 + kit.hash(i, 92) * 0.075), x = left + i * 26;
      pen.fillStyle = i % 2 ? "#5d3f7e" : "#6f4a88";
      pen.fillRect(x, foot - h, w, h);
      for (let n = 0; n < 5; n++) if (kit.hash(i * 5 + n, 93) > 0.45) { pen.fillStyle = "#ffe08a"; pen.fillRect(x + 4 + (n % 2) * 10, foot - h + 7 + n * 9, 4, 5); }
    }
    pen.fillStyle = fade(pen, 0, foot, 0, bottom, ["#5b4d98", "#372e6c"]);
    pen.fillRect(left, foot, wide, bottom - foot);
    pen.fillStyle = "rgba(255, 190, 130, .22)";
    pen.fillRect(left, foot, wide, 20);
  }

  // A very tall window. Its frame is in front of the plane.
  function windowFrame(pen, room) {
    const { left, right, top, bottom, wide, tall, middle } = room.box, foot = bottom - tall * 0.17, half = Math.min(wide * 0.42, 420);
    for (const [color, thick] of [[INK, 24], ["#7c68ac", 11]]) {
      for (const x of [middle - half, middle + half]) kit.line(pen, x, top, x, foot, thick, color);
      kit.line(pen, left, foot, right, foot, thick - 2, color);
    }
  }

  function airplane(pen, x, y, size, turn) {
    at(pen, x, y, size, () => {
      shape(pen, "M-86 -10 L-112 -58 L-88 -58 L-54 -14 Z", "#ff6b57", 5, () => { pen.fillStyle = "rgba(43, 27, 51, .18)"; pen.fill(path("M-74 -8 L-98 -60 L-80 -60 L-50 -12 Z")); });
      shape(pen, "M-104 -4 C-100 -22 -40 -30 40 -28 C86 -26 112 -10 112 2 C112 16 80 26 30 26 C-40 26 -98 16 -104 -4 Z", CREAM, 5, () => {
        pen.fillStyle = SWEATER;
        pen.fill(path("M-110 6 C-40 14 60 14 116 4 L116 40 L-110 40 Z"));
        stroke(pen, "M-70 -20 C-30 -26 20 -25 60 -21", "#ffffff", 4);
        for (let i = 0; i < 6; i++) oval(pen, -48 + i * 20, -7, 5.5, 6.5, SUN, 2.8);
        shape(pen, "M82 -20 C96 -16 104 -8 106 -4 L84 -4 Z", "#8fd0dc", 2.8);
      });
      shape(pen, "M-6 8 L38 8 C20 30 -18 52 -44 56 C-40 40 -22 20 -6 8 Z", "#f3e3c8", 5, () => { pen.fillStyle = "rgba(43, 27, 51, .14)"; pen.fill(path("M20 8 L40 8 C20 34 -20 54 -46 58 L-40 48 C-10 40 10 24 20 8 Z")); });
      shape(pen, "M-92 -4 L-70 -4 C-80 8 -98 14 -110 14 Z", "#ff6b57", 4);
    }, turn);
  }

  function drawLookUp(brush, room, t, now) {
    room.painted(brush, "evening", pen => paintEvening(pen, room));
    const { left, right, top, bottom, tall, middle, upright } = room.box, size = tall * (upright ? 0.0032 : 0.0044);
    const floor = bottom - tall * (upright ? 0.08 : 0.09), girlX = middle - (upright ? 40 : 120);
    const way = calmMotion ? 0.55 : soft(now / 8), planeX = girlX + mix(-40, upright ? 100 : 74, way) * size, planeY = floor - mix(upright ? 172 : 150, upright ? 232 : 184, way) * size, big = size * (upright ? 0.46 : 0.4);
    for (let i = 27; i > 0; i--) {                                       // the magic it leaves behind
      const back = i * 17, x = planeX - 105 * big - back, y = planeY + 14 + back * 0.2 + Math.sin(t * 2 + i) * 7, star = (i % 3 ? 7 : 13) * (1 - i / 34);
      if (x < left) continue;
      if (i % 3 === 0) kit.glow(brush, x, y, 26, "255, 226, 140", 0.8 - i / 40);
      brush.fillStyle = i % 2 ? SUN : CREAM;
      brush.beginPath();
      kit.star(brush, x, y, 4, star, star * 0.28, Math.sin(t * 2 + i) * 0.4);
      brush.fill();
    }
    kit.glow(brush, planeX, planeY, 210, "255, 226, 150", 0.6);
    airplane(brush, planeX, planeY, big, -0.14);
    windowFrame(brush, room);
    girlLooksUp(brush, girlX, floor, size, t);
  }

  // Now we see her face for the first time, and it looks up, up, up. The hair and the red ribbon are the ones of the hug.
  // 0, 0 is her neck. Her head leans back, but her hair hangs down.
  function faceUp(pen, line, t) {
    const nod = calmMotion ? 0 : Math.sin(t * 1.1) * 0.03, wind = calmMotion ? 0 : Math.sin(t * 2) * 0.05, closed = t % 3.7 < 0.12;
    at(pen, -13, -30, 1, () => {                                        // the ponytail
      shape(pen, "M2 -5 C-17 -6 -21 15 -17 28 C-15 38 -11 44 -4 50 C-4 42 3 37 6 27 C11 14 10 2 6 -3 Z", HAIR, line, () => {
        stroke(pen, "M-7 1 C-14 12 -12 26 -7 37", HAIR_LIGHT, 3);
        stroke(pen, "M1 4 C-3 16 0 28 0 40", "rgba(43, 27, 51, .3)", 2);
      });
    }, 0.1 + wind);
    at(pen, 0, -19, 1, () => {
      oval(pen, 0, 0, 20, 18.8, SKIN, line, () => {
        pen.fillStyle = "rgba(214, 120, 84, .3)";
        pen.fill(path("M-24 8 C-6 22 12 20 22 6 L22 24 L-24 24 Z"));     // a soft shadow under her chin
        oval(pen, 1.5, 6.5, 4.6, 3.2, "rgba(240, 98, 98, .5)", 0);
      });
      shape(pen, "M12.5 -15.4 C2 -23 -22 -20 -20.4 1 C-19.6 9 -15 15 -9 17 C-5 12 -6 6 -5.4 1 C-4 -8 6 -9 12.5 -15.4 Z", HAIR, line, () => {      // her hair, from her forehead to her neck
        stroke(pen, "M7 -15.4 C-3 -16 -13 -10 -14.6 2", HAIR_LIGHT, 3);
        stroke(pen, "M-6 -4 C-10 2 -11 8 -10.6 14", "rgba(43, 27, 51, .3)", 2);
      });
      oval(pen, -5.4, 4.4, 3.4, 4, SKIN, line * 0.9);                    // an ear
      for (const [x, y, size] of [[5.4, -3.6, 1], [15, -5.4, 0.84]]) at(pen, x, y, size, () => {
        if (closed) return stroke(pen, "M-3.6 0 Q0 2.6 3.6 -.4", INK, 1.8);
        oval(pen, 0, 0, 4, 5.4, "#fffdf6", line * 0.62, () => {
          oval(pen, 1.2, -2, 3.1, 3.7, "#4a2b1c", 0);
          oval(pen, 2, -3.4, 1.2, 1.3, "#ffffff", 0);
          oval(pen, 0.2, -0.6, 0.7, 0.7, "#ffffff", 0);
        });
        stroke(pen, "M-4.4 -2.4 C-3.6 -6.4 2.6 -7.4 4.6 -3.2 M-4.2 -3 L-6 -4.4", INK, 1.5);
      });
      stroke(pen, "M1.4 -11 Q5 -13.8 8.8 -12 M13.4 -13 Q16 -14 18 -12", "#6b4024", 1.5);
      stroke(pen, "M12.4 1.6 Q14.8 1.4 14 -1", "#b8694a", 1.5);          // her nose
      shape(pen, "M7.6 6.2 C10.4 7.4 14.4 6.6 16.6 4.4 C17 9.4 13.6 12.6 10.6 11.8 C8.4 11.2 7.4 8.8 7.6 6.2 Z", "#8e2f3a", line * 0.62, () => oval(pen, 12.4, 11.4, 3.4, 2.4, "#ff8f8f", 0));
    }, -0.42 + nod);
    at(pen, -13, -31, 1, () => bow(pen, 0, 0, 0.62, RIBBON, line * 0.9), -0.46 + nod);
  }

  // She only has eyes for the plane.
  function girlLooksUp(pen, x, y, size, t) {
    pen.fillStyle = "rgba(30, 20, 70, .35)";
    pen.beginPath();
    kit.oval(pen, x, y + 9 * size, 54 * size, 7 * size);
    pen.fill();
    at(pen, x, y, size, () => {
      const line = 6.5 / size, hold = [-37, -70];
      pen.save();
      pen.scale(-1, 1);                                                  // his hand is on the side where she looks
      sleeve(pen, -290, -240, -150, -150, -52, -100, 20, line);           // a big arm comes down to her
      bigHand(pen, -51, -99, 0.19, -0.42, 1, POINT, false, line);
      cuff(pen, -53, -103, 22, -0.62, line);
      for (const side of [-1, 1]) {
        limb(pen, [side * 9, -12, side * 9, 6], 7, TIGHTS, line);
        oval(pen, side * 9.5, 9, 7, 4.6, "#ff6b57", line);
      }
      oval(pen, 26, -33, 4.8, 4.8, SKIN, line);
      limb(pen, [11, -60, 25, -52, 26, -39], 10, COAT, line);
      winterCoat(pen, line, { front: true, light: "rgba(255, 226, 150, .55)" });
      limb(pen, [-11, -60, -30, -54, -35, -65], 10, COAT, line);         // up, up, to one big finger
      pen.restore();
      at(pen, 0, -64, 1.1, () => faceUp(pen, line, t));
      pen.scale(-1, 1);
      oval(pen, hold[0], hold[1], 5.6, 5.2, SKIN, line);
      stroke(pen, "M" + (hold[0] - 3) + " " + (hold[1] - 0.8) + " l5.6 -1 M" + (hold[0] - 2.6) + " " + (hold[1] + 1.8) + " l5.4 -.8", "#c07c58", 1.2);
    });
  }

  addHand("openingHug", {
    quietIsRight: true,                                                  // nothing you do here is wrong
    step(room, beat, dt) {
      const my = room.my, down = Boolean(room.finger);
      my.idle = down || room.beatTime < Rooms.readingAll() ? 0 : my.idle + dt;      // first you read. Then she waits for you
      if (my.idle > SHE_KNOWS_THE_WAY) my.alone = true;
      const goes = my.run < 1 && (down || my.alone || my.run > NO_WAY_BACK);
      my.speed += ((goes ? 1 : 0) - my.speed) * Math.min(1, dt * 8);
      my.run = Math.min(1, my.run + my.speed * dt / RUN_LONG);
      my.steps += my.speed * dt * 13;
      if (my.run < 1) return;
      my.there += dt;
      if (!down || my.there > HOLD_ON) room.done();
    },
    play() { return [["hold", RUN_LONG + 1]]; }
  });

  addRoom("openingHug", {
    chapter: "opening", name: "Somebody Is Waiting", music: "title", place: "airport", paper: true, smallName: true,
    start: () => ({ run: 0, speed: 0, steps: 0, idle: 0, there: 0, alone: false }),
    beats: [
      { hand: "openingHug", say: HER.airplane, done(room) { room.my.run = 1; Sound.play("hug"); } },
      { hand: "watch", seconds: HUG_LONG, slow: true },
      { ...pageBeat(HER.magic), start() { Sound.play("airplane"); }, done() { Sound.place(null); } }
    ],
    draw(brush, room, t) {
      const { beatNow, beatTime } = room, { left, top, wide, tall } = room.box;
      if (beatNow === 2) drawLookUp(brush, room, t, beatTime);
      else if (beatNow === 1 && beatTime > 0.3) drawHug(brush, room, t, beatTime - 0.3);
      else drawRun(brush, room, t);
      const white = beatNow === 1 ? 1 - Math.abs(beatTime - 0.3) / (beatTime < 0.3 ? 0.18 : 0.6) : beatNow === 2 ? 1 - beatTime / 0.8 : 0;
      if (white > 0) {                                                   // warm light in between, so nothing jumps
        brush.fillStyle = "rgba(255, 244, 210, " + Math.min(1, white) + ")";
        brush.fillRect(left, top, wide, tall);
      }
      drawHow(brush, room, t);
    }
  });


  // ==========================================================
  //  11. TURNING THE PAGES
  //  A tap anywhere, Space or "Next" turns the page. A page waits for you, as long as you like.
  //  "Skip" goes to the next thing your hands do: the hug, or the gray room.
  // ==========================================================

  addHand("openingPage", {
    quietIsRight: true,                                                  // read as long as you like
    tap(room, beat, x, y) { const spot = room.spotAt(x, y); this.turn(room, spot && spot.id); },
    up(room) { this.turn(room); },                                       // a slide turns the page, too
    key(room, beat, name) {
      const all = room.spots();
      if (name === "left") room.glow = all.length - 1;                   // Skip is on the left, Next is on the right
      if (name === "right") room.glow = 0;
      if (name === "jump") this.turn(room, all[room.glow].id);
    },
    turn(room, what) {
      if (room.beatTime < 0.35) return;                                  // two fast taps are one tap
      Sound.play(what === "skip" ? "select" : "paper");
      if (what !== "skip") return room.done();
      const { skipTo } = room.my;
      room.my.skip = true;                                               // every page that is left in this room says "done" at once
      if (Story.isOn() && skipTo.mark) Story.goTo(skipTo.mark);
      room.done();
      if (skipTo.lamp) skipToLevel(skipTo.lamp);
    },
    hint(brush, room) {                                                  // the yellow button. Quiet for a while? Then the thumb, or the key, shows how
      const next = room.spots()[0], now = room.time % 2.4, down = now > 0.7 && now < 1.1, big = bigButton(next.name);
      big.tall = Math.max(big.tall, next.tall + 6 / view.scale);         // on a very small phone rooms.js needs two lines for "Be Margarita"
      yellowButton(brush, next, big, !room.byKeys || room.glow === 0);
      if (room.quiet < SHOW_ME) return;
      if (room.byKeys) drawKeys(brush, ["jump"], down ? ["jump"] : [], next.x, next.y - big.tall / 2 - 40);
      else drawThumb(brush, now => ({ x: 0, y: 0, down: now > 0.7 && now < 1.1 }), now, next.x + big.wide * 0.3, next.y + big.tall * 0.42, Math.max(1.3, 1 / view.scale));      // it never covers the word
    },
    play() { return [["wait", 0.5], ["tap"]]; }
  });

  // The next lamp opens, but without its pages. (It was going to open with them already. story.js only starts the newest call.)
  // You play this lamp again? Then the Story is over here, and nothing happens.
  function skipToLevel(lamp) {
    const step = CHAPTERS[lamp] ? CHAPTERS[lamp].steps.findIndex(([kind]) => kind === "level") : -1;
    if (Story.isOn() && step > 0) Story.openLamp(lamp, { step });
  }

  // One page: what it says, and its buttons.
  function pageBeat(say, button = "Next", skip = false) {
    return { hand: "openingPage", say, most: Infinity,                   // no page is ever too long
             showAfter: -1, spots: room => pageButtons(room, button, skip) };      // -1: hint() paints from the start
  }

  // The buttons hang on the lower edge of the picture: Next on the right, Skip far away on the left.
  // On a flat phone they are in the picture. Somebody stands in the lower corner there? Then Skip goes up: skip: "up".
  function pageButtons(room, words, skip) {
    const { left, right, top, bottom, upright } = room.box, pixel = 1 / view.scale, flat = !upright && view.h * view.scale < 560, { wide, tall } = bigButton(words), edge = 12 * pixel;
    const y = bottom - (flat ? edge + tall / 2 : 0), next = { id: "next", name: words, x: right - edge - wide / 2, y };
    return skip ? [next, { id: "skip", name: "Skip", x: left, y: flat && skip === "up" ? top + 34 * pixel : y }] : [next];      // rooms.js keeps it inside the picture
  }

  // Next is bigger than the other buttons in a room, and yellow. So it looks like Next on every other page.
  function bigButton(words) { const letters = Math.max(21 / view.scale, 27); return { letters, wide: letters * (words.length * 0.6 + 1.7), tall: letters * 2.4 }; }
  function yellowButton(pen, { x, y, name }, { letters, wide, tall }, picked) {
    const pixel = 1 / view.scale, box = down => { pen.beginPath(); kit.roundBox(pen, x - wide / 2, y - tall / 2 + down, wide, tall, 12 * pixel); };
    box(5 * pixel);
    pen.fillStyle = INK;
    pen.fill();
    box(0);
    pen.fillStyle = picked ? SUN : CREAM;
    pen.fill();
    pen.lineWidth = 3.5 * pixel;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.font = "bold " + letters + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = INK;
    pen.fillText(name, x, y);
  }

  // A room full of pages. Each page: what it says, how it is painted, and what you see of it on a tall and on a flat screen.
  // skipTo: where its Skip button goes, a mark of this chapter or the next lamp.
  function addPages(id, year, pages, skipTo = {}) {
    addRoom(id, {
      chapter: "opening", name: "Somebody Is Waiting", music: "title", paper: true, year, smallName: id !== "openingHola",      // the first room is the title page
      start: () => ({ skip: false, skipTo }),
      beats: pages.map(({ say, button, skip }) => ({ ...pageBeat(say, button, skip), start(room) { if (room.my.skip) room.done(); } })),
      draw(brush, room, t) {
        const { left, top, wide, tall } = room.box, dark = 1 - room.beatTime * 2.5;
        paintPage(brush, room, pages[room.beatNow], t);
        if (dark <= 0) return;                                           // a soft page turn
        brush.fillStyle = "rgba(43, 27, 51, " + dark + ")";
        brush.fillRect(left, top, wide, tall);
      }
    });
  }

  addPages("openingHola", "", [
    { say: "¡Hola! I'm Xochi, a little light.", draw: drawHola, skip: true, tall: { x: 0, foot: 58, wide: 210, tall: 200 }, flat: { x: 0, foot: 38, wide: 230, tall: 178 } },
    { say: "This story is true. I'm made up, and so are a few friends you'll meet.", draw: drawShrug, tall: { x: 0, foot: 20, wide: 226, tall: 262 }, flat: { x: 0, foot: 46, wide: 350, tall: 172 } }
  ], { mark: "hug" });
  const MOON_PAGE = { say: HER.princess, draw: drawMoonNight, tall: { x: 0, foot: 172, wide: 186, tall: 196 }, flat: { x: 0, foot: 163, wide: 230, tall: 162 } };
  addPages("openingMoon", "1993", [MOON_PAGE]);
  addPages("openingMargarita", "", [
    { say: HER.herName, draw: drawStoop, skip: "up", tall: { x: 118, foot: 168, wide: 186, tall: 200 }, flat: { x: 150, foot: 162, wide: 250, tall: 162 } },
    { say: HER.officeDoor, draw: drawOffice, skip: "up", tall: { x: 215, foot: 178, wide: 192, tall: 200 }, flat: { x: 204, foot: 162, wide: 250, tall: 162 } },
    { say: HER.flyer, draw: drawBus, button: "Be Margarita", tall: { x: 203, foot: 184, wide: 192, tall: 200 }, flat: { x: 200, foot: 162, wide: 240, tall: 162 } }
  ], { lamp: "chain" });


  // ==========================================================
  //  12. THE NIGHT BEHIND THE PAGES, AND THE CHAPTER
  // ==========================================================

  Art.addTheme("openingNight", {
    ink: INK, sky: NIGHT[0], skyStops: ["#15123a", "#2c2769", "#54408c", "#7c5a98"], sun: "#fff0c6", sunX: 0.7, sunY: 40, sunSize: 0, haze: "rgba(40, 30, 90, .12)", marks: "none",
    cap: "#4b3c86", capLight: "#b7a0e6", capDark: "#3a2d70", trim: "#3a2d70", groundTop: "#2f2462", groundMid: "#281e55", groundDeep: "#211848", buried: "#3a2d70", plant: "#8c76c4", flower: "#fff0c6"
  }, () => {
    const nothing = kit.makeStrip(0, 2, 0, null, () => {}), AGAIN = 1600;                                         // the hills begin again after so many steps
    const hills = kit.makeStrip(250, 290, 0.15, "#281e55", pen => {
      for (const [y, high, waves, color, light] of [[22, 15, 3, "#43357f", "#5b4a9c"], [84, 12, 4, "#33286a", "#6d59ae"], [150, 8, 2, "#281e55", "#8c76c4"]]) {
        pen.beginPath();
        pen.moveTo(-4, 300);
        for (let x = -4; x <= AGAIN + 12; x += 8) pen.lineTo(x, y + Math.sin(x / AGAIN * TAU * waves) * high + Math.sin(x / AGAIN * TAU * waves * 3) * high * 0.3);
        pen.lineTo(AGAIN + 12, 300);
        pen.fillStyle = color;
        pen.fill();
        pen.lineWidth = 2.5;
        pen.strokeStyle = light;
        pen.stroke();
      }
    });
    return { clouds: nothing, far: hills, middle: nothing, near: nothing };
  }, {
    back(brush, { w, sky }, t) {                                         // stars, all the way up
      for (let i = 0; i < 70; i++) {
        const blink = 0.6 + 0.4 * Math.sin(t * (0.5 + kit.hash(i, 53)) + i), y = mix(-sky, 250, kit.hash(i, 52));
        if (y > 236) continue;
        brush.globalAlpha = blink;
        brush.fillStyle = i % 3 ? "#cfc4f2" : "#fff6d8";
        brush.beginPath();
        if (i % 9) kit.circle(brush, kit.hash(i, 51) * w, y, 1 + kit.hash(i, 54) * 1.3); else kit.star(brush, kit.hash(i, 51) * w, y, 4, 7, 1.8, 0);
        brush.fill();
      }
      brush.globalAlpha = 1;
    }
  });

  // On its lamp you see the page with the moon.
  function lampPicture(brush, wide, tall) {
    const see = lookAt({ left: 0, top: 0, wide, tall }, MOON_PAGE.flat);
    see.still = (name, paint) => paint(brush, see);
    at(brush, -see.left * see.size, -see.top * see.size, see.size, () => drawMoonNight(brush, see, 1));
  }

  addChapter({
    id: "opening", name: "Somebody Is Waiting", year: "1993", theme: "openingNight", style: "street", seed: 5000, picture: lampPicture,
    steps: [["room", "openingHola"], ["room", "openingMoon"], ["mark", "hug"], ["room", "openingHug"], ["room", "openingMargarita"]]
  });
})();
