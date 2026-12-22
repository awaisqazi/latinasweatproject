// ============================================================
//  BOOK: the true story of the Latina Sweat Project.
//
//  Before each story level you see a few pages of the book. After
//  it you learn one thing that really happened.
//  Margarita, Vanessa and Vero are the founders. They also wait
//  for you inside the levels. Run up to them for a high five!
//
//  These are real people and real numbers. If you change the
//  words, ask a grown-up to check that they are still true.
// ============================================================

// Xochi, the little light, tells the story. Only Xochi and the Hush are made up.
//
// pages: what you read before the level. The last page is the only one you see when you come back.
//    words   what it says
//    light   how big Xochi's light is, 0 to 1      hush   how gray the air is, 0 to 1
//    crowd   how many people, and their poses are in people.js. They wake up when there is more light.
//    who     what Margarita, Vanessa and Vero are doing (leave it out and they are not there)
//    props   things around them: [what, how far from the middle, how high]
//    button  the word on its button. Without it: "Next", and "Let's go" on the last page
//    draw    draw(brush, wide, tall, t): a picture of its own, on top of the place
//    xochi   how big Xochi is, alone in the middle. false: she is not on this page
// talk: what Xochi says while you play. When: "start", "lantern 1", "lantern 2", "bell", or a place from 0 to 1.
//    Some kids skip the pages, so these lines should tell the story, too.
// big and after: what really happened.   ending: pages after the level.
const BOOK = {
  villita: {
    pages: [
      { words: "Hola! I'm Xochi. I'm a little light. I wake up when people move together.", light: 0.3, hush: 1, crowd: 0, xochi: 1.3 },
      { words: "But the city was full of the Hush. That's the gray quiet that comes when people feel alone.", light: 0, hush: 0.7, crowd: 7, poses: ["stand", "sit", "stand"], face: true },
      { words: "Then, in 2022, Margarita, Vanessa and Vero rolled out a few yoga mats in Little Village. And I felt a spark! Will you help me make it grow?", light: 0.35, hush: 0.35, crowd: 4, poses: ["breathe", "sit"],
        who: ["happy", "stand", "stand"], props: [["marble", -30, 20], ["marble", 142, 20], ["marble", -142, 20]] }
    ],
    talk: [["start", "I'm Xochi! See that gray cloud? That's the Hush."], [0.065, "They woke up, and I grew! Let's wake everybody!"], [0.12, "Some people are shy. Do what they ask!"], [0.185, "Stand still next to new friends. Let's breathe!"], ["lantern 1", "Look back! Everybody's moving."],
           ["lantern 2", "I feel bigger already."], ["bell", "Ring the bell! They're waiting for us."]],
    big: "2022", after: "is when it all began, with a few yoga mats in Little Village."
  },
  parks: {
    pages: [
      { words: "One class a month was not enough! More people wanted to move. Then more. Then even more.", light: 0.45, hush: 0.4, crowd: 8, poses: ["reach", "warrior", "tree"] },
      { words: "So class went to them, in parks and schools, with yoga mats to give away. Come on, let's wake everybody up!", light: 0.55, hush: 0.2, crowd: 5, poses: ["cheer", "dog", "clap"],
        who: ["run", "run", "jump"], props: [["marble", -142, 20]] }
    ],
    talk: [["start", "So many people want to move now! Who needs a mat?"], ["lantern 1", "People copy you. Try a jump!"], [0.55, "Spin, and they dance!"], ["lantern 2", "The whole park is waking up."], ["bell", "Almost there!"]],
    big: "750", after: "yoga mats were given away in 2023, plus 100 snack packs for kids."
  },
  studio: {
    pages: [
      { words: "A light this big needs a room. So they opened Morgan Street Studio, the first nonprofit yoga studio in Pilsen!", light: 0.6, hush: 0.3, crowd: 3, poses: ["clap", "film"],
        who: ["happy", "happy", "dance"], props: [["marble", -142, 20]] },
      { words: "White arches up high, a gray floor, and mats from wall to wall. In January there were 25 classes. Let's fill this room!", light: 0.65, hush: 0.2, crowd: 9, poses: ["warrior", "reach", "sit", "dog"] }
    ],
    talk: [["start", "Our own room! It echoes. Let's fill it up."], ["lantern 1", "Roll your mat a little closer. Make space!"], [0.6, "Feel that? The room breathes together."], ["lantern 2", "Mats from wall to wall!"], ["bell", "Class is full!"]],
    big: "25 to 240", after: "classes a month. That is how much LSP grew in 2025, from January to December."
  },
  graduation: {
    pages: [
      { words: "Want to know a secret about light? It gets bigger when you share it.", light: 0.7, hush: 0.3, crowd: 0, xochi: 1.4 },
      { words: "So the studio became a school. On a pink, candlelit night, new yoga teachers graduated. Now they can light up a room, too!", light: 0.8, hush: 0.1, crowd: 6, poses: ["clap", "cheer", "sway"],
        who: ["happy", "dance", "happy"] }
    ],
    talk: [["start", "Shh... so many candles. Even the Hush is listening."], ["lantern 1", "They studied so hard for this."], [0.6, "Every new teacher is a new light."], ["lantern 2", "Clap for them!"], ["bell", "One more hug. Okay, ten more."]],
    big: "100", after: "teaching certifications earned so far, every one on a full scholarship."
  },
  sweatfest: {
    pages: [
      { words: "For one summer day, class had no walls at all. The whole street was the studio!", light: 0.85, hush: 0.15, crowd: 9, poses: ["dance", "pushup", "cheer", "warrior"] },
      { words: "It starts with a run at sunrise. It ends with a dance party at night. Ready? The sun is coming up!", light: 0.9, hush: 0, crowd: 5, poses: ["jog", "jog", "cheer"], who: ["run", "run", "run"] }
    ],
    talk: [["start", "Good morning, Pilsen!"], [0.3, "Water break! Then more running."], ["lantern 1", "Everybody came. Everybody!"], ["lantern 2", "I have NEVER been this big!"], ["bell", "Pachanga time!"]],
    big: "14 hours", after: "of moving together, from the sunrise run to the end of the dance party."
  },
  gala: {
    pages: [
      { words: "It takes a lot of friends to keep a light going. So everybody dressed up for dinner, music and a fashion show.", light: 0.8, hush: 0.2, crowd: 6, poses: ["talk", "clap", "cheer"], who: ["happy", "stand", "dance"] },
      { words: "But the Hush was close that night. By then, everybody knew: soon it would be time to leave Morgan Street.", light: 0.5, hush: 0.75, crowd: 6, poses: ["stand", "talk"], face: true }
    ],
    talk: [["start", "Look at us! So fancy."], ["lantern 1", "All these friends came to help."], ["lantern 2", "The runway is all yours. Strut!"], [0.73, "Brr. Did you feel that? The Hush is back."], ["bell", "Whatever comes next, we're together."]],
    big: "$71,000", after: "and more was raised to help keep classes going."
  },
  popups: {
    pages: [
      { words: "Boxes. Tape. One last look up at the white arches. Then it was time to leave Morgan Street.", theme: "studio", light: 0.2, hush: 0.7, crowd: 5, poses: ["carry", "stand", "carry"], props: [["crate", 126, 0], ["crate", -140, 0]] },
      { words: "And my light got very, very small.", light: 0.02, hush: 1, crowd: 0, xochi: 0.6, face: true },
      { words: "But look! The people were still there. So class went to them: a gallery that glowed pink, and a room with golden walls.", light: 0.4, hush: 0.3, crowd: 5, poses: ["warrior", "breathe", "cheer"],
        who: ["run", "run", "run"], props: [["marble", -142, 20]] }
    ],
    talk: [["start", "We left our room. And I'm so little again."], [0.155, "I can't see. Are you still there?"], [0.2, "Wait. A light! Somebody's there!"], ["lantern 1", "No arches here. But look who came!"], ["lantern 2", "Golden walls! I'm warm again."], ["bell", "We're still us!"]],
    big: HER.said.D.words, after: HER.said.D.under
  },
  ddlm: {
    pages: [
      { words: "In the fall, the Hush came to the park. But this time, nobody ran from it. They sat down with it.", light: 0.5, hush: 0.6, crowd: 6, poses: ["stand", "breathe"], face: true },
      { words: "On Día de los Muertos, people are quiet together. They remember the ones they love with marigolds, candles and yoga.", light: 0.65, hush: 0.15, crowd: 5, poses: ["breathe", "sway", "sit"], who: ["stand", "stand", "stand"] }
    ],
    talk: [["start", "Shh. This place is full of love."], [0.09, "Look, the Hush is walking with us. It's okay."], ["lantern 1", "Every candle is for somebody."], [0.6, "I'm glowing, and nobody is even moving!"], ["lantern 2", "Who do you remember?"], ["bell", "Gracias for walking with me."]],
    big: "3 nights", after: "before, friends made the calaveras and crosses by hand."
  },
  muralpark: {
    pages: [
      { words: "Then a door opened. Wooden beams. Brick walls. One big room at Mural Park, with nothing in it but an echo.", light: 0.6, hush: 0.95, crowd: 0, xochi: 1.1 },
      { words: "So friends came for three days to help set it up. Mats! Plants! Boxes and boxes and boxes!", light: 0.75, hush: 0.2, crowd: 7, poses: ["carry", "carry", "talk"], props: [["crate", 140, 0]] },
      { words: "Tonight the gold scissors are ready, and the whole room will count down. Hurry! They're waiting for us!", light: 0.85, hush: 0, crowd: 5, poses: ["film", "clap", "cheer"], who: ["stand", "happy", "happy"], ribbon: true }
    ],
    talk: [["start", "A new home! It smells like wood and paint."], ["lantern 1", "So much room! What should we put here?"], ["lantern 2", "Everybody we met came along! Even the Hush."], [0.775, "Listen! They're going to count down!"], ["won", "We're home."]],
    big: "1,004", after: "visits to class in the very first week at Mural Park.",
    ending: [
      { words: "And my light? Look around. My light is everybody.", light: 1, hush: 0, crowd: 9, poses: ["cheer", "dance", "clap"], who: ["happy", "happy", "happy"] },
      { words: "The Hush? It stayed! It comes at the end of every class, when everybody lies down and rests. That is the good kind of quiet.", light: 0.8, hush: 0.35, crowd: 6, poses: ["rest"], face: true, mats: true },
      { words: "This story is true. (Okay, I'm made up.) And somewhere, right now, somebody is rolling out a mat. Maybe next time it's you.", light: 1, hush: 0, crowd: 0, xochi: 1.45, button: "The end" }
    ]
  }
};

