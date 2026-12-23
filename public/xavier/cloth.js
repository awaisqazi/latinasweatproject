// ============================================================
//  CLOTH: the LSP clothes
//
//  Real shirts, a hoodie, leggings and joggers of the Latina
//  Sweat Project, painted for the person you made. First comes
//  one line for each piece. Then: how it looks on you, how it
//  looks on a hanger, and the clothes rail in My room.
//
//  Try this: change a color, a price, or what Xochi says.
//  Clothes are only for fun. They never make anybody stronger.
//
//  A piece has a name of one or two words: "tank", "lsp waffle", "leggings ivory". One word means the first kind.
//  Only the shirt with a state can have three: "state Nuevo León".
//
//  For the other files:
//    Cloth.pieces()                          the pieces that are in the game right now, in the order of the page
//    Cloth.of("lsp waffle")                  a shirt or a pair of pants for Me.planFor, or null when there is no such piece
//    Cloth.dress(hero, { top: "lsp waffle", bottom: "leggings" })
//                                            a copy of a person you made, in these clothes. Same id. A hero without a look comes back as they are.
//                                            It takes a moment, so keep the copy. copy.pages are the pictures that only this copy has:
//                                            when nobody needs the copy any more, make each of them small (width = height = 0)
//    Cloth.hang(b, "tank")                   on a hanger. 0, 0 is the middle of the hanger. 130 wide, from 34 above to 118 below
//    Cloth.hanger(b)                         only the wooden hanger
//    Cloth.rail(b, ["lsp", "tank"], 95)      the clothes rail. 0, 0 is the floor between its feet. 95 is how wide it is
//    Cloth.box(b, open)                      the box with the red pieces. 0, 0 is the floor under it. open goes from 0 to 1
//    Cloth.waffle(b, x, y, wide, tall, big)  the small soft squares of waffle cloth. big is how big one square is
//    Cloth.KIND_NAMES                        what a kind is called, for people who can not see it
// ============================================================

// ---------- the pieces ----------

const RED_BOX = true;                 // the hoodie, the shirt with a state, the tee and the joggers. false: no box ever comes
const STATE_SHIRT = true;             // the red shirt with the name of a state. false: it is not in the box

// The names that are on the real shirts, in the order of the real ones. You pick one yourself, or none. The game never asks where you are from.
const STATES = ["Durango", "Guerrero", "Michoacán", "Nuevo León", "Jalisco", "Aguascalientes"];

// kinds: the color of the cloth.   edge: collar, cuffs and seams.   catches: the color that people around you catch. Brighter than the cloth!
// comes: how you get it.   price: in coins from the game.   says: Xochi, when you put it on.   hint: Xochi, when it is not yours yet.
// picked, unpicked: Xochi, when a name goes on the shirt, and when it comes off again.
const PIECES = [
  { id: "lsp", part: "top", name: "Green LSP shirt", comes: "rail",
    kinds: { plain: "#535546", waffle: "#494f3d" }, edge: { plain: "#41433a", waffle: "#3a3f31" }, catches: { plain: "#7f8a52", waffle: "#6f8048" },
    says: "The Latina Sweat Project. That's a lot of letters!", kindSays: { waffle: "So soft!" } },
  { id: "leggings", part: "bottom", name: "Leggings", price: 60, asks: "Take them?", thanks: "They're yours!",
    kinds: { olive: "#5b6059", espresso: "#463c3c", ivory: "#e1e0de" }, edge: { olive: "#454a44", espresso: "#2f2728", ivory: "#b7b4b0" },
    says: "For stretching." },
  { id: "xlong", part: "top", name: "Shirt with the X", comes: "everybody", hint: "Wake up everybody in one place!",
    kinds: { dark: "#373334" }, edge: { dark: "#252122" }, catches: { dark: "#4a4358" },
    says: "See the X? That's me!" },
  { id: "tank", part: "top", name: "Latina Sweat tank top", comes: "sweatfest", hint: "Ring the bell at Sweat Fest!",
    kinds: { cream: "#e0d9d1" }, edge: { cream: "#c4b9ac" }, catches: { cream: "#e0d9d1" },
    says: "For dancing. You'll need it." },
  { id: "hoodie", part: "top", name: "Red hoodie, Mexican Made", comes: "box", box: true,
    kinds: { red: "#8f1620" }, edge: { red: "#650e17" }, catches: { red: "#b8232e" },
    says: "¡Qué padre!" },
  { id: "state", part: "top", name: "Red shirt with a state", comes: "box", box: true, state: true,        // "noName" has only the X. Nobody else picks a name for you
    kinds: { noName: "#9e2630", ...Object.fromEntries(STATES.map(name => [name, "#9e2630"])) }, edge: { noName: "#741a22" }, catches: { noName: "#b8303b" },
    says: "Which one do you like?", picked: "That looks good on you!", unpicked: "See the X? That's me!" },
  { id: "tee", part: "top", name: "Tee, Mexican Made", price: 90, asks: "Take it?", thanks: "It's yours!", box: true,
    kinds: { cream: "#e6ddd4", red: "#9f2326" }, edge: { cream: "#cabeb1", red: "#75171b" }, catches: { cream: "#e6ddd4", red: "#c0303b" },
    says: "One for every day." },
  { id: "joggers", part: "bottom", name: "Green joggers", price: 120, asks: "Take them?", thanks: "They're yours!", box: true,
    kinds: { green: "#4b4f41" }, edge: { green: "#31342a" },
    says: "Pockets! Finally." }
];

