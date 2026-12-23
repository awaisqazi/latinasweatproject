// ============================================================
//  PLUGS: little sockets all over the game.
//  A new part (clothes, lights, contests) plugs in here, and
//  nobody has to change the old files again.
//
//    plugIn("woke", (world, g, one) => { ... });      somebody woke up
//
//  Nothing plugged in? Then nothing happens, and the game is as before.
// ============================================================

// PLUGS: what is plugged in at each place.   PLUG_PAGES: pages of your own, by their scene. PLUG_PAGES.closet = (clock, passed) => { ... }
// ROOM_NEWS: new things for My room.
const PLUGS = {}, PLUG_PAGES = {}, ROOM_NEWS = [];

// These places are asleep where the story is hard. The others are "bank", "go", "card", "wall" and "floor".
const IN_PLAY = ["step", "bell", "woke", "breathed", "lantern", "good", "room", "overRoom", "ready"];
const HARD_ROOMS = ["nextpageRow"];                      // the award comes home. The other quiet rooms say it themselves (calm: true)
const HARD_LEVELS = ["ddlm"];                            // the fence and the altar stand in the middle of this level, and the level itself is not calm
const QUIET_AFTER = ["fall", "doors", "ddlm"];           // after these chapters My room has no news

// The friend who comes along in each chapter. She is always one of the ready-made heroes, never a real person.
const FRIENDS_AT = { villita: "liga", parks: "enrolla", studio: "chiqui", training: "liga", lawn: "retumbo", loud: "nanapesa", graduation: "cuenco",
                     sweatfest: "chiqui", wall: "enrolla", gala: "retumbo", popups: "nanapesa", muralpark: "abani" };

// ---------- plugs ----------

// Is this a place where nobody counts, pays or races? The fall, The Doors Stayed Open, all of Día de los Muertos, and the award.
function isHard() {
  const room = Rooms.now();
  if (room && room.how.home) return false;                              // you opened this room in My room. The Story only waits behind it, and its chapter has no say here
  if (isCalmNow() || room && HARD_ROOMS.includes(room.id)) return true;
  if (Story.isOn()) return HARD_LEVELS.includes(Story.now().lamp);      // the lamp knows it best. Behind the pages of a chapter there is still the level you played before
  return !room && Boolean(world) && HARD_LEVELS.includes(world.id) && ["play", "pause", "card", "over", "won", "turn"].includes(scene);
}

function plugIn(place, action) { (PLUGS[place] = PLUGS[place] || []).push(action); }

function runPlugs(place, ...things) {
  if (!PLUGS[place] || IN_PLAY.includes(place) && isHard()) return;
  for (const action of PLUGS[place]) action(...things);
}

// ---------- one new thing for each visit to My room ----------

//   ROOM_NEWS.push({ id: "rail", big: true, ready: () => true, words: "a shirt!", hello: "Look! A shirt for you.", toast: "New in My room: clothes for you!" });
// words: on the button "My room". hello: what you read in the room. toast: on the first screen, only if you played before. No toast? Then leave it out.
// picture: (brush, wide, tall) => { ... } paints it small on the button "My room" of the first screen. No picture? Then the button only shines.

// Did this thing come to your room already? Then you can see it and touch it.
function hasCome(id) { return boxes.story.seen.includes("room:" + id); }

// Were you in a hard chapter last? Or is it the last lamp you lit, or the chapter you are in the middle of? Then My room is quiet: no news, and nothing shines.
function isQuiet() {
  // The chapter where you were last. The Story knows it best: on the first pages of a chapter there is no level and no room yet.
  // Did a level or a room begin after you left the Story, in Quick play? Then there is a new world, and that one counts.
  function lastPlace() {
    if (Story.isOn()) return Story.now().lamp;
    if (Story.left.world === world) return Story.left.lamp;
    if (!world) return "";
    const { chapter, lamp } = ROOMS[world.id] || LEVELS.find(level => level.id === world.id) || {};
    return chapter || lamp || world.id;
  }
  const { done, lamp, stepName } = boxes.story, last = [lastPlace()];
  if (Story.whereNow()) last.push(done[done.length - 1], stepName && lamp);      // all lamps shine? Then only the last place counts, or it would be quiet for ever
  return last.some(id => QUIET_AFTER.includes(id));
}

// The next new thing, or null. The big ones come first.
function roomNews() {
  if (afterHome || homePlace() === "boxes" || isQuiet()) return null;              // nothing in a visit of the Story, and nothing on moving day
  const isNew = one => !hasCome(one.id) && one.ready();
  return ROOM_NEWS.find(one => one.big && isNew(one)) || ROOM_NEWS.find(isNew) || null;
}

// You walk in. What is new now? It counts as met, and next time it is the turn of the next one.
function meetRoomNews() {
  roomNews.now = roomNews();
  if (!roomNews.now) return;
  boxes.story.seen.push("room:" + roomNews.now.id);
  keepBox("story");
}

// You played before, and something new waits in your room? Then the first screen says it, once.
// Another message is there already? Then this one comes after it. You left before that? Then it comes next time.
addEventListener("load", () => {
  const one = roomNews(), said = () => boxes.story.seen.includes("toast:" + one.id);
  if (!one || !one.toast || scene !== "title" || said()) return;
  toast(one.toast, "title", () => openHome(), () => {
    if (scene !== "title" || said()) return;
    boxes.story.seen.push("toast:" + one.id);
    keepBox("story");
  });
});

// ---------- one table of friends ----------

// Who comes along in this chapter? Are you her today? Then the next one comes. "" means nobody: that is a quiet chapter.
function friendAt(chapter, you) {
  const all = ["liga", "enrolla", "nanapesa", "cuenco", "chiqui", "retumbo", "abani"], friend = FRIENDS_AT[chapter] || "";
  return friend && friend === you ? all[(all.indexOf(friend) + 1) % all.length] : friend;
}
