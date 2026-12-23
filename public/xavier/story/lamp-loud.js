// ============================================================
//  LOUD AGAIN: sculpt class. Yoga with a beat, and little weights.
//  After a quiet fall, the whole room gets loud together.
//
//    1. THE NUMBERS   the beat, and the three weights
//    2. THE THINGS    weights, winter coats, the speaker, crates
//    3. THE ROOM      hold on one, let go on three
//    4. THE PICTURE   who stands where, and what everybody does
//    5. THE HALLWAY   run! Two crates at once
//    6. THE CHAPTER
//
//  Try this: change BEAT to 0.7. Now Doña Meche says it is too slow.
// ============================================================

(function () {
  const kit = Art.kit;
  const { TAU, INK, roundBox, circle, oval, polygon, inked, toy, box: fill, line, inkedLine } = kit;

  // ==========================================================
  //  1. THE NUMBERS
  // ==========================================================

  const BEAT = 0.48;                      // seconds. The song counts just as fast. Up on one, down on three
  const BAR = BEAT * 4;                   // one, two, three, four
  const ONE_AFTER_ANOTHER = 0.09;         // the people next to you are a hair behind you, and the next ones a hair behind them

  // lifts: how many before your arms wobble.     shakes: after this many you see it coming.     up: seconds until they are all the way up.
  // wakes: how many people one lift wakes up.    roar: how many lifts the loud part has.          Little is always a fine choice.
  // helps: in a round to play again, "in time" is so much wider with these.
  const WEIGHTS = {
    little: { name: "Little", price: 0,  wakes: 1, lifts: 3, shakes: 3, up: 0.13, roar: 3, helps: 1,    holds: "loudLittle" },
    middle: { name: "Middle", price: 40, wakes: 2, lifts: 2, shakes: 1, up: 0.28, roar: 4, helps: 1.15, holds: "loudMiddle", key: "middleWeights" },
    big:    { name: "Big",    price: 80, wakes: 3, lifts: 2, shakes: 1, up: 0.36, roar: 4, helps: 1.3,  holds: "loudBig",    key: "bigWeights", boom: true }
  };
  const REST_WAKES = 3;                   // the rest is part of the round: while you breathe, so many wake up all alone
  const LAUGH_WAKES = 2;                  // no rest? Then everybody goes "phew", and the laughing wakes up these two
  const CATCHING = 6;                     // loud is catching: every so many seconds, one lift wakes up one more
  const CLOSE = BEAT / 2;                 // half a beat early or late is fine
  const CLOSER = 0.2;                     // missed "one"? Then "on the beat" gets this much bigger, twice
  const HELP_AFTER = 2;                   // so many misses, and every lift waits for the next "one" all by itself
  const LONG_ENOUGH = 0.42;               // hold this long, and it was a lift
  const TOO_LONG = 1.6;                   // nobody can hold them up all day. Then they come down by themselves
  const REST = 1.4;                       // seconds without a thumb. Then your arms are fresh again
  const PHEW = 1.5;                       // seconds the whole room hangs over
  const CALLS = 6;                        // how often you call the beat for the new teachers
  const NEXT_TEACHER = 0.13;              // each new teacher is this much behind the one before
  const BENCH_RESTS = 1.2;                // seconds. Before that, no touch can spend a coin
  const SURE = 0.45;                      // a hand that was still this long before the second touch means it
  const ARRIVED = 0.8;                    // seconds. Only in front of a round: fast taps on "Go" can run on into the bench. After such a long break they are over
  const LONG_HERE = 8;                    // seconds. And whoever still taps in that same place so much later means it, too
  const DRUMS = 12;                       // so many touches beside the bench, and the little weights come to you
  const LOOKED = 1.5;                     // or the weights were up in the air for so long. Then a fast touch counts, too
  const NOT_TODAY = 1.7;                  // seconds. Not enough coins? So long the bench says "not today", and the little ones wave

  // A round to play again: nine times four bars, and they get harder. 31 lifts, and 30 of them light the whole string (mats.js).
  // L  up on one, down on three       S  slow: up on one, down on four       D  double: up on one and three, down on two and four       -  rest
  // right: so many seconds early or late are still in time.
  // The lifts of four bars change places in every round (mixed), so the next round is a new one. The first four bars never do.
  const GROUPS = [
    { bars: "L-L-", right: 0.26 },
    { bars: "LLL-", right: 0.24 },
    { bars: "LLL-", right: 0.20 },
    { bars: "LSL-", right: 0.17 },
    { bars: "LLD-", right: 0.15 },
    { bars: "SLS-", right: 0.13 },
    { bars: "LDS-", right: 0.12 },
    { bars: "DLD-", right: 0.11 },
    { bars: "SDS-", right: 0.10 }
  ];
  const LIFTS = { L: [[1, 3]], S: [[1, 4]], D: [[1, 2], [3, 4]], "-": [] };      // up on this dot, down on that one
  const DOWN_IS_EASIER = 1.7;             // coming down may be so much more early or late than going up
  const LATE_GLASS = 0.04;                // seconds. A touch on a glass always arrives a bit late. A key does not
  const WOBBLE = 0.5;                     // seconds your arms wobble when it was not in time
  const THUMB_AGAIN = 3;                  // so many lifts in a row that did not work, and the see-through thumb comes back
  const NEXT_SMALL = 0.6;                 // how big the bar that comes next is
  const ROUND_ARROWS = { up: "#e4572e", down: "#4c86c6", done: "#17b890" };      // red: up. Blue: down. Green: you did it, in time
  const OVER_ARROW = 17;                  // steps. So high Xochi stands over a dot of a round, and you can see the arrow under the feet
  const WIRE = 102, HANDS_UP = 124;       // sideways the wire of your friend hangs so many pixels down (mats.js). So high are the weights of somebody who is 1 big. They never touch
  const APART = 0.05;                     // seconds. After a break the song is ahead. More than this? Then a round catches up fast
  const THANKS = 0.45;                    // seconds your weights shine when they helped you
  const BOOM = { soft: 0.35, big: 1, thanks: 1.5 };      // how the floor answers when your weights come down

  const TEAL = "#1fa090", YELLOW = "#ffd23f", CREAM = "#fff4e1", PLUM = "#2b1b33";
  const COATS = ["#4c86c6", "#e4572e", "#7a5bb0", "#2f8f83", "#d9567a", "#f2a53a"], SCARVES = ["#ffd23f", "#fff4e1", "#ff9fbd", "#e4572e", "#ffd23f", "#4c86c6"];

  const soft = value => { const v = Math.max(0, Math.min(1, value)); return v * v * (3 - 2 * v); };
  const between = (value, low, high) => Math.max(low, Math.min(high, value));

  // How high the weights are, 0 to 1. Lift, lift, lift, rest. The rest is part of it.
  function liftAt(t) {
    const bar = Math.floor(t / BAR) % 4, now = (t / BEAT) % 4;
    return bar === 3 || t < 0 ? 0 : soft(now / 0.4) * (1 - soft((now - 2) / 0.4));
  }
  const isRest = t => Math.floor(t / BAR) % 4 === 3;

  // 1 right on the beat, then it fades. The speaker and the floor use it.
  const boomAt = t => 1 - (t / BEAT) % 1;


  // ==========================================================
  //  2. THE THINGS
  // ==========================================================

  // ---------- weights ----------

  function twoPlates(brush, half, round, thick, color) {
    inkedLine(brush, -half, 0, half, 0, 4, "#d8d3e0");
    for (const side of [-1, 1]) {
      inked(brush, () => roundBox(brush, side * half - thick / 2, -round, thick, round * 2, 3.5), color, 3);
      fill(brush, side * half - thick / 4, -round + 2.5, 2, round, "rgba(255, 255, 255, 0.6)");
    }
  }

  const PAINT = {
    little(brush) { twoPlates(brush, 11, 7, 8, "#7a5bb0"); },
    middle(brush) { twoPlates(brush, 16, 8, 7, "#17706a"); twoPlates(brush, 10, 12, 8, TEAL); },
    big(brush) {                                             // a heavy ball with a handle
      brush.beginPath();
      brush.arc(0, 1, 9, Math.PI, 0);
      brush.lineWidth = 10; brush.strokeStyle = INK; brush.stroke();
      brush.lineWidth = 5; brush.strokeStyle = "#d8d3e0"; brush.stroke();
      toy(brush, () => circle(brush, 0, -17, 17), "#e4572e", 3.4, INK, () => {
        brush.fillStyle = "rgba(43, 18, 48, 0.24)";
        brush.beginPath(); circle(brush, 7, -11, 19); brush.rect(40, -60, -80, 90); brush.fill("evenodd");
        brush.beginPath(); oval(brush, -7, -25, 5, 3.4); brush.fillStyle = "rgba(255, 255, 255, 0.75)"; brush.fill();
      });
      inked(brush, () => circle(brush, 0, -15, 6.5), YELLOW, 2.4);
    }
  };

  function drawWeight(brush, x, y, size, kind = "little") {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    PAINT[kind](brush);
    brush.restore();
  }
  // In a hand, everything is painted on the hero page. There it has to be four times as big.
  for (const kind in WEIGHTS) HOLDS.list[WEIGHTS[kind].holds] = brush => { brush.scale(4.3, 4.3); PAINT[kind](brush); };

  // ---------- winter coats ----------
  // Everybody walked here through the snow, so everybody is wrapped up to the nose. 0, 0 is between the hips.

  function paintCoat(brush, i) {
    const color = COATS[i % COATS.length], scarf = SCARVES[i % SCARVES.length];
    toy(brush, () => {
      brush.moveTo(-48, -106);
      brush.quadraticCurveTo(0, -120, 50, -106);
      brush.bezierCurveTo(76, -60, 74, 10, 66, 34);
      brush.quadraticCurveTo(0, 54, -62, 34);
      brush.bezierCurveTo(-70, 0, -72, -60, -48, -106);
      brush.closePath();
    }, color, 12, INK, () => {
      fill(brush, 34, -130, 60, 200, "rgba(43, 18, 48, 0.2)");
      brush.strokeStyle = "rgba(43, 18, 48, 0.32)";
      brush.lineWidth = 6;
      for (const y of [-66, -30, 6]) { brush.beginPath(); brush.moveTo(-80, y); brush.quadraticCurveTo(0, y + 16, 84, y); brush.stroke(); }
      line(brush, 4, -110, 4, 60, 7, CREAM);
      line(brush, -46, -84, -54, -30, 7, "rgba(255, 255, 255, 0.5)");
    });
    inked(brush, () => roundBox(brush, 14, -98, 24, 62, 9), scarf, 9);
    inked(brush, () => roundBox(brush, -48, -122, 98, 32, 16), scarf, 10);
    for (const x of [-22, 6, 32]) line(brush, x, -116, x - 6, -98, 5, "rgba(43, 18, 48, 0.25)");
  }
  function paintHat(brush, i) {
    const color = SCARVES[(i + 1) % SCARVES.length], band = COATS[(i + 2) % COATS.length];
    toy(brush, () => { brush.moveTo(-66, -16); brush.bezierCurveTo(-74, -100, 78, -108, 74, -24); brush.quadraticCurveTo(4, -44, -66, -16); brush.closePath(); }, color, 11, INK, () => {
      for (const x of [-40, -12, 16, 44]) line(brush, x, -96, x * 1.2, -20, 6, "rgba(43, 18, 48, 0.16)");
    });
    toy(brush, () => { brush.moveTo(-70, -8); brush.quadraticCurveTo(4, -40, 78, -16); brush.lineTo(76, -40); brush.quadraticCurveTo(4, -66, -70, -34); brush.closePath(); }, band, 10, INK, () => {});
    inked(brush, () => circle(brush, 2, -100, 18), CREAM, 9);
  }
  COATS.forEach((_, i) => { COSTUMES["loudCoat" + i] = brush => paintCoat(brush, i); HATS["loudHat" + i] = brush => paintHat(brush, i); });

  // Every new sculpt teacher has a band around the head. It is for the sweat.
  HATS.loudBand = brush => {
    inked(brush, () => { brush.moveTo(-60, -26); brush.quadraticCurveTo(4, -56, 68, -32); brush.lineTo(68, -52); brush.quadraticCurveTo(4, -78, -60, -46); brush.closePath(); }, "#e4572e", 9);
    line(brush, -56, -37, 64, -43, 0.1, CREAM);
    brush.beginPath(); brush.moveTo(-54, -37); brush.quadraticCurveTo(4, -66, 62, -42); brush.lineWidth = 6; brush.strokeStyle = CREAM; brush.stroke();
  };

  // How the coats lie on each other: steps to the side, steps up.
  const PILE = [[0, 0], [-26, -3], [26, -4], [-12, -18], [14, -20], [0, -34], [-22, -30], [20, -36], [-6, -50], [10, -54], [0, -66]];

  // The pile. Something sleeps under it, and it likes loud music.
  function drawPile(brush, x, y, size, howMany, jump, dog, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    for (let i = 0; i < Math.min(howMany, PILE.length); i++) {
      const [dx, up] = PILE[i];
      brush.save();
      brush.translate(dx, up - 9 - jump * (4 + i * 3));
      brush.rotate(((i * 7) % 5 - 2) * 0.16);
      toy(brush, () => oval(brush, 0, 0, 31, 13), COATS[i % COATS.length], 3.2, INK, () => { fill(brush, -40, 3, 80, 16, "rgba(43, 18, 48, 0.2)"); line(brush, -14, -8, 8, -9, 3, "rgba(255, 255, 255, 0.45)"); });
      inkedLine(brush, 4, -4, 20, 6, 5, SCARVES[i % SCARVES.length]);
      brush.restore();
    }
    if (dog > 0) drawDogHead(brush, 0, -PILE[Math.min(howMany, PILE.length) - 1][1] * -1 - 16 - dog * 14 - jump * 34, jump > 0.1, t);
    brush.restore();
  }
  function drawDogHead(brush, x, y, sings, t) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(sings ? -0.35 : Math.sin(t * 1.6) * 0.06);
    brush.scale(0.24, 0.24);
    for (const side of [-1, 1]) inked(brush, () => { brush.moveTo(side * 34, -34); brush.quadraticCurveTo(side * 92, -30, side * 74, 40); brush.quadraticCurveTo(side * 40, 36, side * 34, -34); brush.closePath(); }, "#8a4f2c", 12);
    inked(brush, () => roundBox(brush, -52, -54, 104, 104, 48), "#d99a55", 12);
    if (sings) inked(brush, () => oval(brush, 6, 40, 15, 19), "#8c2f45", 9);
    inked(brush, () => oval(brush, 4, 18, 32, 22), CREAM, 8);
    fill(brush, -8, 4, 24, 15, INK);
    for (const side of [-1, 1]) { if (sings) line(brush, side * 26 - 9, -10, side * 26 + 9, -10, 7, INK); else { brush.beginPath(); circle(brush, side * 26, -10, 8); brush.fillStyle = INK; brush.fill(); } }
    brush.translate(0, 6);
    paintHat(brush, 2);
    brush.restore();
  }

  // A coat with its hat flies through the room. part goes from 0 to 1.
  function drawFlyingCoat(brush, from, to, i, part, high) {
    const go = calmMotion ? soft(part) : part, size = (from.size * (1 - go) + to.size * go) * 0.25;
    brush.save();
    brush.translate(from.x + (to.x - from.x) * go, from.y - 40 * from.size + (to.y - from.y + 40 * from.size - 30 * to.size) * go - Math.sin(part * Math.PI) * high);
    brush.rotate(calmMotion ? 0 : part * TAU * (i % 2 ? 1.5 : -1.5));
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    paintCoat(brush, i);
    brush.translate(0, -150);
    paintHat(brush, i);
    brush.restore();
  }

  // ---------- small things ----------

  // Warm breath in cold air, or a long "phew". part goes from 0 to 1.
  function drawPuff(brush, x, y, size, part) {
    if (part <= 0 || part >= 1) return;
    brush.save();
    brush.globalAlpha = Math.min(1, part * 6) * (1 - part) * 0.95;
    brush.fillStyle = "#ffffff";
    brush.beginPath();
    for (const [dx, dy, round] of [[0, 0, 7], [9, -4, 6], [16, 2, 5]]) circle(brush, x + (dx + part * 22) * size, y + (dy - part * 14) * size, round * size * (0.5 + part));
    brush.fill();
    brush.restore();
  }

  // Drops of sweat hop off a head.
  function drawSweat(brush, x, y, size, t) {
    for (let i = 0; i < 4; i++) {
      const part = (t * 1.5 + i * 0.27) % 1, side = i % 2 ? 1 : -1, far = side * (15 + part * 26) * size, up = -Math.sin(part * 2.6) * 22 * size;
      brush.save();
      brush.globalAlpha = 1 - part;
      inked(brush, () => { brush.moveTo(x + far, y + up - 7 * size); brush.quadraticCurveTo(x + far + 6 * size, y + up + 3 * size, x + far, y + up + 4 * size); brush.quadraticCurveTo(x + far - 6 * size, y + up + 3 * size, x + far, y + up - 7 * size); }, "#9fdcf2", 2.4);
      brush.restore();
    }
  }

  // The speaker. When it goes boom, the round parts jump and the sound flies out. boom goes from 1 to 0.
  function drawSpeaker(brush, x, y, size, boom) {
    const jump = calmMotion ? 0 : boom * boom * 3;
    brush.save();
    brush.translate(x, y - jump);
    brush.scale(size, size);
    brush.lineCap = "round";
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      brush.globalAlpha = Math.max(0, boom - i * 0.22);
      brush.strokeStyle = YELLOW;
      brush.lineWidth = 4.5;
      brush.beginPath();
      brush.arc(side * 14, -40, 30 + i * 12 + (1 - boom) * 9, side > 0 ? -0.62 : Math.PI - 0.62, side > 0 ? 0.62 : Math.PI + 0.62);
      brush.stroke();
    }
    brush.globalAlpha = 1;
    inkedLine(brush, -13, -82, 13, -82, 4, CREAM);
    toy(brush, () => roundBox(brush, -27, -78, 54, 78, 9), TEAL, 4, INK, () => {
      fill(brush, 14, -80, 20, 90, "rgba(43, 18, 48, 0.2)");
      fill(brush, -24, -76, 4, 70, "rgba(255, 255, 255, 0.35)");
    });
    for (const [cy, round] of [[-60, 9], [-28, 18]]) {
      const now = round * (0.9 + boom * 0.16);
      inked(brush, () => circle(brush, 0, cy, now), "#3a2c47", 3.5);
      inked(brush, () => circle(brush, 0, cy, now * 0.45), YELLOW, 2.5);
    }
    brush.restore();
  }

  // Short lines on the floor. The whole room comes down on the beat.
  function drawBoom(brush, x, y, wide, boom) {
    if (boom <= 0) return;
    brush.save();
    brush.globalAlpha = boom;
    brush.lineCap = "round";
    for (const side of [-1, 1]) for (let i = 0; i < 2; i++) line(brush, x + side * (wide + i * 10), y - 2 - i * 5, x + side * (wide + 9 + i * 12), y - 5 - i * 8, 3.5, YELLOW);
    brush.restore();
  }

  // A wooden crate. The left upper corner is at x, y.
  function drawCrate(brush, x, y, wide) {
    const u = wide / 44;
    brush.save();
    brush.translate(x, y);
    brush.scale(u, u);
    toy(brush, () => roundBox(brush, 1.5, 1.5, 41, 41, 4), "#d99a55", 3, INK, () => {
      for (const yy of [15, 29]) fill(brush, 0, yy, 44, 2.4, "#a8683a");
      line(brush, 8, 36, 36, 8, 9, "#a8683a");
      line(brush, 8, 36, 36, 8, 5.4, "#f0bd7c");
      for (const [a, b, w, h] of [[0, 0, 44, 8], [0, 36, 44, 8], [0, 0, 8, 44], [36, 0, 8, 44]]) fill(brush, a, b, w, h, "#e8b06c");
      fill(brush, 0, 0, 44, 3.6, "#f7d39a");
      fill(brush, 36, 8, 1.8, 28, "#a8683a"); fill(brush, 8, 34.4, 28, 1.8, "#a8683a");
    });
    for (const [a, b] of [[6, 6.5], [38, 6.5], [6, 38.5], [38, 38.5]]) fill(brush, a - 1.2, b - 1.2, 2.4, 2.4, INK);
    brush.restore();
  }


  // ==========================================================
  //  3. THE ROOM
  //  One hand does everything in here. Hold: the weights go up.
  //  Let go: they come down. my.press is there while you hold.
  // ==========================================================

  const FACES = [9103, 9110, 9117];                        // they take the mat of whoever is you, or of whoever is not here
  const TEACHERS = [9201, 9207, 9212, 9218, 9224].map((number, i) => ({ ...People.make(number, "yoga", i === 1 ? "wheels" : "shoes"), hat: "loudBand", glasses: i === 3 }));
  const NOT_YET = [null, null, { pose: "film" }, { pose: "dance" }, { pose: "loudSit", face: "closed" }];  // what the last three do until they get it. The last one sits on the mat and rests

  // Who is in class today, and in which order they wake up. The first one waits for a fast song since the very first chapter.
  // guests: the people who came to your class in a week at the studio (weekdoors.js hands them over). They come first, and then your other friends.
  // week: in that week Margarita stands at the door with her list. She can not be in two places, so somebody else has her mat.
  function theClass(guests = [], week = false) {
    const friends = MyClass.list().filter(look => !guests.some(one => one.number === look.number)), all = [...guests, ...friends];
    const rolls = guests.find(onWheels) || all.find(look => look.habit === "rolls"), others = all.filter(look => look !== rolls).slice(0, 4), me = heroNow().id;
    const list = ["meche", others[0], "beto", rolls || others[4], "vanessa", others[1], "xavier", others[2], week ? null : "margarita", others[3]];
    const more = guests.filter(one => !list.includes(one));                                                // so many came? Then Vanessa and Margarita give them their mats, then Beto, and last your friend on wheels
    for (const mat of [4, 8, 2, 3]) if (more.length && !guests.includes(list[mat])) list[mat] = more.shift();
    let spare = 0;
    return list.map(who => who && who !== me ? who : People.make(FACES[spare++], "yoga", "shoes"));
  }

  // A crowd person in a coat has long sleeves in the color of the coat.
  const wrapped = (who, i) => typeof who === "string" ? who : { ...who, cut: "suit", top: COATS[i % COATS.length], bottom: who.bottom, colors: {} };

  function startRoom(room) {
    const people = theClass(room.how.guests, Boolean(room.how.week));
    for (const who of people) if (typeof who === "string") headSpot(who, "stand", 0, 0);              // the first picture of somebody takes longer, so we do it now
    headSpot("you", "stand", 0, 0);
    Sound.setLight(0.3);                                   // the band starts small. It grows with the class
    return { people, cold: people.map(wrapped), kind: room.how.week ? bestOfYours() : "little", clock: 0, trail: new Array(240).fill(0), frame: 0, up: 0, press: null, pressedAt: -99, tired: 0, shaky: false, warned: 0,
             rested: 0, flop: -99, boom: -99, boomBig: 0, slips: 0, lookBar: -9, lastBar: -9, strongAt: -99, woke: [], open: room.how.week ? 0 : -99, cheer: -99, stunt: 0, stuntAt: -99, calls: 0, calledAt: [], turn: -99, door: -99, picked: -99, poor: null, lit: "", litAt: -99, hopAt: -99, touched: 0, calmHand: false, arrived: false, beside: 0 };
  }

  const kindOf = my => WEIGHTS[my.kind];
  const awakeNow = my => my.people.filter((_, i) => my.woke[i] !== undefined).length;
  const tooTired = (my, beat) => my.tired >= (beat.call ? WEIGHTS.little.lifts : kindOf(my).lifts);
  const flopped = room => room.time - room.my.flop < PHEW;
  const placeInBar = my => (my.clock / BEAT) % 4;                                                          // 0 is one, 2 is three
  const barNow = my => Math.floor(my.clock / BAR);

  // How high the weights were some moments ago. That is how the others are always a hair behind you.
  const upAgo = (my, ago) => my.trail[((my.frame - Math.round(ago * 60)) % 240 + 240) % 240];

  // Runs all the time, whatever the hand does.
  function stepRoom(room, dt) {
    const { my } = room, song = Sound.beat(), pull = song && !room.beat.call ? ((song.count + song.since / song.every - placeInBar(my) + 6) % 4 - 2) * BEAT : 0;
    const waits = room.beat.call && !my.press && my.clock >= BAR;                                         // the new teachers wait for you
    const fast = my.still || my.lifts && Math.abs(pull) > APART, most = dt * (fast ? 0.5 : 0.08);         // a round that waits for you, or that comes back from a break, finds the beat of the song faster
    if (waits) my.clock = BAR; else my.clock += dt + between(pull, -most, most);                   // never far away from the music
    const p = my.press, { up } = kindOf(my), goal = !p ? 0 : p.waits ? 0.2 : p.weak && !room.beat.call ? 0.5 : 1, long = p ? up : 0.12;
    if (!room.together) my.up = p ? Math.min(goal, my.up + dt / long) : Math.max(0, my.up - dt / long);
    const now = Math.floor(room.time * 60);
    for (let f = my.frame + 1; f <= now; f++) my.trail[f % 240] = my.up;
    my.frame = now;
  }

  // ---------- the hand ----------

  addHand("loudLift", {
    down(room, beat) { this.press(room, beat); },
    tap(room) { this.letGo(room); },
    up(room) { this.letGo(room); },
    key(room, beat, name) { if (name === "jump") this.press(room, beat); },
    keyUp(room, beat, name) { if (name === "jump") this.letGo(room); },

    start(room) { Object.assign(room.my, { press: null, tired: 0, shaky: false, slips: 0, rested: 0, lookBar: -9, lastBar: -9 }); },
    end(room) { room.my.press = null; },

    // Is it "one"? "now", "wait" (the lift starts with the next one) or "off" (the weights go up, but nobody hears it).
    // One bar has one lift, however fast somebody taps. So the good round is also the quickest one.
    when({ my }, beat) {
      if (beat.call) return my.clock >= BAR ? "now" : "wait";                                             // you say when one is, but every bar has four beats
      const early = placeInBar(my) > 2, away = (early ? 4 - placeInBar(my) : placeInBar(my)) * BEAT, helped = my.slips >= HELP_AFTER;
      const close = CLOSE + (helped && early ? 0 : Math.min(my.slips, 2) * CLOSER);
      if (away <= close && Math.round(my.clock / BAR) !== my.lastBar) return "now";
      return helped ? "wait" : "off";
    },

    press(room, beat) {
      const { my } = room;
      if (my.press || flopped(room) || beat.enough(my) || room.beatTime < (beat.wait || 0)) return;
      const when = my.shaky ? "now" : this.when(room, beat);
      my.pressedAt = room.time;
      my.press = { bar: barNow(my), waits: when === "wait", onBeat: when !== "off", weak: my.shaky, counted: false, alone: my.shaky };      // shaky arms? Then even a tap ends in a phew
      if (when === "off") this.slip(room);
      if (when === "wait") Sound.play("tick"); else this.goUp(room, beat);
    },
    goUp(room, beat) {
      const { my } = room, p = my.press;
      Object.assign(p, { since: room.time, helped: p.waits, waits: false, exact: !p.waits && Math.abs(my.clock - Math.round(my.clock / BAR) * BAR) <= CLOSE });
      if (beat.call) my.clock = 0;
      p.bar = Math.round(my.clock / BAR);
      Sound.play(p.weak ? "spring" : "whoosh");
    },
    slip({ my }) { my.slips++; my.lookBar = barNow(my); },                                                // a ring closes around the first dot now: here comes one!

    // A short tap? The weights only hop. After two of those we help: then a tap is enough, and they come down by themselves.
    letGo(room) {
      const { my } = room, p = my.press;
      if (!p || p.alone || room.fingers.length && !room.fingers.every(finger => finger.beat !== room.beatNow)) return;
      if (p.waits || !p.counted && p.onBeat && (p.helped || my.slips >= HELP_AFTER)) { p.alone = true; return; }
      if (!p.counted) this.slip(room);
      this.comeDown(room);
    },

    comeDown(room) {
      const { my } = room, big = kindOf(my).boom && !room.beat.call;
      if (my.press.counted) {
        Object.assign(my, { boom: room.time, boomBig: big || room.beat.roar ? 1 : 0.35 });
        Sound.play(big || room.beat.roar ? "stomp" : "step");
      }
      my.press = null;
      my.rested = 0;
      if (!my.shaky && tooTired(my, room.beat)) this.getShaky(room);
    },

    getShaky(room) {
      const { my } = room;
      if (room.beat.enough(my)) return;                                                                   // that was the last one
      my.shaky = true;
      if (++my.warned <= 3) room.say("Shaky arms! Rest a beat.");
    },

    // The arms could not do one more. Nothing is lost: everybody hangs over for a moment, and laughs.
    phew(room) {
      Object.assign(room.my, { press: null, flop: room.time, rested: 0 });
      Sound.play("boing");
      room.later(0.35, () => Sound.play("breathe"));
      if (room.beat.laughed) room.later(0.7, () => room.beat.laughed(room));
      room.later(PHEW, () => this.fresh(room, 1));
    },
    fresh(room, tired) {
      const { my } = room, said = my.shaky;
      Object.assign(my, { shaky: false, tired, rested: 0 });
      if (said && room.voice && String(room.voice.words[0]).startsWith("Shaky")) room.say(room.beat.say);
    },

    step(room, beat, dt) {
      const { my } = room, p = my.press;
      if (p) this.hold(room, beat, p); else this.rest(room, dt);
      if (room.beat === beat && !my.press && my.up < 0.05 && beat.enough(my) && room.time - my.strongAt > beat.after) room.done();
    },
    hold(room, beat, p) {
      const { my } = room;
      if (!p.alone && !room.fingers.length) return this.letGo(room);                                        // the phone turned, or somebody paused
      if (p.waits) { if (beat.call ? my.clock >= BAR : barNow(my) > p.bar) this.goUp(room, beat); return; }
      const since = room.time - p.since, enough = beat.call ? lastTeacher(my) + 0.14 : LONG_ENOUGH;
      if (p.weak) { if (since > 0.5) this.phew(room); return; }
      if (p.onBeat && !p.counted && since >= enough) {
        p.counted = true;
        my.lastBar = beat.call ? -9 : p.bar;
        my.tired++;
        my.strongAt = room.time;
        if (p.exact) my.slips = Math.max(0, my.slips - 1);
        beat.strong(room);
      }
      if (since > (p.alone ? Math.max(BEAT * 2, enough) : TOO_LONG)) this.comeDown(room);
    },
    rest(room, dt) {
      const { my } = room;
      my.rested += dt;
      if (my.rested < REST || !my.tired || flopped(room)) return;
      const round = my.shaky;                                                                             // lift, lift, lift, rest: that was a whole round
      this.fresh(room, 0);
      if (!round) return;
      Sound.play("chime");
      if (room.beat.rested) room.beat.rested(room);
    },

    // Nobody lifts? Then we do it together, twice.
    helped(room) { room.my.press = null; room.my.shaky = false; },
    together(room, beat, part) {
      room.my.up = Math.abs(Math.sin(part * Math.PI * 2));
      if (beat.helpAlong) beat.helpAlong(room, part);
    },

    hint(brush, room) { if (!room.my.shaky && !room.my.press && !flopped(room)) drawBeatThumb(brush, room); },

    play(room, beat) {
      const { my } = room;
      if (room.beatTime < (beat.wait || 0) + 0.1) return [["wait", (beat.wait || 0) + 0.2]];
      if (flopped(room) || my.shaky) return [["wait", 0.3]];
      if (beat.call) return my.clock < BAR ? [["wait", 0.1]] : [["hold", Math.max(BEAT * 2, lastTeacher(my) + 0.24)], ["wait", 0.2]];
      if (my.press) return [["wait", 0.1]];
      const wait = BAR - my.clock % BAR;
      return wait > 0.06 && wait < BAR - 0.1 ? [["wait", Math.min(wait - 0.04, 0.25)]] : [["hold", BEAT * 2], ["wait", 0.2]];
    }
  });

  // ---------- picking weights ----------

  const owned = kind => !WEIGHTS[kind].price || boxes.carry.owned.includes(WEIGHTS[kind].key);
  const bestOfYours = () => ["big", "middle", "little"].find(owned);                                         // a week has no bench. You bring the best ones you own
  const isFree = (room, kind) => owned(kind) || Boolean(room.how.practice);                                  // in Practice you can try them all. Nothing is paid and nothing is kept

  function pickWeights(room, kind) {
    const { my } = room, { key, price } = WEIGHTS[kind];
    if (!isFree(room, kind)) {
      if (!buyInto("carry", key, price)) { my.poor = { kind, since: room.time }; Sound.play("nocoins"); return; }
      Sound.play("buy");
    } else Sound.play("pop");
    my.kind = kind;
    room.done();
  }

  // Weights that cost nothing: one touch, and you have them. Weights that cost coins hop up first, and the second touch pays.
  // So nobody spends coins by accident.
  function touchWeights(room, kind) {
    const { my } = room, { price } = WEIGHTS[kind];
    if (isFree(room, kind) || savings.coins < price) return pickWeights(room, kind);
    if (my.lit !== kind) {
      Object.assign(my, { lit: kind, litAt: room.time });
      room.misses = 1;                                                                                    // now the see-through thumb comes at once: once more, and they are yours
      return Sound.play("tick");
    }
    if ((!my.lifts || my.arrived) && room.beatTime > BENCH_RESTS && (my.calmHand || room.time - my.litAt > LOOKED)) return pickWeights(room, kind);
    my.hopAt = room.time;                                                                                 // too fast to be sure. They hop: yes, once more!
    Sound.play("tick");
  }

  // Which pair is under this finger? Only the weights and their word count. Around the free ones the whole place counts.
  function pairAt(room, x, y) {
    const { bench } = placesOf(room), spot = room.spotAt(x, y), up = bench.y - y, near = Object.keys(WEIGHTS).find((_, i) => Math.abs(x - bench.x[i]) < bench.apart / 2);
    if (spot) return spot.id;
    if (!near || up > 110 * bench.size) return "";
    const on = Math.abs(x - bench.x[Object.keys(WEIGHTS).indexOf(near)]) < Math.max(42 * bench.size, 24 / view.scale) && up < Math.max(56 * bench.size, 44 / view.scale);
    return on || isFree(room, near) ? near : "";
  }

  // The bench in front of a round stands there only once. Two fast presses on Go? The second one is not for the bench, or it is gone
  // before anybody saw it. (DOUBLE_TAP is in game.js.) A finger that belongs to no beat: rooms.js throws the rest of it away.
  const goAgain = room => Boolean(room.my.lifts) && room.beatTime < DOUBLE_TAP / 1000;

  // Are the taps on Go over? Yes, after a break, or when the thumb went to another place: whoever drums on Go stays in one spot. (firstTap and SAME_SPOT are in game.js.)
  const goIsOver = ({ my, time, beatTime }) => time - my.touched > ARRIVED || beatTime > LONG_HERE || Math.hypot(firstTap.x - my.goSpot.x, firstTap.y - my.goSpot.y) > SAME_SPOT;

  addHand("loudPick", {
    ...HANDS.tap,
    down(room) {
      const { my, time } = room;
      if (goAgain(room)) { room.finger.beat = -1; my.touched = time; return; }
      my.calmHand = time - my.touched > SURE;
      if (my.lifts) my.arrived = my.arrived || goIsOver(room);
      my.touched = time;
    },
    key(room, beat, name) {
      if (name === "left" || name === "right") room.my.arrived = true;                                    // nobody drums on Go with an arrow
      if (goAgain(room)) room.my.touched = room.time; else HANDS.tap.key.call(this, room, beat, name);
    },
    tap(room, beat, x, y) {
      const kind = pairAt(room, x, y);
      room.my.touched = room.time;
      if (kind) { if (room.beatTime > 0.3) touchWeights(room, kind); return; }
      if (room.my.lit) room.misses = 0;
      room.my.lit = "";                                                                                   // a touch somewhere else puts them down again
      if (++room.my.beside >= DRUMS && room.beatTime > 6) pickWeights(room, "little");                     // somebody drums on everything? Then the little ones hop into their hands
    },
    pick(room, beat, spot) { this.down(room); if (WEIGHTS[spot.id]) touchWeights(room, spot.id); },          // the keys end up here
    hint(brush, room) {
      const { lit, litAt } = room.my, kind = lit ? Object.keys(WEIGHTS).indexOf(lit) : room.byKeys ? room.glow : 0;
      if (notToday(room) >= 0 || lit && room.time - litAt < 0.35) return;
      drawTapThumb(brush, room, kind);
    },
    play(room) { const { bench } = placesOf(room); return [["wait", 0.5], ["tap", bench.x[0], bench.words]]; }
  });

  // ---------- what a good lift does ----------

  // The longer the song goes on, the louder it is, and the more of them wake up. So nobody waits long, on the beat or off the beat.
  const wakesNow = room => kindOf(room.my).wakes + Math.floor(room.beatTime / CATCHING);

  function wake(room, howMany) {
    const { my } = room, asleep = my.people.map((_, i) => i).filter(i => my.woke[i] === undefined).slice(0, howMany);
    if (!awakeNow(my) && !my.lifts) meche(room);
    if (my.open < 0) my.open = room.time;                                                                 // your own coat flies first
    asleep.forEach((i, k) => { my.woke[i] = room.time + k * 0.09; });
    if (asleep.length) { Sound.play("pop"); room.later(0.1, () => Sound.play("join")); }
    Sound.setLight(0.3 + 0.7 * awakeNow(my) / my.people.length);
  }
  function meche(room) {
    room.say("Finally. A fast one.", "meche");
    room.later(2.8, () => { if (!room.my.shaky) room.say(room.beat.say); });
  }

  // The loud part. Doña Meche has too much power now: first her pot, then a bike, then the bike with Don Beto on it.
  function roar(room) {
    const { my } = room;
    Object.assign(my, { stunt: my.stunt + 1, stuntAt: room.time });
    Sound.play(my.stunt === 1 ? "lid" : my.stunt === 2 ? "bikeRing" : "giggle");
    room.later(0.1, () => Sound.play("join"));
  }

  const followers = my => between(2 + my.calls, 2, TEACHERS.length);
  const lagOf = i => 0.1 + i * NEXT_TEACHER;
  const lastTeacher = my => lagOf(followers(my) - 1);                                                     // so long until the last one is up, too
  function calledIt(room) {
    const { my } = room, before = followers(my);
    my.calls++;
    if (followers(my) > before) { my.calledAt[before] = room.time; Sound.play("pop"); }
    room.later(0.05, () => Sound.play("join"));
  }

  const BEATS = [
    { hand: "loudPick", say: "Pick what feels right today.", showAfter: 2.5, patience: 14, spots: room => { const { bench } = placesOf(room); return Object.keys(WEIGHTS).map((id, i) => ({ id, name: WEIGHTS[id].name, x: bench.x[i], y: bench.words })); },
      done(room) { room.my.picked = room.time; } },
    { hand: "loudLift", say: "Up on one. Down on three.", showAfter: 2.5, wait: 0.7, most: 30,
      strong: room => wake(room, wakesNow(room)),
      rested: room => { wake(room, REST_WAKES); room.my.strongAt = room.time; },
      laughed: room => { wake(room, LAUGH_WAKES); room.my.strongAt = room.time; },
      enough: my => awakeNow(my) === my.people.length, after: 1.4,
      helpAlong: (room, part) => { const { my } = room; if (awakeNow(my) < part * my.people.length) wake(room, 1); },
      done(room) { const { my, time } = room; my.people.forEach((_, i) => { my.woke[i] = my.woke[i] ?? time; }); if (my.open < 0) my.open = time; Sound.setLight(1); } },
    { hand: "loudLift", say: "This is our kind of loud!", showAfter: 2.5, roar: true,
      start: () => Sound.play("cheer"),
      strong: roar,
      enough: my => my.stunt >= kindOf(my).roar, after: 1.3,
      helpAlong: (room, part) => { if (room.my.stunt < Math.min(3, part * 4)) roar(room); },
      done(room) { room.my.stunt = Math.max(3, room.my.stunt); } },
    { slow: true, seconds: 2.6, start(room) { Object.assign(room.my, { stunt: 9, stuntAt: room.time, cheer: room.time }); Sound.play("cheer"); room.later(0.5, () => Sound.play("giggle")); } },
    { hand: "loudLift", say: "Now you call the beat.", showAfter: 3, wait: 1.1, call: true,
      start(room) { Object.assign(room.my, { turn: room.time, clock: BAR }); Sound.play("whoosh"); },
      strong: calledIt,
      enough: my => my.calls >= CALLS, after: 1.2,
      helpAlong: (room, part) => { if (room.my.calls < Math.floor(part * CALLS)) calledIt(room); },
      done(room) { room.my.calls = CALLS; } },
    { hand: "breathe", breaths: 1, say: "Lift your thumbs.", start() { Sound.setLight(0.15); Sound.play("breathe"); } },
    { slow: true, seconds: 4.4, say: "Loud! You kept the whole room on the beat.",
      start(room) { room.my.cheer = room.time; Sound.setLight(1); Sound.play("cheer"); room.later(1.5, () => { room.my.door = room.time; Sound.play("crate"); }); } }
  ];

  // ---------- a round to play again ----------
  // The song just goes on, and the arrows on the dots say when to lift. You go up in time and come down in time? Then somebody
  // wakes up and sends a light to the string. my.lifts is only there in a round, so every line in this file can ask for it.

  function startRound(room) {
    const my = { ...startRoom(room), kind: ["big", "middle", "little"].find(owned), goSpot: { x: firstTap.x, y: firstTap.y }, lifts: liftsOfRound(), next: 0, still: true, bar: 0, from: 0, by: null, late: LATE_GLASS, tried: 0, lost: 0, good: 0, glad: [], wobbled: -99, giggled: -99, thanked: -99 };
    showFaces(room, my);
    return my;
  }

  // The first picture of a new face takes longer. So everybody shows two faces before the round begins, on a page that nobody sees:
  // awake in the coat, and then without the coat. Twice, because people.js keeps a head only when somebody needs it again.
  const HIDDEN = blankPage(1, 1);
  function showFaces(room, { people, cold }) {
    const pen = HIDDEN.brush, sharp = canvas.width / view.w, { class: places } = placesOf(room);
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    for (const time of [0, 0.4]) people.forEach((who, i) => {
      const { size } = places[i];
      drawPerson(pen, cold[i], "stand", 0, 0, time, { size, face: "you", holds: "" });
      drawPerson(pen, who, "cheer", 0, 0, time, { size });
    });
  }

  // All lifts in one list. bar: in which bar of the round. up and down: the beat, counted from the first "one" of the round.
  // was: "" not played yet, "up" you are in the middle of it, "good", "missed", or "gone" (it was played before the round stood still).
  function liftsOfRound() {
    const bars = GROUPS.flatMap(({ bars, right }, i) => [...(i ? mixed(bars) : bars)].map(letter => ({ letter, right })));
    return bars.flatMap(({ letter, right }, bar) => LIFTS[letter].map(([up, down]) => ({ bar, right, up: bar * 4 + up - 1, down: bar * 4 + down - 1, was: "" })));
  }

  // "LSL-" can become "SLL-" or "LLS-". The rest stays at the end, and it is as hard as before.
  function mixed(bars) {
    const lifts = bars.replace("-", "").split("");
    for (let i = lifts.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1));
      [lifts[i], lifts[other]] = [lifts[other], lifts[i]];
    }
    return lifts.join("") + "-";
  }

  // The words before the first touch. On the smallest phone held sideways the long ones need two lines, and those lie on faces.
  function wordsOfRound({ box }) {
    return !box.upright && box.wide * view.scale < 640 ? "Up on red. Down on blue." : "Up on the red arrow. Down on the next one.";
  }

  // The bench is the only place where the weights are sold. So it stands in front of a round, once, if there is something you can buy.
  let sawBench = false;
  function benchFirst() {
    lookInPurse();
    if (sawBench || !Object.keys(WEIGHTS).some(kind => !owned(kind) && savings.coins >= WEIGHTS[kind].price)) return [];
    sawBench = true;
    return [BEATS[0]];
  }

  const beatsNow = my => my.clock / BEAT - my.from * 4;                                                     // from: in which bar of the song the round began
  const barOfRound = my => my.still ? my.bar : Math.max(my.bar, barNow(my) - my.from);                    // still waiting for you, or for "one"? Then it is the bar that comes first
  const rightOf = (room, lift) => lift.right * kindOf(room.my).helps * Mats.easier(room);
  const byWeights = (room, lift, away) => Math.abs(away) > rightOf(room, lift) / kindOf(room.my).helps;      // in time, but only because your weights helped? With the little ones this never happens

  addHand("loudRound", {
    down(room) { this.press(room); },
    key(room, beat, name) { if (name === "jump") this.press(room); },
    tap(room) { this.letGo(room); },
    up(room) { this.letGo(room); },
    keyUp(room) { this.letGo(room); },
    end(room) { room.my.press = null; },

    // How many seconds away from that beat are we right now? Too early is less than 0.
    away: ({ my }, beat) => (beatsNow(my) - beat) * BEAT - my.late,

    // One finger lifts. When it went down in time, the same finger has to come down in time.
    press(room) {
      const { my } = room;
      if (my.press) return;
      const first = my.still;
      Mats.touched(room);
      Object.assign(my, { by: room.finger.id, late: room.finger.name ? 0 : LATE_GLASS, pressedAt: room.time, tried: 1 });
      if (first) this.begin(room);
      const lift = my.lifts[my.next], away = this.away(room, lift.up), inTime = Math.abs(away) <= rightOf(room, lift), waits = first && !inTime;
      my.press = { bar: barNow(my), waits, onBeat: inTime, weak: false, counted: false, alone: false, helped: false, since: room.time, lift: null };
      if (waits) return Sound.play("tick");
      if (!inTime) { this.wobble(room); return Sound.play("whoosh"); }                                      // not in time? The weights go up anyway
      if (byWeights(room, lift, away)) my.thanked = room.time;
      this.goUp(room, lift);
    },
    goUp(room, lift) {
      const p = room.my.press;
      Object.assign(p, { lift, since: room.time, helped: p.waits, waits: false, onBeat: true });
      lift.was = "up";
      Sound.play("whoosh");
    },

    // Your first touch. Right on "one"? Then this is your first lift. If not, the round begins on the next "one", and your weights wait for it.
    begin(room) {
      const { my } = room, lift = my.lifts[my.next], bars = (my.clock - my.late) / BAR, near = Math.round(bars);
      const isOne = Math.abs(bars - near) * BAR <= rightOf(room, lift);
      my.still = false;
      my.from = (isOne ? near : Math.ceil(bars)) - lift.bar;
      if (my.open < 0) my.open = room.time;                                                                 // off with your coat
    },

    letGo(room) {
      const { my } = room, p = my.press;
      if (!p || room.fingers.some(finger => finger.id === my.by)) return;                                  // another finger went up, not the one with the weights
      const { lift } = p, away = lift ? this.away(room, lift.down) / DOWN_IS_EASIER : 0, inTime = Boolean(lift) && Math.abs(away) <= rightOf(room, lift);
      this.comeDown(room, inTime, inTime && byWeights(room, lift, away));
      if (!lift) return;
      this.played(room, lift, inTime);
    },
    // thanks: only in time because of the weights you bought. Then they shine, and the whole floor jumps.
    comeDown(room, inTime, thanks) {
      const { my } = room, big = thanks || Boolean(kindOf(my).boom);
      my.press = null;
      if (!inTime) return;
      Object.assign(my, { boom: room.time, boomBig: thanks ? BOOM.thanks : big ? BOOM.big : BOOM.soft });
      if (thanks) my.thanked = room.time;
      Sound.play(big ? "stomp" : "step");
    },

    // Not in time. Your arms wobble a little, and somebody giggles. That is all.
    wobble(room) {
      const { my, time } = room;
      my.wobbled = time;
      if (time - my.giggled < 1) return;
      my.giggled = time;
      Sound.play("giggle");
    },

    // One lift is over, and the next one can come. Not in time? Perhaps the next one in the class did it with you: Mats.caught.
    played(room, lift, inTime) {
      const { my } = room, head = nextHead(room);
      if (inTime) { room.goodAt = head; room.good(); }
      const isGood = inTime || Mats.caught(room, head);
      lift.was = isGood ? "good" : "missed";
      Object.assign(my, { next: my.next + 1, lost: inTime ? 0 : my.lost + my.tried, tried: 0 });             // lost: so many in a row did not work, and you did touch
      if (isGood) lightUp(room); else if (my.up > 0.2) this.wobble(room);
      Mats.tried(room);
      if (Mats.over(room)) return room.done();
      if (Mats.waits(room)) this.standStill(room);
    },

    // The song goes on, but the round waits. With your next touch the same bar comes again, without the lifts in it that you did already.
    standStill(room) {
      const { my } = room, { bar } = my.lifts[my.next];
      room.beat.showAfter = 1;                                                                             // the thumb shows it again
      my.lifts.forEach((lift, i) => { if (lift.bar === bar) lift.was = i < my.next ? "gone" : ""; });
      Object.assign(my, { still: true, bar, press: null });
    },

    step(room) {
      const { my } = room, p = my.press, lift = my.lifts[my.next];
      if (my.still) return;
      if (p && !room.fingers.some(finger => finger.id === my.by)) return this.standStill(room);            // a pause, or a turned phone. That is no mistake
      if (p && p.waits) { if (beatsNow(my) >= lift.up) this.goUp(room, lift); return; }
      if (p && !p.lift && room.time - p.since > TOO_LONG) this.comeDown(room, false);
      const late = p && p.lift ? this.away(room, lift.down) - rightOf(room, lift) * DOWN_IS_EASIER : this.away(room, lift.up) - rightOf(room, lift);
      if (late <= 0) return;                                                                               // there is still time
      if (p && p.lift) this.comeDown(room, false);
      this.played(room, lift, false);
    },

    hint(brush, room) { if (room.my.still && !room.my.press) drawBeatThumb(brush, room); },                // while you play: see showsAgain

    // For the test tools: somebody who hears the beat very well.
    play({ my }) {
      const lift = my.lifts[my.next], isOne = my.clock % BAR < 0.06, wait = !my.still ? (lift.up - beatsNow(my)) * BEAT : isOne ? 0 : BAR - my.clock % BAR;
      if (my.press) return [["wait", 0.1]];
      return wait > 0.04 ? [["wait", Math.min(wait - 0.03, 0.25)]] : [["hold", (lift.down - (my.still ? lift.bar * 4 : lift.up)) * BEAT]];
    }
  });

  // A lift in time. The first ten wake up the class, one after the other. After that each of them sends one more light.
  const nextInRow = my => my.good % my.people.length;
  function lightUp(room) {
    const { my } = room, i = nextInRow(my);
    my.good++;
    if (my.woke[i] === undefined) wake(room, 1); else { my.glad[i] = room.time; Sound.play("pop"); }
  }
  // Over the head of the one who is next. The light starts there.
  function nextHead(room) {
    const { my } = room, i = nextInRow(my), { x, y, size } = placesOf(room).class[i];
    return { x, y: y - 96 * size * (my.people[i].size || 1) };
  }

  // The end: everybody is awake, and Doña Meche lifts the bike.
  function cheerAll({ my, time }) {
    my.people.forEach((_, i) => { my.woke[i] = my.woke[i] ?? time; });
    if (my.open < 0) my.open = time;
    Object.assign(my, { stunt: 9, stuntAt: time, cheer: time });
    Sound.setLight(1);
  }

  // What the four dots of a bar say. way: -1 is up, 1 is down, 0 is nothing. holds: the weights are up here. done: you did it in time.
  function signsOf(my, bar) {
    const signs = [0, 1, 2, 3].map(() => ({ way: 0, holds: false, done: false }));
    for (const lift of my.lifts) if (lift.bar === bar && lift.was !== "gone") {
      const up = lift.up - bar * 4, down = lift.down - bar * 4;
      for (let i = up; i < down; i++) signs[i].holds = true;
      Object.assign(signs[up], { way: -1, done: ["up", "good"].includes(lift.was) });
      Object.assign(signs[down], { way: 1, done: lift.was === "good" });
    }
    return signs;
  }

  // Somebody who only taps, or who holds too long, can not get it from the arrows. So the thumb shows it again, in time with the song, until a lift works.
  const showsAgain = ({ my, beat }) => beat.hand === "loudRound" && !my.still && my.lost >= THUMB_AGAIN;

  // How high the weights should be right now, 0 to 1. Vero shows it, and so does the see-through thumb.
  function askedNow(my) {
    const place = placeInBar(my), bar = barOfRound(my), asked = my.lifts.filter(lift => lift.bar === bar && lift.was !== "gone");
    return Math.max(0, ...asked.map(lift => soft((place - lift.up + bar * 4) / 0.4) * (1 - soft((place - lift.down + bar * 4) / 0.4))));
  }


  // ==========================================================
  //  4. THE PICTURE
  // ==========================================================

  // The last teacher of the row sits on the mat first, so that place needs room on both sides.
  // Where everything is. x is a part of the width (0.5 is the middle), y is steps, then how big.
  // round: only in a round to play again. How far to the right the dots are (upright), and then the place of the bar that comes next.
  // roundThumb: there the see-through thumb shows it, beside the dots, so it covers no arrow. See THUMB_LONG.
  // inRound: sideways, in a round, these places are other ones. The four dots lie between Vero and you then, see dotsBeside.
  // ride: there Don Beto rides at the end of a round, on a phone held upright. See ridesBehind.
  // class: the first one is Doña Meche, then the row behind you, then the row at the wall. The order is the order of theClass().
  const PLACES = {
    up: {
      foot: 250, you: [0.5, 625, 1.95], vero: [0.16, 600, 1.5], speaker: [0.11, 742, 1.2], pile: [0.885, 748, 1.1], dots: [0.46, 708, 84], round: [0.46, 0.46, 774], ride: [0.875, 400, 1.15], high: 150, thumb: [0.23, 756], roundThumb: [0.83, 684], callThumb: [0.84, 690],
      class: [[0.84, 600, 1.5], [0.11, 425, 1.15], [0.89, 425, 1.15], [0.3, 425, 1.15], [0.7, 425, 1.15], [0.1, 305, 1], [0.9, 305, 1], [0.3, 305, 1], [0.5, 305, 1], [0.7, 305, 1]],
      pick: { you: [0.5, 560, 1.75], x: [0.18, 0.5, 0.82], y: 698, words: 768, size: 1.72 },
      boss: [0.23, 640, 1.9], horn: [0.09, 752, 1.15], row: [[0.55, 700, 1.45], [0.72, 598, 1.28], [0.83, 510, 1.12], [0.885, 432, 0.98], [0.77, 366, 0.86]], back: [[0.07, 300, 0.9], [0.37, 300, 0.9], [0.48, 300, 0.9], [0.59, 300, 0.9]], door: [0.74, 104, 196], count: [0.42, 786, 84]
    },
    wide: {
      inRound: { vero: [0.25, 456, 1.38], speaker: [0.155, 474, 1.15], thumb: [0.62, 446] },
      foot: 218, you: [0.5, 466, 1.6], vero: [0.29, 456, 1.38], speaker: [0.19, 474, 1.15], pile: [0.92, 490, 1.1], dots: [0.5, 513, 80], round: [0.5, 0.72, 513], high: 90, thumb: [0.34, 446], roundThumb: [0.63, 413], callThumb: [0.285, 446],
      class: [[0.72, 456, 1.38], [0.14, 352, 1.1], [0.84, 352, 1.1], [0.35, 352, 1.1], [0.62, 352, 1.1], [0.06, 270, 0.92], [0.93, 270, 0.92], [0.24, 270, 0.92], [0.42, 270, 0.92], [0.55, 270, 0.92]],
      pick: { you: [0.5, 344, 1.1], x: [0.38, 0.5, 0.62], y: 440, words: 500, size: 1.2 },
      boss: [0.18, 466, 1.65], horn: [0.06, 480, 1.15], row: [[0.36, 478, 1.4], [0.495, 466, 1.34], [0.63, 454, 1.28], [0.76, 442, 1.22], [0.885, 430, 1.16]], back: [[0.3, 282, 0.94], [0.43, 282, 0.94], [0.57, 282, 0.94], [0.85, 282, 0.94]], door: [0.71, 92, 148], count: [0.18, 514, 72]
    }
  };
  // A tablet and a small phone on its side are not so wide: there everybody stands a bit closer together.
  PLACES.close = {
    ...PLACES.wide, inRound: { you: [0.53, 466, 1.45], vero: [0.2, 454, 1.22], speaker: [0.075, 474, 1], roundThumb: [0.655, 413] },
    you: [0.5, 466, 1.45], vero: [0.25, 454, 1.22], speaker: [0.09, 474, 1], pile: [0.92, 492, 0.86], dots: [0.455, 513, 80], round: [0.4, 0.73, 513], thumb: [0.66, 462], roundThumb: [0.635, 413], callThumb: [0.325, 456], boss: [0.21, 466, 1.42], horn: [0.055, 482, 0.95], back: [[0.34, 282, 0.94], [0.46, 282, 0.94], [0.58, 282, 0.94], [0.87, 282, 0.94]],
    pick: { ...PLACES.wide.pick, x: [0.27, 0.5, 0.73], vero: [0.08, 454, 1.22], meche: [0.93, 454, 1.22] },            // the bench needs their places for a moment
    class: [[0.75, 454, 1.22], [0.13, 348, 0.98], [0.87, 348, 0.98], [0.34, 348, 0.98], [0.64, 348, 0.98], [0.06, 268, 0.82], [0.95, 268, 0.82], [0.24, 268, 0.82], [0.43, 268, 0.82], [0.57, 268, 0.82]],
    row: [[0.41, 478, 1.18], [0.54, 466, 1.12], [0.665, 454, 1.06], [0.78, 442, 1], [0.885, 430, 0.95]], count: [0.2, 514, 66]
  };

  // Xochi hops from dot to dot. So in a round, sideways, the dots lie on the free floor between Vero and you, and nobody hops on your feet.
  const LEGS = 38;                                         // steps. So far from the middle of somebody Xochi has room, when they are 1 big
  function dotsBeside(vero, you, y, apart) {
    const from = vero.x + LEGS * vero.size, to = you.x - LEGS * you.size;
    return { x: (from + to) / 2, y, apart: Math.min(apart, (to - from) / 3) };
  }

  let memory = { key: "" };
  function placesOf({ box, my }) {
    const kind = box.upright ? "up" : box.wide > 1100 ? "wide" : "close", inRound = !box.upright && Boolean(my && my.lifts), key = [kind, inRound, Math.round(box.wide), Math.round(box.bottom), view.scale].join(" ");
    if (memory.key === key) return memory;
    const low = box.upright ? Math.min(0, box.bottom - 822) : 0;                                            // a phone that is not so tall
    const put = ([x, y, size]) => ({ x: box.left + box.wide * x, y: y + low, size }), all = inRound ? { ...PLACES[kind], ...PLACES[kind].inRound } : PLACES[kind];
    const roundDots = inRound ? dotsBeside(put(all.vero), put(all.you), all.dots[1], all.dots[2]) : { ...put([all.round[0], all.dots[1]]), apart: all.dots[2] };
    const underWire = (one, i) => inRound && i > 4 ? { ...one, y: Math.max(one.y, box.safe + WIRE / view.scale + HANDS_UP * one.size) } : one;      // in a low window the row at the wall comes a bit closer
    const { pick } = all, [bx, tall, high] = [all.door[0], all.door[1], all.door[2]];
    return memory = {
      key, foot: all.foot, high: all.high, you: put(all.you), vero: put(all.vero), speaker: put(all.speaker), pile: put(all.pile), dots: { ...put(all.dots), apart: all.dots[2] }, roundDots, ride: all.ride && put(all.ride), next: put(all.round.slice(1)), thumb: put(all.thumb), roundThumb: put(all.roundThumb), callThumb: put(all.callThumb),
      class: all.class.map(put).map(underWire), row: all.row.map(put), back: all.back.map(put), boss: put(all.boss), horn: put(all.horn), count: { ...put(all.count), apart: all.count[2] },
      door: { x: box.left + box.wide * bx, y: all.foot, wide: tall, tall: high },
      bench: { you: put(pick.you), vero: put(pick.vero || all.vero), meche: put(pick.meche || all.class[0]), x: pick.x.map(part => box.left + box.wide * part), y: pick.y + low, words: pick.words + low, size: pick.size, apart: (pick.x[1] - pick.x[0]) * box.wide }
    };
  }

  // ---------- the two walls ----------

  // The studio of all the other chapters, with the floor at the height we want.
  const wallBox = (box, foot) => { const tall = (foot - box.top) / 0.58; return { ...box, tall, bottom: box.top + tall }; };

  function paintFloor(pen, box, foot, from) {
    fill(pen, box.left, from, box.wide, box.bottom - from + 2, "#a2abb4");
    const deep = (foot - box.top) / 0.58 * 0.42, x = (i, y) => box.middle + i * box.wide * (0.09 + 0.15 * (y - foot) / deep);
    for (let i = -7; i <= 7; i++) line(pen, x(i, from), from, x(i, box.bottom), box.bottom, 2, "rgba(84, 96, 112, 0.16)");
  }
  function paintMirrorSide(pen, box) {
    if (Rooms.now().how.week) return paintWeekSide(pen, box);
    const { foot } = placesOf({ box }), small = wallBox(box, foot);
    paintStudio(pen, small, 0.92);
    paintFloor(pen, box, foot, small.bottom);
  }

  // Turn around, and you see the other wall: hooks with coats, and the door at the back.
  function paintDoorSide(pen, box) {
    const { foot, door } = placesOf({ box }), { roof } = studioPlaces(wallBox(box, foot));
    fill(pen, box.left, box.top, box.wide, box.tall, "#d3dbe1");
    paintArches(pen, box, roof);
    fill(pen, box.left, roof, box.wide, foot - roof, "#edf1f2");
    fill(pen, box.left, roof, box.wide, 9, "#ffffff");
    fill(pen, box.left, roof + 9, box.wide, 5, "#b9c4ce");
    fill(pen, box.left, foot - 12, box.wide, 12, "#c6d0d8");
    paintFloor(pen, box, foot, foot);
    fill(pen, box.left, foot, box.wide, 5, "#7f8893");
    const y = Math.max(roof + 34, foot - 128), free = x => Math.abs(x - door.x) > door.wide * 0.5 + 44;
    fill(pen, box.left, y - 6, box.wide, 12, "#d99a55");
    fill(pen, box.left, y + 5, box.wide, 3, "#a8683a");
    for (let i = 0, x = box.left + 40; x < box.right; x += 74, i++) if (free(x)) {
      inkedLine(pen, x, y + 2, x, y + 12, 5, "#f7d39a");
      if (i % 3 === 2) continue;
      pen.save(); pen.translate(x, y + 42); pen.scale(0.27, 0.27); pen.lineCap = pen.lineJoin = "round"; paintCoat(pen, i * 5 + 1); pen.restore();
    }
  }

  // A week at the studio? Then your class is at Mural Park, in front of the brick wall, and nobody wears a winter coat. The number is how high it is.
  function paintWeekSide(pen, box) { CHAPTERS.graduation.paintWeekWall(pen, box, placesOf({ box }).foot, box.upright ? 330 : 185); }

  // The door. open goes from 0 to 1, and then you see all the crates.
  function drawDoor(brush, { x, y, wide, tall }, open) {
    const left = x - wide / 2, top = y - tall, u = wide / 3.1, leaf = wide * (1 - open * 0.84);
    toy(brush, () => roundBox(brush, left - 6, top - 7, wide + 12, tall + 8, 5), "#6d4a3a", 4, INK, () => {
      if (open <= 0) return;
      fill(brush, left, top, wide, tall, "#ffe1a1");
      fill(brush, left, y - tall * 0.16, wide, tall * 0.2, "#c79a78");
      for (const [cx, cy] of [[0.1, 1], [1.05, 1], [2.02, 1], [0.5, 2], [1.5, 2], [1.05, 3]]) drawCrate(brush, left + cx * u, y - cy * u * 0.98, u * 0.98);
    });
    toy(brush, () => polygon(brush, [left, top, left + leaf, top + open * 12, left + leaf, y + open * 14, left, y]), "#2f8f83", 4, INK, () => {
      fill(brush, left + leaf * 0.16, top + tall * 0.14, leaf * 0.68, tall * 0.3, "#bfe3e6");
      fill(brush, left + leaf * 0.16, top + tall * 0.56, leaf * 0.68, tall * 0.32, "#277a70");
    });
    inked(brush, () => circle(brush, left + leaf * 0.86, top + tall * 0.53, 4.4), YELLOW, 2.6);
  }

  // Snow behind the tall window. Inside it gets warm, so the glass gets foggy from below.
  function drawWeather(brush, room, t) {
    if (room.how.week) return;                             // Mural Park has other windows
    const { box, my } = room, { foot } = placesOf(room), { window: glass } = studioPlaces(wallBox(box, foot)), warm = awakeNow(my) / my.people.length, { wide, tall } = glass;
    const x = glass.x - wide / 2, y = glass.y - tall;
    brush.fillStyle = "rgba(255, 255, 255, 0.95)";
    brush.beginPath();
    for (let i = 0; i < 16; i++) { const fall = calmMotion ? kit.hash(i, 4) : (kit.hash(i, 4) + t * (0.09 + kit.hash(i, 5) * 0.07)) % 1; circle(brush, x + wide * (0.08 + 0.84 * kit.hash(i, 6)) + Math.sin(t + i) * 4, y + tall * (0.2 + 0.76 * fall), 2 + kit.hash(i, 7) * 1.8); }
    brush.fill();
    if (warm > 0) fill(brush, x, y + tall * (1 - 0.66 * warm), wide, tall * 0.66 * warm, "rgba(255, 255, 255, 0.4)");
  }

  // ---------- one person ----------

  // Everybody in this room does the same four things, a hair after each other:
  // lift, let the arms hang, hang over, or jump because the floor went boom.
  function moveOf(room, lag, tired) {
    const { my } = room, up = upAgo(my, lag), since = tired ? room.time - my.flop - lag : -1, boom = room.time - my.boom - lag;
    const bent = since > 0 && since < PHEW - 0.25, hop = calmMotion || boom < 0 || boom > 0.34 ? 0 : Math.sin(boom / 0.34 * Math.PI) * 17 * my.boomBig;
    if (bent) return { pose: "foldDown", from: "stand", blend: soft(since / 0.18), hop: 0, up: 0, puff: since / 1.1 };
    if (tired && my.shaky) return { pose: up > 0.12 ? "loudShaky" : "loudHang", hop, up, shaky: true };
    return { pose: "lift", hop, up };
  }

  // Arms that wobble. For heroes the places are dots on the hero page, for the crowd they are joints.
  const shake = (t, speed, far) => Math.sin(t * (calmMotion ? speed * 0.14 : speed)) * far * (calmMotion ? 0.6 : 1);
  CLASS_POSES.loudRide = t => ({ ...CLASS_POSES.cheer(t), lift: 0, legFront: 0, legBack: 0 });             // cheers, but sits still: Xavier up on Don Beto's shoulders
  CLASS_POSES.loudHang = t => ({ front: [280 + shake(t, 31, 7), 296 + shake(t, 23, 5)], back: [124 + shake(t, 27, 7), 296 + shake(t, 33, 5)], both: true, body: 0.05, head: 0.1 + shake(t, 19, 0.03), tall: 0.985 });
  CLASS_POSES.loudShaky = t => ({ front: [298 + shake(t, 34, 12), 134 + shake(t, 29, 14)], back: [112 + shake(t, 30, 12), 134 + shake(t, 37, 14)], frontOut: 1.3, backOut: 1.3, up: true, both: true, body: shake(t, 21, 0.05), head: shake(t, 26, 0.08) });
  // For heroes: up goes from 0 to 1, and the pose has no clock at all. The crowd already has a good one, "liftWeight".
  CLASS_POSES.loudLift = up => ({ front: [298 - up * 6, 210 - up * 192], back: [114 + up * 4, 210 - up * 192], frontOut: 1.3, backOut: 1.3, up: true, both: true, straight: up > 0.85, tall: 0.97 + up * 0.08, lift: up * 6, head: -0.1 * up, extra: 0.1 + up * 0.3 });
  const isDrawn = who => typeof who === "string" && !/^mate/.test(who);                                     // a hero or a neighbor, not a crowd person
  const crowdArms = (y, x, far) => t => {
    const a = shake(t, 31, far), b = shake(t, 27, far);
    return { hip: [0, -33], chest: [0, -54], head: [shake(t, 19, far * 0.3), -72], kneeL: [-6, -17], kneeR: [6, -17], footL: [-7, 0], footR: [7, 0], elbowL: [-x + 1 + a * 0.4, (y - 54) / 2], elbowR: [x - 1 + b * 0.4, (y - 54) / 2], handL: [-x - 1 + a, y + b], handR: [x + 1 + b, y + a] };
  };
  for (const [name, pose] of [["loudHang", crowdArms(-28, 17, 1.6)], ["loudShaky", crowdArms(-74, 23, 3.4)]]) if (!People.hasPose(name)) People.addPose(name, pose, pose);
  // Sitting on the mat with both arms around the knees, for somebody who still rests.
  if (!People.hasPose("loudSit")) People.addPose("loudSit", t => {
    const air = Math.sin(t * 1.4) * 0.8;
    return { hip: [-9, -8], chest: [-7, -30 - air], head: [-2, -48 - air], kneeL: [21, -33], kneeR: [15, -37], footL: [23, 0], footR: [15, 0], elbowL: [2, -16], elbowR: [7, -16], handL: [20, -20], handR: [19, -19], floor: true };
  });

  // How high the hands are now. What they carry stands on this line, so it never covers a face.
  function overHands(who, x, y, size, up) {
    const drawn = isDrawn(who), low = handSpot(who, drawn ? "loudLift" : "liftWeight", x, y, { size }).y;
    return low - (y - low) * up * (drawn ? 1.13 : 0.64) - 2;
  }

  // Somebody with weights. up: 0 they wait at the shoulders, 1 they are all the way up.
  // The crowd pose goes up and down with its own clock, so it gets the one second where the arms are as high as we want.
  function drawUp(brush, who, x, y, size, up, more) {
    if (isDrawn(who)) drawPerson(brush, who, "loudLift", x, y, up, { size, holds: "loudLittle", ...more });
    else drawPerson(brush, who, "liftWeight", x, y, Math.asin(up) / 3, { size, holds: "loudLittle", ...more });
  }
  function drawLifter(brush, room, who, x, y, size, lag, t, more = {}) {
    const { tired = true, ...rest } = more, move = moveOf(room, lag, tired);
    if (move.pose === "lift") drawUp(brush, who, x, y - move.hop, size, move.up, rest);
    else drawPerson(brush, who, move.pose, x, y - move.hop, t + lag * 9, { size, holds: move.pose === "foldDown" ? "" : "loudLittle", from: move.from, blend: move.blend, ...rest });
    if (move.shaky && !isDrawn(who)) {                      // in these poses a crowd person holds only one. Here is the other one
      const hand = handSpot(who, move.pose, x, y, { size, flip: rest.flip, reach: rest.flip ? 1 : -1 });
      drawWeight(brush, hand.x + shake(t, 31, 1.6), hand.y + shake(t, 27, 1.6), size * 1.15);
    }
    if (move.puff) drawPuff(brush, x + 34 * size, y - 40 * size, size * 1.5, move.puff);
    if (move.shaky) drawSweat(brush, x, y - 92 * size * (who.size || 1), size * 0.7, t + lag * 5);
  }

  // ---------- the class ----------

  const mats = ["#d9567a", "#e4572e", "#7a5bb0", "#2f8f83", "#f2a53a"];
  const matOf = (who, i) => who === "meche" ? matColor("meche") : typeof who === "object" && who.mat || mats[i % mats.length];
  const joined = (room, i) => room.my.woke[i] === undefined ? -1 : room.time - room.my.woke[i];             // seconds since this one woke up. -1: still asleep in the coat

  function drawClassmate(brush, room, at, i, t) {
    const { my } = room, who = my.people[i], { x, y, size } = at.class[i], since = joined(room, i), lag = ONE_AFTER_ANOTHER * (i === 0 ? 1 : i < 5 ? 2 : 3);
    People.mat(brush, x, y + 2, size * 1.05, matOf(who, i));
    if (since < 0) return drawSleeper(brush, room, i, x, y, size, t);
    if (who === "beto" && ridesBehind(my, at)) return drawRider(brush, at.ride, t);
    if (isAway(my, who)) return;                                                                          // Doña Meche has him
    if (since < 0.8 || my.stunt === 9 && (who !== "meche" || ridesBehind(my, at))) return drawPerson(brush, who, "cheer", x, y, t, { size });
    if (who === "meche" && my.stunt) return drawStrongMeche(brush, room, x, y, size, t);
    const glad = my.glad ? (room.time - my.glad[i]) / 0.45 : 1;                                           // in a round: this one just sent a light, and hops
    drawLifter(brush, room, who, x, glad < 1 && !calmMotion ? y - Math.sin(glad * Math.PI) * 24 * size : y, size, lag, t);
  }

  // Wrapped up to the nose, and asleep on two feet. When you lift, one eye opens.
  // In a week at the studio it is warm and nobody sleeps. They came to your class, so they look at you and wait.
  function drawSleeper(brush, room, i, x, y, size, t) {
    if (room.how.week) return drawPerson(brush, room.my.people[i], "stand", x, y, t + i, { size, holds: "" });
    const { my } = room, cold = calmMotion ? 0 : Math.sin(t * 34 + i * 2) * 0.9 * (Math.sin(t * 1.7 + i * 1.3) > 0.2 ? 1 : 0), hears = upAgo(my, 0.1) > 0.6 && my.press;
    drawPerson(brush, my.cold[i], "stand", x + cold, y - (hears && !calmMotion ? 3 : 0), 0.4, { size, over: "loudCoat" + i % COATS.length, hat: "loudHat" + i % COATS.length, face: hears ? "you" : "closed", holds: "" });
    drawPuff(brush, x + 14 * size, y - 74 * size, size * 0.7, (t * 0.42 + i * 0.37) % 1 * 1.6);
  }

  // ---------- Doña Meche is too strong ----------

  const ORDER = { pot: 1, bike: 2, beto: 3, xavier: 9 };
  const HIGHER = 9;                                        // steps. At the end of a round the bike is a bit higher, so no wheel is in front of her face
  const ASIDE = 0.05;                                      // and on a phone on its side she takes a step to the right (a part of the width), so the words are not in front of Xavier
  const isAway = (my, who) => who === "beto" && my.stunt >= ORDER.beto && my.stunt < 10 || who === "xavier" && my.stunt === 9;

  // The end of a round on a phone held upright: over her hands is the next row, so nobody could see that she lifts the bike.
  // There Don Beto rides on the floor behind her, with Xavier on his shoulders, and she cheers.
  const ridesBehind = (my, at) => Boolean(my.lifts && my.stunt === 9 && at.ride);
  function drawRider(brush, { x, y, size }, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    drawHeldBike(brush, true, true, t, true);
    brush.restore();
  }

  function drawStrongMeche(brush, room, x, y, size, t) {
    const { my } = room, since = room.time - my.stuntAt, up = my.stunt === 9 ? 1 : Math.max(0.12, upAgo(my, ONE_AFTER_ANOTHER)), lean = calmMotion ? 0 : Math.sin(t * 3) * 0.05 * Math.min(3, my.stunt);
    drawUp(brush, "meche", x, y, size, up, { holds: "" });
    const top = overHands("meche", x, y, size, up);
    brush.save();
    brush.translate(x, my.lifts ? top - HIGHER * size : top);
    brush.rotate(my.lifts ? lean * 0.4 : lean);
    const pops = my.stunt === 9 ? 1 : soft(since / 0.16);
    brush.scale(size * pops, size * pops);
    if (my.stunt === 1) paintPot(brush, t);
    else drawHeldBike(brush, my.stunt >= ORDER.beto, my.stunt === 9, t, Boolean(my.lifts));
    brush.restore();
  }
  function paintPot(brush, t) {
    for (const side of [-1, 1]) inked(brush, () => roundBox(brush, side * 30 - 6, -24, 12, 8, 3), "#98a2b6", 3);
    toy(brush, () => roundBox(brush, -28, -38, 56, 40, 6), "#b9c2d3", 3.6, INK, () => { fill(brush, 8, -40, 24, 50, "rgba(43, 18, 48, 0.2)"); fill(brush, -22, -32, 4, 26, "#ffffff"); });
    const hop = calmMotion ? 0 : Math.abs(Math.sin(t * 9)) * 5;
    inked(brush, () => roundBox(brush, -31, -46 - hop, 62, 9, 4), "#d8deea", 3.4);
    inked(brush, () => circle(brush, 0, -50 - hop, 5), "#e0457b", 3);
  }
  // The bike lies on her hands. Don Beto keeps riding, of course. Xavier is on top.
  // rides: at the end of a round he sits on Don Beto's shoulders. So he is behind the cap, and nobody thinks that he stands on it.
  function drawHeldBike(brush, beto, xavier, t, rides) {
    if (xavier && rides) drawPerson(brush, "xavier", "loudRide", -5, -94, t, { size: 0.86 });
    if (beto) drawPerson(brush, "beto", "rideBike", 0, 0, t, { size: 0.92, bike: "#e4572e" });
    else {
      brush.save();
      brush.scale(0.21, 0.21);
      brush.translate(-212, -474);
      brush.lineCap = brush.lineJoin = "round";
      drawBike(brush, t * 6, "#e4572e", false);
      drawBike(brush, t * 6, "#e4572e", true);
      brush.restore();
    }
    if (xavier && !rides) drawPerson(brush, "xavier", "cheer", -4, -118, t, { size: 0.86 });
  }

  // ---------- you ----------

  // A drawing without hands can not hold a weight. It lies on top, and the whole hero gets long to lift it.
  // The X has two arms that point up, so it carries two.
  const UNDER = { little: 6, middle: 10, big: 3 };         // how far each kind of weight goes down from its middle

  // How tall is this drawing really? We paint it once on a small page and look where the paint begins.
  const tops = new Map();
  function topOf(me) {
    if (tops.has(me)) return tops.get(me);
    const page = blankPage(300, 300);
    drawPerson(page.brush, "you", "stand", 150, 280, 0, { size: 1 });
    const area = paintedArea(page), high = area ? 280 - area.top : 80;
    page.width = 0;
    tops.set(me, high);
    return high;
  }
  // up: 0 the weights lie on the head, 1 the whole hero is long.   fold: so far they hang over. Then the weights are on the floor.
  function drawWholeLift(brush, me, x, y, size, up, kind, t, { fold = 0, shaky = false } = {}) {
    const tall = 0.94 + up * 0.2 + (shaky ? shake(t, 30, 0.03) : 0), high = topOf(me) * size, sides = fold ? [] : me.armsUp ? [-33, 33] : [0];
    brush.save();
    brush.translate(x, y);
    brush.rotate(fold ? 0.45 * fold : shaky ? shake(t, 24, 0.05) : 0);
    brush.scale(1.12 - tall * 0.12, tall);
    drawPerson(brush, "you", "stand", 0, 0, t, { size });
    for (const side of sides) {
      brush.save();
      brush.translate(side * size + (shaky ? shake(t + side, 28, 3) : 0), -high);
      brush.scale(1, 1 / tall);                                                                            // the hero gets longer, the weight does not
      drawWeight(brush, 0, -UNDER[kind] * 1.2 * size, size * 1.2, kind);
      brush.restore();
    }
    brush.restore();
  }
  // The calm end of class. A hero without hands can not put them on the belly, so the whole hero gets big and small with the air.
  function drawYouBreathing(brush, room, { x, y, size }, t) {
    if (!heroNow().noArms) return drawPerson(brush, "you", "breatheStand", x, y, t, { size });
    const air = roomBreath(room);
    brush.save();
    brush.translate(x, y);
    brush.scale(0.97 + air * 0.08, 0.97 + air * 0.06);
    drawPerson(brush, "you", "stand", 0, 0, t, { size });
    brush.restore();
  }
  function drawYou(brush, room, { x, y, size }, t, more = {}) {
    const { my } = room, me = heroNow(), coat = my.open < 0, look = coat ? { over: "loudCoat0", hat: "loudHat0" } : {};
    if (coat || room.beat.hand === "loudPick") return drawPerson(brush, "you", more.pose || "stand", x, y, t, { size, holds: "", ...look });
    if (my.stunt === 9 && !my.calls && my.turn < 0) return drawPerson(brush, "you", "cheer", x, y, t, { size });
    const move = moveOf(room, 0, true), nearly = !room.beat.call && my.tired >= kindOf(my).shakes && !flopped(room);      // heavy weights: your arms begin to shake sooner
    const off = room.time - my.wobbled < WOBBLE, sway = off ? shake(t, 33, 4) : nearly && move.up > 0.5 ? shake(t, 33, 1.8) : 0;      // off: in a round, and that was not in time
    if (my.lifts && room.time - my.thanked < THANKS) drawThanks(brush, room, x, y - move.hop, size, move.up, t);
    if (me.noArms) {
      const fold = move.pose === "foldDown" ? move.blend : 0;
      if (fold) for (const side of [-1, 1]) drawWeight(brush, x + (side * 20 - 44) * size, y + ((room.box.upright ? 28 : 6) - UNDER[my.kind] * 1.2) * size, size, my.kind);      // phew. The floor may hold them for a moment
      drawWholeLift(brush, me, x, y - move.hop, size, move.up, my.kind, t, { fold, shaky: move.shaky || off });
    } else if (move.pose === "lift") drawUp(brush, "you", x + sway, y - move.hop, size, move.up, { holds: kindOf(my).holds });
    else drawPerson(brush, "you", move.pose, x, y - move.hop, t, { size, holds: move.pose === "foldDown" ? "" : kindOf(my).holds, from: move.from, blend: move.blend });
    if (move.shaky || nearly) drawSweat(brush, x, y - 84 * size, size * 0.8, t);                         // not in a round: there nobody gets tired
    if (move.puff) drawPhew(brush, x + 46 * size, y - 60 * size, size, move.puff);
  }

  // That was only in time because you have good weights. So they shine for a moment. It is painted before you are, so no line is on your face.
  function drawThanks(brush, room, x, y, size, up, t) {
    const me = heroNow(), part = (room.time - room.my.thanked) / THANKS, far = (24 + 10 * soft(part * 3)) * size;
    const high = me.noArms ? y - topOf(me) * size * (0.94 + up * 0.2) : overHands("you", x, y, size, up);
    const places = me.noArms ? me.armsUp ? [-33, 33].map(side => x + side * size) : [x] : [-1, 1].map(reach => handSpot("you", "loudLift", x, y, { size, reach }).x);
    brush.save();
    brush.globalAlpha = Math.min(1, (1 - part) * 3);
    for (const at of places) drawShine(brush, at, high, far, t);
    brush.restore();
  }

  // The word you say when your arms are done.
  function drawPhew(brush, x, y, size, part) {
    drawPuff(brush, x, y, size * 1.7, part);
    brush.save();
    brush.globalAlpha = Math.min(1, part * 8, (1.05 - part) * 5);
    brush.translate(x + (6 + part * 16) * size, y - (16 + part * 26) * size);
    brush.rotate(-0.14);
    brush.font = "900 " + Math.max(26 * size, 20 / view.scale) + "px ui-rounded, system-ui, sans-serif";
    brush.textAlign = "center";
    brush.lineJoin = "round";
    brush.lineWidth = 9;
    brush.strokeStyle = INK;
    brush.strokeText("phew", 0, 0);
    brush.fillStyle = CREAM;
    brush.fillText("phew", 0, 0);
    brush.restore();
  }

  // ---------- the four dots ----------

  // Somebody hops from dot to dot, exactly on the beat. So you can play with the sound off.
  function drawDots(brush, room, { x, y, apart }, t) {
    const { my } = room, place = placeInBar(my), waits = room.beat.call && !my.press && my.clock >= BAR, still = my.shaky || flopped(room) || waits, now = Math.floor(place), part = place - now, u = apart / 86, letters = Math.max(22 * u, 17.5 / view.scale), high = Math.max(14 * u, letters * 0.56);
    const at = i => x + (i - 1.5) * apart, bar = barNow(my), left = 1 - place / 4, comes = !still && (my.press ? my.press.waits : bar === my.lookBar);
    const here = !still && (bar === my.lookBar + 1 || my.press && my.press.helped) ? between(1 - place / 0.8, 0, 1) : 0;
    const signs = my.lifts && signsOf(my, barOfRound(my)), flies = my.lifts ? nextIsNear(my) : 0;          // a round has other arrows in every bar, and no numbers
    brush.save();
    brush.lineCap = brush.lineJoin = "round";
    if (comes) drawComingOne(brush, at(0), y, 33 * u, high, left, u);
    for (let i = 0; i < 4; i++) {
      const on = (!still && i === now ? 1 - part * 0.6 : waits && i === 0 ? 0.6 + 0.4 * Math.sin(t * 5) : 0) + (i ? 0 : here), held = signs ? signs[i].holds : i < 2;
      brush.globalAlpha = still && !waits ? 0.4 : 1;
      inked(brush, () => oval(brush, at(i), y, 33 * u + on * 4, high + on * 2), on > 0.05 ? kit.mix("#fff4e1", YELLOW, Math.min(1, on)) : held ? "#fff4e1" : "#dfe5ea", 4, PLUM);
      if (signs) { drawSign(brush, at(i), y, u, signs[i], 1 - flies); continue; }
      const arrow = i % 2 === 0;
      writeNumber(brush, i + 1, at(i) - (arrow ? 14 * u + letters * 0.36 : letters * 0.3), y, letters, PLUM);
      if (arrow) drawArrow(brush, at(i) + 14 * u, y, u * 0.85, i === 0 ? -1 : 1);
    }
    brush.globalAlpha = 1;
    if (signs && !my.still) drawNextBar(brush, room, { x, y, apart }, flies);
    const next = (now + 1) % 4, go = soft(part), back = next === 0, bx = still ? at(0) + (my.shaky ? apart * 1.5 : 0) : at(now) + (at(next) - at(now)) * go;
    const low = signs ? OVER_ARROW : 0, jump = still ? 6 + Math.abs(Math.sin(t * 2.4)) * (calmMotion ? 0 : 8) : (low + Math.sin(part * Math.PI) * ((back ? 54 : 34) - low)) * u;
    if (heroNow().id !== "mascot") drawPerson(brush, "xochi", "stand", bx, y - 2 - jump, t, { size: 0.52 * u });
    else { inked(brush, () => circle(brush, bx, y - high - 2 * u - jump, 12 * u), YELLOW, 4, PLUM); }
    brush.restore();
  }
  // The arrow on a dot of a round. Red is up, blue is down, and green is done.
  function drawSign(brush, x, y, u, { way, done }, seen) {
    if (!way || seen <= 0) return;
    brush.save();
    brush.globalAlpha *= seen;
    drawArrow(brush, x, y, u * 1.6, way, done ? ROUND_ARROWS.done : way < 0 ? ROUND_ARROWS.up : ROUND_ARROWS.down);
    brush.restore();
  }
  // The last half beat of a bar: the next bar flies to its place. 0 it waits, 1 it is there.
  const nextIsNear = my => calmMotion || my.still || barNow(my) - my.from < my.bar ? 0 : soft((placeInBar(my) - 3.5) / 0.45);
  // The bar that comes next, small and pale, so nobody is surprised.
  function drawNextBar(brush, room, dots, flies) {
    const { my } = room, bar = barOfRound(my) + 1, { next } = placesOf(room), size = NEXT_SMALL + (1 - NEXT_SMALL) * flies, u = dots.apart / 86 * size;
    if (bar > my.lifts[my.lifts.length - 1].bar) return;
    const x = next.x + (dots.x - next.x) * flies, y = next.y + (dots.y - next.y) * flies;
    signsOf(my, bar).forEach((sign, i) => {
      const at = x + (i - 1.5) * dots.apart * size;
      brush.globalAlpha = 0.65 + 0.35 * flies;
      inked(brush, () => oval(brush, at, y, 33 * u, 16 * u), sign.holds ? "#fff4e1" : "#dfe5ea", 4 * size, PLUM);
      drawSign(brush, at, y, u, sign, 1);
    });
    brush.globalAlpha = 1;
  }
  // Too early or too late? Then a ring closes around the first dot. When it is there, it is "one". left goes from 1 to 0.
  function drawComingOne(brush, x, y, wide, high, left, u) {
    const far = Math.min(left, 0.6) * 74 * u + 5 * u;
    for (const [color, thick] of [[PLUM, 10], [YELLOW, 6]]) {
      brush.beginPath();
      oval(brush, x, y, wide + far, high + far);
      brush.lineWidth = thick * u;
      brush.strokeStyle = color;
      brush.stroke();
    }
  }
  // Up on one. Down on three.
  function drawArrow(brush, x, y, u, way, color = "#e4572e") {
    inked(brush, () => polygon(brush, [x, y + way * 9 * u, x - 13 * u, y - way * 1 * u, x - 5 * u, y - way * 1 * u, x - 5 * u, y - way * 7 * u, x + 5 * u, y - way * 7 * u, x + 5 * u, y - way * 1 * u, x + 13 * u, y - way * 1 * u]), color, 2.6, PLUM);
  }

  // The see-through thumb holds on one and lets go on three, so you see it before you try.
  const THUMB_LONG = 64;                                   // from its tip to its lower end, when its size is 1. In a round it is so small that all of it is in the picture, on a small phone, too
  function drawBeatThumb(brush, room) {
    const at = placesOf(room), { my } = room, call = room.beat.call, { x, y } = call ? at.callThumb : !my.lifts ? at.thumb : !room.byKeys ? at.roundThumb : room.box.upright && my.still ? { x: at.next.x, y: at.next.y - 4 } : room.box.upright ? at.roundThumb : at.thumb, place = call ? room.time / BEAT % 6 : placeInBar(my), down = my.lifts ? askedNow(my) > 0.5 : place < 2;
    const plays = showsAgain(room) && !room.box.upright, higher = plays ? 28 : 0;                          // sideways the next bar is under it while you play. So it ends above those dots
    const size = Math.max(1.4, 1.5 / view.scale), fits = my.lifts ? ((plays ? at.next.y - 20 : room.box.bottom) - y + higher) / THUMB_LONG : size;
    brush.globalAlpha = 0.88;
    if (room.byKeys) drawKeys(brush, SHOW_HOLD.keys, down ? SHOW_HOLD.keys : [], x, y);
    else drawThumb(brush, () => ({ x: 0, y: 0, down }), room.time, x, y - higher, Math.min(size, fits));
  }

  // ---------- picking ----------

  // The see-through thumb on the button of a pair: touch here. It only comes to the lower corner, and its ring stays off the word.
  // The first button has nobody on its left, so there it is a left thumb. side is -1 (left) or 1 (right).
  // In front of a round all of it is in the picture, see wholeThumb.
  function drawTapThumb(brush, room, i) {
    const { bench } = placesOf(room), side = i === 0 ? -1 : 1, button = room.spots()[i], now = room.time % 1.6, down = now > 0.6 && now < 1;
    brush.save();
    brush.globalAlpha = 0.88;
    if (room.byKeys) drawKeys(brush, SHOW_TAP.keys, down ? SHOW_TAP.keys : [], bench.x[i], bench.y - 96 * bench.size);
    else {
      const middle = i === 1, whole = room.my.lifts && !middle ? wholeThumb(room.box, button, side) : null;
      const size = whole ? whole.size : (middle ? 0.95 : 1.2) * Math.max(1, 1 / view.scale);                 // the middle one has a neighbor: a smaller thumb, and it never points at that one
      const free = middle ? (bench.apart - button.wide) / 2 : 99, out = Math.min(9 / view.scale, free - 3 * size);      // a real touch right there still counts
      if (middle) keepWord(brush, button);
      if (whole) brush.translate(whole.x, whole.y); else brush.translate(button.x + side * (button.wide / 2 + out), button.y + 10 * size);
      brush.scale(side, 1);
      if (whole) brush.rotate(whole.turn);
      drawThumb(brush, () => ({ x: 0, y: 0, down }), now, 0, 0, size);
    }
    brush.restore();
  }

  // Under the first and the last button there is hardly any floor, so a thumb would only show its tip there.
  // Upright it stands between the button and the edge of the glass, and it is so small that it covers no word.
  // Sideways it comes from the side, as your own thumbs do when you hold a phone like that. There is free floor beside the buttons.
  const THUMB_HALF = 18, THUMB_LOW = 27;                   // when its size is 1: from its middle to its side when it stands, and to its lower side when it comes from the side
  function wholeThumb(box, button, side) {
    const pixel = 1 / view.scale, one = Math.max(1, pixel), beside = button.x + side * (button.wide / 2 + 9 * pixel);
    if (!box.upright) return { size: 1.2 * one, turn: -1.02, x: beside, y: Math.min(button.y, box.bottom - THUMB_LOW * 1.2 * one) };
    const edge = side < 0 ? box.left : box.right, free = Math.abs(edge - button.x) - halfWord(button) - 2 * pixel;      // so much room there is from the edge to the word
    const size = Math.min(one, free / 32), last = edge - side * (THUMB_HALF * size + 2 * pixel);
    return { size, turn: 0.28, x: side < 0 ? Math.max(beside, last) : Math.min(beside, last), y: Math.min(button.y - 10 * size, box.bottom - THUMB_LONG * size) };
  }

  // Middle is the longest word, and its neighbor is close. So there the ring goes behind the word: nothing is painted where the word is.
  const halfWord = ({ wide, letters }) => wide / 2 - letters * 0.7;
  function keepWord(brush, button) {
    const { x, y, letters } = button, half = halfWord(button), tall = letters * 0.9;
    brush.beginPath();
    brush.rect(x - 2000, y - 2000, 4000, 4000);
    brush.rect(x - half, y - tall / 2, half * 2, tall);
    brush.clip("evenodd");
  }

  // Not enough coins: how far the "not today" is, 0 to 1. Below 0 there is none.
  function notToday({ my, time }) { const part = my.poor ? (time - my.poor.since) / NOT_TODAY : 1; return part < 1 ? part : -1; }

  // How the two weights of a pair stand on the bench right now: steps up, and how far they lean. side is -1 or 1.
  function pairMoves(room, kind, i, side, t) {
    const { my } = room, no = notToday(room), quiet = calmMotion ? 0.4 : 1, again = (room.time - my.hopAt) / 0.4;
    if (my.lit === kind) return { up: again < 1 ? Math.sin(again * Math.PI) * 20 * quiet : 0, lean: 0 };
    if (no >= 0 && my.poor.kind === kind) return { up: Math.abs(Math.sin(no * Math.PI * 3)) * (1 - no) * 30 * quiet, lean: 0 };      // they want to, they hop, and they sink back
    if (no > 0.2 && kind === "little") return { up: (14 + 5 * side * Math.sin(no * 26)) * soft((no - 0.2) * 8) * soft((1 - no) * 8), lean: side * Math.sin(no * 26) * 0.4 * quiet };      // and the little ones wave: we are here!
    return { up: calmMotion ? 0 : Math.max(0, Math.sin(t * 2 - i * 1.1) - 0.8) * 34 * (side > 0 ? 1 : 0.7), lean: 0 };
  }

  // One more touch, and they are yours. The coin of the price tag shows it: it hops to the weights, again and again.
  function drawPayingCoin(brush, room, x, y, up) {
    const part = (room.time - room.my.litAt - 0.2) % 1.3 / 0.75, letters = lettersOf();
    if (part < 0 || part > 1) return;
    const go = soft(part), from = x - letters * 0.5;
    brush.save();
    brush.globalAlpha = Math.min(1, (1 - part) * 6);
    drawCoin(brush, from + (x - from) * go, y - up * go - Math.sin(part * Math.PI) * 34, letters * 0.62);
    brush.restore();
  }

  function drawBench(brush, room, at, t) {
    const { my } = room, { bench } = at, gone = my.picked < 0 ? 0 : soft((room.time - my.picked) / 0.5), size = bench.size, left = bench.x[0] - 62 * size, right = bench.x[2] + 62 * size, drop = gone * 420;
    if (gone >= 1 || room.how.week) return;
    brush.save();
    brush.translate(0, drop);
    for (const x of [left + 30, right - 42]) inked(brush, () => roundBox(brush, x, bench.y + 6, 13 * size, 26 * size, 3), "#a8683a", 4);
    toy(brush, () => roundBox(brush, left, bench.y, right - left, 15 * size, 5), "#d99a55", 4.5, INK, () => { fill(brush, left, bench.y, right - left, 4 * size, "#f7d39a"); fill(brush, left, bench.y + 10 * size, right - left, 9, "rgba(43, 18, 48, 0.2)"); });
    Object.keys(WEIGHTS).forEach((kind, i) => {
      if (my.picked > 0 && my.kind === kind) return;                                                       // they are in your hands already
      const no = notToday(room), sorry = no >= 0 && my.poor.kind === kind ? shake(no, 34, 7) * (1 - no) : 0;                     // the price tag shakes its head
      const x = bench.x[i], lit = my.lit === kind ? soft((room.time - my.litAt) / 0.16) : 0, low = bench.y - [6, 9.3, 26][i] * size * 1.5 - lit * 15 * size, apart = [15, 21, 20][i] * size * 1.05;
      if (lit) drawShine(brush, x, bench.y - 40 * size, 46 * size * lit, t);
      for (const side of [-1, 1]) {
        const { up, lean } = pairMoves(room, kind, i, side, t);
        brush.save();
        brush.translate(x + side * apart, low - up);
        brush.rotate(lean);
        if (kind === "big") brush.scale(1, -1);                                                            // it stands on its ball
        drawWeight(brush, 0, 0, size * [1.2, 1.15, 1.12][i], kind);
        brush.restore();
      }
      if (!isFree(room, kind)) drawPrice(brush, x + sorry, bench.y + 6 * size, WEIGHTS[kind].price, room.beat.hand === "loudPick" ? 1 : 0, sorry, lit);
      if (lit && room.beat.hand === "loudPick") drawPayingCoin(brush, room, x, bench.y + 6 * size, 52 * size);
    });
    brush.restore();
    if (room.beat.hand === "loudPick" && !room.how.practice && !["middle", "big"].every(owned)) drawPurse(brush, room);
  }
  const lettersOf = () => Math.max(24, 17 / view.scale);
  function writeNumber(brush, words, x, y, letters, color) {
    brush.font = "800 " + letters + "px ui-rounded, system-ui, sans-serif";
    brush.textAlign = "left";
    brush.fillStyle = color;
    brush.fillText(words, x, y + letters * 0.36);
  }
  function drawCoin(brush, x, y, size) { brush.save(); brush.translate(x, y); brush.scale(size / 13, size / 13); Art.coin(brush, { x: 0, y: 0 }, 0); brush.restore(); }

  // Short yellow lines all around a thing that waits for your second touch.
  function drawShine(brush, x, y, far, t) {
    const turn = calmMotion ? 0 : t * 0.5;
    for (const [color, wide] of [[INK, 9], [YELLOW, 5]]) for (let i = 0; i < 10; i++) {
      const a = turn + i * TAU / 10;
      line(brush, x + Math.cos(a) * far * 0.94, y + Math.sin(a) * far * 0.8, x + Math.cos(a) * far * 1.2, y + Math.sin(a) * far * 1.02, wide, color);
    }
  }

  // The price hangs on the edge of the bench, over the word: a coin and a number.
  function drawPrice(brush, x, y, price, seen, sorry, lit) {
    const letters = lettersOf(), wide = letters * 2.9, tall = letters * 1.3;
    brush.save();
    brush.globalAlpha = seen;
    brush.translate(x, y);
    brush.rotate(-0.05 + sorry * 0.02);
    brush.scale(1 + lit * 0.12, 1 + lit * 0.12);
    inked(brush, () => polygon(brush, [-wide / 2, 0, -wide / 2 + 10, -tall / 2, wide / 2, -tall / 2, wide / 2, tall / 2, -wide / 2 + 10, tall / 2]), lit ? YELLOW : CREAM, 4);
    drawCoin(brush, -wide / 2 + letters * 0.95, 0, letters * 0.46);
    writeNumber(brush, price, -wide / 2 + letters * 1.55, 0, letters, PLUM);
    brush.restore();
  }
  function drawPurse(brush, room) {
    const { box } = room, no = notToday(room), big = no < 0 ? 0 : soft(no * 7) * soft((1 - no) * 5);                // not enough? Then it comes closer and shows what is in it
    const letters = lettersOf() * (1.1 + big * 0.5), x = box.left + letters * 1.2 + (no < 0 ? 0 : shake(no, 34, 5) * (1 - no)), y = box.safe + letters * 1.5, wide = letters * (1.6 + 0.62 * String(savings.coins).length);
    inked(brush, () => roundBox(brush, x - letters * 0.9, y - letters * 0.8, wide + letters * 0.5, letters * 1.6, 9), CREAM, 4);
    drawCoin(brush, x, y, letters * 0.5);
    writeNumber(brush, savings.coins, x + letters * 0.75, y, letters, PLUM);
  }

  // ---------- the whole room ----------

  function drawCoats(brush, room, at, t) {
    if (room.how.week) return;                                                                             // nobody came in a coat, so there is no pile
    const { my } = room, all = [[my.open, at.you, 0], ...my.people.map((_, i) => [my.woke[i] ?? -1, at.class[i], i])], done = all.filter(([since]) => since >= 0 && room.time - since > 0.75).length;
    const jump = calmMotion ? 0 : between(1 - (room.time - my.boom) / 0.3, 0, 1) * my.boomBig * Math.sin(between((room.time - my.boom) / 0.3, 0, 1) * Math.PI) * 1.6;
    if (done) drawPile(brush, at.pile.x, at.pile.y, at.pile.size, done, jump, soft((done - 5) / 2), t);
    all.forEach(([since, from, i], n) => { const part = since < 0 ? 1 : (room.time - since) / 0.75; if (part > 0 && part < 1) drawFlyingCoat(brush, from, at.pile, i, part, at.high + (n % 3) * 26); });
  }

  function drawFront(brush, room, at, t) {
    const { my } = room, picking = room.beat.hand === "loudPick", boom = (1 - placeInBar(my) % 1) * (0.35 + 0.65 * awakeNow(my) / my.people.length), landed = Math.min(1, between(1 - (room.time - my.boom) / 0.4, 0, 1) * my.boomBig);
    room.painted(brush, "loudMirror", paintMirrorSide);
    drawWeather(brush, room, t);
    brush.translate(0, floorJump(room));
    for (let i = at.class.length - 1; i > 0; i--) drawClassmate(brush, room, at, i, t);
    const there = picking ? 0 : soft((room.time - my.picked) / 0.4), spot = glide(at.bench.you, at.you, there);        // picked? Then everybody goes to their mats
    drawVero(brush, room, glide(at.bench.vero, at.vero, there), t);
    const atEnd = room.beat.part === "end", meche = glide(at.bench.meche, at.class[0], there);            // the end of a round: mats.js shows you and your friend, so you are not here a second time
    if (atEnd && !room.box.upright) meche.x += ASIDE * room.box.wide * soft(room.beatTime / 0.4);
    drawClassmate(brush, room, { ...at, class: [meche] }, 0, t);
    if (!picking && !atEnd) { People.mat(brush, spot.x, spot.y + 3, spot.size * 1.1, matColor("you")); drawBoom(brush, spot.x, spot.y + 4, 52 * spot.size, landed); }
    if (my.shaky && !my.press && !flopped(room)) drawRing(brush, spot.x, spot.y - 48 * spot.size, 66 * spot.size, my.rested / REST, "#fff4e1");      // rest until the ring is closed
    if (!atEnd) drawYou(brush, room, spot, t);
    if (!picking) { drawSpeaker(brush, at.speaker.x, at.speaker.y, at.speaker.size, boom); if (!atEnd) drawDots(brush, room, my.lifts ? at.roundDots : at.dots, t); drawCoats(brush, room, at, t); }
    if (picking || my.picked >= 0 || !my.lifts) drawBench(brush, room, at, t);                             // most rounds have no bench
  }
  const glide = (a, b, part) => ({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, size: a.size + (b.size - a.size) * part });

  // Vero is the teacher. She lifts with you, and while you wait she shows it with the music.
  function drawVero(brush, room, { x, y, size }, t) {
    const { my } = room, shows = room.time - my.pressedAt > BAR * 1.2 && !my.shaky && ["loudLift", "loudRound"].includes(room.beat.hand);
    if (heroNow().id === "vero") return;
    People.mat(brush, x, y + 2, size * 1.05, matColor("vero"));
    if (room.beat.hand === "loudPick") drawPerson(brush, "vero", "wave", x, y, t, { size });
    else if (my.stunt === 9) drawPerson(brush, "vero", "cheer", x, y, t, { size });
    else if (shows) drawUp(brush, "vero", x, y, size, my.lifts ? askedNow(my) : liftAt(placeInBar(my) * BEAT));
    else drawLifter(brush, room, "vero", x, y, size, 0.03, t);
  }

  // ---------- the other side: a row of new teachers ----------

  // The air around somebody: a ring that gets big and small. It is behind them, so it never lies on a face.
  function drawAir(brush, room, { x, y, size }, more) { drawRing(brush, x, y - 46 * size, (40 + roomBreath(room) * more) * size, 1, "#fff4e1"); }

  function drawTeacher(brush, room, at, i, t) {
    const { my } = room, { x, y, size } = at.row[i], who = TEACHERS[i], follows = i < followers(my), since = room.time - (my.calledAt[i] ?? -99), end = room.beat.hand !== "loudLift";
    People.mat(brush, x, y + 2, size * 1.05, mats[(i + 1) % mats.length]);
    if (room.beat.hand === "breathe") drawAir(brush, room, at.row[i], 14);
    if (end) return drawPerson(brush, who, room.beat.hand === "breathe" ? "breatheStand" : "cheer", x, y, t + (room.beat.hand === "breathe" ? 0 : i * 0.4), { size, flip: true });
    if (!follows) return drawPerson(brush, who, NOT_YET[i].pose, x, y, t + i, { size, flip: true, face: NOT_YET[i].face });
    if (since < 0.5) return drawPerson(brush, who, "cheer", x, y, t, { size, flip: true, from: NOT_YET[i].pose, blend: soft(since / 0.2) });      // who sat gets up
    drawLifter(brush, room, who, x, y, size, lagOf(i), t, { flip: true });
  }

  function drawDoorSide(brush, room, at, t) {
    const { my, box } = room, breath = room.beat.hand === "breathe", end = room.beat.hand !== "loudLift", open = my.door < 0 ? 0 : soft((room.time - my.door) / 0.45), boom = breath ? 0.12 : 1 - placeInBar(my) % 1;
    room.painted(brush, "loudDoorSide", paintDoorSide);
    if (box.upright) drawLampString(brush, box.left - 10, 6, box.right + 10, 6, my.calls / CALLS, t);              // every good call lights one more lamp
    drawDoor(brush, at.door, open);
    brush.translate(0, floorJump(room));
    if (open > 0.4) drawTumbling(brush, at.door, room.time - my.door - 0.2);
    at.back.forEach(({ x, y, size }, k) => {
      const who = my.people[[0, 1, 6, 3][k]];
      People.mat(brush, x, y + 2, size, matOf(who, k));
      if (end) drawPerson(brush, who, breath ? "breatheStand" : "cheer", x, y, breath ? t : t + k * 0.3, { size }); else drawLifter(brush, room, who, x, y, size, lastTeacher(my) + 0.08 * (k + 1), t, { tired: false });
    });
    for (let i = TEACHERS.length - 1; i >= 0; i--) drawTeacher(brush, room, at, i, t);
    drawSpeaker(brush, at.horn.x, at.horn.y, at.horn.size, boom);
    const { x, y, size } = at.boss;
    People.mat(brush, x, y + 3, size * 1.1, matColor("you"));
    if (my.shaky && !my.press && !flopped(room)) drawRing(brush, x, y - 48 * size, 66 * size, my.rested / REST, "#fff4e1");
    if (breath) { drawAir(brush, room, at.boss, 26); drawYouBreathing(brush, room, at.boss, t); } else if (end) drawPerson(brush, "you", "cheer", x, y, t, { size }); else drawYou(brush, room, at.boss, t);
    if (!end) drawDots(brush, room, at.count, t);
  }

  // One crate can not wait. It rolls into the room.
  function drawTumbling(brush, { x, y, wide }, since) {
    if (since <= 0) return;
    const part = Math.min(1, since / 0.9), size = wide / 3, bounce = calmMotion ? 0 : Math.abs(Math.sin(part * Math.PI * 2.5)) * (1 - part) * 34;
    brush.save();
    brush.translate(x - wide * 0.2 - part * wide * 0.7, y + 8 + part * 22 - size / 2 - bounce);
    brush.rotate(calmMotion ? 0 : -part * Math.PI);
    drawCrate(brush, -size / 2, -size / 2, size);
    brush.restore();
  }

  // The floor goes "boom", and everything on it shakes for a moment.
  function floorJump({ my, time }) {
    const left = between(1 - (time - my.boom) / 0.22, 0, 1);
    return calmMotion || my.boomBig < 1 ? 0 : Math.sin(left * 14) * 5 * left;
  }

  // The room turns around: one wall slides out, the other one slides in.
  function drawRoom(brush, room, t) {
    const { my, box } = room, at = placesOf(room), part = my.turn < 0 ? 0 : calmMotion ? 1 : soft((room.time - my.turn) / 0.8);
    if (part < 1) { brush.save(); brush.translate(-part * box.wide, 0); drawFront(brush, room, at, t); brush.restore(); }
    if (part > 0) { brush.save(); brush.translate((1 - part) * box.wide, 0); drawDoorSide(brush, room, at, t); brush.restore(); }
    const slipped = my.slips >= 2 && !room.together && !my.press && !my.shaky && room.beat.hand === "loudLift" && room.quiet <= room.beat.showAfter;
    if (slipped || showsAgain(room)) { brush.save(); drawBeatThumb(brush, room); brush.restore(); }
  }

  addRoom("loudSculpt", {
    chapter: "loud", name: "Sculpt", music: "loud", youLead: true, start: startRoom, step: stepRoom, draw: drawRoom, beats: BEATS,
    round: () => typeof Mats === "undefined" ? null : Mats.round({ hand: "loudRound", say: wordsOfRound, worth: liftsOfRound().map(() => 1), before: benchFirst, start: startRound, you: room => placesOf(room).you, over: cheerAll })
  });


  // ==========================================================
  //  5. THE HALLWAY
  //  Your arms are strong now. A spin or a drill goes through two crates in a row.
  // ==========================================================

  const STRIP = 1600;                                      // the picture behind you repeats after this many steps
  const hallColors = {
    ink: PLUM,
    sky: "#dfe6e4", skyStops: ["#cfd8da", "#e2e8e4", "#efe9da", "#efe9da"], sun: "#ffffff", sunX: 0.5, sunY: 100, sunSize: 0,
    haze: "rgba(255, 244, 222, 0.14)", marks: "none",
    cap: "#8b7a86", capLight: "#f1dcc0", capDark: "rgba(0, 0, 0, 0)", trim: "#6d5d6b",
    groundTop: "#6a5568", groundMid: "#5a475a", groundDeep: "#4b3a4d", buried: "#7f687c", plant: "rgba(0, 0, 0, 0)", flower: "rgba(0, 0, 0, 0)",
    stone: "#d9995a", stoneLight: "#f6d6a4", stoneDark: "#a8683a", mortar: "#7d5236", plank: "#d99a55", clothA: "#fff4e1", clothB: "#d9567a"
  };
  const HALL_TOP = -150;

  // A long hallway: pipes under the roof, round lamps, doors with milky glass, and snow in the windows.
  function paintHall(pen) {
    const y = up => up - HALL_TOP;
    fill(pen, 0, 0, STRIP + 8, 700, "#efe2c8");
    for (let row = 0; row < 14; row++) for (let i = 0; i < 34; i++) if (kit.hash(row * 40 + i, 3) > 0.72) fill(pen, i * 48 + (row % 2) * 24, y(-40 + row * 22), 44, 18, "rgba(214, 178, 132, 0.28)");
    fill(pen, 0, y(258), STRIP + 8, 300, "#7dbab0");
    fill(pen, 0, y(250), STRIP + 8, 10, "#fff4e1");
    fill(pen, 0, y(260), STRIP + 8, 4, "#5f9d95");
    for (let i = 0; i < 40; i++) fill(pen, i * 40 + 6, y(276), 3, 160, "rgba(60, 120, 114, 0.22)");
    for (const [up, thick, color] of [[-104, 13, "#d98f6a"], [-80, 9, "#8fb8c9"]]) { fill(pen, 0, y(up), STRIP + 8, thick, color); fill(pen, 0, y(up) + 2, STRIP + 8, 2.5, "rgba(255, 255, 255, 0.6)"); for (let i = 0; i < 8; i++) fill(pen, i * 200 + 60, y(up) - 3, 12, thick + 6, kit.mix(color, "#5a475a", 0.3)); }
    for (let i = 0; i < 4; i++) paintHallPiece(pen, i * 400 + 120, y, i);
    for (let i = 0; i < 4; i++) kit.wrapped(i * 400 + 340, 80, x => paintHallLamp(pen, x, y(-71)));
  }
  function paintHallPiece(pen, x, y, i) {
    if (i % 2) {                                            // a window, and the winter behind it
      kit.box(pen, x - 62, y(60), 124, 130, "#fff4e1");
      kit.box(pen, x - 52, y(70), 104, 110, "#a9cde0");
      pen.fillStyle = "#ffffff"; pen.beginPath();
      for (let k = 0; k < 18; k++) circle(pen, x - 48 + kit.hash(i * 20 + k, 1) * 96, y(76 + kit.hash(i * 20 + k, 2) * 92), 2 + kit.hash(k, 3) * 2);
      oval(pen, x - 20, y(182), 46, 12); oval(pen, x + 34, y(184), 30, 14);
      pen.fill();
      kit.box(pen, x - 62, y(180), 124, 12, "#fff4e1");
      kit.box(pen, x - 3, y(62), 6, 122, "#fff4e1");
      kit.box(pen, x - 58, y(118), 116, 5, "#fff4e1");
      return;
    }
    kit.box(pen, x - 58, y(48), 116, 330, "#a8683a");       // a door
    kit.box(pen, x - 48, y(58), 96, 320, "#d99a6a");
    kit.box(pen, x - 34, y(76), 68, 96, "#e8f3f1");
    kit.line(pen, x - 22, y(150), x + 8, y(92), 7, "#ffffff");
    for (const up of [196, 262]) kit.box(pen, x - 34, y(up), 68, 50, "#c98656");
    circle(pen, x + 38, y(212), 5);
    pen.fillStyle = "#fbd36b"; pen.beginPath(); circle(pen, x + 38, y(212), 5); pen.fill();
  }
  function paintHallLamp(pen, x, y) {
    kit.glow(pen, x, y + 66, 110, "255, 226, 150", 0.55);
    kit.line(pen, x, y, x, y + 34, 4, "#6d5d6b");
    pen.fillStyle = "#2f8f83"; pen.beginPath(); pen.arc(x, y + 60, 36, Math.PI, 0); pen.fill();
    pen.fillStyle = "#fff1b8"; pen.beginPath(); pen.arc(x, y + 60, 15, 0, Math.PI); pen.fill();
  }
  // Closer to you: more crates, a broom and a plant. Somebody is always moving something in here.
  function paintHallThings(pen) {
    for (let i = 0; i < 5; i++) kit.wrapped(i * 320 + 60 + kit.hash(i, 8) * 90, 90, x => {
      if (i % 3 === 1) {
        pen.fillStyle = "#c9696a"; pen.beginPath(); polygon(pen, [x - 24, 78, x + 24, 78, x + 17, 122, x - 17, 122]); pen.fill();
        pen.fillStyle = "#5c9a63";
        for (const turn of [-1.1, -0.55, 0, 0.55, 1.1]) { pen.save(); pen.translate(x, 80); pen.rotate(turn); pen.beginPath(); oval(pen, 0, -34, 11, 36); pen.fill(); pen.restore(); }
        return;
      }
      pen.save(); pen.globalAlpha = 0.55;
      for (const [dx, up] of i % 2 ? [[-30, 1], [16, 1], [-8, 2]] : [[-22, 1], [-20, 2]]) drawCrate(pen, x + dx, 122 - up * 43, 43);
      pen.restore();
    });
  }
  Art.addTheme("loudHall", hallColors, () => ({
    clouds: kit.makeStrip(0, 2, 0.03, null, () => {}),
    far: kit.makeStrip(HALL_TOP, 570, 0.42, "#7dbab0", paintHall),
    middle: kit.makeStrip(0, 2, 0.2, null, () => {}),
    near: kit.makeStrip(300, 124, 0.6, null, paintHallThings)
  }), { front(ctx, view) { kit.ceiling(ctx, view, "104, 88, 108", 0, -40); } }, { crate(ctx, box) { drawCrate(ctx, box.x, box.y, box.w); } });

  // ---------- two crates in a row ----------

  const oneCrate = breakCrate;                             // the way it was before you had weights
  const isStrong = world => world.id === "loudRun" || Array.isArray(boxes.story.done) && boxes.story.done.includes("loud");

  // The crate behind this one: under it when you drill, on top of it or in front of you when you spin.
  function nextCrate(world, box) {
    const far = other => {
      const dx = (other.x - box.x) * (hero.dir || 1), dy = other.y - box.y;
      if (hero.drilling) return Math.abs(dx) < 30 && dy > 0 && dy < 100 ? dy : Infinity;
      if (Math.abs(dx) < 8 && dy < 0 && dy > -50) return 1;
      return dx > 20 && dx < 150 && Math.abs(dy) < 50 ? dx : Infinity;
    };
    const all = world.boxes.filter(other => other.kind === "crate" && !other.gone && !other.soon && other !== box && far(other) < Infinity);
    return all.sort((a, b) => far(a) - far(b))[0];
  }
  function breakSoon(world, from, box, wait = 0) {
    box.soon = true;
    world.gadgets.push({ kind: "loudStar", clock: -wait, x: from.x + 22, y: from.y + 22, box });
  }
  breakCrate = function (world, box) {
    const second = box.soon;                                // a second one never takes a third one along
    oneCrate(world, box);
    if (second || !isStrong(world)) return;
    const next = nextCrate(world, box), wall = box.wall ? world.boxes.filter(other => other.wall && !other.gone && !other.soon) : [];
    if (box.wall) for (const other of wall) breakSoon(world, box, other, Math.hypot(other.x - box.x, other.y - box.y) / 700);      // the big wall: boom, boom, boom
    else if (next) breakSoon(world, box, next);
  };

  // A little weight flies on and hits the next one.
  const FLY = 0.09;
  GADGETS.loudStar = {
    layer: "front",
    update(world, g) { if (g.clock > FLY && !g.hit) { g.hit = true; if (!g.box.gone) breakCrate(world, g.box); } },
    draw(ctx, g) {
      const x = g.box.x + 22, y = g.box.y + 22, part = Math.min(1, g.clock / FLY), after = (g.clock - FLY) / 0.28;
      if (after > 1 || g.clock < 0) return;
      ctx.save();
      ctx.lineCap = ctx.lineJoin = "round";
      if (after < 0 && !g.box.wall) { line(ctx, g.x, g.y, g.x + (x - g.x) * part, g.y + (y - g.y) * part, 9, YELLOW); drawWeight(ctx, g.x + (x - g.x) * part, g.y + (y - g.y) * part, 1.3); }
      else if (after >= 0) {
        const size = calmMotion ? 30 : 22 + after * 34, dots = [];
        for (let i = 0; i < 16; i++) { const round = i % 2 ? size * 0.52 : size, turn = i / 16 * TAU + 0.2; dots.push(x + Math.cos(turn) * round, y + Math.sin(turn) * round); }
        ctx.globalAlpha = 1 - after;
        inked(ctx, () => polygon(ctx, dots), YELLOW, 4, PLUM);
      }
      ctx.restore();
    }
  };

  // The weights in your hands. When you spin, they fly around you.
  function drawMyWeights(brush, h, at) {
    const busy = h.spinning || h.drilling, turn = world.time * 26, run = Math.sin(h.run * 0.4) * 5, middle = { x: h.x, y: (at.head.y + h.y) / 2 };
    for (const side of [-1, 1]) {
      if (busy) drawWeight(brush, middle.x + Math.cos(turn + side * Math.PI / 2) * 34, middle.y + Math.sin(turn + side * Math.PI / 2) * (h.drilling ? 34 : 9), 1.05);
      else if (h.onGround) drawWeight(brush, h.x + side * 21, at.hand.y + side * run, 0.95);
      else drawWeight(brush, h.x + side * 22, at.head.y + 6, 0.95);
    }
  }
  GADGETS.loudHall = {
    layer: "back",
    update(world, g, h) {
      if (!g.on) { g.on = true; onHero.push(drawMyWeights); }
      const tapped = g.winding && !h.winding && !h.spinning && h.onGround && !h.charge && !h.hurt;         // a short tap on Spin, and you stood still (hero.js, launch)
      g.winding = h.winding;
      if (tapped) swing(world, h);
    },
    draw() {}
  };

  // You lean on a crate and only tap Spin? In here that is enough: your arms are strong. The weights swing once around you, and off you go.
  const SWING = 320;                                       // how fast. The crate is gone before you feel it
  function swing(world, h) {
    const leansOn = box => box.kind === "crate" && !box.gone && !box.soon && h.y - 1 > box.y && h.y - HERO_TALL < box.y + box.h && Math.abs(box.x + box.w / 2 - h.x - h.dir * 36) < 14;
    if (!world.boxes.some(leansOn)) return;
    Object.assign(h, { spinning: true, spinTime: 0, speed: h.dir * SWING });
    Sound.play("spin");
  }

  // Somebody of your class. They lift crates, because now they can.
  GADGETS.loudFolk = {
    layer: "back",
    update(world, g, h) { if (!g.saw && Math.abs(h.x - g.x) < 170) { g.saw = true; g.since = world.time; Sound.play("join"); } },
    draw(ctx, g, t) {
      if (!onScreen(g.x, 120) || g.who === heroNow().id) return;
      const joy = g.saw && world.time - g.since < 1.6, up = joy ? 1 : 0.86 + 0.14 * Math.sin(t * 3.2), y = g.y - 2;
      if (g.crates) {
        drawUp(ctx, g.who, g.x, y, 1.05, up, { holds: "", flip: true });
        const top = overHands(g.who, g.x, y, 1.05, up);
        for (let i = 0; i < g.crates; i++) drawCrate(ctx, g.x - 21 + (i % 2 ? 3 : -2), top - (i + 1) * 41 - (joy && !calmMotion ? Math.abs(Math.sin((world.time - g.since) * 7)) * 9 * (i + 1) : 0), 42);
      } else drawPerson(ctx, g.who, joy || world.won ? "cheer" : g.pose || "dance", g.x, y, t, { size: 1.05, flip: true });
    }
  };
  GADGETS.loudSpeaker = { layer: "back", update() {}, draw(ctx, g, t) { if (onScreen(g.x, 80)) drawSpeaker(ctx, g.x, g.y, 1, boomAt(t)); } };

  addLevel({
    id: "loudRun", world: "Studio Story", extra: true, lamp: "loud", seed: 6010, name: "Loud Again", year: "That winter", theme: "loudHall", music: "loud",
    talk: [["start", "Now run! Two crates at once!"]],
    crowd: { style: "yoga", poses: ["cheer"], group: 1, hush: 0, spark: 0.75, party: false },
    friends: false,

    build(t) {
      const folk = (at, who, more) => t.gadget("loudFolk", at, 0, { who, ...more });
      t.taken = [[-1e6, 1e6]];                                             // our own people stand here, so nobody else gets a place

      // first a long way to run, so you are fast. Then the first two, one behind the other
      t.flat(1290);
      t.gadget("loudHall", 0);
      t.gadget("loudSpeaker", 250);
      t.crates(730).crates(812);
      folk(970, "xavier", { pose: "wave" });
      t.crates(1130, 1, 2);

      // up two steps: pairs of towers
      t.up(170, 54);
      t.flat(860);
      t.crates(90).crates(196);
      folk(350, "beto", { crates: 2 });
      t.crates(500, 1, 2).crates(640, 1, 2);
      t.down(170, 54);

      // a big block. Go through it, or jump up and drill
      t.flat(820);
      folk(110, "vanessa", { pose: "wave" });
      t.crates(260, 3, 2);
      folk(560, "margarita", { crates: 1 });
      t.crates(690).crates(784);
      t.hill(440, 62);

      // a long row, and every second one goes by itself: pop pop, pop pop, pop pop
      t.flat(1380);
      folk(60, "mate2", { crates: 1 });
      for (let i = 0; i < 8; i++) t.crates(230 + i * 112);
      folk(1230, "mate5", { pose: "dance" });
      t.up(170, 54);
      t.flat(760);
      t.crates(130, 2, 3);
      folk(360, "mate4", { pose: "wave" });
      t.crates(540, 1, 2).crates(650, 1, 2);
      t.down(170, 54);

      // the wall at the end. One hit, and all of it goes boom
      t.flat(1250);
      folk(120, "meche", { crates: 3 });
      const first = t.boxes.length;
      t.crates(330, 2, 2).crates(418, 1, 3).crates(462, 2, 2);
      for (const box of t.boxes.slice(first)) box.wall = true;
      folk(720, "vero", { pose: "dance" });
      t.gadget("loudSpeaker", 800);
      t.goal(900);
    }
  });


  // ==========================================================
  //  6. THE CHAPTER
  // ==========================================================

  // Three people of your class lift with you. One of them rolls on wheels. They are chosen once.
  let row = null;
  function theRow() {
    const all = MyClass.list(), rolls = all.find(look => look.habit === "rolls");
    return row || (row = [rolls, ...all.filter(look => look !== rolls)].filter(Boolean).slice(0, 3));
  }

  // Who stands where on a page: x is a part of the width, then steps up from the floor, then how big.
  // An upright phone has a high picture. There they stand in two rows and closer to you, so the faces are in the middle of it.
  const ON_PAGE = {
    flat: { row: [[0.115, 5, 0.86], [0.29, 5, 0.86], [0.65, 5, 0.86]], vero: [0.79, -4, 1], you: [0.475, -6, 1.1], speaker: [0.925, -5, 0.72], xochi: 0.42,
            teachers: [[0.265, 0, 0.94], [0.42, 0, 0.94], [0.575, 0, 0.94], [0.73, 0, 0.94], [0.885, 0, 0.94]] },
    high: { row: [[0.385, 92, 1.35], [0.12, 122, 1.33], [0.73, 116, 1.33]], vero: [0.19, 2, 1.62], you: [0.55, -6, 1.74], speaker: [0.87, 0, 1.19], xochi: 0.71,
            teachers: [[0.17, 2, 1.5], [0.38, 104, 1.32], [0.5, -4, 1.56], [0.71, 108, 1.32], [0.83, 2, 1.5]] }
  };
  const placesOnPage = tall => tall > 300 ? ON_PAGE.high : ON_PAGE.flat;

  // The page: the whole room lifts with you, one after another. Everybody has a place of their own, so you see every face and every weight.
  // Vero has the speaker, and Xochi dances on it.
  function drawTheRoom(brush, wide, tall, t) {
    const at = placesOnPage(tall), floor = tall - 24, rests = isRest(t), hop = calmMotion || rests ? 0 : Math.abs(Math.sin(t / BEAT * Math.PI)) * 5, me = heroNow();
    const put = ([x, up, size]) => ({ x: wide * x, y: floor - up, size }), lifts = (who, { x, y, size }, late) => drawUp(brush, who, x, y, size, liftAt(t - late));
    theRow().forEach((who, i) => {
      const spot = put(at.row[i]);
      People.mat(brush, spot.x, spot.y + 2, spot.size * 0.7, ["#e4572e", "#f2b134", "#d9567a"][i]);
      lifts(who, spot, [2, 1, 1][i] * ONE_AFTER_ANOTHER);
    });
    const speaker = put(at.speaker), you = put(at.you), vero = put(at.vero);
    drawBoom(brush, you.x, you.y + 1, 42 * you.size, rests ? 0 : boomAt(t));
    drawSpeaker(brush, speaker.x, speaker.y, speaker.size, rests ? 0.15 : boomAt(t));
    if (me.id !== "mascot") drawPerson(brush, "xochi", "dance", speaker.x, speaker.y - 82 * speaker.size - hop, t, { size: at.xochi });
    if (me.id !== "vero") lifts("vero", vero, 0);
    People.mat(brush, you.x, you.y + 1, you.size * 0.86, matColor("you"));
    if (me.noArms) drawWholeLift(brush, me, you.x, you.y, you.size * 0.86, liftAt(t), "little", t); else lifts("you", you, 0);
  }

  // The last card: the new teachers, and the lift runs from the first one to the last one. Xochi flies on the left.
  function drawTheTeachers(brush, wide, tall, t) {
    const floor = tall - 20, places = placesOnPage(tall).teachers;
    [1, 3, 0, 2, 4].forEach(i => {                         // the second row first
      const [x, up, size] = places[i];
      People.mat(brush, wide * x, floor - up + 2, size * 0.74, mats[(i + 1) % mats.length]);
      drawUp(brush, TEACHERS[i], wide * x, floor - up, size, liftAt(t - i * NEXT_TEACHER));
    });
  }

  // The small picture on the string of lamps.
  function drawLamp(brush, wide, tall) {
    const size = Math.min(wide / 120, tall / 90);
    brush.save();
    brush.translate(wide / 2, tall / 2);
    brush.scale(size, size);
    fill(brush, -wide / size / 2, -tall / size / 2, wide / size, tall / size, "#8fb8c9");
    for (let i = 0; i < 12; i++) line(brush, Math.cos(i * TAU / 12) * 36, Math.sin(i * TAU / 12) * 30, Math.cos(i * TAU / 12) * 50, Math.sin(i * TAU / 12) * 41, 5, YELLOW);
    for (const side of [-1, 1]) {
      brush.save();
      brush.rotate(side * 0.55);
      drawWeight(brush, 0, side * 2, 2.3);
      brush.restore();
    }
    brush.restore();
  }

  const PAGES = [{ words: "After that quiet fall, we got LOUD. Sculpt is yoga with a beat, and little weights!", light: 0.4, xochi: false, draw: drawTheRoom }];

  addChapter({
    id: "loud", name: "Loud Again", year: "That winter", theme: "studio", style: "yoga", seed: 6000, you: true, green: "window",
    picture: drawLamp,
    steps: [
      ["pages", () => { Sound.music("studio"); Sound.setLight(null); return PAGES; }],       // null: the whole band plays
      ["room", "loudSculpt"],
      ["level", "loudRun"],
      ["card", { big: "By February 2026", after: "the first group of sculpt teachers trained at LSP was ready to teach.", draw: drawTheTeachers }],
      ["news", 7],
      ["news", 8]
    ],
    quick: [{ room: "loudSculpt", name: "Sculpt", picture: drawLamp }]
  });

  // In a week at the studio nothing is bought, so nobody puts up the bench with the weights. The class ends with the big cheer.
  // The new teachers and the crates are only in the old studio.
  const noBench = beats => beats.filter(beat => beat.hand !== "loudPick");
  ROOMS.loudSculpt.beats = room => room.how.week ? noBench(BEATS.slice(0, 4)) : BEATS;

  // The same when your class is a round (mats.js). A round has its own list of beats.
  const anyRound = ROOMS.loudSculpt.round;
  if (anyRound) ROOMS.loudSculpt.round = room => {
    const round = anyRound(room);
    return round && room.how.week ? { ...round, beats: now => noBench(round.beats(now)) } : round;
  };
})();
