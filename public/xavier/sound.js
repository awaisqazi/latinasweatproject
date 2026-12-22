// ============================================================
//  SOUND: all the music and noises in the game.
//  There are no sound files. The computer makes every sound
//  from scratch by wiggling the speaker very fast.
//
//  Part 1: the tunes        (the fun part, change these!)
//          and the places   (birds, wind, people chatting)
//  Part 2: volume numbers, and when each instrument joins in
//  Part 3: the sound effects
//  Part 4: the instruments
//  Part 5: the machine that plays it all
// ============================================================

(function () {
  "use strict";

  // ==========================================================
  //  PART 1: THE TUNES
  //
  //  How to read a tune:
  //    C5   play the note C in row 5 (bigger number = higher)
  //    F#5  a sharp note, a tiny step up from F5
  //    Bb4  a flat note, a tiny step down from B4
  //    -    rest: play nothing new on this step
  //    _    hold: keep the note before it going
  //
  //  The notes go up like this: C D E F G A B, then C again
  //  in the next row. So C5 is the note right after B4.
  //
  //  TRY IT: find the melody of "dusk" below. The first line is
  //      "B4  -   D5  G5  -   D5"
  //  Change G5 to B5, save, refresh, and listen for it!
  //  Keep the same number of steps in every line of a song.
  //
  //  Each instrument has its own list. A short list (like the
  //  drums) starts over and over until the song is done.
  //    melody   the tune you hum
  //    bass     the low notes
  //    chords   three notes at once (names are in CHORDS)
  //    drum     o = soft drum    t = wood tick
  //    shaker   x = quiet shake  X = louder shake
  //    sparkle  high extra notes, only every second time around
  //  Two more lists that a song can have if it wants them:
  //    claps    c = soft hand clap
  //    harmony  a second tune that plays along with the melody
  //
  //  speed is how many steps are played each minute.
  //  home is the note where the song feels happy and at rest.
  //  Some sound effects start there, so they fit the tune.
  //  volume (if you add it) makes one song softer: 0.5 is half.
  //  melodySound and harmonySound can be marimba, musicBox,
  //  kalimba, recorder, pluck or brass.
  //  chordSound can be strum, pad, pluck or brass.
  //  steady: true plays the whole band all the time, dark or light.
  // ==========================================================

  const SONGS = {

    // ---------- title screen: a slow, dreamy spin ----------
    title: {
      speed: 186,
      home: "F4",
      melodySound: "musicBox",
      chordSound: "strum",
      melody: [
        "C5 _  _  A4 C5 D5",
        "F5 _  _  _  D5 _",
        "D5 _  _  Bb4 D5 F5",
        "E5 _  _  _  -  -",
        "C5 _  _  A4 C5 D5",
        "G5 _  _  E5 C5 _",
        "F5 _  D5 _  Bb4 _",
        "C5 _  _  _  -  -",
        "A5 _  _  G5 F5 _",
        "F5 _  _  D5 F5 _",
        "A5 _  G5 _  F5 _",
        "G5 _  _  _  E5 -",
        "D5 _  _  F5 D5 Bb4",
        "E5 _  _  G5 E5 C5",
        "F5 _  _  _  C5 _",
        "G4 _  _  _  -  -"
      ],
      bass: [
        "F2 _  _  _  C3 _",
        "D3 _  _  _  A2 _",
        "Bb2 _ _  _  F2 _",
        "C3 _  _  _  G2 _",
        "F2 _  _  _  C3 _",
        "A2 _  _  _  E2 _",
        "Bb2 _ _  _  F2 _",
        "C3 _  Bb2 _ G2 _",
        "D3 _  _  _  A2 _",
        "Bb2 _ _  _  F2 _",
        "A2 _  _  _  C3 _",
        "C3 _  _  _  G2 _",
        "Bb2 _ _  _  D3 _",
        "C3 _  _  _  Bb2 _",
        "A2 _  _  _  F2 _",
        "C3 _  _  G2 C3 _"
      ],
      chords: [
        "- - F  - F  -",
        "- - Dm - Dm -",
        "- - Bb - Bb -",
        "- - C  - C  -",
        "- - F  - F  -",
        "- - Am - Am -",
        "- - Bb - Bb -",
        "- - C  - C7 -",
        "- - Dm - Dm -",
        "- - Bb - Bb -",
        "- - F  - F  -",
        "- - C  - C  -",
        "- - Bb - Bb -",
        "- - C7 - C7 -",
        "- - F  - F  -",
        "- - C7 - C7 -"
      ],
      sparkle: [
        "- - -  -  -  -",
        "- - A5 -  D6 -",
        "- - -  -  -  -",
        "- - G5 -  C6 -",
        "- - -  -  -  -",
        "- - -  -  E6 -",
        "- - -  -  -  -",
        "- - E5 G5 C6 -",
        "- - -  -  -  -",
        "- - -  -  D6 -",
        "- - -  -  -  -",
        "- - -  -  C6 -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - A5 C6 F6 -",
        "- - G5 Bb5 E6 -"
      ],
      drum:   ["o - - - - -", "o - - - t -"],
      shaker: ["- - x - x -"]
    },

    // ---------- level 1: sunset in the market, bouncy ----------
    // Count it like this: ONE two three FOUR five six
    dusk: {
      speed: 324,
      home: "G4",
      melodySound: "marimba",
      chordSound: "strum",
      melody: [
        "B4  -   D5  G5  -   D5",
        "E5  -   G5  B5  -   -",
        "A5  G5  E5  G5  -   E5",
        "F#5 -   D5  A4  -   -",
        "B4  -   D5  G5  -   D5",
        "F#5 -   B5  A5  -   F#5",
        "G5  E5  C5  E5  -   G5",
        "A5  -   -   F#5 -   -",
        "B5  -   G5  E5  -   G5",
        "C6  -   G5  E5  -   G5",
        "B5  -   G5  D5  -   G5",
        "A5  -   F#5 D5  -   -",
        "E5  F#5 G5  C6  -   G5",
        "F#5 G5  A5  D6  -   A5",
        "B5  -   G5  D5  -   B4",
        "G5  -   -   D5  C5  A4"
      ],
      bass: [
        "G2 -   -   D3 -   D3",
        "E2 -   B2  -  E3  -",
        "C3 -   -   G2 -   G2",
        "D3 -   A2  -  D3  -",
        "G2 -   -   D3 -   D3",
        "B2 -   F#2 -  B2  -",
        "C3 -   -   G2 -   G2",
        "D3 -   C3  -  A2  -",
        "E2 -   -   B2 -   B2",
        "C3 -   G2  -  C3  -",
        "G2 -   -   D3 -   D3",
        "D3 -   A2  -  F#2 -",
        "C3 -   -   G2 -   E3",
        "D3 -   -   A2 -   F#3",
        "G2 -   B2  -  D3  -",
        "G2 -   -   D3 -   F#2"
      ],
      chords: [
        "- G  G  - G  G",
        "- Em -  Em - Em",
        "- C  C  - C  C",
        "- D  -  D -  D",
        "- G  G  - G  G",
        "- Bm -  Bm - Bm",
        "- C  C  - C  C",
        "- D  -  D7 - D7",
        "- Em Em - Em Em",
        "- C  -  C -  C",
        "- G  G  - G  G",
        "- D  -  D7 - D7",
        "- C  C  - C  C",
        "- D  D  - D  D",
        "- G  -  G -  G",
        "- G  G  - D7 D7"
      ],
      sparkle: [
        "- -  -  - -   -",
        "- -  -  - E6  B5",
        "- -  -  - -   -",
        "- -  -  - F#5 A5",
        "- -  -  - -   -",
        "- -  -  - -   -",
        "- -  -  - -   -",
        "- -  -  - A5  D6",
        "- -  -  - -   -",
        "- -  -  - -   -",
        "- -  -  - -   -",
        "- -  -  - F#5 A5",
        "- -  -  - -   -",
        "- -  -  - -   -",
        "- -  -  - -   -",
        "- B5 D6 - -   -"
      ],
      drum:   ["o - - o - -", "o - - o - t"],
      shaker: ["X x x X x x"]
    },

    // ---------- level 2: canals at night, cool and quiet ----------
    night: {
      speed: 184,
      home: "C5",
      melodySound: "musicBox",
      chordSound: "pad",
      melody: [
        "E5 _ _  C5 _  B4 A4  _",
        "C5 _ _  _  A4 _  -   -",
        "D5 _ _  A4 _  F5 E5  _",
        "B4 _ _  _  _  -  -   -",
        "E5 _ _  C5 _  B4 C5  _",
        "A5 _ _  _  G5 _  E5  _",
        "F5 _ _  D5 _  E5 F5  _",
        "D5 _ _  _  _  -  B4  _",
        "G5 _ _  E5 _  D5 E5  _",
        "D5 _ _  B4 _  _  G4  _",
        "A4 _ C5 _  E5 _  _   _",
        "D5 _ _  B4 _  _  -   -",
        "F5 _ _  E5 _  D5 A4  _",
        "C5 _ _  _  A4 _  C5  _",
        "B4 _ _  D5 _  _  G#4 _",
        "A4 _ _  _  _  _  -   -"
      ],
      bass: [
        "A2 _ _ _ _   E2 A2 _",
        "F2 _ _ _ _   C3 F2 _",
        "D3 _ _ _ _   A2 D3 _",
        "E2 _ _ _ _   B2 E2 _",
        "A2 _ _ _ _   E2 A2 _",
        "F2 _ _ _ _   C3 F2 _",
        "D3 _ _ _ _   A2 D3 _",
        "G2 _ _ _ _   D3 B2 _",
        "C3 _ _ _ _   G2 C3 _",
        "B2 _ _ _ _   D3 G2 _",
        "F2 _ _ _ _   C3 F2 _",
        "E2 _ _ _ _   B2 E2 _",
        "D3 _ _ _ _   A2 D3 _",
        "F2 _ _ _ _   C3 F2 _",
        "E2 _ _ _ G#2 _  B2 _",
        "A2 _ _ _ E2  _  G2 _"
      ],
      chords: [
        "Am    _ _ _ _ _ _ _",
        "Fmaj7 _ _ _ _ _ _ _",
        "Dm7   _ _ _ _ _ _ _",
        "Em7   _ _ _ _ _ _ _",
        "Am    _ _ _ _ _ _ _",
        "Fmaj7 _ _ _ _ _ _ _",
        "Dm7   _ _ _ _ _ _ _",
        "G     _ _ _ _ _ _ _",
        "C     _ _ _ _ _ _ _",
        "G     _ _ _ _ _ _ _",
        "Fmaj7 _ _ _ _ _ _ _",
        "Em7   _ _ _ _ _ _ _",
        "Dm    _ _ _ _ _ _ _",
        "Fmaj7 _ _ _ _ _ _ _",
        "E     _ _ _ _ _ _ _",
        "Am    _ _ _ _ _ _ _"
      ],
      sparkle: [
        "- - - -  -  -  -  -",
        "- - - -  -  -  E5 A5",
        "- - - -  -  -  -  -",
        "- - - -  -  G5 B5 -",
        "- - - -  -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - G5 -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - -  -  -  G5 B5",
        "- - - -  -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - -  -  -  -  -",
        "- - - -  E5 A5 C6 -"
      ],
      drum:   ["o - - - - o - -", "o - - - t - - -"],
      shaker: ["- - x - - - x x"]
    },

    // ---------- level 3: sunrise and kites, hopeful and quick ----------
    dawn: {
      speed: 268,
      home: "D5",
      melodySound: "kalimba",
      chordSound: "strum",
      melody: [
        "A4  - D5  E5  F#5 - -   D5",
        "F#5 - E5  D5  A4  - -   -",
        "B4  - D5  E5  G5  - -   D5",
        "E5  - C#5 E5  A5  - -   -",
        "F#5 - D5  F#5 B5  - -   A5",
        "G5  - D5  G5  B5  - -   -",
        "G5  - F#5 E5  B4  - E5  -",
        "C#5 - -   E5  A4  - -   -",
        "B5  - A5  G5  D5  - G5  -",
        "C#6 - B5  A5  E5  - A5  -",
        "A5  - -   F#5 C#5 - F#5 -",
        "D5  - F#5 -   B5  - -   -",
        "G5  - E5  G5  B5  - G5  -",
        "A5  - C#6 A5  E5  - -   A5",
        "D6  - -   A5  F#5 - D5  -",
        "E5  - F#5 E5  A4  - -   -"
      ],
      bass: [
        "D3  - D3  -  A2  - D3  -",
        "D3  - D3  -  A2  - F#2 -",
        "G2  - G2  -  D3  - G2  -",
        "A2  - A2  -  E3  - A2  -",
        "B2  - B2  -  F#2 - B2  -",
        "G2  - G2  -  D3  - G2  -",
        "E2  - E2  -  B2  - E3  -",
        "A2  - A2  -  E3  - C#3 -",
        "G2  - G2  -  D3  - B2  -",
        "A2  - A2  -  E3  - C#3 -",
        "F#2 - F#2 -  C#3 - F#2 -",
        "B2  - B2  -  F#2 - B2  -",
        "E2  - E2  -  B2  - E3  -",
        "A2  - A2  -  E3  - A2  -",
        "D3  - D3  -  A2  - F#2 -",
        "A2  - -   E3 A2  - C#3 -"
      ],
      chords: [
        "- - D   - - D   D   -",
        "- - D   - - D   D   -",
        "- - G   - - G   G   -",
        "- - A   - - A   A   -",
        "- - Bm  - - Bm  Bm  -",
        "- - G   - - G   G   -",
        "- - Em  - - Em  Em  -",
        "- - A   - - A   A   -",
        "- - G   - - G   G   -",
        "- - A   - - A   A   -",
        "- - F#m - - F#m F#m -",
        "- - Bm  - - Bm  Bm  -",
        "- - Em  - - Em  Em  -",
        "- - A   - - A   A   -",
        "- - D   - - D   D   -",
        "- - A   - - A7  A7  -"
      ],
      sparkle: [
        "- - - - - -   -   -",
        "- - - - - F#5 A5  D6",
        "- - - - - -   -   -",
        "- - - - - -   C#6 E6",
        "- - - - - -   -   -",
        "- - - - - -   D6  -",
        "- - - - - -   -   -",
        "- - - - - C#5 E5  A5",
        "- - - - - -   -   -",
        "- - - - - -   -   -",
        "- - - - - -   -   -",
        "- - - - - -   F#5 D6",
        "- - - - - -   -   -",
        "- - - - - -   -   -",
        "- - - - - -   -   -",
        "- - - - - E5  A5  C#6"
      ],
      drum:   ["o - - - o - - -", "o - - o o - t -"],
      shaker: ["x x X x x x X x"]
    },

    // ---------- drawing table: cozy, curious and slow ----------
    draw: {
      speed: 158,
      home: "G4",
      volume: 0.75,
      melodySound: "marimba",
      chordSound: "pad",
      melody: [
        "D5  - -   B4 -  - A4  -",
        "B4  _ _   _  -  - -   -",
        "C5  - -   A4 -  - E5  -",
        "D5  _ _   _  -  - -   -",
        "G5  - -   E5 -  - D5  -",
        "E5  - B4  _  _  - -   -",
        "A4  - C5  -  E5 - G5  -",
        "F#5 _ _   _  -  - D5  -",
        "E5  - -   G5 -  - B5  -",
        "A5  - F#5 _  _  - -   -",
        "G5  - -   D5 -  - B4  -",
        "C#5 _ _   _  E5 - -   -",
        "E5  - D5  -  B4 - G4  -",
        "A4  - -   D5 -  - F#5 -",
        "G5  - D5  _  _  - B4  -",
        "A4  _ _   _  -  - -   -"
      ],
      bass: [
        "G2 _ _ _ D3  _ _ _",
        "C3 _ _ _ G2  _ _ _",
        "A2 _ _ _ E3  _ _ _",
        "D3 _ _ _ A2  _ _ _",
        "E3 _ _ _ B2  _ _ _",
        "C3 _ _ _ G2  _ _ _",
        "A2 _ _ _ C3  _ _ _",
        "D3 _ _ _ A2  _ _ _",
        "C3 _ _ _ E3  _ _ _",
        "B2 _ _ _ F#2 _ _ _",
        "E2 _ _ _ B2  _ _ _",
        "A2 _ _ _ E3  _ _ _",
        "C3 _ _ _ G2  _ _ _",
        "D3 _ _ _ A2  _ _ _",
        "G2 _ _ _ D3  _ _ _",
        "D3 _ _ _ F#2 _ _ _"
      ],
      chords: [
        "G     _ _ _ _ _ _ _",
        "Cmaj7 _ _ _ _ _ _ _",
        "Am7   _ _ _ _ _ _ _",
        "D     _ _ _ _ _ _ _",
        "Em7   _ _ _ _ _ _ _",
        "Cmaj7 _ _ _ _ _ _ _",
        "Am7   _ _ _ _ _ _ _",
        "D7    _ _ _ _ _ _ _",
        "Cmaj7 _ _ _ _ _ _ _",
        "Bm    _ _ _ _ _ _ _",
        "Em7   _ _ _ _ _ _ _",
        "A7    _ _ _ _ _ _ _",
        "Cmaj7 _ _ _ _ _ _ _",
        "D     _ _ _ _ _ _ _",
        "G     _ _ _ _ _ _ _",
        "D7    _ _ _ _ _ _ _"
      ],
      sparkle: [
        "- - - - -   -   -   -",
        "- - - - -   G5  B5  -",
        "- - - - -   -   -   -",
        "- - - - -   F#5 A5  -",
        "- - - - -   -   -   -",
        "- - - - -   G5  -   -",
        "- - - - -   -   -   -",
        "- - - - -   -   -   -",
        "- - - - -   -   -   -",
        "- - - - -   -   D6  -",
        "- - - - -   -   -   -",
        "- - - - -   A5  C#6 -",
        "- - - - -   -   -   -",
        "- - - - -   -   -   -",
        "- - - - -   -   -   -",
        "- - - - F#5 A5  D6  -"
      ],
      drum: ["o - - - - - t -", "- - - - o - - -"],
      shaker: ["- - x - - - x -"]
    },

    // ---------- Pop-Up en La Villita: a hopeful morning ----------
    // This tune comes back, bigger, in "muralpark".
    villita: {
      speed: 196,
      home: "C5",
      melodySound: "marimba",
      chordSound: "strum",
      melody: [
        "G4 - -  C5 -  - E5 -",
        "D5 - -  B4 -  - G4 -",
        "A4 - C5 -  F5 - E5 -",
        "D5 _ _  _  -  - G4 A4",
        "C5 - -  E5 -  - A5 -",
        "G5 - -  E5 -  - B4 -",
        "C5 - F5 -  A5 - G5 -",
        "G5 - D5 _  _  - -  -",
        "A5 - -  G5 F5 - C5 -",
        "B5 - -  A5 G5 - D5 -",
        "G5 - E5 -  B5 - G5 -",
        "A5 _ _  _  E5 - -  -",
        "F5 - -  E5 D5 - A4 -",
        "C5 - D5 -  F5 - A5 -",
        "G5 - -  E5 -  - C5 -",
        "D5 _ _  -  G4 - -  -"
      ],
      bass: [
        "C3 - - G2 -  - C3 -",
        "B2 - - G2 -  - B2 -",
        "A2 - - F2 -  - A2 -",
        "G2 - - D3 -  - B2 -",
        "A2 - - E3 -  - A2 -",
        "E2 - - B2 -  - E3 -",
        "F2 - - C3 -  - F2 -",
        "G2 - - D3 -  - G2 -",
        "F2 - - C3 -  - A2 -",
        "G2 - - D3 -  - B2 -",
        "E2 - - B2 -  - E3 -",
        "A2 - - E3 -  - C3 -",
        "D3 - - A2 -  - D3 -",
        "F2 - - A2 -  - C3 -",
        "C3 - - G2 -  - E2 -",
        "G2 - - -  B2 - D3 -"
      ],
      chords: [
        "- - C  - - C  - -",
        "- - G  - - G  - -",
        "- - F  - - F  - -",
        "- - G  - - G  - -",
        "- - Am - - Am - -",
        "- - Em - - Em - -",
        "- - F  - - F  - -",
        "- - G  - - G  - -",
        "- - F  - - F  - -",
        "- - G  - - G  - -",
        "- - Em - - Em - -",
        "- - Am - - Am - -",
        "- - Dm - - Dm - -",
        "- - F  - - F  - -",
        "- - C  - - C  - -",
        "- - G  - - G  - -"
      ],
      sparkle: [
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - G5 B5 -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  B5 D6 -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  A5 C6 E6",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  G5 B5 -"
      ],
      drum: ["o - - - o - - -"],
      claps: [
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - c c -"
      ],
      shaker: ["x - x - x - x x"]
    },

    // ---------- pop-ups in the parks: recess! ----------
    parks: {
      speed: 300,
      home: "F4",
      melodySound: "recorder",
      chordSound: "pluck",
      melody: [
        "C5  -  F5  -   A5  F5 G5  -",
        "E5  -  G5  -   C5  -  -   -",
        "C5  -  F5  -   A5  F5 C6  -",
        "Bb5 -  D5  -   F5  -  -   -",
        "D6  -  C6  A5  F5  -  A5  -",
        "Bb5 -  A5  F5  D5  -  F5  -",
        "G5  A5 Bb5 -   G5  -  D5  -",
        "E5  -  G5  -   C6  _  -   -",
        "A5  -  -   A5  C6  -  A5  -",
        "G5  -  -   G5  Bb5 -  G5  -",
        "F5  -  -   F5  A5  -  F5  -",
        "E5  F5 G5  -   C5  _  -   -",
        "D5  -  F5  Bb5 D6  -  Bb5 -",
        "C6  -  A5  F5  C5  -  F5  -",
        "E5  G5 Bb5 -   G5  -  E5  -",
        "F5  _  -   C5  F5  _  -   -"
      ],
      bass: [
        "F2  - C3 - F2  - C3 -",
        "C3  - G2 - C3  - G2 -",
        "F2  - C3 - F2  - A2 -",
        "Bb2 - F2 - Bb2 - F2 -",
        "D3  - A2 - D3  - A2 -",
        "Bb2 - F2 - Bb2 - D3 -",
        "G2  - D3 - G2  - D3 -",
        "C3  - G2 - C3  - E3 -",
        "F2  - C3 - F2  - C3 -",
        "E2  - C3 - E2  - G2 -",
        "D3  - A2 - D3  - A2 -",
        "C3  - G2 - C3  - G2 -",
        "Bb2 - F2 - Bb2 - D3 -",
        "A2  - F2 - A2  - C3 -",
        "C3  - G2 - Bb2 - G2 -",
        "F2  - C3 - F2  - -  -"
      ],
      chords: [
        "- F  - F  - F  F  -",
        "- C  - C  - C  C  -",
        "- F  - F  - F  F  -",
        "- Bb - Bb - Bb Bb -",
        "- Dm - Dm - Dm Dm -",
        "- Bb - Bb - Bb Bb -",
        "- Gm - Gm - Gm Gm -",
        "- C  - C  - C  C  -",
        "- F  - F  - F  F  -",
        "- C7 - C7 - C7 C7 -",
        "- Dm - Dm - Dm Dm -",
        "- C  - C  - C  C  -",
        "- Bb - Bb - Bb Bb -",
        "- F  - F  - F  F  -",
        "- C7 - C7 - C7 C7 -",
        "- F  - F  - F  F  -"
      ],
      sparkle: [
        "- - - - - -  -  -",
        "- - - - - -  G5 C6",
        "- - - - - -  -  -",
        "- - - - - -  D6 F6",
        "- - - - - -  -  -",
        "- - - - - -  -  -",
        "- - - - - -  -  -",
        "- - - - - -  E6 G6",
        "- - - - - -  -  -",
        "- - - - - -  -  -",
        "- - - - - -  -  -",
        "- - - - - -  E6 C6",
        "- - - - - -  -  -",
        "- - - - - -  -  -",
        "- - - - - -  -  -",
        "- - - - - A5 C6 F6"
      ],
      drum: ["o - - - o - - -", "o - - - o - t t"],
      claps: ["- - - - - - - -", "- - - - - - c c"],
      shaker: ["x - X - x - X -"]
    },

    // ---------- Morgan Street Studio: soft thumb piano, slow cumbia beat ----------
    // The shaker goes: LONG short short, LONG short short.
    studio: {
      speed: 172,
      home: "F4",
      melodySound: "kalimba",
      chordSound: "strum",
      melody: [
        "A4  - D5  -  F5  - E5  D5",
        "D5  - Bb4 -  G4  _ -   -",
        "G4  - C5  -  E5  - D5  C5",
        "C5  - A4  _  _   - -   -",
        "Bb4 - D5  -  F5  - G5  F5",
        "F5  - C5  -  A4  _ -   -",
        "Bb4 - A4  -  G4  - D5  -",
        "C#5 _ _   -  E5  _ -   -",
        "F5  - F5  E5 D5  - A4  -",
        "E5  - E5  D5 C5  - G4  -",
        "D5  - D5  C5 Bb4 - F4  -",
        "A4  - C5  -  F5  _ _   -",
        "G5  - F5  -  D5  - Bb4 -",
        "E5  - G5  -  E5  - C5  -",
        "A4  - C5  -  C#5 - E5  -",
        "D5  _ _   _  -   - -   -"
      ],
      bass: [
        "D3  _ _ - A2 - D3  -",
        "G2  _ _ - D3 - Bb2 -",
        "C3  _ _ - G2 - C3  -",
        "F2  _ _ - C3 - A2  -",
        "Bb2 _ _ - F2 - Bb2 -",
        "F2  _ _ - C3 - F2  -",
        "G2  _ _ - D3 - G2  -",
        "A2  _ _ - E3 - C#3 -",
        "D3  _ _ - A2 - D3  -",
        "C3  _ _ - G2 - C3  -",
        "Bb2 _ _ - F2 - D3  -",
        "F2  _ _ - C3 - A2  -",
        "G2  _ _ - D3 - G2  -",
        "C3  _ _ - G2 - E3  -",
        "F2  _ _ - A2 - C#3 -",
        "D3  _ _ - A2 - D3  -"
      ],
      chords: [
        "- - Dm - - - Dm -",
        "- - Gm - - - Gm -",
        "- - C  - - - C  -",
        "- - F  - - - F  -",
        "- - Bb - - - Bb -",
        "- - F  - - - F  -",
        "- - Gm - - - Gm -",
        "- - A7 - - - A7 -",
        "- - Dm - - - Dm -",
        "- - C  - - - C  -",
        "- - Bb - - - Bb -",
        "- - F  - - - F  -",
        "- - Gm - - - Gm -",
        "- - C  - - - C  -",
        "- - F  - - - A7 -",
        "- - Dm - - - Dm -"
      ],
      sparkle: [
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  F5 A5 C6",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  G5 A5",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  A5 C6",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - A5 D6 F6 -"
      ],
      drum: ["o - - - o - t -", "o - - - o - t t"],
      shaker: ["X - x x X - x x"]
    },

    // ---------- Graduation Night: a candle lullaby that learns to dance ----------
    // The first half is only a thumb piano and soft clouds of chords.
    // Then the drum, the wooden bars and the claps join in, one by one.
    graduation: {
      speed: 200,
      home: "G4",
      melodySound: "kalimba",
      harmonySound: "marimba",
      chordSound: "pad",
      melody: [
        "B4  _ D5  _   G5  _ F#5 D5",
        "E5  _ _   _   -   - B4  D5",
        "C5  _ E5  _   A5  _ G5  E5",
        "F#5 _ _   _   D5  _ -   -",
        "B4  _ D5  _   B5  _ A5  G5",
        "F#5 _ _   D5  B4  _ -   -",
        "C5  _ B4  C5  E5  _ G5  _",
        "A5  _ _   _   F#5 _ D5  -",
        "G5  - E5  G5  -   A5 G5 -",
        "F#5 - D5  A5  -   F#5 D5 -",
        "D5  - F#5 B5  -   A5 F#5 -",
        "B5  _ _   G5  E5  _ -   -",
        "C6  - A5  C6  -   A5 E5 -",
        "A5  - F#5 D5  -   E5 F#5 A5",
        "G5  _ D5  _   B5  _ A5  F#5",
        "G5  _ _   _   -   - -   -"
      ],
      harmony: [
        "- -   -   -   -  - -   -",
        "- -   -   -   -  - -   -",
        "- -   -   -   -  - -   -",
        "- -   -   -   -  - -   -",
        "- -   -   G4  -  - B4  -",
        "- -   -   F#4 -  - F#4 -",
        "- -   -   G4  -  - C5  -",
        "- -   -   A4  -  - A4  F#4",
        "- E4  G4  -   C5 - G4  -",
        "- F#4 A4  -   D5 - A4  -",
        "- D4  F#4 -   B4 - F#4 -",
        "- E4  G4  -   B4 - G4  B4",
        "- E4  A4  -   C5 - A4  -",
        "- F#4 A4  -   D5 - A4  -",
        "- D4  G4  -   B4 - D5  -",
        "- -   B4  D5  G5 - -   -"
      ],
      bass: [
        "G2 _ _ _  D3  _ _   _",
        "E2 _ _ _  B2  _ _   _",
        "A2 _ _ _  E3  _ _   _",
        "D3 _ _ _  A2  _ _   _",
        "G2 _ _ _  D3  _ _   _",
        "B2 _ _ _  F#2 _ _   _",
        "C3 _ _ _  G2  _ _   _",
        "D3 _ _ _  A2  _ F#2 _",
        "C3 - - C3 G2  - C3  -",
        "D3 - - D3 A2  - D3  -",
        "B2 - - B2 F#2 - B2  -",
        "E3 - - E3 B2  - E3  -",
        "A2 - - A2 E3  - A2  -",
        "D3 - - D3 A2  - F#2 -",
        "G2 - - G2 D3  - B2  -",
        "G2 _ _ _  D3  _ -   -"
      ],
      chords: [
        "G  _ _ _ _ _ _  _",
        "Em _ _ _ _ _ _  _",
        "Am _ _ _ _ _ _  _",
        "D  _ _ _ _ _ _  _",
        "G  _ _ _ _ _ _  _",
        "Bm _ _ _ _ _ _  _",
        "C  _ _ _ _ _ _  _",
        "D  _ _ _ _ _ _  _",
        "C  _ _ _ C _ _  _",
        "D  _ _ _ D _ _  _",
        "Bm _ _ _ Bm _ _ _",
        "Em _ _ _ Em _ _ _",
        "Am _ _ _ Am _ _ _",
        "D  _ _ _ D7 _ _ _",
        "G  _ _ _ D7 _ _ _",
        "G  _ _ _ _ _ _  -"
      ],
      sparkle: [
        "- - -  -  -   -  -   -",
        "- - G5 B5 E6  -  -   -",
        "- - -  -  -   -  -   -",
        "- - -  -  -   -  A5  D6",
        "- - -  -  -   -  -   -",
        "- - -  -  -   B5 D6  -",
        "- - -  -  -   -  -   -",
        "- - -  -  -   -  -   D6",
        "- - -  -  -   -  -   -",
        "- - -  -  -   -  -   -",
        "- - -  -  -   -  -   -",
        "- - -  -  -   G5 B5  E6",
        "- - -  -  -   -  -   -",
        "- - -  -  -   -  -   -",
        "- - -  -  -   -  -   -",
        "- - -  B5 D6  G6 -   -"
      ],
      drum: [
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "o - - - - - - -",
        "o - - - - - - -",
        "o - - - o - - -",
        "o - - - o - t t",
        "o - t - o - - t",
        "o - t - o - - t",
        "o - t - o - - t",
        "o - t - o - t t",
        "o - t - o - - t",
        "o - t - o - - t",
        "o - t - o - t t",
        "o - - - o - - -"
      ],
      claps: [
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - - - c -",
        "- - - - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - c c c c"
      ],
      shaker: [
        "- - - - - - - -",
        "- - - - - - - -",
        "- - - - x - - -",
        "- - - - x - x -",
        "x - - - x - - -",
        "x - - - x - - -",
        "x - x - x - x -",
        "x - x - x - x x",
        "x x X - x x X -",
        "x x X - x x X -",
        "x x X - x x X -",
        "x x X - x x X x",
        "x x X - x x X -",
        "x x X - x x X -",
        "x x X - x x X x",
        "x - X - - - - -"
      ]
    },

    // ---------- Sweat Fest: fast and bright, everybody dance ----------
    sweatfest: {
      speed: 304,
      home: "A4",
      melodySound: "brass",
      chordSound: "brass",
      melody: [
        "E5  -  C#5 E5  -   A5  _   -",
        "-   -  E5  F#5 A5  -   F#5 -",
        "F#5 -  D5  F#5 -   B5  _   -",
        "-   -  G#5 B5  G#5 -   E5  -",
        "C#6 -  A5  C#6 -   F#5 _   -",
        "-   -  F#5 A5  D6  -   A5  -",
        "B5  -  F#5 B5  -   D6  _   -",
        "C#6 -  B5  -   G#5 _   -   -",
        "D6  -  D6  -   A5  F#5 -   A5",
        "C#6 -  C#6 -   A5  E5  -   A5",
        "B5  -  B5  -   F#5 D5  -   F#5",
        "G#5 B5 -   G#5 E5  _   -   -",
        "F#5 -  A5  D6  -   A5  -   F#5",
        "E5  -  A5  C#6 -   A5  -   E5",
        "G#5 -  B5  D6  -   B5  -   G#5",
        "A5  -  A5  -   -   E5  A5  -"
      ],
      bass: [
        "A2  - A2  E3  -  A2  C#3 -",
        "A2  - A2  E3  -  A2  E3  -",
        "D3  - D3  A2  -  D3  F#3 -",
        "E3  - E3  B2  -  E3  G#2 -",
        "F#2 - F#2 C#3 -  F#2 A2  -",
        "D3  - D3  A2  -  D3  F#2 -",
        "B2  - B2  F#2 -  B2  D3  -",
        "E2  - E2  B2  -  E3  G#2 -",
        "D3  - D3  A2  -  D3  F#3 -",
        "A2  - A2  E3  -  A2  C#3 -",
        "B2  - B2  F#2 -  B2  D3  -",
        "E3  - E3  B2  -  G#2 B2  -",
        "D3  - D3  A2  -  D3  F#3 -",
        "C#3 - C#3 A2  -  E3  C#3 -",
        "B2  - B2  E2  -  G#2 B2  -",
        "A2  - E3  -   A2 -   -   -"
      ],
      chords: [
        "A   - - A   - - A   -",
        "-   A - A   - - A   -",
        "D   - - D   - - D   -",
        "-   E - E   - - E   -",
        "F#m - - F#m - - F#m -",
        "-   D - D   - - D   -",
        "Bm  - - Bm  - - Bm  -",
        "-   E - E   - - E   -",
        "D   - - D   - - D   -",
        "-   A - A   - - A   -",
        "Bm  - - Bm  - - Bm  -",
        "-   E - E   - - E   -",
        "D   - - D   - - D   -",
        "-   A - A   - - A   -",
        "E   - - E   - - E   -",
        "-   A - A   - - A   -"
      ],
      sparkle: [
        "-  -   -   -  -  - -  -",
        "A5 C#6 -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "B5 E6  -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "A5 D6  -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "-  -   -   -  -  - B5 E6",
        "-  -   -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "-  -   -   -  -  - B5 E6",
        "-  -   -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "-  -   -   -  -  - -  -",
        "-  -   C#6 E6 A6 - -  -"
      ],
      drum: ["o - o - o - o -"],
      claps: [
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - c c c"
      ],
      shaker: ["x X x X x X x X"]
    },

    // ---------- Gala Night: a brass band in its best clothes ----------
    // The bass walks, the horns bow and turn. Listen for the horns that
    // answer each other in the middle: "ta-ta, ta, ta-ta!"
    gala: {
      speed: 232,
      home: "Bb4",
      melodySound: "brass",
      harmonySound: "marimba",
      chordSound: "pluck",
      melody: [
        "G4  _ _   A4  Bb4 _ D5  _",
        "C5  _ _   Bb4 A4  _ -   -",
        "Bb4 _ _   C5  D5  _ G5  _",
        "F5  _ _   D5  C5  _ -   -",
        "D5  _ F5  _   Bb5 _ A5  G5",
        "A5  _ F5  _   C5  _ -   -",
        "G5  _ _   F5  D5  _ Bb4 _",
        "A4  _ C5  _   F#5 _ _   -",
        "-   D5 D5 -   F5  - D5  F5",
        "A5  -  F5 -   C5  _ -   -",
        "-   E5 E5 -   G5  - E5  G5",
        "C6  -  A5 -   F5  _ -   -",
        "Bb5 _ _   A5  G5  _ D5  _",
        "A5  _ _   G5  F5  _ D5  _",
        "F#5 - A5  -   C6  - A5  F#5",
        "G5  _ _   _   -   - D4  F#4"
      ],
      harmony: [
        "-  -  D4 -  -  -  G4 -",
        "-  -  F#4 - -  C5 A4 F#4",
        "-  -  G4 -  -  -  Bb4 -",
        "-  -  A4 -  -  A4 C5 A4",
        "-  -  Bb4 - -  -  D5 -",
        "-  -  A4 -  -  A4 C5 F5",
        "-  -  Bb4 - -  -  G4 -",
        "-  -  F#4 - -  -  C5 -",
        "Bb4 - -  D5 -  Bb4 -  -",
        "-  -  -  -  -  C5 F5 A5",
        "C5 -  -  E5 -  C5 -  -",
        "-  -  -  -  -  A4 C5 F5",
        "-  -  D5 -  -  -  Bb4 -",
        "-  -  D5 -  -  -  A4 -",
        "-  -  C5 -  -  -  D5 -",
        "-  -  Bb4 D5 G5 - -  -"
      ],
      bass: [
        "G2  _ - G2  D3 - Bb2 -",
        "A2  _ - A2  D3 - F#2 -",
        "G2  _ - G2  D3 - Bb2 -",
        "F2  _ - F2  C3 - A2  -",
        "Bb2 _ - Bb2 F2 - D3  -",
        "F2  _ - F2  C3 - A2  -",
        "G2  _ - G2  D3 - G2  -",
        "D3  _ - D3  A2 - C3  -",
        "Bb2 _ - Bb2 D3 - F3  -",
        "F3  _ - F3  C3 - A2  -",
        "C3  _ - C3  E3 - G3  -",
        "F3  _ - F3  C3 - A2  -",
        "G2  _ - G2  Bb2 - G2 -",
        "D3  _ - D3  A2 - F2  -",
        "D3  _ - C3  A2 - F#2 -",
        "G2  _ - D3  G2 - -   -"
      ],
      chords: [
        "- - Gm - - - Gm Gm",
        "- - D7 - - - D7 D7",
        "- - Gm - - - Gm Gm",
        "- - F  - - - F  F",
        "- - Bb - - - Bb Bb",
        "- - F  - - - F  F",
        "- - Gm - - - Gm Gm",
        "- - D7 - - - D7 D7",
        "- - Bb - - - Bb Bb",
        "- - F  - - - F  F",
        "- - C7 - - - C7 C7",
        "- - F  - - - F  F",
        "- - Gm - - - Gm Gm",
        "- - Dm - - - Dm Dm",
        "- - D7 - - - D7 D7",
        "- - Gm - Gm - -  -"
      ],
      sparkle: [
        "- - - - -  -  -  -",
        "- - - - -  -  A5 D6",
        "- - - - -  -  -  -",
        "- - - - -  -  F5 A5",
        "- - - - -  -  -  -",
        "- - - - -  -  A5 C6",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  C6 F6",
        "- - - - -  -  -  -",
        "- - - - -  -  A5 C6",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - -  -  -  -",
        "- - - - G5 Bb5 D6 -"
      ],
      drum: ["o - - t o - t -", "o - - t o - t t"],
      shaker: ["x - X x x - X x"]
    },

    // ---------- pop-ups again: a warm, slightly sad waltz ----------
    // Count ONE two THREE four FIVE six. Listen for the sunny end!
    popups: {
      speed: 236,
      home: "G4",
      melodySound: "pluck",
      chordSound: "pluck",
      melody: [
        "E5  _ B4  _  G4  _",
        "A4  _ _   B4 C5  _",
        "D5  _ A4  _  F#4 _",
        "G4  _ _   A4 B4  _",
        "C5  _ _   D5 E5  _",
        "E5  _ C5  _  A4  _",
        "B4  _ D#5 _  F#5 _",
        "F#5 _ _   _  B4  _",
        "G5  _ F#5 _  E5  _",
        "E5  _ _   C5 A4  _",
        "F#5 _ E5  _  D5  _",
        "D5  _ _   B4 G4  _",
        "C5  _ E5  _  G5  _",
        "F#5 _ D#5 _  B4  _",
        "G#4 _ B4  _  E5  _",
        "G#5 _ _   _  -   -"
      ],
      bass: [
        "E2  _ _ _ -   -",
        "A2  _ _ _ -   -",
        "D3  _ _ _ -   -",
        "G2  _ _ _ -   -",
        "C3  _ _ _ -   -",
        "A2  _ _ _ -   -",
        "B2  _ _ _ -   -",
        "F#2 _ _ _ B2  _",
        "E3  _ _ _ -   -",
        "A2  _ _ _ -   -",
        "D3  _ _ _ -   -",
        "G2  _ _ _ -   -",
        "C3  _ _ _ -   -",
        "B2  _ _ _ F#2 _",
        "E2  _ _ _ B2  _",
        "E3  _ _ _ B2  _"
      ],
      chords: [
        "- - Em - Em -",
        "- - Am - Am -",
        "- - D  - D  -",
        "- - G  - G  -",
        "- - C  - C  -",
        "- - Am - Am -",
        "- - B7 - B7 -",
        "- - B7 - B7 -",
        "- - Em - Em -",
        "- - Am - Am -",
        "- - D  - D  -",
        "- - G  - G  -",
        "- - C  - C  -",
        "- - B7 - B7 -",
        "- - E  - E  -",
        "- - E  - E  -"
      ],
      sparkle: [
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   D5  G5",
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   D#5 F#5",
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   B5  D6",
        "- - -  -   -   -",
        "- - -  -   -   -",
        "- - -  -   G#5 B5",
        "- - B5 G#5 E6  -"
      ],
      drum: ["o - - - - -", "o - - - t -"],
      shaker: ["- - x - x -"]
    },

    // ---------- studio story 8: a tender waltz for the people we remember ----------
    // Count it like this: ONE and two and three and. The second half opens up,
    // and a second horn joins the first one, like a small village band.
    ddlm: {
      speed: 204,
      home: "C5",
      melodySound: "brass",
      harmonySound: "brass",
      chordSound: "pluck",
      melody: [
        "E5  _ _   D5 C5 _",
        "C#5 _ E5  _  G5 _",
        "F5  _ _   E5 D5 _",
        "D5  _ _   _  B4 _",
        "C5  _ A4  _  C5 _",
        "E5  _ _   _  G4 _",
        "F#5 _ E5  _  D5 _",
        "G5  _ _   _  A5 B5",
        "C6  _ _   A5 F5 _",
        "G5  _ _   E5 G5 _",
        "B5  _ G#5 _  E5 _",
        "A5  _ _   B5 C6 _",
        "D6  _ _   C6 A5 _",
        "G5  _ E5  _  C5 _",
        "D5  _ F5  _  B4 _",
        "C5  _ _   _  -  -"
      ],
      harmony: [
        "-   - -   -  -  -",
        "-   - -   -  -  -",
        "-   - -   -  -  -",
        "-   - B4  _  G4 _",
        "-   - -   -  -  -",
        "-   - C5  _  E4 _",
        "-   - -   -  -  -",
        "B4  _ _   _  C5 D5",
        "A5  _ _   F5 C5 _",
        "E5  _ _   C5 E5 _",
        "G#5 _ E5  _  B4 _",
        "C5  _ _   D5 E5 _",
        "F5  _ _   E5 F5 _",
        "E5  _ C5  _  G4 _",
        "B4  _ D5  _  G4 _",
        "E4  _ _   _  -  -"
      ],
      bass: [
        "C3  _ _ _ G2  _",
        "A2  _ _ _ C#3 _",
        "D3  _ _ _ A2  _",
        "G2  _ _ _ D3  _",
        "F2  _ _ _ C3  _",
        "C3  _ _ _ G2  _",
        "D3  _ _ _ A2  _",
        "G2  _ _ _ B2  _",
        "F2  _ _ _ C3  _",
        "E3  _ _ _ C3  _",
        "E2  _ _ _ B2  _",
        "A2  _ _ _ E3  _",
        "D3  _ _ _ F2  _",
        "G2  _ _ _ C3  _",
        "G2  _ _ _ D3  _",
        "C3  _ _ _ G2  _"
      ],
      chords: [
        "- - C  - C  -",
        "- - A7 - A7 -",
        "- - Dm - Dm -",
        "- - G  - G  -",
        "- - F  - F  -",
        "- - C  - C  -",
        "- - D7 - D7 -",
        "- - G  - G  -",
        "- - F  - F  F",
        "- - C  - C  C",
        "- - E  - E  E",
        "- - Am - Am Am",
        "- - Dm - Dm Dm",
        "- - C  - C  C",
        "- - G  - G  G",
        "- - C  - C  -"
      ],
      sparkle: [
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - G5 -  B5 -",
        "- - -  -  -  -",
        "- - G5 -  C6 -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - C6 -  E6 -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - -  -  -  -",
        "- - E5 G5 C6 E6"
      ],
      drum:   ["o - - - - -", "o - - - - -", "o - - - - -", "o - t - t -"],
      shaker: ["- - x - x -"]
    },

    // ---------- Mural Park: the "villita" tune comes back with the whole band ----------
    // Every note moved up one step, plus horns, claps and a big ending.
    muralpark: {
      speed: 212,
      home: "D5",
      melodySound: "brass",
      harmonySound: "marimba",
      chordSound: "strum",
      melody: [
        "A4  _ _   D5  _   _ F#5 _",
        "E5  _ _   C#5 _   _ A4  _",
        "B4  _ D5  _   G5  _ F#5 _",
        "E5  _ _   _   _   - A4  B4",
        "D5  _ _   F#5 _   _ B5  _",
        "A5  _ _   F#5 _   _ C#5 _",
        "D5  _ G5  _   B5  _ A5  _",
        "A5  _ E5  _   _   _ -   -",
        "B5  _ _   A5  G5  _ D5  _",
        "C#6 _ _   B5  A5  _ E5  _",
        "A5  _ F#5 _   C#6 _ A5  _",
        "B5  _ _   _   F#5 _ _   -",
        "G5  _ _   F#5 E5  _ B4  _",
        "D5  _ E5  _   G5  _ B5  _",
        "A5  _ _   B5  _   _ C#6 _",
        "D6  _ _   _   _   - -   -"
      ],
      harmony: [
        "- F#4 A4  -   A4  F#4 -  A4",
        "- A4  C#5 -   C#5 A4  -  C#5",
        "- G4  -   B4  -   B4  -  D5",
        "- -   C#5 E5  A5  -   -  -",
        "- B4  D5  -   D5  B4  -  D5",
        "- A4  C#5 -   C#5 A4  -  A4",
        "- B4  -   D5  -   D5  -  D5",
        "- -   -   A4  C#5 E5  A5 -",
        "- D5  B4  -   -   B4  -  B4",
        "- E5  C#5 -   -   C#5 -  C#5",
        "- C#5 -   A4  -   F#5 -  C#5",
        "- -   D5  F#5 -   -   B4 D5",
        "- B4  G4  -   -   G4  -  G4",
        "- B4  -   B4  -   D5  -  D5",
        "- C#5 E5  -   E5  C#5 -  E5",
        "- -   F#5 A5  D5  F#5 A5 -"
      ],
      bass: [
        "D3  - D3  A2  -  A2  D3  -",
        "C#3 - C#3 A2  -  A2  C#3 -",
        "B2  - B2  G2  -  G2  B2  -",
        "A2  - A2  E3  -  E3  C#3 -",
        "B2  - B2  F#3 -  F#3 B2  -",
        "F#2 - F#2 C#3 -  C#3 F#3 -",
        "G2  - G2  D3  -  D3  G2  -",
        "A2  - A2  E3  -  E3  A2  -",
        "G2  - G2  D3  -  D3  B2  -",
        "A2  - A2  E3  -  E3  C#3 -",
        "F#2 - F#2 C#3 -  C#3 F#3 -",
        "B2  - B2  F#3 -  F#3 D3  -",
        "E3  - E3  B2  -  B2  E3  -",
        "G2  - G2  B2  -  B2  D3  -",
        "A2  - A2  A2  -  A2  C#3 -",
        "D3  - -   A2  D3 -   -   -"
      ],
      chords: [
        "- - D   D   - D   D   -",
        "- - A   A   - A   A   -",
        "- - G   G   - G   G   -",
        "- - A   A   - A   A   -",
        "- - Bm  Bm  - Bm  Bm  -",
        "- - F#m F#m - F#m F#m -",
        "- - G   G   - G   G   -",
        "- - A   A   - A   A   -",
        "- - G   G   - G   G   -",
        "- - A   A   - A   A   -",
        "- - F#m F#m - F#m F#m -",
        "- - Bm  Bm  - Bm  Bm  -",
        "- - Em  Em  - Em  Em  -",
        "- - G   G   - G   G   -",
        "- - A   A   - A   A   -",
        "- - D   D   - D   D   -"
      ],
      sparkle: [
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  A5 C#6 -",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  -  C#6 E6",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  -  D6  F#6",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - -  -  -   -",
        "- - - - A5 D6 F#6 -"
      ],
      drum: ["o - - o o - - -", "o - - o o - t -"],
      claps: [
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - - c -",
        "- - c - - c c c"
      ],
      shaker: ["x x X x x x X x"]
    }
  };

  // ---------- the gray yoga room: the same four notes, again and again ----------
  // In the last line it almost falls asleep. Then: the same four notes!
  // steady: true means the light changes nothing here. It is always the same.
  SONGS.gray = {
    speed: 240,
    home: "C5",
    volume: 0.6,
    steady: true,
    melodySound: "kalimba",
    chordSound: "pad",
    melody: [
      "E4 _ G4 _ A4 _ G4 _ - - - - - - - -",
      "E4 _ G4 _ A4 _ G4 _ - - - - - - - -",
      "E4 _ G4 _ A4 _ G4 _ - - - - - - - -",
      "E4 _ G4 _ A4 _ -  - - - - - G4 _ - -"
    ],
    bass: [
      "C3 _ _ _ - - - - G2 _ _ _ - - - -"
    ],
    chords: [
      "C _ _ _ _ _ _ _ _ _ _ _ _ _ _ -"
    ],
    drum: ["- - - - - - - - - - - - t - - -"],
    shaker: ["- - x - - - x - - - x - - - x -"]
  };

  // ---------- a kitchen at night: warm and slow, for two people and a pot ----------
  // Count it like this: ONE two three, ONE two three
  SONGS.kitchen = {
    speed: 172,
    home: "C5",
    volume: 0.8,
    melodySound: "kalimba",
    chordSound: "pad",
    melody: [
      "E4 _ G4 _ C5 _",
      "B4 _ A4 _ _  _",
      "A4 _ G4 _ F4 _",
      "E4 _ _  _ -  -",
      "F4 _ A4 _ C5 _",
      "B4 _ G4 _ _  _",
      "D4 _ F4 _ E4 _",
      "C4 _ _  _ -  -"
    ],
    bass: [
      "C3 _ _ _ G2 _",
      "A2 _ _ _ E2 _",
      "F2 _ _ _ C3 _",
      "C3 _ _ _ -  -",
      "F2 _ _ _ C3 _",
      "E2 _ _ _ B2 _",
      "D3 _ _ _ G2 _",
      "C3 _ _ _ -  -"
    ],
    chords: [
      "C  _ _ _ _ _",
      "Am _ _ _ _ _",
      "F  _ _ _ _ _",
      "C  _ _ _ _ _",
      "F  _ _ _ _ _",
      "Em _ _ _ _ _",
      "Dm _ _ _ G _",
      "C  _ _ _ _ _"
    ],
    sparkle: [
      "- - - - - -",
      "- - - - E5 _",
      "- - - - - -",
      "- - G5 - E5 _",
      "- - - - - -",
      "- - - - D5 _",
      "- - - - - -",
      "- - E5 - G5 _"
    ]
  };

  // ---------- Loud Again: finally a song that is fast enough ----------
  // Four beats in every line, and each beat has four steps.
  SONGS.loud = {
    speed: 500,
    home: "C5",
    melodySound: "brass",
    harmonySound: "marimba",
    chordSound: "pluck",
    melody: [
      "E5 - E5 - D5 - E5 - -  - G5 - E5 - -  -",
      "C5 - C5 - D5 - C5 - -  - A4 - -  - -  -",
      "E5 - E5 - D5 - E5 - -  - G5 - A5 - -  -",
      "G5 - -  - D5 - -  - B4 - D5 - -  - -  -",
      "A5 - A5 - G5 - E5 - -  - G5 - E5 - -  -",
      "F5 - -  - E5 - C5 - -  - A4 - C5 - -  -",
      "E5 - G5 - -  - E5 - D5 - C5 - -  - D5 -",
      "D5 - -  - B4 - D5 - G5 _ _  _ -  - -  -"
    ],
    harmony: [
      "C5 - C5 - B4 - C5 - -  - E5 - C5 - -  -",
      "A4 - A4 - A4 - A4 - -  - F4 - -  - -  -",
      "C5 - C5 - B4 - C5 - -  - E5 - E5 - -  -",
      "D5 - -  - B4 - -  - G4 - B4 - -  - -  -",
      "E5 - E5 - E5 - C5 - -  - E5 - C5 - -  -",
      "A4 - -  - A4 - A4 - -  - F4 - A4 - -  -",
      "C5 - E5 - -  - C5 - B4 - G4 - -  - B4 -",
      "B4 - -  - G4 - B4 - D5 _ _  _ -  - -  -"
    ],
    bass: [
      "A2 - - A2 - - A2 - A2 - - A2 - - G2 -",
      "F2 - - F2 - - F2 - F2 - - F2 - - G2 -",
      "C3 - - C3 - - C3 - C3 - - C3 - - B2 -",
      "G2 - - G2 - - G2 - G2 - - G2 - - B2 -"
    ],
    chords: [
      "- - Am - - - Am - - - Am - - - Am -",
      "- - F  - - - F  - - - F  - - - F  -",
      "- - C  - - - C  - - - C  - - - C  -",
      "- - G  - - - G  - - - G  - - - G  -"
    ],
    sparkle: [
      "- - - - - - - - - - - - - -  -  -",
      "- - - - - - - - - - - - - A5 C6 E6",
      "- - - - - - - - - - - - - -  -  -",
      "- - - - - - - - - - - - - D6 B5 G5"
    ],
    drum:   ["o - - t o - t - o - - t o - t -"],
    claps:  ["- - - - c - - - - - - - c - - -"],
    shaker: ["x - X - x - X -"]
  };

  // Three notes played together make a chord.
  const CHORDS = {
    "C":     ["G3", "C4", "E4"],
    "C7":    ["Bb3", "C4", "E4"],
    "D":     ["A3", "D4", "F#4"],
    "D7":    ["A3", "C4", "F#4"],
    "Dm":    ["A3", "D4", "F4"],
    "Dm7":   ["A3", "C4", "F4"],
    "E":     ["G#3", "B3", "E4"],
    "Em":    ["G3", "B3", "E4"],
    "Em7":   ["G3", "B3", "D4"],
    "F":     ["A3", "C4", "F4"],
    "Fmaj7": ["A3", "C4", "E4"],
    "F#m":   ["A3", "C#4", "F#4"],
    "G":     ["G3", "B3", "D4"],
    "A":     ["A3", "C#4", "E4"],
    "A7":    ["G3", "C#4", "E4"],
    "Am":    ["A3", "C4", "E4"],
    "Am7":   ["G3", "C4", "E4"],
    "Bb":    ["Bb3", "D4", "F4"],
    "Bm":    ["B3", "D4", "F#4"],
    "B7":    ["A3", "D#4", "F#4"],
    "Cmaj7": ["G3", "B3", "E4"],
    "Gm":    ["G3", "Bb3", "D4"]
  };

  // Coins you grab quickly climb this ladder of notes.
  const COIN_LADDER = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6"];

  // People who join in quickly climb this one. The numbers are
  // piano keys above the home note of the song that is playing.
  const JOIN_LADDER = [0, 2, 4, 7, 9, 12, 14, 16];


  // ==========================================================
  //  THE PLACES
  //  A quiet sound that lives behind the music in each world.
  //
  //    sound   air     wind, a breeze, a street far away
  //            fan     air with a slow fan turning in it
  //            murmur  many people chatting, too far to understand
  //    shape   lowpass keeps the low part, bandpass keeps a slice
  //    pitch   where that part is (200 is dark, 2000 is leafy)
  //    loud    1 is normal
  //    swell   how much it comes and goes, like wind (0 to 1)
  //    grows   how much of it waits for the light (0 to 1)
  //    little  tiny sounds that happen now and then:
  //            every is about how many seconds apart they are,
  //            notes are the ones it picks from, and
  //            light means it waits until the light is that big
  //
  //  TRY IT: give the gala some birds!
  // ==========================================================

  const PLACES = {

    // the city wakes up: a far street, a bird, a bicycle
    villita: {
      sound: "air", shape: "lowpass", pitch: 340, loud: 1, swell: 0.3, grows: 0.2,
      little: [
        { sound: "bird", every: 7, notes: ["G6", "A6", "C7"] },
        { sound: "bikeBell", every: 21, notes: ["E6", "G6"] }
      ]
    },

    // a breeze, lots of birds, children far away
    parks: {
      sound: "air", shape: "bandpass", pitch: 800, loud: 0.45, swell: 0.6, grows: 0,
      little: [
        { sound: "bird", every: 4, notes: ["F6", "A6", "C7", "D7"] },
        { sound: "children", every: 7, notes: ["F5", "A5", "C6"], light: 0.3 }
      ]
    },

    // a quiet room, a fan, somebody breathing slowly
    studio: {
      sound: "fan", shape: "lowpass", pitch: 420, loud: 1, swell: 0.1, grows: 0,
      little: [{ sound: "breath", every: 9 }]
    },

    // families talking softly by candlelight
    graduation: {
      sound: "murmur", shape: "lowpass", pitch: 620, loud: 0.9, swell: 0.3, grows: 0.6
    },

    // a big happy crowd outside
    sweatfest: {
      sound: "murmur", shape: "bandpass", pitch: 760, loud: 1.2, swell: 0.4, grows: 0.7,
      little: [{ sound: "gust", every: 11 }]
    },

    // fancy guests, tiny clinks of glass
    gala: {
      sound: "murmur", shape: "lowpass", pitch: 900, loud: 1, swell: 0.3, grows: 0.6,
      little: [{ sound: "glass", every: 5, notes: ["D7", "F7", "G7"], light: 0.2 }]
    },

    // wind walking around outside the window
    popups: {
      sound: "air", shape: "bandpass", pitch: 380, loud: 0.8, swell: 0.8, grows: 0,
      little: [{ sound: "gust", every: 13 }]
    },

    // wind in the leaves, tiny bells
    ddlm: {
      sound: "air", shape: "bandpass", pitch: 1900, loud: 0.3, swell: 0.8, grows: 0,
      little: [
        { sound: "leaves", every: 8 },
        { sound: "tinyBell", every: 6, notes: ["E6", "G6", "C7"] }
      ]
    },

    // our new home, full of friends
    muralpark: {
      sound: "murmur", shape: "lowpass", pitch: 700, loud: 1, swell: 0.2, grows: 0.7
    },

    // ---------- places of the Story ----------

    // the gray yoga room: only the machine that blows cold air
    gray: { sound: "fan", shape: "lowpass", pitch: 260, loud: 1, swell: 0, grows: 0 },

    // an airport: a big hall, many people, a soft bing far away
    airport: {
      sound: "murmur", shape: "lowpass", pitch: 520, loud: 0.9, swell: 0.3, grows: 0,
      little: [{ sound: "tinyBell", every: 9, notes: ["E5", "G5"] }]
    },

    // a kitchen at night: a pot bubbles on the stove
    kitchen: {
      sound: "air", shape: "lowpass", pitch: 240, loud: 0.8, swell: 0.2, grows: 0,
      little: [{ sound: "pot", every: 3 }]
    },

    // outside in the evening: a little wind, crickets
    evening: {
      sound: "air", shape: "lowpass", pitch: 300, loud: 0.8, swell: 0.4, grows: 0,
      little: [{ sound: "cricket", every: 4, notes: ["A6", "B6"] }]
    }
  };


  // ==========================================================
  //  PART 2: VOLUME NUMBERS
  //  0 is silent. Small changes go a long way, so go easy:
  //  somebody may be wearing headphones!
  // ==========================================================

  const TOTAL_VOLUME = 0.7;
  const EFFECTS_VOLUME = 0.9;
  const MUSIC_VOLUME = 0.28;
  const PLACE_VOLUME = 0.05;

  // How loud each instrument in the band is.
  const BAND = {
    melody: 0.30,
    harmony: 0.13,
    bass: 0.30,
    chords: 0.07,
    sparkle: 0.09,
    drum: 0.30,
    claps: 0.26,
    shaker: 0.05,
    hush: 0.045     // the soft cloud that hums while it is still quiet
  };

  // The music grows with the light, just like the hero.
  //    joinsAt  how big the light must be before this part joins in
  //    before   its volume while it waits (0 is silent, 1 is normal)
  //    after    its volume once it has joined
  // The light goes from 0 to 1. At 1 the whole band plays.
  const JOINING = {
    bass:    { joinsAt: 0.10, before: 0.6, after: 1 },
    shaker:  { joinsAt: 0.10, before: 0.7, after: 1 },
    chords:  { joinsAt: 0.10, before: 0,   after: 1 },
    melody:  { joinsAt: 0.22, before: 0,   after: 1 },
    hush:    { joinsAt: 0.22, before: 1,   after: 0 },   // the cloud makes room for the melody
    drum:    { joinsAt: 0.40, before: 0,   after: 1 },
    claps:   { joinsAt: 0.52, before: 0,   after: 1 },
    harmony: { joinsAt: 0.66, before: 0,   after: 1 },
    sparkle: { joinsAt: 0.80, before: 0,   after: 1 }
  };

  // With no light the band sounds as if it plays behind a blanket.
  // Pitches above this number are hidden. Light lifts the blanket.
  const BLANKET_PITCH = 900;


  // ==========================================================
  //  PART 3: THE SOUND EFFECTS
  //  Each one gets  t       the time to start
  //                 amount  a number from 0 to 1
  //
  //  tone() is a singing sound. It can slide from one pitch to
  //  another: "from" and "to" are pitches (100 low, 1000 high).
  //  puff() is an airy sound, like "shhh".
  //  length is in seconds and loud goes from 0 to 1.
  // ==========================================================

  const EFFECTS = {

    jump: function (t) {
      tone({ time: t, wave: "triangle", from: 260, to: 560, length: 0.2, loud: 0.42 });
      tone({ time: t, from: 520, to: 1100, length: 0.12, loud: 0.08 });
    },

    // the extra jump in the air: a quick flutter
    whirl: function (t) {
      puff({ time: t, from: 600, to: 1800, length: 0.28, loud: 0.22 });
      tone({ time: t, wave: "triangle", from: 420, to: 560, length: 0.1, loud: 0.34 });
      tone({ time: t + 0.07, wave: "triangle", from: 520, to: 690, length: 0.1, loud: 0.34 });
      tone({ time: t + 0.14, wave: "triangle", from: 640, to: 860, length: 0.14, loud: 0.34 });
    },

    spin: function (t) {
      tone({ time: t, wave: "triangle", from: 190, to: 400, length: 0.26, loud: 0.32 });
      puff({ time: t, from: 400, to: 1100, length: 0.26, loud: 0.2 });
    },

    // one click of the string. More wind-up means a higher click.
    windup: function (t, amount) {
      const pitch = 240 + 420 * amount;
      tone({ time: t, wave: "triangle", from: pitch, to: pitch * 1.25, length: 0.09, loud: 0.4 });
      puff({ time: t, from: 1800, to: 1500, length: 0.04, loud: 0.12 });
    },

    launch: function (t) {
      puff({ time: t, from: 350, to: 2200, length: 0.42, loud: 0.34 });
      tone({ time: t, wave: "triangle", from: 200, to: 760, length: 0.34, loud: 0.34 });
      tone({ time: t, from: 110, to: 70, length: 0.2, loud: 0.36 });
    },

    // brrrr: five little bumps going down
    drill: function (t) {
      for (let i = 0; i < 5; i++) {
        const pitch = 430 - i * 55;
        tone({ time: t + i * 0.055, wave: "triangle", from: pitch, to: pitch * 0.8, length: 0.08, loud: 0.38 });
      }
      puff({ time: t, from: 1300, to: 500, length: 0.32, loud: 0.16 });
    },

    coin: function (t) {
      const note = nextCoinNote(t);
      bellNote(note, t, 0.4, 0.26);
      bellNote(note * 1.5, t + 0.06, 0.34, 0.15);
    },

    // rare glass marble: a twinkly run up
    marble: function (t) {
      ["E5", "A5", "C#6", "E6", "A6"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + i * 0.075, 0.6, 0.22 - i * 0.02);
      });
    },

    // bonk on a tin toy
    stomp: function (t) {
      tone({ time: t, from: 210, to: 75, length: 0.18, loud: 0.5 });
      tone({ time: t, from: 830, to: 800, length: 0.16, loud: 0.12 });
      tone({ time: t, from: 1290, to: 1240, length: 0.1, loud: 0.07 });
      puff({ time: t, from: 900, to: 500, length: 0.08, loud: 0.2 });
    },

    // wooden boards tumbling
    crate: function (t) {
      [310, 240, 370, 200].forEach(function (pitch, i) {
        const start = t + i * 0.045;
        tone({ time: start, wave: "triangle", from: pitch, to: pitch * 0.7, length: 0.1, loud: 0.42 - i * 0.05 });
        puff({ time: start, from: 1100 - i * 150, to: 500, length: 0.07, loud: 0.26 - i * 0.04 });
      });
    },

    // pop! then candy falling everywhere
    pinata: function (t) {
      tone({ time: t, from: 300, to: 90, length: 0.16, loud: 0.45 });
      puff({ time: t, from: 1500, to: 600, length: 0.2, loud: 0.34 });
      ["G5", "D6", "B5", "G6", "E6", "D6", "G6"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + 0.09 + i * 0.065, 0.35, 0.17);
      });
    },

    hurt: function (t) {
      tone({ time: t, wave: "triangle", from: 440, to: 310, length: 0.16, loud: 0.36 });
      tone({ time: t + 0.13, wave: "triangle", from: 330, to: 190, length: 0.26, loud: 0.36 });
    },

    // slide whistle going down, down, down
    fall: function (t) {
      tone({ time: t, wave: "triangle", from: 720, to: 150, length: 0.75, loud: 0.3, hold: true });
    },

    // tambourine boing
    spring: function (t) {
      tone({ time: t, wave: "triangle", from: 190, to: 780, length: 0.3, loud: 0.36 });
      tone({ time: t, from: 150, to: 90, length: 0.12, loud: 0.34 });
      for (let i = 0; i < 3; i++) {
        puff({ time: t + i * 0.07, from: 4200, to: 3800, length: 0.09, loud: 0.13 - i * 0.03 });
      }
    },

    // checkpoint: a warm glow
    lantern: function (t) {
      ["F4", "A4", "C5", "F5"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + i * 0.09, 0.9, 0.22);
      });
    },

    heart: function (t) {
      bellNote(pitchOf("G4"), t, 0.5, 0.2);
      bellNote(pitchOf("E5"), t, 0.5, 0.24);
      bellNote(pitchOf("C5"), t + 0.14, 0.8, 0.2);
      bellNote(pitchOf("G5"), t + 0.14, 0.8, 0.24);
    },

    // the big brass bell at the end of a level: ding, dong
    bell: function (t) {
      bigBell(pitchOf("D4"), t, 0.3);
      bigBell(pitchOf("A3"), t + 0.45, 0.24);
    },

    select: function (t) {
      tone({ time: t, wave: "triangle", from: 520, to: 700, length: 0.1, loud: 0.38 });
    },

    // a gentle "aww, try again"
    gameover: function (t) {
      ["A4", "F4", "G4", "D4"].forEach(function (name, i) {
        marimba(pitchOf(name), t + i * 0.24, 0.4, 0.34, effects);
      });
      ["D3", "A3", "F4"].forEach(function (name) {
        marimba(pitchOf(name), t + 0.96, 1.1, 0.22, effects);
      });
    },

    // hooray!
    win: function (t) {
      const steps = ["G4", "B4", "D5", "-", "E5", "D5", "G5", "-", "B5"];
      steps.forEach(function (name, i) {
        if (name !== "-") marimba(pitchOf(name), t + i * 0.12, 0.5, 0.3, effects);
      });
      ["G3", "D4", "B4", "G5"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + 1.2 + i * 0.03, 1.3, 0.2);
      });
    },

    // ---------- power-ups ----------

    // you got one! a sparkly climb with a breeze under it
    power: function (t) {
      puff({ time: t, from: 500, to: 2400, length: 0.5, loud: 0.16 });
      ["D5", "A5", "F#5", "B5", "E6"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + i * 0.08, 0.55, 0.24);
      });
    },

    // it wore off: three sleepy steps down
    powerEnd: function (t) {
      ["B4", "F#4", "D4"].forEach(function (name, i) {
        marimba(pitchOf(name), t + i * 0.13, 0.45, 0.26, effects);
      });
    },

    // ---------- small and squishy ----------

    // bloop, blip
    bubble: function (t) {
      tone({ time: t, from: 260, to: 620, length: 0.12, loud: 0.34 });
      tone({ time: t + 0.09, from: 420, to: 980, length: 0.09, loud: 0.2 });
    },

    pop: function (t) {
      tone({ time: t, from: 380, to: 950, length: 0.07, loud: 0.42 });
      puff({ time: t, from: 1700, to: 900, length: 0.05, loud: 0.2 });
    },

    // excuse me! a tiny squeak that wiggles
    toot: function (t) {
      tone({ time: t, wave: "triangle", from: 480, to: 640, length: 0.07, loud: 0.24, hold: true });
      tone({ time: t + 0.06, wave: "triangle", from: 620, to: 510, length: 0.07, loud: 0.24, hold: true });
      tone({ time: t + 0.12, wave: "triangle", from: 530, to: 900, length: 0.11, loud: 0.22, hold: true });
    },

    // a stretchy band let go
    twang: function (t) {
      tone({ time: t, wave: "triangle", from: 310, to: 205, length: 0.42, loud: 0.36 });
      tone({ time: t, wave: "triangle", from: 317, to: 214, length: 0.36, loud: 0.2 });
      tone({ time: t, from: 930, to: 640, length: 0.14, loud: 0.1 });
    },

    // up, down, up, down, each one smaller
    boing: function (t) {
      const bounces = [
        { from: 170, to: 430 },
        { from: 410, to: 220 },
        { from: 230, to: 370 },
        { from: 360, to: 260 }
      ];
      bounces.forEach(function (bounce, i) {
        tone({
          time: t + i * 0.1, wave: "triangle", from: bounce.from, to: bounce.to,
          length: 0.13, loud: 0.38 - i * 0.08
        });
      });
    },

    // peel it, then press it down
    sticker: function (t) {
      puff({ time: t, from: 900, to: 3200, length: 0.13, loud: 0.2, attack: 0.03 });
      tone({ time: t + 0.13, from: 240, to: 150, length: 0.1, loud: 0.4 });
      bellNote(pitchOf("A5"), t + 0.15, 0.3, 0.12);
    },

    // very short and quiet, because it plays twice a second
    tick: function (t) {
      tone({ time: t, from: 1250, to: 1100, length: 0.03, loud: 0.12 });
    },

    // ---------- things that ring ----------

    // a deep, faraway gong
    gong: function (t) {
      wobblyRing(98, t, 2.8, 0.16, 1.1);
      wobblyRing(233, t, 2.3, 0.09, 1.6);
      tone({ time: t, from: 392, length: 1.1, loud: 0.05, attack: 0.03 });
      puff({ time: t, from: 500, to: 250, length: 0.3, loud: 0.07, attack: 0.03 });
    },

    // a singing bowl: smooth and calm
    bowl: function (t) {
      wobblyRing(294, t, 2.9, 0.13, 0.9);
      wobblyRing(797, t, 1.9, 0.05, 1.4);
    },

    // a hollow wooden bonk with a round middle
    bong: function (t) {
      tone({ time: t, from: 220, to: 165, length: 0.4, loud: 0.46 });
      tone({ time: t, from: 470, to: 430, length: 0.14, loud: 0.12 });
      puff({ time: t, from: 700, to: 400, length: 0.05, loud: 0.14 });
    },

    // little glass pieces touching in a breeze
    chime: function (t) {
      ["B5", "F#6", "D6", "A6"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + i * 0.11, 0.8, 0.14);
      });
    },

    // ---------- air, water and paper ----------

    whoosh: function (t) {
      puff({ time: t, from: 350, to: 1700, length: 0.3, loud: 0.6, attack: 0.09 });
      puff({ time: t + 0.17, from: 1600, to: 450, length: 0.32, loud: 0.46, attack: 0.08 });
    },

    // water jumps up, then drips
    splash: function (t) {
      puff({ time: t, from: 900, to: 2600, length: 0.16, loud: 0.44, attack: 0.015 });
      puff({ time: t + 0.08, from: 2400, to: 700, length: 0.42, loud: 0.36, attack: 0.03 });
      [420, 610, 520].forEach(function (pitch, i) {
        tone({ time: t + 0.16 + i * 0.09, from: pitch, to: pitch * 1.8, length: 0.08, loud: 0.18 - i * 0.03 });
      });
    },

    // a dance ribbon drawing a loop in the air
    ribbon: function (t) {
      tone({ time: t, from: 520, to: 1040, length: 0.24, loud: 0.15, attack: 0.05, hold: true });
      tone({ time: t + 0.17, from: 1040, to: 700, length: 0.3, loud: 0.14, attack: 0.07, hold: true });
      puff({ time: t, from: 1500, to: 3400, length: 0.42, loud: 0.13, attack: 0.1 });
    },

    // crinkle, crinkle
    paper: function (t) {
      [2600, 3600, 2200, 3100, 2700].forEach(function (pitch, i) {
        puff({ time: t + i * 0.05, from: pitch, to: pitch * 0.8, length: 0.06, loud: 0.42 - i * 0.05, attack: 0.012 });
      });
    },

    // one slow breath of wind
    wind: function (t) {
      puff({ time: t, from: 280, to: 720, length: 1.1, loud: 0.44, attack: 0.44, hold: true });
      puff({ time: t + 0.7, from: 700, to: 300, length: 1.1, loud: 0.38, attack: 0.4, hold: true });
    },

    // ---------- things on wheels ----------

    // little wheels rattling over bumps
    cart: function (t) {
      puff({ time: t, from: 260, to: 220, length: 0.55, loud: 0.24, attack: 0.06, hold: true });
      [0, 0.09, 0.2, 0.28, 0.4].forEach(function (wait, i) {
        const pitch = i % 2 === 0 ? 330 : 270;
        tone({ time: t + wait, wave: "triangle", from: pitch, to: pitch * 0.8, length: 0.07, loud: 0.26 });
      });
    },

    // a squeezy toy horn: meep meep
    horn: function (t) {
      [0, 0.17].forEach(function (wait) {
        tone({ time: t + wait, wave: "sawtooth", from: 370, to: 350, length: 0.13, loud: 0.17, attack: 0.02, hold: true, lowpass: 1300 });
        tone({ time: t + wait, wave: "triangle", from: 466, to: 441, length: 0.13, loud: 0.17, attack: 0.02, hold: true });
      });
    },

    // ---------- people and light ----------

    // somebody joined in! Quick joins climb a happy ladder.
    join: function (t) {
      const next = nextJoinNote(t);
      tone({ time: t, from: next.pitch, length: 0.7, loud: next.loud, attack: 0.012 });
      tone({ time: t, from: next.pitch / 2, length: 0.4, loud: next.loud * 0.4, attack: 0.02 });
      tone({ time: t, from: next.pitch * 3, length: 0.14, loud: next.loud * 0.08 });
    },

    // yaaay! Seven voices that start a little apart and slide up.
    cheer: function (t) {
      [196, 233, 262, 294, 330, 392, 440].forEach(function (pitch, i) {
        const start = t + (i * 3 % 7) * 0.018;
        tone({
          time: start, wave: "sawtooth", from: pitch * 0.86, to: pitch * 1.22,
          length: 0.75 + i * 0.03, loud: 0.062, attack: 0.09, hold: true, lowpass: 1250
        });
      });
      puff({ time: t, from: 700, to: 1500, length: 0.8, loud: 0.26, attack: 0.12, hold: true });
      puff({ time: t + 0.06, from: 1900, to: 2600, length: 0.6, loud: 0.12, attack: 0.12, hold: true });
    },

    // a slow breath: in for 2 seconds, out for 2 and a half
    breathe: function (t) {
      puff({ time: t, from: 380, to: 1000, length: 2, loud: 0.36, attack: 0.8, hold: true });
      puff({ time: t + 2, from: 900, to: 260, length: 2.5, loud: 0.42, attack: 0.5, hold: true });
    },

    // everything gets quiet: a low whoosh that sinks away
    hush: function (t) {
      puff({ time: t, from: 620, to: 150, length: 1.5, loud: 0.5, attack: 0.18 });
      tone({ time: t, from: 175, to: 82, length: 1.3, loud: 0.12, attack: 0.2 });
    },

    // ka-chick! and a little "that was a good one" ping
    photo: function (t) {
      puff({ time: t, from: 3000, to: 2200, length: 0.035, loud: 0.4 });
      tone({ time: t, wave: "triangle", from: 900, to: 520, length: 0.04, loud: 0.3 });
      puff({ time: t + 0.09, from: 2200, to: 1500, length: 0.06, loud: 0.4 });
      tone({ time: t + 0.09, wave: "triangle", from: 620, to: 380, length: 0.05, loud: 0.3 });
      bellNote(homeNote(16), t + 0.17, 0.45, 0.13);
    },

    // one big beat before something starts. A bigger amount is higher.
    countdown: function (t, amount) {
      const pitch = homeNote(-5) * Math.pow(2, amount);      // amount 1 is one whole row up
      tone({ time: t, from: 150 + 60 * amount, to: 65 + 20 * amount, length: 0.24, loud: 0.4 });
      tone({ time: t, from: pitch, length: 0.7, loud: 0.2, attack: 0.01 });
      tone({ time: t, from: pitch * 2, length: 0.4, loud: 0.09, attack: 0.01 });
      tone({ time: t, from: pitch * 3, length: 0.2, loud: 0.04 });
    },

    // you got it! knock, then ta, ta, taaa
    buy: function (t) {
      tone({ time: t, wave: "triangle", from: 330, to: 215, length: 0.09, loud: 0.42 });
      puff({ time: t, from: 1100, to: 600, length: 0.05, loud: 0.2 });
      [{ keys: -5, wait: 0.08, length: 0.12 },
       { keys: 0, wait: 0.21, length: 0.12 },
       { keys: 4, wait: 0.34, length: 0.5 }].forEach(function (note) {
        brass(homeNote(note.keys), t + note.wait, note.length, 0.5, effects);
      });
      bellNote(homeNote(16), t + 0.34, 0.7, 0.12);
    },

    // not yet, friend: two soft wooden notes, the second one lower
    nocoins: function (t) {
      marimba(homeNote(-5), t, 0.3, 0.26, effects);
      marimba(homeNote(-8), t + 0.17, 0.5, 0.22, effects);
    },

    // one very soft footstep, a tiny bit different every time
    step: function (t) {
      const pitch = 150 + Math.random() * 40;
      tone({ time: t, from: pitch, to: pitch * 0.6, length: 0.05, loud: 0.06 });
      puff({ time: t, from: 520 + pitch, to: 420, length: 0.035, loud: 0.05 });
    },

    // ---------- sounds of the Story ----------
    // Only kind sounds, please. Nothing loud, nothing sharp, nothing that scares anybody.

    // the gray room, every four seconds: a polite bing, bong. It fits its song
    same: function (t) {
      [["E5", 0], ["C5", 0.32]].forEach(function (note) {
        tone({ time: t + note[1], from: pitchOf(note[0]), length: 1.1, loud: 0.13, attack: 0.03 });
        tone({ time: t + note[1], from: pitchOf(note[0]) * 2, length: 0.4, loud: 0.02, attack: 0.03 });
      });
    },

    // an airplane glides by, high up. It feels like magic
    airplane: function (t) {
      puff({ time: t, from: 260, to: 520, length: 2, loud: 0.4, attack: 0.8, hold: true });
      puff({ time: t + 1.5, from: 500, to: 200, length: 2.2, loud: 0.34, attack: 0.6, hold: true });
      tone({ time: t, from: 124, to: 98, length: 3.4, loud: 0.12, attack: 0.8, hold: true });
      ["C5", "E5", "G5", "C6", "E6"].forEach(function (name, i) {
        bellNote(pitchOf(name), t + 1.1 + i * 0.22, 1.3, 0.1);
      });
    },

    // a very big hug: one soft bump, two hearts, and a warm chord
    hug: function (t) {
      puff({ time: t, from: 420, to: 180, length: 0.3, loud: 0.3, attack: 0.05 });
      [0.05, 0.3, 0.95, 1.2].forEach(function (wait, i) {
        tone({ time: t + wait, from: 92, to: 62, length: 0.24, loud: i % 2 ? 0.2 : 0.28, attack: 0.03 });
      });
      ["F3", "C4", "F4", "A4", "C5"].forEach(function (name, i) {
        tone({ time: t + 0.1 + i * 0.07, wave: "triangle", from: pitchOf(name), length: 2.4, loud: 0.085, attack: 0.35, hold: true, lowpass: 1500 });
      });
      bellNote(pitchOf("F5"), t + 0.75, 1.4, 0.08);
    },

    // pshhh: the lid is up, and out comes the good smell
    steam: function (t) {
      puff({ time: t, from: 1500, to: 2600, length: 0.5, loud: 0.26, attack: 0.16, hold: true });
      puff({ time: t + 0.35, from: 2400, to: 900, length: 0.8, loud: 0.2, attack: 0.12 });
    },

    // the hand bell on the tamale cart: ring-ring, ring!
    cartBell: function (t) {
      [[0, 1], [0.15, 0.7], [0.42, 1]].forEach(function (ring) {
        bellNote(pitchOf("A5"), t + ring[0], 0.7, 0.15 * ring[1]);
        bellNote(pitchOf("E6"), t + ring[0], 0.4, 0.06 * ring[1]);
      });
    },

    // a neighbor's bicycle: ring ring!
    bikeRing: function (t) {
      [0, 0.06, 0.12, 0.18, 0.4, 0.46, 0.52, 0.58].forEach(function (wait) {
        tone({ time: t + wait, from: pitchOf("E6"), length: 0.3, loud: 0.07, attack: 0.012 });
        tone({ time: t + wait, from: pitchOf("B5"), length: 0.24, loud: 0.06, attack: 0.012 });
      });
    },

    // a soft thump: low, round and far away, never sharp
    thump: function (t) {
      tone({ time: t, from: 105, to: 58, length: 0.32, loud: 0.42, attack: 0.04 });
      tone({ time: t, wave: "triangle", from: 170, to: 120, length: 0.18, loud: 0.12, attack: 0.04, lowpass: 400 });
    },

    // a yoga mat rolls out and flops on the floor
    mat: function (t) {
      puff({ time: t, from: 500, to: 1100, length: 0.22, loud: 0.2, attack: 0.06, hold: true });
      tone({ time: t + 0.18, from: 150, to: 80, length: 0.16, loud: 0.34, attack: 0.01 });
      puff({ time: t + 0.18, from: 700, to: 300, length: 0.14, loud: 0.3, attack: 0.01 });
    },

    // the lid of a pot: clink, and it wobbles until it lies still
    lid: function (t) {
      [0, 0.14, 0.23, 0.29, 0.33].forEach(function (wait, i) {
        const loud = 0.13 - i * 0.02;
        tone({ time: t + wait, from: 610, length: 0.3, loud: loud, attack: 0.01 });
        tone({ time: t + wait, from: 1010, length: 0.16, loud: loud * 0.4, attack: 0.01 });
      });
    },

    // rrrip! a piece of tape
    tape: function (t) {
      for (let i = 0; i < 9; i++) {
        puff({ time: t + i * 0.028, from: 1300 + i * 170, to: 1200 + i * 170, length: 0.035, loud: 0.4, attack: 0.008 });
      }
      puff({ time: t + 0.32, from: 800, to: 400, length: 0.08, loud: 0.26, attack: 0.01 });
    },

    // keys: jingle, jingle, and the lock turns
    key: function (t) {
      ["E6", "B6", "G6", "D7"].forEach(function (name, i) {
        tone({ time: t + i * 0.07, from: pitchOf(name), length: 0.22, loud: 0.07, attack: 0.01 });
      });
      tone({ time: t + 0.42, wave: "triangle", from: 240, to: 170, length: 0.08, loud: 0.3, attack: 0.008 });
      puff({ time: t + 0.42, from: 900, to: 600, length: 0.05, loud: 0.16, attack: 0.008 });
    },

    // the elevator is here
    ding: function (t) {
      tone({ time: t, from: pitchOf("E5"), length: 1.6, loud: 0.2, attack: 0.015 });
      tone({ time: t, from: pitchOf("E6"), length: 0.8, loud: 0.05, attack: 0.015 });
    },

    // somebody sleeps so well: khrrr in, shhh out. One breath, very friendly, and as soft as "breathe".
    // Not too deep: the small speaker of a phone can not play very low sounds
    snore: function (t) {
      for (let i = 0; i < 13; i++) {
        const swell = Math.sin((i + 1) / 14 * Math.PI);        // it grows, and it goes away again
        tone({ time: t + i * 0.048, wave: "triangle", from: 118 + i * 2.6, length: 0.055, loud: 0.02 + 0.07 * swell, attack: 0.016, hold: true, lowpass: 900 });
        puff({ time: t + i * 0.048, from: 540 + i * 16, length: 0.05, loud: 0.09 + 0.36 * swell, attack: 0.016, hold: true });
      }
      puff({ time: t + 0.74, from: 900, to: 450, length: 0.78, loud: 0.24, attack: 0.2, hold: true });
    },

    // hihihi! Two people laugh softly. The second one can not help it
    giggle: function (t) {
      [[620, 0, 5], [440, 0.36, 4]].forEach(function (person) {
        for (let i = 0; i < person[2]; i++) {
          const start = t + person[1] + i * 0.135, pitch = person[0] * (1.06 - i * 0.045), loud = 0.17 - i * 0.022;
          puff({ time: start, from: 1500, to: 1100, length: 0.05, loud: loud * 0.5, attack: 0.012 });
          tone({ time: start + 0.02, wave: "triangle", from: pitch * 1.1, to: pitch * 0.94, length: 0.1, loud: loud, attack: 0.02, hold: true, lowpass: 1600 });
        }
      });
    }
  };

  // The tiny sounds that make a place feel alive. They are all far
  // away, so they are very soft. pitch is one of the place's notes.
  const LITTLE_SOUNDS = {

    // tweet, tweet-tweet
    bird: function (t, pitch, bus) {
      const tweets = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < tweets; i++) {
        const start = t + i * (0.11 + Math.random() * 0.03);
        tone({ time: start, from: pitch, to: pitch * 1.22, length: 0.08, loud: 0.3, attack: 0.02, bus: bus });
      }
    },

    // ring-ring, two streets away
    bikeBell: function (t, pitch, bus) {
      [0, 0.07, 0.14, 0.38, 0.45, 0.52].forEach(function (wait) {
        tone({ time: t + wait, from: pitch, length: 0.3, loud: 0.13, attack: 0.01, bus: bus });
      });
    },

    // children playing on the other side of the park
    children: function (t, pitch, bus) {
      [0.9, 1.12, 1].forEach(function (times, i) {
        tone({
          time: t + i * 0.16, from: pitch * times * 0.92, to: pitch * times,
          length: 0.13, loud: 0.26, attack: 0.045, hold: true, bus: bus
        });
      });
    },

    // in through the nose, and out
    breath: function (t, pitch, bus) {
      puff({ time: t, from: 600, to: 1100, length: 1.5, loud: 1, attack: 0.6, hold: true, bus: bus });
      puff({ time: t + 1.6, from: 900, to: 400, length: 1.8, loud: 1, attack: 0.5, hold: true, bus: bus });
    },

    // a push of wind
    gust: function (t, pitch, bus) {
      puff({ time: t, from: 300, to: 620, length: 1.6, loud: 1.4, attack: 0.64, hold: true, bus: bus });
      puff({ time: t + 1, from: 620, to: 280, length: 1.8, loud: 1.2, attack: 0.7, hold: true, bus: bus });
    },

    // the wind shakes the leaves
    leaves: function (t, pitch, bus) {
      [0, 0.35, 0.8].forEach(function (wait, i) {
        puff({ time: t + wait, from: 2400 + i * 300, to: 3200, length: 0.7, loud: 0.8, attack: 0.28, hold: true, bus: bus });
      });
    },

    // cheers! two glasses touch
    glass: function (t, pitch, bus) {
      tone({ time: t, from: pitch, length: 0.3, loud: 0.17, bus: bus });
      tone({ time: t + 0.03, from: pitch * 1.335, length: 0.24, loud: 0.12, bus: bus });
    },

    tinyBell: function (t, pitch, bus) {
      tone({ time: t, from: pitch, length: 1.4, loud: 0.24, attack: 0.01, bus: bus });
      tone({ time: t, from: pitch * 2.76, length: 0.3, loud: 0.04, attack: 0.01, bus: bus });
    },

    // bloop, blub: something good is cooking
    pot: function (t, pitch, bus) {
      for (let i = 0; i < 3; i++) {
        const low = 190 + Math.random() * 120;
        tone({ time: t + i * 0.19 + Math.random() * 0.08, from: low, to: low * 1.7, length: 0.09, loud: 0.5, attack: 0.02, bus: bus });
      }
    },

    // cri-cri, cri-cri
    cricket: function (t, pitch, bus) {
      [0, 0.07, 0.14, 0.5, 0.57, 0.64].forEach(function (wait) {
        tone({ time: t + wait, from: pitch, length: 0.05, loud: 0.1, attack: 0.015, hold: true, bus: bus });
      });
    }
  };


  // ==========================================================
  //  SOFT NOTES AND TUNES
  //  A tune is a list like [{ long: false, pitch: 2 }, { long: true, pitch: 4 }].
  //  pitch is 0 to 4: five steps of one friendly ladder. Every
  //  tune you make with these five sounds nice.
  //
  //  This whistle only ever says hello. It is soft and slow, and
  //  it has to stay that way. Two notes that come too fast wait.
  // ==========================================================

  const TUNE_LADDER = ["C5", "D5", "E5", "G5", "A5"];
  const NOTE_SHORT = 0.26, NOTE_LONG = 0.62;   // seconds
  const NOTE_REST = 0.2;                       // a little air between two notes
  const WHISTLE_GAP = 0.25;                    // whistle notes never start closer together than this

  const VOICES = {
    whistle: function (pitch, t, length, bus) {
      const blow = Math.max(0.2, length);
      tone({ time: t, from: pitch * 0.97, to: pitch, length: blow, loud: 0.17, attack: 0.05, hold: true, bus: bus });
      puff({ time: t, from: pitch * 1.5, length: blow, loud: 0.03, attack: 0.06, hold: true, bus: bus });
    },
    bell: function (pitch, t, length, bus) {
      tone({ time: t, from: pitch, length: Math.max(0.5, length * 2), loud: 0.17, attack: 0.045, bus: bus });
      tone({ time: t, from: pitch * 2, length: 0.3, loud: 0.03, attack: 0.045, bus: bus });
    },
    // one soft note that stays, up to 8 seconds, like somebody who hums. It comes slowly, it goes slowly, and it is one octave lower
    hold: function (pitch, t, length, bus) {
      tone({ time: t, wave: "triangle", from: pitch / 2, length: Math.max(1.5, length), loud: 0.1, attack: 0.6, hold: true, lowpass: 1200, bus: bus });
    }
  };

  // Works out which note the next coin plays.
  let coinStep = 0;
  let lastCoinTime = -10;

  function nextCoinNote(t) {
    const isQuick = t - lastCoinTime < 0.6;
    coinStep = isQuick ? coinStep + 1 : 0;
    coinStep = Math.min(coinStep, COIN_LADDER.length - 1);
    lastCoinTime = t;
    return pitchOf(COIN_LADDER[coinStep]);
  }

  // Works out the next note for somebody who joins in. At the top
  // of the ladder it stays there, and gets softer so nobody gets tired.
  let joinsInARow = 0;
  let lastJoinTime = -10;

  function nextJoinNote(t) {
    const isQuick = t - lastJoinTime < 2;
    joinsInARow = isQuick ? joinsInARow + 1 : 0;
    lastJoinTime = t;
    const top = JOIN_LADDER.length - 1;
    return {
      pitch: homeNote(JOIN_LADDER[Math.min(joinsInARow, top)]),
      loud: Math.max(0.08, 0.16 - joinsInARow * 0.007)
    };
  }

  // The home note of the song, moved up or down by some piano keys.
  function homeNote(keys) {
    const home = wantedSong ? SONGS[wantedSong].home : "C5";
    return pitchOf(home || "C5") * Math.pow(2, keys / 12);
  }

  // A small, clear bell.
  function bellNote(pitch, t, length, loud) {
    tone({ time: t, from: pitch, length: length, loud: loud });
    tone({ time: t, from: pitch * 3, length: length * 0.3, loud: loud * 0.14 });
  }

  // Two pitches that almost match take turns helping and hiding
  // each other, so the sound goes wah... wah... wah.
  // wobbles is how many times that happens each second.
  function wobblyRing(pitch, t, length, loud, wobbles) {
    tone({ time: t, from: pitch, length: length, loud: loud, attack: 0.03 });
    tone({ time: t, from: pitch + wobbles, length: length, loud: loud * 0.6, attack: 0.03 });
  }

  // A large bell is many pitches at once that do not quite match.
  function bigBell(pitch, t, loud) {
    const parts = [
      { times: 0.5, loud: 0.6,  length: 2.4 },
      { times: 1,   loud: 1,    length: 2.0 },
      { times: 1.2, loud: 0.4,  length: 1.5 },
      { times: 2,   loud: 0.45, length: 1.2 },
      { times: 2.7, loud: 0.2,  length: 0.7 },
      { times: 4.1, loud: 0.1,  length: 0.35 }
    ];
    parts.forEach(function (part) {
      tone({ time: t, from: pitch * part.times, length: part.length, loud: loud * part.loud });
    });
  }


  // ==========================================================
  //  PART 4: THE INSTRUMENTS IN THE BAND
  //  bus is the pipe the sound flows into: a song or the effects.
  // ==========================================================

  // Wooden bars hit with a soft mallet.
  function marimba(pitch, t, length, loud, bus) {
    tone({ time: t, from: pitch, length: Math.max(0.45, length), loud: loud, bus: bus });
    tone({ time: t, from: pitch * 4, length: 0.08, loud: loud * 0.2, bus: bus });
  }

  // Tiny metal teeth that ring for a while.
  function musicBox(pitch, t, length, loud, bus) {
    tone({ time: t, from: pitch, length: length + 0.8, loud: loud * 0.9, attack: 0.01, bus: bus });
    tone({ time: t, from: pitch * 3, length: 0.35, loud: loud * 0.1, attack: 0.01, bus: bus });
  }

  // A thumb piano: warm, with a little buzz at the start.
  function kalimba(pitch, t, length, loud, bus) {
    tone({ time: t, from: pitch, length: Math.max(0.6, length), loud: loud * 0.9, bus: bus });
    tone({ time: t, from: pitch * 2, length: 0.22, loud: loud * 0.24, bus: bus });
  }

  // A plastic school flute: a round note with a puff of breath.
  function recorder(pitch, t, length, loud, bus) {
    const blow = Math.max(0.12, length * 0.92);
    tone({ time: t, from: pitch, length: blow, loud: loud * 0.52, attack: 0.025, hold: true, bus: bus });
    tone({ time: t, from: pitch * 2, length: blow, loud: loud * 0.07, attack: 0.03, hold: true, bus: bus });
    puff({ time: t, from: 2600, to: 2200, length: 0.05, loud: loud * 0.14, attack: 0.015, bus: bus });
  }

  // A guitar string pulled by one finger.
  function pluck(pitch, t, length, loud, bus) {
    tone({
      time: t, wave: "triangle", from: pitch, length: Math.max(0.7, length),
      loud: loud, lowpass: 1900, bus: bus
    });
    tone({ time: t, from: pitch * 2, length: 0.16, loud: loud * 0.22, bus: bus });
  }

  // A small, sunny trumpet. Two buzzes side by side sound warmer.
  function brass(pitch, t, length, loud, bus) {
    const blow = Math.max(0.16, length * 0.95);
    [1, 1.004].forEach(function (nudge) {
      tone({
        time: t, wave: "sawtooth", from: pitch * nudge, length: blow,
        loud: loud * 0.27, attack: 0.022, hold: true, lowpass: 1500, bus: bus
      });
    });
  }

  const MELODY_SOUNDS = {
    marimba: marimba,
    musicBox: musicBox,
    kalimba: kalimba,
    recorder: recorder,
    pluck: pluck,
    brass: brass
  };

  function playBass(pitch, t, length, bus) {
    tone({
      time: t, wave: "triangle", from: pitch, length: Math.max(0.3, length * 1.1),
      loud: BAND.bass, attack: 0.015, lowpass: 600, bus: bus
    });
  }

  // "strum" is a quick guitar-like brush. "pad" is a long soft cloud.
  // "pluck" is slower fingers on brighter strings. "brass" is a short toot.
  function playChord(chordName, style, t, length, bus) {
    const notes = CHORDS[chordName];
    if (!notes) {
      warnOnce("I do not know the chord " + chordName);
      return;
    }
    notes.forEach(function (name, i) {
      if (style === "pad") {
        tone({
          time: t, wave: "triangle", from: pitchOf(name), length: length + 0.3,
          loud: BAND.chords * 0.8, attack: 0.3, hold: true, lowpass: 900, bus: bus
        });
      } else if (style === "pluck") {
        tone({
          time: t + i * 0.02, wave: "triangle", from: pitchOf(name), length: 0.38,
          loud: BAND.chords * 1.1, lowpass: 2600, bus: bus
        });
      } else if (style === "brass") {
        tone({
          time: t, wave: "sawtooth", from: pitchOf(name), length: 0.17,
          loud: BAND.chords * 0.75, attack: 0.018, hold: true, lowpass: 1700, bus: bus
        });
      } else {
        tone({
          time: t + i * 0.012, wave: "triangle", from: pitchOf(name), length: 0.26,
          loud: BAND.chords, lowpass: 2000, bus: bus
        });
      }
    });
  }

  // A low, soft cloud. It keeps the song company while the band waits.
  function playHush(chordName, t, length, bus) {
    (CHORDS[chordName] || []).forEach(function (name) {
      tone({
        time: t, wave: "triangle", from: pitchOf(name), length: length + 0.4,
        loud: BAND.hush, attack: 0.5, hold: true, lowpass: 800, bus: bus
      });
    });
  }

  function playDrum(letter, t, bus) {
    if (letter === "o") {
      tone({ time: t, from: 130, to: 62, length: 0.2, loud: BAND.drum, bus: bus });
    } else if (letter === "t") {
      tone({ time: t, from: 880, to: 780, length: 0.06, loud: BAND.drum * 0.25, bus: bus });
    } else {
      warnOnce("I do not know the drum letter " + letter);
    }
  }

  // Hands never land at exactly the same moment, so a clap is
  // two quick puffs.
  function playClap(letter, t, bus) {
    if (letter !== "c") {
      warnOnce("I do not know the clap letter " + letter);
      return;
    }
    puff({ time: t, from: 1500, to: 1300, length: 0.03, loud: BAND.claps * 0.7, bus: bus });
    puff({ time: t + 0.014, from: 1400, to: 1000, length: 0.12, loud: BAND.claps, bus: bus });
  }

  function playShaker(letter, t, bus) {
    const loud = letter === "X" ? BAND.shaker * 1.6 : BAND.shaker;
    puff({ time: t, from: 5200, to: 4800, length: 0.06, loud: loud, attack: 0.012, bus: bus });
  }


  // ==========================================================
  //  PART 5: THE MACHINE
  //  You do not need to change anything below here, but you are
  //  welcome to look around.
  // ==========================================================

  let audio = null;        // the browser's sound engine (an AudioContext)
  let speaker = null;      // the very last volume knob
  let mixer = null;        // where music and effects meet
  let effects = null;      // the pipe for sound effects
  let hiss = null;         // one second of random noise, used by puff()

  let muted = loadMuted();
  let paused = false;
  let wakeUpAskedAt = 0;   // when we last asked the browser to start sound

  // ---------- turning on ----------

  // Browsers only allow sound after a key press or a tap.
  function unlock() {
    if (!audio) buildEngine();
    if (!audio || paused) return;
    wakeUp();
  }

  function buildEngine() {
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (!Engine) return;
    try {
      audio = new Engine();
    } catch (problem) {
      audio = null;
      return;
    }
    connectEverything();
    hiss = makeHiss();
    if (paused) quietly(audio.suspend());
    startWantedSong();
    startWantedPlace();
  }

  // music + effects + place -> mixer -> limiter -> speaker knob -> your ears
  function connectEverything() {
    mixer = audio.createGain();
    speaker = audio.createGain();
    speaker.gain.value = speakerLevel();

    // The limiter gently squashes anything too loud. It also makes
    // everything a bit louder, and TOTAL_VOLUME turns that back down.
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 8;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;

    mixer.connect(limiter);
    limiter.connect(speaker);
    speaker.connect(audio.destination);

    effects = makeBus(EFFECTS_VOLUME, 40);
  }

  // A bus is a pipe with a volume knob and a list of what is playing.
  function makeBus(volume, mostVoices) {
    const input = audio.createGain();
    input.gain.value = volume;
    input.connect(mixer);
    return { input: input, voices: [], mostVoices: mostVoices };
  }

  function makeHiss() {
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function wakeUp() {
    if (audio.state === "closed") return;
    wakeUpAskedAt = Date.now();
    quietly(audio.resume());
  }

  // Some browsers hand back a promise. If it fails, that is fine.
  function quietly(promise) {
    if (promise && promise.catch) promise.catch(function () {});
  }

  // ---------- making one sound ----------

  // Options: time, from, to, length, loud, wave, attack, hold, lowpass, bus
  function tone(options) {
    const bus = options.bus || effects;
    const from = options.from;
    const to = options.to || from;
    if (!(from > 0) || !(to > 0)) return;
    if (!(options.loud > 0) || !hasRoom(bus)) return;

    const source = audio.createOscillator();
    source.type = options.wave || "sine";
    slide(source.frequency, from, to, options);

    const parts = [source];
    if (options.lowpass) parts.push(makeFilter("lowpass", options.lowpass));
    startVoice(source, parts, options, bus);
  }

  // Options: time, from, to, length, loud, attack, bus
  function puff(options) {
    const bus = options.bus || effects;
    if (!(options.loud > 0) || !hasRoom(bus)) return;

    const source = audio.createBufferSource();
    source.buffer = hiss;
    source.loop = true;

    const filter = makeFilter("bandpass", options.from);
    slide(filter.frequency, options.from, options.to || options.from, options);
    startVoice(source, [source, filter], options, bus);
  }

  function makeFilter(type, pitch) {
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    filter.Q.value = 0.8;
    return filter;
  }

  function slide(knob, from, to, options) {
    knob.setValueAtTime(from, options.time);
    if (to !== from) {
      knob.exponentialRampToValueAtTime(to, options.time + options.length);
    }
  }

  // Too many sounds at once turn to mush, so each bus has a limit.
  function hasRoom(bus) {
    return bus.voices.length < bus.mostVoices;
  }

  // Joins the parts in a row, adds a volume shape, and presses play.
  function startVoice(source, parts, options, bus) {
    const volume = audio.createGain();
    shapeVolume(volume.gain, options);
    parts.push(volume);
    for (let i = 0; i < parts.length - 1; i++) {
      parts[i].connect(parts[i + 1]);
    }
    volume.connect(bus.input);

    const voice = { source: source, parts: parts };
    bus.voices.push(voice);
    source.onended = function () { removeVoice(bus, voice); };
    source.start(options.time);
    source.stop(options.time + options.length + 0.02);
  }

  // Volume always starts at 0 and ends at 0. A sudden jump would click.
  function shapeVolume(knob, options) {
    const start = options.time;
    const end = start + options.length;
    const attack = Math.min(options.attack || 0.006, options.length * 0.4);
    const loud = options.loud;
    const ending = options.length * (options.hold ? 0.35 : 0.15);

    knob.value = 0;
    knob.setValueAtTime(0, start);
    knob.linearRampToValueAtTime(loud, start + attack);
    if (options.hold) {
      knob.setValueAtTime(loud, end - ending);
    } else {
      // This kind of ramp may never reach 0, so it stops just above it.
      knob.exponentialRampToValueAtTime(loud * 0.02, end - ending);
    }
    knob.linearRampToValueAtTime(0, end);
  }

  function removeVoice(bus, voice) {
    const place = bus.voices.indexOf(voice);
    if (place >= 0) bus.voices.splice(place, 1);
    voice.source.onended = null;
    voice.parts.forEach(function (part) { part.disconnect(); });
    if (bus.once && !bus.voices.length) bus.input.disconnect();
  }

  // ---------- notes ----------

  const NOTE_STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const knownPitches = {};

  // Turns a note name like "A4" into a pitch like 440.
  function pitchOf(name) {
    if (knownPitches[name] === undefined) {
      knownPitches[name] = workOutPitch(name);
    }
    return knownPitches[name];
  }

  function workOutPitch(name) {
    const match = /^([A-G])([#b]?)([1-7])$/.exec(name);
    if (!match) {
      warnOnce("I do not know the note " + name);
      return 0;   // 0 means "play nothing"
    }
    let step = NOTE_STEPS[match[1]];
    if (match[2] === "#") step += 1;
    if (match[2] === "b") step -= 1;
    const stepsFromA4 = step - 9 + (Number(match[3]) - 4) * 12;
    return 440 * Math.pow(2, stepsFromA4 / 12);
  }

  const warned = {};

  function warnOnce(message) {
    if (warned[message]) return;
    warned[message] = true;
    if (window.console) console.warn("sound.js: " + message);
  }

  // ---------- sound effects ----------

  const lastPlayed = {};

  function play(name, amount) {
    const effect = EFFECTS[name];
    if (!effect) {
      warnOnce("there is no sound called " + name);
      return;
    }
    if (!canPlayEffects()) return;
    // The same sound twice in one blink would just be loud.
    const now = audio.currentTime;
    if (now - lastPlayed[name] < 0.03) return;
    lastPlayed[name] = now;
    effect(now + 0.005, zeroToOne(amount));
  }

  // ---------- soft notes and tunes ----------

  let nextWhistleAt = 0;
  let held = null;         // the pipe of the note that stays. The next song makes it fade out

  // One soft note: note("whistle", 2, 0.3), or one that stays: note("hold", 4, 8)
  function note(voice, pitch, seconds) {
    if (!VOICES[voice]) return warnOnce("there is no voice called " + voice);
    if (!canPlayEffects()) return;
    let t = audio.currentTime + 0.005;
    if (voice === "whistle") {
      if (nextWhistleAt - t > WHISTLE_GAP) return;     // one may wait, a whole crowd of them may not
      t = Math.max(t, nextWhistleAt);
      nextWhistleAt = t + WHISTLE_GAP;
    }
    const stays = voice === "hold";
    if (stays) {
      letHeldGo();                                     // only one at a time
      held = makeBus(EFFECTS_VOLUME, 4);
      held.once = true;
    }
    VOICES[voice](ladderPitch(pitch), t, Math.min(stays ? 8 : 2, Number(seconds) || NOTE_SHORT), stays ? held : effects);
  }

  function letHeldGo() {
    const pipe = held;
    held = null;
    if (!pipe || !pipe.voices.length) return;
    pipe.input.gain.setTargetAtTime(0, audio.currentTime, 0.2);
    setTimeout(function () { throwAway(pipe); }, 1200);
  }

  function ladderPitch(pitch) {
    const step = Math.round(Number(pitch) || 0);
    return pitchOf(TUNE_LADDER[Math.max(0, Math.min(TUNE_LADDER.length - 1, step))]);
  }

  // Plays a tune. It tells how many seconds it takes, and it can be
  // stopped. With the sound off it takes just as long, so a picture
  // that shows the notes still fits.
  function tune(list, voice) {
    const notes = (Array.isArray(list) ? list : []).filter(Boolean);
    const play = VOICES[voice || "whistle"] || VOICES.whistle;
    const pipe = canPlayEffects() && notes.length ? makeBus(EFFECTS_VOLUME, 40) : null;
    let seconds = 0;
    if (pipe) pipe.once = true;                        // after the last note it is thrown away
    notes.forEach(function (one) {
      const length = one.long ? NOTE_LONG : NOTE_SHORT;
      if (pipe) play(ladderPitch(one.pitch), audio.currentTime + 0.02 + seconds, length, pipe);
      seconds += length + NOTE_REST;
    });
    return { seconds: seconds, stop: function () { stopTune(pipe); } };
  }

  // Fades out in a blink, so there is no click.
  function stopTune(pipe) {
    if (!pipe || !pipe.voices.length) return;
    pipe.input.gain.setTargetAtTime(0, audio.currentTime, 0.03);
    setTimeout(function () { throwAway(pipe); }, 200);
  }

  function canPlayEffects() {
    if (!audio || muted || paused) return false;
    if (audio.state === "running") return true;
    // Just unlocked: the engine needs a moment to start, so say yes.
    return Date.now() - wakeUpAskedAt < 500;
  }

  function zeroToOne(amount) {
    const number = Number(amount);
    if (amount === undefined || amount === null || isNaN(number)) return 0.5;
    return Math.max(0, Math.min(1, number));
  }

  // ---------- music ----------
  //  A timer wakes up often and plans the notes that come very
  //  soon. Each note gets an exact time from the sound engine's own
  //  clock, so the beat stays steady even if the timer is late.

  //  The same timer plans the birds and bells of the place.

  const TIMER_MS = 40;
  const LOOK_AHEAD = 0.16;          // seconds
  const LOOK_AHEAD_HIDDEN = 1.6;    // timers get sleepy in a hidden tab

  let wantedSong = null;   // the name the game asked for
  let song = null;         // the song that is playing now
  let timer = null;
  let wantedSpeed = 1;     // the speed the game asked for
  let speedNow = 1;        // glides toward wantedSpeed

  function music(name) {
    let nextSong = name || null;
    if (nextSong && !SONGS[nextSong]) {
      warnOnce("there is no song called " + nextSong + " yet, so you hear the studio song");
      nextSong = "studio";
    }
    letHeldGo();
    if (nextSong === wantedSong) return;
    wantedSong = nextSong;
    wantedLight = null;    // a new song starts with the whole band
    if (!audio) return;    // unlock() will start it later
    stopSong();
    startWantedSong();
  }

  function planAhead() {
    if (song) planMusic();
    if (place) planPlace();
  }

  // The timer only runs when there is something to plan.
  function updateTimer() {
    const isNeeded = Boolean(song || place);
    if (isNeeded && !timer) timer = setInterval(planAhead, TIMER_MS);
    if (!isNeeded && timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startWantedSong() {
    if (!wantedSong) return;
    const data = SONGS[wantedSong];
    const tracks = {
      melody: readTrack(data.melody),
      harmony: readTrack(data.harmony),
      bass: readTrack(data.bass),
      chords: readTrack(data.chords),
      sparkle: readTrack(data.sparkle),
      drum: readTrack(data.drum),
      claps: readTrack(data.claps),
      shaker: readTrack(data.shaker)
    };
    tracks.hush = holdChords(tracks.chords);
    song = makeBus(MUSIC_VOLUME * (data.volume || 1), 48);
    song.data = data;
    song.tracks = tracks;
    seatTheBand();
    song.length = tracks.melody.length;
    speedNow = wantedSpeed;
    song.stepSeconds = 60 / data.speed / speedNow;
    song.step = 0;
    song.nextTime = audio.currentTime + 0.12;
    song.firstNoteAt = song.nextTime;
    updateTimer();
    planMusic();
  }

  // Fades the old song out, then throws its parts away.
  function stopSong() {
    if (!song) return;
    const oldSong = song;
    song = null;
    updateTimer();
    oldSong.input.gain.setTargetAtTime(0, audio.currentTime, 0.06);
    setTimeout(function () { throwAway(oldSong); }, 450);
  }

  // Works for an old song and for an old place.
  function throwAway(oldBus) {
    oldBus.input.disconnect();
    oldBus.voices.slice().forEach(function (voice) {
      voice.source.stop();
      removeVoice(oldBus, voice);
    });
    (oldBus.pipes || []).forEach(function (pipe) { pipe.disconnect(); });
  }

  // Turns lines of text into a list of steps.
  // Each step is null, or { name: "C5", steps: 2 }.
  function readTrack(lines) {
    const words = (lines || []).join(" ").split(/\s+/).filter(Boolean);
    const steps = [];
    let current = null;
    words.forEach(function (word) {
      if (word === "_") {
        if (current) current.steps += 1;
        steps.push(null);
      } else {
        current = word === "-" ? null : { name: word, steps: 1 };
        steps.push(current);
      }
    });
    return steps;
  }

  // The same chord again and again becomes one long, soft cloud.
  function holdChords(track) {
    let current = null;
    return track.map(function (chord) {
      if (chord && (!current || chord.name !== current.name)) {
        current = { name: chord.name, steps: 1 };
        return current;
      }
      if (current) current.steps += 1;
      return null;
    });
  }

  function planMusic() {
    if (!song) return;
    followLight();
    const now = audio.currentTime;
    const lookAhead = document.hidden ? LOOK_AHEAD_HIDDEN : LOOK_AHEAD;
    skipMissedSteps(now);
    while (song.nextTime < now + lookAhead) {
      playStep(song.step, song.nextTime);
      song.step += 1;
      song.nextTime += song.stepSeconds;
      glideSpeed();
    }
  }

  // 1 is normal and 1.15 is a little faster. Only the time between
  // the notes changes, so the tune stays at the same pitch.
  // The speed stays like this until you call setSpeed again.
  function setSpeed(amount) {
    const number = Number(amount);
    if (!(number > 0)) return;
    wantedSpeed = Math.max(0.5, Math.min(2, number));
  }

  // Where are we in the beat of the song that is playing?
  // since = seconds after the last beat, every = seconds between beats,
  // count = 0, 1, 2, 3 and then 0 again.
  // Gives back null when no song is playing.
  function beat() {
    if (!song || !audio || audio.state !== "running") return null;
    const steps = song.stepSeconds * 2 < 0.42 ? 4 : 2;     // fast songs count every 4 steps
    const place = song.step - (song.nextTime - audio.currentTime) / song.stepSeconds;
    const part = ((place % steps) + steps) % steps;
    const count = Math.max(0, Math.floor(place / steps)) % 4;
    return { since: part * song.stepSeconds, every: steps * song.stepSeconds, count: count };
  }

  // Each step moves part of the way there, so the beat never jumps.
  // It takes about one second.
  function glideSpeed() {
    const gap = wantedSpeed - speedNow;
    if (gap === 0) return;
    const share = 1 - Math.exp(-song.stepSeconds / 0.35);
    speedNow = Math.abs(gap) < 0.002 ? wantedSpeed : speedNow + gap * share;
    song.stepSeconds = 60 / song.data.speed / speedNow;
  }

  // If the computer was busy, jump ahead instead of playing
  // all the missed notes in one big crash.
  function skipMissedSteps(now) {
    if (song.nextTime >= now) return;
    const missed = Math.ceil((now - song.nextTime) / song.stepSeconds);
    song.step += missed;
    song.nextTime += missed * song.stepSeconds;
  }

  function playStep(step, t) {
    const parts = song.parts;
    const stepSeconds = song.stepSeconds;
    const melody = nextNote("melody", step, t);
    const harmony = nextNote("harmony", step, t);
    const bass = nextNote("bass", step, t);
    const chord = nextNote("chords", step, t);
    const sparkle = nextNote("sparkle", step, t);
    const drum = nextNote("drum", step, t);
    const claps = nextNote("claps", step, t);
    const shaker = nextNote("shaker", step, t);
    const hush = nextNote("hush", step, t);

    if (melody) {
      const playMelody = MELODY_SOUNDS[song.data.melodySound] || marimba;
      const loud = BAND.melody * (0.88 + Math.random() * 0.12);
      playMelody(pitchOf(melody.name), t, melody.steps * stepSeconds, loud, parts.melody);
    }
    if (harmony) {
      const playHarmony = MELODY_SOUNDS[song.data.harmonySound] || marimba;
      playHarmony(pitchOf(harmony.name), t, harmony.steps * stepSeconds, BAND.harmony, parts.harmony);
    }
    if (bass) playBass(pitchOf(bass.name), t, bass.steps * stepSeconds, parts.bass);
    if (chord) playChord(chord.name, song.data.chordSound, t, chord.steps * stepSeconds, parts.chords);
    if (drum) playDrum(drum.name, t, parts.drum);
    if (claps) playClap(claps.name, t, parts.claps);
    if (shaker) playShaker(shaker.name, t, parts.shaker);
    if (sparkle && isSecondTimeAround(step)) {
      musicBox(pitchOf(sparkle.name), t, stepSeconds, BAND.sparkle, parts.sparkle);
    }
    if (hush) playHush(hush.name, t, hush.steps * stepSeconds, parts.hush);
  }

  // What does this part play now? Nothing, if nobody can hear it.
  function nextNote(name, step, t) {
    return isAwake(song.parts[name], t) ? noteAt(song.tracks[name], step) : null;
  }

  // Short tracks wrap around to their own beginning.
  function noteAt(track, step) {
    return track.length ? track[step % track.length] : null;
  }

  function isSecondTimeAround(step) {
    return Math.floor(step / song.length) % 2 === 1;
  }

  // ---------- the light ----------
  //  Each part of the band has its own small pipe with a volume
  //  knob. Turning the knobs slowly lets the parts come and go
  //  while the song just keeps playing.
  //
  //    melody, chords, drum ... -> blanket -> song -> mixer
  //    shaker ------------------------------> song

  let wantedLight = null;   // 0 to 1, or null for "always the whole band"

  // 0 is the Hush: almost no music. 1 is everybody. The game can call
  // this as often as it likes. Call it after music(), because a new
  // song always starts with the whole band.
  function setLight(amount) {
    const isNumber = amount !== null && amount !== undefined && !isNaN(Number(amount));
    wantedLight = isNumber ? zeroToOne(amount) : null;
    if (song && !hasStarted()) followLight();     // later on, the timer does this
  }

  function lightNow() {
    return wantedLight === null ? 1 : wantedLight;
  }

  function seatTheBand() {
    song.blanket = makeFilter("lowpass", highestPitch());
    song.blanket.connect(song.input);
    song.blanketLight = -1;     // not set yet
    song.nextBlanketAt = 0;
    song.pipes = [song.blanket];
    song.parts = {};
    Object.keys(JOINING).forEach(function (name) {
      const pipe = audio.createGain();
      // A shaker is so high that the blanket would hide all of it.
      pipe.connect(name === "shaker" ? song.input : song.blanket);
      song.pipes.push(pipe);
      // All the parts share one list of voices, so the limit still works.
      song.parts[name] = {
        input: pipe, voices: song.voices, mostVoices: song.mostVoices,
        hasJoined: null, volume: 1, quietAt: 0
      };
    });
  }

  // Half the sample rate is the highest pitch a computer can play.
  // A lowpass filter that is set to it changes nothing at all.
  function highestPitch() {
    return audio.sampleRate / 2;
  }

  function followLight() {
    const light = song.data.steady ? 1 : lightNow();
    Object.keys(JOINING).forEach(function (name) { followWithPart(name, light); });
    followWithBlanket(light);
  }

  function followWithPart(name, light) {
    const part = song.parts[name];
    const rule = JOINING[name];
    // It leaves a bit later than it joins, so it never flickers.
    const joinsAt = part.hasJoined ? rule.joinsAt - 0.05 : rule.joinsAt;
    const joins = light >= joinsAt;
    if (joins === part.hasJoined) return;
    part.hasJoined = joins;
    part.volume = joins ? rule.after : rule.before;
    part.quietAt = hasStarted() ? audio.currentTime + 1.5 : 0;     // keep playing while it fades
    turnKnob(part.input.gain, part.volume);
  }

  function followWithBlanket(light) {
    const change = Math.abs(light - song.blanketLight);
    const isAtTheEnd = light === 0 || light === 1;
    if (change === 0 || (change < 0.01 && !isAtTheEnd)) return;
    if (hasStarted() && audio.currentTime < song.nextBlanketAt) return;   // ten times a second is plenty
    song.nextBlanketAt = audio.currentTime + 0.1;
    song.blanketLight = light;
    const pitch = BLANKET_PITCH * Math.pow(highestPitch() / BLANKET_PITCH, light);
    turnKnob(song.blanket.frequency, pitch);
  }

  // Before the first note nobody can hear a jump, so be quick.
  // After that, glide there in about one second.
  function turnKnob(knob, value) {
    if (hasStarted()) {
      knob.setTargetAtTime(value, audio.currentTime, 0.3);
    } else {
      knob.cancelScheduledValues(0);
      knob.setValueAtTime(value, audio.currentTime);
    }
  }

  function hasStarted() {
    return audio.currentTime >= song.firstNoteAt;
  }

  // A part that is silent does not need to play its notes.
  function isAwake(part, t) {
    return part.volume > 0 || t < part.quietAt;
  }

  // ---------- the place ----------

  const MURMUR_SECONDS = 5;
  const MURMUR_RATE = 22050;    // half the usual detail is plenty for a soft hum

  let wantedPlace = null;       // the name the game asked for
  let place = null;             // the place we can hear now
  const loops = {};             // each hum is made once and then kept

  function setPlace(name) {
    const nextPlace = name || null;
    const isKnown = nextPlace === null || Object.prototype.hasOwnProperty.call(PLACES, nextPlace);
    if (!isKnown) warnOnce("there is no place called " + nextPlace + ", so it stays quiet");
    const next = isKnown ? nextPlace : null;
    if (next === wantedPlace) return;
    wantedPlace = next;
    if (!audio) return;         // unlock() will start it later
    stopPlace();
    startWantedPlace();
  }

  // a long loop of noise -> filter -> hum knob -> place -> mixer
  function startWantedPlace() {
    if (!wantedPlace) return;
    const data = PLACES[wantedPlace];
    const now = audio.currentTime;
    place = makeBus(0, 16);
    place.input.gain.setTargetAtTime(PLACE_VOLUME, now, 0.6);
    place.data = data;

    const source = audio.createBufferSource();
    source.buffer = loopOf(data.sound);
    source.loop = true;
    const filter = makeFilter(data.shape, data.pitch);
    const hum = audio.createGain();
    hum.gain.value = humLevel(data);
    source.connect(filter);
    filter.connect(hum);
    hum.connect(place.input);
    source.start(now);
    // It counts as a voice, so throwAway() cleans it up too.
    place.voices.push({ source: source, parts: [source, filter, hum] });

    place.hum = hum;
    place.filter = filter;
    place.nextSwell = now + 1;
    place.little = (data.little || []).map(function (little) {
      return { data: little, next: now + 1 + little.every * Math.random() };
    });
    updateTimer();
  }

  function stopPlace() {
    if (!place) return;
    const oldPlace = place;
    place = null;
    updateTimer();
    oldPlace.input.gain.setTargetAtTime(0, audio.currentTime, 0.2);
    setTimeout(function () { throwAway(oldPlace); }, 1200);
  }

  function planPlace() {
    const now = audio.currentTime;
    const soon = now + (document.hidden ? LOOK_AHEAD_HIDDEN : LOOK_AHEAD);
    if (now >= place.nextSwell) swell(now);
    place.little.forEach(function (little) {
      if (little.next > soon) return;
      if (little.next >= now) playLittle(little.data, little.next);
      little.next = Math.max(now, little.next) + little.data.every * (0.5 + Math.random());
    });
  }

  function playLittle(data, t) {
    if (lightNow() < (data.light || 0)) return;
    const notes = data.notes || ["C5"];
    const name = notes[Math.floor(Math.random() * notes.length)];
    LITTLE_SOUNDS[data.sound](t, pitchOf(name), place);
  }

  // Every few seconds the hum gets a little louder or softer,
  // and a little brighter or darker. Nothing outside ever sits still.
  function swell(now) {
    const data = place.data;
    place.nextSwell = now + 1.5 + Math.random() * 2;
    place.hum.gain.setTargetAtTime(humLevel(data), now, 0.8);
    const wander = 1 + data.swell * (Math.random() - 0.5) * 0.6;
    place.filter.frequency.setTargetAtTime(data.pitch * wander, now, 0.8);
  }

  // More light means more people, and more people murmur more.
  function humLevel(data) {
    const people = 1 - data.grows + data.grows * lightNow();
    return data.loud * people * (1 - data.swell * Math.random());
  }

  // ---------- making the long hums ----------

  function loopOf(kind) {
    if (!loops[kind]) loops[kind] = makeLoop(kind);
    return loops[kind];
  }

  function makeLoop(kind) {
    const howMany = MURMUR_RATE * MURMUR_SECONDS;
    const buffer = audio.createBuffer(1, howMany, MURMUR_RATE);
    const samples = buffer.getChannelData(0);
    if (kind === "murmur") {
      for (let i = 0; i < 12; i++) addTalker(samples, 95 + i * 13);
    } else {
      fillWithAir(samples, kind === "fan" ? 0.35 : 0);
    }
    return buffer;
  }

  // Noise. A fan makes it go hum-hum-hum, four times a second.
  function fillWithAir(samples, fan) {
    const turns = 4 * MURMUR_SECONDS * 2 * Math.PI / samples.length;
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * (1 - fan + fan * Math.sin(i * turns));
    }
  }

  // One person who talks and talks, but says no real words: every
  // syllable is a buzz that rings in a mouth of another shape.
  function addTalker(samples, voicePitch) {
    const start = Math.floor(Math.random() * samples.length);
    let at = 0;
    while (at < samples.length) {
      const length = Math.floor(MURMUR_RATE * (0.12 + Math.random() * 0.16));
      const isTalking = Math.random() < 0.7 && at + length < samples.length;
      if (isTalking) addSyllable(samples, start + at, length, voicePitch * (0.9 + Math.random() * 0.25));
      at += length;
    }
  }

  function addSyllable(samples, start, length, voicePitch) {
    const mouth = 280 + Math.random() * 520;                         // the pitch that rings
    const ring = 0.975;                                              // how long it rings
    const turn = 2 * ring * Math.cos(2 * Math.PI * mouth / MURMUR_RATE);
    let last = 0, beforeLast = 0, buzz = 0;
    for (let i = 0; i < length; i++) {
      buzz += voicePitch / MURMUR_RATE;
      let push = (Math.random() - 0.5) * 0.04;                       // a bit of breath
      if (buzz >= 1) { buzz -= 1; push += 1; }                       // one tap of the voice
      const now = push + turn * last - ring * ring * beforeLast;
      beforeLast = last;
      last = now;
      const part = i / length;
      const shape = 4 * part * (1 - part);                           // soft start, soft end
      samples[(start + i) % samples.length] += now * shape * shape * 0.035;
    }
  }

  // ---------- pause and mute ----------

  function speakerLevel() {
    return muted || paused ? 0 : TOTAL_VOLUME;
  }

  // Glides to the new volume in a blink, so there is no click.
  function updateSpeaker() {
    if (audio) speaker.gain.setTargetAtTime(speakerLevel(), audio.currentTime, 0.015);
  }

  function setPaused(value) {
    const wantsPause = Boolean(value);
    if (wantsPause === paused) return;
    paused = wantsPause;
    if (!audio) return;
    if (paused) {
      updateSpeaker();
      setTimeout(freezeIfPaused, 90);   // fade out first, then freeze
    } else {
      wakeUp();
      updateSpeaker();
    }
  }

  function freezeIfPaused() {
    if (paused && audio.state !== "closed") quietly(audio.suspend());
  }

  function toggleMute() {
    muted = !muted;
    saveMuted();
    updateSpeaker();
    return muted;
  }

  // Remembers the mute button for next time.
  function loadMuted() {
    try {
      return window.localStorage.getItem("brinco-muted") === "yes";
    } catch (problem) {
      return false;
    }
  }

  function saveMuted() {
    try {
      window.localStorage.setItem("brinco-muted", muted ? "yes" : "no");
    } catch (problem) {
      // Some browsers do not allow saving. That is okay.
    }
  }

  // ---------- what the rest of the game can use ----------

  window.Sound = {
    unlock: unlock,
    play: play,
    note: note,
    tune: tune,
    music: music,
    setLight: setLight,
    place: setPlace,
    setSpeed: setSpeed,
    beat: beat,
    setPaused: setPaused,
    toggleMute: toggleMute,
    get muted() { return muted; },
    get paused() { return paused; }
  };
})();
