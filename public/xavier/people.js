// ============================================================
//  PEOPLE: the crowd. Everybody who ever rolled out a mat.
//
//  Nobody in here is a real person. The computer mixes each one
//  from the lists below: a skin color, a hairdo, some clothes.
//  At first they are gray and still. Run past, and they join in!
//
//  Try this: add a color to a list, or make up a new pose.
// ============================================================

window.People = (function () {
  const kit = Art.kit;
  const { TAU, hash, pick, mix } = kit;

  const SKINS = ["#f0c39c", "#e0a878", "#cf935f", "#b97a4a", "#9a5f38", "#7a4729", "#5e3520"];
  const HAIRS = ["#2a1a1c", "#3a221c", "#1f1720", "#5a3320", "#7c4a26", "#a86a34", "#b9b4b8"];
  const HAIRDOS = ["long", "long", "tail", "bun", "curls", "short", "short", "braids", "bald", "cap"];

  const FRAMES = ["#17b890", "#e4572e", "#f2b134", "#4c86c6", "#d9567a"];      // bright chairs

  // What people wear. tops and bottoms are colors, cut is the shape.
  const CLOTHES = {
    yoga:  { tops: ["#e4572e", "#17b890", "#4c86c6", "#2f2a3a", "#f2b134", "#d9567a", "#f4efe6", "#7a5bb0"],
             bottoms: ["#2f2a3a", "#3d3350", "#24464f", "#6b2f4e", "#4a4a5a"], cuts: ["pants", "pants", "shorts"] },
    street: { tops: ["#e9a23b", "#c8443c", "#4c86c6", "#f4efe6", "#3f8f5f", "#8a4f7d", "#2f2a3a"],
             bottoms: ["#3a5580", "#2f2a3a", "#7a5a3c", "#8c3b4a"], cuts: ["pants", "pants", "skirt", "shorts"] },
    fancy: { tops: ["#b3213a", "#14614a", "#22222e", "#22222e", "#5b2a6e", "#c79a3a", "#1f3a68", "#e7dfd2"],
             bottoms: ["#22222e"], cuts: ["gown", "gown", "suit", "suit"] },
    flowers: { tops: ["#b3213a", "#f4efe6", "#22222e", "#5b2a6e", "#e07b1f", "#f4efe6"],
             bottoms: ["#22222e", "#6b2f4e", "#b3213a"], cuts: ["gown", "skirt", "pants"] }
  };

  // Most people walk on two feet. In every 24 there is one who rolls, and one who runs on a blade.
  function legsOf(number) { return { 18: "wheels", 16: "blade" }[number % 24] || "shoes"; }

  // The same number always makes the same person. legs can ask for "wheels", "blade" or "shoes".
  function make(number, style = "yoga", legs = legsOf(number)) {
    const closet = CLOTHES[style] || CLOTHES.yoga;
    const top = pick(closet.tops, number, 3), cut = pick(closet.cuts, number, 5);
    return {
      number, style, cut, top, legs, frame: pick(FRAMES, number, 11),
      skin: pick(SKINS, number, 1), hair: pick(HAIRS, number, 2), hairdo: pick(HAIRDOS, number, 7),
      bottom: cut === "gown" || cut === "suit" ? top : pick(closet.bottoms, number, 4),
      shoes: style === "yoga" ? null : pick(["#2f2a3a", "#f4efe6", "#7a5a3c"], number, 6),
      crown: style === "flowers" && hash(number, 8) > 0.35,
      glasses: hash(number, 9) > 0.82,
      size: 0.9 + hash(number, 10) * 0.18,
      colors: {}
    };
  }


  // ==========================================================
  //  POSES
  //  A pose says where every joint is. 0, 0 is the floor, right
  //  between the feet, and up is minus. t is the time.
  // ==========================================================

  const wave = (t, speed, size) => Math.sin(t * speed) * size;

  // Most poses are "standing up, but with different arms".
  function upright(more, hop = 0, sway = 0) {
    return Object.assign({
      hip: [sway * 0.5, -33 - hop], chest: [sway, -54 - hop], head: [sway * 1.2, -72 - hop],
      kneeL: [-6, -17 - hop], kneeR: [6, -17 - hop], footL: [-7, -hop], footR: [7, -hop],
      elbowL: [-14 + sway, -43 - hop], elbowR: [14 + sway, -43 - hop], handL: [-13 + sway, -31 - hop], handR: [13 + sway, -31 - hop]
    }, more);
  }
  function sitting(more, breath = 0) {
    return Object.assign({
      hip: [0, -8], chest: [0, -29 - breath], head: [0, -47 - breath],
      kneeL: [-20, -7], kneeR: [20, -7], footL: [9, -3], footR: [-9, -3],
      elbowL: [-14, -18], elbowR: [14, -18], handL: [-17, -9], handR: [17, -9], floor: true
    }, more);
  }

  const POSES = {
    stand: t => upright({}, 0, wave(t, 1.6, 1)),
    talk: t => upright({ handR: [19, -48 + wave(t, 5, 5)], elbowR: [17, -40] }, 0, wave(t, 2, 1.4)),
    clap: t => {
      const apart = 2 + Math.abs(Math.sin(t * 9)) * 7, hop = Math.abs(wave(t, 4.5, 2));
      return upright({ handL: [-apart, -52 - hop], handR: [apart, -52 - hop], elbowL: [-15, -46 - hop], elbowR: [15, -46 - hop] }, hop);
    },
    cheer: t => {
      const hop = Math.abs(Math.sin(t * 6)) * 8;
      return upright({ handL: [-19 + wave(t, 9, 3), -92 - hop], handR: [19 + wave(t, 9, 3), -92 - hop], elbowL: [-19, -70 - hop], elbowR: [19, -70 - hop] }, hop);
    },
    dance: t => {
      const beat = wave(t, 5, 1), hop = Math.abs(beat) * 4;
      return upright({
        hip: [beat * 5, -33 - hop], chest: [-beat * 2, -54 - hop], head: [beat * 3, -72 - hop], kneeL: [-7 + beat * 4, -17], kneeR: [7 + beat * 4, -17],
        footL: [-8, beat > 0.4 ? -5 : 0], footR: [8, beat < -0.4 ? -5 : 0],
        elbowL: [-19, -56], elbowR: [19, -56], handL: [-22, -66 - beat * 16], handR: [22, -66 + beat * 16]
      });
    },
    jog: t => {
      const k = wave(t, 9, 1), hop = Math.abs(k) * 4;
      return upright({
        kneeL: [k * 11, -19 - hop], kneeR: [-k * 11, -19 - hop], footL: [k * 14 - 5, -4 - Math.max(0, -k) * 11], footR: [-k * 14 - 5, -4 - Math.max(0, k) * 11],
        elbowL: [-k * 9 - 6, -42 - hop], elbowR: [k * 9 - 6, -42 - hop], handL: [-k * 15 + 3, -42 - hop], handR: [k * 15 + 3, -42 - hop], chest: [3, -53 - hop], head: [5, -71 - hop]
      });
    },
    film: t => upright({ handR: [13, -66 + wave(t, 1.4, 1)], elbowR: [16, -50], holds: "phone" }, 0, wave(t, 1.2, 1)),
    carry: t => upright({ handL: [-13, -40], handR: [13, -40], elbowL: [-17, -44], elbowR: [17, -44], holds: "box" }, Math.abs(wave(t, 4, 1.5))),
    tree: t => upright({
      kneeR: [15, -28], footR: [4, -19], footL: [0, 0], kneeL: [0, -17], hip: [wave(t, 1.1, 1), -33],
      elbowL: [-12, -76], elbowR: [12, -76], handL: [-1, -97], handR: [1, -97]
    }, 0, wave(t, 1.1, 1.6)),
    warrior: t => upright({
      hip: [2, -27], chest: [2, -48], head: [4, -66], kneeL: [-14, -15], kneeR: [20, -20], footL: [-27, 0], footR: [21, 0],
      elbowL: [-16, -48], elbowR: [20, -48], handL: [-33, -48 + wave(t, 1.3, 1)], handR: [37, -48 + wave(t, 1.3, 1)]
    }),
    dog: t => ({
      hip: [-3, -42 + wave(t, 1.2, 1)], chest: [15, -22], head: [20, -10], kneeL: [-13, -21], kneeR: [-10, -21], footL: [-24, 0], footR: [-20, 0],
      elbowL: [24, -11], elbowR: [26, -11], handL: [32, 0], handR: [35, 0], floor: true
    }),
    pushup: t => {
      const low = Math.max(0, wave(t, 4, 7));
      return {
        hip: [-2, -17 + low * 0.7], chest: [17, -24 + low], head: [31, -29 + low], kneeL: [-20, -9 + low * 0.3], kneeR: [-18, -9 + low * 0.3], footL: [-37, -2], footR: [-35, -2],
        elbowL: [16, -12 + low * 0.5], elbowR: [20, -12 + low * 0.5], handL: [20, 0], handR: [23, 0], floor: true
      };
    },
    sit: t => sitting({}, wave(t, 1.4, 0.8)),
    breathe: t => sitting({ elbowL: [-13, -23], elbowR: [13, -23], handL: [-1, -29], handR: [1, -29] }, wave(t, 1.4, 1.2)),
    reach: t => sitting({ elbowL: [-17, -48], elbowR: [17, -48], handL: [-12 + wave(t, 1.4, 5), -72], handR: [12 + wave(t, 1.4, 5), -72] }, 1),
    sway: t => sitting({ chest: [wave(t, 2.4, 3), -29], head: [wave(t, 2.4, 6), -47], handL: [-3, -26], handR: [5, -31], elbowL: [-14, -22], elbowR: [14, -22] }),
    paddle: t => sitting({ handR: [15, -68 + wave(t, 5, 3)], elbowR: [17, -44], holds: "paddle" }),
    rest: () => ({
      hip: [-6, -7], chest: [16, -8], head: [34, -8], kneeL: [-24, -7], kneeR: [-24, -5], footL: [-42, -5], footR: [-41, -3],
      elbowL: [12, -3], elbowR: [14, -3], handL: [0, -2], handR: [2, -2], floor: true
    })
  };

  // ---------- the same poses, on wheels ----------
  // The arms and the chest do the pose. The legs stay on the foot rest.

  const TOP_JOINTS = ["hip", "chest", "head", "elbowL", "elbowR", "handL", "handR"], SEAT = [-2, -24];

  // Moves somebody from the floor, or from their feet, into the chair. When they hop, the chair hops.
  function onSeat(j) {
    const up = j.floor ? 0 : Math.max(0, Math.min(-j.footL[1], -j.footR[1]));
    const now = Object.assign({}, j, { floor: false, up: [0, up] }), dx = SEAT[0] - j.hip[0], dy = SEAT[1] - up - j.hip[1];
    for (const joint of TOP_JOINTS) now[joint] = [j[joint][0] + dx, j[joint][1] + dy];
    return now;
  }

  // These moves are different in a chair: push and roll, bend over your knees, lift yourself up on strong arms.
  const ON_WHEELS = {
    jog: t => {
      const push = wave(t, 7, 1);
      return onSeat(upright({ chest: [6 + push, -53], head: [11 + push, -70], elbowL: [-10 + push * 5, -44], elbowR: [2 + push * 7, -42], handL: [-9 + push * 9, -35], handR: [4 + push * 11, -36], roll: t * 7 }));
    },
    dog: t => onSeat(upright({ chest: [13, -45], head: [24, -50 + wave(t, 1.2, 1)], elbowL: [15, -34], elbowR: [18, -34], handL: [19, -21], handR: [22, -21] })),
    pushup: t => {
      const lift = Math.max(0, wave(t, 4, 7)), j = onSeat(upright({ elbowL: [-15, -46], elbowR: [15, -46], handL: [-9, -37], handR: [9, -37] }));
      for (const joint of ["hip", "chest", "head"]) j[joint][1] -= lift;
      return j;
    },
    rest: () => onSeat(upright({ chest: [8, -51], head: [16, -63], handL: [6, -34], handR: [12, -34] }))
  };

  function poseOf(who, pose, t) {
    const known = POSES[pose] ? pose : "stand";
    if (who.legs !== "wheels") return POSES[known](t);
    return ON_WHEELS[known] ? ON_WHEELS[known](t) : onSeat(POSES[known](t));
  }

  // Lonely people. Heads down, and nothing moves.
  function lonely(pose) {
    const j = POSES[pose] ? POSES[pose](0) : POSES.stand(0);
    if (j.floor && pose !== "rest") return sitting({ chest: [3, -27], head: [9, -43], handL: [-6, -8], handR: [10, -8], elbowL: [-12, -17], elbowR: [14, -17] });
    if (pose === "rest") return j;
    return upright({ chest: [2, -52], head: [7, -68], handL: [-10, -30], handR: [12, -30], elbowL: [-13, -41], elbowR: [14, -41] });
  }


  // ==========================================================
  //  DRAWING ONE PERSON
  // ==========================================================

  const GRAY = "#8d8a9c";

  // Every color this person needs. awake goes from 0 (gray) to 1 (bright).
  // air is a little of the background color, so people stay behind the game.
  function colorsOf(who, awake, air, howMuchAir) {
    const step = Math.round(awake * 6), key = step + air + howMuchAir;
    if (who.colors[key]) return who.colors[key];
    const paint = color => {
      const gray = mix(mix(color, GRAY, 0.86), "#5d5a70", 0.12);
      const now = step === 6 ? color : mix(gray, color, step / 6);
      return air ? mix(now, air, howMuchAir) : now;
    };
    const skin = paint(who.skin);
    who.colors[key] = {
      skin, skinDark: mix(skin, "#2b1230", 0.16), hair: paint(who.hair), top: paint(who.top), topDark: paint(mix(who.top, "#2b1230", 0.22)),
      bottom: paint(who.bottom), bottomDark: paint(mix(who.bottom, "#2b1230", 0.25)), shoes: who.shoes ? paint(who.shoes) : skin,
      frame: paint(who.frame), tire: paint("#3f3850"), steel: paint("#a9aec0"),
      ink: paint("#2b1b33"), white: paint("#fff6e6"), flower: paint("#f59a1b"), flowerDark: paint("#d8641a"), gold: paint("#ffd23f"), box: paint("#c98a4b")
    };
    return who.colors[key];
  }

  // Halfway between two poses. That is how people get up, sit down and change moves smoothly.
  function between(from, to, part) {
    if (part >= 1 || from === to) return to;
    const now = Object.assign({}, to);
    for (const joint in to) {
      const a = from[joint], b = to[joint];
      if (Array.isArray(a) && Array.isArray(b)) now[joint] = [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
    }
    return now;
  }

  // x, y is the floor between the feet. more can have:
  //   size, flip, awake (0 to 1), air and howMuchAir (a tint), from and blend (coming out of an older pose)
  function draw(ctx, who, pose, x, y, t = 0, more = {}) {
    const awake = more.awake ?? 1, size = (more.size || 1) * who.size;
    let joints = poseOf(who, pose, t);
    if (more.from && more.blend < 1) joints = between(poseOf(who, more.from, t), joints, more.blend);
    if (awake < 1) joints = between(who.legs === "wheels" ? onSeat(lonely("stand")) : lonely(pose), joints, awake);
    const c = colorsOf(who, awake, more.air || "", more.howMuchAir || 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(more.flip ? -size : size, size);
    ctx.lineJoin = ctx.lineCap = "round";
    body(ctx, who, joints, c, awake <= 0.5);
    ctx.restore();
  }

  function limb(ctx, a, b, c, wide, color) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(b[0] * 1.12, b[1], c[0], c[1]);
    ctx.lineWidth = wide;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function dot(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function body(ctx, who, j, c, asleep) {
    const shoulderL = [j.chest[0] - 8, j.chest[1] + 3], shoulderR = [j.chest[0] + 8, j.chest[1] + 3];
    const sleeve = who.cut === "suit" ? c.topDark : c.skin, rolls = who.legs === "wheels";

    backHair(ctx, who, j, c);
    if (j.floor) limb(ctx, shoulderL, j.elbowL, j.handL, 6.5, sleeve);
    if (rolls) chair(ctx, who, j, c);
    else legs(ctx, who, j, c);

    // The body is one fat line from the hips to the chest.
    ctx.beginPath();
    ctx.moveTo(j.hip[0], j.hip[1] - 4);
    ctx.lineTo(j.chest[0], j.chest[1] + 6);
    ctx.lineWidth = 21;
    ctx.strokeStyle = c.top;
    ctx.stroke();
    if (who.cut === "suit" && !j.floor) shirt(ctx, j, c);
    if (who.cut === "gown" && !j.floor && !rolls) gown(ctx, j, c);

    limb(ctx, [j.chest[0], j.chest[1]], [(j.chest[0] + j.head[0]) / 2, (j.chest[1] + j.head[1]) / 2], j.head, 7, c.skinDark);
    if (!j.floor) limb(ctx, shoulderL, j.elbowL, j.handL, 6.5, sleeve);
    head(ctx, who, j, c, asleep);
    if (rolls) wheel(ctx, -3, j, c);
    limb(ctx, shoulderR, j.elbowR, j.handR, 6.5, sleeve);
    dot(ctx, j.handL[0], j.handL[1], 3.6, c.skin);
    dot(ctx, j.handR[0], j.handR[1], 3.6, c.skin);
    if (j.holds) holding(ctx, j, c);
  }

  function legs(ctx, who, j, c) {
    const bare = who.cut === "shorts" || who.cut === "skirt";
    limb(ctx, [j.hip[0] - 4, j.hip[1]], j.kneeL, j.footL, 8.5, bare ? c.skinDark : c.bottomDark);
    if (who.legs === "blade") blade(ctx, j, c, bare);
    else limb(ctx, [j.hip[0] + 4, j.hip[1]], j.kneeR, j.footR, 8.5, bare ? c.skin : c.bottom);
    for (const foot of who.legs === "blade" ? [j.footL] : [j.footL, j.footR]) {
      ctx.beginPath();
      ctx.ellipse(foot[0] + 2, foot[1] - 2.4, 5.4, 2.8, 0, 0, TAU);
      ctx.fillStyle = c.shoes;
      ctx.fill();
    }
    if (!bare) return;
    const low = who.cut === "skirt" ? 17 : 11, wide = who.cut === "skirt" ? 15 : 11.5;
    if (j.floor) return limb(ctx, j.hip, j.hip, [j.hip[0], j.hip[1] - 1], 19, c.bottom);
    ctx.beginPath();
    ctx.moveTo(j.hip[0] - 9, j.hip[1] - 5);
    ctx.lineTo(j.hip[0] + 9, j.hip[1] - 5);
    ctx.lineTo(j.hip[0] + wide, j.hip[1] + low);
    ctx.lineTo(j.hip[0] - wide, j.hip[1] + low);
    ctx.closePath();
    ctx.fillStyle = c.bottom;
    ctx.fill();
  }

  // One leg ends at the knee, and a springy blade does the rest.
  function blade(ctx, j, c, bare) {
    const [kx, ky] = j.kneeR, [fx, fy] = j.footR;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.quadraticCurveTo(kx - 9, (ky + fy) / 2 + 3, fx - 1, fy - 2);
    ctx.lineTo(fx + 7, fy - 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = c.steel;
    ctx.stroke();
    limb(ctx, [j.hip[0] + 4, j.hip[1]], [j.kneeR[0] / 1.12, (j.hip[1] + ky) / 2], j.kneeR, 8.5, bare ? c.skin : c.bottom);
  }

  // A chair: the far wheel, the low back, two legs on the foot rest. The near wheel comes later, on top.
  function chair(ctx, who, j, c) {
    const up = j.up[1], bare = who.cut === "shorts" || who.cut === "skirt", hip = [j.hip[0] + 2, -22 - up];
    wheel(ctx, -9, j, c);
    limb(ctx, [-13, -20 - up], [-12, -30 - up], [-15, -42 - up], 5, c.frame);
    limb(ctx, [0, -14 - up], [13, -15 - up], [20, -3 - up], 3, c.frame);
    limb(ctx, hip, [17, -27 - up], [15, -7 - up], 8.5, bare ? c.skinDark : c.bottomDark);
    limb(ctx, hip, [21, -27 - up], [18, -6 - up], 8.5, bare ? c.skin : c.bottom);
    if (bare) limb(ctx, hip, hip, [who.cut === "skirt" ? 14 : 9, -23 - up], 10, c.bottom);
    ctx.beginPath();
    ctx.ellipse(20, -5.5 - up, 5.4, 2.8, 0, 0, TAU);
    ctx.fillStyle = c.shoes;
    ctx.fill();
    dot(ctx, 12, -4 - up, 4, c.tire);
  }

  function wheel(ctx, x, j, c) {
    const y = -14.5 - j.up[1], roll = j.roll || 0;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const turn = roll + i * TAU / 6, dx = Math.cos(turn) * 10, dy = Math.sin(turn) * 10;
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = c.white;
    ctx.stroke();
    ring(ctx, x, y, 12.5, 4, c.tire);
    ring(ctx, x, y, 9.4, 2.2, c.frame);
    dot(ctx, x, y, 3, c.frame);
  }

  function ring(ctx, x, y, r, wide, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.lineWidth = wide;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function gown(ctx, j, c) {
    ctx.beginPath();
    ctx.moveTo(j.hip[0] - 9, j.hip[1] - 8);
    ctx.lineTo(j.hip[0] + 9, j.hip[1] - 8);
    ctx.quadraticCurveTo(j.hip[0] + 13, -10, 17, -1);
    ctx.lineTo(-17, -1);
    ctx.quadraticCurveTo(j.hip[0] - 13, -10, j.hip[0] - 9, j.hip[1] - 8);
    ctx.fillStyle = c.top;
    ctx.fill();
    limb(ctx, [j.hip[0] + 5, j.hip[1]], [j.hip[0] + 8, -14], [10, -3], 2.4, c.topDark);
  }

  function shirt(ctx, j, c) {
    ctx.beginPath();
    ctx.moveTo(j.chest[0] - 4.5, j.chest[1] - 3);
    ctx.lineTo(j.chest[0] + 4.5, j.chest[1] - 3);
    ctx.lineTo(j.chest[0], j.chest[1] + 13);
    ctx.fillStyle = c.white;
    ctx.fill();
  }

  // Hair that hangs down behind the shoulders.
  function backHair(ctx, who, j, c) {
    const [x, y] = j.head;
    ctx.strokeStyle = ctx.fillStyle = c.hair;
    if (who.hairdo === "long") {
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 3);
      ctx.lineTo(x - 2, y + 15);
      ctx.lineWidth = 25;
      ctx.stroke();
    }
    if (who.hairdo === "curls") for (const [dx, dy] of [[-12, -2], [-10, 8], [11, 6], [12, -4], [-7, -11], [6, -12]]) dot(ctx, x + dx, y + dy, 7.5, c.hair);
    if (who.hairdo === "tail") limb(ctx, [x - 8, y - 8], [x - 22, y - 4], [x - 17, y + 15], 8, c.hair);
    if (who.hairdo === "braids") for (const side of [-1, 1]) limb(ctx, [x + side * 10, y], [x + side * 14, y + 10], [x + side * 11, y + 22], 5.5, c.hair);
  }

  function head(ctx, who, j, c, asleep) {
    const [x, y] = j.head, r = 13;
    dot(ctx, x, y, r, c.skin);

    // The top of the hair: a cap that leaves the face free. People look a little to the right.
    ctx.fillStyle = c.hair;
    if (who.hairdo !== "bald") {
      ctx.beginPath();
      ctx.arc(x, y - 0.5, r + 1.4, Math.PI * 0.86, Math.PI * 1.97);
      ctx.quadraticCurveTo(x + 5, y - 8, x - 4, y - 6);
      ctx.quadraticCurveTo(x - 10, y - 4, x - 13.2, y + 5);
      ctx.fill();
    }
    if (who.hairdo === "bun") dot(ctx, x - 3, y - 17, 6.5, c.hair);
    if (who.hairdo === "cap") cap(ctx, x, y, c);
    if (who.crown) crown(ctx, x, y, c);

    face(ctx, x, y, c, asleep);
    if (who.glasses) {
      ctx.beginPath();
      ctx.arc(x + 0.3, y + 1.5, 3.7, 0, TAU);
      ctx.moveTo(x + 12, y + 1.5);
      ctx.arc(x + 8.2, y + 1.5, 3.7, 0, TAU);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function face(ctx, x, y, c, asleep) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = c.ink;
    ctx.beginPath();
    if (asleep) {                                      // eyes down, no smile
      for (const eye of [0.5, 8]) { ctx.moveTo(x + eye - 2, y + 2.2); ctx.lineTo(x + eye + 2, y + 2.2); }
      ctx.moveTo(x + 2.5, y + 7.4);
      ctx.lineTo(x + 6, y + 7.4);
      return ctx.stroke();
    }
    for (const eye of [0.5, 8]) dot(ctx, x + eye, y + 1.5, 1.7, c.ink);
    ctx.beginPath();
    ctx.arc(x + 4.2, y + 4.4, 3.4, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  function cap(ctx, x, y, c) {
    ctx.beginPath();
    ctx.arc(x, y - 3, 13.8, Math.PI, TAU);
    ctx.lineTo(x + 21, y - 2);
    ctx.lineTo(x - 13.8, y - 2);
    ctx.fillStyle = c.top;
    ctx.fill();
  }

  // Marigolds in the hair.
  function crown(ctx, x, y, c) {
    for (let i = 0; i < 6; i++) {
      const turn = Math.PI * (1.08 + i * 0.168);
      dot(ctx, x + Math.cos(turn) * 13, y - 2 + Math.sin(turn) * 13, 4.8, i % 2 ? c.flower : c.flowerDark);
    }
  }

  function holding(ctx, j, c) {
    if (j.holds === "phone") {
      ctx.fillStyle = c.ink;
      ctx.fillRect(j.handR[0] - 3.5, j.handR[1] - 11, 7, 12);
    }
    if (j.holds === "box") {
      ctx.fillStyle = c.box;
      ctx.fillRect(-15, j.handL[1] - 14, 30, 24);
      ctx.fillStyle = c.white;
      ctx.fillRect(-3, j.handL[1] - 14, 6, 24);
    }
    if (j.holds === "paddle") {
      limb(ctx, j.handR, j.handR, [j.handR[0], j.handR[1] - 10], 3, c.box);
      ctx.fillStyle = c.white;
      ctx.fillRect(j.handR[0] - 8, j.handR[1] - 27, 16, 18);
    }
  }


  // ==========================================================
  //  A PAINTED CROWD, for backgrounds
  // ==========================================================

  // Paints a row of people who never move, for a makeStrip picture. They cost nothing while you play.
  // more: { from, to, y, every, size, poses, style, air, howMuchAir, seed, mats }
  function paintRow(pen, more) {
    const every = more.every || 46;
    let i = 0;
    for (let x = more.from; x < more.to; x += every * (0.8 + hash(i, more.seed || 1) * 0.4), i++) {
      const who = make((more.seed || 1) * 97 + i, more.style), pose = pick(more.poses || ["stand"], i, (more.seed || 1) + 20);
      const y = more.y + hash(i, 33) * 4;
      if (more.mats) mat(pen, x, y, (more.size || 1), pick(["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#d9567a"], i, 35), more.air, more.howMuchAir);
      draw(pen, who, pose, x, y, hash(i, 34) * 9, { size: more.size, air: more.air, howMuchAir: more.howMuchAir, flip: hash(i, 36) > 0.5 });
    }
  }

  function mat(pen, x, y, size, color, air, howMuchAir) {
    pen.fillStyle = air ? mix(color, air, howMuchAir) : color;
    pen.beginPath();
    pen.moveTo(x - 34 * size, y - 3 * size);
    pen.lineTo(x + 30 * size, y - 3 * size);
    pen.lineTo(x + 38 * size, y + 4 * size);
    pen.lineTo(x - 42 * size, y + 4 * size);
    pen.fill();
  }

  return { make, draw, paintRow, mat, poses: Object.keys(POSES) };
})();
