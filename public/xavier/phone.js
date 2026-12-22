// phone.js: keeps a phone's own tricks out of the game.
// Phones are made for reading: tap twice fast and the page zooms in, hold a finger down and a
// magnifier pops up, swipe from the edge and you leave the page. All of those would ruin a jump!
// The game and Puppet Studio both use this file.

const Phone = (() => {
  const GAME_ONLY = "#screen, #touch, #page";            // fingers here belong to the game, never to the phone
  const LEAVE_ALONE = "input:not([type=range]), label.button, #oops";      // typing and picking files need the phone's help
  const FAST = 500;                                      // two taps closer than this (in milliseconds) could zoom
  const ours = { passive: false };                       // tells the browser: we might say no to this touch
  let start = null, lastTap = -FAST;

  // Zoomed in anyway? Then we step aside, so a double tap or a pinch can zoom back out.
  const zoomedIn = () => Boolean(window.visualViewport) && visualViewport.scale > 1.01;

  function isGame(spot) {
    return Boolean(spot.closest(GAME_ONLY)) || spot.matches('body[data-scene="play"]');      // body: the empty space around the picture
  }

  addEventListener("touchstart", event => {
    const finger = event.changedTouches[0];
    start = { x: finger.clientX, y: finger.clientY };
    if (event.cancelable && !zoomedIn() && isGame(event.target)) event.preventDefault();
  }, ours);

  // In the menus a finger may still tap and scroll. Only the second of two fast taps is special.
  addEventListener("touchend", event => {
    const finger = event.changedTouches[0], spot = event.target;
    const isTap = start && Math.hypot(finger.clientX - start.x, finger.clientY - start.y) < 12;
    const isFast = event.timeStamp - lastTap < FAST;
    lastTap = isTap ? event.timeStamp : -FAST;
    if (!isTap || !isFast || !event.cancelable || zoomedIn() || spot.closest(LEAVE_ALONE)) return;
    event.preventDefault();                              // no zoom, but now the phone won't click either...
    const button = spot.closest("button, a") || spot;
    if (!isGame(spot) && button.click) button.click();   // ...so we click for it
  }, ours);

  addEventListener("touchmove", event => {
    if (event.cancelable && !zoomedIn() && isGame(event.target)) event.preventDefault();     // no scrolling while playing
  }, ours);
  addEventListener("dblclick", event => event.preventDefault());
  addEventListener("gesturestart", event => { if (!zoomedIn()) event.preventDefault(); });    // no pinching on an iPhone

  function checkZoom() { document.documentElement.classList.toggle("zoomed", zoomedIn()); }
  if (window.visualViewport) visualViewport.addEventListener("resize", checkZoom);
  checkZoom();
  return { zoomedIn };
})();
window.Phone = Phone;
