// ============================================================
//  TWEAKS: the fun numbers!
//  Change a number or a color, save the file, refresh the game.
//  You can't break anything for good. Undo brings it back.
// ============================================================

window.TWEAKS = {

  // ---------- names ----------
  gameName:   "LSP Quest", // the big words on the first screen
  mascotName: "Xochi",     // the LSP logo, come to life. Say it "SO-chee"

  // ---------- the wooden top ----------
  heroName:   "Trompo",
  bodyColor:  "#e4572e",   // main paint color
  stripeColor:"#ffd23f",   // painted stripe
  woodColor:  "#c98a4b",   // wooden top and tip
  scarfColor: "#17b890",   // the string that trails behind

  // Want a different hero? Tap "Quick play" in the game. There you can pick one, make one or draw one.

  // ---------- moving ----------
  runSpeed:   430,   // top running speed
  runPower:   900,   // how fast you get up to speed
  jumpPower:  690,   // bigger = higher jump
  gravity:    1900,  // smaller = floaty like the moon
  jumpsInAir: 1,     // extra jumps after leaving the ground

  // ---------- spinning ----------
  launchSpeed: 950,  // full power wind-up launch
  windUpTime:  0.7,  // seconds to reach full power
  drillSpeed:  900,  // how fast the drill goes down

  // ---------- hearts and coins ----------
  hearts:      3,    // hearts you start with
  coinsPerHeart: 50, // collect this many to win a heart
  coinsInPinata: 12, // coins that burst out of a pinata

  // ---------- baddies ----------
  enemySpeed:  1,    // 0.5 = sleepy, 2 = wild

  // ---------- cheats ----------
  cantGetHurt: false,  // change to true to be invincible
  startLevel:  0,      // 1 to 9 jumps right to that level. 0 = where you left off

  // ---------- the story ----------
  showWall:   true     // false tells the chapter without the wall in the middle of the room. Then it is called "Full House"
};
