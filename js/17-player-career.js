// --- player career: tables
// CAREER mode: you are one drafted player (QB or WR; RB comes later), not the coach. The computer runs your team like any other.
// PCR = every tunable and table, pcr = the career's state (null = not in a Career; saved as the save's `pcr` block), pcrOn() = a Career game / week
// is the one on screen. Loaded after 00-16: nothing earlier touches PCR / pcr at load time, only inside functions.
// Every position difference comes from PCR.pos[pos]: arch (archetypes: base attribute weights summing to 5, `cap` = a low ceiling for one attribute,
// ht / wt = body offsets from the group's average, fit = what a team's scheme rewards, sig = signature perk id), goals, perks, ink, drills, trust tiers,
// chem (the REPS partner), depth (how many of the group play), snap (how your snaps come), age (decline start vs the group's), ev (events tag), rival.
// the Career's own button labels wear the franchise's button materials (10, BTN_LABEL_MAT: new keys only)
Object.assign(BTN_LABEL_MAT, { 'FACE': BM('idcard'), 'GEAR': BM('clipboard', 'btnJersey'), 'DRAFT DAY': BM('ticket', 'btnFootball'), 'DRAFT NIGHT': BM('ticket', 'btnFootball'), 'PERKS': BM('foil', 'star'),
  'STANDINGS': BM('graph', 'btnBars'), 'DRILL': BM('playbook', 'btnCone'), 'REPS': BM('card', 'btnFootball', 'go'), 'FILM': BM('card', 'btnFilm', 'go'), 'REST': BM('sticky'),
  'RETIRE': BM('card', null, 'danger'), 'DEMAND TRADE': BM('carbon', 'btnSwap'), 'TRANSFER': BM('carbon', 'btnSwap'), 'SIM IT': BM('dice', 'dice'), 'CUSTOM SLIDERS': BM('index') });
// a layout rect by index, made once and kept: menuBtn keeps a button's hover / press easing on its rect object, so a fresh object each frame never animates
function pcrRects(f) { const C = new Map(); return (i, n) => { const k = n == null ? i : i * 64 + n; let b = C.get(k); if (!b) C.set(k, b = f(i, n)); return b; }; }
const PCR = {
  rec: {   // recruit type: raw = starting attribute total (of 75), pts = potential (of 60), stock = draft stock 0-1, patience = x trust lost
    five: { name: 'FIVE-STAR', tip: 'Big talent and draft buzz, but coaches lose patience fast', raw: 43, pts: 48, stock: 0.95, patience: 1.4 },
    three: { name: 'THREE-STAR', tip: 'A steady start with room to grow either way', raw: 38, pts: 50, stock: 0.6, patience: 1 },
    walk: { name: 'WALK-ON', tip: 'Low start, big ceiling, and coaches give you time', raw: 33, pts: 55, stock: 0.25, patience: 0.8 },
  },
  recOrder: ['five', 'three', 'walk'],
  pos: {
    QB: { open: true, name: 'QUARTERBACK', chem: 'WR', depth: 1, snap: 'start', age: 3, ev: 'qb', rival: 'def', drills: ['rings', 'pocket', 'twomin'], perks: [], ink: {},
      // trust tiers (pcr.trust 0-100): audibles / hot routes allowed, wave = Q turns a run call into a pass, call = you call your own plays
      trust: [{ t: 0, aud: 0, hot: 0 }, { t: 30, aud: 1, hot: 1 }, { t: 50, aud: 2, hot: 2, wave: 1 }, { t: 75, aud: 9, hot: 9, wave: 1, call: 1 }],
      tw: { pc: 0.4, pt: 3, pi: -5, sq: -1, fm: -4, win: 4, loss: -2, goal: 2 },   // trust per completion / TD pass / pick / sack / fumble / win / loss / goal met (losses x the recruit's patience)
      tk: ['pc', 'pt', 'pi', 'sq', 'fm'], toKeys: ['pi', 'fm'], inc: { key: 'py', n: 3000, cr: 3 },   // (inc = a deal's incentive: this season total pays cr credits)   // (your PST line's keys trust reads after each play; the turnovers that bench you)
      goals: ['catch', 'air', 'td'],   // GOAL_DEFS ids the QB's three goals a game come from
      arch: {
        pocket: { name: 'POCKET PASSER', w: { str: 0.9, spd: 0.7, acc: 1.35, pow: 1.0, awr: 1.05 }, cap: { spd: 8 }, ht: 1, wt: 4, fit: { pass: 1, form: 0.5 }, sig: 'qbTouch' },
        gun: { name: 'GUNSLINGER', w: { str: 1.0, spd: 0.85, acc: 0.95, pow: 1.35, awr: 0.85 }, cap: { awr: 9 }, ht: 1, wt: 8, fit: { pass: 1, form: 0 }, sig: 'qbDeep' },
        scram: { name: 'SCRAMBLER', w: { str: 0.9, spd: 1.4, acc: 0.85, pow: 0.95, awr: 0.9 }, cap: { acc: 10 }, ht: -1, wt: -10, fit: { pass: -1, form: -0.5 }, sig: 'qbRun' },
        gen: { name: 'FIELD GENERAL', w: { str: 0.85, spd: 0.8, acc: 1.05, pow: 0.9, awr: 1.4 }, cap: { pow: 9 }, ht: 0, wt: 0, fit: { pass: 0.5, form: 0.5 }, sig: 'qbRead' },
      } },
    WR: { open: true, name: 'RECEIVER', chem: 'QB', depth: 3, snap: 'form', age: -1, ev: 'wr', rival: 'CB', drills: ['routes'], perks: [], ink: {},
      // trust tiers: callFor = CALL FOR IT uses a game, route = R changes your own route before the snap, target = once a drive CALL FOR IT is a sure look
      trust: [{ t: 0, callFor: 1 }, { t: 35, callFor: 2 }, { t: 55, callFor: 3, route: 1 }, { t: 80, callFor: 4, route: 1, target: 1 }],
      tw: { rc: 1, rt: 3, dr: -4, fm: -4, win: 3, loss: -1.5, goal: 2, cfMiss: -2 }, inc: { key: 'ry', n: 800, cr: 3 }, tk: ['rc', 'rt', 'dr', 'fm'], toKeys: ['dr', 'fm'], goals: ['wrRec', 'wrNoDrop', 'wr3rd'],
      arch: {
        deep: { name: 'DEEP THREAT', w: { str: 0.8, spd: 1.4, ctc: 1.0, agi: 1.0, awr: 0.8 }, cap: { str: 8 }, ht: 0, wt: -8, fit: { pass: 1, form: 0.5, qb: 'pow' }, sig: 'wrRelease' },
        poss: { name: 'POSSESSION', w: { str: 1.0, spd: 0.8, ctc: 1.4, agi: 0.85, awr: 0.95 }, cap: { spd: 10 }, ht: 1, wt: 6, fit: { pass: 0.5, form: 0, qb: 'acc' }, sig: 'wrHands' },
        tech: { name: 'ROUTE TECHNICIAN', w: { str: 0.7, spd: 0.95, ctc: 1.0, agi: 1.2, awr: 1.15 }, cap: { str: 8 }, ht: -1, wt: -6, fit: { pass: 0.5, form: 0.5, qb: 'acc' }, sig: 'wrBreak' },
        big: { name: 'BIG BODY', w: { str: 1.4, spd: 0.85, ctc: 1.1, agi: 0.75, awr: 0.9 }, cap: { agi: 9 }, ht: 3, wt: 18, fit: { pass: 0.5, form: -0.5, qb: 'pow' }, sig: 'wrJump' },
        play: { name: 'PLAYMAKER', w: { str: 0.85, spd: 1.2, ctc: 0.8, agi: 1.25, awr: 0.9 }, cap: { ctc: 10 }, ht: -2, wt: -10, fit: { pass: 0, form: 0.5, qb: 'acc' }, sig: 'wrYac' },
      } },
    RB: { open: false, name: 'RUNNING BACK', chem: 'OL', depth: 1, snap: 'share', age: -3, ev: 'rb', rival: 'LB', drills: ['gauntlet'], perks: [], ink: {},
      trust: [{ t: 0 }, { t: 30, third: 1 }, { t: 55, goal: 1 }, { t: 80, ask: 1 }], tw: {}, inc: { key: 'cy', n: 800, cr: 3 }, tk: [], toKeys: [], goals: ['rush', 'td'],
      arch: {
        power: { name: 'POWER BACK', w: { str: 1.25, spd: 0.8, ctc: 0.8, awr: 0.9, bal: 1.25 }, cap: { spd: 10 }, ht: 0, wt: 14, fit: { pass: -1, form: 0.5 }, sig: 'rbTruck' },
        speed: { name: 'SPEED BACK', w: { str: 0.85, spd: 1.45, ctc: 0.85, awr: 0.9, bal: 0.95 }, cap: { ctc: 9 }, ht: -1, wt: -10, fit: { pass: 0, form: -0.5 }, sig: 'rbBurst' },
        elus: { name: 'ELUSIVE BACK', w: { str: 0.75, spd: 1.2, ctc: 0.9, awr: 0.9, bal: 1.25 }, cap: { str: 8 }, ht: -2, wt: -8, fit: { pass: 0, form: 0 }, sig: 'rbJuke' },
        recv: { name: 'RECEIVING BACK', w: { str: 0.85, spd: 0.95, ctc: 1.3, awr: 1.15, bal: 0.75 }, cap: { bal: 9 }, ht: 0, wt: -4, fit: { pass: 1, form: -0.5 }, sig: 'rbHands' },
      } },
  },
  posOrder: ['QB', 'WR', 'RB'],
  // draft night: he goes into a real class at the slot his stock says (picks / spread), the teams pick on the franchise board (draftChoice); need, fit and hometown only break ties
  draft: { picks: 224, spread: 24, need: 1, fit: 0.6, home: 0.35, tie: 0.3, age: 21 },   // (tie = how much need / fit / hometown add to a team's score of him on the board)
  // settings rows the coach owns in a Career (greyed, one note on a press)
  setLock: ['simDef', 'spd', 'deals', 'scouts', 'deadline'],
  // the NEW PLAYER page (laptop units)
  ui: {
    face: { x: 60, y: 296, w: 154, h: 48 }, gear: { x: 226, y: 296, w: 154, h: 48 }, first: { x: 60, y: 360, w: 320, h: 50 }, last: { x: 60, y: 418, w: 320, h: 50 },
    hand: [{ x: 60, y: 484, w: 152, h: 46 }, { x: 228, y: 484, w: 152, h: 46 }], homePrev: { x: 60, y: 548, w: 46, h: 46 }, homeNext: { x: 334, y: 548, w: 46, h: 46 },
    pos: pcrRects(i => ({ x: 440 + i * 166, y: 110, w: 154, h: 56 })), rec: pcrRects(i => ({ x: 440 + i * 272, y: 206, w: 222, h: 84 })), recQ: pcrRects(i => ({ x: 668 + i * 272, y: 233, w: 30, h: 30 })),   // (each recruit card's ? sits beside it)
    arch: pcrRects((i, n) => { const w = Math.floor((812 - (n - 1) * 10) / n); return { x: 440 + i * (w + 10), y: 330, w, h: 190 }; }),
    diffPrev: { x: 440, y: 560, w: 50, h: 50 }, diffNext: { x: 720, y: 560, w: 50, h: 50 }, custom: { x: 790, y: 560, w: 210, h: 50 },
    card: { x: 340, y: 120, w: 600, h: 440 },
  },
  nameMax: 14,
  // the GEAR page (01's GEAR kinds through gearOf / gearSet; looks only): a row a kind, its names by value
  gear: { rows: [['glove', 'GLOVES', ['KIT', 'BARE', 'WHITE', 'BLACK', 'TWO-TONE']], ['wrist', 'WRISTS', ['NONE', 'TAPE ONE', 'TAPE BOTH', 'BAND ONE', 'BAND BOTH']],
      ['sleeve', 'SLEEVES', ['NONE', 'ONE', 'BOTH']], ['sleeveC', 'SLEEVE COLOUR', ['TEAM', 'BLACK', 'WHITE']], ['tat', 'TATTOOS', ['NONE', 'FOREARM', 'UPPER ARM', 'BOTH']],
      ['cleat', 'CLEATS', ['KIT', 'WHITE', 'BLACK', 'HIGH-TOP SPATS']], ['towel', 'TOWEL', ['NO', 'YES']], ['visor', 'VISOR', ['NONE', 'CLEAR', 'SMOKE']],
      ['eb', 'EYE BLACK', ['NONE', 'STRIPS', 'SMEARED', 'STICKER', 'TRIANGLES', 'ONE SIDE']]],
    prev: pcrRects(i => ({ x: 820, y: 104 + i * 56, w: 50, h: 46 })), next: pcrRects(i => ({ x: 1170, y: 104 + i * 56, w: 50, h: 46 })), home: { x: 520, y: 484, w: 104, h: 38 } },
  // the week: three practice slots (DRILL / REPS / FILM / REST). xp = XP a grade (x sitXp for a man who doesn't start), dep = depth-battle bar a grade,
  // film = awareness XP, rest = condition back, chem = chemistry a REPS (0-100). salary = credits a game by draft round. shop = credit prices.
  week: { slots: 3, xp: { bronze: 4, silver: 8, gold: 12 }, dep: { bronze: 0.06, silver: 0.12, gold: 0.2 }, sitXp: 1.5, film: 5, rest: 15, chem: 12, repsK: { bronze: 0.5, silver: 1, gold: 1.5 }, restTrust: 1, quietK: 0.35, depPlay: 0.08, depTrust: 0.002,
    salary: [4, 3, 2, 2, 1, 1, 1], shop: { trainer: 3, rehab: 2, film: 2 }, trainerK: 1.5, trainerG: 3, ssSway: { QB: 0.8, WR: 0.5, RB: 0.5 }, ssGood: 50, ssBad: 15, ssTrust: 2 },
  homeUi: { right: { x: 680, y: 90, w: 560, h: 440 }, slot: pcrRects(i => ({ x: 696 + i * 182, y: 274, w: 170, h: 50 })), prac: pcrRects(i => ({ x: 696 + i * 136, y: 338, w: 128, h: 48 })),
    links: pcrRects(i => ({ x: 134 + i * 180, y: 625, w: 168, h: 76 })), plus: pcrRects(j => ({ x: 600, y: 286 + j * 34, w: 30, h: 26 })),
    pop: { x: 290, y: 210, w: 700, h: 260 }, cslot: pcrRects(i => ({ x: 696 + i * 106, y: 274, w: 98, h: 50 })), camp: pcrRects(i => ({ x: 696 + i * 90, y: 338, w: 84, h: 48 })),
    wish: pcrRects(i => ({ x: 816 + i * 82, y: 392, w: 76, h: 38 })), rehab: pcrRects(i => ({ x: 816 + i * 136, y: 392, w: 128, h: 38 })), shop4: pcrRects(i => ({ x: 696 + i * 136, y: 466, w: 128, h: 46 })) },
  // receiver game day: relWin = s after the snap E counts as the release (relK = release score it adds, early / late = -relK / 2), brkWin = s before a cut E sharpens it
  // (+brkAgi per agility / awareness point over 9), brkK = the cut keeps this share of its speed loss, callW = CALL FOR IT's weight in the QB's target score, sureW = the once-a-drive ask,
  // watch = game speed while you are off the field or only blocking
  wr: { relWin: 0.45, relK: 2, brkWin: 0.3, brkAgi: 0.02, brkK: 0.45, callW: 2.5, sureW: 6, chemW: 1.2 },   // (chemW = full REPS chemistry with your QB in his target score)
  chem: { spray: 0.25 },   // a QB's full chemistry with his receiver = this much less spray on throws to him
  focus: { rings: 'acc', pocket: 'awr', twomin: 'awr', routes: 'agi', gauntlet: 'bal', refund: 0.3 },   // a week's drill focuses an attribute: an upgrade spent on it gives back this share of an upgrade's XP
  // perks: k = the multiplier at its hook by rank 0-3 (beside the odds constant it changes), feat = a career total of your PST key that unlocks it (need),
  // ranks cost 1 / 2 / 3 upgrades; slots = 3, +1 at 4 and 5 stars; your archetype's signature (arch.sig) is unlocked from the start
  perks: {
    qbTouch: { pos: 'QB', name: 'POCKET POISE', line: 'Less spray with a rusher close', feat: 'pc', need: 40, k: [1, 0.85, 0.72, 0.6] },
    qbDeep: { pos: 'QB', name: 'DEEP BALL', line: 'Long throws stay on target', feat: 'py', need: 800, k: [1, 0.85, 0.72, 0.6] },
    qbRun: { pos: 'QB', name: 'ESCAPE ARTIST', line: 'Slip more sacks', feat: 'cy', need: 100, k: [1, 1.15, 1.3, 1.45] },
    qbRead: { pos: 'QB', name: 'FILM JUNKIE', line: 'Fewer picks', feat: 'pt', need: 8, k: [1, 0.9, 0.8, 0.72] },
    qbSecure: { pos: 'QB', name: 'BALL SECURITY', line: 'Fumble less when hit', feat: 'pa', need: 150, k: [1, 0.85, 0.7, 0.55] },
    wrRelease: { pos: 'WR', name: 'QUICK RELEASE', line: 'Win more at the line', feat: 'rc', need: 15, k: [1, 1.25, 1.5, 1.8] },
    wrBreak: { pos: 'WR', name: 'SHARP CUTS', line: 'A wider window to cut', feat: 'tg', need: 30, k: [1, 1.25, 1.5, 1.8] },
    wrJump: { pos: 'WR', name: 'HIGH POINT', line: 'Win more jump balls', feat: 'rt', need: 3, k: [1, 1.1, 1.2, 1.3] },
    wrHands: { pos: 'WR', name: 'STRONG HANDS', line: 'Hold on through hits', feat: 'rc', need: 40, k: [1, 0.85, 0.72, 0.6] },
    wrYac: { pos: 'WR', name: 'AFTER THE CATCH', line: 'Jukes work more often', feat: 'ry', need: 400, k: [1, 1.1, 1.2, 1.3] },
    wrFeet: { pos: 'WR', name: 'SIDELINE FEET', line: 'Toes in at the line', feat: 'rc', need: 60, k: [1, 1.2, 1.4, 1.6] },
  },
  perkSlots: [3, 4, 5], perkCost: [1, 2, 3],
  // INK: +1 to one attribute's potential cap, max per attribute / a career; xfStars = the overall stars that offer a STAR FACTOR; drift = a season line that looks like another archetype
  ink: { per: 2, max: 8, streak: 5 }, xfStars: 4,
  drift: { QB: [['scram', 'cy', 250], ['gun', 'ypc', 13]], WR: [['deep', 'ypr', 16], ['poss', 'rc', 70]] },
  // off the field: ev = odds of a weekly event; rehab plans (rush = a week back half the time, reinjury / ceiling risk; careful = rehab meter up);
  // deal = negotiation (max = the team's top over its offer by trust and stock, up = a counter's ask, raise = what the team adds after a refused counter,
  // patience = counters before it walks, agent = credits to see their max, ntc = a no-trade clause costs this share of salary); fa = free-agent offers;
  // move = trust kept on a new team (+ a base), demand = trust / fans a trade demand costs and its odds, cpuTrade = a week's odds the team deals you;
  // camp = the five-week training block (xp / chem / energy), wish = front office requests (odds x trust)
  // bonusK / bonusMax = a signing bonus in credits by salary, cutRank / cutStars = this far down the chart at these stars or fewer = released
  off: { ev: 0.35, rehab: { rush: 0.5, rushRe: 0.15, rushPot: 1, careful: 0.25 }, deal: { max: 0.25, up: 0.12, raise: 0.05, patience: 3, agent: 2, ntc: 0.15 },
    fa: [3, 5], bonusK: 0.8, bonusMax: 6, cutRank: 3, cutStars: 2, move: { keep: 0.5, base: 20 }, demand: { t: 15, f: 0.02, ok: 0.4, no: 5 }, cpuTrade: 0.006, camp: { weeks: 5, xp: 10, chem: 20, energy: 15 }, wish: { max: 3, odds: 0.8 } },
  // college prologue: stock moves (stay = safe bump, transfer = a swing, a key drive: big / quiet / rough by a roll on your best attribute), slide = first-year XP
  // when you go a round or more later than expected, tryouts = offers to an undrafted player; rival = his head-to-head; legacy = the retired score's weights, hof = the bar for the hall
  college: { stay: 0.03, transfer: 0.09, big: 0.06, quiet: 0.01, rough: -0.05, sim: 0.01, games: 4, slide: 1.25, tryouts: 3, asks: 2, sit: [{ q: 4, secs: 150, us: 14, them: 17, yd: 30 }, { q: 2, secs: 95, us: 7, them: 7, yd: 45 }, { q: 4, secs: 70, us: 21, them: 24, yd: 22 }, { q: 4, secs: 45, us: 10, them: 13, yd: 52 }], react: 2.4, bubble: 0.6 },   // asks = podium questions a career (drawn from PCR_COLLEGE.ask); sit = each key drive's situation (quarter, clock s, score, own yard line); react = s of the answer's lean / doodle / flashes; bubble = s the question takes to rise
  legacy: { yd: 0.01, td: 1.5, ink: 6, xf: 10, yr: 3, bowl: 25, mvp: 30, hof: 120 }, hofKey: 'pocketPasser.careerHof', tourKey: 'pocketPasser.pcrTours',
  game: { runWait: 1.1, benchTO: 3, trust0: 40, goalXp: 4, goalLv: [1, 3], hl: '#ffd94a', card: { x: 24, y: 560, w: 330, h: 74 } },   // runWait = s before a run call snaps itself; hl = your own route and ring before the snap; benchTO = turnovers in a game that sit you a series; card = the call card (laptop units)
};
let pcr = null;
const pcrOn = () => !!pcr && (!exhibition || !!exhibition.pcrCol) && !tut && !ONL.on;   // (exhibition.pcrCol = a college key drive: a scrimmage the Career's game-day code runs)
const pcrPos = () => PCR.pos[pcr.pos];
// your own entry on your team's roster (p.me)
function pcrMe() { const R = season && ROSTER[season.team] || []; for (let i = 0; i < R.length; i++) if (R[i].me) return R[i]; return null; }
const homeScr = () => pcrOn() ? 'pcrhome' : 'home';

