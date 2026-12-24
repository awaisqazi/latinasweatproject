// ============================================================
//  THE BIG DAY: when a whole string of lights is full.
//
//  Thirty people came to the studio, and every one of them is
//  one light. A full string is a big day for everybody:
//    1. the lights fly down into the room
//    2. you pick one new thing that the studio still needs
//    3. a picture cut in three: where, what music, what food?
//    4. the doors open. Somebody still has a wish? You bring it
//    5. all of you together carry the new thing home. It stays
//
//  You can not guess what everybody wants, and you do not have
//  to. In the end everybody is happy, because you help.
//
//  In this file, from top to bottom:
//    tables to play with      the people
//    when it is a big day     the pages, and what your hand does
//    where everything is      the big things that stay
//  The parks, the music, the food and the small wishes are
//  painted in weekbigart.js.
//
//  Try this: write a new line into PARTIES, or another word
//  into THINGS, or change HELP_COMES.
// ============================================================

(() => {
  if (typeof Weeks === "undefined" || !Weeks.bigArt) return;      // no week, no big day

  const { kit } = Art, { TAU, hash, inked, toy, line, box: fill, circle, oval, roundBox, polygon, star, glow, darker, lighter } = kit;
  const { paintPicture, paintPlace, drawBig, paintSmall, GIFTS } = Weeks.bigArt;      // the big pictures and the small wishes are in weekbigart.js

  // ---------- tables to play with ----------

  // One line is one big day.
  //   show     how many pictures are on the three strips: where, music, food
  //   guests   what everybody hopes for. p0 is the first place, m1 is the second music, f0 is the first food
  //   helpers  so many people help without a word
  // After the last line it goes on with line number AGAIN_FROM. Then there is no new thing any more, and everybody hopes for something else.
  const PARTIES = [
    { show: [2, 1, 1], guests: "p0 p0 p0 p1 m0 f0", helpers: 1 },
    { show: [2, 2, 1], guests: "p0 p0 p1 m1 m1 m0 f0", helpers: 1 },
    { show: [2, 2, 2], guests: "p0 p1 p1 m0 m0 m1 f0 f1", helpers: 2 },
    { show: [2, 3, 2], guests: "p1 p1 p0 m2 m2 m0 f0 f0 f1", helpers: 2 },
    { show: [3, 3, 2], guests: "p0 p2 p2 m0 m1 m1 f0 f1 f1", helpers: 2 },
    { show: [3, 3, 3], guests: "p1 p1 p2 m0 m0 m1 f2 f2 f0 f2", helpers: 3 }
  ];
  const AGAIN_FROM = 3;

  // The three strips. Every picture has a sound.
  const STRIPS = [
    { letter: "p", pictures: ["loft", "park", "street"] },
    { letter: "m", pictures: ["band", "speaker", "bowls"] },
    { letter: "f", pictures: ["paletas", "mugs", "fruit"] }
  ];
  const SOUND_OF = { loft: "mat", park: "whoosh", street: "bell", band: "twang", speaker: "pop", bowls: "chime", paletas: "pop", mugs: "crate", fruit: "boing" };

  // The new things for the studio. You pick one on each big day, and then it stands in the room for ever.
  const THINGS = [
    { id: "mats", words: "New mats", wide: 124, tall: 88, paint: paintMats },
    { id: "snacks", words: "Snack table", wide: 132, tall: 88, paint: paintSnacks },
    { id: "stage", words: "Little stage", wide: 190, tall: 50, under: 9, paint: paintStage },      // under: its ramp goes so far below its lower edge
    { id: "garden", words: "Plants", wide: 150, tall: 64, paint: paintGarden },
    { id: "art", words: "Pictures", wide: 122, tall: 74, paint: paintArt },
    { id: "coats", words: "Coat hooks", wide: 104, tall: 92, paint: paintCoats }
  ];

  const FRIENDS = 3;                     // as many people happy at the door as can be? Then so many friends come along, and hang on the string, too
  const NOT_YET = 0.7;                   // so long no touch counts, because it was meant for the page before
  const LOW_WINDOW = 300;                // the see-through thumb is as big as a real one. But in a low window it is smaller, or it hides half of the picture. A smaller number makes it bigger
  const TWICE = 0.3;                     // a second tap right after the first one is the same tap
  const FALL = 2.6, FALL_STAYS = 1.8;    // the lights fly down. FALL_STAYS: so long you see it, also when somebody taps and taps
  const SHUT = 0.35, OPEN = 0.5;         // the big doors go shut, and open again
  const PEEK = 0.3;                      // the big doors are open so far that you see the strips. From now on a thumb can hold one
  const ONE_CARD = 2;                    // only one new thing is left? Then it goes on by itself after so many seconds, or sooner when you tap
  const HOP = 0.45;                      // the picture you tapped hops for so long, before the doors go shut
  const BUTTON_COMES = 7;                // you look and look? Then the button comes by itself
  const HELP_COMES = 5, NEXT_HELP = 1.7; // nobody brings the wish? Then a helper does it. And the next one a little sooner
  const YOU_TRY = 6, NEXT_THEN = 3;      // but you try to help? Then the helpers wait so long after each touch of yours, and take more time between two wishes
  const LAST_WAITS = 3;                  // only one wish is left, and you brought none yet? Then it waits so much longer for you
  const TOO_LONG = 8;                    // you try and try, and no wish came true for so long? Then one helper comes anyway
  const FLY = 0.6;                       // a wish flies through the air
  const JOY = 3.4;                       // everybody dances
  const CARRY = 2.6, PUT_DOWN = 0.5, HOME = 2.4;      // the new thing goes from hand to hand, comes down, and everybody looks at it
  const JOY_STAYS = 1.6, WORDS_STAY = 1.2;            // so long the dance and the words at the end stay, also when somebody taps and taps
  const PULLED = 10, FAR = 22, RESTS = 0.6;           // in real pixels: a thumb that went so far pulls the strip, and so far is really away. RESTS: a thumb that lay so long only holds the phone
  const HELPERS = ["mate1", "mate2", "mate3"];        // people of our game. The founders are not in here: at the studio they only teach

  const SAY = {
    fall: "The whole string! Time for a big day.", pick: "What does our room still need?",
    one: "One more thing for our room!",                   // only one thing is left. That is no question
    flip: ["Where is our party?", "What music do we play?", "What smells good?"],      // only one strip turns
    flips: ["Where?", "What music?", "What smells good?"],                             // more of them turn? Then every one of them asks
    help: "Some friends still have a wish. You can help!", helpOne: "Somebody still has a wish. You can help!",
    thanks: "You helped everybody. ¡Gracias!", some: "Everybody is happy. Thanks for helping!", joy: "What a day.", carry: "And now all together!", home: "We did that. All of us."
  };
  const PARTY_TIME = "Party time?";

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", TEAL = "#17706a", WOOD = "#c4843f", LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

  // ---------- small helpers ----------

  const loft = () => CHAPTERS.nextpage.loft;               // the room of The Next Page: its walls, its door, its mats
  const px = howMany => howMany / view.scale;              // from real pixels to steps of the picture
  const limit = part => Math.max(0, Math.min(1, part));
  const smooth = part => { const p = limit(part); return p * p * (3 - 2 * p); };
  const between = (a, b, part) => a + (b - a) * part;
  const lettersNow = () => Math.max(px(17), 24);           // the same letters as on the strip with the words

  // ---------- when it is a big day ----------
  // boxes.weeks.own remembers it: "b1" is your first big day, and "b:snacks" is the table with the snacks.

  const isDone = number => boxes.weeks.own.includes("b" + number);
  const ownThings = () => THINGS.filter(one => boxes.weeks.own.includes("b:" + one.id));
  const stillMissing = () => THINGS.filter(one => !boxes.weeks.own.includes("b:" + one.id));

  function nextNumber() {
    let number = 1;
    while (isDone(number)) number++;
    return number;
  }
  function partyOf(number) {
    if (number <= PARTIES.length) return PARTIES[number - 1];
    const party = PARTIES[AGAIN_FROM - 1 + (number - PARTIES.length - 1) % (PARTIES.length - AGAIN_FROM + 1)];
    return { ...party, guests: otherHopes(party, number) };
  }
  // A line that comes again: as many people as before hope for the same thing, but it is another thing now. So no two parties are the same.
  function otherHopes({ show, guests }, number) {
    const turn = show.map((many, i) => Math.floor(hash(number * 31 + i, 57) * many));
    return guests.split(" ").map(wish => {
      const strip = "pmf".indexOf(wish[0]);
      return wish[0] + (Number(wish[1]) + turn[strip]) % show[strip];
    }).join(" ");
  }

  // Is a string full, and nobody had a party for it yet? Not in practice. And after a big day comes a week first.
  // Somebody who filled three strings long ago gets three big days, but never two right after each other, also not after "Good night".
  let lastDayAt = -1;                                      // so many evenings were over when the last big day was. The page forgets it when you close it
  const eveningsNow = () => Weeks.evenings ?? boxes.weeks.done;      // evenings: weeks and all other jobs at the studio, when there are other jobs
  function bigDayWaits(how = {}) {
    return !how.practice && !how.job && !how.hadDay && eveningsNow() !== lastDayAt && nextNumber() <= Math.floor(boxes.weeks.lights / Weeks.FULL);
  }

  // THE WAY IN. Weeks.bigDay(after, how) opens it from another room. Weeks.bigDay() opens it from My room. Weeks.bigDay.waits(how): is it time?
  function openBigDay(after, how = {}) {
    if (after) Weeks.show.goOn("weekBigDay", after, how); else goToClass("weekBigDay");
  }
  Weeks.bigDay = Object.assign(openBigDay, { waits: bigDayWaits, calls: () => callsYou() });      // calls: the bulbs hang on the paper in My room, and the line under the room says it, too (homeHello in shop.js)

  // My room says it without a word: the three bulbs of the button "A big day!" hang on the paper with the week, and a light goes from one to the next.
  // A finger on them is a finger on the paper. After a hard chapter and in a visit of the Story nothing calls you, just like the paper (weeks.js).
  // out: so far the nails are beside the paper. up: so far above it. every: seconds until the light is back.
  // Hang them higher, and a finger on a bulb opens the frames or the lights beside the paper.
  const CALL = { out: 10, up: 6, sag: 7, wide: 11, tall: 14.5, colors: ["#ff9ec4", CREAM, "#7fe6d6"], every: 2.4 };
  const callsYou = () => hasCome("week") && homePlace() === "mural" && !afterHome && !isQuiet() && bigDayWaits();

  function hangCall(ctx, { x, y, wide }, t) {
    const left = x - CALL.out, right = x + wide + CALL.out, top = y - CALL.up, many = CALL.colors.length;
    const bulbs = CALL.colors.map((color, i) => {
      const part = (i + 0.5) / many, light = calmMotion ? 0.8 : smooth(0.5 + Math.cos((t / CALL.every - i / many) * TAU) * 0.8);      // light: 1 is as bright as it can be
      return { color, light, x: between(left, right, part), y: top + Math.sin(part * Math.PI) * CALL.sag };
    });
    for (const one of bulbs) glow(ctx, one.x, one.y + CALL.tall, 34 + one.light * 16, "255, 200, 70", 0.3 + one.light * 0.7);
    inked(ctx, () => { ctx.moveTo(left, top); for (const one of bulbs) ctx.lineTo(one.x, one.y); ctx.lineTo(right, top); }, "transparent", 3, INK);
    for (const end of [left, right]) inked(ctx, () => circle(ctx, end, top, 2.6), YELLOW, 2, INK);
    for (const { color, light, x: at, y: hook } of bulbs) {
      inked(ctx, () => oval(ctx, at, hook + CALL.tall, CALL.wide, CALL.tall), darker(color, (1 - light) * 0.35), 3, INK);
      glow(ctx, at, hook + CALL.tall, CALL.tall, "255, 255, 225", light);
    }
  }
  plugIn("wall", (ctx, now, place) => { const at = callsYou() && place("week"); if (at) hangCall(ctx, at, now.t); });

  // weeks.js puts this hand in front of the board when a big day waits. The doors are shut in both rooms, so you see no jump.
  addHand("weekToBigDay", {
    quietIsRight: true,
    start(room) {
      const { after, how } = room;
      room.after = () => openBigDay(after, how);
      room.done();
    },
    play() { return [["wait", 0.1]]; }
  });

  // Everybody you know who does not help today. The helpers are friends of yours, too, and nobody can be here twice.
  function friendsWithout(helpers) {
    const busy = helpers.map(who => lookOf(who).number);
    return MyClass.list(24).filter(one => !busy.includes(one.number));
  }

  // Who comes: friends you met, and then new faces. A few people help without a word.
  function whoComes(number, party) {
    const wishes = party.guests.split(" "), helpers = HELPERS.slice(0, Math.max(1, party.helpers)), friends = friendsWithout(helpers);
    const first = number * 4 % friends.length, all = [...friends.slice(first), ...friends.slice(0, first)];
    while (all.length < wishes.length) all.push(People.make(4100 + number * 31 + all.length * 7, "yoga", "shoes"));
    const luck = wishes.map((wish, i) => ({ wish, at: hash(i * 17 + number * 53, 23) })).sort((a, b) => a.at - b.at);      // mixed, so the same wishes do not stand in a row
    const guests = luck.map(({ wish }, i) => ({ who: all[i], wish, gladAt: null, gift: null }));
    return { guests, helpers };
  }

  // how.day: this day is saved already, and you pressed "Start again". Then it is the same party with the same new thing, and nothing is saved twice (keepDay).
  // choices: the things to pick from. The list stays as it is now, also when another tab brings one of them home.
  function startDay({ how }) {
    hearBox("weeks");
    const { number, thing } = how.day || { number: nextNumber(), thing: "" }, party = partyOf(number), people = whoComes(number, party);
    return {
      number, party, ...people, choices: stillMissing(), thing, pickedAt: null, saved: false,
      at: firstParty(number, party, people.guests), slide: [0, 0, 0], flipped: [-9, -9, -9], turned: 0, ring: 0, readyAt: null, holds: [], ready: 0, partyReady: 0,
      best: false, helped: 0, tried: false, touchedAt: 0, lastHelp: -9, lastGift: 0, thumb: null, touchAt: null,
      shutAt: null, openAt: -9, setAt: null, fromAt: 0, heads: { heads: new Map() }
    };
  }

  // The words over the strips. They ask only for the strips that turn.
  function questionOf({ my }) {
    const turns = [0, 1, 2].filter(i => canTurn(my, i));
    return turns.length > 1 ? turns.map(i => SAY.flips[i]).join(" ") : SAY.flip[turns[0] || 0];
  }

  const dayBeats = ({ my }) => [
    { hand: "bigFall", say: SAY.fall, seconds: FALL },
    ...(my.choices.length && !my.thing ? [{ hand: "bigPick", say: my.choices.length > 1 ? SAY.pick : SAY.one, most: Infinity, showAfter: 4 }] : []),
    { hand: "bigFlip", say: questionOf, most: Infinity, showAfter: 2.5 },
    { hand: "bigHelp", say: ({ my }) => waitingOnes(my).length > 1 ? SAY.help : SAY.helpOne, most: 90, showAfter: 1.2 },
    { hand: "bigJoy", seconds: JOY },
    ...(my.choices.length || my.thing ? [{ hand: "bigCarry", say: SAY.carry, seconds: CARRY }] : []),
    { hand: "weekLast", most: Infinity, start: lastPage }
  ];

  // The party is over, and all of it is saved: that you had it, the new thing, and the friends who came along.
  // You had it before and pressed "Start again"? Then only the friends can be new, if nobody came along the first time.
  function keepDay({ my, how }) {
    if (my.saved || how.practice) return;
    my.saved = true;
    hearBox("weeks");                                      // what did another open tab do?
    const { own } = boxes.weeks, { friends = 0 } = how.day || {}, isNew = !isDone(my.number);
    const more = my.best && !friends && (isNew || how.day) ? FRIENDS : 0;
    boxes.weeks.lights += more;                            // the others hang on the string already. It is full because of them
    for (const id of ["b" + my.number, my.thing && "b:" + my.thing]) if (id && !own.includes(id)) own.push(id);
    keepBox("weeks");
    how.day = { number: my.number, thing: my.thing, friends: friends + more };      // "Start again" is this day again
    lastDayAt = eveningsNow();
    const people = (isNew ? my.guests.length + my.helpers.length : 0) + more;
    if (people) runPlugs("week", { people });              // lights for the big bulbs in My room (lights.js)
  }

  // ---------- where everything is ----------
  // Asked again in every picture, because a phone can turn.

  // Two rows. Whoever is in front stands in the gaps of the row behind, so you see every face. The last one in front is you.
  function twoRows(left, wide, howMany, [far, near], [small, big]) {
    const front = Math.ceil(howMany / 2), back = howMany - front, gap = wide / (front + 0.5);
    return Array.from({ length: howMany }, (_, i) => i < back
      ? { x: left + gap * (i + 1), y: far, size: small }
      : { x: left + gap * (i - back + 0.5), y: near, size: big });
  }

  // Half of the circle with a wish in it. On a phone that stands there is room for a bigger one, but not when a lot of people came.
  const wishSize = (area, isCrowded) => Math.max(px(13), !area.upright ? 21 : isCrowded ? 22 : 25);
  const EDGE = 14;                                         // so many real pixels stay free at the edge of the glass

  // The page with the picture cut in three: the strips, the people on the sidewalk, and the button.
  function flipPage({ box: area, my }) {
    const up = area.upright, many = my.guests.length + 1, crowded = up && many > 8, button = partyButton(area);
    const wish = wishSize(area, crowded), size = (up ? 0.98 : 0.84) * (many < 9 ? 1.12 : crowded ? 0.94 : 1);
    const near = up ? button.y - button.tall / 2 - px(8) : area.bottom - 14;
    const wide = up ? area.wide - 12 : button.x - button.wide / 2 - area.left - 24;
    const gap = wide / (many / 2 + 0.5), behind = gap < 100 ? 100 : gap < 150 && many > 8 ? 88 : 60;      // sideways and little room? Then the row behind stands higher, so the wishes hang under their faces
    const far = near - (crowded ? 108 + wish * 2 : up ? 114 : behind);      // crowded? Then the wishes in front end right under the feet of the row behind
    const people = twoRows(area.left + 6, wide, many, [far, near], [size * 0.94, size]);
    const strips = placeStrips(area, button.letters, far - 122 * size - wish * 2 - 16);
    return { strips, people, button, wish, street: far - 26, arrow: Math.max(px(22), 24) };
  }

  function partyButton(area) {
    const letters = lettersNow(), wide = letters * 8.6, tall = Math.max(px(48), letters * 2);
    return {
      letters, wide, tall,
      x: area.upright ? area.middle : area.right - px(EDGE) - wide / 2,
      y: area.bottom - px(area.upright ? 16 : 14) - tall / 2
    };
  }

  // The strips: one under the other on a phone that stands, side by side when it lies. They begin under the words and end at low.
  function placeStrips(area, letters, low) {
    const up = area.upright, left = area.left + px(EDGE), wide = area.wide - px(EDGE) * 2, space = up ? 9 : 12;
    const twoLines = up || area.wide - px(208) - 60 < letters * 21;
    const wordsEnd = area.safe + px(up ? 62 : 10) + letters * 1.3 * (twoLines ? 2 : 1) + 27 + px(8);
    const top = up ? wordsEnd : Math.max(wordsEnd, area.safe + px(64)), step = (up ? low - top : wide + space) / 3;
    return STRIPS.map((_, i) => up
      ? { x: left, y: top + step * i, wide, tall: step - space }
      : { x: left + step * i, y: top, wide: step - space, tall: low - top });
  }

  // At the party: three rows on a phone that stands, two rows when it lies. The helpers and you are in the middle of the front row.
  function partyPage({ box: area, my }) {
    const { foot, deep } = loft().places(area), up = area.upright, many = my.guests.length + my.helpers.length + 1;
    const crowded = up && many > 11;                       // a lot of people? Then the rows are farther apart
    const big = many < 10 ? 1.14 : crowded ? 0.95 : 1;     // fewer people? Then they are a little bigger
    const back = up ? Math.floor(many * 0.3) : 0, wide = area.wide - 16, gap = wide / Math.max(back, 4);
    const behind = Array.from({ length: back }, (_, i) => ({ x: area.middle + (i - (back - 1) / 2) * gap, y: foot + deep * (crowded ? 0.11 : 0.15), size: big }));
    const down = !up ? [0.42, 0.93] : crowded ? [0.5, 0.89] : [0.53, 0.87], rows = down.map(part => foot + deep * part), sizes = up ? [1.08, 1.16] : [0.94, 1.02];
    const people = [...behind, ...twoRows(area.left + 8, wide, many - back, rows, sizes.map(size => size * big))];
    return { people: standsHere(my, "stage") ? stepUp(area, people) : people, wish: wishSize(area, crowded) };
  }

  // Is the party in the studio, and does this new thing stand there already?
  const standsHere = (my, id) => STRIPS[0].pictures[my.at[0]] === "loft" && my.thing !== id && ownThings().some(one => one.id === id);

  // Your little stage, for whoever needs to know where it is. half: so far from its middle you can stand on it.
  Weeks.myStage = area => {
    const { x, y, size } = thingSpot(area, "stage");
    return boxes.weeks.own.includes("b:stage") ? { x, y: y - 30 * size, left: x - 95 * size, wide: 190 * size, half: 64 * size } : null;
  };
  // The helpers of weekhands.js stand in a row, and some of them would stand right in your little stage. So they step up.
  // But would it be only one foot? Then it is a small step to the side, if there is room for what they hold.
  const FOOT = 14, HOLDS = 52;                             // so far from the middle of somebody their foot ends, and so far what they hold
  const onIt = (stage, x) => Math.max(stage.x - stage.half, Math.min(stage.x + stage.half, x));
  function upOrBeside(area, stage, at) {
    const far = Math.abs(at.x - stage.x), free = stage.wide / 2 + FOOT * at.size;      // free: so far from its middle nobody touches it
    if (far >= free) return at;
    const beside = stage.x + Math.sign(at.x - stage.x) * free, holds = HOLDS * at.size;
    const oneFoot = far > stage.wide / 2, hasRoom = beside - holds > area.left && beside + holds < area.right;
    return oneFoot && hasRoom ? { ...at, x: beside } : { ...at, x: onIt(stage, at.x), y: stage.y };
  }
  // all: everybody in the row, from left to right. Whoever is on the stage stands right in the middle between their neighbors.
  // So you see what everybody holds, and your finger finds everybody.
  Weeks.stepUp = (area, all) => {
    const stage = Weeks.myStage(area);
    if (!stage) return all;
    const spots = all.map(at => upOrBeside(area, stage, at));
    return spots.map((at, i) => {
      const before = spots[i - 1], after = spots[i + 1], isUp = Math.abs(at.x - stage.x) < stage.wide / 2;
      return isUp && before && after ? { ...at, x: onIt(stage, (before.x + after.x) / 2) } : at;
    });
  };

  // Whoever would stand right behind the little stage dances on it. So it never hides a foot.
  function stepUp(area, people) {
    const { x, y, size } = thingSpot(area, "stage"), half = 52 * size, floor = y - 30 * size;
    return people.map(one => one.y > floor - 60 && Math.abs(one.x - x) < 90 * size ? { ...one, x: Math.max(x - half, Math.min(x + half, one.x)), y: floor } : one);
  }

  // Everybody at the party, in the order of their places: the guests first, and the helpers and you in the middle of the front row.
  function everybody({ my }) {
    const { guests, helpers } = my, half = Math.ceil(helpers.length / 2), at = guests.length - 2 - Math.floor(helpers.length / 2);
    const team = [...helpers.slice(0, half), "you", ...helpers.slice(half)].map(who => ({ who })), all = [...guests];
    all.splice(Math.max(0, at), 0, ...team);
    return all;
  }

  // ---------- the people ----------

  const hopeOf = one => ({ strip: "pmf".indexOf(one.wish[0]), picture: Number(one.wish[1]) });
  const nameOfWish = one => { const { strip, picture } = hopeOf(one); return STRIPS[strip].pictures[picture]; };
  const comesTrue = (my, one) => { const { strip, picture } = hopeOf(one); return my.at[strip] === picture; };
  const gladNow = my => my.guests.filter(one => comesTrue(my, one)).length;

  // Every party there is, and how many people are happy at each of them. The first one in the list makes the fewest people happy.
  function allParties({ show }, guests) {
    const all = [];
    for (let p = 0; p < show[0]; p++) for (let m = 0; m < show[1]; m++) for (let f = 0; f < show[2]; f++) {
      const at = [p, m, f];
      all.push({ at, glad: gladNow({ guests, at }) });
    }
    return all.sort((a, b) => a.glad - b.glad);
  }
  // Your first big day begins with the party that makes the fewest people happy, so it gets better with every turn.
  // Later it begins with any party but the best one. So you have to look at the wishes.
  function firstParty(number, party, guests) {
    const all = allParties(party, guests), most = all[all.length - 1].glad, worse = all.filter(one => one.glad < most);
    const others = worse.length ? worse : all;             // every party makes as many people happy as the others? Then any of them is fine
    return [...others[number > 1 ? Math.floor(hash(number, 61) * others.length) : 0].at];
  }
  const mostGlad = ({ party, guests }) => allParties(party, guests).pop().glad;

  // The wish hangs over the head. Never on it, and never over the edge of the picture.
  function wishSpot(room, one, at, pose, r) {
    const { box: area, my } = room, ring = room.beat.hand === "bigHelp" ? 10 : 0;      // at the party there is a ring around it, too
    const face = Weeks.show.faceOf(my.heads, one.who, { pose, ...at }) || { x: at.x, y: at.y - 95 * at.size, tall: 24 };
    const over = Math.min(at.y - 118 * at.size, face.y - face.tall * 1.45);
    return { x: Math.max(area.left + r + 6, Math.min(area.right - r - 6, face.x)), y: over - r - ring, r };
  }

  function drawWish(brush, name, { x, y, r }, { glad = false, ring = 0 } = {}) {
    if (r < 2) return;
    if (ring) for (const [color, wide] of [[INK, 12], [YELLOW, 7]]) {
      brush.beginPath();
      circle(brush, x, y, r + 5 + ring);
      Object.assign(brush, { lineWidth: wide, strokeStyle: color });
      brush.stroke();
    }
    inked(brush, () => circle(brush, x, y, r), glad ? "#ffe27a" : "#fffdf4", 3.4, INK);
    paintSmall(brush, name, x, y, r / 21);
    if (glad) drawHeart(brush, x + r * 0.78, y - r * 0.72, r * 0.5);
  }

  function drawHeart(brush, x, y, size) {
    const dent = y - size * 0.35;
    inked(brush, () => {
      brush.moveTo(x, y + size * 0.9);
      brush.bezierCurveTo(x - size * 1.7, y - size * 0.1, x - size * 0.8, y - size * 1.3, x, dent);
      brush.bezierCurveTo(x + size * 0.8, y - size * 1.3, x + size * 1.7, y - size * 0.1, x, y + size * 0.9);
    }, "#e0457b", 2.6, INK);
  }

  // ---------- the button, the arrows and the big doors ----------

  // The same button as in every room (rooms.js), only a little bigger.
  function drawButton(brush, { x, y, wide, tall, letters }, words, color) {
    const plate = up => roundBox(brush, x - wide / 2, y - tall / 2 + up, wide, tall, px(12));
    inked(brush, () => plate(px(4)), INK, px(3), INK);
    inked(brush, () => plate(0), color, px(3), INK);
    Object.assign(brush, { textAlign: "center", textBaseline: "middle", fillStyle: INK, font: "bold " + letters + "px " + LETTERS });
    brush.fillText(words, x, y + letters * 0.05);
  }

  function drawArrow(brush, x, y, r, side) {
    inked(brush, () => circle(brush, x, y + px(3), r), INK, px(2.5), INK);
    inked(brush, () => circle(brush, x, y, r), CREAM, px(2.5), INK);
    brush.beginPath();
    polygon(brush, [x + side * r * 0.42, y, x - side * r * 0.24, y - r * 0.46, x - side * r * 0.24, y + r * 0.46]);
    brush.fillStyle = INK;
    brush.fill();
  }

  // Two big doors. part 0: you do not see them. 1: they are shut. With less motion the page only gets dark for a moment.
  function drawBigDoors(brush, area, part) {
    if (part <= 0) return;
    if (calmMotion) { brush.globalAlpha = part; fill(brush, area.left, area.top, area.wide, area.tall, TEAL); brush.globalAlpha = 1; return; }
    const half = area.wide / 2 + 6, inside = (half - 6) * part;
    for (const isLeft of [true, false]) {
      const x = isLeft ? area.left - half + inside : area.right - inside, knob = isLeft ? x + half - 34 : x + 34;
      fill(brush, x, area.top, half, area.tall, TEAL);
      for (const [a, b] of [[0.06, 0.45], [0.53, 0.94]]) {
        const board = () => roundBox(brush, x + half * 0.17, area.top + area.tall * a, half * 0.62, area.tall * (b - a), 10);
        inked(brush, board, lighter(TEAL, 0.12), 6, darker(TEAL, 0.45));
      }
      fill(brush, isLeft ? x + half - 5 : x, area.top, 5, area.tall, INK);
      inked(brush, () => circle(brush, knob, area.top + area.tall * 0.49, 13), YELLOW, 4.5, INK);
    }
  }

  const doorsNow = ({ my, time }) => my.shutAt !== null ? smooth((time - my.shutAt) / SHUT) : 1 - smooth((time - my.openAt) / OPEN);
  // The doors go shut, and behind them is the next page.
  function shutDoors(room) {
    if (room.my.shutAt !== null) return;
    room.my.shutAt = room.time;
    Sound.play("whoosh");
  }
  function openDoors(room) { Object.assign(room.my, { shutAt: null, openAt: room.time }); }

  // ---------- 1. the lights fly down ----------

  addHand("bigFall", {
    quietIsRight: true,
    start() { Sound.play("win"); },
    step(room) { if (room.beatTime > FALL + 0.6) room.done(); },
    tap(room) { if (room.beatTime > FALL_STAYS) room.done(); },
    key(room, beat, name) { if (name === "jump") this.tap(room); },
    play() { return [["wait", FALL_STAYS + 0.1], ["tap"]]; }
  });

  function drawFall(brush, room, t) {
    const { box: area, my, beatTime } = room, { spots, up, color } = Weeks.bulbs, { foot, deep } = loft().places(area), you = Weeks.show.besideDoor(area, 1);
    Weeks.show.wall(brush, room, t);
    drawPerson(brush, "you", "cheer", you.x, you.y, t, { size: you.size, flip: true });
    const from = spots(area), high = up(area, my.number - 1), { light, bulb } = color(my.number - 1), big = area.upright ? 1 : 0.8;
    const middle = { x: area.left + area.wide * (area.upright ? 0.36 : 0.38), y: foot + deep * 0.22 };
    from.forEach(({ x, y }, i) => {
      const part = calmMotion ? 1 : smooth((beatTime - 0.3 - i * 0.025) / 1), turn = i / from.length * TAU, round = 78 * big + i % 3 * 26;
      const to = { x: middle.x + Math.cos(turn) * round, y: middle.y + Math.sin(turn) * round * 0.62 };      // they come down in a ring
      const here = { x: between(x, to.x, part), y: between(y - high, to.y, part) - Math.sin(part * Math.PI) * 50 };
      if (!part) return;
      glow(brush, here.x, here.y, 30, light, calmMotion ? limit(beatTime / 0.6) : 0.9);
      inked(brush, () => circle(brush, here.x, here.y, 7.5), bulb, 2.6, INK);
    });
    getReady(brush, room);
  }

  // While you watch the lights, the next page is painted already, one piece after the other: the pictures of the strips, and the people.
  // So nothing has to be painted while your thumb turns a strip. Somebody is quick to draw from the third time on (stamps, in people.js).
  const AT_ONCE = 14;                                      // so many pieces in one second
  function getReady(brush, room) {
    const { my } = room, page = flipPage(room), strips = page.strips.map((at, i) => () => picturesOf(room, i, at));
    paintSome([...strips, ...my.guests.map((one, i) => () => drawAway(brush, one.who, page.people[i].size, true))], my, "ready", room.beatTime * AT_ONCE);
  }
  // The same for the party, while the big doors go shut.
  function getPartyReady(brush, room) {
    const { my } = room, { people } = partyPage(room), all = everybody(room);
    paintSome(all.map(({ who }, i) => () => drawAway(brush, who, people[i].size)), my, "partyReady", (room.time - my.shutAt) / SHUT * (all.length + 2));
  }
  function paintSome(pieces, my, name, howMany) { while (my[name] < Math.min(pieces.length, Math.floor(howMany))) pieces[my[name]++](); }
  function drawAway(brush, who, size, shoes = false) {     // far away on the left, where nobody sees it
    for (let i = 0; i < 2; i++) drawPerson(brush, who, "stand", -900, 0, 0, { size, shoes });
  }

  // ---------- 2. what does the room still need? ----------

  function pickPage({ box: area, my }) {
    const all = my.choices, up = area.upright, letters = lettersNow(), space = px(12), edge = px(16);
    const across = Math.min(up ? 2 : 3, all.length), down = Math.ceil(all.length / across), top = area.safe + px(up ? 74 : 20) + letters * 1.3 + 20;
    const wide = Math.min(330, (area.wide - edge * 2 - space * (across - 1)) / across);
    const tall = Math.min(up ? 270 : 220, (area.bottom - px(18) - top - space * (down - 1)) / down);
    const left = area.middle - (across * (wide + space) - space) / 2;
    return all.map((thing, i) => {
      const row = Math.floor(i / across), column = i % across;
      return { thing, letters, wide, tall, x: left + column * (wide + space) + wide / 2, y: all.length > 1 ? top + row * (tall + space) + tall / 2 : area.top + area.tall * 0.48 };
    });
  }

  addHand("bigPick", {
    quietIsRight: true,
    start(room) { room.glow = 0; Sound.play("paper"); },
    tap(room, beat, x, y) {
      const all = pickPage(room), one = all.length < 2 ? all[0] : all.find(one => Math.abs(x - one.x) < one.wide / 2 + px(5) && Math.abs(y - one.y) < one.tall / 2 + px(5));
      if (one) this.pick(room, one.thing.id);
    },
    key(room, beat, name) {
      const { choices } = room.my, many = choices.length;
      if (name === "jump") return this.pick(room, choices[room.glow].id);
      room.glow = (room.glow + (name === "right" ? 1 : many - 1)) % many;
      Sound.play("select");
    },
    // It gets yellow and hops, so you see what you took. Then the doors go shut.
    pick(room, id) {
      const { my } = room;
      if (room.beatTime < NOT_YET || my.pickedAt !== null) return;
      Object.assign(my, { thing: id, pickedAt: room.time });
      Sound.play("heart");
    },
    step(room) {
      const { my } = room;
      if (my.choices.length < 2 && room.beatTime > ONE_CARD) this.pick(room, my.choices[0].id);
      if (my.pickedAt !== null && room.time - my.pickedAt > HOP) shutDoors(room);
      if (my.shutAt !== null && room.time - my.shutAt > SHUT) room.done();
    },
    end({ my }) { my.thing = my.thing || my.choices[0].id; },
    hint() {},                                             // no thumb: every picture is the right one
    play(room) { const one = pickPage(room)[0]; return [["wait", 0.8], ["tap", one.x, one.y], ["wait", HOP + 0.5]]; }
  });

  function drawPick(brush, room, t) {
    const { box: area, my, beatTime } = room;
    Weeks.show.wall(brush, room, t);
    fill(brush, area.left, area.top, area.wide, area.tall, "rgba(43, 27, 51, 0.42)");
    pickPage(room).forEach((card, i) => {
      const chosen = my.pickedAt !== null && my.thing === card.thing.id, pop = calmMotion ? 1 : smooth((beatTime - i * 0.06) / 0.25);
      const hop = chosen && !calmMotion ? Math.sin(limit((room.time - my.pickedAt) / HOP) * Math.PI) : 0;
      if (!pop) return;
      brush.save();
      brush.translate(card.x, card.y - hop * px(14));
      brush.scale(pop * (1 + hop * 0.05), pop * (1 + hop * 0.05));
      drawCard(brush, card, chosen || my.pickedAt === null && room.byKeys && room.glow === i);
      brush.restore();
    });
  }

  // One card with its picture and its name, around the middle of the brush. isOn: it is yellow.
  function drawCard(brush, { thing, letters, wide, tall }, isOn) {
    const { under = 0 } = thing, high = tall - letters * 1.9, size = Math.min((wide - 30) / thing.wide, (high - 14) / (thing.tall + under), 1.7), plate = down => roundBox(brush, -wide / 2, -tall / 2 + down, wide, tall, px(12));
    inked(brush, () => plate(px(4)), INK, px(3), INK);
    inked(brush, () => plate(0), isOn ? YELLOW : CREAM, px(3), INK);
    brush.save();
    brush.translate(0, -tall / 2 + 8 + high / 2 + (thing.tall - under) * size / 2);
    brush.scale(size, size);
    thing.paint(brush);
    brush.restore();
    Object.assign(brush, { textAlign: "center", textBaseline: "middle", fillStyle: INK, font: "bold " + letters + "px " + LETTERS });
    brush.fillText(thing.words, 0, tall / 2 - letters * 1.02);
  }

  // ---------- 3. a picture cut in three ----------

  const canTurn = (my, i) => my.party.show[i] > 1;
  const ringStops = my => [0, 1, 2].filter(i => canTurn(my, i)).concat("button");

  // The next picture of a strip, or the one before. It slides in from the side, one picture at a time.
  function flip(room, i, step) {
    const { my } = room, many = my.party.show[i];
    if (my.shutAt !== null || room.time - my.flipped[i] < TWICE) return;
    if (!canTurn(my, i)) return nudge(room, i, step);
    my.at[i] = (my.at[i] + step + many) % many;
    my.flipped[i] = room.time;
    my.slide[i] = calmMotion ? 0 : my.slide[i] + step * flipPage(room).strips[i].wide;
    my.turned++;
    if (my.readyAt === null) my.readyAt = room.time + 0.4;
    Sound.play("paper");
    room.later(0.14, () => Sound.play(SOUND_OF[STRIPS[i].pictures[my.at[i]]]));
  }

  // Only one picture on this strip? Then you hear what it is, and it gives a little and comes back.
  function nudge({ my, time }, i, step) {
    my.flipped[i] = time;
    if (!calmMotion && !my.slide[i]) my.slide[i] = step * -px(10);
    Sound.play(SOUND_OF[STRIPS[i].pictures[my.at[i]]]);
  }

  const stripAt = (page, x, y) => page.strips.findIndex(one => x > one.x - 4 && x < one.x + one.wide + 4 && y > one.y - 4 && y < one.y + one.tall + 4);

  // Is x on the arrow at the left end (-1), on the one at the right end (1), or on none of them (0)?
  function arrowAt({ strips, arrow }, i, x) {
    const { x: left, wide } = strips[i], end = arrow * 2.6;
    return x < left + end ? -1 : x > left + wide - end ? 1 : 0;
  }

  addHand("bigFlip", {
    quietIsRight: true, fingerIsRight: true,
    start(room) {
      const { my } = room;
      openDoors(room);
      my.ring = ringStops(my)[0];
      if (my.ring === "button") my.readyAt = room.time + NOT_YET;      // nothing to turn? Then the button is there right away
      Sound.play("paper");
    },
    // Every finger holds its own strip. So a hand that only holds the phone is in nobody's way.
    // most: how far it was pulled at most. rests: this finger does nothing any more.
    down(room, beat, x, y) {
      const { my, finger } = room, i = stripAt(flipPage(room), x, y);
      for (const one of my.holds) one.rests = one.rests || one.i === i || one.most < px(PULLED) && room.time - one.finger.since > RESTS;
      if (i >= 0 && room.beatTime > PEEK) my.holds.push({ i, finger, from: my.slide[i], most: 0, rests: false });
    },
    slide(room) {
      const { my } = room, { strips } = flipPage(room);
      for (const one of my.holds) {
        const far = one.finger.x - one.finger.startX, { wide } = strips[one.i];
        one.most = Math.max(one.most, Math.abs(far));
        if (one.rests) continue;
        my.slide[one.i] = canTurn(my, one.i) ? Math.max(-wide, Math.min(wide, one.from + far)) : far * 0.12;      // only one picture on this strip? Then it gives a little, and comes back
      }
    },
    // You let go. Which finger was it? The one that is not on the glass any more.
    lifted(room) {
      const { my } = room, one = my.holds.find(({ finger }) => !room.fingers.includes(finger));
      my.holds = my.holds.filter(({ finger }) => room.fingers.includes(finger));
      return one;
    },
    // Did the thumb go to one side? Then the strip turns to that side. Far out and back again? Then you changed your mind, and nothing turns.
    // It says false when it was only a tap.
    turn(room, { i, finger, most, rests }, enough) {
      const far = finger.x - finger.startX, isPull = Math.abs(far) > px(enough);
      if (isPull && !rests) flip(room, i, far < 0 ? 1 : -1);
      return rests || isPull || most > px(FAR);
    },
    up(room) {
      const one = this.lifted(room);
      if (one) this.turn(room, one, FAR);
    },
    // A tap: the arrow on the left goes back, and everything else on the strip goes on.
    // A thumb that came down on an arrow may slip a little. It is still the arrow.
    tap(room, beat, x, y) {
      const { my } = room, page = flipPage(room), { button } = page, one = this.lifted(room), i = one ? one.i : stripAt(page, x, y);
      if (room.beatTime < NOT_YET || x === undefined) return;
      const side = i >= 0 ? arrowAt(page, i, one ? one.finger.startX : x) : 0;
      if (one && (one.rests || !side || one.most > px(FAR)) && this.turn(room, one, PULLED)) return;
      if (i >= 0) return flip(room, i, side || 1);
      const onButton = Math.abs(x - button.x) < button.wide / 2 + px(8) && Math.abs(y - button.y) < button.tall / 2 + px(8);
      if (onButton && my.readyAt !== null && room.time > my.readyAt) this.go(room);
    },
    // Keys: left and right turn the strip in the ring. Jump goes on to the next strip and then to the button, and spin goes back.
    key(room, beat, name) {
      const { my } = room, stops = ringStops(my), now = Math.max(0, stops.indexOf(my.ring));
      if (room.beatTime < NOT_YET) return;
      if (name === "left" || name === "right") return my.ring === "button" ? Sound.play("select") : flip(room, my.ring, name === "right" ? 1 : -1);
      if (name === "jump" && my.ring === "button") return this.go(room);
      my.ring = stops[Math.max(0, now + (name === "jump" ? 1 : -1))];
      if (my.ring === "button" && my.readyAt === null) my.readyAt = room.time;
      Sound.play("select");
    },
    go(room) {
      if (room.my.shutAt !== null) return;
      Sound.play("pop");
      shutDoors(room);
    },
    step(room, beat, dt) {
      const { my } = room;
      this.lifted(room);                                   // a pause, or the phone turned
      my.slide = my.slide.map((far, i) => my.holds.some(one => one.i === i && !one.rests) ? far : Math.abs(far) < 1 ? 0 : far * Math.exp(-dt * 13));
      if (my.readyAt === null && room.beatTime > BUTTON_COMES) my.readyAt = room.time;
      if (my.shutAt !== null && room.time - my.shutAt > SHUT) room.done();
    },
    end({ my }) { my.best = gladNow(my) === mostGlad(my); },
    hint(brush, room) {
      const { my, box: area } = room, { strips, button } = flipPage(room), now = room.time % 2.8;
      const i = room.byKeys && my.ring !== "button" ? my.ring : ringStops(my)[0], { x, y, wide, tall } = strips[i] || strips[0];
      brush.globalAlpha = 0.85;
      if (room.byKeys && my.ring === "button") return drawKeys(brush, ["jump"], now % 1 < 0.5 ? ["jump"] : [], button.x, button.y - button.tall);
      if (room.byKeys) return drawKeys(brush, ["left", "right"], now < 1.2 && now % 1 < 0.5 ? ["right"] : [], x + wide / 2, y + tall / 2);
      if (my.turned || my.holds.length || i === "button") return;
      brush.globalAlpha *= Math.min(smooth(now / 0.25), smooth((1.7 - now) / 0.25));      // it swipes once and goes away again. So you see all of the picture, too
      const path = at => ({ x: between(34, -34, smooth((at - 0.5) / 0.7)), y: 0, down: at > 0.3 && at < 1.5 });
      drawThumb(brush, path, now, x + wide / 2, y + tall * 0.26, Math.min(Math.max(1.5, px(1.6)), tall / 88, area.tall / LOW_WINDOW));
    },
    play(room) {
      const page = flipPage(room), [i] = ringStops(room.my), one = page.strips[i] || page.strips[0], y = one.y + one.tall / 2;
      return room.my.readyAt !== null && room.time > room.my.readyAt ? [["tap", page.button.x, page.button.y], ["wait", 0.6]] : [["wait", 0.8], ["tap", one.x + one.wide / 2, y], ["wait", 0.5]];
    }
  });

  // The wall of the studio from outside, and the sidewalk in front of it. This is painted once.
  function paintOutside(pen, { left, right, top, bottom, wide }, street) {
    const brick = "#8f4f58";
    fill(pen, left, top, wide, street - top, darker(brick, 0.22));
    for (let row = 0; row * 17 < street - top; row++) for (let k = -1; k * 40 < wide; k++) {
      const luck = hash(row * 71 + k, 41);
      fill(pen, left + k * 40 + row % 2 * 20, top + row * 17, 37.6, 14.8, luck > 0.8 ? lighter(brick, 0.09) : luck < 0.2 ? darker(brick, 0.09) : brick);
    }
    fill(pen, left, street, wide, bottom - street, "#d9cdbf");
    fill(pen, left, street - 12, wide, 12, "#5d3345");
    for (let x = left + 60; x < right; x += 150) line(pen, x, street, x - (x - (left + right) / 2) * -0.12, bottom, 3, "rgba(110, 88, 92, 0.28)");
    for (let i = 0; i < 3; i++) fill(pen, left, street + (bottom - street) * [0.05, 0.42, 0.8][i], wide, 3, "rgba(110, 88, 92, 0.24)");
  }

  function drawFlip(brush, room, t) {
    const { box: area, my } = room, page = flipPage(room), all = [...my.guests, { who: "you" }], string = page.strips[0].y - px(26);
    room.painted(brush, "outside", (pen, box) => paintOutside(pen, box, page.street));
    drawLampString(brush, area.left - 10, string, area.right + 10, string, 1, t);
    const inRing = i => room.byKeys && my.ring === i;
    for (const i of [0, 1, 2].sort((a, b) => inRing(a) - inRing(b))) drawOneStrip(brush, room, page.strips[i], i, page.arrow);      // the one in the ring comes last, so nothing lies on the ring
    const list = all.map((one, i) => ({ one, at: page.people[i] })).sort((a, b) => a.at.y - b.at.y);
    for (const { one, at } of list) {
      const glad = one.wish && comesTrue(my, one), hop = glad && !calmMotion && !onWheels(one.who) ? Math.abs(Math.sin(t * 5 + at.x)) * 5 : 0;
      drawPerson(brush, one.who, glad ? "clap" : "stand", at.x, at.y - hop, t + at.x, { size: at.size, shoes: true });
      if (one.wish) drawWish(brush, nameOfWish(one), wishSpot(room, one, at, "stand", page.wish), { glad });
    }
    drawPartyButton(brush, room, page, t);
    if (my.shutAt !== null) getPartyReady(brush, room);
  }

  // All the pictures of one strip. Every one of them is painted only once.
  function picturesOf(room, i, { wide, tall }) {
    return STRIPS[i].pictures.slice(0, room.my.party.show[i]).map(name => room.strip("day " + name, wide, tall, pen => paintPicture(pen, name, wide, tall, i === 1)));
  }

  function drawOneStrip(brush, room, at, i, arrow) {
    const { my } = room, many = my.party.show[i], around = more => roundBox(brush, at.x - more, at.y - more, at.wide + more * 2, at.tall + more * 2, more + 2);
    const all = picturesOf(room, i, at);
    if (room.byKeys && my.ring === i) {
      brush.beginPath();
      around(12);
      Object.assign(brush, { lineWidth: 8, strokeStyle: YELLOW });
      brush.stroke();
    }
    inked(brush, () => around(7), WOOD, 4, INK);
    brush.save();
    brush.beginPath();
    brush.rect(at.x, at.y, at.wide, at.tall);
    brush.clip();
    for (const side of many > 1 ? [-1, 0, 1] : [0]) {      // the picture in the middle, and the one before and after it
      const x = my.slide[i] + side * at.wide;
      if (Math.abs(x) < at.wide) brush.drawImage(all[(my.at[i] + side + many * 2) % many], at.x + x, at.y, at.wide, at.tall);
      if (many < 2 && x) fill(brush, x > 0 ? at.x : at.x + at.wide + x, at.y, Math.abs(x), at.tall, INK);
    }
    brush.restore();
    brush.beginPath();
    brush.rect(at.x, at.y, at.wide, at.tall);
    Object.assign(brush, { lineWidth: 4, strokeStyle: INK });
    brush.stroke();
    if (many < 2) return;
    drawArrow(brush, at.x + arrow + 7, at.y + at.tall / 2, arrow, -1);
    drawArrow(brush, at.x + at.wide - arrow - 7, at.y + at.tall / 2, arrow, 1);
  }

  // It slides in from below, and then it breathes once a second.
  function drawPartyButton(brush, room, { button }, t) {
    const { my, box: area } = room, part = my.readyAt === null ? 0 : smooth((room.time - my.readyAt) / 0.35);
    const big = calmMotion ? 1 : 1 + Math.max(0, Math.sin((t - my.readyAt) * TAU)) * 0.03, down = calmMotion ? 0 : (1 - part) * (area.bottom - button.y + button.tall);
    if (!part) return;
    brush.save();
    brush.translate(button.x, button.y + down);
    brush.scale(big, big);
    drawButton(brush, { ...button, x: 0, y: 0 }, PARTY_TIME, room.byKeys && my.ring !== "button" ? CREAM : YELLOW);
    brush.restore();
  }

  // ---------- 4. the party, and the wishes that are still open ----------

  const isOpen = (my, one) => one.wish && !comesTrue(my, one) && one.gladAt === null;
  const waitingOnes = my => my.guests.filter(one => isOpen(my, one) && !one.gift);

  // Where somebody stands now, and what they do.
  function placeAt(room, page, all, i) { return { ...page.people[i], one: all[i] }; }
  function poseAt(room, one) {
    const { my, time } = room, hand = room.beat.hand;
    if (one.wish && isOpen(my, one)) return "stand";
    if (one.gladAt && time - one.gladAt < 0.9) return "cheer";
    if (one.wish) return "dance";
    if (my.throws && my.throws.who === one.who && time - my.throws.at < 0.4) return "cheer";      // you, or a helper, with a wish in the hand
    return hand === "bigJoy" ? "dance" : "clap";
  }

  // The wish flies in a high bow over all the heads, and comes down where it hangs already.
  function bring(room, one, from) {
    const { my } = room;
    if (waitingOnes(my).indexOf(one) < my.ring) my.ring--;      // the list of open wishes gets shorter, and the ring of the keys stays where it is
    one.gift = { at: room.time, from };
    my.lastGift = room.time;
    if (from !== "you") my.lastHelp = room.time;
    my.throws = { who: from, at: room.time };
    if (from === "you") my.helped++;
    Sound.play("whoosh");
    room.later(calmMotion ? 0.05 : FLY, () => { one.gladAt = room.time; Sound.play("heart"); Sound.play(SOUND_OF[nameOfWish(one)]); });
  }

  addHand("bigHelp", {
    quietIsRight: true,
    start(room) { openDoors(room); room.my.touchedAt = room.my.lastGift = room.time + 0.6; room.my.ring = 0; Sound.play("cheer"); },
    // Every touch counts, also one beside the wish: you try, so the helpers wait. touchAt: that is where your thumb was.
    trying({ my, time }, x, y) { Object.assign(my, { tried: true, touchedAt: time, touchAt: x === undefined ? null : { x, y } }); },
    down(room, beat, x, y) { this.trying(room, x, y); },
    up(room, beat, x, y) { this.trying(room, x, y); },
    tap(room, beat, x, y) {
      this.trying(room, x, y);
      const { my } = room, page = partyPage(room), all = everybody(room);
      if (room.beatTime < NOT_YET || x === undefined) return;
      const open = all.map((one, i) => ({ one, at: page.people[i] })).filter(({ one }) => isOpen(my, one) && !one.gift);
      const [near] = open.map(({ one, at }) => {           // the wish itself counts, and so does the person under it
        const wish = wishSpot(room, one, at, "stand", page.wish), toWish = Math.hypot(x - wish.x, y - wish.y) - tapSize(wish);
        const toBody = Math.hypot((x - at.x) * 1.3, y - at.y + 52 * at.size) - Math.max(px(24), 54 * at.size);
        return { one, away: Math.min(toWish, toBody) };
      }).sort((a, b) => a.away - b.away);
      if (near && near.away < px(6)) bring(room, near.one, "you");
    },
    key(room, beat, name) {
      const { my } = room, all = waitingOnes(my);
      this.trying(room);
      if (room.beatTime < NOT_YET || !all.length) return;
      if (name === "jump") { bring(room, all[my.ring % all.length], "you"); return; }
      my.ring = (my.ring + (name === "right" ? 1 : all.length - 1)) % all.length;
      Sound.play("select");
    },
    step(room) {
      const { my, time } = room, open = waitingOnes(my), [first, next] = my.tried ? [YOU_TRY, NEXT_THEN] : [HELP_COMES, NEXT_HELP];
      const more = open.length === 1 && !my.helped ? LAST_WAITS : 0, nobodyHelps = time - my.touchedAt > first + more && time - my.lastHelp > next + more;
      if (open.length && (nobodyHelps || time - my.lastGift > TOO_LONG + more)) this.help(room, open);
      const glad = my.guests.map(one => comesTrue(my, one) ? 0 : one.gladAt === null ? Infinity : one.gladAt);
      if (room.beatTime > 1.6 && room.time - Math.max(...glad) > 0.9) room.done();
    },
    // A helper begins far away from your thumb, or from the see-through one. So nobody takes a wish away right under your finger.
    help(room, open) {
      const { my } = room, { people } = partyPage(room), all = everybody(room), placeOf = one => people[all.indexOf(one)];
      const from = my.touchAt || placeOf(thumbSpot(room).one), away = one => Math.hypot(placeOf(one).x - from.x, placeOf(one).y - from.y);
      const one = open.reduce((far, other) => away(other) > away(far) ? other : far);
      bring(room, one, my.helpers[my.guests.indexOf(one) % my.helpers.length]);
    },
    // Whatever ended this page: nobody goes on without their wish.
    end({ my, time }) {
      for (const one of my.guests) if (isOpen(my, one)) Object.assign(one, { gladAt: time, gift: one.gift || { at: -9, from: "" } });
      my.helpedAll = my.guests.every(one => !one.gift || one.gift.from === "you");
    },
    // The thumb comes, taps the edge of the wish, and goes away again. So half of the time you see all of the wish.
    hint(brush, room) {
      const spot = thumbSpot(room), now = room.time % 1.8, here = Math.min(smooth((now - 0.35) / 0.2), smooth((1.35 - now) / 0.2));
      if (!spot) return;
      brush.globalAlpha = 0.85;
      if (room.byKeys) return drawKeys(brush, ["jump"], now % 1 < 0.5 ? ["jump"] : [], spot.key.x, spot.key.y);
      brush.globalAlpha *= here;
      if (spot.turn !== null && here) Weeks.thumb(brush, at => ({ x: spot.x, y: spot.y, down: SHOW_TAP.thumb(at).down }), now, spot.turn, spot.size);
    },
    play(room) {
      const [one] = waitingOnes(room.my), page = partyPage(room), i = everybody(room).indexOf(one);
      if (!one) return [["wait", 0.4]];
      const wish = wishSpot(room, one, page.people[i], "stand", page.wish);
      return [["wait", 0.4], ["tap", wish.x, wish.y]];
    }
  });

  // A touch so far away from the middle of a wish still means this wish. The yellow ring counts, too.
  const tapSize = ({ r }) => Math.max(px(24), r + 10);

  // Where the see-through thumb may lie: it points at an open wish, and all of it lies on nobody's face. Its green ring, too.
  // Best is a spot where it covers no other open wish, too. No spot at all? Then the ring alone has to do.
  const TURNS = [-2, 1.4, -1.4, 1, -1, 2.4, -2.4, 0.5, -0.5];
  function thumbSpot(room) {
    const { my, box: area } = room, page = partyPage(room), all = everybody(room), open = waitingOnes(my);
    if (!open.length) return null;
    const key = [open.map(one => my.guests.indexOf(one)), area.wide, area.tall, room.byKeys, my.ring].join(" ");      // nothing changed? Then it stays where it is
    if (my.thumb && my.thumb.key === key) return my.thumb.spot;
    const next = open[my.ring % open.length], usual = Math.min(Math.max(1.4, px(1.6)), area.tall / LOW_WINDOW), faces = all.map((one, i) => roundFace(my, one, page.people[i])).filter(Boolean);
    const wishes = new Map(open.map(one => [one, wishSpot(room, one, page.people[all.indexOf(one)], "stand", page.wish)]));
    const inside = ({ end }) => end.x > area.left && end.x < area.right && end.y > area.safe + px(120), onRing = (face, { x, y, size }) => Math.hypot(face.x - x, face.y - y) < face.r + 23 * size, onFace = spot => faces.some(face => onRing(face, spot) || Weeks.liesOn(face, spot, spot.turn, spot.size));
    const allSpots = size => (room.byKeys ? [next] : open).flatMap(one => TURNS.map(turn => ({ ...thumbAt(wishes.get(one), turn, size), one })));
    const spots = [usual, usual * 0.8, usual * 0.62].flatMap(allSpots).filter(spot => inside(spot) && !onFace(spot));
    const free = spots.find(({ x, y, turn, size, one }) => !open.some(other => other !== one && Weeks.liesOn(wishes.get(other), { x, y }, turn, size))) || spots[0];
    const one = free ? free.one : next, at = page.people[all.indexOf(one)];
    my.thumb = { key, spot: { ...(free || { turn: null }), one, key: { x: at.x, y: at.y - 14 } } };
    return my.thumb.spot;
  }
  // The tip touches the ring around the wish, so you see what the wish is. A touch there counts. end is the other end of the thumb.
  function thumbAt(wish, turn, size) {
    const { x, y, r } = wish, [dx, dy] = [-Math.sin(turn * TAU / 4), Math.cos(turn * TAU / 4)];
    const tip = Math.min(r + 4 + 9 * size, tapSize(wish) + px(4)), long = tip + 62 * size;
    return { x: x + dx * tip, y: y + dy * tip, end: { x: x + dx * long, y: y + dy * long }, turn, size };
  }
  function roundFace(my, one, at) {
    const face = Weeks.show.faceOf(my.heads, one.who, { pose: "stand", ...at });
    return face && { x: face.x, y: face.y, r: Math.max(face.wide, face.tall) * 0.95 };
  }

  // The place of the party fills the whole window. The music and the food stand at the wall.
  function drawPlace(brush, room, t) {
    const { box: area, my } = room, [place, music, food] = STRIPS.map(({ pictures }, i) => pictures[my.at[i]]);
    if (place !== "loft") {
      room.painted(brush, "place " + place, pen => paintPlace(pen, area, place));
      return drawMusicAndFood(brush, partySpots(area), music, food, t);
    }
    my.openShow = my.openShow || openShow(my);
    Weeks.show.wall(brush, { ...room, my: { ...my, show: my.openShow } }, t);
    const isYours = area.upright && standsHere(my, "snacks") && !tableStays(my);      // on a phone that stands your snack table is in the door now, with the mugs or the fruit on it
    drawMusicAndFood(brush, loftSpots(area, standsHere(my, "snacks") && tableStays(my)), music, food, t, isYours);
  }
  // The cart with the paletas comes in at the door? Then your snack table stays at the wall.
  const tableStays = my => STRIPS[2].pictures[my.at[2]] === "paletas";
  function drawMusicAndFood(brush, spots, music, food, t, isYours = false) {
    drawBig(brush, music, spots.music.x, spots.music.y, spots.music.size, t);
    drawBig(brush, food, spots.food.x, spots.food.y, spots.food.size, t, isYours);
  }

  // In the park and on the street there is a lot of room.
  function partySpots(area) {
    const { foot, deep } = loft().places(area), up = area.upright, y = foot + deep * (up ? 0.03 : 0.07), size = up ? 1.15 : 1;
    return { music: { x: area.left + area.wide * (up ? 0.24 : 0.27), y, size }, food: { x: area.left + area.wide * (up ? 0.6 : 0.55), y, size } };
  }

  // In the studio they stand where nothing of yours is. All of them are about 210 steps wide at size 1.
  //   a phone that stands: the food comes in at the open door, and the music plays beside it. Your snack table goes to the door, with the mugs or the fruit on it
  //                        hasTable: the cart is in the door, and your snack table stays at the wall. Then the music is smaller
  //   a phone that lies: the music under the second window. The food between your snack table and the door, or in the door
  function loftSpots(area, hasTable) {
    const { foot, deep, door } = loft().places(area), { spots } = windowsOf(area), inDoor = { x: door.x, y: foot + deep * (area.upright ? 0.03 : 0.08), size: area.upright ? 1 : 0.95 };
    if (area.upright && hasTable) return { music: { x: spots[0] + 206, y: foot + deep * 0.05, size: 0.68 }, food: inDoor };
    if (area.upright) return { music: { x: Math.max(spots[0] + 138, door.x - 218), y: foot + deep * 0.05, size: 1 }, food: inDoor };
    const from = thingSpot(area, "snacks").x + 54, wall = door.x - door.wide / 2 - 62, middle = (from + wall) / 2, y = foot + deep * 0.09;
    const food = wall - from > 200 ? { x: middle, y, size: 0.95 } : inDoor;
    if (spots.length > 2) return { music: { x: spots[1] - 12, y, size: 0.9 }, food };
    return { music: { x: middle, y: foot + deep * 0.12, size: Math.max(0.75, Math.min(0.9, (wall - from) / 230)) }, food: inDoor };
  }

  function drawParty(brush, room, t) {
    const { my } = room, page = partyPage(room), all = everybody(room), byKeys = room.beat.hand === "bigHelp" && room.byKeys && waitingOnes(my).length;
    const next = byKeys ? thumbSpot(room).one : null;      // with keys only one wish has the ring
    drawPlace(brush, room, t);
    const list = all.map((one, i) => ({ one, at: page.people[i] })).sort((a, b) => a.at.y - b.at.y);
    for (const { one, at } of list) {
      if (one.wish && one.gladAt !== null) paintSmall(brush, nameOfWish(one), at.x + 34 * at.size, at.y - 10 * at.size, 0.95 * at.size, GIFTS);      // what you brought stands beside their feet
      drawPerson(brush, one.who, poseAt(room, one), at.x, at.y, t + at.x * 0.01, { size: at.size });
      if (!one.wish || !isOpen(my, one)) continue;
      const breath = calmMotion ? 0 : Math.sin(t * 5 + at.x) * 2, hasRing = !one.gift && (!next || next === one);
      drawWish(brush, nameOfWish(one), wishSpot(room, one, at, "stand", page.wish), { ring: hasRing ? 3 + breath : 0 });
    }
    drawGifts(brush, room, page, all);
    if (room.beat.hand === "bigJoy") drawLightsUp(brush, room, page, all);
  }

  function drawGifts(brush, room, page, all) {
    const { my, time } = room, high = Math.min(...page.people.map(at => at.y - 150 * at.size));
    for (const one of my.guests) {
      const part = one.gift ? (time - one.gift.at) / FLY : 1, p = smooth(part);
      if (part >= 1 || calmMotion) continue;
      const giver = page.people[all.findIndex(other => other.who === one.gift.from)];
      const from = { x: giver.x + 24 * giver.size, y: giver.y - 128 * giver.size };      // out of a hand that is up, so it does not fly past the own face
      const to = wishSpot(room, one, page.people[all.indexOf(one)], "stand", page.wish), top = Math.min(high, from.y, to.y) - 30, bow = top * 2 - (from.y + to.y) / 2;
      const x = between(from.x, to.x, p), y = (1 - p) * (1 - p) * from.y + 2 * p * (1 - p) * bow + p * p * to.y;
      glow(brush, x, y, 40, "255, 226, 130", 0.8);
      paintSmall(brush, nameOfWish(one), x, y, 1.25, GIFTS);
    }
  }

  // ---------- 5. everybody dances, and every one of them is a light ----------

  addHand("bigJoy", {
    quietIsRight: true,
    start(room) {
      const { my } = room;
      keepDay(room);
      room.say(!my.helped ? SAY.joy : my.helpedAll ? SAY.thanks : SAY.some);
      Sound.play("cheer");
      for (let i = 0; i < 5; i++) room.later(0.2 + i * 0.22, () => Sound.note("bell", i, 0.4));
    },
    tap(room) { if (room.beatTime > JOY_STAYS) shutDoors(room); },
    key(room, beat, name) { if (name === "jump") this.tap(room); },
    step(room) {
      const { my } = room;
      if (room.beatTime > JOY) shutDoors(room);
      if (my.shutAt !== null && room.time - my.shutAt > SHUT) room.done();
    },
    play() { return [["wait", JOY_STAYS + 0.1], ["tap"], ["wait", 0.5]]; }
  });

  // One light goes up from everybody. With less motion it only shines over the head for a moment.
  function drawLightsUp(brush, room, page, all) {
    const { beatTime, box: area } = room;
    page.people.slice(0, all.length).forEach((at, i) => {
      const part = calmMotion ? limit(beatTime / 1.6) : (beatTime - 0.15 - i * 0.09) / 1.7, from = at.y - 150 * at.size;
      if (part <= 0 || part >= 1) return;
      const strong = calmMotion ? Math.sin(part * Math.PI) : 1 - smooth((part - 0.7) / 0.3);
      const x = at.x + (calmMotion ? 0 : Math.sin(part * 5 + i) * 12), y = calmMotion ? from - 8 * at.size : between(from, area.top - 60, smooth(part));
      glow(brush, x, y, 38, "255, 214, 110", strong);
      brush.save();
      brush.globalAlpha = strong;
      inked(brush, () => circle(brush, x, y, 7.5), "#fff3b8", 2.6, INK);
      brush.restore();
    });
  }

  // ---------- 6. all of you carry the new thing home ----------

  addHand("bigCarry", {
    quietIsRight: true,
    start(room) {
      const { my } = room;
      openDoors(room);
      my.show = my.openShow || (my.openShow = openShow(my));
      Sound.play("step");
    },
    step(room) {
      const { my } = room;
      if (my.setAt === null && room.beatTime > CARRY) this.putDown(room);
      if (my.setAt !== null && room.time - my.setAt > PUT_DOWN + HOME) room.done();
    },
    putDown(room) {
      room.my.setAt = room.time;
      room.later(calmMotion ? 0 : PUT_DOWN, () => { Sound.play("crate"); Sound.play("cheer"); });
      room.say(SAY.home);
    },
    // A tap brings it to its place at once. The next tap goes on, but only when it stands there and you had time to read.
    tap(room) {
      const { my } = room;
      if (my.setAt === null && room.beatTime > NOT_YET) return this.putDown(room);
      if (my.setAt !== null && room.time - my.setAt > PUT_DOWN + WORDS_STAY) room.done();
    },
    key(room, beat, name) { if (name === "jump") this.tap(room); },
    play({ my }) { return [["wait", my.setAt === null ? 0.9 : PUT_DOWN + WORDS_STAY + 0.1], ["tap"]]; }
  });

  // Two rows on the floor, and nobody stands in front of a thing at the wall.
  function homePeople(area, many) {
    const { foot, deep } = loft().places(area), rows = area.upright ? [0.42, 0.74] : [0.52, 0.95];
    return twoRows(area.left + 10, area.wide - 20, many, rows.map(down => foot + deep * down), area.upright ? [1, 1.08] : [0.88, 0.96]);
  }

  // Over the heads, from the door to its place. part goes from 0 to 1.
  function carriedAt(room, thing, part) {
    const { box: area } = room, { door, foot, deep } = loft().places(area), to = thingSpot(area, thing.id);
    const heads = foot + deep * (area.upright ? 0.42 : 0.52) - (area.upright ? 134 : 122);
    const last = area.left + Math.max(thing.wide / 2 + 12, Math.min(to.x - area.left, area.wide * 0.45));
    return { x: between(door.x, last, part), y: heads + (calmMotion ? 0 : Math.sin(part * 26) * 5), turn: calmMotion ? 0 : Math.sin(part * 19) * 0.05, size: to.size, to };
  }

  // Where it is right now: on the way, coming down, or in its place. down goes from 0 to 1.
  function thingNow(room, thing) {
    const { my } = room, part = calmMotion ? 1 : limit((room.beatTime - 0.4) / (CARRY - 0.6));
    if (my.setAt === null) return { ...carriedAt(room, thing, part), down: 0 };
    my.fromAt = my.fromAt || part;
    const from = carriedAt(room, thing, my.fromAt), down = calmMotion ? 1 : smooth((room.time - my.setAt) / PUT_DOWN);
    return { x: between(from.x, from.to.x, down), y: between(from.y, from.to.y, down) - Math.sin(down * Math.PI) * 26, turn: from.turn * (1 - down), size: from.size, down };
  }

  function drawCarry(brush, room, t) {
    const { box: area, my } = room, thing = THINGS.find(one => one.id === my.thing), all = everybody(room), places = homePeople(area, all.length);
    Weeks.show.wall(brush, room, t);
    if (!thing) return;
    const at = thingNow(room, thing);
    if (at.down === 1) glow(brush, at.x, at.y - thing.tall * at.size / 2, thing.wide * at.size * 0.95, "255, 226, 130", 0.7);
    brush.save();
    brush.translate(at.x, at.y);
    brush.rotate(at.turn);
    brush.scale(at.size, at.size);
    thing.paint(brush);
    brush.restore();
    const poseOf = (spot, i) => {                          // whoever stands under it reaches up
      if (my.setAt !== null) return i % 3 === 1 ? "clap" : "cheer";
      return Math.abs(spot.x - at.x) < thing.wide * 0.5 * at.size + 40 ? "reachUp" : i % 2 ? "wave" : "clap";
    };
    const list = all.map((one, i) => ({ one, at: places[i], i })).sort((a, b) => a.at.y - b.at.y);
    for (const { one, at: spot, i } of list) drawPerson(brush, one.who, poseOf(spot, i), spot.x, spot.y, t + i * 0.3, { size: spot.size });
  }

  // ---------- the last page ----------
  // The hand weekLast is in weekdoors.js. It wants to know who steps out of the door once more: the friends who came along.

  // Three people who were not at the party yet.
  function whoComesAlong({ guests, helpers, number }) {
    const all = friendsWithout(helpers).filter(one => !guests.some(({ who }) => who.number === one.number)).slice(0, FRIENDS);
    while (all.length < FRIENDS) all.push(People.make(5200 + number * 13 + all.length * 7, "yoga", "shoes"));
    return all.map(who => ({ who, glad: true, friend: true }));
  }

  // This is how weekdoors.js wants to know what goes on: the doors are open, and nobody comes in or goes home.
  const openShow = my => ({
    scenes: [{ slot: "0m", kind: "d", teacher: "you", yours: true, people: my.best ? whoComesAlong(my) : [] }],
    now: 0, since: -99, before: null, openAt: -99, fullAt: -99, hurryAt: -99, restAt: null, leaveAt: null, isBack: true,
    lights: [], strung: Number(boxes.weeks.lights) || 0, said: [], surprise: { id: "", since: null, solved: null }, heads: new Map(), words: {}
  });

  function lastPage(room) {
    const { my } = room;
    Object.assign(my, { show: { ...openShow(my), lastPage: true }, allGlad: my.best, openAt: room.time, shutAt: null });
    room.say("");                                          // nobody waits for old words when you press a button here
    room.how = { ...room.how, hadDay: true, day: undefined };      // one more week? Then it is a week first, even if the next string is full already
  }

  // ---------- the room ----------

  const PAGES = { bigFall: drawFall, bigPick: drawPick, bigFlip: drawFlip, bigHelp: drawParty, bigJoy: drawParty, bigCarry: drawCarry };
  addRoom("weekBigDay", {
    chapter: "muralpark", name: "A big day", music: "muralpark", start: startDay, beats: dayBeats, noBag: true,      // no round here, so no mat bag on the page "Paused"
    draw(brush, room, t) {
      const page = PAGES[room.beat.hand];
      if (page) page(brush, room, t); else Weeks.show.draw(brush, room, t);
      if (room.beat.hand !== "weekLast" || room.beatTime < OPEN) drawBigDoors(brush, room.box, doorsNow(room));
    }
  });


  // ==========================================================
  //  THE BIG THINGS THAT STAY
  //  You worked for them together, so they stand in the week room for ever. All of them are at the wall, behind everybody.
  // ==========================================================

  // The windows, exactly like paintLoft in lamp-nextpage.js puts them.
  function windowsOf(area) {
    const { roof, foot, light } = loft().places(area), every = area.upright ? 300 : 215, wide = area.upright ? 170 : 124, spots = [];
    for (let x = area.left + every * 0.44; x + wide / 2 < light.x - 26; x += every) spots.push(x);
    return { spots, every, wide, sill: roof + (foot - roof) * 0.75, low: foot, roof };
  }

  // Where a thing stands or hangs. x is its middle, y its lower edge.
  function thingSpot(area, id) {
    const { spots: [first, second = first, third = second], every, sill, low, roof } = windowsOf(area), { foot, deep } = loft().places(area), up = area.upright;
    const down = part => roof + (low - roof) * part;       // 0 is the top of the wall, 1 is the floor
    const beside = first + every / 2;                      // between two windows. When the phone stands: between the window and the door, across the wooden post
    if (id === "stage") return { x: area.left + area.wide * (up ? 0.69 : 0.84), y: foot + deep * (up ? 0.9 : 0.8) + 34, size: up ? 1.05 : 0.95 };      // under whoever teaches
    if (id === "garden") return { x: up ? first : third, y: sill + 5, size: up ? 0.98 : 0.74 };      // sideways not in the first window: there the helpers put their boxes and their pot
    if (id === "mats") return { x: up ? first - 62 : first, y: low + 15, size: up ? 0.9 : 0.72, half: 58 };
    if (id === "snacks") return { x: up ? first + 68 : third, y: low + 9, size: up ? 0.95 : 0.74, half: 62 };
    if (id === "coats") return { x: up ? beside : second + every / 2, y: up ? low - 116 : down(0.68), size: up ? 0.84 : 0.68 };
    return { x: beside, y: up ? low - 200 : down(0.58), size: 0.6 };      // upright right above the coats, and under the paper flags of the helpers
  }

  // Many hands make the room ready (weekhands.js)? Then their boxes and their pot come to the wall, and the mats and the table need the same wall.
  // The rule: what the helpers make comes first. A big thing stays where it is, or it stands right behind the last thing there, but never in front of Margarita.
  // Is there no room for it? Then it stays until something really comes to its place, and somebody takes it next door. On the next page to choose it is back.
  const NEXT_DOOR = 70;                                    // so many steps it goes to the left, and it gets paler and paler
  function floorSpots(room) {
    const { box: area } = room, spots = {}, list = Weeks.show.besideDoor(area, -1, true).x - 40;      // here Margarita stands with her list
    const places = Weeks.readyPlaces ? Weeks.readyPlaces(room) : [];      // an empty list: nobody makes the room ready, so everything is where it always is
    let end = Math.max(-Infinity, ...places.map(one => one.right));
    for (const { id } of ownThings().reverse()) {          // the table comes before the mats: it is in the middle of the wall
      const usual = thingSpot(area, id), half = usual.half * usual.size;
      if (!half) continue;
      const x = places.length ? Math.max(usual.x, end + 10 + half) : usual.x, fits = !places.length || x + half <= list;
      if (fits) end = x + half;
      spots[id] = fits ? { ...usual, x } : onItsWay(usual, half, places);
    }
    return spots;
  }
  // gone: 0 as long as nothing comes to its place, and 1 when something stands there.
  function onItsWay(usual, half, places) {
    const inItsPlace = places.filter(({ left, right }) => right > usual.x - half - 10 && left < usual.x + half + 10);
    const gone = smooth(Math.max(0, ...inItsPlace.map(one => one.here)));
    return { ...usual, x: usual.x - NEXT_DOOR * gone, seen: 1 - gone };
  }

  // weekdoors.js calls this right after it painted the wall. A thing that is still on its way is not there yet.
  Weeks.bigThings = (brush, room) => {
    const { my, box: area } = room, coming = my.thing && room.beat.hand !== "weekLast" ? my.thing : "";      // on the last page it stands there, whatever happened before
    const isParty = room.beat.hand === "bigHelp" || room.beat.hand === "bigJoy";
    const makesRoom = area.upright && isParty && !tableStays(my) ? "snacks" : "";      // then the music plays there, and the table is in the door (drawPlace)
    const isBusy = !area.upright && room.beat.hand === "weekBoard" ? "stage" : "";      // the board and a phone that lies: there the teachers wait with their signs, and later the button is there
    const onFloor = floorSpots(room);
    for (const { id } of ownThings()) {
      const spot = onFloor[id] || thingSpot(area, id);
      if (spot.seen !== 0 && id !== coming && id !== makesRoom && id !== isBusy) drawBigThing(brush, room, id, spot);
    }
  };

  // seen: 1 is as always, and 0 is gone.
  function drawBigThing(brush, room, id, { x, y, size, seen = 1 }) {
    const { wide, tall, paint } = THINGS.find(one => one.id === id), w = (wide + 16) * size, h = (tall + 24) * size;
    brush.save();
    brush.globalAlpha *= seen;
    brush.drawImage(room.strip("big " + id, w, h, pen => { pen.translate(w / 2, h - 12 * size); pen.scale(size, size); paint(pen); }), x - w / 2, y - h + 12 * size, w, h);
    brush.restore();
  }

  // The helpers cook, and there is a table for the pot from the beginning. Would it stand where your snack table is? Then the pot goes on yours. The fruit and the cups make room for it.
  Weeks.potOnYourTable = (brush, room) => {
    const { box: area } = room, pots = Weeks.readyPlaces(room).filter(one => one.wasThere), { snacks } = floorSpots(room);
    if (!pots.length || !snacks || snacks.seen !== 0) return false;
    const size = area.upright ? 0.86 : 0.8;                // as big as the table of the helpers
    brush.save();
    brush.translate((pots[0].left + pots[pots.length - 1].right) / 2, loft().places(area).foot + 9);
    brush.scale(size, size);
    paintSnacks(brush, true);
    brush.restore();
    return true;
  };

  // In the evening weekhands.js paints the windows again, with the sun in them. Then it asks for the plants, so they stand in front of the evening.
  Weeks.plants = (brush, room) => { if (boxes.weeks.own.includes("b:garden")) drawBigThing(brush, room, "garden", thingSpot(room.box, "garden")); };

  // All of these are painted from the middle of the lower edge.
  function paintMats(pen) {
    [["#e4572e", -40, 20], ["#17b890", 0, 20], ["#f2b134", 40, 20], ["#7a5bb0", -20, 45], ["#4c86c6", 20, 45], ["#d9567a", 0, 70]].forEach(([color, x, up]) => {
      inked(pen, () => circle(pen, x, -up, 18), color, 3.6, INK);
      pen.beginPath();
      for (let turn = 0; turn < 12; turn += 0.4) pen.lineTo(x + Math.cos(turn) * (15 - turn * 1.15), -up + Math.sin(turn) * (15 - turn * 1.15));
      Object.assign(pen, { lineWidth: 2.6, strokeStyle: darker(color, 0.4) });
      pen.stroke();
    });
  }

  // withPot: the middle is free for a pot.
  function paintSnacks(pen, withPot) {
    for (const x of [-50, 50]) line(pen, x, -40, x, 0, 8, INK);
    const cloth = [-62, -46, 62, -46, 58, -12, 40, -17, 20, -11, 0, -17, -20, -11, -40, -17, -58, -12];
    toy(pen, () => polygon(pen, cloth), "#ff8f6b", 3.6, INK, () => {
      for (let x = -60; x < 60; x += 24) fill(pen, x, -46, 12, 40, "#ffd9a8");
    });
    inked(pen, () => roundBox(pen, -66, -51, 132, 9, 4), CREAM, 3.4, INK);
    if (!withPot) {
      paintSmall(pen, "fruit", -34, -68, 1);
      paintSmall(pen, "mugs", 4, -63, 0.8);
    }
    inked(pen, () => roundBox(pen, 26, -86, 24, 35, 7), "#9fe0ea", 3.4, INK);      // a jug of agua fresca
    fill(pen, 28.5, -70, 19, 16, "#e0457b");
    line(pen, 50, -78, 58, -66, 4, INK);
    line(pen, 58, -66, 50, -58, 4, INK);
  }

  function paintStage(pen) {
    toy(pen, () => polygon(pen, [-76, -46, 76, -46, 92, -18, -92, -18]), "#d9a05b", 4, INK, () => { for (let i = -5; i <= 5; i++) line(pen, i * 15, -46, i * 18.4, -18, 2.4, "#a8713a"); });
    toy(pen, () => pen.rect(-92, -18, 184, 18), "#7a3f8c", 4, INK, () => { for (let i = 0; i < 9; i++) {
      pen.beginPath();
      circle(pen, -80 + i * 20, -9, 4.4);
      pen.fillStyle = i % 2 ? "#ff9ec4" : YELLOW;
      pen.fill();
    } });
    inked(pen, () => polygon(pen, [-72, -19, -30, -19, -24, 7, -80, 7]), "#e8b878", 4, INK);      // a ramp, so the stage is for everybody
    for (const y of [-11, -3]) line(pen, -70, y, -33, y, 2.4, "#a8713a");
  }

  function paintGarden(pen) {
    [[-50, "#e4572e", 0], [0, "#17a59b", 1], [50, "#f2b134", 2]].forEach(([x, color, kind]) => {
      for (let i = 0; i < 7; i++) {
        const turn = -Math.PI / 2 + (i - 3) * (kind === 1 ? 0.24 : 0.42), far = kind === 1 ? 44 - Math.abs(i - 3) * 4 : 30;
        line(pen, x, -20, x + Math.cos(turn) * far, -20 + Math.sin(turn) * far, 8.5, INK);
        line(pen, x, -20, x + Math.cos(turn) * far, -20 + Math.sin(turn) * far, 5, i % 2 ? "#3f9a5c" : "#57b56a");
        if (kind !== 1 && i % 2) inked(pen, () => circle(pen, x + Math.cos(turn) * far, -20 + Math.sin(turn) * far, 5.5), kind ? "#ff9ec4" : YELLOW, 2.4, INK);
      }
      inked(pen, () => polygon(pen, [x - 17, -24, x + 17, -24, x + 12, 0, x - 12, 0]), color, 3.4, INK);
      inked(pen, () => roundBox(pen, x - 20, -28, 40, 8, 3), lighter(color, 0.2), 3, INK);
    });
  }

  function paintArt(pen) {
    [[-40, -66, "#8fd3f0"], [0, -60, "#ffc9a3"], [40, -66, "#cdb4ee"]].forEach(([x, top, sky], i) => {
      line(pen, x, top - 8, x - 9, top, 2.6, INK);
      line(pen, x, top - 8, x + 9, top, 2.6, INK);
      inked(pen, () => pen.rect(x - 17, top, 34, 44), WOOD, 3.2, INK);
      toy(pen, () => pen.rect(x - 12, top + 5, 24, 34), sky, 2.4, INK, () => {
        if (i === 0) { fill(pen, x - 12, top + 26, 24, 14, "#6bbf6a"); pen.beginPath(); circle(pen, x + 4, top + 15, 6); pen.fillStyle = YELLOW; pen.fill(); }
        if (i === 1) for (let k = 0; k < 6; k++) { pen.beginPath(); circle(pen, x + Math.cos(k * TAU / 6) * 6, top + 21 + Math.sin(k * TAU / 6) * 6, 4.4); pen.fillStyle = "#e0457b"; pen.fill(); }
        if (i === 1) { pen.beginPath(); circle(pen, x, top + 21, 4); pen.fillStyle = YELLOW; pen.fill(); }
        if (i === 2) { pen.beginPath(); star(pen, x, top + 21, 5, 10, 4.6); pen.fillStyle = YELLOW; pen.fill(); }
      });
    });
  }

  function paintCoats(pen) {
    inked(pen, () => roundBox(pen, -50, -88, 100, 13, 4), WOOD, 3.4, INK);
    [[-34, "#e4572e"], [-1, "#4c86c6"], [33, "#f2b134"]].forEach(([x, color], i) => {
      const long = [58, 66, 52][i], low = -78 + long, arm = -78 + long * 0.55, sleeve = -78 + long * 0.62;
      inked(pen, () => polygon(pen, [x - 7, -78, x + 7, -78, x + 17, -64, x + 14, sleeve, x + 11, arm, x + 12, low, x - 12, low, x - 11, arm, x - 14, sleeve, x - 17, -64]), color, 3.4, INK);
      line(pen, x, -72, x, -80 + long, 2.4, darker(color, 0.35));
      inked(pen, () => circle(pen, x, -82, 3.4), YELLOW, 2, INK);
    });
  }
})();
