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

// Xochi, the little light, tells the story.
// Xochi, the Hush and every neighbor and classmate are made up. Margarita, Vanessa and Vero are real,
// and what the neighbors did is true.
//
// pages: what you read before the level. The last page is the only one you see when you come back.
//    words   what it says
//    light   how big Xochi's light is, 0 to 1      hush   how gray the air is, 0 to 1
//    crowd   how many people, and their poses are in people.js. They wake up when there is more light.
//    seed    a number. Another number brings other people. Without it, they are the people of this chapter
//    gaps    true: with heroes in front, each friend stands where you can see the face (the places are in IN_THE_GAPS)
//    still   { x, speed, at, low }: the place behind them does not slide by, and nobody stands in front of one thing in it, like a sign you want to read.
//            x and speed: where that thing is in its level, and how fast that layer moves there.   at: how far from the middle it stands here. low: the same for a low picture
//    awake   true: this crowd is awake from the first moment. Nobody has to wake up here
//    shoes   true: this page is on a street, so people in yoga clothes wear shoes
//    who     what Margarita, Vanessa and Vero are doing (leave it out and they are not there. "" means: this one is not there)
//            "wave": they wave one after the other, when their name comes
//    props   things around them: [what, how far from the middle, how high]
//    button  the word on its button. Without it: "Next", and "Let's go" on the last page
//    draw    draw(brush, wide, tall, t): a picture of its own, on top of the place
//    look    { x, wide }: what an upright phone shows of that picture. x: how far from the middle, wide: how much of it (all of it is 357)
//    close   another way to bring a phone closer: the picture is only so many steps wide there, and draw gets that number as wide
//    low     true: draw paints a low picture. On a phone it stands at the bottom, and the place is above it
//    fly     [how far from the middle, how far from the top]: where Xochi flies in a high picture, when something stands at her usual place
//    flyLow  the same for a low picture: a tablet, or a big screen
//    xochi   how big Xochi is, alone in the middle. false: she is not on this page
//    story   true: this page only makes sense in the Story, after the chapters before it
// talk: what Xochi says while you play. When: "start", "lantern 1", "lantern 2", "bell", or a place from 0 to 1.
//    Two lines at once? Put them in a list: ["first", "second"]. Each one stays for its full time.
//    Some kids skip the pages, so these lines should tell the story, too.
// big and after: what really happened.   ending: pages after the level.
const BOOK = {
  villita: {
    pages: [
      { words: HER.herBlocks, light: 0.1, hush: 0.45, crowd: 4, poses: ["stand", "talk"], who: ["stand", "", ""] },
      { words: "But the city was full of the Hush. That's the gray quiet that comes when people feel alone.", light: 0, hush: 0.7, crowd: 7, poses: ["stand", "sit", "stand"], face: true },
      { words: "Then, in 2022, three people rolled out a few yoga mats in Little Village: Margarita, Vanessa and Vero.", light: 0.35, hush: 0.35, crowd: 4, poses: ["breathe", "sit"],
        who: ["wave", "wave", "wave"], props: [["marble", -30, 20], ["marble", 142, 20], ["marble", -142, 20]] },
      { words: "That was the start of the Latina Sweat Project: LSP. And I felt a spark!", light: 0.6, hush: 0.1, crowd: 5, poses: ["breathe", "cheer"], who: ["happy", "happy", "happy"], button: "Help Xochi grow" }
    ],
    talk: [["start", "See that gray cloud? That's the Hush."], [0.065, "They woke up, and I grew! Let's wake everybody!"], [0.12, "Some people are shy. Do what they ask!"], [0.185, "Stand still next to new friends. Let's breathe!"], ["lantern 1", "Look back! Everybody's moving."],
           ["lantern 2", "I feel bigger already."], ["bell", "Ring the bell! They're waiting for us."]],
    big: "2022", after: "is when it all began, with a few yoga mats in Little Village."
  },
  parks: {
    pages: [
      { words: "One class a month was not enough! More people wanted to move. Then more. Then even more.", light: 0.45, hush: 0.4, crowd: 8, poses: ["reach", "warrior", "tree"] },
      { words: "So class went to them, in parks and schools, with yoga mats to give away. Come on, let's wake everybody up!", light: 0.55, hush: 0.2, crowd: 5, poses: ["cheer", "dog", "clap"],
        who: ["run", "run", "jump"], props: [["marble", -142, 20]] }
    ],
    talk: [["start", "So many people want to move now! Who needs a mat?"], ["lantern 1", "People copy you. Try a jump!"], [0.55, "Spin, and they dance!"], ["lantern 2", ["The whole park is waking up.", "No cameras here today. Just a lot of mats!"]], ["bell", "Almost there!"]],
    big: "750", after: "yoga mats were given away in 2023, plus 100 snack packs for kids."
  },
  studio: {
    pages: [
      { words: "A light this big needs a room. So they opened Morgan Street Studio, the first nonprofit yoga studio in Pilsen!", light: 0.6, hush: 0.3, crowd: 3, poses: ["clap", "film"],
        who: ["happy", "happy", "dance"], props: [["marble", -142, 20]] },
      { words: "White arches up high, a gray floor, and mats from wall to wall.", light: 0.6, hush: 0.25, crowd: 6, poses: ["sit", "breathe"], mats: true },
      { words: "In January there were 25 classes, and no studio yet. Now there's a room, so let's fill it!", light: 0.65, hush: 0.2, crowd: 9, poses: ["warrior", "reach", "sit", "dog"] }
    ],
    talk: [["start", "Our own room! It echoes. Let's fill it up."], ["lantern 1", "Roll your mat a little closer. Make space!"], [0.6, ["Feel that? The room breathes together.", HER.likeHerStreet]], ["lantern 2", "Mats from wall to wall!"], ["bell", "Class is full!"]],
    big: "25 to 240", after: "classes a month. That is how much LSP grew in 2025, from January to December."
  },
  graduation: {
    pages: [
      { words: "Want to know a secret about light? It gets bigger when you share it.", light: 0.7, hush: 0.3, crowd: 0, xochi: 1.4 },
      { words: "On a pink, candlelit night, new yoga teachers graduated. Now they can light up a room, too!", light: 0.8, hush: 0.1, crowd: 6, poses: ["clap", "cheer", "sway"], gaps: true,
        who: ["happy", "dance", "happy"] },
      { words: "Tonight, one of them is you.", light: 0.9, draw: drawYouGraduate, story: true }
    ],
    talk: [["start", "Shh... so many candles. Even the Hush is listening."], ["lantern 1", "You all studied so hard for this."], [0.6, "Every new teacher is a new light."], ["lantern 2", "Clap for everybody!"], ["bell", "One more hug. Okay, ten more."]],
    big: "100", after: "teaching certifications earned so far, every one on a full scholarship."
  },
  sweatfest: {
    pages: [
      { words: "For one summer day, class had no walls at all. The whole street was the studio!", light: 0.85, hush: 0.15, crowd: 9, poses: ["dance", "pushup", "cheer", "warrior"], awake: true },
      { words: "It starts with a run at sunrise. It ends with a dance party at night. Ready? The sun is coming up!", light: 0.9, hush: 0, crowd: 5, poses: ["jog", "jog", "cheer"], gaps: true, who: ["run", "run", "run"], awake: true }
    ],
    talk: [["start", "Good morning, Pilsen!"], [0.3, "Water break! Then more running."], ["lantern 1", "Everybody came. Everybody!"], ["lantern 2", "I have NEVER been this big!"], ["bell", "Pachanga time!"]],
    big: "14 hours", after: "of moving together, from the sunrise run to the end of the dance party."
  },
  gala: {
    pages: [
      { words: "It takes a lot of friends to keep a light going. So everybody dressed up for dinner, music and a fashion show.", light: 0.8, hush: 0.2, crowd: 6, poses: ["talk", "clap", "cheer"], who: ["happy", "stand", "dance"] },
      { words: "But the Hush was close that night. By then, everybody knew: soon it would be time to leave Morgan Street.", light: 0.5, hush: 0.75, crowd: 6, poses: ["talk", "stand", "holdHand", "holdHand", "stand", "talk"], pairs: true, seed: 11202, face: true }
    ],
    talk: [["start", ["Look at us! So fancy.", "A museum, in fancy shoes. We brought the party."]], ["lantern 1", "All these friends came to help."], ["lantern 2", "The runway is all yours. Strut!"], [0.73, "Brr. Did you feel that? The Hush is back."], ["bell", "Whatever comes next, we're together."]],
    big: "$71,000", after: "and more was raised to help keep classes going."
  },
  popups: {
    pages: [
      { words: "Boxes. Tape. One last look up at the white arches. Then it was time to leave Morgan Street.", theme: "studio", light: 0.2, hush: 0.7, crowd: 5, poses: ["carry", "stand", "carry"], props: [["box", 126, 0], ["box", -140, 0]] },
      { words: "And my light got very, very small.", light: 0.02, hush: 1, crowd: 0, xochi: 0.6, face: true },
      { words: "But look! The people were still there. So class went to them: a gallery that glowed pink, and a room with golden walls.", light: 0.4, hush: 0.3, crowd: 5, poses: ["cheer", "warrior", "clap", "talk", "wave"], gaps: true,
        who: ["run", "run", "run"], props: [["marble", -142, 20]] },
      { words: "This time, neighbors opened their doors for us, like Chicago Art Department and Sanctuary Health.", draw: drawNeighborsDoors, close: 346 }
    ],
    talk: [["start", "We left our room. And I'm so little again."], [0.155, "I can't see. Are you still there?"], [0.2, "Wait. A light! Somebody's there!"], ["lantern 1", "No arches here. But look who came!"], ["lantern 2", "Golden walls! I'm warm again."], ["bell", "We're still us!"]],
    big: HER.said.D.words, after: HER.said.D.under
  },
  ddlm: {
    pages: [
      { words: "In the fall, the Hush came to the park. But this time, nobody ran from it. They sat down with it.", light: 0.5, hush: 0.6, crowd: 6, poses: ["stand", "breathe"], face: true },
      { words: "On Día de los Muertos, people are quiet together. They remember the ones they love with marigolds, candles and yoga.", light: 0.65, hush: 0.15, crowd: 5, poses: ["breathe", "sway", "sit", "stand", "stand"], gaps: true, who: ["stand", "stand", "stand"] }
    ],
    talk: [["start", "Shh. This place is full of love."], [0.09, "Look, the Hush is walking with us. It's okay."], ["lantern 1", "Every candle is for somebody."], [0.6, "I'm glowing, and nobody is even moving!"], ["lantern 2", "Who do you remember?"], ["bell", "Gracias for walking with me."]],
    big: "3 nights", after: "before, friends made the calaveras and crosses by hand."
  },
  muralpark: {
    pages: [
      { words: "Then a door opened. Wooden beams. Brick walls. One big space at Mural Park, with nothing in it but an echo.", light: 0.6, hush: 0.95, crowd: 0, xochi: 1.1 },
      { words: "So friends came to help set it up. Mats! Plants! Boxes and boxes and boxes!", light: 0.75, hush: 0.2, crowd: 7, poses: ["carry", "carry", "talk"], props: [["box", 140, 0]] },
      { words: HER.holdsOneOpen, draw: drawShutAndOpen, close: 250, story: true },
      { words: "Tonight the gold scissors are ready, and the whole room will count down. Hurry! They're waiting for us!", light: 0.85, hush: 0, crowd: 5, poses: ["film", "cheer", "clap"], gaps: true, close: 292, still: { x: 588, speed: 0.32, at: 104, low: 112 }, who: ["stand", "happy", "happy"], ribbon: true, year: "November 15, 2026" }
    ],
    talk: [["start", "A new home! It smells like wood and paint."], ["lantern 1", "So much room! What should we put here?"], ["lantern 2", "Everybody we met came along! Even the Hush."], [0.775, "Listen! They're going to count down!"], ["won", "We're home."]],
    big: "November 15, 2026", after: "LSP cut the ribbon on its new home at Mural Park.",
    ending: [
      { words: "And my light? Look around. My light is everybody.", light: 1, hush: 0, crowd: 9, poses: ["clap", "dance", "clap", "cheer", "dance", "cheer", "cheer", "dance", "cheer"], gaps: true, close: 292, still: { x: 588, speed: 0.32, at: -180, low: -180 },
        who: ["happy", "happy", "happy"], year: "November 15, 2026" },
      { words: "The Hush? It stayed! It comes at the end of every class, when everybody lies down and rests. That is the good kind of quiet.", light: 0.8, hush: 0.35, crowd: 6, poses: ["rest"], face: true, mats: true },
      { words: "This story is true. I'm made up, and so are a few friends you met. And somewhere, right now, somebody is rolling out a mat. Maybe next time it's you.", light: 1, hush: 0, crowd: 0, xochi: 1.45, button: "The end" }
    ]
  }
};

