// ============================================================
//  HEROES: the ready-made paper puppets
//
//  Every hero is painted on a 400 by 400 page, facing right,
//  with feet on y = 386. Each body part has its own little paint
//  function. The puppet pins (joints) make the parts move.
//  Read puppet.js to see how.
//
//  Want a new hero? Copy one, change its shapes and colors, and
//  add its name to the list at the very bottom.
// ============================================================

const HEROES = (function () {

  const MASCOT_NAME = TWEAKS.mascotName;

  const INK = "#2b1b2e";                         // the dark outline
  const LINE = 12;                               // how thick the outline is
  const SHADOW = "rgba(43, 27, 46, 0.25)";       // the side away from the light
  const SHINE = "rgba(255, 252, 238, 0.72)";     // the side near the light
  const WHITE = "#fffdf4";
  const TAU = Math.PI * 2;

  let dim = 0;      // back arms and legs are painted a little darker
  let lit = 1;      // which side the light is on: 1 is left. Flipped arms use -1

  // ---------- colors ----------

  function mix(from, to, howMuch) {
    let answer = "#";
    for (let i = 1; i < 7; i += 2) {
      const a = parseInt(from.slice(i, i + 2), 16), b = parseInt(to.slice(i, i + 2), 16);
      answer += Math.round(a + (b - a) * howMuch).toString(16).padStart(2, "0");
    }
    return answer;
  }

  function dark(color, howMuch = 0.28) { return mix(color, INK, howMuch); }
  function light(color, howMuch = 0.35) { return mix(color, "#ffffff", howMuch); }

  // setGray(color => gray) paints everything without colors. setGray(null) brings them back.
  let grayer = null;

  function tone(color) {
    if (grayer && color[0] === "#") return grayer(color);
    return dim && color[0] === "#" && color !== INK ? mix(color, "#000000", dim) : color;
  }

  // ---------- shapes: these trace, they do not color in ----------

  function oval(b, x, y, wide, tall = wide) {
    b.moveTo(x + wide, y);
    b.ellipse(x, y, wide, tall, 0, 0, TAU);
  }

  function roundBox(b, x, y, w, h, r) {
    b.moveTo(x + r, y);
    b.arcTo(x + w, y, x + w, y + h, r);
    b.arcTo(x + w, y + h, x, y + h, r);
    b.arcTo(x, y + h, x, y, r);
    b.arcTo(x, y, x + w, y, r);
    b.closePath();
  }

  // Straight lines from dot to dot. dots is a flat list: x, y, x, y ...
  function zigzag(b, dots) {
    b.moveTo(dots[0], dots[1]);
    for (let i = 2; i < dots.length; i += 2) b.lineTo(dots[i], dots[i + 1]);
  }

  // A soft bendy line. It starts and ends on the dots, and leans toward the ones between.
  function curve(b, dots) {
    const last = dots.length - 2;
    b.moveTo(dots[0], dots[1]);
    if (last === 2) b.lineTo(dots[2], dots[3]);
    for (let i = 2; i < last; i += 2) {
      const end = i + 2 === last;
      const x = end ? dots[last] : (dots[i] + dots[i + 2]) / 2;
      const y = end ? dots[last + 1] : (dots[i + 1] + dots[i + 3]) / 2;
      b.quadraticCurveTo(dots[i], dots[i + 1], x, y);
    }
  }

  // ---------- brushes ----------

  function fill(b, color, trace) {
    b.beginPath();
    trace();
    b.fillStyle = tone(color);
    b.fill();
  }

  function stroke(b, color, width, trace) {
    b.beginPath();
    trace();
    b.lineWidth = width;
    b.strokeStyle = tone(color);
    b.stroke();
  }

  function spot(b, x, y, wide, tall, color) { fill(b, color, () => oval(b, x, y, wide, tall)); }
  function bend(b, dots, width, color) { stroke(b, color, width, () => curve(b, dots)); }

  // The main brush: color a shape, paint details that stay inside it, then ink the edge.
  function toy(b, color, trace, details, line = LINE) {
    b.save();
    fill(b, color, trace);
    b.clip();
    if (details) details();
    b.restore();
    stroke(b, INK, line, trace);
  }

  // Use inside toy: everything outside this bright oval goes into the shade.
  function shade(b, x, y, wide, tall) {
    b.beginPath();
    b.rect(x - 300, y - 300, 600, 600);
    oval(b, x, y, wide, tall);
    b.fillStyle = SHADOW;
    b.fill("evenodd");
  }

  // Use inside toy: a straight shadow on the right side of a box or a tube.
  function shadeSide(b, x) {
    b.fillStyle = SHADOW;
    b.fillRect(x, 0, 400 - x, 400);
  }

  // A bendy tube with an ink edge, a shady side and a bright side.
  function tube(b, width, color, trace) {
    stroke(b, INK, width + LINE * 2, trace);
    stroke(b, dark(color), width, trace);
    b.save();
    b.translate(-lit * width * 0.15, -width * 0.1);
    stroke(b, color, width * 0.66, trace);
    b.restore();
  }

  function limb(b, dots, width, color) { tube(b, width, color, () => curve(b, dots)); }

  // ---------- hands and feet ----------

  function hand(b, x, y, r, color) {
    toy(b, color, () => oval(b, x + lit * r * 0.8, y - r * 0.6, r * 0.5), null, 9);     // thumb
    toy(b, color, () => oval(b, x, y, r), () => shade(b, x - lit * r * 0.35, y - r * 0.35, r, r), 10);
  }

  // A short chunky leg with a toe. The bottom sits on the floor.
  function peg(b, x, top, wide, toe, color) {
    const back = x - wide / 2, front = x + wide / 2;
    toy(b, color, () => {
      b.moveTo(back, top);
      b.lineTo(front, top);
      b.lineTo(front, 350);
      b.quadraticCurveTo(front + toe, 352, front + toe, 380);
      b.lineTo(back, 380);
      b.closePath();
    }, () => {
      b.fillStyle = SHADOW;
      b.fillRect(back, 366, wide + toe, 14);
      b.fillRect(front - wide * 0.3, top, wide * 0.3 + toe, 366 - top);
    });
  }

  function shoe(b, x, color, sole) {
    toy(b, color, () => {
      b.moveTo(x - 21, 380);
      b.lineTo(x - 21, 356);
      b.quadraticCurveTo(x - 19, 342, x, 342);
      b.quadraticCurveTo(x + 40, 346, x + 40, 380);
      b.closePath();
    }, () => {
      fill(b, sole, () => b.rect(x - 21, 366, 62, 14));
      bend(b, [x - 11, 353, x + 4, 351], 5, SHINE);
    });
  }

  // The leg or arm on the far side is the near one again, moved over and darker.
  function farLeg(paintLeg, move) {
    return b => { dim = 0.15; b.translate(move, 0); paintLeg(b); dim = 0; };
  }

  function farArm(paintArm) {                    // flipped, so it peeks out on the other side
    return b => { dim = 0.15; lit = -1; b.translate(400, 0); b.scale(-1, 1); paintArm(b); dim = 0; lit = 1; };
  }

  // ---------- faces ----------

  // lookX and lookY move the pupil. lid 0.5 closes the eye halfway.
  function eye(b, x, y, wide, tall, lookX, lookY, lid = 0, lidColor = WHITE) {
    const px = x + lookX, py = y + lookY;
    toy(b, WHITE, () => oval(b, x, y, wide, tall), () => {
      spot(b, px, py, wide * 0.66, tall * 0.68, INK);
      if (!lid) spot(b, px - wide * 0.22, py - tall * 0.26, wide * 0.27, wide * 0.27, WHITE);
      spot(b, px + wide * 0.24, py + tall * 0.24, wide * 0.15, wide * 0.15, WHITE);
      if (!lid) return;
      const edge = y - tall + tall * 2 * lid;
      fill(b, lidColor, () => b.rect(x - wide, y - tall, wide * 2, edge - y + tall));
      bend(b, [x - wide, edge, x, edge + 4, x + wide, edge], 7, INK);
    }, 8);
  }

  // A shiny dark button eye.
  function buttonEye(b, x, y, wide, tall) {
    spot(b, x, y, wide, tall, INK);
    spot(b, x - wide * 0.28, y - tall * 0.36, wide * 0.38, wide * 0.38, WHITE);
    spot(b, x + wide * 0.32, y + tall * 0.36, wide * 0.18, wide * 0.18, WHITE);
  }

  function cheek(b, x, y, r = 12, color = "rgba(255, 110, 120, 0.6)") { spot(b, x, y, r, r * 0.75, color); }

  // While somebody says something hard nobody smiles (faceNow, below). Then every mouth is a calm line.
  // And who rests on a mat has only a small smile. Nobody laughs in their sleep.
  function quiet(b, x, y, wide) {
    if (faceNow !== "serious" && faceNow !== "asleep") return false;
    const smiles = faceNow === "asleep" ? 7 : 1;
    bend(b, [x - wide, y, x, y + smiles, x + wide, y], 7.5, INK);
    return true;
  }

  function smile(b, x, y, wide, deep) { if (!quiet(b, x, y + deep * 0.6, wide * 0.8)) bend(b, [x - wide, y, x, y + deep * 2, x + wide, y], 8, INK); }

  // An open mouth. extras can paint teeth inside it.
  function laugh(b, x, y, wide, deep, extras) {
    if (quiet(b, x, y + deep * 0.4, wide * 0.6)) return;
    toy(b, "#7a1f3d", () => {
      b.moveTo(x - wide, y);
      b.quadraticCurveTo(x, y + 7, x + wide, y);
      b.bezierCurveTo(x + wide * 0.8, y + deep * 1.3, x - wide * 0.8, y + deep * 1.3, x - wide, y);
      b.closePath();
    }, () => {
      spot(b, x + wide * 0.1, y + deep, wide * 0.55, deep * 0.4, "#ff8a8a");
      if (extras) extras();
    }, 8);
  }


  // ==========================================================
  //  THE MASCOT: the LSP logo, come to life
  //  The X has two arms and two legs. The circle is its face,
  //  and the yellow half circle was a big smile all along!
  // ==========================================================

  const COAL = "#2a2533", COAL_LIGHT = "#4d465c", RIM = "#fff3d6", SUN = "#ffbf5e";

  const CROWN = [217, 60, 240, 20, 265, 63];

  // The corners are measured on the real logo, which is 480 wide. This moves them onto our page.
  const onPage = dots => dots.map((dot, i) => i % 2 === 0 ? 17 + dot * 0.76 : 77 + dot * 0.76);

  function logoShape(b, dots) {
    zigzag(b, onPage(dots));
    b.closePath();
  }

  // A black arm or leg with a light rim, so you can see it at night.
  function logoLimb(b, dots, bright) {
    stroke(b, RIM, 26, () => logoShape(b, dots));
    stroke(b, INK, 12, () => logoShape(b, dots));
    fill(b, COAL, () => logoShape(b, dots));
    fill(b, COAL_LIGHT, () => logoShape(b, bright));
  }

  // The two round sides, with the little gap in the middle.
  function logoSides(b, grow) {
    for (const [x, from] of [[128, Math.PI / 2], [354, -Math.PI / 2]]) {
      const [px, py] = onPage([x, 211]);
      b.moveTo(px, py);
      b.arc(px, py, 43 + grow, from, from + Math.PI);
      b.closePath();
    }
  }

  const mascot = {
    id: "mascot", name: MASCOT_NAME, size: 84, armsUp: true, hasFaces: true,
    about: "The LSP logo, wide awake and ready to move.",
    feel: { bounce: 0.75, flop: 0.4, steps: 0.6, arms: 0.8 },
    stats: { run: 1.03, jump: 1.03, float: 1.03, launch: 1.03 },
    joints: {
      armBack: { x: 118, y: 172 }, armFront: { x: 282, y: 172 }, legBack: { x: 146, y: 296 }, legFront: { x: 256, y: 296 },
      extra: { x: 200, y: 240 }, body: { x: 200, y: 300 }, head: { x: 200, y: 240 }
    },
    paint: {
      armBack(b) { logoLimb(b, [0, 0, 182, 0, 219, 57, 236, 140, 150, 190, 110, 157], [12, 7, 60, 7, 156, 146, 122, 158]); },
      legBack(b) { logoLimb(b, [10, 407, 110, 268, 200, 230, 246, 322, 193, 407], [34, 400, 122, 276, 146, 276, 62, 400]); },
      armFront(b) { logoLimb(b, [479, 0, 305, 0, 265, 60, 244, 140, 330, 190, 367, 157], [312, 7, 352, 7, 296, 88, 276, 66]); },
      legFront(b) {
        const [middle] = onPage([240]);
        b.beginPath();
        b.rect(middle - 2, 0, 400, 400);            // no rim on top of the other leg
        b.clip();
        logoLimb(b, [472, 407, 290, 407, 236, 326, 236, 230, 372, 268], [306, 400, 268, 340, 290, 330, 336, 400]);
      },

      // The little crown and the round sides. They peek out from behind everything.
      extra(b) {
        stroke(b, RIM, 26, () => { logoShape(b, CROWN); logoSides(b, 0); });
        stroke(b, INK, 12, () => logoSides(b, 0));
        fill(b, COAL, () => logoSides(b, 0));
      },
      body(b) {
        stroke(b, INK, 12, () => zigzag(b, onPage(CROWN)));
        fill(b, COAL, () => logoShape(b, [...CROWN, 330, 110, 367, 157, 372, 268, 310, 312, 240, 336, 170, 312, 110, 268, 110, 157, 150, 110]));
        fill(b, COAL, () => logoSides(b, -5));
        for (const x of [100, 382]) stroke(b, RIM, 5, () => zigzag(b, onPage([x - 24, 211, x + 24, 211])));
      },

      head(b) {
        const [x, y] = onPage([241, 213]);
        toy(b, RIM, () => oval(b, x, y, 66), () => {
          shade(b, x - 9, y - 9, 66, 66);
          cheek(b, x - 40, y - 5, 11);
          cheek(b, x + 47, y - 5, 10);
        }, 10);
        if (faceNow !== "serious") toy(b, SUN, () => { b.arc(x + 3, y + 8, 38, 0, Math.PI); b.closePath(); },       // the smile
          () => spot(b, x + 6, y + 48, 22, 14, "#ff8f5e"), 8);
        bend(b, [x - 65, y + 8, x + 65, y + 8], 8, INK);                                // the line from the logo
        buttonEye(b, x - 16, y - 24, 11, 16);
        buttonEye(b, x + 26, y - 24, 11, 16);
      }
    }
  };


  // ==========================================================
  //  THE FOUNDERS: Margarita, Vanessa and Vero
  //  Three real people who started a real yoga studio. Be kind!
  //  They share arms, legs and a face. Hair and clothes are their own.
  // ==========================================================

  function founderArm(look) {
    return b => {
      limb(b, [240, 206, 270, 236, 262, 284], 22, look.sleeve);
      if (look.sleeve === look.skin) bend(b, [236, 204, 252, 214], 20, look.top);   // a short strap
      hand(b, 262, 288, 17, look.skin);
    };
  }

  function founderLeg(look) {
    return b => {
      limb(b, [220, 292, 226, 322, 220, 356], 28, look.leggings);
      shoe(b, 220, look.shoes, WHITE);
    };
  }

  function founderBody(b, look) {
    toy(b, look.skin, () => roundBox(b, 184, 160, 34, 44, 12), () => shadeSide(b, 204), 10);   // neck
    toy(b, look.top, () => {
      b.moveTo(158, 206);
      b.quadraticCurveTo(162, 188, 184, 186);
      b.quadraticCurveTo(202, 200, 220, 186);
      b.quadraticCurveTo(242, 188, 246, 206);
      b.quadraticCurveTo(240, 250, 246, 306);
      b.quadraticCurveTo(202, 322, 158, 306);
      b.quadraticCurveTo(166, 250, 158, 206);
      b.closePath();
    }, () => {
      fill(b, look.leggings, () => b.rect(140, 268, 130, 60));
      bend(b, [150, 270, 202, 278, 254, 270], 7, look.trim);
      shadeSide(b, 224);
      bend(b, [172, 208, 170, 226, 173, 246], 6, SHINE);
      if (look.onTop) look.onTop(b);
    });
  }

  function faceShape(b) {
    b.moveTo(158, 106);
    b.bezierCurveTo(158, 44, 262, 44, 262, 106);
    b.bezierCurveTo(262, 152, 240, 176, 212, 176);
    b.bezierCurveTo(182, 176, 158, 152, 158, 106);
    b.closePath();
  }

  function ear(b, skin) { toy(b, skin, () => oval(b, 164, 126, 11, 14), null, 9); }

  // The face. Hair goes behind it first, and in front of it after.
  function founderFace(b, look) {
    ear(b, look.skin);
    toy(b, look.skin, () => faceShape(b), () => {
      shade(b, 202, 104, 58, 66);
      cheek(b, 182, 142, 13, look.blush);
      cheek(b, 246, 140, 11, look.blush);
    });
    b.save();
    if (looksAtYou()) b.translate(-8, 0);                                                 // a bit to the middle: now she looks at you
    founderEye(b, 197, 116, 10, 13, -1, look);
    founderEye(b, 239, 116, looksAtYou() ? 10 : 9, 13, 1, look);
    bend(b, [184, 95, 196, 88, 208, 93], 6, look.brow);
    bend(b, [230, 93, 241, 88, 250, 94], 6, look.brow);
    bend(b, looksAtYou() ? [213, 131, 218, 136, 223, 131] : [221, 128, 226, 134, 219, 136], 5, dark(look.skin, 0.4));    // nose
    b.restore();
  }

  // Which face is painted now: "" is the everyday face, "closed" has the eyes shut, "asleep" has a small smile, too,
  // "you" looks out of the picture, and "serious" looks at you and does not smile.
  let faceNow = "";
  const looksAtYou = () => faceNow === "you" || faceNow === "serious";

  function founderEye(b, x, y, wide, tall, side, look) {
    if (faceNow === "closed" || faceNow === "asleep") {                                                                // a soft, happy line
      if (look.eyeRim) bend(b, [x - wide - 2, y + 1, x, y + 11, x + wide + 2, y + 1], 12, look.eyeRim);
      bend(b, [x - wide - 2, y, x, y + 11, x + wide + 2, y], 6.5, INK);
      return;
    }
    if (look.eyeRim) spot(b, x, y, wide + 3.5, tall + 3.5, look.eyeRim);                       // a soft rim, so dark eyes show on dark skin
    buttonEye(b, x, y, wide, tall);
    if (look.lashes === false) return;
    bend(b, [x + side * wide * 0.7, y - tall * 0.7, x + side * (wide + 8), y - tall - 3], 5, INK);   // lashes
  }

  // A big bright smile, almost all teeth.
  function bigSmile(b, wide) {
    if (quiet(b, 218, 152, wide * 0.6)) return;
    toy(b, WHITE, () => {
      b.moveTo(218 - wide, 143);
      b.quadraticCurveTo(218, 152, 218 + wide, 143);
      b.bezierCurveTo(218 + wide * 0.8, 175, 218 - wide * 0.8, 175, 218 - wide, 143);
      b.closePath();
    }, () => spot(b, 220, 172, wide * 0.6, 9, "#e8606b"), 7);
  }

  // Founders have big heads, so you can see who is who from far away. Small people have even bigger ones.
  function bigger(paintHair, headSize) {
    return b => {
      b.translate(204, 178);
      b.scale(headSize, headSize);
      b.translate(-204, -178);
      paintHair(b);
    };
  }

  // A wider body has its arms further out.
  function moved(paint, x) { return b => { b.translate(x, 0); paint(b); }; }

  // ---------- bones: arms and legs that are drawn fresh in every pose (puppet.js, class poses) ----------

  // Another arm in another place. dots: the shoulder, the bend and the hand.
  // sleeve: "long", "tee" (it ends above the elbow) or "strap" (only at the shoulder).
  function liveArm(b, dots, { skin, top, trim, sleeve, thick = 22, hand: handSize = 17 }) {
    const [x, y, bx, by, hx, hy] = dots, long = sleeve === "long";
    limb(b, dots, thick, long ? top : skin);
    if (sleeve === "tee") {
      const x1 = x + (bx - x) * 0.42, y1 = y + (by - y) * 0.42, x2 = bx + (hx - bx) * 0.42, y2 = by + (hy - by) * 0.42;     // the first piece of the same curve
      limb(b, [x, y, x1, y1, x1 + (x2 - x1) * 0.42, y1 + (y2 - y1) * 0.42], thick + 7, top);
    }
    if (sleeve === "strap") spot(b, x - 1, y - 2, thick * 0.56, thick * 0.5, top);
    if (long && trim) {
      const back = Math.hypot(hx - bx, hy - by) || 1, ux = (hx - bx) / back, uy = (hy - by) / back, cx = hx - ux * 17, cy = hy - uy * 17;
      bend(b, [cx - uy * thick * 0.42, cy + ux * thick * 0.42, cx + uy * thick * 0.42, cy - ux * thick * 0.42], 6, trim);
    }
    hand(b, hx, hy, handSize, skin);
  }

  // Another leg in another place. bare: from here on you see skin (shorts and skirts).
  function liveLeg(b, dots, { skin, cloth, shoes, thick = 28, kind = "leggings" }) {
    const [x, y, bx, by, fx, fy] = dots, bare = kind !== "leggings", dir = Math.atan2(fy - by, fx - bx), flat = Math.abs(Math.sin(dir)) < 0.75;
    limb(b, dots, bare ? thick - 5 : thick, bare ? skin : cloth);
    if (kind === "shorts") limb(b, [x, y, x + (bx - x) * 0.5, y + (by - y) * 0.5, x + (bx - x) * 0.75 + (fx - bx) * 0.1, y + (by - y) * 0.75], thick + 6, cloth);
    b.save();
    b.translate(fx, fy);
    if (flat) b.rotate(fx > bx ? -0.5 : 0.5);                  // a foot that lies on its side
    b.translate(-220 - (flat && fx < bx ? 12 : 0), -358);
    if (flat && fx < bx) { b.translate(440, 0); b.scale(-1, 1); }
    shoe(b, 220, shoes, WHITE);
    b.restore();
  }

  // paintArm and paintLeg are what puppet.js asks for. skirt: a long skirt hides folded legs.
  function bonesOf(arm, leg, more = {}) {
    return { paintArm: (b, dots) => liveArm(b, dots, arm), paintLeg: (b, dots) => liveLeg(b, dots, leg), arm, leg, ...more };
  }
  function founderBones(look) {
    return bonesOf({ skin: look.skin, top: look.sleeve === look.skin ? look.top : look.sleeve, sleeve: look.sleeve === look.skin ? "strap" : "long" },
                   { skin: look.skin, cloth: look.leggings, shoes: look.shoes });
  }

  // Puts one founder together from a list of colors and a few hair brushes.
  // me.js uses this for you, too. It brings its own arm, leg, body and mouth, and changes the sizes.
  function founder(look) {
    const { size = 80, headSize = 1.16, wide = 1 } = look;
    const arm = look.arm || founderArm(look), leg = look.leg || founderLeg(look), farSideLeg = look.farSideLeg || leg;
    const body = look.body || (b => founderBody(b, look)), mouth = look.mouth || (b => bigSmile(b, look.smile));
    const out = x => 202 + (x - 202) * wide;                   // a pin on a wide body moves away from the middle
    const { hairPin } = look;
    return {
      id: look.id, name: look.name, size, founder: look.founder !== false, about: look.about, feel: look.feel, stats: look.stats,
      plan: look, bones: { ...(look.bones || founderBones(look)), headSize },
      joints: {
        armBack: { x: out(164), y: 208 }, armFront: { x: out(240), y: 208 }, legBack: { x: out(186), y: 296 }, legFront: { x: out(220), y: 296 },
        extra: { x: 204 + (hairPin.x - 204) * headSize, y: 178 + (hairPin.y - 178) * headSize }, body: { x: 202, y: 300 }, head: { x: 204, y: 176 }
      },
      paint: {
        armBack: moved(farArm(arm), out(164) - 164), armFront: moved(arm, out(240) - 240),
        legBack: moved(farLeg(farSideLeg, -36), out(186) - 186), legFront: moved(leg, out(220) - 220),
        extra: bigger(look.swingingHair, headSize),
        body,
        head: bigger(b => {
          look.hairBehind(b);
          if (look.faceless) return look.hairInFront(b);
          founderFace(b, look);
          b.save();
          if (looksAtYou()) b.translate(-8, 0);
          mouth(b);
          b.restore();
          look.hairInFront(b);
        }, headSize)
      }
    };
  }

  // ---------- Margarita: she leads the way ----------

  const HONEY = "#8f5a33", HONEY_GLOW = "#cf9458", RIBBON = "#e23b3b";

  const margarita = founder({
    id: "margarita", name: "Margarita",
    about: HER.about,
    feel: { bounce: 0.55, flop: 0.8, steps: 0.75, arms: 0.7 },
    stats: { run: 1.05, jump: 1.05, float: 1, launch: 1.05 },
    skin: "#f0b78f", brow: "#6d4326", top: "#453d63", sleeve: "#453d63", trim: "#ffd23f",
    leggings: "#bd7430", shoes: "#ff6b57", smile: 25,

    // a high ponytail, tied with a red ribbon
    hairPin: { x: 160, y: 84 },
    swingingHair(b) {
      toy(b, HONEY, () => {
        b.moveTo(168, 62);
        b.bezierCurveTo(104, 40, 62, 104, 82, 172);
        b.bezierCurveTo(88, 206, 70, 226, 52, 234);
        b.bezierCurveTo(108, 250, 140, 208, 134, 166);
        b.bezierCurveTo(130, 132, 146, 112, 172, 100);
        b.closePath();
      }, () => {
        bend(b, [146, 72, 100, 88, 102, 150, 102, 204, 80, 230], 11, HONEY_GLOW);
        bend(b, [158, 92, 122, 112, 122, 166, 116, 206], 6, dark(HONEY));
      });
      limb(b, [150, 84, 128, 118, 142, 150], 9, RIBBON);
      toy(b, RIBBON, () => {
        b.moveTo(158, 78);
        b.bezierCurveTo(136, 34, 100, 48, 112, 80);
        b.bezierCurveTo(102, 110, 138, 118, 158, 84);
        b.closePath();
      }, () => shade(b, 124, 70, 28, 24), 10);
    },
    hairBehind(b) { toy(b, HONEY, () => oval(b, 200, 98, 60, 58), () => shade(b, 188, 88, 60, 58)); },
    hairInFront(b) {
      toy(b, HONEY, () => {                                    // swept back to one side
        b.moveTo(152, 116);
        b.bezierCurveTo(138, 34, 230, 18, 262, 72);
        b.quadraticCurveTo(270, 90, 264, 108);
        b.bezierCurveTo(256, 80, 236, 68, 212, 66);
        b.bezierCurveTo(188, 74, 170, 88, 166, 118);
        b.closePath();
      }, () => {
        bend(b, [160, 90, 178, 56, 222, 46], 9, HONEY_GLOW);
        bend(b, [170, 98, 188, 72, 216, 60], 5, dark(HONEY));
      });
      toy(b, "#ffd23f", () => oval(b, 163, 148, 6), null, 6);  // a small gold earring
    }
  });

  // ---------- Vanessa: calm, strong, first to help ----------

  const NIGHT = "#2f2a38", NIGHT_GLOW = "#69708f", SAGE = "#78ab9d";

  const vanessa = founder({
    id: "vanessa", name: "Vanessa",
    about: "She helped start the studio. She is a school social worker who teaches yoga, too.",
    feel: { bounce: 0.5, flop: 0.9, steps: 0.7, arms: 0.75 },
    stats: { run: 1, jump: 1.12, float: 1, launch: 1 },
    skin: "#dc9c72", brow: NIGHT, top: SAGE, sleeve: "#dc9c72", trim: "#d8efe4",
    leggings: "#5f9488", shoes: "#ff8fa3", smile: 22,

    // very long, very straight black hair
    hairPin: { x: 176, y: 104 },
    swingingHair(b) {
      toy(b, NIGHT, () => {
        b.moveTo(214, 78);
        b.bezierCurveTo(130, 60, 118, 130, 122, 190);
        b.quadraticCurveTo(122, 240, 112, 282);
        b.quadraticCurveTo(146, 296, 184, 282);
        b.quadraticCurveTo(206, 200, 214, 120);
        b.closePath();
      }, () => {
        bend(b, [150, 104, 140, 170, 142, 230, 134, 276], 10, NIGHT_GLOW);
        bend(b, [172, 120, 162, 190, 162, 278], 5, INK);
      });
    },
    hairBehind(b) { toy(b, NIGHT, () => oval(b, 202, 98, 62, 60)); },
    hairInFront(b) {
      toy(b, NIGHT, () => {                                    // parted in the middle, one side in front
        b.moveTo(222, 48);
        b.bezierCurveTo(160, 30, 134, 84, 142, 150);
        b.quadraticCurveTo(144, 190, 138, 226);
        b.quadraticCurveTo(158, 236, 174, 226);
        b.bezierCurveTo(180, 180, 158, 130, 178, 100);
        b.quadraticCurveTo(200, 84, 222, 48);
        b.closePath();
      }, () => {
        bend(b, [198, 54, 158, 74, 156, 130, 160, 180, 156, 222], 9, NIGHT_GLOW);
      });
      toy(b, NIGHT, () => {
        b.moveTo(220, 48);
        b.bezierCurveTo(262, 40, 280, 90, 270, 160);
        b.quadraticCurveTo(262, 168, 256, 156);
        b.bezierCurveTo(264, 112, 246, 88, 220, 48);
        b.closePath();
      }, () => bend(b, [244, 60, 264, 88, 263, 130], 6, NIGHT_GLOW));
    }
  });

  // ---------- Vero: glasses on, music up ----------

  const COCOA = "#5a3524", COCOA_GLOW = "#9a6242", FOREST = "#3f7a5c";

  const vero = founder({
    id: "vero", name: "Vero",
    about: "She helped start the studio. She grew up in La Villita and teaches Banda Sculpt.",
    feel: { bounce: 0.7, flop: 0.75, steps: 0.85, arms: 0.9 },
    stats: { run: 1.1, jump: 1.03, float: 1, launch: 1 },
    skin: "#eab08a", brow: COCOA, top: FOREST, sleeve: "#eab08a", trim: "#ffd23f",
    leggings: "#4a4258", shoes: "#ffd23f", smile: 22,

    // long brown waves down the back
    hairPin: { x: 176, y: 104 },
    swingingHair(b) {
      toy(b, COCOA, () => {
        b.moveTo(212, 78);
        b.bezierCurveTo(130, 58, 116, 120, 126, 160);
        b.bezierCurveTo(136, 196, 104, 214, 112, 262);
        b.quadraticCurveTo(140, 280, 172, 262);
        b.bezierCurveTo(200, 210, 206, 170, 212, 120);
        b.closePath();
      }, () => {
        bend(b, [152, 100, 140, 146, 152, 186, 130, 222, 136, 258], 10, COCOA_GLOW);
        bend(b, [174, 120, 166, 180, 154, 256], 5, dark(COCOA));
      });
    },
    hairBehind(b) { toy(b, COCOA, () => oval(b, 202, 98, 61, 59), () => shade(b, 190, 88, 60, 58)); },
    hairInFront(b) {
      for (const [x, r] of [[196, 22], [241, 20]]) {           // big round glasses
        stroke(b, "#8a5a2b", 8, () => oval(b, x, 117, r));
        stroke(b, "#ffe08a", 4, () => oval(b, x, 117, r));
      }
      bend(b, [173, 114, 162, 112], 7, "#8a5a2b");
      toy(b, COCOA, () => {                                    // a deep side part
        b.moveTo(150, 128);
        b.bezierCurveTo(134, 40, 214, 24, 250, 54);
        b.quadraticCurveTo(272, 74, 268, 112);
        b.bezierCurveTo(258, 84, 244, 76, 230, 68);
        b.bezierCurveTo(200, 82, 178, 86, 168, 128);
        b.closePath();
      }, () => {
        bend(b, [158, 98, 176, 58, 226, 48], 9, COCOA_GLOW);
        bend(b, [170, 104, 186, 78, 222, 62], 5, dark(COCOA));
      });
      stroke(b, INK, 13, () => oval(b, 162, 156, 11));         // gold hoops
      stroke(b, "#ffd23f", 6, () => oval(b, 162, 156, 11));
    }
  });


  // ==========================================================
  //  ENROLLA: a rolled yoga mat who wants to see everything
  // ==========================================================

  function enrollaArm(b) {
    limb(b, [246, 240, 280, 262, 250, 292, 270, 322], 17, "#17b890");
    hand(b, 270, 324, 17, "#5fd6b5");
  }
  function enrollaLeg(b) { peg(b, 224, 304, 36, 14, "#0e6e58"); }

  const enrolla = {
    id: "enrolla", name: "Enrolla", size: 68,
    about: "A curious mat who unrolls for every new friend.",
    feel: { bounce: 0.5, flop: 0.95, steps: 0.4, arms: 0.85 },
    stats: { run: 1, jump: 1, float: 1.12, launch: 1 },
    joints: {
      armBack: { x: 154, y: 240 }, armFront: { x: 246, y: 240 }, legBack: { x: 176, y: 318 }, legFront: { x: 224, y: 318 },
      extra: { x: 152, y: 224 }, body: { x: 200, y: 318 }, head: { x: 200, y: 228 }
    },
    paint: {
      armBack: farArm(enrollaArm), armFront: enrollaArm, legBack: farLeg(enrollaLeg, -48), legFront: enrollaLeg,

      // the carry strap makes a loop behind the back
      extra(b) { limb(b, [152, 224, 92, 214, 58, 286, 92, 350, 142, 316, 152, 224], 14, "#ffd23f"); },

      body(b) {
        toy(b, "#149c7a", () => {
          b.moveTo(146, 208);
          b.lineTo(254, 208);
          b.lineTo(254, 330);
          b.quadraticCurveTo(200, 352, 146, 330);
          b.closePath();
        }, () => {
          shadeSide(b, 232);
          bend(b, [168, 210, 168, 344], 6, dark("#149c7a", 0.45));
          bend(b, [158, 256, 158, 300], 6, SHINE);
        });
        // one corner of the mat is curling up
        toy(b, "#17b890", () => {
          b.moveTo(170, 292);
          b.quadraticCurveTo(158, 328, 124, 332);
          b.quadraticCurveTo(144, 356, 176, 342);
          b.closePath();
        }, () => bend(b, [140, 336, 158, 330, 168, 312], 5, SHINE), 10);
      },

      head(b) {
        toy(b, "#149c7a", () => {
          b.moveTo(138, 74);
          b.lineTo(262, 74);
          b.lineTo(262, 222);
          b.quadraticCurveTo(200, 250, 138, 222);
          b.closePath();
        }, () => {
          shadeSide(b, 242);
          bend(b, [168, 98, 168, 240], 6, dark("#149c7a", 0.45));
          bend(b, [153, 114, 153, 182], 7, SHINE);
          cheek(b, 180, 186, 12);
          cheek(b, 244, 184, 11);
        });
        toy(b, "#17b890", () => oval(b, 200, 74, 62, 28), () => {
          shade(b, 190, 68, 62, 28);
          bend(b, [146, 72, 158, 54, 194, 51], 6, SHINE);
          enrollaSpiral(b);
        });
        eye(b, 192, 152, 20, 24, 5, -6);
        eye(b, 235, 151, 16, 22, 4, -6);
        bend(b, [224, 118, 236, 110, 249, 117], 8, INK);      // one eyebrow up: "what is that?"
        laugh(b, 216, 188, 13, 18);
        // the yellow strap hugs the roll and hides the bend
        toy(b, "#ffd23f", () => {
          b.moveTo(135, 206);
          b.quadraticCurveTo(200, 236, 265, 206);
          b.lineTo(265, 230);
          b.quadraticCurveTo(200, 260, 135, 230);
          b.closePath();
        }, () => { shadeSide(b, 240); bend(b, [146, 219, 164, 226], 5, SHINE); }, 10);
        toy(b, WHITE, () => roundBox(b, 178, 219, 28, 28, 7), () => spot(b, 192, 233, 5, 5, INK), 8);
      }
    }
  };

  function enrollaSpiral(b) {
    stroke(b, INK, 7, () => {
      for (let i = 0; i <= 50; i++) {
        const turn = i / 50 * TAU * 2.2, near = 0.84 - i / 50 * 0.72;
        const x = 200 + Math.cos(turn) * 62 * near, y = 75 + Math.sin(turn) * 28 * near;
        if (i === 0) b.moveTo(x, y); else b.lineTo(x, y);
      }
    });
  }


  // ==========================================================
  //  NANA PESA: a kettlebell grandma, proud of every step
  // ==========================================================

  function nanaArm(b) {
    limb(b, [288, 262, 320, 278, 316, 312], 24, "#f2a65a");
    hand(b, 316, 320, 18, "#7a68b0");
  }
  function nanaLeg(b) {
    peg(b, 228, 306, 38, 16, "#5b4b8a");
    toy(b, "#fff1dc", () => oval(b, 252, 356, 9), null, 7);   // fluffy slipper ball
  }

  const nanaPesa = {
    id: "nanapesa", name: "Nana Pesa", size: 66,
    about: "Slow, proud, and strong enough to carry everyone home.",
    feel: { bounce: 0.12, flop: 0.25, steps: 0.05, arms: 0.2 },
    stats: { run: 0.95, jump: 1, float: 1, launch: 1.2 },
    joints: {
      armBack: { x: 112, y: 262 }, armFront: { x: 288, y: 262 }, legBack: { x: 172, y: 320 }, legFront: { x: 228, y: 320 },
      extra: { x: 104, y: 262 }, body: { x: 200, y: 320 }, head: { x: 200, y: 240 }
    },
    paint: {
      armBack: farArm(nanaArm), armFront: nanaArm, legBack: farLeg(nanaLeg, -56), legFront: nanaLeg,

      // the end of the shawl flaps behind
      extra(b) {
        toy(b, dark("#f2a65a", 0.12), () => {
          b.moveTo(118, 238);
          b.quadraticCurveTo(62, 244, 34, 310);
          b.lineTo(54, 306); b.lineTo(60, 328); b.lineTo(78, 314); b.lineTo(92, 330);
          b.quadraticCurveTo(100, 300, 124, 286);
          b.closePath();
        }, () => {
          bend(b, [110, 252, 72, 262, 50, 304], 5, "#ffd3a1");
          bend(b, [116, 272, 90, 284, 76, 316], 5, "#c9793a");
        });
      },

      body(b) {
        limb(b, [136, 200, 98, 68, 302, 68, 264, 200], 28, "#5b4b8a");
        bend(b, [146, 98, 160, 72, 192, 64], 6, SHINE);
        toy(b, "#7a68b0", () => {                              // the bell, with a flat bottom
          b.ellipse(200, 246, 116, 98, 0, Math.PI - 1.115, TAU + 1.115);
          b.closePath();
        }, () => {
          shade(b, 180, 226, 116, 100);
          bend(b, [100, 226, 108, 188, 138, 166], 8, SHINE);
        });
        nanaShawl(b);
      },

      head(b) {
        for (const [x, y, r] of [[124, 194, 14], [150, 174, 17], [262, 180, 15], [230, 166, 17], [189, 162, 21]]) {
          toy(b, "#e9e2f5", () => oval(b, x, y, r), () => shade(b, x - 5, y - 5, r, r), 8);
          bend(b, [x - r * 0.4, y + 2, x, y - r * 0.6, x + r * 0.4, y + 2], 4, "#a79bc6");
        }
        cheek(b, 150, 246, 14);
        cheek(b, 258, 245, 13);
        nanaLens(b, 177, 216, 26);
        nanaLens(b, 235, 216, 24);
        bend(b, [203, 214, 211, 214], 8, INK);
        bend(b, [151, 212, 124, 206], 8, INK);
        smile(b, 208, 250, 17, 9);
      }
    }
  };

  function nanaLens(b, x, y, r) {
    spot(b, x, y, r, r, "#f3f8ff");
    buttonEye(b, x + 4, y + 2, 12, 14);
    bend(b, [x - 12, y - 9, x + 4, y - 20, x + 18, y - 9], 6, INK);         // a kind, soft lid
    stroke(b, INK, 15, () => oval(b, x, y, r));
    stroke(b, "#ffd23f", 6, () => oval(b, x, y, r));
  }

  function nanaShawl(b) {
    toy(b, "#f2a65a", () => {
      b.moveTo(82, 230);
      b.quadraticCurveTo(204, 322, 318, 230);
      let x = 328, y = 270;
      b.lineTo(x, y);
      for (let i = 1; i <= 7; i++) {                           // wavy knitted edge
        const nextX = 328 - i * 256 / 7, nextY = 270 + Math.sin(i / 7 * Math.PI) * 46;
        b.quadraticCurveTo((x + nextX) / 2, (y + nextY) / 2 + 22, nextX, nextY);
        x = nextX; y = nextY;
      }
      b.closePath();
    }, () => {
      bend(b, [78, 246, 204, 342, 326, 246], 6, "#ffd3a1");
      bend(b, [76, 268, 204, 366, 330, 268], 6, "#c9793a");
      for (let i = 0; i < 9; i++) {                            // little stitches
        const x = 96 + i * 27, y = 306 - Math.pow((x - 204) / 124, 2) * 48;
        bend(b, [x - 6, y - 5, x, y + 4, x + 6, y - 5], 4, "#fff1dc");
      }
      shadeSide(b, 294);
    });
    toy(b, "#ffd23f", () => oval(b, 206, 284, 13), () => shade(b, 202, 280, 12, 12), 9);
  }


  // ==========================================================
  //  CUENCO: a brass singing bowl, half asleep and very calm
  // ==========================================================

  function cuencoArm(b) {
    limb(b, [312, 206, 344, 238, 316, 276, 334, 304], 13, "#e9bb5c");
    hand(b, 334, 308, 15, "#f6d98a");
  }
  function cuencoLeg(b) {
    limb(b, [228, 274, 228, 352], 14, "#b07c2c");
    shoe(b, 228, "#b5446e", "#7e2b4c");
  }

  const cuenco = {
    id: "cuenco", name: "Cuenco", size: 66,
    about: "One soft hum and the whole room feels calm.",
    feel: { bounce: 0.1, flop: 0.25, steps: 0.35, arms: 0.3 },
    stats: { run: 1, jump: 1, float: 1.2, launch: 1 },
    joints: {
      armBack: { x: 88, y: 206 }, armFront: { x: 312, y: 206 }, legBack: { x: 172, y: 274 }, legFront: { x: 228, y: 274 },
      extra: { x: 117, y: 206 }, body: { x: 200, y: 280 }, head: { x: 200, y: 224 }
    },
    paint: {
      armBack: farArm(cuencoArm), armFront: cuencoArm, legBack: farLeg(cuencoLeg, -56), legFront: cuencoLeg,

      // the felt mallet rides on its back
      extra(b) {
        limb(b, [126, 236, 78, 74], 13, "#c98a4b");
        toy(b, "#b5446e", () => oval(b, 76, 76, 32, 30), () => {
          shade(b, 66, 66, 32, 30);
          bend(b, [44, 84, 74, 96, 110, 76], 6, "#f2a0bd");
          bend(b, [54, 68, 60, 56, 74, 53], 6, SHINE);
        });
      },

      body(b) {
        toy(b, "#d9a441", () => {
          b.moveTo(342, 150);
          b.ellipse(200, 150, 142, 146, 0, 0, Math.PI);
          b.closePath();
        }, () => {
          shade(b, 172, 150, 142, 128);
          stroke(b, "#a3701f", 5, () => b.ellipse(200, 156, 142, 44, 0, 0, Math.PI));
          for (let i = -4; i <= 4; i++) {                      // hammered dots under the rim
            const x = 200 + i * 28;
            spot(b, x, 158 + 54 * Math.sqrt(1 - Math.pow((x - 200) / 142, 2)), 5, 4, "#a3701f");
          }
          bend(b, [76, 206, 90, 240, 116, 264], 8, SHINE);
        });
        toy(b, "#f6d98a", () => oval(b, 200, 150, 142, 30), () => {
          shade(b, 176, 146, 142, 32);
          spot(b, 200, 152, 118, 17, "#7d5518");
          spot(b, 214, 159, 96, 9, "#a3701f");
          stroke(b, INK, 7, () => oval(b, 200, 152, 118, 17));
          bend(b, [66, 146, 90, 130, 150, 126], 6, "#fff8df");
        });
      },

      head(b) {
        cheek(b, 150, 254, 14);
        cheek(b, 268, 252, 13);
        eye(b, 180, 236, 23, 20, 4, 5, 0.52, "#ebbf63");
        eye(b, 238, 236, 20, 19, 4, 5, 0.52, "#ebbf63");
        bend(b, [158, 238, 149, 233], 6, INK);                 // sleepy lashes
        bend(b, [257, 238, 266, 233], 6, INK);
        smile(b, 211, 264, 13, 7);
      }
    }
  };


  // ==========================================================
  //  CHIQUI: a maraca toddler, mostly head and giggles
  // ==========================================================

  function chiquiArm(b) {
    limb(b, [218, 290, 246, 296, 252, 320], 13, "#dba66b");
    hand(b, 252, 324, 14, "#ffd23f");
  }
  function chiquiLeg(b) { peg(b, 214, 318, 26, 12, "#a3672f"); }

  const chiqui = {
    id: "chiqui", name: "Chiqui", size: 62,
    about: "Giggles, shakes, and never walks when hopping will do.",
    feel: { bounce: 1, flop: 0.75, steps: 0.12, arms: 0.6 },
    stats: { run: 1.12, jump: 1, float: 1, launch: 1 },
    joints: {
      armBack: { x: 182, y: 290 }, armFront: { x: 218, y: 290 }, legBack: { x: 186, y: 327 }, legFront: { x: 214, y: 327 },
      extra: { x: 180, y: 274 }, body: { x: 200, y: 326 }, head: { x: 200, y: 250 }
    },
    paint: {
      armBack: farArm(chiquiArm), armFront: chiquiArm, legBack: farLeg(chiquiLeg, -28), legFront: chiquiLeg,

      // two ribbon ends tied at the neck
      extra(b) {
        limb(b, [180, 274, 146, 290, 142, 330], 11, "#149c7a");
        limb(b, [180, 274, 138, 262, 106, 298], 11, "#17b890");
      },

      body(b) {
        toy(b, "#c98a4b", () => roundBox(b, 170, 226, 60, 112, 22), () => {
          shadeSide(b, 212);
          bend(b, [190, 292, 192, 310, 189, 328], 4, "#9a642c");      // wood grain
          bend(b, [203, 288, 200, 306, 203, 324], 4, "#9a642c");
          bend(b, [180, 290, 180, 314], 5, SHINE);
        });
        toy(b, "#ffd23f", () => roundBox(b, 166, 266, 68, 17, 8), () => shadeSide(b, 212), 8);
      },

      head(b) {
        toy(b, "#e4572e", () => {
          b.moveTo(200, 46);
          b.bezierCurveTo(262, 46, 304, 104, 304, 164);
          b.bezierCurveTo(304, 222, 258, 260, 200, 260);
          b.bezierCurveTo(142, 260, 96, 222, 96, 164);
          b.bezierCurveTo(96, 104, 138, 46, 200, 46);
          b.closePath();
        }, () => {
          chiquiBand(b);
          shade(b, 182, 136, 108, 112);
          bend(b, [112, 176, 108, 150, 118, 124], 9, SHINE);
          bend(b, [146, 72, 160, 60, 178, 55], 8, SHINE);
          cheek(b, 146, 206, 17);
          cheek(b, 279, 202, 15);
        });
        buttonEye(b, 183, 174, 19, 24);
        buttonEye(b, 246, 174, 17, 23);
        bend(b, [168, 142, 180, 133, 194, 139], 7, INK);
        bend(b, [238, 138, 250, 132, 262, 141], 7, INK);
        laugh(b, 216, 204, 26, 30, () => fill(b, WHITE, () => roundBox(b, 209, 200, 15, 17, 4)));   // one tooth!
      }
    }
  };

  function chiquiBand(b) {
    fill(b, "#ffd23f", () => {
      b.moveTo(88, 62);
      b.quadraticCurveTo(200, 104, 312, 62);
      b.lineTo(312, 100);
      b.quadraticCurveTo(200, 142, 88, 100);
      b.closePath();
    });
    bend(b, [88, 62, 200, 104, 312, 62], 7, INK);
    bend(b, [88, 100, 200, 142, 312, 100], 7, INK);
    for (let i = 0; i < 7; i++) {
      const x = 110 + i * 30;
      spot(b, x, 81 + 21 * (1 - Math.pow((x - 200) / 112, 2)), 8, 8, "#b5361f");
    }
  }


  // ==========================================================
  //  LIGA: a stretch band teen, too cool to hurry (but fast)
  // ==========================================================

  function ligaArm(b) {
    limb(b, [240, 160, 288, 194, 236, 242, 270, 290], 14, "#c93f87");
    hand(b, 270, 292, 15, "#7ee0d2");
  }
  function ligaLeg(b) {
    limb(b, [222, 264, 244, 308, 222, 354], 15, "#c93f87");
    shoe(b, 222, "#7ee0d2", WHITE);
  }

  const liga = {
    id: "liga", name: "Liga", size: 72,
    about: "Stretches far, stays cool, and always bounces back for friends.",
    feel: { bounce: 0.45, flop: 0.6, steps: 1, arms: 1 },
    stats: { run: 1, jump: 1.1, float: 1, launch: 1 },
    joints: {
      armBack: { x: 160, y: 160 }, armFront: { x: 240, y: 160 }, legBack: { x: 178, y: 264 }, legFront: { x: 222, y: 264 },
      extra: { x: 166, y: 140 }, body: { x: 200, y: 268 }, head: { x: 202, y: 124 }
    },
    paint: {
      armBack: farArm(ligaArm), armFront: ligaArm, legBack: farLeg(ligaLeg, -44), legFront: ligaLeg,

      // the knot that holds the band together, tied in a big bow
      extra(b) {
        limb(b, [158, 140, 128, 172, 138, 222], 11, "#4fc2b3");
        for (const bow of [[158, 138, 128, 78, 74, 96, 100, 142], [158, 142, 86, 138, 76, 194, 128, 184]]) {
          toy(b, "#7ee0d2", () => {
            b.moveTo(bow[0], bow[1]);
            b.bezierCurveTo(bow[2], bow[3], bow[4], bow[5], bow[6], bow[7]);
            b.quadraticCurveTo((bow[6] + bow[0]) / 2, bow[7], bow[0], bow[1]);
            b.closePath();
          }, () => shade(b, 100, 118, 46, 42));
        }
        toy(b, "#a9efe5", () => oval(b, 158, 140, 14), null, 10);
      },

      // one long open loop. You can see right through!
      body(b) {
        tube(b, 22, "#ef5da8", () => oval(b, 200, 198, 46, 76));
        bend(b, [152, 206, 154, 166, 170, 138], 5, SHINE);
      },

      head(b) {
        toy(b, "#ef5da8", () => oval(b, 206, 98, 43), () => {
          shade(b, 197, 90, 43, 43);
          cheek(b, 184, 121, 10);
          cheek(b, 239, 119, 8);
        });
        eye(b, 196, 105, 14, 14, 4, 2, 0.4, "#c93f87");
        eye(b, 228, 105, 11, 13, 3, 2, 0.4, "#c93f87");
        bend(b, [205, 126, 220, 133, 233, 121], 7, INK);       // half a smile is plenty
        toy(b, "#c93f87", () => {                              // the swoosh of hair
          b.moveTo(160, 106);
          b.bezierCurveTo(148, 62, 190, 42, 226, 47);
          b.bezierCurveTo(266, 50, 272, 76, 254, 86);
          b.bezierCurveTo(232, 72, 192, 78, 160, 106);
          b.closePath();
        }, () => {
          bend(b, [170, 82, 194, 62, 230, 62], 6, "#f59ac8");
          bend(b, [180, 92, 208, 74, 246, 78], 5, dark("#c93f87"));
        });
      }
    }
  };


  // ==========================================================
  //  RETUMBO: a speaker cabinet who starts every party
  // ==========================================================

  function retumboArm(b) {
    tube(b, 13, "#e07a5f", () => zigzag(b, [292, 212, 326, 230, 300, 254, 328, 276, 312, 302]));
    hand(b, 312, 308, 18, "#f7ede2");
  }
  function retumboLeg(b) { peg(b, 246, 292, 50, 16, "#e07a5f"); }

  const retumbo = {
    id: "retumbo", name: "Retumbo", size: 66,
    about: "Turns any quiet corner into a dance party.",
    feel: { bounce: 0.7, flop: 0.4, steps: 0.45, arms: 0.8 },
    stats: { run: 1.08, jump: 1, float: 1, launch: 1 },
    joints: {
      armBack: { x: 108, y: 212 }, armFront: { x: 292, y: 212 }, legBack: { x: 154, y: 304 }, legFront: { x: 246, y: 304 },
      extra: { x: 148, y: 126 }, body: { x: 200, y: 304 }, head: { x: 200, y: 212 }
    },
    paint: {
      armBack: farArm(retumboArm), armFront: retumboArm, legBack: farLeg(retumboLeg, -92), legFront: retumboLeg,

      extra(b) {                                               // the antenna
        limb(b, [156, 138, 108, 66], 10, "#c9ced9");
        toy(b, "#ffd23f", () => oval(b, 106, 66, 20), () => {
          shade(b, 100, 59, 19, 19);
          spot(b, 99, 58, 5, 5, WHITE);
        });
      },

      body(b) {
        toy(b, "#2f4b7c", () => roundBox(b, 92, 112, 216, 204, 26), () => {
          fill(b, "#3e5f97", () => roundBox(b, 112, 132, 170, 160, 18));
          shadeSide(b, 284);
          b.fillRect(92, 294, 192, 22);
          bend(b, [104, 176, 104, 134, 116, 124, 160, 123], 7, SHINE);
        });
        for (const x of [130, 266]) {                          // volume knobs
          toy(b, "#ffd23f", () => oval(b, x, 283, 10), null, 7);
          bend(b, [x, 283, x + 3, 277], 4, INK);
        }
      },

      head(b) {
        retumboCone(b, 153, 192, 39);
        retumboCone(b, 243, 192, 37);
        bend(b, [128, 145, 148, 136, 170, 143], 10, "#e07a5f");
        bend(b, [224, 143, 246, 134, 266, 144], 10, "#e07a5f");
        cheek(b, 130, 246, 12);
        cheek(b, 268, 245, 12);
        laugh(b, 201, 243, 40, 38, () => {
          fill(b, "#f7ede2", () => b.rect(158, 238, 86, 17));  // teeth like piano keys
          for (const x of [181, 201, 221]) bend(b, [x, 240, x, 255], 4, INK);
        });
      }
    }
  };

  // A speaker cone that is also an eye.
  function retumboCone(b, x, y, r) {
    toy(b, "#f7ede2", () => oval(b, x, y, r), () => {
      shade(b, x - 7, y - 7, r, r);
      stroke(b, "#cbb79f", 4, () => oval(b, x, y, r * 0.74));
      buttonEye(b, x + 6, y + 1, r * 0.52, r * 0.55);
    }, 10);
  }


  // ==========================================================
  //  ABANI: a folding fan, shy at first, brave when it counts
  // ==========================================================

  function abaniArm(b) {
    limb(b, [221, 281, 254, 294, 246, 332], 11, "#e3a144");
    hand(b, 246, 336, 13, "#f6bd60");
  }
  function abaniLeg(b) {
    limb(b, [213, 297, 215, 354], 11, "#e3a144");
    shoe(b, 215, "#84a59d", "#56776f");
  }

  const abani = {
    id: "abani", name: "Abani", size: 68, extraInFront: true,
    about: "A little shy, until someone needs a brave breeze.",
    feel: { bounce: 0.4, flop: 0.7, steps: 0.5, arms: 0.5 },
    stats: { run: 1, jump: 1.06, float: 1.08, launch: 1 },
    joints: {
      armBack: { x: 179, y: 281 }, armFront: { x: 221, y: 281 }, legBack: { x: 187, y: 297 }, legFront: { x: 213, y: 297 },
      extra: { x: 180, y: 288 }, body: { x: 200, y: 298 }, head: { x: 202, y: 254 }
    },
    paint: {
      armBack: farArm(abaniArm), armFront: abaniArm, legBack: farLeg(abaniLeg, -26), legFront: abaniLeg,

      extra(b) {                                               // the silky tassel
        limb(b, [180, 288, 156, 292, 150, 318], 7, "#f28482");
        toy(b, "#f28482", () => {
          b.moveTo(140, 322);
          b.lineTo(160, 322);
          b.quadraticCurveTo(168, 344, 172, 364);
          b.quadraticCurveTo(150, 374, 128, 364);
          b.quadraticCurveTo(132, 344, 140, 322);
          b.closePath();
        }, () => {
          bend(b, [147, 330, 142, 366], 4, "#b9555b");
          bend(b, [154, 330, 159, 366], 4, "#b9555b");
        }, 10);
        toy(b, "#ffb3ae", () => oval(b, 150, 318, 11), null, 9);
      },

      body(b) {
        for (let i = 0; i < 5; i++) abaniWedge(b, i);
        limb(b, [200, 214, 54, 214], 9, "#f6bd60");            // the two end sticks
        limb(b, [200, 214, 346, 214], 9, "#f6bd60");
        toy(b, "#e3a144", () => oval(b, 200, 278, 31, 34), () => shade(b, 190, 268, 30, 36));
        toy(b, WHITE, () => oval(b, 206, 286, 6), null, 6);    // the pin of the fan
      },

      head(b) {
        toy(b, "#f6bd60", () => oval(b, 206, 208, 54), () => {
          shade(b, 195, 197, 54, 54);
          bend(b, [164, 204, 166, 180, 186, 165], 7, SHINE);
          cheek(b, 174, 233, 15);
          cheek(b, 247, 231, 13);
        });
        eye(b, 193, 208, 16, 20, 3, -3);
        eye(b, 233, 208, 14, 19, 3, -3);
        bend(b, [177, 181, 188, 177, 199, 171], 7, INK);       // worried brows, but a real smile
        bend(b, [225, 171, 236, 176, 246, 181], 7, INK);
        smile(b, 214, 234, 11, 7);
      }
    }
  };

  // One slice of the fan. Number 0 is on the left, number 4 is on the right.
  function abaniWedge(b, number) {
    const color = number % 2 === 0 ? "#84a59d" : "#f7ede2";
    const start = Math.PI + number * Math.PI / 5, middle = start + Math.PI / 10, end = start + Math.PI / 5;
    const at = (turn, far) => [200 + Math.cos(turn) * far, 214 + Math.sin(turn) * far];
    toy(b, color, () => {
      b.moveTo(200, 214);
      b.lineTo(...at(start, 156));
      b.quadraticCurveTo(...at(middle, 180), ...at(end, 156));
      b.closePath();
    }, () => {
      stroke(b, number % 2 === 0 ? "#f7ede2" : "#f28482", 9, () => b.arc(200, 214, 134, start, end));
      spot(b, ...at(middle, 108), 8, 8, number % 2 === 0 ? "#f6bd60" : "#84a59d");
      b.beginPath();                                           // the folded half is in the shade
      zigzag(b, [200, 214, ...at(middle, 185), ...at(end, 185)]);
      b.closePath();
      b.fillStyle = SHADOW;
      b.fill();
      if (number < 3) bend(b, [...at(start + 0.09, 90), ...at(start + 0.09, 146)], 5, SHINE);
    }, 10);
  }


  // The brushes, for people you make yourself. me.js and wheels.js use them.
  window.HeroKit = {
    founder, bonesOf, setFace: face => { faceNow = face; }, setGray: how => { grayer = how; }, founderArm, founderLeg, founderBody, founderFace, faceShape, ear, INK, LINE, SHADOW, SHINE, WHITE, TAU,
    mix, dark, light, tone,
    oval, roundBox, zigzag, curve,
    fill, stroke, spot, bend, toy, shade, shadeSide, tube, limb,
    hand, peg, shoe, farLeg, farArm, eye, buttonEye, cheek, smile, laugh, bigSmile
  };

  // Everyone on this list shows up in the game.
  return [margarita, vanessa, vero, mascot, enrolla, nanaPesa, cuenco, chiqui, liga, retumbo, abani];
})();
