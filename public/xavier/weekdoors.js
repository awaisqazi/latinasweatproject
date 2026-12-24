// ============================================================
//  THE DOORS OPEN: the second half of a week at the studio.
//
//  weeks.js has the paper with the plan. You press "Open the
//  doors", and then this file goes on:
//    1. the doors swing open
//    2. one class after the other runs in to its mats
//    3. your own class comes last, and one small thing goes wrong
//    4. after class: rest, gracias, one more week or good night
//  Everybody who comes is one light on the string over the doors.
//
//  In this file, from top to bottom:
//    tables to play with      the string over the doors
//    small helpers            the people, and the dog
//    the doors                the small surprises
//                             the hands, and the last page
//
//  Try this: change RUN_IN and see how fast they come, put
//  another mat into MATS, or a new line into SURPRISES.
// ============================================================

(() => {
  if (typeof Weeks === "undefined") return;                // no plan, no doors

  const { kit } = Art, { hash, inked, toy, line, box: fill, circle, oval, roundBox, polygon, glow, darker, lighter } = kit;

  // ---------- tables to play with ----------

  // Where the mats lie. Across: 0 is the left edge, 1 is the right edge. Down: 0 is the wall, 1 is your feet. Then how big the people are there.
  // The front row fills up first. Every row stands in the gaps of the row before, so you see everybody. Upright number four stands a little more to the left, a few steps away from Margarita.
  const PLACES = {
    up:   [[0.17, 0.44, 1.5], [0.5, 0.44, 1.5], [0.83, 0.44, 1.5], [0.3, 0.18, 1.15], [0.665, 0.18, 1.15], [0.17, 0.03, 1], [0.5, 0.03, 1], [0.24, 0.8, 1.6]],
    side: [[0.2, 0.55, 1.25], [0.4, 0.55, 1.25], [0.6, 0.55, 1.25], [0.1, 0.2, 1], [0.3, 0.2, 1], [0.5, 0.2, 1], [0.2, 0.02, 0.85], [0.4, 0.02, 0.85]],
    // A tablet or a computer: there is less room beside the door, so the mats lie closer together, and nobody stands in front of Margarita.
    near: [[0.105, 0.55, 1.1], [0.275, 0.55, 1.1], [0.445, 0.55, 1.1], [0.19, 0.2, 0.95], [0.36, 0.2, 0.95], [0.105, 0.02, 0.85], [0.275, 0.02, 0.85], [0.445, 0.02, 0.85]]
  };
  // Many hands made the room ready (weekhands.js)? Then the table, the pot and the boxes stand along the wall on the left. So the mats lie lower and more to the right, and nobody hides what the helpers made.
  // Upright the last three mats at the wall lie like steps, all of them to the left of number two. So nobody stands behind whoever asks for a mat.
  const READY_PLACES = {
    up:   [[0.17, 0.44, 1.5], [0.5, 0.44, 1.5], [0.83, 0.44, 1.5], [0.31, 0.66, 1.4], [0.675, 0.18, 1.15], [0.17, 0.88, 1.6], [0.485, 0, 1], [0.585, 0.09, 1]],
    side: [[0.26, 0.58, 1.15], [0.42, 0.58, 1.15], [0.58, 0.58, 1.15], [0.5, 0.2, 1], [0.37, 0.2, 1], [0.1, 0.58, 1.15], [0.65, 0.2, 1], [0.74, 0.58, 1.15]],
    // Near: number two is the mat with the dog. Whoever waits beside it needs free floor there, so nobody's face is behind them.
    near: [[0.105, 0.6, 1.1], [0.445, 0.6, 1.1], [0.275, 0.6, 1.1], [0.19, 0.39, 0.85], [0.36, 0.39, 0.85], [0.62, 0.8, 1.15], [0.6, 0.02, 0.85], [0.72, 0.39, 0.85]]
  };
  const NEAR = 1200;                     // a picture that is less wide than this gets the row "near"
  const LEADER = { up: [0.69, 0.9, 1.75], side: [0.84, 0.8, 1.5] };      // whoever teaches stands here
  const MATS = ["#e4572e", "#f2b134", "#17b890", "#4c86c6", "#7a5bb0", "#d9567a", "#f2803d", "#8a4f7d"];

  // What a class does. y yoga, d dance, s strong, c calm.
  const MOVES = { y: ["reachUp", "turnOut"], d: ["dance"], s: ["liftWeight", "reachUp"], c: ["breathe"] };
  const EACH_MOVE = 1.3;                 // seconds for one move
  const LATER = 0.12;                    // everybody does it a tiny bit later than the one before. That is the wave

  const SWING = 0.6;                     // seconds until the doors are open
  const CRACK = 0.12;                    // so far a helper opens them. 1 is all the way
  const WELCOME = 2.4;                   // the doors are open, and you wave
  const ONE_CLASS = 2;                   // a class of somebody else. A tap goes on
  const RUN_IN = 0.8, NEXT_ONE = 0.07;   // from the door to the mat, and from one person to the next
  const RUN_OUT = 0.5;                   // the class before runs off to the left
  const WALK_IN = 0.8, UNROLL = 0.3;     // the helpers ran off? Then Margarita and the first teacher come in, and then her long list rolls out
  const ROLL_OUT = 0.4;                  // a mat rolls out
  const FLY = 0.7;                       // a light flies up to the string
  const HELP_COMES = 6.5;                // nobody taps the surprise? Then after so many seconds it is good again by itself
  const CLASS_LONG = 5;                  // your class, when it happens right here
  const REST = 5, THANKS = 4;
  const NOT_YET = 0.7;                   // so long no touch counts, because it was meant for the page before

  const FULL = Weeks.FULL || 30;         // so many bulbs hang on the string
  const BEAM = 3;                        // so many full strings fit up on the beam
  const STRING = { up: { down: 24, sag: 32, next: 24, bulb: 7 }, side: { down: 9, sag: 12, next: 13, bulb: 7 } };
  const FULL_LONG = 2.6;                 // the string is full: it breathes, and then it goes up
  const FULL_WORDS = 3.2;                // so long you can read the words about it. Until then nobody says anything new, unless you tap
  // The first three full strings are gold. Number four takes the place of the oldest one, and it is pink. So are five and six. Then three teal ones, and then gold again.
  const STRING_COLORS = [{ bulb: "#ffe27a", light: "255, 214, 110" }, { bulb: "#ff9ec4", light: "255, 140, 190" }, { bulb: "#7fe6d6", light: "120, 235, 215" }];

  const SAY = {
    curious: "What's this? Oh. I like it!", many: "Look how many came!", yours: "Your class. They're all looking at you!", full: "The whole string! Look what you all made.", fullShort: "Look what you all made!",
    thanks: "¡Gracias!", found: "Everybody found a spot."
  };

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", DOOR = "#17706a", BRICK = "#bc7a58", FLOOR = "#dccfb8", LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

  // ---------- small helpers ----------

  const loft = () => CHAPTERS.nextpage.loft;               // the room of The Next Page: its walls, its mats, its quiet
  const px = howMany => howMany / view.scale;              // from real pixels to steps of the picture
  const smooth = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p); };
  const between = (a, b, part) => a + (b - a) * part;
  const sizeOf = area => area.upright ? "up" : "side";
  const isAfter = room => room.how.part === "after";       // you taught your class already

  // A place on the floor, from a row of PLACES.
  function onFloor(area, [across, down, size]) {
    const { foot, deep } = loft().places(area);
    return { x: area.left + area.wide * across, y: foot + deep * down, size };
  }
  const placesIn = area => (Rooms.now().how.ready ? READY_PLACES : PLACES)[area.upright ? "up" : area.wide < NEAR ? "near" : "side"];
  const placeOf = (area, i) => onFloor(area, placesIn(area)[i % 8]);
  const leaderPlace = area => onFloor(area, LEADER[sizeOf(area)]);

  // Xochi is as wide as two people. So where there is little room, Xochi is a little smaller.
  const isXochi = () => heroNow().id === "mascot";
  const thin = area => isXochi() && area.wide < NEAR ? 0.8 : 1;

  // Beside the open door: you on the right, and Margarita with her list on the left.
  // Upright in a room that many hands made ready she stands a step closer to the door, so she is not in front of what they made.
  const CLOSER = 20;
  function besideDoor(area, side, isReady = Rooms.now().how.ready) {
    const { door, foot, deep } = loft().places(area), up = area.upright;
    if (side > 0) {
      const size = (up ? 1.2 : 1.05) * thin(area), half = isXochi() ? 58 * size + 12 : 46;      // half: from the middle to the hand that waves. All of you is in the picture
      return { x: Math.min(area.right - half, door.x + (up ? 62 : 120)), y: foot + deep * 0.1, size };
    }
    return { x: up ? area.left + area.wide * 0.5 + (isReady ? CLOSER : 0) : door.x - door.wide / 2 - 92, y: foot + deep * (up ? 0.03 : 0.1), size: up ? 1.1 : 1 };
  }

  // The way from the door to a mat, and home again. part: 0 is the door, 1 is the mat.
  // Margarita stands beside the door. So whoever has a mat on the other side of her walks behind her, along the wall to a corner, and from there down to the mat. Upright the corner is right above the mat, so nobody crosses the back mat.
  // Upright one mat lies right in front of her. Whoever has it comes down beside her first, and then to the left. So nobody walks through her feet and her list.
  function onTheWay(area, place, part) {
    const from = doorstep(area), behind = behindMargarita(area, place), hers = besideDoor(area, -1).x, inFront = area.upright && Math.abs(place.x - hers) < 40 && place.y > behind.y + 60;
    const corner = inFront ? { x: hers + 110, y: place.y } : behind, way = (a, b, p) => ({ x: between(a.x, b.x, p), y: between(a.y, b.y, p) });
    if (!inFront && place.x > corner.x) return way(from, place, part);
    const one = Math.hypot(corner.x - from.x, corner.y - from.y), two = Math.hypot(place.x - corner.x, place.y - corner.y), far = part * (one + two);
    return far < one ? way(from, corner, far / one) : way(corner, place, (far - one) / two);
  }
  function behindMargarita(area, place) {
    const { x, y } = besideDoor(area, -1);
    return { x: area.upright ? Math.min(x - 84, place.x) : x - 84, y: y - 8 };
  }

  // ---------- what goes on ----------

  // The test tools like to jump right to the doors, without a plan. Then these nine come: five to dance, and four to you.
  const come = many => MyClass.list(9).slice(-many).map(one => ({ who: one, glad: true, friend: false }));
  const nineCome = () => [{ slot: "0s", kind: "d", teacher: "mate2", yours: false, people: come(5) }, { slot: "0m", kind: "y", teacher: "you", yours: true, people: come(9).slice(0, 4) }];

  // Everything we have to remember about this evening. No places are kept, only times, because a phone can turn.
  //   now and since: which class is here, and when it came.   lights: who sent a light, and when.   strung: how many lights hang on the string
  function showOf(room) {
    const { my, how } = room;
    if (my.show) return my.show;
    if (!(my.scenes || []).length) my.scenes = nineCome();
    const scenes = my.scenes.filter(one => one.yours || one.people.length), after = isAfter(room), last = scenes.length - 1;       // nobody wanted this class? Then nobody waits for it
    return my.show = {
      scenes, now: after ? last : 0, since: after ? -99 : Infinity, before: null, openAt: after ? -99 : Infinity,
      lights: [], strung: how.strung ?? lightsNow(), fullAt: -99, hurryAt: -99, said: [], classAt: 0, moves: 0,
      surprise: { id: surpriseOf(Weeks.evenings || 0), since: null, solved: null, helped: false }, restAt: null, leaveAt: null, isBack: after, heads: new Map(), words: {}
    };
  }
  const lightsNow = () => Number((boxes.weeks || {}).lights) || 0;

  const sceneNow = show => show.scenes[show.now] || { kind: "y", teacher: "you", yours: true, people: [] };
  const timeIn = (room, show) => room.time - show.since;                         // how long this class is here
  const arrivesAt = i => (calmMotion ? 0 : RUN_IN) + i * NEXT_ONE;
  const isFullNow = (room, show) => room.time - show.fullAt < FULL_WORDS && show.hurryAt < show.fullAt;      // you tapped? Then the evening goes on while the string is still on its way up

  // The next class comes in. Everybody in it sends a light as soon as they stand on their mat.
  function comeIn(room, number) {
    const show = showOf(room), scene = show.scenes[number];
    sendAllLights(room, show);
    Object.assign(show, { before: show.since === Infinity ? null : sceneNow(show), now: number, since: room.time });
    scene.people.forEach((one, i) => { if (!one.guest) show.lights.push({ number, i, at: room.time + arrivesAt(i), landed: false }); });
    if (scene.people.length) Sound.play("step");
  }

  // You tapped, and the next class is coming already? Then nobody's light is forgotten.
  function sendAllLights(room, show) {
    show.lights.filter(one => one.at > room.time).forEach((one, i) => { one.at = room.time + i * 0.05; });
  }

  function step(room) {
    const show = showOf(room), fly = calmMotion ? 0 : FLY;
    for (const one of show.lights) {
      if (one.landed || room.time < one.at + fly) continue;
      one.landed = true;
      Sound.note("bell", show.strung % 5, 0.3);
      if (++show.strung % FULL === 0) stringIsFull(room, show);
    }
  }

  function stringIsFull(room, show) {
    show.fullAt = room.time;
    Sound.play("win");
    if (room.box.upright) return room.say(SAY.full);
    room.say(SAY.fullShort);                               // sideways the words hang over the middle of the string. So they are short, and soon gone: then you see all of it
    const mine = room.voice;
    room.laterInRoom(FULL_WORDS, () => { if (room.voice === mine) room.say(""); });
  }

  // Each of these lines comes once in a week.
  function sayOnce(room, show, id) {
    if (show.said.includes(id)) return;
    show.said.push(id);
    room.say(SAY[id]);
  }

  // ---------- the doors ----------

  // The wall with the doors open is a picture that is there already. When the doors are shut, plain bricks lie over it, and two leaves.
  function drawRoom(brush, room, t) {
    const { my, box: area } = room, show = my.show, open = show ? smooth((room.time - show.openAt) / SWING) : 0, crack = CRACK * (my.crack || 0);      // crack: a helper opened them a little already (weekhands.js)
    room.painted(brush, "loft", loft().paint);
    if (open < 1) {
      drawShutWall(brush, room, 1 - smooth(open * 1.6 - 0.4));
      brush.save();
      if (calmMotion) brush.globalAlpha = 1 - open;       // with less motion the shut doors only get paler and paler
      drawLeaves(brush, area, calmMotion ? crack : Math.max(open, crack));
      brush.restore();
      if (!open) drawShoes(brush, area, t);
    }
    if (Weeks.bigThings) Weeks.bigThings(brush, room, t);      // what you all brought home on your big days (weekbigday.js)
    drawDusk(brush, room, show);
    if (Weeks.readyThings) Weeks.readyThings(brush, room, t);      // many hands made the room ready (weekhands.js)? Then all of it stays there, and behind the windows it is evening
    drawStrings(brush, room, show);
  }

  const evening = scene => scene && String(scene.slot || "").endsWith("m") ? 1 : 0;
  const duskColor = dark => "rgba(62, 40, 112, " + 0.3 * dark + ")";           // dark goes from 0 to 1
  // Moon classes come in the evening. Then the room gets darker, and the string shines more.
  function drawDusk(brush, room, show) {
    if (!show) return void (room.my.dusk && fill(brush, room.box.left, room.box.top, room.box.wide, room.box.tall, duskColor(room.my.dusk)));      // the helpers still work, and the sun goes down
    const part = smooth(timeIn(room, show) / 0.6), dark = show.lastPage ? 1 : between(show.before ? evening(show.before) : room.my.dusk || 0, evening(sceneNow(show)), part || 0);      // my.dusk: the sun went down while they made the room ready
    if (dark) fill(brush, room.box.left, room.box.top, room.box.wide, room.box.tall, duskColor(dark));
  }

  // Plain bricks and a plain floor, where the open door and its sun are painted in the other picture.
  function drawShutWall(brush, room, strong) {
    if (strong <= 0) return;
    const { box: area } = room, at = shutSpot(area);
    brush.save();
    brush.globalAlpha = strong;
    brush.drawImage(room.strip("shut wall", at.wide, at.tall, pen => { pen.translate(-at.x, -at.y); paintShutWall(pen, area); }), at.x, at.y, at.wide, at.tall);
    brush.restore();
  }

  // How far the open leaves and the patch of sun reach.
  function shutSpot(area) {
    const { foot, deep, door } = loft().places(area), long = deep * 0.86, half = door.wide / 2;
    const x = Math.max(area.left, door.x - half - Math.max(72, door.wide * 0.15 + long * 0.38 + 6)), y = foot - door.tall - 34, right = Math.min(area.right, door.x + half * 1.5 + 72);
    return { x, y, wide: right - x, tall: Math.min(area.bottom, foot + long + 6) - y };
  }

  // Paint all of it, and then cut out the shape we need. Like a cookie.
  function paintShutWall(pen, area) {
    const { roof, foot, deep, door } = loft().places(area), left = door.x - door.wide / 2, long = deep * 0.86, leaf = 70, bricks = left - leaf, up = foot - door.tall - 30;
    paintSameBricks(pen, area, roof);
    paintSameFloor(pen, area, foot);
    glow(pen, door.x, foot - door.tall * 0.45, door.tall * 0.95, "255, 240, 190", 0.8);
    paintDoorLight(pen, door, foot);
    pen.globalCompositeOperation = "destination-in";
    pen.beginPath();
    polygon(pen, [bricks, up, left + door.wide + leaf, up, left + door.wide + leaf, foot, left + door.wide * 1.25 + leaf, foot + long + 4, left - door.wide * 0.15 - long * 0.38 - 5, foot + long + 4, left - leaf, foot + 48]);
    pen.fill();
    pen.globalCompositeOperation = "source-over";
    if (!area.upright) paintSamePlant(pen, area.right - 40, foot + 26, (foot - roof) * 0.62);
  }

  // The same bricks, floor, light and plant as in paintLoft of lamp-nextpage.js, number for number, so there is no line where the two pictures meet.
  function paintSameBricks(pen, area, roof) {
    const wide = 30, high = 13, { foot } = loft().places(area);
    fill(pen, area.left, roof + 12, area.wide, foot - roof - 12, kit.mix(BRICK, INK, 0.12));
    for (let row = 0; row * high < foot - roof - 12; row++) for (let k = -1; k * wide < area.wide; k++) {
      const luck = hash(row * 83 + k, 631), color = luck > 0.8 ? darker(BRICK, 0.12) : luck > 0.55 ? lighter(BRICK, 0.12) : BRICK;
      fill(pen, area.left + k * wide + (row % 2) * wide / 2, roof + 12 + row * high, wide - 1.6, high - 1.6, color);
    }
  }
  function paintSameFloor(pen, area, foot) {
    fill(pen, area.left, foot, area.wide, area.bottom - foot, FLOOR);
    for (let i = 0; i < 26; i++) {
      const y = foot + 14 + hash(i, 651) * (area.bottom - foot);
      pen.beginPath();
      oval(pen, area.left + hash(i, 653) * area.wide, y, 60 + hash(i, 652) * 120, 5 + (y - foot) * 0.05);
      pen.fillStyle = i % 2 ? "rgba(255, 250, 236, 0.4)" : "rgba(150, 126, 98, 0.12)";
      pen.fill();
    }
    fill(pen, area.left, foot - 9, area.wide, 9, "#8c5a4a");
    fill(pen, area.left, foot, area.wide, 4, "rgba(80, 50, 50, 0.3)");
  }
  function paintDoorLight(pen, { x, wide, tall }, foot) {
    const top = foot - tall, light = pen.createLinearGradient(0, top, 0, foot);
    [[0, "#ffe3a0"], [0.55, "#fff4cf"], [1, "#fffdf2"]].forEach(([at, color]) => light.addColorStop(at, color));
    inked(pen, () => roundBox(pen, x - wide / 2 - 15, top - 15, wide + 30, tall + 15, 6), "#c4843f", 6, INK);
    inked(pen, () => pen.rect(x - wide / 2, top, wide, tall), light, 5, INK);
  }
  function paintSamePlant(pen, x, foot, tall) {
    for (let i = 0; i < 9; i++) {
      const turn = -Math.PI / 2 + (i - 4) * 0.27, far = tall * (0.72 + hash(i, 9) * 0.26), tipX = x + Math.cos(turn) * far * 0.8, tipY = foot - tall * 0.24 + Math.sin(turn) * far * 0.8, root = foot - tall * 0.24;
      pen.beginPath();
      pen.moveTo(x, root);
      pen.quadraticCurveTo(between(x, tipX, 0.5) - 17, between(root, tipY, 0.6) - 8, tipX, tipY);
      pen.quadraticCurveTo(between(x, tipX, 0.5) + 17, between(root, tipY, 0.6) + 4, x, root);
      pen.fillStyle = i % 2 ? "#3f8f5f" : "#2f7a58";
      pen.fill();
    }
    pen.beginPath();
    polygon(pen, [x - tall * 0.16, foot - tall * 0.26, x + tall * 0.16, foot - tall * 0.26, x + tall * 0.11, foot, x - tall * 0.11, foot]);
    pen.fillStyle = "#d9674a";
    pen.fill();
    fill(pen, x - tall * 0.18, foot - tall * 0.29, tall * 0.36, tall * 0.06, "#e8866a");
  }

  // The two shut leaves, and the warm line of light under them. open goes from 0 to 1: they get narrow, like a door that swings to you.
  function drawLeaves(brush, area, open) {
    const { foot, door } = loft().places(area), half = door.wide / 2, top = foot - door.tall, wide = half * (1 - open);
    if (wide < 4) return;
    for (const side of [-1, 1]) {
      const hinge = door.x + side * half, x = side < 0 ? hinge : hinge - wide;
      toy(brush, () => brush.rect(x, top, wide, door.tall - 12 + open * 12), DOOR, 5, INK, () => {
        for (const [a, b] of [[0.08, 0.42], [0.52, 0.86]]) inked(brush, () => roundBox(brush, x + wide * 0.16, top + door.tall * a, wide * 0.68, door.tall * (b - a), 3), lighter(DOOR, 0.14), 3, darker(DOOR, 0.5));
      });
      inked(brush, () => circle(brush, hinge - side * wide * 0.88, foot - door.tall * 0.44, Math.min(6, wide * 0.2)), YELLOW, 3, INK);      // the gold knob
    }
  }

  // Somebody waits outside. You see six shoes in the light under the door, and one of them hops now and then.
  function drawShoes(brush, area, t) {
    const { foot, door } = loft().places(area), colors = ["#e4572e", "#e4572e", "#4c86c6", "#4c86c6", "#d9567a", "#d9567a"];
    colors.forEach((color, i) => {
      const hop = calmMotion ? 0 : Math.max(0, Math.sin(t * 5 + i * 1.9) - 0.7) * 9;
      inked(brush, () => roundBox(brush, door.x - door.wide * 0.4 + i * 17 + Math.floor(i / 2) * 20, foot - 9 - hop, 14, 8, 4), color, 2.5, INK);
    });
  }

  // ---------- the string over the doors ----------

  // Thirty bulbs in two bows. One person is one bulb. Sideways they hang between the buttons Back and Pause.
  function bulbSpots(area) {
    const { roof } = loft().places(area), { down, sag } = STRING[sizeOf(area)], left = area.upright ? area.left - 4 : area.left + px(100), right = area.upright ? area.right + 4 : area.right - px(116), middle = between(left, right, 0.47);
    return Array.from({ length: FULL }, (_, i) => {
      const part = (i + 0.5) / FULL * 2, bow = Math.floor(part), here = part - bow;
      return { x: bow ? between(middle, right, here) : between(left, middle, here), y: roof + down + Math.sin(here * Math.PI) * sag };
    });
  }

  // The whole string as one small picture. bright: one of STRING_COLORS, or null when all bulbs are dark.
  function drawString(brush, room, bright, up = 0) {
    const { box: area } = room, { sag, down } = STRING[sizeOf(area)], top = loft().places(area).roof + down - 24, tall = sag + 60;
    const picture = room.strip(bright ? "bright string " + bright.bulb : "dark string", area.wide, tall, pen => {
      pen.translate(-area.left, -top);
      paintString(pen, area, bright);
    });
    brush.drawImage(picture, area.left, top - up, area.wide, tall);
  }

  function paintString(pen, area, bright) {
    const spots = bulbSpots(area), size = STRING[sizeOf(area)].bulb, { roof } = loft().places(area), { down } = STRING[sizeOf(area)], half = FULL / 2;
    for (const bow of [spots.slice(0, half), spots.slice(half)]) {
      const first = bow[0], last = bow[half - 1], gap = (bow[1].x - first.x) / 2;
      pen.beginPath();
      pen.moveTo(first.x - gap, roof + down);
      for (const { x, y } of bow) pen.lineTo(x, y);
      pen.lineTo(last.x + gap, roof + down);
      pen.lineWidth = 3;
      pen.strokeStyle = INK;
      pen.stroke();
    }
    spots.forEach(({ x, y }) => paintBulb(pen, x, y, size, bright));
  }

  function paintBulb(pen, x, y, size, bright) {
    if (bright) glow(pen, x, y + size, size * 3.4, bright.light, 0.8);
    fill(pen, x - size * 0.4, y - 2, size * 0.8, size * 0.8, INK);
    inked(pen, () => oval(pen, x, y + size * 1.25, size * 0.72, size * 0.9), bright ? bright.bulb : "#8f8799", 2.5, INK);
  }

  // At most three full strings hang up there on the beam. number: 0 is the first string you ever filled.
  // Number 3 goes where number 0 is, and there it has another color. So every full string changes something, and it stays.
  const beamUp = (area, number) => STRING[sizeOf(area)].down + 2 + number % BEAM * STRING[sizeOf(area)].next;
  const colorOf = number => STRING_COLORS[Math.floor(number / BEAM) % STRING_COLORS.length];
  Weeks.bulbs = { spots: bulbSpots, up: beamUp, color: colorOf };      // on a big day they fly down from there (weekbigday.js)

  function drawStrings(brush, room, show) {
    const { box: area } = room, strung = show ? show.strung : lightsNow(), age = show ? room.time - show.fullAt : 99, rises = age < FULL_LONG && !calmMotion;
    const done = Math.floor(strung / FULL) - (rises ? 1 : 0), part = smooth((age - 1.5) / 1);
    for (let i = Math.max(0, done - BEAM); i < done; i++) drawString(brush, room, colorOf(i), beamUp(area, i));
    brush.save();
    if (rises) brush.globalAlpha = part;
    if (!rises || part > 0) drawBulbs(brush, room, strung % FULL);
    brush.restore();
    if (rises) drawBreath(brush, room, age, beamUp(area, done) * part, colorOf(done));
  }

  function drawBulbs(brush, room, howMany) {
    const { box: area } = room, size = STRING[sizeOf(area)].bulb, wide = size * 8;
    drawString(brush, room, null);
    if (!howMany) return;
    const bulb = room.strip("one bulb", wide, wide, pen => paintBulb(pen, wide / 2, wide / 2, size, STRING_COLORS[0]));
    bulbSpots(area).slice(0, howMany).forEach(({ x, y }) => brush.drawImage(bulb, x - wide / 2, y - wide / 2, wide, wide));
  }

  // The string is full. All bulbs breathe once together, and then it goes up to the beam.
  function drawBreath(brush, room, age, up, color) {
    const air = Math.sin(Math.min(1, age / 1.4) * Math.PI);
    bulbSpots(room.box).forEach(({ x, y }, i) => { if (i % 3 === 1) glow(brush, x, y + 8 - up, 40 + air * 46, color.light, 0.25 + air * 0.55); });
    drawString(brush, room, color, up);
  }

  // The lights that are on their way up.
  function drawLights(brush, room, show) {
    const { box: area } = room, spots = bulbSpots(area), first = show.strung - show.lights.filter(one => one.landed).length;
    show.lights.forEach((one, k) => {
      const part = (room.time - one.at) / FLY;
      if (one.landed || part < 0 || calmMotion) return;
      const from = placeOf(area, one.i), to = spots[(first + k) % FULL];
      for (const [late, size, strong] of [[0.12, 16, 0.4], [0.06, 22, 0.6], [0, 32, 1]]) {      // two small ones fly behind it
        const p = smooth(part - late), x = between(from.x, to.x, p) + Math.sin(p * Math.PI) * 26, y = between(from.y - 100 * from.size, to.y, p);
        glow(brush, x, y, size, "255, 214, 110", strong);
        if (late) continue;
        inked(brush, () => circle(brush, x, y, 7), "#fff3b8", 2.5, INK);
      }
    });
  }

  // ---------- the people ----------

  // Two poses, and how far you are from the first one to the second one.
  const still = pose => ({ pose, from: pose, blend: 1 });

  // The move of a class of somebody else. time: seconds since this person stands on the mat.
  function moveAt(kind, time) {
    const all = MOVES[kind] || MOVES.y, number = Math.floor(time / EACH_MOVE);
    if (time < 0) return still("cheer");
    return { pose: all[number % all.length], from: number ? all[(number - 1) % all.length] : "stand", blend: Math.min(1, time % EACH_MOVE / 0.25) };
  }

  // Your class does what you do, one after the other.
  function copyYou(room, i) {
    const late = (i + 1) * LATER;
    let now = room.you;
    while (now.before && room.time < now.since + late) now = now.before;
    return { pose: now.pose, from: (now.before || now).pose, blend: Math.min(1, Math.max(0, room.time - now.since - late) / 0.25) };
  }

  // Everybody's mat rolls out, and rolls up again when nobody needs it. 0 is a roll, 1 is flat.
  function matOpen(room, show, i) {
    const many = sceneNow(show).people.length, before = show.before ? show.before.people.length : 0, time = timeIn(room, show), { surprise } = show;
    if (show.leaveAt !== null) return 1 - smooth((leftFor(show, i) + 0.4) / 0.4);
    if (missesMat(show, i)) return surprise.solved === null ? 0 : smooth((room.time - surprise.solved - 0.5) / ROLL_OUT);
    if (!show.before) return i < many ? smooth((room.time - show.openAt - 0.7 - i * 0.09) / ROLL_OUT) : 0;
    if (i < before) return i < many ? 1 : 1 - smooth(time / ROLL_OUT);
    return i < many ? smooth(time / ROLL_OUT) : 0;
  }

  function drawMats(brush, room, show) {
    const { box: area } = room, places = placesIn(area).map((_, i) => ({ i, ...placeOf(area, i) })).sort((a, b) => a.y - b.y);
    for (const { i, x, y, size } of places) {
      const open = matOpen(room, show, i);
      const home = show.leaveAt === null ? 0 : (1 - open) * 56 * size;      // after class it rolls up right under their feet. So the thick roll never lies behind your hair
      if (open > 0.01) loft().mat(brush, x + home, y + 4 * size, size, MATS[i], open);
    }
    const { x, y, size } = leaderPlace(area), { teacher } = sceneNow(show), open = comesIn(room, show);
    if (open > 0) loft().mat(brush, x, y + 4 * size, size, matColor(teacher), open);
  }

  // Everybody who is in the picture now: { y, draw }. Whoever stands farther down is painted later. behind: painted as if they were at this height.
  function drawPeople(brush, room, show, t) {
    const list = [], add = (who, pose, x, y, size, more = {}) => list.push({ y: more.behind ?? y, who, draw: () => drawPerson(brush, who, pose, x, y, t + y, { size, ...more }) });
    addClass(room, show, add);
    addLeaders(room, show, add);
    addHelpers(room, show, add, brush, list);
    if (inYours(show) && lineOf(show).paint) list.push(theThing(brush, room, show, t));
    list.sort((a, b) => a.y - b.y).forEach(one => one.draw());
  }

  function addClass(room, show, add) {
    const { box: area } = room, scene = sceneNow(show), time = timeIn(room, show);
    if (show.before && time < RUN_OUT && !calmMotion) show.before.people.forEach((one, i) => {
      const place = placeOf(area, i), part = smooth(time / RUN_OUT), wall = behindMargarita(area, place).y, isFar = place.y < placeOf(area, 0).y;      // from the mats at the wall they run off behind Margarita
      add(one.who, "run", between(place.x, area.left - 90, part), isFar ? between(place.y, wall, smooth(part * 4)) : place.y, place.size, { flip: true, behind: isFar ? wall : place.y });
    });
    scene.people.forEach((one, i) => {
      const now = personNow(room, show, scene, one, i);
      if (now) add(one.who, now.pose, now.x, now.y, now.size, now.more);
    });
  }

  // Where is this person, and what do they do?
  function personNow(room, show, scene, one, i, later = 0) {
    const { box: area } = room, place = placeOf(area, i), time = timeIn(room, show);
    if (show.leaveAt !== null) return leaving(room, show, place, i, later);
    if (standsAtDoor(show, i)) return atDoor(room);
    const start = comesLate(show, i) ? room.time - show.surprise.solved : time - i * NEXT_ONE, part = calmMotion ? Number(start >= 0) : smooth(start / RUN_IN);
    if (part <= 0) return waitsOutside(room, show, i);
    if (part < 1) {                                        // on the way from the door to the mat. Glad people hop
      const { x, y } = onTheWay(area, place, part), hop = one.glad ? Math.abs(Math.sin(part * Math.PI * 3)) * 16 : 0;
      return { pose: one.glad ? "run" : "walk", x, y: y - hop, size: between(0.8, place.size, part), more: { flip: true } };
    }
    const { pose, from, blend } = poseOf(room, show, scene, i, start - RUN_IN);
    return { pose, ...besideDog(room, show, place, i), more: { from, blend } };
  }

  function poseOf(room, show, scene, i, time) {
    const { surprise } = show;
    if (show.restAt !== null) return { pose: "rest", from: "stand", blend: smooth((room.time - show.restAt - i * 0.08) / 0.7) };
    if (!scene.yours) return moveAt(scene.kind, time - i * LATER);
    if (missesMat(show, i) && surprise.solved === null) return still("wave");
    if (show.classAt) return copyYou(room, i);
    return still(time < 0.6 ? "cheer" : i % 3 === 2 ? "wave" : "stand");
  }

  const doorstep = area => { const { door, foot } = loft().places(area); return { x: door.x, y: foot + 14 }; };

  // The first ones stand in the light of the door already, while it is still swinging.
  function waitsOutside(room, show, i) {
    const { x, y } = doorstep(room.box), part = smooth((room.time - show.openAt - 0.5) / 0.4);
    if (show.now > 0 && show.before || i > 4 || part < 0.1) return null;
    return { pose: i % 2 ? "wave" : "cheer", x: x + [0, -44, 44, -22, 22][i], y: y - (i > 2 ? 10 : 0), size: 0.8 * between(0.8, 1, part), more: { flip: true } };
  }

  // Many hands made the room ready, and then they ran off? In that same picture Margarita and the first teacher come in, one from each side. 0 is outside, 1 is in their place.
  // After the paper with the plan all of the picture is new. So there they stand in their places already.
  function comesIn({ my, time }, show, from = 0, long = WALK_IN) {
    return my.ready && show.now === 0 && !show.before && !calmMotion ? smooth((time - show.openAt + 0.1 - from) / long) : 1;
  }

  // The teacher of this class, and the one before, who goes away to the right.
  function addLeaders(room, show, add) {
    const { box: area } = room, scene = sceneNow(show), { x, y, size } = leaderPlace(area), { before } = show, time = timeIn(room, show), changed = before && before.teacher !== scene.teacher;
    if (changed && !before.yours && time < 0.35 && !calmMotion) add(before.teacher, "walk", between(x, area.right + 90, smooth(time / 0.35)), y, size);
    if (scene.yours) return;
    const part = changed && !calmMotion ? smooth((time - 0.2) / 0.4) : comesIn(room, show), { pose, from, blend } = moveAt(scene.kind, time === -Infinity ? -1 : time - RUN_IN);
    if (part > 0) add(scene.teacher, part < 1 ? "walk" : time < 0 ? "wave" : pose, between(area.right + 90, x, part), y, size, part < 1 ? { flip: true } : { from: time < 0 ? "wave" : from, blend });
  }

  // You, and Margarita with her list. She says nothing. Is the room very full? Then her place is a mat.
  const sheIsHere = show => heroNow().id !== "margarita" && show.scenes.every(one => one.people.length < 7);
  function addHelpers(room, show, add, brush, list) {
    const { box: area } = room, you = youNow(room, show), hers = besideDoor(area, -1);
    add("you", you.pose, you.x, you.y, you.size, you.more);
    if (!sheIsHere(show)) return;
    const part = comesIn(room, show), rolled = comesIn(room, show, WALK_IN, UNROLL);
    add("margarita", part < 1 ? "run" : "hold", between(area.left - 60, hers.x, part), hers.y, hers.size);
    if (rolled > 0) list.push({ y: hers.y + 0.1, draw: () => drawLongList(brush, hers, rolled) });
  }

  // You hold the door for the others. For your own class you walk to the front.
  function youNow(room, show) {
    const { box: area } = room, front = leaderPlace(area), door = besideDoor(area, 1), time = timeIn(room, show);
    if (area.upright) front.size *= thin(area);            // smaller, Xochi does not lie over the ring around the dog
    if (!sceneNow(show).yours || time < 0) return { pose: "wave", ...door, more: { flip: true } };
    const part = calmMotion ? 1 : smooth(time / 0.8);
    if (part < 1) return { pose: "walk", x: between(door.x, front.x, part), y: between(door.y, front.y, part), size: between(door.size, front.size, part), more: { flip: true } };
    if (show.restAt !== null) return { pose: "rest", ...front, more: { from: "stand", blend: smooth((room.time - show.restAt) / 0.7) } };
    if (show.leaveAt !== null) return { pose: "wave", ...front };
    if (show.classAt) return { pose: room.you.pose, ...front, more: { from: (room.you.before || room.you).pose, blend: Math.min(1, (room.time - room.you.since) / 0.25) } };
    const waveIn = show.surprise.id === "door" && show.surprise.solved !== null && room.time - show.surprise.solved < 1.3;      // somebody was at the door: come in!
    return { pose: time < 1.8 || waveIn ? "wave" : "stand", ...front };
  }

  // Her list is long. It goes down to the floor and curls up there. rolled: how much of it hangs down already. 1 is all of it.
  function drawLongList(brush, { x, y, size }, rolled) {
    const hand = handSpot("margarita", "hold", x, y, { size }), wide = 19 * size, top = hand.y - 16 * size, low = between(top + 24 * size, y - 3, rolled);
    const left = hand.x - 4 * size, right = hand.x + wide;
    brush.save();
    brush.lineJoin = brush.lineCap = "round";
    inked(brush, () => {
      brush.moveTo(left, top);
      brush.lineTo(left + wide, top + 3 * size);
      brush.lineTo(right, low - 6);
      brush.quadraticCurveTo(right + 2, low, right + 13 * size, low);      // here it curls up on the floor
      brush.lineTo(hand.x + 7 * size, low);
      brush.quadraticCurveTo(hand.x - 3 * size, low, hand.x - 2 * size, low - 8);
      brush.closePath();
    }, "#fffdf4", 3, INK);
    ["#17a59b", "#f2803d", "#e0457b", "#e8b020", "#17a59b"].forEach((color, i) => {
      const down = between(top + 9 * size, low - 12 * size, i / 4);
      line(brush, hand.x + i * 0.6, down, hand.x + 3 * size, down, 4 * size, color);
      line(brush, hand.x + 6 * size, down + 0.5, hand.x + 13 * size, down + 0.5, 2.4 * size, "#8d8698");
    });
    brush.restore();
  }

  // The round sign pops up over the head of whoever teaches.
  function drawSign(brush, room, show) {
    const { x, y, size } = leaderPlace(room.box), { kind, yours } = sceneNow(show), time = timeIn(room, show), r = Math.max(px(19), 32), late = yours && !calmMotion ? 0.8 : 0.3, pop = smooth((time - late) / 0.25) * (1 - smooth((time - 1.9) / 0.2));
    const doorBehind = yours && show.surprise.id === (room.box.upright ? "dog" : "door");      // somebody stands or peeks in right over your head? Then the sign stands beside you
    if (show.leaveAt !== null || !(pop > 0.02)) return;
    if (doorBehind) Weeks.sign(brush, kind, Math.min(x + 60 * size, room.box.right - r - px(8)), y - 34 * size, r * pop);
    else Weeks.sign(brush, kind, x, y - 112 * size - r * 1.1, r * pop);
  }

  // ---------- the small surprises ----------
  // One small thing goes wrong in your class. Tap it, and it is good again. Nobody can lose here.

  // One line is one surprise, and everything about it stands in that line. Write a new line, and it comes in one of the next weeks.
  //   say       the words in the bubble
  //   mat       whose mat is it? 0 is the first one, and LAST is whoever comes last
  //   ring      what you tap: how high over the mat, and how big
  //   bubble    how high the words hang. until: they reach only this far to the right, so they do not lie on the face of whoever waits there
  //   thumb     where the see-through thumb comes from: 0 from below, -1.4 from the right, 0.56 from the left
  //   far       where the tip of the thumb stops. 1 is the edge of the ring. So it never lies on a face, or on the dog
  //   key       with a keyboard you see a key: "under" the ring or "beside" it
  //   sideways  what is different when the phone lies on its side
  //   paint     draws a thing on that mat. Only the dog needs it, and maybe yours
  const LAST = 99, BESIDE = 60;                            // BESIDE: so far away from the dog you wait
  const SURPRISES = {
    mat: { say: "One mat, please!", mat: 2, ring: { up: 52, r: 56 }, bubble: { up: 114 }, sideways: { mat: 1 } },      // sideways the one in the middle, so the words are never over Margarita
    // Upright the ring at the door is smaller, so it does not touch whoever stands near the door. Sideways it is a little higher, so it does not touch your hair.
    door: {
      say: "Room for one more?", mat: LAST, ring: { up: 50, r: 46 }, bubble: { up: 100 }, thumb: -1.4, far: 1.2, key: "beside",
      sideways: { ring: { up: 51, r: 58 }, bubble: { up: 109 }, far: 1.1 }
    },
    // In two short lines, so it fits between two heads.
    dog: {
      say: "Good\nspot.", mat: 1, ring: { up: 18, r: 44 }, bubble: { up: 54, until: 30 }, thumb: 0.56, paint: paintDog,
      sideways: { ring: { up: 14, r: 44 }, bubble: { up: 46, until: 30 }, far: 1.12 }
    }
  };
  // Whatever a line does not say is like this.
  const USUAL = { say: "Oh!", mat: 2, ring: { up: 48, r: 58 }, bubble: { up: 114 }, thumb: 0, far: 1, key: "under", sideways: { mat: 1 } };

  function lineOf(show) {
    const now = one => Rooms.now().box.upright ? one : { ...one, ...one.sideways };
    return { ...now(USUAL), ...now(SURPRISES[show.surprise.id] || {}) };
  }

  // The first evening it is always the mat. After that it is never the same as last time. The same evening always has the same one.
  function surpriseOf(evenings) {
    const names = Object.keys(SURPRISES);
    let now = 0;
    for (let one = 1; one <= evenings; one++) now = (now + 1 + Math.floor(hash(one * 7, 3) * 2)) % names.length;
    return names[now];
  }

  const inYours = show => Boolean(sceneNow(show).yours) && show.leaveAt === null && show.restAt === null && !show.isBack;
  const lastOne = show => sceneNow(show).people.length - 1;
  // Whose mat is it about? Did fewer people come? Then it is the last one of them.
  const whoIsIt = show => Math.max(0, Math.min(lineOf(show).mat, lastOne(show)));
  const isIt = (show, id, i) => inYours(show) && show.surprise.id === id && whoIsIt(show) === i;
  const missesMat = (show, i) => isIt(show, "mat", i);
  const standsAtDoor = (show, i) => isIt(show, "door", i) && show.surprise.solved === null;
  const comesLate = (show, i) => isIt(show, "door", i);
  const isWaiting = show => show.surprise.since !== null && show.surprise.solved === null;

  // Where it happens: on that mat, or in the door.
  const whereIsIt = (area, show) => show.surprise.id === "door" ? { ...doorstep(area), size: 1 } : placeOf(area, whoIsIt(show));

  // What you tap. r is the ring that you see, and tap is how far around it you may tap: never less than 60 real pixels across.
  // All of the ring is in the picture, also when it breathes (GROW) and with its line around it.
  // higher: somebody is tall? Then the ring goes up so far that it is around all of the head, and never on the face.
  const GROW = 0.05, EDGE = 8;                             // EDGE: so many real pixels stay free at the edge of the picture
  function surpriseSpot(room, show) {
    const { box: area } = room, { x, y, size } = whereIsIt(area, show), { ring: { up, r }, paint } = lineOf(show), round = Math.max(px(24), r * size), far = round * (1 + GROW) + 6 + px(EDGE), usual = y - up * size;
    const scene = sceneNow(show), i = whoIsIt(show), one = scene.people[i], now = !paint && one && personNow(room, show, scene, one, i), face = now && faceOf(show, one.who, now);
    const higher = face ? Math.max(0, usual - (face.y - face.tall * 1.2 + round * (1 - GROW) - 8)) : 0;
    return { x: Math.max(area.left + far, Math.min(area.right - far, x)), y: usual - higher, r: round, tap: Math.max(px(32), round), higher };
  }

  // ---------- no words on a face ----------

  // Where a face is: its middle, and from there how far it goes to the side and up or down. We ask once for each person and pose (that is slow), and then we only move it.
  function faceOf(show, who, { pose, x, y, size, more = {} }) {
    const known = show.heads.get(who) || {}, head = known[pose] || headSpot(who, pose, 0, 0, { size: 1, still: true });
    if (!head) return null;
    show.heads.set(who, { ...known, [pose]: head });
    return { x: x + head.x * size * (more.flip ? -1 : 1), y: y + head.y * size, wide: head.size * size * 54, tall: head.size * size * 60 };
  }

  // All the faces in the picture. later: where will they be in so many seconds? After class they walk home.
  function allFaces(room, show, later = 0) {
    const scene = sceneNow(show), all = scene.people.map((one, i) => [one.who, personNow(room, show, scene, one, i, later)]);
    all.push(["you", youNow(room, show)]);
    if (sheIsHere(show)) all.push(["margarita", { pose: "hold", ...besideDoor(room.box, -1) }]);
    return all.filter(([, now]) => now).map(([who, now]) => faceOf(show, who, now)).filter(Boolean);
  }
  // The same, for the time while you read. Whoever stands still is in it only once.
  const WHILE = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9];
  function facesWhile(room, show) {
    const all = {};
    for (const later of WHILE) for (const face of allFaces(room, show, later)) all[Math.round(face.x) + " " + Math.round(face.y)] = face;
    return Object.values(all);
  }

  // How much of a face is gone under a box, or under the tail of the words. 0 is nothing. AIR: so many steps stay free around the words.
  const AIR = 6;
  function hidden({ left, top, wide, tall }, face) {
    const dx = Math.max(left - AIR - face.x, 0, face.x - left - wide - AIR) / face.wide, dy = Math.max(top - AIR - face.y, 0, face.y - top - tall - AIR) / face.tall;
    return Math.max(0, 1 - Math.hypot(dx, dy));
  }
  function hiddenByTail(foot, low, tip, face) {
    const wide = face.wide + AIR + 9, tall = face.tall + AIR;
    if (face.x + wide < Math.min(foot, tip.x) || face.x - wide > Math.max(foot, tip.x) || face.y + tall < Math.min(low, tip.y) || face.y - tall > Math.max(low, tip.y)) return 0;      // far away
    let most = 0;
    for (let part = 0; part <= 1; part += 0.1) most = Math.max(most, hidden({ left: between(foot, tip.x, part) - 9 * (1 - part), top: between(low, tip.y, part), wide: 18 * (1 - part), tall: 0 }, face));
    return most;
  }

  // The nearest spot where the words lie on nobody's face: first right over whoever says them, then more and more to the side, or higher. Then the tail gets longer.
  // tip: there the tail ends. taken: boxes of other words. Is there no free spot at all? Then the one that hides the least.
  const SIDES = Array.from({ length: 73 }, (_, i) => (i % 2 ? 5 : -5) * Math.ceil(i / 2));      // 0, 5, -5, 10, -10 ... the near ones first, so we find it fast
  function spotForWords(brush, area, words, tip, faces, { until = area.right, taken = [] } = {}) {
    const letters = Math.max(22, 17 / view.scale), lines = inLines(words), tall = lines.length * letters * 1.15 + 14, highest = loft().places(area).roof + 30;
    brush.font = "bold " + letters + "px " + LETTERS;
    const wide = Math.max(...lines.map(one => brush.measureText(one).width)) + 28, half = wide / 2 + 3 + px(EDGE), start = Math.min(tip.x, until - wide / 2);
    let best = { cost: Infinity };
    for (let up = 0; up <= 200; up += 5) for (const side of SIDES) {
      const middle = Math.max(area.left + half, Math.min(area.right - half, start + side)), low = tip.y - 12 - up, box = { left: middle - wide / 2, top: low - tall, wide, tall }, away = up + Math.abs(side) * 0.8;
      if (away >= best.cost) break;
      if (up && box.top < highest) continue;
      const onBox = faces.reduce((sum, face) => sum + hidden(box, face), 0) + taken.filter(one => Math.abs(one.left + one.wide / 2 - middle) < (one.wide + wide) / 2 + AIR && Math.abs(one.top - box.top) < (one.tall + tall) / 2 + AIR).length;
      if (away + 1000 * onBox >= best.cost) continue;      // no better than what we have: so we need not look at the tail
      const nearest = Math.max(box.left + 22, Math.min(box.left + wide - 22, tip.x));
      for (const foot of up > 20 ? [nearest, box.left + 22, middle, box.left + wide - 22] : [nearest]) {      // a long tail may be slanted, to get past somebody
        const cost = away + Math.abs(foot - nearest) * 0.3 + 1000 * (onBox + faces.reduce((sum, face) => sum + hiddenByTail(foot, low, tip, face), 0));
        if (cost < best.cost) best = { cost, ...box, middle, low, foot, tip, letters, lines };
      }
    }
    return best;
  }

  // We look once, and keep the spot. Only another moment or another window needs a new one.
  function keptSpot(room, show, name, moment, find) {
    const { box: area } = room, key = [moment, area.wide, area.tall, view.scale].join(" ");
    if (!show.words[name] || show.words[name].key !== key) show.words[name] = { key, ...find() };
    return show.words[name];
  }

  // helped: nobody tapped, so somebody else did it. The neighbor rolls out a mat, you wave them in, the dog gets up. In this studio nobody is ever left at the door.
  function solve(room, show, helped = false) {
    const { surprise } = show, late = show.lights.find(one => one.at === Infinity);
    Object.assign(surprise, { solved: room.time, helped });
    Sound.play(helped ? "pop" : "heart");
    if (surprise.id === "mat") Sound.play("mat");
    if (late) late.at = room.time + RUN_IN;
  }

  // Somebody peeks in at the door and asks.
  function atDoor(room) {
    return { pose: "holdDoor", ...doorstep(room.box), size: 0.86, more: { flip: true } };
  }

  // Whoever finds the dog on the mat stands next to it, until there is room.
  function besideDog(room, show, place, i) {
    if (!isIt(show, "dog", i)) return place;
    const { solved } = show.surprise, part = solved === null ? 0 : smooth((room.time - solved - 0.5) / 0.4);
    return { ...place, x: place.x + (1 - part) * BESIDE * place.size };
  }

  // The dog, or what a new line of SURPRISES paints. gone: 0 while it waits, and then it goes to 1. glad: you tapped it yourself.
  function theThing(brush, room, show, t) {
    const { solved, helped } = show.surprise, place = whereIsIt(room.box, show), gone = solved === null ? 0 : smooth((room.time - solved) / 0.7);
    return { y: place.y + 1, draw: () => lineOf(show).paint(brush, place, gone, t, solved !== null && !helped) };
  }

  // The dog rolls over to the left, and then the mat is free.
  function paintDog(brush, { x, y, size }, gone, t, glad) {
    drawDog(brush, x - gone * 72 * size, y + 2, size * 1.05, calmMotion ? 0 : gone * Math.PI * -2, t, glad);
  }

  // It lies on its belly. When it rolls over, all four feet are in the air.
  function drawDog(brush, x, y, size, turn, t, glad) {
    const wag = calmMotion ? 0 : Math.sin(t * (glad ? 16 : 6)) * (glad ? 7 : 3), fur = "#d58b46", dark = "#8a4f2a";
    const bones = [[-24, -14, -37, -24 - wag, 6], [-14, -4, -24, -3, 7], [14, -4, 28, -3, 7], [-17, -12, 12, -13, 20], [22, -24, 24, -24, 21], [30, -20, 36, -19, 10]];
    brush.save();
    brush.translate(x, y - 12 * size);
    brush.rotate(turn);
    brush.scale(size, size);
    brush.translate(0, 12);
    brush.lineCap = brush.lineJoin = "round";
    for (const [more, color] of [[6, INK], [0, fur]]) for (const [x1, y1, x2, y2, wide] of bones) line(brush, x1, y1, x2, y2, wide + more, color);
    line(brush, 14, -30, 10, -17, 11, INK);                // one floppy ear
    line(brush, 14, -30, 10, -18, 6, dark);
    line(brush, 28, -17, 36, -17, 5, "#fbe3c2");
    for (const [dx, dy, r] of [[26, -27, 2.2], [40, -21, 3]]) { brush.fillStyle = INK; brush.beginPath(); circle(brush, dx, dy, r); brush.fill(); }
    if (glad) line(brush, 33, -13, 34, -8, 4.5, "#e0457b");
    brush.restore();
  }

  // The ring that says "tap me", the words, and after a moment the see-through thumb.
  function drawSurprise(brush, room, show, t) {
    const { surprise } = show, { box: area } = room, waited = room.time - surprise.since;
    if (!inYours(show) || surprise.since === null) return;
    if (isWaiting(show)) {
      const at = surpriseSpot(room, show), grow = calmMotion ? 1 : 1 + Math.sin(t * 5) * GROW;
      const { say, bubble: { up, until = 999 } } = lineOf(show), { x, y, size } = whereIsIt(area, show);
      for (const [color, wide] of [[INK, 12], [YELLOW, 7]]) { brush.beginPath(); brush.arc(at.x, at.y, at.r * grow, 0, Math.PI * 2); brush.lineWidth = wide; brush.strokeStyle = color; brush.stroke(); }
      bubble(brush, keptSpot(room, show, "surprise", surprise.since, () => spotForWords(brush, area, say, { x, y: y - up * size - at.higher - 2 }, allFaces(room, show), { until: x + until * size })), t);
      if (waited > 1.6) drawHowTo(brush, room, at, waited);
    }
    if (surprise.id === "mat" && surprise.solved !== null) drawRollingMat(brush, room, show);
  }

  function drawHowTo(brush, room, at, waited) {
    const { thumb, far, key } = lineOf(showOf(room)), away = at.r + 34;
    brush.save();
    brush.globalAlpha = 0.85;
    brush.translate(at.x, at.y);
    if (room.byKeys) drawKeys(brush, SHOW_TAP.keys, waited % 1 < 0.5 ? SHOW_TAP.keys : [], key === "beside" ? away : 0, key === "under" ? away : 0);
    else { brush.rotate(thumb); drawThumb(brush, SHOW_TAP.thumb, waited % 1.6, 0, at.r * far, Math.max(1.5, px(1.7))); }
    brush.restore();
  }

  // A mat rolls over the floor, from you to them.
  function drawRollingMat(brush, room, show) {
    const { box: area } = room, part = (room.time - show.surprise.solved) / 0.5, from = leaderPlace(area), to = placeOf(area, whoIsIt(show)), p = smooth(part);
    if (part >= 1 || calmMotion) return;
    loft().roll(brush, between(from.x, to.x - 50 * to.size, p), between(from.y, to.y, p) - 8 - Math.abs(Math.sin(part * 9)) * 9, between(from.size, to.size, p), MATS[whoIsIt(show)]);
  }

  // Small words over a head, on the spot that spotForWords found. They never hang over the edge of the picture. Many words? Then two short lines, so they stay with whoever says them.
  // passing: the faces of people who walk by. While somebody is right under the words, the tail is short.
  // from: how high the tail begins. Usually at the lower edge. Do the words hang under a mouth? Then it begins at the upper edge and goes up.
  function bubble(brush, { left, wide, tall, middle, low: rest, foot, tip: end, letters, lines, from = rest }, t, passing = []) {
    const swing = calmMotion ? 0 : Math.sin(t * 2.4) * 2, low = rest + swing, half = end.y < from ? -9 : 9, tipAt = part => ({ x: between(foot, end.x, part), y: between(rest, end.y, part) });
    let long = 1;
    while (long > 0.2 && passing.some(face => hiddenByTail(foot, rest, tipAt(long), face))) long -= 0.1;
    const tip = tipAt(long);
    brush.save();
    brush.font = "bold " + letters + "px " + LETTERS;
    brush.textAlign = "center";
    brush.lineJoin = "round";
    brush.beginPath();
    roundBox(brush, left, low - tall, wide, tall, 12);
    polygon(brush, [foot + half, from + swing - 1, tip.x, tip.y + swing, foot - half, from + swing - 1]);      // the same way around as the box, or a thin line stays between them
    brush.strokeStyle = INK;
    brush.lineWidth = 6;
    brush.stroke();
    brush.fillStyle = "#fff8e6";
    brush.fill();
    brush.fillStyle = INK;
    lines.forEach((one, i) => brush.fillText(one, middle, low - tall + letters * (1.05 + i * 1.15)));
    brush.restore();
  }

  // "Room for one more?" gets two lines, and "¡Gracias!" only one. With \n you say yourself where the second line begins.
  function inLines(words) {
    if (words.includes("\n")) return words.split("\n");
    const all = words.split(" "), half = Math.ceil(all.length / 2);
    return words.length < 12 ? [words] : [all.slice(0, half).join(" "), all.slice(half).join(" ")];
  }

  // ---------- gracias, and out of the door ----------

  // Everybody rolls up their mat and goes home, one after the other. left: how many seconds each of them is on the way.
  // Somebody you tapped stops and waves.
  // A step apart, so nobody is in front of somebody else's face in the door: the next one goes STEP_APART seconds later, and when you tapped "go home now", HURRY_APART.
  const WALK_HOME = 1.5, WAVE_LONG = 0.9, STEP_APART = 0.45, HURRY_APART = 0.25, DOOR_SIDE = 32;
  const walkOff = part => { const p = Math.max(0, Math.min(1, part)); return p * p * (2 - p); };      // slow at first, and nobody slows down in the door
  const leftFor = (show, i) => (show.left || [])[i] ?? 0;
  const isGone = (show, i) => leftFor(show, i) >= WALK_HOME;

  // later: where will they be in so many seconds? Whoever waves stands still so long.
  function leaving(room, show, place, i, later = 0) {
    const { x } = doorstep(room.box), waves = Math.max(0, WAVE_LONG - room.time + (show.wavedAt[i] ?? -99)), waved = waves > later, left = leftFor(show, i) + Math.max(0, later - waves), part = walkOff(left / WALK_HOME);
    if (left >= WALK_HOME) return null;
    const at = { ...onTheWay(room.box, place, 1 - part), size: between(place.size, 0.8, part) };
    at.x += (i % 2 ? -1 : 1) * DOOR_SIDE * part;                           // one goes out on the right, the next one on the left. So nobody crosses the way of the one before
    if (waved) return { pose: "wave", ...at };
    if (part <= 0) return { pose: i % 2 ? "clap" : "wave", ...at };
    const rolls = onWheels(sceneNow(show).people[i].who);                  // on wheels the mat lies on your lap, and both arms are around it
    return { pose: rolls ? "holdBoth" : "walk", ...at, more: { holds: "mat", mat: MATS[i], flip: x < place.x } };
  }

  // Whoever is closest to the door goes first. So nobody has to walk past somebody else.
  function lineUp(room, many) {
    const door = doorstep(room.box), away = i => { const { x, y } = placeOf(room.box, i); return Math.hypot(x - door.x, y - door.y); };
    const line = Array(many).fill(0).map((_, i) => i).sort((a, b) => away(a) - away(b));
    return line.map((_, i) => -0.9 - line.indexOf(i) * STEP_APART);
  }

  function stepHome(room, show, dt) {
    show.left.forEach((_, i) => { if (room.time - (show.wavedAt[i] ?? -99) >= WAVE_LONG) show.left[i] += dt; });
  }

  // You tap beside them, or everybody waved already? Then they all go home now. One more tap, and the evening goes on.
  function hurryHome(room, show) {
    if (room.beatTime < NOT_YET || room.time - show.hurryAt < 0.5) return;
    if (show.hurryAt > show.leaveAt) return room.done();
    show.hurryAt = room.time;
    let before = 99;                                       // the one who goes before you. And everybody needs 0.4 seconds to roll up the mat
    for (const i of show.left.map((_, i) => i).sort((a, b) => show.left[b] - show.left[a])) before = show.left[i] = Math.max(show.left[i], Math.min(-0.4, before - HURRY_APART));
  }

  // Tap somebody: they turn around and wave.
  function waveTo(room, show, i) {
    if (show.wavedAt[i] !== undefined && room.time - show.wavedAt[i] < WAVE_LONG) return;
    show.wavedAt[i] = room.time;
    Sound.note("bell", show.waves++ % 5, 0.4);
  }

  function whoIsAt(room, show, x, y) {
    const near = sceneNow(show).people.map((_, i) => ({ i, at: isGone(show, i) ? null : leaving(room, show, placeOf(room.box, i), i) })).filter(one => one.at)
      .map(({ i, at }) => ({ i, away: Math.hypot(at.x - x, at.y - 52 * at.size - y) - Math.max(px(26), 56 * at.size) })).sort((a, b) => a.away - b.away)[0];
    return near && near.away < px(8) ? near.i : -1;
  }

  // Their words hang where nobody's face is, and where nobody comes by while you can read them.
  function drawThanks(brush, room, show, t) {
    const faces = allFaces(room, show), waves = i => room.time - (show.wavedAt[i] ?? -99) < WAVE_LONG;
    sceneNow(show).people.forEach((_, i) => {
      const at = waves(i) ? leaving(room, show, placeOf(room.box, i), i) : null, name = "thanks " + i, others = Object.values(show.words).filter(one => one.i !== undefined && one.i !== i && waves(one.i));
      if (!at) return;
      const find = () => ({ i, ...spotForWords(brush, room.box, SAY.thanks, { x: at.x, y: at.y - 118 * at.size - 2 }, facesWhile(room, show), { taken: others }) });
      const spot = keptSpot(room, show, name, show.wavedAt[i], find);
      if (faces.some(face => hidden(spot, face))) Object.assign(spot, find());      // you tapped somebody else, and now they stand right there? Then the words look for another spot
      bubble(brush, spot, t, faces);
    });
    if (room.my.allGlad) drawFlip(brush, room, t);
  }

  // Every wish came true? Then Xochi flies along the string, turns over once, and leaves a trail of sparks.
  const SPARKS = 11;
  function flightSpot(area, part) {
    const { roof, foot } = loft().places(area);
    return { x: calmMotion ? area.middle : between(area.left - 110, area.right + 110, part), y: between(roof, foot, area.upright ? 0.42 : 0.5) - Math.sin(part * Math.PI) * 40 };
  }
  function drawFlip(brush, room, t) {
    const { box: area } = room, part = room.beatTime / 2.4, size = area.upright ? 1.35 : 1, { x, y } = flightSpot(area, part);
    if (part >= 1 || heroNow().id === "mascot") return;
    glow(brush, x, y, 170 * size, "255, 214, 110", 1);
    glow(brush, x, y, 100 * size, "255, 246, 205", 1);
    if (!calmMotion) for (let i = SPARKS; i > 0; i--) drawSpark(brush, area, part - 0.05 - i * 0.032, i);
    brush.save();
    brush.translate(x, y);
    if (!calmMotion) brush.rotate(smooth((part - 0.3) / 0.35) * Math.PI * 2);
    drawPerson(brush, "xochi", "cheer", 0, 44 * size, t, { size });
    brush.restore();
  }

  // One spark of the trail. The older it is, the smaller it gets, and it sinks a little.
  function drawSpark(brush, area, part, i) {
    if (part <= 0) return;
    const { x, y } = flightSpot(area, part), old = i / SPARKS, r = 21 * (1 - old * 0.65), up = Math.sin(i * 2.4) * 26;
    glow(brush, x, y + up + old * 46, r * 3.4, "255, 214, 110", 1 - old * 0.6);
    inked(brush, () => kit.star(brush, x, y + up + old * 46, 5, r, r * 0.5), i % 3 ? YELLOW : CREAM, 3, INK);
  }

  // ---------- the hands ----------

  // The next room of this evening. Quick play made two marks on this world, so they come along. Also when you press "Start again" in it.
  function goOn(id, after, how) {
    const { quick, practice } = world;
    startRoom(id, after, how);
    Object.assign(world, { quick, practice, again: () => goOn(id, after, how) });
  }

  // The doors swing open. A tap goes on.
  addHand("weekDoors", {
    quietIsRight: true,
    start(room) {
      showOf(room).openAt = room.time + 0.1;
      Sound.play("bell");
    },
    step(room) { if (room.beatTime > WELCOME) room.done(); },
    tap(room) { if (room.beatTime > NOT_YET) room.done(); },
    key(room, beat, name) { if (name === "jump") this.tap(room); },
    play() { return [["wait", 1], ["tap"]]; }
  });

  // A class of somebody else.
  addHand("weekWalkIn", {
    quietIsRight: true,
    start(room, beat) {
      const show = showOf(room), scene = show.scenes[beat.n || 0];
      if (!scene || scene.yours) return room.done();
      comeIn(room, beat.n || 0);
      if (scene.people.some(one => !one.glad)) sayOnce(room, show, "curious");
      else if (scene.people.length > 5) sayOnce(room, show, "many");
    },
    step(room) { if (room.beatTime > ONE_CLASS && !isFullNow(room, showOf(room))) room.done(); },
    tap(room) {
      if (room.beatTime < 0.2) return;
      showOf(room).hurryAt = room.time;
      room.done();
    },
    key(room, beat, name) { if (name === "jump") this.tap(room); },
    play() { return [["wait", 0.6], ["tap"]]; }
  });

  // Your class. They come in, one small thing goes wrong, and then you teach.
  addHand("weekYours", {
    quietIsRight: true,
    start(room) {
      const show = showOf(room), number = show.scenes.length - 1;
      if (Weeks.keep) Weeks.keep(room);
      fillYourClass(show.scenes);
      if (show.surprise.id === "door") whoPeeksIn(show.scenes[number].people);
      comeIn(room, number);
      if (show.surprise.id === "door") show.lights[show.lights.length - 1].at = Infinity;      // whoever peeks in is not on a mat yet
      room.say(SAY.yours);
    },
    step(room) {
      const show = showOf(room), { surprise } = show, time = timeIn(room, show), quiet = !isFullNow(room, show);
      if (surprise.since === null) {
        if (time < arrivesAt(lastOne(show)) + 0.7 || !quiet) return;
        surprise.since = room.time;
        return Sound.play("boing");
      }
      if (surprise.solved === null) { if (room.time - surprise.since > HELP_COMES) solve(room, show, true); return; }
      const since = room.time - surprise.solved, ready = since > (surprise.id === "door" ? 1.7 : 1.1) && quiet && show.lights.every(one => one.landed);
      if (!ready) return;
      if (!room.my.shown) return this.finish(room);
      if (!show.classAt) { show.classAt = room.time; this.nextMove(room, show); }
      if (room.time - show.classAt > CLASS_LONG) return this.finish(room);
      if (room.time - room.you.since > EACH_MOVE) this.nextMove(room, show);
    },
    // Class happens right here: you do a move, and everybody does it after you.
    nextMove(room, show, move) {
      const all = MOVES[sceneNow(show).kind] || MOVES.y;
      room.moved(move && sceneNow(show).kind === "y" ? move : all[show.moves % all.length]);
      Sound.note("bell", show.moves++ % 5, 0.3);
    },
    tap(room, beat, x, y) {
      const show = showOf(room), at = surpriseSpot(room, show);
      if (isFullNow(room, show) && room.time - show.fullAt > 0.3) show.hurryAt = room.time;
      if (isWaiting(show) && (x === undefined || Math.hypot(x - at.x, y - at.y) < at.tap + px(12))) solve(room, show);
    },
    move(room, beat, move) {
      const show = showOf(room);
      if (show.classAt && room.time - room.you.since > 0.25) this.nextMove(room, show, move);
    },
    key(room, beat, name) { if (name === "jump") this.tap(room, beat); },
    // Your class is a room of its own, and after it you come back here. Is it only shown? Then the evening goes on at once.
    finish(room) {
      const { my, how, after } = room, show = showOf(room), { id } = my.week || {}, came = show.scenes;
      const back = () => goOn("weekRoom", after, { ...how, part: "after", quiet: Boolean(my.full) || id === "w1", came, allGlad: my.allGlad, strung: show.strung, hadDay: false });
      const guests = came[came.length - 1].people.map(one => lookOf(one.who));      // the people of your class. They stand in the next room, too
      const dusk = evening(sceneNow(show)) ? duskColor(1) : "";                      // a moon class? Then it is evening in the next room, too
      if (my.shown && id === "w1") TeachCard.led(my.teach || "gradLesson", how);      // week 1 is one stamp. Later weeks get theirs when the round is over, in mats.js
      room.after = my.shown ? back : () => goOn(my.teach || "gradLesson", back, { ...how, mode: "score", week: true, guests, dusk });
      room.done();
    },
    play(room) {
      const show = showOf(room), at = surpriseSpot(room, show);
      return isWaiting(show) ? [["wait", 0.3], ["tap", at.x, at.y]] : show.classAt ? [["wait", 0.5], ["flick", "right"]] : [["wait", 0.3]];
    }
  });

  // Nobody, or only one person, in your class? Then the other teachers come. Everybody has somebody.
  // The three founders stay out of it, because whoever comes has something to say here.
  function fillYourClass(scenes) {
    const yours = scenes[scenes.length - 1], teachers = scenes.map(one => one.teacher).filter(who => who !== "you" && !FOUNDERS.includes(who)), extra = ["mate4", "mate5", "mate1"];
    for (const who of new Set([...teachers, ...extra])) if (yours.people.length < 3) yours.people.push({ who, glad: true, guest: true });
  }

  // Whoever peeks in at the door comes last. That is never the person in the wheelchair: it would look as if there was no room for the chair.
  function whoPeeksIn(people) {
    const last = people.length - 1, other = people.findIndex(one => !onWheels(one.who));
    if (onWheels(people[last].who) && other >= 0) [people[last], people[other]] = [people[other], people[last]];
  }

  // The good end of a class: everybody lies down. No touch does anything here.
  addHand("weekQuiet", {
    quietIsRight: true, fingerIsRight: true,
    start(room) {
      showOf(room).restAt = room.time;
      Sound.music(null);
      Sound.play("chime");
    },
    step(room, beat) { if (room.beatTime > (beat.seconds || REST)) room.done(); },
    end(room) { showOf(room).restAt = null; Sound.music(room.plan.music); }
  });

  // They get up and go home. Tap somebody, and they turn around and wave.
  addHand("weekThanks", {
    quietIsRight: true,
    start(room) {
      const show = showOf(room);
      Object.assign(show, { leaveAt: room.time, left: lineUp(room, sceneNow(show).people.length), wavedAt: [], waves: 0 });
      if (!room.my.allGlad) return;
      room.say(SAY.found);
      Sound.play("cheer");
    },
    step(room, beat, dt) {
      const show = showOf(room);
      stepHome(room, show, dt);
      if (show.left.every((_, i) => isGone(show, i)) && room.beatTime > (room.my.allGlad ? 2.4 : 1)) room.done();
    },
    tap(room, beat, x, y) {
      const show = showOf(room), i = whoIsAt(room, show, x, y);
      if (i >= 0) waveTo(room, show, i); else hurryHome(room, show);
    },
    // With a key: the next one who did not wave yet.
    key(room, beat, name) {
      const show = showOf(room), i = show.left.findIndex((_, n) => !isGone(show, n) && show.wavedAt[n] === undefined);
      if (name !== "jump") return;
      if (i >= 0) waveTo(room, show, i); else hurryHome(room, show);
    },
    play(room) { const { x, y, size } = placeOf(room.box, 0); return [["wait", 0.5], ["tap", x, y - 50 * size]]; }
  });

  // ---------- the last page ----------
  // The room is empty, and the string shines. Two buttons of the same size, and all the time in the world.

  // Is there more to do in the studio than the board? Then the first button leads to the page to choose, and it says so.
  const AGAIN = { week: { words: "One more week", picture: drawWeekPaper }, more: { words: "What's next?", picture: drawPaperAndBox } };
  const againNow = () => Weeks.jobs.length > 1 && Weeks.done > 0 ? AGAIN.more : AGAIN.week;
  const LAST_TWO = [{ id: "again", get words() { return againNow().words; }, get picture() { return againNow().picture; } }, { id: "night", words: "Good night", picture: drawMoon }];

  function drawWeekPaper(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.rotate(-0.05);
    inked(brush, () => brush.rect(-17, -20, 34, 41), "#fffdf4", 3.2, INK);
    ["#17a59b", "#e0457b", "#f2803d", "#e8b020"].forEach((color, i) => inked(brush, () => roundBox(brush, i % 2 ? 2 : -12, i < 2 ? -13 : 4, 10, 11, 3), color, 2, INK));
    brush.restore();
  }

  // A small paper, and in front of it a box for the helpers.
  function drawPaperAndBox(brush, x, y, size) {
    drawWeekPaper(brush, x - 11 * size, y - 1 * size, size * 0.95);
    brush.save();
    brush.translate(x + 15 * size, y + 20 * size);
    brush.scale(size, size);
    inked(brush, () => brush.rect(-15, -22, 30, 22), "#cf9a5f", 3.2, INK);
    inked(brush, () => polygon(brush, [-15, -22, 15, -22, 11, -29, -11, -29]), "#e3bd8d", 3.2, INK);
    fill(brush, -3, -28, 6, 13, "#f1e2c0");
    brush.restore();
  }

  function drawMoon(brush, x, y, size) {
    const r = 19 * size, third = Math.PI / 3, inside = 1.63;               // a big circle, and a second one bites a piece out of it
    inked(brush, () => { brush.arc(x, y, r, -third, third, true); brush.arc(x + r * 0.55, y, r * 0.87, inside, -inside); }, "#ffe9a8", 3.4, INK);
    inked(brush, () => kit.star(brush, x + r * 0.62, y - r * 0.1, 5, r * 0.36, r * 0.17), CREAM, 2, INK);
  }

  // Is a string full? Then one more week begins with a big day, and the button says so.
  const BIG_DAY = { id: "again", words: "A big day!", picture: drawThreeBulbs };
  const firstButton = () => Weeks.bigDay && Weeks.bigDay.waits({ ...Rooms.now().how, job: "" }) ? BIG_DAY : LAST_TWO[0];      // the job of today is over
  function drawThreeBulbs(brush, x, y, size) {
    line(brush, x - 26 * size, y - 16 * size, x + 26 * size, y - 16 * size, 3.4, INK);
    [-17, 0, 17].forEach((dx, i) => inked(brush, () => oval(brush, x + dx * size, y - 2 * size, 8 * size, 11 * size), ["#ff9ec4", CREAM, "#7fe6d6"][i], 3.2, INK));
  }

  function lastButtons(area) {
    const { top, wide, tall, upright } = area, stage = !upright && Weeks.myStage ? Weeks.myStage(area) : null;      // sideways the little stage of a big day stands there. Then the buttons move over
    const letters = Math.min(Math.max(18 / view.scale, 26), wide * 0.0535), across = Math.min(wide * 0.46, letters * 9.4);      // a small phone: smaller letters, so the words fit
    const middle = stage ? Math.min(area.middle, stage.left - 14 - across - letters / 2) : area.middle;
    return [firstButton(), LAST_TWO[1]].map((one, i) => ({ ...one, letters, wide: across, tall: letters * 4.1, x: middle + (i - 0.5) * (across + letters), y: top + tall * (upright ? 0.76 : 0.79) }));
  }

  // Everybody in this week got what they wanted? Then the friends who came along step out into the light in front of the door once more, and a light runs along the string.
  const JOY = 3.4;                       // so many seconds
  const JOY_SPOTS = [[0, 76], [-66, 66], [66, 66], [-34, 6], [34, 6]];      // three in front, and two look out between them. All of it is measured from the door
  const JOY_SIZE = 1.1;

  function drawJoy(brush, room, t) {
    const show = showOf(room), time = room.beatTime, { x, y } = doorstep(room.box), here = smooth(time / 0.4) * smooth((JOY - time) / 0.5);
    if (!room.my.allGlad || time > JOY) return;
    drawLightRun(brush, room, show.strung, time / JOY);
    const friends = show.scenes.flatMap(scene => scene.people).filter(one => one.friend).slice(0, JOY_SPOTS.length).map((one, i) => ({ ...one, i }));
    brush.save();
    brush.globalAlpha = here;
    for (const { who, i } of friends.reverse()) {          // whoever stands in the back is painted first
      const hop = calmMotion || onWheels(who) ? 0 : Math.abs(Math.sin(time * 5 + i * 1.1)) * 13;
      const out = calmMotion ? 1 : here;                       // 0 is in the door, 1 is out in the light
      const down = room.box.upright ? 1 : 0.65;                // sideways the buttons are closer
      drawPerson(brush, who, i % 2 ? "wave" : "cheer", x - 12 + JOY_SPOTS[i][0] * out, y + JOY_SPOTS[i][1] * down * out - hop, t + i, { size: between(0.7, JOY_SIZE, out) });
    }
    brush.restore();
  }

  // The bulbs that are on get bright, one after the other. Is the new string still empty? Then it is the one you filled last. part goes from 0 to 1.
  function drawLightRun(brush, room, strung, part) {
    const { box: area } = room, full = strung % FULL === 0, last = strung / FULL - 1, lit = full ? FULL : strung % FULL, up = full ? beamUp(area, last) : 0, { light } = full ? colorOf(last) : STRING_COLORS[0];
    if (!strung) return;
    bulbSpots(area).slice(0, lit).forEach(({ x, y }, i) => {
      const strong = calmMotion ? Math.sin(part * Math.PI) * 0.5 : 1 - Math.abs(i - part * 1.2 * (lit + 4) + 4) / 4;
      if (strong > 0) glow(brush, x, y + 8 - up, 26 + strong * 34, light, strong);
    });
  }

  function drawLastPage(brush, room) {
    lastButtons(room.box).forEach((button, i) => loft().button(brush, button, room.byKeys && i !== room.glow ? CREAM : YELLOW));
    if (Weeks.back) Weeks.back.draw(brush, room, false);
  }

  addHand("weekLast", {
    quietIsRight: true,
    start(room) {
      showOf(room).lastPage = true;
      Sound.play("paper");
      if (room.my.allGlad) for (let i = 0; i < 5; i++) room.later(0.3 + i * 0.4, () => Sound.note("bell", i, 0.4));      // with the light that runs along the string
    },
    hint() {},                                             // no big thumb: the two buttons say it themselves
    tap(room, beat, x, y) {
      if (room.beatTime < NOT_YET) return;
      if (Weeks.back && Weeks.back.isOn(room, x, y)) return Weeks.back.go(room);
      const one = lastButtons(room.box).find(button => Math.abs(x - button.x) < button.wide / 2 + 10 && Math.abs(y - button.y) < button.tall / 2 + 14);
      if (one) this.pick(room, one.id);
    },
    key(room, beat, name) {
      if (name === "left") room.glow = 0;
      if (name === "right") room.glow = 1;
      if (name === "jump" && room.beatTime > NOT_YET) this.pick(room, LAST_TWO[room.glow].id);
    },
    // Two people take turns in Quick play? Then one more week is for the other one.
    pick(room, id) {
      const { how, after } = room, takeTurns = how.quick && boxes.quick.how === "turns";
      Sound.play("pop");
      if (id === "again" && !takeTurns) room.after = () => goOn("weekRoom", after, { ...how, part: "", job: "", ready: "", quiet: false, came: null, allGlad: false, strung: how.practice ? how.strung : undefined });
      room.done();
    },
    play(room) { const one = lastButtons(room.box)[1]; return [["wait", 1], ["tap", one.x, one.y]]; }
  });

  // ---------- the whole picture ----------

  // Upright the quiet cloud hangs a little higher than in The Next Page. So its ring never lies on Margarita's hair.
  const cloudSky = area => area.upright ? { ...area, left: area.left - 8, top: area.top - 60 } : area;

  function draw(brush, room, t) {
    const show = showOf(room), { box: area } = room;
    drawRoom(brush, room, t);
    if (show.lastPage) {
      drawJoy(brush, room, t);
      return drawLastPage(brush, room);
    }
    const calm = show.restAt === null ? 0 : smooth((room.time - show.restAt) / 1.5);
    drawMats(brush, room, show);
    if (calm) fill(brush, area.left, area.top, area.wide, area.tall, "rgba(86, 62, 118, " + 0.34 * calm + ")");
    if (calm) loft().quiet(brush, cloudSky(area), calm, 0.5 - 0.5 * Math.cos(room.time * Math.PI / 2), t);
    drawPeople(brush, room, show, t);
    drawSign(brush, room, show);
    drawSurprise(brush, room, show, t);
    if (show.leaveAt !== null) drawThanks(brush, room, show, t);
    drawLights(brush, room, show);
  }

  Weeks.show = { wall: drawRoom, draw, step, of: showOf, goOn, besideDoor, faceOf, hidden, spotForWords, bubble };
})();