// In the chapter before this one you decided about a wall. Here she says what came of it.
if (TWEAKS.showWall !== false) BOOK.muralpark.talk[1][1] = [BOOK.muralpark.talk[1][1], "No wall in the middle. Just room!"];

const FOUNDERS = ["margarita", "vanessa", "vero"];
const founderPuppet = id => buildPreset(HEROES.find(one => one.id === id));


// ==========================================================
//  THE PICTURE ON THE PAGE
// ==========================================================

// How much you see of a page, in steps. On a big screen it is wide by tall. An upright phone comes closer, or everybody would be tiny:
// it shows close steps from left to right. A page with a picture of its own is shown whole, until its look says what may stay outside.
// youToo: that much when you stand between the three founders, so nobody is cut off.
const PAGE_SIZE = { wide: 357, tall: 162, close: 240, youToo: 292, ground: 0.13 };      // ground: so much of a high picture is the floor
const isHigh = tall => tall > 200;                         // the picture of an upright phone

// The size of the picture in steps, how big one step is, and where the picture begins on the left.
function pageWindow({ width, height }, { look, close, draw, who }) {
  const closest = look && look.wide || close || (draw ? PAGE_SIZE.wide : who && youOnPages() ? PAGE_SIZE.youToo : PAGE_SIZE.close);
  const seen = Math.max(PAGE_SIZE.tall * width / height, closest), wide = look ? Math.max(PAGE_SIZE.wide, seen) : seen;
  const most = (wide - seen) / 2, x = look ? Math.max(-most, Math.min(most, look.x || 0)) : 0;
  return { zoom: width / seen, wide, tall: seen * height / width, left: most + x };
}

