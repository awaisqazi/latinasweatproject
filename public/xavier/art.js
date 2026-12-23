// ============================================================
//  ART: every picture in the game is drawn right here, in code.
//
//  There are no image files. Each thing in the game has its own
//  function: coin(), crate(), beetle(), hero() and so on.
//  Want a different looking coin? Find "function coin" and play.
//
//  How drawing works on a canvas:
//    x goes right, y goes DOWN (so y = -20 means 20 pixels up).
//    ctx.save() remembers the pen settings, ctx.restore() brings
//    them back. Every function here does both, so no drawing can
//    mess up the next one.
//
//  The look: a painted tin toy. Every object gets
//    1. a flat base color
//    2. a shadow on its lower right side (the light is upper left)
//    3. a small light edge
//    4. a dark ink outline, if you can touch it
// ============================================================

(function () {

  const TAU = Math.PI * 2;                     // one full turn
  const INK = "#2b1230";                       // the dark outline color
  const SHADOW = "rgba(43, 18, 48, 0.26)";     // see-through shadow
  const SHINE = "rgba(255, 255, 255, 0.55)";   // see-through light edge


  // ==========================================================
  //  THEMES: the colors of each world
  // ==========================================================

  const themes = {

    dusk: {
      name: "dusk",
      ink: "#2b1030",
      sky: "#ea6a6c",
      skyStops: ["#e5606c", "#f4886f", "#fbb886", "#ffe0ae"],
      sun: "#fff1cc", sunX: 0.72, sunY: 205, sunSize: 58,
      haze: "rgba(255, 190, 150, 0.10)",
      // ground
      cap: "#f5b95f", capLight: "#ffdf9a", capDark: "#cf8445", trim: "#d9504a",
      groundTop: "#83394f", groundMid: "#6f2e49", groundDeep: "#5b2442",
      buried: "#94485a", plant: "#e08a4a", flower: "#ffe9b8",
      // blocks and platforms
      stone: "#d9927a", stoneLight: "#f3b896", stoneDark: "#b26a66", mortar: "#7c3d52",
      plank: "#d99a55", clothA: "#fff0d0", clothB: "#1c9c96"
    },

    night: {
      name: "night",
      ink: "#0b0f2c",
      sky: "#121b47",
      skyStops: ["#111a46", "#1b3068", "#285683", "#3f8798"],
      sun: "#f7efd2", sunX: 0.76, sunY: 120, sunSize: 40,
      haze: "rgba(40, 90, 130, 0.12)",
      cap: "#6cc3b8", capLight: "#b9efdc", capDark: "#3c8c92", trim: "#2f6f80",
      groundTop: "#33437f", groundMid: "#29376e", groundDeep: "#202b5c",
      buried: "#43549a", plant: "#4aa79f", flower: "#ffe29a",
      stone: "#8b9bd0", stoneLight: "#b9c6ee", stoneDark: "#6676b0", mortar: "#38447e",
      plank: "#c99055", clothA: "#fdeccb", clothB: "#d9567a"
    },

    dawn: {
      name: "dawn",
      ink: "#3a1c2e",
      sky: "#f6a5b9",
      skyStops: ["#f49fb7", "#f9bdb9", "#fddcb9", "#fff4d2"],
      sun: "#fffbe6", sunX: 0.68, sunY: 235, sunSize: 50,
      haze: "rgba(255, 240, 215, 0.14)",
      cap: "#4fae5b", capLight: "#a5dd74", capDark: "#2f8453", trim: "#38945a",
      groundTop: "#b06d45", groundMid: "#9a5a3c", groundDeep: "#834a35",
      buried: "#c48459", plant: "#3f9c56", flower: "#fff3f0",
      stone: "#d8b08c", stoneLight: "#f2d3ac", stoneDark: "#b58868", mortar: "#855640",
      plank: "#d69a58", clothA: "#fff6e2", clothB: "#e0567d"
    }
  };

  // The theme can be a name ("dusk") or one of the color lists above.
  let nowTheme = "dusk";     // the theme of the last background we drew

  // Other files can add whole new worlds. See story/ for examples.
  //   build()  gives the still layers: { clouds, far, middle, near }, each made with kit.makeStrip
  //   live     optional moving extras: { back(ctx, view, t), front(ctx, view, t) }
  //   skins    optional new looks for platform, spring, crate, wall, marble, bell, cactus, lantern, pinata, coin
  const added = {};
  function addTheme(name, colors, build, live, skins) {
    themes[name] = Object.assign({}, themes.dusk, colors, { name: name });
    added[name] = { build: build, live: live || {}, skins: skins || {} };
  }

  // Uses this world's own skin for a thing, if it has one.
  function skinned(what, normal) {
    return function (ctx, thing, extra, t) {
      const skin = added[nowTheme] && added[nowTheme].skins[what];
      (skin || normal)(ctx, thing, extra, t);
    };
  }

  function themeOf(theme) {
    if (typeof theme === "string") return themes[theme] || themes.dusk;
    if (theme && theme.skyStops) return theme;
    return themes.dusk;
  }


  // ==========================================================
  //  LITTLE HELPERS
  // ==========================================================

  // If a number is missing, use the backup number instead.
  function num(value, backup) {
    return Number.isFinite(value) ? value : backup;
  }

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  // Which way is it facing? Always gives back 1 (right) or -1 (left).
  function side(dir) {
    return dir < 0 ? -1 : 1;
  }

  // A flag that may be true/false or a number from 0 to 1.
  function amount(value) {
    if (value === true) return 1;
    return clamp(num(value, 0), 0, 1);
  }

  // A "random" number from 0 to 1 that is always the same for the same n.
  // That is how house number 12 looks the same every time you walk past it.
  function hash(n, salt) {
    const wild = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
    return wild - Math.floor(wild);
  }

  // Pick one thing from a list, using hash.
  function pick(list, n, salt) {
    return list[Math.floor(hash(n, salt) * list.length)];
  }

  // Get ready to draw one object: remember the pen, use round corners.
  function begin(ctx, x, y) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.translate(num(x, 0), num(y, 0));
  }


  // ==========================================================
  //  MIXING COLORS
  // ==========================================================

  const knownColors = {};   // color text -> [red, green, blue]
  const mixedColors = {};   // remembers mixes, so each one is made once
  let colorHelper = null;   // a tiny canvas that understands names like "red"

  // Turn any color ("#ff0000", "#f00" or "red") into three numbers.
  function toRGB(color) {
    if (knownColors[color]) return knownColors[color];
    let hex = String(color);

    if (!/^#[0-9a-f]{6}$/i.test(hex)) {
      if (!colorHelper) colorHelper = document.createElement("canvas").getContext("2d");
      colorHelper.fillStyle = "#888888";
      colorHelper.fillStyle = hex;
      hex = String(colorHelper.fillStyle);
    }

    let rgb = [136, 136, 136];
    if (/^#[0-9a-f]{6}$/i.test(hex)) {
      rgb = [
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16)
      ];
    }
    knownColors[color] = rgb;
    return rgb;
  }

  // Mix two colors. howMuch 0 = all a, 1 = all b.
  function mix(a, b, howMuch) {
    const key = a + b + howMuch;
    if (mixedColors[key]) return mixedColors[key];
    const from = toRGB(a);
    const to = toRGB(b);
    const red = Math.round(from[0] + (to[0] - from[0]) * howMuch);
    const green = Math.round(from[1] + (to[1] - from[1]) * howMuch);
    const blue = Math.round(from[2] + (to[2] - from[2]) * howMuch);
    mixedColors[key] = "rgb(" + red + ", " + green + ", " + blue + ")";
    // Remember the numbers too, so a mixed color can be mixed again.
    knownColors[mixedColors[key]] = [red, green, blue];
    return mixedColors[key];
  }

  function lighter(color, howMuch) { return mix(color, "#ffffff", howMuch); }
  function darker(color, howMuch) { return mix(color, INK, howMuch); }


  // ==========================================================
  //  SHAPES: these trace a path, they do not color it in
  // ==========================================================

  function roundBox(ctx, x, y, w, h, r) {
    const corner = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.moveTo(x + corner, y);
    ctx.arcTo(x + w, y, x + w, y + h, corner);
    ctx.arcTo(x + w, y + h, x, y + h, corner);
    ctx.arcTo(x, y + h, x, y, corner);
    ctx.arcTo(x, y, x + w, y, corner);
    ctx.closePath();
  }

  function circle(ctx, x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }

  function oval(ctx, x, y, rx, ry) {
    ctx.moveTo(x + rx, y);
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  }

  // points is a flat list: [x1, y1, x2, y2, ...]
  function polygon(ctx, points) {
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
  }

  // widthScale squashes the star sideways (used by spinning coins).
  function star(ctx, x, y, tips, outer, inner, turn, widthScale) {
    const squash = num(widthScale, 1);
    for (let i = 0; i < tips * 2; i++) {
      const reach = i % 2 === 0 ? outer : inner;
      const angle = num(turn, 0) - Math.PI / 2 + i * Math.PI / tips;
      const px = x + Math.cos(angle) * reach * squash;
      const py = y + Math.sin(angle) * reach;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }


  // ==========================================================
  //  COLORING IN
  // ==========================================================

  // Draw one simple shape: fill it, then ink around it.
  function inked(ctx, trace, color, lineWidth, ink) {
    ctx.beginPath();
    trace(ctx);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = ink || INK;
    ctx.stroke();
  }

  // Draw a toy shape: fill it, paint details that stay INSIDE it, ink it.
  function toy(ctx, trace, color, lineWidth, ink, details) {
    ctx.save();
    ctx.beginPath();
    trace(ctx);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.clip();
    details(ctx);
    ctx.restore();
    ctx.beginPath();
    trace(ctx);
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = ink || INK;
    ctx.stroke();
  }

  // Shadow for round things: darkens everything OUTSIDE a lit oval.
  // Use it inside toy() so the shadow stays on the object.
  function roundShadow(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.rect(x - 300, y - 300, 600, 600);
    oval(ctx, x, y, rx, ry);
    ctx.fillStyle = color || SHADOW;
    ctx.fill("evenodd");
  }

  function box(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function line(ctx, x1, y1, x2, y2, width, color) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  // A thick line with an ink edge: arms, legs, ropes, posts.
  function inkedLine(ctx, x1, y1, x2, y2, width, color) {
    line(ctx, x1, y1, x2, y2, width + 3.6, INK);
    line(ctx, x1, y1, x2, y2, width, color);
  }

  // A small dome-headed nail, like the ones that hold tin toys together.
  function rivet(ctx, x, y, r) {
    ctx.beginPath();
    circle(ctx, x, y, r);
    ctx.fillStyle = "rgba(43, 18, 48, 0.55)";
    ctx.fill();
    ctx.beginPath();
    circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.6);
    ctx.fillStyle = "rgba(255, 250, 225, 0.9)";
    ctx.fill();
  }


  // ==========================================================
  //  HIDDEN CANVASES
  //  Big background pictures are painted once on a hidden canvas,
  //  then stamped on the screen every frame. That keeps it fast.
  // ==========================================================

  // How sharp the hidden canvases should be. Never more than 2.
  function sharpness() {
    const screenDots = num(window.devicePixelRatio, 1) * num(window.innerHeight, 540) / 540;
    return clamp(screenDots, 1, 2);
  }

  function hiddenCanvas(w, h, scale, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const pen = canvas.getContext("2d");
    pen.scale(scale, scale);
    pen.lineJoin = "round";
    pen.lineCap = "round";
    paint(pen);
    return canvas;
  }

  // A soft ball of light. Made once per color, then reused.
  const glowPictures = {};
  function glow(ctx, x, y, r, rgb, strength) {
    if (!glowPictures[rgb]) {
      glowPictures[rgb] = hiddenCanvas(128, 128, 1, function (pen) {
        const light = pen.createRadialGradient(64, 64, 2, 64, 64, 64);
        light.addColorStop(0, "rgba(" + rgb + ", 0.95)");
        light.addColorStop(0.3, "rgba(" + rgb + ", 0.45)");
        light.addColorStop(1, "rgba(" + rgb + ", 0)");
        pen.fillStyle = light;
        pen.fillRect(0, 0, 128, 128);
      });
    }
    ctx.save();
    ctx.globalAlpha *= clamp(strength, 0, 1);
    ctx.drawImage(glowPictures[rgb], x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  // Gradients are remembered too, so we do not make new ones every frame.
  let savedGradients = {};
  let savedGradientCount = 0;
  function gradient(ctx, name, x1, y1, x2, y2, colors) {
    const key = name + "/" + Math.round(x2) + "/" + Math.round(y2);
    if (savedGradients[key]) return savedGradients[key];
    if (savedGradientCount > 40) {
      savedGradients = {};
      savedGradientCount = 0;
    }
    const made = ctx.createLinearGradient(x1, y1, x2, y2);
    for (let i = 0; i < colors.length; i++) made.addColorStop(i / (colors.length - 1), colors[i]);
    savedGradients[key] = made;
    savedGradientCount += 1;
    return made;
  }


  // ==========================================================
  //  BACKGROUND STRIPS
  //  Each layer is one long picture that repeats forever.
  //  Its right edge matches its left edge, so you never see a seam.
  // ==========================================================

  const STRIP = 1600;     // how long each picture is before it repeats
  const OVERLAP = 4;      // tiny extra bit that hides the joint

  // top:   where the picture sits on the screen
  // speed: 0 = stuck to the sky, 1 = moves with the ground
  // below: color used to fill everything under the picture
  function makeStrip(top, height, speed, below, paint) {
    const canvas = hiddenCanvas(STRIP + OVERLAP, height, sharpness(), paint);
    return { canvas: canvas, top: top, height: height, speed: speed, below: below };
  }

  // How far up or down a layer slides when the camera moves up or down.
  function layerY(view, speed) {
    return -clamp(num(view.y, 0), -200, 260) * speed * 0.55;
  }

  // Above a room there is only the dark roof. A tall window (view.sky) can see up there, so the walls fade into it.
  // color: three numbers, like "40, 20, 30".   from: where the room starts.   end: how far down the shade reaches.
  function ceiling(ctx, view, color, from = 0, end = 70) {
    if (!view.sky || from > view.w) return;
    ctx.fillStyle = gradient(ctx, "roof " + color, 0, -110, 0, end, ["rgba(" + color + ", 1)", "rgba(" + color + ", 0.8)", "rgba(" + color + ", 0)"]);
    ctx.fillRect(Math.max(0, from), -view.sky, view.w - Math.max(0, from), view.sky + end);
  }

  function drawStrip(ctx, strip, view, drift) {
    const shift = view.x * strip.speed + num(drift, 0);
    const start = -(((shift % STRIP) + STRIP) % STRIP);
    const y = strip.top + layerY(view, strip.speed);
    for (let x = start; x < view.w; x += STRIP) {
      ctx.drawImage(strip.canvas, x, y, STRIP + OVERLAP, strip.height);
    }
    const end = y + strip.height;
    if (strip.below && end < view.h + num(view.soil, 0)) box(ctx, 0, end - 1, view.w, view.h + num(view.soil, 0) - end + 2, strip.below);
  }

  // Paint something on a strip. If it pokes over one edge,
  // paint it again at the other edge so the two sides match.
  function wrapped(x, reach, paintAt) {
    paintAt(x);
    if (x - reach < OVERLAP) paintAt(x + STRIP);
    if (x + reach > STRIP) paintAt(x - STRIP);
  }

  // Rolling hills made of waves that fit exactly into one strip.
  function hillY(x, base, height, seed) {
    const turn = x / STRIP * TAU;
    return base
      + Math.sin(turn * 2 + seed) * height * 0.55
      + Math.sin(turn * 5 + seed * 2.3) * height * 0.3
      + Math.sin(turn * 9 + seed * 4.1) * height * 0.15;
  }

  function paintHill(pen, base, height, seed, bottom, color) {
    pen.beginPath();
    pen.moveTo(-10, bottom);
    for (let x = -10; x <= STRIP + 14; x += 8) pen.lineTo(x, hillY(x, base, height, seed));
    pen.lineTo(STRIP + 14, bottom);
    pen.closePath();
    pen.fillStyle = color;
    pen.fill();
  }

  // Some things move (flags, kites), so they are drawn fresh every frame.
  // The world is cut into tiles. We draw every tile you can see,
  // plus one extra on both sides so nothing pops in or out.
  function eachTile(view, speed, tileWidth, drawTile) {
    const shift = view.x * speed;
    const first = Math.floor(shift / tileWidth) - 1;
    const last = Math.floor((shift + view.w) / tileWidth) + 1;
    for (let i = first; i <= last; i++) drawTile(i, i * tileWidth - shift);
  }


  // ---------- pieces used to paint the towns ----------

  function paintWindow(pen, x, y, w, h, glass, frame) {
    pen.beginPath();
    roundBox(pen, x - 1.5, y - 1.5, w + 3, h + 3, w * 0.45);
    pen.fillStyle = frame;
    pen.fill();
    pen.beginPath();
    roundBox(pen, x, y, w, h, w * 0.4);
    pen.fillStyle = glass;
    pen.fill();
    box(pen, x + w / 2 - 0.6, y, 1.2, h, frame);
    box(pen, x, y + h * 0.5, w, 1.2, frame);
  }

  // A sloped roof with rows of round tiles.
  function paintTiledRoof(pen, x, y, w, h, color, tile) {
    pen.save();
    pen.beginPath();
    polygon(pen, [x, y, x + w * 0.16, y - h, x + w * 0.84, y - h, x + w, y]);
    pen.fillStyle = color;
    pen.fill();
    pen.clip();
    pen.strokeStyle = darker(color, 0.16);
    pen.lineWidth = Math.max(1, tile * 0.13);
    pen.beginPath();
    let row = 0;
    for (let ty = y - h; ty < y + tile; ty += tile * 0.75) {
      const nudge = row % 2 === 0 ? 0 : tile / 2;
      for (let tx = x - tile + nudge; tx < x + w + tile; tx += tile) {
        pen.moveTo(tx + tile / 2, ty);
        pen.arc(tx, ty, tile / 2, 0, Math.PI);
      }
      row += 1;
    }
    pen.stroke();
    // The right end of the roof is in the shade, the ridge catches light.
    pen.beginPath();
    polygon(pen, [x + w * 0.7, y, x + w * 0.62, y - h, x + w, y - h, x + w, y]);
    pen.fillStyle = "rgba(43, 18, 48, 0.12)";
    pen.fill();
    box(pen, x, y - h, w, Math.max(1.5, h * 0.09), lighter(color, 0.3));
    pen.restore();
  }

  // One small house for the hillside town.
  function paintSmallHouse(pen, x, base, w, h, wall, roof, glass, seed) {
    const left = x - w / 2;
    box(pen, left, base - h, w, h + 40, wall);
    box(pen, left + w * 0.7, base - h, w * 0.3, h + 40, darker(wall, 0.12));
    paintTiledRoof(pen, left - 3, base - h + 1, w + 6, 9 + hash(seed, 3) * 6, roof, 5);
    const count = w > 38 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const wx = left + w * (i + 1) / (count + 1) - 3;
      const lit = hash(seed * 7 + i, 4) < 0.6;
      paintWindow(pen, wx, base - h + 8, 6, 9, lit ? glass : darker(wall, 0.3), lighter(wall, 0.18));
    }
    if (hash(seed, 5) < 0.4) box(pen, left + w * 0.2, base - h - 17, 5, 12, darker(roof, 0.1));
  }


  // ==========================================================
  //  DUSK: a hillside town at sunset, with strings of paper flags
  // ==========================================================

  function paintDuskClouds(pen) {
    for (let i = 0; i < 9; i++) {
      const y = 40 + hash(i, 1) * 200;
      const w = 130 + hash(i, 2) * 190;
      const color = i % 2 === 0 ? "rgba(255, 214, 178, 0.55)" : "rgba(255, 176, 150, 0.5)";
      wrapped(i * STRIP / 9 + hash(i, 3) * 60, w, function (x) {
        pen.fillStyle = color;
        pen.beginPath();
        roundBox(pen, x - w / 2, y, w, 15, 8);
        roundBox(pen, x - w * 0.32, y - 11, w * 0.5, 18, 9);
        roundBox(pen, x - w * 0.1, y + 9, w * 0.52, 12, 6);
        pen.fill();
      });
    }
  }

  function paintDuskFar(pen) {
    paintHill(pen, 60, 46, 1.2, 260, "#eb9d92");
    paintHill(pen, 104, 40, 3.4, 260, "#db868d");
    // A sleepy far away village: just tiny shapes.
    for (let i = 0; i < 26; i++) {
      const x = i * STRIP / 26 + hash(i, 11) * 30;
      const h = 12 + hash(i, 12) * 14;
      wrapped(x, 30, function (px) {
        const base = hillY(px, 104, 40, 3.4) + 6;
        box(pen, px - 9, base - h, 18, h + 8, "#d17b89");
        pen.beginPath();
        polygon(pen, [px - 12, base - h, px, base - h - 9, px + 12, base - h]);
        pen.fillStyle = "#c56e84";
        pen.fill();
        if (hash(i, 13) < 0.6) box(pen, px - 2, base - h + 5, 4, 5, "#ffd9a0");
      });
    }
    // The clock tower.
    for (let i = 0; i < 2; i++) {
      wrapped(330 + i * 820, 40, function (px) {
        const base = hillY(px, 104, 40, 3.4) + 8;
        box(pen, px - 9, base - 66, 18, 74, "#cd7788");
        box(pen, px + 3, base - 66, 6, 74, "#c16c82");
        pen.beginPath();
        polygon(pen, [px - 13, base - 66, px, base - 92, px + 13, base - 66]);
        pen.fillStyle = "#b9637f";
        pen.fill();
        pen.beginPath();
        circle(pen, px, base - 54, 5);
        pen.fillStyle = "#ffe1ad";
        pen.fill();
      });
    }
  }

  function paintDuskTown(pen) {
    const walls = ["#c97f8c", "#d58f8d", "#bd7390", "#dc9d90"];
    const roofs = ["#a75d82", "#b26483", "#9b557e"];
    paintHill(pen, 74, 46, 5.1, 330, "#b56c8a");
    // Four rows of houses, back row first, each a bit lower.
    for (let row = 0; row < 4; row++) {
      const count = 27 - row * 2;
      for (let i = 0; i < count; i++) {
        const seed = row * 100 + i;
        const x = i * STRIP / count + hash(seed, 21) * 18;
        const w = 34 + hash(seed, 22) * 18;
        const h = 22 + hash(seed, 23) * 18;
        if (hash(seed, 24) < 0.14) continue;   // leave some gaps for trees
        wrapped(x, 50, function (px) {
          const base = hillY(px, 74, 46, 5.1) + 30 + row * 40;
          paintSmallHouse(pen, px, base, w, h, pick(walls, seed, 25), pick(roofs, seed, 26), "#ffdc9c", seed);
        });
      }
      paintHill(pen, 74 + 40 + row * 40, 46, 5.1, 330, mix("#b56c8a", "#8f4f80", row / 3));
    }
  }

  // Big rooftops close to us.
  function paintDuskRooftops(pen) {
    const walls = ["#94547f", "#a05c81", "#894c7c"];
    const roofs = ["#7a4175", "#844775", "#713b70"];
    const count = 10;
    for (let i = 0; i < count; i++) {
      const w = 150 + hash(i, 31) * 44;
      const top = 70 + hash(i, 32) * 70;
      const wall = pick(walls, i, 33);
      const roof = pick(roofs, i, 34);
      wrapped(i * STRIP / count + 60, 120, function (x) {
        const left = x - w / 2;
        box(pen, left, top, w, 300, wall);
        box(pen, left + w * 0.72, top, w * 0.28, 300, darker(wall, 0.12));
        box(pen, left, top, w, 7, darker(wall, 0.2));
        // chimney, then the roof in front of it
        box(pen, left + w * 0.2, top - 62, 17, 40, wall);
        box(pen, left + w * 0.2 - 3, top - 66, 23, 7, roof);
        paintTiledRoof(pen, left - 10, top + 2, w + 20, 40, roof, 14);
        // windows with shutters and a flower box
        for (let k = 0; k < 3; k++) {
          const wx = left + w * (k + 0.5) / 3 - 9;
          const lit = hash(i * 9 + k, 35) < 0.55;
          box(pen, wx - 8, top + 24, 6, 27, roof);
          box(pen, wx + 20, top + 24, 6, 27, roof);
          paintWindow(pen, wx, top + 24, 18, 27, lit ? "#f6b57e" : "#6d3a6c", lighter(wall, 0.14));
          box(pen, wx - 5, top + 53, 28, 6, darker(roof, 0.12));
        }
      });
    }
  }

  // Paper flags on strings between tall poles. They flutter, so they are live.
  const FLAG_COLORS = ["#f2a65e", "#e98a86", "#8fae9f", "#f6cf8c", "#c67b9b"];

  function drawPaperFlags(ctx, view, t) {
    const tile = 280;
    const slide = layerY(view, 0.42);
    eachTile(view, 0.42, tile, function (i, x) {
      const y1 = 128 + hash(i, 41) * 56 + slide;
      const y2 = 128 + hash(i + 1, 41) * 56 + slide;
      const sag = 46;
      box(ctx, x - 2.5, y1 - 8, 5, 330, "#a96280");
      ctx.beginPath();
      circle(ctx, x, y1 - 9, 5);
      ctx.fillStyle = "#f6cf8c";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + tile / 2, (y1 + y2) / 2 + sag * 2, x + tile, y2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#a96280";
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const u = (k + 0.75) / 8.5;
        // The same curve as the string above, so flags hang right on it.
        const fx = x + tile * u;
        const middle = (y1 + y2) / 2 + sag * 2;
        const fy = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * middle + u * u * y2;
        const blow = Math.sin(t * 2.4 + i * 1.7 + k * 0.8) * 4;
        drawOneFlag(ctx, fx, fy, blow, pick(FLAG_COLORS, i * 8 + k, 42));
      }
    });
  }

  function drawOneFlag(ctx, x, y, blow, color) {
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x + 11, y);
    ctx.lineTo(x + 11 + blow, y + 20);
    // zigzag bottom edge, as if cut with scissors
    for (let i = 1; i <= 4; i++) {
      const down = i % 2 === 1 ? 25 : 20;
      ctx.lineTo(x + 11 + blow - i * 5.5, y + down);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    // a little cut-out diamond
    ctx.beginPath();
    polygon(ctx, [x + blow * 0.4, y + 6, x + 4 + blow * 0.5, y + 11, x + blow * 0.6, y + 16, x - 4 + blow * 0.5, y + 11]);
    ctx.fillStyle = "rgba(255, 240, 214, 0.65)";
    ctx.fill();
  }


  // ==========================================================
  //  NIGHT: a canal town with glowing windows and lanterns
  // ==========================================================

  function paintNightStars(pen) {
    for (let i = 0; i < 150; i++) {
      const size = 0.6 + hash(i, 51) * 1.2;
      const y = hash(i, 53) * 300;
      pen.fillStyle = "rgba(225, 240, 255, " + (0.25 + hash(i, 54) * 0.5) * (1 - y / 380) + ")";
      wrapped(hash(i, 52) * STRIP, 4, function (x) {
        pen.beginPath();
        circle(pen, x, y, size);
        pen.fill();
      });
    }
  }

  // Far away domes and towers, in one flat color.
  function paintNightFar(pen) {
    const color = "#326a8b";
    box(pen, 0, 130, STRIP + OVERLAP, 150, color);
    for (let i = 0; i < 22; i++) {
      const w = 34 + hash(i, 61) * 38;
      const h = 34 + hash(i, 62) * 58;
      const kind = Math.floor(hash(i, 63) * 3);
      wrapped(i * STRIP / 22, 60, function (x) {
        const top = 150 - h;
        box(pen, x - w / 2, top, w, h, color);
        pen.beginPath();
        if (kind === 0) {
          oval(pen, x, top, w / 2, w * 0.45);
          pen.rect(x - 1.5, top - w * 0.45 - 12, 3, 14);
        } else if (kind === 1) {
          polygon(pen, [x - w / 2 - 3, top, x, top - 42, x + w / 2 + 3, top]);
        } else {
          pen.rect(x - w / 4, top - 14, w / 2, 16);
          polygon(pen, [x - w / 4 - 3, top - 14, x, top - 26, x + w / 4 + 3, top - 14]);
        }
        pen.fillStyle = color;
        pen.fill();
        for (let k = 0; k < 3; k++) {
          if (hash(i * 5 + k, 64) < 0.5) box(pen, x - 8 + k * 7, top + 12 + k * 9, 3, 5, "#d8cf9d");
        }
      });
    }
  }

  // A tall, narrow canal house. base is the water line or street.
  function paintCanalHouse(pen, x, base, w, h, wall, glass, seed, unit) {
    const left = x - w / 2;
    const top = base - h;
    const trim = lighter(wall, 0.14);
    box(pen, left, top, w, h, wall);
    // three kinds of roof fronts: steps, a bell shape, or a point
    const kind = Math.floor(hash(seed, 71) * 3);
    pen.fillStyle = wall;
    pen.beginPath();
    if (kind === 0) {
      pen.rect(left + w * 0.14, top - unit, w * 0.72, unit + 1);
      pen.rect(left + w * 0.28, top - unit * 2, w * 0.44, unit + 1);
      pen.rect(left + w * 0.4, top - unit * 2.8, w * 0.2, unit + 1);
    } else if (kind === 1) {
      pen.moveTo(left, top + 1);
      pen.quadraticCurveTo(left + w * 0.3, top - unit * 0.4, left + w * 0.3, top - unit * 2);
      pen.quadraticCurveTo(x, top - unit * 3.6, left + w * 0.7, top - unit * 2);
      pen.quadraticCurveTo(left + w * 0.7, top - unit * 0.4, left + w, top + 1);
    } else {
      polygon(pen, [left - 2, top + 1, x, top - unit * 2.8, left + w + 2, top + 1]);
    }
    pen.fill();
    box(pen, left, top, w, Math.max(1.5, unit * 0.18), trim);
    // shaded right side
    box(pen, left + w * 0.76, top, w * 0.24, h, darker(wall, 0.2));
    // rows of windows, some awake and some asleep
    const columns = w > unit * 4.4 ? 3 : 2;
    const ww = unit * 0.62;
    for (let wy = top + unit * 0.7, row = 0; wy < base - unit * 1.6; wy += unit * 1.75, row++) {
      for (let c = 0; c < columns; c++) {
        const wx = left + w * (c + 1) / (columns + 1) - ww / 2;
        const lit = hash(seed * 31 + row * 5 + c, 72) < 0.48;
        paintWindow(pen, wx, wy, ww, unit, lit ? glass : darker(wall, 0.35), trim);
      }
    }
    paintWindow(pen, x - ww / 2, top - unit * 1.2, ww, unit * 0.9, glass, trim);
  }

  function paintNightCanal(pen) {
    const walls = ["#2b5c86", "#30648a", "#28547f", "#356c8e"];
    const water = 190;
    const houses = 30;
    function paintRow() {
      for (let i = 0; i < houses; i++) {
        const w = 46 + hash(i, 81) * 14;
        const h = 78 + hash(i, 82) * 58;
        wrapped(i * STRIP / houses + 20, 50, function (x) {
          paintCanalHouse(pen, x, water, w, h, pick(walls, i, 83), "#f3d594", i, 12);
        });
      }
    }
    paintRow();
    // the canal, with the same houses upside down in the water
    box(pen, 0, water, STRIP + OVERLAP, 200, "#1f4f78");
    pen.save();
    pen.translate(0, water * 2);
    pen.scale(1, -1);
    pen.globalAlpha = 0.22;
    paintRow();
    pen.restore();
    box(pen, 0, water - 3, STRIP + OVERLAP, 5, "#417f97");
  }

  // Closer houses joined by little arched bridges.
  function paintNightNear(pen) {
    const walls = ["#214676", "#26507e", "#1f3f6e"];
    const street = 262;
    const slots = 5;
    const slotWidth = STRIP / slots;
    for (let i = 0; i < slots; i++) {
      // the bridge over the gap
      wrapped(i * slotWidth + 262, 120, function (x) {
        pen.beginPath();
        pen.moveTo(x - 84, street + 60);
        pen.lineTo(x - 84, street);
        pen.quadraticCurveTo(x, street - 46, x + 84, street);
        pen.lineTo(x + 84, street + 60);
        pen.lineTo(x + 52, street + 60);
        pen.quadraticCurveTo(x, street - 40, x - 52, street + 60);
        pen.closePath();
        pen.fillStyle = "#2a5681";
        pen.fill();
        pen.beginPath();
        pen.moveTo(x - 84, street - 2);
        pen.quadraticCurveTo(x, street - 48, x + 84, street - 2);
        pen.lineWidth = 5;
        pen.strokeStyle = "#3a6f94";
        pen.stroke();
      });
      // two or three big houses side by side
      for (let k = 0; k < 2; k++) {
        const seed = i * 3 + k;
        const w = 86 + hash(seed, 91) * 16;
        const h = 118 + hash(seed, 92) * 66;
        wrapped(i * slotWidth + 48 + k * 98, 70, function (x) {
          paintCanalHouse(pen, x, street + 60, w, h + 60, pick(walls, seed, 93), "#f0bd72", seed + 40, 22);
        });
      }
    }
    box(pen, 0, street + 40, STRIP + OVERLAP, 60, "#1b3a66");
    box(pen, 0, street + 40, STRIP + OVERLAP, 4, "#2d5c85");
  }

  // Bits of moonlight that slide on the water.
  function drawWaterSparkle(ctx, view, t) {
    const slide = layerY(view, 0.2);
    eachTile(view, 0.2, 80, function (i, x) {
      for (let k = 0; k < 3; k++) {
        const wide = 14 + 18 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1 + k * 2));
        const px = x + hash(i * 3 + k, 95) * 80 + Math.sin(t * 0.7 + i + k) * 5;
        const py = 408 + k * 24 + hash(i * 3 + k, 96) * 14 + slide;
        box(ctx, px - wide / 2, py, wide, 2, "rgba(190, 235, 225, 0.32)");
      }
    });
  }

  function drawTwinkles(ctx, view, t) {
    eachTile(view, 0.02, 150, function (i, x) {
      const shine = 0.5 + 0.5 * Math.sin(t * 2 + i * 2.7);
      const px = x + hash(i, 97) * 120;
      const py = 24 + hash(i, 98) * 170;
      const reach = 2.5 + shine * 3.5;
      ctx.beginPath();
      star(ctx, px, py, 4, reach, 1, 0);
      ctx.fillStyle = "rgba(255, 252, 232, 0.85)";
      ctx.fill();
    });
  }

  // Round paper lanterns on a long string, glowing softly.
  function drawLanternStrings(ctx, view, t) {
    const tile = 320;
    const slide = layerY(view, 0.42);
    eachTile(view, 0.42, tile, function (i, x) {
      const y1 = 150 + hash(i, 101) * 50 + slide;
      const y2 = 150 + hash(i + 1, 101) * 50 + slide;
      const middle = (y1 + y2) / 2 + 84;
      box(ctx, x - 2.5, y1 - 6, 5, 300, "#2f6285");
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.quadraticCurveTo(x + tile / 2, middle, x + tile, y2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#4d86a0";
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const u = (k + 0.9) / 4.8;
        const lx = x + tile * u + Math.sin(t * 1.4 + i + k * 1.3) * 2;
        const ly = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * middle + u * u * y2 + 10;
        const color = pick(["#f0b765", "#e58f76", "#e9cf8e"], i * 4 + k, 102);
        glow(ctx, lx, ly, 34, "255, 190, 110", 0.55 + 0.1 * Math.sin(t * 3 + k + i));
        ctx.beginPath();
        oval(ctx, lx, ly, 8, 9);
        ctx.fillStyle = color;
        ctx.fill();
        box(ctx, lx - 4, ly - 11, 8, 3, "#3a6a88");
        box(ctx, lx - 4, ly + 8, 8, 3, "#3a6a88");
      }
    });
  }


  // ==========================================================
  //  DAWN: green hills, windmills and kites
  // ==========================================================

  function paintDawnClouds(pen) {
    for (let i = 0; i < 8; i++) {
      const y = 50 + hash(i, 111) * 170;
      const size = 20 + hash(i, 112) * 18;
      wrapped(i * STRIP / 8 + hash(i, 113) * 70, size * 4, function (x) {
        pen.beginPath();
        circle(pen, x - size * 1.3, y, size * 0.65);
        circle(pen, x - size * 0.3, y - size * 0.35, size);
        circle(pen, x + size * 0.9, y - size * 0.05, size * 0.75);
        roundBox(pen, x - size * 2.2, y, size * 4.2, size * 0.66, size * 0.33);
        pen.fillStyle = "rgba(255, 248, 236, 0.72)";
        pen.fill();
        pen.beginPath();
        roundBox(pen, x - size * 1.7, y + size * 0.36, size * 3.6, size * 0.3, size * 0.15);
        pen.fillStyle = "rgba(247, 190, 190, 0.45)";
        pen.fill();
      });
    }
  }

  function paintDawnFar(pen) {
    paintHill(pen, 62, 62, 0.7, 260, "#dcdcc4");
    paintHill(pen, 108, 44, 2.9, 260, "#c6d9b2");
    for (let i = 0; i < 40; i++) {
      wrapped(hash(i, 121) * STRIP, 14, function (x) {
        const y = hillY(x, 108, 44, 2.9) + 3;
        pen.beginPath();
        oval(pen, x, y - 6, 6 + hash(i, 122) * 5, 8);
        pen.fillStyle = "#b6cfa5";
        pen.fill();
      });
    }
  }

  // Hills with curved garden rows, and a few red roofs.
  function paintDawnFields(pen) {
    paintHill(pen, 74, 52, 4.4, 330, "#aacf97");
    const stripes = ["#a0c98f", "#b6d7a0", "#98c38b", "#aed29a", "#90bd87"];
    for (let i = 0; i < stripes.length; i++) {
      paintHill(pen, 100 + i * 32, 50 - i * 5, 4.4 + i * 0.22, 330, stripes[i]);
    }
    for (let i = 0; i < 15; i++) {
      const x = i * STRIP / 15 + hash(i, 131) * 60;
      const lower = 34 + hash(i, 132) * 80;
      wrapped(x, 60, function (px) {
        const base = hillY(px, 74, 52, 4.4) + lower;
        if (i % 3 === 0) {
          paintSmallHouse(pen, px, base, 34, 20, "#f1dfc2", "#dc9a84", "#fff6d8", i);
          paintBush(pen, px + 25, base + 38, 11, "#83b47e");
          box(pen, px - 24, base + 26, 60, 18, "#a0c98f");
        } else {
          paintRoundTree(pen, px, base + 8, 13 + hash(i, 133) * 5, "#86b780", "#a08c72");
        }
      });
    }
  }

  function paintBush(pen, x, y, size, color) {
    pen.beginPath();
    circle(pen, x - size * 0.8, y, size * 0.8);
    circle(pen, x, y - size * 0.5, size);
    circle(pen, x + size * 0.9, y, size * 0.75);
    pen.fillStyle = color;
    pen.fill();
  }

  // A tree like a wooden toy: a ball on a stick, with its shady side.
  function paintRoundTree(pen, x, base, size, leaf, trunk) {
    box(pen, x - size * 0.13, base - size * 1.6, size * 0.26, size * 1.8, trunk);
    pen.beginPath();
    circle(pen, x, base - size * 2, size);
    pen.fillStyle = darker(leaf, 0.13);
    pen.fill();
    pen.beginPath();
    circle(pen, x - size * 0.16, base - size * 2.14, size * 0.82);
    pen.fillStyle = leaf;
    pen.fill();
    pen.beginPath();
    circle(pen, x - size * 0.36, base - size * 2.36, size * 0.34);
    pen.fillStyle = lighter(leaf, 0.2);
    pen.fill();
  }

  function paintTallTree(pen, x, base, size, leaf) {
    pen.beginPath();
    pen.moveTo(x, base - size * 4);
    pen.quadraticCurveTo(x + size * 1.2, base - size, x, base);
    pen.quadraticCurveTo(x - size * 1.2, base - size, x, base - size * 4);
    pen.fillStyle = leaf;
    pen.fill();
    pen.beginPath();
    pen.moveTo(x, base - size * 4);
    pen.quadraticCurveTo(x + size * 1.2, base - size, x, base);
    pen.quadraticCurveTo(x + size * 0.4, base - size, x, base - size * 4);
    pen.fillStyle = darker(leaf, 0.12);
    pen.fill();
  }

  function paintDawnNear(pen) {
    const leaves = ["#74ab7a", "#7db47d", "#6ba274"];
    for (let i = 0; i < 24; i++) {
      const x = i * STRIP / 24 + hash(i, 141) * 34;
      const size = 20 + hash(i, 142) * 12;
      wrapped(x, 60, function (px) {
        const base = hillY(px, 128, 40, 1.9) + 14;
        const kind = hash(i, 143);
        if (kind < 0.42) paintRoundTree(pen, px, base, size, pick(leaves, i, 144), "#957b66");
        else if (kind < 0.72) paintTallTree(pen, px, base, size * 0.8, pick(leaves, i, 144));
        else paintBush(pen, px, base, size * 0.8, pick(leaves, i, 144));
      });
    }
    paintHill(pen, 128, 40, 1.9, 300, "#82b983");
    paintHill(pen, 160, 34, 2.4, 300, "#76af7b");
    // a white garden fence that follows the hill
    pen.lineWidth = 3;
    pen.strokeStyle = "rgba(255, 250, 232, 0.5)";
    pen.beginPath();
    for (let x = 0; x <= STRIP + 16; x += 16) {
      const y = hillY(x, 160, 34, 2.4);
      pen.moveTo(x, y + 6);
      pen.lineTo(x, y - 12);
      pen.moveTo(x, y - 6);
      pen.lineTo(x + 16, hillY(x + 16, 160, 34, 2.4) - 6);
    }
    pen.stroke();
  }

  // The windmills turn, so they are drawn live on top of the fields.
  function drawWindmills(ctx, view, t) {
    const speed = 0.2;
    const slide = layerY(view, speed);
    eachTile(view, speed, 460, function (i, x) {
      const px = x + 80 + hash(i, 151) * 260;
      const layerX = px + view.x * speed;
      const base = 210 + hillY(layerX, 74, 52, 4.4) + 22 + slide;
      ctx.beginPath();
      polygon(ctx, [px - 17, base, px - 10, base - 58, px + 10, base - 58, px + 17, base]);
      ctx.fillStyle = "#f6e6cb";
      ctx.fill();
      ctx.beginPath();
      polygon(ctx, [px + 5, base, px + 3, base - 58, px + 10, base - 58, px + 17, base]);
      ctx.fillStyle = "#e3cdb0";
      ctx.fill();
      ctx.beginPath();
      polygon(ctx, [px - 13, base - 57, px, base - 74, px + 13, base - 57]);
      ctx.fillStyle = "#dd9b88";
      ctx.fill();
      ctx.save();
      ctx.translate(px, base - 60);
      ctx.rotate(t * 0.5 + i);
      for (let k = 0; k < 4; k++) {
        ctx.rotate(TAU / 4);
        box(ctx, -1.2, -44, 2.4, 44, "#c3a78e");
        box(ctx, 1.2, -43, 9, 31, "rgba(255, 250, 238, 0.9)");
      }
      ctx.restore();
    });
  }

  const KITE_COLORS = [["#ef8f9f", "#fbd08d"], ["#8cc2c4", "#fdf0cf"], ["#f4ab74", "#e98ba4"], ["#a99bd0", "#fbd9a4"]];

  function drawKites(ctx, view, t) {
    const speed = 0.3;
    const slide = layerY(view, speed);
    eachTile(view, speed, 400, function (i, x) {
      const px = x + 40 + hash(i, 161) * 260 + Math.sin(t * 0.7 + i * 2) * 14;
      const py = 70 + hash(i, 162) * 100 + Math.sin(t * 1.1 + i * 1.3) * 9 + slide;
      const size = 20 + hash(i, 163) * 10;
      const colors = pick(KITE_COLORS, i, 164);
      // the long string down to somebody on the hill
      ctx.beginPath();
      ctx.moveTo(px, py + size * 0.4);
      ctx.quadraticCurveTo(px - 60, py + 130, px - 130, 420);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = "rgba(255, 252, 240, 0.7)";
      ctx.stroke();
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(0.35 + Math.sin(t * 1.3 + i) * 0.12);
      // the wavy tail with paper bows
      ctx.beginPath();
      ctx.moveTo(0, size * 1.3);
      for (let k = 1; k <= 8; k++) {
        ctx.lineTo(Math.sin(t * 4 + k * 0.9) * k * 0.9, size * 1.3 + k * 7);
      }
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = colors[0];
      ctx.stroke();
      for (let k = 2; k <= 8; k += 3) {
        const bx = Math.sin(t * 4 + k * 0.9) * k * 0.9;
        const by = size * 1.3 + k * 7;
        ctx.beginPath();
        polygon(ctx, [bx - 6, by - 3, bx + 6, by + 3, bx + 6, by - 3, bx - 6, by + 3]);
        ctx.fillStyle = colors[1];
        ctx.fill();
      }
      // the diamond: four triangles in two colors
      ctx.beginPath();
      polygon(ctx, [0, -size, size * 0.75, 0, 0, size * 1.3, -size * 0.75, 0]);
      ctx.fillStyle = colors[0];
      ctx.fill();
      ctx.beginPath();
      polygon(ctx, [0, -size, 0, 0, -size * 0.75, 0]);
      polygon(ctx, [0, 0, size * 0.75, 0, 0, size * 1.3]);
      ctx.fillStyle = colors[1];
      ctx.fill();
      ctx.restore();
    });
  }


  // ==========================================================
  //  PUTTING THE BACKGROUND TOGETHER
  // ==========================================================

  function buildDusk() {
    return {
      clouds: makeStrip(0, 270, 0.03, null, paintDuskClouds),
      far: makeStrip(165, 260, 0.09, "#db868d", paintDuskFar),
      middle: makeStrip(222, 330, 0.2, "#8f4f80", paintDuskTown),
      near: makeStrip(252, 300, 0.42, "#894c7c", paintDuskRooftops)
    };
  }

  function buildNight() {
    return {
      clouds: makeStrip(0, 310, 0.02, null, paintNightStars),
      far: makeStrip(150, 280, 0.09, "#326a8b", paintNightFar),
      middle: makeStrip(210, 330, 0.2, "#1f4f78", paintNightCanal),
      near: makeStrip(190, 350, 0.42, "#1b3a66", paintNightNear)
    };
  }

  function buildDawn() {
    return {
      clouds: makeStrip(0, 270, 0.03, null, paintDawnClouds),
      far: makeStrip(165, 260, 0.09, "#c6d9b2", paintDawnFar),
      middle: makeStrip(210, 330, 0.2, "#90bd87", paintDawnFields),
      near: makeStrip(240, 300, 0.42, "#76af7b", paintDawnNear)
    };
  }

  // Finished layers are kept here. Only the last two themes are kept,
  // because these pictures are big and use a lot of memory.
  let builtLayers = [];

  function layersFor(name) {
    for (let i = 0; i < builtLayers.length; i++) {
      if (builtLayers[i].name === name) return builtLayers[i].layers;
    }
    let build = buildDusk;
    if (name === "night") build = buildNight;
    if (name === "dawn") build = buildDawn;
    if (added[name]) build = added[name].build;
    const layers = build();
    builtLayers.push({ name: name, layers: layers });
    if (builtLayers.length > 2) builtLayers.shift();
    return layers;
  }

  function drawSky(ctx, view, c) {
    ctx.fillStyle = gradient(ctx, "sky-" + c.name, 0, 0, 0, view.h * 0.86, c.skyStops);
    ctx.fillRect(0, -view.sky, view.w, view.sky + view.h + view.soil);
    // The sun or moon: a disc with two flat rings of light.
    const x = view.w * c.sunX;
    const y = c.sunY + layerY(view, 0.05);
    ctx.save();
    ctx.fillStyle = c.sun;
    for (let ring = 2; ring >= 0; ring--) {
      ctx.globalAlpha = ring === 0 ? 1 : 0.2 - ring * 0.05;
      ctx.beginPath();
      circle(ctx, x, y, c.sunSize * (1 + ring * 0.45));
      ctx.fill();
    }
    ctx.restore();
    if (c.name === "night") drawMoonSpots(ctx, x, y, c.sunSize);
  }

  function drawMoonSpots(ctx, x, y, size) {
    ctx.beginPath();
    circle(ctx, x - size * 0.3, y - size * 0.2, size * 0.2);
    circle(ctx, x + size * 0.28, y + size * 0.3, size * 0.26);
    circle(ctx, x + size * 0.3, y - size * 0.42, size * 0.12);
    ctx.fillStyle = "#e6dab4";
    ctx.fill();
  }

  // The view we were given may miss numbers. This one never does.
  const safeView = { x: 0, y: 0, w: 960, h: 540, sky: 0, soil: 0 };

  function background(ctx, view, theme, t) {
    const c = themeOf(theme);
    const time = num(t, 0);
    const v = safeView;
    v.x = num(view && view.x, 0);
    v.y = num(view && view.y, 0);
    v.w = num(view && view.w, 960);
    v.h = num(view && view.h, 540);
    v.sky = num(view && view.sky, 0);        // a tall window shows more sky above the picture...
    v.soil = num(view && view.soil, 0);      // ...and more below it
    const layers = layersFor(c.name);
    const live = added[c.name] ? added[c.name].live : {};
    nowTheme = c.name;

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.rect(0, -v.sky, v.w, v.sky + v.h + v.soil);
    ctx.clip();

    drawSky(ctx, v, c);
    drawStrip(ctx, layers.clouds, v, c.name === "night" ? 0 : time * 4);
    if (c.name === "night") drawTwinkles(ctx, v, time);
    drawStrip(ctx, layers.far, v);
    drawStrip(ctx, layers.middle, v);
    if (c.name === "night") drawWaterSparkle(ctx, v, time);
    if (c.name === "dawn") drawWindmills(ctx, v, time);
    if (c.name === "dawn") drawKites(ctx, v, time);
    if (c.name === "dusk") drawPaperFlags(ctx, v, time);
    if (c.name === "night") drawLanternStrings(ctx, v, time);
    if (live.back) live.back(ctx, v, time);
    drawStrip(ctx, layers.near, v);
    if (live.front) live.front(ctx, v, time);

    // A thin veil of air, so the game in front looks sharper.
    box(ctx, 0, -v.sky, v.w, v.sky + v.h + v.soil, c.haze);
    ctx.restore();
  }


  // ==========================================================
  //  THE GROUND
  // ==========================================================

  // How high is the ground at this x? Looks between the two nearest points.
  function surfaceY(pts, x) {
    let low = 0;
    let high = pts.length - 1;
    if (x <= pts[low].x) return pts[low].y;
    if (x >= pts[high].x) return pts[high].y;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (pts[middle].x <= x) low = middle;
      else high = middle;
    }
    const gap = pts[high].x - pts[low].x;
    if (gap <= 0) return pts[high].y;
    const part = (x - pts[low].x) / gap;
    return pts[low].y + (pts[high].y - pts[low].y) * part;
  }

  // Trace the walkable line, moved down by "drop" pixels.
  function traceSurface(ctx, pts, drop) {
    ctx.moveTo(pts[0].x, pts[0].y + drop);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y + drop);
  }

  // A darker band of earth. Its wobble depends on world x, so it stays put.
  function paintEarthBand(ctx, pts, drop, bottom, color) {
    const step = 16;
    const left = Math.floor(pts[0].x / step) * step;
    const right = pts[pts.length - 1].x + step;
    ctx.beginPath();
    ctx.moveTo(left, bottom + 4);
    for (let x = left; x <= right; x += step) {
      const wobble = Math.sin(x * 0.021 + drop) * 9 + Math.sin(x * 0.053 + drop * 2) * 4;
      ctx.lineTo(x, surfaceY(pts, x) + drop + wobble);
    }
    ctx.lineTo(right, bottom + 4);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Old lost toys buried in the ground: gears, buttons, marbles and stars.
  function paintBuriedToys(ctx, pts, bottom, c) {
    const cell = 92;
    const first = Math.floor(pts[0].x / cell) - 1;
    const last = Math.floor(pts[pts.length - 1].x / cell) + 1;
    ctx.fillStyle = c.buried;
    for (let i = first; i <= last; i++) {
      for (let row = 0; row < 3; row++) {
        const seed = i * 3 + row;
        if (hash(seed, 201) < 0.35) continue;
        const x = i * cell + hash(seed, 202) * cell;
        const y = surfaceY(pts, x) + 50 + row * 62 + hash(seed, 203) * 30;
        if (y > bottom + 20) continue;
        const size = 7 + hash(seed, 204) * 6;
        const kind = Math.floor(hash(seed, 205) * 4);
        ctx.beginPath();
        if (kind === 0) {
          star(ctx, x, y, 8, size * 1.2, size * 0.85, hash(seed, 206) * 2);
          ctx.moveTo(x + size * 0.4, y);
          ctx.arc(x, y, size * 0.4, 0, TAU, true);
        } else if (kind === 1) {
          circle(ctx, x, y, size);
          ctx.moveTo(x - 0.8, y);
          ctx.arc(x - 3, y, 1.8, 0, TAU, true);
          ctx.moveTo(x + 4.8, y);
          ctx.arc(x + 3, y, 1.8, 0, TAU, true);
        } else if (kind === 2) {
          roundBox(ctx, x - size, y - size * 0.5, size * 2, size, 4);
        } else {
          star(ctx, x, y, 5, size, size * 0.5, hash(seed, 206) * 2);
        }
        ctx.fill();
      }
    }
  }

  // The top layer hangs over the earth in scallops, like a market cloth.
  const SCALLOP = 28;

  function traceCap(ctx, pts, thick) {
    traceSurface(ctx, pts, -4);
    const first = Math.floor(pts[0].x / SCALLOP) - 1;
    const last = Math.floor(pts[pts.length - 1].x / SCALLOP) + 1;
    const rightX = (last + 1) * SCALLOP;
    ctx.lineTo(rightX, surfaceY(pts, rightX) - 4);
    ctx.lineTo(rightX, surfaceY(pts, rightX) + thick);
    for (let i = last; i >= first; i--) {
      const x = i * SCALLOP;
      const middle = x + SCALLOP / 2;
      ctx.quadraticCurveTo(middle, surfaceY(pts, middle) + thick + 17, x, surfaceY(pts, x) + thick);
    }
    ctx.lineTo(first * SCALLOP, pts[0].y - 4);
    ctx.closePath();
  }

  // A small pattern on every scallop, different in each theme.
  // A theme can choose with  marks: "grass", "dots", "seams" or "none".
  function paintCapPattern(ctx, pts, c) {
    const marks = c.marks || { dusk: "dots", night: "seams" }[c.name] || "grass";
    if (marks === "none") return;
    const first = Math.floor(pts[0].x / SCALLOP) - 1;
    const last = Math.floor(pts[pts.length - 1].x / SCALLOP) + 1;
    ctx.beginPath();
    for (let i = first; i <= last; i++) {
      const x = i * SCALLOP + SCALLOP / 2;
      const y = surfaceY(pts, x);
      if (marks === "dots") {
        // sewn-on dots
        circle(ctx, x, y + 13, 3);
      } else if (marks === "seams") {
        // gaps between paving stones
        const edge = i * SCALLOP;
        ctx.rect(edge - 1.2, surfaceY(pts, edge) + 5, 2.4, 10);
      } else {
        // blades of grass
        ctx.moveTo(x - 5, y + 7);
        ctx.lineTo(x - 3.5, y + 16);
        ctx.lineTo(x - 2, y + 7);
        ctx.moveTo(x + 3, y + 9);
        ctx.lineTo(x + 4.5, y + 19);
        ctx.lineTo(x + 6, y + 9);
      }
    }
    ctx.fillStyle = c.trim;
    ctx.fill();
  }

  // Tiny plants and pebbles standing on the ground. Only decoration.
  function paintTufts(ctx, pts, c) {
    const cell = 64;
    const left = pts[0].x + 12;
    const right = pts[pts.length - 1].x - 12;
    const first = Math.floor(left / cell);
    const last = Math.floor(right / cell);
    for (let i = first; i <= last; i++) {
      const x = i * cell + hash(i, 211) * cell;
      if (x < left || x > right || hash(i, 212) < 0.4) continue;
      const y = surfaceY(pts, x) - 1;
      ctx.beginPath();
      if (hash(i, 213) < 0.3 && c.name !== "dawn") {
        // a pair of pebbles
        oval(ctx, x, y - 1.5, 5, 3.5);
        oval(ctx, x + 7, y - 1, 3, 2.4);
        ctx.fillStyle = c.capDark;
        ctx.fill();
        continue;
      }
      for (let k = -1; k <= 1; k++) {
        const lean = k * 5 + (hash(i, 214) - 0.5) * 4;
        ctx.moveTo(x + k * 2.6 - 1.8, y + 1);
        ctx.quadraticCurveTo(x + k * 2.6, y - 6, x + lean, y - 10 + Math.abs(k) * 3);
        ctx.quadraticCurveTo(x + k * 2.6 + 1.6, y - 5, x + k * 2.6 + 1.8, y + 1);
      }
      ctx.fillStyle = c.plant;
      ctx.fill();
      if (hash(i, 215) < 0.45) {
        ctx.beginPath();
        circle(ctx, x + (hash(i, 214) - 0.5) * 4, y - 11, 2.6);
        ctx.fillStyle = c.flower;
        ctx.fill();
      }
    }
  }

  function ground(ctx, pts, bottom, theme) {
    if (!pts || pts.length < 2) return;
    const c = themeOf(theme);
    const firstPoint = pts[0];
    const lastPoint = pts[pts.length - 1];
    const deep = num(bottom, firstPoint.y + 400);

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    paintTufts(ctx, pts, c);

    // Everything from here to restore() stays inside the ground shape.
    ctx.save();
    ctx.beginPath();
    traceSurface(ctx, pts, 0);
    ctx.lineTo(lastPoint.x, deep);
    ctx.lineTo(firstPoint.x, deep);
    ctx.closePath();
    ctx.fillStyle = c.groundTop;
    ctx.fill();
    ctx.clip();
    paintEarthBand(ctx, pts, 84, deep, c.groundMid);
    paintEarthBand(ctx, pts, 168, deep, c.groundDeep);
    paintBuriedToys(ctx, pts, deep, c);
    // cliff sides: light on the left end, shade on the right end
    box(ctx, firstPoint.x, firstPoint.y, 7, deep - firstPoint.y, "rgba(255, 235, 200, 0.16)");
    box(ctx, lastPoint.x - 14, lastPoint.y, 14, deep - lastPoint.y, SHADOW);
    // the scalloped top, first its shadow and then the real one
    ctx.beginPath();
    traceCap(ctx, pts, 17);
    ctx.fillStyle = c.groundDeep;
    ctx.fill();
    ctx.beginPath();
    traceCap(ctx, pts, 12);
    ctx.fillStyle = c.cap;
    ctx.fill();
    paintCapPattern(ctx, pts, c);
    ctx.beginPath();
    traceSurface(ctx, pts, 3.5);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = c.capLight;
    ctx.stroke();
    ctx.restore();

    // The ink line: down one side, along the top, down the other side.
    ctx.beginPath();
    ctx.moveTo(firstPoint.x, deep);
    ctx.lineTo(firstPoint.x, firstPoint.y);
    traceSurfaceOnward(ctx, pts);
    ctx.lineTo(lastPoint.x, deep);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.ink;
    ctx.stroke();
    ctx.restore();
  }

  // Like traceSurface, but keeps going from where the pen already is.
  function traceSurfaceOnward(ctx, pts) {
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  }


  // ==========================================================
  //  PLATFORMS AND BLOCKS
  // ==========================================================

  function platform(ctx, p, theme, t) {
    const c = themeOf(theme);
    const w = Math.max(20, num(p.w, 100));
    begin(ctx, p.x, p.y);
    if (p.moving) drawTinPlatform(ctx, w, c, num(t, 0));
    else drawShelfPlatform(ctx, w, c);
    ctx.restore();
  }

  // A market shelf: one wooden plank with a striped cloth edge below it.
  function drawShelfPlatform(ctx, w, c) {
    const count = Math.max(2, Math.round((w - 8) / 15));
    const each = (w - 8) / count;
    for (let i = 0; i < count; i++) {
      const x = 4 + i * each;
      inked(ctx, function () {
        ctx.moveTo(x, 6);
        ctx.lineTo(x + each, 6);
        ctx.lineTo(x + each, 13);
        ctx.quadraticCurveTo(x + each / 2, 23, x, 13);
        ctx.closePath();
      }, i % 2 === 0 ? c.clothA : c.clothB, 2, c.ink);
    }
    toy(ctx, function () { roundBox(ctx, 0, 0, w, 11, 4); }, c.plank, 3, c.ink, function () {
      box(ctx, 0, 7, w, 5, SHADOW);
      box(ctx, 0, 1, w, 2.6, lighter(c.plank, 0.45));
      for (let x = 22; x < w - 12; x += 46) box(ctx, x, 5, 18, 1.4, darker(c.plank, 0.28));
    });
    rivet(ctx, 7, 5.5, 2);
    rivet(ctx, w - 7, 5.5, 2);
  }

  // A moving platform: a tin tray with little gears turning underneath.
  function drawTinPlatform(ctx, w, c, t) {
    drawGear(ctx, 16, 14, 8, t * 3, c.ink);
    drawGear(ctx, w - 16, 14, 8, -t * 3, c.ink);
    toy(ctx, function () { roundBox(ctx, 0, 0, w, 14, 6); }, "#f0c54e", 3, c.ink, function () {
      box(ctx, 0, 9, w, 6, SHADOW);
      box(ctx, 0, 1, w, 2.8, "#fff0b0");
      // painted arrows that say "I move"
      ctx.fillStyle = c.clothB;
      for (let x = 24; x < w - 22; x += 20) {
        ctx.beginPath();
        polygon(ctx, [x, 4.5, x + 6, 4.5, x + 11, 8, x + 6, 11.5, x, 11.5, x + 5, 8]);
        ctx.fill();
      }
    });
    rivet(ctx, 9, 7, 2.2);
    rivet(ctx, w - 9, 7, 2.2);
  }

  function drawGear(ctx, x, y, size, turn, ink) {
    inked(ctx, function () { star(ctx, x, y, 8, size, size * 0.72, turn); }, "#b9b4c4", 2.4, ink);
    ctx.beginPath();
    circle(ctx, x, y, size * 0.3);
    ctx.fillStyle = ink;
    ctx.fill();
  }

  // A solid block of stacked stones.
  function wall(ctx, b, theme) {
    const c = themeOf(theme);
    const w = Math.max(4, num(b.w, 44));
    const h = Math.max(4, num(b.h, 44));
    const rows = Math.max(1, Math.round(h / 22));
    const columns = Math.max(1, Math.round(w / 38));
    const rowHeight = h / rows;
    const stoneWidth = w / columns;
    const tones = [c.stone, c.stone, c.stoneLight, c.stoneDark];

    begin(ctx, b.x, b.y);
    toy(ctx, function () { roundBox(ctx, 0, 0, w, h, 5); }, c.mortar, 3, c.ink, function () {
      for (let row = 0; row < rows; row++) {
        const nudge = row % 2 === 0 ? 0 : -stoneWidth / 2;
        const extra = row % 2 === 0 ? 0 : 1;
        for (let i = 0; i < columns + extra; i++) {
          const x = i * stoneWidth + nudge + 1.5;
          const y = row * rowHeight + 1.5;
          const tone = mix(c.stone, pick(tones, row * 17 + i, 221), 0.6);
          ctx.beginPath();
          roundBox(ctx, x, y, stoneWidth - 3, rowHeight - 3, 4);
          ctx.fillStyle = tone;
          ctx.fill();
          box(ctx, x + 3, y + 1.5, stoneWidth - 9, 2, lighter(tone, 0.35));
          box(ctx, x + 2, y + rowHeight - 6.5, stoneWidth - 7, 3, darker(tone, 0.16));
        }
      }
      box(ctx, w - Math.min(12, w * 0.2), 0, Math.min(12, w * 0.2), h, SHADOW);
      box(ctx, 0, 0, w, 3.5, SHINE);
    });
    ctx.restore();
  }

  // A wooden toy box you can smash. The painted top on it is a hint!
  function crate(ctx, b, theme) {
    const c = themeOf(theme);
    const w = Math.max(10, num(b.w, 44));
    const h = Math.max(10, num(b.h, 44));
    const wood = "#e0a458";
    const frame = "#c47f3a";
    const edge = Math.min(w, h) * 0.17;

    begin(ctx, b.x, b.y);
    toy(ctx, function () { roundBox(ctx, 1, 1, w - 2, h - 2, 4); }, wood, 3, c.ink, function () {
      // planks with a little wood grain
      for (let i = 1; i < 4; i++) box(ctx, 0, h * i / 4, w, 1.8, darker(wood, 0.38));
      for (let i = 0; i < 4; i++) {
        box(ctx, w * (0.25 + hash(i, 231) * 0.2), h * (i + 0.45) / 4, w * 0.22, 1.2, darker(wood, 0.2));
      }
      // painted label
      ctx.beginPath();
      circle(ctx, w / 2, h / 2, Math.min(w, h) * 0.25);
      ctx.fillStyle = "#fff0cf";
      ctx.fill();
      drawTinyTop(ctx, w / 2, h / 2, Math.min(w, h) / 44);
      // frame boards
      box(ctx, 0, 0, w, edge, frame);
      box(ctx, 0, h - edge, w, edge, frame);
      box(ctx, 0, 0, edge, h, frame);
      box(ctx, w - edge, 0, edge, h, darker(frame, 0.16));
      box(ctx, edge, edge, w - edge * 2, 2.4, SHADOW);
      box(ctx, 0, h - edge * 0.45, w, edge * 0.5, SHADOW);
      box(ctx, 0, 1.5, w, 2.4, lighter(frame, 0.45));
      box(ctx, 1.5, 0, 2, h, lighter(frame, 0.3));
      line(ctx, 0, 0, edge, edge, 1.5, darker(frame, 0.4));
      line(ctx, w, 0, w - edge, edge, 1.5, darker(frame, 0.4));
      line(ctx, 0, h, edge, h - edge, 1.5, darker(frame, 0.4));
      line(ctx, w, h, w - edge, h - edge, 1.5, darker(frame, 0.4));
    });
    rivet(ctx, edge * 0.62, edge * 0.62, 1.8);
    rivet(ctx, w - edge * 0.62, edge * 0.62, 1.8);
    rivet(ctx, edge * 0.62, h - edge * 0.62, 1.8);
    rivet(ctx, w - edge * 0.62, h - edge * 0.62, 1.8);
    ctx.restore();
  }

  // The little spinning top painted on the crate label.
  function drawTinyTop(ctx, x, y, scale) {
    const s = scale;
    ctx.beginPath();
    ctx.moveTo(x, y + 8 * s);
    ctx.quadraticCurveTo(x + 9 * s, y, x + 6 * s, y - 4 * s);
    ctx.lineTo(x - 6 * s, y - 4 * s);
    ctx.quadraticCurveTo(x - 9 * s, y, x, y + 8 * s);
    ctx.fillStyle = "#d9504a";
    ctx.fill();
    box(ctx, x - 1.5 * s, y - 8 * s, 3 * s, 4 * s, "#8a4b3a");
  }


  // ==========================================================
  //  TREASURE
  // ==========================================================

  function coin(ctx, c, t) {
    const turn = num(t, 0) * 3.6 + num(c.x, 0) * 0.013;
    const wide = Math.max(0.14, Math.abs(Math.cos(turn)));   // thin when we see its edge
    const thick = (1 - wide) * 3.2;                          // and then the edge shows
    begin(ctx, c.x, c.y);
    inked(ctx, function () { oval(ctx, thick * 0.6, 0, 12 * wide + thick * 0.6, 12.5); }, "#b9671a", 2.8);
    ctx.beginPath();
    oval(ctx, -thick * 0.4, 0, 11.4 * wide, 11.6);
    ctx.fillStyle = "#ffc52e";
    ctx.fill();
    // raised rim, bright on the light side
    ctx.beginPath();
    ctx.ellipse(-thick * 0.4, 0, 9.4 * wide, 9.6, 0, 2.6, 5.2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff2b0";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-thick * 0.4, 0, 9.4 * wide, 9.6, 0, -0.5, 2);
    ctx.strokeStyle = "#e5951c";
    ctx.stroke();
    // the star stamp
    if (wide > 0.3) {
      ctx.beginPath();
      star(ctx, 0.8 * wide, 1, 5, 6.6, 3.1, 0, wide);
      ctx.fillStyle = "#c9741a";
      ctx.fill();
      ctx.beginPath();
      star(ctx, -0.3 * wide, 0, 5, 6.2, 2.9, 0, wide);
      ctx.fillStyle = "#fff0a8";
      ctx.fill();
    }
    ctx.restore();
  }

  const MARBLE_COLORS = [
    { glass: "#3fc4e0", swirl: "#ff5f8f", light: "#d6f8ff" },
    { glass: "#ff9340", swirl: "#fff07a", light: "#fff0d6" },
    { glass: "#9a78ff", swirl: "#62f0b4", light: "#f0e6ff" }
  ];

  function marble(ctx, m, t) {
    const time = num(t, 0);
    const which = Math.abs(Math.floor(num(m.i, 0))) % MARBLE_COLORS.length;
    const color = MARBLE_COLORS[which];
    begin(ctx, m.x, num(m.y, 0) + Math.sin(time * 2.2 + which) * 2.5);
    toy(ctx, function () { circle(ctx, 0, 0, 16); }, color.glass, 3, INK, function () {
      // the twisted ribbon of color inside the glass
      ctx.save();
      ctx.rotate(time * 0.9);
      for (let i = 0; i < 3; i++) {
        ctx.rotate(TAU / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(11, -7, 9, -20);
        ctx.quadraticCurveTo(18, -6, 0, 0);
        ctx.fillStyle = color.swirl;
        ctx.fill();
      }
      ctx.restore();
      roundShadow(ctx, -4, -4, 15, 15);
      // light that comes through the glass, bottom right
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0.35, 1.25);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = color.light;
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.ellipse(-6, -7, 5, 3, -0.7, 0, TAU);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    // twinkles around it, because marbles are rare
    ctx.fillStyle = "#fffbe0";
    for (let i = 0; i < 3; i++) {
      const angle = time * 0.8 + i * TAU / 3;
      const size = 3 + 2.4 * Math.sin(time * 4 + i * 2);
      ctx.beginPath();
      star(ctx, Math.cos(angle) * 23, Math.sin(angle) * 23, 4, Math.max(0.6, size), Math.max(0.3, size * 0.3), 0);
      ctx.fill();
    }
    ctx.restore();
  }

  // A star full of coins, hanging on a string. Bonk it!
  function pinata(ctx, p, t) {
    const time = num(t, 0);
    const hit = amount(p.hit);
    const swing = Math.sin(time * 1.7 + num(p.x, 0) * 0.01) * 0.07 + Math.sin(time * 26) * 0.16 * hit;
    begin(ctx, p.x, num(p.y, 0) - 120);
    ctx.rotate(swing);
    inkedLine(ctx, 0, 0, 0, 90, 2, "#fff0cf");
    inked(ctx, function () { circle(ctx, 0, -2, 4.5); }, "#e8b13c", 2.6);
    ctx.translate(0, 120);
    ctx.scale(1 + hit * 0.1, 1 - hit * 0.08);

    // paper ribbons on every tip except the top one
    const ribbonColors = ["#ffd447", "#ff6f91", "#34c3b4"];
    for (let i = 1; i < 5; i++) {
      const angle = -Math.PI / 2 + i * TAU / 5;
      const tipX = Math.cos(angle) * 31;
      const tipY = Math.sin(angle) * 31;
      for (let k = -1; k <= 1; k++) {
        const flutter = Math.sin(time * 5 + i + k) * 2;
        inkedLine(ctx, tipX, tipY, tipX + Math.cos(angle) * 7 + k * 5 + flutter, tipY + 12, 2.2, ribbonColors[k + 1]);
      }
    }

    // the star itself, covered in rings of paper fringe
    toy(ctx, function () { star(ctx, 0, 0, 5, 35, 17.5, 0); }, "#f0447c", 3, INK, function () {
      const rings = [["#ffd447", 26], ["#2fbfb0", 19], ["#ff8a3c", 12.5]];
      for (let i = 0; i < rings.length; i++) {
        const size = rings[i][1];
        ctx.beginPath();
        star(ctx, 0, 0.5, 5, size + 2.5, size * 0.5 + 2.5, 0);
        ctx.fillStyle = "rgba(43, 18, 48, 0.3)";
        ctx.fill();
        ctx.beginPath();
        star(ctx, 0, 0, 5, size, size * 0.5, 0);
        ctx.fillStyle = rings[i][0];
        ctx.fill();
      }
      // snips in the paper
      for (let i = 0; i < 20; i++) {
        const angle = i * TAU / 20;
        line(ctx, Math.cos(angle) * 14, Math.sin(angle) * 14, Math.cos(angle) * 34, Math.sin(angle) * 34, 1, "rgba(43, 18, 48, 0.22)");
      }
      roundShadow(ctx, -9, -10, 33, 33);
      if (hit > 0) box(ctx, -40, -40, 80, 80, "rgba(255, 255, 255, " + hit * 0.45 + ")");
    });
    inked(ctx, function () { circle(ctx, 0, 0, 5); }, "#fff0cf", 2.2);
    ctx.restore();
  }


  // ==========================================================
  //  THINGS ON THE GROUND
  // ==========================================================

  // A tambourine that throws you up into the air.
  function spring(ctx, s, t) {
    const press = amount(s.squash);
    const high = 26 - press * 11;
    const half = 30 + press * 3;
    const top = -high + 6;
    begin(ctx, s.x, s.y);

    toy(ctx, function () {
      ctx.moveTo(-half, top);
      ctx.lineTo(-half, -6);
      ctx.quadraticCurveTo(0, 5, half, -6);
      ctx.lineTo(half, top);
      ctx.closePath();
    }, "#d83f6c", 3, INK, function () {
      // a zigzag of cream paint around the wooden ring
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const x = -half + i * half / 6;
        const y = (i % 2 === 0 ? top + 5 : -4) + 3 * Math.cos(x / half * 1.5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#ffe3a6";
      ctx.stroke();
      box(ctx, half * 0.45, top, half, high, SHADOW);
    });

    // brass jingles, they rattle when you land
    for (let i = -1; i <= 1; i++) {
      const rattle = Math.sin(num(t, 0) * 50 + i * 2) * 2 * press;
      inked(ctx, function () { oval(ctx, i * 18, -high * 0.36 + 1 + rattle, 5.5, 4.4); }, "#f7c744", 2.2);
      line(ctx, i * 18 - 2, -high * 0.36 - 0.5 + rattle, i * 18 + 1, -high * 0.36 - 1 + rattle, 1.4, "#fff3bd");
    }

    // the drum skin: puffed up when resting, dented when pressed
    toy(ctx, function () { oval(ctx, 0, top, half + 1, 6.5 - press * 1.5); }, "#fff1d2", 3, INK, function () {
      roundShadow(ctx, -5, top - 2, half - 1, 6.5);
      ctx.beginPath();
      oval(ctx, 0, top + press * 1.5, half * 0.5, 3);
      ctx.fillStyle = "#2fbfb0";
      ctx.fill();
      ctx.beginPath();
      oval(ctx, 0, top + press * 1.5, half * 0.24, 1.5);
      ctx.fillStyle = "#fff1d2";
      ctx.fill();
    });
    ctx.restore();
  }

  // Ouch! A round cactus with long thorns, in a warning-striped pot.
  function cactus(ctx, c, theme) {
    const ink = themeOf(theme).ink;
    const size = clamp(num(c.w, 40) / 40, 0.3, 6);
    begin(ctx, c.x, c.y);
    ctx.scale(size, size);

    // long thorns all around
    for (let i = 0; i < 9; i++) {
      const angle = -Math.PI * 1.14 + i * Math.PI * 1.28 / 8;
      const reach = i % 2 === 0 ? 22 : 19;
      const outX = Math.cos(angle);
      const outY = Math.sin(angle);
      inked(ctx, function () {
        polygon(ctx, [
          outX * 9 - outY * 4.2, -26 + outY * 9 + outX * 4.2,
          outX * reach, -26 + outY * reach,
          outX * 9 + outY * 4.2, -26 + outY * 9 - outX * 4.2
        ]);
      }, "#fff6dc", 2.4, ink);
      // red tips mean danger
      ctx.beginPath();
      circle(ctx, outX * (reach - 1.5), -26 + outY * (reach - 1.5), 1.7);
      ctx.fillStyle = "#e8323c";
      ctx.fill();
    }

    toy(ctx, function () { circle(ctx, 0, -26, 13); }, "#2f9e58", 3, ink, function () {
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#1c6f45";
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) {
        ctx.moveTo(i * 2, -40);
        ctx.quadraticCurveTo(i * 13, -26, i * 2, -12);
      }
      ctx.stroke();
      roundShadow(ctx, -4, -30, 13, 14);
      ctx.beginPath();
      ctx.arc(0, -26, 10, 3.3, 4.4);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#8fe08a";
      ctx.stroke();
    });
    // short thorns on the front
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = -6 + i * 4;
      const y = -29 + (i % 2) * 6;
      ctx.moveTo(x - 1.6, y + 2.4);
      ctx.lineTo(x, y - 2.4);
      ctx.lineTo(x + 1.6, y + 2.4);
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fff6dc";
    ctx.stroke();

    // the pot
    toy(ctx, function () { polygon(ctx, [-13, -14, 13, -14, 10, -1, -10, -1]); }, "#d8452f", 3, ink, function () {
      ctx.fillStyle = "#ffd447";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        polygon(ctx, [i * 9 - 2, 0, i * 9 + 2.5, 0, i * 9 + 7, -15, i * 9 + 2.5, -15]);
        ctx.fill();
      }
      box(ctx, 5, -15, 12, 16, SHADOW);
    });
    toy(ctx, function () { roundBox(ctx, -15.5, -18, 31, 6.5, 2.5); }, "#e8603f", 2.8, ink, function () {
      box(ctx, -16, -17, 32, 2, "#ffb08c");
      box(ctx, 8, -18, 10, 8, SHADOW);
    });
    ctx.restore();
  }

  // Checkpoint: touch it and it lights up.
  function lantern(ctx, l, t) {
    const time = num(t, 0);
    const lit = amount(l.lit);
    const sway = Math.sin(time * 1.8 + num(l.x, 0)) * 0.07;
    begin(ctx, l.x, l.y);

    // foot, post and the curved arm
    inked(ctx, function () { roundBox(ctx, -13, -9, 26, 9, 4); }, "#a9a3b5", 3);
    box(ctx, -9, -7.5, 14, 2, "#dcd8e4");
    toy(ctx, function () { roundBox(ctx, -4, -108, 8, 101, 3); }, "#b5713a", 3, INK, function () {
      box(ctx, 1, -108, 4, 102, SHADOW);
      box(ctx, -3, -108, 1.8, 102, "#e6a869");
      for (let i = 0; i < 4; i++) box(ctx, -5, -94 + i * 24, 10, 4, "#1fa39a");
    });
    ctx.beginPath();
    ctx.moveTo(0, -84);
    ctx.quadraticCurveTo(4, -103, 26, -103);
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#b5713a";
    ctx.stroke();
    inked(ctx, function () { circle(ctx, 0, -110, 5); }, "#f7c744", 2.8);

    // the paper lantern swings from the end of the arm
    ctx.translate(26, -102);
    ctx.rotate(sway);
    if (lit > 0) glow(ctx, 0, 33, 78 + Math.sin(time * 5) * 3, "255, 205, 110", lit * 0.9);
    line(ctx, 0, 0, 0, 14, 2.4, INK);
    const paper = lit > 0 ? mix("#a08aa0", "#ffcf5a", Math.round(lit * 10) / 10) : "#a08aa0";
    toy(ctx, function () { oval(ctx, 0, 33, 17, 18); }, paper, 3, INK, function () {
      if (lit > 0) {
        ctx.beginPath();
        oval(ctx, 0, 36, 9, 11);
        ctx.fillStyle = "#fff6cf";
        ctx.fill();
      }
      // bamboo ribs
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(-18, 33 + i * 6.5);
        ctx.quadraticCurveTo(0, 36.5 + i * 6.5, 18, 33 + i * 6.5);
      }
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = lit > 0 ? "#e98a2c" : "#7d6a82";
      ctx.stroke();
      if (lit === 0) roundShadow(ctx, -5, 28, 16, 18);
    });
    inked(ctx, function () { roundBox(ctx, -8, 12, 16, 5.5, 2); }, "#d8452f", 2.4);
    inked(ctx, function () { roundBox(ctx, -7, 48, 14, 5, 2); }, "#d8452f", 2.4);
    for (let i = -1; i <= 1; i++) line(ctx, i * 3, 55, i * 4 + Math.sin(time * 3 + i) * 1.5, 65, 2, lit > 0 ? "#ffcf5a" : "#8e7a92");
    ctx.restore();
  }

  // The goal: a big brass bell under a small tiled roof.
  function bell(ctx, b, t) {
    const time = num(t, 0);
    const ring = amount(b.ring);
    const swing = Math.sin(time * 11) * 0.42 * ring + Math.sin(time * 1.3) * 0.02;
    begin(ctx, b.x, b.y);

    drawBellPost(ctx, -58);
    drawBellPost(ctx, 58);

    // crossbeam
    toy(ctx, function () { roundBox(ctx, -70, -150, 140, 13, 4); }, "#c47f3a", 3, INK, function () {
      box(ctx, -70, -142, 140, 6, SHADOW);
      box(ctx, -70, -149, 140, 2.4, "#f0b878");
    });

    // roof with round tiles
    toy(ctx, function () {
      ctx.moveTo(-84, -148);
      ctx.quadraticCurveTo(-46, -158, -34, -186);
      ctx.lineTo(34, -186);
      ctx.quadraticCurveTo(46, -158, 84, -148);
      ctx.closePath();
    }, "#e0563f", 3, INK, function () {
      ctx.beginPath();
      for (let row = 0; row < 4; row++) {
        for (let i = -8; i <= 8; i++) {
          const x = i * 12 + (row % 2) * 6;
          const y = -182 + row * 10;
          ctx.moveTo(x + 6, y);
          ctx.arc(x, y, 6, 0, Math.PI);
        }
      }
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#a3322f";
      ctx.stroke();
      ctx.beginPath();
      polygon(ctx, [22, -188, 90, -188, 90, -146, 44, -146]);
      ctx.fillStyle = SHADOW;
      ctx.fill();
      box(ctx, -40, -185, 76, 3, "#ffa487");
    });
    inked(ctx, function () { star(ctx, 0, -192, 5, 9, 4.4, 0); }, "#ffd447", 2.6);

    // small paper flags under the beam
    const flagColors = ["#ffd447", "#2fbfb0", "#ff6f91"];
    for (let i = 0; i < 6; i++) {
      const x = i < 3 ? -46 + i * 11 : 24 + (i - 3) * 11;
      const flutter = Math.sin(time * 3 + i) * 1.5;
      inked(ctx, function () { polygon(ctx, [x - 5, -136, x + 5, -136, x + flutter, -123]); }, flagColors[i % 3], 1.8);
    }

    // the bell swings around the point where it hangs
    ctx.save();
    ctx.translate(0, -140);
    ctx.rotate(swing);
    const clapper = -swing * 34;
    inkedLine(ctx, 0, 40, clapper, 72, 3, "#8a5a2c");
    inked(ctx, function () { circle(ctx, clapper, 73, 6.5); }, "#a96a26", 3);
    inked(ctx, function () { roundBox(ctx, -7, -1, 14, 13, 5); }, "#e29b25", 3);
    toy(ctx, function () {
      ctx.moveTo(-10, 9);
      ctx.bezierCurveTo(-27, 14, -19, 44, -34, 62);
      ctx.lineTo(34, 62);
      ctx.bezierCurveTo(19, 44, 27, 14, 10, 9);
      ctx.closePath();
    }, "#f7bd35", 3, INK, function () {
      // shadow side, light side
      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.bezierCurveTo(14, 20, 8, 46, 14, 64);
      ctx.lineTo(40, 64);
      ctx.lineTo(40, 6);
      ctx.fillStyle = "#d48a1c";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12, 15);
      ctx.bezierCurveTo(-19, 28, -14, 42, -23, 56);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fff0ac";
      ctx.stroke();
      box(ctx, -30, 46, 60, 2.6, "#a96a26");
      ctx.beginPath();
      star(ctx, 0, 31, 5, 8, 3.8, 0);
      ctx.fillStyle = "#a96a26";
      ctx.fill();
    });
    toy(ctx, function () { roundBox(ctx, -37, 58, 74, 9, 4.5); }, "#ffd05a", 3, INK, function () {
      box(ctx, 14, 56, 30, 14, "#d48a1c");
      box(ctx, -34, 59.5, 44, 2, "#fff6c9");
    });
    ctx.restore();

    if (ring > 0.02) drawRingWaves(ctx, time, ring);
    ctx.restore();
  }

  function drawBellPost(ctx, x) {
    toy(ctx, function () { roundBox(ctx, x - 7, -140, 14, 134, 3); }, "#c47f3a", 3, INK, function () {
      box(ctx, x + 1.5, -140, 8, 136, SHADOW);
      box(ctx, x - 6, -140, 2.4, 136, "#f0b878");
      for (let i = 0; i < 3; i++) box(ctx, x - 8, -112 + i * 36, 16, 6, i === 1 ? "#ffd447" : "#1fa39a");
    });
    toy(ctx, function () { roundBox(ctx, x - 14, -13, 28, 13, 4); }, "#a9a3b5", 3, INK, function () {
      box(ctx, x + 3, -13, 14, 14, SHADOW);
      box(ctx, x - 13, -12, 26, 2.4, "#e2deea");
    });
  }

  // Curved lines that fly away from the bell: DONG!
  function drawRingWaves(ctx, t, ring) {
    ctx.globalAlpha *= ring;
    ctx.strokeStyle = "#fff3bd";
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const size = 50 + ((t * 1.6 + i / 3) % 1) * 56;
      ctx.beginPath();
      ctx.arc(0, -98, size, -0.6, 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -98, size, Math.PI - 0.6, Math.PI + 0.6);
      ctx.stroke();
    }
  }

  // A wooden sign. The board grows to fit the words.
  const SIGN_FONT = "px 'Trebuchet MS', 'Avenir Next', Verdana, sans-serif";
  const signSizes = {};   // remembers how wide each text is

  function signSize(ctx, text, letters) {
    const key = letters + text, high = letters * 19 / 15;
    if (signSizes[key]) return signSizes[key];
    const lines = text.split("\n");
    let widest = 30;
    for (let i = 0; i < lines.length; i++) {
      widest = Math.max(widest, num(ctx.measureText(lines[i]).width, 60));
    }
    signSizes[key] = { lines: lines, w: widest + letters * 2, h: lines.length * high + 17, high: high };
    return signSizes[key];
  }

  // s.letters: how big the letters are. 15 is enough on a big screen, a phone needs more.
  function sign(ctx, s, theme) {
    const c = themeOf(theme), letters = Math.ceil(num(s.letters, 15));
    const text = s.text === undefined || s.text === null ? "" : String(s.text);
    begin(ctx, s.x, s.y);
    ctx.font = "bold " + letters + SIGN_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = signSize(ctx, text, letters);
    const boardTop = -78 - size.h;            // high enough that the hero does not cover the words
    const wood = "#f3cb8a";

    toy(ctx, function () { roundBox(ctx, -5, -86, 10, 86, 2); }, "#b5713a", 3, c.ink, function () {
      box(ctx, 1, -86, 5, 86, SHADOW);
      box(ctx, -4, -86, 2, 86, "#e6a869");
    });
    toy(ctx, function () { roundBox(ctx, -size.w / 2, boardTop, size.w, size.h, 6); }, wood, 3, c.ink, function () {
      box(ctx, -size.w / 2, boardTop + size.h - 6, size.w, 6, "#cf9550");
      box(ctx, size.w / 2 - 6, boardTop, 6, size.h, "#cf9550");
      box(ctx, -size.w / 2, boardTop + 1, size.w, 3, "#fff0cc");
      for (let i = 0; i < 4; i++) {
        const y = boardTop + size.h * (i + 0.7) / 4.4;
        box(ctx, -size.w / 2 + hash(i, 241) * size.w * 0.5, y, size.w * 0.4, 1.2, "rgba(160, 95, 40, 0.28)");
      }
    });
    rivet(ctx, -size.w / 2 + 8, boardTop + 9, 2.2);
    rivet(ctx, size.w / 2 - 9, boardTop + 9, 2.2);
    ctx.fillStyle = "#3b1a2e";
    for (let i = 0; i < size.lines.length; i++) {
      ctx.fillText(size.lines[i], 0, boardTop + 7.5 + (i + 0.5) * size.high);
    }
    ctx.restore();
  }


  // ==========================================================
  //  TIN WIND-UP BADDIES
  // ==========================================================

  // The brass key every wind-up toy has. turn makes it spin.
  function windUpKey(ctx, x, y, tilt, turn) {
    const wide = Math.abs(Math.cos(turn)) * 7 + 1.6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    inkedLine(ctx, 0, 3, 0, -6, 2.6, "#d99a2b");
    inked(ctx, function () {
      oval(ctx, -wide * 0.62, -10, wide * 0.62, 4.8);
      oval(ctx, wide * 0.62, -10, wide * 0.62, 4.8);
    }, "#ffcf4a", 2.4);
    if (wide > 4) {
      ctx.beginPath();
      oval(ctx, -wide * 0.62, -10, wide * 0.22, 1.8);
      oval(ctx, wide * 0.62, -10, wide * 0.22, 1.8);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    ctx.restore();
  }

  // A grumpy painted eye. brow tilts the angry eyebrow.
  function grumpyEye(ctx, x, y, size, brow) {
    inked(ctx, function () { circle(ctx, x, y, size); }, "#fffaf0", 1.8);
    ctx.beginPath();
    circle(ctx, x + size * 0.3, y + size * 0.15, size * 0.46);
    ctx.fillStyle = INK;
    ctx.fill();
    if (brow) line(ctx, x - size * 1.1, y - size * 1.25, x + size * 1.1, y - size * 0.45, 2.6, INK);
  }

  function beetle(ctx, e, t) {
    const time = num(t, 0);
    const dir = side(e.dir);
    const step = time * 9 + num(e.x, 0) * 0.02;
    begin(ctx, e.x, e.y);
    ctx.scale(dir, 1);

    windUpKey(ctx, -7, -29 + Math.sin(step * 2) * 0.6, -0.25, time * 5);

    // six tin legs, we see three
    for (let i = 0; i < 3; i++) {
      const lift = Math.max(0, Math.sin(step + i * 2.1)) * 3;
      const reach = Math.cos(step + i * 2.1) * 3;
      inkedLine(ctx, -13 + i * 11, -9, -12 + i * 11 + reach, -2.5 - lift, 2.6, "#c9c3d4");
    }

    ctx.translate(0, Math.sin(step * 2) * 0.8);
    // antenna
    ctx.beginPath();
    ctx.moveTo(18, -16);
    ctx.quadraticCurveTo(20, -27, 25, -26);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    inked(ctx, function () { circle(ctx, 25, -26, 2.4); }, "#ff5f57", 1.8);

    // head
    toy(ctx, function () { circle(ctx, 16, -12, 7.6); }, "#ffd98f", 3, INK, function () {
      roundShadow(ctx, 16 - 3 * dir, -15, 8, 8);
    });
    // painted shell
    toy(ctx, function () {
      ctx.moveTo(-21, -7);
      ctx.bezierCurveTo(-22, -35, 11, -37, 13, -7);
      ctx.closePath();
    }, "#2f86dd", 3, INK, function () {
      ctx.fillStyle = "#fff0cf";
      ctx.beginPath();
      circle(ctx, -13, -17, 3.6);
      circle(ctx, 3, -18, 3.6);
      circle(ctx, -5, -13, 2.6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6, -32);
      ctx.quadraticCurveTo(-2, -20, -5, -6);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#174f93";
      ctx.stroke();
      box(ctx, -24, -11.5, 40, 6, "#e8425a");
      box(ctx, -24, -12.5, 40, 1.4, "#174f93");
      roundShadow(ctx, -4 - 5 * dir, -17, 18, 16);
      ctx.beginPath();
      ctx.arc(-4, -12, 14.5, dir > 0 ? 3.5 : 5, dir > 0 ? 4.4 : 5.9);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#b9e0ff";
      ctx.stroke();
    });
    for (let i = 0; i < 4; i++) rivet(ctx, -16 + i * 8.5, -9, 1.5);
    grumpyEye(ctx, 17.5, -13, 3.8, true);
    line(ctx, 17, -6.5, 21, -7, 1.8, INK);
    ctx.restore();
  }

  function moth(ctx, e, t) {
    const time = num(t, 0);
    const dir = side(e.dir);
    const beat = Math.sin(time * 15 + num(e.x, 0) * 0.02);
    begin(ctx, e.x, e.y);
    ctx.scale(dir, 1);
    ctx.translate(0, -beat * 1.6);
    ctx.rotate(-0.08);

    windUpKey(ctx, -13, 3, -Math.PI / 2, time * 5);
    drawMothWing(ctx, 4, -3, 0.3 + (beat + 1) * 0.36, "#7a4fd0", dir);

    // tin body, striped like a drum
    toy(ctx, function () { roundBox(ctx, -14, -5, 26, 13, 6.5); }, "#ffd98f", 3, INK, function () {
      for (let i = 0; i < 3; i++) box(ctx, -10 + i * 7, -6, 3, 16, "#e8425a");
      box(ctx, -16, 3.5, 30, 6, SHADOW);
      box(ctx, -12, -3.6, 22, 1.8, SHINE);
    });
    rivet(ctx, -8, 5, 1.4);
    rivet(ctx, 6, 5, 1.4);

    // feathery antennas
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(13 + i * 3, -7);
      ctx.quadraticCurveTo(15 + i * 4, -16, 21 + i * 4, -15 + i * 3);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    toy(ctx, function () { circle(ctx, 14, 0, 7.8); }, "#b79af5", 3, INK, function () {
      roundShadow(ctx, 14 - 3 * dir, -3, 8, 8);
    });
    grumpyEye(ctx, 16, -0.5, 4, true);

    drawMothWing(ctx, -3, -3, 0.35 + (beat + 1) * 0.42, "#a57bff", dir);
    ctx.restore();
  }

  // One tin wing. open: small = folded flat, big = wide open.
  function drawMothWing(ctx, x, y, open, color, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, open);
    toy(ctx, function () {
      ctx.moveTo(3, 1);
      ctx.bezierCurveTo(12, -14, 6, -27, -6, -26);
      ctx.bezierCurveTo(-24, -25, -22, -6, -5, 1);
      ctx.closePath();
    }, color, 3, INK, function () {
      ctx.beginPath();
      circle(ctx, -7, -16, 5.6);
      ctx.fillStyle = "#ffe9b5";
      ctx.fill();
      ctx.beginPath();
      circle(ctx, -7, -16, 2.6);
      ctx.fillStyle = "#e8425a";
      ctx.fill();
      roundShadow(ctx, -5 - 4 * dir, -15, 15, 14);
    });
    ctx.restore();
  }

  function frog(ctx, e, t) {
    const time = num(t, 0);
    const dir = side(e.dir);
    const green = "#8ed63f";
    const darkGreen = "#4f9e35";
    const breathe = e.air ? 0 : Math.sin(time * 4 + num(e.x, 0)) * 0.7;
    begin(ctx, e.x, e.y);
    ctx.scale(dir, 1);
    if (e.air) {
      ctx.translate(0, -4);
      ctx.rotate(-0.22);
    }

    windUpKey(ctx, -11, -25, -0.6, time * 5);

    // legs: folded on the ground, stretched out in the air
    if (e.air) {
      inkedLine(ctx, -10, -10, -21, -3, 4.5, darkGreen);
      inkedLine(ctx, -21, -3, -24, 5, 4, darkGreen);
      inkedLine(ctx, 12, -9, 21, -4, 4, darkGreen);
    } else {
      inkedLine(ctx, 12, -9, 14, -3, 4, darkGreen);
      inked(ctx, function () { oval(ctx, 16, -2.6, 5.5, 2.4); }, darkGreen, 2.4);
    }

    // body with a cream tummy
    toy(ctx, function () { oval(ctx, 0, -16 - breathe * 0.5, 19, 12.5 + breathe); }, green, 3, INK, function () {
      ctx.beginPath();
      oval(ctx, 9, -6, 14, 8);
      ctx.fillStyle = "#fff0c4";
      ctx.fill();
      ctx.fillStyle = "#f28f2e";
      ctx.beginPath();
      circle(ctx, -9, -21, 2.8);
      circle(ctx, -3, -25, 2.2);
      circle(ctx, -14, -15, 2);
      ctx.fill();
      roundShadow(ctx, -5 * dir, -20, 19, 14);
    });

    // the big folded back leg goes in front
    if (!e.air) {
      toy(ctx, function () { oval(ctx, -11, -9, 9.5, 7.5); }, green, 3, INK, function () {
        roundShadow(ctx, -11 - 3 * dir, -12, 9.5, 8);
      });
      inked(ctx, function () { oval(ctx, -9, -2.6, 9, 2.4); }, darkGreen, 2.4);
      rivet(ctx, -12, -10, 2);
    }

    // eyes on top, wide flat mouth
    inked(ctx, function () { circle(ctx, 3, -28, 6.2); }, green, 2.8);
    inked(ctx, function () { circle(ctx, 14, -27, 6.2); }, green, 2.8);
    grumpyEye(ctx, 4, -28.5, 3.8, true);
    grumpyEye(ctx, 15, -27.5, 3.8, false);
    line(ctx, 19, -30.5, 11, -29.5, 2.4, INK);
    ctx.beginPath();
    ctx.moveTo(3, -15);
    ctx.quadraticCurveTo(11, -11, 18, -16);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }


  // ==========================================================
  //  TROMPO, THE WOODEN TOP
  //
  //  A carved wooden spinning top. From top to bottom:
  //    the knob, the wooden crown, the painted belly with the face,
  //    the wooden cone with the winding groove, the steel tip.
  //  Plus stubby legs, mitts, and the string that trails behind.
  //  Feet are at y = 0. The top of the knob is near y = -48.
  // ==========================================================

  // Today's paint colors. They come from tweaks.js, so change them there!
  const paint = {};

  function mixHeroPaint() {
    const tweaks = window.TWEAKS || {};
    paint.body = lighter(tweaks.bodyColor || "#e4572e", 0);
    paint.stripe = lighter(tweaks.stripeColor || "#ffd23f", 0);
    paint.wood = lighter(tweaks.woodColor || "#c98a4b", 0);
    paint.string = lighter(tweaks.scarfColor || "#17b890", 0);
    paint.woodLight = lighter(paint.wood, 0.35);
    paint.woodDark = darker(paint.wood, 0.4);
    paint.boot = paint.stripe;
    paint.mitt = lighter(paint.string, 0.12);
  }

  // Everything about the hero in one safe place, no missing numbers.
  const me = {};

  function readHero(h) {
    me.dir = side(h.dir);
    me.vx = num(h.vx, 0);
    me.vy = num(h.vy, 0);
    me.speed = Math.abs(me.vx);
    me.onGround = h.onGround !== false;
    me.charge = h.winding ? clamp(num(h.charge, 0), 0, 1) : 0;
    me.winding = !!h.winding;
    me.drilling = !!h.drilling;
    me.spinning = !!h.spinning || me.drilling;
    me.hurt = !!h.hurt;
    me.happy = !!h.happy;
    me.run = num(h.run, 0);
    me.spinSpeed = num(h.spinSpeed, 20);
  }

  function hero(ctx, h, t) {
    const time = num(t, 0);
    mixHeroPaint();
    readHero(h);
    begin(ctx, h.x, h.y);
    ctx.rotate(num(h.angle, 0));
    if (me.spinning && !me.hurt) drawWhirlingHero(ctx, time);
    else drawStandingHero(ctx, time);
    ctx.restore();
  }

  // ---------- poses ----------

  // Where the feet and mitts go. "Near" ones are drawn in front of the body.
  const pose = {
    nearFootX: 0, nearFootY: 0, farFootX: 0, farFootY: 0,
    nearHandX: 0, nearHandY: 0, farHandX: 0, farHandY: 0,
    lean: 0, wide: 1, tall: 1, lift: 0, face: "normal"
  };

  function setPose(feet, nearHandX, nearHandY, farHandX, farHandY, face) {
    const d = me.dir;
    pose.nearFootX = -d * feet;
    pose.farFootX = d * feet;
    pose.nearFootY = 0;
    pose.farFootY = 0;
    pose.nearHandX = d * nearHandX;
    pose.nearHandY = nearHandY;
    pose.farHandX = d * farHandX;
    pose.farHandY = farHandY;
    pose.lean = 0;
    pose.wide = 1;
    pose.tall = 1;
    pose.lift = 0;
    pose.face = face;
  }

  function choosePose(t) {
    if (me.hurt) poseHurt(t);
    else if (me.winding) poseWinding(t);
    else if (me.happy) poseHappy(t);
    else if (!me.onGround) poseInAir(t);
    else if (me.speed > 18) poseRunning();
    else poseIdle(t);
  }

  function poseIdle(t) {
    const breath = Math.sin(t * 2.4);
    setPose(7, -18, -14 + breath, 19, -15 + breath, "normal");
    pose.lean = Math.sin(t * 1.6) * 0.035;
    pose.wide = 1 - breath * 0.012;
    pose.tall = 1 + breath * 0.018;
    if (t % 3.4 < 0.13) pose.face = "blink";
  }

  function poseRunning() {
    const d = me.dir;
    const stride = 5 + Math.min(1, me.speed / 300) * 5;
    setPose(0, -14 + Math.cos(me.run) * 9, -16 - Math.max(0, Math.cos(me.run)) * 5,
      15 - Math.cos(me.run) * 7, -17, "normal");
    // One foot pushes back on the ground while the other one swings forward.
    pose.nearFootX = d * Math.cos(me.run) * stride - d * 1;
    pose.nearFootY = -Math.max(0, -Math.sin(me.run)) * 7;
    pose.farFootX = -d * Math.cos(me.run) * stride + d * 1;
    pose.farFootY = -Math.max(0, Math.sin(me.run)) * 7;
    pose.lean = d * Math.min(0.2, me.speed / 430 * 0.18);
    pose.lift = Math.abs(Math.sin(me.run)) * 2;
    if (me.speed > 330) pose.face = "grin";
  }

  function poseInAir(t) {
    if (me.vy < 0) {
      // going up: stretched, one mitt reaching for the sky
      const stretch = Math.min(1, -me.vy / 600);
      setPose(5, -17, -14, 17, -40, "grin");
      pose.nearFootY = 1;
      pose.farFootY = -5;
      pose.tall = 1 + stretch * 0.1;
      pose.wide = 1 - stretch * 0.07;
    } else {
      // coming down: both arms up, feet dangling
      const flap = Math.sin(t * 22) * 2;
      setPose(8, -20, -38 + flap, 20, -39 - flap, "wide");
      pose.nearFootY = -1;
      pose.farFootY = -3;
    }
    pose.lean = me.dir * Math.min(0.12, me.speed / 4000);
  }

  function poseWinding(t) {
    const c = me.charge;
    setPose(9, -19 - c * 4, -16 - Math.sin(t * 30) * 3 * c, 12, -13, "strain");
    pose.wide = 1.04 + c * 0.13;
    pose.tall = 0.96 - c * 0.17;
    pose.lean = -me.dir * 0.1 * c + Math.sin(t * 70) * 0.035 * c;
  }

  function poseHappy(t) {
    const bounce = Math.abs(Math.sin(t * 6));
    setPose(7, -19, -43 - bounce * 3, 19, -43 - bounce * 3, "happy");
    if (me.onGround) pose.lift = bounce * 5;
    pose.nearFootY = -pose.lift;
    pose.farFootY = -pose.lift;
    pose.lean = Math.sin(t * 6) * 0.07;
  }

  function poseHurt(t) {
    const wave = Math.sin(t * 20) * 3;
    setPose(9, -21, -28 + wave, 21, -28 - wave, "dizzy");
    pose.nearFootY = me.onGround ? 0 : -3;
    pose.farFootY = me.onGround ? 0 : -6;
    pose.lean = -me.dir * 0.2 + Math.sin(t * 9) * 0.06;
  }

  // ---------- the top on its feet ----------

  function drawStandingHero(ctx, t) {
    const d = me.dir;
    choosePose(t);
    ctx.save();
    if (me.winding) ctx.translate(Math.sin(t * 90) * 1.4 * me.charge, 0);
    if (me.winding && me.charge > 0.15) drawChargeSparks(ctx, t);
    drawTrailingString(ctx, t);
    ctx.rotate(pose.lean);

    drawLeg(ctx, d * 5, pose.farFootX, pose.farFootY);
    drawLeg(ctx, -d * 5, pose.nearFootX, pose.nearFootY);

    ctx.translate(0, -pose.lift);
    ctx.scale(pose.wide, pose.tall);
    drawArm(ctx, d * 14, -23, pose.farHandX, pose.farHandY);
    drawHeroBody(ctx, false, 0);
    drawFace(ctx, pose.face, t);
    drawArm(ctx, -d * 14, -22, pose.nearHandX, pose.nearHandY);
    ctx.restore();
    if (me.hurt) drawDizzyStars(ctx, t);
  }

  // ---------- the top spinning ----------

  function drawWhirlingHero(ctx, t) {
    const d = me.dir;
    const phase = t * me.spinSpeed * d;
    ctx.save();
    ctx.rotate(d * Math.min(0.2, me.speed / 3600) + Math.sin(t * 13) * 0.03);
    if (me.drilling) drawDrillStreaks(ctx, t);
    else if (me.onGround) drawTipDust(ctx, t);
    ctx.translate(0, 4);                       // the tip touches the ground now
    if (me.drilling) ctx.scale(0.92, 1.12);

    drawSpinArcs(ctx, phase, Math.PI, TAU);    // the half behind the body
    drawOrbitMitt(ctx, phase, false);
    drawOrbitMitt(ctx, phase + Math.PI, false);
    drawHeroBody(ctx, true, phase);
    drawFace(ctx, me.happy ? "happy" : "grin", t);
    drawSpinArcs(ctx, phase, 0, Math.PI);      // the half in front
    drawOrbitMitt(ctx, phase, true);
    drawOrbitMitt(ctx, phase + Math.PI, true);
    ctx.restore();
  }

  // Mitts fly around the body in a flat circle.
  function drawOrbitMitt(ctx, angle, inFront) {
    if ((Math.sin(angle) > 0) !== inFront) return;
    const x = Math.cos(angle) * 23;
    const y = -18 + Math.sin(angle) * 7;
    inkedLine(ctx, Math.cos(angle) * 14, -20 + Math.sin(angle) * 3, x, y, 2.8, paint.woodLight);
    inked(ctx, function () { circle(ctx, x, y, 4.6); }, paint.mitt, 2.4);
  }

  // Curved speed lines, plus the string whirling round and round.
  function drawSpinArcs(ctx, phase, from, to) {
    ctx.save();
    const heights = [-37, -28, -12];
    const widths = [21, 26, 20];
    for (let i = 0; i < 3; i++) {
      // Each line is a piece of an oval. Only draw the part in our half.
      const start = (((phase * 0.7 + i * 2.2) % TAU) + TAU) % TAU;
      const isString = i === 2;
      const end = start + (isString ? 4.4 : 1.9);
      for (let lap = 0; lap <= 1; lap++) {
        const a = start - lap * TAU;
        const b = end - lap * TAU;
        if (from === 0 && !isString) {
          // In front, only draw near the sides, so his face stays clear.
          drawArcPiece(ctx, heights[i], widths[i], a, b, 0, 0.85, false);
          drawArcPiece(ctx, heights[i], widths[i], a, b, Math.PI - 0.85, Math.PI, false);
        } else {
          drawArcPiece(ctx, heights[i], widths[i], a, b, from, to, isString);
        }
      }
    }
    ctx.restore();
  }

  function drawArcPiece(ctx, y, wide, start, end, from, to, isString) {
    const a = Math.max(start, from);
    const b = Math.min(end, to);
    if (b - a < 0.05) return;
    ctx.beginPath();
    ctx.ellipse(0, y, wide, wide * 0.28, 0, a, b);
    if (isString) {
      ctx.lineWidth = 5.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = paint.string;
    } else {
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "rgba(255, 250, 230, 0.85)";
    }
    ctx.stroke();
  }

  function drawTipDust(ctx, t) {
    ctx.save();
    ctx.fillStyle = "#fff3d8";
    for (let i = 0; i < 5; i++) {
      const life = (t * 2.6 + i / 5) % 1;
      const way = i % 2 === 0 ? -1 : 1;
      ctx.globalAlpha = (1 - life) * 0.75;
      ctx.beginPath();
      circle(ctx, way * (5 + life * 22), -2 - life * 7, 1.5 + life * 4);
      ctx.fill();
    }
    ctx.restore();
  }

  // Long streaks flying up while he drills down.
  function drawDrillStreaks(ctx, t) {
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 5.5;
      const long = 40 + 34 * hash(i, 251) + Math.sin(t * 40 + i * 2) * 10;
      const bottom = -30 - (3 - Math.abs(i - 3)) * 6;
      ctx.beginPath();
      polygon(ctx, [x - 2.2, bottom, x, bottom - long, x + 2.2, bottom]);
      ctx.fillStyle = i % 2 === 0 ? "rgba(255, 252, 235, 0.85)" : paint.stripe;
      ctx.fill();
    }
    // sparks at the tip
    for (let i = 0; i < 4; i++) {
      const life = (t * 6 + i / 4) % 1;
      const way = i % 2 === 0 ? -1 : 1;
      line(ctx, way * (3 + life * 10), -life * 9, way * (6 + life * 16), -4 - life * 14, 2.2, "#fff0a8");
    }
    ctx.restore();
  }

  // ---------- body parts ----------

  function traceHeroBody(ctx) {
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(4, -10, 17, -16, 17, -28);
    ctx.bezierCurveTo(17, -38, 9, -43.5, 0, -43.5);
    ctx.bezierCurveTo(-9, -43.5, -17, -38, -17, -28);
    ctx.bezierCurveTo(-17, -16, -4, -10, 0, -4);
    ctx.closePath();
  }

  // A painted band that curves around the round body.
  function bodyBand(ctx, top, bottom, color) {
    ctx.beginPath();
    ctx.moveTo(-20, top - 2.5);
    ctx.quadraticCurveTo(0, top + 3.5, 20, top - 2.5);
    ctx.lineTo(20, bottom - 2.5);
    ctx.quadraticCurveTo(0, bottom + 3.5, -20, bottom - 2.5);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function bodyLine(ctx, y, width, color) {
    ctx.beginPath();
    ctx.moveTo(-20, y - 2.5);
    ctx.quadraticCurveTo(0, y + 3.5, 20, y - 2.5);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawHeroBody(ctx, whirling, phase) {
    // the knob on his head
    toy(ctx, function () { roundBox(ctx, -4.5, -49, 9, 9, 3); }, paint.wood, 2.8, INK, function () {
      box(ctx, 1.2, -50, 5, 12, SHADOW);
      box(ctx, -3.4, -49, 2, 12, paint.woodLight);
    });

    toy(ctx, function () { traceHeroBody(ctx); }, paint.body, 3, INK, function () {
      if (whirling) drawWhirlStripes(ctx, phase);
      // wooden crown and the stripe under it
      bodyBand(ctx, -60, -40, paint.wood);
      bodyLine(ctx, -42, 0.9, paint.woodDark);
      bodyBand(ctx, -39.5, -36, paint.stripe);
      // the wooden cone with its carved winding grooves
      bodyBand(ctx, -18, -15.6, paint.stripe);
      bodyBand(ctx, -15.6, 10, paint.wood);
      bodyLine(ctx, -12.6, 1, paint.woodDark);
      bodyLine(ctx, -9.8, 1, paint.woodDark);
      drawWrappedString(ctx);
      // steel tip
      box(ctx, -5, -8.4, 10, 8, "#d5d2de");
      // shade on the lower right, light on the upper left
      roundShadow(ctx, -5, -31, 18.5, 19);
      ctx.beginPath();
      ctx.ellipse(0, -28, 14, 12.6, 0, 3.35, 4.25);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = SHINE;
      ctx.stroke();
    });
  }

  // The string wound around the cone. More charge means more turns.
  function drawWrappedString(ctx) {
    const turns = 1 + Math.round(me.charge * 4);
    for (let i = 0; i < turns; i++) {
      const y = -14.4 + (i % 2 === 0 ? -1 : 1) * Math.ceil(i / 2) * 2.7;
      bodyLine(ctx, y, 3.4, INK);
      bodyLine(ctx, y, 2.2, paint.string);
    }
  }

  // Slanted stripes that slide across the belly, so it looks like turning.
  function drawWhirlStripes(ctx, phase) {
    ctx.fillStyle = paint.stripe;
    for (let i = 0; i < 4; i++) {
      const angle = phase + i * TAU / 4;
      if (Math.cos(angle + 0.45) < -0.1) continue;    // it is on the back side
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const x = Math.sin(clampToFront(angle + k * 0.22 - 0.24)) * 17.5;
        const y = -38 + k * 5.6;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let k = 4; k >= 0; k--) {
        ctx.lineTo(Math.sin(clampToFront(angle + k * 0.22 + 0.24)) * 17.5, -38 + k * 5.6);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  // Keep an angle on the front half of the body (between -90 and 90 degrees).
  function clampToFront(angle) {
    const turned = (((angle + Math.PI) % TAU) + TAU) % TAU - Math.PI;
    return clamp(turned, -Math.PI / 2, Math.PI / 2);
  }

  function drawLeg(ctx, hipX, footX, footY) {
    const d = me.dir;
    inkedLine(ctx, hipX, -12, footX, footY - 5, 3.4, paint.woodLight);
    ctx.save();
    ctx.translate(footX, footY);
    // the boot: round toe in front, flat sole
    toy(ctx, function () {
      ctx.moveTo(-d * 5, -0.8);
      ctx.quadraticCurveTo(-d * 6, -7.5, 0, -7.5);
      ctx.quadraticCurveTo(d * 8.4, -7, d * 8, -0.8);
      ctx.closePath();
    }, paint.boot, 2.6, INK, function () {
      box(ctx, -10, -2.8, 20, 3, darker(paint.boot, 0.35));
      box(ctx, -4, -6.4, 4, 1.6, SHINE);
    });
    ctx.restore();
  }

  function drawArm(ctx, shoulderX, shoulderY, handX, handY) {
    const way = handX < shoulderX ? -1 : 1;
    inkedLine(ctx, shoulderX, shoulderY, handX, handY, 2.8, paint.woodLight);
    // the mitt: a round hand and a tiny thumb
    inked(ctx, function () { circle(ctx, handX - way * 1.5, handY - 4, 2.2); }, paint.mitt, 2.2);
    toy(ctx, function () { circle(ctx, handX, handY, 4.8); }, paint.mitt, 2.5, INK, function () {
      roundShadow(ctx, handX - 1.6, handY - 1.6, 4.6, 4.6);
    });
  }

  // The string that streams behind him, with a wooden bead on the end.
  function drawTrailingString(ctx, t) {
    const d = me.dir;
    const fast = Math.min(1, me.speed / 430);
    const long = (17 + fast * 24) * (1 - me.charge * 0.7);
    const startX = -d * 7;
    const startY = -14;
    // It hangs down when he stands, floats when he runs, flies up when he falls.
    const rise = clamp(-me.vy * 0.035, -26, 14);
    const drop = me.onGround ? 9 - fast * 9 : 2 + rise;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    let x = startX;
    let y = startY;
    for (let i = 1; i <= 9; i++) {
      const u = i / 9;
      const wave = Math.sin(t * (4 + fast * 12) - u * 5.5) * (1.4 + fast * 4) * u;
      x = startX - d * long * u;
      y = Math.min(-3, startY + drop * u * u + wave);
      ctx.lineTo(x, y);
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = paint.string;
    ctx.stroke();
    inked(ctx, function () { circle(ctx, x, y, 3.4); }, paint.woodLight, 2.4);
  }

  // Sparks and lines that say "he is about to GO!"
  function drawChargeSparks(ctx, t) {
    ctx.save();
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 8; i++) {
      const life = (t * 3.5 + hash(i, 261)) % 1;
      const angle = -Math.PI * (0.06 + 0.88 * i / 7);
      const near = 27 + life * 8;
      const far = near + 9 * me.charge * (1 - life) + 1;
      ctx.globalAlpha = (1 - life) * me.charge;
      line(ctx, Math.cos(angle) * near, -20 + Math.sin(angle) * near,
        Math.cos(angle) * far, -20 + Math.sin(angle) * far, 2.6, i % 2 === 0 ? paint.stripe : "#fffbe6");
    }
    // puffs from his boots
    ctx.fillStyle = "#fff3d8";
    for (let i = 0; i < 4; i++) {
      const life = (t * 3 + i / 4) % 1;
      ctx.globalAlpha = (1 - life) * me.charge * 0.8;
      ctx.beginPath();
      circle(ctx, -me.dir * (12 + life * 22), -3 - life * 6, 2 + life * 5);
      ctx.fill();
    }
    ctx.restore();
  }

  // Three little stars that circle over a bonked head.
  function drawDizzyStars(ctx, t) {
    for (let i = 0; i < 3; i++) {
      const angle = t * 6 + i * TAU / 3;
      inked(ctx, function () {
        star(ctx, Math.cos(angle) * 17, -56 + Math.sin(angle) * 5, 5, 5, 2.4, angle);
      }, "#ffe066", 1.8);
    }
  }

  // ---------- the face ----------

  // moods: normal, blink, wide, grin, strain, happy, dizzy
  function drawFace(ctx, mood, t) {
    const d = me.dir;
    const middle = d * 4;          // the face looks where he is going
    const nearEye = middle - d * 5.4;
    const farEye = middle + d * 5.2;

    // round painted cheeks
    ctx.beginPath();
    oval(ctx, nearEye - d * 2.5, -20.6, 2.8, 1.9);
    oval(ctx, farEye + d * 1.6, -20.6, 2.2, 1.9);
    ctx.fillStyle = "rgba(255, 214, 170, 0.75)";
    ctx.fill();

    if (mood === "blink" || mood === "happy") {
      drawClosedEye(ctx, nearEye, mood === "happy");
      drawClosedEye(ctx, farEye, mood === "happy");
    } else if (mood === "dizzy") {
      drawDizzyEye(ctx, nearEye, t);
      drawDizzyEye(ctx, farEye, -t);
    } else {
      const tall = mood === "wide" ? 6 : 5.3;
      drawOpenEye(ctx, nearEye, 4.2, tall, mood);
      drawOpenEye(ctx, farEye, 3.6, tall, mood);
    }
    drawMouth(ctx, middle + d * 0.4, mood);
  }

  function drawOpenEye(ctx, x, wide, tall, mood) {
    const d = me.dir;
    inked(ctx, function () { oval(ctx, x, -27.5, wide, tall); }, "#fffdf5", 1.7);
    const lookY = mood === "wide" ? 1.6 : 0.3;
    ctx.beginPath();
    oval(ctx, x + d * 1.2, -27.5 + lookY, 2, mood === "wide" ? 2.4 : 3);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    circle(ctx, x + d * 1.2 - 0.8, -28.8 + lookY, 0.9);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    // carved wooden eyebrows show the mood
    let inner = -33.6;
    let outer = -33.6;
    if (mood === "grin") inner = -31.8;
    if (mood === "strain") inner = -30.6;
    if (mood === "wide") { inner = -36; outer = -35; }
    const towardMiddle = x * d < 4 ? d : -d;
    line(ctx, x + towardMiddle * 3.2, inner, x - towardMiddle * 3.2, outer, 2, paint.woodDark);
  }

  function drawClosedEye(ctx, x, smiling) {
    ctx.beginPath();
    ctx.moveTo(x - 3.4, -26.5);
    ctx.quadraticCurveTo(x, smiling ? -32.5 : -24, x + 3.4, -26.5);
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function drawDizzyEye(ctx, x, t) {
    inked(ctx, function () { circle(ctx, x, -27.5, 4.6); }, "#fffdf5", 1.7);
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const angle = i * 0.85 + t * 8;
      const reach = i * 0.24;
      const px = x + Math.cos(angle) * reach;
      const py = -27.5 + Math.sin(angle) * reach;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function drawMouth(ctx, x, mood) {
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = INK;
    if (mood === "happy" || mood === "grin") {
      // a big open smile with a little tongue
      const size = mood === "happy" ? 5 : 4;
      toy(ctx, function () {
        ctx.moveTo(x - size, -21.4);
        ctx.quadraticCurveTo(x, -20.4, x + size, -21.4);
        ctx.quadraticCurveTo(x + size * 0.6, -21.4 + size * 1.25, x, -21.4 + size * 1.25);
        ctx.quadraticCurveTo(x - size * 0.6, -21.4 + size * 1.25, x - size, -21.4);
      }, "#5a1730", 1.7, INK, function () {
        ctx.beginPath();
        oval(ctx, x + 0.5, -21 + size * 1.2, size * 0.55, size * 0.45);
        ctx.fillStyle = "#ff8f8a";
        ctx.fill();
      });
      return;
    }
    if (mood === "wide") {
      inked(ctx, function () { oval(ctx, x, -19.4, 2.1, 2.5); }, "#5a1730", 1.6);
      return;
    }
    ctx.beginPath();
    if (mood === "strain") {
      // gritted teeth
      inked(ctx, function () { roundBox(ctx, x - 4, -21.4, 8, 3.8, 1.6); }, "#fffdf5", 1.6);
      line(ctx, x, -21, x, -18, 1, INK);
      return;
    }
    if (mood === "dizzy") {
      ctx.moveTo(x - 4, -19.4);
      ctx.quadraticCurveTo(x - 2, -22, x, -19.6);
      ctx.quadraticCurveTo(x + 2, -17.4, x + 4, -20);
    } else {
      ctx.moveTo(x - 3.6, -21);
      ctx.quadraticCurveTo(x, -16.8, x + 3.6, -21);
    }
    ctx.stroke();
  }


  // ==========================================================
  //  THE TITLE PICTURE
  // ==========================================================

  const portraitView = { x: 0, y: 0, w: 960, h: 540 };
  const portraitHill = [];
  const portraitHero = {
    x: 0, y: 0, dir: -1, vx: 0, vy: 0, onGround: false,
    spinning: true, happy: true, angle: 0, spinSpeed: 5
  };
  const portraitCoin = { x: 0, y: 0 };

  function portrait(ctx, w, h, t) {
    const time = num(t, 0);
    const wide = Math.max(1, num(w, 960));
    const tall = Math.max(1, num(h, 540));
    const zoom = tall / 540;              // now everything is 540 tall, like the game
    const viewW = wide / zoom;
    const sideways = wide > tall * 1.2;
    const heroX = sideways ? viewW * 0.735 : viewW * 0.5;
    const heroY = (sideways ? 440 : 480) + Math.sin(time * 2) * 7;
    const heroSize = sideways ? Math.min(6.2, viewW * 0.0085) : Math.min(4.6, viewW * 0.0165);

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.beginPath();
    ctx.rect(0, 0, viewW, 540);
    ctx.clip();

    portraitView.x = 240 + time * 14;
    portraitView.y = 0;
    portraitView.w = viewW;
    portraitView.h = 540;
    background(ctx, portraitView, "dusk", time);
    drawPosterRays(ctx, heroX, heroY - heroSize * 26, viewW, time);
    drawPortraitGround(ctx, viewW, portraitView.x);
    drawCalmCorner(ctx, viewW, sideways);

    // his shadow on the ground gets smaller when he floats up
    ctx.beginPath();
    oval(ctx, heroX, 502, heroSize * 13, heroSize * 1.7);
    ctx.fillStyle = "rgba(43, 18, 48, 0.35)";
    ctx.fill();

    drawPortraitCoins(ctx, heroX, heroY - heroSize * 22, heroSize, time, false);
    ctx.save();
    ctx.translate(heroX, heroY);
    ctx.scale(heroSize, heroSize);
    portraitHero.angle = -0.13 + Math.sin(time * 1.4) * 0.05;
    hero(ctx, portraitHero, time);
    ctx.restore();
    drawPortraitCoins(ctx, heroX, heroY - heroSize * 22, heroSize, time, true);
    ctx.restore();
  }

  // Big soft rays behind the hero, like on an old toy box.
  function drawPosterRays(ctx, x, y, viewW, t) {
    ctx.fillStyle = "rgba(255, 244, 205, 0.17)";
    const reach = viewW + 540;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const angle = t * 0.06 + i * TAU / 12;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      ctx.lineTo(x + Math.cos(angle + 0.25) * reach, y + Math.sin(angle + 0.25) * reach);
      ctx.closePath();
    }
    ctx.fill();
  }

  function drawPortraitGround(ctx, viewW, scroll) {
    // The hill is one list of points that we reuse every frame.
    const count = Math.ceil((viewW + 160) / 40) + 1;
    const left = Math.floor(scroll / 40) * 40 - 40;
    while (portraitHill.length < count) portraitHill.push({ x: 0, y: 0 });
    portraitHill.length = count;
    for (let i = 0; i < count; i++) {
      portraitHill[i].x = left + i * 40;
      portraitHill[i].y = 494 + Math.sin(portraitHill[i].x * 0.006) * 7;
    }
    ctx.save();
    ctx.translate(-scroll, 0);
    ground(ctx, portraitHill, 640, "dusk");
    ctx.restore();
  }

  // A plum shade where the title and the menu go, so white words are easy to read.
  function drawCalmCorner(ctx, viewW, sideways) {
    const colors = ["rgba(62, 20, 62, 0.86)", "rgba(62, 20, 62, 0.74)", "rgba(62, 20, 62, 0)"];
    if (sideways) {
      ctx.fillStyle = gradient(ctx, "calm-left", 0, 0, viewW * 0.62, 0, colors);
      ctx.fillRect(0, 0, viewW * 0.62, 540);
    } else {
      ctx.fillStyle = gradient(ctx, "calm-top", 0, 0, 0, 330, colors);
      ctx.fillRect(0, 0, viewW, 330);
    }
  }

  // Coins fly around him in a big tilted circle.
  function drawPortraitCoins(ctx, x, y, size, t, inFront) {
    for (let i = 0; i < 8; i++) {
      const angle = t * 0.8 + i * TAU / 8;
      const depth = Math.sin(angle);          // more than 0 means close to us
      if ((depth > 0) !== inFront) continue;
      const px = x + Math.cos(angle) * size * 34;
      const py = y + depth * size * 11 - Math.cos(angle) * size * 5;
      const scale = size * (0.3 + depth * 0.07);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scale, scale);
      portraitCoin.x = 0;
      portraitCoin.y = 0;
      coin(ctx, portraitCoin, t + i * 0.37);
      ctx.restore();
    }
  }


  // ==========================================================
  //  Hand everything to the game
  // ==========================================================

  window.Art = {
    themes: themes,
    addTheme: addTheme,
    // Handy brushes for making your own art. Try them in story/ files.
    kit: { TAU, INK, SHADOW, SHINE, hash, pick, begin, mix, toRGB, lighter, darker, roundBox, circle, oval, polygon, star,
           inked, toy, roundShadow, box, line, inkedLine, rivet, hiddenCanvas, glow, gradient, makeStrip, layerY, ceiling,
           wrapped, hillY, paintHill, eachTile, paintWindow, paintTiledRoof, paintSmallHouse, paintBush, paintRoundTree,
           paintTallTree, windUpKey, grumpyEye },
    background: background,
    ground: ground,
    platform: skinned("platform", platform),
    wall: skinned("wall", wall),
    crate: skinned("crate", crate),
    coin: skinned("coin", coin),
    marble: skinned("marble", marble),
    pinata: skinned("pinata", pinata),
    spring: skinned("spring", spring),
    cactus: skinned("cactus", cactus),
    lantern: skinned("lantern", lantern),
    bell: skinned("bell", bell),
    sign: sign,
    beetle: beetle,
    moth: moth,
    frog: frog,
    hero: hero,
    portrait: portrait
  };

})();
