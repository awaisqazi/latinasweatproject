// ============================================================
//  LIGHTS PAGE: "My lights". You get here when you tap the strings in My room.
//
//  Three strings, three big bulbs on each. Every bulb is a move.
//  The next bulb of a string is the only one that you can turn on.
//  Tap a bulb, and a founder on the little stage shows you the move.
//
//    1. NUMBERS     where the bulbs hang, and how long things take
//    2. PICTURES    the little drawing in the glass of each bulb
//    3. SHOWS       what happens on the stage, and what your thumb does
//    4. the strings, the stage, the page
//    5. the way here from My room, and the news there
//
//  How many lights you have, and what a move can do, is in lights.js.
//  This file adds to the rows of SKILLS there, and gives Lights.open().
// ============================================================

if (typeof Lights !== "undefined") (() => {
  const { circle, oval, roundBox, polygon, line, glow, mix, hiddenCanvas } = Art.kit;
  const INK = "#2b1b33", CREAM = "#fff4e1", YELLOW = "#ffd23f", ASLEEP = "#80566a", DARK_GLASS = "#66506b";      // ASLEEP is mixed into a color while its bulb is dark

  // ---------- numbers ----------

  // light: the color of its glow, as red, green, blue.   who: the founder who shows the moves of this string
  const STRINGS = [
    { name: "Calm", color: "#8fdcff", light: "143, 220, 255", who: "vanessa" },
    { name: "Dance", color: "#ff9ec4", light: "255, 158, 196", who: "vero" },
    { name: "Lead", color: "#ffd23f", light: "255, 214, 90", who: "margarita" }
  ];
  const BIG_AT = [0.2, 0.52, 0.84], SMALL_AT = [0.05, 0.36, 0.68, 0.96];      // from 0, the left end of a string, to 1
  const BEAM = { part: 0.17, least: 17 };                  // the wooden beam: how much of a row it is, and never lower than this
  const HANGS = 0.05;                                      // how deep a string hangs, in rows
  const WAKE_UP = { run: 0.4, full: 0.9, over: 1.6 };      // you turn one on: the light runs along the string, fills the bulb, and sparks fly. Seconds
  const SMALL_ONES = { perSecond: 14, blinks: 5 };         // the small bulbs: how fast they light up one after the other, and how fast the newest one blinks
  const HERO = { tall: 84, wide: 200, biggest: 1.8 };      // the stage: room for a hero, room to run, and how big it may get
  const JUMP = { least: 58, most: 120 };                   // the highest jump on the stage

  // ==========================================================
  //  THE PICTURES IN THE GLASS
  //  About 40 wide. 0, 0 is the middle, and color is the color of the line.
  // ==========================================================

  function pen(b, color, wide) { Object.assign(b, { lineWidth: wide, strokeStyle: color, fillStyle: color, lineCap: "round", lineJoin: "round" }); }
  function draw(b, ...lines) { b.beginPath(); for (const points of lines) points.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.stroke(); }
  function letterZ(b, x, y, size) { draw(b, [[x - size, y - size], [x + size, y - size], [x - size, y + size], [x + size, y + size]]); }

  const PICTURES = {
    feather(b, color) {
      pen(b, color, 3.6);
      draw(b, [[-14, 16], [-7, 7]]);
      b.beginPath();
      b.moveTo(-8, 8);
      b.quadraticCurveTo(-14, -10, 13, -17);
      b.quadraticCurveTo(15, 6, -8, 8);
      b.stroke();
      draw(b, [[-7, 7], [6, -9]]);
      draw(b, [[-1, 1], [-4, -5]]);
    },
    lullaby(b, color) {
      pen(b, color, 4.2);
      letterZ(b, -9, 8, 6.2);
      pen(b, color, 3.6);
      letterZ(b, 5, -4, 4);
      pen(b, color, 3);
      letterZ(b, 14, -14, 2.6);
    },
    // Somebody safe inside a bubble.
    bubble(b, color) {
      pen(b, color, 3.2);
      b.beginPath();
      circle(b, 0, 0, 18);
      b.stroke();
      b.beginPath();
      b.arc(0, 0, 12.6, 3.5, 4.3);
      b.stroke();
      b.beginPath();
      circle(b, 0.5, -5, 5);
      b.moveTo(9.5, 11.5);
      b.arc(0.5, 11.5, 9, 0, Math.PI, true);               // shoulders
      b.fill();
    },
    bigTurn(b, color) {
      pen(b, color, 4.6);
      b.beginPath();
      b.arc(0, 0, 13, 0.5, 5.4);
      b.stroke();
      b.beginPath();
      polygon(b, [2, -14, 17, -15, 12, 0]);
      b.fill();
    },
    // Three steps, and an arrow that hops up.
    oneMore(b, color) {
      pen(b, color, 3.4);
      b.beginPath();
      for (const [x, y] of [[-18, 11], [-6, 3], [6, -5]]) roundBox(b, x, y, 12, 5.4, 2.4);
      b.fill();
      b.beginPath();
      b.arc(-2, 1, 13, 3.3, 4.9);
      b.stroke();
      b.beginPath();
      polygon(b, [-2, -18, 9, -13, 0, -5]);
      b.fill();
    },
    dance(b, color) {
      pen(b, color, 3.8);
      b.beginPath();
      oval(b, -8, 11, 6, 4.8);
      oval(b, 9, 7, 6, 4.8);
      b.fill();
      draw(b, [[-3, 10], [-3, -11], [14, -15], [14, 6]]);
      draw(b, [[-3, -5], [14, -9]]);
    },
    // An arrow over a spring.
    superJump(b, color) {
      pen(b, color, 3.4);
      b.beginPath();
      polygon(b, [0, -19, 12, -6, 4.8, -6, 4.8, 3, -4.8, 3, -4.8, -6, -12, -6]);
      b.fill();
      draw(b, [[-9, 7], [9, 9], [-9, 12.5], [9, 16]]);
    },
    openArms(b, color) {
      pen(b, color, 4.8);
      b.beginPath();
      circle(b, 0, -7, 5.8);
      b.fill();
      b.beginPath();
      b.moveTo(-17, -9);
      b.quadraticCurveTo(-9, 5, 0, 5);
      b.quadraticCurveTo(9, 5, 17, -9);
      b.stroke();
      draw(b, [[0, 5], [0, 15]]);
    },
    // Somebody up high with both arms in the air, and the flat hands of two friends under the feet.
    liftMe(b, color) {
      pen(b, color, 4.4);
      b.beginPath();
      circle(b, 0, -14, 5.6);
      b.fill();
      draw(b, [[-15, -14.5], [0, -2.5], [15, -14.5]], [[0, -2.5], [0, 2.4]], [[-7, 9.2], [0, 2.4], [7, 9.2]],      // arms, body, legs
              [[-12.4, 15.8], [-4, 15.8]], [[4, 15.8], [12.4, 15.8]]);                                       // the two hands
    }
  };

  // ==========================================================
  //  THE SHOWS ON THE STAGE
  //
  //  show(t, high)   what the founder does t seconds after the start. 0 is the middle of the stage, up is over the floor.
  //                  high is the highest jump that fits. pose: see actor() in puppet.js
  //  thumb(t)        your thumb: where it is, and is it down on the glass?     press(t)  the keys that are down
  //  caps            the keys you see on a keyboard. rests: true means let go of everything
  //  folks, noisy    who else is there. behind, front: paint what glows
  // ==========================================================

  const during = (t, ...times) => times.some(([from, to]) => t > from && t < to);
  const soft = p => p * p * (3 - 2 * p);
  const fastFirst = p => 1 - (1 - p) * (1 - p);            // a pull: it moves from the moment it touches the glass. A thumb that rests a blink first (FEEL.restAlone) only jumps
  const letGo = t => ({ x: part(t, 0.3, 0.8) * 4, y: part(t, 0.3, 0.8) * 20, down: t < 0.3 });
  // Quick, like a real flick: a finger that rests as long as FEEL.restAlone (thumbs.js) jumps. Copy this one, and you spin. It lets go while it still moves, so a slow hand can do it, too.
  const flick = t => ({ x: -42 + part(t, 0.24, 0.34) * 58, y: 0, down: t > 0.18 && t < 0.35 });

  const SHOWS = {
    feather: {
      seconds: 3.2, caps: ["jump"],
      thumb: t => ({ x: 0, y: 0, down: t > 0.4 && t < 2.5 }),
      press: t => during(t, [0.4, 2.5]) ? ["jump"] : [],
      show(t, high) {
        const rise = part(t, 0.45, 0.85), sink = part(t, 0.85, 2.6);
        return { x: -88 + part(t, 0, 0.45) * 26 + part(t, 0.45, 2.6) * 134, up: (Math.sin(rise * Math.PI / 2) - sink) * high * 0.86, vy: rise < 1 ? -300 : 60,
                 pose: rise === 0 ? "run" : rise < 1 ? "jump" : sink < 1 ? "fall" : "stand" };
      },
      front(b, t, s) {
        const floats = part(t, 0.8, 1) * (1 - part(t, 2.5, 2.7));
        [[-44, 8, "#ffffff"], [44, -14, "#8fdcff"], [36, 26, "#ffffff"]].forEach(([x, y, color], i) => {
          if (floats > 0) drawFeather(b, s.x + x + Math.sin(t * 3 + i * 2) * 6, -s.up - 36 + y, Math.sin(t * 3 + i * 2) * 0.5 - 0.4, color, floats);
        });
      }
    },
    lullaby: {
      seconds: 3.6, caps: ["left", "right", "jump"], rests: true,
      thumb: letGo, press: () => [],
      show: () => ({ x: -50, pose: "stand" }),
      noisy: t => ({ x: 92 - soft(part(t, 0, 1.4)) * 62, dir: -1, asleep: t > 1.4 && t < 3.5, step: Math.min(t, 1.4) }),
      behind(b, t) { floorLight(b, 0, 96, "143, 220, 255", part(t, 0.5, 1.1) * 0.75); },
      front(b, t) {
        if (t > 1.5) [[34, -46, 7], [48, -64, 5.6], [59, -79, 4.4]].forEach(([x, y, size], i) => {
          if (t < 1.6 + i * 0.35) return;
          pen(b, INK, 7.6);
          letterZ(b, x, y + wave(t, i), size);
          pen(b, "#8fdcff", 3.8);
          letterZ(b, x, y + wave(t, i), size);
        });
      }
    },
    bubble: {
      seconds: 3.8, caps: ["left", "right", "jump"], rests: true,
      thumb: letGo, press: () => [],
      show: t => ({ x: 0, pose: t > 2.6 && t < 3.5 ? "happy" : "stand" }),
      folks: () => [{ x: -62, pose: "breathe", awake: 1 }, { x: 62, pose: "breathe", awake: 1 }],
      // A noisy moth flies in, bumps the bubble and tumbles away.
      noisy(t) {
        const comes = part(t, 1.6, 2.4), goes = part(t, 2.4, 3.2);
        return t < 1.6 ? null : { kind: "moth", x: 142 - comes * 100 + goes * 90, up: 122 - comes * 44 + goes * 60 + wave(t * 2, 0), dir: goes ? 1 : -1, turn: goes * 5, step: t };
      },
      front(b, t, s) {
        const ring = part(t, 0.3, 1.2);
        if (ring > 0 && ring < 1) ringOfBreath(b, 24 + ring * 44, 1 - ring * 0.6);
        if (ring === 1 && t < 2.4) drawBubble(b, 0, -36, 46 * Math.min(1, 0.6 + part(t, 1.2, 1.4) * 0.45 + wave(t, 0) * 0.004));
        if (t >= 2.4) pop(b, 0, -36, t - 2.4);
      }
    },
    bigTurn: {
      seconds: 3.2, caps: ["right", "spin"],
      thumb: flick, press: t => t < 0.45 ? ["right"] : t < 2.4 ? ["right", "spin"] : [],
      show(t) {
        const there = soft(part(t, 0.4, 1.4)), back = soft(part(t, 1.4, 2.5));
        return { x: -84 + there * 160 - back * 74, pose: t < 0.4 ? "stand" : t < 2.5 ? "spin" : "happy", dir: t > 1.4 && t < 2.5 ? -1 : 1 };
      },
      folks(t) {
        const s = this.show(t);
        return [-46, 50].map(x => { const awake = part(t, x < 0 ? 0.75 : 1.05, x < 0 ? 0.95 : 1.25); return { x, awake, pose: awake > 0.5 ? "cheer" : "stand" }; });
      },
      behind(b, t, s) { if (s.pose === "spin") ringOfLight(b, s.x, t); }
    },
    oneMore: {
      seconds: 2.8, caps: ["jump"],
      thumb: t => ({ x: 0, y: 0, down: during(t, [0.35, 0.5], [0.8, 0.95], [1.25, 1.4]) }),
      press: t => during(t, [0.35, 0.52], [0.8, 0.97], [1.25, 1.42]) ? ["jump"] : [],
      show(t, high) {
        const one = part(t, 0.4, 0.85), two = part(t, 0.85, 1.3), three = part(t, 1.3, 2.3), hop = high * 0.3;
        const up = three > 0 ? high * 0.62 * (1 - three) + arc(three) * high * 0.62 : two > 0 ? hop + (high * 0.62 - hop) * two + arc(two) * 9 : hop * one + arc(one) * 12;
        return { x: -70 + part(t, 0.4, 2.3) * 116, up, pose: t < 0.4 ? "stand" : three === 1 ? "happy" : three > 0.6 ? "fall" : two > 0.4 && three < 0.3 ? "spin" : "jump" };
      },
      behind(b, t, s, high) {
        const steps = [[0.4, 0], [0.85, high * 0.3], [1.3, high * 0.62]];
        steps.forEach(([when, up], i) => { if (i && t > when) litStep(b, -70 + (when - 0.4) / 1.9 * 116, -up, Math.max(0, 1 - (t - when) / (i === 2 ? 0.9 : 0.5)), i === 2); });
      }
    },
    dance: {
      seconds: 3.4, caps: ["right", "spin"],
      thumb: flick, press: t => t > 0.4 && t < 1.2 ? ["right", "spin"] : [],
      show: t => ({ x: -22 + part(t, 0.4, 0.8) * 10, pose: t < 0.4 ? "stand" : t < 1.3 ? "spin" : "dance" }),
      folks: t => [-68, 42].map((x, i) => ({ x, awake: 1, pose: t > 1 + i * 0.15 ? "dance" : "stand" })),
      noisy: t => ({ x: 86, dir: -1, dances: t > 1.4, step: 0 }),
      behind(b, t) { if (t > 1) [-68, -12, 42].forEach(x => goldRing(b, x, 1 - part(t, 3.2, 3.4))); },
      front(b, t) {
        if (t > 1) [[-84, 0], [10, 0.5], [72, 0.25]].forEach(([x, later]) => {
          const rises = calmMotion ? 0.4 : ((t - 1) * 0.6 + later) % 1;
          drawNote(b, x + Math.sin(t * 4 + later * 9) * 4, -88 - rises * 26, arc(Math.min(1, rises * 1.1)));
        });
      }
    },
    superJump: {
      seconds: 3, caps: ["spin", "jump"],
      thumb: t => ({ x: 0, y: t < 1.25 ? -22 + fastFirst(part(t, 0.2, 0.55)) * 44 : 22 - part(t, 1.25, 1.38) * 66, down: t > 0.2 && t < 1.44 }),
      press: t => t < 0.35 ? [] : t < 1.3 ? ["spin"] : t < 1.6 ? ["spin", "jump"] : [],
      show(t, high) {
        const rise = part(t, 1.35, 1.75), sink = part(t, 1.85, 2.35);
        return { x: 0, up: (Math.sin(rise * Math.PI / 2) - sink * sink) * high, charge: part(t, 0.4, 1.1),
                 pose: t < 0.4 ? "stand" : t < 1.35 ? "wind" : t < 1.85 ? "jump" : sink < 1 ? "fall" : "happy" };
      },
      behind(b, t, s) { if (t > 1.35 && t < 1.95) stripes(b, s.x, s.up); },
      front(b, t, s) { if (s.pose === "wind") chargeArrow(b, s.x, s.charge, t); }
    },
    openArms: {
      seconds: 3.2, caps: ["jump"],
      thumb: t => ({ x: 0, y: 0, down: during(t, [0.9, 1.1]) }),
      press: t => during(t, [0.9, 1.15]) ? ["jump"] : [],
      show(t, high) {
        const fly = part(t, 0.95, 1.6);
        return { x: -52, up: arc(fly) * high * 0.55, pose: fly > 0 && fly < 1 ? inAir(fly) : t > 1.6 ? "happy" : "stand" };
      },
      folks(t) { const awake = part(t, 1.3, 1.6); return [{ x: 46, awake, pose: awake > 0.5 ? "cheer" : "stand" }]; },
      front(b, t) { if (t < 1.35) sayHi(b, 46, -112, t); }
    },
    liftMe: {
      seconds: 3.2, caps: ["jump"],
      thumb: t => ({ x: 0, y: 0, down: during(t, [1.2, 1.4]) }),
      press: t => during(t, [1.2, 1.45]) ? ["jump"] : [],
      show(t, high) {
        const fly = part(t, 1.3, 2.35);
        return { x: 0, up: 9 * part(t, 0.7, 0.9) * (fly < 1 ? 1 : 0) + arc(fly) * (high - 9), pose: fly > 0 && fly < 1 ? inAir(fly) : fly === 1 ? "happy" : "stand" };
      },
      folks: t => [-1, 1].map(side => {
        const holds = t > 0.55 && t < 1.42;
        return { x: side * 42, awake: 1, pose: holds ? "handOut" : t >= 1.42 ? "cheer" : "stand", flip: side > 0, hand: holds ? [30, -12] : null, otherHand: holds ? [38, -10] : null };
      }),
      behind(b, t, s) { if (t > 1.3 && t < 1.8) stripes(b, s.x, s.up); }
    }
  };

  for (const skill of SKILLS) Object.assign(skill, SHOWS[skill.id], { picture: PICTURES[skill.id] });
  const skillOf = id => SKILLS.find(one => one.id === id), touches = () => document.body.classList.contains("touching");

  // ---------- what glows and flies ----------

  const wave = (t, i) => calmMotion ? 0 : Math.sin(t * 3 + i) * 2.5;

  function drawFeather(b, x, y, turn, color, shows) {
    b.save();
    b.globalAlpha = shows;
    b.translate(x, y);
    b.rotate(turn);
    b.beginPath();
    b.moveTo(-11, 5);
    b.quadraticCurveTo(-6, -8, 11, -6);
    b.quadraticCurveTo(6, 7, -11, 5);
    pen(b, INK, 5);
    b.stroke();
    b.fillStyle = color;
    b.fill();
    line(b, -15, 7, 5, -3, 1.8, INK);
    b.restore();
  }

  function floorLight(b, x, wide, rgb, strength) {
    b.save();
    b.translate(x, 4);
    b.scale(1, 0.2);
    glow(b, 0, 0, wide * 1.4, rgb, strength);
    b.restore();
  }

  function ringOfBreath(b, size, shows) {
    b.save();
    b.globalAlpha = shows;
    b.beginPath();
    circle(b, 0, -36, size);
    pen(b, "#17876f", 4);
    b.stroke();
    b.restore();
  }

  function drawBubble(b, x, y, size) {
    b.beginPath();
    circle(b, x, y, size);
    b.fillStyle = "rgba(150, 225, 255, .3)";
    b.fill();
    pen(b, "rgba(35, 80, 140, .55)", 5.5);
    b.stroke();
    pen(b, "#e6faff", 2.8);
    b.stroke();
    b.beginPath();
    b.arc(x, y, size - 8, 3.5, 4.5);
    pen(b, "#ffffff", 4.5);
    b.stroke();
  }

  // The bubble took the bump. Now it is gone, and nobody was hurt.
  function pop(b, x, y, age) {
    if (age > 0.4) return;
    pen(b, "#4aa3cf", 4);
    for (let i = 0; i < 10; i++) {
      const turn = i * 0.628, from = 40 + age * 40;
      draw(b, [[x + Math.cos(turn) * from, y + Math.sin(turn) * from], [x + Math.cos(turn) * (from + 9), y + Math.sin(turn) * (from + 9)]]);
    }
  }

  // The ring that turns with you on the floor.
  function ringOfLight(b, x, t) {
    floorLight(b, x, 62, "255, 120, 175", 0.8);
    b.beginPath();
    oval(b, x, 2, 62, 11);
    pen(b, "#e8558f", 4);
    b.stroke();
    for (let i = 0; i < 8; i++) {
      const turn = i * 0.785 + (calmMotion ? 0 : t * 5);
      b.beginPath();
      circle(b, x + Math.cos(turn) * 62, 2 + Math.sin(turn) * 11, 4.2);
      pen(b, INK, 3);
      b.stroke();
      b.fillStyle = i % 2 ? "#ff9ec4" : YELLOW;
      b.fill();
    }
  }

  function goldRing(b, x, shows) {
    b.save();
    b.globalAlpha = Math.max(0, shows);
    b.beginPath();
    oval(b, x, 1, 25, 6);
    pen(b, "#b9671a", 6);
    b.stroke();
    pen(b, YELLOW, 3.4);
    b.stroke();
    b.restore();
  }

  function drawNote(b, x, y, shows) {
    b.save();
    b.globalAlpha = Math.max(0, shows);
    b.translate(x, y);
    b.scale(0.6, 0.6);
    PICTURES.dance(b, "#b3326b");
    b.restore();
  }

  function litStep(b, x, y, shows, third) {
    if (shows <= 0) return;
    b.save();
    b.globalAlpha = shows;
    if (third) glow(b, x, y + 4, 44, "255, 180, 40", 0.9);
    b.beginPath();
    roundBox(b, x - 21, y, 42, 9, 4);
    b.fillStyle = third ? YELLOW : CREAM;
    pen(b, INK, 5);
    b.stroke();
    b.fillStyle = third ? YELLOW : CREAM;
    b.fill();
    b.restore();
  }

  function stripes(b, x, up) {
    if (calmMotion) return;
    for (const [dx, long] of [[-16, 20], [-6, 34], [6, 34], [16, 20]]) {
      const top = -up + 5, low = Math.min(-2, top + long);
      if (low > top) { line(b, x + dx, top, x + dx, low, 7, INK); line(b, x + dx, top, x + dx, low, 3.6, YELLOW); }
    }
  }

  // The arrow over her head fills up while she winds up. Full? It blinks. It looks the same in a level.
  function chargeArrow(b, x, full, t) {
    const y = -98, arrow = () => { b.beginPath(); polygon(b, [x, y, x + 16, y + 17, x + 7, y + 17, x + 7, y + 34, x - 7, y + 34, x - 7, y + 17, x - 16, y + 17]); };
    arrow();
    pen(b, INK, 6);
    b.stroke();
    const blinks = full === 1 && (calmMotion || Math.floor(t * 8) % 2 === 0);
    b.fillStyle = blinks ? CREAM : "#5a4668";
    b.fill();
    if (blinks) return;
    b.save();
    b.clip();
    b.fillStyle = YELLOW;
    b.fillRect(x - 17, y + 34 - 34 * full, 34, 34);
    b.restore();
  }

  // The bubble of a shy person: open arms, and "Hi!".
  function sayHi(b, x, y, t) {
    b.save();
    b.translate(x, y + wave(t, 0));
    b.beginPath();
    roundBox(b, -37, -17, 74, 34, 14);
    b.moveTo(-6, 16);
    b.lineTo(-2, 27);
    b.lineTo(8, 16);
    pen(b, INK, 5);
    b.stroke();
    b.fillStyle = "#fff8e6";
    b.fill();
    b.save();
    b.translate(-17, 0);
    b.scale(0.62, 0.62);
    PICTURES.openArms(b, "#17876f");
    b.restore();
    write(b, "Hi!", 15, 1, 19, INK);
    b.restore();
  }

  function write(b, text, x, y, size, color, align = "center") {
    Object.assign(b, { font: "bold " + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif', textAlign: align, textBaseline: "middle", fillStyle: color });
    b.fillText(text, x, y);
  }

  // Somebody noisy. A beetle walks, sleeps or dances. A moth flies.
  function drawNoisy(b, one, t) {
    b.save();
    b.translate(one.x, -(one.up || 0) - (one.dances && !calmMotion ? Math.abs(Math.sin(t * 7)) * 9 : 0));
    if (one.dances) b.rotate(Math.sin(t * 7) * 0.16);
    if (one.asleep) b.scale(1.04, 0.9);
    b.scale(1.15, 1.15);
    if (one.turn) b.rotate(one.turn);
    if (one.kind === "moth") Art.moth(b, { x: 0, y: 0, dir: one.dir }, one.step);
    else Art.beetle(b, { x: 0, y: 0, dir: one.dir }, one.asleep ? 1.4 : one.step);
    if (one.asleep || one.dances) closedEye(b, 17.5 * one.dir, -13);
    b.restore();
  }
  function closedEye(b, x, y) {
    b.beginPath();
    circle(b, x, y - 0.6, 6);
    b.fillStyle = "#ffd98f";
    b.fill();
    b.beginPath();
    b.arc(x, y - 2, 3.6, 0.35, 2.8);
    pen(b, INK, 2.2);
    b.stroke();
  }

  // ==========================================================
  //  THE THREE STRINGS
  // ==========================================================

  // Where all nine bulbs hang. r: how big the glass is.
  function spots(wide, tall) {
    const row = (tall - 6) / 3, beam = Math.max(BEAM.least, row * BEAM.part), r = Math.min((row - beam - row * HANGS - 4) / 2.3, wide * 0.125);
    return SKILLS.map((skill, i) => {
      const k = SKILLS.slice(0, i).filter(one => one.string === skill.string).length, x = wide * BIG_AT[k];
      return { skill, k, r, x, y: cordAt(wide, tall, skill.string, x) + r * 1.3 };
    });
  }
  // How low the string hangs at x.
  function cordAt(wide, tall, string, x) {
    const row = (tall - 6) / 3, u = x / wide;
    return row * string + Math.max(BEAM.least, row * BEAM.part) + 4 * row * HANGS * u * (1 - u);
  }

  let wall = null, wallKey = "";                           // boards, beams and names never change. So they are painted once for each size
  function wallFor(wide, tall) {
    const sharp = sharpness(), key = [wide, tall, sharp].join();
    if (key !== wallKey) { wall = hiddenCanvas(wide, tall, sharp, b => paintWall(b, wide, tall)); wallKey = key; }
    return wall;
  }
  const sharpness = () => Math.min(2, devicePixelRatio || 1);

  function paintWall(b, wide, tall) {
    const evening = b.createLinearGradient(0, 0, 0, tall), row = (tall - 6) / 3, beam = Math.max(BEAM.least, row * BEAM.part);
    evening.addColorStop(0, "#432a42");
    evening.addColorStop(1, "#6e4340");
    b.fillStyle = evening;
    b.fillRect(0, 0, wide, tall);
    b.fillStyle = "rgba(43, 27, 51, .13)";
    for (let x = 46; x < wide; x += 92) b.fillRect(x, 0, 46, tall);
    STRINGS.forEach((string, s) => {
      const y = row * s;
      b.beginPath();
      b.rect(-6, y - (s ? 0 : 4), wide + 12, beam + (s ? 0 : 4));
      b.fillStyle = "#b9763f";
      b.fill();
      pen(b, INK, 3);
      b.stroke();
      b.fillStyle = "rgba(255, 226, 170, .35)";
      b.fillRect(0, y + 3, wide, 3);
      const size = Math.max(17, Math.min(28, beam * 0.7));
      pen(b, INK, size / 3.4);
      Object.assign(b, { font: "bold " + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif', textAlign: "left", textBaseline: "middle" });
      b.strokeText(string.name, 10, y + beam / 2 + 1);
      write(b, string.name, 10, y + beam / 2 + 1, size, CREAM, "left");
    });
  }

  function drawStrings(b, wide, tall, t) {
    const bulbs = spots(wide, tall);
    b.drawImage(wallFor(wide, tall), 0, 0, wide, tall);
    for (const one of bulbs) glowOf(b, one, t);
    STRINGS.forEach((string, s) => drawCord(b, wide, tall, s, bulbs.filter(one => one.skill.string === s), t));
    for (const one of bulbs) drawBulb(b, one, t);
    drawSparks(b, bulbs, t);
  }

  // How far is the light on its way into this bulb? 0 dark, 1 full. Only the one that you just turned on is somewhere in between.
  function fullness(id, t) {
    if (Lights.stateOf(id) !== "lit") return 0;
    return !turned.id || turned.id !== id || calmMotion ? 1 : part(t - turned.at, WAKE_UP.run, WAKE_UP.full);
  }

  function glowOf(b, { skill, x, y, r }, t) {
    const full = fullness(skill.id, t);
    if (full > 0) glow(b, x, y, r * 2.5, STRINGS[skill.string].light, 0.6 * full);
    if (Lights.stateOf(skill.id) === "ready") glow(b, x, y, r * 2.3, "255, 244, 225", 0.62 + breathing(t) * 0.25);
  }
  const breathing = t => calmMotion ? 0.4 : Math.sin(t * 4);

  const bigger = tall => Math.max(1, Math.min(1.8, tall / 380));      // on a tablet the string and its small bulbs are bigger, too

  // The string shines as far as its light has come. The light wants to go on: a spark runs to the bulb that is ready.
  function drawCord(b, wide, tall, s, bulbs, t) {
    const at = x => cordAt(wide, tall, s, x), path = to => { b.beginPath(); b.moveTo(-4, at(0)); for (let x = 0; x <= to + 0.1; x += Math.max(2, to / 24)) b.lineTo(x, at(x)); };
    const lit = bulbs.filter(one => fullness(one.skill.id, t) > 0), end = lit.length === 3 ? wide + 4 : lit.length ? lit[lit.length - 1].x : 0;
    const big = bigger(tall);
    path(wide + 4);
    pen(b, INK, 6 * big);
    b.stroke();
    pen(b, "#8b6a7d", 2.4 * big);
    b.stroke();
    if (end) { path(end); pen(b, STRINGS[s].color, 3.2 * big); b.stroke(); }
    drawSmallOnes(b, wide, s, at, big, t);
    const next = bulbs.find(one => Lights.stateOf(one.skill.id) === "ready"), fresh = bulbs.find(one => one.skill.id === turned.id && t - turned.at < WAKE_UP.run);
    if (calmMotion || !next && !fresh) return;
    const from = fresh ? (fresh.k ? bulbs[fresh.k - 1].x : 0) : end, way = fresh ? soft((t - turned.at) / WAKE_UP.run) : Math.min(1, t * 0.7 % 1.5), x = from + ((fresh || next).x - from) * way;
    glow(b, x, at(x), (fresh ? 34 : 17) * big, "255, 236, 170", 1);
    b.beginPath();
    circle(b, x, at(x), (fresh ? 5 : 3.2) * big);
    b.fillStyle = "#fffbe8";
    b.fill();
  }

  // How near is the light for the next big bulb? 0: you just used the last one. 1: it is here, a big bulb can shine.
  function nextLight() {
    const steps = [0, ...LIGHT_STEPS], lit = SKILLS.filter(one => Lights.stateOf(one.id) === "lit").length;
    return lit === LIGHT_STEPS.length ? 1 : Math.max(0, Math.min(1, (Lights.count() - steps[lit]) / (steps[lit + 1] - steps[lit])));
  }
  // The same, but it moves: you turn a bulb on, and the light runs out of the small ones into the big one.
  function nextLightNow(t) {
    const runs = turned.id && !calmMotion ? 1 - part(t - turned.at, 0, WAKE_UP.run) : 0;
    return Math.max(nextLight(), runs);
  }

  // Twelve small bulbs. Wake people up, and they light up one after the other. All twelve? Then a big one can shine.
  // You look at a bulb that still waits for its light? Then they show you how far it is: they light up again, and the newest one blinks.
  function drawSmallOnes(b, wide, s, at, big, t) {
    const waits = Lights.sparks() === 0 && nextLight() < 1, shine = Math.floor(nextLightNow(t) * 12 + 0.001);
    const come = waits && !turned.id && !calmMotion ? Math.min(shine, Math.floor((t - since) * SMALL_ONES.perSecond)) : shine;
    SMALL_AT.forEach((u, k) => {
      const number = s * 4 + k, x = wide * u, y = at(x) + 9 * big, on = number < come, newest = waits && on && number === shine - 1;
      const blink = !newest ? 0 : calmMotion ? 1 : 0.5 + 0.5 * Math.sin(t * SMALL_ONES.blinks), size = big * (1 + blink * 0.3);
      if (on) glow(b, x, y, (17 + blink * 13) * big, "255, 206, 110", 0.85);
      b.beginPath();
      oval(b, x, y, 5 * size, 6.6 * size);
      b.fillStyle = newest ? "#fffbe8" : on ? "#ffe9a8" : "#7a6581";
      b.fill();
      pen(b, INK, 2.4);
      b.stroke();
    });
  }

  function drawBulb(b, { skill, x, y, r }, t) {
    const state = Lights.stateOf(skill.id), full = fullness(skill.id, t), { color } = STRINGS[skill.string], later = state === "later";
    const size = r * (later ? 0.88 : state === "ready" && !calmMotion ? 1 + Math.sin(t * 4) * 0.035 : 1), top = y - r * 1.3;
    b.beginPath();
    roundBox(b, x - r * 0.34, top - 2, r * 0.68, r * 0.62, 4);
    b.fillStyle = "#7b6884";
    b.fill();
    pen(b, INK, 3);
    b.stroke();
    b.beginPath();
    circle(b, x, y, size);
    b.fillStyle = later ? "#4d3a54" : state === "next" ? DARK_GLASS : mix(DARK_GLASS, color, 0.42);
    b.fill();
    if (state === "next") fillFromBelow(b, x, y, size, mix(DARK_GLASS, color, 0.42), nextLightNow(t));
    if (full > 0) fillFromBelow(b, x, y, size, color, full);
    b.beginPath();
    circle(b, x, y, size);
    pen(b, INK, Math.max(3.4, r * 0.08));
    b.stroke();
    if (state !== "lit") rimOf(b, x, y, size, state, color);
    else shineOf(b, x, y, size);
    b.save();
    b.translate(x, y);
    b.scale(size / 27, size / 27);
    if (later) b.globalAlpha = 0.45;
    PICTURES[skill.id](b, full > 0.5 ? INK : state === "next" ? mix(color, CREAM, 0.4) : CREAM);
    b.restore();
    if (looked === skill.id) lookRing(b, x, y, r);
  }
  function fillFromBelow(b, x, y, r, color, full) {
    b.save();
    b.beginPath();
    circle(b, x, y, r);
    b.clip();
    b.fillStyle = color;
    b.fillRect(x - r, y + r - 2 * r * full, 2 * r, 2 * r);
    b.restore();
  }
  // later: a broken line. next: a thin full line in the color of the string. ready: a thick one, nearly white.
  function rimOf(b, x, y, r, state, color) {
    const line = Math.max(state === "ready" ? 4 : 2.6, r * (state === "ready" ? 0.12 : 0.07));
    b.beginPath();
    circle(b, x, y, r - 1.7 - line * 0.6);
    pen(b, state === "later" ? "rgba(255, 244, 225, .4)" : state === "next" ? mix(color, DARK_GLASS, 0.25) : CREAM, line);
    if (state === "later") b.setLineDash([line * 1.5, line * 2.8]);
    b.stroke();
    b.setLineDash([]);
  }
  function shineOf(b, x, y, r) {
    b.beginPath();
    b.arc(x, y, r * 0.76, 3.5, 4.4);
    pen(b, "rgba(255, 255, 255, .9)", Math.max(3, r * 0.13));
    b.stroke();
  }
  function lookRing(b, x, y, r) {
    b.beginPath();
    circle(b, x, y, r + 6);
    pen(b, INK, Math.max(8, r * 0.17));
    b.stroke();
    pen(b, "#ffffff", Math.max(4.4, r * 0.1));
    b.stroke();
  }

  // Twelve sparks fly when the bulb is full.
  function drawSparks(b, bulbs, t) {
    const age = t - turned.at - WAKE_UP.full, one = bulbs.find(bulb => bulb.skill.id === turned.id);
    if (!one || calmMotion || age < 0 || age > 0.7) return;
    b.save();
    b.globalAlpha = 1 - age / 0.7;
    for (let i = 0; i < 12; i++) {
      const turn = i * 0.524, far = one.r * (1.15 + age * 2.2), x = one.x + Math.cos(turn) * far, y = one.y + Math.sin(turn) * far + age * age * 40;
      b.beginPath();
      circle(b, x, y, i % 2 ? 3 : 4.6);
      b.fillStyle = i % 2 ? "#ffffff" : STRINGS[one.skill.string].color;
      b.fill();
    }
    b.restore();
  }

  // ==========================================================
  //  THE STAGE
  // ==========================================================

  let friends = null;                                      // two people who help with the shows

  function drawStage(b, wide, tall, t) {
    const skill = skillOf(looked), string = STRINGS[skill.string], floor = Math.max(14, Math.min(40, tall * 0.13)), air = tall - floor;
    const size = Math.min(HERO.biggest, air / (HERO.tall + JUMP.least), wide * 0.64 / HERO.wide), high = Math.max(JUMP.least, Math.min(JUMP.most, air / size - HERO.tall));
    const full = fullness(skill.id, t);
    paintStage(b, wide, tall, floor, string, wide * 0.36, full);
    b.save();
    b.translate(wide * 0.36, air);
    b.scale(size, size);
    if (turned.id === skill.id && t - turned.at < WAKE_UP.over) drawCheer(b, string, t);
    else drawShow(b, skill, string, (t - since) % skill.seconds, high, t);
    b.restore();
    if (turned.id !== skill.id || t - turned.at > WAKE_UP.over) drawHand(b, skill, (t - since) % skill.seconds, wide * 0.8, air * 0.5, Math.min(1.5, air / 118, wide * 0.27 / 90));
  }

  // A small theater. The curtain and the rug have the color of the string. Does the bulb shine? Then its light falls on the stage.
  function paintStage(b, wide, tall, floor, { color, light }, x, full) {
    const air = tall - floor, rug = Math.min(wide * 0.33, tall);
    b.fillStyle = mix("#e3c4a0", "#fbe3b8", full);
    b.fillRect(0, 0, wide, air);
    b.fillStyle = "rgba(43, 27, 51, .05)";
    for (let i = 0; i < wide / 40; i += 2) b.fillRect(i * 40, 0, 40, air);
    b.fillStyle = mix("#a9775a", "#c98f5a", full);
    b.fillRect(0, air, wide, floor);
    if (full > 0) {
      b.save();
      b.globalAlpha = 0.4 * full;
      b.beginPath();
      polygon(b, [x - rug * 0.2, 0, x + rug * 0.2, 0, x + rug, air, x - rug, air]);
      b.fillStyle = mix(color, "#ffffff", 0.35);
      b.fill();
      b.restore();
    }
    b.fillStyle = INK;
    b.fillRect(0, air, wide, 3);
    b.beginPath();
    oval(b, x, air + floor * 0.5, rug, floor * 0.32);
    b.fillStyle = mix(mix(color, ASLEEP, 0.45), color, full);
    b.fill();
    pen(b, INK, 2.6);
    b.stroke();
    paintCurtain(b, wide, tall, mix(mix(color, ASLEEP, 0.45), color, full));
  }

  function paintCurtain(b, wide, tall, color) {
    const fold = Math.max(9, Math.min(20, wide * 0.026));
    for (const side of [0, 1]) for (let i = 1; i >= 0; i--) {
      b.beginPath();
      roundBox(b, side ? wide - fold * (i + 1) : fold * i - 4, -8, fold + 4, tall + 16, 4);
      b.fillStyle = i ? mix(color, INK, 0.14) : color;
      b.fill();
      pen(b, INK, 2.6);
      b.stroke();
    }
  }

  // On the stage their arms go up beside the face, never in front of it.
  const founders = {};
  function founder({ who }) {
    if (!founders[who]) { const one = founderPuppet(who); founders[who] = { ...one, feel: { ...one.feel, openArms: true } }; }
    return founders[who];
  }

  function drawCheer(b, string, t) {
    const joy = t - turned.at > WAKE_UP.full;
    drawAnyHero(b, founder(string), actor(joy ? "happy" : "stand", t), t);
  }

  function drawShow(b, skill, string, now, high, t) {
    const s = { x: 0, up: 0, dir: 1, ...skill.show(now, high) }, noisy = skill.noisy && skill.noisy(now);
    if (skill.behind) skill.behind(b, now, s, high);
    if (skill.folks) drawFolks(b, skill.folks(now), t);
    if (noisy) drawNoisy(b, noisy, t);
    const h = { ...actor(s.pose, t), dir: s.dir, charge: s.charge || 0 };
    if (s.vy) h.vy = s.vy;
    b.save();
    b.translate(s.x, -s.up);
    drawAnyHero(b, founder(string), h, t);
    b.restore();
    if (skill.front) skill.front(b, now, s, high);
  }

  function drawFolks(b, list, t) {
    if (!friends) friends = [20, 16].map(number => People.make(number, "yoga"));
    list.forEach(({ x, pose, awake, flip, hand, otherHand }, i) => People.draw(b, friends[i], pose, x, 0, t + i * 0.4, { size: 0.86, awake, flip, hand, otherHand, ink: true }));
  }

  // What your hand does: a thumb on a touch screen, keys on a keyboard. "rests" means: let go of everything.
  function drawHand(b, skill, now, x, y, size) {
    b.save();
    b.translate(x, y);
    b.scale(size, size);
    if (touches()) {
      if (skill.rests && now > 0.8) b.globalAlpha = 0.45;
      drawThumb(b, skill.thumb, now, 0, -14, 1);
    } else {
      if (skill.rests) b.globalAlpha = 0.4;
      drawKeys(b, skill.caps, skill.press(now), 0, 0);
    }
    b.restore();
  }

  // ==========================================================
  //  THE PAGE
  // ==========================================================

  let page = null, buttons = [], looked = "feather", since = 0, place = "";      // looked: the bulb you look at. since: when its show began
  const turned = { id: "", at: -9 };                       // the bulb you just turned on

  const CSS = `
  #lights { grid: auto minmax(196px, 1fr) clamp(112px, 24vh, 260px) auto auto / minmax(0, 1fr); align-content: stretch; gap: 10px; padding-block: calc(14px + var(--top)) calc(14px + var(--bottom)); }
  #lights header { flex-wrap: nowrap; }
  #lights h2 { font-size: 32px; white-space: nowrap; }
  #lights canvas { display: block; width: 100%; height: 100%; border: 4px solid ${INK}; background: ${INK}; }
  #lightsUp { position: relative; min-height: 0; }
  #lightsUp canvas { position: absolute; inset: 0; }
  #lightsUp button { position: absolute; transform: translate(-50%, -50%); min-width: 0; min-height: 0; padding: 0; border: 0; border-radius: 50%; background: none; box-shadow: none; }
  #lightsUp button::after { content: ""; position: absolute; inset: 0 var(--x); }
  #lightsStage { min-height: 0; position: relative; }
  #lightsStage canvas { position: absolute; inset: 0; }
  #lightsWords { font-size: 19px; line-height: 1.25; min-height: 78px; text-wrap: balance; }
  #lightsWords b { display: block; font-size: 25px; line-height: 1.2; color: ${YELLOW}; }
  #lightsGo { min-width: 0; min-height: 54px; }
  @media (prefers-reduced-motion: no-preference) { #lightsUp { animation: lookUp .35s ease-out; } }
  @keyframes lookUp { from { translate: 0 -36px; opacity: .3; } }
  @media (max-width: 380px) {
    #lights { gap: 7px; padding-block: calc(9px + var(--top)) calc(9px + var(--bottom)); }
    #lights h2 { font-size: 27px; }
    #lights header button { min-height: 44px; padding-block: 4px; }
    #lightsWords { font-size: 17px; min-height: 68px; }
    #lightsWords b { font-size: 21px; }
    #lightsGo { min-height: 46px; padding-block: 4px; }
  }
  /* Sideways and on a tablet: the strings on the left with their words, the stage on the right with the button under it. */
  @media (min-width: 560px) and (orientation: landscape) {
    #lights { grid: "up head" auto "up stage" minmax(0, 1fr) "words go" auto / minmax(0, 1.3fr) minmax(0, 1fr); gap: 8px 16px; padding-block: calc(10px + var(--top)) calc(12px + var(--bottom)); }
    #lights header { grid-area: head; }
    #lights h2 { font-size: clamp(24px, 3.6vw, 46px); }
    #lights header button { min-height: 44px; padding: 4px 14px; }
    #lightsUp { grid-area: up; }
    #lightsStage { grid-area: stage; }
    #lightsWords { grid-area: words; font-size: 16px; line-height: 1.2; min-height: 40px; }
    #lightsWords b { font-size: 18px; }
    #lightsGo { grid-area: go; min-height: 44px; padding-block: 4px; align-self: start; }
  }
  /* A phone held sideways: the name stands over its line, like everywhere. Only a long line starts beside the name, or there would be three rows and the strings would jump (fitWords). */
  @media (min-width: 641px) and (max-width: 899px) and (orientation: landscape), (min-width: 641px) and (max-height: 560px) {
    #lightsWords.long { text-wrap: wrap; }
    #lightsWords.long b { display: inline; margin-right: 6px; }
  }
  @media (max-width: 640px) and (orientation: landscape) { #lights { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); column-gap: 12px; } #lightsWords { min-height: 61px; } }
  @media (min-width: 900px) and (min-height: 561px) and (orientation: landscape) {
    #lights { grid: "up head" auto "up stage" minmax(0, 1fr) "up words" auto "up go" auto / minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px 26px; padding-block: calc(24px + var(--top)) calc(24px + var(--bottom)); }
    #lightsWords { font-size: 23px; line-height: 1.3; min-height: 134px; }
    #lightsWords b { font-size: 34px; }
    #lightsGo { min-height: 72px; font-size: 28px; }
    #lights header button { min-height: 52px; padding-inline: 22px; }
  }`;

  function makePage() {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    page = document.createElement("section");
    Object.assign(page, { id: "lights", className: "menu page", hidden: true });
    page.innerHTML = '<header><h2>My lights</h2><button class="home">Back</button></header><div id="lightsUp"><canvas id="lightsStrings"></canvas></div>'
      + '<div id="lightsStage"><canvas id="lightsShow"></canvas></div><p id="lightsWords" aria-live="polite"></p><button id="lightsGo" class="main"></button>';
    document.getElementById("card").before(page);
    buttons = SKILLS.map(makeBulbButton);
    page.querySelector(".home").onclick = () => { Sound.play("select"); backToMyRoom(); };
    document.getElementById("lightsGo").onclick = pressGo;
    page.addEventListener("click", event => { if (tooFast()) event.stopPropagation(); }, true);      // the second half of a double tap in My room is not for this page
  }

  function makeBulbButton(skill) {
    const button = document.createElement("button");
    button.onclick = () => pressBulb(skill.id);
    document.getElementById("lightsUp").append(button);
    return button;
  }

  // The see-through buttons lie on their bulbs. To the left and right you can touch a bit more than the glass.
  function placeButtons(wide, tall) {
    if (place === (place = wide + " " + tall)) return;
    fitWords();                                            // you turned your phone: maybe the line has room now
    spots(wide, tall).forEach(({ x, y, r }, i) => {
      const size = Math.max(44, 2 * r + 14), css = buttons[i].style;
      Object.assign(css, { left: x + 4 + "px", top: y + 4 + "px", width: size + "px", height: size + "px" });
      css.setProperty("--x", Math.min(0, (size - wide * 0.32) / 2) + "px");
    });
  }

  // ---------- what you tap ----------

  // Tap a bulb: look at it. Tap it once more: turn it on, if it can shine now. Or see the show again.
  function pressBulb(id) {
    if (isTurning()) return;
    if (id !== looked) return look(id);
    if (Lights.stateOf(id) === "ready") return turnOn(id);
    look(id);
  }

  function look(id) {
    looked = id;
    since = clock;
    turned.id = "";
    Sound.play("select");
    tell();
  }

  function pressGo() {
    if (isTurning()) return;
    const state = Lights.stateOf(looked);
    if (state === "ready") return turnOn(looked);
    if (state === "lit" && Lights.tryIt) return Lights.tryIt(looked);
    Quick.open({ back: open });
  }

  // For a moment nobody else gets a tap: two fast taps never turn on two bulbs, or jump into the little level.
  const isTurning = () => Boolean(turned.id) && clock - turned.at < WAKE_UP.full;

  function turnOn(id) {
    if (!Lights.turnOn(id)) return look(id);               // another open tab was faster, and the light is gone
    Object.assign(turned, { id, at: clock });
    since = clock + WAKE_UP.over;
    Sound.play("lantern");
    setTimeout(() => { if (scene === "lights") Sound.play("chime"); }, WAKE_UP.run * 1000);
    tell();
  }

  // ---------- words ----------

  const STATE_WORDS = { later: "Later.", next: "Next on this string.", ready: "It can shine now!", lit: "It shines." };
  const GO_WORDS = { later: "Let's play!", next: "Let's play!", ready: "Turn it on!", lit: "Try it!" };

  function wordsFor(skill) {
    const state = Lights.stateOf(skill.id), how = touches() ? skill.touch : skill.keys || skill.touch;
    if (state === "later") return [skill.name, "First the one before it."];
    if (state === "next") return [skill.name, "Wake up more people. Then it can shine."];
    if (turned.id !== skill.id) return [skill.name, how];
    return SKILLS.every(one => Lights.stateOf(one.id) === "lit") ? ["All nine!", "Now you light the way."] : [skill.name + " is yours!", how];
  }

  function tell() {
    const skill = skillOf(looked), [name, line] = wordsFor(skill), bold = document.createElement("b"), words = document.getElementById("lightsWords");
    bold.textContent = name;
    words.replaceChildren(bold, " " + line);
    fitWords();
    document.getElementById("lightsGo").textContent = GO_WORDS[Lights.tryIt || Lights.stateOf(looked) !== "lit" ? Lights.stateOf(looked) : "next"];
    SKILLS.forEach((one, i) => buttons[i].setAttribute("aria-label", one.name + ". " + STATE_WORDS[Lights.stateOf(one.id)]));
  }

  // Do the name and its line need more than two rows? Then the line is long. We measure it, because every phone has its own width and its own letters.
  function fitWords() {
    const words = document.getElementById("lightsWords");
    words.classList.remove("long");
    words.classList.toggle("long", words.clientHeight > 2.6 * parseFloat(getComputedStyle(words).lineHeight));
  }

  // ---------- open and draw ----------

  // Look at the first bulb that can shine now. None? Then the last one you turned on. None? The first one of all.
  function whereToLook() {
    const ready = SKILLS.find(one => Lights.stateOf(one.id) === "ready"), lit = boxes.lights.lit.filter(skillOf);
    return ready ? ready.id : lit[lit.length - 1] || SKILLS[0].id;
  }

  function open() {
    const fromLevel = scene === "play", busy = fromLevel && thumbsAreBusy();      // the bell of the little level rang, and this page comes by itself
    if (scene !== "home") leaveTheGame();                  // you come from the little level, or from Quick play
    if (!page) makePage();
    Object.assign(turned, { id: "", at: -9 });
    looked = whereToLook();
    since = clock;
    setScene("lights");
    tell();                                                // now, and not before: only a page you can see has rows to measure
    if (fromLevel) waitForThumbs(busy);
  }

  // Do your thumbs still run and jump? Then they would turn on a bulb before you saw it. So this page has the same patience as the won page.
  // game.js looks at these two: firstLook, nothing counts for A_LOOK. busyThumbs, a thumb or a key that goes on and on has to rest first.
  function waitForThumbs(busy) {
    firstLook = true;
    busyThumbs = busy;
    if (document.activeElement) document.activeElement.blur();      // no white ring before the page listens
    setTimeout(() => { if (scene === "lights" && !tooFast() && !touches() && !page.contains(document.activeElement)) moveRing("down"); }, A_LOOK + 20);
  }

  // Gets a canvas ready: as sharp as the screen, and as big as it is on the page.
  function brushOf(id) {
    const canvas = document.getElementById(id), wide = canvas.clientWidth, tall = canvas.clientHeight, sharp = sharpness();
    const w = Math.round(wide * sharp), h = Math.round(tall * sharp), b = canvas.getContext("2d");
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    b.setTransform(sharp, 0, 0, sharp, 0, 0);
    return { b, wide, tall };
  }

  function drawPage(t) {
    const up = brushOf("lightsStrings"), stage = brushOf("lightsShow");
    if (up.wide < 20 || stage.tall < 20) return;           // the window is changing its size right now
    placeButtons(up.wide, up.tall);
    drawStrings(up.b, up.wide, up.tall, t);
    drawStage(stage.b, stage.wide, stage.tall, t);
  }

  // The arrow keys walk from bulb to bulb. Enter presses, and Escape goes back (game.js does that).
  addEventListener("keydown", event => {
    if (typeof scene === "undefined") return;      // the files are still coming. Then there is no scene yet
    const way = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.code];
    if (scene !== "lights" || !way || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (tooFast()) return;                                 // you still hold the arrow from the little level
    useTouch(false);
    tell();
    moveRing(way);
  }, true);

  // Another open tab turned on a bulb, or woke somebody up? saves.js heard it already. Here we write the words again.
  addEventListener("storage", event => { if (event.key === "brinco-lights" && typeof scene !== "undefined" && scene === "lights") tell(); });

  PLUG_PAGES.lights = drawPage;
  Object.assign(Lights, { open, drawStrings });

  // ==========================================================
  //  THE WAY HERE FROM MY ROOM
  //  The strings themselves are painted in home.js (drawStringLights).
  // ==========================================================

  // All three strings are one big button. It is the first one in the list.
  WALL_BUTTONS.unshift({ id: "homeLights", what: "lights", name: "My lights", there: () => hasCome("lights") && !afterHome && hasWall(), press() { Sound.play("select"); open(); } });

  // So many bulbs can shine with the lights you have, turned on or not.
  const stepsReached = () => LIGHT_STEPS.filter(step => Lights.count() >= step).length;

  // The strings come when you woke up enough people. Did you begin the Story? Then first the chapter where you get your mat.
  const stringsCome = () => stepsReached() > 0 && (Story.isFresh() || boxes.story.done.includes("handover"));

  // One new thing for each visit to My room (plugs.js). First the strings, and later every bulb that can shine.
  const MANY = 215;                                        // so many lights at the very first look up? Then you played for a long time already
  const manyWords = () => "So many people! " + (boxes.lights.lit.length ? "Look how bright we are!" : "Look up, three can shine!");      // bright is only true when a bulb is on
  ROOM_NEWS.push({ id: "lights", big: true, ready: stringsCome, words: "new lights!", picture: bulbOnButton, toast: "New in My room: lights you can turn on!",
    get hello() { return Lights.count() < MANY ? "You woke up so many people. Look up!" : manyWords(); } });
  for (let number = 2; number <= LIGHT_STEPS.length; number++) {
    ROOM_NEWS.push({ id: "light" + number, ready: () => hasCome("lights") && stepsReached() === number && Lights.sparks() > 0, words: "a new light!", picture: bulbOnButton, hello: "One more can shine. Look up!" });
  }

  // The small picture on the button "My room" of the first screen: a bulb on its string, and it shines.
  function bulbOnButton(b, wide, tall) {
    const x = wide / 2, y = tall * 0.6, r = wide * 0.34;
    b.beginPath();
    b.moveTo(0, tall * 0.1);
    b.quadraticCurveTo(x, tall * 0.2, wide, tall * 0.1);
    pen(b, INK, 5);
    b.stroke();
    b.beginPath();
    roundBox(b, x - r * 0.36, y - r * 1.42, r * 0.72, r * 0.6, 4);
    b.fillStyle = "#7b6884";
    b.fill();
    pen(b, INK, 5);
    b.stroke();
    b.beginPath();
    circle(b, x, y, r);
    b.fillStyle = "#ffd23f";
    b.fill();
    pen(b, INK, 6);
    b.stroke();
    shineOf(b, x, y, r);
  }

  // The strings just came. All the bulbs that can shine already came with them, so they are not news again.
  function meetOldBulbs() {
    const old = LIGHT_STEPS.map((step, i) => "light" + (i + 1)).slice(1, stepsReached()).filter(id => !hasCome(id));
    if (!old.length) return;
    boxes.story.seen.push(...old.map(id => "room:" + id));
    keepBox("story");
  }

  plugIn("wall", () => {
    if (roomNews.now && roomNews.now.id === "lights") meetOldBulbs();
    nameTheButton();
  });

  // For somebody who listens to the page: is there a bulb that can shine? After a hard chapter the room is quiet, and so is this button.
  function nameTheButton() {
    const button = document.getElementById("homeLights"), words = "My lights" + (Lights.sparks() > 0 && !isQuiet() ? ". A new one can shine." : "");
    if (button && button.getAttribute("aria-label") !== words) button.setAttribute("aria-label", words);
  }
})();
