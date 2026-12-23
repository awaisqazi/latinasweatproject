// ============================================================
//  LAMP 17: DÍA DE LOS MUERTOS
//  The level is the one you know. There are two quiet places in it
//  now. On top of the last hill a FENCE with lights in jars, for
//  families who are apart. Later, right before the bell, an ALTAR,
//  for people who died. They are two places on purpose, and a
//  long walk is between them: far is not gone.
//
//  Stand still next to one of them, and you can light one light.
//  Nobody writes down a name. Nobody keeps score in here.
//
//  Try this: change HOLD, and see how long a flame needs to wake up.
// ============================================================

(function () {
  const kit = Art.kit;
  const HOLD = 2.4;                // seconds your thumb stays down until the flame is awake
  const ONE_TAP = 0.2;             // a short tap wakes this much of it. So five taps are a flame, too
  const ASKS = 14;                 // seconds the question waits for you, and not one more. Nobody touched the jar? Then it stays dark, and that is fine, too
  const SAYS_NO = 3;               // so many taps next to the jar mean: not today
  const TAP_REST = 0.8;            // taps faster than this are only one tap. So a fast thumb still gets to read the question
  const NEAR_JAR = 110;            // a tap this close to the jar is no "no". It only missed a little
  const KEY_YES = 0.7;             // on a keyboard: so long Space stays down until it is a yes. A short press was only meant for the line before
  const EVENING = 0.3;             // and so much darker the park gets with every "not today"
  const NAME_TIME = 6;             // so long nothing can hurry you while you say a name
  const COMES_IN = 2.3;            // seconds until your visitor stands next to you
  const PUTS_DOWN = 1.5;           // and until their light, or their bread, is on the ground
  const FLY_AWAY = 5.4;            // how long the monarchs need, while Xochi says thank you
  const NAMES = 54;                // small lights in the park that wake up, one after another
  const MONARCHS = 11;
  const CLOSE = 130, STILL = 0.7;  // in the level: how near you stand, and for how many seconds
  const OVER_THE_TOP = 200;        // the fence goes over the top of a hill. On the other side, this far from the middle, you still stand next to it
  const SOFT_GRASS = 1500;         // you let go on the hill at the fence? Then the grass stops you this fast
  const LOOK_PACE = 110;           // the very first time, the grass at the fence is so deep that you walk this slowly. Running is 430
  const YOUR_JAR = 26;             // your own jar stands this far in front of the middle of the fence
  const FENCE_FROM = 190, FENCE_TO = 130;                        // from so far in front of the middle until so far behind it
  const SHE_FLIES = 420;           // and from here Xochi flies ahead and waits for you there
  const WALKED_ON = 320;           // you are this far behind the fence? Then you walked on, and her question goes away
  const NO_FRAMES = 640;           // so far around the fence there is no empty frame. That is more than an upright phone shows you
  const READ_IT = 2;               // a line that matters stays at least this long (and a tiny bit more), however fast you tap

  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", TEAL = "#17706a";
  const MARIGOLD = "#f5891f", GOLD = "#ffc53d", PINK = "#e4518f", PURPLE = "#7c46a5", SEA = "#23a29b";
  const GLASS = ["#ffd9a0", "#f7a9c4", "#9fdcd2", "#ffe08a", "#c9b3ea"];
  const WARM = "255, 190, 96";                                   // the color of candle light, for kit.glow

  // Both places belong to this game. So the words only say who the lights are for, and nothing about the real festival.
  const WORDS = {
    fence: "These lights are for families who are apart. Far is not gone.",
    altar: "This altar is for people who died."
  };
  const ASK = "Want to light one for somebody you love? It stays lit.";
  const SAY_IT = "Is there a name you want to say? Say it out loud, I'll wait.";
  const THANKS = BOOK.ddlm.talk.find(([at]) => at === "bell")[1];        // what she always said at this bell

  let lastPlace = "fence";         // only until you close the page. Where you stood is never saved


  // ==========================================================
  //  1. TWO HANDS. First the question: a touch on the jar is a yes.
  //  Taps next to it are a "not today".
  //  Then hold your thumb, and a flame wakes up. Lift it and the
  //  flame just waits for you. Nothing is lost.
  // ==========================================================

  const REST_ON_JAR = () => ({ keys: ["jump"], thumb: now => ({ x: 0, y: 0, down: now > 0.3 && now < 2.2 }) });       // the big thumb that shows how: it rests on the jar

  // Only the jar is a yes. Nobody ever lights a light for you that you did not want.
  addHand("ddlmAsk", {
    down(room, beat, x, y) { if (room.beatTime > 0.6 && room.spotAt(x, y)) room.done(); },      // not in the first moment: a fast second tap was meant for the line before
    tap(room, beat, x, y) {
      const { jar } = places(room);
      if (Math.hypot(x - jar.x, y - jar.y + 34) > NEAR_JAR) sayNo(room);
      showHow(room);
    },
    key(room, beat, name) { if (name !== "jump") sayNo(room); },
    // That was too short for a yes. You turned the lines with Enter? Then a short press of Enter is a tap next to the jar: three of them are a "not today".
    // A short press of Space is never a no.
    keyUp(room, beat, name, byEnter) {
      if (name !== "jump") return;
      if (byEnter) sayNo(room);
      showHow(room);
    },
    step(room, beat) {
      const key = keyOnJar(room);
      if (key && key.beat === room.beatNow) { if (room.time - key.since > KEY_YES) room.done(); }
      else if (room.beatTime > ASKS) notToday(room);
    },
    shows: REST_ON_JAR,
    play: room => [["wait", 0.7], ["hold", KEY_YES + 0.2, places(room).jar.x, places(room).jar.y - 34]]
  });

  // Space, or the A button, while there is a jar to touch.
  const keyOnJar = room => room.beat.spots && room.finger && room.finger.name === "jump" ? room.finger : null;

  // From now on the big thumb rests on the jar, or the key goes down under it. So you see what a yes looks like.
  function showHow(room) { if (!room.misses) room.miss(); }

  // One tap can be an accident. So the park only gets a little darker, and the third one is a no.
  function sayNo(room) {
    const my = room.my;
    if (room.beatTime < 0.6 || room.time - my.noAt < TAP_REST) return;
    my.noAt = room.time;
    my.no++;
    if (my.no === SAYS_NO) notToday(room);
  }

  // The room ends here, softly. The jar in the park stays dark, and you can come back to it.
  function notToday(room) {
    room.list.splice(room.beatNow + 1, room.list.length, { slow: true, seconds: 1.4, start() { room.my.leavesAt = room.time; } });
    room.done();
  }

  addHand("ddlmFlame", {
    down(room) { room.my.before = room.my.flame; },
    key(room) { this.down(room); },
    step(room, beat, dt) { if (room.finger) this.grow(room, room.my.flame + dt / HOLD); },
    // Only a short tap? It counts, and then the big thumb shows that you may stay.
    tap(room, beat) {
      if (!this.grow(room, Math.max(room.my.flame, room.my.before + ONE_TAP))) room.miss();
    },
    keyUp(room, beat) { this.tap(room, beat); },
    grow(room, flame) {
      room.my.flame = Math.min(1, flame);
      if (room.my.flame === 1) room.done();
      return room.my.flame === 1;
    },
    shows: REST_ON_JAR,
    play: () => [["hold", HOLD + 0.4]]
  });


  // ==========================================================
  //  2. WHAT HAPPENS, ONE BEAT AFTER THE OTHER
  // ==========================================================

  const jarSpot = room => { const { jar } = places(room); return [{ id: "jar", x: jar.x, y: jar.y - 34, size: 52 }]; };

  // A line that matters. First no fast thumb can take it away. After that a tap goes on, as always.
  const calmLine = (say, start) => [{ slow: true, seconds: READ_IT, say, start }, { say }];

  const BEATS = [
    ...calmLine(room => WORDS[room.my.at]),
    { hand: "ddlmAsk", gentle: true, spots: jarSpot, say: ASK },
    { hand: "ddlmFlame", patience: 5, spots: jarSpot,                                    // no words at all
      start(room) { room.my.no = 0; },                                                   // you said yes, so the evening gets bright again
      done(room) {
        room.my.flame = 1;
        room.my.litAt = Math.max(0.01, room.time);
        Sound.play("bowl");
        rememberLight();
        if (room.how.park) room.how.park.lightLit = room.my.at;                         // now the jar in the level burns, too
      } },
    { slow: true, seconds: NAME_TIME, say: SAY_IT },
    { patience: 6, say: SAY_IT },                                                       // she really waits: until you tap, or until it was quiet for a while
    { slow: true, seconds: COMES_IN + PUTS_DOWN + 0.8,
      start(room) {
        room.my.comesAt = Math.max(0.01, room.time);
        room.later(COMES_IN + PUTS_DOWN, () => Sound.play("chime"));
      } },
    ...calmLine("Look. You're not the only one with a light here."),
    ...calmLine("This quiet isn't empty. It's full of names.", room => { room.my.namesAt = Math.max(0.01, room.time); }),
    { slow: true, seconds: FLY_AWAY, say: room => room.how.thanked ? "" : THANKS,                       // the monarchs lift off
      start(room) {
        room.my.liftAt = Math.max(0.01, room.time);
        if (room.how.park) room.how.park.thanked = true;                                // she says it only once
      } }
  ];

  // The only thing that is ever saved: one light is lit. Not where, and not for whom.
  const wasHere = () => boxes.story.seen.includes("one-light");
  function rememberLight() {
    if (!wasHere()) boxes.story.seen.push("one-light");
    keepBox("story");
  }

  addRoom("ddlmLight", {
    chapter: "ddlm", name: "Día de los Muertos", music: null, place: "ddlm", calm: true, quiet: true,
    start: room => ({ at: room.how.at || lastPlace, again: wasHere(), flame: 0, before: 0, litAt: 0, comesAt: 0, namesAt: 0, liftAt: 0, leavesAt: 0, helper: 0, no: 0, noAt: 0, gloom: 0, warm: 0, quiet: {} }),
    beats: BEATS,
    // You can't, or you don't want to? Then Xochi flies down and wakes the flame with you.
    step(room, dt) {
      const my = room.my, helping = room.together > 0 && room.beat.hand === "ddlmFlame";
      my.helper += ((helping ? 1 : 0) - my.helper) * Math.min(1, dt * 5);
      my.gloom += (my.no * EVENING - my.gloom) * Math.min(1, dt * 5);                     // your taps next to the jar
      my.warm += ((keyOnJar(room) ? 1 : 0) - my.warm) * Math.min(1, dt * 4);              // your key on the jar
      if (helping) my.flame = Math.min(1, my.flame + dt / 1.5);
    },
    draw
  });


  // ==========================================================
  //  3. THE PICTURE
  // ==========================================================

  // Where things stand. We ask every time, because a phone can turn.
  function places(room) {
    const { left, bottom, middle, upright } = room.box, floor = bottom - (upright ? 236 : 74), size = upright ? 2 : 1.6, altar = room.my.at === "altar";
    const friend = middle + (altar ? (upright ? 130 : 112) : upright ? 92 : 68);
    return {
      floor, size, back: floor - (upright ? 62 : 40), upright, middle,
      you: middle - (upright ? 172 : 235), jar: { x: middle - (upright ? 52 : 80), y: floor + 30 },
      friend, second: friend + size * 43, theirs: { x: friend - size * (altar ? 32 : 22), y: floor + 34 },       // as far as they reach when they bend down
      air: { x: middle - (upright ? 130 : 163), y: floor - (upright ? 266 : 212) },                               // here Xochi hovers: over your shoulder, away from the fence and the altar
      last: { x: upright ? left + 26 : Math.max(left + 34, middle - 420), y: floor - (upright ? 206 : 178) }                           // far out in the dark park, not at the fence and not at the altar: we never know who it was for
    };
  }

  const since = (room, moment) => moment ? room.time - moment : 0;
  const part = (time, seconds) => Math.max(0, Math.min(1, time / seconds));
  const soft = p => p * p * (3 - 2 * p);

  function draw(brush, room, t) {
    const my = room.my, at = places(room), grown = my.flame + 0.3 * soft(part(since(room, my.comesAt), 1.6)), holds = room.finger && room.beat.hand === "ddlmFlame";
    room.painted(brush, "park " + my.at, (pen, box) => paintPark(pen, box, room, my.at));
    if (my.again) drawLastLight(brush, room, at.last, t);
    drawNames(brush, room, at, t);
    drawFlames(brush, room, at, t);
    if (my.at === "fence") drawWhistle(brush, at, t);
    drawLightPool(brush, at, grown);
    if (my.warm > 0.01) kit.glow(brush, at.jar.x, at.jar.y - 34, 60 + 90 * my.warm, WARM, 0.7 * my.warm);          // on a keyboard you see that the jar feels your key
    drawVisitors(brush, room, at, t);
    drawQuietly(brush, room, "you", holds ? "handOut" : "stand", at.you, at.floor, t, { size: at.size * (heroNow().id === "mascot" ? 0.6 : 1), reach: 1, whistle: my.at === "altar" ? false : undefined });      // no whistle at the altar
    drawJar(brush, room, at.jar.x, at.jar.y, 1, my.flame ? grown : 0, 0, t);
    drawSparks(brush, room, at, t);
    drawXochi(brush, room, at, t);
    drawMonarchs(brush, room, at, t);
    drawDusk(brush, room);
  }

  // The light you lit last time. It stayed lit: far out in the dark park, in a tree.
  function drawLastLight(brush, room, { x, y }, t) {
    kit.line(brush, x, y - 48, x, y - 33, 2.5, INK);
    drawJar(brush, room, x, y, 0.42, 1, 3, t);
  }

  // Your light falls on the grass, and on everybody's shoes.
  function drawLightPool(brush, at, grown) {
    if (!grown) return;
    brush.save();
    brush.translate(at.jar.x, at.jar.y);
    brush.scale(1, 0.34);
    kit.glow(brush, 0, 0, 90 + 250 * grown, WARM, 0.8 * Math.min(1, grown));
    brush.restore();
    kit.glow(brush, at.jar.x, at.jar.y - 40, 40 + 120 * grown, WARM, 0.45 * Math.min(1, grown));
  }

  // The picture comes out of the dark, and at the end it goes back to the park.
  function drawDusk(brush, room) {
    const { left, top, wide, tall } = room.box, dark = Math.max(1 - part(room.time, 0.7), part(since(room, room.my.liftAt) - FLY_AWAY + 0.6, 0.6), part(since(room, room.my.leavesAt), 1.2), room.my.gloom);
    if (dark <= 0) return;
    brush.fillStyle = "rgba(29, 20, 52, " + dark + ")";
    brush.fillRect(left, top, wide, tall);
  }

  // ---------- who comes and stays ----------

  function drawVisitors(brush, room, at, t) {
    const my = room.my, { size, floor, theirs } = at;
    if (!my.comesAt) return;
    const time = since(room, my.comesAt), way = soft(part(time, COMES_IN)), putting = part(time - COMES_IN, PUTS_DOWN), walks = way < 1, busy = putting > 0 && putting < 1;
    const far = room.box.right + 60 - at.middle, x = at.friend + far * (1 - way), down = soft(part(putting, 0.55)), bend = { from: "stand", blend: soft(Math.sin(putting * Math.PI)) };
    if (my.at === "fence") {
      // The boy in the dinosaur hat is one year taller. His tía has his hand. We don't ask, and he doesn't tell.
      const pose = walks ? "walkHand" : busy ? "stand" : "holdHand", tia = { x: at.second + far * (1 - way), y: floor - 6 };
      const hand = busy ? undefined : handSpot("tia", pose, tia.x, tia.y, { size, flip: true, reach: -1 });
      drawPerson(brush, "tia", pose, tia.x, tia.y, t, { size, flip: true, reach: -1 });
      drawPerson(brush, "dino", busy ? "foldDown" : pose, x, floor + 6, t, { size: size * 1.12, flip: true, older: true, reach: busy ? undefined : 1, hand, ...(busy ? bend : {}) });
      drawJar(brush, room, x - size * 13 + (theirs.x - x + size * 13) * down, floor - size * 17 + (theirs.y - floor + size * 17) * down, 0.8, 1, 1, t);
    } else {
      // Doña Meche goes down a little in her knees, both feet on the grass, and her hand stays on the plate until it stands.
      const plate = { x: x - size * 31, y: floor - size * 42 }, now = { x: plate.x + (theirs.x - plate.x) * down, y: plate.y + (theirs.y - plate.y) * down }, back = soft(part(putting - 0.6, 0.4));
      const rest = handSpot("meche", "stand", x, floor, { size, flip: true }), hand = { x: now.x + 14 * down + (rest.x - now.x - 14 * down) * back, y: now.y + (rest.y - now.y) * back };
      drawQuietly(brush, room, "meche", walks ? "walk" : busy ? "ddlmPutDown" : "stand", x, floor, t, { size, flip: true, hand: walks || busy ? hand : undefined, ...(busy ? { ...bend, from: "ddlmHold" } : {}) });
      drawBread(brush, now.x, now.y);
    }
  }

  CLASS_POSES.ddlmHold = t => ({ ...CLASS_POSES.stand(t), free: true });
  CLASS_POSES.ddlmPutDown = t => ({ front: [322, 372], back: [262, 322], free: true, straight: true, body: 0.5, head: -0.16, tall: 0.86, slide: -16, extra: 0.3 });

  // ---------- quiet faces ----------
  // Nobody laughs out loud at a place like this. You and Doña Meche have a small closed smile here, until the monarchs lift off.
  // It is the same person. Only the head is painted one more time, with another mouth. (The boy and his tía smile like that all day.)

  function drawQuietly(brush, room, who, pose, x, y, t, more) {
    const quiet = !room.my.liftAt && quietOne(room, who);
    if (quiet) drawPuppetPerson(brush, who, quiet, pose, x, y, t, { ...more, gray: 0 }); else drawPerson(brush, who, pose, x, y, t, more);
  }

  function quietOne(room, who) {
    const one = who === "you" ? heroNow() : Cartoons.puppet(who), { quiet } = room.my;
    if (quiet[who] === undefined) {
      const head = quietHead(one);
      quiet[who] = head && { ...one, cut: null, gray: null, heads: {}, parts: { ...one.parts, head: { ...one.parts.head, ...head } } };
    }
    return quiet[who];
  }

  // A hero you drew keeps the face you drew. Then this gives back null.
  function quietHead(one) {
    const smile = b => HeroKit.smile(b, 218, 148, 16, 5), { look, plan, headWith } = one, old = one.parts && one.parts.head;
    if (look || plan) {
      const page = blankPage(old.image.width, old.image.height);
      page.brush.translate(-old.left, -old.top);
      HeroKit.founder(look ? Me.planFor({ ...look, smile: "small" }) : { ...plan, mouth: smile }).paint.head(page.brush);
      return { image: page };
    }
    if (!headWith) return null;
    const head = headWith("serious"), { brush } = head.image, { headSize = 1 } = one.bones;       // a neighbor: a calm line is there already, and with both corners up it is a smile
    brush.save();
    brush.translate(204 - head.left, 178 - head.top);
    brush.scale(headSize, headSize);
    for (const way of [-1, 1]) HeroKit.bend(brush, [6 + way * 12, -25.8, 6 + way * 19, -26, 6 + way * 23, -32], 7.5, INK);
    brush.restore();
    return head;
  }

  // Xochi hovers in the air on your side. She is a light first of all, and she never sits on the fence or on the altar.
  // When you need help, she flies down and is the match.
  function drawXochi(brush, room, at, t) {
    const near = soft(room.my.helper), flicker = 1 + Math.sin(t * 7) * 0.04;
    const x = at.air.x + (at.jar.x + 20 - at.air.x) * near, y = at.air.y + (at.jar.y - 74 - at.air.y) * near + Math.sin(t * 1.7) * 6;
    kit.glow(brush, x, y, 190 * flicker, "255, 205, 90", 0.75);
    kit.glow(brush, x, y, 104 * flicker, "255, 250, 215", 1);
    if (heroNow().id !== "mascot") drawPerson(brush, "xochi", "stand", x, y + 20, t, { size: 0.44, whistle: false });      // you ARE Xochi? Then here is only a spark
  }

  // While you hold: small sparks from your thumb to the wick.
  function drawSparks(brush, room, at, t) {
    const finger = room.finger;                                  // a key has no place on the glass
    if (!finger || finger.name || String(finger.id).startsWith("key") || room.beat.hand !== "ddlmFlame") return;
    kit.glow(brush, finger.x, finger.y, 74, WARM, 0.8);
    for (let i = 0; i < 6; i++) {
      const go = (t * 0.8 + i / 6) % 1, x = finger.x + (at.jar.x - finger.x) * go, y = finger.y + (at.jar.y - 44 - finger.y) * go;
      kit.glow(brush, x + Math.sin(t * 5 + i * 2) * 9 * (1 - go), y, 15, "255, 236, 180", 0.9);
    }
  }

  // ---------- jars, flames, bread, a whistle ----------

  // A jar with a candle in it. x, y is the ground. flame 0 is a dark wick.
  function drawJar(brush, room, x, y, size, flame, color, t) {
    const jar = room.strip("jar " + color, 72, 92, pen => paintJar(pen, 36, 88, GLASS[color]));
    if (flame > 0) kit.glow(brush, x, y - 34 * size, 54 * size * (0.8 + flame * 0.4), WARM, 0.9);
    if (flame > 0) drawFlame(brush, x, y - 30 * size, 15 * size * Math.min(1.3, 0.25 + flame), t, x);
    brush.drawImage(jar, x - 36 * size, y - 88 * size, 72 * size, 92 * size);
  }

  function paintJar(pen, x, foot, glass) {
    pen.strokeStyle = INK;
    pen.lineWidth = 3.5;
    pen.beginPath();
    pen.ellipse(x, foot - 62, 24, 20, 0, Math.PI, 0);                                     // the wire handle
    pen.stroke();
    kit.inked(pen, () => kit.roundBox(pen, x - 9, foot - 26, 18, 20, 3), CREAM, 2.5, INK);   // the candle
    pen.save();
    pen.globalAlpha = 0.34;
    pen.beginPath();
    kit.roundBox(pen, x - 26, foot - 56, 52, 54, 13);
    pen.fillStyle = glass;
    pen.fill();
    pen.restore();
    pen.beginPath();
    kit.roundBox(pen, x - 26, foot - 56, 52, 54, 13);
    pen.lineWidth = 4;
    pen.stroke();
    kit.inked(pen, () => kit.roundBox(pen, x - 23, foot - 64, 46, 10, 4), "#d8b36a", 3.5, INK);
    kit.line(pen, x - 17, foot - 45, x - 17, foot - 18, 4, "rgba(255, 255, 255, 0.75)");
  }

  function drawFlame(brush, x, y, size, t, seed) {
    const lean = Math.sin(t * 5 + seed) * size * 0.16, tall = size * (1.5 + Math.sin(t * 8.3 + seed * 1.7) * 0.12);
    for (const [wide, high, color] of [[0.62, 1, "#f5891f"], [0.4, 0.68, "#ffd23f"], [0.2, 0.36, "#fffbe6"]]) {
      brush.beginPath();
      brush.moveTo(x + lean, y - tall * high);
      brush.quadraticCurveTo(x + size * wide * 1.5, y - tall * 0.2, x, y + 1);
      brush.quadraticCurveTo(x - size * wide * 1.5, y - tall * 0.2, x + lean, y - tall * high);
      brush.fillStyle = color;
      brush.fill();
    }
  }

  // Pan de muerto on a small plate: round and sweet, with little bones of dough on top.
  function drawBread(brush, x, y) {
    kit.inked(brush, () => kit.oval(brush, x, y - 4, 40, 9), CREAM, 4, INK);
    kit.toy(brush, () => { brush.arc(x, y - 7, 29, Math.PI, 0); brush.closePath(); }, "#d98f4e", 4, INK, () => {
      for (const way of [-1, 1]) kit.line(brush, x + way * 26, y - 12, x - way * 8, y - 32, 8, "#efc48c");
      for (let i = 0; i < 9; i++) kit.box(brush, x - 24 + i * 6, y - 14 - (i % 3) * 6, 2.4, 2.4, "#fff8e4");        // sugar
    });
    kit.inked(brush, () => kit.circle(brush, x, y - 35, 5.5), "#efc48c", 3, INK);
  }

  // One whistle on a string. It hangs on the fence, and that is all.
  function drawWhistle(brush, at, t, scale = 1.3, x = at.middle - 66, y = at.back - 104) {
    brush.save();
    brush.translate(x, y);
    brush.scale(scale, scale);
    brush.rotate(Math.sin(t * 1.3) * 0.07);
    for (const way of [-1, 1]) kit.line(brush, way * 9, -4, 0, 34, 3.5, TEAL);
    kit.inked(brush, () => { kit.roundBox(brush, -4, 34, 30, 12, 4); kit.circle(brush, 0, 45, 13); }, YELLOW, 4, INK);
    kit.inked(brush, () => kit.circle(brush, 0, 45, 4.5), "#a86a1c", 2.5, INK);
    kit.line(brush, 13, 38, 21, 38, 2.5, "#fff6cf");
    brush.restore();
  }

  // ---------- the small lights of everybody else ----------

  function flamesOf(room, at) {
    if (room.my.at === "altar") return altarCandles(at);
    return fenceJars(room.box, at).map(jar => ({ x: jar.x, y: jar.y - 26 * jar.size, size: 10 * jar.size }));
  }
  function drawFlames(brush, room, at, t) {
    for (const flame of flamesOf(room, at)) {
      kit.glow(brush, flame.x, flame.y - 6, flame.size * 5.4, WARM, 0.75 + Math.sin(t * 3 + flame.x) * 0.1);
      drawFlame(brush, flame.x, flame.y, flame.size, t, flame.x);
    }
  }

  // All over the dark park lights wake up. Every one is a name somebody said.
  function drawNames(brush, room, at, t) {
    const time = since(room, room.my.namesAt), { left, wide } = room.box, hill = at.back - 96;
    if (!time) return;
    for (let i = 0; i < NAMES; i++) {
      const awake = part(time - i * 0.075, 0.8), deep = kit.hash(i, 71);
      if (awake <= 0) break;
      const x = left + ((i * 0.618) % 1) * wide, y = hill - 62 + deep * 118, size = 5 + deep * 8;
      kit.glow(brush, x, y, size * 3.2 * awake, WARM, 0.8 + Math.sin(t * 2.4 + i) * 0.15);
      brush.fillStyle = "#fff0c4";
      brush.fillRect(x - size * 0.16, y - size * 0.3, size * 0.32, size * 0.6);
    }
  }

  // ---------- the monarchs ----------

  function drawMonarchs(brush, room, at, t) {
    const time = since(room, room.my.liftAt);
    if (!time) return;
    const wing = room.strip("wing", 60, 84, pen => paintWing(pen));
    for (let i = 0; i < MONARCHS; i++) {
      const go = time - i * 0.2, side = i % 2 ? 1 : -1;
      if (go < 0) continue;
      const x = room.box.middle - 210 + i * 42 + Math.sin(go * 2.1 + i) * 34 + side * go * go * 7, y = at.back - 70 - (i % 4) * 26 - go * go * 34 - go * 34;
      const size = 0.42 + (i % 3) * 0.12, open = 0.25 + 0.75 * Math.abs(Math.sin(go * 11 + i));
      brush.save();
      brush.translate(x, y);
      brush.rotate(side * 0.3 + Math.sin(go * 3 + i) * 0.2);
      brush.scale(size, size);
      for (const way of [-1, 1]) {
        brush.save();
        brush.scale(way * open, 1);
        brush.drawImage(wing, 0, -46, 60, 84);
        brush.restore();
      }
      kit.line(brush, 0, -16, 0, 20, 7, INK);
      brush.restore();
    }
  }

  // The right wing, with the body at x = 0.
  function paintWing(pen) {
    pen.translate(0, 46);
    kit.inked(pen, () => { pen.moveTo(0, 0); pen.bezierCurveTo(12, -42, 58, -48, 56, -14); pen.bezierCurveTo(54, 8, 22, 9, 0, 2); }, MARIGOLD, 6, INK);
    kit.inked(pen, () => { pen.moveTo(0, 0); pen.bezierCurveTo(38, 4, 50, 28, 26, 36); pen.bezierCurveTo(10, 38, 2, 20, 0, 0); }, GOLD, 6, INK);
    for (const [x, y] of [[20, -12], [32, -20], [26, 6]]) kit.line(pen, 2, 0, x + 18, y - 4, 3.5, INK);
    for (const [x, y] of [[48, -26], [50, -14], [33, 29]]) kit.inked(pen, () => kit.circle(pen, x, y, 2.4), CREAM, 0.1, CREAM);
  }


  // ==========================================================
  //  4. THE PARK IN THE EVENING. Painted once.
  // ==========================================================

  function paintPark(pen, box, room, kind) {
    const at = places(room), { left, top, right, wide, tall, middle } = box, hill = at.back - 96;
    const sky = pen.createLinearGradient(0, top, 0, hill);
    [["#17143a", 0], ["#33275f", 0.45], ["#7a4377", 0.8], ["#e58a5c", 1]].forEach(([color, stop]) => sky.addColorStop(stop, color));
    pen.fillStyle = sky;
    pen.fillRect(left, top, wide, tall);
    for (let i = 0; i < 70; i++) {
      const y = top + kit.hash(i, 31) * (hill - top) * 0.72, size = 1.2 + kit.hash(i, 32) * 2.2;
      kit.box(pen, left + kit.hash(i, 33) * wide, y, size, size, "rgba(255, 244, 214, " + (0.35 + kit.hash(i, 34) * 0.6) + ")");
    }
    paintMoon(pen, left + wide * (at.upright ? 0.2 : 0.13), top + (at.upright ? tall * 0.25 : 178));
    paintHills(pen, box, hill);
    paintTent(pen, middle + (at.upright ? 150 : 330), hill + 10, at.upright ? 0.9 : 1.1);
    paintGrass(pen, box, at, hill);
    paintPapers(pen, box, at);
    if (kind === "fence") paintFence(pen, box, at); else paintAltar(pen, box.middle + 14, at.back + 12, at.upright ? 1.02 : 0.96);
    paintFront(pen, box, at);
  }

  function paintMoon(pen, x, y) {
    kit.glow(pen, x, y, 120, "255, 232, 190", 0.5);
    pen.beginPath();
    kit.circle(pen, x, y, 30);
    pen.fillStyle = "#fff0cd";
    pen.fill();
    for (const [dx, dy, r] of [[-9, -7, 6], [10, 4, 8], [-4, 13, 4]]) { pen.beginPath(); kit.circle(pen, x + dx, y + dy, r); pen.fillStyle = "#f1d9ab"; pen.fill(); }
  }

  // Dark round trees far away.
  function paintHills(pen, box, hill) {
    for (const [color, up, size, seed] of [["#53325f", 34, 44, 41], ["#38264f", 10, 56, 42]]) {
      pen.beginPath();
      for (let x = box.left - 40, i = 0; x < box.right + 60; x += size * 0.8, i++) kit.circle(pen, x, hill - up - kit.hash(i, seed) * 34, size * (0.6 + kit.hash(i, seed + 5) * 0.6));
      pen.rect(box.left, hill - up, box.wide, up + 40);
      pen.fillStyle = color;
      pen.fill();
    }
  }

  // The big white tent of the level, far away, with all its lamps on.
  function paintTent(pen, x, foot, size) {
    pen.save();
    pen.translate(x, foot);
    pen.scale(size, size);
    kit.glow(pen, 0, -40, 190, "255, 206, 130", 0.7);
    pen.beginPath();
    pen.moveTo(-120, -46);
    pen.quadraticCurveTo(-62, -58, -50, -104);
    pen.quadraticCurveTo(-24, -66, 0, -64);
    pen.quadraticCurveTo(24, -66, 50, -104);
    pen.quadraticCurveTo(62, -58, 120, -46);
    pen.lineTo(112, 0);
    pen.lineTo(-112, 0);
    pen.closePath();
    pen.fillStyle = "#f6cf94";
    pen.fill();
    kit.box(pen, -100, -42, 200, 42, "#ffe2a6");
    for (let i = 0; i < 9; i++) kit.box(pen, -92 + i * 22, -42, 14, 10 + (i % 2) * 4, [PINK, PURPLE, SEA, MARIGOLD][i % 4]);
    for (const post of [-104, -34, 34, 100]) kit.box(pen, post, -46, 5, 46, "#b98455");
    for (let i = 0; i < 7; i++) { pen.beginPath(); kit.circle(pen, -78 + i * 26, -12, 6); pen.rect(-84 + i * 26, -8, 12, 10); pen.fillStyle = "#8b5a4a"; pen.fill(); }
    pen.restore();
  }

  function paintGrass(pen, box, at, hill) {
    const grass = pen.createLinearGradient(0, hill, 0, box.bottom);
    grass.addColorStop(0, "#5a5a55");
    grass.addColorStop(0.25, "#34533f");
    grass.addColorStop(1, "#1c2f33");
    pen.fillStyle = grass;
    pen.fillRect(box.left, hill + 14, box.wide, box.bottom - hill);
    pen.beginPath();
    for (let i = 0; i < 260; i++) {
      const deep = kit.hash(i, 51), y = hill + 24 + deep * (box.bottom - hill), x = box.left + kit.hash(i, 52) * box.wide, tall = 4 + deep * 11;
      pen.moveTo(x, y);
      pen.lineTo(x + 3, y - tall);
      pen.moveTo(x + 4, y);
      pen.lineTo(x + 9, y - tall * 0.7);
    }
    pen.lineWidth = 2;
    pen.strokeStyle = "rgba(122, 160, 104, 0.4)";
    pen.stroke();
    for (let i = 0; i < 46; i++) {                                                       // petals that fell here all day
      const x = at.jar.x + (kit.hash(i, 53) - 0.5) * box.wide * 0.8, y = at.floor + 8 + kit.hash(i, 54) * 120;
      pen.beginPath();
      pen.ellipse(x, y, 5.5, 2.8, kit.hash(i, 55) * 3, 0, kit.TAU);
      pen.fillStyle = i % 3 ? "#d9781f" : "#f3b23c";
      pen.fill();
    }
  }

  // Cut paper on strings, high above everybody.
  function paintPapers(pen, box, at) {
    const rows = at.upright ? [[box.top + box.tall * 0.33, 46], [box.top + box.tall * 0.42, 60]] : [[96, 40]];
    rows.forEach(([y, sag], row) => {
      const line = part => ({ x: box.left - 20 + (box.wide + 40) * part, y: y + (row ? 26 : 0) * (1 - part) + Math.sin(part * Math.PI) * sag });
      pen.beginPath();
      for (let i = 0; i <= 20; i++) { const spot = line(i / 20); pen.lineTo(spot.x, spot.y); }
      pen.lineWidth = 3;
      pen.strokeStyle = INK;
      pen.stroke();
      const many = Math.round(box.wide / 62);
      for (let i = 0; i < many; i++) {
        const spot = line((i + 0.5) / many);
        paintPaper(pen, spot.x, spot.y, ["#b8457c", "#6a3f92", "#1f837f", "#cf7427"][(i + row) % 4], i);
      }
    });
  }

  function paintPaper(pen, x, y, color, i) {
    pen.save();
    pen.translate(x, y);
    pen.rotate((kit.hash(i, 61) - 0.5) * 0.14);
    kit.inked(pen, () => {
      pen.moveTo(-20, 0);
      pen.lineTo(20, 0);
      pen.lineTo(20, 34);
      for (let k = 0; k < 4; k++) pen.quadraticCurveTo(15 - k * 10, 44, 10 - k * 10, 34);
      pen.closePath();
    }, color, 3, INK);
    pen.fillStyle = "#33275f";                                                          // the holes: you see the sky
    pen.beginPath();
    if (i % 2) for (let k = 0; k < 5; k++) kit.circle(pen, Math.cos(k * kit.TAU / 5) * 7, 17 + Math.sin(k * kit.TAU / 5) * 7, 3.6);
    else kit.polygon(pen, [0, 7, 9, 17, 0, 27, -9, 17]);
    kit.circle(pen, -13, 8, 2);
    kit.circle(pen, 13, 8, 2);
    pen.fill();
    pen.restore();
  }

  // Marigolds close to us, in the two corners at the bottom. They make the park deep.
  function paintFront(pen, box, at) {
    for (const side of [-1, 1]) {
      const edge = side < 0 ? box.left : box.right, many = at.upright ? 26 : 15, far = at.upright ? 210 : 190, tall = at.upright ? 118 : 46;
      for (let i = 0; i < many; i++) {
        const away = i / many, x = edge - side * far * (1 - away) * (0.35 + kit.hash(i, 81 + side) * 0.75), y = box.bottom + 14 - tall * (1 - away) * (1 - Math.abs(x - edge) / far * 0.8);
        kit.line(pen, x, y, x - side * 4, y + 60, 5, "#22402f");
        paintFlower(pen, x, y, 17 + kit.hash(i, 83) * 9, i % 4 === 1);
      }
    }
    const shade = pen.createLinearGradient(0, box.bottom - 150, 0, box.bottom);
    shade.addColorStop(0, "rgba(23, 20, 58, 0)");
    shade.addColorStop(1, "rgba(23, 20, 58, 0.62)");
    pen.fillStyle = shade;
    pen.fillRect(box.left, box.bottom - 150, box.wide, 150);
  }

  // ---------- the fence: a row of small lights in jars ----------

  const POST = 132;
  // Jars hang on the top rail, and a few stand in the grass.
  function fenceJars(box, at) {
    const jars = [];
    for (let x = box.middle - POST * 6 - 33, i = 0; x < box.right + 60; x += POST / 2, i++) {
      if (x < box.left - 40) continue;
      jars.push({ x, y: at.back - 34 - (i % 3) * 7, size: 0.62, color: i % 5 });
      if (i % 4 === 1) jars.push({ x: x + 33, y: at.back + 12, size: 0.7, color: (i + 2) % 5 });
    }
    return jars;
  }

  function paintFence(pen, box, at) {
    const top = at.back - 116, wood = "#8f6a55", shade = "#6d4c46";
    for (const y of [top + 14, top + 74]) kit.toy(pen, () => kit.roundBox(pen, box.left - 20, y, box.wide + 40, 17, 4), wood, 5, INK, () => {
      kit.box(pen, box.left - 20, y + 11, box.wide + 40, 7, shade);
      for (let x = box.left; x < box.right; x += 46) kit.line(pen, x, y + 6, x + 26, y + 6, 2, "#a57f66");
    });
    for (let x = box.middle - POST * 6; x < box.right + 40; x += POST) {
      if (x < box.left - 40) continue;
      kit.toy(pen, () => kit.polygon(pen, [x - 11, top + 4, x, top - 9, x + 11, top + 4, x + 11, at.back + 6, x - 11, at.back + 6]), wood, 5, INK, () => {
        kit.box(pen, x + 3, top - 10, 10, 140, shade);
        kit.box(pen, x - 8, top + 8, 3, 100, "#a57f66");
      });
    }
    fenceJars(box, at).forEach((jar, i) => {
      if (jar.y < at.back) kit.line(pen, jar.x, top + 24, jar.x, jar.y - 78 * jar.size, 3, INK);
      kit.glow(pen, jar.x, jar.y - 26, 74, WARM, 0.55);
      pen.save();
      pen.translate(jar.x, jar.y);
      pen.scale(jar.size, jar.size);
      paintJar(pen, 0, 0, GLASS[jar.color]);
      pen.restore();
      if (i % 5 === 2 && jar.y < at.back) paintRibbon(pen, jar.x - 33, top + 20, [PINK, SEA, YELLOW][i % 3]);
    });
  }

  function paintRibbon(pen, x, y, color) {
    kit.inked(pen, () => kit.polygon(pen, [x - 4, y, x + 4, y, x + 9, y + 34, x + 3, y + 29, x - 3, y + 36]), color, 3, INK);
    kit.inked(pen, () => { kit.oval(pen, x - 8, y, 8, 5); kit.oval(pen, x + 8, y, 8, 5); }, color, 3, INK);
  }

  // ---------- the altar: small frames with a flower, and no face in any of them ----------

  const TIERS = [[380, 58], [286, 54], [192, 50]];               // how wide and how tall each step is, from the ground up

  function altarCandles(at) {
    const x = at.jar.x + (at.upright ? 66 : 94), foot = at.back + 12, size = at.upright ? 1.02 : 0.96;
    return [[-172, 58], [172, 58], [-122, 112], [122, 112], [-80, 162], [80, 162], [-30, 162], [30, 162]].map(([dx, up], i) => ({ x: x + dx * size, y: foot - (up + 26 + (i % 2) * 6) * size, size: 9 }));
  }

  function paintAltar(pen, x, foot, size) {
    pen.save();
    pen.translate(x, foot);
    pen.scale(size, size);
    let y = 0;
    TIERS.forEach(([wide, tall], row) => { paintTier(pen, -wide / 2, y - tall, wide, tall, row); y -= tall; });
    paintArch(pen, 0, y);
    [[-172, 58], [172, 58], [-122, 112], [122, 112], [-80, 162], [80, 162], [-30, 162], [30, 162]].forEach(([dx, up], i) => {
      const tall = 22 + (i % 2) * 6;
      kit.inked(pen, () => kit.roundBox(pen, dx - 8, -up - tall, 16, tall, 3), ["#f7ead0", "#f3b5cb", "#bfe3dc"][i % 3], 3, INK);
    });
    for (const dx of [-116, -58, 0, 58, 116]) paintFrame(pen, dx, -58);
    for (const dx of [-66, 0, 66]) paintFrame(pen, dx, -112);
    paintClayCup(pen, 0, y);
    for (const side of [-1, 1]) for (let i = 0; i < 15; i++) paintFlower(pen, side * (214 + (kit.hash(i, 91) - 0.5) * 40), -8 - i * 3.4, 12, i % 4 === 0);
    pen.restore();
  }

  function paintTier(pen, x, y, wide, tall, row) {
    kit.toy(pen, () => kit.roundBox(pen, x, y, wide, tall, 5), [PURPLE, "#c23f79", "#1f837f"][row], 5, INK, () => {
      for (let i = 0; i < wide / 34; i++) {                                              // lace: a white cloth with round teeth
        kit.box(pen, x, y, wide, 13, CREAM);
        pen.beginPath();
        kit.circle(pen, x + 17 + i * 34, y + 13, 14);
        pen.fillStyle = CREAM;
        pen.fill();
        pen.beginPath();
        kit.circle(pen, x + 17 + i * 34, y + 16, 4);
        pen.fillStyle = "#e6cfae";
        pen.fill();
      }
      kit.box(pen, x, y + tall - 8, wide, 8, "rgba(43, 27, 51, 0.28)");
    });
    for (let i = 0; i <= wide / 15; i++) paintFlower(pen, x + i * 15, y + 2 + Math.abs(Math.sin(i * 0.6)) * 5, 9, i % 5 === 2);
  }

  function paintArch(pen, x, foot) {
    for (let i = 0; i <= 30; i++) {
      const turn = Math.PI * i / 30;
      paintFlower(pen, x - Math.cos(turn) * 98, foot - 6 - Math.sin(turn) * 112, 14, i % 5 === 2);
    }
    for (let i = 0; i < 5; i++) paintPaper(pen, x - 56 + i * 28, foot - 92 - Math.sin((i + 0.5) / 5 * Math.PI) * 12, [PINK, SEA, MARIGOLD, PURPLE, PINK][i], i);
  }

  // One small frame. There is only a marigold in it.
  function paintFrame(pen, x, foot) {
    kit.inked(pen, () => kit.roundBox(pen, x - 18, foot - 46, 36, 46, 3), "#c98a3c", 4, INK);
    kit.inked(pen, () => kit.roundBox(pen, x - 11, foot - 39, 22, 32, 1), "#fdf3dc", 0.1, INK);
    kit.line(pen, x, foot - 20, x - 2, foot - 8, 3, "#5c9355");
    paintFlower(pen, x, foot - 25, 9, false);
  }

  // Copal burns in a clay cup, and a thin smoke goes up.
  function paintClayCup(pen, x, foot) {
    pen.lineWidth = 5;
    pen.strokeStyle = "rgba(255, 246, 226, 0.3)";
    pen.beginPath();
    pen.moveTo(x, foot - 26);
    pen.bezierCurveTo(x - 18, foot - 48, x + 18, foot - 62, x, foot - 86);
    pen.stroke();
    kit.inked(pen, () => kit.polygon(pen, [x - 17, foot - 25, x + 17, foot - 25, x + 9, foot - 9, x + 13, foot, x - 13, foot, x - 9, foot - 9]), "#b9653f", 4, INK);
  }

  function paintFlower(pen, x, y, size, gold) {
    pen.beginPath();
    for (let i = 0; i < 8; i++) kit.circle(pen, x + Math.cos(i * kit.TAU / 8) * size * 0.58, y + Math.sin(i * kit.TAU / 8) * size * 0.58, size * 0.46);
    pen.lineWidth = 3;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.fillStyle = gold ? GOLD : MARIGOLD;
    pen.fill();
    pen.beginPath();
    kit.circle(pen, x, y, size * 0.5);
    pen.fillStyle = gold ? "#ffe28a" : "#ffb347";
    pen.fill();
    pen.beginPath();
    kit.circle(pen, x, y, size * 0.2);
    pen.fillStyle = "#c9551a";
    pen.fill();
  }


  // ==========================================================
  //  5. THE SAME TWO PLACES, SMALL, IN THE LEVEL
  // ==========================================================

  // Stand still next to one. The first one you choose opens. The other one still tells you what it is.
  function waitsHere(world, g, h, dt, at) {
    const far = Math.abs(h.x - g.x), close = at !== "fence" ? CLOSE : h.x > g.x ? OVER_THE_TOP : g.told ? FENCE_FROM : CLOSE;      // told: Xochi asked you already. Then you can stop right where you are
    const still = far < close && Math.abs(h.vx) < 8 && h.onGround && !world.won;
    if (far > close + 40) g.asked = false;                        // you walked away and you come back? Then it asks once more
    g.still = still ? (g.still || 0) + dt : 0;
    if (g.still < STILL || g.asked) return;
    if (!Story.isOn() || world.lightLit) return world.lightLit !== at && bookMoment(at);
    lastPlace = at;
    g.asked = true;
    stopAsking();
    visitRoom("ddlmLight", { at, thanked: world.thanked, park: world });       // the room reads room.how. Only there world.lightLit is set: one light for each visit to the park
  }

  // You stopped, or you walked on. So her question is answered, and she doesn't ask it again.
  function stopAsking() {
    buddy.waiting = buddy.waiting.filter(words => words !== ASK);
    if (buddy.words === ASK) buddy.left = 0;
  }

  // The fence stands on top of a hill, and down a hill a fast hero rolls and rolls. You let go of everything here? Then you want to stop, so the soft grass helps.
  function softGrass(world, g, h, dt) {
    const waits = Story.isOn() && !world.lightLit && !g.asked && Math.abs(h.x - g.x) < OVER_THE_TOP;
    if (!waits || !h.onGround || h.winding || ["left", "right", "spin", "jump"].some(name => keys[name])) return;
    h.spinning = false;
    h.speed = slowDown(h.speed, SOFT_GRASS * dt);
  }

  // The very first time you come by in the Story, you can't miss this place. Xochi flies ahead to the dark jar and asks you,
  // and the grass is so deep that you walk, also when you hold Right down. Then you choose: let go and stay, or just walk on.
  function showThePlace(world, g, h, dt) {
    const way = h.x - g.x;
    if (way > FENCE_TO) g.shown = true;                           // you are on the other side. From now on you run like everywhere
    if (way > WALKED_ON && g.told && !g.passed) { g.passed = true; stopAsking(); }
    if (way < -SHE_FLIES || g.shown || g.asked || world.lightLit || !firstTime()) return (g.guide = null);
    waitAtTheJar(g, dt);
    if (way < -FENCE_FROM) return (g.pace = 0);
    if (!g.pace) {                                                // the first step into the deep grass
      g.pace = Math.max(LOOK_PACE, Math.abs(h.onGround ? h.speed : h.vx));
      if (!g.told) xochiSays(ASK);
      g.told = true;
    }
    g.pace += (LOOK_PACE - g.pace) * Math.min(1, dt * 6);         // softly, not all at once
    if (h.onGround) h.spinning = false;
    h.speed = Math.max(-g.pace, Math.min(g.pace, h.speed));
    h.vx = Math.max(-g.pace, Math.min(g.pace, h.vx));             // a jump is slow here, too. So nobody flies over it by accident
  }
  const firstTime = () => Story.isOn() && !wasHere() && !boxes.story.done.includes("ddlm");

  // Xochi leaves your side and hovers over the jar that is still dark. crowd.js pulls her back to you, as soon as we stop.
  function waitAtTheJar(g, dt) {
    const x = g.x - YOUR_JAR, y = groundAt(world, x) - 150, pull = Math.min(1, dt * 4);
    g.guide ??= { x: buddy.x, y: buddy.y };
    g.guide.x += (x - g.guide.x) * pull;
    g.guide.y += (y - g.guide.y) * pull;
    Object.assign(buddy, g.guide, { speed: 0 });
  }

  // In the Story Xochi's thank-you comes after the lights. So her line for the bell waits here.
  // You walk past both places? That is okay. Then she says it as soon as the altar is behind you.
  function thanksComesLast(world, g, h) {
    const line = Story.isOn() && buddy.talk.find(one => one.at === "bell");
    if (!line) return;
    line.said = true;
    if (world.thanked || h.x < g.x + CLOSE + 30) return;
    world.thanked = true;
    xochiSays(line.words());
  }

  // The old path of candles goes over the same hill. Its candles burn on. But an empty frame in this park is for somebody
  // who died, so none of them stands where you see the fence.
  function noFramesHere(world) {
    const fence = world.gadgets.find(g => g.kind === "ddlmFence");
    for (const path of world.gadgets.filter(g => g.kind === "candlePath")) path.frames = path.frames.filter(frame => Math.abs(frame.x - fence.x) > NO_FRAMES);
  }

  GADGETS.ddlmFence = {
    layer: "back",
    update(world, g, h, dt) { softGrass(world, g, h, dt); showThePlace(world, g, h, dt); waitsHere(world, g, h, dt, "fence"); },
    draw(ctx, g, t) {
      const jars = [-104, -52, 0, 52, 104].map((dx, i) => ({ x: g.x + dx, y: groundAt(world, g.x + dx) - 21 - (i % 2) * 5 }));
      g.picture ??= paintSmallFence(g);
      ctx.drawImage(g.picture, g.x - 160, g.y - 170, 320, 320);
      jars.forEach((jar, i) => { kit.glow(ctx, jar.x, jar.y - 9, 30, WARM, 0.8); drawFlame(ctx, jar.x, jar.y - 7, 5, t, i); });
      drawWhistle(ctx, null, t, 0.5, g.x + 26, groundAt(world, g.x + 26) - 55);
      drawYours(ctx, g, t, g.x - YOUR_JAR, "fence");
    }
  };

  GADGETS.ddlmAltar = {
    layer: "back",
    update(world, g, h, dt) { waitsHere(world, g, h, dt, "altar"); thanksComesLast(world, g, h); },
    draw(ctx, g, t) {
      g.picture ??= kit.hiddenCanvas(220, 160, 2, pen => paintAltar(pen, 110, 156, 0.46));
      ctx.drawImage(g.picture, g.x - 110, g.y - 154, 220, 160);
      for (const [dx, up] of [[-79, 40], [79, 40], [-56, 65], [56, 65], [-37, 88], [37, 88]]) {
        kit.glow(ctx, g.x + dx, g.y - up - 4, 20, WARM, 0.8);
        drawFlame(ctx, g.x + dx, g.y - up + 1, 4.5, t, dx);
      }
      drawYours(ctx, g, t, g.x, "altar");
    }
  };

  // "Stay?" over the dark jar. It is drawn in front of everything, so the big sign next to the altar can't cover it.
  GADGETS.ddlmStay = {
    layer: "front",
    update() {},
    draw(ctx, g, t) {
      const place = world.gadgets.find(one => one.kind === g.of);
      if (Story.isOn() && !world.lightLit && !place.asked && Math.abs(hero.x - place.x) < 420) askToStay(ctx, g.x, groundAt(world, g.x), t);
    }
  };

  // Once your light is lit, it stays lit. You come back another day? Then it burns under the bell, where everybody comes by.
  // Not at the fence and not at the altar: nobody wrote down who it was for, so we don't guess.
  GADGETS.ddlmLastLight = {
    layer: "back",
    update(world, g) { g.burns ??= wasHere(); },                  // it looks before you light a new one
    draw(ctx, g, t) { if (g.burns) drawSmallJar(ctx, g, g.x + 34, 1, true, t); }                 // to the right, so whoever rings the bell stands next to it
  };

  // Your jar in the grass.
  function drawYours(ctx, g, t, x, at) {
    if (Story.isOn() || !wasHere()) drawSmallJar(ctx, g, x, 1, world.lightLit === at, t);
  }

  // The jar asks like the quiet people here do.
  // Does a candle next to it say "1 of 5" right now? Then the jar waits until those words are up in the air, and asks again.
  function askToStay(ctx, x, ground, t) {
    const words = world.words.filter(word => Math.abs(word.x - x) < 130).map(word => ground - word.y);
    ctx.save();
    ctx.globalAlpha *= part(Math.min(200, ...words) - 118, 14);
    drawWish(ctx, "Stay?", x, ground - 51, t);
    ctx.restore();
  }

  function drawSmallJar(ctx, g, x, size, lit, t) {
    const y = groundAt(world, x) + 1;
    g.jar ??= kit.hiddenCanvas(72, 92, 1.2, pen => paintJar(pen, 36, 88, GLASS[0]));
    if (lit) { kit.glow(ctx, x, y - 14 * size, 52 * size, WARM, 1); drawFlame(ctx, x, y - 13 * size, 8 * size, t, x); }
    ctx.drawImage(g.jar, x - 16 * size, y - 39 * size, 32 * size, 41 * size);
  }

  function paintSmallFence(g) {
    const foot = dx => groundAt(world, g.x + dx) - g.y + 170, wood = "#b98457", shade = "#94623f";
    return kit.hiddenCanvas(320, 320, 2, pen => {
      for (const up of [52, 24]) kit.inked(pen, () => {
        for (let dx = -144; dx <= 144; dx += 12) pen.lineTo(160 + dx, foot(dx) - up);
        for (let dx = 144; dx >= -144; dx -= 12) pen.lineTo(160 + dx, foot(dx) - up + 8);
        pen.closePath();
      }, wood, 3, INK);
      for (let dx = -130; dx <= 130; dx += 52) kit.toy(pen, () => kit.polygon(pen, [154 + dx, foot(dx) - 58, 160 + dx, foot(dx) - 65, 166 + dx, foot(dx) - 58, 166 + dx, foot(dx) + 4, 154 + dx, foot(dx) + 4]), wood, 3, INK, () => {
        kit.box(pen, 162 + dx, foot(dx) - 66, 6, 80, shade);
      });
      [-104, -52, 0, 52, 104].forEach((dx, i) => {
        const y = foot(dx) - 21 - (i % 2) * 5;
        kit.line(pen, 160 + dx, foot(dx) - 48, 160 + dx, y - 22, 2, INK);
        pen.save();
        pen.translate(160 + dx, y);
        pen.scale(0.34, 0.34);
        paintJar(pen, 0, 0, GLASS[i]);
        pen.restore();
      });
    });
  }


  // ==========================================================
  //  6. THE CHAPTER
  // ==========================================================

  // The small picture under the lamp: one jar at the fence, and it is lit.
  function drawLampPicture(brush, wide, tall) {
    const s = tall / 150, x = wide / 2;
    kit.box(brush, 0, 0, wide, tall, "#33275f");
    kit.box(brush, 0, tall * 0.74, wide, tall * 0.26, "#34533f");
    brush.save();
    brush.translate(x, 0);
    brush.scale(s, s);
    for (const y of [58, 92]) kit.inked(brush, () => kit.roundBox(brush, -200, y, 400, 12, 3), "#8f6a55", 4, INK);
    for (const dx of [-74, 74]) kit.inked(brush, () => kit.roundBox(brush, dx - 8, 44, 16, 80, 3), "#8f6a55", 4, INK);
    kit.glow(brush, 0, 100, 84, WARM, 1);
    drawFlame(brush, 0, 104, 15, 1, 0);
    paintJar(brush, 0, 134, GLASS[0]);
    for (let i = 0; i < 6; i++) paintFlower(brush, (i - 2.5) * 27, 140 + (i % 2) * 4, 11, i % 3 === 1);
    brush.restore();
  }

  addChapter({
    id: "ddlm", name: "Día de los Muertos", year: "Fall 2026", you: true, stopHere: true, picture: drawLampPicture,
    steps: [["pages", BOOK.ddlm.pages], ["level", "ddlm"], ["won", "ddlm"]],
    things: { ddlm: [["ddlmFence", -2020], ["ddlmStay", -2020 - YOUR_JAR, { of: "ddlmFence" }], ["ddlmAltar", -505], ["ddlmStay", -505, { of: "ddlmAltar" }], ["ddlmLastLight", -1]] },        // how far in front of the bell. The fence is far away from the altar and from the sign "We remember you"
    dress: noFramesHere,
    moments: WORDS                                                // fence and altar: Xochi says what each place is for, once
  });
})();
