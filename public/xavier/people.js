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
    if (MORE_POSES[pose]) return who.legs !== "wheels" ? MORE_POSES[pose](t) : MORE_ON_WHEELS[pose] ? MORE_ON_WHEELS[pose](t) : onSeat(MORE_POSES[pose](t));
    const known = POSES[pose] ? pose : "stand";
    if (who.legs !== "wheels") return POSES[known](t);
    return ON_WHEELS[known] ? ON_WHEELS[known](t) : onSeat(POSES[known](t));
  }

  // ---------- poses for rooms ----------
  // They live in their own box. The lists above never get a new line, or everybody in the old levels would change.

  const MORE_POSES = {}, MORE_ON_WHEELS = {};

  // Makes a new pose for everybody. pose is (t) => joints, like the ones above.
  // onWheels is the same move in a chair. Leave it out, and the arms do the move and the legs stay on the foot rest.
  function addPose(name, pose, onWheels) {
    if (POSES[name] || MORE_POSES[name]) return console.warn("There are two poses called", name);
    MORE_POSES[name] = pose;
    if (onWheels) MORE_ON_WHEELS[name] = t => onSeat(onWheels(t));
  }

  function strolling(t, more) {
    const k = wave(t, 6, 1), hop = Math.abs(Math.cos(t * 6)) * 1.6;
    return upright({
      kneeL: [k * 7 - 1, -18 - hop], kneeR: [-k * 7 + 1, -18 - hop], footL: [k * 10 - 2, -Math.max(0, -k) * 4], footR: [-k * 10 + 2, -Math.max(0, k) * 4],
      elbowL: [-k * 5 - 10, -42 - hop], elbowR: [k * 5 + 10, -42 - hop], handL: [-k * 10 - 7, -31 - hop], handR: [k * 10 + 7, -31 - hop], ...more
    }, hop);
  }

  addPose("walk", t => strolling(t));
  addPose("run", t => POSES.jog(t), t => ON_WHEELS.jog(t));
  addPose("wave", t => upright({ handR: [22 + wave(t, 9, 6), -88], elbowR: [21, -66] }, 0, wave(t, 2, 1)));
  addPose("reachUp", t => { const w = wave(t, 1.4, 1.5); return upright({ handL: [-17 + w, -101], handR: [17 + w, -101], elbowL: [-17, -78], elbowR: [17, -78] }, 2.5); });
  addPose("turnOut", t => POSES.warrior(t));
  addPose("foldDown", t => upright({ hip: [-8, -36], chest: [13, -40 + wave(t, 1.2, 0.6)], head: [25, -23 + wave(t, 1.2, 0.6)], kneeL: [-10, -18], kneeR: [-3, -18], footL: [-11, 0], footR: [-2, 0],
                                       elbowL: [15, -20], elbowR: [20, -20], handL: [14, -3], handR: [21, -3] }), t => ON_WHEELS.dog(t));
  addPose("breatheStand", t => upright({ handL: [-1, -48], handR: [3, -49], elbowL: [-16, -44], elbowR: [16, -44] }, 0, wave(t, 1.4, 0.8)));
  addPose("hold", t => upright({ handR: [18, -46 + wave(t, 1.6, 0.6)], elbowR: [19, -37] }, 0, wave(t, 1.6, 1)));
  addPose("holdBoth", t => upright({ handL: [6, -44], handR: [17, -44], elbowL: [-13, -40], elbowR: [19, -38] }, 0, wave(t, 1.6, 0.8)));
  addPose("handOut", t => upright({ handR: [33, -51 + wave(t, 2.2, 1)], elbowR: [21, -44], chest: [2, -54], head: [4, -72] }));
  addPose("holdHand", t => upright({ handR: [24, -33], elbowR: [18, -43] }, 0, wave(t, 1.6, 1)));
  addPose("walkHand", t => strolling(t, { handR: [24, -33], elbowR: [18, -43] }));
  addPose("holdDoor", t => upright({ handR: [32, -62], elbowR: [21, -57], chest: [4, -53], head: [5, -71], footL: [-14, 0], kneeL: [-9, -17] }, 0, 0));
  addPose("liftLight", t => upright({ handR: [18 + wave(t, 1.2, 1), -98], elbowR: [19, -74] }, 0, wave(t, 1.2, 1)));
  addPose("liftWeight", t => { const high = Math.max(0, wave(t, 3, 1)); return upright({ handL: [-22, -58 - high * 36], handR: [22, -58 - high * 36], elbowL: [-25, -46 - high * 24], elbowR: [25, -46 - high * 24] }); });
  addPose("carryMat", t => upright({ handR: [16, -36], elbowR: [22, -45] }, 0, wave(t, 1.6, 1)));
  addPose("lean", t => upright({ hip: [-6, -33], chest: [6, -51], head: [12, -68 + wave(t, 1.3, 0.8)], handL: [20, -41], handR: [27, -41], elbowL: [8, -38], elbowR: [17, -38] }));
  addPose("pushCart", t => strolling(t, { chest: [5, -53], head: [9, -70], handL: [26, -38], handR: [32, -38], elbowL: [10, -40], elbowR: [19, -40] }));
  addPose("swing", t => { const k = wave(t, 3.4, 4); return upright({ hip: [0, -4], chest: [0, -26], head: [wave(t, 1.7, 1.4), -44], kneeL: [14, -4], kneeR: [17, -3], footL: [15 - k, 15], footR: [18 + k, 16],
                                                                 elbowL: [-13, -15], elbowR: [13, -15], handL: [-10, -3], handR: [12, -3] }); });
  addPose("rideBike", t => {
    const turn = t * 6, foot = more => [8 + Math.cos(turn + more) * 6, -14 + Math.sin(turn + more) * 6], one = foot(Math.PI), two = foot(0);
    return upright({ hip: [-8, -39], chest: [2, -58], head: [9, -75], footL: one, footR: two, kneeL: [9 + (one[0] - 8) * 0.4, -31 + (one[1] + 14) * 0.4], kneeR: [11 + (two[0] - 8) * 0.4, -31 + (two[1] + 14) * 0.4],
                     elbowL: [13, -46], elbowR: [17, -46], handL: [23, -46], handR: [27, -46] });
  });
  addPose("hug", t => upright({ handL: [24, -56], handR: [27, -51], elbowL: [10, -52], elbowR: [18, -46], chest: [3, -54], head: [5, -71] }));

  // reach: -1 is the same pose, holding somebody on the other side.
  function otherSide(j) {
    const turned = { ...j }, turnOver = ([x, y]) => [-x, y];
    for (const joint of ["elbow", "hand"]) [turned[joint + "L"], turned[joint + "R"]] = [turnOver(j[joint + "R"]), turnOver(j[joint + "L"])];
    return turned;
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
  let howManyColors = 0;
  function colorsOf(who, awake, air, howMuchAir) {
    const step = Math.round(awake * 6), key = step + air + howMuchAir;
    if (who.colors[key]) return who.colors[key];
    const paint = color => {
      const gray = grayOf(color);
      const now = step === 6 ? color : mix(gray, color, step / 6);
      return air ? mix(now, air, howMuchAir) : now;
    };
    const skin = paint(who.skin);
    who.colors[key] = {
      id: ++howManyColors,                                                 // so a stamp knows whose colors it has
      skin, skinDark: mix(skin, "#2b1230", 0.16), hair: paint(clearHair(who)), shaved: paint(shavedHair(who)), top: paint(who.top), topDark: paint(mix(who.top, "#2b1230", 0.22)),
      bottom: paint(who.bottom), bottomDark: paint(mix(who.bottom, "#2b1230", 0.25)), shoes: who.shoes ? paint(who.shoes) : skin,
      frame: paint(who.frame), tire: paint("#3f3850"), steel: paint("#a9aec0"),
      ink: paint("#2b1b33"), white: paint("#fff6e6"), flower: paint("#f59a1b"), flowerDark: paint("#d8641a"), gold: paint("#ffd23f"), box: paint("#c98a4b")
    };
    return who.colors[key];
  }

  const grayOf = color => mix(mix(color, GRAY, 0.86), "#5d5a70", 0.12);

  // Are the hair and the skin nearly the same brown? Then nobody sees where the face ends. So the hair gets darker, until you do.
  // Red, green and blue go from 0 to 255. TOO_CLOSE is how far apart they are at least. Silver hair is never too close.
  const TOO_CLOSE = 34, DARK_HAIR = "#1f1720";
  const brightness = color => { const [red, green, blue] = kit.toRGB(color); return red * 0.3 + green * 0.59 + blue * 0.11; };
  function clearHair({ skin, hair }) {
    const face = kit.toRGB(skin), apart = Math.max(...kit.toRGB(hair).map((part, i) => Math.abs(part - face[i])));
    const now = brightness(hair), goal = brightness(skin) * 0.55, darkest = brightness(DARK_HAIR);
    if (apart > TOO_CLOSE || now <= Math.max(goal, darkest)) return hair;
    return mix(hair, DARK_HAIR, Math.min(1, (now - goal) / (now - darkest)));
  }

  // "bald" is hair cut very, very short. The skin looks through it. SHAVED is how much hair you see: 0 is none, 1 is all of it.
  const SHAVED = 0.55;
  function shavedHair({ skin, hair }) {
    const easyToSee = Math.abs(brightness(hair) - brightness(skin)) > 60;
    return mix(skin, easyToSee ? hair : DARK_HAIR, SHAVED);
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
  // And for rooms (drawPerson in neighbors.js asks for these):
  //   ink: a dark line around everything, like the heroes have.    gray: 0 to 1, only the colors go gray. The pose stays
  //   socks: a color.    reach: -1 holds somebody on the left.    thing: (brush) => paints what the right hand holds.    both: true (the left hand holds one, too)
  //   over: (brush) => paints a costume on the body.    hat: (brush) => paints on the head, 0, 0 is the middle of the head.    face: "closed" for eyes shut.    hand: [x, y] where the holding hand goes
  function draw(ctx, who, pose, x, y, t = 0, more = {}) {
    const awake = more.awake ?? 1, size = (more.size || 1) * who.size;
    people++;
    let joints = poseOf(who, pose, t);
    if (more.from && more.blend < 1) joints = between(poseOf(who, more.from, t), joints, more.blend);
    if (awake < 1) joints = between(who.legs === "wheels" ? onSeat(lonely("stand")) : lonely(pose), joints, awake);
    if (more.reach === -1) joints = otherSide(joints);
    if (more.hand) joints = handTo(joints, more.hand);
    if (more.otherHand) joints = handTo(joints, more.otherHand, more.hand && (more.hand[0] < joints.chest[0] ? "R" : "L"));
    const c = colorsOf(who, more.gray === undefined ? awake : 1 - more.gray, more.air || "", more.howMuchAir || 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(more.flip ? -size : size, size);
    ctx.lineJoin = ctx.lineCap = "round";
    inkColor = more.ink ? c.ink : "";
    extra = more;
    body(ctx, who, joints, c, awake <= 0.5);
    inkColor = "";
    extra = NOTHING;
    ctx.restore();
  }

  // ---------- the dark line ----------
  // Everything is painted two times: first a bit fatter and dark, then in color. One group is one shape with one line around it.
  const EDGE = 2.1, NOTHING = {};
  let inkColor = "", edge = 0, extra = NOTHING;

  function group(paint) {
    if (inkColor) { edge = EDGE; paint(); edge = 0; }
    paint();
  }

  // Fills the shape that was just traced. In the dark round it draws the line around it.
  function fillShape(ctx, color) {
    ctx.fillStyle = edge ? inkColor : color;
    ctx.fill();
    if (!edge) return;
    ctx.lineWidth = edge * 2;
    ctx.strokeStyle = inkColor;
    ctx.stroke();
  }

  // ---------- stamps ----------
  // A head is the most work of a whole person, and it looks the same in every picture. So when a room needs it for the
  // second time, it is painted on a small page, and from then on it is a stamp. That is much faster, and nobody can see it.
  const STAMPS = new Map(), MOST_DOTS = 1500000, BIGGEST = 256;    // 1500000 dots are 6 megabytes. Whatever is bigger than 256 is painted by hand
  let allDots = 0, people = 0;                                     // people counts everybody who was drawn. It is the clock for "nobody needed this for a while"

  // name: what it is, and in which colors.   box: left, top, wide and tall, how much paper it needs around x, y.
  // paint: (pen, x, y) => ... It paints the thing by hand.
  function stamp(ctx, name, x, y, box, paint) {
    const m = ctx.getTransform(), size = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), step = Math.ceil(Math.log2(size * 1.25) * 2);
    const sharp = 2 ** (step / 2), key = name + " " + step, [left, top, wide, tall] = box;    // in steps: who comes closer gets a new stamp only now and then
    if (ctx.globalAlpha < 1 || size < 0.1 || Math.max(wide, tall) * sharp > BIGGEST) return paint(ctx, x, y);
    const one = STAMPS.get(key) || { page: null };
    STAMPS.delete(key);                                            // back in line, at the very end. So the first ones are the oldest
    STAMPS.set(key, one);
    const isNew = !one.last;
    one.last = people;
    if (isNew) forgetOldStamps();
    if (!one.page && (isNew || allDots > MOST_DOTS)) return paint(ctx, x, y);                 // new, or no more room: painted by hand
    if (!one.page) Object.assign(one, stampPage(box, sharp, paint));
    ctx.drawImage(one.page, x + one.left, y + one.top, one.page.width / sharp, one.page.height / sharp);
  }

  // Paints it on a big page, and keeps only the piece with paint on it. blankPage and paintedArea live in puppet.js.
  function stampPage([left, top, wide, tall], sharp, paint) {
    const big = blankPage(Math.ceil(wide * sharp), Math.ceil(tall * sharp)), pen = big.brush;
    pen.scale(sharp, sharp);
    pen.translate(-left, -top);
    paint(pen, 0, 0);
    const area = paintedArea(big) || { left: 0, top: 0, wide: 1, tall: 1 }, page = blankPage(area.wide + 2, area.tall + 2);
    page.brush.drawImage(big, 1 - area.left, 1 - area.top);
    big.width = big.height = 0;                                    // a phone gets the memory back right away
    allDots += page.width * page.height;
    return { page, left: left + (area.left - 1) / sharp, top: top + (area.top - 1) / sharp };
  }

  // Nobody needed it while 2000 people were drawn? Then it goes away.
  function forgetOldStamps() {
    for (const [key, { page, last }] of STAMPS) {
      if (people - last < 2000) return;
      STAMPS.delete(key);
      if (!page) continue;
      allDots -= page.width * page.height;
      page.width = page.height = 0;
    }
  }

  // Puts the hand that is nearer to this place right there, and the elbow halfway.
  function handTo(j, [x, y], side = x < j.chest[0] ? "L" : "R") {
    const from = [j.chest[0] + (side === "L" ? -8 : 8), j.chest[1] + 3];
    return { ...j, ["hand" + side]: [x, y], ["elbow" + side]: [(from[0] + x) / 2 + (side === "L" ? -3 : 3), (from[1] + y) / 2 + 4] };
  }

  function limb(ctx, a, b, c, wide, color) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(b[0] * 1.12, b[1], c[0], c[1]);
    ctx.lineWidth = wide + edge * 2;
    ctx.strokeStyle = edge ? inkColor : color;
    ctx.stroke();
  }

  function dot(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r + edge, 0, TAU);
    ctx.fillStyle = edge ? inkColor : color;
    ctx.fill();
  }

  function body(ctx, who, j, c, asleep) {
    const shoulderL = [j.chest[0] - 8, j.chest[1] + 3], shoulderR = [j.chest[0] + 8, j.chest[1] + 3];
    const sleeve = who.cut === "suit" ? c.topDark : c.skin, rolls = who.legs === "wheels";

    const farArm = () => { limb(ctx, shoulderL, j.elbowL, j.handL, 6.5, sleeve); if (inkColor) dot(ctx, j.handL[0], j.handL[1], 3.6, c.skin); };

    atHead(ctx, who, j, () => hairBehind(ctx, who, j, c));
    if (j.floor) group(farArm);
    // Who sits on the floor has crossed legs: the left foot is on the right side. In a room you see them in front of the body.
    const crossed = inkColor && !rolls && j.floor && j.footL[0] > j.footR[0];
    if (rolls) chair(ctx, who, j, c);
    else if (!crossed) legs(ctx, who, j, c);

    group(() => {
      // The body is one fat line from the hips to the chest.
      ctx.beginPath();
      ctx.moveTo(j.hip[0], j.hip[1] - 4);
      ctx.lineTo(j.chest[0], j.chest[1] + 6);
      ctx.lineWidth = 21 + edge * 2;
      ctx.strokeStyle = edge ? inkColor : c.top;
      ctx.stroke();
      if (who.cut === "suit" && !j.floor) shirt(ctx, j, c);
      if (who.cut === "gown" && !j.floor && !rolls) gown(ctx, j, c);
    });

    if (crossed) legs(ctx, who, j, c, true);

    if (extra.over) {                                      // a costume, or a coat (COSTUMES in neighbors.js). It leans with the body
      ctx.save();
      ctx.translate(j.hip[0], j.hip[1]);
      ctx.rotate(Math.atan2(j.chest[0] - j.hip[0], j.hip[1] - j.chest[1]));
      extra.over(ctx);
      ctx.restore();
    }
    group(() => limb(ctx, [j.chest[0], j.chest[1]], [(j.chest[0] + j.head[0]) / 2, (j.chest[1] + j.head[1]) / 2], j.head, 7, c.skinDark));
    if (inkColor) limb(ctx, j.chest, j.chest, [j.chest[0], j.chest[1] + 1], 15, c.top);                    // no line across the collar
    if (extra.both && extra.thing) inHand(ctx, j.handL);
    if (!j.floor) group(farArm);
    atHead(ctx, who, j, () => head(ctx, who, j, c, asleep));
    if (rolls) wheel(ctx, -3, j, c);
    if (extra.thing) inHand(ctx, j.handR);
    group(() => {
      limb(ctx, shoulderR, j.elbowR, j.handR, 6.5, sleeve);
      if (!inkColor) dot(ctx, j.handL[0], j.handL[1], 3.6, c.skin);
      dot(ctx, j.handR[0], j.handR[1], 3.6, c.skin);
    });
    if (j.holds && !extra.thing) holding(ctx, j, c);
  }

  // Children have big heads. who.head is how big: 1.3 is a small child. The chin stays where it is.
  function atHead(ctx, who, j, paint) {
    if (!who.head) return paint();
    const [x, y] = j.head;
    ctx.save();
    ctx.translate(x, y - (who.head - 1) * 9);
    ctx.scale(who.head, who.head);
    ctx.translate(-x, -y);
    paint();
    ctx.restore();
  }

  function inHand(ctx, [x, y]) {
    ctx.save();
    ctx.translate(x, y);
    extra.thing(ctx);
    ctx.restore();
  }

  function legs(ctx, who, j, c, crossed) {
    const bare = who.cut === "shorts" || who.cut === "skirt";
    const shoe = foot => {
      if (extra.socks) limb(ctx, foot, foot, [foot[0], foot[1] - 5], 7.5, extra.socks);
      ctx.beginPath();
      ctx.ellipse(foot[0] + 2, foot[1] - 2.4, 5.4, 2.8, 0, 0, TAU);
      fillShape(ctx, extra.socks && !who.shoes ? extra.socks : c.shoes);
    };
    if (bare && crossed) group(() => limb(ctx, [j.hip[0] - 7, j.hip[1] - 4], [j.hip[0], j.hip[1] - 4], [j.hip[0] + 7, j.hip[1] - 4], 11, c.bottom));      // the bare legs lie in front of the shorts
    if (inkColor) {                                          // with a dark line every leg is a shape of its own
      const ends = foot => [foot[0], foot[1] - 4.5];
      group(() => { limb(ctx, [j.hip[0] - 4, j.hip[1]], j.kneeL, ends(j.footL), 8.5, bare ? c.skinDark : c.bottomDark); shoe(j.footL); });
      group(() => { if (who.legs === "blade") return blade(ctx, j, c, bare); limb(ctx, [j.hip[0] + 4, j.hip[1]], j.kneeR, ends(j.footR), 8.5, bare ? c.skin : c.bottom); shoe(j.footR); });
    } else {
      limb(ctx, [j.hip[0] - 4, j.hip[1]], j.kneeL, j.footL, 8.5, bare ? c.skinDark : c.bottomDark);
      if (who.legs === "blade") blade(ctx, j, c, bare);
      else limb(ctx, [j.hip[0] + 4, j.hip[1]], j.kneeR, j.footR, 8.5, bare ? c.skin : c.bottom);
      for (const foot of who.legs === "blade" ? [j.footL] : [j.footL, j.footR]) shoe(foot);
    }
    if (bare && !crossed) group(() => shortsOrSkirt(ctx, who, j, c));
  }

  function shortsOrSkirt(ctx, who, j, c) {
    const low = who.cut === "skirt" ? 17 : 11, wide = who.cut === "skirt" ? 15 : 11.5;
    if (j.floor) return limb(ctx, j.hip, j.hip, [j.hip[0], j.hip[1] - 1], 19, c.bottom);
    ctx.beginPath();
    ctx.moveTo(j.hip[0] - 9, j.hip[1] - 5);
    ctx.lineTo(j.hip[0] + 9, j.hip[1] - 5);
    ctx.lineTo(j.hip[0] + wide, j.hip[1] + low);
    ctx.lineTo(j.hip[0] - wide, j.hip[1] + low);
    ctx.closePath();
    fillShape(ctx, c.bottom);
  }

  // One leg ends at the knee, and a springy blade does the rest.
  function blade(ctx, j, c, bare) {
    const [kx, ky] = j.kneeR, [fx, fy] = j.footR;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.quadraticCurveTo(kx - 9, (ky + fy) / 2 + 3, fx - 1, fy - 2);
    ctx.lineTo(fx + 7, fy - 2);
    ctx.lineWidth = 4 + edge * 2;
    ctx.strokeStyle = edge ? inkColor : c.steel;
    ctx.stroke();
    limb(ctx, [j.hip[0] + 4, j.hip[1]], [j.kneeR[0] / 1.12, (j.hip[1] + ky) / 2], j.kneeR, 8.5, bare ? c.skin : c.bottom);
  }

  // A chair: the far wheel, the low back, two legs on the foot rest. The near wheel comes later, on top.
  function chair(ctx, who, j, c) {
    const up = j.up[1], bare = who.cut === "shorts" || who.cut === "skirt", hip = [j.hip[0] + 2, -22 - up];
    wheel(ctx, -9, j, c);
    group(() => {
      limb(ctx, [-13, -20 - up], [-12, -30 - up], [-15, -42 - up], 5, c.frame);
      limb(ctx, [0, -14 - up], [13, -15 - up], [20, -3 - up], 3, c.frame);
    });
    group(() => {
      limb(ctx, hip, [17, -27 - up], [15, -7 - up], 8.5, bare ? c.skinDark : c.bottomDark);
      limb(ctx, hip, [21, -27 - up], [18, -6 - up], 8.5, bare ? c.skin : c.bottom);
      if (bare) limb(ctx, hip, hip, [who.cut === "skirt" ? 14 : 9, -23 - up], 10, c.bottom);
      ctx.beginPath();
      ctx.ellipse(20, -5.5 - up, 5.4, 2.8, 0, 0, TAU);
      fillShape(ctx, extra.socks || c.shoes);
    });
    group(() => dot(ctx, 12, -4 - up, 4, c.tire));
  }

  function wheel(ctx, x, j, c) {
    const y = -14.5 - j.up[1], roll = j.roll || 0;
    if (!inkColor) return paintWheel(ctx, x, y, roll, c);
    ctx.save();                                            // in a room it is a stamp, and it turns
    ctx.translate(x, y);
    ctx.rotate(roll);
    stamp(ctx, "wheel " + c.id, 0, 0, [-18, -18, 36, 36], (pen, x, y) => paintWheel(pen, x, y, 0, c));
    ctx.restore();
  }

  function paintWheel(ctx, x, y, roll, c) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const turn = roll + i * TAU / 6, dx = Math.cos(turn) * 10, dy = Math.sin(turn) * 10;
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = c.white;
    ctx.stroke();
    group(() => ring(ctx, x, y, 12.5, 4, c.tire));
    ring(ctx, x, y, 9.4, 2.2, c.frame);
    dot(ctx, x, y, 3, c.frame);
  }

  function ring(ctx, x, y, r, wide, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.lineWidth = wide + edge * 2;
    ctx.strokeStyle = edge ? inkColor : color;
    ctx.stroke();
  }

  function gown(ctx, j, c) {
    ctx.beginPath();
    ctx.moveTo(j.hip[0] - 9, j.hip[1] - 8);
    ctx.lineTo(j.hip[0] + 9, j.hip[1] - 8);
    ctx.quadraticCurveTo(j.hip[0] + 13, -10, 17, -1);
    ctx.lineTo(-17, -1);
    ctx.quadraticCurveTo(j.hip[0] - 13, -10, j.hip[0] - 9, j.hip[1] - 8);
    fillShape(ctx, c.top);
    if (edge) return;
    limb(ctx, [j.hip[0] + 5, j.hip[1]], [j.hip[0] + 8, -14], [10, -3], 2.4, c.topDark);
  }

  function shirt(ctx, j, c) {
    if (edge) return;
    ctx.beginPath();
    ctx.moveTo(j.chest[0] - 4.5, j.chest[1] - 3);
    ctx.lineTo(j.chest[0] + 4.5, j.chest[1] - 3);
    ctx.lineTo(j.chest[0], j.chest[1] + 13);
    ctx.fillStyle = c.white;
    ctx.fill();
  }

  // Hair that hangs down behind the shoulders. In a room it is a stamp.
  const BEHIND = ["long", "curls", "puffs", "tail", "braids"];
  function hairBehind(ctx, who, j, c) {
    if (!BEHIND.includes(who.hairdo)) return;
    const [x, y] = j.head, bent = inkColor && ["tail", "braids"].includes(who.hairdo) ? Math.round(x / 3) * 3 : 0;          // these hang a little differently when you lean
    const paint = (pen, dx, dy) => group(() => backHair(pen, who, dx + bent, dy, c));
    if (inkColor) stamp(ctx, "hair " + c.id + who.hairdo + bent, x - bent, y, [bent - 30, -24, 56, 56], paint);
    else paint(ctx, x, y);
  }

  function backHair(ctx, who, x, y, c) {
    ctx.strokeStyle = ctx.fillStyle = c.hair;
    if (who.hairdo === "long") {
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 3);
      ctx.lineTo(x - 2, y + 15);
      ctx.lineWidth = 25 + edge * 2;
      if (edge) ctx.strokeStyle = inkColor;
      ctx.stroke();
    }
    if (who.hairdo === "curls") for (const [dx, dy] of [[-12, -2], [-10, 8], [11, 6], [12, -4], [-7, -11], [6, -12]]) dot(ctx, x + dx, y + dy, 7.5, c.hair);
    if (who.hairdo === "puffs") for (const side of [-1, 1]) dot(ctx, x + side * 11 - 1, y - 12, 7.5, c.hair);
    if (who.hairdo === "tail") limb(ctx, [x - 8, y - 8], [x - 22, y - 4], [x - 17, y + 15], 8, c.hair);
    if (who.hairdo === "braids") for (const side of [-1, 1]) limb(ctx, [x + side * 10, y], [x + side * 14, y + 10], [x + side * 11, y + 22], 5.5, c.hair);
  }

  function head(ctx, who, j, c, asleep) {
    const [x, y] = j.head, r = 13, paint = (pen, x, y) => {
      group(() => headAndHair(pen, who, x, y, r, c));
      if (who.glasses && inkColor) glassLight(pen, x, y);
      face(pen, x, y, c, asleep);
      if (who.glasses) glasses(pen, x, y);
    };
    if (inkColor) stamp(ctx, ["head", c.id, who.hairdo, who.glasses, who.crown, who.beard, asleep, extra.face === "closed", extra.face === "serious", extra.gray > 0.5].join(), x, y, [-22, -28, 48, 48], paint);
    else paint(ctx, x, y);
    if (extra.hat) {                                     // paint function of a hat (HATS in neighbors.js)
      ctx.save();
      ctx.translate(x, y);
      extra.hat(ctx);
      ctx.restore();
    }
  }

  function headAndHair(ctx, who, x, y, r, c) {
    dot(ctx, x, y, r, c.skin);

    // The top of the hair: a cap that leaves the face free. People look a little to the right.
    ctx.fillStyle = c.hair;
    if (who.hairdo !== "bald") {
      ctx.beginPath();
      ctx.arc(x, y - 0.5, r + 1.4, Math.PI * 0.86, Math.PI * 1.97);
      ctx.quadraticCurveTo(x + 5, y - 8, x - 4, y - 6);
      ctx.quadraticCurveTo(x - 10, y - 4, x - 13.2, y + 5);
      fillShape(ctx, c.hair);
    }
    if (who.hairdo === "bald" && !edge) shaved(ctx, x, y, r, c);
    if (who.hairdo === "bun") dot(ctx, x - 3, y - 17, 6.5, c.hair);
    if (who.hairdo === "cap") cap(ctx, x, y, c);
    if (who.crown) crown(ctx, x, y, c);
    if (who.beard) beard(ctx, x, y, c);
  }

  // Very short hair stays inside the round head. And without long hair you see an ear.
  function shaved(ctx, x, y, r, c) {
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 0.95, Math.PI * 1.9);
    ctx.quadraticCurveTo(x + 5, y - 8.5, x - 3, y - 6.5);
    ctx.quadraticCurveTo(x - 7, y - 5, x - 8, y + 1);
    ctx.fillStyle = c.shaved;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 6.4, y + 2.4, 2.8, Math.PI * 0.45, Math.PI * 1.75);
    ctx.fillStyle = c.skin;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = c.ink;
    ctx.stroke();
  }

  function beard(ctx, x, y, c) {
    ctx.beginPath();
    ctx.arc(x, y, 13.4, 0.32, Math.PI * 0.82);
    ctx.quadraticCurveTo(x - 6, y + 4, x - 1, y + 4);
    ctx.quadraticCurveTo(x + 4, y + 2, x + 9, y + 4);
    ctx.closePath();
    if (edge) return;
    ctx.fillStyle = c.hair;
    ctx.fill();
    ctx.beginPath();                                   // the mouth stays free, so you can see him smile
    ctx.ellipse(x + 4.2, y + 7, 5, 2.9, 0, 0, TAU);
    ctx.fillStyle = c.skin;
    ctx.fill();
  }

  function glasses(ctx, x, y) {
    ctx.beginPath();
    ctx.arc(x + 0.3, y + 1.5, 3.7, 0, TAU);
    ctx.moveTo(x + 12, y + 1.5);
    ctx.arc(x + 8.2, y + 1.5, 3.7, 0, TAU);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // In a room there is a little light in the glasses. So you see the eyes, whatever color the face has.
  function glassLight(ctx, x, y) {
    ctx.fillStyle = "rgba(255, 246, 230, 0.34)";
    for (const eye of [0.3, 8.2]) { ctx.beginPath(); ctx.arc(x + eye, y + 1.5, 3.4, 0, TAU); ctx.fill(); }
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
    if (extra.face === "closed") {                      // a soft, happy line for each eye
      for (const eye of [0.5, 8]) { ctx.moveTo(x + eye + 2.2, y + 1); ctx.arc(x + eye, y + 1, 2.2, 0, Math.PI); }
      ctx.stroke();
    } else for (const eye of [0.5, 8]) dot(ctx, x + eye, y + 1.5, 1.7, c.ink);
    ctx.beginPath();
    if (extra.gray > 0.5 || extra.face === "serious") { ctx.moveTo(x + 2, y + 7.2); ctx.lineTo(x + 6.4, y + 7.2); }              // not sad, only somewhere else
    else ctx.arc(x + 4.2, y + 4.4, 3.4, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  function cap(ctx, x, y, c) {
    ctx.beginPath();
    ctx.arc(x, y - 3, 13.8, Math.PI, TAU);
    ctx.lineTo(x + 21, y - 2);
    ctx.lineTo(x - 13.8, y - 2);
    fillShape(ctx, c.top);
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

  // Is there a pose with this name? The old ones are in People.poses, and the ones for rooms are extra.
  const hasPose = name => Boolean(POSES[name] || MORE_POSES[name]);
  const handOf = (who, pose, reach) => { const j = poseOf(who, pose, 0); return reach === -1 ? [-j.handR[0], j.handR[1]] : j.handR; };

  return { make, draw, paintRow, mat, stamp, addPose, hasPose, handOf, jointsOf: (pose, t) => poseOf(NOTHING, pose, t), gray: grayOf, poses: Object.keys(POSES) };
})();
