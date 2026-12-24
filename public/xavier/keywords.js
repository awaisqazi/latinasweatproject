// ============================================================
//  WORDS FOR KEYS
//  The rooms talk about thumbs: "Tap", "Slide", "Pull down".
//  Do you play with a keyboard? Then the same line talks about keys.
//  It is changed only while it is painted. So when you go from the
//  glass to the keys, the line you are reading changes at once.
//
//  Try this: add your own line. First what the room says, then the keys.
// ============================================================

const ROOM_KEYS = [
  // whole lines first, then the small pieces
  ["Press, slide right and hold.", "Hold the right arrow."],
  ["Keep your thumb down.", "Hold the right arrow."],
  ["Thumb down. Don't let go!", "Hold Space. Don't let go!"],
  ["Lift your thumbs", "Let go of the keys"],
  ["Tap, flick or pull down.", "Press Space, the right arrow or Down."],
  ["Flick to turn the page.", "Press the right arrow to turn the page."],
  ["Pull down to fold.", "Press Down to fold."],
  ["Pull down and hold.", "Hold Down."],
  ["Pull and hold.", "Hold Down, then let go."],
  ["Pull, hold.", "Hold Down."],
  ["Hold to breathe in.", "Hold Space to breathe in."],
  ["Tap a door.", "Pick a door with the arrows. Then Space."],
  ["Tap a chalk door.", "Pick a door with the arrows. Then Space."],
  ["Tap a hat to wear.", "Pick a hat with the arrows. Then Space."],
  ["Tap a spot.", "Pick a spot with the arrows. Then Space."],
  ["Tap a mat. It turns.", "Press Space. The mat turns."],
  ["Tap a bell.", "Press Space to ring a bell."],
  ["Tap the pot.", "Press Space for the pot."],
  ["Tap them!", "Go there with the arrows. Then Space!"],
  ["Tap the little space.", "Press Space to let them in."],
  ["Tap both little spaces.", "Press Space two times to let them in."],
  ["Slide your mat over.", "Press an arrow to move your mat."],
  ["Slide a mat over.", "Press an arrow to move a mat."],
  ["Slide it in the box.", "Press Space. Then again, to put it in the box."],
  ["Slide to fold.", "Press the right arrow to fold."],
  ["Slide to unroll two mats.", "Press Space two times to unroll a mat."],
  ["Slide two mats out.", "Press Space to take a mat, and again to give it."],
  ["Slide your card to her.", "Press Space two times to give her your card."],
  ["Slide to hang it up.", "Press Space two times to hang it up."],
  ["Tap to ", "Press Space to "],
  ["Tap for ", "Press Space for "]
];

function keyWords(text) {
  return ROOM_KEYS.reduce((now, [thumb, keys]) => now.includes(thumb) ? now.replace(thumb, keys) : now, String(text));
}
