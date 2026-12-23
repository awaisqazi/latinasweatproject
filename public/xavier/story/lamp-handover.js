// ============================================================
//  THE EMPTY MAT. The middle of the whole story.
//
//  Until here you were Margarita. She rolls out a mat for every
//  new teacher, one after the other. The last mat stays empty.
//  Then she looks at you.
//
//  Two rooms, and the mirror between them:
//    handoverMat   the mats, the eight seconds, a person made of chalk
//    handoverYou   the chalk is gone, you sit down, you breathe
//
//  Try this: change the colors in OTHER_MATS, or move a seat.
//  Please leave the eight seconds long. They are the best part.
// ============================================================

(function () {
  const kit = Art.kit;

  // ---------- numbers and lists to play with ----------

  const MATS = 6;                         // taps. Five mats for the class, and the last one
  const EIGHT = [3.8, 2, 2.2];            // the eight seconds: a mat is empty, she looks, nothing moves
  const SHE_GOES = 1.9;                   // when she walks to the front, all by herself
  const TURNS = 0.26;                     // then she turns around to you, and it takes this long
  const ASKS = 30;                        // "Is this you?" waits so many quiet seconds for an answer
  const FLY = 0.24, UNROLL = 0.42, WALK_IN = 1.25;       // a mat flies, it rolls open, somebody comes in
  const BREATH_IN = 2.4, BREATH_OUT = 2.6, HOLD_LONG = 4;

  const PLUM = "#2b1b33", CREAM = "#fff4e1", CHALK = "#fbfdff", SUN = "255, 226, 150";
  const OTHER_MATS = ["#5fb0a6", "#4c86c6", "#f08a3c", "#b8a0dc", "#d9567a", "#f2b134"];       // no bright green, please. That one is Doña Meche's

  // Who sits where. up: a phone that stands. The first number counts steps to the left or right of the middle.
  // The second one is how far away: 0 is right in front of you, 1 is at the wall.
  // A third number means: on a narrow phone this mat may come closer to the middle, but not closer than this.
  // side: a wide picture. Which row, and which place in it, counted from the middle: -1 is the first one on the left, 2 the second one on the right.
  // tap: the mat that comes with this tap. A seat without a name comes along by itself, a moment later.
  // turned: is looking the other way until you are here.   byDoor: is not there when your old heroes stand at the door.
  const SEATS = [
    { who: "mate5", tap: 0, up: [-130, 0.8], side: ["back", -1], turned: true },
    { who: "mate1", tap: 1, up: [130, 0.8], side: ["back", 1], byDoor: true, yawns: true },
    { who: "mate2", tap: 2, up: [-172, 0.42], side: ["center", -1], waves: true },
    { who: "mate4", tap: 3, up: [172, 0.42], side: ["center", 1], turned: true },
    { who: "mate3", tap: 4, up: [-226, 0.06, 170], side: ["front", -1], turned: true, dog: true },
    { look: 3406, tap: 0, up: [-274, 0.8, 236], side: ["back", -2] },
    { look: 3411, tap: 1, up: [274, 0.8, 236], side: ["back", 2], turned: true, byDoor: true },
    { look: 3422, tap: 2, up: [-334, 0.42, 290], side: ["center", -2], turned: true },
    { look: 3431, tap: 3, up: [334, 0.42, 290], side: ["center", 2] },
    { look: 3427, tap: 4, up: [226, 0.06, 170], side: ["front", 1] },
    { look: 3440, tap: 0, side: ["back", -3] },                      // these six are only there when the picture is wide
    { look: 3444, tap: 1, side: ["back", 3], turned: true },
    { look: 3452, tap: 2, side: ["center", -3] },
    { look: 3459, tap: 3, side: ["center", 3], turned: true },
    { look: 3463, tap: 4, side: ["front", -2], turned: true },
    { look: 3468, tap: 4, side: ["front", 2] }
  ];

  // The three rows of a wide picture. z: how far away, first: steps from the middle to the first mat.
  // The mats at the edge are cut by the picture. So the class goes on out there, and nobody can count it.
  // But the edge never cuts through a person: BODY is half of somebody who sits, and that much has to fit.
  const ROWS = { back: { z: 0.78, first: 205 }, center: { z: 0.4, first: 275 }, front: { z: 0, first: 380 } };
  const BODY = 27;
  const APART = 200, TOO_NEAR = 110;      // so far from mat to mat, and never less than this

  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  const soft = n => { const k = clamp(n); return k * k * (3 - 2 * k); };      // starts slowly and stops slowly


  // ==========================================================
  //  WHERE THINGS ARE
  //  We ask in every picture, because a phone can turn.
  // ==========================================================

  function places(box) {
    const up = box.upright, wall = Math.round(box.bottom - box.tall * (up ? 0.49 : 0.47)), high = Math.min(300, (wall - box.top) * 0.74), m = box.middle;
    return {
      up, wall, high, middle: m, left: box.left, right: box.right, top: box.top, bottom: box.bottom,
      front: wall + (up ? 54 : 30), near: box.bottom - (up ? 190 : 62),        // where her feet are, and where your mat is
      big: up ? 2.5 : 1.75, small: up ? 1.9 : 1.42,                            // how big people are there
      mirror: up ? [m - 286, m + 62] : [m - 540, m + 150], list: up ? m + 84 : m + 178, door: up ? [m + 152, m + 262] : [m + 262, m + 386]
    };
  }

  // A spot on the floor: u steps to the side, z from 0 (in front of you) to 1 (at the front). Far away is smaller.
  function floorAt(at, u, z) {
    return { x: at.middle + u, y: at.near + (at.front - at.near) * z, size: at.big + (at.small - at.big) * z };
  }
  // How far to the side somebody can sit without being cut by the edge.
  const lastWhole = (at, z) => (at.right - at.left) / 2 - BODY * floorAt(at, 0, z).size;

  // Where a seat is, as u and z. Nothing: in this picture there is no such seat.
  function seatSpot(at, seat) {
    if (at.up) return seat.up && standingSpot(at, ...seat.up);
    const [name, place] = seat.side, row = ROWS[name], last = lastWhole(at, row.z), way = last - row.first;
    const gaps = way < TOO_NEAR ? 0 : Math.max(1, Math.round(way / APART)), number = Math.abs(place) - 1;
    if (number > gaps) return null;
    return [Math.sign(place) * (gaps ? row.first + way / gaps * number : Math.min(row.first, last)), row.z];
  }

  // A phone that stands is narrow. A mat at the edge comes a bit closer, so the whole person fits.
  // No room there? Then the person sits outside, and we only see a corner of the mat.
  function standingSpot(at, u, z, closest = 0) {
    const last = lastWhole(at, z), outside = (at.right - at.left) / 2 + (BODY + 2) * floorAt(at, 0, z).size;
    return Math.abs(u) <= last ? [u, z] : [Math.sign(u) * (last >= closest ? last : outside), z];
  }


  // ==========================================================
  //  WHO CAN SIT ON THE LAST MAT
  // ==========================================================

  const presetIds = () => HEROES.map(one => one.id);

  // Is this person still on this phone? An id can be a person from the mirror, a hero you drew, or a hero from the game.
  // People from the mirror have a secret name, a uid. "me-2" is the short way to say: the second one.
  const placeOf = id => Me.people().findIndex((look, i) => [look.uid, "me-" + (i + 1)].includes(id));      // -1: nobody from the mirror
  const isMade = id => placeOf(id) >= 0;
  const isHere = id => Boolean(id) && (isMade(id) || presetIds().includes(id) || HeroShelf.all().some(one => one.id === id));

  // The person from the mirror as a hero. The one the Story is about is called "story" there.
  const madeHero = (id, name) => Me.hero(Me.people()[placeOf(id)], name);

  async function wake(id) {
    if (isMade(id)) return madeHero(id, boxes.story.me === id ? "story" : "me-" + (placeOf(id) + 1));
    const hero = await findHero(id);
    return hero && hero.id === id ? hero : null;           // findHero gives Margarita when it finds nobody. She is at the front already
  }

  const drawnIds = () => HeroShelf.all().filter(one => one && one.id).map(one => one.id).reverse();       // the newest first
  const madeIds = () => Me.people().map((look, i) => look.uid || "me-" + (i + 1));

  // Your heroes from before: the one you played last in front, then the ones you drew, then the ones you made.
  // Only your own can be you. The founders are real people, and what happens to you here did not happen to them.
  // Xochi is not on this list either: she is your light, and she can not be there twice.
  function oldHeroes() {
    const drawn = drawnIds(), made = madeIds(), chosen = HeroShelf.chosenId(), last = /^me-[1-4]$/.test(chosen) ? made[chosen.slice(3) - 1] : chosen;
    return [...new Set([last, ...drawn, made[Me.now()], ...made])].filter(id => drawn.includes(id) || made.includes(id));
  }

  // How the last mat gets its person:
  //   chalk   nobody yet, or the person you made for this story: the mirror opens
  //   ask     a hero you drew or a person you made before sits there in chalk: "Is this you?"
  //   door    you never walked here, you jumped to part two: your old heroes come to the door
  function whoComes() {
    const { me, done } = boxes.story, old = oldHeroes();
    if (isHere(me)) return { way: isMade(me) ? "chalk" : "ask", ids: [me] };
    if (!old.length) return { way: "chalk", ids: [] };
    return done.includes("studio") ? { way: "ask", ids: old.slice(0, 1) } : { way: "door", ids: old.slice(0, 3) };
  }

  // This is me! The story remembers it, and walks past the mirror.
  function thisIsMe(one) {
    if (!Story.isOn()) return;
    boxes.story.me = one.id;
    keepBox("story");
    Story.meet(isMade(one.id) ? madeHero(one.id, "story") : one.hero);
    Story.goTo("handoverSeat");
  }

  // This lamp starts as Margarita. Did you close the game behind the mirror? Then you come back as you.
  async function fetchMe() {
    const { me } = boxes.story;
    if (!Story.isOn() || !isHere(me) || heroNow().id !== "margarita") return;
    const hero = await wake(me);
    if (hero && Story.isOn() && boxes.story.me === me) Story.meet(hero);
  }


  // ==========================================================
  //  WHAT IS IN THE ROOM
  // ==========================================================

  function start() {
    const { way, ids } = whoComes();
    const seats = SEATS.map((seat, number) => ({ ...seat, number, person: seat.who || People.make(seat.look, "yoga") }));
    const my = {
      way, pick: "", rolled: [], seats: seats.filter(seat => way !== "door" || !seat.byDoor),
      her: { u: 330, z: 1, goU: 0, goZ: 0.86, way: [], flip: true, walks: false, yours: true, turned: -1 },
      quiet: -1, thumbs: "sides", thumbsSince: 0, chalk: -1, white: -1, came: -1, air: 0, sits: -1, light: -1, looks: -1,
      heroes: ids.map(id => ({ id, hero: null }))
    };
    for (const one of my.heroes) wake(one.id).then(hero => { one.hero = hero; }, () => {});
    return my;
  }

  // The second room: everybody is there already, and so is she.
  function startYou(room) {
    const my = start(), u = herPlace(room);
    fetchMe();
    for (let i = 0; i < MATS; i++) my.rolled[i] = -99;
    Object.assign(my.her, { u, z: 1, goU: u, goZ: 1, yours: false, turned: -99 });
    Object.assign(my, { quiet: -99, chalk: -99, thumbs: "none", way: "chalk" });
    return my;
  }

  // ---------- Margarita ----------

  function step(room, dt) {
    const { my } = room, { her } = my, pull = her.yours ? pullOf(room) : 0;
    her.walks = false;
    if (pull) {                                            // she still listens to your thumb
      const { upright, wide, middle } = room.box, end = upright ? places(room.box).door[0] - middle - 90 : wide / 2 - 60;       // on a narrow phone she stops before the door: people come in there
      her.u = clamp(her.u + pull * 250 * dt, 60 - wide / 2, Math.max(end, her.u));
      Object.assign(her, { goU: her.u, goZ: her.z, flip: pull < 0, walks: true });
      return;
    }
    if (her.way.length && Math.hypot(her.goU - her.u, (her.goZ - her.z) * 330) < 1) [her.goU, her.goZ] = her.way.shift();      // around the mats, from corner to corner
    const dx = her.goU - her.u, dz = (her.goZ - her.z) * 330, far = Math.hypot(dx, dz), pace = (her.yours ? 520 : 290) * dt;
    if (far < 1) return;
    const part = Math.min(1, pace / far);
    her.u += dx * part;
    her.z += (her.goZ - her.z) * part;
    her.walks = part < 1 || her.way.length > 0;
    if (Math.abs(dx) > 8) her.flip = dx < 0;
  }

  // -1, 0 or 1: which way your thumb or the arrow keys pull.
  function pullOf(room) {
    const { finger } = room;
    if (!finger) return 0;
    if (finger.name) return { left: -1, right: 1 }[finger.name] || 0;
    const far = finger.x - finger.startX;
    return Math.abs(far) < 26 ? 0 : Math.sign(far);
  }

  // ---------- one tap, one mat ----------

  function rollOne(room, number) {
    const { my } = room;
    if (my.rolled[number] !== undefined) return;
    my.rolled[number] = room.time;
    if (number < MATS - 1) Sound.note("bell", number, 0.9); else Sound.play("mat");
    const seat = my.seats.find(one => one.tap === number && one.who), [u, z] = seat && seatSpot(places(room.box), seat) || [0, 0.14];
    // A phone that stands is narrow, and everybody walks right through the middle. So there she stays at the front, and never hides anybody.
    if (room.box.upright) Object.assign(my.her, { goU: u * 0.3, goZ: 1 });
    else Object.assign(my.her, { goU: number < MATS - 1 ? u * 0.15 : 122, goZ: clamp(z, 0.16, 0.86) });
  }
  function rollAll(room) { for (let i = 0; i < MATS; i++) rollOne(room, i); }

  // In how many seconds is the middle of the room free? The last one who walks through it goes to the mat before yours.
  function middleIsFree(room) {
    const { my } = room, last = my.seats.find(seat => seat.who && seat.tap === MATS - 2);
    return Math.max(0, satDown(my, last) - 0.4 - room.time);
  }

  // ---------- the eight seconds ----------

  function hush(room) {
    const { my } = room;
    Object.assign(my, { quiet: room.time });
    my.her.yours = false;                                  // from here on your thumb does not move her any more
    Sound.music(null);
    room.later(FLY + UNROLL, () => Sound.note("hold", 4, 8));                    // the mat lies there. One soft note, and it stays until the next song begins
    if (room.box.upright) room.later(middleIsFree(room), () => Object.assign(my.her, { goU: 0, goZ: 0.36 }));       // she was at the front. Now she comes to your mat, too
    room.later(SHE_GOES, () => { my.her.way = [[0, 0.34], [-14, 0.86], [herPlace(room), 1]]; });       // behind your mat, up between the others, to the front
  }
  // Somebody made of white lines sits down. Your old heroes are at the door? Then the mat waits for one of them.
  function chalkComes(room) {
    if (room.my.way === "door") return;
    room.my.chalk = room.time;
    Sound.play("chime");
    Sound.music("studio");
  }

  const herPlace = room => room.box.upright ? -56 : -112;    // a step to the side, so her hand can show you the mat

  function atTheFront(room) {
    const u = herPlace(room);
    Object.assign(room.my.her, { u, z: 1, goU: u, goZ: 1, way: [], walks: false, turned: room.time });
  }

  function thumbsMove(room) { Object.assign(room.my, { thumbs: "mat", thumbsSince: room.time }); }

  // ---------- who sits there? ----------

  const chalkSpot = (room, more) => { const at = places(room.box); return { id: "new", x: at.middle, y: at.near - 38 * at.big, size: 56 * at.big, ...more }; };      // all around the chalk person

  function chalkBeats() {
    return [{ hand: "tap", say: "Who are you? Color yourself in!", spots: room => [chalkSpot(room)] }];
  }

  function askBeats() {
    return [{ hand: "tap", say: "Is this you?", patience: ASKS, most: 90, each: choose, done: decide, spots(room) {
      const at = places(room.box), [one] = room.my.heroes, y = at.up ? at.bottom - 74 : at.near - 6, far = at.up ? 150 : 196;
      return [...(one.hero ? [{ id: one.id, name: "That's me!", x: at.middle - far, y }] : []), { id: "new", name: "Somebody new", x: at.middle + far, y }];
    } }];
  }

  function doorBeats() {
    return [
      { say: "There you are!", start: room => { room.my.came = room.time; Sound.music("studio"); Sound.play("chime"); } },
      { hand: "tap", say: "One mat is empty. Who sits on it?", patience: ASKS, most: 90, each: choose, done: decide, spots(room) {
        const at = places(room.box), old = room.my.heroes.map((one, i) => ({ id: one.id, hero: one.hero, ...doorPlace(at, i) })).filter(one => one.hero);
        const [up, big] = at.up ? [48, 23] : [34, 36];       // on a narrow phone the rings are smaller, so three of them fit next to each other
        const rings = old.map(({ id, x, y, size }) => ({ id, x, y: y - up * size, size: big * size })), high = Math.min(...old.map(one => one.y - 100 * one.size));
        return [...rings, ...(old.length ? [{ id: old[0].id, name: "This one is me", x: old[0].x, y: high - 26 / view.scale }] : []), chalkSpot(room, { name: "Make me" })];
      } }
    ];
  }

  function choose(room, id) { room.my.pick = id; }
  // "Somebody new" opens the mirror. No answer at all? Then it is the one we asked about, the first one in the row.
  // So nobody who made a person before has to make one again, just because they read slowly.
  function decide(room) {
    const { my } = room, here = my.heroes.filter(one => one.hero), one = my.pick ? here.find(other => other.id === my.pick) : here[0];
    if (!one) return;
    my.pick = one.id;
    thisIsMe(one);
  }

  // Your old heroes come in at the door and stand in a line next to Margarita. Number 0 is the one you played last, and stands in front.
  function doorPlace(at, i) { return floorAt(at, (at.up ? [60, 152, 244] : [84, 190, 352])[i], [0.84, 0.94, 0.88][i]); }

  function matBeats(room) {
    const saved = "Yes, you. We saved you a spot.";
    return [
      { say: HER.firstClass },
      { hand: "tap", times: MATS, sound: null, say: HER.haveARoom, each: r => rollOne(r, r.my.rolled.length), done: rollAll },
      { slow: true, seconds: EIGHT[0], say: "One mat is empty.", start: hush, done: atTheFront },
      { slow: true, seconds: EIGHT[1], say: "She's looking at you." },
      { slow: true, seconds: EIGHT[2], say: saved, start: thumbsMove },
      { seconds: 2.4, say: saved, start: chalkComes },
      ...{ chalk: chalkBeats, ask: askBeats, door: doorBeats }[room.my.way](),
      { slow: true, seconds: 0.8, start: r => { r.my.white = r.time; Sound.music("studio"); } }       // white like chalk, and the mirror opens
    ];
  }

  // ---------- you ----------

  // Hold: you breathe in. Let go: you breathe out. The room does it with you.
  addHand("handoverBreath", {
    fingerIsRight: true,
    shows: () => SHOW_HOLD,
    step(room, beat, dt) {
      const { my } = room;
      const holds = room.finger && !(room.beatTime > my.outAt);          // nobody holds a breath for long, not even a hand that forgot to let go
      my.air = clamp(my.air + (holds ? dt / BREATH_IN : -dt / BREATH_OUT));
      if (my.air === 1 && !my.full) {
        Object.assign(my, { full: true, outAt: room.beatTime + HOLD_LONG });
        room.say("Let go: breathe out.");
      }
      if (my.full && my.air === 0) room.done();
    },
    down(room) { Sound.play("breathe"); },
    key(room, beat, name) { if (name === "jump") this.down(room); },
    tap(room) { if (!room.my.full) room.miss(); },         // that was too short for a breath
    play() { return [["hold", BREATH_IN + 0.3], ["wait", BREATH_OUT + 0.3]]; }
  });

  function youBeats() {
    const { me } = boxes.story;
    if (Story.isOn() && !isHere(me)) return [{ seconds: 0.1, done: () => Story.goTo("handoverMirror") }];      // nobody is you yet: the mirror first
    return [
      { seconds: 1.5, done: room => { room.my.chalk = -1; } },
      { say: "There you are!", seconds: 4.2, start: room => { room.my.looks = room.time; Sound.play("chime"); } },
      { hand: "handoverBreath", say: "Sit down. Breathe in.",
        start: room => { Object.assign(room.my, { sits: room.time, thumbs: "mat", thumbsSince: -9 }); },
        done: room => { Object.assign(room.my, { air: 0, full: true, thumbs: "none" }); } },
      { say: "The mat is yours. You don't have to do anything to keep it.", start: room => { room.my.light = room.time; Sound.play("chime"); } }
    ];
  }

  // How much air is in the room, 0 to 1. When we breathe together it goes in and out once.
  function airNow(room) {
    if (room.beat.hand !== "handoverBreath") return 0;
    return room.together ? Math.sin((1 - room.together / 1.6) * Math.PI) : soft(room.my.air);
  }


  // ==========================================================
  //  THE PICTURE
  // ==========================================================

  function draw(brush, room, t) {
    const { my } = room, at = places(room.box), quiet = my.quiet < -1 ? 0.6 : my.quiet < 0 ? 0 : soft((t - my.quiet) / 2.6);
    room.painted(brush, "hall", paintHall);
    brush.save();
    brush.globalAlpha = my.looks >= 0 ? 0.45 : quiet;
    room.painted(brush, "sun", paintSun);
    brush.restore();
    drawStack(brush, at, my);
    const everybody = [];                                  // whoever is farther away is painted first
    for (const seat of my.seats) addSeat(everybody, brush, room, at, seat, t);
    addMargarita(everybody, brush, room, at, t);
    if (my.came >= 0) addHeroes(everybody, brush, room, at, t);
    addYourMat(everybody, brush, room, at, t);
    everybody.sort((a, b) => a.y - b.y).forEach(one => one.paint());
    if (quiet > 0 && my.looks < 0) {                       // the room gets a bit darker, and the sun stays on the mat
      brush.save();
      brush.globalAlpha = quiet;
      room.painted(brush, "dusk", paintDusk);
      brush.restore();
      addMotes(brush, at, t, quiet);
    }
    drawThumbs(brush, room, at, t);
    drawWhite(brush, room, at, t);
  }

  // ---------- a seat: first the mat, then somebody comes and sits down ----------

  const lateOf = seat => seat.who ? 0 : 0.4;                // a seat without a name comes a moment later
  const COMES = FLY + UNROLL * 0.6;                         // the mat is almost open: now somebody walks in
  const satDown = (my, seat) => my.rolled[seat.tap] + lateOf(seat) + COMES + seat.number * 0.03 + WALK_IN;

  function addSeat(list, brush, room, at, seat, t) {
    const { my } = room, { number } = seat, spot = seatSpot(at, seat), since = t - (my.rolled[seat.tap] ?? Infinity) - lateOf(seat);
    if (!spot) return;
    const p = floorAt(at, ...spot);
    if (since > 0) {
      const color = seat.who ? matColor(seat.who) : OTHER_MATS[number % OTHER_MATS.length], fly = clamp(since / FLY), open = soft((since - FLY) / UNROLL);
      const from = seat.who ? stackTop(at) : { x: p.x, y: p.y - 40 };
      list.push({ y: p.y - 30 * p.size, paint: () => drawMat(brush, ...flying(from, p, fly), p.size, color, open) });
    } else if (seat.who && my.rolled.length === seat.tap && room.beat.hand === "tap") {
      list.push({ y: p.y - 30 * p.size, paint: () => drawMatLine(brush, p, t) });                    // the next mat goes here
    }
    const walk = clamp((since - COMES - number * 0.03) / WALK_IN);
    if (walk <= 0) return;
    const byTheDoor = { x: (at.door[0] + at.door[1]) / 2, y: at.front - 14, size: at.small };
    const from = seat.who ? byTheDoor : { ...p, x: p.x < at.middle ? at.left - 60 : at.right + 60 };
    const go = soft(walk), x = from.x + (p.x - from.x) * go, y = from.y + (p.y - from.y) * go, size = from.size + (p.size - from.size) * go;
    list.push({ y, paint: () => drawMate(brush, room, seat, { x, y, size }, walk, from.x > p.x, t) });
  }

  function drawMate(brush, room, seat, p, walk, walksLeft, t) {
    const { my } = room, { number } = seat, size = p.size * 0.92;
    shadow(brush, p.x, p.y, 30 * p.size);
    if (walk < 1) return drawPerson(brush, seat.person, "walk", p.x, p.y, t + number, { size, flip: walksLeft });
    const looks = my.looks >= 0 ? clamp((t - my.looks - 0.1 - number * 0.07) * 5) : 0, toMiddle = p.x > room.box.middle, away = seat.turned && looks < 0.5, flip = away ? !toMiddle : toMiddle;
    const hop = calmMotion ? 0 : Math.sin(looks * Math.PI) * 5 * p.size, [pose, from, began] = doingNow(my, seat, t), blend = soft((t - began) * 3);
    breathing(brush, p.x, p.y, airNow(room), () => {
      if (seat.who || blend < 1) drawPerson(brush, seat.person, pose, p.x, p.y - hop, t + number, { size, flip, from, blend });
      else drawFriend(brush, room, seat, pose, p.x, p.y - hop, size, flip, t);
    });
    if (seat.dog) drawDog(brush, p.x + 34 * p.size, p.y + 10 * p.size, p.size * 0.9, t, looks);
  }

  // What somebody on a mat does now, what came before it, and when it began.
  function doingNow(my, seat, t) {
    const sat = satDown(my, seat), greets = seat.waves && my.looks >= 0 ? my.looks + 0.4 : Infinity, breathes = my.sits >= 0 ? my.sits + seat.number * 0.05 : Infinity;
    if (t > breathes) return ["breathe", t > greets ? "handoverWave" : "sit", breathes];
    if (t > greets) return ["handoverWave", "sit", greets];
    if (seat.yawns && t > sat + 2.6) return ["sit", "reach", sat + 2.6];
    if (seat.yawns && t > sat + 0.8) return ["reach", "sit", sat + 0.8];                               // one classmate always yawns first
    return ["sit", "stand", sat];
  }

  // Sitting on a mat, one arm up: hola! It is the outer arm, so it never covers the face of somebody behind.
  People.addPose("handoverWave", t => ({
    hip: [0, -8], chest: [0, -29], head: [1, -47], kneeL: [-20, -7], kneeR: [20, -7], footL: [9, -3], footR: [-9, -3], floor: true,
    elbowR: [14, -18], handR: [17, -9], elbowL: [-19, -43], handL: [-21 + Math.sin(t * 9) * 6, -64]
  }));

  // Whoever has no name sits still. They are painted once, and then the picture is only copied. So a phone has time for everybody.
  function drawFriend(brush, room, seat, pose, x, y, size, flip, t) {
    const wide = 110 * size, tall = 120 * size, low = 16 * size, air = calmMotion ? 0 : Math.sin(t * 1.4 + seat.number) * 0.01;
    const pictureOf = move => room.strip("friend " + seat.number + move, wide, tall, pen => drawPerson(pen, seat.person, move, wide / 2, tall - low, seat.number, { size }));
    const picture = pictureOf(pose);
    if (room.my.quiet < -1) pictureOf("breathe");          // soon we breathe together, and then everything is painted already
    brush.save();
    brush.translate(x, y);
    brush.scale(flip ? -1 : 1, 1 + air);
    brush.drawImage(picture, -wide / 2, low - tall, wide, tall);
    brush.restore();
  }

  // A mat flies in a small bow. part 0: it is still on the pile, 1: it is there.
  const flying = (from, to, part) => [from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part - Math.sin(part * Math.PI) * 70];

  // Everybody gets a bit bigger with air. x, y stays on the floor.
  function breathing(brush, x, y, air, paint) {
    brush.save();
    brush.translate(x, y);
    brush.scale(1 + air * 0.02, 1 + air * 0.07);
    brush.translate(-x, -y);
    paint();
    brush.restore();
  }

  function shadow(brush, x, y, wide) {
    brush.fillStyle = "rgba(43, 27, 51, 0.2)";
    brush.beginPath();
    brush.ellipse(x, y + 2, wide, wide * 0.2, 0, 0, Math.PI * 2);
    brush.fill();
  }

  // ---------- Margarita ----------

  function addMargarita(list, brush, room, at, t) {
    const { her } = room.my, p = floorAt(at, her.u, her.z), since = t - her.turned, faces = her.turned !== -1;
    const turn = faces && since < TURNS && !calmMotion ? 1 - Math.sin(since / TURNS * Math.PI) * 0.3 : 1;       // she turns around: a bit narrow in the middle, but never thin like paper
    const looksAtYou = faces && since > TURNS / 2, { sits } = room.my, air = airNow(room);
    const pose = her.walks ? "walk" : looksAtYou ? sits >= 0 ? "breatheStand" : "handOut" : "stand";             // you sit down, and she breathes with you. She stays up, so you can see her face
    list.push({ y: p.y, paint() {
      shadow(brush, p.x, p.y, 30 * p.size);
      breathing(brush, p.x, p.y, air, () => {
        brush.translate(p.x, 0);
        brush.scale(turn, 1);
        brush.translate(-p.x, 0);
        const hand = pose === "handOut" ? { x: p.x + 38 * p.size, y: p.y - 27 * p.size } : null;          // it shows you the mat
        const more = { size: p.size, flip: her.flip && !looksAtYou, face: looksAtYou ? "you" : "", hand, ...(pose === "breatheStand" ? { from: "handOut", blend: soft((t - sits) * 2) } : {}) };
        if (!drawPerson(brush, "margarita", pose, p.x, p.y, t, more)) drawPerson(brush, "you", pose, p.x, p.y, t, more);      // in part one she is the player
      });
      if (air) drawRing(brush, p.x, p.y - 50 * p.size, (34 + air * 22) * p.size * 0.8, 1, "rgba(255, 246, 220, 0.6)");
    } });
  }

  // ---------- the last mat, and you ----------

  function addYourMat(list, brush, room, at, t) {
    const { my } = room, p = floorAt(at, 0, 0), since = t - (my.rolled[MATS - 1] ?? Infinity), isYou = my.quiet < -1;
    if (since < 0) {
      if (my.rolled.length === MATS - 1 && room.beat.hand === "tap") list.push({ y: p.y - 80, paint: () => drawMatLine(brush, p, t) });
      return;
    }
    const from = stackTop(at), fly = clamp(since / FLY), open = soft((since - FLY) / (UNROLL * 1.3)), colored = my.chalk === -1 || t - my.chalk > 90;
    const color = isYou && colored ? matColor("you") : CREAM;                             // nobody colored it in yet
    list.push({ y: p.y - 30 * p.size, paint: () => drawMat(brush, ...flying(from, p, fly), p.size * 1.06, color, open) });
    if (isYou) list.push({ y: p.y, paint: () => drawYou(brush, room, at, p, t) });
    else if (my.chalk >= 0) list.push({ y: p.y, paint: () => drawChalk(brush, room, p, chalkHero(room), soft((t - my.chalk) / 2.2), 1) });
  }

  // Who is made of chalk right now: somebody from before, or nobody yet.
  function chalkHero(room) {
    const { my } = room, one = my.way === "door" ? my.heroes.find(other => other.id === my.pick) : my.heroes[0];
    return one && one.hero;
  }

  function drawYou(brush, room, at, p, t) {
    const { my } = room, hero = heroNow();
    if (hero.id === "margarita") return;                   // you are still on your way here
    const air = airNow(room), fades = my.chalk === -1 ? 1 : soft((room.beatTime - 0.4) / 0.9), sits = my.sits >= 0 ? soft((t - my.sits) / 0.5) : 0;
    shadow(brush, p.x, p.y, 34 * p.size);
    if (air) drawRing(brush, p.x, p.y - 34 * p.size, (36 + air * 26) * p.size * 0.8, 1, "rgba(255, 246, 220, 0.85)");
    breathing(brush, p.x, p.y, air, () => {
      brush.globalAlpha = fades;
      drawPerson(brush, "you", sits > 0.5 ? "sit" : "stand", p.x, p.y - Math.sin(sits * Math.PI) * 8, t, { size: p.size * sizeOf(hero) });
    });
    if (fades < 1) {
      drawChalk(brush, room, p, hero, 1, 1 - fades, "stand");
      drawSparks(brush, p, room.beatTime - 0.4);
    }
    if (my.light >= 0) drawYourLight(brush, p.x, p.y - (hero.rolls || hero.armsUp ? 112 : 104) * p.size * sizeOf(hero), t - my.light, t, at.up ? 1.3 : 1.05);
  }

  // The new light over your head. It pops up, and then it stays.
  function drawYourLight(brush, x, y, since, t, size) {
    const pop = since < 0.5 && !calmMotion ? soft(since * 3) + Math.sin(clamp(since * 2) * Math.PI) * 0.4 : 1, sway = calmMotion ? 0 : Math.sin(t * 1.7) * 4;
    kit.glow(brush, x, y + sway, 84 * size * pop, SUN, 0.95);
    kit.begin(brush, x, y + sway);
    brush.scale(size * pop, size * pop);
    kit.toy(brush, () => { brush.moveTo(0, -27); brush.bezierCurveTo(6, -12, 18, -6, 17, 7); brush.arc(0, 7, 17, 0, Math.PI); brush.bezierCurveTo(-18, -6, -4, -12, 0, -27); brush.closePath(); }, "#ffd23f", 4, PLUM, () => {
      brush.fillStyle = "#fffbe6";
      brush.beginPath();
      kit.oval(brush, 1, 11, 9, 10);
      brush.fill();
    });
    brush.restore();
  }

  // Your old heroes come in, and stop next to the door.
  function addHeroes(list, brush, room, at, t) {
    const { my } = room, gone = my.pick && my.pick !== "new" && my.white >= 0;
    my.heroes.forEach((one, i) => {
      if (!one.hero) return;
      const p = doorPlace(at, i), come = soft((t - my.came - i * 0.2) / 0.9), x = (at.door[0] + at.door[1]) / 2 + (p.x - (at.door[0] + at.door[1]) / 2) * come;
      if (come > 0) list.push({ y: p.y, paint() {
        brush.save();
        brush.globalAlpha = gone && one.id === my.pick ? 1 - soft((t - my.white) * 2.5) : 1;
        shadow(brush, x, p.y, 26 * p.size);
        brush.translate(x, p.y);
        brush.scale(-p.size * HERO_SIZE, p.size * HERO_SIZE);
        drawAnyHero(brush, one.hero, actor(come < 1 ? "run" : "stand", t + i), t + i);
        brush.restore();
      } });
    });
  }


  // ==========================================================
  //  THINGS
  // ==========================================================

  // A yoga mat on the floor. open: 0 is rolled up, 1 is flat. It unrolls toward you.
  function drawMat(brush, x, y, size, color, open) {
    const wide = 37 * size, back = y - 20 * size, front = y + 15 * size, edge = back + (front - back) * open, far = wide * 0.86, now = far + (wide - far) * open, roll = (12 - 8 * open) * size;
    brush.lineJoin = brush.lineCap = "round";
    if (open > 0.02) {
      kit.toy(brush, () => kit.polygon(brush, [x - far, back, x + far, back, x + now, edge, x - now, edge]), color, 4, PLUM, () => {
        kit.box(brush, x - wide, back, wide * 2, 4 * size, kit.lighter(color, 0.35));
        kit.box(brush, x - wide, edge - 5 * size, wide * 2, 5 * size, "rgba(43, 27, 51, 0.16)");
      });
    }
    if (open > 0.985) return;
    kit.inked(brush, () => kit.roundBox(brush, x - now - 2, edge - roll * 1.5, now * 2 + 4, roll * 2, roll), kit.darker(color, 0.1), 4, PLUM);
    kit.inked(brush, () => kit.oval(brush, x + now - roll * 0.2, edge - roll * 0.5, roll * 0.7, roll), kit.lighter(color, 0.25), 3, PLUM);
  }

  // A chalk line on the floor: here goes the next one.
  function drawMatLine(brush, p, t) {
    const wide = 37 * p.size, far = wide * 0.86, back = p.y - 20 * p.size, front = p.y + 15 * p.size;
    brush.save();
    brush.globalAlpha = 0.75 + Math.sin(t * 4) * 0.25;
    brush.lineJoin = "round";
    brush.setLineDash([14, 9]);
    for (const [color, width] of [["rgba(43, 27, 51, 0.35)", 9], [CHALK, 5]]) {
      brush.beginPath();
      kit.polygon(brush, [p.x - far, back, p.x + far, back, p.x + wide, front, p.x - wide, front]);
      brush.lineWidth = width;
      brush.strokeStyle = color;
      brush.stroke();
    }
    brush.restore();
  }

  // The rolled mats, one on top of the other. Every tap takes one away.
  function stackTop(at) { return { x: at.left + (at.up ? 58 : 210), y: at.wall + 6 }; }
  const PILE = [[-26, 0], [0, 0], [26, 0], [-13, -22], [13, -22], [0, -44]];
  function drawStack(brush, at, my) {
    const { x, y } = stackTop(at);
    PILE.slice(0, MATS - my.rolled.length).forEach(([dx, dy], i) => {
      const color = i ? OTHER_MATS[i % OTHER_MATS.length] : CREAM;                        // the last one is your mat
      kit.inked(brush, () => kit.circle(brush, x + dx, y + 8 + dy, 13), color, 3.5, PLUM);
      brush.beginPath();
      for (let turn = 0; turn < 11; turn += 0.5) brush.lineTo(x + dx + Math.cos(turn) * turn, y + 8 + dy + Math.sin(turn) * turn);      // rolled up, round and round
      brush.lineWidth = 2;
      brush.stroke();
    });
  }

  // Somebody brought the dog.
  function drawDog(brush, x, y, size, t, looks) {
    const FUR = "#c98a4b", wag = calmMotion ? 0 : Math.sin(t * (looks ? 13 : 5)) * (looks ? 0.5 : 0.25);
    kit.begin(brush, x, y);
    brush.scale(size, size);
    brush.save();
    brush.translate(-9, -8);
    brush.rotate(-0.7 + wag);
    kit.inked(brush, () => kit.roundBox(brush, -15, -3, 17, 6, 3), FUR, 1.8, PLUM);
    brush.restore();
    kit.inked(brush, () => kit.oval(brush, 0, -11, 11, 12), FUR, 1.8, PLUM);                         // sitting
    kit.inked(brush, () => kit.oval(brush, 3, -2.5, 9, 3.4), kit.lighter(FUR, 0.3), 1.8, PLUM);
    brush.translate(4, -25);
    brush.rotate(looks ? -0.16 : 0.1);
    kit.inked(brush, () => kit.circle(brush, 0, 0, 9.5), FUR, 1.8, PLUM);
    kit.inked(brush, () => kit.oval(brush, 5, 3.5, 6.5, 4.6), "#f3dcc0", 1.6, PLUM);
    kit.inked(brush, () => kit.oval(brush, -7.5, 1, 3.6, 7.5), kit.darker(FUR, 0.3), 1.8, PLUM);
    brush.fillStyle = PLUM;
    for (const [px, py, r] of [[-0.5, -2, 1.5], [6, -2.4, 1.5], [9, 2, 2.2]]) { brush.beginPath(); kit.circle(brush, px, py, r); brush.fill(); }
    brush.restore();
  }


  // ==========================================================
  //  CHALK
  //  In this game chalk means: this could be here one day.
  // ==========================================================

  // part: how much of it is there, 0 to 1. alpha: how well you can see it.
  // Nobody yet: one line grows from the mat up. Somebody who exists: first the line around them, then their colors, very pale.
  function drawChalk(brush, room, p, hero, part, alpha, pose = "sit") {
    if (part <= 0 || alpha <= 0) return;
    if (!hero) return stampChalk(brush, room, p, "nobody", alpha, chalkNobody, part);
    stampChalk(brush, room, p, "colors " + hero.id + pose, alpha * clamp(part * 2 - 0.4) * 0.85, pen => paleColors(pen, hero, pose));
    stampChalk(brush, room, p, "line " + hero.id + pose, alpha * clamp(part * 2.4), (pen, wide, tall) => chalkAround(pen, hero, pose, wide, tall));
  }

  // Every chalk picture is painted once. After that it is only copied. high: how much of it you see, from the mat up.
  function stampChalk(brush, room, p, name, alpha, paint, high = 1) {
    const wide = 150, tall = 150;
    const picture = room.strip("chalk " + name + Math.round(p.size * 20), wide * p.size, tall * p.size, pen => {
      pen.scale(p.size, p.size);
      pen.translate(wide / 2, tall - 20);
      pen.lineCap = pen.lineJoin = "round";
      paint(pen, wide, tall);
    });
    brush.save();
    brush.globalAlpha *= alpha;
    brush.beginPath();
    brush.rect(p.x - wide * p.size / 2, p.y + 20 * p.size - tall * p.size * high, wide * p.size, tall * p.size * high);
    brush.clip();
    brush.drawImage(picture, p.x - wide * p.size / 2, p.y - (tall - 20) * p.size, wide * p.size, tall * p.size);
    brush.restore();
  }

  // Somebody without a face, without hair, without colors. Could be anybody.
  function chalkNobody(pen, wide, tall) {
    const legs = () => {
      for (const side of [-1, 1]) {
        pen.moveTo(side * 7, -11);
        pen.bezierCurveTo(side * 30, -22, side * 46, -8, side * 30, 1);
        pen.quadraticCurveTo(side * 20, 6, side < 0 ? 8 : 12, side < 0 ? 1 : 5);
      }
    };
    const body = () => {
      pen.moveTo(-9, -46);
      pen.quadraticCurveTo(-18, -44, -16, -32);
      pen.lineTo(-13, -8);
      pen.quadraticCurveTo(0, -3, 13, -8);
      pen.lineTo(16, -32);
      pen.quadraticCurveTo(18, -44, 9, -46);
      pen.quadraticCurveTo(0, -41, -9, -46);
    };
    const arms = () => { pen.moveTo(-16, -38); pen.quadraticCurveTo(-31, -26, -27, -12); pen.moveTo(16, -38); pen.quadraticCurveTo(31, -26, 27, -12); };
    const head = () => { kit.oval(pen, 0, -66, 19, 20); };
    for (const trace of [legs, arms, body, head]) {
      pen.beginPath();
      trace();
      if (trace !== arms) {                                // rub out what is behind, and leave a bit of white dust
        pen.globalCompositeOperation = "destination-out";
        pen.fillStyle = "#000000";
        pen.fill();
        pen.globalCompositeOperation = "source-over";
        pen.fillStyle = "rgba(251, 253, 255, 0.3)";
        pen.fill();
      }
      chalkLine(pen);
    }
    pen.beginPath();
    pen.arc(0, -64, 9, 0.5, Math.PI - 0.5);                // only a smile
    chalkLine(pen);
    crumble(pen, wide, tall);
  }
  function chalkLine(pen) {
    for (const [color, width] of [["rgba(43, 27, 51, 0.5)", 4.6], [CHALK, 2.6]]) {
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.stroke();
    }
  }

  // A chalk line around somebody who exists. Inside there is nothing.
  function chalkAround(pen, hero, pose, wide, tall) {
    const paint = (dx, dy) => { pen.save(); pen.translate(dx, dy); drawStill(pen, hero, pose); pen.restore(); };
    for (let i = 0; i < 12; i++) paint(Math.cos(i / 12 * Math.PI * 2) * 2.8, Math.sin(i / 12 * Math.PI * 2) * 2.8);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = CHALK;
    pen.fillRect(-200, -200, 400, 400);
    crumble(pen, wide, tall);
    pen.globalCompositeOperation = "destination-out";
    paint(0, 0);
    pen.globalCompositeOperation = "source-over";
  }
  // The same person in colored chalk: every color is mixed with a lot of white.
  function paleColors(pen, hero, pose) {
    drawStill(pen, hero, pose);
    pen.globalCompositeOperation = "source-atop";
    pen.fillStyle = "rgba(251, 253, 255, 0.5)";
    pen.fillRect(-200, -200, 400, 400);
    pen.globalCompositeOperation = "source-over";
  }

  // A hero of size 1 who does not move, for the chalk.
  function drawStill(pen, hero, pose) {
    pen.save();
    pen.scale(sizeOf(hero) * HERO_SIZE, sizeOf(hero) * HERO_SIZE);
    drawWhole(pen, hero, { ...actor("stand", 0), pose, blend: 1 }, 0, pose);
    pen.restore();
  }

  // The logo hero is bigger than everybody else. On a mat it has to fit.
  const sizeOf = hero => Math.min(1, 70 / (hero.size || 64));

  // Rubs tiny holes in the line, so it looks like real chalk. The same trick as in home.js.
  function crumble(pen, wide, tall) {
    pen.globalCompositeOperation = "destination-out";
    pen.beginPath();
    for (let i = 0; i < 900; i++) pen.rect(kit.hash(i, 61) * wide - wide / 2, kit.hash(i, 62) * tall - tall + 20, 1.1, 0.7);
    pen.fill();
    pen.globalCompositeOperation = "source-over";
  }

  // The chalk flies away in little stars.
  function drawSparks(brush, p, since) {
    if (since < 0 || since > 1.1) return;
    for (let i = 0; i < 14; i++) {
      const turn = kit.hash(i, 5) * Math.PI * 2, far = (20 + since * 70) * p.size * (0.5 + kit.hash(i, 6) * 0.6);
      brush.beginPath();
      kit.star(brush, p.x + Math.cos(turn) * far, p.y - 48 * p.size + Math.sin(turn) * far * 0.9, 4, 7 * (1.1 - since) * p.size * 0.7, 2.6 * (1.1 - since) * p.size * 0.7, since * 2);
      brush.fillStyle = i % 2 ? CHALK : "#ffd23f";
      brush.fill();
      brush.lineWidth = 1.6;
      brush.strokeStyle = PLUM;
      brush.stroke();
    }
  }


  // ==========================================================
  //  LIGHT AND THUMBS
  // ==========================================================

  // Dust in the sun, over the mat.
  function addMotes(brush, at, t, much) {
    brush.fillStyle = "rgba(255, 250, 225, 0.85)";
    for (let i = 0; i < 12; i++) {
      const still = calmMotion ? 0 : t, up = (kit.hash(i, 7) + still * (0.02 + kit.hash(i, 8) * 0.02)) % 1, x = at.middle + (kit.hash(i, 9) - 0.5) * 200 * at.big * 0.5 + up * 60 + Math.sin(still * 0.6 + i) * 8;
      brush.globalAlpha = much * Math.sin(up * Math.PI) * 0.9;
      brush.beginPath();
      kit.circle(brush, x, at.near - up * 130 * at.big * 0.6, 2 + kit.hash(i, 10) * 2);
      brush.fill();
    }
    brush.globalAlpha = 1;
  }

  // Chalk white fills the room before the mirror opens. After it, the white goes away again.
  function drawWhite(brush, room, at, t) {
    const { my } = room, comes = my.white >= 0 ? soft((t - my.white) / 0.75) : my.quiet < -1 && room.beatNow === 0 ? 1 - soft(room.beatTime / 0.7) : 0;
    if (comes <= 0) return;
    brush.fillStyle = "rgba(255, 253, 244, " + comes + ")";
    brush.fillRect(at.left, at.top, at.right, at.bottom - at.top);
  }

  // The big thumbs in the ground. First they are hers. Then they go away, and come back under the mat.
  const SLIDES = t => ({ x: Math.sin(t * 2.2) * 24, y: 0, down: true });
  const TAPS = t => ({ x: 0, y: 0, down: t % 1.1 > 0.5 && t % 1.1 < 0.8 });
  const RESTS = () => ({ x: 0, y: 0, down: false });
  const HOLDS = t => ({ x: 0, y: 0, down: t % 5 > 0.4 && t % 5 < 2.9 });
  function drawThumbs(brush, room, at, t) {
    const { my } = room, since = t - my.thumbsSince, holding = room.beat.hand === "handoverBreath";
    if (my.thumbs === "none" || room.together || !document.body.classList.contains("touching") || room.finger && holding) return;
    if ((holding || room.beat.hand === "tap") && (room.byKeys || room.misses || room.quiet > PATIENCE_ROOM / 2)) return;      // the room shows how, and that is enough
    const px = 1 / view.scale, size = at.up ? 1.8 * px : 1.35 * px, y = at.bottom - (at.up ? 62 : 36) * px;
    const two = (left, right, far, alpha) => {
      brush.save();
      brush.globalAlpha = alpha * 0.92;
      brush.save();
      brush.translate(at.middle - far, y);
      brush.scale(-1, 1);                                  // the left hand is the right hand in the mirror
      drawThumb(brush, left, t % 60, 0, 0, size);
      brush.restore();
      drawThumb(brush, right, t % 60, at.middle + far, y, size);
      brush.restore();
    };
    const wide = at.up ? at.right * 0.3 : 205, near = at.up ? 34 * px : 124;                            // sideways there is no room under the mat, so they lie next to it, and never on somebody
    if (my.thumbs === "sides") {
      const seen = room.beatNow === 0 ? 0 : room.beatNow === 1 ? clamp(room.beatTime * 3) : 1;
      if (seen) two(SLIDES, room.beat.hand === "tap" ? TAPS : RESTS, wide, seen);
    }
    else if (since < 0.7) two(RESTS, RESTS, wide, 1 - since / 0.7);
    else if (my.chalk === -1 && my.came < 0 || holding) two(holding ? HOLDS : RESTS, RESTS, near, clamp((since - 1) / 0.8));
  }


  // ==========================================================
  //  THE ROOM ITSELF. Painted once.
  //  Morgan Street Studio, the same room as in story/3-studio.js.
  // ==========================================================

  const DAY = { vault: "#D9E0E5", truss: "#FFFFFF", trussShade: "#A9B5C1", wall: "#ECF1F3", wallShade: "#C6D0D8", floor: "#A2ABB4", glass: "#DCE7EC", wood: "#e2a65e", woodLight: "#f6cf95" };

  function paintHall(pen, box) {
    const at = places(box), roof = at.wall - at.high;
    kit.box(pen, box.left, box.top, box.wide, box.tall, DAY.wall);
    paintRoof(pen, box, at, roof);
    for (let x = at.middle - 700; x < box.right + 90; x += at.up ? 190 : 230) {                      // short white lamps on the wall
      kit.glow(pen, x, roof + 26, 80, "255, 255, 255", 0.9);
      kit.box(pen, x - 34, roof + 23, 68, 7, "#ffffff");
      kit.box(pen, x - 34, roof + 30, 68, 2, DAY.wallShade);
    }
    paintFloor(pen, box, at);
    paintMirror(pen, at, roof);
    paintList(pen, at, roof);
    paintDoor(pen, at, roof);
    if (!at.up) paintCorner(pen, at, roof);
  }

  function paintRoof(pen, box, at, roof) {
    const { paintTruss } = window.MorganRoom, wide = Math.min(box.wide + 120, 900), left = at.middle - wide / 2, pale = { truss: "#f0f4f6", trussShade: "#c3ccd4" };
    kit.box(pen, box.left, box.top, box.wide, roof - box.top, DAY.vault);
    for (const shift of [-wide, 0, wide]) paintTruss(pen, left + shift + 40, wide - 80, roof - 6, Math.min(120, at.high * 0.45), 6, pale);
    for (const shift of [-wide, 0, wide]) paintTruss(pen, left + shift, wide, roof - 26, Math.min(230, at.high * 0.8), 13, DAY);
    kit.box(pen, box.left, roof, box.wide, 5, DAY.wallShade);
  }

  // Gray floor paint, a bit shiny.
  function paintFloor(pen, box, at) {
    const tall = box.bottom - at.wall, shade = pen.createLinearGradient(0, at.wall, 0, box.bottom);
    shade.addColorStop(0, "#b4bcc4");
    shade.addColorStop(1, "#8d96a3");
    pen.fillStyle = shade;
    pen.fillRect(box.left, at.wall, box.wide, tall);
    kit.box(pen, box.left, at.wall - 9, box.wide, 9, "#ffffff");
    kit.box(pen, box.left, at.wall - 2, box.wide, 3, "#8b95a2");
    pen.fillStyle = "rgba(255, 255, 255, 0.16)";
    for (let x = -900; x <= 900; x += 170) {                                                         // the lamps lie on the floor as long pale stripes
      pen.beginPath();
      kit.polygon(pen, [at.middle + x - 26, at.wall + 2, at.middle + x + 26, at.wall + 2, at.middle + x * 1.9 + 60, box.bottom, at.middle + x * 1.9 - 60, box.bottom]);
      pen.fill();
    }
    sunOnFloor(pen, at, 0.5);
  }

  // The sun comes in at the open door and lies down where your mat will be.
  function sunOnFloor(pen, at, strong) {
    const [a, b] = at.door, wide = 60 * at.big, low = at.near + 22 * at.big, light = pen.createLinearGradient(0, at.wall, 0, low);
    light.addColorStop(0, "rgba(255, 238, 185, " + strong * 0.6 + ")");
    light.addColorStop(1, "rgba(255, 238, 185, " + strong * 1.5 + ")");
    pen.fillStyle = light;
    pen.beginPath();
    kit.polygon(pen, [a, at.wall, b, at.wall, at.middle + wide, low, at.middle - wide, low]);
    pen.fill();
  }

  // The long studio mirror, with the wooden bar in front of it.
  function paintMirror(pen, at, roof) {
    const [left, right] = at.mirror, top = roof + at.high * 0.2, low = at.wall - 24, wide = right - left;
    kit.toy(pen, () => kit.roundBox(pen, left, top, wide, low - top, 6), DAY.glass, 4, PLUM, () => {
      kit.box(pen, left, low - 44, wide, 50, "#b9c3cc");                                             // the floor, seen in the mirror
      kit.box(pen, left, top + 18, wide, 5, "#ffffff");
      pen.fillStyle = "rgba(255, 255, 255, 0.5)";
      for (let x = left - 40; x < right; x += 210) {
        for (const [dx, thick] of [[0, 46], [64, 16]]) {
          pen.beginPath();
          kit.polygon(pen, [x + dx + 110, top, x + dx + 110 + thick, top, x + dx + thick, low, x + dx, low]);
          pen.fill();
        }
      }
      pen.lineWidth = 16;
      pen.strokeStyle = DAY.wood;
      pen.beginPath();
      kit.roundBox(pen, left + 5, top + 5, wide - 10, low - top - 10, 4);
      pen.stroke();
      pen.lineWidth = 3;
      pen.strokeStyle = DAY.woodLight;
      pen.stroke();
    });
    const bar = top + (low - top) * 0.62;
    for (let x = left + 40; x < right; x += (wide - 80) / (at.up ? 2 : 4) - 0.1) kit.inked(pen, () => kit.roundBox(pen, x - 4, bar - 2, 8, 18, 3), "#8a5637", 3, PLUM);
    kit.inked(pen, () => kit.roundBox(pen, left + 14, bar - 5, wide - 28, 9, 4), "#D9B78F", 3, PLUM);
  }

  // Her list. It is longer than the wall, and most of it is done.
  function paintList(pen, at, roof) {
    const x = at.list, wide = at.up ? 46 : 50, top = roof + 10, low = at.wall + 12;
    const paper = () => {
      pen.moveTo(x, top);
      pen.lineTo(x + wide, top + 3);
      pen.lineTo(x + wide - 2, low - 8);
      pen.quadraticCurveTo(x + wide + 3, low + 8, x + wide - 14, low + 8);      // the end curls up a bit
      pen.lineTo(x + 2, low + 6);
      pen.closePath();
    };
    kit.toy(pen, paper, CREAM, 3.5, PLUM, () => {
      const rows = Math.floor((low - top) / 15);
      for (let i = 1; i < rows; i++) {
        kit.line(pen, x + 18, top + i * 15, x + 24 + kit.hash(i, 3) * (wide - 32), top + i * 15, 3, "rgba(43, 27, 51, 0.55)");
        if (i < rows - 2) { pen.beginPath(); pen.moveTo(x + 6, top + i * 15 - 1); pen.lineTo(x + 9, top + i * 15 + 3); pen.lineTo(x + 14, top + i * 15 - 5); pen.lineWidth = 3; pen.strokeStyle = "#17706a"; pen.stroke(); }
      }
      kit.box(pen, x, low - 6, wide, 16, "rgba(43, 27, 51, 0.14)");
    });
    for (const dx of [4, wide - 6]) kit.box(pen, x + dx - 8, top - 5, 18, 10, "rgba(255, 210, 63, 0.9)");       // tape
  }

  // The door is open. A rolled mat holds it.
  function paintDoor(pen, at, roof) {
    const [left, right] = at.door, wide = right - left, top = roof + at.high * 0.16, light = pen.createLinearGradient(0, top, 0, at.wall);
    light.addColorStop(0, "#bfe3ea");
    light.addColorStop(0.55, "#fff3cf");
    light.addColorStop(1, "#ffe09a");
    kit.glow(pen, (left + right) / 2, (top + at.wall) / 2, at.high * 0.95, "255, 240, 195", 0.95);
    kit.toy(pen, () => pen.rect(left, top, wide, at.wall - top), light, 5, PLUM, () => {
      pen.fillStyle = "rgba(233, 163, 123, 0.55)";                                                   // the street outside: two roofs and a tree
      pen.beginPath();
      kit.polygon(pen, [left, at.wall - 96, left + wide * 0.4, at.wall - 96, left + wide * 0.4, at.wall - 70, right, at.wall - 70, right, at.wall - 14, left, at.wall - 14]);
      pen.fill();
      pen.fillStyle = "rgba(92, 138, 107, 0.6)";
      pen.beginPath();
      kit.circle(pen, right - wide * 0.24, at.wall - 74, wide * 0.24);
      kit.circle(pen, right - wide * 0.04, at.wall - 60, wide * 0.18);
      pen.fill();
      kit.box(pen, left, at.wall - 14, wide, 14, "rgba(255, 250, 230, 0.8)");
    });
    pen.lineWidth = 9;
    pen.strokeStyle = "#ffffff";
    pen.strokeRect(left - 7, top - 7, wide + 14, at.wall - top + 14);
    pen.lineWidth = 3;
    pen.strokeStyle = PLUM;
    pen.beginPath();
    pen.moveTo(left - 12, at.wall); pen.lineTo(left - 12, top - 12); pen.lineTo(right + 12, top - 12); pen.lineTo(right + 12, at.wall);
    pen.stroke();
    const deep = at.up ? 34 : 46, leaf = [right + 2, top + 2, right + deep, top - 6, right + deep, at.wall + 16, right + 2, at.wall];      // the door itself, swung open
    kit.toy(pen, () => kit.polygon(pen, leaf), "#17706a", 4, PLUM, () => {
      kit.box(pen, right + 10, top + 18, deep - 18, at.high * 0.3, "#bfe3ea");
      kit.box(pen, right + deep - 8, top - 10, 8, at.high, "rgba(43, 27, 51, 0.2)");
    });
    kit.inked(pen, () => kit.roundBox(pen, right - 8, at.wall + 6, 40, 15, 7), "#f2b134", 3.5, PLUM);
    kit.inked(pen, () => kit.oval(pen, right - 6, at.wall + 13.5, 5, 7.5), "#ffd98a", 3, PLUM);
  }

  // A wide picture has room for a plant and a shelf.
  function paintCorner(pen, at) {
    const x = at.door[1] + 150, y = at.wall + 8;
    for (const [dx, dy, turn] of [[-20, -96, -0.7], [18, -104, 0.6], [-34, -66, -1.1], [34, -72, 1.1], [0, -120, 0]]) {
      pen.save();
      pen.translate(x + dx * 0.4, y - 40);
      pen.rotate(turn);
      kit.inked(pen, () => { pen.moveTo(0, 0); pen.quadraticCurveTo(26, dy * 0.5, 0, dy); pen.quadraticCurveTo(-26, dy * 0.5, 0, 0); }, "#5C8A6B", 3.5, PLUM);
      pen.restore();
    }
    kit.inked(pen, () => kit.polygon(pen, [x - 28, y - 46, x + 28, y - 46, x + 20, y, x - 20, y]), "#e4572e", 4, PLUM);
  }

  // A second, warmer sun for the quiet moment.
  function paintSun(pen, box) {
    const at = places(box);
    sunOnFloor(pen, at, 0.42);
    kit.glow(pen, at.middle, at.near - 6, 128 * at.big * 0.8, SUN, 0.8);
  }

  // Darker at the edges, clear around her and around the mat.
  function paintDusk(pen, box) {
    const at = places(box), y = (at.front + at.near) / 2 - 30, far = Math.hypot(box.wide / 2, box.tall / 2), light = pen.createRadialGradient(at.middle, y, far * 0.3, at.middle, y, far);
    light.addColorStop(0, "rgba(43, 27, 51, 0)");
    light.addColorStop(0.55, "rgba(43, 27, 51, 0.34)");
    light.addColorStop(1, "rgba(43, 27, 51, 0.62)");
    pen.fillStyle = light;
    pen.fillRect(box.left, box.top, box.wide, box.tall);
  }


  // ==========================================================
  //  THE CHAPTER
  // ==========================================================

  addRoom("handoverMat", { chapter: "handover", name: "The Empty Mat", music: "studio", place: "studio", quiet: true, start, beats: matBeats, step, draw });
  addRoom("handoverYou", { chapter: "handover", name: "The Empty Mat", music: "studio", place: "studio", quiet: true, start: startYou, beats: youBeats, step, draw });

  // You are on your mat in the middle. She stands at one side of you, and Xochi shines at the other.
  function drawAfter(brush, wide, tall, t) {
    const floor = tall - 24, x = wide / 2;
    kit.glow(brush, x + 112, floor - 30, 120, SUN, 0.9);
    drawFounder(brush, "mascot", "happy", x + 112, floor + 2, 0.62, t);
    drawPerson(brush, "margarita", "stand", x - 112, floor - 4, t, { size: 0.95 });
    drawMat(brush, x, floor - 3, 1.05, matColor("you"), 1);
    if (heroNow().id !== "margarita") drawPerson(brush, "you", "sit", x, floor - 3, t, { size: 1.05 });
  }

  // Cream paper, your mat on it, and your light. Nothing else.
  function drawPartTwo(brush, wide, tall, t) {
    const x = wide / 2, y = tall * 0.7, size = Math.min(2.2, tall / 180), look = Me.people()[Story.mySlot()];       // the person you made in the mirror
    kit.box(brush, 0, 0, wide, tall, CREAM);
    kit.glow(brush, x, y - 6, 120, SUN, 0.75);
    drawMat(brush, x, y, size, look ? Me.matColor(look) : matColor("you"), 1);
    drawYourLight(brush, x, y - 48 * size, t + 1, t, 0.7 * size);
  }

  // The small picture on the string of lamps: one mat in the sun.
  function drawLamp(brush, wide, tall) {
    const floor = tall * 0.5, x = wide / 2, size = Math.min(wide / 110, tall / 80);
    kit.box(brush, 0, 0, wide, tall, DAY.wall);
    kit.box(brush, 0, floor, wide, tall - floor, "#a2abb4");
    kit.inked(brush, () => brush.rect(x + wide * 0.1, tall * 0.1, wide * 0.2, floor - tall * 0.1), "#fff3cf", 3, PLUM);
    brush.fillStyle = "rgba(255, 238, 185, 0.75)";
    brush.beginPath();
    kit.polygon(brush, [x + wide * 0.1, floor, x + wide * 0.3, floor, x + 48 * size, tall * 0.94, x - 48 * size, tall * 0.94]);
    brush.fill();
    drawMat(brush, x, tall * 0.76, size, CREAM, 1);
  }

  addChapter({
    id: "handover", name: "The Empty Mat", year: "August 2025", theme: "studio", style: "yoga", seed: 5400, green: "window", picture: drawLamp,
    // You closed the game in the mirror? Then the mirror opens again, and you do not have to wait through the room a second time.
    begin: () => boxes.story.lamp === "handover" && boxes.story.stepName === "maker:" ? "handoverMirror" : "",
    steps: [
      ["room", "handoverMat"],
      ["mark", "handoverMirror"], ["maker", { title: "Who are you?", last: "" }],
      ["mark", "handoverSeat"], ["room", "handoverYou"],
      ["pages", () => { fetchMe(); return [{ words: HER.stillYourLight, light: 1, hush: 0, crowd: 0, xochi: false, draw: drawAfter, close: 292, button: "Next" }]; }],
      ["card", { quiet: true, big: "Part Two: You.", small: "Training costs no coins. Every student so far got a full scholarship.", draw: drawPartTwo }]
    ]
  });
})();
