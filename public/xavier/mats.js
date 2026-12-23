// ============================================================
//  MATS: rounds. A room of Quick play that you want to play again.
//
//  30 dark bulbs hang over the picture. Every person who lights up
//  because of you sends a spark up to the string: one more bulb.
//  A friend plays the same round and walks along under your bulbs.
//  At the end she jumps down and rolls out her mat beside yours.
//
//  A chapter makes a round like this, beside its beats:
//    round: room => Mats.round({ hand: "lawnRound", say: "Start a wave.", worth: [2, 2, 2], start: room => ({}), over: room => {} })
//      hand     one hand for the whole round. It goes through a table of tries that get harder
//      say      the only words before the first touch
//      worth    how many bulbs each try can bring. Together about 34, because 30 fit on the string
//      start    makes room.my. Only what the round needs
//      over     the last try is played: everybody cheers. (You are painted by this file then, so the room leaves you out: Mats.isEnd(room))
//      you      optional: room => ({ x, y, size }), where you stood in the room. From there you hop onto your mat
//      before   optional: room => [beats], played in front of the round
//
//  And its hand says:
//    if (Mats.touched(room)) ...        at every touch, first line. true: the round was waiting for you, and it begins now
//    if (Mats.waits(room)) return;      in step(). Nobody touched yet, or nobody touched for three tries: nothing moves
//    room.goodAt = { x, y }; room.good(1);      somebody lit up. x and y are the top of the head
//    Mats.tried(room); if (Mats.over(room)) room.done();      after each try, good or not
//    standStill(room) { ... }           optional. There was a break in the middle of a try: get ready to begin the same try again
//
//  Bulbs from My room make it easier: Mats.helps(room, 8), Mats.easier(room) and Mats.caught(room, { x, y }). Each one is explained below.
//  The same hand in a normal beat (Practice)? Then give that beat its own worth: [1, 1, 1]. There is no string, and all the rest works.
//
//  Never room.miss(), never a sad sound. In the Story and in Practice there is no string at all.
//  Try this: change LAMPS, or how the friend picks her goal.
// ============================================================

