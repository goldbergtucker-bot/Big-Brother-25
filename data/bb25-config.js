/*
 * BIG BROTHER 25 — SEASON CONFIGURATION
 *
 * Source of truth for structure: the Big Brother Wiki page for Big Brother 25 (US)
 *   https://bigbrother.fandom.com/wiki/Big_Brother_25_(US)
 * Competition NAMES, WEEKS, DAYS, TYPES (Nomination / HOH / POV / Invincibility /
 * Re-Entry / Luxury) and MULTIVERSE tags below follow that page's
 * "Competition History" table. The in-show title is used where the wiki lists
 * a different page title (e.g. "Only One Path" is shown as "Crash Course in Comics").
 *
 * The wiki page does not describe how each competition is played and does not
 * label them Mental / Physical / etc. Descriptions below are therefore limited
 * to what is documented on the wiki's twist/"Nods to Previous Seasons" notes and
 * in episode recaps. Where no reliable format description could be found the
 * description is deliberately short (verse + role) rather than invented, and
 * `category` (used only to weight the simulation's ratings) is a best fit.
 * `verified:true` marks entries whose format description is sourced.
 */
window.BB25_CONFIG = Object.freeze({
  seasonId: "bb25-custom",
  seasonNumber: 25,
  originalYear: 2023,
  defaultCastSize: 17,

  teams: [],

  ratingKeys: ["general","physical","mental","social","strategic"],
  relationshipKeys: ["friendship","trust","loyalty","rivalry","respect","attraction"],

  /* ---------------------------- STRUCTURE / TWIST TIMING ---------------------------- */
  seasonWeeks: 14,                 // Weeks 1-14 (Week 14 ends with the 3-part Final HOH on finale night)
  seventeenthHouseguestSlot: 17,   // Cast slot 17 is the surprise 17th houseguest (Cirie Fields in the real season)
  premiereGroupMode: "gender-split", // "gender-split" = 2 all-female + 2 all-male groups; "mixed" = random groups
  expulsionWeek: 1,                // Week 1: one of the original 16 is expelled after the Veto ceremony, before the live eviction
  netherRegionWeeks: [2],          // Wiki: Week 2 (plus the premiere-night Scary-verse loser)
  invincibilityWeek: 4,
  invincibilityMustBeUsed: true,   // true keeps the season on the wiki's 14-week structure (see README)
  zombieWeek: 7,
  zombieResolutionWeek: 8,
  comicWeekWeek: 11,
  secondDoubleEvictionWeek: 12,
  juryThresholdPlacement: 9,       // Jury of Seven = placements 3rd-9th

  /* Official BB25 competitions (Competition History table). */
  competitionSchedule: [
    /* ---- Week 1 ---- */
    {week:1,day:"1",type:"premiere-nom-scramble",wikiType:"Nomination",name:"Puzzling Headlines",category:"mental",kind:"Puzzle / Skill",universe:"Scramble-verse",verified:true,
      description:"Each houseguest in the group takes apart a pre-built puzzle of headlines, fits every piece back into their box so it sits perfectly, and hits their button. The last houseguest to finish is automatically nominated. (A nod to BB20's Kaitlyn's Puzzle.)"},
    {week:1,day:"1",type:"premiere-nom-humili",wikiType:"Nomination",name:"Kicking Butt",category:"physical",kind:"Physical / Endurance",universe:"Humili-verse",verified:true,
      description:"Each houseguest works a lever that swings a giant boot into their backside, racing to 100 kicks. The last houseguest to reach 100 is automatically nominated. (A nod to BB14's Feel the Burn.)"},
    {week:1,day:"1",type:"premiere-nom-comic",wikiType:"Nomination",name:"Goo-Pocalypse",category:"mental",kind:"Puzzle / Skill",universe:"Comic-verse",verified:true,
      description:"Each houseguest connects wires of different lengths to Dr. Goo's goo-bomb — only one arrangement fits — then backs away. Houseguests whose bombs detonate are safe; the last houseguest left is automatically nominated. (A nod to BB16's Sequence Explosion.)"},
    {week:1,day:"1",type:"premiere-nom-scary",wikiType:"Nomination",name:"Hold On Fright",category:"physical",kind:"Endurance",universe:"Scary-verse",verified:true,
      description:"Houseguests hold on to grips while monstrous hands try to drag them away into the Nether Region. The first houseguest pulled away is automatically nominated — and vanishes into the Nether Region for an unknown amount of time. (A nod to BB10's The Wall.)"},
    {week:1,day:"2",type:"hoh",wikiType:"HOH",name:"Crash Course in Comics",category:"physical",kind:"Physical / Balance (timed)",universe:"Comic-verse",verified:true,
      description:"A timed balance-beam course with swinging comic-sign obstacles. Houseguests run it one at a time and hit a button at the end to lock in their time; falling off means starting over without the clock resetting. The fastest time wins HOH. The four premiere nominees sit out, and the winner removes two of them from the block."},
    {week:1,day:"4",type:"pov",wikiType:"POV",name:"Atomic Wedgie",category:"physical",kind:"Skill / Dexterity",universe:"Humili-verse",verified:true,
      description:"Houseguests race to stack 35 wildflower pieces on their base and hit their buzzer first, while being randomly hoisted into the air for atomic wedgies and sprayed with water. First to finish wins the Power of Veto."},

    /* ---- Week 2 ---- */
    {week:2,day:"9",type:"hoh",wikiType:"HOH",name:"Escape The Nether Region",category:"mental",kind:"Mental / Hide & Seek",universe:"Scary-verse",verified:true,
      description:"Houseguests find hiding spots in a neighborhood set while the Nether Gorgon attacks areas, eliminating anyone caught in them. The last two choose between hinted doors: the winner becomes HOH and the runner-up is trapped in the Nether Region."},
    {week:2,day:"11",type:"pov",wikiType:"POV",name:"Twisted Tasks",category:"mental",kind:"Mental / Audio Clues",universe:"Scramble-verse",verified:true,
      description:"Wearing headphones, houseguests spin turntables forward or backward to hear the clues needed to complete a series of tasks. Three tasks must be completed correctly; the fastest time wins the Veto."},

    /* ---- Week 3 ---- */
    {week:3,day:"16",type:"hoh",wikiType:"HOH",name:"Snot-a-Winner",category:"physical",kind:"Messy Challenge",universe:"Humili-verse",verified:true,
      description:"A messy Humili-verse HOH competition with \"snot\" shooting out of oversized prop noses. The winner is then slimed with snot each time they're called to the backyard over the next 24 hours — and must pick another houseguest to take it with them every time."},
    {week:3,day:"18",type:"pov",wikiType:"POV",name:"Cock-a-Doodle Zoom",category:"physical",kind:"Physical",universe:"Comic-verse",verified:true,
      description:"Inspired by the \"Humanimal\" BB Comics characters. The winner of this Comic-verse Veto competition must wear a superhero chicken costume for a week."},

    /* ---- Week 4 ---- */
    {week:4,day:"23-24",type:"hoh",wikiType:"HOH",name:"Revenge of the Pressure Cooker",category:"physical",kind:"Endurance",universe:"Scary-verse",verified:true,
      description:"An endurance HOH competition — the return of the Pressure Cooker from Big Brother 6. Houseguests stand in a freezing, mostly dark room with a hand on a button; the last one still holding on wins. (The real BB25 competition lasted 13 hours 49 minutes.)"},
    {week:4,day:"25",type:"pov",wikiType:"POV",name:"Artifact Stack",category:"physical",kind:"Physical",universe:"Comic-verse",
      description:"A Comic-verse Power of Veto competition."},
    {week:4,day:"28",type:"invincibility",wikiType:"Invincibility",name:"Power Path",category:"general",kind:"Skill",universe:"Comic-verse",verified:true,
      description:"A secret, individual competition between four fan-voted houseguests for the BB Power of Invincibility. Each runs a ball down a narrow winding board into a target; the fastest time wins the power."},

    /* ---- Week 5 ---- */
    {week:5,day:"30",type:"hoh",wikiType:"HOH",name:"BB Odd Couples",category:"mental",kind:"Mental",universe:"Scramble-verse",
      description:"A Scramble-verse Head of Household competition."},
    {week:5,day:"32",type:"pov",wikiType:"POV",name:"Sludge Stackers",category:"physical",kind:"Physical",universe:"Comic-verse",
      description:"A Comic-verse Power of Veto competition. (A nod to BB22's Microbrews.)"},

    /* ---- Week 6 (Humili-week) ---- */
    {week:6,day:"37",type:"hoh",wikiType:"HOH",name:"Name That Toot",category:"mental",kind:"Mental / Q&A",universe:"Humili-verse",verified:true,
      description:"A quiz built around short videos of the houseguests with colorful fart clouds erupting out of them. The winner becomes the Humili-week HOH. (A nod to BB7's What Did They Just Do?)"},
    {week:6,day:"39",type:"pov",wikiType:"POV",name:"Buddy Ball",category:"general",kind:"Skill",universe:"Humili-verse",verified:true,
      description:"A Humili-verse Veto competition that hands out humiliating punishments for the week. (A nod to BB8's Yankee Swap and BB15's Bowlerina, with the shackles punishment from BB8.)"},

    /* ---- Week 7 (Scary Week Double Eviction) ---- */
    {week:7,day:"44",type:"hoh",wikiType:"HOH",name:"Attack of the 50 Foot Meatball",category:"physical",kind:"Endurance",universe:"Comic-verse",verified:true,
      description:"A Comic-verse endurance HOH competition in the style of BB10's The Wall. BB19 winner Josh Martinez recorded audio clips for it and appeared as a cutout."},
    {week:7,day:"46",type:"pov",wikiType:"POV",name:"Sweaty Scrimmage",category:"physical",kind:"Physical / Skill",universe:"Scramble-verse",verified:true,
      description:"Players catch buckets of \"sweat\" spraying out of oversized prop feet. (A nod to BB6's Slippery Slope.)"},
    {week:7,day:"51",type:"hoh-round2",wikiType:"HOH",name:"Soul Mates",category:"mental",kind:"Mental",universe:"Scary-verse",verified:true,
      description:"The second HOH of the double-eviction night, played live. (A nod to BB8's Knockout.)"},
    {week:7,day:"51",type:"pov-round2",wikiType:"POV",name:"Monster Kill",category:"physical",kind:"Physical / Speed",universe:null,verified:true,
      description:"The double-eviction night Veto: run down a lane, dig through a ball pit to find items, and run them back. The fastest houseguest wins the Veto."},

    /* ---- Week 8 (Resurrection Week — no HOH / Veto) ---- */
    {week:8,day:"51-52",type:"resurrection-rumble",wikiType:"Re-Entry",name:"Resurrection Rumble",category:"physical",kind:"Physical / Points",universe:"Scary-verse",verified:true,
      description:"A three-round points competition between the two BB Zombies. The winner earns an advantage: the choice of attempting the final Re-Entry task themselves or forcing the other Zombie to do it."},
    {week:8,day:"58",type:"do-or-die",wikiType:"Re-Entry",name:"Do or Die",category:"physical",kind:"Physical / All-or-Nothing",universe:"Scary-verse",verified:true,
      description:"The all-or-nothing Re-Entry task, attempted by one Zombie within a time limit. One Zombie's game is resurrected; the other is officially evicted."},

    /* ---- Week 9 ---- */
    {week:9,day:"58",type:"hoh",wikiType:"HOH",name:"We Come in Pieces",category:"physical",kind:"Physical",universe:"Comic-verse",
      description:"A Comic-verse Head of Household competition."},
    {week:9,day:"60",type:"pov",wikiType:"POV",name:"BB Exorcism",category:"physical",kind:"Physical",universe:"Scary-verse",
      description:"A Scary-verse Power of Veto competition."},

    /* ---- Week 10 ---- */
    {week:10,day:"65",type:"hoh",wikiType:"HOH",name:"Humili-Gram",category:"mental",kind:"Mental / Quiz",universe:"Humili-verse",
      description:"A Humili-verse Head of Household quiz competition."},
    {week:10,day:"67",type:"pov",wikiType:"POV",name:"OTEV the Zinging Robot",category:"mental",kind:"Memory / Physical Race",universe:"Scramble-verse",verified:true,
      description:"The merged OTEV and Zingbot Veto competition. OTEV gives clues about the season; houseguests scramble down the slippery slope to find the matching object and race back. There are fewer spots than players, so anyone with the wrong item or who is too slow is out; rounds repeat until one houseguest holds the Veto."},

    /* ---- Week 11 (BB Comic-Week) ---- */
    {week:11,day:"72",type:"hoh",wikiType:"HOH",name:"BB Comics",category:"mental",kind:"Mental",universe:"Comic-verse",
      description:"The Comic-Week Head of Household competition. The winner reigns in secret under the BB Power of Invisibility."},
    {week:11,day:"74",type:"pov",wikiType:"POV",name:"Superhero Training Academy",category:"physical",kind:"Physical",universe:"Comic-verse",
      description:"The first Comic-Week Veto. Under the BB Power of Multiplicity every remaining houseguest plays (the field grows from six to eight)."},
    {week:11,day:"74",type:"luxury",wikiType:"Luxury",name:"Time to Take Flight",category:"physical",kind:"Physical",universe:"Comic-verse",prize:3500,
      description:"A Comic-verse luxury competition with $3,500 on the line. No effect on nominations or eviction."},
    {week:11,day:"74",type:"pov-multiplicity",wikiType:"POV",name:"Second Power of Veto",category:"general",kind:"Estimation / Luck",universe:"Comic-verse",verified:true,
      description:"The second Veto created by the BB Power of Multiplicity. The first Veto winner is barred from playing; in the real season it was decided by the closest guess to a number based on the first competition."},

    /* ---- Week 12 (Double Eviction) ---- */
    {week:12,day:"79",type:"hoh",wikiType:"HOH",name:"Johnny Mac: Demented Dentist",category:"physical",kind:"Physical",universe:"Scary-verse",
      description:"A Scary-verse Head of Household competition."},
    {week:12,day:"81",type:"pov",wikiType:"POV",name:"Embarrassing Expedition",category:"physical",kind:"Physical",universe:"Humili-verse",
      description:"A Humili-verse Power of Veto competition."},
    {week:12,day:"86",type:"hoh-round2",wikiType:"HOH",name:"Triple Feature",category:"mental",kind:"Mental",universe:"Scramble-verse",
      description:"The second HOH of the double-eviction night."},
    {week:12,day:"86",type:"pov-round2",wikiType:"POV",name:"Drive-In Drop",category:"physical",kind:"Physical / Speed",universe:null,verified:true,
      description:"The double-eviction night Veto: run down a lane, dig through a ball pit to find items, and run them back. The fastest houseguest wins the Veto."},

    /* ---- Week 13 ---- */
    {week:13,day:"",type:"hoh",wikiType:"HOH",name:"Superhero Smackdown",category:"physical",kind:"Physical",universe:"Comic-verse",
      description:"A Comic-verse Head of Household competition."},
    {week:13,day:"88",type:"pov",wikiType:"POV",name:"Swamp Slasher",category:"physical",kind:"Physical",universe:"Scary-verse",
      description:"A Scary-verse Power of Veto competition."},
    {week:13,day:"89",type:"luxury",wikiType:"Luxury",name:"Trick or Treat",category:"strategic",kind:"Social / Strategy",universe:"Scary-verse",prize:5000,verified:true,
      description:"A Halloween luxury competition for the Final 5. Over five rounds each houseguest either gives candy to another houseguest's bucket (a \"treat\") or takes candy away (a \"trick\"). The most candy at the end wins $5,000."},

    /* ---- Week 14 (Final 4 + Final HOH) ---- */
    {week:14,day:"93",type:"hoh",wikiType:"HOH",name:"Chenbot Volume #1",category:"mental",kind:"Mental",universe:"Comic-verse",
      description:"The Final 4 Head of Household competition."},
    {week:14,day:"94",type:"pov",wikiType:"POV",name:"Scrambled Timeline",category:"mental",kind:"Mental",universe:"Scramble-verse",
      description:"The last Power of Veto competition of the season."},
    {week:14,day:"96",type:"final-hoh-1",wikiType:"HOH",name:"When Universes Collide",category:"physical",kind:"Endurance",universe:"All Multiverses",verified:true,
      description:"Final HOH Part 1: an endurance competition for the final three. The winner advances directly to Part 3."},
    {week:14,day:"98",type:"final-hoh-2",wikiType:"HOH",name:"Multiverse Mix-Up",category:"mental",kind:"Mental / Timed",universe:"All Multiverses",verified:true,
      description:"Final HOH Part 2: the two houseguests who did not win Part 1 compete against the clock; the fastest correct time advances to Part 3."},
    {week:14,day:"100",type:"final-hoh-3",wikiType:"HOH",name:"Jury Verse",category:"mental",kind:"Mental / Quiz",universe:"All Multiverses",verified:true,
      description:"Final HOH Part 3: the Part 1 and Part 2 winners must identify false statements made about the jurors' time in the house. The most correct wins the title of Final HOH."}
  ],

  /* --------------------------- TWIST REFERENCE (from the wiki's Twists section) --------------------------- */
  twists: [
    {id:"bb-multiverse",name:"BB Break-In & the BB Multiverse",week:1,
      summary:"Danielle Reyes, Britney Haynes and Frankie Grande broke into the house with a \"Time Laser\" to change their fates; it backfired and cracked open the BB Multiverse. Four universes — Comic-verse, Humili-verse, Scary-verse and Scramble-verse, each tied to a bedroom theme — can twist the game at any point, from small punishments to game-changing twists."},
    {id:"premiere-nomination-comps",name:"Nomination Competition & HOH Save (Scramble-verse)",week:1,
      summary:"On premiere night the sixteen houseguests split into four groups of four. Instead of competing for HOH they competed to avoid nomination; each group's loser is automatically nominated, leaving four nominees before an HOH is crowned. The first HOH saves two of the four instead of nominating, leaving two on the block, and otherwise reigns as normal (including the power to renominate or break a tie)."},
    {id:"seventeenth-houseguest",name:"Seventeenth HouseGuest (Scramble-verse)",week:1,
      summary:"After the initial sixteen houseguests were revealed, a surprise seventeenth houseguest was announced. Following the conclusion of the premiere night competitions, the seventeenth houseguest is revealed and joins the game. They are not part of the premiere nomination competitions."},
    {id:"week-1-expulsion",name:"Week 1 Expulsion",week:1,
      summary:"In Week 1 one houseguest was expelled for violating the code of conduct (a zero-tolerance policy). In this simulator one of the original sixteen — never the seventeenth houseguest, the HOH, or a final nominee — is expelled after the Veto ceremony and before the live eviction. The live vote and eviction still take place. An expelled houseguest is not counted as evicted and does not join the jury."},
    {id:"snot-a-winner",name:"Snot-a-Winner (Humili-verse)",week:3,
      summary:"The Week 3 HOH is humiliated by being \"snotted\" at random intervals for 24 hours after their win, and must choose another houseguest to take the punishment with them every single time."},
    {id:"cock-a-doodle-zoom",name:"Cock-a-Doodle Zoom (Comic-verse)",week:3,
      summary:"Inspired by the \"Humanimal\" BB Comics characters, the Week 3 Power of Veto winner must wear a superhero chicken costume for a week."},
    {id:"nether-region",name:"The Nether Region (Scary-verse)",week:2,
      summary:"The loser of the premiere night Scary-verse competition disappears into the Nether Region for an unknown amount of time, returning with a warning that the next person won't be so lucky. In Week 2 the runner-up of the HOH competition is trapped there, then picks another houseguest to send, who is granted safety for the week. When that person returns they send someone else; this final person is ineligible for the Power of Veto. The HOH and nominees are immune from being sent because they are already in the Veto."},
    {id:"invincibility",name:"BB Power of Invincibility (Comic-verse)",week:4,
      summary:"During Week 4, fan voting chose four houseguests to compete in a secret, individual competition (Power Path). The winner may save one of the next two evictees (including themselves) and immediately bring them back into the game, or let the power expire. If the power is used, the outgoing Head of Household may compete in the next HOH competition because both of their nominees stayed in the game."},
    {id:"humili-week",name:"Humili-Week (Humili-verse)",week:6,
      summary:"Every houseguest except the new HOH must be a Have-Not, taking turns sleeping in the Have-Not Room. They must announce whenever they use the bathroom, and if the house \"Stink-o-meter\" ever reaches 10/10 everyone wears gas masks until the air is no longer stinky. At the nomination ceremony the HOH names the safe houseguests by pieing them in the face, reminiscent of the old key wheel."},
    {id:"classic-jury-format",name:"Classic Jury Format",week:7,
      summary:"At the start of Week 7 Julie revealed the jury would go \"old school\": a Jury of Seven instead of a Jury of Nine."},
    {id:"scary-week-double-eviction",name:"Scary Week Double Eviction & Big Brother Zombies (Scary-verse)",week:7,
      summary:"The Week 7 Double Eviction has a Scary-verse twist: the two houseguests evicted on Day 51 become Big Brother Zombies and move back into the house that night. Week 8 plays out with no HOH or Veto competitions. The Zombies compete in Resurrection Rumble (an advantage) and then a Re-Entry competition, Do or Die: one returns to the game and the other is out for good. Because there were no competitions in Week 8, the outgoing HOH heading into Week 9 may compete again."},
    {id:"comic-week",name:"BB Comic-Week (Comic-verse)",week:11,
      summary:"Superpowers shake up all of Week 11. Under the Power of Invisibility the HOH completes their reign in secret and, unusually, is allowed to compete in the next HOH competition. Under the Power of Multiplicity two Powers of Veto are up for grabs and every remaining houseguest plays the first."}
  ],

  notes: [
    "17-houseguest custom cast: Houseguests 1-16 move in on premiere night; Houseguest 17 is the surprise 17th houseguest revealed after the premiere night competitions",
    "Premiere night: four nomination competitions (one per verse), then the Week 1 HOH saves two of the four nominees",
    "Week 1: one of the original sixteen is expelled after the Veto ceremony and before the live eviction",
    "The Nether Region runs in Week 2 (plus the premiere-night Scary-verse loser)",
    "BB Power of Invincibility is a one-time fan-chosen advantage in Week 4 (Power Path)",
    "Humili-Week is Week 6; Scary Week Double Eviction & BB Zombies run Weeks 7-8; Classic Jury of Seven starts Week 7",
    "BB Comic-Week (secret HOH + a second Veto) is Week 11; a second, ordinary double eviction is Week 12",
    "The season runs 14 weeks; Week 14 is the Final 4 week followed by the three-part Final HOH on finale night"
  ]
});
