// ============================================================
//  PAINT BOX: the pen, the paint bucket, the shapes and the
//  stickers for the Puppet Studio (draw.html).
//
//  Want your own sticker? Copy one near the bottom, change its
//  shapes, and give it a new name. It shows up by itself.
//  The little drawings for the "Show me" button are at the very end.
// ============================================================

window.PaintBox = (function () {

  const INK = "#2b1b33";
  const TAU = Math.PI * 2;

  // The 16 paint pots on the drawing page.
  const COLORS = ["#2b1b33", "#ffffff", "#8d99a6", "#8a5a30",
                  "#e4572e", "#ff8c42", "#ffd23f", "#7ac74f",
                  "#17b890", "#4cc9f0", "#3a6ee8", "#8f5bd6",
                  "#ff5d8f", "#f7b7c5", "#f2c9a1", "#6b3e26"];

  // ---------- the pen ----------
  // A line is made of many little curves. The pen trails a tiny bit
  // behind the finger, and that is what makes wobbly lines smooth.

  function startLine(brush, spot, look) {
    const line = { ...look, x: spot.x, y: spot.y, wide: spot.wide, middle: { x: spot.x, y: spot.y }, last: spot };
    drawPiece(brush, line, pen => { pen.moveTo(spot.x, spot.y); pen.lineTo(spot.x + 0.01, spot.y); });
    return line;
  }

  function growLine(brush, line, spot) {
    line.last = spot;
    const far = Math.hypot(spot.x - line.x, spot.y - line.y);
    if (far < 0.8) return;
    const follow = Math.min(0.9, 0.5 + far / 50);      // slow lines get the most smoothing
    const x = line.x + (spot.x - line.x) * follow;
    const y = line.y + (spot.y - line.y) * follow;
    const from = line.middle, to = { x: (line.x + x) / 2, y: (line.y + y) / 2 };
    line.wide += (spot.wide - line.wide) * 0.35;
    drawPiece(brush, line, pen => { pen.moveTo(from.x, from.y); pen.quadraticCurveTo(line.x, line.y, to.x, to.y); });
    line.middle = to;
    line.x = x;
    line.y = y;
  }

  function endLine(brush, line) {
    const from = line.middle, to = line.last;
    drawPiece(brush, line, pen => { pen.moveTo(from.x, from.y); pen.quadraticCurveTo(line.x, line.y, to.x + 0.01, to.y); });
  }

  function drawPiece(brush, line, trace) {
    brush.save();
    brush.globalCompositeOperation = line.rubber ? "destination-out" : "source-over";
    brush.strokeStyle = line.color;
    brush.lineWidth = line.wide;
    brush.lineCap = brush.lineJoin = "round";
    twice(brush, line.mirror, pen => { pen.beginPath(); trace(pen); pen.stroke(); });
    brush.restore();
  }

  // With the mirror on, everything is painted once, then once more flipped over.
  function twice(brush, mirror, paint) {
    paint(brush);
    if (!mirror) return;
    brush.save();
    brush.translate(brush.canvas.width, 0);
    brush.scale(-1, 1);
    paint(brush);
    brush.restore();
  }

  // ---------- shapes ----------
  // Each one fits in a box: left, top, width, height.

  const SHAPES = {
    circle(b, x, y, w, h) { b.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU); },
    box(b, x, y, w, h)    { b.rect(x, y, w, h); },
    triangle(b, x, y, w, h) { b.moveTo(x + w / 2, y); b.lineTo(x + w, y + h); b.lineTo(x, y + h); b.closePath(); },
    bean(b, x, y, w, h) {
      const curve = (...n) => b.bezierCurveTo(x + n[0] * w, y + n[1] * h, x + n[2] * w, y + n[3] * h, x + n[4] * w, y + n[5] * h);
      b.moveTo(x + 0.32 * w, y);
      curve(0.68, -0.02, 1, 0.2, 1, 0.5);
      curve(1, 0.82, 0.7, 1.02, 0.34, 1);
      curve(0.02, 0.98, -0.08, 0.76, 0.1, 0.64);
      curve(0.22, 0.56, 0.22, 0.46, 0.1, 0.37);
      curve(-0.08, 0.24, 0.02, 0.02, 0.32, 0);
      b.closePath();
    }
  };

  function drawShape(brush, name, from, to, look) {
    const x = Math.min(from.x, to.x), w = Math.max(2, Math.abs(to.x - from.x));
    const y = Math.min(from.y, to.y), h = Math.max(2, Math.abs(to.y - from.y));
    brush.save();
    brush.fillStyle = look.color;
    brush.strokeStyle = INK;
    brush.lineWidth = look.edge;
    brush.lineJoin = "round";
    twice(brush, look.mirror, pen => { pen.beginPath(); SHAPES[name](pen, x, y, w, h); pen.fill(); pen.stroke(); });
    brush.restore();
  }

  // ---------- the paint bucket ----------
  // Paint spreads from dot to dot until it meets a line. Little holes in a
  // line would let it leak out, so first we pretend every line is fatter.
  // That closes the holes. Then the paint creeps up to the real line.
  // Gives back true if it worked, false if the paint would spill everywhere.

  function fillArea(brush, startX, startY, hex) {
    const wide = brush.canvas.width, tall = brush.canvas.height;
    const x = Math.floor(startX), y = Math.floor(startY);
    if (x < 0 || y < 0 || x >= wide || y >= tall) return false;

    const picture = brush.getImageData(0, 0, wide, tall), dots = picture.data;
    const start = y * wide + x;
    const old = [...dots.slice(start * 4, start * 4 + 4)];
    const empty = old[3] < 128;
    const open = openDots(dots, old, empty);
    const room = roomAround(open, wide, tall, 11);

    for (const gap of empty ? [4, 7, 10] : [2]) {
      const owner = spread(open, room, start, gap, wide, tall);
      if (empty && spills(owner, wide, tall)) continue;
      paintDots(dots, owner, open, old, empty, toNumbers(hex), wide, tall);
      brush.putImageData(picture, 0, 0);
      return true;
    }
    return false;
  }

  // 1 = the paint can go here. 0 = a line is in the way.
  function openDots(dots, old, empty) {
    const open = new Uint8Array(dots.length / 4);
    for (let i = 0; i < open.length; i++) {
      const n = i * 4;
      open[i] = empty ? dots[n + 3] < 128 : dots[n + 3] > 30 && colorGap(dots, n, old) < 60;
    }
    return open;
  }

  function colorGap(dots, n, color) {
    return Math.hypot(dots[n] - color[0], dots[n + 1] - color[1], dots[n + 2] - color[2]);
  }

  // For every open dot: how many steps to the closest line? (We stop counting at "most".)
  function roomAround(open, wide, tall, most) {
    const room = new Uint8Array(open.length).fill(most);
    let edge = [];
    for (let i = 0; i < open.length; i++) if (!open[i]) { room[i] = 0; edge.push(i); }
    for (let steps = 1; steps < most; steps++) {
      const nextEdge = [];
      for (const i of edge) {
        const x = i % wide, y = (i - x) / wide;
        for (let down = -1; down <= 1; down++) {
          for (let across = -1; across <= 1; across++) {
            const nx = x + across, ny = y + down;
            if (nx < 0 || ny < 0 || nx >= wide || ny >= tall) continue;
            const n = ny * wide + nx;
            if (room[n] > steps) { room[n] = steps; nextEdge.push(n); }
          }
        }
      }
      edge = nextEdge;
    }
    return room;
  }

  // Who gets each dot? 1 = our paint, 2 = somewhere else, 0 = nobody.
  function spread(open, room, start, gap, wide, tall) {
    let seed = roomyDotNear(open, room, start, gap, wide, tall);
    while (seed < 0 && gap > 0) seed = roomyDotNear(open, room, start, --gap, wide, tall);
    const owner = new Uint8Array(open.length), line = new Int32Array(open.length);
    if (seed < 0) return owner;

    // First, only the roomy dots.
    let count = 0;
    owner[seed] = 1;
    line[count++] = seed;
    for (let i = 0; i < count; i++) {
      forNeighbors(line[i], wide, tall, n => { if (!owner[n] && room[n] > gap) { owner[n] = 1; line[count++] = n; } });
    }
    // Every other roomy place belongs to someone else.
    for (let i = 0; i < open.length; i++) if (!owner[i] && room[i] > gap) { owner[i] = 2; line[count++] = i; }
    // Now everybody creeps up to the lines, and they meet in the middle of any hole.
    for (let i = 0; i < count; i++) {
      const mine = owner[line[i]];
      forNeighbors(line[i], wide, tall, n => { if (!owner[n] && open[n]) { owner[n] = mine; line[count++] = n; } });
    }
    return owner;
  }

  function forNeighbors(i, wide, tall, visit) {
    const x = i % wide;
    if (x > 0) visit(i - 1);
    if (x < wide - 1) visit(i + 1);
    if (i >= wide) visit(i - wide);
    if (i < wide * (tall - 1)) visit(i + wide);
  }

  // The finger may land close to a line, so look around for a roomier dot.
  function roomyDotNear(open, room, start, gap, wide, tall) {
    const seen = new Set([start]);
    let edge = [start];
    for (let steps = 0; steps <= gap + 3; steps++) {
      const nextEdge = [];
      for (const i of edge) {
        if (room[i] > gap) return i;
        forNeighbors(i, wide, tall, n => { if (open[n] && !seen.has(n)) { seen.add(n); nextEdge.push(n); } });
      }
      edge = nextEdge;
    }
    return -1;
  }

  // Paint that reaches three sides of the page is outside the drawing.
  function spills(owner, wide, tall) {
    let left = 0, right = 0, top = 0, bottom = 0;
    for (let y = 0; y < tall; y++) {
      if (owner[y * wide] === 1) left = 1;
      if (owner[y * wide + wide - 1] === 1) right = 1;
    }
    for (let x = 0; x < wide; x++) {
      if (owner[x] === 1) top = 1;
      if (owner[(tall - 1) * wide + x] === 1) bottom = 1;
    }
    return left + right + top + bottom >= 3;
  }

  function paintDots(dots, owner, open, old, empty, paint, wide, tall) {
    let edge = [];
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] !== 1) continue;
      if (empty) slideUnder(dots, i * 4, paint);
      else setColor(dots, i * 4, paint, 1);
      edge.push(i);
    }
    // Two more steps under the soft edge of the line, so no white crumbs are left.
    const done = new Uint8Array(owner.length);
    for (let steps = 0; steps < 2; steps++) {
      const nextEdge = [];
      for (const i of edge) {
        forNeighbors(i, wide, tall, n => {
          if (owner[n] || open[n] || done[n]) return;
          done[n] = 1;
          nextEdge.push(n);
          if (empty) slideUnder(dots, n * 4, paint);
          else setColor(dots, n * 4, paint, Math.max(0, 1 - colorGap(dots, n * 4, old) / 220));
        });
      }
      edge = nextEdge;
    }
  }

  function slideUnder(dots, n, paint) {
    const cover = dots[n + 3] / 255;
    for (let c = 0; c < 3; c++) dots[n + c] = dots[n + c] * cover + paint[c] * (1 - cover);
    dots[n + 3] = 255;
  }

  function setColor(dots, n, paint, howMuch) {
    for (let c = 0; c < 3; c++) dots[n + c] += (paint[c] - dots[n + c]) * howMuch;
  }

  function toNumbers(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
  function toHex(numbers) { return "#" + numbers.map(n => Math.round(n).toString(16).padStart(2, "0")).join(""); }

  // ---------- swapping one color for another ----------

  // The main colors in a pile of pages, the most used first.
  function findColors(pages) {
    const piles = new Map();
    let total = 0;
    for (const page of pages) {
      const dots = page.brush.getImageData(0, 0, page.width, page.height).data;
      for (let n = 0; n < dots.length; n += 12) {
        if (dots[n + 3] < 220) continue;
        const key = (dots[n] >> 4) * 256 + (dots[n + 1] >> 4) * 16 + (dots[n + 2] >> 4);
        const pile = piles.get(key) || [0, 0, 0, 0];
        pile[0] += dots[n]; pile[1] += dots[n + 1]; pile[2] += dots[n + 2]; pile[3]++;
        piles.set(key, pile);
        total++;
      }
    }
    const found = [];
    for (const [r, g, b, count] of [...piles.values()].sort((one, two) => two[3] - one[3])) {
      if (count < total * 0.003 || found.length === 12) break;
      const color = [r / count, g / count, b / count];
      if (found.every(other => !shadeOf(color, 0, other) && colorGap(color, 0, other) > 36)) found.push(color);
    }
    return found.map(toHex);
  }

  // Shadows lean toward ink and shiny spots lean toward white, so they belong to the same color.
  // Gives back 1 for the color itself, 0.75 for its shadow, 1.5 for its shine, and 0 for a stranger.
  const DARKEST = [43, 27, 51], LIGHTEST = [255, 255, 255];

  function shadeOf(dots, n, color) {
    if (colorGap(DARKEST, 0, color) < 30) return colorGap(dots, n, color) < 45 ? 1 : 0;
    const shadow = along(dots, n, DARKEST, color);
    if (shadow > 0.6 && shadow < 1.08) return Math.min(1, shadow);
    const shine = along(dots, n, color, LIGHTEST);
    if (shine > -0.05 && shine < 0.7) return 1 + Math.max(0, shine);
    return 0;
  }

  // How far is this dot on the way from one color to another? -1 means it is not on the way at all.
  function along(dots, n, from, to) {
    let way = 0, long = 0, far = 0;
    for (let c = 0; c < 3; c++) {
      const step = to[c] - from[c], mine = dots[n + c] - from[c];
      way += step * mine;
      long += step * step;
      far += mine * mine;
    }
    if (long < 400) return -1;
    return far - way * way / long < 600 ? way / long : -1;
  }

  // Changes one color on a page, with its shadows and shines. Gives back true if that color was there.
  function swapColor(page, fromHex, toHexColor) {
    const from = toNumbers(fromHex), to = toNumbers(toHexColor);
    const picture = page.brush.getImageData(0, 0, page.width, page.height), dots = picture.data;
    let changed = false;
    for (let n = 0; n < dots.length; n += 4) {
      if (!dots[n + 3]) continue;
      const shade = shadeOf(dots, n, from);
      if (!shade) continue;
      const a = shade <= 1 ? DARKEST : to, b = shade <= 1 ? to : LIGHTEST, t = shade <= 1 ? shade : shade - 1;
      for (let c = 0; c < 3; c++) dots[n + c] = a[c] + (b[c] - a[c]) * t;
      changed = true;
    }
    if (changed) page.brush.putImageData(picture, 0, 0);
    return changed;
  }

  // ---------- the darker copy for the back arm and back leg ----------

  function darkCopy(from, to, moveX, moveY) {
    const brush = to.brush;
    brush.save();
    brush.clearRect(0, 0, to.width, to.height);
    brush.drawImage(from, moveX, moveY);
    brush.globalCompositeOperation = "source-atop";
    brush.fillStyle = "rgba(43, 27, 51, .24)";
    brush.fillRect(0, 0, to.width, to.height);
    brush.restore();
  }

  // ============================================================
  //  STICKERS
  //  Each one is painted around the middle (0, 0), and goes from
  //  about -50 to 50. "color" is the paint pot you picked.
  //  hugs: true means it only sticks to what is already painted.
  // ============================================================

  // Colors a shape in and gives it an ink edge.
  function cut(b, color, trace, edge = 6) {
    b.beginPath();
    trace(b);
    b.fillStyle = color;
    b.fill();
    if (edge) { b.lineWidth = edge; b.strokeStyle = INK; b.stroke(); }
  }

  function ink(b, trace, wide = 7, color = INK) {
    b.beginPath();
    trace(b);
    b.lineWidth = wide;
    b.strokeStyle = color;
    b.stroke();
  }

  const oval = (b, x, y, w, h = w, turn = 0) => { b.moveTo(x + w * Math.cos(turn), y + w * Math.sin(turn)); b.ellipse(x, y, w, h, turn, 0, TAU); };
  const dot = (b, x, y, r, color) => cut(b, color, p => oval(p, x, y, r), 0);

  function starPath(b, points, big, small, x = 0, y = 0) {
    for (let i = 0; i < points * 2; i++) {
      const far = i % 2 ? small : big, turn = i * Math.PI / points - Math.PI / 2;
      b.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far);
    }
    b.closePath();
  }

  function pupil(b, color, x = 9, y = 2, big = 21) {
    dot(b, x, y, big, color === "#ffffff" ? "#4cc9f0" : color);
    dot(b, x + 2, y + 1, big * 0.6, INK);
    dot(b, x - 5, y - 8, big * 0.3, "#ffffff");
  }

  const STICKERS = [
    // ----- eyes -----
    { name: "Round eye", paint(b, color) { cut(b, "#ffffff", p => oval(p, 0, 0, 42)); pupil(b, color); } },
    { name: "Sleepy eye", paint(b, color) {
      cut(b, "#ffffff", p => oval(p, 0, 0, 42));
      pupil(b, color, 6, 14, 18);
      cut(b, color, p => { p.arc(0, 0, 42, Math.PI, 0); p.quadraticCurveTo(0, 14, -42, 0); p.closePath(); });
    } },
    { name: "Happy eye", paint(b) { ink(b, p => p.arc(0, 20, 34, Math.PI * 1.08, Math.PI * 1.92), 12); } },
    { name: "Star eye", paint(b, color) {
      cut(b, "#ffffff", p => oval(p, 0, 0, 44));
      cut(b, color === "#ffffff" ? "#ffd23f" : color, p => starPath(p, 5, 30, 13, 2, 2), 4);
    } },
    { name: "Brave eye", paint(b, color) {
      cut(b, "#ffffff", p => oval(p, 0, 10, 37));
      pupil(b, color, 10, 14, 18);
      cut(b, INK, p => { p.moveTo(-44, -44); p.lineTo(42, -22); p.lineTo(40, -4); p.lineTo(-46, -24); p.closePath(); }, 4);
    } },
    { name: "Eye with lashes", paint(b, color) {
      ink(b, p => { p.moveTo(-24, -20); p.lineTo(-44, -38); p.moveTo(-8, -30); p.lineTo(-18, -49); p.moveTo(12, -30); p.lineTo(14, -49); });
      cut(b, "#ffffff", p => oval(p, 2, 6, 40, 36));
      pupil(b, color, 10, 8, 20);
    } },

    // ----- mouths -----
    { name: "Smile", paint(b) { ink(b, p => p.arc(0, -18, 40, Math.PI * 0.12, Math.PI * 0.88), 10); } },
    { name: "Big grin", paint(b) {
      cut(b, "#8c2f45", p => { p.moveTo(-44, -20); p.quadraticCurveTo(0, -10, 44, -20); p.quadraticCurveTo(40, 34, 0, 34); p.quadraticCurveTo(-40, 34, -44, -20); });
      cut(b, "#ffffff", p => { p.moveTo(-42, -19); p.quadraticCurveTo(0, -10, 42, -19); p.lineTo(37, 2); p.quadraticCurveTo(0, 11, -37, 2); p.closePath(); }, 4);
    } },
    { name: "Tongue out", paint(b) {
      cut(b, "#ff7f9c", p => { p.moveTo(-6, 6); p.lineTo(-4, 26); p.quadraticCurveTo(10, 50, 24, 26); p.lineTo(26, 0); p.closePath(); }, 5);
      ink(b, p => { p.moveTo(10, 10); p.lineTo(10, 26); }, 4);
      ink(b, p => { p.moveTo(-44, -16); p.quadraticCurveTo(0, 26, 44, -14); }, 10);
    } },
    { name: "Surprised mouth", paint(b) { cut(b, "#8c2f45", p => oval(p, 0, 0, 22, 30), 7); cut(b, "#ff7f9c", p => oval(p, 0, 16, 13, 9), 0); } },
    { name: "Wobbly mouth", paint(b) {
      ink(b, p => { p.moveTo(-44, 4); p.quadraticCurveTo(-32, -18, -20, 2); p.quadraticCurveTo(-8, 22, 4, 0); p.quadraticCurveTo(16, -20, 28, 0); p.quadraticCurveTo(34, 12, 44, 2); }, 9);
    } },
    { name: "Mustache", paint(b, color) {
      cut(b, color, p => {
        p.moveTo(0, -10); p.bezierCurveTo(14, -26, 34, -12, 48, -20); p.bezierCurveTo(46, 14, 12, 22, 0, 4);
        p.bezierCurveTo(-12, 22, -46, 14, -48, -20); p.bezierCurveTo(-34, -12, -14, -26, 0, -10);
      });
    } },

    // ----- shoes -----
    { name: "Sneaker", paint(b, color) {
      cut(b, color, p => { p.moveTo(-40, -26); p.lineTo(-4, -26); p.quadraticCurveTo(4, -4, 28, -2); p.quadraticCurveTo(48, 2, 46, 20); p.lineTo(-42, 20); p.closePath(); });
      cut(b, "#ffffff", p => { p.moveTo(-44, 14); p.lineTo(48, 14); p.quadraticCurveTo(50, 30, 40, 30); p.lineTo(-38, 30); p.quadraticCurveTo(-46, 30, -44, 14); });
      ink(b, p => { p.moveTo(-6, -8); p.lineTo(6, -18); p.moveTo(6, 0); p.lineTo(17, -11); }, 5, "#ffffff");
    } },
    { name: "Boot", paint(b, color) {
      cut(b, color, p => { p.moveTo(-34, -40); p.lineTo(8, -40); p.lineTo(8, -2); p.quadraticCurveTo(44, 0, 44, 30); p.lineTo(-34, 30); p.closePath(); });
      cut(b, "#ffd23f", p => p.rect(-38, -46, 50, 16), 5);
      cut(b, INK, p => p.rect(-36, 28, 82, 9), 3);
    } },
    { name: "Roller skate", paint(b, color) {
      cut(b, color, p => { p.moveTo(-34, -46); p.lineTo(4, -46); p.lineTo(6, -14); p.quadraticCurveTo(40, -12, 40, 14); p.lineTo(-34, 14); p.closePath(); });
      for (const x of [-22, 6, 32]) { cut(b, "#ffd23f", p => oval(p, x, 28, 13), 5); dot(b, x, 28, 4, INK); }
    } },

    // ----- hats and things to wear -----
    { name: "Party hat", paint(b, color) {
      cut(b, color, p => { p.moveTo(0, -36); p.lineTo(34, 40); p.quadraticCurveTo(0, 52, -34, 40); p.closePath(); });
      dot(b, -4, 4, 6, "#ffffff"); dot(b, 12, 26, 6, "#ffffff"); dot(b, -16, 32, 6, "#ffffff");
      cut(b, "#ffffff", p => oval(p, 0, -38, 11), 5);
    } },
    { name: "Crown", paint(b, color) {
      cut(b, "#ffd23f", p => { p.moveTo(-42, 34); p.lineTo(-46, -20); p.lineTo(-22, 4); p.lineTo(0, -32); p.lineTo(22, 4); p.lineTo(46, -20); p.lineTo(42, 34); p.closePath(); });
      for (const [x, y] of [[-46, -24], [0, -37], [46, -24]]) cut(b, "#ffffff", p => oval(p, x * 0.94, y, 7), 4);
      cut(b, color, p => oval(p, 0, 17, 9), 4);
    } },
    { name: "Cap", paint(b, color) {
      cut(b, color, p => { p.moveTo(-40, 18); p.bezierCurveTo(-42, -44, 28, -46, 26, 14); p.closePath(); });
      cut(b, color, p => { p.moveTo(-6, 16); p.quadraticCurveTo(34, 2, 50, 20); p.quadraticCurveTo(30, 28, -6, 24); p.closePath(); });
      cut(b, "#ffffff", p => oval(p, -7, -31, 6), 4);
    } },
    { name: "Sun hat", paint(b, color) {
      cut(b, "#f2c14e", p => oval(p, 0, 20, 49, 14));
      cut(b, "#f2c14e", p => { p.moveTo(-26, 18); p.bezierCurveTo(-26, -48, 26, -48, 26, 18); p.quadraticCurveTo(0, 28, -26, 18); });
      cut(b, color, p => { p.moveTo(-27, 4); p.quadraticCurveTo(0, 14, 27, 4); p.lineTo(27, 17); p.quadraticCurveTo(0, 28, -27, 17); p.closePath(); }, 5);
    } },
    { name: "Bow", paint(b, color) {
      for (const side of [-1, 1]) cut(b, color, p => { p.moveTo(0, 0); p.bezierCurveTo(side * 18, -36, side * 48, -34, side * 46, -2); p.bezierCurveTo(side * 48, 34, side * 18, 34, 0, 0); });
      cut(b, color, p => oval(p, 0, 0, 12, 14));
    } },
    { name: "Glasses", paint(b, color) {
      cut(b, "rgba(190, 235, 245, .75)", p => { oval(p, -24, 0, 21); oval(p, 24, 0, 21); }, 0);
      ink(b, p => { oval(p, -24, 0, 21); oval(p, 24, 0, 21); p.moveTo(-5, -4); p.quadraticCurveTo(0, -10, 5, -4); }, 13);
      ink(b, p => { oval(p, -24, 0, 21); oval(p, 24, 0, 21); p.moveTo(-5, -4); p.quadraticCurveTo(0, -10, 5, -4); }, 5, color === INK ? "#8d99a6" : color);
    } },
    { name: "Coat button", paint(b, color) {
      cut(b, color, p => oval(p, 0, 0, 38));
      ink(b, p => oval(p, 0, 0, 26), 4);
      for (const [x, y] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) dot(b, x, y, 4.5, INK);
    } },

    // ----- spots and stripes -----
    { name: "Spot", hugs: true, paint(b, color) { cut(b, color, p => oval(p, 0, 0, 42, 37, 0.4), 0); } },
    { name: "Lots of spots", hugs: true, paint(b, color) {
      for (const [x, y, r] of [[-28, -26, 15], [18, -32, 11], [34, 6, 15], [-8, 8, 13], [-36, 26, 10], [12, 36, 12]]) dot(b, x, y, r, color);
    } },
    { name: "Rosy cheek", hugs: true, paint(b) { cut(b, "#ff9fb0", p => oval(p, 0, 0, 36, 26), 0); } },
    { name: "Stripes", hugs: true, paint(b, color) { for (let y = -46; y < 50; y += 26) cut(b, color, p => p.rect(-60, y, 120, 13), 0); } },
    { name: "Zigzag", hugs: true, paint(b, color) {
      ink(b, p => { p.moveTo(-54, 14); for (let i = 0; i < 6; i++) p.lineTo(-36 + i * 18, i % 2 ? 14 : -14); }, 13, color);
    } },

    // ----- stars and friends -----
    { name: "Star", paint(b, color) { cut(b, color, p => starPath(p, 5, 46, 21, 0, 3)); } },
    { name: "Sparkle", paint(b, color) {
      cut(b, color, p => { p.moveTo(0, -47); p.quadraticCurveTo(7, -7, 47, 0); p.quadraticCurveTo(7, 7, 0, 47); p.quadraticCurveTo(-7, 7, -47, 0); p.quadraticCurveTo(-7, -7, 0, -47); });
    } },
    { name: "Heart", paint(b, color) {
      cut(b, color, p => { p.moveTo(0, 42); p.bezierCurveTo(-64, 0, -40, -50, 0, -20); p.bezierCurveTo(40, -50, 64, 0, 0, 42); });
    } },
    { name: "Lightning", paint(b, color) {
      cut(b, color, p => { p.moveTo(10, -47); p.lineTo(-28, 8); p.lineTo(-4, 8); p.lineTo(-12, 47); p.lineTo(28, -12); p.lineTo(4, -12); p.closePath(); });
    } },

    // ----- flowers -----
    { name: "Flower", paint(b, color) {
      for (let i = 0; i < 5; i++) {
        const turn = i * TAU / 5 - Math.PI / 2;
        cut(b, color, p => oval(p, Math.cos(turn) * 27, Math.sin(turn) * 27, 18));
      }
      cut(b, color === "#ffd23f" ? "#ff8c42" : "#ffd23f", p => oval(p, 0, 0, 14));
    } },
    { name: "Fluffy flower", paint(b, color) {
      for (const [far, big] of [[33, 13], [17, 12]]) {
        for (let i = 0; i < far / 3; i++) {
          const turn = i * TAU / Math.ceil(far / 3) + far;
          cut(b, color, p => oval(p, Math.cos(turn) * far, Math.sin(turn) * far, big), 4);
        }
      }
      cut(b, color, p => oval(p, 0, 0, 10), 4);
    } },
    { name: "Leaf", paint(b, color) {
      cut(b, color, p => { p.moveTo(-40, 34); p.bezierCurveTo(-44, -26, 0, -44, 44, -38); p.bezierCurveTo(46, 12, 16, 44, -40, 34); });
      ink(b, p => { p.moveTo(-46, 42); p.quadraticCurveTo(-14, 6, 22, -18); }, 5);
    } }
  ];

  // Puts a sticker on a page. With the mirror on, a second one goes across from it.
  function stick(brush, sticker, x, y, look) {
    const spots = look.mirror ? [x, brush.canvas.width - x] : [x];
    for (const across of spots) {
      brush.save();
      brush.translate(across, y);
      brush.scale(look.size / 100, look.size / 100);
      brush.lineCap = brush.lineJoin = "round";
      if (sticker.hugs && look.onPaint) brush.globalCompositeOperation = "source-atop";
      sticker.paint(brush, look.color);
      brush.restore();
    }
  }

  // ============================================================
  //  SHOW ME
  //  One little drawing for every body part. The pencil goes from
  //  dot to dot, and each dot is [across, down] on the page.
  //  Want a different example? Move the dots or change a color.
  //    line: the pencil draws. If it ends where it started, it closes.
  //    fill: the paint bucket pours at one spot.
  // ============================================================

  const RED = "#e4572e", YELLOW = "#ffd23f", BLUE = "#3a6ee8", GREEN = "#7ac74f";

  const ARM = [
    { line: [[228, 189], [243, 202], [251, 245], [263, 282], [256, 303], [239, 304], [229, 289], [222, 250], [213, 205], [228, 189]] },
    { line: [[222, 249], [237, 253], [250, 246]] },
    { fill: RED, at: [232, 222] },
    { fill: YELLOW, at: [244, 280] }
  ];
  const LEG = [
    { line: [[216, 285], [230, 296], [232, 350], [250, 360], [257, 380], [240, 385], [206, 385], [201, 372], [201, 300], [216, 285]] },
    { line: [[202, 351], [216, 354], [231, 350]] },
    { fill: BLUE, at: [216, 320] },
    { fill: RED, at: [222, 370] }
  ];

  const LESSONS = {
    body: [
      { line: [[200, 180], [236, 199], [250, 244], [236, 289], [200, 308], [164, 289], [150, 244], [164, 199], [200, 180]] },
      { fill: RED, at: [200, 230] },
      { line: [[165, 256], [182, 243], [200, 256], [218, 243], [235, 256]], color: YELLOW, wide: 12 }
    ],
    head: [
      { line: [[200, 58], [247, 77], [266, 122], [247, 167], [200, 186], [153, 167], [134, 122], [153, 77], [200, 58]] },
      { line: [[196, 58], [190, 40], [172, 32]] },
      { line: [[204, 58], [208, 38], [226, 28]] },
      { fill: YELLOW, at: [180, 140] },
      { line: [[216, 106], [216, 116]], wide: 15 },
      { line: [[246, 106], [246, 116]], wide: 15 },
      { line: [[208, 139], [216, 150], [230, 155], [244, 150], [252, 138]] }
    ],
    armFront: ARM,
    armBack: moveLesson(ARM, x => 400 - x),
    legFront: LEG,
    legBack: moveLesson(LEG, x => x - 32),
    extra: [
      { line: [[166, 212], [138, 213], [108, 236], [72, 232], [72, 252], [98, 270], [136, 262], [165, 240], [166, 212]] },
      { fill: GREEN, at: [130, 240] },
      { line: [[137, 224], [143, 238], [142, 251]], color: YELLOW, wide: 11 },
      { line: [[107, 246], [111, 253], [112, 260]], color: YELLOW, wide: 11 }
    ]
  };

  function moveLesson(steps, moveX) {
    const move = ([x, y]) => [moveX(x), y];
    return steps.map(step => step.line ? { ...step, line: step.line.map(move) } : { ...step, at: move(step.at) });
  }

  // Joins the dots with a smooth line, and cuts it into tiny steps that are all the same size.
  function smoothDots(dots) {
    const last = dots.length - 1, closed = String(dots[0]) === String(dots[last]);
    const dotAt = i => closed ? dots[(i + last) % last] : dots[Math.max(0, Math.min(last, i))];
    const path = [];
    for (let i = 0; i < last; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(more => dotAt(i + more));
      for (let t = 0; t < 1; t += 0.02) path.push({ x: curve(a[0], b[0], c[0], d[0], t), y: curve(a[1], b[1], c[1], d[1], t) });
    }
    path.push({ x: dots[last][0], y: dots[last][1] });
    const even = [path[0]];
    for (const spot of path) {
      const before = even[even.length - 1];
      if (Math.hypot(spot.x - before.x, spot.y - before.y) >= 3) even.push(spot);
    }
    even.push(path[path.length - 1]);
    return even;
  }

  // A curve from b to c. It looks at a and d too, so the next curve fits right on.
  function curve(a, b, c, d, t) {
    return b + (c - a) * t / 2 + (a - 2.5 * b + 2 * c - d / 2) * t * t + (1.5 * (b - c) + (d - a) / 2) * t * t * t;
  }

  // Gets a drawing ready. Every step finds out when it starts and how many seconds it takes.
  function startLesson(id) {
    let clock = 0.7;
    const steps = LESSONS[id].map(step => {
      const dots = step.line ? smoothDots(step.line) : [{ x: step.at[0], y: step.at[1] }];
      const takes = step.line ? 0.12 + dots.length * 0.011 : 0.55;
      const ready = { ...step, dots, takes, starts: clock, tool: step.line ? "pen" : "fill", color: step.fill || step.color || INK };
      clock += takes + 0.12;
      return ready;
    });
    return { page: blankPage(), steps, ends: clock };
  }

  // Draws everything that should be there by now. Gives back where the pencil or the bucket is.
  function playLesson(lesson, seconds) {
    for (const step of lesson.steps) {
      const part = Math.min(1, (seconds - step.starts) / step.takes);
      if (part <= 0 || step.done) continue;
      if (step.line) drawAlong(lesson.page.brush, step, part); else pour(lesson.page, step, part);
      step.done = part === 1;
    }
    return toolSpot(lesson, seconds);
  }

  // The example uses the same pen and the same paint bucket as you.
  function drawAlong(brush, step, part) {
    const spot = i => ({ ...step.dots[i], wide: step.wide || 9 });
    if (!step.pen) { step.at = 0; step.pen = startLine(brush, spot(0), { color: step.color }); }
    const upTo = Math.round(part * (step.dots.length - 1));
    while (step.at < upTo) growLine(brush, step.pen, spot(++step.at));
    if (part === 1) endLine(brush, step.pen);
  }

  // We fill a copy first. Then a growing circle shows more and more of it.
  function pour(page, step, part) {
    const { x, y } = step.dots[0];
    if (!step.full) {
      step.full = blankPage();
      step.full.brush.drawImage(page, 0, 0);
      fillArea(step.full.brush, x, y, step.fill);
    }
    page.brush.save();
    page.brush.beginPath();
    page.brush.arc(x, y, part * 150, 0, TAU);
    page.brush.clip();
    page.brush.clearRect(0, 0, page.width, page.height);
    page.brush.drawImage(step.full, 0, 0);
    page.brush.restore();
  }

  function toolSpot(lesson, seconds) {
    const steps = lesson.steps, now = steps.findIndex(step => seconds < step.starts + step.takes);
    if (now < 0) return null;                                            // all done
    const { dots, starts, takes, tool, color } = steps[now], part = (seconds - starts) / takes;
    if (part >= 0) return { ...dots[Math.round(part * (dots.length - 1))], tool, color };
    // Between two steps, the pencil flies over to where the next one starts.
    const before = steps[now - 1], from = before ? before.dots[before.dots.length - 1] : { x: 330, y: 330 };
    const left = before ? before.starts + before.takes : 0, way = (seconds - left) / (starts - left);
    return { x: from.x + (dots[0].x - from.x) * way, y: from.y + (dots[0].y - from.y) * way, tool, color };
  }

  return { INK, COLORS, STICKERS, SHAPES, startLine, growLine, endLine, drawShape, fillArea,
           findColors, swapColor, darkCopy, stick, startLesson, playLesson };
})();
