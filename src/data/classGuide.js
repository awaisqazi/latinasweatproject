// The class guide on /new-to-lsp ("New to LSP?"), and the level links above
// the schedule on /schedule.
//
// Source: LSP's "Class Descriptions" Google Sheet (Dec 30, 2026), spelling
// fixed, wording kept. The same text is on MarianaTek for every class that
// has a class type there. Change both together.
//
// name       as the class is called on the schedule, so people can find it.
// typeId     MarianaTek class type. null = no class type there yet.
// onSchedule false = no upcoming classes. It is still explained, but it is
//            never part of a link to the schedule. Change it by hand.
// level      ours, read from "Pace & Focus" and "Best For" in the sheet:
//            1 gentle, 2 moderate, 3 high energy.
// needs      also from "Best For"; keys of `needs` below.
// line       the drawn pace line (src/lib/classGuide.js, paceLine).
// expect     paragraphs; expectEs only where the sheet has Spanish.
//
// Never write that classes are free. No em dashes.

export const classLength = "45 minutes";

export const levels = [
  { id: 1, slug: "gentle", name: "Gentle", hint: "Slow and easy to follow" },
  { id: 2, slug: "moderate", name: "Moderate", hint: "Steady work, at your pace" },
  { id: 3, slug: "high-energy", name: "High energy", hint: "Hard work, lots of sweat" },
];

// Written to finish the sentence "I want ...".
export const needs = [
  { id: "beginner", label: "a good first class" },
  { id: "calm", label: "to relax and let go of stress" },
  { id: "joints", label: "something easy on my joints" },
  { id: "strength", label: "to build strength" },
  { id: "cardio", label: "to sweat" },
  { id: "fifty", label: "a class for 50 and over" },
  { id: "spanish", label: "a class in Spanish" },
  { id: "baby", label: "to come with my little one" },
];