const Mats = (() => {
  const { inked, circle, oval, polygon, glow, lighter } = Art.kit;
  const INK = "#2b1b33", YELLOW = "#ffd23f", DARK = "#6b5a78", LIGHT = "255, 214, 90", CREAM = "#fff4e1";

  const ALL = 30;                        // bulbs on the string
  const EACH_BULB = 2, AT_LEAST = 20;    // coins for one bulb, and for a round with at least one bulb
  const LAMPS = [                        // the paper lamps: at which bulb, what they pay the first time, how big they are
    { at: 10, pays: 15, color: "#e4572e", size: 11, words: "Ten lights!" },
    { at: 20, pays: 25, color: "#17b890", size: 12, words: "Twenty lights!" },
    { at: 30, pays: 40, color: "#7a5bb0", size: 14, words: "Thirty! The whole string!" }
  ];
  const FLY = 0.45, APART = 0.12;        // seconds: how long a spark flies, and how long the next one waits
  const POP = 0.15, SWING = 1.2;         // a new bulb is big for a moment, and a new lamp swings
  const ALONE = 3;                       // so many tries without a touch, then the round holds still
  const LESSON_SEEN = 15;                // seconds in the lesson of a room. After that you know the room
  const GLASS_IS_LATE = 0.04;            // a finger on glass is always a bit late. A key is not
  const HELD = 0.2;                      // seconds. A finger that stays down longer than this is no quick tap: somebody holds it

  // The friend: how tall she is in pixels, how long she needs for one bulb, and how she hops when one of you passes the other.
  const FRIEND = { tall: 52, first: 9, ahead: 3, stride: 0.28, longest: 1.5, hop: 14, hopTime: 0.4 };
  const HER_MAT = { liga: "#e4572e", enrolla: "#f2b134", nanapesa: "#7a5bb0", cuenco: "#4c86c6", chiqui: "#e4572e", retumbo: "#d9567a", abani: "#d9567a" };

  // The three lamps on the big picture of Quick play. In "Take turns" an arrow hangs there, too, so they are small, and close under the name.
  // top: where they hang. line: how thick the edge is
  const ON_CARD = { size: 15, left: 28, apart: 38, top: 43, line: 1.4 }, ON_CARD_SMALL = { size: 8, left: 15, apart: 18, top: 37, line: 0.9 }, CARD_WAITS = 0.4;

  // The end of a round, second by second.
  const END = { jump: 0.4, land: 0.9, words: 1.3, coins: 1.8, over: 5.2, twinkle: 2, lampsApart: 0.35, mostCoins: 12, coinEach: 0.07, coinFly: 0.55 };


  // ---------- the box: your best round in each room ----------

  const isBulbs = number => Number.isInteger(number) && number >= 0 && number <= ALL;
  function tidyMats(box) {
    box.best = Object.fromEntries(Object.entries(box.best).filter(([, bulbs]) => isBulbs(bulbs)));      // a room it does not know may come from a newer game, so it stays
    box.knows = once(box.knows).filter(isId);
    return box;
  }
  addBox("mats", { best: {}, knows: [] }, tidyMats, { best: largerOnes, knows: bothLists });

  const lampsOf = bulbs => LAMPS.filter(lamp => bulbs >= lamp.at).length;
  const best = id => boxes.mats.best[id] || 0;
  const lamps = id => lampsOf(best(id));
  const hasRound = id => Boolean(id && ROOMS[id] && ROOMS[id].round);

  // Do you know this room already? If not, Play shows it once with its own lesson, as in Practice. The next time it is a round.
  // A lamp can also be lit by an old running level. Then you never saw the room, so we ask if you played the chapter in the Story.
  const knows = id => best(id) > 0 || boxes.mats.knows.includes(id) || boxes.story.done.includes(ROOMS[id].chapter);
  function remember(id) {
    if (!boxes.mats.knows.includes(id)) boxes.mats.knows.push(id);
    keepBox("mats");
  }

  // Two people take turns, and one of them just had the lesson? Then the other one gets it, too. who: everybody who had it.
  let taught = { room: "", who: [] };
  const whoPlays = () => chosenHero.look && chosenHero.look.uid || chosenHero.id;
  const isNewHere = room => boxes.quick.how === "turns" && taught.room === room && !taught.who.includes(whoPlays());

  // how.lesson: this time the room is its own lesson. "Start again" in the middle of a lesson is the same lesson again.
  function chooseRound(how, { room }) {
    if (how.practice || !hasRound(room)) return;
    const old = Rooms.now(), again = Boolean(old && old.id === room && old.how.lesson);
    if (again || !knows(room) || isNewHere(room)) how.lesson = true; else how.mode = "score";
  }

  // The lesson counts when it is over, or after a while. Somebody who was called away at once sees it again.
  function watchLesson(room) {
    const who = whoPlays(), { after } = room, seen = () => lessonSeen(room.id, who);
    room.laterInRoom(LESSON_SEEN, seen);
    room.after = () => { seen(); after(); };
  }
  function lessonSeen(id, who) {
    if (!best(id)) newOnCard = { id, from: 0, to: 3, since: 0 };           // the three dark lamps swing: next time there are lights to win
    if (boxes.quick.how === "turns") taught = { room: id, who: [...(taught.room === id ? taught.who : []), who] };
    remember(id);
  }


  // ---------- a round is two beats: the round, and the end ----------

  function round(plan) {
    waitAtFirst(HANDS[plan.hand]);
    return {
      start(room) {
        const my = plan.start(room);
        begin(room, plan);
        return my;
      },
      beats: room => [
        ...(plan.before ? plan.before(room) : []),
        { hand: plan.hand, part: "round", say: plan.say, worth: plan.worth, gentle: true, most: Infinity, showAfter: 1, start: beDeaf },
        { hand: "matsEnd", part: "end", slow: true, start: finish }
      ]
    };
  }

  function begin(room, plan) {
    const old = best(room.id), id = friendAt(room.plan.chapter, heroNow().id), one = HEROES.find(hero => hero.id === id);
    const lit = howMany => typeof Lights !== "undefined" ? Lights.onString(howMany) || 0 : 0;      // the bulbs you turned on in My room help here, too
    room.mats = {
      plan, old, id, lit: 0, shown: 0, sparks: [], nextSpark: -1, shineAt: [], lampAt: [], friendAhead: false, hopAt: -9, over: false,
      goal: goalOf(old), friend: one ? buildPreset(one) : null, walk: { from: 0, to: 0, since: 0 },
      help: { calm: lit(0), dance: lit(1), lead: lit(2) }, caught: 0, caughtAt: null
    };
  }

  // Her goal is always a little more than your best, and never over your next lamp. So she is somebody you can catch today.
  function goalOf(best) {
    const next = [10, 20, 30].find(at => at > best) || ALL + 1;
    return Math.max(FRIEND.first, Math.min(next - 1, best + FRIEND.ahead));
  }


  // ---------- what the hand of a round asks ----------

  // How far the round is. count: tries that were played. alone: tries in a row without a touch.
  const trying = room => room.trying || (room.trying = { count: 0, began: false, alone: 0, since: room.time });

  function waits(room) { const { began, alone } = trying(room); return !began || alone >= ALONE; }

  // Somebody touched. Gives back true when the round was waiting for that.
  function touched(room) {
    const now = trying(room), waited = waits(room);
    if (!waited) return false;
    Object.assign(now, { began: true, alone: 0, since: room.time - 0.1 });      // a bit earlier: so this touch counts for the first try
    room.beat.showAfter = Infinity;                        // now you know how. The thumb goes away, and so do the words
    room.say("");
    return true;
  }

  // You tapped "Go" or "Keep playing" two times, really fast? The second tap is not for the round, so its hand is deaf for a moment.
  // (DOUBLE_TAP is in game.js.) No finger at all? Then it was a test tool that called the hand, and the hand listens.
  function beDeaf(room) { room.deafUntil = room.time + DOUBLE_TAP / 1000; }
  function waitAtFirst(hand) {
    if (hand.canWait) return;                              // once is enough
    hand.canWait = true;
    for (const name of ["down", "key", "move"]) {
      const listen = hand[name];
      hand[name] = function (room, ...more) {
        if (room.finger && room.time < room.deafUntil) tooEarly(room, room.finger);
        else if (listen) listen.call(this, room, ...more);
      };
    }
  }

  // This finger belongs to no beat now, so rooms.js throws the rest of it away. But is it still down when the hand listens again?
  // Then it is no second tap. Somebody holds it, for example the weights in Sculpt. So it counts, as if it went down in that moment.
  function tooEarly(room, finger) {
    if (finger.beat === -1) return;                        // a key comes here two times: as a key, and as a move
    finger.beat = -1;
    room.laterInRoom(Math.max(HELD, room.deafUntil - room.time), () => {
      if (!room.fingers.includes(finger)) return;
      if (finger.name) Rooms.key(finger.name, true); else Rooms.touch("down", finger.x, finger.y, finger.id);
    });
  }

  // A break in the middle of a try. Nobody can go on in the same moment, so the round holds still until the next touch.
  // Then the same try begins again, and nothing is lost. waiting and ring: something was on its way to you (see rooms.js). Not any more.
  function rest(room) {
    const now = trying(room), hand = HANDS[room.beat.hand];
    beDeaf(room);
    if (!now.began) return;
    now.alone = ALONE;
    room.beat.showAfter = 1;
    Object.assign(room, { waiting: false, ring: 0 });
    if (hand.standStill) hand.standStill(room);
  }
  // The Pause button, a turned phone, another app: each time the break page opens, and game.js writes that on the body of the page.
  new MutationObserver(() => {
    const room = Rooms.now();
    if (scene === "pause" && room && room.mats && room.beat.part === "round") rest(room);
  }).observe(document.body, { attributeFilter: ["data-scene"] });

  // Did nobody touch since the last try? room.quiet counts the seconds without a touch.
  const nobody = room => room.quiet > room.time - trying(room).since - 0.02;

  // One more try is over, good or not.
  function tried(room) {
    const now = trying(room);
    Object.assign(now, { count: now.count + 1, began: true, alone: nobody(room) ? now.alone + 1 : 0, since: room.time });
    if (waits(room)) room.beat.showAfter = 1;
    if (!room.mats || !room.mats.friend) return;
    const { worth } = room.beat, sum = list => list.reduce((all, one) => all + one, 0), { mats } = room;
    mats.walk = { from: stepsNow(room), to: Math.round(mats.goal * sum(worth.slice(0, now.count)) / sum(worth)), since: room.time };
    whoIsAhead(room, mats.walk.to);
  }

  function over(room) { return trying(room).count >= room.beat.worth.length || Boolean(room.mats && room.mats.lit >= ALL); }
  function isEnd(room) { return Boolean(room.beat && room.beat.part === "end"); }

  // When was it? A tap reaches the hand when the finger goes up. This is the moment when it went down, in room.time.
  function when(finger) { return finger.since - (finger.name ? 0 : GLASS_IS_LATE); }

  // The place of a list [{ x, y, size }] that the thumb is on, or nothing. For hands that must not show what you can touch.
  function nearest(list, x, y) {
    const near = list.map(place => ({ place, away: Math.hypot(place.x - x, place.y - y) - place.size })).sort((a, b) => a.away - b.away)[0];
    return near && near.away < px(10) ? near.place : null;
  }


  // ---------- help from the bulbs you turned on in My room (0 to 3 on each string) ----------

  const helpOf = (room, name) => room.mats ? room.mats.help[name] : 0;

  // Calm: the help of the first tries stays longer.   if (Mats.helps(room, 8)) drawRing(...)      8 tries, and one more for each bulb
  function helps(room, howLong) { return trying(room).count < howLong + helpOf(room, "calm"); }

  // Dance: the right moment is wider.   right * Mats.easier(room)      1, 1.05, 1.1 or 1.15
  function easier(room) { return 1 + 0.05 * helpOf(room, "dance"); }

  // Lead: somebody does it with you, once for each bulb.   if (Mats.caught(room, { x, y })) ...      true: it lights a bulb after all
  // Ask only when a try did not work, before Mats.tried. A phone that lies on the table gets no help: then nobody touched for two tries.
  function caught(room, at) {
    const { mats } = room, asleep = nobody(room) && trying(room).alone > 0;
    if (!mats || asleep || mats.caught >= mats.help.lead) return false;
    mats.caught++;
    mats.caughtAt = { ...at, since: room.time };
    room.goodAt = at;
    room.good(1);
    return true;
  }


  // ---------- somebody lights up ----------

  // It counts from now on, whatever happens later. The spark is only the picture of it.
  function light(room, howMany) {
    const { mats } = room, from = room.goodAt || { x: room.box.middle, y: room.box.bottom - room.box.tall * 0.4 }, fly = calmMotion ? 0 : FLY;
    for (let i = 0; i < howMany && mats.lit < ALL && !mats.over; i++) {
      const bulb = mats.lit++, start = mats.nextSpark = Math.max(room.time, mats.nextSpark + APART);
      world.coinCount += EACH_BULB;
      mats.sparks.push({ bulb, start, from });
      room.laterInRoom(start + fly - room.time, () => shine(room, bulb));
    }
  }

  function shine(room, bulb) {
    const { mats } = room, lamp = LAMPS.findIndex(one => one.at === bulb + 1);
    mats.shown = bulb + 1;
    mats.shineAt[bulb] = room.time;
    mats.sparks = mats.sparks.filter(spark => spark.bulb !== bulb);
    whoIsAhead(room, mats.walk.to);
    Sound.note("bell", bulb % 5, 0.25);
    if (lamp < 0) return;
    mats.lampAt[lamp] = room.time;
    Sound.play("chime");
    room.laterInRoom(0.1, () => Sound.play("cheer"));
  }

  // The friend hops when she passes you, and when you pass her. She never says a word about it.
  function whoIsAhead(room, hers) {
    const { mats } = room, ahead = hers > mats.shown;
    if (ahead !== mats.friendAhead) Object.assign(mats, { friendAhead: ahead, hopAt: room.time });
  }

  // Under which bulb she is right now. 0: under the first one, she waits for you.
  function stepsNow({ mats: { walk }, time }) {
    const long = Math.min(FRIEND.longest, Math.abs(walk.to - walk.from) * FRIEND.stride), part = calmMotion || !long ? 1 : Math.min(1, (time - walk.since) / long);
    return walk.from + (walk.to - walk.from) * part;
  }


  // ---------- the end ----------

  // First everything is saved, in this order. Then we dance.
  function finish(room) {
    const { mats, id } = room;
    mats.over = true;
    hearBox("mats");
    const old = mats.old = best(id);
    boxes.mats.best[id] = Math.max(old, mats.lit);
    keepBox("mats");
    if (lampsOf(mats.lit) > lampsOf(old)) newOnCard = { id, from: lampsOf(old), to: lampsOf(mats.lit), since: 0 };
    if (mats.lit) world.coinCount += Math.max(0, AT_LEAST - EACH_BULB * mats.lit);
    for (const lamp of LAMPS.slice(lampsOf(old), lampsOf(mats.lit))) world.coinCount += lamp.pays;
    runPlugs("round", { room, bulbs: mats.lit, best: old });
    stampForWeek(room);
    bankCoins(world);
    mats.coins = calmMotion ? 0 : Math.min(END.mostCoins, Math.floor(world.coinCount / 5));
    if (mats.plan.over) mats.plan.over(room);
    showEnd(room);
  }

  // Your class in a week at the studio is one stamp on your card of 25 (cards.js), as soon as its round is over. "Start again" on this page gives no second one.
  function stampForWeek({ id, how }) {
    if (!how.week || how.stamped) return;
    how.stamped = true;
    TeachCard.led(id, how);
  }

  function showEnd(room) {
    const { mats } = room, fresh = LAMPS.slice(lampsOf(mats.old), lampsOf(mats.lit)).map(lamp => LAMPS.indexOf(lamp));
    if (mats.friend) room.later(END.land, () => Sound.play("mat"));
    room.later(END.words, () => {
      room.say(endWords(mats.lit, mats.old));
      room.voice.said = false;                             // so a tap can end it, and the words do not hold you here
    });
    fresh.forEach((lamp, i) => room.later(END.words + i * END.lampsApart, () => { mats.lampAt[lamp] = room.time; Sound.play("chime"); }));
    for (let i = 0; i < mats.coins; i += 2) room.later(END.coins + i * END.coinEach + END.coinFly, () => Sound.play("coin"));
  }

  function endWords(bulbs, old) {
    if (!bulbs) return "That was a warm-up. Again?";
    if (lampsOf(bulbs) > lampsOf(old)) return LAMPS[lampsOf(bulbs) - 1].words;
    if (!old) return bulbs === 1 ? "1 light. A good start!" : bulbs + " lights. A good start!";
    if (bulbs > old) return "Your best one yet: " + bulbs + "!";
    if (bulbs === old) return bulbs === ALL ? "All thirty. Again!" : bulbs + " again. Just as good!";
    return "Good run! Your best is still " + old + ".";
  }

  // The hand of the end only waits. A touch that begins after the words are there goes on at once.
  addHand("matsEnd", {
    quietIsRight: true,
    step(room, beat) { if (room.beatTime > END.over) room.done(); },
    down(room) { room.mats.mayGo = room.beatTime > END.coins; },
    tap(room) { if (room.mats.mayGo) this.goOn(room); },
    key(room) { if (room.beatTime > END.coins) this.goOn(room); },
    // The next page is Quick play. A second tap that comes right after this one is not for that page.
    goOn(room) { heroesListenAt = performance.now() + 2 * A_MOMENT; room.done(); },
    play: () => [["wait", 2.2], ["tap"]]
  });


  // ==========================================================
  //  THE PICTURE
  // ==========================================================

  const px = howMany => howMany / view.scale;              // from real pixels to steps of the picture

  // Where the string hangs: three pieces with ten bulbs each. We work it out again only when the window changes.
  // On a phone held upright there is no room beside the Pause button, so the third piece hangs one floor lower.
  // Sideways it never does that, because the words already begin there.
  let hung = { key: "" };
  function stringOf({ left, right, safe, wide, tall, upright }) {
    const key = [left, right, safe, wide, tall, view.scale].join();
    if (hung.key === key) return hung;
    const big = Math.max(1, Math.min(1.5, Math.min(wide, tall) * view.scale / 402)), at = howMany => px(howMany * big);
    const pause = document.getElementById("pauseButton").getBoundingClientRect(), glass = canvas.getBoundingClientRect();
    const narrow = upright && wide * view.scale < 600, corner = Math.min(right - px(108), pause.width ? left + px(pause.left - glass.left - 8) : right);
    const from = left + at(8), end = narrow ? right - at(18) : corner - at(15), third = (end - from) / 3, two = narrow ? Math.min(from + third * 2, corner - at(8)) : from + third * 2;
    const ends = [from, (from + two) / 2, two, end];       // where the pieces meet. The second lamp never touches the Pause button
    const pieces = [0, 1, 2].map(i => {
      const low = narrow && i === 2, y = safe + (narrow ? at(low ? 54 : 13) : px(12 / big));      // on a big screen everything is bigger, but it still ends above the words
      return { x1: ends[i], x2: ends[i + 1], y, sag: narrow ? at(low ? 7 : 11) : px(12), first: at(i === 0 || low ? 6 : 17), last: at(20) };
    });
    const pitch = Math.min(...pieces.map(one => (one.x2 - one.x1 - one.first - one.last) / 9)), bulb = Math.min(at(7), pitch * 0.42);
    return hung = { key, pieces, at, bulb, left, top: safe, wide: right - left, tall: at(150), wires: Math.max(...pieces.map(one => one.x2)) - left + at(20) };
  }

  const onWire = ({ x1, x2, y, sag }, part) => ({ x: x1 + (x2 - x1) * part, y: y + 4 * sag * part * (1 - part) });
  // The middle of a bulb. number goes from 0 to 29, and may be something in between.
  function bulbAt(string, number) {
    const now = Math.max(0, Math.min(ALL - 1, number)), low = Math.floor(now), rest = now - low;
    if (rest) { const a = bulbAt(string, low), b = bulbAt(string, low + 1); return { x: a.x + (b.x - a.x) * rest, y: a.y + (b.y - a.y) * rest }; }
    const piece = string.pieces[Math.floor(low / 10)], long = piece.x2 - piece.x1, from = piece.first / long, to = 1 - piece.last / long;
    const { x, y } = onWire(piece, from + (to - from) * (low % 10) / 9);
    return { x, y: y + string.bulb * 1.35 };
  }

  function drawString(brush, room) {
    const { mats } = room, string = stringOf(room.box), wires = string.wires, picture = room.strip("mats string", wires, string.tall, pen => { pen.translate(-string.left, -string.top); paintWires(pen, string); });
    brush.save();
    brush.lineCap = brush.lineJoin = "round";
    bulbPicture(room, string.bulb);                        // painted early, long before the first bulb is lit. The same with the shade of the end
    if (isEnd(room)) drawEnd(brush, room, string); else shadeOf(room, endPlaces(room.box, mats.friend));
    brush.drawImage(picture, string.left, string.top, wires, string.tall);
    for (let i = 0; i < mats.shown; i++) drawBulb(brush, room, bulbAt(string, i), string.bulb, bulbSize(room, i));
    LAMPS.forEach((lamp, i) => drawLamp(brush, string, i, mats.shown >= lamp.at, calmMotion ? 0 : swingOf(room.time - mats.lampAt[i])));
    if (mats.friend && !isEnd(room)) drawFriend(brush, room, string);
    drawSparks(brush, room, string);
    drawCaught(brush, room, string);
    brush.restore();
  }

  // The wires and the dark bulbs never change, so they are painted once.
  function paintWires(pen, string) {
    const { pieces, at, bulb } = string;
    Object.assign(pen, { lineCap: "round", lineJoin: "round", strokeStyle: INK, lineWidth: at(4) });
    pen.beginPath();
    pieces.forEach((piece, i) => { for (let k = 0; k <= 20; k++) { const { x, y } = onWire(piece, k / 20); pen[k || i ? "lineTo" : "moveTo"](x, y); } });
    pen.stroke();
    for (let i = 0; i < ALL; i++) { const { x, y } = bulbAt(string, i); inked(pen, () => circle(pen, x, y, bulb), DARK, at(2), INK); }
  }

  // One lit bulb with its glow is painted once, too, and copied up to 30 times.
  function drawBulb(brush, room, { x, y }, size, grow = 1) {
    const half = size * 3.2 * grow;
    brush.drawImage(bulbPicture(room, size), x - half, y - half, half * 2, half * 2);
  }
  function bulbPicture(room, size) {
    const half = size * 3.2;
    return room.strip("mats bulb", half * 2, half * 2, pen => {
      glow(pen, half, half, size * 3, LIGHT, 0.75);
      inked(pen, () => circle(pen, half, half, size), YELLOW, Math.max(px(2), size * 0.28), INK);
      pen.beginPath();
      circle(pen, half - size * 0.3, half - size * 0.3, size * 0.3);
      pen.fillStyle = "#fffbe0";
      pen.fill();
    });
  }
  // A new bulb is big for a moment. After a new best they all twinkle.
  function bulbSize({ mats, time, beatTime }, i) {
    if (calmMotion) return 1;
    if (time - mats.shineAt[i] < POP) return 1.6;
    const twinkles = mats.over && mats.lit > mats.old && beatTime > END.words && beatTime < END.words + END.twinkle;
    return twinkles ? 1 + 0.25 * Math.sin(time * 9 + i * 2.1) : 1;
  }

  const swingOf = since => since >= 0 && since < SWING ? Math.sin(since * 11) * 0.3 * (1 - since / SWING) : 0;
  function drawLamp(brush, { pieces, at }, i, lit, swing) {
    const { x2, y } = pieces[i];
    brush.save();
    brush.translate(x2, y);
    brush.rotate(swing);
    paintLamp(brush, at(LAMPS[i].size), LAMPS[i].color, lit, at(1));
    brush.restore();
  }
  // A paper lamp that hangs from 0, 0. line is how wide one pixel is.
  function paintLamp(brush, size, color, lit, line) {
    const y = size * 1.3;
    if (lit) glow(brush, 0, y, size * 2.6, LIGHT, 0.95);
    Art.kit.line(brush, 0, 0, 0, size * 0.4, 3 * line, INK);
    inked(brush, () => oval(brush, 0, y, size, size * 0.92), lit ? lighter(color, 0.35) : "#cdbfd0", 3 * line, INK);
    for (const wide of [0.02, 0.45]) {                     // three thin ribs: the one in the middle, and two round ones
      brush.beginPath();
      oval(brush, 0, y, size * wide, size * 0.9);
      brush.lineWidth = 1.4 * line;
      brush.strokeStyle = lit ? "rgba(120, 50, 30, .5)" : "rgba(60, 40, 70, .4)";
      brush.stroke();
    }
  }

  // The three lamps on the big picture of Quick play, where a level has its marbles. Dark ones, too: so you see that lights wait here.
  // You just lit a new one in a round? Then it swings once when you are back. from and to: which lamps. since: when this picture showed them first.
  let newOnCard = { id: "", from: 0, to: 0, since: 0 };
  function drawCardLamps(brush, id) {
    const howMany = lamps(id), { size, left, apart, top, line } = boxes.quick.how === "turns" ? ON_CARD_SMALL : ON_CARD, now = performance.now() / 1000, isNew = newOnCard.id === id;
    if (isNew && !newOnCard.since) newOnCard.since = now + CARD_WAITS;
    // First a thin light edge around all three, so a dark lamp stands out in front of something dark, too. Then the lamps.
    for (const edges of [true, false]) LAMPS.forEach((lamp, i) => {
      brush.save();
      brush.translate(left + i * apart, top);
      if (isNew && i >= newOnCard.from && i < newOnCard.to && !calmMotion) brush.rotate(1.7 * swingOf(now - newOnCard.since));
      if (edges) inked(brush, () => oval(brush, 0, size * 1.3, size, size * 0.92), CREAM, 6 * line, CREAM);
      else paintLamp(brush, size, lamp.color, i < howMany, line);
      brush.restore();
    });
  }


  // ---------- the friend on her thin wire ----------

  const herFloor = ({ bulb, at }) => bulb + at(FRIEND.tall + 5);      // her wire is so far under the bulbs
  const herSize = (hero, tall) => tall / (hero.size || 64);

  function drawHero(brush, hero, h, x, y, size, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(size, size);
    drawAnyHero(brush, hero, h, t);
    brush.restore();
  }

  function placeOfFriend(room, string) {
    const { mats, time } = room, { x, y } = bulbAt(string, stepsNow(room) - 1), hop = calmMotion ? 0 : Math.max(0, 1 - (time - mats.hopAt) / FRIEND.hopTime);
    return { x: Math.max(string.left + string.at(24), x), y: y + herFloor(string) - (hop < 1 ? Math.sin(hop * Math.PI) * string.at(FRIEND.hop) : 0) };
  }

  function drawFriend(brush, room, string) {
    const { mats, time } = room, { x, y } = placeOfFriend(room, string), here = stepsNow(room), walks = here !== mats.walk.to;
    const under = (x, bulb) => brush.lineTo(x, bulbAt(string, bulb).y + herFloor(string));
    brush.beginPath();                                     // her wire is as long as the way she came
    under(string.left, 0);
    for (let i = 0; i < here - 1; i++) under(bulbAt(string, i).x, i);
    under(x + string.at(12), here - 1);
    brush.lineWidth = string.at(2);
    brush.strokeStyle = INK;
    brush.stroke();
    const action = walks ? "run" : trying(room).began ? "stand" : "happy";      // before you begin she waves at you
    drawHero(brush, mats.friend, actor(action, time * (walks ? 0.7 : 1)), x, y, herSize(mats.friend, string.at(FRIEND.tall)), time);
  }


  // ---------- sparks ----------

  function arc(from, to, part, high) {
    const { x, y } = to, around = 1 - part;
    return { x: from.x * around + x * part, y: from.y * around + y * part - Math.sin(part * Math.PI) * high };
  }

  function drawSparks(brush, { mats, time }, string) {
    if (calmMotion) return;
    for (const { bulb, start, from } of mats.sparks) {
      const part = (time - start) / FLY, to = bulbAt(string, bulb);
      if (part < 0) continue;
      for (const [late, size] of [[0.21, 1.6], [0.14, 2.4], [0.07, 3.2], [0, 5]]) {      // the tail first, then the spark
        const { x, y } = arc(from, to, Math.max(0, Math.min(1, part - late)), string.at(26));
        brush.globalAlpha = late ? 0.75 : 1;
        inked(brush, () => circle(brush, x, y, string.at(size)), YELLOW, late ? 0.01 : string.at(2), INK);
      }
      brush.globalAlpha = 1;
    }
  }

  // Somebody did it with you: for a moment a small yellow bulb is over them.
  function drawCaught(brush, room, string) {
    const { caughtAt } = room.mats;
    if (caughtAt && room.time - caughtAt.since < 0.6) drawBulb(brush, room, { x: caughtAt.x, y: caughtAt.y - string.at(16) }, string.bulb, string.at(8) / string.bulb);
  }


  // ---------- the end: her mat beside yours ----------

  // As low as possible, and close together: so the two of you do not cover the people of the room, who cheer behind you.
  function endPlaces({ middle, bottom, upright }, twoOfUs) {
    const size = upright ? 1.7 : 1.45, y = bottom - (upright ? 62 : 46), side = twoOfUs ? 60 * size : 0;
    return { size, y, you: middle - side, her: middle + side };
  }

  const partOf = (time, from, to) => Math.max(0, Math.min(1, (time - from) / (to - from)));

  function drawEnd(brush, room, string) {
    const { mats, beatTime: now, box, time } = room, at = endPlaces(box, mats.friend), early = calmMotion ? partOf(now, 0, 0.3) : 1;
    drawShade(brush, room, at, calmMotion ? early : partOf(now, 0.2, END.land));
    const yours = matColor("you"), hers = HER_MAT[mats.id] === yours ? "#f2b134" : HER_MAT[mats.id];
    brush.globalAlpha = early;
    drawMat(brush, at.you, at.y, at.size, yours, calmMotion ? 1 : partOf(now, 0, 0.35));
    if (mats.friend) drawMat(brush, at.her, at.y, at.size, hers, calmMotion ? 1 : partOf(now, END.land, END.land + 0.35));
    drawYou(brush, room, at, now, time);
    if (mats.friend) drawFriendAtEnd(brush, room, at, string);
    brush.globalAlpha = 1;
    drawCoins(brush, room, at, string);
  }

  // Painted once, and early: then nothing new has to be made at the end. It begins at your heads, so the people behind you stay in the light.
  function shadeOf(room, { y, size }) {
    const tall = room.box.bottom - y + 100 * size;
    const picture = room.strip("mats shade", 8, tall, pen => {
      const dark = pen.createLinearGradient(0, 0, 0, tall);
      dark.addColorStop(0, "rgba(43, 27, 51, 0)");
      dark.addColorStop(0.45, "rgba(43, 27, 51, .55)");
      dark.addColorStop(1, "rgba(43, 27, 51, .72)");
      pen.fillStyle = dark;
      pen.fillRect(-4, 0, 16, tall);                       // a bit too wide, so the edge is not half empty
    });
    return { picture, tall };
  }

  function drawShade(brush, room, at, strength) {
    const { left, wide, bottom, middle } = room.box, { y, size } = at, { picture, tall } = shadeOf(room, at);
    brush.globalAlpha = strength;
    brush.drawImage(picture, left, bottom - tall, wide, tall);
    brush.globalAlpha = 1;
    glow(brush, middle, y - 50 * size, 190 * size, LIGHT, 0.5 * strength);
  }

  // A mat that rolls out from the left to the right. The roll gets smaller on its way.
  function drawMat(brush, x, y, size, color, part) {
    if (!part) return;
    const deep = 12 * size, left = x - 52 * size, right = left + 104 * size * part;
    inked(brush, () => polygon(brush, [left - 6, y + deep, left + 6, y - deep, right + 6, y - deep, right - 6, y + deep]), color, 4, INK);
    if (part < 1) inked(brush, () => circle(brush, right, y - 10 * size * (1.2 - part), 14 * size * (1.2 - part)), color, 4, INK);
  }

  // You hop from your place in the room onto your mat.
  function drawYou(brush, room, at, now, t) {
    const { you } = room.mats.plan, from = you ? you(room) : { x: room.box.middle, y: at.y, size: at.size }, part = calmMotion ? 1 : partOf(now, 0, END.jump);
    const { x, y } = arc(from, { x: at.you, y: at.y - 2 }, part, part < 1 ? 40 * at.size : 0);
    drawPerson(brush, "you", part < 1 || now > END.words || calmMotion ? "cheer" : "stand", x, y, t, { size: from.size + (at.size - from.size) * part });
  }

  // She jumps down from her wire, and on the way she gets as big as you.
  function drawFriendAtEnd(brush, room, at, string) {
    const { mats, beatTime: now, time: t } = room, up = placeOfFriend(room, string), part = calmMotion ? 1 : partOf(now, END.jump, END.land);
    const tall = string.at(FRIEND.tall) + (78 * at.size - string.at(FRIEND.tall)) * part, { x, y } = arc(up, { x: at.her, y: at.y - 2 }, part, part && part < 1 ? string.at(30) : 0);
    const action = part && part < 1 ? "jump" : now > END.words ? "dance" : "happy";
    drawHero(brush, mats.friend, { ...actor(action, t), dir: part < 1 ? 1 : -1 }, x, y, herSize(mats.friend, tall), t);
  }

  // Coins fly from the bulbs into your two hands.
  function drawCoins(brush, room, at, string) {
    const { mats, beatTime: now, time } = room;
    brush.save();
    behindTheWords(brush, room);
    for (let i = 0; i < mats.coins; i++) {
      const part = (now - END.coins - i * END.coinEach) / END.coinFly;
      if (part <= 0 || part >= 1) continue;
      const from = bulbAt(string, Math.floor((mats.lit - 1) * (i + 1) / mats.coins)), hand = i % 2 ? 1 : -1, { x, y } = arc(from, { x: at.you + 34 * hand * at.size, y: at.y - 76 * at.size }, part, -string.at(20));
      brush.save();
      brush.translate(x, y);
      Art.coin(brush, { x: 0, y: 0 }, time + i * 0.3);
      brush.restore();
    }
    brush.restore();
  }

  // Cuts the strip with the words out of what is painted next. (The same numbers as in drawStrip of rooms.js.)
  function behindTheWords(brush, { box, voice, lines }) {
    if (!voice || !lines) return;
    const letters = Math.max(px(17), 24), wide = lines.wide + 52, tall = lines.lines.length * letters * 1.3 + 28;
    brush.beginPath();
    brush.rect(box.left, box.top, box.wide, box.tall);
    brush.rect(box.middle - wide / 2, box.safe + px(box.upright ? 88 : 56) - 4, wide, tall);
    brush.clip("evenodd");
  }


  // ---------- plugs ----------

  plugIn("go", chooseRound);
  plugIn("room", room => { if (room.how.lesson) watchLesson(room); });
  plugIn("good", (room, howMany) => { if (room.mats) light(room, howMany); });
  plugIn("overRoom", (brush, room) => { if (room.mats && room.beat.part) drawString(brush, room); });      // not over the beats in front of a round
  plugIn("card", (brush, place) => { if (boxes.quick.how !== "practice" && hasRound(place.room)) drawCardLamps(brush, place.room); });

  return { round, touched, waits, tried, over, isEnd, when, nearest, helps, easier, caught, best, lamps, knows };
})();
