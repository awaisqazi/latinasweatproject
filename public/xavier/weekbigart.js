// ============================================================
//  THE PICTURES OF THE BIG DAY: this file only paints.
//
//  What happens on a big day, and when, is in weekbigday.js.
//  That file asks this one for a picture.
//
//  In this file, from top to bottom:
//    the pictures on the strips      our park, a street, our studio
//    the big things                  music and food
//    the small wishes                the same things, very small
//
//  Try this: give the houses in paintStreet other colors, or
//  make the tree in paintPark bigger.
//  A new picture needs four things: its name in STRIPS and in
//  SOUND_OF (weekbigday.js), a color in paintPicture, a line in
//  BIG and a line in SMALL.
// ============================================================

(() => {
  if (typeof Weeks === "undefined") return;                // no week, no big day

  const { kit } = Art, { TAU, hash, inked, toy, line, box: fill, circle, oval, roundBox, polygon, glow, darker, lighter } = kit;
  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", MAT = "#8a5bc0";
  const loft = () => CHAPTERS.nextpage.loft;               // the room of The Next Page: its walls, its door, its mats
  const between = (a, b, part) => a + (b - a) * part;

  // ---------- the pictures on the strips ----------

  // One picture as big as its strip. The first strip is a place. On the other two, big things stand in front of a plain wall. isMusic: they stand on a wooden floor.
  function paintPicture(pen, name, wide, tall, isMusic) {
    if (name === "loft") return paintLoftStrip(pen, wide, tall);
    if (name === "park" || name === "street") return paintPlaceStrip(pen, name, wide, tall);
    const size = Math.min(tall / 196, wide / 250), floor = tall * 0.86;
    const back = { band: "#8a4a86", speaker: "#3f5fa8", bowls: "#2f8580", paletas: "#f59ab5", mugs: "#e39a4f", fruit: "#86c46a" }[name];
    fill(pen, 0, 0, wide, tall, back);
    for (let x = wide / 2 % 46 - 46, i = 0; x < wide; x += 46, i++) if (i % 2) fill(pen, x, 0, 46, floor, lighter(back, 0.07));
    fill(pen, 0, floor - 5 * size, wide, tall, isMusic ? "#a8713a" : darker(back, 0.25));
    fill(pen, 0, floor - 5 * size, wide, 4, INK);
    drawLampString(pen, -10, -6, wide + 10, -6, 1, 0);
    drawBig(pen, name, wide / 2, floor + 6 * size, size * 1.02, 0);
  }

  function paintLoftStrip(pen, wide, tall) {
    const zoom = tall / 330, area = { left: 0, right: wide / zoom, top: -80, bottom: 460, middle: wide / zoom / 2, wide: wide / zoom, tall: 540, upright: false, safe: 0 };
    pen.save();
    pen.scale(zoom, zoom);
    pen.translate(0, 45);
    loft().paint(pen, area);
    const { foot } = loft().places(area);
    ["#17b890", MAT, "#f2b134"].forEach((color, i) => loft().roll(pen, area.middle - 116 + i * 116, foot + 25, 1.75, color));      // the one in the middle is the small wish, too
    pen.restore();
  }

  function paintPlaceStrip(pen, name, wide, tall) {
    const zoom = tall / (name === "park" ? 330 : 400);
    pen.save();
    pen.scale(zoom, zoom);
    const area = { left: 0, right: wide / zoom, top: 0, bottom: name === "park" ? 330 : 400, middle: wide / zoom / 2, wide: wide / zoom, tall: name === "park" ? 330 : 400 };
    if (name === "park") paintPark(pen, area, 262); else paintStreet(pen, area, 350);
    pen.restore();
  }

  // The whole window is the park, or the street.
  function paintPlace(pen, area, name) {
    const { foot } = loft().places(area);
    if (name === "park") paintPark(pen, area, foot); else paintStreet(pen, area, foot);
  }

  // Our own park: a big old tree, the city far away, and a lot of green.
  function paintPark(pen, { left, right, top, bottom, middle, wide }, grass) {
    const sky = pen.createLinearGradient(0, top, 0, grass), size = Math.min(1.5, (grass - top) / 260);
    [[0, "#5fb4e8"], [1, "#d8f1f5"]].forEach(([at, color]) => sky.addColorStop(at, color));
    fill(pen, left, top, wide, grass - top, sky);
    glow(pen, left + wide * 0.78, top + (grass - top) * 0.3, 120 * size, "255, 246, 200", 0.9);
    pen.beginPath();
    circle(pen, left + wide * 0.78, top + (grass - top) * 0.3, 30 * size);
    pen.fillStyle = "#fff3b8";
    pen.fill();
    for (let i = 0; i * 46 < wide; i++) { const tall = (30 + hash(i, 5) * 74) * size; fill(pen, left + i * 46, grass - 30 * size - tall, 40, tall + 30 * size, i % 2 ? "#a9cfe0" : "#9cc4d8"); }
    for (let i = 0; i * 34 < wide + 60; i++) {
      pen.beginPath();
      circle(pen, left + i * 34, grass - 14 * size, (26 + hash(i, 8) * 14) * size);
      pen.fillStyle = i % 2 ? "#5fae5c" : "#6dbb62";
      pen.fill();
    }
    fill(pen, left, grass, wide, bottom - grass, "#8fd06b");
    for (let i = 0; i < 30; i++) {
      const down = hash(i, 13), y = grass + 10 + down * (bottom - grass);
      pen.beginPath();
      oval(pen, left + hash(i, 12) * wide, y, 50 + down * 90, 6 + down * 10);
      pen.fillStyle = i % 2 ? "rgba(255, 255, 200, 0.2)" : "rgba(60, 140, 70, 0.18)";
      pen.fill();
    }
    for (const [x, big] of [[left + wide * 0.08, 0.8], [right - wide * 0.05, 0.7]]) paintTree(pen, x, grass + 8, size * big);
    paintTree(pen, middle - wide * 0.17, grass + 14, size * 1.18);
  }

  function paintTree(pen, x, foot, size) {
    inked(pen, () => {
      pen.moveTo(x - 17 * size, foot);
      pen.quadraticCurveTo(x - 7 * size, foot - 44 * size, x - 11 * size, foot - 92 * size);
      pen.lineTo(x + 11 * size, foot - 92 * size);
      pen.quadraticCurveTo(x + 7 * size, foot - 44 * size, x + 17 * size, foot);
      pen.closePath();
    }, "#8a5a3c", 4, INK);
    const leaves = [[-46, -108, 34], [46, -108, 34], [-24, -146, 36], [26, -146, 36], [0, -116, 42]];
    pen.beginPath();
    for (const [dx, dy, r] of leaves) circle(pen, x + dx * size, foot + dy * size, (r + 3) * size);
    pen.fillStyle = INK;
    pen.fill();
    pen.beginPath();
    for (const [dx, dy, r] of leaves) circle(pen, x + dx * size, foot + dy * size, r * size);
    pen.fillStyle = "#4fa657";
    pen.fill();
    for (const [dx, dy, r] of leaves) {
      pen.beginPath();
      circle(pen, x + (dx - r * 0.24) * size, foot + (dy - r * 0.3) * size, r * 0.5 * size);
      pen.fillStyle = "rgba(190, 232, 120, 0.45)";
      pen.fill();
    }
  }

  // A street in the neighborhood: brick houses, and papel picado from one side to the other.
  function paintStreet(pen, { left, top, bottom, wide }, road) {
    const sky = pen.createLinearGradient(0, top, 0, road), size = Math.min(1.5, (road - top) / 330);
    [[0, "#f7a072"], [1, "#ffe3ae"]].forEach(([at, color]) => sky.addColorStop(at, color));
    fill(pen, left, top, wide, road - top, sky);
    const colors = ["#c0605a", "#e2a04e", "#5f8fb8", "#b86a94", "#6fa077"], w = 132 * size;
    for (let i = 0; i * w < wide; i++) paintHouse(pen, left + i * w, road, w, (184 + hash(i, 31) * 46) * size, colors[i % colors.length], i, size);
    fill(pen, left, road, wide, bottom - road, "#cfc2b6");
    fill(pen, left, road, wide, 5, INK);
    fill(pen, left, road + 26 * size, wide, bottom - road, "#8d8490");
    for (let x = left + 30, i = 0; x < left + wide; x += 150, i++) fill(pen, x, between(road, bottom, 0.62), 70, 9, "rgba(255, 244, 225, 0.55)");
    [0.3, 0.52].forEach((down, row) => paintPapel(pen, left - 20, left + wide + 20, top + (road - top) * down, size * 1.1, row));
  }

  function paintHouse(pen, x, road, wide, tall, color, i, size) {
    inked(pen, () => pen.rect(x + 2, road - tall, wide - 4, tall), color, 4, INK);
    fill(pen, x + 4, road - tall + 2, wide - 8, 12 * size, lighter(color, 0.25));
    for (const [a, b] of [[0.13, 0.16], [0.56, 0.16], [0.56, 0.58]]) {
      inked(pen, () => pen.rect(x + wide * a, road - tall + tall * b, wide * 0.3, tall * 0.26), "#ffe9a8", 3.4, INK);
      line(pen, x + wide * (a + 0.15), road - tall + tall * b, x + wide * (a + 0.15), road - tall + tall * (b + 0.26), 2.6, INK);
    }
    inked(pen, () => roundBox(pen, x + wide * 0.15, road - tall * 0.42, wide * 0.27, tall * 0.42, 5), ["#17706a", "#7a3f8c", "#e4572e"][i % 3], 3.4, INK);
  }

  function paintPapel(pen, from, to, y, size, row) {
    const flags = ["#e0457b", "#17a59b", "#ffd23f", "#7a5bb0", "#f2803d"], step = 36 * size, many = Math.floor((to - from) / step), sag = part => Math.sin(part * Math.PI) * 26 * size;
    pen.beginPath();
    for (let i = 0; i <= many; i++) pen.lineTo(from + i * step, y + sag(i / many));
    Object.assign(pen, { lineWidth: 3, strokeStyle: INK });
    pen.stroke();
    for (let i = 0; i < many; i++) paintFlag(pen, from + (i + 0.5) * step, y + sag((i + 0.5) / many), size, flags[(i + row * 2) % flags.length]);
  }
  function paintFlag(pen, x, y, size, color) {
    const w = 13 * size, h = 28 * size;
    inked(pen, () => polygon(pen, [x - w, y, x + w, y, x + w, y + h, x + w * 0.5, y + h * 0.82, x, y + h, x - w * 0.5, y + h * 0.82, x - w, y + h]), color, 2.6, INK);
    pen.beginPath();
    for (const [dx, dy] of [[-0.45, 0.3], [0.45, 0.3], [0, 0.52]]) circle(pen, x + dx * w, y + dy * h, 2.7 * size);
    pen.fillStyle = "rgba(255, 253, 244, 0.95)";
    pen.fill();
  }

  // ---------- the big things: music and food ----------
  // x is the middle, y is the floor. About 200 steps wide and 140 high. Nobody plays them here: they do it by themselves.

  const BIG = { band: drawBand, speaker: drawSpeaker, bowls: drawBowls, paletas: drawPaletas, mugs: drawMugs, fruit: drawFruit };
  // isYours: the table is your own snack table, so it has your tablecloth.
  function drawBig(brush, name, x, y, size, t, isYours = false) {
    const hop = i => calmMotion ? 0 : Math.abs(Math.sin(t * 5 + i * 1.3)) * 4;
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    BIG[name](brush, hop, t, isYours);
    brush.restore();
  }

  function drawBand(brush, hop) {
    inked(brush, () => roundBox(brush, -92, -58 - hop(0) * 0.5, 62, 56, 9), "#e4572e", 4, INK);          // the drum
    inked(brush, () => oval(brush, -61, -58 - hop(0) * 0.5, 31, 10), "#fff4e1", 4, INK);
    for (let i = 0; i < 4; i++) line(brush, -86 + i * 16, -48, -78 + i * 16, -8, 3, YELLOW);
    line(brush, 10, -70 - hop(1), 34, -142 - hop(1), 13, INK);                                         // the guitar
    line(brush, 10, -70 - hop(1), 34, -142 - hop(1), 8, "#7a4a2c");
    inked(brush, () => { circle(brush, 6, -62 - hop(1), 22); }, "#e8a04c", 4, INK);
    inked(brush, () => { circle(brush, -4, -30 - hop(1), 30); }, "#e8a04c", 4, INK);
    brush.beginPath();
    circle(brush, 5, -60 - hop(1), 18);
    circle(brush, -3, -32 - hop(1), 26);
    brush.fillStyle = "#e8a04c";
    brush.fill();
    inked(brush, () => circle(brush, 1, -44 - hop(1), 9), "#5a3420", 3, INK);
    for (const dx of [-3, 3]) line(brush, -6 + dx, -20 - hop(1), 31 + dx, -140 - hop(1), 1.4, "#fff4e1");
    inked(brush, () => roundBox(brush, 26, -156 - hop(1), 19, 18, 4), "#7a4a2c", 3.4, INK);
    line(brush, 52, -72 - hop(2), 92, -86 - hop(2), 11, INK);                                          // the trumpet
    line(brush, 52, -72 - hop(2), 92, -86 - hop(2), 6, YELLOW);
    inked(brush, () => polygon(brush, [88, -92 - hop(2), 112, -112 - hop(2), 118, -72 - hop(2), 90, -80 - hop(2)]), YELLOW, 4, INK);
    inked(brush, () => roundBox(brush, 60, -80 - hop(2), 20, 22, 8), YELLOW, 3.6, INK);
    line(brush, 72, -58 - hop(2), 72, 0, 6, INK);
    line(brush, 56, 0, 88, 0, 6, INK);
  }

  function drawSpeaker(brush, hop, t) {
    for (const [x, wide, tall, i] of [[-48, 74, 136, 0], [48, 62, 100, 1]]) {
      const pulse = 1 + hop(i) * 0.02;
      inked(brush, () => roundBox(brush, x - wide / 2, -tall, wide, tall, 9), "#3a3046", 4.5, INK);
      for (const [up, r] of i ? [[68, 14], [30, 21]] : [[106, 15], [66, 13], [32, 25]]) {
        inked(brush, () => circle(brush, x, -up, r * pulse), "#ff9ec4", 3.6, INK);
        inked(brush, () => circle(brush, x, -up, r * 0.52 * pulse), "#7fe6d6", 3, INK);
      }
    }
    [[-4, -128, 0], [92, -112, 1], [100, -60, 2]].forEach(([x, y, i]) => drawNote(brush, x, y - hop(i) * 1.6, i % 2 ? YELLOW : "#fffdf4"));
  }
  function drawNote(brush, x, y, color) {
    for (const [wide, now] of [[9, INK], [4.5, color]]) { line(brush, x + 6, y, x + 6, y - 24, wide, now); line(brush, x + 6, y - 24, x + 17, y - 17, wide, now); }
    inked(brush, () => oval(brush, x, y, 8, 6), color, 3, INK);
  }

  function drawBowls(brush, hop) {
    inked(brush, () => oval(brush, 0, -4, 112, 17), "#e0457b", 4, INK);                                 // a round rug
    brush.beginPath();
    oval(brush, 0, -4, 88, 11);
    Object.assign(brush, { lineWidth: 4, strokeStyle: YELLOW });
    brush.stroke();
    [[-62, 34, 0], [4, 46, 1], [70, 28, 2]].forEach(([x, r, i]) => {
      const y = -10, high = r * 1.02;
      for (let ring = 0; ring < 2; ring++) {
        brush.beginPath();
        brush.arc(x, y - high, r * (0.8 + ring * 0.32) + hop(i), -2.5, -0.64);
        Object.assign(brush, { lineWidth: 4, strokeStyle: "rgba(255, 244, 200, " + (0.9 - ring * 0.35) + ")" });
        brush.stroke();
      }
      inked(brush, () => {
        brush.moveTo(x - r, y - high);
        brush.quadraticCurveTo(x - r * 0.9, y, x - r * 0.4, y);
        brush.lineTo(x + r * 0.4, y);
        brush.quadraticCurveTo(x + r * 0.9, y, x + r, y - high);
        brush.closePath();
      }, "#f0b53c", 4, INK);
      inked(brush, () => oval(brush, x, y - high, r, r * 0.26), "#a86a1e", 4, INK);
      line(brush, x - r * 0.62, y - high * 0.55, x - r * 0.38, y - high * 0.2, 5, "#ffe39a");
    });
  }

  function drawPaletas(brush) {
    line(brush, 0, -70, 0, -140, 7, INK);                                                              // a cart with an umbrella
    [["#e0457b", -62], [CREAM, -31], ["#17a59b", 0], [CREAM, 31], ["#ffb627", 62]].forEach(([color, x], i) => inked(brush, () => {
      brush.moveTo(0, -164);
      brush.quadraticCurveTo((x - 15.5) * 0.9, -160, x - 15.5, -126);
      brush.lineTo(x + 15.5, -126);
      brush.quadraticCurveTo((x + 15.5) * 0.9, -160, 0, -164);
      brush.closePath();
    }, color, 3.4, INK));
    ["#e4572e", "#ffb627", "#7fc96a", "#e0457b", "#8a5bc0"].forEach((color, i) => paintPaleta(brush, -52 + i * 26, -66, 0.82, color));
    toy(brush, () => roundBox(brush, -78, -66, 156, 52, 8), "#7fd6e0", 4.4, INK, () => {
      fill(brush, -78, -66, 156, 13, "#fffdf4");
      for (let i = 0; i < 3; i++) paintPaleta(brush, -44 + i * 44, -20, 0.62, ["#e0457b", "#ffb627", "#e4572e"][i]);
    });
    for (const x of [-46, 46]) { inked(brush, () => circle(brush, x, -14, 16), "#fffdf4", 4.4, INK); inked(brush, () => circle(brush, x, -14, 5), "#e4572e", 3, INK); }
  }
  function paintPaleta(pen, x, y, size, color) {
    line(pen, x, y, x, y + 14 * size, 8 * size, INK);
    line(pen, x, y, x, y + 13 * size, 4 * size, "#f0c98a");
    inked(pen, () => {
      pen.moveTo(x - 10 * size, y);
      pen.lineTo(x - 10 * size, y - 20 * size);
      pen.arc(x, y - 20 * size, 10 * size, Math.PI, 0);
      pen.lineTo(x + 10 * size, y);
      pen.closePath();
    }, color, 3 * Math.max(0.8, size), INK);
    line(pen, x - 4 * size, y - 20 * size, x - 4 * size, y - 7 * size, 3 * size, "rgba(255, 255, 255, 0.65)");
  }

  function drawTable(brush, wide, cloth, isYours) {
    for (const x of [-wide / 2 + 12, wide / 2 - 12]) line(brush, x, -44, x, 0, 9, INK);
    if (isYours) return drawYourCloth(brush, wide);
    toy(brush, () => roundBox(brush, -wide / 2, -54, wide, 32, 5), cloth, 4.4, INK, () => { for (let x = -wide / 2; x < wide / 2; x += 26) {
      brush.beginPath();
      circle(brush, x + 13, -22, 10);
      brush.fillStyle = lighter(cloth, 0.35);
      brush.fill();
    } });
  }

  // The same stripes and waves as on the snack table that stands in your room (paintSnacks).
  function drawYourCloth(brush, wide) {
    const half = wide / 2, waves = Array.from({ length: 9 }, (_, i) => [half - 4 - i * (wide - 8) / 8, i % 2 ? -16 : -10]).flat();
    const stripes = () => { for (let x = -half + 2; x < half; x += 24) fill(brush, x, -50, 12, 42, "#ffd9a8"); };
    toy(brush, () => polygon(brush, [-half, -50, half, -50, ...waves]), "#ff8f6b", 4.4, INK, stripes);
    inked(brush, () => roundBox(brush, -half - 4, -56, wide + 8, 10, 4), CREAM, 3.8, INK);
  }

  function drawMugs(brush, hop, t, isYours) {
    drawTable(brush, 196, "#7a3f8c", isYours);
    inked(brush, () => {
      brush.moveTo(-68, -118);
      brush.quadraticCurveTo(-90, -84, -62, -54);
      brush.lineTo(-18, -54);
      brush.quadraticCurveTo(10, -84, -12, -118);
      brush.closePath();
    }, "#b8683c", 4.4, INK);      // the big clay pot
    inked(brush, () => oval(brush, -40, -118, 29, 8), "#5a3020", 4, INK);
    line(brush, -78, -92, -2, -92, 6, "#ffd9a8");
    line(brush, -30, -120, -8, -150, 6, INK);
    [[24, "#e4572e", 0], [56, "#17a59b", 1], [84, "#ffb627", 2]].forEach(([x, color, i]) => { paintMug(brush, x, -55, 0.95, color); steam(brush, x - 2, -92 - hop(i), 0.8); });
    steam(brush, -44, -132 - hop(3), 1.1);
  }
  function paintMug(pen, x, y, size, color) {
    pen.beginPath();
    pen.arc(x + 12 * size, y - 13 * size, 7.5 * size, -1.4, 1.4);
    Object.assign(pen, { lineWidth: 8 * size, strokeStyle: INK });
    pen.stroke();
    Object.assign(pen, { lineWidth: 3.6 * size, strokeStyle: color });
    pen.stroke();
    inked(pen, () => roundBox(pen, x - 13 * size, y - 27 * size, 26 * size, 27 * size, 5 * size), color, 3.4, INK);
    inked(pen, () => oval(pen, x, y - 26 * size, 12 * size, 4 * size), "#6b3a22", 2.6, INK);
    line(pen, x - 8 * size, y - 12 * size, x + 8 * size, y - 12 * size, 3.4 * size, CREAM);
  }
  function steam(pen, x, y, size) {
    for (const dx of [-6, 6]) {
      pen.beginPath();
      pen.moveTo(x + dx * size, y);
      pen.bezierCurveTo(x + (dx - 9) * size, y - 9 * size, x + (dx + 9) * size, y - 16 * size, x + dx * size, y - 26 * size);
      Object.assign(pen, { lineWidth: 4.4 * size, strokeStyle: "rgba(255, 253, 244, 0.85)" });
      pen.stroke();
    }
  }

  function drawFruit(brush, hop, t, isYours) {
    drawTable(brush, 200, "#e4572e", isYours);
    paintMelon(brush, -60, -58, 1.35);
    paintPineapple(brush, 2, -56, 1);
    inked(brush, () => oval(brush, 40, -70, 17, 14), "#ffb627", 3.8, INK);                              // a mango
    line(brush, 34, -76, 44, -78, 4, "#ffe39a");
    for (const [x, color] of [[64, "#ff8f6b"], [86, "#ffd23f"]]) {                                     // two cups to take along
      for (let i = -1; i < 2; i++) inked(brush, () => roundBox(brush, x + i * 6 - 4, -96, 8, 18, 3), i ? color : "#e0457b", 2.4, INK);
      inked(brush, () => polygon(brush, [x - 12, -84, x + 12, -84, x + 9, -55, x - 9, -55]), "#dff4f7", 3.4, INK);
    }
  }
  function paintMelon(pen, x, y, size) {
    inked(pen, () => { pen.arc(x, y - 22 * size, 25 * size, 0.12, Math.PI - 0.12); pen.closePath(); }, "#3f9a5c", 3.8, INK);
    pen.beginPath();
    pen.arc(x, y - 22 * size, 19 * size, 0.14, Math.PI - 0.14);
    pen.closePath();
    pen.fillStyle = "#ff5a5f";
    pen.fill();
    for (const [dx, dy] of [[-8, -15], [0, -10], [8, -15]]) line(pen, x + dx * size, y + dy * size, x + dx * size, y + (dy + 2.5) * size, 3 * size, INK);
  }
  function paintPineapple(pen, x, y, size) {
    for (let i = -2; i <= 2; i++) {
      line(pen, x, y - 38 * size, x + i * 9 * size, y - (64 - Math.abs(i) * 6) * size, 8 * size, INK);
      line(pen, x, y - 38 * size, x + i * 9 * size, y - (64 - Math.abs(i) * 6) * size, 4.4 * size, "#57b56a");
    }
    toy(pen, () => oval(pen, x, y - 21 * size, 16 * size, 21 * size), "#f2b134", 3.8, INK, () => { for (let i = -4; i < 5; i++) {
      line(pen, x - 22 * size, y + (i * 10 - 21) * size, x + 22 * size, y + (i * 10 + 1) * size, 2, "#b87a1e");
      line(pen, x + 22 * size, y + (i * 10 - 21) * size, x - 22 * size, y + (i * 10 + 1) * size, 2, "#b87a1e");
    } });
  }

  // ---------- the small wishes ----------
  // The same things once more, very small. x, y is the middle, and at size 1 they fit into a circle of 21 steps.

  const SMALL = {
    loft: pen => { pen.scale(0.7, 0.7); loft().roll(pen, 0, 0, 0.67, MAT); },      // a rolled mat, the same as in the middle of the picture of the studio
    park: pen => { pen.scale(0.2, 0.2); paintTree(pen, 0, 82, 1.0); },
    street: pen => { for (const [x, color] of [[-7.5, "#e0457b"], [7.5, "#17a59b"]]) paintFlag(pen, x, -10, 0.56, color); line(pen, -17, -10, 17, -10, 3, INK); },
    band: pen => { pen.scale(0.21, 0.21); pen.translate(-12, 76); drawGuitarOnly(pen); },
    speaker: pen => {
      inked(pen, () => roundBox(pen, -10, -15, 20, 30, 3), "#3a3046", 2.8, INK);
      for (const [y, r] of [[-7.5, 4], [5, 6.6]]) { inked(pen, () => circle(pen, 0, y, r), "#ff9ec4", 2, INK); }
    },
    bowls: pen => {
      inked(pen, () => { pen.moveTo(-14, -4); pen.quadraticCurveTo(-12, 11, -5, 11); pen.lineTo(5, 11); pen.quadraticCurveTo(12, 11, 14, -4); pen.closePath(); }, "#f0b53c", 2.8, INK);
      inked(pen, () => oval(pen, 0, -4, 14, 4), "#a86a1e", 2.6, INK);
      line(pen, 4, -7, 13, -15, 5.4, INK);
      line(pen, 4, -7, 13, -15, 2.4, "#e4572e");
    },
    paletas: pen => paintPaleta(pen, 0, 6, 0.95, "#e0457b"),
    mugs: pen => { paintMug(pen, -2, 14, 0.8, "#e4572e"); },
    fruit: pen => paintMelon(pen, 0, 9, 0.62)
  };
  function drawGuitarOnly(pen) {
    pen.lineCap = "round";
    line(pen, 10, -70, 34, -142, 26, INK);
    line(pen, 10, -70, 34, -142, 11, "#7a4a2c");
    pen.beginPath();
    circle(pen, 8, -66, 30);
    circle(pen, -6, -24, 42);
    pen.fillStyle = INK;
    pen.fill();
    pen.beginPath();
    circle(pen, 8, -66, 19);
    circle(pen, -6, -24, 31);
    pen.fillStyle = "#e8a04c";
    pen.fill();
    pen.beginPath();
    circle(pen, 1, -40, 12);
    pen.fillStyle = INK;
    pen.fill();
  }
  // Nobody can carry a whole park or a whole street to somebody. So it is a flower for the park, and a paper flag on a stick for the street.
  const GIFTS = { ...SMALL, park: paintFlower, street: paintFlagOnStick };
  function paintFlagOnStick(pen) {
    line(pen, -9, -23, -9, 19, 6.5, INK);
    line(pen, -12, -21, 15, -21, 6.5, INK);
    for (const [x1, y1, x2, y2] of [[-9, -22, -9, 18], [-11, -21, 14, -21]]) line(pen, x1, y1, x2, y2, 2.8, "#e8b56a");
    paintFlag(pen, 4, -19, 0.8, "#e0457b");
  }
  function paintFlower(pen) {
    line(pen, 0, 0, 0, 19, 7, INK);
    line(pen, 0, 13, 9, 7, 8, INK);
    line(pen, 0, 0, 0, 18, 3.4, "#3f9a5c");
    line(pen, 1, 13, 9, 7, 4, "#57b56a");
    for (const [grow, color] of [[2.6, INK], [0, "#ff7fb0"]]) for (let i = 0; i < 5; i++) {
      pen.beginPath();
      circle(pen, Math.sin(i * TAU / 5) * 8.4, -7 - Math.cos(i * TAU / 5) * 8.4, 6 + grow);
      pen.fillStyle = color;
      pen.fill();
    }
    inked(pen, () => circle(pen, 0, -7, 5), YELLOW, 2.4, INK);
  }
  function paintSmall(brush, name, x, y, size, from = SMALL) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    from[name](brush);
    brush.restore();
  }

  Weeks.bigArt = { paintPicture, paintPlace, drawBig, paintSmall, GIFTS };      // weekbigday.js paints with these
})();
