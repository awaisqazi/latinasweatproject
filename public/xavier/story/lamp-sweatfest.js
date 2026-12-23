// ============================================================
//  LAMP 13: SET UP, THEN SWEAT FEST
//  The street at sunrise, empty. Tap a spot, and friends run
//  over and build it. Then the long day begins.
//
//  It can not go wrong. If nobody taps, the friends start by
//  themselves, and the street is ready in about 40 seconds.
//
//  Try this: change THINGS and see who comes running.
// ============================================================

(function () {
  const kit = Art.kit;

  // What you can set up. crew: who comes running. sound: what you hear when it stands.
  // wakes: a place in the level. Because you set this up, the people closest to it are awake before you get there.
  const THINGS = [
    { id: "tentLeft",  crew: ["friend0", "friend1"], sound: "toot", wakes: 2200 },            // mats: the first people on the street
    { id: "water",     crew: ["kid0", "kid1"], sound: "splash", wakes: 3360 },                // cups: where the runners have a water break. A third kid is on the way
    { id: "music",     crew: ["vero"], sound: "horn", wakes: 7000 },                          // the speaker: next to Vero
    { id: "pad",       crew: ["friend4"], sound: "power", wakes: 5360 },                      // the pad that glows: next to the first one
    { id: "tentRight", crew: ["friend2", "friend3"], sound: "toot", wakes: 9040 }             // the bowls that hum: next to the others
  ];
  const SLOWEST = "kid2";           // she comes when everything stands. The slowest runner gets the loudest cheer
  const SLOW_RUN = 2.4;             // seconds. She needs that long to cross the whole street
  const CHEER = 1.9;                // seconds that everybody cheers when she is there
  const NOBODY_TAPS = 6;            // seconds. Then the friends start with the next spot by themselves
  const RUN_IN = 0.9;               // seconds to run over
  const BUILD = 0.8;                // seconds until it stands
  const LONGEST_SPOT = 7;           // seconds. Busy fingers that hit no spot do not stop the friends
  const ROW_STANDS = 2.4;           // seconds until the friends stand in a row and hold the ribbon. No tap can skip that
  const LINE_FIRST = 2.5;           // seconds. The question stands alone that long. Then the two buttons come
  const LOOK_FIRST = 1.2;           // seconds. So long the buttons rise from below. A tap counts when they stand still
  const HANDS_STILL = 1;            // seconds. Did your fingers rest that long? Then one tap is an answer. If not, it takes two on the same button
  const ANSWER_TIME = 12;           // seconds. After that the spot just stays open
  const HEARD = 4;                  // seconds. But when you touched a button only once, it waits a bit longer for your second tap
  const HELLO = 1.3;                // seconds. So long somebody waves back when you touch them
  const TEAM = "fiesta";            // how the team is called in your saved story

  const INK = "#2b1b33", CREAM = "#fff4e1", GOLD = "#ffd166", CORAL = "#ff7a59", PINK = "#e63e8c", TEAL = "#2ec4b6", VIOLET = "#5b3fa0";
  const PARTY = [GOLD, CORAL, PINK, TEAL, "#ffffff"];
  const WORKER = { tentLeft: [-64, 60], tentRight: [-64, 60], water: [-94, -52], music: [-62], pad: [0] };      // where the crew stands, next to the thing
  const REACH = { tentLeft: [102, 190], tentRight: [102, 190], water: [80, 128], music: [36, 114], pad: [64, 30] };      // how big each thing is: to each side, and up

  const isMember = () => boxes.story.teams.includes(TEAM);
  const soft = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const springy = part => part >= 1 ? 1 : part <= 0 ? 0 : 1 - Math.cos(part * Math.PI * 2.5) * (1 - part) * (1 - part);

  // ---------- where everything stands. We ask every time, because a phone can turn ----------

  // An upright phone has room below: the row stands under everything that you built.
  // A phone on its side has room left and right: the water and the pad go to the outside, and the row stands in the middle.
  // row: where their feet are. On its side the two buttons come up right below, so all feet stay free above them.
  function places(box) {
    const { upright: up, middle: m, wide, left, right, bottom } = box, roomy = !up && wide > 1100;
    const button = Math.max(44 / view.scale, 52);                                 // how tall a button is. On a small screen a finger needs more steps
    const tents = up ? Math.min(180, wide * 0.262) : roomy ? wide * 0.21 : wide * 0.33, sides = up ? 160 : roomy ? wide / 2 - 142 : 168;
    const back = up ? 304 : 280, front = up ? 484 : 358, row = up ? 650 : bottom - 64 - button / 2, apart = up ? 86 : Math.min(98, wide * 0.1), free = m + apart / 2;
    return {
      up, big: up ? 1.16 : 1, foot: up ? 196 : 190, row, apart, size: up ? 1.5 : 1.12,      // big: an upright phone is narrow, so there everything is a bit bigger
      tentLeft: { x: m - tents, y: back }, tentRight: { x: m + tents, y: back }, music: { x: m, y: up ? back + 76 : back - 16 }, water: { x: m - sides, y: front }, pad: { x: up ? m + 188 : m + sides, y: up ? front - 26 : front },
      you: { x: up ? m - 66 : m - 88, y: bottom - 24 }, list: { x: up ? m + 34 : m + 60, y: up ? 664 : 500 },
      youLater: up ? { x: m - 34, y: bottom - 20 } : { x: Math.max(left + 58, m - 390), y: bottom - 24 },
      listLater: up ? { x: Math.min(right - 82, m + 226), y: 414 } : { x: Math.min(right - 62, m + 390), y: roomy ? row + 14 : row },
      freeSpot: { x: free, y: row },
      yes: { x: up ? m - 188 : free - 150, y: bottom - (up ? 84 : 48) }, no: { x: up ? m + 188 : free + 150, y: bottom - (up ? 84 : 48) }      // on its side the free spot is right between them
    };
  }
  const rowSpot = (at, i) => ({ x: at.freeSpot.x + (i > 2 ? i - 2 : i - 3) * at.apart, y: at.row });      // three friends, the free spot, two friends

  // ---------- setting up ----------

  const placed = (room, id) => room.my.up.find(one => one.id === id);
  const missing = room => THINGS.filter(one => !placed(room, one.id));
  const howFar = (room, id) => { const one = placed(room, id); return one ? soft((room.time - one.at - RUN_IN * 0.8) / BUILD) : 0; };      // 0 is a chalk line, 1 stands

  function setUp(room, id) {
    const thing = THINGS.find(one => one.id === id);
    if (!thing || placed(room, id)) return;
    room.my.up.push({ id, at: room.time });
    Sound.play("whoosh");
    room.laterInRoom(RUN_IN + BUILD * 0.7, () => { Sound.play(thing.sound); Sound.setLight(Math.min(1, 0.2 + room.my.up.length * 0.16)); });
  }

  // One beat for each thing. Whoever did it, there is one more on the street when the beat ends.
  const buildBeats = THINGS.map((_, n) => ({
    hand: "sweatfestTap", patience: NOBODY_TAPS, most: LONGEST_SPOT, say: n ? "" : "Tap a spot.",
    spots: room => { const at = places(room.box); return missing(room).map(({ id }) => ({ id, x: at[id].x, y: at[id].y - 34 * at.big, size: 46 })); },
    each: (room, id) => setUp(room, id),
    done: room => { while (room.my.up.length <= n) setUp(room, missing(room)[0].id); }
  }));

  // ---------- the hands of this room. Everybody and everything you touch says hello ----------

  // Like "tap", but only the bare street is a miss. The chalk lines of a tent are as good as its ring.
  addHand("sweatfestTap", {
    ...HANDS.tap,
    down(room) { room.my.byKeys = false; },
    key(room, beat, name) {                                                       // the first key only shows where you are
      const first = !room.my.byKeys && room.spots().length > 1;
      room.my.byKeys = true;
      if (!first) HANDS.tap.key.call(this, room, beat, name);
    },
    tap(room, beat, x, y) {
      const spot = room.spotAt(x, y) || (!whoIsAt(room, x, y) && missing(room).find(one => isOn(room, one.id, x, y)));
      if (spot) this.pick(room, beat, spot); else if (!sayHello(room, x, y)) room.miss();
    },
    play(room) { const [spot] = room.spots(); return [["wait", 0.3], ["tap", spot.x, spot.y]]; }
  });

  // Something nice happens, and no tap can skip it.
  addHand("sweatfestLook", {
    quietIsRight: true,
    step(room, beat) { if (room.beatTime > beat.seconds + room.wait) room.done(); },
    tap(room, beat, x, y) { sayHello(room, x, y); },
    play: () => [["wait", 0.5]]
  });

  // The question. Both answers are good ones, so the buttons are the same size and no big thumb shows what to press.
  // They always come, also when your fingers are busy with the friends in the row.
  // It must be a real answer, never an accident. So a tap counts when your fingers rested before it, or when it is the second one on the same button.
  // A tap that does not count yet is still heard: the button ducks and glows. With keys, the first one only shows where you are.
  addHand("sweatfestAsk", {
    quietIsRight: true,
    start(room) { room.glow = -1; Object.assign(room.my, { buttonsAt: 0, still: 0, rested: false, before: "", heardAt: -9 }); },
    step(room) {
      const { my } = room;
      my.still = room.quiet;                                                      // how long no finger moved
      if (!my.buttonsAt && room.beatTime > LINE_FIRST) { my.buttonsAt = room.time; Sound.play("bubble"); }
      if (my.buttonsAt && room.time > Math.max(my.buttonsAt + ANSWER_TIME, my.heardAt + HEARD)) room.done();
    },
    down(room) { room.my.rested = room.my.still > HANDS_STILL; },
    tap(room, beat, x, y) {
      const { my } = room, open = my.buttonsAt && isFreeSpot(room, x, y), button = room.spotAt(x, y), id = open ? "yes" : button ? button.id : "";
      const sure = id && (id === my.before || my.rested && !open);                // you tapped the free spot itself? That is like the first tap on "I'm in!"
      my.before = id;
      if (!id) sayHello(room, x, y); else if (sure) this.pick(room, id); else heard(room, id);
      if (open) room.my.hello.free = room.time;
    },
    key(room, beat, name) {
      const all = room.spots();
      if (!all.length || name === "spin") return;
      if (name === "jump" && room.glow >= 0) return this.pick(room, all[room.glow].id);
      room.glow = room.glow === 0 ? 1 : 0;
    },
    pick(room, id) {
      if (room.time - room.my.buttonsAt < LOOK_FIRST) return heard(room, id);      // too soon
      Sound.play("pop");
      room.my.answer = id;
      room.done();
    },
    play(room) { const { yes } = places(room.box); return [["wait", LINE_FIRST + LOOK_FIRST + 0.3], ["tap", yes.x, yes.y]]; }
  });

  // The button says: I felt that. The friends wave, whichever one it was.
  function heard(room, id) { Object.assign(room.my, { heardAt: room.time, before: id }); wave(room, TEAM_ROW); }

  // The buttons rise from below. When a tap does not count yet, the button ducks, and then it nods: once more?
  function askButtons(room) {
    const { my, time } = room, at = places(room.box), rise = (1 - soft((time - my.buttonsAt) / LOOK_FIRST)) * 130;
    const duck = id => id !== my.before ? 0 : time - my.heardAt < 0.4 ? Math.sin((time - my.heardAt) / 0.4 * Math.PI) * 14 : calmMotion ? 0 : Math.sin((time - my.heardAt - 0.4) * 5) * 4;
    return my.buttonsAt ? [["yes", "I'm in!"], ["no", "Not today"]].map(([id, name]) => ({ id, name, x: at[id].x, y: at[id].y + rise + duck(id) })) : [];
  }

  // ---------- the team. You did its job already, so now they ask you ----------

  const TEAM_ROW = ["friend0", "friend1", "friend2", "friend3", "friend4"], TEAM_LINE = "That was the Fiesta team's job. Some people help like that all year.";
  const standInRow = room => { room.my.rowAt = room.time; };

  // Nobody answers? Then the spot stays open, the same as with "Not today". That costs nothing, and next time they ask again.
  const askBeats = [
    { hand: "sweatfestLook", seconds: ROW_STANDS, start: standInRow, say: TEAM_LINE },
    { seconds: 5.5, say: TEAM_LINE },                                             // the same words stay. Now a tap goes on
    { hand: "sweatfestAsk", say: "There's a spot on the team for you.",
      spots: askButtons,
      done(room) {
        if (room.my.answer !== "yes") { room.my.openAt = room.time; return Sound.play("chime"); }
        room.my.joinedAt = room.time;
        if (!isMember()) boxes.story.teams.push(TEAM);
        keepBox("story");
        Sound.play("ribbon");
      } },
    { hand: "sweatfestLook", seconds: 3.4, slow: true, say: room => room.my.answer === "yes" ? "Welcome to the team!" : "Okay! The spot stays open.",
      start: room => { if (room.my.answer === "yes") Sound.play("cheer"); } }
  ];

  // You are on the team already? Then nobody has to tell you. You walk to your spot, and everybody cheers.
  const memberBeats = [{ hand: "sweatfestLook", seconds: 4.6, start: room => { standInRow(room); room.laterInRoom(1, () => Sound.play("ribbon")); } }];

  // Everything stands, and one kid is still on her way. She crosses the whole street, everybody waits for her, and then comes the loudest cheer of the day.
  function lastOneComes(room) {
    const starts = RUN_IN + BUILD * 0.6;
    room.my.slowestFrom = room.time + starts;
    room.laterInRoom(starts + 0.3, () => Sound.play("giggle"));
    room.laterInRoom(starts + SLOW_RUN, () => { room.my.cheerAt = room.time; Sound.play("cheer"); });
  }

  const beats = () => [
    ...buildBeats,
    { hand: "sweatfestLook", seconds: RUN_IN + BUILD * 0.6 + SLOW_RUN + 1.4, start: lastOneComes },
    ...(isMember() ? memberBeats : askBeats)
  ];

  addRoom("sweatfestSetUp", {
    chapter: "sweatfest", name: "Set Up", music: "sweatfest", place: "sweatfest",
    start() {
      Sound.setLight(0.2);
      return { friends: MyClass.list(5), kids: [931, 937, 944].map((n, i) => ({ ...People.make(n, "street", "shoes"), size: 0.6 + i * 0.03 })), fresh: News.newFaces("sweatfest").slice(0, 3),
               up: [], hello: {}, day: 0, answer: "", member: isMember() };
    },
    beats,
    step(room, dt) { room.my.day += (room.my.up.length / THINGS.length - room.my.day) * Math.min(1, dt * 0.8); },      // the sun comes up while you work
    draw
  });


  // ==========================================================
  //  WHO IS WHERE
  // ==========================================================

  // Somebody from a crew: runs over, builds, cheers, and then has fun. Later the friends stand in a row.
  function worker(room, thing, i) {
    const { my, time } = room, at = places(room.box), one = placed(room, thing.id), who = thing.crew[i], spot = at[thing.id];
    if (!one) return null;
    const age = time - one.at, to = { x: spot.x + WORKER[thing.id][i] * at.big, y: spot.y + (thing.id === "water" && i ? 15 : 7) };
    const fromLeft = to.x < room.box.middle, edge = fromLeft ? room.box.left - 60 : room.box.right + 60;
    const now = { who, x: to.x, y: to.y, pose: afterwards(thing.id, i), flip: to.x > spot.x, up: thing.id === "pad" ? 10 * at.big : 0 };
    if (age < RUN_IN) Object.assign(now, { x: edge + (to.x - edge) * (age / RUN_IN), pose: "walk", flip: !fromLeft, up: 0 });
    else if (age < RUN_IN + BUILD) now.pose = thing.id === "music" || thing.id === "pad" ? "talk" : "cheer";
    else if (allCheer(room)) now.pose = "cheer";
    return my.rowAt && who.startsWith("friend") ? inRow(room, now, Number(who[6])) : now;
  }
  // Everybody cheers while the last one comes, and most of all when she is there.
  const allCheer = ({ my, time }) => my.slowestFrom && time > my.slowestFrom + 0.4 && time < my.slowestFrom + SLOW_RUN + CHEER;
  const afterwards = (id, i) => ({ tentLeft: ["wave", "stand"], tentRight: ["stand", "wave"], water: ["talk", "wave"], music: ["dance"], pad: ["dance"] })[id][i];

  // The last one. She comes from the far end and runs along the whole street to the water.
  function slowestNow(room) {
    const { my, time, box } = room, { water, big } = places(box), part = my.slowestFrom ? (time - my.slowestFrom) / SLOW_RUN : 0;
    if (part <= 0) return null;
    const to = water.x + 96 * big, from = box.right + 50, around = Math.sin(Math.min(1, part) * Math.PI) * 28;      // she runs around the pad, not over it
    return { who: SLOWEST, x: from + (to - from) * Math.min(1, part), y: water.y + 11 + around, flip: true, pose: part < 1 ? "walk" : allCheer(room) ? "cheer" : "wave" };
  }

  // The friends who built with you come to the front and hold up the ribbon.
  function inRow(room, now, n) {
    const part = soft((room.time - room.my.rowAt - n * 0.08) / 1.1), to = rowSpot(places(room.box), n);
    const { joinedAt, openAt } = room.my, done = joinedAt && room.time - joinedAt > 0.8 ? "cheer" : openAt ? "wave" : "stand";      // not today? They wave, and that is that
    return { ...now, x: now.x + (to.x - now.x) * part, y: now.y + (to.y - now.y) * part, up: now.up * (1 - part), flip: part < 1 ? to.x < now.x : n > 2, pose: part < 1 ? "walk" : done, inRow: part > 0.35 };      // from there on they are in front of everything they built
  }

  // Xochi, or a drawing in one piece, is as wide as she is tall. So she is a bit smaller here and stands a bit in front of the row: then you see every face.
  function youNow(room) {
    const { my, time } = room, at = places(room.box), part = my.rowAt ? soft((time - my.rowAt) / 1) : 0, wide = heroNow().noArms, own = !wide ? 1 : at.up ? 0.7 : 0.74;
    const from = at.you, to = wide && at.up ? { x: room.box.middle, y: at.youLater.y } : at.youLater, spot = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, size: (at.up ? 1.5 : 1.4) * own, pose: part > 0 && part < 1 ? "walk" : "stand" };
    if (spot.pose === "stand") spot.pose = allCheer(room) ? "cheer" : my.openAt ? "wave" : "stand";
    if (my.member && my.rowAt) my.joinedAt = my.joinedAt || my.rowAt + 1;         // you are on the team already, so you know where to stand
    if (!my.joinedAt || time < my.joinedAt) return spot;
    const step = soft((time - my.joinedAt) / 0.8), free = at.freeSpot;
    return { x: spot.x + (free.x - spot.x) * step, y: spot.y + (free.y + (!wide ? 0 : at.up ? 26 : 18) - spot.y) * step, size: spot.size + (at.size * own - spot.size) * step, pose: step < 1 ? "walk" : "cheer", inRow: step === 1 };
  }

  // Margarita has the plan, and she stands where she can see everything. Later she makes room for the row.
  function herNow(room) {
    const at = places(room.box), part = room.my.rowAt ? soft((room.time - room.my.rowAt) / 1.2) : 0, { list, listLater } = at;
    return { x: list.x + (listLater.x - list.x) * part, y: list.y + (listLater.y - list.y) * part, size: at.up ? 1.45 : 1.25, pose: part > 0 && part < 1 ? "walk" : allCheer(room) ? "cheer" : "stand" };
  }

  // Did people see you in the news? Then up to three of them come, too. They stand where your friends just were.
  const NEWCOMERS = [["tentLeft", -62, -1], ["tentRight", -64, 1], ["tentLeft", 66, -1]];      // under which tent, how far from its middle, and from which side they come
  function newcomer(room, i) {
    const [tent, dx, side] = NEWCOMERS[i], at = places(room.box), part = room.my.rowAt ? soft((room.time - room.my.rowAt - 0.7 - i * 0.4) / 1.5) : 0;
    const edge = side < 0 ? room.box.left - 60 : room.box.right + 60, to = at[tent].x + dx * at.big;
    return { who: "new" + i, tent, here: part > 0, x: edge + (to - edge) * part, y: at[tent].y + 5, pose: part < 1 ? "walk" : room.my.joinedAt ? "cheer" : "wave", flip: part < 1 && side > 0 };
  }


  // ==========================================================
  //  HELLO! Touch somebody, and they wave back
  // ==========================================================

  // Everybody who is here now, and how big they are.
  function everybody(room) {
    const { size } = places(room.box), crew = THINGS.flatMap(thing => thing.crew.map((_, i) => worker(room, thing, i))).concat(slowestNow(room)).filter(Boolean);
    const list = [...room.my.fresh.map((_, i) => newcomer(room, i)).filter(one => one.here), ...crew].map(one => ({ ...one, size: one.who.startsWith("kid") ? size * 0.65 : size }));
    if (heroNow().id !== "margarita") list.push({ ...herNow(room), who: "margarita" });
    return [...list, { ...youNow(room), who: "you" }];
  }

  // Who is under your finger? Of two people, the one in front. That is who stands lower in the picture.
  function whoIsAt(room, x, y) {
    const half = 22 / view.scale;
    return everybody(room).sort((a, b) => b.y - a.y).find(one => Math.abs(one.x - x) < Math.max(half, one.size * 28) && y < one.y + 6 && y > one.y - Math.max(half * 2, one.size * 108));
  }

  function isOn(room, id, x, y) {
    const at = places(room.box), [side, high] = REACH[id];
    return Math.abs(at[id].x - x) < side * at.big && y < at[id].y + 14 && y > at[id].y - high * at.big;
  }

  // Your finger is on the free spot in the row.
  function isFreeSpot(room, x, y) {
    const { x: middle, y: ground } = places(room.box).freeSpot;
    return Boolean(room.my.rowAt) && Math.abs(x - middle) < Math.max(36, 22 / view.scale) && y > ground - 70 && y < ground + 18;
  }

  function wave(room, all) { for (const who of all) room.my.hello[who] = room.time; Sound.play("join"); }

  // Gives back false when there is only street.
  function sayHello(room, x, y) {
    const one = whoIsAt(room, x, y), thing = !one && THINGS.find(({ id }) => placed(room, id) && isOn(room, id, x, y));
    if (!one && !thing && isFreeSpot(room, x, y)) { room.my.hello.free = room.time; Sound.play("bubble"); return true; }
    if (!one && !thing) return false;
    const name = one ? one.who : thing.id;
    room.my.hello[name] = room.time;
    if (one || howFar(room, name) === 1) Sound.play(one ? { margarita: "paper", you: "boing" }[name] || (name.startsWith("kid") ? "giggle" : "join") : thing.sound);
    return true;
  }

  const ago = (room, name) => room.time - (room.my.hello[name] ?? -9);
  const hopOf = (room, name) => { const part = ago(room, name) / 0.45; return part < 1 ? Math.sin(part * Math.PI) : 0; };      // up to 1, and down again
  const helloPose = (room, name, pose) => ago(room, name) > HELLO || pose === "walk" ? pose : pose === "wave" ? "cheer" : "wave";
  const jump = (room, name) => calmMotion ? 0 : hopOf(room, name) * 15;


  // ==========================================================
  //  THE PICTURE
  // ==========================================================

  const lookFor = (my, who) => who.startsWith("friend") ? my.friends[Number(who[6])] : who.startsWith("kid") ? my.kids[Number(who[3])] : who.startsWith("new") ? my.fresh[Number(who[3])] : who;

  function drawWorker(brush, room, one, t) {
    const who = lookFor(room.my, one.who), more = { size: places(room.box).size, flip: one.flip, shoes: true }, pose = helloPose(room, one.who, one.pose), y = one.y - (one.up || 0) - jump(room, one.who);
    const there = who && drawPerson(brush, who, pose, one.x, y, t + (one.tent ? NEWCOMERS.length : one.x), more);
    if (!there && one.who === "vero") drawPerson(brush, "mate5", pose, one.x, y, t, more);      // you are Vero today? Then a friend looks after the music
  }

  function drawYou(brush, room, you, t) { drawPerson(brush, "you", helloPose(room, "you", you.pose), you.x, you.y - jump(room, "you"), t, { size: you.size }); }

  // A thing on the street is painted around 0, 0. When you touch it, it hops and shines.
  function drawThing(brush, room, id, spot, t) {
    const far = howFar(room, id), hop = far === 1 ? hopOf(room, id) : 0, { big } = places(room.box), grow = big * (calmMotion ? 1 : 1 + hop * 0.07);
    brush.save();
    brush.translate(spot.x, spot.y);
    if (hop) kit.glow(brush, 0, -REACH[id][1] * 0.5 * big, 150 * big, "255, 244, 200", hop * 0.8);
    brush.scale(grow, grow);
    if (!placed(room, id) || far < 0.05) drawChalk(brush, id); else PICTURES[id](brush, { x: 0, y: 0 }, far, t, room);
    brush.restore();
  }

  function draw(brush, room, t) {
    const { box, my } = room, at = places(box), crews = THINGS.map(thing => thing.crew.map((_, i) => worker(room, thing, i)).filter(Boolean));
    const team = crews.flat().filter(one => one.inRow), at2 = id => crews[THINGS.findIndex(one => one.id === id)].filter(one => !one.inRow);
    room.painted(brush, "sky", paintSky);
    drawSun(brush, box, at, my.day);
    drawBirds(brush, box, at, t);
    room.painted(brush, "street", paintStreet);
    drawFlags(brush, room, at, t);
    for (const id of ["tentLeft", "tentRight", "music", "water", "pad"]) {
      drawThing(brush, room, id, at[id], t);
      for (const one of at2(id)) drawWorker(brush, room, one, t);
      my.fresh.forEach((_, i) => { const one = newcomer(room, i); if (one.here && one.tent === id) drawWorker(brush, room, one, t); });
    }
    const last = slowestNow(room);
    if (last) drawWorker(brush, room, last, t);
    drawList(brush, room, t);
    if (my.rowAt) drawFreeSpot(brush, room, at, t);
    for (const one of team) drawWorker(brush, room, one, t);
    const you = youNow(room);
    if (you.inRow) drawYou(brush, room, you, t);
    if (my.rowAt && team.length) drawTeamRibbon(brush, room, at, t);
    if (my.day < 0.98) drawDusk(brush, room, 1 - my.day);
    if (!you.inRow) drawYou(brush, room, you, t);
    if (my.before && room.beat.hand === "sweatfestAsk") for (const one of room.spots()) if (one.id === my.before) kit.glow(brush, one.x, one.y, one.wide * 0.85, "255, 226, 120", 1);      // this one heard you. Once more, and it counts
    if (my.cheerAt) drawPaperBits(brush, box, t - my.cheerAt);
  }

  // ---------- the sky, the houses, the painted wall and the road. Painted once ----------

  function paintSky(pen, box) {
    const { foot } = places(box), light = pen.createLinearGradient(0, box.top, 0, foot);
    ["#6f9fd8", "#a9b6de", "#e9bccb", "#ffbf8c", "#ffe2a0"].forEach((color, i) => light.addColorStop([0, 0.4, 0.66, 0.86, 1][i], color));
    pen.fillStyle = light;
    pen.fillRect(box.left, box.top, box.wide, box.tall);
    for (let i = 0; i < 7; i++) {
      const x = box.left + kit.hash(i, 1) * box.wide, y = box.top + (0.1 + kit.hash(i, 2) * 0.3) * (foot - box.top), size = 15 + kit.hash(i, 3) * 15;
      for (const [dy, color] of [[4, "#f3c0b6"], [0, "#fff3e2"]]) {
        pen.fillStyle = color;
        pen.beginPath();
        kit.roundBox(pen, x - size * 2.8, y - size * 0.4 + dy, size * 5.6, size * 0.9, size * 0.45);
        kit.circle(pen, x - size, y - size * 0.4 + dy, size * 0.8);
        kit.circle(pen, x + size * 0.4, y - size * 0.7 + dy, size);
        pen.fill();
      }
    }
  }

  // It is behind the houses first, and you see only its light.
  function drawSun(brush, box, at, day) {
    const low = at.foot - 96, high = at.up ? (box.safe + at.foot) / 2 - 24 : 46, x = box.left + box.wide * (0.17 + day * 0.05), y = low + (high - low) * day;
    kit.glow(brush, x, y, (at.up ? 250 : 210) + (1 - day) * 90, "255, 214, 130", 1);
    brush.beginPath();
    kit.circle(brush, x, y, at.up ? 46 : 38);
    brush.fillStyle = "#fffbe4";
    brush.fill();
  }

  // A few birds are up early, too. They cross the sky again and again.
  function drawBirds(brush, box, at, t) {
    const sky = at.foot - 100 - box.safe;
    brush.lineWidth = 4;
    brush.lineCap = "round";
    brush.strokeStyle = "rgba(74, 44, 92, 0.75)";
    for (let i = 0; i < 5; i++) {
      const x = box.left - 40 + ((t * 26 + i * 34 + (i % 2) * 14 + box.wide * 0.55) % (box.wide + 220)), y = box.safe + sky * (at.up ? 0.66 : 0.3) + [0, 20, -14, 34, 4][i], flap = calmMotion ? 5 : 5 + Math.sin(t * 7 + i * 1.7) * 5;
      brush.beginPath();
      brush.moveTo(x - 12, y - flap);
      brush.quadraticCurveTo(x - 5, y - flap * 0.6 - 3, x, y);
      brush.quadraticCurveTo(x + 5, y - flap * 0.6 - 3, x + 12, y - flap);
      brush.stroke();
    }
  }

  // Only the street is still a bit dark. The sky is awake first.
  function drawDusk(brush, room, dark) {
    brush.save();
    brush.globalAlpha = dark;
    room.painted(brush, "dusk", (pen, box) => {
      const { foot } = places(box), night = pen.createLinearGradient(0, foot - 150, 0, box.bottom);
      [["rgba(92, 40, 110, 0)", 0], ["rgba(84, 38, 112, 0.3)", 0.3], ["rgba(58, 32, 104, 0.4)", 1]].forEach(([color, i]) => night.addColorStop(i, color));
      pen.fillStyle = night;
      pen.fillRect(box.left, box.top, box.wide, box.tall);
    });
    brush.restore();
  }

  function paintStreet(pen, box) {
    const { foot, up } = places(box), wall = foot - (up ? 96 : 74);
    if (up) for (let i = 0; i * 74 < box.wide + 74; i++) paintFarHouse(pen, box.left + i * 74 - 12, wall + 6, i);
    for (let i = 0; i * 92 < box.wide + 90; i++) paintHouse(pen, box.left + i * 92 - 20, wall + 6, i, up ? 62 : 34);
    for (let i = 0; i * 58 < box.wide + 60; i++) kit.paintBush(pen, box.left + i * 58, wall + 8, 26 + kit.hash(i, 9) * 14, kit.mix("#8fb673", "#e7cdb0", 0.25));
    paintWall(pen, box, wall, foot);
    paintRoad(pen, box, foot, up);
  }

  // Far away the houses are only shapes in the morning air. An upright phone has a lot of sky for them.
  function paintFarHouse(pen, x, base, i) {
    const wide = 52 + kit.hash(i, 41) * 34, tall = 104 + kit.hash(i, 42) * 86 - (i === 1 || i === 2 ? 46 : 0), top = base - tall, color = kit.mix("#b98fb8", "#f0a9a4", kit.hash(i, 43));
    kit.box(pen, x, top, wide, tall, color);
    if (i % 3 === 0) kit.box(pen, x + wide * 0.3, top - 15, wide * 0.4, 16, color);
    if (i % 3 === 1) { kit.box(pen, x + wide * 0.55, top - 12, 3, 12, color); kit.box(pen, x + wide * 0.8, top - 12, 3, 12, color); fill(pen, color, () => kit.roundBox(pen, x + wide * 0.5, top - 28, wide * 0.36, 18, 4)); }      // a water tank
    for (let row = 0; row * 22 < tall - 80; row++) for (let c = 0; c * 15 < wide - 18; c++) if (kit.hash(row * 9 + c, i + 60) > 0.45) kit.box(pen, x + 9 + c * 15, top + 12 + row * 22, 6, 9, kit.hash(row + c * 5, i + 70) > 0.6 ? "#ffe2a4" : kit.lighter(color, 0.22));
  }

  function paintHouse(pen, x, base, i, more) {
    const wide = 82, tall = 42 + kit.hash(i, 5) * more, color = kit.mix(kit.pick(["#e3cfae", "#c8755c", "#d9b48c", "#b98a94"], i, 6), "#f3cdb4", 0.42);
    kit.box(pen, x, base - tall, wide, tall, color);
    kit.box(pen, x + wide - 14, base - tall, 14, tall, kit.darker(color, 0.12));
    kit.box(pen, x - 3, base - tall - 4, wide + 6, 6, kit.lighter(color, 0.4));
    for (let row = 0; row * 24 < tall - 22; row++) {
      for (let c = 0; c < 3; c++) kit.box(pen, x + 9 + c * 21, base - tall + 11 + row * 24, 11, 14, kit.hash(row * 7 + c, i + 20) > 0.72 ? "#ffe6a6" : kit.mix(color, "#6f7f9c", 0.55));
    }
  }

  // The long wall, full of old paint. All shapes are made up for this game.
  function paintWall(pen, box, top, foot) {
    const tall = foot - top, colors = ["#d6453d", "#1d9a98", "#3565b0", "#f3b437", "#ea6b9c", "#ef7f3b"].map(color => kit.mix(color, "#cbbfb0", 0.26));
    kit.box(pen, box.left, top, box.wide, tall, "#cbc2b6");
    for (let i = 0, x = box.left + 8; x < box.right; i++, x += 150) {
      pen.save();
      pen.beginPath();
      pen.rect(x, top + 10, 138, tall - 16);
      pen.clip();
      WALL_ART[i % WALL_ART.length](pen, x, top + 10, 138, tall - 16, colors);
      pen.restore();
    }
    kit.box(pen, box.left, top - 7, box.wide, 11, "#f1e7d8");
    kit.box(pen, box.left, top + 4, box.wide, 4, "#9a928c");
  }

  const fill = (pen, color, trace) => { pen.beginPath(); trace(); pen.fillStyle = color; pen.fill(); };
  const shade = (brush, x, y, wide, tall) => fill(brush, "rgba(43, 27, 51, 0.24)", () => kit.oval(brush, x, y, wide, tall));      // a soft shadow on the street
  const WALL_ART = [
    (pen, x, y, w, h, c) => {                                                     // steps, going up
      kit.box(pen, x, y, w, h, c[1]);
      for (let i = 0; i < 6; i++) kit.box(pen, x + i * 23, y + h - 10 - i * (h / 7), 24, h, i % 2 ? c[3] : "#f6ecd9");
    },
    (pen, x, y, w, h, c) => {                                                     // a sun that is all heart
      kit.box(pen, x, y, w, h, "#f6ecd9");
      for (let i = 0; i < 14; i++) fill(pen, i % 2 ? c[5] : c[3], () => kit.polygon(pen, [x + w / 2, y + h / 2, x + w / 2 + Math.cos(i * 0.449) * 72, y + h / 2 + Math.sin(i * 0.449) * 72, x + w / 2 + Math.cos(i * 0.449 + 0.26) * 72, y + h / 2 + Math.sin(i * 0.449 + 0.26) * 72]));
      fill(pen, c[0], () => { const cx = x + w / 2, cy = y + h / 2; pen.moveTo(cx, cy + 25); pen.bezierCurveTo(cx - 42, cy - 4, cx - 22, cy - 34, cx, cy - 12); pen.bezierCurveTo(cx + 22, cy - 34, cx + 42, cy - 4, cx, cy + 25); });
    },
    (pen, x, y, w, h, c) => {                                                     // waves
      kit.box(pen, x, y, w, h, c[4]);
      fill(pen, "#f6ecd9", () => kit.circle(pen, x + w * 0.68, y + h * 0.36, 18));
      for (let row = 0; row < 3; row++) fill(pen, [c[1], c[2], c[1]][row], () => { pen.moveTo(x, y + h); for (let i = 0; i <= 28; i++) pen.lineTo(x + i * 5, y + h * (0.5 + row * 0.18) + Math.sin(i * 0.5 + row * 2) * 6); pen.lineTo(x + w, y + h); });
    },
    (pen, x, y, w, h, c) => {                                                     // one big wing
      kit.box(pen, x, y, w, h, c[2]);
      for (let i = 0; i < 8; i++) fill(pen, [c[3], "#f6ecd9", c[5], c[1]][i % 4], () => { const a = -2.9 + i * 0.36, cx = x + w / 2, cy = y + h + 6; pen.moveTo(cx, cy); pen.quadraticCurveTo(cx + Math.cos(a - 0.2) * 64, cy + Math.sin(a - 0.2) * 64, cx + Math.cos(a) * 88, cy + Math.sin(a) * 88); pen.quadraticCurveTo(cx + Math.cos(a + 0.2) * 64, cy + Math.sin(a + 0.2) * 64, cx, cy); });
    }
  ];

  function paintRoad(pen, box, foot, up) {
    const curb = foot + (up ? 40 : 30), middle = up ? 700 : 480;
    kit.box(pen, box.left, foot, box.wide, curb - foot, "#e2d8c8");                                        // the sidewalk
    for (let x = box.left; x < box.right; x += 74) kit.box(pen, x, foot, 2, curb - foot, "#c9bdae");
    kit.box(pen, box.left, foot - 3, box.wide, 5, "#8fae72");                                              // weeds along the wall
    kit.box(pen, box.left, curb, box.wide, 9, "#b3a99c");
    const road = pen.createLinearGradient(0, curb, 0, box.bottom);
    ["#b7a3a4", "#a096a0", "#8f8a98"].forEach((color, i) => road.addColorStop(i / 2, color));
    kit.box(pen, box.left, curb + 8, box.wide, box.bottom - curb, road);                                   // the road. Far away the morning light lies on it
    for (let i = 0; i < 90; i++) kit.box(pen, box.left + kit.hash(i, 31) * box.wide, curb + 16 + kit.hash(i, 32) * (box.bottom - curb), 4, 2, i % 2 ? "#89838f" : "#a8a2aa");
    for (let x = box.left - 20; x < box.right; x += 92) kit.box(pen, x, curb + 22, 60, 5, "#f0eadf");
    for (const y of [middle, middle + 9]) kit.box(pen, box.left, y, box.wide, 4, "#e8c76f");
    pen.lineWidth = 4;
    pen.lineJoin = "round";
    [[0.12, 0.16, PINK], [0.5, 0.3, "#f4efe6"], [0.88, 0.2, TEAL], [0.3, 0.72, "#f4efe6"], [0.76, 0.8, GOLD]].forEach(([x, y, color], i) => {      // chalk stars, from yesterday
      pen.beginPath();
      kit.star(pen, box.left + x * box.wide, curb + y * (box.bottom - curb), 5, 13 + (i % 2) * 4, 6, i, 1);
      pen.strokeStyle = kit.mix(color, "#96909a", 0.25);
      pen.stroke();
    });
  }

  // ---------- what is not there yet: chalk lines on the street ----------

  function drawChalk(brush, id) {
    brush.save();
    brush.strokeStyle = "rgba(255, 250, 235, 0.92)";
    brush.lineWidth = 4;
    brush.lineJoin = brush.lineCap = "round";
    brush.setLineDash([12, 9]);
    brush.beginPath();
    if (id === "pad") kit.oval(brush, 0, -4, 62, 15);
    if (id === "water") { kit.roundBox(brush, -72, -62, 144, 60, 6); kit.roundBox(brush, -20, -108, 40, 44, 8); }
    if (id === "music") { kit.roundBox(brush, -30, -112, 60, 110, 6); kit.circle(brush, 0, -36, 18); kit.circle(brush, 0, -84, 12); }
    if (id.startsWith("tent")) { brush.moveTo(-96, 0); brush.lineTo(-96, -128); brush.lineTo(0, -190); brush.lineTo(96, -128); brush.lineTo(96, 0); brush.moveTo(-96, -128); brush.lineTo(96, -128); }
    brush.stroke();
    brush.restore();
  }

  // ---------- what the friends build. far goes from 0 to 1 while it grows ----------

  function drawTent(brush, x, y, far, colors, inside) {
    const p = springy(far), eave = -34 - 94 * p, peak = eave - 14 - 48 * p, half = 60 + 36 * p;
    brush.save();
    brush.translate(x, y);
    shade(brush, 0, 4, half + 14, 11);
    for (const leg of [-half + 26, half - 26]) kit.inkedLine(brush, leg, eave, leg, -12, 4, "#8d8a9c");
    if (far > 0.9) inside(brush);
    for (const leg of [-half, half]) kit.inkedLine(brush, leg, eave, leg, 0, 6, "#d9d3dd");
    kit.toy(brush, () => kit.polygon(brush, [-half - 6, eave, 0, peak, half + 6, eave]), colors[0], 4, INK, () => {
      for (const [a, b] of [[-0.62, -0.2], [0.2, 0.62]]) { brush.beginPath(); kit.polygon(brush, [0, peak, half * a * 1.05, eave, half * b * 1.05, eave]); brush.fillStyle = colors[1]; brush.fill(); }
      brush.beginPath();
      kit.polygon(brush, [0, peak, half + 8, eave, half * 0.62, eave]);
      brush.fillStyle = kit.SHADOW;
      brush.fill();
    });
    const wide = (half * 2 + 12) / 8;
    for (let i = 0; i < 8; i++) kit.inked(brush, () => { const left = -half - 6 + i * wide; brush.moveTo(left, eave - 1); brush.lineTo(left + wide, eave - 1); brush.lineTo(left + wide, eave + 13); brush.quadraticCurveTo(left + wide / 2, eave + 24, left, eave + 13); brush.closePath(); }, colors[i % 2], 3, INK);
    brush.restore();
  }

  // Rolled mats in a basket, and three white bowls that hum.
  function matBasket(brush) {
    ["#17b890", "#e4572e", "#7a5bb0", "#f2b134"].forEach((color, i) => kit.inked(brush, () => kit.roundBox(brush, -28 + i * 14, -64 - (i % 2) * 9, 13, 46, 6), color, 3, INK));
    kit.inked(brush, () => kit.polygon(brush, [-35, -34, 35, -34, 28, 0, -28, 0]), "#c98a4b", 3.5, INK);
    kit.box(brush, -31, -22, 62, 4, "#e4b276");
  }
  function hummingBowls(brush) {
    for (const [x, size] of [[-30, 15], [6, 19], [38, 13]]) {
      kit.inked(brush, () => { brush.moveTo(x - size, -size * 1.4); brush.quadraticCurveTo(x - size * 0.9, 0, x, 0); brush.quadraticCurveTo(x + size * 0.9, 0, x + size, -size * 1.4); brush.closePath(); }, "#fdf8ff", 3, INK);
      kit.inked(brush, () => kit.oval(brush, x, -size * 1.4, size, 3.6), "#d6cfe4", 2.5, INK);
    }
  }

  const PICTURES = {
    tentLeft: (brush, { x, y }, far) => drawTent(brush, x, y, far, ["#fff8ea", CORAL], matBasket),
    tentRight: (brush, { x, y }, far) => drawTent(brush, x, y, far, ["#fff8ea", TEAL], hummingBowls),

    // Cups fill up one after the other. The kids do it. The last cup waits for the last kid.
    water(brush, { x, y }, far, t, room) {
      const p = springy(far), full = Math.min(room.my.cheerAt ? 6 : 5, Math.floor((room.time - placed(room, "water").at - RUN_IN - BUILD) * 2.2));
      brush.save();
      brush.translate(x, y);
      shade(brush, 0, 3, 84, 9);
      brush.scale(1, Math.max(0.1, p));
      kit.toy(brush, () => kit.polygon(brush, [-70, -56, 70, -56, 76, 0, -76, 0]), TEAL, 4, INK, () => { for (let i = 0; i < 5; i++) kit.box(brush, -58 + i * 29, -56, 9, 60, "#8fe3da"); kit.box(brush, -80, -56, 160, 9, "rgba(43, 27, 51, 0.16)"); });
      kit.inked(brush, () => kit.roundBox(brush, -78, -66, 156, 12, 5), "#fff8ea", 4, INK);
      kit.inked(brush, () => kit.roundBox(brush, -21, -118, 42, 52, 9), "#bfe9f7", 4, INK);
      kit.box(brush, -17, -98, 34, 28, "#6cc7ea");
      kit.inked(brush, () => kit.roundBox(brush, -15, -127, 30, 10, 4), CORAL, 3, INK);
      for (let i = 0; i < 6; i++) {
        const cup = -66 + i * 14 + (i > 2 ? 60 : 0);
        kit.inked(brush, () => kit.polygon(brush, [cup - 5.5, -82, cup + 5.5, -82, cup + 4, -67, cup - 4, -67]), i < full ? "#6cc7ea" : "#fffdf6", 2.5, INK);
      }
      brush.restore();
    },

    // Two big boxes. The round parts jump with the song.
    music(brush, { x, y }, far, t, room) {
      const hop = far === 1 && room.beatCount() % 2 === 0 && !calmMotion ? 2.5 : 0, drop = calmMotion ? 0 : (1 - soft(far)) * 60;
      brush.save();
      brush.translate(x, y - drop);
      shade(brush, 0, 3 + drop, 40, 7);
      for (const [top, tall, size, color] of [[-58, 58, 20, VIOLET], [-112, 54, 15, PINK]]) {
        kit.toy(brush, () => kit.roundBox(brush, -33, top, 66, tall, 7), color, 4, INK, () => kit.box(brush, 16, top, 20, tall, kit.SHADOW));
        kit.inked(brush, () => kit.circle(brush, 0, top + tall / 2, size + hop), "#2f2a3a", 3, INK);
        kit.inked(brush, () => kit.circle(brush, 0, top + tall / 2, size * 0.45 + hop), GOLD, 2.5, INK);
      }
      brush.restore();
      if (far === 1) for (let i = 0; i < 3; i++) drawNote(brush, x + 40 + Math.sin(t * 2 + i * 2) * 9 + i * 7, y - 96 - ((t * 38 + i * 34) % 100), (t * 38 + i * 34) % 100 / 100, PARTY[i]);
    },

    // The pad that glows on the beat, the same one as in the level.
    pad(brush, { x, y }, far, t, room) {
      const glow = far < 1 ? 0 : 0.5 + 0.5 * Math.cos(t * Math.PI * 2 / 1.2), p = springy(far);
      brush.save();
      brush.translate(x, y);
      if (far === 1) kit.glow(brush, 0, -10, 96 + glow * 30, "255, 209, 102", 0.35 + glow * 0.5);
      brush.scale(p, p);
      kit.toy(brush, () => { brush.moveTo(-60, -9); brush.lineTo(-60, 3); brush.bezierCurveTo(-55, 19, 55, 19, 60, 3); brush.lineTo(60, -9); brush.closePath(); }, VIOLET, 4, INK, () => kit.box(brush, 22, -12, 50, 36, kit.SHADOW));
      for (let i = -3; i <= 3; i++) { brush.beginPath(); kit.circle(brush, i * 17, 10 - Math.abs(i), 3.4); brush.fillStyle = glow > 0.5 || (i + 3) % 2 ? GOLD : "#8a6fb8"; brush.fill(); }
      [[60, 12.5, PINK], [45, 9.4, CORAL], [29, 6, GOLD], [13, 2.8, CREAM]].forEach(([wide, tall, color], i) => i ? fill(brush, color, () => kit.oval(brush, 0, -9, wide, tall)) : kit.inked(brush, () => kit.oval(brush, 0, -9, wide, tall), color, 4, INK));
      brush.restore();
    }
  };

  function drawNote(brush, x, y, gone, color) {
    brush.save();
    brush.globalAlpha = 1 - gone;
    kit.inkedLine(brush, x + 5, y, x + 5, y - 19, 3, color);
    kit.inked(brush, () => kit.oval(brush, x, y, 6.5, 5), color, 2.5, INK);
    brush.restore();
  }

  // When both tents stand, a string of small flags goes from one to the other.
  function drawFlags(brush, room, at, t) {
    const part = Math.min(howFar(room, "tentLeft"), howFar(room, "tentRight"));
    if (part < 1) return;
    const x1 = at.tentLeft.x, x2 = at.tentRight.x, y = at.tentLeft.y - 188 * at.big, many = Math.round((x2 - x1) / 38), sag = at.up ? 50 : 40;
    const spot = i => [x1 + (x2 - x1) * i / many, y + Math.sin(i / many * Math.PI) * sag];
    brush.beginPath();
    for (let i = 0; i <= many; i++) brush.lineTo(...spot(i));
    brush.lineWidth = 3;
    brush.strokeStyle = INK;
    brush.stroke();
    for (let i = 1; i < many; i++) {
      const [x, top] = spot(i), blow = calmMotion ? 0 : Math.sin(t * 2.4 + i) * 4;
      kit.inked(brush, () => kit.polygon(brush, [x - 11, top, x + 11, top, x + blow, top + 24]), PARTY[i % 4], 2.5, INK);
    }
  }

  // ---------- the team: a list, a ribbon and one free spot ----------

  // Her list is long, and it gets one check for each thing on the street. Touch her, and she shows you the checks.
  function drawList(brush, room, t) {
    const { x, y, size, pose } = herNow(room), mark = 1 + hopOf(room, "margarita") * 0.8;
    if (!drawPerson(brush, "margarita", helloPose(room, "margarita", pose), x, y - jump(room, "margarita"), t, { size })) return;
    const left = x + 14 * size, top = y - 58 * size, tall = 52 * size;
    kit.inked(brush, () => { brush.moveTo(left, top); brush.lineTo(left + 26 * size, top); brush.lineTo(left + 26 * size, top + tall); brush.quadraticCurveTo(left + 20 * size, top + tall + 9, left + 32 * size, top + tall + 7); brush.lineTo(left + 6 * size, top + tall + 7); brush.quadraticCurveTo(left - 2, top + tall + 5, left, top + tall - 4); brush.closePath(); }, CREAM, 3, INK);
    THINGS.forEach((_, i) => {
      const row = top + (7 + i * 9.4) * size;
      kit.box(brush, left + 12 * size, row, 10 * size, 2.4, "#b8a99a");
      if (i < room.my.up.length) { brush.beginPath(); brush.moveTo(left + 3.5 * size, row); brush.lineTo(left + 6 * size, row + 3 * size * mark); brush.lineTo(left + 10 * size * mark, row - 4 * size * mark); brush.lineWidth = 3.4 * mark; brush.strokeStyle = "#17876f"; brush.stroke(); }
    });
  }

  // Nobody stands here yet. Two chalk feet, and a bit of morning light.
  function drawFreeSpot(brush, room, at, t) {
    if (room.my.joinedAt && room.time > room.my.joinedAt + 0.5) return;
    const { x, y } = at.freeSpot;
    brush.save();
    brush.globalAlpha = soft((room.time - room.my.rowAt - 0.9) / 0.6);
    kit.glow(brush, x, y - 20, 74 + Math.sin(t * 2) * 5 + hopOf(room, "free") * 40, "255, 236, 170", 0.75);
    brush.strokeStyle = "#fffaf0";
    brush.lineWidth = 4;
    brush.setLineDash([9, 7]);
    brush.beginPath();
    kit.oval(brush, x, y + 2, 34, 11);
    brush.stroke();
    brush.restore();
    fill(brush, "rgba(255, 250, 240, " + brush.globalAlpha * 0.9 + ")", () => { for (const side of [-1, 1]) { kit.oval(brush, x + side * 9, y + 3, 4.4, 7); } });
  }

  // One long ribbon goes from hand to hand. Where nobody stands, it hangs low.
  function drawTeamRibbon(brush, room, at, t) {
    const part = soft((room.time - room.my.rowAt - 1.3) / 0.7);
    if (part <= 0) return;
    const inside = room.my.joinedAt ? soft((room.time - room.my.joinedAt - 0.6) / 0.6) : 0, high = at.row - 40 * at.size - inside * 6;
    const from = rowSpot(at, 0).x - 40, to = rowSpot(at, 4).x + 40, free = at.freeSpot.x, wave = calmMotion ? 0 : 2.5;
    const y = x => high + Math.sin(x * 0.05 + t * 2) * wave + Math.exp(-(((x - free) / 42) ** 2)) * 38 * (1 - inside);
    const end = from + (to - from) * part;
    for (const [wide, color] of [[25, INK], [18, PINK], [4, GOLD]]) {
      brush.beginPath();
      for (let x = from; x <= end; x += 8) brush.lineTo(x, y(x));
      brush.lineWidth = wide;
      brush.lineCap = "butt";
      brush.lineJoin = "round";
      brush.strokeStyle = color;
      brush.stroke();
    }
    for (const [x, side] of [[from, -1], [end, 1]]) kit.inked(brush, () => kit.polygon(brush, [x, y(x) - 11, x + side * 26, y(x) - 5, x + side * 15, y(x) + 5, x + side * 26, y(x) + 17, x, y(x) + 11]), PINK, 3.5, INK);
    if (inside === 1) drawBow(brush, free, y(free) - 2, 1);
  }

  // Your own bow. Everybody on the team wears the same.
  function drawBow(brush, x, y, size) {
    for (const side of [-1, 1]) kit.inked(brush, () => { brush.moveTo(x, y); brush.quadraticCurveTo(x + side * 16 * size, y - 20 * size, x + side * 21 * size, y); brush.quadraticCurveTo(x + side * 16 * size, y + 16 * size, x, y); }, GOLD, 3, INK);
    kit.inked(brush, () => kit.circle(brush, x, y, 5 * size), CORAL, 3, INK);
  }

  function drawPaperBits(brush, box, age) {
    if (age > 4) return;
    for (let i = 0; i < 34; i++) {
      const x = box.left + kit.hash(i, 51) * box.wide + Math.sin(age * 2 + i) * 14, y = box.top + (kit.hash(i, 52) * 0.5 - 0.3) * box.tall + age * (150 + kit.hash(i, 53) * 90);
      brush.save();
      brush.globalAlpha = Math.min(1, 4 - age);
      brush.translate(x, y);
      brush.rotate(age * 3 + i);
      kit.box(brush, -5, -3, 10, 6, PARTY[i % 5]);
      brush.restore();
    }
  }


  // ==========================================================
  //  NEW THINGS IN THE LEVEL. Nothing that was there moves.
  // ==========================================================

  // Don Beto fixes a wheel at the curb. The bike stands on its head. He is behind the first gap, after the runners, so you see him well.
  GADGETS.sweatfestBeto = {
    layer: "back",
    update() {},
    draw(ctx, g, t) {
      const near = Math.abs(hero.x - g.x) < 230;
      ctx.save();
      ctx.translate(g.x + 34, g.y);
      for (const [x, spin] of [[-26, t * (near ? 7 : 2.4)], [30, 0]]) drawWheel(ctx, x, -44, 19, spin);
      kit.inkedLine(ctx, -26, -44, 0, -22, 4, CORAL);
      kit.inkedLine(ctx, 30, -44, 0, -22, 4, CORAL);
      kit.inkedLine(ctx, -10, -8, 6, -46, 4, CORAL);
      kit.inkedLine(ctx, 22, -10, 28, -40, 4, CORAL);
      kit.inkedLine(ctx, -20, -5, -2, -5, 6, "#5a3a2c");                          // the seat, on the ground
      kit.inkedLine(ctx, 14, -6, 32, -6, 4, "#8d8a9c");
      ctx.restore();
      drawPerson(ctx, "beto", near ? "wave" : "talk", g.x - 42, g.y - 3, t, { size: 0.74 });
      kit.inked(ctx, () => kit.roundBox(ctx, g.x - 88, g.y - 18, 30, 18, 3), "#c8443c", 3, INK);         // his box of tools
      kit.inked(ctx, () => kit.roundBox(ctx, g.x - 80, g.y - 24, 14, 7, 3), "#8d8a9c", 2.5, INK);
    }
  };

  function drawWheel(ctx, x, y, size, turn) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 4; ctx.moveTo(x - Math.cos(a) * size, y - Math.sin(a) * size); ctx.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size); }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#e9e4f0";
    ctx.stroke();
    for (const [wide, color] of [[7, INK], [3, "#8d8a9c"]]) { ctx.beginPath(); kit.circle(ctx, x, y, size); ctx.lineWidth = wide; ctx.strokeStyle = color; ctx.stroke(); }
    kit.inked(ctx, () => kit.circle(ctx, x, y, 4), GOLD, 2, INK);
  }

  // Doña Meche dances. Around her neck is a whistle on a string, and nobody says a word about it.
  // The whistle of neighbors.js is right for a big person in a room. She is small here, so hers is as big as her smile.
  // A costume lies over the body: 0, 0 is between the hips, and her chin is near -118.
  let swing = 0;                                                                  // it swings while she dances
  COSTUMES.sweatfestWhistle = pen => {
    pen.translate(0, -108);
    pen.rotate(swing);
    for (const [wide, color] of [[16, INK], [8, CREAM]]) kit.line(pen, -26, 2, 0, 62, wide, color), kit.line(pen, 28, 2, 4, 62, wide, color);
    pen.translate(-6, 84);
    kit.inked(pen, () => { pen.arc(0, 0, 27, 0.35, Math.PI * 1.72); pen.lineTo(62, -25); pen.lineTo(62, 1); pen.closePath(); }, GOLD, 11, INK);
    kit.box(pen, 19, -31, 9, 17, INK);                                              // the slot where the sound comes out
    fill(pen, INK, () => kit.circle(pen, -2, 1, 8));
    fill(pen, "#ffffff", () => kit.oval(pen, -11, -13, 7, 5));
  };
  GADGETS.sweatfestMeche = {
    layer: "back",
    update() {},
    draw(ctx, g, t) {
      swing = calmMotion ? 0 : Math.sin(t * 6 - 0.8) * 0.22;
      drawPerson(ctx, "meche", "dance", g.x, g.y - 3, t, { size: 0.88, over: "sweatfestWhistle" });
    }
  };

  // Vero is at the speaker. It stands a few steps from her, wherever she waits, and it is low enough for the sign that hangs there.
  const SPEAKER = 104;            // steps from her
  GADGETS.sweatfestSpeaker = {
    layer: "back",
    update() {},
    draw(ctx, g, t) {
      const beat = Sound.beat(), hop = beat ? Math.max(0, 1 - beat.since / 0.2) * 2.5 : 0;
      ctx.save();
      ctx.translate(g.x, g.y);
      for (const [top, tall, size, color] of [[-39, 39, 13, VIOLET], [-71, 32, 9, PINK]]) {
        kit.toy(ctx, () => kit.roundBox(ctx, -25, top, 50, tall, 5), color, 3, INK, () => kit.box(ctx, 12, top, 16, tall, kit.SHADOW));
        kit.inked(ctx, () => kit.circle(ctx, 0, top + tall / 2, size + hop), "#2f2a3a", 2.5, INK);
        kit.inked(ctx, () => kit.circle(ctx, 0, top + tall / 2, size * 0.45 + hop), GOLD, 2, INK);
      }
      ctx.restore();
      for (let i = 0; i < 2; i++) { const way = (t * 30 + i * 32) % 64; drawNote(ctx, g.x + 34 + way, g.y - 22 - way * 0.5, way / 64, PARTY[i + 1]); }      // the song goes along the street, not up into the sign
    }
  };

  // The friends from your classes are here, and they are awake. In the Story you set up the street, so each of your five spots woke somebody, too.
  function dress(world) {
    const friends = MyClass.list(6), early = Story.isOn(), run = world.gadgets.find(g => g.kind === "sunriseRun"), vero = world.gadgets.find(g => g.kind === "friend" && g.who === "vero" && !g.atBell);
    if (run && run.runners) run.runners.forEach((one, i) => { if (friends[i]) one.who = { ...friends[i], colors: {} }; if (early) one.awake = 1; });
    if (early) for (const thing of THINGS) wakeNear(world, thing.wakes);
    if (vero) world.gadgets.push({ kind: "sweatfestSpeaker", x: vero.x + SPEAKER, y: vero.y, homeX: vero.x + SPEAKER, homeY: vero.y, clock: 0 });
  }

  // The people closest to this place are awake already. Only the shy ones still wait for you.
  function wakeNear(world, x) {
    const [closest] = world.gadgets.filter(g => g.kind === "crowd" && !g.atBell).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    for (const one of closest ? closest.folks : []) {
      if (one.wish || one.waking) continue;
      Object.assign(one, { waking: true, awake: 1 });
      world.awake++;
      world.joined++;
    }
  }


  // ==========================================================
  //  THE CHAPTER
  // ==========================================================

  // The small picture on the string of lamps: one tent in the morning sun.
  function picture(brush, wide, tall) {
    const size = tall / 260;
    kit.box(brush, 0, 0, wide, tall, "#ffc994");
    kit.glow(brush, wide * 0.24, tall * 0.4, tall * 0.5, "255, 240, 190", 1);
    fill(brush, "#fffbe4", () => kit.circle(brush, wide * 0.24, tall * 0.4, tall * 0.12));
    kit.box(brush, 0, tall * 0.78, wide, tall * 0.22, "#96909a");
    brush.save();
    brush.translate(wide * 0.56, tall * 0.88);
    brush.scale(size, size);
    drawTent(brush, 0, 0, 1, ["#fff8ea", CORAL], matBasket);
    brush.restore();
  }

  addChapter({
    id: "sweatfest", name: "Sweat Fest", year: "August 2026", you: true, picture,
    steps: [["news", 11], ["room", "sweatfestSetUp"], ["pages", BOOK.sweatfest.pages, { opening: true }], ["level", "sweatfest"], ["won", "sweatfest"]],
    things: { sweatfest: [["sweatfestBeto", 3158], ["sweatfestMeche", 9660]] },
    dress
  });
})();