// age is how long we have been on this page, so things can wake up while you read.
function drawBookPage(brush, level, page, t, age = 9) {
  page = { light: page.draw ? 0 : 0.5, hush: 0, poses: ["stand"], ...page };                    // whatever a page leaves out
  const glass = pageWindow(brush.canvas, page), { zoom, wide, tall, left } = glass, middle = wide / 2, near = Math.max(middle - 134, left + 40);
  const floor = tall - (page.draw ? 24 : Math.max(24, tall * PAGE_SIZE.ground));
  if (isHigh(tall) && page.truth && !page.draw && !Story.isCalm()) page.xochi = 1.2;                                       // a true card with a tall picture: she stands in the middle of it
  brush.save();
  brush.scale(zoom, zoom);
  brush.translate(-left, 0);

  drawPageWorld(brush, page.theme || level.theme, glass, t, page.still);
  drawPageHush(brush, page, wide, tall, floor, t);
  Art.ground(brush, [{ x: -60, y: floor }, { x: middle, y: floor }, { x: wide + 60, y: floor }], tall + 60, page.theme || level.theme);

  if (page.draw) {                                         // a picture of its own. low: it stands at the bottom of a high picture, and the world of this chapter is above it
    const high = page.low ? PAGE_SIZE.tall : tall;
    brush.save();
    brush.translate(0, tall - high);
    page.draw(brush, wide, high, t, age);
    brush.restore();
  }
  const xochi = page.xochi !== false && (!page.draw || page.xochi || page.light > 0);             // xochi: false? Then she is not here
  if (xochi) drawPageLight(brush, page, xochiSpot(page, middle, near, floor, t), age);
  drawPageCrowd(brush, level, page, middle, floor, t, age, page.gaps && gapsNow(page, middle, near, floor, tall));
  for (const [what, x, up] of page.props || []) drawProp(brush, what, middle + stayIn(x, middle - 26), floor - 2 - up, level.theme, t);
  if (page.who) drawPageFounders(brush, page, middle, floor, t, age);
  if (xochi) drawPageXochi(brush, page, xochiSpot(page, middle, near, floor, t), t);
  brush.fillStyle = "rgba(43, 27, 51, " + Math.max(0, 1 - age * 2.5) + ")";      // a soft page turn
  brush.fillRect(0, 0, wide, tall);
  brush.restore();
}