const FOUNDERS = ["margarita", "vanessa", "vero"];
const founderPuppet = id => buildPreset(HEROES.find(one => one.id === id));


// ==========================================================
//  THE PICTURE ON THE PAGE
// ==========================================================

const PAGE_ZOOM = 2.35;

// age is how long we have been on this page, so things can wake up while you read.
function drawBookPage(brush, level, page, t, age = 9) {
  page = { light: page.draw ? 0 : 0.5, hush: 0, poses: ["stand"], ...page };                    // whatever a page leaves out
  const wide = brush.canvas.width / PAGE_ZOOM, tall = brush.canvas.height / PAGE_ZOOM;
  const middle = wide / 2, floor = tall - 24;
  brush.save();
  brush.scale(PAGE_ZOOM, PAGE_ZOOM);

  // The world of this level, a little farther away than in the game.
  brush.save();
  brush.scale(tall / 540, tall / 540);
  Art.background(brush, { x: 500 + t * 6, y: 0, w: wide * 540 / tall, h: 540 }, page.theme || level.theme, t);
  brush.restore();
  drawPageHush(brush, page, wide, tall, t);
  Art.ground(brush, [{ x: -60, y: floor }, { x: middle, y: floor }, { x: wide + 60, y: floor }], tall + 60, page.theme || level.theme);

  if (page.draw) { brush.save(); page.draw(brush, wide, tall, t, age); brush.restore(); }      // a picture of its own
  const xochi = page.xochi !== false && (!page.draw || page.xochi || page.light > 0);             // xochi: false? Then she is not here
  if (xochi) drawPageLight(brush, page, middle, floor, t, age);
  drawPageCrowd(brush, level, page, middle, floor, t, age);
  for (const [what, x, up] of page.props || []) drawProp(brush, what, middle + x, floor - 2 - up, level.theme, t);
  if (page.who) drawPageFounders(brush, page, middle, floor, t);
  if (xochi) drawPageXochi(brush, page, middle, floor, t);
  brush.fillStyle = "rgba(43, 27, 51, " + Math.max(0, 1 - age * 2.5) + ")";      // a soft page turn
  brush.fillRect(0, 0, wide, tall);
  brush.restore();
}

