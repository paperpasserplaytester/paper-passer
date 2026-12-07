// --- player career: tables
// CAREER mode: you are one drafted player (QB or WR; RB comes later), not the coach. The computer runs your team like any other.
// PCR = every tunable and table, pcr = the career's state (null = not in a Career; saved as the save's `pcr` block), pcrOn() = a Career game / week
// is the one on screen. Loaded after 00-16: nothing earlier touches PCR / pcr at load time, only inside functions.
// Every position difference comes from PCR.pos[pos]: arch (archetypes: base attribute weights summing to 5, `cap` = a low ceiling for one attribute,
// ht / wt = body offsets from the group's average, fit = what a team's scheme rewards, sig = signature perk id), goals, perks, ink, drills, trust tiers,
// chem (the REPS partner), depth (how many of the group play), snap (how your snaps come), age (decline start vs the group's), ev (events tag), rival.
// the Career's own button labels wear the franchise's button materials (10, BTN_LABEL_MAT: new keys only)
Object.assign(BTN_LABEL_MAT, { 'FACE': BM('idcard'), 'GEAR': BM('clipboard', 'btnJersey'), 'DRAFT NIGHT': BM('ticket', 'btnFootball'), 'PERKS': BM('foil', 'star'),
  'STANDINGS': BM('clipboard', 'btnPodium'), 'DRILL': BM('playbook', 'btnCone'), 'REPS': BM('card', 'btnFootball', 'go'), 'FILM': BM('card', 'btnFilm', 'go'), 'REST': BM('sticky'),
  'RETIRE': BM('card', null, 'danger'), 'DEMAND TRADE': BM('carbon', 'btnSwap'), 'TRANSFER': BM('carbon', 'btnSwap'), 'SIM IT': BM('dice', 'dice') });
