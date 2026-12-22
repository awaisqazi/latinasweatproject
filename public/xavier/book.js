// ============================================================
//  BOOK: the true story of the Latina Sweat Project.
//
//  Before each story level you see a page of the book. After it
//  you learn one thing that really happened.
//  Margarita, Vanessa and Vero are the founders. They also wait
//  for you inside the levels. Run up to them for a high five!
//
//  These are real people and real numbers. If you change the
//  words, ask a grown-up to check that they are still true.
// ============================================================

// before: the page you read first.    big and after: what really happened.
// scene: what Margarita, Vanessa and Vero are doing in the picture.
// props: things around them. [what, how far from the middle, how high]
const BOOK = {
  villita: {
    before: "Margarita, Vanessa and Vero wanted yoga to be for everybody. So they started small, with pop-up classes in Little Village.",
    big: "2022", after: "is when it all began. They brought help and movement into migrant shelters, too.",
    scene: ["happy", "stand", "stand"], props: [["marble", -30, 20], ["marble", 142, 20], ["marble", -142, 20]]
  },
  parks: {
    before: "One class a month was not enough! Soon there were classes in parks and schools across the Southwest Side.",
    big: "750", after: "yoga mats were given away in 2023, plus 100 snack packs for kids.",
    scene: ["run", "run", "jump"], props: [["spring", 105, 0], ["marble", -142, 20]]
  },
  studio: {
    before: "More and more people came. So they opened Morgan Street Studio, the first nonprofit yoga studio in Pilsen.",
    big: "25 to 240", after: "classes a month. That is how much LSP grew in 2025, from January to December.",
    scene: ["happy", "happy", "dance"], props: [["marble", -142, 20], ["crate", 142, 0]]
  },
  graduation: {
    before: "The studio became a school for new yoga teachers. On a pink, candlelit night, they graduated together.",
    big: "100", after: "teaching certifications earned so far, every one on a full scholarship.",
    scene: ["happy", "dance", "happy"], props: []
  },
  sweatfest: {
    before: "For one summer day, the whole street was the studio: a run at sunrise, classes until evening, then a big dance party.",
    big: "14 hours", after: "of moving together, from the sunrise run to the end of the dance party.",
    scene: ["dance", "run", "dance"], props: [["pinata", 142, 105]]
  },
  gala: {
    before: "It takes a lot of friends to keep a studio going. So they dressed up for dinner, music and a fashion show.",
    big: "$71,000", after: "and more was raised to help keep classes going.",
    scene: ["happy", "stand", "dance"], props: []
  },
  popups: {
    before: "Then it was time to leave Morgan Street. Did they stop? No way! Classes popped up all around the neighborhood.",
    big: "“It has always been the people standing in this room.”", after: "Margarita, talking about LSP in the Chicago Reader.",
    scene: ["run", "run", "run"], props: [["crate", 120, 0], ["marble", -142, 20]]
  },
  ddlm: {
    before: "In the fall, everyone met at La Villita Park to remember the people they love, with marigolds, music and yoga.",
    big: "By hand", after: "is how the calaveras and crosses were made, three nights before.",
    scene: ["stand", "stand", "stand"], props: []
  },
  muralpark: {
    before: "A new home at last! Margarita held the gold scissors, and the whole room counted down: five, four, three, two, one...",
    big: "1,004", after: "visits to class in the very first week at Mural Park.",
    scene: ["stand", "happy", "happy"], props: [], ribbon: true
  }
};

const FOUNDERS = ["margarita", "vanessa", "vero"];
const founderPuppet = id => buildPreset(HEROES.find(one => one.id === id));


// ==========================================================
//  THE PICTURE ON THE PAGE
// ==========================================================

const PAGE_ZOOM = 2.35;

function drawBookPage(brush, level, t) {
  const page = BOOK[level.id], wide = brush.canvas.width / PAGE_ZOOM, tall = brush.canvas.height / PAGE_ZOOM;
  const middle = wide / 2, floor = tall - 24;
  brush.save();
  brush.scale(PAGE_ZOOM, PAGE_ZOOM);

  // The world of this level, a little farther away than in the game.
  brush.save();
  brush.scale(tall / 540, tall / 540);
  Art.background(brush, { x: 500 + t * 6, y: 0, w: wide * 540 / tall, h: 540 }, level.theme, t);
  brush.restore();
  Art.ground(brush, [{ x: -60, y: floor }, { x: middle, y: floor }, { x: wide + 60, y: floor }], tall + 60, level.theme);

  for (const [what, x, up] of page.props) drawProp(brush, what, middle + x, floor - 2 - up, level.theme, t);
  // Margarita is painted last, so she is in front.
  drawFounder(brush, "vanessa", page.scene[1], middle - 78, floor - 3, 1, t + 0.4);
  drawFounder(brush, "vero", page.scene[2], middle + 78, floor - 3, 1, t + 0.9);
  if (page.ribbon) drawRibbonBand(brush, middle, floor);
  drawFounder(brush, "margarita", page.scene[0], middle, floor + 6, 1.2, t);
  if (page.ribbon) drawGoldScissors(brush, middle + 27, floor - 27, t);
  brush.restore();
}

