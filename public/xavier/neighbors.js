// ============================================================
//  NEIGHBORS: the people you meet again and again.
//  Doña Meche, Don Beto and Xavier have names. The classmates
//  have habits. And drawPerson draws anybody, anywhere:
//
//      drawPerson(brush, "meche", "wave", x, y, t, { size: 1.6 })
//
//  x, y is the floor between the feet. Size 1 is a grown-up of
//  about 100 steps. In a running level write size 0.72: then
//  they are as big as the hero.
//
//  Try this: change a color of Doña Meche's apron, or the
//  number of dots on it. She looks the same in every chapter.
// ============================================================

// Chapters use these names, too, so please keep them: HERO_SIZE, CROWD_SIZE, PAGE_TO_CROWD, HATS, COSTUMES, HOLDS.list, drawWhole and People.addPose.
const HERO_SIZE = 1.4;                                     // so a hero of size 1 is as tall as a grown-up
const CROWD_SIZE = 1.15;                                   // the same for the people of people.js
const PAGE_TO_CROWD = 0.24;                                // things are painted for the hero page. In the hand of a crowd person they are this big

// name: over what they say.   mat: the color of their mat. Doña Meche's green is hers alone: her front door has it, too (matColor("meche")).   cartoon: who paints them (below, in Cartoons).
// The rest is the same person as somebody small in a crowd, for People.draw and for rows far away.
const NEIGHBORS = {
  meche:  { name: "Doña Meche", mat: "#5fae3f", cartoon: "meche", number: 901, style: "street", skin: "#b97a4a", hair: "#cfcad6", hairdo: "bun", cut: "skirt", top: "#e0457b", bottom: "#4a3b7c",
            shoes: "#c8443c", legs: "shoes", frame: "#7bd44a", size: 0.9, colors: {} },
  beto:   { name: "Don Beto", mat: "#f2b134", cartoon: "beto", number: 902, style: "street", skin: "#8f5836", hair: "#b9b4b8", hairdo: "cap", cut: "pants", top: "#c8443c", bottom: "#3a5f9a",
            shoes: "#7a5a3c", legs: "shoes", frame: "#c8443c", size: 1.02, colors: {} },
  xavier: { name: "Xavier", mat: "#4c86c6", cartoon: "xavier", number: 903, style: "street", skin: "#cf935f", hair: "#2a1a1c", hairdo: "short", cut: "pants", top: "#f2803d", bottom: "#3a5580",
            shoes: "#17b890", legs: "shoes", frame: "#4c86c6", size: 0.62, colors: {} }
};

// The same face forever. Somebody of the crowd, but every choice is written down.
// head: how big the head is. Children have big heads.
const folk = (number, more) => ({ number, style: "street", cut: "pants", legs: "shoes", frame: "#17b890", bottom: "#2f2a3a", shoes: "#f4efe6", crown: false, glasses: false, size: 1, colors: {}, ...more });

// People without a name who come back.
const FOLKS = {
  girl:    folk(921, { size: 0.6, head: 1.3, skin: "#9a5f38", hair: "#1f1720", hairdo: "puffs", top: "#ffd23f", bottom: "#d9567a", cut: "skirt", shoes: "#c8443c" }),
  dino:    folk(922, { size: 0.55, head: 1.34, skin: "#e0a878", hair: "#3a221c", hairdo: "short", hat: "dino", top: "#4c86c6", bottom: "#3d3350", shoes: "#ff6b57" }),
  fourth:  folk(923, { size: 0.66, head: 1.26, skin: "#cf935f", hair: "#2a1a1c", hairdo: "braids", top: "#7a5bb0", bottom: "#3a5580", shoes: "#ffd23f", glasses: true }),
  dad:     folk(924, { size: 1.06, skin: "#b97a4a", hair: "#2a1a1c", hairdo: "short", top: "#3f8f5f", bottom: "#3a5580", shoes: "#7a5a3c", beard: true }),
  tia:     folk(925, { size: 0.96, skin: "#e0a878", hair: "#3a221c", hairdo: "long", top: "#8c3b4a", bottom: "#2f2a3a", cut: "skirt", shoes: "#2f2a3a" }),
  cyclist: folk(926, { size: 1, skin: "#f0c39c", hair: "#a86a34", hairdo: "short", hat: "helmet", top: "#17b890", bottom: "#2f2a3a", cut: "shorts", shoes: "#f4efe6", glasses: true }),
  // three more children, and they love to dress up
  princess: folk(927, { size: 0.48, head: 1.42, skin: "#b97a4a", hair: "#1f1720", hairdo: "curls", hat: "crown", over: "coat", top: "#c49be6", bottom: "#c49be6", cut: "gown", shoes: "#d9567a" }),
  ghost:   folk(928, { size: 0.5, head: 1.36, skin: "#cf935f", hair: "#2a1a1c", hairdo: "short", hat: "sheet", top: "#fffdf4", bottom: "#3a5580", shoes: "#e4572e" }),
  taco:    folk(929, { size: 0.58, head: 1.3, skin: "#7a4729", hair: "#1f1720", hairdo: "braids", over: "taco", top: "#c8443c", bottom: "#2f2a3a", shoes: "#ffd23f" })
};

// Your five classmates have no names. They have a look and a habit.
const CLASSMATES = [
  folk(911, { habit: "yawns", style: "yoga", skin: "#cf935f", hair: "#3a221c", hairdo: "bun", top: "#7a5bb0", bottom: "#2f2a3a", shoes: null, size: 0.96, mat: "#7a5bb0" }),
  folk(912, { habit: "orangeMat", style: "yoga", skin: "#7a4729", hair: "#1f1720", hairdo: "curls", top: "#17b890", bottom: "#24464f", shoes: null, size: 1.02, mat: "#f2803d" }),
  folk(913, { habit: "dog", style: "yoga", skin: "#e0a878", hair: "#7c4a26", hairdo: "short", top: "#4c86c6", bottom: "#4a4a5a", cut: "shorts", shoes: null, size: 1.05, glasses: true, mat: "#4c86c6" }),
  folk(914, { habit: "rolls", style: "yoga", skin: "#b97a4a", hair: "#2a1a1c", hairdo: "braids", top: "#e4572e", bottom: "#3d3350", shoes: "#f4efe6", legs: "wheels", frame: "#ffd23f", size: 0.98, mat: "#d9567a" }),
  folk(915, { habit: "hums", style: "yoga", skin: "#f0c39c", hair: "#b9b4b8", hairdo: "long", top: "#f2b134", bottom: "#6b2f4e", shoes: null, size: 0.94, mat: "#8a4f7d" })
];

// When you finished a level, somebody from there comes to your class: [their number in people.js, their clothes]. The same number is always the same person.
const FROM_LEVELS = {
  villita: [103, "street"], parks: [209, "yoga"], studio: [104, "yoga"], graduation: [404, "street"], sweatfest: [511, "yoga"],
  gala: [636, "yoga"], popups: [712, "yoga"], ddlm: [819, "yoga"], muralpark: [917, "street"]
};

// Your class: the friends you met, and then the classmates. It is never empty.
const MyClass = {
  // You woke somebody up (crowd.js). The first new face from each of the nine levels comes to your class from now on.
  // In a gown or with flowers in their hair? They change for class.
  meet(look, world) {
    if (!FROM_LEVELS[world.id] || world.practice || boxes.class.friends.some(friend => friend.from === world.id)) return;
    if (this.list().some(friend => friend.number === look.number && friend.from !== world.id)) return;      // you know this one already
    this.add(People.make(look.number, look.style === "street" ? "street" : "yoga", look.legs), world.id);
  },
  add(look, from) {
    if (!look || typeof look !== "object" || boxes.class.friends.length >= 24) return;
    const { colors, ...plain } = look;                     // colors is only a memory of People.draw
    if (boxes.class.friends.some(friend => friend.number === plain.number && friend.style === plain.style)) return;     // nobody comes twice
    boxes.class.friends.push({ ...plain, from });
    keepBox("class");
  },
  // A saved friend may be broken. Then the missing pieces come from a new person with the same number.
  whole(friend) { return friend && typeof friend === "object" ? { ...People.make(Number(friend.number) || 0, friend.style), ...friend, colors: {} } : null; },
  // Levels you finished before there was a class count, too. We look at your best times every time, so nothing has to be copied.
  fromBefore(friends) {
    const best = loadBest(), isNew = id => !friends.some(friend => friend.from === id || friend.number === FROM_LEVELS[id][0]);
    return Object.keys(FROM_LEVELS).filter(id => best[id] && isNew(id)).map(id => ({ ...People.make(...FROM_LEVELS[id]), from: id }));
  },
  list(most = 24) {
    const friends = boxes.class.friends.map(this.whole).filter(Boolean), all = [...friends, ...this.fromBefore(friends), ...CLASSMATES.map(this.whole)];
    const here = all.slice(0, most), rolls = look => look.legs === "wheels";
    if (most > 3 && !here.some(rolls)) here[most - 1] = all.find(rolls);       // somebody always comes on wheels, so nobody is the only one who does
    return here;
  }
};


// ============================================================
//  THE CARTOONS
//  Doña Meche, Don Beto, Xavier, and Margarita as a child.
//  They are paper puppets, like the founders: the same face and
//  hands (heroes.js), with hair and clothes of their own.
// ============================================================

