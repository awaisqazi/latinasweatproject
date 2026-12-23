// ============================================================
//  CARRY: what comes along.
//  First there is one bag with two pockets. Later there is a van
//  with four seats. You can never take everything, and there is
//  no wrong choice.
//
//  A chapter says  ["pack", "bag"]  or  ["pack", "van"]  in its
//  steps, and this page opens. Later its rooms ask:
//
//      if (Carry.isPacked("speaker")) { ... }
//      Carry.draw(brush, "speaker", x, y, size, t);
//
//  In a running level the van stands at the start, and everything
//  you packed jumps out of it to you (carryVan, carryHands). What it
//  does then is in story/lamp-parks.js and story/lamp-lawn.js.
//
//  Try this: change a price, or give the bag a third thing in
//  POCKETS. Or make LOUDER bigger. Or add a thing: one line in
//  CARRY, one in THINGS.
// ============================================================

const POCKETS = 2;                         // in the bag
const SEATS = 4;                           // in the van
const LOUDER = 1.4;                        // with the speaker people hear you from so much farther away
const FILLS = "mats";                      // these sit down on every seat of the van that nobody else wants

// where:  "bag" fits into the bag and into the van, "van" only into the van, "worn" needs no room at all
// given:  everybody has it          lent:  Xochi lends it to you when you own nothing yet, and it may stay as long as you pack it
// bag, van:  the words under it on each page          from:  the first chapter that has a use for it. Before that it is not on the page
const CARRY = [
  { id: "mats",       name: "More mats",           where: "bag",  price: 0,  seats: 1, given: true,  bag: "Bring more mats.",       van: "Mats to give away" },
  { id: "speaker",    name: "Small speaker",       where: "bag",  price: 25, seats: 1, given: false, bag: "Bring the music.",       van: "Speaker", lent: true },
  { id: "warm",       name: "Warm things",         where: "bag",  price: 25, seats: 1, given: false, bag: "Bring something warm.",  van: "Picnic blankets" },
  { id: "snacks",     name: "Snacks to share",     where: "bag",  price: 25, seats: 1, given: false, bag: "Bring a snack.",         van: "Snacks" },
  { id: "outfits",    name: "Her teaching outfit", where: "worn", price: 20, seats: 0, given: false, bag: "Her teaching outfit" },
  { id: "posters",    name: "Posters",             where: "van",  price: 40, seats: 1, given: false, van: "Posters" },
  { id: "shirts",     name: "Shirts",              where: "van",  price: 60, seats: 1, given: false, van: "Shirts" },
  { id: "bigSpeaker", name: "Big speaker",         where: "van",  price: 80, seats: 2, given: false, van: "Big speaker", from: "lawn" }      // the first thing that needs two seats
];

const OUTFIT_COLORS = ["#e4572e", "#7a5bb0", "#4c86c6", "#f2b134"];       // the outfit on the hanger. Tap it for the next color

