// ============================================================
//  HER STORY: every sentence about Margarita's own life. TRIMMED FOR THE WEBSITE.
//  She is a real person. Every sentence here comes from what she said in public, or from the news.
//  Change one only with a public source.
//  A few lines are only the picture of this game.
// ============================================================

const HER = herTable({
  princess: "It starts on Halloween night, 1993. A three year old in a princess dress was on her way to Chicago.",
  airplane: "Then came an airplane, her very first. In Chicago, her dad was waiting.",
  magic: "To her, the plane felt like magic.",
  herName: "Her name is Margarita. She grew up in Little Village, and Chicago was home.",
  officeDoor: "She finished college. But the office door said: no work paper, no job.",
  flyer: "Then one day, on a city bus, she saw a flyer. One week of yoga!",
  grayPlant: "So she went. It was a big yoga place, and even the plant was gray.",
  foundYoga: "That is how she found yoga.",
  notThere: "She looked around the room. Her neighbors were not there.",
  bringHome: "She learned every move. And she knew her job: bring yoga home.",
  daca: "One day she got a paper called DACA. It let her work.",
  engineer: "She is a software engineer, and a yoga teacher. Here she is, at the front.",
  sameWords: "She ended her classes with the same words.",
  dreamer: "She is a Dreamer. She came here as a kid, and this is home.",
  herBlocks: "Little Village. She grew up on these blocks.",
  oneBag: "So she brought the class to them. She could bring one bag.",
  noPapers: "In her class, nobody asks where you are from. Nobody asks for papers.",
  cameBack: "Same room. She came back.",
  newBook: "In 2023 there was something new in her bag. A book she wrote herself.",
  readIt: "She read it to kids who had just arrived.",
  yourHome: "She wanted them to know: this city can be your home, too.",
  mothersDay: "It began as a Mother's Day present for her mom. She taught extra yoga classes to pay for it.",
  bookMoney: "The money from the book was for people who came looking for a safe place.",
  likeHerStreet: "This room looks like her street.",
  firstClass: "The first class of new teachers started that summer.",
  haveARoom: "Now they have a room. She rolls out a mat for each one.",
  stillYourLight: "She is your teacher now. And I'm still your light.",
  twoNights: "Halloween night, 1993. A little girl in a princess dress was on her way to this city, and her dad was waiting.",
  oneSentence: "Your teacher ended her classes with one sentence. What's yours?",
  holdsOneOpen: "Once, a door stayed shut for her. Now she holds one open.",
  rememberGray: "Remember the gray room? This room has space for her street.",
  microphone: "That's the training YOU did! Then Margarita went up to the microphone.",
  about: "She leads the studio. She is an engineer too, and she wrote a children's book!",
  said: herTable({
    A: {"words":"“You just took a class by an immigrant that lives here in Chicago.”","under":"Margarita, at the end of the classes she taught at a big yoga chain.","small":"The gray room in this game is made up."},
    B: {"words":"“The power of the people is we have 20,000 square feet to flow.”","under":"Margarita, at the ribbon cutting."},
    C: [{"words":"“This award belongs to the women of Chicago.”","under":""},{"words":"“It belongs to the immigrant community, the Latinos of Chicago, our allies, and in honor of the victims of Midway Blitz.”","under":""},{"words":"“Thank you for this.”","under":"Margarita, November 17, 2026."}],
    D: {"words":"“It has always been the people standing in this room.”","under":"Margarita, on graduation night. Chicago Reader, August 21, 2026."}
  }),
  notes: herTable({
    immigrant: {"checked":true,"ask":"What's an immigrant?","tell":["An immigrant is somebody who moved here from another country. To make a home."]},
    dreamer: {"checked":true,"ask":"What's a Dreamer?","tell":["Dreamers came here as kids. This is home.","Some have something called DACA. It lets them work here, two years at a time.","It doesn't say: stay for good. Many still wait for that."]},
    ice: {"checked":true,"ask":"What's ICE?","tell":["ICE is a part of the government. It sounds like ice, but it is three letters: I, C, E.","Part of its job is about who may stay in this country.","The police officer and the crossing guard you know have a different job."]},
    honor: {"checked":true,"ask":"In honor of","tell":["It means: with love and respect for somebody."]},
    victims: {"checked":true,"ask":"Victims","tell":["People who were hurt. Here, in the fall of 2025."]}
  })
});

// A name that is not in the table gives an empty line and one warning. So a typo never stops the game.
function herTable(table) {
  const warned = new Set();
  return new Proxy(table, {
    get(all, name) {
      if (name in all || typeof name !== "string") return all[name];
      if (!warned.has(name)) console.warn("her-story.js has no line called", name);
      warned.add(name);
      return "";
    }
  });
}
