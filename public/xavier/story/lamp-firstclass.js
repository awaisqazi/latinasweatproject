// ============================================================
//  CLASS 1 OF 25: your first own class, in a park.
//  People come with their mats. Everybody breathes once.
//  Then you say how your class ends, in your own words.
//
//  Try this: write one more ending into ENDINGS, or change
//  who lies in the front row in WHO_COMES.
//
//  In this file, from top to bottom:
//    1. the tables     (what you may say, who comes)
//    2. the places     (where everybody is, upright and sideways)
//    3. the people
//    4. the cards      (the list and your sentence. The card of 25 is in cards.js)
//    5. the hand       (picking one line of the list)
//    6. the beats and the room
//    7. the park, painted once
//    8. the pages and the lamp
// ============================================================

(function () {
  const kit = Art.kit;
  const { TAU, INK, hash, pick, mix, darker, roundBox, circle, oval, polygon, star, inked, toy, box: fill, line, inkedLine } = kit;


  // ==========================================================
  //  1. THE TABLES
  // ==========================================================

  // How a class of yours can end. The first word is what the phone remembers.
  // Nobody asks. You may say what you like, and every line is the same size.
  const ENDINGS = [
    ["neighbor", "a neighbor."],
    ["teacher", "a new teacher."],
    ["immigrant", "an immigrant."],
    ["city", "a kid from this city."],
    ["shy", "somebody who was shy."],
    ["jump", "a kid who loves to jump."],
    ["me", "me."]
  ];

  // The first three lie closest to you, the dad right in front of you. After them come friends you met on the way.
  const WHO_COMES = ["xavier", "dad", "beto", "meche", "mate4"];      // mate4 rolls on wheels
  const SIT_STILL = ["xavier", "dad", "beto", "meche"];               // the ones close to you breathe sitting, with closed eyes. The rows behind them lie down
  const HOW_MANY = 10;               // people on mats. You and your teacher are here, too
  const ONE_BY_ONE = 0.34;           // seconds between two people who arrive
  const WALK = 2.2, UNROLL = 0.5, LIE_DOWN = 0.9;      // seconds: walk in, roll out the mat, lie down
  const APPLAUSE = 7;                // seconds
  const DAD = { near: 1.1, nods: 3.7, away: 5, claps: 5.1 };             // seconds in the applause: we go near him, he nods, we go back, he claps, too
  const HEAD = 104, NEAREST = 2;     // how high a head is over the mat, at size 1. And how big everything may get when we go near
  const SHOULDERS = 75;              // steps under your chin that stay in the picture when we go near
  const LAST_LOOK = 3.2;             // seconds with the park and your stamped card, before the story goes on
  const CARD_RESTS = 1.2;            // seconds. So long the list lies still before you can say a line of it
  const SURE = 0.6;                  // seconds between two touches. Faster than this is drumming, and drumming says nothing
  const READ = 1.5;                  // seconds. A line that was yellow for so long has been read. Then a fast touch says it, too

  const CREAM = "#fff4e1", YELLOW = "#ffd23f", GRASS = "#74b84f";
  const FONT = "px ui-rounded, system-ui, sans-serif";
  const MAT_COLORS = ["#e4572e", "#7a5bb0", "#4c86c6", "#d9567a", "#f2b134", "#17b890"];

  const limit = value => Math.max(0, Math.min(1, value));
  const soft = value => { const v = limit(value); return v * v * (3 - 2 * v); };       // starts slowly, ends slowly


  // ==========================================================
  //  2. THE PLACES
  //  We ask again in every frame, because a phone can turn.
  // ==========================================================

  // A row is: how many, where, how big, from, to. Every second row stands between the people of the row in front, so you see every face.
  function places(box) {
    const down = part => box.top + box.tall * part, across = part => box.left + box.wide * part;
    if (box.upright) return {
      grass: down(0.335), you: across(0.5), floor: down(0.865), size: 1.8, teacher: across(0.79), edge: down(0.372), teacherSize: 0.92,
      tree: across(0.94), treeSize: 1.1, rows: [[2, down(0.447), 0.96, 0.34, 0.66], [3, down(0.515), 1.1, 0.18, 0.82], [2, down(0.586), 1.28, 0.335, 0.665], [3, down(0.656), 1.5, 0.16, 0.84]]
    };
    return {
      grass: down(0.4), you: across(0.15), floor: down(0.94), size: 1.55, teacher: across(0.9), edge: down(0.435), teacherSize: 0.82,
      tree: across(0.965), treeSize: 0.9, rows: box.wide > 1000 ? [[5, down(0.6), 0.96, 0.29, 0.85], [5, down(0.8), 1.2, 0.36, 0.92]]
        : [[3, down(0.565), 0.86, 0.37, 0.73], [3, down(0.685), 0.98, 0.46, 0.82], [4, down(0.83), 1.12, 0.37, 0.91]]      // a tablet is not so wide: three short rows
    };
  }

  // One place for each person, the closest row first.
  function seats(box) {
    const list = [];
    for (const [many, y, size, from, to] of [...places(box).rows].reverse()) {
      for (let i = 0; i < many; i++) list.push({ x: box.left + box.wide * (from + (to - from) * i / (many - 1)), y: y + (i % 2) * 5, size });
    }
    return list;
  }


  // ==========================================================
  //  3. THE PEOPLE
  // ==========================================================

  function whoComes() {
    const news = News.newFaces("firstclass").slice(0, 3);              // they read about us
    return [...WHO_COMES, ...MyClass.list().filter(look => look.habit !== "rolls")].slice(0, HOW_MANY - news.length).concat(news)
      .map((who, i) => ({ who, late: i * ONE_BY_ONE, mat: typeof who === "string" && NEIGHBORS[who] ? NEIGHBORS[who].mat || MAT_COLORS[i % 6] : MAT_COLORS[i % 6] }));
  }

  // Where somebody is on the way to their mat. Is the window wide? Then you stand on the left, so nobody may walk through you:
  // whoever comes from the left comes down from the bench behind you, and gets bigger on the way.
  function onTheWay(room, side, seat, way) {
    const { box } = room, at = places(box), from = side > 0 ? box.right + 90 : box.left - 90, x = from + (seat.x - from) * way;
    if (side > 0 || box.upright) return { x, y: seat.y, size: seat.size };
    return { x, y: at.edge + (seat.y - at.edge) * way * way, size: at.teacherSize + (seat.size - at.teacherSize) * way };
  }

  // From walking in to clapping. Every step is a glide from one pose to the next.
  function drawStudent(brush, room, one, i, seat, t, air) {
    const my = room.my, since = my.came - one.late, side = i % 2 ? 1 : -1, size = seat.size, how = { size };
    const way = limit(since / WALK), calm = SIT_STILL.includes(one.who) ? "breathe" : "rest";
    const mat = soft((since - WALK) / UNROLL), down = soft((since - WALK - UNROLL) / LIE_DOWN), up = soft(my.up), clap = soft(my.clap * 1.6 - i * 0.05);
    if (mat) People.mat(brush, seat.x + size, seat.y + 5, size * 1.3 * mat, one.mat);
    if (way < 1) {
      const at = onTheWay(room, side, seat, way);
      return drawPerson(brush, one.who, "walk", at.x, at.y, t + i, { size: at.size, flip: side > 0, holds: one.who === "meche" ? "greenMat" : "mat" });
    }
    if (one.who === "dad" && room.beat.card === "line") return drawDad(brush, room, seat, t + i * 0.3, how);
    if (clap) return drawPerson(brush, one.who, i % 3 === 1 && one.who !== "dad" ? "cheer" : "clap", seat.x, seat.y, t + i * 0.3, { ...how, from: "sit", blend: clap });
    if (up) return drawPerson(brush, one.who, "sit", seat.x, seat.y, t + i, { ...how, from: calm, blend: up });
    // While we breathe, the whole person gets a little taller with the air.
    brush.save();
    brush.translate(seat.x, seat.y);
    brush.scale(1, 1 + air * (calm === "rest" ? 0.16 : 0.07) * down);
    drawPerson(brush, one.who, calm, 0, 0, t + i, { ...how, from: "stand", blend: down });
    brush.restore();
  }

  // While they clap, the tree lets go of a few leaves.
  function drawLeaves(brush, box, at, t, clap) {
    if (!clap || calmMotion) return;
    for (let i = 0; i < 12; i++) {
      const fall = (t * (0.16 + hash(i, 81) * 0.1) + hash(i, 82)) % 1, x = box.right - hash(i, 83) * box.wide * 0.8 + Math.sin(t * 1.6 + i) * 22, y = at.grass - 90 + fall * (box.bottom - at.grass + 60);
      brush.save();
      brush.globalAlpha = clap * Math.min(1, (1 - fall) * 5);
      brush.translate(x, y);
      brush.rotate(Math.sin(t * 2 + i * 1.7));
      inked(brush, () => { brush.moveTo(-11, 0); brush.quadraticCurveTo(0, -9, 11, 0); brush.quadraticCurveTo(0, 9, -11, 0); }, pick(["#8fd05a", "#f2c14b", "#5fa84a"], i, 84), 2.5);
      brush.restore();
    }
  }

  // The dad from the second stoop. All the others clap already. He sits still and looks at you for a long time. Then he nods.
  People.addPose("firstclassNod", () => ({ hip: [0, -8], chest: [1, -26], head: [5, -37], kneeL: [-20, -7], kneeR: [20, -7], footL: [9, -3], footR: [-9, -3],
                                           elbowL: [-14, -18], elbowR: [14, -18], handL: [-17, -9], handR: [17, -9], floor: true }));

  function drawDad(brush, room, seat, t, how) {
    const now = room.beatTime, nod = soft(Math.sin(limit((now - DAD.nods) / 1.1) * Math.PI) * 1.2), claps = soft((now - DAD.claps) * 1.4);
    kit.glow(brush, seat.x, seat.y - 45 * seat.size, 105 * seat.size, "255, 240, 170", soft((now - DAD.near) * 1.2) * (1 - claps) * 0.85);      // now the sun finds him
    if (claps) return drawPerson(brush, "dad", "clap", seat.x, seat.y, t, { ...how, from: "sit", blend: claps });
    drawPerson(brush, "dad", "firstclassNod", seat.x, seat.y, t, { ...how, from: "sit", blend: nod, face: nod > 0.6 ? "closed" : "" });
  }

  // How near we are to him, 0 to 1. With less motion we stay where we are.
  function nearDad(room) {
    if (calmMotion || room.beat.card !== "line") return 0;
    return soft(room.beatTime - DAD.near) * (1 - soft((room.beatTime - DAD.away) * 1.1));
  }

  // Your chin: so many steps over your feet, at size 1. The X has its face in the middle, so its chin is much lower than yours.
  // headSpot (neighbors.js) has to draw you to find out. So we ask once for each hero and keep the answer.
  const chin = { hero: null, high: 45 };
  function chinHigh() {
    const hero = heroNow();
    if (chin.hero === hero) return chin.high;
    const head = headSpot("you", "stand", 0, 0);
    Object.assign(chin, { hero, high: head ? -head.y - head.size * 66 : 45 });
    return chin.high;
  }

  // Where he goes in the picture, and how big everything gets. The card with your sentence lies on top, and you stand in front.
  // So we only go so near that every head is still under the card, his mat is in the picture, and so is your whole face.
  function closeUp(box, dad, spots) {
    const at = places(box), card = sentencePlace(box), under = card.y + card.tall + 22, half = at.size * (heroNow().noArms ? 56 : 42);     // half: so wide is one side of you
    const highest = Math.max(...spots.map(one => dad.y - one.y + one.size * HEAD)), yourChin = at.floor - chinHigh() * at.size - dad.y;
    const forHim = (box.top + box.tall * 0.94 - under) / highest, forYou = (box.bottom - SHOULDERS - under) / (highest + yourChin), size = Math.max(1, Math.min(NEAREST, forHim, forYou));
    return { size, y: under + highest * size, x: box.upright ? dad.x : box.left + (dad.x - at.you + half) * size };
  }

  // What you do in each beat.
  function yourPose(room) {
    const { hand, card } = room.beat;
    if (hand === "breathe") return "breathe";
    if (card === "line") return "wave";
    return card === "stamps" && room.my.stamped ? "cheer" : "stand";
  }

  function drawYou(brush, room, at, t, up) {
    const my = room.my, pose = yourPose(room), floor = at.floor - closer(at.size) * limit(up / HIDES);
    if (pose !== my.pose) Object.assign(my, { was: my.pose, pose, since: room.time });
    People.mat(brush, at.you, floor + 6, at.size * 0.95, matColor("you"));
    drawPerson(brush, "you", pose, at.you, floor, t, { size: at.size, from: my.was, blend: limit((room.time - my.since) * 3) });
  }

  // Three pigeons came to class. They brought leaves to sit on, and they breathe, too.
  function drawPigeons(brush, box, t, air, happy) {
    const size = box.upright ? 1.15 : 0.95, y = box.top + box.tall * (box.upright ? 0.955 : 0.965), x = box.left + box.wide * (box.upright ? 0.68 : 0.3);
    for (let i = 0; i < 3; i++) {
      brush.save();
      brush.translate(x + i * 54 * size, y - (i % 2) * 9);
      brush.scale(size, size);
      const hop = happy && !calmMotion ? Math.abs(Math.sin(t * 6 + i)) * 9 : 0;
      inked(brush, () => { brush.moveTo(-31, 0); brush.quadraticCurveTo(0, -15, 31, 0); brush.quadraticCurveTo(0, 21, -31, 0); }, pick(["#3f9a4a", "#d98a2b", "#5fae45"], i, 41), 3);
      const round = 1 + air * 0.22, look = Math.sin(t * 0.7 + i * 2) > 0.75 ? -2 : 0;
      brush.translate(0, -hop);
      inked(brush, () => polygon(brush, [-12, -9, -25, -5, -23, -13]), "#6d7690", 3);                       // the tail
      inked(brush, () => oval(brush, 0, -11 * round, 14 * round, 10.5 * round), "#8e98b3", 3);
      inked(brush, () => circle(brush, 9 + look, -24 * round, 6.5), "#7a84a3", 3);
      fill(brush, 5, -18 * round, 8, 3, "#5fbf9f");
      inked(brush, () => polygon(brush, [15 + look, -25 * round, 22 + look, -22 * round, 15 + look, -21 * round]), "#f2b134", 2);
      brush.fillStyle = brush.strokeStyle = INK;
      brush.lineWidth = 1.8;
      brush.beginPath();
      if (air) { brush.moveTo(8 + look, -25 * round); brush.lineTo(13 + look, -25 * round); brush.stroke(); }          // eyes closed
      else { circle(brush, 11 + look, -25 * round, 1.7); brush.fill(); }
      brush.restore();
    }
  }


  // ==========================================================
  //  4. THE CARDS
  // ==========================================================

  // A letter is never smaller than 17 real pixels.
  const letters = wanted => Math.max(wanted, 17.5 / view.scale);

  function setFont(brush, words, wanted, most) {
    let size = letters(wanted);
    brush.font = "800 " + size + FONT;
    const wide = brush.measureText(words).width;
    if (wide > most) size = Math.max(17 / view.scale, size * most / wide);
    brush.font = "800 " + size + FONT;
    return size;
  }

  // The widest ending says how big the letters are, on every card. So all seven have the same size.
  let widest = "";
  function widestEnding(brush) {
    if (widest) return widest;
    brush.font = "800 100" + FONT;
    return widest = ENDINGS.map(one => one[1]).sort((a, b) => brush.measureText(b).width - brush.measureText(a).width)[0];
  }

  // Cream paper with a thick plum edge. Every card in this room is this paper.
  function paper(brush, card) {
    inked(brush, () => roundBox(brush, card.x, card.y + 8, card.wide, card.tall, 18), INK, 6);
    inked(brush, () => roundBox(brush, card.x, card.y, card.wide, card.tall, 18), CREAM, 6);
  }

  // Where a card is when it is open. In a narrow window it lies at the bottom, else next to you.
  function cardPlace(box, wide, tall) {
    const beside = box.wide - wide > 290;
    return { x: beside ? box.right - wide - 18 : box.middle - wide / 2, y: box.bottom - tall - 20, wide, tall, beside };
  }

  // ---------- the list: you pick how your class ends ----------

  function listCard(box) {
    const size = letters(31), row = Math.max(66, 47 / view.scale), columns = box.upright ? 1 : 2, head = size + (box.upright ? 44 : 24), rows = Math.ceil(ENDINGS.length / columns);
    const wide = Math.min(box.wide - 28, box.upright ? 560 : 2 * (size * 13.4 + 56)), card = cardPlace(box, wide, head + rows * row + 12);
    const lines = ENDINGS.map(([id, words], i) => ({ id, words, x: card.x + 12 + Math.floor(i / rows) * (wide - 24) / columns, y: card.y + head + (i % rows) * row, wide: (wide - 24) / columns, tall: row }));
    return { ...card, head, size, lines };
  }

  // A card at the bottom hides so many steps of you. That is over the face of a hero with a low chin, like the X.
  // Then you stand so many steps closer to your class, and your whole face looks over the edge.
  const HIDES = 70;
  const closer = (size, hides = HIDES) => Math.max(0, hides + 8 - chinHigh() * size);

  // Is there room for the question over the list? In a narrow window your face looks over the list, and no words may lie on it.
  // So on a small phone and on a very low one the question goes away. You just read it.
  function hasRoom(box) {
    const size = letters(24), lines = Math.ceil(HER.oneSentence.length * size * 0.55 / Math.min(box.upright ? box.wide - 90 : box.wide - 208 / view.scale - 60, 900));
    const bubble = box.safe + (box.upright ? 62 : 10) / view.scale + lines * size * 1.3 + 20;
    return listCard(box).y - (box.upright ? 128 + closer(places(box).size) : 0) > bubble + 8;
  }

  function lineAt(room, x, y) {
    return listCard(room.box).lines.find(one => x >= one.x && x <= one.x + one.wide && y >= one.y && y <= one.y + one.tall);
  }

  // The line you touched is a yellow button now. Touch it once more, and you said it.
  function drawPicked(brush, one) {
    const at = [one.x + 5, one.y + 5, one.wide - 12, one.tall - 13];
    inked(brush, () => roundBox(brush, at[0], at[1] + 5, at[2], at[3], 13), INK, 4);
    inked(brush, () => roundBox(brush, ...at, 13), YELLOW, 4);
  }

  function drawList(brush, room, open) {
    const card = listCard(room.box), { finger, my } = room, color = matColor("you"), yours = yourSentence();
    const under = finger && !finger.name ? lineAt(room, finger.x, finger.y) : null, lit = under ? under.id : my.lit;
    brush.save();
    brush.translate(0, (1 - open) * (card.tall + 60));
    paper(brush, card);
    brush.textAlign = "center";
    const size = setFont(brush, "You just took a class by ...", 33, card.wide - 40);
    brush.fillStyle = INK;
    brush.fillText("You just took a class by ...", card.x + card.wide / 2, card.y + card.head / 2 + size * 0.42);
    brush.textAlign = "left";
    const words = setFont(brush, widestEnding(brush), 31, card.lines[0].wide - 72);
    for (const one of card.lines) {
      const middle = one.y + one.tall / 2, picked = lit === one.id;
      line(brush, one.x + 12, one.y + 1, one.x + one.wide - 12, one.y + 1, 2.5, "rgba(43, 27, 51, 0.2)");
      if (picked) drawPicked(brush, one);
      inked(brush, () => circle(brush, one.x + 32, middle, 10), picked || yours === one.id ? color : CREAM, 4);          // filled: the one you said last time
      brush.fillStyle = INK;
      brush.fillText(one.words, one.x + 56, middle + words * 0.35);
    }
    brush.restore();
    if (my.lit && !under && room.beat.card === "list" && room.time - my.litAt > SURE) showAgain(brush, room);
  }

  // Where the thumb stands: behind the longest words of this column, so it covers no word and no edge of the glass cuts it off.
  function behindWords(brush, room, one) {
    setFont(brush, widestEnding(brush), 31, one.wide - 72);
    const words = listCard(room.box).lines.filter(other => other.x === one.x).map(other => brush.measureText(other.words).width);
    return one.x + Math.min(56 + Math.max(...words) + 25 / view.scale, one.wide - 30);
  }

  // The see-through thumb. It goes down along the list and never chooses. When a line is yellow, it shows: once more!
  function showThumb(brush, room, one, tapping) {
    const now = room.time % 1.6, down = tapping && now > 0.5 && now < 0.9, y = one.y + one.tall * (room.byKeys ? 0.6 : 0.42);
    const x = room.byKeys ? one.x + one.wide - 54 : behindWords(brush, room, one);
    brush.save();
    brush.globalAlpha = 0.85;
    if (room.byKeys) drawKeys(brush, [tapping ? "jump" : "right"], down || (!tapping && now > 1.1) ? ["jump", "right"] : [], x - (tapping ? 14 : 0), y);
    else drawThumb(brush, () => ({ x: 0, y: 0, down }), now, x, y, Math.max(1.3, 1.5 / view.scale));
    brush.restore();
  }
  const showAgain = (brush, room) => showThumb(brush, room, listCard(room.box).lines.find(one => one.id === room.my.lit), true);

  // ---------- your sentence, in your own color ----------

  function sentencePlace(box) {
    const corner = 104 / view.scale, wide = Math.min(box.upright ? box.wide - 60 : box.wide - corner * 2, 700);                // the Pause button sits in the corner
    return { x: box.middle - wide / 2, y: box.top + (box.upright ? 64 / view.scale : 12), wide, tall: letters(29) * 1.3 + 86 };
  }

  // You said nothing? Then this card stays away, and the class claps all the same.
  function drawSentence(brush, room, open) {
    const { box } = room, words = ENDINGS.find(one => one[0] === room.my.said)[1], card = sentencePlace(box), { wide, tall } = card;
    brush.save();
    brush.translate(box.middle, card.y + tall / 2);
    brush.scale(0.5 + open * 0.5, 0.5 + open * 0.5);
    brush.translate(-box.middle, -card.y - tall / 2);
    brush.globalAlpha = limit(open * 2);
    paper(brush, card);
    brush.textAlign = "center";
    const first = setFont(brush, "You just took a class by", 29, wide - 40);
    brush.fillStyle = INK;
    brush.fillText("You just took a class by", box.middle, card.y + 18 + first);
    const big = setFont(brush, widestEnding(brush), 54, wide - 64), y = card.y + tall - 24;
    brush.lineJoin = "round";
    brush.lineWidth = big * 0.1;
    brush.strokeStyle = INK;
    brush.strokeText(words, box.middle, y);
    brush.fillStyle = matColor("you");
    brush.fillText(words, box.middle, y);
    brush.restore();
  }

  // A card at the bottom of a narrow window: the park moves up, so your head looks over its edge, and your class stays in the picture.
  function lookUp(room, at) {
    const most = at.floor - at.size * 122 - room.box.top;                // never so far that your head is cut off
    const over = (card, open) => card.beside ? 0 : soft(open) * Math.max(0, Math.min(most, at.floor - card.y - HIDES));
    return Math.max(over(listCard(room.box), room.my.open.list), over(TeachCard.place(room.box), room.my.open.stamps));
  }


  // ==========================================================
  //  5. THE HAND: touch one line of the list
  // ==========================================================

  // What you said belongs to the person you are. Somebody else on this phone never sees it.
  function yourSentence() {
    const id = boxes.story.sentences[boxes.story.me];
    return ENDINGS.some(one => one[0] === id) ? id : "";
  }
  function keepSentence(id) {
    const { me, sentences } = boxes.story;
    if (!me) return;
    sentences[me] = id;
    keepBox("story");
  }

  addHand("firstclassPick", {
    start(room) { Object.assign(room.my, { lit: "", litAt: 0, touched: room.time, calmHand: false }); },
    // Did the hand rest before this touch? Then it means it.
    feel(room) {
      room.my.calmHand = room.time - room.my.touched > SURE && room.beatTime > CARD_RESTS;
      room.my.touched = room.time;
    },
    // The first touch makes a line yellow.
    light(room, one) {
      if (room.my.lit === one.id) return;
      Object.assign(room.my, { lit: one.id, litAt: room.time });
      Sound.play("tick");
    },
    // The second one on the same line says it. So nobody says a line they did not read.
    pick(room, one) {
      const my = room.my, wasRead = room.time - my.litAt > READ;
      if (my.lit !== one.id) return this.light(room, one);
      if (!my.calmHand && !wasRead) return;
      my.said = my.chosen = one.id;
      Sound.play("select");
      room.done();
    },
    down(room) { this.feel(room); },
    tap(room, beat, x, y) {
      const one = lineAt(room, x, y);
      room.my.touched = room.time;
      if (room.beatTime < 0.5) return;                                 // the card is still coming
      if (one) return this.pick(room, one);
      if (!room.misses) room.miss();                                   // shows the thumb. It is your sentence, so nobody picks it for you just because you missed
    },
    up(room, beat, x, y) { const one = lineAt(room, x, y); if (one) this.light(room, one); },      // the finger slid to this line. That only makes it yellow
    // The arrow keys move the yellow line. Space says it.
    key(room, beat, name) {
      const many = ENDINGS.length, now = ENDINGS.findIndex(one => one[0] === room.my.lit), next = name === "left" ? now + many - 1 : now + 1;
      this.feel(room);
      this.pick(room, { id: ENDINGS[now < 0 ? 0 : name === "jump" ? now : next % many][0] });
    },
    hint(brush, room) { const { lines } = listCard(room.box); if (!room.my.lit) showThumb(brush, room, lines[Math.floor(room.time / 0.8) % lines.length], false); },
    play(room) { const { x, y, wide, tall } = listCard(room.box).lines[3], here = ["tap", x + wide / 2, y + tall / 2]; return [["wait", CARD_RESTS + 0.1], here, ["wait", SURE + 0.3], here]; }
  });


  // ==========================================================
  //  6. THE BEATS AND THE ROOM
  // ==========================================================

  const [stamp, afterwards] = TeachCard.stampBeats(1);                   // cards.js: the wooden stamp, the ink, and the number
  const beats = [
    { say: "No teacher behind you today. You know how." },
    { hand: "breathe", breaths: 1, say: "In, and out. The whole park." },
    { say: HER.oneSentence, start: room => { room.my.sits = true; } },
    { hand: "firstclassPick", card: "list", say: room => hasRoom(room.box) ? HER.oneSentence : "", patience: 30, most: 90,      // the question stays until you answer
      done: room => { if (room.my.chosen) keepSentence(room.my.chosen); } },                          // nobody picked? Then nothing is written down
    { card: "line", seconds: APPLAUSE, slow: true, start: room => { room.my.claps = true; Sound.play("cheer"); } },
    stamp,
    { ...afterwards, seconds: LAST_LOOK }
  ];

  function start() {
    return { people: whoComes(), came: 0, up: 0, clap: 0, sits: false, claps: false, open: { list: 0, line: 0, stamps: 0 }, lit: "", litAt: 0,
             said: yourSentence(), chosen: "", stamped: false, stampedAt: 0, pose: "stand", was: "stand", since: 0 };
  }

  function step(room, dt) {
    const my = room.my, toward = (now, goal, speed) => goal > now ? Math.min(goal, now + dt * speed) : Math.max(goal, now - dt * speed);
    my.came += dt * (room.beatNow > 0 ? 4 : 1);                         // did you tap? Then they hurry a little
    my.up = toward(my.up, my.sits ? 1 : 0, 1.1);
    my.clap = toward(my.clap, my.claps ? 1 : 0, 1);
    for (const name in my.open) my.open[name] = toward(my.open[name], room.beat.card === name ? 1 : 0, calmMotion ? 99 : 2.6);
  }

  function draw(brush, room, t) {
    const { box, my } = room, at = places(box), breathing = room.beat.hand === "breathe", air = breathing ? roomBreath(room) : 0, up = lookUp(room, at), spots = seats(box), near = nearDad(room);
    brush.save();
    brush.translate(0, -up);
    if (near) {
      const dad = spots[my.people.findIndex(one => one.who === "dad")], goal = closeUp(box, dad, spots), size = 1 + (goal.size - 1) * near;
      brush.translate(dad.x + (goal.x - dad.x) * near, dad.y + (goal.y - dad.y) * near);
      brush.scale(size, size);
      brush.translate(-dad.x, -dad.y);
    }
    fill(brush, box.left, box.bottom - 4, box.wide, box.tall, GRASS);
    room.painted(brush, "park", paintPark);
    drawTreeTop(brush, room, at, t, air);
    if (my.sits && heroNow().id !== "margarita") kit.glow(brush, at.teacher, at.edge - 40 * at.teacherSize, 95, "255, 240, 170", soft(my.up) * 0.8);      // the sun finds her
    drawPerson(brush, "margarita", my.claps ? "clap" : "stand", at.teacher, at.edge, t, { size: at.teacherSize, flip: true });
    if (breathing) drawAir(brush, box, at, air);
    for (let i = my.people.length - 1; i >= 0; i--) drawStudent(brush, room, my.people[i], i, spots[i], t, air);
    drawLeaves(brush, box, at, t, soft(my.open.line));
    if (up < 60) drawPigeons(brush, box, t, air, room.beat.card === "line");
    drawYou(brush, room, at, t, up);
    if (breathing) drawRing(brush, at.you, at.floor - 62 * at.size, 62 + air * 46, 1, "rgba(255, 246, 220, 0.9)");
    brush.restore();
    if (my.open.list) drawList(brush, room, soft(my.open.list));
    if (my.open.stamps) TeachCard.drawCard(brush, room, soft(my.open.stamps));
    if (my.open.line && my.said) drawSentence(brush, room, soft(my.open.line));
  }

  // The breath goes over the grass like a wave, from you to the last row.
  function drawAir(brush, box, at, air) {
    brush.save();
    brush.beginPath();
    brush.rect(box.left, at.grass, box.wide, box.bottom - at.grass);
    brush.clip();
    for (let i = 0; i < 4; i++) {
      const far = (0.25 + i * 0.27) * (0.5 + air * 0.6) * Math.max(box.wide, box.tall);
      brush.strokeStyle = "rgba(255, 252, 214, " + (0.42 - i * 0.08) * (0.3 + air * 0.7) + ")";
      brush.lineWidth = 12 - i * 2;
      brush.beginPath();
      brush.ellipse(at.you, at.floor, far, far * (box.upright ? 0.95 : 0.55), 0, 0, TAU);
      brush.stroke();
    }
    brush.restore();
  }

  addRoom("firstclassPark", { chapter: "firstclass", name: "Class 1 of 25", music: "parks", place: "parks", start, beats, step, draw });


  // ==========================================================
  //  7. THE PARK, painted once
  //  A small park between houses. Everything in it is made up.
  // ==========================================================

  const FAR_SKY = "#d5ebf3", faraway = (color, much) => mix(color, FAR_SKY, much);

  function shape(pen, color, trace) {
    pen.beginPath();
    trace();
    pen.fillStyle = color;
    pen.fill();
  }

  function paintPark(pen, box) {
    const at = places(box), ground = at.grass;
    const sky = pen.createLinearGradient(0, box.top, 0, ground);
    ["#4fa4e2", "#86c6f1", "#c6e6f6", "#fbf0d6"].forEach((color, i) => sky.addColorStop(i / 3, color));
    fill(pen, box.left, box.top, box.wide, ground - box.top + 4, sky);
    paintSun(pen, box.left + box.wide * 0.17, ground - (box.upright ? 255 : 165));
    for (const [x, up, size] of [[0.4, 0.86, 20], [0.86, 0.7, 26], [0.08, 0.52, 15]]) paintCloud(pen, box.left + box.wide * x, ground - (ground - box.top) * up, size);
    paintStreet(pen, box, ground);
    paintLawn(pen, box, at, ground);
    paintTrunk(pen, at.tree, at.edge + 8, at.treeSize);
    paintBench(pen, box.left + box.wide * (box.upright ? 0.17 : 0.09), at.edge + 4, at.teacherSize);
  }

  function paintSun(pen, x, y) {
    kit.glow(pen, x, y, 190, "255, 244, 190", 0.9);
    shape(pen, "#fffbe0", () => circle(pen, x, y, 34));
  }

  function paintCloud(pen, x, y, size) {
    for (const [drop, color] of [[size * 0.3, "#d3e6f3"], [0, "#ffffff"]]) {
      shape(pen, color, () => {
        roundBox(pen, x - size * 2.8, y - size * 0.4 + drop, size * 5.6, size * 0.9, size * 0.45);
        circle(pen, x - size * 1.2, y - size * 0.6 + drop, size * 0.85);
        circle(pen, x + size * 0.2, y - size * 1.1 + drop, size * 1.15);
        circle(pen, x + size * 1.5, y - size * 0.4 + drop, size * 0.75);
      });
    }
  }

  // The houses on the other side of the street, with trees in front.
  function paintStreet(pen, box, ground) {
    let x = box.left - 34;
    for (let i = 0; x < box.right + 40; i++) {
      const wide = 82 + hash(i, 51) * 34, tall = 104 + hash(i, 52) * 58;
      paintHouse(pen, x, ground - 12, wide, tall, i);
      x += wide + 7 + (hash(i, 53) > 0.72 ? 46 : 0);
    }
    for (let i = 0; i * 74 < box.wide + 80; i++) paintLeaves(pen, box.left + i * 74 + hash(i, 54) * 34, ground - 30, 24 + hash(i, 55) * 14, faraway(pick(["#5c9c4e", "#6aa956", "#4f8f53"], i, 56), 0.24), i);
    fill(pen, box.left, ground - 14, box.wide, 18, "#e8dcc2");           // the sidewalk
    fill(pen, box.left, ground - 14, box.wide, 3, "#cdbf9f");
  }

  // A brick house with a flat roof, big windows and a door up some steps.
  function paintHouse(pen, x, base, wide, tall, i) {
    const wall = faraway(pick(["#b9654c", "#c78a5b", "#a9594f", "#d0a878", "#93655a"], i, 61), 0.26), trim = faraway("#f6ead4", 0.1), glass = faraway("#56788f", 0.24), top = base - tall;
    fill(pen, x, top, wide, tall + 4, wall);
    fill(pen, x + wide * 0.8, top, wide * 0.2, tall + 4, darker(wall, 0.1));
    fill(pen, x - 3, top - 7, wide + 6, 9, trim);
    fill(pen, x + 4, top + 8, wide - 8, 3, darker(wall, 0.16));
    const floors = tall > 132 ? 3 : 2, high = (tall - 14) / floors;
    for (let floor = 0; floor < floors; floor++) {
      for (let col = 0; col < 2; col++) {
        const wx = x + wide * (0.14 + col * 0.42), wy = top + 18 + floor * high, last = floor === floors - 1;
        if (last && col === i % 2) { paintDoor(pen, wx, base, wide * 0.26, high - 8, i); continue; }
        fill(pen, wx - 2, wy - 2, wide * 0.28 + 4, high * 0.62 + 4, trim);
        fill(pen, wx, wy, wide * 0.28, high * 0.62, hash(i * 7 + floor * 3 + col, 62) > 0.72 ? "#fbe3a0" : glass);
        fill(pen, wx, wy + high * 0.3, wide * 0.28, 2, trim);
      }
    }
  }

  function paintDoor(pen, x, base, wide, tall, i) {
    fill(pen, x - 2, base - tall, wide + 4, tall, faraway("#f6ead4", 0.1));
    fill(pen, x + 1, base - tall + 4, wide - 2, tall - 12, faraway(pick(["#2f7f78", "#c8443c", "#3f6fa8", "#e0a02f"], i, 63), 0.16));
    for (let step = 0; step < 3; step++) fill(pen, x - 5 - step * 3, base - 9 + step * 4, wide + 10 + step * 6, 4, faraway("#cfc4b4", step * 0.05));
  }

  // Leaves: dark puffs below, green ones on top, sunny ones on the upper left.
  function paintLeaves(pen, x, y, size, leaf, seed) {
    for (const [color, dx, dy, grow] of [[darker(leaf, 0.2), 0.14, 0.26, 1], [leaf, -0.04, -0.06, 0.92], [mix(leaf, "#f4f3a2", 0.4), -0.32, -0.42, 0.42]]) {
      shape(pen, color, () => {
        for (let i = 0; i < 12; i++) {
          const reach = Math.sqrt((i + 0.5) / 12), r = size * (0.34 + hash(i, seed + 330) * 0.16);
          circle(pen, x + Math.cos(i * 2.4) * reach * size * 0.9 + dx * r, y + Math.sin(i * 2.4) * reach * size * 0.72 + dy * r, r * grow);
        }
      });
    }
  }

  function paintLawn(pen, box, at, ground) {
    fill(pen, box.left, ground + 2, box.wide, box.bottom - ground, "#93cf67");
    const far = box.middle, low = box.bottom + 4;
    for (let i = -14; i < 14; i += 2) {                                  // stripes from the lawn mower
      shape(pen, "#a3da74", () => polygon(pen, [far + i * 34, ground + 2, far + (i + 1) * 34, ground + 2, far + (i + 1) * 120, low, far + i * 120, low]));
    }
    const shade = pen.createLinearGradient(0, ground, 0, low);
    shade.addColorStop(0, "rgba(116, 184, 79, 0)");
    shade.addColorStop(0.92, GRASS);
    fill(pen, box.left, ground, box.wide, box.bottom - ground, shade);
    line(pen, box.left, ground + 3, box.right, ground + 3, 5, "#5fa443");
    shape(pen, "rgba(28, 76, 66, 0.2)", () => oval(pen, at.tree - 70 * at.treeSize, at.edge + 12, 190 * at.treeSize, 26 * at.treeSize));      // cool shade under the tree
    for (let i = 0; i < 90; i++) {                                       // small blades and small flowers. The close ones are bigger
      const near = hash(i, 71), y = ground + 22 + near * near * (low - ground - 30), x = box.left + hash(i, 72) * box.wide, size = 3 + near * 8;
      pen.lineCap = "round";
      for (const lean of [-0.6, 0, 0.6]) line(pen, x, y, x + lean * size, y - size * 1.2, 1.6 + near * 1.6, i % 3 ? "#66ab47" : "#bfe88a");
      if (i % 9 === 0) { shape(pen, "#fffdf0", () => { for (let leaf = 0; leaf < 5; leaf++) circle(pen, x + Math.cos(leaf * TAU / 5) * size * 0.45, y - size * 1.5 + Math.sin(leaf * TAU / 5) * size * 0.45, size * 0.32); }); shape(pen, YELLOW, () => circle(pen, x, y - size * 1.5, size * 0.28)); }
    }
  }

  // The old tree at the edge of the grass. A poster hangs on it, a little crooked, as always.
  function paintTrunk(pen, x, base, size) {
    pen.save();
    pen.translate(x, base);
    pen.scale(size, size);
    toy(pen, () => {
      pen.moveTo(-34, 4);
      pen.quadraticCurveTo(-15, -14, -17, -70);
      pen.lineTo(-24, -190);
      pen.lineTo(26, -190);
      pen.quadraticCurveTo(16, -90, 20, -40);
      pen.quadraticCurveTo(22, -10, 40, 4);
      pen.closePath();
    }, "#a2714b", 5, INK, () => {
      fill(pen, 6, -200, 40, 210, "#835a3e");
      for (let i = 0; i < 6; i++) line(pen, -12 + (i % 3) * 9, -150 + i * 24, -10 + (i % 3) * 9, -128 + i * 24, 3, "#7a5238");
    });
    pen.rotate(-0.1);
    inked(pen, () => roundBox(pen, -19, -112, 34, 44, 2), CREAM, 3.5);
    inked(pen, () => roundBox(pen, -13, -92, 22, 10, 3), "#d9567a", 2.5);
    shape(pen, YELLOW, () => circle(pen, -2, -101, 4.5));
    fill(pen, -8, -117, 12, 7, "rgba(255, 210, 63, 0.85)");               // tape
    pen.restore();
  }

  function paintBench(pen, x, base, size) {
    pen.save();
    pen.translate(x, base);
    pen.scale(size, size);
    for (const side of [-1, 1]) inkedLine(pen, side * 40, 0, side * 40, -44, 6, "#5b6472");
    for (const y of [-46, -34]) inked(pen, () => roundBox(pen, -54, y, 108, 9, 3), "#d98b4a", 3.5);
    inked(pen, () => roundBox(pen, -58, -20, 116, 10, 3), "#e6a05c", 3.5);
    pen.restore();
  }

  // The top of the tree is a picture of its own, because it moves with the wind and with the breath.
  function drawTreeTop(brush, room, at, t, air) {
    const wide = 380, tall = 300, picture = room.strip("treetop", wide, tall, pen => {
      for (const [x, y, size, seed] of [[96, 178, 78, 1], [284, 170, 82, 2], [190, 112, 96, 3], [188, 200, 74, 4]]) {
        pen.beginPath();
        for (let i = 0; i < 12; i++) { const reach = Math.sqrt((i + 0.5) / 12), r = size * (0.34 + hash(i, seed + 330) * 0.16); circle(pen, x + Math.cos(i * 2.4) * reach * size * 0.9, y + Math.sin(i * 2.4) * reach * size * 0.72, r + 5); }
        pen.fillStyle = INK;
        pen.fill();
      }
      for (const [x, y, size, seed] of [[96, 178, 78, 1], [284, 170, 82, 2], [190, 112, 96, 3], [188, 200, 74, 4]]) paintLeaves(pen, x, y, size, "#5fa84a", seed);
    });
    const grow = at.treeSize * (1 + air * 0.07), sway = calmMotion ? 0 : Math.sin(t * 0.8) * 0.012;
    brush.save();
    brush.translate(at.tree, at.edge - 165 * at.treeSize);
    brush.rotate(sway);
    brush.scale(grow, grow);
    brush.drawImage(picture, -wide / 2, -tall * 0.72, wide, tall);
    brush.restore();
  }


  // ==========================================================
  //  8. THE PAGES AND THE LAMP
  // ==========================================================

  // The card with 25 small mats, the way it looks before the first class. It is painted once (cards.js), in the size of the page.
  let emptyCard = null, cardWide = 0;
  function newCard(wide) {
    if (cardWide !== wide) emptyCard = kit.hiddenCanvas(wide + 12, TeachCard.tall(wide) + 16, 3, pen => TeachCard.drawEmpty(pen, 6, 5, wide));
    cardWide = wide;
    return emptyCard;
  }

  // You, and your new card. All the mats on it are still empty. In a high picture the card hangs over you, so big that you can read it.
  function drawCardPage(brush, wide, tall, t) {
    const floor = tall - 24, above = tall > 330, you = wide * (above ? 0.5 : 0.355);
    const [most, highest] = above ? [wide - 48, floor - 170] : [wide * 0.515 - 14, tall - 30];                               // so wide and so high the card may be
    const across = Math.min(most, highest / TeachCard.tall(1)), high = TeachCard.tall(across);
    const x = above ? (wide - across) / 2 : wide * 0.485, y = above ? Math.min(34, floor - 148 - high) : (tall - high) / 2 - 8;
    const size = above ? Math.min(1.8, (floor - y - high - 14) / 118) : 1.15;                                                // more room under the card? Then you are bigger
    People.mat(brush, you, floor + 1, size * 0.92, matColor("you"));
    drawPerson(brush, "you", "wave", you, floor, t, { size });
    brush.drawImage(newCard(across), x - 6, y + (calmMotion ? 0 : Math.sin(t * 1.3) * 1.5), across + 12, high + 16);
  }

  // Early in the park. One mat is on the grass, and three people come over the lawn.
  function drawNumberOne(brush, wide, tall, t) {
    const floor = tall - 24, middle = wide / 2;
    for (const [who, from, i] of [["dad", 0.28, 0], ["xavier", 0.76, 1], ["beto", 0.88, 2]]) {
      const x = wide * from + (from < 0.5 ? 1 : -1) * 5 * Math.sin(t * 0.4 + i);
      drawPerson(brush, who, "walk", x, floor - 1, t * 0.6 + i, { size: 0.9, flip: from > 0.5, holds: "mat" });
    }
    People.mat(brush, middle, floor + 1, 1.5, matColor("you"));
    drawPerson(brush, "you", "stand", middle, floor, t, { size: 1.25 });
  }

  // One mat of the small card on the lamp. With a color it has its stamp.
  function drawSmallMat(brush, x, y, step, color) {
    const wide = step * 0.88, tall = step * 0.56;
    inked(brush, () => roundBox(brush, x - wide / 2, y - tall / 2, wide, tall, 7), color || "#f0dfc4", color ? 4 : 3, color ? INK : "#b3a08f");
    for (const side of [-1, 1]) line(brush, x + side * wide * 0.34, y - tall * 0.34, x + side * wide * 0.34, y + tall * 0.34, 3, color ? "rgba(255, 255, 255, 0.55)" : "#dcc7a8");
    if (color) inked(brush, () => star(brush, x, y, 5, step * 0.36, step * 0.17, -0.16), YELLOW, 4);
  }

  // The small picture on the string of lamps: a card, and its first stamp.
  function drawLamp(brush, wide, tall) {
    const size = Math.min(wide / 120, tall / 90);
    brush.save();
    brush.translate(wide / 2, tall / 2);
    brush.scale(size, size);
    fill(brush, -wide / size / 2, -tall / size / 2, wide / size, tall / size, "#93cf67");
    inked(brush, () => roundBox(brush, -46, -34, 92, 68, 7), CREAM, 5);
    for (let i = 0; i < 9; i++) drawSmallMat(brush, -28 + (i % 3) * 28, -20 + Math.floor(i / 3) * 20, 27, i ? "" : "#e4572e");
    brush.restore();
  }

  const PAGES = [
    { words: "You are a teacher now. Every new teacher promises 25 community classes.", light: 0.45, draw: drawCardPage,
      get fly() { return innerHeight > innerWidth ? [-112, 340] : null; } },         // upright the card hangs where Xochi flies. So she flies next to you
    { words: "This is number one.", light: 0.45, draw: drawNumberOne }
  ];

  addChapter({
    id: "firstclass", name: "Class 1 of 25", year: "", theme: "parks", style: "yoga", seed: 6200, you: true, green: "window",
    picture: drawLamp,
    endings: ENDINGS, yourSentence,                                     // whoever ends a later class of yours finds the words here, and which ones are yours ("" when you said nothing yet)
    keepSentence, drawList, listCard, hasRoom, closer,                  // cards.js shows the same list in your later classes, so you can say something else one day
    steps: [
      ["pages", () => { Sound.music("parks"); return PAGES; }],
      ["room", "firstclassPark"],
      ["cardsDoors"]                                                    // cards.js: three doors, when you teach class 1 again. The first time it goes right on
    ]
  });
})();
