// ============================================================
//  CHAPTER 3: THE CLASS THAT CAME TO YOU.
//  Three short visits to a quiet room where families live.
//  Margarita is the guest. Slow works better than fast here,
//  and one person may always say: not today.
//
//  In this file, from top to bottom:
//    1. numbers to play with     2. the people of the room
//    3. what they do             4. the three visits, beat by beat
//    5. drawing people           6. drawing things
//    7. drawing the room         8. the pages and the chapter
// ============================================================

(function () {
  const kit = Art.kit, INK = "#2b1b33";


  // ==========================================================
  //  1. NUMBERS TO PLAY WITH
  // ==========================================================

  const SOFT = 0.75;              // how fast she walks in here. 1 would be her normal walk
  const WHOLE_WAY = 8;            // seconds from the door to the last chair, at a normal walk
  const LONG_WALK = 25;           // after so many seconds she goes on by herself, even when somebody only drums on the glass
  const HURRY = 1.8;              // seconds the room needs after a loud step
  const GOOD_QUIET = 7;           // seconds of the good quiet
  const RIPPLE = 1.6;             // seconds the breath needs over the floor to the one who is farthest away
  const HER_SONG = "studio", KID_SONG = "villita";     // what the speaker plays, before and after the kid changes it

  // How bright the room is when you come in, and when you leave. It never gets the colors of the people. They are bright already.
  const LIGHT = { first: [0.15, 0.5], second: [0.4, 0.75], third: [0.65, 1] };

  // The sky in the window: each visit is a bit later in the evening.
  const SKY = {
    first: ["#5d4a86", "#c9688a", "#f6a56c"], second: ["#2f3470", "#6a5699", "#d9789a"], third: ["#171f4d", "#2c3f7d", "#56679f"]
  };


  // ==========================================================
  //  2. THE PEOPLE OF THE ROOM. All of them are made up.
  // ==========================================================

  const make = (number, look) => ({ ...People.make(number, "street", "shoes"), crown: false, glasses: false, ...look, colors: {} });

  // The boy came with the man with the beard, the girl came with her mom, and the baby came with the one who rests first (WHO_HOLDS).
  const PEOPLE = {
    kid:    make(3211, { size: 0.64, head: 1.24, skin: "#7a4729", hair: "#1f1720", hairdo: "short", cut: "shorts", top: "#c8443c", bottom: "#3a5580", shoes: "#f4efe6" }),
    girl:   make(3212, { size: 0.58, head: 1.26, skin: "#cf935f", hair: "#3a221c", hairdo: "braids", cut: "skirt", top: "#f2b134", bottom: "#d9567a", shoes: "#f4efe6" }),
    mom:    make(3213, { size: 0.98, skin: "#b97a4a", hair: "#2a1a1c", hairdo: "bun", cut: "pants", top: "#4c86c6", bottom: "#2f2a3a", shoes: "#f4efe6", legs: "wheels", frame: "#f2b134" }),
    abuelo: make(3214, { size: 0.96, skin: "#9a5f38", hair: "#b9b4b8", hairdo: "short", cut: "pants", top: "#e9a23b", bottom: "#4a4a5a", shoes: "#7a5a3c", glasses: true, hat: "shelterMustache" }),
    big:    make(3215, { size: 1.14, skin: "#7a4729", hair: "#1f1720", hairdo: "bald", cut: "pants", top: "#f4efe6", bottom: "#3a5580", shoes: "#2f2a3a", hat: "shelterBeard" }),
    later:  make(3216, { size: 1, skin: "#e0a878", hair: "#7c4a26", hairdo: "long", cut: "pants", top: "#8a4f7d", bottom: "#24464f", shoes: "#7a5a3c" }),
    newest: make(3217, { size: 1.02, skin: "#cf935f", hair: "#3a221c", hairdo: "tail", cut: "pants", top: "#e4572e", bottom: "#2f2a3a", shoes: "#f4efe6" })
  };
  // The baby sleeps on a lap. On the last visit a neighbor holds it, so its mom has two free hands for the class.
  const WHO_HOLDS = { first: "later", second: "later", third: "big" };
  const MATS = { kid: "#f2b134", girl: "#d9567a", mom: "#e4572e", abuelo: "#4c86c6", big: "#7a5bb0", later: "#c8443c", newest: "#7a5bb0", you: "#17a08c" };

  // Everybody has a place: how far along the room (0 to 1), and the row. 0 is the chairs, 1 the mats of the grown-ups,
  // 1.5 the mats of the kids, 2 is right at the front, where she is.
  const CHAIRS = { mom: [0.42, 0], abuelo: [0.58, 0], big: [0.74, 0], later: [0.91, 0] };
  const CHAIR_BY_THE_BLANKETS = [0.37, 0];                  // the last visit: here he sees everybody

  // The mats, once for a wide window and once for a phone that stands upright. stops: where she stops.
  // girlMoves: the second visit. The girl takes her mat along, so Abuelo has room.
  const WIDE = {
    stops: { first: [0.5, 0.84], second: [0.3, 0.7], third: [0.3] },               // a mat is never nearer than 0.12 to a stop
    spots: {
      first:  { girl: [0.3, 1.4], kid: [0.62, 1.4] },
      second: { mom: [0.42, 1], girl: [0.54, 1.5], abuelo: [0.58, 1], big: [0.83, 1], kid: [0.88, 1.5] },
      third:  { newest: [0.46, 1], mom: [0.61, 1], girl: [0.68, 1.6], abuelo: [0.76, 1], kid: [0.85, 1.5], later: [0.92, 1] }
    },
    girlMoves: [0.3, 1.5]
  };
  // Upright there is little room side by side, so nobody has a mat behind her: a kid's mat is 0.24 away from a stop, or more.
  // On the last visit the grown-ups make two rows, and everybody looks through a gap.
  const TALL = {
    stops: { first: [0.55, 0.84], second: [0.36, 0.62], third: [0.3] },
    spots: {
      first:  { girl: [0.12, 1.5], kid: [0.31, 1.65] },
      second: { mom: [0.42, 1], girl: [0.64, 1.6], abuelo: [0.58, 1], big: [0.81, 1], kid: [0.875, 1.6] },
      third:  { later: [0.62, 0.55], abuelo: [0.9, 0.55], newest: [0.48, 1.2], mom: [0.76, 1.2], girl: [0.61, 1.7], kid: [0.88, 1.6] }
    },
    girlMoves: [0.12, 1.6]
  };
  const planOf = my => my.tall ? TALL : WIDE;
  const DOOR = 0.11, IN = 0.2, END = 0.86;                 // the door, where she starts to walk, and the end of the way
  const walkedTo = along => (along - IN) / (END - IN);      // a place in the room, as a number for the hand "walk"

  function somebodyAt(id, along, row, more) {
    return { id, look: PEOPLE[id], along, row, toAlong: along, toRow: row, on: "chair", joined: false, ...more };
  }

  // The room at the start of a visit. tall: the phone stands upright.
  function start(visit, tall) {
    const people = Object.entries(CHAIRS).map(([id, [along, row]]) => somebodyAt(id, along, row));
    const has = Object.fromEntries(CARRY.map(({ id }) => [id, Carry.isPacked(id)]));      // the bag stays the same for the whole visit
    const spots = (tall ? TALL : WIDE).spots[visit];
    const my = { visit, tall, people, has, light: LIGHT[visit][0], toLight: LIGHT[visit][0], ready: 0.25, hurry: 0, stir: 0, steps: 0, door: 0, open: 1, enter: 0,
                 song: visit !== "first", rest: false, snack: 0, warm: false, clap: false, offer: "", lower: false, dim: 0, asks: "", shows: "", wave: false, wraps: false, wrapped: false };
    if (visit === "first") people.push(somebodyAt("kid", 0.66, 0.35, { on: "floor" }), somebodyAt("girl", 0.345, 0.4, { on: "floor" }));
    else people.push(...["kid", "girl"].map(id => somebodyAt(id, ...spots[id], { on: "mat", joined: true })));
    // More mats in the bag? Then the girl waits for one of her own, and she and her mom join together.
    if (visit === "second" && has.mats) Object.assign(who(my, "girl"), { on: "floor", joined: false, waits: true });
    if (visit === "third") [who(my, "big").along, who(my, "big").row] = CHAIR_BY_THE_BLANKETS;
    if (visit === "third") for (const id of ["mom", "abuelo"]) Object.assign(who(my, id), { along: spots[id][0], row: spots[id][1], on: "mat", joined: true });
    for (const one of people) Object.assign(one, { toAlong: one.along, toRow: one.row });
    const opener = who(my, { first: "big", second: "abuelo", third: "later" }[visit]);      // somebody who lives here opens the door
    Object.assign(opener, { along: 0.23, row: 0.5, toAlong: 0.23, toRow: 0.5, on: "door" });
    return my;
  }

  const who = (my, id) => my.people.find(one => one.id === id);

  // Somebody walks to a new place. on: "chair", "mat" or "floor".
  function goTo(my, id, [along, row], on) {
    Object.assign(who(my, id), { toAlong: along, toRow: row, on });
  }
  const matPlace = (my, id) => id === "girl" && my.girlMoved ? planOf(my).girlMoves : planOf(my).spots[my.visit][id];      // it stays there when somebody gets up for a moment
  const toMat = (my, id) => goTo(my, id, matPlace(my, id), "mat");

  // Somebody takes the mat and joins the class. Calling it twice changes nothing.
  function join(my, id) {
    const one = who(my, id);
    if (!one || one.joined) return;
    one.joined = true;
    toMat(my, id);
    my.toLight = Math.min(LIGHT[my.visit][1], my.toLight + 0.08);
    Sound.play("join");
  }

  // The phone turned. Everybody is on the right mat for the new picture at once, and she is as far on her way as before.
  function turned(room) {
    const my = room.my, before = planOf(my).stops[my.visit].map(walkedTo);
    my.tall = room.box.upright;
    const now = planOf(my).stops[my.visit].map(walkedTo);
    for (const name of ["walked", "from"]) room[name] = sameWay(room[name] || 0, [0, ...before], [0, ...now]);
    for (const beat of room.list) if (beat.stop !== undefined) beat.to = now[beat.stop];
    for (const one of my.people) {
      const place = one.on === "helps" ? [behindHer(room), 1.9] : one.on === "mat" || one.waits ? matPlace(my, one.id) : null;
      if (place) [one.along, one.row] = [one.toAlong, one.toRow] = place;
      one.walks = false;
    }
  }
  // Between the same two stops, and the same part of the way between them.
  function sameWay(walked, before, now) {
    const last = before.length - 1, i = before.findIndex((stop, i) => i > 0 && (stop >= walked || i === last)), part = Math.min(1, (walked - before[i - 1]) / (before[i] - before[i - 1]));
    return now[i - 1] + (now[i] - now[i - 1]) * part;
  }


  // ==========================================================
  //  3. WHAT THEY DO
  // ==========================================================

  // Too fast! The hand walk calls this. Every ring in the room gets small, and the baby wakes up. Nobody is cross.
  function tooFast(room) {
    const my = room.my, { beat } = room, words = typeof beat.say === "function" ? beat.say(room) : beat.say;
    if (my.hurry > 0) return;
    my.hurry = HURRY;
    my.stir = HURRY;
    for (const wait of [0, 0.14, 0.28]) room.later(wait, () => Sound.play("step"));        // tap tap tap
    room.say("Too fast! Try it slow.");
    room.later(3.4, () => room.say(words));
  }

  function step(room, dt) {
    const my = room.my, walks = room.beat.hand === "walk", pace = walks ? Math.abs(room.speed) : 0;
    my.hurry = Math.max(0, my.hurry - dt);
    my.stir = Math.max(0, my.stir - dt);
    my.enter = Math.min(1, my.enter + dt / 2);
    my.door += Math.sign(my.open - my.door) * Math.min(Math.abs(my.open - my.door), dt * 2.2);
    my.light += (my.toLight - my.light) * Math.min(1, dt * 1.2);
    my.dim += ((my.shut ? 0.32 : my.rest ? 0.16 : 0) - my.dim) * Math.min(1, dt * 0.8);
    if (my.hurry) my.ready = Math.max(0, my.ready - dt * 1.4);                     // fast: the rings shrink
    else if (walks) my.ready = Math.min(0.7, my.ready + dt * (pace < 0.03 ? 0.2 : 0.07));      // slow, or standing still: they grow
    my.strolls = walks && room.beatTime > LONG_WALK;
    if (my.strolls) room.walked = Math.min(room.beat.to, room.walked + dt * SOFT * 0.5 / WHOLE_WAY);
    if (pace > 0.03 || my.strolls || my.enter < 1) soundOfSteps(my, dt);
    for (const one of my.people) wander(one, dt);
  }

  function soundOfSteps(my, dt) {
    const before = Math.floor(my.steps * 7 / Math.PI);
    my.steps += dt * 0.42;
    if (Math.floor(my.steps * 7 / Math.PI) > before) Sound.play("step");
  }

  // People take their time, too.
  function wander(one, dt) {
    const along = one.toAlong - one.along, row = one.toRow - one.row;
    one.walks = Math.abs(along) > 0.004 || Math.abs(row) > 0.02;
    one.goes = Math.sign(along) || one.goes;
    one.along += Math.sign(along) * Math.min(Math.abs(along), dt * 0.2);
    one.row += Math.sign(row) * Math.min(Math.abs(row), dt * 1.1);
    one.stepTime = (one.stepTime || 0) + dt * 0.55;
  }

  // ---------- small things that happen in a visit ----------

  const stands = room => { room.moved("stand"); room.my.offer = ""; };
  const lookFor = id => room => { stands(room); room.my.asks = id; };             // over this person you see: A mat?
  const offerMat = id => room => { room.my.offer = room.my.asks = id; };
  const music = room => { if (room.my.has.speaker) Sound.music(room.my.song ? KID_SONG : HER_SONG); };
  const behindHer = room => { const at = places(room.box); return herAlong(room) - 60 * at.size(2) / at.span; };      // so near that his finger is on her back
  const besideMom = room => { const at = places(room.box); return CHAIRS.mom[0] - 36 * at.size(0) / at.span; };                  // near enough to pull her sleeve
  const besideHerMom = room => { const at = places(room.box), mom = who(room.my, "mom"); return [mom.along - 40 * at.size(mom.row) / at.span, mom.row + 0.1]; };
  // Somebody says no. It stands in a bubble over that person, so you see who it is.
  const OKAY = "That's okay. Watching is good, too.";
  const saysNo = room => { room.my.wave = true; room.my.asks = room.my.sits; };
  const noIsSaid = room => { room.my.wave = false; room.my.asks = ""; };
  const doorShuts = room => { room.my.open = 0; room.my.enter = 1; };

  function lieDown(room, sound = "breathe") {
    room.my.rest = true;
    room.my.asks = room.my.offer = "";
    Sound.music(null);                                       // the good quiet needs no song
    Sound.play(sound);
  }

  // The kid changes the song. With no speaker in the bag he claps a new beat.
  function changeSong(room) {
    const my = room.my;
    my.song = true;
    if (my.has.speaker) return Sound.music(KID_SONG);
    my.clap = true;
    for (const at of [0, 0.3, 0.6, 1, 1.2, 1.6, 1.9, 2.2, 2.6, 2.8]) room.later(at, () => Sound.play("tick"));
  }


  // ==========================================================
  //  4. THE THREE VISITS
  //  The words are the words of the story. Please don't change them.
  // ==========================================================

  // Every walk says how, and to whom. A ring on the floor shows where (drawWay).
  const goTell = where => room => (room.byKeys ? "Hold the right arrow. " : "Press, slide right and hold. ") + where;
  const walk = (room, stop, where, more) => ({ hand: "walk", stop, to: walkedTo(planOf(room.my).stops[room.my.visit][stop]), seconds: WHOLE_WAY, fastest: SOFT, soft: true, tooFast, showsHow: true, waits: 9, showAfter: 0.6, say: goTell(where), start: stands, ...more });
  const packed = (id, beats) => Carry.isPacked(id) ? beats : [];

  // Everybody gets one at the same moment. The one who rests gets one too, and stays right where they are.
  const snackBeats = [
    { hand: "tap", spots: room => [{ id: "snacks", ...bagSpot(room.box) }], say: "One for you. One for you.", start: stands,
      done: room => { room.my.snack = room.time; Sound.play("bubble"); } },
    { seconds: 2.6 }
  ];

  // A pile of blankets on a chair. People take one, or pass it on.
  const warmBeats = [
    { hand: "tap", spots: room => [{ id: "warm", ...pileSpot(room.box) }], say: "Tap to pass one on.", start: stands,
      done: room => { room.my.warm = true; Sound.play("paper"); } },
    { seconds: 3.4,                                          // mom puts one around her own girl
      start: room => { room.my.wraps = true; goTo(room.my, "girl", besideHerMom(room), "floor"); room.later(2, () => { room.my.wrapped = true; }); },
      done: room => { room.my.wraps = false; room.my.wrapped = true; toMat(room.my, "girl"); } }
  ];
  const restLong = () => Carry.isPacked("warm") ? 3 : 2;     // warm people rest longer
  const goodbye = { seconds: 2.4, start: room => { room.my.wave = true; } };        // a small wave from the one who did not join

  // ---------- visit 1: only the kids ----------
  const firstVisit = room => [
    { say: "They let her in. Now she's the guest.", start: music,
      done: room => { doorShuts(room); goTo(room.my, "big", CHAIRS.big, "chair"); } },
    walk(room, 0, "Walk to the kids."),
    { hand: "move", move: "any", say: "Show them a move! Tap, flick or pull down.",
      done: room => { join(room.my, "kid"); join(room.my, "girl"); } },
    { hand: "move", move: "any", times: 2, say: "Ha! He's doing it on one leg.", each: () => Sound.play("pop") },
    { say: "¡Ven, mamá!", who: voiceOf(room, "girl"), start: room => { room.my.tug = true; goTo(room.my, "girl", [besideMom(room), 0.35], "floor"); },
      done: room => { room.my.tug = false; toMat(room.my, "girl"); } },
    { say: "He changed the song. It's better!", start: changeSong },
    { hand: "move", move: "any", times: 2, say: "Tap, flick or pull down.", start: stands, each: () => Sound.play("pop"), done: room => { room.my.clap = false; } },
    ...packed("snacks", snackBeats),
    walk(room, 1, "Bring her a mat.", { start: lookFor("later") }),
    { say: OKAY, start: room => { stands(room); saysNo(room); }, done: noIsSaid },
    ...packed("warm", warmBeats),
    { hand: "breathe", breaths: restLong(), say: "Shh. Everybody rests.", start: lieDown },
    goodbye
  ];

  // ---------- visit 2: the grown-ups. Walk there, then let go of the glass ----------
  const secondVisit = room => [
    { say: HER.cameBack, start: music, done: room => { doorShuts(room); goTo(room.my, "abuelo", CHAIRS.abuelo, "chair"); } },
    walk(room, 0, "Bring the mom a mat.", { start: lookFor("mom") }),
    { hand: "breathe", breaths: 2, say: "Now let go, and wait for her.", start: offerMat("mom"),
      each(room, n) { if (n === 0) { join(room.my, "mom"); join(room.my, "girl"); room.my.offer = ""; room.say("She looked up. Now you breathe together."); } },
      done: room => { join(room.my, "mom"); join(room.my, "girl"); } },
    walk(room, 1, "Now Abuelo.", { start: room => { lookFor("abuelo")(room); room.my.girlMoved = true; toMat(room.my, "girl"); } }),
    { hand: "breathe", breaths: 2, say: "Let go, and wait for him.", start: offerMat("abuelo"),
      each(room, n) {
        if (n === 0) { join(room.my, "abuelo"); room.my.offer = ""; room.say("My knees are older than this city.", { name: "Abuelo" }); }
      },
      done: room => { join(room.my, "abuelo"); join(room.my, "big"); } },
    { hand: "move", move: "foldDown", say: "Pull down to fold.", start: stands, each: () => Sound.play("pop") },
    { hand: "move", move: "foldDown", say: "Abuelo says: lower.",
      start: room => goTo(room.my, "abuelo", [behindHer(room), 1.9], "helps"),
      done: room => { room.my.lower = true; Sound.play("chime"); } },
    { seconds: 2.6, done: room => { room.my.lower = false; toMat(room.my, "abuelo"); } },
    ...packed("snacks", snackBeats),
    ...packed("warm", warmBeats),
    { hand: "breathe", breaths: restLong(), say: "Somebody is snoring. That means it's working.", start: room => lieDown(room, "snore") },
    { slow: true, seconds: GOOD_QUIET, say: "Shh, this is the good quiet. You can close your eyes in this one.", start: room => { room.my.shut = true; },
      done: room => { room.my.shut = false; } },
    goodbye
  ];

  // ---------- visit 3: they lead, and you follow ----------
  const shows = (move, more) => ({ hand: "move", move, say: "Her turn. Copy her!",
    start: room => { room.my.shows = move; }, each: () => Sound.play("join"), ...more });

  const thirdVisit = room => [
    { say: HER.cameBack, start: music, done: room => { doorShuts(room); join(room.my, "later"); } },       // she said "not today" twice. Now she has a mat ready
    walk(room, 0, "Walk in."),
    { hand: "drag", say: "There's a mat here, if you want it.",
      spots: room => [{ id: "from", ...besideHer(room) }, { id: "to", ...floorSpot(room.box, ...matPlace(room.my, "newest")) }],
      start: room => { stands(room); room.my.open = 1; if (!who(room.my, "newest")) room.my.people.push(somebodyAt("newest", DOOR, 0.05, { on: "door" })); },
      done: room => { join(room.my, "newest"); room.my.open = 0; Sound.play("mat"); } },
    { seconds: 2.4 },                                        // she comes in and finds her place
    { say: OKAY, start: saysNo, done: noIsSaid },
    shows("reachUp"),
    shows("turnOut"),
    shows("foldDown", { done: room => { room.my.shows = ""; } }),
    ...packed("snacks", snackBeats),
    ...packed("warm", warmBeats),
    { hand: "breathe", breaths: 3, say: "She started it. Follow her!", start: room => { lieDown(room); room.my.leads = true; room.my.toLight = 1; } },
    { ...goodbye, slow: true, seconds: 4.5 }
  ];


  // ==========================================================
  //  5. DRAWING PEOPLE
  // ==========================================================

  // Small things of our people. They go into the lists of neighbors.js, and there everything is painted for a big page.
  // small() makes the pen fit, so the numbers here are the numbers of people.js: a grown-up is about 85 tall.
  const small = paint => (brush, t) => { brush.scale(1 / PAGE_TO_CROWD, 1 / PAGE_TO_CROWD); paint(brush, t); };

  // 0, 0 is the middle of the head.
  HATS.shelterMustache = small(brush => kit.inked(brush, () => {
    brush.moveTo(4.4, 3.4);
    brush.quadraticCurveTo(-1, 2.4, -3.6, 7);
    brush.quadraticCurveTo(1, 7.6, 4.4, 5.6);
    brush.quadraticCurveTo(8, 7.6, 12, 6.6);
    brush.quadraticCurveTo(9, 2.4, 4.4, 3.4);
  }, "#d9d4d8", 1.2, INK));

  // A short beard. The smile sits on top of it.
  HATS.shelterBeard = small(brush => {
    kit.inked(brush, () => {
      brush.moveTo(-12.6, 1);
      brush.quadraticCurveTo(-11, 14.6, 2, 15);
      brush.quadraticCurveTo(12.6, 14.4, 12.8, 2);
      brush.quadraticCurveTo(10.4, 9.6, 4.4, 10);
      brush.quadraticCurveTo(-3, 9.6, -7, 5);
      brush.quadraticCurveTo(-10, 4, -12.6, 1);
    }, "#1f1720", 1, INK);
  });

  // The baby sleeps on a lap in a warm wrap. After a loud step two small fists come out.
  // 0, 0 is between the hips. The head is at the knees, so no arm covers the small face.
  let awake = 0;                                             // 0 the baby sleeps, 1 it moves. The room says so
  const BABY = { skin: PEOPLE.later.skin, hair: PEOPLE.later.hair };
  COSTUMES.shelterBaby = small(brush => {
    brush.translate(16, -12);
    brush.rotate(-0.3 + awake * 0.08);
    brush.scale(-1.15, 1.15);
    kit.inked(brush, () => kit.oval(brush, 0, 3, 13.5, 8.5), "#f59a1b", 2.2, INK);
    kit.line(brush, -9, 0, 2, 9, 2, "#d8641a");
    kit.line(brush, -3, -3.5, 8, 7, 2, "#d8641a");
    if (awake) for (const side of [-1, 1]) kit.inked(brush, () => kit.circle(brush, -6 + side * 8, -8 + awake * side * 2, 2.7), BABY.skin, 1.6, INK);
    kit.inked(brush, () => kit.circle(brush, -9, -2, 7), BABY.skin, 2.2, INK);
    brush.beginPath();
    brush.arc(-10, -5.4, 5.2, Math.PI * 1.02, Math.PI * 1.95);
    brush.lineWidth = 3.4;
    brush.strokeStyle = BABY.hair;
    brush.stroke();
    brush.lineWidth = 1.3;
    brush.strokeStyle = INK;
    for (const eye of [-11.4, -6.6]) {
      brush.beginPath();
      if (awake) brush.arc(eye, -1.2, 0.9, 0, Math.PI * 2); else brush.arc(eye, -2, 1.5, 0.3, Math.PI - 0.3);
      brush.stroke();
    }
  });

  // A blanket around the shoulders. Everybody has their own color.
  const SHAWLS = { girl: "#d9567a", mom: "#8fc3d6", abuelo: "#4c86c6", big: "#17a08c", later: "#f2b134", newest: "#5c9a4a", kid: "#7a5bb0" };
  for (const id in SHAWLS) COSTUMES["shelterShawl " + id] = small(brush => {
    brush.save();
    kit.toy(brush, () => {
      brush.moveTo(-10, -31);
      brush.quadraticCurveTo(-21, -26, -20, 2);
      brush.quadraticCurveTo(-8, 7, 1, 1);
      brush.lineTo(3, -16);
      brush.lineTo(8, 1);
      brush.quadraticCurveTo(14, 6, 19, 1);
      brush.quadraticCurveTo(19, -26, 10, -31);
      brush.closePath();
    }, SHAWLS[id], 2.2, INK, () => { for (const y of [-12, -4]) kit.line(brush, -26, y, 26, y, 2.2, "rgba(255, 244, 225, 0.75)"); });
    brush.restore();
  });
  for (const id of ["later", "big"]) COSTUMES["shelterShawl " + id + " baby"] = brush => {                // the baby stays on the lap, on top of the blanket
    brush.save();
    COSTUMES["shelterShawl " + id](brush);
    brush.restore();
    COSTUMES.shelterBaby(brush);
  };

  // An orange for a hand. 0, 0 is the hand.
  HOLDS.list.shelterOrange = small(brush => drawOrange(brush, 2, -8, 1.2));

  // The folded blanket for her girl. 0, 0 is the hand.
  HOLDS.list.shelterBlanket = small(brush => {
    kit.inked(brush, () => kit.roundBox(brush, -9, -9, 24, 15, 5), SHAWLS.girl, 2.2, INK);
    for (const y of [-4.5, 0.5]) kit.line(brush, -7, y, 13, y, 1.8, "rgba(255, 244, 225, 0.75)");
  });

  function drawOrange(brush, x, y, size) {
    kit.inked(brush, () => kit.circle(brush, x, y, 5.6 * size), "#f5871f", 2 * size, INK);
    kit.inked(brush, () => kit.oval(brush, x + 2.4 * size, y - 6.4 * size, 3 * size, 1.6 * size), "#5c9a4a", 1.4 * size, INK);
  }

  // A blanket on top of somebody who lies down. They lie from -48 (the feet) to 48 (the head), or the other way around.
  function drawCover(brush, x, y, size, color, flip) {
    brush.save();
    brush.translate(x, y);
    brush.scale(flip ? -size : size, size);
    kit.toy(brush, () => {
      brush.moveTo(-49, 1);
      brush.quadraticCurveTo(-50, -14, -28, -16);
      brush.quadraticCurveTo(0, -22, 18, -17);
      brush.quadraticCurveTo(23, -8, 21, 1);
      brush.closePath();
    }, color, 2.4, INK, () => { for (const down of [-34, -25, 6, 13]) kit.line(brush, down, -26, down - 2, 4, 2.6, "rgba(255, 244, 225, 0.75)"); });
    brush.restore();
  }

  // ---------- poses that only this room needs ----------

  // Sitting on a folding chair, feet on the floor.
  const onChair = (t, more) => ({
    hip: [-4, -27], chest: [-4, -48], head: [-2, -66 + Math.sin(t * 1.5) * 0.5], kneeL: [11, -28], kneeR: [15, -26], footL: [11, 0], footR: [17, 0],
    elbowL: [-14, -38], elbowR: [9, -37], handL: [6, -31], handR: [14, -31], ...more
  });
  const holdsBaby = (t, more) => onChair(t, { elbowL: [2, -36], handL: [18, -33], elbowR: [2, -33], handR: [15, -28], ...more });
  // Standing, for poses with other arms and legs.
  const onFeet = more => ({
    hip: [0, -33], chest: [0, -54], head: [0, -72], kneeL: [-6, -17], kneeR: [6, -17], footL: [-7, 0], footR: [7, 0],
    elbowL: [-14, -43], elbowR: [14, -43], handL: [-13, -31], handR: [13, -31], ...more
  });
  const wobble = t => Math.sin(t * 3.4) * 2.4;

  const OUR_POSES = {
    shelterChair: t => onChair(t, {}),
    shelterMug: t => onChair(t, { handR: [15, -47 + Math.sin(t * 0.8) * 2], elbowR: [12, -38] }),
    // A baby on the lap: one arm under it. The other hand can wave, or hold an orange.
    shelterHold: t => holdsBaby(t, {}),
    shelterHoldRock: t => holdsBaby(t, { chest: [-4 + Math.sin(t * 5) * 1.6, -48], head: [-2 + Math.sin(t * 5) * 2.4, -66] }),
    shelterHoldWave: t => holdsBaby(t, { handR: [25 + Math.sin(t * 6) * 4, -76], elbowR: [19, -55] }),
    shelterHoldSnack: t => holdsBaby(t, { handR: [13, -51], elbowR: [14, -41] }),
    shelterChairWave: t => onChair(t, { handR: [18 + Math.sin(t * 6) * 4, -72], elbowR: [15, -52] }),
    shelterTug: t => onFeet({ chest: [-6 + Math.sin(t * 5) * 2, -52], head: [-8 + Math.sin(t * 5) * 2, -70], hip: [-3, -32], footL: [-13, 0], footR: [4, 0],
                              elbowL: [8, -56], elbowR: [10, -52], handL: [22, -60], handR: [24, -56] }),
    shelterFinger: t => onFeet({ chest: [3, -53], head: [6, -71], elbowR: [19, -46], handR: [33, -40 + Math.sin(t * 3) * 1.5], elbowL: [-13, -44], handL: [-7, -36] }),
    // He does every move on one leg. A little wrong, and very proud.
    shelterLegReach: t => onFeet({ chest: [wobble(t) * 0.4, -54], head: [wobble(t) * 0.7, -72], kneeL: [0, -17], footL: [0, 0], kneeR: [15, -29], footR: [5, -19],
                                   elbowL: [-18 + wobble(t), -70], elbowR: [18 + wobble(t), -70], handL: [-20 + wobble(t), -91], handR: [20 + wobble(t), -91] }),
    shelterLegTurn: t => onFeet({ chest: [-4 + wobble(t) * 0.4, -53], head: [-4 + wobble(t) * 0.6, -71], kneeL: [0, -17], footL: [0, 0], kneeR: [16, -36], footR: [31, -34 + wobble(t)],
                                  elbowL: [-19, -56], elbowR: [15, -58], handL: [-34, -60 - wobble(t)], handR: [30, -62 + wobble(t)] }),
    shelterLegFold: t => onFeet({ hip: [-3, -35], chest: [13, -36 + wobble(t) * 0.4], head: [24, -28 + wobble(t) * 0.6], kneeL: [-1, -18], footL: [0, 0], kneeR: [-18, -44], footR: [-34, -50 + wobble(t)],
                                  elbowL: [20, -22], elbowR: [24, -22], handL: [24, -8], handR: [30, -9] })
  };
  for (const name in OUR_POSES) People.addPose(name, OUR_POSES[name]);
  const ONE_LEG = { reachUp: "shelterLegReach", turnOut: "shelterLegTurn", foldDown: "shelterLegFold" };

  // ---------- who does what right now ----------

  const isEating = (my, t) => my.snack && t - my.snack > 0.8 && t - my.snack < 5;
  function poseFor(room, one, t) {
    const my = room.my, { id } = one;
    if (one.walks) return "walk";
    if (one.on === "door") return id === "newest" ? "stand" : "holdDoor";
    if (one.on === "helps") return "shelterFinger";
    if (one.on === "chair" && id !== "mom") {
      const waves = my.wave && id === my.sits;
      if (id === WHO_HOLDS[my.visit]) return waves ? "shelterHoldWave" : isEating(my, t) ? "shelterHoldSnack" : my.stir ? "shelterHoldRock" : "shelterHold";
      return waves ? "shelterChairWave" : id === "abuelo" ? "shelterMug" : "shelterChair";
    }
    if (id === "girl" && my.tug) return "shelterTug";
    if (id === "mom" && my.wraps && !my.wrapped) return "handOut";
    if (!one.joined) return id === "mom" ? "stand" : room.beatNow === 0 && my.visit === "second" || my.enter > 0.4 && my.has.outfits ? "wave" : "stand";
    if (my.rest) return lies(id) ? "rest" : "breathe";
    if (room.beat.hand === "breathe" && ["mom", "abuelo", "big"].includes(id)) return "breathe";
    if (my.clap && id === "kid") return "clap";
    if (my.shows && id === "girl") return my.shows;
    if (room.beatNow === 0) return "wave";
    const { pose } = copyWave(room, HOW_LATE[id], 0.22);
    if (pose === "stand" || pose === "breathe") return my.song && ["kid", "girl"].includes(id) && my.has.speaker ? "dance" : "stand";
    return id === "kid" ? ONE_LEG[pose] || pose : pose;
  }
  const HOW_LATE = { kid: 0, girl: 1, mom: 2, abuelo: 4, big: 3, later: 3, newest: 5 };       // the kids copy at once, the others one after another
  const lies = id => id === "kid" || id === "girl" || id === "big";


  // ==========================================================
  //  6. DRAWING THINGS
  // ==========================================================

  // Where everything stands. We ask in every picture, because a phone can turn.
  function places(box) {
    const { upright, bottom, wide, middle } = box, wall = bottom - (upright ? 424 : 236), span = Math.min(wide - 16, 1080);
    const rows = upright ? [[wall + 44, 1.5], [wall + 196, 1.62], [wall + 394, 1.78]] : [[wall + 34, 1.14], [wall + 96, 1.22], [wall + 178, 1.5]];
    const x = along => middle + (along - 0.5) * span;
    const between = (row, n) => { const low = Math.min(1, Math.floor(row)); return rows[low][n] + (rows[low + 1][n] - rows[low][n]) * (row - low); };
    return { wall, span, x, y: row => between(row, 0), size: row => between(row, 1), mat: upright ? 0.74 : 0.92, door: { x: x(DOOR), wide: upright ? 92 : 84, tall: upright ? 226 : 176 } };
  }

  const floorSpot = (box, along, row) => { const at = places(box); return { x: at.x(along), y: at.y(row) - 8, size: 40 }; };
  const besideHer = room => { const at = places(room.box); return { x: at.x(herAlong(room)) + 66 * at.size(2), y: Math.min(at.y(2) - 4, room.box.bottom - 48), size: 40 }; };
  const bagSpot = box => { const at = places(box); return { x: at.x(0.165), y: at.y(0.55) - 24, size: 42 }; };
  const pileSpot = box => { const at = places(box); return { x: at.x(0.25), y: at.y(0) - 52 * at.size(0), size: 42 }; };
  // Where somebody's words come from. It is asked again in every picture, so it is right on a turned phone, too.
  function voiceOf(room, id) {
    const mouth = () => { const at = places(room.box), one = who(room.my, id); return { x: at.x(one.along), y: at.y(one.row) - 72 * at.size(one.row) * one.look.size }; };
    return { name: "", get x() { return mouth().x; }, get y() { return mouth().y; } };
  }

  function drawMat(brush, x, y, size, color) {
    kit.toy(brush, () => kit.polygon(brush, [x - 38 * size, y - 5 * size, x + 34 * size, y - 5 * size, x + 44 * size, y + 6 * size, x - 48 * size, y + 6 * size]), color, 4, INK,
      () => kit.line(brush, x - 44 * size, y + 2.6 * size, x + 40 * size, y + 2.6 * size, 2.4, "rgba(255, 255, 255, 0.4)"));
  }

  // A mat that is still rolled up.
  function drawRoll(brush, x, y, size, color) {
    kit.inked(brush, () => kit.roundBox(brush, x - 26 * size, y - 15 * size, 52 * size, 16 * size, 7 * size), color, 3.6, INK);
    kit.inked(brush, () => kit.oval(brush, x + 24 * size, y - 7 * size, 6 * size, 8 * size), kit.lighter(color, 0.35), 3, INK);
    kit.line(brush, x - 9 * size, y - 14 * size, x - 9 * size, y, 3, "#fff4e1");
  }

  function drawFoldingChair(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = "round";
    for (const [wide, color] of [[6.4, INK], [3, "#b9c2cc"]]) {
      brush.beginPath();
      for (const [x1, y1, x2, y2] of [[-19, -57, 9, 1], [15, -26, -17, 1]]) { brush.moveTo(x1, y1); brush.lineTo(x2, y2); }
      brush.lineWidth = wide;
      brush.strokeStyle = color;
      brush.stroke();
    }
    kit.inked(brush, () => kit.roundBox(brush, -23, -58, 9, 24, 4), "#c7774a", 2.6, INK);
    kit.inked(brush, () => kit.roundBox(brush, -18, -28, 38, 7, 3), "#c7774a", 2.6, INK);
    brush.restore();
  }

  // Her one bag, with two pockets. The same blue bag as on the page where you pack it.
  function drawBag(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineJoin = brush.lineCap = "round";
    brush.beginPath();
    brush.moveTo(-15, -30);
    brush.quadraticCurveTo(0, -56, 15, -30);
    brush.lineWidth = 7.5;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.lineWidth = 3.4;
    brush.strokeStyle = "#d9a441";
    brush.stroke();
    kit.toy(brush, () => kit.roundBox(brush, -30, -33, 60, 34, 9), "#4668a8", 3.4, INK, () => { kit.box(brush, -30, -33, 60, 7, "#6f8fc9"); kit.box(brush, -30, -5, 60, 8, kit.SHADOW); });
    for (const side of [-1, 1]) {
      kit.inked(brush, () => kit.roundBox(brush, side * 14 - 11, -21, 22, 18, 4), "#6484bf", 2.8, INK);
      brush.beginPath();
      kit.star(brush, side * 14, -11.5, 5, 5.6, 2.6, 0);
      brush.fillStyle = "#ffd23f";
      brush.fill();
    }
    brush.restore();
  }

  // The small speaker from her bag (carry.js). When it plays, notes come out.
  function drawSpeaker(brush, x, y, size, t, plays) {
    Carry.draw(brush, "speaker", x, y, size, t);
    if (plays) for (let i = 0; i < 3; i++) drawNote(brush, x + 14 * size, y - 52 * size, (t * 0.4 + i / 3) % 1, i);
  }

  function drawNote(brush, x, y, up, i) {
    const nx = x + up * 34 + Math.sin(up * 7 + i * 2) * 8, ny = y - up * 76;
    brush.save();
    brush.globalAlpha = Math.sin(up * Math.PI);
    brush.lineCap = "round";
    kit.line(brush, nx + 6, ny, nx + 6, ny - 21, 3.4, INK);
    kit.line(brush, nx + 6, ny - 21, nx + 14, ny - 16, 4.4, INK);
    kit.inked(brush, () => kit.oval(brush, nx, ny, 6.6, 5), ["#ffd23f", "#e4572e", "#17a08c"][i], 3, INK);
    brush.restore();
  }

  // A folding chair with warm things on it. After "pass one on" only one is left.
  function drawPile(brush, x, y, size, warm) {
    drawFoldingChair(brush, x, y, size);
    const colors = warm ? ["#4c86c6"] : ["#4c86c6", "#d9567a", "#f2b134", "#7a5bb0"];
    colors.forEach((color, i) => {
      kit.inked(brush, () => kit.roundBox(brush, x - (18 - i) * size, y - (38 + i * 9.6) * size, (37 - i * 2) * size, 11 * size, 5 * size), color, 3, INK);
      kit.line(brush, x + 8 * size, y - (36 + i * 9.6) * size, x + 8 * size, y - (29 + i * 9.6) * size, 3, "rgba(255, 244, 225, 0.8)");
    });
  }

  // zzz. It is a friendly snore, and it goes with his breath.
  function drawSnore(brush, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const up = (t * 0.25 + i / 3) % 1, size = 7 + up * 9, nx = x + up * 34 + Math.sin(up * 8) * 6, ny = y - up * 84;
      for (const [wide, color] of [[8, INK], [3.6, "#fff4e1"]]) {
        brush.save();
        brush.globalAlpha = Math.min(1, Math.sin(up * Math.PI) * 1.6);
        brush.lineJoin = brush.lineCap = "round";
        brush.beginPath();
        brush.moveTo(nx - size / 2, ny - size / 2);
        brush.lineTo(nx + size / 2, ny - size / 2);
        brush.lineTo(nx - size / 2, ny + size / 2);
        brush.lineTo(nx + size / 2, ny + size / 2);
        brush.lineWidth = wide;
        brush.strokeStyle = color;
        brush.stroke();
        brush.restore();
      }
    }
  }

  // How to copy her, with no word: a dot is a tap, an arrow is a flick or a pull.
  const howBig = () => Math.max(1, 34 / 30 / view.scale / 1.6);
  function drawHow(brush, move, x, y, t) {
    const go = (t % 1.4) / 1.4, big = howBig();
    brush.save();
    brush.translate(x, y);
    brush.scale(big, big);
    brush.lineCap = brush.lineJoin = "round";
    kit.inked(brush, () => { kit.circle(brush, 0, 0, 30); }, "#fff4e1", 4, INK);
    if (move === "reachUp") {
      kit.inked(brush, () => kit.circle(brush, 0, 0, 8 - Math.sin(go * Math.PI) * 2), "#e4572e", 3, INK);
      brush.globalAlpha = 1 - go;
      kit.inked(brush, () => kit.circle(brush, 0, 0, 9 + go * 14), "rgba(0, 0, 0, 0)", 3, "#e4572e");
    } else {
      if (move === "foldDown") brush.rotate(Math.PI / 2);
      brush.translate(-4 + go * 8, 0);
      for (const [wide, color] of [[10, INK], [5, "#e4572e"]]) {
        brush.beginPath();
        brush.moveTo(-15, 0);
        brush.lineTo(13, 0);
        brush.moveTo(4, -9);
        brush.lineTo(14, 0);
        brush.lineTo(4, 9);
        brush.lineWidth = wide;
        brush.strokeStyle = color;
        brush.stroke();
      }
    }
    brush.restore();
  }


  // ---------- the whole picture ----------

  function draw(brush, room, t) {
    const my = room.my, at = places(room.box), { left, top, wide, tall } = room.box;
    if (my.tall !== room.box.upright) turned(room);
    room.painted(brush, "wall " + my.visit, (pen, box) => paintShelter(pen, box, my.visit));
    brush.fillStyle = "rgba(43, 27, 66, " + (1 - my.light) * 0.5 + ")";                   // less light in the room, never in the people
    brush.fillRect(left, top, wide, tall);
    // The light has no edges, so a tiny picture of it is enough. It is painted once, and stretched over the room.
    const lamplight = room.strip("lamplight", wide / 6, tall / 6, pen => { pen.scale(1 / 6, 1 / 6); pen.translate(-left, -top); paintLamplight(pen, room.box, at); });
    brush.save();
    brush.globalAlpha = 0.25 + my.light * 0.75;
    brush.drawImage(lamplight, left, top, wide, tall);
    brush.restore();
    drawDoor(brush, at, my.door);
    drawMyThings(brush, room, at, t);
    drawMats(brush, my, at);
    drawBreathOnTheFloor(brush, room, at);
    drawWay(brush, room, at, t);

    // Everybody who is farther away comes first.
    const everybody = my.people.map(one => ({ row: one.row, paint: () => drawOne(brush, room, one, at, t) }));
    everybody.push({ row: 2, paint: () => drawHer(brush, room, at, t) });
    for (const one of everybody.sort((a, b) => a.row - b.row)) one.paint();
    drawRings(brush, room, at, t);
    drawFlyingSnacks(brush, room, at);
    if (my.dim > 0.01) {
      brush.fillStyle = "rgba(43, 27, 66, " + my.dim + ")";
      brush.fillRect(left, top, wide, tall);
    }
    if (my.rest && who(my, "big").joined) drawSnore(brush, at.x(who(my, "big").along) + 50, at.y(who(my, "big").row) - 34, t);
  }

  function drawMyThings(brush, room, at, t) {
    const my = room.my, y = at.y(0.55), size = at.size(0.55);
    if (my.has.warm) drawPile(brush, at.x(0.25), at.y(0), at.size(0), my.warm);
    if (my.has.speaker) drawSpeaker(brush, at.x(0.235), at.y(0.85), size * 0.9, t, !my.rest);
    if (my.enter >= 1) drawBag(brush, at.x(0.165), y, size);
    if (my.enter >= 1 && my.has.snacks) for (const [x, up] of [[-12, 36], [2, 40], [13, 35]].slice(my.snack ? 2 : 0)) drawOrange(brush, at.x(0.165) + x * size, y - up * size, size);
  }

  // With "More mats" everybody has their own, and she has one, too. Without them the kids share, and she gives hers away.
  function drawMats(brush, my, at) {
    const many = my.has.mats;
    for (const one of my.people) {
      if (!one.joined) continue;
      const [along, row] = matPlace(my, one.id);
      if (Math.abs(one.along - along) > 0.09 && one.on === "mat") continue;        // still on the way
      if (one.id === "girl" && !many && my.visit !== "third") { drawMat(brush, at.x(along), at.y(row) + 3, at.size(row) * 0.62, MATS.kid); continue; }
      drawMat(brush, at.x(along), at.y(row) + 3, at.size(row) * (one.look.size < 0.8 ? 0.72 : at.mat), MATS[one.id]);
    }
  }

  function drawOne(brush, room, one, at, t) {
    const my = room.my, { id } = one, x = at.x(one.along), y = at.y(one.row), size = at.size(one.row), pose = poseFor(room, one, t), real = size * one.look.size * CROWD_SIZE;
    const since = room.time - room.you.since - HOW_LATE[id] * 0.22, eats = isEating(my, t), holds = pose.startsWith("shelterHold"), warm = my.warm && (id !== "girl" || my.wrapped);
    if (one.on === "chair" && !one.walks && id !== "mom") drawFoldingChair(brush, x, y, real);
    if (holds) awake = my.stir ? Math.sin(t * (calmMotion ? 2 : 14)) || 1 : 0;
    drawPerson(brush, one.look, pose, x, y, one.walks ? one.stepTime : t + HOW_LATE[id], {
      size, flip: looksLeft(room, one), face: one.joined && (my.rest || my.shut || room.beat.hand === "breathe") || pose === "shelterHoldRock" ? "closed" : "",
      from: "stand", blend: ["reachUp", "turnOut", "foldDown"].includes(pose) && since > 0 ? Math.min(1, since * 4) : 1,
      holds: eats && pose !== "rest" ? "shelterOrange" : pose === "shelterMug" ? "cup" : id === "mom" && pose === "handOut" ? "shelterBlanket" : undefined, over: warm && pose !== "rest" ? "shelterShawl " + id + (holds ? " baby" : "") : holds ? "shelterBaby" : undefined
    });
    if (warm && pose === "rest") drawCover(brush, x, y, real, SHAWLS[id], looksLeft(room, one));
  }

  // People look at the guest, unless they are busy.
  function looksLeft(room, one) {
    const { my } = room;
    if (one.walks) return one.goes < 0;
    if (one.on === "door") return one.id !== "newest";
    if (my.wraps && one.id === "mom") return true;                                // they look at each other
    if (my.wraps && one.id === "girl") return false;
    if (my.rest && lies(one.id)) return one.along < herAlong(room);              // the head is on the side away from her, so every face is free
    if (my.shows || my.rest || one.on === "helps" || one.id === "girl" && my.tug) return false;
    return !["reachUp", "turnOut", "foldDown"].includes(room.you.pose) && one.along > herAlong(room);
  }

  function herAlong(room) { const { my } = room, soft = my.enter * (2 - my.enter); return DOOR + (IN - DOOR) * soft + room.walked * (END - IN); }

  function drawHer(brush, room, at, t) {
    const my = room.my, x = at.x(herAlong(room)), enters = my.enter < 1, row = enters ? 0.4 + 1.6 * my.enter : 2, y = at.y(row), size = at.size(row);
    const walks = enters || room.beat.hand === "walk" && (my.strolls || Math.abs(room.speed) > 0.03), target = my.offer && who(my, my.offer);
    const eats = isEating(my, t), waits = room.beat.hand === "walk" && !walks, pose = walks ? "walk" : target || room.beat.hand === "drag" ? "handOut" : waits ? "stand" : eats ? "hold" : room.you.pose, carries = walks || waits || target;
    if (my.has.mats && !carries && room.beat.hand !== "drag") drawMat(brush, x, y + 4, size * 0.92, MATS.you);
    if (room.beat.hand === "drag") drawTheMatForYou(brush, room, x, y, size);
    if (my.hurry && walks) drawTaps(brush, x, y, my.hurry);
    brush.save();
    if (my.lower) { brush.translate(0, y); brush.scale(1, 0.84); brush.translate(0, -y); }          // Abuelo says: lower
    drawPerson(brush, "you", pose, x, y, walks ? my.steps : t, {
      size, flip: walks ? room.speed < -0.03 : target ? target.along < herAlong(room) : room.beat.hand === "drag", holds: carries ? "mat" : pose === "hold" ? "shelterOrange" : undefined, top: Carry.outfitColor(),
      from: "stand", blend: walks ? 1 : Math.min(1, (room.time - room.you.since) * 4)
    });
    brush.restore();
  }

  // The mat for somebody new. It follows your finger.
  function drawTheMatForYou(brush, room, x, y, size) {
    const finger = room.finger, [from] = room.spots(), holds = finger && !finger.name && Math.hypot(finger.startX - from.x, finger.startY - from.y) < from.size * 1.6;
    drawRoll(brush, holds ? finger.x : from.x, holds ? finger.y + 8 : from.y + 12, size * 0.8, MATS.newest);
  }

  // tap tap tap
  function drawTaps(brush, x, y, hurry) {
    for (let i = 0; i < 3; i++) {
      const out = 1 - hurry / HURRY;
      brush.beginPath();
      brush.arc(x - 26 - i * 16 - out * 20, y - 4, 6 + i * 3, Math.PI * 1.1, Math.PI * 1.9);
      brush.lineWidth = 4;
      brush.strokeStyle = "rgba(255, 244, 225, " + (1 - out) * 0.9 + ")";
      brush.stroke();
    }
  }

  // Where do you walk to? A yellow ring on the floor, and small arrows that lead there.
  function drawWay(brush, room, at, t) {
    const { my, beat } = room;
    if (beat.hand !== "walk" || my.enter < 1) return;
    const x = at.x(IN + beat.to * (END - IN)), y = at.y(2) + 4, size = at.size(2), beatNow = calmMotion ? 0.5 : 0.5 + Math.sin(t * 4) * 0.5;
    brush.save();
    for (const [color, wide] of [[INK, 11], ["#ffd23f", 6]]) {
      brush.beginPath();
      brush.ellipse(x, y, (46 + beatNow * 5) * size, (13 + beatNow * 2) * size, 0, 0, Math.PI * 2);
      brush.strokeStyle = color;
      brush.lineWidth = wide;
      brush.stroke();
    }
    brush.lineCap = brush.lineJoin = "round";
    for (let ax = at.x(herAlong(room)) + 62 * size, i = 0; ax < x - 62 * size; ax += 34 * size, i++) {
      brush.globalAlpha = calmMotion ? 0.8 : 0.4 + 0.6 * Math.max(0, Math.sin(t * 5 - i * 0.9));
      for (const [color, wide] of [[INK, 11], ["#ffd23f", 6]]) {
        brush.beginPath();
        brush.moveTo(ax - 5 * size, y - 8 * size);
        brush.lineTo(ax + 5 * size, y);
        brush.lineTo(ax - 5 * size, y + 8 * size);
        brush.strokeStyle = color;
        brush.lineWidth = wide;
        brush.stroke();
      }
    }
    brush.restore();
  }

  // Everybody who may like a mat has a small ring over the head. "Not today" has none, because it is not a puzzle.
  function drawRings(brush, room, at, t) {
    const my = room.my, over = one => [at.x(one.along), at.y(one.row) - (one.on === "chair" || one.id === "mom" ? 88 : 102) * at.size(one.row) * one.look.size * CROWD_SIZE];
    const shy = { first: ["kid", "girl"], second: ["mom", "abuelo", "big"], third: ["newest"] }[my.visit];
    for (const one of my.people) {
      if (one.joined || !shy.includes(one.id) || my.rest || one.on === "door" && one.id !== "newest") continue;
      const [x, y] = over(one), part = my.offer === one.id ? Math.min(1, room.still / 4) : 0;
      drawRing(brush, x, y - 14, 15, 1, "rgba(43, 27, 51, 0.45)");
      drawRing(brush, x, y - 14, 15, Math.max(0.03, my.ready + (1 - my.ready) * part));
    }
    const asked = !my.rest && who(my, my.asks);
    if (asked && !asked.joined) {
      const [x, y] = over(asked), { left, right } = room.box, half = my.wave ? 90 : 62;      // the bubble never goes over the edge
      wish(brush, my.wave ? "Not today." : "A mat?", Math.max(left + half, Math.min(right - half, x)), y - (shy.includes(asked.id) ? 34 : 6), t);
    }
    // The last breath: the ring over the mom's head fills up first. She is the one to follow.
    if (my.leads && room.beat.hand === "breathe") { const [x, y] = over(who(my, "mom")); drawRing(brush, x, y - 14, 18, Math.max(0.03, airOf(room.still))); }
    if (my.shows && !my.snack) {                               // on the floor, right in front of her mat
      const girl = who(my, "girl"), r = 30 * howBig();
      drawHow(brush, my.shows, at.x(girl.along), Math.min(at.y(girl.row) + 14 + r, room.box.bottom - r - 4), t);
    }
  }

  // The breath goes over the floor, from the one who starts it to everybody else. Under the people, so every face stays free.
  // On the first two visits it starts with her. On the last one it starts with the mom, and she is the last one it gets to.
  const FLAT = 0.3;                                          // a circle on the floor looks this flat
  function drawBreathOnTheFloor(brush, room, at) {
    const my = room.my, time = room.still;
    if (room.beat.hand !== "breathe" || !time) return;       // a finger is down: the breath waits
    const her = { x: at.x(herAlong(room)), y: at.y(2), size: at.size(2) };
    const others = my.people.filter(one => one.joined && !one.walks).map(one => ({ id: one.id, x: at.x(one.along), y: at.y(one.row), size: at.size(one.row) * one.look.size }));
    const first = my.leads && others.find(one => one.id === "mom") || her, away = one => Math.hypot(one.x - first.x, (one.y - first.y) / FLAT);
    const farthest = Math.max(...[her, ...others].map(away)) || 1;
    for (const one of [her, ...others]) {
      const air = airOf(time - away(one) / farthest * RIPPLE);
      brush.save();
      brush.translate(one.x, one.y + 4);
      brush.scale(1, FLAT * 1.15);
      kit.glow(brush, 0, 0, (74 + air * 26) * one.size, "255, 246, 206", air * 0.95);
      brush.restore();
    }
    if (calmMotion) return;
    brush.save();
    brush.beginPath();
    brush.rect(room.box.left, at.wall + 4, room.box.wide, room.box.bottom - at.wall);       // only the floor, never up the wall
    brush.clip();
    for (const wait of [0, 0.45]) {
      const part = ((time - wait) % BREATH_LONG) / 2.4;
      if (time < wait || part > 1) continue;
      brush.beginPath();
      brush.ellipse(first.x, first.y + 4, 60 * first.size + part * farthest * 1.3, (60 * first.size + part * farthest * 1.3) * FLAT, 0, 0, Math.PI * 2);
      brush.lineWidth = wait ? 4 : 8;
      brush.strokeStyle = "rgba(255, 246, 206, " + (1 - part) * 0.95 + ")";
      brush.stroke();
    }
    brush.restore();
  }
  const airOf = time => time > 0 ? 0.5 - 0.5 * Math.cos(time / BREATH_LONG * Math.PI * 2) : 0;       // 0 is empty, 1 is full of air

  // The bubble "Stay?" of the shy people. Never smaller than you can read.
  function wish(brush, words, x, y, t) {
    const big = Math.max(1, 17.5 / 24 / view.scale);
    brush.save();
    brush.translate(x, y);
    brush.scale(big, big);
    drawWish(brush, words, 0, 0, t);
    brush.restore();
  }

  // One orange for everybody, at the same moment.
  function drawFlyingSnacks(brush, room, at) {
    const my = room.my, part = my.snack ? (room.time - my.snack) / 0.8 : 1;
    if (part >= 1) return;
    const x0 = at.x(0.165), y0 = at.y(0.55) - 40;
    for (const one of [...my.people, { along: herAlong(room), row: 2, look: { size: 1 } }]) {
      const x = at.x(one.along), y = at.y(one.row) - 40 * at.size(one.row) * one.look.size;
      drawOrange(brush, x0 + (x - x0) * part, y0 + (y - y0) * part - Math.sin(part * Math.PI) * 90, at.size(one.row));
    }
  }


  // ==========================================================
  //  7. THE ROOM: one big plain room, painted once
  // ==========================================================

  const WALL = { high: "#f0d7ab", light: "#fae9c8", low: "#6f9f96", lowDark: "#5c8a82", rail: "#a5673c", floor: "#cd9155", gap: "#b57a43", lamp: "#e4572e" };

  function paintShelter(pen, box, visit) {
    const at = places(box), { left, right, top, bottom, wide, upright } = box, sides = upright ? 1 : 0.86, band = upright ? 120 : 84;
    pen.lineJoin = pen.lineCap = "round";
    kit.box(pen, left, top, wide, at.wall - top, WALL.high);
    kit.box(pen, left, at.wall - band, wide, band, WALL.low);
    for (let x = left + 20; x < right; x += 40) kit.line(pen, x, at.wall - band, x, at.wall, 2, WALL.lowDark);
    kit.box(pen, left, at.wall - band - 9, wide, 11, WALL.rail);
    kit.line(pen, left, at.wall - band - 10, right, at.wall - band - 10, 3, INK);
    paintFloor(pen, box, at);
    paintBeams(pen, box, at);
    if (upright) {
      paintWindow(pen, at.x(0.33), at.wall - 420, at.span * 0.52, 176, SKY[visit]);
      paintCoats(pen, at.x(0.3), at.wall - 196, at.span * 0.66, 7, 1);
      paintDrawings(pen, visit, [[0.07, 322], [0.17, 350], [0.26, 306], [0.92, 330], [0.93, 394], [0.09, 398], [0.2, 420]].map(([along, up]) => [at.x(along), at.wall - up]), 1);
    } else {
      paintCoats(pen, at.x(0.215), at.wall - 158, at.span * 0.25, 5, 0.8);
      paintWindow(pen, at.x(0.5), at.wall - 208, at.span * 0.29, 118, SKY[visit]);
      paintDrawings(pen, visit, [[0.845, 178], [0.905, 160], [0.96, 184], [0.86, 118], [0.95, 116], [0.25, 200], [0.325, 204]].map(([along, up]) => [at.x(along), at.wall - up]), 0.8);
    }
    paintLamps(pen, box, at);
    paintDoorFrame(pen, at);
    paintBall(pen, at.x(upright ? 0.965 : 0.985), at.wall + 20, sides);
  }

  // Wooden boards, wider when they are closer to you, and one line of a ball game.
  function paintFloor(pen, box, at) {
    const { left, wide, right, bottom, middle } = box, tall = bottom - at.wall;
    kit.box(pen, left, at.wall, wide, tall, WALL.floor);
    for (let i = 1; i < 9; i++) { const y = at.wall + tall * Math.pow(i / 9, 1.5); kit.line(pen, left, y, right, y, 1.6 + i * 0.25, WALL.gap); }
    for (let i = 0; i < 40; i++) {
      const row = i % 8, y1 = at.wall + tall * Math.pow(row / 9, 1.5), y2 = at.wall + tall * Math.pow((row + 1) / 9, 1.5), x = left + kit.hash(i, 5) * wide;
      kit.line(pen, x, y1, middle + (x - middle) * 1.04, y2, 2, WALL.gap);
    }
    pen.beginPath();
    pen.ellipse(middle + wide * 0.12, at.wall + tall * 0.62, wide * 0.42, tall * 0.42, 0, 0, Math.PI * 2);
    pen.lineWidth = 7;
    pen.strokeStyle = "rgba(255, 244, 225, 0.35)";
    pen.stroke();
    kit.box(pen, left, at.wall, wide, 10, "rgba(43, 27, 51, 0.22)");
    kit.line(pen, left, at.wall, right, at.wall, 4, INK);
  }

  function paintBeams(pen, { left, right, top, wide, upright }, at) {
    if (!upright) return kit.box(pen, left, top, wide, 14, "#7d5236");
    const low = top + 92;
    kit.box(pen, left, top, wide, 92, "#8b5c3c");
    for (let x = left + 60; x < right; x += 122) kit.box(pen, x, top, 22, 92, "#6e4630");
    kit.box(pen, left, low, wide, 16, "#6e4630");
    kit.line(pen, left, low + 17, right, low + 17, 4, INK);
  }

  // The city in the evening. Somewhere out there, other windows have light, too.
  function paintWindow(pen, x, y, wide, tall, sky) {
    const air = pen.createLinearGradient(0, y, 0, y + tall);
    sky.forEach((color, i) => air.addColorStop(i / 2, color));
    kit.inked(pen, () => kit.roundBox(pen, x - 11, y - 11, wide + 22, tall + 22, 6), "#fff4e1", 5, INK);
    pen.save();
    pen.beginPath();
    pen.rect(x, y, wide, tall);
    pen.clip();
    kit.box(pen, x, y, wide, tall, air);
    for (let i = 0; i < 12; i++) kit.box(pen, x + kit.hash(i, 3) * wide, y + kit.hash(i, 4) * tall * 0.4, 2.6, 2.6, "rgba(255, 246, 220, 0.75)");
    for (let i = 0, left = x - 10; left < x + wide; i++) {
      const w = 34 + kit.hash(i, 6) * 34, h = tall * (0.2 + kit.hash(i, 7) * 0.26);
      kit.box(pen, left, y + tall - h, w, h, i % 2 ? "#33264d" : "#40305c");
      for (let k = 0; k < 4; k++) if (kit.hash(i * 5 + k, 8) > 0.4) kit.box(pen, left + 7 + (k % 2) * 16, y + tall - h + 8 + Math.floor(k / 2) * 15, 7, 9, "#ffd98a");
      if (i === 3) { kit.box(pen, left + 8, y + tall - h - 20, 20, 15, "#33264d"); kit.line(pen, left + 11, y + tall - h, left + 11, y + tall - h - 10, 3, "#33264d"); kit.line(pen, left + 25, y + tall - h, left + 25, y + tall - h - 10, 3, "#33264d"); }
      left += w + 3;
    }
    pen.beginPath();
    kit.polygon(pen, [x + wide * 0.1, y, x + wide * 0.24, y, x + wide * 0.08, y + tall, x - wide * 0.06, y + tall]);
    pen.fillStyle = "rgba(255, 255, 255, 0.13)";
    pen.fill();
    pen.restore();
    for (const part of [1 / 3, 2 / 3]) { kit.line(pen, x + wide * part, y, x + wide * part, y + tall, 11, INK); kit.line(pen, x + wide * part, y, x + wide * part, y + tall, 6, "#fff4e1"); }
    pen.strokeStyle = INK;
    pen.lineWidth = 3;
    pen.strokeRect(x, y, wide, tall);
    kit.inked(pen, () => kit.roundBox(pen, x - 22, y + tall + 10, wide + 44, 13, 4), "#fff4e1", 4, INK);
    // a small plant on the sill
    const px = x + wide - 26, py = y + tall + 10;
    for (const turn of [-0.7, -0.2, 0.35, 0.8]) kit.inked(pen, () => pen.ellipse(px + Math.sin(turn) * 17, py - 22 - Math.cos(turn) * 13, 6, 14, turn, 0, Math.PI * 2), "#5c9a4a", 3, INK);
    kit.inked(pen, () => kit.polygon(pen, [px - 13, py - 19, px + 13, py - 19, px + 9, py, px - 9, py]), "#c7774a", 3.4, INK);
  }

  // Coats on hooks, big ones and small ones.
  const COATS = [["#c8443c", 1], ["#4c86c6", 0.62], ["#7a5a3c", 1.05], ["#f2b134", 0.56], ["#5b2a6e", 0.98], ["#17a08c", 0.66], ["#3a5580", 1.02]];
  function paintCoats(pen, x, y, wide, howMany, size) {
    kit.inked(pen, () => kit.roundBox(pen, x - 14, y - 9, wide + 28, 16, 5), WALL.rail, 4, INK);
    for (let i = 0; i < howMany; i++) {
      const [color, tall] = COATS[i % COATS.length], cx = x + (i + 0.5) * wide / howMany, big = size * tall;
      paintCoat(pen, cx, y + 4, big, color, i);
      kit.inked(pen, () => kit.circle(pen, cx, y - 1, 5 * size), "#ffd23f", 2.6, INK);
    }
  }
  function paintCoat(pen, x, y, size, color, i) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    pen.rotate((kit.hash(i, 9) - 0.5) * 0.1);
    for (const side of [-1, 1]) kit.inked(pen, () => { pen.moveTo(side * 9, 8); pen.quadraticCurveTo(side * 29, 24, side * 25, 72); pen.lineTo(side * 14, 72); pen.lineTo(side * 11, 32); pen.closePath(); }, kit.darker(color, 0.12), 3.6, INK);
    kit.toy(pen, () => { pen.moveTo(-9, 2); pen.quadraticCurveTo(0, 10, 9, 2); pen.quadraticCurveTo(19, 9, 19, 24); pen.lineTo(23, 92); pen.lineTo(-23, 92); pen.lineTo(-19, 24); pen.quadraticCurveTo(-19, 9, -9, 2); pen.closePath(); }, color, 3.6, INK, () => {
      kit.box(pen, 7, 0, 20, 100, kit.SHADOW);
      kit.line(pen, 0, 8, 0, 92, 2.6, INK);
      for (const up of [26, 44, 62]) kit.inked(pen, () => kit.circle(pen, -5, up, 2.4), "#fff4e1", 1.6, INK);
    });
    if (i % 3 === 1) {                                       // a long scarf
      kit.inked(pen, () => kit.roundBox(pen, -13, 2, 26, 11, 5), "#fff4e1", 3, INK);
      kit.inked(pen, () => kit.roundBox(pen, 3, 8, 10, 44, 3), "#fff4e1", 3, INK);
      for (const down of [20, 30, 40]) kit.line(pen, 4, down, 12, down, 3, "#d9567a");
    }
    pen.restore();
  }

  // Drawings by the kids who live here. With every visit there are more of them.
  const HOW_MANY_DRAWINGS = { first: 2, second: 4, third: 7 };
  function paintDrawings(pen, visit, where, size) {
    where.slice(0, HOW_MANY_DRAWINGS[visit]).forEach(([x, y], i) => paintDrawing(pen, x, y, size, i));
  }
  function paintDrawing(pen, x, y, size, i) {
    const color = ["#e4572e", "#4c86c6", "#d9567a", "#f2b134", "#7a5bb0", "#17a08c", "#c8443c"][i];
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    pen.rotate((kit.hash(i, 12) - 0.5) * 0.24);
    kit.inked(pen, () => pen.rect(-23, -28, 46, 56), "#fffaf0", 3.4, INK);
    kit.box(pen, -8, -33, 16, 9, "rgba(255, 210, 63, 0.9)");                       // tape
    pen.lineWidth = 3.4;
    pen.strokeStyle = color;
    pen.beginPath();
    if (i % 4 === 0) { pen.arc(0, -4, 8, 0, Math.PI * 2); for (let k = 0; k < 8; k++) { const turn = k * Math.PI / 4; pen.moveTo(Math.cos(turn) * 11, -4 + Math.sin(turn) * 11); pen.lineTo(Math.cos(turn) * 16, -4 + Math.sin(turn) * 16); } }     // a sun
    if (i % 4 === 1) { pen.arc(0, -10, 6, 0, Math.PI * 2); pen.moveTo(0, -4); pen.lineTo(0, 9); pen.moveTo(-12, -8); pen.lineTo(0, 1); pen.lineTo(12, -8); pen.moveTo(-8, 20); pen.lineTo(0, 9); pen.lineTo(8, 20); }       // somebody who reaches up
    if (i % 4 === 2) { pen.moveTo(0, 14); pen.bezierCurveTo(-24, -4, -10, -20, 0, -7); pen.bezierCurveTo(10, -20, 24, -4, 0, 14); }                             // a heart
    if (i % 4 === 3) { pen.moveTo(-13, 15); pen.lineTo(-13, -2); pen.lineTo(0, -15); pen.lineTo(13, -2); pen.lineTo(13, 15); pen.closePath(); pen.moveTo(-3, 15); pen.lineTo(-3, 5); pen.lineTo(4, 5); pen.lineTo(4, 15); }      // a house
    pen.stroke();
    pen.restore();
  }

  function lampSpots(box, at) {
    return box.upright ? [[0.1, at.wall - 470], [0.9, at.wall - 470]] : [[0.4, at.wall - 218], [0.82, at.wall - 218]];
  }
  function paintLamps(pen, box, at) {
    for (const [along, y] of lampSpots(box, at)) {
      const x = at.x(along), big = box.upright ? 1 : 0.72;
      kit.line(pen, x, box.top, x, y - 26 * big, 4, INK);
      kit.inked(pen, () => kit.circle(pen, x, y + 2, 11 * big), "#fff6d0", 3.4, INK);
      kit.toy(pen, () => { pen.moveTo(x - 12 * big, y - 28 * big); pen.lineTo(x + 12 * big, y - 28 * big); pen.quadraticCurveTo(x + 40 * big, y - 18 * big, x + 42 * big, y + 3); pen.lineTo(x - 42 * big, y + 3); pen.quadraticCurveTo(x - 40 * big, y - 18 * big, x - 12 * big, y - 28 * big); pen.closePath(); },
        WALL.lamp, 4.4, INK, () => { kit.box(pen, x + 10 * big, y - 40 * big, 60, 60, kit.SHADOW); kit.line(pen, x - 30 * big, y - 8 * big, x - 12 * big, y - 21 * big, 4, kit.SHINE); });
    }
  }

  // The light of the lamps, on the wall and on the floor. draw() makes it stronger: with the class it gets warmer in here.
  function paintLamplight(pen, box, at) {
    const warm = "255, 214, 128";
    for (const [along, y] of lampSpots(box, at)) {
      const x = at.x(along);
      kit.glow(pen, x, y + 10, box.upright ? 250 : 200, warm, 0.6);
      kit.glow(pen, x, y + 4, 60, "255, 250, 220", 0.9);
    }
    pen.save();
    pen.translate(at.x(0.55), at.y(1.35));
    pen.scale(1, 0.34);
    kit.glow(pen, 0, 0, at.span * 0.56, warm, 0.62);                               // a warm pool where the class is
    pen.restore();
  }

  function paintDoorFrame(pen, at) {
    const { x, wide, tall } = at.door, y = at.wall + 6;
    kit.inked(pen, () => kit.roundBox(pen, x - wide / 2 - 10, y - tall - 10, wide + 20, tall + 10, 5), "#fff4e1", 5, INK);
    kit.box(pen, x - wide / 2, y - tall, wide, tall, "#ffdf9a");                     // the hallway behind it has light
    kit.box(pen, x - wide / 2, y - 26, wide, 26, "#d9a25e");
    kit.line(pen, x - wide / 2, y - 26, x + wide / 2, y - 26, 3, "#b57a43");
  }

  // The door itself moves. open goes from 0 to 1, and its light falls into the room.
  function drawDoor(brush, at, open) {
    const { x, wide, tall } = at.door, y = at.wall + 6, left = x - wide / 2, w = wide * (1 - open * 0.8), lean = open * 16;
    if (open > 0.02) {
      brush.beginPath();
      kit.polygon(brush, [left + w, y, left + wide, y, left + wide + 60 * open, y + 74, left + w - 10 * open, y + 74]);
      brush.fillStyle = "rgba(255, 223, 154, " + open * 0.55 + ")";
      brush.fill();
    }
    brush.lineJoin = "round";
    kit.inked(brush, () => kit.polygon(brush, [left, y - tall, left + w, y - tall + lean * 0.4, left + w, y + lean, left, y]), "#c7774a", 4.6, INK);
    if (w < 26) return;
    const middle = left + w * 0.5;
    kit.inked(brush, () => kit.oval(brush, middle, y - tall * 0.72, w * 0.2, wide * 0.2), "#8fc3d6", 4, INK);           // a round window
    kit.inked(brush, () => kit.roundBox(brush, left + w * 0.16, y - tall * 0.45 + lean * 0.3, w * 0.68, 11, 5), "#b9c2cc", 3.4, INK);
  }

  function paintBall(pen, x, y, size) {
    kit.toy(pen, () => kit.circle(pen, x, y, 17 * size), "#e4783a", 3.6, INK, () => {
      kit.roundShadow(pen, x - 5, y - 5, 17 * size, 17 * size);
      pen.lineWidth = 2.4;
      pen.strokeStyle = INK;
      pen.beginPath();
      pen.moveTo(x - 20, y); pen.lineTo(x + 20, y);
      pen.moveTo(x, y - 20); pen.lineTo(x, y + 20);
      pen.stroke();
    });
  }


  // ==========================================================
  //  8. THE PAGES AND THE CHAPTER
  // ==========================================================

  // The same room, farther away, for the pages of the book.
  Art.addTheme("shelter", {
    ink: INK, sky: WALL.high, skyStops: [WALL.high, WALL.high], sun: WALL.high, sunX: 0.5, sunY: -200, sunSize: 1, haze: "rgba(43, 27, 66, 0.08)", marks: "none",
    cap: "#d99f63", capLight: "#f0c088", capDark: "rgba(0, 0, 0, 0)", trim: "#8b5c3c", groundTop: "#a96b3d", groundMid: "#8f5833", groundDeep: "#75472b", buried: "rgba(0, 0, 0, 0)", plant: "rgba(0, 0, 0, 0)", flower: "rgba(0, 0, 0, 0)"
  }, () => {
    const nothing = kit.makeStrip(0, 1, 0, null, () => {});
    const wall = kit.hiddenCanvas(1604, 440, 1, pen => {
      kit.box(pen, 0, 0, 1604, 440, WALL.high);
      kit.box(pen, 0, 290, 1604, 150, WALL.low);
      for (let x = 20; x < 1604; x += 40) kit.line(pen, x, 290, x, 440, 2.4, WALL.lowDark);
      kit.box(pen, 0, 280, 1604, 14, WALL.rail);
      kit.line(pen, 0, 279, 1604, 279, 4, INK);
      paintWindow(pen, 140, 44, 440, 176, SKY.first);
      paintCoats(pen, 700, 84, 330, 5, 1.5);
      paintWindow(pen, 1130, 44, 340, 176, SKY.first);
    });
    return { clouds: nothing, far: { canvas: wall, top: 0, height: 440, speed: 0.3, below: "#b57a43" }, middle: nothing, near: nothing };
  });

  // Page 1: they were tired. They are together, and they are themselves.
  function pageTired(brush, wide, tall, t) {
    const y = tall - 24, x = along => wide * along;
    drawFoldingChair(brush, x(0.35), y, 1.12);
    drawPerson(brush, PEOPLE.big, "shelterChair", x(0.35), y, t + 3, { size: 0.86, face: "closed" });
    drawPerson(brush, PEOPLE.kid, "sit", x(0.22), y + 4, t + 2, { size: 1.05 });
    drawFoldingChair(brush, x(0.52), y, 1.02);
    drawPerson(brush, PEOPLE.abuelo, "shelterChair", x(0.52), y, t, { size: 0.92 });
    drawPerson(brush, PEOPLE.mom, "stand", x(0.69), y, t, { size: 0.92 });
    drawPerson(brush, PEOPLE.girl, "sit", x(0.81), y + 6, t + 1, { size: 1.05, flip: true, face: "closed" });
  }

  // Page 2: one bag, two pockets, and so many things.
  function pageBag(brush, wide, tall, t) {
    const y = tall - 24;
    drawRoll(brush, wide * 0.66, y + 4, 0.95, "#e4572e");
    drawRoll(brush, wide * 0.67, y - 12, 0.95, "#4c86c6");
    drawRoll(brush, wide * 0.665, y - 28, 0.95, "#d9567a");
    drawSpeaker(brush, wide * 0.79, y + 4, 0.95, t, false);
    drawPile(brush, wide * 0.9, y + 3, 0.92, false);
    drawPerson(brush, "you", "carryMat", wide * 0.27, y + 4, t, { size: 1.12, holds: "mat" });
    drawBag(brush, wide * 0.46, y + 8, 1.45);
  }

  // Page 3: nobody asks. Everybody says hola.
  function pageHola(brush, wide, tall, t) {
    const y = tall - 24;
    drawFoldingChair(brush, wide * 0.13, y - 2, 0.98);
    drawPerson(brush, PEOPLE.later, "shelterHoldWave", wide * 0.13, y - 2, t, { size: 0.86, over: "shelterBaby" });
    for (const [i, id] of ["big", "mom", "abuelo"].entries()) drawPerson(brush, PEOPLE[id], "wave", wide * [0.28, 0.72, 0.89][i], y - 2, t + i, { size: 0.86, flip: i > 0 });
    drawMat(brush, wide * 0.5, y + 7, 1.05, MATS.you);
    drawPerson(brush, "you", "wave", wide * 0.5, y + 6, t, { size: 1.08 });
    drawPerson(brush, PEOPLE.kid, "wave", wide * 0.385, y + 9, t + 1, { size: 1 });
    drawPerson(brush, PEOPLE.girl, "wave", wide * 0.615, y + 9, t + 2, { size: 1, flip: true });
  }

  // The true card: the end of the last visit. Everybody rests on a mat, she too. One of them rests on a chair, and that's okay.
  // Xochi flies high on the left with a lot of light, so only the kids are under it.
  function pageRest(brush, wide, tall, t) {
    const y = tall - 24, x = along => wide * along;
    kit.box(brush, 0, y - 42, wide, tall, WALL.floor);
    for (const up of [28, 11, -10]) kit.line(brush, 0, y - up, wide, y - up, 1.6, WALL.gap);
    kit.line(brush, 0, y - 42, wide, y - 42, 3, INK);
    drawFoldingChair(brush, x(0.94), y - 38, 0.9);
    drawPerson(brush, PEOPLE.big, "shelterHold", x(0.94), y - 38, t + 3, { size: 0.76, flip: true, over: "shelterBaby" });
    const rests = (id, along, down, size, pose = "breathe") => {
      drawMat(brush, x(along), y + down + 2, size * 0.72, MATS[id]);
      drawPerson(brush, PEOPLE[id], pose, x(along), y + down, t + along, { size, flip: pose === "rest", face: "closed" });
    };
    rests("newest", 0.34, -20, 0.84);
    rests("mom", 0.67, -20, 0.84);
    rests("abuelo", 0.8, -14, 0.84);
    rests("later", 0.735, 10, 0.9);
    rests("girl", 0.115, 6, 1, "rest");
    rests("kid", 0.31, 12, 1, "rest");
    drawMat(brush, x(0.53), y + 12, 0.9, MATS.you);
    drawPerson(brush, "you", "breathe", x(0.53), y + 10, t, { size: 1 });
  }

  // Only a little light around Xochi, or she takes the color out of the people beside her.
  const PAGES = [
    { words: "Some families had just come to the city. They were tired.", light: 0.08, crowd: 0, draw: pageTired, look: { x: 6, wide: 268 } },
    { words: HER.oneBag, light: 0.12, crowd: 0, draw: pageBag, look: { x: 18, wide: 304 }, flyLow: [104, 56] },
    { words: HER.noPapers, light: 0.16, crowd: 0, draw: pageHola, look: { x: 2, wide: 326 } }
  ];

  // A true card like all the others. It is written as a page, because here the big word is the year: a second small one on top would be too much.
  const TRUE_CARD = [
    { truth: { big: "2022", after: "LSP began with small pop-up classes in Little Village, and with help and movement inside migrant shelters." },
      year: "", light: 0.6, crowd: 0, draw: pageRest, button: "Go on" }
  ];

  // The small picture on the string of lamps: her bag and a mat, in the light of an open door.
  function picture(brush, wide, tall) {
    const size = tall / 120, floor = tall * 0.78;
    kit.box(brush, 0, 0, wide, tall, WALL.high);
    kit.box(brush, 0, floor, wide, tall - floor, WALL.floor);
    kit.line(brush, 0, floor, wide, floor, 3 * size, INK);
    kit.inked(brush, () => kit.roundBox(brush, wide * 0.5 - 26 * size, floor - 76 * size, 52 * size, 76 * size, 3 * size), "#ffdf9a", 4 * size, INK);
    kit.inked(brush, () => kit.polygon(brush, [wide * 0.5 - 26 * size, floor - 76 * size, wide * 0.5 - 40 * size, floor - 68 * size, wide * 0.5 - 40 * size, floor + 10 * size, wide * 0.5 - 26 * size, floor]), "#c7774a", 4 * size, INK);
    drawRoll(brush, wide * 0.5 + 30 * size, floor + 15 * size, size * 0.8, "#e4572e");
    drawBag(brush, wide * 0.5 - 6 * size, floor + 16 * size, size * 0.8);
  }

  const visit = (id, name, beats) => ({ chapter: "shelter", name, music: null, place: "studio", start: room => ({ ...start(id, room.box.upright), sits: id === "third" ? "big" : "later" }), beats, step, draw });
  addRoom("shelterFirst", visit("first", "The first visit", firstVisit));
  addRoom("shelterSecond", visit("second", "The second visit", secondVisit));
  addRoom("shelterThird", visit("third", "The third visit", thirdVisit));

  // Before the second and the third visit the bag opens again, but only when there is something to choose:
  // a thing that is not packed, and it is yours already or you have the coins for it. Or else she takes the same bag.
  const canChoose = () => CARRY.some(({ id, where, price }) => where !== "van" && !Carry.isPacked(id) && (Carry.has(id) || savings.coins >= price));
  const sameBag = visit => () => { if (!canChoose()) Story.goTo(visit); };

  addChapter({
    id: "shelter", name: "The Class That Came to You", year: "2022", theme: "shelter", style: "street", seed: 3200, picture,
    steps: [
      ["pages", PAGES],
      ["pack", "bag"], ["room", "shelterFirst"],
      ["run", sameBag("second visit")], ["pack", "bag"], ["mark", "second visit"], ["room", "shelterSecond"],
      ["run", sameBag("third visit")], ["pack", "bag"], ["mark", "third visit"], ["room", "shelterThird"],
      ["pages", TRUE_CARD, { skip: false }]
    ],
    quick: [{ room: "shelterFirst", name: "Go Gently", picture }]
  });
})();