const Carry = (() => {
  const kit = Art.kit;
  const { inked, toy, roundBox, circle, oval, box, line, polygon, darker, lighter, SHADOW, INK } = kit;
  const PLUM = "#2b1b33", CREAM = "#fff4e1", SUN = "#ffd23f";
  const HOP = 0.42;                        // seconds a thing is in the air
  const WAVE = 2.4;                        // seconds Xochi waves when her speaker goes home
  const LABEL_AIR = 18, LEAST_AIR = 6;     // free space between the words of two things. LEAST_AIR is for a small phone
  const POOR = 1.1;                        // seconds the price and your coins show that it is not enough
  const THINKING = 30;                     // quiet seconds before the bag closes by itself. Choosing takes a while

  const rowOf = id => CARRY.find(row => row.id === id);
  const now = () => boxes.carry;


  // ==========================================================
  //  WHAT YOU HAVE, AND WHAT COMES ALONG
  // ==========================================================

  const owns = (id, mine) => (mine || now()).owned.includes(id) || Boolean((rowOf(id) || {}).given);
  const isLent = (id, mine = now()) => Boolean((rowOf(id) || {}).lent) && !mine.owned.includes(id)
    && (mine.bag.includes(id) || mine.van.includes(id) || !CARRY.some(row => row.where === "bag" && mine.owned.includes(row.id)));
  const canBring = (id, mine) => owns(id, mine) || isLent(id, mine);

  // how.boxes: so many seats of the van are taken by boxes already.
  const boxesIn = (where, how) => where === "van" ? Math.max(0, Math.min(SEATS - 1, Math.floor((how || {}).boxes) || 0)) : 0;
  const roomIn = (where, how) => (where === "bag" ? POCKETS : SEATS) - boxesIn(where, how);
  const isNeeded = row => !row.from || LAMPS.indexOf(lampNow()) >= LAMPS.indexOf(row.from);
  const fitsIn = (row, where) => isNeeded(row) && (row.where === "bag" || row.where === where);
  const seatsOf = list => list.reduce((sum, id) => sum + rowOf(id).seats, 0);

  // Your last choice. Did you never choose? Then what is given comes first, then what is lent, then what is yours.
  // Did you choose for the van, and there is still a free seat? Then only mats sit down there, just like on the page.
  function packed(where, how) {
    const list = [], most = roomIn(where, how), fits = CARRY.filter(row => fitsIn(row, where) && canBring(row.id)), byKind = kind => fits.filter(kind).map(row => row.id);
    const mine = now()[where].filter(id => fits.some(row => row.id === id)), chose = where === "van" && mine.length > 0;
    const wanted = chose ? [...mine, FILLS] : [...mine, ...byKind(row => row.given), ...byKind(row => row.lent), ...byKind(() => true)];
    for (const id of wanted) if (!list.includes(id) && seatsOf([...list, id]) <= most) list.push(id);
    return list;
  }

  // The chapter we are in, also when the Story sleeps.
  function lampNow() {
    const story = Story.now(), level = LEVELS[levelNumber] || {};
    return story ? story.lamp : world && world.room ? (ROOMS[world.id] || {}).chapter : level.lamp || level.id;
  }

  // Is it the bag or the van today? The steps of the chapter know: the last "pack" before the step you are in.
  function carrierNow() {
    const story = Story.now(), steps = (CHAPTERS[lampNow()] || { steps: [] }).steps, before = story ? steps.slice(0, story.step + 1) : steps;
    const packs = one => one[0] === "pack" && ["bag", "van"].includes(one[1]);
    const step = [...before].reverse().find(packs) || steps.find(packs);
    return step ? [step.slice(1)] : [["bag"], ["van"]];
  }

  function isPacked(id) {
    if ((rowOf(id) || {}).where === "worn") return now().outfit === id;
    return carrierNow().some(([where, how]) => packed(where, how).includes(id));
  }

  // Things you carry never go into savings.owned. That list is only for My room.
  function buy(row) {
    if (!payCoins(row.price)) return false;                    // shop.js pays and saves first
    now().owned.push(row.id);
    keepBox("carry");
    return true;
  }

  // A saved box with strange things in it? Good things stay, the rest goes. Things of a newer game are kept, too.
  function tidy(mine) {
    const names = list => [...new Set(list.filter(id => typeof id === "string"))];
    mine.owned = names(mine.owned);
    for (const where of ["bag", "van"]) {
      let left = roomIn(where);
      mine[where] = names(mine[where]).filter(id => {
        const row = rowOf(id);
        if (row ? !(row.where === "bag" || row.where === where) || !canBring(id, mine) : !mine.owned.includes(id)) return false;
        left -= row ? row.seats : 1;
        return left >= 0;
      });
    }
    if (mine.outfit && (!rowOf(mine.outfit) || !mine.owned.includes(mine.outfit))) mine.outfit = "";
    if (!OUTFIT_COLORS[mine.color]) mine.color = 0;
    return mine;
  }
  BOX_TIDY.carry = tidy;
  tidy(now());                             // saves.js opened the box before this table was here

  // The color she wears today, for drawPerson. Nothing when she has no outfit.
  const outfitColor = () => now().outfit ? OUTFIT_COLORS[now().color] : undefined;


  // ==========================================================
  //  THE THINGS. Each one stands on 0, 0 and is about 84 tall
  // ==========================================================

  const MAT_COLORS = [["#17b890", "#f2b134", "#e4572e"], ["#7a5bb0", "#4c86c6", "#d9567a"], ["#d9567a", "#17b890", "#4c86c6"], ["#f2b134", "#e4572e", "#7a5bb0"]];

  const THINGS = {
    mats(b, t, which = 0) { MAT_COLORS[which % 4].forEach((color, i) => rolledMat(b, [-3, 5, -1][i], -13 - i * 25, color)); },

    speaker(b, t) {
      const boom = thump(t);
      line(b, -20, -66, -20, -80, 8, INK); line(b, 20, -66, 20, -80, 8, INK);
      inked(b, () => roundBox(b, -26, -86, 52, 11, 5), "#7d7699", 3.4);
      toy(b, () => roundBox(b, -39, -70, 78, 66, 10), "#4a4460", 4, INK, () => {
        box(b, -39, -70, 78, 6, "#7d7699");
        box(b, 28, -70, 12, 70, SHADOW);
      });
      cone(b, -10, -34, 22 + boom * 2);
      cone(b, 24, -50, 9 + boom);
      for (let i = 0; i < 3; i++) inked(b, () => circle(b, 24, -31 + i * 9, 2.4), ["#17b890", SUN, "#e4572e"][i], 1.6);
      for (const x of [-28, 18]) inked(b, () => roundBox(b, x, -6, 12, 6, 2), "#2b2438", 3);
    },

    warm(b) {
      ["#7a5bb0", CREAM, "#e4572e"].forEach((color, i) => blanket(b, -i * 17, 84 - i * 5, color, [SUN, "#17b890", CREAM][i]));
      const hat = () => { b.moveTo(-25, -57); b.bezierCurveTo(-24, -86, 24, -86, 25, -57); b.closePath(); };
      toy(b, hat, "#4c86c6", 3.6, INK, () => {
        for (let x = -20; x < 26; x += 10) line(b, x, -84, x - 2, -56, 2, "rgba(255,255,255,.35)");
        box(b, 12, -90, 20, 40, SHADOW);
      });
      inked(b, () => roundBox(b, -29, -64, 58, 12, 6), "#a9cdf0", 3.4);
      inked(b, () => circle(b, 0, -82, 8), CREAM, 3.4);
    },

    snacks(b) {
      fruit(b, -21, -45, 14, "#f28c28"); fruit(b, 23, -44, 13, "#e23b3b"); fruit(b, 3, -56, 14, "#f28c28");
      inked(b, () => {                                                      // a banana
        b.moveTo(-8, -46);
        b.bezierCurveTo(-34, -52, -42, -72, -36, -84);
        b.lineTo(-29, -84);
        b.bezierCurveTo(-28, -70, -16, -62, 2, -60);
        b.closePath();
      }, SUN, 3.6);
      toy(b, () => roundBox(b, 12, -78, 22, 32, 3), "#17b890", 3.6, INK, () => {                                              // a juice box
        box(b, 12, -66, 22, 9, CREAM);
        box(b, 28, -80, 8, 36, SHADOW);
      });
      line(b, 24, -78, 30, -90, 3.4, INK);
      toy(b, () => polygon(b, [-43, -42, 43, -42, 34, 0, -34, 0]), "#d99a55", 4, INK, () => {                                 // the basket is woven
        for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) box(b, -42 + i * 16 + (row % 2) * 8, -37 + row * 10, 9, 4, "#a8682f");
        box(b, 24, -44, 24, 48, SHADOW);
      });
      inked(b, () => roundBox(b, -46, -47, 92, 10, 5), "#f0c27a", 3.8);
    },

    outfits(b, t, color = OUTFIT_COLORS[0]) {
      b.beginPath(); b.arc(0, -101, 6, Math.PI * 0.9, Math.PI * 2.3); b.lineTo(0, -88); b.lineWidth = 3.4; b.strokeStyle = INK; b.stroke();
      inked(b, () => polygon(b, [0, -92, 27, -80, 27, -76, -27, -76, -27, -80]), "#b5713a", 3);
      const legs = [-17, -44, 17, -44, 20, 0, 5, 0, 0, -28, -5, 0, -20, 0];
      toy(b, () => polygon(b, legs), PLUM, 3.8, INK, () => box(b, -18, -44, 5, 44, "rgba(255,255,255,.22)"));
      toy(b, () => {                                                        // the top, seen from the front
        b.moveTo(-17, -80);
        b.lineTo(-10, -80);
        b.quadraticCurveTo(0, -60, 10, -80);
        b.lineTo(17, -80);
        b.quadraticCurveTo(16, -62, 25, -58);
        b.lineTo(20, -36);
        b.lineTo(-20, -36);
        b.lineTo(-25, -58);
        b.quadraticCurveTo(-16, -62, -17, -80);
        b.closePath();
      }, color, 3.8, INK, () => { box(b, -30, -43, 60, 4, lighter(color, 0.45)); box(b, 10, -84, 20, 60, SHADOW); });
    },

    posters(b) {
      for (const [x, lean] of [[-26, -0.16], [27, 0.14]]) moved(b, x, -2, lean, () => {
        toy(b, () => roundBox(b, -8, -82, 16, 82, 6), CREAM, 3.6, INK, () => box(b, 2, -84, 10, 90, SHADOW));
        inked(b, () => oval(b, 0, -80, 8, 4), "#d9c7a8", 3);
      });
      moved(b, 0, -38, -0.07, () => drawPoster(b));                         // one is open already, a little crooked
    },

    shirts(b) {
      for (let i = 0; i < 2; i++) toy(b, () => roundBox(b, -36, -12 - i * 11, 72, 12, 4), CREAM, 3.4, INK, () => box(b, -36, -5 - i * 11, 72, 6, SHADOW));
      const tee = [-15, -84, 15, -84, 42, -68, 33, -51, 23, -56, 23, -23, -23, -23, -23, -56, -33, -51, -42, -68];
      toy(b, () => polygon(b, tee), CREAM, 4, INK, () => box(b, 13, -90, 40, 70, "rgba(43,18,48,.12)"));
      b.beginPath(); b.arc(0, -84, 8, 0, Math.PI); b.lineWidth = 3.4; b.strokeStyle = INK; b.stroke();
      for (const way of [-1, 1]) line(b, -10 * way, -62, 10 * way, -40, 6, PLUM);
    },

    bigSpeaker(b, t) { b.scale(1.2, 1.2); THINGS.speaker(b, t); },

    // A box you keep safe for somebody. Every box has a different hand on it.
    box(b, t, which = 0) {
      toy(b, () => roundBox(b, -38, -66, 76, 66, 3), "#c99255", 4, INK, () => {
        box(b, 24, -70, 16, 74, SHADOW);
        box(b, -7, -68, 14, 26, "#e9c48c");
        box(b, -40, -66, 80, 4, "#e2b57c");
      });
      b.beginPath();
      for (let i = 0; i <= 14; i++) b.lineTo(-24 + i * 3.2, -24 + Math.sin(i * (which ? 1.1 : 1.9)) * (which ? 6 : 4));
      b.lineWidth = 3; b.strokeStyle = PLUM; b.stroke();
    }
  };

  // Every poster of hers looks like this. Two languages are two colors of writing. The X and an arrow say the rest. 0, 0 is its middle.
  function drawPoster(b) {
    inked(b, () => roundBox(b, -27, -35, 54, 70, 3), CREAM, 4);
    drawX(b, 0, -14, 15, "#5b2a6e");
    for (const [y, wide, color] of [[7, 34, "#e2503f"], [13, 26, "#e2503f"], [19, 30, "#17876f"]]) box(b, -wide / 2, y, wide, 3, color);
    b.beginPath();
    polygon(b, [-12, 26, 4, 26, 4, 23, 13, 28, 4, 33, 4, 30, -12, 30]);
    b.fillStyle = "#e86a92";
    b.fill();
    b.fillStyle = "rgba(255, 226, 122, .92)";
    for (const [x, y, turn] of [[-24, -34, -0.7], [24, -34, 0.7]]) moved(b, x, y, turn, () => b.fillRect(-9, -3.5, 18, 7));                    // two pieces of tape
  }

  // An X from two strokes of a brush.
  function drawX(b, x, y, size, color) {
    b.fillStyle = color;
    for (const side of [-1, 1]) {
      b.beginPath();
      b.moveTo(x - side * size, y - size);
      b.quadraticCurveTo(x + side * size * 0.2, y - size * 0.3, x + side * size, y + size);
      b.quadraticCurveTo(x - side * size * 0.35, y + size * 0.25, x - side * size, y - size);
      b.lineWidth = size * 0.24;
      b.lineJoin = "round";
      b.strokeStyle = color;
      b.stroke();
      b.fill();
    }
  }

  // A pole in a park, with staples of older posters in it. The poster hangs at -128.
  function drawPole(b, x, y) {
    b.fillStyle = "rgba(43, 18, 48, .22)";
    b.beginPath(); oval(b, x + 6, y, 22, 5); b.fill();
    toy(b, () => roundBox(b, x - 7, y - 196, 14, 198, 4), "#a9764a", 4, INK, () => { box(b, x + 1, y - 196, 8, 200, "rgba(43, 18, 48, .2)"); box(b, x - 5, y - 190, 2.5, 186, "rgba(255, 246, 214, .4)"); });
    inked(b, () => roundBox(b, x - 11, y - 204, 22, 11, 5), "#8d5f3a", 4);
    for (const [dx, up] of [[-2, 150], [3, 138], [-3, 118], [2, 104]]) box(b, x + dx, y - up, 4, 1.8, "#d9dbe2");
  }

  // Tape it up! since: seconds since it went up. It comes out of your hands big, and then it sticks, a little crooked.
  function drawTaped(b, x, y, lean, since) {
    const age = Math.min(1, since * 4), big = 1.5 - 0.5 * age;
    moved(b, x, y - 128, lean * (2 - age), () => { b.scale(big, big); drawPoster(b); });
  }

  function rolledMat(b, x, y, color) {
    toy(b, () => roundBox(b, x - 42, y - 12, 76, 24, 9), color, 3.8, INK, () => {
      box(b, x - 44, y - 9, 80, 4, lighter(color, 0.4));
      box(b, x - 44, y + 5, 80, 10, SHADOW);
      for (const at of [-26, 6]) box(b, x + at, y - 14, 7, 28, CREAM);      // two straps
    });
    inked(b, () => oval(b, x + 34, y, 9, 12), darker(color, 0.12), 3.6);
    b.beginPath();
    for (let i = 0; i < 14; i++) b.lineTo(x + 34 + Math.cos(i * 0.9) * (6.4 - i * 0.45), y + Math.sin(i * 0.9) * (9 - i * 0.62));
    b.lineWidth = 1.8; b.strokeStyle = darker(color, 0.55); b.stroke();
  }

  function dot(b, x, y, size, color) { b.beginPath(); circle(b, x, y, size); b.fillStyle = color; b.fill(); }

  function cone(b, x, y, size) {
    for (const [part, color] of [[1, "#2b2438"], [0.72, "#f2b134"], [0.5, "#2b2438"], [0.2, "#fff0c8"]]) dot(b, x, y, size * part, color);
  }

  function blanket(b, y, wide, color, stripe) {
    for (let i = 0; i < 4; i++) line(b, -wide / 2 - 5, y - 4 - i * 3.6, -wide / 2 + 6, y - 4 - i * 3.6, 2.4, INK);           // little threads at the end
    toy(b, () => roundBox(b, -wide / 2, y - 18, wide, 18, 8), color, 3.8, INK, () => {
      for (const x of [-26, -16, 14]) box(b, x, y - 20, 6, 22, stripe);
      box(b, -wide / 2, y - 6, wide, 8, SHADOW);
      line(b, -wide / 2 + 10, y - 9, wide / 2, y - 9, 2, "rgba(43,18,48,.4)");                                                // it is folded
    });
  }

  function fruit(b, x, y, size, color) {
    toy(b, () => circle(b, x, y, size), color, 3.6, INK, () => kit.roundShadow(b, x - 4, y - 4, size, size));
    inked(b, () => oval(b, x + 5, y - size - 1, 5, 3), "#4fae5b", 2.2);
  }

  function moved(b, x, y, lean, paint) { b.save(); b.translate(x, y); b.rotate(lean); paint(); b.restore(); }

  // 1 right on the beat of the song, then it fades.
  function thump(t) {
    const song = Sound.beat && Sound.beat(), part = song ? song.since / song.every : t / 0.6 % 1;
    return Math.pow(1 - Math.min(1, Math.max(0, part)), 2);
  }

  // big 1 is as big as on the shelf.
  function drawThing(b, id, x, y, big, t, more) {
    b.save();
    b.translate(x, y);
    b.scale(big, big);
    b.lineJoin = b.lineCap = "round";
    (THINGS[id] || THINGS.box)(b, t, id === "outfits" ? more || outfitColor() : more);
    b.restore();
  }


  // ==========================================================
  //  THE BAG AND THE VAN. Their middle on the floor is 0, 0
  // ==========================================================

  const DENIM = "#4668a8";
  const POCKET_AT = i => ({ x: (i - (POCKETS - 1) / 2) * 316 / POCKETS + 68, y: -76, big: Math.min(1.24, 2.4 / POCKETS) });
  const WHEELS = [-232, 216];              // the two wheels of the van. Between them is room for the people
  const SEAT_AT = i => ({ x: -232 + i * 113, y: -168, big: 0.92 });

  function paintBag(b) {                                                    // everything behind the things
    b.beginPath(); b.moveTo(-20, -168); b.bezierCurveTo(-6, -268, 142, -268, 156, -168);
    b.lineWidth = 21; b.strokeStyle = INK; b.stroke(); b.lineWidth = 13; b.strokeStyle = "#d9a441"; b.stroke();
    toy(b, () => {
      b.moveTo(-104, -176);
      b.quadraticCurveTo(68, -194, 240, -176);
      b.quadraticCurveTo(258, -80, 246, -4);
      b.lineTo(-110, -4);
      b.quadraticCurveTo(-122, -80, -104, -176);
      b.closePath();
    }, DENIM, 5, INK, () => {
      box(b, -130, -200, 390, 28, darker(DENIM, 0.42));                     // it is open on top
      box(b, 196, -200, 80, 210, SHADOW);
      box(b, -124, -170, 12, 170, lighter(DENIM, 0.3));
    });
    stitches(b, -100, -160, 236, -160);
  }

  function paintPocket(b, i) {
    const { x } = POCKET_AT(i), wide = 296 / POCKETS, left = x - wide / 2;
    toy(b, () => {
      b.moveTo(left, -106);
      b.quadraticCurveTo(x, -92, left + wide, -106);
      b.lineTo(left + wide - 4, -26);
      b.quadraticCurveTo(left + wide - 6, -14, left + wide - 18, -14);
      b.lineTo(left + 18, -14);
      b.quadraticCurveTo(left + 6, -14, left + 4, -26);
      b.closePath();
    }, lighter(DENIM, 0.16), 4.6, INK, () => box(b, left + wide - 24, -110, 30, 100, SHADOW));
    stitches(b, left + 8, -90, left + wide - 8, -90);
    stitches(b, left + 13, -26, left + wide - 13, -26);
    b.beginPath(); kit.star(b, x, -57, 5, 15, 7, 0); b.fillStyle = "#f6c85f"; b.fill();
  }

  function stitches(b, x1, y1, x2, y2) { b.save(); b.setLineDash([9, 7]); line(b, x1, y1, x2, y2, 2.6, "#f6c85f"); b.restore(); }

  function paintVan(b) {
    toy(b, () => {
      b.moveTo(-284, -292);
      b.lineTo(196, -292);
      b.quadraticCurveTo(232, -290, 250, -254);
      b.lineTo(276, -190);
      b.quadraticCurveTo(298, -184, 298, -160);
      b.lineTo(298, -84);
      b.lineTo(-298, -84);
      b.lineTo(-298, -274);
      b.quadraticCurveTo(-298, -292, -284, -292);
      b.closePath();
    }, "#1c9c96", 5, INK, () => {
      box(b, -300, -300, 620, 24, CREAM);                                   // a cream roof and a sunny stripe
      box(b, -300, -278, 620, 5, "rgba(43,18,48,.25)");
      box(b, -300, -150, 620, 17, SUN);
      box(b, -300, -133, 620, 5, "rgba(43,18,48,.22)");
      box(b, -300, -108, 620, 30, SHADOW);
    });
    for (let i = 0; i < SEATS; i++) paintSeat(b, SEAT_AT(i).x);
    inked(b, () => polygon(b, [208, -262, 232, -262, 262, -192, 208, -192]), "#bfe6ee", 4.4);                             // the driver's window
    line(b, 216, -200, 232, -250, 5, "rgba(255,255,255,.8)");
    line(b, 198, -270, 198, -90, 3, "rgba(43,18,48,.5)");
    inked(b, () => roundBox(b, 206, -178, 20, 7, 3), CREAM, 3);
    inked(b, () => oval(b, 291, -160, 7, 12), "#fff0a8", 4);
    for (const x of [-304, 272]) inked(b, () => roundBox(b, x, -95, 32, 14, 6), "#e9e4da", 4);
    for (const x of WHEELS) inked(b, () => { b.arc(x, -82, 46, Math.PI, 0); b.closePath(); }, "#0f5f63", 4.4);              // room for the wheels
  }

  function paintSeat(b, x) {
    toy(b, () => roundBox(b, x - 51, -268, 102, 106, 13), "#3d2c4e", 4.4, INK, () => {
      inked(b, () => roundBox(b, x - 34, -244, 68, 90, 16), "#e4572e", 3.4);
      box(b, x + 18, -244, 16, 90, SHADOW);
      box(b, x - 51, -170, 102, 12, "#b23f22");
    });
  }

  // Safety first. The speaker gets a seat belt, too.
  function drawBelt(b, x) {
    line(b, x - 47, -194, x + 47, -194, 15, INK);
    line(b, x - 47, -194, x + 47, -194, 8.5, "#f6c85f");
    inked(b, () => roundBox(b, x - 10, -204, 20, 20, 4), "#e9e4da", 3.4);
    line(b, x - 4, -194, x + 4, -194, 3.4, "#e4572e");
  }

  // A light tire, a cream wheel, five spokes and a sunny middle.
  function drawWheels(b, turn) {
    for (const x of WHEELS) moved(b, x, -80, turn, () => {
      inked(b, () => circle(b, 0, 0, 38), "#8d87a1", 4.6);
      inked(b, () => circle(b, 0, 0, 25), CREAM, 3.6);
      for (let i = 0; i < 5; i++) line(b, 0, 0, Math.cos(i * 1.257) * 23, Math.sin(i * 1.257) * 23, 5, "#1c9c96");
      inked(b, () => circle(b, 0, 0, 8.5), SUN, 3.2);
    });
  }


  // ==========================================================
  //  WHERE THINGS STAND. We ask every time, because a phone can turn
  // ==========================================================

  const rowsOf = my => my.rows.length > 6 ? 4 : 3;                         // so many things side by side

  // Measured once, and again when the window changes.
  function places(room) {
    const { box: win, my } = room, key = [win.wide, win.tall, win.top, view.scale].join();
    if (!my.places || my.places.key !== key) my.places = { key, ...measure(win, my) };
    return my.places;
  }

  function measure(win, my) {
    const up = win.upright, one = 1 / view.scale, letters = Math.max(20, 17.4 * one), high = Math.max(24, letters), side = rowsOf(my);      // high: the letters on the strip
    const strip = Math.ceil(Math.max(my.words.length, FULL[my.where].length) * high * 0.56 / Math.min(up ? win.wide - 70 : win.wide - 208 * one, 920));        // lines of words on the strip
    const top = Math.max(win.top + 64 * one, win.top + (up ? 62 : 10) * one + strip * high * 1.3 + 44);
    const tall = Math.max(74, 50 * one), x = up ? win.middle : win.left + win.wide * 0.23, y = win.bottom - tall / 2 - (up ? 26 : 12);
    const go = { x, y, wide: Math.max(230, letters * 8), tall };                                     // the button
    const isBag = my.where === "bag", floor = y - tall / 2 - (up ? 22 : 18);
    const stage = { x, floor, wide: up ? win.wide - 16 : win.wide * 0.45, tall: up ? 305 : floor - top + 4 };         // the bag or the van
    stage.size = Math.min(isBag ? 1.05 : 1.1, stage.wide / (isBag ? 530 : 612), stage.tall / 300);
    const shelf = { left: up ? win.left + 10 : win.left + win.wide * 0.47, right: win.right - 10, top, bottom: up ? floor - stage.tall - 14 : win.bottom - 14 };
    const cells = cellsOf(my, shelf, side, letters), last = cells[cells.length - 1], spare = Math.max(0, shelf.bottom - (last.y - 88 * last.big + last.high + 8));
    shelf.bottom -= spare;                                                                           // the cupboard ends under the last words
    if (!up) {                                                                                       // and next to the bag it hangs in the middle of the wall
      shelf.top += spare / 2;
      shelf.bottom += spare / 2;
      for (const cell of cells) cell.y += spare / 2;
    }
    const air = up ? shelf.bottom + 4 : win.top + 10 * one + strip * high * 1.3 + 26;                // from here on there is free air above the bag or the van
    return { one, up, letters, go, stage, shelf, cells, air };
  }

  // Every thing gets its own piece of the cupboard. A shelf with short words is lower, and then all the things can be bigger.
  function cellsOf(my, { left, right, top, bottom }, side, letters) {
    const across = right - left - 20, shelves = [];
    for (let i = 0; i < my.rows.length; i += side) {
      const things = my.rows.slice(i, i + side), { wides, air } = share(things.map(row => row[my.where]), Math.min(across, across / side * 1.4 * things.length), letters);
      const lines = Math.max(...things.map((row, i) => linesOf(ctx, row[my.where], wides[i] - air, letters).length));
      shelves.push({ things, wides, gap: air, words: 32 + lines * letters * 1.14 });
    }
    const room = bottom - top - 18 - shelves.reduce((sum, shelf) => sum + shelf.words, 0), narrow = Math.min(...shelves.flatMap(shelf => shelf.wides));
    const big = Math.min(1.36, across / side / 122, narrow / 106, room / shelves.length / 88);
    const air = Math.min(22, room / shelves.length - 88 * big), cells = [];
    let y = top + 6;
    for (const { things, wides, words, gap } of shelves) {
      const high = 88 * big + words + air;
      let x = (left + right - wides.reduce((sum, wide) => sum + wide, 0)) / 2;
      things.forEach((row, i) => { cells.push({ big, gap, wide: wides[i], high, x: x + wides[i] / 2, y: y + 88 * big }); x += wides[i]; });
      y += high;
    }
    return cells;
  }

  // Everybody gets the same piece of the shelf. Can the names have fewer lines when long names get more and short names less? Then they share.
  function share(names, across, letters) {
    const same = across / names.length, lines = (name, wide) => linesOf(ctx, name, wide, letters).length;
    const least = most => names.map(name => {
      let wide = same * 0.5;
      while (wide < across && (lines(name, wide) > most || name.split(" ").some(word => ctx.measureText(word).width > wide))) wide += 2;
      return wide;
    });
    const air = names.some(name => lines(name, same - LABEL_AIR) > 2) ? LEAST_AIR : LABEL_AIR;                // three lines are too many. Then the names may stand closer together
    for (let most = 1; most < 4; most++) {
      if (names.every(name => lines(name, same - LABEL_AIR) <= most)) break;
      const need = least(most), left = across - need.reduce((sum, wide) => sum + wide, 0);
      if (left >= air * names.length) return { wides: need.map(wide => wide + left / names.length), air: air - 1 };
    }
    return { wides: names.map(() => same), air: LABEL_AIR };
  }
  const onStage = (at, spot) => ({ x: at.stage.x + spot.x * at.stage.size, y: at.stage.floor + spot.y * at.stage.size, big: spot.big * at.stage.size });

  // Which pocket or seat is whose. Boxes sit down first, and mats fill every seat nobody wants.
  function sitting(my) {
    const who = Array.from({ length: my.boxes }, () => ["box"]);
    for (const id of my.list) for (let i = 0; i < rowOf(id).seats; i++) who.push([id, i]);
    for (let i = 0; i < my.piles; i++) who.push(["more mats"]);
    while (my.where === "van" && !my.byHand && who.length < SEATS) who.push(["more mats"]);
    return who;
  }

  // Where a thing belongs right now: in its pocket, in its seat or on the shelf.
  function homeOf(room, id, at) {
    const { my } = room, i = sitting(my).findIndex(one => one[0] === id);
    if (i < 0) return at.cells[my.rows.findIndex(row => row.id === id)];
    if (my.where === "bag") return onStage(at, POCKET_AT(i));
    const spot = SEAT_AT(i);
    return onStage(at, { ...spot, x: spot.x + (rowOf(id).seats - 1) * 56 });
  }

  // And where it is in the air on its way there.
  function placeOf(room, id, at) {
    if (!rowOf(id)) return {};                                               // a box, or one more pile of mats: they never jump
    const { my, time, finger } = room, home = homeOf(room, id, at), jump = my.jumps[id];
    if (my.held === id && finger) return { x: finger.x, y: finger.y + 40, big: home.big, flying: true };
    const part = jump ? (time - jump.since) / HOP : 1;
    if (part >= 1) return home;
    const go = part * part * (3 - 2 * part), up = Math.sin(part * Math.PI) * jump.high;
    return { x: jump.x + (home.x - jump.x) * go, y: jump.y + (home.y - jump.y) * go - up, big: jump.big + (home.big - jump.big) * go, flying: true };
  }


  // ==========================================================
  //  CHOOSING
  //  Until you tap Vámonos everything you pack is only a plan. The
  //  purse shows what would be left. What you put back costs nothing.
  //  Only her outfit is different: she puts it on at once, so you pay
  //  for it at once.
  // ==========================================================

  // Can't you pay for anything new, and is there room for all you have? Then nothing is packed yet, and you put every piece in by hand (byHand).
  // So there is always something to pick. piles: how many more piles of mats you put on the seats of the van.
  function start(room, where) {
    const rows = CARRY.filter(row => fitsIn(row, where) || (where === "bag" && row.where === "worn")), things = rows.filter(row => row.seats), free = things.filter(row => canBring(row.id));
    const byHand = !things.some(row => !canBring(row.id) && row.price <= savings.coins) && seatsOf(free.map(row => row.id)) <= roomIn(where, room.how);
    const list = byHand ? [] : packed(where, room.how), picked = {};
    for (const id of list) picked[id] = rowOf(id).given ? -2 : -1;
    return { where, list, picked, rows, byHand, piles: 0, pileAt: -9, words: room.how.say || WORDS[where], most: roomIn(where, room.how), boxes: boxesIn(where, room.how),
             jumps: {}, labels: {}, held: null, glow: -1, keys: false, gone: false, full: false, poor: null, bye: null, dressed: null, cheer: -9, counted: -9 };
  }

  // What is new in the van or in the bag, and what will be left in the purse when you have paid for it.
  const newOnes = my => my.list.filter(id => !canBring(id));
  const coinsLeft = my => Math.max(0, savings.coins - newOnes(my).reduce((sum, id) => sum + rowOf(id).price, 0));

  // Packing by hand: what may still come along? First what is on the shelf, and then more mats on the free seats of the van.
  const used = my => seatsOf(my.list) + my.piles;
  const morePiles = my => my.byHand && my.where === "van" && my.list.includes(FILLS) && used(my) < my.most;
  const nextFree = my => my.rows.find(row => row.seats && canBring(row.id) && !my.list.includes(row.id)) || (morePiles(my) ? rowOf(FILLS) : undefined);
  function addPile(room) {
    Sound.play("pop");
    room.my.piles++;
    room.my.pileAt = room.my.cheer = room.time;
  }

  // Is there nothing left to decide? You put every piece in yourself, or you can't swap any of them today.
  // The free seats of the van count as taken, because mats sit down there by themselves. Only when you pack by hand they wait for you.
  function isFull(my) {
    const noRoom = used(my) >= my.most, byThemselves = my.where === "van" && !my.byHand;
    const canSwap = my.rows.some(row => row.seats && !my.list.includes(row.id) && (canBring(row.id) || row.price <= coinsLeft(my)));
    return noRoom && my.list.every(id => my.picked[id] >= 0) || (noRoom || byThemselves) && !canSwap;
  }

  // Then the line on top stops asking. Did you take something out again? Then it asks again.
  function askOrGo(room) {
    const { my } = room, full = isFull(my);
    if (full === my.full) return;
    my.full = full;
    room.say(full ? FULL[my.where] : my.words);
    room.voice.said = false;                                           // nobody has to wait for this line: the button works at once
  }

  // Tap a thing on the shelf, and it comes along. Tap it again, and it goes back.
  function choose(room, id) {
    const { my } = room, row = rowOf(id), costs = !canBring(id);
    if (row.where === "worn") return dress(room, row);
    if (id === FILLS && morePiles(my)) return addPile(room);
    if (my.list.includes(id)) return my.where === "van" && id !== FILLS ? putBack(room, id) : nod(room, id);
    if (costs && coinsLeft(my) < row.price) return tooFew(room, row);
    Sound.play(costs ? "buy" : "pop");
    hop(room, () => makeRoom(my, row));
    my.picked[id] = my.cheer = room.time;
    my.counted = room.time;
  }

  // Yes, this one comes along. Now it is the last one that makes room for something else.
  function nod(room, id) {
    Sound.play("pop");
    hop(room, () => { room.my.picked[id] = room.time; }, id);
  }

  function putBack(room, id) {
    const { my } = room;
    Sound.play(canBring(id) ? "pop" : "coin");                         // your coins come back, too
    hop(room, () => takeOut(my, id));
    my.counted = room.time;
  }

  function takeOut(my, id) {
    const at = my.list.indexOf(id);
    my.list = my.list.filter(one => one !== id);
    fillUp(my, at);
  }

  // The van never drives off with an empty seat. For more than one free seat, sitting() adds more piles of mats.
  function fillUp(my, at) {
    if (my.where !== "van" || my.byHand || my.list.includes(FILLS) || seatsOf(my.list) >= my.most) return;
    my.list.splice(at, 0, FILLS);
    my.picked[FILLS] = -2;                                             // nobody asked for them, so they are the first to make room again
  }

  // Is it full? Then the thing that was picked first makes room.
  function makeRoom(my, row) {
    let at = my.list.length;
    while (my.piles && used(my) + row.seats > my.most) my.piles--;
    const out = id => { at = Math.min(at, my.list.indexOf(id)); my.list = my.list.filter(one => one !== id); };
    while (seatsOf(my.list) + row.seats > my.most) out([...my.list].sort((a, b) => my.picked[a] - my.picked[b])[0]);
    my.list.splice(at, 0, row.id);
    fillUp(my, my.list.length);
  }

  // Whoever has a new place after change() jumps there. nods: this one jumps a little, also when it stays where it is.
  function hop(room, change, nods) {
    const { my } = room, at = places(room), ids = my.rows.filter(row => row.seats).map(row => row.id), old = ids.map(id => placeOf(room, id, at));
    change();
    my.held = null;
    ids.forEach((id, i) => {
      const home = homeOf(room, id, at), far = Math.hypot(home.x - old[i].x, home.y - old[i].y) > 4;
      if (far || id === nods) my.jumps[id] = { ...old[i], since: room.time, high: calmMotion ? 0 : far ? 70 : 26 };
    });
  }

  // Not enough coins today. The price and your coins grow and shake, so you see both numbers.
  function tooFew(room, row) {
    Sound.play("boing");
    room.my.poor = { id: row.id, since: room.time };
  }

  // Vámonos! Now you pay for what is new, and only for what really comes along.
  function driveOff(room) {
    const { my } = room, lent = my.rows.find(row => isLent(row.id)), fresh = newOnes(my);
    if (my.byHand) for (let row = nextFree(my); row && !my.list.includes(row.id); row = nextFree(my)) { my.list.push(row.id); my.picked[row.id] = -1; }      // you were quick? Then the rest jumps in by itself
    my.byHand = false;                                                 // and mats sit down on every free seat
    keepList(my);                                                      // first this, so what Xochi lent you may stay
    for (const id of fresh) if (!buy(rowOf(id))) takeOut(my, id);      // did another tab spend the coins? Then it stays here
    keepList(my);
    if (lent && !isLent(lent.id)) my.bye = { id: lent.id, since: room.time };      // you have your own things now, so her speaker goes home
  }

  // Her outfit is worn, so it needs no pocket. She always puts on what is on the hanger, and then the next color hangs there.
  function dress(room, row) {
    const color = onHanger(), before = outfitColor();
    if (!owns(row.id) && (coinsLeft(room.my) < row.price || !buy(row))) return tooFew(room, row);
    Object.assign(now(), { outfit: row.id, color });
    keepBox("carry");
    Sound.play("pop");
    room.my.cheer = room.time;
    room.my.dressed = { since: room.time, before };
  }
  const onHanger = () => owns("outfits") ? (now().color + 1) % OUTFIT_COLORS.length : now().color;

  // 0 to 1: how far the top has flown from the hanger to her. 1 means she wears it.
  const dressing = ({ my, time }) => my.dressed && !calmMotion ? Math.min(1, (time - my.dressed.since) / HOP) : 1;
  const wears = room => dressing(room) < 1 ? room.my.dressed.before : outfitColor();

  function keepList(my) {
    now()[my.where] = [...my.list, ...now()[my.where].filter(id => !rowOf(id))].slice(0, roomIn(my.where));      // things of a newer game stay when there is room
    keepBox("carry");
  }

  // What is under this finger? "go", a thing, or nothing.
  function under(room, x, y) {
    const at = places(room), near = (a, wide, high) => Math.abs(x - a.x) < wide && Math.abs(y - a.y) < high, { my } = room;
    if (near(at.go, at.go.wide / 2 + 10, at.go.tall / 2 + 8)) return "go";
    const spots = sitting(my).map(([id], i) => ({ id: id === "more mats" ? FILLS : id, ...onStage(at, my.where === "van" ? SEAT_AT(i) : POCKET_AT(i)) }));
    const inside = spots.find(spot => near({ x: spot.x, y: spot.y - 40 * spot.big }, 60 * spot.big, 60 * spot.big));
    if (inside) return inside.id === "box" ? null : inside.id;                                     // the boxes stay where they are
    const i = my.rows.findIndex((row, i) => { const cell = at.cells[i]; return near({ x: cell.x, y: cell.y - 88 * cell.big + cell.high / 2 }, cell.wide / 2, cell.high / 2); });
    return i >= 0 ? my.rows[i].id : null;
  }

  const maySlide = (my, id) => id && id !== "go" && rowOf(id).seats > 0 && (!my.list.includes(id) || (my.where === "van" && id !== FILLS));
  const TWICE = 0.6;                                                                               // two quick taps on one thing count as one

  // Tap a thing, or slide it over. In the van you can tap it or slide it out again.
  // With keys: Left and Right move the light, Space picks. No wrong tap counts as a miss.
  addHand("packPick", {
    down(room, beat, x, y) {
      const { my } = room, id = my.touched = under(room, x, y);
      my.held = maySlide(my, id) ? id : null;
    },
    tap(room, beat, x, y) { room.my.held = null; this.pick(room, under(room, x, y)); },
    up(room, beat, x, y) {
      const { my } = room, { stage } = places(room), id = my.held;
      if (under(room, x, y) === my.touched) return this.tap(room, beat, x, y);                       // a tap that slipped a little
      if (!id) return;
      my.held = null;
      my.jumps[id] = { x, y: y + 40, big: homeOf(room, id, places(room)).big, since: room.time, high: 0 };      // let go too early? It goes back to where it was
      const inside = Math.abs(x - stage.x) < stage.wide / 2 && y > stage.floor - stage.tall && y < stage.floor + 60;
      if (inside !== my.list.includes(id)) choose(room, id);
    },
    key(room, beat, name) {
      const { my } = room, all = [...my.rows.map(row => row.id), "go"];
      const nextLight = () => { const next = my.byHand && nextFree(my); return next ? my.rows.indexOf(next) : all.length - 1; };
      if (my.glow < 0) my.glow = nextLight();                                                       // the light starts on the button, so the last choice is one tap
      if (name === "jump") {
        this.pick(room, all[my.glow]);
        if (my.byHand) { my.keys = true; my.glow = nextLight(); }                                    // packing by hand: it goes to the next thing by itself
        return;
      }
      const way = { left: -1, right: 1 }[name];
      if (way) { my.keys = true; my.glow = (my.glow + way + all.length) % all.length; Sound.play("tick"); }
    },
    pick(room, id) {
      const jump = room.my.jumps[id];
      if (id === "go") room.done(); else if (id && !(jump && room.time - jump.since < TWICE)) choose(room, id);
    },
    step(room) { if (!room.finger) room.my.held = null; askOrGo(room); },
    // The see-through thumb: first at a thing you can pick, best one that costs nothing. Have you picked, or can't you? Then at the button.
    // Packing by hand? Then it shows the next piece until everything is full.
    hint(brush, room) {
      const { my } = room, at = places(room), beat = room.time % 2.4, first = nextFree(my) || my.rows.find(row => row.seats && !my.list.includes(row.id) && row.price <= coinsLeft(my));
      const i = (my.touched && !my.byHand) || room.together ? -1 : my.rows.indexOf(first), cell = at.cells[room.byKeys ? my.keys ? my.glow : -1 : i], size = Math.max(1.5, 1.7 * at.one);
      brush.globalAlpha = 0.85;
      if (room.byKeys) drawKeys(brush, SHOW_TAP.keys, beat > 0.5 && beat < 1.6 ? SHOW_TAP.keys : [], cell ? cell.x : at.go.x, cell ? cell.y + 40 : at.go.y - at.go.tall / 2 - 34);
      else if (cell) moved(brush, cell.x, cell.y - 46 * cell.big, 0, () => {                         // it comes from the side, so the words under the thing stay free
        if (cell.x > (at.shelf.left + at.shelf.right) / 2) brush.scale(-1, 1);
        brush.rotate(-1);
        drawThumb(brush, SHOW_TAP.thumb, beat, 0, 0, size);
      });
      else drawThumb(brush, SHOW_TAP.thumb, beat, at.go.x, at.go.y, size);
    },
    play(room) { const { go } = places(room); return [["tap", go.x, go.y]]; }
  });


  // ==========================================================
  //  THE PICTURE
  // ==========================================================

  const WALLS = {
    bag: { wall: "#f2cf9f", light: "#fbe6c2", low: "#dfae7c", floor: "#a8623f", seam: "#8d4f33" },
    van: { wall: "#b9cbe0", light: "#dbe7f1", low: "#93abc9", floor: "#8f93a3", seam: "#7b7f92" }
  };

  function paintRoom(pen, win, at, my) {
    const color = WALLS[my.where], ground = at.stage.floor - (my.where === "bag" ? 46 : 92) * at.stage.size;
    pen.lineJoin = pen.lineCap = "round";
    box(pen, win.left, win.top, win.wide, win.tall, color.wall);
    pen.fillStyle = color.light;                                                                    // light falls in from the upper left
    for (const [from, to] of [[-0.1, 0.32], [0.42, 0.55]]) {
      const left = win.left + win.wide * from, right = win.left + win.wide * to, lean = win.tall * 0.4;
      pen.beginPath();
      polygon(pen, [left, win.top, right, win.top, right + lean, ground, left + lean, ground]);
      pen.fill();
    }
    box(pen, win.left, ground - 16, win.wide, 16, color.low);
    box(pen, win.left, ground, win.wide, win.bottom - ground, color.floor);
    box(pen, win.left, ground, win.wide, 5, INK);
    for (let i = 1; i < 7; i++) box(pen, win.left, ground + i * i * 9, win.wide, 3, color.seam);
    paintCupboard(pen, at, my);
  }

  // One big open cupboard for everything.
  function paintCupboard(pen, at, my) {
    const { left, right, top, bottom } = at.shelf, wide = right - left, tall = bottom - top + 8, side = rowsOf(my);
    pen.fillStyle = "rgba(43,18,48,.18)";
    pen.beginPath(); roundBox(pen, left + 10, top + 8, wide, tall + 4, 10); pen.fill();
    toy(pen, () => roundBox(pen, left, top - 8, wide, tall, 10), "#fdf0d5", 5, INK, () => {
      box(pen, left, top - 8, wide, 22, "rgba(43,18,48,.10)");
      box(pen, left, top - 8, wide, 11, "#d99a55");
      for (const x of [left, right - 11]) box(pen, x, top - 8, 11, tall, "#d99a55");
      box(pen, left, top - 8, wide, 3.5, "#f3c484");
    });
    for (let i = 0; i < my.rows.length; i += side) {
      const { y } = at.cells[i];
      toy(pen, () => roundBox(pen, left + 2, y, wide - 4, 13, 3), "#d99a55", 4, INK, () => { box(pen, left, y, wide, 4, "#f3c484"); box(pen, left, y + 9, wide, 5, SHADOW); });
    }
  }

  function draw(brush, room, t) {
    const { my } = room, at = places(room);
    brush.lineJoin = brush.lineCap = "round";
    room.painted(brush, "pack " + my.where + my.rows.length, (pen, win) => paintRoom(pen, win, at, my));
    my.rows.forEach((row, i) => { const { x, y, big } = at.cells[i]; if (isLent(row.id) && !my.list.includes(row.id)) kit.glow(brush, x, y - 42 * big, 74 * big, "255, 196, 60", 0.75); });      // her light is on the thing she lends you
    my.rows.forEach((row, i) => drawPlace(brush, room, row, at.cells[i], at, t));
    if (my.where === "bag") drawBagPicture(brush, room, at, t); else drawVanPicture(brush, room, at, t);
    for (const id of outside(room)) drawFlying(brush, room, id, at, t);
    if (pileFlies(room)) drawPileFlying(brush, room, at, t);
    if (!my.gone) drawGo(brush, at, my, t);
    drawPurse(brush, room, at);
  }

  // On the shelf: the thing, its words and its price. Is it coming along? Then only its shadow is left here.
  function drawPlace(brush, room, row, cell, at, t) {
    const { my } = room, i = my.rows.indexOf(row), comes = my.list.includes(row.id) && !(row.id === FILLS && morePiles(my)), away = comes || my.held === row.id || placeOf(room, row.id, at).flying;
    if (my.keys && my.glow === i) lightUp(brush, () => roundBox(brush, cell.x - cell.wide / 2 + 5, cell.y - 94 * cell.big, cell.wide - 10, cell.high - 12, 14));
    const bob = calmMotion || away ? 0 : Math.max(0, Math.sin(t * 1.4 - i * 1.1) - 0.86) * 60;                // one after the other they jump: pick me!
    brush.globalAlpha = away ? 0.2 : 1;
    drawThing(brush, row.id, cell.x + shake(room, row.id) * 7, cell.y - 2 - bob, cell.big * (row.seats > 1 ? 0.8 : row.seats ? 1 : 0.9), t, row.seats ? undefined : OUTFIT_COLORS[onHanger()]);
    brush.globalAlpha = 1;
    const small = Math.max((cell.big < 0.6 ? 15 : 17) * at.one, Math.min(at.letters, 32 * cell.big));                                  // small things get a small tag
    const tag = !canBring(row.id) && !waving(room, row.id) && !comes && (() => drawTag(brush, row.price, cell.x + shake(room, row.id) * 7, cell.y + 19 + at.letters * 0.14, small * grown(room, row.id), shake(room, row.id) * 0.2, coinsLeft(my) < row.price && !grows(room, row.id)));
    if (tag && !grows(room, row.id)) tag();
    drawLabel(brush, my, row, cell, at);
    if (tag && grows(room, row.id)) tag();                                                                     // a big tag may cover the words for a moment
  }

  // Not enough coins today? The thing shakes a little. Its price and your coins grow, so you can look from one number to the other.
  const poorFor = (room, id) => { const { poor } = room.my; return poor && (!id || poor.id === id) ? room.time - poor.since : 9; };
  const grows = (room, id) => poorFor(room, id) < POOR;
  const grown = (room, id) => grows(room, id) ? 1 + 0.6 * Math.min(1, Math.sin(poorFor(room, id) / POOR * Math.PI) * 1.6) : 1;
  function shake(room, id) {
    const since = poorFor(room, id);
    return since < POOR && !calmMotion ? Math.sin(since * 26) * (1 - since / POOR) : 0;
  }

  function drawLabel(brush, my, row, cell, at) {
    let label = my.labels[row.id];
    if (!label || label.at !== at) label = my.labels[row.id] = { at, lines: linesOf(brush, row[my.where], cell.wide - cell.gap, at.letters) };
    label.lines.forEach((words, i) => say(brush, words, cell.x, cell.y + 26 + at.letters * (0.86 + i * 1.14), at.letters));
  }

  // Is there something of hers to lend? Then Xochi sits on the bag or on the roof of the van, so she never hides anything on the shelf.
  // Is it too narrow up there on a small phone? Then she floats a little lower, in front of the van.
  // Has her thing gone home? Then she waves for a moment, and up she flies. right and down: the bag or the van moves with her.
  const HER_SEAT = { bag: { x: 212, y: -174, big: 1.2 }, van: { x: 172, y: -291, big: 1.05 } }, HER_HEIGHT = 80;
  function drawLender(brush, room, at, t, right = 0, down = 0) {
    const { my } = room, row = my.rows.find(row => isLent(row.id) || waving(room, row.id)), waves = row && waving(room, row.id), { x, y, big } = onStage(at, HER_SEAT[my.where]);
    if (row) drawXochi(brush, waves ? x : x + right, Math.max(y, at.air + HER_HEIGHT * big) + down, big, t, waves, my.gone || room.time - my.cheer < 0.9);
  }
  const waving = ({ my, time }, id) => my.bye && my.bye.id === id && time - my.bye.since < WAVE ? time - my.bye.since + 0.001 : 0;

  function drawXochi(brush, x, y, big, t, waves, joy) {
    const off = Math.max(0, (waves || 0) - WAVE + 0.6) / 0.6, floats = calmMotion ? 0 : Math.sin(t * 2) * 2.5 + off * off * 90;
    brush.save();
    brush.globalAlpha = 1 - off;
    kit.glow(brush, x, y - 34 * big - floats, 92 * big, "255, 210, 90", 0.95);
    kit.glow(brush, x, y - 34 * big - floats, 58 * big, "255, 250, 215", 0.95);
    drawPerson(brush, "xochi", waves || joy ? "cheer" : "stand", x, y - floats, t, { size: 0.7 * big });
    brush.restore();
  }

  // The price hangs on the edge of the shelf, between the thing and its words. So it never covers either of them. x, y is the middle of its lower edge.
  // pale: today you have not enough coins for it.
  function drawTag(brush, price, x, y, letters, lean, pale) {
    const wide = letters * 2.75, tall = letters * 1.42;
    moved(brush, x, y, lean, () => {
      brush.translate(-wide / 2, -tall);
      inked(brush, () => polygon(brush, [0, tall * 0.5, tall * 0.34, 0, wide, 0, wide, tall, tall * 0.34, tall]), pale ? "#d3c9d6" : CREAM, 3.6);
      brush.globalAlpha = pale ? 0.6 : 1;
      coin(brush, tall * 0.34 + letters * 0.5, tall / 2, letters * 0.44);
      brush.globalAlpha = pale ? 0.75 : 1;
      say(brush, price, tall * 0.34 + letters * 1.62, tall / 2 + letters * 0.35, letters);
      brush.globalAlpha = 1;
    });
  }

  function coin(brush, x, y, size) { brush.save(); brush.translate(x, y); brush.scale(size / 13, size / 13); Art.coin(brush, { x: 0, y: 0 }, 0); brush.restore(); }

  function say(brush, text, x, y, letters, color = PLUM) {
    brush.font = "700 " + letters + "px ui-rounded, system-ui, sans-serif";
    brush.textAlign = "center";
    brush.fillStyle = color;
    brush.fillText(text, x, y);
  }

  function linesOf(brush, text, most, letters) {
    const lines = [""];
    brush.font = "700 " + letters + "px ui-rounded, system-ui, sans-serif";
    for (const word of text.split(" ")) {
      const longer = (lines[lines.length - 1] + " " + word).trim();
      if (lines[lines.length - 1] && brush.measureText(longer).width > most) lines.push(word); else lines[lines.length - 1] = longer;
    }
    return lines;
  }

  function drawGo(brush, at, my, t) {
    const { x, y, wide, tall } = at.go, left = x - wide / 2, top = y - tall / 2, press = calmMotion ? 0 : Math.sin(t * 3) * 2;
    if (my.keys && my.glow === my.rows.length) lightUp(brush, () => roundBox(brush, left - 10, top - 10, wide + 20, tall + 20, 24));
    inked(brush, () => roundBox(brush, left, top + 8, wide, tall - 8, 18), PLUM, 5);
    inked(brush, () => roundBox(brush, left, top + press, wide, tall - 8, 18), SUN, 5);
    say(brush, "¡Vámonos!", x, y + press - 4 + at.letters * 0.42, at.letters * 1.2);
  }

  // The light of the arrow keys.
  function lightUp(brush, trace) { inked(brush, trace, "rgba(255,210,63,.5)", 6, SUN); }

  function drawPurse(brush, room, at) {
    const x = room.box.left + 30 * at.one, y = room.box.top + 32 * at.one;
    const { my } = room, joy = calmMotion ? 0 : 1 - Math.min(1, (room.time - my.counted) / 0.4), letters = at.letters * grown(room);          // the coin jumps when the number changes
    coin(brush, x + shake(room) * 6, y, letters * (0.6 + joy * 0.24));
    brush.font = "700 " + letters * 1.1 + "px ui-rounded, system-ui, sans-serif";
    brush.textAlign = "left";
    brush.fillStyle = PLUM;
    brush.fillText(coinsLeft(my), x + letters * 0.86 + shake(room) * 6, y + letters * 0.38);
  }

  // ---------- the bag and her ----------

  // Things in the air are painted last. In the bag they fall in behind the pocket, so only the ones still far away count.
  function outside(room) {
    const at = places(room), all = room.my.rows.map(row => row.id).filter(id => rowOf(id).seats && placeOf(room, id, at).flying);
    return room.my.where === "van" ? all : all.filter(id => !room.my.list.includes(id));
  }
  function drawFlying(brush, room, id, at, t) {
    const { x, y, big } = placeOf(room, id, at);
    drawThing(brush, id, x, y, big, t);
  }

  // One more pile of mats jumps from the shelf to the last seat that is taken.
  const pileFlies = ({ my, time }) => my.piles > 0 && !my.gone && time - my.pileAt < HOP;
  function drawPileFlying(brush, room, at, t) {
    const { my } = room, last = sitting(my).length - 1, home = onStage(at, SEAT_AT(last)), from = at.cells[my.rows.indexOf(rowOf(FILLS))], part = (room.time - my.pileAt) / HOP;
    const go = part * part * (3 - 2 * part), up = calmMotion ? 0 : Math.sin(part * Math.PI) * 70;
    drawThing(brush, FILLS, from.x + (home.x - from.x) * go, from.y + (home.y - from.y) * go - up, from.big + (home.big - from.big) * go, t, last);
  }

  // paint() uses the steps of the bag or the van. right and down move the whole picture.
  function stage(brush, at, paint, right = 0, down = 0) {
    brush.save();
    brush.translate(at.stage.x + right, at.stage.floor + down);
    brush.scale(at.stage.size, at.stage.size);
    paint();
    brush.restore();
  }

  function drawBagPicture(brush, room, at, t) {
    const { my } = room, joy = my.gone || room.time - my.cheer < 0.9;
    const lift = my.gone && !calmMotion ? -Math.sin(Math.min(1, room.beatTime / 0.5) * Math.PI) * 18 : 0;
    stage(brush, at, () => {
      for (const [x, wide] of [[68, 190], [-196, 62]]) shadow(brush, x, 0, wide);
      drawPerson(brush, "you", joy ? "cheer" : "stand", -196, 0, t, { size: 1.6, holds: "mat", top: wears(room) });
    });
    stage(brush, at, () => paintBag(brush), 0, lift);
    for (const id of my.list) {
      const place = placeOf(room, id, at), breathes = place.flying || calmMotion ? 0 : Math.sin(t * 2 + place.x) * 1.6;
      drawThing(brush, id, place.x, place.y + lift - breathes, place.big, t);
    }
    stage(brush, at, () => { for (let i = 0; i < POCKETS; i++) paintPocket(brush, i); }, 0, lift);
    drawLender(brush, room, at, t, 0, lift);                                                          // she sits on the edge of the bag
    if (my.gone) stage(brush, at, () => dropMat(brush, room));
    drawDressing(brush, room, at, t);
  }

  // The top flies from the hanger to her, and then she wears it.
  function drawDressing(brush, room, at, t) {
    const part = dressing(room), cell = at.cells[room.my.rows.findIndex(row => !row.seats)];
    if (part >= 1 || !cell) return;
    const go = part * part * (3 - 2 * part), her = onStage(at, { x: -196, y: -14, big: 1 }), big = cell.big * 0.9;
    drawThing(brush, "outfits", cell.x + (her.x - cell.x) * go, cell.y + (her.y - cell.y) * go - Math.sin(part * Math.PI) * 60, big + (her.big - big) * go, t);
  }
  function shadow(b, x, y, wide) { b.beginPath(); oval(b, x, y, wide, 11); b.fillStyle = "rgba(43,18,48,.25)"; b.fill(); }

  // She always carries one mat too many.
  function dropMat(brush, room) {
    const part = calmMotion ? 1 : Math.min(1, room.beatTime / 0.7);
    const high = part < 0.6 ? 1 - Math.pow(part / 0.6, 2) : Math.sin((part - 0.6) / 0.4 * Math.PI) * 0.16;         // it falls, and it bounces once
    moved(brush, -150 - part * 26, -14 - high * 110, part * -Math.PI * 2, () => rolledMat(brush, 0, 0, "#f2b134"));
  }

  // ---------- the van and everybody who helps ----------

  // You stand at the end of the row, next to the small kids. There is room for everybody, also for somebody wide.
  const LOADERS = [["vanessa", "stand", "mat"], ["margarita", "stand"], ["vero", "wave"], ["you", "stand"]];
  const STAND_AT = { 3: [-132, -26, 86], 4: [-156, -78, 2, 108] };
  const isHer = who => who === "margarita" || (who === "you" && heroNow().id === "margarita");

  function drawVanPicture(brush, room, at, t) {
    const { my } = room, joy = my.gone || room.time - my.cheer < 0.9, sat = room.time - my.cheer;
    const away = my.gone && !calmMotion ? Math.pow(Math.max(0, room.beatTime - 0.8), 2) * 330 : 0;                // first slowly, then off it goes
    const bump = calmMotion ? 0 : my.gone ? Math.sin(t * 24) * 2 : sat > HOP * 0.6 && sat < 0.5 ? 5 : 0;           // it sinks a little when somebody sits down
    const van = room.strip("van", 640, 270, paintVanPicture), here = LOADERS.filter(([who]) => who === "you" || who !== heroNow().id);                // you are never there twice
    brush.save();
    if (!at.up) { brush.beginPath(); brush.rect(room.box.left, room.box.top, at.shelf.left - 2 - room.box.left, room.box.tall); brush.clip(); }      // it drives off behind the cupboard
    stage(brush, at, () => shadow(brush, 0, -44, 306), away);
    stage(brush, at, () => {
      brush.drawImage(van, -320, -298, 640, 270);
      if (my.list.includes("posters")) drawTaped(brush, 238, 0, 0.09, since(room, "posters") - HOP);                                 // the first one goes on the door
      const seated = sitting(my), late = pileFlies(room) ? seated.length - 1 : -1;
      seated.forEach((one, i) => { if (i !== late && !placeOf(room, one[0], at).flying) drawSeated(brush, one, i, t); });
      drawMusic(brush, my, t);
    }, away, bump);
    stage(brush, at, () => drawWheels(brush, away / 38), away);
    drawLender(brush, room, at, t, away, bump);
    brush.restore();
    stage(brush, at, () => {
      drawPicnic(brush, room, t);
      here.forEach(([who, pose, holds], i) => {
        const x = STAND_AT[here.length][i], shirt = my.list.includes("shirts") && since(room, "shirts") > HOP;            // side by side
        const does = joy ? "cheer" : who !== "you" && isLoud(my) ? "dance" : holds && my.list.includes("mats") ? "carryMat" : pose;
        drawPerson(brush, who, does, x, 0, t, { size: 1.12, flip: x > 40, holds: does === "carryMat" ? holds : undefined, top: shirt ? CREAM : isHer(who) ? outfitColor() : undefined });
        if (shirt && hasShirt(who)) drawX(brush, x, CHEST[does] || CHEST.stand, 6.4, "#5b2a6e");
      });
      drawKids(brush, room, t);
    });
  }
  const paintVanPicture = pen => { pen.lineJoin = pen.lineCap = "round"; pen.translate(320, 298); paintVan(pen); };

  // One seat with what sits in it: a thing, a box, or one more pile of mats.
  function drawSeated(brush, [id, part], i, t) {
    const spot = SEAT_AT(i), fills = id === "box" || id === "more mats";
    if (fills) drawThing(brush, id === "box" ? id : "mats", spot.x, spot.y, spot.big * 0.94, t, i);
    else if (!part) drawThing(brush, id, spot.x + (rowOf(id).seats - 1) * 56, spot.y, spot.big, t);
    drawBelt(brush, spot.x);
  }

  // ---------- a first look at what it will do ----------
  // No words here. As soon as a thing sits in the van, somebody shows what it is good for:
  // shirts are on, a poster hangs, the music plays, small kids come for the snacks, and a blanket waits with a heart.

  const CHEST = { stand: -50, cheer: -51 };
  const hasShirt = who => who !== "you" || Boolean(heroNow().look) || isFounder(heroNow().id);      // an X, or a hero you drew, wears no shirt
  const since = (room, id) => room.my.picked[id] >= 0 ? room.time - room.my.picked[id] : 9;           // seconds since you picked it. What came along by itself is here already
  const isLoud = my => my.list.includes("speaker") || my.list.includes("bigSpeaker");
  const KIDS = [[3141, 198], [3148, 256]].map(([number, x]) => ({ x, look: { ...People.make(number, "street"), size: 0.62, head: 1.28 } }));

  function drawKids(brush, room, t) {
    if (!room.my.list.includes("snacks")) return;
    const part = calmMotion ? 1 : Math.min(1, since(room, "snacks") / 0.8);
    KIDS.forEach(({ x, look }, i) => {
      const hop = calmMotion ? 0 : Math.abs(Math.sin(t * 5 + i * 1.3)) * 7;
      drawPerson(brush, look, part < 1 ? "walk" : "cheer", x + (1 - part) * 120, -4 + i * 6 - (part < 1 ? 0 : hop), t + i, { size: 1.2, flip: true });
    });
  }

  function drawPicnic(brush, room, t) {
    if (!room.my.list.includes("warm")) return;
    const open = calmMotion ? 1 : Math.max(0.05, Math.min(1, (since(room, "warm") - HOP) * 3));
    drawBlanket(brush, -220, 14, 150 * open, undefined, 40);
    if (open === 1) drawLove(brush, -232, -20 - (calmMotion ? 0 : Math.sin(t * 2.6) * 3), 1);
  }

  // Notes fly out of the window where the speaker sits.
  function drawMusic(brush, my, t) {
    const seat = sitting(my).findIndex(([id]) => id === "speaker" || id === "bigSpeaker"), big = my.list.includes("bigSpeaker") ? 1.5 : 1;
    if (seat < 0) return;
    for (let i = 0; i < 3; i++) {
      const part = calmMotion ? 0.3 + i * 0.2 : (t * 0.45 + i / 3) % 1, { x } = SEAT_AT(seat + (big > 1 ? 0.5 : 0));
      brush.globalAlpha = Math.min(1, part * 5, (1 - part) * 2.4);
      drawNote(brush, x - 30 + i * 30 + Math.sin(part * 7 + i) * 9, -262 - part * 74, 0.9 * big, i);
    }
    brush.globalAlpha = 1;
  }

  // ---------- small pictures for the van page, the parks and the lawn ----------

  const NOTES = ["#e4572e", "#17876f", "#7a5bb0"];
  function drawNote(b, x, y, size, which = 0) {
    moved(b, x, y, 0.12, () => {
      b.scale(size, size);
      for (const [color, more] of [[CREAM, 5], [NOTES[which % 3], 0]]) {
        b.strokeStyle = b.fillStyle = color;
        b.lineWidth = 3.4 + more;
        b.beginPath(); b.moveTo(5, 0); b.lineTo(5, -21); b.quadraticCurveTo(8, -15, 15, -13); b.stroke();
        b.beginPath(); b.ellipse(0, 1, 6.4 + more / 2, 4.8 + more / 2, -0.4, 0, Math.PI * 2); b.fill();
      }
    });
  }

  // A heart that waits for you.
  function drawLove(b, x, y, size) {
    b.save();
    b.translate(x, y);
    b.scale(size, size);
    inked(b, () => { b.moveTo(0, 13); b.bezierCurveTo(-24, -3, -12, -19, 0, -7); b.bezierCurveTo(12, -19, 24, -3, 0, 13); b.closePath(); }, "#ff3f5e", 3.6);
    line(b, -8, -7, -4, -9, 3.4, "rgba(255,255,255,.85)");
    b.restore();
  }

  // A picnic blanket on the ground. x, y is the middle of its front edge. deep: how much of it you see. In a park you see it from the side, so that is only a little.
  function drawBlanket(b, x, y, wide, [cloth, stripe] = ["#e4572e", CREAM], deep = 16) {
    const half = wide / 2, back = deep > 30 ? 0.76 : 0.88, at = part => -half + wide * part;
    b.save();
    b.translate(x, y);
    toy(b, () => polygon(b, [-half * back, 3 - deep, half * back, 3 - deep, half, 3, -half, 3]), cloth, 3.2, INK, () => {
      b.fillStyle = stripe;
      for (const from of [0.1, 0.34, 0.58, 0.82]) { b.beginPath(); polygon(b, [at(from) * back, 2 - deep, at(from + 0.09) * back, 2 - deep, at(from + 0.09), 5, at(from), 5]); b.fill(); }
      if (deep > 30) for (const up of [0.74, 0.32]) box(b, -half, 3 - deep * up, wide, deep * 0.13, stripe);      // from above you see that it is woven both ways
      box(b, -half, -2, wide, 6, SHADOW);
    });
    b.restore();
  }


  // ==========================================================
  //  OUT THERE: THE VAN IN A RUNNING LEVEL
  //  It stands where you start. Everything you packed jumps out,
  //  one thing after the other, and then it is with you. A level
  //  gets it with   things: { parks: [["carryVan", 235], ["carryHands", 0]] }
  // ==========================================================

  const PARKED = 0.6, FIRST = 0.7, EVERY = 0.42, JUMP = 0.65;               // how big the van is, and seconds: when the first thing jumps, the time to the next one, and how long it is in the air

  // What is in the van today? We look once, at the start of the level.
  // Outside the Story there is no page to pack it. Then your last choice comes along, and who never packed a van plays the level just as it always was.
  const noVan = () => !Story.now() && !now().van.length;
  function inVan(world, id) {
    if (!world.van) world.van = noVan() ? [] : [...new Set(carrierNow().flatMap(([where, how]) => packed(where, how)))];
    return world.van.includes(id);
  }

  const seatInLevel = (g, i) => ({ x: g.x + SEAT_AT(i).x * PARKED, y: g.y + (42 + SEAT_AT(i).y) * PARKED, big: SEAT_AT(i).big * PARKED });

  GADGETS.carryVan = {
    layer: "back",
    update(world, g, h) {
      if (!g.seats) {
        inVan(world);
        g.seats = sitting({ where: "van", boxes: 0, list: world.van });
        g.out = world.van.map((id, i) => ({ id, seat: g.seats.findIndex(one => one[0] === id), since: FIRST + i * EVERY }));
      }
      for (const one of g.out) {
        if (one.here || world.time < one.since + (calmMotion ? 0 : JUMP)) continue;
        one.here = true;
        Sound.play("pop");
        burst(world, h.x, h.y - 40, 5, [SUN, CREAM, "#e4572e"]);
      }
    },
    draw(ctx, g, t) {
      if (!g.out || !g.out.length || !onScreen(g.x, 200)) return;
      if (!g.picture) g.picture = kit.hiddenCanvas(640, 270, PARKED * 2 * Math.max(1, view.scale), paintVanPicture);
      ctx.save();
      ctx.translate(g.x, g.y + 42 * PARKED);
      ctx.scale(PARKED, PARKED);
      ctx.lineJoin = ctx.lineCap = "round";
      shadow(ctx, 0, -44, 306);
      ctx.drawImage(g.picture, -320, -298, 640, 270);
      g.seats.forEach((one, i) => { const away = g.out.find(two => two.id === one[0]); if (!away || world.time < away.since) drawSeated(ctx, one, i, t); });
      drawWheels(ctx, 0);
      ctx.restore();
      if (!calmMotion) for (const one of g.out) drawJump(ctx, g, one, t);
    }
  };

  // Out of the window, over to you, and small enough to carry.
  function drawJump(ctx, g, one, t) {
    const part = (world.time - one.since) / JUMP, from = seatInLevel(g, one.seat), go = part * part * (3 - 2 * part);
    if (part <= 0 || part >= 1) return;
    drawThing(ctx, one.id, from.x + (hero.x - from.x) * go, from.y + (hero.y - 20 - from.y) * go - Math.sin(part * Math.PI) * 74, from.big + (0.24 - from.big) * go, t);
  }

  // What you have with you while you run: the speaker in your hand, its music, and everything you hand to somebody.
  GADGETS.carryHands = {
    layer: "back",
    update(world, g, h) {
      g.x = h.x;
      if (!g.flying) Object.assign(g, { flying: world.handed = [], side: h.dir, loud: ["bigSpeaker", "speaker"].find(id => inVan(world, id)) });
      if (g.loud && !g.on) {
        g.on = true;
        world.moreReach = (world.moreReach || 1) * LOUDER;                 // wakeReach in crowd.js reads it
        onHero.push((b, h, at) => { if (hasLanded(world, g.loud)) drawThing(b, g.loud, at.hand.x + g.side * 9, at.hand.y + 19, 0.29, world.time); });
      }
      g.side += (h.dir - g.side) * 0.12;                                   // when you turn around, it swings to the other side
      if (g.loud) for (const group of world.gadgets) if (group.kind === "crowd") for (const one of group.folks) if (one.waking && !one.heard) { one.heard = true; if (!group.atBell) sendNote(world, group.x + one.dx, group.y - 96); }
      while (g.flying.length && world.time > g.flying[0].since + 1) g.flying.shift();
    },
    draw(ctx, g, t) {
      if (g.loud && hasLanded(world, g.loud) && !world.breath) drawWaves(ctx, hero.x + g.side * 20, hero.y - 24, g.side, 1);
      for (const one of g.flying || []) drawHanded(ctx, one, t);
      drawLoves(ctx);
    }
  };

  const hasLanded = (world, id) => { const van = world.gadgets.find(g => g.kind === "carryVan"), one = van && van.out && van.out.find(one => one.id === id); return !one || Boolean(one.here); };

  // You give something to somebody: it flies from you to x, y. id: a thing, or "note". which: its color. How long it takes comes back.
  const HAND_OVER = 0.34;
  function handTo(world, id, x, y, size = 0.36, which = 0) {
    if (world.handed) world.handed.push({ id, x, y, size, which, fromX: hero.x, fromY: hero.y - 34, since: world.time });
    return HAND_OVER;
  }
  const sendNote = (world, x, y) => handTo(world, "note", x, y, 1, Math.round(Math.abs(x) / 50));

  function drawHanded(ctx, one, t) {
    const part = (world.time - one.since) / (one.id === "note" ? 0.7 : HAND_OVER), go = calmMotion ? 1 : Math.min(1, part);
    if (part >= 1 || part < 0) return;
    const x = one.fromX + (one.x - one.fromX) * go, y = one.fromY + (one.y - one.fromY) * go - Math.sin(go * Math.PI) * 50;
    if (one.id === "note") drawNote(ctx, x, y, one.size, one.which);
    else if (one.id === "mats") moved(ctx, x, y - 8, go * 5, () => { ctx.scale(one.size * 1.2, one.size * 1.2); rolledMat(ctx, 0, 0, one.which); });
    else drawThing(ctx, one.id, x, y, one.size, t, one.which);
  }

  // ---------- posters on poles ----------

  // Tap next to a pole (a tap is a jump) and the poster goes up at once. Just running past works, too. It says yes once, right when it goes up.
  const REACH = 46, JUMP_REACH = 130;
  function tapPole(world, g, h) {
    const reach = !h.onGround && h.vy < 0 ? JUMP_REACH : REACH;
    if (g.up || !inVan(world, "posters") || Math.abs(h.x - g.x) > reach || Math.abs(h.y - g.y) > 240) return false;
    Object.assign(g, { up: true, since: world.time });
    Sound.play("tape");
    burst(world, g.x, g.y - 128, 5, [CREAM, "#ffe27a", "#e86a92"]);
    return true;
  }

  // ---------- people who run behind you ----------

  // They follow the way you went, step by step. So they jump where you jumped. g.team is the list of them.
  const RUNNER_GAP = 62, SMALL_GAP = 34;                                   // how far apart. Small kids stay closer
  function runBehind(world, g, h, dt) {
    g.way = g.way || [];
    g.team = g.team || [];
    keepWay(g, h);
    let far = 0;
    for (const one of g.team) runAlong(world, g, h, one, far += one.who.size < 0.8 ? SMALL_GAP : RUNNER_GAP, dt);
  }

  function keepWay(g, h) {
    const last = g.way[0];
    if (last && Math.hypot(h.x - last.x, h.y - last.y) > 260) g.way = [];                    // you fell and came back: they start next to you
    if (g.way[0] && Math.hypot(h.x - g.way[0].x, h.y - g.way[0].y) < 6) return;
    g.way.unshift({ x: h.x, y: h.y });
    if (g.way.length > 60) g.way.pop();
  }

  function runAlong(world, g, h, one, behind, dt) {
    const still = Math.abs(h.vx) < 24 && h.onGround;
    let step = Math.min(g.way.length - 1, Math.round(behind / 6)), place = g.way[step];
    while (still && step > 0 && groundAt(world, place.x) === null) place = g.way[--step];      // nobody waits over a gap
    if (!place) return;
    const floor = groundAt(world, place.x), y = still && floor !== null ? floor : place.y, x = place.x, pull = Math.min(1, dt * 11);
    if (Math.abs(x - one.x) > 3) one.dir = Math.sign(x - one.x);
    const far = Math.abs(x - one.x) > 700;
    one.x += (x - one.x) * (far ? 1 : pull);
    one.y += (y - one.y) * (far ? 1 : pull);
    const inTheAir = floor === null || one.y < floor - 26;
    const pose = world.won || inTheAir ? "cheer" : still && Math.abs(x - one.x) < 14 ? "stand" : "jog";
    if (pose !== one.pose) Object.assign(one, { from: one.pose, pose, blend: 0 });
    one.blend = Math.min(1, one.blend + dt * 8);
  }

  // paint(one, tall, hop) draws what they wear or carry.
  function drawBehind(b, g, t, paint) {
    for (const one of [...(g.team || [])].reverse()) {
      const size = 0.94, tall = size * one.who.size, own = t + one.who.number;
      const hop = one.pose === "jog" ? Math.abs(Math.sin(own * 9)) * 4 : one.pose === "cheer" ? Math.abs(Math.sin(own * 6)) * 8 : 0;
      People.draw(b, one.who, one.pose, one.x, one.y, own, { size, flip: one.dir < 0, from: one.from, blend: one.blend });
      paint(one, tall, hop);
    }
  }

  // ---------- hearts that wait for you, and snacks ----------

  const MOST_HEARTS = 6;
  function giveHeart(world, x, y) {
    if (world.hearts < MOST_HEARTS) world.hearts++;
    Sound.play("heart");
    burst(world, x, y, 12, ["#ff5d8f", SUN, "#ffffff"]);
    world.loves = [...world.loves || [], { x, y, since: world.time }];
  }
  const drawWaiting = (b, x, y, t) => drawLove(b, x, y + (calmMotion ? 0 : Math.sin(t * 2.8) * 4), 1);
  function drawLoves(b) {                                                  // and there it flies to you
    for (const one of world.loves || []) {
      const part = (world.time - one.since) / 0.55;
      if (part < 1) drawLove(b, one.x + (hero.x - one.x) * part * part, one.y + (hero.y - 70 - one.y) * part, 1.15 - part * 0.5);
    }
  }
  const CLOTHS = [["#e4572e", CREAM], ["#4c86c6", CREAM], ["#7a5bb0", SUN]], clothAt = x => CLOTHS[Math.round(Math.abs(x) / 40) % CLOTHS.length];

  // Two small kids sit by a snack basket. It stands next to each lantern, or at the places in the list "at".
  const BASKET = -46, SMALL = [[-34, 3141], [-66, 3148], [-34, 3155], [-66, 3162]], HEART_UP = 98;
  GADGETS.carrySnacks = {
    layer: "back",
    update(world, g, h) {
      g.x = h.x;
      if (!inVan(world, "snacks")) return;
      g.stops = g.stops || (g.at ? g.at.map(x => ({ x, y: groundAt(world, x) })) : world.lanterns.map(lantern => ({ lantern, x: lantern.x + BASKET, y: lantern.y }))).map((stop, i) => ({
        ...stop, kids: SMALL.slice(i % 2 * 2, i % 2 * 2 + 2).map(([dx, number]) => ({ x: stop.x + dx, y: groundAt(world, stop.x + dx) ?? stop.y, look: { ...People.make(number, "street"), size: 0.62, head: 1.28 } }))
      }));
      for (const stop of g.stops) {
        stop.near = Math.abs(h.x - stop.x) < 380;
        if (stop.taken || !(stop.lantern ? stop.lantern.lit : Math.abs(h.x - stop.x) < 50 && Math.abs(h.y - stop.y) < 170)) continue;
        stop.taken = world.time;
        giveHeart(world, stop.x, stop.y - HEART_UP);
      }
    },
    draw(b, g, t) {
      for (const stop of g.stops || []) if (onScreen(stop.x, 160)) drawSnacks(b, stop, t);
    }
  };

  function drawSnacks(b, stop, t) {
    stop.kids.forEach((kid, i) => {
      const joy = stop.near || stop.taken, hop = joy && !calmMotion ? Math.abs(Math.sin(t * 5.4 + i * 1.4)) * 9 : 0;
      drawPerson(b, kid.look, joy ? "cheer" : "sit", kid.x, kid.y - hop, t + i, { size: 1.05, flip: hero.x < kid.x });
    });
    drawThing(b, "snacks", stop.x, stop.y + 1, 0.4, t);
    if (!stop.taken) drawWaiting(b, stop.x, stop.y - HEART_UP, t);
  }


  // Rings of sound, right on the beat. way: 1 to the right, -1 to the left, 0 all around. own: a beat of your own, from 0 to 1.
  function drawWaves(b, x, y, way, size, own) {
    const song = Sound.beat && Sound.beat(), now = own !== undefined ? own : song ? song.since / song.every : (typeof clock === "number" ? clock : 0) / 0.6 % 1;
    b.lineCap = "round";
    for (let i = 0; i < 2; i++) {
      const part = calmMotion ? 0.35 + i * 0.3 : (now + i) / 2, r = (12 + part * 54) * size, middle = way < 0 ? Math.PI : 0, open = way ? 0.62 : Math.PI;
      b.globalAlpha = Math.min(1, Math.max(0, 1 - part)) * 0.85;
      for (const [color, wide] of [["rgba(43, 27, 51, .5)", 7], ["#fff8e6", 3.6]]) {
        b.beginPath();
        b.arc(x, y, r, middle - open, middle + open);
        b.lineWidth = wide * Math.sqrt(size);
        b.strokeStyle = color;
        b.stroke();
      }
    }
    b.globalAlpha = 1;
  }


  // ==========================================================
  //  THE TWO PAGES
  // ==========================================================

  const WORDS = { bag: "Two pockets. Pick two.", van: "The van has four seats. What comes along?" };
  const FULL = { bag: "The bag is full. ¡Vámonos!", van: "The van is full. ¡Vámonos!" };          // everything is packed, so the line stops asking
  const CHOOSING = { hand: "packPick", say: room => room.my.words, patience: THINKING, most: 900, done: driveOff };

  addRoom("packBag", {
    chapter: "shelter", name: "The bag", music: "villita",
    start: room => start(room, "bag"), draw,
    beats: [CHOOSING,
            { seconds: 1.3, start(room) { room.my.gone = true; Sound.play("paper"); } }]
  });

  addRoom("packVan", {
    chapter: "parks", name: "The van", music: "parks",
    start: room => start(room, "van"), draw,
    beats: [CHOOSING,
            { say: room => room.how.bye ?? FULL.van, seconds: 3.2, start(room) { room.my.gone = true; Sound.play("horn"); } }]
  });

  // ["pack", "bag"], ["pack", "van"], and ["pack", "van", { boxes: 2 }] when two seats are taken already.
  addStep("pack", (where, how = {}) => startRoom({ bag: "packBag", van: "packVan" }[where] || "pack " + where, nextStep, how));

  return {
    has: id => owns(id) ? 1 : 0,
    isPacked, outfitColor,
    draw(brush, id, x, y, size, t) { drawThing(brush, id, x, y, size * 0.5, t); },         // next to somebody of the same size
    // For the levels and rooms where you use it. inVan(world, id): did it come along? Asked only once in a level.
    inVan, handTo, sendNote, tapPole, runBehind, drawBehind, giveHeart, drawWaiting,
    drawPoster, drawTaped, drawPole, drawX, drawNote, drawBlanket, clothAt, drawWaves
  };
})();
