// SMALL FORM: this one works, and it goes along when the game is put on the website. The big one comes later.
// NEWS: when LSP is in the news. For now you only read what Xochi says.
const NEWS = [
  { lamp: "chain", xochi: "" },
  { lamp: "villita", xochi: "How do people find us? A friend tells a friend." },
  { lamp: "parks", xochi: "No cameras here today. Just a lot of mats!" },
  { lamp: "parks", xochi: "The news came! For a storybook." },
  { lamp: "studio", xochi: "The door is open, and the whole block came to look." },
  { lamp: "lawn", xochi: "People are starting to ask our name." },
  { lamp: "doors", xochi: "The news came. But look who came first." },
  { lamp: "loud", xochi: "We're on TV! In the taco shop window!" },
  { lamp: "loud", xochi: "We're in the paper! It says: best." },
  { lamp: "graduation", xochi: "Shh. She hasn't seen it yet." },
  { lamp: "graduation", xochi: "They said: yoga is for everybody." },
  { lamp: "sweatfest", xochi: "They wrote about your night!" },
  { lamp: "gala", xochi: "On TV, the same day as the gala!" },
  { lamp: "nextpage", xochi: "That's the training YOU did!" }
];

const News = {
  hang(n) { if (!boxes.news.hung.includes(n)) { boxes.news.hung.push(n); keepBox("news"); } },
  newFaces: () => [],
  drawWall() {},
  frameAt: () => null
};

addStep("news", n => {
  if (!NEWS[n] || !NEWS[n].xochi) return nextStep();
  News.hang(n);
  showPages([{ words: NEWS[n].xochi, light: 0.7, crowd: 0, xochi: 1.2, button: "Next" }], nextStep, Story.place());
});
