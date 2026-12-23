// ============================================================
//  BUILDER: turns the words in levels.js into a real level.
//  You lay down ground pieces from left to right, then put
//  things on the piece you just made.
// ============================================================

// All the levels. levels.js and the files in story/ add to this list.
const LEVELS = [];
function addLevel(level) { LEVELS.push(level); }

// New kinds of baddies and gadgets plug in here. See HOW TO ADD THINGS.md.
const BADDIES = {};
const GADGETS = {};

class Track {
  constructor() {
    this.x = 0;          // where the next piece starts
    this.y = 420;        // how high the ground is (bigger = lower on screen)
    this.start = 0;      // where the latest piece started
    this.startY = 420;
    this.pieces = [];
    this.coins = [];  this.marbles = []; this.boxes = [];    this.platforms = [];
    this.springs = []; this.cacti = [];  this.pinatas = [];  this.lanterns = [];
    this.signs = [];  this.enemies = []; this.powers = [];   this.gadgets = [];
    this.bell = null;
  }

  // ---------- ground pieces ----------
  addPiece(kind, length, rise) {
    const piece = { kind, x0: this.x, x1: this.x + length, y0: this.y, rise };
    this.pieces.push(piece);
    this.start = this.x;
    this.startY = this.y;
    this.x += length;
    if (kind === "slope") this.y -= rise;
    return this;
  }
  flat(length)         { return this.addPiece("flat", length, 0); }
  up(length, height)   { return this.addPiece("slope", length, height); }
  down(length, height) { return this.addPiece("slope", length, -height); }
  hill(length, height) { return this.addPiece("hill", length, height); }   // up, then back down
  dip(length, depth)   { return this.addPiece("hill", length, -depth); }   // down, then back up
  ramp(length, height) { return this.addPiece("ramp", length, height); }   // a jump ramp
  gap(length)          { return this.addPiece("gap", length, 0); }         // a hole. Careful!

  // ---------- things ----------
  // "at" = how far along the latest piece. "up" = how high above the ground.
  spot(at, up = 0) {
    return { x: this.start + at, up, edgeY: this.startY };
  }

  coinRow(howMany, at, up = 34) {
    for (let i = 0; i < howMany; i++) this.coins.push(this.spot(at + i * 42, up));
    return this;
  }
  coinArc(howMany, at, width, height, up = 40) {
    for (let i = 0; i < howMany; i++) {
      const part = howMany === 1 ? 0.5 : i / (howMany - 1);
      const coin = this.spot(at + part * width, up + Math.sin(part * Math.PI) * height);
      coin.flatBase = true;
      this.coins.push(coin);
    }
    return this;
  }
  marble(at, up = 40) {
    const marble = this.spot(at, up);
    marble.i = this.marbles.length;
    marble.flatBase = true;
    this.marbles.push(marble);
    return this;
  }
  crates(at, across = 1, tall = 1) {
    for (let c = 0; c < across; c++) {
      for (let r = 0; r < tall; r++) {
        this.boxes.push({ ...this.spot(at + c * 44, (r + 1) * 44), w: 44, h: 44, kind: "crate" });
      }
    }
    return this;
  }
  wall(at, width, height) {
    this.boxes.push({ ...this.spot(at, height), w: width, h: height + 30, kind: "wall" });
    return this;
  }
  platform(at, up, width) {
    this.platforms.push({ ...this.spot(at, up), w: width, flatBase: true, slideX: 0, slideY: 0 });
    return this;
  }
  // slideX / slideY = how far it travels each way. seconds = one full trip.
  mover(at, up, width, slideX, slideY, seconds = 4) {
    this.platforms.push({ ...this.spot(at, up), w: width, flatBase: true, moving: true, slideX, slideY, seconds });
    return this;
  }
  spring(at)            { this.springs.push({ ...this.spot(at), squash: 0 }); return this; }
  cactus(at)            { this.cacti.push({ ...this.spot(at), w: 40 }); return this; }
  pinata(at, up = 150)  { this.pinatas.push({ ...this.spot(at, up), flatBase: true, hit: false }); return this; }
  lantern(at)           { this.lanterns.push({ ...this.spot(at), lit: false }); return this; }
  sign(at, text, from)  { this.signs.push({ ...this.spot(at), text, from }); return this; }
  goal(at)              { this.bell = { ...this.spot(at), ring: 0 }; return this; }