// --- player career: attributes from archetype + recruit type
// at = the archetype's weights x the recruit's total; the potential caps fill from the best attribute down to the recruit's ceiling, never past the archetype's low cap
function pcrAttrs(pos, arch, rec) {
  const A = ATTRS[pos], a = PCR.pos[pos].arch[arch], R = PCR.rec[rec], at = {}, cap = {};
  for (const k of A) { at[k] = Math.max(1, Math.min(a.cap[k] || 15, Math.round(R.raw * a.w[k] / 5))); cap[k] = a.cap[k] || 15; }
  const order = [...A].sort((x, y) => a.w[y] - a.w[x]);
  for (let d = R.raw - A.reduce((t, k) => t + at[k], 0), g = 0; d !== 0 && g < 200; g++) { const k = order[g % A.length], v = at[k] + Math.sign(d); if (v >= 1 && v <= cap[k]) { at[k] = v; d -= Math.sign(d); } }
  const o = { ...at };
  for (let left = Math.round(R.pts / SCORE_K) - A.reduce((t, k) => t + o[k], 0), g = 0; left > 0 && g < 400; g++) { const k = order[g % A.length]; if (o[k] < cap[k]) { o[k]++; left--; } }
  return { at, o };
}
function pcrMakeMe(F) {   // F = the NEW PLAYER form: your roster entry, in the shape genRookie makes
  const used = new Set([...Object.values(ROSTER).flat(), ...FA_POOL].map(p => p.name));
  const p = genRookie(F.pos, 0.5, 0, used), a = PCR.pos[F.pos].arch[F.arch], B = BODY_AVG[F.pos] || { ht: 74, wt: 210 }, { at, o } = pcrAttrs(F.pos, F.arch, F.rec), f = F.face;
  const name = `${F.first.trim() || 'Rookie'} ${F.last.trim() || 'Player'}`;
  Object.assign(p, { name, short: `${name[0]}.${name.split(' ').slice(1).join(' ')}`, at: { ...at }, raw: { ...at }, face: f, age: PCR.draft.age, me: true,
    ht: Math.round(B.ht) + a.ht, wt: Math.round(B.wt) + a.wt, look: { skin: FACE_SKINS[f.skin], hair: FACE_HAIRS[f.hc], style: LOOK_STYLE[f.hair], beard: f.facial >= 3 } });
  if (F.pos === 'QB') p.hand = F.hand; else delete p.hand;
  p.potPts = ATTRS[F.pos].reduce((t, k) => t + o[k], 0) * SCORE_K; p.potCaps = { pts: p.potPts, o }; p.potFixed = true;
  p.stars = starsOfScore(scoreOf(p)); p.potential = starsOfScore(p.potPts); p.salary = draftPayFor(F.pos, scoreOf(p));
  giveAbility(p, true);
  return p;
}

// --- player career: the draft
const pcrNeed = (k, pos) => { const G = (ROSTER[k] || []).filter(q => q.group === pos).sort((x, y) => y.stars - x.stars).slice(0, PCR.pos[pos].depth); if (!G.length) return 1;
  const w = G[G.length - 1].stars, old = pos === 'QB' && (G[0].age || 0) > 33 ? 0.3 : 0; return Math.max(0, Math.min(1, (4.5 - w) / 3 + old)); };
function pcrFit(k, F) {   // the OC's pass lean, his favourite formation's pass share (two-back sets for a back), the QB's arm for a receiver
  const a = PCR.pos[F.pos].arch[F.arch].fit, t = tendOf(k), fm = ocFavForm(k) || {};
  let v = a.pass * (t.pass ? 1 : -1) + a.form * (((fm.pass != null ? fm.pass : 0.5) - 0.5) * 2);
  if (F.pos === 'RB' && fm.pers && fm.pers[0] === '2') v += 0.5;
  if (a.qb) { const qb = (ROSTER[k] || []).find(q => q.group === 'QB'); if (qb) v += ((qb.raw[a.qb] || 8) - 8) / 7; }
  return v;
}
function pcrDraftTie(k) {   // (draftChoice, his row only: today's need at his spot, scheme fit and his hometown, as a small tiebreak between teams)
  const F = pcrForm, D = PCR.draft; if (!F) return 0;
  return D.tie * (D.need * pcrNeed(k, F.pos) + D.fit * pcrFit(k, F) + (k === F.home ? D.home : 0));
}

// --- player career: start (the franchise's careerStart, minus the coach)
function pcrStart() {   // draft night (the world and his roster entry were made when the college page opened)
  if (!pcrForm.me) pcrWorldNew();
  pcrDraftNight(pcrForm.me);
}
function pcrWorldNew() {   // a fresh league for the career and his roster entry (on no team yet): before the college key drives, which need a season
  const F = pcrForm;
  resetWorld(); WSE.prv = null; WSE.prvWas = null; WSE.prvSt = null; wsUnapply();
  { const lb = pcrForm.lg && wsLeagueBody(pcrForm.lg); if (lb) wsApply(lb); }   // (a workshop league picked on NEW PLAYER: its names, colours, rosters)
  careerReset(); leagueReset();
  gameDiscard(); resumeRoster = null; simMenu = false; simMode = 'none';
  curSlot = null; PST = {}; LPST = {}; HOF = []; pstStash = null;
  DIFFV = diffNew(); postEvShown = false; HONORS = {}; saveHonors(); OFF = null; offPop = null; cardShows = []; krTags = {}; TR_TAGS = {};
  if (MATCH.opp === F.home) MATCH.opp = MATCH.you;
  MATCH.you = F.home;
  newSeason(F.home);
  randomizeWorld();
  F.me = pcrMakeMe(F);
}
// draft night: a real class with him slotted by his stock, on the franchise board (09: D.watch = the watcher has no team). SIM TO MY PICK runs
// draftSim until his name is called (draftAI puts him on that roster, D.meTeam); CONTINUE finishes the draft at once and shows the ROUND / PICK card.
// Nobody takes him: the board runs out, then three tryout offers (the college page's tryout row).
function pcrDraftNight(me) {
  const F = pcrForm, P = PCR.draft, C = genDraftClass();
  const at = Math.max(0, Math.min(C.pool.length, Math.round((1 - F.stock) * (P.picks - P.spread) + Math.random() * P.spread)));
  me.stock = (C.pool[at] || C.pool[C.pool.length - 1]).stock; C.pool.splice(at, 0, me);   // (the board grades him like the prospect at his slot: boardPv reads a rookie's stock)
  OFF = { draft: { pool: C.pool, q: C.q, label: C.label, gk: null, order: draftOrder(), round: 0, n: 0, log: [], mine: [], shown: {}, page: 0, side: null, sel: null, plans: {}, pi: 0, view: 'board', year: LEAGUE.year, watch: true, meTeam: null, meN: 0, meR: 0 } };
  LEAGUE.carry = [];
  draftRound();
  results.screen = 'pcrdraft';
}
function pcrDraftNightEnd() {   // (draftFinish of a watched draft)
  const F = pcrForm, D = OFF.draft; OFF = null;
  if (!D.meTeam) { F.col = F.col || { st: 99, school: pcrSchoolPick(), qs: [] }; F.col.tryouts = Object.keys(NFL).sort(() => Math.random() - 0.5).slice(0, PCR.college.tryouts); results.screen = 'pcrcollege'; return; }
  const exp = Math.round(1 + (1 - PCR.rec[F.rec].stock) * (PCR.draft.picks - PCR.draft.spread) + PCR.draft.spread / 2);
  pcrStartTeam(D.meTeam, { team: D.meTeam, pick: D.meN, round: D.meR, undrafted: false, slide: D.meN - exp >= 32 });
}
function pcrStartTeam(team, d) {   // a team has him (drafted: already on its roster; a tryout: put on it here): the career begins
  const F = pcrForm, me = F.me;
  if (d.undrafted) { const Rt = ROSTER[team]; uniqueNum(Rt, me); Rt.splice(depthAt(Rt, me), 0, me); }
  if (MATCH.opp === d.team) MATCH.opp = MATCH.you;
  season.team = d.team; seasonMatch(); recalcTeamStars();
  if (d.undrafted) { me.salary = CAP.minPay; me.years = 2; }
  if (F.pos === 'WR') krTags[d.team] = me.name;   // (a rookie receiver returns kicks)
  pcr = { school: F.col ? F.col.school : pcrSchoolPick(), pos: F.pos, arch: F.arch, rec: F.rec, name: me.name, face: me.face, home: F.home, draft: d, yr0: LEAGUE.year, coins: 0, trust: PCR.game.trust0 + (F.trust0 || 0), g: null, goals: null, slide: d.slide ? 1 : 0, rival: pcrRivalPick(d.team, F.pos) };
  { const sig = PCR.pos[F.pos].arch[F.arch].sig; if (PCR.perks[sig]) { pcr.perks = { [sig]: 1 }; pcr.slot = [sig]; } }   // (your archetype's signature perk, rank 1)
  career.tutOff = true; career.unlockAll = true; career.ftSkip = true; career.setupDone = true; LEAGUE.ft = null; LEAGUE.unl = null;
  pcrForm = null; KB_T = null;
  results.screen = 'pcrdraft';
  pcrAch('carDraft');
  autoAssignSlot();
  if (curSlot === null) { slotUI = { mode: 'save', scroll: 0, confirm: null }; note('SLOTS FULL: PICK ONE TO SAVE YOUR CAREER'); }
}
const pcrSaveOf = () => JSON.parse(JSON.stringify(pcr));
function pcrLoad(d) { pcr = d && d.pcr ? JSON.parse(JSON.stringify(d.pcr)) : null; }