function drawPageHush(brush, page, wide, tall, t) {
  if (!page.hush) return;
  brush.fillStyle = "rgba(92, 92, 118, " + page.hush * 0.72 + ")";
  brush.fillRect(0, 0, wide, tall);
  if (page.face) {
    brush.save();
    brush.translate(wide * 0.8 + Math.sin(t * 0.5) * 5, tall * 0.3);
    brush.scale(0.72, 0.72);
    drawHushFace(brush, 0, 0, t, 1);
    brush.restore();
  }
}

// People stand behind the founders. When there is light, they wake up one after another.
function drawPageCrowd(brush, level, page, middle, floor, t, age) {
  const style = (CROWDS[level.id] || level).style || "street", howMany = page.crowd || 0, spread = 318;
  for (let i = 0; i < howMany; i++) {
    const x = middle - spread / 2 + (i + 0.5) * spread / howMany, pose = page.poses[i % page.poses.length];
    const lit = page.light > 0.15 ? Math.max(0, Math.min(1, (age - 0.5 - Math.abs(x - middle) / 130) * 2)) : 0;
    if (page.mats || page.poses.includes("dog")) People.mat(brush, x, floor - 4, 0.8, Art.kit.pick(["#17b890", "#e4572e", "#7a5bb0", "#4c86c6"], i, 3));
    People.draw(brush, People.make((level.seed || level.order * 40) + i, style), pose, x, floor - 5 - (i % 2) * 3, t + i, { size: 0.86, awake: lit, flip: i % 3 === 1 });
  }
}