// The world of this level, a little farther away than in the game. It moves so slowly that twelve pictures in a second are enough.
// The people in front of it move as smoothly as always.
const pageWorld = document.createElement("canvas"), WORLD_PICTURES = 12;
let worldWas = "";
function drawPageWorld(brush, theme, { zoom, wide, tall, left }, t, still) {
  const x = still ? (still.x + PLACE_LONG - (wide / 2 + stillAt(still, tall)) * 540 / tall) / still.speed : 500 + t * 6;
  const { width, height } = brush.canvas, now = [theme, width, height, zoom, still && x, Math.floor(t * WORLD_PICTURES)].join();
  if (now !== worldWas) {
    worldWas = now;
    if (pageWorld.width !== width || pageWorld.height !== height) Object.assign(pageWorld, { width, height });
    const pen = pageWorld.getContext("2d"), size = zoom * tall / 540;
    pen.setTransform(size, 0, 0, size, -left * zoom, 0);
    Art.background(pen, { x, y: 0, w: wide * 540 / tall, h: 540 }, theme, t);
  }
  brush.drawImage(pageWorld, left, 0, width / zoom, tall);
}

// A page can hold its place still (still, see the top). So long is the picture of a place before it starts again: one time around, and we are inside for sure.
const PLACE_LONG = 1600;
const stillAt = (still, tall) => isHigh(tall) ? still.at : still.low;

// Nothing stands outside a narrow picture.
function stayIn(x, most) { return Math.max(-most, Math.min(most, x)); }

// The sleeping cloud floats over the heads. Is there no room up there? Then it is a smaller cloud.
function drawPageHush(brush, page, wide, tall, floor, t) {
  if (!page.hush) return;
  brush.fillStyle = "rgba(92, 92, 118, " + page.hush * 0.72 + ")";
  brush.fillRect(0, 0, wide, tall);
  if (page.face) {
    const over = page.crowd && !page.poses.includes("rest") ? floor - 82 : tall, size = Math.min(0.72, over / 122);
    brush.save();
    brush.translate(Math.min(wide * 0.8, wide - 66) + Math.sin(t * 0.5) * 5, Math.min(tall * 0.3, over - 60 * size));
    brush.scale(size, size);
    drawHushFace(brush, 0, 0, t, 1);
    brush.restore();
  }
}