function drawProp(brush, what, x, y, theme, t) {
  if (what === "marble") Art.marble(brush, { x, y, i: 0 }, t, theme);
  if (what === "crate") Art.crate(brush, { x: x - 22, y: y - 44, w: 44, h: 44 }, theme);
  if (what === "spring") Art.spring(brush, { x, y, squash: 0 }, t, theme);
  if (what === "pinata") Art.pinata(brush, { x, y }, t);
}

// The red ribbon for the big day, tied between two gold posts.
function drawRibbonBand(brush, middle, floor) {
  brush.lineCap = brush.lineJoin = "round";
  for (const side of [-1, 1]) {
    for (const [color, wide] of [["#2b1b33", 9], ["#ffc94d", 4.5]]) {
      brush.strokeStyle = color;
      brush.lineWidth = wide;
      brush.beginPath();
      brush.moveTo(middle + side * 132, floor + 1);
      brush.lineTo(middle + side * 132, floor - 44);
      brush.stroke();
    }
  }
  for (const [color, wide] of [["#2b1b33", 13], ["#e0343f", 8]]) {
    brush.strokeStyle = color;
    brush.lineWidth = wide;
    brush.beginPath();
    brush.moveTo(middle - 132, floor - 36);
    brush.quadraticCurveTo(middle, floor - 10, middle + 132, floor - 36);
    brush.stroke();
  }
}

// Snip, snip! The blades open and close.
function drawGoldScissors(brush, x, y, t) {
  const open = 0.22 + Math.abs(Math.sin(t * 3)) * 0.3;
  brush.save();
  brush.translate(x, y);
  brush.rotate(-0.25);
  brush.lineCap = "round";
  for (const [color, more] of [["#2b1b33", 4.5], ["#ffc94d", 0]]) {
    for (const side of [-1, 1]) {
      brush.save();
      brush.rotate(open * side);
      brush.strokeStyle = color;
      brush.lineWidth = 4 + more;
      brush.beginPath();
      brush.moveTo(0, 0);
      brush.lineTo(27, 0);                  // the blade
      brush.moveTo(0, 0);
      brush.lineTo(-8, 0);
      brush.stroke();
      brush.lineWidth = 3 + more;
      brush.beginPath();
      brush.arc(-14, side * 1.5, 6, 0, Math.PI * 2);        // the finger hole
      brush.stroke();
      brush.restore();
    }
  }
  brush.restore();
}

function drawFounder(brush, id, action, x, y, size, t) {
  brush.save();
  brush.translate(x, y);
  brush.scale(size, size);
  drawAnyHero(brush, founderPuppet(id), actor(action, t), t);
  brush.restore();
}


// ==========================================================
//  FRIENDS IN THE LEVELS
// ==========================================================

// The founders you are not playing as. Margarita waits at the bell.
function addFriends(world, level, heroId) {
  if (!BOOK[level.id]) return;
  const friends = ["vanessa", "vero", "margarita"].filter(id => id !== heroId);
  world.lanterns.slice(0, 2).forEach((lantern, i) => putFriend(world, friends[i], lantern.x, [62, -62, 100, -100]));
  if (heroId !== "margarita") putFriend(world, "margarita", world.bell.x, [-160, -120, 160], true);
  else {
    putFriend(world, "vanessa", world.bell.x, [-160, -120], true);
    putFriend(world, "vero", world.bell.x, [150, 120], true);
  }
}

// Tries each spot until it finds one with floor and nothing in the way.
function putFriend(world, who, near, steps, atBell = false) {
  for (const step of steps) {
    const x = near + step, y = groundAt(world, x);
    if (!who || y === null || somethingAt(world, x, y)) continue;
    world.gadgets.push({ kind: "friend", who, x, y, homeX: x, homeY: y, clock: 0, dir: -1, met: 0, atBell });
    return;
  }
}

function somethingAt(world, x, y) {
  const close = thing => Math.abs(thing.x + (thing.w || 0) / 2 - x) < 44 + (thing.w || 0) / 2 && Math.abs(thing.y - y) < 90;
  if (world.gadgets.some(g => g.kind === "ribbon" && close(g))) return true;
  return world.boxes.some(close) || world.cacti.some(close) || world.springs.some(close) || world.signs.some(close);
}

GADGETS.friend = {
  layer: "back",

  update(world, g, h) {
    if (Math.abs(h.x - g.x) > 12) g.dir = h.x < g.x ? -1 : 1;        // always looks at you
    if (world.won) g.party = true;
    if (g.met || g.atBell || !heroTouches(h, g.x, g.y - 34, 40, 46)) return;
    g.met = g.clock;
    if (world.hearts < Math.max(TWEAKS.hearts, 3)) world.hearts++;   // a high five makes you feel better
    Sound.play("heart");
    burst(world, g.x, g.y - 60, 14, ["#ffd23f", "#ff5d8f", "#ffffff", "#5ad1c0"]);
    say(world, g.x, g.y - 118, "High five!");
  },

  draw(ctx, g, t) {
    const cheering = g.party || (g.met && g.clock - g.met < 2.2);
    ctx.save();
    ctx.translate(g.x, g.y);
    drawAnyHero(ctx, founderPuppet(g.who), { ...actor(cheering ? "happy" : "stand", t + g.x), dir: g.dir }, t + g.x);
    ctx.restore();
  }
};