// NEW PLAYER's own button looks, passed by button (the rect's `mat`), never by label: recruit cards, position buttons, the CUSTOM gear card
Object.assign(DOODLE, {
  btnPodium(ic) { const h = [0.7, 1.1, 0.45], x0 = [-0.32, -0.95, 0.32], c = ['#c99a1b', '#8d99a6', '#a8683a'];   // (a ranked podium: 1 in the middle, 2 left, 3 right)
    for (let i = 0; i < 3; i++) { const y = 0.85 - h[i] * (i === 0 ? 1.45 : 1); ddShape([[x0[i], y], [x0[i] + 0.63, y], [x0[i] + 0.63, 0.85], [x0[i], 0.85]], c[i]); }
    ddLine([[-0.12, -0.55], [0, -0.68], [0, -0.3]], '#3b3320', 0.08); ddLine([[-1, 0.85], [1, 0.85]], '#3b3320', 0.08); },
  btnGlove(ic) { const c = ic.c || '#3a7d44'; ddShape([[-0.55, 0.9], [-0.6, 0.1], [-0.95, -0.25], [-0.8, -0.4], [-0.45, -0.15], [-0.45, -0.85], [-0.25, -0.9], [-0.15, -0.3], [-0.05, -0.95], [0.15, -0.95], [0.2, -0.3], [0.35, -0.85], [0.55, -0.8], [0.5, -0.2], [0.7, -0.6], [0.88, -0.5], [0.6, 0.3], [0.5, 0.9]], c); ddLine([[-0.55, 0.62], [0.52, 0.62]], '#ffffff', 0.1); },
  btnCleat(ic) { const c = ic.c || '#2b2b2b'; ddShape([[-0.9, 0.35], [-0.85, -0.55], [-0.35, -0.6], [-0.25, -0.2], [0.55, 0], [0.92, 0.2], [0.9, 0.45], [-0.9, 0.45]], c); for (const x of [-0.7, -0.35, 0.1, 0.55]) ddShape([[x, 0.45], [x + 0.14, 0.45], [x + 0.07, 0.7]], '#9aa0a6'); ddLine([[-0.45, -0.3], [-0.1, 0]], '#ffffff', 0.08); ddLine([[-0.3, -0.38], [0.08, -0.1]], '#ffffff', 0.08); },
});
const pcrTape = (p, b) => { const n = 6, x0 = b.x, x1 = b.x + b.w, y0 = b.y + 8, y1 = b.y + b.h - 8; p.moveTo(x0 + 6, y0); p.lineTo(x1 - 6, y0); for (let i = 1; i <= n; i++) p.lineTo(x1 - (i % 2 ? 0 : 6), y0 + (y1 - y0) * i / n); p.lineTo(x0 + 6, y1); for (let i = 1; i < n; i++) p.lineTo(x0 + (i % 2 ? 0 : 6), y1 - (y1 - y0) * i / n); p.closePath(); };
const pcrSticker = (x, y, r) => { ctx.fillStyle = 'rgba(60,40,0,0.25)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 2, r, 0, 7); ctx.fill(); drawStar(x, y, r, '#ffffff', '#b08400', 1.3); drawStar(x, y, r * 0.55, '#ffd23f', '#b08400', 0.8); };
const pcrPosKind = (paper, edge, deco, live) => ({ hero: true, paper, icoLive: !!live, shape: bmTorn, body(b) { bmFill(bmTorn, b, paper, edge); deco(b); }, fx: live || undefined, snd: v => sndRec('flip', v, { ms: 420, fade: 120 }) });
Object.assign(BTN_KIND, {
  pcrFive: { hero: true, anim: true, paper: '#e9c64e', ink: '#5a3d00', ly: -12, shape: (p, b) => bmRR(p, b.x, b.y, b.w, b.h, 12),
    body(b) { BTN_KIND.foil.body(b); for (let i = 0; i < 5; i++) pcrSticker(b.x + b.w / 2 + (i - 2) * 26, b.y + b.h - 18, 9); },
    fx: BTN_KIND.foil.fx, snd: v => sndRec('card', v, { fade: 40 }) },
  pcrThree: { hero: true, paper: '#f2e6c9', ink: '#4a3a1a', ly: -12, lx: -0.1, shape: (p, b) => bmTicket(p, b, 0),
    body(b) { bmFill((p, q) => bmTicket(p, q, 0), b, '#f2e6c9', 'rgba(120,90,40,0.6)'); const px = bmTicketX(b);
      ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(120,90,40,0.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, b.y + 8); ctx.lineTo(px, b.y + b.h - 8); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.translate((px + b.x + b.w) / 2, b.y + b.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillStyle = 'rgba(120,90,40,0.75)'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ADMIT ONE', 0, 0); ctx.restore();
      for (let i = 0; i < 3; i++) drawStar(b.x + (px - b.x) / 2 + (i - 1) * 26, b.y + b.h - 18, 9, '#c0392b', '#7d1d16', 1.2); },
    snd: v => sndRec('card', v, { fade: 40 }) },
  pcrWalk: { hero: true, paper: '#eadcae', ink: '#1f3a8a', tilt: -0.03, shape: pcrTape,
    body(b) { bmFill(pcrTape, b, 'rgba(234,220,174,0.95)', 'rgba(140,115,60,0.5)'); ctx.save(); ctx.beginPath(); pcrTape(ctx, b); ctx.clip(); ctx.fillStyle = 'rgba(140,115,60,0.12)'; for (let x = b.x; x < b.x + b.w; x += 5) ctx.fillRect(x, b.y, 1, b.h); ctx.restore(); },
    face(b) { ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + 2); ctx.rotate(-0.04); ctx.fillStyle = '#1f3a8a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold 30px ${HAND_FONT}`; ctx.fillText(PCR.rec.walk.name, 0, 0, b.w - 30); ctx.restore(); },
    snd: v => sndRec('card', v, { fade: 40 }) },
  pcrQB: pcrPosKind('#f1e4c6', 'rgba(120,90,40,0.5)', b => { ctx.strokeStyle = 'rgba(139,74,31,0.25)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(b.x + b.w - 40, b.y + 16 + i * 12); ctx.lineTo(b.x + b.w - 12, b.y + 16 + i * 12); ctx.stroke(); } },
    (st, b, ic) => { if (!ic) return; const t = bmSec(st), sp = st.k * (1 - st.d);   // (the football spirals on hover)
      ctx.strokeStyle = 'rgba(139,74,31,0.45)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(ic.x, ic.y, ic.r * 1.25, t * 6 * sp, t * 6 * sp + 2.2); ctx.stroke();
      ctx.save(); ctx.translate(ic.x, ic.y); ctx.rotate(-0.45); ctx.scale(ic.r, ic.r * (1 - 0.3 * Math.abs(Math.sin(t * 12)) * sp)); DOODLE.btnFootball({ c: '#8b4a1f' }, 0); ctx.restore(); if (sp > 0.01) menuMoving = true; }),
  pcrWR: pcrPosKind('#e3eefb', 'rgba(60,90,140,0.5)', b => bmLines(b, b.x + 4, b.x + b.w - 4, b.y + 14, 11, 'rgba(80,140,210,0.3)')),
  pcrRB: pcrPosKind('#e4f2df', 'rgba(60,110,50,0.5)', b => { ctx.fillStyle = 'rgba(60,140,60,0.3)'; for (let x = b.x + 6; x < b.x + b.w - 6; x += 7) ctx.fillRect(x, b.y + b.h - 10 - (x % 3), 1.5, 6 + (x % 3)); }),
  pcrGear: { hero: true, anim: true, paper: '#fbfaf3', ink: '#5b6470', icoLive: true, shape: BTN_KIND.index.shape, body: BTN_KIND.index.body,
    fx(st, b, ic) { if (!ic) return; const k = ic.r / 25; ctx.save(); ctx.translate(ic.x, ic.y); ctx.rotate(bmSec(st) * 2.4 * st.k); ctx.scale(k, k); gearIcon({ x: -0.5, y: -1.5, w: 1, h: 1 }, '#6b7480'); ctx.restore(); if (st.k > 0.01) menuMoving = true; },
    snd: v => sndRec('eraser', v, { ms: 260, fade: 120 }) },
});
// a layout rect by index, made once and kept: menuBtn keeps a button's hover / press easing on its rect object, so a fresh object each frame never animates
function pcrRects(f) { const C = new Map(); return (i, n) => { const k = n == null ? i : i * 64 + n; let b = C.get(k); if (!b) C.set(k, b = f(i, n)); return b; }; }
const PCR = {
  rec: {   // recruit type: raw = starting attribute total (of 75), pts = potential (of 60), stock = draft stock 0-1, patience = x trust lost
    five: { name: 'FIVE-STAR', stars: 5, tip: 'Big talent and draft buzz, but coaches lose patience fast', raw: 43, pts: 48, stock: 0.95, patience: 1.4 },
    three: { name: 'THREE-STAR', stars: 3, tip: 'A steady start with room to grow either way', raw: 38, pts: 50, stock: 0.6, patience: 1 },
    walk: { name: 'WALK-ON', stars: 0, tip: 'Low start, big ceiling, and coaches give you time', raw: 33, pts: 55, stock: 0.25, patience: 0.8 },
  },
  recOrder: ['five', 'three', 'walk'],
  pos: {
    QB: { open: true, name: 'QUARTERBACK', chem: 'WR', depth: 1, snap: 'start', age: 3, ev: 'qb', rival: 'def', drills: ['pocket', 'twomin', 'redzone', 'hot', 'onrun'], perks: [], ink: {},
      // trust milestones (pcr.trust 0-100), each with its unlock note: hot routes / audibles allowed, to = timeouts, wave = Q turns a run call into a pass, call = you call your own plays, fourth = 4th down and the try are yours
      trust: [{ t: 0, aud: 0, hot: 0, n: 'Coach calls it all' }, { t: 25, aud: 0, hot: 1, n: 'One hot route a game' }, { t: 40, aud: 0, hot: 1, to: 1, n: 'Timeouts are yours' },
        { t: 50, aud: 1, hot: 1, to: 1, wave: 1, n: 'One audible. Q waves off a run' }, { t: 65, aud: 9, hot: 9, to: 1, wave: 1, n: 'Hot routes and audibles, any time' },
        { t: 80, aud: 9, hot: 9, to: 1, wave: 1, call: 1, n: 'Call your own plays' }, { t: 90, aud: 9, hot: 9, to: 1, wave: 1, call: 1, fourth: 1, n: 'Fourth down is your call' }],
      tw: { win: 4, loss: -2, goal: 2 },   // trust per win / loss / goal met (losses x the recruit's patience); a play's trust = its marks (PCR.gr)
      tk: ['pc', 'pt', 'pi', 'sq', 'fm'], toKeys: ['pi', 'fm'], inc: { key: 'py', n: 3000, cr: 3 },   // (inc = a deal's incentive: this season total pays cr credits)   // (your PST line's keys trust reads after each play; the turnovers that bench you)
      goals: ['catch', 'air', 'td'],   // GOAL_DEFS ids the QB's three goals a game come from
      arch: {
        pocket: { name: 'POCKET PASSER', w: { str: 0.9, spd: 0.7, acc: 1.35, pow: 1.0, awr: 1.05 }, cap: { spd: 8 }, ht: 1, wt: 4, fit: { pass: 1, form: 0.5 }, sig: 'qbTouch' },
        gun: { name: 'GUNSLINGER', w: { str: 1.0, spd: 0.85, acc: 0.95, pow: 1.35, awr: 0.85 }, cap: { awr: 9 }, ht: 1, wt: 8, fit: { pass: 1, form: 0 }, sig: 'qbDeep' },
        scram: { name: 'SCRAMBLER', w: { str: 0.9, spd: 1.4, acc: 0.85, pow: 0.95, awr: 0.9 }, cap: { acc: 10 }, ht: -1, wt: -10, fit: { pass: -1, form: -0.5 }, sig: 'qbRun' },
        gen: { name: 'FIELD GENERAL', w: { str: 0.85, spd: 0.8, acc: 1.05, pow: 0.9, awr: 1.4 }, cap: { pow: 9 }, ht: 0, wt: 0, fit: { pass: 0.5, form: 0.5 }, sig: 'qbRead' },
      } },
    WR: { open: true, name: 'RECEIVER', chem: 'QB', depth: 3, snap: 'form', age: -1, ev: 'wr', rival: 'CB', drills: ['release', 'contest', 'toetap'], perks: [], ink: {},
      // trust milestones: callFor = CALL FOR IT uses a game, to = timeouts, route = R changes your own route before the snap, target = once a drive CALL FOR IT is a sure look, fourth = 4th down and the try are yours
      trust: [{ t: 0, callFor: 1, n: 'One CALL FOR IT a game' }, { t: 35, callFor: 2, n: 'Two CALL FOR ITs a game' }, { t: 45, callFor: 2, to: 1, n: 'Timeouts are yours' },
        { t: 55, callFor: 3, to: 1, route: 1, n: 'Three calls. R changes your route' }, { t: 80, callFor: 4, to: 1, route: 1, target: 1, n: 'GET ME THE BALL once a drive' },
        { t: 90, callFor: 4, to: 1, route: 1, target: 1, fourth: 1, n: 'Fourth down is your call' }],
      tw: { win: 3, loss: -1.5, goal: 2 }, inc: { key: 'ry', n: 800, cr: 3 }, tk: ['rc', 'rt', 'dr', 'fm'], toKeys: ['dr', 'fm'], goals: ['wrRec', 'wrNoDrop', 'wr3rd'],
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
  draft: { picks: 224, spread: 24, need: 1, fit: 0.6, home: 0.35, tie: 0.8, age: 21 },   // (tie = how much need / fit / hometown add to a team's score of him on the board)
  // settings rows the coach owns in a Career (greyed, one note on a press)
  setLock: ['simDef', 'spd', 'deals', 'scouts', 'deadline'],
  // the NEW PLAYER page (laptop units)
  ui: {
    face: { x: 60, y: 296, w: 154, h: 48 }, gear: { x: 226, y: 296, w: 154, h: 48 }, first: { x: 60, y: 360, w: 320, h: 50 }, last: { x: 60, y: 418, w: 320, h: 50 },
    hand: [{ x: 60, y: 474, w: 152, h: 46 }, { x: 228, y: 474, w: 152, h: 46 }], homePrev: { x: 60, y: 552, w: 46, h: 46 }, homeNext: { x: 334, y: 552, w: 46, h: 46 }, homeY: { QB: 552, WR: 510 },   // (a WR has no LEFTY / RIGHTY: his hometown moves up)
    pos: pcrRects(i => ({ x: 440 + i * 166, y: 110, w: 154, h: 56, mat: BM(['pcrQB', 'pcrWR', 'pcrRB'][i], ['btnFootball', 'btnGlove', 'btnCleat'][i]) })),
    rec: pcrRects(i => ({ x: 440 + i * 272, y: 206, w: 222, h: 84, mat: BM(['pcrFive', 'pcrThree', 'pcrWalk'][i]) })), recQ: { x: 530, y: 175, w: 30, h: 30 },   // (one ? for the three recruits, right after RECRUIT)
    arch: pcrRects((i, n) => { const w = Math.floor((812 - (n - 1) * 10) / n); return { x: 440 + i * (w + 10), y: 330, w, h: 190 }; }),
    diffPrev: { x: 440, y: 560, w: 50, h: 50 }, diffNext: { x: 720, y: 560, w: 50, h: 50 }, custom: { x: 790, y: 560, w: 210, h: 50, mat: BM('pcrGear', 'btnGearLive') },
    card: { x: 340, y: 120, w: 600, h: 440 },
  },
  nameMax: 14,
  // the GEAR page (01's GEAR kinds through gearOf / gearSet; looks only): a row a kind, its names by value
  gear: { rows: [['glove', 'GLOVES', ['KIT', 'BARE', 'WHITE', 'BLACK', 'TWO-TONE', 'GOLD TRIM']], ['wrist', 'WRISTS', ['NONE', 'TAPE ONE', 'TAPE BOTH', 'BAND ONE', 'BAND BOTH', 'PLAYBOOK']],
      ['sleeve', 'SLEEVES', ['NONE', 'ONE', 'BOTH']], ['sleeveC', 'SLEEVE COLOUR', ['TEAM', 'BLACK', 'WHITE', 'TEAM 2']], ['tat', 'TATTOOS', ['NONE', 'FOREARM', 'UPPER ARM', 'BOTH']],
      ['cleat', 'CLEATS', ['KIT', 'WHITE', 'BLACK', 'HIGH-TOP SPATS']], ['towel', 'TOWEL', ['NO', 'YES']], ['visor', 'VISOR', ['NONE', 'CLEAR', 'SMOKE', 'TINTED']],
      ['eb', 'EYE BLACK', ['NONE', 'STRIPS', 'SMEARED', 'STICKER', 'TRIANGLES', 'ONE SIDE', 'PENCIL']],
      ['towelC', 'TOWEL COLOUR', ['WHITE', 'TEAM', 'TEAM 2']], ['patch', 'PATCH', ['NONE', 'CAPTAIN C']], ['chain', 'CHAIN', ['NONE', 'GOLD']], ['cleatH', 'CLEAT COLOUR', ['KIT', 'HOMETOWN']], ['sleeveT', 'SLEEVE MARKS', ['NONE', 'TALLIES']]],
    cats: [['HEAD', ['visor', 'eb']], ['ARMS', ['glove', 'wrist', 'sleeve', 'sleeveC', 'sleeveT', 'tat']], ['FEET', ['cleat', 'cleatH']], ['EXTRAS', ['towel', 'towelC', 'patch', 'chain']]] },   // (the GEAR tab's shelves)
  // the week: three practice slots (DRILL / REPS / FILM / REST). xp = XP a grade (x sitXp for a man who doesn't start), dep = depth-battle bar a grade,
  // film = awareness XP, rest = condition back, chem = chemistry a REPS (0-100). salary = credits a game by draft round. shop = credit prices.
  week: { slots: 3, xp: { bronze: 4, silver: 8, gold: 12 }, dep: { bronze: 0.06, silver: 0.12, gold: 0.2 }, sitXp: 1.5, film: 5, rest: 15, chem: 12, repsK: { bronze: 0.5, silver: 1, gold: 1.5 }, restTrust: 1, quietK: 0.35, depPlay: 0.08, depTrust: 0.002,
    salary: [4, 3, 2, 2, 1, 1, 1], shop: { trainer: 3, rehab: 2, film: 2 }, trainerK: 1.5, trainerG: 3, ssSway: { QB: 0.8, WR: 0.5, RB: 0.5 }, ssGood: 50, ssBad: 15, ssTrust: 2 },
  homeUi: { right: { x: 680, y: 90, w: 560, h: 440 }, slot: pcrRects(i => ({ x: 696 + i * 182, y: 274, w: 170, h: 50 })), prac: pcrRects(i => ({ x: 696 + i * 136, y: 338, w: 128, h: 48 })),
    links: pcrRects(i => ({ x: 141 + i * 223, y: 620, w: 211, h: 80, wrap: 2, mat: i === 2 ? BM('pcrTeam', 'btnJersey') : undefined })),   // (links: HOME_BACK / MENU_NEXT's row, even gaps; the settings gear = the franchise home's HOME_BTNS[0]; TEAM = its own locker-felt look)
    team: pcrRects(i => ({ x: 141 + 2 * 223, y: 620 - (i + 1) * 88, w: 211, h: 80 })),   // (TEAM's drop up, over the card: 0 = ROSTER, 1 = FRONT OFFICE) plus: pcrRects(j => ({ x: 600, y: 286 + j * 34, w: 30, h: 26 })),
    pop: { x: 290, y: 210, w: 700, h: 260 }, popCards: { x: 290, y: 30, w: 700, h: 660, cw: 270, ch: 248, gap: 40, cy: 130, bar: 22 },   // popCards = WHO STARTS? / POSITION BATTLE: the two men as player cards (cw x ch, cy below the top), each with his attribute bars under it (bar = px a row) cslot: pcrRects(i => ({ x: 696 + i * 106, y: 274, w: 98, h: 50 })), camp: pcrRects(i => ({ x: 696 + i * 90, y: 338, w: 84, h: 48 })),
    wish: pcrRects(i => ({ x: 816 + i * 82, y: 392, w: 76, h: 38 })), rehab: pcrRects(i => ({ x: 816 + i * 136, y: 392, w: 128, h: 38 })), shop4: pcrRects(i => ({ x: 696 + i * 136, y: 462, w: 128, h: 58, wrap: 2, mat: null })) },   // (shop4: plain paper, labels on two lines)
  // receiver game day: relWin = s after the snap E counts as the release (relK = release score it adds, early / late = -relK / 2), brkWin = s before a cut E sharpens it
  // (+brkAgi per agility / awareness point over 9), brkK = the cut keeps this share of its speed loss, callW = CALL FOR IT's weight in the QB's target score (callLowW = a call past the trust tier's count), sureW = the once-a-drive ask,
  // watch = game speed while you are off the field or only blocking
  wr: { relWin: 0.45, relK: 2, brkWin: 0.3, brkAgi: 0.02, brkK: 0.45, callW: 2.5, callLowW: 0.8, sureW: 6, chemW: 1.2, steerAim: 3, preWait: 6, relS: 0.9, relAcc: 1.6 },   // (relS = s after the snap a steered man accelerates at relAcc x WR_ACCEL, x REL.freeAccel unjammed: relStep's release)
  battle: { xp: 12, dep: 0.15, trust: 2, force: false },   // POSITION BATTLE: xp = your win's XP (a gold drill's), dep / trust = DEPTH BATTLE and trust a win adds (a loss takes), force = roll every week (probes)
  tut: { readS: 2.5, after: 1, slowS: 0.4 },   // key drive tutorial: readS = s a read-only lesson stays up, after = s from a passed lesson to the snap, slowS = s the slow motion eases in   // (chemW = full REPS chemistry with your QB in his target score; steerAim = yd ahead a held direction aims him; preWait = s the computer QB waits before the snap, SPACE = ready)
  chem: { spray: 0.25 },   // a QB's full chemistry with his receiver = this much less spray on throws to him
  focus: { rings: 'acc', pocket: 'awr', twomin: 'awr', routes: 'agi', gauntlet: 'bal', redzone: 'acc', hot: 'awr', onrun: 'spd', release: 'str', contest: 'ctc', toetap: 'awr', refund: 0.3 },   // a week's drill focuses an attribute: an upgrade spent on it gives back this share of an upgrade's XP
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
  perkSlots: [3, 4, 5], perkCost: [1, 2, 3], xfCost: 3,   // (xfCost = waiting upgrades a STAR FACTOR costs on the PERKS tab)
  // the UPGRADE screen's shop (credits): gear = a row's price (option 0 is free), celeb = [id, price] by event group (td / first / big), iconic = [id, price, pos];
  // price null = a Career sticker's reward (11's ACH_DEFS reward), never for sale. starter = what every new player has equipped; eqMax = celebrations equipped a group
  shop: { gear: { glove: 4, wrist: 3, sleeve: 3, sleeveC: 2, tat: 6, cleat: 4, towel: 2, visor: 5, eb: 2, towelC: 3, patch: 6, chain: 6, cleatH: 5, sleeveT: 4 },
    celeb: { td: [['flexDouble', 4], ['flexOne', 4], ['topSpin', 6], ['dnRobot', 6], ['dnRunningMan', 6], ['headstand', 8], ['dnWorm', 8], ['backflip', 10], ['pcBallSpin', null], ['pcCapTip', null], ['pcMicDrop', null], ['pcToldYou', null], ['pcAirplane', null], ['pcWaveBye', null], ['pcSuitcase', null], ['pcKissRing', null]],
      first: [['flexOne', 4], ['armWindmill', 5], ['fdFin', 5], ['fdPointChains', 6], ['fdStareDown', 6], ['fdMoveChains', 7], ['fdSpinPoint', 8]],
      big: [['chestPound', 4], ['helmetTap', 4], ['catchSignal', 5], ['stickyHands', 5], ['scream', 5], ['shoulderDust', 6], ['tnByeWave', 7], ['tnTooSmall', 8]] },
    iconic: [['icoJuke', 15], ['icoSpin', 18], ['icoStiff', 20], ['icoTruck', 25], ['pcCold', null], ['pcPalm', null, 'WR'], ['pcFollow', null, 'QB']],
    starter: { td: ['spike', 'fistPump', 'fdSkyPoint'], first: ['spike', 'fistPump', 'firstDownPoint'], big: ['spike', 'fistPump', 'fdSkyPoint'] }, eqMax: 4, jacket: '#d4a017' },
  ach: { iceSecs: 120, century: { WR: ['ry', 100], QB: ['py', 300] }, thousand: { WR: ['ry', 1000], QB: ['py', 4000] }, hands: 10, deepYd: 20, job: 3, film: 10, lifer: 5, teams: 3, rival: 3 },   // (Career stickers' bars)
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
    fa: [3, 5], bonusK: 0.8, bonusMax: 6, cutRank: 3, cutStars: 2, move: { keep: 0.5, base: 20, wish: 0.25 }, demand: { t: 15, f: 0.02, weeks: [2, 3], w: { stars: 0.2, depth: 0.15, years: 0.15, rec: 0.15, trust: 0.2, gpa: 0.15 }, escLev: 0.15, shop: 0.35, shopLev: 0.35, counter: 0.3, go: 0.25, goNo: 0.05, goLev: 0.3, escGo: 0.25, escFull: 2, keep: 0.7, extYrs: 1, wishP: 0.75, pubF: 0.02, pubChem: 0.3, holdEsc: 1.5, holdT: 6 }, cpuTrade: 0.006, camp: { weeks: 5, xp: 10, chem: 20, energy: 15 }, wish: { max: 3, odds: 0.8 } },   // (move.wish = more trust kept on a wish-list team; demand: weeks = settled by, w = leverage weights, odds a week: shop / counter answer, go = a trade (goNo after a NO), escalations esc*, keep = a counter's promise kept)
  // college prologue: stock moves (stay = safe bump, transfer = a swing, a key drive: big / quiet / rough by a roll on your best attribute), slide = first-year XP
  // when you go a round or more later than expected, tryouts = offers to an undrafted player; rival = his head-to-head; legacy = the retired score's weights, hof = the bar for the hall
  college: { boost: 1.18, stay: 0.03, transfer: 0.09, big: 0.06, quiet: 0.01, rough: -0.05, sim: 0.01, games: 4, slide: 1.25, tryouts: 3, asks: 2, sit: [{ q: 4, secs: 150, us: 14, them: 17, yd: 30 }, { q: 2, secs: 95, us: 7, them: 7, yd: 45 }, { q: 4, secs: 70, us: 21, them: 24, yd: 22 }, { q: 4, secs: 45, us: 10, them: 13, yd: 52 }], react: 2.4, bubble: 0.6 },   // asks = podium questions a career (drawn from PCR_COLLEGE.ask); sit = each key drive's situation (quarter, clock s, score, own yard line); react = s of the answer's lean / doodle / flashes; bubble = s the question takes to rise
  legacy: { yd: 0.01, td: 1.5, ink: 6, xf: 10, yr: 3, bowl: 25, mvp: 30, hof: 120 }, hofKey: 'pocketPasser.careerHof', tourKey: 'pocketPasser.pcrTours',
  // the run art (pcrRunArtDraw): every = s between rebuilds before the snap, past = yd past the line the carrier's arrow ends, slot = yd from the middle a
  // receiver cracks inside, press = yd short of his man a line stops, bar = T half-width (px), w / wMine / wRun = line widths, head = arrowhead, hop = a climb's arc, ring = his target's ring
  cam: { ahead: 2.5 },   // the camera (pcrCamMan): yd of room kept in front of a non-QB Career player
  art: { every: 0.2, past: 4, slot: 12, press: 0.8, bar: 18, w: 4, wMine: 6, wRun: 9, head: 26, hop: 30, ring: 30, range: 9 },   // (range = yd a live block line looks for a free defender)
  game: { sayS: 1.5, walkK: 0.35, walkYd: 4, benchT: 20, startT: 70, benchGap: 4, benchTO: 3, trust0: 40, goalXp: 4, goalLv: [1, 3], hl: '#ffd94a', card: { x: 24, y: 560, w: 330, h: 74 }, noteWrapK: 24 },   // hl = your own route and ring before the snap; benchTO = turnovers in a game that sit you a series; card = the call card (laptop units)
  // the CAREER grade (pcrGr*): marks = [subject, size (+ plus, - minus)] per position (RB: the Career back comes later); kind = 'ob' did your job / 'pr' production;
  // mixLo / mixHi = the 'pr' share of the mix at trust 0 / 100 (eased); trustK = trust per weighted mark; a grade = base + span x plusses / (all marks + prior), letters at cut;
  // openYd / covYd = open / covered (yd to the nearest defender); route: within routeYd of the route's first point = run right, still past routeBad once he had the time
  // (its yd / routeV s + routeSlack) = wrong; blkS = s on blocks for an effective one, blkMinS = a run play this long with no block = missed; sackS = a sack after this long = a bad one;
  // audYd = yards for an audible / hot route that worked; keys = the PST keys the marks read; expect = the grade the coach wants from a starter / a backup (curveK trust a point
  // off it at the whistle); styles = the head coach's strictness (minus marks x, expected grade +), lean = his hidden subject x leanK; mid = an average grade: the season average
  // moves the depth gap (depthK points a grade point), the deal's top offer (dealK share) and the award score (awardK)
  gr: { mixLo: 0.25, mixHi: 0.75, trustK: 1.2, base: 60, span: 40, prior: 2, openYd: 2.5, covYd: 1.2, routeYd: 1.5, routeBad: 3, routeV: 6, routeSlack: 0.6, blkS: 0.6, blkMinS: 1.2,
    sackS: 3, audYd: 5, expect: [70, 60], curveK: 0.12, mid: 70, depthK: 0.1, dealK: 1, awardK: 0.04, leanK: 1.3,
    kind: { ROUTES: 'ob', BLOCKING: 'ob', HANDS: 'pr', HEAD: 'pr', READS: 'ob', POCKET: 'ob', ACCURACY: 'pr', COMMAND: 'pr' },
    keys: { QB: ['pc', 'pt', 'pi', 'sq', 'fm', 'py', 'cy', 'ct'], WR: ['rc', 'rt', 'dr', 'fm'] },
    marks: {
      QB: { open: ['READS', 1], cov: ['READS', -1.25], clean: ['POCKET', 0.5], sackBad: ['POCKET', -1.5], scramble: ['POCKET', -1], comp: ['ACCURACY', 1], td: ['ACCURACY', 1.5], pick: ['ACCURACY', -3],
        fum: ['COMMAND', -2], cmd: ['COMMAND', 1] },
      WR: { route: ['ROUTES', 1], routeBad: ['ROUTES', -1], blkOk: ['BLOCKING', 1], blkWrong: ['BLOCKING', -0.75], blkMiss: ['BLOCKING', -1.5], blkEff: ['BLOCKING', 0.75], pancake: ['BLOCKING', 1.5],
        multi: ['BLOCKING', 1], cfOpen: ['HEAD', 0.75], cfCov: ['HEAD', -1], cfFall: ['HEAD', -1], catch: ['HANDS', 1], td: ['HANDS', 1.5], drop: ['HANDS', -2], fum: ['HANDS', -2] },
      RB: null },
    cut: [[93, 'A+'], [87, 'A'], [82, 'A-'], [77, 'B+'], [72, 'B'], [67, 'B-'], [62, 'C+'], [57, 'C'], [52, 'C-'], [47, 'D+'], [42, 'D'], [37, 'D-']],
    styles: [{ n: 'STRICT', minus: 1.4, ex: 8 }, { n: 'TOUGH', minus: 1.2, ex: 4 }, { n: 'FAIR', minus: 1, ex: 0 }, { n: 'EASYGOING', minus: 0.85, ex: -4 }, { n: 'LENIENT', minus: 0.7, ex: -8 }],
    leans: ['blk', 'big', 'book'], lean: { blk: { QB: 'POCKET', WR: 'BLOCKING' }, big: { QB: 'ACCURACY', WR: 'HANDS' }, book: { QB: 'READS', WR: 'ROUTES' } } },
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
  pcr.own = { gear: [], celeb: [], iconic: [] }; pcr.ico = [];   // (a new player owns nothing: plain gear, the starter celebrations)
  career.tutOff = true; career.unlockAll = true; career.ftSkip = true; career.setupDone = true; LEAGUE.ft = null; LEAGUE.unl = null;
  pcrForm = null; KB_T = null;
  results.screen = 'pcrdraft'; menuSnd('approve', 0.8);   // (the pick card lands)
  pcrAch('carDraft'); if (!d.undrafted && d.pick > 0 && d.pick <= 10) pcrAch('carTopTen'); if (F.pressOK) pcrAch('carPress');
  if (curSlot !== null) saveToSlot(curSlot, true); else autoAssignSlot();   // (the prologue's slot: the Career keeps it)
  if (curSlot === null) { slotUI = { mode: 'save', scroll: 0, confirm: null }; note('SLOTS FULL: PICK ONE TO SAVE YOUR CAREER'); }
}
const pcrSaveOf = () => JSON.parse(JSON.stringify(pcr));
function pcrLoad(d) { pcr = d && d.pcr ? JSON.parse(JSON.stringify(d.pcr)) : null; }
// the prologue (RECRUIT to the draft pick) is saved from the moment the player is made: the form, its college step, stock, trust, answers, school, ROOKIE / VETERAN
const pcrProSaveOf = () => JSON.parse(JSON.stringify(Object.assign({}, pcrForm, { focus: null, pathAsk: false })));
function pcrProLoad(d) { pcrForm = d && d.pcrPro && !d.pcr ? JSON.parse(JSON.stringify(d.pcrPro)) : null; if (pcrForm && pcrForm.col) pcrForm.col.qt = 0; }
const pcrProSchool = P => { try { return String(pcrSchool(P.col.school).city || '').toUpperCase(); } catch (e) { return ''; } };

// --- player career: NEW PLAYER page
let pcrForm = null;   // { pos, arch, rec, first, last, face, hand, home, focus } while NEW PLAYER is open
function pcrOpenNew() {
  slotUI = null; settingsOpen = false; pcr = null;
  const teams = Object.keys(NFL);
  pcrForm = { pos: 'QB', arch: 'pocket', rec: 'three', first: pick(NAME_FIRST), last: pick(NAME_LAST), face: pcrPlain(makeFace(Math.random)), hand: 'R', home: pick(teams), focus: null, lg: null };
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
  uiModal(); deskBg();   // (the wood desk, PAD-wide; the form's blocks are torn sheets on it)
  ctx.fillStyle = '#fff4dc'; ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NEW PLAYER', W / 2, 46);
  resPanel(40, 84, 360, 524, [], RES.bright);
  resPanel(420, 84, 840, 216, [], RES.bright); resPanel(420, 304, 840, 226, [], RES.bright); resPanel(420, 534, 600, 80, [], RES.bright);
  const hy = U.homeY[F.pos] || U.homeY.QB; U.homePrev.y = U.homeNext.y = hy;
  drawAvatar(F.face, 220, 196, 92, { shirt: '#2a62b0', num: '' });
  menuBtn(U.face, 'FACE', RES.bright, 22); menuBtn(U.gear, 'GEAR', RES.bright, 22);
  menuBtn(U.first, F.first + (F.focus === 'first' ? '_' : ''), F.focus === 'first' ? '#fff3a0' : RES.bright, 22);
  menuBtn(U.last, F.last + (F.focus === 'last' ? '_' : ''), F.focus === 'last' ? '#fff3a0' : RES.bright, 22);
  if (F.pos === 'QB') { menuBtn(U.hand[0], 'LEFTY', F.hand === 'L' ? SEL : RES.bright, 20); menuBtn(U.hand[1], 'RIGHTY', F.hand === 'R' ? SEL : RES.bright, 20); }
  pcrLabel('HOMETOWN', 60, hy - 20);
  menuBtn(U.homePrev, '<', RES.bright, 24); menuBtn(U.homeNext, '>', RES.bright, 24);
  drawLogo(F.home, 150, hy + 23, 34);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiWrap(NFL[F.home] ? String(NFL[F.home].city).toUpperCase() : F.home, 176, hy + 23, 150, 42, 20, 2);
  pcrLabel('POSITION', 440, 96);
  PCR.posOrder.forEach((k, i) => { const b = U.pos(i); menuBtn(b, k, RES.bright, 24); if (F.pos === k) pcrPicked(b, i); });   // (RB is drawn live but picks nothing yet)
  pcrLabel('RECRUIT', 440, 190); drawHelpIcon(U.recQ);
  PCR.recOrder.forEach((k, i) => { const b = U.rec(i); menuBtn(b, k === 'walk' ? '' : PCR.rec[k].name, RES.bright, 24); if (F.rec === k) pcrPicked(b, i + 3); });
  pcrLabel('ARCHETYPE', 440, 314);
  const A = Object.keys(pcrPosOf(F).arch), attrs = ATTRS[F.pos];
  A.forEach((k, i) => { const a = pcrPosOf(F).arch[k], b = U.arch(i, A.length), v = pcrAttrs(F.pos, k, F.rec); menuBtn(b, '', F.arch === k ? '#fff3a0' : RES.bright, 18, q => {
    ctx.fillStyle = q.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(a.name, q.x + q.w / 2, q.y + 24, q.w - 12, 38, 18, 2);
    attrs.forEach((t, j) => { const y = q.y + 58 + j * 25, x0 = q.x + 56, bw = q.w - 68;
      ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(t.toUpperCase(), q.x + 10, y + 7, 42, 18, 14, 1);
      pencilBar(x0, y, bw, 14, v.at[t] / 15, a.cap[t] ? 'red' : 'blue', 5, i * 7 + j);   // (coloured pencil; the weak attribute in red)
      const ox = x0 + bw * v.o[t] / 15; ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ox, y - 3); ctx.lineTo(ox, y + 17); ctx.stroke(); }); }); });
  pcrLabel('DIFFICULTY', 440, 546);
  menuBtn(U.diffPrev, '<', RES.bright, 24); menuBtn(U.diffNext, '>', RES.bright, 24);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(DIFF_SHOW[pcrDiffName()] || pcrDiffName(), (U.diffPrev.x + U.diffPrev.w + U.diffNext.x) / 2, 585, 220, 40, 26, 1);
  menuBtn(U.custom, 'CUSTOM', RES.bright, 20);
  if (wsLeagues().length) { const L = wsLeagues().find(l => l.id === F.lg); if (!L) F.lg = null; menuBtn(WS_LG_ROW.full, `LEAGUE:
${L ? String(L.name || 'CUSTOM').toUpperCase().slice(0, 14) : 'DEFAULT'}`, RES.bright, 18); }   // (the workshop's leagues: DEFAULT -> each one)
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  menuBtn(MENU_NEXT, 'CONTINUE', IN_GAME_PAPER.green);
  if (F.pathAsk) { uiModal(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); ftPathDraw(); }   // (the franchise's ROOKIE / VETERAN card: ROOKIE = the tutorial key drive again)
}
const pcrPosOf = F => PCR.pos[F.pos];
const pcrPicked = (b, n) => penOutline(b.x - 7, b.y - 7, b.w + 14, b.h + 14, n * 11 + 5, '#2f5fa8', 3.5);   // (the picked card: a blue pencil box around it)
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
  if (F.pathAsk) { if (inBtn(p, QC_PATH.rook) || inBtn(p, QC_PATH.vet)) { F.path = inBtn(p, QC_PATH.rook) ? 'rookie' : 'vet'; F.pathAsk = false; pcrCollegeOpen(); } else if (!inBtn(p, QC.card)) F.pathAsk = false; return; }
  if (inBtn(p, U.first)) { pcrFocus('first'); return; }
  if (inBtn(p, U.last)) { pcrFocus('last'); return; }
  pcrFocus(null);
  if (inBtn(p, BACK_BTN)) { pcrForm = null; results.screen = 'start'; return; }
  if (inBtn(p, U.gear)) { pcrGearOpen(); return; }
  if (inBtn(p, U.face)) { coachOpen('pcrnew', null, { face: F.face, done: f => { if (pcrForm) pcrForm.face = pcrGearKeep(f, pcrForm.face); } }); return; }
  if (F.pos === 'QB') for (let i = 0; i < 2; i++) if (inBtn(p, U.hand[i])) { F.hand = i ? 'R' : 'L'; return; }
  const teams = Object.keys(NFL);
  if (inBtn(p, U.homePrev) || inBtn(p, U.homeNext)) { btnSndAs('tap'); const i = teams.indexOf(F.home); F.home = teams[(i + (inBtn(p, U.homeNext) ? 1 : -1) + teams.length) % teams.length]; return; }
  for (let i = 0; i < PCR.posOrder.length; i++) { const k = PCR.posOrder[i]; if (PCR.pos[k].open && inBtn(p, U.pos(i)) && F.pos !== k) { F.pos = k; F.arch = Object.keys(PCR.pos[k].arch)[0]; return; } }
  if (inBtn(p, U.recQ)) { offPopShow({ title: 'RECRUITS', lines: PCR.recOrder.flatMap(k => [`${PCR.rec[k].name}  ${'★'.repeat(PCR.rec[k].stars)}`, PCR.rec[k].tip]) }); return; }
  for (let i = 0; i < PCR.recOrder.length; i++) if (inBtn(p, U.rec(i))) { F.rec = PCR.recOrder[i]; return; }
  const A = Object.keys(pcrPosOf(F).arch);
  for (let i = 0; i < A.length; i++) if (inBtn(p, U.arch(i, A.length))) { btnSndAs('card'); F.arch = A[i]; return; }
  if (inBtn(p, U.diffPrev)) { btnSndAs('tap'); pcrDiffStep(-1); return; }
  if (inBtn(p, U.diffNext)) { btnSndAs('tap'); pcrDiffStep(1); return; }
  if (inBtn(p, U.custom)) { settingsOpen = true; diffUI = { scroll: 0, sel: 0, car: true }; return; }
  if (wsLeagues().length && inBtn(p, WS_LG_ROW.full)) { const L = wsLeagues(), i = L.findIndex(l => l.id === F.lg); F.lg = i + 1 < L.length ? L[i + 1].id : null; return; }
  if (inBtn(p, MENU_NEXT)) { if (pcrTutDone(F.pos)) F.pathAsk = true; else { F.path = 'rookie'; pcrCollegeOpen(); } }   // (this position's tutorial finished before: ROOKIE / VETERAN, else the tutorial is forced)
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
function pcrCard(x, y, w, h, xp = true) {   // your card: face, name, position, archetype, team, stars, attributes (+ the XP line unless xp is false: the home has UPGRADE)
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
  if (xp === 'bar') {   // (the home's card: XP as one more pencil bar under the attributes)
    const yy = y + 196 + ATTRS[me.group].length * 34 + 8, x0 = x + 200, bw = w - 240, c = upgCost(me), rdy = me.upg > 0;
    ctx.fillStyle = rdy ? '#2e8b57' : RES.dim; ctx.textAlign = 'left'; uiWrap(rdy ? `${me.upg} UPGRADE${me.upg > 1 ? 'S' : ''} READY` : `XP ${Math.floor(me.xp || 0)} / ${Math.ceil(c)}`, x + 24, yy + 9, 170, 34, 16, 2);
    pencilBar(x0, yy, bw, 18, rdy ? 1 : Math.max(0, Math.min(1, (me.xp || 0) / c)), rdy ? 'green' : 'yellow', 15, 11);
    return;
  }
  if (!xp) return;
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
const PCR_PRAC = ['DRILL', 'REPS', 'FILM', 'REST'], PCR_LINKS = ['STANDINGS', 'STATS', 'TEAM', 'UPGRADE'], PCR_TEAM = ['ROSTER', 'FRONT OFFICE'];   // (the Hall of Fame is on the roster screen)
let pcrTeamMenu = false;   // TEAM's drop up (like QUICK PLAY's): ROSTER / FRONT OFFICE
Object.assign(BTN_KIND, {
  pcrTeam: { hero: true, paper: '#1f5a3a', ink: '#f4f8ff', lx: -0.1, shape: (p, b) => p.rect(b.x, b.y, b.w, b.h),   // (locker-room felt with white stitching)
    body(b) { bmFill((p, q) => p.rect(q.x, q.y, q.w, q.h), b, '#1f5a3a', 'rgba(8,36,20,0.75)');
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = b.x + 5; x < b.x + b.w; x += 7) { ctx.moveTo(x + ddRand(), b.y + 2); ctx.lineTo(x - 3 + ddRand(), b.y + b.h - 2); } ctx.stroke();
      ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.strokeRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10); ctx.setLineDash([]); },
    snd: v => sndRec('tap', v) },
});
let pcrPop = null;   // a small card over the home: { k: 'drill' } PLAY / SIM, { k: 'ss', a, b } the coach's sit / start question, { k: 'drift', arch }
const pcrPopText = () => { const P = pcrPop, d = pcr.deal;
  if (P.k === 'ev') return [P.e.title, P.e.line];
  if (P.k === 'deal') return d ? [`OFFER: $${d.sal}M FOR ${d.yrs} YEAR${d.yrs > 1 ? 'S' : ''}${d.ntc ? ', NO-TRADE' : ''}  +${d.bonus || 0}¤`, `PATIENCE ${'●'.repeat(Math.max(0, d.pat))}${d.agent ? `   THEIR MAX $${d.max}M` : ''}`] : ['', ''];
  if (P.k === 'fa') return P.tryout ? ['YOU WERE CUT', 'Pick a tryout'] : ['FREE AGENCY', 'Pick your next team'];
  if (P.k === 'todo') return ['BEFORE YOU CONTINUE', 'Finish these first'];
  if (P.k === 'demand') return ['DEMAND A TRADE?', 'Why do you want out?'];
  if (P.k === 'td') return pcrTdText();
  if (P.k === 'retire') return ['RETIRE?', `Your legacy so far: ${pcrLegacy()}`];
  if (P.k === 'reps') return ['REPS', 'Five balls with your partner'];
  if (P.k === 'rest') return ['REST', 'What should today heal?'];
  if (P.k === 'bat') { const o = pcrBatFoe(), me = pcrMe(); return ['POSITION BATTLE', `${me ? me.short : 'YOU'} vs ${o ? o.short : '?'}`]; }
  return P.k === 'drill' ? ['DRILL', 'Play it for a better grade'] : P.k === 'ss' ? ['WHO STARTS?', 'Coach wants your opinion'] : P.k === 'drift' ? [`PLAYING LIKE A ${pcrPos().arch[P.arch].name}`, 'Switch: a ceiling point moves'] : ['', '']; };
const pcrPopLabels = () => { const P = pcrPop;
  if (P.k === 'ev') return P.e.ch.map(c => c[0]);
  if (P.k === 'deal') return ['SIGN', 'MORE MONEY', 'NO-TRADE', 'FREE AGENCY', `AGENT ${PCR.off.deal.agent}¤`];
  if (P.k === 'todo') return P.L.map(t => t[0]).concat(['OK']);
  if (P.k === 'demand') return ['PLAYING TIME', 'WANT TO WIN', 'MONEY', 'GO HOME', 'NEVER MIND'];
  if (P.k === 'td') return pcrTdLabels();
  if (P.k === 'retire') return ['HANG THEM UP', 'KEEP PLAYING'];
  if (P.k === 'fa') return P.offers.map(o => `${NFL[o.team] ? NFL[o.team].abbr || o.team : o.team} ${o.role}\n$${o.sal}M x${o.yrs}`);
  if (P.k === 'reps') return ['PLAY', 'SIM  BRONZE'];
  if (P.k === 'rest') return ['CONDITION', 'HEAL', 'QUIET DAY'];
  if (P.k === 'bat') return ['PLAY', 'SIM'];
  return P.k === 'drill' ? ['PLAY', 'SIM  BRONZE'] : P.k === 'ss' ? [P.a.short, P.b.short] : P.k === 'drift' ? ['SWITCH', 'STAY'] : []; };
const PCR_POPB = [0, 1, 2, 3, 4].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
const pcrPopCards = () => !!pcrPop && (pcrPop.k === 'ss' || pcrPop.k === 'bat');   // (the popup shows two player cards)
const pcrPopRect = () => pcrPopCards() ? PCR.homeUi.popCards : PCR.homeUi.pop;
const PCR_POPC = [0, 1].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
function pcrPopCard(i) { const P = PCR.homeUi.popCards, b = PCR_POPC[i]; b.w = P.cw; b.h = P.ch; b.x = P.x + P.w / 2 + (i ? P.gap / 2 : -P.gap / 2 - P.cw); b.y = P.y + P.cy; return b; }   // (card i of the two)
const pcrPopMen = () => pcrPop.k === 'ss' ? [pcrPop.a, pcrPop.b] : [pcrMe(), pcrBatFoe()];
function pcrSeasonLine(p) {   // his season so far in a few numbers (this year's PST / LPST lines)
  if (!p) return '';
  const yr = LEAGUE.year, gs = pstGames(p.name).filter(g => g.yr === yr && !g.gp), t = gs.length ? pstSum(gs) : null;
  if (!t) return 'NO GAMES YET';
  return p.group === 'QB' ? `${t.pc}/${t.pa} ${t.py} YD ${t.pt} TD` : p.group === 'RB' ? `${t.ca} CAR ${t.cy} YD ${t.ct} TD` : `${t.rc} REC ${t.ry} YD ${t.rt} TD`;
}
function pcrPopBars(p, b) {   // (under a WHO STARTS? / BATTLE card) his attributes as the franchise card's pencil bars
  const A = ATTRS[p.group] || [], rh = PCR.homeUi.popCards.bar;
  for (let j = 0; j < A.length; j++) { const t = A[j], yy = b.y + b.h + 12 + j * rh;
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(ATTR_NAME[t] || t, b.x, yy + 7, 120, rh - 4, 13, 1);
    pencilBar(b.x + 124, yy, b.w - 124, 14, (p.raw ? p.raw[t] : 0) / 15, 'blue', 12, 3 + j); }
}
function pcrPopBtn(i, n) { if (pcrPop && pcrPop.k === 'ss') return pcrPopCard(i); const P = pcrPopRect(), gap = 14, w = (P.w - 40 - (n - 1) * gap) / n, b = PCR_POPB[i]; b.x = P.x + 20 + i * (w + gap); b.y = P.y + P.h - 84; b.w = w; b.h = 64; return b; }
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
  if (pcr.dep >= 1 && a) { const i = R.indexOf(a), j = R.indexOf(me); R[i] = me; R[j] = a; pcr.dep = 0; showTopCallout(`YOU PASS ${a.short}`); pcrCount('carJob', PCR.ach.job); }
  else if (pcr.dep <= -1) { const j = R.indexOf(me); let k = j + 1; while (k < R.length && R[k].group !== me.group) k++; if (k < R.length) { const b = R[k]; R[k] = me; R[j] = b; showTopCallout(`${b.short} PASSES YOU`); } pcr.dep = 0; }
}
function pcrXp(xp) {   // XP is yours alone: the trainer and a man who sits get more
  const me = pcrMe(); if (!me) return;
  const st = startersOf(season.team).has(me), W = PCR.week;
  upgGain(me, xp * (st ? 1 : W.sitXp) * (pcr.trainer > 0 ? W.trainerK : 1) * (pcr.slide && LEAGUE.year === pcr.yr0 ? PCR.college.slide : 1));
}
function pcrSlot(kind, grade) {   // one practice slot spent
  const W = pcrWk(), me = pcrMe(), P = PCR.week; if (W.slots.length >= P.slots || !me) return;
  if (kind === 'film' && grade >= 3) pcrCount('carFilm', PCR.ach.film);   // (FILM JUNKIE: every look read right)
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
function pcrPartner() {   // your REPS man: QB = your first receiver, WR = your starting QB
  const c = pcrPos().chem, R = ROSTER[season.team] || [], me = pcrMe();
  return R.find(q => q !== me && q.group === c && !isOut(q)) || null;
}
const PCR_DRILL_SLOT = { QB: 'rings', WR: 'routes', RB: 'gauntlet' };
function pcrDrill(kind) {   // PLAY a drill of your position (kind 'reps': your position's passing drill, graded for chemistry): the practice drill runner, isolated (pracLive), graded by its own score
  pcr.drillKind = kind || 'drill';
  if (kind === 'reps') { const d = PRAC_DRILLS.find(x => x.id === PCR_DRILL_SLOT[pcr.pos]); pcr.drillId = null; pracDrillBegin('off', 'quick', [d], null, true); return; }
  const ids = pcrPos().drills.filter(id => id !== PCR_DRILL_SLOT[pcr.pos]), id = ids[Math.floor(Math.random() * ids.length)], d = PRAC_DRILLS.find(x => x.id === id);   // (a position skill: never the REPS drill; one roll, outside the search)
  if (!d) { pcr.drillKind = null; return; }
  pcr.drillId = d.id; pracDrillBegin('off', 'quick', [d], null, true);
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
  homeTitle(season.team, season.week);
  ctx.textBaseline = 'middle';
  if (pcr.news && pcr.news.length) { ctx.fillStyle = RES.gold; uiText(pcr.news[pcr.news.length - 1], W / 2, 80, 700, 18, 16, 1); }
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  homeYearBox();
  pcrCard(40, 90, 600, 440, 'bar');
  resPanel(Rr.x, Rr.y, Rr.w, Rr.h, [], RES.bright);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(`${teamFull(season.team)}   ${T.w}-${T.l}${T.t ? '-' + T.t : ''}`, 700, 118, 520, 30, 24, 1);
  const g = !season.offseason && season.week <= SEASON_WEEKS ? gameOf(season.week) : null;
  ctx.fillStyle = RES.dim; uiText(season.offseason ? 'OFFSEASON' : season.week > SEASON_WEEKS ? 'PLAYOFFS' : g ? `WEEK ${season.week}  ${g.h === season.team ? 'vs' : 'at'} ${teamFull(g.h === season.team ? g.a : g.h)}` : `WEEK ${season.week}  BYE`, 700, 150, 520, 26, 20, 1);
  const bar = (y, label, v, col) => { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiWrap(label, 700, y, 194, 32, 17, 2); pencilBar(900, y - 9, 320, 18, v, col, 16, 5); };   // (nothing is drawn over a bar)
  if (me) { const st = startersOf(season.team).has(me), a = pcrAhead();
    bar(186, (st ? 'STARTER' : 'DEPTH BATTLE') + (a ? ` vs ${a.short}` : ''), ((pcr.dep || 0) + 1) / 2, st ? 'green' : 'yellow'); }
  bar(218, 'COACH TRUST', pcr.trust / 100, pcr.trust >= 50 ? 'green' : pcr.trust >= 30 ? 'yellow' : 'red');
  pcrTrustTicks(900, 209, 320);
  if (season.offseason) pcrCampDraw(); else {
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('THIS WEEK', 700, 256, 300, 22, 17, 1);
  pcrGpaDraw();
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
  menuBtn(U.shop4(3), season.offseason ? 'RETIRE' : pcr.td ? 'TRADE TALK' : 'DEMAND TRADE', '#e8c9c4', 15);
  if (pcr.rival) { const R = pcr.rival, g = gameOf(season.week); ctx.fillStyle = g && (g.h === R.team || g.a === R.team) ? IN_GAME_PAPER.red : RES.dim; ctx.textAlign = 'left'; uiText(`RIVAL ${R.short} (${R.team})  ${R.w}-${R.g - R.w}${g && (g.h === R.team || g.a === R.team) ? '  THIS WEEK' : ''}`, 700, 546, 520, 20, 15, 1); }
  PCR_LINKS.forEach((t, i) => menuBtn(U.links(i), t, i === 2 && pcrTeamMenu ? SEL : RES.bright, 18, i === 2 ? pcrTeamArrow : undefined));
  if (me && me.upg > 0) { const b = U.links(3); ctx.fillStyle = '#d4281f'; ctx.beginPath(); ctx.arc(b.x + b.w - 8, b.y + 8, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(me.upg), b.x + b.w - 8, b.y + 9); }   // (an upgrade waiting)
  postHomeBtn(HOME_POST);
  menuBtn(HOME_BTNS[0], '', '#8b8e90', HOME_FS, gearIcon);   // (settings: the franchise home's gear, left of THE POST)
  menuBtn(HOME_BACK, '', RES.bright, 22, backArrow);
  menuBtn(MENU_NEXT, parkedFor() ? 'RESUME' : 'CONTINUE', IN_GAME_PAPER.green, 24, undefined, !pcrTodo().length || !!pcrPop);   // (greyed while the week has business left: a press lists it)
  if (pcrTeamMenu && !pcrPop) {   // (the drop up covers what is under it: only its own buttons are live)
    uiModal();
    menuBtn(U.links(2), 'TEAM', SEL, 18, pcrTeamArrow);
    PCR_TEAM.forEach((t, i) => menuBtn(U.team(i), t, RES.bright, 20));
  }
  if (pcrPop) {
    const P = pcrPopRect(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
    popCardFrame(P);   // (the franchise popup's pinned torn card)
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const T = pcrPopText(); uiText(T[0], W / 2, P.y + 50, P.w - 40, 40, 32, 1); ctx.fillStyle = RES.dim; uiText(T[1], W / 2, P.y + 104, P.w - 40, 30, 20, 1);
    if ((pcrPop.k === 'demand' || pcrPop.k === 'td') && pcr) { const v = pcr.td ? pcr.td.lev : pcrTdLev(); ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiWrap('LEVERAGE', P.x + 40, P.y + 140, 140, 22, 16, 1); pencilBar(P.x + 190, P.y + 131, P.w - 240, 18, v, v >= 0.6 ? 'green' : v >= 0.35 ? 'yellow' : 'red', 16, 9);
      PCR_TD_Q.x = P.x + P.w - 62; PCR_TD_Q.y = P.y + 16; drawHelpIcon(PCR_TD_Q); }   // (his leverage as a pencil bar; ? = one line)
    if (pcrPopCards()) { const M = pcrPopMen(); for (let i = 0; i < 2; i++) if (M[i]) { const b = pcrPopCard(i); rosterCard(M[i], b, season.team, null, pcrSeasonLine(M[i])); pcrPopBars(M[i], b); } }   // (WHO STARTS?: the cards are the buttons; POSITION BATTLE: him and his rival over PLAY / SIM)
    const L = pcrPopCards() && pcrPop.k === 'ss' ? [] : pcrPopLabels(); for (let i = 0; i < L.length; i++) menuBtn(pcrPopBtn(i, L.length), L[i], i === 0 && (pcrPop.k === 'drill' || pcrPop.k === 'reps') ? IN_GAME_PAPER.green : RES.bright, L.length > 2 ? 16 : 22);
  }
  if (homeLeave) drawLeaveBox('career');
}
function pcrHomeClick(p) {
  const U = PCR.homeUi, me = pcrMe();
  if (pcr.retired) { if (inBtn(p, BACK_BTN)) { results.screen = 'start'; saveSoon(); } else if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhof'; return; }
  if (statsView && statsView.from === 'pcr') { statsClick(p); return; }
  if (pcrPop) {
    if ((pcrPop.k === 'demand' || pcrPop.k === 'td') && inBtn(p, PCR_TD_Q)) { offPopShow({ title: 'TRADE DEMAND', lines: ['More leverage, better odds. Pushing costs trust.'] }); return; }   // (the popup's ?)
    const Pp = pcrPop, n = pcrPopLabels().length; let i = -1; for (let j = 0; j < n; j++) if (inBtn(p, pcrPopBtn(j, n))) i = j; if (i < 0) return;
    pcrPop = null; const a = i === 0, n0 = pcrWk().slots.length, c0 = pcr.coins;
    if (Pp.k === 'drill') { if (a) pcrDrill(); else pcrSlot('drill', 'bronze'); }
    else if (Pp.k === 'reps') { if (a) pcrDrill('reps'); else pcrSlot('reps', 'bronze'); }
    else if (Pp.k === 'rest') pcrSlot('rest', ['cond', 'heal', 'quiet'][i]);
    else if (Pp.k === 'bat') pcrBatGo(a);
    else if (Pp.k === 'ss') pcrSsPick(a ? Pp.a : Pp.b, a ? Pp.b : Pp.a);
    else if (Pp.k === 'drift') { if (a) pcrDrift(Pp.arch); }
    else if (Pp.k === 'ev') pcrEvApply(Pp.e.ch[i][1]);
    else if (Pp.k === 'todo') { const t = Pp.L[i]; if (t) pcrPop = { k: t[1] }; }   // (BEFORE YOU CONTINUE: a line jumps to that thing, OK closes)
    else if (Pp.k === 'demand') { if (i < 4) pcrDemandAsk(PCR_TD_R[i]); }
    else if (Pp.k === 'td') pcrTdClick(i);
    else if (Pp.k === 'retire') { if (a) pcrRetire(); }
    else if (Pp.k === 'fa') pcrDealSign(Pp.offers[i], Pp.offers[i].team);
    else if (Pp.k === 'deal' && pcr.deal) {
      if (i === 0) pcrDealSign(pcr.deal); else if (i === 1) pcrCounter('money'); else if (i === 2) pcrCounter('ntc'); else if (i === 3) pcrFaOffers();
      else { if (pcr.coins >= PCR.off.deal.agent && !pcr.deal.agent) { pcr.coins -= PCR.off.deal.agent; pcr.deal.agent = true; } pcrPop = { k: 'deal' }; }
    }
    pcrPopSnd(n0, c0);
    return;
  }
  if (!season.offseason && pcrGpaAvg() != null && inBtn(p, PCR_GPA_Q)) { offPopShow({ title: 'SEASON GRADE', lines: ['Your average game grade. Coaches remember it.'] }); return; }
  if (pcrTeamMenu) { pcrTeamMenu = false; if (inBtn(p, U.team(0))) pcrTeamOpen(); else if (inBtn(p, U.team(1))) pcrFoOpen(); return; }   // (the drop up takes the click; anywhere else just closes it)
  if (inBtn(p, HOME_BACK)) { homeLeave = true; return; }   // (the franchise's ARE YOU SURE box: LEAVE saves, 14)
  if (inBtn(p, HOME_BTNS[0])) { settingsOpen = true; return; }
  if (homeYearClick(p)) return;
  if (inBtn(p, MENU_NEXT)) { const L = pcrTodo(); if (L.length) { pcrSnd('folder'); pcrPop = { k: 'todo', L }; return; } pcrWeek(); return; }
  if (inBtn(p, HOME_POST)) { if (postOn()) postOpen(); return; }
  if (pcrWk().slots.length < PCR.week.slots && !season.offseason) for (let i = 0; i < PCR_PRAC.length; i++) if (inBtn(p, U.prac(i))) { const hurt = me && me.inj && me.inj.weeks > 0; if (hurt && i < 2) { pcrSnd('locked'); return; } pcrSnd('folder'); if (i === 2) { pcrFilmOpen(); return; } pcrPop = { k: ['drill', 'reps', '', 'rest'][i] }; return; }   // (a hurt man: FILM and REST only)
  const shop = ['trainer', 'rehab', 'film']; for (let i = 0; i < 3; i++) if (inBtn(p, U.shop4(i))) { const c0 = pcr.coins; pcrShop(shop[i]); pcrSnd(pcr.coins < c0 ? 'coin' : 'locked'); return; }
  if (inBtn(p, U.shop4(3))) { pcrSnd('folder'); pcrPop = { k: season.offseason ? 'retire' : pcr.td ? 'td' : 'demand' }; return; }
  if (season.offseason) { for (let i = 0; i < PCR_CAMP.length; i++) if (inBtn(p, U.camp(i))) { pcrCampDo(i); return; } for (let i = 0; i < PCR_WISH.length; i++) if (inBtn(p, U.wish(i))) { pcrWishToggle(PCR_WISH[i][0]); return; } }
  if (me && me.inj && me.inj.weeks > 0) for (let i = 0; i < 3; i++) if (inBtn(p, U.rehab(i))) { pcrRehab(['rush', 'normal', 'careful'][i]); return; }
  for (let i = 0; i < PCR_LINKS.length; i++) if (inBtn(p, U.links(i))) {
    if (i === 0) lgvOpen(); else if (i === 1) { if (me) statsOpen(me, season.team, 'pcr'); } else if (i === 2) pcrTeamMenu = true; else if (i === 3) pcrUpgOpen(0);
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
function pcrTodo() {   // what this week still needs before CONTINUE moves on: [line, the popup that answers it] (only the real blockers)
  const L = []; if (!pcr || pcr.retired || !season) return L;
  const W = pcr.wk && pcr.wk.key === `${LEAGUE.year}:${season.week}` ? pcr.wk : null;
  if (W && W.bat && !W.bat.done && !season.offseason) L.push(['Your position battle', 'bat']);
  if (season.offseason && pcr.deal && OFF && OFF.stage) L.push(['Answer the contract offer', 'deal']);
  if (!season.offseason && !parkedFor()) { const n = PCR.week.slots - pcrWk().slots.length, me = pcrMe(), hurt = me && me.inj && me.inj.weeks > 0;
    if (n > 0) L.push([`Practice: ${n} left`, hurt ? 'rest' : 'drill']); }   // (every practice slot of the week is used before the game: a line opens the drill card, or REST for a hurt man)
  return L;
}
function pcrTeamArrow(b) {   // (TEAM's drop up arrow: up while closed, down while open, QUICK PLAY's triangle)
  const ax = b.x + b.w - 26, ay = b.y + b.h / 2;
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath();
  if (pcrTeamMenu) { ctx.moveTo(ax - 9, ay - 5); ctx.lineTo(ax + 9, ay - 5); ctx.lineTo(ax, ay + 7); } else { ctx.moveTo(ax - 9, ay + 5); ctx.lineTo(ax + 9, ay + 5); ctx.lineTo(ax, ay - 7); }
  ctx.closePath(); ctx.fill();
}
function pcrFoOpen() { results.screen = 'pcrfo'; }   // (FRONT OFFICE: his team's coaches and staff, view only)
function pcrFoDraw() { uiModal(); paperBg(); if (!pcr || !season) { results.screen = 'start'; return; } drawFoView(season.team, true); }
function pcrFoClick(p) { if (inBtn(p, BACK_BTN)) results.screen = 'pcrhome'; }
function pcrTeamOpen() { rosterView.team = season.team; rosterView.ro = true; rosterView.sel = null; rosterView.page = 0; rosterView.pos = null; rosterView.side = 'off'; rosterReturn = 'pcrhome'; results.screen = 'roster'; }   // (TEAM: the franchise roster of his team, view only)
function pcrHomeIn() { results.screen = 'pcrhome'; pcrSeasonMarks(); if (season.week > SEASON_WEEKS && !season.offseason) pcrSeasonEnd(); if (!season.offseason && season.week <= 1) pcrSeasonStart(); if (!pcrPop) pcrXfOffer(); if (!pcrPop) pcrSsAsk(); if (!pcrPop) pcrEvRoll(); if (!pcrPop) pcrBatRoll(); if (!pcrPop && pcrWk().bat && !pcrWk().bat.done) pcrPop = { k: 'bat' }; }   // (back home after a game / a load: this week's question)
function pcrGameNew() {   // this game's state (a week's game or a playoff game): made at its start, dropped when it is done (pcrGameDone / poGameDone), so nothing after it reads it
  pcr.g = { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: true, cont: false, gr: null, t0: pcr.trust }; PCR_RES = null;   // (gr = the game's grade, blank until the first mark; t0 = trust at kickoff)
  PCR_SAY = null; pcrStWait = false;
}
function pcrWeek() {   // CONTINUE: the offseason chain, the playoffs, a bye week, or this week's game
  if (season.offseason) { pcrOffNext(); return; }
  if (season.week > SEASON_WEEKS) { if (!po) poStart(); results.screen = 'playoffs'; return; }
  if (isByeNow()) { seasonByeStep(); return; }
  if (parkedFor()) { resumeGame(); return; }   // (the game you left: pcr.g came back with it)
  seasonMatch(); simMode = 'none'; gameDiscard();
  const me = pcrMe();
  pcrGameNew();
  if (pcrHoldOut()) { pcr.g.out = true; startSimGame(); }   // (holding out: the game goes on without him)
  else if (pcrStarts(me)) { pcrAch('carStart'); reset(); } else if (pcr.pos === 'WR' && me && !isOut(me)) reset(); else startSimGame();   // (the starter plays; a healthy backup receiver dresses: every snap he is not in is simmed, pcrSimPlay; a backup QB or a hurt man: the game is simmed)
}

// --- player career: game day (QB)
// You play your offense's snaps while you are its QB. The coordinator's call (aiWantsRun) shows on a card before the snap: a run call snaps
// and hands off by itself and the back is the computer's (aiRun), a pass call is yours until the ball leaves your hand (then the computer
// finishes the play). Their drives and the kicks are simmed (simDefOn / simSTOn). pcr.g = this game's state (saved with the career).
const pcrTier = () => { const T = pcrPos().trust; let r = T[0]; for (let i = 0; i < T.length; i++) if (pcr.trust >= T[i].t) r = T[i]; return r; };
const pcrCoachCalls = () => pcrLive() && !pcrFourthOK();   // (4th down and the try: the coordinator's, no button or key)
const pcrToLocked = () => pcrLive() && !pcrTier().to;   // (timeouts: refused below the milestone)
const pcrFourthOK = () => pcrGameOn() && !!pcrTier().fourth && !pcr.col;   // (the trust milestone: 4th down and the try are his, the franchise's own choice)
// the coordinator's decisions (the try, 4th down, a late kick) are made the moment the down is set, before anyone lines up (proceed calls it right after reset,
// in the same step): a kick unit he is not on is simmed at once, a go / a two-point try lines the offense up once; the note tells it for PCR.game.sayS
let PCR_SAY = null, pcrStWait = false;
const PCR_DEC_SAY = { two: 'Coach: go for two', xp: 'Coach: kick it', fg: 'Coach: field goal unit', punt: 'Coach: punt', go: 'Coach: go for it', to: 'Coach: timeout', kneel: 'Coach: take a knee', spike: 'Coach: spike it' };
const pcrSay = k => { PCR_SAY = { t: PCR_DEC_SAY[k], at: uiNow(), rows: null }; };
const pcrHcSkill = () => Math.max(0, Math.min(1, (hcStars(MATCH.you) - 1) / 4));   // (your head coach's stars as 0-1: his 4th down and try calls, aiDecideKind / aiGoTwo)
const pcrDecHold = () => pcrLive() && !aiOff() && !tut && !pcrSimGo();
function pcrDecTick(prevAt) {   // (aiDecide in a Career) decide now, say it on the note, play it at once
  ai.snapped = true; fourthPending = false;
  const k = aiDecideKind(); ai.snapped = false;
  if (k == null) return;
  pcrSay(k);
  aiDecide(prevAt === 'set' || patMode === 'choose' ? 'set' : prevAt, k);   // (a kick he is not on: the unit is placed and simmed, never walked on over the offense)
}
function pcrSayDraw() {   // (08 draw, beside the call cards) the coordinator's decision on a sticky note
  const S = PCR_SAY; if (!S || !pcrGameOn() || (rec && rec.replaying) || paused) return;
  if (uiNow() - S.at > (PCR.game.sayS + 0.6) * 1000) { PCR_SAY = null; return; }
  if (!S.rows) { S.rows = { sig: '', rows: [], n: 0 }; pcrNoteSet(S.rows, S, [[S.t, 'head']]); }
  menuMoving = true; pcrNoteDraw(S.rows, pcrNoteX(), PCR_STACK.y - PCR_STACK_GAP);   // (above the call card when one shows: NaN = the layout line)
}
function pcrExitMan() { if (!pcrGameOn()) return null; for (let i = 0; i < fgExit.length; i++) if (pcrMineP(fgExit[i])) return fgExit[i]; return null; }   // (his stand-in leaving for a field goal)
const pcrExitOn = () => { const m = pcrExitMan(); return !!m && !!m.fgTo && !pcrSimGo(); };
function pcrStTick() {   // (the Career ticks) a simulated field goal waits until the unit change (and his walk off) is done
  if (!pcrStWait) return false;
  if (state !== 'kick' || !kick || kick.punt || kick.kickoff) { pcrStWait = false; return false; }
  if (kick.phase === 'enter' && !pcrSimGo()) return false;
  pcrStWait = false; stSimFG(); return true;
}
function pcrTrustTicks(x, y, w) {   // (the home's COACH TRUST bar: a pencil tick at every milestone, green once reached)
  const T = pcrPos().trust;
  for (let i = 1; i < T.length; i++) { const tx = x + w * T[i].t / 100; ctx.strokeStyle = pcr.trust >= T[i].t ? '#2e8b57' : RES.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, y - 4); ctx.lineTo(tx + 1, y + 22); ctx.stroke(); }
}
const pcrCap = (k, v) => pcrOn() && pcr.g && pcr.pos === 'QB' ? Math.min(v, pcrTier()[k] || 0) : v;   // (audMax / hotMax under a QB's trust tier)
const pcrQbOn = () => pcrOn() && !!pcr.g && pcr.pos === 'QB' && !results && !LG_SAND && !pracLive() && !simGame && !(twoP && twoP.flipped);   // (a live game of yours: never a menu's league tape)
const pcrGameOn = () => pcrOn() && !!pcr.g && !results && !LG_SAND && !pracLive();   // (a Career game of yours is on the field: never a drill, even with a parked game's state kept)
const pcrMineP = p => !!p && pcrGameOn() && p.src === pcrMe();   // this body is your Career player (false outside a Career game)
const PCR_SIM_BTN = { label: 'CONTINUE', w: 240, h: 48 };   // the sim box's one button in a Career (drawSim, click in 14)
const pcrSimGo = () => pcrGameOn() && !!pcr.g.cont;   // (CONTINUE pressed: the box runs at SIM_FAST until your next snap)
const pcrShowFor = p => !pcrGameOn() || pcrMineP(p);   // (rings, pick circles, control: everyone outside a Career, only you in one)
const pcrMine = () => !!qb && !!pcr.g && qb.src === pcrMe();   // (you are the QB on the field)
const PCR_LIVE = new Set(['drop', 'pocket', 'run', 'flight', 'loose', 'fumble', 'picked']);
// the computer has the ball: a run call, the ball out of your hand, or a turnover. Your keys go to dkeys (inert) and controlledPlayer gives you nobody
function pcrWatch() {
  if (pcrWrAny()) return pcrWrWatch();
  if (!pcrQbOn() || !PCR_LIVE.has(state)) return false;
  const G = pcr.g, carry = state === 'run' && runner === qb;
  if (G.call && (G.call.kneel || G.call.spike)) return true;   // (the coach's clock play: the computer runs it)   // (a QB's possession is implicit: he never has hasBall, the runner is the carrier)
  if (G.call && G.call.run) return !carry;   // (a run call: the computer's, unless he kept it himself)
  if (state === 'drop' || state === 'pocket') return false;
  return !carry;
}
const pcrRunCall = () => pcrQbOn() && !!pcr.g.call && pcr.g.call.run;
const pcrRunMan = () => rb.split ? fbCarrier() : rb;   // (the run call's carrier: the one green RUN circle, pressed to start the play)
const pcrRunRing = p => !!p && pcrRunCall() && pcrCallReady() && p === pcrRunMan();
function pcrQbSteer(q, dt) {   // (06 update, a run call's ball out of his hands) the QB still steers his own man (carry out the fake, lead, body up a man); no keys = his normal job
  if (!pcrQbOn() || q !== qb || !pcrMine() || state !== 'run' || runner === qb || !pcrRunCall()) return false;
  const d = defDir(); if (!d) return false;
  steer(q, q.x + d.x * PCR.wr.steerAim * YD, q.y + d.y * PCR.wr.steerAim * YD, effTop(q, QB_SPEED), RUN_ACCEL * accelK(q), dt);
  q.speed = Math.hypot(q.svx, q.svy);
  return true;
}
function pcrCall() {   // the coordinator's call for this snap (top trust: none, you call it the franchise way)
  const G = pcr.g;
  if (pcrTier().call) { G.call = { run: false, own: true }; return; }
  if (!tut && patMode === null && aiFollows() && sheetPlan(sheetCtx()).kneel) { G.call = { run: false, kneel: true }; ai.kneel = true; pcrSay('kneel'); snap(false); return; }   // (the clock plays aiPre runs for a computer offense)
  if (!tut && aiSpikeWanted()) { G.call = { run: false, spike: true }; ai.spike = true; pcrSay('spike'); snap(false); return; }
  const run = aiWantsRun();
  G.call = { run, form: liveForm, name: !run && ocCall && ocCall.row ? ocCall.row.name : null };   // (a run's name is its scheme: never the pass concept's)
}
function pcrWave() {   // Q on a run call: waved off to a pass (trust tier 'wave')
  if (!pcrQbOn() || state !== 'pre' || !pcrRunCall() || !pcrTier().wave) return false;
  pcr.g.call.run = false; pcr.g.call.waved = true; PCR_ART.t = -1e9; showTopCallout('RUN WAVED OFF');
  return true;
}
function pcrTrust(d) {
  if (!d) return; const was = pcr.trust, T = pcrPos().trust;
  pcr.trust = Math.max(0, Math.min(100, pcr.trust + (d < 0 ? d * PCR.rec[pcr.rec].patience : d))); if (pcr.trust >= T[T.length - 1].t) pcrAch('carTrust');
  if (pcrGameOn() && pcr.g && was >= PCR.game.benchT && pcr.trust < PCR.game.benchT && !pcr.g.bench) { pcr.g.bench = 1; showTopCallout('COACH SITS YOU A SERIES'); }   // (fell under the bench line in a game)
  for (let i = 1; i < T.length; i++) if (was < T[i].t && pcr.trust >= T[i].t) { (pcr.news || (pcr.news = [])).push('TRUST: ' + T[i].n.toUpperCase()); if (pcrGameOn()) showTopCallout(T[i].n.toUpperCase()); }   // (a milestone reached: its unlock note)
}
function pcrTrustDepth() {   // (the weekly depth step) low trust: the coach starts the man behind him if he is close; high trust: he starts over a close man ahead. Always told
  const me = pcrMe(), R = ROSTER[season.team], G = PCR.game; if (!me || !R || isOut(me)) return;
  const j = R.indexOf(me);
  if (pcr.trust < G.benchT && pcrStarts(me)) { let k = j + 1; while (k < R.length && (R[k].group !== me.group || isOut(R[k]))) k++;
    const b = R[k]; if (b && scoreOf(b) >= scoreOf(me) - Math.max(0, G.benchGap - pcrGpaK(PCR.gr.depthK))) { R[k] = me; R[j] = b; pcr.dep = 0; (pcr.news || (pcr.news = [])).push(`LOW TRUST: COACH STARTS ${b.short}`); } }
  else if (pcr.trust > G.startT && !pcrStarts(me)) { const a = pcrAhead();
    if (a && scoreOf(a) - scoreOf(me) <= G.benchGap + pcrGpaK(PCR.gr.depthK)) { const i = R.indexOf(a); R[i] = me; R[j] = a; pcr.dep = 0; (pcr.news || (pcr.news = [])).push(`TRUST WON YOU THE JOB OVER ${a.short}`); } }
}
function pcrTally(on) {   // a finished play you were on the field for: its marks (pcrGrPlay: the grade and trust, read from your PST line), turnovers toward a benching
  const G = pcr.g, me = pcrMe(), L = me && on ? pstRec(me) : null; if (!L) return;
  const T = G.tally || (G.tally = {}), Pp = pcrPos(), K = Pp.tk;
  pcrHandsNote(L, T, me); pcrGrPlay(L);
  for (let i = 0; i < K.length; i++) { const k = K[i], n = (L[k] || 0) - (T[k] || 0); if (n > 0) { if (Pp.toKeys.includes(k)) G.to += n; if (k === 'rc') { goalEvent('wrRec', n); if (G.d3) goalEvent('wr3rd', n); } if (k === 'pt' || k === 'rt') pcrAch('carTd', pcrTot('pt') + pcrTot('rt')); } T[k] = L[k] || 0; }
  if (G.to >= PCR.game.benchTO) { G.to = 0; G.bench = 1; }
}
function pcrKeysToD() {   // the computer just took the ball: keys you are holding stop steering (re-owned to dkeys, never written)
  for (const src of ['kb', 'touch']) { const M = HELD[src]; for (const p in M) { const h = M[p]; if (h.k) { h.d = h.k; delete h.k; } } }
  heldSync();
}
function pcrQbTick(dt) {
  if (pcrColTick() || pcrStTick()) return;
  pcrArtTick();
  pcrGrTick(pcr.g, pcrMine() ? qb : null, dt);
  if (!ai) ai = newAi();
  for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false;
  const G = pcr.g;
  if (state === 'pre') {
    if (ai.snapped) { ai = newAi(); G.call = null; }
    G.tallied = false;
    if (pcrPreSim()) return;   // (a new drive: sat, or not on the field)
    G.cont = false;   // (on the field: CONTINUE's fast sim is over)
    if (fourthPending) { if (!pcrFourthOK()) { ai.t += dt; if (ai.t >= AI_DECIDE_T && !bannerUp() && !fmBusy()) aiDecide(); } heldSync(); return; }   // (4th down / a late kick: the coordinator's, unless the fourth-down milestone made it his)
    if (!G.call && !fmBusy() && (patMode === null || patMode === 'two')) pcrCall();
  } else {
    if (G.call) ai.snapped = true;
    if (state === 'drop' && G.call && G.call.run && !ai.handed && !rb.split) { ai.handed = true; handoff(); }
    else if (state === 'drop' && ai.kneel) aiKneel();   // (aiOffense's victory formation)
    else if (state === 'pocket' && ai.spike && !ai.spiked && !qb.action) { ai.spiked = true; aiSpike(); }
    else if (state === 'run' && runner && runner !== qb) aiRun(dt);
    if (state === 'done' && pcrToLocked() && !tut) { const n = game.timeouts; aiTimeout(true); if (game.timeouts < n) pcrSay('to'); }   // (below the timeout milestone the coach calls them, as a computer offense would)
    if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(pcrMine()); }
  }
  if (PCR_TUT.live) pcrTutTick(dt);
  const w = pcrWatch(); if (w && !G.watch) pcrKeysToD(); G.watch = w;
  heldSync();
}
// the line-up's Career check (reset's last step and fourthSet, the same step the line-up is set, so a line-up that goes to the box is never painted; the ticks
// run it again for anything that changed): a new drive he is sat / out for = the series in the box; a receiver not in this snap's personnel = this snap in the box. true = it did
function pcrPreSim() {
  const G = pcr.g; if (!G || state !== 'pre' || pcr.col) return false;
  if (pcrQbOn()) {
    if (G.fresh && patMode === null && !fourthPending) { G.fresh = false; if (G.bench || G.out || !pcrMine()) { pcrBench(G.out || !pcrMine()); return true; } }
    return false;
  }
  if (!pcrWrOn()) return false;
  const me = pcrMe();
  if (G.fresh && patMode === null && !fourthPending) { G.fresh = false; G.drives = (G.drives || 0) + 1; if (G.bench || G.out || (me && isOut(me))) { pcrBench(G.out || (me && isOut(me))); return true; } }
  G.on = !!pcrMineR();
  if (!G.on && patMode === null && !fourthPending) { pcrSimPlay(); return true; }   // (not in this formation's personnel: this snap is simmed)
  return false;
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
  if (pcrCol && team === 'RED') { if (PCR_TUT.live && !PCR_TUT.fin) pcrTutRespot(); else pcrColEnd(); return true; }   // (the tutorial drive: back to its start instead)
  const G = pcrOn() && pcr.g; if (!G || team !== 'RED') return false;
  G.fresh = true;
  if (G.benched || (!G.out && !game.simAll && !simFast)) { G.benched = G.benched && !!G.out; simGame = !!G.out; }   // (their drive in the box is never a simmed game while you play: a one-play sim that ended your drive left simGame on, which simmed every drive after it)
}
// the call cards (QB and WR): the coach's sticky note (the field note's look: yellow paper, tape, pencil ink), laid out from its own drawn height so note + keys end
// above the names strip (touch: above the CALL FOR IT / READY buttons). Its rows are rebuilt only when what they say changes (N.sig), never per paint.
const PCR_NOTE = { qb: { sig: '', rows: [], n: 0 }, wr: { sig: '', rows: [], n: 0 } };   // rows: [text, kind] kind '' | 'head' | 'film' | 'bar' | 'keys'
const PCR_RN = new Map(), PCR_NF = { h: 'bold ' + (COACH_NOTE.font + 4) + 'px monospace', b: 'bold ' + COACH_NOTE.font + 'px monospace', k: 'bold 13px monospace' };   // (the note's fonts: built once)
function pcrRouteName(r) {   // the route's name as the play art / hot route menu calls it: never blank
  const rt = r && r.route; let s = r && r.routeName || rt && rt.name;
  if (!s && rt) { s = PCR_RN.get(rt); if (s === undefined) { s = ''; for (const k in ROUTES) if (ROUTES[k] === rt) { s = k.replace(/([A-Z])/g, ' $1'); break; } PCR_RN.set(rt, s); } }
  return String(s || 'YOUR ROUTE').toUpperCase();
}
function pcrFilmTip() {   // FILM's tip (2+ right this week, against this opponent), or ''
  const W = pcrWk(); if (state !== 'pre' || !W.film || W.film !== MATCH.opp) return '';
  const t = tendOf(W.film); return t.blitz > 1.1 ? 'FILM: THEY BLITZ. BEAT IT QUICK' : t.press ? 'FILM: PRESS CORNERS. WIN THE LINE' : 'FILM: THEY SIT BACK. FIND THE HOLE';
}
function pcrNoteSet(N, sig, rows) {   // (rows wrapped to the note's width once)
  if (N.sig === sig) return; N.sig = sig; N.rows.length = 0;
  for (let i = 0; i < rows.length; i++) { const [t, kind] = rows[i]; if (kind === 'bar') { N.rows.push([t, kind]); continue; } const ls = wrapLines(t, kind === 'keys' ? PCR.game.noteWrapK : kind === 'film' ? COACH_NOTE.wrap - 2 : COACH_NOTE.wrap); for (let j = 0; j < ls.length; j++) N.rows.push([ls[j], j ? (kind === 'film' ? 'film2' : kind) : kind]); }
  N.n = N.rows.length;
}
const PCR_STACK = { y: NaN };   // (draw only: the top of this frame's call card, NaN = none; the decision note stacks above it. 08 draw clears it before the cards)
const PCR_STACK_GAP = 8;   // px between the call card and the decision note stacked on it
function pcrNoteDraw(N, x, yBot) {   // the note with its bottom on the layout line (or on yBot); returns its top (screen px)
  const C = COACH_NOTE, k = ftNk() * C.popK.lap, lh = C.lh, w = C.w;
  let h = 14; for (let i = 0; i < N.n; i++) h += N.rows[i][1] === 'bar' ? 22 : N.rows[i][1] === 'head' ? lh + 6 : lh;
  const yb = Number.isFinite(yBot) ? yBot : TOUCH ? PCR_CF_BTN.y - 12 : H - BOT_BAR - 4 - 20 * hintScale() - 10, y = yb - h * k;
  ctx.save(); ctx.translate(x + w * k / 2, y + h * k / 2); ctx.rotate(C.tilt); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(4, 5, w, h); ctx.fillStyle = C.paper; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(200,170,40,0.35)'; ctx.fillRect(w / 2 - 30, -8, 60, 16);   // (tape)
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let yy = 10;
  for (let i = 0; i < N.n; i++) { const t = N.rows[i][0], kind = N.rows[i][1];
    if (kind === 'bar') { const v = pcr.trust / 100; ctx.fillStyle = 'rgba(40,34,20,0.7)'; ctx.font = 'bold 12px monospace'; ctx.fillText(t, 12, yy + 10); pencilBar(84, yy + 3, w - 96, 14, v, pcr.trust >= 50 ? 'green' : pcr.trust >= 30 ? 'yellow' : 'red', 12, 5); yy += 22; continue; }
    const rh = kind === 'head' ? lh + 6 : lh, ty = yy + rh / 2;
    ctx.fillStyle = kind === 'keys' ? 'rgba(40,34,20,0.72)' : C.ink; ctx.font = kind === 'head' ? PCR_NF.h : kind === 'keys' ? PCR_NF.k : PCR_NF.b;
    if (kind === 'film') pcrFilmIco(18, ty);
    ctx.fillText(t, kind === 'film' || kind === 'film2' ? 32 : 12, ty, w - (kind === 'film' || kind === 'film2' ? 40 : 20));
    yy += rh; }
  ctx.restore();
  return y;
}
function pcrFilmIco(cx, cy) {   // (a pencil film strip)
  ctx.save(); ctx.strokeStyle = C_INK_FILM; ctx.lineWidth = 1.4; ctx.strokeRect(cx - 9, cy - 6, 18, 12);
  ctx.fillStyle = C_INK_FILM; for (let i = 0; i < 3; i++) { ctx.fillRect(cx - 8 + i * 6, cy - 5, 2, 2); ctx.fillRect(cx - 8 + i * 6, cy + 3, 2, 2); } ctx.restore();
}
const C_INK_FILM = '#2a2418';
function pcrCardDraw() {   // the QB's call before the snap
  if (!pcrQbOn() || state !== 'pre' || !pcr.g.call || (rec && rec.replaying) || paused || !pcrCallReady()) return;
  const G = pcr.g, t = pcrTier(), N = PCR_NOTE.qb, film = pcrFilmTip(), c = G.call;
  const f = c.form && FORM_BY[c.form] ? FORM_BY[c.form].short : '';
  if (N.sig !== c || N.film !== film || N.wv !== !!c.waved || N.run !== !!c.run || N.tw !== !!t.wave) {
    N.film = film; N.wv = !!c.waved; N.run = !!c.run; N.tw = !!t.wave; N.sig = '';
    const sc = c.run && rb ? SCHEMES[rb.scheme] : null, rows = [[c.own ? 'YOUR CALL' : c.run ? `RUN: ${sc ? sc.name : f}` : `PASS: ${c.name || f}`, 'head']];
    if (c.run) rows.push([TOUCH ? 'Tap the green circle.' : 'Click the green circle.', '']);
    if (film) rows.push([film, 'film']);
    rows.push(['TRUST', 'bar']);
    if (c.run && t.wave) rows.push(['Q: WAVE IT OFF', 'keys']); else if (c.waved) rows.push(['WAVED OFF: YOUR PASS', 'keys']);
    pcrNoteSet(N, c, rows);
  }
  PCR_STACK.y = pcrNoteDraw(N, pcrNoteX());
}
const pcrNoteX = () => MIRROR < 0 ? W - PCR.game.card.x - COACH_NOTE.w * ftNk() * COACH_NOTE.popK.lap : PCR.game.card.x;   // (every Career note sits on the backfield's side: screen right when the drive goes left)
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
  const G = pcr.g; pcr.g = null;   // (the game is over: its state goes, or a drill / the playoffs would read a stale game day)
  const me = pcrMe(); if (me && !isOut(me) && !pcrHoldOut()) upgGain(me, MARKET.avgXP * (G && !G.out ? UPG.flat : UPG.bench) * (pcr.trainer > 0 ? P.trainerK : 1));   // (a game's XP, the way upgradeGame pays a starter / a man on the bench)
  if (pcr.trainer > 0) pcr.trainer--;
  pcrTdWeek();
  pcrSsGrade(); pcrRehabWeek(); pcrTradeRoll(); pcrRivalGame(blue, red);
  pcrGameMarks(me, blue, red, G);
  pcrResNote(G);
  if (!G || G.out) return;
  { const L = me && (PST[me.name] || { games: [] }).games.slice(-1)[0], gl = pcr.goals && pcr.goals.list || []; for (const q of gl) if (q.id === 'wrNoDrop' && !q.done && L && L.rc > 0 && !L.dr) { q.p = 1; goalDone(q); } }   // (NO DROPS: a game with catches and none dropped)
  { const gl = pcr.goals && pcr.goals.list || []; pcr.gs = gl.length && gl.every(q => q.done) ? (pcr.gs || 0) + 1 : 0; if (pcr.gs >= PCR.ink.streak) { pcr.gs = 0; pcrInk('awr', 'ALL GOALS FIVE GAMES RUNNING'); } }
  const W = pcrPos().tw; pcrTrust(blue > red ? W.win || 0 : blue < red ? W.loss || 0 : 0);
  pcrGrEnd(G, me);
  pcrDepth(P.depPlay * (blue > red ? 1 : -0.5) + P.depTrust * (pcr.trust - 50));
  pcrTrustDepth(); pcrResNote(G);
}

// --- player career: game day (WR)
// The computer QB runs the offense (aiOffense, its own HELD.ai) from the snap. Your keys go to dkeys until the ball is yours: in the air to you (the
// ball-in-the-air controls) or in your hands (with the ball). E right after the snap = your release off a press man (relDecide), E just before a cut =
// a sharper break (runRoute's speed loss); F before the snap = CALL FOR IT (aiTarget's score), R = your own route (trust). Plays you only block or
// sit out run at PCR.wr.watch speed. A rookie returns kicks live.
const pcrWrOn = () => pcrOn() && !!pcr.g && pcr.pos === 'WR' && !results && !LG_SAND && !pracLive() && !simGame && !(twoP && twoP.flipped);
const pcrLive = () => pcrQbOn() || pcrWrOn();
// a WR Career's drill (PDR.pcr, a receiver drill: pcrDrillCast set PDR.pcrG): the computer QB throws, you are the receiver, as on game day
const pcrWrDrill = () => !!PDR && PDR.pcr && !!PDR.pcrG && !!pcr && pcr.pos === 'WR' && !results && !LG_SAND;
const pcrWrAny = () => pcrWrOn() || pcrWrDrill();
const PCR_REP_ROUTES = ['skinnyPost', 'slant', 'curl', 'hitch', 'out', 'comeback', 'post', 'corner', 'dig', 'speedOut'];   // (a WR's drill / reps: the 1v1 route, rolled each rep; TUT_ROUTES.fade is in the pool too)
const pcrRepRoute = () => { const i = Math.floor(Math.random() * (PCR_REP_ROUTES.length + 1)); return i < PCR_REP_ROUTES.length ? ROUTES[PCR_REP_ROUTES[i]] : TUT_ROUTES.fade; };
const pcrWG = () => pcrWrDrill() ? PDR.pcrG : pcr.g;   // (game day's state, or the drill's own: CALL FOR IT has no limit in a drill)
function pcrDrillCast(P, c) {   // (pracDrillNext, a drill's first rep) a WR Career's receiver drill: he is the hero receiver, the computer QB throws
  P.pcrG = pcr && pcr.pos === 'WR' && c && c.kind === 'wr' && c.off && c.off.me ? { cf: null, cfN: 0, free: true, watch: false, relT: null, brkT: null, snapT: null, routeDone: null } : null;
  if (!P.pcrG) return;
  P.hero = c.off;
  if (oo) oo.play = 'pass';
}
function pcrWrDrillTick(dt) {   // (06 update, a WR Career's drill) the computer QB's rep around you
  const G = PDR.pcrG;
  if (state === 'pre') { const r = pcrMineR(); if (r) { G.sx = r.x; G.sy = r.y; } }
  if (state === 'pre') { G.relT = null; G.brkT = null; G.snapT = null; } else if (G.snapT == null) G.snapT = clock;
  aiOffense(dt);
  if (pcrWrHas()) { for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false; heldSync(); }
  const w = pcrWrWatch(); if (w && !G.watch) pcrKeysToD(); else if (!w && G.watch && pcrWrHas()) pcrKeysToK(); G.watch = w;
}
function pcrMineR() { const me = pcrMe(); if (!me) return null; for (let i = 0; i < recs.length; i++) if (recs[i] && recs[i].src === me) return recs[i]; return null; }
function pcrWrHas() {   // the ball is yours: thrown to you, or in your hands (a catch, a return)
  const m = pcrMe(); if (!m) return false;
  if (state === 'flight') return !!tgt && tgt.src === m;
  return !!runner && runner.src === m && !!runner.hasBall;
}
const pcrWrWatch = () => (state === 'pre' || PCR_LIVE.has(state)) && !pcrWrHas();
// (updateReceiver / updateBlocker: your Career player is yours from the snap to the whistle on every play. A held direction moves him at his own speed;
//  with none he does his job (route or block). Your keys sit in dkeys while the computer QB's own keys (HELD.ai) are in keys: the same split as playable defense, defDir)
function pcrWrSteer(r, dt) {
  if (!pcrWrAny() || !PCR_LIVE.has(state) || r.src !== pcrMe() || pcrWrHas()) return false;
  const d = defDir(); if (!d) return false;
  pcrTutDid('move');
  const rel = clock < PCR.wr.relS && (state === 'drop' || state === 'pocket'), a = WR_ACCEL * accelK(r) * (rel ? PCR.wr.relAcc * (r.jammer ? 1 : REL.freeAccel) : 1);   // (his first steps: the game's own release acceleration, relStep's)
  steer(r, r.x + d.x * PCR.wr.steerAim * YD, r.y + d.y * PCR.wr.steerAim * YD, effTop(r, r.topBase || WR_TOP), a, dt);   // (steer's steerTop applies runFade once)
  r.speed = Math.hypot(r.svx, r.svy); PCR_WR_ST = r;
  return true;
}
let PCR_WR_ST = null;   // (the man steered last step: let go, he picks his route up from where he is)
function pcrWrResume(r) {   // (updateReceiver, the first step after the keys let go) no turning back: the route's legs behind him are passed, the release is over, he keeps the speed he carries
  if (PCR_WR_ST !== r) return; PCR_WR_ST = null;
  if (!r.path) return;
  while (r.leg < r.path.length && (r.path[r.leg][0] < r.x - 0.5 * YL || Math.hypot(r.path[r.leg][0] - r.x, r.path[r.leg][1] - r.y) < 1.5 * YD)) r.leg++;
  if (r.rel) r.rel.done = true;
  r.speed = Math.hypot(r.svx || 0, r.svy || 0);
}
function pcrBlockOn(b) {   // (the block lesson) a defender has him in his blockers: a real block
  for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.blockers && d.blockers.indexOf(b) >= 0) return true; }
  for (let i = 0; i < dl.length; i++) { const d = dl[i]; if (d.blockers && d.blockers.indexOf(b) >= 0) return true; }
  return false;
}
// (updateBlocker) steered while blocking: a man locked on his block stays on it; otherwise he moves where you steer and the defender he runs into
// becomes his man (b.assign), so the game's own block code (blockersOn, the defender's side) makes the block
function pcrSteerBlock(b, dt) {
  if (!pcrWrSteer(b, dt)) return false;
  const a = b.assign; if (a && a.blockers && a.blockers.indexOf(b) >= 0 && clock < a.blockUntil && !a.action) return true;
  let best = null, bd = BLOCK_RANGE * 1.2;
  for (let i = 0; i < back7.length + dl.length; i++) { const d = i < back7.length ? back7[i] : dl[i - back7.length]; if (d.action || d.hasBall) continue; const q = dist(b, d); if (q < bd) { bd = q; best = d; } }
  if (best) { b.assign = best; b.wrAt = clock; }
  return true;
}
// --- player career: the play's art
// The coach calls run or pass before the snap (a receiver's computer QB: ai.pre, read by aiPre; a QB: pcr.g.call). A run shows a coach's whiteboard
// instead of route art: the carrier's bold arrow through the called gap (rb.runLane) to a few yards past the line, every tight end / fullback a thin
// line to his RBP_PLAYS man ending in a T bar (a lead blocker curls through the hole first, a climb gets a small second hop), each wide receiver to
// the nearest defensive back on his side (a slot cracks inside on a safety / backer); no art for the linemen. Built in the step before the snap
// (every PCR.art.every s), frozen at the snap: the live play shows only his own line. Lines live in one flat array (PCR_ART.L, PCR_ART_N numbers a line).
const PCR_ART_N = 10;   // own, x0, y0, via x, via y (NaN = none), x1, y1, next x, next y (NaN = none), his number (the pencil's seed)
const PCR_ART = { run: false, t: -1e9, key: null, chk: null, n: 0, L: new Float64Array(16 * PCR_ART_N), cn: 0, C: new Float64Array(16), job: '', mine: -1 };
function pcrPlayRun() {   // the coach's call before the snap is a run
  if (!pcrGameOn() || patMode !== null || fourthPending || rb.split) return false;
  if (pcr.pos === 'QB') return !!pcr.g.call && !!pcr.g.call.run;
  return !!ai && ai.pre === true;
}
const PCR_CAM_PT = { x: 0, y: 0 };
function pcrCamMan() {   // (cam2Shot's keeper) a non-QB Career player off the ball: a spot PCR.cam.ahead yd in front of him stays in frame, he wins over the ball / QB; his own ball = the carrier camera
  if (!pcrGameOn() || pcr.pos === 'QB' || pcrWrHas() || kickoffPlay) return null;
  const r = pcrMineR() || (state === 'kick' ? pcrExitMan() : null); if (!r) return null;
  PCR_CAM_PT.x = r.x + PCR.cam.ahead * YD; PCR_CAM_PT.y = r.y; return PCR_CAM_PT;
}
const pcrArtKey = () => pcr.pos === 'QB' ? pcr.g.call : ai;   // (the play the art belongs to: the QB's call object, a receiver's computer QB's ai)
const pcrArtLive = () => PCR_ART.run && PCR_ART.key === pcrArtKey() && pcrPlayRun();   // (run art built for THIS play's run call: never a cache from the last play)
const pcrRunArtOn = () => pcrGameOn() && state === 'pre' && pcrArtLive() && !(rec && rec.replaying);
function pcrCallReady() {   // the coach's call for this snap is settled (the art and the call card show only then, once): a call made, and for a run its lane and art built
  if (!pcrGameOn()) return true;
  const run = pcr.pos === 'QB' ? !!pcr.g.call && !!pcr.g.call.run : !!ai && ai.pre === true;
  if (pcr.pos === 'QB' ? !pcr.g.call : !ai || ai.pre == null) return patMode !== null || fourthPending;   // (a try / 4th down: no Career call to wait for)
  return !run || !pcrPlayRun() || (!!rb.runLane && rb.runLane.length > 0 && pcrArtLive());
}
function pcrArtWho(R, k) {   // a RBP_PLAYS name -> the man, before the snap (rbpWho needs the handoff's rbp)
  if (!k || k === 'EDGE') return null;
  if (k === 'FORCE') return R.SAM || R.SS;
  if (k === 'MIKE' || k === 'WILL' || k === 'SAM') return R[k] || R.MIKE || R.WILL || R.SAM || R.SS;
  return R[k] || null;
}
function pcrArtNear(r) {   // a wide receiver's man: the nearest corner / safety on his side; a slot cracks inside on a safety or backer
  const slot = Math.abs(r.y - MID) < PCR.art.slot * YD, sd = Math.sign(r.y - MID) || 1;
  let best = null, bd = 1e9;
  for (let i = 0; i < back7.length; i++) { const d = back7[i];
    if (slot ? !(d.role === 'S' || d.role === 'LB') || Math.abs(d.y - MID) > Math.abs(r.y - MID) : (d.role !== 'CB' && d.role !== 'S') || (Math.sign(d.y - MID) || 1) !== sd) continue;
    const q = dist(r, d); if (q < bd) { bd = q; best = d; } }
  return best;
}
function pcrArtJob(kind, d, slot) {   // his job in three words
  if (kind === 'lead') return 'Lead the way';
  if (kind === 'kick') return 'Kick him out';
  if (!d) return 'Find a man';
  if (slot) return d.role === 'LB' ? 'Crack the linebacker' : 'Crack the safety';
  return d.role === 'CB' ? 'Block the corner' : d.role === 'S' ? 'Block the safety' : d.role === 'LB' ? 'Seal the linebacker' : 'Block the end';
}
function pcrArtLine(r, d, via, nx, mine) {   // one skill man's line into PCR_ART.L, its end pressed against his man
  const A = PCR_ART; if (A.n >= 16) return;
  const o = A.n * PCR_ART_N, sx = via ? via[0] : r.x, sy = via ? via[1] : r.y, dx = d.x - sx, dy = d.y - sy, dd = Math.hypot(dx, dy) || 1, k = Math.max(0, dd - PCR.art.press * YD) / dd;
  A.L[o] = mine ? 1 : 0; A.L[o + 1] = r.x; A.L[o + 2] = r.y; A.L[o + 3] = via ? via[0] : NaN; A.L[o + 4] = via ? via[1] : NaN;
  A.L[o + 5] = sx + dx * k; A.L[o + 6] = sy + dy * k; A.L[o + 7] = nx ? nx.x : NaN; A.L[o + 8] = nx ? nx.y : NaN; A.L[o + 9] = r.num | 0;
  if (mine) A.mine = A.n;
  A.n++;
}
function pcrArtTick() {   // (the Career ticks) the snap spot, a receiver's run / pass call, the run art: built before the snap, frozen after it
  if (state !== 'pre') return;
  const G = pcr.g, me = pcr.pos === 'QB' ? qb : pcrMineR();
  if (me) { G.sx = me.x; G.sy = me.y; }
  if (pcr.pos !== 'QB' && ai && !ai.snapped && ai.pre == null && patMode === null && !fourthPending && !fmBusy()) ai.pre = aiWantsRun();
  const A = PCR_ART, key = pcrArtKey();
  if (A.key === key && clock - A.t < PCR.art.every && clock >= A.t) return;
  A.t = clock; A.key = key; A.n = 0; A.cn = 0; A.job = ''; A.mine = -1;
  if (A.chk !== key && pcrPlayRun() && rb.runSide && rb.runLane && ols.length >= 5 && dl.length >= 2) { A.chk = key; rbpCheck(rbpRoles()); }   // (the box check, once, when the call is made: the art and the handoff both show its result; rbpStart skips it in a Career)
  A.run = pcrPlayRun() && !!rb.runLane && rb.runLane.length > 0;
  if (!A.run) return;
  const R = rbpRoles(), T = RBP_PLAYS[rb.scheme] || null, end = los + PCR.art.past * YL, lane = rb.runLane;
  A.C[0] = rb.x; A.C[1] = rb.y; A.cn = 1;
  for (let i = 0; i < lane.length && A.cn < 7; i++) {
    const p = lane[i], q = i ? lane[i - 1] : [rb.x, rb.y];
    if (p[0] <= end) { A.C[A.cn * 2] = p[0]; A.C[A.cn * 2 + 1] = p[1]; A.cn++; continue; }
    const k = (end - q[0]) / ((p[0] - q[0]) || 1); A.C[A.cn * 2] = end; A.C[A.cn * 2 + 1] = q[1] + (p[1] - q[1]) * Math.max(0, Math.min(1, k)); A.cn++; break;
  }
  for (let i = 0; i < recs.length; i++) { const r = recs[i]; if (!r || r === rb) continue;
    const role = r === R.TE ? 'TE' : r === R.TE2 ? 'TE2' : r === R.FB ? 'FB' : null, e = T && role ? T[role] : null, mine = pcrMineP(r);
    const d = e ? pcrArtWho(R, e[1]) || pcrArtNear(r) : pcrArtNear(r); if (!d) continue;
    const nx = e && e[2] ? pcrArtWho(R, e[2]) : null;
    pcrArtLine(r, d, e && e[0] === 'lead' ? lane[0] : null, nx && nx !== d ? nx : null, mine);   // (r.num: the line's pencil seed)
    if (mine) A.job = pcrArtJob(e && e[0], d, !e && Math.abs(r.y - MID) < PCR.art.slot * YD);
  }
}
const PCR_ART_P = [];   // (the art's reused flat point list for penDash)
function pcrArtQuad(P, x0, y0, vx, vy, x1, y1) { for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; P.push(u * u * x0 + 2 * u * t * vx + t * t * x1, u * u * y0 + 2 * u * t * vy + t * t * y1); } }
function pcrArtT(x0, y0, x1, y1) {   // the block mark across the line's end (drawBlockArt's bar)
  const a = Math.atan2(y1 - y0, x1 - x0), b = PCR.art.bar, ux = Math.cos(a + Math.PI / 2) * b, uy = Math.sin(a + Math.PI / 2) * b;
  ctx.beginPath(); ctx.moveTo(x1 + ux, y1 + uy); ctx.lineTo(x1 - ux, y1 - uy); ctx.stroke();
}
function pcrRunArtDraw(all) {   // (world space) all = the whole whiteboard before the snap, else only his own line; colored-pencil dashes like drawRoute, seeded by each man's number
  const A = PCR_ART, off = FOOT - 2, K = PCR.art, hl = PCR.game.hl, P = PCR_ART_P;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (all && A.cn > 1) {   // the carrier's bold arrow
    ctx.strokeStyle = ctx.fillStyle = rb.color || RB_COLOR; ctx.lineWidth = K.wRun;
    P.length = 0; for (let i = 0; i < A.cn; i++) P.push(A.C[i * 2], A.C[i * 2 + 1] + off);
    ctx.beginPath(); penDash(P, (rb.num | 0) * 31 + 7, 24, 14, 2); ctx.stroke();
    const n = A.cn - 1, bx = A.C[n * 2], by = A.C[n * 2 + 1] + off, a = Math.atan2(by - off - A.C[n * 2 - 1], bx - A.C[n * 2 - 2]), h = K.head;
    ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * h, by + Math.sin(a) * h); ctx.lineTo(bx + Math.cos(a + 2.5) * h, by + Math.sin(a + 2.5) * h); ctx.lineTo(bx + Math.cos(a - 2.5) * h, by + Math.sin(a - 2.5) * h); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < A.n; i++) {
    const o = i * PCR_ART_N, own = A.L[o] === 1; if (!all && !own) continue;
    const x0 = A.L[o + 1], y0 = A.L[o + 2] + off, vx = A.L[o + 3], vy = A.L[o + 4] + off, x1 = A.L[o + 5], y1 = A.L[o + 6] + off, nx = A.L[o + 7], ny = A.L[o + 8] + off, via = vx === vx, sd = (A.L[o + 9] | 0) * 31 + 3;
    ctx.strokeStyle = own ? hl : recs[0] ? recs[0].color : '#ffffff'; ctx.lineWidth = own ? K.wMine : K.w;
    P.length = 0; P.push(x0, y0); if (via) pcrArtQuad(P, x0, y0, vx, vy, x1, y1); else P.push(x1, y1);
    ctx.beginPath(); penDash(P, sd, 18, 12, 2); ctx.stroke();
    pcrArtT(via ? vx : x0, via ? vy : y0, x1, y1);
    if (nx === nx) { const mx = (x1 + nx) / 2, my = (y1 + ny) / 2 - K.hop, ex = x1 + (nx - x1) * 0.6, ey = y1 + (ny - y1) * 0.6; P.length = 0; P.push(x1, y1); pcrArtQuad(P, x1, y1, mx, my, ex, ey); ctx.beginPath(); penDash(P, sd + 11, 14, 10, 2); ctx.stroke(); pcrArtT(mx, my, ex, ey); }
    if (own) { penRingHatch(x1, y1 + K.ring * 0.2, K.ring, K.ring * 0.5, hl, sd); penEllipse(x1, y1 + K.ring * 0.2, K.ring, K.ring * 0.5, sd); ctx.stroke(); }
  }
  ctx.restore();
}
const pcrBlocking = r => state === 'run' && !!runner && runner !== r;   // (a teammate has the ball: he is blocking)
function pcrBlockTgt(me) {   // the man he should block now: his assignment, else the nearest free defender between him and the carrier inside PCR.art.range
  const a = me.assign; if (a && (back7.indexOf(a) >= 0 || dl.indexOf(a) >= 0) && a.action !== 'down') return a;
  const c = runner; if (!c || c === me) return null;
  let best = null, bd = PCR.art.range * YD;
  for (let i = 0; i < back7.length + dl.length; i++) { const d = i < back7.length ? back7[i] : dl[i - back7.length]; if (d.action === 'down' || (d.blockers && d.blockers.length)) continue;
    if ((d.x - me.x) * (c.x - me.x) + (d.y - me.y) * (c.y - me.y) < 0 && dist(d, c) > dist(me, c)) continue;   // (not between him and the carrier)
    const q = dist(me, d); if (q < bd) { bd = q; best = d; } }
  return best;
}
function pcrBlockLive(me) {   // (world space, the live play while he blocks) a hashed pencil line from his feet to his man, the block mark and the target ring
  const d = pcrBlockTgt(me); if (!d) return;
  const off = FOOT - 2, hl = PCR.game.hl, sd = (me.num | 0) * 17 + 5, K = PCR.art;
  ctx.save(); ctx.strokeStyle = hl; ctx.lineWidth = K.wMine; ctx.lineCap = 'round';
  ctx.beginPath(); penDashLine(me.x, me.y + off, d.x, d.y + off, sd, OVL_DASH.dash, OVL_DASH.gap, OVL_DASH.amp); ctx.stroke();
  pcrArtT(me.x, me.y + off, d.x, d.y + off);
  penEllipse(d.x, d.y + FOOT, K.ring, K.ring * 0.5, sd + 3); ctx.stroke();
  ctx.restore();
}
let pcrRingN = 0;   // (painted frames with your ring: the checks read it)
function pcrRingDraw(carrierNow) {   // (08 draw, world space) the yellow ring is always on your Career player: before the snap (a receiver: the QB's PASS circle is his) and every live state; a receiver's route stays drawn through the live play
  if ((rec && rec.replaying) || (ONL.on)) return;
  const pre = state === 'pre', live = PCR_LIVE.has(state) || state === 'kickoff' || state === 'punt';
  if (!(pre || live) || (pre && (fourthPending || patMode === 'choose' || pcr.pos === 'QB'))) return;
  const r = pcrMineR();
  const me = pcrMineP(qb) ? qb : r || (runner && pcrMineP(runner) ? runner : null) || (carrierNow && pcrMineP(carrierNow) ? carrierNow : null) || (kickoffPlay && pcrMineP(rb) ? rb : null);   // (a kick return: the returner is you before the catch too)
  if (!me) return;
  const c = PCR.game.hl;
  if (!pre && PCR_LIVE.has(state) && !pcrWrHas()) { if (me === r && (isRunPlay || pcrBlocking(r))) pcrBlockLive(r); else if (me === qb && pcrRunCall() && state === 'run' && runner !== qb) pcrBlockLive(qb); else if (me === r) { const G = pcrWG(); drawRoute(me, c, G.sx, G.sy); } }   // (blocking: a live line to the man he should block now; else his route as it was at the snap)
  if (!ringFree(me)) return;
  ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 5; penRingHatch(me.x, me.y + FOOT, PICK_R * 0.85, PICK_R * 0.42, c, 23); penEllipse(me.x, me.y + FOOT, PICK_R * 0.85, PICK_R * 0.42, 23); ctx.stroke(); ctx.restore();
  pcrRingN++;
}
function pcrPlace(slots, picks) {   // (placeRoster, your team) a receiver in this snap's personnel lines up at the top wide receiver spot (smallest world y); in a key drive he is in every snap's personnel
  if (!pcrWrOn()) return;
  const me = pcrMe(); if (!me || isOut(me)) return;
  const at = picks.indexOf(me); if (at < 0 && !pcr.col) return;
  let best = -1, alt = -1;
  for (let i = 0; i < slots.length; i++) {
    const p = slots[i][0], g = slots[i][1]; if (!p || !recs.includes(p)) continue;
    if (g === 'WR' && (best < 0 || p.y < slots[best][0].y)) best = i;
    if (g === 'TE' && !p.fb && (alt < 0 || p.y < slots[alt][0].y)) alt = i;
  }
  if (best < 0) best = alt;
  if (best < 0 || best === at) return;
  const was = picks[best]; picks[best] = me; if (at >= 0) picks[at] = was;
}
function pcrKeysToK() {   // the ball just became yours: the keys you are holding steer the catch / the run (re-owned to keys, never written)
  for (const src of ['kb', 'touch']) { const M = HELD[src]; for (const p in M) { const h = M[p]; if (h.d && !h.k) { h.k = h.d; delete h.d; } } }
  heldSync();
}
function pcrWrTick(dt) {
  if (pcrColTick() || pcrStTick()) return;
  pcrArtTick();
  const G = pcr.g, me = pcrMe();
  pcrGrTick(G, G.on ? pcrMineR() : null, dt);
  if (state === 'pre') {
    G.tallied = false; G.relT = null; G.brkT = null;
    if (pcrPreSim()) return;
    G.cont = false;   // (back on the field: CONTINUE's fast sim is over)
  } else if (G.snapT == null) { G.snapT = clock; G.d3 = down === 3; }
  if (state === 'pre') G.snapT = null;
  aiOffense(dt);   // (the computer QB: the call, the snap, the reads, the hand-off and the back)
  if (PCR_TUT.live) pcrTutTick(dt);
  if (pcrWrHas()) { for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false; heldSync(); }   // (yours to run: the computer lets go)
  if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(G.on); pcrCallDone(); }
  const w = pcrWrWatch(); if (w && !G.watch) pcrKeysToD(); else if (!w && G.watch && pcrWrHas()) pcrKeysToK(); G.watch = w;
}
function pcrWrKey(code) {   // E / F / R (keyboard, or the touch taps through tkey); true = taken
  if (!pcrWrAny() || (rec && rec.replaying) || paused) return false;
  const G = pcrWG(), t = pcrTier();
  if (code === 'KeyF' && pcrCfOpen()) { pcrCallFor(); return true; }
  if (code === 'Space' && state === 'pre') { pcrReady(); return true; }
  if (code === 'KeyR' && state === 'pre') { const r = pcrMineR(); const tl = pcrTutCur() && pcrTutCur().id === 'reroute'; if (r && (t.route || tl) && !G.routeDone) { G.routeDone = runPid; hotRoute(r); pcrTutDid('reroute'); } return true; }
  if (code === 'KeyE' && G.snapT != null && (state === 'drop' || state === 'pocket')) {
    if (G.relT == null && clock - G.snapT <= PCR.wr.relWin * 2) G.relT = clock - G.snapT; else { G.brkT = clock; pcrTutDid('cut'); }
    return true;
  }
  return false;
}
function pcrSnapHeld() {   // (snap / pcrReady) a held lesson other than 'ready' is up: the snap waits for it
  const s = pcrTutCur(); return !!(s && s.hold && s.id !== 'ready' && pcrTutShowNow(s));
}
function pcrReady() {   // SPACE / READY before the snap: the computer QB's wait ends now
  if (pcrSnapHeld()) return;
  if (!ai || ai.snapped || ai.t >= ai.wait) return;
  pcrTutDid('ready');
  ai.wait = ai.t;
}
const pcrCfOpen = () => state === 'pre' || state === 'drop' || state === 'pocket';   // (CALL FOR IT: any time before the ball is thrown)
function pcrCallFor() {   // CALL FOR IT: never refused. The trust tier's calls a game get the full weight, any past them a smaller one; the top tier's once-a-drive ask is a sure look
  const G = pcrWG(), t = pcrTier(); if (G.cf === runPid) return;
  { const r = pcrMineR(); G.cfSep = state === 'pre' || !r ? -1 : pcrGrSep(r); }   // (how open he is at the call; called before the snap = read at the throw)
  if (G.free) { G.cf = runPid; G.cfSure = false; G.cfLow = false; showTopCallout('CALL FOR IT'); return; }   // (a drill: always the full weight)
  G.cfN = G.cfN || 0;
  const sure = t.target && G.sureDrive !== G.drives, tl = pcrTutDid('callfor');
  if (sure) G.sureDrive = G.drives; else G.cfN++;
  G.cf = runPid; G.cfSure = sure; G.cfLow = !sure && !tl && G.cfN > (t.callFor || 0); showTopCallout(sure ? 'GET ME THE BALL' : 'CALL FOR IT');
}
function pcrCallDone() {   // (after the play: a called-for ball that fell or was picked costs trust)
  const G = pcr.g; if (G.cf !== runPid) return;
  G.cf = null;
  const me = pcrMe(); if (tgt && tgt.src === me && !(playCatcher && playCatcher.src === me)) pcrGrMark('cfFall');
}
function pcrSureR() {   // (aiTarget) the receiver the QB reads alone: yours on a pass-play catch lesson or a sure CALL FOR IT, else null
  if (!pcrWrAny()) return null;
  const s = pcrTutCur(), G = pcrWG();
  return (s && s.play === 'pass' && s.see && pcr.pos !== 'QB') || (G.cf === runPid && G.cfSure) ? pcrMineR() : null;
}
// (aiTarget: your weight when you called for it; 0 for everyone else and outside a Career)
function pcrTgtK(r) {
  if (!pcrWrAny() || r.src !== pcrMe()) return 0;
  const q = qb && qb.src, c = q && pcr.chem ? (pcr.chem[q.name] || 0) / 100 : 0;
  return PCR.wr.chemW * c + (pcrWG().cf === runPid ? (pcrWG().cfSure ? PCR.wr.sureW : pcrWG().cfLow ? PCR.wr.callLowW : PCR.wr.callW) : 0);
}
function pcrChemK(P) {   // (throwBall's spray: your REPS with the man it is thrown to)
  if (!pcrOn() || !pcr.chem || pcr.pos !== 'QB' || !P || P.src !== pcrMe() || !tgt || !tgt.src) return 1;
  return 1 - PCR.chem.spray * (pcr.chem[tgt.src.name] || 0) / 100;
}
// (relDecide: your timed release; 0 = no press, never pressed, or not you)
function pcrRelK(r) {
  if (!pcrWrAny() || r.src !== pcrMe()) return 0;
  const t = pcrWG().relT; if (t == null) return 0;
  return t <= PCR.wr.relWin ? PCR.wr.relK * pcrPerkK(r, 'wrRelease') : -PCR.wr.relK / 2;
}
// (runRoute at a cut: x the speed it loses; E pressed inside the window just before it = a sharper cut)
function pcrBrkK(r) {
  if (!pcrWrAny() || r.src !== pcrMe() || pcrWG().brkT == null) return 1;
  const win = pcrPerkK(r, 'wrBreak') * PCR.wr.brkWin + PCR.wr.brkAgi * Math.max(0, (r.src.raw.agi || 9) + (r.src.raw.awr || 9) - 18), d = clock - pcrWG().brkT;
  pcrWG().brkT = null;
  return d >= 0 && d <= win ? PCR.wr.brkK : 1;
}
const pcrRetLive = () => pcrWrOn() && !!pcrMe() && kickReturner(season.team) === pcrMe();   // (a kick to your team: you return it live when you are the returner the kick unit sends back, tagged or the fastest; kickReturner skips a hurt man)
// touch: a tap on the field = E (the release / the cut), CALL FOR IT is its own button before the snap; each acts on its release (every end path clears the press)
let pcrTap = null;
const PCR_CF_BTN = { x: 24, y: 480, w: 200, h: 64 }, PCR_RDY_BTN = { x: 240, y: 480, w: 160, h: 64 };
function pcrWrDown(e, p) { if (!pcrWrAny() || (rec && rec.replaying) || paused || pcrWrHas()) return false; pcrTap = { id: e.pointerId, p }; return true; }
function pcrWrUp(e) {
  const T = pcrTap; if (!T || T.id !== e.pointerId) return; pcrTap = null;
  if (!pcrWrAny()) return;
  if (pcrCfOpen() && inBtn(T.p, PCR_CF_BTN)) pcrWrKey('KeyF');   // (before the tap-anywhere E: live until the throw)
  else if (state === 'pre') { if (inBtn(T.p, PCR_RDY_BTN)) pcrWrKey('Space'); else if (pcrTier().route) { const r = pcrMineR(); if (r && inCircle(T.p, r)) pcrWrKey('KeyR'); } }
  else pcrWrKey('KeyE');
}
const pcrWrCancel = e => { if (pcrTap && pcrTap.id === e.pointerId) pcrTap = null; };
canvas.addEventListener('pointerup', pcrWrUp);
canvas.addEventListener('pointercancel', pcrWrCancel);
canvas.addEventListener('lostpointercapture', pcrWrCancel);
function pcrWrCardDraw() {   // the call before the snap, on the tutorial's yellow sticky note; CALL FOR IT stays up (touch) until the throw
  if (!pcrWrAny() || (rec && rec.replaying) || paused || !pcrCfOpen() || (state !== 'pre' && pcrWG().snapT == null)) return;
  const G = pcrWG(), t = pcrTier(), r = pcrMineR();
  if (!r) return;   // (a snap you are not in is simmed: pcrSimPlay)
  if (state === 'pre' && pcrCallReady()) {
    const run = pcrArtLive(), N = PCR_NOTE.wr, film = pcrFilmTip(), rn = run ? '' : pcrRouteName(r);
    if (N.run !== run || N.rn !== rn || N.job !== PCR_ART.job || N.film !== film || N.rt !== !!t.route || N.sch !== rb.scheme) {
      N.run = run; N.rn = rn; N.job = PCR_ART.job; N.film = film; N.rt = !!t.route; N.sch = rb.scheme; N.sig = '';
      const sc = SCHEMES[rb.scheme], rows = run ? [[`RUN: ${sc ? sc.name : 'HANDOFF'}`, 'head'], [PCR_ART.job || '', '']] : [[`ROUTE: ${rn}`, 'head']];
      if (film) rows.push([film, 'film']);
      rows.push([TOUCH ? 'CALL FOR IT  /  READY' : `F: CALL FOR IT${t.route ? '  R: ROUTE' : ''}  SPACE: READY`, 'keys']);
      pcrNoteSet(N, N, rows);
    }
    PCR_STACK.y = pcrNoteDraw(N, pcrNoteX());
  }
  if (state === 'pre') {
    if (TOUCH) menuBtn(PCR_RDY_BTN, 'READY', IN_GAME_PAPER.white, 18, null, !!ai && !ai.snapped && ai.t < ai.wait);
  }
  if (TOUCH) menuBtn(PCR_CF_BTN, G.cf === runPid ? 'CALLED' : 'CALL FOR IT', G.cf === runPid ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.white, 18);
}