const Cartoons = (() => {
  const kit = HeroKit, { INK, WHITE, SHINE, TAU, oval, zigzag, curve, fill, stroke, spot, bend, toy, shade, shadeSide, limb, roundBox, dark, light } = kit;
  const ARM = [240, 206, 270, 236, 262, 284], nothing = () => {};

  // The body: a neck, a soft shape, and what is on top of it. wide 1 is a founder. belly makes the middle rounder.
  function torso(b, { skin, top, wide = 1, belly = 0, low = 306, details = nothing }) {
    const x = place => 202 + (place - 202) * wide;
    toy(b, skin, () => roundBox(b, 184, 160, 34, 44, 12), () => shadeSide(b, 204), 10);
    toy(b, top, () => {
      b.moveTo(x(158), 206);
      b.quadraticCurveTo(x(162), 188, 184, 186);
      b.quadraticCurveTo(202, 200, 220, 186);
      b.quadraticCurveTo(x(242), 188, x(246), 206);
      b.quadraticCurveTo(x(240) + belly * 1.6, 256, x(246) + belly * 0.6, low);
      b.quadraticCurveTo(202, low + 16, x(158) - belly * 0.5, low);
      b.quadraticCurveTo(x(166) - belly, 254, x(158), 206);
      b.closePath();
    }, () => {
      shadeSide(b, x(226) + belly);
      details(x);
      bend(b, [x(170), 210, x(166), 228, x(168), 246], 6, SHINE);
    });
  }

  // A braid that lies over the head like a crown. dots: where it goes.
  function braid(b, dots, wide, pieces, color, glow) {
    for (let i = 0; i < pieces; i++) {
      const part = i / (pieces - 1), a = (1 - part) * (1 - part), m = 2 * part * (1 - part), z = part * part;
      const x = a * dots[0] + m * dots[2] + z * dots[4], y = a * dots[1] + m * dots[3] + z * dots[5];
      const turn = Math.atan2(2 * (1 - part) * (dots[3] - dots[1]) + 2 * part * (dots[5] - dots[3]), 2 * (1 - part) * (dots[2] - dots[0]) + 2 * part * (dots[4] - dots[2]));
      b.save();
      b.translate(x, y);
      b.rotate(turn + (i % 2 ? 0.6 : -0.6));
      toy(b, color, () => oval(b, 0, 0, wide * 0.7, wide * 0.46), () => bend(b, [-wide * 0.4, -2, 0, -wide * 0.26, wide * 0.4, -2], 4.5, glow), 7.5);
      b.restore();
    }
  }

  // A round flower with five petals.
  function flower(b, x, y, r, color, middle = "#ffd23f") {
    for (let i = 0; i < 5; i++) {
      const turn = i / 5 * TAU - 1.3;
      toy(b, color, () => oval(b, x + Math.cos(turn) * r * 0.72, y + Math.sin(turn) * r * 0.72, r * 0.52), null, 6);
    }
    toy(b, middle, () => oval(b, x, y, r * 0.42), null, 5);
  }

  // ---------- Doña Meche: the boss of her cart ----------

  const PINK = "#e0457b", LIME = "#7bd44a", PLUM = "#4f3f86", SILVER = "#cfcad6", SILVER_GLOW = "#f7f4fa", TEAL = "#17a59b", MARIGOLD = "#f59a1b";

  function mecheBody(b) {
    torso(b, { skin: "#b97a4a", top: PINK, wide: 1.22, belly: 13, low: 300, details: () => {
      bend(b, [172, 188, 202, 214, 232, 188], 13, WHITE);                              // a white collar with small flowers sewn on
      for (const [x, y, color] of [[180, 196, TEAL], [193, 204, MARIGOLD], [210, 204, TEAL], [224, 196, MARIGOLD]]) spot(b, x, y, 3.6, 3.6, color);
    } });
    toy(b, PLUM, () => {                                                               // a long skirt with a bright hem
      b.moveTo(140, 284);
      b.quadraticCurveTo(202, 296, 270, 284);
      b.quadraticCurveTo(286, 314, 292, 340);
      b.quadraticCurveTo(206, 359, 118, 340);
      b.quadraticCurveTo(126, 312, 140, 284);
      b.closePath();
    }, () => {
      shadeSide(b, 268);
      bend(b, [116, 332, 206, 351, 296, 332], 9, MARIGOLD);
      bend(b, [150, 300, 143, 316, 140, 328], 5, light(PLUM, 0.35));
    });
    // Her apron: a brighter green than her mat, with a pocket for the wooden spoon.
    toy(b, LIME, () => {
      b.moveTo(182, 226);
      b.quadraticCurveTo(214, 236, 246, 226);
      b.quadraticCurveTo(250, 256, 262, 276);
      b.quadraticCurveTo(280, 302, 275, 325);
      b.quadraticCurveTo(222, 341, 168, 327);
      b.quadraticCurveTo(158, 304, 172, 276);
      b.quadraticCurveTo(180, 254, 182, 226);
      b.closePath();
    }, () => {
      shadeSide(b, 258);
      for (const [x, y] of [[196, 246], [226, 250], [184, 298], [184, 318], [263, 298], [262, 319]]) { spot(b, x, y, 4.4, 4.4, WHITE); }
      bend(b, [160, 279, 214, 290, 284, 277], 9, dark(LIME, 0.35));
    }, 10);
    bend(b, [184, 228, 178, 208, 186, 192], 11, INK);                                  // the two straps
    bend(b, [184, 228, 178, 208, 186, 192], 5, LIME);
    bend(b, [244, 228, 240, 208, 224, 192], 11, INK);
    bend(b, [244, 228, 240, 208, 224, 192], 5, LIME);
    limb(b, [238, 312, 246, 284, 250, 270], 6, "#c98a4b");                             // the spoon looks out of the pocket
    toy(b, "#c98a4b", () => b.ellipse(251, 264, 9, 12, 0.2, 0, TAU), null, 7);
    toy(b, light(LIME, 0.3), () => roundBox(b, 204, 293, 48, 28, 8), () => bend(b, [204, 301, 252, 301], 4, dark(LIME, 0.3)), 8);
  }

  function mecheHairInFront(b) {
    toy(b, SILVER, () => {                                                             // parted in the middle, soft waves to both sides
      b.moveTo(150, 124);
      b.bezierCurveTo(138, 52, 178, 34, 212, 38);
      b.bezierCurveTo(254, 36, 276, 66, 269, 116);
      b.bezierCurveTo(262, 92, 246, 80, 222, 66);
      b.bezierCurveTo(198, 82, 174, 92, 167, 126);
      b.closePath();
    }, () => {
      bend(b, [160, 104, 170, 74, 208, 58], 8, SILVER_GLOW);
      bend(b, [234, 60, 256, 72, 264, 94], 7, SILVER_GLOW);
      bend(b, [168, 112, 180, 88, 214, 68], 4.5, "#9c94a8");
      bend(b, [230, 68, 250, 82, 262, 102], 4.5, "#9c94a8");
    });
    braid(b, [148, 74, 206, 2, 266, 68], 25, 10, SILVER, SILVER_GLOW);
    flower(b, 160, 66, 21, PINK);
    flower(b, 184, 48, 14, WHITE, MARIGOLD);
    for (const [x1, y1, x2, y2] of [[180, 124, 172, 128], [180, 118, 171, 117]]) bend(b, [x1, y1, x2, y2], 4, dark("#b97a4a", 0.35));          // happy lines: she laughs a lot
    bend(b, [164, 140, 164, 150], 5, INK);
    toy(b, "#ffd23f", () => oval(b, 164, 158, 9), () => spot(b, 162, 155, 3, 3, WHITE), 6);                                                 // round gold earrings
  }

  const mecheArm = { skin: "#b97a4a", top: PINK, sleeve: "tee", thick: 25, hand: 18 };
  const mecheLeg = { skin: "#b97a4a", cloth: "#f4efe6", shoes: "#c8443c", thick: 26 };
  const meche = () => ({
    id: "meche", name: "Doña Meche", size: 70, headSize: 1.2, wide: 1.26, skin: "#b97a4a", brow: "#8d8698", smile: 25, blush: "rgba(230, 80, 90, 0.55)", lashes: true,
    arm: b => kit.bonesOf(mecheArm, mecheLeg).paintArm(b, ARM), leg: b => { limb(b, [220, 320, 222, 340, 220, 356], 24, "#f4efe6"); kit.shoe(b, 220, "#c8443c", WHITE); }, body: mecheBody,
    bones: kit.bonesOf(mecheArm, mecheLeg, { skirt: true }), hairPin: { x: 204, y: 178 }, swingingHair: nothing,
    hairBehind(b) { toy(b, SILVER, () => oval(b, 202, 98, 60, 58), () => shade(b, 190, 88, 60, 58)); }, hairInFront: mecheHairInFront,
    // The bow of her apron. It hops when she does.
    behind: { x: 138, y: 284, paint(b) {
      for (const dots of [[138, 284, 104, 300, 98, 342], [138, 284, 122, 308, 124, 338]]) limb(b, dots, 11, LIME);
      toy(b, LIME, () => { b.moveTo(140, 284); b.bezierCurveTo(116, 250, 84, 262, 92, 286); b.bezierCurveTo(90, 308, 122, 308, 140, 284); b.closePath(); }, () => shade(b, 108, 278, 24, 20), 9);
    } }
  });

  // ---------- Don Beto: fixes bikes, and thinks his tune is the best one ----------

  const DENIM = "#3f68a8", RED = "#d1473d", STEEL = "#c9ccd8", SALT = "#e6e2ec";

  function betoBody(b) {
    torso(b, { skin: "#8f5836", top: "#f4e3bf", wide: 1.12, belly: 5, details: x => {
      fill(b, DENIM, () => b.rect(110, 266, 190, 60));                                 // overalls
      fill(b, DENIM, () => zigzag(b, [x(172), 232, x(236), 232, x(242), 272, x(166), 272]));
      bend(b, [x(174), 234, x(170), 208, x(176), 188], 12, DENIM);
      bend(b, [x(232), 234, x(234), 208, x(226), 188], 12, DENIM);
      bend(b, [x(172), 233, x(236), 233], 4, light(DENIM, 0.4));
      bend(b, [120, 268, 202, 276, 290, 268], 5, light(DENIM, 0.4));
      spot(b, x(174), 236, 5, 5, "#ffd23f");
      spot(b, x(232), 236, 5, 5, "#ffd23f");
    } });
    limb(b, [214, 262, 218, 246, 224, 232], 7, STEEL);                                 // a wrench in his pocket
    toy(b, STEEL, () => { b.arc(226, 226, 11, 0.6, 5.2); b.lineTo(226, 226); b.closePath(); }, null, 7);
    toy(b, light(DENIM, 0.16), () => roundBox(b, 190, 248, 42, 32, 7), () => bend(b, [190, 256, 232, 256], 4, dark(DENIM, 0.3)), 8);
    toy(b, RED, () => {                                                                // a red cloth around his neck
      b.moveTo(172, 184);
      b.quadraticCurveTo(204, 202, 234, 184);
      b.quadraticCurveTo(238, 198, 226, 204);
      b.lineTo(208, 226);
      b.lineTo(192, 206);
      b.quadraticCurveTo(172, 200, 172, 184);
      b.closePath();
    }, () => { for (const [x, y] of [[186, 196], [204, 206], [222, 196], [206, 217]]) spot(b, x, y, 2.8, 2.8, WHITE); }, 9);
  }

  function betoFace(b) {                                                               // a mustache like a big broom. When he smiles, it smiles
    kit.smile(b, 218, 158, 15, 5);
    toy(b, SALT, () => {
      b.moveTo(219, 138);
      b.bezierCurveTo(200, 126, 184, 138, 168, 152);
      b.bezierCurveTo(182, 168, 206, 164, 219, 152);
      b.bezierCurveTo(232, 164, 254, 166, 266, 150);
      b.bezierCurveTo(252, 138, 238, 126, 219, 138);
      b.closePath();
    }, () => {
      bend(b, [182, 152, 198, 144, 212, 144], 5, WHITE);
      bend(b, [228, 146, 240, 146, 254, 152], 5, "#b9b2c4");
      bend(b, [190, 160, 206, 156, 216, 148], 4, "#b9b2c4");
    }, 8);
  }

  function betoCap(b) {                                                                // a cycling cap with the brim up
    toy(b, "#b9b2c4", () => { b.moveTo(152, 132); b.quadraticCurveTo(146, 104, 158, 90); b.lineTo(176, 92); b.quadraticCurveTo(168, 110, 169, 130); b.closePath(); }, null, 9);
    toy(b, RED, () => {
      b.moveTo(146, 98);
      b.bezierCurveTo(138, 28, 262, 18, 272, 88);
      b.quadraticCurveTo(210, 64, 146, 98);
      b.closePath();
    }, () => {
      shade(b, 192, 62, 66, 48);
      bend(b, [198, 28, 206, 48, 210, 80], 13, WHITE);
      bend(b, [160, 78, 168, 52, 186, 42], 6, SHINE);
    });
    toy(b, "#ffd23f", () => {
      b.moveTo(214, 78);
      b.quadraticCurveTo(250, 40, 292, 54);
      b.quadraticCurveTo(300, 74, 274, 92);
      b.quadraticCurveTo(246, 74, 214, 78);
      b.closePath();
    }, () => bend(b, [234, 70, 256, 56, 282, 60], 5, SHINE), 10);
    bend(b, [184, 97, 197, 87, 211, 96], 10, SALT);                                    // big soft eyebrows
    bend(b, [228, 96, 241, 87, 252, 97], 10, SALT);
  }

  const betoArm = { skin: "#8f5836", top: "#f4e3bf", sleeve: "tee", thick: 23, hand: 18 };
  const betoLeg = { skin: "#8f5836", cloth: DENIM, shoes: "#7a4a2c", thick: 29 };
  const beto = () => ({
    id: "beto", name: "Don Beto", size: 82, headSize: 1.12, wide: 1.14, skin: "#8f5836", brow: "#8f5836", smile: 20, lashes: false, eyeRim: "#a56c48",
    arm: b => kit.bonesOf(betoArm, betoLeg).paintArm(b, ARM), leg: b => kit.bonesOf(betoArm, betoLeg).paintLeg(b, [220, 292, 226, 322, 220, 356]), body: betoBody, mouth: betoFace,
    bones: kit.bonesOf(betoArm, betoLeg), hairPin: { x: 204, y: 178 }, swingingHair: nothing,
    hairBehind(b) { toy(b, "#b9b2c4", () => oval(b, 200, 104, 56, 56), () => shade(b, 190, 94, 58, 58)); }, hairInFront: betoCap,
    behind: { x: 150, y: 292, paint(b) {                                               // a rag for oily hands, in his back pocket
      toy(b, "#f2b134", () => { b.moveTo(142, 286); b.quadraticCurveTo(120, 312, 112, 340); b.quadraticCurveTo(128, 338, 136, 350); b.quadraticCurveTo(152, 332, 164, 292); b.closePath(); },
        () => bend(b, [146, 300, 134, 318, 128, 334], 5, dark("#f2b134")), 9);
    } }
  });

  // ---------- Xavier: a kid from the block, with a backpack bigger than he is ----------

  const JACKET = "#f2803d", JEANS = "#44639c", BAG = "#2f9fc4";

  function xavierBody(b) {
    torso(b, { skin: "#cf935f", top: JACKET, wide: 1, belly: 3, details: () => {
      fill(b, JEANS, () => b.rect(120, 288, 170, 40));
      bend(b, [146, 288, 202, 298, 258, 288], 9, dark(JACKET, 0.3));
      bend(b, [212, 194, 214, 240, 213, 290], 6, "#ffe08a");                           // the zipper
    } });
    toy(b, light(JACKET, 0.25), () => { b.moveTo(172, 198); b.quadraticCurveTo(204, 220, 238, 198); b.quadraticCurveTo(240, 178, 228, 176); b.quadraticCurveTo(204, 192, 178, 176); b.quadraticCurveTo(166, 180, 172, 198); b.closePath(); }, null, 9);
    bend(b, [232, 200, 240, 226, 234, 262], 15, INK);                                  // the strap of the backpack
    bend(b, [232, 200, 240, 226, 234, 262], 6, "#ffd23f");
  }

  function xavierHair(b) {
    toy(b, "#33211f", () => {                                                          // hair that never lies down
      zigzag(b, [154, 130, 146, 96, 134, 84, 152, 74, 150, 48, 174, 56, 182, 24, 202, 46, 226, 18, 232, 46, 262, 34, 256, 62, 284, 70, 266, 84, 268, 112]);
      b.quadraticCurveTo(258, 90, 244, 88);
      b.lineTo(232, 74); b.lineTo(222, 92); b.lineTo(206, 74); b.lineTo(196, 94); b.lineTo(180, 80);
      b.quadraticCurveTo(170, 100, 170, 128);
      b.closePath();
    }, () => {
      bend(b, [160, 92, 166, 72, 184, 58], 8, "#8a5f4c");
      bend(b, [202, 64, 214, 50, 230, 48], 7, "#8a5f4c");
    });
  }

  const xavierArm = { skin: "#cf935f", top: JACKET, trim: "#ffe08a", sleeve: "long", thick: 25 };
  const xavierLeg = { skin: "#cf935f", cloth: JEANS, shoes: "#17b890", thick: 29 };
  const xavier = () => ({
    id: "xavier", name: "Xavier", size: 50, headSize: 1.42, wide: 1, skin: "#cf935f", brow: "#33211f", lashes: false,
    arm: b => kit.bonesOf(xavierArm, xavierLeg).paintArm(b, ARM), leg: b => kit.bonesOf(xavierArm, xavierLeg).paintLeg(b, [220, 292, 226, 322, 220, 356]), body: xavierBody,
    mouth(b) {                                                                         // one tooth is missing
      kit.laugh(b, 218, 140, 22, 25, () => { for (const x of [201, 224]) fill(b, WHITE, () => roundBox(b, x, 136, 12, 14, 3)); });
    },
    bones: kit.bonesOf(xavierArm, xavierLeg), hairPin: { x: 204, y: 178 }, swingingHair: nothing,
    hairBehind(b) { toy(b, "#33211f", () => oval(b, 202, 98, 58, 57), () => shade(b, 190, 88, 60, 58)); }, hairInFront: xavierHair,
    behind: { x: 176, y: 214, stands: true, paint(b) {                                  // when he lies down it stands behind him
      toy(b, BAG, () => roundBox(b, 60, 176, 116, 158, 34), () => {
        shade(b, 104, 236, 66, 90);
        bend(b, [70, 226, 116, 214, 172, 226], 7, dark(BAG, 0.35));
        bend(b, [82, 192, 96, 184, 116, 184], 7, SHINE);
      });
      toy(b, light(BAG, 0.25), () => roundBox(b, 66, 256, 74, 58, 16), () => bend(b, [66, 272, 140, 272], 5, dark(BAG, 0.3)), 9);
      toy(b, "#ffd23f", () => star(b, 104, 294, 15), null, 6);
      limb(b, [106, 178, 112, 158, 128, 178], 8, BAG);
    } }
  });

  function star(b, x, y, r) {
    for (let i = 0; i < 10; i++) {
      const turn = i / 10 * TAU - TAU / 4, far = i % 2 ? r * 0.46 : r, at = [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
      if (i) b.lineTo(...at); else b.moveTo(...at);
    }
    b.closePath();
  }

  // ---------- Margarita as a child: her own face, her own ponytail, her own red ribbon ----------

  const ROSE = "#f28ab2", HONEY = "#8f5a33", HONEY_GLOW = "#cf9458", RIBBON = "#e23b3b";
  const grown = () => HEROES.find(one => one.id === "margarita").plan;                 // the list of colors and hair brushes of the founder

  // A princess dress that is much too long. It lies on the floor behind her.
  function princessDress(b, back) {
    toy(b, "#f0b78f", () => roundBox(b, 186, 160, 32, 40, 12), () => shadeSide(b, 204), 10);
    toy(b, ROSE, () => {                                                               // the big skirt, and the piece that drags along
      b.moveTo(166, 246);
      b.quadraticCurveTo(204, 256, 242, 246);
      b.quadraticCurveTo(268, 300, 292, 374);
      b.quadraticCurveTo(294, 386, 276, 386);
      if (back) b.lineTo(130, 386); else { b.lineTo(66, 387); b.quadraticCurveTo(28, 386, 44, 374); b.quadraticCurveTo(108, 366, 132, 330); }
      if (back) b.quadraticCurveTo(110, 386, 114, 372);
      b.quadraticCurveTo(136, 300, 166, 246);
      b.closePath();
    }, () => {
      shadeSide(b, 262);
      for (const dots of [[186, 262, 170, 316, 158, 380], [210, 262, 212, 320, 212, 384], [230, 262, 246, 316, 260, 380]]) bend(b, dots, 6, dark(ROSE, 0.22));
      bend(b, back ? [118, 372, 204, 382, 290, 372] : [40, 380, 160, 376, 292, 372], 9, "#ffe3ec");
      for (const [x, y] of [[172, 292], [150, 340], [196, 330], [232, 298], [240, 346]]) fill(b, "#fff6c9", () => star(b, x, y, 8));
    });
    toy(b, ROSE, () => {
      b.moveTo(164, 204);
      b.quadraticCurveTo(170, 188, 186, 188);
      if (back) b.lineTo(220, 188); else b.quadraticCurveTo(203, 206, 220, 188);
      b.quadraticCurveTo(236, 188, 242, 204);
      b.quadraticCurveTo(236, 230, 244, 252);
      b.quadraticCurveTo(204, 264, 164, 252);
      b.quadraticCurveTo(170, 230, 164, 204);
      b.closePath();
    }, () => { shadeSide(b, 226); bend(b, [176, 206, 174, 222, 176, 236], 5, SHINE); }, 11);
    bend(b, [165, 248, 204, 260, 243, 248], 19, INK);                                  // a yellow sash
    bend(b, [165, 248, 204, 260, 243, 248], 9, "#ffd23f");
    if (!back) return;
    for (const side of [-1, 1]) {                                                      // and its bow, on her back
      limb(b, [204, 256, 204 + side * 14, 284, 204 + side * 22, 312], 10, "#ffd23f");
      toy(b, "#ffd23f", () => { b.moveTo(204, 254); b.bezierCurveTo(204 + side * 16, 226, 204 + side * 50, 232, 204 + side * 44, 254); b.bezierCurveTo(204 + side * 50, 276, 204 + side * 18, 278, 204, 254); b.closePath(); },
        () => bend(b, [204 + side * 12, 250, 204 + side * 26, 244, 204 + side * 36, 246], 5, WHITE), 9);
    }
    toy(b, "#ffd23f", () => oval(b, 204, 255, 9), null, 8);
  }

  const princessArm = { skin: "#f0b78f", top: ROSE, sleeve: "puff", thick: 20, hand: 16 };
  // A round puffy sleeve on top of a live arm.
  const puffArm = (b, dots) => { kit.bonesOf({ ...princessArm, sleeve: "none" }, {}).paintArm(b, dots); toy(b, ROSE, () => oval(b, dots[0] + (dots[2] - dots[0]) * 0.18, dots[1] + 4 + (dots[3] - dots[1]) * 0.12, 21, 19), () => bend(b, [dots[0] - 8, dots[1] - 2, dots[0], dots[1] - 9, dots[0] + 8, dots[1] - 7], 5, SHINE), 9); };
  const smallShoe = b => kit.shoe(b, 220, "#fff4e1", WHITE);

  const margarita3 = () => ({
    ...grown(), id: "margarita3", name: "", size: 40, headSize: 1.4, wide: 0.92, smile: 22, top: ROSE, sleeve: ROSE, trim: "#ffe3ec",
    arm: b => puffArm(b, ARM), leg: smallShoe, body: b => princessDress(b, false), bones: { paintArm: puffArm, paintLeg: nothing, skirt: true }
  });

  // The same girl from behind: all hair, a ribbon and two ears.
  const margarita3Back = () => ({
    ...margarita3(), id: "margarita3-back", body: b => princessDress(b, true), hairPin: { x: 206, y: 70 }, swingingHair: nothing, faceless: true, mouth: nothing, hairBehind: nothing,
    hairInFront(b) {
      for (const x of [153, 259]) toy(b, "#f0b78f", () => oval(b, x, 124, 11, 14), null, 9);
      toy(b, HONEY, () => { b.moveTo(154, 118); b.bezierCurveTo(146, 28, 266, 28, 258, 118); b.bezierCurveTo(256, 156, 236, 174, 206, 174); b.bezierCurveTo(176, 174, 156, 156, 154, 118); b.closePath(); }, () => {
        shade(b, 194, 96, 58, 74);
        for (const dots of [[164, 116, 172, 82, 200, 66], [172, 146, 182, 104, 204, 72], [240, 146, 230, 104, 210, 72], [250, 116, 240, 82, 214, 66]]) bend(b, dots, 5, dots[0] < 200 ? HONEY_GLOW : dark(HONEY));
      });
      toy(b, HONEY, () => { b.moveTo(188, 66); b.bezierCurveTo(160, 100, 170, 160, 190, 206); b.quadraticCurveTo(206, 214, 214, 200); b.bezierCurveTo(246, 156, 250, 100, 224, 66); b.closePath(); }, () => {
        bend(b, [196, 80, 180, 126, 196, 188], 9, HONEY_GLOW);
        bend(b, [216, 80, 226, 130, 208, 186], 5, dark(HONEY));
      });
      for (const side of [-1, 1]) toy(b, RIBBON, () => { b.moveTo(206, 66); b.bezierCurveTo(206 + side * 14, 30, 206 + side * 56, 34, 206 + side * 48, 64); b.bezierCurveTo(206 + side * 54, 92, 206 + side * 18, 92, 206, 66); b.closePath(); },
        () => bend(b, [206 + side * 16, 58, 206 + side * 28, 50, 206 + side * 38, 52], 5, "#ff8f8f"), 10);
      toy(b, RIBBON, () => oval(b, 206, 66, 10), null, 8);
    }
  });

  // Bigger now: a lilac shirt with yellow stripes, short pants, and coral shoes like the ones she still wears.
  const LILAC = "#8a76d6";
  const kidArm = { skin: "#f0b78f", top: LILAC, sleeve: "tee", thick: 20, hand: 16 }, kidLeg = { skin: "#f0b78f", cloth: "#4f7fc0", shoes: "#ff6b57", thick: 27, kind: "shorts" };
  const margarita8 = () => ({
    ...grown(), id: "margarita8", name: "", size: 56, headSize: 1.32, wide: 0.94, smile: 24, top: LILAC, sleeve: LILAC,
    arm: b => kit.bonesOf(kidArm, kidLeg).paintArm(b, ARM), leg: b => kit.bonesOf(kidArm, kidLeg).paintLeg(b, [220, 292, 226, 322, 220, 356]), bones: kit.bonesOf(kidArm, kidLeg),
    body: b => torso(b, { skin: "#f0b78f", top: LILAC, wide: 0.94, details: () => {
      fill(b, "#4f7fc0", () => b.rect(120, 278, 170, 50));
      bend(b, [150, 279, 202, 288, 254, 279], 6, "#a9c8f0");
      for (const y of [222, 244]) bend(b, [150, y, 202, y + 7, 256, y], 7, "#ffd23f");
    } })
  });

  // ---------- putting one together ----------

  const PLANS = { meche, beto, xavier, margarita3, "margarita3-back": margarita3Back, margarita8 };
  const ROOM = 110;                                        // empty paper around the page while we paint. Big hair and big bags need it
  const built = {};

  // Where the paint is on a page. The same answer as paintedArea in puppet.js, but much sooner:
  // it comes in from all four sides, and stops as soon as it meets paint.
  function paintOn(page) {
    const { width, height, data } = page.getContext("2d").getImageData(0, 0, page.width, page.height);
    const hasPaint = (x, y) => data[(y * width + x) * 4 + 3] >= 8;
    const row = y => { for (let x = 0; x < width; x++) if (hasPaint(x, y)) return true; return false; };
    const column = x => { for (let y = top; y <= bottom; y++) if (hasPaint(x, y)) return true; return false; };
    let top = 0, bottom = height - 1, left = 0, right = width - 1;
    while (top < height && !row(top)) top++;
    if (top === height) return null;                       // an empty page
    while (!row(bottom)) bottom--;
    while (!column(left)) left++;
    while (!column(right)) right--;
    return { left, top, wide: right - left + 1, tall: bottom - top + 1 };
  }

  // Paints each part on a big page, and keeps only the piece with paint on it. So a neighbor needs little memory.
  // A shirt or a leg fits on the page without the empty paper around it (room = 0), and that is quicker.
  function pieceOf(paint, room = ROOM) {
    const big = blankPage(PAGE + room * 2, PAGE + room * 2);
    big.brush.translate(room, room);
    paint(big.brush);
    const area = paintOn(big);
    if (!area) return { image: null, left: 0, top: 0 };
    const small = blankPage(area.wide, area.tall);
    small.brush.drawImage(big, -area.left, -area.top);
    big.width = big.height = 0;                            // a phone gets the memory back right away
    return { image: small, left: area.left - room, top: area.top - room };
  }

  function puppet(name) {
    if (built[name]) return built[name];
    const plan = PLANS[name](), person = kit.founder(plan), parts = {};
    if (plan.behind) { person.paint.extra = plan.behind.paint; person.joints.extra = { x: plan.behind.x, y: plan.behind.y }; }
    for (const { id } of PART_LIST) parts[id] = { ...pieceOf(person.paint[id]), ...person.joints[id] };
    built[name] = { id: plan.id, name: plan.name, kind: "puppet", size: person.size, parts, bones: person.bones, stats: { ...NORMAL_STATS }, feel: { ...NORMAL_FEEL, openArms: true }, standsBehind: Boolean(plan.behind && plan.behind.stands),
                    headWith: plan.faceless ? null : face => { kit.setFace(face); const piece = pieceOf(person.paint.head); kit.setFace(""); return piece; } };
    return built[name];
  }

  // A hero lies on big pages, and most of each page is empty paper. A phone has to look at all of it, in every picture.
  // So each part is cut out of its page, once. Nobody looks different, but it is much faster.
  function cutOut(hero) {
    if (hero.kind !== "puppet" || built[hero.id]) return hero;         // a neighbor is cut out already
    if (hero.cut && hero.cut.words === hero.words) return hero.cut;    // words: a person you made can change
    const parts = { ...hero.parts }, { head } = parts;
    for (const { id } of PART_LIST) parts[id] = { ...parts[id], ...scissors(parts[id]) };
    const headWith = hero.paintHead && (face => {                      // the same head with closed eyes, or with eyes that look at you
      const page = blankPage(head.image.width, head.image.height);
      page.brush.translate(-head.left, -head.top);
      kit.setFace(face);
      hero.paintHead(page.brush);
      kit.setFace("");
      const piece = scissors({ image: page, left: head.left, top: head.top });
      page.width = page.height = 0;                                    // a phone gets the memory back right away
      return piece;
    });
    return hero.cut = { ...hero, cut: null, gray: null, heads: {}, parts, headWith };
  }

  // Cuts around the paint, and leaves a little empty paper on every side.
  const EDGE = 4;
  function scissors({ image, left, top }) {
    const area = image && paintOn(image);
    if (!area) return { image: image && blankPage(1, 1), left, top };
    const small = blankPage(area.wide + EDGE * 2, area.tall + EDGE * 2);
    small.brush.drawImage(image, EDGE - area.left, EDGE - area.top);
    return { image: small, left: left + area.left - EDGE, top: top + area.top - EDGE };
  }

  // Everybody can be gray: the same puppet, painted again without colors.
  function grayPuppet(hero) {
    if (hero.gray && hero.gray.words === hero.words) return hero.gray;
    const parts = {}, gray = color => kit.mix(paler(color), "#8d8a9c", 0.55);
    for (const id in hero.parts) parts[id] = { ...hero.parts[id], image: grayPicture(hero.parts[id].image), other: grayPicture(hero.parts[id].other) };
    const { bones } = hero, paint = name => bones && ((b, dots, far) => { kit.setGray(gray); bones[name](b, dots, far); kit.setGray(null); });
    hero.gray = { ...hero, parts, heads: {}, paintHead: null, headWith: null, gray: null, bones: bones && { ...bones, paintArm: paint("paintArm"), paintLeg: paint("paintLeg") } };
    return hero.gray;
  }

  // The same gray for one color as grayPicture makes for a whole picture.
  function paler(color) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), all = Math.round(r * 0.3 + g * 0.59 + b * 0.11).toString(16).padStart(2, "0");
    return "#" + all + all + all;
  }

  function grayPicture(image) {
    if (!image) return image;
    const page = blankPage(image.width, image.height), brush = page.brush;
    brush.drawImage(image, 0, 0);
    for (const [how, color] of [["saturation", "#808080"], ["source-atop", "rgba(141, 138, 156, 0.55)"]]) {
      brush.globalCompositeOperation = how;
      brush.fillStyle = color;
      brush.fillRect(0, 0, page.width, page.height);
    }
    brush.globalCompositeOperation = "destination-in";
    brush.drawImage(image, 0, 0);
    return page;
  }

  // The same puppet in a shirt of another color: a teaching outfit. Everybody keeps the last one they wore.
  // Somebody in LSP clothes (cloth.js) takes that shirt off for the lesson. The leggings stay on.
  const outfits = {};
  function dressed(one, top) {
    const { plan, look, wear } = one, kept = outfits[one.id];
    if (kept && kept.top === top && kept.from === one) return kept;
    if (!look && !plan) return one;                                    // a drawn hero keeps what you drew
    const own = one.own ? cutOut(one.own) : one, legs = wear && wear.bottom;
    const person = kit.founder(look ? Me.planFor(look, top, { bottom: legs }) : { ...plan, top, sleeve: plan.sleeve === plan.skin ? plan.skin : top }), parts = { ...own.parts };
    if (legs) Object.assign(parts, { legFront: one.parts.legFront, legBack: one.parts.legBack });
    for (const id of ["body", "armFront", "armBack"]) parts[id] = { ...pieceOf(person.paint[id]), ...person.joints[id] };
    return outfits[one.id] = { ...own, top, from: one, parts, bones: person.bones, gray: null, heads: {} };
  }

  return { puppet, cutOut, grayPuppet, dressed, pieceOf, star, flower, has: name => Boolean(PLANS[name]) };
})();


