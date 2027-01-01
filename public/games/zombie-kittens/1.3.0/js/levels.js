/* Levels are assembled from hand-drawn ASCII chunks. The last row of a chunk is the ground surface.
   # ground   = thin platform (drop through with Down)   _ thick floating platform   / s \ slopes
   B breakable block   ? mystery block   S solid block   G goo block (hurts)
   H ladder   W scratch wall (climb it)   ^ bounce pad (2 wide)   M / V moving platform (2 wide)
   C coin   i item   h hazard   p prop   c couch   t scratch post   k checkpoint flag
   O ball to whack   U updraft or geyser   > < conveyor belt   F timed flame   Q bubble spout   R shopping cart   g ghost shelf (2 wide)
   n person   w wildlife   e shelter mutant   f flying mutant   b mutant baby (grows if you wait)   z fume zombie   X boss */
const CHUNKS = {
  start: ['', '', '....CCC.......', '', '......p.....n.', '##############'],
  stroll: ['...........CCC......', '', '......___...?B?.....', '', '.n..p.....w...n..p..', '####################'],
  hop: ['.........CCC........', '.........===........', '', '....===.......===...', '..C.................', '.w..n...e..h...n..w.', '####################'],
  pit: ['..........C.........', '.........C.C........', '', '........====....i...', '..p................w', '#######......#######', '#######......#######'],
  hill: ['', '.......CCC..........', '.......n.w..........', '...../######\\.......', '.p../s######s\\...e..', '####################'],
  tower: ['..........CCC.......', '.........i.n........', '.......H======......', '.......H............', '...B?B.H....===.....', '.......H............', '.......H......f.....', '.e..c..H...w......n.', '####################'],
  wall: ['...........CCCC.....', '...........n.pw.....', '.........W#######...', '.........W#######...', '.........W#######.C.', '.........W#######...', '..t.w...^^#######.e.', '####################'],
  bounce: ['.......C...C........', '......===.===...i...', '..............____..', '', '', '', '.n..^^....h..^^...w.', '####################'],
  movers: ['', '....CCCCCC..........', '', '', '.w......M......p..n.', '#####.........######', '#####.........######'],
  lifts: ['..............CCC...', '..........e....i....', '.........______......', '', '', '......V.............', '.p..n......b....w..h', '####################'],
  blocks: ['', '......CCCCC.........', '.....SBB?BBS........', '', '', '..e....w.....G.n..p.', '####################'],
  nest: ['', '.....CC.....CC......', '....____...____.....', '.....b.......b......', '', '..h....e..t....f..c.', '####################'],
  steps: ['', '...........CC.......', '..........n..w......', '.......###....###...', '.......###....###...', '....##.........##...', '.c..##..e.h.n..##.p.', '####################'],
  roof: ['....CCCCCCCC........', '......w....n.....i..', '..H==============...', '..H.................', '..H....B??B.........', '..H.................', '..H...............f.', '.kH..e..p...b..n....', '####################'],
  crowd: ['', '......CCCC..........', '.....======.........', '', '.n..w..n..p..n..w.n.', '####################'],
  check: ['', '', '......i.......', '', '...k.......t..', '##############'],
  gauntlet: ['', '..C...C...C...C.....', '', '...==....==....==...', '', '.h...e..h...f...h.z.', '####################'],
  den: ['', '', '....CCC..........CCC....', '....===..........===....', '', '', '..........A.............', '########################'],
  tide1: ['', '........CCC.........CCC.......', '', '', '............##.........##.....', '.L...n......##....w....##...e.', '##############################'],
  tide2: ['', '.........CCC........CCC.......', '', '..........C..........C........', '..n......................w....', '#########....#######...#######', '#########....#######...#######'],
  tide3: ['', '......CCC...CCC...............', '......===...===.....###.......', '', '..................##.##.......', '..e..n......w.....##.##..N....', '##############################'],
  arena: ['', '', '', '', '...====..........====....', '', '', '..k.........i.......X....', '##########################'],
  rush: ['', '', '......CCCC..........CCCC......', '......____..........____......', '', '', '...====......____......====...', '', '', '.p....t......c......p.......p.', '##############################']
};
Object.assign(CHUNKS, { // two for every place, built round its own toy
  balls1: ['', '...........CC.CC....', '', '..........B....B....', '..w.O..n..B.ee.B..w.', '####################'],
  balls2: ['', '......CCC...........', '......O.............', '...../###\\..........', '..n./s###s\\..e.w.B..', '####################'],
  vents: ['....CCCC....CCCC....', '....====....====..i.', '', '', '', '', '..U.......n.U....w..', '####################'],
  ventpit: ['........CCCC........', '........====........', '', '', '', '.U..w..........n..U.', '#######......#######', '#######......#######'],
  belts: ['....CC......CC......', '....==......==......', '', '', '.n>>>>>>.h.<<<<<<e..', '####################'],
  beltpit: ['........CCCC........', '........====........', '', '..n>>>>......<<<<.w.', '#######......#######', '#######......#######'],
  ovens: ['', '....CC...CC...CC....', '', '', '..F...F..e.F..n..F..', '####################'],
  ovens2: ['......i...CCCC......', '.....===..====......', '', '', '.F..F..e..F.w.F..z..', '####################'],
  suds: ['..............CCCC..', '.............======.', '', '', '', '', '..Q....n.w...Q...e..', '####################'],
  suds2: ['...CCC......CCC.....', '...____.....____..i.', '', '', '', '', '..e.Q...n..Q....b...', '####################'],
  carts: ['', '......C.C.C.C.C.....', '', '', '..R....e.w..n.e..w..', '####################'],
  carts2: ['', '......CCCCCCCC......', '', '.........B....B.....', '..R.n..e.B..e.B..w..', '####################'],
  geysers: ['....CCC......CCC....', '....====.....====.i.', '', '', '', '', '..U......e.U.....w..', '####################'],
  geyserpit: ['........CCCC........', '........====........', '', '', '', '.U..n..........e..U.', '#######......#######', '#######......#######'],
  ghosts: ['', '......CC..CC..CC....', '', '......g...g...g.....', '..w..............e..', '#####..........#####', '#####..........#####'],
  ghosts2: ['..CCC.....CCC...i...', '..====....====..g...', '', '......g.......g.....', '..e...b..n.....z....', '####################']
});
const SETS = [ // enemies per level: shelter mutants, wildlife, boss
  { e: ['mutatedhamsters', 'barelypluckedparakeets'], w: ['micerats', 'birds'], boss: 'b_mutatedhamsters', bn: 'HAMZILLA', folk: ["runningscaredcivilians", "gramps", "groomer"], map: ['start', 'stroll', 'balls1', 'hop', 'crowd', 'check', 'den', 'balls2', 'blocks', 'nest', 'pit', 'stroll', 'arena'] },
  { e: ['feraldogs', 'skeletonsnakes'], w: ['raccoons', 'micerats'], boss: 'b_raccoons', bn: 'THE TRASH KING', folk: ["mailer", "naiveobliviouspeople", "grocer"], map: ['start', 'hop', 'vents', 'tower', 'crowd', 'check', 'den', 'steps', 'tide1', 'tide2', 'tide3', 'ventpit', 'nest', 'blocks', 'crowd', 'wall', 'arena'] },
  { e: ['deformedfish', 'rancidrabbits'], w: ['raccoons', 'birds'], boss: 'b_deformedfish', bn: 'SUSHI’S REVENGE', folk: ["grocer", "chef", "runningscaredcivilians"], map: ['start', 'nest', 'belts', 'wall', 'stroll', 'movers', 'check', 'den', 'tower', 'beltpit', 'lifts', 'crowd', 'hill', 'gauntlet', 'arena'] },
  { e: ['mutatedhamsters', 'feraldogs'], w: ['micerats', 'squirrels'], boss: 'b_zombieturnedpeople', bn: 'EXTRA LARGE LARRY', folk: ["zombieturnedpeople", "naiveobliviouspeople", "mailer"], map: ['start', 'crowd', 'ovens', 'hill', 'gauntlet', 'check', 'den', 'roof', 'tide1', 'tide3', 'ovens2', 'nest', 'crowd', 'bounce', 'arena'] },
  { e: ['feraldogs', 'rancidrabbits'], w: ['skunks', 'chipmunks'], boss: 'b_feraldogs', bn: 'BAD HAIR DAY', folk: ["groomer", "gramps", "plumber"], map: ['start', 'suds', 'nest', 'wall', 'crowd', 'check', 'den', 'bounce', 'movers', 'suds2', 'crowd', 'hill', 'roof', 'arena'] },
  { e: ['barelypluckedparakeets', 'deformedfish'], w: ['squirrels', 'micerats'], boss: 'b_barelypluckedparakeets', bn: 'POLLY WANTS BRAINS', folk: ["ranger", "runningscaredcivilians", "naiveobliviouspeople"], map: ['start', 'carts', 'lifts', 'crowd', 'pit', 'check', 'den', 'roof', 'nest', 'carts2', 'hop', 'movers', 'crowd', 'arena'] },
  { e: ['skeletonsnakes', 'deformedfish'], w: ['micerats', 'skunks', 'raccoons'], boss: 'b_skeletonsnakes', bn: 'RATTLE OF THE DEEP', folk: ["plumber", "mailer", "chef"], map: ['start', 'geysers', 'wall', 'nest', 'gauntlet', 'check', 'den', 'tower', 'tide1', 'tide2', 'tide3', 'geyserpit', 'lifts', 'steps', 'crowd', 'roof', 'arena'] },
  { e: ['rancidrabbits', 'skeletonsnakes', 'mutatedhamsters'], w: ['squirrels', 'birds', 'chipmunks'], boss: 'b_meltdown', bn: 'MEGA MELTDOWN', folk: ["ranger", "groomer", "zombieturnedpeople", "plumber"], map: ['start', 'crowd', 'balls2', 'roof', 'ghosts', 'gauntlet', 'check', 'den', 'nest', 'tide1', 'tide2', 'tide3', 'ghosts2', 'tower', 'gauntlet', 'crowd', 'arena'] }
];
const ROWS = 15, GROUND = 12, T = 64, Y0 = -192; // row 12's top edge is y = 576
function buildLevel(names, seed) {
  let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const W = names.reduce((a, n) => a + CHUNKS[n].at(-1).length, 0), g = Array.from({ length: ROWS }, () => Array(W).fill('.')), sp = []; let ox = 0, arenaX = 0;
  names.forEach(n => {
    const c = CHUNKS[n], w = c.at(-1).length, two = c.at(-2).includes('#') && c.at(-2).length >= 19 && /^#+\.+#+\.?$/.test(c.at(-2)), top = GROUND - (c.length - 1) + (two ? 1 : 0);
    if (n === 'arena') arenaX = ox;
    c.forEach((row, r) => { for (let x = 0; x < w; x++) { const ch = row[x] || '.', y = top + r; if (y < 0) continue; if ('#=_/\\sBS?GHW'.includes(ch)) g[y][ox + x] = ch; else if (ch !== '.') sp.push({ ch, x: ox + x, y }); } });
    for (let x = 0; x < w; x++) if (g[GROUND][ox + x] === '#') for (let y = GROUND + 1; y < ROWS; y++) g[y][ox + x] = '#';
    ox += w;
  });
  return { g, W, sp, rnd, arenaX: arenaX * T, w: W * T };
}