export const classGuide = [
  // ------------------------------------------------------------- gentle --
  {
    slug: "restorative-yoga",
    name: "Restorative Yoga",
    typeId: 5922,
    onSchedule: true,
    level: 1,
    needs: ["beginner", "calm", "joints"],
    line: "rest",
    short: "Rest in supported poses and let your body slow down.",
    pace: "Slow, deeply relaxing, and meditative.",
    expect: [
      "A gentle and relaxing practice that uses a variety of props like bolsters, yoga blocks, straps, and blankets to support the body in comfortable poses. This class is designed to reduce stress, calm the nervous system, and promote deep relaxation.",
    ],
    best: "Stress relief, nervous system recovery, beginners, and anyone healing from fatigue or injury.",
  },
  {
    slug: "gentle-yoga-flow",
    name: "Gentle Yoga Flow",
    typeId: 5955,
    onSchedule: true,
    level: 1,
    needs: ["beginner", "calm", "joints", "fifty"],
    line: "slow",
    short: "Basic poses and light stretching, with time to breathe.",
    pace: "Slow, nurturing, and accessible.",
    expect: [
      "This class moves at a relaxed pace with a focus on basic postures, light stretching, and mindful breathing. Transitions are unhurried, and instructors offer plenty of modifications to keep pressure off the joints.",
    ],
    best: "Beginners, seniors, those returning to movement after a break, or anyone seeking a low-impact practice without intense physical exertion.",
  },
  {
    slug: "chair-yoga",
    name: "Chair Yoga / Yoga en Silla Bilingüe",
    typeId: 6417,
    onSchedule: true,
    level: 1,
    needs: ["beginner", "joints", "fifty", "spanish"],
    line: "slow",
    short: "Yoga done seated, for balance and confidence.",
    pace: "Supportive, adaptable, and low-impact.",
    expect: [
      "A great yoga class for anyone with limited mobility or at a higher risk of falling. You will be guided through a series of traditional yoga poses, balance, stretches, and meditation adapted so they can be performed while seated in a chair. The use of a chair is a way to gain confidence and rebuild strength through yoga.",
    ],
    expectEs: [
      "Una excelente clase de yoga para personas con movilidad reducida o con mayor riesgo de caídas. Se les guiará a través de una serie de posturas de yoga tradicionales, ejercicios de equilibrio y meditación. El uso de la silla es una forma de ganar confianza y recuperar fuerza mediante el yoga.",
    ],
    best: "Spanish-speaking beginners, seniors, and individuals with limited mobility, balance concerns, or joint stiffness, as well as office workers looking for accessible midday movement.",
  },
  {
    slug: "sculpting-for-longevity",
    name: "Yoga Sculpt: Sculpting for Longevity",
    typeId: 6450,
    onSchedule: true,
    level: 1,
    needs: ["beginner", "joints", "strength", "fifty"],
    line: "steady",
    short: "Light weights and yoga at a pace that feels safe.",
    pace: "Controlled, intentional pace centered on functional muscle maintenance, joint resilience, balance, and bone-loading strength rather than rushing for exhaustion.",
    expect: [
      "Ignite your energy and build total-body strength in a welcoming, low-impact environment! This high vibe class blends traditional yoga flows with light weight training and upbeat music. Class can help improve balance and tone muscles at a pace that feels safe, supportive, and empowering.",
    ],
    best: "Designed for beginners and the 50+ community but welcome to all levels. No prior yoga experience required!",
  },
  {
    slug: "mommy-and-me-yoga",
    name: "Mommy & Me Yoga",
    typeId: 6484,
    onSchedule: true,
    level: 1,
    needs: ["beginner", "baby"],
    line: "play",
    short: "Rebuild strength after a baby, together with your little one.",
    pace: "Playful, supportive, and bonding-centered.",
    expect: [
      "A gentle, beginner-friendly yoga flow designed to gradually build strength and confidence with your little one. The focus will be on postpartum recovery, with special attention to gently strengthening and reconnecting with your pelvic floor and core muscles after having a baby. Each session will offer mindful movement, stretching, and breathing techniques to support your body as it rebuilds strength at a comfortable pace. This is a welcoming space to reconnect with your body, move with intention, and embrace your postpartum journey.",
      "Age requirements: 1 year to 3 years.",
      "What to bring: a small blanket, a small pillow, and a small toy.",
    ],
    best: "Mothers looking to rebuild strength, connect with other new moms, and bond with their baby in a judgment-free space.",
  },
  {
    slug: "trauma-sensitive-yoga",
    name: "Trauma Sensitive Yoga",
    typeId: 5924,
    onSchedule: false,
    level: 1,
    needs: ["calm"],
    line: "rest",
    short: "A calm class where every movement is your choice.",
    pace: "Slow, grounding, and choice-centered.",
    expect: [
      "This class prioritizes emotional and physical safety, autonomy, and interoception (noticing internal body sensations). Instructors use invitational language rather than commands, avoid hands-on adjustments, and focus on gentle, predictable movements that help regulate the nervous system. There is no expectation to push into deep stretches or hold poses if they feel uncomfortable.",
    ],
    best: "Survivors of trauma, individuals managing PTSD, anxiety, or chronic stress, and anyone seeking a non-judgmental space to reconnect with their body at their own pace.",
  },
  // ----------------------------------------------------------- moderate --
  {
    slug: "yoga-flow",
    name: "Yoga Flow",
    typeId: 5889,
    onSchedule: true,
    level: 2,
    needs: ["cardio"],
    line: "flow",
    short: "Also called Vinyasa. One pose moves into the next, with your breath.",
    pace: "Dynamic, continuous, and breath-synchronized.",
    expect: [
      "A smooth, continuous sequence of yoga postures synchronized with breath often called \u201cflow\u201d yoga. This class is designed to build heat, flexibility, and strength, leaving you feeling centered and energized. Sequences vary from class to class and typically include sun salutations, lunge series, balance poses, and surrender series.",
    ],
    best: "Those looking for a moderately paced, creative workout that builds heat, coordination, and cardiovascular endurance.",
  },
  {
    slug: "yoga-flow-en-espanol",
    name: "Yoga Flow en Español",
    typeId: 5925,
    onSchedule: true,
    level: 2,
    needs: ["cardio", "spanish"],
    line: "flow",
    short: "Yoga Flow taught in Spanish, with options all the way through.",
    pace: "Dynamic, breath-synchronized, and accessible, taught in Spanish.",
    expect: [
      "A classic Vinyasa flow led with clear Spanish cues, linking breath to movement through sun salutations, standing poses, balance work, and grounding stretches. Modifications are offered throughout so you can move at your own pace, whether you're a native speaker or brushing up on your Spanish.",
    ],
    expectEs: [
      "Una secuencia fluida y continua de posturas de yoga sincronizadas con la respiración. Esta clase está diseñada para desarrollar calor, flexibilidad y fuerza, dejándote con una sensación de equilibrio y energía.",
    ],
    best: "Spanish-speaking yogis, learners looking to practice in an immersive setting, and anyone who wants a steady, heat-building flow.",
  },
  {
    slug: "mat-pilates",
    name: "Mat Pilates",
    typeId: 5890,
    onSchedule: true,
    level: 2,
    needs: ["joints", "strength"],
    line: "small",
    short: "Small, controlled moves for your core and posture.",
    pace: "Precision-driven, steady, and breath-linked, zeroing in on deep core stability, spinal alignment, and small-range control.",
    expect: [
      "A core-focused workout based on the principles of Joseph Pilates. This class strengthens the abdominal muscles, improves posture, and increases overall body awareness and stability while on a mat. Props used vary from Pilates rings, balls, or light weights for burn without heavy joint load.",
    ],
    best: "Building core resilience, posture awareness, and low-impact strength that complements both lifting and cardio.",
  },
  {
    slug: "mobility",
    name: "Mobility",
    typeId: 6516,
    onSchedule: true,
    level: 2,
    needs: ["joints", "strength"],
    line: "steady",
    short: "Slow, careful work that loosens stiff joints.",
    pace: "Slow, exploratory, and joint-centric, prioritizing active range of motion, and control.",
    expect: [
      "Slow, deliberate multi-planar movements that take a single joint through its outer limits of pain-free motion under active muscular control and end-range holds using light props like bands, light weights, and yoga blocks. Safety is the number one priority while owning your movement.",
    ],
    best: "Anyone looking to strengthen their mobility, desk workers, lifters, runners, and yogis looking to unlock stiff joints, improve warm-ups, or balance out high-impact training.",
  },
  {
    slug: "zumba",
    name: "Zumba",
    typeId: 6486,
    onSchedule: true,
    level: 2,
    needs: ["cardio"],
    line: "dance",
    short: "A dance party. All levels are welcome.",
    pace: "Upbeat, continuous, and rhythm-first, blending dance cardio with easy-to-follow choreography.",
    expect: [
      "ZUMBA® mixes low-intensity and high-intensity moves for an interval-style, calorie-burning Latin-inspired dance fitness party. Each class blends upbeat rhythms like salsa, merengue, reggaeton, and cumbia with fun choreography that makes you forget you're working out.",
    ],
    best: "All levels are welcome. Bring an extra pair of comfortable shoes, water, and your best dance attitude. Come for the music, stay for the community, and let's move together!",
  },
  {
    slug: "banda-sculpt",
    name: "Banda Sculpt",
    typeId: null,
    onSchedule: false,
    level: 2,
    needs: ["joints", "strength", "cardio"],
    line: "dance",
    short: "Low-impact sculpting set to Banda music.",
    pace: "Upbeat, rhythmic, and resistance-focused.",
    expect: [
      "A lively, full-body sculpt workout set to energetic Banda music. This class blends low-impact Pilates, barre, and yoga-inspired movements with fabric booty bands, light weights, and dynamic pulses to fire up the glutes, core, and upper body.",
    ],
    best: "Those looking for a fun, community-driven, music-forward sweat session that builds muscular endurance and tone without heavy jumping or high-impact stress on the joints.",
  },
  {
    slug: "yoga-flow-rock-en-espanol",
    name: "Yoga Flow con Rock en Español",
    typeId: null,
    onSchedule: false,
    level: 2,
    needs: ["cardio"],
    line: "flow",
    short: "A flow that feels like a concert on the mat.",
    pace: "Energetic, rhythmic, and expressive.",
    expect: [
      "A dynamic Vinyasa flow set to a curated playlist of classic and modern Rock en Español (think Soda Stereo, Café Tacvba, Maná, and Zoé). You will link breath to movement through creative, heat-building sequences, sun salutations, and balance poses driven by the beat and nostalgia of iconic Latin rock anthems.",
    ],
    best: "Music lovers, Vinyasa practitioners looking for a lively, culturally vibrant vibe, and anyone who wants an energizing workout that feels like a concert on the mat.",
  },
  // -------------------------------------------------------- high energy --
  {
    slug: "yoga-sculpt",
    name: "Yoga Sculpt",
    typeId: 5923,
    onSchedule: true,
    level: 3,
    needs: ["strength", "cardio"],
    line: "climb",
    short: "Yoga with weights, bursts of cardio and upbeat music.",
    pace: "High-energy, strength-focused, and rhythmic.",
    expect: [
      "A dynamic fusion of yoga and strength training. This class often incorporates light hand weights, resistance bands, and bursts of cardio to tone and sculpt the body while flowing through yoga poses, boosting metabolism and building lean muscle set to upbeat music.",
    ],
    best: "Fitness enthusiasts, experienced yogis looking to add resistance training, and anyone wanting a high-intensity, sweat-inducing workout.",
  },
  {
    slug: "power-yoga-flow",
    name: "Power Yoga Flow",
    typeId: 6483,
    onSchedule: true,
    level: 3,
    needs: ["strength", "cardio"],
    line: "climb",
    short: "Yoga Flow, faster and stronger. Some experience helps.",
    pace: "Vigorous, athletic, and strength-building.",
    expect: [
      "A faster-paced, more athletic take on Vinyasa \u201cFlow\u201d yoga designed to build stamina, muscular strength, and flexibility. Expect longer holds, more challenging sequences and steady, breath-led movement that builds heat, strength, and stamina that will make you sweat. Some yoga experience is helpful, and pose variations are always offered.",
    ],
    best: "Anyone looking for a high-energy, full-body workout.",
  },
  {
    slug: "strength-training",
    name: "Strength Training",
    typeId: 5891,
    onSchedule: true,
    level: 3,
    needs: ["strength"],
    line: "lift",
    short: "Lift, rest, repeat. A place to learn how to lift, too.",
    pace: "Deliberate, controlled pace focused on progressive overload, compound lifts, and muscular endurance.",
    expect: [
      "A high-intensity workout focused on building muscular strength and endurance. This class utilizes various equipment and bodyweight exercises to challenge your limits and boost your power.",
    ],
    best: "Anyone wanting to build muscle, support bone density, boost everyday power, or learn foundational lifting mechanics.",
  },
  {
    slug: "trap-camp",
    name: "Trap Camp: High Intensity Strength Training",
    typeId: 6252,
    onSchedule: true,
    level: 3,
    needs: ["strength", "cardio"],
    line: "burst",
    short: "Hard intervals, set to trap music.",
    pace: "Fast, punchy intervals alternating near-max effort with short recovery windows to challenge cardio and conditioning.",
    expect: [
      "Creative, chaotic, informative and educational. JP provides a unique experience to health and wellness. A high intensity program design focused on building muscular endurance, strength, and coordination. This class utilizes various equipment and bodyweight movements to challenge your mind, body and soul, leaving you with a rewarding feeling. Trap music inspired playlist to trap fat.",
    ],
    best: "Time-crunched regulars chasing a big sweat, heart-rate spikes, and athletic stamina.",
  },
  {
    slug: "hiit",
    name: "HIIT",
    typeId: 6485,
    onSchedule: false,
    level: 3,
    needs: ["cardio"],
    line: "burst",
    short: "Short rounds of hard work with quick rests.",
    pace: "Fast, punchy intervals alternating near-max effort with short recovery windows to challenge cardio and conditioning.",
    expect: [
      "Timed circuits using your own bodyweight or standard free weights with plenty of coaching cues to pace yourself across rounds.",
    ],
    best: "Time-crunched regulars chasing a big sweat, heart-rate spikes, and athletic stamina.",
  },
];