// People stand behind the founders. When there is light, they wake up one after another.
// Is a high picture too narrow for all of them? Then every second one steps back into a row of their own.
// pairs: they stand two and two and look at each other, like people who talk.
// Under real words somebody said (quote) nobody has to wake up first: they all have their colors right away.
// places: where everybody stands, from gapsNow. Without them they stand in a row.
function drawPageCrowd(brush, level, page, middle, floor, t, age, places) {
  const style = (CROWDS[level.id] || level).style || "street", howMany = places ? places.length : page.crowd || 0, spread = Math.min(318, middle * 2 - 14);
  const back = floor > 180 && spread / howMany < (page.poses.includes("rest") ? 70 : 34) ? 30 : 3;      // who lies down needs more room
  const people = Array.from({ length: howMany }, (_, i) => i), number = page.seed || level.seed || (level.order || 0) * 40;
  if (places) people.sort((a, b) => places[b][1] - places[a][1]);            // whoever is farthest away is painted first
  else if (back > 3) people.sort((a, b) => b % 2 - a % 2);                    // the row in the back is painted first
  for (const i of people) {
    const pose = page.poses[i % page.poses.length];
    let x = middle - spread / 2 + (i + 0.5) * spread / howMany + (page.pairs ? 6 - i % 2 * 12 : 0), up = i % 2 * back, size = 0.86;
    if (places) {
      x = middle + places[i][0];
      up = places[i][1] + (SITTING.includes(pose) ? 16 : 0);                 // you see less of somebody who sits, so they get a higher place
      size *= howFar(places[i][1]);
    }
    const lit = page.quote || page.awake ? 1 : page.light > 0.15 ? Math.max(0, Math.min(1, (age - 0.5 - Math.abs(x - middle) / 130) * 2)) : 0;
    if (page.mats || page.poses.includes("dog")) People.mat(brush, x, floor - 4 - (back > 3 ? up : 0), 0.8, Art.kit.pick(["#17b890", "#e4572e", "#7a5bb0", "#4c86c6"], i, 3));
    const who = People.make(number + i, style);
    if (page.shoes && !who.shoes) who.shoes = "#f4efe6";
    People.draw(brush, who, pose, x, floor - 5 - up, t + i, { size, awake: lit, flip: page.pairs ? i % 2 === 1 : i % 3 === 1 });
  }
}

// Behind heroes most of a friend is hidden. So here is a place for each of them where you see the face: in the gap between two heads, or higher than the heads.
// [how far from the middle, how far up]. The best places come first. Is one of them not free on a page? Then the next one is taken.
const IN_THE_GAPS = {
  three:    [[-47, 32], [40, 35], [107, 21], [71, 66], [2, 82], [-111, 20], [-82, 70], [172, 14], [140, 34], [38, 98], [-36, 96], [134, 62]],
  threeRun: [[-37, 53], [43, 51], [108, 27], [73, 72], [4, 82]],
  four:     [[-30, 40], [46, 40], [119, 13], [82, 75], [-82, 41], [-54, 80], [10, 84], [158, 24], [132, 64], [-118, 70], [46, 104]],
  fourRun:  [[0, 53], [76, 51], [-54, 51], [-104, 40], [126, 45], [38, 85]],
  wide:     [[-30, 40], [46, 40], [119, 13], [158, 23], [196, 14], [-160, 20], [82, 75], [-82, 41], [-54, 80], [10, 84], [132, 64], [-118, 70]],      // a tablet: room at the side, so nobody has to stand high up
  wideRun:  [[-30, 40], [46, 40], [119, 13], [158, 23], [196, 14], [82, 75], [-94, 50]]           // the same, for four who run
};
const SITTING = ["sit", "breathe", "sway", "reach"];
const howFar = up => 1 - up * 0.004;                       // whoever stands higher is farther away. So they look a little smaller, too
const headUp = up => up + 5 + 62 * howFar(up);             // so high is their head
const PLACE_FLOOR = 0.6;                                   // so far down in the picture the floor of a place begins. Nobody stands on the wall behind it

function gapsNow(page, middle, near, floor, tall) {
  const run = page.who.includes("run"), close = runClose(page, middle), xochi = xochiSpot(page, middle, near, floor, 0), taken = [];
  const most = Math.max(54, floor - tall * PLACE_FLOOR);
  const wide = middle > 190;                               // a tablet
  for (const [x, high] of IN_THE_GAPS[youOnPages() ? close ? "fourRun" : run ? "wideRun" : wide ? "wide" : "four" : run ? "threeRun" : "three"]) {
    const up = Math.min(high, most), farFrom = (other, otherUp, steps) => Math.hypot(x - other, headUp(up) - otherUp) > steps;
    const seen = Math.abs(x) < middle - 8 && farFrom(xochi.x - middle, floor - xochi.y + 35 * xochi.size, 38) && taken.every(one => farFrom(one[0], headUp(one[1]), 21));
    const inTheWay = page.still && Math.abs(x - stillAt(page.still, tall)) < 38 && headUp(up) + 14 > floor - tall * PLACE_FLOOR;      // in front of the thing you should see
    if (seen && !inTheWay && taken.length < page.crowd) taken.push([x, up]);
  }
  return taken;
}

