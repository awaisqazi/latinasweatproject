// ============================================================
//  THE CARD OF 25: one small mat for every class you teach.
//  Pick a door, lead a class, breathe once together. Then you
//  stamp a mat on your card.
//
//  There is no hurry in here. Nothing on this card can get lost,
//  and it waits for you as long as you like.
//
//  Behind every door one rule is different:
//    a park           a gust of wind comes. Wait until it has passed
//    a school gym     there is an echo. The back row is a beat late
//    a library room   small moves only: "Shh!"
//
//  Try this: change GUSTS and the wind blows longer. Or change
//  the three colors in INKS and look at your stamps.
//
//  In this file, from top to bottom:
//    1. the tables      (doors, inks, who comes)
//    2. counting        (how many stamps, and who came to stay)
//    3. the card        (paper, small mats, ink)
//    4. stamping        (the wooden stamp, and the picture at 25)
//    5. the three doors
//    6. the class       (places, people, wind, echo, shh)
//    7. your sentence at the end
//    8. the beats and the room
//    9. the street, the park, the gym and the library, painted once
// ============================================================

const TeachCard = (() => {
  const kit = Art.kit;
  const { TAU, INK, hash, pick, mix, lighter, darker, roundBox, circle, oval, polygon, inked, toy, box: fill, line, inkedLine } = kit;


  // ==========================================================
  //  1. THE TABLES
  // ==========================================================

  const ALL = 25, IN_A_ROW = 5;                            // the small mats on the card
  const INKS = ["#7a5bb0", "#12a37a", "#dd4b22"];          // three ink pads: the mats of Margarita, Vanessa and Vero (matColor in neighbors.js), a bit darker

  const GUSTS = [2, 2.8, 1.6, 2.4];                        // park: seconds of wind before each of your moves
  const ECHO = 0.9;                                        // gym: so many seconds later the back row gets your move
  const SMALL = 110;                                       // library: a slide longer than this (in pixels) is too big. "Shh!"
  const LONG_KEY = 0.5;                                    // library: a key you hold longer than this is too big, too

  // rings: seconds until everybody has your move. There is one for each move.   wave: seconds from one row to the next.
  // calm is what the strip says when it is your turn. wait is what it says in the wind.
  const DOORS = [
    { id: "park", sign: ["A park"], mark: "tree", music: "parks", place: "parks", ground: "#74b84f",
      rings: [1.5, 1.6, 1.8, 2], wave: 0.3,
      calm: "Do a move, then wait.", wait: "Wait for the gust to pass.", breath: "In, and out. The whole park." },
    { id: "gym", sign: ["A school", "gym"], mark: "ball", music: "studio", place: "studio", ground: "#d99b55",
      rings: [2.2, 2.3, 2.3, 2.6], wave: 0.14,
      calm: "Do a move. Wait for the back row.", breath: "In, and out." },
    { id: "library", sign: ["A library", "room"], mark: "book", music: null, place: "evening", ground: "#9a6238",
      rings: [1.6, 1.7, 1.8, 2], wave: 0.26,
      calm: "Small moves only.", breath: "In, and out." }
  ];

  // Other rooms where you lead a class and breathe together once. They give a stamp, too.
  // A new room does not have to be in this list. It can say it itself: addRoom("sculpt", { youLead: true, ... })
  const YOU_LEAD = ["trainingLead", "lawnStage", "gradLesson", "nextpageRest"];
  const QUICK_LEAD = ["shelterFirst"];                     // in the Story the shelter is Margarita's class. In Quick play it is yours
  const NO_WORDS = ["nextpageRest"];                       // here the stamp comes without a word

  // Who comes, the closest mat first. Xavier never comes alone: Don Beto is next to him. The three founders have a mat in every class.
  // "new" is somebody you never saw before. "known" is somebody you met on the way.
  const SEATS = ["xavier", "beto", "new", "margarita", "known", "vero", "known", "vanessa", "new", "known", "new", "known"];
  const FIRST_CLASS = 8;                                   // so many come to the first classes. With every full row on your card it is one more

  // Every fifth class somebody liked it so much that they come to the studio and stay. These five people are made up.
  const FRIENDS = [3109, 3066, 3131, 3075, 3098];

  const CREAM = "#fff4e1", YELLOW = "#ffd23f", BEIGE = "#f0dfc4";
  const LETTERS = '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const MAT_COLORS = ["#e4572e", "#7a5bb0", "#4c86c6", "#d9567a", "#f2b134", "#17b890"];

  const limit = value => Math.max(0, Math.min(1, value));
  const soft = value => { const v = limit(value); return v * v * (3 - 2 * v); };       // starts slowly, ends slowly
  const between = (a, b, part) => a + (b - a) * part;
  const px = pixels => pixels / view.scale;                // from real pixels to steps of the picture

  function shape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  function outline(pen, color, thick, trace) {
    pen.beginPath();
    trace();
    pen.lineWidth = thick;
    pen.strokeStyle = color;
    pen.stroke();
  }


  // ==========================================================
  //  2. COUNTING
  //  The number of stamps is boxes.story.stamps. stampKinds has one
  //  letter for each stamp: which door it came from.
  // ==========================================================

  const KINDS = { t: "tree", b: "ball", k: "book", s: "sun" };        // sun: any other class
  const letterOf = mark => Object.keys(KINDS).find(letter => KINDS[letter] === mark) || "s";

  const count = () => Math.max(0, Math.min(ALL, Math.floor(Number(boxes.story.stamps)) || 0));
  const has = () => count() > 0;                           // you get the card in chapter 12, with stamp number one
  const kindsNow = () => typeof boxes.story.stampKinds === "string" ? boxes.story.stampKinds : "";
  const kindOfStamp = i => KINDS[kindsNow()[i]] || "sun";

  // number is the class you just taught. Is that mat stamped already? Then everything stays as it is.
  function addStamp(number, mark = "sun") {
    if (number <= count() || number > ALL) return;
    boxes.story.stamps = number;
    boxes.story.stampKinds = kindsNow().slice(0, number - 1).padEnd(number - 1, "s") + letterOf(mark);
    keepBox("story");
    if (number % IN_A_ROW === 0) MyClass.add(friend(number / IN_A_ROW - 1), "card");
  }

  // Did you lead a class in this room? how is what startRoom() got: { quick, practice }
  function youLed(room, how) {
    const says = (ROOMS[room] || {}).youLead;
    return Boolean(says) || YOU_LEAD.includes(room) || Boolean(how.quick) && QUICK_LEAD.includes(room);
  }

  // A class somewhere else is over. rooms.js calls this for every room that ends. Practice is practice: nothing counts there.
  function led(room, how = {}) {
    if (how.practice || !has() || count() >= ALL || !youLed(room, how)) return;
    const number = count() + 1;
    addStamp(number);
    if (NO_WORDS.includes(room)) return;
    Sound.play("sticker");
    tellStamp(number);
  }

  // Four weeks in a row? Then one message with the newest number waits for you, and not a whole line of them.
  // aboutCard: in Día de los Muertos these messages wait until the chapter is over (toastsWait in game.js).
  function tellStamp(number) {
    const waiting = toasts.find((one, i) => one.aboutCard && (i > 0 || !toastEnd));      // the one you read right now stays as it is
    if (waiting) waiting.text = stampWords(number); else toast(stampWords(number)).aboutCard = true;
    if (number === ALL) toast(FULL_CARD).aboutCard = true;
  }

  const FULL_CARD = "Twenty-five classes for your neighborhood. Look how many people came.";
  const stampWords = number => "Class " + number + " of " + ALL + ". Stamp!";

  const looks = {};
  const friend = i => looks[i] = looks[i] || People.make(FRIENDS[i], "yoga");
  const friends = () => FRIENDS.slice(0, Math.floor(count() / IN_A_ROW)).map((number, i) => friend(i));      // everybody who came to stay so far


  // ==========================================================
  //  3. THE CARD
  // ==========================================================

  const tallOf = wide => wide * 0.85;

  // Where the card is when it is open. In a narrow window it lies at the bottom, else next to you.
  function place(box) {
    const wide = box.upright ? Math.min(box.wide - 44, 560) : Math.min(box.wide * 0.62, 470), tall = tallOf(wide);
    return { x: box.upright ? box.middle - wide / 2 : box.right - wide - 18, y: box.bottom - tall - 24, wide, tall, beside: !box.upright };
  }

  // The middle of small mat number i, and how much room it has.
  function matAt({ x, y, wide }, i) {
    const cell = wide * 0.184, row = wide * 0.143;
    return { x: x + wide * 0.04 + cell * (i % IN_A_ROW + 0.5), y: y + wide * 0.108 + row * (Math.floor(i / IN_A_ROW) + 0.5), cell, row };
  }

  // Everything that is on the card. stamped(i) says which mats have ink.
  function paintCard(pen, card, stamped) {
    const { x, y, wide } = card, tall = tallOf(wide), u = wide / 500, edge = Math.max(6 * u, 3.4);      // a small card has a thick edge, too
    pen.save();
    pen.lineJoin = pen.lineCap = "round";
    inked(pen, () => roundBox(pen, x, y + 9 * u, wide, tall, 16 * u), INK, edge);
    toy(pen, () => roundBox(pen, x, y, wide, tall, 16 * u), CREAM, edge, INK, () => paintPaper(pen, card, u, tall));
    printWords(pen, x + 26 * u, y + 39 * u, u);
    for (let i = 0; i < ALL; i++) paintSmallMat(pen, matAt(card, i), u);
    for (let i = 0; i < ALL; i++) if (stamped(i)) paintStamp(pen, matAt(card, i), i, kindOfStamp(i));
    pen.restore();
  }

  // Thick paper: small fibers, a fold in the middle, and one corner that was in a pocket.
  function paintPaper(pen, { x, y, wide }, u, tall) {
    const right = x + wide, low = y + tall, fold = x + wide / 2, corner = [right - 34 * u, low, right, low - 30 * u];
    for (let i = 0; i < 70; i++) {
      const fx = x + hash(i, 401) * wide, fy = y + hash(i, 402) * tall, turn = hash(i, 403) * TAU, long = (3 + hash(i, 404) * 7) * u;
      line(pen, fx, fy, fx + Math.cos(turn) * long, fy + Math.sin(turn) * long, 1.2 * u, i % 3 ? "rgba(176, 134, 84, 0.2)" : "rgba(255, 255, 255, 0.9)");
    }
    fill(pen, x, low - 12 * u, wide, 12 * u, "rgba(190, 140, 80, 0.16)");
    line(pen, fold, y, fold + 2 * u, low, 2 * u, "rgba(160, 118, 76, 0.18)");
    line(pen, fold + 2.5 * u, y, fold + 4.5 * u, low, 2 * u, "rgba(255, 255, 255, 0.8)");
    line(pen, ...corner, 2 * u, "rgba(160, 118, 76, 0.4)");
    shape(pen, "rgba(214, 178, 128, 0.35)", () => polygon(pen, [...corner, right, low]));
  }

  // The printed line on top. The words are the ones of the first page.
  function printWords(pen, x, y, u) {
    pen.textAlign = "left";
    pen.textBaseline = "alphabetic";
    pen.font = "bold " + 25 * u + "px " + LETTERS;
    pen.fillStyle = INK;
    pen.fillText("25 community classes", x, y);
    INKS.forEach((ink, i) => shape(pen, ink, () => circle(pen, x + (374 + i * 30) * u, y - 9 * u, 9 * u)));      // three drops of ink
  }

  // Where the edges of a small mat are.
  const traceMat = (pen, { x, y, cell, row }, round) => roundBox(pen, x - cell * 0.42, y - row * 0.31, cell * 0.84, row * 0.62, round);

  function paintSmallMat(pen, at, u) {
    const across = at.cell * 0.3, up = at.row * 0.21;
    inked(pen, () => traceMat(pen, at, 8 * u), BEIGE, 3 * u, "#b3a08f");
    for (const side of [-1, 1]) line(pen, at.x + side * across, at.y - up, at.x + side * across, at.y + up, 3 * u, "#dcc7a8");
  }

  // ---------- ink ----------
  // A stamp is printed once on its own small picture, with holes where the rubber did not touch. Then it is only copied.

  const prints = {};
  const tilt = i => (hash(i, 411) - 0.5) * 0.5;            // nobody stamps straight

  function printOf(mark, ink) {
    const name = mark + ink;
    return prints[name] = prints[name] || kit.hiddenCanvas(220, 220, 1, pen => {
      pen.translate(110, 110);
      outline(pen, ink, 10, () => circle(pen, 0, 0, 96));
      outline(pen, ink, 4, () => circle(pen, 0, 0, 80));
      MARKS[mark](pen, ink);
      pen.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 240; i++) paintHole(pen, i);
    });
  }

  // A place without ink. There are bigger ones on one side: the hand leaned a bit.
  function paintHole(pen, i) {
    const x = (hash(i, 421) - 0.5) * 210, y = (hash(i, 422) - 0.5) * 210, lean = 0.5 + (x - y) / 420;
    shape(pen, "rgba(0, 0, 0, " + (0.35 + hash(i, 423) * 0.6) + ")", () => circle(pen, x, y, (0.7 + hash(i, 424) * 2.6) * lean * 1.7));
  }

  // Takes a line out of the ink again, so the paper shows.
  function cut(pen, trace) {
    pen.save();
    pen.globalCompositeOperation = "destination-out";
    outline(pen, "#000000", 7, trace);
    pen.restore();
  }

  // The pictures in the middle of a stamp. Every one is a single color, and the white lines are cut out.
  const MARKS = {
    tree(pen, ink) {
      for (const [x, y, r] of [[-24, -8, 27], [24, -10, 28], [0, -34, 28], [0, 2, 25]]) shape(pen, ink, () => circle(pen, x, y, r));
      shape(pen, ink, () => polygon(pen, [-8, 10, 8, 10, 14, 58, -14, 58]));
      fill(pen, -48, 54, 96, 8, ink);
      cut(pen, () => { pen.moveTo(0, 24); pen.lineTo(0, -8); pen.moveTo(0, 8); pen.lineTo(17, -10); });
    },
    ball(pen, ink) {
      shape(pen, ink, () => circle(pen, 0, 0, 56));
      cut(pen, () => { pen.moveTo(-60, 0); pen.lineTo(60, 0); pen.moveTo(0, -60); pen.lineTo(0, 60); });
      for (const side of [-1, 1]) cut(pen, () => pen.arc(side * 70, 0, 46, 0, TAU));
    },
    book(pen, ink) {
      for (const side of [-1, 1]) {
        shape(pen, ink, () => {
          pen.moveTo(side * 3, -30);
          pen.quadraticCurveTo(side * 30, -50, side * 62, -36);
          pen.lineTo(side * 62, 34);
          pen.quadraticCurveTo(side * 30, 22, side * 3, 42);
        });
        for (const y of [-20, -2, 16]) cut(pen, () => { pen.moveTo(side * 16, y); pen.quadraticCurveTo(side * 32, y - 9, side * 50, y - 5); });
      }
    },
    sun(pen, ink) {
      shape(pen, ink, () => pen.arc(0, 22, 34, Math.PI, 0));
      for (let i = 0; i < 5; i++) {
        const turn = Math.PI * (1.1 + i * 0.2), x = Math.cos(turn), y = Math.sin(turn);
        line(pen, x * 45, 20 + y * 45, x * 64, 20 + y * 64, 10, ink);
      }
      shape(pen, ink, () => roundBox(pen, -56, 30, 112, 14, 7));
    }
  };

  function paintStamp(pen, { x, y, row }, i, mark) {
    const size = row * 0.92;
    pen.save();
    pen.globalCompositeOperation = "multiply";
    pen.translate(x + (hash(i, 412) - 0.5) * row * 0.18, y + (hash(i, 413) - 0.5) * row * 0.12);
    pen.rotate(tilt(i));
    pen.drawImage(printOf(mark, INKS[i % INKS.length]), -size / 2, -size / 2, size, size);
    pen.restore();
  }


  // ==========================================================
  //  4. STAMPING
  //  room.my.card is made by the stamp beat. So any room can end with a stamp:
  //    beats: [ ..., ...TeachCard.stampBeats(1)]
  //    draw:  if (open) TeachCard.drawCard(brush, room, open)      open goes from 0 to 1
  // ==========================================================

  const DOWN = 0.14, UP = 0.35;                            // seconds: the stamp comes down, and it goes up again
  const LINE_COMES = 0.45;                                 // so long the card with your sentence needs to go away. Then Xochi says which class this was
  const HELLO = 2.4;                                       // so many seconds somebody who comes to stay waves next to you

  // number says which class this was. mark is the picture on the stamp.
  function stampBeats(number, mark = "sun") {
    const isFifth = number % IN_A_ROW === 0;
    return [
      { hand: "cardsStamp", card: "stamps", done: inkIsThere, start(room) {
        room.my.card = newCard(number, mark);
        room.say("");
        room.later(LINE_COMES, () => room.say(stampWords(number)));
      } },
      { card: "stamps", slow: true, seconds: isFifth ? 4.4 : 1.9, start: room => { if (isFifth) somebodyStays(room); } },
      ...(number === ALL ? [everybodyBeat(FULL_CARD)] : [])
    ];
  }

  // before: the mats that have ink already. Number one again? Then that mat is empty until you stamp it.
  function newCard(number, mark = "sun") { return { number, mark, before: count(), down: 0, up: 0, friend: 0, all: 0 }; }

  function press(room) {
    room.my.card.down = room.time;
    Sound.play("mat");
  }

  function inkIsThere(room) {
    const { card } = room.my;
    if (!card.down) press(room);
    card.up = room.time;
    Object.assign(room.my, { stamped: true, stampedAt: room.time });
    Sound.play("sticker");
    if (!room.how.practice) addStamp(card.number, card.mark);
  }

  function somebodyStays(room) {
    room.later(0.6, () => { room.my.card.friend = room.time; Sound.play("join"); });
    room.later(1.1, () => Sound.play("join"));
  }

  // The card is full. A small person on every mat. Without words when it was full already.
  function everybodyBeat(say) {
    return { card: "stamps", slow: true, seconds: say ? 9 : 5, say, start(room) {
      room.my.card = room.my.card || newCard(0);           // number 0: no mat is new today
      room.my.card.all = room.time;
      for (let i = 0; i < IN_A_ROW; i++) room.later(0.2 + i * 0.6, () => Sound.play("join"));
      room.later(3.2, () => Sound.play("cheer"));
    } };
  }

  // A finger anywhere on the card brings the stamp down. Lift it, and there is the ink.
  addHand("cardsStamp", {
    shows: () => SHOW_TAP,
    onCard(room, x, y) {
      const card = place(room.box);
      return x > card.x - 20 && x < card.x + card.wide + 20 && y > card.y - 60 && y < card.y + card.tall + 40;
    },
    isReady: room => room.beatTime > 0.35 && !room.my.card.down,
    down(room, beat, x, y) { if (this.isReady(room) && this.onCard(room, x, y)) press(room); },
    key(room, beat, name) { if (name === "jump" && this.isReady(room)) press(room); },
    tap(room) { if (!room.my.card.down) room.miss(); },
    step(room) {
      const { down } = room.my.card;
      if (down && room.time - down > (room.finger ? 0.9 : DOWN + 0.05)) room.done();      // a hand that stays down is fine, too
    },
    together(room, beat, part) { if (part > 0.6 && !room.my.card.down) press(room); },
    hint(brush, room) {
      const at = matAt(place(room.box), room.my.card.number - 1);
      brush.globalAlpha = 0.85;
      if (room.byKeys) drawKeys(brush, ["jump"], room.time % 1.6 < 0.5 ? ["jump"] : [], at.x, at.y + 60);
      else drawThumb(brush, SHOW_TAP.thumb, room.time % 2.4, at.x, at.y + 6, Math.max(1.5, px(1.7)));
    },
    play(room) {
      const card = place(room.box);
      return room.my.card.down ? [["wait", 0.2]] : [["wait", 0.4], ["hold", 0.2, card.x + card.wide / 2, card.y + card.tall / 2]];
    }
  });

  // How far the card is pressed down right now, 0 to 1.
  function pressedNow({ down, up }, time) {
    return down ? soft((time - down) / DOWN) * (1 - soft((up ? time - up : 0) / 0.25)) : 0;
  }

  function drawCard(brush, room, open) {
    const my = room.my.card, card = place(room.box);
    if (!my) return;
    const at = matAt(card, my.number - 1), pressed = pressedNow(my, room.time);
    brush.save();
    brush.translate(0, (1 - open) * (card.tall + 130) + pressed * 5);
    if (!calmMotion) leanCard(brush, card, at, pressed);
    if (my.friend) drawNewFriend(brush, room, card, my);
    brush.drawImage(stillCard(room, card, my), card.x - 12, card.y - 70, card.wide + 24, card.tall + 90);
    if (my.up) drawFresh(brush, at, my, room.time - my.up);
    if (my.all) drawEverybody(brush, room, card, room.time - my.all);
    else drawTool(brush, room, at, my);
    brush.restore();
  }

  // The card gives way a little where you press.
  function leanCard(brush, card, at, pressed) {
    const x = card.x + card.wide / 2, y = card.y + card.tall / 2;
    brush.translate(x, y);
    brush.rotate((at.x - x) / card.wide * 0.045 * pressed);
    brush.scale(1 - pressed * 0.012, 1 - pressed * 0.012);
    brush.translate(-x, -y);
  }

  // The card with everything that does not move, painted once. The mat of today is still empty on it.
  function stillCard(room, card, my) {
    return room.strip("card " + my.number + " " + my.before, card.wide + 24, card.tall + 90, pen => {
      const here = { ...card, x: 12, y: 70 };
      paintPeekers(pen, here, Math.floor(my.before / IN_A_ROW));
      paintCard(pen, here, i => i < my.before && i !== my.number - 1);
    });
  }

  // The ink is wet for a moment, and small drops jump out.
  function drawFresh(brush, at, my, since) {
    const i = my.number - 1, ink = INKS[i % INKS.length], out = limit(since / 0.4);
    paintStamp(brush, at, i, my.mark);
    if (out >= 1) return;
    for (let k = 0; k < 9; k++) {
      const turn = k * TAU / 9 + 0.3, far = at.row * (0.5 + out * (0.3 + hash(k, 431) * 0.35));
      shape(brush, ink, () => circle(brush, at.x + Math.cos(turn) * far, at.y + Math.sin(turn) * far, at.row * 0.055 * (1 - out)));
    }
  }

  // The wooden stamp waits beside the mat, so you see the mat and the words on the card.
  // It jumps over when you press, comes down, and flies away when it is done.
  function drawTool(brush, room, at, my) {
    const { row } = at, down = my.down ? limit((room.time - my.down) / DOWN) : 0, gone = my.up ? soft((room.time - my.up) / UP) : 0;
    if (gone === 1) return;
    const float = calmMotion ? 0 : Math.sin(room.time * 3) * 5, ink = INKS[(my.number - 1) % INKS.length];
    const x = between(at.x + row * 0.72, at.x, soft(down * 1.4)) + gone * 90;
    const y = between(at.y + row * 0.86 + float, at.y, down) - Math.sin(down * Math.PI) * row * 0.55 - gone * 60;
    if (!my.down) drawWaitingMat(brush, at, ink, room.time);
    brush.save();
    brush.globalAlpha = 1 - gone;
    shape(brush, "rgba(43, 27, 51, 0.24)", () => oval(brush, x + 5, at.y + row * (1 - down) * 0.98 + 7, row * 0.5, row * 0.24));
    brush.translate(x, y);
    brush.rotate(between(0.2, tilt(my.number - 1) * 0.6, down) + gone * 0.5);
    brush.scale(row / 74, row / 74);
    paintTool(brush, ink);
    brush.restore();
  }

  // This mat is next. Its edge glows in the color of the ink.
  function drawWaitingMat(brush, at, ink, t) {
    brush.save();
    brush.globalAlpha = calmMotion ? 0.8 : 0.6 + Math.sin(t * 4) * 0.3;
    outline(brush, ink, at.row * 0.07, () => traceMat(brush, at, at.row * 0.12));
    brush.restore();
  }

  // The stamp itself, 0 is the rubber: a wooden block, a neck and a round knob for your hand.
  function paintTool(brush, ink) {
    brush.lineJoin = "round";
    inked(brush, () => roundBox(brush, -34, -8, 68, 15, 5), ink, 5, INK);
    toy(brush, () => roundBox(brush, -31, -32, 62, 26, 7), "#d9995a", 5, INK, () => {
      fill(brush, 14, -34, 20, 30, "#b97a44");
      line(brush, -24, -26, 6, -26, 3, "#f0bf85");
    });
    toy(brush, () => traceNeck(brush), "#c8813f", 5, INK, () => fill(brush, 3, -64, 12, 34, "#a5662f"));
    toy(brush, () => oval(brush, 0, -76, 25, 22), "#b97a44", 5, INK, () => shape(brush, "#e2a466", () => oval(brush, -5, -80, 24, 20)));
    shape(brush, "#fbd9ae", () => oval(brush, -9, -84, 7, 5));
  }
  function traceNeck(brush) {
    brush.moveTo(-11, -32);
    brush.quadraticCurveTo(-7, -50, -11, -62);
    brush.lineTo(11, -62);
    brush.quadraticCurveTo(7, -50, 11, -32);
    brush.closePath();
  }

  // ---------- who comes to stay ----------

  // Whoever stayed looks over the edge of the card.
  const peekAt = (card, i) => ({ x: card.x + card.wide * (0.14 + i * 0.18), y: card.y + 34, size: 0.86 });
  function paintPeekers(pen, card, howMany) {
    for (let i = 0; i < howMany; i++) {
      const { x, y, size } = peekAt(card, i);
      drawPerson(pen, friend(i), "stand", x, y, i, { size, still: true });
    }
  }

  // The place right next to you, where everybody sees who it is.
  function helloAt(box, card) {
    if (card.beside) return { x: box.left + box.wide * 0.27, y: box.bottom - box.tall * 0.05, size: 1.4 };
    return { x: card.x + card.wide * 0.8, y: card.y - 2, size: 1.7 };
  }

  // Somebody of your class stays! They hop from their mat to your side and wave. Then they find a small place at the edge of the card.
  function drawNewFriend(brush, room, card, my) {
    const i = my.number / IN_A_ROW - 1, since = room.time - my.friend, there = helloAt(room.box, card);
    const from = seatNow(room, friend(i)) || { ...there, y: there.y + 160 };
    const hop = calmMotion ? 1 : limit(since / 0.55), rest = card.beside ? 0 : soft((since - HELLO) / 0.7), small = peekAt(card, i);
    const now = name => between(between(from[name], there[name], soft(hop)), small[name], rest);
    drawPerson(brush, friend(i), "wave", now("x"), now("y") - Math.sin(hop * Math.PI) * 60, room.time, { size: now("size") });
  }

  // On these mats of the full card stand people you know. The numbers are the five who came to stay.
  const ON_THE_CARD = { 2: 0, 6: "margarita", 8: 1, 12: "xavier", 13: "beto", 14: 2, 16: "vero", 20: 3, 22: "vanessa", 24: 4 };
  function whoStandsOn(i) {
    const who = ON_THE_CARD[i];
    if (typeof who === "number") return friend(who);
    return who && who !== heroNow().id ? who : People.make(3400 + i * 7, i % 2 ? "street" : "yoga");
  }

  // 25 small people. They are painted once, and then they pop up one after the other, each on a mat of the card.
  function drawEverybody(brush, room, card, since) {
    const { cell, row } = matAt(card, 0), tall = row * 1.3, wide = cell * IN_A_ROW;
    const picture = room.strip("everybody", wide, tall * IN_A_ROW, pen => paintEverybody(pen, cell, tall, row / 112)), sharp = picture.width / wide;
    for (let i = 0; i < ALL; i++) {
      const spot = matAt(card, i), part = limit((since - 0.2 - i * 0.12) / 0.3), pop = tall * popUp(part);
      if (!part) continue;
      shape(brush, "rgba(255, 244, 225, " + part * 0.62 + ")", () => circle(brush, spot.x, spot.y, row * 0.56));      // the ink steps back a little
      const from = [cell * (i % IN_A_ROW), tall * Math.floor(i / IN_A_ROW), cell, tall].map(number => number * sharp);
      brush.drawImage(picture, ...from, spot.x - cell / 2, spot.y + row * 0.42 - pop, cell, pop);
    }
  }

  // Up, a bit too far, and back.
  function popUp(part) {
    if (calmMotion) return part > 0 ? 1 : 0;
    return part + Math.sin(part * Math.PI) * 0.22;
  }

  function paintEverybody(pen, cell, tall, size) {
    const poses = ["wave", "stand", "cheer", "clap", "stand"];
    for (let i = 0; i < ALL; i++) {
      const x = cell * (i % IN_A_ROW + 0.5), y = tall * (Math.floor(i / IN_A_ROW) + 1) - 6 * size;
      drawPerson(pen, whoStandsOn(i), poses[i * 3 % 5], x, y, i * 0.7, { size, flip: i % 3 === 1 });
    }
  }


  // ==========================================================
  //  5. THE THREE DOORS
  // ==========================================================

  const SIGN = 1.27;                                       // so many doors high hangs the sign
  function signSize(wide, lines = 2) {
    const letters = Math.min(Math.max(24, px(17)), wide * 0.2), high = letters * 1.15;
    return { letters, high, tall: lines * high + 18 };
  }

  // Where the street is. We ask for every place again in every frame, because a phone can turn.
  function doorPlaces(box) {
    if (box.upright) return doorsUpright(box);
    const across = part => box.left + box.wide * part, narrow = box.wide < 1000;
    const wide = narrow ? 128 : 156, tall = narrow ? 220 : 212, foot = signFits(box, narrow ? 0.77 : 0.8, wide, tall, 58), floor = box.top + box.tall * 0.95;
    const card = narrow ? { x: across(0.02), y: box.top + box.tall * 0.2, wide: 205 } : { x: across(0.025), y: box.top + box.tall * 0.34, wide: 235 };
    if (narrow) return { foot, wide, tall, floor, card, at: [0.42, 0.64, 0.86].map(across), you: across(0.13), size: 1.15 };
    return { foot, wide, tall, floor, card, at: [0.45, 0.665, 0.88].map(across), you: across(0.285), size: 1.5 };
  }

  function doorsUpright(box) {
    const across = part => box.left + box.wide * part, down = part => box.top + box.tall * part, wide = box.wide * 0.25, tall = box.wide * 0.43;
    return { foot: signFits(box, 0.54, wide, tall, 108), wide, tall, floor: down(0.94), at: [0.175, 0.5, 0.825].map(across), you: across(0.21), size: 2,
             card: { x: across(0.41), y: down(0.675), wide: box.wide * 0.55 } };
  }

  // The doors stand low enough that no sign hides behind the words or the Pause button.
  function signFits(box, part, wide, tall, words) {
    return Math.max(box.top + box.tall * part, box.safe + px(words) + tall * SIGN + signSize(wide).tall);
  }

  // Which door is here? The sign over it counts, too.
  function doorHere(room, x, y) {
    const { at, foot, wide, tall } = doorPlaces(room.box);
    return at.findIndex(middle => Math.abs(x - middle) < wide * 0.64 && y > foot - tall * 1.55 && y < foot + 40);
  }

  // No class today? Back sits in the other corner from Pause. It goes to where you came from: My room, or the string of lamps.
  const BACK = 3;                                          // the doors are 0, 1 and 2
  const backPlace = box => ({ x: box.left + px(12), y: box.safe + px(10), wide: px(76), tall: px(44) });
  function isOnBack(room, x, y) {
    const back = backPlace(room.box), more = px(8);
    return x > back.x - more && x < back.x + back.wide + more && y > back.y - more && y < back.y + back.tall + more;
  }

  function goBack({ after }) {
    Sound.play("select");
    Rooms.close();
    after();
  }

  addHand("cardsDoor", {
    shows: () => SHOW_TAP,
    tap(room, beat, x, y) { this.pick(room, isOnBack(room, x, y) ? BACK : doorHere(room, x, y)); },
    up(room, beat, x, y) { this.pick(room, doorHere(room, x, y)); },
    pick(room, door) {
      if (room.beatTime < 0.3) return;
      if (door < 0) return room.miss();
      if (door === BACK) return goBack(room);
      room.my.door = door;
      room.done();
    },
    key(room, beat, name) {                                // left and right: from door to door, and to Back
      if (name === "left") room.my.glow = (room.my.glow + 3) % 4;
      if (name === "right") room.my.glow = (room.my.glow + 1) % 4;
      if (name === "jump") this.pick(room, room.my.glow);
    },
    hint(brush, room) {
      if (room.my.glow === BACK) return;                   // the yellow button says it already
      const { at, foot, tall } = doorPlaces(room.box), x = at[room.my.glow], y = foot - tall * 0.36;
      brush.globalAlpha = 0.85;
      if (room.byKeys) drawKeys(brush, ["jump"], room.time % 1.6 < 0.5 ? ["jump"] : [], x, y);
      else drawThumb(brush, SHOW_TAP.thumb, room.time % 2.4, x, y, Math.max(1.5, px(1.7)));
    },
    play(room) { const { at, foot, tall } = doorPlaces(room.box); return [["wait", 0.5], ["tap", at[room.my.number % 3], foot - tall * 0.4]]; }
  });

  // How far a door is open. The one under your finger opens a little, and when nobody touches, they take turns: look in here!
  function openNow(room, i) {
    const { my, finger } = room;
    if (my.wentAt) return i === my.door ? soft((room.time - my.wentAt) / 0.55) : 0;
    if (finger && !finger.name) return doorHere(room, finger.x, finger.y) === i ? 0.3 : 0;
    if (room.byKeys) return my.glow === i ? 0.3 : 0;
    const turn = room.time / 1.5, now = Math.floor(turn) % 3;
    return now === i ? Math.sin(turn % 1 * Math.PI) * 0.2 : 0;
  }

  const GOING = 1.3;                                       // seconds from the street into the class
  const goingIn = room => room.my.wentAt ? limit((room.time - room.my.wentAt) / GOING) : 0;

  function drawDoors(brush, room, t) {
    const { box, my } = room, at = doorPlaces(box), going = goingIn(room);
    brush.save();
    if (going && !calmMotion) walkIn(brush, box, at.at[my.door], at.foot - at.tall * 0.42, Math.pow(limit((going - 0.25) / 0.75), 2.2));
    room.painted(brush, "street", paintStreet);
    DOORS.forEach((door, i) => drawLeaves(brush, door, at.at[i], at.foot, at.wide, at.tall, openNow(room, i), room.byKeys && my.glow === i && !my.wentAt));
    if (has()) drawSmallCard(brush, room, at.card, t);
    drawPerson(brush, "you", my.wentAt ? "wave" : "stand", at.you, at.floor, t, { size: at.size, holds: my.wentAt ? "" : "mat" });
    brush.restore();
    if (my.door < 0) drawBack(brush, room);
    if (going > 0.45) fill(brush, box.left, box.top, box.wide, box.tall, "rgba(255, 248, 226, " + soft((going - 0.45) / 0.5) + ")");
  }

  // It looks like the Pause button. Yellow: your finger is on it, or the keys are.
  function drawBack(brush, room) {
    const { x, y, wide, tall } = backPlace(room.box), { finger } = room;
    const picked = room.byKeys ? room.my.glow === BACK : finger && isOnBack(room, finger.x, finger.y);
    brush.save();
    brush.globalAlpha = picked ? 1 : 0.8;
    inked(brush, () => roundBox(brush, x, y, wide, tall, px(12)), picked ? YELLOW : CREAM, px(3));
    brush.fillStyle = INK;
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.font = "bold " + px(15) + "px " + LETTERS;
    brush.fillText("Back", x + wide / 2, y + tall / 2);
    brush.restore();
  }

  // We walk to the door at x, y, and through it.
  function walkIn(brush, box, x, y, near) {
    const grow = 1 + near * 3.4;
    brush.translate(between(x, box.middle, near), between(y, (box.top + box.bottom) / 2, near));
    brush.scale(grow, grow);
    brush.translate(-x, -y);
  }

  // Your card, so you see how many classes there were. It is painted once.
  function drawSmallCard(brush, room, { x, y, wide }, t) {
    const across = wide + 16, tall = tallOf(wide) + 16;
    const picture = room.strip("small card", across, tall, pen => paintCard(pen, { x: 6, y: 4, wide }, i => i < count()));
    brush.save();
    brush.translate(x, y);
    brush.rotate(-0.05 + (calmMotion ? 0 : Math.sin(t * 1.1) * 0.008));
    brush.drawImage(picture, -6, -4, across, tall);
    brush.restore();
  }

  // The two halves of a door swing open, and light falls on the steps.
  function drawLeaves(brush, door, x, foot, wide, tall, open, glows) {
    const half = wide / 2, shut = 1 - open * 0.86;
    if (open) drawDoorLight(brush, x, foot, half, open);
    for (const side of [-1, 1]) {
      brush.save();
      brush.translate(x + side * half, foot);
      brush.scale(-side * shut, 1);
      LEAVES[door.id](brush, half, tall);                  // it is painted from the hinge at 0 to the middle at half
      brush.restore();
    }
    if (glows) outline(brush, YELLOW, 7, () => roundBox(brush, x - half - 13, foot - tall * 1.02 - 12, wide + 26, tall * 1.02 + 16, 14));
  }

  function drawDoorLight(brush, x, foot, half, open) {
    brush.save();
    brush.globalAlpha = open;
    brush.translate(x, foot);
    shape(brush, "rgba(255, 240, 180, 0.75)", () => polygon(brush, [-half * 0.7, 0, half * 0.7, 0, half * 1.25, 46, -half * 1.25, 46]));
    brush.restore();
  }

  const LEAVES = {
    park(b, half, tall) {                                  // a green iron gate
      b.lineCap = b.lineJoin = "round";
      outline(b, INK, 11, () => traceGate(b, half, tall));
      outline(b, "#2f8f6b", 5.5, () => traceGate(b, half, tall));
      inked(b, () => circle(b, half - 9, -tall * 0.42, 7), YELLOW, 4);
    },
    gym(b, half, tall) {                                   // a blue school door with a window and a bar
      toy(b, () => b.rect(2, -tall, half - 3, tall), "#3f78b8", 5, INK, () => {
        fill(b, half * 0.8, -tall, half * 0.2, tall, "#2f5f98");
        fill(b, 2, -30, half, 30, "#8fa3b8");
      });
      toy(b, () => roundBox(b, half * 0.3, -tall * 0.84, half * 0.44, tall * 0.34, 5), "#ffe9a8", 4, INK, () => {
        for (let k = -2; k < 9; k++) { const x = half * 0.2 + k * 9; line(b, x, -tall * 0.9, x + 40, -tall * 0.45, 1.4, "rgba(90, 70, 40, 0.35)"); }
      });
      inked(b, () => roundBox(b, half * 0.16, -tall * 0.4, half * 0.72, 9, 4), "#dfe7ee", 3.5);
    },
    library(b, half, tall) {                               // a heavy wooden door with a round top
      toy(b, () => traceRoundDoor(b, half, tall), "#a5643a", 5, INK, () => {
        for (let k = 1; k < 4; k++) line(b, half * k / 4, -tall, half * k / 4, 0, 2.5, "#84492a");
        fill(b, half * 0.84, -tall, half, tall, "#8b4e2d");
      });
      for (const y of [0.3, 0.62]) inked(b, () => roundBox(b, 4, -tall * y - 5, half * 0.62, 10, 4), "#5b4a56", 3);
      inked(b, () => circle(b, half - 14, -tall * 0.42, 6.5), YELLOW, 3.5);
    }
  };

  function traceGate(b, half, tall) {
    const top = x => -tall * (0.62 + 0.24 * Math.sin(x / half * Math.PI / 2)), end = half - 5;
    for (let k = 0; k <= 4; k++) { const x = 5 + k * (half - 10) / 4; b.moveTo(x, -5); b.lineTo(x, top(x)); }
    for (const y of [-14, -tall * 0.42]) { b.moveTo(5, y); b.lineTo(end, y); }
    b.moveTo(5, top(5));
    b.quadraticCurveTo(half * 0.45, top(half * 0.55) - 8, end, top(end));
  }

  function traceRoundDoor(b, half, tall) {
    b.moveTo(2, 0);
    b.lineTo(2, -tall + half);
    b.arc(half, -tall + half, half - 2, Math.PI, Math.PI * 1.5);
    b.lineTo(half, 0);
    b.closePath();
  }


  // ==========================================================
  //  6. THE CLASS
  // ==========================================================

  // A row is: how many, how far down, how big, from, to. The closest row comes first.
  // Every row stands in the gaps of the row before it, so you see every face.
  const ROWS_UPRIGHT = [
    [3, 0.672, 1.42, 0.17, 0.83],
    [2, 0.59, 1.2, 0.335, 0.665],
    [3, 0.524, 1.02, 0.18, 0.8],
    [2, 0.464, 0.86, 0.335, 0.645],
    [2, 0.416, 0.76, 0.17, 0.49]
  ];
  const ROWS_SIDE = [[3, 0.87, 1.05, 0.42, 0.9], [3, 0.735, 0.9, 0.36, 0.82], [6, 0.62, 0.76, 0.29, 0.84]];
  const ROWS_WIDE = [[4, 0.86, 1.2, 0.37, 0.93], [8, 0.65, 0.92, 0.27, 0.87]];

  // wall: where the floor begins. edge, side: the reader in the library. you, floor: that is you.
  function places(box) {
    const down = part => box.top + box.tall * part, across = part => box.left + box.wide * part, wide = box.wide > 1000;
    const rowsOf = rows => rows.map(([most, y, ...more]) => [most, down(y), ...more]);
    if (box.upright) return { wall: down(0.345), edge: down(0.382), edgeSize: 0.95, side: across(0.83),
                              you: across(0.5), floor: down(0.88), size: 1.85, rows: rowsOf(ROWS_UPRIGHT) };
    const all = { wall: down(0.43), edge: down(0.47), edgeSize: 0.82, floor: down(0.945) };
    if (wide) return { ...all, side: across(0.93), you: across(0.15), size: 1.55, rows: rowsOf(ROWS_WIDE) };
    return { ...all, side: across(0.9), you: across(0.17), size: 1.4, rows: rowsOf(ROWS_SIDE) };
  }

  // One place for each person, the closest row first. last is true in the back row.
  function seats(box, howMany) {
    const list = [];
    places(box).rows.forEach(([most, y, size, from, to], away) => {
      const many = Math.min(most, howMany - list.length);
      for (let i = 0; i < many; i++) list.push({ x: box.left + box.wide * between(from, to, i / Math.max(1, many - 1)), y: y + i % 2 * 5, size, away });
    });
    const back = Math.max(...list.map(seat => seat.away));
    return list.map(seat => ({ ...seat, last: seat.away === back }));
  }

  // Where is this person of your class right now? null when they are not here.
  function seatNow(room, who) {
    const { people = [] } = room.my, i = people.findIndex(one => one.who === who);
    if (i < 0) return null;
    const { x, y, size } = seats(room.box, people.length)[i];
    return { x, y: y - lookUp(room, places(room.box)), size };
  }

  // The class of today: SEATS from the top. Is the teacher one of the founders herself? Then nobody lies on her mat.
  function whoComes(number) {
    const fresh = newFaces(number), known = knownFaces(number), howMany = Math.min(SEATS.length, FIRST_CLASS + Math.floor(number / IN_A_ROW));
    const all = SEATS.map(seat => seat === "new" ? fresh.shift() : seat === "known" ? known.shift() : seat);
    return all.filter(who => who !== heroNow().id).slice(0, howMany).map((who, i) => ({ who, mat: matOf(who) || pick(MAT_COLORS, i + number, 441) }));
  }

  // The first one stays at the studio when this is class 5, 10, 15, 20 or 25.
  // They stand close to us, so each of them gets a hairdo you can tell apart.
  const NEW_HAIR = ["curls", "braids", "bun", "puffs", "tail"];
  function newFaces(number) {
    const faces = [0, 1, 2].map(i => ({ ...People.make(3000 + number * 11 + i * 4, i % 2 ? "street" : "yoga"), hairdo: NEW_HAIR[(number + i * 2) % 5], hair: pick(["#1f1720", "#3a221c", "#2a1a1c", "#5b3423"], number + i, 443) }));
    if (number % IN_A_ROW === 0) faces[0] = friend(number / IN_A_ROW - 1);
    return faces;
  }

  // Your friends take turns, so you see others every time.
  function knownFaces(number) {
    const all = [...MyClass.list().filter(look => look.from !== "card"), ...friends(), "meche", "dad"], first = number * 3 % all.length;
    return [...all.slice(first), ...all.slice(0, first)];
  }

  // The mat somebody always brings. Nothing when they have none of their own.
  const matOf = who => who.mat || (NEIGHBORS[who] || {}).mat || (isFounder(who) ? matColor(who) : "");

  const doorNow = room => DOORS[room.my.door] || DOORS[0];
  const isWindy = room => room.time < room.my.gustTo;

  // How hard the wind blows, 0 to 1. It starts softly and ends softly.
  function windNow(room) {
    const { gustFrom, gustTo } = room.my;
    return room.time > gustTo + 0.3 ? 0 : soft((room.time - gustFrom) / 0.4) * (1 - soft((room.time - gustTo + 0.35) / 0.6));
  }

  // You do a move and everybody does it, too. Each door has its own rule for WHEN.
  addHand("cardsLead", {
    shows: () => SHOW_TAP,
    start(room) { this.next(room, 0.9); },
    next(room, seconds) {                                  // the next move. In the park the wind comes first
      const my = room.my;
      my.readyAt = room.time + seconds;
      if (doorNow(room).id !== "park" || room.count >= GUSTS.length) return;
      Object.assign(my, { gustFrom: my.readyAt - 0.3, gustTo: my.readyAt + GUSTS[room.count], told: false });
      my.readyAt = my.gustTo;
      room.later(seconds - 0.3, () => { Sound.play("wind"); room.say(doorNow(room).wait); });
    },

    down(room) { if (room.waiting) this.tooSoon(room); },
    move(room, beat, name) {
      const my = room.my, { id } = doorNow(room);
      if (room.waiting) return;
      if (isWindy(room)) return this.flap(room);
      if (room.time < my.readyAt || room.count >= doorNow(room).rings.length) return;
      if (id === "library") my.trying = { name, since: room.time, far: 0 }; else this.lead(room, name);
    },
    key(room) { if (room.waiting) this.tooSoon(room); },

    // The library: how far does the finger go? The move only counts when you lift, and only when it was small.
    slide(room, beat, x, y) {
      const { trying } = room.my, { finger } = room;
      if (!trying || !finger) return;
      trying.far = Math.hypot(x - finger.startX, y - finger.startY) * view.scale / SMALL;
      if (trying.far > 1) this.shh(room);
    },
    up(room) { this.small(room); },
    tap(room) { this.small(room); },
    keyUp(room) { this.small(room); },
    small(room) { const { trying } = room.my; if (trying) this.lead(room, trying.name); },
    shh(room) {
      const my = room.my, { name } = my.trying;
      my.shhs++;
      if (my.shhs > 3) return this.lead(room, name);       // big is just how your arms are today. Then we make it small for you
      Object.assign(my, { trying: null, shhAt: room.time, readyAt: room.time + 1.1 });
      Sound.play("paper");
    },
    tryingLong(room) {                                     // a key, or a thumb that does not lift
      const long = room.time - room.my.trying.since;
      if (room.byKeys && long > LONG_KEY) this.shh(room);
      if (!room.byKeys && long > 1.6) this.small(room);
    },

    // It counts. The move travels from row to row, and the ring closes when the last row has it.
    lead(room, name) {
      const my = room.my, door = doorNow(room), n = room.count;
      my.trying = null;
      room.moved(name);
      Object.assign(room, { waiting: true, ring: 0 });
      Sound.note("bell", n % 5, 0.4);
      if (door.id === "gym") room.later(ECHO, () => Sound.note("bell", n % 5, 0.4));
    },
    // Too soon: they mix up their arms, laugh, and the ring starts again. Nothing is lost, and after three times it goes on anyway.
    tooSoon(room) {
      room.early++;
      if (room.early > 3) return;
      room.ring = 0;
      room.my.mixedAt = room.you.since = room.time;
      Sound.play("boing");
    },
    // A move in the wind: the mats fly up, and everybody holds on.
    flap(room) {
      if (room.time - room.my.flapAt < 0.8) return;
      room.my.flapAt = room.time;
      Sound.play("boing");
      room.say(doorNow(room).wait);
    },

    step(room, beat, dt) {
      const my = room.my, door = doorNow(room);
      if (room.waiting || isWindy(room)) room.quiet = 0;   // waiting is just right here
      if (door.id === "park" && !my.told && room.time > my.gustTo) { my.told = true; Sound.play("tick"); room.say(door.calm); }
      if (my.trying) this.tryingLong(room);
      if (room.count >= door.rings.length && !room.waiting && room.time > my.readyAt) return room.done();
      if (!room.waiting) return;
      room.ring = Math.min(1, room.ring + dt / door.rings[room.count]);
      if (room.ring === 1) this.theyHaveIt(room);
    },
    theyHaveIt(room) {
      room.waiting = false;
      room.count++;
      Sound.play("join");
      room.laterInRoom(0.45, () => { if (!room.waiting && room.beat.hand === "cardsLead") room.moved("stand"); });
      this.next(room, 0.8);
    },
    helped(room) { if (!room.waiting) room.moved("reachUp"); room.my.trying = null; },

    play(room) {
      const { middle, top, bottom } = room.box, y = (top + bottom) / 2, step = px(48);
      if (room.waiting || room.time < room.my.readyAt + 0.1) return [["wait", 0.2]];
      const moves = [["tap"], ["slide", middle, y, middle + step, y, 0.2], ["slide", middle, y, middle, y + step, 0.2]];
      return [moves[room.count % 3], ["wait", 0.1]];
    }
  });

  // ---------- drawing the people ----------

  // When your move gets to this person: a bit later in every row. In the gym the back row is a whole beat late.
  const lateBy = (door, seat) => door.id === "gym" && seat.last ? ECHO : 0.08 + seat.away * door.wave;

  // In the library everything is small: half of the way.
  const howBig = door => door.id === "library" ? 0.5 : 1;

  function poseOfStudent(room, seat, i) {
    const { my, beat } = room, door = doorNow(room), wind = windNow(room), since = moment => room.time - moment;
    if (my.claps) return { pose: i % 3 === 1 ? "cheer" : "clap", from: "stand", blend: limit((since(my.claps) - i * 0.05) * 4) };
    if (beat.hand === "breathe") return { pose: "breatheStand", from: "stand", blend: limit(room.beatTime * 2) };
    if (since(my.inAt) < 1.3) return { pose: i % 2 ? "wave" : "stand" };
    if (wind > 0.25) return { pose: "sit", from: "stand", blend: wind * 1.4 };                 // they sit down on their mats, so nothing flies away
    if (since(my.mixedAt) < 0.7) return { pose: i % 2 ? "dance" : "wave" };
    const wave = copyWave(room, 1, lateBy(door, seat));
    return glide(room, wave.pose, wave.ring * 2.2, door);
  }

  // From standing into your move, and later softly back. part is how far they are, 0 to 1.
  function glide(room, pose, part, door) {
    const { you } = room, isNew = pose === you.pose, before = (you.before || {}).pose;
    if (pose !== "stand") return { pose, from: "stand", blend: (isNew ? limit(part) : 1) * howBig(door) };
    const comesBack = isNew && before && before !== "breathe" && door.id !== "library";
    return comesBack ? { pose, from: before, blend: limit(part) } : { pose };
  }

  // How far somebody leans: in the wind everybody a bit. And Margarita wobbles while she holds your move. She laughs about it.
  function leanOf(room, who, i, wind, t) {
    if (calmMotion) return 0;
    if (who === "margarita" && room.waiting) return Math.sin(t * 6) * 0.05 * (1 - room.ring);
    return wind * (0.07 + Math.sin(t * 7 + i * 1.7) * 0.03);
  }

  function drawStudent(brush, room, { who, mat }, seat, i, t, air) {
    const { x, y, size } = seat, { my } = room, how = poseOfStudent(room, seat, i), wind = windNow(room);
    const flap = Math.max(wind * 0.5, 1 - (room.time - my.flapAt) / 0.8), stays = my.card && my.card.friend && who === friend(my.card.number / IN_A_ROW - 1);
    drawMat(brush, x, y + 5, size, mat, calmMotion ? Math.min(0.3, flap) : flap, t + i * 0.6);
    if (stays) return;                                     // they stand next to you now. Only the mat is still here
    brush.save();
    brush.translate(x, y);
    brush.rotate(leanOf(room, who, i, wind, t));
    brush.scale(1, 1 + air * 0.05);
    drawPerson(brush, who, how.pose, 0, 0, t + i * 0.37, { size, flip: x > room.box.middle && how.pose !== "breatheStand", from: how.from, blend: how.blend });
    brush.restore();
  }

  // A yoga mat. wind (0 to 1) lifts the end that nobody stands on.
  function drawMat(brush, x, y, size, color, wind, t) {
    if (wind <= 0.02) return People.mat(brush, x, y, size * 1.3, color);
    const w = 48 * size, lift = part => wind * 34 * size * Math.max(0, part - 0.35) * (1 + Math.sin(t * 11 - part * 5) * 0.55);
    inked(brush, () => {
      for (let k = 0; k <= 8; k++) brush.lineTo(x - w * 0.94 + w * 1.84 * k / 8, y - 4 * size - lift(k / 8));
      for (let k = 8; k >= 0; k--) brush.lineTo(x - w * 1.14 + w * 2.24 * k / 8, y + 5 * size - lift(k / 8));
      brush.closePath();
    }, color, 2.5, darker(color, 0.35));
  }

  function poseOfYou(room) {
    const { my } = room, { trying } = my;
    if (my.claps) return { pose: my.stamped ? "cheer" : "wave" };
    if (room.time - my.shhAt < 0.9) return { pose: "hold", from: "stand", blend: 1 };
    if (trying) return { pose: trying.name, from: "stand", blend: Math.min(0.5, 0.2 + trying.far * 0.5) };       // your person follows your finger
    return glide(room, room.you.pose, (room.time - room.you.since) * 5, doorNow(room));
  }

  function drawYou(brush, room, at, t) {
    const how = poseOfYou(room), wind = windNow(room), { size } = at, { closer } = words();
    const floor = at.floor - (closer ? closer(size, 60) * limit(lookUp(room, at) / 60) : 0);      // a card is open and your face is low, like in the X? Then you stand a little closer
    drawMat(brush, at.you, floor + 6, size * 0.72, matColor("you"), wind * 0.3, t);
    brush.save();
    brush.translate(at.you, floor);
    brush.rotate(calmMotion ? 0 : wind * Math.sin(t * 6) * 0.03);
    drawPerson(brush, "you", how.pose, 0, 0, t, { size, from: how.from, blend: how.blend });
    brush.restore();
    if (room.beat.hand === "breathe") drawRing(brush, at.you, at.floor - 62 * size, 62 + roomBreath(room) * 46, 1, "rgba(255, 246, 220, 0.9)");
  }

  // The circle over the back row closes when they have it. It is a dot when it is your turn.
  function drawWaitRing(brush, room, spots) {
    if (room.beat.hand !== "cardsLead" || isWindy(room) || room.count >= doorNow(room).rings.length) return;
    const back = spots.filter(seat => seat.last), x = (back[0].x + back[back.length - 1].x) / 2, y = back[0].y - back[0].size * 118 - 28;
    shape(brush, "rgba(255, 244, 225, 0.9)", () => circle(brush, x, y, 29));
    if (room.waiting) drawRing(brush, x, y, 21, 1, "rgba(43, 27, 51, 0.25)");
    if (room.waiting) drawRing(brush, x, y, 21, room.ring);
    else if (room.time > room.my.readyAt) drawRing(brush, x, y, 21, 0);
  }

  // ---------- what is special behind each door ----------

  // Wind: long white lines and leaves, all in the same direction.
  function drawWind(brush, room, at, t) {
    const wind = windNow(room), slow = calmMotion ? 0.25 : 1;
    if (!wind) return;
    brush.save();
    brush.lineCap = "round";
    for (let i = 0; i < 11; i++) drawGust(brush, room.box, at.wall, i, wind, t * slow);
    for (let i = 0; i < 14; i++) drawFlyingLeaf(brush, room.box, at.wall, i, wind, t * slow);
    brush.restore();
  }

  function drawGust(brush, box, wall, i, wind, t) {
    const way = (t * (0.5 + hash(i, 451) * 0.35) + hash(i, 452)) % 1, long = 90 + hash(i, 453) * 130;
    const x = box.left - long + way * (box.wide + long * 2), y = wall - 90 + (box.bottom - wall + 40) * hash(i, 454);
    brush.globalAlpha = wind * Math.sin(way * Math.PI) * 0.85;
    outline(brush, "#ffffff", 3 + hash(i, 455) * 3, () => {
      brush.moveTo(x, y);
      brush.bezierCurveTo(x + long * 0.35, y - 16, x + long * 0.6, y + 14, x + long, y - 4);
      if (i % 3 === 0) brush.arc(x + long, y - 18, 14, Math.PI / 2, -Math.PI * 0.8, true);      // a curl at the end
    });
  }

  function drawFlyingLeaf(brush, box, wall, i, wind, t) {
    const way = (t * (0.34 + hash(i, 461) * 0.3) + hash(i, 462)) % 1, color = pick(["#8fd05a", "#f2c14b", "#e98a3a"], i, 464);
    brush.save();
    brush.globalAlpha = wind;
    brush.translate(box.left - 20 + way * (box.wide + 40), wall - 60 + (box.bottom - wall) * hash(i, 463) + Math.sin(way * 9 + i) * 30);
    brush.rotate(t * 4 + i);
    inked(brush, () => { brush.moveTo(-12, 0); brush.quadraticCurveTo(0, -10, 12, 0); brush.quadraticCurveTo(0, 10, -12, 0); }, color, 2.5);
    brush.restore();
  }

  // The echo: your move goes to the back wall as three rings, and comes home again.
  function drawEcho(brush, room, at, t) {
    if (!room.waiting) return;
    const { box } = room, far = Math.hypot(box.wide * (box.upright ? 0.4 : 0.8), at.floor - at.wall), [from, to] = box.upright ? [1.18, 1.82] : [-0.36, 0.08];
    brush.save();
    brush.beginPath();
    brush.rect(box.left, box.top, box.wide, box.tall);
    brush.clip();
    for (let i = 0; i < 3; i++) {
      const way = (room.time - room.you.since - i * 0.12) / ECHO, home = way > 1, part = home ? 2 - way : way;
      if (way <= 0 || part <= 0) continue;
      brush.globalAlpha = (home ? 0.35 : 0.7) * Math.min(1, part * 3) * (1 - i * 0.22);
      outline(brush, "#fffbe6", 9 - i * 2, () => brush.arc(at.you, at.floor - 60 * at.size, 40 + part * far, from * Math.PI, to * Math.PI));
    }
    brush.restore();
  }

  // The library: somebody reads, and a cat sleeps on the books. A big move wakes one eye.
  function drawReaders(brush, room, at, t) {
    const { side, edge, edgeSize: s } = at, { my, finger } = room, shh = room.time - my.shhAt < 1.7;
    drawPerson(brush, my.reader, shh ? "handOut" : "hold", side + 18 * s, edge - 16 * s, t * 0.6, { size: s * 0.98, flip: true, holds: "book" });
    brush.save();
    brush.translate(side, edge);
    brush.scale(s, s);
    brush.lineJoin = "round";
    drawReadingTable(brush);
    drawCat(brush, -36, -72, 0.8, shh, t);
    brush.restore();
    if (my.trying && finger && !finger.name) drawQuietCircle(brush, finger.startX, finger.startY);
  }

  function drawReadingTable(brush) {
    toy(brush, () => roundBox(brush, -62, -52, 134, 14, 5), "#c98247", 5, INK, () => fill(brush, -62, -43, 140, 8, "#a5662f"));
    for (const x of [-50, 54]) inked(brush, () => roundBox(brush, x, -38, 9, 40, 2), "#a5662f", 4);
    for (const [y, wide, color] of [[-62, 52, "#c8443c"], [-71, 44, "#2f7f78"]]) inked(brush, () => roundBox(brush, -58, y, wide, 10, 3), color, 3.5);
  }

  // Stay inside this circle, and your move is small.
  function drawQuietCircle(brush, x, y) {
    const trace = () => brush.arc(x, y, SMALL / view.scale, 0, TAU);
    brush.save();
    brush.setLineDash([14, 13]);
    shape(brush, "rgba(255, 246, 220, 0.14)", trace);
    outline(brush, "rgba(255, 246, 220, 0.75)", 5, trace);
    brush.restore();
  }

  function drawCat(brush, x, y, size, awake, t) {
    const air = calmMotion ? 0 : Math.sin(t * 1.4) * 0.03, FUR = "#e98f3c", DARK = "#c26c24";
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size * (1 + air));
    brush.lineCap = "round";
    toy(brush, () => traceCatBack(brush), FUR, 4, INK, () => { for (const at of [-8, 6, 20]) line(brush, at, -36, at + 4, -14, 5, DARK); });
    inkedLine(brush, 34, -4, 8, -3, 8, FUR);
    toy(brush, () => traceCatHead(brush), FUR, 4, INK, () => line(brush, -22, -34, -22, -22, 5, DARK));
    if (awake) { shape(brush, "#fffdf4", () => circle(brush, -30, -16, 5.5)); shape(brush, INK, () => circle(brush, -30, -16, 2.8)); }
    outline(brush, INK, 2.6, () => {
      if (!awake) brush.arc(-30, -18, 4.5, 0.2, Math.PI - 0.2);
      brush.moveTo(-10, -17);
      brush.arc(-14, -18, 4.5, 0.2, Math.PI - 0.2);
      brush.moveTo(-24, -8);
      brush.lineTo(-20, -8);
    });
    brush.restore();
  }
  function traceCatBack(brush) {
    brush.moveTo(-34, 0);
    brush.quadraticCurveTo(-36, -32, 2, -32);
    brush.quadraticCurveTo(38, -30, 36, 0);
    brush.closePath();
  }
  function traceCatHead(brush) {
    brush.moveTo(-42, -12);
    for (const [x, y] of [[-40, -38], [-28, -28], [-16, -28], [-5, -38], [-2, -12]]) brush.lineTo(x, y);
    brush.quadraticCurveTo(-22, 4, -42, -12);
    brush.closePath();
  }

  // A kite over the park. You see the wind in it before you feel it.
  function drawKite(brush, room, at, t) {
    const { box } = room, { upright } = box, wind = windNow(room), move = calmMotion ? 0 : 1;
    const x = box.left + box.wide * (upright ? 0.3 : 0.4) + wind * 34 + Math.sin(t * 0.7) * 10 * move;
    const y = at.wall - (upright ? 158 : 96) - wind * 22 + Math.sin(t * 1.1) * 6 * move;
    brush.save();
    outline(brush, "rgba(43, 27, 51, 0.6)", 2, () => {     // the string goes down to somebody behind the trees
      brush.moveTo(x, y);
      brush.quadraticCurveTo(x - 60, y + 90, box.left + box.wide * (upright ? 0.12 : 0.3), at.wall - 6);
    });
    brush.translate(x, y);
    brush.rotate(0.35 + wind * 0.4 + Math.sin(t * (2 + wind * 4)) * 0.05 * move);
    brush.lineJoin = brush.lineCap = "round";
    outline(brush, "#d9567a", 4, () => { for (let k = 0; k <= 10; k++) brush.lineTo(Math.sin(t * 5 * move + k * 0.9) * k * 0.9 * (1 + wind), 34 + k * 7); });
    toy(brush, () => polygon(brush, [0, -34, 25, -6, 0, 36, -25, -6]), "#e4572e", 5, INK, () => {
      shape(brush, YELLOW, () => polygon(brush, [0, -40, 30, -6, 0, -6]));
      shape(brush, "#17b890", () => polygon(brush, [0, 40, -30, -6, 0, -6]));
    });
    brush.restore();
  }


  // ==========================================================
  //  7. YOUR SENTENCE AT THE END
  //  The words and your pick live in the chapter of the first class. Here we only show them.
  // ==========================================================

  const words = () => CHAPTERS.firstclass || {};

  // The sentence belongs to the person of the Story. In Quick play somebody else may teach, and then it stays a secret.
  function isMine() {
    const { id, look } = heroNow();
    return Story.isOn() || boxes.story.me === (look && look.uid || id);
  }

  // The words of whoever teaches now. "" when they never picked a sentence. Then the class claps all the same.
  function yourWords() {
    const { endings = [], yourSentence } = words(), id = yourSentence && isMine() ? yourSentence() : "";
    return (endings.find(one => one[0] === id) || ["", ""])[1];
  }

  // May you pick a line here? Quick play writes nothing down.
  function canPick(room) {
    const { drawList, listCard, keepSentence } = words();
    return Boolean(drawList && listCard && keepSentence && HANDS.firstclassPick && boxes.story.me && isMine()) && !room.how.quick;
  }

  function sentencePlace(box) {
    const corner = px(104), wide = Math.min(box.upright ? box.wide - 60 : box.wide - corner * 2 - 30, 640);
    const letters = Math.max(28, px(18)), tall = letters * 1.3 + 84;
    const x = box.middle - wide / 2, y = box.upright ? box.safe + px(64) : box.top + 12, size = Math.max(33, px(23));
    // The pencil sits on the corner of the card, and the big words end before it.
    return { x, y, wide, tall, letters, words: wide - size * 2 - 12, pencil: { x: x + wide - size * 0.3, y: y + tall + size * 0.45, size } };
  }

  // The card stays a moment. Touch the pencil, and you may pick another line. Touch anywhere else, and it goes on.
  addHand("cardsSentence", {
    quietIsRight: true,
    start(room) { room.my.pencil = false; },
    onPencil(room, x, y) {
      const { pencil } = sentencePlace(room.box);
      return canPick(room) && Math.hypot(x - pencil.x, y - pencil.y) < pencil.size + px(8);
    },
    tap(room, beat, x, y) {
      if (room.beatTime < 0.8) return;
      room.my.wantsList = this.onPencil(room, x, y);
      if (room.my.wantsList || room.beatTime > 2) room.done();
    },
    key(room, beat, name) {                                // left and right: to the pencil and back. Space: go on
      if (name !== "jump") room.my.pencil = canPick(room) && !room.my.pencil;
      else if (room.beatTime > 0.8) { room.my.wantsList = room.my.pencil; room.done(); }
    },
    step(room, beat) { if (room.beatTime > (yourWords() ? beat.seconds : beat.seconds / 2)) room.done(); },
    play: () => [["wait", 2.2], ["tap"]]
  });

  function drawSentence(brush, room, open) {
    const { box, my } = room, said = yourWords(), card = sentencePlace(box), middle = card.y + card.tall / 2;
    if (!said || !open) return;
    brush.save();
    brush.translate(box.middle, middle);
    brush.scale(0.5 + open * 0.5, 0.5 + open * 0.5);
    brush.translate(-box.middle, -middle);
    brush.globalAlpha = limit(open * 2);
    inked(brush, () => roundBox(brush, card.x, card.y + 8, card.wide, card.tall, 18), INK, 6);
    inked(brush, () => roundBox(brush, card.x, card.y, card.wide, card.tall, 18), CREAM, 6);
    brush.textAlign = "center";
    brush.textBaseline = "alphabetic";
    brush.fillStyle = INK;
    brush.font = "bold " + card.letters + "px " + LETTERS;
    brush.fillText("You just took a class by", box.middle, card.y + 16 + card.letters);
    writeBig(brush, said, box.middle, card.y + card.tall - 26, sentenceSize(brush, card.words));
    if (canPick(room) && room.beat.hand === "cardsSentence") drawPencil(brush, card.pencil, my.pencil, room.time);
    brush.restore();
  }

  // So big are the letters that the longest of the seven lines still fits. So all seven are the same size.
  function sentenceSize(brush, wide) {
    brush.font = "bold 100px " + LETTERS;
    const widest = Math.max(...words().endings.map(one => brush.measureText(one[1]).width));
    return Math.min(52, wide / widest * 100);
  }

  // Your sentence, in the color of your mat.
  function writeBig(brush, said, x, y, big) {
    brush.font = "bold " + big + "px " + LETTERS;
    brush.lineJoin = "round";
    brush.lineWidth = big * 0.17;
    brush.strokeStyle = INK;
    brush.strokeText(said, x, y);
    brush.fillStyle = lighter(matColor("you"), 0.25);
    brush.fillText(said, x, y);
  }

  // A pencil means: you can write something else.
  function drawPencil(brush, { x, y, size }, glows, t) {
    const u = size / 33;
    inked(brush, () => circle(brush, x, y + 4 * u, size), INK, 4);
    inked(brush, () => circle(brush, x, y, size), glows ? YELLOW : CREAM, 5);
    brush.save();
    brush.translate(x, y);
    brush.rotate(-0.8 + (calmMotion ? 0 : Math.sin(t * 3) * 0.08));
    brush.scale(u, u);
    inked(brush, () => roundBox(brush, 12, -6, 11, 12, 3), "#ff8fa3", 3);
    inked(brush, () => brush.rect(-10, -6, 23, 12), "#f2a53a", 3);
    inked(brush, () => polygon(brush, [-10, -6, -22, 0, -10, 6]), "#f7dcb4", 3);
    shape(brush, INK, () => circle(brush, -20, 0, 2.6));
    brush.restore();
  }


  // ==========================================================
  //  8. THE BEATS AND THE ROOM
  // ==========================================================

  const isIn = room => room.my.inAt > 0;                   // are we behind the door already?

  // The question stays over the list only when the card leaves room for it.
  const question = room => words().hasRoom && words().hasRoom(room.box) ? HER.oneSentence : "";

  // The list of seven lines. wanted() is false? Then this beat is over at once.
  const listBeat = wanted => ({
    hand: "firstclassPick", card: "list", say: question, patience: 30, most: 90,
    start(room) { if (wanted(room)) Object.assign(room.my, { said: "", chosen: "" }); else room.done(); },
    done(room) { if (room.my.chosen) words().keepSentence(room.my.chosen); }
  });

  // "You just took a class by ...", and everybody claps.
  const sentenceBeat = wanted => ({
    hand: "cardsSentence", card: "line", seconds: 5,
    start(room) {
      if (!wanted(room)) return room.done();
      room.my.wantsList = false;
      if (room.my.claps) return;
      room.my.claps = room.time;
      Sound.play("cheer");
    }
  });

  function beats(room) {
    const { door } = room.my, askFirst = canPick(room) && !yourWords();        // you never picked a sentence? Then you are asked, like in class 1
    return [
      ...(door < 0 ? [{ hand: "cardsDoor", card: "doors", say: "Tap a door.", done: chooseDoor }] : []),
      { slow: true, card: "doors", seconds: GOING, start: goIn, done: comeIn },
      { hand: "cardsLead", say: now => doorNow(now).id === "park" ? "" : doorNow(now).calm, done: stopLeading },
      { hand: "breathe", breaths: 1, say: now => doorNow(now).breath, done: now => now.moved("stand") },
      ...(askFirst ? [{ say: HER.oneSentence }, listBeat(() => true)] : []),
      sentenceBeat(() => true),
      ...(canPick(room) ? [listBeat(now => now.my.wantsList), sentenceBeat(now => Boolean(now.my.wantsList && now.my.chosen))] : []),
      ...cardBeats(room)
    ];
  }

  // The card comes out at the end. Not before chapter 12, and not when you only practice: nothing counts there.
  function cardBeats(room) {
    const { number } = room.my;
    if (!has() || room.how.practice) return [];
    if (number > ALL) return [everybodyBeat()];
    const [first, ...rest] = stampBeats(number), begin = first.start;
    first.start = now => { begin(now); now.my.card.mark = doorNow(now).mark; };        // the picture of your door. We only know it now
    return [first, ...rest];
  }

  function chooseDoor(room) { if (room.my.door < 0) room.my.door = room.my.glow % 3; }       // nobody picked one? Then it is the one that glows

  function goIn(room) {
    room.my.wentAt = room.time;
    Sound.play("whoosh");
    room.later(GOING * 0.6, () => { Sound.music(doorNow(room).music); Sound.place(doorNow(room).place); });
  }
  function comeIn(room) {
    Object.assign(room.my, { inAt: room.time, people: whoComes(room.my.number) });
    room.moved("stand");
  }
  function stopLeading(room) {
    Object.assign(room.my, { trying: null, gustTo: 0, gustFrom: 0 });
    room.moved("stand");
  }

  // You can also come with a door in your hand: startRoom("cardsClass", after, { door: "gym" })
  function start(room) {
    const number = count() + 1, door = DOORS.findIndex(one => one.id === room.how.door);
    cutThemOut();
    return {
      number, door, glow: number % 3, people: [], reader: { ...People.make(3011, "street"), glasses: true },
      wentAt: 0, inAt: 0, claps: 0,                                                       // when we went to the door, when we came in, when they clap
      readyAt: 0, gustFrom: 0, gustTo: 0, told: true, mixedAt: -9, flapAt: -9,            // the next move, the wind, and small accidents
      trying: null, shhs: 0, shhAt: -9,                                                   // the library
      lit: "", litAt: 0, said: "", chosen: "", wantsList: false, pencil: false,           // your sentence
      open: { list: 0, line: 0, stamps: 0 }, card: null, stamped: false                   // the cards, and how far each one is open
    };
  }

  // Somebody with a face of their own is cut out of paper the first time we draw them. We do that now, so nothing stops later.
  function cutThemOut() {
    const pen = kit.hiddenCanvas(1, 1, 1, () => {}).getContext("2d");
    for (const who of SEATS) if (who !== "new" && who !== "known") drawPerson(pen, who, "stand", 0, 0, 0);
  }

  function step(room, dt) {
    const { open } = room.my, speed = calmMotion ? 99 : 2.6;
    for (const name in open) open[name] = limit(open[name] + (room.beat.card === name ? dt : -dt) * speed);
  }

  const PAINTERS = {
    park: (pen, box, number) => paintPark(pen, box, number),
    gym: (pen, box) => paintGym(pen, box),
    library: (pen, box) => paintLibrary(pen, box)
  };

  // A card at the bottom of a narrow window: the class moves up, so you still see your own face over the edge.
  function lookUp(room, at) {
    const { box, my } = room, most = at.floor - at.size * 122 - box.top;
    const over = (card, open) => soft(open) * Math.max(0, Math.min(at.floor - card.y - 60, most));
    if (!box.upright || !my.open) return 0;
    return Math.max(over(place(box), my.open.stamps), my.open.list && words().listCard ? over(words().listCard(box), my.open.list) : 0);
  }

  function draw(brush, room, t) {
    const { box, my } = room, at = places(box);
    if (!isIn(room)) return drawDoors(brush, room, t);
    brush.save();
    brush.translate(0, -lookUp(room, at));
    drawClass(brush, room, at, t);
    brush.restore();
    drawSentence(brush, room, soft(my.open.line));
    if (my.open.list && words().drawList) words().drawList(brush, room, soft(my.open.list));
    if (my.open.stamps) drawCard(brush, room, soft(my.open.stamps));
    const since = room.time - my.inAt;                     // out of the light of the door
    if (since < 0.5) fill(brush, box.left, box.top, box.wide, box.tall, "rgba(255, 248, 226, " + (1 - since / 0.5) + ")");
  }

  function drawClass(brush, room, at, t) {
    const { box, my } = room, door = doorNow(room), spots = seats(box, my.people.length), breathing = room.beat.hand === "breathe";
    fill(brush, box.left, box.bottom - 4, box.wide, box.tall, door.ground);
    room.painted(brush, door.id + " room", (pen, b) => PAINTERS[door.id](pen, b, my.number));
    if (door.id === "park") drawKite(brush, room, at, t);
    if (door.id === "library") drawReaders(brush, room, at, t);
    if (door.id === "gym") drawEcho(brush, room, at, t);
    for (let i = my.people.length - 1; i >= 0; i--) drawStudent(brush, room, my.people[i], spots[i], i, t, breathing ? roomBreath(room) : 0);
    if (room.time - my.shhAt < 1.7) drawWish(brush, "Shh!", at.side + 14 * at.edgeSize, at.edge - 112 * at.edgeSize, t);
    drawWaitRing(brush, room, spots);
    drawYou(brush, room, at, t);
    if (door.id === "park") drawWind(brush, room, at, t);
  }

  addRoom("cardsClass", { chapter: "firstclass", name: "Class of 25", music: "parks", place: "parks", start, beats, step, draw });

  // ---------- the two ways to the doors ----------

  // 1. A step for the chapter of the first class: the lamp shines already, and you teach class 1 again? Then the three doors come after it.
  // 2. open(after): the card hangs in My room, and you touch it. The Story opens the same step, because it knows who you are there.
  let wayBack = null;                                      // what comes after the class when you came from My room

  addStep("cardsDoors", () => {
    const after = wayBack;
    wayBack = null;
    if (after) return startRoom("cardsClass", () => { Story.leave(); after(); });
    if (Story.isLit("firstclass") && has()) startRoom("cardsClass", nextStep); else nextStep();
  });

  function open(after) {
    const step = (words().steps || []).findIndex(([kind]) => kind === "cardsDoors");
    if (step < 0) return startRoom("cardsClass", after);
    wayBack = after;
    Story.openLamp("firstclass", { replay: true, step });
  }


  // ==========================================================
  //  9. FOUR PICTURES, painted once
  // ==========================================================

  // Many round puffs make a tree. Dark ones first, then the green, then the sunny side.
  function paintLeaves(pen, x, y, size, leaf, seed, ink = true) {
    const puffs = (color, dx, dy, grow, more = 0) => shape(pen, color, () => {
      for (let i = 0; i < 11; i++) {
        const reach = Math.sqrt((i + 0.5) / 11), r = size * (0.36 + hash(i, seed + 330) * 0.16);
        circle(pen, x + Math.cos(i * 2.4) * reach * size * 0.86 + dx * r, y + Math.sin(i * 2.4) * reach * size * 0.7 + dy * r, r * grow + more);
      }
    });
    if (ink) puffs(INK, 0, 0, 1, 5);
    puffs(darker(leaf, 0.2), 0.06, 0.1, 1);
    puffs(leaf, -0.06, -0.08, 0.9);
    puffs(mix(leaf, "#f6f3a0", 0.42), -0.32, -0.42, 0.4);
  }

  function paintTree(pen, x, base, size, leaf, seed) {
    const trunk = () => {
      pen.moveTo(x - 20 * size, base);
      pen.quadraticCurveTo(x - 9 * size, base - 20 * size, x - 11 * size, base - 120 * size);
      pen.lineTo(x + 11 * size, base - 120 * size);
      pen.quadraticCurveTo(x + 10 * size, base - 20 * size, x + 22 * size, base);
      pen.closePath();
    };
    toy(pen, trunk, "#a2714b", 5, INK, () => fill(pen, x + 2 * size, base - 130 * size, 30 * size, 140 * size, "#835a3e"));
    paintLeaves(pen, x, base - 165 * size, 82 * size, leaf, seed);
  }

  function paintCloud(pen, x, y, size) {
    for (const [drop, color] of [[size * 0.3, "#d5e7f3"], [0, "#ffffff"]]) shape(pen, color, () => {
      roundBox(pen, x - size * 2.6, y - size * 0.3 + drop, size * 5.2, size * 0.9, size * 0.45);
      for (const [dx, dy, r] of [[-1.1, -0.5, 0.85], [0.25, -1, 1.15], [1.4, -0.3, 0.75]]) circle(pen, x + size * dx, y + size * dy + drop, size * r);
    });
  }

  // Where in the sky, from left to right and from top to bottom, and how big.
  function paintClouds(pen, box, low, list) {
    for (const [x, y, size] of list) paintCloud(pen, box.left + box.wide * x, box.top + (low - box.top) * y, size);
  }

  // Bushes far away, one next to the other. up: how much higher some of them are.
  const FAR_GREEN = ["#5c9c4e", "#6aa956", "#4f8f53"];
  function paintBushes(pen, box, y, { step, size, grow = 0, up = 0, air, seed }) {
    for (let i = 0; i * step < box.wide + step; i++) {
      const leaf = mix(pick(FAR_GREEN, i, seed + 2), "#d5ebf3", air);
      paintLeaves(pen, box.left + i * step + hash(i, seed) * 30, y - hash(i, seed + 1) * up, size + hash(i, seed + 1) * grow, leaf, i, false);
    }
  }

  // One long board or stripe on the floor. At the wall it is near wide, in front of you it is far wide.
  function floorBoard(pen, box, i, near, far, wall, low) {
    polygon(pen, [box.middle + i * near, wall, box.middle + (i + 1) * near, wall, box.middle + (i + 1) * far, low, box.middle + i * far, low]);
  }

  // A door or a window with a round top. more makes it a bit bigger on every side.
  function traceArch(pen, x, base, half, tall, more = 0) {
    pen.moveTo(x - half - more, base + more);
    pen.lineTo(x - half - more, base - tall + half);
    pen.arc(x, base - tall + half, half + more, Math.PI, 0);
    pen.lineTo(x + half + more, base + more);
    pen.closePath();
  }

  // A wall of bricks or stones. Every second row starts half a stone later.
  function paintStones(pen, left, foot, wide, high, stone, rowHigh, color) {
    for (let row = 0; row * rowHigh < high; row++) {
      const y = foot - row * rowHigh;
      line(pen, left, y, left + wide, y, 2, color);
      for (let x = left + row % 2 * stone / 2; x < left + wide; x += stone) line(pen, x, y, x, y - rowHigh, 1.8, color);
    }
  }

  function paintSky(pen, box, low, colors) {
    const sky = pen.createLinearGradient(0, box.top, 0, low);
    colors.forEach((color, i) => sky.addColorStop(i / (colors.length - 1), color));
    fill(pen, box.left, box.top, box.wide, low - box.top + 4, sky);
  }

  // ---------- the street with three doors ----------

  function paintStreet(pen, box) {
    const at = doorPlaces(box), { foot, wide, tall } = at, walk = foot + (box.bottom - foot) * (box.upright ? 0.3 : 0.42);
    pen.lineJoin = pen.lineCap = "round";
    paintSky(pen, box, foot, ["#5fb0e6", "#a5d8f3", "#fbeccb"]);
    paintClouds(pen, box, foot, [[0.2, 0.21, 22], [0.68, 0.27, 17], [0.93, 0.17, 14]]);
    paintBushes(pen, box, foot - 52, { step: 92, size: 52, up: 26, air: 0.25, seed: 471 });
    paintGate(pen, at.at[0], foot, wide, tall);
    paintGymFront(pen, at.at[1], foot, wide, tall);
    paintLibraryFront(pen, at.at[2], foot, wide, tall);
    DOORS.forEach((door, i) => paintSign(pen, at.at[i], foot - tall * (door.id === "park" ? 1.12 : SIGN), wide, door.sign));
    paintSidewalk(pen, box, foot, walk);
  }

  // Slabs of stone, and somebody drew on them with chalk.
  function paintSidewalk(pen, box, foot, walk) {
    const deep = box.bottom - foot, crack = "rgba(120, 100, 84, 0.35)";
    fill(pen, box.left, foot, box.wide, deep, "#d8cbb6");
    fill(pen, box.left, foot, box.wide, 7, "#efe5d3");
    line(pen, box.left, foot, box.right, foot, 5, INK);
    for (let i = -9; i <= 9; i++) line(pen, box.middle + i * 74, foot + 4, box.middle + i * 142, box.bottom, 2.5, crack);
    for (let i = 1; i < 5; i++) { const y = foot + deep * Math.pow(i / 5, 1.35); line(pen, box.left, y, box.right, y, 2.5, crack); }
    for (let i = 0; i < 60; i++) {
      const x = box.left + hash(i, 481) * box.wide, y = walk + (hash(i, 482) - 0.3) * deep * 0.8;
      shape(pen, i % 2 ? "rgba(255, 255, 255, 0.35)" : "rgba(110, 90, 76, 0.2)", () => circle(pen, x, y, 2 + hash(i, 483) * 2));
    }
    if (box.upright) paintChalk(pen, box.left + box.wide * 0.8, foot + deep * 0.17, 1.25);
    else paintChalk(pen, box.left + box.wide * 0.6, foot + deep * 0.55, 0.8);
  }

  // Five boxes to hop on, and a sun.
  function paintChalk(pen, x, y, u) {
    pen.save();
    pen.globalAlpha = 0.85;
    pen.translate(x, y);
    pen.scale(u, u);
    const chalks = ["#fffdf4", "#ffb3c7", "#fffdf4", "#a8e3d2", "#ffe27a"];
    chalks.forEach((color, i) => outline(pen, color, 5, () => pen.rect(i * 44 - 150, i % 2 ? -24 : -10, 40, 22)));
    outline(pen, "#ffe27a", 5, () => {
      circle(pen, 110, 0, 15);
      for (let k = 0; k < 8; k++) {
        const across = Math.cos(k * TAU / 8), down = Math.sin(k * TAU / 8);
        pen.moveTo(110 + across * 22, down * 15);
        pen.lineTo(110 + across * 34, down * 23);
      }
    });
    pen.restore();
  }

  function paintSign(pen, x, y, wide, lines) {
    const { letters, high, tall } = signSize(wide, lines.length), across = Math.max(wide * 0.86, letters * 5.6);
    inked(pen, () => roundBox(pen, x - across / 2, y - tall + 5, across, tall, 9), INK, 5);
    inked(pen, () => roundBox(pen, x - across / 2, y - tall, across, tall, 9), CREAM, 5);
    pen.fillStyle = INK;
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    pen.font = "bold " + letters + "px " + LETTERS;
    lines.forEach((words, i) => pen.fillText(words, x, y - tall + 7 + letters * 0.93 + i * high));
  }

  // Looking through the door: a small piece of what is behind it.
  function paintInside(pen, trace, paint) {
    pen.save();
    pen.beginPath();
    trace();
    pen.clip();
    paint();
    pen.restore();
    inked(pen, trace, "rgba(0, 0, 0, 0)", 7);
  }

  function paintGate(pen, x, foot, wide, tall) {
    const half = wide / 2;
    for (const side of [-1, 1]) {                          // an iron fence, and a hedge behind it
      for (let k = 0; k < 4; k++) inkedLine(pen, x + side * (half + 26 + k * 17), foot, x + side * (half + 26 + k * 17), foot - tall * 0.5, 4, "#2f8f6b");
      inkedLine(pen, x + side * (half + 14), foot - tall * 0.42, x + side * (half + 90), foot - tall * 0.42, 4, "#2f8f6b");
    }
    paintInside(pen, () => pen.rect(x - half, foot - tall, wide, tall), () => {
      fill(pen, x - half, foot - tall, wide, tall, "#aee0f5");
      shape(pen, "#fff6c2", () => circle(pen, x - half * 0.4, foot - tall * 0.72, 17));
      paintLeaves(pen, x + half * 0.55, foot - tall * 0.5, 40, "#5fa84a", 4, false);
      fill(pen, x + half * 0.48, foot - tall * 0.45, 9, tall * 0.2, "#8a6142");
      fill(pen, x - half, foot - tall * 0.3, wide, tall * 0.3, "#8fce62");
      shape(pen, "#e9d7a6", () => polygon(pen, [x - 9, foot - tall * 0.3, x + 9, foot - tall * 0.3, x + 38, foot, x - 38, foot]));
    });
    for (const side of [-1, 1]) paintPost(pen, x + side * (half + 11), foot, tall);
    const arch = () => pen.arc(x, foot - tall * 0.96, half + 10, Math.PI * 1.06, Math.PI * 1.94);
    outline(pen, INK, 13, arch);
    outline(pen, "#2f8f6b", 6, arch);
  }

  // A brick post with a round stone on top.
  function paintPost(pen, x, foot, tall) {
    toy(pen, () => roundBox(pen, x - 13, foot - tall * 1.04, 26, tall * 1.04, 3), "#c4694d", 5, INK, () => {
      for (let k = 0; k < 14; k++) line(pen, x - 13, foot - k * 19, x + 13, foot - k * 19, 2, "#9c4c38");
      fill(pen, x + 4, foot - tall * 1.1, 10, tall * 1.2, "rgba(90, 30, 40, 0.2)");
    });
    inked(pen, () => circle(pen, x, foot - tall * 1.08, 12), "#efe2c8", 4.5);
  }

  function paintGymFront(pen, x, foot, wide, tall) {
    const half = wide / 2, left = x - half * 1.5, across = wide * 1.5, high = tall * 1.62;
    toy(pen, () => pen.rect(left, foot - high, across, high), "#cf7a4d", 6, INK, () => {
      paintStones(pen, left, foot, across, high, 25, 13, "rgba(130, 60, 40, 0.36)");
      fill(pen, left + across * 0.86, foot - high, across, high, "rgba(80, 30, 40, 0.16)");
    });
    inked(pen, () => roundBox(pen, left - 9, foot - high - 12, across + 18, 20, 4), "#f3e3c6", 5);
    paintInside(pen, () => pen.rect(x - half, foot - tall, wide, tall), () => {
      fill(pen, x - half, foot - tall, wide, tall, "#ffedc0");
      fill(pen, x - half, foot - tall * 0.5, wide, tall * 0.25, "#4c86c6");
      fill(pen, x - half, foot - tall * 0.27, wide, tall * 0.3, "#e0a45c");
      inked(pen, () => pen.rect(x - 24, foot - tall * 0.86, 48, 32), "#ffffff", 3.5);
      line(pen, x - 13, foot - tall * 0.86 + 34, x + 13, foot - tall * 0.86 + 34, 5, "#e4572e");
    });
    paintBall(pen, x - half * 1.24, foot - 15, "#f2803d");
    paintBall(pen, x + half * 1.27, foot - 15, "#4c86c6");
  }

  function paintBall(pen, x, y, color) {
    inked(pen, () => circle(pen, x, y, 15), color, 4.5);
    line(pen, x - 15, y, x + 15, y, 2.5, INK);
    line(pen, x, y - 15, x, y + 15, 2.5, INK);
  }

  function paintLibraryFront(pen, x, foot, wide, tall) {
    const half = wide / 2, left = x - half * 1.5, across = wide * 1.5, high = tall * 1.5;
    toy(pen, () => pen.rect(left, foot - high, across, high), "#ead5ab", 6, INK, () => {
      paintStones(pen, left, foot, across, high, 48, 26, "rgba(150, 116, 70, 0.36)");
      fill(pen, left + across * 0.86, foot - high, across, high, "rgba(120, 80, 50, 0.16)");
    });
    inked(pen, () => polygon(pen, [left - 12, foot - high, x, foot - high - tall * 0.3, left + across + 12, foot - high]), "#d9bd88", 6);
    inked(pen, () => circle(pen, x, foot - high - tall * 0.1, 11), "#7fb8cf", 4);
    paintInside(pen, () => traceArch(pen, x, foot, half, tall), () => {
      fill(pen, x - half, foot - tall, wide, tall, "#f3c878");
      for (let row = 0; row < 4; row++) {
        const y = foot - tall * (0.86 - row * 0.19), book = wide / 16;
        for (let k = 0; k < 16; k++) fill(pen, x - half + k * book, y + hash(k + row * 9, 491) * 8, book - 1.5, tall * 0.15, pick(BOOKS, k + row * 16, 492));
        fill(pen, x - half, y + tall * 0.16, wide, 6, "#8b5a34");
      }
      fill(pen, x - half, foot - tall * 0.13, wide, tall * 0.13, "#a5663c");
    });
    inked(pen, () => roundBox(pen, x - half * 1.36, foot - tall * 0.66, 11, 26, 4), "#ffe27a", 4);                // a lamp beside the door
    kit.glow(pen, x - half * 1.36 + 5, foot - tall * 0.6, 40, "255, 226, 130", 0.6);
    pen.save();
    pen.translate(x + half * 1.22, foot);
    drawCat(pen, 0, 0, 0.62, false, 0);
    pen.restore();
  }

  // ---------- a park by the water ----------

  // Every class has its own time of day.
  const PARK_SKIES = [["#4fa4e2", "#8fcdf2", "#fbf0d6"], ["#6fa8e0", "#f3c6cf", "#ffe6b8"], ["#3f97dc", "#79c2ee", "#d8f0f5"]];

  function paintPark(pen, box, number) {
    const { wall } = places(box), low = box.bottom + 4, sun = { x: box.left + box.wide * 0.78, y: wall - (box.upright ? 230 : 140) };
    pen.lineJoin = pen.lineCap = "round";
    paintSky(pen, box, wall, PARK_SKIES[number % 3]);
    kit.glow(pen, sun.x, sun.y, 170, "255, 244, 190", 0.9);
    shape(pen, "#fffbe0", () => circle(pen, sun.x, sun.y, 30));
    paintClouds(pen, box, wall, [[0.14, 0.5, 20], [0.58, 0.28, 24], [0.92, 0.64, 15]]);
    paintBushes(pen, box, wall - 46, { step: 60, size: 26, grow: 16, air: 0.34, seed: 501 });
    paintWater(pen, box, wall);
    paintLawn(pen, box, wall, low);
    const x = box.left + box.wide * (box.upright ? 0.93 : 0.955), size = box.upright ? 1.05 : 0.95;
    shape(pen, "rgba(28, 76, 66, 0.2)", () => oval(pen, x - 50, wall + 34, 170 * size, 22));
    paintTree(pen, x, wall + 34, size, "#5fa84a", 7);
  }

  // The lake, light on its waves, and two ducks.
  function paintWater(pen, box, wall) {
    fill(pen, box.left, wall - 34, box.wide, 38, "#5fb2d8");
    for (let i = 0; i < 26; i++) {
      const x = box.left + hash(i, 504) * box.wide, y = wall - 28 + hash(i, 505) * 24;
      line(pen, x, y, x + 14 + hash(i, 506) * 26, y, 2.4, "rgba(255, 255, 255, 0.65)");
    }
    paintDuck(pen, box.left + box.wide * 0.22, wall - 10, 1);
    paintDuck(pen, box.left + box.wide * 0.29, wall - 10, 0.7);
  }

  function paintLawn(pen, box, wall, low) {
    fill(pen, box.left, wall, box.wide, low - wall, "#93cf67");
    for (let i = -14; i < 14; i += 2) shape(pen, "#a3da74", () => floorBoard(pen, box, i, 34, 124, wall, low));
    const shade = pen.createLinearGradient(0, wall, 0, low);
    shade.addColorStop(0, "rgba(116, 184, 79, 0)");
    shade.addColorStop(0.92, DOORS[0].ground);
    fill(pen, box.left, wall, box.wide, low - wall, shade);
    line(pen, box.left, wall, box.right, wall, 5, "#5fa443");
    for (let i = 0; i < 100; i++) paintGrass(pen, box, wall, low, i);
  }

  function paintGrass(pen, box, wall, low, i) {
    const near = hash(i, 511), y = wall + 20 + near * near * (low - wall - 26), x = box.left + hash(i, 512) * box.wide, size = 3 + near * 8;
    for (const lean of [-0.6, 0, 0.6]) line(pen, x, y, x + lean * size, y - size * 1.2, 1.6 + near * 1.6, i % 3 ? "#66ab47" : "#bfe88a");
    if (i % 8 === 0) paintFlower(pen, x, y - size * 1.5, size, pick(["#fffdf0", "#ffb3c7", "#e9dcff"], i, 513));
  }

  function paintFlower(pen, x, y, size, color) {
    for (let leaf = 0; leaf < 5; leaf++) {
      const turn = leaf * TAU / 5;
      shape(pen, color, () => circle(pen, x + Math.cos(turn) * size * 0.45, y + Math.sin(turn) * size * 0.45, size * 0.32));
    }
    shape(pen, YELLOW, () => circle(pen, x, y, size * 0.28));
  }

  function paintDuck(pen, x, y, u) {
    pen.save();
    pen.translate(x, y);
    pen.scale(u, u);
    inked(pen, () => { pen.moveTo(-15, -7); pen.quadraticCurveTo(0, 9, 12, -4); pen.closePath(); }, "#fffdf4", 3);
    inked(pen, () => circle(pen, 11, -11, 5.5), "#fffdf4", 3);
    shape(pen, "#f2a53a", () => polygon(pen, [16, -12, 23, -9, 16, -7]));
    pen.restore();
  }

  // ---------- a school gym ----------

  function paintGym(pen, box) {
    const { upright } = box, { wall } = places(box), tall = Math.min(420, wall - box.top), low = box.bottom + 4, top = wall - tall;
    const across = part => box.left + box.wide * part, pads = tall * (upright ? 0.24 : 0.28);
    pen.lineJoin = pen.lineCap = "round";
    fill(pen, box.left, box.top, box.wide, wall - box.top, "#fbe6b4");
    for (let y = wall; y > box.top; y -= 22) line(pen, box.left, y, box.right, y, 1.6, "rgba(190, 150, 90, 0.26)");
    for (let i = 0; i < 5; i++) inkedLine(pen, box.left, box.top + 24 + i * 34, box.right, box.top + 2 + i * 34, 5, "#c7d1da");      // the bars under the roof
    const many = upright ? 3 : 5, glass = Math.min(120, box.wide / many * 0.66), y = top + tall * (upright ? 0.3 : 0.2);
    for (let i = 0; i < many; i++) paintGymWindow(pen, across((i + 0.5) / many) - glass / 2, y, glass, tall * (upright ? 0.24 : 0.3));
    for (let i = 0; i * 58 < box.wide + 8; i++) paintPad(pen, box.left - 8 + i * 58, wall - pads, pads, i % 2 ? "#4c86c6" : "#5b95d3");
    paintHoop(pen, across(upright ? 0.5 : 0.56), wall - pads - 6, upright ? 1.05 : 0.8);
    paintFlags(pen, box, top + tall * (upright ? 0.2 : 0.14));
    paintWoodFloor(pen, box, wall, low);
    paintBallRack(pen, across(upright ? 0.88 : 0.95), wall + 34, upright ? 0.95 : 0.85);
  }

  // A soft blue pad on the wall. So nobody hurts themselves.
  function paintPad(pen, x, y, tall, color) {
    toy(pen, () => roundBox(pen, x, y, 58, tall + 2, 7), color, 4, INK, () => {
      fill(pen, x + 44, y, 14, tall, "rgba(30, 40, 90, 0.16)");
      line(pen, x + 9, y + 9, x + 34, y + 9, 3.5, "rgba(255, 255, 255, 0.45)");
    });
  }

  function paintGymWindow(pen, x, y, wide, tall) {
    toy(pen, () => roundBox(pen, x, y, wide, tall, 4), "#bfe6f7", 5, INK, () => {
      fill(pen, x, y + tall * 0.6, wide, tall * 0.4, "#e4f4ee");
      for (let k = -1; k < 3; k++) line(pen, x + k * wide * 0.4, y + tall, x + k * wide * 0.4 + tall * 0.7, y, 11, "rgba(255, 255, 255, 0.5)");
      for (let k = 1; k < 4; k++) line(pen, x + wide * k / 4, y, x + wide * k / 4, y + tall, 3.5, "#7f90a0");
      line(pen, x, y + tall / 2, x + wide, y + tall / 2, 3.5, "#7f90a0");
    });
  }

  function paintHoop(pen, x, y, u) {
    inkedLine(pen, x, y + 20 * u, x, y - 60 * u, 9, "#a9b5c1");
    inked(pen, () => roundBox(pen, x - 68 * u, y - 112 * u, 136 * u, 88 * u, 8), "#fffdf4", 5.5);
    pen.lineWidth = 5; pen.strokeStyle = "#e4572e"; pen.strokeRect(x - 25 * u, y - 76 * u, 50 * u, 36 * u);
    pen.strokeStyle = "rgba(120, 130, 145, 0.9)";
    pen.lineWidth = 3;
    pen.beginPath();
    for (let k = -3; k <= 3; k++) { pen.moveTo(x + k * 9 * u, y - 30 * u); pen.lineTo(x + k * 5 * u + (k % 2 ? 5 : -5) * u, y + 6 * u); }
    pen.stroke();
    inked(pen, () => roundBox(pen, x - 32 * u, y - 36 * u, 64 * u, 9 * u, 4), "#e4572e", 4);
  }

  function paintFlags(pen, box, y) {
    const many = Math.round(box.wide / 52), at = part => [box.left + box.wide * part, y + Math.sin(part * Math.PI) * 34];
    pen.lineWidth = 3.5;
    pen.strokeStyle = INK;
    pen.beginPath();
    for (let k = 0; k <= 20; k++) pen.lineTo(...at(k / 20));
    pen.stroke();
    for (let i = 0; i < many; i++) {
      const [x, top] = at((i + 0.5) / many);
      inked(pen, () => polygon(pen, [x - 16, top - 1, x + 16, top - 1, x, top + 32]), pick(["#e4572e", "#17b890", "#7a5bb0", YELLOW], i, 521), 3.5);
    }
  }

  // Warm boards, painted lines, and the light of the windows on them.
  function paintWoodFloor(pen, box, wall, low) {
    const deep = low - wall;
    fill(pen, box.left, wall, box.wide, deep, "#e8b06a");
    for (let i = -22; i < 22; i++) {
      if (i % 2) shape(pen, i % 4 === 1 ? "#e0a55c" : "#edba79", () => floorBoard(pen, box, i, 26, 88, wall, low));
      line(pen, box.middle + i * 26, wall, box.middle + i * 88, low, 1.6, "rgba(140, 86, 36, 0.3)");
    }
    pen.save();
    pen.beginPath();
    pen.rect(box.left, wall, box.wide, deep);
    pen.clip();
    pen.lineWidth = 9;
    pen.strokeStyle = "rgba(255, 255, 255, 0.92)";
    pen.beginPath(); pen.ellipse(box.middle, wall + deep * 0.02, box.wide * 0.46, deep * 0.5, 0, 0, Math.PI); pen.stroke();
    pen.beginPath(); pen.moveTo(box.left, wall + deep * 0.045); pen.lineTo(box.right, wall + deep * 0.045); pen.stroke();
    pen.strokeStyle = "#2f8f8a";
    pen.beginPath(); pen.ellipse(box.middle, low, box.wide * 0.4, deep * 0.33, 0, Math.PI, TAU); pen.stroke();
    for (const part of [0.16, 0.5, 0.84]) {
      const x = box.left + box.wide * part;
      shape(pen, "rgba(255, 246, 200, 0.24)", () => polygon(pen, [x - 50, wall, x + 40, wall, x - 40, low, x - 250, low]));
    }
    pen.restore();
    line(pen, box.left, wall, box.right, wall, 6, INK);
  }

  function paintBallRack(pen, x, base, u) {
    pen.save();
    pen.translate(x, base);
    pen.scale(u, u);
    for (const [y, colors] of [[-18, ["#f2803d", "#7a5bb0"]], [-58, ["#17b890", "#f2803d"]]]) {
      colors.forEach((color, i) => {
        const bx = i * 36 - 18;
        inked(pen, () => circle(pen, bx, y - 16, 15), color, 4);
        outline(pen, INK, 2.4, () => { pen.arc(bx - 15, y - 16, 16, -0.8, 0.8); pen.moveTo(bx + 4, y - 30); pen.lineTo(bx + 4, y - 2); });
      });
      inkedLine(pen, -42, y, 42, y, 5, "#8fa3b8");
    }
    for (const side of [-1, 1]) inkedLine(pen, side * 42, 0, side * 42, -84, 5, "#8fa3b8");
    pen.restore();
  }

  // ---------- a library room ----------

  const BOOKS = ["#c8443c", "#2f7f78", "#e8b13a", "#4c86c6", "#7a5bb0", "#efe2c8", "#d98a4a", "#3f8f5f"];

  function paintLibrary(pen, box) {
    const { wall } = places(box), low = box.bottom + 4, across = part => box.left + box.wide * part, high = (wall - box.top) * 0.82;
    const glass = box.upright ? { x: across(0.5), wide: 170, tall: Math.min(300, high) } : { x: across(0.56), wide: 150, tall: Math.min(200, high) };
    pen.lineJoin = pen.lineCap = "round";
    fill(pen, box.left, box.top, box.wide, wall - box.top, "#7d4d2f");
    const end = glass.wide / 2 + 26;
    paintShelves(pen, box.left - 6, glass.x - end, box.top, wall, 1);
    paintShelves(pen, glass.x + end, box.right + 6, box.top, wall, 2);
    fill(pen, glass.x - end, box.top, end * 2, wall - box.top, "#f0d9a6");
    for (const side of [-1, 1]) inkedLine(pen, glass.x + side * end, box.top, glass.x + side * end, wall, 12, "#a5663c");
    paintEveningWindow(pen, glass, wall - 34);
    fill(pen, box.left, wall - 14, box.wide, 14, "#8b5a34");
    paintCarpetFloor(pen, box, wall, low);
    kit.glow(pen, glass.x, wall + 60, box.wide * 0.4, "255, 214, 130", 0.4);
    paintFloorLamp(pen, across(box.upright ? 0.1 : 0.31), wall + 30, box.upright ? 1.1 : 0.9);
  }

  // Shelf over shelf, and every book has its own back. Some lean on their neighbor.
  function paintShelves(pen, from, to, top, wall, seed) {
    const high = 66;
    fill(pen, from, top, to - from, wall - top, "#5f3a26");
    for (let y = wall - 16, row = 0; y > top - high; y -= high, row++) {
      for (let x = from + 8, i = 0; x < to - 14; i++) {
        const n = i + row * 40 + seed * 500, wide = 9 + hash(n, 531) * 11, leans = hash(n, 534) > 0.9;
        if (hash(n, 535) > 0.93) { x += 20; continue; }    // somebody took this one home
        paintBook(pen, x, y, wide, 34 + hash(n, 532) * 18, pick(BOOKS, n, 533), leans);
        x += wide + (leans ? 8 : 1.5);
      }
      fill(pen, from, y, to - from, 11, "#a5663c");
      fill(pen, from, y, to - from, 3, "#c98a56");
      line(pen, from, y + 11, to, y + 11, 2.5, INK);
    }
  }

  function paintBook(pen, x, y, wide, tall, color, leans) {
    pen.save();
    pen.translate(x, y);
    if (leans) pen.rotate(0.16);
    inked(pen, () => pen.rect(0, -tall, wide, tall), color, 2.6);
    fill(pen, 1.5, -tall + 7, wide - 3, 4, lighter(color, 0.4));
    fill(pen, wide - 3.5, -tall + 1, 2.4, tall - 2, darker(color, 0.25));
    pen.restore();
  }

  function paintEveningWindow(pen, { x, wide, tall }, base) {
    const half = wide / 2, trace = more => traceArch(pen, x, base, half, tall, more);
    inked(pen, () => trace(10), "#fff4e1", 5);
    pen.save();
    pen.beginPath();
    trace(0);
    pen.clip();
    const sky = pen.createLinearGradient(0, base - tall, 0, base);
    ["#6d8fd0", "#f2a7a0", "#ffd98c"].forEach((color, i) => sky.addColorStop(i / 2, color));
    fill(pen, x - half, base - tall, wide, tall, sky);
    shape(pen, "#fff3c4", () => circle(pen, x + half * 0.3, base - tall * 0.3, 20));
    for (const [far, high, across] of [[0, 0.3, 0.3], [0.28, 0.2, 0.3], [0.56, 0.36, 0.24], [0.78, 0.24, 0.3]]) {      // houses, and somebody is home
      fill(pen, x - half + wide * far, base - tall * high, wide * across, tall * high, "#7a5578");
      fill(pen, x - half + wide * (far + across * 0.35), base - tall * high + 12, 7, 9, "#ffe08a");
    }
    pen.restore();
    line(pen, x, base - tall, x, base, 7, CREAM);
    line(pen, x - half, base - tall * 0.4, x + half, base - tall * 0.4, 7, CREAM);
    inked(pen, () => trace(0), "rgba(0, 0, 0, 0)", 4);
    inked(pen, () => roundBox(pen, x - half - 22, base + 6, wide + 44, 13, 4), "#fff4e1", 4.5);
    for (const [dx, leaf] of [[-half * 0.7, "#4f9a58"], [half * 0.72, "#6fb45a"]]) {                             // two plants
      paintLeaves(pen, x + dx, base - 26, 15, leaf, 3 + dx);
      inked(pen, () => polygon(pen, [x + dx - 13, base - 14, x + dx + 13, base - 14, x + dx + 9, base + 6, x + dx - 9, base + 6]), "#e4572e", 3.5);
    }
  }

  // Dark wood and a big round carpet. Everybody fits on it.
  function paintCarpetFloor(pen, box, wall, low) {
    const deep = low - wall;
    fill(pen, box.left, wall, box.wide, deep, "#b2734a");
    for (let i = -20; i < 20; i++) {
      if (i % 2) shape(pen, "#a96b43", () => floorBoard(pen, box, i, 34, 110, wall, low));
      line(pen, box.middle + i * 34, wall, box.middle + i * 110, low, 1.8, "rgba(70, 34, 20, 0.35)");
    }
    fill(pen, box.left, low - deep * 0.24, box.wide, deep * 0.24, "rgba(120, 66, 36, 0.35)");
    pen.save();
    pen.beginPath();
    pen.rect(box.left, wall, box.wide, deep);
    pen.clip();
    if (box.upright) paintCarpet(pen, box.middle, wall + deep * 0.4, box.wide * 0.56, deep * 0.37);
    else paintCarpet(pen, box.left + box.wide * 0.6, wall + deep * 0.5, box.wide * 0.42, deep * 0.46);
    pen.restore();
    line(pen, box.left, wall, box.right, wall, 5, INK);
  }

  function paintCarpet(pen, x, y, wide, tall) {
    shape(pen, "rgba(43, 20, 20, 0.25)", () => oval(pen, x, y + 9, wide, tall));
    inked(pen, () => oval(pen, x, y, wide, tall), "#2f7f78", 5);
    const rings = [[0.93, "#f3dfb0"], [0.88, "#c8504a"], [0.64, "#f3dfb0"], [0.6, "#2f7f78"], [0.3, "#e8b13a"]];
    for (const [part, color] of rings) shape(pen, color, () => oval(pen, x, y, wide * part, tall * part));
    for (let k = 0; k < 28; k++) {
      const turn = k * TAU / 28;
      shape(pen, k % 2 ? "#ffd98c" : "#f3dfb0", () => oval(pen, x + Math.cos(turn) * wide * 0.76, y + Math.sin(turn) * tall * 0.76, 11, 7));
    }
  }

  function paintFloorLamp(pen, x, base, u) {
    pen.save();
    pen.translate(x, base);
    pen.scale(u, u);
    kit.glow(pen, 0, -176, 150, "255, 226, 140", 0.75);
    inkedLine(pen, 0, 0, 0, -160, 6, "#e8b13a");
    inked(pen, () => oval(pen, 0, 0, 24, 7), "#e8b13a", 4.5);
    toy(pen, () => polygon(pen, [-22, -206, 22, -206, 40, -154, -40, -154]), "#ffe9a8", 5, INK, () => fill(pen, 12, -210, 40, 60, "rgba(230, 160, 60, 0.35)"));
    pen.restore();
  }


  // ==========================================================
  //  WHAT OTHER FILES MAY USE
  // ==========================================================

  return {
    has, count, friends, led, open,                        // open(after): three doors, a class, a stamp, and then after()
    stampBeats, drawCard, place,                           // the end of any class: see part 4
    tall: tallOf,
    // The whole card as it is now, or with no stamp yet. Paint it once and keep the picture.
    draw: (brush, x, y, wide) => paintCard(brush, { x, y, wide }, i => i < count()),
    drawEmpty: (brush, x, y, wide) => paintCard(brush, { x, y, wide }, () => false)
  };
})();
