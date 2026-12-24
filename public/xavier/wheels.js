// ============================================================
//  WHEELS: a sports chair and a running blade
//
//  Some people roll, some people run on a blade. A sports chair
//  is fast: a low back, big slanted wheels, a small front wheel.
//  Strong arms push it. It belongs to the hero, like shoes do.
//
//  This file paints the parts. puppet.js makes them move.
//
//  How to put somebody in a chair (person comes from founder() in heroes.js):
//    person.rolls = true;
//    Object.assign(person.paint, Wheels.parts(look, HeroKit));
//    then buildPreset(person). If you paint the pages yourself: hero.rolls = true, and buildWheels(hero, person) at the end.
//    Leave out a skirt that is painted on the body. A sitting skirt is in here.
//  A blade is one leg: b => Wheels.blade(b, look, HeroKit)
//  When somebody sits or rides a bike: Wheels.liveBlade(b, dots, look, HeroKit)
//
//  look is the small list from me.js. Real colors work, too:
//    { leggings: "#2f2a3a", skin: "#cf935f", shoes: "#ffd23f", frame: "#17b890", bottom: "shorts" }
// ============================================================

window.Wheels = (function () {

  // The colors. Change them and see what happens!
  const TIRE = "#4b4459", RIM = "#f7efdf", METAL = "#c9ccd8", SEAT = "#3d3350", BLINK = "#ffd23f";
  const SPOKES = 5;

  // The blade: where the leg ends, how the blade bends, and its colors.
  const BLADE = {
    thigh: [220, 292, 224, 304, 224, 322],
    bend: [228, 328, 184, 334, 184, 374, 214, 379, 252, 378],
    gray: "#8b90a3", bright: "#dfe3ec", wide: 13
  };

  // ---------- which colors does this person wear? ----------
  // look.skin can be a number (a place in the color table of me.js) or already a color.

  function clothes(look) {
    const tables = typeof Me !== "undefined" && Me.ME || {};
    const color = (value, table, plain) => typeof value === "string" ? value : (tables[table] || [])[value] || plain;
    return {
      cloth: look.leggings || color(look.bottomColor, "bottom", "#2f2a3a"),
      skin: color(look.skin, "skin", "#cf935f"),
      shoes: color(look.shoes, "shoes", "#ff6b57"),
      frame: look.frame || color(look.mat, "mat", "#17b890"),      // your chair has the color of your mat
      thick: ([25, 28, 34][look.build] || 28) + (look.bottom === "pants" ? 8 : 0),      // pants are wider
      kind: !look.bottom || look.bottom === "pants" ? "leggings" : look.bottom
    };
  }

  // ---------- the running blade ----------

  // A leg with a blade, painted where the front leg goes. It hangs on the same pin.
  function blade(b, look, kit) {
    const wear = clothes(look);
    paintBlade(b, kit);
    kit.limb(b, BLADE.thigh, wear.thick, wear.kind === "skirt" ? wear.skin : wear.cloth);
    kit.toy(b, wear.frame, () => kit.roundBox(b, 205, 317, 38, 22, 9), () => kit.shadeSide(b, 230), 9);     // the cup that holds the knee
  }

  // The same leg in another place. dots is the line of the whole leg: from the hip, over the knee, to the foot.
  function liveBlade(b, dots, look, kit) {
    const wear = clothes(look), [x, y] = dots, [fx, fy] = dots.slice(-2), far = dots.length > 6;
    const [ax, ay, cx, cy] = far ? dots.slice(2, 6) : [...dots.slice(2, 4), ...dots.slice(2, 4)];
    const knee = far ? [(x + 3 * ax + 3 * cx + fx) / 8, (y + 3 * ay + 3 * cy + fy) / 8] : [(x + 2 * ax + fx) / 4, (y + 2 * ay + fy) / 4];
    const long = Math.max(0.8, Math.min(1.25, Math.hypot(fx - knee[0], fy - knee[1]) / 62));
    b.save();
    b.translate(...knee);
    b.rotate(Math.atan2(fy - knee[1], fx - knee[0]) - Math.PI / 2);
    b.scale(fx < knee[0] - 20 ? -1 : 1, long);
    b.translate(-224, -328);
    paintBlade(b, kit);
    b.restore();
    kit.limb(b, [x, y, (x + ax) / 2, (y + ay) / 2, ...knee], wear.thick, wear.kind === "skirt" ? wear.skin : wear.cloth);
    kit.toy(b, wear.frame, () => kit.oval(b, ...knee, 17, 15), null, 9);
  }

  function paintBlade(b, kit) {
    const { bend, INK } = kit;
    bend(b, [222, 379, 256, 379], 14, INK);                        // a grippy pad under the toe
    bend(b, BLADE.bend, BLADE.wide + 14, INK);
    bend(b, BLADE.bend, BLADE.wide, BLADE.gray);
    b.save();
    b.translate(-2, -1.5);
    bend(b, BLADE.bend, BLADE.wide * 0.45, BLADE.bright);
    b.restore();
  }

  // ---------- the chair ----------

  // One sitting leg: along the seat, over the knee, and down to the foot rest.
  function sittingLeg(b, wear, kit) {
    const bare = wear.kind !== "leggings";
    kit.limb(b, [204, 314, 270, 294, 294, 306, 290, 332, 284, 352], wear.thick - 1, bare ? wear.skin : wear.cloth);
    if (wear.kind === "shorts") kit.limb(b, [204, 314, 232, 306, 262, 301], wear.thick + 2, wear.cloth);
    b.save();
    b.translate(66, -14);
    kit.shoe(b, 220, wear.shoes, kit.WHITE);
    b.restore();
  }

  // A long skirt lies over both knees.
  function lapSkirt(b, wear, kit) {
    kit.toy(b, wear.cloth, () => {
      b.moveTo(166, 296);
      b.quadraticCurveTo(240, 282, 286, 288);
      b.quadraticCurveTo(308, 296, 306, 346);
      b.quadraticCurveTo(284, 356, 258, 346);
      b.quadraticCurveTo(262, 332, 244, 330);
      b.lineTo(170, 330);
      b.closePath();
    }, () => {
      kit.shadeSide(b, 288);
      kit.bend(b, [252, 298, 276, 306, 278, 344], 5, kit.dark(wear.cloth));
      kit.bend(b, [196, 302, 240, 294, 270, 296], 5, kit.SHINE);
    });
  }

  // A metal pipe in the bright frame color.
  function pipe(b, dots, color, kit, wide = 9) {
    kit.bend(b, dots, wide + 13, kit.INK);
    kit.bend(b, dots, wide, color);
    b.save();
    b.translate(-1.5, -2);
    kit.bend(b, dots, wide * 0.35, kit.light(color, 0.6));
    b.restore();
  }

  // Behind the hero: the low back, the seat, and the leg on the far side.
  function chairBehind(b, wear, kit) {
    kit.farLeg(brush => sittingLeg(brush, wear, kit), -20)(b);
    b.translate(20, 0);                                            // farLeg moves the brush. Move it back
    pipe(b, [152, 330, 148, 296, 142, 262], wear.frame, kit);
    kit.toy(b, wear.frame, () => kit.roundBox(b, 132, 240, 27, 62, 12), () => kit.bend(b, [142, 254, 143, 288], 6, kit.SHINE), 10);
    kit.toy(b, SEAT, () => kit.roundBox(b, 146, 318, 118, 18, 8), null, 10);
  }

  // In front of the hero: the near leg, and the pipe that holds the foot rest.
  function chairInFront(b, wear, kit) {
    pipe(b, [256, 334, 270, 344, 264, 366], METAL, kit, 6);        // the fork of the small wheel
    pipe(b, [196, 334, 256, 334, 272, 338, 284, 372, 318, 374], wear.frame, kit);
    sittingLeg(b, wear, kit);
    if (wear.kind === "skirt") lapSkirt(b, wear, kit);
  }

  // A big wheel. The middle of its page is the middle of the wheel.
  function bigWheel(b, wear, kit, shadow) {
    const { INK, stroke, spot, bend, oval, dark } = kit, r = CHAIR.wheel.r, tint = color => shadow ? dark(color, 0.38) : color;
    stroke(b, INK, 20, () => oval(b, 0, 0, r - 10));
    stroke(b, tint(TIRE), 8, () => oval(b, 0, 0, r - 9));
    for (let i = 0; i < SPOKES; i++) {
      const turn = i / SPOKES * kit.TAU, x = Math.cos(turn), y = Math.sin(turn);
      bend(b, [x * 8, y * 8, x * (r - 18), y * (r - 18)], 13, INK);
      bend(b, [x * 8, y * 8, x * (r - 18), y * (r - 18)], 6, tint(RIM));
    }
    stroke(b, INK, 17, () => oval(b, 0, 0, r - 21));
    stroke(b, tint(wear.frame), 9, () => oval(b, 0, 0, r - 21));   // the ring that hands push
    spot(b, 0, 0, 17, 17, INK);
    spot(b, 0, 0, 12, 12, tint(wear.frame));
    spot(b, 0, -(r - 21), 9, 5, tint(BLINK));                    // a reflector, so you can see it turn
  }

  function smallWheel(b, wear, kit) {
    const { INK, spot } = kit, r = CHAIR.caster.r;
    spot(b, 0, 0, r, r, INK);
    spot(b, 0, 0, r - 5, r - 5, TIRE);
    spot(b, 0, 0, 5, 5, RIM);
    spot(b, 0, -(r - 7), 2.6, 2.6, RIM);
  }

  // Everything puppet.js needs for a hero with rolls: true. Give these to hero.paint.
  function parts(look, kit) {
    const wear = clothes(look);
    return {
      legBack: b => chairBehind(b, wear, kit),
      legFront: b => chairInFront(b, wear, kit),
      wheelBack: b => bigWheel(b, wear, kit, true),
      wheel: b => bigWheel(b, wear, kit, false),
      caster: b => smallWheel(b, wear, kit)
    };
  }

  return { parts, blade, liveBlade, BLADE };
})();