// --- player career: key drive tutorial
// The first key drive of a position's Career is its tutorial (account keys pocketPasser.pcrTutWR / pcrTutQB, set when that drive ends): one lesson a snap,
// drawn with the field tutorial's pieces (ftNote, coldPrompt, ftRing, ghostDraw) but its own step list (ftOn() is off in a key drive). A step: id, its
// words (laptop / touch), when it may show (pre / live / a test), how it passes (a timer, or pcrTutDid(id) from the input it teaches, or the play's end),
// see = what he must do for a 'end' lesson to pass (seen any time in the play, else it comes back next snap), hold = the snap waits for it, slow = live slow motion (ftSlowK). Esc or a held press on the note skips it all. Until the last lesson the drive cannot
// end: a score or a turnover puts the ball back at the drive's start (same clock and score; fourth down is played, the offense goes for it); the drive that counts starts after it.
// A position's table: pre = the quiet field's beats before the first real snap (pcrTutQuiet: his QB and one receiver, no defense, no clock; NOW THE REAL
// THING moves on at the next dead ball), drive = the lessons that need a defense. A new position (RB) is one more table.
const PCR_TUT_S = {
  WR: {
    pre: [
      { id: 'you', w: "That's you. Yellow ring.", when: 'pre', pass: 'timer', hold: true, ring: 'me' },
      { id: 'route', w: 'Yellow line. Your route.', when: 'pre', pass: 'timer', hold: true, ring: 'me' },
      { id: 'ready', w: 'Ready? Press SPACE.', wt: 'Ready? Tap READY.', when: 'pre', pass: 'did', hold: true, kL: 'keys', keys: ['Space'], lab: 'SPACE', kT: 'press', at: 'ready', labT: 'READY' },
      { id: 'move', w: 'Now run. Go anywhere.', when: 'live', pass: 'did', slow: true, kL: 'keys', keys: ['KeyW', 'KeyA', 'KeyS', 'KeyD'], lab: 'MOVE', kT: 'joystick', labT: 'MOVE' },
      { id: 'catch', w: "Ball's coming. Catch it.", when: 'catch', pass: 'end', see: () => !!(playCatcher && pcrMineP(playCatcher)), slow: true, ring: 'me', play: 'pass' },
      { id: 'callfor', w: 'Want it? Press F.', wt: 'Want it? Tap CALL FOR IT.', when: 'pre', pass: 'did', hold: true, kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'cf', labT: 'TAP' }],
    drive: [
      { id: 'jump', w: 'High ball? W to go up.', wt: 'High ball? Swipe UP to leap.', when: 'catch', pass: 'end', see: () => pcrTutCm(/jump/i), ft: true, slow: true, kL: 'keys', keys: ['KeyW'], lab: 'W', play: 'pass' },
      { id: 'block', w: 'Run play. Block him.', when: 'run', pass: 'end', see: () => { const r = pcrMineR(); return !!r && pcrBlockOn(r); }, ring: 'foe', play: 'run' },
      { id: 'cut', w: 'At the break, press E.', wt: 'Tap at the break.', when: 'live', pass: 'did', slow: true, kL: 'keys', keys: ['KeyE'], lab: 'E', play: 'pass' },
      { id: 'runcatch', w: 'Room to run? A: catch in stride.', wt: 'Room to run? Swipe FORWARD.', when: 'catch', pass: 'end', see: () => !!(tgt && pcrMineP(tgt) && tgt.runCatch), ft: true, slow: true, kL: 'keys', keys: ['KeyA'], lab: 'A', play: 'pass' },
      { id: 'onehand', w: 'Out of reach? D: one hand.', wt: 'Out of reach? Swipe BACK.', when: 'catch', pass: 'end', see: () => pcrTutCm(/one/i), ft: true, slow: true, kL: 'keys', keys: ['KeyD'], lab: 'D', play: 'pass' },
      { id: 'reroute', w: 'New route? Press R.', wt: 'New route? Tap yourself.', when: 'pre', pass: 'did', hold: true, kL: 'keys', keys: ['KeyR'], lab: 'R', kT: 'press', at: 'me', labT: 'TAP' }] },
  QB: {
    pre: [
      { id: 'qcall', w: 'Coach calls it. Read the card.', when: 'pre', pass: 'timer', hold: true, card: true },
      { id: 'qsnap', w: 'Drag back to snap.', when: 'pre', pass: 'snap', ft: true, ghost: 'pass', play: 'pass' },
      { id: 'qthrow', w: 'Let go to throw.', when: 'pocket', pass: 'throw', ft: true, slow: true, play: 'pass' },
      { id: 'qbullet', w: 'Right-click for a bullet.', wt: 'Tap while dragging: bullet.', when: 'pre', pass: 'throw', ft: true, ghost: 'bullet', play: 'pass' }],
    drive: [
      { id: 'qscram', w: "Pocket's gone? Run!", when: 'pocket', pass: 'end', see: () => state === 'run' && runner === qb, ft: true, play: 'pass' },
      { id: 'qaway', w: 'Nobody open? Throw it away.', when: 'pocket', pass: 'end', see: () => state === 'flight' && ballLandsOut(), ft: true, play: 'pass' },
      { id: 'qtrust', w: 'Good plays earn trust.', when: 'pre', pass: 'timer', hold: true, card: true },
      { id: 'qcont', w: 'CONTINUE skips the sideline wait.', when: 'pre', pass: 'timer', hold: true }] }
};
const pcrTutCm = re => !!(tgt && pcrMineP(tgt) && re.test(tgt.catchMode || ''));   // (the catch-type lessons: his catch mode this throw)
const PCR_TUT = { live: false, fin: false, pos: '', L: null, i: 0, t: 0, t0: -1, slo: 0, s: null, shown: false, did: false, pre: false, toDrive: false };
const pcrTutKey = pos => 'pocketPasser.pcrTut' + pos;
function pcrTutDone(pos) { try { return localStorage.getItem(pcrTutKey(pos)) === '1'; } catch (e) { return false; } }
function pcrTutSet(pos) { try { localStorage.setItem(pcrTutKey(pos), '1'); } catch (e) {} }
const pcrTutCur = () => PCR_TUT.live && !PCR_TUT.fin && !PCR_TUT.toDrive ? PCR_TUT.L[PCR_TUT.i] : null;
const pcrTutFt = () => { try { return localStorage.getItem(FT_KEY) === '1'; } catch (e) { return false; } };   // (an account that did the field tutorial skips the ft lessons)
function pcrTutStart(pos) {   // (pcrColDrive, after its reset: key drive 1 while this position's tutorial is not done) the quiet field first, then the drive
  const T = PCR_TUT, ft = pcrTutFt();
  T.live = true; T.fin = false; T.pos = pos; T.L = PCR_TUT_S[pos].pre.filter(s => !(s.ft && ft)); T.i = 0; T.t = 0; T.t0 = -1; T.slo = 0; T.shown = false; T.did = false; T.toDrive = false;
  T.s = { q: game.quarter, secs: game.secs, blue: game.blue, red: game.red, los: los, ltg: lineToGain };
  T.pre = T.L.length > 0;
  if (T.pre) { pcrTutQuiet(); pcrTutRespot(''); } else pcrTutDrive();
}
function pcrTutQuiet() {   // the quiet field: the 'pair' 1v1 stage (12 ooSetup) = his QB and one receiver (a receiver Career: him), every rep from the drive's spot
  oo = { mode: 'pair', bench: [], force: {}, defOn: false, play: 'pass', target: null, cfg: null, quiet: true, los: PCR_TUT.s.los, who: pcr.pos === 'QB' ? null : pcrMineR };
}
function pcrTutDrive() {   // the quiet field is done: the real drive from its start, with the lessons that need a defense
  const T = PCR_TUT; T.pre = false; T.toDrive = false; T.i = 0; T.t = 0; T.t0 = -1; T.shown = false; T.did = false;
  T.L = PCR_TUT_S[T.pos].drive.filter(s => !(s.ft && pcrTutFt()));
  if (oo && oo.quiet) oo = null;
  pcrTutRespot('NOW THE REAL THING');
  if (!T.L.length) pcrTutFin();
}
function pcrTutOff() { const T = PCR_TUT; T.live = false; T.fin = false; T.slo = 0; T.pre = false; T.toDrive = false; if (oo && oo.quiet) oo = null; }   // (pcrColEnd, leaving: the key is set only by pcrTutFin, so an unfinished tutorial drive starts over next time)
const pcrTutLock = () => PCR_TUT.live && !PCR_TUT.fin;   // (a teaching drive: no SIM, no fast CONTINUE)
function pcrTutNext() {
  const T = PCR_TUT; T.i++; T.t = 0; T.t0 = -1; T.shown = false; T.did = false;
  if (ai && state === 'pre' && !ai.snapped) { ai.wait = ai.t + PCR.tut.after; ai.pre = null; PCR_ART.t = -1e9; }   // (a lesson that held the snap lets it go after a beat; its play is called again)
  if (T.i < T.L.length) return;
  if (T.pre) { T.toDrive = true; T.i = T.L.length - 1; T.shown = false; return; }   // (pcrTutTick moves to the drive at the next dead ball)
  pcrTutFin();
}
function pcrTutFin() {
  const T = PCR_TUT;
  T.fin = true; T.slo = 0;
  if (pcrCol) { pcrCol.b0 = game.blue; pcrCol.to = false; pcrCol.touch = false; }   // (the drive that counts starts now)
  pcrTutSet(T.pos);   // (every lesson passed: the only place the account key is written)
}
function pcrTutDid(id) { const s = pcrTutCur(); if (!s || s.id !== id || s.pass !== 'did') return false; pcrTutNext(); return true; }
const pcrTutPlay = () => { const s = pcrTutCur(); return s && s.play || null; };   // (aiWantsRun: the lesson's play call)
function pcrTutShowNow(s) {   // may this step's prompt be up now?
  const live = PCR_LIVE.has(state);
  if (s.when === 'pre') return state === 'pre' && !fourthPending && patMode === null;
  if (s.when === 'live') return live && !pcrWrHas();
  if (s.when === 'pocket') return state === 'drop' || state === 'pocket';
  if (s.when === 'catch') return state === 'flight' && pcrWrHas();
  if (s.when === 'run') return live && isRunPlay && !pcrWrHas();
  return false;
}
function pcrTutRespotDue() {
  const X = pcrCol; if (!X) return false;
  return game.over || state === 'kickoff' || state === 'sim' || (state === 'done' && playSettled() && (game.blue !== X.b0 || X.to));
}
function pcrTutRespot(say = 'BACK TO THE SPOT') {   // (pcrColTick, before the last lesson; the quiet field's start and end) the ball goes back to the drive's start, same clock and score
  const S = PCR_TUT.s, X = pcrCol;
  celebReset(); rec = null; simGame = false; sim = null;
  game.over = false; game.quarter = S.q; game.secs = S.secs; game.blue = S.blue; game.red = S.red; game.kickPending = null;
  patMode = null; fourthPending = false; patNext = false; kickoffNext = false; tryFlip = null; pendingSim = null; X.to = false; X.b0 = S.blue; pcrStWait = false;
  nextLos = S.los; nextDown = 1; nextLtg = S.ltg;
  state = 'done'; reset(); if (say) showTopCallout(say);
}
function pcrTutTick(dt) {   // (pcrWrTick / pcrQbTick after the computer's step)
  const T = PCR_TUT, s = pcrTutCur();
  const up = !!s && pcrTutShowNow(s), slow = !!(s && s.slow && up && PCR_LIVE.has(state));
  T.slo = slow ? Math.min(1, T.slo + dt / ftSlowK() / PCR.tut.slowS) : Math.max(0, T.slo - dt / ftSlowK() / PCR.tut.slowS);
  if (T.toDrive && (state === 'pre' || (state === 'done' && playSettled()))) { pcrTutDrive(); return; }
  if (T.pre) { game.quarter = T.s.q; game.secs = T.s.secs; }   // (the quiet field runs no clock)
  if (!s) return;
  if (up) { if (!T.shown) { T.shown = true; T.t0 = uiNow(); } T.t += dt / ftSlowK(); }
  if (state === 'pre') T.did = false; else if (s.see && T.shown && !T.did && s.see()) T.did = true;
  if (s.hold && state === 'pre' && ai && !ai.snapped && !fourthPending) ai.wait = ai.t + 99;   // (the snap waits for the lesson)
  if (s.pass === 'timer' && up && T.t >= PCR.tut.readS) pcrTutNext();
  else if (s.pass === 'snap' && T.shown && state !== 'pre') pcrTutNext();
  else if (s.pass === 'throw' && T.shown && (state === 'flight' || state === 'done')) pcrTutNext();
  else if (s.pass === 'end' && T.shown && state === 'done') { if (!s.see || T.did) pcrTutNext(); else T.shown = false; }
}
// (draw(), screen space, after the call cards) the note at the top left, the prompt on the thing to press, the ring on the man to watch
const PCR_TUT_PT = { x: 0, y: 0 }, PCR_TUT_O = { t: 0, label: '', keys: null, dir: [0, -1], r: 60, labelAt: null }, PCR_TUT_NB = { x: 24, y: 0, w: 330, h: 120 };
function pcrTutScr(p) { const z = camZ(); PCR_TUT_PT.x = W / 2 + MIRROR * (p.x - camX) * z; PCR_TUT_PT.y = viewCenterY() + (p.y - camY) * z; return PCR_TUT_PT; }
function pcrTutDraw() {
  const T = PCR_TUT, s = pcrTutCur();
  if (!s || !T.shown || !pcrTutShowNow(s) || paused || (rec && rec.replaying)) return;
  const d0 = ctxDepth, touch = coldTouch(), B = PCR_TUT_NB;
  B.y = TOP_BAR + 70;
  try {
    menuMoving = true;
    const me = pcr.pos === 'QB' ? qb : pcrMineR();
    if (s.ghost) { const gt = ghostTick(s.ghost, T.t0); if (gt >= 0) ghostDraw(s.ghost, gt); }
    if (s.ring === 'me' && me) ftRing(me);
    if (s.ring === 'foe' && me) { let f = null, fd = 1e9; for (let i = 0; i < back7.length; i++) { const d = back7[i], q = dist(d, me); if (q < fd) { fd = q; f = d; } } if (f) ftRing(f); }
    if (s.card) { const C = PCR.game.card; ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.strokeRect(C.x - 6, C.y - 6, C.w + 12, C.h + 12); ctx.restore(); }
    ftNote(touch && s.wt ? s.wt : s.w, B.x, B.y);
    const kind = touch ? s.kT : s.kL; if (!kind) return;
    const O = PCR_TUT_O; O.t = T.t; O.label = touch ? (s.labT || s.lab) : s.lab; O.keys = kind === 'keys' ? s.keys : null; O.labelAt = null;
    let P = null;
    if (kind === 'keys') { const sk = s.keys.length === 1; PCR_TUT_PT.x = B.x + B.w / 2; PCR_TUT_PT.y = B.y + B.h + 36 + COLD.keycap * (sk ? 0.5 : 1.1); P = PCR_TUT_PT; }   // (below the note)
    else if (kind === 'joystick') { PCR_TUT_PT.x = 170; PCR_TUT_PT.y = H - 150; P = PCR_TUT_PT; O.dir[0] = Math.sin(T.t * 2); O.dir[1] = -Math.cos(T.t * 2); }
    else if (s.at === 'ready') { const b = PCR_RDY_BTN; PCR_TUT_PT.x = b.x + b.w / 2; PCR_TUT_PT.y = b.y + b.h / 2; P = PCR_TUT_PT; }
    else if (s.at === 'cf') { const b = PCR_CF_BTN; PCR_TUT_PT.x = b.x + b.w / 2; PCR_TUT_PT.y = b.y + b.h / 2; P = PCR_TUT_PT; }
    else if (s.at === 'me' && me) P = pcrTutScr(me);
    if (P) coldPrompt(kind, P, O);
  } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); }
}
// --- player career: position battles
// The franchise's weekly battle roll (BATTLE.chance, its starter-vs-backup pair rule) for your own group, only pairs with you in them; the week's battle
// is kept on pcr.wk.bat (a reload keeps the popup). PLAY = the battle's reps with you as the played side (a receiver as the receiver: pcrDrillCast), SIM
// = the franchise roll. Results are the franchise's (pracBattleSettle: who won, the depth chart, history, news), but your own win pays PCR.battle.xp
// instead of the boost; a win / loss moves DEPTH BATTLE and trust a little. None while hurt, in the offseason, or the preseason battle's week.
function pcrBatRoll() {   // (pcrHomeIn) once a week
  const W = pcrWk(), me = pcrMe();
  if (W.batR || !me || season.offseason || season.week <= 1 || season.week > SEASON_WEEKS || isOut(me) || (me.inj && me.inj.weeks > 0)) return;
  W.batR = 1;
  if (!PCR.battle.force && Math.random() >= BATTLE.chance) return;
  const R = ROSTER[season.team] || [], st = startersOf(season.team), mineA = st.has(me), L = [];
  for (let i = 0; i < R.length; i++) { const s = R[i]; if (s !== me && s.group === me.group && !isOut(s) && st.has(s) !== mineA && Math.abs(s.stars - me.stars) <= BATTLE.gap) L.push(s); }
  if (!L.length) return;
  const o = L[Math.floor(Math.random() * L.length)];
  W.bat = { g: me.group, a: (mineA ? me : o).name, b: (mineA ? o : me).name, yr: LEAGUE.year, done: false };
}
const pcrBatFoe = () => { const x = pcrWk().bat, me = pcrMe(); if (!x || !me) return null; const n = x.a === me.name ? x.b : x.a; return (ROSTER[season.team] || []).find(s => s.name === n) || null; };
function pcrBatGo(play) {   // POSITION BATTLE: PLAY (the reps) or SIM (the roll)
  const W = pcrWk(), x = W.bat, bt = x && !x.done ? pracBattleOf(x) : null;
  if (!bt) { if (x) x.done = true; return; }
  const T = BAT_REPS[bt.g], side = bt.a.me ? 'a' : 'b';
  if (play && T && T[2]) {
    const wa = pracBattleW(bt.a), wb = pracBattleW(bt.b); bt.p0 = wa + wb > 0 ? wa / (wa + wb) : 0.5; bt.play = side; bt.x = x;
    const drills = [];
    for (let k = 0; k < BATTLE.rep.n; k++) for (const sd of ['a', 'b']) drills.push(pracBatDrill(bt, sd, sd === side));
    pcr.drillKind = 'bat'; pcr.drillId = null;
    if (pracDrillBegin(OFF_GROUPS.includes(bt.g) ? 'off' : 'def', 'quick', drills, bt, true)) return;
  }
  pcrBatClose(bt, null, null);
}
function pcrBatDone(P, left) {   // (pracDrillEnd of a Career battle) back home; LEAVE = still open; else the side ahead wins
  results.screen = 'pcrhome';
  if (left) return null;
  const bt = P.bat, win = pracBatLead(P) >= 0 ? bt.a : bt.b;
  chore('pcrBattle', () => { pcrBatClose(bt, win, P); return false; });
  return null;
}
function pcrBatClose(bt, winner, P) {
  const W = pcrWk(); if (W.bat) W.bat.done = true;
  const rec = pracBattleSettle(bt, winner, false); rec.by = P ? 'play' : 'coin';
  const me = pcrMe(), won = !!me && rec.win === me.name, B = PCR.battle;
  pcrDepth(won ? B.dep : -B.dep); pcrTrust(won ? B.trust : -B.trust);
  showTopCallout(won ? 'YOU WON THE BATTLE' : 'YOU LOST THE BATTLE');
  autoPromote(season.team); recalcTeamStars(); autosaveSoon();
  return rec;
}
// --- player career: film room
// FILM opens its own page: a scouting card (the next opponent's defense as three pencil bars from tendOf: blitz, press, the shell), then three looks.
// A look = one real call from DEF_CALLS, picked by this opponent's tendencies, placed on a chalk board from the call's own jobs (j) over a fixed 2x2
// formation (filmPlace: the board's own spots, never the game's bodies or random numbers). The player names the coverage (covShow), the drops play as
// arrows, the right name is circled, the coach says the tell. Calls without a full j and disguised calls (noTell) are never shown. FILM XP x right answers.
const FILM = {
  board: { x: 200, y: 96, w: 880, h: 390 }, losK: 0.66, depthYd: 19, offYd: 7, fieldYd: 53.3, dropS: 1,
  off: { r1w: 6, r2w: 15, te: 31.5, r1s: 47, ol: [23.6, 25.1, 26.65, 28.2, 29.7], qb: 26.65, qbD: 5, rb: 29.2, rbD: 5 },   // (yd from the board's left sideline; the right side is the strength: its tight end)
  dl: [22.4, 25.4, 28, 31],
  sit: ['Prevent', 'Hail Mary', 'Short Yardage', 'Goal Line'],   // (situation-only calls: never a film look)
  roles: ['cbS', 'cbW', 'ss', 'fs', 'sam', 'mike', 'will'], strong: { cbS: 1, ss: 1, sam: 1, mike: 1 },
  w: { shell: 3, blitz: 1, pressK: 1.5, offK: 0.6 },   // pool weights: x shell = the call's shell is their usual one, blitz calls x tendOf's blitz x blitz, press corners x pressK / offK by their press tendency
  ch: (i) => ({ x: 200 + i * 300, y: 524, w: 280, h: 60 }), skip: { x: 790, y: 620, w: 230, h: 80 }
};
let pcrFilm = null;   // { k, st: 'card' | 'look', n, looks: [{ call, ch, right, pick, t }], ok }
const filmCallOk = (c, key) => !!c && !!c.j && !c.noTell && !FILM.sit.includes(key) && FILM.roles.every(r => c.j[r]);
function pcrFilmOpen() {   // (the home's FILM slot) a click: the looks are rolled here
  const k = pcrFilmOpp() || season.team, t = tendOf(k), W = FILM.w, keys = [], wts = [];
  for (const key in DEF_CALLS) {
    const c = DEF_CALLS[key]; if (!filmCallOk(c, key)) continue;
    let w = 1;
    if (c.sk === 'c0' && !t.c0) w = 0;
    if (c.sk === 'c' + t.shell) w *= W.shell;
    if (c.blitz) w *= t.blitz * W.blitz;
    const pr = c.j.cbS[0] === 'p'; w *= pr === !!t.press ? W.pressK : W.offK;
    if (w > 0) { keys.push(key); wts.push(w); }
  }
  const looks = [], seen = new Set();
  for (let n = 0; n < 3 && keys.length; n++) {
    let tot = 0; for (let i = 0; i < keys.length; i++) if (!seen.has(covShow(keys[i]))) tot += wts[i];
    let r = Math.random() * tot, pick = null;
    for (let i = 0; i < keys.length; i++) { if (seen.has(covShow(keys[i]))) continue; r -= wts[i]; if (r <= 0) { pick = keys[i]; break; } }
    if (!pick) break; seen.add(covShow(pick));
    const sk = DEF_CALLS[pick].sk, others = Object.keys(DEF_CALLS).filter(o => o !== pick && filmCallOk(DEF_CALLS[o], o) && covShow(o) !== covShow(pick));
    const far = others.filter(o => DEF_CALLS[o].sk !== sk), pool = far.length >= 2 ? far : others, ch = [pick];
    while (ch.length < 3 && pool.length) { const o = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (!ch.some(q => covShow(q) === covShow(o) || DEF_CALLS[q].sk === DEF_CALLS[o].sk && far.length >= 3)) ch.push(o); }
    for (let i = ch.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const q = ch[i]; ch[i] = ch[j]; ch[j] = q; }
    looks.push({ call: pick, ch, right: ch.indexOf(pick), pick: -1, t: 0 });
  }
  pcrFilm = { k, st: 'card', n: 0, looks, ok: 0 };
  results.screen = 'pcrfilm';
}
// one look's marks: [x yd across, depth yd off the ball (+ = defense), to x, to depth, kind 'z' zone | 'm' man | 'b' blitz] per role, filled into FILM_M
const FILM_M = {};
function filmPlace(call) {
  const c = DEF_CALLS[call], F = FILM, O = F.off, mid = F.fieldYd / 2, used = new Set();
  const sideRec = s => s > 0 ? [{ x: O.r1s, k: 'r1' }, { x: O.te, k: 'te' }] : [{ x: O.r1w, k: 'r1' }, { x: O.r2w, k: 'r2' }];
  const ys = (y, s, role) => {
    if (typeof y === 'number') return s > 0 ? F.fieldYd - y : y;
    if (y === 'm') return mid;
    if (Array.isArray(y)) return mid + (role === 'mike' ? 1 : s) * y[1];
    const L = sideRec(s);
    if (y === 'r1o') return L[0].x + (s > 0 ? 1 : -1);
    if (y === 'ap') return s > 0 ? (O.te + O.ol[4]) / 2 : (O.r2w + O.ol[0]) / 2;
    if (y === 'best') return O.r1s;
    const i = { r1: 0, r2: 1, r3: 1 }[y]; return L[Math.min(L.length - 1, i || 0)].x;
  };
  const tgt = (t, s) => {
    for (const a of String(t).split('|')) {
      const L = sideRec(s), m = a === 'best' ? { x: O.r1s, k: 'best', id: 's-r1' } : a === 'te' ? { x: O.te, id: 's-te' } : a === 'any' ? null : (() => { const r = L.find(q => q.k === a) || L[a === 'r1' ? 0 : 1]; return r && { x: r.x, id: (s > 0 ? 's-' : 'w-') + r.k }; })();
      if (m && !used.has(m.id)) { used.add(m.id); return m; }
      if (a === 'any') { if (!used.has('rb')) { used.add('rb'); return { x: O.rb, id: 'rb', back: true }; } for (const q of [...sideRec(s), ...sideRec(-s)]) { const id = (q.x > mid ? 's-' : 'w-') + q.k; if (!used.has(id)) { used.add(id); return { x: q.x, id }; } } }
    }
    return null;
  };
  for (const role of F.roles) {
    const j = c.j[role], s = F.strong[role] ? 1 : -1, M = FILM_M[role] || (FILM_M[role] = [0, 0, 0, 0, 'z', 0]);
    M[5] = 0;
    if (j[0] === 'z') { M[0] = ys(j[2], s, role); M[1] = j[1]; M[2] = ys(j[4], s, role); M[3] = j[3]; M[4] = 'z'; M[5] = j[6] ? 1 : 0; }
    else if (j[0] === 'b') { M[0] = ys(j[2], s, role); M[1] = j[1]; M[2] = O.qb; M[3] = -O.qbD + 1; M[4] = 'b'; }
    else if (j[0] === 'p' || j[0] === 'm' || j[0] === 'o') {
      const T = tgt(j[1], s), x = T ? T.x : ys('m', s, role), d0 = j[0] === 'p' ? 1 : j[0] === 'o' ? 12 : (j[2] || 5);
      if (!T && j[3] === 'b') { M[0] = x; M[1] = 4; M[2] = O.qb; M[3] = -O.qbD + 1; M[4] = 'b'; }
      else if (!T) { M[0] = x; M[1] = d0; M[2] = x; M[3] = d0 + 3; M[4] = 'z'; }
      else { M[0] = x; M[1] = T.back ? d0 : d0; M[2] = x + (T.back ? (x > mid ? 3 : -3) : 0); M[3] = d0 + (j[0] === 'o' ? 6 : 5); M[4] = 'm'; M[5] = j[0] === 'o' ? 1 : 0; }
    }
  }
  return FILM_M;
}
function filmTell(call) {   // the coach's line: how many deep, then the name
  const M = filmPlace(call); let n = 0, pr = 0;
  for (const r of FILM.roles) { const m = M[r]; if (m[5] || (m[4] === 'z' && m[3] >= 11)) n++; }
  const j = DEF_CALLS[call].j; if (j.cbS[0] === 'p' && j.cbW[0] === 'p') pr = 1;
  const d = n === 0 ? 'Nobody deep' : n === 1 ? (pr ? 'Press, one deep' : 'One safety deep') : n === 2 ? 'Two safeties deep' : n === 3 ? 'Three deep' : 'Four deep';
  return `${d}. ${covShow(call)}.`;
}
const filmBX = x => FILM.board.x + 20 + x / FILM.fieldYd * (FILM.board.w - 40);
const filmBY = d => FILM.board.y + FILM.board.h * FILM.losK - d * (FILM.board.h * FILM.losK - 30) / FILM.depthYd;
function filmArrow(x0, y0, x1, y1, seed, col) {
  ctx.strokeStyle = col; ctx.beginPath(); penLine(x0, y0, x1, y1, seed, 1.2); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0), L = 12; if (Math.hypot(x1 - x0, y1 - y0) < 6) return;
  ctx.beginPath(); ctx.moveTo(x1 - L * Math.cos(a - 0.45), y1 - L * Math.sin(a - 0.45)); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L * Math.cos(a + 0.45), y1 - L * Math.sin(a + 0.45)); ctx.stroke();
}
function filmBoardDraw(look) {   // the chalk board: the offense under the line, the defense lined up, the drops once he has answered
  const B = FILM.board, O = FILM.off, chalk = '#f4f1e6', yel = '#ffe680';
  ctx.save();
  ctx.fillStyle = '#7a5530'; ctx.fillRect(B.x - 12, B.y - 12, B.w + 24, B.h + 24);
  ctx.fillStyle = '#2f4a3a'; ctx.fillRect(B.x, B.y, B.w, B.h);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(244,241,230,0.45)'; ctx.beginPath(); penLine(B.x + 14, filmBY(0), B.x + B.w - 14, filmBY(0), 91, 1); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = chalk;
  const dot = (x, d, sq, sd) => { const px = filmBX(x), py = filmBY(-d); ctx.beginPath(); if (sq) ctx.rect(px - 9, py - 9, 18, 18); else penEllipse(px, py, 9, 9, sd); ctx.stroke(); };
  O.ol.forEach((x, i) => dot(x, 0.6, true, i));
  dot(O.r1w, 0.6, false, 11); dot(O.r2w, 1.4, false, 12); dot(O.te, 0.6, false, 13); dot(O.r1s, 0.6, false, 14); dot(O.qb, O.qbD, false, 15); dot(O.rb, O.rbD, false, 16);
  const M = filmPlace(look.call), k = look.pick < 0 ? 0 : Math.min(1, (uiNow() - look.t) / (FILM.dropS * 1000));
  if (look.pick >= 0 && k < 1) menuMoving = true;
  ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < FILM.dl.length; i++) { const px = filmBX(FILM.dl[i]), py = filmBY(1.2); ctx.strokeStyle = yel; ctx.beginPath(); penLine(px - 8, py - 8, px + 8, py + 8, 40 + i, 0.8); penLine(px + 8, py - 8, px - 8, py + 8, 50 + i, 0.8); ctx.stroke(); }
  for (let i = 0; i < FILM.roles.length; i++) {
    const m = M[FILM.roles[i]], px = filmBX(m[0]), py = filmBY(m[1]);
    if (k > 0) filmArrow(px, py, px + (filmBX(m[2]) - px) * k, py + (filmBY(m[3]) - py) * k, 60 + i, m[4] === 'b' ? '#ff9b8a' : m[4] === 'm' ? '#bfe3ff' : yel);
    ctx.strokeStyle = yel; ctx.beginPath(); penLine(px - 8, py - 8, px + 8, py + 8, 70 + i, 0.8); penLine(px + 8, py - 8, px - 8, py + 8, 80 + i, 0.8); ctx.stroke();
  }
  ctx.restore();
}
function pcrFilmDraw() {
  const P = pcrFilm; if (!P || !pcr) { results.screen = 'pcrhome'; return; }
  uiModal(); deskBg();
  const t = tendOf(P.k), nm = NFL[P.k] ? NFL[P.k].nick : P.k;
  drawLogo(P.k, W / 2 - 230, 48, 64);
  ctx.save(); ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`FILM: ${String(nm).toUpperCase()}`, W / 2 + 30, 48, 420, 40, 34, 1); ctx.restore();
  if (P.st === 'card') {
    const x = 300, y = 110, w = 680, h = 400, bars = [
      [Math.max(0, Math.min(1, (t.blitz - 0.5) / 1.2)), t.blitz > 1.1 ? 'They love to blitz' : 'They mostly sit back'],
      [t.press ? 0.85 : 0.2, t.press ? 'Corners press at the line' : 'Corners play off'],
      [t.shell >= 3 ? 0.25 : 0.85, t.shell >= 3 ? 'One safety high' : 'Two safeties deep']];
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 8, y + 10, w, h); ctx.fillStyle = '#f7f6f1'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#3b3320'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#3b3320'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('SCOUTING CARD', x + w / 2, y + 36, w - 40, 30, 26, 1);
    for (let i = 0; i < 3; i++) {
      const by = y + 110 + i * 96, bw = w - 120;
      ctx.lineWidth = 2; ctx.strokeStyle = '#3b3320'; ctx.beginPath(); ctx.rect(x + 60, by, bw, 26); ctx.stroke();
      ctx.fillStyle = 'rgba(42,98,176,0.55)'; ctx.beginPath(); for (let k = 0; k < bars[i][0] * bw; k += 7) penLine(x + 60 + k, by + 24, x + 70 + k, by + 2, 300 + i * 40 + k, 0.6); ctx.strokeStyle = '#2a62b0'; ctx.stroke();
      ctx.fillStyle = '#3b3320'; ctx.textAlign = 'left'; uiText(bars[i][1], x + 60, by + 48, bw, 24, 20, 1);
    }
    ctx.restore();
    menuBtn(FILM.skip, 'SKIP FILM', RES.bright, 22);
    menuBtn(MENU_NEXT, 'WATCH FILM', IN_GAME_PAPER.yellow, 22, null, P.looks.length > 0);
  } else {
    const L = P.looks[P.n];
    filmBoardDraw(L);
    ctx.save(); ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(`LOOK ${P.n + 1} OF ${P.looks.length}: What coverage?`, FILM.board.x, 508, 600, 20, 18, 1); ctx.restore();
    for (let i = 0; i < 3; i++) {
      if (!L.ch[i]) continue;
      const b = FILM.ch(i), right = L.pick >= 0 && i === L.right, wrong = L.pick === i && i !== L.right;
      menuBtn(b, covShow(L.ch[i]), right ? IN_GAME_PAPER.yellow : wrong ? '#e8b4a8' : RES.bright, 20, null, L.pick < 0);
      if (right) { ctx.save(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; penEllipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + 12, b.h / 2 + 10, 500 + i); ctx.stroke(); ctx.restore(); }
    }
    if (L.pick >= 0) {
      ctx.save(); ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(filmTell(L.call), 560, 660, 680, 30, 24, 1); ctx.restore();
      menuBtn(MENU_NEXT, P.n + 1 < P.looks.length ? 'NEXT LOOK' : 'DONE', IN_GAME_PAPER.yellow, 22);
    }
  }
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrFilmClick(p) {
  const P = pcrFilm; if (!P) { results.screen = 'pcrhome'; return; }
  if (inBtn(p, BACK_BTN)) { pcrFilm = null; results.screen = 'pcrhome'; return; }   // (nothing spent: the slot is still open)
  if (P.st === 'card') {
    if (inBtn(p, FILM.skip)) { pcrFilm = null; results.screen = 'pcrhome'; pcrSlot('film', 0); }
    else if (inBtn(p, MENU_NEXT) && P.looks.length) P.st = 'look';
    return;
  }
  const L = P.looks[P.n];
  if (L.pick < 0) { for (let i = 0; i < 3; i++) if (L.ch[i] && inBtn(p, FILM.ch(i))) { L.pick = i; L.t = uiNow(); if (i === L.right) P.ok++; } return; }
  if (inBtn(p, MENU_NEXT)) { if (P.n + 1 < P.looks.length) P.n++; else { const ok = P.ok; pcrFilm = null; results.screen = 'pcrhome'; pcrSlot('film', ok); } }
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
  pcrTdSeasonEnd();
  const me = pcrMe(); if (!me) return;
  pcrYearMarks(yr);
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
function pcrXfOffer() {   // a STAR FACTOR at a milestone (no rookie gets one): three from the existing pool for your position, shown on the UPGRADE screen's PERKS tab (bought with upgrades)
  const me = pcrMe(); if (!me || pcr.xfDone || pcr.xfIds || me.tier === 'X' || me.stars < PCR.xfStars) return;
  const pool = abilPool(me.group, 'X', false).slice(), pick3 = [];
  while (pool.length && pick3.length < 3) pick3.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  if (pick3.length) pcr.xfIds = pick3;
}
function pcrXfTake(id) { const me = pcrMe(); if (!me) return; me.ability = id; me.tier = 'X'; pcr.xfDone = true; pcrAch('carXf'); autosaveSoon(); }

// --- player career: the UPGRADE screen's PERKS tab (ranks for waiting upgrades, three+ slots, and the STAR FACTOR once the milestone is reached)
const PCR_PK = pcrRects(i => ({ x: 410 + (i % 3) * 280, y: 182 + Math.floor(i / 3) * 148, w: 270, h: 136 })), PCR_PKB = pcrRects(i => { const b = PCR_PK(i); return { x: b.x + b.w - 128, y: b.y + b.h - 50, w: 118, h: 40 }; });
function pcrUpgPerksDraw() {
  const me = pcrMe(), ids = pcrPerkIds(), S = pcr.slot || [];
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(`${S.length} / ${pcrSlots()} SLOTS`, 412, 164, 400, 24, 20, 1);
  ids.forEach((id, i) => { const P = PCR.perks[id], b = PCR_PK(i), r = (pcr.perks && pcr.perks[id]) || 0, open = pcrPerkOpen(id), on = S.indexOf(id) >= 0;
    ctx.fillStyle = on ? '#fff3a0' : open ? RES.bright : '#e6e2d4'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(P.name, b.x + 12, b.y + 24, b.w - 24, 26, 20, 1);
    ctx.fillStyle = RES.dim; uiText(open ? P.line : `${Math.round(pcrTot(P.feat))} / ${P.need} TO UNLOCK`, b.x + 12, b.y + 54, b.w - 24, 22, 15, 1);
    for (let k = 0; k < 3; k++) drawStar(b.x + 24 + k * 26, b.y + b.h - 30, 10, r > k ? '#ffd23f' : '#e6e0cc', '#8a5a00');
    if (open && r < 3) menuBtn(PCR_PKB(i), `+ ${PCR.perkCost[r]} UPG`, RES.bright, 16, null, !!me && (me.upg || 0) >= PCR.perkCost[r]);
    else if (r > 0) menuBtn(PCR_PKB(i), on ? 'TAKE OFF' : 'PUT ON', RES.bright, 16, null, on || S.length < pcrSlots()); });
  pcrXfDraw(me);
}
function pcrPkLit(kind, only) {   // (the PERKS tour: the rank buttons ('buy') or the slot buttons ('slot') on screen; none = the cards' area, only = no fallback)
  const ids = pcrPerkIds(), out = [];
  for (let i = 0; i < ids.length; i++) { const id = ids[i], r = (pcr.perks && pcr.perks[id]) || 0, buy = pcrPerkOpen(id) && r < 3; if (kind === 'buy' ? buy : !buy && r > 0) out.push(PCR_PKB(i)); }
  return out.length || only ? out : [{ x: 410, y: 182, w: 830, h: 284 }];
}
function pcrUpgPerksClick(p) {
  const ids = pcrPerkIds(), S = pcr.slot || [], me = pcrMe();
  for (let i = 0; i < ids.length; i++) if (inBtn(p, PCR_PKB(i))) { const id = ids[i], r = (pcr.perks && pcr.perks[id]) || 0;
    if (pcrPerkOpen(id) && r < 3) { const u0 = me ? me.upg : 0; pcrPerkBuy(id); if (me && me.upg < u0) { btnSndAs('none'); upgradeSfx(); } else pcrSnd('locked'); }
    else if (r > 0) { const on = S.indexOf(id) < 0; if (on && S.length >= pcrSlots()) pcrSnd('locked'); else { pcrPerkSlot(id, on); pcrSnd('card'); } }
    else pcrSnd('locked');
    return; }
  pcrXfClick(p, me);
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
  const a = askOf(me), D = PCR.off.deal, max = Math.round(a.salary * (1 + D.max * (0.5 + pcr.trust / 100 + pcrGpaK(PCR.gr.dealK / 100))) * 10) / 10;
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
function pcrMove(k, why, wish) {   // (wish = a team on his trade demand's wish list: more trust kept)
  const me = pcrMe(), R0 = ROSTER[season.team], R1 = ROSTER[k]; if (!me || !R1 || k === season.team) return;
  const old = season.team;
  R0.splice(R0.indexOf(me), 1); uniqueNum(R1, me); R1.splice(depthAt(R1, me), 0, me);
  if (krTags[old] === me.name) delete krTags[old];
  season.team = k; MATCH.you = k; if (MATCH.opp === k) MATCH.opp = old;
  if (!season.offseason && season.week <= SEASON_WEEKS && gameOf(season.week)) seasonMatch(); else defaultKits();
  pcr.chem = {}; pcr.dep = 0; pcr.td = null; pcr.trust = Math.round(pcr.trust * (PCR.off.move.keep + (wish ? PCR.off.move.wish : 0)) + PCR.off.move.base);
  recalcTeamStars(); (pcr.news || (pcr.news = [])).push(`${why} THE ${(NFL[k] ? NFL[k].nick : k).toUpperCase()}`);
  autosaveSoon();
}
// DEMAND TRADE over a few weeks (pcr.td = { w0, reason, wish, lev, stage, promise, esc, hold, offer, late, post }, saved with the Career; cleared by pcrMove and at season end):
// week 0 the ask (a reason, up to three teams); week 1 the front office answers (SHOPPING YOU / a counter / NO); after a NO or a stall, one escalation a week
// (GO PUBLIC / HOLD OUT); resolved by PCR.off.demand.weeks; fully escalated it always goes through by the last week. Past the deadline it waits for the offseason
const PCR_TD_R = ['time', 'win', 'money', 'home'], PCR_TD_RN = { time: 'PLAYING TIME', win: 'WANT TO WIN', money: 'MONEY', home: 'GO HOME' };
const pcrNews = s => (pcr.news || (pcr.news = [])).push(s);
function pcrTdLev() {   // leverage 0-1: stars, depth spot, contract years left, the team's record, trust (+ escalations)
  const me = pcrMe(), D = PCR.off.demand, W = D.w, T = seasonTable()[season.team] || { w: 0, l: 0 }; if (!me) return 0;
  const g = T.w + T.l, t = pcr.td;
  const v = W.stars * Math.min(1, (me.stars || 0) / 5) + W.depth * (pcrStarts(me) ? 1 : 0.3) + W.years * (1 - Math.min(1, (me.years || 1) / 4)) + W.rec * (g ? T.l / g : 0.5) + W.trust * pcr.trust / 100 + W.gpa * (0.5 + pcrGpaK(1 / 60));
  return Math.max(0, Math.min(1, v + (t ? t.esc * D.escLev : 0)));
}
function pcrTdBoard(reason) {   // his short board: need at his spot, record, the job he would get, home for GO HOME
  const T = seasonTable(), sc = k => { const t = T[k] || { w: 0, l: 0 }, g = t.w + t.l, wp = g ? t.w / g : 0.5;
    return pcrNeed(k, pcr.pos) * (reason === 'time' ? 2 : 1) + wp * (reason === 'win' ? 2 : 0.5) + (k === pcr.home ? (reason === 'home' ? 5 : 0.3) : 0) + (reason === 'money' ? Math.max(0, capOf(k) - payroll(k)) / Math.max(1, capOf(k)) * 3 : 0); };
  return Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team).map(k => [k, sc(k)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
}
function pcrDemandAsk(reason) {   // the ask: costs trust and fans now
  const D = PCR.off.demand; pcrTrust(-D.t); LEAGUE.fans = Math.max(0, (LEAGUE.fans || 0.4) - D.f);
  pcr.td = { w0: season.week, reason, wish: pcrTdBoard(reason), lev: 0, stage: 'ask', promise: null, esc: 0, hold: 0, offer: '', late: false, post: null };
  pcr.td.lev = pcrTdLev();
  if (pcr.tdBroken) { pcr.tdBroken = false; pcrTdTrade(); return; }   // (a broken promise: this one is granted)
  pcrNews('YOU ASKED FOR A TRADE: ' + PCR_TD_RN[reason]); pcrPop = { k: 'td' }; autosaveSoon();
}
function pcrTdTrade() {   // the deal: a wish-list team first (a no-trade clause = wish-list teams only), else the teams that need him
  const t = pcr.td, wish = t ? t.wish : [], ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team);
  let k = wish.length && (pcr.ntc || Math.random() < PCR.off.demand.wishP) ? wish[Math.floor(Math.random() * wish.length)] : null;
  if (!k) { if (pcr.ntc) { pcr.td = null; pcrNews('NO WISH-LIST TEAM WOULD DEAL'); return; } const L = ks.sort((a, b) => pcrNeed(b, pcr.pos) - pcrNeed(a, pcr.pos)); k = L[Math.floor(Math.random() * Math.min(6, L.length))]; }
  const w = wish.indexOf(k) >= 0; pcr.td = null; pcrMove(k, 'TRADED TO', w);
}
function pcrTdPost(h, b) { if (pcr.td) pcr.td.post = { h, b }; }
function pcrTdWeek() {   // (pcrGameDone, every week) the front office's side of it
  const t = pcr.td, D = PCR.off.demand, me = pcrMe(); if (!t || !me) return;
  if (t.promise) {   // a counter he took: kept = trust back, broken = his next demand is granted
    if (Math.random() < D.keep) { if (t.promise === 'start' && !pcrStarts(me)) { const a = pcrAhead(), R = ROSTER[season.team]; if (a) { const i = R.indexOf(a), j = R.indexOf(me); R[i] = me; R[j] = a; } } else if (t.promise === 'ext') me.years = (me.years || 1) + D.extYrs;
      pcrTrust(D.t); pcrNews('PROMISE KEPT: ' + (t.promise === 'start' ? 'YOU START' : 'EXTENSION SIGNED')); }
    else { pcr.tdBroken = true; pcrNews('PROMISE BROKEN: ASK AGAIN AND YOU GO'); }
    pcr.td = null; return;
  }
  if (tradeDeadOn() && season.week > TRADE.deadline) { t.late = true; return; }   // (past the deadline: it waits for the offseason)
  const n = season.week - t.w0; t.lev = pcrTdLev(); t.hold = 0;
  if (t.stage === 'ask') {   // week 1: the answer
    const r = Math.random(), sh = D.shop + t.lev * D.shopLev;
    t.stage = r < sh ? 'shop' : r < sh + D.counter ? 'counter' : 'no';
    if (t.stage === 'counter') t.offer = pcrStarts(me) ? 'ext' : 'start';
    pcrTdPost(t.stage === 'shop' ? `${NFL[season.team].nick} Shopping ${me.short}` : t.stage === 'counter' ? `${NFL[season.team].nick} Counter ${me.short}` : `${NFL[season.team].nick} Say No to ${me.short}`, t.stage === 'shop' ? 'The front office is taking calls.' : t.stage === 'counter' ? 'They want to keep him happy instead.' : 'The front office will not move him.');
    pcrNews(t.stage === 'shop' ? 'TRADE DEMAND: THEY ARE SHOPPING YOU' : t.stage === 'counter' ? 'TRADE DEMAND: THEY MADE A COUNTER' : 'TRADE DEMAND: THEY SAID NO');
    pcrPop = { k: 'td' }; return;
  }
  const last = n >= D.weeks[1], p = (t.stage === 'shop' ? D.go : D.goNo) + t.lev * D.goLev + t.esc * D.escGo;
  if ((last && t.esc >= D.escFull) || Math.random() < p) { pcrTdTrade(); return; }
  if (last || (n >= D.weeks[0] && t.stage === 'shop' && !t.esc)) { pcrNews('TRADE DEMAND: NOBODY MET THE PRICE. YOU STAY'); pcr.td = null; return; }
  pcrPop = { k: 'td' };   // (another week: escalate or wait)
}
function pcrTdEsc(kind) {   // GO PUBLIC (+leverage, fans and QB chemistry) / HOLD OUT (+more, he misses this week's game and its XP, trust drops)
  const t = pcr.td, D = PCR.off.demand; if (!t || t.acted === season.week) return;
  t.acted = season.week;
  if (kind === 'public') { t.esc += 1; LEAGUE.fans = Math.max(0, (LEAGUE.fans || 0.4) - D.pubF); const c = pcr.chem || {}; for (const k in c) c[k] *= 1 - D.pubChem; pcrNews('YOU WENT PUBLIC WITH YOUR TRADE DEMAND'); }
  else { t.esc += D.holdEsc; t.hold = season.week; pcrTrust(-D.holdT); pcrNews('YOU ARE HOLDING OUT THIS WEEK'); }
  t.lev = pcrTdLev(); autosaveSoon();
}
const pcrHoldOut = () => !!pcr && !!pcr.td && pcr.td.hold === season.week;
function pcrTdSeasonEnd() {   // (the regular season is over) a demand that waited past the deadline is settled now; any other is cleared
  const t = pcr.td; if (!t) return;
  if (t.late && Math.random() < PCR.off.demand.go + t.lev * PCR.off.demand.goLev + t.esc * PCR.off.demand.escGo) { pcrTdTrade(); return; }
  pcr.td = null;
}
const pcrTdText = () => { const t = pcr.td; if (!t) return ['', ''];
  if (t.stage === 'ask') return ['TRADE DEMAND SENT', `Wish list: ${t.wish.map(k => NFL[k] ? NFL[k].abbr || k : k).join(', ')}`];
  if (t.stage === 'counter' && !t.promise) return ['THEY MADE A COUNTER', t.offer === 'start' ? 'Stay and you start' : 'Stay for an extension'];
  if (t.late) return ['DEMAND ON HOLD', 'The deadline passed. Wait for the offseason'];
  return [t.stage === 'shop' ? 'SHOPPING YOU' : 'THEY SAID NO', t.acted === season.week ? 'Your move is made this week' : 'Push harder, or wait'];
};
const pcrTdLabels = () => { const t = pcr.td; if (!t) return ['OK'];
  if (t.stage === 'counter' && !t.promise) return ['TAKE IT', 'NO DEAL'];
  if (t.stage === 'ask' || t.late || t.acted === season.week) return ['OK'];
  return ['GO PUBLIC', 'HOLD OUT', 'WAIT'];
};
function pcrTdClick(i) {
  const t = pcr.td; if (!t) return; const L = pcrTdLabels(), k = L[i];
  if (k === 'TAKE IT') { t.promise = t.offer; t.stage = 'counter'; pcrNews('YOU TOOK THE COUNTER'); }
  else if (k === 'NO DEAL') t.stage = 'no';
  else if (k === 'GO PUBLIC') pcrTdEsc('public');
  else if (k === 'HOLD OUT') pcrTdEsc('hold');
  autosaveSoon();
}
const PCR_TD_Q = { x: 0, y: 0, w: 44, h: 40 };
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
const PCR_COLB = pcrRects(i => ({ x: 340 + i * 310, y: 470, w: 290, h: 80 })), PCR_SKIP = MENU_NEXT;   // (SKIP TO DRAFT takes NEXT's corner whenever NEXT is not up)
const pcrTutKD = () => !!pcrForm && (pcrForm.path ? pcrForm.path === 'rookie' : !pcrTutDone(pcrForm.pos));   // (key drive 1 is the tutorial: ROOKIE, or this position's tutorial never finished on the account)
const pcrSkipOn = C => !C.tryouts && !(C.st === 1 && pcrTutKD()) && !pcrDraftStep(C) && !(pcrAskOn(C) && C.ans);   // (never on the forced first key drive)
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
function pcrClimate(k) {   // a school's own weather: an outdoor stock team's climate, picked by a hash of the school key (kept on the school's data)
  const S = pcrSchool(k); if (S.cl) return S.cl;
  const T = Object.keys(WX_CLIMATE).filter(t => !WX_CLIMATE[t][7]); let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return (S.cl = T[h % T.length]);
}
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
function pcrCollegeOpen() { const F = pcrForm; pcrWorldNew(); F.stock = PCR.rec[F.rec].stock; F.trust0 = 0; F.col = { st: 0, school: pcrSchoolPick(), line: '', stay: PCR_COLLEGE.stay[Math.random() < 0.5 ? 0 : 1], qs: PCR_COLLEGE.ask.map((q, i) => i).sort(() => Math.random() - 0.5).slice(0, PCR.college.asks), ans: null, qt: 0 }; results.screen = 'pcrcollege';
  autoAssignSlot(); if (curSlot === null) { slotUI = { mode: 'save', scroll: 0, confirm: null }; note('SLOTS FULL: PICK ONE TO SAVE YOUR CAREER'); } }   // (the player exists now: saved at once)
// --- player career: a college key drive, played live on the Career game-day code
// His school and this drive's opponent (PCR_SCHOOLS) borrow two stock slots as scrimmage guests (wsGuestOn: exhibition.guest, put back by wsGuestOff),
// with generated college rosters (genRookie) and his roster entry copied in. exhibition = { pcrCol } and no world: noCount() (T-SCRIM-ISO), so no
// league stats, records, achievements, wear or injuries carry out; pcr is a stand-in for the drive only. The situation comes from PCR.college.sit;
// the drive ends on a score, a pick, the other team's ball (startSim -> pcrSimStart), a kickoff or the final whistle. Stock moves by what he did,
// the swings are K.big / quiet / rough.
let pcrCol = null;   // the live college drive: { keep, b0, to, touch, slots }
const pcrColSit = n => PCR.college.sit[Math.max(0, Math.min(PCR.college.sit.length - 1, n - 1))];
const pcrColOpp = C => (C.opp && C.opp[C.st]) || ((C.opp || (C.opp = {}))[C.st] = pcrSchoolPick(C.school));
function pcrColLine(kind) { const F = pcrForm, C = F.col, L = PCR_COLLEGE.drive[kind]; C.line = L[Math.floor(Math.random() * L.length)]; C.st++; C.qt = uiNow(); menuSnd('tear', 0.8); autosaveSoon(true); }   // (the result line tears in; a key drive played or simmed is saved)
function pcrColTeam(k, slot, me) {   // a school as a scrimmage guest team (the slot's roster shape, generated players)
  const S = pcrSchool(k), used = new Set(), roster = [];
  for (const p of ROSTER[slot] || []) { if (me && p.group === me.group && !roster.some(q => q.me)) { roster.push(me); continue; } roster.push(genRookie(p.group, 0.3 + Math.random() * 0.5, 0, used)); }
  return { city: S.city, nick: S.nick, abbr: S.mono, helmet: S.col[0], home: [S.col[0], S.col[1]], away: ['#ffffff', S.col[0]], alt: ['ALT', S.col[1], S.col[0]],
    logo: { shape: 'shield', text: S.mono, c1: S.col[0], c2: S.col[1] }, climate: pcrClimate(k), ez: S.nick, roster, staff: null };
}
function pcrColMe(me) {   // his college copy: attributes x PCR.college.boost (capped at the attribute max); never his real entry or the save
  const c = Object.assign({}, me), r = {}; for (const k in me.raw) r[k] = Math.min(15, me.raw[k] * PCR.college.boost); c.raw = r; return c;
}
function pcrColDrive() {
  const F = pcrForm, C = F.col, S = pcrColSit(C.st), ks = Object.keys(WS_STOCK.nfl), a = ks[0], b = ks[1];
  pcrCol = { keep: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home, team: season.team, kr: krTags[a] }, b0: S.us, to: false, touch: false };
  exhibition = { from: 'pcrcollege', diff: 'NORMAL', pcrCol: true, saved: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home } };
  exhibition.wx = wxCode(wxRoll(pcrClimate(C.school), 9));   // (one fall roll for his school's climate: wxNewGame plays it as picked weather)
  pstExhibitionOn();   // (the drive's stat lines go to a throwaway book, as a scrimmage's do)
  wsGuestOn(a, pcrColTeam(C.school, a, pcrColMe(F.me))); wsGuestOn(b, pcrColTeam(pcrColOpp(C), b, null));
  MATCH.you = a; MATCH.opp = b; MATCH.home = 'you'; season.team = a; defaultKits();
  const sig = PCR.pos[F.pos].arch[F.arch].sig;
  pcr = { col: true, pos: F.pos, arch: F.arch, rec: F.rec, name: F.me.name, face: F.me.face, school: C.school, trust: PCR.game.trust0 + (F.trust0 || 0), perks: PCR.perks[sig] ? { [sig]: 1 } : {}, slot: PCR.perks[sig] ? [sig] : [], chem: {}, coins: 0,
    g: { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: false, cont: false } };
  if (F.pos === 'WR') krTags[a] = F.me.name;
  results = null; newGame(); STATS = newStats(); game.kickPending = null;
  game.quarter = S.q; game.secs = S.secs; game.blue = S.us; game.red = S.them;
  nextLos = S.yd * YL; nextDown = 1; nextLtg = (S.yd + 10) * YL;
  reset();
  if (C.st === 1 && pcrTutKD()) pcrTutStart(F.pos);   // (key drive 1 is this position's tutorial)
}
const pcrKeyGo = () => !!(pcrCol && exhibition && exhibition.pcrCol);   // (aiDecide: a key drive goes for it on 4th down)
function pcrColTick() {   // (top of the Career ticks: true = the drive just ended)
  const X = pcrCol; if (!X || !exhibition || !exhibition.pcrCol) return false;
  if (state === 'picked') X.to = true;
  if (PCR_TUT.live && !PCR_TUT.fin && pcrTutRespotDue()) { pcrTutRespot(); return false; }   // (the tutorial drive cannot end before its lessons do)
  if ((runner && pcrMineP(runner)) || (playCatcher && pcrMineP(playCatcher)) || (pcr.pos === 'QB' && state !== 'pre')) X.touch = true;
  if ((state === 'done' && playSettled() && (game.blue !== X.b0 || X.to)) || state === 'kickoff' || game.over) { pcrColEnd(); return true; }
  return false;
}
function pcrColEnd() {   // the drive is over: its result moves his stock, everything borrowed goes back, back to the college page
  const X = pcrCol, F = pcrForm, K = PCR.college, pts = game.blue - X.b0;
  const kind = X.to ? 'rough' : pts >= 6 && X.touch ? 'big' : pts > 0 || X.touch ? 'quiet' : 'rough';
  F.stock += K[kind];
  pcrTutOff();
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
  if (C.st <= PCR.college.games) return C.st === 1 && pcrTutKD() ? ['PLAY IT'] : ['PLAY IT', 'SIM IT'];   // (the first key drive is the tutorial until it is done)
  if (pcrAskOn(C)) return C.ans ? ['NEXT'] : pcrAsk(C).ch.map(c => c[0]);
  return ['DRAFT NIGHT'];
}
const pcrDraftStep = C => !C.tryouts && C.st > PCR.college.games + C.qs.length;   // (the last college step: only DRAFT NIGHT, bottom right)
const pcrAskOn = C => C.st > PCR.college.games && C.st <= PCR.college.games + C.qs.length;   // (the combine's podium questions)
const pcrAsk = C => PCR_COLLEGE.ask[C.qs[C.st - PCR.college.games - 1]];
function pcrColTitle() {
  const C = pcrForm.col, G = PCR.college.games;
  if (C.tryouts) return ['NOBODY CALLED YOUR NAME', 'Three teams want a tryout'];
  if (C.st === 0) return [`${pcrSchool(C.school).city}: STAY OR GO?`, C.stay];
  if (C.st <= G) { const S = pcrColSit(C.st); return [`KEY DRIVE ${C.st} OF ${G}: ${S.us < S.them ? 'DOWN ' + (S.them - S.us) : 'TIED'}, ${Math.floor(S.secs / 60)}:${String(S.secs % 60).padStart(2, '0')} LEFT`, C.line || `Own ${S.yd} vs ${pcrSchool(pcrColOpp(C)).nick}`]; }
  if (pcrAskOn(C)) return ['PRESS INTERVIEW', pcrAsk(C).q];
  return [C.qs.length ? 'PRESS INTERVIEW' : 'DRAFT NIGHT', C.line || 'Your phone is face up on the table'];   // (the interview's verdict under its title; DRAFT NIGHT is the button)
}
function pcrColPick(i) {
  const F = pcrForm, C = F.col, K = PCR.college, G = K.games;
  if (C.tryouts) { const k = C.tryouts[i]; pcrStartTeam(k, { team: k, pick: 0, round: 0, undrafted: true, slide: false }); return; }
  if (C.st === 0) { F.stock += i === 0 ? K.stay : (Math.random() * 2 - 1) * K.transfer; if (i === 1) C.school = pcrSchoolPick(C.school); C.st++; autosaveSoon(true); return; }
  if (C.st <= G) {   // a key drive: PLAY IT = the live drive (pcrColDrive), SIM IT = a small random stock roll
    if (i === 0) { pcrColDrive(); return; }
    F.stock += (Math.random() * 2 - 1) * K.sim; pcrColLine('quiet'); return;
  }
  if (pcrAskOn(C)) {   // the podium: an answer moves stock / trust (shown as arrows only now), then NEXT moves on
    if (C.ans) { C.ans = null; C.st++; C.qt = uiNow(); autosaveSoon(true); return; }
    const ch = pcrAsk(C).ch[i]; F.stock += ch[1]; F.trust0 += ch[2]; if (!(ch[1] > 0)) C.pressNo = true; C.ans = { i, s: ch[1], t: ch[2], r: ch[3], t0: uiNow() }; pcrPodSnd(C.ans); autosaveSoon(true); return;
  }
  F.stock = Math.max(0.02, Math.min(0.99, F.stock));
  F.pressOK = C.qs.length > 0 && !C.pressNo;   // (PRESS DARLING: every answer raised his stock)
  pcrStart();
}
function pcrPodSnd(A) {   // an answer's sounds: the pencil now, two or three camera shutters through the flashes, the marker as the arrows land (ra 0.35)
  pcrSnd('pencil');
  const on = () => pcrForm && pcrForm.col && pcrForm.col.ans === A && results && results.screen === 'pcrcollege';
  const n = 2 + (sndRnd() < 0.5 ? 1 : 0), react = PCR.college.react * 1000;
  for (let i = 0; i < n; i++) setTimeout(() => { if (on()) menuSnd('shutter', 0.8); }, react * (0.12 + i * 0.22 + sndRnd() * 0.06));
  setTimeout(() => { if (on()) menuSnd('marker', 0.8); }, react * 0.35);
}
function pcrCollegeDraw() {
  const F = pcrForm; if (!F || !F.col) { results.screen = 'start'; return; }
  uiModal(); paperBg();
  const T = pcrColTitle(), O = pcrColOpts();
  if (!F.col.tryouts && pcrAskOn(F.col)) { pcrPodiumDraw(F, F.col); return; }
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('COLLEGE', W / 2, 46, 600, 44, 40, 1);
  resPanel(240, 120, 800, 320, [], RES.bright);
  drawAvatar(F.face, 360, 260, 80, { shirt: pcrSchool(F.col.school).col[0] });
  pcrPennant(F.col.school, 985, 175, 90);   // (the panel's top right corner: the title ends before it)
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(T[0], 470, 200, 450, 40, 30, 1, undefined, 450);
  ctx.fillStyle = RES.dim; uiText(T[1], 470, 250, 520, 30, 20, 1, undefined, 520);
  ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(470, 300, 520, 18); ctx.fillStyle = IN_GAME_PAPER.blue; ctx.fillRect(470, 300, 520 * Math.max(0, Math.min(1, F.stock)), 18);
  ctx.fillStyle = RES.dim; uiText('DRAFT STOCK', 470, 336, 300, 22, 16, 1);
  if (pcrDraftStep(F.col)) menuBtn(MENU_NEXT, 'DRAFT NIGHT', IN_GAME_PAPER.green);
  else { O.forEach((t, i) => menuBtn(PCR_COLB(i), t, i === 0 ? IN_GAME_PAPER.green : RES.bright, 22));   if (pcrSkipOn(F.col)) menuBtn(PCR_SKIP, 'SKIP TO DRAFT', RES.bright, 18); }
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (homeLeave) drawLeaveBox('career');
}
function pcrCollegeClick(p) {
  const F = pcrForm; if (!F || !F.col) return;
  if (inBtn(p, BACK_BTN)) { homeLeave = true; return; }   // (the player is made: the franchise's ARE YOU SURE box, LEAVE = the main screen, never back to NEW PLAYER)
  if (pcrDraftStep(F.col)) { if (inBtn(p, MENU_NEXT)) pcrColPick(0); return; }
  if (pcrSkipOn(F.col) && inBtn(p, PCR_SKIP)) { F.stock = PCR.rec[F.rec].stock; F.trust0 = 0; pcrStart(); return; }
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
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('PRESS INTERVIEW', W / 2, 40, 600, 40, 34, 1);
  // the reporter's question: a bubble rising from the crowd side
  const by = 150 + (1 - qa) * 60, ba = qa;
  ctx.save(); ctx.globalAlpha *= ba;
  resPanel(60, by - 50, 520, 100, [], RES.bright);
  ctx.fillStyle = RES.bright; ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(120, by + 46); ctx.lineTo(90, by + 110); ctx.lineTo(170, by + 46); ctx.fill(); ctx.stroke();
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(pcrAsk(C).q, 320, by, 480, 84, 24, 2);   // (centred in the bubble, two lines inside it)
  ctx.restore();
  // draft stock + trust: arrows only after the pick
  { const Sx = MENU_NEXT.x, Sy = MENU_NEXT.y - 84;   // (a small paper strip just above NEXT, right-aligned with it)
    resPanel(Sx, Sy, MENU_NEXT.w, 72, [], RES.bright);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; uiWrap('DRAFT STOCK', Sx + 10, Sy + 20, 128, 22, 15, 1); uiWrap('COACH TRUST', Sx + 10, Sy + 52, 128, 22, 15, 1);
    if (A && ra > 0.35) { pcrArrows(Sx + 154, Sy + 20, A.s / 0.015); pcrArrows(Sx + 154, Sy + 52, A.t / 2.5); } }
  if (!A) { const L = pcrAsk(C).ch; for (let i = 0; i < 4; i++) { const b = PCR_POD_CARD(i); b.wrap = 3; menuBtn(b, L[i][0], RES.bright, 17); } }   // (the answer is the card's own label: wrapped to 3 lines, then smaller)
  else {   // the picked card slides up to the mics, a pencil reaction over the crowd, flashes along the bottom
    const b = PCR_POD_CARD(A.i), up = Math.min(1, ra * 2.5), cy = b.y - up * 150;
    resPanel(b.x + (640 - b.w / 2 - b.x) * up, cy, b.w, b.h, [], RES.bright);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(pcrAsk(C).ch[A.i][0], b.x + (640 - b.w / 2 - b.x) * up + b.w / 2, cy + b.h / 2, b.w - 16, b.h - 12, 17, 3);
    if (ra < 1) pcrReact(A.r, ra, now);
    menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.green);
  }
  if (pcrSkipOn(F.col)) menuBtn(PCR_SKIP, 'SKIP TO DRAFT', RES.bright, 18);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (homeLeave) drawLeaveBox('career');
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
  R.g++; if (blue > red) { R.w++; if (R.w >= PCR.ach.rival) pcrAch('carRival'); } R.yd += L ? (L.py || 0) + (L.ry || 0) + (L.cy || 0) : 0;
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
    drawAvatar(e.face, x + 140, y + 70, 50, { shirt: e.hof && pcrOwns('jacket', 'gold') ? PCR.shop.jacket : (NFL[e.team] && NFL[e.team].home[0]) || '#2a62b0' });   // (HALL OF FAMER: the gold jacket)
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(e.name.toUpperCase(), x + 140, y + 140, 260, 24, 20, 1);
    ctx.fillStyle = RES.dim; uiText(`${e.pos}  ${e.arch}`, x + 140, y + 166, 260, 20, 14, 1); uiText(`${e.yrs} YEARS  LEGACY ${e.legacy}`, x + 140, y + 188, 260, 20, 14, 1); });
  if (!L.length) { ctx.fillStyle = RES.dim; uiText('Nobody yet. Be the first.', W / 2, 360, 600, 30, 24, 1); }
  menuBtn(HOF_ACH_BTN, 'ACHIEVEMENTS', RES.bright, 22);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrHofClick(p) { if (inBtn(p, HOF_ACH_BTN)) { achOpen('pcrhof'); return; } if (inBtn(p, BACK_BTN)) results.screen = pcr ? 'pcrhome' : 'start'; }
