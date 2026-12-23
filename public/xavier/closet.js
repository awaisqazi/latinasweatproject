// ============================================================
//  THE CLOSET: LSP clothes for the people you made.
//
//  What the clothes look like is in cloth.js. Here is the rest:
//    1. numbers you can change
//    2. the box with your clothes          (what is saved)
//    3. getting dressed                    (Closet.dress)
//    4. how the clothes come to you        (gifts and coins)
//    5. the rail and the red box in My room
//    6. the page with the mirror           (Closet.open)
//    7. people catch your color
//
//  Clothes change nothing but how you look. Nobody runs faster in them.
// ============================================================

const Closet = (() => {

  // ==========================================================
  //  1. NUMBERS YOU CAN CHANGE
  // ==========================================================

  const BIG = 4.05;                // how big you are in the mirror
  const STARS = 12;                // how many stars fly when you put something on
  const ACT_EVERY = 6;             // seconds. Then you do one small thing in the mirror
  const ACTS = { turn: 1.7, wave: 1.8, dance: 1.7 };       // what you do there, and how many seconds it takes
  const LID = 0.5;                 // seconds until the red box is open
  const CATCHERS = 0.34;           // how many people catch your color: 0 is nobody, 1 is everybody
  const SLEEPS = 350, TILE_SLEEPS = 400;                   // thousandths of a second. The page just opened, or a very quick second tap: that one does not count
  const MOST_COPIES = 4;           // so many dressed people are kept. More would fill up a phone
  const MOST_PEOPLE = 12;          // so many people have their clothes in the box
  const LONG_WORDS = 34;           // Xochi says something longer than this one sentence after the other
  const BORROW = "Yours to borrow. Keep your coins!";      // the browser is full and can not save. Then you do not pay, and when you close the page the piece is gone again
  const OWN_CLOTHES = ["shelter", "handover"];             // chapters where you wear your own: families rest there, and in the other one you become you

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f";


  // ==========================================================
  //  2. THE BOX WITH YOUR CLOTHES
  //  full    what is yours: ["lsp", "tank"]
  //  on      who wears what: { "u-7f3": { top: "lsp waffle", bottom: "", n: 3, kinds: { lsp: "waffle", state: "Durango" } } }.  n counts the changes.
  //          kinds: the color or the name you picked last. You take the shirt off, and tomorrow it hangs there just like that
  //  looks   how many pieces were yours when you left the page. The ones after that are new
  //  told    how many pieces there were when Xochi said "Full!"
  // ==========================================================

  addBox("wear", { full: [], on: {}, looks: 0, told: 0 }, tidyWear, { full: bothLists, on: newerPeople });

  // Something broken in the box? It goes out. A piece that only a newer game knows stays.
  function tidyWear(box) {
    const isWord = thing => typeof thing === "string", word = thing => isWord(thing) ? thing : "";
    const people = Object.entries(box.on).filter(([, one]) => isBox(one)).slice(-MOST_PEOPLE);
    box.full = box.full.filter(isWord);
    box.on = Object.fromEntries(people.map(([uid, { top, bottom, n, kinds }]) => [uid, { top: word(top), bottom: word(bottom), n: goodNumber(n, 0), ...(isBox(kinds) ? { kinds } : {}) }]));
    box.looks = Math.floor(goodNumber(box.looks, 0));
    return box;
  }

  // Two open tabs: for each person the last change counts.
  function newerPeople(theirs, mine) {
    const all = { ...theirs, ...mine };
    for (const uid in all) if (theirs[uid] && mine[uid] && theirs[uid].n > mine[uid].n) all[uid] = theirs[uid];
    return all;
  }

  // "lsp waffle" is the piece "lsp" in the kind "waffle".
  function pieceOf(words) { return Cloth.pieces().find(one => one.id === String(words).split(" ")[0]); }
  function kindIn(words) { return String(words).split(" ").slice(1).join(" "); }

  // The same words, but always with a kind that is really there. "lsp" becomes "lsp plain". Not a piece at all? Then "".
  function goodWords(words) {
    const piece = pieceOf(words), kinds = piece ? Object.keys(piece.kinds) : [];
    return piece ? piece.id + " " + (kinds.includes(kindIn(words)) ? kindIn(words) : kinds[0]) : "";
  }

  function has(words) { return words ? boxes.wear.full.includes(words.split(" ")[0]) : boxes.wear.full.length > 0; }

  // Now it is yours, for good. Nothing comes twice. false: the browser can not save, so it is yours until you close the page.
  function give(...words) {
    const news = words.map(one => one.split(" ")[0]).filter(id => !has(id));
    if (!news.length) return true;
    boxes.wear.full.push(...news);
    lookAgain();
    return keepBox("wear");
  }

  // What does this person have on? { top: "lsp waffle", bottom: "" }. Only things that are really yours.
  function wears(hero) {
    const on = hero && hero.look && boxes.wear.on[hero.look.uid] || {};
    const word = part => on[part] && has(on[part]) && (pieceOf(on[part]) || {}).part === part ? goodWords(on[part]) : "";
    return { top: word("top"), bottom: word("bottom") };
  }

  // words: "" takes it off.
  function setOn(hero, part, words) {
    hearBox("wear");
    const { on } = boxes.wear, { uid } = hero.look, old = on[uid] || { top: "", bottom: "", n: 0 };
    delete on[uid];                                        // whoever changed last stands last, so nobody new is thrown away
    on[uid] = { ...old, [part]: words, n: old.n + 1, kinds: { ...old.kinds } };
    for (const one of [old[part], words]) if (pieceOf(one)) on[uid].kinds[pieceOf(one).id] = kindIn(one);
    lookAgain();
    keepBox("wear");
  }


  // ==========================================================
  //  3. GETTING DRESSED
  // ==========================================================

  const copies = [];               // [{ key, hero }] people in LSP clothes. The last one was needed last

  // The same hero in LSP clothes. Nothing on, or no clothes in this place? Then you get the hero back.
  // atHome: true on the first screen and all the pages. There the last level is still in the air, and it does not count.
  function dress(hero, atHome = false) {
    if (!hero || !hero.look || String(hero.words).startsWith("gala ")) return hero;        // "gala": the Story picked your best outfit
    const own = hero.own || hero;                          // dressed already? Then we start again with the person under the clothes
    if (!atHome && noClothesHere()) return own;
    return dressIn(own, wears(own));
  }

  // Where the story is hard, and where families rest, you are just you.
  function noClothesHere() {
    if (isHard()) return true;
    const room = Rooms.now(), chapter = room ? room.plan.chapter : Story.isOn() && Story.now().lamp;
    return OWN_CLOTHES.includes(chapter);
  }

  // The same question before you go there, for the big picture in Quick play and for the lamp where the Story waits. place: { id, room }. Without a room it is a level or a lamp.
  function ownClothesAt({ id, room }) {
    const { chapter = id, calm } = ROOMS[room] || {};
    return Boolean(calm) || [...QUIET_AFTER, ...HARD_LEVELS, ...HARD_ROOMS, ...OWN_CLOTHES].some(one => one === id || one === chapter);
  }

  function dressIn(hero, on) {
    if (!on.top && !on.bottom) return hero;
    const own = hero.own || hero, key = [own.id, own.look.uid, own.words, on.top, on.bottom].join("|");
    const place = copies.findIndex(one => one.key === key), copy = place < 0 ? newCopy(own, on, key) : copies[place];
    if (place >= 0) copies.splice(place, 1);
    copies.push(copy);
    if (copies.length > MOST_COPIES) forgetOldest();
    return copy.hero;
  }

  // A phone gets the memory back right away. Head and hair belong to the real hero, so they stay.
  function forgetOldest() {
    for (const page of copies.shift().hero.pages || []) page.width = page.height = 0;
  }

  // cloth.js paints the copy. Did something go wrong there? Then you wear your own clothes, and the game goes on.
  function newCopy(hero, on, key) {
    try { return { key, hero: Object.assign(Cloth.dress(hero, on), { clothes: on }) }; }
    catch (error) { console.warn("closet.js could not dress", key, error); return { key, hero }; }
  }

  // Everybody gets dressed before a level or a room begins. In the middle of a level it would be a hiccup.
  function ready() {
    dress(chosenHero, true);
    dress(heroNow(), true);
  }
  plugIn("go", ready);
  plugIn("room", ready);


  // ==========================================================
  //  4. HOW THE CLOTHES COME TO YOU
  // ==========================================================

  // When is a piece a gift? The word is what stands behind "comes" in cloth.js.
  const GIFTS = {
    rail: () => true,
    everybody: () => stickersWon().includes("everybody"),
    sweatfest: () => Story.isLit("sweatfest"),
    box: () => has("hoodie")                               // the box gives the hoodie when you open it. See openLid
  };
  const isEarned = piece => !piece.price && Boolean(GIFTS[piece.comes]) && GIFTS[piece.comes]();
  const earned = () => piecesHere().filter(isEarned).map(piece => piece.id);

  // All pieces you can see right now. The red ones only when their box is open. Before that nobody promises them.
  function piecesHere() { return Cloth.pieces().filter(piece => !piece.box || has("hoodie")); }

  // The rail comes when you are you: after the chapter where you get your mat. You never began the Story? Then after your first level.
  function railCame() {
    if (!Me.people().length) return false;
    return Story.isFresh() ? Object.keys(loadBest()).length > 0 : boxes.story.done.includes("handover");
  }

  // The red box comes when the room at Mural Park is open.
  function boxCame() { return RED_BOX && homePlace() === "mural" && (Story.isLit("muralpark") || hadRoomBefore()); }
  function boxWaits() { return hasCome("redBox") && !has("hoodie") && boxCame(); }

  // One new thing for each visit to My room (plugs.js). Nobody you made is left? Then there is no rail, and the news waits.
  const railStands = () => hasCome("rail") && Me.people().length > 0;
  const isGift = id => railStands() && !has(id) && earned().includes(id);
  const MY_NEWS = [
    { id: "rail", big: true, ready: railCame, words: "a shirt!", toast: "New in My room: clothes for you!", picture: onHook("lsp"),
      get hello() { return earned().length > 1 ? "Look! These were waiting for you." : "Look! A shirt for you."; },
      after: "Your clothes live on the rail now." },       // back in the room, the very first time
    { id: "wear-xlong", gift: "xlong", ready: () => isGift("xlong"), words: "a new shirt!", picture: onHook("xlong"), hello: "You woke up everybody! Look on the rail." },
    { id: "wear-tank", gift: "tank", ready: () => isGift("tank"), words: "a new shirt!", picture: onHook("tank"), hello: "Something for dancing. Look on the rail." },
    { id: "wear-state", gift: "state", ready: () => isGift("state"), words: "a new shirt!", picture: onHook("state"), hello: "One more red one! Look on the rail." },      // only when you opened the box before this shirt was in it
    { id: "redBox", ready: () => railStands() && !has("hoodie") && boxCame(), words: "a box!", picture: boxOnButton, hello: "A box came for you!" }
  ];
  ROOM_NEWS.push(...MY_NEWS);

  // The small picture on the button "My room": the piece on its hanger, or the box.
  function onHook(words) {
    return (brush, wide, tall) => {
      brush.translate(wide / 2, tall * 0.23);
      brush.scale(tall / 158, tall / 158);
      Cloth.hang(brush, words);
    };
  }
  function boxOnButton(brush, wide, tall) {
    brush.translate(wide / 2, tall * 0.86);
    brush.scale(wide / 62, wide / 62);
    Cloth.box(brush, 0);
  }

  // You walked into My room, and Xochi said what is new. Now it hangs on the rail.
  function takeNews() {
    if (!hasCome("rail")) return;
    if (!has("lsp")) give(...earned());                    // the rail just came. Everything that waited for you comes with it
    else if (roomNews.now && roomNews.now.gift) give(roomNews.now.gift);
  }


  // ==========================================================
  //  5. THE RAIL AND THE RED BOX IN MY ROOM
  // ==========================================================

  const seen = { place: "", rail: false, box: false };   // what the last picture of the room had in it. Only that can be tapped
  const canTap = what => seen[what] && seen.place === homePlace() && !afterHome;
  let lidAt = 0;                                           // when the lid of the red box went up

  WALL_BUTTONS.push(
    { id: "homeRail", what: "rail", name: "Clothes rail", there: () => canTap("rail") && !canTap("box"), press: () => boxWaits() ? openLid() : open() },
    { id: "homeBox", what: "railBox", name: "A box for you", there: () => canTap("box"), press: () => boxWaits() ? openLid() : open() }      // rail and box together. Two buttons would lie on each other
  );

  plugIn("floor", (ctx, now, list, placeOf) => {
    takeNews();
    const rail = hasCome("rail") && railNow().look && placeOf("rail"), box = rail && boxWaits() && placeOf("redBox");
    Object.assign(seen, { place: homePlace(), rail: Boolean(rail), box: Boolean(box && placeOf("railBox")) });
    if (rail) list.push({ key: rail.y + rail.tall, draw: () => drawRail(ctx, rail) });
    if (box) list.push({ key: box.y + box.tall + 12, draw: () => drawBox(ctx, box) });      // 12: no friend stands in front of it
  });

  const middle = spot => spot.x + spot.wide / 2;

  function drawRail(ctx, spot) {
    const x = middle(spot), floor = spot.y + spot.tall, { list, newest, others } = railNow();
    const size = spot.tall / RAIL_TALL, wide = Math.round(spot.wide / size);      // in some rooms it is a little smaller, or it would hide a face
    if (newest) shine(ctx, x, floor - 58, spot.wide);
    hangRail(ctx, newest ? others : list, x, floor, wide, size);
    if (newest) swing(ctx, newest, x, floor, size);
  }

  // Something on the rail is new. A big soft light, and a small strong one in it.
  function shine(ctx, x, y, wide) {
    const breath = calmMotion ? 1 : 0.85 + Math.sin(clock * 2.4) * 0.15;
    for (const [far, strong] of SHINE) Art.kit.glow(ctx, x, y, wide * far, "255, 226, 130", strong * breath);
  }

  function drawBox(ctx, spot) {
    ctx.save();
    ctx.translate(middle(spot), spot.y + spot.tall);
    ctx.lineCap = ctx.lineJoin = "round";
    Cloth.box(ctx, lidAt ? Math.min(1, (clock - lidAt) / LID) : 0);
    ctx.restore();
  }

  // The rail with everything that is yours and that you do not have on. Painted once for each list, then it is one picture.
  const RAIL_TALL = 104, SHARP = 2, SIDE = 34, ABOVE = 34, BELOW = 12;      // how tall cloth.js paints the rail, and so much paper around it
  const SHINE = [[1.35, 0.9], [0.8, 0.9]];                 // the light around something new: how far it goes, and how strong it is
  const HOOK = { high: 97, small: 0.42, wide: 148, tall: 140, above: 14, under: 4 };      // the new piece turns around the hook of its hanger. high: over the floor. small: like the others. The rest is its paper
  let railPage = null, railKey = "";

  // Who are you, and what hangs on your rail? That is a lot of looking, so it is done once for each page, and not for every picture.
  // Something changed? Then lookAgain().
  let railSeen = null;                                     // { page: when the page came, look, list, newest, others }
  function lookAgain() { railSeen = null; }

  function railNow() {
    if (railSeen && railSeen.page === justNow) return railSeen;
    const look = lookHere(), list = look ? onRail(look) : [], newest = newestOn(list);
    return railSeen = { page: justNow, look, list, newest, others: list.filter(words => words !== newest) };
  }

  // Every piece that is yours. "" is a bare hanger: you have that one on. The bare ones come first, so the clothes hang in front of them.
  function onRail(look) {
    const on = Object.values(wears({ look })).map(words => words.split(" ")[0]), mine = piecesHere().filter(piece => has(piece.id));
    const bare = mine.filter(piece => on.includes(piece.id)), others = mine.filter(piece => !bare.includes(piece));
    return [...bare.map(() => ""), ...others.map(piece => shownWords(piece, look))];
  }

  // The last piece that you did not see on the page yet. After a hard chapter, and while the Story waits for "Go on", nothing calls you: then it is "".
  // Did something else come on this visit, for example the lights? Then the rail is quiet. One thing at a time.
  function newestOn(list) {
    const { full, looks } = boxes.wear, isNew = words => words && full.indexOf(pieceOf(words).id) >= looks, notMyTurn = roomNews.now && !MY_NEWS.includes(roomNews.now);
    return afterHome || isQuiet() || notMyTurn ? "" : list.filter(isNew).pop() || "";
  }

  // The new piece hangs in front of the others, and now and then it swings. It is painted once, too.
  const newPiece = { page: null, words: "" };

  function swing(ctx, words, x, floor, size) {
    if (newPiece.words !== words) paintNewPiece(words);
    ctx.save();
    ctx.translate(x, floor - HOOK.high * size);
    ctx.rotate(calmMotion ? 0 : Math.sin(clock * 7) * 0.13 * Math.max(0, 1 - clock % 3.5 * 0.5));
    ctx.scale(size * HOOK.small, size * HOOK.small);
    ctx.drawImage(newPiece.page, -HOOK.wide / 2, HOOK.under);
    ctx.restore();
  }

  function paintNewPiece(words) {
    if (newPiece.page) newPiece.page.width = newPiece.page.height = 0;
    Object.assign(newPiece, { words, page: blankPage(HOOK.wide, HOOK.tall) });
    newPiece.page.brush.translate(HOOK.wide / 2, HOOK.above - HOOK.under);
    Cloth.hang(newPiece.page.brush, words);
  }

  function hangRail(ctx, list, x, floor, wide, size) {
    const key = [wide, list.length, ...list].join();      // how many counts, too: one bare hanger is not an empty rail
    if (key !== railKey) paintRail(list, wide);
    railKey = key;
    ctx.drawImage(railPage, x - (wide / 2 + SIDE) * size, floor - (RAIL_TALL + ABOVE) * size, railPage.width / SHARP * size, railPage.height / SHARP * size);
  }

  function paintRail(list, wide) {
    if (railPage) railPage.width = railPage.height = 0;
    railPage = blankPage((wide + SIDE * 2) * SHARP, (RAIL_TALL + ABOVE + BELOW) * SHARP);
    railPage.brush.scale(SHARP, SHARP);
    railPage.brush.translate(wide / 2 + SIDE, RAIL_TALL + ABOVE);
    railPage.brush.lineCap = railPage.brush.lineJoin = "round";
    Cloth.rail(railPage.brush, list, wide);
  }

  // The lid goes up, and then you see what is in the box.
  function openLid() {
    if (lidAt) return;
    Sound.play("join");
    lidAt = clock;
    setTimeout(() => {
      lidAt = 0;
      if (scene !== "home" || !boxWaits()) return;         // you walked away. The box waits
      give("hoodie");
      open(null, "hoodie");
    }, calmMotion ? 0 : LID * 1000);
  }


  // ==========================================================
  //  6. THE PAGE WITH THE MIRROR
  // ==========================================================

  const LOOK = `
  #closet { gap: 9px; padding: calc(8px + var(--top)) calc(14px + var(--right)) calc(14px + var(--bottom)) calc(14px + var(--left)); align-content: stretch; overflow: hidden;
    grid-template: "head" 50px "glass" minmax(0, 1fr) "kinds" 50px "racks" auto / minmax(0, 1fr); --tile: min(96px, calc((100vw - 52px) / 4)); }
  #closet button { min-width: 0; }
  #closetHead { grid-area: head; display: flex; align-items: center; gap: 8px; }
  #closetXochi { flex: none; width: 50px; height: 50px; }
  #closetSays { flex: 1; font-size: 21px; line-height: 1.12; text-wrap: balance; }
  #closetBack { flex: none; display: flex; align-items: center; gap: 6px; min-height: 46px; padding: 4px 12px 4px 9px; }
  #closetBack svg { width: 20px; fill: #2b1b33; }
  #closetGlass { grid-area: glass; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  #closetMirror { flex: 1; width: 100%; min-height: 0; border: 4px solid #2b1b33; border-radius: 6px; }
  #closetPlay { flex: none; min-height: 44px; padding: 4px 18px; font-size: 17px; }
  #closetKinds { grid-area: kinds; display: flex; align-items: center; justify-content: center; gap: 8px; }
  #closetKinds button { flex: 0 1 66px; height: 48px; min-height: 0; padding: 0; display: grid; place-items: center; }
  #closetKinds button.next { margin-left: 14px; }
  #closetKinds canvas { width: 36px; height: 36px; }
  #closetKinds button.pay { flex: 0 0 auto; padding: 0 20px 0 16px; display: flex; align-items: center; gap: 8px; font-size: 21px; background: #ffd23f; }
  #closetKinds p { display: flex; align-items: center; gap: 6px; margin-left: 12px; font-size: 21px; }
  #closetRacks { grid-area: racks; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 9px 8px; }
  #closetRacks button:nth-child(5):nth-last-child(3) { grid-column: 2 / span 2; }      /* four and three: the three stand in the middle */
  #closetRacks button { grid-column-end: span 2; position: relative; height: var(--tile); min-height: 0; padding: 2px; display: grid; place-items: center; }
  #closetRacks canvas { width: 100%; height: 100%; min-height: 0; object-fit: contain; }
  #closet :is(#closetKinds, #closetRacks) button.on { background: #ffd23f; }
  #closetRacks button.new { box-shadow: 0 4px 0 #2b1b33, 0 0 0 4px rgba(255, 226, 130, .75), 0 0 20px 7px rgba(255, 226, 130, .7); }
  #closetRacks button.wait { background: rgba(255, 244, 225, .13); border: 3px dashed rgba(255, 244, 225, .6); box-shadow: none; }
  #closetRacks canvas.how { position: absolute; right: 3px; bottom: 3px; width: 34px; height: 34px; }
  #closetRacks span { position: absolute; left: 0; right: 0; bottom: 4px; display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 17px; line-height: 1; color: #2b1b33; }
  #closet i { flex: none; width: 18px; height: 18px; border-radius: 50%; border: 3px solid #2b1b33; background: #ffd23f; }
  #closetRacks i { width: 15px; height: 15px; }
  #closet button:is(.on, .pay) i { background: #ff9f43; }      /* a yellow coin on yellow is no coin */
  #closetRacks button.no { animation: closetNo .4s; }
  @keyframes closetNo { 20%, 60% { transform: rotate(-4deg); } 40%, 80% { transform: rotate(4deg); } }
  @media (prefers-reduced-motion: reduce) { #closetRacks button.no { animation: none; border-color: #ffd23f; } }

  /* the names of the states: two lines of buttons. fitNames makes the letters as big as they fit */
  #closetKinds button.name { flex: 1 1 auto; height: 44px; padding: 0 .3em; font-size: var(--letters, 15px); line-height: 1; white-space: nowrap; order: 1; }
  #closetKinds button.name.low { order: 4; }
  #closetKinds button.colors { flex: 0 0 46px; height: 44px; order: 2; }
  #closetKinds b { flex: 0 0 100%; order: 3; }                    /* here the second line begins */
  #closetKinds.names { flex-wrap: wrap; align-content: center; gap: 3px 6px; }

  /* the red box is open, so there are two lines of tiles. Upright, the row now stands on the wooden floor of the mirror. There is always room for the names, so nothing jumps when they come */
  @media (orientation: portrait) {
    #closet.eight { grid-template: "head" 50px "glass" minmax(0, 1fr) "racks" auto / minmax(0, 1fr); }
    #closet.eight #closetMirror { --below: 115; }                 /* how high over the edge you stand, so the names never cover your shoes */
    #closet.eight #closetKinds { grid-area: glass; align-self: end; margin: 0 20px 20px; height: 94px; align-items: flex-end; pointer-events: none; }
    #closet.eight #closetKinds.names { align-content: flex-end; }
    #closet.eight #closetKinds button { pointer-events: auto; }
    #closet.eight #closetKinds p { height: 48px; color: #2b1b33; text-shadow: 0 0 3px #d9b184, 0 0 3px #d9b184, 0 0 4px #d9b184, 0 0 5px #d9b184, 0 0 6px #d9b184; }      /* a glow in the color of the floor, so no line runs through the number */
    #closet.eight.guest #closetKinds { margin-bottom: 72px; }      /* "Play as me" is under the mirror */
  }
  @media (max-width: 340px) { #closetSays { font-size: 18px; } #closetBack span { display: none; } #closetBack { width: 50px; justify-content: center; }
    #closet.eight #closetKinds { margin-inline: 13px; gap: 3px 4px; } #closetKinds button.next { margin-left: 9px; } }

  /* most small phones: with the short Back button the longest hint has room in two lines */
  @media (orientation: portrait) and (max-width: 389px) { #closetSays { font-size: 18px; } #closetBack span { display: none; } #closetBack { width: 50px; justify-content: center; } }

  /* a phone on its side: the mirror stands on the left */
  @media (orientation: landscape) {
    #closet { gap: 7px 14px; padding: calc(8px + var(--top)) calc(12px + var(--right)) calc(12px + var(--bottom)) calc(12px + var(--left));
      grid-template: "glass head" 46px "glass kinds" 48px "glass racks" minmax(0, 1fr) / minmax(200px, 34%) minmax(0, 1fr); }
    #closetSays { font-size: 20px; }
    #closetXochi { width: 46px; height: 46px; }
    #closetBack { min-height: 44px; }
    #closetKinds button { height: 44px; }
    #closetRacks { grid-auto-rows: minmax(0, 1fr); }
    #closetRacks button { height: auto; }
    #closetRacks.four { grid-auto-rows: minmax(0, 180px); align-content: center; }
    #closet.eight { grid-template-columns: min(max(200px, 34%), calc(62.5vh - 8px)) minmax(0, 1fr); }      /* just as wide as you need it, so the names have more room */
    #closet.eight.two { grid-template-rows: 46px 94px minmax(0, 1fr); }
    #closetKinds.names { gap: 3px 4px; }
    #closetKinds button.colors { order: 5; }
    #closet:not(.two) #closetKinds b { display: none; }      /* all six in one line */
  }
  @media (orientation: landscape) and (max-height: 310px) {        /* a very low phone with two lines of names: less air, so the tiles are big enough for a finger. The number stands beside the cloth */
    #closet.eight.two { row-gap: 6px; padding-top: calc(5px + var(--top)); padding-bottom: calc(8px + var(--bottom)); }
    #closet.eight.two #closetRacks { row-gap: 7px; }
    #closet.eight.two #closetRacks button { overflow: hidden; }
    #closet.eight.two #closetRacks canvas:not(:only-child) { object-position: 0 50%; }
    #closet.eight.two #closetRacks span + canvas { transform: translate(-10%, 6%) scale(1.25); transform-origin: 0 0; }
    #closet.eight.two #closetRacks span { right: 6px; top: 0; bottom: 5%; justify-content: flex-end; gap: 2px; font-size: 15px; }
  }
  @media (orientation: landscape) and (max-height: 310px) and (max-width: 600px) { #closet.eight.two #closetRacks span + canvas { transform: translate(-14%, 0); } }      /* here the cloth would cover the coin */
  @media (orientation: landscape) and (max-width: 640px) { #closetSays { font-size: 18px; } #closetBack span { display: none; } #closetBack { width: 48px; justify-content: center; }
    #closetRacks.four { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); align-content: stretch; } }

  /* a tablet or a computer */
  @media (min-width: 700px) and (min-height: 561px) {
    #closet { gap: 16px 28px; padding: 20px 28px 26px; --tile: min(170px, calc((100vw - 110px) / 4)); }
    #closetSays { font-size: 30px; }
    #closetXochi { width: 76px; height: 76px; }
    #closetKinds { gap: 12px; }
    #closetKinds button { height: 60px; flex-basis: 84px; }
    #closetKinds button.name { height: 60px; }
    #closetKinds button.colors { height: 60px; flex: 0 0 72px; }
    #closetKinds.names { gap: 4px 10px; }
    #closet:not(.two) #closetKinds b { display: block; }
    #closetKinds canvas { width: 46px; height: 46px; }
    #closetKinds :is(p, button.pay) { font-size: 26px; }
    #closetRacks { gap: 18px; }
    #closetRacks canvas.how { width: 48px; height: 48px; }
    #closetRacks span { font-size: 24px; bottom: 10px; }
  }
  @media (orientation: portrait) and (min-width: 700px) and (min-height: 561px) {
    #closet { grid-template: "head" 80px "glass" minmax(0, 1fr) "kinds" 62px "racks" auto / minmax(0, 1fr); }
    #closet.eight { grid-template: "head" 80px "glass" minmax(0, 1fr) "racks" auto / minmax(0, 1fr); }
    #closet.eight #closetMirror { --below: 160; }
    #closet.eight #closetKinds { height: 130px; margin: 0 40px 30px; }
    #closet.eight #closetKinds p { height: 60px; }
    #closet.eight.guest #closetKinds { margin-bottom: 82px; }
  }
  @media (orientation: landscape) and (min-width: 700px) and (max-width: 900px) and (min-height: 561px) { #closetSays { font-size: 21px; } #closetXochi { width: 60px; height: 60px; } }      /* a small window: the words have less room */
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 561px) {
    #closet { grid-template: "glass head" 80px "glass kinds" 64px "glass racks" minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1.15fr); }
    #closetRacks { grid-auto-rows: minmax(0, 210px); align-content: center; }
    #closetRacks.four { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(0, 280px); }
    #closet:is(.eight, .eight.two) { grid-template: "glass head" 80px "glass kinds" 130px "glass racks" minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1.15fr); }
  }`;

  const parts = {};                // the pieces of the page, by their name: parts.mirror, parts.racks ...
  let tiles = [];                  // [{ piece, button, brush }]
  let person = null;               // who is in the mirror
  let goBack = null;               // what Back does
  let trying = "";                 // "leggings olive": you look at it in the mirror, and it is not yours yet
  let newOnes = new Set();         // pieces that glow, because you did not touch them yet
  let talk = { lines: [""], since: 0 };                    // what Xochi says
  let act = { name: "", since: 0 }, hopAt = -9, sparks = [];
  let tapped = { id: "", at: -9999 }, rowAt = -9999;       // the last tile, and when the row under the mirror changed. For very quick second taps
  let rowWide = 0;                 // how wide the row under the mirror was when the names were fitted
  let below = 0;                   // how high your feet are over the edge of the mirror. Is a row of buttons standing on its floor? Then you stand higher, and nothing covers your shoes

  // ---------- open and close ----------

  // back: what the Back button does. Without it you go to My room.   gift: this came out of the box just now, so you have it on already.
  function open(back = null, gift = "") {
    person = whoIsHere();
    if (!person) return;
    if (!parts.page) buildPage();
    hearBox("wear");
    give(...earned());
    goBack = back || backToMyRoom;
    const { full, looks, on } = boxes.wear;
    newOnes = new Set(isQuiet() ? [] : full.slice(looks));      // after a hard chapter nothing glows. It glows next time
    Sound.play(newOnes.size ? "sticker" : "select");
    const first = gift || (!looks && !on[person.look.uid] && has("lsp") ? "lsp" : "");      // the very first time the shirt is on you already
    if (first) setOn(person, "top", goodWords(first));
    trying = "";
    tapped = { id: "", at: -9999 };
    act = { name: "", since: clock };
    sparks = [];
    hopAt = -9;
    makeTiles();
    tell(helloWords(gift));
    newOnes.delete(first);                                 // you have it on, so you saw it
    showAll();
    setScene("closet");
  }

  // What Xochi says when only one piece is new.
  const ONE_NEW = { lsp: "A shirt for you!", xlong: "A shirt for you!", state: "A shirt for you!", tank: "A tank top for you!", hoodie: "A hoodie for you!" };

  function helloWords(gift) {
    const { wear } = boxes, howMany = piecesHere().length;
    if (gift && has("state")) return "A hoodie and a shirt for you!";       // both were in the box
    if (gift || newOnes.size === 1) return ONE_NEW[gift || [...newOnes][0]] || "Something new for you!";
    if (newOnes.size) return "These are all yours!";
    if (isQuiet() || tiles.some(({ piece }) => !has(piece.id)) || wear.told >= howMany) return "Go on. Try something on!";
    wear.told = howMany;
    return "Full! All of them are yours.";
  }

  function close() {
    trying = "";
    if (!isQuiet()) boxes.wear.looks = boxes.wear.full.length;
    keepBox("wear");
    if (MY_NEWS.includes(roomNews.now)) roomNews.now = roomNews.now.after ? { hello: roomNews.now.after } : null;      // you saw it. In the room Xochi says something else now
    Sound.play("select");
    parts.mirror.width = parts.mirror.height = 0;          // the biggest picture of the page. My room needs the memory now
    goBack();
  }

  // Whose clothes are these? Your hero, if you made them. Else the person of your Story, else the last one you made.
  function lookHere() {
    const people = Me.people();
    return chosenHero && chosenHero.me ? chosenHero.look : people[Story.mySlot()] || people[Me.now()] || null;
  }
  function whoIsHere() {
    const look = lookHere();
    return !look || chosenHero.me ? look && chosenHero : Me.hero(look, "me-" + (Me.byUid(look.uid).slot + 1));
  }

  // ---------- building the page, once ----------

  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v6h10v6H12v6L2 12z"/></svg>';

  function buildPage() {
    const page = document.createElement("section"), style = document.createElement("style");
    page.id = "closet";
    page.className = "menu page";
    page.hidden = true;
    page.innerHTML = `
      <div id="closetGlass"><canvas id="closetMirror" role="img"></canvas><button id="closetPlay">Play as me</button></div>
      <div id="closetRacks"></div>
      <div id="closetKinds"></div>
      <div id="closetHead"><canvas id="closetXochi" width="152" height="152"></canvas><h2 id="closetSays" aria-live="polite"></h2><button id="closetBack" class="home" aria-label="Back">${ARROW}<span>Back</span></button></div>`;
    style.textContent = LOOK;
    document.head.append(style);
    document.body.insertBefore(page, document.getElementById("card"));
    parts.page = page;
    for (const name of ["Mirror", "Play", "Racks", "Kinds", "Xochi", "Says", "Back"]) parts[name.toLowerCase()] = page.querySelector("#closet" + name);
    onTap(parts.back, close);
    onTap(parts.play, playAsMe);
    parts.mirror.onclick = () => { if (!tooEarly()) startAct("turn"); };
  }

  // The tap that opened the page may be a quick double tap. The second one is not for this page.
  function tooEarly() { return performance.now() - justNow < SLEEPS; }
  function onTap(button, action) { button.onclick = () => { if (!tooEarly()) { Sound.unlock(); action(); } }; }

  function paper(wide, tall, name = "") {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: wide, height: tall, className: name });
    return canvas;
  }

  function makeTiles() {
    tiles = piecesHere().map(piece => {
      const button = document.createElement("button"), picture = paper(...TILE);
      button.append(picture);
      onTap(button, () => tapTile(piece));
      return { piece, button, brush: picture.getContext("2d"), painted: "" };
    });
    parts.racks.replaceChildren(...tiles.map(tile => tile.button));
    parts.racks.className = tiles.length > 4 ? "" : "four";
    parts.page.classList.toggle("eight", tiles.length > 4);
  }

  // ---------- what you see ----------

  function showAll() {
    tiles.forEach(showTile);
    showKinds();
    parts.play.hidden = person.id === chosenHero.id;
    parts.page.classList.toggle("guest", !parts.play.hidden);
    parts.mirror.setAttribute("aria-label", mirrorWords());
  }

  // For somebody who can not see the mirror.
  function mirrorWords() {
    if (trying) return "Me, trying on: " + pieceOf(trying).name;
    const names = Object.values(wears(person)).filter(Boolean).map(words => pieceOf(words).name + (hasName(words) ? ": " + kindIn(words) : ""));
    return "Me, wearing: " + (names.join(", ") || "my own clothes");
  }

  // What the person in the mirror has on, with the piece you only try.
  function onNow() {
    const on = wears(person);
    return trying ? { ...on, [pieceOf(trying).part]: trying } : on;
  }

  const isOn = piece => Object.values(onNow()).some(words => words && pieceOf(words) === piece);
  const isWaiting = piece => !has(piece.id) && !piece.price;                  // not yet: first something has to happen

  // The words of a piece as this person had it last: "lsp waffle". Never had it on? Then the first kind.
  function shownWords(piece, look = person.look) {
    const { top, bottom, kinds = {} } = boxes.wear.on[look.uid] || {}, on = [top, bottom].find(words => words && pieceOf(words) === piece);
    return goodWords(on || piece.id + " " + kinds[piece.id]);
  }

  // Is there the name of a state on it?
  const hasName = words => Boolean(pieceOf(words).state) && kindIn(words) !== "noName";

  function showTile(tile) {
    const { piece, button } = tile, mine = has(piece.id), waits = isWaiting(piece), words = shownWords(piece), on = isOn(piece);
    button.className = waits ? "wait" : on ? "on" : newOnes.has(piece.id) ? "new" : "";
    button.setAttribute("aria-pressed", on);
    button.setAttribute("aria-label", piece.name + (mine ? "" : waits ? ", not yet" : ", " + piece.price + " coins"));
    const key = [words, mine, waits].join();
    if (tile.painted === key) return;
    tile.painted = key;
    paintTile(tile.brush, words, waits ? 0.32 : 1, mine || waits ? 1.5 : 1);         // with a price it is smaller, so the number has its own place, on a small phone too
    for (const old of button.querySelectorAll(".how, span")) old.remove();
    if (waits) button.append(howPicture(piece));
    else if (!mine) button.prepend(coinWords(piece.price, "span"));
  }

  const TILE = [210, 240];         // the paper of one tile

  function paintTile(brush, words, strong, size) {
    brush.clearRect(0, 0, ...TILE);
    brush.save();
    brush.globalAlpha = strong;
    brush.lineCap = brush.lineJoin = "round";
    brush.translate(TILE[0] / 2, 36 * size + 2);
    brush.scale(size, size);
    Cloth.hang(brush, words);
    brush.restore();
  }

  // A small picture of how a piece comes: the sticker, or the card of Sweat Fest.
  function howPicture(piece) {
    const picture = paper(120, 120, "how"), brush = picture.getContext("2d"), chapter = CHAPTERS[piece.comes];
    if (!chapter) { drawSticker(brush, STICKERS.findIndex(one => one.id === piece.comes), true); return picture; }
    brush.beginPath();
    brush.arc(60, 60, 52, 0, 7);
    brush.save();
    brush.clip();
    chapter.picture(brush, 120, 120);
    brush.restore();
    brush.beginPath();
    brush.arc(60, 60, 52, 0, 7);
    brush.lineWidth = 8;
    brush.strokeStyle = "#ffffff";
    brush.stroke();
    return picture;
  }

  // A coin and a number.
  function coinWords(howMany, tag) {
    const box = document.createElement(tag);
    box.append(document.createElement("i"), String(howMany));
    return box;
  }

  // You tap "Yes!" twice, very quickly? Then the second tap must not pick a color.
  function rowIsAwake() { return performance.now() - rowAt > TILE_SLEEPS; }

  // The row under the mirror. You only try something? Then it asks. Else it shows the kinds of what you have on.
  function showKinds() {
    const kinds = trying ? [] : Object.values(wears(person)).filter(words => words && Object.keys(pieceOf(words).kinds).length > 1), key = trying + kinds.join() + savings.coins;
    const box = parts.kinds, wasAsking = box.classList.contains("asks"), old = box.contains(document.activeElement) && document.activeElement.getAttribute("aria-label");
    if (box.dataset.key === key) return;
    if (box.classList.toggle("asks", Boolean(trying)) !== wasAsking) rowAt = performance.now();
    box.dataset.key = key;
    const names = kinds.some(words => pieceOf(words).state);
    box.classList.toggle("names", names);
    box.replaceChildren(...(trying ? askWords() : kinds.flatMap((words, number) => pieceOf(words).state ? nameButtons(words) : names ? colorsButton(words) : kindButtons(words, number))));
    fitNames();
    const same = old && [...box.children].find(one => one.getAttribute("aria-label") === old);
    if (same) same.focus();                                // with keys the ring stays where it was
  }

  function kindButtons(words, number) {
    const piece = pieceOf(words);
    return Object.keys(piece.kinds).map((kind, i) => {
      const button = document.createElement("button"), picture = paper(80, 80), isIt = words === piece.id + " " + kind;
      paintSwatch(picture.getContext("2d"), piece.kinds[kind], kind);
      button.append(picture);
      button.className = (isIt ? "on " : "") + (number && !i ? "next" : "");      // next: a little space between shirts and leggings
      button.setAttribute("aria-label", piece.name + ": " + (Cloth.KIND_NAMES[kind] || kind));
      button.setAttribute("aria-pressed", isIt);
      onTap(button, () => { if (rowIsAwake()) tapKind(piece, kind); });
      return button;
    });
  }

  // The names of the states, all at once. You pick one, or none.
  function nameButtons(words) {
    const piece = pieceOf(words), buttons = STATES.map((name, i) => {
      const button = document.createElement("button"), isIt = kindIn(words) === name;
      button.append(name);
      button.lang = "es";
      button.className = "name" + (i < 3 ? "" : " low") + (isIt ? " on" : "");
      button.setAttribute("aria-label", name);
      button.setAttribute("aria-pressed", isIt);
      onTap(button, () => { if (rowIsAwake()) tapName(piece, name); });
      return button;
    });
    buttons.splice(3, 0, document.createElement("b"));
    return buttons;
  }

  // Beside the names there is room for one more button. So the leggings have all their colors on one: each tap is the next color.
  function colorsButton(words) {
    const piece = pieceOf(words), kinds = Object.keys(piece.kinds), next = kinds[(kinds.indexOf(kindIn(words)) + 1) % kinds.length];
    const button = document.createElement("button"), picture = paper(80, 80), brush = picture.getContext("2d");
    kinds.forEach((kind, i) => {
      brush.save();
      brush.translate([20, 0, 40][i], [0, 36, 36][i]);
      brush.scale(0.5, 0.5);
      paintSwatch(brush, piece.kinds[kind], kind);
      brush.restore();
    });
    button.append(picture);
    button.className = "colors";
    button.setAttribute("aria-label", piece.name + ": another color");
    onTap(button, () => { if (rowIsAwake() && !isSecondTap("colors")) tapKind(piece, next); });
    return button;
  }

  // Every phone has other letters. The names are as big as they fit, and all six are the same size.
  function fitNames() {
    const { kinds } = parts;
    if (!kinds.classList.contains("names")) return;
    const fits = () => kinds.scrollWidth <= kinds.clientWidth && new Set([...kinds.querySelectorAll("button")].map(one => one.offsetTop)).size <= (kinds.clientHeight < 90 ? 1 : 2);      // how many lines have room
    for (let size = 22; size > 10; size -= 0.5) {
      kinds.style.setProperty("--letters", size + "px");
      if (fits()) return;
    }
    if (parts.page.classList.contains("two")) return;
    parts.page.classList.add("two");                       // a phone with very wide letters: then two lines, too
    fitNames();
  }

  // A round piece of cloth.
  function paintSwatch(brush, color, kind) {
    brush.beginPath();
    brush.arc(40, 40, 34, 0, 7);
    brush.fillStyle = color;
    brush.fill();
    brush.save();
    brush.clip();
    if (kind === "waffle") Cloth.waffle(brush, 0, 0, 80, 80, 13);      // the same soft squares as on the shirt, only bigger
    brush.restore();
    brush.lineWidth = 7;
    brush.strokeStyle = INK;
    brush.stroke();
  }

  // "Yes! 60" and beside it what is in your purse. Not enough? Then only the purse.
  function askWords() {
    const { price } = pieceOf(trying), purse = coinWords(savings.coins, "p");
    purse.setAttribute("aria-label", "You have " + savings.coins + " coins");
    if (savings.coins < price) return [purse];
    const yes = document.createElement("button");
    yes.className = "pay";
    yes.setAttribute("aria-label", "Yes! " + price + " coins");
    yes.append("Yes!", document.createElement("i"), String(price));
    onTap(yes, () => { if (rowIsAwake()) pay(); });
    return [yes, purse];
  }

  // Xochi says it. Something long comes one sentence after the other.
  function tell(words) {
    talk = { lines: words.length > LONG_WORDS ? words.match(/[^.!?]+[.!?]*/g).map(one => one.trim()) : [words], since: clock };
    parts.says.textContent = talk.lines[0];
  }

  // ---------- what you tap ----------

  // A very quick second tap on the same thing does not count.
  function isSecondTap(id) {
    const now = performance.now(), again = tapped.id === id && now - tapped.at < TILE_SLEEPS;
    if (!again) tapped = { id, at: now };
    return again;
  }

  function tapTile(piece) {
    const wasTrying = trying, wasUnder = wasTrying && pieceOf(wasTrying).part === piece.part;      // your own piece was under the one you tried. So a tap on it brings it back
    if (isSecondTap(piece.id)) return;
    newOnes.delete(piece.id);
    trying = "";                                           // every tap ends the try-on
    if (isWaiting(piece)) notYet(piece);
    else if (wasTrying && pieceOf(wasTrying) === piece) takeOff("Go on. Try something on!");
    else if (!has(piece.id)) tryOn(piece);
    else if (isOn(piece) && !wasUnder) { setOn(person, piece.part, ""); takeOff("Your own is nice, too."); }
    else putOn(piece, shownWords(piece));
    showAll();
  }

  function putOn(piece, words) {
    const { kinds = {} } = boxes.wear.on[person.look.uid] || {}, knows = piece.id in kinds;      // you had it on before
    setOn(person, piece.part, words);
    Sound.play("pop");
    celebrate(piece, words);
    tell(knows && piece.unpicked && !hasName(words) ? piece.unpicked : saysOf(piece, words));      // you like it with only the X? Then nobody asks again
  }

  const saysOf = (piece, words) => hasName(words) ? piece.picked : (piece.kindSays || {})[kindIn(words)] || piece.says;

  function takeOff(words) {
    Sound.play("tick");
    tell(words);
  }

  function notYet(piece) {
    Sound.play("tick");
    tell(piece.hint);
    const { button } = tiles.find(tile => tile.piece === piece);
    button.classList.remove("no");
    setTimeout(() => button.classList.add("no"), 20);      // it wiggles
    setTimeout(() => button.classList.remove("no"), 600);
  }

  function tapKind(piece, kind) {
    const words = piece.id + " " + kind;
    if (wears(person)[piece.part] === words) return;
    setOn(person, piece.part, words);
    Sound.play("bubble");
    celebrate(piece, words);
    tell(saysOf(piece, words));
    showAll();
  }

  // Tap a name, and it is on the shirt. Tap it again, and only the X is left.
  function tapName(piece, name) {
    if (isSecondTap(name)) return;
    const isOff = wears(person)[piece.part] === piece.id + " " + name;
    tapKind(piece, isOff ? "noName" : name);
    if (isOff) tell(piece.unpicked);
  }

  // You see it in the mirror. Nothing is saved and nothing is paid.
  function tryOn(piece) {
    lookInPurse();
    trying = shownWords(piece);
    Sound.play(savings.coins < piece.price ? "nocoins" : "pop");
    hopAt = clock;
    tell(askingFor(piece));
  }

  // "Take them?", or how many coins you still need.
  function askingFor({ price, asks }) {
    const missing = price - savings.coins;
    return missing > 1 ? missing + " more coins!" : missing === 1 ? "One more coin!" : asks;
  }

  // "Yes!" First look again: maybe you bought it in another tab a moment ago. Nobody pays twice.
  // First the piece is saved, and then the coins go. Is the browser full, so it can not save? Then you keep your coins, and the piece is yours until you close the page. Xochi says so.
  function pay() {
    const words = trying, piece = pieceOf(words);
    if (!piece) return;
    let line = piece.thanks;
    hearBox("wear");
    if (!has(piece.id)) {
      lookInPurse();
      if (savings.coins < piece.price) { tryOn(piece); return showAll(); }
      if (give(piece.id)) payCoins(piece.price); else line = BORROW;
    }
    trying = "";
    if (parts.kinds.contains(document.activeElement)) tiles.find(tile => tile.piece === piece).button.focus();      // the button "Yes!" goes away. With keys the white ring is on your new piece now
    setOn(person, piece.part, words);
    Sound.play("buy");
    celebrate(piece, words);
    tell(line);
    showAll();
  }

  // You played as somebody else. One tap, and you are the person in the mirror.
  function playAsMe() {
    pickHero(person);
    startAct("wave");
    showAll();
  }

  // ---------- the mirror ----------

  // PLUG_PAGES: game.js calls this for every picture while the page is open.
  PLUG_PAGES.closet = (now, passed) => {
    const { mirror, says } = parts, line = talk.lines[Math.min(talk.lines.length - 1, Math.floor((now - talk.since) / 2.2))];
    if (says.textContent !== line) says.textContent = line;
    drawXochi(now);
    const sharp = Math.min(2, devicePixelRatio || 1), wide = Math.round(mirror.clientWidth * sharp), tall = Math.round(mirror.clientHeight * sharp);
    if (!wide || !tall) return;
    if (mirror.width !== wide || mirror.height !== tall || rowWide !== parts.kinds.clientWidth) {
      Object.assign(mirror, { width: wide, height: tall });
      rowWide = parts.kinds.clientWidth;
      parts.page.classList.toggle("two", rowWide < 530);      // a phone on its side: are six names too much for one line? Then the row has two, all the time
      below = 0;
      fitNames();
    }
    const goal = feetAt(tall, sharp), still = !below || calmMotion || Math.abs(goal - below) < 1;
    below = still ? goal : below + (goal - below) * Math.min(1, (passed || 0) * 10);      // a row comes or goes: you step back or forward, softly
    const scale = Math.min((tall - below) / 360, wide / 250, 2 * sharp), floor = (tall - below) / scale;
    const room = { wide: wide / scale, tall: tall / scale, floor }, brush = mirror.getContext("2d");
    brush.setTransform(scale, 0, 0, scale, 0, 0);
    brush.lineCap = brush.lineJoin = "round";
    paintWall(brush, room, still);
    drawMe(brush, room, now);
    drawSparks(brush, room, Math.min(0.05, passed || 0));
    paintFrame(brush, room);
  };

  // How high over the edge do your feet stand? --below (in LOOK) is for two lines of names. One line of buttons needs less.
  function feetAt(tall, sharp) {
    const { mirror, kinds } = parts, names = parseFloat(getComputedStyle(mirror).getPropertyValue("--below")) || 0;
    const rows = !kinds.children.length ? 0 : kinds.classList.contains("names") ? 1 : 0.76;
    return Math.max(tall / 10, names * rows * sharp);
  }

  function paintWall(brush, { wide, tall, floor }, still) {
    const box = (color, x, y, w, h) => { brush.fillStyle = color; brush.fillRect(x, y, w, h); };
    box("#f7e6c8", 0, 0, wide, tall);
    box("#fbeed6", 0, 0, wide, floor - 130);
    box("#d9b184", 0, floor - 40, wide, tall - floor + 40);
    box("#fff8ea", 0, floor - 56, wide, 14);
    box(INK, 0, floor - 43, wide, 3.5);
    for (const y of [-18, 8, 34, 66, 104]) box("rgba(122, 74, 40, 0.28)", 0, floor + y, wide, 2);
    if (!flags.page || still && flags.wide !== wide) paintFlags(wide);
    brush.drawImage(flags.page, 0, 0, wide, FLAGS.high);
    if (wide > 330 && railNow().list.some(Boolean)) hangRail(brush, railNow().list, wide * 0.15, floor - 12, 95, 1.6);
    Art.kit.glow(brush, wide / 2, floor - 150, 210, "255, 250, 225", 0.8);
  }

  // Papel picado under the ceiling: small paper flags with holes in them. Painted once.
  const FLAGS = { high: 62, wide: 38, tall: 27, colors: ["#f2726f", "#ffd23f", "#3fb5a3", "#f59ac0", "#8a6fd1", "#ff9f43"] };
  const flags = { page: null, wide: 0 };

  function paintFlags(wide) {
    const howMany = Math.ceil(wide / (FLAGS.wide + 6)), step = wide / howMany, sag = x => 14 + 60 * (x / wide) * (1 - x / wide);
    if (flags.page) flags.page.width = flags.page.height = 0;
    Object.assign(flags, { wide, page: blankPage(Math.ceil(wide * SHARP), FLAGS.high * SHARP) });
    const { brush } = flags.page;
    brush.scale(SHARP, SHARP);
    brush.lineCap = brush.lineJoin = "round";
    HeroKit.bend(brush, [0, 14, wide / 2, 44, wide, 14], 2.4, INK);
    for (let i = 0; i < howMany; i++) paintFlag(brush, (i + 0.5) * step, sag((i + 0.5) * step), FLAGS.colors[i % FLAGS.colors.length]);
  }

  function paintFlag(brush, x, y, color) {
    const half = FLAGS.wide / 2, { tall } = FLAGS;
    brush.beginPath();
    Art.kit.polygon(brush, [x - half, y, x + half, y, x + half, y + tall, x + half * 0.6, y + tall - 6, x + half * 0.2, y + tall + 1, x - half * 0.2, y + tall - 6, x - half * 0.6, y + tall + 1, x - half, y + tall - 5]);
    brush.fillStyle = color;
    brush.fill();
    brush.lineWidth = 2;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.globalCompositeOperation = "destination-out";      // scissors: here you see the wall
    brush.beginPath();
    Art.kit.star(brush, x, y + 11, 6, 6.4, 3, 0);
    for (const side of [-1, 1]) for (const [far, down] of [[12, 6], [12, 15]]) { brush.moveTo(x + side * far + 2, y + down); brush.arc(x + side * far, y + down, 2, 0, 7); }
    brush.fill();
    brush.globalCompositeOperation = "source-over";
  }

  // The same wooden frame as the mirror where you made yourself, and two stripes of light on the glass.
  function paintFrame(brush, { wide, tall }) {
    brush.fillStyle = "rgba(255, 255, 255, 0.17)";
    for (const [x, thick] of [[wide * 0.1, 30], [wide * 0.1 + 44, 11]]) {
      brush.beginPath();
      Art.kit.polygon(brush, [x + 60, 0, x + 60 + thick, 0, x - 60 + thick, tall * 0.62, x - 60, tall * 0.62]);
      brush.fill();
    }
    for (const [inset, thick, color] of [[5, 10, "#e2a65e"], [2.5, 3, "#f6cf95"], [11, 3, INK]]) {
      brush.strokeStyle = color;
      brush.lineWidth = thick;
      brush.strokeRect(inset, inset, wide - inset * 2, tall - inset * 2);
    }
  }

  const bigness = () => BIG * Math.pow(80 / (person.size || 64), 0.3);       // tall people are a little taller, and everybody fits

  function drawMe(brush, { wide, floor }, now) {
    const hop = calmMotion ? 0 : Math.max(0, Math.sin(Math.min(1, (now - hopAt) / 0.38) * Math.PI)) * 20, size = bigness();
    brush.save();
    brush.translate(wide / 2, floor + 8);
    Maker.paintMat(brush, Me.matColor(person.look), 214, 32);
    brush.translate(0, -8);
    brush.fillStyle = "rgba(43, 27, 51, 0.22)";
    brush.beginPath();
    brush.ellipse(0, 2, 56 - hop, 8, 0, 0, Math.PI * 2);
    brush.fill();
    brush.scale(size * turnNow(now), size);
    drawAnyHero(brush, Cartoons.cutOut(dressIn(person, onNow())), { ...howIStand(now), y: -hop / size }, now);      // cut out: small pages are painted much faster than big empty ones
    brush.restore();
  }

  function startAct(name) { act = { name, since: clock }; }

  // Every few seconds one small thing, and never the same one twice.
  function howIStand(now) {
    const gone = now - act.since, names = Object.keys(ACTS);
    if (!calmMotion && gone > (ACTS[act.name] || 0) + ACT_EVERY) startAct(names[(names.indexOf(act.name) + 1) % names.length]);
    if (gone > ACTS[act.name] || calmMotion) return actor("stand", now);
    if (act.name === "dance") return actor("dance", now);
    return act.name === "wave" ? { ...actor("stand", now), pose: "wave", from: "stand", blend: Math.min(1, gone * 5, (ACTS.wave - gone) * 5) } : actor("stand", now);
  }

  // 1 looks right, -1 looks left, like a paper puppet on a stick. The words on the shirt read right on both sides.
  function turnNow(now) {
    const gone = now - act.since, all = ACTS.turn, flip = 0.24;
    if (act.name !== "turn" || gone > all) return 1;
    if (calmMotion) return -1;
    const part = Math.min(1, gone / flip, (all - gone) / flip);
    return Math.cos(Math.max(0, part) * Math.PI) || 0.01;
  }

  // ---------- stars ----------

  function celebrate(piece, words) {
    hopAt = clock;
    const color = colorOfPiece(words) || piece.kinds[kindIn(words)], howMany = calmMotion ? 5 : STARS;
    for (let i = 0; i < howMany; i++) {
      const angle = i / howMany * Math.PI * 2 + Math.random(), speed = 110 + Math.random() * 130;
      sparks.push({ x: Math.cos(angle) * 46, up: (piece.part === "top" ? 150 : 80) - Math.sin(angle) * 30, vx: Math.cos(angle) * speed, vy: 60 - Math.sin(angle) * speed,
                    life: 0.6 + Math.random() * 0.3, size: 7 + Math.random() * 7, color: [color, YELLOW, CREAM][i % 3] });
    }
  }

  function drawSparks(brush, { wide, floor }, passed) {
    brush.lineWidth = 1.8;
    brush.strokeStyle = INK;
    for (const one of sparks) {
      Object.assign(one, { life: one.life - passed, x: one.x + one.vx * passed, up: one.up + one.vy * passed, vy: one.vy - 420 * passed });
      brush.globalAlpha = Math.max(0, Math.min(1, one.life * 4));
      brush.beginPath();
      Art.kit.star(brush, wide / 2 + one.x, floor - one.up, 5, one.size, one.size * 0.45, one.life * 4);
      brush.fillStyle = one.color;
      brush.fill();
      brush.stroke();
    }
    brush.globalAlpha = 1;
    sparks = sparks.filter(one => one.life > 0);
  }

  // Xochi beside the words. A small hop when a new sentence comes.
  function drawXochi(now) {
    const brush = parts.xochi.getContext("2d"), since = now - talk.since, hop = calmMotion || since > 0.4 ? 0 : Math.sin(since / 0.4 * Math.PI) * 9;
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.clearRect(0, 0, 152, 152);
    brush.translate(76, 142 - hop);
    brush.scale(1.6, 1.6);
    drawAnyHero(brush, buildPreset(HEROES.find(one => one.id === "mascot")), actor(since < 1.2 && !calmMotion ? "happy" : "stand", now), now);
  }

  // ---------- keys ----------

  // The arrow keys walk from button to button, like the stick of a controller. Escape goes back.
  addEventListener("keydown", event => {
    if (typeof scene === "undefined") return;                                      // the files are still coming. Then there is no scene yet
    if (scene !== "closet" || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.repeat && ["Enter", "NumpadEnter", "Space"].includes(event.code)) return event.preventDefault();      // held down: that is one tap, or the shirt goes on and off all the time
    const way = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.code];
    if (!way && event.code !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (way) moveRing(way); else goBackOnePage();
  }, true);


  // ---------- two open tabs ----------

  // The other tab changed something? Then this page shows it, too. saves.js looked into the box just before.
  addEventListener("storage", event => {
    if (typeof scene === "undefined") return;                                      // a page that closes still saves, and the new one hears it while its files are coming
    lookAgain();
    if (roomNews.now && roomNews.now.id === "redBox" && !boxWaits()) {            // you opened the red box over there. Then nobody talks about it here
      roomNews.now = null;
      standAtWall(clips.near);
    }
    if (scene !== "closet" || !["brinco-wear", "brinco-home"].includes(event.key)) return;
    const piece = trying && pieceOf(trying);
    if (piece && has(trying)) { tell(piece.thanks); trying = ""; }                 // you bought it over there
    else if (piece && talk.lines[0] !== askingFor(piece)) tell(askingFor(piece));  // your coins changed over there
    if (piecesHere().length !== tiles.length) makeTiles();                         // you opened the red box over there
    showAll();
  });


  // ==========================================================
  //  7. PEOPLE CATCH YOUR COLOR
  // ==========================================================

  // Every top has a color that people catch. It is brighter than the cloth: whoever wakes up must look awake.
  // All shirts with a state have the same red.
  function colorOfPiece(words) {
    const { catches = {} } = pieceOf(words) || {};
    return catches[kindIn(words)] || Object.values(catches)[0] || "";
  }

  // The color of the shirt this hero has on right now. Not dressed? Then "".
  function colorOf(hero) { return hero && hero.clothes ? colorOfPiece(hero.clothes.top) : ""; }

  // Always the same people. They only change the color in this level: your class keeps its own clothes.
  plugIn("woke", (world, g, one) => {
    const color = colorOf(heroNow()), { who } = one;
    if (!color || !["yoga", "street"].includes(who.style) || Art.kit.hash(who.number, 77) >= CATCHERS) return;
    one.who = { ...who, top: color, colors: {} };
    burst(world, g.x + one.dx, g.y - 60, 4, [color, CREAM]);
    if (!world.sameShirt) say(world, g.x + one.dx, g.y - 110, "Same as you!");
    world.sameShirt = true;                                // she says it once in each level
  });


  return { dress, ownClothesAt, open, has, give, ready, wears, colorOf, waiting: railCame };
})();