// First Margarita is in the middle. From the empty mat on it is you, and she stands at your side.
// Whoever is in the middle is painted last, so nobody is in front of them.
const WITH_YOU = { vanessa: -116, margarita: -62, vero: 78, you: 4 };       // how far from the middle, when there are four of you
const YOU_RUN = { vanessa: -86, margarita: -36, vero: 104, you: 34 };       // hair flies behind you when you run. So in a narrow picture everybody runs closer together
const runClose = (page, middle) => page.who[1] === "run" && middle < 170;
function drawPageFounders(brush, page, middle, floor, t, age) {
  const [margarita, vanessa, vero] = page.who.map((action, i) => action === "wave" && !isTheirName(i, age) ? "stand" : action);
  const you = youOnPages(), at = you ? runClose(page, middle) ? YOU_RUN : WITH_YOU : { vanessa: -78, margarita: 0, vero: 78 }, is = id => Boolean(you) && you.id === id;      // are you one of the three? Then you are there only once
  if (vanessa && !is("vanessa")) drawFounder(brush, "vanessa", vanessa, middle + at.vanessa, floor - 1, 1, t + 0.4);
  if (vero && !is("vero")) drawFounder(brush, "vero", vero, middle + at.vero, floor - 1, 1, t + 0.9);
  if (page.ribbon) drawRibbonBand(brush, middle, floor);
  if (margarita) drawFounder(brush, "margarita", margarita, middle + at.margarita, floor + (you ? 3 : 6), you ? 1.08 : 1.2, t);
  if (page.ribbon) drawGoldScissors(brush, middle + at.margarita + 27, floor - 27, t);
  if (you) drawHeroOnPage(brush, you, margarita || "stand", middle + at.you, floor + 6, you.id === "mascot" ? 0.92 : 1.2, t + 0.2);      // Xochi is as wide as two people
}

// Who stands in the middle: the hero of your Story. null: the story is still about Margarita, or you are her.
function youOnPages() {
  const you = Story.isOn() && (Story.chapter() || {}).you ? heroNow() : null;
  return you && you.id !== "margarita" ? you : null;
}

// Margarita, then Vanessa, then Vero, and then all three. After that it starts again.
function isTheirName(number, age) {
  const turn = Math.max(0, age - 1) / 1.15 % 4.4;                          // each one waves for 1.15 seconds
  return age > 1 && (turn > 3 || Math.floor(turn) === number);
}

// Alone on a page, Xochi stands in the middle. With people around, Xochi flies over them, near the left edge.
function xochiSpot(page, middle, near, floor, t) {
  if (page.xochi) return { x: middle, y: floor + 2, size: page.xochi };
  const own = floor > 280 ? page.fly : floor < 170 ? page.flyLow : null;
  const [x, y] = own ? [middle + own[0], own[1]] : [near, Math.max(52, floor - 190)];
  return { x: x + Math.sin(t * 0.8) * 6, y: y + Math.sin(t * 1.7) * 4, size: 0.4 + page.light * 0.12 };
}

function drawPageLight(brush, page, { x, y, size }, age) {
  const grow = Math.min(1, 0.4 + age);
  Art.kit.glow(brush, x, y - 40 * size, (40 + page.light * 120) * grow, "255, 214, 110", 0.4 + page.light * 0.5);
  Art.kit.glow(brush, x, y - 40 * size, 62 * size * grow, "255, 250, 215", 0.4 + page.light * 0.6);
}

function drawPageXochi(brush, page, { x, y, size }, t) {
  const mood = page.light > 0.25 ? "happy" : "stand";
  drawFounder(brush, "mascot", page.xochi ? mood : "jump", x, y, size, t);
}

function drawProp(brush, what, x, y, theme, t) {
  if (what === "marble") Art.marble(brush, { x, y, i: 0 }, t, theme);
  if (what === "crate") Art.crate(brush, { x: x - 22, y: y - 44, w: 44, h: 44 }, theme);
  if (what === "box") drawTapedBox(brush, x, y);
  if (what === "spring") Art.spring(brush, { x, y, squash: 0 }, t, theme);
  if (what === "pinata") Art.pinata(brush, { x, y }, t);
}

// A plain cardboard box for moving, with tape over the lid.
function drawTapedBox(brush, x, y) {
  const parts = [["#2b1b33", -26, -44, 52, 44], ["#d9a566", -23, -41, 46, 38], ["#e8bd84", -23, -41, 46, 9], ["#b98249", -23, -32, 46, 2], ["#fff4e1", -6, -41, 12, 19], ["#b98249", 9, -13, 10, 2], ["#b98249", 9, -9, 10, 2]];
  for (const [color, left, top, wide, high] of parts) {
    brush.fillStyle = color;
    brush.fillRect(x + left, y + top, wide, high);
  }
}