// --- player career: achievements (cat 'car', 11's ACH_DEFS): only a Career's own live moments, never drills, sims or league tapes
const pcrAchOK = () => pcrOn() && !noCount() && !LG_SAND && !pracLive() && !simGame;
function pcrAch(id, v) { if (!pcrAchOK() && id !== 'carHof' && id !== 'carDraft' && id !== 'carTopTen' && id !== 'carPress') return; if (v != null) achSteps(id, v); else achGive(id); }

function pcrRetiredDraw() {   // a retired career's home: the legacy card and the hall
  uiModal(); paperBg();
  const e = pcr.retired;
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('RETIRED', W / 2, 60, 600, 50, 44, 1);
  drawAvatar(e.face, W / 2, 230, 90, { shirt: e.hof && pcrOwns('jacket', 'gold') ? PCR.shop.jacket : (NFL[e.team] && NFL[e.team].home[0]) || '#2a62b0' });
  uiText(e.name.toUpperCase(), W / 2, 360, 900, 40, 32, 1);
  ctx.fillStyle = RES.dim; uiText(`${e.pos}  ${e.arch}  ${e.yrs} YEARS`, W / 2, 400, 900, 26, 20, 1);
  ctx.fillStyle = e.hof ? RES.gold : RES.line; uiText(`LEGACY ${e.legacy}${e.hof ? '  HALL OF FAME' : ''}`, W / 2, 450, 900, 34, 28, 1);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  menuBtn(MENU_NEXT, 'THE HALL', IN_GAME_PAPER.green);
}