// ============================================================
//  THINGS TO HOLD
//  Painted for the hero page, with the hand in the middle (0, 0).
//    drawPerson(brush, "vanessa", "hold", x, y, t, { holds: "cup" })
// ============================================================

const HOLDS = (() => {
  const kit = HeroKit, { INK, WHITE, SHINE, toy, bend, limb, roundBox, oval, spot, shadeSide, dark, light, TAU } = kit;

  // A rolled mat, seen from the side, with a yellow strap.
  function rolledMat(color) {
    return b => {
      toy(b, color, () => roundBox(b, -92, -22, 168, 46, 20), () => { bend(b, [-80, 12, 70, 12], 9, dark(color, 0.25)); bend(b, [-76, -10, 50, -10], 6, SHINE); });
      toy(b, light(color, 0.2), () => oval(b, 72, 1, 14, 23), null, 10);
      bend(b, [68, 4, 74, -8, 80, 2, 72, 10], 5, INK);
      for (const x of [-52, 34]) { bend(b, [x, -22, x, 24], 15, INK); bend(b, [x, -20, x, 22], 7, "#ffd23f"); }
    };
  }

  const list = {
    mat: rolledMat("#e4572e"),
    greenMat: rolledMat(NEIGHBORS.meche.mat),
    cup(b, t) {
      b.translate(6, -12);
      b.scale(1.25, 1.25);
      toy(b, "#fff4e1", () => { b.moveTo(-13, -42); b.lineTo(29, -42); b.lineTo(24, 12); b.lineTo(-8, 12); b.closePath(); }, () => { shadeSide(b, 15); spot(b, 8, -14, 7, 7, "#f59a1b"); }, 9);
      steam(b, 8, -56, t, 0.8);
    },
    light(b, t) {                                          // a small paper lantern
      bend(b, [0, 0, 0, -18], 7, INK);
      spot(b, 0, -52, 62 + Math.sin(t * 3) * 3, 60 + Math.sin(t * 3) * 3, "rgba(255, 214, 90, 0.28)");
      toy(b, "#ffd23f", () => oval(b, 0, -50, 27, 31), () => { spot(b, 0, -44, 13, 16, "#fff6cf"); bend(b, [-27, -50, 27, -50], 4, "#e79a2e"); }, 9);
    },
    pot(b, t) {                                            // two hands: one on each handle
      for (const x of [-92, 12]) toy(b, "#9aa3b5", () => roundBox(b, x, -22, 28, 14, 6), null, 8);
      toy(b, "#b9c2d3", () => roundBox(b, -76, -46, 92, 72, 16), () => { shadeSide(b, -8); bend(b, [-62, -34, -62, 10], 7, WHITE); }, 10);
      toy(b, "#d8deea", () => roundBox(b, -82, -60, 104, 18, 9), null, 9);
      toy(b, "#e0457b", () => oval(b, -30, -66, 9), null, 7);
      steam(b, -30, -86, t, 1.2);
    },
    book(b) {
      toy(b, "#f59a1b", () => roundBox(b, -52, -58, 84, 66, 6), () => { shadeSide(b, 12); spot(b, -10, -32, 15, 15, "#ffe08a"); }, 10);
      toy(b, WHITE, () => roundBox(b, -48, 4, 78, 10, 3), null, 6);
    },
    card(b) { toy(b, "#fff4e1", () => roundBox(b, -8, -38, 46, 32, 5), () => { bend(b, [0, -28, 26, -28], 4, "#4f3f86"); bend(b, [0, -18, 18, -18], 4, "#e0457b"); }, 7); },
    paper(b) { b.rotate(-0.12); toy(b, "#fffdf4", () => roundBox(b, -8, -62, 50, 64, 3), () => { for (const y of [-50, -39, -28]) bend(b, [0, y, 32, y], 4, "#8d8698"); spot(b, 30, -12, 6, 6, "#ffd23f"); }, 7); },
    box(b) { toy(b, "#d29a5c", () => roundBox(b, -84, -54, 100, 78, 5), () => { shadeSide(b, -6); bend(b, [-34, -54, -34, 24], 15, "#f3dcb4"); }, 10); },
    whistle(b) {
      toy(b, "#ffd23f", () => { b.arc(6, -14, 14, 0.3, TAU * 0.86); b.lineTo(38, -28); b.lineTo(38, -14); b.closePath(); }, () => spot(b, 6, -14, 5, 5, INK), 7);
    },
    weight(b) {
      limb(b, [-26, 0, 26, 0], 7, "#c9ccd8");
      for (const x of [-36, 22]) toy(b, "#7a5bb0", () => roundBox(b, x, -18, 15, 36, 6), () => bend(b, [x + 5, -10, x + 5, 4], 4, SHINE), 8);
    },
    spoon(b) { limb(b, [-6, 14, 8, -40], 7, "#c98a4b"); toy(b, "#c98a4b", () => b.ellipse(12, -56, 13, 18, 0.25, 0, TAU), () => spot(b, 13, -57, 6, 10, "#a86a34"), 8); },
    tamal(b, t) {                                          // warm, in its corn husk, tied with a strip
      b.translate(10, -24);
      b.rotate(-0.2);
      b.scale(1.35, 1.35);
      toy(b, "#f0d79a", () => { b.moveTo(-24, -4); b.lineTo(-42, -26); b.lineTo(-20, -22); b.quadraticCurveTo(12, -34, 40, -14); b.quadraticCurveTo(44, 8, 24, 10); b.quadraticCurveTo(-4, 14, -24, -4); b.closePath(); },
        () => { bend(b, [-20, -14, 10, -20, 38, -8], 4, "#c9a45c"); bend(b, [-16, -4, 10, -6, 34, 2], 4, "#c9a45c"); }, 9);
      bend(b, [-4, -26, 0, 8], 9, "#c9a45c");
      steam(b, 8, -44, t, 0.7);
    },
    flag(b) { limb(b, [0, 20, 0, -84], 6, "#c98a4b"); toy(b, "#e0457b", () => { b.moveTo(2, -84); b.lineTo(62, -68); b.lineTo(2, -46); b.closePath(); }, null, 8); }
  };

  // Three soft curls that rise and fade.
  function steam(b, x, y, t, size) {
    for (let i = 0; i < 3; i++) {
      const up = (t * 0.45 + i / 3) % 1, side = Math.sin(t * 1.7 + i * 2.4) * 5, mx = x - 13 * size + i * 13 * size + side, my = y - up * 30 * size;
      bend(b, [mx, my, mx + 12 * size, my - 8 * size, mx - 12 * size, my - 18 * size, mx, my - 27 * size], 6.5 * size, `rgba(255, 253, 244, ${0.85 * Math.sin(up * Math.PI)})`);
    }
  }

  const mats = {};                                          // one painter for each color
  const matOf = color => mats[color] = mats[color] || rolledMat(color);

  return { list, steam, twoHands: ["pot", "box", "book"], matOf };
})();