const Cloth = (() => {
  const kit = HeroKit, { INK, dark, light, oval, roundBox, zigzag, fill, stroke, bend, toy, shadeSide } = kit, { partOf } = Me;

  const CREAM = "#f4eee6", BROWN = "#4a3b30", NIGHT = "#2b2422";                 // the colors of the words
  const WOOD = "#e9c48c", STEEL = "#c9ccd8", BOX = "#cf9254", RED = "#9f2326";
  const LETTERS = '"Avenir Next", "Century Gothic", Futura, "Trebuchet MS", sans-serif';
  const KIND_NAMES = { plain: "Smooth", waffle: "Waffle", olive: "Green", espresso: "Brown", ivory: "Ivory", cream: "Cream", red: "Red" };

  // ---------- where the words stand ----------
  // The same words as on the real ones, and not one more.
  // you:    the lines on a person, as big as they fit.   between: from here down to there on the page of a hero.
  //         A person is small, so the words need more lines than in real life.
  // waves:  the lines when somebody has long waves. The hair hangs over one side, so there is less room. More lines, and the letters stay big.
  // hanger: [words, how far down, how wide]. On a hanger they are small and in one line, like in real life.
  // onHanger: a state has the same two lines on a hanger, from here down to there. So you can read the name on a small tile.
  // places: for people who have less room there, or for long words: [from the left, to the right, from the top, to the bottom].
  //         "Aguascalientes" is so long that a state takes all the room there is. On wheels your arms are closer.
  //         With long waves the words are lower, where the hair ends. A state on wheels has no room down there.
  // slant:  the letters lean, like on the real ones.   mark: the X, how far right, how far down, how wide
  // like:   the letters never get bigger than for this name. So a short name is not louder than a long one, like on the real shirts
  const PROJECT = "The Latina Sweat Project";
  const TEE_PLACES = { standsWaves: [183, 227, 243, 262], sitsWaves: [182, 217, 239, 255] };
  const PRINTS = {
    lsp:    { you: ["The Latina", "Sweat", "Project"], waves: ["The", "Latina", "Sweat", "Project"], between: [218, 257], hanger: [[PROJECT, 42, 60]], ink: CREAM },
    xlong:  { mark: [207, 229, 22], hangerMark: [15, 34, 12], ink: CREAM },
    tank:   { you: ["Latina", "Sweat."], between: [228, 262], hanger: [["Latina Sweat.", 59, 58]], slant: true, ink: BROWN },
    hoodie: { you: ["Mexican", "Made."], between: [219, 249], hanger: [["Mexican Made.", 42, 54], [PROJECT, 50, 58]], slant: true, ink: CREAM, places: { standsWaves: [187, 226, 228, 252] } },
    tee:    { you: ["Mexican", "Made."], between: [217, 251], hanger: [["Mexican Made.", 40, 54], [PROJECT, 48, 58]], slant: true, ink: NIGHT, places: TEE_PLACES },
    teeRed: { you: ["Mexican", "Made."], between: [217, 251], hanger: [["Mexican Made.", 41, 54]], slant: true, ink: CREAM, places: TEE_PLACES },
    state:  { you: ["?", "Made."], like: "Michoacán", onHanger: [33, 62], slant: true, ink: CREAM,
              places: { stands: [170, 225, 217, 251], sits: [170, 217, 217, 251], standsWaves: [180, 225, 245, 263], sitsWaves: [181, 217, 217, 251] } }
  };
  const ROOM = [170, 218], BESIDE_WAVES = [189, 219];     // from here to there you can always see the shirt, also when the hair swings and the arms move
  const BESIDE_SLEEVE = [170, 213];                       // a tee on wheels: the wide sleeve hangs right next to the words
  const HIGH = 0.72, APART = 1.1;     // how high a big letter is, and how far one line is from the next. 1 is the size of the letters

  const pieces = () => PIECES.filter(piece => (RED_BOX || !piece.box) && (STATE_SHIRT || !piece.state));

  // "lsp waffle" is { piece, kind: "waffle", color, edge }. Null when there is no such piece.
  function read(words) {
    const [id, ...rest] = String(words || "").split(" "), piece = PIECES.find(one => one.id === id);
    if (!piece) return null;
    const first = Object.keys(piece.kinds)[0], asked = rest.join(" "), kind = piece.kinds[asked] ? asked : first;
    return { piece, kind, color: piece.kinds[kind], edge: piece.edge[kind] || piece.edge[first] };
  }

  // Which words are on it? A red tee has one line less, and a state is a kind.
  function printOf({ piece, kind }) {
    const print = PRINTS[piece.id === "tee" && kind === "red" ? "teeRed" : piece.id] || {};
    if (!piece.state) return print;
    return kind === "noName" ? {} : { ...print, you: print.you.map(words => words.replace("?", kind)) };
  }


  // ==========================================================
  //  BRUSHES FOR CLOTH
  // ==========================================================

  let left = false;                   // true while we paint the picture for looking left (sideOf in puppet.js). Words are painted backwards then
  let sits = false;                   // true while we paint somebody on wheels

  const font = (size, slant) => (slant ? "italic " : "") + "600 " + size + "px " + LETTERS;

  // How big can the letters be, so that the longest line is just as wide as it may be? Every phone has other letters, so we measure.
  function sizeFor(b, lines, wide, slant) {
    b.font = font(100, slant);
    return 100 * wide / Math.max(...lines.map(words => b.measureText(words).width));
  }

  function say(b, words, x, y, size, ink, slant) {
    b.save();
    b.translate(x, y);
    if (left) b.scale(-1, 1);
    b.font = font(size, slant);
    b.textAlign = "center";
    b.textBaseline = "alphabetic";
    b.fillStyle = kit.tone(ink);
    b.fillText(words, 0, 0);
    b.restore();
  }

  // The X of the logo in one color, like a patch. The corners are measured on the real logo, 480 wide.
  const X_SHAPE = [0, 0, 182, 0, 217, 60, 240, 20, 265, 60, 305, 0, 479, 0, 367, 157, 372, 268, 472, 407, 290, 407, 240, 330, 193, 407, 10, 407, 110, 268, 110, 157];
  function patchX(b, x, y, wide, color, cloth) {
    b.save();
    b.translate(x, y);
    b.scale(wide / 480, wide / 480);
    b.translate(-240, -205);
    fill(b, color, () => { zigzag(b, X_SHAPE); b.closePath(); });
    fill(b, color, () => { oval(b, 128, 211, 56); oval(b, 354, 211, 56); });
    fill(b, cloth, () => oval(b, 241, 213, 78));
    fill(b, color, () => { b.arc(241, 222, 62, 0, Math.PI); b.closePath(); });      // the smile
    b.restore();
  }

  // Waffle cloth: many small squares. big is how big one square is.
  const DENT = "rgba(0, 0, 0, 0.12)";                         // very soft: it is only how the cloth feels, not a pattern
  function waffle(b, x, y, wide, tall, big = 6) {
    b.fillStyle = DENT;
    for (let i = 0; i < wide; i += big) b.fillRect(x + i, y, big * 0.3, tall);
    for (let i = 0; i < tall; i += big) b.fillRect(x, y + i, wide, big * 0.3);
  }

  // Waffle on a sleeve goes around the bend. It stops before the cuff.
  function waffleArm(b, dots, thick) {
    const sleeve = partOf(dots, 0.76), [x, y, , , hx, hy] = sleeve, far = Math.hypot(hx - x, hy - y) || 1;
    b.save();
    b.lineCap = "butt";
    b.setLineDash([1.8, 4.2]);
    bend(b, sleeve, thick, DENT);
    b.setLineDash([]);
    b.translate(-(hy - y) / far * 12, (hx - x) / far * 12);
    for (let i = 0; i < 3; i++) {
      b.translate((hy - y) / far * 6, -(hx - x) / far * 6);
      bend(b, sleeve, 1.8, DENT);
    }
    b.restore();
  }

  // A cuff around an arm or a leg. at: where, from 0 to 1.
  function cuff(b, dots, at, wide, tall, color) {
    const [, , ax, ay, x, y] = partOf(dots, at), far = Math.hypot(x - ax, y - ay) || 1, dx = (x - ax) / far * wide / 2, dy = (y - ay) / far * wide / 2;
    b.save();
    b.lineCap = "butt";
    bend(b, [x - dy, y + dx, x + dy, y - dx], tall, color);
    b.restore();
  }

  // Short lines next to each other: cloth that can stretch.
  function ribs(b, from, to, top, bottom, step, color) {
    for (let x = from; x <= to; x += step) bend(b, [x, top, x, bottom], step * 0.28, color);
  }


  // ==========================================================
  //  ON YOU
  //  me.js paints the person. These functions paint what is special.
  //  x() moves a place out when somebody is wide, and in when somebody is narrow.
  // ==========================================================

  // The X on a sleeve is only on the near arm. The far one is painted darker, or it starts at the other shoulder: when you clap, both are in front.
  const isNear = dots => kit.tone("#ffffff") === "#ffffff" && dots[0] > 202;

  function topOf(one) {
    const { piece, kind, color, edge } = one, print = printOf(one), isWaffle = kind === "waffle" || piece.id === "xlong", isHoodie = piece.id === "hoodie";
    return {
      color, trim: edge, cut: { tank: "tank", tee: "tee" }[piece.id] || "long", neck: piece.id === "tank" ? "v" : "round",
      under(b, x) {
        if (isWaffle) waffle(b, 130, 182, 150, 86);
        if (isHoodie) longHem(b, x, color, edge);
      },
      print(b, x, { narrow }) {
        if (this.neck === "round" && !isHoodie) bend(b, [x(180), 186, 202, 206, x(224), 186], 12, edge);        // the collar
        if (print.mark) patchX(b, ...print.mark, print.ink, color);
        if (!print.you) return;
        const place = (print.places || {})[(sits ? "sits" : "stands") + (narrow ? "Waves" : "")];
        if (place) {
          const [from, to, ...between] = place;
          return sayOnChest(b, print.you, { ...print, between }, Math.max(from, x(from)), Math.min(to, x(to)));
        }
        const [from, to] = narrow ? BESIDE_WAVES : sits && this.cut === "tee" ? BESIDE_SLEEVE : ROOM;       // the hair hangs in the same place on everybody, but arms and shirts are farther out when you are wide
        sayOnChest(b, narrow && print.waves || print.you, print, narrow ? from : x(from), narrow ? x(to) : to);
      },
      over(b, x) { if (isHoodie) hood(b, x, color, edge); },
      arm(b, dots, thick) {
        if (isWaffle) waffleArm(b, dots, thick);
        if (piece.state && isNear(dots)) patchX(b, ...partOf(dots, 0.33).slice(4), 17, CREAM, color);
      }
    };
  }

  // from, to: the part of the chest that you can see between the arms. The words stand in the middle of it, all of them in one size.
  function sayOnChest(b, lines, { between: [top, bottom], ink, slant, like = "" }, from, to) {
    const high = HIGH + APART * (lines.length - 1), size = Math.min(sizeFor(b, [...lines, like], to - from, slant), (bottom - top) / high);
    const first = (top + bottom - size * high) / 2 + size * HIGH;
    lines.forEach((words, i) => say(b, words, (from + to) / 2, first + i * size * APART, size, ink, slant));
  }

  // A hoodie is longer than a shirt. It hangs over the pants, with a wide soft edge and one big pocket.
  function longHem(b, x, color, edge) {
    fill(b, color, () => { b.moveTo(120, 260); b.lineTo(290, 260); b.lineTo(290, 278); b.quadraticCurveTo(202, 292, 120, 278); b.closePath(); });
    bend(b, [x(150), 277, 202, 287, x(254), 277], 7, edge);
    bend(b, [x(172), 278, x(172), 268, x(182), 256], 3, edge);
    bend(b, [x(182), 256, x(222), 256], 3, edge);
    bend(b, [x(222), 256, x(232), 268, x(232), 278], 3, edge);
  }

  // The hood lies around the neck. The head comes on top of it later.
  function hood(b, x, color, edge) {
    toy(b, color, () => oval(b, 202, 190, (x(242) - x(162)) / 2, 19), () => {
      fill(b, dark(edge, 0.2), () => oval(b, 202, 183, (x(226) - x(178)) / 2, 13));
      shadeSide(b, x(226));
    }, 9);
    bend(b, [202, 198, 203, 208], 4, INK);                     // where the two sides meet
  }

  const PANTS = {
    leggings: edge => ({
      waist(b, x) { stroke(b, edge, 4, () => zigzag(b, [x(156), 281, 202, 297, x(248), 281])); }                // a wide waistband that ends in a V
    }),
    joggers: (edge, color) => ({
      loose: 4,
      waist(b, x) {
        fill(b, dark(color, 0.12), () => b.rect(120, 268, 170, 13));
        ribs(b, x(156), x(250), 270, 280, 6, "rgba(0, 0, 0, 0.35)");
        // The pocket with the X. On the real ones it is at the back. We never see you from behind, so here it sits on your hip
        stroke(b, edge, 2.4, () => zigzag(b, [x(166), 306, x(166), 285, x(188), 285, x(188), 306]));
        patchX(b, x(177), 295, 14, CREAM, color);
      },
      leg(b, dots, thick) { cuff(b, dots, 0.66, thick, 9, edge); }
    })
  };

  const made = {};                    // every piece is put together once
  function of(words) {
    const one = read(words);
    if (!one) return null;
    const { piece, kind, color, edge } = one, name = piece.id + " " + kind;
    return made[name] = made[name] || (piece.part === "top" ? topOf(one) : { color, trim: edge, ...PANTS[piece.id](edge, color) });
  }

  // ---------- a copy of you in these clothes ----------

  function dress(hero, wear) {
    const top = of(wear.top), bottom = of(wear.bottom), { look } = hero;
    if (!look || !top && !bottom) return hero;
    sits = Boolean(hero.rolls);
    const base = Cartoons.cutOut(hero), person = kit.founder(Me.planFor(look, "", { top, bottom })), parts = { ...base.parts }, pages = [];
    if (hero.rolls) Object.assign(person.paint, Wheels.parts(bottom ? { ...look, bottom: "leggings", leggings: bottom.color } : look, kit));
    const tucked = top && look.hairdo === "hijab";             // then the cloth over the chest is gone, so the head is new, too
    for (const id of [...(top ? ["body", "armFront", "armBack"] : ["body"]), ...(bottom ? ["legFront", "legBack"] : []), ...(tucked ? ["head"] : [])]) {
      parts[id] = { ...Cartoons.pieceOf(person.paint[id], id === "head" ? 90 : 0), ...person.joints[id] };
      pages.push(parts[id].image);
    }
    if (top) pages.push(parts.body.other = lookingLeft(person.paint.body, parts.body));
    const copy = { ...base, parts, pages, bones: person.bones, own: hero, wear: { top, bottom }, words: [hero.id, hero.words, wear.top, wear.bottom].join("|"), gray: null, heads: {} };
    if (tucked) Object.assign(copy, { paintHead: person.paint.head, headWith: null });
    return copy.cut = copy;                                    // it is cut out already
  }

  // The same page again, with the words the other way around.
  function lookingLeft(paint, { image, left: x, top: y }) {
    const page = blankPage(image.width, image.height);
    page.brush.translate(-x, -y);
    left = true;
    try { paint(page.brush); } finally { left = false; }
    return page;
  }


  // ==========================================================
  //  ON A HANGER
  //  0, 0 is the middle of the hanger. The shapes follow photos of the real ones.
  // ==========================================================

  const THIN = 3.4;                   // the ink line on a hanger
  const SHADY = "rgba(43, 27, 51, 0.17)", SEAM = "rgba(43, 27, 51, 0.42)";

  function hanger(b) {
    const hook = () => {
      b.arc(0, -14, 6, Math.PI * 0.9, Math.PI * 2.4);
      b.quadraticCurveTo(0, -6, 0, -2);
      b.moveTo(-34, 11);
      b.quadraticCurveTo(-14, 2, 0, -3);
      b.quadraticCurveTo(14, 2, 34, 11);
    };
    b.save();
    b.lineCap = b.lineJoin = "round";
    stroke(b, INK, 6.6, hook);
    stroke(b, WOOD, 3, hook);
    b.restore();
  }

  // One long sleeve. side is -1 or 1.
  function longSleeve(b, side, { color, edge }, isWaffle, hasX) {
    toy(b, color, () => {
      b.moveTo(side * 34, 9);
      b.quadraticCurveTo(side * 58, 40, side * 63, 90);
      b.quadraticCurveTo(side * 63, 97, side * 59, 100);
      b.lineTo(side * 59, 112);
      b.lineTo(side * 46, 112);
      b.lineTo(side * 46, 100);
      b.quadraticCurveTo(side * 43, 76, side * 36, 50);
      b.closePath();
    }, () => {
      if (isWaffle) waffle(b, side < 0 ? -66 : 32, 4, 34, 96, 4);
      fill(b, edge, () => b.rect(side < 0 ? -64 : 42, 100, 22, 14));
      if (side < 0) fill(b, SHADY, () => b.rect(-66, 0, 34, 116));
      if (hasX) patchX(b, 46.3, 46.5, 8, CREAM, color);      // as high as the whole X fits. Higher up, the ink line would cut a corner off
    }, THIN);
  }

  function shortSleeve(b, side, { color, edge }) {             // wide, and down to the elbow
    toy(b, color, () => { zigzag(b, [side * 30, 7, side * 48, 14, side * 65, 42, side * 47, 55, side * 36, 46]); b.closePath(); }, () => {
      bend(b, [side * 66, 37, side * 46, 51], 1.6, edge);
      if (side < 0) fill(b, SHADY, () => b.rect(-66, 0, 34, 60));
    }, THIN);
  }

  function hoodUp(b, { color, edge }) {
    toy(b, color, () => {
      b.moveTo(-25, 13);
      b.quadraticCurveTo(-24, -20, 0, -33);
      b.quadraticCurveTo(24, -20, 25, 13);
      b.closePath();
    }, () => {
      fill(b, dark(edge), () => { b.moveTo(1, -34); b.quadraticCurveTo(9, -14, -1, 14); b.lineTo(-4, 14); b.quadraticCurveTo(-3, -12, 1, -34); });
      fill(b, SHADY, () => b.rect(12, -34, 20, 50));
    }, THIN);
  }

  // The outline of the middle piece. bottom: how long it is.
  function shirtShape(b, bottom) {
    b.moveTo(-14, 3);
    b.lineTo(-36, 10);
    b.lineTo(-40, 40);
    b.lineTo(-41, bottom);
    b.quadraticCurveTo(0, bottom + 3, 41, bottom);
    b.lineTo(40, 40);
    b.lineTo(36, 10);
    b.lineTo(14, 3);
    b.quadraticCurveTo(0, 22, -14, 3);
    b.closePath();
  }

  function tankShape(b) {                                      // a deep V, wide straps, a small waist
    b.moveTo(-31, 5);
    b.lineTo(-18, 1);
    b.quadraticCurveTo(-13, 24, 0, 39);
    b.quadraticCurveTo(13, 24, 18, 1);
    b.lineTo(31, 5);
    b.quadraticCurveTo(29, 34, 41, 45);
    b.quadraticCurveTo(35, 80, 43, 112);
    b.quadraticCurveTo(0, 116, -43, 112);
    b.quadraticCurveTo(-35, 80, -41, 45);
    b.quadraticCurveTo(-29, 34, -31, 5);
    b.closePath();
  }

  const LONG = { tank: 112, tee: 84, hoodie: 114 };            // the tee is short and wide. All others are 113 long

  function hangTop(b, one) {
    const { piece: { id, state }, kind, color, edge } = one, print = printOf(one), bottom = LONG[id] || 113, isWaffle = kind === "waffle" || id === "xlong";
    const trace = () => id === "tank" ? tankShape(b) : shirtShape(b, bottom);
    if (id !== "hoodie") fill(b, dark(edge, 0.25), () => id === "tank" ? zigzag(b, [-19, 4, 19, 4, 8, 28, 0, 38, -8, 28]) : oval(b, 0, 5, 14, 5));       // the back of the neck, inside
    hanger(b);
    if (id === "hoodie") hoodUp(b, one);
    for (const side of id === "tank" ? [] : [-1, 1]) id === "tee" ? shortSleeve(b, side, one) : longSleeve(b, side, one, isWaffle, state && side > 0);
    toy(b, color, trace, () => {
      if (isWaffle) waffle(b, -42, 4, 84, bottom, 4);
      fill(b, SHADY, () => b.rect(25, 0, 30, 130));
      if (id === "hoodie") hangPocket(b, edge);
      else bend(b, [-46, bottom - 6, 0, bottom - 3, 46, bottom - 6], 1.6, edge);                                 // the seam at the bottom
      if (id === "tank") stroke(b, edge, 8, trace); else if (id !== "hoodie") bend(b, [-15, 2, 0, 24, 15, 2], 7, edge);                // the neck
      if (print.hangerMark) patchX(b, ...print.hangerMark, print.ink, color);
      if (print.onHanger) sayOnChest(b, print.you, { ...print, between: print.onHanger }, -33, 33);
      for (const [words, y, wide] of print.hanger || []) {
        const slant = print.slant && words !== PROJECT;        // the small line stands up straight
        say(b, words, 0, y, sizeFor(b, [words], wide, slant), print.ink, slant);
      }
    }, THIN);
  }

  function hangPocket(b, edge) {
    fill(b, edge, () => b.rect(-50, 104, 100, 14));
    ribs(b, -40, 40, 105, 114, 5, "rgba(0, 0, 0, 0.3)");
    stroke(b, SEAM, 2, () => { zigzag(b, [-17, 66, 17, 66, 28, 86, 28, 104, -28, 104, -28, 86]); b.closePath(); });
  }

  // side -1 is the far leg.
  function hangLegs(b, { piece: { id }, color, edge }) {
    const isJoggers = id === "joggers", foot = isJoggers ? 104 : 114;
    hanger(b);
    for (const side of [-1, 1]) toy(b, color, () => {
      b.moveTo(0, 14);
      b.lineTo(side * (isJoggers ? 31 : 26), 14);
      if (isJoggers) b.bezierCurveTo(side * 44, 44, side * 40, 90, side * 31, 104); else b.bezierCurveTo(side * 36, 44, side * 26, 74, side * 27, 114);
      b.lineTo(side * (isJoggers ? 11 : 13), foot);
      b.bezierCurveTo(side * (isJoggers ? 4 : 12), 90, side * (isJoggers ? 6 : 8), 70, 0, 48);
      b.closePath();
    }, () => {
      if (side < 0) fill(b, SHADY, () => b.rect(-50, 0, 50, 120));
      if (!isJoggers) return bend(b, [side * 10, 110, side * 32, 110], 1.6, edge);
      if (side > 0) return sideWords(b);
      stroke(b, SEAM, 1.8, () => { zigzag(b, [-31, 30, -10, 30, -11, 55, -32, 54]); b.closePath(); });          // the back pocket, with the X
      patchX(b, -21, 42, 13, CREAM, dark(color, 0.15));
    }, THIN);
    if (isJoggers) return joggerEdges(b, color, edge);
    toy(b, light(color, 0.06), () => { zigzag(b, [-26, 6, 26, 6, 31, 25, 0, 41, -31, 25]); b.closePath(); }, () => bend(b, [0, 14, 0, 38], 1.6, edge), 2.6);     // the wide waistband
  }

  function sideWords(b) {                                      // from the bottom to the top, next to the pocket
    b.save();
    b.translate(31, 48);
    b.rotate(-Math.PI / 2 + 0.05);
    say(b, "Mexican Made.", 0, 0, sizeFor(b, ["Mexican Made."], 36, true), CREAM, true);
    b.restore();
    bend(b, [17, 20, 18, 74, 40, 84], 1.8, SEAM);
  }

  function joggerEdges(b, color, edge) {                       // stretchy at the waist and at the ankles
    for (const [x, y, wide, tall] of [[-34, 6, 68, 14], [-32, 103, 22, 12], [10, 103, 22, 12]]) {
      toy(b, y > 50 ? edge : color, () => roundBox(b, x, y, wide, tall, 4), () => ribs(b, x + 3, x + wide, y, y + tall, 5, "rgba(0, 0, 0, 0.36)"), THIN);
    }
  }

  function hang(b, words) {
    const one = read(words);
    if (!one) return;
    b.save();
    b.lineCap = b.lineJoin = "round";
    if (one.piece.part === "top") hangTop(b, one); else hangLegs(b, one);
    b.restore();
  }


  // ==========================================================
  //  THE RAIL AND THE RED BOX IN MY ROOM
  // ==========================================================

  const RAIL = { tall: 100, small: 0.42, apart: 18 };          // how tall, how small the clothes are, and how much space is between them

  function pipe(b, dots) { bend(b, dots, 9, INK); bend(b, dots, 4.4, STEEL); }

  // A hanger with nothing on it. It is bigger and hangs lower than the others, and it has a bar at the bottom. So you can see from far away what it is.
  function bareHanger(b) {
    b.translate(0, 12);
    b.scale(1.7, 1.7);
    const bar = () => { b.moveTo(-32, 11); b.lineTo(32, 11); };
    stroke(b, INK, 6.6, bar);
    hanger(b);
    stroke(b, WOOD, 3, bar);
  }

  function rail(b, list, wide = 95) {
    const side = wide / 2 - 5, { tall, small, apart } = RAIL, step = Math.min(apart, (wide - 46) / Math.max(1, list.length - 1));
    b.save();
    b.lineCap = b.lineJoin = "round";
    for (const x of [-side, side]) pipe(b, [x, -5, x, -tall]);
    pipe(b, [-side, -16, side, -16]);
    b.save();
    b.beginPath();
    b.rect(-wide, -tall, wide * 2, tall);                      // nothing looks out above the pipe, not even a hood
    b.clip();
    list.forEach((words, i) => {
      b.save();
      b.translate((i - (list.length - 1) / 2) * step, 9 - tall);
      b.scale(small, small);
      b.rotate(i % 2 ? 0.03 : -0.03);
      if (words) hang(b, words); else bareHanger(b);           // "": this piece is on you, so only its hanger is here
      b.restore();
    });
    b.restore();
    pipe(b, [-side - 4, -tall, side + 4, -tall]);
    for (const x of [-side, side]) {
      bend(b, [x - 9, -5, x + 9, -5], 7, INK);
      for (const wheel of [-8, 8]) fill(b, INK, () => oval(b, x + wheel, -3, 3));
    }
    b.restore();
  }

  // 50 wide, 48 tall. A red corner peeks out. open: the lid goes up and the red cloth comes out.
  function box(b, open = 0) {
    b.save();
    b.lineCap = b.lineJoin = "round";
    toy(b, RED, () => { b.moveTo(-18, -34); b.quadraticCurveTo(-14, -40 - 16 * open, 0, -39 - 20 * open); b.quadraticCurveTo(15, -40 - 14 * open, 18, -34); b.closePath(); }, null, THIN);
    toy(b, BOX, () => b.rect(-25, -38, 50, 38), () => {
      fill(b, SHADY, () => b.rect(9, -40, 20, 42));
      fill(b, "#f0d9a8", () => b.rect(-5, -40, 10, 14));       // tape
    }, THIN);
    patchX(b, 0, -14, 17, INK, BOX);
    if (open < 0.1) toy(b, RED, () => { zigzag(b, [9, -40, 21, -40, 17, -29]); b.closePath(); }, null, 2.6);
    b.translate(-26, -38);                                     // the lid turns around its left corner
    b.rotate(-open * 1.9);
    toy(b, light(BOX, 0.12), () => roundBox(b, -2, -9, 56, 10, 2), () => fill(b, "#f0d9a8", () => b.rect(21, -10, 10, 12)), THIN);
    b.restore();
  }

  return { pieces, of, dress, hang, hanger, rail, box, waffle, KIND_NAMES };
})();