// --- player career: tours (once an account: pocketPasser.pcrTours)
function pcrTourAuto() {
  const id = results.screen === 'pcrnew' ? 'pcrNew' : results.screen === 'pcrupg' ? (PCRU.tab === 3 ? 'pcrPerks' : 'pcrUpg') : 'pcrHome'; let T = {};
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
function pcrGearOpen() { results.screen = 'pcrgear'; PCRU.gv = null; }
function pcrGearDraw() {
  const m = pcrGearMan(); if (!m || !m.face) { results.screen = pcrForm ? 'pcrnew' : 'start'; return; }
  uiModal(); paperBg();
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('GEAR', W / 2, 46, 600, 44, 40, 1);
  resPanel(60, 100, 320, 500, [], RES.bright);
  const kt = season && NFL[season.team] && pcrMe() === m ? season.team : MATCH.you;
  pcrGearFig(m, kt, pcrGearPv(m));
  resPanel(400, 150, 850, 462, [], '#fffdf4');   // (the UPGRADE screen's GEAR layout)
  pcrGearRows(m);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
// the gear page's figure: the in-game body in his team's home kit with every picked item on, large; baked once per gear / kit / dark mode (a still menu paints nothing)
const PCR_FIG = { c: null, key: '', box: { x: 70, y: 110, w: 300, h: 480 }, k: 3.5, oy: 430 };   // (k = the figure's scale: about 122 x 52 px at 1; oy = where his own origin goes)
function pcrGearFig(m, kt, gv) {   // (gv = the gear to show: the GEAR rows' preview)
  const g = gv != null ? gv : gearFill(m, m.group), F = PCR_FIG, B = F.box, key = g + '|' + kt + '|' + darkOn();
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
  pcrGearRowsClick(p, m);
}

// --- player career: UPGRADE screen (pcrupg): ATTRIBUTES (XP) / GEAR (credits) / ANIMATIONS (credits) / PERKS (XP), the player's figure on the left, both wallets top right
// two wallets, never mixed: XP = franchise's own (upgGain / upgradeAttr / upgCost), credits = pcr.coins. Owned: pcr.own { gear: ['key:opt'], celeb: [id], iconic: [id] };
// option 0 of a gear row and PCR.shop.starter are free; an item a Career sticker gives (11's ACH_DEFS reward) is owned on every Career of the account once earned, and never sold
const PCRU_TABS = ['ATTRIBUTES', 'GEAR', 'ANIMATIONS', 'PERKS'], PCRU_SH = ['td', 'first', 'big', 'ico'], PCRU_SHN = ['TOUCHDOWN', 'FIRST DOWN', 'BIG PLAY', 'ICONIC'];
const PCRU = { tab: 0, shelf: 0, page: 0, sel: null, cv: null, bg: null, gv: null, gcat: 0, rw: null,
  tabs: pcrRects(i => ({ x: 400 + i * 212, y: 106, w: 200, h: 44 })), q: { x: 940, y: 22, w: 48, h: 42 },
  xpBadge: { x: 1150, y: 62, w: 90, h: 22 }, xfBox: { x: 410, y: 480, w: 830, h: 120 },
  plus: pcrRects(j => ({ x: 1214, y: 340 + j * 34, w: 30, h: 26 })),
  gl: pcrRects(i => ({ x: 660, y: 222 + i * 62, w: 46, h: 46 })), gr: pcrRects(i => ({ x: 868, y: 222 + i * 62, w: 46, h: 46 })), gb: pcrRects(i => ({ x: 934, y: 222 + i * 62, w: 210, h: 46 })),   // (GEAR: one category's rows)
  sh: pcrRects(i => ({ x: 410 + i * 170, y: 160, w: 152, h: 46 })), pg: pcrRects(i => ({ x: 1134 + i * 58, y: 160, w: 48, h: 46 })),   // (shelf tabs and page arrows: one row, apart)
  card: pcrRects(i => ({ x: 410 + (i % 4) * 208, y: 214 + Math.floor(i / 4) * 196, w: 196, h: 184 })),
  cb: pcrRects(i => { const b = PCRU.card(i); return { x: b.x + 12, y: b.y + b.h - 50, w: b.w - 24, h: 42 }; }), pv: pcrRects(i => { const b = PCRU.card(i); return { x: b.x, y: b.y, w: b.w, h: b.h - 54 }; }),   // (pv = the card's preview button above its strip)
  xf: pcrRects(i => ({ x: 410 + i * 280, y: 480, w: 270, h: 120 })), xfb: pcrRects(i => { const b = PCRU.xf(i); return { x: b.x + b.w - 140, y: b.y + b.h - 50, w: 130, h: 40 }; }),
  perPage: 8, cardN: 10, cardK: 1.25, bakeMs: 5 };   // (cardN = frames baked for a card's preview, at the bake scale cardK; bakeMs = a paint's slice of those bakes)
const PCR_ICO_ID = { juke: 'icoJuke', spin: 'icoSpin', truck: 'icoTruck', stiff: 'icoStiff' }, PCR_ICO_NAME = { icoJuke: 'ICONIC JUKE', icoSpin: 'ICONIC SPIN', icoTruck: 'ICONIC TRUCK', icoStiff: 'ICONIC STIFF ARM' };
const PCR_EVG = { td: 'td', two: 'td', first: 'first', long: 'big', catch: 'big', miss: 'big' };   // (a celebration event -> the shelf whose equipped moves play)

// sounds: a press that knows what it did names its cue (never on top of a material's own sound); the rest = the menu channel
const PCR_SND_CUT = { eraser: { ms: 260, fade: 120 }, marker: { ms: 260, fade: 120 }, tear: { ms: 260, fade: 120 } };   // long recordings a Career cue can reach: one short stretch, not the whole file
function pcrSnd(k) { if (BTN_SND_DEF[k]) { btnSndAs(k); if (btnSndQ && btnSndQ.def) btnSndQ.wait = 0; } else { btnSndAs('none'); menuSnd(k, 1, PCR_SND_CUT[k]); } }   // (a named cue needs no wait for a card to paint: it plays on the next frame, not BTN_SND.wait / a finger's 200 ms later)
function pcrPopSnd(n0, c0) { pcrSnd(pcrWk().slots.length > n0 ? 'pencil' : pcr.coins < c0 ? 'coin' : pcrPop ? 'folder' : 'eraser'); }   // (the home popup's buttons: a slot filled, credits spent, another card, or it closed)

// owning things
const pcrPlain = f => { if (f) { f.gear = 0; f.eb = 0; f.gx = 0; } return f; };   // (a new player: every gear row at its plain option)
const pcrGearKeep = (f, old) => { if (f && old) { f.gear = old.gear | 0; f.eb = old.eb | 0; f.gx = old.gx | 0; } return f; };   // (a new face keeps the gear he picked)
function pcrHomeCol() { const k = pcr ? pcr.home : pcrForm && pcrForm.home; return (k && NFL[k] && NFL[k].home[0]) || '#c0392b'; }   // (HOMETOWN CLEATS: drawPlayer's cleat colour)
function pcrRwAch(kind, id) {   // the Career sticker that gives this item (null = not a reward)
  if (!PCRU.rw) { PCRU.rw = {}; for (const d of ACH_DEFS) if (d.reward) { PCRU.rw[d.reward.kind + ':' + d.reward.id] = d.id; if (d.reward.QB) PCRU.rw[d.reward.kind + ':' + d.reward.QB] = d.id; } }
  return PCRU.rw[kind + ':' + id] || null;
}
function pcrOwn() {   // pcr.own; a Career from before the shop: everything he wears and every celebration / iconic move he could do counts as owned
  if (!pcr || pcrForm) return null;
  if (!pcr.own) {
    const me = pcrMe(), G = me ? gearOf(me) : {}, gear = [], cel = [], ico = [];
    for (const k in G) if (G[k]) gear.push(k + ':' + G[k]);
    for (const g in PCR.shop.celeb) for (const r of PCR.shop.celeb[g]) if (r[1] != null) cel.push(r[0]);
    for (const r of PCR.shop.iconic) if (r[1] != null) ico.push(r[0]);
    pcr.own = { gear, celeb: cel, iconic: ico }; pcr.ico = ico.slice();
  }
  return pcr.own;
}
const pcrStarter = id => { const S = PCR.shop.starter; for (const g in S) if (S[g].indexOf(id) >= 0) return true; return false; };
function pcrOwns(kind, id) {
  const a = pcrRwAch(kind, id); if (a) return achHas(a);
  if (kind === 'gear' && id.endsWith(':0')) return true;
  if (kind === 'celeb' && pcrStarter(id)) return true;
  const O = pcrOwn(); return !!O && (O[kind] || []).indexOf(id) >= 0;
}
function pcrCelEq(g) { pcrOwn(); const C = pcr.cel || (pcr.cel = {}); return C[g] || (C[g] = PCR.shop.starter[g].slice()); }   // (equipped celebrations of a shelf)
function pcrIcoList() { pcrOwn(); return pcr.ico || (pcr.ico = []); }
const pcrIcoOn = id => !!pcr && pcrIcoList().indexOf(id) >= 0 && pcrOwns('iconic', id);
const pcrIcoOK = (c, kind) => !pcrMineP(c) || pcrIcoOn(PCR_ICO_ID[kind]);   // (missReel: an iconic move plays for him only once owned and equipped)
function pcrCelebPool(ev) {   // (celebPick, his own celebrations only: the shelf's equipped moves; null = the event's own pool)
  if (!pcr) return null;
  if (ev === 'tdPass') return pcrIcoOn('pcFollow') ? { pcFollow: 1 } : null;
  const g = PCR_EVG[ev]; if (!g) return null;
  if (ev === 'td' && pcr.g && pcr.g.ice && pcrIcoOn('pcCold')) return { pcCold: 1 };   // (ICE WATER's iconic move on a late go-ahead score)
  const M = {}, L = pcrCelEq(g);
  if (ev === 'catch' && pcrIcoOn('pcPalm')) M.pcPalm = 2;
  for (let i = 0; i < L.length; i++) if (CELEB_MOVES[L[i]]) M[L[i]] = 1;
  return M;
}
function pcrSoloPool(ev) {   // his equipped moves for this event that need nobody else (no cast, no reactors), or null
  const M = pcrCelebPool(ev); if (!M) return null;
  let out = null; for (const id in M) { const mv = CELEB_MOVES[id]; if (mv && celebCastN(mv).pop() <= 1 && !mv.needs) (out || (out = {}))[id] = M[id]; }
  return out;
}
function pcrCelebSide(ev, hero, q) {   // (celebAsk) a teammate's celebration: his own player gets the usual prompt for a solo one beside it; nothing plays unless he presses
  if (!pcrGameOn() || !hero || pcrMineP(hero) || !pcrSoloPool(ev)) return;
  const me = pcr.pos === 'QB' ? qb : pcrMineR(); if (!me || me === hero || me.team !== hero.team || me.slOut) return;
  if (celebSides.some(s => s.hero === me)) return;
  celebSides.push({ ev, hero: me, pri: q.pri, at: q.at, till: q.at + CELEB.keyWait, o: { pcrSolo: true, side: true }, side: true, key: true, own: null });
}
function pcrItemName(kind, id) {
  const a = pcrRwAch(kind, id); if (a && ACH_BY[a]) return ACH_BY[a].reward.name;
  if (PCR_ICO_NAME[id]) return PCR_ICO_NAME[id];
  return id.replace(/^(dn|fd|tn|hs|pc)(?=[A-Z])/, '').replace(/([A-Z])/g, ' $1').trim().toUpperCase();
}
function pcrRewardPic(rw, x, y, r) {   // (the sticker note's picture of a reward)
  if (rw.kind === 'gear') { ctx.fillStyle = GEAR.col.gold; ctx.fillRect(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8); }
  else if (rw.kind === 'jacket') { ctx.fillStyle = PCR.shop.jacket; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill(); }
  else drawStar(x, y, r * 0.6, rw.kind === 'iconic' ? '#ff9f3f' : '#ffd23f', '#8a5a00');
}

// Career stickers' moments (each through pcrAch)
function pcrCount(id, n) { const c = pcr.cnt || (pcr.cnt = {}); c[id] = (c[id] || 0) + 1; if (c[id] >= n) pcrAch(id); }
function pcrTdNote(s, passTd, two) {   // (touchdown, before the celebration is asked for)
  const me = pcrMe(); if (!pcr.g || !me || two) return;
  const mine = !!s && s.src === me, threw = passTd && !!qb && qb.src === me;
  pcr.g.ice = (mine || threw) && game.quarter >= 4 && game.secs <= PCR.ach.iceSecs && game.blue > game.red && game.blue - 6 <= game.red;
  if (pcr.g.ice) pcrAch('carIce');
  if (mine && (kickoffPlay || puntRet || puntRetPlay)) pcrAch('carKrTd');
  if (mine && pcr.g.cf === runPid) pcrAch('carCalled');
}
function pcrHandsNote(L, T, me) {   // (pcrTally, before the tally moves on: ALL HANDS)
  const c = playCatcher; if (!c) return;
  if (pcr.pos === 'WR' && (L.rc || 0) > (T.rc || 0) && c.src === me && c.oneHanded) pcrCount('carHands', PCR.ach.hands);
  if (pcr.pos === 'QB' && (L.pc || 0) > (T.pc || 0) && c.src !== me && c.x - los >= PCR.ach.deepYd * YL) pcrCount('carHands', PCR.ach.hands);
}
function pcrGameMarks(me, blue, red, G) {   // (pcrGameDone, with the game's state it just dropped)
  const yr = LEAGUE.year || 1, T = pcr.teams || (pcr.teams = []), played = !!me && !!G && !G.out;
  if (!me || isOut(me)) pcr.missYr = yr;   // (IRON MAN: a game he missed hurt)
  if (T.indexOf(season.team) < 0) T.push(season.team); if (T.length >= PCR.ach.teams) pcrAch('carJourney');
  if (played && MATCH.opp === pcr.home && blue > red) pcrAch('carHome');
  const L = played ? (PST[me.name] || { games: [] }).games.slice(-1)[0] : null, c = PCR.ach.century[pcr.pos];
  if (L && c && (L[c[0]] || 0) >= c[1]) pcrAch('carCentury');
}
function pcrYearMarks(yr) {   // (pcrSeasonEnd)
  const me = pcrMe(), t = PCR.ach.thousand[pcr.pos];
  if (t && pcrSeasonTot(t[0], yr) >= t[1]) pcrAch('carThousand');
  if (me && pcr.missYr !== yr && pstGames(me.name).filter(g => g.yr === yr).length >= SEASON_WEEKS - 2) pcrAch('carIron');
  if (pcr.tyT === season.team) pcr.tyN = (pcr.tyN || 0) + 1; else { pcr.tyT = season.team; pcr.tyN = 1; }
  if (pcr.tyN >= PCR.ach.lifer) pcrAch('carLifer');
}

// the screen
function pcrUpgOpen(tab) { PCRU.tab = tab || 0; PCRU.page = 0; PCRU.sel = null; PCRU.gv = null; PCRU.gcat = 0; pcrPvFree(); results.screen = 'pcrupg'; }
function pcrUpgClose() { pcrPvFree(); freeCanvas(PCRU.bg); PCRU.bg = null; PCRU.gv = null; results.screen = 'pcrhome'; autosaveSoon(); }
function pcrTabDraw(b, label, on, badge) {   // a folder tab standing on the page below it
  UI_BTNS.push(b);
  const y0 = on ? b.y - 6 : b.y, x0 = b.x, x1 = b.x + b.w, yb = b.y + b.h;
  ctx.save(); ctx.beginPath(); ctx.moveTo(x0 - 8, yb); ctx.lineTo(x0, y0 + 10); ctx.quadraticCurveTo(x0 + 2, y0, x0 + 14, y0); ctx.lineTo(x1 - 14, y0); ctx.quadraticCurveTo(x1 - 2, y0, x1, y0 + 10); ctx.lineTo(x1 + 8, yb); ctx.closePath();
  ctx.fillStyle = on ? '#fffdf4' : '#e3d7b6'; ctx.fill(); ctx.strokeStyle = 'rgba(40,50,70,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = on ? RES.line : RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(label, (x0 + x1) / 2, (y0 + yb) / 2, b.w - 20, 30, 18, 1);
  if (badge) { ctx.fillStyle = '#d4281f'; ctx.beginPath(); ctx.arc(x1 - 6, y0 + 4, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 13px monospace'; ctx.fillText(String(badge), x1 - 6, y0 + 5); }
  ctx.restore();
}
function pcrUpgDraw() {
  const me = pcrMe(); if (!pcr || !me) { results.screen = pcr ? 'pcrhome' : 'start'; return; }
  uiModal(); achWoodBg(PCRU);
  resPanel(60, 100, 320, 500, [], RES.bright);
  const kt = season.team;
  pcrGearFig(me, kt, PCRU.tab === 1 ? pcrGearPv(me) : null);
  ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('UPGRADE', 220, 56, 300, 44, 40, 1);
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  { const rdy = me.upg || 0;   // (the XP bar lives on the home page's card)
    if (rdy) { const B = PCRU.xpBadge; ctx.fillStyle = '#2e8b57'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; uiText(`${rdy} READY`, B.x + B.w / 2, B.y + B.h / 2, B.w - 6, B.h - 4, 14, 1); } }
  menuBtn(PCRU.q, '?', RES.bright, 26);
  resPanel(400, 150, 850, 462, [], '#fffdf4');
  for (let i = 0; i < PCRU_TABS.length; i++) pcrTabDraw(PCRU.tabs(i), PCRU_TABS[i], PCRU.tab === i, i === 0 ? me.upg || 0 : 0);
  if (PCRU.tab === 0) pcrUpgAttrDraw(me); else if (PCRU.tab === 1) pcrGearRows(me); else if (PCRU.tab === 2) pcrAnimDraw(); else pcrUpgPerksDraw();
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function pcrUpgClick(p) {
  const me = pcrMe(); if (!pcr || !me) return;
  if (inBtn(p, BACK_BTN)) { pcrUpgClose(); return; }
  if (inBtn(p, PCRU.q)) { tourStart(PCRU.tab === 3 ? 'pcrPerks' : 'pcrUpg', true); return; }
  for (let i = 0; i < PCRU_TABS.length; i++) if (inBtn(p, PCRU.tabs(i))) { if (PCRU.tab !== i) { PCRU.tab = i; PCRU.gv = null; pcrPvFree(); pcrSnd('flip'); } return; }
  if (PCRU.tab === 0) pcrUpgAttrClick(p, me); else if (PCRU.tab === 1) pcrGearRowsClick(p, me); else if (PCRU.tab === 2) pcrAnimClick(p); else pcrUpgPerksClick(p);
}

// ATTRIBUTES: franchise's upgrade path (upgradeAttr, its costs and caps); this week's drill focus gives part of the cost back
function pcrUpgAttrDraw(me) {
  pcrCard(400, 150, 850, 462);   // (the whole panel: its border is the panel's)
  if (me.upg > 0) ATTRS[me.group].forEach((a, j) => { if (upgOpen(me, a)) { upgGlowBtn(j, PCRU.plus(j)); menuBtn(PCRU.plus(j), '+', IN_GAME_PAPER.green, 20); } });
}
function pcrUpgAttrClick(p, me) {
  const A = ATTRS[me.group];
  for (let j = 0; j < A.length; j++) if (inBtn(p, PCRU.plus(j))) {
    if (!(me.upg > 0) || !upgOpen(me, A[j])) { pcrSnd('locked'); return; }
    if (upgradeAttr(season.team, me, A[j])) { if (pcrWk().focus === A[j]) me.xp = (me.xp || 0) + PCR.focus.refund * upgCost(me); btnSndAs('none'); upgradeSfx(); }
    return;
  }
}

// GEAR: the rows (also NEW PLAYER's gear page: owned = plain + rewards, the rest price-tagged for later); arrows preview, an owned option is worn at once, BUY = bought and worn
function pcrGearPv(m) {   // his gear with the rows' previews on top (the figure)
  let g = gearFill(m, m.group); const V = PCRU.gv; if (!V) return g;
  for (const k in V) { const b = GEAR.bits[k], mk = ((1 << b[1]) - 1) << b[0]; g = (g & ~mk) | ((V[k] << b[0]) & mk); }
  return g;
}
const pcrGv = (G, key) => key === 'towelC' && G.towelC2 ? 2 : G[key] | 0;   // (a row's value: the towel's TEAM 2 = towelC + towelC2)
function pcrGs(m, key, v) { if (key === 'towelC') { gearSet(m, 'towelC', v ? 1 : 0); gearSet(m, 'towelC2', v === 2 ? 1 : 0); } else gearSet(m, key, v); }
const pcrGearCat = () => PCR.gear.cats[Math.min(PCR.gear.cats.length - 1, PCRU.gcat || 0)];
const pcrGearRow = key => { const R = PCR.gear.rows; for (let i = 0; i < R.length; i++) if (R[i][0] === key) return R[i]; return null; };
function pcrGearRows(m) {   // one category at a time (HEAD / ARMS / FEET / EXTRAS on the shelf tabs), a big row an item
  const G = gearOf(m), V = PCRU.gv || {}, C = PCR.gear.cats, cat = pcrGearCat();
  for (let i = 0; i < C.length; i++) { const t = PCRU.sh(i); t.wrap = 2; menuBtn(t, C[i][0], (PCRU.gcat || 0) === i ? SEL : RES.bright, 15); }
  for (let i = 0; i < cat[1].length; i++) { const row = pcrGearRow(cat[1][i]); if (!row) continue;
    const [key, label, names] = row, cur = pcrGv(G, key), sh = V[key] != null ? V[key] : cur, l = PCRU.gl(i), b = PCRU.gb(i), it = key + ':' + sh;
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiWrap(label, 424, l.y + l.h / 2, 226, 44, 18, 2);
    menuBtn(l, '<', RES.bright, 22); menuBtn(PCRU.gr(i), '>', RES.bright, 22);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiWrap(names[sh] || String(sh), (l.x + l.w + PCRU.gr(i).x) / 2, l.y + l.h / 2, 150, 44, 18, 2);
    if (sh === cur) { ctx.fillStyle = '#2e8b57'; uiWrap('WORN', b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 18, 1); continue; }
    const a = pcrRwAch('gear', it);
    if (a) { pcrFoil(b, a); continue; }
    const pr = PCR.shop.gear[key]; b.wrap = 2;
    if (pcr && !pcrForm) menuBtn(b, `BUY ${pr}¤`, RES.bright, 18, null, pcr.coins >= pr); else { ctx.fillStyle = RES.dim; uiWrap(`${pr}¤ LATER`, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 18, 1); }
  }
}
function pcrFoil(b, a) {   // (a reward's card: a foil star and the sticker's name in place of a price)
  drawStar(b.x + 14, b.y + b.h / 2, 11, '#ffe27a', '#8a5a00'); ctx.fillStyle = '#8a5a00'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiWrap(ACH_BY[a] ? ACH_BY[a].name : a, b.x + 30, b.y + b.h / 2, b.w - 32, b.h - 4, 14, 2);
}
function pcrGearRowsClick(p, m) {
  const G = gearOf(m), V = PCRU.gv || (PCRU.gv = {}), C = PCR.gear.cats, cat = pcrGearCat();
  for (let i = 0; i < C.length; i++) if (inBtn(p, PCRU.sh(i))) { if ((PCRU.gcat || 0) !== i) { PCRU.gcat = i; PCRU.gv = null; pcrSnd('flip'); } return; }
  for (let i = 0; i < cat[1].length; i++) { const row = pcrGearRow(cat[1][i]); if (!row) continue; const key = row[0], n = row[2].length, cur = pcrGv(G, key), sh = V[key] != null ? V[key] : cur;
    const d = inBtn(p, PCRU.gr(i)) ? 1 : inBtn(p, PCRU.gl(i)) ? -1 : 0;
    if (d) { const v = (sh + d + n) % n; if (pcrOwns('gear', key + ':' + v)) { pcrGs(m, key, v); delete V[key]; pcrSnd('card'); } else V[key] = v; return; }
    if (inBtn(p, PCRU.gb(i)) && V[key] != null) { const it = key + ':' + V[key], pr = PCR.shop.gear[key];
      if (!pcr || pcrForm || pcrRwAch('gear', it) || pcr.coins < pr) { pcrSnd('locked'); return; }
      pcr.coins -= pr; pcrOwn().gear.push(it); pcrGs(m, key, V[key]); delete V[key]; pcrSnd('coin'); autosaveSoon(); return; }
  }
}

// ANIMATIONS: shelves of celebrations by event + ICONIC; BUY then EQUIP. Each card is a preview of its move (his figure in his kit, baked a few frames a paint:
// PCRU.cv = { key, cards: [{ id, n, fr, secs, t0, p, c }], t0 }); all play once together when the page's bakes are done, then hold the last frame; a click replays one
function pcrShelf(k) {
  if (k === 'ico') { const pos = pcr ? pcr.pos : 'WR'; return PCR.shop.iconic.filter(r => !r[2] || r[2] === pos); }
  return PCR.shop.starter[k].map(id => [id, 0]).concat(PCR.shop.celeb[k]);
}
function pcrPvFree() { const V = PCRU.cv; if (V) for (let i = 0; i < V.cards.length; i++) { const fr = V.cards[i].fr; for (let j = 0; j < fr.length; j++) freeCanvas(fr[j]); } PCRU.cv = null; }
function pcrCvSet(L) {   // the page's card set (a new shelf / page / tab frees the old one)
  const key = PCRU.shelf + ':' + PCRU.page + ':' + (pcr ? pcr.pos : '');
  if (PCRU.cv && PCRU.cv.key === key) return PCRU.cv;
  pcrPvFree();
  const cards = [], n = PCRU.perPage;
  for (let j = 0; j < n; j++) { const r = L[PCRU.page * n + j]; if (!r) break; cards.push({ id: r[0], n: 0, fr: [], secs: 0, t0: -1, p: null, c: null, bad: false }); }
  return (PCRU.cv = { key, cards, t0: -1 });
}
function pcrCvFrame(cd, i) {   // bake frame i of a card's move (game state put back: clock, the kit)
  const m = pcrMe(), kt = season.team, b = PCRU.card(0), F = PCR_FIG, B = F.box, k = F.k * b.h / B.h, oy = (F.oy - B.y) * b.h / B.h, c0 = clock, keep = Object.assign({}, TEAMS.off);
  Object.assign(TEAMS.off, makeKit(kt, 'home'));
  try {
    if (!cd.c) {
      const mv = CELEB_MOVES[cd.id]; if (!mv || !m || celebCastN(mv).pop() > 1) { cd.bad = true; return; }
      const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: m.look, gear: gearFill(m, m.group) }); p.faceShow = p.face;
      clock = 0;
      const c = celebMake(cd.id, p, [], { t0: 0, keep: true, env: { away: 1, goalX: 1.5 * YD, postX: 2.2 * YD, mid: 0, yLo: -1e9, yHi: 1e9 } });
      Object.assign(c.cels[0], { aim: 0.2, dist: 1 }); c.cast.forEach((q, k2) => { q.cel = c.cels[k2]; });
      cd.p = p; cd.c = c; cd.secs = c.mv.secs;
    }
    const N = PCRU.cardN, t = cd.secs * i / (N - 1), p = cd.p; clock = t;
    celebPlace(cd.c, Math.max(0, Math.min(cd.secs, celebWarp(cd.c.mv, cd.c.cels[0], t)))); p.x = 0; p.y = 0;
    ctx.save(); ctx.setTransform(PCRU.cardK, 0, 0, PCRU.cardK, 0, 0);   // (a capped bake scale: 64 small frames, never canvas-sized ones)
    try { cd.fr[i] = ctxBake(0, 0, b.w, b.h, () => { ctx.save(); ctx.translate(b.w / 2, oy); ctx.scale(k, k); drawPlayer(p); ctx.restore(); }); } finally { ctx.restore(); }
    cd.n = i + 1;
  } catch (e) { console.warn(e); cd.bad = true; }
  finally { clock = c0; Object.assign(TEAMS.off, keep); }
}
function pcrCvTick(V) {   // a slice of the page's bakes: frame 0 of every card first, then the rest, until PCRU.bakeMs is spent (at least one frame)
  const t0 = performance.now(), N = PCRU.cardN; let did = false, left = false;
  for (let pass = 0; pass < 2; pass++) for (let j = 0; j < V.cards.length; j++) { const cd = V.cards[j]; if (cd.bad) continue;
    const want = pass === 0 ? 1 : N;
    while (cd.n < want && !cd.bad) { if (did && performance.now() - t0 > PCRU.bakeMs) { left = true; break; } pcrCvFrame(cd, cd.n); did = true; }
    if (left) break; }
  if (did) fpsQuiet();
  for (let j = 0; j < V.cards.length && !left; j++) if (!V.cards[j].bad && V.cards[j].n < N) left = true;
  if (left) { menuMoving = true; return false; }
  if (V.t0 < 0) { V.t0 = uiNow(); for (let j = 0; j < V.cards.length; j++) V.cards[j].t0 = V.t0; }   // (every bake ready: all play once together)
  return true;
}
function pcrCvDraw(cd, b) {   // a card's preview: the frame for its clock, the last one held once it has played
  const n = cd.n; if (!n) return;
  let i = 0;
  if (cd.t0 >= 0 && n === PCRU.cardN) { const u = (uiNow() - cd.t0) / 1000; i = u >= cd.secs ? n - 1 : Math.floor(u / cd.secs * (n - 1)); if (u < cd.secs) menuMoving = true; }
  const c = cd.fr[Math.min(n - 1, i)]; if (c && c.width) ctx.drawImage(c, b.x, b.y, b.w, b.h);
}
function pcrAnimDraw() {
  const k = PCRU_SH[PCRU.shelf], L = pcrShelf(k), kind = k === 'ico' ? 'iconic' : 'celeb', EQ = k === 'ico' ? pcrIcoList() : pcrCelEq(k), n = PCRU.perPage, pages = Math.max(1, Math.ceil(L.length / n));
  PCRU.page = Math.min(PCRU.page, pages - 1);
  for (let i = 0; i < PCRU_SH.length; i++) { const t = PCRU.sh(i); t.wrap = 2; menuBtn(t, PCRU_SHN[i], PCRU.shelf === i ? SEL : RES.bright, 15); }
  if (pages > 1) { menuBtn(PCRU.pg(0), '◂', RES.bright, 18, null, PCRU.page > 0); menuBtn(PCRU.pg(1), '▸', RES.bright, 18, null, PCRU.page < pages - 1); }
  const V = pcrCvSet(L); pcrCvTick(V);
  for (let j = 0; j < V.cards.length; j++) { const cd = V.cards[j], r = L[PCRU.page * n + j], [id, pr] = r, b = PCRU.card(j), own = pr === 0 || pcrOwns(kind, id), on = EQ.indexOf(id) >= 0, a = pcrRwAch(kind, id);
    menuBtn(PCRU.pv(j), '', PCRU.sel === id ? '#fff3a0' : own ? RES.bright : '#ece7d8', 16, () => {   // (the preview fills the card edge to edge; its name on a paper band at the top)
      ctx.fillStyle = own ? '#eef0e6' : '#e2ddcc'; ctx.fillRect(b.x, b.y, b.w, b.h);
      pcrCvDraw(cd, b);
      ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,253,244,0.78)'; ctx.fillRect(b.x, b.y, b.w, 34);
      ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(pcrItemName(kind, id), b.x + b.w / 2, b.y + 17, b.w - 12, 32, 16, 2);
      ctx.fillStyle = 'rgba(255,253,244,0.78)'; ctx.fillRect(b.x, b.y + b.h - 56, b.w, 56);
      if (a) drawStar(b.x + b.w - 16, b.y + 50, 12, achHas(a) ? '#ffd23f' : '#ffe9a0', '#8a5a00');
    });
    const cb = PCRU.cb(j); cb.wrap = 2;
    if (own) menuBtn(cb, on ? 'EQUIPPED' : pr === 0 ? 'EQUIP · STARTER' : 'EQUIP', on ? SEL : RES.bright, 15);
    else if (a) pcrFoil(cb, a);
    else menuBtn(cb, `BUY ${pr}¤`, RES.bright, 16, null, pcr.coins >= pr); }
}
function pcrAnimClick(p) {
  for (let i = 0; i < PCRU_SH.length; i++) if (inBtn(p, PCRU.sh(i))) { if (PCRU.shelf !== i) { PCRU.shelf = i; PCRU.page = 0; pcrPvFree(); pcrSnd('flip'); } return; }
  const k = PCRU_SH[PCRU.shelf], L = pcrShelf(k), kind = k === 'ico' ? 'iconic' : 'celeb', EQ = k === 'ico' ? pcrIcoList() : pcrCelEq(k), n = PCRU.perPage;
  if (inBtn(p, PCRU.pg(0))) { if (PCRU.page > 0) { PCRU.page--; pcrPvFree(); } return; }
  if (inBtn(p, PCRU.pg(1))) { if (PCRU.page < Math.ceil(L.length / n) - 1) { PCRU.page++; pcrPvFree(); } return; }
  for (let j = 0; j < n; j++) { const r = L[PCRU.page * n + j]; if (!r) break; const [id, pr] = r, own = pr === 0 || pcrOwns(kind, id), q = EQ.indexOf(id);
    if (inBtn(p, PCRU.cb(j))) {
      if (!own) { if (pr == null || pcr.coins < pr) { pcrSnd('locked'); return; } pcr.coins -= pr; pcrOwn()[kind].push(id); if (k === 'ico' || EQ.length < PCR.shop.eqMax) EQ.push(id); pcrSnd('coin'); autosaveSoon(); return; }
      if (q >= 0) { if (k !== 'ico' && EQ.length <= 1) { pcrSnd('locked'); return; } EQ.splice(q, 1); }
      else { if (k !== 'ico' && EQ.length >= PCR.shop.eqMax) { pcrSnd('locked'); note(`${PCR.shop.eqMax} EQUIPPED: TAKE ONE OFF FIRST`); return; } EQ.push(id); }
      pcrSnd('card'); autosaveSoon(); return; }
    if (inBtn(p, PCRU.pv(j))) { PCRU.sel = id; const V = PCRU.cv, cd = V && V.cards[j]; if (cd && cd.n === PCRU.cardN) cd.t0 = uiNow(); return; }   // (replay this card's move)
  }
}

// PERKS tab's STAR FACTOR row: the milestone's three (pcrXfOffer), one bought with waiting upgrades
function pcrXfDraw(me) {
  const X = PCRU.xfBox;
  if (me.tier === 'X' || pcr.xfDone) { drawStar(X.x + 30, X.y + 40, 18, '#ffd23f', '#8a5a00'); ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(`STAR FACTOR: ${(ABIL_DEFS[me.ability] && ABIL_DEFS[me.ability].name) || me.ability}`, X.x + 60, X.y + 40, X.w - 80, 30, 20, 1); return; }
  if (!pcr.xfIds) { ctx.strokeStyle = RES.dim; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeRect(X.x, X.y, X.w, X.h); ctx.setLineDash([]); ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`STAR FACTORS COME AT ${PCR.xfStars} STARS`, X.x + X.w / 2, X.y + X.h / 2, X.w - 40, 30, 20, 1); return; }
  pcr.xfIds.forEach((id, i) => { const b = PCRU.xf(i); ctx.fillStyle = '#fff6d2'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
    drawStar(b.x + 22, b.y + 26, 12, '#ffd23f', '#8a5a00'); ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText((ABIL_DEFS[id] && ABIL_DEFS[id].name) || id, b.x + 42, b.y + 26, b.w - 52, 26, 18, 1);
    menuBtn(PCRU.xfb(i), `${PCR.xfCost} UPG`, RES.bright, 16, null, (me.upg || 0) >= PCR.xfCost); });
}
function pcrXfClick(p, me) {
  if (!pcr.xfIds || me.tier === 'X' || pcr.xfDone) return;
  for (let i = 0; i < pcr.xfIds.length; i++) if (inBtn(p, PCRU.xfb(i))) {
    if ((me.upg || 0) < PCR.xfCost) { pcrSnd('locked'); return; }
    me.upg -= PCR.xfCost; pcrXfTake(pcr.xfIds[i]); pcr.xfIds = null; btnSndAs('none'); upgradeSfx(); return;
  }
}
// --- career grade
// a play you were on the field for = marks (one plus or minus each, PCR.gr.marks), read at the whistle from what pcrGrTick saw; they add up to the game's grade (pcr.g.gr)
// and move trust, 'ob' (did your job) marks weighing most at low trust and 'pr' (production) at high trust. The head coach's style scales minuses, his expected grade and one subject
function pcrGrPr() { const R = PCR.gr, s = Math.max(0, Math.min(1, pcr.trust / 100)); return R.mixLo + (R.mixHi - R.mixLo) * s * s * (3 - 2 * s); }   // ('pr' marks' share of the mix now)
function pcrGrSep(r) { let b = Infinity; for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length], q = Math.hypot(d.x - r.x, d.y - r.y); if (q < b) b = q; } return b / YD; }   // (yd to the nearest defender)
const pcrGrPct = (v, a) => Math.max(0, Math.min(100, PCR.gr.base + PCR.gr.span * v / (a + PCR.gr.prior)));   // (a grade 0-100 from the weighted plusses v over all marks a)
function pcrGrLetter(p) { const C = PCR.gr.cut; for (let i = 0; i < C.length; i++) if (p >= C[i][0]) return C[i][1]; return 'F'; }
const PCR_STYLE = {};   // (team:coach -> his style, a hash of the two: nothing saved, a trade or a new coach = a new style)
function pcrCoachStyle(team) {
  const S = STAFF[team], k = team + ':' + ((S && S.hc && S.hc.name) || ''); let c = PCR_STYLE[k]; if (c) return c;
  let h = 2166136261; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
  h >>>= 0; const R = PCR.gr, st = R.styles[h % R.styles.length];
  return (PCR_STYLE[k] = { n: st.n, minus: st.minus, ex: st.ex, lean: R.leans[(h >>> 8) % R.leans.length] });
}
function pcrGrMark(id) {   // one plus or minus for this play: into the game's grade and trust
  const G = pcr.g, R = PCR.gr, M = R.marks[pcr.pos], m = id && M && M[id]; if (!m || !G || pcr.col || !pcrGameOn()) return;
  const st = pcrCoachStyle(season.team), sub = m[0], pr = pcrGrPr(), w = 2 * (R.kind[sub] === 'pr' ? pr : 1 - pr);
  let v = m[1]; if (v < 0) v *= st.minus; if (R.lean[st.lean][pcr.pos] === sub) v *= R.leanK;
  const gr = G.gr || (G.gr = { v: 0, a: 0, sub: {} }), s = gr.sub[sub] || (gr.sub[sub] = [0, 0]);
  gr.v += v * w; gr.a += Math.abs(v) * w; s[0] += v; s[1] += Math.abs(v);
  pcrTrust(v * w * R.trustK); grsMark(v);
}
function pcrGrTick(G, r, dt) {   // (every step of a play you are on the field for) what the whistle's marks read: the throw, the route's first point, blocks, a scramble
  if (!G || pcr.col) return;
  if (state === 'pre') { G.grS = 0; if (G.grA0 == null) G.grA0 = audiblesLeft; return; }
  if (!r || state === 'done') return;
  if (!G.grS) { G.grS = 1; G.grT0 = clock; G.grX = r.x; G.grY = r.y; G.grRd = Infinity; G.grThT = -1; G.grThS = 0; G.grBT = 0; G.grM = 0; G.grAs = r.assign || null; G.grScr = 0;
    G.grHot = hotUsed.size > 0 || (G.grA0 != null && audiblesLeft < G.grA0) ? 1 : 0; G.grA0 = null; }
  if (G.grThT < 0 && state === 'flight') { G.grThT = clock - G.grT0; G.grThS = tgt ? pcrGrSep(tgt) : 0; if (G.cf === runPid && G.cfSep < 0) G.cfSep = pcrGrSep(r); }
  if (G.grThT < 0 && !isRunPlay && r.path && r.path.length) { const q = Math.hypot(r.x - r.path[0][0], r.y - r.path[0][1]); if (q < G.grRd) G.grRd = q; }
  if (pcr.pos === 'QB') { if (state === 'run' && runner === r && G.call && !G.call.run) G.grScr = 1; return; }
  if (isRunPlay && r !== runner) { let hit = false; for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.blockers && d.blockers.indexOf(r) >= 0) { G.grM |= 1 << i; hit = true; } } if (hit) G.grBT += dt; }
}
function pcrGrPlay(L) {   // (pcrTally) this play's marks
  const G = pcr.g, R = PCR.gr, K = R.keys[pcr.pos]; if (!G || !K) return;
  const T = G.grL || (G.grL = {}), n = k => (L[k] || 0) - (T[k] || 0), mk = pcrGrMark, live = G.grS && !pcr.col; G.grS = 0;
  if (live && pcr.pos === 'QB') {
    if (G.grThT >= 0) { mk(G.grThS >= R.openYd ? 'open' : G.grThS < R.covYd ? 'cov' : null); mk('clean'); }
    if (n('sq') > 0 && clock - G.grT0 >= R.sackS) mk('sackBad');
    if (G.grScr) mk('scramble');
    for (let i = n('pc'); i > 0; i--) mk('comp'); for (let i = n('pt'); i > 0; i--) mk('td'); for (let i = n('pi'); i > 0; i--) mk('pick'); for (let i = n('fm'); i > 0; i--) mk('fum');
    if (G.grHot && (n('py') + n('cy') >= R.audYd || n('pt') + n('ct') > 0)) mk('cmd');
  } else if (live && pcr.pos === 'WR') {
    const r = pcrMineR();
    if (r && isRunPlay && r !== runner) {
      const as = G.grAs, ai = !as ? -1 : dl.indexOf(as) >= 0 ? dl.indexOf(as) : back7.indexOf(as) >= 0 ? dl.length + back7.indexOf(as) : -1;
      if (!G.grM) { if (clock - G.grT0 >= R.blkMinS) mk('blkMiss'); }
      else { let b = 0; for (let m = G.grM; m; m &= m - 1) b++; mk(ai < 0 || (G.grM >> ai) & 1 ? 'blkOk' : 'blkWrong'); if (G.grBT >= R.blkS) mk('blkEff'); if (b >= 2) mk('multi'); }
      for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.flat && d.flat.t >= G.grT0 && d.pancakeTried && d.pancakeTried.has(r)) mk('pancake'); }
    } else if (r && !isRunPlay && r.path && r.path.length) {
      const t = G.grThT >= 0 ? G.grThT : clock - G.grT0, need = Math.hypot(G.grX - r.path[0][0], G.grY - r.path[0][1]) / YD / R.routeV + R.routeSlack;
      if (G.grRd <= R.routeYd * YD) mk('route'); else if (t >= need && G.grRd > R.routeBad * YD) mk('routeBad');
    }
    if (G.cf === runPid && G.cfSep < 0 && r) G.cfSep = pcrGrSep(r);
    if (G.cf === runPid) mk(G.cfSep >= R.openYd ? 'cfOpen' : G.cfSep < R.covYd ? 'cfCov' : null);
    for (let i = n('rc'); i > 0; i--) mk('catch'); for (let i = n('rt'); i > 0; i--) mk('td'); for (let i = n('dr'); i > 0; i--) mk('drop'); for (let i = n('fm'); i > 0; i--) mk('fum');
  }
  for (let i = 0; i < K.length; i++) T[K[i]] = L[K[i]] || 0;
}
function pcrGpa() {   // the season's graded games { yr, sum, n, last = last season's average }: a new LEAGUE.year starts a new one
  const y = LEAGUE.year; let A = pcr.gpa; if (!A) A = pcr.gpa = { yr: y, sum: 0, n: 0, last: null };
  if (A.yr !== y) { if (A.n) A.last = A.sum / A.n; A.yr = y; A.sum = 0; A.n = 0; }
  return A;
}
function pcrGpaAvg() { const A = pcrGpa(); return A.n ? A.sum / A.n : A.last; }   // (this season's average grade, else last season's; null = none yet)
function pcrGpaK(k) { const a = pcrGpaAvg(); return a == null ? 0 : (a - PCR.gr.mid) * k; }   // (the average's term, k a grade point)
function pcrGrEnd(G, me) {   // (pcrGameDone, a game you played) the curve: trust by the grade against the one he expects from your spot; into the season's average
  const gr = G && G.gr; if (!gr || pcr.col) return;
  const R = PCR.gr, p = pcrGrPct(gr.v, gr.a), A = pcrGpa();
  pcrTrust((p - R.expect[me && pcrStarts(me) ? 0 : 1] - pcrCoachStyle(season.team).ex) * R.curveK);
  A.sum += p; A.n++; pcr.grLast = { p, l: pcrGrLetter(p), sub: gr.sub };   // (the last graded game, for the screens)
}
// --- career grade corner
// the live game's grade in the field's top right corner, shown only after a whistle that marked you: an arrow a mark, then the letter if it changed (old one erased, new one penciled)
// GRS = the show record, set in the step (grsMark from pcrGrMark, grsTick from update), only read by grsDraw. Not saved: a new pcr.g starts blank
const GRS_T = { r: 30, mx: 14, my: 60, arrow: 0.5, erase: 0.4, write: 0.55, hold: 1.4, fade: 0.5, vol: 0.35, ms: 520, font: 'bold 34px monospace', wob: 1.2,
  up: '#2e8b57', dn: '#c0392b', ink: { A: '#2e7d4f', B: '#2e7d4f', C: '#8a6d00', D: '#b03030', F: '#b03030' } };   // r = the paper's half size, my = below the TIMEOUT / REPLAY row (TOP_BAR + 12 .. + 50); times in s
