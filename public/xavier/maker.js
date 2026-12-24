// ============================================================
//  MAKER: the mirror where you make yourself.
//
//  Six steps, one tap each. The round pictures are real small
//  pictures of YOU with that choice. Clothes lie there like in a
//  closet, in your colors. The mirror is a toy, too:
//  tap it and you hop, flick and you turn, slide and you walk.
//  Somebody you saved before can say bye bye here, too.
//
//  What you can choose from (hairdos, colors...) is in me.js.
//  This file only shows it.
// ============================================================

const Maker = (() => {

  // ---------- the seven steps ----------
  // Each step has one or two rows, and each row has one or more groups. Xochi says the words.

  const STEPS = [
    { id: "who",     says: "Who are you today?",          rows: () => [["kind"], ["ready"]] },              // a girl or a boy, and people who are ready to go
    { id: "skin",    says: "Pick what looks like you.",   rows: () => [["skin"]] },
    { id: "hair",    says: "So many hairdos! Try a few.", rows: look => [["hairdo"], hairColors(look)] },
    { id: "face",    says: "Smile! That one.",            rows: () => [["smile"], ["extras"]] },
    { id: "body",    says: "Every body does yoga.",       rows: () => [["tall", "build"], ["legs"]] },
    { id: "clothes", says: "Wear what feels good.",       rows: () => [["top", "topColor"], ["bottom", "bottomColor"], ["shoes"]] },      // one row each, like shelves
    { id: "mat",     says: "And your mat? Last one!",     rows: () => [["mat"]] }
  ];

  // see: which part of you the small picture shows: x, y and how wide, on the 400 by 400 page of a puppet. Glasses, freckles... have one each.
  // dot: this group is a row of colors, and this is what gets painted in that color.   flat: only the shirt, without you in it.
  // act: what you do in the mirror when you pick one.   from: where the sparkles come from.
  const ALL = [200, 208, 436];
  const TELL = 0.27;                   // the three builds look alike when they are small, so their pictures show the difference stronger
  const CLOSE = { roundGlasses: [216, 114, 150], squareGlasses: [216, 114, 150], freckles: [198, 128, 84], lashes: [232, 108, 84],
                  mustache: [216, 134, 116], beard: [210, 146, 150], hearingAid: [180, 112, 112] };
  const GROUPS = {
    kind:        { list: () => Me.KINDS,            see: [206, 94, 320], words: { girl: "Girl", boy: "Boy" }, act: "happy", from: 0.6 },
    ready:       { list: () => Me.readyFor(look.kind).map(one => one.id), see: [206, 172, 520], act: "happy", from: 0.6 },
    skin:        { list: () => count(Me.ME.skin),   see: [210, 122, 156], act: "pop", from: 0.8 },
    hairdo:      { list: () => Me.inOrder(look.kind, "hairdo", names(Me.HAIRDOS)),   see: [202, 98, 302], act: "hop", from: 0.9 },
    hair:        { list: () => count(Me.ME.hair),   dot: "hair",   colors: () => Me.ME.hair, act: "pop", from: 0.9 },
    cover:       { list: () => count(Me.ME.cover),  dot: "cloth",  colors: () => Me.ME.cover, act: "pop", from: 0.9 },
    smile:       { list: () => ["small", "big", "giggle"], see: [212, 134, 124], act: "pop", from: 0.7 },
    extras:      { list: () => Me.inOrder(look.kind, "extras", names(Me.EXTRAS)),    see: CLOSE, act: "pop", from: 0.8 },
    tall:        { list: () => [0, 1, 2],           see: ALL, act: "hop", from: 0.5 },
    build:       { list: () => [0, 1, 2],           see: ALL, act: "hop", from: 0.5 },
    legs:        { list: () => ["shoes", "blade", "wheels"], see: [214, 292, 232], act: "run", from: 0.2 },
    top:         { list: () => ["tank", "tee", "long"], flat: true, act: "happy", from: 0.5 },
    topColor:    { list: () => count(Me.ME.top),    dot: "top",    colors: () => Me.ME.top, act: "pop", from: 0.5 },
    bottom:      { list: () => Me.inOrder(look.kind, "bottom", Me.BOTTOMS), flat: true, act: "run", from: 0.3 },
    bottomColor: { list: () => count(Me.ME.bottom), dot: "bottom", colors: () => Me.ME.bottom, act: "pop", from: 0.3 },
    shoes:       { list: () => count(Me.ME.shoes),  flat: true, act: "run", from: 0.1 },
    mat:         { list: () => count(Me.ME.mat),    see: [202, 306, 250], act: "mat", from: 0.05 }
  };

  const count = colors => colors.map((color, i) => i);
  const names = table => Array.isArray(table) ? table.map(one => one.id || one) : Object.keys(table);

  // A hijab hides all the hair, so only the cloth needs a color. With a cap you still see some hair.
  const TIED = ["puffs", "braids", "tail", "bun"];                           // these have a hair tie, and that has a color, too
  function hairColors(look) {
    if (look.hairdo === "hijab") return ["cover"];
    if (Me.HAIRDOS[look.hairdo].cover) return ["cover", "hair"];
    return TIED.includes(look.hairdo) ? ["hair", "cover"] : ["hair"];
  }

  // Puts one choice on you. Gives back a new look, the old one stays as it was.
  function wear(look, group, value) {
    const { name, uid, skin } = look, you = { name, ...(uid ? { uid } : {}) };
    if (group === "kind" && look.kind === value) return look;
    if (group === "kind") return Me.tidy(untouched ? { ...Me.readyFor(value)[0].look, skin, ...you } : { ...look, kind: value });      // did you make yourself already? Then nothing of it is lost
    if (group === "ready") return Me.tidy({ ...Me.READY.find(one => one.id === value).look, ...you });
    const next = { ...look, extras: [...look.extras] };
    if (group === "extras") next.extras = toggle(next.extras, value);
    else if (group === "legs" && value === "blade") next.legs = look.legs === "bladeRight" ? "bladeLeft" : "bladeRight";      // tap again: the other leg
    else next[group] = value;
    return Me.tidy(next);
  }

  function toggle(extras, name) {
    if (extras.includes(name)) return extras.filter(one => one !== name);
    const glasses = ["roundGlasses", "squareGlasses"];                       // one pair at a time
    return [...extras.filter(one => !(glasses.includes(name) && glasses.includes(one))), name];
  }

  function isOn(look, group, value) {
    if (group === "extras") return look.extras.includes(value);
    if (group === "legs" && value === "blade") return look.legs.startsWith("blade");
    if (group === "ready") return JSON.stringify(wear(look, group, value)) === JSON.stringify(look);
    return look[group] === value;
  }

  // ---------- what we remember while the page is open ----------

  const find = id => document.getElementById(id);
  const page = find("maker"), rowsBox = find("makerRows"), mirror = find("makerMirror"), glass = mirror.getContext("2d");
  let look = null, hero = null, slot = 0, after = null, goBack = null, bye = null;
  let step = 0, title = "", last = "", now = 0;
  let leaving = 0, whatNext = null;    // when this page closes, and what happens then. Nothing here listens in the meantime
  let asking = false;                  // are we asking "Say bye bye?" right now
  let listensAt = 0;                   // buttons on a fresh page wait a moment, so a second fast tap does nothing
  let unfinished = null;               // you left without "That's me!"? Next time you start where you were
  let untouched = false;               // true until you change a part of a fresh person. Then "Girl" and "Boy" may put a whole new look on you
  const before = [];                   // how you were before each change, for the undo arrow
  const choices = {};                  // every round picture we ever made. They are kept
  let toPaint = [];                    // round pictures that need new paint. One per frame, so nothing stutters
  let shown = [];                      // which groups each row shows right now

  // look: who to start with.   slot: 0 to 3, which of the saved people this is.   title: the first words on the page.   last: the words after "That's me!".
  // after(look, slot): what happens after "That's me!".   back: what happens after Back. false means there is no Back button.
  // keys: true when the page was opened with a key. Then the white ring for the arrow keys is there from the start.
  // bye(slot): this person may leave. It happens after "Bye bye", and you take them off the list. Without it there is no such button.
  function open(wish = {}) {
    const people = Me.people(), cameFrom = scene;
    slot = Number.isInteger(wish.slot) ? wish.slot : Math.min(3, people.length);
    look = Me.tidy(wish.look || people[slot] || unfinished || Me.start());
    untouched = !wish.look && !people[slot] && !unfinished;
    after = wish.after || (() => setScene(cameFrom));
    goBack = wish.back || (() => setScene(cameFrom));
    bye = people[slot] && wish.bye || null;
    title = wish.title || "";
    last = wish.last ?? "There you are!";                                    // "" says nothing: then somebody else wants to say it
    find("makerBack").hidden = wish.back === false;
    before.length = leaving = 0;
    room.size = "";                                                          // measure the mirror again
    Object.assign(person, NEW_PERSON, { near: hair().size });
    setScene("maker");
    if (document.activeElement) document.activeElement.blur();              // so Space hops, and does not press a button
    page.classList.toggle("keys", Boolean(wish.keys));
    now = clock;
    person.waitedSince = clock;
    showAsking(false);
    goTo(0);
    waitABit();
  }

  function waitABit() { listensAt = performance.now() + 350; }

  function goTo(number) {
    step = number;
    shown = [];
    cursor.line = 0;
    find("makerSays").textContent = step === 0 && title ? title : STEPS[step].says;
    [...find("makerSteps").children].forEach((button, i) => button.classList.toggle("on", i === step));
    refresh();
    putOnChosen();
  }

  // Something changed: new paint for you, and for every small picture that shows you.
  function refresh() {
    hero = Me.hero(look, "me-mirror");
    fillRows();
    toPaint = [];
    for (const one of onPage()) {
      const on = isOn(look, one.group, one.value);
      one.button.classList.toggle("on", on);
      one.button.setAttribute("aria-pressed", on);
      one.button.hidden = isTaken(one);
      if (one.painted === wanted(one)) continue;
      if (GROUPS[one.group].dot) paint(one); else toPaint.push(one);        // colors are quick, so they are there at once
    }
    paintSteps();
    find("makerUndo").hidden = before.length === 0;
    if (bye) paintBye();
    if (!lineNow() && step < STEPS.length - 1) Object.assign(cursor, { line: lines().length - 1, spot: 0 });      // the row under the cursor is gone
    showCursor();
  }

  // A red tie on a tail is Margarita's.
  function isTaken(one) { return one.group === "cover" && wear(look, "cover", one.value).cover !== one.value; }

  // ---------- the rows of round pictures ----------

  function fillRows() {
    const rows = STEPS[step].rows(look);
    if (shown.length !== rows.length) { rowsBox.textContent = ""; shown = []; }
    rowsBox.dataset.step = STEPS[step].id;
    rowsBox.dataset.kind = rows.length === 1 ? "one" : rows.length === 3 ? "three" : GROUPS[rows[1][0]].dot ? "colors" : "two";
    const fresh = [];
    rows.forEach((groups, i) => {
      if (shown[i] === groups.join()) return;                               // this row is already right
      const row = makeRow(groups);
      if (rowsBox.children[i]) rowsBox.children[i].replaceWith(row); else rowsBox.append(row);
      shown[i] = groups.join();
      fresh.push(row);
    });
    if (fresh.length) airOut();
    for (const row of fresh) slideTo(row, row.querySelector(".on"), true);
  }

  function makeRow(groups) {
    const row = document.createElement("div");
    row.className = "makerRow" + (GROUPS[groups[0]].dot ? " dots" : "");
    groups.forEach((group, i) => {
      if (i > 0) row.append(document.createElement("i"));                   // a thin line between two groups
      for (const value of GROUPS[group].list()) {
        const one = choice(group, value);
        one.button.classList.toggle("on", isOn(look, group, value));
        one.button.hidden = isTaken(one);
        row.append(one.button);
      }
    });
    row.addEventListener("pointerdown", () => clearTimeout(slideLater));      // now your finger moves the row
    row.addEventListener("wheel", event => { if (!event.deltaX) row.scrollLeft += event.deltaY; }, { passive: true });
    return row;
  }

  // Too many pictures for one row? Then they stand closer or wider, until one is cut in half at the edge. So you see that there is more.
  function airOut() {
    const rows = [...rowsBox.children];
    fitLines(rows[0]);
    if (rowsBox.dataset.kind === "three") airOutTogether(rows);              // the clothes are like shelves: all three rows move together
    else for (const row of rows) airOutTogether([row]);
  }

  // Skins and mats stand in lines, and you see all of them at once. On a very small phone the last line would hide behind
  // the step pictures. Then everybody gets a bit smaller, until as many fit next to each other as the page wants (--many in index.html).
  function fitLines(row) {
    rowsBox.style.removeProperty("--pic");
    if (rowsBox.dataset.kind !== "one" || row.scrollHeight <= row.clientHeight + 1) return;
    const { columnGap, paddingLeft } = getComputedStyle(row), many = Number(getComputedStyle(rowsBox).getPropertyValue("--many")) || 4;
    const wide = rowsBox.clientWidth - parseFloat(paddingLeft) * 2 - parseFloat(columnGap) * (many - 1);
    rowsBox.style.setProperty("--pic", Math.max(44, Math.floor(wide / many) - 1) + "px");
  }

  function airOutTogether(rows) {
    const setGap = gap => { for (const row of rows) row.style.gap = gap; };
    setGap("");
    const full = rows.filter(row => row.scrollWidth > row.clientWidth);
    if (!full.length) return;
    const least = full[0].classList.contains("dots") ? 3 : 6;
    let best = 1000, air = least;
    for (let gap = least; gap < least + 10; gap += 0.5) {
      setGap(gap + "px");
      const miss = Math.max(...full.map(missesHalf));
      if (miss < best) { best = miss; air = gap; }
    }
    setGap(air + "px");
  }

  // How far the edges of a row are from the middle of a picture. 0: one is cut exactly in half. An edge with nothing behind it does not count.
  function missesHalf(row) {
    const pictures = [...row.querySelectorAll("button:not([hidden])")], most = row.scrollWidth - row.clientWidth;
    const left = Math.max(0, Math.min(most, middleOf(row.querySelector(".on") || pictures[0]) - row.clientWidth / 2));
    const miss = edge => Math.min(...pictures.map(one => Math.abs(middleOf(one) - edge)));
    return Math.max(left > 0 ? miss(left) : 0, left < most ? miss(left + row.clientWidth) : 0);
  }
  function middleOf(button) { return button.offsetLeft + button.offsetWidth / 2; }

  // Brings a picture to the middle of its row. A new row slides in a little, so you see that there is more.
  let slideLater = 0;
  function slideTo(row, button, isNew) {
    clearTimeout(slideLater);
    if (!button || row.scrollWidth <= row.clientWidth) return;
    const left = middleOf(button) - row.clientWidth / 2;
    if (isNew) row.scrollLeft = left + (calmMotion ? 0 : 90);
    row.scrollTo({ left, behavior: calmMotion ? "auto" : "smooth" });
  }

  // After a tap only a picture near the edge slides, so you see what comes next. The row waits a moment first:
  // tap the same spot twice, and both taps land on the same picture.
  function slideSoon(row, button) {
    const EDGE = 40, box = row.getBoundingClientRect(), it = button.getBoundingClientRect();
    clearTimeout(slideLater);
    if (it.left - box.left < EDGE || box.right - it.right < EDGE) slideLater = setTimeout(() => slideTo(row, button), 450);
  }

  function choice(group, value) {
    const key = group + " " + value;
    if (choices[key]) return choices[key];
    const button = document.createElement("button"), picture = document.createElement("canvas");
    picture.width = picture.height = GROUPS[group].dot ? 100 : 180;
    button.append(picture);
    if (GROUPS[group].words) { button.className = "word"; button.append(GROUPS[group].words[value]); }
    if (GROUPS[group].dot) button.className = "dot";
    button.setAttribute("aria-label", group + " " + (typeof value === "number" ? value + 1 : value));
    const one = { group, value, button, brush: picture.getContext("2d"), painted: "" };
    onTap(button, () => tap(one));
    return choices[key] = one;
  }

  function onPage() {
    return shown.flatMap(groups => groups.split(",")).flatMap(group => GROUPS[group].list().map(value => choice(group, value)));
  }

  function tap(one) {
    if (leaving) return;
    const next = wear(look, one.group, one.value), changed = JSON.stringify(next) !== JSON.stringify(look);
    touched();
    goHome();
    cursor.line = lines().indexOf(one.group);                                // the keyboard cursor follows your finger
    const held = document.activeElement === one.button;                      // you walk with Tab
    if (changed) remember();
    if (one.group === "ready") untouched = true;
    else if (one.group !== "kind" && changed) untouched = false;
    if (next.kind !== look.kind) { shown = []; waitABit(); }                  // the ready people and the hairdos come in another order. A second fast tap must not land on somebody else
    look = next;
    cursor.spot = GROUPS[one.group].list().indexOf(one.value);
    Sound.play(!changed ? "jump" : one.group === "extras" ? (isOn(look, one.group, one.value) ? "sticker" : "pop") : GROUPS[one.group].dot ? "bubble" : "pop");
    act(changed ? GROUPS[one.group].act : "hop");
    if (changed) { sparkle(GROUPS[one.group].from, sparkColor(one)); refresh(); }
    if (held) one.button.focus({ preventScroll: true });
    slideSoon(one.button.parentNode, one.button);
  }

  // The undo arrow goes back one tap at a time.
  function remember() {
    before.push({ look, untouched });
    if (before.length > 60) before.shift();
  }

  function sparkColor(one) {
    const colors = GROUPS[one.group].colors || (Array.isArray(Me.ME[one.group]) ? () => Me.ME[one.group] : null);
    return colors && typeof one.value === "number" ? colors()[one.value] : "#ffd23f";
  }

  // ---------- painting the round pictures ----------

  // How you would look with this choice. The one you wear shows you as you are.
  // Glasses, freckles and the others show only that one thing, so you can tell them apart.
  function lookWith(one) {
    if (one.group === "kind") return { ...Me.readyFor(one.value)[0].look, skin: look.skin };
    if (one.group === "extras") return { ...look, extras: [one.value] };
    return isOn(look, one.group, one.value) ? look : wear(look, one.group, one.value);
  }
  // What has to be on a picture right now. When this changes, the picture needs new paint.
  function wanted(one) {
    const { dot, flat } = GROUPS[one.group];
    return dot || flat ? shapeOf(one) + " " + colorOf(one) : JSON.stringify(lookWith(one));
  }

  // For the pictures without you in them. Shirt colors are painted as the kind of shirt you wear, pants colors as your pants.
  function shapeOf({ group, value }) {
    const dot = GROUPS[group].dot;
    if (dot) return typeof look[dot] === "string" ? look[dot] : dot;         // look.top is the name of your shirt: "tank", "tee" or "long"
    return group === "shoes" ? "shoe" : value;
  }
  function colorOf({ group, value }) {
    if (group === "shoes") return Me.ME.shoes[value];
    return GROUPS[group].dot ? GROUPS[group].colors()[value] : Me.ME[group][look[group + "Color"]];
  }

  function paint(one) {
    const brush = one.brush, size = brush.canvas.width, group = GROUPS[one.group];
    brush.clearRect(0, 0, size, size);
    brush.save();
    if (group.dot || group.flat) {
      brush.scale(size / 100, size / 100);
      brush.lineCap = brush.lineJoin = "round";
      if (group.flat) { brush.translate(14, 14); brush.scale(0.72, 0.72); }
      SHAPES[shapeOf(one)](brush, colorOf(one));
    }
    else paintYou(brush, size, group.see === CLOSE ? CLOSE[one.value] : group.see, clearView(lookWith(one), one.group), one.group);
    brush.restore();
    one.painted = wanted(one);
  }

  // Nothing may hide what the small picture is about.
  function clearView(some, group) {
    return group === "build" ? { ...some, extras: some.extras.filter(one => one !== "beard") } : some;
  }

  function paintYou(brush, size, see, some, group) {
    const you = Me.hero(some, "me-small"), full = group === "tall" ? 80 : you.size;      // only here short people look short
    brush.lineCap = brush.lineJoin = "round";
    brush.translate(size / 2, size / 2);
    brush.scale(size / see[2], size / see[2]);
    if (group === "build") brush.scale(1 + (some.build - 1) * TELL, 1);
    brush.translate(PAGE / 2 - see[0], PAGE_FLOOR - see[1]);
    if (group === "mat") paintMat(brush, Me.ME.mat[some.mat], 290, 92);
    brush.scale(PAGE / full, PAGE / full);
    drawAnyHero(brush, you, actor("stand", 0), 0);
  }

  // Things without you in them: a ball of hair, a folded cloth, and all the clothes. Each on a page of 100 by 100.
  const SHAPES = {
    hair(b, color) {
      const { toy, bend, oval, light, dark } = HeroKit;
      toy(b, color, () => oval(b, 50, 50, 44), () => {
        bend(b, [12, 66, 26, 30, 62, 14], 7, light(color, 0.4));
        bend(b, [24, 86, 34, 46, 80, 24], 5, dark(color, 0.4));
        bend(b, [44, 94, 52, 60, 94, 42], 7, light(color, 0.25));
      }, 7);
    },
    cloth(b, color) {
      const { toy, bend, roundBox, light, dark } = HeroKit;
      toy(b, color, () => roundBox(b, 14, 22, 72, 58, 14), () => {
        bend(b, [14, 42, 50, 50, 86, 42], 5, dark(color, 0.3));
        bend(b, [14, 60, 50, 68, 86, 60], 5, dark(color, 0.3));
        bend(b, [26, 32, 46, 35], 5, light(color, 0.55));
      }, 7);
    },
    tank(b, color) { sew(b, color, [36, 12, 36, 34, 22, 46, 24, 90, 76, 90, 78, 46, 64, 34, 64, 12, 56, 12], [50, 46, 44, 12], [35, 54, 35, 78]); },
    tee(b, color) { sew(b, color, [34, 14, 12, 26, 6, 50, 24, 56, 26, 88, 74, 88, 76, 56, 94, 50, 88, 26, 66, 14], [50, 32, 34, 14], [36, 38, 36, 76]); },
    long(b, color) { sew(b, color, [34, 12, 15, 22, 3, 80, 19, 84, 28, 50, 28, 90, 72, 90, 72, 50, 81, 84, 97, 80, 85, 22, 66, 12], [50, 30, 34, 12], [38, 38, 38, 78]); },
    leggings(b, color) { sew(b, color, [28, 8, 72, 8, 76, 92, 58, 92, 50, 40, 42, 92, 24, 92], [26, 50, 28, 8], [30, 20, 70, 20]); },
    pants(b, color) { sew(b, color, [24, 8, 76, 8, 86, 92, 57, 92, 50, 42, 43, 92, 14, 92], [20, 50, 24, 8], [28, 20, 72, 20]); },
    shorts(b, color) { sew(b, color, [24, 20, 76, 20, 90, 74, 57, 77, 50, 52, 43, 77, 10, 74], [18, 46, 24, 20], [26, 32, 74, 32]); },
    skirt(b, color) {
      sew(b, color, [32, 16, 68, 16, 94, 76], [50, 96, 6, 76], [31, 28, 69, 28]);
      for (const x of [34, 50, 66]) HeroKit.bend(b, [50 + (x - 50) * 0.7, 42, x, 76], 4, HeroKit.dark(color, 0.35));
    },
    shoe(b, color) {
      const { toy, bend, zigzag, WHITE, light } = HeroKit;
      toy(b, color, () => { zigzag(b, [10, 24, 42, 20, 56, 42]); b.quadraticCurveTo(92, 46, 92, 74); b.lineTo(10, 74); b.closePath(); },
        () => { bend(b, [18, 34, 36, 32], 5, light(color, 0.5)); bend(b, [46, 40, 38, 47], 5, WHITE); bend(b, [56, 47, 48, 55], 5, WHITE); }, 8);
      toy(b, WHITE, () => HeroKit.roundBox(b, 7, 64, 87, 17, 8), null, 8);
    }
  };

  // Cuts something out of cloth: straight along the dots, and then one round bend. shine: one light stripe.
  function sew(b, color, dots, lastBend, shine) {
    HeroKit.toy(b, color, () => {
      HeroKit.zigzag(b, dots);
      b.quadraticCurveTo(...lastBend);
      b.closePath();
    }, () => HeroKit.bend(b, shine, 5, HeroKit.light(color, 0.5)), 7);
  }

  // ---------- the seven step pictures ----------
  // They wear your colors: your hand, your smile, your shirt, your mat.

  const STEP_PICTURES = {
    who(b, me) {
      const { toy, oval, roundBox } = HeroKit;
      for (const [x, color] of [[31, "#d9567a"], [69, "#4c86c6"]]) {
        toy(b, color, () => roundBox(b, x - 17, 50, 34, 38, 13), null, 7);
        toy(b, me.skin, () => oval(b, x, 32, 17, 17), null, 7);
      }
    },
    skin(b, me) {
      const { toy, limb, bend, dark } = HeroKit;
      for (const [x, y, tipX, tipY] of [[34, 52, 24, 24], [46, 46, 43, 13], [58, 46, 62, 15], [68, 54, 79, 28]]) limb(b, [x, y, tipX, tipY], 10, me.skin);
      limb(b, [32, 72, 12, 56], 10, me.skin);
      toy(b, me.skin, () => HeroKit.oval(b, 51, 68, 25, 24), () => bend(b, [36, 66, 52, 60, 66, 68], 4, dark(me.skin)), 7);
    },
    hair(b) {
      const { toy, zigzag, bend, WHITE } = HeroKit;
      const teeth = [10, 26, 90, 26, 90, 80];
      for (let x = 82; x > 10; x -= 16) teeth.push(x, 80, x, 52, x - 8, 52, x - 8, 80);
      toy(b, "#ff6b57", () => { zigzag(b, [...teeth, 10, 80]); b.closePath(); }, () => bend(b, [18, 36, 76, 36], 5, WHITE), 7);
    },
    face(b, me) {
      const { toy, oval, spot, buttonEye, WHITE } = HeroKit;
      toy(b, me.skin, () => oval(b, 50, 50, 40), () => { spot(b, 22, 58, 9, 6, "rgba(255, 110, 120, .6)"); spot(b, 78, 58, 9, 6, "rgba(255, 110, 120, .6)"); }, 7);
      buttonEye(b, 35, 40, 6, 9);
      buttonEye(b, 65, 40, 6, 9);
      toy(b, WHITE, () => { b.moveTo(28, 58); b.quadraticCurveTo(50, 66, 72, 58); b.bezierCurveTo(68, 86, 32, 86, 28, 58); b.closePath(); }, null, 6);
    },
    body(b, me) {
      const { toy, limb, oval, roundBox } = HeroKit;
      limb(b, [43, 64, 34, 90], 9, me.bottom);
      limb(b, [57, 64, 66, 90], 9, me.bottom);
      limb(b, [42, 46, 16, 32], 8, me.skin);
      limb(b, [58, 46, 84, 32], 8, me.skin);
      toy(b, me.top, () => roundBox(b, 34, 38, 32, 32, 10), null, 7);
      toy(b, me.skin, () => oval(b, 50, 21, 15), null, 7);
    },
    clothes(b, me) { SHAPES.tee(b, me.top); },
    mat(b, me) {
      const { toy, oval, curve, stroke, INK, light, dark } = HeroKit;
      toy(b, me.mat, () => { b.moveTo(34, 26); b.lineTo(80, 26); b.bezierCurveTo(98, 30, 98, 74, 80, 78); b.lineTo(34, 78); b.closePath(); },
        () => { HeroKit.bend(b, [44, 36, 78, 36], 5, light(me.mat, 0.5)); HeroKit.bend(b, [40, 68, 84, 68], 7, dark(me.mat)); }, 7);
      toy(b, light(me.mat, 0.2), () => oval(b, 32, 52, 20, 26), null, 7);
      stroke(b, INK, 5, () => curve(b, [32, 66, 18, 60, 22, 38, 42, 40, 42, 58, 30, 56]));
    }
  };

  function myColors() {
    return { skin: Me.ME.skin[look.skin], top: Me.ME.top[look.topColor], bottom: Me.ME.bottom[look.bottomColor], mat: Me.ME.mat[look.mat] };
  }

  function paintSteps() {
    const me = myColors();
    [...find("makerSteps").children].forEach((button, i) => {
      const brush = button.firstChild.getContext("2d");
      brush.clearRect(0, 0, 100, 100);
      brush.lineCap = brush.lineJoin = "round";
      brush.save();
      STEP_PICTURES[STEPS[i].id](brush, me);
      brush.restore();
    });
  }

  // The two big buttons have a picture, too: two crossed arrows, and a check mark.
  const BUTTON_PICTURES = {
    makerMix(b) {
      arrow(b, [12, 74, 42, 72, 54, 30, 74, 28], "#17b890");
      arrow(b, [12, 28, 42, 30, 54, 72, 74, 74], "#ff6b57");
    },
    makerDone(b) {
      const check = () => HeroKit.zigzag(b, [18, 54, 41, 77, 83, 24]);
      HeroKit.stroke(b, HeroKit.INK, 32, check);
      HeroKit.stroke(b, "#17b890", 17, check);
    }
  };

  // A bendy arrow. It ends on the last dot and points to the right.
  function arrow(b, dots, color) {
    const { INK, bend, fill, stroke, zigzag } = HeroKit, [x, y] = dots.slice(-2);
    const tip = () => zigzag(b, [x + 20, y, x - 4, y - 17, x - 4, y + 17, x + 20, y]);
    bend(b, dots, 24, INK);
    stroke(b, INK, 12, tip);
    bend(b, dots, 12, color);
    fill(b, color, tip);
  }

  function paintButtons() {
    for (const id in BUTTON_PICTURES) {
      const brush = find(id).querySelector("canvas").getContext("2d");
      brush.lineCap = brush.lineJoin = "round";
      BUTTON_PICTURES[id](brush);
    }
  }

  // ---------- you, in the mirror ----------
  // The room is measured in steps. You are drawn "big" times larger than in a level.

  const HOP = 160, FALL = 850, WALK = 150, HURRY = 260, STROLL = 70;     // how high you hop, how fast you come down, how fast you walk
  const STEP_BACK = 0.84;                                                // at "That's me!" you step back a bit, so all your hair fits in the mirror
  // Big hair needs room. size: you stand back a bit all the time, so it fits under the frame, even when you are tall.
  // side: how far it reaches when you look to the left. There it stays out from under the Back button.
  const BIG_HAIR = { tail: { size: 0.91, side: 16 }, bun: { size: 0.91, side: 16 }, puffs: { size: 0.92, side: 27 },
                     headband: { size: 0.96, side: 21 }, mohawk: { size: 0.92, side: 18 }, curls: { size: 1, side: 21 }, waves: { size: 1, side: 21 } };
  const OTHER_HAIR = { size: 1, side: 18 };
  const FRAME = 13;                                                      // how thick the wooden frame is
  const NEW_PERSON = { x: 0, y: 0, dir: 1, vx: 0, vy: 0, angle: 0, run: 0, onGround: true, spinning: false, happy: false, dancing: false,
                       goal: null, goingHome: false, goingAway: false, act: "", actLeft: 0, spinLeft: 0, pop: 0, mat: 1, near: 1, waitedSince: 0, doneAt: 0 };
  const person = { ...NEW_PERSON };
  const room = { wide: 0, tall: 0, floor: 0, scale: 1, corner: 0, picture: null, size: "" };       // corner: how much of the mirror is under the Back button
  const sparks = [];

  function act(name, howLong) {
    person.pop = 1;
    if (name === "hop") return hop();
    if (name === "mat") { person.mat = calmMotion ? 1 : 0; return hop(); }
    if (name === "pop") return;
    person.act = name;
    person.actLeft = howLong || (name === "run" ? 1 : 0.8);
  }

  function hop() {
    if (!person.onGround) { person.spinLeft = 0.35; person.spinning = true; return; }       // tap again in the air: a turn
    Object.assign(person, { onGround: false, vy: -HOP });
    copyMe("reach");
  }

  function turn(way) {
    Object.assign(person, { dir: way, spinning: true, spinLeft: 0.6, goal: null, act: "" });
    Sound.play("spin");
    copyMe("sway");
  }

  function touched() { person.waitedSince = clock; }

  // Back to your mat, quick! There is something new to look at.
  function goHome() {
    if (Math.abs(person.x) > 2) Object.assign(person, { goal: 0, goingHome: true });
  }

  function hair() { return BIG_HAIR[look.hairdo] || OTHER_HAIR; }

  function movePerson(dt) {
    const p = person, right = Math.max(8, room.wide / 2 / big() - 24);
    const left = Math.max(0, Math.min(right, (room.wide / 2 - Math.max(FRAME, room.corner)) / big() - hair().side));
    const near = leaving && !p.goingAway ? STEP_BACK : hair().size;
    p.near += (near - p.near) * Math.min(1, dt * 14);
    p.pop = Math.max(0, p.pop - dt * 4);
    p.mat = Math.min(1, p.mat + dt * 4);
    p.actLeft -= dt;
    p.spinLeft -= dt;
    if (p.actLeft <= 0) p.act = "";
    if (p.spinLeft <= 0) p.spinning = false;
    p.happy = p.act === "happy";
    p.dancing = p.act === "dance";
    walk(p, dt, left, right);
    if (!p.onGround) {
      p.vy += FALL * dt;
      p.y += p.vy * dt;
      if (p.y >= 0) { Object.assign(p, { y: 0, vy: 0, onGround: true }); Sound.play("step"); }
    }
    dayDream(p);
  }

  function walk(p, dt, left, right) {
    let speed = 0;
    if (p.goingAway) { speed = STROLL; p.dir = 1; right = 1000; }           // bye bye! Out of the picture
    else if (p.spinning && p.onGround) speed = p.dir * 60;
    else if (p.goal !== null) {
      const far = Math.max(-left, Math.min(right, p.goal)) - p.x;
      speed = Math.abs(far) < 1.5 ? 0 : Math.sign(far) * Math.min(p.goingHome ? HURRY : WALK, 40 + Math.abs(far) * 8);
      if (speed) p.dir = Math.sign(speed);
      else if (p.goingHome) Object.assign(p, { goal: null, goingHome: false, dir: 1 });
      else if (Math.abs(p.goal - p.x) > 8) p.dir = Math.sign(p.goal - p.x);      // no room to walk there? You still look at the finger
    }
    p.x = Math.max(-left, Math.min(right, p.x + speed * dt));
    p.vx = p.act === "run" ? p.dir * 240 : speed;                            // running on the spot shows off your shoes
    const steps = Math.floor(p.run / 3);
    p.run += Math.abs(p.vx) * dt * 0.055;
    if (Math.floor(p.run / 3) !== steps && p.onGround) Sound.play("step");
  }

  // Nobody touched anything for a while? You go back to your mat, and then you do something silly.
  function dayDream(p) {
    const waited = clock - p.waitedSince;
    if (finger.id !== null || leaving) return;
    if (waited > 1.6 && p.goal === null) goHome();
    if (waited < 7 || calmMotion) return;
    p.waitedSince = clock;
    act(["dance", "happy", "run"][Math.floor(Math.random() * 3)], 1.4);
  }

  // ---------- the others in the room ----------
  // Four pale people from people.js. They copy what you do, a moment later.

  const MATES = [
    { who: People.make(31, "yoga"), at: -0.43, up: 70, size: 1.35 }, { who: People.make(47, "yoga"), at: -0.3, up: 40, size: 1.55 },
    { who: People.make(12, "yoga"), at: 0.31, up: 40, size: 1.55 },  { who: People.make(58, "yoga"), at: 0.44, up: 70, size: 1.35 }
  ];
  const AIR = "#dfe7ec";

  function copyMe(pose, howLong = 0.9) {
    MATES.forEach((mate, i) => { mate.pose = pose; mate.from = clock + 0.12 + (i * 7 % 4) * 0.07; mate.until = mate.from + howLong; });
  }

  function drawMates(brush) {
    for (const mate of MATES) {
      const x = room.wide * (0.5 + mate.at), y = room.floor - mate.up, busy = mate.pose && clock > mate.from && clock < mate.until;
      const blend = busy ? Math.min(1, (clock - mate.from) * 7, (mate.until - clock) * 7) : 0;
      People.draw(brush, mate.who, busy ? mate.pose : "sit", x, y, clock + mate.at * 9,
        { size: mate.size, flip: mate.at > 0, air: AIR, howMuchAir: 0.35, from: "sit", blend });
    }
  }

  // ---------- drawing the mirror ----------

  function fitMirror() {
    const box = mirror.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
    const wide = Math.round(box.width * sharp), tall = Math.round(box.height * sharp);
    if (!wide || !tall) return false;
    if (room.size === wide + " " + tall) return true;
    mirror.width = wide;
    mirror.height = tall;
    const scale = Math.min(box.height / 400, box.width / 320, 1.3);
    Object.assign(room, { size: wide + " " + tall, scale: scale * sharp, wide: box.width / scale, tall: box.height / scale });
    room.floor = room.tall - 50 - Math.max(0, room.tall - 400) * 0.25;
    const back = find("makerBack").getBoundingClientRect();                 // on a very flat phone it lies on the mirror
    room.corner = back.width && back.left < box.right && back.bottom > box.top ? (back.right - box.left) / scale : 0;
    paintRoom(wide, tall);
    airOut();                                                                // the phone was turned? The colors have a new place, too
    return true;
  }

  // The bright room from Morgan Street Studio (story/3-studio.js), painted once.
  function paintRoom(wide, tall) {
    const picture = document.createElement("canvas"), zoom = 1.15, matLine = 306;
    picture.width = wide;
    picture.height = tall;
    const brush = picture.getContext("2d");
    brush.scale(room.scale, room.scale);
    const top = room.floor - 98 - matLine * zoom;                            // the last row of the class ends here
    brush.save();
    brush.translate(0, top);
    brush.scale(zoom, zoom);
    Art.background(brush, { x: 300, y: 0, w: room.wide / zoom, h: 560, sky: Math.max(0, top / zoom), soil: 0 }, "studio", 1);
    brush.restore();
    brush.fillStyle = "rgba(226, 236, 241, 0.42)";                           // far away and calm, so you stand out
    brush.fillRect(0, 0, room.wide, room.tall);
    MATES.forEach((mate, i) => People.mat(brush, room.wide * (0.5 + mate.at), room.floor - mate.up + 2, mate.size, ["#b9a6d8", "#efc08f", "#9fd8c6", "#e6a7b8"][i]));
    room.picture = picture;
  }

  // Everybody fills the mirror nicely, and tall people are still taller.
  function big() { return 4 * Math.pow(80 / hero.size, 0.3) * person.near; }

  function drawMirror() {
    const brush = glass, p = person;
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.drawImage(room.picture, 0, 0);
    brush.scale(room.scale, room.scale);
    drawMates(brush);
    brush.save();
    brush.translate(room.wide / 2, room.floor + 6);
    paintMat(brush, Me.ME.mat[look.mat], 236 * (0.25 + 0.75 * p.mat), 34);
    brush.fillStyle = "rgba(43, 27, 51, 0.22)";                              // your shadow
    brush.beginPath();
    brush.ellipse(p.x * big(), -4, 52 + p.y * 1.2, 8, 0, 0, Math.PI * 2);
    brush.fill();
    const size = big(), pop = Math.sin(p.pop * Math.PI) * (calmMotion ? 0.02 : 0.07);
    brush.scale(size * (1 + pop), size * (1 + pop));
    drawAnyHero(brush, hero, { ...p, y: p.y - 1.5 }, clock);
    brush.restore();
    drawSparks(brush);
    drawShine(brush);
  }

  // A yoga mat lying on the floor. 0, 0 is the middle of it.
  function paintMat(brush, color, wide, deep) {
    const { INK, dark, light } = HeroKit, half = wide / 2;
    brush.lineJoin = "round";
    brush.beginPath();
    brush.moveTo(-half + deep * 0.6, -deep * 0.6);
    brush.lineTo(half - deep * 0.6, -deep * 0.6);
    brush.lineTo(half, deep * 0.4);
    brush.lineTo(-half, deep * 0.4);
    brush.closePath();
    brush.fillStyle = color;
    brush.fill();
    brush.lineWidth = deep * 0.12;
    brush.strokeStyle = INK;
    brush.stroke();
    brush.fillStyle = light(color, 0.3);
    brush.fillRect(-half + deep * 0.75, -deep * 0.45, wide - deep * 1.5, deep * 0.12);
    brush.fillStyle = dark(color, 0.3);
    brush.fillRect(-half + deep * 0.2, deep * 0.2, wide - deep * 0.4, deep * 0.12);
  }

  // Two stripes of light, and a wooden frame.
  function drawShine(brush) {
    const { wide, tall } = room;
    brush.fillStyle = "rgba(255, 255, 255, 0.2)";
    for (const [x, thick] of [[wide * 0.1, 34], [wide * 0.1 + 48, 12], [wide * 0.86, 22]]) {
      brush.beginPath();
      Art.kit.polygon(brush, [x + 60, 0, x + 60 + thick, 0, x - 60 + thick, tall * 0.62, x - 60, tall * 0.62]);
      brush.fill();
    }
    for (const [inset, thick, color] of [[5, 10, "#e2a65e"], [2.5, 3, "#f6cf95"], [11, 3, "#2b1b33"]]) {
      brush.strokeStyle = color;
      brush.lineWidth = thick;
      brush.strokeRect(inset, inset, wide - inset * 2, tall - inset * 2);
    }
    const flash = leaving ? 1 - (clock - person.doneAt) * 2.6 : 0;
    if (flash <= 0 || calmMotion) return;
    brush.fillStyle = "rgba(255, 255, 255, " + flash + ")";
    brush.fillRect(0, 0, wide, tall);
  }

  // high: 0 is your feet, 1 is the top of your head.
  function sparkle(high, color, howMany = 12) {
    if (calmMotion) howMany = 5;
    const tall = hero.size * 0.9 * big();
    for (let i = 0; i < howMany; i++) {
      const angle = i / howMany * Math.PI * 2 + Math.random(), speed = 90 + Math.random() * 120;
      sparks.push({ x: room.wide / 2 + person.x * big() + Math.cos(angle) * 40, y: room.floor + person.y - tall * high + Math.sin(angle) * 26,
                    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60, life: 0.5 + Math.random() * 0.3, size: 6 + Math.random() * 6, color: i % 3 ? color : "#fff4e1" });
    }
  }

  function drawSparks(brush) {
    for (const s of sparks) {
      brush.globalAlpha = Math.max(0, Math.min(1, s.life * 4));
      brush.beginPath();
      Art.kit.star(brush, s.x, s.y, 4, s.size, s.size * 0.4, s.life * 4);
      brush.fillStyle = s.color;
      brush.fill();
      brush.lineWidth = 1.6;
      brush.strokeStyle = "#2b1b33";
      brush.stroke();
    }
    brush.globalAlpha = 1;
  }

  function moveSparks(dt) {
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 240 * dt; s.life -= dt; }
    while (sparks.length && sparks[0].life <= 0) sparks.shift();
  }

  // Xochi reads the words to you.
  function drawXochi() {
    const brush = find("makerXochi").getContext("2d"), hopping = Math.max(0, 1 - (clock - now) * 1.2);
    brush.clearRect(0, 0, 112, 112);
    brush.save();
    brush.translate(56, 104 - Math.abs(Math.sin(hopping * 9)) * 10 * hopping);
    brush.scale(1.18, 1.18);
    drawAnyHero(brush, buildPreset(HEROES.find(one => one.id === "mascot")), actor("stand", clock), clock);
    brush.restore();
  }

  // ---------- every frame ----------

  let lastClock = 0;
  function draw(time) {
    const dt = Math.min(0.05, Math.max(0, time - lastClock));
    lastClock = time;
    if (!look || !fitMirror()) return;
    readPad();
    if (scene !== "maker") return;                                           // the controller just closed the page
    movePerson(dt);
    moveSparks(dt);
    drawMirror();
    drawXochi();
    if (toPaint.length) paint(toPaint.shift());
    if (leaving && clock > leaving) closePage();
  }

  // ---------- fingers in the mirror ----------

  const finger = { id: null, x: 0, y: 0, moved: false, trail: [] };
  const TINY = 12, FLICK = 34, QUICK = 0.4;                  // how far is a slide, how far is a flick, and how fast (dots in a millisecond)

  // How fast the finger moved sideways right before it left. A finger that rests first is not flicking.
  function fingerSpeed(now) {
    const trail = finger.trail, last = trail[trail.length - 1];
    if (trail.length < 2 || now - last.at > 90) return 0;
    const first = trail.find((spot, i) => spot.at > last.at - 130 || i === trail.length - 2);
    return (last.x - first.x) / Math.max(8, last.at - first.at);
  }

  mirror.addEventListener("pointerdown", event => {
    if (finger.id !== null || leaving) return;
    Object.assign(finger, { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, trail: [{ x: event.clientX, at: event.timeStamp }] });
    try { mirror.setPointerCapture(event.pointerId); } catch (error) { /* it still works inside the mirror */ }
    page.classList.remove("keys");
    touched();
  });
  mirror.addEventListener("pointermove", event => {
    if (event.pointerId !== finger.id || leaving) return;
    if (Math.abs(event.clientX - finger.x) > TINY) finger.moved = true;
    finger.trail.push({ x: event.clientX, at: event.timeStamp });
    if (finger.trail.length > 12) finger.trail.shift();
    if (!finger.moved) return;
    const box = mirror.getBoundingClientRect();
    person.goal = ((event.clientX - box.left) / box.width - 0.5) * room.wide / big();        // walk to my finger
    person.goingHome = false;
    touched();
  });
  mirror.addEventListener("pointerup", event => {
    if (event.pointerId !== finger.id) return;
    const right = event.clientX - finger.x, down = event.clientY - finger.y, speed = fingerSpeed(event.timeStamp);
    finger.id = null;
    person.goal = null;
    touched();
    if (leaving) return;
    if (Math.abs(speed) > QUICK && Math.abs(right) > FLICK && Math.abs(right) > Math.abs(down)) return turn(Math.sign(speed));
    if (finger.moved) return;
    Sound.play(person.onGround ? "jump" : "whirl");
    hop();
  });
  mirror.addEventListener("pointercancel", () => { finger.id = person.goal = null; });
  // The mirror belongs to the game: no magnifier and no swiping back to another page (see phone.js).
  mirror.addEventListener("touchstart", event => { if (event.cancelable && !Phone.zoomedIn()) event.preventDefault(); }, { passive: false });
  page.addEventListener("pointerdown", () => page.classList.remove("keys"));

  // ---------- fingers on the buttons ----------
  // A phone only sends a click when no other finger rests on the glass, and there is always a thumb resting somewhere.
  // So a button listens to the finger itself. The click is still there for keys and for the mouse.

  const SLID = 14;                                           // a finger that moved this far was sliding the row, not tapping
  const lastTap = { down: -1000, up: -1000 };                // when the last tapping finger came, and when it left
  const justTapped = () => performance.now() - lastTap.up < 600;

  function onTap(button, whatToDo) {
    const action = () => { if (performance.now() > listensAt) whatToDo(); };
    let start = null;
    button.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") start = { x: event.clientX, y: event.clientY, down: performance.now() };
    });
    button.addEventListener("pointercancel", () => { start = null; });
    button.addEventListener("pointerup", event => {
      const from = start;
      start = null;
      if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) >= SLID) return;
      if (lastTap.down > from.down) return;                                  // another finger came and tapped while this one was resting here
      Object.assign(lastTap, { down: from.down, up: performance.now() });
      action();
    });
    // No click after a tap. It could land on the next page, right under your finger.
    button.addEventListener("touchend", event => { if (justTapped() && event.cancelable && !Phone.zoomedIn()) event.preventDefault(); });
    button.addEventListener("click", event => {
      if (event.detail) button.blur();
      if (!justTapped()) action();
    });
  }

  // ---------- the big buttons ----------

  function mix() {
    if (leaving || asking) return;
    remember();
    changeAll(Me.tidy({ ...Me.mix(look.kind), name: look.name }));                   // a new look, but still the same person
    Sound.play("whoosh");
    if (!calmMotion) find("makerUndo").animate({ transform: ["none", "translateY(-7px) scale(1.2)", "none"] }, 340);      // look, you can go back!
  }

  function undo() {
    if (leaving || asking || !before.length) return;
    const old = before.pop();
    changeAll(old.look);
    untouched = old.untouched;
    Sound.play("paper");
  }

  function changeAll(next) {
    if (next.kind !== look.kind) shown = [];
    look = next;
    touched();
    goHome();
    Object.assign(person, { spinning: !calmMotion, spinLeft: 0.4, act: "", mat: calmMotion ? 1 : 0.3 });
    sparkle(0.5, Me.ME.top[look.topColor], 18);
    refresh();
    for (const row of rowsBox.children) slideTo(row, row.querySelector(".on"));
    if (lineNow()) putOnChosen();                                            // the keyboard cursor follows
  }

  function done() {
    if (leaving || asking) return;                                           // once is enough, even with three fast taps
    startLeaving(1.5, () => after(look, slot));
    slot = Me.save(look, slot);
    unfinished = null;
    Object.assign(person, { doneAt: clock, spinning: false, goal: null, dir: 1 });
    goHome();
    act("happy", 9);
    copyMe("cheer", 9);
    sparkle(0.6, "#ffd23f", 24);
    find("makerSays").textContent = last;
    now = clock;
    Sound.play("photo");
    setTimeout(() => Sound.play("cheer"), 260);
  }

  function startLeaving(seconds, next) {
    leaving = clock + seconds;
    whatNext = next;
    page.classList.add("leaving");
  }

  function closePage() {
    leaving = Infinity;                                                      // closed: nothing here listens until it opens again
    whatNext();
  }

  function leave() {
    if (asking) return stay();
    if (leaving) return;
    unfinished = Me.people()[slot] ? null : look;
    Sound.play("select");
    goBack();
  }

  // ---------- bye bye ----------
  // Only somebody who is saved can go. The small button in the mirror asks first, with two big pictures:
  // you on your mat, or your mat without you. They are far away from the small button, and while you walk out
  // "Stay!" still works. After that, "Come back!" waits on the hero page (game.js). So nobody gets lost by accident.

  function ask() {
    if (leaving || asking) return;
    showAsking(true);
    find("makerSays").textContent = "Say bye bye?";
    now = clock;
    touched();
    goHome();
    Sound.play("paper");
    paintAsk();
    Object.assign(cursor, { line: 0, spot: 1 });                             // the keyboard starts on "Stay!"
    showCursor();
    waitABit();
  }

  function showAsking(yes) {
    asking = yes;
    page.classList.toggle("asking", yes);
    page.classList.remove("leaving");
    find("makerAsk").hidden = !yes;
    find("makerBye").hidden = !bye;
  }

  function stay() {
    if (leaving === Infinity) return;                                        // too late, but there is still "Come back!"
    leaving = 0;
    person.goingAway = false;
    showAsking(false);
    goTo(step);
    goHome();
    act("happy");
    sparkle(0.6, "#ffd23f");
    Sound.play("join");
    waitABit();
  }

  function goAway() {
    if (leaving) return;
    startLeaving(1.7, () => bye(slot));
    Object.assign(person, { goingAway: true, goingHome: false, goal: null, act: "", spinning: false });
    find("makerSays").textContent = "Bye bye!";
    now = clock;
    copyMe("reach", 9);                                                      // everybody waves
    Sound.play("whoosh");
  }

  // The small button: you, and a red cross. It is the other half of the green check on "That's me!".
  function paintBye() {
    const b = find("makerBye").firstChild.getContext("2d"), cross = () => { b.moveTo(62, 62); b.lineTo(88, 88); b.moveTo(88, 62); b.lineTo(62, 88); };
    b.clearRect(0, 0, 100, 100);
    b.lineCap = b.lineJoin = "round";
    b.save();
    b.translate(-6, 0);
    STEP_PICTURES.body(b, myColors());
    b.restore();
    HeroKit.stroke(b, HeroKit.INK, 25, cross);
    HeroKit.stroke(b, "#ff6b57", 12, cross);
  }

  function paintAsk() {
    for (const [id, pose, mat, you, when] of [["makerGo", "run", 78, 156, 0.1], ["makerStay", "happy", 120, 120, 0.02]]) {
      const b = find(id).firstChild.getContext("2d"), size = 168 / hero.size;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.clearRect(0, 0, 240, 260);
      b.lineCap = b.lineJoin = "round";
      b.translate(mat, 232);
      paintMat(b, Me.ME.mat[look.mat], 146, 28);
      b.translate(you - mat, 0);
      b.scale(size, size);
      drawAnyHero(b, hero, actor(pose, when), when);
    }
  }

  // ---------- keyboard and controller ----------
  // Left and Right change the choice. Up and Down go to the next group, then to the next step.
  // After the last step you get to the big buttons. Space hops, and Enter is "That's me!".

  const KEYS = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    Space: "hop", Enter: "done", NumpadEnter: "done", KeyX: "mix", KeyZ: "undo", Backspace: "undo", Escape: "back"
  };
  const cursor = { line: 0, spot: 0 };
  // The big buttons, from left to right. Somebody who is saved has the small one with the red cross, too.
  function bigButtons() {
    const ids = asking ? ["makerGo", "makerStay"] : bye ? ["makerBye", "makerMix", "makerDone"] : ["makerMix", "makerDone"];
    return ids.map(find);
  }

  // Gives back true when the key was for us.
  function key(name, again) {
    if (!name) return false;
    const onButton = document.activeElement && document.activeElement.closest("#maker button");
    if (onButton && (name === "hop" || name === "done")) return false;       // walking with Tab? Then the button does its own thing
    if (onButton) onButton.blur();
    if (again && name !== "left" && name !== "right") return true;
    page.classList.add("keys");
    if (name === "left" || name === "right") moveSideways(name === "left" ? -1 : 1);
    if (name === "up" || name === "down") moveLine(name === "up" ? -1 : 1);
    if (name === "hop") pressHere();
    if (name === "done") { if (asking) pressHere(); else done(); }
    if (name === "mix") mix();
    if (name === "undo") undo();
    if (name === "back" && !find("makerBack").hidden) leave();
    return true;
  }

  function lines() { return shown.flatMap(groups => groups.split(",")); }
  function lineNow() { return asking ? undefined : lines()[cursor.line]; }   // nothing: we are on the big buttons
  function here() {
    const group = lineNow();
    return group ? choice(group, GROUPS[group].list()[cursor.spot]) : { button: bigButtons()[cursor.spot] };
  }

  function moveSideways(way) {
    const group = lineNow(), many = group ? GROUPS[group].list().length : bigButtons().length;
    do cursor.spot = (cursor.spot + way + many) % many; while (here().button.hidden);
    if (!group || group === "extras") { Sound.play("tick"); touched(); }     // glasses and freckles: Space puts them on
    else tap(here());
    if (group) slideTo(here().button.parentNode, here().button);
    showCursor();
  }

  function moveLine(way) {
    if (leaving || asking) return;
    const line = cursor.line + way, last = step === STEPS.length - 1;
    if (line < 0 && step === 0) return;
    if (line > lines().length - (last ? 0 : 1)) { if (!last) nextStep(1); return; }
    if (line < 0) { nextStep(-1); cursor.line = lines().length - 1; }
    else cursor.line = line;
    putOnChosen();
  }

  function nextStep(way) {
    Sound.play("paper");
    now = clock;
    goTo(step + way);
  }

  // The cursor starts on the one you wear.
  function putOnChosen() {
    const group = lineNow();
    cursor.spot = group ? Math.max(0, GROUPS[group].list().findIndex(value => isOn(look, group, value))) : bigButtons().length - 1;
    showCursor();
    if (group) slideTo(here().button.parentNode, here().button);
  }

  function pressHere() {
    const group = lineNow(), one = here();
    if (!group) return one.button.click();
    if ((group === "kind" || group === "ready") && !isOn(look, group, one.value)) return tap(one);
    if (group === "extras" || (group === "legs" && one.value === "blade")) tap(one);
    if (person.onGround || group !== "extras") { Sound.play(person.onGround ? "jump" : "whirl"); hop(); }
  }

  function showCursor() {
    for (const one of page.querySelectorAll(".here")) one.classList.remove("here");
    const one = here();
    if (one && one.button) one.button.classList.add("here");
  }

  // The stick or the cross moves, A hops, Y mixes, B goes back, and Start is "That's me!".
  let padWas = {};
  function readPad() {
    const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
    if (!pad) return;
    const held = n => Boolean(pad.buttons[n] && pad.buttons[n].pressed), [x = 0, y = 0] = pad.axes;
    const pressed = { left: x < -0.5 || held(14), right: x > 0.5 || held(15), up: y < -0.5 || held(12), down: y > 0.5 || held(13),
                      hop: held(0), back: held(1), mix: held(3), done: held(9) };
    const fresh = Object.keys(pressed).filter(name => pressed[name] && padWas[name] === false);
    padWas = pressed;
    if (document.activeElement && document.activeElement.closest("#maker button")) document.activeElement.blur();
    for (const name of fresh) if (scene === "maker") key(name);
  }

  // ---------- getting the page ready ----------

  STEPS.forEach((one, i) => {
    const button = document.createElement("button"), picture = document.createElement("canvas");
    picture.width = picture.height = 100;
    button.append(picture);
    button.setAttribute("aria-label", one.id);
    onTap(button, () => {
      if (leaving) return;
      Sound.play("paper");
      now = clock;
      touched();
      goTo(i);
    });
    find("makerSteps").append(button);
  });
  for (const [id, action] of [["makerMix", mix], ["makerUndo", undo], ["makerDone", done], ["makerBack", leave], ["makerBye", ask], ["makerGo", goAway], ["makerStay", stay]]) {
    onTap(find(id), () => { Sound.unlock(); action(); });
  }
  paintButtons();

  return { open, draw, key, KEYS, paintMat };
})();
window.Maker = Maker;