// ============================================================
//  HATS AND COSTUMES
//  HATS: 0, 0 is the middle of the head. The head is about 104
//  wide and 132 tall, and it looks a little to the right.
//  COSTUMES go over the body: 0, 0 is between the hips.
//    drawPerson(brush, "you", "stand", x, y, t, { hat: "crown" })
//    drawPerson(brush, "girl", "talk", x, y, t, { over: "coat", hat: "cat" })
// ============================================================

const HATS = (() => {
  const { INK, WHITE, SHINE, toy, bend, oval, zigzag, spot, fill, limb, shade, dark, light, roundBox } = HeroKit;
  const HUSK = "#f0d79a", HUSK_LINE = "#c9a45c";
  return {
    dino(b) {                                              // a knitted hood with teeth and spikes
      for (const [x, y, turn] of [[-66, -18, -1.25], [-52, -52, -0.75], [-18, -78, -0.2]]) { b.save(); b.translate(x, y); b.rotate(turn); toy(b, "#ffd23f", () => { b.moveTo(-15, 6); b.lineTo(0, -26); b.lineTo(15, 6); b.closePath(); }, null, 8); b.restore(); }
      toy(b, "#58b85c", () => { b.moveTo(-60, 58); b.bezierCurveTo(-88, -40, -52, -86, 4, -84); b.bezierCurveTo(56, -84, 74, -46, 66, -22); b.quadraticCurveTo(10, -50, -30, -22); b.quadraticCurveTo(-44, 10, -34, 62); b.closePath(); },
        () => { shade(b, -8, -16, 70, 74); bend(b, [-62, 20, -64, -30, -36, -62], 7, "#a4e0a0"); });
      for (const x of [2, 40]) { toy(b, WHITE, () => oval(b, x, -66, 12, 13), () => spot(b, x + 3, -64, 6, 7, INK), 7); }
      toy(b, WHITE, () => { zigzag(b, [-32, -20, -22, -10, -14, -30, -2, -20, 6, -36, 20, -24, 28, -38, 42, -24, 48, -34, 62, -20, 66, -30, 10, -46]); b.closePath(); }, null, 6);
    },
    helmet(b) {                                            // a bike helmet that is a little too big
      bend(b, [-42, -8, -30, 40, 2, 62], 11, INK);
      bend(b, [-42, -8, -30, 40, 2, 62], 5, "#4d4552");
      toy(b, "#e4572e", () => { b.moveTo(-68, -14); b.bezierCurveTo(-74, -98, 74, -104, 74, -22); b.quadraticCurveTo(4, -40, -68, -14); b.closePath(); },
        () => { shade(b, -8, -48, 66, 50); for (const x of [-34, 0, 34]) bend(b, [x, -46, x * 0.86 + 2, -72], 10, INK); bend(b, [-54, -34, -44, -60, -28, -70], 6, SHINE); });
    },
    crown(b) {                                             // a paper crown
      toy(b, "#ffd23f", () => { zigzag(b, [-54, -38, -60, -92, -34, -68, -14, -106, 6, -72, 30, -102, 44, -64, 66, -84, 62, -30]); b.quadraticCurveTo(4, -56, -54, -38); b.closePath(); },
        () => { bend(b, [-54, -46, 4, -64, 62, -38], 6, "#e79a2e"); spot(b, -14, -76, 5, 5, "#e0457b"); spot(b, 30, -74, 5, 5, "#17a59b"); });
    },
    cat(b) {                                               // two ears on a band
      for (const side of [-1, 1]) toy(b, "#4d4552", () => { b.moveTo(4 + side * 14, -70); b.lineTo(4 + side * 56, -112); b.lineTo(4 + side * 56, -46); b.closePath(); }, () => { fill(b, "#ff9fbd", () => { b.moveTo(4 + side * 28, -72); b.lineTo(4 + side * 50, -96); b.lineTo(4 + side * 50, -58); b.closePath(); }); }, 9);
      bend(b, [-54, -34, -30, -76, 4, -78, 44, -76, 62, -32], 15, INK);
      bend(b, [-54, -34, -30, -76, 4, -78, 44, -76, 62, -32], 7, "#4d4552");
    },
    wreath(b) {                                            // marigolds
      for (let i = 0; i < 8; i++) { const turn = Math.PI * (1.06 + i * 0.127), x = 4 + Math.cos(turn) * 60, y = -14 + Math.sin(turn) * 64; toy(b, i % 2 ? "#f59a1b" : "#ffb52e", () => oval(b, x, y, 17), () => { spot(b, x, y, 8, 8, i % 2 ? "#d8641a" : "#f07f1b"); }, 7); }
    },
    sheet(b) {                                             // a bed sheet with two holes. Very scary
      toy(b, WHITE, () => {
        b.moveTo(-86, 150);
        b.bezierCurveTo(-70, 60, -78, -86, 4, -88);
        b.bezierCurveTo(86, -86, 78, 60, 96, 150);
        b.quadraticCurveTo(78, 138, 62, 152); b.quadraticCurveTo(44, 138, 26, 154); b.quadraticCurveTo(6, 140, -14, 154); b.quadraticCurveTo(-34, 138, -50, 152); b.quadraticCurveTo(-68, 138, -86, 150);
        b.closePath();
      }, () => { bend(b, [-58, 120, -46, 60, -50, 10], 6, "#d9d3e0"); bend(b, [56, 130, 50, 90, 52, 50], 6, "#d9d3e0"); bend(b, [-46, -30, -30, -62, -6, -72], 7, "#f3eef6"); });
      for (const x of [-13, 29]) { spot(b, x, 6, 15, 19, INK); spot(b, x - 4, -1, 5, 6, WHITE); spot(b, x + 4, 11, 3, 3, WHITE); }
      bend(b, [-6, 42, 8, 50, 22, 42], 7, INK);
    },
    tamal(b) {                                             // the tip of the corn husk, tied with a strip
      toy(b, HUSK, () => { b.moveTo(-60, -10); b.bezierCurveTo(-66, -70, -38, -84, -20, -92); b.quadraticCurveTo(-24, -120, -44, -136); b.quadraticCurveTo(-8, -132, 4, -112); b.quadraticCurveTo(16, -138, 50, -140); b.quadraticCurveTo(28, -118, 26, -92); b.bezierCurveTo(52, -84, 74, -66, 66, -18); b.quadraticCurveTo(4, -52, -60, -10); b.closePath(); },
        () => { for (const dots of [[-44, -30, -34, -66, -10, -86], [6, -46, 4, -70, 4, -90], [48, -34, 42, -66, 18, -86]]) bend(b, dots, 5, HUSK_LINE); });
      bend(b, [-24, -90, 4, -84, 30, -90], 15, INK);
      bend(b, [-24, -90, 4, -84, 30, -90], 7, "#e0457b");
    },
    earrings(b) { for (const [x, y] of [[-46, 52]]) { limb(b, [x, y - 22, x, y - 10], 3, "#ffd23f"); toy(b, "#ffd23f", () => oval(b, x, y + 14, 25), () => { spot(b, x, y + 14, 15, 15, "#e0457b"); spot(b, x, y + 14, 6, 6, WHITE); bend(b, [x - 17, y + 6, x - 8, y - 4], 4, WHITE); }, 8); } }
  };
})();

