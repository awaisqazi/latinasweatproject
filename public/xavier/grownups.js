const HOTLINE = "1-855-435-7693";      // the ICIRR Family Support Hotline

// ============================================================
//  GROWN-UPS: a quiet page to read for the adults in the family.
//  It says what the fall of 2025 was, how to talk about it with
//  a child, and who can help. It has one setting: a family can
//  tell the hard part of the story themselves.
//
//  GrownUps.open(after);     after() runs when somebody taps Back
//
//  The first thing you see is a button that wants to be held until it
//  is full. So a grown-up gets in, and a quick tap does not.
//
//  The words are true. Please don't change one unless a
//  grown-up says where it comes from.
// ============================================================

const GrownUps = (() => {

  // ---------- the words ----------
  // Every line starts with its kind:
  //   title, back, other    what stands at the top of the page
  //   head                  a new part begins
  //   say, one, dot         words, a line with a number, a line with a dot. Two texts? Then the first one is fat
  //   ask                   a question and its answer
  //   more                  a button, and what you read after you tap it. One text is one paragraph
  //   switch, call          the family's switch, and the phone number
  // Everything in ( ) says where it comes from. It is printed small.
  const ENGLISH = [
    ["title", "For grown-ups"],
    ["back", "Back"],
    ["other", "Español"],
    ["start", "This game tells a true story for children. One part of it is hard. Here is what it is about, and how to talk about it."],

    ["head", "What happened, in five true sentences"],
    ["one", "In the fall of 2025 the federal government sent a surge of ICE and Border Patrol agents to the Chicago area. It called this Operation Midway Blitz. The 68 most intense days were from September 8 to November 14. (Chicago Sun-Times and WBEZ, August 28, 2026)"],
    ["one", "Government records show 3,841 people held in those 68 days, and about 85 of every 100 had no criminal conviction before. (Chicago Sun-Times and WBEZ, August 28 and September 8, 2026. Counts differ from paper to paper.)"],
    ["one", "In Little Village, federal agents used tear gas near 27th and Sacramento on October 23, 2025. People were afraid to spend time outside, and some restaurants locked their doors. On the Southwest Side, some parents were afraid to bring their children to school. (Chicago Sun-Times, October 23, 2025; WGN, October 17, 2025; Chalkbeat Chicago, November 17, 2025)"],
    ["one", "Neighbors answered peacefully: they handed out whistles to warn each other, walked children to school in groups, bought out a tamale cart so the seller could go home early, carried food to people afraid to go out, and on Halloween walked in a parade and watched over 26th Street so the children could trick-or-treat. (Associated Press, November 12 and 16, 2025; CBS News Chicago, October 31, 2025)"],
    ["one", "Latina Sweat Project opened its studio doors to the neighborhood and held know-your-rights trainings, and on January 30, 2026 the team voted to keep the doors open to everybody. (Block Club Chicago, September 16, 2026; CBS News Chicago, January 30, 2026)"],

    ["head", "What the game shows, and what it leaves out"],
    ["say", "The game names ICE and the operation, and says that what happened was wrong and cruel. Nobody is taken or hurt on the screen. Agents are never characters. What your child's hands do is the game's picture of what neighbors really did: pass a whistle on, walk together, buy the whole cart, carry food to a door, make room, watch over the street on Halloween."],
    ["say", "Doña Meche, Don Beto and the children are made up, and so is every other neighbor in the game. What the neighbors did is true. Margarita, Vanessa and Vero are real: they founded the Latina Sweat Project. The small scenes with them are how the game tells the story, not a record of who did what on which day."],
    ["say", "About the whistle.", "A real whistle on the street was a warning: agents are near, look out, stay in if you need to. The game says this plainly and never plays that sound. In the game your child only practices passing a tune along. Please tell your child the difference."],
    ["more", "Tap for more: What the game leaves out.", `The game does not show tear gas, arrests, or the Broadview building. A man was killed by an ICE agent in Franklin Park on September 12, 2025. The game does not show or name this.`,
      `The game's Día de los Muertos altar is "for people who died". A fence of lights beside it is for families who are apart.`
    ],

    ["head", "Your child can walk around this part"],
    ["say", `At the door of the fall chapter there are two ways: "Walk with me" and "Walk around". Walking around loses nothing: no coins, no prize, no place in the story. If you would rather tell this part yourself, turn it off here:`],
    ["switch", "We will tell this part ourselves"],
    ["say", `Nothing on the screen will show that it was skipped.`],

    ["head", "How to talk about it"],
    ["dot", "Ask first.", `Then listen, longer than feels natural. (AAP, HealthyChildren.org, 2026; The 19th, 2026) For example: "What have you heard about ICE?" "What was that part like for you?"`],
    ["dot", "Say the true thing in small words.", "Simple and direct. A child who is told nothing fills in the blanks with stories of their own. (The 19th)"],
    ["dot", `Do not say "don't worry" and do not promise what you cannot keep.`, `Use "and": "We don't know what happened yet, AND I am right here with you." (AAP, HealthyChildren.org; about promises: Seattle's Child)`],
    ["dot", "Say what was wrong, and say who helped, in the same breath.", `(The 19th; Seattle's Child, 2026) In our words: "Agents took people away from their families. That was wrong. And look how many neighbors came."`],
    ["dot", "Expect it to come back.", "Children take a hard thing in bites: a question, then play, then another question three days later, often at bedtime. That is normal."],
    ["dot", "Play the fall chapter together the first time,", "in the daytime, with time to talk after."],
    ["dot", "Then do something ordinary and good.", "Eat. Go outside. Keep bedtime the same. Routines and play are how children carry heavy things. (LAist and PBS SoCal, 2025)"],
    ["dot", "A breath to do together:", "breathe in your favorite color. Breathe out gray. (Melissa Brymer of the National Center for Child Traumatic Stress, in LAist, 2025)"],

    ["head", "If your family lives with this fear"],
    ["dot", "Your child may hide how scared they are so that you will not worry. Ask again another day. (The 19th)"],
    ["dot", `Tell them the plan in a few words, and name the grown-ups. (The 19th; LAist; Seattle's Child) In our words: "If we were ever apart, here is who takes care of you. And I would never stop finding my way back to you."`],
    ["dot", "Make a list together of five grown-ups they can go to. (The 19th)"],
    ["dot", `Tell them it is not their fault, and not your family's shame. "We belong here."`],
    ["dot", "If somebody you love is far away: keep them near with calls, letters and stories." +
      " In the game there is a light for them." +
      " Far is not gone. (LAist, 2025)"],

    ["head", "If your family does not"],
    ["dot", `Your child may now be afraid for themselves or for you. Tell the truth for your family: "We don't expect this to happen to our family. It did happen to families near us, and that matters to us."`],
    ["dot", `Keep it about what was done, not about bad people. "What they did was wrong" is enough for a 7 year old.`],
    ["dot", `"ICE is a part of the national government. The police officer and the crossing guard you know have a different job."`],
    ["dot", "The friend rule.", `"We never ask a friend where their family is from, or if they have papers. If a friend tells you something, it is theirs. You keep it."`],
    ["dot", "What a child can do: sit with a friend, share a snack, draw a sign for the window, walk to school together. You could ask: how can we help them?"],
    ["dot", "Neighbors came on bicycles to help that fall. We can show up, too."],

    ["head", "Questions your child may ask, and a true way to answer"],
    ["ask", "The question", "A true answer in a child's words"],
    ["ask", `"What is ICE?"`, `"A part of the government. Part of its job is about who may stay in this country. The way its agents did that job here hurt many families. That was wrong."`],
    ["ask", `"Did the people do something bad?"`, `"Most had no criminal conviction before. And nobody should be taken from their family like that."`],
    ["ask", `"Where did the people go?"`, `"Many were sent to other countries. I don't know about every person, AND many people are still helping them."`],
    ["ask", `"Is it over?"`, `"The biggest weeks were in the fall of 2025. Then most of those agents left. Some came back later, and it went on into 2026. Some families are still afraid, AND neighbors are still looking out for each other."`],
    ["ask", `"Can they take you?"`, `In a family that lives with it: "We have a plan, and you will always be taken care of. Here is who." In a family that does not: "I don't think so. And here is who would take care of you, always."`],
    ["ask", `"Is my teacher okay?"`, `"You can ask her how she is. A lot of people care about her, and so do you."`],
    ["ask", `"Is my friend okay?"`, `"I don't know. You can be a good friend without asking. Sit with them."`],
    ["ask", `"What can I do?"`, `"What the neighbors did. Be kind out loud. Walk together. Share."`],

    ["head", "Watch for"],
    ["say", "Trouble sleeping, stomach aches or headaches, going back to younger habits, being angry or very quiet. (LAist; The 19th) If it lasts, talk to your child's doctor. (AAP, HealthyChildren.org)"],

    ["head", "If you teach"],
    ["say", `Never ask a child to share their family's story, and never turn to one child as the example. Say in front of everybody: "In our room, nobody has to tell where their family is from." Let children who want to talk find you alone. Tell families before you play the fall chapter in class, and offer "Walk around" to the whole room, not to one child. (This is the game's own advice.) Check what your school has already told families, so home and school say the same thing. (The 19th)`],

    ["head", "If your family needs help: Illinois"],
    ["call", "ICIRR Family Support Hotline:", HOTLINE, "In English, Spanish, Korean, Polish and more languages. You can read about it at icirr.org."],
    ["end", "Know your rights. Know your neighbors."],

    ["head", "Where this page comes from"],
    ["say", `American Academy of Pediatrics, HealthyChildren.org, "Talking with Children About Immigration Enforcement" (2026). The 19th, "How to talk to your children about ICE" (2026). LAist and PBS SoCal, "Struggling for words? Tips for talking to kids about immigration enforcement" (2025). Seattle's Child, "How to talk to kids about ICE" (2026).`],

    // One line for each part of the game that is only fun. They stand at the very end, far away from the hard part.
    ["head", "The rest of the game"],
    ["say", "The clothes in the closet are pretend. They cost only coins from the game."],
    ["say", "Things in My room can get new pieces, like a pillow for the dog. The new pieces cost only coins from the game. They help in the levels, but never in the chapters about hard times."],
    ["say", "In Quick play, six rooms can be played as a round with a string of 30 lights. The friend who plays along is a made-up figure of the game, not another child."],
    ["say", "On one card in Quick play a friend waves, and runs along with your child. This friend is made up, too. So that both are about equally fast, the game remembers your child's best run, only on this device."],
    ["say", "Two people can play on one phone: Quick play, then Take turns. In most levels the phone goes to the other one at every lantern, and nobody wins or loses."],
    ["say", "Everybody your child wakes up is one light, and enough lights turn on a new move, but never in the chapters about hard times. Lights only come from playing, never from coins."],
    ["say", "A week at the studio is made up, too: the classes, the visitors, the other teachers, which class Vanessa or Vero teaches there, and Margarita's list at the door. It is not the real schedule."],
    ["say", "In Many hands, made-up helpers get the studio ready before the sun goes down. Nobody can be too slow: at sundown the room is always ready, and people come."],
    ["say", "The big day is made up, too: the party, the guests and what they wish for, who helps, and the new things that stand in the room afterwards. It comes when the string over the doors is full, never on a date. Nobody can miss it."]
  ];

  // The same page in Spanish, line for line, with the same kinds: ["title", "..."], ["back", "..."], ["other", "English"] and so on.
  // A person writes it and a person checks it, never a machine. The button "Español" shows up by itself when no line is missing.
  const SPANISH = [];

  // What the page says before it opens. keep comes after a tap that was too short.
  const DOOR = { say: "This page is for the grown-ups in your family.", hold: "Hold to open", keep: "Keep holding until it is full." };

  // ---------- how it looks ----------

  const LOOK = `
    #grownups { background: #fff4e1; color: #2b1b33; padding: 0; gap: 0; grid-template-columns: minmax(0, 1fr); font: 18px/1.55 "Trebuchet MS", sans-serif;
      --round: "Arial Rounded MT Bold", "Trebuchet MS", sans-serif; --side: max(20px, 5vw, calc((100% - 43rem) / 2)); }
    #grownups:focus { outline: none; }
    #grownups button { font-family: var(--round); min-width: 0; }
    #grownups button:focus-visible { outline-color: #17706a; }
    #grownups header { position: sticky; top: 0; z-index: 1; background: #fff4e1; border-bottom: 3px solid #2b1b33; flex-wrap: nowrap;
      padding: calc(10px + var(--top)) calc(var(--side) + var(--right)) 12px calc(var(--side) + var(--left)); }
    #grownups h2 { font: 30px/1.1 var(--round); }
    #grownups article { padding: 18px calc(var(--side) + var(--right)) calc(48px + var(--bottom)) calc(var(--side) + var(--left)); }
    #grownups h3 { font: 25px/1.2 var(--round); margin: 44px 0 14px; text-wrap: balance; }
    #grownups p { margin-bottom: 14px; }
    #grownups .start { font-size: 21px; line-height: 1.45; }
    #grownups .end { font: 23px/1.35 var(--round); margin-top: 26px; text-wrap: balance; }
    #grownups small { font-size: 15px; opacity: .8; }
    #grownups :is(ol, ul) { padding: 0; }
    #grownups li { list-style: none; position: relative; margin-bottom: 14px; padding-left: 26px; }
    #grownups li::before { content: ""; position: absolute; left: 4px; top: .58em; width: 9px; height: 9px; border-radius: 50%; background: #2b1b33; }
    #grownups ol li { counter-increment: line; padding-left: 38px; }
    #grownups ol li::before { content: counter(line); left: 0; top: 0; width: auto; height: auto; background: none; font: 29px/1 var(--round); }
    #grownups dl div { margin-bottom: 20px; }
    #grownups dt { font: 20px/1.3 var(--round); margin-bottom: 3px; }
    #grownups dl div:first-child :is(dt, dd) { font: 15px/1.4 "Trebuchet MS", sans-serif; opacity: .8; margin: 0; }
    #grownups article button { display: flex; align-items: center; gap: 14px; width: 100%; max-width: 30rem; margin: 6px 0 20px; padding: 12px 16px; text-align: left; font-size: 19px; line-height: 1.25; }
    #grownups article .other { width: auto; margin: 0 0 18px; }
    #grownups article svg { flex: none; width: 32px; height: 32px; fill: none; stroke: #2b1b33; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    #grownups article .hold { position: relative; overflow: hidden; justify-content: center; min-height: 72px; font-size: 23px; background: #fff; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    #grownups .hold i { position: absolute; inset: 0; background: #ffd23f; transform: scaleX(0); transform-origin: left; }
    #grownups .hold span { position: relative; }
    #grownups [aria-checked="true"] { background: #ffd23f; }
    #grownups [aria-checked="false"] .tick { visibility: hidden; }
    #grownups [aria-expanded="true"] svg { transform: rotate(90deg); }
    #grownups .number { display: block; font: 34px/1.3 var(--round); white-space: nowrap; }
    @media (min-width: 700px) {
      #grownups dl div { display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: 24px; }
      #grownups dt { margin: 0; }
    }
    @media (max-width: 380px) {
      #grownups h2 { font-size: 26px; }
      #grownups header button { padding-inline: 14px; }
      #grownups .number { font-size: 30px; }
    }
    /* A phone held sideways: the title moves along with the words, and Back stays in its own corner. */
    @media (max-height: 560px) and (orientation: landscape) {
      #grownups { grid-template-columns: minmax(0, 1fr) auto; --side: max(20px, 4vw); }
      #grownups header { display: contents; }
      #grownups h2 { padding: calc(18px + var(--top)) 0 4px calc(var(--side) + var(--left)); }
      #grownups header button { position: sticky; top: calc(12px + var(--top)); grid-area: 1 / 2 / 3 / 3; align-self: start; margin-right: calc(16px + var(--right)); }
      #grownups article { max-width: 46rem; padding: 6px 24px calc(30px + var(--bottom)) calc(var(--side) + var(--left)); }
    }`;

  // ---------- making the page ----------

  const DOUBLE_TAP = 350;                                  // milliseconds. The second of two fast taps never presses a button here
  const PAGE_KEYS = { ArrowUp: -0.12, ArrowDown: 0.12, PageUp: -0.85, PageDown: 0.85 };      // how much of the window a key moves
  const LISTS = { one: "ol", dot: "ul", ask: "dl" };       // lines of these kinds stand together in one list
  const ARROW = '<svg viewBox="0 0 32 32"><path d="M11 5l12 11-12 11"/></svg>';
  const BOX = '<svg viewBox="0 0 32 32"><path d="M3 3h26v26H3z" fill="#fff"/><path class="tick" d="M8 16l6 7 11-14" stroke-width="5"/></svg>';
  const HOLD_IT = 1800;                                    // milliseconds until the button at the door is full
  const HOLD_KEYS = ["Space", "Enter"];
  let page = null, goBack = null, openedAt = 0, stickWas = {}, door = null;

  function tag(name, ...inside) {
    const one = document.createElement(name);
    one.append(...inside);
    return one;
  }

  // Turns a text into words. What stands in ( ) gets small.
  const small = text => text.split(/(\([^()]*\))/).map(part => part[0] === "(" ? tag("small", part) : part);
  const words = texts => texts.length > 1 ? [tag("b", texts[0]), " ", ...small(texts[1])] : small(texts[0]);

  function button(text, action, picture = "") {
    const one = tag("button");
    one.innerHTML = picture;
    one.append(tag("span", text));
    one.onclick = () => { if (performance.now() - openedAt > DOUBLE_TAP) action(one); };
    return one;
  }

  function paragraph(look, texts) {
    const one = tag("p", ...words(texts));
    one.className = look;
    return one;
  }

  const MAKE = {
    head: texts => [tag("h3", texts[0])],
    start: texts => [paragraph("start", texts)],
    end: texts => [paragraph("end", texts)],
    say: texts => [paragraph("say", texts)],
    one: texts => [tag("li", ...words(texts))],
    dot: texts => [tag("li", ...words(texts))],
    ask: ([question, answer]) => [tag("div", tag("dt", question), tag("dd", answer))],
    more([name, ...texts]) {
      const hidden = tag("div", ...texts.map(text => paragraph("say", [text])));
      hidden.hidden = true;
      const show = one => { hidden.hidden = !hidden.hidden; one.setAttribute("aria-expanded", String(!hidden.hidden)); };
      const one = button(name, show, ARROW);
      one.setAttribute("aria-expanded", "false");
      return [one, hidden];
    },
    switch([name]) {
      const one = button(name, turn, BOX);
      one.setAttribute("role", "checkbox");
      one.setAttribute("aria-checked", String(boxes.gentle.on));
      return [one];
    },
    call([name, number, text]) {
      const big = tag("b", number);
      big.className = "number";
      return [tag("p", name, " ", big, " ", text)];
    }
  };

  // The family's switch. The fall and the doors look at it when they open.
  function turn(one) {
    boxes.gentle.on = !boxes.gentle.on;
    keepBox("gentle");
    one.setAttribute("aria-checked", String(boxes.gentle.on));
  }

  const hasSpanish = () => SPANISH.length === ENGLISH.length;

  function show(list) {
    const article = tag("article"), other = button(list.find(line => line[0] === "other")[1], () => show(list === ENGLISH ? SPANISH : ENGLISH));
    other.hidden = !hasSpanish();
    other.className = "other";
    article.append(other);
    for (const [kind, ...texts] of list) {
      if (!MAKE[kind]) continue;                           // title, back and other are at the top already
      const group = LISTS[kind], last = article.lastElementChild;
      if (group && (!last || last.localName !== group)) article.append(tag(group));
      (group ? article.lastElementChild : article).append(...MAKE[kind](texts));
    }
    fillPage(list, article);
  }

  // The title and Back are always there, and under them the article.
  function fillPage(list, article) {
    const top = kind => list.find(line => line[0] === kind)[1];
    page.replaceChildren(tag("header", tag("h2", top("title")), button(top("back"), close)), article);
    page.lang = list === ENGLISH ? "en" : "es";
    page.scrollTop = 0;
  }

  // ---------- the door ----------
  // Children tap everything. So this page opens only for somebody who reads what the button says and keeps it down.
  // since is when the finger, the key or the button of the controller came down. 0: nobody holds it.
  function showDoor() {
    const fill = tag("i"), one = tag("button", fill, tag("span", DOOR.hold)), help = paragraph("say", [DOOR.keep]), why = paragraph("start", [DOOR.say]);
    door = { since: 0, touched: false, fill, help };
    one.className = "hold";
    why.id = "grownupsWhy";
    one.setAttribute("aria-describedby", why.id);          // a screen reader starts at the button, so it says the line above it, too
    help.hidden = true;
    one.onpointerdown = () => { door.touched = true; hold(); };
    one.onpointerup = one.onpointerleave = one.onpointercancel = letGo;
    one.onkeydown = event => { if (HOLD_KEYS.includes(event.code)) { event.preventDefault(); door.touched = false; if (!event.repeat) hold(); } };
    one.onkeyup = event => { if (HOLD_KEYS.includes(event.code)) { event.preventDefault(); letGo(); } };
    one.onblur = () => { if (door && !door.touched) letGo(); };      // only for keys. In Safari a mouse that presses a button takes the ring away from it
    one.oncontextmenu = event => event.preventDefault();   // on some phones a long touch opens a menu
    one.onclick = () => { if (door.touched) door.touched = false; else openDoor(); };      // a click without a finger comes from a screen reader. It can not hold a button, so its click is enough
    fillPage(ENGLISH, tag("article", why, one, help));
    one.focus({ preventScroll: true });                    // so Space and Enter can be held right away
  }

  function hold() {
    if (door.since) return;
    door.since = performance.now();
    fillUp(door);
  }
  function letGo() {
    if (!door || !door.since) return;
    door.since = 0;
    door.fill.style.transform = "";
    door.help.hidden = false;
  }
  function fillUp(mine) {
    if (door !== mine || !mine.since || scene !== "grownups") return;
    const part = (performance.now() - mine.since) / HOLD_IT;
    if (part >= 1) return openDoor();
    mine.fill.style.transform = "scaleX(" + part + ")";
    requestAnimationFrame(() => fillUp(mine));
  }
  function openDoor() {
    door = null;
    openedAt = performance.now();
    Sound.setPaused(false);
    Sound.play("select");
    show(Story.spanish && hasSpanish() ? SPANISH : ENGLISH);
    beQuiet();
    page.focus({ preventScroll: true });
  }

  // Once, before the page opens for the first time.
  function build() {
    page = document.getElementById("grownups");
    page.className = "menu page";
    page.tabIndex = -1;                                    // so the keys talk to this page
    page.addEventListener("keydown", event => {
      const part = PAGE_KEYS[event.code];
      if (part) { event.preventDefault(); page.scrollTop += part * page.clientHeight; }
      if (event.repeat && HOLD_KEYS.includes(event.code)) event.preventDefault();      // the key that opened the door is still down
      if (event.code !== "Escape") return;
      event.stopPropagation();                             // or the same key would pause the game right after
      close();
    });
    document.head.append(tag("style", LOOK));
  }

  // ---------- opening and closing ----------

  // atOnce: true opens the page without the door. Only our tools do that.
  function open(after, { atOnce = false } = {}) {
    if (!page) build();
    goBack = after || goToTitle;
    openedAt = performance.now();
    stickWas = {};
    setScene("grownups");
    if (atOnce) openDoor(); else { showDoor(); Sound.play("select"); beQuiet(); }
    page.scrollTop = 0;
    readStick();
  }

  // It is quiet here, so you can read.
  function beQuiet() { setTimeout(() => { if (scene === "grownups") Sound.setPaused(true); }, 150); }

  // In the Story, Story.goOn() opens the chapter again. That way the family's switch counts at once.
  function close() {
    door = null;
    Sound.setPaused(false);
    Sound.play("select");
    const now = Story.isOn() && Story.now();
    if (!now) return goBack();
    // Looking at an old lamp again? Then back to that lamp. The bookmark stays where it is.
    const again = now.lamp !== boxes.story.lamp || now.step !== boxes.story.step;
    if (again) Story.openLamp(now.lamp, { replay: true, step: now.step }); else Story.goOn();
  }

  // A game controller: the stick moves the page, A holds the door's button, and B goes back.
  function readStick() {
    if (scene !== "grownups") return;
    const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean), held = n => Boolean(pad && pad.buttons[n] && pad.buttons[n].pressed);
    const push = !pad ? 0 : held(12) ? -1 : held(13) ? 1 : Math.abs(pad.axes[1]) > 0.3 ? pad.axes[1] : 0;
    page.scrollTop += push * 14;
    if (held(1) && stickWas.b === false) { stickWas = {}; return close(); }
    if (door && held(0) && stickWas.a === false) hold();
    if (door && !held(0) && stickWas.a) letGo();
    stickWas = { a: held(0), b: held(1) };
    requestAnimationFrame(readStick);
  }

  // An iPhone turns phone numbers into links. This page has no links, so we ask it not to.
  const noLinks = tag("meta");
  noLinks.name = "format-detection";
  noLinks.content = "telephone=no, date=no, address=no, email=no";
  document.head.append(noLinks);

  return { open };
})();
