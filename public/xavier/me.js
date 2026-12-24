// ============================================================
//  ME: the person you make yourself
//
//  A person is one short list of choices, called a look:
//    { skin: 3, hairdo: "braids", hair: 1, smile: "big", ... }
//  The numbers count along the color tables below. This file turns
//  that list into a paper puppet, like Margarita, Vanessa and Vero.
//
//  Try this: change a color, or copy a hairdo and make a new one.
//  Nobody can win or lose a look. Everything is there from the start.
//
//  For the other files:
//    Me.start()  Me.mix()  Me.tidy(look)     a look
//    Me.hero(look, "me-1")                   a hero for drawAnyHero
//    Me.face(b, look, x, y, size)            only the head, for small pictures. x, y is the middle of the face
//    Me.people()  Me.save(look, slot)  Me.remove(slot)  Me.rename(slot, name)
//    Me.now()  Me.choose(slot)               which person is you: 0 to 3
//    Me.look()                               the look of that person, or null when nobody is made yet
//    Me.byUid(uid)                           { look, slot } of one person, wherever they moved to, or null. Every saved person has a uid
// ============================================================

window.Me = (function () {
  const kit = window.HeroKit;
  const { INK, WHITE, SHINE, TAU, mix, dark, light, oval, zigzag, curve, fill, stroke, spot, bend, toy, shade, limb } = kit;

  // ---------- the tables ----------

  const ME = {
    skin:   ["#f0c39c", "#e0a878", "#cf935f", "#b97a4a", "#9a5f38", "#7a4729", "#5e3520"],
    hair:   ["#2a1a1c", "#3a221c", "#1f1720", "#5a3320", "#7c4a26", "#a86a34", "#b9b4b8", "#c2452d", "#17706a", "#d9567a"],
    cover:  ["#17706a", "#d9567a", "#4c86c6", "#7a5bb0", "#f2b134", "#e4572e", "#f4efe6", "#3d3350"],
    top:    ["#e4572e", "#17b890", "#4c86c6", "#2f2a3a", "#f2b134", "#d9567a", "#f4efe6", "#7a5bb0"],
    bottom: ["#2f2a3a", "#3d3350", "#24464f", "#6b2f4e", "#4a4a5a", "#bd7430"],
    shoes:  ["#ff6b57", "#ff8fa3", "#ffd23f", "#f4efe6", "#2f2a3a"],
    mat:    ["#17b890", "#e4572e", "#7a5bb0", "#4c86c6", "#f2b134", "#d9567a"]
  };

  // The light that shines on each hair color, in the same order.
  const HAIR_GLOW = ["#806a78", "#8f6553", "#6d7299", "#a26c48", "#bd8652", "#dba562", "#ebe8ea", "#f0875c", "#4db5a6", "#ff9fbd"];

  const SMILES = ["small", "big", "giggle"];
  const EXTRAS = ["roundGlasses", "squareGlasses", "freckles", "lashes", "mustache", "beard", "hearingAid"];
  const LEGS = ["shoes", "bladeRight", "bladeLeft", "wheels"];
  const TOPS = ["tank", "tee", "long"];
  const BOTTOMS = ["leggings", "pants", "shorts", "skirt"];
  const KINDS = ["girl", "boy"];             // "" is fine, too: then nobody asked

  // Small, middle, tall. Small people have bigger heads and more bounce.
  const SIZE = [62, 70, 80];
  const HEAD = [1.28, 1.22, 1.16];
  const BOUNCE = [0.75, 0.62, 0.55];

  // Three builds: how wide the body is, how thick the arms and the legs are.
  const WIDE = [0.92, 1, 1.16];
  const ARM = [19, 22, 26];
  const LEG = [25, 28, 34];


  // ==========================================================
  //  HAIR BRUSHES
  //  c holds the colors: hair, glow (light), mark (fine lines)
  //  and cloth (hijab, cap, headband, hair ties).
  // ==========================================================

  // Many round curls that grow together. Every curl is x, y, how big.
  function clump(b, color, curls, line = 12) {
    fill(b, INK, () => { for (const [x, y, r] of curls) oval(b, x, y, r + line / 2); });
    fill(b, color, () => { for (const [x, y, r] of curls) oval(b, x, y, r - line / 2); });
  }

  // Curls in a circle, for puffs and big round hair.
  function ring(x, y, wide, tall, howMany, r) {
    const curls = [];
    for (let i = 0; i < howMany; i++) {
      const turn = i / howMany * TAU;
      curls.push([x + Math.cos(turn) * wide, y + Math.sin(turn) * tall, r]);
    }
    return curls;
  }

  // One springy curl line, like the letter C with a tail.
  function coil(b, x, y, r, color, width = 5) {
    stroke(b, color, width, () => {
      b.moveTo(x + r, y + r * 0.5);
      b.bezierCurveTo(x + r * 1.1, y - r * 1.2, x - r * 1.2, y - r * 1.1, x - r, y + r * 0.2);
      b.bezierCurveTo(x - r * 0.7, y + r, x + r * 0.3, y + r * 0.8, x + r * 0.2, y);
    });
  }

  // Tiny curls all over a round shape. They follow the pattern of a sunflower, so no two sit on top of each other.
  function coils(b, x, y, wide, tall, howMany, r, c) {
    for (let i = 0; i < howMany; i++) {
      const far = Math.sqrt((i + 0.5) / howMany), turn = i * 2.4;
      coil(b, x + Math.cos(turn) * wide * far, y + Math.sin(turn) * tall * far, r, i % 3 === 1 ? c.mark : c.glow, r * 0.62);
    }
  }

  // Where you are after walking part of the way along some dots. 0 is the start, 1 is the end.
  function along(dots, part) {
    const legs = dots.length / 2 - 1, spotOn = Math.min(legs - 0.001, part * legs), i = Math.floor(spotOn) * 2, more = spotOn % 1;
    return [dots[i] + (dots[i + 2] - dots[i]) * more, dots[i + 1] + (dots[i + 3] - dots[i + 1]) * more];
  }

  // A real braid: left, right, left, right, every piece lies over the one before.
  function plait(b, dots, wide, pieces, c) {
    for (let i = 0; i < pieces; i++) {
      const side = i % 2 ? 1 : -1, thin = 1 - 0.3 * i / pieces, w = wide * thin;
      const [x, y] = along(dots, i / (pieces - 1));
      const leaf = (more, less) => b.ellipse(x + side * w * 0.3, y, w * 0.68 * more, w * 0.44 * less, side * -0.62, 0, TAU);
      toy(b, c.hair, () => leaf(1, 1), () => stroke(b, c.glow, 4.5, () => {
        b.moveTo(x + side * w * 0.72, y - w * 0.36);
        b.quadraticCurveTo(x + side * w * 0.3, y - w * 0.22, x + side * w * 0.02, y + w * 0.16);
      }), 8);
    }
    const [x, y] = along(dots, 1), end = wide * 0.7;
    toy(b, c.hair, () => {                                     // the loose end, like a paint brush
      b.moveTo(x - end * 0.5, y + end * 0.4);
      b.quadraticCurveTo(x - end * 0.9, y + end * 1.5, x - end * 0.1, y + end * 2.2);
      b.quadraticCurveTo(x + end * 0.9, y + end * 1.4, x + end * 0.5, y + end * 0.4);
      b.closePath();
    }, null, 8);
    toy(b, c.cloth, () => kit.roundBox(b, x - end * 0.62, y + end * 0.15, end * 1.24, end * 0.62, end * 0.28), null, 7);
  }

  // A row braided close to the head. The skin shows between the rows.
  function braidRow(b, dots, wide, c) {
    bend(b, dots, wide + 5, INK);
    bend(b, dots, wide, c.hair);
    for (let i = 0; i < 9; i++) {
      const [x, y] = along(dots, i / 9), side = i % 2 ? 1 : -1;
      b.save();
      b.translate(x, y);
      b.rotate(Math.atan2(dots[5] - dots[1], dots[4] - dots[0]) + side * 0.7);
      spot(b, 0, side * wide * 0.17, wide * 0.42, wide * 0.17, c.glow);
      b.restore();
    }
  }

  // One loc: a soft rope with a round tip.
  function loc(b, dots, wide, c, bead) {
    stroke(b, INK, wide + 9, () => curve(b, dots));
    stroke(b, c.hair, wide, () => curve(b, dots));
    b.save();
    b.lineCap = "butt";
    b.setLineDash([2.5, 7.5]);
    stroke(b, c.mark, wide * 0.8, () => curve(b, dots));       // the twist, all the way down
    b.restore();
    b.save();
    b.translate(-wide * 0.2, 0);
    stroke(b, c.glow, wide * 0.2, () => curve(b, dots));
    b.restore();
    if (!bead) return;
    const [x, y] = along(dots, 0.86);
    toy(b, "#ffd23f", () => kit.roundBox(b, x - wide * 0.62, y - 5, wide * 1.24, 10, 3), null, 5);
  }

  // Smooth hair, combed back from the face. Puffs, braids, tails and buns all start with it.
  // edge is how thick the line at the forehead is.
  function combed(b, c, details, edge = 12) {
    const top = () => {
      b.moveTo(155, 126);
      b.bezierCurveTo(136, 44, 188, 34, 214, 36);
      b.bezierCurveTo(256, 38, 274, 72, 267, 114);
    };
    toy(b, c.hair, () => {
      top();
      b.bezierCurveTo(259, 92, 246, 76, 218, 72);
      b.bezierCurveTo(190, 74, 172, 92, 169, 124);
      b.closePath();
    }, details, edge);
    stroke(b, INK, 12, top);
  }


  // Very short hair, so you see the skin through it. Shaved heads have only this, and a fade has it on the sides.
  function buzzed(b, c) {
    const short = mix(c.skin, c.hair, 0.68);
    b.save();
    b.beginPath();
    kit.faceShape(b);
    b.clip();
    fill(b, short, () => {
      b.moveTo(150, 128);
      b.lineTo(150, 40);
      b.lineTo(270, 40);
      b.lineTo(270, 104);
      b.quadraticCurveTo(256, 100, 254, 86);
      b.quadraticCurveTo(222, 74, 186, 84);
      b.quadraticCurveTo(180, 104, 172, 108);
      b.lineTo(171, 128);
      b.closePath();
    });
    for (let i = 0; i < 60; i++) {                         // tiny hairs
      const x = 160 + (i * 37) % 104, y = 60 + (i * 23) % 24 + Math.abs(x - 214) * 0.12;
      if (y < 82) spot(b, x, y, 1.6, 1.6, c.hair);
    }
    bend(b, [176, 76, 190, 66, 206, 63], 7, mix(short, c.glow, 0.6));
    b.restore();
    b.save();                                              // ink the edge again, but only up here. A beard may grow below
    b.beginPath();
    b.rect(130, 20, 160, 108);
    b.clip();
    stroke(b, INK, kit.LINE, () => kit.faceShape(b));
    b.restore();
  }

  // Curls that sit close together on top of the head.
  function topCurls(b, c, curls) {
    clump(b, c.hair, curls);
    for (const [x, y, r] of curls) coil(b, x - 1, y - 1, r * 0.5, c.glow, 5);
  }


  // ==========================================================
  //  HAIRDOS
  //  pin: where the swinging part is held. swing: the part that
  //  flies behind you. behind and front: in back of the face and
  //  in front of it. Leave out what you do not need.
  //  None of them is the hairdo of a founder. Those are theirs!
  // ==========================================================

  const HAIRDOS = {

    short: {
      behind(b, c) { toy(b, c.hair, () => oval(b, 200, 100, 57, 55), () => shade(b, 190, 90, 58, 56)); },
      front(b, c) {
        toy(b, c.hair, () => {
          b.moveTo(156, 128);
          b.bezierCurveTo(136, 88, 142, 52, 176, 42);
          b.quadraticCurveTo(190, 22, 212, 32);
          b.quadraticCurveTo(238, 16, 256, 40);
          b.quadraticCurveTo(284, 52, 268, 98);
          b.quadraticCurveTo(262, 80, 246, 76);
          b.quadraticCurveTo(232, 88, 214, 78);
          b.quadraticCurveTo(200, 94, 182, 86);
          b.quadraticCurveTo(170, 100, 171, 126);
          b.closePath();
        }, () => {
          bend(b, [162, 92, 168, 62, 196, 48], 9, c.glow);
          bend(b, [204, 66, 212, 48, 234, 40], 8, c.glow);
          bend(b, [184, 82, 190, 66, 206, 58], 5, c.mark);
          bend(b, [216, 74, 228, 58, 252, 54], 5, c.mark);
        });
      }
    },

    // Short curls. The sides are shorter than the top.
    crop: {
      behind(b, c) { toy(b, c.hair, () => oval(b, 200, 100, 56, 54), () => shade(b, 190, 90, 57, 55)); },
      front(b, c) {
        topCurls(b, c, [[161, 112, 13], [158, 92, 16], [164, 70, 18], [182, 53, 19], [206, 45, 19], [230, 49, 19], [250, 63, 17], [262, 82, 13],
                        [186, 72, 15], [210, 66, 15], [234, 71, 14]]);
      }
    },

    // Curls on top, and almost nothing on the sides.
    fade: {
      front(b, c) {
        buzzed(b, c);
        topCurls(b, c, [[174, 62, 15], [190, 46, 17], [212, 40, 18], [235, 44, 17], [253, 58, 15], [196, 66, 14], [218, 61, 15], [240, 66, 14]]);
      }
    },

    // Short twists that fall to all sides.
    twists: {
      front(b, c) {
        buzzed(b, c);
        for (const dots of [[196, 50, 172, 44, 162, 72], [204, 46, 184, 30, 172, 56], [222, 46, 246, 26, 262, 54], [230, 50, 262, 44, 268, 76],
                            [208, 48, 194, 52, 190, 80], [226, 50, 244, 54, 248, 80], [216, 46, 214, 58, 216, 80]]) loc(b, dots, 14, c);
      }
    },

    // Combed over to one side, with a line where it starts.
    sidePart: {
      behind(b, c) { toy(b, c.hair, () => oval(b, 200, 101, 56, 54), () => shade(b, 190, 91, 57, 55)); },
      front(b, c) {
        toy(b, c.hair, () => {                                 // the small side
          b.moveTo(157, 126);
          b.bezierCurveTo(140, 88, 150, 54, 188, 46);
          b.quadraticCurveTo(180, 78, 171, 124);
          b.closePath();
        }, () => bend(b, [162, 104, 158, 80, 172, 62], 7, c.glow));
        toy(b, c.hair, () => {                                 // the big side: a wave over the forehead
          b.moveTo(182, 72);
          b.bezierCurveTo(178, 26, 232, 14, 258, 36);
          b.bezierCurveTo(282, 50, 278, 80, 267, 104);
          b.quadraticCurveTo(262, 84, 246, 80);
          b.quadraticCurveTo(210, 86, 182, 72);
          b.closePath();
        }, () => {
          bend(b, [192, 58, 204, 34, 238, 34], 8, c.glow);
          bend(b, [196, 70, 226, 74, 262, 56], 5, c.mark);
          bend(b, [214, 60, 238, 60, 258, 46], 5, c.mark);
        });
      }
    },

    // A stripe that stands up, from the back to the front.
    mohawk: {
      front(b, c) {
        buzzed(b, c);
        toy(b, c.hair, () => {
          zigzag(b, [178, 80, 156, 52, 178, 54, 168, 24, 196, 44, 200, 14, 218, 42, 232, 18, 238, 48, 258, 36, 246, 80]);
          b.quadraticCurveTo(212, 70, 178, 80);
          b.closePath();
        }, () => {
          bend(b, [190, 62, 182, 50, 178, 38], 7, c.glow);
          bend(b, [212, 58, 206, 44, 204, 28], 7, c.glow);
          bend(b, [234, 60, 232, 46, 233, 32], 6, c.mark);
        });
        for (let x = 184; x < 246; x += 8) bend(b, [x, 66, x + 1, 74, x, 82 - Math.abs(x - 212) * 0.1], 6, c.hair);      // it grows out of the short hair, so there is no line under it
      }
    },

    curls: {
      pin: { x: 178, y: 110 },
      swing(b, c) {
        clump(b, c.hair, [[150, 126, 22], [142, 152, 20], [164, 156, 19], [186, 148, 22], [178, 130, 26]]);
        for (const [x, y] of [[148, 128], [142, 154], [165, 157]]) coil(b, x, y, 9, c.glow);
      },
      behind(b, c) { clump(b, c.hair, [...ring(204, 96, 56, 52, 11, 23), [204, 96, 50]]); },
      front(b, c) {
        const curls = [[158, 120, 18], [150, 94, 21], [160, 68, 22], [182, 50, 22], [210, 42, 22], [238, 50, 21], [258, 70, 20], [267, 94, 16],
                       [182, 72, 17], [208, 66, 18], [234, 72, 16]];
        clump(b, c.hair, curls);
        for (const [x, y, r] of curls) {
          coil(b, x - 1, y - 1, r * 0.5, c.glow, 5);
          stroke(b, c.mark, 4, () => b.arc(x, y, r - 7, 0.1, 1.5));
        }
      }
    },

    puffs: {
      front(b, c) {
        for (const [x, y] of [[148, 42], [262, 40]]) {
          clump(b, c.hair, [...ring(x, y, 25, 24, 10, 15), [x, y, 30]]);
          coils(b, x, y, 31, 30, 15, 6.5, c);
        }
        combed(b, c, () => {
          bend(b, [166, 104, 160, 78, 166, 62], 6, c.glow);
          bend(b, [184, 84, 176, 68, 176, 56], 6, c.glow);
          bend(b, [240, 78, 250, 64, 250, 54], 6, c.glow);
          bend(b, [258, 90, 264, 76, 260, 62], 6, c.glow);
          bend(b, [204, 74, 196, 62, 190, 52], 4, c.mark);
          bend(b, [226, 74, 236, 62, 238, 52], 4, c.mark);
          bend(b, [217, 76, 212, 56, 210, 34], 5, c.skin);     // the part down the middle
        });
        for (const [x, y, lean] of [[168, 60, -0.75], [249, 58, 0.75]]) toy(b, c.cloth, () => b.ellipse(x, y, 15, 7.5, lean, 0, TAU), null, 7);
      }
    },

    braids: {
      pin: { x: 168, y: 118 },
      swing(b, c) { plait(b, [170, 124, 146, 158, 136, 200, 138, 236], 29, 10, c); },
      behind(b, c) {
        toy(b, c.hair, () => oval(b, 203, 98, 61, 57), () => shade(b, 190, 88, 62, 58));
        plait(b, [258, 128, 274, 154, 280, 184, 276, 212], 25, 9, c);
      },
      front(b, c) {
        combed(b, { ...c, hair: c.skin }, () => {
          for (const row of [[166, 122, 146, 90, 162, 50], [178, 94, 162, 68, 182, 36], [197, 80, 190, 56, 202, 30], [218, 76, 220, 54, 220, 30], [239, 80, 246, 58, 238, 34], [256, 94, 266, 74, 256, 48]]) braidRow(b, row, 12, c);
        }, 2);                                                 // a thin line at the forehead. A thick one looks like a hat
      }
    },

    long: {
      pin: { x: 178, y: 100 },
      swing(b, c) {
        toy(b, c.hair, () => {
          b.moveTo(216, 76);
          b.bezierCurveTo(138, 60, 134, 120, 134, 166);
          b.quadraticCurveTo(136, 212, 118, 240);
          b.quadraticCurveTo(130, 254, 152, 252);
          b.quadraticCurveTo(176, 260, 194, 250);
          b.quadraticCurveTo(212, 196, 216, 130);
          b.closePath();
        }, () => {
          bend(b, [154, 100, 148, 170, 150, 214, 138, 250], 9, c.glow);
          bend(b, [174, 120, 170, 190, 168, 220, 162, 254], 5, c.mark);
        });
      },
      behind(b, c) {
        toy(b, c.hair, () => oval(b, 208, 106, 64, 64), () => shade(b, 194, 94, 66, 66));
      },
      front(b, c) {
        toy(b, c.hair, () => {                                 // straight bangs and two short sides
          b.moveTo(142, 180);
          b.bezierCurveTo(128, 60, 164, 34, 210, 34);
          b.bezierCurveTo(264, 34, 284, 74, 276, 172);
          b.lineTo(255, 176);
          b.lineTo(258, 94);
          b.quadraticCurveTo(216, 86, 177, 98);
          b.lineTo(175, 188);
          b.closePath();
        }, () => {
          bend(b, [152, 84, 172, 60, 214, 54, 250, 60, 266, 78], 9, c.glow);
          for (const row of [[196, 94, 198, 76], [218, 92, 218, 74], [240, 92, 236, 76]]) bend(b, row, 4.5, c.mark);
          bend(b, [158, 110, 157, 140, 158, 184], 7, c.glow);
          bend(b, [268, 100, 268, 130, 266, 172], 5, c.glow);
        });
      }
    },

    waves: {
      pin: { x: 178, y: 110 },
      swing(b, c) {
        toy(b, c.hair, () => {
          b.moveTo(206, 90);
          b.bezierCurveTo(138, 80, 124, 120, 132, 152);
          b.bezierCurveTo(140, 176, 116, 190, 124, 216);
          b.quadraticCurveTo(150, 236, 190, 214);
          b.lineTo(210, 130);
          b.closePath();
        }, () => bend(b, [150, 110, 142, 146, 150, 176, 136, 214], 8, c.glow));
      },
      behind(b, c) { toy(b, c.hair, () => oval(b, 206, 104, 68, 66), () => shade(b, 192, 92, 68, 66)); },
      front(b, c) {
        toy(b, c.hair, () => {                                 // the small side
          b.moveTo(230, 44);
          b.bezierCurveTo(280, 40, 292, 86, 280, 118);
          b.bezierCurveTo(272, 142, 300, 156, 288, 192);
          b.quadraticCurveTo(272, 206, 256, 194);
          b.bezierCurveTo(272, 168, 248, 150, 258, 122);
          b.bezierCurveTo(264, 96, 250, 74, 230, 44);
          b.closePath();
        }, () => {
          bend(b, [252, 60, 276, 84, 268, 120, 272, 150, 280, 168, 272, 194], 8, c.glow);
        });
        toy(b, c.hair, () => {                                 // the big side, over the shoulder
          b.moveTo(238, 48);
          b.bezierCurveTo(222, 20, 142, 22, 136, 86);
          b.bezierCurveTo(134, 116, 152, 128, 138, 154);
          b.bezierCurveTo(122, 180, 138, 196, 130, 222);
          b.quadraticCurveTo(152, 244, 178, 224);
          b.bezierCurveTo(190, 196, 164, 184, 174, 156);
          b.bezierCurveTo(184, 132, 164, 118, 178, 98);
          b.bezierCurveTo(196, 82, 226, 78, 238, 48);
          b.closePath();
        }, () => {
          bend(b, [222, 44, 168, 40, 152, 90, 162, 124, 154, 156, 144, 186, 156, 206, 148, 230], 9, c.glow);
          bend(b, [226, 58, 186, 62, 166, 92, 172, 126, 160, 160, 162, 186, 168, 220], 5, c.mark);
        });
      }
    },

    tail: {
      pin: { x: 186, y: 56 },
      swing(b, c) {                                            // up like a fountain, then down in a curl
        toy(b, c.hair, () => {
          b.moveTo(200, 60);
          b.bezierCurveTo(214, 14, 182, -14, 142, -4);
          b.bezierCurveTo(98, 8, 82, 50, 100, 86);
          b.bezierCurveTo(104, 104, 90, 112, 78, 108);
          b.bezierCurveTo(92, 136, 134, 130, 138, 98);
          b.bezierCurveTo(140, 72, 136, 50, 158, 46);
          b.quadraticCurveTo(170, 46, 174, 66);
          b.closePath();
        }, () => {
          bend(b, [186, 36, 178, 6, 128, 6, 106, 42, 112, 82, 122, 104, 104, 118], 10, c.glow);
          bend(b, [178, 44, 166, 18, 134, 26, 122, 58, 128, 96], 5, c.mark);
        });
      },
      behind(b, c) { toy(b, c.hair, () => oval(b, 200, 98, 59, 57), () => shade(b, 190, 88, 60, 58)); },
      front(b, c) {
        combed(b, c, () => {
          bend(b, [164, 108, 158, 80, 172, 50], 7, c.glow);
          bend(b, [196, 78, 184, 66, 182, 48], 6, c.glow);
          bend(b, [236, 78, 220, 60, 194, 48], 7, c.glow);
          bend(b, [216, 74, 202, 62, 188, 48], 4, c.mark);
          bend(b, [260, 94, 244, 64, 206, 44], 4, c.mark);
        });
        toy(b, c.cloth, () => b.ellipse(186, 40, 20, 10, -0.35, 0, TAU), null, 8);
      }
    },

    bun: {
      front(b, c) {
        toy(b, c.hair, () => oval(b, 196, 20, 32, 29), () => {
          shade(b, 188, 12, 32, 30);
          bend(b, [172, 22, 182, -2, 208, 0, 220, 16], 7, c.glow);
          bend(b, [180, 34, 178, 14, 202, 10, 210, 26, 194, 32], 6, c.glow);
          bend(b, [172, 34, 196, 48, 222, 32], 5, c.mark);
        });
        combed(b, c, () => {
          bend(b, [164, 108, 158, 76, 180, 52], 7, c.glow);
          bend(b, [198, 78, 190, 64, 192, 48], 6, c.glow);
          bend(b, [240, 80, 226, 62, 206, 48], 7, c.glow);
          bend(b, [218, 74, 206, 62, 198, 48], 4, c.mark);
          bend(b, [260, 96, 250, 68, 216, 46], 4, c.mark);
        });
        toy(b, c.cloth, () => b.ellipse(198, 45, 21, 8, -0.06, 0, TAU), null, 8);
        for (const lock of [[166, 112, 156, 134, 168, 158], [264, 104, 272, 124, 264, 142]]) {   // two loose locks
          bend(b, lock, 15, INK);
          bend(b, lock, 6, c.hair);
        }
      },
      behind(b, c) { toy(b, c.hair, () => oval(b, 200, 98, 59, 57), () => shade(b, 190, 88, 60, 58)); }
    },

    locs: {
      pin: { x: 176, y: 106 },
      swing(b, c) {
        loc(b, [190, 96, 152, 130, 140, 180, 126, 222], 15, c);
        loc(b, [196, 100, 168, 140, 160, 190, 150, 240], 15, c, true);
        loc(b, [204, 104, 186, 150, 182, 196, 176, 236], 15, c);
      },
      behind(b, c) {
        toy(b, c.hair, () => oval(b, 204, 98, 61, 58));
        loc(b, [250, 70, 280, 100, 272, 140, 276, 176], 14, c);
      },
      front(b, c) {
        loc(b, [204, 44, 262, 46, 270, 90, 268, 134], 15, c, true);
        loc(b, [200, 46, 244, 54, 252, 74, 256, 92], 15, c);
        loc(b, [198, 50, 146, 60, 142, 120, 136, 176], 15, c);
        loc(b, [200, 50, 160, 66, 156, 130, 150, 200], 15, c, true);
        loc(b, [204, 52, 182, 70, 172, 120, 168, 174], 15, c);
        loc(b, [212, 46, 236, 54, 238, 70, 232, 86], 15, c);
        loc(b, [206, 48, 212, 62, 204, 76, 194, 90], 15, c);
      }
    },

    shaved: {
      front(b, c) {
        buzzed(b, c);
      }
    },

    // ---------- covers ----------

    hijab: {
      cover: true, pin: { x: 172, y: 160 },
      swing(b, c) {                                            // the long end, down the back
        toy(b, c.cloth, () => {
          b.moveTo(196, 140);
          b.bezierCurveTo(156, 150, 146, 190, 128, 232);
          b.quadraticCurveTo(146, 250, 160, 240);
          b.quadraticCurveTo(178, 250, 192, 238);
          b.lineTo(208, 170);
          b.closePath();
        }, () => {
          bend(b, [176, 164, 160, 196, 148, 246], 6, c.clothGlow);
          bend(b, [190, 170, 176, 210, 172, 248], 5, c.clothDark);
        });
      },
      behind(b, c) { toy(b, c.cloth, () => oval(b, 206, 110, 64, 70)); },
      front(b, c) {
        if (!c.piece) toy(b, c.cloth, () => {                  // over the chest and one shoulder. With an LSP shirt it is tucked in, or nobody could see the shirt
          b.moveTo(166, 188);
          b.quadraticCurveTo(138, 196, 142, 214);
          b.quadraticCurveTo(168, 244, 208, 246);
          b.quadraticCurveTo(240, 244, 252, 220);
          b.quadraticCurveTo(258, 204, 252, 188);
          b.closePath();
        }, () => {
          kit.shadeSide(b, 230);
          bend(b, [250, 184, 214, 208, 152, 210], 6, c.clothGlow);
          bend(b, [254, 200, 226, 226, 176, 230], 5, c.clothDark);
          bend(b, [240, 216, 222, 236, 204, 240], 5, c.clothDark);
        });
        stroke(b, c.clothDark, 18, () => b.arc(211, 112, 47, Math.PI * 1.06, Math.PI * 1.94));   // a small cap under the cloth
        const outside = () => {
          b.moveTo(210, 30);
          b.bezierCurveTo(270, 30, 288, 88, 275, 142);
          b.bezierCurveTo(266, 184, 240, 206, 206, 204);
          b.bezierCurveTo(164, 202, 143, 172, 141, 124);
          b.bezierCurveTo(137, 64, 162, 30, 210, 30);
          b.closePath();
        };
        const opening = () => {                                // drawn the other way around, so it becomes a hole
          b.moveTo(257, 110);
          b.bezierCurveTo(257, 48, 165, 48, 165, 110);
          b.bezierCurveTo(165, 149, 186, 171, 212, 171);
          b.bezierCurveTo(238, 171, 257, 149, 257, 110);
          b.closePath();
        };
        b.save();
        fill(b, c.cloth, () => { outside(); opening(); });
        b.clip();
        shade(b, 192, 104, 74, 94);
        bend(b, [152, 104, 158, 56, 204, 42], 9, c.clothGlow);
        bend(b, [152, 130, 158, 170, 200, 190], 6, c.clothGlow);
        bend(b, [266, 84, 274, 130, 252, 172, 214, 192], 5, c.clothDark);
        bend(b, [226, 42, 262, 58, 268, 104], 5, c.clothDark);
        bend(b, [146, 144, 164, 182, 190, 199], 4, c.clothDark);
        b.restore();
        stroke(b, INK, kit.LINE, outside);
        stroke(b, INK, 7, opening);
      }
    },

    cap: {
      cover: true,
      behind(b, c) {
        if (c.boy) return toy(b, c.hair, () => oval(b, 196, 104, 52, 50), () => shade(b, 188, 94, 53, 51));      // short in the neck
        toy(b, c.hair, () => {
          b.moveTo(160, 76);
          b.bezierCurveTo(136, 100, 144, 130, 138, 152);
          b.quadraticCurveTo(152, 158, 164, 150);
          b.quadraticCurveTo(168, 164, 182, 160);
          b.lineTo(200, 90);
          b.closePath();
        }, () => bend(b, [156, 100, 152, 126, 154, 150], 7, c.glow));
      },
      front(b, c) {
        toy(b, c.hair, () => {
          b.moveTo(158, 84);
          b.lineTo(192, 82);
          b.quadraticCurveTo(176, 100, 172, 124);
          b.quadraticCurveTo(160, 126, 157, 112);
          b.closePath();
        }, () => bend(b, [170, 92, 165, 104, 165, 118], 5, c.glow), 9);
        toy(b, c.cloth, () => {
          b.moveTo(148, 100);
          b.bezierCurveTo(138, 44, 176, 26, 212, 28);
          b.bezierCurveTo(254, 30, 272, 58, 268, 88);
          b.quadraticCurveTo(206, 74, 148, 100);
          b.closePath();
        }, () => {
          shade(b, 192, 62, 62, 54);
          bend(b, [214, 28, 206, 52, 208, 84], 4.5, c.clothDark);
          bend(b, [214, 28, 172, 44, 166, 92], 4.5, c.clothDark);
          bend(b, [160, 72, 168, 50, 188, 42], 8, c.clothGlow);
        });
        toy(b, c.clothDark, () => oval(b, 212, 28, 8, 5), null, 7);
        toy(b, c.cloth, () => {                                // the brim
          b.moveTo(200, 84);
          b.quadraticCurveTo(258, 62, 304, 86);
          b.quadraticCurveTo(314, 98, 298, 102);
          b.quadraticCurveTo(262, 88, 208, 100);
          b.quadraticCurveTo(198, 96, 200, 84);
          b.closePath();
        }, () => {
          bend(b, [204, 98, 262, 86, 316, 102], 9, c.clothDark);
          bend(b, [226, 80, 262, 74, 296, 84], 4, c.clothGlow);
        });
      }
    },

    headband: {
      cover: true,
      behind(b, c) {
        clump(b, c.hair, [...ring(202, 84, 62, 56, 14, 20), [202, 84, 56]]);
        coils(b, 200, 78, 72, 66, 54, 6.5, c);
      },
      front(b, c) {
        const curls = [[164, 74, 18], [184, 58, 19], [208, 52, 19], [232, 56, 18], [252, 72, 17]];
        fill(b, c.hair, () => { for (const [x, y, r] of curls) oval(b, x, y, r); });
        for (const [x, y] of curls) { coil(b, x - 6, y - 6, 6.5, c.glow, 4); coil(b, x + 8, y - 12, 6.5, c.mark, 4); }
        toy(b, c.cloth, () => {
          b.moveTo(149, 98);
          b.bezierCurveTo(168, 54, 254, 46, 271, 84);
          b.lineTo(265, 108);
          b.bezierCurveTo(244, 80, 190, 84, 164, 124);
          b.quadraticCurveTo(150, 118, 149, 98);
          b.closePath();
        }, () => {
          bend(b, [158, 102, 184, 66, 242, 62, 268, 90], 5, c.clothGlow);
          bend(b, [162, 114, 190, 80, 240, 78, 266, 102], 4, c.clothDark);
        });
      }
    }
  };


  // ==========================================================
  //  THE FACE: smiles, glasses, freckles, beards
  // ==========================================================

  const SHORT_HAIR = ["shaved", "short", "crop", "fade", "twists", "sidePart", "mohawk"];

  function paintMouth(b, look, c) {
    const has = extra => look.extras.includes(extra);
    b.save();
    if (look.hairdo === "hijab") b.translate(0, -4);           // the cloth goes under the chin, so make room
    if (has("freckles")) {
      for (const [x, y] of [[176, 132], [186, 137], [180, 145], [240, 132], [249, 136], [243, 144]]) spot(b, x, y, 2.6, 2.4, mix(c.skin, look.skin < 4 ? "#8a3f1c" : "#2a120c", 0.6));
    }
    if (has("beard")) paintBeard(b, c, SHORT_HAIR.includes(look.hairdo) ? 150 : 130);
    if (look.smile === "big") kit.bigSmile(b, 23);
    if (look.smile === "small") {
      if (c.deepSkin) bend(b, [202, 152, 218, 163, 234, 152], 7, light(c.skin, 0.28));        // a lighter lip, so the smile shows on dark skin
      kit.smile(b, 218, 148, 16, 5);
    }
    if (look.smile === "giggle") {
      kit.laugh(b, 218, 141, 23, 28, () => {                   // two teeth with a gap
        for (const x of [205, 220]) fill(b, WHITE, () => kit.roundBox(b, x, 138, 12, 15, 3));
      });
    }
    if (has("mustache")) paintMustache(b, c);
    b.restore();
    if (has("roundGlasses")) paintGlasses(b, (x, wide) => oval(b, x, 117, wide));
    if (has("squareGlasses")) paintGlasses(b, (x, wide) => kit.roundBox(b, x - wide, 99, wide * 2, 35, 8));
  }

  // It grows along the jaw and under the mouth. The cheeks stay free, so you can still see a smile.
  // top: how high up it starts next to your ears. With very short hair it starts lower, so some skin shows in between.
  function paintBeard(b, c, top) {
    const low = top > 140, left = low ? 164 : 158, right = low ? 256 : 262;
    toy(b, c.beard, () => {
      b.moveTo(left, top);
      b.bezierCurveTo(left - 1, low ? 162 : 156, 164, 172, 175, 179);      // down the jaw, then four soft tufts
      b.quadraticCurveTo(180, 192, 193, 185);
      b.quadraticCurveTo(202, 200, 214, 190);
      b.quadraticCurveTo(227, 199, 235, 184);
      b.quadraticCurveTo(247, 188, 249, 175);
      b.bezierCurveTo(258, 168, right + 1, low ? 160 : 152, right, top);
      b.quadraticCurveTo(253, top + 4, 251, low ? 156 : 142);
      b.quadraticCurveTo(247, low ? 163 : 160, 232, 162);
      b.quadraticCurveTo(218, 158, 204, 162);
      b.quadraticCurveTo(180, 162, 172, low ? 156 : 142);
      b.quadraticCurveTo(168, top + 2, left, top);
      b.closePath();
    }, () => {
      bend(b, [low ? 171 : 168, low ? 160 : 146, 172, 166, 182, 180], 6, c.glow);
      bend(b, [197, 169, 200, 180, 206, 188], 5, c.glow);
      bend(b, [224, 168, 226, 178, 223, 189], 5, c.glow);
      bend(b, [251, low ? 160 : 148, 250, 166, 241, 178], 5, c.glow);
    }, 9);
  }

  function paintMustache(b, c) {
    b.translate(219 * 0.16, 133 * 0.16 - 3);                   // a bit smaller, right under the nose
    b.scale(0.84, 0.84);
    toy(b, c.hair, () => {
      b.moveTo(219, 137);
      b.quadraticCurveTo(208, 128, 194, 140);
      b.quadraticCurveTo(188, 146, 180, 142);
      b.quadraticCurveTo(190, 158, 219, 147);
      b.quadraticCurveTo(246, 157, 254, 140);
      b.quadraticCurveTo(248, 145, 243, 139);
      b.quadraticCurveTo(230, 128, 219, 137);
      b.closePath();
    }, () => bend(b, [194, 146, 206, 138, 218, 140], 4, c.glow), 7);
  }

  function paintGlasses(b, lens) {
    for (const [x, wide] of [[196, 21], [241, 19]]) {
      stroke(b, INK, 9, () => lens(x, wide));
      stroke(b, "#7d74cf", 3.5, () => lens(x, wide));
      bend(b, [x + wide * 0.35, 104, x + wide * 0.62, 113], 4, SHINE);
    }
    bend(b, [174, 113, 160, 111], 7, INK);
  }

  // A small bright helper behind the ear. The hair is tucked away, so you can see it.
  // With a hijab the ear is under the cloth, and only the hook peeks out.
  function paintHearingAid(b, look, c) {
    const hidden = look.hairdo === "hijab", teal = look.hair === 8 && !hidden || look.cover === 0 && HAIRDOS[look.hairdo].cover;
    const hook = hidden ? [170, 102, 160, 112, 163, 128] : [160, 104, 150, 112, 152, 128];
    if (!hidden) kit.ear(b, c.skin);
    bend(b, hook, 17, INK);
    bend(b, hook, 9, teal ? "#ff8fa3" : "#4fd1c0");            // next to teal it is pink
    if (!hidden) bend(b, [160, 105, 170, 112, 167, 126], 4, "#e8fffb");
  }


  // ==========================================================
  //  ARMS, LEGS, CLOTHES
  // ==========================================================

  function paintArm(look, c) {
    const thick = ARM[look.build], dots = [240, 206, 270, 236, 262, 284], long = look.top === "long";
    return b => {
      limb(b, dots, thick, long ? c.top : c.layer || c.skin);
      if (look.top === "tee") paintSleeve(b, thick / 2 + 5, c);
      if (long || c.layer) bend(b, [253, 270, 271, 272], 6, long ? c.trim : dark(c.layer));
      if (c.piece && c.piece.arm) c.piece.arm(b, dots, thick);
      kit.hand(b, 262, 288, 17, c.skin);
    };
  }

  // The short sleeve of a tee. It ends above the elbow. wide is half of it.
  function paintSleeve(b, wide, c) {
    toy(b, c.top, () => {
      b.moveTo(240 - wide, 208);
      b.arc(240, 206, wide, Math.PI, Math.PI * 1.75);
      b.quadraticCurveTo(250 + wide, 208, 256 + wide, 224);
      b.lineTo(252 - wide, 239);
      b.closePath();
    }, () => {
      bend(b, [250 - wide, 234, 256 + wide, 219], 6, c.trim);  // the hem
    }, 11);
  }

  function paintLeg(look, c) {
    const thick = legThick(look, c), dots = [220, 292, 226, 322, 220, 356], covered = look.bottom === "leggings" || look.bottom === "pants";
    return b => {
      limb(b, dots, covered ? thick : thick - 5, covered ? c.bottom : c.skin);
      if (look.bottom === "pants" && !c.legs) pantsLeg(b, dots, thick, c);
      if (c.legs && c.legs.leg) c.legs.leg(b, dots, thick);
      if (look.bottom === "shorts") {
        const wide = thick / 2 + 7;
        toy(b, c.bottom, () => { zigzag(b, [222 - wide, 284, 222 + wide, 284, 227 + wide, 314, 218 - wide, 314]); b.closePath(); },
          () => { bend(b, [190, 309, 256, 309], 4, c.bottomGlow); kit.shadeSide(b, 230); }, 10);
      }
      kit.shoe(b, 220, c.shoes, WHITE);
    };
  }

  // Pants get wider below the knee, and they end in a hem.
  function pantsLeg(b, dots, thick, c) {
    const [, , kneeX, kneeY, footX, footY] = dots, long = Math.hypot(footX - kneeX, footY - kneeY) || 1;
    b.save();
    b.translate(footX, footY);
    b.rotate(Math.atan2(footY - kneeY, footX - kneeX));        // now the foot is at 0, and the knee is to the left
    toy(b, c.bottom, () => { zigzag(b, [-long * 0.6, -thick / 2 + 1, -14, -thick / 2 - 5, -14, thick / 2 + 5, -long * 0.6, thick / 2 - 1]); }, () => bend(b, [-20, -thick / 2 - 6, -20, thick / 2 + 6], 5, c.bottomGlow), 10);
    b.restore();
  }

  // Joggers and pants are wider than a leg.
  const legThick = (look, c) => LEG[look.build] + (c.legs ? c.legs.loose || 0 : look.bottom === "pants" ? 8 : 0);

  function paintBody(look, c) {
    const x = place => 202 + (place - 202) * WIDE[look.build];
    const boy = look.kind === "boy", waist = boy ? 3 : 0, wider = boy ? 5 : 0;                   // a boy has straight sides and wider shoulders
    const low = look.bottom === "shorts" && look.legs !== "wheels" ? 294 : 306;                // shorts end higher, so your legs show
    return b => {
      toy(b, c.skin, () => kit.roundBox(b, 184, 160, 34, 44, 12), () => kit.shadeSide(b, 204), 10);   // neck
      toy(b, look.top === "tank" ? c.layer || c.skin : c.top, () => {
        b.moveTo(x(158 - wider), 206);
        b.quadraticCurveTo(x(162 - wider), 188, x(184), 186);
        b.quadraticCurveTo(202, 200, x(220), 186);
        b.quadraticCurveTo(x(242 + wider), 188, x(246 + wider), 206);
        b.quadraticCurveTo(x(240 + waist * 3), 250, x(246), low);
        b.quadraticCurveTo(202, low + 16, x(158), low);
        b.quadraticCurveTo(x(166 - waist * 3), 250, x(158 - wider), 206);
        b.closePath();
      }, () => {
        if (look.top === "tank") paintTank(b, c, x);
        else bend(b, [x(182), 187, 202, 203, x(222), 187], 9, c.trim);
        fill(b, c.bottom, () => b.rect(120, 268, 170, 60));
        bend(b, [x(150), 270, 202, 278, x(254), 270], 7, c.bottomGlow);
        if (c.legs && c.legs.waist) c.legs.waist(b, x);
        if (c.piece && c.piece.under) c.piece.under(b, x);
        kit.shadeSide(b, x(224));
        if (c.piece) c.piece.print(b, x, c);                   // words, where the bright line would be
        else bend(b, [x(172), 212, x(170), 228, x(173), 248], 6, SHINE);
      });
      if (c.piece && c.piece.over) c.piece.over(b, x);
      if (look.bottom === "skirt" && look.legs !== "wheels") paintSkirt(b, c, x);
    };
  }

  function paintTank(b, c, x) {
    const pointed = c.piece && c.piece.neck === "v";
    if (c.piece && c.tucked) fill(b, c.cloth, () => b.rect(x(178), 180, x(226) - x(178), 50));  // a hijab goes on under the neck of the shirt
    const shape = () => {
      b.moveTo(x(170), 180);
      b.quadraticCurveTo(x(176), 218, x(152), 236);
      b.lineTo(x(152), 280);
      b.lineTo(x(252), 280);
      b.lineTo(x(252), 236);
      b.quadraticCurveTo(x(228), 218, x(234), 180);
      b.lineTo(x(220), 180);
      if (pointed) { b.quadraticCurveTo(x(214), 208, 202, 222); b.quadraticCurveTo(x(190), 208, x(184), 180); }
      else b.quadraticCurveTo(202, 232, x(184), 180);
      b.closePath();
    };
    fill(b, c.top, shape);
    stroke(b, c.trim, 5, shape);
  }

  // A long skirt. It hides the knees and leaves the feet free to run.
  function paintSkirt(b, c, x) {
    toy(b, c.bottom, () => {
      b.moveTo(x(160), 272);
      b.quadraticCurveTo(202, 282, x(244), 272);
      b.quadraticCurveTo(x(252), 308, x(270), 336);
      b.quadraticCurveTo(x(254), 350, x(236), 342);
      b.quadraticCurveTo(x(220), 354, 202, 344);
      b.quadraticCurveTo(x(184), 354, x(168), 342);
      b.quadraticCurveTo(x(150), 350, x(134), 336);
      b.quadraticCurveTo(x(152), 308, x(160), 272);
      b.closePath();
    }, () => {
      bend(b, [x(150), 274, 202, 284, x(254), 274], 8, c.bottomGlow);
      kit.shadeSide(b, x(232));
      bend(b, [x(186), 290, x(180), 316, x(168), 342], 5, dark(c.bottom, 0.5));
      bend(b, [x(212), 290, x(216), 316, x(220), 346], 5, dark(c.bottom, 0.5));
      bend(b, [x(168), 290, x(160), 314, x(148), 334], 5, c.bottomGlow);
    });
  }


  // ==========================================================
  //  FROM A LOOK TO A HERO
  // ==========================================================

  // All the colors of one look, ready to paint with.
  function colorsOf(look, shirt) {
    const hair = ME.hair[look.hair], cloth = ME.cover[look.cover], top = shirt || ME.top[look.topColor], bottom = ME.bottom[look.bottomColor];
    const glow = HAIR_GLOW[look.hair], isDark = brightness(hair) < 70;
    return {
      skin: ME.skin[look.skin], deepSkin: look.skin >= 5, shoes: ME.shoes[look.shoes],
      hair, glow, mark: isDark ? mix(hair, glow, 0.5) : dark(hair, 0.4),
      beard: isDark ? mix(hair, glow, 0.25) : hair,            // never as dark as the outline
      boy: look.kind === "boy",
      cloth, clothDark: dark(cloth, 0.3), clothGlow: light(cloth, 0.4),
      top, trim: brightness(top) > 200 ? dark(top, 0.25) : light(top, 0.4),
      bottom, bottomGlow: light(bottom, 0.3)
    };
  }

  function brightness(color) {
    const part = i => parseInt(color.slice(i, i + 2), 16);
    return part(1) * 0.3 + part(3) * 0.59 + part(5) * 0.11;
  }

  // For the class poses: arms and legs that bend (heroes.js, bonesOf).
  function bonesFor(look, c) {
    const sleeve = { tank: "none", tee: "tee", long: "long" }[look.top];
    const arm = { skin: c.skin, top: c.top, trim: c.trim, sleeve, thick: ARM[look.build] };
    if (c.piece && look.top === "tee") arm.sleeve = "none";                                   // withClothes paints it
    if (c.layer) Object.assign(arm, { top: c.layer, trim: dark(c.layer), sleeve: "long" });
    const bones = kit.bonesOf(arm, { skin: c.skin, cloth: c.bottom, shoes: c.shoes, thick: legThick(look, c), kind: look.bottom === "pants" ? "leggings" : look.bottom }, { skirt: look.bottom === "skirt" });
    withClothes(bones, look, c);
    const { paintLeg } = bones, bladeIsFar = look.legs === "bladeLeft";
    if (!look.legs.startsWith("blade") || typeof Wheels === "undefined") return bones;
    return { ...bones, paintLeg: (b, dots, far) => Boolean(far) === bladeIsFar ? Wheels.liveBlade(b, dots, look, kit) : paintLeg(b, dots) };
  }

  // The first part of an arm or a leg, the same bend but shorter. 0.5 ends in the middle of it.
  function partOf([x, y, bx, by, ex, ey], part) {
    const go = (from, to) => from + (to - from) * part, ax = go(x, bx), ay = go(y, by);
    return [x, y, ax, ay, go(ax, go(bx, ex)), go(ay, go(by, ey))];
  }

  // The short sleeve of a tee on an arm that bends. It is as short as the one of paintSleeve, or it would grow when you wave.
  function liveSleeve(b, dots, wide, c) {
    const [x, y, , , ex, ey] = partOf(dots, 0.3), long = Math.hypot(ex - x, ey - y);
    b.save();
    b.translate(x, y);
    b.rotate(Math.atan2(ey - y, ex - x));                      // now the arm points to the right
    toy(b, c.top, () => {
      b.arc(0, 0, wide, Math.PI / 2, Math.PI * 1.5);
      b.lineTo(long, -wide - 1);
      b.lineTo(long, wide + 1);
      b.closePath();
    }, () => bend(b, [long - 7, -wide - 4, long - 7, wide + 4], 6, c.trim), 11);           // the hem
    b.restore();
  }

  // The same arms and legs with the X, the waffle and the cuffs of the LSP clothes on them.
  function withClothes(bones, look, c) {
    const { paintArm, paintLeg } = bones, thick = ARM[look.build];
    if (c.piece) bones.paintArm = (b, dots) => {
      paintArm(b, dots);
      if (look.top === "tee") liveSleeve(b, dots, thick / 2 + 5, c);                         // also over your own long sleeves
      if (c.piece.arm) c.piece.arm(b, dots, thick);
    };
    if (look.bottom === "pants" && !c.legs) bones.paintLeg = (b, dots, far) => { paintLeg(b, dots, far); pantsLeg(b, dots, legThick(look, c), c); };
    if (c.legs && c.legs.leg) bones.paintLeg = (b, dots, far) => { paintLeg(b, dots, far); c.legs.leg(b, dots, legThick(look, c)); };
  }

  // What founder() in heroes.js needs to know to put a person together.
  // top: another color for the shirt (neighbors.js, dressed).
  // wear: LSP clothes over your own (cloth.js). { top: Cloth.of("lsp"), bottom: Cloth.of("leggings ivory") }, one of them may be missing.
  function planFor(look, top, wear = {}) {
    const { top: piece, bottom: legs } = wear;
    const layer = piece && look.top === "long" && piece.cut !== "long" ? ME.top[look.topColor] : "";           // your own long sleeves stay under a tank or a tee
    if (piece) look = { ...look, top: piece.cut };
    if (legs) look = { ...look, bottom: "leggings", leggings: legs.color };                                    // wheels.js reads this, too
    const c = colorsOf(look, piece ? piece.color : top), hairdo = HAIRDOS[look.hairdo], nothing = () => {};
    if (piece) Object.assign(c, { piece, layer, trim: piece.trim, narrow: look.hairdo === "waves", tucked: look.hairdo === "hijab" });
    if (legs) Object.assign(c, { legs, bottom: legs.color, bottomGlow: legs.trim });
    const leg = paintLeg(look, c), blade = typeof Wheels !== "undefined" ? b => Wheels.blade(b, look, kit) : leg;
    return {
      founder: false, name: "Me", about: "You, made by you.",
      size: SIZE[look.tall], headSize: HEAD[look.tall], wide: WIDE[look.build],
      feel: { bounce: BOUNCE[look.tall], flop: 0.7, steps: 0.75, arms: 0.75, openArms: true },
      stats: { run: 1.05, jump: 1.05, float: 1, launch: 1.05 },
      skin: c.skin, brow: mix(c.hair, INK, 0.3), eyeRim: look.skin >= 5 ? mix(c.skin, "#e0a878", 0.15) : undefined, lashes: look.extras.includes("lashes"),
      blush: c.deepSkin ? "rgba(224, 84, 74, 0.42)" : undefined,
      arm: paintArm(look, c), body: paintBody(look, c), bones: bonesFor(look, c),
      leg: look.legs === "bladeRight" ? blade : leg, farSideLeg: look.legs === "bladeLeft" ? blade : leg,
      mouth: b => paintMouth(b, look, c),
      hairPin: hairdo.pin || { x: 176, y: 104 },
      swingingHair: b => (hairdo.swing || nothing)(b, c),
      hairBehind: b => (hairdo.behind || nothing)(b, c),
      hairInFront(b) {
        (hairdo.front || nothing)(b, c);
        if (look.extras.includes("hearingAid")) paintHearingAid(b, look, c);
      }
    };
  }

  // Tall hair needs a bigger page than a founder. So the head and the swinging hair get a frame of empty paper around them.
  const FRAME = { head: 90, extra: 90 };

  function freshPages() {
    const hero = newPuppet("Me");
    for (const id in FRAME) {
      const more = FRAME[id];
      Object.assign(hero.parts[id], { image: blankPage(PAGE + more * 2, PAGE + more * 2), left: -more, top: -more });
    }
    return hero;
  }

  // The same id always uses the same pages. A new look is painted over the old one.
  const made = {};

  function hero(anyLook, id = "me-1") {
    const look = tidy(anyLook), words = JSON.stringify({ ...look, uid: undefined });       // the uid is not in the picture
    if (made[id] && made[id].words === words) return Object.assign(made[id], { look });      // the same picture. But maybe it is somebody else who looks just like that, so the uid is new
    const me = made[id] || (made[id] = freshPages()), plan = planFor(look), body = kit.founder(plan);
    const rolls = look.legs === "wheels" && typeof Wheels !== "undefined";
    if (rolls) Object.assign(body.paint, Wheels.parts(look, kit));
    Object.assign(me, { id, name: look.name || "Me", about: plan.about, preset: true, me: true, look, words, size: body.size, rolls, bones: body.bones, paintHead: body.paint.head, heads: {},
                        feel: { ...NORMAL_FEEL, ...body.feel }, stats: { ...NORMAL_STATS, ...body.stats } });
    for (const { id: name } of PART_LIST) {
      Object.assign(me.parts[name], body.joints[name]);
      paintPage(me.parts[name], body.paint[name]);
    }
    if (rolls) buildWheels(me, body);                          // puppet.js: three small pages, one for each wheel
    return me;
  }

  function paintPage(part, paint) {
    const brush = part.image.brush;
    brush.save();
    brush.clearRect(0, 0, part.image.width, part.image.height);
    brush.translate(-part.left, -part.top);
    paint(brush);
    brush.restore();
  }

  // Only the head, for the small round pictures. size 100 makes a face about 100 tall.
  function face(b, anyLook, x, y, size = 100) {
    const plan = planFor(tidy(anyLook)), scale = size / 118;
    b.save();
    b.lineCap = b.lineJoin = "round";
    b.translate(x, y);
    b.scale(scale, scale);
    b.translate(-210, -118);
    plan.swingingHair(b);
    plan.hairBehind(b);
    kit.founderFace(b, plan);
    plan.mouth(b);
    plan.hairInFront(b);
    b.restore();
  }


  // ==========================================================
  //  MAKING A LOOK
  // ==========================================================

  function start() {
    return { kind: "", skin: 2, hairdo: "crop", hair: 1, cover: 0, smile: "big", extras: [], tall: 1, build: 1, legs: "shoes",
             top: "tee", topColor: 1, bottom: "leggings", bottomColor: 1, shoes: 2, mat: 1 };
  }

  // A tail with a red tie belongs to Margarita. Yours gets a yellow one. (These count along ME.cover.)
  const RED = 5, YELLOW = 4;

  // A name may be anything you can type, but short enough for the hero page. No name is fine, too.
  const NAME_LETTERS = 12;
  function cleanName(name) {
    return typeof name === "string" ? [...name.replace(/\s+/g, " ").trim()].slice(0, NAME_LETTERS).join("").trim() : "";
  }

  // Every saved person gets a secret name of their own, a uid. The places 1 to 4 can move, a uid never does.
  const isUid = uid => typeof uid === "string" && /^u-[\w-]{1,40}$/.test(uid);
  const newUid = () => "u-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

  // Repairs a look: anything missing or strange turns into the first friendly look.
  function tidy(look) {
    const first = start(), from = look && typeof look === "object" ? look : {};
    const number = (name, howMany) => Number.isInteger(from[name]) && from[name] >= 0 && from[name] < howMany ? from[name] : first[name];
    const word = (name, words) => words.includes(from[name]) ? from[name] : first[name];
    const hairdo = word("hairdo", Object.keys(HAIRDOS)), cover = number("cover", ME.cover.length);
    const extras = EXTRAS.filter(extra => Array.isArray(from.extras) && from.extras.includes(extra));
    return {
      ...(isUid(from.uid) ? { uid: from.uid } : {}),
      name: cleanName(from.name), kind: KINDS.includes(from.kind) ? from.kind : "",
      skin: number("skin", ME.skin.length), hairdo, hair: number("hair", ME.hair.length), cover: hairdo === "tail" && cover === RED ? YELLOW : cover,
      smile: word("smile", SMILES), extras: extras.includes("roundGlasses") ? extras.filter(extra => extra !== "squareGlasses") : extras,
      tall: number("tall", SIZE.length), build: number("build", WIDE.length), legs: word("legs", LEGS),
      top: word("top", TOPS), topColor: number("topColor", ME.top.length), bottom: word("bottom", BOTTOMS), bottomColor: number("bottomColor", ME.bottom.length),
      shoes: number("shoes", ME.shoes.length), mat: number("mat", ME.mat.length)
    };
  }

  const any = list => list[Math.floor(Math.random() * list.length)];
  const anyNumber = list => Math.floor(Math.random() * list.length);
  const maybe = chance => Math.random() < chance;

  // Two colors that are easy to tell apart.
  function differs(one, two, howMuch = 60) {
    const part = (color, i) => parseInt(color.slice(i, i + 2), 16);
    return Math.hypot(...[1, 3, 5].map(i => part(one, i) - part(two, i))) > howMuch;
  }

  // Picks a color that is easy to see next to the others. Gives back its number.
  function pickColor(list, nextTo) {
    const good = [...list.keys()].filter(number => nextTo.every(color => differs(list[number], color)));
    return good.length ? any(good) : 0;
  }

  // What comes first in the mirror for a girl and for a boy. All the others come after it: everybody may wear everything.
  const FIRST = {
    girl: { hairdo: ["puffs", "braids", "long", "waves", "tail", "bun", "curls", "locs", "headband", "hijab"], extras: ["lashes", "freckles", "roundGlasses", "squareGlasses", "hearingAid"],
            bottom: ["leggings", "skirt", "shorts", "pants"] },
    boy:  { hairdo: ["fade", "crop", "short", "sidePart", "twists", "mohawk", "shaved", "locs", "cap"], extras: ["mustache", "beard", "freckles", "roundGlasses", "squareGlasses", "hearingAid"],
            bottom: ["pants", "shorts", "leggings"] }
  };
  function inOrder(kind, part, all) {
    const first = FIRST[kind] ? FIRST[kind][part] : [];
    return [...first, ...all.filter(one => !first.includes(one))];
  }

  // People who are ready to go. Tap one, and then change what you like.
  // Try this: add one of your own. The numbers count along the colors in ME.
  const person = (id, kind, skin, hairdo, hair, extras, tall, build, top, topColor, bottom, bottomColor, shoes, more) =>
    ({ id, look: { kind, skin, hairdo, hair, extras, tall, build, top, topColor, bottom, bottomColor, shoes, cover: 0, smile: "big", legs: "shoes", mat: topColor % ME.mat.length, ...more } });
  const READY = [
    person("girl 1", "girl", 3, "puffs",    1, ["lashes"],                 0, 1, "tee",  5, "leggings", 1, 2, { cover: 4 }),
    person("girl 2", "girl", 1, "long",     0, ["lashes", "roundGlasses"], 1, 0, "tank", 7, "leggings", 0, 1, {}),
    person("girl 3", "girl", 5, "braids",   2, ["lashes"],                 1, 1, "tee",  4, "skirt",    3, 3, { cover: 1, smile: "giggle" }),
    person("girl 4", "girl", 2, "hijab",    0, ["lashes"],                 1, 1, "long", 6, "skirt",    2, 1, { cover: 3, smile: "small" }),
    person("girl 5", "girl", 4, "curls",    1, [],                         2, 2, "tank", 0, "leggings", 2, 3, {}),
    person("girl 6", "girl", 0, "tail",     7, ["freckles"],               0, 1, "long", 1, "shorts",   1, 4, { cover: 4 }),
    person("girl 7", "girl", 2, "waves",    3, ["lashes"],                 2, 1, "tee",  2, "leggings", 4, 0, { legs: "wheels" }),
    person("girl 8", "girl", 6, "headband", 2, ["hearingAid"],             1, 0, "tank", 1, "shorts",   3, 2, { cover: 4, smile: "giggle" }),
    person("boy 1",  "boy",  3, "fade",     1, [],                         0, 1, "tee",  2, "shorts",   0, 3, {}),
    person("boy 2",  "boy",  1, "sidePart", 4, ["freckles"],               1, 0, "long", 1, "pants",    4, 0, { smile: "giggle" }),
    person("boy 3",  "boy",  5, "twists",   2, [],                         1, 1, "tee",  4, "pants",    0, 3, {}),
    person("boy 4",  "boy",  2, "short",    0, ["squareGlasses"],          0, 2, "tee",  0, "pants",    2, 2, { smile: "small" }),
    person("boy 5",  "boy",  4, "shaved",   0, ["beard"],                  2, 2, "tank", 3, "shorts",   4, 0, {}),
    person("boy 6",  "boy",  2, "crop",     1, [],                         1, 1, "tee",  7, "shorts",   1, 3, { legs: "bladeRight" }),
    person("boy 7",  "boy",  0, "cap",      5, ["mustache"],               2, 1, "long", 4, "pants",    1, 4, { cover: 2 }),
    person("boy 8",  "boy",  6, "mohawk",   2, ["hearingAid"],             1, 0, "tank", 1, "pants",    4, 2, { smile: "giggle" })
  ];
  const readyFor = kind => kind ? READY.filter(one => one.look.kind === kind) : READY.slice(0, 4).flatMap((one, i) => [one, READY[8 + i]]);      // nobody chose yet: one of these, one of those

  // Mix it up! A whole new person every time. A girl or a boy, if you said so.
  function mixUp(kind = "") {
    const look = { ...start(), kind, skin: anyNumber(ME.skin), hairdo: any(FIRST[kind] ? FIRST[kind].hairdo : Object.keys(HAIRDOS)), smile: any(SMILES), tall: anyNumber(SIZE), build: anyNumber(WIDE),
                   top: any(TOPS), bottom: any(FIRST[kind] ? FIRST[kind].bottom : BOTTOMS), mat: anyNumber(ME.mat) };
    const skin = ME.skin[look.skin];
    look.hair = maybe(0.72) ? pickColor(ME.hair.slice(0, 6), [skin]) : pickColor(ME.hair, [skin]);
    look.topColor = pickColor(ME.top, [skin, ME.hair[look.hair]]);
    look.bottomColor = pickColor(ME.bottom, [skin, ME.top[look.topColor]]);
    look.cover = pickColor(ME.cover, [skin, ME.hair[look.hair], ME.top[look.topColor], ...(look.hairdo === "tail" ? [ME.cover[RED]] : [])]);
    look.shoes = pickColor(ME.shoes, [ME.bottom[look.bottomColor], skin]);
    look.legs = maybe(0.8) ? "shoes" : any(LEGS.slice(1));
    look.extras = mixExtras(look);
    if (look.hairdo === "hijab") Object.assign(look, { top: "long", bottom: any(["leggings", "skirt"]) });
    return tidy(look);
  }

  function mixExtras(look) {
    const extras = [], grownUp = look.tall === 2;
    if (maybe(0.25)) extras.push(any(["roundGlasses", "squareGlasses"]));
    if (maybe(0.2)) extras.push("freckles");
    if (maybe(0.1)) extras.push("hearingAid");
    const beardy = grownUp && look.hairdo !== "hijab" && look.kind !== "girl" && maybe(0.35);
    if (beardy) extras.push(any(["mustache", "beard"]));
    else if (look.kind !== "boy" && maybe(0.45)) extras.push("lashes");
    return extras;
  }


  // ==========================================================
  //  SAVING: up to four people live in this browser
  // ==========================================================

  const MOST = 4;

  let kept = null;             // when the browser says no to saving, you still stay you until the page closes

  function read() {
    try {
      const saved = kept || JSON.parse(localStorage.getItem("brinco-me"));
      const people = saved.people.filter(look => look && typeof look === "object").slice(0, MOST).map(tidy);
      const good = { now: Math.max(0, Math.min(people.length - 1, Math.floor(saved.now) || 0)), people };
      if (nameEverybody(people)) write(good);                  // somebody from before the uids: write it down at once
      return good;
    } catch (error) { return { now: 0, people: [] }; }         // nothing saved yet, or it is broken
  }

  // Says true when somebody had no uid yet, or the same one as somebody else.
  function nameEverybody(people) {
    let news = false;
    people.forEach((look, i) => {
      if (look.uid && !people.slice(0, i).some(other => other.uid === look.uid)) return;
      look.uid = newUid();
      news = true;
    });
    return news;
  }

  function write(saved) {
    try { localStorage.setItem("brinco-me", JSON.stringify(saved)); kept = null; return true; }
    catch (error) { kept = saved; return false; }              // full, or saving is blocked
  }

  // Keeps a look. No slot means a new person. When all four places are taken, it goes in the last one.
  // Gives back the slot, and that person is you now.
  function save(look, slot) {
    const saved = read(), last = Math.min(saved.people.length, MOST - 1);
    const place = Number.isInteger(slot) && slot >= 0 ? Math.min(slot, last) : last;
    const { uid } = saved.people[place] || {}, mine = tidy(look);         // a new look, but still the same person
    const free = mine.uid && !saved.people.some(other => other.uid === mine.uid);              // somebody who left and comes back
    saved.people[place] = { ...mine, uid: uid || (free ? mine.uid : newUid()) };
    saved.now = place;
    write(saved);
    return place;
  }

  // Names stay in this browser, like everything else about you.
  function rename(slot, name) {
    const saved = read();
    if (!saved.people[slot]) return;
    saved.people[slot].name = cleanName(name);
    write(saved);
  }

  function remove(slot) {
    const saved = read();
    if (!saved.people[slot]) return;
    saved.people.splice(slot, 1);
    if (saved.now >= slot) saved.now = Math.max(0, saved.now - (saved.now > slot ? 1 : 0));
    saved.now = Math.max(0, Math.min(saved.now, saved.people.length - 1));
    write(saved);
  }

  function choose(slot) {
    const saved = read();
    if (!saved.people[slot]) return;
    saved.now = slot;
    write(saved);
  }

  return {
    KINDS, READY, readyFor, inOrder, ME, HAIRDOS, EXTRAS, SMILES, LEGS, TOPS, BOTTOMS, SIZE,
    NAME_LETTERS, start, mix: mixUp, tidy, hero, face, save, rename, remove, choose,
    people: () => read().people, planFor, partOf,
    byUid(uid) { const { people } = read(), slot = people.findIndex(look => look.uid === uid); return slot < 0 ? null : { look: people[slot], slot }; },
    now: () => read().now,
    look: () => { const saved = read(); return saved.people[saved.now] || null; },
    matColor: look => ME.mat[tidy(look).mat]
  };
})();