  power(at, id, up = 60) { this.powers.push({ ...this.spot(at, up), id, flatBase: true }); return this; }

  // A gadget from the GADGETS list. "options" can hold any extra numbers it needs.
  gadget(kind, at, up = 0, options = {}) {
    this.gadgets.push({ ...this.spot(at, up), kind, clock: 0, ...options });
    return this;
  }

  // ---------- baddies ----------
  // "range" = how far they wander from where they start
  beetle(at, range = 90)         { return this.addEnemy("beetle", at, 0, range); }
  frog(at, range = 120)          { return this.addEnemy("frog", at, 0, range); }
  moth(at, up = 110, range = 80) { return this.addEnemy("moth", at, up, range); }
  // A baddie from the BADDIES list.
  baddie(kind, at, range = 90, up = 0, options = {}) {
    this.addEnemy(kind, at, up, range);
    Object.assign(this.enemies[this.enemies.length - 1], options);
    return this;
  }
  addEnemy(kind, at, up, range) {
    this.enemies.push({ ...this.spot(at, up), kind, range, dir: -1, vy: 0, air: false,
                        flatBase: kind === "moth", clock: this.enemies.length * 0.7 });
    return this;
  }

  // Works out the real height of everything once all the ground exists.
  finish() {
    const lists = [this.coins, this.marbles, this.boxes, this.platforms, this.springs, this.cacti,
                   this.pinatas, this.lanterns, this.signs, this.enemies, this.powers, this.gadgets, [this.bell]];
    for (const list of lists) {
      for (const thing of list) {
        const middle = thing.x + (thing.kind === "crate" || thing.kind === "wall" ? thing.w / 2 : 0);
        const ground = thing.flatBase ? thing.edgeY : groundAt(this, middle) ?? thing.edgeY;
        thing.y = ground - thing.up;
        thing.homeX = thing.x;
        thing.homeY = thing.y;
      }
    }
    this.length = this.x;
    this.totalCoins = this.coins.length + this.pinatas.length * TWEAKS.coinsInPinata;
    return this;
  }
}

// ---------- asking questions about the ground ----------

function pieceAt(world, x) {
  const pieces = world.pieces;
  if (x <= 0) return pieces[0];
  for (const piece of pieces) if (x < piece.x1) return piece;
  return pieces[pieces.length - 1];
}

// How high is the ground here? Gives null over a gap.
function groundAt(world, x) {
  const p = pieceAt(world, x);
  if (p.kind === "gap") return null;
  const part = Math.min(1, Math.max(0, (x - p.x0) / (p.x1 - p.x0)));
  if (p.kind === "slope") return p.y0 - p.rise * (1 - Math.cos(Math.PI * part)) / 2;
  if (p.kind === "hill")  return p.y0 - p.rise * (1 - Math.cos(2 * Math.PI * part)) / 2;
  if (p.kind === "ramp")  return p.y0 - p.rise * part * part;
  return p.y0;
}

// How steep is it? 0 is flat, positive goes downhill to the right.
function slopeAt(world, x) {
  const p = pieceAt(world, x);
  const length = p.x1 - p.x0;
  const part = Math.min(1, Math.max(0, (x - p.x0) / length));
  if (p.kind === "slope") return -p.rise / length * Math.PI / 2 * Math.sin(Math.PI * part);
  if (p.kind === "hill")  return -p.rise / length * Math.PI * Math.sin(2 * Math.PI * part);
  if (p.kind === "ramp")  return -p.rise / length * 2 * part;
  return 0;
}
