// ============================================================
//  FALL 2025, beat 3: THE WHOLE CART.
//  26th Street, an afternoon in October. Doña Meche can not go
//  home until her pot is empty. So the neighbors empty it.
//
//  In this file:  1. numbers    2. where things stand
//                 3. two hands  4. the beats
//                 5. drawing    6. the painted street
//
//  Try this: change ENOUGH, or give the bikes other places.
// ============================================================

(function () {
  const kit = Art.kit;
  const { inked, toy, roundBox, circle, oval, polygon, box, line, hash, pick, mix, lighter, darker } = kit;

  // ==========================================================
  //  1. NUMBERS TO PLAY WITH
  // ==========================================================

  const COINS_A_TAP = 5;             // one tap on the pot gives this many coins
  const MOST_GIVEN = 50;             // and never more than this, so nobody empties their savings by tapping fast
  const ENOUGH = 3.2;                // you choose how much: this many quiet seconds, and the bikes come
  const FLIGHT = 0.55;               // seconds a coin or a bag is in the air
  const ROLL_IN = 1.8;               // seconds a bike needs from the edge of the picture to its place
  const HELPERS = 3;                 // seconds until Don Beto and the last rider have put their bikes away
  const WALKS_HOME = 125;            // steps in one second. When the cart goes home, the mail carrier walks the two kids home
  const GRAY_AIR = { start: 0.45, bell: 0.05, gift: 0.025 };                      // how gray the street is, and what makes it lighter
  const BEADS = ["#ff8f6b", "#ffd23f", "#7fd8a4", "#6fc3e8", "#e58fc4"];           // your tune in the air: one color for each pitch, low to high

  // Neighbors on bikes. Places are parts of the picture: x, and steps up from the bottom. from is the side they come from.
  const RIDERS = [
    { who: "beto",                    bike: "#2f9c95", wide: [0.79, 74], tall: [0.62, 184], from: 1 },
    { who: People.make(5941, "street"), bike: "#4c86c6", wide: [0.13, 78], tall: [0.45, 84],  from: -1 },
    { who: People.make(5942, "street"), bike: "#17b890", wide: [0.88, 34], tall: [0.88, 176], from: 1 },
    { who: People.make(5943, "street"), bike: "#f2b134", wide: [0.06, 34], tall: [0.36, 190], from: -1 },
    { who: People.make(5972, "street"), bike: "#7a5bb0", wide: [0.94, 84], tall: [0.66, 78],  from: 1 },
    { who: "cyclist",                 bike: "#e4572e", wide: [0.7, 28],  tall: [0.87, 72],  from: 1 }
  ];
  const WAVES = [1, 3, 5, 6];                                                     // so many have come: one, three, five. And then one more, who is late

  // Who gets the food. The kids are never alone: the whole street is full of grown-ups.
  const GUESTS = {
    mail:    { wide: [0.09, 66], tall: [0.56, 74] },
    kids:    { wide: [0.19, 28], tall: [0.82, 54] },
    painter: { wide: [0.93, 40], tall: [0.89, 206] },
    window:  {}
  };
  const LOOKS = {
    mail:    { ...People.make(5945, "street", "shoes"), hairdo: "cap", top: "#5b8fc9", bottom: "#33415e", cut: "shorts", glasses: true },
    painter: { ...People.make(5947, "street", "shoes"), hairdo: "cap", top: "#f4efe6", bottom: "#dcd5c8", cut: "pants" },
    kidOne:  { ...People.make(5948, "street", "shoes"), hairdo: "braids", top: "#f2b134", size: 0.62, head: 1.28 },
    kidTwo:  { ...People.make(5949, "street", "shoes"), hairdo: "curls", top: "#d9567a", size: 0.54, head: 1.34 },
    window:  { ...People.make(5951, "street", "shoes"), hairdo: "bun", hair: "#b9b4b8", top: "#8a4f7d" },
    inside:  { ...People.make(5952, "street", "shoes"), hairdo: "long", top: "#c8443c" }
  };


  // ==========================================================
  //  2. WHERE THINGS STAND
  //  We ask every time, because a phone can turn.
  //  The street is two pictures long. The second one is two doors down.
  // ==========================================================

  function places(room) {
    const { wide, bottom, upright: tall } = room.box, small = wide < 1000 && !tall, wall = bottom - (tall ? 400 : 150);
    const door = wide * (tall ? 1.44 : 1.38), doorTall = tall ? 232 : 186;
    const at = {
      tall, small, wide, bottom, wall, curb: wall + (tall ? 128 : 54), size: tall ? 1.22 : small ? 0.95 : 1.12,
      cart: { x: wide * (tall ? 0.63 : small ? 0.6 : 0.57), y: bottom - (tall ? 318 : 88), size: tall ? 1.6 : small ? 1.05 : 1.3 },
      you: { x: wide * (tall ? 0.17 : 0.3), y: bottom - (tall ? 60 : 28), size: tall ? 1.75 : small ? 1.4 : 1.55, end: wide * (tall ? 0.27 : 0.6) },
      crate: { x: wide * (tall ? 0.38 : small ? 0.42 : 0.4), y: bottom - (tall ? 44 : 24) },
      far: wide * (tall ? 0.8 : 0.62),                                            // how far the picture slides while you walk
      door: { x: door, wide: tall ? 108 : 88, tall: doorTall },
      upstairs: { x: wide * (tall ? 0.17 : 0.2), y: wall - (tall ? 300 : 214), wide: tall ? 82 : 74, tall: tall ? 108 : 92 },
      window: tall ? { x: door, y: wall - 336, wide: 104, tall: 112 } : { x: door + (small ? 112 : 128), y: wall - 126, wide: 92, tall: 104 }
    };
    at.boss = { x: at.cart.x - 108 * at.cart.size, y: at.cart.y + 2 };            // she holds the handle, and she is the boss
    at.pot = { x: at.cart.x - 15 * at.cart.size, y: at.cart.y - 82 * at.cart.size };
    at.knob = { x: at.door.x + at.door.wide * 0.33, y: wall - doorTall * 0.44 };
    at.shift = room.my.way * at.far;                                              // how far it slid already
    at.youNow = at.you.x + room.my.way * (at.you.end + at.far - at.you.x);
    return at;
  }

  const spotFor = (place, at) => { const [part, up] = at.tall ? place.tall : place.wide; return { x: at.wide * part, y: at.bottom - up }; };
  const ease = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const since = (room, when) => when === null || when === undefined ? -1 : room.time - when;      // seconds since something happened, or -1
  const isInside = (at, x) => x > 40 && x < at.wide - 40;                         // in the picture, and not still on the way

  // A neighbor on a bike: rolls in fast and brakes, stands next to the cart, and later rolls away.
  function riderNow(room, at, i) {
    const { my } = room, rider = RIDERS[i], stop = spotFor(rider, at), dir = -rider.from;
    const left = (1 - Math.max(0, Math.min(1, since(room, my.came[i]) / ROLL_IN))) ** 2, far = (rider.from > 0 ? at.wide - stop.x : stop.x) + 70;
    const going = my.ridesOff === null ? 0 : Math.max(0, since(room, my.ridesOff) - i * 0.22), away = going * going * 190;
    return { x: stop.x + rider.from * left * far + dir * away, y: stop.y, size: at.size, dir, rolling: left > 0.02 || going > 0 };
  }

  // Somebody on foot walks in from the nearer side, and later goes home to the left.
  function guestNow(room, at, name) {
    const stop = spotFor(GUESTS[name], at), left = stop.x < at.wide / 2, part = ease(since(room, room.my.guests) / 1.6), way = wayHome(room, at, name);
    return { x: stop.x + (left ? -1 : 1) * (1 - part) * at.wide * 0.5 - way, y: stop.y, walking: part < 0.98 || way > 0, dir: left && !way ? 1 : -1 };
  }
  // The cart goes home, and the kids go home, too. The mail carrier waits until they are next to him. Then he walks with them.
  function wayHome(room, at, name) {
    if (name === "painter") return 0;
    const apart = spotFor(GUESTS.kids, at).x - spotFor(GUESTS.mail, at).x - 56, waits = name === "mail" ? apart / WALKS_HOME : 0;
    return Math.max(0, since(room, room.my.homeward) - 0.8 - waits) * WALKS_HOME;
  }

  // Where a flying thing starts or lands. Only names are remembered, so it still lands right after the phone turned.
  function whereIs(name, room, at) {
    const { boss, you } = at, k = at.cart.size;
    if (name === "purse") return { x: at.youNow + 16, y: you.y - 46 * you.size };
    if (name === "hands") { const hand = handSpot("you", "handOut", at.youNow, you.y, { size: you.size }); return { x: hand.x, y: hand.y }; }
    if (name === "apron") return { x: boss.x, y: boss.y - 44 * k };
    if (name === "pot") return { x: at.pot.x, y: at.pot.y - 26 * k };
    if (name === "crate") return { x: at.crate.x, y: at.crate.y - 44 };
    if (name === "knob") return at.knob;
    if (name === "window") return { x: at.upstairs.x, y: at.upstairs.y + 26 };
    if (name.startsWith("bike")) return basketOf(riderNow(room, at, Number(name[4])));
    const guest = guestNow(room, at, name);
    return { x: guest.x + 14, y: guest.y - 46 * at.size };
  }
  const basketOf = ({ x, y, size, dir }) => ({ x: x + dir * 34 * size, y: y - 52 * size });

  function fly(room, what, from, to, wait = 0) { room.my.flying.push({ what, from, to, at: room.time + wait }); }


  // ==========================================================
  //  3. TWO HANDS THAT ONLY THE FALL HAS
  // ==========================================================

  // ---------- chip in ----------
  // Every tap on the pot is one bag. You stop when you like: a few quiet seconds, and the story goes on.
  addHand("fallChipIn", {
    shows: () => SHOW_TAP,
    tap(room, beat, x, y) { if (room.spotAt(x, y)) this.chip(room); else room.miss(); },
    key(room, beat, name) { if (name === "jump") this.chip(room); },
    chip(room) {
      const { my } = room;
      if (my.chips * COINS_A_TAP >= MOST_GIVEN) return room.done();
      my.chips++;
      my.lastChip = room.time;
      my.pile = Math.min(4, my.pile + 1);
      my.wants = Math.max(0.62, my.wants - 0.04);
      this.pay(room);
      fly(room, "bag", "pot", "crate", 0.15);
      Sound.play("coin");
    },
    // Did you play this part before? Then the coins from that day count, too. So the purse never loses more than MOST_GIVEN,
    // and a tap still fills a bag. Nobody ever shows you this number.
    pay(room) {
      const { my } = room, saved = boxes.fall.chipped, given = Number.isFinite(saved) ? Math.max(0, saved) : 0;
      if (given + COINS_A_TAP > MOST_GIVEN) return;
      if (payCoins(COINS_A_TAP)) {
        boxes.fall.chipped = given + COINS_A_TAP;
        keepBox("fall");
        for (let i = 0; i < COINS_A_TAP; i++) fly(room, "coin", "purse", "apron", i * 0.06);
      } else if (!my.noCoins) {
        my.noCoins = true;
        room.say("No coins? Then carry the bags!");
      }
    },
    // You wait a little, or you gave all you can? Then Don Beto is on his way already. You wait longer? Then the next beat comes.
    step(room) {
      const { my } = room, quiet = my.chips ? room.time - my.lastChip : 0;
      if (quiet > ENOUGH / 2 || my.chips * COINS_A_TAP >= MOST_GIVEN) call(room, WAVES[0]);
      if (quiet > ENOUGH) room.done();
    },
    play(room) { const [pot] = room.spots(); return [["tap", pot.x, pot.y], ["wait", 0.2], ["tap", pot.x, pot.y], ["wait", ENOUGH + 0.3]]; }
  });

  // ---------- give ----------
  // One pile, several places. Slide a thing over, or tap the pile and then the place. A place that got something is gone.
  // The first spot always glows, so the spots of this hand come from give.spots() below.
  // beat.each(room, id) hears who got it. my.picked: is something in your hand? my.aim: which place glows for the keys.
  addHand("fallGive", {
    start(room) { Object.assign(room.my, { picked: false, pickedBy: null, aim: 0 }); },
    end(room) { room.my.picked = false; },
    step(room) { this.isPicked = room.my.picked; },
    shows(now, beat, way) { return this.isPicked ? SHOW_TAP : showSlide(["jump"], ...way, 1); },
    down(room, beat, x, y) {
      const spot = room.spotAt(x, y);
      if (spot && spot.id === "from") Object.assign(room.my, { picked: true, pickedBy: room.finger.id });
    },
    up(room, beat, x, y) { if (room.my.picked) this.drop(room, beat, x, y); else room.miss(); },
    tap(room, beat, x, y) {
      const spot = room.spotAt(x, y);
      if (spot && spot.id !== "from") return this.give(room, beat, spot.id);       // somebody taps the person first? That is clear enough
      room.my.pickedBy = null;
      if (!spot) room.miss();
    },
    key(room, beat, name) {
      const { my } = room, open = this.open(room);
      if (name === "jump" && my.picked) return this.give(room, beat, open[0].id);
      if (name === "left" || name === "right") my.aim += name === "right" ? 1 : open.length - 1;
      my.picked = true;
      my.pickedBy = null;
    },
    open: room => room.spots().filter(spot => spot.id !== "from"),
    // Close is good enough. Not close? Then it stays in your hand, nothing is lost.
    drop(room, beat, x, y) {
      const near = this.open(room).map(spot => ({ spot, away: Math.hypot(spot.x - x, spot.y - y) - spot.size })).sort((a, b) => a.away - b.away)[0];
      room.my.pickedBy = null;
      if (near && near.away < near.spot.size * 0.7) this.give(room, beat, near.spot.id); else room.miss();
    },
    hand(room, beat, id) {
      Object.assign(room.my, { picked: false, aim: 0 });
      room.my.got[id] = room.time;
      if (beat.each) beat.each(room, id);
    },
    give(room, beat, id) { this.hand(room, beat, id); if (!this.open(room).length) room.done(); },
    // Nobody touched it? Then the things go over by themselves, one after the other.
    helped(room) { this.many = this.open(room).length; },
    together(room, beat, part) {
      const open = this.open(room);
      if (open.length && part > 1 - open.length / (this.many + 1)) this.hand(room, beat, open[0].id);
    },
    play(room) { const [from, to] = room.spots(); return [["tap", from.x, from.y], ["wait", 0.25], ["tap", to.x, to.y]]; },
    spots: giveSpots, inHand                                                      // fall-rights.js slides chairs, mats and cards the same way
  });

  // The pile first. With something in your hand, the place you aim at comes first, because the first one glows.
  function giveSpots(room, from, places) {
    const open = places.filter(place => room.my.got[place.id] === undefined), start = open.length ? room.my.aim % open.length : 0;
    const turned = [...open.slice(start), ...open.slice(0, start)];
    return room.my.picked ? [...turned, from] : [from, ...turned];
  }
  // Where the thing in your hand is: under the finger, or up in the air above the pile.
  function inHand(room, from) {
    const { my, finger } = room;
    return finger && my.pickedBy !== null && finger.id === my.pickedBy ? { x: finger.x, y: finger.y } : { x: from.x, y: from.y - 34 + Math.sin(room.time * 5) * 4 };
  }


  // ==========================================================
  //  4. THE BEATS
  // ==========================================================

  const potSpot = room => { const at = places(room); return [{ id: "pot", x: at.pot.x, y: at.pot.y, size: 40 * at.cart.size }]; };

  // The bells you can ring. A bike that is still on the way has no ring yet.
  function bikeSpots(room, riders) {
    const at = places(room), { came, rang } = room.my, list = [];
    for (const i of riders) {
      const { x, y, size, dir } = riderNow(room, at, i);
      if (came[i] === null || rang[i] !== null || !isInside(at, x)) continue;
      list.push({ id: "bike" + i, x: Math.max(46, Math.min(at.wide - 46, x + dir * 10)), y: y - 52 * size, size: 44 });
    }
    return list;
  }
  // A key was faster than the first bike? Then it rings the one that comes next.
  function whichBike(room, id) {
    const { came, rang } = room.my;
    return id === "anywhere" ? came.findIndex((when, i) => when !== null && rang[i] === null) : Number(id[4]);
  }

  const guestSpots = room => {
    const at = places(room), from = { id: "from", x: at.crate.x, y: at.crate.y - 44, size: 46 };
    return giveSpots(room, from, Object.keys(GUESTS).map(id => ({ id, ...guestPlace(room, at, id), size: 46 })));
  };
  // Where they will stand, also while they still walk.
  function guestPlace(room, at, id) {
    if (id === "window") return whereIs(id, room, at);
    const stop = spotFor(GUESTS[id], at);
    return { x: stop.x, y: stop.y - 50 * at.size };
  }
  // Spots are places on the glass. The street slid away, so we take that off.
  const knobSpots = room => {
    const at = places(room), hands = whereIs("hands", room, at);
    return [{ id: "from", x: hands.x - at.shift, y: hands.y, size: 40 }, { id: "to", x: at.knob.x - at.shift, y: at.knob.y + 24, size: 50 }];
  };
  const youSpot = room => { const at = places(room); return [{ id: "you", x: at.youNow - at.shift, y: at.you.y - 50 * at.you.size, size: 62 }]; };

  function call(room, howMany) {
    const { came } = room.my;
    for (let i = 0; i < howMany; i++) if (came[i] === null) came[i] = room.time + (i % 2) * 0.35;
  }

  function ringBell(room, i) {
    const { my } = room;
    my.rang[i] = room.time;
    my.grayTo -= GRAY_AIR.bell;
    my.wants = Math.max(0.1, my.wants - 0.09);
    fly(room, "bag", "pot", "bike" + i);
  }

  // The gift for the kids. She looks at you, too.
  function takeTwo(room) {
    room.say("Take two, mi cielo.", "meche");
    fly(room, "tamal", "apron", "purse");
    fly(room, "tamal", "apron", "purse", 0.2);
  }

  function goHome(room) { if (room.my.homeward === null) { room.my.homeward = room.time; Sound.play("cartBell"); } }

  // Your tune is over, and somebody turns on the light.
  function lightUp(room) {
    Object.assign(room.my, { lit: room.time, grayTo: 0 });
    Sound.play("tick");
    room.say("Doña Meche cooked it. You carried it.");
  }

  const beats = [
    { say: "Doña Meche can't go home until the pot is empty. And today, the street is empty." },

    { hand: "fallChipIn", spots: potSpot, say: "Tap the pot. Let's buy all of it!",
      start: room => { room.my.lid = 1; Sound.play("lid"); },
      done: room => { room.my.wants = 0.62; } },

    { hand: "tap", times: 5, spots: room => bikeSpots(room, [0, 1, 2, 3, 4]), sound: "bikeRing", say: "Tap a bell.",
      start: room => call(room, WAVES[0]),
      each(room, id) {
        ringBell(room, whichBike(room, id));
        const rang = room.my.rang.filter(when => when !== null).length;
        call(room, WAVES[rang > 3 ? 3 : rang > 2 ? 2 : 1]);
        if (rang === 1) room.say("Ring ring! Neighbors came on bikes.");
      },
      done: room => { call(room, WAVES[2]); for (let i = 0; i < 5; i++) if (room.my.rang[i] === null) ringBell(room, i); } },

    { hand: "tap", spots: room => bikeSpots(room, [5]), sound: "bikeRing", say: "She rode a long way. For tamales, and for neighbors.",
      start: room => call(room, WAVES[3]),
      done: room => { if (room.my.rang[5] === null) ringBell(room, 5); } },
    { who: "meche", say: "You're lost. Take two.",
      start: room => { room.my.mapTurns = room.time; fly(room, "bag", "pot", "bike5", 0.6); } },

    { hand: "fallGive", spots: guestSpots, say: "Nobody needs that many tamales. So give them away!",
      start: room => { Object.assign(room.my, { ridesOff: room.time, guests: room.time, pile: 4, got: {}, wants: 0.1 }); },
      each(room, id) {
        const { my } = room, howMany = Object.keys(my.got).length;
        my.pile = 4 - howMany;
        my.grayTo -= GRAY_AIR.gift;
        Sound.play("paper");
        if (howMany === 2) takeTwo(room);
      },
      done(room) {
        for (const id in GUESTS) room.my.got[id] ??= room.time;
        Object.assign(room.my, { pile: 0, grayTo: 0.05 });
      } },

    { who: "meche", say: "My mat misses me.", start: room => { room.my.ghost = room.time; }, done: room => { room.my.ghost = null; } },
    { who: "meche", say: "Sold out at four. I'm cooking for MY house tonight.",
      start: room => { Object.assign(room.my, { empty: room.time, wants: 0, full: 0 }); Sound.play("lid"); } },
    { who: "meche", say: "For the ones inside.",
      start(room) {
        Object.assign(room.my, { lid: 0, last: "hands" });
        fly(room, "bag", "apron", "hands", 0.3);
        Sound.play("paper");
        room.later(2.2, () => goHome(room));
      },
      done: goHome },

    { hand: "walk", showsHow: true, to: 1, seconds: 7, say: "Walk two doors down.", done: room => { room.my.wayTo = 1; } },
    { hand: "drag", spots: knobSpots, say: "Slide to hang it up.", start: room => { room.my.way = room.my.wayTo = 1; },
      done: room => { room.my.last = "knob"; Sound.play("paper"); } },
    { hand: "tap", spots: youSpot, sound: null, say: "Tap to play your tune." },
    { slow: true, seconds: 10.5,
      start(room) {
        const tune = boxes.fall.tune.length >= 3 ? boxes.fall.tune : READY_TUNE, hello = room.tune(tune);
        const tuneLong = Math.min(3.5, Math.max(1.5, hello.seconds));
        Object.assign(room.my, { tune, tuneLong, playing: room.time });
        room.later(tuneLong + 0.5, () => lightUp(room));
      },
      done: room => { room.my.lit = room.my.lit ?? room.time; } }
  ];

  // null means: this did not happen yet. Later it is the second when it happened.
  function start() {
    return {
      way: 0, wayTo: 0,                                                           // how far you walked: what you see, and where it goes
      gray: GRAY_AIR.start, grayTo: GRAY_AIR.start,
      full: 1, wants: 1, lid: 0, lidNow: 0,                                       // the pot: full is what you see, wants is where it goes
      chips: 0, lastChip: -9, noCoins: false,
      came: Array(6).fill(null), rang: Array(6).fill(null), mapTurns: null, ridesOff: null,                     // the bikes
      guests: null, got: {}, pile: 0, picked: false, pickedBy: null, aim: 0,                                    // giving things away
      ghost: null, empty: null, last: "", homeward: null, away: 0,                                              // Doña Meche goes home
      tune: null, playing: null, tuneLong: 0, lit: null, flying: []
    };
  }

  function step(room, dt) {
    const { my } = room;
    my.gray += (my.grayTo - my.gray) * Math.min(1, dt * 1.3);
    my.full += (my.wants - my.full) * Math.min(1, dt * 2);
    my.lidNow += (my.lid - my.lidNow) * Math.min(1, dt * 6);
    if (room.beat.hand === "walk") {
      if (room.beatTime > 30) room.walked = Math.min(1, room.walked + dt / 20);     // still not there? Then you get a little help
      my.wayTo = Math.max(my.wayTo, room.walked);
    }
    my.way += Math.max(-dt, Math.min(dt * 0.6, my.wayTo - my.way));
    // They go ahead of you, and you see them for a while.
    if (my.homeward !== null) my.away += dt * (my.wayTo === 1 ? 600 : 100 + since(room, my.homeward) * 24);
    my.flying = my.flying.filter(one => room.time - one.at < FLIGHT);
  }


  // ==========================================================
  //  5. DRAWING
  // ==========================================================

  function draw(brush, room, t) {
    const { my } = room, at = places(room);
    brush.save();
    brush.translate(-at.shift, 0);
    if (at.shift < at.wide) room.painted(brush, "street", (pen, box) => paintStreet(pen, box, false));
    if (at.shift > 0) {                                                           // two doors down
      brush.save();
      brush.translate(at.wide, 0);
      room.painted(brush, "doors", (pen, box) => paintStreet(pen, box, true));
      brush.restore();
    }
    drawAir(brush, room, at);
    drawUpstairs(brush, room, at, t);
    if (at.shift > 0) drawLastWindow(brush, room, at, t);
    drawEverybody(brush, room, at, t);
    drawYou(brush, room, at, t);
    for (const one of my.flying) drawFlying(brush, room, at, one, t);
    if (my.playing !== null) drawTune(brush, room, at);
    brush.restore();
  }

  // The gray quiet. It lies over the street, never over the people. When you walk on, the evening comes.
  function drawAir(brush, room, at) {
    const { left, top, wide, tall } = room.box;
    if (room.my.gray > 0.01) box(brush, left + at.shift, top, wide, tall, "rgba(92, 92, 118, " + room.my.gray * 0.72 + ")");
    if (room.my.way > 0) box(brush, left + at.shift, top, wide, tall, "rgba(88, 52, 112, " + room.my.way * 0.24 + ")");
  }

  // The sun is low on the right, so every shadow is long and points left.
  function shade(brush, x, y, wide, long) {
    brush.beginPath();
    polygon(brush, [x - wide / 2, y - 3, x + wide / 2, y - 3, x + wide / 2 - long, y + 13, x - wide / 2 - long, y + 13]);
    brush.fillStyle = "rgba(43, 27, 51, 0.22)";
    brush.fill();
  }

  function person(brush, who, pose, x, y, t, size, more) {
    shade(brush, x, y, 26 * size, 90 * size);
    drawPerson(brush, who, pose, x, y, t, { size, ...more });
  }

  // From the back to the front, so nobody stands in front of somebody who is closer.
  function drawEverybody(brush, room, at, t) {
    const { my } = room, list = [], add = (y, paint) => list.push({ y, paint });
    if (my.homeward === null) add(at.cart.y, () => drawCartAndBoss(brush, room, at, t)); else addWayHome(brush, room, at, add, t);
    for (let i = 0; i < 6; i++) if (my.came[i] !== null) addRider(brush, room, at, i, add, t);
    if (my.guests !== null) addGuests(brush, room, at, add, t);
    if (my.homeward === null && since(room, my.guests) > HELPERS) addHelpers(brush, room, at, add, t);
    if (my.pile > 0 || my.guests !== null) add(at.crate.y, () => drawCrate(brush, room, at));
    list.sort((a, b) => a.y - b.y).forEach(one => one.paint());
  }

  // ---------- the cart, and its boss ----------

  function bossDoes(room) {
    const { my } = room, sold = since(room, my.empty);
    if (sold >= 0 && sold < 2) return ["cheer", ""];
    if (my.last === "hands" || room.time - my.lastChip < 0.7) return ["handOut", ""];
    if (my.ghost !== null) return ["lean", "spoon"];
    return room.voice && room.voice.who === "meche" ? ["talk", "spoon"] : ["hold", "spoon"];
  }

  const umbrellaOf = room => room.my.empty === null ? 1 : 1 - ease((since(room, room.my.empty) - 1.6) / 1.4);

  function drawCartAndBoss(brush, room, at, t) {
    const { my } = room, { cart, boss } = at, [pose, holds] = bossDoes(room), size = cart.size;
    shade(brush, cart.x, cart.y, 130 * size, 120 * size);
    if (my.full > 0.05 && my.lidNow > 0.2) drawHeap(brush, at.pot.x, at.pot.y - 16 * size, size, my.full);
    drawCart(brush, cart.x, cart.y, t, { size, lid: my.lidNow, umbrella: umbrellaOf(room), steam: my.full > 0.05 ? 1 : 0, empty: my.empty !== null });
    person(brush, "meche", pose, boss.x, boss.y, t, size, { flip: true, holds });
  }

  const HEAP = [[-11, 27], [11, 27], [-21, 16], [0, 18], [21, 16]];                // to the side, and how high: from the back to the front

  // The tamales that stand higher than the pot. The pile gets lower while the neighbors buy.
  function drawHeap(brush, x, y, size, full) {
    for (const [side, up] of HEAP) drawHusk(brush, x + side * size, y + (6 - full * up) * size, size, side * 0.012);
  }

  // Everybody walks her home: Don Beto pushes, she walks next to him, and the last rider comes along.
  function addWayHome(brush, room, at, add, t) {
    const { cart } = at, size = cart.size, away = room.my.away + room.my.way * at.wide * 0.5, x = cart.x - 121 * size + away, y = cart.y;
    if (x - at.shift > at.wide + 160) return;
    add(y, () => {
      shade(brush, cart.x + away, y, 130 * size, 120 * size);
      person(brush, "beto", "pushCart", x, y, t, size, { cart: { umbrella: 0, steam: 0, empty: true } });
    });
    add(y + 12, () => person(brush, "meche", "walk", x - 34 * size, y + 14, t, size));
    add(y - 6, () => {
      person(brush, "cyclist", "walk", x - 92 * size, y - 6, t + 1, size);
      drawMapAt(brush, x - 74 * size, y - 50 * size, size * 0.9, 0.1);
    });
  }

  // ---------- food ----------

  // The round end of a tamal that looks out of the pot. From far away a simple shape is easier to see.
  function drawHusk(brush, x, y, size, turn) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -10, -15, 20, 36, 9), "#f7e4b0", 3);
    line(brush, -3, -8, -3, 4, 2, "#d9b86c");
    inked(brush, () => roundBox(brush, -10.5, -3, 21, 5, 2.5), "#e0457b", 2);
    brush.restore();
  }

  // A tamal in its corn husk. x, y is the middle.
  function drawTamal(brush, x, y, size, turn = 0) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => polygon(brush, [-9, -12, -13, -27, -2, -20, 3, -30, 7, -20, 14, -26, 9, -12]), "#e2c583", 3.5);
    inked(brush, () => roundBox(brush, -11, -16, 22, 36, 9), "#f5e2ae", 3.5);
    line(brush, 4, -4, 3, 14, 2, "#c9a45c");
    inked(brush, () => roundBox(brush, -12, -12, 24, 6, 3), "#e0457b", 2.5);
    brush.restore();
  }

  // A paper bag with a dozen. x, y is the middle of the bottom.
  function drawBag(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineJoin = "round";
    toy(brush, () => polygon(brush, [-20, -46, 20, -46, 23, 0, -23, 0]), "#d9a066", 4, kit.INK, () => {
      box(brush, 9, -46, 16, 48, "rgba(94, 53, 32, 0.24)");
      box(brush, -20, -46, 40, 5, "#efc08a");
    });
    inked(brush, () => polygon(brush, [-20, -58, -12, -53, -5, -59, 3, -53, 11, -59, 20, -54, 20, -44, -20, -44]), "#e8b47a", 3.5);      // the crinkled top
    drawFlower(brush, -3, -22, 9);
    brush.restore();
  }

  // Her stamp on every bag: a marigold.
  function drawFlower(brush, x, y, r) {
    brush.beginPath();
    for (let i = 0; i < 6; i++) circle(brush, x + Math.cos(i * 1.047) * r * 0.7, y + Math.sin(i * 1.047) * r * 0.7, r * 0.55);
    brush.fillStyle = "#f59a1b";
    brush.fill();
    brush.beginPath();
    circle(brush, x, y, r * 0.42);
    brush.fillStyle = "#b3541a";
    brush.fill();
  }

  // The bags that are yours to give, in a fruit crate next to you.
  function drawCrate(brush, room, at) {
    const { my } = room, { x, y } = at.crate, landing = my.flying.filter(one => one.to === "crate").length;
    const here = Math.max(0, my.pile - landing) - (my.picked ? 1 : 0);
    shade(brush, x, y, 80, 70);
    for (let i = here - 1; i >= 0; i--) {                                         // two bags below, and two on top of them
      const isTop = i > 1;
      drawBag(brush, x - 23 + (i % 2) * 44 + (isTop ? 4 : 0), y - 18 - (isTop ? 24 : 0), 0.8);
    }
    toy(brush, () => roundBox(brush, x - 46, y - 30, 92, 30, 4), "#c98a4b", 4, kit.INK, () => {
      box(brush, x - 46, y - 17, 92, 4, "#6e4426");
      box(brush, x - 46, y - 30, 92, 4, "#e6b27a");
    });
    if (my.picked) { const hand = inHand(room, { x, y: y - 44 }); drawBag(brush, hand.x, hand.y + 24, 0.9); }
  }

  function drawFlying(brush, room, at, one, t) {
    const part = (room.time - one.at) / FLIGHT;
    if (part < 0) return;
    const from = whereIs(one.from, room, at), to = whereIs(one.to, room, at), p = ease(part);
    const x = from.x + (to.x - from.x) * p, y = from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 90;
    if (one.what === "coin") Art.coin(brush, { x, y }, t);
    if (one.what === "bag") drawBag(brush, x, y + 22, 0.75);
    if (one.what === "tamal") drawTamal(brush, x, y, 0.8, p * 3);
  }

  // ---------- the bikes ----------

  function addRider(brush, room, at, i, add, t) {
    const { my } = room, bike = riderNow(room, at, i), rang = since(room, my.rang[i]);
    if (bike.x < -120 || bike.x > at.wide + 120) return;
    add(bike.y, () => {
      const { x, y, size, dir } = bike, basket = basketOf(bike);
      shade(brush, x, y, 90 * size, 70 * size);
      drawPerson(brush, RIDERS[i].who, "rideBike", x, y, t + i, { size, flip: dir < 0, bike: RIDERS[i].bike, still: !bike.rolling });
      if (rang > FLIGHT) drawBag(brush, basket.x, basket.y + 14 * size, 0.46 * size);
      if (i === 5) drawMapAt(brush, x + dir * 37 * size, y - 82 * size, size, mapTurn(room));
      if (rang >= 0 && rang < 0.9) drawRingRing(brush, x + dir * 24 * size, y - 62 * size, rang / 0.9);
    });
  }

  // Her map is upside down. After "You're lost" she turns it.
  const mapTurn = room => Math.PI * (1 - ease((since(room, room.my.mapTurns) - 0.6) / 0.8)) + 0.1;
  function drawMapAt(brush, x, y, size, turn) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.rotate(turn);
    toy(brush, () => polygon(brush, [-17, -11, -6, -14, 6, -11, 17, -14, 17, 11, 6, 14, -6, 11, -17, 14]), "#fff4e1", 3, kit.INK, () => {
      box(brush, -17, 3, 34, 4, "#8fc7e0");
      line(brush, -12, -10, 4, 12, 2, "#e4572e");
      line(brush, 6, -12, 12, 12, 2, "#c9b48a");
      kit.star(brush, 9, -5, 5, 4, 2, 0);
    });
    brush.restore();
  }

  // Three little arcs: ring ring!
  function drawRingRing(brush, x, y, part) {
    brush.save();
    brush.globalAlpha = 1 - part;
    brush.lineWidth = 5;
    brush.strokeStyle = "#ffd23f";
    for (let i = 0; i < 3; i++) for (const side of [0, Math.PI]) {
      brush.beginPath();
      brush.arc(x, y, 12 + i * 11 + part * 16, side - 0.6, side + 0.6);
      brush.stroke();
    }
    brush.restore();
  }

  // ---------- the people who eat ----------

  function addGuests(brush, room, at, add, t) {
    const { my } = room;
    for (const name of ["mail", "kids", "painter"]) {
      const now = guestNow(room, at, name), size = at.size, flip = now.dir < 0, got = since(room, my.got[name]);
      if (now.x < at.shift - 90 || my.way >= 1 && name !== "painter") continue;                                // they went home
      const pose = now.walking ? "walk" : got < 0 ? "wave" : got < 1.6 ? "cheer" : "hold", side = flip ? -1 : 1;
      add(now.y, () => {
        if (name === "kids") {
          person(brush, LOOKS.kidTwo, pose, now.x - 24 * size, now.y - 6, t + 0.4, size, { flip });
          person(brush, LOOKS.kidOne, pose, now.x + 20 * size, now.y, t, size, { flip });
        } else person(brush, LOOKS[name], pose, now.x, now.y, t, size, { flip });
        if (name === "mail") drawSatchel(brush, now.x, now.y, size, side);
        if (name === "painter") drawPaintSpots(brush, now.x, now.y, size);
        if (got > FLIGHT) drawBag(brush, now.x + (name === "kids" ? -2 : side * 19) * size, now.y - (name === "kids" ? 6 : 40) * size, 0.46 * size);
      });
    }
  }

  function drawSatchel(brush, x, y, size, side) {
    line(brush, x + side * 8 * size, y - 64 * size, x - side * 12 * size, y - 34 * size, 3.5 * size, "#6e4426");
    inked(brush, () => roundBox(brush, x - side * 16 * size - 12 * size, y - 40 * size, 24 * size, 18 * size, 4), "#a8683a", 3);
    box(brush, x - side * 16 * size - 7 * size, y - 44 * size, 13 * size, 6 * size, "#fff4e1");                                          // letters look out
  }

  // Where the paint is on him: how far to the side, how far up, the color, and how big.
  const PAINT_SPOTS = [
    [-7, -11, "#e4572e", 2.8], [7, -17, "#17b890", 2.4], [6, -5, "#f2b134", 2.6],
    [-8, -23, "#4c86c6", 2.2], [5, -28, "#d9567a", 2.6], [-3, -46, "#4c86c6", 2.4]
  ];
  function drawPaintSpots(brush, x, y, size) {
    for (const [dx, dy, color, r] of PAINT_SPOTS) {
      brush.beginPath();
      circle(brush, x + dx * size, y + dy * size, r * size);
      brush.fillStyle = color;
      brush.fill();
    }
  }

  // Don Beto and the last rider put their bikes away and come back. Doña Meche does not go home alone.
  function addHelpers(brush, room, at, add, t) {
    const back = ease((since(room, room.my.guests) - HELPERS) / 1.6), walks = back < 0.98, far = (1 - back) * at.wide * 0.4;
    const k = at.cart.size, size = k * 0.94;
    const beto = { x: Math.min(at.cart.x + 118 * k, at.wide - 40 * size) + far, y: at.cart.y - 2 };
    const lost = { x: at.boss.x - (at.tall ? 62 : 66) * k - far, y: at.cart.y - 8 };
    add(beto.y, () => person(brush, "beto", walks ? "walk" : "talk", beto.x, beto.y, t, size, { flip: true }));
    add(lost.y, () => {
      person(brush, "cyclist", walks ? "walk" : "stand", lost.x, lost.y, t + 1, size);
      drawMapAt(brush, lost.x + 16 * size, lost.y - 50 * size, size * 0.9, 0.1);
    });
  }

  // Somebody upstairs who does not come down today. A window and a hand are enough.
  function drawUpstairs(brush, room, at, t) {
    if (room.my.guests === null) return;
    const { x, y, wide, tall } = at.upstairs, open = ease((since(room, room.my.guests) - 0.5) / 0.8), got = since(room, room.my.got.window);
    drawOpenWindow(brush, x, y, wide, tall, open, () => {
      if (open > 0.3) drawPerson(brush, LOOKS.window, got < 0 ? "wave" : got < 1.6 ? "cheer" : "stand", x - 4, y + tall / 2 + 46 * at.size, t, { size: at.size });
    });
    if (got > FLIGHT) drawBag(brush, x + wide * 0.3, y + tall / 2, 0.55);
  }

  // x, y is the middle. Warm light, a dark frame, and whoever is inside.
  function drawOpenWindow(brush, x, y, wide, tall, light, inside) {
    if (light <= 0) return;
    brush.save();
    brush.globalAlpha = light;
    brush.beginPath();
    brush.rect(x - wide / 2, y - tall / 2, wide, tall);
    brush.fillStyle = "#ffd98a";
    brush.fill();
    brush.clip();
    box(brush, x - wide / 2, y - tall / 2, wide, tall * 0.3, "#ffe9b4");
    inside();
    brush.restore();
    brush.save();
    brush.globalAlpha = light;
    brush.beginPath();
    brush.rect(x - wide / 2, y - tall / 2, wide, tall);
    brush.lineWidth = 5;
    brush.strokeStyle = kit.INK;
    brush.stroke();
    inked(brush, () => roundBox(brush, x - wide / 2 - 8, y + tall / 2 - 3, wide + 16, 10, 3), "#efe2cb", 3.5);
    brush.restore();
  }

  // Two doors down. First it is dark. Then your tune goes up, and somebody turns on the light.
  function drawLastWindow(brush, room, at, t) {
    const { x, y, wide, tall } = at.window, light = ease(since(room, room.my.lit) / 0.9), size = at.size * 1.05;
    if (light > 0) kit.glow(brush, x, y, wide * 2.1, "255, 214, 130", light * 0.75);
    drawOpenWindow(brush, x, y, wide, tall, light, () => {
      drawPerson(brush, LOOKS.inside, "wave", x + 16, y + tall / 2 + 44 * size, t, { size, flip: true });
      drawPerson(brush, LOOKS.kidTwo, "wave", x - 24, y + tall / 2 + 16 * size, t + 0.5, { size });
    });
    if (room.my.last === "knob") drawBag(brush, at.knob.x, at.knob.y + 44, 0.85);
  }

  // ---------- you ----------

  function youDo(room) {
    const { my, beat } = room;
    if (room.beatNow === 0 && room.beatTime < 1.9) return "walk";
    if (beat.hand === "walk" && Math.abs(room.speed) > 0.05 || Math.abs(my.wayTo - my.way) > 0.01) return "walk";
    if (my.lit !== null || my.rang.some(when => since(room, when) >= 0 && since(room, when) < 0.8)) return "wave";
    return my.last === "hands" || room.time - my.lastChip < 0.5 ? "handOut" : "stand";
  }

  function drawYou(brush, room, at, t) {
    const { my } = room, { y, size } = at.you, comes = room.beatNow === 0 ? ease(room.beatTime / 1.9) : 1, x = at.youNow - (1 - comes) * at.wide * 0.4;
    const looksAway = since(room, my.ghost) > 0.5;                               // then she sees your empty back
    if (my.ghost !== null) drawMissingMat(brush, x, y, size, ease((since(room, my.ghost) - 0.5) / 0.8));
    const carries = my.last === "hands" && !my.flying.some(one => one.to === "hands"), pose = youDo(room), low = { x: x + 24 * size, y: y - 40 * size };
    person(brush, "you", pose, x, y, t, size, { flip: looksAway, whistle: true, hand: carries && pose === "walk" ? low : undefined });
    if (!carries) return;
    const hands = room.inHand ? { x: room.inHand.x + at.shift, y: room.inHand.y } : pose === "walk" ? low : whereIs("hands", room, at);
    drawBag(brush, hands.x, hands.y + 34, 0.95);
  }

  // Where a rolled mat would be. Doña Meche sees it, too.
  function drawMissingMat(brush, x, y, size, part) {
    if (part <= 0) return;
    brush.save();
    brush.globalAlpha = part * 0.9;
    brush.translate(x + 26 * size, y - 40 * size);
    brush.rotate(-0.12);
    brush.beginPath();
    roundBox(brush, -9 * size, -29 * size, 18 * size, 54 * size, 6 * size);
    brush.setLineDash([9, 8]);
    brush.lineWidth = 5;
    brush.strokeStyle = matColor("meche");
    brush.stroke();
    brush.restore();
  }

  // Your tune goes up to the window: a dot for a short note, a bar for a long one. So you see it with the sound off, too.
  function drawTune(brush, room, at) {
    const { my } = room, time = since(room, my.playing), each = my.tuneLong / my.tune.length;
    const from = { x: at.youNow + 20, y: at.you.y - 96 * at.you.size }, to = at.window;
    my.tune.forEach((note, i) => {
      const age = time - i * each, part = ease(age / 2.2), half = note.long ? 32 : 13;
      if (age < 0 || age > 2.2) return;
      const x = from.x + (to.x - from.x) * part, y = from.y + (to.y - from.y) * part - Math.sin(part * Math.PI) * 40 - note.pitch * 7;
      brush.globalAlpha = Math.min(1, (2.2 - age) * 2);
      inked(brush, () => roundBox(brush, x - half, y - 13, half * 2, 26, 13), BEADS[note.pitch % 5], 4.5);
      brush.globalAlpha = 1;
    });
  }


  // ==========================================================
  //  6. THE PAINTED STREET
  //  26th Street in October. It is painted once and then only copied.
  //  Far things have no outline, so the people in front are easy to see.
  // ==========================================================

  const STONE = "#efe2cb", GLASS = "#5d7385", GLASS_SKY = "#9dbfd4";

  function shape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  function paintStreet(pen, view, isSecond) {
    const at = places({ box: view, my: { way: 0 } }), k = at.tall ? 1.25 : 1;
    pen.lineJoin = pen.lineCap = "round";
    paintSky(pen, view, at);
    if (isSecond) paintDoorsDown(pen, view, at, k); else paintShops(pen, view, at, k);
    paintSidewalk(pen, view, at, k);
    paintLeaves(pen, view, at, isSecond ? 7 : 3);
    if (isSecond) paintDoorThings(pen, at, k); else paintTables(pen, at, k);
    // the low sun from the right
    const before = isSecond ? -view.wide : 0, sun = pen.createLinearGradient(before, 0, before + view.wide * 2, 0);      // one sun for both pictures
    sun.addColorStop(0, "rgba(255, 196, 96, 0.04)");
    sun.addColorStop(1, "rgba(255, 196, 96, 0.3)");
    pen.fillStyle = sun;
    pen.fillRect(view.left, view.top, view.wide, view.tall);
  }

  function paintSky(pen, view, at) {
    const sky = pen.createLinearGradient(0, view.top, 0, at.wall - 60);
    sky.addColorStop(0, "#7fb0d8");
    sky.addColorStop(0.55, "#c9cfc6");
    sky.addColorStop(1, "#ffc987");
    pen.fillStyle = sky;
    pen.fillRect(view.left, view.top, view.wide, view.tall);
    for (let i = 0; i < 6; i++) {
      const x = 110 + hash(i, 91) * (view.wide - 220), y = view.top + 60 + hash(i, 92) * (at.tall ? 170 : 60);
      shape(pen, "rgba(255, 246, 228, 0.6)", () => { oval(pen, x, y, 70, 7); oval(pen, x + 26, y - 7, 36, 8); });
    }
  }

  // ---------- walls ----------

  function paintBricks(pen, left, top, wide, tall, brick, seed, k) {
    const row = 9 * k;
    box(pen, left, top, wide, tall, brick);
    for (let y = top + row; y < top + tall; y += row) box(pen, left, y, wide, 1.3, lighter(brick, 0.13));
    for (let i = 0; i < wide * tall / (700 * k); i++) {                          // no two bricks are the same red
      const x = left + hash(i, seed + 20) * (wide - 18 * k), y = top + Math.floor(hash(i, seed + 21) * (tall / row - 1)) * row + 1.3;
      box(pen, x, y, 18 * k, row - 1.3, hash(i, 22) < 0.5 ? darker(brick, 0.09) : lighter(brick, 0.12));
    }
  }

  function paintCornice(pen, left, top, wide, color, k) {
    box(pen, left - 8, top - 8 * k, wide + 16, 9 * k, lighter(color, 0.3));
    box(pen, left - 5, top, wide + 10, 15 * k, color);
    for (let x = left + 4; x < left + wide - 8; x += 20 * k) box(pen, x, top + 2, 9 * k, 17 * k, lighter(color, 0.16));
    box(pen, left, top + 19 * k, wide, 7 * k, "rgba(43, 27, 51, 0.22)");
  }

  // A window with stone above and below. shut: the curtains are closed.
  function paintWindow(pen, x, y, wide, tall, shut, seed) {
    const left = x - wide / 2, top = y - tall / 2;
    box(pen, left - 7, top - 13, wide + 14, 12, STONE);
    box(pen, left, top, wide, tall, darker(GLASS, 0.25));
    box(pen, left, top, wide, tall * 0.44, mix(GLASS, GLASS_SKY, 0.5));
    if (shut) {
      const cloth = pick(["#e8d3ad", "#d8b9a0", "#c9c3b4"], seed, 3);
      box(pen, left, top, wide, tall, cloth);
      for (let i = 0; i < 6; i++) box(pen, left + wide * (i + 0.6) / 6, top, 3, tall, darker(cloth, 0.16));
      box(pen, left, top, wide, 8, darker(cloth, 0.28));
    } else {                                                                      // the sky in the glass
      const shine = [left + wide * 0.3, top, left + wide, top, left + wide, top + tall * 0.2, left + wide * 0.05, top + tall * 0.8, left, top + tall * 0.5];
      shape(pen, "rgba(255, 226, 150, 0.8)", () => polygon(pen, shine));
    }
    box(pen, left, y - 2, wide, 4, STONE);
    pen.strokeStyle = darker("#8a5a44", 0.35);
    pen.lineWidth = 3;
    pen.strokeRect(left, top, wide, tall);
    box(pen, left - 7, top + tall, wide + 14, 7, STONE);
    box(pen, left - 7, top + tall + 7, wide + 14, 4, "rgba(43, 27, 51, 0.24)");
  }

  function paintDoor(pen, x, foot, wide, tall, color) {
    box(pen, x - wide / 2 - 11, foot - tall - 14, wide + 22, 14, STONE);
    box(pen, x - wide / 2 - 9, foot - tall, wide + 18, tall, darker(STONE, 0.12));
    toy(pen, () => roundBox(pen, x - wide / 2, foot - tall, wide, tall, 4), color, 3.5, kit.INK, () => {
      box(pen, x - wide / 2, foot - tall, wide, 8, "rgba(43, 27, 51, 0.26)");
      box(pen, x - wide * 0.34, foot - tall * 0.42, wide * 0.68, tall * 0.33, darker(color, 0.16));
      box(pen, x - wide * 0.34, foot - tall * 0.42, wide * 0.68, 4, darker(color, 0.4));
    });
    const high = foot - tall * 0.91, low = foot - tall * 0.56;
    inked(pen, () => roundBox(pen, x - wide * 0.34, foot - tall * 0.92, wide * 0.68, tall * 0.38, 4), darker(GLASS, 0.2), 3);
    shape(pen, "rgba(255, 226, 150, 0.55)", () => polygon(pen, [x, high, x + wide * 0.3, high, x - wide * 0.1, low, x - wide * 0.32, low]));
  }

  function paintKnob(pen, x, y) { inked(pen, () => circle(pen, x, y, 8), "#ffd23f", 3.5); shape(pen, "#fff4c8", () => circle(pen, x - 2.5, y - 3, 2.4)); }

  function paintAwning(pen, left, top, wide, color, k) {
    const many = Math.round(wide / (30 * k)), each = wide / many, drop = 44 * k;
    const half = each / 2, trace = x => {                                          // one stripe, round at the bottom
      polygon(pen, [x + 4, top, x + each + 4, top, x + each, top + drop, x, top + drop]);
      pen.moveTo(x + each, top + drop);
      pen.arc(x + half, top + drop, half, 0, Math.PI);
    };
    for (let i = 0; i < many; i++) inked(pen, () => trace(left + i * each), i % 2 ? "#fff4e1" : color, 3);
    box(pen, left, top + drop + 14 * k, wide, 12 * k, "rgba(43, 27, 51, 0.25)");
  }

  // ---------- the first picture: a café that is closed at noon, a shop with its shutter down ----------

  function paintShops(pen, view, at, k) {
    const { wall, wide } = at, up = at.upstairs, half = at.tall ? wide * 0.36 : wide * 0.3;
    const houseTop = wall - (at.tall ? 430 : 316);
    // the house with the window upstairs, and the café under it
    paintBricks(pen, 0, houseTop, half, wall - houseTop, "#b4513c", 3, k);
    paintCornice(pen, 0, houseTop, half, "#4f6d5e", k);
    for (let x = up.x; x < half - 30; x += up.wide * 1.75) paintWindow(pen, x, up.y, up.wide, up.tall, true, Math.round(x));
    if (!at.tall) paintWindow(pen, up.x - up.wide * 1.75, up.y, up.wide, up.tall, true, 4);
    paintCafe(pen, 0, half, wall, k);
    // the shop behind the cart
    const top = houseTop + (at.tall ? 34 : 24), next = at.tall ? wide - half : wide * 0.36;
    paintBricks(pen, half, top, next, wall - top, "#d3a15f", 8, k);
    paintCornice(pen, half, top, next, "#7a4c3c", k);
    for (let i = 0; i < (at.tall ? 3 : 4); i++) paintWindow(pen, half + next * (i + 0.5) / (at.tall ? 3 : 4), up.y + 10, up.wide * 0.8, up.tall * 0.86, i !== 1, i);
    paintShutter(pen, half + 22, wall, next - 44, 132 * k, k);
    paintAwning(pen, half + 10, wall - 150 * k, next - 20, "#2f8f83", k);
    if (at.tall) return;
    // and one more house on a wide screen, behind a tree
    paintBricks(pen, half + next, houseTop - 10, wide - half - next, wall - houseTop + 10, "#96463f", 5, k);
    paintCornice(pen, half + next, houseTop - 10, wide - half - next, "#59606c", k);
    for (const part of [0.76, 0.86, 0.95]) paintWindow(pen, wide * part, up.y, 68, 92, true, part * 100);
    for (const part of [0.9, 0.97]) paintWindow(pen, wide * part, wall - 86, 60, 88, true, part * 100);
    paintDoor(pen, wide * 0.8, wall, 74, 150, "#8a5a34");
    paintKnob(pen, wide * 0.8 + 24, wall - 66);
  }

  function paintCafe(pen, left, wide, wall, k) {
    const tall = 134 * k;
    box(pen, left, wall - tall - 20 * k, wide, tall + 20 * k, "#6b4438");
    toy(pen, () => roundBox(pen, left + 18, wall - tall, wide - 116 * k, tall - 26 * k, 4), "#4b4a5e", 3.5, kit.INK, () => {
      for (let i = 0; i < 5; i++) {                                               // empty tables inside
        box(pen, left + 40 + i * 44 * k, wall - tall * 0.5, 26 * k, 5, "#6b6a80");
        box(pen, left + 51 * k + i * 44 * k, wall - tall * 0.5, 4, 50, "#6b6a80");
      }
      const shine = [left + wide * 0.5, wall - tall, left + wide * 0.7, wall - tall, left + wide * 0.4, wall, left + wide * 0.2, wall];
      shape(pen, "rgba(255, 226, 150, 0.35)", () => polygon(pen, shine));
    });
    paintDoor(pen, left + wide - 56 * k, wall, 62 * k, 128 * k, "#c8443c");
    paintKnob(pen, left + wide - 78 * k, wall - 54 * k);
    paintAwning(pen, left + 6, wall - 158 * k, wide - 12, "#d8452f", k);
  }

  function paintShutter(pen, left, wall, wide, tall, k) {
    toy(pen, () => roundBox(pen, left, wall - tall, wide, tall, 4), "#8f9bab", 3.5, kit.INK, () => {
      for (let y = wall - tall; y < wall; y += 11 * k) { box(pen, left, y, wide, 3, "#6f7b8c"); box(pen, left, y + 3, wide, 2.4, "#b4bfcc"); }
      box(pen, left, wall - 12 * k, wide, 12 * k, "#6f7b8c");
    });
    inked(pen, () => roundBox(pen, left + wide / 2 - 12, wall - 22 * k, 24, 12 * k, 3), "#ffd23f", 3);        // locked
  }

  // ---------- the second picture: two doors down ----------

  function paintDoorsDown(pen, view, at, k) {
    const { wall, wide } = at, door = at.door.x - wide, top = wall - (at.tall ? 440 : 326);
    const left = door - (at.tall ? 176 : 190), house = at.tall ? wide - left : 460;
    paintBricks(pen, 0, top + 40, left, wall - top - 40, "#c08a5c", 12, k);
    paintCornice(pen, 0, top + 40, left, "#59606c", k);
    for (let i = 0; i < 2; i++) for (let row = 0; row < 2; row++) {
      paintWindow(pen, left * (i + 0.5) / 2, wall - (92 + row * 172) * k * 0.94, Math.min(60 * k, left * 0.3), 92 * k, true, i + row * 3);
    }
    paintBricks(pen, left, top, house, wall - top, "#a8765a", 15, k);
    paintCornice(pen, left, top, house, "#6b4a7a", k);
    paintDoor(pen, door, wall, at.door.wide, at.door.tall, "#8f5a9e");
    paintKnob(pen, at.knob.x - wide, at.knob.y);
    const lit = at.window;
    paintWindow(pen, lit.x - wide, lit.y, lit.wide, lit.tall, true, 1);
    if (at.tall) paintWindow(pen, door - 124, lit.y, 74, 104, true, 2);
    else {
      paintWindow(pen, door - 118, wall - 126, 78, 104, true, 2);
      for (const dx of [-118, 0, 128]) paintWindow(pen, door + dx, wall - 268, 74, 82, true, dx + 200);
    }
    if (left + house >= wide) return;
    const next = left + house;
    paintBricks(pen, next, top + 24, wide - next, wall - top - 24, "#c96f55", 18, k);
    paintCornice(pen, next, top + 24, wide - next, "#4f6d5e", k);
    for (const row of [0, 1]) for (let x = next + 60; x < wide - 20; x += 120) paintWindow(pen, x, wall - 96 - row * 160, 62, 92, true, x + row);
  }

  function paintDoorThings(pen, at, k) {
    const door = at.door.x - at.wide, foot = at.wall;
    inked(pen, () => roundBox(pen, door - at.door.wide / 2 - 20, foot - 8, at.door.wide + 40, 18 * k, 3), STONE, 3.5);                        // one step
    paintPumpkin(pen, door - at.door.wide / 2 - 30, foot + 10, 17 * k);
    paintPumpkin(pen, door - at.door.wide / 2 - 58, foot + 14, 12 * k);
    paintTree(pen, at.wide * (at.tall ? 0.9 : 0.08), at.curb - 8, 52 * k, 5);
  }

  function paintPumpkin(pen, x, y, r) {
    kit.inkedLine(pen, x, y - r * 1.5, x + 3, y - r * 2, 4, "#5c7a3a");
    toy(pen, () => oval(pen, x, y - r * 0.8, r * 1.2, r * 0.9), "#f08a3c", 3.5, kit.INK, () => {
      pen.lineWidth = 2;
      pen.strokeStyle = "#cf6a22";
      for (const dx of [-0.5, 0, 0.5]) { pen.beginPath(); oval(pen, x + dx * r, y - r * 0.8, r * 0.34, r); pen.stroke(); }
    });
  }

  // ---------- the ground ----------

  function paintSidewalk(pen, view, at, k) {
    const { wall, curb, wide } = at;
    box(pen, 0, wall, wide, curb - wall, "#d8cdbd");
    box(pen, 0, wall, wide, 9 * k, "rgba(43, 27, 51, 0.2)");                     // the shade at the foot of the houses
    for (let x = -60; x < wide + 120; x += 92 * k) line(pen, x + 26, wall, x - 12, curb, 2.4, "#bfb2a2");
    line(pen, 0, wall + (curb - wall) * 0.5, wide, wall + (curb - wall) * 0.5, 2, "#c8bbab");
    box(pen, 0, curb - 3, wide, 5, "#fdf3e0");
    box(pen, 0, curb + 2, wide, 13 * k, "#a99b8c");
    box(pen, 0, curb + 2 + 13 * k, wide, view.bottom - curb, "#9b909a");         // the street
    box(pen, 0, curb + 2 + 13 * k, wide, 8, "rgba(43, 27, 51, 0.25)");
    for (let i = 0; i < 70; i++) {                                                // the street is a little rough
      box(pen, hash(i, 45) * wide, curb + 24 + hash(i, 46) * (view.bottom - curb), 9, 2.4, i % 2 ? "#8b808c" : "#aba0a8");
    }
    const stripe = [wide * 0.5, curb + 18, wide * 0.94, curb + 18, wide * 0.7, view.bottom, wide * 0.2, view.bottom];
    shape(pen, "rgba(255, 206, 128, 0.3)", () => polygon(pen, stripe));           // one long stripe of sun
  }

  function paintLeaves(pen, view, at, seed) {
    for (let i = 0; i < 46; i++) {
      const x = hash(i, seed) * at.wide, y = at.wall + 14 + hash(i, seed + 1) * (view.bottom - at.wall - 20), size = 5 + hash(i, seed + 2) * 4;
      pen.save();
      pen.translate(x, y);
      pen.rotate(hash(i, seed + 3) * 6);
      shape(pen, pick(["#e07b1f", "#f2b134", "#c8523f", "#d99a3c"], i, seed), () => {
        pen.moveTo(-size, 0);
        pen.quadraticCurveTo(0, -size * 0.8, size, 0);
        pen.quadraticCurveTo(0, size * 0.8, -size, 0);
      });
      pen.restore();
    }
  }

  // Chairs up on the tables, in the middle of the afternoon.
  function paintTables(pen, at, k) {
    const y = at.wall + (at.tall ? 62 : 34), spots = at.tall ? [0.12] : [0.05, 0.145, 0.24];
    for (const part of spots) paintTableUp(pen, at.wide * part, y, k);
    paintTree(pen, at.wide * (at.tall ? 0.94 : 0.86), at.curb - 8, 50 * k, 2);
  }

  function paintTableUp(pen, x, y, k) {
    pen.save();
    pen.translate(x, y);
    pen.scale(k, k);
    kit.inkedLine(pen, 0, 0, 0, -52, 7, "#6b6470");
    inked(pen, () => oval(pen, 0, 0, 22, 5), "#6b6470", 3);
    for (const [dx, color] of [[-20, "#e4572e"], [18, "#17706a"]]) {             // two chairs, upside down
      for (const leg of [-10, 10]) kit.inkedLine(pen, dx + leg, -66, dx + leg * 1.25, -104, 3.4, color);
      kit.inkedLine(pen, dx - 11, -88, dx + 11, -88, 2.6, color);
      inked(pen, () => roundBox(pen, dx - 15, -70, 30, 9, 3), color, 3);
    }
    inked(pen, () => roundBox(pen, -44, -61, 88, 9, 4), "#efe2cb", 3.5);
    pen.restore();
  }

  // A trunk, one arm, and a ball of leaves: dark ones behind, light ones where the sun is.
  function paintTree(pen, x, foot, size, seed) {
    const high = foot - size * 2.2, puffs = [], layers = [["#b9521f", 0.16, 0.22, 1], ["#e07b1f", 0, 0, 0.92], ["#f6b445", 0.4, -0.26, 0.42]];
    shape(pen, "#7a5b48", () => polygon(pen, [x - size * 0.13, foot, x - size * 0.07, high, x + size * 0.07, high, x + size * 0.13, foot]));
    line(pen, x, foot - size * 1.2, x + size * 0.5, foot - size * 2, size * 0.09, "#7a5b48");
    for (let i = 0; i < 16; i++) {
      const reach = Math.sqrt((i + 0.5) / 16) * size * 0.95, r = size * (0.26 + hash(i, seed + 40) * 0.16);
      puffs.push([x + Math.cos(i * 2.4) * reach, foot - size * 2.6 + Math.sin(i * 2.4) * reach * 0.8, r]);
    }
    for (const [color, dx, dy, grow] of layers) shape(pen, color, () => { for (const [px, py, r] of puffs) circle(pen, px + dx * r, py + dy * r, r * grow); });
  }


  // ==========================================================
  //  7. THE ROOM
  // ==========================================================

  CHAPTERS.fall.art.bag = drawBag;                                                 // for the true card after this room
  addRoom("fallCart", { chapter: "fall", name: "The whole cart", music: "villita", place: "villita", calm: true, start, beats, step, draw });
})();