const COSTUMES = (() => {
  const { INK, SHINE, WHITE, toy, bend, roundBox, spot, shadeSide, oval, dark } = HeroKit;
  return {
    tamal(b) {
      toy(b, "#f0d79a", () => { b.moveTo(-54, -106); b.quadraticCurveTo(2, -122, 58, -106); b.bezierCurveTo(84, -60, 82, 20, 54, 54); b.quadraticCurveTo(0, 74, -52, 54); b.bezierCurveTo(-80, 20, -78, -60, -54, -106); b.closePath(); },
        () => { shadeSide(b, 44); for (const dots of [[-40, -108, -54, -30, -36, 58], [-14, -112, -20, -30, -12, 62], [14, -112, 18, -30, 12, 62], [40, -108, 54, -30, 36, 58]]) bend(b, dots, 5, "#c9a45c"); bend(b, [-60, -60, -64, -20, -58, 14], 6, WHITE); });
      for (const y of [-72, 16]) { bend(b, [-72, y, 2, y + 13, 74, y], 19, INK); bend(b, [-71, y, 2, y + 13, 73, y], 9, "#e0457b"); }
      toy(b, "#e0457b", () => { b.moveTo(4, -62); b.bezierCurveTo(-24, -88, -40, -62, 4, -60); b.bezierCurveTo(46, -62, 34, -88, 4, -62); b.closePath(); }, null, 8);
    },
    taco(b) {
      toy(b, "#7bd44a", () => { b.arc(2, -16, 84, Math.PI * 1.02, Math.PI * 1.98); b.lineTo(80, 0); b.lineTo(-78, 0); b.closePath(); }, () => { for (let i = 0; i < 6; i++) spot(b, -60 + i * 25, -72 + Math.abs(i - 2.5) * 16, 10, 9, i % 2 ? "#e4572e" : "#fff1b8"); });
      toy(b, "#f2b134", () => { b.arc(2, 2, 78, Math.PI, 0); b.quadraticCurveTo(76, 40, 2, 44); b.quadraticCurveTo(-74, 40, -76, 2); b.closePath(); }, () => { shadeSide(b, 48); for (const [x, y] of [[-40, -20], [-8, -44], [26, -22], [-20, 14], [36, 12]]) spot(b, x, y, 5, 4, "#d98a1c"); bend(b, [-62, -12, -48, -44, -22, -62], 7, SHINE); });
    },
    coat(b) {
      toy(b, "#4c86c6", () => { b.moveTo(-46, -104); b.quadraticCurveTo(0, -118, 48, -104); b.quadraticCurveTo(66, -50, 62, 6); b.quadraticCurveTo(0, 24, -58, 6); b.quadraticCurveTo(-62, -50, -46, -104); b.closePath(); },
        () => { shadeSide(b, 34); for (const y of [-74, -44, -14]) bend(b, [-62, y, 0, y + 11, 66, y], 5, dark("#4c86c6", 0.3)); bend(b, [6, -110, 8, -50, 6, 18], 6, "#ffd23f"); bend(b, [-46, -90, -52, -50, -50, -20], 6, SHINE); });
    }
  };
})();


