// Fighter numbers for the ten newcomers, and every special move beyond the first two powers.
// Each special: n name, t text, p pose, u when the computer likes it, then rules read by combat.js and look read by fx.js.
'use strict';
const XM = (() => {
  // shot: path, look, colours and strength of something that leaves the hand
  const S = (look, path, o = {}) => ({ look, path, sp: .10, y: 1.1, r: .34, life: 90, hits: 1, ivl: 12, n: 1, ...o, m: { d: 60, hs: 24, bs: 15, kb: .09, lv: 'mid', st: 7, chip: .15, ...(o.m || {}) } });
  const cast = (n, t, p, u, pj, o = {}) => ({ n, t, p, u, s: 17, a: 2, r: 23, d: 0, cd: 190, proj: 1, y: [0, 0], pj, ...o });
  const hit = (n, t, p, u, o) => ({ n, t, p, u, s: 12, a: 5, r: 22, d: 90, hs: 27, bs: 17, kb: .12, lv: 'mid', st: 11, y: [.1, 1.05], cd: 200, chip: .15, kd: 1, vy: .11, ...o });
  const dive = (n, t, p, o = {}) => ({ n, t, p, u: 'air', s: 8, a: 40, r: 10, d: 84, hs: 27, bs: 17, kb: .10, lv: 'over', st: 11, y: [-.35, .7], air: 1, cd: 170, chip: .15, kd: 1, vy: .10, dive: [.10, -.17], reach: .8, ...o });
  const parry = (n, t, p, o = {}) => ({ n, t, p, u: 'def', s: 8, a: 4, r: 26, d: 120, hs: 34, bs: 0, kb: .10, lv: 'mid', st: 16, y: [0, 0], cd: 230, parry: [2, 20], kd: 1, vy: .15, ...o });
  const buff = (n, t, p, b, o = {}) => ({ n, t, p, u: 'free', s: 26, a: 2, r: 16, d: 0, cd: 420, y: [0, 0], buff: b, ...o });
  const specials = {
    hibari: {
      fA1: cast('Pinwheel', 'A blazing wheel flies out and comes back', 'toss', 'far', [S('wheel', 'boom', { sp: .17, r: .42, hits: 4, ivl: 13, life: 130, m: { d: 26, kb: .04 } })]),
      fA2: hit('Comet Rush', 'Shoulder charge wrapped in fire', 'charge', 'mid', { s: 13, a: 13, slide: .19, reach: .85, multi: 3, ivl: 4, d: 36, vy: .13 }),
      dA1: cast('Ground Spinner', 'A spitting firework skitters along the floor. Guard low', 'lowcast', 'far', [S('spinner', 'ground', { sp: .13, y: .2, r: .3, m: { d: 66, lv: 'low', kd: 1, vy: .09 } })], { s: 13 }),
      dA2: cast('Roman Candle', 'Five fireballs climb straight up. Stops jump-ins', 'raise', 'anti', [S('flamepillar', 'pillar', { dx: 1.0, delay: 3, life: 30, act: 24, hits: 4, ivl: 6, r: .5, tall: 1, m: { d: 30, vy: .12, kb: .03 } })], { s: 10 }),
      jA: dive('Falling Star', 'Drops out of the sky heel first', 'divekick', { dive: [.13, -.17] }),
    },
    bonta: {
      fA1: cast('Seed Volley', 'Three heavy seeds that bounce and bloom', 'toss', 'far', [S('seed', 'bounce', { n: 3, sp: .062, dsp: .026, vy: .11, r: .26, y: 1.5, life: 120, m: { d: 36 } })]),
      fA2: { n: 'Bear Bouquet', t: 'A hug you cannot guard against', p: 'grab', u: 'grab', s: 9, a: 4, r: 32, d: 175, throw: 1, lv: 'throw', y: [0, 1], mv: .05, cd: 240, reach: 1.15 },
      dA1: cast('Thorn Bed', 'Plants a flower bed that bites whoever steps in', 'lowcast', 'far', [S('thorns', 'mine', { dx: 1.7, y: .2, r: .62, arm: 26, life: 420, m: { d: 82, lv: 'low', vy: .13, kd: 1 } })], { cd: 300 }),
      dA2: buff('Spring Breeze', 'Breathes in the blossom and recovers health', 'raise', { heal: 85 }),
      jA: dive('Meteor Sit', 'Two hundred kilos, straight down', 'sit', { dive: [.02, -.21], d: 104, reach: .85, quake: 1 }),
    },
    nagi: {
      fA1: cast('Ink Wave', 'A breaking wave drawn in one stroke', 'slashcast', 'far', [S('wave', 'ground', { sp: .085, y: .65, r: .62, hits: 2, m: { d: 46, kb: .12 }, c: ['#1b2758', '#12c7d1'] })]),
      fA2: hit('Thousand Strokes', 'A blizzard of brush marks', 'flurry', 'mid', { s: 13, a: 32, r: 18, multi: 7, ivl: 5, d: 20, reach: 2.05, kb: .02, vy: 0, kd: 0, hs: 22 }),
      dA1: parry('Blank Page', 'Catches a blow and writes the answer', 'stance'),
      dA2: cast('Ink Pool', 'A dark pool opens underfoot. Guard low', 'lowcast', 'far', [S('pool', 'pillar', { at: 1, delay: 24, life: 60, act: 30, hits: 3, ivl: 9, r: .75, y: .2, m: { d: 30, lv: 'low', kb: .01, hs: 26, slow: 90 } })]),
      jA: cast('Falling Stroke', 'Flicks a blade of ink down at an angle', 'airslash', 'air', [S('inkblade', 'line', { sp: .13, vy: -.085, y: .9, r: .36, m: { d: 66 } })], { air: 1, s: 9, r: 14, cd: 150 }),
    },
    ume: {
      fA1: cast('Ball Lightning', 'A slow crackling orb that follows its target', 'cast', 'far', [S('orb', 'home', { sp: .05, r: .42, hits: 3, ivl: 14, life: 190, m: { d: 30, kb: .03 } })], { cd: 260 }),
      fA2: cast('Pinball', 'Bounces off the floor and both walls', 'toss', 'far', [S('pinball', 'bounce', { sp: .14, vy: .08, wall: 1, r: .28, hits: 3, ivl: 18, life: 200, y: 1.0, m: { d: 32 } })], { cd: 260 }),
      dA1: hit('Static Field', 'Everything within arm’s reach gets a shock', 'raise', 'anti', { s: 8, a: 20, r: 20, multi: 4, ivl: 5, d: 26, reach: 1.15, y: [0, 1.7], both: 1, vy: .12 }),
      dA2: buff('High Score', 'Extra spark, and harder hits for a while', 'cheer', { spark: 70, power: 360 }),
      jA: dive('Parasol Drop', 'Floats down spinning, hitting all the way', 'parasol', { dive: [.055, -.075], multi: 5, ivl: 6, d: 24, vy: .07, reach: .85 }),
    },
    amara: {
      fA1: cast('Crescent Cutter', 'Throws a slice of moon that returns', 'slashcast', 'far', [S('crescent', 'boom', { sp: .18, r: .42, hits: 3, ivl: 14, life: 130, m: { d: 36, kb: .05 } })]),
      fA2: hit('Meteor Shoulder', 'An armoured charge that sends rivals to the wall', 'charge', 'mid', { s: 17, a: 11, slide: .20, reach: .95, arm: 1, d: 112, kb: .24, vy: .10 }),
      dA1: hit('Moonrise', 'A rising uppercut that slips past attacks', 'upperL', 'anti', { s: 7, a: 13, r: 30, rise: .18, inv: 9, reach: .85, y: [0, 1.5], d: 100, vy: .19, kb: .04 }),
      dA2: cast('Gravity Press', 'The air itself falls on them, and stays heavy', 'raise', 'far', [S('press', 'pillar', { at: 1, delay: 30, life: 48, act: 8, r: .8, tall: 1, m: { d: 92, lv: 'over', vy: -.06, kd: 1, slow: 150, st: 13 } })], { cd: 260 }),
      jA: dive('Orbit Slam', 'Rides the greatblade to the ground', 'airslam', { dive: [.08, -.19], reach: 1.25, d: 98, quake: 1 }),
    },
    setsuna: {
      A1: cast('Icicle Volley', 'Three icicles in a fan', 'cast', 'far', [S('icicle', 'line', { n: 3, sp: .135, fan: .022, r: .24, y: 1.35, m: { d: 34, kb: .06 } })], { cd: 160 }),
      A2: hit('Frozen Axel', 'A leaping spin that hits three times', 'axel', 'mid', { s: 14, a: 30, leap: [.075, .135], reach: .95, multi: 3, ivl: 6, d: 40, y: [-.1, 1], vy: .12, cd: 200 }),
      fA1: cast('Snow Wheel', 'A spinning disc of ice along the floor. Guard low', 'lowcast', 'far', [S('snowdisc', 'ground', { sp: .105, y: .25, r: .34, hits: 2, m: { d: 40, lv: 'low', slow: 80 } })]),
      fA2: hit('Glacier Slide', 'Slides under high attacks', 'slidekick', 'mid', { s: 10, a: 16, r: 18, slide: .17, reach: .95, lv: 'low', y: [0, .4], d: 82, low: 1 }),
      dA1: parry('Frost Mirror', 'Their attack shatters against their own reflection', 'stance', { fz: 1 }),
      dA2: cast('Winter Spire', 'A spike of ice bursts out ahead', 'lowcast', 'anti', [S('spire', 'pillar', { dx: 1.35, delay: 8, life: 44, act: 9, r: .55, tall: 1, m: { d: 86, vy: .17, kd: 1, kb: .03, st: 11 } })]),
      jA: dive('Winter Dive', 'Blade first, straight through the cold', 'divekick', { dive: [.15, -.15] }),
    },
    otowa: {
      A1: cast('Power Chord', 'A wall of sound rolls forward', 'strum', 'far', [S('soundwall', 'line', { sp: .075, r: .75, y: 1.1, hits: 3, ivl: 11, life: 100, m: { d: 30, kb: .07 } })], { cd: 200 }),
      A2: hit('Stage Dive', 'Belly first into the front row', 'bellyflop', 'mid', { s: 15, a: 34, leap: [.105, .15], reach: .9, d: 104, lv: 'over', y: [-.1, .8], vy: .09, cd: 200 }),
      fA1: cast('Earworms', 'Three notes weave through the air', 'strum', 'far', [S('note', 'wave', { n: 3, sp: .085, dsp: .018, amp: .55, r: .28, y: 1.15, life: 120, m: { d: 32 } })]),
      fA2: hit('Feedback', 'Leans into the speaker. Nobody enjoys it', 'strum', 'close', { s: 9, a: 24, r: 18, multi: 5, ivl: 5, d: 24, reach: 1.7, kb: .05, vy: 0, kd: 0, ring: 1 }),
      dA1: hit('Bass Drop', 'Shakes the floor on both sides. Guard low', 'stompK', 'close', { s: 16, a: 6, r: 22, both: 1, reach: 2.2, lv: 'low', y: [0, .3], d: 86, vy: .14, quake: 1 }),
      dA2: buff('Encore', 'Faster feet and harder hits', 'cheer', { power: 360, haste: 420 }),
      jA: cast('Treble Rain', 'Notes rain down under her', 'airslash', 'air', [S('note', 'line', { n: 3, sp: .05, dsp: .045, vy: -.10, r: .26, y: .7, m: { d: 30 } })], { air: 1, s: 9, r: 14, cd: 160 }),
    },
    futa: {
      A1: cast('Cutting Gale', 'The fastest shot in the game', 'slashcast', 'far', [S('gale', 'line', { sp: .20, r: .34, y: 1.0, m: { d: 58, kb: .10 } })], { s: 12, cd: 130 }),
      A2: hit('Whirlwind Ride', 'Spins up inside his own storm', 'axel', 'anti', { s: 7, a: 22, r: 28, rise: .19, inv: 7, reach: .85, multi: 4, ivl: 5, d: 30, y: [0, 1.5], vy: .15, cd: 200 }),
      fA1: hit('Kite Swing', 'Swings the length of the stage on a kite string', 'kite', 'far', { s: 15, a: 40, leap: [.16, .125], reach: .95, d: 88, y: [-.2, .8], lv: 'over', cd: 210 }),
      fA2: hit('Vacuum Fan', 'One pull of the fan and they stumble in', 'pullback', 'far', { s: 16, a: 3, r: 22, pull: 1, reach: 4.2, d: 40, hs: 34, kb: 0, vy: 0, kd: 0 }),
      dA1: cast('Dust Devil', 'A little tornado that wanders and lifts', 'lowcast', 'far', [S('tornado', 'ground', { sp: .045, y: .9, r: .5, life: 170, hits: 2, ivl: 26, m: { d: 48, vy: .17, kd: 1, kb: .02 } })], { cd: 260 }),
      dA2: { ...hit('Slipstream', 'Rides the wind to the other side', 'palm', 'mid', { s: 22, a: 5, r: 18, reach: 1.0, d: 70, cd: 200 }), warp: 1 },
      jA: hit('Updraft', 'Kicks off the air and climbs again', 'axel', 'air', { air: 1, s: 5, a: 18, r: 10, dive: [.05, .16], multi: 3, ivl: 5, d: 26, reach: .85, y: [-.2, .9], vy: .11, cd: 180 }),
    },
    zenmai: {
      A1: cast('Cog Saw', 'A gear rolls out along the floor and back', 'lowcast', 'far', [S('gear', 'boom', { sp: .16, y: .45, r: .42, hits: 4, ivl: 12, life: 130, m: { d: 26, lv: 'low', kb: .04 } })], { cd: 190 }),
      A2: hit('Spring Fist', 'Her arm leaves without her', 'thrustL', 'far', { s: 16, a: 6, r: 24, reach: 3.1, d: 92, kb: .16, vy: .09, cd: 190, spring: 1 }),
      fA1: cast('Tea Service', 'A tiny tea server walks over politely, then explodes', 'lowcast', 'far', [S('teadoll', 'ground', { sp: .026, y: .35, r: .5, life: 260, m: { d: 100, vy: .15, kd: 1, st: 12 } })], { cd: 340 }),
      fA2: hit('Overwind', 'Spins like a top', 'top', 'mid', { s: 12, a: 28, r: 20, slide: .09, reach: 1.25, multi: 5, ivl: 6, d: 26, kb: .06, vy: .09 }),
      dA1: { ...hit('Trapdoor', 'Falls through the floor, returns behind', 'overhead', 'mid', { s: 27, a: 5, r: 20, reach: 1.6, d: 92 }), warp: 1 },
      dA2: buff('Rewind', 'Winds back lost health', 'windup', { red: 1, heal: 40, spark: 20 }),
      jA: hit('Propeller', 'Hovers on a whirling key', 'parasol', 'air', { air: 1, s: 6, a: 34, r: 8, dive: [.035, .02], hover: 1, multi: 5, ivl: 7, d: 22, reach: 1.1, y: [-.3, .9], vy: .06, cd: 200 }),
    },
    safiya: {
      A1: cast('Sand Lances', 'A row of spears runs along the ground', 'lowcast', 'far', [S('sandspike', 'pillar', { n: 4, dx: 1.1, step: .85, delay: 6, ddelay: 6, life: 40, act: 7, r: .42, y: .6, m: { d: 54, vy: .12, kd: 1, kb: .04 } })], { cd: 210 }),
      A2: cast('Borrowed Second', 'A slow hourglass that slows whoever it touches', 'cast', 'far', [S('hourglass', 'line', { sp: .035, r: .62, life: 210, hits: 3, ivl: 24, y: 1.1, m: { d: 26, kb: .02, slow: 150, hs: 26 } })], { cd: 300 }),
      fA1: cast('Scarabs', 'Three beetles that never quite give up', 'raise', 'far', [S('scarab', 'home', { n: 3, sp: .072, dsp: .012, spread: .7, r: .22, life: 200, m: { d: 28, kb: .04 } })], { cd: 260 }),
      fA2: { ...hit('Mirage Step', 'The one you hit was never there', 'slash', 'mid', { s: 24, a: 5, r: 20, reach: 1.6, d: 84 }), warp: 1 },
      dA1: cast('Quicksand', 'The floor gives way under them. Guard low', 'lowcast', 'far', [S('quicksand', 'pillar', { at: 1, delay: 26, life: 74, act: 44, hits: 3, ivl: 13, r: .8, y: .2, m: { d: 26, lv: 'low', kb: 0, hs: 30, slow: 120 } })], { cd: 260 }),
      dA2: parry('Turn the Glass', 'Takes the moment back', 'stance', { slow: 200 }),
      jA: dive('Dune Crash', 'Falls with the weight of a dune', 'airslam', { reach: 1.2, quake: 1, d: 92 }),
    },
    mamezo: {
      A1: hit('Boil Over', 'A long hiss of steam', 'steam', 'mid', { s: 13, a: 26, r: 18, multi: 5, ivl: 5, d: 23, reach: 1.9, kb: .05, vy: 0, kd: 0, cd: 180, steam: 1 }),
      A2: hit('Kettle Roll', 'Tucks in and rolls', 'ball', 'mid', { s: 11, a: 26, r: 18, slide: .15, reach: .75, multi: 3, ivl: 8, d: 38, kb: .09, vy: .10, cd: 200 }),
      fA1: cast('Acorn Toss', 'Bouncing acorns, four of them', 'toss', 'far', [S('acorn', 'bounce', { n: 4, sp: .05, dsp: .024, vy: .10, r: .2, y: 1.2, life: 130, m: { d: 26 } })]),
      fA2: hit('Belly Drum', 'Pon! And everyone nearby falls over', 'bellydrum', 'close', { s: 14, a: 7, r: 22, both: 1, reach: 1.5, d: 96, kb: .22, y: [0, 1.3] }),
      dA1: parry('Log Swap', 'You hit a log. He is above you', 'stance', { log: 1 }),
      dA2: { ...hit('Stone Statue', 'Turns to stone overhead. Guard standing', 'sit', 'far', { s: 22, a: 40, r: 24, reach: .8, d: 112, lv: 'over', y: [-.1, .8], quake: 1, cd: 260 }), warp: 'up' },
      jA: dive('Tanuki Cannon', 'Head first and laughing', 'headdive', { dive: [.20, -.08], d: 86 }),
    },
    ranju: {
      A1: hit('Crimson Mane', 'Whips his mane across half the stage', 'maneK', 'far', { s: 18, a: 7, r: 24, reach: 2.9, d: 94, kb: .16, cd: 180, mane: 1 }),
      A2: hit('Lion Tumble', 'A tumbling leap with claws', 'axel', 'mid', { s: 14, a: 34, leap: [.10, .13], reach: 1.05, d: 50, multi: 2, ivl: 9, y: [-.1, 1], cd: 200 }),
      fA1: cast('Paper Blizzard', 'Stage snow that cuts', 'raise', 'far', [S('confetti', 'line', { sp: .04, r: .72, life: 160, hits: 5, ivl: 13, y: 1.1, m: { d: 22, kb: .03 } })], { cd: 260 }),
      fA2: hit('Grand Entrance', 'Strides through anything', 'stride', 'mid', { s: 19, a: 14, r: 22, slide: .15, arm: 1, reach: 1.3, d: 108, kb: .2 }),
      dA1: parry('Mie', 'He strikes the pose. You wish you had not', 'mie', { d: 134 }),
      dA2: hit('Trapdoor Lift', 'Rises from under the stage', 'upperL', 'anti', { s: 8, a: 14, r: 30, rise: .185, inv: 8, reach: .95, y: [0, 1.5], d: 98, vy: .19, kb: .04 }),
      jA: dive('Curtain Fall', 'The great sword comes down with the curtain', 'airslam', { reach: 1.6, d: 96, dive: [.07, -.17] }),
    },
    nanami: {
      A1: cast('Breaker', 'A wave taller than you are', 'palm', 'far', [S('wave', 'ground', { sp: .10, y: .8, r: .7, hits: 2, ivl: 10, life: 86, m: { d: 48, kb: .15 }, c: ['#1479ff', '#a9f4ff'] })], { cd: 190 }),
      A2: hit('Anchor Drag', 'Hooks them and hauls', 'pullback', 'far', { s: 18, a: 4, r: 24, pull: 1, reach: 3.8, d: 56, hs: 34, kb: 0, vy: 0, kd: 0, cd: 220, chain: 1 }),
      fA1: cast('Bubble Cage', 'Pops slowly. Leaves you waterlogged', 'cast', 'far', [S('bubble', 'wave', { n: 2, sp: .05, dsp: .02, amp: .3, r: .5, life: 170, m: { d: 44, slow: 130, kb: .04, hs: 28 } })], { cd: 240 }),
      fA2: hit('Rip Current', 'Pulls the floor out from under you', 'slidekick', 'mid', { s: 11, a: 15, r: 20, slide: .17, reach: .9, lv: 'low', y: [0, .4], d: 84, low: 1 }),
      dA1: cast('Geyser', 'Hot water, straight up, right there', 'lowcast', 'far', [S('geyser', 'pillar', { at: 1, delay: 24, life: 58, act: 16, hits: 2, ivl: 8, r: .55, tall: 1, m: { d: 50, vy: .17, kd: 1, kb: .02 } })], { cd: 240 }),
      dA2: buff('Deep Breath', 'Four minutes on one lungful. Recovers health', 'raise', { heal: 70, spark: 30 }),
      jA: dive('Anchors Down', 'Exactly what it sounds like', 'airslam', { dive: [.05, -.23], d: 106, reach: .95, quake: 1 }),
    },
    soan: {
      A1: cast('Spore Cloud', 'Drifts, lingers and poisons', 'palm', 'far', [S('spores', 'line', { sp: .034, r: .7, life: 200, hits: 4, ivl: 20, y: 1.0, m: { d: 18, kb: .02, dot: 150 } })], { cd: 230 }),
      A2: cast('Puffball', 'Plants a mushroom that waits', 'lowcast', 'far', [S('puffball', 'mine', { dx: 1.5, y: .3, r: .7, arm: 24, life: 480, m: { d: 74, vy: .14, kd: 1, dot: 180 } })], { cd: 240 }),
      fA1: hit('Toadstool Spring', 'Bounces off a cap and comes down hard', 'kneeleap', 'mid', { s: 15, a: 40, leap: [.085, .20], reach: .85, d: 94, lv: 'over', y: [-.2, .8] }),
      fA2: hit('Cane Flurry', 'Surprisingly fast for seventy-one', 'flurry', 'close', { s: 10, a: 28, r: 18, multi: 7, ivl: 4, d: 18, reach: 1.45, kb: .02, vy: 0, kd: 0, hs: 21 }),
      dA1: cast('Mycelium', 'Threads race underground. Guard low', 'lowcast', 'far', [S('mycelium', 'ground', { sp: .12, y: .15, r: .3, m: { d: 58, lv: 'low', dot: 120, hs: 28 } })]),
      dA2: buff('Bitter Tonic', 'Tastes terrible. Heals, and sharpens the mind', 'drink', { heal: 60, power: 300 }),
      jA: dive('Cap Glide', 'Drifts down under his hat, shedding spores', 'parasol', { dive: [.075, -.055], multi: 4, ivl: 8, d: 22, vy: .06, dot: 120 }),
    },
    orie: {
      A1: cast('Crane Flock', 'Three paper cranes find their way', 'toss', 'far', [S('crane', 'home', { n: 3, sp: .085, dsp: .012, spread: .6, r: .24, life: 160, m: { d: 30, kb: .05 } })], { cd: 210 }),
      A2: { n: 'Snip', t: 'Between the blades there is no guard', p: 'snip', u: 'grab', s: 10, a: 4, r: 30, d: 165, throw: 1, lv: 'throw', y: [0, 1], mv: .04, cd: 230, reach: 1.45 },
      fA1: cast('Paper Plane', 'Glides out, turns, glides home', 'toss', 'far', [S('plane', 'boom', { sp: .165, r: .34, hits: 3, ivl: 15, life: 140, m: { d: 34, kb: .06 } })]),
      fA2: hit('Accordion', 'Unfolds a long, long way', 'thrustL', 'far', { s: 15, a: 7, r: 23, reach: 2.7, d: 88, kb: .15, accordion: 1 }),
      dA1: parry('Gift Box', 'Folds the attack up and hands it back', 'stance'),
      dA2: cast('Paper Tiger', 'Not as harmless as they say', 'palm', 'far', [S('tiger', 'ground', { sp: .095, y: .7, r: .62, hits: 3, ivl: 9, life: 100, m: { d: 36, kb: .08 } })], { cd: 260, s: 20 }),
      jA: dive('Pleat Drop', 'Skirts out, scissors down', 'airslam', { reach: 1.2, d: 90 }),
    },
  };
  const stats = {
    setsuna: { hp: 980, wf: .045, wb: .040, dash: .160, jump: .172, jx: .052, w: .28, h: 1.80, wt: .95, dmg: 1.08 },
    otowa: { hp: 1150, wf: .038, wb: .032, dash: .142, jump: .165, jx: .048, w: .34, h: 1.76, wt: 1.05, dmg: 1.21 },
    futa: { hp: 1020, wf: .050, wb: .043, dash: .172, jump: .186, jx: .062, w: .28, h: 1.62, wt: .88, dmg: 1.17 },
    zenmai: { hp: 1000, wf: .036, wb: .034, dash: .150, jump: .160, jx: .044, w: .27, h: 1.90, wt: 1.0, dmg: 1.02 },
    safiya: { hp: 890, wf: .034, wb: .032, dash: .136, jump: .162, jx: .044, w: .30, h: 1.95, wt: 1.0, dmg: 0.92 },
    mamezo: { hp: 1250, wf: .038, wb: .034, dash: .148, jump: .170, jx: .052, w: .40, h: 1.30, wt: 1.1, dmg: 1.35 },
    ranju: { hp: 1080, wf: .036, wb: .029, dash: .140, jump: .158, jx: .045, w: .38, h: 1.98, wt: 1.2, dmg: 1.03 },
    nanami: { hp: 1090, wf: .039, wb: .032, dash: .144, jump: .160, jx: .046, w: .35, h: 1.66, wt: 1.15, dmg: 1.05 },
    soan: { hp: 790, wf: .036, wb: .037, dash: .150, jump: .172, jx: .050, w: .26, h: 1.72, wt: .85, dmg: 0.87 },
    orie: { hp: 1170, wf: .035, wb: .031, dash: .136, jump: .160, jx: .044, w: .40, h: 1.88, wt: 1.15, dmg: 1.18 },
  };
  const tweak = {
    setsuna: { L: { s: 4 }, L3: { kb: .13 }, fH: { lv: 'over', s: 19 }, W: { s: 13, d: 84 }, jH: { a: 10 } },
    otowa: { L: { d: 34 }, H: { s: 11, d: 84, mv: .08 }, fH: { d: 94, vy: .14 }, W: { s: 15, d: 98 } },
    futa: { L: { s: 4, d: 28 }, L2: { s: 5 }, H: { s: 8, d: 66 }, fH: { mv: .18, s: 14, d: 76 }, W: { s: 12, d: 80 }, dH: { s: 6 } },
    zenmai: { L: { s: 6, d: 34, kb: .06 }, H: { s: 12, d: 84 }, fH: { s: 18, multi: 3, ivl: 4, d: 34, a: 13 }, W: { s: 15, d: 92 } },
    safiya: { L: { s: 6 }, W: { s: 16, d: 94, kb: .18 }, fH: { s: 16, lv: 'low', y: [0, .5] }, fW: { d: 108 } },
    mamezo: { L: { s: 5, d: 36 }, H: { s: 12, d: 86, kb: .16 }, fH: { mv: .15, d: 84, y: [.1, 1.1] }, W: { s: 14, d: 90 } },
    ranju: { L: { s: 6, d: 38 }, H: { s: 13, d: 94 }, fH: { arm: 1, s: 20, d: 100 }, W: { s: 17, d: 108 }, fW: { s: 24, d: 124 } },
    nanami: { L: { d: 38 }, H: { s: 11, d: 88 }, fH: { lv: 'over', s: 20, d: 96 }, W: { s: 17, d: 112, kb: .2 }, fW: { s: 25, d: 126, arm: 1 } },
    soan: { L: { s: 4, d: 28 }, L3: { d: 50 }, H: { s: 9, d: 68 }, fH: { s: 14, d: 72 }, W: { s: 12, d: 78 }, dW: { s: 11 } },
    orie: { L: { s: 6, d: 38 }, H: { s: 12, d: 90 }, fH: { s: 18, d: 96, kb: .2 }, W: { s: 15, d: 100 } },
  };
  // measured from the posed models
  const reach = {
    setsuna: { L: 0.85, L2: 0.99, L3: 1.09, H: 0.95, fH: 1.03, dL: 0.82, dH: 0.66, dW: 2.01, W: 2.12, fW: 1.98, jL: 0.77, jH: 0.87, jW: 1.85, T: 0.76 },
    otowa: { L: 0.93, L2: 0.76, L3: 0.66, H: 0.66, fH: 0.72, dL: 0.72, dH: 0.66, dW: 1.54, W: 1.58, fW: 1.51, jL: 0.68, jH: 0.97, jW: 1.2, T: 0.67 },
    futa: { L: 0.92, L2: 0.77, L3: 0.79, H: 0.91, fH: 0.73, dL: 0.66, dH: 0.66, dW: 1.43, W: 1.49, fW: 1.38, jL: 0.66, jH: 0.75, jW: 1.38, T: 0.67 },
    zenmai: { L: 0.95, L2: 0.98, L3: 0.93, H: 1.0, fH: 0.66, dL: 0.79, dH: 0.66, dW: 1.83, W: 1.89, fW: 1.8, jL: 0.85, jH: 0.82, jW: 1.45, T: 0.72 },
    safiya: { L: 0.99, L2: 1.04, L3: 0.98, H: 1.01, fH: 1.16, dL: 0.83, dH: 0.66, dW: 1.83, W: 1.89, fW: 1.79, jL: 0.78, jH: 0.87, jW: 1.44, T: 0.75 },
    mamezo: { L: 0.76, L2: 0.75, L3: 0.66, H: 0.66, fH: 0.66, dL: 0.66, dH: 0.66, dW: 1.39, W: 1.43, fW: 1.31, jL: 0.69, jH: 0.87, jW: 1.04, T: 0.66 },
    ranju: { L: 1.18, L2: 1.17, L3: 1.26, H: 1.03, fH: 1.26, dL: 0.99, dH: 0.66, dW: 2.19, W: 2.27, fW: 2.09, jL: 0.75, jH: 0.89, jW: 1.67, T: 0.81 },
    nanami: { L: 0.72, L2: 0.66, L3: 0.66, H: 0.66, fH: 0.87, dL: 0.66, dH: 0.66, dW: 1.52, W: 1.56, fW: 1.44, jL: 0.75, jH: 0.66, jW: 1.15, T: 0.66 },
    soan: { L: 0.95, L2: 0.96, L3: 1.69, H: 0.75, fH: 1.0, dL: 0.67, dH: 0.66, dW: 1.59, W: 1.69, fW: 1.58, jL: 0.66, jH: 0.77, jW: 1.55, T: 0.74 },
    orie: { L: 0.97, L2: 0.74, L3: 1.25, H: 0.66, fH: 0.97, dL: 0.7, dH: 0.66, dW: 1.67, W: 1.71, fW: 1.61, jL: 0.66, jH: 1.09, jW: 1.29, T: 0.72 },
  };
  return { specials, stats, tweak, reach, KEYS: ['A1', 'A2', 'fA1', 'fA2', 'dA1', 'dA2', 'jA'] };
})();
if (typeof module !== 'undefined') module.exports = XM;
