// ============================================================
//  SOUND: all the music and noises in the game.
//  There are no sound files. The computer makes every sound
//  from scratch by wiggling the speaker very fast.
//
//  Part 1: the tunes        (the fun part, change these!)
//  Part 2: volume numbers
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
  //  volume (if you add it) makes one song softer: 0.5 is half.
  //  melodySound and harmonySound can be marimba, musicBox,
  //  kalimba, recorder, pluck or brass.
  //  chordSound can be strum, pad, pluck or brass.
  // ==========================================================

  const SONGS = {

    // ---------- title screen: a slow, dreamy spin ----------
    title: {
      speed: 186,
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


  // ==========================================================
  //  PART 2: VOLUME NUMBERS
  //  0 is silent. Small changes go a long way, so go easy:
  //  somebody may be wearing headphones!
  // ==========================================================

  const TOTAL_VOLUME = 0.7;
  const EFFECTS_VOLUME = 0.9;
  const MUSIC_VOLUME = 0.28;

  // How loud each instrument in the band is.
  const BAND = {
    melody: 0.30,
    harmony: 0.13,
    bass: 0.30,
    chords: 0.07,
    sparkle: 0.09,
    drum: 0.30,
    claps: 0.26,
    shaker: 0.05
  };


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
  }

  // music + effects -> mixer -> limiter -> speaker knob -> your ears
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
    if (!canPlayEffects()) return;
    const effect = EFFECTS[name];
    if (!effect) {
      warnOnce("there is no sound called " + name);
      return;
    }
    // The same sound twice in one blink would just be loud.
    const now = audio.currentTime;
    if (now - lastPlayed[name] < 0.03) return;
    lastPlayed[name] = now;
    effect(now + 0.005, zeroToOne(amount));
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

  const TIMER_MS = 40;
  const LOOK_AHEAD = 0.16;          // seconds
  const LOOK_AHEAD_HIDDEN = 1.6;    // timers get sleepy in a hidden tab

  let wantedSong = null;   // the name the game asked for
  let song = null;         // the song that is playing now
  let timer = null;
  let wantedSpeed = 1;     // the speed the game asked for
  let speedNow = 1;        // glides toward wantedSpeed

  function music(name) {
    const nextSong = name || null;
    if (nextSong && !SONGS[nextSong]) {
      warnOnce("there is no song called " + nextSong);
      return;
    }
    if (nextSong === wantedSong) return;
    wantedSong = nextSong;
    if (!audio) return;    // unlock() will start it later
    stopSong();
    startWantedSong();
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
    song = makeBus(MUSIC_VOLUME * (data.volume || 1), 48);
    song.data = data;
    song.tracks = tracks;
    song.length = tracks.melody.length;
    speedNow = wantedSpeed;
    song.stepSeconds = 60 / data.speed / speedNow;
    song.step = 0;
    song.nextTime = audio.currentTime + 0.12;
    timer = setInterval(planMusic, TIMER_MS);
    planMusic();
  }

  // Fades the old song out, then throws its parts away.
  function stopSong() {
    if (!song) return;
    clearInterval(timer);
    const oldSong = song;
    song = null;
    oldSong.input.gain.setTargetAtTime(0, audio.currentTime, 0.06);
    setTimeout(function () { throwAway(oldSong); }, 450);
  }

  function throwAway(oldSong) {
    oldSong.input.disconnect();
    oldSong.voices.slice().forEach(function (voice) {
      voice.source.stop();
      removeVoice(oldSong, voice);
    });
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

  function planMusic() {
    if (!song) return;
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
  // since = seconds after the last beat, every = seconds between beats.
  // Gives back null when no song is playing.
  function beat() {
    if (!song || !audio || audio.state !== "running") return null;
    const steps = song.stepSeconds * 2 < 0.42 ? 4 : 2;     // fast songs count every 4 steps
    const place = song.step - (song.nextTime - audio.currentTime) / song.stepSeconds;
    const part = ((place % steps) + steps) % steps;
    return { since: part * song.stepSeconds, every: steps * song.stepSeconds };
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
    const tracks = song.tracks;
    const stepSeconds = song.stepSeconds;
    const melody = noteAt(tracks.melody, step);
    const harmony = noteAt(tracks.harmony, step);
    const bass = noteAt(tracks.bass, step);
    const chord = noteAt(tracks.chords, step);
    const sparkle = noteAt(tracks.sparkle, step);
    const drum = noteAt(tracks.drum, step);
    const claps = noteAt(tracks.claps, step);
    const shaker = noteAt(tracks.shaker, step);

    if (melody) {
      const playMelody = MELODY_SOUNDS[song.data.melodySound] || marimba;
      const loud = BAND.melody * (0.88 + Math.random() * 0.12);
      playMelody(pitchOf(melody.name), t, melody.steps * stepSeconds, loud, song);
    }
    if (harmony) {
      const playHarmony = MELODY_SOUNDS[song.data.harmonySound] || marimba;
      playHarmony(pitchOf(harmony.name), t, harmony.steps * stepSeconds, BAND.harmony, song);
    }
    if (bass) playBass(pitchOf(bass.name), t, bass.steps * stepSeconds, song);
    if (chord) playChord(chord.name, song.data.chordSound, t, chord.steps * stepSeconds, song);
    if (drum) playDrum(drum.name, t, song);
    if (claps) playClap(claps.name, t, song);
    if (shaker) playShaker(shaker.name, t, song);
    if (sparkle && isSecondTimeAround(step)) {
      musicBox(pitchOf(sparkle.name), t, stepSeconds, BAND.sparkle, song);
    }
  }

  // Short tracks wrap around to their own beginning.
  function noteAt(track, step) {
    return track.length ? track[step % track.length] : null;
  }

  function isSecondTimeAround(step) {
    return Math.floor(step / song.length) % 2 === 1;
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
    music: music,
    setSpeed: setSpeed,
    beat: beat,
    setPaused: setPaused,
    toggleMute: toggleMute,
    get muted() { return muted; }
  };
})();