// ============================================================
//  THE CART AND THE BIKE
// ============================================================

// Doña Meche's cart. x is the middle, y is the floor, size 1 fits a person of size 1.
// more: { size, flip, lid (0 to 1: how far the pot is open), umbrella (0 is folded), steam (0 to 1), empty }
const CART = { handle: -84, high: 38, wheels: [-34, 38] };   // where she holds it: this far to the left of the middle, and this high

function drawCart(brush, x, y, t = 0, more = {}) {
  const kit = HeroKit, { toy, bend, limb, roundBox, oval, spot, shadeSide, INK, WHITE, SHINE, light, dark } = kit;
  const { size = 1, lid = 0, umbrella = 1, steam = 1, roll = 0 } = more, pink = "#e0457b", lime = "#7bd44a", cream = "#fff4e1", teal = "#17a59b";
  brush.save();
  brush.translate(x, y);
  brush.scale((more.flip ? -1 : 1) * size * 0.36, size * 0.36);           // painted three times as big, so a line is as thick as on the heroes
  brush.lineCap = brush.lineJoin = "round";

  // the umbrella, in the colors of her blouse and her apron
  limb(brush, [96, -130, 96, -470], 9, "#c98a4b");
  if (umbrella > 0.05) {
    const half = 40 + 168 * umbrella, top = -498, low = top + 90 + (1 - umbrella) * 130;
    for (let i = 0; i < 6; i++) {
      const from = 96 - half + i * half / 3, to = from + half / 3;
      toy(brush, [pink, cream, lime][i % 3], () => { brush.moveTo(96, top); brush.quadraticCurveTo(96 + (from - 96) * 0.86, top + 22, from, low); brush.quadraticCurveTo((from + to) / 2, low + 22, to, low); brush.quadraticCurveTo(96 + (to - 96) * 0.86, top + 22, 96, top); brush.closePath(); }, null, 9);
    }
    toy(brush, "#ffd23f", () => oval(brush, 96, top - 6, 13), null, 8);
  } else toy(brush, pink, () => { brush.moveTo(96, -500); brush.lineTo(120, -330); brush.lineTo(72, -330); brush.closePath(); }, () => bend(brush, [90, -480, 82, -340], 8, cream), 9);

  // the big pot
  toy(brush, "#b9c2d3", () => roundBox(brush, -118, -286, 154, 128, 18), () => { shadeSide(brush, 0); brush.fillStyle = "rgba(43, 27, 46, 0.2)"; brush.fillRect(-4, -286, 60, 128); bend(brush, [-98, -264, -98, -190], 10, WHITE); bend(brush, [-118, -200, 40, -200], 6, "#98a2b6"); });
  for (const px of [-136, 28]) toy(brush, "#98a2b6", () => roundBox(brush, px, -250, 26, 16, 7), null, 8);
  if (lid > 0.02 && !more.empty) for (const px of [-86, -56, -26, 4]) toy(brush, "#f0d79a", () => oval(brush, px, -290, 19, 14), () => bend(brush, [px - 12, -292, px + 10, -288], 4, "#c9a45c"), 8);
  brush.save();
  brush.translate(-126, -292);
  brush.rotate(-lid * 0.75);
  brush.translate(126, 292);
  toy(brush, "#d8deea", () => roundBox(brush, -128, -308, 174, 22, 11), () => bend(brush, [-112, -302, -20, -302], 6, WHITE), 10);
  toy(brush, pink, () => oval(brush, -41, -318, 14, 11), null, 8);
  brush.restore();
  if (steam && !calmMotion) for (const px of [-70, -20]) HOLDS.steam(brush, px, -334, t + 9 + px / 60, 2.2 * steam);

  // the body of the cart, with her sign
  limb(brush, [-130, -112, -196, -112, -234, -106], 13, "#c98a4b");
  toy(brush, teal, () => roundBox(brush, -140, -164, 292, 118, 16), () => {
    brush.fillStyle = "rgba(43, 27, 46, 0.18)";
    brush.fillRect(-140, -66, 292, 24);
  });
  toy(brush, cream, () => roundBox(brush, -122, -141, 256, 62, 10), null, 9);
  brush.fillStyle = "#e0457b";
  brush.font = "900 52px 'Trebuchet MS', 'Arial Rounded MT Bold', sans-serif";
  brush.textAlign = "center";
  brush.textBaseline = "middle";
  brush.save();
  if (more.flip) { brush.translate(6, 0); brush.scale(-1, 1); brush.translate(-6, 0); }    // letters are never backwards
  brush.fillText("TAMALES", 6, -108);
  brush.restore();
  toy(brush, "#ffd23f", () => roundBox(brush, -152, -176, 316, 20, 10), null, 10);

  // the little radio, always on
  limb(brush, [128, -214, 150, -262], 4, "#c9ccd8");
  toy(brush, "#e4572e", () => roundBox(brush, 58, -220, 78, 46, 9), () => { spot(brush, 80, -197, 14, 14, INK); spot(brush, 80, -197, 7, 7, "#c9ccd8"); bend(brush, [104, -206, 124, -206], 6, "#ffd23f"); bend(brush, [104, -192, 124, -192], 4, cream); }, 8);

  for (const wx of CART.wheels) {
    const w = wx / 0.36;
    spot(brush, w, -36, 42, 42, INK);
    spot(brush, w, -36, 31, 31, cream);
    for (let i = 0; i < 4; i++) { const turn = roll + i * Math.PI / 4; bend(brush, [w - Math.cos(turn) * 28, -36 - Math.sin(turn) * 28, w + Math.cos(turn) * 28, -36 + Math.sin(turn) * 28], 7, pink); }
    spot(brush, w, -36, 11, 11, INK);
  }
  brush.restore();
}