// Margarita is painted last, so she is in front.
function drawPageFounders(brush, page, middle, floor, t) {
  drawFounder(brush, "vanessa", page.who[1], middle - 78, floor - 1, 1, t + 0.4);
  drawFounder(brush, "vero", page.who[2], middle + 78, floor - 1, 1, t + 0.9);
  if (page.ribbon) drawRibbonBand(brush, middle, floor);
  drawFounder(brush, "margarita", page.who[0], middle, floor + 6, 1.2, t);
  if (page.ribbon) drawGoldScissors(brush, middle + 27, floor - 27, t);
}

// Alone on a page, Xochi stands in the middle. With people around, Xochi flies over them.
function xochiSpot(page, middle, floor, t) {
  if (page.xochi) return { x: middle, y: floor + 2, size: page.xochi };
  return { x: middle - 134 + Math.sin(t * 0.8) * 6, y: 52 + Math.sin(t * 1.7) * 4, size: 0.4 + page.light * 0.12 };
}

function drawPageLight(brush, page, middle, floor, t, age) {
  const { x, y, size } = xochiSpot(page, middle, floor, t), grow = Math.min(1, 0.4 + age);
  Art.kit.glow(brush, x, y - 40 * size, (40 + page.light * 120) * grow, "255, 214, 110", 0.4 + page.light * 0.5);
  Art.kit.glow(brush, x, y - 40 * size, 62 * size * grow, "255, 250, 215", 0.4 + page.light * 0.6);
}

function drawPageXochi(brush, page, middle, floor, t) {
  const { x, y, size } = xochiSpot(page, middle, floor, t), mood = page.light > 0.25 ? "happy" : "stand";
  drawFounder(brush, "mascot", page.xochi ? mood : "jump", x, y, size, t);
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
  if (level.friends === false || (!BOOK[level.id] && !level.extra)) return;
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
    if (world.hearts < Math.max(startHearts(), 3)) world.hearts++;   // a high five makes you feel better
    Sound.play("heart");
    burst(world, g.x, g.y - 60, 14, ["#ffd23f", "#ff5d8f", "#ffffff", "#5ad1c0"]);
    say(world, (g.x + h.x) / 2, g.y - 132, "High five!");
  },

  draw(ctx, g, t) {
    const cheering = g.party || (g.met && g.clock - g.met < 2.2);
    ctx.save();
    ctx.translate(g.x, g.y);
    drawAnyHero(ctx, founderPuppet(g.who), { ...actor(cheering ? "happy" : "stand", t + g.x), dir: g.dir }, t + g.x);
    ctx.restore();
  }
};
