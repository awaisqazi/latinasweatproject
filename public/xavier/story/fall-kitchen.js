// ============================================================
//  FALL 2025, beat 5: THE MAT GOES TO HER.
//  A quiet street, then a kitchen, at night. You teach a class
//  to one person: Doña Meche. Nothing in here can be hurried.
//
//  In this file, from top to bottom:
//    1. numbers to play with     5. drawing the street
//    2. where everything is      6. drawing the kitchen
//    3. what happens             7. the big table
//    4. folding a tamal          8. the paintings (made once)
//
//  Try this: change RINGS and see how long she takes for a move.
//  Or change HER_HANDS, and she folds even faster.
// ============================================================

(function () {
  const kit = Art.kit;
  const { TAU, hash, pick, mix, lighter, darker, polygon, circle, oval, box, line, glow } = kit;


  // ==========================================================
  //  1. NUMBERS TO PLAY WITH
  // ==========================================================

  const RINGS = [2.5, 3.5, 6];          // seconds she needs for each move. She is slow, and she talks
  const MY_TAMALES = 3;                 // you fold this many...
  const HER_HANDS = 3;                  // ...and for each of yours she folds this many
  const WALK_SECONDS = 7;               // the walk to her house, when you go as fast as you can
  const YOUR_TURN = 8;                  // you did a move, and now you wait, too? After this many seconds your next move comes by itself
  const FIRST_REST = 0.3;               // in her long move she rests here for the first time (0 to 1). That is when the radio stops
  const QUIET_SECONDS = 6;              // the good quiet
  const DIP = 0.5;                      // seconds until the picture is dark, between two places
  const SONG = "kitchen";               // what her radio plays

  const HOW_TO = "Do a move. Then wait for her.";
  const WAIT = "Wait. Just wait.";
  const JOKE = "I stand all day. Now you want me to stand fancy?";
  const JOKE_SECONDS = READ_START + READ_EACH_LETTER * JOKE.length;      // nobody should miss a joke because it went away too fast

  // The tune everybody uses until they make their own: short, long, short.
  const READY_TUNE = [{ long: false, pitch: 1 }, { long: true, pitch: 3 }, { long: false, pitch: 1 }];
  const NOTE_COLORS = ["#ff8f6b", "#ffd23f", "#7fd8a4", "#6fc3e8", "#e58fc4"];        // one color for each pitch, low to high

  const INK = "#2b1b2e", LIGHT = "#ffd98a", CREAM = "#fff4e1", STONE = "#d9c3a6";
  const HER_BRICK = "#9a5a42", HER_GREEN = matColor("meche"), HAIR_TIE = "#ff5d8f", MARIGOLD = "#f59a1b";


  // ==========================================================
  //  2. WHERE EVERYTHING IS
  //  In here a grown-up is about 90 tall. 0 is the floor, and up is minus.
  //  The camera turns these numbers into places in the window.
  // ==========================================================

  const STREET = { start: 24, you: 186, house: 250, vanessa: 304, porch: -28, sill: -150, windowTop: -208 };
  const FIRST_LOOK = { left: -20, right: 356 };      // the very first picture shows all of this: you, and Vanessa with two cups
  const KITCHEN = { left: -252, right: 192, ceiling: -196, back: -22, front: 36,
                    you: -41, her: 41, table: -112, stove: 113, window: 6, sill: -106, door: -208, help: -116 };
  const TABLE_HIGH = 0.5;               // this much of the table picture is the top you work on

  const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
  const between = (a, b, part) => a + (b - a) * part;
  const soft = part => part * part * (3 - 2 * part);         // starts slowly and lands slowly

  // Everything that happens is written down with its time. So we always know how long ago it was.
  function mark(room, name) { if (room.my.at[name] === undefined) room.my.at[name] = room.time; }
  function since(room, name) { return room.my.at[name] === undefined ? -1 : room.time - room.my.at[name]; }
  const did = (room, name) => since(room, name) >= 0;
  const youAreVanessa = () => heroNow().id === "vanessa";      // then she is not in the picture a second time
  // From 0 (not yet) to 1 (all done).
  function part(room, name, seconds, wait = 0) { return soft(clamp((since(room, name) - wait) / seconds)); }
  // Big moves of the camera and the table. Somebody asked for less motion? Then it happens while the picture is dark.
  function glide(room, name, seconds) { return calmMotion ? Number(since(room, name) >= DIP) : part(room, name, seconds); }

  // Going to another place: the picture gets dark, and light again.
  function go(room, place) { Object.assign(room.my, { before: room.my.place, place, placeAt: room.time }); }
  function placeNow({ my, time }) { return time - my.placeAt < DIP ? my.before : my.place; }
  function darkness({ my, time }) { const t = time - my.placeAt; return t < DIP ? t / DIP : clamp(1 - (t - DIP) / 0.7); }

  // How big a person is in the window, and where the floor is. An upright phone keeps room for a thumb below it.
  const zoomOf = box => box.upright ? 2.05 : 1.72;
  const floorOf = box => box.bottom - (box.upright ? 240 : 76);
  // On the street we may start a bit farther away, so that all of FIRST_LOOK fits into the window.
  const farZoom = box => Math.min(zoomOf(box), box.wide / (FIRST_LOOK.right - FIRST_LOOK.left));
  const firstX = box => Math.max(50, FIRST_LOOK.right - box.wide / farZoom(box) / 2);

  // Where we look from: x is in the middle of the window, y is where the floor is, zoom is how big.
  function camera(room) {
    const { box } = room, { middle, wide } = box, zoom = zoomOf(box), floor = floorOf(box);
    if (placeNow(room) !== "kitchen") {
      const near = did(room, "out") ? 1 : calmMotion ? 0 : room.walked;      // it comes closer with every step you take
      return { x: did(room, "out") ? STREET.house : between(firstX(box), STREET.house, room.walked), y: floor, zoom: between(farZoom(box), zoom, near), middle };
    }
    const near = 1 - glide(room, "pushed", 1.4), close = zoom * (1 + 0.28 * near), seesAll = wide / zoom > 400;
    const x = seesAll ? between(-30, 0, near) : between(-26 * glide(room, "help", 1.4), -102, glide(room, "goodbye", 1.6));      // Vanessa needs room, too
    return { x, y: between(floor, nearTable(box).y + 34 * close, near), zoom: close, middle };
  }
  function onScreen(room, x, y) { const c = camera(room); return { x: c.middle + (x - c.x) * c.zoom, y: c.y + y * c.zoom }; }

  // The table. First it is big and right in front of you. Later it stands by the wall.
  function nearTable({ bottom, middle, upright }) { return upright ? { x: middle, y: bottom - 323, w: 660, h: 520 } : { x: middle, y: bottom - 200, w: 720, h: 330 }; }
  function tableNow(room) {
    const far = glide(room, "pushed", 1.4), a = nearTable(room.box), b = onScreen(room, KITCHEN.table, -48), zoom = camera(room).zoom;
    return { x: between(a.x, b.x, far), y: between(a.y, b.y, far), w: between(a.w, 84 * zoom, far), h: between(a.h, 54 * zoom, far), full: a.w };
  }
  // A place on top of the table: across goes from -1 to 1, deep goes from 0 (back) to 1 (front).
  function tableSpot(room, across, deep) {
    const table = tableNow(room), size = table.w / table.full * (room.box.upright ? 1 : 0.76);
    return { x: table.x + across * table.w / 2 * (0.86 + 0.14 * deep), y: table.y + table.h * TABLE_HIGH * deep, size };
  }


  // ==========================================================
  //  3. WHAT HAPPENS
  // ==========================================================

  const at = (room, id, x, y, size = 0) => ({ id, ...onScreen(room, x, y), size });
  const huskSpot = room => { const spot = tableSpot(room, -0.32, 0.62); return [{ id: "husk", x: spot.x, y: spot.y, size: 84 * spot.size }]; };
  const herMat = room => [at(room, "from", 10, -4), at(room, "to", 78, -4)];
  const yourMat = room => [at(room, "from", -78, -4), at(room, "to", -10, -4)];
  const cardSpots = room => [at(room, "from", KITCHEN.you + 24, -56), at(room, "to", KITCHEN.her, -56, 44)];
  const heldCup = () => youAreVanessa() ? { x: KITCHEN.door + 25, y: -46 } : handSpot("vanessa", "handOut", KITCHEN.door, KITCHEN.back + 8);
  const cupSpot = room => [at(room, "cup", heldCup().x + 2, heldCup().y - 3)];

  function beats(room) {
    const tune = tuneOf(boxes.fall.tune), listen = { slow: true, seconds: 5 };
    return [
      // ---------- the street ----------
      { hand: "walk", to: 1, seconds: WALK_SECONDS, say: "She is still scared to walk to class. So class goes to her.",
        move: room => { room.my.push += 0.06; },                                    // somebody who only taps gets there, too: every touch is a step
        done: room => { room.walked = 1; mark(room, "arrived"); } },
      ...(youAreVanessa() ? [] : [{ say: "Vanessa came to look in on her, too." }]),
      { hand: "tap", say: "Play your tune. She knows it from the street.",
        done: room => { mark(room, "tune"); room.my.hello = room.tune(tune).seconds; listen.seconds = room.my.hello + 2.6; } },
      Object.assign(listen, { start: room => {
        room.later(room.my.hello + 0.5, () => Sound.play("tick"));                 // her light goes on
        room.later(room.my.hello + 1.2, () => Sound.play("ribbon"));               // and the window goes up
      } }),
      { who: "meche", say: "There you are!", start: room => { mark(room, "hello"); Sound.play("join"); } },
      { slow: true, seconds: 3.4, start: room => { mark(room, "opens"); Sound.play("key"); },
        done: room => go(room, "kitchen") },

      // ---------- the kitchen ----------
      { who: "meche", say: "Yoga? First you fold twelve tamales.", start: () => { Sound.music(SONG); Sound.place("kitchen"); } },
      { hand: "fallFold", spots: huskSpot, say: "Slide to fold.",
        done: room => { while (room.my.tied.length < MY_TAMALES) room.my.tied.push(room.time + room.my.tied.length * 0.1); } },
      { say: "You folded three. She folded nine." },
      { hand: "drag", spots: herMat, say: "Slide to unroll two mats.", start: room => { mark(room, "pushed"); if (calmMotion) go(room, "kitchen"); },
        done: room => { mark(room, "herMat"); Sound.play("mat"); } },
      { hand: "drag", spots: yourMat, say: "Slide to unroll two mats.",
        done: room => { mark(room, "yourMat"); Sound.play("mat"); } },
      { say: "It fits! Between the table and the stove." },
      { hand: "lead", rings: RINGS, say: HOW_TO, start: room => mark(room, "class"),
        each(room, n) {
          herMove(room, room.you.pose);
          if (n === 0) room.say(JOKE, "meche");
          if (n === 2) room.say(WAIT);                                              // and at her first rest all the sound goes away. See step()
        },
        early(room) {
          room.my.nudged = room.time;
          room.my.joked = room.my.joked < JOKE_SECONDS / 2 ? 0 : JOKE_SECONDS;      // you heard only half of the joke? She tells it again
          room.say("Shh. She's still getting there.");
        },
        closed(room, n) {
          Sound.play("chime");
          room.my.closedAt = room.time;
          if (n === 2) return;
          sayWhatNow(room);
          room.later(1.4, () => { if (!room.waiting) { room.moved("stand"); herMove(room, "stand"); } });      // both let go, ready for the next one
        },
        help: room => mark(room, "help"),                                          // Vanessa comes in and does the moves next to you
        done: room => { mark(room, "there"); if (!room.count) { room.moved("reachUp"); herMove(room, "reachUp"); } } },
      { slow: true, seconds: 2.8, say: "There.", start: room => room.later(1.1, () => wakeRadio(room)), done: wakeRadio },
      { hand: "breathe", breaths: 2, say: "In, and out. The kitchen is breathing.",
        start: room => { mark(room, "breath"); room.later(2, () => Sound.play("lid")); } },
      { slow: true, seconds: QUIET_SECONDS, say: "This is the good quiet. You can close your eyes in this one.", start: room => mark(room, "quiet") },
      { hand: "drag", spots: cardSpots, say: "Slide your card to her.", start: room => { mark(room, "awake"); room.moved("stand"); },
        done: room => { mark(room, "card"); Sound.play("paper"); } },
      { who: "meche", say: "Faster song. Mañana.", start: room => { mark(room, "plate"); Sound.play("steam"); } },
      { say: "Her mat lives in her kitchen now. Her spot by the window is still hers.", start: room => { mark(room, "clear"); Sound.play("mat"); } },
      { hand: "tap", spots: cupSpot, say: "The other cup is for you. It's cold out!", start: room => mark(room, "goodbye"),
        done: room => mark(room, "cup") },
      { slow: true, seconds: 1.5, done: room => { mark(room, "out"); go(room, "street"); Sound.music(null); Sound.place("evening"); } },

      // ---------- down the stairs ----------
      { say: "You taught a class today. To one person, in a kitchen.",
        done: () => { boxes.fall.carried = true; keepBox("fall"); } }              // one small deed the next chapters remember
    ];
  }

  // After her ring. Her joke stays until you had the time to read it. Only then we say again what to do.
  function sayWhatNow(room) {
    const left = JOKE_SECONDS - room.my.joked;
    if (left > 0 && !isJoking(room)) room.say(JOKE, "meche");
    if (left <= 0) room.say(HOW_TO); else room.later(left, () => { if (!room.waiting && room.my.joked > JOKE_SECONDS - 0.2) room.say(HOW_TO); });
  }
  const isJoking = ({ beat, voice }) => beat.hand === "lead" && Boolean(voice) && voice.who === "meche";

  // You did a move, and now you wait, just like the words say? That is right, too.
  // Your next move comes by itself, in the moment when the see-through thumb goes down. So nobody misses the long one.
  function yourTurn(room) {
    const thumb = room.time % 2.4;
    if (room.beat.hand !== "lead" || room.waiting || room.together || room.count === 0 || room.quiet < YOUR_TURN) return;
    if (thumb > 0.7 && thumb < 1.1) HANDS.lead.move(room, room.beat, "reachUp");
  }

  // The radio stops when she rests, never when you touch. So nobody thinks: I broke it.
  function hushRadio(room) {
    if (did(room, "hush")) return;
    mark(room, "hush");
    Sound.music(null);
    Sound.place(null);
    if (room.my.nudged > room.you.since) room.say(WAIT);                             // "Shh" stood there until now
  }
  function wakeRadio(room) { mark(room, "song"); Sound.music(SONG); Sound.place("kitchen"); }

  // She leaves one pose and starts for the next. The same one again? Then she lets go first.
  function herMove({ my }, pose) {
    const again = my.herPose === pose;
    Object.assign(my, { herLast: again ? "stand" : my.herPose, herPose: pose, herWay: again ? 1 : 0 });
  }

  // Your own tune from the whistle beat, if it is a good one.
  function tuneOf(saved) {
    const notes = (Array.isArray(saved) ? saved : []).filter(note => note && Number.isFinite(note.pitch)).slice(0, 5);
    return notes.length >= 3 ? notes : READY_TUNE;
  }

  const start = () => ({
    at: {}, place: "street", before: "street", placeAt: -9,
    tied: [], husk: { flaps: 0, folded: false, since: 0 }, left: 0, right: 0,       // left, right: how far each side is folded
    herMat: 0, yourMat: 0, card: { x: KITCHEN.you + 24, y: -56 },                   // how far the mats are open, and where the card is
    herPose: "stand", herLast: "stand", herWay: 1, closedAt: -9, nudged: -9,        // the pose she wants, the one before, and how far she is
    joked: 0,                                                                       // how long her joke was there to read
    yourPose: "stand", yourLast: "stand", steps: 0, push: 0, hello: 1.4
  });

  // Things never jump. They follow the place where they should be, a part of the way in every step.
  function follow(thing, name, goal, dt, speed) { thing[name] += (goal - thing[name]) * Math.min(1, dt * speed); }

  function step(room, dt) {
    const { my, beat } = room, card = cardGoal(room), [left, right] = flapsGoal(room);
    follow(my, "left", left, dt, 18);
    follow(my, "right", right, dt, 18);
    follow(my, "herMat", matGoal(room, "herMat"), dt, 12);
    follow(my, "yourMat", matGoal(room, "yourMat"), dt, 12);
    follow(my.card, "x", card.x, dt, card.speed);
    follow(my.card, "y", card.y, dt, card.speed);
    follow(my, "herWay", room.waiting ? herWay(room.ring, room.count) : 1, dt, 5);
    yourTurn(room);
    if (isJoking(room)) my.joked += dt;
    if (beat.hand === "lead" && room.waiting && room.count === 2 && room.ring >= FIRST_REST) hushRadio(room);
    if (my.yourPose !== room.you.pose) Object.assign(my, { yourLast: my.yourPose, yourPose: room.you.pose });
    if (beat.hand !== "walk") return;
    const little = Math.min(my.push, dt * 0.2);
    my.push -= little;
    room.walked = Math.min(1, room.walked + little);
    my.steps += Math.abs(room.speed) * dt;                                           // soft steps on the sidewalk
    if (my.steps > 0.42) { my.steps = 0; Sound.play("step"); }
  }


  // ==========================================================
  //  4. FOLDING A TAMAL
  //  Slide: both sides of the husk fold over. Tap: tie it.
  //  You can only tap? Then one tap folds one side.
  // ==========================================================

  addHand("fallFold", {
    tap(room, beat, x, y) { if (room.spotAt(x, y)) this.tapped(room); else room.miss(); },
    up(room) { if (room.my.husk.folded) room.miss(); else this.fold(room); },
    key(room, beat, name) { if (name === "jump") this.tapped(room); else if (!room.my.husk.folded) this.fold(room); },
    tapped(room) {
      const { husk } = room.my;
      if (husk.folded) return this.tie(room);
      if (husk.flaps < 1) { Object.assign(husk, { flaps: 1, since: room.time }); Sound.play("paper"); } else this.fold(room);
    },
    fold(room) {
      Object.assign(room.my.husk, { flaps: 2, folded: true, since: room.time });
      Sound.play("paper");
      room.say("Tap to tie.");
    },
    tie(room) {
      const { my } = room;
      my.tied.push(room.time);
      Object.assign(my, { husk: { flaps: 0, folded: false, since: room.time }, left: 0, right: 0 });
      Sound.play("pop");
      if (my.tied.length >= MY_TAMALES) return room.done();
      room.say("Slide to fold.");
    },
    // The see-through thumb: slide over it, or a short tap.
    hint(brush, room) {
      const { x, y } = huskSpot(room)[0], { folded } = room.my.husk, now = room.time % 1.7;
      brush.globalAlpha = 0.85;
      if (room.byKeys) return drawKeys(brush, [folded ? "jump" : "right"], now > 0.5 && now < 1.2 ? ["jump", "right"] : [], x, y + 120);
      const slides = t => ({ x: -44 + soft(clamp((t - 0.4) / 0.7)) * 88, y: 0, down: t > 0.3 && t < 1.2 });
      drawThumb(brush, folded ? t => ({ x: 0, y: 0, down: t > 0.5 && t < 0.8 }) : slides, now, x, y, 1.6);
    },
    play(room) {                                             // what a finger would do, for the tests
      const { x, y } = huskSpot(room)[0];
      return room.my.husk.folded ? [["tap", x, y], ["wait", 0.5]] : [["slide", x - 60, y, x + 70, y, 0.3], ["wait", 0.4]];
    }
  });

  // How far each side should be folded, from 0 (open) to 1. The left side goes first, and both follow your finger.
  function flapsGoal(room) {
    const { husk } = room.my, finger = room.beat.hand === "fallFold" && room.finger;
    if (husk.folded) return [1, 1];
    const slid = finger && !finger.name ? clamp(Math.hypot(finger.x - finger.startX, finger.y - finger.startY) / 130) : 0;
    return [Math.max(husk.flaps, clamp(slid * 1.7)), clamp(slid * 1.7 - 0.7)];
  }


  // ==========================================================
  //  5. DRAWING THE STREET
  // ==========================================================

  function draw(brush, room, t) {
    const place = placeNow(room), dark = darkness(room);
    brush.save();
    brush.lineJoin = brush.lineCap = "round";
    if (place === "street") drawStreet(brush, room, t); else drawKitchen(brush, room, t);
    if (dark > 0) box(brush, room.box.left, room.box.top, room.box.wide, room.box.tall, "rgba(29, 20, 48, " + dark + ")");
    brush.restore();
  }

  // Points the brush at our numbers. Everything after this is measured in people.
  function look(brush, room) {
    const c = camera(room);
    brush.translate(c.middle - c.x * c.zoom, c.y);
    brush.scale(c.zoom, c.zoom);
  }

  // How much of our world the window can see at this zoom.
  function sight(box, zoom = zoomOf(box)) {
    return { half: box.wide / zoom / 2 + 3, top: (box.top - floorOf(box)) / zoom - 3, bottom: (box.bottom - floorOf(box)) / zoom + 3 };
  }

  // A painting that is wider than the window. It is painted once and then only copied.
  // We keep only one: the street is thrown away while you are in the kitchen, and the kitchen when you go home. It is dark then, so nobody sees it.
  function painting(brush, room, name, area, paint) {
    const { left, right, top, bottom } = area, zoom = zoomOf(room.box), size = name + [left, right, top, bottom].map(Math.round).join(" "), old = room.my.painting;
    if (!old || old.size !== size) {
      if (old) old.picture.width = old.picture.height = 0;
      room.my.paintings = (room.my.paintings || 0) + 1;
      const picture = room.strip("painting " + room.my.paintings, (right - left) * zoom, (bottom - top) * zoom, pen => {
        pen.scale(zoom, zoom);
        pen.translate(-left, -top);
        pen.lineJoin = pen.lineCap = "round";
        paint(pen, area);
      });
      room.my.painting = { size, picture };
    }
    brush.drawImage(room.my.painting.picture, left, top, right - left, bottom - top);
  }

  function drawStreet(brush, room, t) {
    const far = sight(room.box, farZoom(room.box)), near = calmMotion ? far : sight(room.box), last = did(room, "out");
    look(brush, room);
    painting(brush, room, "street", { left: firstX(room.box) - far.half, right: STREET.house + near.half, top: far.top, bottom: far.bottom }, paintStreet);
    drawHerWindow(brush, room, t);
    drawHerDoor(brush, room, t);
    if (last) drawGoingHome(brush, room, t); else drawComing(brush, room, t);
    drawTune(brush, room);
    drawLeaves(brush, room, t);
  }

  // Dark at first. Your tune warms it up, note by note. Then the light goes on and the window opens.
  function drawHerWindow(brush, room, t) {
    const x = STREET.house, top = STREET.windowTop, tall = STREET.sill - top, last = did(room, "out"), hello = room.my.hello;
    const light = last ? 1 : part(room, "tune", 0.25, hello + 0.5), open = last ? 1 : part(room, "tune", 0.6, hello + 1.2);
    const warm = last ? 0 : clamp(since(room, "tune") / hello) * 0.28 * (1 - light);
    brush.save();
    brush.beginPath();
    brush.rect(x - 27, top, 54, tall);
    brush.clip();
    box(brush, x - 27, top, 54, tall, mix("#3a3358", LIGHT, Math.round((warm + light * 0.92) * 20) / 20));
    if (light > 0) {
      box(brush, x - 27, top + tall * 0.7, 54, tall * 0.3, "#f0b765");
      line(brush, x - 8, top, x - 8, top + 12, 1.4, INK);                            // the lamp in her kitchen
      kit.inked(brush, () => polygon(brush, [x - 17, top + 20, x - 12, top + 11, x - 4, top + 11, x + 1, top + 20]), "#e4572e", 1.4, INK);
    }
    drawSash(brush, x, top, tall, open);
    brush.restore();
    drawCurtains(brush, x, top, tall, open);
    if (light > 0) drawLightOnYou(brush, light);
    drawLeaningOut(brush, room, t, last ? 1 : part(room, "tune", 0.5, hello + 1.7));
    drawSill(brush, room, x);
  }

  // She leans out with the spoon still in her hand. At the end she waves you home.
  function drawLeaningOut(brush, room, t, seen) {
    if (seen === 0 || since(room, "opens") > 0.25 && !did(room, "out")) return;
    brush.save();
    brush.beginPath();
    brush.rect(STREET.house - 70, STREET.windowTop - 60, 140, STREET.sill - STREET.windowTop + 60);
    brush.clip();
    drawPerson(brush, "meche", "wave", STREET.house + 5, STREET.sill + 40 + (1 - seen) * 70, t, { size: 0.88, flip: true, holds: "spoon" });
    brush.restore();
  }

  // The lower half of the window slides up.
  function drawSash(brush, x, top, tall, open) {
    const low = top + tall / 2 - open * tall * 0.44;
    for (const y of [low, top]) {
      brush.strokeStyle = CREAM;
      brush.lineWidth = 3;
      brush.strokeRect(x - 25.5, y + 1.5, 51, tall / 2 - 1);
      if (open < 0.5 || y === top) line(brush, x, y, x, y + tall / 2, 2, CREAM);
    }
  }

  // Closed, they hang together. Open, they stand to the left and to the right.
  function drawCurtains(brush, x, top, tall, open) {
    const wide = between(27, 11, open);
    for (const side of [-1, 1]) {
      kit.inked(brush, () => {
        brush.moveTo(x + side * 27, top);
        brush.lineTo(x + side * (27 - wide), top);
        brush.quadraticCurveTo(x + side * (27 - wide * (1 - open * 0.4)), top + tall * 0.6, x + side * (27 - wide * (1 - open * 0.35)), top + tall - 2);
        brush.lineTo(x + side * 27, top + tall - 2);
        brush.closePath();
      }, open > 0.4 ? "#e86f61" : "#8d4a63", 1.6, INK);
      line(brush, x + side * (27 - wide * 0.45), top + 5, x + side * (27 - wide * 0.4), top + tall - 6, 1.2, "rgba(43, 27, 46, .25)");
    }
  }

  // Marigolds, and at the very end your card, next to the salt.
  function drawSill(brush, room, x) {
    kit.inked(brush, () => kit.roundBox(brush, x - 33, STREET.sill, 66, 6, 1.5), STONE, 1.6, INK);
    drawMarigolds(brush, x - 22, STREET.sill, 0.8);
    if (!did(room, "out")) return;
    drawSalt(brush, x + 30, STREET.sill, 0.8);
    drawCard(brush, room, x + 20, STREET.sill - 7, 0.36, 0.08);
  }

  // Her light falls out of the window, right onto the spot where you stand.
  function drawLightOnYou(brush, light) {
    brush.save();
    brush.globalAlpha = light;
    brush.fillStyle = "rgba(255, 217, 138, .13)";
    brush.beginPath();
    polygon(brush, [STREET.house - 27, STREET.sill, STREET.house + 27, STREET.sill, STREET.you + 66, 7, STREET.you - 34, 7]);
    brush.fill();
    brush.fillStyle = "rgba(255, 217, 138, .34)";
    brush.beginPath();
    oval(brush, STREET.you + 16, 6, 50, 6);
    brush.fill();
    brush.restore();
    glow(brush, STREET.house, STREET.sill - 26, 74, "255, 205, 120", light * 0.5);
  }

  // It is her door, so she opens it herself.
  function drawHerDoor(brush, room, t) {
    const last = did(room, "out"), open = last ? 1 - part(room, "out", 0.6, 2.9) : part(room, "opens", 0.55, 0.45), x = STREET.house, base = STREET.porch, tall = 76;
    box(brush, x - 19, base - tall, 38, tall, "#5a3a4c");
    if (open > 0.02) {
      box(brush, x - 19, base - tall, 38, tall, LIGHT);
      kit.inked(brush, () => polygon(brush, [x - 19, base, x - 6, base - 18, x + 6, base - 18, x + 19, base]), "#c98a4b", 1.2, INK);
      if (!last) drawPerson(brush, "meche", since(room, "opens") > 1 ? "wave" : "stand", x + 4, base, t, { size: 0.8, flip: true });
      brush.fillStyle = "rgba(255, 217, 138, " + 0.3 * open + ")";
      brush.beginPath();
      polygon(brush, [x - 19, base, x + 19, base, x + 40, 7, x - 40, 7]);
      brush.fill();
    }
    const wide = 38 * (1 - open * 0.8);                      // the door itself, on its hinges
    kit.inked(brush, () => polygon(brush, [x - 19, base, x - 19, base - tall, x - 19 + wide, base - tall - open * 3, x - 19 + wide, base + open * 4]), HER_GREEN, 1.8, INK);
    if (open > 0.6) return;
    kit.inked(brush, () => kit.roundBox(brush, x - 12, base - tall + 8, wide * 0.63, 24, 2), "#f7cf86", 1.4, INK);
    kit.inked(brush, () => kit.roundBox(brush, x - 12, base - 34, wide * 0.63, 24, 2), darker(HER_GREEN, 0.2), 1.2, INK);
    kit.inked(brush, () => circle(brush, x - 24 + wide, base - 38, 2.2), "#ffd23f", 1.2, INK);
  }

  // You come from the left with her mat on your back. Vanessa is there before you.
  function drawComing(brush, room, t) {
    const goes = part(room, "opens", 1.7, 1.3), x = between(between(STREET.start, STREET.you, room.walked), STREET.house - 4, goes);
    const y = STREET.porch * clamp((x - 212) / 22), moves = (Math.abs(room.speed) > 0.05 || room.my.push > 0) && !did(room, "arrived") || goes > 0 && goes < 1;
    drawVanessaOnStoop(brush, room, t);
    if (goes < 0.98) drawYou(brush, room, moves ? "walk" : "stand", x, y, t, { mat: true });
  }

  function drawVanessaOnStoop(brush, room, t) {
    if (youAreVanessa()) return;                                                     // then her place on the steps stays empty
    drawPerson(brush, "vanessa", "sit", STREET.vanessa, -11, t, { size: 1, flip: true, holds: "cup" });
    drawCup(brush, STREET.vanessa + 40, 4, 0.9, t);
  }

  // Down the stairs, side by side, with two warm cups. Her window stays lit.
  function drawGoingHome(brush, room, t) {
    const down = part(room, "out", 1.6, 0.7), behind = part(room, "out", 1.7, 1.2), house = STREET.house;
    const porch = x => STREET.porch * clamp(1 - Math.abs(x - house) / 28);
    const you = between(house - 2, house - 50, down), her = between(house + 2, house + 46, behind);
    if (behind > 0) drawPerson(brush, "vanessa", behind < 1 ? "walk" : "hold", her, porch(her), t, { size: 1, flip: behind === 1, holds: "cup" });
    drawYou(brush, room, down < 1 ? "walk" : "hold", you, porch(you), t, { flip: down < 1, holds: "cup" });
  }

  // You. With the whistle that Don Beto gave you, and her mat on your back until it is unrolled.
  function drawYou(brush, room, pose, x, y, t, more = {}) {
    const glides = pose === room.you.pose && pose === room.my.yourPose;
    if (more.mat) drawRoll(brush, x - 17, y - 33, 1.05, 0.12, matColor("meche"));
    drawPerson(brush, "you", pose, x, y, t, { size: 1, whistle: true, from: glides ? room.my.yourLast : undefined, blend: glides ? yourWay(room) : 1, ...more });
  }

  // Your tune is a string of beads: a dot is short, a bar is long. It floats up to her window.
  function drawTune(brush, room) {
    const time = since(room, "tune"), notes = tuneOf(boxes.fall.tune), each = room.my.hello / notes.length;
    if (time < 0 || time > room.my.hello + 1.6) return;
    notes.forEach((note, i) => {
      const way = (time - i * each) / 1.5;
      if (way <= 0 || way >= 1) return;
      const up = soft(way), x = between(STREET.you + 10, STREET.house, up) - Math.sin(up * Math.PI) * 26, y = between(-46, STREET.sill - 26, up);
      brush.save();
      brush.globalAlpha = Math.min(1, way * 6, (1 - way) * 5);
      const long = note.long ? 9 : 0, color = NOTE_COLORS[clamp(Math.round(note.pitch), 0, 4)];
      brush.beginPath();
      kit.roundBox(brush, x - 5.5 - long, y - 5.5, 11 + long * 2, 11, 5.5);
      brush.fillStyle = color;
      brush.fill();
      brush.lineWidth = 1.8;
      brush.strokeStyle = INK;
      brush.stroke();
      box(brush, x - 2.5 - long, y - 3, 3 + long, 1.8, "rgba(255, 255, 255, .7)");
      brush.restore();
    });
  }

  // A few last leaves. It is October.
  function drawLeaves(brush, room, t) {
    for (let i = 0; i < 5; i++) {
      const fall = (t * (0.05 + hash(i, 3) * 0.03) + hash(i, 1)) % 1, x = STREET.house - 170 + hash(i, 2) * 260 + Math.sin(t * 0.8 + i) * 12;
      brush.save();
      brush.translate(x, -190 + fall * 200);
      brush.rotate(Math.sin(t * 1.4 + i * 2));
      brush.beginPath();
      oval(brush, 0, 0, 3.6, 1.8);
      brush.fillStyle = i % 2 ? "#e08a3a" : "#c9603a";
      brush.fill();
      brush.restore();
    }
  }


  // ==========================================================
  //  6. DRAWING THE KITCHEN
  // ==========================================================

  function drawKitchen(brush, room, t) {
    const { half, top, bottom } = sight(room.box), seesAll = half > 203, wall = did(room, "pushed") && glide(room, "pushed", 1.4) > 0.5;
    const air = room.beat.hand === "breathe" ? roomBreath(room) : 0;
    brush.save();
    look(brush, room);
    painting(brush, room, "kitchen", { left: (seesAll ? -30 : -102) - half, right: half, top, bottom }, paintKitchen);
    drawNightOutside(brush, room, t);
    drawRadio(brush, room, t);
    drawPot(brush, air, t);
    if (did(room, "clear")) drawVanessaAtDoor(brush, room, t);
    brush.restore();
    if (wall) drawTable(brush, room, t);
    brush.save();
    look(brush, room);
    drawClass(brush, room, t, air);
    glow(brush, KITCHEN.stove - 22, -140, 150, "255, 214, 140", 0.3 + air * 0.12);
    const sleepy = part(room, "quiet", 2.4) * (1 - part(room, "awake", 1.2));      // like eyes that slowly close
    brush.restore();
    if (sleepy > 0) box(brush, room.box.left, room.box.top, room.box.wide, room.box.tall, "rgba(52, 34, 74, " + sleepy * 0.34 + ")");
    if (!wall) drawTable(brush, room, t);
  }

  // One cup is for you, the other one is hers.
  function drawVanessaAtDoor(brush, room, t) {
    const x = KITCHEN.door, y = KITCHEN.back + 8, gone = did(room, "cup");
    const isHere = drawPerson(brush, "vanessa", gone ? "hold" : "handOut", x, y, t, { size: 1, holds: "cup" });
    if (isHere && !gone) drawCup(brush, x - 14, y - 21, 0.9, t);
  }

  // The window: gray air outside. When you breathe together it goes soft, and the Hush falls asleep.
  function drawNightOutside(brush, room, t) {
    const x = KITCHEN.window, top = KITCHEN.sill - 62, asleep = part(room, "quiet", 3), gray = 0.4 - 0.26 * part(room, "breath", 8);
    brush.save();
    brush.beginPath();
    brush.rect(x - 31, top, 62, 62);
    brush.clip();
    box(brush, x - 31, top, 62, 62, "rgba(92, 92, 118, " + gray * 0.72 + ")");
    if (gray > 0.15 || asleep) for (let i = 0; i < 4; i++) {                       // slow gray air, then one soft cloud
      brush.beginPath();
      oval(brush, x - 40 + (t * 3 + i * 27) % 84, top + 16 + i * 13, 22, 9);
      brush.fillStyle = "rgba(150, 150, 178, " + gray * 0.5 * (1 - asleep) + ")";
      brush.fill();
    }
    if (asleep > 0) drawHushFace(brush, x + 1, top + 38 + Math.sin(t * 0.8) * 1.5, t, asleep * 0.45, { smile: 1, size: 0.4, color: "#d3cfea", line: "#6b6590" });
    brush.restore();
    drawWindowFrame(brush, x, top);
    drawSalt(brush, x + 22, KITCHEN.sill, 1);
    drawMarigolds(brush, x - 21, KITCHEN.sill, 0.85);
    if (since(room, "card") > 1.5) drawCard(brush, room, x + 6, KITCHEN.sill - 7, 0.4, 0.08);
  }

  function drawWindowFrame(brush, x, top) {
    line(brush, x, top, x, top + 62, 2.4, CREAM);
    line(brush, x - 31, top + 30, x + 31, top + 30, 2.4, CREAM);
    brush.strokeStyle = INK;
    brush.lineWidth = 7;
    brush.strokeRect(x - 33, top - 2, 66, 65);
    brush.strokeStyle = CREAM;
    brush.lineWidth = 4;
    brush.strokeRect(x - 33, top - 2, 66, 65);
    drawCurtains(brush, x, top - 3, 46, 0.8);
    kit.inked(brush, () => kit.roundBox(brush, x - 40, KITCHEN.sill, 80, 6, 2), "#e8d3b2", 1.6, INK);
  }

  // Little notes fly out while it plays. In her long move it is quiet, and you see that, too.
  function drawRadio(brush, room, t) {
    const x = KITCHEN.table + 14, y = -130, loud = 1 - part(room, "hush", 0.6) * (1 - part(room, "song", 0.6));
    kit.inked(brush, () => circle(brush, x + 9, y - 1, 3.4), mix("#8a7a86", "#ffe08a", Math.round(loud * 10) / 10), 1.2, INK);
    if (loud === 0) return;
    for (let i = 0; i < 3; i++) {
      const way = (t * 0.35 + i / 3) % 1, nx = x + 6 + Math.sin(t * 1.6 + i * 2) * 5 + way * 16, ny = y - 16 - way * 34;
      brush.save();
      brush.globalAlpha = Math.sin(way * Math.PI) * 0.8 * loud;
      brush.fillStyle = brush.strokeStyle = pick(["#e4572e", "#17706a", "#b8407a"], i, 4);
      brush.lineWidth = 1.5;
      brush.beginPath();
      oval(brush, nx, ny, 3, 2.2);
      brush.fill();
      brush.beginPath();
      brush.moveTo(nx + 2.6, ny);
      brush.lineTo(nx + 2.6, ny - 9);
      brush.lineTo(nx + 6, ny - 7);
      brush.stroke();
      brush.restore();
    }
  }

  // The lid goes up when the kitchen breathes in, and comes down when it breathes out.
  function drawPot(brush, air, t) {
    const x = KITCHEN.stove + 6, y = -91 - air * 9 - Math.max(0, Math.sin(t * 7)) * 0.4;
    for (let i = 0; i < 5; i++) {
      const way = (t * (0.16 + air * 0.05) + i / 5) % 1;
      brush.beginPath();
      circle(brush, x + (i % 2 ? 9 : -9) + Math.sin(t * 0.9 + i * 2) * 6 * way, y - 6 - way * 62, 4 + way * 9);
      brush.fillStyle = "rgba(255, 248, 232, " + Math.sin(way * Math.PI) * (0.2 + air * 0.16) + ")";
      brush.fill();
    }
    brush.save();
    brush.translate(x, y);
    brush.rotate(air * -0.09);
    kit.inked(brush, () => { brush.moveTo(-25, 0); brush.quadraticCurveTo(-22, -9, 0, -10); brush.quadraticCurveTo(22, -9, 25, 0); brush.closePath(); }, "#3f7cc0", 1.8, INK);
    line(brush, -15, -5, -4, -7.4, 1.6, "rgba(255, 255, 255, .55)");
    kit.inked(brush, () => kit.roundBox(brush, -5, -15, 10, 5, 2), "#2f2a3a", 1.4, INK);
    brush.restore();
  }

  // ---------- the class: you, her, and between you two mats ----------

  function drawClass(brush, room, t, air) {
    const { my } = room, floor = 0, away = did(room, "clear");
    if (did(room, "pushed")) drawMats(brush, room);
    if (plateDown(room) === 1) drawPlateNow(brush, room, t);                         // it stays on the table, behind you
    if (away) drawRoll(brush, 77, -18, 1.05 * part(room, "clear", 0.4, 0.5), 0.16, matColor("meche"));      // leaning by her stove
    if (room.beat.hand === "lead" || since(room, "there") >= 0 && since(room, "there") < 1) drawHerRing(brush, room);
    if (room.beat.hand === "breathe" || did(room, "quiet") && !did(room, "awake")) {
      const people = did(room, "help") && !youAreVanessa() ? [KITCHEN.you, KITCHEN.her, KITCHEN.help] : [KITCHEN.you, KITCHEN.her];
      for (const x of people) drawBreathRing(brush, room, x, 34 + air * 15);
    }
    if (did(room, "help") && !away) drawVanessaHelps(brush, room, t);
    drawHer(brush, room, t);
    const leaves = part(room, "goodbye", 1.5), x = between(KITCHEN.you - stepBack(room.you.pose, room.my.yourLast, yourWay(room)), KITCHEN.door + 86, leaves), walks = leaves > 0 && leaves < 1;
    drawYou(brush, room, walks ? "walk" : yourPose(room), x, floor, t, { flip: leaves > 0, holds: did(room, "cup") ? "cup" : undefined });
    drawGifts(brush, room, t);
    if (youAreVanessa() && did(room, "goodbye")) drawStool(brush, KITCHEN.door + 25);         // your own two cups wait on a stool
    if (youAreVanessa() && did(room, "goodbye") && !did(room, "cup")) drawCup(brush, KITCHEN.door + 25, -40, 1.1, t);
    if (my.nudged > room.time - 0.8) drawShh(brush, room);
  }

  // The Fold needs room for a head. So everybody goes a little step back for it.
  const FOLD_STEP = 23;
  function stepBack(pose, last, way) { return FOLD_STEP * ((pose === "foldDown" ? way : 0) + (last === "foldDown" ? 1 - way : 0)); }
  const yourWay = room => clamp((room.time - room.you.since) / 0.4);

  function yourPose(room) {
    if (!did(room, "pushed")) return room.beat.hand === "fallFold" ? "hold" : "stand";
    if (did(room, "plate") && !did(room, "clear") || did(room, "cup")) return "hold";
    if (did(room, "awake")) return since(room, "card") >= 0 && since(room, "card") < 0.6 ? "handOut" : "stand";
    if (did(room, "there") && !did(room, "breath")) return room.you.pose;
    return did(room, "class") ? room.you.pose : "stand";
  }

  // She gets there after you, never at the same time. from and blend show how far she is.
  function drawHer(brush, room, t) {
    const { my } = room, folds = room.beat.hand === "fallFold", given = since(room, "card"), x = KITCHEN.her, more = { size: 1, flip: true };
    if (!did(room, "pushed")) return drawPerson(brush, "meche", folds ? "hold" : "talk", x, 0, t, { ...more, holds: folds ? undefined : "spoon" });
    if (did(room, "awake")) return drawPerson(brush, "meche", did(room, "goodbye") ? "wave" : did(room, "clear") ? "talk" : did(room, "plate") ? "handOut" : given > 0.7 ? "reachUp" : "stand", x, 0, t, more);
    if (did(room, "breath")) return drawPerson(brush, "meche", "breathe", x + stepBack("breathe", my.herPose, part(room, "breath", 1.4)), 0, t, { ...more, from: my.herPose, blend: part(room, "breath", 1.4) });
    if (!did(room, "class")) return drawPerson(brush, "meche", "stand", x, 0, t, more);
    const shaky = Math.sin(t * 9) * 0.5 * (1 - my.herWay);
    drawPerson(brush, "meche", my.herPose, x + shaky + stepBack(my.herPose, my.herLast, my.herWay), 0, t, { ...more, from: my.herLast, blend: my.herWay });
  }

  // How far she is in the move. The third one is hard: up a bit, a rest, a bit back, and then all the way.
  function herWay(ring, n) {
    if (n < 2) return soft(ring);
    const stops = [[0, 0], [0.3, 0.42], [0.45, 0.36], [0.68, 0.74], [0.78, 0.7], [1, 1]];
    const i = Math.max(1, stops.findIndex(([when]) => when >= ring)), [a, b] = [stops[i - 1], stops[i]];
    return between(a[1], b[1], soft((ring - a[0]) / (b[0] - a[0])));
  }

  // Her ring is as big as she is. It closes slowly around her, and a bright dot shows where it is.
  function drawHerRing(brush, room) {
    const { herPose, herLast, herWay } = room.my, x = KITCHEN.her + stepBack(herPose, herLast, herWay), y = -47, r = 55, closed = room.time - room.my.closedAt < 1.4, ring = room.waiting ? room.ring : Number(closed), turn = -Math.PI / 2 + ring * TAU;
    const bloom = clamp(1 - (room.time - room.my.closedAt) / 0.9);
    brush.save();
    brush.lineWidth = 3;
    brush.strokeStyle = "rgba(255, 244, 225, .45)";
    brush.beginPath();
    brush.arc(x, y, r, 0, TAU);
    brush.stroke();
    brush.lineWidth = 5.5;
    brush.strokeStyle = "#ffd23f";
    brush.beginPath();
    brush.arc(x, y, r, -Math.PI / 2, turn);
    if (ring > 0.01) brush.stroke();
    kit.inked(brush, () => circle(brush, x + Math.cos(turn) * r, y + Math.sin(turn) * r, 5.4), "#fff4e1", 1.8, INK);
    brush.restore();
    if (bloom > 0) glow(brush, x, y, 60 + (1 - bloom) * 40, "255, 226, 130", bloom * 0.8);
  }

  // Too soon? Two small lines next to her, like a finger on the lips. Nothing is lost.
  function drawShh(brush, room) {
    const x = KITCHEN.her + 26, grow = clamp((room.time - room.my.nudged) / 0.2);
    for (const turn of [-0.5, 0, 0.5]) line(brush, x + Math.cos(turn) * 8, -76 + Math.sin(turn) * 8, x + Math.cos(turn) * (8 + 8 * grow), -76 + Math.sin(turn) * (8 + 8 * grow), 2.2, CREAM);
  }

  // The rings of the breath. They all grow and shrink together.
  function drawBreathRing(brush, room, x, size) {
    const { zoom } = camera(room);
    brush.save();
    brush.translate(x, -26);
    brush.scale(1 / zoom, 1 / zoom);
    drawRing(brush, 0, 0, size * zoom, 1, "rgba(255, 244, 214, .8)");
    brush.restore();
  }

  function drawVanessaHelps(brush, room, t) {
    const inside = part(room, "help", 1.4), x = between(KITCHEN.door, KITCHEN.help, inside);
    const pose = inside < 1 ? "walk" : room.you.pose, last = room.my.yourLast, way = soft(clamp((room.time - room.you.since) / 1.8));
    drawPerson(brush, "vanessa", pose, x - stepBack(pose, last, way) * 1.4, 12, t, { size: 1, from: last, blend: inside < 1 ? 1 : way });
  }

  // How far a mat should be open: 0 is rolled up, 1 is flat. It follows your finger.
  function matGoal(room, name) {
    if (did(room, name)) return 1;
    if (room.beat.spots !== (name === "herMat" ? herMat : yourMat)) return 0;
    const [from, to] = room.beat.spots(room), { finger } = room;
    if (room.holding === "finger" && finger && !finger.name) return clamp((finger.x - from.x) / (to.x - from.x), 0.04, 1);
    return room.holding ? 0.14 + Math.sin(room.time * 5) * 0.04 : 0;
  }

  function drawMats(brush, room) {
    const rolled = part(room, "clear", 0.6);
    for (const [name, x, color] of [["herMat", 8, matColor("meche")], ["yourMat", -80, matColor("you")]]) {
      if (rolled < 1 && glide(room, "pushed", 1.4) > 0.6) drawMat(brush, x, 4, 72, room.my[name] * (1 - rolled), color);
    }
  }

  // A mat on the floor. The part that is still rolled up sits at its end.
  function drawMat(brush, x, y, wide, open, color) {
    const end = x + 4 + (wide - 8) * open, r = 8.5 - open * 5.5;
    if (open > 0.02) {
      kit.inked(brush, () => polygon(brush, [x, y + 7, x + 7, y - 6, end + 7, y - 6, end, y + 7]), color, 1.8, INK);
      line(brush, x + 6, y + 3.4, end + 2, y + 3.4, 1.1, "rgba(255, 255, 255, .35)");
    }
    if (open > 0.97) return;
    kit.inked(brush, () => { circle(brush, end + 6, y - 6 - r + 1, r); }, darker(color, 0.3), 1.8, INK);
    kit.inked(brush, () => polygon(brush, [end, y + 8 - r * 2, end + 6, y - 5 - r * 2, end + 6, y - 5, end, y + 8]), color, 0.1, color);
    kit.inked(brush, () => circle(brush, end, y + 8 - r, r), lighter(color, 0.18), 1.8, INK);
    brush.strokeStyle = INK;
    brush.lineWidth = 1.2;
    brush.beginPath();
    for (let i = 0; i < 22; i++) brush.lineTo(end + Math.cos(i * 0.6) * r * (1 - i / 24), y + 8 - r + Math.sin(i * 0.6) * r * (1 - i / 24));
    brush.stroke();
  }

  // A rolled up mat, standing or on your back. The pink hair tie is hers.
  function drawRoll(brush, x, y, size, turn, color) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    kit.inked(brush, () => kit.roundBox(brush, -7.5, -26, 15, 46, 5), color, 1.8, INK);
    line(brush, -3.4, -18, -3.4, 14, 1.8, "rgba(255, 255, 255, .35)");
    kit.inked(brush, () => oval(brush, 0, -25, 7.5, 3.6), lighter(color, 0.2), 1.6, INK);
    line(brush, -3, -25, 3, -24.6, 1.2, INK);
    kit.inked(brush, () => kit.roundBox(brush, -9, -6, 18, 5.5, 2.6), HAIR_TIE, 1.5, INK);
    brush.restore();
  }

  // ---------- what you give each other: a card, a plate, a cup ----------

  // Where the card wants to be: in your hand, under your finger, in her hand, and then on the windowsill.
  function cardGoal(room) {
    const given = since(room, "card"), start = { x: KITCHEN.you + 24, y: -56 + Math.sin(room.time * 3) * 1.5, speed: 12 }, { finger } = room;
    if (given >= 0) return given < 0.75 ? { x: KITCHEN.her - 16, y: -60, speed: 12 } : { x: KITCHEN.window + 6, y: KITCHEN.sill - 7, speed: 8 };
    if (room.beat.spots !== cardSpots || room.holding !== "finger" || !finger || finger.name) return start;
    const { zoom } = camera(room), [from] = cardSpots(room);
    return { x: start.x + (finger.x - from.x) / zoom, y: start.y + (finger.y - from.y) / zoom, speed: 30 };
  }

  function drawGifts(brush, room, t) {
    if (did(room, "awake") && since(room, "card") < 1.5) {
      const small = part(room, "card", 0.6, 0.75), { x, y } = room.my.card;
      drawCard(brush, room, x, y, between(1, 0.4, small), -0.08 + small * 0.16);
    }
    if (did(room, "plate") && plateDown(room) < 1) drawPlateNow(brush, room, t);
  }

  // The plate: out of her hands, into yours, and then onto the table.
  const plateDown = room => part(room, "clear", 0.7);
  function drawPlateNow(brush, room, t) {
    const gives = part(room, "plate", 0.8, 0.3), down = plateDown(room), hands = between(KITCHEN.her - 22, KITCHEN.you + 22, gives);
    drawPlate(brush, between(hands, KITCHEN.table + 22, down), between(-46 - Math.sin(gives * Math.PI) * 8, -31, down), between(1, 0.7, down), t);
  }

  // "I know my rights." It goes from hand to hand.
  function drawCard(brush, room, x, y, size, turn) {
    const picture = room.strip("card", 120, 84, pen => {
      pen.lineJoin = "round";
      kit.inked(pen, () => kit.roundBox(pen, 4, 4, 112, 76, 9), "#fff4e1", 6, INK);
      box(pen, 9, 9, 102, 13, "#e4572e");
      pen.fillStyle = INK;
      pen.font = "800 21px ui-rounded, system-ui, sans-serif";
      pen.textAlign = "center";
      pen.fillText("I know", 60, 45);
      pen.fillText("my rights.", 60, 67);
    });
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.drawImage(picture, -21 * size, -14.7 * size, 42 * size, 29.4 * size);
    brush.restore();
  }

  function drawPlate(brush, x, y, size, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    kit.inked(brush, () => oval(brush, 0, 0, 17, 5.5), "#6fc3e8", 1.7, INK);
    kit.inked(brush, () => oval(brush, 0, -1, 11.5, 3), "#fff4e1", 1, INK);
    drawTamal(brush, 0, -5, 0.44, 0);
    drawSteam(brush, 0, -12, t);
    brush.restore();
  }

  function drawCup(brush, x, y, size, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    kit.inked(brush, () => { oval(brush, 7, -5.5, 4, 3.6); }, "rgba(0, 0, 0, 0)", 1.8, INK);
    kit.inked(brush, () => polygon(brush, [-6.8, -12, 6.8, -12, 5.2, 0.5, -5.2, 0.5]), CREAM, 1.7, INK);
    brush.beginPath();
    circle(brush, 0, -5, 2.3);
    brush.fillStyle = MARIGOLD;
    brush.fill();
    kit.inked(brush, () => oval(brush, 0, -11.6, 6, 1.9), "#5a3020", 1.2, INK);
    drawSteam(brush, 0, -14, t);
    brush.restore();
  }

  function drawStool(brush, x) {
    for (const side of [-1, 1]) kit.inkedLine(brush, x + side * 7, -36, x + side * 11, 0, 3, "#a9623a");
    kit.inked(brush, () => kit.roundBox(brush, x - 13, -40, 26, 5, 2), "#c98a4b", 1.6, INK);
  }

  function drawSteam(brush, x, y, t) {
    brush.save();
    brush.strokeStyle = "rgba(255, 248, 232, .65)";
    brush.lineWidth = 1.7;
    for (const side of [-3, 3]) {
      brush.beginPath();
      for (let i = 0; i < 6; i++) brush.lineTo(x + side + Math.sin(t * 2.4 + i * 1.1 + side) * 1.7, y - i * 2.6);
      brush.stroke();
    }
    brush.restore();
  }

  function drawSalt(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    kit.inked(brush, () => polygon(brush, [-4.4, 0, 4.4, 0, 3.4, -10, -3.4, -10]), "#eaf4f6", 1.4, INK);
    kit.inked(brush, () => kit.roundBox(brush, -3.8, -13.6, 7.6, 4, 1.6), "#9aa6b8", 1.3, INK);
    brush.restore();
  }

  function drawMarigolds(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    for (const [dx, dy] of [[-6, -14], [6, -15], [0, -20]]) {
      line(brush, 0, -8, dx, dy, 1.6, "#3f7a48");
      kit.inked(brush, () => circle(brush, dx, dy, 5.4), MARIGOLD, 1.3, INK);
      brush.beginPath();
      circle(brush, dx, dy, 2.5);
      brush.fillStyle = "#d8641a";
      brush.fill();
    }
    kit.inked(brush, () => polygon(brush, [-7, -9, 7, -9, 5, 0, -5, 0]), "#c8553c", 1.4, INK);
    brush.restore();
  }


  // ==========================================================
  //  7. THE BIG TABLE
  // ==========================================================

  function drawTable(brush, room, t) {
    const table = tableNow(room), near = nearTable(room.box), size = glide(room, "pushed", 1.4) === 1 ? 0.4 : 1;      // far away a small picture is enough
    const picture = room.strip("table", near.w * size, near.h * size, pen => { pen.scale(size, size); paintTable(pen, near.w, near.h); });
    brush.drawImage(picture, table.x - table.w / 2, table.y, table.w, table.h);
    drawHusks(brush, room);
    drawStacks(brush, room);
    if (!did(room, "pushed")) drawWork(brush, room, t);
  }

  // The mountain of corn husks, and the bowl of masa.
  function drawHusks(brush, room) {
    const mountain = room.strip("husks", 230, 150, paintHusks), hill = tableSpot(room, 0.06, 0.3), bowl = tableSpot(room, -0.68, 0.24);
    brush.drawImage(mountain, hill.x - 115 * hill.size, hill.y - 128 * hill.size, 230 * hill.size, 150 * hill.size);
    brush.save();
    brush.translate(bowl.x, bowl.y);
    brush.scale(bowl.size, bowl.size);
    kit.inked(brush, () => oval(brush, 0, -20, 50, 17), "#fbeecb", 4, INK);
    kit.inked(brush, () => { brush.moveTo(-50, -18); brush.quadraticCurveTo(-44, 26, 0, 27); brush.quadraticCurveTo(44, 26, 50, -18); brush.quadraticCurveTo(0, 8, -50, -18); }, "#4c86c6", 4, INK);
    line(brush, -34, 0, -24, 14, 4, "rgba(255, 255, 255, .45)");
    line(brush, 14, -26, 40, -62, 7, INK);
    line(brush, 14, -26, 40, -62, 3.5, "#c98a4b");
    brush.restore();
  }

  // Your three, and her nine. Each one jumps onto its pile.
  const PILE = [[-1, 0], [0, 0], [1, 0], [2, 0], [-0.5, 1], [0.5, 1], [1.5, 1], [0, 2], [1, 2]];
  function drawStacks(brush, room) {
    const { my } = room, yours = tableSpot(room, -0.63, 0.88), hers = tableSpot(room, 0.46, 0.88), from = tableSpot(room, -0.32, 0.62), hands = tableSpot(room, 0.32, 0.1);
    my.tied.forEach((when, i) => land(brush, room, when, 0.4, from, yours, [[-0.55, 0], [0.55, 0], [0, 1]][i]));
    for (let j = 0; j < MY_TAMALES * HER_HANDS; j++) {
      const when = my.tied[Math.floor(j / HER_HANDS)];
      if (when !== undefined) land(brush, room, when + 0.1 + (j % HER_HANDS) * 0.3, 0.35, hands, hers, PILE[j % PILE.length]);
    }
  }
  function land(brush, room, when, seconds, from, to, [across, up]) {
    const way = clamp((room.time - when) / seconds);
    if (way <= 0) return;
    const x = to.x + across * 50 * to.size, y = to.y - up * 24 * to.size, squash = way === 1 ? clamp(1 - (room.time - when - seconds) / 0.18) : 0;
    drawTamal(brush, between(from.x, x, way), between(from.y, y, way) - Math.sin(way * Math.PI) * 70 * to.size + squash * 3 * to.size, to.size, (1 - way) * -1.2);
  }

  // A finished tamal: a husk with a ribbon of husk around it.
  function drawTamal(brush, x, y, size, turn) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.rotate(turn);
    kit.inked(brush, () => { brush.moveTo(-24, -11); brush.lineTo(12, -11); brush.lineTo(27, -13); brush.lineTo(23, -3); brush.lineTo(28, 5); brush.lineTo(12, 11); brush.lineTo(-24, 11); brush.quadraticCurveTo(-29, 0, -24, -11); }, "#f3dca4", 3.4, INK);
    line(brush, -20, -4, 8, -4, 1.8, "#cfa964");
    line(brush, -20, 4, 8, 4, 1.8, "#cfa964");
    line(brush, 10, -10, 10, 10, 7, INK);
    line(brush, 10, -10, 10, 10, 3.6, "#d9a24e");
    brush.restore();
  }

  // The husk in front of you, big enough for a thumb. And her quick hands on the other side.
  function drawWork(brush, room, t) {
    const spot = tableSpot(room, -0.32, 0.62), came = soft(clamp((room.time - room.my.husk.since) / 0.35)), hand = room.beat.hand === "fallFold";
    if (!hand && !room.my.tied.length) return drawOpenHusk(brush, spot, [0, 0], 1);
    if (!hand) return;
    const { left, right } = room.my, fresh = !room.my.husk.flaps && room.my.tied.length ? came : 1;
    const from = tableSpot(room, 0, 0.2);
    drawOpenHusk(brush, { ...spot, x: between(from.x, spot.x, fresh), y: between(from.y, spot.y, fresh) }, [left, right], fresh);
    const hers = tableSpot(room, 0.42, 0.2), quick = (t * 2.2) % 1;
    drawOpenHusk(brush, { ...hers, size: hers.size * 0.5 }, [clamp(quick * 3), clamp(quick * 3 - 1)], 1);
  }

  // Seen from above: the husk, the masa, the red chile. sides says how far each side is folded.
  function drawOpenHusk(brush, { x, y, size }, [left, right], grown) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size * (0.5 + grown * 0.5), size * (0.5 + grown * 0.5));
    const tail = () => { brush.moveTo(-40, -58); brush.quadraticCurveTo(0, -66, 40, -58); brush.lineTo(40, 34); brush.lineTo(12, 78); brush.lineTo(-12, 78); brush.lineTo(-40, 34); brush.closePath(); };
    kit.inked(brush, tail, "#f0d79a", 4, INK);
    for (const side of [-1, 1]) drawFlap(brush, side, side < 0 ? left : right, true);
    if (left < 0.5 || right < 0.5) {
      kit.inked(brush, () => kit.roundBox(brush, -34, -46, 68, 78, 14), "#fdf1cd", 2.6, "#d8b878");
      kit.inked(brush, () => kit.roundBox(brush, -10, -38, 20, 62, 9), "#c04a2e", 2.6, "#8a2f22");
      for (let i = 0; i < 5; i++) box(brush, -6 + (i % 2) * 7, -32 + i * 11, 4, 4, i % 2 ? "#7fb45a" : "#f0a04a");
    }
    for (const side of [-1, 1]) drawFlap(brush, side, side < 0 ? left : right, false);
    brush.restore();
  }

  // One side of the husk. It turns around its crease like the page of a book.
  function drawFlap(brush, side, folded, below) {
    const turn = Math.cos(folded * Math.PI);
    if (below !== turn > 0) return;
    brush.save();
    brush.translate(side * 38, 0);
    brush.scale(turn * side, 1);
    kit.inked(brush, () => { brush.moveTo(0, -58); brush.quadraticCurveTo(30, -62, 54, -46); brush.quadraticCurveTo(52, 6, 0, 36); brush.closePath(); }, turn > 0 ? "#f5e0ab" : "#e6c680", 4, INK);
    for (const x of [14, 28, 41]) line(brush, x, -50, x * 0.7, 24 - x * 0.7, 2, "#cfa964");
    brush.restore();
  }


  // ==========================================================
  //  8. THE PAINTINGS. Each one is made once and then only copied.
  // ==========================================================

  function shape(pen, color, trace) { pen.beginPath(); trace(); pen.fillStyle = color; pen.fill(); }
  function thing(pen, x, y, w, h, r, color, details, wide = 1.8) {
    const trace = () => kit.roundBox(pen, x, y, w, h, r);
    if (details) kit.toy(pen, trace, color, wide, INK, details); else kit.inked(pen, trace, color, wide, INK);
  }
  function fade(pen, x1, y1, x2, y2, colors) {
    const paint = pen.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }

  // ---------- night ----------

  function paintNight(pen, area) {
    pen.fillStyle = fade(pen, 0, area.top, 0, 10, ["#15133a", "#1d1a44", "#3b2f63", "#5b4378"]);
    pen.fillRect(area.left, area.top, area.right - area.left, area.bottom - area.top);
    for (let i = 0; i < 70; i++) {
      const x = area.left + hash(i, 11) * (area.right - area.left), y = -200 - hash(i, 12) * Math.max(230, -area.top - 200);
      shape(pen, "rgba(255, 244, 214, " + (0.25 + hash(i, 13) * 0.6) + ")", () => circle(pen, x, y, 0.6 + hash(i, 14) * 1));
    }
  }

  function paintMoon(pen, x, y) {
    glow(pen, x, y, 62, "255, 240, 200", 0.5);
    shape(pen, "#fff1c8", () => circle(pen, x, y, 17));
    shape(pen, "rgba(214, 186, 140, .45)", () => { circle(pen, x - 5, y - 4, 4); circle(pen, x + 5, y + 5, 3); circle(pen, x + 6, y - 7, 2); });
  }

  // The roofs of the next street, with other people's windows.
  function paintFarRoofs(pen, area) {
    for (let i = Math.floor(area.left / 62) - 1; i * 62 < area.right; i++) {
      const x = i * 62, tall = 176 + hash(i, 21) * 46, color = mix("#2c2352", "#3a2d61", hash(i, 22));
      box(pen, x, -tall, 63, tall + area.bottom, color);
      box(pen, x - 2, -tall - 4, 66, 5, lighter(color, 0.08));
      if (hash(i, 23) > 0.5) box(pen, x + 40, -tall - 20, 9, 18, color);
      for (let k = 0; k < 9; k++) if (hash(k, i + 24) > 0.52) box(pen, x + 10 + (k % 3) * 17, -tall + 16 + Math.floor(k / 3) * 26, 8, 12, hash(k, i + 25) > 0.4 ? "rgba(255, 217, 138, .75)" : "rgba(255, 190, 110, .4)");
    }
  }

  // ---------- the street ----------

  const HOUSES = [                       // middle, wide, tall, brick, door
    [-316, 128, 226, "#96463f", "#f2b84b"], [-180, 124, 244, "#b4513c", "#2f8f83"], [-46, 126, 222, "#c08a55", "#8c4a6e"], [102, 118, 238, "#8a4a48", "#4c86c6"],
    [416, 126, 230, "#b7714f", "#2f6f8f"], [552, 124, 246, "#96463f", "#e8705a"], [690, 130, 224, "#c08a55", "#5a7a4a"]
  ];

  function paintStreet(pen, area) {
    const lit = [];
    paintNight(pen, area);
    paintMoon(pen, STREET.house - 92, Math.max(area.top + 96, -292));
    paintFarRoofs(pen, area);
    for (const [i, house] of HOUSES.entries()) if (house[0] + 90 > area.left && house[0] - 90 < area.right) paintHouse(pen, ...house, i, lit);
    paintHerHouse(pen, lit);
    paintSidewalk(pen, area);
    paintDusk(pen, area);                                                            // evening falls on all of it...
    for (const one of lit) paintLitWindow(pen, ...one);                              // ...and then the windows light up
    for (const x of [-116, 26, 172, 350, 484, 622]) paintLightPatch(pen, x + 20);
    for (const [x, tall] of [[-54, 150], [392, 168], [-250, 150], [622, 150]]) paintTree(pen, x, tall);
    paintLamps(pen, area);
  }

  // Multiply makes everything darker and more blue, but keeps the bricks.
  function paintDusk(pen, area) {
    pen.save();
    pen.globalCompositeOperation = "multiply";
    pen.fillStyle = fade(pen, 0, -300, 0, 20, ["#ffffff", "#8177b4", "#8579b2", "#9280ae", "#a487aa"]);
    pen.fillRect(area.left, -300, area.right - area.left, area.bottom + 300);
    pen.restore();
  }

  function paintBricks(pen, x, y, w, h, brick, seed) {
    box(pen, x, y, w, h, brick);
    for (let row = 0; row * 5.2 < h; row++) for (let i = 0; i * 12 < w; i++) {
      const color = hash(row * 40 + i, seed), left = x + i * 12 + (row % 2 ? 6 : 0);
      if (left + 11 > x + w) continue;
      if (color > 0.45) box(pen, left, y + row * 5.2 + 0.6, 11, 4.2, color > 0.75 ? lighter(brick, 0.1) : darker(brick, 0.12));
    }
  }

  function paintCornice(pen, x, top, w, color) {
    thing(pen, x - 5, top, w + 10, 7, 1.5, lighter(color, 0.2), null, 1.6);
    thing(pen, x - 2, top + 7, w + 4, 11, 1, color, null, 1.6);
    for (let i = 5; i < w - 4; i += 12) box(pen, x + i, top + 9, 5, 8, lighter(color, 0.26));
    box(pen, x, top + 19, w, 5, "rgba(43, 27, 51, .28)");
  }

  // A brick two-flat: one family upstairs, one downstairs, and steps to sit on.
  function paintHouse(pen, middle, w, tall, brick, door, seed, lit) {
    const x = middle - w / 2;
    paintBricks(pen, x, -tall, w, tall, brick, seed + 30);
    paintBricks(pen, x + 8, -tall + 24, w * 0.54, tall - 24, lighter(brick, 0.08), seed + 50);
    box(pen, x + 8 + w * 0.54, -tall + 24, 5, tall - 24, "rgba(43, 27, 51, .28)");
    paintCornice(pen, x, -tall, w, pick(["#4f6d5e", "#7a4c3c", "#5c6076"], seed, 6));
    for (const [n, y] of [-tall + 40, -tall * 0.44].entries()) {
      for (const k of [0, 1]) window_(pen, x + 18 + k * w * 0.26, y, 21, 44, seed * 9 + n * 3 + k, lit);
      if (n === 0) window_(pen, x + w - 34, y, 21, 44, seed * 9 + 7, lit);
    }
    box(pen, x, -26, w, 4, STONE);
    paintSteps(pen, x + w - 24, 26, door, lit);
  }

  function window_(pen, x, y, w, h, seed, lit) {
    box(pen, x - 3, y - 6, w + 6, 6, STONE);
    box(pen, x - 1.5, y - 1.5, w + 3, h + 3, INK);
    box(pen, x, y, w, h, "#3a3358");
    box(pen, x - 4, y + h, w + 8, 4, STONE);
    lit.push([x, y, w, h, seed]);
  }

  // Curtains, a plant on the sill, a lamp. Everybody on this block left the light on.
  function paintLitWindow(pen, x, y, w, h, seed) {
    const bright = hash(seed, 41) > 0.3;
    pen.fillStyle = fade(pen, 0, y, 0, y + h, bright ? ["#ffe3a0", "#f6b767"] : ["#c98f6b", "#94607a"]);
    pen.fillRect(x, y, w, h);
    const cloth = pick(["#e86f61", "#fff0d2", "#7fb8a8", "#f0c070", "#c986a8"], seed, 42);
    for (const side of [0, 1]) shape(pen, mix(cloth, "#d98a5a", 0.25), () => polygon(pen, side ? [x + w, y, x + w * 0.62, y, x + w * 0.8, y + h, x + w, y + h] : [x, y, x + w * 0.38, y, x + w * 0.2, y + h, x, y + h]));
    if (hash(seed, 43) > 0.55) { shape(pen, "#3f7a55", () => { circle(pen, x + w / 2, y + h - 11, 5); circle(pen, x + w / 2 + 4, y + h - 15, 4); }); box(pen, x + w / 2 - 3, y + h - 7, 7, 7, "#b8553c"); }
    line(pen, x, y + h * 0.48, x + w, y + h * 0.48, 1.8, INK);
    if (bright) glow(pen, x + w / 2, y + h / 2, w * 1.5, "255, 205, 120", 0.3);
  }

  function paintSteps(pen, x, wide, door, lit) {
    thing(pen, x - wide / 2 - 2, -104, wide + 4, 78, 1.5, STONE, null, 1.5);
    thing(pen, x - wide / 2 + 1, -98, wide - 2, 72, 1, door, null, 1.5);
    lit.push([x - 6, -91, 12, 20, 3]);
    for (let i = 0; i < 4; i++) thing(pen, x - wide / 2 - 4 - i * 2.4, -27 + i * 6.8, wide + 8 + i * 4.8, 7, 1, i % 2 ? STONE : lighter(STONE, 0.18), null, 1.3);
  }

  // Doña Meche's house: brown brick, a green door, and her kitchen window right above it.
  function paintHerHouse(pen, lit) {
    const x = STREET.house - 78, w = 156, tall = 252, d = STREET.house;
    paintBricks(pen, x, -tall, w, tall, HER_BRICK, 77);
    paintCornice(pen, x, -tall, w, "#3f6f5c");
    for (const side of [-1, 1]) {
      window_(pen, d + side * 54 - 13, -tall + 44, 26, 50, 60 + side, lit);
      window_(pen, d + side * 54 - 13, -112, 26, 52, 64 + side, lit);
    }
    thing(pen, d - 32, STREET.windowTop - 9, 64, 9, 1.5, STONE, null, 1.6);
    box(pen, d - 29, STREET.windowTop - 1.5, 58, 61, INK);
    shape(pen, STONE, () => { pen.moveTo(d - 27, -104); pen.arc(d, -108, 27, Math.PI, 0); pen.lineTo(d + 27, STREET.porch); pen.lineTo(d - 27, STREET.porch); });
    pen.strokeStyle = INK;
    pen.lineWidth = 1.6;
    pen.stroke();
    shape(pen, "#7fb8c4", () => { pen.moveTo(d - 19, -107); pen.arc(d, -107, 19, Math.PI, 0); pen.closePath(); });
    pen.stroke();
    for (const turn of [0.75, 0.5, 0.25]) line(pen, d, -107, d + Math.cos(turn * Math.PI) * 19, -107 - Math.sin(turn * Math.PI) * 19, 1.3, INK);
    for (let i = 0; i < 4; i++) thing(pen, d - 30 - i * 7, STREET.porch + i * 7, 60 + i * 14, 7.4, 1, i % 2 ? STONE : lighter(STONE, 0.2), null, 1.5);
    for (const side of [-1, 1]) {                                                    // the railing
      kit.inkedLine(pen, d + side * 28, -58, d + side * 58, -30, 1.4, "#4a4660");
      kit.inkedLine(pen, d + side * 28, -58, d + side * 28, -28, 1.4, "#4a4660");
      kit.inkedLine(pen, d + side * 58, -30, d + side * 58, 0, 1.4, "#4a4660");
    }
  }

  function paintSidewalk(pen, area) {
    const wide = area.right - area.left;
    box(pen, area.left, -3, wide, 22, "#d6c9c0");
    box(pen, area.left, -3, wide, 3, "#efe4d6");
    for (let x = Math.floor(area.left / 58) * 58; x < area.right; x += 58) line(pen, x + 6, -1, x, 19, 1.3, "#a89aa0");
    box(pen, area.left, 19, wide, 7, "#a99ca4");
    box(pen, area.left, 26, wide, area.bottom - 20, "#6e6480");
    for (let i = 0; i < 90; i++) {
      const x = area.left + hash(i, 31) * wide, y = 2 + hash(i, 32) * hash(i, 33) * 100;
      shape(pen, pick(["#e08a3a", "#c9603a", "#e8b04a"], i, 34), () => oval(pen, x, y, 3.4, 1.4));
    }
    pen.fillStyle = fade(pen, 0, 30, 0, 118, ["rgba(43, 27, 60, 0)", "rgba(33, 20, 50, .8)"]);
    pen.fillRect(area.left, 26, wide, area.bottom);
  }

  function paintLightPatch(pen, x) {
    shape(pen, "rgba(255, 210, 130, .2)", () => polygon(pen, [x - 22, -2, x + 14, -2, x + 4, 18, x - 46, 18]));
  }

  // Half bare: branches first, then the few leaves that still hold on.
  function paintTree(pen, x, tall) {
    const twig = (fromX, fromY, turn, long, wide, deep) => {
      const toX = fromX + Math.cos(turn) * long, toY = fromY + Math.sin(turn) * long;
      line(pen, fromX, fromY, toX, toY, wide, "#4a3350");
      if (deep === 0) { if (hash(toX, toY) > 0.45) shape(pen, pick(["#e08a3a", "#d06a3a", "#eab04a"], Math.round(toX), 5), () => oval(pen, toX, toY, 4.4, 2.8)); return; }
      for (const side of [-0.55, 0.12, 0.62]) twig(toX, toY, turn + side * (0.8 + hash(toX, deep) * 0.5), long * 0.66, wide * 0.6, deep - 1);
    };
    twig(x, 2, -Math.PI / 2, tall * 0.42, 8, 3);
    shape(pen, "#4a3350", () => polygon(pen, [x - 8, 3, x - 3.4, -26, x + 3.4, -26, x + 8, 3]));
  }

  // The string of lamps from the night with the whistles. They are all still on.
  function paintLamps(pen, area) {
    for (let x = -368; x < area.right; x += 236) {
      if (x + 236 < area.left) continue;
      const lampY = part => -126 + Math.sin(part * Math.PI) * 16;
      pen.strokeStyle = INK;
      pen.lineWidth = 1.5;
      pen.beginPath();
      for (let i = 0; i <= 20; i++) pen.lineTo(x + 236 * i / 20, lampY(i / 20));
      pen.stroke();
      for (let i = 0; i < 9; i++) {
        const lx = x + 236 * (i + 0.5) / 9, ly = lampY((i + 0.5) / 9) + 5;
        glow(pen, lx, ly, 17, "255, 214, 120", 0.55);
        kit.inked(pen, () => oval(pen, lx, ly, 3.6, 4.4), "#ffdf7a", 1.2, INK);
      }
    }
  }

  // ---------- the kitchen, cut open like a doll house ----------

  function paintKitchen(pen, area) {
    const { left, right, ceiling, front } = KITCHEN, wide = right - left;
    paintNight(pen, area);
    paintMoon(pen, -124, Math.max(area.top + 100, -284));
    paintFarRoofs(pen, area);
    paintBricks(pen, left - 16, ceiling - 40, wide + 32, area.bottom - ceiling + 40, HER_BRICK, 78);
    paintRoof(pen);
    paintDownstairs(pen, area);
    pen.save();
    pen.beginPath();
    pen.rect(left, ceiling, wide, front - ceiling);
    pen.clip();
    paintWall(pen);
    paintDoorway(pen);
    paintWindowNight(pen);
    paintShelf(pen);
    paintStove(pen);
    paintCorner(pen);
    paintFloor(pen);
    paintLamplight(pen);
    pen.restore();
    pen.strokeStyle = INK;
    pen.lineWidth = 3;
    pen.strokeRect(left, ceiling, wide, front - ceiling);
  }

  function paintRoof(pen) {
    const { left, right, ceiling } = KITCHEN, top = ceiling - 40, wide = right - left;
    thing(pen, left - 22, top - 8, wide + 44, 9, 2, STONE);
    box(pen, left - 16, ceiling - 9, wide + 32, 6, "#6b3f34");
    const x = KITCHEN.stove;                                                         // the chimney over her stove
    paintBricks(pen, x - 13, top - 44, 26, 38, "#a8604a", 79);
    pen.strokeStyle = INK;
    pen.lineWidth = 1.8;
    pen.strokeRect(x - 13, top - 44, 26, 38);
    thing(pen, x - 17, top - 51, 34, 8, 2, STONE);
  }

  // The floor she stands on, and the top of the house below: her green door and its round window.
  function paintDownstairs(pen, area) {
    const { left, right, front } = KITCHEN;
    thing(pen, left - 20, front, right - left + 40, 10, 2, "#c98a4b", null, 2);
    for (let x = left; x < right; x += 26) box(pen, x, front + 2, 1.4, 6, "#8f5628");
    for (const x of [-150, -34, 84]) {
      thing(pen, x - 24, front + 30, 48, 7, 1.5, STONE);
      thing(pen, x - 20, front + 37, 40, 60, 2, "#e9ab62", () => {
        for (const side of [-1, 1]) shape(pen, "#c8606a", () => polygon(pen, [x + side * 21, front + 36, x + side * 4, front + 36, x + side * 13, front + 100, x + side * 21, front + 100]));
      });
      line(pen, x, front + 37, x, front + 97, 2, INK);
    }
    pen.fillStyle = fade(pen, 0, front + 10, 0, Math.max(area.bottom, front + 40), ["rgba(43, 27, 60, .35)", "rgba(33, 20, 50, .86)"]);
    pen.fillRect(area.left, front + 10, area.right - area.left, area.bottom);
  }

  function paintWall(pen) {
    const { left, right, ceiling, back } = KITCHEN, wide = right - left;
    box(pen, left, ceiling, wide, back - ceiling, "#f0c987");
    for (let x = left + 9; x < right; x += 18) box(pen, x, ceiling, 5, back - ceiling, "rgba(255, 240, 205, .22)");
    box(pen, left, -78, wide, back + 78, "#dfa367");                                 // the lower part is a bit darker
    for (let x = left + 4; x < right; x += 14) box(pen, x, -76, 1.2, back + 76, "rgba(140, 76, 44, .25)");
    box(pen, left, -81, wide, 4, "#a9623a");
    box(pen, left, back - 7, wide, 7, "#a9623a");
    box(pen, left, ceiling, wide, 7, "#fbe6bf");
    paintGarland(pen);
  }

  // Cut paper on a string. She never takes it down.
  function paintGarland(pen) {
    const colors = ["#e4572e", "#17a08a", "#f2b134", "#c9517f", "#4c86c6"];
    for (let i = 0; i < 17; i++) {
      const x = KITCHEN.left + 14 + i * 26, sag = Math.sin((i % 6) / 6 * Math.PI) * 7, y = KITCHEN.ceiling + 11 + sag;
      line(pen, x - 4, y, x + 22, y + (Math.sin(((i + 1) % 6) / 6 * Math.PI) * 7 - sag), 0.9, "#7a4a3a");
      shape(pen, colors[i % 5], () => { polygon(pen, [x, y, x + 18, y, x + 18, y + 15, x + 13.5, y + 12, x + 9, y + 16, x + 4.5, y + 12, x, y + 15]); });
      shape(pen, "rgba(255, 236, 200, .85)", () => { circle(pen, x + 9, y + 6.4, 2.2); circle(pen, x + 4, y + 8, 1.1); circle(pen, x + 14, y + 8, 1.1); });
    }
  }

  // The night outside, behind the glass.
  function paintWindowNight(pen) {
    const x = KITCHEN.window, top = KITCHEN.sill - 62;
    pen.save();
    pen.beginPath();
    pen.rect(x - 31, top, 62, 62);
    pen.clip();
    box(pen, x - 31, top, 62, 62, "#48395f");
    box(pen, x - 31, top, 62, 24, "#3b2f63");
    for (const [hx, w, h, seed] of [[-33, 24, 30, 1], [-10, 22, 38, 2], [11, 24, 26, 3]]) {
      box(pen, x + hx, top + 62 - h, w, h, seed % 2 ? "#352a55" : "#2f254d");
      for (let k = 0; k < 6; k++) if (hash(k, seed) > 0.35) box(pen, x + hx + 4 + (k % 2) * 9, top + 68 - h + Math.floor(k / 2) * 10, 4.5, 6, LIGHT);
    }
    pen.restore();
  }

  // The way to the stairs.
  function paintDoorway(pen) {
    const x = KITCHEN.door, back = KITCHEN.back;
    thing(pen, x - 33, -152, 66, 152 + back, 2, "#c98a4b");
    thing(pen, x - 27, -146, 54, 146 + back, 1, "#7a5478", () => {
      box(pen, x - 27, -146, 54, 60, "rgba(255, 214, 140, .22)");
      for (let i = 0; i < 5; i++) box(pen, x - 27, back - 40 + i * 9, 54 - i * 7, 9, i % 2 ? "#5e3f62" : "#6a4a70");
      line(pen, x - 27, -84, x + 18, back - 30, 3.5, "#3b2742");
      for (let i = 0; i < 4; i++) line(pen, x - 20 + i * 11, -78 + i * 8, x - 20 + i * 11, back - 14, 2, "#3b2742");
    });
    thing(pen, x + 40, -134, 22, 28, 1.5, "#fff4e1", () => {                          // a calendar with a marigold on it
      box(pen, x + 40, -134, 22, 14, "#7fb8a8");
      shape(pen, MARIGOLD, () => circle(pen, x + 51, -127, 4.4));
      for (let i = 0; i < 12; i++) box(pen, x + 43 + (i % 4) * 4.4, -117 + Math.floor(i / 4) * 3.4, 2.6, 1.8, "#b9a58c");
    }, 1.4);
  }

  // The shelf over the table: her radio, beans, chiles, coffee.
  function paintShelf(pen) {
    const x = KITCHEN.table, y = -112;
    for (const side of [-34, 34]) shape(pen, "#7a4a2c", () => polygon(pen, [x + side - 2, y + 4, x + side + 2, y + 4, x + side + 2, y + 16]));
    thing(pen, x - 44, y, 88, 5.5, 1.5, "#a9623a");
    const jars = [["#7a3b2e", -36], ["#d8b45a", -22]];
    for (const [color, dx] of jars) {
      thing(pen, x + dx - 6, y - 21, 12, 21, 2.5, "#e8f0ea", () => box(pen, x + dx - 6, y - 14, 12, 14, color), 1.5);
      thing(pen, x + dx - 6.5, y - 25, 13, 5, 1.5, "#c9517f", null, 1.4);
    }
    kit.inkedLine(pen, x - 2, y - 28, x - 10, y - 50, 1, "#c9ced8");                  // the antenna
    thing(pen, x - 8, y - 29, 44, 29, 5, "#e4572e", () => { box(pen, x - 8, y - 8, 44, 8, "rgba(43, 18, 48, .2)"); box(pen, x - 6, y - 27, 40, 2, "rgba(255, 255, 255, .4)"); });
    thing(pen, x - 4, y - 24, 19, 19, 9.5, "#fbe6bf", () => { for (let i = 0; i < 5; i++) box(pen, x - 3, y - 21 + i * 3.6, 17, 1.4, "#7a4a3a"); }, 1.4);
    for (const dx of [20, 28]) kit.inked(pen, () => circle(pen, x + dx, y - 8, 2.4), "#fff4e1", 1.2, INK);
    paintChiles(pen, x + 58, -154);
  }

  // Red chiles on a string, next to the window.
  function paintChiles(pen, x, top) {
    line(pen, x, top - 8, x, top + 4, 1.4, "#7a4a2c");
    for (let i = 0; i < 11; i++) {
      const y = top + i * 4.6, side = i % 2 ? 1 : -1;
      kit.inked(pen, () => { pen.moveTo(x, y); pen.quadraticCurveTo(x + side * 9, y + 2, x + side * 8, y + 13); pen.quadraticCurveTo(x + side * 2, y + 9, x, y); }, i % 3 ? "#b8322c" : "#d8482f", 1.1, INK);
    }
  }

  function paintStove(pen) {
    const x = KITCHEN.stove, floor = 2;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {                  // blue and white tiles behind the stove
      const tx = x - 49 + i * 14, ty = -124 + row * 14;
      box(pen, tx, ty, 13.2, 13.2, (i + row) % 2 ? "#fff4e1" : "#bfe0ea");
      shape(pen, (i + row) % 2 ? "#3f7cc0" : "#e08a3a", () => kit.star(pen, tx + 6.6, ty + 6.6, 4, 5, 2.2, 0));
    }
    thing(pen, x - 35, -66, 70, 14, 3, "#e9dfce", () => { for (const dx of [-24, -12, 12, 24]) shape(pen, INK, () => circle(pen, x + dx, -59, 2.6)); });
    thing(pen, x - 35, -52, 70, 52 + floor, 4, "#fbf2e2", () => {
      box(pen, x + 20, -52, 15, 60, "rgba(43, 18, 48, .1)");
      box(pen, x - 35, -52, 70, 5, "#cfc3b2");
    });
    thing(pen, x - 26, -40, 52, 30, 4, "#5a3a3c", () => { box(pen, x - 26, -40, 52, 30, "#e8823a"); box(pen, x - 26, -40, 52, 12, "#c8562e"); for (let i = 0; i < 4; i++) box(pen, x - 26, -34 + i * 7, 52, 1.6, "rgba(60, 24, 30, .7)"); });
    thing(pen, x - 22, -46, 44, 3.6, 1.8, "#9aa6b8", null, 1.4);
    thing(pen, x - 18, -90, 48, 37, 6, "#4c86c6", () => {                            // the big blue pot with white spots
      for (let i = 0; i < 46; i++) shape(pen, "rgba(240, 250, 255, .85)", () => circle(pen, x - 18 + hash(i, 61) * 48, -90 + hash(i, 62) * 37, 0.5 + hash(i, 63) * 0.7));
      box(pen, x + 17, -90, 14, 40, "rgba(43, 18, 48, .24)");
      box(pen, x - 14, -88, 4, 30, "rgba(255, 255, 255, .3)");
    });
    for (const side of [-1, 1]) thing(pen, x + 6 + side * 26 - 4, -80, 8, 7, 3, "#2f2a3a", null, 1.4);
    paintLamp(pen, x - 22);
  }

  // The lamp over the stove. All the light in this kitchen comes from here.
  function paintLamp(pen, x) {
    line(pen, x, KITCHEN.ceiling, x, -158, 1.8, INK);
    kit.inked(pen, () => { pen.moveTo(x - 21, -140); pen.quadraticCurveTo(x - 17, -157, x - 5, -159); pen.lineTo(x + 5, -159); pen.quadraticCurveTo(x + 17, -157, x + 21, -140); pen.closePath(); }, "#17806f", 1.8, INK);
    line(pen, x - 13, -146, x - 7, -154, 2, "rgba(255, 255, 255, .5)");
    shape(pen, "#fff6d0", () => oval(pen, x, -140, 17, 3.4));
    pen.strokeStyle = INK;
    pen.lineWidth = 1.5;
    pen.stroke();
  }

  // Right of the stove: the sink, cups on hooks, a dish towel.
  function paintCorner(pen) {
    const x = KITCHEN.stove + 40;
    thing(pen, x, -54, 48, 56, 2, "#7fb8a8", () => { box(pen, x, -48, 48, 3, "rgba(43, 18, 48, .2)"); });
    thing(pen, x - 1, -57, 52, 6, 2, "#efe3cd");
    thing(pen, x + 6, -42, 34, 36, 2, "#94cab9", null, 1.4);
    kit.inked(pen, () => circle(pen, x + 34, -24, 1.8), "#ffd23f", 1, INK);
    thing(pen, x + 12, -44, 14, 24, 1, "#fff4e1", () => { box(pen, x + 12, -28, 14, 3, "#e4572e"); shape(pen, "#c9517f", () => circle(pen, x + 19, -35, 2.6)); }, 1.3);
    kit.inkedLine(pen, x + 34, -57, x + 34, -74, 2, "#c9ced8");
    kit.inkedLine(pen, x + 34, -74, x + 24, -72, 2, "#c9ced8");
    thing(pen, x - 2, -116, 46, 4, 1, "#a9623a", null, 1.4);
    ["#e4572e", "#f2b134", "#4c86c6"].forEach((color, i) => { line(pen, x + 7 + i * 14, -112, x + 7 + i * 14, -108, 1.2, INK); thing(pen, x + 2 + i * 14, -108, 10, 10, 2.5, color, null, 1.3); });
    for (const [dx, color] of [[3, "#fff4e1"], [17, "#bfe0ea"], [31, "#fff4e1"]]) kit.inked(pen, () => circle(pen, x + dx + 5, -125, 8.4), color, 1.4, INK);
  }

  // Old clay tiles. All the lines run to one far away point.
  function paintFloor(pen) {
    const { left, right, back, front } = KITCHEN, middle = -30, far = back - 70;
    pen.fillStyle = fade(pen, 0, back, 0, front, ["#9c5238", "#c06f48"]);
    pen.fillRect(left, back, right - left, front - back);
    const rows = [0, 0.16, 0.38, 0.66, 1], at = (x, part) => middle + (x - middle) * (back + (front - back) * part - far) / (back - far);
    for (let r = 0; r < 4; r++) for (let i = -14; i < 14; i++) if (hash(i, r + 70) > 0.4) {
      const x = middle + i * 22, y1 = back + (front - back) * rows[r], y2 = back + (front - back) * rows[r + 1];
      shape(pen, hash(i, r + 71) > 0.5 ? "rgba(255, 214, 160, .16)" : "rgba(80, 30, 34, .12)", () => polygon(pen, [at(x, rows[r]), y1, at(x + 22, rows[r]), y1, at(x + 22, rows[r + 1]), y2, at(x, rows[r + 1]), y2]));
    }
    for (let i = -14; i <= 14; i++) line(pen, at(middle + i * 22, 0), back, at(middle + i * 22, 1), front, 1, "rgba(86, 38, 36, .5)");
    for (const part of rows.slice(1, 4)) line(pen, left, back + (front - back) * part, right, back + (front - back) * part, 1, "rgba(86, 38, 36, .5)");
  }

  // Warm and bright near the lamp, plum in the corners. Then the pool of light on the floor.
  function paintLamplight(pen) {
    const x = KITCHEN.stove - 40, y = -120;
    pen.save();
    pen.globalCompositeOperation = "multiply";
    const dark = pen.createRadialGradient(x - 40, y + 60, 60, x - 40, y + 50, 330);
    dark.addColorStop(0, "#ffffff");
    dark.addColorStop(0.45, "#f3d9c2");
    dark.addColorStop(1, "#8a6590");
    pen.fillStyle = dark;
    pen.fillRect(KITCHEN.left, KITCHEN.ceiling, 460, 240);
    pen.restore();
    glow(pen, x + 18, y - 14, 120, "255, 226, 150", 0.55);
    pen.save();
    pen.translate(0, 6);
    pen.scale(1, 0.24);
    glow(pen, 10, 0, 140, "255, 226, 150", 0.55);
    pen.restore();
  }

  // ---------- the table, seen from close up ----------

  function paintTable(pen, w, h) {
    const top = h * TABLE_HIGH, inset = w * 0.07, hang = h * 0.13;
    pen.lineJoin = pen.lineCap = "round";
    for (const x of [inset * 0.7, w - inset * 0.7 - w * 0.06]) kit.inked(pen, () => kit.roundBox(pen, x, top, w * 0.06, h - top - 4, 6), "#7a4a2c", 5, INK);
    // the cloth that hangs down in front
    kit.toy(pen, () => { pen.moveTo(3, top - 2); pen.lineTo(3, top + hang); for (let i = 0; i < 11; i++) pen.quadraticCurveTo(3 + (w - 6) * (i + 0.5) / 11, top + hang * 1.45, 3 + (w - 6) * (i + 1) / 11, top + hang); pen.lineTo(w - 3, top - 2); pen.closePath(); }, "#137368", 5, INK, () => {
      box(pen, 0, top + hang * 0.62, w, hang * 0.22, "#ffd23f");
      box(pen, 0, top - 2, w, 9, "rgba(20, 10, 40, .25)");
    });
    // and the top
    kit.toy(pen, () => polygon(pen, [inset, 3, w - inset, 3, w - 3, top, 3, top]), "#1f9384", 5, INK, () => {
      for (let row = 0; row < 5; row++) for (let i = -5; i <= 5; i++) {
        const deep = (row + 0.5) / 5, x = w / 2 + (i + (row % 2 ? 0.5 : 0)) * w / 8 * (0.86 + 0.14 * deep), y = top * deep;
        paintClothFlower(pen, x, y, 0.62 + deep * 0.3, row + i);
      }
      box(pen, 0, 3, w, 8, "rgba(255, 255, 255, .22)");
      const shade = fade(pen, 0, 0, w, 0, ["rgba(20, 20, 60, .3)", "rgba(20, 20, 60, 0)", "rgba(255, 230, 150, .16)"]);
      pen.fillStyle = shade;
      pen.fillRect(0, 0, w, top);
    });
  }

  function paintClothFlower(pen, x, y, size, n) {
    const color = ["#f4b83f", "#f08a6a", "#f6e3b8"][((n % 3) + 3) % 3];
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size * 0.62);
    pen.globalAlpha = 0.75;
    for (const turn of [0.6, 2.5]) shape(pen, "#0f6b60", () => pen.ellipse(Math.cos(turn) * 19, Math.sin(turn) * 19, 9, 4, turn, 0, TAU));
    for (let i = 0; i < 6; i++) shape(pen, color, () => circle(pen, Math.cos(i * TAU / 6) * 9, Math.sin(i * TAU / 6) * 9, 6.4));
    shape(pen, "#a8452e", () => circle(pen, 0, 0, 5));
    pen.restore();
  }

  // One husk on top of the other, up to a mountain.
  function paintHusks(pen) {
    pen.lineJoin = pen.lineCap = "round";
    for (let i = 0; i < 34; i++) {
      const up = i / 34, x = 115 + (hash(i, 81) - 0.5) * 190 * (1 - up * 0.72), y = 128 - up * 98, turn = (hash(i, 82) - 0.5) * 2.2 + (x < 115 ? -0.5 : 0.5);
      pen.save();
      pen.translate(x, y);
      pen.rotate(turn);
      kit.inked(pen, () => { pen.moveTo(-13, 18); pen.quadraticCurveTo(-17, -14, -2, -26); pen.lineTo(5, -26); pen.quadraticCurveTo(17, -12, 13, 18); pen.quadraticCurveTo(0, 23, -13, 18); }, pick(["#f3dca4", "#ead092", "#f8e8bd", "#dfc27c"], i, 83), 3, INK);
      for (const dx of [-6, 0, 6]) line(pen, dx, 14, dx * 0.4, -18, 1.5, "rgba(168, 122, 60, .6)");
      pen.restore();
    }
  }


  addRoom("fallKitchen", { chapter: "fall", name: "Doña Meche's kitchen", music: null, place: "evening", calm: true, start, beats, step, draw });
})();