// A bike, painted on the hero page: the wheels stand 96 below the feet line. color is the frame.
function drawBike(brush, turn, color, near) {
  const { bend, limb, toy, stroke, roundBox, oval, spot, INK } = HeroKit, wheels = [[92, 420], [330, 420]];
  const pedal = more => [PEDALS.x + Math.cos(turn + more) * PEDALS.r, PEDALS.y + Math.sin(turn + more) * PEDALS.r];
  const crank = more => { const [px, py] = pedal(more); limb(brush, [PEDALS.x, PEDALS.y, px, py], 7, "#c9ccd8"); limb(brush, [px - 12, py, px + 14, py], 6, INK); };
  if (near) return crank(0);
  for (const [x, y] of wheels) {
    stroke(brush, INK, 21, () => oval(brush, x, y, 53));
    stroke(brush, "#f7efdf", 6, () => oval(brush, x, y, 51));
    for (let i = 0; i < 4; i++) { const a = turn * 0.7 + i * Math.PI / 4; bend(brush, [x - Math.cos(a) * 48, y - Math.sin(a) * 48, x + Math.cos(a) * 48, y + Math.sin(a) * 48], 3.5, "#8d8698"); }
    spot(brush, x, y, 9, 9, INK);
  }
  crank(Math.PI);
  for (const dots of [[92, 420, 176, 346], [92, 420, 232, 424], [176, 346, 232, 424], [176, 346, 306, 330], [232, 424, 306, 330], [330, 420, 302, 296]]) limb(brush, dots, 9, color);
  limb(brush, [168, 330, 176, 350], 8, "#c9ccd8");
  toy(brush, "#4d4552", () => roundBox(brush, 136, 318, 74, 20, 10), null, 9);
  limb(brush, [302, 298, 300, 270, 318, 250, 336, 246], 8, "#c9ccd8");
  toy(brush, "#ffd23f", () => oval(brush, 306, 264, 9), null, 7);                      // the bell
}


// ============================================================
//  DRAWING ANYBODY
// ============================================================

const isFounder = who => ["margarita", "vanessa", "vero"].includes(who);
function matColor(who) {
  if (typeof who === "object") return who.mat || "#17b890";
  if (who === "you") return heroNow().look ? Me.matColor(heroNow().look) : "#17b890";
  return (lookOf(who) || {}).mat || { margarita: "#7a5bb0", vanessa: "#17b890", vero: "#e4572e" }[who] || "#17b890";
}
function nameOf(who) { return typeof who === "object" ? who.name || "" : (NEIGHBORS[who] || {}).name || ""; }

function lookOf(who) {
  if (typeof who === "object") return who;
  return NEIGHBORS[who] || FOLKS[who] || (/^mate[1-5]$/.test(who) ? CLASSMATES[who[4] - 1] : null);
}

// The puppet of somebody who has one: you, a founder, a neighbor, little Margarita, Xochi. Everybody else is a crowd person.
function puppetOf(who, more = {}) {
  if (who === "you") return heroNow();
  if (who === "xochi") return founderPuppet("mascot");
  if (isFounder(who)) return founderPuppet(who);
  const name = typeof who === "string" && more.back && Cartoons.has(who + "-back") ? who + "-back" : who;
  return typeof name === "string" && Cartoons.has(name) ? Cartoons.puppet(name) : null;
}

const onWheels = who => who === "you" ? Boolean(heroNow().rolls) : (lookOf(who) || {}).legs === "wheels";

// more: size, flip, from and blend (glide out of an older pose), gray (0 to 1), socks (a color), holds (a thing),   mat: a # color for the mat they carry, like "#e4572e",
//   hand: { x, y } a place in the picture for the holding hand,   otherHand: { x, y } a place for the other one, for whoever is held on both sides,   reach: -1 holds somebody on the left,   whistle: false (never on you) or true (always),
//   shoes: true (whoever has bare feet puts shoes on. For a street, or a room without mats),
//   hat and over: a hat of HATS and a costume of COSTUMES ("" takes the hat off),   top: another color for the shirt,   older: true (one year taller),
//   face: "you", "closed", "up", or "serious" (looks at you and does not smile),   back: true (margarita3 only),   still: true (feet stand still, for pushCart and rideBike)
// Gives back false when nobody was drawn.
// The very first picture of a founder, or of a person you made, takes longer: they are cut out then (Cartoons.cutOut). Does a room bring in
// several of them at once? Then its start() can do that early, before anything moves:   headSpot("vanessa", "stand", 0, 0);
function drawPerson(brush, who, pose, x, y, t, more = {}) {
  if (isFounder(who) && who === heroNow().id) return false;           // she is the player now, so she is not here twice
  if (!CLASS_POSES[pose] && !People.hasPose(pose)) { console.warn("neighbors.js has no pose called", pose); pose = "stand"; }
  if (pose === "rideBike" && onWheels(who)) pose = "run";              // whoever has wheels already needs no bike
  const one = puppetOf(who, more), gray = more.gray ?? (more.awake === undefined ? 0 : 1 - more.awake);
  if (one) drawPuppetPerson(brush, who, one, pose, x, y, t, { ...more, gray });
  else {
    const look = lookOf(who);
    if (!look || !look.skin) { console.warn("drawPerson does not know", who); return false; }
    drawCrowdPerson(brush, look, pose, x, y, t, more);
  }
  return true;
}

// The pose of a crowd person for a hero, when only the crowd has it.
const HERO_POSE = { jog: "run", film: "hold", carry: "holdBoth", tree: "reachUp", warrior: "turnOut", dog: "foldDown", pushup: "foldDown", reach: "reachUp", sway: "sit", paddle: "liftLight" };

function drawPuppetPerson(brush, who, one, pose, x, y, t, more) {
  const name = CLASS_POSES[pose] ? pose : HERO_POSE[pose] || "stand", grow = (more.size || 1) * HERO_SIZE, page = grow * (one.size || 64) / PAGE, side = more.flip ? -1 : 1;
  const onPage = spot => spot && [(spot.x - x) * side / page + 200, (spot.y - y) / page + PAGE_FLOOR];
  const h = { ...actor("stand", t), pose: name, from: CLASS_POSES[more.from] ? more.from : HERO_POSE[more.from], blend: more.blend ?? 1, hands: handsFor(name, more, side, onPage(more.hand), onPage(more.otherHand)) };
  dressUp(h, more, 1);
  if (who === "you") h.bag = MatBag.onBack();                                                          // your mat bag (bag.js)
  const onBag = h.bag && hasWhistle();                                                                 // then your whistle hangs there, and never two of them
  if (!onBag && (more.whistle ?? (who === "you" && hasWhistle() && MatBag.isYou()))) wearWhistle(h);   // it is yours: not Margarita's, when you play an early chapter again
  const paint = one.noArms && name === "liftWeight" ? null : thingOf(who, name, more);         // nobody can lift a weight without hands
  if (paint) h.thing = b => paint(b, t);
  one = Cartoons.cutOut(one);
  if (more.top) one = Cartoons.dressed(one, more.top);
  brush.save();
  brush.translate(x, y);
  if (name === "pushCart") drawCart(brush, side * ((330 - 200) * page - CART.handle * (more.size || 1)), 0, t, { size: (more.size || 1), flip: more.flip, roll: more.still ? 0 : t * 3, ...more.cart });
  brush.scale(side * grow, grow);
  if (name === "rideBike") bikeLayer(brush, one, more.still ? 0.6 : t * 6, more.bike || "#e4572e", false);
  if (more.gray >= 1) drawWhole(brush, Cartoons.grayPuppet(one), h, t, name);
  else drawWhole(brush, one, h, t, name);
  if (more.gray > 0 && more.gray < 1) { brush.globalAlpha *= more.gray; drawWhole(brush, Cartoons.grayPuppet(one), h, t, name); }
  if (name === "rideBike") bikeLayer(brush, one, more.still ? 0.6 : t * 6, more.bike || "#e4572e", true);
  brush.restore();
}

// What is in the hand: what you ask for, or your own mat, or a weight.
function thingOf(who, pose, { holds, mat }) {
  const isColor = typeof mat === "string" && mat[0] === "#";
  if (isColor && (holds === "mat" || !holds && pose === "carryMat")) return HOLDS.matOf(mat);
  if (!holds && pose === "carryMat") return HOLDS.matOf(matColor(who));
  if (!holds) return pose === "liftWeight" ? HOLDS.list.weight : null;
  if (!HOLDS.list[holds]) console.warn("neighbors.js has nothing to hold called", holds);
  return HOLDS.list[holds] || null;
}

// The hats and costumes from above never move, so on a crowd person they are stamps (people.js). What a chapter adds may move.
const STILL = new Set([...Object.values(HATS), ...Object.values(COSTUMES)]), HAT_PAPER = [-110, -150, 220, 320];

// Hats and costumes are painted for the hero page. For a crowd person they are smaller.
function dressUp(h, { hat, over }, size) {
  for (const [part, name, list] of [["hat", hat, HATS], ["over", over, COSTUMES]]) {
    if (!name) continue;
    if (!list[name]) { console.warn("neighbors.js has no " + part + " called", name); continue; }
    h[part] = b => {
      if (part === "over" && size === 1) b.translate(202, 296);          // between the hips
      b.scale(size, size);
      b.lineCap = b.lineJoin = "round";
      if (size !== 1 && STILL.has(list[name])) People.stamp(b, part + " " + name, 0, 0, HAT_PAPER, list[name]);
      else list[name](b);
    };
  }
}

