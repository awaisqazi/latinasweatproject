// ============================================================
//  MANY HANDS: the room is a mess, and at sundown people come.
//
//  Helpers stand in front. Each of them does already what they
//  like best: one juggles a box, one sweeps the air, one stirs a
//  pot. Tap a helper, then tap a thing. Or drag the helper there.
//  Whoever likes it is quick. Everybody else can do it, too, only
//  slower and funnier. When the sun is down, everybody grabs
//  what is left. So the room is always ready.
//
//  After that weekdoors.js opens the doors, like in every week.
//  weeks.js has the page where you choose: the board, or this.
//
//  In this file, from top to bottom:
//    1. tables to play with       5. fingers and keys
//    2. small helpers             6. the things you paint
//    3. where everything is       7. the people
//    4. what goes on              8. the whole picture, the room
//
//  Try this: give one more job to a round in HELPING, or let
//  LONG.tries be 12 and see what a slow box looks like.
// ============================================================

(() => {
  if (typeof Weeks === "undefined") return;                // no week, no helpers

  const { kit } = Art, { hash, mix, inked, line, box: fill, circle, oval, roundBox, polygon, star, glow, darker, lighter } = kit;

  // ==========================================================
  //  1. TABLES TO PLAY WITH
  // ==========================================================

  // The rounds, one after the other. After the last one they start again from the third.
  //   sun       so many seconds of daylight. It begins to sink when you touch something for the first time
  //   asks      the words are a question about this. Somebody does it? Then the strip asks who likes to do what is left (ASK)
  //   about     the words are about this job. Is it done? Then they go away. With "new" they are about somebody new, and they go away when the new one begins with something
  //   helpers   what we need somebody for. Everybody likes one thing for good (LIKES), so we ask somebody who likes just that. "new" was never here before: the first thing they try is what they like that evening
  //   jobs      [what, how many hands, waits for job number]. The first job is number 0
  // The numbers for the sun come from a test with a slow child (4 seconds for every look, and never the best helper): about half of the time the room is ready before the sun is down.
  const HELPING = [
    { id: "h1",  sun: 16, say: "Who likes to carry?", asks: "carry",               helpers: ["carry", "greet", "tidy"],                              jobs: [["carry", 1], ["tidy", 1], ["greet", 1]] },
    { id: "h2",  sun: 19, say: "Who likes to cook?", asks: "cook",                 helpers: ["carry", "decorate", "cook"],                           jobs: [["carry", 1], ["carry", 1], ["decorate", 1], ["cook", 1]] },
    { id: "h3",  sun: 29, say: "The long roll takes two!", about: 0,               helpers: ["carry", "carry", "decorate", "greet"],                 jobs: [["carry", 2], ["decorate", 1, 0], ["decorate", 1], ["carry", 1], ["greet", 1]] },
    { id: "h4",  sun: 25, say: "Somebody new wants to help!", about: "new",        helpers: ["carry", "cook", "music", "new"],                       jobs: [["carry", 1], ["cook", 1, 0], ["tidy", 1], ["music", 1], ["carry", 1]] },
    { id: "h5",  sun: 37, say: "At sundown the doors open!",                       helpers: ["carry", "decorate", "cook", "greet", "new"],           jobs: [["carry", 2], ["cook", 1, 0], ["decorate", 2], ["tidy", 1], ["carry", 1], ["greet", 1]] },
    { id: "h6",  sun: 36, say: "So many flags!",                                   helpers: ["decorate", "decorate", "tidy", "new", "carry"],        jobs: [["carry", 1], ["decorate", 1, 0], ["decorate", 2, 0], ["tidy", 1], ["decorate", 1], ["tidy", 1], ["carry", 1]] },
    { id: "h7",  sun: 40, say: "Look at all these boxes!",                         helpers: ["carry", "carry", "music", "tidy", "new"],              jobs: [["carry", 2], ["carry", 1], ["carry", 1], ["music", 1, 0], ["tidy", 1, 1], ["carry", 2], ["tidy", 1]] },
    { id: "h9",  sun: 52, say: "A big evening! Who does what?",   helpers: ["carry", "tidy", "decorate", "music", "cook", "new"],
      jobs: [["carry", 2], ["carry", 2], ["tidy", 1], ["decorate", 2, 2], ["music", 1], ["cook", 1, 0], ["carry", 1], ["decorate", 1], ["tidy", 1, 1]] },
    { id: "h10", sun: 53, say: "Everything is everywhere!",       helpers: ["carry", "tidy", "decorate", "music", "cook", "greet"],
      jobs: [["carry", 2], ["carry", 2], ["carry", 1], ["tidy", 1], ["decorate", 2, 6], ["decorate", 1], ["music", 1], ["cook", 1, 1], ["greet", 1, 3]] }
  ];
  // The game remembers a round by its id. Did you forget it, or is it the same as in another line? Then the round gets one of its own here.
  HELPING.forEach((round, i) => {
    if (round.id && HELPING.findIndex(one => one.id === round.id) === i) return;
    console.warn("weekhands.js, round " + (round.id || "without an id") + ": every round needs an id of its own, so this one is called mine" + i);
    round.id = "mine" + i;
  });
  const AGAIN_FROM = 2;                  // the third round. The count starts at 0
  const ASK = { carry: "Who likes to carry?", tidy: "Who likes to tidy up?", decorate: "Who likes to hang flags?", cook: "Who likes to cook?", music: "Who likes music?", greet: "Who likes to wave?" };
  const AGAIN = ["Who likes what?", "The room is a mess again!", "Hi again, everybody!", "One more evening. Who helps?"];      // the words over a round you know already

  // What there is to like. The number of a person says which one it is, today and always. So you can remember your friends.
  const LIKES = ["carry", "tidy", "decorate", "cook", "music", "greet"];
  const likingOf = who => LIKES[Math.floor(hash(who.number, 32) * LIKES.length)];

  const LONG = { loves: 3, tries: 6, learns: 4.5 };      // seconds for one job: they like it, somebody else does it, the new one tries it
  const GO = 0.7, BACK = 0.7;            // seconds to run to a thing, and home again
  const TEACHER = "mate2";               // teaches the first class of the evening. So this friend of yours is nobody's helper and nobody's guest, because nobody can be here twice
  const GUESTS = 6, FRIENDS = 3;         // so many people come at sundown. Ready before that? Then everybody who did what they like brings a friend, three at most
  const SCRAMBLE = 2.8;                  // the sun is down: everybody grabs what is left
  const READY = 2.6, RUN_OFF = 0.7;      // you look at the room, and then they run to get their mats
  const LOOK = 0.7, THROW = 0.72;        // a tap goes on. LOOK: but so long you see the room. THROW: at this part of the last push everything flies to its place
  const SEEN = 1, FAST = 5, LANDS = 0.78;      // all the work is given away? Then a tap goes on, too. SEEN: after so many seconds. FAST: so many times faster, until everything lands at its place (LANDS)
  const HI = 0.4, HI_HIGH = 15;          // tap somebody who works: they hop. So long, and so high
  const KNOCK = 0.7;                     // you picked somebody, and the door is still to do? Then it opens so far, again and again. 1 is all of the crack
  const SKY_LONG = 2.6;                  // the doors open, and in so many seconds it is evening behind the windows
  const DOUBLE = 0.3;                    // the second half of a double tap comes this fast. On a new page it does nothing
  const SUN_STEPS = 6;                   // with less motion the sun goes down in so many steps

  // The words when something has to wait for something else.
  const FIRST = { table: "Table first!", roll: "The long roll first!", carry: "That box first!", tidy: "Tidy up first!", decorate: "Those flags first!", cook: "The soup first!", music: "The speaker first!", greet: "The door first!" };
  const SAY = { two: "It takes two!", push: "Last push, everybody!", ready: "Many hands. Look at this room.", me: "Me?", did: ["I did\nthat?", "I did\nthat!"] };      // \n: here the second line begins

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", CARDBOARD = "#cf9a5f", WOOD = "#b5763f", GRAY = "#b7aca6", LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const PAPERS = ["#e0457b", "#ffd23f", "#17a59b", "#f2803d", "#7a5bb0"];      // the paper flags, the socks and the mats


  // ==========================================================
  //  2. SMALL HELPERS
  // ==========================================================

  const loft = () => CHAPTERS.nextpage.loft;               // the room of The Next Page: its walls and its windows
  const px = howMany => howMany / view.scale;              // from real pixels to steps of the picture
  const limit = part => Math.max(0, Math.min(1, part));
  const smooth = part => { const p = limit(part); return p * p * (3 - 2 * p); };
  const between = (a, b, part) => a + (b - a) * part;
  const swing = (t, much) => calmMotion ? 0 : Math.sin(t) * much;
  const quickly = part => calmMotion ? Number(part > 0) : smooth(part);      // with less motion nobody runs: they are there

  // Which round comes? The first one you have not done. All done? Then again from the third one, with other people.
  function roundNow() {
    const { own } = boxes.weeks, done = (boxes.weeks.jobs || {}).hands || 0, fresh = HELPING.find(one => !own.includes(one.id));
    return tidyRound(fresh || HELPING[AGAIN_FROM + Math.max(0, done - HELPING.length) % (HELPING.length - AGAIN_FROM)]);
  }

  // A round of your own with a small mistake in it works anyway, and the console says what is wrong. Every round comes through here before anybody uses it.
  // No helpers? Then somebody new comes. No jobs? Then there is one heap to tidy up.
  // A word that we do not know is a heap to tidy up. Only boxes and flags have a place for a second helper. And nothing waits for itself, or for a number that is not there.
  const FOR_TWO = ["carry", "decorate"];
  function tidyRound(round) {
    const helpers = listOf(round.helpers), jobs = listOf(round.jobs);
    if (!helpers.length) console.warn("weekhands.js, round " + round.id + ": there are no helpers, so somebody new comes");
    if (!jobs.length) console.warn("weekhands.js, round " + round.id + ": there are no jobs, so it is one heap to tidy up");
    if (!jobs.every(Array.isArray)) console.warn("weekhands.js, round " + round.id + ": every job needs its own brackets, like jobs: [[\"carry\", 1], [\"tidy\", 1]]");
    round.helpers = helpers.length ? helpers : ["new"];
    round.jobs = jobsIn(jobs.length ? jobs : ["tidy"]);
    round.jobs = round.jobs.map(([word, hands = 1, after], j) => {
      const what = LIKES.includes(word) ? word : "tidy", two = hands > 1 && FOR_TWO.includes(what), waits = after !== j && Boolean(round.jobs[after]);
      if (what !== word) console.warn("weekhands.js, round " + round.id + ": there is no job called " + word);
      if (hands > 1 && !two) console.warn("weekhands.js, round " + round.id + ": only carry and decorate can take two people, not " + what);
      if (after !== undefined && !waits) console.warn("weekhands.js, round " + round.id + ": job " + j + " can not wait for job " + after + ". The first job is number 0");
      return [what, two ? 2 : 1, ...(waits ? [after] : [])];
    });
    const pot = round.jobs.find(([what, , after]) => what === "cook" && after !== undefined);      // there is one table, and all pots stand on it. Does one of them wait for it? Then all of them do
    if (pot) round.jobs.forEach((job, j) => { if (job[0] === "cook" && j !== pot[2]) job[2] = pot[2]; });
    if (!(round.sun > 0)) { console.warn("weekhands.js, round " + round.id + ": sun is missing, so it is 40 seconds"); round.sun = 40; }
    return round;
  }

  // Always a list: nothing is an empty one, and a word alone is a list with one word in it.
  const listOf = some => [].concat(some ?? []);
  // Brackets are easy to forget. So every word begins a new job, and the numbers behind it belong to it: ["carry", 1] is one job, and ["carry", "tidy"] are two.
  function jobsIn(list) {
    const jobs = [];
    for (const one of list) {
      if (typeof one === "number" && jobs.length) jobs[jobs.length - 1].push(one);
      else jobs.push(listOf(one));
    }
    return jobs;
  }

  // Who helps today: for every job we need, somebody who likes it. Friends you met in the game, and a few new faces. Every evening somebody else.
  // A word that we do not know is somebody new, too. So a round with a small mistake in it still works.
  function helpersFor(round, turn) {
    const friends = MyClass.list(30), all = [];
    for (const word of round.helpers) {
      const likes = LIKES.includes(word) ? word : "new";
      all.push({ likes, who: likes === "new" ? somebodyNew(turn, all) : whoLikes(likes, turn, friends, all) });
    }
    return all;
  }
  const somebodyNew = (turn, taken) => People.make(90001 + turn * 7 + taken.filter(one => one.likes === "new").length, "yoga", "shoes");
  // Nobody comes twice in one evening, and the teacher of the first class is here already. Are all of them here? Then we look for one more.
  const isTeacher = one => one.number === lookOf(TEACHER).number;
  function whoLikes(likes, turn, friends, taken) {
    const isFree = one => !taken.some(({ who }) => who.number === one.number), all = friends.filter(one => likingOf(one) === likes && !isTeacher(one));
    for (let n = 5203; all.length < 3 || !all.some(isFree); n += 7) {
      const one = People.make(n, "yoga", "shoes");
      if (likingOf(one) === likes) all.push(one);
    }
    const free = all.filter(isFree);
    return free[turn % free.length];
  }
  // Everybody else who comes when the doors open.
  function guestsFor(turn, helpers, howMany) {
    const friends = MyClass.list(30).filter(one => !isTeacher(one) && !helpers.some(({ who }) => who.number === one.number)),
      first = turn * 11 % Math.max(1, friends.length),
      all = [...friends.slice(first), ...friends.slice(0, first)];
    for (let n = 0; all.length < howMany; n++) all.push(People.make(6101 + (turn % 50 * 11 + n) * 7, "yoga", "shoes"));
    return all.slice(0, howMany);
  }

  const isTable = (jobs, j) => jobs.some(([what, , after]) => what === "cook" && after === j);      // the pot waits for it, so it is the table
  function lookOfJob(jobs, j) {
    const [what, hands] = jobs[j];
    return what !== "carry" ? what : isTable(jobs, j) ? "table" : hands > 1 ? "roll" : "carry";
  }


  // ==========================================================
  //  3. WHERE EVERYTHING IS
  //  Asked again in every picture, because a phone can turn.
  // ==========================================================

  const TALL = 120;                      // somebody of size 1 is so many steps tall, with hair. Their hands go up a little higher
  const WIDE = { carry: 90, tidy: 100, decorate: 100, cook: 94, music: 90, table: 120, roll: 168 };      // how wide a thing is at size 1
  const HIGH = 80;                       // and how high, with a little air
  const LOW = { roll: 18, decorate: 12, tidy: 4 };      // these are not so high. So they lie a little farther back in their row, and do not touch what lies in front of them
  const SMALLEST = 44, AIR = 9;          // no thing is less wide than so many real pixels, so a small finger hits it. AIR: from one thing to the next
  const wideOf = job => WIDE[job.look] * (job.look === "table" && job.hands > 1 ? 1.3 : job.look === "decorate" && job.hands > 1 ? 1.6 : 1);

  // Helpers stand side by side at the bottom. The things lie between them and the wall. We count it once for every window, and keep it.
  function layout(area, my) {
    const key = [area.wide, area.tall, area.top, view.scale].join(" ");
    if (!my.plan || my.plan.key !== key) my.plan = { key, ...findPlan(area, my) };
    return my.plan;
  }
  // One row of things, or two, or three: we take what makes them bigger.
  // Still too small for a finger? Then the first row may go on in front of the door. Still too small? Then the helpers get a little smaller, and we look again.
  function findPlan(area, my) {
    const usual = Math.min(loft().places(area).deep * (area.upright ? 0.0038 : 0.0046), area.wide / my.helpers.length / 76), isBig = plan => plan.thing * WIDE.music >= px(SMALLEST);
    let best = null;
    for (const smaller of [1, 0.9, 0.8]) for (const pastDoor of area.upright ? [true] : [false, true]) {
      if (best && isBig(best)) return best;
      for (const rows of area.upright ? [1, 2, 3] : [1, 2]) {
        const plan = tryPlan(area, my, rows, usual * smaller, pastDoor);
        if (!best || plan.thing > best.thing * (isBig(best) ? 1.1 : 1.02)) best = plan;
      }
    }
    return best;
  }
  // size: of the people. thing: of the things. lane: here they run along, over the heads of the others.
  // pastDoor: may the first row go on in front of the door?
  function tryPlan(area, my, rows, size, pastDoor) {
    const { foot } = loft().places(area), up = area.upright;
    const edge = up ? Math.max(px(18), 30) : Math.max(px(9), 16);                          // so much floor stays free under the shoes
    const low = area.bottom - Math.max(edge, 8 + 13 * size), lane = low - size * TALL - 4;
    const top = foot + (up ? 4 : rows > 1 ? -30 : -16), tall = lane + 2 - top;             // here the things lie
    const list = my.order.map(j => ({ j, wide: wideOf(my.jobs[j]) })).filter(({ j }) => my.jobs[j].what !== "greet");
    const wides = Array.from({ length: rows }, (_, row) => row ? area.wide - 36 : endOfFirstRow(area, my, size, pastDoor) - area.left - 18);
    const { lines, fits } = cutInRows(list, wides), thing = Math.min(1.3, fits, tall / rows / HIGH);
    return { size, low, lane, thing, things: thingSpots(area, my, lines, wides, thing, top, tall, up || rows > 1 ? 0.5 : 0.25) };
  }
  // You stand beside the door, so the first row ends before you. Does somebody open the door today? Then it ends before them. And best of all it ends before the door.
  function endOfFirstRow(area, my, size, pastDoor) {
    const { door } = loft().places(area), before = my.jobs.some(job => job.what === "greet") ? greeterSpot(area).x - 46 * size : Weeks.show.besideDoor(area, 1).x - 56;
    return pastDoor ? before : Math.min(before, door.x - door.wide / 2 - 20);
  }
  // Where do we cut the line of things, so that all rows are about equally full? We try every way.
  function cutInRows(list, [wide, ...more]) {
    const fitsIn = line => wide / Math.max(1, line.reduce((sum, one) => sum + one.wide + AIR, 0));
    if (!more.length) return { lines: [list], fits: fitsIn(list) };
    let best = { lines: [list, ...more.map(() => [])], fits: fitsIn(list) };      // everything in the first row
    for (let cut = 1; cut <= list.length; cut++) {
      const line = list.slice(0, cut), rest = cutInRows(list.slice(cut), more);
      const fits = Math.min(fitsIn(line), rest.fits);
      if (fits > best.fits) best = { lines: [line, ...rest.lines], fits };
    }
    return best;
  }
  // Every row has all of its height for itself, so nothing lies on something else. Only what is left over makes it a little messy.
  // under: this part of the free floor stays under the things. The less it is, the farther away from the wall they lie.
  function thingSpots(area, my, lines, wides, size, top, tall, under) {
    const spots = {}, free = tall / lines.length - HIGH * size, messy = Math.min(4, free * under);
    lines.forEach((line, row) => {
      const gap = (wides[row] - line.reduce((sum, one) => sum + one.wide * size, 0)) / Math.max(1, line.length);
      let x = area.left + 18;
      const low = top + (HIGH * size + free) * (row + 1) - free * under;
      for (const { j, wide } of line) {
        const across = wide * size + gap;
        spots[j] = { x: x + across / 2, y: low + (j % 2 ? -messy : messy) - (LOW[my.jobs[j].look] || 0) * size, size };
        x += across;
      }
    });
    return spots;
  }
  // Where helper number i stands. On the right there is always room for what they hold.
  const homeOf = (area, my, plan, i) => aroundStage(area, my.helpers.map((_, n) => inTheRow(area, my, plan, n)))[i];
  const inTheRow = (area, my, { low, size }, i) => ({ x: Math.max(area.left + 36 * size, Math.min(area.right - 52 * size, area.left + area.wide * (i + 0.5) / my.helpers.length)), y: low, size });
  const aroundStage = (area, all) => Weeks.stepUp ? Weeks.stepUp(area, all) : all;      // is the little stage of a big day there? Then nobody stands in it (weekbigday.js)
  const greeterSpot = area => { const { door, foot } = loft().places(area); return { x: door.x - door.wide * 0.3, y: foot + 26 }; };

  // The windows of the loft, as paintLoft of lamp-nextpage.js paints them.
  function windowsOf(area) {
    const { roof, foot, light } = loft().places(area), tall = foot - roof, every = area.upright ? 300 : 215, wide = area.upright ? 170 : 124, all = [];
    for (let x = area.left + every * 0.44; x + wide / 2 < light.x - 26; x += every) all.push({ x, y: roof + tall * 0.13, wide, tall: tall * 0.62 });
    return all;
  }

  // Where a thing is when the room is ready: along the wall, from left to right. First the boxes on their rolls, then the table, the stacks and the speaker. The flags hang over the windows.
  // liesThere: how much of another roll is under this thing right now, from 0 to 1. In a room that is ready all of them lie there.
  function readySpot(area, jobs, j, liesThere = (i, j) => Number(lookOfJob(jobs, j) !== "roll" || i < j)) {
    const { foot, door } = loft().places(area), look = lookOfJob(jobs, j), up = area.upright, size = up ? 0.86 : 0.8, y = foot + 9;
    if (look === "greet") return { x: door.x, y: foot, size: 1 };
    if (look === "decorate") return flagSpot(area, jobs, j);
    const count = (what, list = jobs) => list.filter((_, i) => lookOfJob(jobs, i) === what).length;
    const before = count(look, jobs.slice(0, j));          // so many of the same kind come before it
    const rolls = jobs.reduce((sum, _, i) => sum + (i !== j && lookOfJob(jobs, i) === "roll" ? liesThere(i, j) : 0), 0);
    const under = rolls * 34 * size;                       // so high are the rolls under it
    const onRoll = up && count("roll") > 0 && count("carry") === 1 && count("music") < 2;      // upright there is little wall. Is there room beside the box on the roll? Then the speaker stands there
    const pile = count("roll") || count("carry") > 1 ? 172 : count("carry") ? 88 : 0;
    const table = count("cook") ? 142 : 0;
    const stacks = count("tidy") * 66;
    const all = (pile + table + stacks + (onRoll ? 0 : count("music") * 92)) * size;
    const first = area.left + (up ? 6 : 20) + pile / 2 * size;           // the middle of the pile
    const free = (up ? area.left + area.wide * 0.5 : Weeks.show.besideDoor(area, -1).x) - 40 - first;
    const tight = Math.max(onRoll ? 0.66 : 0.74, Math.min(1, free / (all - pile / 2 * size)));      // is there little wall? Then all the rest is a little closer together, so it ends before Margarita with her list
    const at = part => first + (part - pile / 2) * size * tight;
    if (look === "music" && onRoll) return { x: first + 37 * size, y: y - under, size: size * 0.9 };
    if (look === "roll") return { x: at(pile / 2), y: y - under, size };
    if (look === "carry") return { x: at(pile / 2) + (pile > 100 ? [-42, 42, 0][before % 3] * size : 0), y: y - under - (before > 1 ? 66 : 0) * size, size: size * 0.9 };      // the boxes stand on the rolls
    if (look === "table") return { x: at(pile + table / 2), y, size };
    if (look === "cook") return potSpot(count("cook"), before, { x: at(pile + table / 2), y: y - 62 * size }, size);
    if (look === "tidy") return { x: at(pile + table + 33 + before * 66), y: y + before * 3, size: size * 0.9 };
    return { x: at(pile + table + stacks + 46 + before * 92), y, size };
  }

  // One pot stands in the middle of the table. Two or more are smaller and stand side by side.
  function potSpot(many, before, { x, y }, size) {
    const small = Math.min(0.8, 1.2 / many);
    return { x: x + (before - (many - 1) / 2) * WIDE.cook * small * size, y, size: size * small };
  }

  // The same while they still work. Is a box there before the roll? Then it stands on the floor, and hops on top when the roll comes. So nothing hangs in the air.
  const spotNow = (room, j) => readySpot(room.box, room.my.round.jobs, j, i => room.my.jobs[j].look === "roll" ? Number(comesFirst(room.my, i, j)) : landed(room, room.my.jobs[i]));
  const endsAt = job => job.startAt === null ? Infinity : job.startAt + job.long;
  const comesFirst = ({ jobs }, i, j) => endsAt(jobs[i]) === endsAt(jobs[j]) ? i < j : endsAt(jobs[i]) < endsAt(jobs[j]);
  function landed({ my, time }, job) {
    if (my.pushed.includes(job)) return job.doneAt !== null ? 1 : calmMotion ? 0 : smooth(((time - my.pushAt) / SCRAMBLE - THROW) / 0.2);
    return job.doneAt === null ? 0 : calmMotion ? 1 : smooth((time - job.doneAt) / 0.25);
  }

  // Every string of flags gets a place of its own. A long one hangs over all the windows.
  // A short one: over a window, but the first window has the sun and the button Back. Then between the windows and the door, and then across the middle of the first window.
  const isShort = ([what, hands]) => what === "decorate" && hands < 2;
  const isLong = ([what, hands]) => what === "decorate" && hands > 1;
  const flagsHigh = (area, window) => window.y + (area.upright ? 8 : -2);
  // More than one long string? Then each hangs a little lower than the one before it, and the short ones hang under all of them.
  const LOWER = 29, LONG_ROWS = 3;       // so many steps lower. There is room for three, and a fourth one hangs where the third one is
  function flagSpot(area, jobs, j) {
    const before = jobs.slice(0, j), lower = longs => LOWER * Math.max(0, Math.min(LONG_ROWS - 1, longs));
    if (!isShort(jobs[j])) { const at = longFlagSpot(area); return { ...at, y: at.y + lower(before.filter(isLong).length) }; }
    const places = shortFlagSpots(area, jobs.some(isLong)), at = places[before.filter(isShort).length % places.length];
    return { size: 1, ...at, y: at.y + lower(jobs.filter(isLong).length - 1) };
  }
  function longFlagSpot(area) {
    const all = windowsOf(area), first = all[0], last = all[all.length - 1];
    const left = area.upright ? first.x - first.wide / 2 - 20 : area.left + px(98);
    const right = all.length > 1 ? last.x + last.wide / 2 + 20 : left + first.wide + 120;
    return { x: (left + right) / 2, y: flagsHigh(area, first) - (area.upright ? 0 : 18), size: 1, wide: right - left };
  }
  function shortFlagSpots(area, hasLong) {
    const { door, foot } = loft().places(area), all = windowsOf(area), first = all[0], last = all[all.length - 1];
    const free = all.length > 1 ? all.slice(1) : hasLong ? [] : all;
    const y = flagsHigh(area, first) + (hasLong ? 34 : 0);                // under the long string
    const end = last.x + last.wide / 2 + 16;                              // here the last window ends
    const start = door.x - door.wide / 2 - 22;                            // and here the door begins
    return [
      ...free.map(one => ({ x: one.x, y, wide: one.wide + 44 })),
      { x: (end + start) / 2, y: foot - door.tall + 12, wide: Math.min(150, start - end) },
      { x: first.x, y: first.y + first.tall * 0.42, wide: first.wide + 34 }
    ];
  }


  // ==========================================================
  //  4. WHAT GOES ON
  // ==========================================================

  // Mixes a list, but in the same evening always in the same way.
  const mixed = (list, turn, seed) => list.map((one, i) => ({ one, at: hash(i * 17 + turn * 31, seed) })).sort((a, b) => a.at - b.at).map(({ one }) => one);

  function start(room) {
    const turn = (boxes.weeks.jobs || {}).hands || 0;       // so many evenings you had already
    const round = roundNow();
    const known = boxes.weeks.own.includes(round.id);       // you played this one before
    const helpers = helpersFor(round, turn);
    const guests = guestsFor(turn, helpers, GUESTS + FRIENDS);
    return {
      job: "hands", week: { id: round.id }, round, say: known ? AGAIN[turn % AGAIN.length] : round.say, shown: true, turn,
      helpers: mixed(helpers, turn, 23).map(({ who, likes }) => ({ who, likes, isNew: likes === "new", job: null, seat: 0, from: null, sentAt: -99, backAt: -99, gladAt: -99, heartAt: -99, isGlad: false })),
      jobs: round.jobs.map(([what, hands, after], j) => ({ what, hands, after, look: lookOfJob(round.jobs, j), helpers: [], startAt: null, doneAt: null, long: 0, hopAt: -99, hiAt: -99 })),
      order: known ? mixed(round.jobs.map((_, j) => j), turn, 41) : round.jobs.map((_, j) => j),      // in this order the things lie on the floor. A round you know already looks different every time
      others: guests, bring: [],
      picked: null, wanted: null, last: null, grabs: [], touchedAt: -99, ring: "",      // your fingers and the yellow ring
      asks: known ? "" : round.asks || "", first: null, hintRing: null, words: {},      // what the room says and shows
      sunAt: null, isFast: false, pushAt: null, pushed: [], readyAt: null, early: false,      // when what happened
      scenes: [], saved: Boolean(room.how.practice), heads: new Map()
    };
  }

  const isGray = (my, job) => job.after !== undefined && my.jobs[job.after].doneAt === null;
  const isOpen = (my, job) => job.startAt === null && !isGray(my, job);
  const waits = (my, helper) => helper.job !== null && my.jobs[helper.job].startAt === null;      // stands on the footprints, and the second one is not there yet
  const isFree = (my, helper) => helper.job === null || waits(my, helper);
  const isBusy = my => my.pushAt !== null || my.readyAt !== null;                                  // now nobody needs your finger
  const allGiven = my => my.jobs.every(job => job.startAt !== null || job.helpers.length === job.hands);      // nothing is left to give away: everybody works, or stands beside a thing that is not free yet

  // How far down is the sun? 0 is high up, 1 is gone.
  function sunPart({ my, time }) {
    const part = my.sunAt === null ? 0 : limit((time - my.sunAt) / my.round.sun);
    return calmMotion ? Math.floor(part * SUN_STEPS) / SUN_STEPS : part;
  }

  // Words that are gone again after a while. Then the question comes back, if there is one.
  function sayFor(room, words, seconds = 3.5) {
    room.say(words);
    const mine = room.voice;
    room.later(seconds, () => { if (room.voice === mine) room.say(question(room)); });
  }
  const question = ({ my }) => my.asks ? ASK[my.asks] : "";
  const isOnStrip = (room, words) => Boolean(words && room.voice && room.voice.words[0] === words);

  // Somebody does what the strip asked for? Then it asks for what is left.
  function askNext(room) {
    const { my } = room, left = my.jobs.filter(job => job.startAt === null), wasThere = isOnStrip(room, question(room));
    if (!my.asks || left.some(job => job.what === my.asks)) return;
    my.asks = left.length ? left[0].what : "";
    if (wasThere) room.say(question(room));
  }
  // The strip speaks about something that is over now? Then the words go away. about: the number of a job that is done, or "new" when the new one helps.
  function takeWordsAway(room, about) {
    const { my } = room, isFirst = my.first && my.first.job === my.jobs[about] && my.first.voice === room.voice;
    if (isFirst || my.round.about === about && isOnStrip(room, my.round.say)) room.say(question(room));
  }

  // A helper goes to a thing. Is the last pair of hands there? Then it begins. Has the thing to wait? Then they wait beside it, and begin by themselves when it is free.
  function send(room, i, j) {
    const { my, time } = room, helper = my.helpers[i], job = my.jobs[j], gray = isGray(my, job);
    Object.assign(my, { picked: null, wanted: null, last: { thing: j, at: time } });
    if (job.startAt !== null || helper.job === j || !isFree(my, helper)) return;      // whoever works stays there until it is done
    if (job.helpers.length >= job.hands) return tellWhatIsFirst(room, job);      // somebody waits there already
    const here = whereIs(room, i);
    if (helper.job !== null) my.jobs[helper.job].helpers = my.jobs[helper.job].helpers.filter(one => one !== i);
    const seat = job.helpers.some(one => my.helpers[one].seat === 0) ? 1 : 0;
    Object.assign(helper, { job: j, seat, sentAt: time, from: keepPlace(room.box, here) });
    if (helper.likes === job.what) helper.heartAt = time;
    job.helpers.push(i);
    for (const grab of my.grabs) if (grab.helper === i) grab.canLift = false;      // they run now. So a finger that is still down does not take them back
    job.side = sideWithRoom(room, job);
    Sound.play("step");
    if (gray) return tellWhatIsFirst(room, job);
    if (job.helpers.length < job.hands) return sayFor(room, SAY.two);
    begin(room, job);
  }

  // Somebody waited here? Then they need not run, and it begins at once.
  function begin(room, job) {
    job.helpers.forEach(i => leaveTheHand(room, i));
    const { my, time } = room, team = job.helpers.map(i => my.helpers[i]);
    const long = one => one.likes === job.what ? LONG.loves : one.likes === "new" ? LONG.learns : LONG.tries;
    const runs = Math.min(GO, time - Math.max(...team.map(one => one.sentAt)));
    Object.assign(job, { startAt: time - runs, long: Math.max(...team.map(long)), clumsy: team.some(one => one.likes !== job.what), sounds: 0 });
    for (const one of team) {
      if (one.likes === job.what) one.isGlad = true;       // whoever did what they like brings a friend
      if (one.likes === "new") {
        Object.assign(one, { likes: job.what, learnsNow: true });
        takeWordsAway(room, "new");
      }
    }
    if (allGiven(my)) Object.assign(my, { picked: null, wanted: null });
    if (isOnStrip(room, SAY.two)) room.say(question(room));                // the second one is here
    askNext(room);
  }
  // You picked somebody who waited, and now they can begin? Then they are in nobody's hand any more. Does your finger carry them right now? Then they run to the thing from there.
  function leaveTheHand(room, i) {
    const { my } = room, isHeld = my.grabs.some(one => one.moved && one.helper === i);
    if (isHeld) Object.assign(my.helpers[i], { from: keepPlace(room.box, whereIs(room, i)), sentAt: room.time });
    my.grabs = my.grabs.filter(one => one.helper !== i);
    if (my.picked === i) my.picked = null;
  }

  // Beside a heap or a speaker: on which side is more room? -1 is left, 1 is right. Then nobody stands in front of somebody else.
  function sideWithRoom(room, job) {
    const { my, box: area } = room, plan = layout(area, my), at = plan.things[my.jobs.indexOf(job)];
    if (!at) return -1;
    const others = my.jobs.filter(one => one !== job && one.helpers.length && one.doneAt === null)
      .map(one => plan.things[my.jobs.indexOf(one)] || greeterSpot(area))
      .filter(one => Math.abs(one.y - at.y) < 70).map(one => one.x);
    const room1 = Math.min(at.x - area.left, ...others.filter(x => x < at.x).map(x => at.x - x)),
      room2 = Math.min(area.right - at.x, ...others.filter(x => x > at.x).map(x => x - at.x)),
      need = plan.size * 62 + at.size * 40;
    if (at.x - area.left < need) return 1;
    return area.right - at.x < need || room1 >= room2 ? -1 : 1;
  }

  // What this one waits for hops, and the strip says it.
  function tellWhatIsFirst(room, job) {
    const { my } = room, first = my.jobs[job.after];
    first.hopAt = room.time;
    Sound.play("boing");
    sayFor(room, FIRST[first.look]);
    my.first = { job: first, voice: room.voice };
  }

  function step(room, beat, dt) {
    const { my, time } = room;
    if (my.isFast) goFaster(room, dt);
    my.grabs = my.grabs.filter(one => room.fingers.includes(one.finger));       // a pause, or the phone turned
    for (const job of my.jobs) {
      if (job.startAt === null || job.doneAt !== null) continue;
      if (job.clumsy && job.sounds < 1 && time - job.startAt > job.long * 0.45) { job.sounds++; Sound.play("boing"); }
      if (time - job.startAt >= job.long) finish(room, job);
    }
    if (my.readyAt !== null) { if (time - my.readyAt > READY) room.done(); return; }
    if (my.jobs.every(job => job.doneAt !== null)) return roomIsReady(room);
    if (my.pushAt !== null) { if (time - my.pushAt > SCRAMBLE) endPush(room); return; }
    if (my.sunAt !== null && time - my.sunAt >= my.round.sun) lastPush(room);
  }

  function finish(room, job) {
    const { my, time } = room;
    for (const i of job.helpers) {
      const helper = my.helpers[i], from = keepPlace(room.box, whereIs(room, i));
      if (helper.learnsNow) { helper.didAt = time; helper.learnsNow = false; }
      Object.assign(helper, { from, job: null, backAt: time, gladAt: time });
    }
    job.doneAt = time;
    takeWordsAway(room, my.jobs.indexOf(job));
    Sound.play({ carry: "crate", table: "crate", roll: "crate", tidy: "whoosh", decorate: "paper", cook: "pop", music: "join", greet: "bell" }[job.look]);
    if (!job.clumsy) Sound.note("bell", my.jobs.filter(one => one.doneAt !== null).length % 5, 0.4);
    for (const next of my.jobs) if (next.startAt === null && my.jobs[next.after] === job && next.helpers.length === next.hands) begin(room, next);      // they waited for this
  }

  // The sun is down, and something is left. Whoever is free grabs all of it at once. (Whoever works already just goes on.)
  function lastPush(room) {
    const { my } = room, left = my.jobs.filter(job => job.startAt === null), free = my.helpers.map((_, i) => i).filter(i => isFree(my, my.helpers[i]));
    if (!left.length || !free.length) return;
    for (const i of free) {
      const helper = my.helpers[i];
      if (helper.job !== null) Object.assign(helper, { from: keepPlace(room.box, whereIs(room, i)), job: null, backAt: room.time });
    }
    left.forEach((job, n) => { Object.assign(job, { helpers: [], carrier: free[n % free.length], high: Math.floor(n / free.length) }); });
    Object.assign(my, { pushAt: room.time, pushed: left, picked: null, wanted: null });
    room.say(SAY.push);
    Sound.play("whoosh");
    for (let i = 0; i < 4; i++) room.later(0.3 + i * 0.45, () => Sound.play(i % 2 ? "boing" : "step"));
  }
  function endPush(room) {
    const { my } = room;
    for (const job of my.pushed) Object.assign(job, { startAt: my.pushAt, doneAt: room.time });
    Object.assign(my, { pushAt: null, pushed: [] });
    Sound.play("crate");
  }

  // Ready before the sun is down? Then everybody who did what they like brings a friend. You see who comes, over their heads.
  function roomIsReady(room) {
    const { my } = room, early = room.time - my.sunAt < my.round.sun;
    Object.assign(my, { readyAt: room.time, early, bring: early ? my.helpers.filter(one => one.isGlad).slice(0, FRIENDS) : [], picked: null, wanted: null });
    room.say(SAY.ready);
    Sound.play("cheer");
    my.bring.forEach((_, n) => room.later(popsAt(n), () => Sound.note("bell", n + 1, 0.4)));
  }

  // Nothing is left to give away, or everybody grabs what is left, or the room is ready? Then a tap goes on, so nobody has to wait for longer than they like.
  // The last push only jumps to the part where everything flies.
  function hurry({ my, time }) {
    if (allGiven(my) && !isBusy(my) && time - Math.max(...my.helpers.map(one => one.sentAt)) > GO + SEEN) my.isFast = true;
    if (my.readyAt !== null && time - my.readyAt > LOOK) my.readyAt = Math.min(my.readyAt, time - READY + (calmMotion ? 0 : RUN_OFF));
    if (my.pushAt !== null && time - my.pushAt > SCRAMBLE / 2 * THROW) my.pushAt = Math.min(my.pushAt, time - SCRAMBLE * THROW);
  }

  // The last ones work, and you tapped? Then they get quick, until everything lands. Whoever still waits beside a thing gets quick as soon as it is free. With less motion it lands at once.
  function goFaster({ my, time }, dt) {
    for (const job of my.jobs) {
      if (job.startAt === null || job.doneAt !== null || workPart(job, time) >= LANDS) continue;
      const lands = time - GO - LANDS * (job.long - GO);
      job.startAt = calmMotion ? lands : Math.max(lands, job.startAt - dt * (FAST - 1));
    }
  }

  // You tapped somebody who works. They hop, together with everybody who helps them and with what they carry: hello! It changes nothing. With less motion you see stars.
  function sayHello(room, job) {
    if (room.time - job.hiAt < HI) return;
    job.hiAt = room.time;
    if (calmMotion) for (const i of job.helpers) room.my.helpers[i].gladAt = room.time;
    Sound.note("bell", (job.helpers[0] || 0) % 5, 0.4);
  }
  const helloHop = (job, time) => calmMotion ? 0 : Math.sin(limit((time - job.hiAt) / HI) * Math.PI) * HI_HIGH;

  // Who comes when the doors open: first the guests, then your class with all the helpers. And the friends they bring.
  // weekdoors.js keeps the count of the lights. The page to choose comes back to it with how.ready, so the room stays as you made it.
  // It is saved right here. So if the page closes while they all walk in, this evening is not gone.
  const MATS = 8;
  function endOfHelping(room) {
    const { my } = room, friends = my.others.slice(GUESTS, GUESTS + my.bring.length), yours = Math.min(friends.length, MATS - my.helpers.length);
    const all = (list, friend) => list.map(who => ({ who, glad: true, friend }));
    my.allGlad = my.bring.length === FRIENDS;
    my.dusk = duskOf(room);
    my.sky = sunPart(room);
    my.ready = room.how.ready = my.round.id;
    my.scenes = [
      { slot: "0m", kind: "d", teacher: TEACHER, yours: false, people: [...all(my.others.slice(0, GUESTS), false), ...all(friends.slice(yours), true)] },
      { slot: "0m", kind: "y", teacher: "you", yours: true, people: [...all(my.helpers.map(one => one.who), false), ...all(friends.slice(0, yours), true)] }
    ];
    lastMatIsFree(my.scenes[1].people);
    Weeks.show.of(room);                                   // it counts the bulbs that are on already, so this comes before we save
    Weeks.keep(room);
  }

  // Upright the last mat lies right in front of the mat before it. Somebody in a wheelchair would hide a face there when everybody rests, so these two trade places.
  function lastMatIsFree(people) {
    const last = people[MATS - 1];
    if (last && last.who.legs === "wheels") people.splice(MATS - 2, 2, last, people[MATS - 2]);
  }

  // How dark the room is. It gets darker when the sun is low, and it is never red.
  const duskOf = room => smooth((sunPart(room) - 0.55) / 0.45);


  // ==========================================================
  //  5. FINGERS AND KEYS
  // ==========================================================

  // What is under your finger? The nearest one of all helpers and things.
  function whatIsAt(room, x, y, onlyThings) {
    const { my, box: area } = room, plan = layout(area, my), list = [], { door, foot } = loft().places(area);
    if (!onlyThings) my.helpers.forEach((helper, i) => {
      const at = whereIs(room, i, plan), wide = Math.max(px(26), 34 * at.size), tall = Math.max(px(28), 68 * at.size);
      list.push({ helper: i, far: Math.max(Math.abs(x - at.x) / wide, Math.abs(y - at.y + 58 * at.size) / tall) });
    });
    my.jobs.forEach((job, j) => {
      const at = plan.things[j];
      if (job.startAt !== null) return;
      if (!at) return list.push({ thing: j, far: Math.max(Math.abs(x - door.x) / (door.wide * 0.5), Math.abs(y - foot + door.tall / 2) / (door.tall * 0.52)) });
      list.push({ thing: j, far: Math.max(Math.abs(x - at.x) / Math.max(px(26), wideOf(job) * at.size * 0.55), Math.abs(y - at.y + 36 * at.size) / Math.max(px(26), 48 * at.size)) });
    });
    const best = list.sort((a, b) => a.far - b.far)[0];
    return best && best.far < 1.2 ? best : null;
  }

  // Every finger on the glass is remembered by itself: my.grabs is a list of { finger, at, and what it went down on }.
  // So a thumb that only holds the phone blocks nobody, and two quick thumbs can play together.
  // While one finger carries somebody, another one can only carry somebody, too. Taps are not heard then.
  const isCarrying = my => my.grabs.some(one => one.moved);
  const RESTS = 1;                       // a finger that lies there for so many seconds, while another one plays, is a hand that rests. It is no tap when it goes away

  function touched(room) {
    const { my } = room;
    if (my.sunAt === null) my.sunAt = room.time;           // the sun begins to sink with your first touch
  }

  function fingerDown(room, x, y) {
    const { my, finger, time } = room, grab = { finger, at: time };
    my.ring = "";                                          // you play with a finger now. The next key brings the ring back to the best next step
    if (time < DOUBLE) return;
    if (isCarrying(my)) return secondHand(room, grab, x, y);
    my.grabs.push(grab);
    my.touchedAt = time;
    if (Weeks.back.isOn(room, x, y)) { grab.back = true; return; }
    if (isBusy(my)) { grab.hurry = true; return; }
    if (allGiven(my)) return lastOnesWork(room, grab);
    const it = whatIsAt(room, x, y);
    if (!it) return;
    Object.assign(grab, it);
    touched(room);
    if (it.helper === undefined) return;
    pick(room, it.helper);
    grab.canLift = my.picked === it.helper;
  }
  // One finger carries somebody already. The second one can lift somebody else.
  function secondHand(room, grab, x, y) {
    const { my } = room, it = whatIsAt(room, x, y), isLifted = i => my.grabs.some(one => one.moved && one.helper === i);
    if (!it || it.helper === undefined || !isFree(my, my.helpers[it.helper]) || isLifted(it.helper)) return;
    my.grabs.push({ ...grab, helper: it.helper, canLift: true });
    my.touchedAt = room.time;
  }
  // Nothing is left to give away. Everybody who works or waits says hello, and when you let go it gets quicker. The second half of the tap before does nothing.
  function lastOnesWork(room, grab) {
    const { my } = room;
    if (my.last && room.time - my.last.at < DOUBLE) return;
    grab.hurry = true;
    my.jobs.filter(job => job.doneAt === null).forEach(job => sayHello(room, job));
  }

  // You picked somebody. Did you tap a thing before? Then they go there right away.
  function pick(room, i) {
    const { my } = room, helper = my.helpers[i];
    if (room.time - helper.sentAt < DOUBLE) return;
    if (!isFree(my, helper)) return sayHello(room, my.jobs[helper.job]);
    if (my.wanted !== null) return send(room, i, my.wanted);
    if (my.picked !== i) Sound.note("bell", i % 5, 0.4);
    my.picked = i;
  }

  // A finger that slides lifts the helper it went down on. Two fingers can lift two helpers. A hand that rests there for a while and then slips lifts nobody, unless this helper is the one you picked.
  function slide({ my, time }) {
    for (const grab of my.grabs) {
      const { helper, finger, at } = grab, far = Math.hypot(finger.x - finger.startX, finger.y - finger.startY);
      if (!grab.canLift || grab.moved || far < px(20) || my.picked !== helper && time - at > RESTS) continue;
      grab.moved = true;
      my.picked = helper;
    }
  }

  // far: the finger went somewhere before it came up.
  function fingerUp(room, x, y, far) {
    const { my } = room, grab = my.grabs.find(one => !room.fingers.includes(one.finger));
    if (!grab) return;
    letGo(room, grab, x, y, far);
    my.grabs = my.grabs.filter(one => one !== grab);
  }
  function letGo(room, grab, x, y, far) {
    const { my } = room;
    if (grab.moved) return drop(room, grab.helper, x, y);
    if (far || room.time - grab.at > RESTS && my.touchedAt > grab.at) return;
    if (grab.back && Weeks.back.isOn(room, x, y)) return Weeks.back.go(room);
    if (grab.hurry) return hurry(room);
    if (grab.thing !== undefined && !isBusy(my)) tapThing(room, grab.thing);
  }

  // You carried a helper to a thing. They start right from your finger. Was there nothing? Then they run home.
  function drop(room, i, x, y) {
    const { my } = room, helper = my.helpers[i], here = whereIs(room, i);
    const it = isBusy(my) ? null : whatIsAt(room, x, y, true) || whatIsAt(room, x, y - px(40), true);
    if (it) send(room, i, it.thing);
    if (helper.sentAt !== room.time && helper.job === null) Object.assign(helper, { from: keepPlace(room.box, here), backAt: room.time });
    const other = my.grabs.find(one => one.moved && one.helper !== i);
    if (other) my.picked = other.helper;                   // the other finger still carries somebody. (Did they just begin to work together? Then send() took them out of that hand.)
    if (isBusy(my) || allGiven(my)) my.picked = null;
  }

  // Little fingers often tap twice. The second tap on the same thing does not count.
  function tapThing(room, j) {
    const { my, time } = room, job = my.jobs[j], { last } = my;
    my.last = { thing: j, at: time };
    if (last && last.thing === j && time - last.at < DOUBLE) return;
    if (my.picked !== null) return send(room, my.picked, j);
    if (job.startAt !== null) return;
    if (isGray(my, job)) return tellWhatIsFirst(room, job);
    my.wanted = my.wanted === j ? null : j;
    Sound.play("select");
  }

  // The best next step, for the thumb that shows the way: somebody who is free, and a thing they like.
  // Everybody waits, and nobody works? Then somebody who waits has to help with something else first.
  function goodPair(my) {
    const all = my.helpers.map((_, i) => i), idle = all.filter(i => my.helpers[i].job === null), nobodyWorks = my.jobs.every(job => job.startAt === null || job.doneAt !== null);
    const free = idle.length ? idle : nobodyWorks ? all.filter(i => waits(my, my.helpers[i])) : [],
      open = my.jobs.map((_, j) => j).filter(j => isOpen(my, my.jobs[j]) && free.some(i => my.helpers[i].job !== j));
    if (!free.length || !open.length) return null;
    const half = open.find(j => my.jobs[j].helpers.length), notThere = j => free.filter(i => my.helpers[i].job !== j);      // half: somebody waits for a second pair of hands
    if (half !== undefined) return { i: notThere(half).find(i => my.helpers[i].likes === my.jobs[half].what) ?? notThere(half)[0], j: half };
    for (const j of open) for (const i of my.picked === null ? free : [my.picked]) if (my.helpers[i].likes === my.jobs[j].what) return { i, j };
    return { i: my.picked ?? free.find(i => my.helpers[i].isNew) ?? free[0], j: open[0] };
  }

  // Where they stand: in their row, or beside the thing where they wait.
  const placeToTap = (room, plan, i) => room.my.helpers[i].job === null ? homeOf(room.box, room.my, plan, i) : whereIs(room, i, plan);

  // With keys a yellow ring walks along: over the helpers, and when you picked one, over the things.
  // It never stands on the button Back: half an evening is not saved, and who presses arrow, jump, arrow, jump would be at home before they know it. The key Escape opens the page with My room.
  // Is nobody free, or nothing left to give away? Then there is no ring at all, and the arrows do nothing.
  function ringLine(my) {
    if (allGiven(my)) return [];
    const helpers = my.helpers.map((_, i) => i).filter(i => isFree(my, my.helpers[i])).map(i => "helper " + i);
    const things = my.jobs.map((_, j) => j).filter(j => my.jobs[j].startAt === null).map(j => "thing " + j);
    return my.picked === null ? helpers : things;
  }
  function ringNow(my) {
    const all = ringLine(my), pair = all.includes(my.ring) ? null : goodPair(my);
    if (pair) return my.picked === null ? "helper " + pair.i : "thing " + pair.j;
    return all.includes(my.ring) ? my.ring : all[0] || "";
  }
  function pressKey(room, name) {
    const { my } = room, all = ringLine(my), now = ringNow(my), [what, number] = now.split(" ");
    if (room.time < DOUBLE) return;
    if (isBusy(my)) { if (name === "jump") hurry(room); return; }
    if (allGiven(my)) { if (name === "jump") { lastOnesWork(room, {}); hurry(room); } return; }
    if (!all.length) return;                               // everybody works right now
    if (name === "left" || name === "right") { my.ring = all[(all.indexOf(now) + (name === "left" ? -1 : 1) + all.length) % all.length]; return; }
    if (name === "spin") { my.ring = my.picked === null ? "" : "helper " + my.picked; my.picked = null; return; }
    if (name !== "jump" || !now) return;
    touched(room);
    my.ring = "";
    if (what === "helper") pick(room, Number(number)); else send(room, my.picked, Number(number));
  }

  addHand("weekHelp", {
    quietIsRight: true,                                    // the room waits for ever
    down: (room, beat, x, y) => fingerDown(room, x, y),
    slide,
    tap: (room, beat, x, y) => fingerUp(room, x, y, false),
    up: (room, beat, x, y) => fingerUp(room, x, y, true),
    key: (room, beat, name) => pressKey(room, name),
    step,
    end: endOfHelping,
    hint: drawTheWay,
    // For the test tools: the best helper for the next thing.
    play(room) {
      const { my } = room, plan = layout(room.box, my), pair = isBusy(my) ? null : goodPair(my);
      if (!pair) return [["wait", 0.4]];
      const from = placeToTap(room, plan, pair.i), to = middleOf(room.box, my, plan, pair.j);
      return [["wait", 0.35], ["tap", from.x, from.y - 40 * from.size], ["wait", 0.35], ["tap", to.x, to.y], ["wait", 0.35]];
    }
  });


  // ==========================================================
  //  6. THE THINGS
  //  Every painter begins at the middle of its lower edge. c makes a color gray while the thing has to wait.
  // ==========================================================

  const THINGS = {
    // A box from the move, with tape on it.
    carry(brush, { c }) {
      inked(brush, () => polygon(brush, [-40, -56, 40, -56, 44, 0, -44, 0]), c(CARDBOARD), 4.5, INK);
      inked(brush, () => polygon(brush, [-40, -56, 40, -56, 34, -70, -34, -70]), c(lighter(CARDBOARD, 0.25)), 4.5, INK);
      polygonOf(brush, [-9, -70, 9, -70, 10, -30, 4, -34, -2, -30, -10, -34], c("#f1e2c0"));
      line(brush, -30, -14, -12, -14, 4, c(darker(CARDBOARD, 0.35)));
      line(brush, -30, -23, -18, -23, 4, c(darker(CARDBOARD, 0.35)));
    },
    // The table for the pot. On the floor its legs are in the air.
    table(brush, { c, wide }) {
      const half = wide / 2 - 8;
      for (const x of [-half + 10, half - 10]) { line(brush, x, 0, x * 0.94, -52, 14, INK); line(brush, x, -3, x * 0.94, -52, 7, c(darker(WOOD, 0.2))); }
      line(brush, -half + 14, -20, half - 14, -20, 11, INK);
      line(brush, -half + 14, -20, half - 14, -20, 4.5, c(darker(WOOD, 0.2)));
      inked(brush, () => roundBox(brush, -half - 6, -64, half * 2 + 12, 16, 5), c(WOOD), 4.5, INK);
      line(brush, -half + 4, -59, half - 20, -59, 3, c(lighter(WOOD, 0.3)));
    },
    // A long roll: the floor of the studio, for two.
    roll(brush, { c, wide }) {
      const half = wide / 2;
      inked(brush, () => roundBox(brush, -half, -36, wide - 12, 36, 10), c("#4c86c6"), 4.5, INK);
      line(brush, -half + 12, -27, half - 34, -27, 4, c("#8fb8e2"));
      for (const x of [-half + 34, half - 52]) fill(brush, x, -34, 9, 32, c(CREAM));
      inked(brush, () => oval(brush, half - 14, -18, 13, 18), c("#dbe9f7"), 4.5, INK);
      brush.beginPath();
      oval(brush, half - 14, -18, 6, 9);
      brush.lineWidth = 3;
      brush.strokeStyle = c("#4c86c6");
      brush.stroke();
    },
    // Socks and mats, all in one heap. Then a neat stack.
    tidy(brush, { c, done, fly = 0 }) { if (done > 0.5) paintStack(brush, c); else paintHeap(brush, c, fly); },
    // Paper flags: a heap on the floor, or a string between two hands, or over a window.
    decorate(brush, { c, wide, hung, t, tint }) { if (hung) paintFlags(brush, wide, c, t, tint); else paintFlagHeap(brush, wide, c, tint); },
    // A pot with nothing in it. On the table it steams.
    cook(brush, { c, done, t = 0, lid = 0 }) {
      if (done >= 1) paintSteam(brush, t);
      for (const side of [-1, 1]) inked(brush, () => roundBox(brush, side * 38 - 9, -40, 18, 11, 5), c("#5d6c82"), 4, INK);
      inked(brush, () => {
        brush.moveTo(-34, -50); brush.lineTo(34, -50); brush.lineTo(31, -7); brush.quadraticCurveTo(30, 0, 22, 0); brush.lineTo(-22, 0);
        brush.quadraticCurveTo(-30, 0, -31, -7); brush.closePath();
      }, c("#8fa3b8"), 4.5, INK);
      line(brush, -22, -40, -20, -12, 5, c("#c3d0dd"));
      brush.save();
      brush.translate(lid * 10, -52 - Math.abs(lid) * 16);
      brush.rotate(lid * 0.4);
      inked(brush, () => { brush.moveTo(-38, 0); brush.quadraticCurveTo(0, -20, 38, 0); brush.closePath(); }, c("#a9bacb"), 4.5, INK);
      inked(brush, () => circle(brush, 0, -13, 5.5), c("#e4572e"), 3.5, INK);
      brush.restore();
    },
    // The speaker. front: do you see its face?
    music(brush, { c, front }) {
      inked(brush, () => roundBox(brush, -42, -74, 84, 74, 9), c(front ? "#4a3d6b" : "#6d6178"), 4.5, INK);
      if (!front) {
        for (let i = 0; i < 4; i++) line(brush, -20, -56 + i * 7, 20, -56 + i * 7, 3, c("#4b4158"));
        line(brush, 4, -20, 30, -4, 4.5, INK);
        return;
      }
      for (const [x, y, r] of [[-15, -32, 21], [24, -52, 10], [24, -24, 10]]) {
        inked(brush, () => circle(brush, x, y, r), c("#f2f0ea"), 4, INK);
        inked(brush, () => circle(brush, x, y, r * 0.45), c("#e0457b"), 3, INK);
      }
    }
  };

  function polygonOf(brush, points, color) { brush.beginPath(); polygon(brush, points); brush.fillStyle = color; brush.fill(); }

  function paintHeap(brush, c, fly) {
    for (const [x, y, wide, turn, color] of [[-20, -9, 62, -0.12, 0], [18, -12, 58, 0.2, 2], [-6, -25, 56, -0.28, 4], [12, -38, 44, 0.34, 1]]) {
      brush.save();
      brush.translate(x, y - fly * (20 - y) * 0.7);
      brush.rotate(turn * (1 + fly * 3));
      inked(brush, () => roundBox(brush, -wide / 2, -8, wide, 16, 7), c(PAPERS[color]), 4, INK);
      brush.restore();
    }
    paintSock(brush, -34, -30 - fly * 54, -0.6 - fly * 3, c("#fff8ea"), c("#e4572e"));
    paintSock(brush, 32, -52 - fly * 70, 0.7 + fly * 4, c("#fff8ea"), c("#17a59b"));
  }
  function paintSock(brush, x, y, turn, color, stripes) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    inked(brush, () => {
      brush.moveTo(-7, -18); brush.lineTo(7, -18); brush.lineTo(7, 2); brush.lineTo(18, 8); brush.quadraticCurveTo(22, 17, 12, 17);
      brush.lineTo(-2, 15); brush.quadraticCurveTo(-8, 12, -7, 4); brush.closePath();
    }, color, 4, INK);
    fill(brush, -5.5, -13, 11, 5, stripes);
    fill(brush, -5.5, -4, 11, 4, stripes);
    brush.restore();
  }
  function paintStack(brush, c) {
    [0, 2, 4, 1].forEach((color, i) => inked(brush, () => roundBox(brush, -30, -17 - i * 16, 60, 17, 6), c(PAPERS[color]), 4, INK));
    inked(brush, () => roundBox(brush, -15, -76, 30, 13, 6), c("#fff8ea"), 4, INK);      // the socks, two and two
    fill(brush, -5, -74, 6, 9, c("#e4572e"));
  }

  function paintFlagHeap(brush, wide, c, tint = 0) {
    const many = Math.round(wide / 17);
    for (let i = 0; i < many; i++) {
      brush.save();
      brush.translate((i + 0.5) / many * wide * 0.86 - wide * 0.43, -14 - hash(i, 5) * 26 * (1 - Math.abs(i / (many - 1) - 0.5)));
      brush.rotate((hash(i, 8) - 0.5) * 2.2);
      inked(brush, () => polygon(brush, [-14, -10, 14, -10, 0, 16]), c(PAPERS[(i + tint) % 5]), 3.5, INK);
      brush.restore();
    }
    brush.beginPath();
    brush.moveTo(-wide * 0.46, -4);
    brush.bezierCurveTo(-wide * 0.2, -46, wide * 0.05, 16, wide * 0.16, -24);
    brush.quadraticCurveTo(wide * 0.3, -50, wide * 0.47, -4);
    brush.lineWidth = 4;
    brush.strokeStyle = INK;
    brush.stroke();
  }
  // Here 0, 0 is the middle between the two ends of the string. tint: with which color it begins.
  function paintFlags(brush, wide, c, t = 0, tint = 0) {
    const many = Math.max(3, Math.round(wide / 34)), sag = Math.min(24, wide * 0.13), at = part => ({ x: (part - 0.5) * wide, y: Math.sin(part * Math.PI) * sag });
    brush.beginPath();
    for (let i = 0; i <= 12; i++) { const { x, y } = at(i / 12); if (i) brush.lineTo(x, y); else brush.moveTo(x, y); }
    brush.lineWidth = 4;
    brush.strokeStyle = INK;
    brush.stroke();
    const half = Math.min(13, wide / many * 0.4);
    for (let i = 0; i < many; i++) {
      const { x, y } = at((i + 0.5) / many);
      brush.save();
      brush.translate(x, y);
      brush.rotate(swing(t * 2 + i, 0.1));
      inked(brush, () => polygon(brush, [-half, 0, half, 0, half, half * 1.7, 0, half * 1.15, -half, half * 1.7]), c(PAPERS[(i + tint) % 5]), 3.2, INK);
      brush.restore();
    }
  }

  function paintSteam(brush, t) {
    brush.lineCap = "round";
    for (const x of [-14, 6, 24]) {
      const up = calmMotion ? 0.5 : (t * 0.5 + x * 0.05) % 1;
      brush.save();
      brush.globalAlpha *= Math.sin(up * Math.PI) * 0.9;
      brush.beginPath();
      brush.moveTo(x, -64 - up * 22);
      brush.quadraticCurveTo(x + 9, -74 - up * 22, x, -84 - up * 22);
      brush.quadraticCurveTo(x - 8, -92 - up * 22, x, -100 - up * 22);
      brush.lineWidth = 7;
      brush.strokeStyle = "#ffffff";
      brush.stroke();
      brush.restore();
    }
  }

  function paintNote(brush, x, y, size, color) {
    for (const [more, tint] of [[size * 0.32, INK], [0, color]]) {
      line(brush, x + size * 0.3, y, x + size * 0.3, y - size, size * 0.16 + more, tint);
      line(brush, x + size * 0.3, y - size, x + size * 0.75, y - size * 0.72, size * 0.2 + more, tint);
      brush.beginPath();
      oval(brush, x, y, size * 0.34 + more / 2, size * 0.26 + more / 2);
      brush.fillStyle = tint;
      brush.fill();
    }
  }

  // Every string of flags begins with another color.
  const DASHES = [9, 8];
  const tintOf = (jobs, j) => jobs.slice(0, j).filter(job => job.what === "decorate").length * 2;

  // Paints thing number j where it is now. Has it to wait? Then it is pale, and its line is only dashes: not yet!
  function drawThing(brush, room, j, at, t) {
    const { my } = room, job = my.jobs[j], gray = isGray(my, job) && !at.carried, c = gray ? color => mix(color, GRAY, 0.76) : color => color;
    if (job.what === "greet") return;
    brush.save();
    brush.translate(at.x, at.y);
    brush.scale(at.size, at.size);
    if (at.turn) { brush.translate(0, -HIGH * 0.4); brush.rotate(at.turn); brush.translate(0, HIGH * 0.4); }
    if (job.what === "music") brush.scale(at.thin || 1, 1);
    if (gray) brush.setLineDash(DASHES);
    THINGS[job.look](brush, { c, t, tint: tintOf(my.jobs, j), wide: at.wide || wideOf(job), done: at.done, hung: at.hung, front: at.front, fly: at.fly, lid: at.lid });
    brush.restore();
  }


  // ==========================================================
  //  7. THE PEOPLE, AND WHAT THEY DO WITH THE THINGS
  // ==========================================================

  // A place is kept as parts of the picture, because the phone may turn.
  const keepPlace = (area, { x, y }) => ({ across: (x - area.left) / area.wide, down: (y - area.top) / area.tall });
  const placeAgain = (area, { across, down }) => ({ x: area.left + across * area.wide, y: area.top + down * area.tall });

  // The way of a helper: first straight up to the lane, so nobody walks through the others in the row. Then to the thing. Home again it is the other way around.
  function alongTheLane(a, b, lane, part) {
    const corners = [a, ...(a.y > lane + 4 ? [{ x: a.x, y: lane }] : []), ...(b.y > lane + 4 ? [{ x: b.x, y: lane }] : []), b],
      legs = corners.slice(1).map((to, i) => Math.hypot(to.x - corners[i].x, to.y - corners[i].y));
    let far = part * legs.reduce((sum, leg) => sum + leg, 0), i = 0;
    while (i < legs.length - 1 && far > legs[i]) far -= legs[i++];
    const p = limit(far / (legs[i] || 1));
    return { x: between(corners[i].x, corners[i + 1].x, p), y: between(corners[i].y, corners[i + 1].y, p) };
  }

  // How far a job is: 0 when they begin to work on it, 1 when it is done.
  const workPart = (job, time) => job.doneAt !== null ? 1 : job.startAt === null ? 0 : limit((time - job.startAt - GO) / (job.long - GO));

  // Everything about one job right now: where the thing is, and where its people stand.
  //   over their heads (a table, and a box if you like boxes)        pushed over the floor (a box, if you do not)        between two people (two)
  //   done where it is, and then it hops to the wall (tidy, music)   carried under the window, and up it goes (decorate)  held in front of you (cook)
  function jobNow(room, plan, j) {
    const { my, box: area, time } = room, job = my.jobs[j], from = plan.things[j], to = spotNow(room, j), q = workPart(job, time), size = plan.size;
    if (job.what === "greet") return atTheDoor(area, job, q, time);
    if (job.doneAt !== null) return { thing: { ...to, done: 1, hung: true, front: true, turn: 0 }, people: [] };      // finish() asks once more before that: from here they run home
    return lifted(WORK[wayToWork(job)]({ area, job, from, to, q, size, time, floor: loft().places(area).foot + 24 }), helloHop(job, time));
  }
  // Which way do they do it? The names are those in WORK.
  function wayToWork(job) {
    if (job.hands > 1 && job.what === "carry") return "two";
    if (job.look === "carry" && job.clumsy) return "push";
    return { carry: "over", table: "over", roll: "over", tidy: "tidy", music: "music", decorate: "decorate", cook: "cook" }[job.look];
  }
  // Everybody and the thing, so many steps higher.
  function lifted(now, up) {
    if (!up) return now;
    const higher = one => ({ ...one, y: one.y - up });
    return { ...now, thing: higher(now.thing), people: now.people.map(higher) };
  }

  // Somebody who does not like to carry walks in curves. go: 0 at the start, 1 when they are there.
  const curves = (job, go) => job.clumsy ? Math.sin(go * Math.PI * 3) * 26 * Math.sin(go * Math.PI) : 0;

  const WORK = {
    // Two people carry it between them, as high as their hips. So you see both faces.
    two({ area, job, from, to, q, size, time, floor }) {
      const go = smooth((q - 0.16) / 0.64), up = smooth(q / 0.12), down = smooth((q - 0.82) / 0.12);
      const big = between(from.size, to.size, go), isTable = job.look === "table";
      const feet = { x: between(from.x, to.x, go) + curves(job, go), y: between(from.y, floor, go) };
      const turn = q > 0.02 && q < 0.86 ? swing(time * 7, job.clumsy ? 0.12 : 0.03) : 0;
      const apart = wideOf(job) * big * 0.5 + 15 * size;                  // one at each end
      return {
        thing: { x: feet.x, y: between(feet.y - up * (isTable ? 12 : 40) * size, to.y, down), size: big, done: go, turn: turn + (isTable ? Math.PI * (1 - up) : 0), carried: true },
        people: [-1, 1].map(side => ({ x: Math.max(area.left + 30 * size, Math.min(area.right - 30 * size, feet.x + side * apart)), y: feet.y, pose: q > 0.94 ? "cheer" : "holdBoth", flip: side > 0 }))
      };
    },
    over({ job, from, to, q, size, time, floor }) {
      const go = smooth((q - 0.16) / 0.64), up = smooth(q / 0.14) * size * TALL * 1.04, down = smooth((q - 0.82) / 0.12);
      const big = between(from.size, to.size, go);
      const feet = { x: between(from.x, to.x, go) + curves(job, go), y: between(from.y, floor, go) };
      const turn = q > 0.02 && q < 0.86 ? swing(time * 7, job.clumsy ? 0.2 : 0.03) : 0;
      return {
        thing: { x: feet.x, y: between(feet.y - up, to.y, down), size: big, done: go, turn: turn + (job.look === "table" ? Math.PI * (1 - down) : 0), carried: true },
        people: [{ ...feet, pose: q > 0.06 ? "cheer" : "foldDown" }]
      };
    },
    push({ job, from, to, q, size, time, floor }) {
      const slip = calmMotion ? 0 : Math.sin(q * 34) * 0.045 * Math.sin(limit(q / 0.86) * Math.PI);
      const go = limit(q / 0.86 + slip), hop = smooth((q - 0.86) / 0.1);
      const big = between(from.size, to.size, go), side = to.x < from.x ? 1 : -1;
      const at = { x: between(from.x, to.x, go), y: between(from.y, floor - 8, go) };
      return {
        thing: { x: at.x, y: between(at.y, to.y, hop) - Math.sin(hop * Math.PI) * 26, size: big, done: go, turn: q > 0.02 && q < 0.86 ? swing(q * 60, 0.09) : 0, carried: true },
        people: [{ x: at.x + side * (wideOf(job) * big * 0.5 + 26 * size), y: at.y + 4, pose: q > 0.9 ? "cheer" : "lean", flip: side > 0 }],
        infront: true
      };
    },
    tidy({ job, from, to, q, size, time }) {
      const done = job.clumsy ? 0.7 : 0.45, again = job.clumsy ? 3 : 1;      // whoever does not like it throws it all up three times
      const neat = q > done, hop = smooth((q - 0.78) / 0.18), right = -job.side;
      const fly = neat ? 0 : Math.max(0, Math.sin(limit(q / done) * Math.PI * again)) * (calmMotion ? 0.3 : 1);
      return {
        thing: { x: between(from.x, to.x, hop), y: between(from.y, to.y, hop) - Math.sin(hop * Math.PI) * 60, size: between(from.size, to.size, hop),
          done: neat ? 1 : 0, fly, turn: swing(time * 12, neat ? 0 : 0.06), carried: true },
        people: [{ x: from.x - right * (50 * from.size + 22 * size), y: from.y + 4, pose: q > 0.76 ? "cheer" : fly > 0.55 ? "reachUp" : "foldDown", flip: right < 0 }],
        infront: true
      };
    },
    music({ job, from, to, q, size, time }) {
      const turns = job.clumsy ? 5 : 1, angle = smooth((q - 0.12) / (job.clumsy ? 0.62 : 0.34)) * Math.PI * turns;
      const face = calmMotion ? (q > 0.4 ? -1 : 1) : Math.cos(angle);      // under 0 you see the front
      const hop = smooth((q - 0.78) / 0.18), right = -job.side;
      return {
        thing: { x: between(from.x, to.x, hop), y: between(from.y, to.y, hop) - Math.sin(hop * Math.PI) * 60, size: between(from.size, to.size, hop),
          thin: Math.max(0.12, Math.abs(face)), front: face < 0, turn: 0, carried: true },
        people: [{ x: from.x - right * (36 * from.size + 26 * size), y: from.y + 4, pose: q > 0.86 ? "cheer" : q > (job.clumsy ? 0.72 : 0.42) ? "clap" : "handOut", flip: right < 0 }],
        infront: true
      };
    },
    // First they go and stand under the place where it will hang. Then they reach up, and the string rises from their hands. Two people hold one end each.
    decorate({ area, job, from, to, q, size, time, floor }) {
      const lost = job.clumsy ? 0.45 : 0.04, part = limit((q - lost) / (1 - lost));      // so long they are all tangled up
      const go = smooth(part / 0.4), reach = smooth((part - 0.4) / 0.12), rise = smooth((part - 0.52) / 0.36);
      const tangled = job.clumsy && q < lost, two = job.hands > 1, arms = (tangled ? 54 : 30) * size;
      const feet = { x: between(from.x, to.x, go), y: between(from.y, floor, go) };
      const apart = two ? between(wideOf(job) * from.size * 0.42, to.wide * 0.4, go) : 0;
      const hands = feet.y - size * between(56, TALL * 1.2, reach);
      const pose = tangled ? "turnOut" : part < 0.4 ? "run" : part > 0.92 ? "cheer" : "reachUp";
      const inside = x => Math.max(area.left + arms, Math.min(area.right - arms, x));
      const wide = two ? between(apart * 2, to.wide, rise) : between(between(78 * size, 96 * size, reach), to.wide, rise);
      return {
        thing: { x: feet.x, y: between(hands, to.y, rise), size: 1, wide: tangled ? 62 * size : wide, hung: q > 0.02, turn: tangled ? swing(time * 6, 0.5) : 0, carried: true },
        people: (two ? [-1, 1] : [0]).map(side => ({ x: inside(feet.x + side * apart), y: feet.y, pose, flip: part < 0.4 && to.x < from.x }))
      };
    },
    cook({ job, from, to, q, size, time, floor }) {
      const go = smooth((q - 0.12) / 0.66), up = smooth(q / 0.1), down = smooth((q - 0.8) / 0.12);
      const wobble = job.clumsy ? 1 : 0.15, way = Math.sin(go * Math.PI * 4) * 22 * (job.clumsy ? Math.sin(go * Math.PI) : 0);
      const feet = { x: between(from.x, to.x, go) + way, y: between(from.y, floor, go) };
      const held = Math.min(from.size, size * 0.56);                      // so big is the pot in their arms
      const high = between(from.y, feet.y - 12 * size, up), big = between(from.size, held, up);
      return {
        thing: {
          x: feet.x, y: between(high, to.y, down), size: between(big, to.size, down), done: 0, carried: true,
          turn: swing(time * 9, 0.07 * wobble), lid: swing(time * 11, 0.5 * wobble)
        },
        people: [{ x: feet.x + smooth((q - 0.76) / 0.06) * 52 * size, y: feet.y - 1, pose: down > 0.5 ? "cheer" : "holdBoth" }]      // they step aside, so the pot does not go up in front of their face
      };
    }
  };

  // The door opens a crack. Whoever does not like to wave waves to the wrong side first.
  function atTheDoor(area, job, q, time) {
    const wrong = job.clumsy && q < 0.6 && !calmMotion && Math.sin(q * 30) > 0;
    const at = greeterSpot(area);
    return { thing: { crack: smooth((q - 0.5) / 0.25) }, people: [{ ...at, y: at.y - helloHop(job, time), pose: q > 0.86 ? "cheer" : "wave", flip: wrong }] };
  }

  // Where helper number i is, and what they do. plan: from layout(), so we count it only once in a picture.
  function whereIs(room, i, plan = layout(room.box, room.my)) {
    const { my, box: area, time } = room, helper = my.helpers[i], home = homeOf(area, my, plan, i), { size } = home, held = my.grabs.find(one => one.moved && one.helper === i);
    if (held) return { x: held.finger.x, y: held.finger.y + 14 * size, size, pose: "run", held: true, flip: held.finger.x < home.x };
    if (helper.job === null) {
      const part = helper.from ? quickly((time - helper.backAt) / BACK) : 1, from = part < 1 ? placeAgain(area, helper.from) : home;
      if (part < 1) return { ...alongTheLane(from, home, plan.lane, part), size, pose: "run", runs: true, flip: home.x < from.x };
      return { ...home, pose: my.readyAt !== null ? "cheer" : HABIT[helper.likes].pose, rests: true };
    }
    const job = my.jobs[helper.job], goal = jobNow(room, plan, helper.job).people[helper.seat] || { ...home, pose: "cheer" }, part = quickly((time - helper.sentAt) / GO);
    if (part < 1) { const from = placeAgain(area, helper.from); return { ...alongTheLane(from, goal, plan.lane, part), size, pose: "run", runs: true, flip: goal.x < from.x }; }
    if (job.startAt === null) return { ...goal, size, pose: "wave", y: goal.y - (job.hands > 1 ? 0 : 5) };      // waits for the second one, or for another thing. Then they stand behind this one
    return { ...goal, size };
  }

  // A box that jumps beside somebody goes so far to the right (REACH). Would it land on the arm of whoever stands there, or outside of the picture? Then it jumps in front of them.
  const REACH = 68;
  const isTight = ({ my, box: area }, { x, size }) => area.wide / my.helpers.length < (REACH + 28) * size || x + REACH * size > area.right;

  // What everybody does while nobody needs them. So you can see what they like.
  //   pose   how they stand       paint   what they have with them. s is their size
  const HABIT = {
    carry: { pose: "holdBoth", paint(brush, { x, y }, s, t, who, tight) {                          // a small box jumps up and down beside them, or in front of them (isTight)
      const up = calmMotion ? 0.3 : Math.abs(Math.sin(t * 3.4));
      small(brush, x + (tight ? 14 : 32 + up * 11) * s, y - (tight ? 26 + up * 16 : 34 + up * 34) * s, 0.36 * s, swing(t * 3.4, tight ? 0.2 : 0.5), "carry");
    } },
    tidy: { pose: "hold", paint(brush, { x, y }, s, t) {                                          // a broom sweeps the air
      brush.save();
      brush.translate(x + 22 * s, y - 44 * s);
      brush.rotate(-0.3 + swing(t * 4, 0.28));
      line(brush, 0, -24 * s, 0, 28 * s, 8 * s, INK);
      line(brush, 0, -24 * s, 0, 28 * s, 4 * s, "#e8b020");
      inked(brush, () => polygon(brush, [-7 * s, 25 * s, 7 * s, 25 * s, 13 * s, 42 * s, -13 * s, 42 * s]), "#e0457b", 3 * s, INK);
      brush.restore();
    } },
    decorate: { pose: "showFlags", paint(brush, at, s, t, who) {                                  // a short string of flags between both hands, in front of them
      const [a, b] = bothHands(who, at, s);
      brush.save();
      brush.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      brush.scale(s * 0.62, s * 0.62);
      paintFlags(brush, Math.abs(b.x - a.x) / s / 0.62, color => color, t);
      brush.restore();
    } },
    cook: { pose: "holdBoth", paint(brush, { x, y }, s, t) {                                      // they stir a pot, and it is empty
      const turn = calmMotion ? 0.4 : Math.sin(t * 3.6);
      line(brush, x + 7 * s, y - 32 * s, x + (7 + turn * 9) * s, y - 54 * s, 7 * s, INK);
      line(brush, x + 7 * s, y - 32 * s, x + (7 + turn * 9) * s, y - 54 * s, 3.4 * s, "#e8b57c");
      brush.save();
      brush.translate(x + 6 * s, y - 17 * s);
      brush.scale(s * 0.46, s * 0.46);
      inked(brush, () => roundBox(brush, -34, -44, 68, 44, 9), "#8fa3b8", 6, INK);
      inked(brush, () => roundBox(brush, -40, -50, 80, 10, 5), "#c3d0dd", 5, INK);
      brush.restore();
    } },
    music: { pose: "clap", paint(brush, { x, y }, s, t, who, tight) {                                         // a beat, and notes that fly away
      for (const n of [0, 1]) {
        const up = calmMotion ? 0.4 + n * 0.3 : (t * 0.6 + n * 0.5) % 1;
        brush.save();
        brush.globalAlpha *= Math.min(1, Math.sin(up * Math.PI) * 1.6);
        paintNote(brush, x + ((tight ? n * 26 - 13 : 29 + n * 9) + swing(t * 3 + n, 3)) * s, y - ((tight ? 112 : 40) + up * (tight ? 26 : 44)) * s, 13 * s, n ? "#17a59b" : "#e0457b");
        brush.restore();
      }
    } },
    greet: { pose: "wave", paint() {} },
    new: { pose: "showFlags", paint(brush, at, s, t, who) {                                       // nobody knows yet what they like. So they hold up a sign: "Me?"
      const [a, b] = bothHands(who, at, s), letters = Math.max(px(17), 24 * s), wide = Math.max(letters * 2.4, b.x - a.x), tall = letters * 1.6;
      brush.save();
      brush.translate((a.x + b.x) / 2, (a.y + b.y) / 2 - 4 * s + tall / 2);                        // its upper edge is where the hands are, so it never lies on the chin
      brush.rotate(swing(t * 2.2, 0.05));
      inked(brush, () => roundBox(brush, -wide / 2, -tall / 2, wide, tall, 7), CREAM, 4, INK);
      brush.font = "bold " + letters + "px " + LETTERS;
      brush.textAlign = "center";
      brush.textBaseline = "middle";
      brush.fillStyle = INK;
      brush.fillText(SAY.me, 0, 1);
      brush.restore();
    } }
  };
  const bothHands = (who, { x, y }, size) => [-1, 1].map(reach => handSpot(who, "showFlags", x, y, { size, reach }));
  // Both hands in front of the chest, one on each side. Over the head the flags would hang in the things on the floor behind.
  People.addPose("showFlags", t => {
    const up = calmMotion ? 0 : Math.sin(t * 2.2) * 1.5;
    return { ...People.jointsOf("stand", t), handL: [-27, -52 - up], handR: [27, -52 - up], elbowL: [-21, -41], elbowR: [21, -41] };
  });
  function small(brush, x, y, size, turn, what) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    THINGS[what](brush, { c: color => color });
    brush.restore();
  }

  // You stand beside the door, where weekdoors.js opens it with you.
  function drawYou(brush, room, t) {
    const { x, y, size } = Weeks.show.besideDoor(room.box, 1), { my } = room, glad = my.readyAt !== null || my.jobs.some(job => job.doneAt !== null && room.time - job.doneAt < 0.8);
    drawPerson(brush, "you", glad ? "cheer" : "stand", x, y, t, { size, flip: true });
  }


  // ==========================================================
  //  8. THE WHOLE PICTURE, AND THE ROOM
  // ==========================================================

  // The sun behind the windows. It sinks behind the roofs, and the sky gets gold and then violet.
  function drawSun(brush, room, part) {
    const { box: area } = room;
    windowsOf(area).forEach(({ x, y, wide, tall }, i) => {
      const left = x - wide / 2, high = wide * 0.19;
      brush.save();
      brush.beginPath();
      brush.rect(left, y, wide, tall);
      brush.clip();
      fill(brush, left, y, wide, tall, "rgba(255, 186, 96, " + 0.5 * smooth(part / 0.7) + ")");
      fill(brush, left, y, wide, tall, "rgba(86, 62, 140, " + 0.72 * smooth((part - 0.62) / 0.38) + ")");
      if (i === 0) {
        const sunY = between(y + high * 1.3, y + tall * 0.86 + high, part);
        glow(brush, x, sunY, high * 2.6, "255, 226, 140", 0.85);
        inked(brush, () => circle(brush, x, sunY, high), "#ffdf6b", 4, "#f0a63a");
      }
      paintRoofs(brush, x, y, wide, tall, smooth((part - 0.5) / 0.5));
      brush.restore();
      for (let n = 1; n < 3; n++) { fill(brush, left + wide * n / 3 - 2, y, 4, tall, "#5b4048"); fill(brush, left, y + tall * n / 3 - 2, wide, 4, "#5b4048"); }
      brush.lineWidth = 7;
      brush.strokeStyle = "#5b4048";
      brush.strokeRect(left, y, wide, tall);
    });
  }
  // The same roofs as in paintMorningWindow of lamp-nextpage.js. In the evening their windows shine.
  function paintRoofs(brush, x, y, wide, tall, dark) {
    for (let i = 0; i < 8; i++) {
      const w = wide / 5, up = tall * (0.16 + hash(i + x, 5) * 0.24), left = x - wide / 2 + i * w * 0.72;
      fill(brush, left - 6, y + tall - up, w, up, mix(i % 2 ? "#c79c9f" : "#b58c9c", "#54406e", Math.round(dark * 8) / 10));
      fill(brush, left, y + tall - up + 8, w * 0.2, 7, dark > 0.5 ? "#ffd86b" : "#ffe9b8");
    }
  }

  // How far down is the sun right now? After the work it goes on until it is evening. So it never comes back when the doors open.
  function skyNow(room) {
    const { my, time } = room;
    if (isHelping(room)) return sunPart(room);
    if (my.sky === undefined) return 1;                    // your class is over: it is evening for a long time already
    const part = between(my.sky, 1, smooth((time - my.show.openAt) / SKY_LONG));
    return calmMotion ? Math.ceil(part * SUN_STEPS) / SUN_STEPS : part;
  }

  // A helper opened the doors a crack, and warm light comes in. weekdoors.js paints the leaves: it asks for my.crack.
  function drawCrackLight(brush, room) {
    const { door, foot } = loft().places(room.box), { crack = 0, show } = room.my, open = show ? smooth((room.time - show.openAt) / 0.6) : 0, part = crack * (1 - open);
    if (part > 0) glow(brush, door.x, foot - door.tall * 0.4, 90 * part, "255, 236, 170", 0.8 * part);
  }

  // Where a thing begins, in its middle. For the ring, and for your thumb.
  function middleOf(area, my, plan, j) {
    const at = plan.things[j], { door, foot } = loft().places(area);
    return at ? { x: at.x, y: at.y - 30 * at.size, floor: at.y, wide: wideOf(my.jobs[j]) * at.size } : { x: door.x - door.wide * 0.1, y: foot - door.tall * 0.4, floor: foot + 10, wide: door.wide };
  }

  // All rings lie on the floor, so no ring is ever on a face.
  function drawFloorRing(brush, x, y, wide, t) {
    const grow = calmMotion ? 1 : 1 + Math.sin(t * 5) * 0.05;
    for (const [color, edge] of [[INK, 13], [YELLOW, 7]]) { brush.beginPath(); oval(brush, x, y, wide * grow, wide * 0.3 * grow); brush.lineWidth = edge; brush.strokeStyle = color; brush.stroke(); }
  }

  function drawRings(brush, room, plan, t) {
    const { my, box: area } = room, ring = room.byKeys && !isBusy(my) ? ringNow(my).split(" ") : [];
    const helper = ring[0] === "helper" ? Number(ring[1]) : my.picked, thing = ring[0] === "thing" ? Number(ring[1]) : my.wanted;
    if (helper !== null && !isCarrying(my)) { const at = whereIs(room, helper, plan); drawFloorRing(brush, at.x, at.y - 2, 38 * at.size, t); }
    if (thing !== null) { const at = middleOf(area, my, plan, thing); drawFloorRing(brush, at.x, at.floor - 4, at.wide * 0.5 + 16, t); }
    if (my.hintRing && room.time - my.hintRing.at < 0.1) drawFloorRing(brush, my.hintRing.x, my.hintRing.y, my.hintRing.wide, t);
  }

  // A thing for two has two pairs of footprints in front of it.
  function drawFootprints(brush, room, plan, j) {
    const { my } = room, job = my.jobs[j], people = jobNow(room, plan, j).people;
    if (job.hands < 2 || job.startAt !== null) return;
    people.forEach(({ x, y }) => { for (const side of [-1, 1]) inked(brush, () => oval(brush, x + side * 9 * plan.size, y + 9, 6.5 * plan.size, 4 * plan.size), isGray(my, job) ? "#d9d0c4" : "#fffaf0", 3, INK); });
  }

  // The thing on the floor, before somebody works on it. It wobbles a little: it does not belong there.
  function onTheFloor(room, plan, j, t) {
    const { my, time } = room, job = my.jobs[j], at = plan.things[j], ago = time - job.hopAt;
    const hop = ago < 0.7 && !calmMotion ? Math.abs(Math.sin(ago / 0.7 * Math.PI * 2)) * 30 : 0;
    const calls = my.picked !== null && isOpen(my, job) && !calmMotion;      // somebody is picked: I am free!
    const call = calls ? 1 + Math.max(0, Math.sin(t * 6)) * 0.06 : 1;
    return { ...at, y: at.y - hop, size: at.size * call, done: 0, turn: swing(t * 2.6 + j * 1.7, 0.045) + (job.look === "table" ? Math.PI : 0) };
  }

  // Somebody bends over a heap, or pushes something? Then they are painted so many steps later. So the box beside it does not lie over their face.
  const BENDS = 12;
  const bendsNow = (room, plan, { job }) => job !== null && room.my.jobs[job].startAt !== null && jobNow(room, plan, job).infront ? BENDS : 0;

  // Everybody and everything, from the wall to your feet.
  function drawAll(brush, room, plan, t) {
    const { my, box: area } = room, list = [];
    my.jobs.forEach((job, j) => {
      if (my.pushed.includes(job) || job.what === "greet" || job.doneAt !== null) return;      // what is done is painted with the wall: Weeks.readyThings
      if (job.startAt !== null && room.time - job.startAt > GO) {
        const { thing, people, infront } = jobNow(room, plan, j), high = people.map(one => one.y);      // infront: these people bend over it, so you see their face
        return list.push({ y: infront ? Math.min(...high) - 0.5 : Math.max(...high) + 0.5,
          draw: () => { if (job.what === "music") drawBeat(brush, thing, room.time); drawThing(brush, room, j, thing, t); } });
      }
      drawFootprints(brush, room, plan, j);
      list.push({ y: plan.things[j].y - 1, draw: () => drawThing(brush, room, j, onTheFloor(room, plan, j, t), t) });
    });
    list.push({ y: Weeks.show.besideDoor(area, 1).y, draw: () => drawYou(brush, room, t) });
    my.helpers.forEach((helper, i) => { const at = helperNow(room, plan, i, t); list.push({ y: at.held ? 99999 : at.y + bendsNow(room, plan, helper), draw: () => drawHelper(brush, room, i, at, t) }); });
    list.sort((a, b) => a.y - b.y).forEach(one => one.draw());
  }

  // The speaker plays as soon as you see its face.
  function drawBeat(brush, { x, y, size, front }, time) { if (front) for (const n of [0, 1]) paintNote(brush, x + (40 + n * 14) * size, y - (50 + (calmMotion ? n * 20 : (time * 40 + n * 30) % 60)) * size, 15 * size, PAPERS[n * 2]); }

  // In the last push everybody hops on the spot. When the room is ready, they run to get their mats.
  function helperNow(room, plan, i, t) {
    const { my, time, box: area } = room, at = whereIs(room, i, plan), off = my.readyAt === null ? 0 : (time - my.readyAt - READY + RUN_OFF) / RUN_OFF;
    if (off > 0 && !calmMotion) { const left = at.x < area.middle; return { ...at, x: at.x + (left ? -1 : 1) * off * off * area.wide * 0.75, pose: "run", flip: left, rests: false }; }
    if (my.pushAt !== null && at.rests) return { ...at, pose: "cheer", y: at.y - Math.abs(swing(time * 11 + i, 10)), x: at.x + swing(time * 7 + i * 2, 12), rests: false };
    if (my.readyAt !== null) return { ...at, pose: "cheer", y: at.y - Math.max(0, swing(t * 7 + i * 1.3, 12)), rests: false };
    return my.picked === i && !at.held ? { ...at, y: at.y - Math.abs(swing(t * 6, 9)) } : at;
  }

  function drawHelper(brush, room, i, at, t) {
    const helper = room.my.helpers[i], habit = HABIT[helper.likes];
    drawPerson(brush, helper.who, at.pose, at.x, at.y, t + i * 1.7, { size: at.size, flip: Boolean(at.flip) });
    if (at.rests) habit.paint(brush, at, at.size, t + i * 0.9, helper.who, isTight(room, at));
    if (room.time - helper.gladAt < 0.9 && room.my.readyAt === null) drawStars(brush, at, room.time - helper.gladAt);
    if (room.time - helper.heartAt < HEART) drawHeart(brush, room.box, at, room.time - helper.heartAt);
  }

  // They like this! A heart pops up beside their head and goes along with them.
  const HEART = 1.5;
  function drawHeart(brush, area, { x, y, size, flip }, ago) {
    const pop = calmMotion ? 1 : 1 + 0.35 * Math.sin(limit(ago / 0.3) * Math.PI);
    brush.save();
    brush.globalAlpha *= limit(ago / 0.1) * limit((HEART - ago) / 0.3);
    paintHeart(brush, Math.max(area.left + 30, Math.min(area.right - 30, x + (flip ? 1 : -1) * 34 * size)), y - 112 * size - (calmMotion ? 0 : ago * 8), 13 * size * pop);
    brush.restore();
  }
  function paintHeart(brush, x, y, r) {
    inked(brush, () => {
      brush.moveTo(x, y + r);
      brush.bezierCurveTo(x - r * 2, y - r * 0.3, x - r * 0.9, y - r * 1.5, x, y - r * 0.4);
      brush.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 2, y - r * 0.3, x, y + r);
      brush.closePath();
    }, "#e0457b", 3.5, INK);
  }

  // The room was ready in time. Over everybody who did what they like you see the friend they bring.
  const popsAt = n => 0.35 + n * 0.3;
  function drawFriends(brush, room, plan) {
    const { my, box: area, time } = room, ago = time - my.readyAt;
    friendSpots(area, my, plan).forEach(({ x, y, r }, n) => {
      const comes = calmMotion ? Number(ago > popsAt(n)) : smooth((ago - popsAt(n)) / 0.25), pop = comes * smooth((READY - RUN_OFF + 0.25 - ago) / 0.25);
      if (pop > 0.1) paintFriend(brush, my, my.others[GUESTS + n], x, y, r, pop);
    });
  }
  // Upright they hang high over whoever brings them. Sideways the things at the wall are right up there.
  // So there they hang beside the raised hands, everybody in a gap of their own. Gap number i is to the right of helper number i.
  function friendSpots(area, my, plan) {
    const all = my.bring.map(helper => my.helpers.indexOf(helper)), { size } = plan, home = i => homeOf(area, my, plan, i), r = 33 * size;
    if (area.upright) return all.map(i => ({ x: home(i).x, y: home(i).y - 178 * size, r }));
    const half = area.wide / my.helpers.length / 2, away = Math.min(half, 76 * size), taken = [], sides = {};
    for (const i of [...all].reverse()) {                  // from right to left. The last one has no gap to the right
      sides[i] = i === my.helpers.length - 1 || taken.includes(i) ? -1 : 1;
      taken.push(sides[i] < 0 ? i - 1 : i);
    }
    return all.map(i => ({ x: home(i).x + sides[i] * away, y: home(i).y - 70 * size, r: Math.min(r, half - 38 * size) }));
  }
  // pop: how big it is right now, from 0 to 1. Only the circle grows, like a small window. The face behind it is as big as it will be, so we paint it only once.
  function paintFriend(brush, my, who, x, y, r, pop) {
    const size = r / 33, face = Weeks.show.faceOf(my, who, { pose: "stand", x: 0, y: 0, size }), now = r * pop;
    inked(brush, () => circle(brush, x, y, now), CREAM, 5, INK);
    brush.save();
    brush.beginPath();
    circle(brush, x, y, Math.max(1, now - 2));
    brush.clip();
    if (face) drawPerson(brush, who, "stand", x - face.x, y - face.y + 3 * size, 0, { size });
    brush.restore();
    paintHeart(brush, x + now * 0.8, y + now * 0.7, 10 * size * pop);
  }

  // Three small stars jump up beside whoever is done.
  function drawStars(brush, { x, y, size }, ago) {
    for (const side of [-1, 1]) {
      const far = smooth(ago / 0.5), at = { x: x + side * (30 + far * 26) * size, y: y - (40 + far * 40 - ago * 18) * size };
      brush.save();
      brush.globalAlpha *= limit((0.9 - ago) / 0.3);
      inked(brush, () => star(brush, at.x, at.y, 5, 11 * size, 5 * size), YELLOW, 3, INK);
      brush.restore();
    }
  }

  // The last push: everything that is left jumps onto the heads of those who are free, and from there to its place. With less motion it is one still picture.
  function drawPush(brush, room, plan, t) {
    const { my, box: area, time } = room, part = calmMotion ? 0.5 : (time - my.pushAt) / SCRAMBLE;
    my.pushed.forEach(job => {
      if (job.what === "greet") return;
      const j = my.jobs.indexOf(job), from = plan.things[j], to = spotNow(room, j), who = helperNow(room, plan, job.carrier, t);
      const up = smooth((part - 0.08 - job.high * 0.05) / 0.18);          // up onto the head
      const down = smooth((part - 0.72 - job.high * 0.05) / 0.2);         // and over to its place
      const small = Math.min(from.size, plan.size * 0.5);
      const top = { x: who.x + swing(time * 9 + job.high, 9 * (job.high + 1)), y: who.y - (TALL * who.size + job.high * 62 * small) };
      const mid = { x: between(from.x, top.x, up), y: between(from.y, top.y, up) - Math.sin(up * Math.PI) * 40 };
      drawThing(brush, room, j, {
        x: between(mid.x, to.x, down), y: between(mid.y, to.y, down) - Math.sin(down * Math.PI) * 70,
        size: between(between(from.size, small, up), to.size, down),
        wide: job.what === "decorate" && down > 0 ? between(wideOf(job), to.wide, down) : undefined,
        hung: down > 0, front: down > 0.5, done: down, carried: true,
        turn: swing(time * 10 + j, 0.25 * (1 - down)) + down * (calmMotion ? 0 : Math.PI * 2)
      }, t);
    });
  }

  // ---------- small words beside a head ----------

  // How bad is it when words hide all of this? A face is the worst: that never happens (FACE).
  // The words are soon gone, so they may lie on a thing. But you want to see who says it.
  // A long tail is hard to follow (AWAY, for every step). And over the head of somebody else it looks as if they say it (THEIRS).
  const FACE = 1000, AWAY = 0.6, THEIRS = 120, HIDES = { self: 500, friend: 350, thing: 150 };

  function drawWords(brush, room, plan, t) {
    const { my, box: area, time } = room;
    my.helpers.forEach((helper, i) => {
      const since = helper.didAt ? time - helper.didAt - BACK : 99, words = SAY.did[since < 1.4 ? 0 : 1];
      if (since < 0 || since > 3.2 || isBusy(my) || !whereIs(room, i, plan).rests) return;      // only somebody who stands at home says something
      const key = [area.wide, area.tall, view.scale].join(" "), old = my.words[i];               // "I did that?" and "I did that!" hang in the same spot
      if (!old || old.key !== key) my.words[i] = { key, seen: 1, ...spotForHelper(brush, room, plan, i, words) };
      else if (!old.moved && facesAtWork(room, plan).some(face => isUnder(old, face))) my.words[i] = { key, seen: 0, moved: true, ...spotForHelper(brush, room, plan, i, words) };
      const spot = Object.assign(my.words[i], { lines: words.split("\n") });
      drawWordsAt(brush, room, plan, spot, ["words", i, words, spot.moved, key].join(" "), t);
    });
  }
  // Does somebody run by behind the words? Then the words are see-through for a moment, and you see the face.
  // Does somebody go to work there? Then the words go to another spot, as soon as they are on their way. But only once: after that the words stay where they are, so you can read them.
  const isUnder = (spot, face) => Weeks.show.hidden(spot, face) > 0.1;
  function drawWordsAt(brush, room, plan, spot, name, t) {
    const isBehind = room.my.helpers.some((_, n) => { const face = faceNow(room, plan, n); return face && isUnder(spot, face); });
    spot.seen = between(spot.seen, isBehind ? 0.25 : 1, 0.3);
    if (spot.seen > 0.98) return Weeks.show.bubble(brush, spot, t);
    const { left, top, wide, tall, picture } = pictureOfWords(room, spot, name);
    brush.save();
    brush.globalAlpha *= spot.seen;
    brush.drawImage(picture, left, top + swing(t * 2.4, 2), wide, tall);
    brush.restore();
  }
  // See-through words are one small picture. If not, you would see the lines of the tail through the paper.
  function pictureOfWords(room, spot, name) {
    const { left: x, low, wide: across, tall: high, tip } = spot, air = 8, left = Math.min(x, tip.x) - air, top = Math.min(low - high, tip.y) - air,
      wide = Math.max(x + across, tip.x) + air - left, tall = Math.max(low, tip.y) + air - top;
    return { left, top, wide, tall, picture: room.strip(name, wide, tall, pen => { pen.translate(-left, -top); Weeks.show.bubble(pen, spot, 0); }) };
  }
  // The faces of everybody who works, or runs to their work right now: there they will be in a moment. Beside a heap or a speaker they bend down and get up again, so we ask for all of that.
  const MOVES_THERE = { tidy: ["foldDown", "reachUp", "cheer"], music: ["handOut", "clap", "cheer"] };
  function facesAtWork(room, plan) {
    const { my } = room;
    return my.helpers.filter(one => one.job !== null).flatMap(({ who, job, seat }) => {
      const at = jobNow(room, plan, job).people[seat];
      return at ? (MOVES_THERE[my.jobs[job].what] || [at.pose]).map(pose => Weeks.show.faceOf(my, who, { pose, x: at.x, y: at.y, size: plan.size, more: { flip: at.flip } })) : [];
    }).filter(Boolean);
  }

  // We try every spot around whoever says it, and take the one that hides the least: beside the head, over it, or down beside the legs.
  function spotForHelper(brush, room, plan, i, words) {
    const { my, box: area } = room, { x, y, size } = homeOf(area, my, plan, i);
    const faces = facesInTheWay(room, plan), inTheWay = thingsInTheWay(room, plan, i);
    const mine = Weeks.show.faceOf(my, my.helpers[i].who, { pose: "stand", x, y, size }) || { x, y: y - 92 * size, wide: 30 * size, tall: 34 * size };
    const { wide, tall, letters } = Weeks.show.spotForWords(brush, area, words, { x, y }, []);      // here we only ask how big the words are
    const edge = px(8) + 3, far = wide / 2 + 60 * size;
    let best = { cost: Infinity };
    for (let low = y + 14; low > y - TALL * size - 40; low -= 6) for (let side = -far; side <= far; side += 6) {
      const left = Math.max(area.left + edge, Math.min(area.right - edge - wide, x + side - wide / 2)), box = { left, top: low - tall, wide, tall };
      const farFrom = face => Math.hypot(left + wide / 2 - face.x, low - tall / 2 - face.y), away = farFrom(mine);
      const cost = away * AWAY + THEIRS * Number(faces.some(face => farFrom(face) < away - 1))
        + inTheWay.reduce((sum, one) => sum + one.bad * hiddenPart(box, one), 0)
        + FACE * faces.reduce((sum, face) => sum + Weeks.show.hidden(box, face), 0);
      if (cost < best.cost) best = { cost, ...box, low };
    }
    return { ...best, letters, middle: best.left + wide / 2, ...tailTo(best, mine, y - TALL * size) };
  }

  // Where the tail of the words begins (foot, from) and where it ends (tip): over the head at the hair, beside it at the cheek, and under it at the chin.
  function tailTo({ left, top, low, wide, tall }, face, hair) {
    const foot = Math.max(left + 20, Math.min(left + wide - 20, face.x)), side = Math.sign(left + wide / 2 - face.x) || 1;
    if (low < face.y - face.tall * 0.8) return { foot, from: low, tip: { x: face.x, y: Math.max(low + 9, hair) } };
    if (top > face.y + face.tall * 0.8) return { foot, from: top + 8, tip: { x: face.x + side * face.wide * 0.5, y: face.y + face.tall + 3 } };
    const tip = { x: face.x + side * (face.wide + 4), y: face.y + face.tall * 0.5 };
    return { foot, from: tip.y > top + tall / 2 ? top + 8 : low - 8, tip };
  }

  // This part of a box is gone under another box, from 0 to 1.
  function hiddenPart(over, { left, top, wide, tall }) {
    const across = Math.min(over.left + over.wide, left + wide) - Math.max(over.left, left), down = Math.min(over.top + over.tall, top + tall) - Math.max(over.top, top);
    return across > 0 && down > 0 ? across * down / (wide * tall) : 0;
  }
  // All faces: where everybody is right now, where they stand at home, and where they work.
  function facesInTheWay(room, plan) {
    const { my, box: area } = room, atHome = my.helpers.map((one, n) => Weeks.show.faceOf(my, one.who, { pose: "stand", ...homeOf(area, my, plan, n) }));
    return [...atHome, ...my.helpers.map((_, n) => faceNow(room, plan, n)), ...facesAtWork(room, plan)].filter(Boolean);
  }
  // Everybody in the row with what they hold, and all things that still lie on the floor. LEGS: words over somebody's legs are not so bad, but a wheelchair counts as much as the rest of you.
  const LEGS = 0.3;
  function thingsInTheWay(room, plan, i) {
    const { my, box: area } = room, { self, friend, thing } = HIDES;
    const people = my.helpers.flatMap((one, n) => {
      const { x, y, size } = homeOf(area, my, plan, n), left = x - 24 * size, tall = 36 * size, bad = n === i ? self : friend, holds = n === i || one.likes === "new" ? 0 : 26;
      return [
        { left, top: y - tall * 2, wide: (48 + holds) * size, tall, bad },      // the chest, and what they hold
        { left, top: y - tall, wide: 48 * size, tall, bad: bad * (one.who.legs === "wheels" ? 1 : LEGS) }
      ];
    });
    const things = my.jobs.map((job, j) => {
      const at = plan.things[j], wide = at && wideOf(job) * at.size;
      return at && job.doneAt === null && { left: at.x - wide / 2, top: at.y - 66 * at.size, wide, tall: 66 * at.size, bad: thing };
    });
    return [...people, ...things.filter(Boolean)];
  }
  function faceNow(room, plan, i) {
    const at = whereIs(room, i, plan);
    return Weeks.show.faceOf(room.my, room.my.helpers[i].who, { pose: at.pose, x: at.x, y: at.y, size: at.size, more: { flip: at.flip } });
  }

  // ---------- the see-through thumb ----------

  // First it taps the shoes of a helper, and then a thing that this helper likes. It comes from the side where it lies on nobody's face.
  const ROUND = 3.2;
  function drawTheWay(brush, room) {
    const { my, box: area, time } = room, pair = isBusy(my) || isCarrying(my) ? null : goodPair(my), plan = layout(area, my), beat = time % ROUND;
    if (!pair) return;
    const only = my.picked !== null ? "thing" : my.wanted !== null ? "helper" : beat < ROUND / 2 ? "helper" : "thing";
    const home = placeToTap(room, plan, pair.i), to = middleOf(area, my, plan, pair.j);
    const tip = only === "helper" ? { x: home.x, y: home.y - 8 * home.size } : { x: to.x, y: to.y + 12 }, now = beat % (ROUND / 2), down = now > 0.45 && now < 0.95;
    if (room.byKeys) return showKey(brush, room, plan, down);
    const faces = my.helpers.map((_, i) => faceNow(room, plan, i)).filter(Boolean).map(one => ({ x: one.x, y: one.y, r: one.tall })), size = Math.max(1.3, px(1.45));
    const turn = [0, -1, 1, -2, -1.4, 1.4].find(one => !faces.some(face => Weeks.liesOn(face, tip, one, size)) && staysInside(area, tip, one, size));
    brush.globalAlpha = 0.85;
    if (turn === undefined) {      // no free floor for the thumb. Then drawRings paints a ring in the next picture, under all people. So it lies on nobody's face
      const ring = only === "helper" ? { y: home.y - 2, wide: 44 * plan.size } : { y: to.floor - 4, wide: to.wide * 0.5 + 16 };
      my.hintRing = { x: tip.x, ...ring, at: time };
      return;
    }
    Weeks.thumb(brush, () => ({ ...tip, down }), now, turn, size);
  }
  // With keys the key lies on the floor, where the yellow ring is.
  function showKey(brush, room, plan, down) {
    const { my, box: area } = room, [what, number] = ringNow(my).split(" "),
      at = what === "helper" ? homeOf(area, my, plan, Number(number))
        : what === "thing" ? middleOf(area, my, plan, Number(number)) : null;
    if (at) drawKeys(brush, ["jump"], down ? ["jump"] : [], at.x, (at.floor || at.y) - 10);
  }
  // Is all of the hand in the picture? From below it may go over the edge a little.
  function staysInside(area, { x, y }, turn, size) {
    const far = size * 58, at = { x: x - Math.sin(turn * Math.PI / 2) * far, y: y + Math.cos(turn * Math.PI / 2) * far };
    return at.x > area.left && at.x < area.right && at.y > area.top && at.y < area.bottom + size * 6;
  }

  // ---------- the room ----------

  const isHelping = room => Boolean(room.beat && room.beat.hand === "weekHelp");

  function draw(brush, room, t) {
    if (!isHelping(room)) return Weeks.show.draw(brush, room, t);
    const { my, box: area } = room, plan = layout(area, my);
    my.dusk = duskOf(room);                                // weekdoors.js makes the wall so dark, and the bulbs still shine
    my.crack = crackNow(room, plan, t);
    Weeks.show.wall(brush, room, t);
    drawRings(brush, room, plan, t);
    drawAll(brush, room, plan, t);
    if (my.pushAt !== null) drawPush(brush, room, plan, t);
    if (my.readyAt !== null) drawFriends(brush, room, plan);
    drawWords(brush, room, plan, t);
    Weeks.back.draw(brush, room, false);
  }

  // How far are the doors open? A helper does it, or it happens in the last push.
  // You picked somebody, and nobody opened the doors yet? Then they open a little again and again, in the same beat as the things on the floor: I am something to do, too!
  function crackNow(room, plan, t) {
    const { my, time } = room, j = my.jobs.findIndex(job => job.what === "greet");
    if (j < 0) return 0;
    if (my.picked !== null && isOpen(my, my.jobs[j]) && !calmMotion) return KNOCK * Math.max(0, Math.sin(t * 6));
    return my.pushed.includes(my.jobs[j]) ? smooth(((time - my.pushAt) / SCRAMBLE - THROW) / 0.2) : jobNow(room, plan, j).thing.crack;
  }

  // Does no job bring the table? Then it stands there from the beginning.
  function drawTable(brush, area, jobs) {
    const pots = jobs.map((_, j) => j).filter(j => jobs[j][0] === "cook").map(j => readySpot(area, jobs, j)), size = area.upright ? 0.86 : 0.8;
    brush.save();
    brush.translate((pots[0].x + pots[pots.length - 1].x) / 2, loft().places(area).foot + 9);
    brush.scale(size, size);
    THINGS.table(brush, { c: color => color, wide: WIDE.table });
    brush.restore();
  }

  // Which places along the wall belong to all of this, also to what is not done yet. The big things of weekbigday.js make room for it. An empty list: nobody made this room ready.
  // here: 0 as long as nothing comes to this place, and 1 when something stands there.
  Weeks.readyPlaces = room => {
    const helps = isHelping(room), round = helps ? room.my.round : HELPING.find(one => one.id === room.how.ready);
    if (!round) return [];
    const { jobs } = round, hasTable = jobs.some((_, j) => lookOfJob(jobs, j) === "table"), atTheWall = j => !["greet", "decorate"].includes(jobs[j][0]);      // the others are at the door, and over the windows
    return jobs.map((_, j) => j).filter(atTheWall).map(j => {
      const [what, hands] = jobs[j], look = lookOfJob(jobs, j), { x, size } = readySpot(room.box, jobs, j);
      const half = size * (look === "tidy" ? 32 : what === "cook" ? 76 : wideOf({ look, hands }) / 2);      // the neat stack is small. The pot stands on its table
      const wasThere = what === "cook" && !hasTable;      // nobody brings the table? Then it stands there from the beginning (drawTable)
      return { left: x - half, right: x + half, wasThere, here: !helps || wasThere ? 1 : makesRoom(room, room.my.jobs[j]) };
    });
  };
  // A thing comes to the wall. In the last moment before it lands, from 0 to 1, its place gets free. In the last push all of it happens at once.
  const MAKE_ROOM = 0.6;
  function makesRoom({ my, time }, job) {
    if (job.doneAt !== null) return 1;
    if (calmMotion) return 0;
    if (my.pushed.includes(job)) return limit((time - my.pushAt - SCRAMBLE * THROW) / (SCRAMBLE * 0.2));
    return job.startAt === null ? 0 : limit((time - job.startAt - GO - LANDS * (job.long - GO)) / MAKE_ROOM + 1);
  }

  // The evening behind the windows, and all that is done already. weekdoors.js asks for this in every picture of the wall, until you go home. So the room stays as you made it.
  Weeks.readyThings = (brush, room, t) => {
    const round = isHelping(room) ? room.my.round : HELPING.find(one => one.id === room.how.ready), { box: area } = room;
    if (!round) return;
    const jobs = isHelping(room) ? room.my.jobs : round.jobs.map(([what, hands], j) => ({ what, hands, look: lookOfJob(round.jobs, j), doneAt: 0 }));
    drawSun(brush, room, skyNow(room));
    if (Weeks.plants) Weeks.plants(brush, room);           // they stand on the window sill (weekbigday.js)
    drawCrackLight(brush, room);
    const onYours = Weeks.potOnYourTable && Weeks.potOnYourTable(brush, room);      // is your snack table there, and no room for one more? Then the pot goes on that one (weekbigday.js)
    if (!onYours && jobs.some(job => job.what === "cook") && !jobs.some(job => job.look === "table")) drawTable(brush, area, round.jobs);
    jobs.forEach((job, j) => {
      if (job.doneAt !== null) drawThing(brush, { my: { jobs } }, j, { ...(isHelping(room) ? spotNow(room, j) : readySpot(area, round.jobs, j)), done: 1, hung: true, front: true }, t);
    });
  };

  addRoom("weekHands", {
    chapter: "muralpark", name: "Many hands", music: "muralpark", noBag: true,
    start(room) { room.how.ready = ""; return start(room); },
    beats: room => [
      { hand: "weekHelp", most: Infinity, say: room.my.say, showAfter: room.my.turn ? 9 : 2.5 },      // it waits for ever
      { hand: "weekDoors", seconds: 2.4, say: "¡Bienvenidos! Come in!" },
      { hand: "weekWalkIn", n: 0, seconds: 2 },
      { hand: "weekYours", seconds: 9 }
    ],
    step(room, dt) { if (!isHelping(room)) Weeks.show.step(room, dt); },
    draw
  });

  // ---------- on the page to choose (weeks.js) ----------

  // Three boxes stand on the floor, and somebody beside them plays with a small one.
  // They stand in the middle, a good step away from where the button "What's next?" was. So your first tap on them counts (goesOn in weeks.js).
  function heapSpot(area) {
    const { foot, deep } = loft().places(area), up = area.upright, tall = up ? Math.min(300, deep * 0.62) : deep * 0.8;      // under it there is room for the whole ring
    return { x: area.left + area.wide * 0.5, y: (up ? foot + deep * 0.79 : area.bottom - deep * 0.16 - 8) - tall / 2, wide: tall * 1.2, tall };
  }
  function paintHeapThing(brush, { x, y, wide, tall }, on, t) {
    const size = tall / 200, low = y + tall / 2 - 10 * size, box = (dx, up, turn) => small(brush, x + dx * size, low - up * size, 1.05 * size, turn, "carry"), at = { x: x + 62 * size, y: low };
    if (on) drawFloorRing(brush, x, low - 6 * size, wide * 0.56, t);
    box(-88, 0, -0.03);
    box(-4, 0, 0.02);
    box(-44, 74, swing(t * 2.6, 0.05));
    drawPerson(brush, helperOutside(), on ? "holdBoth" : "wave", at.x + 18 * size, at.y + 4 * size, t, { size: 1.72 * size });
    if (on) HABIT.carry.paint(brush, { x: at.x + 18 * size, y: at.y + 4 * size }, 1.72 * size, t);
  }
  // Somebody who really comes, and likes boxes. Does nobody like boxes this evening? Then the first one who comes.
  function helperOutside() {
    const all = helpersFor(roundNow(), (boxes.weeks.jobs || {}).hands || 0);
    return (all.find(one => one.likes === "carry") || all[0]).who;
  }

  Weeks.jobs.push({ id: "hands", room: "weekHands", say: "Many hands! Help is here.", spot: heapSpot, paint: paintHeapThing });

  // ---------- the news in My room ----------

  // You planned a week already, but nobody helped you yet? Then My room says it once, and the paper on the wall shines again (onPaper, in weeks.js).
  // A big day waits? Then that comes first, and this news waits for the next visit. So nobody hears about helpers and then does not find them.
  const dayComesFirst = () => Boolean(Weeks.bigDay && Weeks.bigDay.waits());
  const helpIsNew = () => hasCome("week") && homePlace() === "mural" && boxes.weeks.done > 0 && !(boxes.weeks.jobs || {}).hands && !dayComesFirst();
  ROOM_NEWS.push({
    id: "hands", big: true, onPaper: true, ready: helpIsNew,
    words: "helpers!", picture: helperOnButton, hello: "Help is here! Look at the paper.", toast: "New in My room: helpers for the studio!"
  });

  // The small picture on the button "My room": the helper who waits in there, with the box.
  function helperOnButton(brush, wide, tall) {
    const at = { x: wide * 0.4, y: tall * 1.24 }, size = tall / 98;
    drawPerson(brush, helperOutside(), "holdBoth", at.x, at.y, 0, { size });
    HABIT.carry.paint(brush, at, size, 0);
  }

  // seen: where everybody is, so that a test can look for hidden faces.
  const seen = room => { const plan = layout(room.box, room.my); return room.my.helpers.map((_, i) => ({ ...helperNow(room, plan, i, room.time), face: faceNow(room, plan, i) })); };
  const spots = (room, i, j) => {
    const plan = layout(room.box, room.my), from = placeToTap(room, plan, i), to = middleOf(room.box, room.my, plan, j);
    return [from.x, from.y - 60 * from.size, to.x, to.y];
  };
  Weeks.hands = { HELPING, now: roundNow, seen, spots };
})();
