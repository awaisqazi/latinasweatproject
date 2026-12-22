// ============================================================
//  LAMP 1: SAME, SAME, SAME
//  Margarita learns every move in a big gray yoga room.
//  A Screen shows the move, and everybody does it at the same time.
//  Later she stands at the front, and the room copies YOU.
//
//  The room is silly. The people in it are not.
//
//  In this file:  1. numbers to change     2. the pages and the steps
//                 3. gray people           4. gray things
//                 5. the room behind you   6. the level and its chime
//                 7. the front of the room 8. the pictures on the pages
// ============================================================

(function () {
  const { kit } = Art;
  const { box, line, inked, toy, roundBox, oval, circle, polygon, glow, mix } = kit;


  // ==========================================================
  //  1. NUMBERS TO CHANGE
  // ==========================================================

  const CHIME = 4;              // seconds from one chime to the next. The song is exactly this long, too
  const MOVE_LONG = 1.6;        // so long the row holds its move. Then everybody stands again
  const SCREEN = { says: "Same time, please.", long: 2.4, wait: 5, most: 4 };      // how long it says so, how long it waits, how often at one board
  const COINS_TURN = 8;         // this many coins hop out of your pocket at the door and turn yellow
  const DUCKS = 62;             // the high wall gets this much lower when you jump twice next to it
  const FIRST_WALL = 58;        // how high the very first wall is. Even the shortest press on Space gets over it
  // So far each Screen stands closer to its wall, its crates or its curtain than in the warm-up. Then you see both at the same time.
  const CLOSER = { jump: 100, whirl: 140, spin: 180, drill: 100, breathe: 210, launch: 100 };
  // You stand still at a wall? After so many seconds the picture moves back until you see the whole Screen. ahead: so much stays free in front of you. margin: and so much behind the Screen.
  const LOOK_BACK = { after: 0.25, ahead: 84, margin: 40 };
  // Three friends stand next to the curtain where you breathe together: so far before it, and so far from each other.
  const FRIENDS = { before: 138, apart: 68 };
  // There you only have to let go. Xochi says so when you stand still, but first you can read her last words. Still holding on? Then she says it again.
  const LET_GO = { after: 0.4, read: 3.4, again: 8 };
  const CRATES_WAIT = 6;        // all seven moves are done, and you still stand in front of the last crates? After so many seconds they make room
  const COPY_LATER = 0.32;      // seconds until the next row copies you
  const YOUR_MOVES = 3;         // so many moves the room copies
  const HER_LINE = 5.5;         // but at least this long, so you can read who she is
  const COPIED = 1.4;           // and so long after your last move, so everybody can do that one, too
  const SAY_HOW = 8;            // no move yet? Then the words say how, after so many seconds
  const CARD_LONG = 12;         // so long her card stays when nobody taps
  // In a low window her card lies on the left, beside her. needs: so wide it has to be. most: and never wider. edge: so far from the edge. All in real pixels.
  // A small button on the card (her note) needs more room.
  const CARD_BESIDE = { needs: 280, most: 350, edge: 10 }, WITH_BUTTON = { needs: 330, most: 480, edge: 10 };
  const SHORT = 4;              // and so long a short line
  const WALK_ASIDE = 0.9;       // so long she walks when her card needs more room
  // The end of the class, in seconds: they roll up, they go. One rolls out her mat next to yours and says hola.
  const END = { roll: 0.3, go: 1, arrive: 3.2, out: 3.9, hola: 4.1 };
  const SIT = 1.3;              // you wave back. So long later you two sit down

  // One gray is boring. Eleven grays are a yoga chain.
  const GRAY = { wall: "#c3c4cd", low: "#b3b4bf", trim: "#dcdde4", dark: "#8f909e", floor: "#a2a3b0", seam: "#8e8f9d",
                 mat: "#8c8d9c", matDark: "#717282", sock: "#5f6070", top: "#9193a2", legs: "#74758a" };
  const INK = "#2b1b33", SOFT_INK = "#565766", CREAM = "#fff4e1", YELLOW = "#ffd23f";
  const NONE = "rgba(0, 0, 0, 0)";


  // ==========================================================
  //  2. THE PAGES AND THE STEPS
  // ==========================================================

  const BEFORE = [
    { words: HER.grayPlant, crowd: 0, xochi: false, draw: drawFrontDoor, look: { x: -40, wide: 252 } },
    { words: HER.foundYoga + " Do what the Screen does!", crowd: 0, xochi: false, draw: drawFirstClass, look: { x: 60, wide: 240 }, button: "Let's go" }
  ];
  const A_CARD = [{ words: HER.daca, crowd: 0, xochi: false, draw: drawSmallCard, button: "Next" }];

  addChapter({
    id: "chain", name: "Same, Same, Same", year: "", theme: "chain", style: "yoga", seed: 5100, picture: drawSmallPicture, dress,
    steps: [["pages", BEFORE], ["level", "chain"], ["pages", A_CARD], ["room", "chainFront"]]
  });

  const onTouch = () => document.body.classList.contains("touching");

  addLevel({
    id: "chain", extra: true, lamp: "chain", seed: 5100, name: "The Very Same Yoga", year: "", theme: "chain", music: "gray", place: "gray",
    lessons: true, keepsCoins: true, friends: false,
    boards: { paper: "#ededf2", done: "#ffffff", post: GRAY.dark, curtain: ["#9596a4", "#cfd0d8", "#7b7c8b"] },
    crowd: { style: "yoga", poses: ["stand"], group: 3, hush: 0, spark: 0.15, party: false },
    get talk() {
      return [
        ["start", "Do what the Screen does. Everybody else does!"],
        ["board 2", "Same pose, same song. Same gray socks!"],
        ["board 5", HER.notThere],
        ["board 6", "Everybody breathed. But nobody said hola."],
        ["board 7", onTouch() ? ["Whoosh! Out the door.", "Slide and tap, or use the buttons. You choose!"] : "Whoosh! Out the door."],
        ["won", HER.bringHome]
      ];
    },
    build(t) { buildLessons(t); }
  });


  // ==========================================================
  //  3. GRAY PEOPLE
  //  Everybody is somebody else. Only the clothes are the same.
  // ==========================================================

  // legs: "wheels" for the one who rolls. She wears the same gray socks.
  function grayPerson(number, legs = "shoes") {
    const who = People.make(number, "yoga", legs), dull = color => mix(color, "#9b9caa", 0.76);
    return { ...who, cut: "pants", hairdo: who.hairdo === "cap" ? "bun" : who.hairdo, skin: dull(who.skin), hair: mix(who.hair, "#5c5a69", 0.62), frame: GRAY.dark,
             top: GRAY.top, bottom: GRAY.legs, shoes: "", socks: GRAY.sock, size: 1, colors: {} };
  }

  // One sock. x, y is the floor under it.   lean: the way the leg goes up.   ink: the dark line around it
  function drawSock(brush, x, y, size, color, { side = 1, lean = 0, ink = "" } = {}) {
    brush.save();
    brush.transform(size * side, 0, -lean * size, size, x, y);
    brush.beginPath();
    roundBox(brush, -5.2, -12.5, 10.4, 15, 3);
    oval(brush, 1.8, -0.5, 6.8, 4.3);
    if (ink) { brush.lineWidth = 4.2; brush.strokeStyle = ink; brush.stroke(); }
    brush.fillStyle = color;
    brush.fill();
    box(brush, -5.2, -12.5, 10.4, 2.8, mix(color, "#ffffff", 0.35));
    brush.restore();
  }

  // Gray people look straight ahead: not sad, only somewhere else.   smiles: true for somebody who is really here
  const SOCK_INK = "#5a5066";
  function drawGray(brush, who, pose, x, y, t, more = {}) {
    const size = (more.size || 1) * who.size, side = more.flip ? -1 : 1, far = color => more.air ? mix(color, more.air, more.howMuchAir) : color, socks = far(who.socks);
    People.draw(brush, who, pose, x, y, t, { ink: true, gray: more.smiles ? 0 : 0.55, ...more, socks });
    const j = People.jointsOf(pose, t);
    if (who.legs === "wheels" || j.hip[1] > -20) return;                 // in a chair or on the floor you see only the toes
    for (const [foot, knee] of [[j.footL, j.kneeL], [j.footR, j.kneeR]]) {
      if (pose === "tree" && foot[1] < -8) continue;                     // this foot leans on the other leg
      const lean = Math.max(-0.8, Math.min(0.8, (knee[0] - foot[0]) / Math.max(8, foot[1] - knee[1])));
      drawSock(brush, x + side * foot[0] * size, y + foot[1] * size, size, socks, { side, lean: side * lean, ink: more.smiles ? INK : far(SOCK_INK) });
    }
  }


  // ==========================================================
  //  4. GRAY THINGS
  // ==========================================================

  // Even the plant is gray. lift (0 to 1): the plant does the move, too.
  function drawPlant(brush, x, y, size, lift = 0) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineJoin = brush.lineCap = "round";
    for (const [lean, long, color] of [[-0.95, 44, "#83848f"], [0.95, 44, "#83848f"], [-0.5, 58, "#92939f"], [0.5, 58, "#92939f"], [0, 66, "#a0a1ac"]]) {
      brush.save();
      brush.translate(0, -34);
      brush.rotate(lean * (1 - lift * 0.62));
      inked(brush, () => { brush.moveTo(0, 4); brush.quadraticCurveTo(-13, -long * 0.55, 0, -long); brush.quadraticCurveTo(13, -long * 0.55, 0, 4); brush.closePath(); }, color, 2.6, SOFT_INK);
      line(brush, 0, 0, 0, -long * 0.78, 1.6, SOFT_INK);
      brush.restore();
    }
    toy(brush, () => polygon(brush, [-20, -36, 20, -36, 15, 0, -15, 0]), "#b9bac5", 3, SOFT_INK, () => box(brush, 5, -40, 20, 44, "#a0a1ae"));
    inked(brush, () => roundBox(brush, -23, -42, 46, 9, 3), "#cbccd5", 3, SOFT_INK);
    brush.restore();
  }

  // A rolled up mat, with the little spiral at its end.
  function drawRoll(brush, x, y, size, turn, color = GRAY.mat) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -24, -7, 48, 14, 6), color, 2.6, INK);
    inked(brush, () => oval(brush, 20, 0, 4.6, 7), mix(color, "#ffffff", 0.3), 2.2, INK);
    line(brush, -9, -6, -9, 6, 2, mix(color, INK, 0.35));
    brush.restore();
  }

  // A mat on a hook. It hangs straight down.
  function drawHanging(brush, x, y, size = 1, color = GRAY.mat) {
    line(brush, x, y, x, y + 14 * size, 2.4 * size, SOFT_INK);
    drawRoll(brush, x, y + 36 * size, size, Math.PI / 2, color);
  }

  function drawHook(brush, x, y, size = 1) {
    brush.beginPath();
    brush.moveTo(x, y - 8 * size);
    brush.lineTo(x, y);
    brush.quadraticCurveTo(x, y + 6 * size, x + 6 * size, y + 2 * size);
    brush.lineWidth = 3.4 * size;
    brush.strokeStyle = SOFT_INK;
    brush.stroke();
  }

  function drawRail(brush, from, to, y, size = 1) {
    inked(brush, () => roundBox(brush, from, y - 14 * size, to - from, 9 * size, 3), GRAY.trim, 2.4, SOFT_INK);
  }

  function letters(brush, words, x, y, size, color) {
    brush.font = "bold " + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.fillStyle = color;
    brush.fillText(words, x, y);
  }

  // The sign by the door. Every door has the same one.
  function drawDoorSign(brush, x, y, size = 1) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -98, -130, 196, 130, 4), "#e6e7ec", 3, SOFT_INK);
    letters(brush, "The Very", 0, -109, 29, "#5a5b69");
    letters(brush, "Same Yoga", 0, -80, 29, "#5a5b69");
    box(brush, -78, -60, 156, 3, GRAY.dark);
    letters(brush, "One of many.", 0, -42, 24, "#5a5b69");
    letters(brush, "All the same.", 0, -16, 24, "#5a5b69");
    brush.restore();
  }

  // Xochi is as small as a seed, and asleep in a pocket. She does not wake up in this chapter. She only smiles.
  // x, y: the middle of the pocket.   glows: how bright she dreams
  function drawPocketSeed(brush, x, y, size, t, glows = 0.5) {
    glow(brush, x, y - 4 * size, (19 + glows * 16 + Math.sin(t * 1.6) * 1.2) * size, "255, 214, 90", 0.4 + glows * 0.5);
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    brush.lineCap = brush.lineJoin = "round";
    for (const turn of [-0.85, 0.85]) {                                  // two of her four leaves look out
      brush.save();
      brush.translate(0, -4);
      brush.rotate(turn);
      inked(brush, () => polygon(brush, [-1.6, 0, -3.6, -9, 3.6, -9, 1.6, 0]), "#3a3046", 1.4, INK);
      brush.restore();
    }
    inked(brush, () => circle(brush, 0, -4, 5.2), "#ffe9a8", 1.6, INK);
    brush.beginPath();
    for (const eye of [-2.1, 2.1]) { brush.moveTo(eye - 1.3, -5.2); brush.arc(eye, -5.2, 1.3, Math.PI, 0, true); }
    brush.lineWidth = 1.1;
    brush.strokeStyle = INK;
    brush.stroke();
    inked(brush, () => { brush.moveTo(-7.5, -2.5); brush.lineTo(7.5, -2.5); brush.lineTo(6.6, 6); brush.quadraticCurveTo(0, 9.4, -6.6, 6); brush.closePath(); }, "#4a3f78", 1.8, INK);
    line(brush, -5.2, -0.2, 5.2, -0.2, 1.2, YELLOW);
    brush.restore();
  }

  // The frame around a Screen. x, top: the middle and the top of the picture in it.
  function drawScreenFrame(brush, x, top, wide, tall) {
    brush.beginPath();
    roundBox(brush, x - wide / 2 - 9, top - 9, wide + 18, tall + 18, 16);
    roundBox(brush, x - wide / 2 + 3, top + 3, wide - 6, tall - 6, 9);
    brush.fillStyle = "#4b4c5a";
    brush.fill("evenodd");
    brush.beginPath();
    roundBox(brush, x - wide / 2 - 9, top - 9, wide + 18, tall + 18, 16);
    brush.lineWidth = 3.5;
    brush.strokeStyle = INK;
    brush.stroke();
  }

  // Inside every coin is gray. Outside it is a real one. A star is a star.
  const GRAY_COIN = { edge: "#5c5d6b", rim: "#a9aab6", face: "#c9cad3", star: "#7f808e" };
  const YELLOW_COIN = { edge: "#b9671a", rim: "#ffc52e", face: "#ffd65c", star: "#fff6cf" };
  function drawCoin(brush, coin, t, color) {
    const turn = t * 3.6 + coin.x * 0.013, wide = Math.max(0.16, Math.abs(Math.cos(turn)));
    brush.save();
    brush.translate(coin.x, coin.y);
    inked(brush, () => oval(brush, 0, 0, 12 * wide + 1, 12.5), color.rim, 2.8, color.edge);
    brush.beginPath();
    oval(brush, -0.6, -0.6, 8.8 * wide, 9.2);
    brush.fillStyle = color.face;
    brush.fill();
    if (wide > 0.3) {
      brush.beginPath();
      kit.star(brush, 0, 0, 5, 6.6, 3.1, 0, wide);
      brush.fillStyle = color.star;
      brush.fill();
    }
    brush.restore();
  }
  function coinHere(brush, coin, t) {
    const room = roomNow();
    drawCoin(brush, coin, t, room && (room.outside || coin.x > room.door) ? YELLOW_COIN : GRAY_COIN);
  }

  function grayCrate(brush, b) {
    const { x, y, w, h } = b;
    toy(brush, () => roundBox(brush, x + 1, y + 1, w - 2, h - 2, 4), "#b4b5c0", 3, INK, () => {
      for (let i = 1; i < 4; i++) box(brush, x, y + h * i / 4, w, 1.8, "#8b8c9a");
      for (const at of [x, x + w - 8]) box(brush, at, y, 8, h, "#9a9ba8");
      for (const at of [y, y + h - 8]) box(brush, x, at, w, 8, "#9a9ba8");
      box(brush, x, y + 1.5, w, 2.4, "#dcdde4");
    });
    brush.save();
    brush.translate(x + w / 2, y + h / 2);
    brush.beginPath();
    circle(brush, 0, 0, 10);
    brush.fillStyle = "#dcdde4";
    brush.fill();
    drawSock(brush, -1, 7, 0.86, GRAY.sock);                             // what is in the box? Socks
    brush.restore();
  }


  // ==========================================================
  //  5. THE ROOM BEHIND YOU
  //  Gray walls, one long window, and a row that is always the same.
  // ==========================================================

  const LOOP = 1600, WALL_FOOT = 262, HIGH = 262;                        // HIGH: how much ceiling a tall phone can see
  const ROW = { wide: 640, tall: 190, top: 158, speed: 0.5 };
  // The move on the board, done by the row.
  const ROW_POSES = { run: "jog", jump: "cheer", whirl: "tree", spin: "dance", drill: "dog", breathe: "breathe", launch: "warrior" };
  const GLASS = { top: 60, tall: 128 };                                  // the part of the wall with the long window in it
  const pictures = { rows: {}, street: null, clear: null };

  Art.addTheme("chain", {
    ink: "#3b3947", sky: GRAY.low, skyStops: ["#8b8c99", "#a4a5b1", "#b3b4bf", GRAY.low],
    sun: "#ffffff", sunX: 0.7, sunY: 150, sunSize: 0, haze: "rgba(214, 215, 224, 0.12)", marks: "none",
    cap: "#a4a5b2", capLight: "#e2e3e9", capDark: NONE, trim: "#7d7e8c",
    groundTop: "#747584", groundMid: "#676877", groundDeep: "#5a5b69", buried: "#838493", plant: NONE, flower: NONE,
    stone: "#b6b7c2", stoneLight: "#cfd0d9", stoneDark: "#9a9ba8", mortar: "#6f7080", plank: "#a9aab6", clothA: "#d6d7df", clothB: "#8d8e9c"
  }, buildRoom, { back: drawRow, front: drawOutside }, { crate: grayCrate, coin: coinHere });

  function buildRoom() {
    const nothing = kit.makeStrip(0, 2, 0, null, () => {});
    for (const pose of new Set(["stand", ...Object.values(ROW_POSES)])) pictures.rows[pose] = kit.hiddenCanvas(ROW.wide, ROW.tall, 1.6, pen => paintRow(pen, pose));
    pictures.street = kit.hiddenCanvas(LOOP + 4, 250, 1.6, paintStreet);
    pictures.clear = kit.hiddenCanvas(LOOP + 4, GLASS.tall, 1.4, pen => { pen.translate(0, -GLASS.top); paintWindowAndClocks(pen, 0); });
    return { clouds: nothing, far: kit.makeStrip(-HIGH, HIGH + 350, 0.3, GRAY.floor, paintWall), middle: nothing, near: nothing };
  }

  function paintWall(pen) {
    pen.translate(0, HIGH);
    // The ceiling: square plates and long lamps, one like the other.
    box(pen, 0, -HIGH, LOOP + 4, HIGH + 46, "#a7a8b4");
    for (let y = -HIGH; y < 40; y += 62) box(pen, 0, y, LOOP + 4, 2.4, "#9697a4");
    for (let x = 0; x < LOOP; x += 100) box(pen, x, -HIGH, 2.4, HIGH + 40, "#9697a4");
    for (let x = 50; x < LOOP; x += 200) {
      for (const y of [-180, -56]) { box(pen, x + 14, y, 72, 22, "#8f909e"); box(pen, x + 17, y + 3, 66, 16, "#eeeff3"); }
      line(pen, x + 50, 0, x + 50, 28, 2, GRAY.dark);
      box(pen, x + 4, 26, 92, 8, "#f4f5f8");
      box(pen, x + 4, 34, 92, 2.4, GRAY.dark);
    }
    box(pen, 0, 42, LOOP + 4, 7, GRAY.trim);
    box(pen, 0, 49, LOOP + 4, 3, GRAY.dark);
    // The wall and the one long window. Outside it is not gray at all.
    box(pen, 0, 52, LOOP + 4, WALL_FOOT - 52, GRAY.wall);
    paintWindowAndClocks(pen, 0.4);
    box(pen, 0, 214, LOOP + 4, WALL_FOOT - 214, GRAY.low);
    box(pen, 0, 212, LOOP + 4, 3, GRAY.dark);
    box(pen, 0, WALL_FOOT - 8, LOOP + 4, 8, GRAY.trim);
    // The floor.
    box(pen, 0, WALL_FOOT, LOOP + 4, 90, GRAY.floor);
    box(pen, 0, WALL_FOOT, LOOP + 4, 2.6, GRAY.seam);
    for (const y of [276, 298, 328]) box(pen, 0, y, LOOP + 4, 1.8, GRAY.seam);
  }

  function paintWindowAndClocks(pen, veil) {
    paintLongWindow(pen, 0, LOOP + 4, 84, 92, 200, veil);
    for (const x of [300, 1100]) for (const dx of [-46, 0, 46]) paintClock(pen, x + dx, 82);
  }

  // Three clocks, the way big hotels have them for three faraway cities. Here it is the same time everywhere.
  function paintClock(pen, x, y) {
    inked(pen, () => circle(pen, x, y, 18), "#f1f2f5", 4, "#6b6c7a");
    for (let i = 0; i < 4; i++) box(pen, x - 1 + [0, 13, 0, -13][i], y - 1 + [-13, 0, 13, 0][i], 2.4, 2.4, "#6b6c7a");
    line(pen, x, y, x, y - 11, 2.4, "#565766");
    line(pen, x, y, x + 6, y + 4, 3, "#565766");
  }

  // The city through the glass: pale, but you can tell that there are colors out there.
  // veil: how pale. 0 is the street the way it is.
  function paintLongWindow(pen, from, to, top, tall, every, veil = 0.4) {
    const base = top + tall, pale = color => mix(color, "#d5dae2", veil);
    pen.save();
    pen.beginPath();
    pen.rect(from, top, to - from, tall);
    pen.clip();
    box(pen, from, top, to - from, tall, mix("#a5dcec", "#dfe6ec", veil * 2.5));
    const walls = ["#c4614a", "#d99a55", "#7fa28a", "#b9586a", "#6f93b4", "#d8b45c"];
    for (let i = 0, x = from + 20; x < to; i++, x += 66 + kit.hash(i, 71) * 40) {
      const wide = 48 + kit.hash(i, 72) * 24, high = 26 + kit.hash(i, 73) * 34, wall = pale(kit.pick(walls, i, 74));
      if (x + wide / 2 > to - 8) break;
      box(pen, x - wide / 2, base - high, wide, high, wall);
      box(pen, x - wide / 2 - 2, base - high - 4, wide + 4, 5, mix(wall, INK, 0.25));
      for (let k = 0; k < 3; k++) box(pen, x - wide / 2 + 8 + k * wide / 3.4, base - high + 9, 7, 10, mix(wall, "#ffffff", 0.55));
    }
    pen.restore();
    for (let x = from; x < to; x += every) box(pen, x - 4, top, 8, tall, GRAY.trim);
    box(pen, from, top - 6, to - from, 7, GRAY.trim);
    box(pen, from, base, to - from, 8, GRAY.trim);
    box(pen, from, base + 8, to - from, 3, GRAY.dark);
  }

  // One piece of the row, for one pose. The next piece is the same again.
  function paintRow(pen, pose) {
    pen.translate(0, -ROW.top);
    const air = { air: GRAY.wall, howMuchAir: 0.34 };
    for (let i = 0; i < 10; i++) {
      People.mat(pen, i * 64 + 32, 284, 0.62, GRAY.mat, GRAY.floor, 0.5);
      drawGray(pen, grayPerson(i % 5 * 7 + 3), pose, i * 64 + 32, 284, 0.55, { ...air, size: 0.6 });
    }
    for (let i = 0; i < 7; i++) {
      const x = (i + 0.5) * ROW.wide / 7;
      People.mat(pen, x, 330, 0.95, GRAY.mat, GRAY.floor, 0.25);
      drawGray(pen, grayPerson(i * 5 + 1, i === 4 ? "wheels" : "shoes"), pose, x, 330, 0.55, { ...air, howMuchAir: 0.12, size: 0.92 });
    }
  }

  // Only while somebody plays. A page of the book has the row, too, but no door.
  function roomNow() { return scene !== "card" && typeof world === "object" && world && world.chain || null; }

  function drawRow(brush, view, t) {
    const room = roomNow(), since = room ? room.since : t % CHIME, moving = since < MOVE_LONG;
    const pose = moving ? room ? room.pose : "warrior" : "stand", hop = calmMotion ? 0 : Math.max(0, 1 - since * 6) * 7;
    const y = ROW.top + kit.layerY(view, ROW.speed) - hop;
    if (room && room.looked) drawClearWindow(brush, view, Math.min(1, (world.time - room.looked) / 1.5));
    kit.eachTile(view, ROW.speed, ROW.wide, (i, x) => { if (x < view.w && x > -ROW.wide) brush.drawImage(pictures.rows[pose], x, y, ROW.wide, ROW.tall); });
  }

  // Her neighbors are not in here. But look, there is her city, right behind the glass.
  function drawClearWindow(brush, view, part) {
    brush.save();
    brush.globalAlpha *= part;
    kit.eachTile(view, 0.3, LOOP, (i, x) => { if (x < view.w && x > -LOOP) brush.drawImage(pictures.clear, x, GLASS.top + kit.layerY(view, 0.3), LOOP + 4, GLASS.tall); });
    brush.restore();
  }

  // Behind the door there is a street, and the street has every color.
  function paintStreet(pen) {
    const walls = ["#e4572e", "#f2b134", "#2f9c8c", "#d9567a", "#4c86c6", "#f0874a"], roofs = ["#8c3a34", "#5b3a5e", "#2b5b66", "#7a3b2e"];
    for (let i = 0; i < 20; i++) {
      const x = i * 80 + 40, wide = 58 + kit.hash(i, 81) * 14, high = 66 + kit.hash(i, 82) * 52;
      kit.wrapped(x, 60, at => kit.paintSmallHouse(pen, at, 200, wide, high, mix(kit.pick(walls, i, 83), "#ffe3bd", 0.24), kit.pick(roofs, i, 84), "#fff2b8", i));
    }
    for (let i = 0; i < 10; i++) kit.wrapped(i * 160 + 82, 40, at => kit.paintRoundTree(pen, at, 208, 17, "#4f9d5b", "#7a5238"));
    box(pen, 0, 200, LOOP + 4, 50, "#e8b98a");
    box(pen, 0, 200, LOOP + 4, 4, "#fbe0b8");
  }

  function drawOutside(brush, view) {
    kit.ceiling(brush, view, "74, 74, 88", 0, 20);
    const room = roomNow(), from = room ? room.door - view.x : Infinity;
    if (from > view.w) return;
    const left = Math.max(0, from), y = 118 + kit.layerY(view, 0.4);
    brush.save();
    brush.beginPath();
    brush.rect(left, -view.sky, view.w - left, view.sky + view.h + view.soil);
    brush.clip();
    box(brush, left, -view.sky, view.w - left, view.sky + 260, "#8fd3e8");
    box(brush, left, 90 + kit.layerY(view, 0.4) * 0.5, view.w - left, 260, "#bfe6ea");
    glow(brush, Math.max(from + 260, view.w * 0.72), 70, 190, "255, 236, 170", 0.9);
    kit.eachTile(view, 0.4, LOOP, (i, x) => { if (x < view.w && x > -LOOP) brush.drawImage(pictures.street, x, y, LOOP + 4, 250); });
    box(brush, left, y + 248, view.w - left, view.h + view.soil, "#e8b98a");
    brush.restore();
  }


  // ==========================================================
  //  6. THE LEVEL AND ITS CHIME
  //  buildLessons lays down the seven boards. Here the room moves in.
  // ==========================================================

  // Which moves the Screen is happy with, board by board.
  const RIGHT = { run: [], jump: ["jump"], whirl: ["jump"], spin: ["spin"], drill: ["jump", "drill", "spin"], breathe: [], launch: ["spin"] };

  // world.chain is everything the gray room remembers.
  function dress(world) {
    const boards = world.gadgets.filter(g => g.kind === "lesson"), at = move => boards.find(g => g.move === move).x;
    const door = at("launch") + 752, hook = door - 82;
    const [low, wall] = world.boxes.filter(one => one.kind === "wall");
    low.y += low.h - FIRST_WALL;
    low.h = FIRST_WALL;
    world.chain = { door, hook, since: CHIME - 1.6, pose: "jog", did: null, was: {}, hung: null, outside: null, looked: 0, wall, wallTop: wall.y, still: 0, back: 0, waits: 0, letGo: 0 };
    const put = (kind, x, more) => { const y = groundAt(world, x); world.gadgets.push({ kind, x, y, homeX: x, homeY: y, clock: 0, ...more }); };
    put("chainRoom", 120);
    put("chainDoorIn", 104);
    for (const x of [at("run") + 300, at("jump") + 500, at("whirl") + 560, at("spin") + 640, at("drill") + 610, at("breathe") + 590]) put("chainPlant", x);
    for (const g of boards) {
      comeCloser(g, CLOSER[g.move] || 0);
      put("chainScreen", g.x, { board: g, told: 0, wait: 0, times: 0 });
    }
    put("chainHooks", door - 270);
    put("chainDoorOut", door);
    put("chainStreet", door);
    const breathe = boards.find(g => g.move === "breathe"), curtain = breathe.x + breathe.gate;
    for (const group of world.gadgets.filter(g => g.kind === "crowd")) {
      group.x = group.homeX = curtain - FRIENDS.before;                  // right beside you when you stand at the curtain
      group.half = 140;
      group.folks.forEach((one, i) => Object.assign(one, { wish: "Stay?", dx: (i - 1) * FRIENDS.apart, up: 3 }));
    }
  }

  // The Screen goes nearer to the thing you have to do. Its curtain stays where it is.
  function comeCloser(board, far) {
    board.x += far;
    board.homeX += far;
    if (board.gate) board.gate -= far;
  }

  // The chime, the row, the mat on your back, and the coins in your pocket.
  GADGETS.chainRoom = {
    update(world, g, h, dt) {
      const room = world.chain, lesson = world.gadgets.find(one => one.kind === "lesson" && !one.done);
      g.x = h.x;
      room.since += dt;
      if (room.since >= CHIME) {
        room.since -= CHIME;
        room.pose = ROW_POSES[lesson ? lesson.move : "launch"];
        if (!room.outside && !world.breath) Sound.play("same");
      }
      const now = { jump: !h.onGround && h.vy < -150 && !h.hurt, spin: h.spinning || h.winding, drill: h.drilling };
      room.did = Object.keys(now).find(move => now[move] && !room.was[move]) || null;
      room.was = now;
      duck(room, h, dt);
      lookBack(room, h, lesson, dt);
      if (lesson && lesson.move === "breathe") waitForBreath(world, room, lesson);
      lastCrates(world, room, h, lesson, dt);
      if (lesson && view.sky > HIGH_SKY && view.scale > TINY) buddy.y -= OVER_SCREEN * Math.min(1, dt * 7);         // on a tall phone Xochi sits on top of the Screen, not on its words
      world.words = world.words.filter(one => one.text !== "That feels good!");                // in here nobody says so. Xochi says why
      if (!room.looked && boardDone(world, "drill")) room.looked = world.time;
      if (!room.hung && (h.x > room.hook - 60 || (h.x > room.hook - 520 && Math.abs(h.vx) > 480 && !lesson))) hangItUp(world, room, h);
      if (world.breath) wakeTheOthers(world, world.breath.age);
      if (!room.outside && h.x > room.door) stepOut(world, room);
      if (room.outside && room.turned < room.coins && world.time > room.outside + 0.35 + room.turned * 0.09) { room.turned++; Sound.play("coin"); }
    },
    draw(brush, g, t) {
      const room = world.chain;
      const blink = hero.safeTime > 0 && !hero.hurt && Math.floor(clock * 14) % 2 === 0;                // the mat blinks when she blinks
      if (!room.hung && !hero.spinning && !hero.winding && !blink) drawRoll(brush, hero.x - hero.dir * 15, hero.y - 33, 0.94, Math.PI / 2 + hero.dir * 0.42);
      if (room.outside) drawPocket(brush, room);
    }
  };

  const HIGH_SKY = 130, OVER_SCREEN = 40;                                // so much sky is a tall phone, and so much higher she flies there
  const TINY = 0.6;                                                      // on a tiny phone she stays low, or four lines of words go under the Pause button

  // On a narrow phone the Screen is behind your back when you stand at its wall. So the picture moves back a little.
  // The camera in game.js pulls the other way, just as hard. That is why it stops at the right place.
  function lookBack(room, h, lesson, dt) {
    const here = lesson && h.x > lesson.x - 60 && h.x < lesson.x + 560 && Math.abs(h.vx) < 40;
    room.still = here ? room.still + dt : 0;
    let want = 0;
    if (room.still > LOOK_BACK.after) {
      const camera = cameraGoal().x, screenBegins = lesson.x - 175 - LOOK_BACK.margin, free = view.w - LOOK_BACK.ahead - (h.x - camera);
      want = Math.max(0, Math.min(camera - screenBegins, free));
    }
    room.back += (want - room.back) * Math.min(1, dt * 4);
    view.x -= room.back * Math.min(1, dt * 6);
  }

  // Leaning on the curtain with your thumb down is not enough: the friends get their colors when everybody breathes.
  function waitForBreath(world, room, lesson) {
    for (const group of world.gadgets) if (group.kind === "crowd") for (const one of group.folks) one.waited = 0;
    if (world.breath || world.calmFor || room.still < LET_GO.after || world.time < room.letGo) return;           // calmFor: you let go already
    if (buddy.left > 0 && buddy.shown < LET_GO.read) return;
    room.letGo = world.time + LET_GO.again;
    lesson.told = true;                                                  // so the board does not say it, too
    xochiSays(onTouch() ? MOVES.breathe.touch : MOVES.breathe.how);
  }

  // Nobody gets stuck in here. Not at a Screen, and not at the crates before the door.
  function lastCrates(world, room, h, lesson, dt) {
    const crates = lesson || room.outside ? [] : world.boxes.filter(box => box.kind === "crate" && !box.gone && box.x > h.x && box.x < h.x + 200);
    room.waits = crates.length && Math.abs(h.vx) < 40 ? room.waits + dt : 0;
    if (room.waits < CRATES_WAIT) return;
    for (const crate of crates) breakCrate(world, crate);
    xochiSays("I'll help you with this one!");
  }

  function boardDone(world, move) { return world.gadgets.some(g => g.kind === "lesson" && g.move === move && g.done); }

  // The curtains open when you do the move. The high wall is just as polite: jump twice next to it, and it ducks.
  // So two quick taps are enough, however short they are.
  function duck(room, h, dt) {
    const { wall, wallTop } = room, near = h.x > wall.x - 170 && h.x < wall.x + wall.w + 30, twice = !h.onGround && h.jumpsLeft < TWEAKS.jumpsInAir;
    if (near && twice) wall.y = Math.min(wallTop + DUCKS, wall.y + dt * 700);
    else if (wall.y > wallTop && (h.x < wall.x - 30 || h.x > wall.x + wall.w + 30)) wall.y = Math.max(wallTop, wall.y - dt * 160);
  }

  // The mat was only a loan. Off your back it flies, and onto the last hook.
  function hangItUp(world, room, h) {
    room.hung = { at: world.time, x: h.x, y: h.y - 44, long: Math.max(0.35, Math.min(0.6, (room.hook - h.x) / 900)) };
    Sound.play("mat");
  }

  // You stand still, and one after another they get their colors. The first ones in this building.
  function wakeTheOthers(world, age) {
    for (const group of world.gadgets) {
      if (group.kind !== "crowd") continue;
      group.folks.forEach((one, i) => { if (!one.waking && age > 0.2 + i * 0.25) wakeUp(world, group, one); });
    }
  }

  // Out! Everything you have is yellow now, and the street has its own song.
  function stepOut(world, room) {
    Object.assign(room, { outside: world.time, coins: Math.min(COINS_TURN, world.coinCount), turned: 0 });
    world.music = "villita";
    Sound.music(world.music);
    Sound.play("whoosh");
  }

  // The coins hop up gray, turn once, and come down yellow.
  function drawPocket(brush, room) {
    for (let i = 0; i < room.coins; i++) {
      const part = (world.time - room.outside - i * 0.09) / 0.95;
      if (part <= 0 || part >= 1) continue;
      const side = (i / Math.max(1, room.coins - 1) - 0.5) * 150, coin = { x: hero.x + side * Math.sin(part * Math.PI), y: hero.y - 40 - Math.sin(part * Math.PI) * (104 - Math.abs(side) * 0.4) };
      drawCoin(brush, coin, world.time * 2, part < 0.4 ? GRAY_COIN : YELLOW_COIN);
    }
  }

  // It only shows one thing, and it only says one thing.
  GADGETS.chainScreen = {
    layer: "back",
    update(world, g, h, dt) {
      g.told = Math.max(0, g.told - dt);
      g.wait = Math.max(0, g.wait - dt);
      const { board } = g, { did } = world.chain, here = !board.done && h.x > board.x - 300 && h.x < board.x + 560;
      if (!here || !did || RIGHT[board.move].includes(did) || g.wait || g.times >= SCREEN.most) return;
      Object.assign(g, { told: SCREEN.long, wait: SCREEN.wait, times: g.times + 1 });
      Sound.play("bong");
    },
    draw(brush, g) {
      const top = g.y - 276;
      if (g.board.done) box(brush, g.x - 150, top + 8, 268, 32, world.boards.done);           // done? Then its name goes away, so nothing lies under Xochi's words
      drawScreenFrame(brush, g.x, top, 328, 176);
      if (!g.told) return;
      brush.beginPath();
      roundBox(brush, g.x - 158, top + 6, 316, 38, 7);
      brush.fillStyle = "#4b4c5a";
      brush.fill();
      letters(brush, SCREEN.says, g.x, top + 26, 27, "#ffffff");
    }
  };

  GADGETS.chainPlant = {
    layer: "back",
    update() {},
    draw(brush, g) {
      const { since } = world.chain, lift = calmMotion ? 0 : Math.max(0, Math.min(1, since * 8, (MOVE_LONG - since) * 6));
      drawPlant(brush, g.x, g.y, 1.15, lift);
    }
  };

  GADGETS.chainDoorIn = {
    layer: "back",
    update() {},
    draw(brush, g) {
      drawDoubleDoor(brush, g.x, g.y, 1);
      drawDoorSign(brush, g.x, g.y - 208);
    }
  };

  // Two glass doors. Through the glass you can see the street.
  function drawDoubleDoor(brush, x, y, size) {
    const wide = 62 * size, tall = 192 * size;
    inked(brush, () => polygon(brush, [x - wide - 9, y, x - wide - 9, y - tall - 9, x + wide + 9, y - tall - 9, x + wide + 9, y]), GRAY.trim, 3, SOFT_INK);
    for (const side of [-1, 1]) {
      const left = side < 0 ? x - wide : x;
      inked(brush, () => polygon(brush, [left, y, left, y - tall, left + wide, y - tall, left + wide, y]), "#8f909e", 3, SOFT_INK);
      box(brush, left + 9 * size, y - tall + 9 * size, wide - 18 * size, tall - 34 * size, "#cfe6ee");
      box(brush, left + 9 * size, y - 70 * size, wide - 18 * size, 45 * size, "#e3b48d");
      line(brush, left + 14 * size, y - 76 * size, left + wide - 16 * size, y - tall + 24 * size, 5 * size, "rgba(255, 255, 255, .6)");
      box(brush, x + side * 8 * size - 2.5 * size, y - 112 * size, 5 * size, 44 * size, "#e6e7ec");
    }
  }

  // A long row of hooks. The last one is empty: it waits for the mat on your back.
  const MATS = 8;                                                        // so many hang there already
  GADGETS.chainHooks = {
    layer: "back",
    update() {},
    draw(brush, g) {
      const room = world.chain, first = room.hook - MATS * 46, y = g.y - 186;
      const up = view.sky > HIGH_SKY ? 116 : 0;                          // on a tall phone it hangs higher, so Xochi's words never lie on it
      if (up) for (const side of [-70, 70]) line(brush, room.door - 124 + side, g.y - 330 - up, room.door - 124 + side, g.y - 366 - up, 4, SOFT_INK);
      drawDoorSign(brush, room.door - 124, g.y - 208 - up);
      drawRail(brush, first - 26, room.hook + 26, y);
      for (let i = 0; i < MATS; i++) { drawHook(brush, first + i * 46, y); drawHanging(brush, first + i * 46, y + 3); }
      drawHook(brush, room.hook, y);
      if (!room.hung) return;
      const { at, x, long } = room.hung, since = world.time - at, part = Math.min(1, since / long), after = since - long;
      const swing = after < 0 || calmMotion ? 0 : Math.sin(after * 9) * 0.4 * Math.exp(-after * 2.4);
      brush.save();
      brush.translate(x + (room.hook - x) * part, room.hung.y - 30 + (y + 33 - room.hung.y) * part - Math.sin(part * Math.PI) * 46);
      brush.rotate(swing + (1 - part) * -7);
      drawHanging(brush, 0, 0);
      brush.restore();
    }
  };

  // The wall of the building, seen from the side. The way out is open.
  GADGETS.chainDoorOut = {
    layer: "back",
    update() {},
    draw(brush, g) {
      const top = view.y - view.sky - 40, low = g.y - 204;
      box(brush, g.x - 15, top, 17, low - top, GRAY.trim);
      box(brush, g.x + 2, top, 15, low - top, "#c4614a");
      for (let y = low - 16; y > top; y -= 16) box(brush, g.x + 2, y, 15, 2, "#9c4637");
      line(brush, g.x - 15, top, g.x - 15, low, 3, SOFT_INK);
      line(brush, g.x + 17, top, g.x + 17, low, 3, INK);
      inked(brush, () => roundBox(brush, g.x - 21, low - 2, 44, 12, 3), "#e6e7ec", 3, INK);
      inked(brush, () => polygon(brush, [g.x + 17, low + 10, g.x + 62, low + 24, g.x + 62, g.y + 2, g.x + 17, g.y + 2]), "#9b9ca9", 3, INK);      // the door itself
      brush.beginPath();
      polygon(brush, [g.x + 25, low + 24, g.x + 54, low + 33, g.x + 54, g.y - 34, g.x + 25, g.y - 30]);
      brush.fillStyle = "#d5eef2";
      brush.fill();
    }
  };

  // The ground outside. It lies on top of the gray one.
  GADGETS.chainStreet = {
    update(world, g, h) { g.x = Math.max(world.chain.door, h.x); },
    draw(brush) {
      const from = Math.max(world.chain.door + 2, view.x - 60), to = Math.min(world.length, view.x + view.w + 60), points = [];
      if (from >= to) return;
      for (let x = from; x < to; x += 16) points.push({ x, y: groundAt(world, x) });
      points.push({ x: to, y: groundAt(world, to - 0.01) });
      Art.ground(brush, points, view.y + view.h + view.soil + 60, "villita");
    }
  };


  // ==========================================================
  //  7. THE FRONT OF THE ROOM
  //  The same gray room, but now the row looks at her. And it copies YOU.
  // ==========================================================

  // The class, and the one who hears it. Gray at first, and with every step more of her own colors.
  const CLASS = Array.from({ length: 13 }, (_, i) => grayPerson(i * 5 + 1, i === 8 ? "wheels" : "shoes"));
  const LISTENER = [0, 0.25, 0.5, 0.75, 1].map(part => {
    const own = { ...People.make(5123, "yoga", "shoes"), hairdo: "curls", hair: "#3a221c", skin: "#9a5f38", top: "#d9567a", bottom: "#2f2a3a", cut: "pants", shoes: "", socks: YELLOW, size: 1 }, dull = grayPerson(5123);
    const now = { ...own, colors: {} };
    for (const name of ["skin", "hair"]) now[name] = mix(mix(own[name], "#9b9caa", 0.76), own[name], part);
    for (const name of ["top", "bottom"]) now[name] = mix(dull[name], own[name], part);
    return now;
  });
  const LISTENER_GRAY = { ...LISTENER[0], socks: GRAY.sock, colors: {} };
  const HER_MAT = "#f2b134";
  const MOST = 14;                                                       // more people than this make a small phone slow

  const CARD = 3;                                                        // the beat with her real sentence
  const soft = part => { const now = Math.max(0, Math.min(1, part)); return now * now * (3 - 2 * now); };

  addRoom("chainFront", {
    chapter: "chain", name: "The front of the room", music: "gray", place: "gray", quiet: true,
    start: () => ({ heard: 0, over: 0, aside: 0, steps: 0, moved: 0, back: 0 }),
    beats: [
      { start: watchThem, hand: "move", move: "any", times: 99, showAfter: 2.5, patience: 14, say: HER.engineer, each: theyCopy },
      { hand: "breathe", breaths: 1, say: "In, and out. Class is over." },
      { start(room) { room.moved("stand"); }, say: HER.sameWords, seconds: SHORT },
      { quote: HER.said.A, note: HER.notes.immigrant, seconds: CARD_LONG },
      // Her socks turn yellow. Touch her, and she comes to you.
      { start(room) { room.laterInRoom(0.5, wakeSocks); }, hand: "tap", spots: whoHeard, patience: 5, showAfter: 2, done: wakeSocks, say: "I wasn't awake yet. But I heard that." },
      // No tap can skip this one: everybody should see that somebody stays.
      { start: classIsOver, say: HER.dreamer, seconds: END.hola + 0.3, slow: true },
      // In the gray room nobody said hola. She does. Touch her hand, and you say it back.
      { hand: "tap", spots: herHand, sound: "join", patience: 6, showAfter: 1.5, done: holaBack, say: HER.dreamer, note: HER.notes.dreamer },
      { say: HER.dreamer, note: HER.notes.dreamer, seconds: SIT + 3 }
    ],
    step(room, dt) { stepAside(room, dt); everybodyDid(room); },
    draw: drawFront
  });

  function watchThem(room) {
    room.later(SAY_HOW, () => { if (!room.count && onTouch()) room.say("Tap, flick or pull down."); });
  }

  // Row by row, a bit later each time. You can hear it, too.
  function theyCopy(room) {
    room.my.moved = room.time;
    for (let row = 0; row < 3; row++) room.laterInRoom((row + 0.4) * COPY_LATER, () => Sound.play("join"));
    room.laterInRoom(1.5, standAgain);
  }
  // Enough moves, and also the last row did the last one? Then we breathe. (Very busy thumbs do not have to wait for that.)
  function everybodyDid(room) {
    if (room.beatNow || room.count < YOUR_MOVES || room.beatTime < HER_LINE) return;
    if (room.time - room.my.moved > COPIED || room.count > YOUR_MOVES * 2) room.done();
  }
  function standAgain(room) { if (room.you.pose !== "breathe" && room.time - room.you.since > 1.4) room.moved("stand"); }
  function wakeSocks(room) { if (room.my.heard) return; room.my.heard = room.time; Sound.play("lantern"); }
  function classIsOver(room) { room.my.over = room.time; room.laterInRoom(END.arrive, () => Sound.play("mat")); }
  function holaBack(room) { if (!room.my.back) room.my.back = room.time; }

  // ---------- what you can touch ----------

  function whoHeard(room) {
    if (!room.my.heard || room.time < room.my.heard + 0.3) return [];
    const seats = seatsIn(room, frontPlaces(room.box)), { x, y, size } = seats[listenerIn(room, seats)];
    return [{ id: "her", x, y: y - 47 * size, size: 58 * size }];
  }
  function herHand(room) {
    const { you, next } = frontPlaces(room.box), close = closeness(room);
    return [{ id: "hand", x: close.x(you.x + next - 14 * you.size), y: close.y(you.y - 76 * you.size), size: 27 * you.size * close.big }];
  }

  // ---------- where everything stands ----------

  // eye: how high your eyes are. Things get smaller and smaller until they are gone, right there. The floor and the rows use it.
  // front: where the first row stands.   sizes: one number for each row, the first row first.
  function frontPlaces(box) {
    const { upright, bottom, tall, middle } = box, low = tall * view.scale < 400;                      // low: a phone held sideways
    return upright ? { floor: bottom - tall * 0.72, eye: bottom - tall * 1.06, front: bottom - tall * 0.3, sizes: [1.5, 1.125, 0.75], you: { x: middle - 40, y: bottom - tall * 0.095, size: 2.1 }, next: 184, ring: [52, 34] }
                   : { floor: bottom - tall * 0.56, eye: bottom - tall * 0.7, front: bottom - tall * 0.3, sizes: [1.5, 1.06, 0.76], you: { x: middle, y: bottom - (low ? 16 : 30), size: low ? 1.5 : 1.8 }, next: low ? 170 : 200, ring: [40, 20] };
  }

  const rowGap = ({ wide }) => Math.min(225, (wide / 2 - 160) / 1.5);     // in a wide window: from one to the next
  // Every seat: who sits there and how far away it is. In a wide window the second row stands in the gaps of the first one.
  function seatsIn({ box }, { eye, front, sizes }) {
    const { middle, wide, upright } = box, seats = [], wideGap = rowGap(box);
    sizes.forEach((size, away) => {
      const gap = upright ? Math.min(106 * size, wide / 2 - 160) : wideGap, shift = (away % 2 === 0) === upright ? 0 : 0.5, y = eye + (front - eye) * size / sizes[0];
      for (let k = 0; k < 7; k++) {
        const x = middle + (Math.ceil(k / 2 + shift) - shift) * gap * (k % 2 ? -1 : 1);
        if (Math.abs(x - middle) < wide / 2 - (away === 2 ? 104 : 40 * size)) seats.push({ x, y, size, away });
      }
    });
    return seats.slice(0, MOST);
  }

  // The one who hears it sits on the right side of you, in the first row.
  function listenerIn(room, seats) { return seats.findIndex((seat, i) => i > 0 && seat.x > room.box.middle); }

  // ---------- her card, and where it lies ----------

  // In a tall window her card lies in the middle, above everybody. In a low one it would lie on their faces. Then it lies on the left:
  // you see her, and the row beside her, and the one who hears it. Too narrow for the words? Then she walks into the next gap of the row.
  function placeForCard(room) {
    const { box, list } = room, { left, middle, upright } = box, { front, sizes } = frontPlaces(box), { note } = list[CARD], withButton = Boolean(note && note.checked !== false);
    if (upright || endOfCard(box, withButton) < front - 75 * sizes[0]) return null;
    const { needs, most, edge } = withButton ? WITH_BUTTON : CARD_BESIDE, pixels = 1 / view.scale, letters = Math.max(1, view.scale * 26 / 21);     // on a big screen the letters are bigger, so the card is, too
    const gap = rowGap(box), someone = 27 * sizes[0], from = left + edge * pixels, to = middle - gap / 2 - someone, steps = to - from < needs * letters * pixels ? gap : 0;
    return { steps, middle: (from + to + steps) / 2, wide: Math.min(most * letters * pixels, to + steps - from) };
  }
  // Where a card in the middle ends. (rooms.js draws it: two lines, two lines, one line, and maybe a button.)
  function endOfCard({ safe, top, bottom }, withButton) {
    const pixels = 1 / view.scale, letters = 2 * Math.max(21 * pixels, 26) + 2 * Math.max(17 * pixels, 21) + Math.max(17 * pixels, 19), tall = letters * 1.3 + (withButton ? 116 : 60) * pixels;
    return Math.min((top + bottom) / 2, safe + 66 * pixels + tall / 2) + tall / 2;
  }
  // rooms.js puts a card in the middle of room.box. So for this beat the box is only the place on the left. The next picture starts with the whole box again.
  function putCardBeside({ box, beatNow, my }) {
    if (beatNow === CARD && my.card) Object.assign(box, { middle: my.card.middle, wide: my.card.wide / 0.86 });
  }

  // She is on her way before the card is there, so it never lies on her.
  function stepAside(room, dt) {
    const { my, beatNow, beatTime } = room, soon = beatNow === CARD - 1 && beatTime > SHORT - WALK_ASIDE, steps = my.card ? my.card.steps : 0;
    const want = steps && (soon || beatNow === CARD) ? 1 : 0, way = want - my.aside;
    my.walks = Math.abs(way) > 0.02 ? Math.sign(way) : 0;
    my.aside += Math.max(-dt / WALK_ASIDE, Math.min(dt / WALK_ASIDE, way));
    if (steps) my.steps = steps;
  }

  // ---------- the picture ----------

  function drawFront(brush, room, t) {
    const { my, box } = room, places = frontPlaces(box), { you } = places, seats = seatsIn(room, places), over = my.over ? room.time - my.over : -1;
    const listener = listenerIn(room, seats), her = { ...you, x: you.x + my.steps * soft(my.aside) };
    my.card = placeForCard(room);
    brush.save();
    leanCloser(brush, closeness(room));
    room.painted(brush, "gray room", (pen, all) => paintFront(pen, all, places, false));
    if (room.beatNow >= CARD) {                                          // painted early, so that nothing stops later
      brush.globalAlpha = soft((over - END.go) / 4);
      room.painted(brush, "her street outside", (pen, all) => paintFront(pen, all, places, true));
      brush.globalAlpha = 1;
    }
    seats.map((seat, i) => ({ ...seat, i, who: i === listener ? null : CLASS[(i > listener ? i - 1 : i) % CLASS.length] })).sort((a, b) => a.y - b.y).forEach(seat => {
      if (seat.who) drawClassmate(brush, room, seat, t, over); else if (over < 0) drawListener(brush, room, seat, t);
    });
    const sits = my.back ? room.time - my.back - SIT : -1;               // hola! And then they sit down together
    if (over >= 0) drawStaying(brush, seats[listener], her, places.next, t, over, sits - 0.2);
    drawTeacher(brush, room, her, places.ring, t, sits);
    brush.restore();
    putCardBeside(room);
  }

  // When only the two of them are left, the picture leans in. In a wide window only a bit, so that you still see her street.
  // x and y tell where a place in the room is in the picture now.
  function closeness({ box, my, time }) {
    const { you, next } = frontPlaces(box), { middle, right, bottom, upright } = box, over = my.over ? time - my.over : -1, between = you.x + next / 2;
    const part = calmMotion ? 0 : soft((over - END.go - 0.4) / 2.8), big = 1 + (upright ? 0.38 : 0.2) * part;
    const centre = Math.max(between + (middle - between) * part, right - (right - between) * big);         // the room always reaches the right edge
    return { big, x: x => centre + (x - between) * big, y: y => bottom - (bottom - y) * big };
  }
  function leanCloser(brush, { big, x, y }) {
    brush.translate(x(0), y(0));
    brush.scale(big, big);
  }

  // What this seat does now: your move, a bit later.
  function copyIn(room, seat) {
    const { pose, ring } = copyWave(room, seat.away, COPY_LATER), { before } = room.you;
    return { pose, more: { size: seat.size, flip: seat.x > frontPlaces(room.box).you.x, face: pose === "breathe" ? "closed" : "", from: ring && before ? before.pose : "", blend: Math.min(1, ring * 4), air: "#b6b7c2", howMuchAir: seat.away * 0.13 } };
  }

  // At the end they roll up their mats and walk home, the ones at the sides first. Some of them wave.
  function drawClassmate(brush, room, seat, t, over) {
    const { middle, wide } = room.box, side = seat.x < middle || (seat.x === middle && seat.i % 2) ? -1 : 1;
    const mine = over - (1 - Math.abs(seat.x - middle) / (wide / 2)) * 0.6 - seat.away * 0.2, rolled = soft((mine - END.roll) / 0.8), walked = Math.max(0, mine - END.go);
    const x = seat.x + side * walked * Math.max(175, wide * 0.18), { pose, more } = copyIn(room, seat), waves = seat.i % 3 === 1;
    if (x < -70 || x > wide + 70) return;
    if (rolled < 1) drawUnrolling(brush, seat.x, seat.y, seat.size, 1 - rolled, GRAY.mat);
    if (walked) drawGray(brush, seat.who, "walk", x, seat.y, t * 1.5 + seat.i, { size: seat.size, flip: side < 0, ...(waves && { hand: [21 + Math.sin(t * 9) * 5, -86] }) });
    if (walked) drawRoll(brush, x - side * 7 * seat.size, seat.y - 40 * seat.size, seat.size * 0.66, Math.PI / 2 - side * 0.2);
    else drawGray(brush, seat.who, over < 0 ? pose : rolled > 0 && rolled < 1 ? "foldDown" : "stand", seat.x, seat.y, t, more);
  }

  // One of them hears it. First only her socks do.
  function drawListener(brush, room, seat, t) {
    const { heard } = room.my, since = heard ? room.time - heard : 0, hop = heard && !calmMotion ? Math.max(0, Math.sin(Math.min(1, since * 2.2) * Math.PI)) * 9 : 0, { pose, more } = copyIn(room, seat);
    People.mat(brush, seat.x, seat.y, seat.size, GRAY.mat);
    if (heard) glow(brush, seat.x, seat.y - 6, 62 * seat.size, "255, 214, 90", Math.min(0.8, since));
    drawGray(brush, heard ? LISTENER[0] : LISTENER_GRAY, pose, seat.x, seat.y - hop, t, { ...more, smiles: since > 0.4 });
  }

  // She rolls up, comes over, and rolls her mat out again. Right next to yours.
  function drawStaying(brush, seat, you, next, t, over, sits) {
    const way = (over - END.go) / (END.arrive - END.go), part = soft(way), rolled = soft((over - END.roll) / 0.8), out = soft((over - END.arrive) / (END.out - END.arrive)), walks = way > 0 && way < 1;
    const x = seat.x + (you.x + next - seat.x) * part, y = seat.y + (you.y - seat.y) * part, size = seat.size + (you.size - seat.size) * part, look = LISTENER[Math.min(4, Math.floor(part * 5))];
    const pose = walks ? "walk" : sits > 0 ? "sit" : over > END.hola ? "wave" : (rolled > 0 && way < 0) || (way >= 1 && out < 1) ? "foldDown" : "stand";
    if (out) glow(brush, you.x + next / 2, you.y - 40, 260 * you.size / 2, "255, 226, 150", 0.55 * out);
    if (rolled < 1) drawUnrolling(brush, seat.x, seat.y, seat.size, 1 - rolled, GRAY.mat);
    if (out) drawUnrolling(brush, x, y + 5, size, out, HER_MAT);
    drawGray(brush, look, pose, x, y, walks ? t * 1.5 : t, { size, smiles: true, flip: !walks || you.x + next < seat.x, from: sits > 0 ? "wave" : "", blend: Math.min(1, sits * 3) });
    if (walks) drawRoll(brush, x + (you.x + next < seat.x ? 7 : -7) * size, y - 40 * size, size * 0.66, Math.PI / 2, mix(GRAY.mat, HER_MAT, part));
  }

  // part: 0 is a roll, 1 is a flat mat.
  function drawUnrolling(brush, x, y, size, part, color) {
    if (part <= 0) return;
    brush.save();
    brush.beginPath();
    brush.rect(x - 46 * size, y - 20 * size, 92 * size * part, 40 * size);
    brush.clip();
    People.mat(brush, x, y, size, color);
    brush.restore();
    if (part < 1) drawRoll(brush, x - 44 * size + 88 * size * part, y - 3 * size, size * 0.6, 0.2, color);
  }

  // She stands at the front. There is something small and warm in her pocket.
  function drawTeacher(brush, room, you, [small, grows], t, sits) {
    const { beat, my } = room, breathing = beat && beat.hand === "breathe", air = breathing ? roomBreath(room) : 0, { before, since } = room.you;
    const pose = my.walks ? "walk" : sits > 0 ? "sit" : my.back ? "wave" : room.you.pose;
    const from = sits > 0 ? "wave" : my.back ? "stand" : before ? before.pose : "", blend = sits > 0 ? sits * 3 : my.back ? (room.time - my.back) * 5 : (room.time - since) * 6;
    if (breathing) {
      const reach = you.size * (small + air * grows), y = you.y - 50 * you.size;
      glow(brush, you.x, y, reach * 1.8, "255, 236, 180", 0.35 + air * 0.4);
      drawRing(brush, you.x, y, reach, 1, CREAM);
    }
    People.mat(brush, you.x, you.y + 5, you.size, matColor("you"));
    drawHer(brush, pose, you.x, you.y, you.size * (1 + air * 0.025), t, { flip: my.walks < 0, from, blend: Math.min(1, blend), glows: my.heard ? 1 : 0.4 });
  }

  // ---------- her ----------

  // Margarita, with a pocket. In a deep fold you can not see it.
  const POCKET = { stand: [5, -31], wave: [4, -31], handOut: [5, -31], reachUp: [3, -35], turnOut: [3, -31], breathe: [1, -30], sit: [1, -30] };
  function drawHer(brush, pose, x, y, size, t, more = {}) {
    const place = POCKET[pose];
    drawPerson(brush, "you", pose, x, y, t, { ...more, size });
    if (place && !(more.blend < 1)) drawPocketSeed(brush, x + place[0] * size, y + place[1] * size, size * 0.62, t, more.glows);
  }

  // ---------- the room, painted once ----------
  // The long window, the floor, the plant, and her laptop bag. clear: true is the same room with the real colors of the street outside.

  function paintFront(pen, room, { floor, eye }, clear) {
    const { left, right, top, wide, bottom, middle, upright } = room, high = floor - top, deep = bottom - floor, glass = Math.min(110, high * 0.36), glassTop = floor - Math.min(196, high * 0.62) - (upright ? 0 : 6);
    const along = (x, y) => middle + (x - middle) * (y - eye) / (floor - eye);                         // where a line on the floor goes, on its way to you
    box(pen, left, top, wide, high, GRAY.wall);
    box(pen, left, top, wide, Math.max(0, glassTop - 40 - top), "#a7a8b4");
    box(pen, left, glassTop - 44, wide, 7, GRAY.trim);
    for (let x = middle % 200 - 200; x < right; x += 200) box(pen, x + 50, glassTop - 52, 100, 8, "#f4f5f8");
    paintLongWindow(pen, left, right, glassTop, glass, 170, clear ? 0 : 0.4);
    box(pen, left, floor - 46, wide, 46, GRAY.low);
    box(pen, left, floor - 48, wide, 3, GRAY.dark);
    box(pen, left, floor - 7, wide, 7, GRAY.trim);
    box(pen, left, floor, wide, deep, "#b6b7c2");
    pen.save();
    pen.beginPath();
    pen.rect(left, floor, wide, deep);
    pen.clip();
    const light = pen.createLinearGradient(0, floor, 0, floor + deep * (clear ? 1 : 0.66)), color = clear ? "255, 220, 134" : "255, 255, 255";
    for (const [at, strong] of clear ? [[0, 0.62], [0.55, 0.5], [1, 0.16]] : [[0, 0.24], [1, 0]]) light.addColorStop(at, "rgba(" + color + ", " + strong + ")");
    for (let x = left; x < right; x += 170) {                            // light falls in, one piece for each piece of glass
      const [y1, y2] = [floor + deep * 0.02, floor + deep * (clear ? 1 : 0.66)];
      pen.beginPath();
      polygon(pen, [x + 12, y1, x + 158, y1, along(x + 150, y2), y2, along(x + 20, y2), y2]);
      pen.fillStyle = light;
      pen.fill();
    }
    for (let k = -14; k <= 14; k++) line(pen, middle + k * 72, floor, along(middle + k * 72, bottom), bottom, 2, "#a4a5b2");
    for (let far = 1; far > 0.1; far -= 0.12) box(pen, left, eye + (floor - eye) / far, wide, 1.4 + (1 - far) * 2, "#a4a5b2");
    pen.restore();
    for (const [x, long] of [[left + 50, 40], [right - 58, 46]]) { pen.beginPath(); oval(pen, x, floor + 13, long, 7); pen.fillStyle = "rgba(60, 58, 78, .22)"; pen.fill(); }
    drawPlant(pen, left + 46, floor + 14, 1.1);
    drawBag(pen, right - 62, floor + 14, 1.15);
  }

  // Her laptop bag leans on the wall. It is the only thing in here that is not gray.
  function drawBag(brush, x, y, size) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(0.14);
    brush.scale(size, size);
    brush.lineJoin = "round";
    brush.beginPath();
    brush.arc(0, -40, 13, Math.PI, 0);
    brush.lineWidth = 8;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.lineWidth = 3.4;
    brush.strokeStyle = "#e4572e";
    brush.stroke();
    toy(brush, () => roundBox(brush, -31, -41, 62, 41, 7), "#17706a", 3, INK, () => { box(brush, -31, -41, 62, 13, "#1f8f86"); box(brush, -31, -8, 62, 8, "#0f5a55"); });
    inked(brush, () => roundBox(brush, -6, -33, 12, 9, 2), YELLOW, 2.4, INK);
    brush.restore();
  }


  // ==========================================================
  //  8. THE PICTURES ON THE PAGES
  // ==========================================================

  // Page 1: a big gray house with a gray plant on each side of the door.
  function drawFrontDoor(brush, wide, tall, t) {
    const middle = wide / 2, floor = tall - 24;
    box(brush, 0, 0, wide, floor, "#aeb0bc");
    for (let y = 8; y < floor; y += 22) box(brush, 0, y, wide, 1.4, "#9d9fac");
    for (const x of [middle - 150, middle - 104, middle + 104, middle + 150]) {                      // the same window, four times
      inked(brush, () => roundBox(brush, x - 17, 22, 34, 58, 2), "#c9ccd6", 2, SOFT_INK);
      box(brush, x - 1, 22, 2, 58, SOFT_INK);
    }
    drawDoubleDoor(brush, middle, floor, 0.42);
    drawDoorSign(brush, middle, floor - 85, 0.39);
    for (const side of [-1, 1]) drawPlant(brush, middle + side * 62, floor + 2, 0.72, calmMotion ? 0 : 0.12 + Math.sin(t * 1.4) * 0.12);
    drawHer(brush, "stand", middle - 114, floor + 8, 0.84, t);
  }

  // Page 2: the Screen shows it, the row does it, and somebody at the end is a bit late.
  const LESSON = ["turnOut", "reachUp", "foldDown"], LATE = 0.9;
  function lessonAt(t) { const now = Math.floor(t / CHIME); return { pose: LESSON[(now + 3) % 3], more: { from: LESSON[(now + 2) % 3], blend: Math.min(1, (t - now * CHIME) * 5) } }; }
  function drawFirstClass(brush, wide, tall, t) {
    const middle = wide / 2, floor = tall - 24, same = lessonAt(t), late = lessonAt(t - LATE);
    drawScreenFrame(brush, middle + 20, 14, 92, 54);
    box(brush, middle + 20 - 45, 15, 90, 52, "#ededf2");
    drawGray(brush, PAGE_ROW[0], same.pose, middle + 20, 63, t, { ...same.more, size: 0.5 });
    for (let i = 0; i < 5; i++) {
      const x = middle - 172 + i * 55;
      People.mat(brush, x, floor - 2, 0.8, GRAY.mat);
      drawGray(brush, PAGE_ROW[i], same.pose, x, floor - 2, 0.5, { ...same.more, size: 0.8 });
    }
    People.mat(brush, middle + 126, floor + 5, 0.95, GRAY.mat);
    drawHer(brush, late.pose, middle + 126, floor + 4, 0.84, t, late.more);
  }
  const PAGE_ROW = [1, 6, 11, 16, 21].map(number => grayPerson(number));

  // After the bell: a small card. The office is the one from the opening, and now its door is open.
  function drawSmallCard(brush, wide, tall, t) {
    const middle = wide / 2, foot = tall - 54, door = { x: middle + 78, top: 18, wide: 76 }, end = door.x + door.wide, her = { x: middle - 46, y: tall - 16, size: 1.36 };
    box(brush, 0, 0, wide, foot, "#b7b1bf");
    for (let x = middle % 52 - 52; x < wide; x += 52) line(brush, x, 0, x, foot, 2, "#a69fb0");
    box(brush, 0, foot - 8, wide, 8, "#8f889b");
    box(brush, 0, foot, wide, tall - foot, "#9a92a4");
    line(brush, 0, foot, wide, foot, 2.4, INK);
    inked(brush, () => roundBox(brush, door.x - 10, door.top - 10, door.wide + 20, foot - door.top + 10, 4), "#5f5b74", 3, INK);
    box(brush, door.x, door.top, door.wide, foot - door.top, "#ffe6a6");                             // warm light, two windows and a desk
    for (const x of [10, 42]) box(brush, door.x + x, door.top + 12, 22, 32, "#fffaea");
    box(brush, door.x, foot - 24, door.wide, 24, "#ffcf70");
    box(brush, door.x + 34, foot - 42, 42, 5, "#e0a04c");
    box(brush, door.x + 40, foot - 42, 4, 24, "#e0a04c");
    inked(brush, () => polygon(brush, [end, door.top, end + 30, door.top + 8, end + 30, foot + 16, end, foot]), "#7b7791", 3, INK);      // the door is wide open
    oval2(brush, end + 23, foot - 40, 3, "#c4c1d2");
    brush.beginPath();
    polygon(brush, [door.x, foot, end, foot, end - 40, tall, door.x - 150, tall]);
    brush.fillStyle = "rgba(255, 230, 160, .7)";
    brush.fill();
    glow(brush, door.x + 30, foot - 50, 150, "255, 240, 190", 0.75);
    drawBag(brush, her.x - 78, tall - 18, 0.72);
    drawHer(brush, "handOut", her.x, her.y, her.size, t);
    const hand = handSpot("you", "handOut", her.x, her.y, { size: her.size });
    drawWorkCard(brush, hand.x + 12, hand.y - 20 + (calmMotion ? 0 : Math.sin(t * 2.2) * 0.8), 1);
  }
  function oval2(brush, x, y, size, color) { inked(brush, () => oval(brush, x, y, size, size), color, 2, INK); }

  function drawWorkCard(brush, x, y, size) {
    glow(brush, x, y, 46 * size, "255, 250, 220", 0.8);
    brush.save();
    brush.translate(x, y);
    brush.rotate(0.06);
    brush.scale(size, size);
    inked(brush, () => roundBox(brush, -26, -17, 52, 34, 4), CREAM, 2.6, INK);
    box(brush, -26 + 1.5, -15.5, 49, 7, "#17706a");
    inked(brush, () => roundBox(brush, -20, -5, 14, 16, 2), "#f3c9a6", 1.6, INK);
    brush.beginPath();
    circle(brush, -13, 1, 3.6);
    brush.fillStyle = "#6d4326";
    brush.fill();
    for (const y of [-3, 2, 7]) box(brush, 0, y, y === 7 ? 12 : 19, 2, "#8a7c8e");
    brush.restore();
  }

  // The small picture on the string of lamps: gray socks, gray socks, yellow socks.
  function drawSmallPicture(brush, wide, tall) {
    const size = Math.min(tall / 46, wide / 94), floor = tall * 0.76, gap = wide / 3;      // a lamp is round, so the yellow socks stand in the middle
    box(brush, 0, 0, wide, tall, GRAY.wall);
    box(brush, 0, floor - 4 * size, wide, tall, GRAY.floor);
    for (let i = 0; i < 3; i++) {
      const x = gap * (i + 0.5);
      for (const foot of [-7.4, 6.6]) {
        line(brush, x + foot * size, -5, x + foot * size, floor - 8 * size, 9 * size, GRAY.legs);
        drawSock(brush, x + foot * size, floor, size, i === 1 ? YELLOW : GRAY.sock, { ink: i === 1 ? INK : SOCK_INK });
      }
    }
  }
})();