// --- player career: NEW PLAYER page
let pcrForm = null;   // { pos, arch, rec, first, last, face, hand, home, focus } while NEW PLAYER is open
function pcrOpenNew() {
  slotUI = null; settingsOpen = false; pcr = null;
  const teams = Object.keys(NFL);
  pcrForm = { pos: 'QB', arch: 'pocket', rec: 'three', first: pick(FIRSTS), last: pick(LASTS), face: makeFace(Math.random), hand: 'R', home: pick(teams), focus: null, lg: null };
  if (!SETTINGS.diffMode) SETTINGS.diffMode = 'dynamic';
  if (!results) {
    let record = { w: 0, l: 0, t: 0 };
    try { record = { ...record, ...JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') }; } catch (e) {}
    results = { record, screen: 'pcrnew' };
    game.over = true; paused = false; exhibition = null; teamPick = null; tutPrompt = null;
  } else results.screen = 'pcrnew';
}
const PCR_DIFFS = () => ['ADAPTIVE', ...DIFFS];
const pcrDiffName = () => SETTINGS.diffMode === 'dynamic' ? 'ADAPTIVE' : SETTINGS.diffMode === 'custom' ? 'CUSTOM' : SETTINGS.difficulty;
function pcrDiffStep(d) {
  const L = PCR_DIFFS(), i = Math.max(0, L.indexOf(pcrDiffName())), n = L[(i + d + L.length) % L.length];
  if (n === 'ADAPTIVE') SETTINGS.diffMode = 'dynamic'; else { SETTINGS.diffMode = 'preset'; SETTINGS.difficulty = n; }
  saveSettings();
}
function pcrLabel(t, x, y) { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(t, x, y, 300, 22, 18, 1); }
function pcrNewDraw() {
  const F = pcrForm, U = PCR.ui;
  if (!F) { results.screen = 'start'; return; }
  uiModal(); paperBg();
  ctx.fillStyle = RES.line; ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NEW PLAYER', W / 2, 46);
  resPanel(40, 84, 360, 524, [], RES.bright);
  drawAvatar(F.face, 220, 196, 92, { shirt: '#2a62b0', num: '' });
  menuBtn(U.face, 'FACE', RES.bright, 22); menuBtn(U.gear, 'GEAR', RES.bright, 22);
  menuBtn(U.first, F.first + (F.focus === 'first' ? '_' : ''), F.focus === 'first' ? '#fff3a0' : RES.bright, 22);
  menuBtn(U.last, F.last + (F.focus === 'last' ? '_' : ''), F.focus === 'last' ? '#fff3a0' : RES.bright, 22);
  if (F.pos === 'QB') { menuBtn(U.hand[0], 'LEFTY', F.hand === 'L' ? SEL : RES.bright, 20); menuBtn(U.hand[1], 'RIGHTY', F.hand === 'R' ? SEL : RES.bright, 20); }
  pcrLabel('HOMETOWN', 60, 538);
  menuBtn(U.homePrev, '<', RES.bright, 24); menuBtn(U.homeNext, '>', RES.bright, 24);
  drawLogo(F.home, 150, 571, 34);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(NFL[F.home] ? NFL[F.home].nick.toUpperCase() : F.home, 176, 571, 150, 40, 20, 1);
  pcrLabel('POSITION', 440, 96);
  PCR.posOrder.forEach((k, i) => { const P = PCR.pos[k]; menuBtn(U.pos(i), P.open ? k : `${k}  SOON`, F.pos === k ? SEL : P.open ? RES.bright : CARD_GRAY, 24, null, P.open); });
  pcrLabel('RECRUIT', 440, 190);
  PCR.recOrder.forEach((k, i) => { const R = PCR.rec[k], b = U.rec(i); menuBtn(b, '', F.rec === k ? '#fff3a0' : RES.bright, 20, q => {
    ctx.fillStyle = q.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(R.name, q.x + q.w / 2, q.y + q.h / 2, q.w - 16, 30, 24, 1); }); drawHelpIcon(U.recQ(i)); });
  pcrLabel('ARCHETYPE', 440, 314);
  const A = Object.keys(pcrPosOf(F).arch), attrs = ATTRS[F.pos];
  A.forEach((k, i) => { const a = pcrPosOf(F).arch[k], b = U.arch(i, A.length), v = pcrAttrs(F.pos, k, F.rec); menuBtn(b, '', F.arch === k ? '#fff3a0' : RES.bright, 18, q => {
    ctx.fillStyle = q.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(a.name, q.x + q.w / 2, q.y + 24, q.w - 12, 36, 18, 2, undefined, q.w - 12);
    attrs.forEach((t, j) => { const y = q.y + 58 + j * 25, x0 = q.x + 56, bw = q.w - 68;
      ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(t.toUpperCase(), q.x + 10, y + 7, 42, 18, 14, 1);
      ctx.strokeStyle = RES.dim; ctx.lineWidth = 1; ctx.strokeRect(x0, y, bw * v.o[t] / 15, 14);
      ctx.fillStyle = a.cap[t] ? IN_GAME_PAPER.red : IN_GAME_PAPER.blue; ctx.fillRect(x0, y, bw * v.at[t] / 15, 14); }); }); });
  pcrLabel('DIFFICULTY', 440, 546);
  menuBtn(U.diffPrev, '<', RES.bright, 24); menuBtn(U.diffNext, '>', RES.bright, 24);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(DIFF_SHOW[pcrDiffName()] || pcrDiffName(), (U.diffPrev.x + U.diffPrev.w + U.diffNext.x) / 2, 585, 220, 40, 26, 1);
  menuBtn(U.custom, 'CUSTOM SLIDERS', RES.bright, 18);
  if (wsLeagues().length) { const L = wsLeagues().find(l => l.id === F.lg); if (!L) F.lg = null; menuBtn(WS_LG_ROW.full, `LEAGUE:
${L ? String(L.name || 'CUSTOM').toUpperCase().slice(0, 14) : 'DEFAULT'}`, RES.bright, 18); }   // (the workshop's leagues: DEFAULT -> each one)
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  menuBtn(MENU_NEXT, 'DRAFT DAY', IN_GAME_PAPER.green);
}
const pcrPosOf = F => PCR.pos[F.pos];
function pcrFocus(k) {
  const F = pcrForm; F.focus = k;
  if (!KB_TOUCH) return;
  if (!k) { if (KB_T && KB_T.pcr) KB_T = null; return; }
  KB_T = { pcr: true, get: () => pcrForm && pcrForm.focus ? pcrForm[pcrForm.focus] : '', set: v => { if (pcrForm && pcrForm.focus) pcrForm[pcrForm.focus] = String(v).replace(/[^A-Za-z '\-.]/g, '').slice(0, PCR.nameMax); }, done: () => pcrFocus(null) };
  try { if (!kbIn) kbSetup(); kbIn.maxLength = PCR.nameMax; kbSync(); } catch (e) {}
}
function pcrNewClick(p) {
  const F = pcrForm, U = PCR.ui;
  if (!F) return;
  if (inBtn(p, U.first)) { pcrFocus('first'); return; }
  if (inBtn(p, U.last)) { pcrFocus('last'); return; }
  pcrFocus(null);
  if (inBtn(p, BACK_BTN)) { pcrForm = null; results.screen = 'start'; return; }
  if (inBtn(p, U.gear)) { pcrGearOpen(); return; }
  if (inBtn(p, U.face)) { coachOpen('pcrnew', null, { face: F.face, done: f => { if (pcrForm) pcrForm.face = f; } }); return; }
  if (F.pos === 'QB') for (let i = 0; i < 2; i++) if (inBtn(p, U.hand[i])) { F.hand = i ? 'R' : 'L'; return; }
  const teams = Object.keys(NFL);
  if (inBtn(p, U.homePrev) || inBtn(p, U.homeNext)) { const i = teams.indexOf(F.home); F.home = teams[(i + (inBtn(p, U.homeNext) ? 1 : -1) + teams.length) % teams.length]; return; }
  for (let i = 0; i < PCR.posOrder.length; i++) { const k = PCR.posOrder[i]; if (PCR.pos[k].open && inBtn(p, U.pos(i)) && F.pos !== k) { F.pos = k; F.arch = Object.keys(PCR.pos[k].arch)[0]; return; } }
  for (let i = 0; i < PCR.recOrder.length; i++) if (inBtn(p, U.recQ(i))) { const R = PCR.rec[PCR.recOrder[i]]; offPopShow({ title: R.name, lines: [R.tip] }); return; }
  for (let i = 0; i < PCR.recOrder.length; i++) if (inBtn(p, U.rec(i))) { F.rec = PCR.recOrder[i]; return; }
  const A = Object.keys(pcrPosOf(F).arch);
  for (let i = 0; i < A.length; i++) if (inBtn(p, U.arch(i, A.length))) { F.arch = A[i]; return; }
  if (inBtn(p, U.diffPrev)) { pcrDiffStep(-1); return; }
  if (inBtn(p, U.diffNext)) { pcrDiffStep(1); return; }
  if (inBtn(p, U.custom)) { settingsOpen = true; diffUI = { scroll: 0, sel: 0, car: true }; return; }
  if (wsLeagues().length && inBtn(p, WS_LG_ROW.full)) { const L = wsLeagues(), i = L.findIndex(l => l.id === F.lg); F.lg = i + 1 < L.length ? L[i + 1].id : null; return; }
  if (inBtn(p, MENU_NEXT)) pcrCollegeOpen();
}
function pcrKey(e) {   // typing a name on NEW PLAYER: true if the key was taken
  const F = pcrForm;
  if (!F || !results || results.screen !== 'pcrnew' || !F.focus) return false;
  const k = F.focus;
  if (e.key === 'Backspace') F[k] = F[k].slice(0, -1);
  else if (e.key === 'Enter' || e.key === 'Escape') pcrFocus(null);
  else if (e.key === 'Tab') pcrFocus(k === 'first' ? 'last' : 'first');
  else if (!e.ctrlKey && !e.metaKey && e.key.length === 1 && /[A-Za-z '\-.]/.test(e.key) && F[k].length < PCR.nameMax) F[k] += e.key;
  else return false;
  e.preventDefault();
  return true;
}

// --- player career: draft day card + home
function pcrCard(x, y, w, h) {   // your card: face, name, position, archetype, team, stars, attributes
  const me = pcrMe(); if (!me) return;
  resPanel(x, y, w, h, [], RES.bright);
  drawAvatar(me.face, x + 90, y + 100, 70, { shirt: (NFL[season.team] && NFL[season.team].home[0]) || '#2a62b0', num: me.num });
  drawLogo(season.team, x + w - 60, y + 60, 44);
  if (pcr.school) pcrPennant(pcr.school, x + w - 60, y + 134, 70);   // (his college)
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(me.name.toUpperCase(), x + 180, y + 42, w - 280, 34, 28, 1);
  ctx.fillStyle = RES.dim; uiText(`${pcr.pos}  #${me.num}  ${pcrPos().arch[pcr.arch].name}`, x + 180, y + 78, w - 280, 24, 18, 1);
  uiText(`${teamFull(season.team)}   AGE ${me.age}`, x + 180, y + 106, w - 280, 24, 18, 1);
  for (let i = 0; i < 5; i++) drawStar(x + 196 + i * 30, y + 140, 11, me.stars >= i + 1 ? '#ffd23f' : me.stars >= i + 0.5 ? '#ffe9a0' : '#e6e0cc', '#8a5a00');
  const o = potAttrs(me, ptsOf(me));
  ATTRS[me.group].forEach((t, j) => { const yy = y + 196 + j * 34, x0 = x + 200, bw = w - 240;
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(ATTR_NAME[t] || t, x + 24, yy + 9, 170, 24, 16, 1);
    pencilBar(x0, yy, bw, 18, me.raw[t] / 15, 'blue', 15, 3 + j); penOutline(x0, yy, bw * (o[t] || me.raw[t]) / 15, 18, 9 + j, RES.gold, 2); });   // (the franchise card's pencil bars; gold = his ceiling)
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(me.upg > 0 ? `${me.upg} UPGRADE${me.upg > 1 ? 'S' : ''} READY` : `XP ${Math.round(me.xp || 0)} / ${Math.round(upgCost(me))}`, x + 24, y + h - 34, w - 48, 22, 16, 1);
  drawUpgradeBar(me, x + 24, y + h - 32, w - 48, 0, true);
}
function pcrDraftDraw() {
  uiModal(); paperBg();
  if (OFF && OFF.draft && OFF.draft.watch) { if (draftSimQ) { draftSimTick(); menuMoving = true; } if (OFF && OFF.draft) drawDraftBoard(); else menuMoving = true; return; }   // (draft night: the franchise board, its sim ticking as drawDraft0's does)
  if (!pcr) { results.screen = 'start'; return; }
  const d = pcr.draft;
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  uiText(d.undrafted ? 'UNDRAFTED' : `ROUND ${d.round}  PICK ${d.pick}`, W / 2, 50, 900, 50, 40, 1);
  ctx.fillStyle = RES.gold; uiText(d.undrafted ? `A TRYOUT WITH THE ${(NFL[d.team] ? NFL[d.team].nick : d.team).toUpperCase()}` : `THE ${(NFL[d.team] ? NFL[d.team].nick : d.team).toUpperCase()} TAKE YOU${d.slide ? '  (SLID: MORE XP YEAR ONE)' : ''}`, W / 2, 96, 900, 36, 28, 1);
  const C = PCR.ui.card; pcrCard(C.x, C.y, C.w, C.h);
  menuBtn(MENU_NEXT, 'CONTINUE', IN_GAME_PAPER.green);
}
function pcrDraftClick(p) { if (OFF && OFF.draft && OFF.draft.watch) { draftBoardClick(p); return; } if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhome'; }
// --- player career: home and the week
// pcr.wk = this week's practice { key, slots: ['drill:gold' | 'reps:gold' | 'film' | 'rest:cond' / 'rest:heal' / 'rest:quiet'], film = the opponent a FILM tip is for, ss }; pcr.dep = the depth-battle bar (-1..1) against the man ahead of you
const PCR_PRAC = ['DRILL', 'REPS', 'FILM', 'REST'], PCR_LINKS = ['STANDINGS', 'STATS', 'THE POST', 'HALL OF FAME', 'PERKS'];
let pcrPop = null;   // a small card over the home: { k: 'drill' } PLAY / SIM, { k: 'ss', a, b } the coach's sit / start question, { k: 'drift', arch }, { k: 'xf', ids } a STAR FACTOR pick
const pcrPopText = () => { const P = pcrPop, d = pcr.deal;
  if (P.k === 'ev') return [P.e.title, P.e.line];
  if (P.k === 'deal') return d ? [`OFFER: $${d.sal}M FOR ${d.yrs} YEAR${d.yrs > 1 ? 'S' : ''}${d.ntc ? ', NO-TRADE' : ''}  +${d.bonus || 0}¤`, `PATIENCE ${'●'.repeat(Math.max(0, d.pat))}${d.agent ? `   THEIR MAX $${d.max}M` : ''}`] : ['', ''];
  if (P.k === 'fa') return P.tryout ? ['YOU WERE CUT', 'Pick a tryout'] : ['FREE AGENCY', 'Pick your next team'];
  if (P.k === 'demand') return ['DEMAND A TRADE?', 'Costs trust and fans. They may say no'];
  if (P.k === 'retire') return ['RETIRE?', `Your legacy so far: ${pcrLegacy()}`];
  if (P.k === 'reps') return ['REPS', 'Five balls with your partner'];
  if (P.k === 'film') return [`FILM ${P.n + 1} OF 3`, pcrFilmQ(P.n)[0]];
  if (P.k === 'rest') return ['REST', 'What should today heal?'];
  return P.k === 'drill' ? ['DRILL', 'Play it for a better grade'] : P.k === 'ss' ? ['WHO STARTS?', 'Coach wants your opinion'] : P.k === 'drift' ? [`PLAYING LIKE A ${pcrPos().arch[P.arch].name}`, 'Switch: a ceiling point moves'] : ['STAR FACTOR', 'Pick one. It lights up when you get hot']; };
const pcrPopLabels = () => { const P = pcrPop;
  if (P.k === 'ev') return P.e.ch.map(c => c[0]);
  if (P.k === 'deal') return ['SIGN', 'MORE MONEY', 'NO-TRADE', 'FREE AGENCY', `AGENT ${PCR.off.deal.agent}¤`];
  if (P.k === 'demand') return ['DEMAND IT', 'NEVER MIND'];
  if (P.k === 'retire') return ['HANG THEM UP', 'KEEP PLAYING'];
  if (P.k === 'fa') return P.offers.map(o => `${NFL[o.team] ? NFL[o.team].abbr || o.team : o.team} ${o.role}\n$${o.sal}M x${o.yrs}`);
  if (P.k === 'reps') return ['PLAY', 'SIM  BRONZE'];
  if (P.k === 'film') return P.n ? pcrFilmQ(P.n)[1] : [...pcrFilmQ(0)[1], 'SIM  BRONZE'];
  if (P.k === 'rest') return ['CONDITION', 'HEAL', 'QUIET DAY'];
  return P.k === 'drill' ? ['PLAY', 'SIM  BRONZE'] : P.k === 'ss' ? [P.a.short, P.b.short] : P.k === 'drift' ? ['SWITCH', 'STAY'] : P.ids.map(id => (ABIL_DEFS[id] && ABIL_DEFS[id].name) || id); };
const PCR_POPB = [0, 1, 2, 3, 4].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
function pcrPopBtn(i, n) { const P = PCR.homeUi.pop, gap = 14, w = (P.w - 40 - (n - 1) * gap) / n, b = PCR_POPB[i]; b.x = P.x + 20 + i * (w + gap); b.y = P.y + P.h - 84; b.w = w; b.h = 64; return b; }
function pcrWk() {
  const key = `${LEAGUE.year}:${season.week}`;
  if (!pcr.wk || pcr.wk.key !== key) pcr.wk = { key, slots: [], film: null, ss: null, asked: false };
  return pcr.wk;
}
function pcrAhead() {   // the man right ahead of you on the depth chart (null = you are the first of your group)
  const me = pcrMe(), R = ROSTER[season.team] || []; let prev = null;
  for (let i = 0; i < R.length; i++) { if (R[i] === me) return prev; if (R[i].group === me.group) prev = R[i]; }
  return null;
}
function pcrDepth(d) {   // the depth-battle bar: full = you pass him, empty (as the first of your group) = the man behind you takes it back
  const me = pcrMe(), R = ROSTER[season.team]; if (!me || !d) return;
  pcr.dep = Math.max(-1, Math.min(1, (pcr.dep || 0) + d));
  const a = pcrAhead();
  if (pcr.dep >= 1 && a) { const i = R.indexOf(a), j = R.indexOf(me); R[i] = me; R[j] = a; pcr.dep = 0; showTopCallout(`YOU PASS ${a.short}`); }
  else if (pcr.dep <= -1) { const j = R.indexOf(me); let k = j + 1; while (k < R.length && R[k].group !== me.group) k++; if (k < R.length) { const b = R[k]; R[k] = me; R[j] = b; showTopCallout(`${b.short} PASSES YOU`); } pcr.dep = 0; }
}
function pcrXp(xp) {   // XP is yours alone: the trainer and a man who sits get more
  const me = pcrMe(); if (!me) return;
  const st = startersOf(season.team).has(me), W = PCR.week;
  upgGain(me, xp * (st ? 1 : W.sitXp) * (pcr.trainer > 0 ? W.trainerK : 1) * (pcr.slide && LEAGUE.year === pcr.yr0 ? PCR.college.slide : 1));
}
function pcrSlot(kind, grade) {   // one practice slot spent
  const W = pcrWk(), me = pcrMe(), P = PCR.week; if (W.slots.length >= P.slots || !me) return;
  if (kind === 'drill') { W.slots.push('drill:' + grade); pcrXp(P.xp[grade]); pcrDepth(P.dep[grade]); if (pcr.drillId) W.focus = PCR.focus[pcr.drillId] || null; pcr.drillId = null; }
  else if (kind === 'reps') { W.slots.push('reps:' + grade); const m = pcrPartner(); if (m) { pcr.chem = pcr.chem || {}; pcr.chem[m.name] = Math.min(100, (pcr.chem[m.name] || 0) + P.chem * P.repsK[grade]); } }   // (chemistry from the session's completions: its grade)
  else if (kind === 'film') {   // grade = right answers of 3 (0 = SIM): awareness XP by it, and 2+ right = a tip on game day's call card
    W.slots.push('film'); pcrXp(P.film * (pcr.filmRoom === W.key ? 2 : 1) * Math.max(1, grade) / 3); W.film = grade >= 2 ? pcrFilmOpp() : null;
  }
  else if (kind === 'rest') {   // cond = condition back (coach notices: a little trust), heal = a week off an injury (same), quiet = a little condition, no trust
    W.slots.push('rest:' + grade);
    if (grade === 'heal' && me.inj && me.inj.weeks > 0) me.inj.weeks--;
    if (grade !== 'heal') me.cond = Math.min(100, (me.cond ?? 100) + P.rest * (grade === 'quiet' ? P.quietK : 1));
    if (grade !== 'quiet') pcrTrust(-P.restTrust);
  }
  autosaveSoon();
}
const pcrFilmOpp = () => { const g = gameOf(season.week); return g ? (g.h === season.team ? g.a : g.h) : null; };
function pcrFilmQ(n) {   // FILM's three cards from next opponent's real tendencies (tendOf): [question, answers, the right one]
  const k = pcrFilmOpp(), t = k ? tendOf(k) : tendOf(season.team);
  return n === 0 ? ['Do they blitz a lot?', ['BLITZ', 'SIT BACK'], t.blitz > 1.1 ? 0 : 1] : n === 1 ? ['Corners up close?', ['PRESS', 'PLAY OFF'], t.press ? 0 : 1] : ['Safeties deep or down?', ['TWO DEEP', 'ONE HIGH'], t.shell >= 3 ? 1 : 0];
}
function pcrPartner() {   // your REPS man: QB = your first receiver, WR = your starting QB
  const c = pcrPos().chem, R = ROSTER[season.team] || [], me = pcrMe();
  return R.find(q => q !== me && q.group === c && !isOut(q)) || null;
}
const PCR_DRILL_SLOT = { QB: 'rings', WR: 'routes', RB: 'gauntlet' };
function pcrDrill(kind) {   // PLAY a drill of your position (kind 'reps': your position's passing drill, graded for chemistry): the practice drill runner, isolated (pracLive), graded by its own score
  pcr.drillKind = kind || 'drill';
  if (kind === 'reps') { const d = PRAC_DRILLS.find(x => x.id === PCR_DRILL_SLOT[pcr.pos]); pcr.drillId = null; pracDrillBegin('off', 'quick', [d], null, true); return; }
  const ids = pcrPos().drills, d = PRAC_DRILLS.find(x => x.id === ids[Math.floor(Math.random() * ids.length)]) || PRAC_DRILLS.find(x => x.id === PCR_DRILL_SLOT[pcr.pos]);
  pcr.drillId = d && d.id; pracDrillBegin('off', 'quick', [d], null, true);
}
function pcrDrillDone(P, grade) {   // (pracDrillEnd: back home with the grade in a slot; the offseason gauntlet: gold = INK on your archetype's thinnest strength)
  results.screen = 'pcrhome';
  if (pcr.gauntlet) { pcr.gauntlet = false; const w = pcrPos().arch[pcr.arch].w, me = pcrMe(), top = Object.keys(w).sort((a, b) => w[b] - w[a]).slice(0, 2), a = me && me.potCaps && me.potCaps.o[top[0]] > me.potCaps.o[top[1]] ? top[1] : top[0];
    if (grade !== 'gold' || !pcrInk(a, 'OFFSEASON GAUNTLET')) pcrXp(PCR.week.xp[grade]); return; }
  const k = pcr.drillKind || 'drill'; pcr.drillKind = null; pcrSlot(k, grade);
}
function pcrSsAsk() {   // once a week the coach asks about one spot beside you: QB = two of his receivers, WR = two of the others
  const W = pcrWk(); if (W.asked || season.offseason || season.week > SEASON_WEEKS) return;
  W.asked = true;
  const me = pcrMe(), R = (ROSTER[season.team] || []).filter(q => q !== me && q.group === (pcr.pos === 'QB' ? 'WR' : me.group) && !isOut(q));
  if (R.length < 2) return;
  pcrPop = { k: 'ss', a: R[R.length - 2], b: R[R.length - 1] };   // (the last two on the chart: the spot that is open)
}
function pcrSsPick(who, other) {   // the coach follows you by trust (a receiver has less sway than a QB); his game moves your trust
  const W = pcrWk(), R = ROSTER[season.team], sway = PCR.week.ssSway[pcr.pos] * pcr.trust / 100;
  W.ss = { name: who.name, wk: season.week };
  if (Math.random() < sway) { const i = R.indexOf(who), j = R.indexOf(other); if (i > j) { R[i] = other; R[j] = who; } showTopCallout(`COACH STARTS ${who.short}`); }
  else showTopCallout('COACH SAYS NO');
}
function pcrSsGrade() {   // (after the game: how the man you backed played)
  const W = pcr.wk; if (!W || !W.ss || W.ss.done) return; W.ss.done = true;
  const g = (PST[W.ss.name] || { games: [] }).games.slice(-1)[0], yd = g && g.wk === W.ss.wk ? (g.ry || 0) + (g.cy || 0) : null, P = PCR.week;
  if (yd == null) return;
  pcrTrust(yd >= P.ssGood ? P.ssTrust : yd < P.ssBad ? -P.ssTrust : 0);
}
function pcrShop(k) {   // credits: TRAINER (more XP for a few games), REHAB (a week off an injury), FILM ROOM (this week's film counts double)
  const c = PCR.week.shop[k], me = pcrMe(); if (pcr.coins < c || !me) return;
  if (k === 'rehab' && !(me.inj && me.inj.weeks > 0)) return;
  pcr.coins -= c;
  if (k === 'trainer') pcr.trainer = (pcr.trainer || 0) + PCR.week.trainerG;
  else if (k === 'rehab') me.inj.weeks--;
  else pcr.filmRoom = pcrWk().key;
  autosaveSoon();
}
function pcrHomeDraw() {
  if (!pcr || !season) { results.screen = 'start'; return; }
  if (pcr.retired) return pcrRetiredDraw();
  if (statsView && statsView.from === 'pcr') return drawStatsPage();
  uiModal(); paperBg();
  const me = pcrMe(), T = seasonTable()[season.team] || { w: 0, l: 0, t: 0 }, U = PCR.homeUi, Rr = U.right, Wk = pcrWk();
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  uiText(`CAREER  ${nflYear(LEAGUE.year || 1)}`, W / 2, 46, 700, 50, 40, 1);
  if (pcr.news && pcr.news.length) { ctx.fillStyle = RES.gold; uiText(pcr.news[pcr.news.length - 1], W / 2, 80, 700, 18, 16, 1); }
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  pcrCard(40, 90, 600, 440);
  if (me && me.upg > 0) ATTRS[me.group].forEach((a, j) => { if (upgOpen(me, a)) menuBtn(U.plus(j), '+', IN_GAME_PAPER.green, 20); });
  if (me) menuBtn(PCR.gear.home, 'GEAR', RES.bright, 16);
  resPanel(Rr.x, Rr.y, Rr.w, Rr.h, [], RES.bright);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(`${teamFull(season.team)}   ${T.w}-${T.l}${T.t ? '-' + T.t : ''}`, 700, 118, 520, 30, 24, 1);
  const g = !season.offseason && season.week <= SEASON_WEEKS ? gameOf(season.week) : null;
  ctx.fillStyle = RES.dim; uiText(season.offseason ? 'OFFSEASON' : season.week > SEASON_WEEKS ? 'PLAYOFFS' : g ? `WEEK ${season.week}  ${g.h === season.team ? 'vs' : 'at'} ${teamFull(g.h === season.team ? g.a : g.h)}` : `WEEK ${season.week}  BYE`, 700, 150, 520, 26, 20, 1);
  const bar = (y, label, v, col, txt) => { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(label, 700, y, 190, 22, 17, 1); pencilBar(900, y - 9, 320, 18, v, col, 16, 5); if (txt) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(txt, 1060, y, 300, 16, 12, 1); } };
  if (me) { const st = startersOf(season.team).has(me), a = pcrAhead();
    bar(186, st ? 'STARTER' : 'DEPTH BATTLE', ((pcr.dep || 0) + 1) / 2, st ? 'green' : 'yellow', a ? `vs ${a.short}` : 'FIRST ON THE CHART'); }
  bar(218, 'COACH TRUST', pcr.trust / 100, pcr.trust >= 50 ? 'green' : pcr.trust >= 30 ? 'yellow' : 'red');
  if (season.offseason) pcrCampDraw(); else {
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('THIS WEEK', 700, 256, 300, 22, 17, 1);
  for (let i = 0; i < PCR.week.slots; i++) { const b = U.slot(i), sl = Wk.slots[i]; ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash(sl ? [] : [6, 5]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
    if (sl) { const [k, gr] = sl.split(':'); ctx.fillStyle = gr === 'gold' ? '#d9a21b' : gr === 'silver' ? '#8d99a6' : gr === 'bronze' ? '#a8683a' : RES.line; ctx.textAlign = 'center'; uiText(gr ? `${k.toUpperCase()} ${gr.toUpperCase()}` : k.toUpperCase(), b.x + b.w / 2, b.y + b.h / 2, b.w - 10, b.h - 8, 18, 1); } }
  const open = Wk.slots.length < PCR.week.slots && !season.offseason;
  PCR_PRAC.forEach((t, i) => menuBtn(U.prac(i), t, RES.bright, 20, null, open));
  if (me && me.inj && me.inj.weeks > 0) { ctx.fillStyle = IN_GAME_PAPER.red; ctx.textAlign = 'left'; uiText(`OUT ${me.inj.weeks} WK`, 700, 411, 110, 24, 17, 1); ['rush', 'normal', 'careful'].forEach((k, i) => menuBtn(U.rehab(i), k.toUpperCase(), (pcr.rehab || 'normal') === k ? SEL : RES.bright, 16)); }
  else if (Wk.film && NFL[Wk.film]) { const t = tendOf(Wk.film); ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(`FILM: ${NFL[Wk.film].nick.toUpperCase()} ${t.blitz > 1.1 ? 'BLITZ A LOT' : 'SIT BACK'}, ${t.press ? 'PRESS' : 'PLAY OFF'}`, 700, 410, 520, 24, 17, 1); }
  else { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(pcrPartner() ? `REPS WITH ${pcrPartner().short}  ${Math.round((pcr.chem || {})[pcrPartner().name] || 0)}%` : '', 700, 410, 520, 24, 17, 1); }
  }
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('SPEND CREDITS', 700, 446, 300, 22, 17, 1);
  ['trainer', 'rehab', 'film'].forEach((k, i) => menuBtn(U.shop4(i), `${k === 'film' ? 'FILM ROOM' : k.toUpperCase()} ${PCR.week.shop[k]}¤`, RES.bright, 15, null, pcr.coins >= PCR.week.shop[k]));
  menuBtn(U.shop4(3), season.offseason ? 'RETIRE' : 'DEMAND TRADE', '#e8c9c4', 15);
  if (pcr.rival) { const R = pcr.rival, g = gameOf(season.week); ctx.fillStyle = g && (g.h === R.team || g.a === R.team) ? IN_GAME_PAPER.red : RES.dim; ctx.textAlign = 'left'; uiText(`RIVAL ${R.short} (${R.team})  ${R.w}-${R.g - R.w}${g && (g.h === R.team || g.a === R.team) ? '  THIS WEEK' : ''}`, 700, 546, 520, 20, 15, 1); }
  PCR_LINKS.forEach((t, i) => menuBtn(U.links(i), t, RES.bright, 18));
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  menuBtn(MENU_NEXT, parkedFor() ? 'RESUME' : 'CONTINUE', IN_GAME_PAPER.green);
  if (pcrPop) {
    const P = U.pop; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
    popCardFrame(P);   // (the franchise popup's pinned torn card)
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const T = pcrPopText(); uiText(T[0], W / 2, P.y + 50, P.w - 40, 40, 32, 1); ctx.fillStyle = RES.dim; uiText(T[1], W / 2, P.y + 104, P.w - 40, 30, 20, 1);
    const L = pcrPopLabels(); for (let i = 0; i < L.length; i++) menuBtn(pcrPopBtn(i, L.length), L[i], i === 0 && (pcrPop.k === 'drill' || pcrPop.k === 'reps') ? IN_GAME_PAPER.green : RES.bright, L.length > 2 ? 16 : 22);
  }
  if (homeLeave) drawLeaveBox('career');
}
function pcrHomeClick(p) {
  const U = PCR.homeUi, me = pcrMe();
  if (pcr.retired) { if (inBtn(p, BACK_BTN)) { results.screen = 'start'; saveSoon(); } else if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhof'; return; }
  if (statsView && statsView.from === 'pcr') { statsClick(p); return; }
  if (pcrPop) {
    const Pp = pcrPop, n = pcrPopLabels().length; let i = -1; for (let j = 0; j < n; j++) if (inBtn(p, pcrPopBtn(j, n))) i = j; if (i < 0) return;
    pcrPop = null; const a = i === 0;
    if (Pp.k === 'drill') { if (a) pcrDrill(); else pcrSlot('drill', 'bronze'); }
    else if (Pp.k === 'reps') { if (a) pcrDrill('reps'); else pcrSlot('reps', 'bronze'); }
    else if (Pp.k === 'film') { if (i === 2) pcrSlot('film', 0); else { const ok = Pp.ok + (i === pcrFilmQ(Pp.n)[2] ? 1 : 0); if (Pp.n < 2) pcrPop = { k: 'film', n: Pp.n + 1, ok }; else pcrSlot('film', ok); } }
    else if (Pp.k === 'rest') pcrSlot('rest', ['cond', 'heal', 'quiet'][i]);
    else if (Pp.k === 'ss') pcrSsPick(a ? Pp.a : Pp.b, a ? Pp.b : Pp.a);
    else if (Pp.k === 'drift') { if (a) pcrDrift(Pp.arch); }
    else if (Pp.k === 'xf') pcrXfTake(Pp.ids[i]);
    else if (Pp.k === 'ev') pcrEvApply(Pp.e.ch[i][1]);
    else if (Pp.k === 'demand') { if (a) pcrDemand(); }
    else if (Pp.k === 'retire') { if (a) pcrRetire(); }
    else if (Pp.k === 'fa') pcrDealSign(Pp.offers[i], Pp.offers[i].team);
    else if (Pp.k === 'deal' && pcr.deal) {
      if (i === 0) pcrDealSign(pcr.deal); else if (i === 1) pcrCounter('money'); else if (i === 2) pcrCounter('ntc'); else if (i === 3) pcrFaOffers();
      else { if (pcr.coins >= PCR.off.deal.agent && !pcr.deal.agent) { pcr.coins -= PCR.off.deal.agent; pcr.deal.agent = true; } pcrPop = { k: 'deal' }; }
    }
    return;
  }
  if (inBtn(p, BACK_BTN)) { homeLeave = true; return; }   // (the franchise's ARE YOU SURE box: LEAVE saves, 14)
  if (inBtn(p, MENU_NEXT)) { pcrWeek(); return; }
  if (me && inBtn(p, PCR.gear.home)) { pcrGearOpen(); return; }
  if (me && me.upg > 0) { const A = ATTRS[me.group]; for (let j = 0; j < A.length; j++) if (upgOpen(me, A[j]) && inBtn(p, U.plus(j))) { if (upgradeAttr(season.team, me, A[j]) && pcrWk().focus === A[j]) me.xp = (me.xp || 0) + PCR.focus.refund * upgCost(me); return; } }   // (this week's drill focus: part of it back)
  if (pcrWk().slots.length < PCR.week.slots && !season.offseason) for (let i = 0; i < PCR_PRAC.length; i++) if (inBtn(p, U.prac(i))) { const hurt = me && me.inj && me.inj.weeks > 0; if (hurt && i < 2) return; pcrPop = i === 2 ? { k: 'film', n: 0, ok: 0 } : { k: ['drill', 'reps', '', 'rest'][i] }; return; }   // (a hurt man: FILM and REST only)
  const shop = ['trainer', 'rehab', 'film']; for (let i = 0; i < 3; i++) if (inBtn(p, U.shop4(i))) { pcrShop(shop[i]); return; }
  if (inBtn(p, U.shop4(3))) { pcrPop = { k: season.offseason ? 'retire' : 'demand' }; return; }
  if (season.offseason) { for (let i = 0; i < PCR_CAMP.length; i++) if (inBtn(p, U.camp(i))) { pcrCampDo(i); return; } for (let i = 0; i < PCR_WISH.length; i++) if (inBtn(p, U.wish(i))) { pcrWishToggle(PCR_WISH[i][0]); return; } }
  if (me && me.inj && me.inj.weeks > 0) for (let i = 0; i < 3; i++) if (inBtn(p, U.rehab(i))) { pcrRehab(['rush', 'normal', 'careful'][i]); return; }
  for (let i = 0; i < PCR_LINKS.length; i++) if (inBtn(p, U.links(i))) {
    if (i === 0) lgvOpen(); else if (i === 1) { if (me) statsOpen(me, season.team, 'pcr'); } else if (i === 2) { if (postOn()) postOpen(); } else if (i === 3) { hofReturn = 'pcrhome'; results.screen = 'hof'; } else results.screen = 'pcrperks';
    return;
  }
}
function pcrSeasonMarks() {   // (the home after a game / in the offseason: a title, an MVP, undrafted to starter)
  const me = pcrMe(), yr = LEAGUE.year; if (!me) return;
  if (season.offseason && po && po.champ === season.team && pcr.bowlYr !== yr) { pcr.bowlYr = yr; pcr.bowls = (pcr.bowls || 0) + 1; pcrAch('carBowl'); }
  if (season.offseason && season.awards && pcr.mvpYr !== yr && season.awards.some(a => a.id === 'MVP' && a.name === me.name)) { pcr.mvpYr = yr; pcr.mvps = (pcr.mvps || 0) + 1; pcrAch('carMvp'); pcrInk(Object.keys(pcrPos().arch[pcr.arch].w)[0], 'MVP'); }
  if (pcr.draft && pcr.draft.undrafted && startersOf(season.team).has(me)) pcrAch('carUdfa');
}
function pcrStarts(me) {   // you play this game: among the first healthy men of your group (a backup takes over when the man ahead is hurt)
  if (!me || isOut(me)) return false;
  const R = ROSTER[season.team] || [], n = (STARTERS[me.group] || 1) + (pcr.pos === 'WR' ? 1 : 0); let k = 0;
  for (let i = 0; i < R.length && k < n; i++) { if (R[i].group !== me.group || isOut(R[i])) continue; if (R[i] === me) return true; k++; }
  return false;
}
function pcrHomeIn() { results.screen = 'pcrhome'; pcrSeasonMarks(); if (season.week > SEASON_WEEKS && !season.offseason) pcrSeasonEnd(); if (!season.offseason && season.week <= 1) pcrSeasonStart(); if (!pcrPop) pcrXfOffer(); if (!pcrPop) pcrSsAsk(); if (!pcrPop) pcrEvRoll(); }   // (back home after a game / a load: this week's question)
function pcrWeek() {   // CONTINUE: the offseason chain, the playoffs, a bye week, or this week's game
  if (season.offseason) { pcrOffNext(); return; }
  if (season.week > SEASON_WEEKS) { if (!po) poStart(); results.screen = 'playoffs'; return; }
  if (isByeNow()) { seasonByeStep(); return; }
  if (parkedFor()) { resumeGame(); return; }   // (the game you left: pcr.g came back with it)
  seasonMatch(); simMode = 'none'; gameDiscard();
  const me = pcrMe();
  pcr.g = { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: true, cont: false };
  if (pcrStarts(me)) { pcrAch('carStart'); reset(); } else if (pcr.pos === 'WR' && me && !isOut(me)) reset(); else startSimGame();   // (the starter plays; a healthy backup receiver dresses: every snap he is not in is simmed, pcrSimPlay; a backup QB or a hurt man: the game is simmed)
}

// --- player career: game day (QB)
// You play your offense's snaps while you are its QB. The coordinator's call (aiWantsRun) shows on a card before the snap: a run call snaps
// and hands off by itself and the back is the computer's (aiRun), a pass call is yours until the ball leaves your hand (then the computer
// finishes the play). Their drives and the kicks are simmed (simDefOn / simSTOn). pcr.g = this game's state (saved with the career).
const pcrTier = () => { const T = pcrPos().trust; let r = T[0]; for (let i = 0; i < T.length; i++) if (pcr.trust >= T[i].t) r = T[i]; return r; };
const pcrCap = (k, v) => pcrOn() && pcr.g && pcr.pos === 'QB' ? Math.min(v, pcrTier()[k] || 0) : v;   // (audMax / hotMax under a QB's trust tier)
const pcrQbOn = () => pcrOn() && !!pcr.g && pcr.pos === 'QB' && !results && !LG_SAND && !simGame && !(twoP && twoP.flipped);   // (a live game of yours: never a menu's league tape)
const pcrGameOn = () => pcrOn() && !!pcr.g && !results && !LG_SAND;   // (a Career game of yours is on the field)
const pcrMineP = p => !!p && pcrGameOn() && p.src === pcrMe();   // this body is your Career player (false outside a Career game)
const PCR_SIM_BTN = { label: 'CONTINUE', w: 240, h: 48 };   // the sim box's one button in a Career (drawSim, click in 14)
const pcrSimGo = () => pcrGameOn() && !!pcr.g.cont;   // (CONTINUE pressed: the box runs at SIM_FAST until your next snap)
const pcrShowFor = p => !pcrGameOn() || pcrMineP(p);   // (rings, pick circles, control: everyone outside a Career, only you in one)
const pcrMine = () => !!qb && !!pcr.g && qb.src === pcrMe();   // (you are the QB on the field)
const PCR_LIVE = new Set(['drop', 'pocket', 'run', 'flight', 'loose', 'fumble', 'picked']);
// the computer has the ball: a run call, the ball out of your hand, or a turnover. Your keys go to dkeys (inert) and controlledPlayer gives you nobody
function pcrWatch() {
  if (pcrWrOn()) return pcrWrWatch();
  if (!pcrQbOn() || !PCR_LIVE.has(state)) return false;
  const G = pcr.g;
  if (G.call && G.call.run) return true;
  if (state === 'drop' || state === 'pocket') return false;
  return !(state === 'run' && runner === qb && qb.hasBall);
}
const pcrRunCall = () => pcrQbOn() && !!pcr.g.call && pcr.g.call.run;
function pcrCall() {   // the coordinator's call for this snap (top trust: none, you call it the franchise way)
  const G = pcr.g;
  if (pcrTier().call) { G.call = { run: false, own: true }; return; }
  G.call = { run: aiWantsRun(), form: liveForm, name: ocCall && ocCall.row ? ocCall.row.name : null };
}
function pcrWave() {   // Q on a run call: waved off to a pass (trust tier 'wave')
  if (!pcrQbOn() || state !== 'pre' || !pcrRunCall() || !pcrTier().wave) return false;
  pcr.g.call.run = false; pcr.g.call.waved = true; showTopCallout('RUN WAVED OFF');
  return true;
}
function pcrTrust(d) { if (!d) return; pcr.trust = Math.max(0, Math.min(100, pcr.trust + (d < 0 ? d * PCR.rec[pcr.rec].patience : d))); }
function pcrTally(on) {   // a finished play you were on the field for: trust from your line's change (one book: PST), turnovers toward a benching
  const G = pcr.g, me = pcrMe(), L = me && on ? pstRec(me) : null; if (!L) return;
  const T = G.tally || (G.tally = {}), Pp = pcrPos(), W = Pp.tw, K = Pp.tk;
  for (let i = 0; i < K.length; i++) { const k = K[i], n = (L[k] || 0) - (T[k] || 0); if (n > 0) { pcrTrust(n * (W[k] || 0)); if (Pp.toKeys.includes(k)) G.to += n; if (k === 'rc') { goalEvent('wrRec', n); if (G.d3) goalEvent('wr3rd', n); } if (k === 'pt' || k === 'rt') pcrAch('carTd', pcrTot('pt') + pcrTot('rt')); } T[k] = L[k] || 0; }
  if (G.to >= PCR.game.benchTO) { G.to = 0; G.bench = 1; }
}
function pcrKeysToD() {   // the computer just took the ball: keys you are holding stop steering (re-owned to dkeys, never written)
  for (const src of ['kb', 'touch']) { const M = HELD[src]; for (const p in M) { const h = M[p]; if (h.k) { h.d = h.k; delete h.k; } } }
  heldSync();
}
function pcrQbTick(dt) {
  if (pcrColTick()) return;
  if (!ai) ai = newAi();
  for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false;
  const G = pcr.g;
  if (state === 'pre') {
    if (ai.snapped) { ai = newAi(); G.call = null; }
    G.tallied = false;
    if (G.fresh && patMode === null && !fourthPending) { G.fresh = false; if (G.bench || G.out || !pcrMine()) { pcrBench(G.out || !pcrMine()); return; } }   // (a new drive: sat, or not on the field)
    G.cont = false;   // (on the field: CONTINUE's fast sim is over)
    if (fourthPending) { ai.t += dt; if (ai.t >= AI_DECIDE_T && !bannerUp() && !fmBusy()) aiDecide(); heldSync(); return; }   // (4th down / a late kick: the coordinator's)
    if (!G.call && !fmBusy() && (patMode === null || patMode === 'two')) pcrCall();
    if (G.call && G.call.run && !fourthPending) { ai.t += dt; if (ai.t >= PCR.game.runWait && !bannerUp() && !halfHold && !fmBusy() && !game.over) { ai.snapped = true; snap(true); } }
  } else {
    if (G.call) ai.snapped = true;
    if (state === 'drop' && G.call && G.call.run && !ai.handed && !rb.split) { ai.handed = true; handoff(); }
    else if (state === 'run' && runner && runner !== qb) aiRun(dt);
    if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(pcrMine()); }
  }
  const w = pcrWatch(); if (w && !G.watch) pcrKeysToD(); G.watch = w;
  heldSync();
}
// sat for a series (turnovers), or not on the field (hurt, the backup in): this drive runs in the sim box, then theirs, then you're back
function pcrBench(out) {
  const G = pcr.g; G.bench = 0; G.benched = true;
  if (out) G.out = true;
  simGame = true;
  startSim(Math.round(los / YL), [G.out ? 'The backup takes the snaps.' : 'The coach sits you for a series.'], 'BLUE');
}
function pcrSimPlay() {   // one snap you are not on the field for: that play in the sim box, then the next snap is live (simCutBack) and checked again
  simGame = true;
  startSim(los / YL, [], 'BLUE', { down, togo: Math.max(1, (lineToGain - los) / YL), one: true });
}
function pcrSimStart(team) {   // (startSim: their drive = your next one is a new drive; a benched drive is over once theirs starts, unless you are out for the game; a college drive ends: true)
  if (pcrCol && team === 'RED') { pcrColEnd(); return true; }
  const G = pcrOn() && pcr.g; if (!G || team !== 'RED') return false;
  G.fresh = true;
  if (G.benched) { G.benched = !!G.out; simGame = !!G.out; }
}
function pcrCardDraw() {   // the call card before the snap
  if (!pcrQbOn() || state !== 'pre' || !pcr.g.call || (rec && rec.replaying) || paused) return;
  const C = PCR.game.card, G = pcr.g, t = pcrTier();
  ctx.save();
  ctx.fillStyle = 'rgba(255,253,245,0.93)'; ctx.fillRect(C.x, C.y, C.w, C.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(C.x, C.y, C.w, C.h);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const f = G.call.form && FORM_BY[G.call.form] ? FORM_BY[G.call.form].short : '';
  uiText(G.call.own ? 'YOUR CALL' : G.call.run ? `RUN  ${f}` : `PASS  ${G.call.name || f}`, C.x + 12, C.y + 22, C.w - 24, 26, 22, 1);
  ctx.fillStyle = RES.dim; uiText(G.call.run && t.wave ? 'Q waves it off' : G.call.waved ? 'Waved off: your pass' : 'Coach trust', C.x + 12, C.y + 52, 150, 20, 15, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(C.x + 170, C.y + 45, C.w - 186, 14);
  ctx.fillStyle = pcr.trust >= 50 ? IN_GAME_PAPER.green : pcr.trust >= 30 ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.red; ctx.fillRect(C.x + 170, C.y + 45, (C.w - 186) * pcr.trust / 100, 14);
  pcrFilmTipDraw(C);
  ctx.restore();
}
function pcrFilmTipDraw(C) {   // FILM's tip (2+ right this week, against this opponent): a yellow strip over the call card before the snap
  const W = pcrWk(); if (state !== 'pre' || !W.film || W.film !== MATCH.opp) return;
  const t = tendOf(W.film), tip = t.blitz > 1.1 ? 'FILM: THEY BLITZ. BEAT IT QUICK' : t.press ? 'FILM: PRESS CORNERS. WIN THE LINE' : 'FILM: THEY SIT BACK. FIND THE HOLE';
  ctx.fillStyle = '#fff3a0'; ctx.fillRect(C.x, C.y - 30, C.w, 26); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5; ctx.strokeRect(C.x, C.y - 30, C.w, 26);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(tip, C.x + 10, C.y - 17, C.w - 20, 22, 15, 1);
}
// your three goals a game: from GOAL_DEFS through your position's list, in the franchise goals' shape (goalEvent fills them, the pause menu shows them)
function pcrGoals() {
  const key = `${LEAGUE.year}:${season.week}`;
  if (pcr.goals && pcr.goals.key === key) return pcr.goals;
  const ids = pcrPos().goals.slice(), list = [], [lo, hi] = PCR.game.goalLv;
  while (list.length < GOAL.base && ids.length) list.push({ id: ids.splice(Math.floor(Math.random() * ids.length), 1)[0], lv: lo + Math.floor(Math.random() * (hi - lo + 1)), p: 0, done: false });
  return pcr.goals = { key, list, fresh: true };
}
function pcrGoalDone(q) {   // a goal met: XP, trust and a credit
  pcrXp(PCR.game.goalXp * q.lv);
  pcrTrust(pcrPos().tw.goal || 0); pcr.coins++;
  goalToast = { text: goalLabel(q), cr: 1, xp: 0, t0: performance.now() };
}
function pcrGameDone(blue, red) {   // seasonGameDone in a Career: your pay, the trainer's games, the sit / start grade; trust and the depth battle from the result when you played
  const P = PCR.week, d = pcr.draft || {}; pcr.coins += P.salary[Math.min(P.salary.length - 1, Math.max(0, (d.round || 7) - 1))];
  const me = pcrMe(); if (me && !isOut(me)) upgGain(me, MARKET.avgXP * (pcr.g && !pcr.g.out ? UPG.flat : UPG.bench) * (pcr.trainer > 0 ? P.trainerK : 1));   // (a game's XP, the way upgradeGame pays a starter / a man on the bench)
  if (pcr.trainer > 0) pcr.trainer--;
  pcrSsGrade(); pcrRehabWeek(); pcrTradeRoll(); pcrRivalGame(blue, red);
  if (!pcr.g || pcr.g.out) return;
  { const L = me && (PST[me.name] || { games: [] }).games.slice(-1)[0], gl = pcr.goals && pcr.goals.list || []; for (const q of gl) if (q.id === 'wrNoDrop' && !q.done && L && L.rc > 0 && !L.dr) { q.p = 1; goalDone(q); } }   // (NO DROPS: a game with catches and none dropped)
  { const gl = pcr.goals && pcr.goals.list || []; pcr.gs = gl.length && gl.every(q => q.done) ? (pcr.gs || 0) + 1 : 0; if (pcr.gs >= PCR.ink.streak) { pcr.gs = 0; pcrInk('awr', 'ALL GOALS FIVE GAMES RUNNING'); } }
  const W = pcrPos().tw; pcrTrust(blue > red ? W.win || 0 : blue < red ? W.loss || 0 : 0);
  pcrDepth(P.depPlay * (blue > red ? 1 : -0.5) + P.depTrust * (pcr.trust - 50));
}

// --- player career: game day (WR)
// The computer QB runs the offense (aiOffense, its own HELD.ai) from the snap. Your keys go to dkeys until the ball is yours: in the air to you (the
// ball-in-the-air controls) or in your hands (with the ball). E right after the snap = your release off a press man (relDecide), E just before a cut =
// a sharper break (runRoute's speed loss); F before the snap = CALL FOR IT (aiTarget's score), R = your own route (trust). Plays you only block or
// sit out run at PCR.wr.watch speed. A rookie returns kicks live.
const pcrWrOn = () => pcrOn() && !!pcr.g && pcr.pos === 'WR' && !results && !LG_SAND && !simGame && !(twoP && twoP.flipped);
const pcrLive = () => pcrQbOn() || pcrWrOn();
function pcrMineR() { const me = pcrMe(); if (!me) return null; for (let i = 0; i < recs.length; i++) if (recs[i] && recs[i].src === me) return recs[i]; return null; }
function pcrWrHas() {   // the ball is yours: thrown to you, or in your hands (a catch, a return)
  const m = pcrMe(); if (!m) return false;
  if (state === 'flight') return !!tgt && tgt.src === m;
  return !!runner && runner.src === m && !!runner.hasBall;
}
const pcrWrWatch = () => (state === 'pre' || PCR_LIVE.has(state)) && !pcrWrHas();
function pcrWrTick(dt) {
  if (pcrColTick()) return;
  const G = pcr.g, me = pcrMe();
  if (state === 'pre') {
    G.tallied = false; G.relT = null; G.brkT = null;
    if (G.fresh && patMode === null && !fourthPending) { G.fresh = false; G.drives = (G.drives || 0) + 1; if (G.bench || G.out || (me && isOut(me))) { pcrBench(G.out || (me && isOut(me))); return; } }
    G.on = !!pcrMineR();
    if (!G.on && patMode === null && !fourthPending) { pcrSimPlay(); return; }   // (not in this formation's personnel: this snap is simmed)
    G.cont = false;   // (back on the field: CONTINUE's fast sim is over)
  } else if (G.snapT == null) { G.snapT = clock; G.d3 = down === 3; }
  if (state === 'pre') G.snapT = null;
  aiOffense(dt);   // (the computer QB: the call, the snap, the reads, the hand-off and the back)
  if (pcrWrHas()) { for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false; heldSync(); }   // (yours to run: the computer lets go)
  if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(G.on); pcrCallDone(); }
  const w = pcrWrWatch(); if (w && !G.watch) pcrKeysToD(); G.watch = w;
}
function pcrWrKey(code) {   // E / F / R (keyboard, or the touch taps through tkey); true = taken
  if (!pcrWrOn() || (rec && rec.replaying) || paused) return false;
  const G = pcr.g, t = pcrTier();
  if (code === 'KeyF' && state === 'pre') { pcrCallFor(); return true; }
  if (code === 'KeyR' && state === 'pre') { const r = pcrMineR(); if (r && t.route && !G.routeDone) { G.routeDone = runPid; hotRoute(r); } return true; }
  if (code === 'KeyE' && G.snapT != null && (state === 'drop' || state === 'pocket')) {
    if (G.relT == null && clock - G.snapT <= PCR.wr.relWin * 2) G.relT = clock - G.snapT; else G.brkT = clock;
    return true;
  }
  return false;
}
function pcrCallFor() {   // CALL FOR IT: limited uses a game (trust tier); the top tier's once-a-drive ask is a sure look
  const G = pcr.g, t = pcrTier(); if (G.cf === runPid) return;
  G.cfN = G.cfN || 0;
  const sure = t.target && G.sureDrive !== G.drives;
  if (!sure && G.cfN >= (t.callFor || 0)) { showTopCallout('NO CALLS LEFT'); return; }
  if (sure) G.sureDrive = G.drives; else G.cfN++;
  G.cf = runPid; G.cfSure = sure; showTopCallout(sure ? 'GET ME THE BALL' : 'CALL FOR IT');
}
function pcrCallDone() {   // (after the play: a called-for ball that fell or was picked costs trust)
  const G = pcr.g; if (G.cf !== runPid) return;
  G.cf = null;
  const me = pcrMe(); if (tgt && tgt.src === me && !(playCatcher && playCatcher.src === me)) pcrTrust(pcrPos().tw.cfMiss || 0);
}
// (aiTarget: your weight when you called for it; 0 for everyone else and outside a Career)
function pcrTgtK(r) {
  if (!pcrWrOn() || r.src !== pcrMe()) return 0;
  const q = qb && qb.src, c = q && pcr.chem ? (pcr.chem[q.name] || 0) / 100 : 0;
  return PCR.wr.chemW * c + (pcr.g.cf === runPid ? (pcr.g.cfSure ? PCR.wr.sureW : PCR.wr.callW) : 0);
}
function pcrChemK(P) {   // (throwBall's spray: your REPS with the man it is thrown to)
  if (!pcrOn() || !pcr.chem || pcr.pos !== 'QB' || !P || P.src !== pcrMe() || !tgt || !tgt.src) return 1;
  return 1 - PCR.chem.spray * (pcr.chem[tgt.src.name] || 0) / 100;
}
// (relDecide: your timed release; 0 = no press, never pressed, or not you)
function pcrRelK(r) {
  if (!pcrWrOn() || r.src !== pcrMe()) return 0;
  const t = pcr.g.relT; if (t == null) return 0;
  return t <= PCR.wr.relWin ? PCR.wr.relK * pcrPerkK(r, 'wrRelease') : -PCR.wr.relK / 2;
}
// (runRoute at a cut: x the speed it loses; E pressed inside the window just before it = a sharper cut)
function pcrBrkK(r) {
  if (!pcrWrOn() || r.src !== pcrMe() || pcr.g.brkT == null) return 1;
  const win = pcrPerkK(r, 'wrBreak') * PCR.wr.brkWin + PCR.wr.brkAgi * Math.max(0, (r.src.raw.agi || 9) + (r.src.raw.awr || 9) - 18), d = clock - pcr.g.brkT;
  pcr.g.brkT = null;
  return d >= 0 && d <= win ? PCR.wr.brkK : 1;
}
const pcrRetLive = () => pcrWrOn() && !!pcrMe() && krTags[season.team] === pcrMe().name && !isOut(pcrMe());   // (a kick to your team: you return it live)
// touch: a tap on the field = E (the release / the cut), CALL FOR IT is its own button before the snap; each acts on its release (every end path clears the press)
let pcrTap = null;
const PCR_CF_BTN = { x: 24, y: 480, w: 200, h: 64 };
function pcrWrDown(e, p) { if (!pcrWrOn() || (rec && rec.replaying) || paused || pcrWrHas()) return false; pcrTap = { id: e.pointerId, p }; return true; }
function pcrWrUp(e) {
  const T = pcrTap; if (!T || T.id !== e.pointerId) return; pcrTap = null;
  if (!pcrWrOn()) return;
  if (state === 'pre') { if (inBtn(T.p, PCR_CF_BTN)) pcrWrKey('KeyF'); else if (pcrTier().route) { const r = pcrMineR(); if (r && inCircle(T.p, r)) pcrWrKey('KeyR'); } }
  else pcrWrKey('KeyE');
}
const pcrWrCancel = e => { if (pcrTap && pcrTap.id === e.pointerId) pcrTap = null; };
canvas.addEventListener('pointerup', pcrWrUp);
canvas.addEventListener('pointercancel', pcrWrCancel);
canvas.addEventListener('lostpointercapture', pcrWrCancel);
function pcrWrCardDraw() {
  if (!pcrWrOn() || (rec && rec.replaying) || paused || !(state === 'pre' || (pcr.g.snapT != null && (state === 'drop' || state === 'pocket')))) return;
  const C = PCR.game.card, G = pcr.g, t = pcrTier(), r = pcrMineR();
  if (!r) return;   // (a snap you are not in is simmed: pcrSimPlay)
  ctx.save();
  ctx.fillStyle = 'rgba(255,253,245,0.93)'; ctx.fillRect(C.x, C.y, C.w, C.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(C.x, C.y, C.w, C.h);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(`ROUTE  ${String(r.routeName || (r.route && r.route.name) || 'BLOCK').toUpperCase()}`, C.x + 12, C.y + 22, C.w - 24, 26, 22, 1);
  ctx.fillStyle = RES.dim;
  const left = Math.max(0, (t.callFor || 0) - (G.cfN || 0));
  uiText(state === 'pre' ? (TOUCH ? `CALL FOR IT x${left}` : `F: CALL FOR IT x${left}${t.route ? '   R: ROUTE' : ''}`) : (TOUCH ? 'TAP: RELEASE, THEN CUT' : 'E: RELEASE, THEN CUT'), C.x + 12, C.y + 52, C.w - 24, 20, 15, 1);
  pcrFilmTipDraw(C);
  ctx.restore();
  if (TOUCH && state === 'pre' && r) menuBtn(PCR_CF_BTN, G.cf === runPid ? 'CALLED' : 'CALL FOR IT', G.cf === runPid ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.white, 18, null, left > 0 || (t.target && G.sureDrive !== G.drives));
}

// --- player career: progression (perks, STAR FACTOR, INK, drift)
// pcr.perks = { id: rank }, pcr.slot = [ids]; pcrPerkK(p, id) = the multiplier a hook reads (1 = nobody's perk). Never on anyone but your own man in a Career.
function pcrPerkK(p, id) {
  if (!pcr || !p || !pcr.slot || !pcrOn()) return 1;
  const me = pcrMe(); if (p !== me && p.src !== me) return 1;
  if (pcr.slot.indexOf(id) < 0) return 1;
  return PCR.perks[id].k[(pcr.perks && pcr.perks[id]) || 0];
}
function pcrTot(key) {   // a career total of your PST lines (ypc / ypr = yards a catch)
  const me = pcrMe(); if (!me) return 0; const gs = pstGames(me.name); let t = 0, n = 0, y = 0;
  for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (key === 'ypc' || key === 'ypr') { n += key === 'ypc' ? g.pc || 0 : g.rc || 0; y += key === 'ypc' ? g.py || 0 : g.ry || 0; } else t += g[key] || 0; }
  return key === 'ypc' || key === 'ypr' ? (n >= 10 ? y / n : 0) : t;
}
function pcrSeasonTot(key, yr) {   // this season's total (drift)
  const me = pcrMe(); if (!me) return 0; const gs = pstGames(me.name); let t = 0, n = 0, y = 0;
  for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.yr !== yr) continue; if (key === 'ypc' || key === 'ypr') { n += key === 'ypc' ? g.pc || 0 : g.rc || 0; y += key === 'ypc' ? g.py || 0 : g.ry || 0; } else t += g[key] || 0; }
  return key === 'ypc' || key === 'ypr' ? (n >= 15 ? y / n : 0) : t;
}
const pcrPerkOpen = id => id === pcrPos().arch[pcr.arch].sig || pcrTot(PCR.perks[id].feat) >= PCR.perks[id].need;
const pcrSlots = () => { const me = pcrMe(), s = me ? me.stars : 0; return PCR.perkSlots[s >= 5 ? 2 : s >= 4 ? 1 : 0]; };
function pcrPerkIds() { const out = []; for (const id in PCR.perks) if (PCR.perks[id].pos === pcr.pos) out.push(id); return out; }
function pcrPerkBuy(id) {   // the next rank: upgrades you have waiting
  const me = pcrMe(), r = (pcr.perks || (pcr.perks = {}))[id] || 0; if (!me || r >= 3 || !pcrPerkOpen(id)) return;
  const c = PCR.perkCost[r]; if ((me.upg || 0) < c) return;
  me.upg -= c; pcr.perks[id] = r + 1; pcrPerkSlot(id, true); autosaveSoon();
}
function pcrPerkSlot(id, on) {
  const S = pcr.slot || (pcr.slot = []), i = S.indexOf(id);
  if (!on) { if (i >= 0) S.splice(i, 1); return; }
  if (i < 0 && S.length < pcrSlots() && (pcr.perks[id] || 0) > 0) S.push(id);
}
// INK: earned by feats only (never bought, never below NORMAL); the feat decides the attribute; at most PCR.ink.per an attribute, PCR.ink.max a career
const pcrInkOK = () => SETTINGS.diffMode === 'dynamic' || SETTINGS.diffMode === 'custom' || DIFFS.indexOf(SETTINGS.difficulty) >= DIFFS.indexOf('NORMAL');
function pcrInk(a, why) {
  const me = pcrMe(), I = pcr.ink || (pcr.ink = {}), n = Object.values(I).reduce((t, v) => t + v, 0);
  if (!me || !pcrInkOK() || (I[a] || 0) >= PCR.ink.per || n >= PCR.ink.max || !me.potCaps || me.potCaps.o[a] >= 15) return false;
  I[a] = (I[a] || 0) + 1; me.potCaps.o[a]++; me.potPts = Math.min(ATTR_TOTAL, me.potPts + SCORE_K); me.potCaps.pts = me.potPts; me.potFixed = true; me.potential = starsOfScore(me.potPts);
  (pcr.news || (pcr.news = [])).push(`INK: +1 ${ATTR_NAME[a] || a} CEILING (${why})`);
  pcrAch('carInk', n + 1);
  return true;
}
function pcrSeasonEnd() {   // (once, the first time the regular season is over): titles -> INK, drift -> an offer
  const yr = LEAGUE.year || 1; if (pcr.endYr === yr) return; pcr.endYr = yr;
  const me = pcrMe(); if (!me) return;
  const lead = (key) => { let best = 0, mine = 0; for (const name of Object.keys(PST)) { const gs = pstGames(name); let t = 0; for (let i = 0; i < gs.length; i++) if (gs[i].yr === yr) t += gs[i][key] || 0; if (name === me.name) mine = t; else if (t > best) best = t; }
    for (const name of Object.keys(LPST)) { if (PST[name]) continue; const gs = pstGames(name); let t = 0; for (let i = 0; i < gs.length; i++) if (gs[i].yr === yr) t += gs[i][key] || 0; if (t > best) best = t; }
    return mine > 0 && mine >= best; };
  const low = (x, y) => (me.potCaps.o[x] || 0) <= (me.potCaps.o[y] || 0) ? x : y;
  if (pcr.pos === 'QB') { if (lead('py')) pcrInk('pow', 'PASSING YARDS LEADER'); if (lead('pt')) pcrInk('acc', 'TD PASS LEADER'); }
  if (pcr.pos === 'WR') { if (lead('ry')) pcrInk(low('spd', 'agi'), 'RECEIVING YARDS TITLE'); if (lead('rc')) pcrInk('ctc', 'RECEPTIONS TITLE'); }
  if (pcr.inc && pcrSeasonTot(pcr.inc.key, yr) >= pcr.inc.n) { pcr.coins += pcr.inc.cr; (pcr.news || (pcr.news = [])).push(`INCENTIVE MET: +${pcr.inc.cr} CREDITS`); }
  const D = PCR.drift[pcr.pos] || [];
  for (let i = 0; i < D.length; i++) { const [arch, key, at] = D[i]; if (arch !== pcr.arch && pcrSeasonTot(key, yr) >= at) { pcrPop = { k: 'drift', arch }; break; } }
}
function pcrDrift(arch) {   // take the drift: one ceiling point moves from your old archetype's best attribute to the new one's
  const me = pcrMe(), A = pcrPos().arch, from = Object.keys(A[pcr.arch].w).sort((x, y) => A[pcr.arch].w[y] - A[pcr.arch].w[x])[0], to = Object.keys(A[arch].w).sort((x, y) => A[arch].w[y] - A[arch].w[x])[0];
  if (me && me.potCaps && from !== to && me.potCaps.o[to] < 15 && me.potCaps.o[from] > me.raw[from]) { me.potCaps.o[to]++; me.potCaps.o[from]--; }
  pcr.arch = arch; autosaveSoon();
}
function pcrXfOffer() {   // a STAR FACTOR at a milestone (no rookie gets one): three from the existing pool for your position
  const me = pcrMe(); if (!me || pcr.xfDone || me.tier === 'X' || me.stars < PCR.xfStars) return;
  const pool = abilPool(me.group, 'X', false).slice(), pick3 = [];
  while (pool.length && pick3.length < 3) pick3.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  if (pick3.length) pcrPop = { k: 'xf', ids: pick3 };
}
function pcrXfTake(id) { const me = pcrMe(); if (!me) return; me.ability = id; me.tier = 'X'; pcr.xfDone = true; pcrAch('carXf'); autosaveSoon(); }

// --- player career: PERKS page
const PCR_PK = pcrRects(i => ({ x: 60 + (i % 3) * 395, y: 150 + Math.floor(i / 3) * 170, w: 375, h: 150 })), PCR_PKB = pcrRects(i => { const b = PCR_PK(i); return { x: b.x + b.w - 130, y: b.y + b.h - 54, w: 118, h: 44 }; });
function pcrPerksDraw() {
  if (!pcr) { results.screen = 'start'; return; }
  uiModal(); paperBg();
  const me = pcrMe(), ids = pcrPerkIds(), S = pcr.slot || [];
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('PERKS', W / 2, 46, 600, 44, 40, 1);
  ctx.fillStyle = RES.dim; uiText(`${S.length} / ${pcrSlots()} SLOTS   ${me ? me.upg || 0 : 0} UPGRADES TO SPEND`, W / 2, 96, 800, 24, 20, 1);
  ids.forEach((id, i) => { const P = PCR.perks[id], b = PCR_PK(i), r = (pcr.perks && pcr.perks[id]) || 0, open = pcrPerkOpen(id), on = S.indexOf(id) >= 0;
    ctx.fillStyle = on ? '#fff3a0' : open ? RES.bright : '#e6e2d4'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(P.name, b.x + 14, b.y + 26, b.w - 28, 28, 22, 1);
    ctx.fillStyle = RES.dim; uiText(open ? P.line : `${Math.round(pcrTot(P.feat))} / ${P.need} TO UNLOCK`, b.x + 14, b.y + 60, b.w - 28, 22, 16, 1);
    for (let k = 0; k < 3; k++) drawStar(b.x + 26 + k * 28, b.y + b.h - 32, 10, r > k ? '#ffd23f' : '#e6e0cc', '#8a5a00');
    if (open && r < 3) menuBtn(PCR_PKB(i), `+ ${PCR.perkCost[r]} UPG`, RES.bright, 16, null, !!me && (me.upg || 0) >= PCR.perkCost[r]);
    else if (r > 0) menuBtn(PCR_PKB(i), on ? 'TAKE OFF' : 'PUT ON', RES.bright, 16, null, on || S.length < pcrSlots()); });
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrPerksClick(p) {
  if (inBtn(p, BACK_BTN)) { results.screen = 'pcrhome'; return; }
  const ids = pcrPerkIds(), S = pcr.slot || [];
  for (let i = 0; i < ids.length; i++) if (inBtn(p, PCR_PKB(i))) { const id = ids[i], r = (pcr.perks && pcr.perks[id]) || 0; if (pcrPerkOpen(id) && r < 3) pcrPerkBuy(id); else if (r > 0) pcrPerkSlot(id, S.indexOf(id) < 0); return; }
}

// --- player career: off the field (events, injuries, contracts, moves, the offseason)
function pcrEvApply(fx) {   // an event's choice
  const me = pcrMe(), m = pcrPartner();
  if (fx.t) pcrTrust(fx.t);
  if (fx.c && m) { pcr.chem = pcr.chem || {}; pcr.chem[m.name] = Math.max(0, Math.min(100, (pcr.chem[m.name] || 0) + fx.c)); }
  if (fx.cr) pcr.coins = Math.max(0, pcr.coins + fx.cr);
  if (fx.f) LEAGUE.fans = Math.max(0, Math.min(1, (LEAGUE.fans || 0.4) + fx.f * 0.01));
  if (fx.m && me) moraleShift(me, fx.m);
  if (fx.e && me) me.cond = Math.max(30, Math.min(100, (me.cond ?? 100) + fx.e));
  autosaveSoon();
}
function pcrEvRoll() {   // at most one a week (after the game, never in the offseason)
  const W = pcrWk(); if (W.ev || season.offseason || Math.random() >= PCR.off.ev) return;
  const L = PCR_EVENTS.filter(e => !e.pos || e.pos === pcr.pos); if (!L.length) return;
  W.ev = 1; pcrPop = { k: 'ev', e: L[Math.floor(Math.random() * L.length)] };
}
// injuries: a MILD one in a game is your call (the injury card); out, you pick the rehab plan; film still counts
function pcrRehab(plan) { pcr.rehab = plan; autosaveSoon(); }
function pcrRehabWeek() {   // (a week of your rehab plan, from pcrGameDone)
  const me = pcrMe(), R = PCR.off.rehab; if (!me || !(me.inj && me.inj.weeks > 0)) return;
  if (pcr.rehab === 'rush' && Math.random() < R.rush) { me.inj.weeks = Math.max(0, me.inj.weeks - 1); if (Math.random() < R.rushRe) { me.potPts = Math.max(scoreOf(me), me.potPts - R.rushPot * SCORE_K); if (me.potCaps) me.potCaps.pts = me.potPts; me.potential = starsOfScore(me.potPts); (pcr.news || (pcr.news = [])).push('RUSHED BACK: YOUR CEILING DROPPED'); } }
  else if (pcr.rehab === 'careful') me.rehab = Math.min(1, (me.rehab || 0) + R.careful);
}
// contracts: your rookie deal from the draft; in its last year the team offers an extension in the offseason (NEGOTIATE), else free agency
function pcrDealOpen() {   // (offLeague: your deal is up)
  const me = pcrMe(); if (!me) return;
  const a = askOf(me), D = PCR.off.deal, max = Math.round(a.salary * (1 + D.max * (0.5 + pcr.trust / 100)) * 10) / 10;
  pcr.deal = { team: season.team, sal: Math.round(a.salary * 0.92 * 10) / 10, yrs: a.years, max, pat: D.patience, ntc: false, bonus: pcrBonus(a.salary), inc: pcrPos().inc };
  pcrPop = { k: 'deal' };
}
function pcrDealSign(d, team) {
  const me = pcrMe(); if (!me) return;
  me.salary = d.sal; me.years = d.yrs; me.signed = true; pcr.ntc = !!d.ntc; pcr.deal = null; pcr.coins += d.bonus || 0; pcr.inc = d.inc || null;
  if (team && team !== season.team) pcrMove(team, 'SIGNED WITH');
  (pcr.news || (pcr.news = [])).push(`SIGNED: $${d.sal}M FOR ${d.yrs} YEAR${d.yrs > 1 ? 'S' : ''}${d.ntc ? ', NO-TRADE' : ''}`);
  autosaveSoon();
}
function pcrCounter(kind) {   // MORE MONEY / NO-TRADE: the team takes it under its max and patience, else it nudges its offer and patience drops
  const d = pcr.deal, D = PCR.off.deal; if (!d) return;
  const want = kind === 'ntc' ? d.sal * (1 + D.ntc) : d.sal * (1 + D.up);
  if (want <= d.max || Math.random() < 0.15) { if (kind === 'ntc') d.ntc = true; else d.sal = Math.round(want * 10) / 10; showTopCallout('THEY SAY YES'); }
  else { d.pat--; d.sal = Math.round(Math.min(d.max, d.sal * (1 + D.raise)) * 10) / 10; if (d.pat <= 0) { showTopCallout('THEY WALK AWAY'); pcrFaOffers(); return; } showTopCallout('THEY COME UP A LITTLE'); }
  pcrPop = { k: 'deal' };
}
function pcrFaOffers(tryout) {   // free agency: 3-5 teams by need and fit, salary around the market (tryout = cut: one-year minimum deals)
  const me = pcrMe(), a = askOf(me), [lo, hi] = PCR.off.fa, F = { pos: pcr.pos, arch: pcr.arch };
  const ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team).map(k => [k, pcrNeed(k, pcr.pos) + 0.3 * pcrFit(k, F) + Math.random()]).sort((x, y) => y[1] - x[1]);
  const n = lo + Math.floor(Math.random() * (hi - lo + 1)), offers = ks.slice(0, n).map(([k]) => ({ team: k, sal: tryout ? CAP.minPay : Math.round(a.salary * (0.85 + Math.random() * 0.35) * 10) / 10, yrs: tryout ? 1 : 1 + Math.floor(Math.random() * 4), role: pcrNeed(k, pcr.pos) > 0.5 ? 'STARTER' : 'BACKUP', bonus: tryout ? 0 : pcrBonus(a.salary), inc: pcrPos().inc }));
  pcr.deal = null; pcrPop = { k: 'fa', offers, tryout: !!tryout };
}
// moves: p.me changes teams; season.team / MATCH follow him (the computer's coach stays theirs), chemistry resets, most trust resets
function pcrMove(k, why) {
  const me = pcrMe(), R0 = ROSTER[season.team], R1 = ROSTER[k]; if (!me || !R1 || k === season.team) return;
  const old = season.team;
  R0.splice(R0.indexOf(me), 1); uniqueNum(R1, me); R1.splice(depthAt(R1, me), 0, me);
  if (krTags[old] === me.name) delete krTags[old];
  season.team = k; MATCH.you = k; if (MATCH.opp === k) MATCH.opp = old;
  if (!season.offseason && season.week <= SEASON_WEEKS && gameOf(season.week)) seasonMatch(); else defaultKits();
  pcr.chem = {}; pcr.dep = 0; pcr.trust = Math.round(pcr.trust * PCR.off.move.keep + PCR.off.move.base);
  recalcTeamStars(); (pcr.news || (pcr.news = [])).push(`${why} THE ${(NFL[k] ? NFL[k].nick : k).toUpperCase()}`);
  autosaveSoon();
}
function pcrDemand() {   // ask out: trust and fans now, they may say no
  const D = PCR.off.demand; pcrTrust(-D.t); LEAGUE.fans = Math.max(0, (LEAGUE.fans || 0.4) - D.f);
  if (Math.random() < D.ok) { const ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team).sort((a, b) => pcrNeed(b, pcr.pos) - pcrNeed(a, pcr.pos)); pcrMove(ks[Math.floor(Math.random() * Math.min(6, ks.length))], 'TRADED TO'); }
  else { pcrTrust(-D.no); showTopCallout('REQUEST DENIED'); }
}
function pcrTradeRoll() {   // (a week: the team may deal you before the deadline, unless you have a no-trade clause)
  if (pcr.ntc || season.offseason || (tradeDeadOn() && season.week > TRADE.deadline)) return;
  if (Math.random() < PCR.off.cpuTrade * (1 + (50 - pcr.trust) / 50)) { const ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team); pcrMove(ks[Math.floor(Math.random() * ks.length)], 'TRADED TO'); }
}
// the offseason (inside the franchise's own order: awards -> Paper Bowl -> here -> the draft, simmed -> offFinishFA): your deal, the training block, wishes
const PCR_CAMP = ['CAMP', 'TEAMMATES', 'GAUNTLET', 'BODY', 'PLAYBOOK', 'REST'], PCR_WISH = [['QB', 'SIGN A QB'], ['WR', 'SIGN A RECEIVER'], ['OL', 'SIGN A LINEMAN'], ['RB', 'SIGN A BACK'], ['TE', 'SIGN A TIGHT END']];
function pcrCampWk() { const k = 'off:' + LEAGUE.year; if (!pcr.camp || pcr.camp.key !== k) pcr.camp = { key: k, slots: [], gauntlet: false, wish: [] }; return pcr.camp; }
function pcrCampDo(i) {
  const C = pcrCampWk(), O = PCR.off.camp, me = pcrMe(); if (C.slots.length >= O.weeks || !me) return;
  if (i === 2) { if (C.gauntlet) return; C.gauntlet = true; pcr.gauntlet = true; C.slots.push('gauntlet'); pcrDrill(); return; }
  C.slots.push(PCR_CAMP[i].toLowerCase());
  if (i === 0) pcrXp(O.xp); else if (i === 1) { const m = pcrPartner(); if (m) { pcr.chem = pcr.chem || {}; pcr.chem[m.name] = Math.min(100, (pcr.chem[m.name] || 0) + O.chem); } }
  else if (i === 3) { me.cond = 100; pcrXp(O.xp / 2); } else if (i === 4) pcrXp(O.xp * 0.8); else me.cond = Math.min(100, (me.cond ?? 100) + O.energy);
  autosaveSoon();
}
function pcrWishToggle(g) { const C = pcrCampWk(), i = C.wish.indexOf(g); if (i >= 0) C.wish.splice(i, 1); else if (C.wish.length < PCR.off.wish.max) C.wish.push(g); }
function pcrWishes() {   // (before offFinishFA: the front office weighs your requests by trust: the best free agent of that group, if the cap fits)
  const C = pcr.camp; if (!C || !C.wish) return;
  const R = ROSTER[season.team];
  for (const g of C.wish) { if (Math.random() >= PCR.off.wish.odds * pcr.trust / 100) continue; const p = FA_POOL.filter(q => q.group === g && payroll(season.team) + payOf(q) <= capOf(season.team)).sort((a, b) => b.stars - a.stars)[0]; if (!p) continue;
    FA_POOL.splice(FA_POOL.indexOf(p), 1); p.signed = true; delete p.from; R.splice(depthAt(R, p), 0, p); (pcr.news || (pcr.news = [])).push(`FRONT OFFICE SIGNED ${p.short} (${g})`); }
}
function pcrOffNext() {   // CONTINUE in the offseason: awards / Paper Bowl first (the franchise's screens), then your deal, then the draft (simmed, shown on its board)
  if (!OFF || !OFF.stage) { offBegin(); return; }
  if (pcr.deal) { pcrPop = { k: 'deal' }; return; }
  pcrWishes();
  offToDraft();
}
function pcrDraftNews() {   // (draftFinish: a rookie at your spot is a job threat)
  const D = OFF && OFF.draft; if (!D) return;
  const mine = (ROSTER[season.team] || []).filter(p => p.fresh && p.group === pcr.pos && !p.me);
  for (const p of mine) (pcr.news || (pcr.news = [])).push(`THE TEAM DRAFTED ${p.short} AT YOUR SPOT`);
}
function pcrSeasonStart() {   // (a new season's first home): the preseason battle against the man ahead of you
  if (pcr.yrSeen === LEAGUE.year) return; pcr.yrSeen = LEAGUE.year;
  const me = pcrMe(), a = pcrAhead(); if (!me) return;
  if (pcrCut(me) || !a) return;
  pcrDepth(Math.max(-0.6, Math.min(0.9, (scoreOf(me) - scoreOf(a)) / 8 + (pcr.trust - 50) / 200)));
}

function pcrCampDraw() {   // the offseason's training block + wishlist (home's right panel)
  const U = PCR.homeUi, C = pcrCampWk(), O = PCR.off.camp;
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('TRAINING BLOCK', 700, 256, 300, 22, 17, 1);
  for (let i = 0; i < O.weeks; i++) { const b = U.cslot(i), sl = C.slots[i]; ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash(sl ? [] : [6, 5]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
    if (sl) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(sl.toUpperCase(), b.x + b.w / 2, b.y + b.h / 2, b.w - 8, b.h - 8, 14, 1); } }
  const open = C.slots.length < O.weeks;
  PCR_CAMP.forEach((t, i) => menuBtn(U.camp(i), t, RES.bright, 13, null, open && !(i === 2 && C.gauntlet)));
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('WISHLIST', 700, 411, 110, 22, 15, 1);
  PCR_WISH.forEach(([g], i) => menuBtn(U.wish(i), g, C.wish.indexOf(g) >= 0 ? SEL : RES.bright, 16));
}

// --- player career: college prologue (stay or transfer, four key drives, the combine), then the draft; SKIP = straight to the draft
// pcrForm.col = { st (stage 0 stay, 1-4 drives, 5 / 6 interview, 7 tryouts), school, line (the last result) }; pcrForm.stock moves with every answer
const PCR_COLB = pcrRects(i => ({ x: 340 + i * 310, y: 470, w: 290, h: 80 })), PCR_SKIP = { x: 1040, y: 520, w: 220, h: 70 };
// --- player career: college schools (a frozen copy of Paper Passer College's default-seed schools: city, nick, monogram, two colours, pennant shape)
const PCR_SCHOOLS = {
  UTAM: { city: 'UNIVERSITY OF TAMARBROOK', nick: 'RIPTIDES', mono: 'UT', col: ['#9e1b32', '#ffffff'], pen: 'swallowtail' },
  NGLE: { city: 'NORTH GLENHOLT', nick: 'CINDERS', mono: 'NG', col: ['#f47321', '#0033a0'], pen: 'notched' },
  WHAZ: { city: 'WEST HAZELHOLLOW', nick: 'TINKERS', mono: 'WH', col: ['#154734', '#ffffff'], pen: 'scalloped' },
  BIRC: { city: 'BIRCHBLUFF COLLEGE', nick: 'ROVERS', mono: 'BC', col: ['#6cace4', '#c55a11'], pen: 'classic' },
  HAZE: { city: 'WEST HAZELDALE', nick: 'NOMADS', mono: 'WH', col: ['#0033a0', '#ffffff'], pen: 'classic' },
  ROOS: { city: 'ROOKVALE STATE', nick: 'TRAILHANDS', mono: 'RS', col: ['#7a3fb0', '#c99700'], pen: 'notched' },
  DRUS: { city: 'DRUMBLUFF STATE', nick: 'STEAMERS', mono: 'DS', col: ['#c4a77d', '#ffffff'], pen: 'classic' },
  SGRA: { city: 'SOUTH GRAYMARSH', nick: 'KINGFISHERS', mono: 'SG', col: ['#5a5a5a', '#ffffff'], pen: 'swallowtail' },
  STAM: { city: 'SOUTH TAMARSHIRE', nick: 'FOUNDRYMEN', mono: 'ST', col: ['#f1c400', '#0033a0'], pen: 'scalloped' },
  TAMS: { city: 'TAMARWYCK STATE', nick: 'OUTRIDERS', mono: 'TS', col: ['#d6336c', '#1a1a1a'], pen: 'notched' },
  FERS: { city: 'FERNRIDGE STATE', nick: 'FORGEMEN', mono: 'FS', col: ['#00747a', '#ffffff'], pen: 'notched' },
  ESOR: { city: 'EAST SORRELFORD', nick: 'SODBUSTERS', mono: 'ES', col: ['#1e8e3e', '#8c1515'], pen: 'notched' },
  NSOR: { city: 'NORTH SORRELBROOK', nick: 'STONECUTTERS', mono: 'NS', col: ['#2f6f4f', '#ffffff'], pen: 'notched' },
  GLEC: { city: 'GLENMOOR COLLEGE', nick: 'PATHFINDERS', mono: 'GC', col: ['#d6336c', '#f1c400'], pen: 'swallowtail' },
  SHAW: { city: 'SOUTH HAWKFORD', nick: 'TANNERS', mono: 'SH', col: ['#a2aaad', '#1a1a1a'], pen: 'classic' },
  ERAV: { city: 'EAST RAVENTON', nick: 'QUARRYMEN', mono: 'ER', col: ['#8c1515', '#c4a77d'], pen: 'notched' },
};
const PCR_PEN = { sizes: [48, 112, 224], pole: '#6b4a2b', cache: new Map() };   // bake buckets (px a side) for the pennants
const pcrSchool = k => PCR_SCHOOLS[k] || PCR_SCHOOLS.UTAM;
const pcrSchoolPick = not => { const K = Object.keys(PCR_SCHOOLS).filter(k => k !== not); return K[Math.floor(Math.random() * K.length)]; };
const pcrLum = c => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function pcrPennantPath(shape, bx, x1, yT, yB, b) {
  const ym = (yT + yB) / 2, L = x1 - bx;
  ctx.beginPath(); ctx.moveTo(bx, yT);
  if (shape === 'swallowtail') { ctx.lineTo(x1, yT + (ym - yT) * 0.45); ctx.lineTo(x1 - L * 0.2, ym); ctx.lineTo(x1, yB - (yB - ym) * 0.45); }
  else if (shape === 'notched') { ctx.lineTo(x1, ym - b * 0.035); ctx.lineTo(x1 - L * 0.09, ym); ctx.lineTo(x1, ym + b * 0.035); }
  else if (shape === 'scalloped') { ctx.quadraticCurveTo(bx + L * 0.5, yT + b * 0.17, x1, ym); ctx.quadraticCurveTo(bx + L * 0.5, yB - b * 0.17, bx, yB); ctx.closePath(); return; }
  else ctx.lineTo(x1, ym);
  ctx.lineTo(bx, yB); ctx.closePath();
}
function pcrPennantPaint(S, b) {   // a felt pennant in a b x b box at (0, 0): pole, body in the primary, hoist band + edge in the secondary, the monogram
  const [c1, c2] = S.col, ink = Math.abs(pcrLum(c1) - pcrLum(c2)) < 0.3 ? (pcrLum(c1) > 0.5 ? '#1a1a1a' : '#ffffff') : c2;
  const x0 = b * 0.06, pw = b * 0.06, bx = x0 + pw, x1 = b * 0.97, yT = b * 0.22, yB = b * 0.78;
  ctx.fillStyle = PCR_PEN.pole; ctx.fillRect(x0, b * 0.1, pw, b * 0.82);
  ctx.fillStyle = '#d9c39a'; ctx.beginPath(); ctx.arc(x0 + pw / 2, b * 0.1, pw * 0.75, 0, Math.PI * 2); ctx.fill();
  pcrPennantPath(S.pen, bx, x1, yT, yB, b); ctx.fillStyle = c1; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = ink; ctx.fillRect(bx, yT, b * 0.09, yB - yT);
  ctx.globalAlpha = 0.07; ctx.fillStyle = '#000'; for (let y = yT; y < yB; y += b * 0.03) ctx.fillRect(bx, y, x1 - bx, b * 0.012);   // (felt nap)
  ctx.restore();
  pcrPennantPath(S.pen, bx, x1, yT, yB, b); ctx.strokeStyle = ink; ctx.lineWidth = b * 0.03; ctx.lineJoin = 'round'; ctx.stroke();
  const fs = b * (S.mono.length >= 3 ? 0.17 : 0.22);
  ctx.font = `bold ${fs}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink; ctx.fillText(S.mono, bx + b * 0.09 + (x1 - bx) * 0.3, (yT + yB) / 2 + fs * 0.04);
}
function pcrPennant(k, cx, cy, s) {   // a school's pennant in an s box centred on (cx, cy): baked once a school and size bucket
  const px = PCR_PEN.sizes.find(z => z >= s) || PCR_PEN.sizes[PCR_PEN.sizes.length - 1], id = k + '|' + px;
  let c = PCR_PEN.cache.get(id); if (!c) { const S = pcrSchool(k); c = ctxBake(0, 0, px, px, () => pcrPennantPaint(S, px)); PCR_PEN.cache.set(id, c); }
  ctx.drawImage(c, cx - s / 2, cy - s / 2, s, s);
}
function pcrCollegeOpen() { const F = pcrForm; pcrWorldNew(); F.stock = PCR.rec[F.rec].stock; F.trust0 = 0; F.col = { st: 0, school: pcrSchoolPick(), line: '', stay: PCR_COLLEGE.stay[Math.random() < 0.5 ? 0 : 1], qs: PCR_COLLEGE.ask.map((q, i) => i).sort(() => Math.random() - 0.5).slice(0, PCR.college.asks), ans: null, qt: 0 }; results.screen = 'pcrcollege'; }
// --- player career: a college key drive, played live on the Career game-day code
// His school and this drive's opponent (PCR_SCHOOLS) borrow two stock slots as scrimmage guests (wsGuestOn: exhibition.guest, put back by wsGuestOff),
// with generated college rosters (genRookie) and his roster entry copied in. exhibition = { pcrCol } and no world: noCount() (T-SCRIM-ISO), so no
// league stats, records, achievements, wear or injuries carry out; pcr is a stand-in for the drive only. The situation comes from PCR.college.sit;
// the drive ends on a score, a pick, the other team's ball (startSim -> pcrSimStart), a kickoff or the final whistle. Stock moves by what he did,
// the swings are K.big / quiet / rough.
let pcrCol = null;   // the live college drive: { keep, b0, to, touch, slots }
const pcrColSit = n => PCR.college.sit[Math.max(0, Math.min(PCR.college.sit.length - 1, n - 1))];
const pcrColOpp = C => (C.opp && C.opp[C.st]) || ((C.opp || (C.opp = {}))[C.st] = pcrSchoolPick(C.school));
function pcrColLine(kind) { const F = pcrForm, C = F.col, L = PCR_COLLEGE.drive[kind]; C.line = L[Math.floor(Math.random() * L.length)]; C.st++; C.qt = uiNow(); }
function pcrColTeam(k, slot, me) {   // a school as a scrimmage guest team (the slot's roster shape, generated players)
  const S = pcrSchool(k), used = new Set(), roster = [];
  for (const p of ROSTER[slot] || []) { if (me && p.group === me.group && !roster.some(q => q.me)) { roster.push(me); continue; } roster.push(genRookie(p.group, 0.3 + Math.random() * 0.5, 0, used)); }
  return { city: S.city, nick: S.nick, abbr: S.mono, helmet: S.col[0], home: [S.col[0], S.col[1]], away: ['#ffffff', S.col[0]], alt: ['ALT', S.col[1], S.col[0]],
    logo: { shape: 'shield', text: S.mono, c1: S.col[0], c2: S.col[1] }, climate: 'BUF', ez: S.nick, roster, staff: null };
}
function pcrColDrive() {
  const F = pcrForm, C = F.col, S = pcrColSit(C.st), ks = Object.keys(WS_STOCK.nfl), a = ks[0], b = ks[1];
  pcrCol = { keep: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home, team: season.team, kr: krTags[a] }, b0: S.us, to: false, touch: false };
  exhibition = { from: 'pcrcollege', diff: 'NORMAL', pcrCol: true, saved: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home } };
  pstExhibitionOn();   // (the drive's stat lines go to a throwaway book, as a scrimmage's do)
  wsGuestOn(a, pcrColTeam(C.school, a, F.me)); wsGuestOn(b, pcrColTeam(pcrColOpp(C), b, null));
  MATCH.you = a; MATCH.opp = b; MATCH.home = 'you'; season.team = a; defaultKits();
  const sig = PCR.pos[F.pos].arch[F.arch].sig;
  pcr = { col: true, pos: F.pos, arch: F.arch, rec: F.rec, name: F.me.name, face: F.me.face, school: C.school, trust: PCR.game.trust0 + (F.trust0 || 0), perks: PCR.perks[sig] ? { [sig]: 1 } : {}, slot: PCR.perks[sig] ? [sig] : [], chem: {}, coins: 0,
    g: { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: false, cont: false } };
  if (F.pos === 'WR') krTags[a] = F.me.name;
  results = null; newGame(); STATS = newStats(); game.kickPending = null;
  game.quarter = S.q; game.secs = S.secs; game.blue = S.us; game.red = S.them;
  nextLos = S.yd * YL; nextDown = 1; nextLtg = (S.yd + 10) * YL;
  reset();
}
function pcrColTick() {   // (top of the Career ticks: true = the drive just ended)
  const X = pcrCol; if (!X || !exhibition || !exhibition.pcrCol) return false;
  if (state === 'picked') X.to = true;
  if ((runner && pcrMineP(runner)) || (playCatcher && pcrMineP(playCatcher)) || (pcr.pos === 'QB' && state !== 'pre')) X.touch = true;
  if ((state === 'done' && playSettled() && (game.blue !== X.b0 || X.to)) || state === 'kickoff' || game.over) { pcrColEnd(); return true; }
  return false;
}
function pcrColEnd() {   // the drive is over: its result moves his stock, everything borrowed goes back, back to the college page
  const X = pcrCol, F = pcrForm, K = PCR.college, pts = game.blue - X.b0;
  const kind = X.to ? 'rough' : pts >= 6 && X.touch ? 'big' : pts > 0 || X.touch ? 'quiet' : 'rough';
  F.stock += K[kind];
  celebReset(); rec = null; simGame = false; sim = null;
  wsGuestsOff(); pstExhibitionOff();
  const P = X.keep; MATCH.you = P.you; MATCH.opp = P.opp; MATCH.youKit = P.youKit; MATCH.oppKit = P.oppKit; MATCH.home = P.home; season.team = P.team; applyKits();
  { const a = Object.keys(WS_STOCK.nfl)[0]; if (P.kr === undefined) delete krTags[a]; else krTags[a] = P.kr; }
  exhibition = null; pcr = null; pcrCol = null; state = 'done'; paused = false;
  results = { screen: 'pcrcollege' }; pcrColLine(kind);
}
function pcrColOpts() {
  const C = pcrForm.col;
  if (C.tryouts) return C.tryouts.map(k => (NFL[k] ? NFL[k].nick : k).toUpperCase());   // (after draft night: nobody called)
  if (C.st === 0) return ['STAY', 'TRANSFER'];
  if (C.st <= PCR.college.games) return ['PLAY IT', 'SIM IT'];
  if (pcrAskOn(C)) return C.ans ? ['NEXT'] : pcrAsk(C).ch.map(c => c[0]);
  return ['DRAFT NIGHT'];
}
const pcrAskOn = C => C.st > PCR.college.games && C.st <= PCR.college.games + C.qs.length;   // (the combine's podium questions)
const pcrAsk = C => PCR_COLLEGE.ask[C.qs[C.st - PCR.college.games - 1]];
function pcrColTitle() {
  const C = pcrForm.col, G = PCR.college.games;
  if (C.tryouts) return ['NOBODY CALLED YOUR NAME', 'Three teams want a tryout'];
  if (C.st === 0) return [`${pcrSchool(C.school).city}: STAY OR GO?`, C.stay];
  if (C.st <= G) { const S = pcrColSit(C.st); return [`KEY DRIVE ${C.st} OF ${G}: ${S.us < S.them ? 'DOWN' : 'TIED'} ${Math.abs(S.them - S.us) || ''}, ${Math.floor(S.secs / 60)}:${String(S.secs % 60).padStart(2, '0')} LEFT`, C.line || `Own ${S.yd} vs ${pcrSchool(pcrColOpp(C)).nick}`]; }
  if (pcrAskOn(C)) return ['THE COMBINE', pcrAsk(C).q];
  return ['DRAFT NIGHT', C.line || 'Your phone is face up on the table'];
}
function pcrColPick(i) {
  const F = pcrForm, C = F.col, K = PCR.college, G = K.games;
  if (C.tryouts) { const k = C.tryouts[i]; pcrStartTeam(k, { team: k, pick: 0, round: 0, undrafted: true, slide: false }); return; }
  if (C.st === 0) { F.stock += i === 0 ? K.stay : (Math.random() * 2 - 1) * K.transfer; if (i === 1) C.school = pcrSchoolPick(C.school); C.st++; return; }
  if (C.st <= G) {   // a key drive: PLAY IT = the live drive (pcrColDrive), SIM IT = a small random stock roll
    if (i === 0) { pcrColDrive(); return; }
    F.stock += (Math.random() * 2 - 1) * K.sim; pcrColLine('quiet'); return;
  }
  if (pcrAskOn(C)) {   // the podium: an answer moves stock / trust (shown as arrows only now), then NEXT moves on
    if (C.ans) { C.ans = null; C.st++; C.qt = uiNow(); return; }
    const ch = pcrAsk(C).ch[i]; F.stock += ch[1]; F.trust0 += ch[2]; C.ans = { i, s: ch[1], t: ch[2], r: ch[3], t0: uiNow() }; return;
  }
  F.stock = Math.max(0.02, Math.min(0.99, F.stock));
  pcrStart();
}
function pcrCollegeDraw() {
  const F = pcrForm; if (!F || !F.col) { results.screen = 'start'; return; }
  uiModal(); paperBg();
  const T = pcrColTitle(), O = pcrColOpts();
  if (!F.col.tryouts && pcrAskOn(F.col)) { pcrPodiumDraw(F, F.col); return; }
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('COLLEGE', W / 2, 46, 600, 44, 40, 1);
  resPanel(240, 120, 800, 320, [], RES.bright);
  drawAvatar(F.face, 360, 260, 80, { shirt: pcrSchool(F.col.school).col[0] });
  pcrPennant(F.col.school, 960, 170, 110);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(T[0], 470, 200, 540, 40, 30, 1);
  ctx.fillStyle = RES.dim; uiText(T[1], 470, 250, 540, 30, 20, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(470, 300, 520, 18); ctx.fillStyle = IN_GAME_PAPER.blue; ctx.fillRect(470, 300, 520 * Math.max(0, Math.min(1, F.stock)), 18);
  ctx.fillStyle = RES.dim; uiText('DRAFT STOCK', 470, 336, 300, 22, 16, 1);
  O.forEach((t, i) => menuBtn(PCR_COLB(i), t, i === 0 ? IN_GAME_PAPER.green : RES.bright, 22));
  if (!F.col.tryouts) menuBtn(PCR_SKIP, 'SKIP TO DRAFT', RES.bright, 18);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrCollegeClick(p) {
  const F = pcrForm; if (!F || !F.col) return;
  if (inBtn(p, BACK_BTN)) { F.col = null; results.screen = 'pcrnew'; return; }
  if (!F.col.tryouts && inBtn(p, PCR_SKIP)) { F.stock = PCR.rec[F.rec].stock; F.trust0 = 0; pcrStart(); return; }
  if (!F.col.tryouts && pcrAskOn(F.col)) { if (F.col.ans ? inBtn(p, MENU_NEXT) : false) pcrColPick(0); else if (!F.col.ans) for (let i = 0; i < 4; i++) if (inBtn(p, PCR_POD_CARD(i))) { pcrColPick(i); return; } return; }
  const O = pcrColOpts(); for (let i = 0; i < O.length; i++) if (inBtn(p, PCR_COLB(i))) { pcrColPick(i); return; }
}
// --- player career: the combine podium (looks only: the answers' numbers are in pcrColPick)
// A wooden podium, five goose-neck mics with coloured foam caps and station flags, a pennant backdrop; his portrait behind it. The question rises in a
// speech bubble from the crowd (bottom left), the answers are index cards on the podium. On an answer he leans in, the card slides up, a pencil
// reaction doodles over the crowd and camera flashes pop along the bottom edge; the arrows say what it moved. Still between answers (T-MENU).
const PCR_POD = { bg: null, fg: null, pad: -1, dk: null, mics: ['#d63a2e', '#2a62b0', '#f2c230', '#3d9b45', '#7d3fa0'], flags: ['PPN', 'KCW', 'WFB', '10', 'SNN'],
  pen: ['#c0392b', '#2a62b0', '#e1a01b', '#2e8b57', '#6c3fa0', '#d35400'] };
const PCR_POD_CARD = pcrRects(i => ({ x: 250 + i * 196, y: 572 + (i === 0 || i === 3 ? 12 : 0), w: 184, h: 86 }));
function pcrPodBake() {   // the backdrop (bg) and the podium + mics (fg): baked once a PAD / dark mode
  const P = PCR_POD; if (P.pad === PAD && P.dk === darkOn() && P.bg) return;
  P.pad = PAD; P.dk = darkOn();
  P.bg = ctxBake(-PAD, 0, W + 2 * PAD, H, () => {
    ctx.fillStyle = '#efe6d2'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H);
    for (let r = 0; r < 6; r++) for (let c = -2; c < 18; c++) {   // repeating sponsor pennants
      const x = c * 84 + (r % 2) * 42, y = 70 + r * 64, col = P.pen[(r * 3 + c + 12) % P.pen.length];
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 56, y + 16); ctx.lineTo(x, y + 32); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,20,0.35)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = 'rgba(255,253,244,0.85)'; ctx.fillRect(x - 3, y - 2, 4, 36);
    }
    ctx.fillStyle = 'rgba(239,230,210,0.55)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H);
  });
  P.fg = ctxBake(380, 250, 520, H - 250, () => {
    for (let i = 0; i < 5; i++) {   // goose-necks: from the podium top, bent up to a mic head
      const bx = 560 + i * 40, hx = 590 + (i - 2) * 34, hy = 350 + Math.abs(i - 2) * 6;   // (heads at chest height, under his chin)
      ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, 392); ctx.bezierCurveTo(bx, 378, hx + 50 + (i - 2) * 6, hy + 30, hx + 50, hy + 14); ctx.stroke();
      ctx.fillStyle = P.mics[i]; ctx.beginPath(); ctx.ellipse(hx + 50, hy, 13, 17, (i - 2) * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fffdf4'; ctx.fillRect(hx + 36, hy + 18, 28, 16); ctx.strokeStyle = P.mics[i]; ctx.strokeRect(hx + 36, hy + 18, 28, 16);   // the station flag
      ctx.fillStyle = '#222'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(P.flags[i], hx + 50, hy + 26);
    }
    ctx.fillStyle = '#9a6a3c'; ctx.beginPath(); ctx.moveTo(420, 392); ctx.lineTo(860, 392); ctx.lineTo(820, H); ctx.lineTo(460, H); ctx.closePath(); ctx.fill();   // the podium
    ctx.strokeStyle = 'rgba(70,40,15,0.35)'; ctx.lineWidth = 2;
    for (let k = 0; k < 9; k++) { const y = 410 + k * 36; ctx.beginPath(); ctx.moveTo(440 + k * 2, y); ctx.bezierCurveTo(560, y + 8, 700, y - 8, 840 - k * 2, y + 3); ctx.stroke(); }   // grain
    ctx.fillStyle = '#7a4f28'; ctx.fillRect(408, 384, 464, 18); ctx.strokeStyle = '#4a2e14'; ctx.lineWidth = 3; ctx.strokeRect(408, 384, 464, 18);
  });
}
function pcrPodiumDraw(F, C) {
  pcrPodBake();
  const P = PCR_POD, K = PCR.college, now = uiNow(), A = C.ans, ra = A ? Math.min(1, (now - A.t0) / 1000 / K.react) : 1, qa = Math.min(1, (now - (C.qt || 0)) / 1000 / K.bubble);
  if (ra < 1 || qa < 1) menuMoving = true;
  ctx.drawImage(P.bg, P.bg._x, P.bg._y, P.bg._w, P.bg._h);
  const lean = A ? Math.sin(Math.min(1, ra * 3) * Math.PI / 2) * (1 - Math.max(0, ra - 0.7) / 0.3 * 0.5) : 0;
  drawAvatar(F.face, 640, 300 + lean * 16, 96 * (1 + lean * 0.06), { shirt: '#7a2a2a' });
  ctx.drawImage(P.fg, P.fg._x, P.fg._y, P.fg._w, P.fg._h);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('THE COMBINE', W / 2, 40, 600, 40, 34, 1);
  // the reporter's question: a bubble rising from the crowd side
  const by = 150 + (1 - qa) * 60, ba = qa;
  ctx.save(); ctx.globalAlpha *= ba;
  resPanel(60, by - 50, 520, 100, [], RES.bright);
  ctx.fillStyle = RES.bright; ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(120, by + 46); ctx.lineTo(90, by + 110); ctx.lineTo(170, by + 46); ctx.fill(); ctx.stroke();
  ctx.fillStyle = RES.line; uiText(pcrAsk(C).q, 320, by, 480, 60, 24, 2);
  ctx.restore();
  // draft stock + trust: arrows only after the pick
  ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText('DRAFT STOCK', 900, 120, 200, 22, 16, 1); uiText('COACH TRUST', 900, 150, 200, 22, 16, 1);
  if (A && ra > 0.35) { pcrArrows(1110, 120, A.s / 0.015); pcrArrows(1110, 150, A.t / 2.5); }
  if (!A) { const L = pcrAsk(C).ch; for (let i = 0; i < 4; i++) menuBtn(PCR_POD_CARD(i), L[i][0], RES.bright, 17); }
  else {   // the picked card slides up to the mics, a pencil reaction over the crowd, flashes along the bottom
    const b = PCR_POD_CARD(A.i), up = Math.min(1, ra * 2.5), cy = b.y - up * 150;
    resPanel(b.x + (640 - b.w / 2 - b.x) * up, cy, b.w, b.h, [], RES.bright);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(pcrAsk(C).ch[A.i][0], b.x + (640 - b.w / 2 - b.x) * up + b.w / 2, cy + b.h / 2, b.w - 16, b.h - 12, 17, 2);
    if (ra < 1) pcrReact(A.r, ra, now);
    menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.green);
  }
  if (!F.col.tryouts) menuBtn(PCR_SKIP, 'SKIP TO DRAFT', RES.bright, 18);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrArrows(x, y, v) {   // up to three green / red pencil arrows for a change
  const n = Math.min(3, Math.round(Math.abs(v))); if (!n) { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('-', x, y, 40, 20, 18, 1); return; }
  ctx.fillStyle = v > 0 ? '#2e8b57' : '#c0392b';
  for (let i = 0; i < n; i++) { const ax = x + i * 22, d = v > 0 ? -1 : 1; ctx.beginPath(); ctx.moveTo(ax, y + d * 9); ctx.lineTo(ax + 8, y - d * 3); ctx.lineTo(ax + 3, y - d * 3); ctx.lineTo(ax + 3, y - d * 10); ctx.lineTo(ax - 3, y - d * 10); ctx.lineTo(ax - 3, y - d * 3); ctx.lineTo(ax - 8, y - d * 3); ctx.closePath(); ctx.fill(); }
}
function pcrReact(kind, ra, now) {   // the crowd's pencil reaction (bottom left) + soft camera flashes along the bottom edge; draw-only, no random numbers
  const a = Math.min(1, ra * 4) * (1 - Math.max(0, ra - 0.75) / 0.25), x = 170, y = 470;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#3b3b3b'; ctx.fillStyle = '#3b3b3b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (kind === 'laugh') { ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) ctx.fillText('HA', x - 60 + i * 60, y - 20 * Math.sin(now / 90 + i * 2) - i * 14); }
  else if (kind === 'murmur') for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let k = 0; k <= 20; k++) { const px = x - 110 + k * 11, py = y - i * 22 + Math.sin(k * 0.9 + now / 120 + i) * 5; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
  else { ctx.beginPath(); for (let k = 0; k <= 14; k++) { const px = x - 90 + k * 13, py = y + (k % 2 ? -14 : 14) * Math.min(1, ra * 3); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
    ctx.save(); ctx.translate(x + 110, y - 30); ctx.rotate(0.6); ctx.fillStyle = '#e1a01b'; ctx.fillRect(-5, -30, 10, 50); ctx.fillStyle = '#3b3b3b'; ctx.beginPath(); ctx.moveTo(-5, 20); ctx.lineTo(5, 20); ctx.lineTo(0, 32); ctx.fill(); ctx.restore(); }
  ctx.restore();
  for (let i = 0; i < 5; i++) {   // flashes: one slot each, lit for a short beat, spots from a hash of the slot
    const ph = (now / 1000 * 1.7 + i * 0.37) % 1; if (ph > 0.18) continue;
    const fx = -PAD + ((Math.sin(i * 12.9898 + Math.floor(now / 588)) * 43758.5453) % 1 + 1) % 1 * (W + 2 * PAD), k = 1 - ph / 0.18;
    const g = ctx.createRadialGradient(fx, H, 0, fx, H, 140); g.addColorStop(0, `rgba(255,255,255,${0.55 * k * a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(fx - 140, H - 140, 280, 140);
  }
}
// --- player career: rival, retirement and the account's CAREER HALL OF FAME
function pcrRivalPick(team, pos) {   // one defender on a division rival: QB = their best defender, WR = their best corner
  const conf = NFL[team] && NFL[team].conf, ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== team && NFL[k].conf === conf), g = pos === 'WR' ? ['CB'] : ['CB', 'S', 'LB', 'DL'];
  let best = null, bk = null; for (const k of ks) for (const q of ROSTER[k]) if (g.includes(q.group) && (!best || q.stars > best.stars)) { best = q; bk = k; }
  return best ? { name: best.name, short: best.short, team: bk, g: 0, w: 0, yd: 0 } : null;
}
function pcrRivalGame(blue, red) {   // (pcrGameDone: a game against his team = the head-to-head)
  const R = pcr.rival; if (!R || MATCH.opp !== R.team) return;
  const me = pcrMe(), L = me && (PST[me.name] || { games: [] }).games.slice(-1)[0];
  R.g++; if (blue > red) R.w++; R.yd += L ? (L.py || 0) + (L.ry || 0) + (L.cy || 0) : 0;
}
function pcrLegacy() {   // the retired score: yards, touchdowns, ink, a STAR FACTOR, seasons, titles, MVPs
  const L = PCR.legacy, ink = Object.values(pcr.ink || {}).reduce((t, v) => t + v, 0);
  return Math.round(L.yd * (pcrTot('py') + pcrTot('ry') + pcrTot('cy')) + L.td * (pcrTot('pt') + pcrTot('rt') + pcrTot('ct')) + L.ink * ink + (pcr.xfDone ? L.xf : 0) + L.yr * ((LEAGUE.year || 1) - (pcr.yr0 || 1) + 1) + L.bowl * (pcr.bowls || 0) + L.mvp * (pcr.mvps || 0));
}
function pcrHofList() { try { return JSON.parse(localStorage.getItem(PCR.hofKey) || '[]') || []; } catch (e) { return []; } }
function pcrHofMerge(a, b) {   // cloud sync: the union by id, never an overwrite
  let A = [], B = []; try { A = JSON.parse(a || '[]') || []; } catch (e) {} try { B = JSON.parse(b || '[]') || []; } catch (e) {}
  const by = {}; for (const e of [...A, ...B]) if (e && e.id && !by[e.id]) by[e.id] = e;
  return JSON.stringify(Object.values(by).sort((x, y) => (x.t || 0) - (y.t || 0)));
}
function pcrRetire() {   // RETIRE (any offseason): the legacy score, a card in the account's hall when it clears the bar; the save stays, retired
  const me = pcrMe(); if (!me || pcr.retired) return;
  const lg = pcrLegacy(), e = { id: `${me.name}|${pcr.yr0}|${Date.now()}`, name: me.name, pos: pcr.pos, arch: pcrPos().arch[pcr.arch].name, team: season.team, yrs: (LEAGUE.year || 1) - (pcr.yr0 || 1) + 1, legacy: lg, face: me.face, hof: lg >= PCR.legacy.hof, t: Date.now() };
  pcr.retired = e;
  if (e.hof) { try { localStorage.setItem(PCR.hofKey, pcrHofMerge(localStorage.getItem(PCR.hofKey), JSON.stringify([e]))); } catch (x) {} pcrAch('carHof'); }
  const R = ROSTER[season.team]; R.splice(R.indexOf(me), 1); delete me.me; me.retired = true;
  autosaveSoon();
}
function pcrHofDraw() {   // the account's CAREER HALL OF FAME (and your retired card)
  uiModal(); paperBg();
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('CAREER HALL OF FAME', W / 2, 46, 900, 44, 40, 1);
  const L = pcrHofList();
  if (pcr && pcr.retired) { ctx.fillStyle = RES.gold; uiText(`${pcr.retired.name}: LEGACY ${pcr.retired.legacy}${pcr.retired.hof ? '  HALL OF FAME' : ''}`, W / 2, 92, 900, 28, 22, 1); }
  L.slice(-8).forEach((e, i) => { const x = 60 + (i % 4) * 295, y = 130 + Math.floor(i / 4) * 230; resPanel(x, y, 280, 210, [], RES.bright);
    drawAvatar(e.face, x + 140, y + 70, 50, { shirt: (NFL[e.team] && NFL[e.team].home[0]) || '#2a62b0' });
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(e.name.toUpperCase(), x + 140, y + 140, 260, 24, 20, 1);
    ctx.fillStyle = RES.dim; uiText(`${e.pos}  ${e.arch}`, x + 140, y + 166, 260, 20, 14, 1); uiText(`${e.yrs} YEARS  LEGACY ${e.legacy}`, x + 140, y + 188, 260, 20, 14, 1); });
  if (!L.length) { ctx.fillStyle = RES.dim; uiText('Nobody yet. Be the first.', W / 2, 360, 600, 30, 24, 1); }
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrHofClick(p) { if (inBtn(p, BACK_BTN)) results.screen = pcr ? 'pcrhome' : 'start'; }
// --- player career: achievements (cat 'car', 11's ACH_DEFS): only a Career's own live moments, never drills, sims or league tapes
const pcrAchOK = () => pcrOn() && !noCount() && !LG_SAND && !pracLive() && !simGame;
function pcrAch(id, v) { if (!pcrAchOK() && id !== 'carHof' && id !== 'carDraft') return; if (v != null) achSteps(id, v); else achGive(id); }

function pcrRetiredDraw() {   // a retired career's home: the legacy card and the hall
  uiModal(); paperBg();
  const e = pcr.retired;
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('RETIRED', W / 2, 60, 600, 50, 44, 1);
  drawAvatar(e.face, W / 2, 230, 90, { shirt: (NFL[e.team] && NFL[e.team].home[0]) || '#2a62b0' });
  uiText(e.name.toUpperCase(), W / 2, 360, 900, 40, 32, 1);
  ctx.fillStyle = RES.dim; uiText(`${e.pos}  ${e.arch}  ${e.yrs} YEARS`, W / 2, 400, 900, 26, 20, 1);
  ctx.fillStyle = e.hof ? RES.gold : RES.line; uiText(`LEGACY ${e.legacy}${e.hof ? '  HALL OF FAME' : ''}`, W / 2, 450, 900, 34, 28, 1);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  menuBtn(MENU_NEXT, 'THE HALL', IN_GAME_PAPER.green);
}

// --- player career: tours (once an account: pocketPasser.pcrTours)
function pcrTourAuto() {
  const id = results.screen === 'pcrnew' ? 'pcrNew' : 'pcrHome'; let T = {};
  try { T = JSON.parse(localStorage.getItem(PCR.tourKey) || '{}') || {}; } catch (e) {}
  if (T[id]) return false;
  T[id] = 1; try { localStorage.setItem(PCR.tourKey, JSON.stringify(T)); } catch (e) {}
  tourStart(id); return true;
}

const pcrBonus = sal => Math.max(1, Math.min(PCR.off.bonusMax, Math.round(sal * PCR.off.bonusK)));   // (a signing bonus in credits, by the deal's salary)
function pcrCut(me) {   // (a new season: buried on the chart with a low rating = released, then tryouts)
  const R = (ROSTER[season.team] || []).filter(q => q.group === me.group), at = R.indexOf(me), n = STARTERS[me.group] || 1;
  if (at < n + PCR.off.cutRank || me.stars > PCR.off.cutStars) return false;
  (pcr.news || (pcr.news = [])).push('THE TEAM RELEASED YOU'); pcrFaOffers(true); return true;
}

// --- player career: GEAR (your own gloves, tape, sleeves, tattoos, cleats, towel, visor, eye black; saved on your face, worn on the field)
// from NEW PLAYER (the form's face, before you exist on a roster) or the career home (your roster entry)
function pcrGearMan() { const F = pcrForm; return F ? { face: F.face, name: `${F.first} ${F.last}`, group: F.pos } : pcrMe(); }
function pcrGearOpen() { results.screen = 'pcrgear'; }
function pcrGearDraw() {
  const m = pcrGearMan(); if (!m || !m.face) { results.screen = pcrForm ? 'pcrnew' : 'start'; return; }
  uiModal(); paperBg();
  const G = gearOf(m), R = PCR.gear.rows;
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('GEAR', W / 2, 46, 600, 44, 40, 1);
  resPanel(60, 100, 440, 500, [], RES.bright);
  const kt = season && NFL[season.team] && pcrMe() === m ? season.team : MATCH.you;
  drawAvatar(m.face, 410, 180, 54, { shirt: NFL[kt] ? NFL[kt].home[0] : '#2a62b0' });   // (his own face beside the figure: the helmet hides it)
  pcrGearFig(m, kt);
  R.forEach(([key, label, names], i) => { const y = 127 + i * 56;
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(label, 560, y, 250, 30, 20, 1);
    menuBtn(PCR.gear.prev(i), '<', RES.bright, 22); menuBtn(PCR.gear.next(i), '>', RES.bright, 22);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(names[G[key]] || String(G[key]), 1020, y, 280, 30, 20, 1); });
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
// the gear page's figure: the in-game body in his team's home kit with every picked item on, large; baked once per gear / kit / dark mode (a still menu paints nothing)
const PCR_FIG = { c: null, key: '', box: { x: 70, y: 110, w: 300, h: 480 }, k: 3.5, oy: 430 };   // (k = the figure's scale: about 122 x 52 px at 1; oy = where his own origin goes)
function pcrGearFig(m, kt) {
  const g = gearFill(m, m.group), F = PCR_FIG, B = F.box, key = g + '|' + kt + '|' + darkOn();
  if (F.key !== key) { F.key = key; F.c = ctxBake(B.x, B.y, B.w, B.h, () => pcrFigPaint(m, kt, g)); fpsQuiet(); }
  ctx.drawImage(F.c, B.x, B.y, B.w, B.h);
}
function pcrFigPaint(m, kt, g) {
  const keep = Object.assign({}, TEAMS.off), F = PCR_FIG, B = F.box;
  Object.assign(TEAMS.off, makeKit(kt, 'home'));
  try {
    const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: m.look, gear: g });
    p.faceShow = p.face;
    ctx.save(); ctx.translate(B.x + B.w / 2, F.oy); ctx.scale(F.k, F.k); drawPlayer(p); ctx.restore();
  } finally { Object.assign(TEAMS.off, keep); }
}
function pcrGearClick(p) {
  const m = pcrGearMan();
  if (inBtn(p, BACK_BTN) || !m) { results.screen = pcrForm ? 'pcrnew' : 'pcrhome'; if (!pcrForm) autosaveSoon(); return; }
  const R = PCR.gear.rows, G = gearOf(m);
  for (let i = 0; i < R.length; i++) { const d = inBtn(p, PCR.gear.next(i)) ? 1 : inBtn(p, PCR.gear.prev(i)) ? -1 : 0; if (!d) continue; const n = R[i][2].length; gearSet(m, R[i][0], (G[R[i][0]] + d + n) % n); return; }
}
