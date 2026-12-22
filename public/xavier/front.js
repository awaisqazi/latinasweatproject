// ============================================================
//  FRONT ROW: the dark shapes closest to you, along the bottom
//  of the screen. They slide by faster than the ground, so it
//  feels like you are standing in the middle of it all.
//
//  Try this: give a level a different front row.
// ============================================================

const FRONT_ROWS = {
  villita: ["grass", "heads"],     parks: ["grass", "grass"],       studio: ["heads", "leaves"],
  graduation: ["candles", "heads"], sweatfest: ["hands", "heads"],  gala: ["phones", "heads"],
  popups: ["leaves", "boxes"],     ddlm: ["marigolds", "candles"],  muralpark: ["phones", "leaves"]
};

const FrontRow = (function () {
  const kit = Art.kit, WIDE = 2400, TALL = 120, SPEED = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 1.35, DARK = "#1c1026";
  let ready = { id: "", canvas: null }, sink = 0;

  // People seen from behind, so we only see heads, shoulders and arms.
  function people(pen, x, number, pose) {
    for (let i = 0; i < 4; i++) {
      const who = People.make(number * 9 + i, "street");
      People.draw(pen, who, pose, x + i * 88 + kit.hash(number + i, 3) * 22, TALL + 112 + kit.hash(number + i, 4) * 22, i * 2, { size: 2.1, air: DARK, howMuchAir: 0.86, flip: i % 2 === 1 });
    }
  }

  function leaf(pen, x, y, long, lean, color) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(lean);
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.quadraticCurveTo(long * 0.24, -long * 0.5, 0, -long);
    pen.quadraticCurveTo(-long * 0.24, -long * 0.5, 0, 0);
    pen.fill();
    pen.restore();
  }

  const PAINT = {
    heads: (pen, x, n) => people(pen, x, n, "stand"),
    hands: (pen, x, n) => people(pen, x, n, "cheer"),
    phones: (pen, x, n) => people(pen, x, n, "film"),
    grass(pen, x, n) {
      for (let i = 0; i < 26; i++) leaf(pen, x + i * 14, TALL + 6, 42 + kit.hash(n + i, 5) * 46, (kit.hash(n + i, 6) - 0.5) * 0.7, i % 3 ? "#143a35" : "#1c4a3d");
    },
    leaves(pen, x, n) {
      for (let i = 0; i < 9; i++) leaf(pen, x + 90 + (i - 4) * 5, TALL + 14, 96 + kit.hash(n + i, 5) * 28, (i - 4) * 0.27, i % 2 ? "#12302f" : "#1b4039");
    },
    boxes(pen, x) {
      pen.fillStyle = "#3a2224";
      pen.fillRect(x, 40, 120, 90);
      pen.fillRect(x + 128, 66, 90, 60);
      pen.fillStyle = "#54322c";
      pen.fillRect(x + 48, 40, 22, 90);
      pen.fillRect(x + 164, 66, 16, 60);
    },
    candles(pen, x, n) {
      for (let i = 0; i < 6; i++) {
        const cx = x + i * 46, top = 62 + kit.hash(n + i, 7) * 30;
        kit.glow(pen, cx, top - 12, 54, "255, 190, 90", 0.75);
        pen.fillStyle = "#4a2c33";
        pen.fillRect(cx - 9, top, 18, 70);
        leaf(pen, cx, top + 1, 22, 0, "#ffd98a");
      }
    },
    marigolds(pen, x, n) {
      for (let i = 0; i < 13; i++) {
        const cx = x + i * 26, cy = 84 + kit.hash(n + i, 7) * 26;
        leaf(pen, cx + 14, TALL + 8, 50, 0.5, "#1d3a2a");
        for (let k = 0; k < 8; k++) kit.circle(pen, cx + Math.cos(k * 0.785) * 13, cy + Math.sin(k * 0.785) * 11, 9, k % 2 ? "#a3480f" : "#bd5c12");
        kit.circle(pen, cx, cy, 10, "#d47a1a");
      }
    }
  };

  function paint(id) {
    const kinds = FRONT_ROWS[id];
    // Half as sharp on purpose. Things very close to your eyes are blurry.
    return kit.hiddenCanvas(WIDE, TALL, 0.5, pen => {
      for (let i = 0; i < 4; i++) PAINT[kinds[i % kinds.length]](pen, 120 + i * 600 + kit.hash(i, 9) * 90, i + 1);
    });
  }

  function draw(ctx, view, id) {
    if (!FRONT_ROWS[id]) return;
    if (ready.id !== id) ready = { id, canvas: paint(id) };
    const ahead = groundAt(world, hero.x + hero.dir * 260), deep = ahead !== null && ahead > hero.y + 60;
    sink += ((deep ? 80 : 0) - sink) * 0.05;                // it ducks when the floor ahead goes down
    const start = -((view.x * SPEED) % WIDE), y = view.h + view.soil - TALL + 26 + sink;
    for (let x = start; x < view.w; x += WIDE) ctx.drawImage(ready.canvas, x, y, WIDE, TALL);
  }

  return { draw };
})();