// Later in the Story you wear a small whistle on a string. It hangs over a costume, too.
function hasWhistle() {
  const { done } = typeof boxes === "object" && boxes.story || {};
  return Array.isArray(done) && done.includes("fall");
}

function wearWhistle(h) {
  const under = h.over;
  h.whistle = true;
  h.over = b => {
    if (under) { b.save(); under(b); b.restore(); }
    HeroKit.bend(b, [178, 192, 196, 232, 204, 240], 6, "#17706a");
    HeroKit.bend(b, [226, 192, 214, 232, 206, 240], 6, "#17706a");
    b.translate(198, 256);
    b.scale(0.72, 0.72);
    HOLDS.list.whistle(b);
  };
}

function bikeLayer(brush, one, turn, color, near) {
  const page = (one.size || 64) / PAGE;
  brush.save();
  brush.scale(page, page);
  brush.translate(-200, -PAGE_FLOOR - 96);
  brush.lineCap = brush.lineJoin = "round";
  drawBike(brush, turn, color, near);
  brush.restore();
}

// Which hand goes where: a hand somebody holds, a thing for two hands, or a face that looks up.
function handsFor(pose, more, side, hand, other) {
  const hands = {}, holding = pose === "holdHand" || pose === "walkHand";
  if (more.face === "up") hands.head = -0.42;
  if (["you", "closed", "serious"].includes(more.face)) hands.face = more.face;
  if (more.still) hands.spin = 0.6;
  if (hand) hands[hand[0] >= 202 ? "front" : "back"] = hand;
  if (hand && hand[0] < 202) hands.front = [264, 288];
  else if (holding && more.reach && more.reach * side < 0) Object.assign(hands, { front: [264, 288], back: [106, 272] });
  if (other) hands[hand ? hand[0] >= 202 ? "back" : "front" : other[0] >= 202 ? "front" : "back"] = other;
  if (HOLDS.twoHands.includes(more.holds) && ["stand", "walk", "hold", "handOut"].includes(pose)) Object.assign(hands, { front: [286, 250], back: [222, 250], near: true });
  return Object.keys(hands).length ? hands : null;
}

// A hero with arms does the pose. A flipbook, Xochi or the wooden top has no arms that bend. Then the whole picture does it,
// and a small chalk person over the head shows the move. Only when they rest nobody floats over them: you see that they lie down.
function drawWhole(brush, one, h, t, pose) {
  if (!one.noArms) return drawAnyHero(brush, one, h, t);
  const { wide = 1, tall = 1, turn = 0, up = 0, over = 0 } = (WHOLE_MOVES[pose] || (() => ({})))(t), part = h.from && h.from !== pose ? Math.min(1, h.blend) : 1;
  brush.save();
  brush.translate(over * (one.size || 64) * part, -up * part);
  brush.rotate(turn * part);
  brush.scale(1 + (wide - 1) * part, 1 + (tall - 1) * part);
  drawAnyHero(brush, one, { ...h, hat: null, over: null, face: h.hands && h.hands.face, pose: "", happy: ["cheer", "dance", "clap"].includes(pose), vx: ["walk", "walkHand", "run", "pushCart"].includes(pose) ? 120 : 0 }, t);
  const size = one.size || 64;
  if (h.hat) { brush.save(); brush.translate(0, size * -0.5); brush.scale(size * 0.0047, size * 0.0047); h.hat(brush); brush.restore(); }
  if (h.whistle) { brush.save(); brush.translate(size * -0.03, size * -0.2); brush.scale(0.14, 0.14); HOLDS.list.whistle(brush); brush.restore(); }
  brush.restore();
  if (h.thing) { brush.save(); brush.translate(26, -34); brush.scale(0.2, 0.2); h.thing(brush); brush.restore(); }
  if (WHOLE_MOVES[pose] && !["rideBike", "rest", "breathe", "breatheStand"].includes(pose)) chalkPerson(brush, pose, 0, (one.size || 64) * -1.25 - 6, t);
}

const WHOLE_MOVES = {
  reachUp: () => ({ tall: 1.22, wide: 0.9 }),
  foldDown: () => ({ turn: 0.6, tall: 0.92, up: 8 }),
  turnOut: () => ({ wide: -1.12, tall: 0.96 }),
  breathe: t => { const air = Math.sin(t * 1.55); return { tall: 1 + air * 0.06, wide: 1 + air * 0.08 }; },
  breatheStand: t => WHOLE_MOVES.breathe(t),
  rest: () => ({ turn: -1.5, up: 24, over: 0.38 }),                     // over: so the middle of the picture lies in the middle of the mat
  rideBike: () => ({ up: 15 })
};

// A white stick person, 34 steps tall. y is the floor under it.
function chalkPerson(brush, pose, x, y, t, color = "#fffdf4") {
  const j = People.jointsOf(pose, t), line = dots => { brush.beginPath(); dots.forEach(([a, b], i) => i ? brush.lineTo(a, b) : brush.moveTo(a, b)); brush.stroke(); };
  brush.save();
  brush.translate(x, y);
  brush.scale(0.36, 0.36);
  brush.lineCap = brush.lineJoin = "round";
  for (const [wide, paint] of [[15, "#2b1b2e"], [7, color]]) {
    brush.lineWidth = wide;
    brush.strokeStyle = brush.fillStyle = paint;
    for (const dots of [[j.hip, j.kneeL, j.footL], [j.hip, j.kneeR, j.footR], [j.hip, j.chest], [j.chest, j.elbowL, j.handL], [j.chest, j.elbowR, j.handR], [j.chest, j.head]]) line(dots);
    brush.beginPath();
    brush.arc(j.head[0], j.head[1], 9 + wide / 2, 0, Math.PI * 2);
    brush.fill();
  }
  brush.restore();
}

function drawCrowdPerson(brush, look, pose, x, y, t, more) {
  if (more.top || more.shoes && !look.shoes) look = changed(look, more.top || look.top, look.shoes || more.shoes && Art.kit.pick(SNEAKERS, look.number || 0, 6));
  const size = (more.size || 1) * CROWD_SIZE * (more.older ? 1.16 : 1), real = size * look.size, side = more.flip ? -1 : 1;
  const onPage = spot => spot && [(spot.x - x) * side / real, (spot.y - y) / real];
  const paint = thingOf(look, pose, more), both = pose === "liftWeight", closed = ["breathe", "breatheStand", "rest"].includes(pose);
  if (pose === "stand" && HOLDS.twoHands.includes(more.holds)) pose = "holdBoth";
  if (pose === "stand" && paint) pose = "hold";
  const dress = {};
  dressUp(dress, { hat: more.hat ?? look.hat, over: more.over ?? look.over }, PAGE_TO_CROWD);
  if (pose === "rideBike") crowdBike(brush, x, y, real * side, real, more.still ? 0.6 : t * 6, more.bike || "#4c86c6", false);
  if (pose === "pushCart") drawCart(brush, x + side * (32 * real - CART.handle * (more.size || 1)), y, t, { size: more.size, flip: more.flip, roll: more.still ? 0 : t * 3, ...more.cart });
  People.draw(brush, look, pose, x, y, more.still ? 0.1 : t, {
    ...dress, size, flip: more.flip, awake: 1, gray: more.gray ?? (more.awake === undefined ? 0 : 1 - more.awake), from: more.from, blend: more.blend, ink: more.ink ?? true, socks: more.socks, face: more.face || (closed ? "closed" : ""),
    reach: more.reach && more.reach * side < 0 ? -1 : 1, hand: onPage(more.hand), otherHand: onPage(more.otherHand),
    both, thing: paint && (b => { b.scale(PAGE_TO_CROWD, PAGE_TO_CROWD); b.lineCap = b.lineJoin = "round"; paint(b, t); })
  });
  if (pose === "rideBike") crowdBike(brush, x, y, real * side, real, more.still ? 0.6 : t * 6, "", true);
}

// The same person in a shirt of another color, or with shoes on. Each one is made once.
const changedLooks = {}, SNEAKERS = ["#f4efe6", "#ffd23f", "#ff6b57"];
function changed(look, top, shoes) {
  const key = [look.number, look.style, top, shoes].join();
  return changedLooks[key] = changedLooks[key] || { ...look, top, shoes, colors: {} };
}

function crowdBike(brush, x, y, wide, tall, turn, color, near) {
  brush.save();
  brush.translate(x, y);
  brush.scale(wide * 0.23, tall * 0.23);
  brush.translate(-200, -PAGE_FLOOR - 96);
  brush.lineCap = brush.lineJoin = "round";
  drawBike(brush, turn, color, near);
  brush.restore();
}

// Where a head is in the picture, and how big: { x, y, size, turn }. A head is about 104 * size wide and 132 * size tall, and
// a hat of HATS fits when you paint it at x, y with this size and this turn. more is the same as for drawPerson, and more.t is the time.
//    const head = headSpot("meche", "sit", x, y, { size: 1.6 });
// Nobody was drawn? Then there is no head, and you get null. A founder who is the player is only there as "you", so ask for "you".
// How does it know? It draws the person with a hat that only looks where it is, on a page of one dot.
// That is as much work as drawing them, so ask once for each pose and keep the answer. Please not for everybody in every picture.
// puppet.js has a small headSpot(hero) for a place on the hero page. Only one thing between the brackets? Then that one answers.
const headOnPage = headSpot, ONE_DOT = blankPage(1, 1);
headSpot = function (who, pose, x, y, more = {}) {
  if (pose === undefined) return headOnPage(who);
  let at = null;
  HATS.looking = b => { at = b.getTransform(); };
  ONE_DOT.brush.globalAlpha = 0;
  drawPerson(ONE_DOT.brush, who, pose, x, y, more.t || 0, { ...more, hat: "looking", holds: "", over: "" });
  delete HATS.looking;
  const mirror = at && at.a * at.d < at.b * at.c ? -1 : 1;              // somebody who looks to the left is a mirror picture. Then: first scale(-1, 1), then rotate(turn)
  return at && { x: at.e, y: at.f, size: Math.hypot(at.c, at.d), turn: Math.atan2(at.b, at.a * mirror) };
};

// Where the reaching hand is, so two people can hold hands. more is the same as for drawPerson.
function handSpot(who, pose, x, y, more = {}) {
  const one = puppetOf(who, more), side = more.flip ? -1 : 1, back = more.reach && more.reach * side < 0;
  if (one) {
    const page = (more.size || 1) * HERO_SIZE * (one.size || 64) / PAGE, now = CLASS_POSES[pose] ? CLASS_POSES[pose](0) : {}, [hx, hy] = back ? [106, 272] : now.front || [264, 288];
    return { x: x + side * (hx - 200) * page, y: y + (hy - PAGE_FLOOR) * page };
  }
  const look = lookOf(who) || { size: 1 }, real = (more.size || 1) * CROWD_SIZE * look.size, [hx, hy] = People.handOf(look, pose, back ? -1 : 1);
  return { x: x + side * hx * real, y: y + hy * real };
}
