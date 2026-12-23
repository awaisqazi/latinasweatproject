// ============================================================
//  A WALL IN THE ROOM
//  One day a wall stands in the middle of the studio. The room is
//  much smaller now, and everybody still wants to come.
//
//  Room 1, wallSpace: scoot the mats closer, so everybody gets a spot.
//  Room 2, wallNoise: bang, bang, bang! Breathe in while it bangs and
//  out while it is quiet. Then the class finishes outside.
//
//  In Quick play room 1 is also a round (mats.js): guests come to the door, and you scoot two mats for each of them.
//
//  Try this: change QUIET, or let two people trade places in TALL.
//  Or put one more line into COMES, and the round gets longer.
//
//  In this file, from top to bottom:
//    1. numbers and words     4. the hands          7. painted once
//    2. who sits where        5. drawing people     8. pages and pictures
//    3. making space          6. the noise          9. the rooms and the chapter
//                                                  10. the round: guests at the door
// ============================================================

(function () {
  const kit = Art.kit, INK = "#2b1b33";
  const WALL = TWEAKS.showWall !== false;            // false in tweaks.js: no wall, and the chapter is called "Full House"


  // ==========================================================
  //  1. NUMBERS AND WORDS
  // ==========================================================

  const QUIET = [6.5, 5.2, 4, 3, 2.2, 1.5];                      // seconds of quiet between the bangs. They get shorter and shorter. All together the noise takes about half a minute
  const BANGS = 3, BANG_APART = 0.6;                             // bang, bang, bang
  const IN = 1.9, OUT = 1.9;                                     // seconds for one breath in, and one breath out
  const ALONE = 5;                                               // nobody touches for this long? Then the breath goes on by itself
  const TINY_SLIDE = 16;                                         // pixels. That is how far you pull a mat
  const GLIDE = 7;                                               // how fast mats scoot. Bigger is faster
  const WALK_IN = 1.1;                                           // seconds from the door to a mat
  const TO_WALL = 1.8, SEES_YOU = 3.2;                           // Doña Meche walks to the new wall and looks at it. After so many seconds she looks at you
  const NAME_IT = 5.5, TOO_LOUD = 4.5;                           // so many seconds these two lines stay. You breathe on, and no fast thumb can skip them
  const STAYS = 4.5;                                             // a line that answers your tap stays at least this long, however fast you tap
  const PACK = 2, WALK_OUT = 5.2;                                // seconds to stand up and roll the mats, and then to walk to the street
  const RING_ALONE = 0.22, RING_WITH_YOU = 0.07;                 // how fast a lost ring comes back by itself: nobody touches, or you breathe. Your breath out is much faster
  const TRICK_SHOWN = 3;                                         // so many times the noise comes with words: when to wait, and when to breathe out

  // The big things that go in a box. The first one you have is the one. "saved" is its name in home.js.
  const BIG_THINGS = [["couch", "the couch"], ["desk", "the front desk"], ["speakers", "the big speaker"], ["board", "the welcome board"],
                      ["plants", "the big plant"], ["water", "the water station"]];

  // The round of Quick play. A guest stands at the door, and in one row there is almost enough room. Tap the mat on each side of the little gap!
  // One line is one guest: [so many seconds for two lights, so many for one light]. After that the two mats scoot by themselves.
  const COMES = [
    [4.2, 6], [3.7, 5.2], [3.3, 4.6], [2.9, 4], [2.5, 3.5], [2.2, 3.1],
    [1.9, 2.7], [1.7, 2.4], [1.55, 2.15], [1.42, 1.95], [1.32, 1.8], [1.24, 1.66],
    [1.17, 1.55], [1.1, 1.45], [1.05, 1.38], [1, 1.32], [0.96, 1.26], [0.92, 1.2]
  ];
  const ROUND = {
    helps: 6,                  // the two mats glow, but only for the first six guests
    see: 0.25,                 // nobody can have seen the gap before this second, so a tap does nothing yet
    next: 1,                   // seconds until the next guest is at the door
    full: 2.6, zip: 0.7, bye: 1.75,      // the class is full: so long until the next class, then arms go up like a zipper, then the six walk out
    fast: 3.2,                 // the zipper is so many times faster than in the Story
    wait: 0.45, waitKeys: 0.85,     // you tapped somebody else? They giggle, and the guest waited so much longer
    again: 4,                  // and each mistake after that costs so many waits more: the second one five times as much, the third one nine times. Who looks first makes one at most
    giggle: 0.8, deaf: 0.4,    // so long they giggle. And right after your tap everybody looks at them, so for this moment nobody else feels a tap
    open: 0.3,                 // the row makes a tiny bit of room by itself. 0 is nothing, 1 is all of it
    kind: 14,                  // until your first touch the two mats are easier to hit: so many pixels more on every side
    lost: [2, 1, 1],           // one number for each class. So many guests in a row without a light? Then the mats glow again, and the next guest has more time for one light
    patient: [3.6, 4.4, 5, 6.5, 8],      // at least so many seconds, and always clearly longer than the last guest had. So everybody who taps the right mats gets a light, however slowly
    clearly: 0.6,              // so many seconds longer, or more
    slow: 4.4,                 // did you need a guest who waits so long, or longer? Then all the next ones are just as patient, until you are quick again
    thumb: 4,                  // and while they are patient, the see-through thumb helps, too: when nobody touched for so many seconds
    wild: 2,                   // so many taps on somebody else, and a guest does not count as lost. So tapping without looking brings no extra time
    glass: 0.04,               // a finger on glass is always a tiny bit late. That is not your fault
    keys: 1.2                  // with keys everything takes so much longer: you have to walk to the mats first
  };
  // The picture at the end. yours: from the middle to the left edge of your mat, when you are 1 big. edge: steps that stay free at the side.
  // apart: at most so much of a mat between two people. closer: is it narrow? Then they stand a tiny bit on each other's mats.
  // back: on a flat phone the back row takes a step to the left, so everybody there stands between two heads
  // step: is there no room beside you? Then somebody of the front row goes into the row behind. That takes so many seconds
  // dark: the shade of the end (mats.js) begins so many steps over your feet, when you are 1 big. after: and it comes after so many seconds, in calm mode at once
  const PHOTO = { yours: 112, edge: 14, apart: 0.34, closer: 0.15, back: 0.25, step: 0.5, dark: 132, after: 0.4 };

  const MAT_COLORS = ["#e4572e", "#7a5bb0", "#f2b134", "#4c86c6", "#d9567a", "#ef8f5a", "#5a6fb8", "#b0578f"];     // no green. The green one is Doña Meche's


  // ==========================================================
  //  2. WHO SITS WHERE, from the back row to the front row
  //  friend0 to friend7 are your own class: first the friends you
  //  saved. Xavier has no mat here. He sits on the corner of Don Beto's.
  // ==========================================================

  const TALL = [["friend5", "friend3", "friend4", "friend7"], ["vanessa", "thing", "friend1", "friend2"],
                ["friend6", "friend0", "beto", "margarita"], ["vero", "you", "meche"]];
  const WIDE = [["friend6", "thing", "friend1", "friend2"], ["margarita", "friend5", "friend3", "friend4", "friend7", "vanessa"],
                ["vero", "friend0", "you", "meche", "beto"]];
  const EARLY = ["you", "margarita", "vanessa", "vero", "friend5", "friend6", "friend7"];
  // In a round everybody has somebody on both sides, and nobody sits behind a big plant. HOSTS are there from the beginning. Six GUESTS come, then they go home, and six others come.
  const ROUND_TALL = [["friend5", "friend3", "friend4", "friend7"], ["vanessa", "friend1", "friend2", "meche"], ["friend6", "friend0", "margarita"], ["vero", "beto", "you"]];
  const ROUND_WIDE = [["friend6", "friend1", "friend2", "vanessa"], ["margarita", "friend5", "friend3", "friend4", "friend7"], ["vero", "friend0", "you", "beto", "meche"]];
  const HOSTS = ["you", "margarita", "vanessa", "vero", "meche", "friend5", "friend6", "friend7"], GUESTS = ["beto", "friend0", "friend1", "friend2", "friend3", "friend4"];
  const REAL = ["margarita", "vanessa", "vero", "meche"];      // we never make up what they do. So in a round their mat wobbles (boing!), and only the others giggle
  let inRound = false;                               // start() of a room writes it down
  const listsNow = () => inRound ? [ROUND_TALL, ROUND_WIDE] : [TALL, WIDE];

  const LATER = ["friend0", "meche", "friend1", "friend2", "friend3", "friend4", "beto", "xavier"];

  const MAT = 96;                                    // one mat is this wide, next to a grown-up who is 100 tall
  const isHere = who => !["margarita", "vanessa", "vero"].includes(who) || who !== heroNow().id;      // she is the player? Then she is "you"

  // Your class, eight people. Not enough friends yet? Then a few new faces come.
  function classOfToday() {
    const friends = MyClass.list(8);
    while (friends.length < 8) friends.push(People.make(5140 + friends.length, "yoga", "shoes"));
    return friends;
  }

  function thingOfToday() {
    const [id, name] = BIG_THINGS.find(([saved]) => savings.owned.includes(saved)) || ["plants", ""];
    return { id, words: name ? "No room for the couch right now. It waits in a box.".replace("the couch", name) : "The big plant waits in a box." };
  }

  // Where everything stands. It only changes when the phone turns.
  let measured = { key: "" };
  function placesOf(box) {
    const key = [box.wide, box.tall, box.top].map(Math.round).join() + (inRound ? " round" : "");
    if (measured.key !== key) measured = { key, ...measurePlaces(box) };
    return measured;
  }

  function measurePlaces({ left, right, top, bottom, wide, tall, upright }) {
    const lists = listsNow()[upright ? 0 : 1], doorAt = left + (upright ? 66 : Math.min(120, wide * 0.093));
    const foot = top + tall * 0.38, back = WALL ? left + wide * (upright ? 0.52 : 0.5) : right + 60, front = WALL ? left + wide * (upright ? 0.66 : 0.6) : right + 60;
    const wallAt = y => back + (front - back) * (y - foot) / (bottom - foot);
    const first = foot + tall * (upright ? 0.085 : 0.15), last = bottom - tall * (upright ? 0.105 : inRound ? 0.092 : 0.07), apart = (last - first) / (lists.length - 1);
    const rows = lists.map((ids, i) => {
      const y = first + (last - first) * (i / (lists.length - 1)) ** 1.1, to = Math.min(right - 14, wallAt(y) - 6);
      const besideDoor = WALL && !upright && i === 0, from = besideDoor ? doorAt : left + 14;                              // on a flat phone the back row starts beside the door, so nobody stands on a head
      const long = upright ? 3.05 : besideDoor ? 3.85 : 4.7, more = besideDoor ? 0.32 : WALL || !upright ? 0 : 1.1;         // long: how many mats fit side by side. more: a step away from the door, or without the wall one more person on the right
      const unit = Math.min((to - from) / (long + more), apart / 84 * MAT);
      return { ids, long, y, unit, size: unit / MAT, left: besideDoor ? from + unit * more : WALL || !upright ? (from + to - unit * long) / 2 : from };
    });
    const size = rows[0].size;
    return { rows, foot, size, back, front, wallAt, roof: Math.max(foot - 200 * size, top + (upright ? 190 : 62)),
             noWindow: inRound && !upright,                   // on a flat phone the string of bulbs hangs where her window is
             door: { x: doorAt, y: foot, size: size * 0.95, keepFree: true }, box: { x: Math.min(right, back) - 50 * size, y: foot + 10 * size, size: 86 * size } };
  }

  // Who sits next to somebody, in front of them or behind them. The phone may turn, so we look at both lists.
  function neighborsOf(who) {
    return listsNow().flatMap(lists => {
      const rows = lists.map(ids => ids.filter(one => one !== "thing")), row = rows.findIndex(ids => ids.includes(who)), at = rows[row].indexOf(who);
      return [-1, 0, 1].flatMap(up => (rows[row + up] || []).filter((one, i) => one !== who && Math.abs(i - at) < 2));
    });
  }

  // Everybody has their own mat. Has somebody close by the same color? Then a friend brings the next one from the list.
  function pickMats(friends) {
    const mats = {}, colorNow = who => who.startsWith("friend") ? mats[who] : matColor(who);
    friends.forEach((look, i) => {
      const own = /^#/.test(look.mat) && look.mat !== matColor("meche") ? look.mat : MAT_COLORS[i], near = neighborsOf("friend" + i).map(colorNow).filter(Boolean);
      const twice = color => near.filter(other => alike(color, other)).length;
      mats["friend" + i] = [own, ...MAT_COLORS].sort((a, b) => twice(a) - twice(b))[0];
    });
    return mats;
  }

  // Do two colors look almost the same? We compare how much red, green and blue is in them.
  function alike(one, other) {
    const parts = color => [1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16)), others = parts(other);
    return sum(parts(one).map((part, i) => Math.abs(part - others[i]))) < 75;
  }

  const rowOf = (at, who) => at.rows.find(row => row.ids.includes(who));


  // ==========================================================
  //  3. MAKING SPACE
  // ==========================================================

  function start(everybodyIsIn, round = false) {
    inRound = round;
    const my = { here: EARLY.filter(isHere), door: [], gap: null, push: { left: 0, right: 0 }, at: {}, since: {}, from: {}, lookSince: -9, stepIn: 0, turned: [], picked: "", friends: classOfToday(),
                 thing: thingOfToday(), boxed: false, zip: 0, sun: 0, sunny: false, air: 0, ring: {}, looks: {}, bangs: [], light: 0, pack: 0, out: 0, after: 0, steady: 1 };
    my.mats = pickMats(my.friends);
    if (!everybodyIsIn) return WALL ? { ...my, here: [...my.here, "thing"] } : my;
    return { ...my, here: [...my.here, ...LATER], turned: ["friend3", "friend4", "friend5", "friend7"], boxed: true, sunny: WALL, sun: 1 };
  }

  const widthOf = (my, who) => who === "thing" ? 1.8 : my.turned.includes(who) ? 0.66 : 1;
  const sum = list => list.reduce((all, one) => all + one, 0);

  // Puts mats next to each other. Gives back the middle of each one. space can be less than nothing: then they overlap.
  function lineUp(my, ids, from, space) {
    const spots = {};
    for (const who of ids) { const wide = widthOf(my, who); spots[who] = from + wide / 2; from += wide + space; }
    return spots;
  }

  // Where everybody in one row belongs. 0 is the left end of the row, and one mat is 1 wide.
  function seatsOf(my, row) {
    const here = row.ids.filter(who => my.here.includes(who)), wide = sum(here.map(who => widthOf(my, who))), room = row.long - wide;
    const loose = lineUp(my, here, Math.max(0, room / (here.length + 1)), room > 0 ? room / (here.length + 1) : room / (here.length - 1));
    if (!my.gap || !row.ids.includes(my.gap.who[0])) return { spots: loose };
    const at = row.ids.indexOf(my.gap.who[0]), left = here.filter(who => row.ids.indexOf(who) < at), right = here.filter(who => row.ids.indexOf(who) > at);
    const tight = Math.min(0.03, (room - my.gap.wide) / Math.max(1, here.length)), wideOf = ids => sum(ids.map(who => widthOf(my, who) + tight));
    const leftEnd = wideOf(left), rightStart = row.long - wideOf(right);
    const closer = { ...lineUp(my, left, 0, tight), ...lineUp(my, right, rightStart + tight, tight) }, spots = {};
    for (const who of here) { const push = my.push[left.includes(who) ? "left" : "right"]; spots[who] = loose[who] + (closer[who] - loose[who]) * push; }
    return { spots, gap: (leftEnd + rightStart) / 2, left: left[left.length - 1], right: right[0] };
  }

  // The mats that can still scoot: the one on the left of the gap and the one on the right.
  function sidesLeft(room) {
    const { my, box } = room, at = placesOf(box), row = my.gap && rowOf(at, my.gap.who[0]);
    if (!row) return [];
    const seats = seatsOf(my, row);
    return ["left", "right"].filter(side => seats[side] && seats[side] !== "thing" && my.push[side] < 1).map(side => ({ side, who: seats[side], row }));
  }

  const scootSpots = room => sidesLeft(room).map(({ side, who, row }) => ({ id: side, x: row.left + room.my.at[who] * row.unit, y: row.y - 20 * row.size, size: 46 * row.size }));

  function gapSpots(room) {
    const { my, box } = room, at = placesOf(box), row = my.gap && rowOf(at, my.gap.who[0]);
    if (!row) return [];
    const middle = seatsOf(my, row).gap, two = my.gap.apart;
    return my.gap.who.filter((who, i) => two || i === 0).map((who, i, all) => ({ id: who, x: row.left + (middle + (i - (all.length - 1) / 2)) * row.unit, y: row.y - 6, size: 42 * row.size }));
  }

  function openGap(room, who, more = {}) {
    Object.assign(room.my, { door: who, picked: "", push: { left: more.open ? 1 : 0, right: more.open ? 1 : 0 }, gap: { who: who.filter(one => one !== "xavier"), wide: 1, ...more } });
  }

  function scoot(room, side) {
    room.my.push[side] = 1;
    room.my.picked = "";
    Sound.play("mat");
  }

  // Come in! They walk from the door to the little space and roll out their mat.
  function comeIn(room, who) {
    const { my } = room;
    who.forEach((one, i) => {
      if (my.here.includes(one)) return;
      my.from[one] = waitPlace(room, one, i, who.length);
      my.here.push(one);
      my.since[one] = room.time - (my.from[one].walked === 1 ? WALK_IN * 0.8 : 0);                            // Doña Meche stands there already
      delete my.at[one];
    });
    my.door = my.door.filter(one => !who.includes(one));
    if (my.gap) {
      const still = my.gap.who.filter(one => !who.includes(one));
      Object.assign(my.gap, { who: still, wide: my.gap.wide * still.length / my.gap.who.length });                     // one of two came in? Then the space is half as wide
    }
    if (my.gap && !my.gap.who.length) my.gap = null;
    Sound.play("mat");
  }

  // Mats glide to where they belong, 120 times a second.
  function glide(room, dt) {
    const { my } = room, part = 1 - Math.exp(-dt * GLIDE);
    for (const row of placesOf(room.box).rows) {
      const spots = my.round && my.round.over ? photoSpots(room, row) : seatsOf(my, row).spots;
      for (const who in spots) my.at[who] = my.at[who] === undefined ? spots[who] : my.at[who] + (spots[who] - my.at[who]) * part;
    }
    const steps = my.gap && my.gap.who[0] === "meche" && !sidesLeft(room).length;
    my.stepIn += ((steps ? 1 : 0) - my.stepIn) * part;
    my.sun += ((my.sunny ? 1 : 0) - my.sun) * Math.min(1, dt * 1.5);
  }


  // ==========================================================
  //  4. THE HANDS
  // ==========================================================

  // wallScoot: pull a mat a tiny bit, in any direction, and it scoots. Or tap the mat, and then the gap.
  addHand("wallScoot", {
    down(room, beat, x, y) { const spot = room.spotAt(x, y); Object.assign(room.my, { grabbed: spot ? spot.id : "", spent: false }); },
    step(room) {
      const { my, finger } = room;
      if (!my.grabbed) return;
      if (!finger) { my.push[my.grabbed] = 0; my.grabbed = ""; return; }                                    // somebody called you away. Nothing is lost
      const pulled = Math.hypot(finger.x - finger.startX, finger.y - finger.startY) * view.scale / TINY_SLIDE;
      my.push[my.grabbed] = Math.min(0.6, pulled * 0.6);
      if (pulled >= 1) this.go(room, my.grabbed);
    },
    up(room, beat, x, y) { this.tap(room, beat, x, y); },
    tap(room, beat, x, y) {
      const { my } = room, spot = room.spotAt(x, y), grabbed = my.grabbed;
      if (my.spent) return;
      my.grabbed = "";
      if (grabbed) my.push[grabbed] = 0;
      if (my.picked) return this.go(room, my.picked);
      if (spot) { my.picked = spot.id; Sound.play("tick"); } else room.miss();
    },
    key(room, beat, name) {
      const sides = sidesLeft(room).map(one => one.side);
      if (name === "left" || name === "right") this.go(room, sides.includes(name) ? name : sides[0]);
      if (name === "jump") { if (room.my.picked) this.go(room, room.my.picked); else room.my.picked = sides[0]; }
    },
    go(room, side) {
      if (!side) return;
      Object.assign(room.my, { grabbed: "", spent: true });
      scoot(room, side);
      if (!sidesLeft(room).length) room.done();
    },
    shows: now => ({ thumb: t => ({ x: t < 0.5 ? 0 : -Math.min(1, (t - 0.5) * 2) * 26, y: 0, down: t > 0.3 && t < 1.5 }), keys: ["left"] }),
    play(room) { const [spot] = room.spots(); return spot ? [["wait", 0.3], ["slide", spot.x, spot.y, spot.x + (spot.id === "left" ? -50 : 50), spot.y, 0.2]] : [["wait", 0.3]]; }
  });

  // wallHold: thumb down is breathing in, thumb up is breathing out. The room ends it, on its own clock. You can't do it wrong.
  addHand("wallHold", {
    quietIsRight: true,
    step(room, beat, dt) {
      const { my } = room, down = this.isDown(room);
      if (down !== my.down) this.turned(room, down);
      my.air = Math.max(0, Math.min(1, my.air + (down ? dt / IN : -dt / OUT)));
      my.steady = Math.min(1, my.steady + dt * 0.25);
      if (beat.teach && down && my.air > 0.9 && !my.told) { my.told = true; room.say("Lift to breathe out."); }
      if (!down && my.full && !my.cut) my.light = 1.5 * (1 - my.air);                                       // a slow breath out carries a light through the room
      if (!down && my.full && my.air === 0) this.breathDone(room);
      const over = beat.seconds ? room.beatTime > beat.seconds + room.wait : beat.bangs ? room.beatTime > NOISE_LONG : my.breaths > my.breathsBefore && room.beatTime > 2;
      if (over) room.done();
    },
    // Is somebody breathing in now? A finger says so. No finger for a while, or one that never lifts? Then the breath comes and goes by itself.
    // The first few times it shows the trick then: in while it bangs, out while it is quiet.
    isDown(room) {
      const { my, finger, beat, beatTime } = room;
      if (finger) my.touched = room.time;
      const resting = finger && room.time - finger.since > IN + 2.2, together = beat.teach && beatTime > 12;
      my.alone = resting || together || room.time - Math.max(my.touched ?? -99, room.time - beatTime) >= ALONE;
      if (!my.alone) return Boolean(finger);
      if (beat.bangs && beatTime < TRICK_ENDS) return GROUP_TIMES.some(at => beatTime >= at && beatTime < at + IN + 0.1);
      return room.time % (IN + OUT + 0.4) < IN + 0.1;
    },
    turned(room, down) {
      const { my } = room;
      if (room.time - (my.turnedAt ?? -9) < 0.6) my.steady = Math.max(0, my.steady - 0.4);                   // too fast to be a breath
      Object.assign(my, { down, turnedAt: room.time, cut: false });
      if (down) my.full = false; else if (my.air > 0.8) my.full = true;
      if (down) my.light = 0;
      if (down && room.time - (my.heard ?? -9) > 4) { my.heard = room.time; Sound.play("breathe"); }        // this sound is one breath in and one out
    },
    // One whole breath. No bang came in the middle? Then the light has reached the last corner, and it stays until the next one.
    breathDone(room) {
      const { my } = room;
      my.full = false;
      my.breaths++;
      if (!my.cut) my.light = 2;
    },
    play: () => [["hold", IN + 0.1], ["wait", OUT + 0.1]]
  });


  // ==========================================================
  //  5. DRAWING PEOPLE
  // ==========================================================

  const soft = part => { const k = Math.max(0, Math.min(1, part)); return k * k * (3 - 2 * k); };
  const between = (a, b, part) => a + (b - a) * part;
  const lookAt = (my, who) => who.startsWith("friend") ? my.friends[who[6]] : my.spare && my.spare.who === who ? my.spare.look : who;

  const colorOf = (my, who) => my.mats[who] || matColor(who);

  // Somebody of today's class, with their own mat. Are you a hero without arms that bend, one you drew or Xochi? In other rooms a small
  // chalk person over your head shows the move then. In here it would be in somebody's face, so your whole picture grows with the air.
  const GROWS = { breathe: [0.08, 0.07], breatheStand: [0.08, 0.07], reachUp: [-0.1, 0.22] };                // so much wider, and so much taller
  function drawOne(brush, room, who, pose, x, y, t, more) {
    const { my } = room, grows = who === "you" && heroNow().noArms && GROWS[pose], part = pose === "reachUp" ? more.blend ?? 1 : my.air;
    more = { mat: colorOf(my, who), ...more };
    if (!grows) return drawPerson(brush, lookAt(my, who), pose, x, y, t, more);
    brush.save();
    brush.translate(x, y);
    brush.scale(1 + grows[0] * part, 1 + grows[1] * part);
    drawPerson(brush, "you", "stand", 0, 0, t, { ...more, from: "stand" });
    brush.restore();
  }

  // How many seconds ago did they come in? Who goes home after a class of the round does the same the other way round: from 1.1 back to 0.
  function ageOf({ my, time }, who) {
    if (my.round && my.round.goes[who]) return WALK_IN - (time - my.round.goes[who]) * 1.3;
    return my.since[who] === undefined ? 99 : time - my.since[who];
  }

  // Where somebody is right now, and how far they have walked: 0 is the door, 1 is their mat.
  function seatOf(room, who) {
    const { my, box } = room, at = placesOf(box);
    if (who === "xavier") {
      const beto = seatOf(room, "beto"), side = beto.x + 66 * beto.size > at.wallAt(beto.y) ? -1 : 1;             // the corner that is not at the wall
      return { ...beto, x: beto.x + side * 38 * beto.size, y: beto.y + 11 * beto.size };
    }
    const row = rowOf(at, who), from = my.from[who] || waitPlace(room, who), spot = spotOf(room, who, row);
    const age = ageOf(room, who), walked = soft(age / WALK_IN), unrolled = soft((age - WALK_IN) / 0.35 + (my.round ? 0.5 : 0));      // in a round the mat is half open when they get there
    const near = soft(age / WALK_IN / 0.75), front = soft((age / WALK_IN - 0.4) / 0.6);                      // first along the back wall, behind everybody, and then to the front
    return { x: between(from.x, spot.x, near), y: between(from.y, spot.y, front), size: between(from.size, spot.size, front), walked, unrolled, row };
  }

  // Where their mat lies. At the end of a round somebody may take one step back, into the row behind them (see photoSpots).
  function spotOf(room, who, row) {
    const { my, time, box } = room, inRow = ({ left, unit, y, size }) => ({ x: left + (my.at[who] ?? 1) * unit, y, size }), spot = inRow(row);
    if (!my.round || !my.round.over || !photoFront(room).back.includes(who)) return spot;
    const behind = inRow(placesOf(box).rows.at(-2)), part = soft((time - my.round.over) / PHOTO.step);
    return { x: between(spot.x, behind.x, part), y: between(spot.y, behind.y, part), size: between(spot.size, behind.size, part) };
  }

  // Everybody and every mat, from the back to the front. waiting: the people who have no spot yet. only: paint nobody else than these
  function drawEverybody(brush, room, t, poseOf, waiting = [], only) {
    const { my } = room, all = [...waiting];
    for (const who of my.here) {
      if (only && !only(who)) continue;
      if (who === "you" && room.beat.part === "end") continue;                                              // the end of a round: you stand in front, on a mat of your own (mats.js)
      const seat = seatOf(room, who);
      if (who === "thing") { all.push({ y: seat.y, draw: () => drawBigThing(brush, my.thing.id, seat, t) }); continue; }
      const pose = poseOf(who, seat);
      if (pose.halo) drawHalo(brush, who, seat, pose.halo);                                                 // rings first, so no face is behind one
      const hop = pose.hop || (my.picked && isPicked(room, who) ? 5 + Math.abs(Math.sin(t * 7)) * 5 : 0);
      if (pose.shadow) all.push({ y: seat.y - 7, draw: () => drawShadow(brush, seat.x, seat.y, 24 * seat.size * pose.shadow, 6 * seat.size * pose.shadow) });
      if (who !== "xavier" && !pose.noMat) all.push({ y: seat.y - 6, draw: () => drawMat(brush, seat.x + (pose.wobble || 0), seat.y - hop * 0.6, seat.size, colorOf(my, who), my.turned.includes(who), Math.min(seat.unrolled, pose.open ?? 1)) });
      all.push({ y: who === "xavier" ? seat.y + 1 : seat.y, draw: () => {
        drawOne(brush, room, who, pose.name, seat.x + (pose.lean || 0), seat.y - hop, t + seat.x, { size: seat.size, ...pose.more });
      } });
    }
    for (const one of all.sort((a, b) => a.y - b.y)) one.draw();
  }

  function isPicked(room, who) { return sidesLeft(room).some(one => one.side === room.my.picked && one.who === who); }

  // A mat on the floor, seen a little from above. open: 0 is rolled up, 1 is flat.
  function drawMat(brush, x, y, size, color, turned, open) {
    const half = (turned ? 30 : 46) * size * Math.max(0.12, open), deep = (turned ? 19 : 12) * size, lean = 6 * size;
    kit.inked(brush, () => kit.polygon(brush, [x - half + lean, y - deep, x + half - lean, y - deep, x + half, y + deep, x - half, y + deep]), color, 3.5, INK);
    kit.line(brush, x - half + lean + 5, y - deep + 5 * size, x + half - lean - 5, y - deep + 5 * size, 3, "rgba(255, 255, 255, 0.4)");
    kit.line(brush, x - half + 6, y + deep - 5 * size, x + half - 6, y + deep - 5 * size, 3, "rgba(43, 27, 51, 0.2)");
    if (open >= 1) return;
    const roll = (4 + 5 * (1 - open)) * size, end = x + half - lean / 2;                                    // the part that is still rolled up
    kit.inked(brush, () => kit.roundBox(brush, end - roll, y - deep - roll, roll * 2, deep * 2 + roll * 1.4, roll), color, 3.5, INK);
    kit.line(brush, end - roll * 0.3, y - deep, end - roll * 0.3, y + deep - roll * 0.6, 2.5, "rgba(255, 255, 255, 0.45)");
  }

  function drawBigThing(brush, id, seat, t) {
    const long = (id === "couch" || id === "desk" ? 170 : 150) * seat.size;
    drawShadow(brush, seat.x, seat.y, long * 0.42, 10 * seat.size);
    drawThing(brush, id, seat.x, seat.y + 6, long, t);
  }

  // One of the ten things. The couch comes without its green rug: green is for Doña Meche's mat in here.
  function drawThing(brush, id, x, y, size, t) {
    brush.save();
    if (id === "couch") {
      const s = size / 206;                                    // in home.js the couch is 206 steps wide, with the rug
      brush.beginPath();
      for (const [left, top, wide, tall] of [[-89, -92, 178, 87], [-75, -6, 14, 10], [61, -6, 14, 10]]) brush.rect(x + left * s, y + top * s, wide * s, tall * s);
      brush.clip();
    }
    Home.drawItem(brush, id, x, y, size, t);
    brush.restore();
  }

  function drawShadow(brush, x, y, wide, tall) {
    brush.beginPath();
    kit.oval(brush, x, y, wide, tall);
    brush.fillStyle = "rgba(43, 27, 51, 0.18)";
    brush.fill();
  }

  // Where somebody waits for a spot: in the open door, behind the last row. Only Doña Meche walks on, to the new wall, right next to you.
  function waitPlace(room, who, i = 0, howMany = 1) {
    const at = placesOf(room.box), { door } = at, small = door.size * 0.9;
    if (room.my.round) return { x: door.x, y: door.y + guestStep(room.box, door.y, small), size: small, walked: 0 };
    if (who !== "meche" || !WALL) return { x: door.x + (i - (howMany - 1) / 2) * 44 * small, y: door.y + 2 + i * 3, size: small, walked: 0 };
    const way = (room.time - room.my.lookSince) / TO_WALL, goal = besideYou(room), front = soft((way - 0.35) / 0.65), y = between(door.y + 2, goal.y, front);
    return { x: Math.min(between(door.x, goal.x, soft(way / 0.75)), at.wallAt(y) - 27 * goal.size), y, size: between(small, goal.size, front), walked: soft(way) };
  }

  // At the wall, next to you. You scooted over? Then she steps into the little space.
  function besideYou(room) {
    const { my, box } = room, row = rowOf(placesOf(box), "meche"), { spots, gap } = seatsOf(my, row), spot = between((my.at.you ?? spots.you) + 1.05, gap ?? row.long, my.stepIn);
    const near = box.upright ? 1 - my.stepIn : 0;                                                               // an upright phone is small. So she stops closer to us first, and you can see her look
    return { x: row.left + spot * row.unit, y: row.y + (7 + 24 * near) * row.size, size: row.size * (1 + 0.14 * near) };
  }

  // The people who wait, each with a rolled mat.
  function waitingPeople(brush, room, t) {
    const { my } = room;
    return my.door.map((who, i) => {
      const { x, y, size, walked } = waitPlace(room, who, i, my.door.length), sees = room.time - my.lookSince;
      const pose = who === "xavier" ? "wave" : walked && walked < 1 ? "walk" : "carryMat", atWall = who === "meche" && walked === 1;
      return { y, draw: () => {
        if (walked) drawShadow(brush, x, y, 24 * size, 6 * size);
        drawOne(brush, room, who, pose, x, y, t + i, { size, flip: atWall && sees > SEES_YOU, face: atWall && sees < SEES_YOU ? "serious" : undefined });
      } };
    });
  }

  // The little space, waiting on the floor.
  function drawGap(brush, room, t) {
    const { my } = room;
    if (!my.gap || !my.gap.who.length || sidesLeft(room).length) return;
    for (const spot of gapSpots(room)) {
      const size = rowOf(placesOf(room.box), spot.id).size, glow = 0.45 + Math.sin(t * 3) * 0.12;
      kit.glow(brush, spot.x, spot.y, 70 * size, "255, 226, 120", glow);
    }
  }

  // A cardboard box with a picture of what is inside. open: the flaps are up.
  function drawBox(brush, x, y, size, id, open, t) {
    const half = size / 2, tall = size * 0.74;
    drawShadow(brush, x, y, half * 1.2, size * 0.09);
    if (open) for (const side of [-1, 1]) kit.inked(brush, () => kit.polygon(brush, [x + side * half, y - tall, x + side * half * 1.45, y - tall * 1.22, x + side * half * 1.1, y - tall * 1.34, x + side * half * 0.5, y - tall]), "#d3a06a", 4, INK);
    kit.inked(brush, () => kit.roundBox(brush, x - half, y - tall, size, tall, 4), "#c58d55", 4.5, INK);
    if (open) return kit.box(brush, x - half + 4, y - tall + 3, size - 8, tall * 0.16, "#6d4527");
    kit.box(brush, x - half * 0.16, y - tall + 2, half * 0.32, tall * 0.3, "#efe0bd");                                        // tape
    kit.inked(brush, () => kit.roundBox(brush, x - half * 0.6, y - tall * 0.66, half * 1.2, tall * 0.56, 3), "#fff4e1", 3, INK);
    drawThing(brush, id, x, y - tall * 0.14, half * 0.86, t);
  }


  // ==========================================================
  //  6. THE NOISE
  // ==========================================================

  // When each bang comes, and when Xochi says what. All in seconds since the noise began. No words: her bubble goes away.
  const BANG_TIMES = [], GROUP_TIMES = [], LINES = [];
  let NOISE_LONG = 1.2;
  QUIET.forEach((quiet, group) => {
    const first = NOISE_LONG, last = first + (BANGS - 1) * BANG_APART;
    GROUP_TIMES.push(first);
    for (let i = 0; i < BANGS; i++) BANG_TIMES.push({ at: first + i * BANG_APART, group });
    if (group === 0) LINES.push({ at: first, words: "Bang! Bang! Bang!" }, { at: last + 1.1, words: "Keep breathing. They breathe with you." });
    else if (group < TRICK_SHOWN) LINES.push({ at: first - 0.8, words: "Wait for the quiet part." }, { at: last + 0.35, words: "Now breathe out." }, { at: last + 3, words: "" });
    NOISE_LONG += BANGS * BANG_APART + quiet;
  });
  const TRICK_ENDS = GROUP_TIMES[TRICK_SHOWN] - 0.1;

  // Something bangs behind the wall. The people close to it look up and lose their ring.
  function bang(room, group) {
    const { my, box } = room, at = placesOf(box), number = my.banged = (my.banged || 0) + 1, reach = 0.35 + group / QUIET.length * 0.75;
    my.bangs = [...my.bangs.slice(-5), { at: room.time, spot: number % 3 }];
    if (my.down === false && my.air > 0.05) my.cut = true;
    my.light = 0;
    for (const who of my.here) {
      const seat = who === "thing" ? null : seatOf(room, who);
      if (!seat || who === "you") continue;
      const near = Math.max(0, Math.min(1, (seat.x - box.left) / (at.wallAt(seat.y) - box.left)));
      if (near > 1 - reach) Object.assign(my, { ring: { ...my.ring, [who]: 0.05 }, looks: { ...my.looks, [who]: room.time } });
    }
    Sound.play("thump");
  }

  function noiseStep(room, dt) {
    const { my, beat } = room;
    glide(room, dt);
    if (beat.bangs) while (my.next < BANG_TIMES.length && BANG_TIMES[my.next].at <= room.beatTime) {
      const { group } = BANG_TIMES[my.next++];
      bang(room, group);
    }
    if (beat.bangs) while (my.nextLine < LINES.length && LINES[my.nextLine].at <= room.beatTime) {
      room.say(LINES[my.nextLine++].words);                                           // "" takes her bubble away
    }
    if (beat.loud && room.time > my.loudNext) { my.loudNext = room.time + BANG_APART; bang(room, QUIET.length); }
    findRings(room, dt);
    if (my.leaving && my.pack >= 1) my.out = Math.min(1, my.out + dt / WALK_OUT);
    if (my.leaving) my.pack = Math.min(1, my.pack + dt / PACK);
    if (beat.after) my.after = Math.min(1, my.after + dt / IN);
  }

  // How far away from you somebody is. A step to the back counts more, because we look at the floor from the side.
  const farFrom = (you, seat) => Math.hypot(seat.x - you.x, (seat.y - you.y) * FLAT);
  const FLAT = 1.6;

  // Rings come back from you outward: the light of your slow breath out reaches one after the other.
  // They also come back by themselves, but slowly.
  function findRings(room, dt) {
    const { my } = room, you = seatOf(room, "you"), seats = my.here.filter(who => who !== "you" && who !== "thing").map(who => [who, seatOf(room, who)]);
    my.farthest = Math.max(1, ...seats.map(([, seat]) => farFrom(you, seat)));
    for (const [who, seat] of seats) {
      const far = farFrom(you, seat), calm = room.time - (my.looks[who] ?? -9) - far / 400, lit = my.light > 0 && far / my.farthest <= my.light;
      my.ring[who] = Math.min(1, (my.ring[who] ?? 1) + dt * (lit ? 3.5 : calm > 0.9 ? my.steady * (my.alone ? RING_ALONE : RING_WITH_YOU) : 0));
    }
  }

  // The light of your breath out: a ring on the floor. It gets bigger until it has reached everybody.
  function drawLight(brush, room) {
    const { my, box } = room, at = placesOf(box), far = my.light, you = seatOf(room, "you");
    if (!far || far >= 1.5 || room.beat.teach) return;
    brush.save();
    brush.beginPath();
    kit.polygon(brush, [box.left, at.foot, at.back, at.foot, at.wallAt(box.bottom), box.bottom, box.left, box.bottom]);      // only on our floor
    brush.clip();
    for (const [line, color] of [[34, "rgba(255, 226, 130, 0.28)"], [10, "rgba(255, 240, 190, 0.8)"]]) {
      brush.beginPath();
      kit.oval(brush, you.x, you.y - 4, my.farthest * far + 40, (my.farthest * far) / FLAT + 24);
      brush.globalAlpha = Math.min(1, (1.5 - far) * 2);
      brush.lineWidth = line;
      brush.strokeStyle = color;
      brush.stroke();
    }
    brush.restore();
  }

  // Three round knocks on the wall. With less motion they only come and go, and nothing moves.
  function drawBangs(brush, room) {
    const at = placesOf(room.box), { right } = room.box;
    for (const { at: when, spot } of room.my.bangs) {
      const age = room.time - when, fade = 1 - age / 2.2;
      if (fade <= 0) continue;
      const wide = right - at.back, x = at.back + wide * [0.34, 0.6, 0.8][spot], y = between(wallTop(at), room.box.bottom, [0.24, 0.42, 0.27][spot]), size = Math.min(1.5, wide / 230), grow = calmMotion ? 1 : 0.6 + soft(age * 4) * 0.4;
      brush.save();
      brush.globalAlpha = Math.min(1, fade * 2);
      for (const [r, line] of [[98, 5], [72, 8]]) {
        brush.beginPath();
        kit.circle(brush, x, y, r * size * grow);
        brush.lineWidth = line;
        brush.strokeStyle = "rgba(120, 84, 60, 0.75)";
        brush.stroke();
      }
      kit.inked(brush, () => kit.circle(brush, x, y, 44 * size * grow), "#fff4e1", 6, INK);
      kit.inked(brush, () => kit.circle(brush, x, y, 24 * size * grow), "#dcbf93", 5, INK);
      drawDust(brush, x, y + 60 * size, age, spot, size);
      brush.restore();
    }
  }

  function drawDust(brush, x, y, age, seed, size) {
    const fall = calmMotion ? 20 : age * 70;
    for (let i = 0; i < 6; i++) {
      const side = (kit.hash(i, seed + 5) - 0.5) * 110 * size;
      brush.beginPath();
      kit.circle(brush, x + side * (1 + (calmMotion ? 0 : age * 0.3)), y + fall * (0.6 + kit.hash(i, 9)), (5 + kit.hash(i, 3) * 7) * size);
      brush.fillStyle = "rgba(255, 246, 226, 0.85)";
      brush.fill();
    }
  }

  // How far the wall jumps to the side right now.
  function shakeNow(room) {
    const last = room.my.bangs[room.my.bangs.length - 1], age = last ? room.time - last.at : 9;
    return calmMotion || age > 0.4 ? 0 : Math.sin(age * 60) * 5 * (1 - age / 0.4);
  }

  // A round light around somebody who breathes. It grows with the air. Yours is the biggest.
  function drawHalo(brush, who, seat, { air, ring }) {
    const you = who === "you", y = seat.y - 36 * seat.size, r = (you ? 50 + air * 42 : 38 + air * 22 * ring) * seat.size;
    brush.save();
    brush.globalAlpha = you ? 1 : 0.15 + ring * 0.75;
    brush.beginPath();
    kit.circle(brush, seat.x, y, r);
    brush.fillStyle = you ? "rgba(255, 226, 130, 0.4)" : "rgba(255, 236, 170, 0.34)";
    brush.fill();
    brush.lineWidth = you ? 9 : 5;
    brush.strokeStyle = you ? "#ffd23f" : "#ffe28a";
    if (ring < 0.5) brush.setLineDash([6, 12]);                                     // a lost ring is only a few dots
    brush.stroke();
    brush.restore();
  }

  function noisePose(room, who, seat) {
    const { my } = room, ring = who === "you" ? 1 : my.ring[who] ?? 1, look = ring < 0.5;                    // no ring? Then they look up. They close their eyes again when it is back
    return { name: look ? "sit" : "breathe", halo: room.beat.loud ? null : { air: my.air, ring }, lean: -(1 - ring) * 9 * seat.size, more: { flip: !look && who !== "you" && seat.x > room.box.left + 170 } };
  }

  // ---------- out of the room, and onto the sidewalk ----------

  // Class is over in here. Everybody stands up, one a bit later than the other, and then the mats roll up.
  function packPose(room, who, seat) {
    const { my } = room, late = kit.hash(who.length, who.charCodeAt(who.length - 1)) * 0.2, up = soft((my.pack - late) / 0.3), rolled = soft((my.pack - late - 0.35) / 0.35);
    const ready = rolled > 0.8 && who !== "xavier", ring = who === "you" ? 1 : my.ring[who] ?? 1;
    return { name: ready ? "carryMat" : "stand", noMat: rolled > 0.8, open: 1 - rolled, shadow: up, lean: -(1 - ring) * 9 * seat.size * (1 - up),
             more: { from: who === "you" ? "breathe" : "sit", blend: up, flip: up > 0.5 || (who !== "you" && seat.x > room.box.left + 170) } };
  }

  // On the sidewalk the class stands close together, in the same rows, so one big ring fits around everybody.
  function streetSeat(room, who) {
    const { my, box } = room, at = placesOf(box), beside = who === "xavier" ? "beto" : who, row = rowOf(at, beside), here = row.ids.filter(one => my.here.includes(one));
    const last = here.length - 1, apart = Math.min(108 * row.size, box.wide * (box.upright ? 0.64 : 0.56) / Math.max(1, last));
    const shift = (last + at.rows.indexOf(row) + (box.upright ? 1 : 0)) % 2 ? 0.5 : 0;                        // never right behind somebody
    const up = box.upright ? box.tall * 0.06 : 14;                                                             // a bit farther back than inside. So on an upright phone the thumb that shows how has its own place, in front of everybody
    return { x: box.middle + apart * (here.indexOf(beside) - last / 2 + shift) - (who === "xavier" ? 46 * row.size : 0), y: row.y - up + (who === "xavier" ? 6 : 0), size: row.size };
  }

  // First they pack. Then the picture slides from the room to the street. With less motion one picture fades into the other.
  function drawWalkOut(brush, room, t) {
    const { my, box } = room, out = soft(my.out), wide = box.wide, slide = calmMotion ? 0 : out;
    if (out < 1) {
      brush.save();
      brush.translate(slide * wide, 0);
      drawRoom(brush, room, t);
      brush.restore();
    }
    if (my.pack < 1) return drawEverybody(brush, room, t, (who, seat) => packPose(room, who, seat));
    brush.save();
    if (calmMotion) brush.globalAlpha = out; else brush.translate((slide - 1) * wide, 0);
    room.painted(brush, "street", (pen, all) => paintStreet(pen, all, placesOf(all)));
    brush.restore();
    if (slide > 0 && slide < 1) for (const [line, color] of [[26, INK], [16, "#f3dfc0"]]) kit.line(brush, box.left + slide * wide, box.top, box.left + slide * wide, box.bottom, line, color);
    drawBigRing(brush, room);
    const walks = my.out < 1, all = my.here.filter(who => who !== "thing").map(who => {
      const seat = seatOf(room, who), goal = streetSeat(room, who), late = 0.22 * (seat.x - box.left) / wide, part = soft((my.out - late) / (1 - 0.22));
      const from = seat.x + slide * wide, to = goal.x + (slide - 1) * wide, step = walks && !calmMotion && !rolls(my, who) ? Math.abs(Math.sin(t * 7 + seat.x)) * 7 * Math.sin(part * Math.PI) : 0;
      return { who, step, x: calmMotion ? (out < 0.5 ? seat.x : goal.x) : between(from, to, part), y: calmMotion ? (out < 0.5 ? seat.y : goal.y) : between(seat.y, goal.y, part), size: seat.size };
    });
    for (const one of all.sort((a, b) => a.y - b.y)) {
      const name = walks ? (one.who === "xavier" ? "walk" : "carryMat") : "reachUp", more = walks ? { flip: true } : { from: "breatheStand", blend: my.air };
      drawShadow(brush, one.x, one.y, 24 * one.size, 6 * one.size);
      drawOne(brush, room, one.who, name, one.x, one.y - one.step, t + one.x, { size: one.size, ...more });
    }
  }

  const rolls = (my, who) => who === "you" ? Boolean(heroNow().rolls) : lookAt(my, who).legs === "wheels";      // wheels do not hop

  // The one breath that did not fit inside. Out here it is as big as it wants to be: it goes around the whole class.
  function drawBigRing(brush, room) {
    const { my, box } = room;
    if (my.out < 1) return;
    const seats = my.here.filter(who => who !== "thing").map(who => streetSeat(room, who)), air = 0.4 + soft(Math.max(my.air, my.after)) * 0.6;
    const top = Math.min(...seats.map(seat => seat.y - 118 * seat.size)), bottom = Math.max(...seats.map(seat => seat.y)), side = Math.max(...seats.map(seat => Math.abs(seat.x - box.middle)));
    const wide = Math.min(box.wide / 2 - 14, side * 1.5) * air, tall = (bottom - top) * 0.6 * air, y = (top + bottom) / 2;
    kit.glow(brush, box.middle, y, Math.max(wide, tall) * 1.3, "255, 236, 170", 0.35 + air * 0.4);
    brush.beginPath();
    kit.oval(brush, box.middle, y, wide, tall);
    brush.lineWidth = 10;
    brush.strokeStyle = "#ffd23f";
    brush.stroke();
  }

  // A see-through thumb that shows how: down, wait, up. It goes away when your own thumb is there.
  function drawBreathThumb(brush, room) {
    const { box } = room, now = room.beatTime % (IN + OUT), down = now < IN, size = Math.min(1.05, box.wide / 600), outside = room.my.leaving, low = outside && box.upright;
    const x = low ? box.right - 130 * size : outside ? box.right - 72 * size : box.left + box.wide * 0.8, y = box.bottom - (low ? 92 : box.upright ? 190 : 150);      // the whole thumb, and room for a phone's home bar. low: in front of the first row
    if (room.finger || !room.beat.teach) return;
    if (room.byKeys) return drawKeys(brush, ["jump"], down ? ["jump"] : [], x, y);
    if (down) drawRing(brush, x, y, (44 + now * 16) * size, 1, "#ffd23f");
    brush.save();
    brush.globalAlpha = 0.85;
    drawThumb(brush, () => ({ x: 0, y: down ? 0 : -8, down }), now, x, y, 1.9 * size);
    brush.restore();
  }


  // ==========================================================
  //  7. PAINTED ONCE: the room, the new wall, the street
  // ==========================================================

  const ROOM = { vault: "#cbd6dd", vaultLight: "#e4ebee", wall: "#edf1f2", wallLow: "#d9e2e7", shade: "#b4c0ca", floor: "#a7afba", floorLight: "#c3cad2", floorDark: "#8d96a3" };
  const BOARD = { face: "#f0e4cd", other: "#e9dac0", tape: "#fffaf0", tapeEdge: "#d8c6a6", screw: "#bfa985" };

  // The still picture of the room. The wall is a picture of its own, because it shakes.
  function drawRoom(brush, room, t) {
    const at = placesOf(room.box), { my } = room;
    room.painted(brush, "room", (pen, box) => paintRoom(pen, box, placesOf(box)));
    if (!my.round) drawLamps(brush, room, t);                                                                           // in a round the string of bulbs hangs there, and the friend walks under it
    if (!WALL) return drawMorePeople(brush, room);
    const window = windowOf(room.box, at);
    kit.glow(brush, window.x, window.y - 20, window.wide * 1.5, "255, 214, 120", my.sun * 0.85);                        // her window, behind the wall
    brush.save();
    brush.translate(shakeNow(room), 0);
    room.painted(brush, "newWall", (pen, box) => paintNewWall(pen, box, placesOf(box)));
    brush.restore();
    if (!my.boxed) return drawBox(brush, at.box.x, at.box.y, at.box.size, my.thing.id, true, t);
    drawBox(brush, at.box.x, at.box.y, at.box.size, my.thing.id, false, t);
  }

  const windowOf = ({ right }, at) => ({ x: between(at.back, right, 0.46), y: at.roof + 58 * at.size, wide: 74 * at.size });
  const wallTop = at => at.roof + 62 * at.size;

  function paintRoom(pen, box, at) {
    const light = pen.createLinearGradient(0, box.top, 0, at.roof);
    light.addColorStop(0, ROOM.shade);
    light.addColorStop(1, ROOM.vaultLight);
    kit.box(pen, box.left, box.top, box.wide, at.roof - box.top + 2, light);
    paintArches(pen, box, at);
    paintBackWall(pen, box, at);
    if (WALL && !at.noWindow) paintHerWindow(pen, windowOf(box, at), at.size);
    paintFloor(pen, box, at);
    paintDoor(pen, at.door);
  }

  // White arches up high, with zig-zag bars.
  function paintArches(pen, box, at) {
    const many = Math.max(1, Math.round(box.wide / 620)), wide = box.wide / many, tall = Math.min(150, (at.roof - box.top) * 0.86), bow = part => at.roof - 8 - tall * (0.1 + 0.9 * (1 - (2 * part - 1) ** 2));
    for (let i = 0; i < many; i++) {
      const left = box.left + i * wide, at8 = k => left + wide * k / 8;
      for (const [shift, color, more] of [[4, ROOM.shade, 0], [0, "#ffffff", 0]]) {
        for (let k = 0; k < 8; k++) kit.line(pen, at8(k), k % 2 ? bow(k / 8) + shift : at.roof - 8 + shift, at8(k + 1), k % 2 ? at.roof - 8 + shift : bow((k + 1) / 8) + shift, 6 + more, color);
        pen.beginPath();
        for (let k = 0; k <= 24; k++) pen.lineTo(left + wide * k / 24, bow(k / 24) + shift);
        pen.lineWidth = 12;
        pen.strokeStyle = color;
        pen.stroke();
      }
    }
    kit.box(pen, box.left, at.roof - 15, box.wide, 15, "#ffffff");
    kit.box(pen, box.left, at.roof, box.wide, 5, ROOM.shade);
  }

  // The white wall in the back, light tubes, and a long mirror. Only a full house has people in the mirror:
  // behind the wall the room is small, and nobody is painted in it who is not there.
  function paintBackWall(pen, box, at) {
    const light = pen.createLinearGradient(0, at.roof, 0, at.foot), s = at.size, right = Math.min(box.right, at.back), from = at.mirrorFrom || at.door.x + 58 * s, to = at.mirrorEnd || right - (WALL ? 104 : 20) * s;
    light.addColorStop(0, ROOM.wall);
    light.addColorStop(1, ROOM.wallLow);
    kit.box(pen, box.left, at.roof + 5, box.wide, at.foot - at.roof, light);
    const top = at.foot - 118 * s, tall = 104 * s;
    kit.inked(pen, () => kit.roundBox(pen, from, top, to - from, tall, 3), "#dbe6ea", 5, "#6b7480");
    pen.save();
    pen.beginPath();
    pen.rect(from + 3, top + 3, to - from - 6, tall - 6);
    pen.clip();
    kit.box(pen, from, at.foot - 48 * s, to - from, 50 * s, "#bcc7cf");
    kit.box(pen, from, at.foot - 52 * s, to - from, 5 * s, "#f4f7f8");
    if (!WALL) People.paintRow(pen, { from: from + 10, to, y: at.foot - 22 * s, every: 34 * s, size: 0.62 * s, poses: ["sit", "sit", "breathe"], style: "yoga", air: "#dbe6ea", howMuchAir: 0.62, seed: 5 });
    for (let x = from + 24 * s; x < to; x += 120 * s) {                                                                    // the shine on the glass
      pen.beginPath();
      kit.polygon(pen, [x + 30 * s, top, x + 52 * s, top, x + 12 * s, top + tall, x - 10 * s, top + tall]);
      pen.fillStyle = "rgba(255, 255, 255, 0.35)";
      pen.fill();
    }
    pen.restore();
    for (let x = from + 44 * s; x < to - 20 * s; x += 130 * s) { kit.glow(pen, x, top - 18 * s, 60 * s, "255, 255, 255", 0.9); kit.inked(pen, () => kit.roundBox(pen, x - 34 * s, top - 21 * s, 68 * s, 7 * s, 3), "#ffffff", 2, "#aab5bf"); }
  }

  // Gray paint, a bit shiny.
  function paintFloor(pen, box, at) {
    const light = pen.createLinearGradient(0, at.foot, 0, box.bottom);
    light.addColorStop(0, ROOM.floorLight);
    light.addColorStop(0.3, ROOM.floor);
    light.addColorStop(1, ROOM.floorDark);
    kit.box(pen, box.left, at.foot, box.wide, box.bottom - at.foot, light);
    kit.box(pen, box.left, at.foot - 7 * at.size, box.wide, 7 * at.size, "#ffffff");
    kit.line(pen, box.left, at.foot, box.right, at.foot, 4, INK);
    for (const [part, tall] of [[0.2, 0.16], [0.36, 0.4], [0.1, 0.62]]) {
      pen.beginPath();
      kit.oval(pen, box.left + box.wide * part, at.foot + (box.bottom - at.foot) * tall, box.wide * 0.13, 10);
      pen.fillStyle = "rgba(255, 255, 255, 0.16)";
      pen.fill();
    }
  }

  // The door they come in. It is always open, with a rolled mat to hold it.
  function paintDoor(pen, { x, y, size: s }) {
    const half = 44 * s, tall = 138 * s;
    kit.inked(pen, () => kit.roundBox(pen, x - half - 9 * s, y - tall - 9 * s, half * 2 + 18 * s, tall + 9 * s, 4), "#ffffff", 5, INK);
    kit.toy(pen, () => kit.roundBox(pen, x - half, y - tall, half * 2, tall, 3), "#ffe9b8", 5, INK, () => {
      kit.box(pen, x - half, y - tall * 0.34, half * 2, tall * 0.4, "#d9c8ae");
      kit.box(pen, x - half, y - tall * 0.4, half * 2, 5 * s, "#b98a62");
      kit.glow(pen, x, y - tall * 0.7, 80 * s, "255, 255, 240", 0.8);
    });
    kit.inked(pen, () => kit.polygon(pen, [x - half, y - tall, x - half - 26 * s, y - tall + 14 * s, x - half - 26 * s, y + 13 * s, x - half, y]), "#c8443c", 5, INK);
    kit.inked(pen, () => kit.circle(pen, x - half - 6 * s, y + 7 * s, 9 * s), "#7a5bb0", 3.5, INK);
    kit.inked(pen, () => kit.circle(pen, x - half - 6 * s, y + 7 * s, 3 * s), "#9c80cc", 2.5, INK);
  }

  // Doña Meche's window. Only the top of it looks over the wall.
  function paintHerWindow(pen, { x, y, wide }, s) {
    const half = wide / 2, tall = 120 * s;
    const trace = () => { pen.moveTo(x - half, y + tall); pen.lineTo(x - half, y); pen.arc(x, y, half, Math.PI, 0); pen.lineTo(x + half, y + tall); pen.closePath(); };
    kit.toy(pen, trace, "#ffe3a0", 6, INK, () => { kit.glow(pen, x, y - 10 * s, wide, "255, 250, 220", 0.9); });
    kit.line(pen, x, y - half, x, y + tall, 5, "#ffffff");
    kit.line(pen, x - half, y, x + half, y, 5, "#ffffff");
  }

  // Pale boards, tape on the seams, no door. It stands right through the middle of the room.
  function paintNewWall(pen, box, at) {
    const top = wallTop(at), right = box.right + 30, bottom = box.bottom + 20, rise = 26 * at.size, topAt = x => top - rise * (x - at.back) / (right - at.back);
    const foot = y => at.wallAt(y), shape = () => kit.polygon(pen, [at.back, top, right, top - rise, right, bottom, foot(bottom), bottom, at.back, at.foot]);
    pen.beginPath();                                                                                                       // its shadow on our floor
    kit.polygon(pen, [at.back, at.foot, foot(bottom), bottom, foot(bottom) - 46 * at.size, bottom, at.back - 22 * at.size, at.foot]);
    pen.fillStyle = "rgba(43, 27, 51, 0.2)";
    pen.fill();
    kit.toy(pen, shape, BOARD.face, 7, INK, () => {
      const seams = [0, 0.13, 0.3, 0.52, 0.8, 1.2].map(part => at.back + (right - at.back) * part);
      seams.slice(1).forEach((x, i) => { if (i % 2) kit.box(pen, seams[i], top - 60, x - seams[i], bottom - top + 60, BOARD.other); });
      for (const x of seams.slice(1, -1)) paintTape(pen, x, topAt(x), x, bottom, 15 + (x - at.back) * 0.03);
      const middle = between(top, at.foot, 0.56);
      paintTape(pen, at.back, middle, right, middle + (right - at.back) * 0.34, 17);
      for (const x of seams.slice(1, -1)) for (let y = topAt(x) + 26; y < bottom; y += 62) for (const side of [-1, 1]) kit.line(pen, x + side * 19, y, x + side * 19 + 0.1, y, 5, BOARD.screw);      // screws
      const shade = pen.createLinearGradient(at.back, 0, at.back + (right - at.back) * 0.5, 0);
      shade.addColorStop(0, "rgba(94, 66, 60, 0.36)");
      shade.addColorStop(1, "rgba(94, 66, 60, 0)");
      kit.box(pen, at.back, top - 60, right - at.back, bottom - top + 80, shade);
      kit.line(pen, at.back, top + 5, right, top - rise + 5, 8, "rgba(255, 255, 255, 0.7)");
    });
  }

  function paintTape(pen, x1, y1, x2, y2, wide) {
    kit.line(pen, x1, y1, x2, y2, wide + 4, BOARD.tapeEdge);
    kit.line(pen, x1, y1, x2, y2, wide, BOARD.tape);
  }

  // Without the wall the room is twice as wide, and just as full. The people left and right of your rows are painted
  // two times, once sitting and once with their arms up, so they cost nothing. This gives back who sits where.
  function morePeople(box, at) {
    const list = [];
    at.rows.forEach((row, n) => [[box.left + 4, row.left], [row.left + row.unit * row.long, box.right - 4]].forEach(([from, to], side) => {
      const many = Math.max(0, Math.floor((to - from) / (row.unit * 0.94))), wide = (to - from) / many;
      for (let i = 0; i < many; i++) {
        const x = from + wide * (i + 0.5), number = n * 8 + side * 4 + i;
        if (n > 0 || !at.door.keepFree || Math.abs(x - at.door.x) > 100 * at.size) list.push({ x, wide, number, row });      // the way in stays free
      }
    }));
    return list;
  }

  function paintMorePeople(pen, box, at, up) {
    for (const { x, number, row } of morePeople(box, at)) {
      drawMat(pen, x, row.y, row.size, kit.pick(MAT_COLORS, number, 6), false, 1);
      drawPerson(pen, People.make(5200 + number, "yoga", "shoes"), up ? "reachUp" : kit.pick(["sit", "breathe", "sit"], number, 3), x, row.y, number, { size: row.size, flip: x > box.middle });
    }
  }

  // The zipper goes through the painted people, too: one after the other gets the picture with the arms up.
  function drawMorePeople(brush, room) {
    const { my, box } = room, sits = () => room.painted(brush, "more", (pen, all) => paintMorePeople(pen, all, placesOf(all)));
    if (!my.zip) return sits();
    const columns = new Map(morePeople(box, placesOf(box)).map(({ x, wide }) => [Math.round(x), { x, wide }]));
    for (const { x, wide } of columns.values()) {
      brush.save();
      brush.beginPath();
      brush.rect(x - wide / 2, box.top, wide, box.tall);
      brush.clip();
      if (armsUp(room, x)) room.painted(brush, "more up", (pen, all) => paintMorePeople(pen, all, placesOf(all), true)); else sits();
      brush.restore();
    }
  }

  // Lamps on long cords. They swing after a bang.
  function drawLamps(brush, room, t) {
    const at = placesOf(room.box), { left } = room.box, wide = Math.min(room.box.right, at.back) - left, last = room.my.bangs[room.my.bangs.length - 1], age = last ? room.time - last.at : 9;
    for (const [i, part] of [0.42, 0.84].entries()) {
      const swing = calmMotion ? 0 : Math.sin(t * 1.1 + i) * 0.015 + Math.sin(age * 5 + i) * 0.22 * Math.exp(-age * 0.7), s = at.size;
      brush.save();
      brush.translate(left + wide * part, at.roof - 6);
      brush.rotate(swing);
      kit.line(brush, 0, 0, 0, 30 * s, 4, INK);
      kit.glow(brush, 0, 40 * s, 62 * s, "255, 250, 224", 0.85);
      kit.inked(brush, () => kit.oval(brush, 0, 34 * s, 26 * s, 9 * s), "#4a4658", 3.5, INK);
      kit.inked(brush, () => kit.oval(brush, 0, 38 * s, 20 * s, 5 * s), "#fffbe8", 2.5, INK);
      brush.restore();
    }
  }

  // The sidewalk in front of the studio, late in the afternoon. The door they come out of is on the right.
  function paintStreet(pen, box, at) {
    const s = at.size, roof = Math.max(box.top + 26, at.foot - 330 * s), sky = pen.createLinearGradient(0, box.top, 0, at.foot);
    sky.addColorStop(0, "#8fd0dc");
    sky.addColorStop(1, "#fdeac2");
    kit.box(pen, box.left, box.top, box.wide, at.foot - box.top, sky);
    kit.inked(pen, () => kit.polygon(pen, [box.left - 9, roof, box.right + 9, roof, box.right + 9, at.foot, box.left - 9, at.foot]), "#c05f48", 5, INK);
    paintBricks(pen, box, roof, at.foot, s);
    kit.inked(pen, () => kit.roundBox(pen, box.left - 9, roof - 14 * s, box.wide + 18, 22 * s, 3), "#f3dfc0", 5, INK);
    const door = box.right - 84 * s;
    for (let x = door - 150 * s; x > box.left - 60 * s; x -= 150 * s) paintBigWindow(pen, x, at.foot - 34 * s, 104 * s, Math.min(200 * s, (at.foot - roof) * 0.62), s);
    paintDoor(pen, { x: door, y: at.foot, size: s });
    const curb = box.bottom - box.tall * 0.05;
    kit.box(pen, box.left, at.foot, box.wide, box.bottom - at.foot, "#e2d5c0");
    for (let k = -8; k < 16; k++) kit.line(pen, box.middle + (k - 4) * 120 * s, at.foot, box.middle + (k - 4) * 200 * s, curb, 3, "#c8b89e");
    for (const part of [0.22, 0.52]) kit.line(pen, box.left, between(at.foot, curb, part), box.right, between(at.foot, curb, part), 3, "#c8b89e");
    kit.box(pen, box.left, at.foot, box.wide, 12 * s, "rgba(43, 27, 51, 0.16)");
    kit.line(pen, box.left, at.foot, box.right, at.foot, 5, INK);
    kit.inked(pen, () => kit.polygon(pen, [box.left - 9, curb, box.right + 9, curb, box.right + 9, box.bottom + 9, box.left - 9, box.bottom + 9]), "#8b8798", 5, INK);
    kit.box(pen, box.left, curb + 3, box.wide, 8, "#f3e8d3");
    if (!at.noPlant) paintPlant(pen, door - 72 * s, at.foot + 12 * s, s);
  }

  function paintBricks(pen, box, top, bottom, s) {
    for (let row = 0, y = top + 24 * s; y < bottom - 8; y += 20 * s, row++) for (let i = 0, x = box.left - 20; x < box.right; x += 46 * s, i++) {
      if (kit.hash(i, row + 40) < 0.72) continue;
      kit.box(pen, x + (row % 2) * 23 * s, y, 40 * s, 14 * s, kit.pick(["#b04f3b", "#cf7055", "#a94b3a"], i, row));
    }
  }

  // A tall window with a round top. The light in the studio is still on.
  function paintBigWindow(pen, x, foot, wide, tall, s) {
    const half = wide / 2, bow = Math.min(half, tall * 0.4), trace = () => { pen.moveTo(x - half, foot); pen.lineTo(x - half, foot - tall + bow); pen.ellipse(x, foot - tall + bow, half, bow, 0, Math.PI, 0); pen.lineTo(x + half, foot); pen.closePath(); };
    pen.lineJoin = "round";
    kit.inked(pen, trace, "#ffffff", 16 * s, "#fbf3e4");
    kit.toy(pen, trace, "#ffe7a8", 5, INK, () => {
      kit.glow(pen, x, foot - tall * 0.4, wide, "255, 252, 232", 0.8);
      kit.box(pen, x - half, foot - tall * 0.2, wide, tall * 0.2, "#e8c987");
    });
    for (const part of [-0.34, 0.34]) kit.line(pen, x + wide * part / 2, foot, x + wide * part / 2, foot - tall + 6, 5 * s, "#fbf3e4");
    kit.line(pen, x - half + 3, foot - tall * 0.55, x + half - 3, foot - tall * 0.55, 5 * s, "#fbf3e4");
    kit.inked(pen, () => kit.roundBox(pen, x - half - 10 * s, foot, wide + 20 * s, 12 * s, 3), "#f3dfc0", 4, INK);
  }

  function paintPlant(pen, x, foot, s) {
    for (const [dx, dy, r] of [[-16, -66, 17], [16, -64, 17], [0, -84, 20], [0, -58, 18]]) kit.inked(pen, () => kit.circle(pen, x + dx * s, foot + dy * s, r * s), "#4f9a63", 4, INK);
    kit.inked(pen, () => kit.polygon(pen, [x - 20 * s, foot - 44 * s, x + 20 * s, foot - 44 * s, x + 14 * s, foot, x - 14 * s, foot]), "#e9a23b", 4, INK);
  }


  // ==========================================================
  //  8. PAGES AND SMALL PICTURES
  // ==========================================================

  // Painted once for each size, then only copied.
  const pictures = {};
  function still(brush, name, wide, tall, paint) {
    const key = name + Math.round(wide) + "x" + Math.round(tall);
    if (!pictures[key]) pictures[key] = kit.hiddenCanvas(wide, tall, 2.4, paint);
    brush.drawImage(pictures[key], 0, 0, wide, tall);
  }

  // The same painters, for a small picture. back and front: where the wall stands. high: where the floor ends.
  function smallPlaces(wide, tall, size, back, front, high = 0.6) {
    const foot = tall * high, box = { left: 0, right: wide, top: 0, bottom: tall, wide, tall, middle: wide / 2 }, wallAt = y => back + (front - back) * (y - foot) / (tall - foot);
    return { box, at: { size, foot, back, front, wallAt, rows: [], roof: foot - 118 * size, door: { x: 48 * size, y: foot, size: size * 0.8 } } };
  }

  // Page 1: the building, from the street.
  function drawBuilding(brush, wide, tall) {
    still(brush, "building", wide, tall, pen => { const { box, at } = smallPlaces(wide, tall, 0.62, wide * 2, wide * 2); paintStreet(pen, { ...box, top: -20, tall: tall + 20 }, { ...at, foot: tall - 30, noPlant: true }); });
  }

  // Page 2: the wall, and on the other side of it her window.
  function drawTheWall(brush, wide, tall, t) {
    const middle = wide * 0.5;
    still(brush, "wall", wide, tall, pen => {
      const { box, at } = smallPlaces(wide, tall, 0.66, wide * 0.47, wide * 0.4);
      paintRoom(pen, box, { ...at, back: wide + 60, mirrorEnd: wide * 0.42 });
      paintHerWindow(pen, { x: wide * 0.8, y: at.foot - 66, wide: 58 }, 0.42);
      pen.beginPath();
      kit.polygon(pen, [wide * 0.72, at.foot + 8, wide * 0.86, at.foot + 8, wide * 0.96, tall - 10, wide * 0.76, tall - 10]);                // the sun is still on her spot
      pen.fillStyle = "rgba(255, 226, 140, 0.7)";
      pen.fill();
      const slab = [middle - 34, at.foot - 116, middle - 34, at.foot, middle + 6, tall + 6, middle + 6, -6];
      kit.toy(pen, () => kit.polygon(pen, slab), BOARD.face, 4, INK, () => {
        for (const part of [0.3, 0.64]) paintTape(pen, middle - 34 + 40 * part, -20, middle - 34 + 40 * part, tall + 20, 4);
        paintTape(pen, middle - 34, at.foot - 60, middle + 6, at.foot - 56, 4);
        kit.box(pen, middle - 34, -10, 12, tall + 20, "rgba(94, 66, 60, 0.2)");
      });
      kit.inked(pen, () => kit.polygon(pen, [middle + 6, -6, middle + 18, -6, middle + 18, tall + 6, middle + 6, tall + 6]), "#d9c49c", 4, INK);
    });
    const floor = tall - 14;
    [["meche", 0.36, "stand"], [People.make(5151, "yoga"), 0.2, "stand"], [People.make(5146, "yoga"), 0.07, "talk"]].forEach(([who, part, pose], i) => drawPerson(brush, who, pose, wide * part, floor - (i % 2) * 8, t + i, { size: 0.86 }));
  }

  // Page 3, and the picture on the string: a small room, and everybody comes in. [who, how far to the right, how far to the front, how big], and who sits in the front is the last one.
  const SITS = { flat: [[5147, 0.49, 0, 0.92], ["meche", 0.32, 1, 0.92], [5153, 0.13, 1, 0.92]], high: [[5147, 0.24, 0, 1], [5141, 0.55, 0, 1], [5153, 0.65, 0.88, 1.12], ["meche", 0.33, 1, 1.25]], card: [[5147, 0.55, 0, 0.92], ["meche", 0.37, 1, 0.92], [5153, 0.05, 1, 0.92]] };
  // card: the big picture of Quick play. Its left corner is for the name and the paper lamps, so the door is farther to the right. And there is a free place in the front row: that is where you stand.
  function drawSmallRoom(brush, wide, tall, t, card = false) {
    const high = tall > wide * 0.88, size = high ? Math.min(wide / 340, tall / 330) : tall / 245, wall = !WALL ? [2, 2] : high ? [0.65, 0.84] : [0.62, 0.7];      // high: the picture of an upright phone
    const { box, at } = smallPlaces(wide, tall, size, wide * wall[0], wide * wall[1], high ? 0.48 : 0.57), last = tall - (high ? 16 : 26) * size, first = high ? at.foot + 97 * size : tall - 46 * size;
    if (!WALL) at.rows = [{ y: high ? first : tall - 24 * size, unit: 92 * size, size, left: 0, long: wide * (high ? 0.7 : 0.58) / (92 * size) }];
    if (card) { at.door.x = wide * 0.43; Object.assign(at, { mirrorFrom: 12 * size, mirrorEnd: at.door.x - 58 * size }); }
    still(brush, card ? "card" : "small", wide, tall, pen => { paintRoom(pen, box, at); if (WALL) paintNewWall(pen, box, at); else paintMorePeople(pen, box, at); });
    drawPerson(brush, People.make(5149, "yoga"), "carryMat", at.door.x, at.foot + 5, t, { size: size * 0.8 });
    SITS[card ? "card" : high ? "high" : "flat"].forEach(([who, part, near, big], i) => {
      const x = wide * part, y = between(first, last, near), s = size * big;
      drawMat(brush, x, y, s, who === "meche" ? matColor("meche") : MAT_COLORS[(i + 1) % 3], false, 1);
      drawPerson(brush, who === "meche" ? who : People.make(who, "yoga"), "sit", x, y, t + i, { size: s });
    });
  }
  const smallPicture = (brush, wide, tall) => drawSmallRoom(brush, wide, tall, 0);
  const quickPicture = (brush, wide, tall, { withYou = true } = {}) => drawSmallRoom(brush, wide, tall, 0, WALL && !withYou && typeof Mats !== "undefined");      // only a round has paper lamps

  // Page 3 with Xochi. Her usual place is up on the left, and in a wide picture there is the door with somebody in it. So she flies in front of the white wall, where nobody is.
  const IN_THE_FREE = { light: 0.6, fly: [40, 74], flyLow: [20, 52] };
  function drawSmallRoomPage(brush, wide, tall, t, age) {
    drawSmallRoom(brush, wide, tall, t);
    const spot = xochiSpot(IN_THE_FREE, wide / 2, wide * 0.49, tall - 24, t);
    drawPageLight(brush, IN_THE_FREE, spot, age);
    drawPageXochi(brush, IN_THE_FREE, spot, t);
  }

  // The true card: the whole room from above with 75 mats, and the same room with the wall, with 20.
  // Every mat counts, so Xochi and her light cover none of them. She flies over the two rooms, and in a high picture between them.
  function drawManyThenFew(brush, wide, tall, t, age) {
    const high = tall > wide * 0.88, page = { light: 0.6, flyLow: [-wide * 0.36, high ? tall / 2 + 16.5 : 46] }, spot = xochiSpot(page, wide / 2, 0, 0, t);      // the floor is 0 here, so flyLow is her place in every picture
    kit.box(brush, 0, 0, wide, tall, "#f3dfc0");
    drawPageLight(brush, page, spot, age);
    still(brush, "many", wide, tall, pen => {
      const across = high ? wide - 28 : (wide - 44) / 2, deep = high ? (tall - 80) / 2 : tall - 58 - 16;        // over the flat one Xochi needs a bit of air
      paintFromAbove(pen, 14, high ? 14 : 58, across, deep, 15, false);
      paintFromAbove(pen, high ? 14 : wide - 14 - across, high ? tall - 14 - deep : 58, across, deep, 4, true);
    });
    drawPageXochi(brush, page, spot, t);
  }

  // Five rows of mats, seen from above, with somebody on each. The wall stands right through the middle, and behind it there is only the sun from her window.
  function paintFromAbove(pen, x, y, wide, tall, columns, wall) {
    const middle = x + wide / 2, room = wall ? wide / 2 - 6 : wide, cell = (room - 10) / columns, row = (tall - 10) / 5, thin = Math.min(wide / 15 * 0.7, row * 0.6), long = Math.min(row * 0.82, thin * 1.9);
    kit.inked(pen, () => kit.roundBox(pen, x, y, wide, tall, 5), "#ffffff", 5, INK);
    kit.box(pen, x + 5, y + 5, wide - 10, tall - 10, ROOM.floor);
    if (wall) {
      kit.box(pen, middle, y + 5, wide / 2 - 5, tall - 10, ROOM.floorDark);
      pen.fillStyle = "rgba(255, 226, 140, 0.6)";
      pen.beginPath();
      kit.polygon(pen, [middle + wide * 0.2, y + 5, middle + wide * 0.34, y + 5, middle + wide * 0.27, y + tall * 0.72, middle + wide * 0.1, y + tall * 0.72]);
      pen.fill();
      kit.inked(pen, () => kit.roundBox(pen, middle - 6, y - 4, 12, tall + 8, 2), BOARD.face, 4, INK);
    }
    for (let i = 0; i < columns * 5; i++) {
      const across = x + 5 + cell * (i % columns + 0.5), down = y + 5 + row * (Math.floor(i / columns) + 0.5), [w, h] = wall ? [long, thin] : [thin, long];
      kit.inked(pen, () => kit.roundBox(pen, across - w / 2, down - h / 2, w, h, 2), kit.pick(MAT_COLORS, i, columns), 1.8, INK);
      kit.inked(pen, () => kit.circle(pen, across, down, thin * 0.36), People.make(5160 + i, "yoga").hair, 1.8, INK);
    }
  }

  const PAGES = WALL ? [
    { words: "Earlier that year, the building was sold.", light: 0.5, crowd: 4, poses: ["stand", "talk"], shoes: true, draw: drawBuilding, close: 262, fly: [-86, 46] },
    { words: "One day there was a wall, right through the middle of our room.", light: 0.3, crowd: 0, draw: drawTheWall, fly: [-134, 66], flyLow: [-65, 47] },      // in a wide picture she flies in front of the mirror, where no head is
    { words: "A much smaller room. And everybody still wanted to come.", light: 0.6, crowd: 0, xochi: false, draw: drawSmallRoomPage }
  ] : [
    { words: "So many people wanted to come. The room was full, from wall to wall.", light: 0.8, crowd: 7, poses: ["sit", "breathe", "sway"], mats: true },
    { words: "So what do you do? You make a little space.", light: 0.8, crowd: 0, xochi: false, draw: drawSmallRoomPage }
  ];


  // ==========================================================
  //  9. THE ROOMS AND THE CHAPTER
  // ==========================================================

  // One more friend at the door: scoot the mats, then tap the little space.
  const makeSpace = (who, words, more = {}) => [
    { hand: "wallScoot", spots: scootSpots, say: words, start: room => openGap(room, who), help: room => { const [one] = sidesLeft(room); if (one) scoot(room, one.side); },
      done: room => { room.my.push = { left: 1, right: 1 }; } },
    { hand: "tap", spots: gapSpots, say: "Tap the little space.", done: room => comeIn(room, who), ...more }
  ];

  // A line that answers your tap. First no fast thumb can take it away. Then it stays for so many seconds more, and a tap goes on.
  const answer = (say, more, start) => [{ slow: true, seconds: STAYS, say, start }, { seconds: more, say }];

  const boxSpots = room => { const at = placesOf(room.box), seat = seatOf(room, "thing"); return [{ id: "from", x: seat.x, y: seat.y - 40 * seat.size, size: 46 * seat.size }, { id: "to", x: at.box.x, y: at.box.y - 34 * at.size, size: 44 * at.size }]; };

  const greenMat = [
    { slow: true, seconds: SEES_YOU + 1.4, start: room => Object.assign(room.my, { door: ["meche"], lookSince: room.time }) },      // she looks at the wall. She looks at you
    ...makeSpace(["meche"], "Slide your mat over."),
    ...answer("Her window is behind the wall now. She picked the spot next to you.", 6, room => { room.my.sunny = true; })
  ];
  const bigBox = [
    { hand: "drag", spots: boxSpots, say: room => [room.my.thing.words, "Slide it in the box."],
      done: room => { room.my.boxed = true; room.my.here = room.my.here.filter(who => who !== "thing"); Sound.play("crate"); } }
  ];
  const twoAtOnce = [
    { hand: "tap", times: 2, spots: gapSpots, say: "Tap both little spaces.", start: room => openGap(room, ["friend1", "friend2"], { wide: 2, apart: true, open: true }),
      each: (room, who) => { if (who !== "anywhere") comeIn(room, [who]); }, done: room => comeIn(room, ["friend1", "friend2"]) }
  ];

  const spaceBeats = [
    ...makeSpace(["friend0"], ["Roll your mat a little closer. Make space!", "Slide a mat over."], { say: "Un huequito. A little space." }),
    ...(WALL ? greenMat : makeSpace(["meche"], "Slide your mat over.")),
    ...(WALL ? [...bigBox, ...twoAtOnce] : [...makeSpace(["friend1"], "Slide a mat over."), ...makeSpace(["friend2"], "Slide a mat over.")]),
    { hand: "tap", times: 2, say: "Tap a mat. It turns.", start: room => openGap(room, ["friend3", "friend4"], { wide: 1.4 }), spots: turnSpots,
      each: (room, who) => turn(room, [who]), done: room => { turn(room, ["friend5", "friend7"]); room.my.push = { left: 1, right: 1 }; } },
    { hand: "tap", spots: gapSpots, say: "Tap the little space.", done: room => { turn(room, ["friend3", "friend4"]); comeIn(room, ["friend3", "friend4"]); } },
    ...makeSpace(["beto", "xavier"], "Slide a mat over."),
    ...answer("Everybody here today has a spot. Elbows and all!", 3, room => { room.my.zip = room.time + WALK_IN; })      // arms go up like a zipper, and nobody misses it
  ];

  function turn(room, who) {
    const { my } = room;
    my.turned = [...new Set([...my.turned, ...who.filter(one => one !== "anywhere")])];
    Sound.play("mat");
  }

  function turnSpots(room) {
    const row = rowOf(placesOf(room.box), "friend5");
    return ["friend5", "friend7"].filter(who => !room.my.turned.includes(who)).map(who => ({ id: who, x: row.left + (room.my.at[who] ?? 1) * row.unit, y: row.y - 20 * row.size, size: 44 * row.size }));
  }

  // Everybody is in? Then arms go up like a zipper, from one side to the other.
  function armsUp(room, x, later = 0) {
    const since = (room.time - room.my.zip) * (room.my.round ? ROUND.fast : 1) - (x - room.box.left) / 260 - later;
    return room.my.zip > 0 && since > 0 && since < 2.6;
  }

  function spacePose(room, who, seat) {
    if (room.my.round) return roundPose(room, who, seat);
    if (seat.walked < 1) return { name: who === "xavier" ? "walk" : "carryMat", noMat: true };
    const up = armsUp(room, seat.x, (seat.row.ids.indexOf(who) % 2) * 0.25);
    return { name: up ? who === "xavier" ? "cheer" : "reachUp" : who === "friend6" || who === "friend7" ? "breathe" : "sit", more: { flip: who !== "you" && seat.x > room.box.left + 170 } };
  }

  addRoom("wallSpace", {
    chapter: "wall", name: "Make Space", music: "studio", place: "studio", start: () => start(false), beats: spaceBeats, step: glide,
    round: typeof Mats !== "undefined" && spaceRound,
    draw(brush, room, t) {
      const { round } = room.my;
      drawRoom(brush, room, t);
      if (round) drawOnTheFloor(brush, room, t); else drawGap(brush, room, t);
      drawEverybody(brush, room, t, (who, seat) => spacePose(room, who, seat), waitingPeople(brush, room, t));
      if (round) drawGiggles(brush, room);
    }
  });

  // Each breath beat counts from where the last one stopped.
  const newBreath = more => room => Object.assign(room.my, { breaths: room.my.breaths || 0, breathsBefore: room.my.breaths || 0, next: 0, nextLine: 0, light: 0, told: false, full: false, down: undefined }, more);

  if (WALL) addRoom("wallNoise", {
    chapter: "wall", name: "Bang! Bang! Bang!", music: null, place: null, start: () => start(true), step: noiseStep,
    beats: [
      { hand: "wallHold", teach: true, say: "Hold to breathe in.", start: newBreath() },
      { hand: "wallHold", seconds: NAME_IT, say: "That is building noise. Hammers and drills.", start: newBreath() },      // you hear what it is before it comes
      { hand: "wallHold", bangs: true, most: 90, start: newBreath() },
      { loud: true, slow: true, seconds: TOO_LOUD, say: "It got too loud for class.", start: room => { room.my.loudNext = 0; } },
      { seconds: PACK + WALK_OUT + 1.4, slow: true, say: "You kept us breathing. Come on, let's finish outside.", start: room => { room.my.leaving = true; }, done: room => { Object.assign(room.my, { leaving: true, pack: 1, out: 1, air: 0 }); Sound.music("studio"); } },
      { hand: "wallHold", teach: true, say: "Hold to breathe in.", start: newBreath() },
      { slow: true, after: true, seconds: 6.5, say: "There. One good breath, all together.", start: room => { Sound.play("chime"); } }
    ],
    draw(brush, room, t) {
      if (room.my.leaving) drawWalkOut(brush, room, t);
      else {
        drawRoom(brush, room, t);
        drawBangs(brush, room);
        drawLight(brush, room);
        drawEverybody(brush, room, t, (who, seat) => noisePose(room, who, seat));
      }
      drawBreathThumb(brush, room);
    }
  });

  addChapter({
    id: "wall", name: WALL ? "A Wall in the Room" : "Full House", year: WALL ? "Earlier that year" : "", theme: "studio", style: "yoga", seed: 5140, you: true, picture: smallPicture,
    steps: [
      ["pages", PAGES],
      ["room", "wallSpace"],
      ...(WALL ? [["room", "wallNoise"]] : []),
      ["card", WALL ? { big: "75, then 20", after: "Before the wall, the room held up to 75 people. After it, at most 20.", xochi: false, draw: drawManyThenFew } : { big: "25 to 240", after: "classes a month." }]
    ],
    quick: [{ room: "wallSpace", name: "Make Space", picture: quickPicture }]
  });


  // ==========================================================
  //  10. THE ROUND: GUESTS AT THE DOOR
  //  In Quick play one guest after the other comes to the door.
  //  In one row there is almost enough room: tap the mat on the
  //  left of the little gap, and the mat on the right. Everything
  //  the round knows is in room.my.round. In the Story there is no
  //  such thing, and the room is as it always was.
  // ==========================================================

  function spaceRound() {
    return Mats.round({
      hand: "wallRound", say: wordsOfRound,
      worth: COMES.map(() => 2),
      start: roundStart,
      over: room => { room.my.round.over = room.time; },
      you: room => seatOf(room, "you")
    });
  }

  // The words before the first touch. On the smallest phone held sideways the long ones need two lines.
  function wordsOfRound({ box }) {
    return !box.upright && box.wide * view.scale < 640 ? "Scoot a mat to each side." : "Make space! Scoot a mat to each side.";
  }

  // Eight people sit here already, each on a mat that is turned, so there is room for more. Only your own mat lies flat.
  function roundStart() {
    const my = start(false, true), newFace = number => People.make(7400 + number, "yoga", "shoes"), you = heroNow().id;
    const round = { count: -1, at: 0, pause: 0, wrong: 0, lost: 0, patient: 0, deaf: 0, giggles: {}, laughed: -9, goes: {}, glad: {}, glow: "you", still: false, again: false, broke: false, over: 0 };
    Object.assign(my, { here: [...HOSTS], turned: [...HOSTS, ...GUESTS].filter(who => who !== "you"), boxed: true, round });
    if (!isHere(you)) my.spare = { who: you, look: newFace(1) };                                             // she is the player? Then somebody else has her place
    round.classes = [0, 1, 2].map(group => my.friends.map((look, i) => group && i < 5 ? newFace(10 * group + i) : look));      // new guests for each class. The three friends who stay are always the same
    round.order = [0, 1, 2].flatMap(group => shuffled(GUESTS, group ? "" : GUESTS[0]));                      // the first guest is Don Beto: he sits in the front row, where a finger has room
    return my;
  }

  // The list in a new order. first: who comes first in any case.
  function shuffled(list, first) {
    const rest = [...list], all = [];
    while (rest.length) all.push(rest.splice(first && !all.length ? rest.indexOf(first) : Math.floor(Math.random() * rest.length), 1)[0]);
    return all;
  }

  addHand("wallRound", {
    start(room) { nextGuest(room); },
    down(room, beat, x, y) { const one = Mats.nearest(Mats.waits(room) ? firstMats(room) : matsNow(room), x, y); touchMat(room, one && one.id); },
    key(room, beat, name) {
      const { round } = room.my, all = matsNow(room), at = Math.max(0, all.findIndex(({ id }) => id === round.glow)), way = { left: -1, right: 1 }[name] || 0;
      round.glow = all[(at + way + all.length) % all.length].id;
      touchMat(room, name === "jump" ? round.glow : null);
    },
    step: stepRound,
    standStill,
    hint: drawRoundHint,
    // For the test tools: walk to a mat beside the gap, and tap it.
    play(room) {
      const { round } = room.my, all = matsNow(room), sides = sidesLeft(room).map(({ who }) => who), at = all.findIndex(({ id }) => sides.includes(id));
      if (round.still) return [["tap", room.box.right - 60, room.box.bottom - 90]];
      if (round.pause || round.at < ROUND.see && !Mats.waits(room) || at < 0) return [["wait", 0.1]];
      const now = Math.max(0, all.findIndex(({ id }) => id === round.glow));
      const walk = room.byKeys ? Array.from({ length: (at - now + all.length) % all.length }, () => ["slide", 0, 0, 90, 0, 0.06]) : [];
      return [["wait", 0.15], ...walk, ["tap", all[at].x, all[at].y]];
    }
  });

  // ---------- one guest after the other ----------

  function nextGuest(room) {
    const { my } = room, { round } = my;
    if (!round.again && ++round.count % GUESTS.length === 0) newClass(room);
    Object.assign(round, { at: 0, pause: 0, wrong: 0, still: false, again: false, broke: false, seen: false, popped: room.time });
    openGap(room, [round.order[round.count]], { wide: 0.66 });
    my.push = { left: ROUND.open, right: ROUND.open };
    Sound.play("pop");
  }

  // The six went home. Six new people will come, with new mats.
  function newClass(room) {
    const { my } = room, { round } = my;
    my.here = my.here.filter(who => !GUESTS.includes(who));
    my.friends = round.classes[round.count / GUESTS.length];
    my.mats = pickMats(my.friends);
    for (const who of GUESTS) { delete my.since[who]; delete my.at[who]; delete round.goes[who]; }
  }

  // There was a break. The guest takes a step back out of the door, so nobody can look for the gap while the clock stands still.
  // With your next touch the class goes on, and the guest wants to sit somewhere else.
  function standStill(room) {
    const { my } = room, { round } = my;
    round.broke = true;
    if (round.still || round.pause) return;                // between two guests? Then first everybody sits down
    const last = (Math.floor(round.count / GUESTS.length) + 1) * GUESTS.length - 1, other = round.count + Math.ceil(Math.random() * (last - round.count));
    [round.order[round.count], round.order[other]] = [round.order[other], round.order[round.count]];
    Object.assign(my, { gap: null, door: [] });
    Object.assign(round, { still: true, again: true });
  }

  function stepRound(room, beat, dt) {
    const { round } = room.my;
    if (round.still) return;                               // after a break the class waits for your touch
    if (round.pause) {
      round.pause = Math.max(0, round.pause - dt);
      if (!round.pause) { if (round.broke) round.still = true; else nextGuest(room); }
    } else if (!Mats.waits(room)) {                        // the clock begins with your first touch
      round.at += room.byKeys ? dt / ROUND.keys : dt;
      if (round.at > timeFor(room)[1]) tooLate(room);
    }
  }

  // Was there no light for too long? In the second and third class everything is quick, so there one guest is enough.
  const lostAfter = room => ROUND.lost[Math.floor(room.my.round.count / GUESTS.length)];
  const isLost = room => room.my.round.patient > 0;

  // [seconds for two lights, seconds for one]
  function timeFor(room) {
    const { count, patient } = room.my.round, [two, one] = COMES[count];
    return [two, Math.max(one, patient)].map(seconds => seconds * Mats.easier(room) + (room.byKeys ? 0 : ROUND.glass));
  }

  // Were you in time for this guest? It gets quicker and quicker, and nobody should play for long without a light.
  // So we count the guests you were too late for, and the next one waits longer than this one did.
  // In time, but only because this guest was so patient? Then the next one is just as patient.
  function countLost(room, inTime) {
    const { round } = room.my, normal = COMES[round.count][1], waited = Math.max(normal, round.patient);
    if (inTime) {
      if (round.at > normal && round.patient >= ROUND.slow) return;
      Object.assign(round, { lost: 0, patient: 0 });
      room.beat.showAfter = Infinity;
    } else if (round.wrong < ROUND.wild && ++round.lost >= lostAfter(room)) {
      round.patient = ROUND.patient.find(seconds => seconds > waited + ROUND.clearly) || Math.max(waited, ROUND.patient[ROUND.patient.length - 1]);
      room.beat.showAfter = ROUND.thumb;
    }
  }

  // On a phone held sideways the friend walks on her wire right in front of the door. Then the guest comes a few steps closer, so she never stands on their head.
  const guestStep = ({ safe, upright }, floor, size) => upright ? 2 : Math.max(2, safe + 94 / view.scale + 104 * size - floor);

  // ---------- your finger ----------

  function touchMat(room, who) {
    const { my } = room, { round } = my;
    if (Mats.touched(room)) Object.assign(round, { broke: false, seen: true });      // the clock waited for you, so you know this gap already
    if (round.still) return nextGuest(room);               // the class waited for you, and now it goes on
    if (!who || round.pause || room.time < round.deaf || round.at < ROUND.see && !round.seen) return;
    const one = sidesLeft(room).find(side => side.who === who), { left, right } = seatsOf(my, rowOf(placesOf(room.box), my.gap.who[0]));
    if (one) {
      scoot(room, one.side);
      if (!sidesLeft(room).length) enoughRoom(room, [left, right].filter(one => one !== who && one !== "you")[0] || who);
    } else if (who !== left && who !== right) giggles(room, who);      // this mat scooted a moment ago? Then a second tap is no mistake
  }

  // Both mats are out of the way. In time? Then the guest lights up, and so does the neighbor who has somebody beside them now.
  function enoughRoom(room, neighbor) {
    const { my } = room, [guest] = my.gap.who, [two, one] = timeFor(room), { at } = my.round;
    for (const who of [guest, neighbor].slice(0, at <= two ? 2 : at <= one ? 1 : 0)) {
      room.goodAt = headOf(room, who);
      room.good(1);
      my.round.glad[who] = room.time + (who === guest ? WALK_IN : 0);
    }
    sitsDown(room, at <= one);
  }

  // Too slow? Then the mats scoot by themselves, and the guest comes in, too. Only no light flies up.
  // (With bulbs of the string Lead from My room, some of them send one after all: Mats.caught.)
  function tooLate(room) {
    for (const { side } of sidesLeft(room)) scoot(room, side);
    Mats.caught(room, headOf(room, room.my.gap.who[0]));
    sitsDown(room, false);
  }

  // The guest walks to the free place. Was it number six? Then the class is full: arms go up, and the six go home.
  function sitsDown(room, inTime) {
    const { my } = room, { round } = my, full = round.count % GUESTS.length === GUESTS.length - 1 && round.count < COMES.length - 1;
    comeIn(room, [...my.gap.who]);
    countLost(room, inTime);
    round.pause = full ? ROUND.full : ROUND.next;
    if (full) {
      room.later(ROUND.zip, () => { my.zip = room.time; });
      room.later(ROUND.bye, () => { for (const who of GUESTS) round.goes[who] = room.time + 0.05 * GUESTS.indexOf(who); });
    }
    Mats.tried(room);
    if (Mats.over(room)) room.done();
  }

  // Not this mat! They giggle (or their mat wobbles, boing, see REAL), and the guest has to wait a bit longer. Whoever taps as fast as they can hears a lot of giggling,
  // and whoever looks first gets the bulbs.
  function giggles(room, who) {
    const { round } = room.my;
    if (room.time - (round.giggles[who] ?? -9) < ROUND.giggle) return;      // two quick taps on the same person are one mistake
    if (room.time - round.laughed > ROUND.giggle) { round.laughed = room.time; Sound.play(canLaugh(room.my, who) ? "giggle" : "boing"); }
    round.giggles[who] = room.time;
    round.deaf = room.time + ROUND.deaf;
    round.at += (room.byKeys ? ROUND.waitKeys : ROUND.wait) * (ROUND.again * round.wrong++ + 1);
  }

  // ---------- the end: one last time, make space! ----------

  // You and your friend stand in front now, as big as mats.js paints you (endPlaces). So the front row scoots out from behind you two:
  // as many as fit stand on the left of your mat (spots), and whoever is left takes a step back into the row behind (back).
  // Between you and your friend nobody stands: there is the soft light of the end, and it would shine right through them.
  function photoFront({ my, box }) {
    const row = placesOf(box).rows.at(-1), inMats = x => (x - row.left) / row.unit, here = row.ids.filter(who => who !== "you" && my.here.includes(who));
    const from = inMats(box.left + PHOTO.edge), to = inMats(box.middle - PHOTO.yours * (box.upright ? 1.7 : 1.45)), each = widthOf(my, here[0]);
    const fit = Math.min(here.length, Math.floor((to - from) / each + PHOTO.closer)), space = Math.min(PHOTO.apart, (to - from) / fit - each);
    return { spots: lineUp(my, here.slice(0, fit), to - fit * (each + space), space), back: here.slice(fit) };
  }

  function photoSpots(room, row) {
    const { my, box } = room, { rows } = placesOf(box), { spots, back } = photoFront(room);
    if (row === rows.at(-1)) return spots;
    const all = seatsOf(my, row === rows.at(-2) ? { ...row, ids: [...row.ids, ...back] } : row).spots;
    if (!box.upright && row === rows[0]) for (const who in all) all[who] -= PHOTO.back;
    return all;
  }


  // At the end a dark shade comes over the lower part of the room, so you see the two of you well. Who stands down there on your left
  // is painted once more, over the shade: then everybody is as bright as you are. (mats.js is loaded earlier, so its picture is there already.)
  plugIn("overRoom", (brush, room) => {
    const { my, box, beatTime, time } = room, big = box.upright ? 1.7 : 1.45;
    if (room.id !== "wallSpace" || !my.round || !my.round.over || beatTime < (calmMotion ? 0 : PHOTO.after)) return;
    const dark = box.bottom - PHOTO.dark * big, yourMat = box.middle - PHOTO.yours * big + PHOTO.edge;
    const isDown = who => { const { x, y, row } = seatOf(room, who); return y > dark && x + widthOf(my, who) * row.unit / 2 < yourMat; };
    drawEverybody(brush, room, time, (who, seat) => spacePose(room, who, seat), [], isDown);
  });


  // ---------- who does what in a round ----------

  function roundPose(room, who, seat) {
    const { my, time } = room, { round } = my, flip = who !== "you" && seat.x > room.box.left + 170;
    if (seat.walked < 1) return { name: "carryMat", noMat: true, more: { flip: Boolean(round.goes[who]) } };
    if (round.over) return { name: Math.floor(time - round.over) % 3 === 2 ? "clap" : "cheer", more: { flip } };
    if (armsUp(room, seat.x, (seat.row.ids.indexOf(who) % 2) * 0.25)) return { name: "reachUp", more: { flip } };
    const laugh = time - (round.giggles[who] ?? -9), glad = time - (round.glad[who] ?? 99), laughs = canLaugh(my, who);
    const shake = laugh < ROUND.giggle && !calmMotion ? Math.sin(laugh * 34) * 3 * (1 - laugh / ROUND.giggle) : 0;
    return { name: who === "friend6" || who === "friend7" ? "breathe" : "sit", more: { flip }, hop: glad > 0 && glad < 0.7 && !calmMotion ? Math.abs(Math.sin(glad / 0.35 * Math.PI)) * 12 * seat.size : 0,
             lean: laughs ? shake : 0, wobble: laughs ? 0 : shake };
  }

  // Are you one of the three yourself today? Then "you" does not laugh either. But somebody else who has her place may.
  const canLaugh = (my, who) => !REAL.includes(who === "you" ? heroNow().id : who) || Boolean(my.spare && my.spare.who === who);

  // Everybody who sits on a mat, front row first. That is also the way the ring of the keys walks. floor: where the mat lies. big: how big they are.
  function matsNow(room) {
    const { my } = room;
    return [...placesOf(room.box).rows].reverse().flatMap(row => row.ids.filter(who => my.here.includes(who) && ageOf(room, who) >= WALK_IN)
      .map(who => ({ id: who, x: row.left + my.at[who] * row.unit, y: row.y - 30 * row.size, floor: row.y, big: row.size, size: Math.max(44 * row.size, 22 / view.scale) })));
  }

  // The same mats before your first touch. A finger that does what the see-through thumb does lands a bit beside it, so the two circles are bigger now.
  function firstMats(room) {
    const sides = sidesLeft(room).map(({ who }) => who);
    return matsNow(room).map(one => sides.includes(one.id) ? { ...one, size: one.size + ROUND.kind / view.scale } : one);
  }

  // The top of somebody's head. That is where the spark begins.
  function headOf(room, who) {
    if (!room.my.here.includes(who)) { const { x, y, size } = waitPlace(room, who); return { x, y: y - 104 * size }; }
    const { x, y, size } = seatOf(room, who);
    return { x, y: y - 82 * size };
  }

  // ---------- on the floor: the free place, and a light ----------

  function drawOnTheFloor(brush, room, t) {
    const { my } = room, { round } = my;
    if (Mats.isEnd(room)) return;
    if (Mats.helps(room, ROUND.helps) || isLost(room)) for (const { who, row } of sidesLeft(room)) drawMatLight(brush, row.left + my.at[who] * row.unit, row, who);
    if (my.gap) drawFreePlace(brush, room, t);
    const one = room.byKeys && matsNow(room).find(({ id }) => id === round.glow);
    if (one) for (const [color, thick] of [[INK, 13], ["#ffd23f", 8]]) {
      brush.beginPath();
      kit.oval(brush, one.x, one.floor, (one.id === "you" ? 58 : 45) * one.big, 25 * one.big);
      brush.lineWidth = thick * one.big;
      brush.strokeStyle = color;
      brush.stroke();
    }
  }

  function drawMatLight(brush, x, row, who) {
    brush.save();
    brush.translate(x, row.y);
    brush.scale(1, 0.5);
    kit.glow(brush, 0, 0, (who === "you" ? 88 : 72) * row.size, "255, 214, 80", 1);
    brush.restore();
  }

  // The place for the guest, in the color of the mat they carry. The two mats beside it still lie on its edges.
  function drawFreePlace(brush, room, t) {
    const { my } = room, [who] = my.gap.who, row = rowOf(placesOf(room.box), who), { left, right } = seatsOf(my, row);
    const edge = (one, side) => my.at[one] + side * widthOf(my, one) / 2, x = row.left + (edge(left, 1) + edge(right, -1)) / 2 * row.unit, s = row.size, half = 30 * s, deep = 19 * s, lean = 6 * s;
    kit.glow(brush, x, row.y, 62 * s, "255, 240, 190", calmMotion ? 0.8 : 0.7 + Math.sin(t * 6) * 0.2);
    const trace = () => kit.polygon(brush, [x - half + lean, row.y - deep, x + half - lean, row.y - deep, x + half, row.y + deep, x - half, row.y + deep]);
    brush.save();
    brush.beginPath();
    trace();
    brush.fillStyle = kit.lighter(colorOf(my, who), 0.45);
    brush.fill();
    brush.setLineDash([9 * s, 7 * s]);
    brush.lineWidth = 4;
    brush.strokeStyle = "#ffffff";
    brush.stroke();
    brush.restore();
  }

  // Ha ha! Three little lines over a giggling head.
  function drawGiggles(brush, room) {
    const { giggles } = room.my.round;
    for (const who in giggles) {
      const age = room.time - giggles[who];
      if (age > ROUND.giggle || !room.my.here.includes(who) || !canLaugh(room.my, who)) continue;
      const { x, y } = headOf(room, who), up = calmMotion ? 3 : Math.abs(Math.sin(age * 9)) * 6;
      for (const side of [-1, 0, 1]) kit.line(brush, x + side * 12, y - 14 - up, x + side * 20, y - 29 - up, 4.4, INK);
    }
  }

  // ---------- the see-through thumb ----------

  const HINT = {
    most: 1.2, least: 0.68, phone: 400,                    // how big it is on the glass. A phone is 400 pixels wide, and there it is 1. In a low window everybody is small, and so is the thumb
    long: 53, half: 14, ring: 23,                          // from its tip to its end, from its middle to its side, and the ring around its tip, when it is 1 big
    taps: [0, 0.4, -0.4, 0.8, -0.8],                       // where it taps: in the middle of the mat (0), or more to the right or to the left (minus)
    ways: [0.3, -0.3, 0, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.5, -1.5],      // it comes from below (0), from the right, or from the left (minus)
    leans: 0.28,                                           // drawThumb in moves.js paints it a bit tilted already
    room: 6                                                // so many pixels between the thumb and the next face are enough
  };

  // One tap on the left mat, one tap on the right mat, and for a moment it is gone. With keys: walk there, then press.
  // Does the class wait for you after a break? Then it only taps on the wall: go on!
  function drawRoundHint(brush, room) {
    const { still } = room.my.round, now = (room.time - room.my.round.popped) % 2.8, two = sidesLeft(room), turn = now % 1.1;
    brush.globalAlpha = 0.85;
    if (room.byKeys) return drawHintKeys(brush, room, still, now);
    const at = still ? onTheWall(room) : now < 2.2 && two.length ? besideMat(room, two[Math.floor(now / 1.1) % two.length].who) : null;
    if (!at) return;
    brush.globalAlpha *= soft(turn * 5) * soft((1.1 - turn) * 5);
    brush.translate(at.x, at.y);
    brush.rotate(HINT.leans - at.way);
    drawThumb(brush, t => ({ x: 0, y: 0, down: t > 0.3 && t < 0.75 }), turn, 0, 0, thumbSize(room.box));
  }
  const thumbSize = ({ wide, tall }) => Math.max(HINT.least, Math.min(HINT.most, Math.min(wide, tall) * view.scale / HINT.phone)) / view.scale;

  function drawHintKeys(brush, { box }, still, now) {
    const press = now > 1.7 && now < 2.1 ? ["jump"] : !still && now < 1.6 && now % 0.8 < 0.35 ? ["right"] : [], at = onTheWall({ box });
    drawKeys(brush, still ? ["jump"] : ["left", "right", "jump"], press, at.x, box.bottom - 80);
  }

  // The middle of the wall, down in front. Nobody is there.
  function onTheWall({ box }) {
    const y = box.bottom - (box.upright ? 150 : 110) / view.scale * 0.8;
    return { x: (placesOf(box).wallAt(y) + box.right) / 2, y, way: 0.3 };
  }

  // It can tap at many spots of the mat, and come from many sides. It takes the way where it hides no face, and all of it is in the picture.
  function besideMat(room, who) {
    const { my } = room, one = matsNow(room).find(({ id }) => id === who), row = rowOf(placesOf(room.box), who);
    const heads = matsNow(room).map(({ x, floor, big }) => ({ x, y: floor - 58 * big, size: 26 * big })), wide = widthOf(my, who) * row.unit / 2;
    const all = HINT.taps.flatMap(tap => HINT.ways.map(way => ({ tap, way, x: one.x + tap * wide, y: one.floor + 3 * one.big })));
    return all.map(at => ({ ...at, free: freeAround(room.box, heads, at) })).sort((a, b) => b.free - a.free)[0];
  }

  // How much room a thumb has there: up to the next face, and up to the edge of the picture. A bit of room is enough. Then it stands almost upright.
  function freeAround(box, heads, { x, y, tap, way }) {
    const size = thumbSize(box), long = HINT.long * size, half = HINT.half * size, ring = HINT.ring * size, endX = x + Math.sin(way) * long, endY = y + Math.cos(way) * long;
    const toHead = head => Math.min(...[0, 0.33, 0.67, 1].map(part => Math.hypot(between(x, endX, part) - head.x, between(y, endY, part) - head.y))) - head.size - half;
    const toEdge = Math.min(x - ring - box.left, box.right - x - ring, endX - half - box.left, box.right - endX - half, box.bottom - y - ring, box.bottom - endY - half);
    return Math.min(HINT.room / view.scale, toEdge, ...heads.map(toHead)) - Math.abs(way) * 3 - Math.abs(tap) * 3;
  }
})();
