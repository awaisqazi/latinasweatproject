// ============================================================
//  WEEKS: a week at the studio.
//
//  A big paper hangs on the wall. People wait on it, and each of
//  them hopes for one class. Friends hold up what they teach.
//  You give every class a place, and then you open the doors.
//
//  In this file, from top to bottom:
//    1. tables to play with      5. what your hand does
//    2. who goes where           6. the painting
//    3. what is saved            7. the room
//    4. where everything is      8. the way in: My room and Quick play
//  What happens behind the doors is in weekdoors.js.
//
//  Try this: change the letters in WEEKS. y yoga, d dance, s strong, c calm.
// ============================================================

// spots: who waits where. "0s" is the first day with the sun, "1m" is the second day with the moon. Three letters are three people.
// signs: who holds which class. There is one sign for each place. "you" always holds y or s, because you can really teach these two.
const WEEKS = [
  { id: "w1", days: 1, spots: { "0s": "yyy" },                                         signs: "you:y",
    say: "They all want yoga. Who's got a mat?" },
  { id: "w2", days: 1, spots: { "0s": "yyy", "0m": "ddd" },                            signs: "you:y mate2:d",
    say: "Morning people. Night people. Hi, everybody!" },
  { id: "w3", days: 2, spots: { "0s": "yys", "0m": "ddc", "1s": "ssy", "1m": "ccd" },  signs: "you:s mate1:y mate2:d mate3:c",
    say: "New teachers! Who wants what?" },                // so nobody in this line may be a founder: Vanessa and Vero are not new
  { id: "w4", days: 3, spots: { "0s": "yyd", "0m": "sss", "1s": "ddy", "1m": "ccs", "2s": "yyy", "2m": "ddc" }, signs: "you:y vanessa:y vero:s mate2:d mate2:d mate3:c",
    say: "Watch them run to what they love!" }
];