// The red ribbon for the big day, tied between two gold posts.
function drawRibbonBand(brush, middle, floor) {
  const far = Math.min(132, middle - 12);                 // the posts stand so far from the middle
  brush.lineCap = brush.lineJoin = "round";
  for (const side of [-1, 1]) {
    for (const [color, wide] of [["#2b1b33", 9], ["#ffc94d", 4.5]]) {
      brush.strokeStyle = color;
      brush.lineWidth = wide;
      brush.beginPath();
      brush.moveTo(middle + side * far, floor + 1);
      brush.lineTo(middle + side * far, floor - 44);
      brush.stroke();
    }
  }
  for (const [color, wide] of [["#2b1b33", 13], ["#e0343f", 8]]) {
    brush.strokeStyle = color;
    brush.lineWidth = wide;
    brush.beginPath();
    brush.moveTo(middle - far, floor - 36);
    brush.quadraticCurveTo(middle, floor - 10, middle + far, floor - 36);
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

function drawFounder(brush, id, action, x, y, size, t) { drawHeroOnPage(brush, founderPuppet(id), action, x, y, size, t); }

function drawHeroOnPage(brush, one, action, x, y, size, t) {
  const how = actor(action, t);
  if (action === "wave" || action === "holdDoor") how.pose = action;       // a pose of the class (puppet.js)
  brush.save();
  brush.translate(x, y);
  brush.scale(size, size);
  drawAnyHero(brush, one, how, t);
  brush.restore();
}


// ==========================================================
//  PAGES WITH A PICTURE OF THEIR OWN
//  0, 0 is the top left corner of the picture. floor is where people stand.
// ==========================================================

const PAGE_INK = "#2b1b33";


// Graduation: your class claps, and the light is on you. Everybody in this row can teach now.
function drawYouGraduate(brush, wide, tall, t) {
  const middle = wide / 2, floor = tall - 24;
  Art.kit.glow(brush, middle, floor - 50, 150, "255, 226, 150", 0.9);
  [["mate1", -138], ["mate2", -97], ["mate3", -56], ["mate4", 50], ["mate5", 90]].forEach(([who, dx], i) => {
    drawPerson(brush, who, i % 2 ? "cheer" : "clap", middle + dx, floor - 4 - (i % 2) * 3, t + i, { size: 0.8, flip: dx > 0 });
  });
  drawPerson(brush, "margarita", "clap", middle + 130, floor + 2, t, { size: 0.9, flip: true });
  drawPerson(brush, "you", "cheer", middle, floor + 8, t, { size: 1.08 });
}

// Pop-Up Weeks: one room glows pink, one glows like gold. A neighbor holds each door for us, and here we come with our mats.
// The doors and the sleeves have the same colors as the two in the level (story/lamp-popups.js).
const DOOR_FRIENDS = [
  { ...People.make(4, "street", "shoes"), hairdo: "bun", hair: "#2a1a1c", skin: "#b97a4a", top: "#7a4fb0", cut: "skirt", bottom: "#3a5580", glasses: false, size: 1 },
  { ...People.make(9, "street", "shoes"), hairdo: "short", hair: "#b9b4b8", skin: "#e0a878", top: "#17876f", cut: "pants", bottom: "#2f2a3a", glasses: true, size: 1 }
];
function drawNeighborsDoors(brush, wide, tall, t) {
  const middle = wide / 2, floor = tall - 24, high = floor - 14;
  Art.kit.box(brush, 0, 0, middle, high, "#a96b6e");                       // two walls, and one sidewalk in front of them
  Art.kit.box(brush, middle, 0, middle, high, "#8a5a34");
  Art.kit.box(brush, 0, high, wide, tall - high, "#b7a9ab");
  Art.kit.line(brush, middle, 0, middle, high, 3, PAGE_INK);
  Art.kit.line(brush, 0, high, wide, high, 3, PAGE_INK);
  drawPageDoor(brush, middle - 104, high, 66, 104, { room: "#ffd3ec", light: "255, 214, 232", door: "#4c7680", side: -1, friend: DOOR_FRIENDS[0] }, t);
  drawPageDoor(brush, middle + 104, high, 66, 104, { room: "#ffe7a8", light: "255, 240, 190", door: "#a4632f", side: 1, friend: DOOR_FRIENDS[1] }, t + 2);
  Art.kit.glow(brush, middle, 38, 62, "255, 226, 150", 0.8);               // Xochi flies between the doors, so you see both
  drawFounder(brush, "mascot", "jump", middle, 56 + Math.sin(t * 1.7) * 3, 0.46, t);
  drawPerson(brush, "margarita", "carryMat", middle - 54, floor + 5, t, { size: 0.82, flip: true });
  drawPerson(brush, "vero", "carryMat", middle + 52, floor + 5, t + 0.5, { size: 0.8 });
  drawPerson(brush, "you", "carryMat", middle, floor + 14, t + 0.2, { size: heroNow().id === "mascot" ? 0.62 : 0.9 });      // Xochi is as wide as two people
}

// Mural Park: on the left a gray office door that stayed shut. On the right she holds a door open, and there is light behind it.
function drawShutAndOpen(brush, wide, tall, t) {
  const { box, line, inked, roundBox } = Art.kit, middle = wide / 2, floor = tall - 30, left = middle / 2, right = middle * 1.5;
  box(brush, 0, 0, middle, tall, "#9d9aab");
  box(brush, 0, floor, middle, tall, "#7d798e");
  line(brush, 0, floor, middle, floor, 3, PAGE_INK);
  inked(brush, () => roundBox(brush, left - 42, floor - 116, 84, 116, 4), "#5f5b74", 3, PAGE_INK);
  inked(brush, () => brush.rect(left - 33, floor - 107, 66, 107), "#7b7791", 3, PAGE_INK);
  for (const x of [left - 24, left + 4]) {                                 // two sleepy windows
    inked(brush, () => roundBox(brush, x, floor - 92, 20, 28, 3), "#c4c1d2", 2.6, PAGE_INK);
    inked(brush, () => roundBox(brush, x, floor - 92, 20, 13, 3), "#5f5b74", 2.6, PAGE_INK);
  }
  inked(brush, () => roundBox(brush, left - 15, floor - 50, 30, 8, 3), "#4a4660", 2.6, PAGE_INK);      // a slot for papers
  inked(brush, () => Art.kit.circle(brush, left + 25, floor - 38, 3.4), "#c4c1d2", 2.2, PAGE_INK);

  box(brush, middle, 0, middle, tall, "#c67c5c");                          // brick
  for (let row = 0; row * 15 < floor - 10; row++) for (let i = 0; i < 7; i++) box(brush, middle + 4 + i * 30 - row % 2 * 15, 4 + row * 15, 24, 2, "rgba(94, 44, 40, 0.28)");
  box(brush, middle, floor, middle, tall, "#dccfb8");
  line(brush, middle, floor, wide, floor, 3, PAGE_INK);
  drawPageDoor(brush, right + 27, floor, 54, 118, { room: "#fbe3a4", light: "255, 250, 222", door: "#2a8f86", side: 1 });
  Art.kit.glow(brush, right - 27, floor, 44, "255, 236, 170", 0.9);        // light under the door that is still shut
  inked(brush, () => brush.rect(right - 54, floor - 118, 54, 114), "#2a8f86", 3, PAGE_INK);
  box(brush, right - 52, floor - 4, 50, 4, "#fff0b8");
  for (const [up, long] of [[104, 46], [50, 38]]) inked(brush, () => roundBox(brush, right - 45, floor - up, 30, long, 2), "#37a89c", 2.4, "#1d6b65");
  inked(brush, () => roundBox(brush, right - 10, floor - 70, 5, 30, 2), "#ffd23f", 2.2, PAGE_INK);
  drawFounder(brush, "margarita", "holdDoor", right + 34, floor + 14, 1.1, t);
  line(brush, middle, 0, middle, tall, 5, PAGE_INK);
}

// A doorway full of light, and its door wide open. side: where the door hangs, -1 is left and 1 is right.
// friend: somebody who holds the door for us (a person of People.make). They stand in the doorway, so you see who it is.
function drawPageDoor(brush, x, floor, wide, tall, { room, light, door, side, friend }, t = 0) {
  const { toy, inked, polygon, glow } = Art.kit, hinge = x + side * wide / 2, edge = hinge + side * wide * 0.42;
  toy(brush, () => brush.rect(x - wide / 2, floor - tall, wide, tall), room, 3, PAGE_INK, () => glow(brush, x, floor - tall * 0.45, wide, light, 1));
  brush.fillStyle = "rgba(" + light + ", 0.6)";                            // and it falls on the floor
  brush.beginPath();
  polygon(brush, [x - wide / 2, floor + 1, x + wide / 2, floor + 1, x + wide * 0.8, floor + 34, x - wide * 0.8, floor + 34]);
  brush.fill();
  inked(brush, () => polygon(brush, [hinge, floor, edge, floor + 8, edge, floor - tall - 7, hinge, floor - tall]), door, 3, PAGE_INK);
  inked(brush, () => polygon(brush, [edge - side * 8, floor - tall * 0.34, edge - side * 4, floor - tall * 0.33, edge - side * 4, floor - tall * 0.58, edge - side * 8, floor - tall * 0.57]), "#ffd23f", 2, PAGE_INK);
  if (friend) People.draw(brush, friend, "holdDoor", x + side * 14, floor + 5, t, { size: 0.9, flip: side < 0, ink: true });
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
