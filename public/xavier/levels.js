// ============================================================
//  LEVELS: build your own!
//
//  First lay a piece of ground:   t.flat(400)   t.hill(500, 100)   t.gap(200)
//  Then put things on that piece: t.beetle(250)   t.coinRow(5, 60)
//  The first number is how far along the piece the thing goes.
//
//  Ground:  flat  up  down  hill  dip  ramp  gap
//  Things:  coinRow  coinArc  marble  crates  wall  platform  mover
//           spring  cactus  pinata  lantern  sign  power  gadget  goal
//  Baddies: beetle  moth  frog
//
//  Hide 3 marbles in every level, and finish with t.goal(...)
// ============================================================

const TOY_LEVELS = [

  // ==========================================================
  {
    name: "Toy Market",
    theme: "dusk",
    build(t) {
      t.flat(620);
      t.sign(250, "Arrow keys\nto run");
      t.coinRow(4, 400);

      t.flat(520);
      t.sign(40, "Space to jump");
      t.wall(200, 70, 60);
      t.coinArc(5, 130, 210, 70, 70);
      t.power(420, "splash");

      t.up(320, 70);
      t.coinRow(5, 60);
      t.flat(520);
      t.sign(40, "Bop beetles\nfrom above");
      t.beetle(330, 90);

      t.gap(150);
      t.coinArc(5, -20, 190, 70);

      t.flat(640);
      t.sign(60, "Run, then hold Down\nto spin");
      t.crates(330, 2, 2);
      t.coinRow(3, 470);

      t.down(360, 120);
      t.coinRow(7, 40);
      t.flat(420);
      t.sign(60, "Press jump again\nin the air");
      t.pinata(280, 190);

      t.up(280, 60);
      t.flat(620);
      t.lantern(60);
      t.power(150, "bath");
      t.spring(230);
      t.platform(300, 210, 200);
      t.coinRow(4, 330, 245);
      t.marble(550, 330);
      t.beetle(470, 80);

      t.gap(190);
      t.coinArc(5, -10, 210, 80);

      t.hill(560, 110);
      t.coinRow(11, 60);
      t.flat(560);
      t.sign(50, "Stand still, hold Down,\nlet go to launch!");
      t.crates(330, 3, 2);
      t.marble(484, 40);

      t.dip(700, 130);
      t.coinRow(14, 60);
      t.beetle(350, 70);
      t.ramp(300, 110);
      t.coinRow(5, 80);
      t.flat(700);
      t.coinArc(7, 0, 330, 60, 170);
      t.pinata(540, 180);
      t.power(620, "glide");

      t.gap(210);
      t.platform(60, 40, 90);
      t.coinRow(2, 85, 75);

      t.flat(420);
      t.beetle(160, 70);
      t.beetle(300, 70);
      t.platform(90, 120, 110);
      t.platform(240, 230, 110);
      t.marble(295, 275);

      t.up(300, 60);
      t.coinRow(6, 30);
      t.flat(760);
      t.goal(420);
    }
  },

  // ==========================================================
  {
    name: "Lantern Canal",
    theme: "night",
    build(t) {
      t.flat(480);
      t.sign(220, "In the air,\npress Down to drill");
      t.crates(390, 1, 3);
      t.flat(320);
      t.coinRow(5, 40);
      t.moth(220, 100, 70);
      t.power(110, "breath");

      t.gap(240);
      t.platform(70, 30, 100);
      t.coinRow(2, 100, 65);
      t.flat(360);
      t.cactus(180);
      t.coinArc(5, 90, 180, 80);

      t.gap(420);
      t.mover(150, 20, 120, 110, 0, 4.5);
      t.coinArc(6, 40, 340, 60, 70);

      t.flat(520);
      t.power(60, "sock");
      t.beetle(200, 90);
      t.moth(380, 130, 60);
      t.coinRow(4, 100);
      t.down(340, 140);
      t.coinRow(7, 30);
      t.flat(500);
      t.crates(190, 4, 1);
      t.pinata(280, 200);

      t.up(260, 120);
      t.flat(380);
      t.lantern(80);
      t.spring(240);
      t.platform(300, 250, 150);
      t.marble(375, 300);
      t.coinRow(3, 330, 285);

      t.gap(480);
      t.platform(60, 40, 90);
      t.mover(230, 90, 100, 0, 70, 3.6);
      t.platform(350, 40, 90);
      t.coinRow(2, 85, 75);
      t.coinRow(2, 375, 75);

      t.flat(620);
      t.cactus(170);
      t.beetle(330, 80);
      t.cactus(490);
      t.coinArc(5, 90, 160, 80);
      t.coinArc(5, 410, 160, 80);

      t.dip(820, 170);
      t.coinRow(18, 40);
      t.moth(410, 120, 100);
      t.flat(420);
      t.wall(150, 60, 110);
      t.platform(40, 70, 90);
      t.wall(290, 60, 60);
      t.marble(250, 34);
      t.coinRow(1, 180, 145);

      t.gap(260);
      t.coinArc(6, -10, 280, 100);
      t.flat(520);
      t.lantern(60);
      t.beetle(230, 60);
      t.beetle(400, 60);
      t.pinata(320, 200);
      t.power(480, "glide");

      t.gap(700);
      t.mover(120, 20, 110, 70, 0, 4);
      t.mover(370, 60, 110, 0, 60, 3.4);
      t.mover(580, 20, 100, 50, 0, 3.8);
      t.coinRow(3, 380, 170);
      t.marble(425, 235);

      t.flat(360);
      t.crates(180, 2, 2);
      t.hill(520, 120);
      t.coinRow(10, 60);
      t.moth(260, 110, 60);
      t.flat(760);
      t.goal(420);
    }
  },

  // ==========================================================
  {
    name: "Kite Hill",
    theme: "dawn",
    build(t) {
      t.flat(420);
      t.sign(220, "Spin down hills\nto go super fast");
      t.power(370, "splash");
      t.up(420, 150);
      t.coinRow(8, 40);
      t.down(640, 260);
      t.coinRow(14, 30);
      t.ramp(320, 120);
      t.coinRow(5, 90);
      t.gap(330);
      t.coinArc(8, 0, 330, 70, 150);

      t.flat(560);
      t.power(110, "band");
      t.frog(320, 120);
      t.coinRow(5, 140);
      t.hill(480, 120);
      t.hill(480, 120);
      t.coinRow(10, 40);
      t.flat(420);
      t.frog(260, 90);
      t.pinata(200, 200);

      t.gap(200);
      t.coinArc(5, 0, 200, 80);
      t.flat(460);
      t.lantern(60);
      t.spring(220);
      t.platform(270, 240, 110);
      t.platform(400, 330, 110);
      t.marble(455, 380);
      t.coinRow(2, 305, 275);

      t.up(300, 110);
      t.beetle(150, 60);
      t.up(300, 110);
      t.coinRow(6, 30);
      t.flat(360);
      t.crates(140, 3, 2);
      t.down(900, 340);
      t.coinRow(20, 30);
      t.moth(620, 150, 60);
      t.ramp(340, 130);
      t.coinRow(6, 70);
      t.gap(420);
      t.coinArc(9, 0, 420, 80, 160);
      t.platform(160, 20, 110);

      t.flat(560);
      t.cactus(230);
      t.frog(400, 90);
      t.coinArc(5, 150, 160, 80);
      t.gap(520);
      t.mover(120, 30, 100, 60, 0, 3.4);
      t.mover(330, 80, 100, 0, 80, 3);
      t.moth(420, 200, 60);
      t.marble(370, 270);

      t.flat(480);
      t.lantern(60);
      t.power(140, "heavy");
      t.crates(220, 1, 3);
      t.beetle(350, 60);
      t.dip(620, 150);
      t.coinRow(13, 40);
      t.frog(310, 110);
      t.dip(620, 150);
      t.moth(310, 110, 90);
      t.pinata(310, 60);

      t.flat(420);
      t.wall(180, 50, 100);
      t.cactus(120);
      t.platform(20, 90, 80);
      t.marble(205, 230);
      t.gap(250);
      t.coinArc(6, 0, 250, 100);

      t.up(420, 160);
      t.frog(210, 90);
      t.coinRow(8, 40);
      t.flat(300);
      t.beetle(120, 60);
      t.beetle(220, 60);
      t.down(520, 200);
      t.coinRow(11, 30);
      t.flat(800);
      t.goal(440);
    }
  }
];

for (const level of TOY_LEVELS) addLevel({ ...level, world: "Toy Town" });