const GRS = { g: null, q: new Int8Array(32), n: 0, t: -1, from: '', to: '', cur: '', s: 0 };   // q = this whistle's marks (1 / -1), cur = the letter last written, s = cues played (1 eraser, 2 pencil)
function grsLetter() { const gr = pcr.g && pcr.g.gr; return gr && gr.a > 0 ? pcrGrLetter(pcrGrPct(gr.v, gr.a)) : ''; }
function grsMark(v) {   // (pcrGrMark) one mark into the show
  const S = GRS; if (S.g !== pcr.g) { S.g = pcr.g; S.cur = ''; S.t = -1; }
  if (S.t < 0 || S.t > S.n * GRS_T.arrow) { if (S.t >= 0) S.cur = S.to; S.t = 0; S.n = 0; S.s = 0; S.from = S.cur; }
  if (S.n < S.q.length) S.q[S.n++] = v > 0 ? 1 : -1;
  S.to = grsLetter();
}
function grsEnd() { const T = GRS_T, S = GRS, A = S.n * T.arrow; return S.from === S.to ? A : A + (S.from ? T.erase : 0) + T.write + T.hold + T.fade; }
function grsTick(dt) {   // (update, every step while a show runs) its clock and its two cues
  const S = GRS, T = GRS_T; if (S.t < 0) return;
  if (S.g !== pcr.g || (state !== 'done' && state !== 'pre')) { S.cur = S.to; S.t = -1; return; }   // (a snap or a new game ends it)
  S.t += dt; const A = S.n * T.arrow;
  if (S.from !== S.to) {
    if (S.s < 1 && S.from && S.t >= A) { S.s = 1; sndRec('eraser', T.vol, { ms: T.ms, fade: 160 }); }
    if (S.s < 2 && S.t >= A + (S.from ? T.erase : 0)) { S.s = 2; sndRec('pencil', T.vol, { ms: T.ms, fade: 160, at: sndRnd() * SND_USE.penAt }); }
  }
  if (S.t >= grsEnd()) { S.cur = S.to; S.t = -1; }
}
function grsDraw() {   // (draw(), after the scoreboard) never in a replay, a reel or paused
  const S = GRS, T = GRS_T; if (S.t < 0 || !pcrGameOn() || (rec && rec.replaying) || hl || reelOn() || paused) return;
  const t = S.t, A = S.n * T.arrow, r = T.r, cx = W - TOP_PAD - T.mx - r, cy = TOP_BAR + T.my + r, ch = S.from !== S.to;
  const e0 = A, w0 = A + (S.from ? T.erase : 0), h0 = w0 + T.write, f0 = h0 + T.hold;
  let a = 1; if (t < 0.15) a = t / 0.15; if (ch && t > f0) a = Math.max(0, 1 - (t - f0) / T.fade); if (!ch && t > A - 0.15) a = Math.max(0, (A - t) / 0.15);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = 'rgba(40,40,50,0.55)'; ctx.lineWidth = 1.5;
  ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.strokeRect(cx - r + (Math.random() - 0.5) * T.wob, cy - r + (Math.random() - 0.5) * T.wob, 2 * r, 2 * r);
  if (t < A) {   // an arrow a mark
    const i = Math.min(S.n - 1, Math.floor(t / T.arrow)), u = (t - i * T.arrow) / T.arrow, up = S.q[i] > 0, d = up ? -1 : 1, off = (1 - Math.min(1, u * 3)) * 8 * -d;
    ctx.strokeStyle = up ? T.up : T.dn; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const jx = (Math.random() - 0.5) * T.wob, jy = (Math.random() - 0.5) * T.wob;
      ctx.beginPath(); ctx.moveTo(cx + jx, cy - d * 16 + off + jy); ctx.lineTo(cx + jx, cy + d * 4 + off); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx, cy + d * 18 + off); ctx.lineTo(cx - 11, cy + d * 3 + off); ctx.lineTo(cx + 11, cy + d * 3 + off); ctx.closePath(); ctx.fill();
  } else if (ch) {
    ctx.font = T.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (S.from && t < w0) {   // the old letter rubbed out
      const u = (t - e0) / T.erase; ctx.globalAlpha = a * (1 - u); ctx.fillStyle = T.ink[S.from[0]] || '#333'; ctx.fillText(S.from, cx + Math.sin(t * 60) * 2 * u, cy + 2);
      ctx.globalAlpha = a * 0.5 * Math.sin(u * Math.PI); ctx.fillStyle = '#d9d4c4'; ctx.fillRect(cx - 18 + Math.sin(t * 40) * 6, cy - 12, 36, 26);
    } else if (S.to) {   // the new one penciled in, left to right
      const u = Math.min(1, (t - w0) / T.write), tw = ctx.measureText(S.to).width;
      ctx.save(); ctx.beginPath(); ctx.rect(cx - tw / 2 - 4, cy - r, (tw + 8) * u, 2 * r); ctx.clip();
      ctx.fillStyle = T.ink[S.to[0]] || '#333';
      for (let k = 0; k < 2; k++) ctx.fillText(S.to, cx + (Math.random() - 0.5) * T.wob, cy + 2 + (Math.random() - 0.5) * T.wob);
      ctx.restore();
    }
  }
  ctx.restore();
}
// --- career result panel
// the result screen's COACH TRUST panel (drawResultsNow, a Career: in the season tiles' spot): your grade, your spot's subjects, trust from kickoff to now. PCR_RES = the game, set by pcrGameDone
const PCR_RES_T = { barS: 0.9, subs: { WR: ['ROUTES', 'BLOCKING', 'HANDS', 'HEAD'], QB: ['READS', 'POCKET', 'ACCURACY', 'COMMAND'] }, lit: '#d9a21b', stamp: { start: '#2e8b57', bench: '#c0392b' } };   // barS = the bar's move in s
let PCR_RES = null;   // { t0, t1, out, gr (pcr.grLast or null), ms = a milestone crossed, at = when the bar's move began (uiNow) }
function pcrResNote(G) {   // (pcrGameDone) what the result screen shows
  const t0 = G ? G.t0 : pcr.trust, t1 = pcr.trust, T = pcrPos().trust; let ms = null;
  for (let i = 1; i < T.length; i++) if (t0 < T[i].t && t1 >= T[i].t) ms = T[i];
  PCR_RES = { t0, t1, out: !G || G.out, gr: G && G.gr ? pcr.grLast : null, ms, at: null };
}
function pcrInkLetter(l, x, y, size) {   // a pencil letter: drawn twice, a fixed little offset (a still screen never wobbles)
  ctx.fillStyle = GRS_T.ink[l[0]] || RES.line; ctx.font = `bold ${size}px monospace`;
  ctx.globalAlpha = 0.55; ctx.fillText(l, x + 0.8, y + 0.6); ctx.globalAlpha = 1; ctx.fillText(l, x, y);
}
const PCR_GPA_Q = { x: 1206, y: 238, w: 30, h: 26 };   // (the home's SEASON GRADE ?, beside THIS WEEK)
function pcrGpaDraw() {   // (pcrHomeDraw, in season) the season's average letter, circled in pencil, right of THIS WEEK
  const a = pcrGpaAvg(); if (a == null) return;
  const l = pcrGrLetter(a), cx = 1178, cy = 251;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillStyle = RES.dim; uiText(pcrGpa().n ? 'SEASON GRADE' : 'LAST SEASON', cx - 22, cy, 170, 22, 15, 1);
  ctx.textAlign = 'center'; pcrInkLetter(l, cx, cy + 1, 20); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5;
  for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 0.6, cy + k * 0.4, 18 - k, 13 + k, -0.1 + k * 0.12, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore(); menuBtn(PCR_GPA_Q, '?', RES.bright, 18);
}
function pcrResPanel(x, y, w, h) {
  const P = PCR_RES, T = PCR_RES_T, Gs = PCR.game; resPanel(x, y, w, h, [['COACH TRUST', 16]]);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ry = y + 58, gr = !P.out && P.gr;
  if (gr) {
    pcrInkLetter(gr.l, x + 52, ry, 34); ctx.strokeStyle = RES.line; ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(x + 52 + k, ry + k * 0.5, 30 - k, 22 + k, -0.08 + k * 0.1, 0, Math.PI * 2); ctx.stroke(); }
    const S = T.subs[pcr.pos] || [];
    for (let i = 0; i < S.length; i++) { const sx = x + 150 + i * 92, s = gr.sub[S[i]];
      ctx.fillStyle = RES.dim; uiText(S[i], sx, ry - 16, 88, 16, 13, 1);
      if (s && s[1] > 0) pcrInkLetter(pcrGrLetter(pcrGrPct(s[0], s[1])), sx, ry + 8, 22); else { ctx.fillStyle = RES.dim; uiText('-', sx, ry + 8, 40, 22, 20, 1); } }
  } else { ctx.fillStyle = RES.dim; uiText(P.out ? 'DID NOT PLAY' : 'NO GRADE', x + 140, ry, 240, 26, 20, 1); }
  // the trust bar: kickoff -> now (flat when you did not play)
  const now = uiNow(); if (P.at == null) P.at = now;
  const u = P.out ? 1 : Math.min(1, (now - P.at) / 1000 / T.barS); if (u < 1) menuMoving = true;
  const e = u * u * (3 - 2 * u), v = P.out ? P.t0 : P.t0 + (P.t1 - P.t0) * e, bx = x + 16, by = y + 92, bw = w - 150;
  pencilBar(bx, by, bw, 18, v / 100, v >= 50 ? 'green' : v >= 30 ? 'yellow' : 'red', 16, 5); pcrTrustTicks(bx, by, bw);
  const TT = pcrPos().trust; for (let i = 1; i < TT.length; i++) if (TT[i].t > v) { const tx = bx + bw * TT[i].t / 100; ctx.strokeStyle = T.lit; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx, by - 6); ctx.lineTo(tx + 1, by + 24); ctx.stroke(); break; }
  const d = P.out ? 0 : Math.sign(Math.round(P.t1 - P.t0));
  if (d) { const ax = bx + bw + 24, ay = by + 9, c = d > 0 ? GRS_T.up : GRS_T.dn; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay + d * 10); ctx.lineTo(ax, ay - d * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, ay - d * 12); ctx.lineTo(ax - 8, ay - d * 1); ctx.lineTo(ax + 8, ay - d * 1); ctx.closePath(); ctx.fill(); }
  if (P.ms && u >= 1 && P.ms.n) { ctx.fillStyle = GRS_T.up; uiText(P.ms.n.toUpperCase(), bx + bw / 2, by + 30, bw, 14, 12, 1); }
  // STARTER / BENCHED: trust crossed the coach's line this game
  const st = !P.out && P.t0 <= Gs.startT && P.t1 > Gs.startT ? 'start' : !P.out && P.t0 >= Gs.benchT && P.t1 < Gs.benchT ? 'bench' : null;
  if (st && u >= 1) { ctx.translate(x + w - 62, y + 60); ctx.rotate(-0.18); ctx.strokeStyle = T.stamp[st]; ctx.fillStyle = T.stamp[st]; ctx.lineWidth = 3; ctx.strokeRect(-52, -16, 104, 32);
    uiText(st === 'start' ? 'STARTER' : 'BENCHED', 0, 1, 96, 26, 20, 1); }
  ctx.restore();
}