const Weeks = (() => {
  const kit = Art.kit, { TAU, roundBox, circle, oval, polygon, inked, line, box, glow } = kit;
  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

  // ==========================================================
  //  1. TABLES TO PLAY WITH
  // ==========================================================

  // note: the sound of this class. There are five notes, 0 to 4.
  const KINDS = {
    y: { name: "Yoga",   color: "#17a59b", note: 0 },
    d: { name: "Dance",  color: "#e0457b", note: 2 },
    s: { name: "Strong", color: "#f2803d", note: 3 },
    c: { name: "Calm",   color: "#e8b020", note: 4 }
  };
  const TEACH = { y: "gradLesson", s: "loudSculpt" };      // the rooms where you teach your class: "Teach a Room" and "Sculpt"
  const DAYS = ["Mon", "Tue", "Wed"];
  // After the last week of WEEKS these are dealt, again and again, each time with other classes, on other days, and with other people.
  // Each one has a plan that makes everybody glad. The trick: look at the sun and at the moon first. Some class is wanted in both.
  const DEALT = [
    { days: 3, spots: { "0s": "dds", "0m": "sss", "1s": "dds", "1m": "sss", "2s": "dss", "2m": "ycc" }, signs: "yddssc" },
    { days: 2, spots: { "0s": "yyy", "0m": "yss", "1s": "yyd", "1m": "yss" },                           signs: "yyds" },
    { days: 3, spots: { "0s": "ysc", "0m": "scc", "1s": "ysc", "1m": "dds", "2s": "ysc", "2m": "scc" }, signs: "yssccd" },
    { days: 3, spots: { "0s": "yyy", "0m": "dcc", "1s": "scc", "1m": "dyc", "2s": "yyy", "2m": "yyd" }, signs: "yydscc" },
    { days: 2, spots: { "0s": "ddy", "0m": "yyy", "1s": "yyy", "1m": "ssy" },                           signs: "yyds" },
    { days: 3, spots: { "0s": "ycc", "0m": "ysc", "1s": "ddc", "1m": "ycc", "2s": "yyy", "2m": "yss" }, signs: "yydscc" }
  ];
  const AGAIN = ["A new week!", "Who wants what?", "Hi again, everybody!", "What a mix!"];      // the words over a dealt week
  const FULL = 30;                 // so many bulbs hang on the string over the doors
  const MOST_IN_CLASS = 6;         // so many people can hope for one class. The friends they bring come on top
  const MATS = 8;                  // so many mats lie on the floor behind the doors. Never more people than mats
  const RUN = 0.6, SHUFFLE = 0.25, POP = 0.35;             // seconds: running over the paper, moving up a little, popping up
  const FLY = 0.22, ROLL = 0.5;    // seconds: a sign hops home, the paper rolls up
  const SHOW_LATER = 9;            // from week 2 on the see-through thumb waits so long
  const DOUBLE = 0.3;              // a second tap on the same thing within this time does not count

  // How close the heads stand in a place. All of it is measured in heads.
  // next: from one head to the next. edge: free on the left and on the right. apart: between those who hope and those who are glad.
  // row: from one row to the next. Not less, or the hair in front touches a chin. farRow: so far apart when there is room for it.
  // hands, hair, below: so far the hands, the hair and the shoulders reach from the middle of a head. Not less below, or the edge hides a mouth when somebody bends down to peek.
  // lift: so much of the free room over them goes under them, so nobody sits at the very bottom of a high place. highest: but never higher than this.
  // sits: whoever sits in a wheelchair is not lifted higher than this. So they are a little lower than the others, and the edge is above their wheels.
  const HEADS = { next: 0.98, edge: 0.28, row: 1.24, farRow: 1.36, apart: 0.2, hands: 0.82, hair: 0.62, below: 0.76, lift: 0.6, highest: 0.8, sits: 0.12 };

  const px = howMany => howMany / view.scale;              // from real pixels to steps of the picture
  const limit = part => Math.max(0, Math.min(1, part));
  const soft = part => { const p = limit(part); return p * p * (3 - 2 * p); };
  const between = (from, to, part) => from + (to - from) * part;


  // ==========================================================
  //  2. WHO GOES WHERE
  // ==========================================================

  // plan: which class is in which place, like { "0s": "y" }. Gives a list of { slot, kind, to, glad, friend }.
  // Everybody comes. When a whole class is glad, they bring one friend more.
  function whoGoesWhere(week, plan) {
    const people = [], load = {};
    const sit = (one, slot, glad) => { Object.assign(one, { to: slot, glad }); load[slot] = (load[slot] || 0) + 1; };
    for (const slot in week.spots) for (const kind of week.spots[slot]) people.push({ slot, kind });
    for (const one of people) if (plan[one.slot] === one.kind) sit(one, one.slot, true);          // 1. your own place has it. You stay
    for (const one of people) if (!one.to) {                                                      // 2. another day has it. You run there
      const slot = nearest(week, plan, load, one);
      if (slot) sit(one, slot, true);
    }
    for (const one of people) if (!one.to) sit(one, one.slot, false);                             // 3. nothing? You stay and try what there is
    for (const slot in plan) if (allGladIn(people, slot)) people.push({ slot, kind: plan[slot], to: slot, glad: true, friend: true });      // 4. a friend comes along
    return people;
  }

  // The nearest day with this class, if there is still room. Sun people stay sun people.
  function nearest(week, plan, load, { slot, kind }) {
    const far = other => Math.abs(other[0] - slot[0]), room = other => Math.min(MOST_IN_CLASS, MATS - stayHere(week, plan, other));
    return daysWith(week, plan, slot, kind).filter(other => (load[other] || 0) < room(other)).sort((a, b) => far(a) - far(b) || b[0] - a[0])[0];
  }
  // All days with this class, at the same time of the day.
  const daysWith = (week, plan, slot, kind) => Object.keys(week.spots).filter(other => other[1] === slot[1] && plan[other] === kind);
  // How many wait here for a class that is on no day? They stay, so they need a mat here, too.
  const stayHere = (week, plan, slot) => [...week.spots[slot]].filter(kind => !daysWith(week, plan, slot, kind).length).length;

  function allGladIn(people, slot) {
    const here = people.filter(one => one.to === slot);
    return here.length > 0 && here.every(one => one.glad);
  }

  // ---------- which week comes ----------

  // The first one you have not done. All done? Then the weeks are dealt again, for ever. So the same week waits when you come back.
  const weekNow = () => WEEKS.find(one => !boxes.weeks.own.includes(one.id)) || dealAgain(boxes.weeks.done);

  // "you:y vero:s" becomes [{ who: "you", kind: "y" }, { who: "vero", kind: "s" }].
  const signsOf = week => week.signs.split(" ").map(one => { const [who, kind] = one.split(":"); return { who, kind }; });

  // All 24 ways to swap the four classes: "ydsc", "ydcs", "ysdc" ...
  const TURNS = [];
  for (const a of "ydsc") for (const b of "ydsc") for (const c of "ydsc") for (const d of "ydsc") if (new Set([a, b, c, d]).size === 4) TURNS.push(a + b + c + d);

  // Day after day, and the sun before the moon. The yellow ring of the keys walks like this, and the classes come in like this.
  const asYouRead = (a, b) => a[0] - b[0] || "sm".indexOf(a[1]) - "sm".indexOf(b[1]);

  // The weeks of DEALT take turns, but with other classes, on other days, and sometimes sun and moon trade places.
  // Two weeks you teach strong, and then two weeks yoga. Is that class not there this week? Then the other one.
  function dealAgain(n) {
    const base = DEALT[n % DEALT.length], turn = TURNS[(n * 7 + Math.floor(n / 24)) % 24], to = kind => turn["ydsc".indexOf(kind)];
    const later = Math.floor(n / 2) % base.days, swapped = Math.floor(n / 4) % 2 === 1, spots = {};
    for (const slot in base.spots) {
      const day = (Number(slot[0]) + later) % base.days, sky = swapped ? { s: "m", m: "s" }[slot[1]] : slot[1];
      spots[day + sky] = [...base.spots[slot]].map(to).join("");
    }
    const inOrder = Object.fromEntries(Object.keys(spots).sort(asYouRead).map(slot => [slot, spots[slot]]));
    const kinds = [...base.signs].map(to), yours = n % 4 < 2 ? "sy" : "ys", mine = kinds.indexOf([...yours].find(kind => kinds.includes(kind))), holds = { y: "vanessa", s: "vero", d: "mate2", c: "mate3" };
    return { id: "again" + n, days: base.days, spots: inOrder, signs: kinds.map((kind, i) => (i === mine ? "you" : holds[kind]) + ":" + kind).join(" "), say: AGAIN[n % AGAIN.length] };
  }


  // ==========================================================
  //  3. WHAT IS SAVED
  //  done: how many weeks you planned. lights: how many people came, all together.
  //  own: the weeks of the table you did. plan: the signs you put down in the week that is open now.
  //  jobs: how often you did each of the other jobs, like { hands: 3 }. last: what you opened last.
  // ==========================================================

  const MOST_WEEKS = 9999;         // nobody plans more. A broken save may say a billion, and then the game would count for ever

  addBox("weeks", { done: 0, lights: 0, plan: {}, own: [], jobs: {}, last: "" }, tidyWeeks, { done: largerOnes, lights: largerOnes, own: bothLists, jobs: largerOnes });

  function tidyWeeks(box) {
    const whole = n => Number.isInteger(n) && n >= 0 ? n : 0;
    box.done = Math.min(MOST_WEEKS, whole(box.done));
    box.lights = whole(box.lights);
    box.own = once(box.own).filter(isId);
    for (const id in box.jobs) box.jobs[id] = Math.min(MOST_WEEKS, whole(box.jobs[id]));
    if (typeof box.plan.week !== "string" || kindOf(box.plan.put) !== "box") box.plan = {};
    return box;
  }

  // How many evenings were there at the studio? All the weeks, and all the other jobs.
  const evenings = () => Object.values(boxes.weeks.jobs).reduce((sum, times) => sum + times, boxes.weeks.done);

  function savePlan({ my, how }) {
    if (how.practice) return;
    boxes.weeks.plan = { week: my.week.id, put: { ...my.put } };
    keepBox("weeks");
  }

  // The plan from last time, if it is for this week. A place or a sign that does not exist is left out, and no sign is used twice.
  function savedPlan(week, signs) {
    const { plan } = boxes.weeks, put = {};
    if (plan.week !== week.id) return put;
    for (const slot of Object.keys(week.spots)) {
      const sign = plan.put[slot];
      if (Number.isInteger(sign) && signs[sign] && !Object.values(put).includes(sign)) put[slot] = sign;
    }
    return put;
  }

  // The people came. weekdoors.js calls this once, when the last class has walked in. Never in practice.
  function keepWeek(room) {
    const { my, how } = room;
    if (my.saved || how.practice) return;
    my.saved = true;
    const people = my.scenes.reduce((sum, scene) => sum + scene.people.length, 0), { id } = my.week, job = my.job || "board";
    hearBox("weeks");                                      // what did another open tab do?
    const { done, lights, plan } = boxes.weeks, before = Math.floor(lights / FULL);
    Object.assign(boxes.weeks, { done: Math.min(MOST_WEEKS, done + (job === "board" ? 1 : 0)), lights: lights + people, plan: plan.week === id ? {} : plan, last: job });      // another tab may be in the middle of the next week. Its plan stays
    if (job !== "board") boxes.weeks.jobs[job] = Math.min(MOST_WEEKS, (boxes.weeks.jobs[job] || 0) + 1);
    if ((job !== "board" || WEEKS.some(one => one.id === id)) && !boxes.weeks.own.includes(id)) boxes.weeks.own.push(id);
    keepBox("weeks");
    my.full = Math.floor(boxes.weeks.lights / FULL) > before;
    runPlugs("week", { people });
  }


  // ==========================================================
  //  4. WHERE EVERYTHING IS
  //  Asked again in every picture, because a phone can turn.
  // ==========================================================

  // Where the strip with the words ends. We break the words into lines like rooms.js does it: on a narrow phone they need two.
  let ruler = null;      // made when we first need it, because this file can also be read without a page
  function wordsEnd(area, words) {
    const letters = Math.max(px(17), 24), most = Math.min(area.upright ? area.wide - 90 : area.wide - px(208) - 60, 900);
    let lines = 1, line = "";
    ruler = ruler || document.createElement("canvas").getContext("2d");
    ruler.font = "bold " + letters + "px " + LETTERS;
    for (const word of words.split(" ")) {
      const longer = (line + " " + word).trim(), fits = !line || ruler.measureText(longer).width <= most;
      if (!fits) lines++;
      line = fits ? longer : word;
    }
    return area.safe + px(area.upright ? 62 : 10) + lines * letters * 1.3 + 24;
  }

  // Upright the teachers never stand lower than this. Under them comes the button.
  const lowestFeet = area => area.bottom - Math.max(px(56), 80) - 68;

  // Upright the days go down, and the teachers stand under the paper. Sideways the days go across, and the teachers stand beside it.
  function boardLayout(area, week) {
    const up = area.upright, many = week.days, half = Object.keys(week.spots).some(slot => slot[1] === "m") ? 2 : 1;
    const paper = up ? { x: 12, y: area.safe + px(128), wide: area.wide - 24 } : { x: area.left + 16, y: area.safe + Math.max(84, px(58)), wide: area.wide * 0.62 };
    paper.y = Math.max(paper.y, wordsEnd(area, week.say) + 14);                          // the words never lie on the paper
    const longest = lowestFeet(area) - 262 - paper.y, toFloor = CHAPTERS.nextpage.loft.places(area).foot + 7 - paper.y;
    paper.tall = up ? Math.min(longest, 74 + many * (many === 1 ? 300 : 190)) : area.bottom - paper.y - 18;
    if (up && toFloor < longest + 40) paper.tall = Math.max(paper.tall, toFloor);      // down to the floor, or a strip of the door and the shoes look out below the paper. Not in a window that is almost a square: there the signs need the room
    const letters = Math.max(px(17), 22), head = up ? 62 : 58, side = up ? Math.max(74, letters * 2.7) : 62, gap = 8, across = up ? half : many, down = up ? many : half, slots = {};
    const wide = (paper.wide - side - gap) / across, tall = (paper.tall - head - gap) / down;
    for (const id in week.spots) {
      const day = Number(id[0]), moon = id[1] === "m" ? 1 : 0;
      slots[id] = { x: paper.x + side + (up ? moon : day) * wide, y: paper.y + head + (up ? day : moon) * tall, wide: wide - gap, tall: tall - gap };
    }
    return { up, half, paper, slots, side, letters, sign: Math.max(px(24), up ? 40 : 38) };
  }

  // Inside one place: the sign on top and the heads under it, or the sign on the left and the heads beside it, if they get a lot bigger like that.
  function insideOf(slot, sign) {
    const [onTop, onLeft] = [false, true].map(low => tryInside(slot, sign, low)), biggest = inside => crowdIn(inside, 3, 0).size;
    return biggest(onLeft) > biggest(onTop) * 1.15 ? onLeft : onTop;
  }
  function tryInside(slot, sign, low) {
    const wish = Math.max(px(11), 12, Math.min(26, slot.tall * 0.09)), r = low ? Math.min(sign, slot.tall * 0.42, slot.wide * 0.12) : Math.min(sign * 1.6, slot.tall * 0.2);      // beside the heads it is small: they need the room
    const left = slot.x + (low ? r * 2 + 10 : 6), top = slot.y + (low ? 4 : r * 2 + 10);          // the heads have all the room from here to the lower right corner
    return {
      low, wish, heads: { x: left, y: top, wide: slot.x + slot.wide - left - (low ? 4 : 6), tall: slot.y + slot.tall - 3 - top },
      sign: { x: low ? slot.x + r + 6 : slot.x + slot.wide / 2, y: low ? slot.y + slot.tall / 2 : slot.y + r + 7, r }
    };
  }

  // How many rows of heads? We try all of them and take the one with the biggest heads. One row more must be worth it.
  // Two or three who hope always stand side by side. Whoever still hopes stands on the left in front, with their wish over the head. Whoever is glad stands on the right, one row behind the other: so there is room for big heads.
  // The rows of the glad ones stand in the gaps of each other. So every face looks out between two heads.
  // The wish over a head is never bigger than half the head. So in a low place both get smaller together, and no head is ever gone.
  const headUnderWish = (tall, wish) => Math.max((tall - wish * 2 - 3) / (HEADS.hair + HEADS.below), Math.min(wish * 2, (tall - 3) / (HEADS.hair + HEADS.below + 1)));

  // So many heads stand in the first row. And so many heads wide are all the rows together: is the second row as long as the first one? Then half a head more, for the gaps.
  const firstRow = (many, rows) => Math.ceil(many / rows);
  const across = (many, rows) => firstRow(many, rows) + (rows > 1 && many >= firstRow(many, rows) * 2 ? 0.5 : 0);

  function crowdIn({ heads: { wide, tall }, wish }, hopes, glad) {
    const { next, edge, row, hands, below, apart } = HEADS;
    let best = { size: 0, worth: 0 };
    for (const hopeRows of hopes > 3 ? [1, 2] : [1]) for (const gladRows of [1, 2, 3].slice(0, Math.max(1, glad))) {
      const columns = across(hopes, hopeRows) + across(glad, gladRows) + (hopes && glad ? apart : 0);
      const size = Math.min(104, wide / (columns * next + edge * 2), hopes ? headUnderWish(tall / hopeRows, wish) : 104, glad ? tall / (hands + below + (gladRows - 1) * row) : 104);
      const worth = size * 0.9 ** (hopeRows + gladRows);
      if (worth > best.worth) best = { size, worth, columns, hopeRows, gladRows };
    }
    return best;
  }

  // From one row of glad heads to the next.
  const gladStep = (tall, size, rows) => Math.min(size * HEADS.farRow, (tall - size * (HEADS.hands + HEADS.below)) / Math.max(1, rows - 1));

  // Is there still room over the hands and over the wishes? Then everybody stands a little higher, and you see their shoulders, too.
  function liftOf({ heads: { tall }, wish }, hopes, glad, { size, hopeRows, gladRows }) {
    const { hands, hair, below, lift, highest } = HEADS;
    const overWishes = hopes ? tall / hopeRows - Math.min(wish, size * 0.5) * 2 - 3 - size * (hair + below) : tall;
    const overHands = glad ? tall - size * (hands + below) - gladStep(tall, size, gladRows) * (gladRows - 1) : tall;
    return Math.min(Math.max(0, Math.min(overWishes, overHands)) * lift, size * highest);
  }

  // Where head number seat is. The first ones still hope, the others are glad. back: how many rows are in front of this one.
  function headAt(inside, { seat, hopes, of, rolls }) {
    const { heads, wish } = inside, crowd = crowdIn(inside, hopes, of - hopes), { size, columns, hopeRows, gladRows } = crowd, high = liftOf(inside, hopes, of - hopes, crowd), isGlad = seat >= hopes;
    const many = isGlad ? of - hopes : hopes, rows = isGlad ? gladRows : hopeRows, inRow = firstRow(many, rows), all = across(many, rows);
    const fromFront = many - 1 - (isGlad ? seat - hopes : seat), back = Math.floor(fromFront / inRow), here = Math.min(inRow, many - back * inRow), place = here - 1 - fromFront % inRow;      // the last row may have fewer heads
    const gap = back % 2 / 2, first = gap + Math.round((all - here) / 2 - gap);                  // every second row begins half a head later. A short row stands in the middle
    const one = (heads.wide - size * HEADS.edge * 2) / columns, left = heads.x + size * HEADS.edge + (isGlad && hopes ? one * (columns - all) : 0);
    const step = isGlad ? gladStep(heads.tall, size, rows) : heads.tall / rows, lift = rolls && !back ? Math.min(high, size * HEADS.sits) : high;
    return { x: left + one * (first + place + 0.5), y: heads.y + heads.tall - size * HEADS.below - lift - back * step, size, wish: Math.min(wish, size * 0.5), back, lift };
  }

  // Everybody who holds a sign, once. signs: the numbers of their signs.
  function teachersOf(signs) {
    const list = [];
    signs.forEach(({ who, kind }, number) => {
      const one = list.find(one => one.who === who);
      if (one) one.signs.push(number); else list.push({ who, kind, signs: [number] });
    });
    return list;
  }

  // Where the teachers stand. thin: Xochi is as wide as two people, so she is a little smaller here.
  // ready: 0 to 1. Then the button is there, and sideways all of them sit down over it.
  function teacherPlaces(room, plan, ready) {
    const { box: area, my } = room, { paper, up } = plan, all = my.teachers.map(one => ({ ...one, thin: one.who === "you" && heroNow().id === "mascot" ? 0.7 : 1 })), many = all.length, alone = many < 3;
    if (up) return all.map((one, i) => ({
      ...one,
      x: area.left + area.wide * (i + 0.5) / many - (many > 4 ? SEAT.cup * 1.3 : 0),
      y: Math.min(paper.y + paper.tall + 262, lowestFeet(area) + 14),
      wide: area.wide / many,
      size: (many > 3 ? 1.3 : 1.5) * one.thin
    }));
    const left = paper.x + paper.wide + 10, columns = Math.min(many, many > 4 ? 3 : 2), wide = (area.right - left) / columns, usual = Math.min(1.05, wide / SEAT.wide), seats = alone ? null : seatsOverButton(area, plan, left, many, columns);
    return all.map((one, i) => {
      const front = i >= columns, inRow = front ? many - columns : columns, x = left + (area.right - left) * (i % columns + 0.5) / inRow;
      if (alone) return { ...one, x, y: between(area.bottom - 60, area.bottom - 176, ready), wide, size: (1.6 - many * 0.15) * one.thin };
      const seat = seats(i, x, front), y = area.bottom - (front ? 16 : 196), size = between(usual, seat.size, ready);
      return { ...one, x: between(x, seat.x, ready) - SEAT.cup * size, y: between(y, seat.y, ready), wide: between(wide, seat.wide, ready), size: size * one.thin };
    });
  }

  // Sideways everybody sits down between the wall and the button. All in one row? Or in two, if they get bigger like that.
  // SEAT: so much room somebody needs who sits there, at size 1. cup: so far to the left they sit, because the cup is on the right. row: from one row to the next, so the head in front never hides a face.
  const SEAT = { wide: 104, cup: 6, row: 74 };
  function seatsOverButton(area, plan, left, many, columns) {
    const button = buttonPlace(area, plan), low = button.y - button.tall / 2 - 16, high = CHAPTERS.nextpage.loft.places(area).foot + 24, wide = area.right - left;
    const inOne = Math.min(1.05, wide / many / SEAT.wide), inTwo = Math.min(1.05, wide / columns / SEAT.wide, (low - high) / SEAT.row);
    if (inOne >= inTwo * 0.8) return i => ({ x: left + wide * (i + 0.5) / many, y: between(high, low, 0.6), wide: wide / many, size: inOne });
    return (i, x, front) => ({ x, y: front ? low : high, wide: wide / columns, size: inTwo });
  }

  // The sign hangs over the head. The second one looks out behind the first. Classmates are a little taller than you.
  const overHead = ({ who, x, y, size }, i, howMany, sign) => ({ x: x + i * 20 - (howMany - 1) * 8, y: y - (who.startsWith("mate") ? 99 : 92) * size - sign - i * 5, r: sign });

  function buttonPlace(area, { up, paper }) {
    const letters = Math.max(px(18), 26), wide = letters * 9.6, tall = letters * 3.9;
    return { words: "Open the doors", letters, wide, tall, x: up ? area.middle : (paper.x + paper.wide + area.right) / 2, y: up ? area.bottom - letters * 2.4 : area.bottom - letters * 2.2, picture: drawTwoDoors };
  }

  // ---------- all of it, for this picture ----------

  function look(room) {
    const { my, box: area } = room, plan = boardLayout(area, my.week), ready = my.readyAt ? soft((room.time - my.readyAt) / POP) : 0;
    const teachers = teacherPlaces(room, plan, ready), inside = {}, seats = {};
    for (const id in plan.slots) inside[id] = insideOf(plan.slots[id], plan.sign);
    for (const id in plan.slots) seats[id] = my.folk.filter(one => one.to === id).sort((a, b) => a.seat - b.seat);
    return { ...plan, ready, teachers, inside, seats, button: buttonPlace(area, plan), signs: signPlaces(my, plan, teachers, inside) };
  }

  // Where each sign rests: in its place on the paper, or over the head of its teacher.
  function signPlaces(my, plan, teachers, inside) {
    const places = [];
    for (const id in my.put) places[my.put[id]] = { ...inside[id].sign, slot: id };
    for (const one of teachers) {
      const left = one.signs.filter(number => !places[number]);
      left.forEach((number, i) => { places[number] = { ...overHead(one, i, left.length, plan.sign), top: i === 0 }; });
      for (const number of left) if (ringIs(my, "sign " + number)) places[number].y = Math.min(places[number].y, topOfFace(my, one) - plan.sign - RING);
    }
    return places;
  }

  // Is the yellow ring around a sign? Then the sign goes up a little, so the ring is over the face and never on it. RING: so far the ring reaches out of the sign.
  const RING = 16;
  function topOfFace(my, { who, y, size }) {
    const head = my.heads[who] || (my.heads[who] = headSpot(who, "liftLight", 0, 0, { size: 1 }));
    return y + (head.y - head.size * 60) * size;
  }

  // ---------- what is under your finger ----------

  const isIn = (x, y, { x: left, y: top, wide, tall }, more) => x > left - more && x < left + wide + more && y > top - more && y < top + tall + more;
  const aroundButton = ({ x, y, wide, tall }) => ({ x: x - wide / 2, y: y - tall / 2, wide, tall });

  // Gives { what: "back" | "button" | "slot" | "sign" | "cup", ... } or null. A sign in a place is found by its place.
  function thingAt(room, x, y) {
    const now = look(room), more = px(12);
    if (back.isOn(room, x, y)) return { what: "back" };
    if (room.my.readyAt && isIn(x, y, aroundButton(now.button), px(8))) return { what: "button" };
    const near = Object.keys(now.slots).filter(id => isIn(x, y, now.slots[id], more)).sort((a, b) => farFrom(now.slots[a], x, y) - farFrom(now.slots[b], x, y))[0];
    if (near) return { what: "slot", slot: near };
    const overIt = one => 92 * one.size + (one.signs.some(number => now.signs[number].top !== undefined) ? now.sign * 2 + 10 : 0);
    const one = [...now.teachers].reverse().find(one => Math.abs(x - one.x) < Math.max(one.wide / 2, px(22)) && y < one.y + 14 && y > one.y - overIt(one));      // whoever sits in front comes first
    if (!one) return null;
    const sign = one.signs.find(number => now.signs[number].top);
    return sign === undefined ? { what: "cup", who: one.who } : { what: "sign", sign };
  }
  const farFrom = (slot, x, y) => Math.hypot(slot.x + slot.wide / 2 - x, slot.y + slot.tall / 2 - y);


  // ==========================================================
  //  5. WHAT YOUR HAND DOES
  //  Tap a sign and tap a place, or drag it there. Both always work.
  // ==========================================================

  const slotsOf = my => Object.keys(my.week.spots);
  const kindIn = (my, slot) => my.put[slot] === undefined ? "" : my.signs[my.put[slot]].kind;
  const isFull = my => slotsOf(my).every(slot => my.put[slot] !== undefined);
  const hopesFor = (my, slot, kind) => my.week.spots[slot].includes(kind);
  // How many hoped for this class here, before anybody ran? And how many of them still wait here?
  const hopedIn = (my, slot, kind) => [...my.week.spots[slot]].filter(one => one === kind).length;
  const waitIn = (my, slot, kind) => my.folk.filter(one => one.to === slot && one.kind === kind && !one.glad).length;

  // The free places for this class: where somebody still waits for it. The place with the most people comes first, and the thumb goes there.
  // Does nobody wait any more? Then it is only one place: the one where most of them came from. They look over to it (headNow).
  function placesFor(my, kind) {
    const free = slotsOf(my).filter(slot => my.put[slot] === undefined), hoped = free.filter(slot => hopedIn(my, slot, kind));
    hoped.sort((a, b) => waitIn(my, b, kind) - waitIn(my, a, kind) || hopedIn(my, b, kind) - hopedIn(my, a, kind));
    const waiting = hoped.filter(slot => waitIn(my, slot, kind));
    return waiting.length ? waiting : free.length === 1 ? free : hoped.slice(0, 1);              // one free place, one sign: they belong together
  }
  // They glow while you hold a sign.
  const wantedNow = my => my.lifted === null ? [] : placesFor(my, my.signs[my.lifted].kind);

  function lift(room, sign) {
    const { my } = room, from = slotsOf(my).find(slot => my.put[slot] === sign) || "";
    if (my.lifted !== null && my.lifted !== sign) sendHome(room);
    remember(room, sign);
    if (from) delete my.put[from];
    Object.assign(my, { lifted: sign, from: from || (my.lifted === sign ? my.from : ""), liftedAt: room.time, inHand: null });
    Sound.play("boing");
    Sound.note("bell", KINDS[my.signs[sign].kind].note, 0.4);
    if (from) seatEverybody(room);
  }

  // Down on this place. Is there a sign already? It hops home. Or, when yours came from another place, the two trade.
  function put(room, slot) {
    const { my } = room, { lifted, from } = my, old = my.put[slot];
    remember(room, lifted);
    if (old !== undefined) remember(room, old);
    my.put[slot] = lifted;
    if (old !== undefined && from && from !== slot) { my.put[from] = old; Sound.play("whoosh"); }
    Object.assign(my, { lifted: null, from: "", landed: { slot, at: room.time } });
    Sound.play("pop");
    seatEverybody(room);
    savePlan(room);
  }

  function sendHome(room) {
    const { my } = room;
    remember(room, my.lifted);
    Object.assign(my, { lifted: null, from: "" });
    savePlan(room);
  }

  // Where is this sign right now? From there it flies to its new place.
  function remember(room, sign) {
    room.my.flying[sign] = { ...signNow(room, look(room), sign), since: room.time };
  }

  // Somebody moved a sign, so everybody looks again where they want to be. Who has a new place runs there.
  function seatEverybody(room) {
    const { my } = room, plan = Object.fromEntries(Object.keys(my.put).map(slot => [slot, kindIn(my, slot)])), before = my.folk, slots = slotsOf(my);
    const people = whoGoesWhere(my.week, plan).map((one, i) => ({ ...one, id: one.friend ? "friend " + one.slot : i, who: my.looks[one.friend ? my.asked + slots.indexOf(one.slot) : i] }));
    for (const one of people) one.rolls = onWheels(one.who);
    for (const slot of slots) {
      const here = people.filter(one => one.to === slot).sort((a, b) => a.glad - b.glad || hasBun(b) - hasBun(a) || Boolean(a.friend) - Boolean(b.friend) || Boolean(a.slot !== slot) - Boolean(b.slot !== slot));
      here.forEach((one, mat) => { one.mat = mat; });                                            // behind the doors the mats are given out like this
      here.sort((a, b) => a.glad - b.glad || a.rolls - b.rolls).forEach((one, seat) => Object.assign(one, { seat, of: here.length, hopes: here.filter(one => !one.glad).length }));      // on the paper nobody is in front of a wheelchair
    }
    for (const one of people) comeFrom(room, one, before.find(old => old.id === one.id));
    my.folk = people;
    my.readyAt = isFull(my) ? my.readyAt || room.time + 0.01 : 0;                                // 0 means: not ready. And a plan from last time is ready at second 0
    if (before.length) cheerForThem(room, before);
  }

  // The first ones stand in the last row. A high bun belongs there, or it hides the chin of somebody else.
  const hasBun = ({ who }) => Number((lookOf(who) || {}).hairdo === "bun");

  function comeFrom(room, one, old) {
    if (!old) return Object.assign(one, { since: room.time, was: null, gladAt: room.time });
    const same = ["to", "seat", "of", "hopes"].every(key => old[key] === one[key]);
    Object.assign(one, { gladAt: old.glad && one.glad ? old.gladAt : room.time });
    if (same) return Object.assign(one, { since: old.since, was: old.was, runs: old.runs });
    Object.assign(one, { since: room.time, was: { to: old.to, seat: old.seat, of: old.of, hopes: old.hopes, rolls: old.rolls }, runs: old.to !== one.to });
  }

  // One soft note for each wish that came true, going up. The friend who comes along is the highest.
  function cheerForThem(room, before) {
    const { my } = room, wasGlad = one => before.some(old => old.id === one.id && old.glad), fresh = my.folk.filter(one => one.glad && !wasGlad(one));
    fresh.sort((a, b) => Boolean(a.friend) - Boolean(b.friend)).forEach((one, i) => room.later(0.08 + i * 0.13, () => Sound.note("bell", Math.min(i, 4), 0.4)));
    my.folk.filter(one => one.runs && one.since === room.time).slice(0, 3).forEach((one, i) => room.later(i * 0.12, () => Sound.play("step")));
  }

  function openTheDoors(room) {
    const { my } = room;
    if (my.rolling || room.time - my.readyAt < 0.3) return;
    my.rolling = room.time;
    Sound.play("pop");
    Sound.play("paper");
  }

  // The board is done. Tell weekdoors.js who comes to which class. A test tool can jump over the board: then the free signs go down by themselves.
  function planIsDone(room) {
    const { my } = room;
    for (const [sign, slot] of goodPairs(my)) my.put[slot] = sign;
    seatEverybody(room);
    my.scenes = scenesOf(my);
    my.allGlad = my.folk.every(one => one.glad);
  }

  // Every free place with a free sign: one that somebody there hopes for, if there is one.
  function goodPairs(my) {
    const left = my.signs.map((_, number) => number).filter(number => !Object.values(my.put).includes(number));
    return slotsOf(my).filter(slot => my.put[slot] === undefined).map(slot => {
      const sign = left.find(number => hopesFor(my, slot, my.signs[number].kind)) ?? left[0];
      left.splice(left.indexOf(sign), 1);
      return [sign, slot];
    });
  }

  // One scene for each class, for weekdoors.js. Yours comes last.
  function scenesOf(my) {
    const scenes = slotsOf(my).map(slot => {
      const { who, kind } = my.signs[my.put[slot]], people = my.folk.filter(one => one.to === slot).sort((a, b) => a.mat - b.mat);
      return { slot, kind, teacher: who, yours: who === "you", people: people.map(({ who, glad, friend }) => ({ who, glad, friend: Boolean(friend) })) };
    });
    return scenes.sort((a, b) => a.yours - b.yours);
  }

  // ---------- fingers ----------

  // One finger counts. my.grab is that finger, and what it went down on.
  // A second one is not heard while the first one carries a sign. But a thumb that only rests on the glass must not block the board.
  const HOLDS_ON = 1;                                      // so many seconds a finger on a sign may lie still
  function isCarrying({ my, fingers, time }) {
    const { grab } = my;
    return Boolean(grab && grab.holds && fingers.includes(grab.finger) && (isCarried(grab.finger) || time - grab.at < HOLDS_ON));
  }

  function fingerDown(room, x, y) {
    const { my, finger } = room;
    if (my.rolling || isCarrying(room) || room.time < DOUBLE) return;                            // the paper came just now. This is still the second tap on "One more week"
    const thing = thingAt(room, x, y);
    Object.assign(my, { ringOn: false, ring: "" });                                              // the next key brings the ring back to a sign, and never to the button Back
    my.grab = { finger, thing, holds: false, at: room.time };
    if (!thing) return;
    if (thing.what === "sign") takeSign(room, thing.sign);
    if (thing.what === "slot" && my.lifted === null && my.put[thing.slot] !== undefined && !justLanded(room, thing.slot)) takeSign(room, my.put[thing.slot]);
  }

  // Little fingers often tap twice. A sign that came down a moment ago stays down.
  const justLanded = ({ my, time }, slot) => Boolean(my.landed && my.landed.slot === slot && time - my.landed.at < DOUBLE);

  // A quick second tap on the sign that is in your hand already? Then it just stays there.
  function takeSign(room, sign) {
    const { my } = room;
    my.grab.holds = true;
    if (my.lifted === sign) { if (room.time - my.liftedAt > DOUBLE) Sound.note("bell", KINDS[my.signs[sign].kind].note, 0.4); return; }
    lift(room, sign);
    my.grab.fresh = true;
  }

  // moved: the finger went somewhere before it came up.
  function fingerUp(room, x, y, moved) {
    const { my } = room, grab = my.grab;
    if (!grab || room.fingers.includes(grab.finger)) return;                                     // that was another finger
    my.grab = null;
    if (my.rolling) return;
    const there = thingAt(room, x, y) || thingUnderSign(room, moved), same = grab.thing && there && grab.thing.what === there.what, slot = there && there.what === "slot" ? there.slot : "";
    if (grab.fresh && !moved) return;                                                            // a tap lifted it. Now it waits for a place
    if (my.lifted !== null && slot) return put(room, slot);
    if (my.lifted !== null && !(grab.holds && !moved)) return goHome(room);
    if (same && there.what === "button") openTheDoors(room);
    if (same && there.what === "back" && !moved) back.go(room);
    if (same && there.what === "cup") my.cheers[there.who] = room.time;
  }

  // You carry the sign over a place, but your finger is still below the paper? The sign counts too.
  function thingUnderSign(room, moved) {
    const sign = room.my.lifted !== null && moved && room.my.inHand;
    return sign ? thingAt(room, sign.x, sign.y) : null;
  }

  function goHome(room) {
    sendHome(room);
    seatEverybody(room);
  }

  // ---------- keys and controller: a yellow ring walks along ----------

  // One line of things: the signs, then the places, then the button, then Back.
  function ringLine(my) {
    const free = my.signs.map((_, number) => number).filter(number => number !== my.lifted && !Object.values(my.put).includes(number));
    return [...free.map(number => "sign " + number), ...slotsOf(my).map(slot => "slot " + slot), ...(my.readyAt ? ["button"] : []), "back"];
  }

  // Without a word from you it stands where the see-through thumb begins.
  function ringNow(my) {
    return ringLine(my).includes(my.ring) ? my.ring : my.readyAt ? "button" : my.lifted === null ? "sign " + signToShow(my).sign : ringLine(my)[0];
  }

  function walkRing(my, way) {
    const all = ringLine(my), at = all.indexOf(ringNow(my));
    my.ring = all[(at + way + all.length) % all.length];
  }

  // After a sign is up, the ring jumps to a place where somebody hopes for it. After it is down, to the next sign.
  function pressRing(room) {
    const { my } = room, now = ringNow(my), [what, which] = now.split(" ");
    if (what === "button") return openTheDoors(room);
    if (what === "back") return back.go(room);
    if (what === "slot" && my.lifted !== null) {
      put(room, which);
      my.ring = "";                                                                              // the next sign, or the button
      return;
    }
    const sign = what === "sign" ? Number(which) : my.put[which];
    if (sign === undefined) { my.ring = ""; return; }                                             // an empty place, and nothing in your hand: first take a sign
    lift(room, sign);
    const free = slotsOf(my).find(slot => my.put[slot] === undefined);
    my.ring = "slot " + (wantedNow(my)[0] || free || slotsOf(my)[0]);
  }

  addHand("weekBoard", {
    quietIsRight: true,                                    // the paper waits for ever
    down: (room, beat, x, y) => fingerDown(room, x, y),
    tap: (room, beat, x, y) => fingerUp(room, x, y, false),
    up: (room, beat, x, y) => fingerUp(room, x, y, true),
    key(room, beat, name) {
      const { my } = room;
      if (my.rolling) return;
      my.ringOn = true;
      if (name === "left") walkRing(my, -1);
      if (name === "right") walkRing(my, 1);
      if (name === "jump") pressRing(room);
      if (name === "spin" && my.lifted !== null) { my.ring = "sign " + my.lifted; goHome(room); }
    },
    step(room) {
      const { my } = room;
      if (my.grab && !room.fingers.includes(my.grab.finger)) dropped(room);
      if (my.rolling && room.time - my.rolling > ROLL) room.done();
    },
    end: planIsDone,
    hint: drawTheWay,
    // For the test tools: tap a sign, tap a place where it is hoped for, and at the end the button.
    play(room) {
      const { my } = room, now = look(room), taps = [["wait", 0.5]];
      for (const [sign, slot] of goodPairs(my)) {
        const { x, y, r } = now.signs[sign], at = now.slots[slot];
        taps.push(["tap", x, y + (now.up ? r : 0)], ["wait", 0.35], ["tap", at.x + at.wide / 2, at.y + at.tall / 2], ["wait", 0.35]);
      }
      return [...taps, ["wait", 0.5], ["tap", now.button.x, now.button.y], ["wait", 0.7]];
    }
  });

  // The finger is gone without a word: a pause, or the phone turned. A sign in your hand stays in your hand.
  function dropped(room) {
    const { my } = room;
    if (room.time - (my.grab.goneAt || (my.grab.goneAt = room.time)) > 0.1) my.grab = null;
  }

  // ---------- the Back button, in the corner where it is in every room ----------

  const back = {
    place: ({ box: area }) => ({ x: area.left + px(12), y: area.safe + px(10), wide: px(76), tall: px(44) }),
    isOn: (room, x, y) => isIn(x, y, back.place(room), px(8)),
    // To My room, or to the page of Quick play. Your plan is saved already.
    go({ how, after }) {
      Sound.play("select");
      Rooms.close();
      if (how.quick) Quick.open(); else after();
    },
    draw(brush, room, picked) {
      const { x, y, wide, tall } = back.place(room);
      brush.save();
      brush.globalAlpha = picked ? 1 : 0.8;
      inked(brush, () => roundBox(brush, x, y, wide, tall, px(12)), picked ? YELLOW : CREAM, px(3), INK);
      write(brush, "Back", x + wide / 2, y + tall / 2, px(15));
      brush.restore();
    }
  };


  // ==========================================================
  //  6. THE PAINTING
  // ==========================================================

  function write(brush, words, x, y, letters, color = INK) {
    brush.font = "bold " + letters + "px " + LETTERS;
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.fillStyle = color;
    brush.fillText(words, x, y);
  }

  // ---------- the four classes: a rolled mat, a maraca, a kettlebell, a sound bowl ----------

  // 0, 0 is the middle, and it is about 52 steps wide.
  const PICTURES = {
    // You look at the round end of the roll, and a bit of the mat lies out of it.
    y(b, edge) {
      const { color } = KINDS.y;
      inked(b, () => polygon(b, [-16, 13, 12, -3, 28, 11, 0, 27]), kit.lighter(color, 0.5), edge, INK);
      line(b, -15, 2, 11, -13, 25 + edge, INK);
      line(b, -15, 2, 11, -13, 25 - edge, color);
      inked(b, () => circle(b, -15, 2, 12.5), kit.lighter(color, 0.3), edge, INK);
      b.beginPath();                                       // the end of the roll looks like a snail: two times around, and always wider
      for (let i = 0; i <= 40; i++) b.lineTo(-15 + Math.cos(i * TAU / 20) * i * 0.21, 2 + Math.sin(i * TAU / 20) * i * 0.21);
      Object.assign(b, { lineWidth: 2.8, strokeStyle: INK });
      b.stroke();
    },
    d(b, edge) {
      b.rotate(0.6);
      inked(b, () => roundBox(b, -4, 2, 8, 27, 4), "#c98a4b", edge, INK);
      inked(b, () => oval(b, 0, -11, 14, 17), KINDS.d.color, edge, INK);
      line(b, -12, -9, 12, -9, 4, YELLOW);
    },
    s(b, edge) {
      b.beginPath();
      b.arc(0, -11, 11, Math.PI * 0.95, Math.PI * 2.05);
      Object.assign(b, { lineWidth: 6 + edge * 2, strokeStyle: INK });
      b.stroke();
      Object.assign(b, { lineWidth: 6, strokeStyle: KINDS.s.color });
      b.stroke();
      inked(b, () => circle(b, 0, 7, 17), KINDS.s.color, edge, INK);
      b.beginPath();
      circle(b, -6, 2, 4);
      b.fillStyle = kit.lighter(KINDS.s.color, 0.5);
      b.fill();
    },
    c(b, edge) {
      inked(b, () => { b.moveTo(-25, -2); b.lineTo(25, -2); b.bezierCurveTo(23, 26, -23, 26, -25, -2); b.closePath(); }, KINDS.c.color, edge, INK);
      Object.assign(b, { lineWidth: 3.4, strokeStyle: INK });
      for (const [y, half] of [[-10, 13], [-19, 8]]) { b.beginPath(); b.moveTo(-half, y); b.quadraticCurveTo(0, y - 8, half, y); b.stroke(); }
    }
  };

  // The big round sign. r is the outside.
  function drawSign(brush, kind, x, y, r) {
    const size = r / 42;
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    inked(brush, () => circle(brush, 0, 0, 40), "#fffdf4", 5, INK);
    brush.beginPath();
    circle(brush, 0, 0, 34.5);
    Object.assign(brush, { lineWidth: 6, strokeStyle: KINDS[kind].color });
    brush.stroke();
    PICTURES[kind](brush, 4.4);
    brush.restore();
  }

  // What somebody hopes for: only the small picture.
  function drawWish(brush, room, kind, x, y, r) {
    const page = 64, picture = room.strip("wish " + kind, page, page, pen => { pen.translate(page / 2, page / 2); pen.lineCap = pen.lineJoin = "round"; PICTURES[kind](pen, 5.5); }), wide = r * 2 * page / 52;
    brush.drawImage(picture, x - wide / 2, y - wide / 2, wide, wide);
  }

  function drawTwoDoors(b, x, y, size) {
    for (const side of [-1, 1]) {
      inked(b, () => polygon(b, [x + side * 4 * size, y - 18 * size, x + side * 21 * size, y - 13 * size, x + side * 21 * size, y + 18 * size, x + side * 4 * size, y + 14 * size]), "#1f8f86", 4 * size, INK);
      b.beginPath();
      circle(b, x + side * 8.5 * size, y + 1 * size, 2 * size);
      b.fillStyle = YELLOW;
      b.fill();
    }
  }

  // ---------- the paper ----------

  const SUN = "#ffe9a8", MOON = "#d5cdf1";

  // What never moves is painted once: the sheet, sun and moon, and the names of the days.
  function paintSheet(pen, { up, half, paper, slots, side, letters }, days) {
    box(pen, paper.x + 7, paper.y + 9, paper.wide, paper.tall, "rgba(43, 18, 48, 0.3)");
    inked(pen, () => roundBox(pen, paper.x, paper.y, paper.wide, paper.tall, 6), CREAM, 5, INK);
    for (let i = 0; i < half; i++) {
      const slot = slots["0" + "sm"[i]], color = [SUN, MOON][i];
      if (up) box(pen, slot.x - 3, paper.y + 5, slot.wide + 6, paper.tall - 10, color); else box(pen, paper.x + 5, slot.y - 3, paper.wide - 10, slot.tall + 6, color);
      [paintSun, paintMoon][i](pen, up ? slot.x + slot.wide / 2 : paper.x + 35, up ? paper.y + 34 : slot.y + slot.tall / 2);
    }
    for (let day = 0; day < days; day++) {
      const slot = slots[day + "s"];
      if (up) write(pen, DAYS[day], paper.x + side / 2, slot.y + slot.tall / 2, letters); else write(pen, DAYS[day], slot.x + slot.wide / 2, paper.y + 32, letters);
    }
    for (const side of [0, 1]) paintTape(pen, paper.x + paper.wide * (side ? 0.93 : 0.07), paper.y, side ? 0.5 : -0.5);
  }

  function paintTape(pen, x, y, turn, size = 1) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    inked(pen, () => pen.rect(-24 * size, -8 * size, 48 * size, 16 * size), "rgba(255, 210, 63, 0.95)", 3 * size, INK);
    pen.restore();
  }

  function paintSun(pen, x, y) {
    for (let i = 0; i < 8; i++) line(pen, x + Math.cos(i * TAU / 8) * 21, y + Math.sin(i * TAU / 8) * 21, x + Math.cos(i * TAU / 8) * 27, y + Math.sin(i * TAU / 8) * 27, 5, INK);
    inked(pen, () => circle(pen, x, y, 15), YELLOW, 4, INK);
  }

  // A big circle, and a second one bites a piece out of it.
  function paintMoon(pen, x, y, r = 19) {
    inked(pen, () => { pen.arc(x, y, r, -TAU / 6, TAU / 6, true); pen.arc(x + r * 0.55, y, r * 0.87, 1.63, -1.63); }, "#8f7bd0", 4, INK);
  }

  function drawBoard(brush, room, t) {
    const now = look(room), { my, box: area } = room, rolled = my.rolling ? limit((t - my.rolling) / ROLL) : 0;
    drawWall(brush, room, t);
    brush.save();
    if (rolled && calmMotion) brush.globalAlpha = 1 - rolled;
    if (rolled && !calmMotion) rollUp(brush, now.paper, soft(rolled), area);
    const sheet = room.strip("sheet " + my.week.id, area.wide, area.tall, pen => { pen.translate(-area.left, -area.top); paintSheet(pen, now, my.week.days); });
    brush.drawImage(sheet, area.left, area.top, area.wide, area.tall);
    for (const id of wantedNow(my)) shineAround(brush, now.slots[id], t);
    for (const id in now.slots) drawSlot(brush, room, now, id, t);
    for (const id in now.slots) for (const one of now.seats[id]) if (isRunning(one, t)) drawRunner(brush, now, one, t);
    for (const id in my.put) drawSignNow(brush, room, now, my.put[id], t);
    brush.restore();
    if (rolled && !calmMotion) drawRoll(brush, now.paper, soft(rolled));
    drawTeachers(brush, room, now, t);
    if (my.readyAt && !rolled) drawDoorsButton(brush, room, now, t);
    if (!rolled) back.draw(brush, room, ringIs(my, "back") || Boolean(my.grab && my.grab.thing && my.grab.thing.what === "back"));
    if (my.lifted !== null) drawSignNow(brush, room, now, my.lifted, t);
    if (my.ringOn && !rolled) drawRingAround(brush, now, my);
  }

  // The room behind the paper. weekdoors.js paints it with the doors shut and the string of lights.
  function drawWall(brush, room, t) {
    if (Weeks.show) Weeks.show.wall(brush, room, t); else room.painted(brush, "loft", CHAPTERS.nextpage.loft.paint);
  }

  // The paper rolls up from below. What is rolled already can not be seen any more.
  function rollUp(brush, paper, part, area) {
    brush.beginPath();
    brush.rect(area.left, area.top, area.wide, paper.y + paper.tall * (1 - part) - area.top);
    brush.clip();
  }
  function drawRoll(brush, paper, part) {
    const y = paper.y + paper.tall * (1 - part), r = 10 + part * 14;
    if (part >= 1) return;
    inked(brush, () => roundBox(brush, paper.x - 8, y - r, paper.wide + 16, r * 2, r), "#f3e2c4", 5, INK);
    line(brush, paper.x + 10, y - r * 0.35, paper.x + paper.wide - 10, y - r * 0.35, 4, "#fffaf0");
  }

  // ---------- one place in the week ----------

  // Somebody here hopes for the sign in your hand: a warm edge that breathes.
  function shineAround(brush, { x, y, wide, tall }, t) {
    brush.save();
    brush.globalAlpha = calmMotion ? 0.9 : 0.75 + Math.sin(t * 5) * 0.25;
    box(brush, x - 7, y - 7, wide + 14, tall + 14, "#ffc53a");
    brush.restore();
  }

  function drawSlot(brush, room, now, id, t) {
    const { my } = room, slot = now.slots[id], inside = now.inside[id], taken = my.put[id] !== undefined, wanted = wantedNow(my).includes(id), over = slotUnderFinger(room) === id;
    const shape = () => roundBox(brush, slot.x, slot.y, slot.wide, slot.tall, 10);
    brush.beginPath();
    shape();
    brush.fillStyle = wanted ? "#fff3b8" : taken ? "#fffdf6" : "rgba(255, 253, 244, 0.55)";
    brush.fill();
    brush.save();
    if (!taken && !over) brush.setLineDash([13, 10]);
    brush.lineWidth = over ? 9 : wanted ? 6 : 4;
    brush.strokeStyle = taken || wanted || over ? INK : "#7a6a84";
    brush.stroke();
    brush.restore();
    if (!taken) drawEmptySign(brush, inside.sign, wanted);
    drawHeads(brush, room, now, id, t);
    if (my.lifted === null || wanted || over) return;
    brush.beginPath();                                     // a sign is up: the places that do not wait for it go a little darker
    shape();
    brush.fillStyle = "rgba(43, 27, 51, 0.13)";
    brush.fill();
  }

  // Here a sign can go.
  function drawEmptySign(brush, { x, y, r }, wanted) {
    brush.save();
    brush.setLineDash([9, 8]);
    brush.beginPath();
    circle(brush, x, y, r - 4);
    Object.assign(brush, { lineWidth: 3.5, strokeStyle: wanted ? INK : "rgba(122, 106, 132, 0.55)" });
    brush.stroke();
    brush.restore();
  }

  function slotUnderFinger(room) {
    const { my } = room, finger = my.grab && my.grab.finger;
    if (my.lifted === null || !finger || !room.fingers.includes(finger)) return "";
    const thing = thingAt(room, finger.x, finger.y) || thingUnderSign(room, isCarried(finger));
    return thing && thing.what === "slot" ? thing.slot : "";
  }

  // ---------- the people on the paper ----------

  const isRunning = (one, t) => Boolean(one.runs && one.was && !calmMotion && t - one.since < RUN);

  // They look out over the lower edge of their place, like out of a window.
  // First all the arms that are up, and then all the heads. So nobody holds an arm in front of a face.
  function drawHeads(brush, room, now, id, t) {
    const slot = now.slots[id], inside = now.inside[id], here = now.seats[id].filter(one => !isRunning(one, t)).map(one => ({ one, at: headNow(room, now, one, t) }));
    here.sort((a, b) => b.at.back - a.at.back || b.at.x - a.at.x);                                // the last row first. And from right to left, because everybody looks to the right: so long hair never hangs over an eye
    brush.save();
    brush.beginPath();
    brush.rect(slot.x + 2, now.paper.y, slot.wide - 4, slot.y + slot.tall - 2 - now.paper.y);
    brush.clip();
    for (const { one, at } of here) if (one.glad) drawHead(brush, room, at, one, id, t, true);
    for (const { one, at } of here) drawHead(brush, room, at, one, id, t, false);
    brush.restore();
    for (const { one, at } of here) if (!one.glad) drawWish(brush, room, one.kind, at.x, Math.max(at.y - at.size * HEADS.hair - at.wish - 1, inside.heads.y + at.wish), at.wish);
  }

  // Where a head is right now. They move up when somebody comes, and lean in when you hold their class.
  function headNow(room, now, one, t) {
    const { my } = room, inside = now.inside[one.to], at = headAt(inside, one), part = calmMotion ? 1 : soft((t - one.since) / SHUFFLE), hop = calmMotion ? 0 : Math.abs(Math.sin(t * 6 + one.seat)) * 5;
    if (part < 1 && one.was && !one.runs) { const old = headAt(inside, one.was); for (const key of ["x", "y", "size"]) at[key] = between(old[key], at[key], part); }
    if (my.lifted === null || one.kind !== my.signs[my.lifted].kind) return at;
    if (my.put[one.to] === undefined) { at.size *= 1.1; at.y -= at.size * 0.05 + hop; }
    else if (one.slot !== one.to && wantedNow(my).includes(one.slot)) peek(at, now.slots[one.to], now.slots[one.slot], hop);
    return at;
  }

  // They are glad here, but they came from the place that glows now. So they look over to it: "That one was mine!"
  function peek(at, here, there, hop) {
    const [dx, dy] = [there.x - here.x, there.y - here.y], far = Math.hypot(dx, dy);
    at.x += dx / far * at.size * 0.16;
    at.y += dy / far * at.size * 0.12 - hop;
    at.lean = dx / far * 0.16;
  }

  // arms: true paints somebody glad with the arms up. Later their head comes once more, on top of all arms.
  function drawHead(brush, room, { x, y, size, lift = 0, lean = 0 }, one, id, t, arms) {
    const since = t - one.gladAt, pop = one.glad && !calmMotion ? Math.sin(limit(since / POP) * Math.PI) : 0, rise = one.friend && !calmMotion ? 1 - soft(since / POP) : 0;
    const picture = headPicture(room, one, size, arms), big = size * (1 + pop * 0.16), { wide, over } = HEAD;
    brush.save();
    brush.translate(x, y + rise * (size * 1.4 + lift) - pop * size * 0.12);
    if (lean) brush.rotate(lean);
    if (room.my.put[id] !== undefined && !one.glad) brush.rotate(one.seat % 2 ? 0.13 : -0.13);      // not what they hoped for. They still look forward to it
    if (arms) glow(brush, 0, 0, size * 0.9, "255, 214, 110", 0.7 * limit(since / POP));
    if (one.glad && !arms) cutOutHead(brush, big);
    brush.drawImage(picture, -big * wide / 2, -big * over, big * wide, big * tallOf(arms));
    brush.restore();
  }

  // A big circle that ends at the chin: the face and the hair around it. The shoulders of this picture stay away.
  function cutOutHead(brush, big) {
    brush.beginPath();
    circle(brush, 0, big * (HEAD.chin - HEAD.round), big * HEAD.round);
    brush.clip();
  }

  // Each head is painted once, and once more with the arms up and all of the body, because the row in front may still be on its way.
  // wide: the page. over: so much of it is above the middle of the head. under: below it. body: below it, with the arms up. chin: from the middle to the chin. round: a circle around face and hair. All in heads.
  const HEAD = { wide: 1.9, over: 1.05, under: 1.7, body: 2.9, chin: 0.49, round: 0.74 };
  const tallOf = arms => HEAD.over + (arms ? HEAD.body : HEAD.under);
  // A wheelchair is not in this picture: the edge of the place is above it, and a small piece of a wheel looks like a mistake. On the way over the paper, and behind the doors, you see all of it.
  function headPicture(room, { id, who: person, rolls }, size, arms) {
    const { wide, over } = HEAD, who = rolls ? { ...lookOf(person), legs: "shoes" } : person;
    return room.strip("head " + id + (arms ? " up" : ""), size * wide, size * tallOf(arms), pen => {
      const pose = arms ? "cheer" : "stand", spot = headSpot(who, pose, 0, 0, { size: 1, still: true }), big = size * 0.8 / (104 * spot.size);
      drawPerson(pen, who, pose, size * wide / 2 - spot.x * big, size * over - spot.y * big, 0, { size: big, still: true });
    });
  }

  // Their class is on another day? Then they run over the paper to it, all of them, with legs.
  function drawRunner(brush, now, one, t) {
    const part = limit((t - one.since) / RUN), from = headAt(now.inside[one.was.to], one.was), to = headAt(now.inside[one.to], one);
    const size = between(from.size, to.size, part) / 40, x = between(from.x, to.x, part), y = between(from.y, to.y, part) + 34 * size - Math.abs(Math.sin(part * Math.PI * 3)) * 16;
    drawPerson(brush, one.who, "jog", x, y, t, { size, flip: to.x < from.x });
  }

  // ---------- the teachers and their signs ----------

  function drawTeachers(brush, room, now, t) {
    const { my } = room;
    for (const one of now.teachers) {
      const holds = one.signs.filter(number => now.signs[number].top !== undefined || number === my.lifted), busy = holds.length > 0, sips = t - (my.cheers[one.who] || -9) < 1;
      drawShadow(brush, one.x, one.y, 34 * one.size);
      drawPerson(brush, one.who, busy ? "liftLight" : "sit", one.x, one.y, t, { size: one.size, holds: busy ? "" : "cup", face: sips ? "closed" : "" });
      for (const number of [...one.signs].reverse()) if (number !== my.lifted && !now.signs[number].slot) drawSignNow(brush, room, now, number, t);
    }
  }

  function drawShadow(brush, x, y, wide) {
    brush.beginPath();
    oval(brush, x, y, wide, wide * 0.2);
    brush.fillStyle = "rgba(74, 48, 52, 0.22)";
    brush.fill();
  }

  const isCarried = finger => Math.hypot(finger.x - finger.startX, finger.y - finger.startY) > px(10);

  // Where a sign is right now: at its place, on its way there, or in your hand.
  function signNow(room, now, sign) {
    const { my, time } = room, rest = now.signs[sign], fly = my.flying[sign], finger = my.grab && my.grab.holds && my.grab.finger;
    let at = rest;
    if (sign === my.lifted) {
      if (finger && room.fingers.includes(finger) && isCarried(finger)) return my.inHand = { x: finger.x, y: finger.y - px(60), r: now.sign * 1.15 };
      at = { x: rest.x, y: rest.y - 16 - (calmMotion ? 0 : Math.sin(time * 5) * 4), r: now.sign * 1.15 };
    }
    const part = fly && !calmMotion ? soft((time - fly.since) / FLY) : 1;
    return part === 1 ? at : { x: between(fly.x, at.x, part), y: between(fly.y, at.y, part), r: between(fly.r, at.r, part) };
  }

  function drawSignNow(brush, room, now, sign, t) {
    const { my } = room, { x, y, r } = signNow(room, now, sign), { kind } = my.signs[sign], up = sign === my.lifted, landed = my.landed && my.put[my.landed.slot] === sign ? Math.max(0, t - my.landed.at - FLY) : 9;
    const wiggle = up && !calmMotion ? Math.sin((t - my.liftedAt) * 26) * 0.2 * Math.max(0, 1 - (t - my.liftedAt) * 2.4) : 0, squash = !calmMotion && landed < 0.3 ? Math.sin(landed / 0.3 * Math.PI) * 0.14 : 0;
    const page = 90, picture = room.strip("sign " + kind + (r > now.sign * 1.3 ? " big" : ""), page * r / 42, page * r / 42, pen => drawSign(pen, kind, page * r / 84, page * r / 84, r));
    if (up) glow(brush, x, y, r * 1.9, "255, 226, 130", 0.9);
    brush.save();
    brush.translate(x, y);
    brush.rotate(wiggle);
    brush.scale(1 + squash, 1 - squash);
    brush.drawImage(picture, -page * r / 84, -page * r / 84, page * r / 42, page * r / 42);
    brush.restore();
  }

  // It slides in from below when every place has a class, and then it breathes once a second.
  function drawDoorsButton(brush, room, { button, ready }, t) {
    const { my, box: area } = room, away = calmMotion ? 0 : (1 - ready) * (area.bottom - button.y + button.tall), big = calmMotion ? 1 : 1 + Math.max(0, Math.sin((t - my.readyAt) * TAU)) * 0.035;
    brush.save();
    brush.translate(button.x, button.y + away);
    brush.scale(big, big);
    CHAPTERS.nextpage.loft.button(brush, { ...button, x: 0, y: 0 }, YELLOW);
    brush.restore();
  }

  // ---------- the ring for keys, and the see-through thumb ----------

  const ringIs = (my, name) => my.ringOn && ringNow(my) === name;

  function drawRingAround(brush, now, my) {
    const [what, which] = ringNow(my).split(" "), { button } = now;
    const trace = {
      sign: () => { const { x, y, r } = now.signs[which]; circle(brush, x, y, r + 7); },
      slot: () => { const { x, y, wide, tall } = now.slots[which]; roundBox(brush, x - 3, y - 3, wide + 6, tall + 6, 13); },
      button: () => roundBox(brush, button.x - button.wide / 2 - 9, button.y - button.tall / 2 - 9, button.wide + 18, button.tall + 24, 22)
    }[what];
    if (!trace) return;                                    // Back turns yellow by itself
    for (const [color, wide] of [[INK, 14], [YELLOW, 7]]) {
      brush.beginPath();
      trace();
      Object.assign(brush, { lineWidth: wide, strokeStyle: color });
      brush.stroke();
    }
  }

  // The first free sign that somebody still waits for, and the best place for it. The thumb carries it there, again and again.
  // A class that nobody waits for any more comes last. Until then its best place may be free.
  function signToShow(my) {
    const free = my.signs.map((_, i) => i).filter(i => !Object.values(my.put).includes(i)), isWaitedFor = i => placesFor(my, my.signs[i].kind).some(slot => waitIn(my, slot, my.signs[i].kind));
    const sign = my.lifted ?? free.find(isWaitedFor) ?? free[0];
    return { sign, slot: placesFor(my, my.signs[sign].kind)[0] || slotsOf(my).find(slot => my.put[slot] === undefined) };
  }

  // The way of the sign, corner by corner. It goes where nobody waits, so the thumb never lies on somebody who waits:
  // up through the column of the signs, or along the names of the days and then in from the side.
  // turn: where the hand comes from. 0 from below, 1 from the left, -1 from the right, -2 from above. It always comes from inside the picture, so you can see all of it.
  function wayTo({ up, paper, side, inside }, area, from, slot, size) {
    const { low, sign: to } = inside[slot], under = paper.y + paper.tall + from.r, right = paper.x + paper.wide, names = up ? paper.x + side / 2 : paper.y + 32;
    const first = from.x + from.r + size * 54 < area.right ? -1.1 : 1.1;            // a tiny bit from above, so it is not on the cheek of the next teacher
    const corners = up && low ? [{ x: to.x, y: under, turn: first }, { x: to.x, y: Math.max(to.y + 40, under - 130), turn: 0 }]
      : up ? [{ x: names, y: under, turn: -1 }, { x: names, y: Math.max(to.y, under - 190), turn: 0 }, { x: names, y: to.y, turn: 0 }, { x: names + 130, y: to.y, turn: 1 }]
      : low ? [{ x: right, y: from.y, turn: -1 }, { x: right, y: names, turn: -1 }, { x: to.x, y: names, turn: -1 }, { x: to.x, y: inside["0s"].sign.y, turn: -2 }]
      : [{ x: right, y: from.y, turn: -1 }, { x: right, y: to.y, turn: -1 }];
    // Sun places are beside the names of the days, so there is room: at the end the hand comes from below and from the left. Then it does not lie on the sign of the next day.
    const last = up && low && slot[1] === "s" ? 0.5 : corners[corners.length - 1].turn;
    return [{ x: from.x, y: from.y, turn: first }, ...corners, { x: to.x, y: to.y, turn: last }];
  }

  // Where you are on this way. part 0 is the first corner, part 1 is the last one.
  function along(way, part) {
    const legs = way.slice(1).map((corner, i) => Math.hypot(corner.x - way[i].x, corner.y - way[i].y));
    let far = part * legs.reduce((sum, leg) => sum + leg, 0), i = 0;
    while (i < legs.length - 1 && far > legs[i]) far -= legs[i++];
    const p = limit(far / (legs[i] || 1)), at = {};
    for (const key of ["x", "y", "turn"]) at[key] = between(way[i][key], way[i + 1][key], p);
    return at;
  }

  // The thumb of moves.js leans a little. LEAN makes it straight, and then it turns to the side where the hand comes from.
  const LEAN = 0.28, CARRY = 1.3, ROUND = 3;               // CARRY: so many seconds for the way. ROUND: then it begins again
  function drawTurnedThumb(brush, path, beat, turn, size) {
    const here = path(beat), angle = turn * TAU / 4 + LEAN, [c, s] = [Math.cos(angle), Math.sin(angle)];
    const seen = at => { const p = path(at), x = (p.x - here.x) / size, y = (p.y - here.y) / size; return { x: x * c + y * s, y: y * c - x * s, down: p.down }; };
    brush.save();
    brush.translate(here.x, here.y);
    brush.rotate(angle);
    drawThumb(brush, seen, beat, 0, 0, size);
    brush.restore();
  }

  // As big as in every room, if there is room for it. Upright it is not wider than the column of the signs, or it lies on a cheek.
  // Sideways it comes from above, and it must not lie on the button Back.
  function thumbSize(room, { up, inside }) {
    const { y, tall } = back.place(room), { low, sign } = inside["0s"], usual = Math.max(1.5, px(1.7));
    if (!low) return usual;
    return Math.min(usual, up ? (sign.r + 10) / 14 : (sign.y - sign.r * 1.1 - y - tall - px(4)) / 64);
  }

  // Does a sign hang where the hand comes from? Then the thumb is smaller and ends before it.
  function smallerForSigns({ inside }, { put }, slot, turn, size) {
    const { x, y, r } = inside[slot].sign, [dx, dy] = [-Math.sin(turn * TAU / 4), Math.cos(turn * TAU / 4)];
    for (const other in put) {
      const { sign } = inside[other], far = (sign.x - x) * dx + (sign.y - y) * dy, beside = Math.abs((sign.x - x) * dy - (sign.y - y) * dx);
      if (far > r && beside < r) size = Math.min(size, Math.max(px(0.9), (far - r * 2.1) / 62));      // the thumb is 62 steps long at size 1
    }
    return size;
  }

  function drawTheWay(brush, room) {
    const { my, time } = room, now = look(room), beat = time % ROUND, usual = thumbSize(room, now);
    if (my.rolling || my.grab && my.grab.holds && room.fingers.includes(my.grab.finger)) return;
    brush.globalAlpha = 0.85;
    if (my.readyAt) return room.byKeys ? null : drawThumb(brush, SHOW_TAP.thumb, beat, now.button.x + now.button.wide * 0.3, now.button.y, usual);
    const { sign, slot } = signToShow(my), from = now.signs[sign], to = now.inside[slot].sign, way = wayTo(now, room.box, from, slot, usual), last = way[way.length - 1], size = smallerForSigns(now, my, slot, last.turn, usual);
    if (room.byKeys) { const holder = now.teachers.find(one => one.signs.includes(sign)); return drawKeys(brush, ["jump"], beat > 0.5 && beat < 1.1 ? ["jump"] : [], holder.x, holder.y - 24); }      // the key lies on their feet, not on their face
    if (my.lifted !== null) return drawTurnedThumb(brush, at => ({ x: to.x, y: to.y, down: SHOW_TAP.thumb(at).down }), beat, last.turn, size);
    const partAt = at => calmMotion ? Number(beat > 1.2) : soft((at - 0.6) / CARRY), part = partAt(beat), signAt = along(way, part);
    if (beat > 0.5 && beat < 2.5) drawSign(brush, my.signs[sign].kind, signAt.x, signAt.y, between(from.r, to.r, part));
    const faces = teacherFaces(room, now), tipAt = at => {                                       // the thumb holds the edge of the sign, so you can see what it carries
      const p = partAt(at), { x, y, turn } = along(way, p), r = between(from.r, to.r, p) * 1.1, tip = { x: x - Math.sin(turn * TAU / 4) * r, y: y + Math.cos(turn * TAU / 4) * r };
      return { ...tip, hides: faces.some(face => liesOn(face, tip, turn, size)), down: at > 0.4 && at < 2.2 };
    };
    brush.globalAlpha *= Math.min(...AROUND.filter(more => tipAt(beat + more).hides).map(Math.abs), FADE) / FADE;
    drawTurnedThumb(brush, at => { const tip = tipAt(at); return { ...tip, down: tip.down && !tip.hides }; }, beat, signAt.turn, size);
  }

  // Would the thumb lie on the face of a teacher? Then it gets pale and is gone for a moment, and only the sign flies on.
  // AROUND: it looks a moment ahead and a moment back, so it never goes all at once. FADE: so many seconds it takes.
  const FADE = 0.16, AROUND = [-0.15, -0.12, -0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09, 0.12, 0.15];
  const holdsSign = (my, now, one) => one.signs.some(number => now.signs[number].top !== undefined || number === my.lifted);
  const teacherFaces = ({ my }, now) => now.teachers.map(one => { const { x, y, size } = headSpot(one.who, holdsSign(my, now, one) ? "liftLight" : "sit", one.x, one.y, { size: one.size }); return { x, y, r: size * 46 }; });
  function liesOn(face, { x, y }, turn, size) {
    const [dx, dy] = [-Math.sin(turn * TAU / 4), Math.cos(turn * TAU / 4)], long = size * 44, part = limit(((face.x - x) * dx + (face.y - y) * dy) / long);
    return Math.hypot(x + dx * long * part - face.x, y + dy * long * part - face.y) < face.r + size * 14;
  }


  // ==========================================================
  //  7. THE ROOM
  // ==========================================================

  // Is the player Vanessa or Vero today? Nobody is here twice, so a classmate holds her sign.
  const standIn = who => who === heroNow().id ? "mate1" : who;

  // Who waits on the paper: the friends you met, and then new faces. Whoever teaches this week is not in the crowd too.
  // Each week begins with somebody else, and everybody is mixed. So nobody always sits beside the same people.
  function crowdFor(signs, howMany) {
    const week = boxes.weeks.done, teach = signs.map(one => (lookOf(one.who) || {}).number), friends = MyClass.list(30).filter(one => !teach.includes(one.number)), first = week * 5 % Math.max(1, friends.length);
    const all = [...friends.slice(first), ...friends.slice(0, first)];
    for (let n = 0; all.length < howMany; n++) all.push(People.make(3109 + (week % 50 * 9 + n) * 7, "yoga", "shoes"));
    const luck = all.slice(0, howMany).map((one, i) => ({ one, at: kit.hash(i * 13 + week * 101, 17) }));
    return luck.sort((a, b) => a.at - b.at).map(({ one }) => one);
  }

  // The first part: plan the week and open the doors. how.part "after": you come back from your class (weekdoors.js).
  function startWeek(room) {
    const { how } = room;
    if (how.part === "after") return { scenes: how.came || [], allGlad: how.allGlad, quiet: how.quiet };                        // how.job: you chose already
    hearBox("weeks");
    const bigDay = Weeks.bigDay && Weeks.bigDay.waits(how);                                       // a big day waits? Then there is nothing to choose
    if (!how.job && !bigDay && hasChoice()) return { choosing: true, pressed: "" };
    const week = weekNow(), signs = signsOf(week).map(({ who, kind }) => ({ who: standIn(who), kind })), slots = Object.keys(week.spots), asked = Object.values(week.spots).join("").length;
    const teach = TEACH[signs.find(one => one.who === "you").kind];
    return {
      week, signs, teach, asked, teachers: teachersOf(signs), looks: crowdFor(signs, asked + slots.length), put: how.practice ? {} : savedPlan(week, signs),
      shown: week.id === "w1" || Boolean(how.practice) || !(ROOMS[teach] || {}).round,
      lifted: null, from: "", inHand: null, ring: "", ringOn: false, readyAt: 0, rolling: 0, flying: {}, cheers: {}, heads: {}, folk: [], scenes: [], saved: false, full: false
    };
  }

  // A beat whose hand does not exist yet is left out. So this file also works alone.
  function weekBeats(room) {
    return (room.how.part === "after" ? beatsAfter(room) : room.my.choosing ? beatsToChoose(room) : beatsBefore(room)).filter(beat => HANDS[beat.hand]);
  }
  function beatsBefore({ my, how }) {
    if (Weeks.bigDay && Weeks.bigDay.waits(how)) return [{ hand: "weekToBigDay" }];               // the string is full? Then it is a big day first (weekbigday.js)
    const others = Object.keys(my.week.spots).length - 1;
    return [
      { hand: "weekBoard", most: Infinity, say: my.week.say, showAfter: my.week.id === "w1" ? SHOW_FIRST : SHOW_LATER, start: room => seatEverybody(room) },      // it waits for ever
      { hand: "weekDoors", seconds: 2.4, say: "¡Bienvenidos! Come in!" },
      ...Array(others).fill(0).map((_, n) => ({ hand: "weekWalkIn", n, seconds: 2 })),              // the classes of the others. A tap goes on
      { hand: "weekYours", seconds: my.shown ? 9 : 4 }                                              // your class comes in. shown: it also happens here
    ];
  }
  function beatsAfter({ how }) {
    return [
      ...(how.quiet ? [{ hand: "weekQuiet", slow: true, seconds: 5, say: "Now rest. Don't touch anything." }] : []),
      { hand: "weekThanks", seconds: 4 },
      { hand: "weekLast", most: Infinity }                                                          // it waits for ever
    ];
  }

  const onBoard = room => room.beat && room.beat.hand === "weekBoard", chooses = room => Boolean(room.my.choosing);
  addRoom("weekRoom", {
    chapter: "muralpark", name: "A week at the studio", music: "muralpark", start: startWeek, beats: weekBeats, noBag: true,      // no round yet, so no mat bag on the page "Paused"
    step(room, dt) { if (!onBoard(room) && !chooses(room) && Weeks.show && Weeks.show.step) Weeks.show.step(room, dt); },
    draw(brush, room, t) { if (chooses(room)) drawChoice(brush, room, t); else if (onBoard(room) || !Weeks.show) drawBoard(brush, room, t); else Weeks.show.draw(brush, room, t); }
  });


  // ---------- the page to choose ----------
  // After your first week there is more than one thing to do in the studio. All of them are things in the same room.
  // One of them glows: that is the next one. But you can tap any of them.

  // A new job for the studio is one line in here. Another file puts it in with Weeks.jobs.push({ ... }).
  //   id      also the name in boxes.weeks.jobs          room    which room it is
  //   say     the strip says this while it glows         spot    where it is: its middle, and how wide and tall it is
  //   paint   paints it. on: it glows right now
  const JOBS = [{ id: "board", room: "weekRoom", say: "A new week to plan!", spot: boardSpot, paint: paintBoardThing }];
  const BEGUN = "Your plan is waiting!";                   // and this about the board, when your first signs hang there already
  const CHOOSE_FROM = 0.7;                                 // so long no touch counts, because it was meant for the page before
  const RESTS = 1.4, KEEPS_ON = 3;                         // the same for a slow finger (goesOn). In seconds

  const hasChoice = () => JOBS.length > 1 && boxes.weeks.done > 0 && Boolean(Weeks.show);

  // Is there a plan that you began? Then the board. If not, they take turns: next comes what stands behind the one you opened last (tookTurn).
  // Did nobody ever help you? Then a plan can wait, too: My room said that help is here, so the helpers have to glow.
  function nextJob() {
    const { plan, jobs, last } = boxes.weeks, now = JOBS.findIndex(one => one.id === (last || "board"));
    if (Object.keys(plan.put || {}).length && jobs.hands) return 0;
    return (now + 1) % JOBS.length;
  }

  // What the strip says about a job. Practice always begins with an empty board, so there no plan waits.
  function wordsFor(room, i) {
    const { plan } = boxes.weeks, isBegun = Object.keys(plan.put || {}).length > 0 && plan.week === weekNow().id;
    return JOBS[i].id === "board" && isBegun && !room.how.practice ? BEGUN : JOBS[i].say;
  }

  function tookTurn(id) {
    hearBox("weeks");                                      // what did another open tab do?
    boxes.weeks.last = id;
    keepBox("weeks");
  }

  const beatsToChoose = room => [{ hand: "weekChoose", most: Infinity, say: wordsFor(room, nextJob()), start: room => { room.glow = nextJob(); } }];

  // You can tap a little beside it, too.
  function jobAt(room, x, y) {
    const near = JOBS.map((job, i) => { const at = job.spot(room.box); return { i, far: Math.max(Math.abs(x - at.x) / (at.wide / 2 + px(8)), Math.abs(y - at.y) / (at.tall / 2 + px(8))) }; }).sort((a, b) => a.far - b.far)[0];
    return near.far <= 1 ? near.i : -1;
  }

  // You tapped "What's next?", and your finger goes on and on in that same spot? Then it means the page before, and not the boxes that stand there now. So this spot has to rest first (RESTS).
  // Every other spot counts, and after KEEPS_ON seconds you saw the page long enough. A key that goes on is a spot, too.
  // tapSpots, keySpot and SAME_SPOT are in game.js: what was touched a moment ago, and when, and how far a finger wobbles.
  function rememberTouches(room) {
    const now = performance.now(), at = last => Math.min(0, (last - now) / 1000), glass = canvas.getBoundingClientRect();      // at: 0 is now, -1 was a second ago
    room.my.touched = tapSpots.map(one => ({ x: (one.x - glass.left) / view.scale, y: (one.y - glass.top) / view.scale - view.sky, at: at(one.last) }));
    room.my.key = { at: at(keySpot.last) };
  }
  function goesOn(room, spots) {
    const early = room.beatTime < KEEPS_ON && spots.some(one => room.time - one.at < RESTS);
    for (const one of spots) one.at = room.time;
    return early;
  }

  addHand("weekChoose", {
    quietIsRight: true,                                    // it waits for ever
    start: rememberTouches,
    tap(room, beat, x, y) {
      const near = room.my.touched.filter(one => Math.hypot(x - one.x, y - one.y) < px(SAME_SPOT));
      if (goesOn(room, near) || room.beatTime < CHOOSE_FROM) return;
      if (!JOBS[room.glow]) {                              // the keys walked to Back, and now you use a finger. So the next key does not leave the room
        room.glow = nextJob();
        room.say(wordsFor(room, room.glow));
      }
      if (back.isOn(room, x, y)) return back.go(room);
      const i = jobAt(room, x, y);
      if (i >= 0) this.pick(room, i);
    },
    // Keys: the light walks from one thing to the next, and Back is one of them, too.
    key(room, beat, name) {
      const all = JOBS.length + 1;
      if (name === "left" || name === "right") {
        room.glow = (room.glow + (name === "left" ? all - 1 : 1)) % all;
        Sound.play("select");
        room.say(JOBS[room.glow] ? wordsFor(room, room.glow) : "");      // on Back it says nothing
        room.my.key.at = -RESTS;                           // you look around, so the next key means this page
      }
      if (name !== "jump" || goesOn(room, [room.my.key]) || room.beatTime < CHOOSE_FROM) return;
      if (JOBS[room.glow]) this.pick(room, room.glow); else back.go(room);
    },
    pick(room, i) {
      const { how, after } = room, job = JOBS[i];
      Sound.play("pop");
      if (!how.practice) tookTurn(job.id);
      room.say("");                                        // the keys said something a moment ago? The room must not wait until you read it
      room.after = () => Weeks.show.goOn(job.room, after, { ...how, job: job.id, hadDay: false });
      room.done();
    },
    hint(brush, room) {
      if (!JOBS[room.glow]) return;                        // the light is on Back
      const { x, y, tall } = JOBS[room.glow].spot(room.box), beat = room.time % 2.4;
      brush.globalAlpha = 0.85;
      if (room.byKeys) return drawKeys(brush, ["jump"], beat % 1 < 0.5 ? ["jump"] : [], x, y + tall * 0.36);
      drawThumb(brush, SHOW_TAP.thumb, beat, x, y + tall * 0.3, Math.max(1.5, px(1.6)));
    },
    play(room) { const at = JOBS[nextJob()].spot(room.box); return [["wait", RESTS + 0.1], ["tap", at.x, at.y]]; }
  });

  // The board hangs on two cords in front of the first window. It hides all of what hangs there from your big days, and nothing that stands on the floor (weekbigday.js).
  // Around it there is room for the yellow frame: under the button Back, and over the new mats.
  function boardSpot(area) {
    const { roof, foot } = CHAPTERS.nextpage.loft.places(area), up = area.upright, tall = (foot - roof) * (up ? 0.54 : 0.48);
    return { x: area.left + (up ? 193 : 170), y: roof + (foot - roof) * (up ? 0.49 : 0.495), wide: tall * (up ? 1.2 : 1.18), tall };
  }
  function paintBoardThing(brush, { x, y, wide, tall }, on, t, area) {
    const { roof } = CHAPTERS.nextpage.loft.places(area), size = tall / 128;
    const edge = calmMotion ? 9 : 9 + Math.sin(t * 5) * 2;
    if (on) for (const [color, thick] of [[INK, 14], [YELLOW, 7]]) {      // the yellow frame: tap me!
      brush.beginPath();
      roundBox(brush, x - wide / 2 - edge, y - tall / 2 - edge, wide + edge * 2, tall + edge * 2, 14);
      brush.lineWidth = thick;
      brush.strokeStyle = color;
      brush.stroke();
    }
    for (const side of [-1, 1]) line(brush, x + side * wide * 0.36, roof + 6, x + side * wide * 0.36, y - tall / 2, 5, INK);
    inked(brush, () => roundBox(brush, x - wide / 2, y - tall / 2, wide, tall, 8), "#b5763f", 5, INK);
    brush.save();
    brush.translate(x, y);
    brush.scale(size * wide / tall / 1.18, size);
    inked(brush, () => brush.rect(-66, -55, 132, 110), CREAM, 4, INK);
    box(brush, -63, -52, 61, 104, SUN);
    box(brush, 2, -52, 61, 104, MOON);
    ["y", "d", "s", "c"].forEach((kind, i) => {
      const cx = i % 2 ? 32.5 : -32.5, cy = i < 2 ? -26 : 26;
      inked(brush, () => roundBox(brush, cx - 27, cy - 22, 54, 44, 6), "#fffdf6", 3.2, INK);
      drawSign(brush, kind, cx, cy, 17);
    });
    brush.restore();
  }

  function drawChoice(brush, room, t) {
    const { box: area } = room;
    Weeks.show.wall(brush, room, t);
    const you = Weeks.show.besideDoor(area, 1);
    drawPerson(brush, "you", "stand", you.x, you.y, t, { size: you.size, flip: true });
    JOBS.forEach((job, i) => {
      const at = job.spot(area), on = room.glow === i;
      if (on) glow(brush, at.x, at.y, Math.max(at.wide, at.tall) * 0.95, "255, 232, 150", calmMotion ? 0.95 : 0.85 + Math.sin(t * 3) * 0.15);
      job.paint(brush, at, on, t, area);
    });
    back.draw(brush, room, room.byKeys && room.glow === JOBS.length);
  }


  // ==========================================================
  //  8. THE WAY IN: My room and Quick play
  // ==========================================================

  let opened = false;                                      // the paper glows until you opened it once today
  const paperCalls = () => !opened || Boolean(roomNews.now && roomNews.now.onPaper);      // is the news in My room about this paper (onPaper: true)? Then it glows again

  function openWeek() {
    opened = true;
    Sound.play("paper");
    goToClass("weekRoom");
  }

  WALL_BUTTONS.push({ id: "homeWeek", what: "week", name: "A week at the studio", there: () => paperHangsHere() && !afterHome, press: openWeek });
  plugIn("wall", (ctx, now, place) => { const at = paperHangsHere() && place("week"); if (at) hangPaper(ctx, at, now.t); });
  ROOM_NEWS.push({
    id: "week", big: true, ready: () => Story.isLit("nextpage") && homePlace() === "mural",
    words: "a week to plan!", picture: paperOnButton, hello: "There's a new paper on the wall!", toast: "New in My room: a week to plan!"
  });
  const paperHangsHere = () => hasCome("week") && homePlace() === "mural";

  // The small paper on the bricks. A little longer than it has to be, a little crooked, and it swings in the wind of the door.
  // It shines until you opened it, and again when it has something new. After a hard chapter it only hangs there (isQuiet in plugs.js). In a visit of the Story too, because there you can not open it (afterHome).
  function hangPaper(ctx, { x, y, wide, tall }, t) {
    const quiet = Boolean(afterHome) || typeof isQuiet !== "undefined" && isQuiet();
    if (paperCalls() && !quiet) glow(ctx, x + wide / 2, y + tall / 2, wide * 1.7, "255, 226, 130", calmMotion ? 0.8 : 0.75 + Math.sin(t * 2.4) * 0.25);
    ctx.save();
    ctx.translate(x + wide / 2, y);
    ctx.rotate(-0.052 + (calmMotion ? 0 : Math.sin(t * 1.4) * 0.0175));
    ctx.scale(wide / 58, wide / 58);
    paintSmallWeek(ctx, tall / wide * 58);
    ctx.restore();
  }

  // The small picture on the button "My room" of the first screen: the same paper.
  function paperOnButton(brush, wide, tall) {
    brush.translate(wide / 2, tall * 0.13);
    brush.rotate(-0.052);
    brush.scale(wide / 68, wide / 68);
    paintSmallWeek(brush, 60);
  }

  // 58 steps wide, and 0, 0 is the middle of its upper edge.
  function paintSmallWeek(ctx, tall) {
    inked(ctx, () => { ctx.moveTo(-29, 0); ctx.lineTo(29, 0); ctx.lineTo(29, tall - 7); ctx.quadraticCurveTo(26, tall + 3, 15, tall); ctx.lineTo(-29, tall); ctx.closePath(); }, CREAM, 3.4, INK);
    box(ctx, -25, 5, 23, tall - 11, SUN);
    box(ctx, 2, 5, 23, tall - 13, MOON);
    inked(ctx, () => circle(ctx, -13.5, 12, 4.6), YELLOW, 2, INK);
    paintMoonSmall(ctx);
    ["y", "d", "s", "c", "y", "d"].forEach((kind, i) => inked(ctx, () => roundBox(ctx, i % 2 ? 5 : -22, 21 + Math.floor(i / 2) * 11.5, 17, 8, 4), KINDS[kind].color, 2, INK));
    for (const side of [-1, 1]) { ctx.save(); ctx.translate(side * 25, 0); ctx.rotate(side * 0.6); box(ctx, -9, -4, 18, 8, "rgba(255, 210, 63, 0.95)"); ctx.restore(); }
  }
  const paintMoonSmall = ctx => { ctx.save(); ctx.translate(13, 12); ctx.scale(0.3, 0.3); ctx.lineWidth = 6; paintMoon(ctx, 0, 0); ctx.restore(); };

  // ---------- one more card in Quick play, when the last lamp is lit ----------

  let cardIsThere = false;
  function bringCard() {
    if (cardIsThere || !Story.isLit("nextpage")) return;
    cardIsThere = true;
    Quick.add({ id: "muralpark", room: "weekRoom", name: "A week at the studio", youAt: 0.19, picture: paintCard });
  }
  addEventListener("DOMContentLoaded", bringCard);
  plugIn("bank", bringCard);                               // every page of the game comes through here, also right after the last lamp

  // The wall of the studio, and on it the week.
  function paintCard(brush, wide, tall) {
    const size = tall / 200, at = { left: -wide / size / 2, right: wide / size / 2 };
    brush.save();
    brush.translate(wide / 2, 0);
    brush.scale(size, size);
    paintCardWall(brush, at);
    brush.translate(Math.min(44, at.right - 88), 0);       // a little to the right, because you stand on the left
    paintCardWeek(brush);
    brush.restore();
  }

  function paintCardWall(brush, { left, right }) {
    box(brush, left, 0, right - left, 200, "#b8644a");
    for (let row = 0; row < 11; row++) for (let x = left - 30 + row % 2 * 17; x < right; x += 34) box(brush, x, row * 14, 31.5, 11.5, kit.pick(["#c97a58", "#c06a4d", "#d08463"], Math.round(x) + row * 31, 7));
    box(brush, left, 152, right - left, 50, "#d9c9b4");
    box(brush, left, 149, right - left, 5, "#8a5a3c");
    drawLampString(brush, left - 10, 8, right + 10, 8, 1, 0);
  }

  function paintCardWeek(brush) {
    box(brush, -76, 40, 160, 108, "rgba(43, 18, 48, 0.3)");
    inked(brush, () => roundBox(brush, -82, 33, 164, 108, 5), CREAM, 5, INK);
    box(brush, -78, 37, 76, 100, SUN);
    box(brush, 2, 37, 76, 100, MOON);
    ["y", "d", "s", "c"].forEach((kind, i) => {
      const x = i % 2 ? 6 : -74, y = 41 + Math.floor(i / 2) * 48;
      inked(brush, () => roundBox(brush, x, y, 68, 44, 7), "#fffdf6", 3.4, INK);
      drawSign(brush, kind, x + 34, y + 22, 19);
    });
    paintTape(brush, -76, 34, -0.5, 0.7);
    paintTape(brush, 76, 34, 0.5, 0.7);
  }

  // show: weekdoors.js puts its painting in here. rule and deal are here so that a test can try every plan of every week.
  return {
    open: openWeek, keep: keepWeek, back, FULL, jobs: JOBS, kinds: KINDS,
    get done() { return boxes.weeks.done; },
    get evenings() { return evenings(); },
    thumb: drawTurnedThumb, liesOn, sign: drawSign, signsOf, show: null,
    rule: whoGoesWhere, deal: dealAgain
  };
})();
