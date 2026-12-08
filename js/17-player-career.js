// --- player career: tables
// CAREER mode: you are one drafted player (QB or WR; RB comes later), not the coach. The computer runs your team like any other.
// PCR = every tunable and table, pcr = the career's state (null = not in a Career; saved as the save's `pcr` block), pcrOn() = a Career game / week
// is the one on screen. Loaded after 00-16: nothing earlier touches PCR / pcr at load time, only inside functions.
// Every position difference comes from PCR.pos[pos]: arch (archetypes: base attribute weights summing to 5, `cap` = a low ceiling for one attribute,
// ht / wt = body offsets from the group's average, fit = what a team's scheme rewards, sig = signature perk id), goals, perks, ink, drills, trust tiers,
// chem (the REPS partner), depth (how many of the group play), snap (how your snaps come), age (decline start vs the group's), ev (events tag), rival.
// the Career's own button labels wear the franchise's button materials (10, BTN_LABEL_MAT: new keys only)
Object.assign(BTN_LABEL_MAT, { 'EXTEND': BM('contract', null, 'gold'), 'RENEGOTIATE': BM('contract', null, 'gold'), 'REQUEST A TRADE': BM('carbon', 'btnSwap'), 'TRADE TALK': BM('carbon', 'btnSwap'), 'FACE': BM('idcard'), 'GEAR': BM('clipboard', 'btnJersey'), 'DRAFT NIGHT': BM('ticket', 'btnFootball'), 'PERKS': BM('foil', 'star'),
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
      tw: { win: 3, loss: -4, goal: 3 },   // trust per win / loss / goal met (losses x the recruit's patience); a play's trust = its marks (PCR.gr)
      tk: ['pc', 'pt', 'pi', 'sq', 'fm'], toKeys: ['pi', 'fm'], inc: { key: 'py', n: 3000, cr: 3 },   // (inc = a deal's incentive: this season total pays cr credits)   // (your PST line's keys trust reads after each play; the turnovers that bench you)
      goals: ['catch', 'air', 'td'],   // GOAL_DEFS ids the QB's three goals a game come from
      arch: {
        pocket: { name: 'POCKET PASSER', w: { str: 0.9, spd: 0.7, acc: 1.35, pow: 1.0, awr: 1.05 }, cap: { spd: 8 }, ht: 1, wt: 4, fit: { pass: 1, form: 0.5 }, sig: 'qbTouch' },
        gun: { name: 'GUNSLINGER', w: { str: 1.0, spd: 0.85, acc: 0.95, pow: 1.35, awr: 0.85 }, cap: { awr: 9 }, ht: 1, wt: 8, fit: { pass: 1, form: 0 }, sig: 'qbDeep' },
        scram: { name: 'SCRAMBLER', w: { str: 0.9, spd: 1.4, acc: 0.85, pow: 0.95, awr: 0.9 }, cap: { acc: 10 }, ht: -1, wt: -10, fit: { pass: -1, form: -0.5 }, sig: 'qbRun' },
        gen: { name: 'FIELD GENERAL', w: { str: 0.85, spd: 0.8, acc: 1.05, pow: 0.9, awr: 1.4 }, cap: { pow: 9 }, ht: 0, wt: 0, fit: { pass: 0.5, form: 0.5 }, sig: 'qbRead' },
      } },
    WR: { open: true, name: 'RECEIVER', chem: 'QB', depth: 3, snap: 'form', age: -1, ev: 'wr', rival: 'CB', drills: ['release', 'contest', 'toetap', 'wr7'], perks: [], ink: {},
      // trust milestones: callFor = the coach's share of full CALL FOR ITs a game (QB trust adds its own, PCR.pt.cfLv), to = timeouts, route = R changes your own route before the snap, target = once a drive CALL FOR IT is a sure look, fourth = 4th down and the try are yours
      trust: [{ t: 0, callFor: 1, n: 'Coach gives you one CALL FOR IT' }, { t: 35, callFor: 2, n: 'Coach gives you two CALL FOR ITs' }, { t: 45, callFor: 2, to: 1, n: 'Timeouts are yours' },
        { t: 55, callFor: 2, to: 1, route: 1, n: 'R changes your route' }, { t: 80, callFor: 2, to: 1, route: 1, target: 1, n: 'GET ME THE BALL once a drive, QB willing' },
        { t: 90, callFor: 2, to: 1, route: 1, target: 1, fourth: 1, n: 'Fourth down is your call' }],
      tw: { win: 2.5, loss: -3, goal: 3 }, inc: { key: 'ry', n: 800, cr: 3 }, tk: ['rc', 'rt', 'dr', 'fm'], toKeys: ['dr', 'fm'], goals: ['wrRec', 'wrNoDrop', 'wr3rd'],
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
    rec: pcrRects(i => ({ x: 440 + i * 272, y: 206, w: 222, h: 84, mat: BM(['pcrFive', 'pcrThree', 'pcrWalk'][i]) })), recQ: { x: 1222, y: 94, w: 30, h: 30 }, recQT: { x: 1150, y: 84, w: 110, h: 112 },   // (one ? for the three recruits, top right of the position + recruit panel; recQT = its bigger tap area on TOUCH, clear of the buttons)
    arch: pcrRects((i, n) => { const w = Math.floor((812 - (n - 1) * 10) / n); return { x: 440 + i * (w + 10), y: 330, w, h: 190 }; }),
    diffPrev: { x: 440, y: 560, w: 50, h: 50 }, diffNext: { x: 720, y: 560, w: 50, h: 50 }, custom: { x: 790, y: 560, w: 210, h: 50, mat: BM('pcrGear', 'btnGearLive') },
    card: { x: 340, y: 120, w: 600, h: 440 },
  },
  nameMax: 14,
  // the GEAR page (01's GEAR kinds through gearOf / gearSet; looks only): a row a kind, its names by value
  gear: { rows: [['glove', 'GLOVES', ['KIT', 'BARE', 'WHITE', 'BLACK', 'TWO-TONE', 'GOLD TRIM']], ['wrist', 'WRISTS', ['NONE', 'TAPE ONE', 'TAPE BOTH', 'BAND ONE', 'BAND BOTH', 'PLAYBOOK', 'HONOR ROLL']],
      ['sleeve', 'SLEEVES', ['NONE', 'ONE', 'BOTH']], ['sleeveC', 'SLEEVE COLOUR', ['TEAM', 'BLACK', 'WHITE', 'TEAM 2']], ['tat', 'TATTOOS', ['NONE', 'FOREARM', 'UPPER ARM', 'BOTH']],
      ['cleat', 'CLEATS', ['KIT', 'WHITE', 'BLACK', 'HIGH-TOP SPATS']], ['towel', 'TOWEL', ['NONE', 'WHITE', 'TEAM 1', 'TEAM 2', 'BLACK', 'RED', 'BLUE', 'GOLD', 'GREEN', 'PINK', 'ORANGE']], ['visor', 'VISOR', ['NONE', 'CLEAR', 'SMOKE', 'TINTED']],
      ['eb', 'EYE BLACK', ['NONE', 'STRIPS', 'SMEARED', 'STICKER', 'TRIANGLES', 'ONE SIDE', 'PENCIL']],
      ['patch', 'PATCH', ['NONE', 'CAPTAIN C']], ['chain', 'CHAIN', ['NONE', 'GOLD']], ['cleatH', 'CLEAT COLOUR', ['KIT', 'HOMETOWN']], ['sleeveT', 'SLEEVE MARKS', ['NONE', 'TALLIES']],
      ['cleatX', 'CLEAT STYLE', ['NONE', 'ROOKIE STRIPE', 'SPEED LINES', 'GOLD']], ['visorG', 'VISOR TRIM', ['NONE', 'GOLD']], ['sleeveX', 'SPECIAL SLEEVES', ['NONE', 'GOLD ARM', 'WHITE-OUT']],
      ['pass', 'HALL PASS', ['NONE', 'HALL PASS']], ['patchX', 'BADGE', ['NONE', 'GOLD C', 'FOUNDER']],
      ['title', 'TITLE', ['NONE', 'THE A STUDENT', 'ALL-PRO', 'THE WINNER', 'THE EVERYWHERE MAN', 'THE LATE BLOOMER', 'THE PROFESSOR', 'THE FREELANCER', 'MR. ZERO ZERO', 'CLASS CLOWN']],
      ['foil', 'CARD FOIL', ['NONE', 'BRONZE', 'SILVER', 'GOLD', 'HOLO']], ['decS', 'DECAL', ['NONE', 'GOLD STAR']], ['decF', 'DECAL', ['NONE', 'FIVE STARS']], ['decG', 'DECAL', ['NONE', 'GLASS SLIPPER']]],
    cats: [['HEAD', ['visor', 'visorG', 'eb', 'decS', 'decF', 'decG']], ['ARMS', ['glove', 'wrist', 'sleeve', 'sleeveC', 'sleeveT', 'tat']], ['FEET', ['cleat', 'cleatH', 'cleatX']],
      ['EXTRAS', ['towel', 'pass', 'patch', 'patchX', 'chain', 'sleeveX']], ['CARD', ['title', 'foil']]],   // (the GEAR tab's shelves)
    kind: { title: 'title', foil: 'foil', decS: 'decal', decF: 'decal', decG: 'decal' } },   // (rows whose rewards are a TITLE / FOIL / DECAL sticker reward, not gear)
  // the week: three practice slots (DRILL / REPS / FILM / REST). xp = XP a grade (x sitXp for a man who doesn't start), dep = depth-battle bar a grade,
  // film = awareness XP, rest = condition back, chem = chemistry a REPS (0-100). salary = a rookie deal's credits a game by draft round.
  week: { slots: 3, xp: { bronze: 4, silver: 8, gold: 12 }, dep: { bronze: 0.06, silver: 0.12, gold: 0.2 }, sitXp: 1.5, film: 5, rest: 15, chem: 12, repsK: { bronze: 0.5, silver: 1, gold: 1.5 }, restTrust: 1, quietK: 0.35, depPlay: 0.08, depTrust: 0.002,
    salary: [4, 3, 2, 2, 1, 1, 1], trainerK: 1.5, ssSway: { QB: 0.8, WR: 0.5, RB: 0.5 }, ssGood: 50, ssBad: 15, ssTrust: 2 },
  // his own deal (credits, the CONTRACT folder): fair pay a week = base + per star + leverage + season grade (gpa a point over the average) - age past ageAt, inside pay;
  // ask = the team's first offer as a share of fair (+ agent); yrs = years he may sign for; bonusMax = signing bonus credits; trust = coach trust a talk that ends badly costs,
  // lockWk = weeks before he may ask again; inc = what the BIGGER INCENTIVE chip adds to its credits; chipK = interest each extra costs; renLev = leverage that opens a mid-deal RENEGOTIATE;
  // perPay / bonusK = the talks' interest per share of pay over their offer / per bonus credit (11's ngInterest)
  deal: { base: 1, star: 1, lev: 2, gpa: 0.05, ageAt: 30, age: 0.5, pay: [1, 10], ask: 0.85, agentAsk: 0.1, agentMod: 0.06, yrs: [1, 4], bonusMax: 8, trust: 4, lockWk: 3, inc: 2, chipK: 0.06, renLev: 0.62, perPay: 0.8, bonusK: 0.04 },
  // medals (pcrMedal*): s = the whole show (s), drop = the drop's share of it, big / small = radius over the home / in a slot, ribbon = its length (x radius), spark = pencil sparkles on gold
  medal: { s: 1.5, drop: 0.35, big: 56, small: 16, ribbon: 1.9, spark: 6, col: { bronze: ['#a8683a', '#d9965f'], silver: ['#8d99a6', '#dfe6ee'], gold: ['#d9a21b', '#ffe27a'] }, rib: { bronze: '#7d4a2a', silver: '#3d5a80', gold: '#b02a2a' } },
  // signature moves (PCR_SIG): achievement counts for the rare ones, bronze / silver / gold
  sig: { oneH: [5, 15, 30], pylon: [1, 4, 10], jump: [3, 10, 25], hurdle: [3, 10, 25], goalYd: 3 },
  homeUi: { right: { x: 680, y: 90, w: 560, h: 510 }, card: { x: 40, y: 90, w: 600, h: 510 }, slot: pcrRects(i => ({ x: 696 + i * 182, y: 274, w: 170, h: 50 })),   // (an empty slot is a + that opens the DRILL / REPS / FILM / REST card, pcrPop 'prac')
    q: { x: 1192, y: 98, w: 40, h: 36 }, hatch: { x: 692, y: 432, w: 536, h: 136 }, shelf: pcrRects(i => ({ x: 742 + i * 88, y: 466, w: 80, h: 92, mat: BM('pcrShelf') })), shPg: pcrRects(i => ({ x: i ? 1188 : 698, y: 488, w: 36, h: 48 })),
    hatchS: { x: 692, y: 372, w: 536, h: 196 }, shelfS: pcrRects(i => ({ x: 742 + i * 88, y: 452, w: 80, h: 92, mat: BM('pcrShelf') })), shPgS: pcrRects(i => ({ x: i ? 1188 : 698, y: 474, w: 36, h: 48 })),   // (in season the practice row is gone: the room is taller, its objects well under its title)
    locker: { x: 56, y: 536, w: 280, h: 56 }, legacy: { x: 344, y: 536, w: 280, h: 56 }, rival: 584,   // (shelf = the hatch's objects, shPg = its page arrows; locker / legacy = the strips at the card's foot; rival = the RIVAL line, inside the panel)
    links: pcrRects(i => ({ x: 141 + i * 223, y: 620, w: 211, h: 80, wrap: 2, mat: i === 2 ? BM('pcrTeam', 'btnJersey') : i === 3 ? BM('pcrId') : undefined })),   // (links: HOME_BACK / MENU_NEXT's row, even gaps; the settings gear = the franchise home's HOME_BTNS[0]; TEAM = its own locker-felt look)
    team: pcrRects(i => ({ x: 141 + 2 * 223, y: 620 - (i + 1) * 88, w: 211, h: 80 })),   // (TEAM's drop up, over the card: 0 = ROSTER, 1 = FRONT OFFICE) plus: pcrRects(j => ({ x: 600, y: 286 + j * 34, w: 30, h: 26 })),
    pop: { x: 290, y: 210, w: 700, h: 260 }, popTodo: { x: 290, y: 150, w: 700, h: 380 }, popCards: { x: 290, y: 30, w: 700, h: 660, cw: 270, ch: 248, gap: 40, cy: 130, bar: 22 },   // popCards = WHO STARTS? / POSITION BATTLE: the two men as player cards (cw x ch, cy below the top), each with his attribute bars under it (bar = px a row) cslot: pcrRects(i => ({ x: 696 + i * 106, y: 274, w: 98, h: 50 })), camp: pcrRects(i => ({ x: 696 + i * 90, y: 338, w: 84, h: 48 })),
    wish: pcrRects(i => ({ x: 816 + i * 82, y: 392, w: 76, h: 38 })), rehab: pcrRects(i => ({ x: 816 + i * 136, y: 332, w: 128, h: 36 })) },
  // receiver game day: relWin = s after the snap E counts as the release (relK = release score it adds, early / late = -relK / 2), brkWin = s before a cut E sharpens it
  // (+brkAgi per agility / awareness point over 9), brkK = the cut keeps this share of its speed loss, callW = CALL FOR IT's weight in the QB's target score (callLowW = a call past the trust tier's count), sureW = the once-a-drive ask,
  // watch = game speed while you are off the field or only blocking
  // position trust (PCR_PT): lvK = a level's read weight (COLD .. LOCKED IN), tgtW = x it in the CPU QB's score, third / red / scr / offRt = WARM third downs, HOT red zone and scrambles,
  // LOCKED IN off his route; coldOpen = x the open bar a COLD man needs, forceSep = yd a forced contested ball still needs, firstW = a trusted other's weight that makes him the first read,
  // nodMin = the trust term that counts as deciding a throw (nod / shake), cfLv = full CALL FOR ITs a game added by the level, vetAge = a VETERAN QB, wbV = yd/s back toward the line = working
  // back, oth = the QB's trust in other receivers (base + per star + first / second at the spot + per shared year to yrCap + a name hash spread), fightK / reactK / lineS = a QB Career's
  // receivers' contested-catch term, scramble reaction and the line's seconds on a shed at full trust, ms = the first WARM milestone note
  pt: { lvK: [-1, 0, 0.5, 1, 1.3], tgtW: 1.2, third: 0.6, red: 0.8, scr: 0.8, offRt: 1.5, coldOpen: 1.6, forceSep: 0.6, firstW: 0.5, nodMin: 0.7, cfLv: [0, 1, 1, 2, 2], vetAge: 31, wbV: 0.5,
    oth: { base: 30, star: 7, d0: 15, d1: 7, yr: 2, yrCap: 10, hash: 14 }, fightK: 0.08, reactK: 0.3, lineS: 0.08, ms: "He's looking for you now." },
  blk: { mag: 0.25, magNear: 0.45, near: 3, ang: 60 },   // steered blocking's magnet: share of the held direction bent toward his man (magNear inside near yd), only while held within ang deg of him
  wr: { qbHold: 1.25, pocketS: 0.45,   // qbHold = x the computer QB's set + read times in a Career receiver's game (not drills), pocketS = s his line's blockers hold longer (each rusher's shed)
    relWin: 0.45, relK: 2, brkWin: 0.3, brkAgi: 0.02, brkK: 0.45, callW: 2.5, callLowW: 0.8, sureW: 6, steerAim: 3, preWait: 6, relS: 0.9, relAcc: 1.6 },   // (relS = s after the snap a steered man accelerates at relAcc x WR_ACCEL, x REL.freeAccel unjammed: relStep's release)
  // Career receiver route running (pcrRrStep): eWait = s of steering with no E before the release is a free one; buf = s a combo's later keys extend
  // the first; late = s after a turn E still makes it a (rounded) technique cut; eAlone = s E waits for a direction before it means "run the route's
  // break"; winAgi = s of release window per agility + awareness point over 18; contactYd = the press man this close = a hands release; cut = deg off his
  // heading: lean / speed cut / plant / (wide) / stop; spdLoss = a speed cut's share of a break's loss; chopS = s of chop steps into a plant (x rtChop);
  // stopS / stopFloor = a stop's throttle (s, x top); minV = yd/s below which a turn is no cut; mag / magT / magAwr = deg the held direction snaps onto the
  // drawn leg (laptop / touch, + per awareness point over 9); frYd = yd off every drawn leg = FREELANCER; reroute = a jam walks him off his stem (yd/s, max
  // yd x jamBody, x by technique); rip = x the RIP odds away from / into his leverage; squeeze = a man this close on the cut side: x (1 + k) the loss, no sell;
  // q = the hands: cd s between swats, free = s the hand-fight slow is off after a won swat, burst yd/s, win = s the timing bonus lasts from the hand
  // landing (+ timed), odds base + per x the rating gap, armsK = x top with Q held and nobody on him, holdS = s held = the full extension, pushWin = s
  // before the ball arrives that times a push; pop / full = the forearm / the full extension: reach yd, yd of separation (x strength), t s, contest = x the
  // pushed man's PBU / pick odds, cost = x his speed, call = the forearm's rare flag, ride = rating gap that rides through it, floor = odds the shove
  // floors him, early = s of flight left that makes any push the shove
  rr: { eWait: 0.15, buf: 0.4, late: 0.12, eAlone: 0.12, winAgi: 0.015, contactYd: 0.9, cut: [25, 60, 110, 135], spdLoss: 0.35, chopS: 0.14, stopS: 0.22, stopFloor: 0.3,
    minV: 2, mag: 10, magT: 16, magAwr: 0.8, frYd: 4, reroute: { v: 2.2, max: 1.6, two: 1.3, off: 1, mir: 0 }, rip: { with: 1.25, into: 0.7 }, squeeze: { yd: 1.6, k: 0.6 },
    q: { cd: 0.6, free: 0.6, burst: 0.6, win: 0.15, timed: 0.15, base: 0.45, per: 0.06, armsK: 0.96, holdS: 0.5, pushWin: 0.45 },
    pop: { reach: 1.4, yd: 1, t: 0.35, contest: 0.75, cost: 0.95, call: 0.01, ride: 3 }, full: { yd: 2.2, t: 0.5, contest: 0.45, cost: 0.9, floor: 0.35, early: 0.6 } },
  battle: { xp: 12, dep: 0.15, trust: 2, force: false },   // POSITION BATTLE: xp = your win's XP (a gold drill's), dep / trust = DEPTH BATTLE and trust a win adds (a loss takes), force = roll every week (probes)
  tut: { readS: 2.5, after: 1, slowS: 0.4 },   // key drive tutorial: readS = s a read-only lesson stays up, after = s from a passed lesson to the snap, slowS = s the slow motion eases in   // (steerAim = yd ahead a held direction aims him; preWait = s the computer QB waits before the snap, SPACE = ready)
  chem: { spray: 0.25 },   // a QB's full chemistry with his receiver = this much less spray on throws to him
  focus: { rings: 'acc', pocket: 'awr', twomin: 'awr', routes: 'agi', gauntlet: 'bal', redzone: 'acc', hot: 'awr', onrun: 'spd', release: 'str', contest: 'ctc', toetap: 'awr', wr7: 'awr', refund: 0.3 },   // a week's drill focuses an attribute: an upgrade spent on it gives back this share of an upgrade's XP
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
  shop: { gear: { glove: 4, wrist: 3, sleeve: 3, sleeveC: 2, tat: 6, cleat: 4, towel: 2, visor: 5, eb: 2, patch: 6, chain: 6, cleatH: 5, sleeveT: 4, foil: 6 },
    celeb: { td: [['flexDouble', 4], ['flexOne', 4], ['topSpin', 6], ['dnRobot', 6], ['dnRunningMan', 6], ['headstand', 8], ['dnWorm', 8], ['backflip', 10], ['pcBallSpin', null], ['pcCapTip', null], ['pcMicDrop', null], ['pcToldYou', null], ['pcAirplane', null], ['pcWaveBye', null], ['pcSuitcase', null], ['pcKissRing', null], ['pcRecess', null], ['pcEraser', null], ['pcStraightA', null], ['pcRingCount', null], ['pcSubIn', null], ['pcReportCard', null], ['pcValedictorian', null]],
      first: [['flexOne', 4], ['armWindmill', 5], ['fdFin', 5], ['fdPointChains', 6], ['fdStareDown', 6], ['fdMoveChains', 7], ['fdSpinPoint', 8]],
      big: [['chestPound', 4], ['helmetTap', 4], ['catchSignal', 5], ['stickyHands', 5], ['scream', 5], ['shoulderDust', 6], ['tnByeWave', 7], ['tnTooSmall', 8]],
      team: [['hsShoulderBump', 4], ['hsFootTap', 5], ['hsMirror', 6], ['hsRPS', 6], ['hsBehindBack', 7], ['hsDrumline', 8], ['groupJump', 8], ['hsChain6', 10]] },   // (team = TEAMMATES: moves with his teammates, played on his touchdowns)
    icoK: 4, teamK: 0.6,   // x the iconic odds of a bought, equipped iconic broken tackle (still capped by the roll's own odds x this)
    iconic: [['icoJuke', 15], ['icoSpin', 18], ['icoStiff', 20], ['icoTruck', 25], ['pcCold', null], ['pcPalm', null, 'WR'], ['pcFollow', null, 'QB'], ['pcLongGone', null], ['pcNoNotes', null],
      ['sgDead', 10], ['sgLeap', 10], ['sgAnkle', 12], ['sgToe', 12, 'WR'], ['sgFinger', 14, 'WR'], ['sgHelmet', null, 'WR'], ['sgMoss', null, 'WR'], ['sgPylon', null], ['sgWings', null]],   // (sg* = signature moves: PCR_SIG)
    starter: { td: ['spike', 'fistPump', 'fdSkyPoint'], first: ['spike', 'fistPump', 'firstDownPoint'], big: ['spike', 'fistPump', 'fdSkyPoint'], team: ['hsChestBump'] }, eqMax: 4, jacket: '#d4a017' },
  ach: { iceSecs: 120, century: { WR: ['ry', 100], QB: ['py', 300] }, thousand: { WR: ['ry', 1000], QB: ['py', 4000] }, hands: 10, deepYd: 20, job: 3, film: 10, lifer: 5, teams: 3, rival: 3 },   // (Career stickers' bars)
  // INK: +1 to one attribute's potential cap, max per attribute / a career; xfStars = the overall stars that offer a STAR FACTOR; drift = a season line that looks like another archetype
  ink: { per: 2, max: 8, streak: 5 }, xfStars: 4,
  drift: { QB: [['scram', 'cy', 250], ['gun', 'ypc', 13]], WR: [['deep', 'ypr', 16], ['poss', 'rc', 70]] },
  // off the field: rehab plans (rush = a week back half the time, reinjury / ceiling risk; careful = rehab meter up); fa = free-agent offers;
  // move = trust kept on a new team (+ a base), demand = trust / fans a trade demand costs and its odds, cpuTrade = a week's odds the team deals you;
  // camp = the five-week training block (xp / chem / energy), wish = front office requests (odds x trust)
  // bonusK / bonusMax = a signing bonus in credits by his fair pay, cutRank / cutStars = this far down the chart at these stars or fewer = released
  off: { rehab: { rush: 0.5, rushRe: 0.15, rushPot: 1, careful: 0.25 },
    fa: [3, 5], bonusK: 0.8, bonusMax: 6, cutRank: 3, cutStars: 2, move: { keep: 0.5, base: 20, wish: 0.25 }, demand: { t: 15, f: 0.02, weeks: [2, 3], escLev: 0.15, shop: 0.35, shopLev: 0.35, counter: 0.3, go: 0.25, goNo: 0.05, goLev: 0.3, escGo: 0.25, escFull: 2, keep: 0.7, extYrs: 1, wishP: 0.75, pubF: 0.02, pubChem: 0.3, holdEsc: 1.5, holdT: 6 }, cpuTrade: 0.006, camp: { weeks: 5, xp: 10, chem: 20, energy: 15 }, wish: { max: 3, odds: 0.8, trustW: 0.5 },
    // lev = leverage weights (sum 1: league rank on his main stat, wins in his starts, gap to the man behind him, contract years left, stars, season grade, awards + playoff wins, fans), hurt = share lost while out,
    // repGap = score points that make him irreplaceable, crown / winOK / winN / fansOK = when a reason's icon shows, strong / thr.weak = strong and weak leverage, fade = a press nudge kept a week
    lev: { w: { prod: 0.22, win: 0.14, rep: 0.14, years: 0.1, stars: 0.12, gpa: 0.1, award: 0.1, fans: 0.08 }, hurt: 0.3, repGap: 6, awardN: 2, poWin: 0.5, crown: 0.75, winOK: 0.6, winN: 2, fansOK: 0.6, strong: 0.62, fade: 0.8 },
    // req = REQUEST A TRADE: posT / manT = coach trust for HELP AT A SPOT / A NAMED PLAYER, yes + yesLev x leverage (x manK for a named man) = a yes, maybe = a promise kept at keep,
    // maybeWk = weeks a promise runs with no deadline, go / goLev / escGo = a week's odds after a NO, weeks = then it lapses, cd = weeks before the next ask, brokenLev = leverage a broken promise adds,
    // list = NAMED PLAYER rows, cands = men checked, mix = players tried with a pick
    req: { posT: 40, manT: 65, yes: 0.12, yesLev: 0.7, manK: 0.75, maybe: 0.35, keep: 0.6, maybeWk: 4, go: 0.05, goLev: 0.3, escGo: 0.2, weeks: 4, cd: 3, brokenLev: 0.15, list: 4, cands: 10, mix: 10 },
    // thr = the threat ladder: weak = leverage under it makes a rung a bluff, remind = escalation a real reminder adds, agentT = trust an agent's call costs (x the coach's minus), agentK = how much more
    // escalations count after it, bluffT = trust a bluff costs by rung, fine = credits, styleK = how much a lenient coach gives in earlier (and a strict one later), breakK = x it on broken promises
    thr: { weak: 0.35, remind: 0.5, agentT: 4, agentK: 1.5, bluffT: [3, 5, 6, 8], fine: [2, 5], styleK: 0.25, breakK: 1 },
    // press = the Post's Career questions: odds a week, gap = weeks apart, bigGr = a big game's grade, critT = coach trust under which he criticises, rookWk = rookie dinner from this week,
    // promWk = weeks before a promise comes back, betF / betL = fans / leverage a guarantee wins or loses, heatF = fans x rivalry heat
    press: { odds: 0.55, gap: 1, bigGr: 82, critT: 30, rookWk: 3, promWk: 3, betF: 0.04, betL: 0.08, heatF: 0.01 },
    // injuries he plays (pcrInj*): hideK = reinjury odds x a hidden one, hideTrust = trust when the coach finds out, chkDr = changes of possession a checked MILD one sits,
    // snaps = the first game back's snap count, repK = rehab meter a REHAB rep fills (x its score), mentor = trust / the backup's XP, away = odds of a week sooner else meter,
    // backGood = the replacement's average yards (passing x 0.4) that makes him win the job back, band / jog = the rehab rep (s, meter share)
    inj: { hideK: 1.6, hideTrust: 8, chkDr: 2, snaps: 12, repK: 0.3, mentorT: 2, mentorXp: 6, awayP: 0.3, awayK: 0.15, backGood: 45, band: { s: 2.2, mark: 0.8, win: 0.07 }, jog: { n: 4, gap: 0.6, good: 0.1, ok: 0.2 } } },   // (move.wish = more trust kept on a wish-list team; demand: weeks = settled by, w = leverage weights, odds a week: shop / counter answer, go = a trade (goNo after a NO), escalations esc*, keep = a counter's promise kept)
  // college prologue: stock moves (stay = safe bump, transfer = a swing, a key drive: big / quiet / rough by a roll on your best attribute), slide = first-year XP
  // when you go a round or more later than expected, tryouts = offers to an undrafted player; rival = his head-to-head; legacy = the retired score's weights, hof = the bar for the hall
  college: { boost: 1.18, stay: 0.03, transfer: 0.09, big: 0.06, quiet: 0.01, rough: -0.05, sim: 0.01, games: 4, slide: 1.25, tryouts: 3, asks: 2, sit: [{ q: 4, secs: 150, us: 14, them: 17, yd: 30 }, { q: 2, secs: 95, us: 7, them: 7, yd: 45 }, { q: 4, secs: 70, us: 21, them: 24, yd: 22 }, { q: 4, secs: 45, us: 10, them: 13, yd: 52 }], react: 2.4, bubble: 0.6 },   // asks = podium questions a career (drawn from PCR_COLLEGE.ask); sit = each key drive's situation (quarter, clock s, score, own yard line); react = s of the answer's lean / doodle / flashes; bubble = s the question takes to rise
  // the combine (pcb*): stock = draft stock per weighted grade point (g = his number against his position's mean / spread, capped at gMax), drill = stock by
  // a position drill's medal; potG / potMin = the weighted average grade over at least potMin played events that gives one potential step; fs = redos
  // (a false start, a scratch); rng = an event's range from his attributes: [centre, half-width, lower is better]; pos = [mean, spread, weight] by position;
  // dash / cone / shut / gaunt = the field events (s, yd, yd/s; fast / slow = raw s mapped onto the range), bench / jump / broad = the page events (s)
  combine: { stock: 0.012, gMax: 2, potG: 0.9, potMin: 4, fs: 1, land: 0.9, drill: { gold: 0.01, silver: 0.003, bronze: -0.005 },
    ev: ['weigh', 'forty', 'bench', 'vert', 'broad', 'cone', 'shuttle'],
    rng: { forty: a => [5.05 - 0.055 * a.spd, 0.1, true], bench: a => [6 + 1.4 * a.str, 4, false], vert: a => [25 + 0.6 * a.spd + 0.4 * (a.agi || a.str), 3, false],
      broad: a => [100 + 1.2 * a.spd + 0.8 * a.str, 6, false], cone: a => [7.4 - 0.045 * (a.agi || a.spd), 0.12, true], shuttle: a => [4.55 - 0.03 * (a.agi || a.spd), 0.08, true] },
    pos: { QB: { forty: [4.85, 0.15, 0.3], bench: [18, 4, 0.05], vert: [31, 3, 0.2], broad: [113, 6, 0.2], cone: [7.1, 0.15, 0.3], shuttle: [4.35, 0.12, 0.3] },
      WR: { forty: [4.5, 0.08, 1], bench: [14, 4, 0.15], vert: [35.5, 2.5, 0.6], broad: [122, 5, 0.4], cone: [6.95, 0.15, 0.5], shuttle: [4.25, 0.1, 0.5] },
      RB: { forty: [4.52, 0.08, 0.9], bench: [19, 4, 0.3], vert: [35, 2.5, 0.5], broad: [120, 5, 0.4], cone: [7, 0.15, 0.6], shuttle: [4.25, 0.1, 0.6] } },
    dash: { yd: 40, cad0: 0.42, cad1: 0.24, cadS: 2.2, good: 0.08, ok: 0.16, setS: 0.5, v0: 6, v1: 9.6, rampS: 1.6, leanS: 0.35, slip: 0.7, boost: 1.08 },
    cone: { yd: 5, top: 7.5, acc: 14, cutR: 1.3, reachR: 0.8, clipR: 0.35, clipS: 0.25, cutK: 0.85, fast: 4, slow: 6.5 },
    shut: { yd: 5, v: 7, acc: 16, reach: 0.6, over: 1.6, fast: 2.2, slow: 3.8 },
    gaunt: { n: 6, gap: 1.4, fly: 0.9, win: 0.13, ok: 0.26, v: 3.5, side: 12 },
    bench: { down: 0.8, up: 0.6, win: 0.36, winDrop: 0.025, winMin: 0.12, early: 0.85, n: 10, tilt: 0.9, fix: 1.6, tiltMax: 1 },
    jump: { cyc: 1.1, air: 0.72, slap: 0.22, land: 0.5, vanes: 12 },
    broad: { cyc: 1.1, ang: 1.4, air: 0.8, stick: 0.16, late: 0.06, early: 0.92, best: 42, wide: 26 }, weigh: 3.2 },
  legacy: { yd: 0.01, td: 1.5, ink: 6, xf: 10, yr: 3, bowl: 25, mvp: 30, hof: 120 }, hofKey: 'pocketPasser.careerHof', tourKey: 'pocketPasser.pcrTours',
  // the run art (pcrRunArtDraw): every = s between rebuilds before the snap, past = yd past the line the carrier's arrow ends, slot = yd from the middle a
  // receiver cracks inside, press = yd short of his man a line stops, bar = T half-width (px), w / wMine / wRun = line widths, head = arrowhead, hop = a climb's arc, ring = his target's ring
  cam: { ahead: 2.5 },   // the camera (pcrCamMan): yd of room kept in front of a non-QB Career player
  art: { every: 0.2, past: 4, slot: 12, press: 0.8, bar: 18, w: 4, wMine: 6, wRun: 9, head: 26, hop: 30, ring: 30, range: 9 },   // (range = yd a live block line looks for a free defender)
  game: { sayS: 1.5, walkK: 0.35, walkYd: 4, benchT: 20, startT: 70, benchGap: 4, benchTO: 3, trust0: 40, goalXp: 4, goalLv: [1, 3], hl: '#ffd94a', card: { x: 24, y: 560, w: 330, h: 74 }, noteWrapK: 24 },   // hl = your own route and ring before the snap; benchTO = turnovers in a game that sit you a series; card = the call card (laptop units)
  // the CAREER grade (pcrGr*): marks = [subject, size (+ plus, - minus)] per position (RB: the Career back comes later); kind = 'ob' did your job / 'pr' production;
  // mixLo / mixHi = the 'pr' share of the mix at trust 0 / 100 (eased); trustK = trust per weighted mark; a grade = base + span x plusses / (all marks + prior), letters at cut;
  // gainK / lossK = x every trust gain / loss (trust comes slowly and goes fast); decTrust = trust a 4th down / try that was his call wins or loses (+ its decOk / decBad mark); openYd / covYd = open / covered (yd to the nearest defender); route: within routeYd of the route's first point = run right, still past routeBad once he had the time
  // (its yd / routeV s + routeSlack) = wrong; blkS = s on blocks for an effective one, blkMinS = a run play this long (+ his yd to his man at the snap / routeV) with no block = missed, a wrong block before then no minus; missYd = an incompletion landing this far off its man = a wild throw (no READS / POCKET plus); sackS = a sack after this long = a bad one;
  // audYd = yards for an audible / hot route that worked; keys = the PST keys the marks read; expect = the grade the coach wants from a starter / a backup (curveK trust a point
  // off it at the whistle); styles = the head coach's strictness (minus marks x, expected grade +), lean = his hidden subject x leanK; mid = an average grade: the season average
  // moves the depth gap (depthK points a grade point), the deal's top offer (dealK share) and the award score (awardK)
  gr: { mixLo: 0.25, mixHi: 0.75, trustK: 1.2, gainK: 0.6, lossK: 1.5, decTrust: 3, base: 60, span: 40, prior: 2, openYd: 2.5, covYd: 1.2, routeYd: 1.5, routeBad: 3, routeV: 6, routeSlack: 0.6, blkS: 0.6, blkMinS: 1.2, missYd: 3,
    sackS: 3, audYd: 5, to: { pts: 15, half: 0.5, heaveS: 5, trust: 0.3 }, expect: [70, 60], curveK: 0.12, mid: 70, depthK: 0.1, dealK: 1, awardK: 0.04, leanK: 1.3,
    kind: { ROUTES: 'ob', BLOCKING: 'ob', HANDS: 'pr', AWARENESS: 'pr', READS: 'ob', POCKET: 'ob', ACCURACY: 'pr', COMMAND: 'pr' },
    keys: { QB: ['pc', 'pt', 'pi', 'sq', 'fm', 'py', 'cy', 'ct'], WR: ['rc', 'rt', 'dr', 'fm'] },
    marks: {
      QB: { decOk: ['COMMAND', 2], decBad: ['COMMAND', -4], open: ['READS', 0.4], cov: ['READS', -1.25], clean: ['POCKET', 0.25], sackBad: ['POCKET', -1.5], scramble: ['POCKET', -1], comp: ['ACCURACY', 0.6], td: ['ACCURACY', 1.5],
        cmd: ['COMMAND', 0.6] },   // (the expected plays, the open read, a clean pocket, a completion, his command, are small plusses: the job, not a gold star)   // (a pick / lost fumble is a flat hit outside the marks: pcrGrTo)
      WR: { decOk: ['AWARENESS', 2], decBad: ['AWARENESS', -4], route: ['ROUTES', 0.5], routeBad: ['ROUTES', -1], blkOk: ['BLOCKING', 0.5], blkWrong: ['BLOCKING', -0.75], blkMiss: ['BLOCKING', -1.5], blkEff: ['BLOCKING', 0.75], pancake: ['BLOCKING', 1.5],
        multi: ['BLOCKING', 1], cfOpen: ['AWARENESS', 0.35], cfCov: ['AWARENESS', -1], cfFall: ['AWARENESS', -1], catch: ['HANDS', 1], td: ['HANDS', 1.5], drop: ['HANDS', -2],
        push: ['ROUTES', 0.5], opi: ['ROUTES', -1.5] },
      RB: null },
    cut: [[96, 'A+'], [91, 'A'], [86, 'A-'], [81, 'B+'], [76, 'B'], [71, 'B-'], [65, 'C+'], [59, 'C'], [53, 'C-'], [47, 'D+'], [42, 'D'], [37, 'D-']],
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
  { const cb = F.col && F.col.cb; if (cb) { pcr.comb = { ev: JSON.parse(JSON.stringify(cb.ev)), pos: Object.assign({}, cb.pos) };   // (the combine's numbers: the draft card, the press)
    const o = me.potCaps && me.potCaps.o, w = PCR.pos[F.pos].arch[F.arch].w, a = cb.pot && o ? [cb.pot, ...Object.keys(w).sort((x, y) => w[y] - w[x])].find(k => o[k] != null && o[k] < 15) : null; if (a) { o[a]++; me.potPts = Math.min(ATTR_TOTAL, me.potPts + SCORE_K); me.potCaps.pts = me.potPts; me.potential = starsOfScore(me.potPts); } } }   // (a great combine: one potential step)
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
  if (inBtn(p, TOUCH ? U.recQT : U.recQ)) { offPopShow({ title: 'RECRUITS', lines: PCR.recOrder.flatMap(k => [`${PCR.rec[k].name}  ${'★'.repeat(PCR.rec[k].stars)}`, PCR.rec[k].tip]) }); return; }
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
const PCR_CARD_ROWS = { gap: 34, bar: 18, cut: 240, home: { bar: 22, foot: 84 }, upg: { gap: 53, bar: 26, cut: 340, plusW: 100, plusH: 48 } };   // attribute rows: px apart, bar height, width taken off the card for the label (home = the home card: rows + the XP bar spread over its height above foot px (the locker strip); upg = the PLAYER page: room for a finger-sized +)
function pcrCard(x, y, w, h, xp = true, big) {   // your card: face, name, position, archetype, team, stars, attributes (+ the XP line unless xp is false; 'bar' = the home's, rows spread to fill it); big = the PLAYER page's rows
  const me = pcrMe(); if (!me) return;
  resPanel(x, y, w, h, [], RES.bright);
  drawAvatar(me.face, x + 90, y + 100, 70, { shirt: (NFL[season.team] && NFL[season.team].home[0]) || '#2a62b0', num: me.num });
  drawLogo(season.team, x + w - 60, y + 60, 44);
  if (pcr.school) pcrPennant(pcr.school, x + w - 60, y + 134, 70);   // (his college)
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(me.name.toUpperCase(), x + 180, y + 42, w - 280, 34, 28, 1);
  { const tl = pcrTitle(me); if (tl) { ctx.fillStyle = '#8a5a00'; uiText(tl, x + 180, y + 61, w - 280, 14, 12, 1); ctx.fillStyle = RES.line; } }   // (his TITLE, pencilled under the name)
  ctx.fillStyle = RES.dim; uiText(`${pcr.pos}  #${me.num}  ${pcrPos().arch[pcr.arch].name}`, x + 180, y + 78, w - 280, 24, 18, 1);
  uiText(`${teamFull(season.team)}   AGE ${me.age}`, x + 180, y + 106, w - 280, 24, 18, 1);
  { const n = Math.round((me.stars || 0) * 2) / 2;   // (half stars: the gold clipped at the half)
    for (let i = 0; i < 5; i++) { const cx = x + 196 + i * 30, cy = y + 140, f = Math.max(0, Math.min(1, n - i));
      drawStar(cx, cy, 11, '#e6e0cc', '#8a5a00');
      if (f > 0) { ctx.save(); ctx.beginPath(); ctx.rect(cx - 14, cy - 14, 28 * f, 28); ctx.clip(); drawStar(cx, cy, 11, '#ffd23f', '#8a5a00'); ctx.restore(); } } }
  const o = potAttrs(me, ptsOf(me)), R = big ? PCR_CARD_ROWS.upg : PCR_CARD_ROWS, nA = ATTRS[me.group].length, Hm = PCR_CARD_ROWS.home;
  const gap = xp === 'bar' ? Math.floor((h - 196 - Hm.foot) / (nA + 1)) : R.gap, rb = xp === 'bar' ? Hm.bar : R.bar;   // (the home card: the rows and the XP bar share its height)
  ATTRS[me.group].forEach((t, j) => { const yy = y + 196 + j * gap, x0 = x + 200, bw = w - R.cut;
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(ATTR_NAME[t] || t, x + 24, yy + rb / 2, 170, 24, 16, 1);
    pencilBar(x0, yy, bw, rb, me.raw[t] / 15, 'blue', 15, 3 + j); penOutline(x0, yy, bw * (o[t] || me.raw[t]) / 15, rb, 9 + j, RES.gold, 2);
    const rs = big ? pcrRustAt(me, t) : 0; if (rs) { ctx.fillStyle = 'rgba(110,110,110,0.45)'; ctx.fillRect(x0 + bw * me.raw[t] / 15, yy, bw * Math.min(rs, 15 - me.raw[t]) / 15, rb); } });   // (rust from an injury: the points that come back, greyed)
  if (injProne(me)) { ctx.fillStyle = IN_GAME_PAPER.red; ctx.textAlign = 'left'; uiText('INJURY PRONE', x + 352, y + 140, w - 380, 18, 14, 1); }   // (the franchise card's pencil bars; gold = his ceiling)
  if (xp === 'bar') {   // (the home's card: XP as one more pencil bar under the attributes)
    const yy = y + 196 + nA * gap + 4, x0 = x + 200, bw = w - 240, c = upgCost(me), rdy = me.upg > 0;
    ctx.fillStyle = rdy ? '#2e8b57' : RES.dim; ctx.textAlign = 'left'; uiWrap(rdy ? `${me.upg} UPGRADE${me.upg > 1 ? 'S' : ''} READY` : `XP ${Math.floor(me.xp || 0)} / ${Math.ceil(c)}`, x + 24, yy + 9, 170, 34, 16, 2);
    pencilBar(x0, yy, bw, 18, rdy ? 1 : Math.max(0, Math.min(1, (me.xp || 0) / c)), rdy ? 'green' : 'yellow', 15, 11);
    return;
  }
  if (!xp) return;
  const ux = big ? x + 352 : x + 24, uy = big ? y + 166 : y + h - 34, uw = big ? w - 376 : w - 48;   // (the PLAYER page: beside the stars, clear of the + column)
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(me.upg > 0 ? `${me.upg} UPGRADE${me.upg > 1 ? 'S' : ''} READY` : `XP ${Math.round(me.xp || 0)} / ${Math.round(upgCost(me))}`, ux, uy, uw, 22, 16, 1);
  drawUpgradeBar(me, ux, uy + 2, uw, 0, true);
}
function pcrDraftDraw() {
  uiModal(); paperBg();
  if (OFF && OFF.draft && OFF.draft.watch) { if (draftSimQ) { draftSimTick(); menuMoving = true; } if (OFF && OFF.draft) drawDraftBoard(); else menuMoving = true; return; }   // (draft night: the franchise board, its sim ticking as drawDraft0's does)
  if (!pcr) { results.screen = 'start'; return; }
  const d = pcr.draft;
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  uiText(d.undrafted ? 'UNDRAFTED' : `ROUND ${d.round}  PICK ${d.pick}`, W / 2, 50, 900, 50, 40, 1);
  ctx.fillStyle = RES.gold; uiText(d.undrafted ? `A TRYOUT WITH THE ${(NFL[d.team] ? NFL[d.team].nick : d.team).toUpperCase()}` : `THE ${(NFL[d.team] ? NFL[d.team].nick : d.team).toUpperCase()} TAKE YOU${d.slide ? '  (SLID: MORE XP YEAR ONE)' : ''}`, W / 2, 96, 900, 36, 28, 1);
  const C = PCR.ui.card; pcrCard(C.x, C.y, C.w, C.h); pcbCardLine(C.x + 196, C.y + 170);
  menuBtn(MENU_NEXT, 'CONTINUE', IN_GAME_PAPER.green);
}
function pcrDraftClick(p) { if (OFF && OFF.draft && OFF.draft.watch) { draftBoardClick(p); return; } if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhome'; }
// --- player career: home and the week
// pcr.wk = this week's practice { key, slots: ['drill:gold' | 'reps:gold' | 'film:gold' ('film' = simmed) | 'rest:cond' / 'rest:heal' / 'rest:quiet'], film = the opponent a FILM tip is for, ss }; pcr.dep = the depth-battle bar (-1..1) against the man ahead of you
const PCR_LINKS = ['STANDINGS', 'STATS', 'TEAM', 'PLAYER'], PCR_TEAM = ['ROSTER', 'FRONT OFFICE'];   // (the Hall of Fame is on the roster screen)
let pcrTeamMenu = false;   // TEAM's drop up (like QUICK PLAY's): ROSTER / FRONT OFFICE
Object.assign(BTN_KIND, {
  pcrTeam: { hero: true, paper: '#1f5a3a', ink: '#f4f8ff', lx: -0.1, shape: (p, b) => p.rect(b.x, b.y, b.w, b.h),   // (locker-room felt with white stitching)
    body(b) { bmFill((p, q) => p.rect(q.x, q.y, q.w, q.h), b, '#1f5a3a', 'rgba(8,36,20,0.75)');
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = b.x + 5; x < b.x + b.w; x += 7) { ctx.moveTo(x + ddRand(), b.y + 2); ctx.lineTo(x - 3 + ddRand(), b.y + b.h - 2); } ctx.stroke();
      ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.strokeRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10); ctx.setLineDash([]); },
    snd: v => sndRec('tap', v) },
});
let pcrPop = null;   // a small card over the home: { k: 'drill' } PLAY / SIM, { k: 'ss', a, b } the coach's sit / start question, { k: 'drift', arch }
const pcrPopText = () => { const P = pcrPop;
  if (P.k === 'req') return pcrReqText(P);
  if (P.k === 'reqRes') return P.t;
  if (P.k === 'pull') return ["YOU'VE GOT PULL", 'Use it.'];
  if (P.k === 'fa') return P.tryout ? ['YOU WERE CUT', 'Pick a tryout'] : ['FREE AGENCY', 'Pick your next team'];
  if (P.k === 'ms') return [P.h || 'COACH TRUSTS YOU MORE', P.L.join('   ')];
  if (P.k === 'todo') return ['BEFORE YOU CONTINUE', P.L.map(t => t[0]).join('   ')];
  if (P.k === 'demand') return ['DEMAND A TRADE?', 'Why do you want out?'];
  if (P.k === 'td') return pcrTdText();
  if (P.k === 'retire') return ['RETIRE?', `Your legacy so far: ${pcrLegacy()}`];
  if (P.k === 'reps') { const m = pcrRepsMan(); return ['REPS', m ? `Five balls with ${m.short}` : 'Five balls with your partner']; }
  if (P.k === 'prac') return ['THIS WEEK', 'How do you spend this slot?'];
  if (P.k === 'buy') return [`BUY ${P.r.name}?`, `${P.r.line}.  ${P.r.price}¤`];
  if (P.k === 'rest') return ['REST', 'What should today heal?'];
  if (P.k === 'rehab') return ['REHAB', 'A band pull, then a first jog'];
  if (P.k === 'out') return ['WHILE YOU ARE OUT', 'One choice this week'];
  if (P.k === 'bat') { const o = pcrBatFoe(), me = pcrMe(); return ['POSITION BATTLE', `${me ? me.short : 'YOU'} vs ${o ? o.short : '?'}`]; }
  return P.k === 'drill' ? ['DRILL', 'Play it for a better grade'] : P.k === 'ss' ? ['WHO STARTS?', 'Coach wants your opinion'] : P.k === 'drift' ? [`PLAYING LIKE A ${pcrPos().arch[P.arch].name}`, 'Switch: a ceiling point moves'] : ['', '']; };
const pcrPopLabels = () => { const P = pcrPop;
  if (P.k === 'req') return pcrReqLabels(P);
  if (P.k === 'reqRes' || P.k === 'pull') return ['OK'];
  if (P.k === 'ms') return ['OK'];
  if (P.k === 'todo') return pcrTodoBtns(P).map(t => t[0]).concat(['OK']);
  if (P.k === 'demand') return ['PLAYING TIME', 'WANT TO WIN', 'MONEY', 'GO HOME', 'NEVER MIND'];
  if (P.k === 'td') return pcrTdLabels();
  if (P.k === 'retire') return ['HANG THEM UP', 'KEEP PLAYING'];
  if (P.k === 'fa') return P.offers.map(o => `${NFL[o.team] ? NFL[o.team].abbr || o.team : o.team} ${o.role}\n${o.pay}¤ x${o.yrs}`);
  if (P.k === 'reps') return pcrRepsQbs() ? ['PLAY', 'SIM  BRONZE', `QB: ${pcrRepsMan().short}`] : ['PLAY', 'SIM  BRONZE'];
  if (P.k === 'buy') return ['YES', 'NO'];
  if (P.k === 'prac') { const h = pcrHurt(); return [h ? 'REHAB' : 'DRILL', 'REPS', 'FILM', 'REST', 'BACK']; }
  if (P.k === 'rest') return ['CONDITION', 'HEAL', 'QUIET DAY'];
  if (P.k === 'rehab') return ['PLAY', 'SIM'];
  if (P.k === 'out') return ['MENTOR YOUR BACKUP', 'STAY AWAY', 'FILM'];
  if (P.k === 'bat') return ['PLAY', 'SIM'];
  return P.k === 'drill' ? ['PLAY', 'SIM  BRONZE'] : P.k === 'ss' ? [P.a.short, P.b.short] : P.k === 'drift' ? ['SWITCH', 'STAY'] : []; };
const PCR_POPB = [0, 1, 2, 3, 4, 5, 6].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
const PCR_BED_MAT = BM('pcrBed');   // (REST on any card: the bed, never the sticky note)
const pcrPopCards = () => !!pcrPop && (pcrPop.k === 'ss' || pcrPop.k === 'bat');   // (the popup shows two player cards)
const pcrPopRect = () => pcrPopCards() ? PCR.homeUi.popCards : pcrPop && pcrPop.k === 'todo' ? PCR.homeUi.popTodo : PCR.homeUi.pop;
function pcrTodoBtns(P) {   // BEFORE YOU CONTINUE's buttons: [label, what it opens]; practice left = DRILL / REPS / FILM / REST, then the other business (OK goes under them all)
  const B = [];
  for (const t of P.L) { if (t[1] === 'drill' || t[1] === 'rest') { if (!B.some(b => b[1] === 'drill')) B.push(['DRILL', 'drill'], ['REPS', 'reps'], ['FILM', 'film'], ['REST', 'rest']); }
    else B.push([t[1] === 'bat' ? 'POSITION BATTLE' : t[1] === 'deal' ? 'CONTRACT' : t[0], t[1]]); }
  return B;
}
const pcrHurt = () => { const me = pcrMe(); return !!(me && me.inj && me.inj.weeks > 0); };
function pcrPracPick(i) {   // the practice card's choice i (DRILL / REHAB, REPS, FILM, REST): a hurt man gets REHAB once, then FILM and REST only
  const hurt = pcrHurt();
  if (hurt && i === 0 && !pcrWk().rehab) { pcrSnd('folder'); pcrPop = { k: 'rehab' }; return; }
  if (hurt && i < 2) { pcrSnd('locked'); pcrPop = { k: 'prac' }; return; }
  pcrSnd('folder'); if (i === 2) { pcrFilmOpen(); return; } pcrPop = { k: ['drill', 'reps', '', 'rest'][i] };
}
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
function pcrPopBtn(i, n) { if (pcrPop && pcrPop.k === 'ss') return pcrPopCard(i);
  if (pcrPop && pcrPop.k === 'todo') { const P = pcrPopRect(), b = PCR_POPB[Math.min(i, PCR_POPB.length - 1)], gap = 14;   // (the choices in one row, OK alone under them)
    if (i === n - 1) { b.w = 220; b.h = 64; b.x = P.x + (P.w - b.w) / 2; b.y = P.y + P.h - 84; return b; }
    const m = n - 1, w = (P.w - 40 - (m - 1) * gap) / m; b.x = P.x + 20 + i * (w + gap); b.y = P.y + P.h - 170; b.w = w; b.h = 64; return b; }
  const P = pcrPopRect(), gap = 14, w = (P.w - 40 - (n - 1) * gap) / n, b = PCR_POPB[i]; b.x = P.x + 20 + i * (w + gap); b.y = P.y + P.h - 84; b.w = w; b.h = 64; return b; }
function pcrWk() {
  const key = `${LEAGUE.year}:${season.week}`;
  if (!pcr.wk || pcr.wk.key !== key) { pcr.wk = { key, slots: [], film: null, ss: null, asked: false }; PCR_MDL.q.length = 0; }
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
  upgGain(me, xp * (st ? 1 : W.sitXp) * (pcrBuyOn('trainer') ? W.trainerK : 1) * (pcr.slide && LEAGUE.year === pcr.yr0 ? PCR.college.slide : 1));
}
function pcrSlot(kind, grade) {   // one practice slot spent
  const W = pcrWk(), me = pcrMe(), P = PCR.week; if (W.slots.length >= P.slots || !me) return;
  if (kind === 'film' && grade >= 3) pcrCount('carFilm', PCR.ach.film);   // (FILM JUNKIE: every look read right)
  if (kind === 'drill' && grade === 'gold') pcrAchT('carPlDrill', achCount('carPlDrill'), ACH.car.plDrill);
  if (kind === 'drill' || kind === 'reps' || kind === 'film') pcrMedalQ(W.slots.length, kind === 'film' ? pcrFilmMedal(grade) : grade);   // (a medal swings down onto the slot)
  if (kind === 'drill') { W.slots.push('drill:' + grade); pcrXp(P.xp[grade]); pcrDepth(P.dep[grade]); if (pcr.drillId) W.focus = PCR.focus[pcr.drillId] || null; pcr.drillId = null; }
  else if (kind === 'reps') { W.slots.push('reps:' + grade); pcrChemAdd(pcrRepsMan(), P.chem * P.repsK[grade]); }   // (chemistry from the session's completions: its grade)
  else if (kind === 'film') {   // grade = right answers of 3 (0 = SIM): awareness XP by it, and 2+ right = a tip on game day's call card
    W.slots.push(grade > 0 ? 'film:' + pcrFilmMedal(grade) : 'film'); pcrXp(P.film * (pcrBuyOn('film') ? 2 : 1) * Math.max(1, grade) / 3); W.film = grade >= 2 ? pcrFilmOpp() : null;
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
  if (kind === 'reps') { const d = PRAC_DRILLS.find(x => x.id === PCR_DRILL_SLOT[pcr.pos]); pcr.drillId = null; pracDrillBegin('off', 'quick', [d], null, true, () => { PDR.reps = true; }); return; }
  const ids = pcrPos().drills.filter(id => id !== PCR_DRILL_SLOT[pcr.pos]), id = ids[Math.floor(Math.random() * ids.length)], d = PRAC_DRILLS.find(x => x.id === id);   // (a position skill: never the REPS drill; one roll, outside the search)
  if (!d) { pcr.drillKind = null; return; }
  pcr.drillId = d.id; pracDrillBegin('off', 'quick', [d], null, true);
}
function pcrDrillDone(P, grade) {   // (pracDrillEnd: back home with the grade in a slot; the offseason gauntlet: gold = INK on your archetype's thinnest strength)
  if (PCB_RUN) return pcbDrillDone(P, grade);   // (the combine's: back on its scorecard)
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
function pcrHomeDraw() {
  if (!pcr || !season) { results.screen = 'start'; return; }
  if (pcr.retired) return pcrRetiredDraw();
  if (statsView && statsView.from === 'pcr') return drawStatsPage();
  uiModal(); paperBg();
  const me = pcrMe(), T = seasonTable()[season.team] || { w: 0, l: 0, t: 0 }, U = PCR.homeUi, Rr = U.right, Wk = pcrWk(), C = U.card;
  homeTitle(season.team, season.week);
  ctx.textBaseline = 'middle';
  if (pcr.news && pcr.news.length) { ctx.fillStyle = RES.gold; uiText(pcr.news[pcr.news.length - 1], W / 2, 80, 700, 18, 16, 1); }
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  homeYearBox();
  pcrCard(C.x, C.y, C.w, C.h, 'bar'); pcrStripDraw();
  resPanel(Rr.x, Rr.y, Rr.w, Rr.h, [], RES.bright);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(`${teamFull(season.team)}   ${T.w}-${T.l}${T.t ? '-' + T.t : ''}`, 700, 118, 480, 30, 24, 1);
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
  const open = Wk.slots.length < PCR.week.slots && !season.offseason;
  for (let i = 0; i < PCR.week.slots; i++) { const b = U.slot(i), sl = Wk.slots[i];
    if (!sl && open) { menuBtn(b, '+', RES.bright, 30); continue; }   // (an empty slot: the + opens the practice card)
    ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash(sl ? [] : [6, 5]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
    if (sl) { const [k, gr] = sl.split(':'), md = PCR_MEDAL_OF[gr]; ctx.fillStyle = gr === 'gold' ? '#d9a21b' : gr === 'silver' ? '#8d99a6' : gr === 'bronze' ? '#a8683a' : RES.line; ctx.textAlign = 'center'; uiText(gr ? `${k.toUpperCase()} ${gr.toUpperCase()}` : k.toUpperCase(), b.x + b.w / 2 - (md ? 14 : 0), b.y + b.h / 2, b.w - (md ? 34 : 10), b.h - 8, 18, 1);
      if (md && !PCR_MDL.q.some(e => e.i === i)) pcrMedalAt(md, b.x + b.w - 26, b.y + b.h / 2, PCR.medal.small); } }   // (the medal it earned sits over the word, once its show has played)
  if (me && me.inj && me.inj.weeks > 0) { ctx.fillStyle = IN_GAME_PAPER.red; ctx.textAlign = 'left'; uiText(`OUT ${me.inj.weeks} WK`, 700, 350, 110, 24, 17, 1); ['rush', 'normal', 'careful'].forEach((k, i) => menuBtn(U.rehab(i), k.toUpperCase(), (pcr.rehab || 'normal') === k ? SEL : RES.bright, 16)); }
  else if (Wk.film && NFL[Wk.film]) { const t = tendOf(Wk.film); ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(`FILM: ${NFL[Wk.film].nick.toUpperCase()} ${t.blitz > 1.1 ? 'BLITZ A LOT' : 'SIT BACK'}, ${t.press ? 'PRESS' : 'PLAY OFF'}`, 700, 348, 520, 24, 17, 1); }
  else if (pcrPtLive()) pcrPtRow(700, 348);   // (spans 331 .. 366: clear of the slots above and the equipment room below)
  }
  pcrHatchDraw();
  if (pcr.rival) { const R = pcr.rival, g = gameOf(season.week); ctx.fillStyle = g && (g.h === R.team || g.a === R.team) ? IN_GAME_PAPER.red : RES.dim; ctx.textAlign = 'left'; uiText(`RIVAL ${R.short} (${R.team})  ${R.w}-${R.g - R.w}${g && (g.h === R.team || g.a === R.team) ? '  THIS WEEK' : ''}`, 700, U.rival, 520, 20, 15, 1); }
  menuBtn(U.q, '?', RES.bright, 22);   // (the panel's tour: TOUR_STEPS.pcrPanel)
  PCR_LINKS.forEach((t, i) => menuBtn(U.links(i), t, i === 2 && pcrTeamMenu ? SEL : RES.bright, 18, i === 2 ? pcrTeamArrow : undefined));
  if (me && me.upg > 0) { const b = U.links(3); ctx.fillStyle = '#d4281f'; ctx.beginPath(); ctx.arc(b.x + b.w - 8, b.y + 8, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(me.upg), b.x + b.w - 8, b.y + 9); }   // (an upgrade waiting)
  postHomeBtn(HOME_POST);
  menuBtn(HOME_BTNS[0], '', '#8b8e90', HOME_FS, gearIcon);   // (settings: the franchise home's gear, left of THE POST)
  menuBtn(HOME_BACK, '', RES.bright, 22, backArrow);
  { const busy = pcrTodo().length > 0; menuBtn(MENU_NEXT, parkedFor() ? 'RESUME' : 'CONTINUE', busy ? MENU_LOCK_GREY : IN_GAME_PAPER.green, 24, undefined, !busy); }   // (greyed while the week has business left: a press lists it)
  pcrMedalDraw();
  if (pcrTeamMenu && !pcrPop) {   // (the drop up covers what is under it: only its own buttons are live)
    uiModal();
    menuBtn(U.links(2), 'TEAM', SEL, 18, pcrTeamArrow);
    PCR_TEAM.forEach((t, i) => menuBtn(U.team(i), t, RES.bright, 20));
  }
  pcrPopDraw();
  if (PCB && PCB.id === 'rehab') pcbRehabDraw();
  if (homeLeave) drawLeaveBox('career');
}
function pcrPopDraw() {   // the small card over the home, FRONT OFFICE or the PLAYER screen (pcrPop)
  if (!pcrPop) return;
  const P = pcrPopRect(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  popCardFrame(P);   // (the franchise popup's pinned torn card)
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const T = pcrPopText(); uiText(T[0], W / 2, P.y + 50, P.w - 40, 40, 32, 1); ctx.fillStyle = RES.dim; uiText(T[1], W / 2, P.y + 104, P.w - 40, 30, 20, 1);
  if ((pcrPop.k === 'demand' || pcrPop.k === 'td' || pcrPop.k === 'req') && pcr) { pcrLevDraw(P, pcrPop.k === 'req' ? pcr.req : pcr.td);
    PCR_TD_Q.x = P.x + P.w - 62; PCR_TD_Q.y = P.y + 16; drawHelpIcon(PCR_TD_Q); }   // (his leverage as a pencil bar; ? = one line)
  if (pcrPopCards()) { const M = pcrPopMen(); for (let i = 0; i < 2; i++) if (M[i]) { const b = pcrPopCard(i); rosterCard(M[i], b, season.team, null, pcrSeasonLine(M[i])); pcrPopBars(M[i], b); } }   // (WHO STARTS?: the cards are the buttons; POSITION BATTLE: him and his rival over PLAY / SIM)
  const L = pcrPopCards() && pcrPop.k === 'ss' ? [] : pcrPopLabels(); for (let i = 0; i < L.length; i++) { const lock = (pcrPop.k === 'todo' && (L[i] === 'DRILL' || L[i] === 'REPS') && pcrHurt()) || (pcrPop.k === 'prac' && pcrHurt() && (i === 1 || (i === 0 && pcrWk().rehab))) || pcrReqLock(i); const pb = pcrPopBtn(i, L.length); pb.mat = L[i] === 'REST' ? PCR_BED_MAT : undefined; menuBtn(pb, L[i], lock ? MENU_LOCK_GREY : i === 0 && (pcrPop.k === 'drill' || pcrPop.k === 'reps') ? IN_GAME_PAPER.green : RES.bright, L.length > 2 && !(pcrPop.k === 'todo' && i === L.length - 1) ? 16 : 22, null, !lock); }
}
function pcrPopClick(p) {   // a press while the card is up (true = it took the press)
  if (!pcrPop) return false;
  if ((pcrPop.k === 'demand' || pcrPop.k === 'td' || pcrPop.k === 'req') && inBtn(p, PCR_TD_Q)) { offPopShow(pcrPop.k === 'req' ? { title: 'REQUEST A TRADE', lines: ['Trust picks the ask. Pull gets the yes.'] } : { title: 'TRADE DEMAND', lines: ['More pull, better odds. Bluffing backfires.'] }); return true; }   // (the popup's ?)
  const Pp = pcrPop, n = pcrPopLabels().length; let i = -1; for (let j = 0; j < n; j++) if (inBtn(p, pcrPopBtn(j, n))) i = j; if (i < 0) return true;
  if (pcrReqLock(i)) { pcrSnd('locked'); return true; }   // (a greyed ask: the card stays)
  pcrPop = null; const a = i === 0, n0 = pcrWk().slots.length, c0 = pcr.coins;
  if (Pp.k === 'drill') { if (a) pcrDrill(); else pcrSlot('drill', 'bronze'); }
  else if (Pp.k === 'reps') { if (a) pcrDrill('reps'); else if (i === 1) pcrSlot('reps', 'bronze'); else { pcrRepsNext(); pcrPop = Pp; } }   // (QB: the QB the REPS go to)
  else if (Pp.k === 'prac') { if (i < 4) pcrPracPick(i); }   // (BACK: the card just closes)
  else if (Pp.k === 'buy') { if (a) pcrBuy(Pp.r, Pp.b); }
  else if (Pp.k === 'rest') pcrSlot('rest', ['cond', 'heal', 'quiet'][i]);
  else if (Pp.k === 'rehab') { if (a) pcbStart('rehab', 'pcrhome'); else pcrRehabRep(0.5, true); }
  else if (Pp.k === 'out') pcrOutPick(i);
  else if (Pp.k === 'bat') pcrBatGo(a);
  else if (Pp.k === 'ss') pcrSsPick(a ? Pp.a : Pp.b, a ? Pp.b : Pp.a);
  else if (Pp.k === 'drift') { if (a) pcrDrift(Pp.arch); }
  else if (Pp.k === 'req') pcrReqClick(Pp, i);
  else if (Pp.k === 'todo') { const t = pcrTodoBtns(Pp)[i]; if (t) { if ((t[1] === 'drill' || t[1] === 'reps') && pcrHurt()) { pcrPop = Pp; pcrSnd('locked'); return true; } if (t[1] === 'film') { pcrFilmOpen(); return true; } if (t[1] === 'deal') { pcrDealGo(); return true; } pcrPop = { k: t[1] }; } }   // (BEFORE YOU CONTINUE: a button opens that thing, OK closes)
  else if (Pp.k === 'demand') { if (i < 4) pcrDemandAsk(PCR_TD_R[i]); }
  else if (Pp.k === 'td') pcrTdClick(i);
  else if (Pp.k === 'retire') { if (a) pcrRetire(); }
  else if (Pp.k === 'fa') pcrFaPick(Pp.offers[i]);
  pcrPopSnd(n0, c0);
  return true;
}
function pcrHomeClick(p) {
  const U = PCR.homeUi, me = pcrMe();
  if (pcr.retired) { if (inBtn(p, BACK_BTN)) { results.screen = 'start'; saveSoon(); } else if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhof'; return; }
  if (statsView && statsView.from === 'pcr') { statsClick(p); return; }
  if (PCB && PCB.id === 'rehab') { if (PCB.fin && inBtn(p, MENU_NEXT)) { const q = PCB.q; PCB = null; pcrRehabRep(q, false); } return; }   // (the REHAB rep is up)
  if (pcrPopClick(p)) return;
  { const E = PCR_MDL.q[0]; if (E && E.ph === 0 && E.t0 != null) { E.ph = 1; E.t0 = null; return; } }   // (a press skips the big medal show: it lands on its slot)
  if (inBtn(p, U.q)) { tourStart('pcrPanel', true); return; }
  if (pcrTeamMenu) { pcrTeamMenu = false; if (inBtn(p, U.team(0))) pcrTeamOpen(); else if (inBtn(p, U.team(1))) pcrFoOpen(); return; }   // (the drop up takes the click; anywhere else just closes it)
  if (inBtn(p, HOME_BACK)) { homeLeave = true; return; }   // (the franchise's ARE YOU SURE box: LEAVE saves, 14)
  if (inBtn(p, HOME_BTNS[0])) { settingsOpen = true; return; }
  if (homeYearClick(p)) return;
  if (inBtn(p, MENU_NEXT)) { const L = pcrTodo(); if (L.length) { pcrSnd('folder'); pcrPop = { k: 'todo', L }; return; } pcrWeek(); return; }
  if (inBtn(p, HOME_POST)) { if (postOn()) postOpen(); return; }
  if (pcrWk().slots.length < PCR.week.slots && !season.offseason) for (let i = 0; i < PCR.week.slots; i++) if (!pcrWk().slots[i] && inBtn(p, U.slot(i))) { pcrSnd('folder'); pcrPop = { k: 'prac' }; return; }
  if (pcrHatchClick(p)) return;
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
  if (pcr.rec === 'walk' && startersOf(season.team).has(me) && achDiffStep() === 3 && (achDiffLo() === 3 || !(LEAGUE.achDY && LEAGUE.achDY.y === yr))) pcrAch('cdWalkOn');
  if (season.offseason && season.awards && season.awards.length && pcr.awYr !== yr) { pcr.awYr = yr; pcrStickAwards(me, yr); }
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
    if (n > 0) L.push([`Practice: ${n} left`, hurt ? 'rest' : 'drill']);
    if (hurt && !pcrWk().outC) L.push(['WHILE YOU ARE OUT', 'out']); }   // (every practice slot of the week is used before the game: a line opens the drill card, or REST for a hurt man)
  return L;
}
function pcrTeamArrow(b) {   // (TEAM's drop up arrow: up while closed, down while open, QUICK PLAY's triangle)
  const ax = b.x + b.w - 26, ay = b.y + b.h / 2;
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath();
  if (pcrTeamMenu) { ctx.moveTo(ax - 9, ay - 5); ctx.lineTo(ax + 9, ay - 5); ctx.lineTo(ax, ay + 7); } else { ctx.moveTo(ax - 9, ay + 5); ctx.lineTo(ax + 9, ay + 5); ctx.lineTo(ax, ay - 7); }
  ctx.closePath(); ctx.fill();
}
function pcrFoOpen() { results.screen = 'pcrfo'; }   // (FRONT OFFICE: his team's coaches and staff, view only)
function pcrFoDraw() {   // the franchise's three folders (head coach, both coordinators), only what matters to a player: trust, how he grades, tendencies (they upgrade themselves)
  paperBg(); if (!pcr || !season) { results.screen = 'start'; return; }
  const team = season.team, s = foFill(team), st = staffOf(team), t = (s.tend || TEND_RAW[team] || 'P S M 3 0 O').split(' '), word = { O: 'OFTEN', S: 'SOMETIMES', R: 'RARELY' };
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const title = `${NFL[team].city.toUpperCase()} FRONT OFFICE`; ctx.fillText(title, W / 2, 44);
  const tw = ctx.measureText(title).width / 2; drawLogo(team, W / 2 - tw - 40, 44, 50); drawLogo(team, W / 2 + tw + 40, 44, 50);
  drawFoDrawer(false);
  const hc = { name: s.hc.name, face: s.hc.face, hc: true, stars: (cpuHc(team) || s.hc).stars || 0 }   /* (his team's own head coach: the franchise's hcStars is the account's coach) */, fav = ocFavForm(team);
  const L = [[s.hc.interim ? 'INTERIM COACH' : 'YOUR HEAD COACH', `COACH TRUST ${Math.round(pcr.trust)}%`, `GRADES: ${pcrCoachStyle(team).n}`, `PREFERS TO ${t[0] === 'P' ? 'PASS' : 'RUN'}`, `GOES FOR IT ON 4TH: ${word[t[1]] || 'SOMETIMES'}`],
    [st[1].trait ? traitName(st[1]).toUpperCase() : 'OFFENSE', ...st[1].lines, `GO-TO: ${ocCalls(team, fav).slice(0, 2).map(c => c.n).join(', ')}`],
    [st[2].trait ? traitName(st[2]).toUpperCase() : 'DEFENSE', ...st[2].lines]];
  [hc, st[1], st[2]].forEach((c, i) => { const b = STAFF_CARDS[i]; ctx.fillStyle = FOLDER.manila; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1.2; ctx.strokeRect(b.x, b.y, b.w, b.h); drawStaffCard(b, c, team, L[i]); });
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (!season.offseason) { menuBtn(PCR_FO_BTN.req, 'REQUEST A TRADE', RES.bright, 20); menuBtn(PCR_FO_BTN.td, pcr.td ? 'TRADE TALK' : 'DEMAND TRADE', '#e8c9c4', 20); }   // (his trade business: the cards open over this page)
  pcrPopDraw();
}
const PCR_FO_BTN = { req: { x: 760, y: 625, w: 230, h: 80 }, td: { x: 1010, y: 625, w: 230, h: 80 } };
function pcrFoClick(p) {
  if (pcrPopClick(p)) return;
  if (inBtn(p, BACK_BTN)) { results.screen = 'pcrhome'; return; }
  if (season.offseason) return;
  if (inBtn(p, PCR_FO_BTN.req)) { pcrSnd('folder'); pcrPop = { k: 'req', step: 0 }; }
  else if (inBtn(p, PCR_FO_BTN.td)) { pcrSnd('folder'); pcrPop = { k: pcr.td ? 'td' : 'demand' }; }
}
function pcrTeamOpen() { rosterView.team = season.team; rosterView.ro = true; rosterView.sel = null; rosterView.page = 0; rosterView.pos = null; rosterView.side = 'off'; rosterReturn = 'pcrhome'; results.screen = 'roster'; }   // (TEAM: the franchise roster of his team, view only)
function pcrHomeIn() { results.screen = 'pcrhome'; pcrBackCheck(); pcrSeasonMarks(); if (season.week > SEASON_WEEKS && !season.offseason) pcrSeasonEnd(); if (!season.offseason && season.week <= 1) pcrSeasonStart(); if (!pcrPop && pcr.msQ && pcr.msQ.length) { pcrPop = { k: 'ms', L: pcr.msQ.map(n => n.toUpperCase()) }; pcr.msQ = []; } if (!pcrPop && pcr.msLost && pcr.msLost.length) { pcrPop = { k: 'ms', h: 'COACH TOOK IT BACK', L: pcr.msLost.map(n => 'LOST: ' + n.toUpperCase()) }; pcr.msLost = []; } if (!pcrPop && pcr.msQ2 && pcr.msQ2.length) { pcrPop = { k: 'ms', h: 'QB TRUST', L: pcr.msQ2.map(n => n.toUpperCase()) }; pcr.msQ2 = []; } if (!pcrPop && !pcr.pullSeen && !season.offseason && pcrLev(null) >= PCR.off.lev.strong) { pcr.pullSeen = 1; pcrPop = { k: 'pull' }; }   /* (trust unlocks from the game: one card) */ if (!pcrPop) pcrXfOffer(); if (!pcrPop) pcrSsAsk(); if (!pcrPop) pcrEvRoll(); if (!pcrPop) pcrBatRoll(); if (!pcrPop && pcrWk().bat && !pcrWk().bat.done) pcrPop = { k: 'bat' }; if (!pcrPop && pcrHurt() && !season.offseason && !pcrWk().outC) pcrPop = { k: 'out' }; }   // (back home after a game / a load: this week's question)
function pcrGameNew() {   // this game's state (a week's game or a playoff game): made at its start, dropped when it is done (pcrGameDone / poGameDone), so nothing after it reads it
  pcr.g = { call: null, to: 0, bench: pcr.benchNext ? 1 : 0, benched: false, out: false, tally: null, watch: false, fresh: true, cont: false, gr: null, t0: pcr.trust, pt0: pcrPtHome(), snapMax: pcr.back === `${LEAGUE.year}:${season.week}` ? PCR.off.inj.snaps : 0, snapN: 0 }; PCR_RES = null; pcr.benchNext = 0;   // (benchNext = a bluff that backfired: he sits a series)   // (gr = the game's grade, blank until the first mark; t0 = trust at kickoff)
  PCR_SAY = null; pcrStWait = false; PCR_BUY_NOTE = [];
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

// --- player career: the equipment room (PCR_BUY: everything credits buy off the home's shelf; pcr.buy = what is working now, pcr.leg = his legacy shelf)
// a row: id, name, price, page (PCR_BUY_PG), last = n (uses: games, a one-off = 1) | wk (this week) | weeks (from today) | ssn (this season) | once (his for good),
// ico = its doodle on the shelf, in the locker and on the legacy shelf (pcrBuyIco), lg = legacy points it adds when he retires, tag = its name on the in-game callout and the result line, line = one line,
// ok() = may buy it now, fx(me) = what it does at once, show = 'locker' (tallies until it runs out) | 'legacy' (kept for the career) | null (spent at once);
// hooks read pcrBuyOn(id): trainer (pcrXp, pcrGameDone), film (pcrSlot), shot (starForm, injuryHit), agent (pcrDealTalk), coach (pcrSlots / pcrPerkK),
// food (pcrGameDone), filmSub (pcrFilmNote), the legacy rows (fans at once, the Hall of Fame page)
const PCR_BUY_PG = ['GEAR ROOM', 'BIG BUYS', 'TEAMMATES', 'LEGACY'];
const PCR_BUY = [
  { id: 'trainer', name: 'TRAINER', price: 3, page: 0, last: { n: 3 }, ico: 'whistle', show: 'locker', tag: 'TRAINER', line: 'More XP for three games' },
  { id: 'film', name: 'FILM ROOM', price: 2, page: 0, last: { wk: 1 }, ico: 'reel', show: 'locker', tag: 'FILM ROOM', line: "This week's film counts double" },
  { id: 'rehab', name: 'REHAB', price: 2, page: 0, last: { n: 1 }, ico: 'band', show: null, tag: 'REHAB', line: 'A week off your injury', ok: () => pcrHurt(), fx: me => { me.inj.weeks--; } },
  { id: 'shot', name: 'PAIN SHOT', price: 3, page: 0, last: { n: 1 }, ico: 'needle', show: 'locker', tag: 'PAIN SHOT', line: 'Play hurt at full speed. Risky', reK: 1.8,
    ok: () => { const me = pcrMe(); return !!me && !season.offseason && canPlayHurt(me); }, fx: me => { playHurtGo(me); if (me.inj) me.inj.shot = true; } },
  { id: 'agent', name: 'BETTER AGENT', price: 8, page: 0, last: { ssn: 1 }, ico: 'phone', show: 'locker', tag: 'AGENT', line: 'Better offers in contract talks' },
  { id: 'coach', name: 'POSITION COACH', price: 12, page: 1, last: { weeks: 4 }, ico: 'cap', show: 'locker', tag: 'POSITION COACH', line: 'One more perk slot for a month' },
  { id: 'food', name: 'NUTRITION PLAN', price: 10, page: 1, last: { ssn: 1 }, ico: 'apple', show: 'locker', tag: 'NUTRITION', line: 'Your legs never run empty', floor: 70 },
  { id: 'filmSub', name: 'FILM PASS', price: 10, page: 1, last: { ssn: 1 }, ico: 'reels', show: 'locker', tag: 'FILM PASS', line: 'A film tip every game day' },
  { id: 'body', name: 'BODY PROGRAM', price: 20, page: 1, last: { n: 1 }, ico: 'dumbbell', show: null, tag: 'BODY PROGRAM', line: 'Clears INJURY PRONE', ok: () => { const me = pcrMe(); return !!me && injProne(me); }, fx: me => { me.injN = 0; } },
  { id: 'charity', name: 'CHARITY NIGHT', price: 15, page: 1, last: { ssn: 1 }, ico: 'heart', show: 'locker', tag: 'CHARITY', line: 'More fans, more pull', fans: 0.03, lev: 0.06 },
  { id: 'dinner', name: 'LINE DINNER', price: 4, page: 2, last: { n: 1 }, ico: 'plate', show: null, tag: 'LINE DINNER', line: 'Your linemen love you for it', fx: () => { for (const p of ROSTER[season.team] || []) if (p.group === 'OL') moraleShift(p, 6); pcrTrust(1); } },
  { id: 'gift', name: 'GIFT', price: 3, page: 2, last: { n: 1 }, ico: 'gift', show: null, tag: 'GIFT', line: 'More chemistry with your partner', ok: () => !!pcrPartner(), fx: () => pcrChemAdd(pcrPartner(), 8) },
  { id: 'fine', name: 'PAY A FINE', price: 2, page: 2, last: { n: 1 }, ico: 'envelope', show: null, tag: 'FINE', line: 'Cover a teammate. Coach notices', fx: () => pcrTrust(2) },
  { id: 'car', name: 'NEW CAR', price: 15, page: 3, last: { once: 1 }, ico: 'car', show: 'legacy', tag: 'CAR', line: 'A few more fans', fans: 0.01, lg: 4 },
  { id: 'house', name: 'HOUSE', price: 25, page: 3, last: { once: 1 }, ico: 'house', show: 'legacy', tag: 'HOUSE', line: 'More fans, a home to come back to', fans: 0.02, lg: 8 },
  { id: 'field', name: 'HOMETOWN FIELD', price: 40, page: 3, last: { once: 1 }, ico: 'field', show: 'legacy', tag: 'FIELD', line: 'Your hometown loves you', fans: 0.04, lg: 15 },
  { id: 'num', name: 'NUMBER FUND', price: 30, page: 3, last: { once: 1 }, ico: 'jersey', show: 'legacy', tag: 'NUMBER', line: 'Your number goes on the wall', fans: 0.02, lg: 20,
    ok: () => { const me = pcrMe(); return !!me && (me.age >= 30 || LEAGUE.year - (pcr.yr0 || LEAGUE.year) >= 6); } },
];
const PCR_BUY_BY = Object.fromEntries(PCR_BUY.map(r => [r.id, r]));
const PCR_SHOP = { pg: 0, fly: null, flyS: 0.6 };   // pg = the hatch's page; fly = a bought object flying into the locker { id, t0, x, y }
const pcrWkN = () => (LEAGUE.year || 1) * 100 + (season ? season.week : 0);   // (a week's number: a run of weeks ends on it)
function pcrBuyS() {   // pcr.buy / pcr.leg (a Career from before the room: its TRAINER games and FILM ROOM week move in)
  if (!pcr.buy) { pcr.buy = {}; if (pcr.trainer > 0) pcr.buy.trainer = { n: pcr.trainer, n0: pcr.trainer }; if (pcr.filmRoom) pcr.buy.film = { n: 1, n0: 1, k: pcr.filmRoom }; delete pcr.trainer; delete pcr.filmRoom; }
  if (!pcr.leg) pcr.leg = [];
  return pcr.buy;
}
function pcrBuyLive(id) {   // the entry while it still works (read-only: pcrBuyPrune drops the spent ones)
  if (!pcr) return null; const e = pcrBuyS()[id], r = PCR_BUY_BY[id]; if (!e || !r) return null; const L = r.last;
  return (L.wk ? e.k !== pcrWk().key : L.weeks ? pcrWkN() >= e.k : L.ssn ? e.k !== LEAGUE.year : e.n <= 0) ? null : e;
}
const pcrBuyOn = id => !!pcrBuyLive(id);
function pcrBuyPrune() { const B = pcrBuyS(); for (const id in B) if (!pcrBuyLive(id)) delete B[id]; }
function pcrBuyUse(id) { const e = pcrBuyLive(id); if (e && PCR_BUY_BY[id].last.n) e.n--; }   // (a game used one)
let PCR_BUY_NOTE = [];   // this game's lines for the result panel: [tag, what it did]
function pcrBuyHit(id, what) {   // a bought thing mattered in the game: the first time, a callout with its tag; one result line a game
  if (!pcr || !pcr.g) return; const G = pcr.g.bh || (pcr.g.bh = {}); if (G[id]) return; G[id] = 1;
  const r = PCR_BUY_BY[id]; PCR_BUY_NOTE.push([r.tag, what]);
  const me = pcrMe(), p = pcrMineR() || (qb && qb.src === me ? qb : null); if (p) popup(p, r.tag, '#ffd23f', undefined, true);
}
function pcrBuyTick() {   // (pcrMyCallTick, the game's first snap) a bought thing that works in this game says so once
  pcr.g.bt = 1; const me = pcrMe();
  if (me && me.inj && me.inj.shot) pcrBuyHit('shot', 'FULL SPEED');
  if (pcrBuyOn('coach') && (pcr.slot || []).length > pcrSlotsBase()) pcrBuyHit('coach', 'AN EXTRA PERK');
  if (!pcrWk().film && pcrBuyOn('filmSub') && pcrFilmTip()) pcrBuyHit('filmSub', 'A FILM TIP');
}
function pcrBuyWhy(r) {   // why it can't be bought now ('' = it can): the price tag's line
  if (r.last.once && pcrBuyS() && pcr.leg.indexOf(r.id) >= 0) return 'OWNED';
  if (!r.last.n && pcrBuyOn(r.id)) return 'ACTIVE';
  if (r.ok && !r.ok()) return 'NOT NOW';
  if (pcr.coins < r.price) return `${r.price - pcr.coins}¤ SHORT`;
  return '';
}
function pcrBuy(r, b) {   // buy it: credits fly into it, then it goes into the locker (or onto the legacy shelf)
  const me = pcrMe(); if (!me || pcrBuyWhy(r)) { pcrSnd('locked'); return; }
  pcr.coins -= r.price; spendFx(b, r.price); pcrSnd('coin');
  const B = pcrBuyS(), L = r.last;
  if (r.fx) r.fx(me);
  if (r.fans) LEAGUE.fans = Math.min(1, (LEAGUE.fans ?? 0.4) + r.fans);
  if (r.lev) pcr.levN = (pcr.levN || 0) + r.lev;
  if (L.once) pcr.leg.push(r.id);
  else if (r.show) { const e = pcrBuyLive(r.id);
    if (L.n) { if (e) { e.n += L.n; e.n0 += L.n; } else B[r.id] = { n: L.n, n0: L.n }; }
    else B[r.id] = L.wk ? { n: 1, n0: 1, k: pcrWk().key } : L.weeks ? { n: L.weeks, n0: L.weeks, k: pcrWkN() + L.weeks } : { n: 1, n0: 1, k: LEAGUE.year }; }
  if (r.show) PCR_SHOP.fly = { id: r.id, t0: null, x: b.x + b.w / 2, y: b.y + b.h / 2 - 10 };
  pcrNews(`BOUGHT: ${r.name}`); autosaveSoon();
}
// the doodles: one small pencil drawing a row (r = size)
function pcrBuyIco(k, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 20, r / 20); ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = '#3b3320';
  const F = (c, f) => { ctx.beginPath(); f(); ctx.fillStyle = c; ctx.fill(); ctx.stroke(); };
  if (k === 'whistle') { F('#c9ced6', () => { ctx.arc(-4, 4, 9, 0, 7); }); F('#c9ced6', () => { ctx.rect(-2, -6, 18, 8); }); ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-16, -16, 0, -16); ctx.strokeStyle = '#c0392b'; ctx.stroke(); }
  else if (k === 'reel' || k === 'reels') { const n = k === 'reels' ? 2 : 1; for (let i = 0; i < n; i++) { const ox = n > 1 ? (i ? 7 : -7) : 0, oy = n > 1 ? (i ? 4 : -4) : 0; F('#2b2b2b', () => { ctx.arc(ox, oy, 14, 0, 7); }); ctx.fillStyle = '#e8e2cc'; for (let j = 0; j < 5; j++) { const a = j * 1.2566; ctx.beginPath(); ctx.arc(ox + Math.cos(a) * 8, oy + Math.sin(a) * 8, 3, 0, 7); ctx.fill(); } } }
  else if (k === 'band') { ctx.lineWidth = 6; ctx.strokeStyle = '#2f8a46'; ctx.beginPath(); ctx.moveTo(-16, 8); ctx.bezierCurveTo(-6, -18, 6, 18, 16, -8); ctx.stroke(); ctx.lineWidth = 2; F('#3b3320', () => { ctx.rect(-19, 5, 6, 8); }); F('#3b3320', () => { ctx.rect(13, -12, 6, 8); }); }
  else if (k === 'needle') { ctx.rotate(-0.6); F('#dff3ff', () => { ctx.rect(-12, -4, 18, 8); }); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(17, 0); ctx.moveTo(-12, -6); ctx.lineTo(-12, 6); ctx.moveTo(-12, 0); ctx.lineTo(-18, 0); ctx.stroke(); }
  else if (k === 'phone') { F('#3b3320', () => { bmRR(ctx, -8, -15, 16, 30, 3); }); ctx.fillStyle = '#9ad0ff'; ctx.fillRect(-6, -11, 12, 18); }
  else if (k === 'cap') { F('#2f5fa8', () => { ctx.arc(0, 4, 13, Math.PI, 0); ctx.closePath(); }); F('#2f5fa8', () => { ctx.ellipse(10, 4, 10, 3, 0, 0, 7); }); ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('C', 0, -3); }
  else if (k === 'apple') { F('#d63b30', () => { ctx.arc(-5, 3, 10, 0, 7); ctx.arc(5, 3, 10, 0, 7); }); ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(2, -15); ctx.stroke(); F('#3f8a3a', () => { ctx.ellipse(7, -12, 5, 2.5, -0.5, 0, 7); }); }
  else if (k === 'dumbbell') { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke(); ctx.lineWidth = 2; for (const s of [-1, 1]) F('#5b6470', () => { ctx.rect(s * 12 - 4, -10, 8, 20); }); }
  else if (k === 'heart') F('#e2557a', () => { ctx.moveTo(0, 14); ctx.bezierCurveTo(-22, -2, -10, -20, 0, -8); ctx.bezierCurveTo(10, -20, 22, -2, 0, 14); });
  else if (k === 'plate') { F('#fffdf4', () => { ctx.ellipse(0, 4, 17, 8, 0, 0, 7); }); F('#8b4a1f', () => { ctx.ellipse(0, 1, 9, 4, 0, 0, 7); }); ctx.beginPath(); ctx.moveTo(-20, -10); ctx.lineTo(-20, 8); ctx.moveTo(20, -10); ctx.lineTo(20, 8); ctx.stroke(); }
  else if (k === 'gift') { F('#c0392b', () => { ctx.rect(-13, -6, 26, 20); }); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-3, -6, 6, 20); ctx.beginPath(); ctx.ellipse(-6, -10, 6, 4, 0.4, 0, 7); ctx.ellipse(6, -10, 6, 4, -0.4, 0, 7); ctx.stroke(); }
  else if (k === 'envelope') { F('#f2e6c9', () => { ctx.rect(-15, -10, 30, 20); }); ctx.beginPath(); ctx.moveTo(-15, -10); ctx.lineTo(0, 2); ctx.lineTo(15, -10); ctx.stroke(); ctx.fillStyle = '#2e8b57'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('$', 0, 8); }
  else if (k === 'car') { F('#2f5fa8', () => { ctx.moveTo(-18, 6); ctx.lineTo(-16, -2); ctx.lineTo(-8, -3); ctx.lineTo(-4, -10); ctx.lineTo(8, -10); ctx.lineTo(12, -3); ctx.lineTo(18, -1); ctx.lineTo(18, 6); ctx.closePath(); }); for (const s of [-10, 10]) F('#2b2b2b', () => { ctx.arc(s, 7, 4.5, 0, 7); }); }
  else if (k === 'house') { F('#f2e6c9', () => { ctx.rect(-13, -2, 26, 16); }); F('#c0392b', () => { ctx.moveTo(-17, -1); ctx.lineTo(0, -16); ctx.lineTo(17, -1); ctx.closePath(); }); F('#8b4a1f', () => { ctx.rect(-3, 5, 6, 9); }); }
  else if (k === 'field') { F('#5aa04a', () => { ctx.rect(-18, -10, 36, 20); }); ctx.strokeStyle = '#fff'; ctx.beginPath(); for (let i = -12; i <= 12; i += 6) { ctx.moveTo(i, -9); ctx.lineTo(i, 9); } ctx.stroke(); }
  else if (k === 'jersey') { const me = pcrMe(); F((NFL[season.team] && NFL[season.team].home[0]) || '#2a62b0', () => { ctx.moveTo(-8, -14); ctx.lineTo(-18, -8); ctx.lineTo(-14, 0); ctx.lineTo(-10, -3); ctx.lineTo(-10, 14); ctx.lineTo(10, 14); ctx.lineTo(10, -3); ctx.lineTo(14, 0); ctx.lineTo(18, -8); ctx.lineTo(8, -14); ctx.lineTo(4, -10); ctx.lineTo(-4, -10); ctx.closePath(); });
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(me ? me.num : ''), 0, 3); }
  ctx.restore();
}
function pcrTag(x, y, text, dim, rot) {   // the paper price tag (one look everywhere): a string from its hole, the price in pencil, a short line under it when it can't be bought
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  const w = 54, h = dim ? 30 : 22;
  ctx.beginPath(); ctx.moveTo(-w / 2 + 8, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.lineTo(-w / 2 + 8, h); ctx.lineTo(-w / 2, h / 2); ctx.closePath();
  ctx.fillStyle = '#fffdf4'; ctx.fill(); ctx.strokeStyle = 'rgba(120,100,70,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(-w / 2 + 7, h / 2, 2.2, 0, 7); ctx.stroke();
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold 14px ${HAND_FONT}`; ctx.fillText(text[0], 4, 11, w - 12);
  if (dim) { ctx.fillStyle = IN_GAME_PAPER.red; ctx.font = `bold 9px monospace`; ctx.fillText(dim, 4, 24, w - 10); }
  ctx.restore();
}
function pcrHatchDraw() {   // (home, right panel) the equipment room's hatch: a wooden shelf, one page of objects with price tags, page arrows
  const U = PCR.homeUi, Hs = pcrHatchU(), H0 = Hs.h, pg = PCR_SHOP.pg;
  ctx.save(); ctx.fillStyle = '#5a3b22'; ctx.fillRect(H0.x, H0.y, H0.w, H0.h); ctx.fillStyle = '#7a5232'; ctx.fillRect(H0.x + 6, H0.y + 6, H0.w - 12, H0.h - 12);
  ctx.strokeStyle = 'rgba(40,25,10,0.35)'; ctx.lineWidth = 1; for (let y = H0.y + 14; y < H0.y + H0.h - 8; y += 9) { ctx.beginPath(); ctx.moveTo(H0.x + 8, y); ctx.lineTo(H0.x + H0.w - 8, y + 1.5); ctx.stroke(); }   // (the wall's grain)
  ctx.fillStyle = '#9b6b40'; ctx.fillRect(H0.x + 6, H0.y + H0.h - 22, H0.w - 12, 12); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(H0.x + 6, H0.y + H0.h - 10, H0.w - 12, 4);   // (the shelf board)
  ctx.fillStyle = '#f4e9c8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(`EQUIPMENT ROOM: ${PCR_BUY_PG[pg]}`, H0.x + 14, H0.y + 17, H0.w - 28, 18, 15, 1);
  ctx.restore();
  const L = PCR_BUY.filter(r => r.page === pg);
  for (let i = 0; i < L.length; i++) { const r = L[i], b = Hs.shelf(i); b.it = r; menuBtn(b, '', RES.bright, 14, null, !pcrBuyWhy(r)); }
  menuBtn(Hs.shPg(0), '◂', RES.bright, 20); menuBtn(Hs.shPg(1), '▸', RES.bright, 20);
}
const PCR_HATCH_S = { h: null, shelf: null, shPg: null }, PCR_HATCH_O = { h: null, shelf: null, shPg: null };
function pcrHatchU() {   // the equipment room's rects: taller in season (the practice row is gone), the offseason keeps room for the camp's rows
  const U = PCR.homeUi, off = season && season.offseason, R = off ? PCR_HATCH_O : PCR_HATCH_S;
  R.h = off ? U.hatch : U.hatchS; R.shelf = off ? U.shelf : U.shelfS; R.shPg = off ? U.shPg : U.shPgS; return R;
}
function pcrHatchClick(p) {
  const U = pcrHatchU();
  for (let i = 0; i < 2; i++) if (inBtn(p, U.shPg(i))) { PCR_SHOP.pg = (PCR_SHOP.pg + (i ? 1 : PCR_BUY_PG.length - 1)) % PCR_BUY_PG.length; pcrSnd('flip'); return true; }
  const L = PCR_BUY.filter(r => r.page === PCR_SHOP.pg);
  for (let i = 0; i < L.length; i++) if (inBtn(p, U.shelf(i))) { if (pcrBuyWhy(L[i]) || !pcrMe()) { pcrSnd('locked'); return true; } pcrSnd('folder'); pcrPop = { k: 'buy', r: L[i], b: U.shelf(i) }; return true; }   // (ARE YOU SURE? first: what it does, YES / NO)
  return false;
}
function pcrStripDraw() {   // (home, the card's foot) LOCKER: what is working now, its uses as tally marks (spent ones crossed); LEGACY: what he owns for good
  const U = PCR.homeUi, Lk = U.locker, Lg = U.legacy, B = pcrBuyS(), F = PCR_SHOP.fly;
  for (const [R, t] of [[Lk, 'LOCKER'], [Lg, 'LEGACY']]) { ctx.fillStyle = t === 'LOCKER' ? '#cfd6dd' : '#e8dcc0'; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.strokeStyle = 'rgba(60,60,60,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(R.x, R.y, R.w, R.h);
    if (t === 'LOCKER') { ctx.strokeStyle = 'rgba(60,60,60,0.25)'; for (let x = R.x + 6; x < R.x + 30; x += 5) { ctx.beginPath(); ctx.moveTo(x, R.y + 8); ctx.lineTo(x, R.y + 18); ctx.stroke(); } }   // (the locker door's vents)
    ctx.fillStyle = RES.dim; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; uiText(t, R.x + R.w - 6, R.y + 9, 80, 12, 11, 1); }
  let x = Lk.x + 52;
  for (const id in B) { const r = PCR_BUY_BY[id], e = pcrBuyLive(id); if (!r || !e || r.show !== 'locker' || (F && F.id === id)) continue; if (x > Lk.x + Lk.w - 30) break;
    pcrBuyIco(r.ico, x, Lk.y + 20, 13);
    const n0 = Math.min(6, e.n0 || 1), used = Math.min(n0, r.last.weeks ? Math.max(0, e.n0 - (e.k - pcrWkN())) : r.last.n ? e.n0 - e.n : 0);   // (tally marks: a use / a week each; a spent one is crossed out)
    ctx.lineWidth = 1.6; for (let j = 0; j < n0; j++) { const tx = x - 2.5 * (n0 - 1) + j * 5; ctx.strokeStyle = j < used ? 'rgba(59,51,32,0.35)' : RES.line; ctx.beginPath(); ctx.moveTo(tx, Lk.y + 38); ctx.lineTo(tx + 1, Lk.y + 50); ctx.stroke();
      if (j < used) { ctx.strokeStyle = IN_GAME_PAPER.red; ctx.beginPath(); ctx.moveTo(tx - 2.5, Lk.y + 47); ctx.lineTo(tx + 3, Lk.y + 41); ctx.stroke(); } }
    x += 44; }
  x = Lg.x + 30; for (const id of pcr.leg) { const r = PCR_BUY_BY[id]; if (!r || (F && F.id === id)) continue; pcrBuyIco(r.ico, x, Lg.y + 24, 15); x += 48; }
  if (F) {   // (a bought object flying from the shelf into the locker / onto the legacy shelf)
    const now = uiNow(); if (F.t0 == null) F.t0 = now; const u = Math.min(1, (now - F.t0) / 1000 / PCR_SHOP.flyS), r = PCR_BUY_BY[F.id], R = r.show === 'legacy' ? Lg : Lk;
    const tx = R.x + (r.show === 'legacy' ? 30 : 52) + (r.show === 'legacy' ? pcr.leg.length - 1 : Object.keys(B).length - 1) * 46, ty = R.y + 22, e = u * u * (3 - 2 * u);
    pcrBuyIco(r.ico, F.x + (tx - F.x) * e, F.y + (ty - F.y) * e - Math.sin(Math.PI * u) * 90, 16 - 3 * e);
    if (u >= 1) PCR_SHOP.fly = null; else menuMoving = true;
  }
}
// medals: a graded DRILL / REPS / FILM swings one down onto its slot (bronze = flat knock, silver = a ring and a glint, gold = a spin, a ring, a shine and sparkles),
// big over the home first, then small onto the slot; the slot keeps it. Sprites baked once a size (PCR_MDL.spr), the show reads the page clock only while it runs
const PCR_MDL = { q: [], spr: new Map() };
const PCR_MEDAL_OF = { gold: 'gold', silver: 'silver', bronze: 'bronze' };
const pcrFilmMedal = n => n >= 3 ? 'gold' : n >= 2 ? 'silver' : n >= 1 ? 'bronze' : '';
function pcrMedalSpr(kind, r) {
  const key = `${kind}|${r}|${darkOn()}`; let c = PCR_MDL.spr.get(key); if (c && c.width) return c;
  const M = PCR.medal, C = M.col[kind], s = r * 1.4, top = -r * M.ribbon;
  c = ctxBake(-s, top - 4, 2 * s, s + 4 - top, () => {
    ctx.fillStyle = M.rib[kind]; ctx.strokeStyle = 'rgba(40,25,5,0.6)'; ctx.lineWidth = 1.2;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * r * 0.25, -r * 0.6); ctx.lineTo(sd * r * 0.9, top); ctx.lineTo(sd * r * 0.9 - sd * r * 0.55, top); ctx.lineTo(-sd * r * 0.25, -r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.beginPath(); ctx.arc(r * 0.08, r * 0.12, r, 0, 7); ctx.fill();
    ctx.fillStyle = C[0]; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(40,25,5,0.7)'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.stroke();
    ctx.fillStyle = C[1]; ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, 7); ctx.fill();
    drawStar(0, 0, r * 0.48, C[0], 'rgba(40,25,5,0.6)', Math.max(1, r * 0.05));
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1, r * 0.08); ctx.beginPath(); ctx.arc(0, 0, r * 0.88, -2.6, -1.6); ctx.stroke(); });
  PCR_MDL.spr.set(key, c); fpsQuiet(); return c;
}
function pcrMedalAt(kind, x, y, r, rotY, rot) {   // a medal (centre of its disc at x, y), rotY = its turn on the ribbon (1 = face on)
  const c = pcrMedalSpr(kind, r); ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); if (rotY != null && rotY !== 1) ctx.scale(Math.max(0.06, Math.abs(rotY)), 1);
  ctx.drawImage(c, c._x, c._y, c._w, c._h); ctx.restore();
}
function pcrMedalQ(i, kind) { if (PCR_MEDAL_OF[kind]) PCR_MDL.q.push({ i, kind, t0: null, ph: 0 }); }   // (pcrSlot: slot i graded)
function pcrMedalSnd(kind, ms) {   // (the landing: the stamp, harder for a better medal; gold adds the sparkles' pencil)
  setTimeout(() => { sndRec('stamp', kind === 'gold' ? 1 : kind === 'silver' ? 0.85 : 0.7, { fade: 80, tag: 'md' }); if (kind === 'gold') sndRec('pencil', 0.5, { ms: 300, fade: 100 }); }, ms);
}
function pcrMedalDraw() {   // (pcrHomeDraw, after everything but popups) the queue's head: big over the home, then small onto its slot
  const Q = PCR_MDL.q, E = Q[0]; if (!E) return;
  const M = PCR.medal, now = uiNow(), big = E.ph === 0, S = M.s * (big ? 1 : 0.8);
  if (E.t0 == null) { E.t0 = now; pcrMedalSnd(E.kind, S * M.drop * 1000); }
  const u = (now - E.t0) / 1000 / S; menuMoving = true;
  const b = PCR.homeUi.slot(E.i), x = big ? W / 2 : b.x + b.w - 26, y = big ? H / 2 - 20 : b.y + b.h / 2, r = big ? M.big : M.small;
  if (big) { ctx.fillStyle = `rgba(0,0,0,${0.3 * Math.min(1, u * 4, (1 - u) * 4)})`; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); }
  const d = Math.min(1, u / M.drop), ease = 1 - Math.pow(1 - d, 3), sw = d < 1 ? Math.sin(d * Math.PI * 2) * 0.35 * (1 - d) : Math.sin((u - M.drop) * 14) * 0.08 * Math.max(0, 1 - (u - M.drop) * 3);
  const yy = y - (1 - ease) * (big ? 360 : 160), spin = E.kind === 'gold' && d < 1 ? Math.cos(d * Math.PI * 2) : 1;
  const land = u >= M.drop ? Math.max(0, 1 - (u - M.drop) * 8) : 0, k = 1 + 0.15 * land * (E.kind === 'bronze' ? 0.5 : 1);
  ctx.save(); ctx.translate(x, yy); ctx.scale(k, k); ctx.translate(-x, -yy); pcrMedalAt(E.kind, x, yy, r, spin, E.kind === 'bronze' && d >= 1 ? 0 : sw); ctx.restore();
  if (u > M.drop && E.kind !== 'bronze') {   // the glint (silver: one; gold: the shine sweeping across), gold's pencil sparkles
    const g = Math.min(1, (u - M.drop) / 0.35); if (g < 1) { ctx.save(); ctx.beginPath(); ctx.arc(x, yy, r * 0.95, 0, 7); ctx.clip(); ctx.translate(x - r * 1.4 + g * r * 2.8, yy); ctx.rotate(0.5); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-r * 0.12, -r * 1.4, r * (E.kind === 'gold' ? 0.4 : 0.22), r * 2.8); ctx.restore(); }
    if (E.kind === 'gold') { const sp = Math.min(1, (u - M.drop) / 0.5); if (sp < 1) for (let j = 0; j < M.spark; j++) { const a = j * Math.PI * 2 / M.spark + 0.4, rr = r * (1.1 + sp * 0.7); ctx.globalAlpha = 1 - sp; drawStar(x + Math.cos(a) * rr, yy + Math.sin(a) * rr, r * 0.16 * (1 - sp * 0.5), '#ffe27a', '#8a5a00', 1); ctx.globalAlpha = 1; } }
  }
  if (u >= 1) { if (big) { E.ph = 1; E.t0 = null; } else Q.shift(); }
}
// the home's own button looks: REST = a small bed, PLAYER = his ID card, a shelf object = its doodle with the paper price tag
Object.assign(BTN_KIND, {
  pcrBed: { hero: true, paper: '#f4efe0', ink: '#3b3320', ly: 8, shape: (p, b) => p.rect(b.x, b.y + 6, b.w, b.h - 6),
    body(b) { const y0 = b.y + 6; bmFill((p, q) => p.rect(q.x, y0, q.w, q.h - 6), b, '#8b5a2b', 'rgba(40,25,5,0.6)'); ctx.fillStyle = '#f4efe0'; ctx.fillRect(b.x + 4, y0 + 4, b.w - 8, b.h - 16);   // (frame + mattress)
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(80,80,80,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(b.x + 18, y0 + 14, 12, 7, -0.1, 0, 7); ctx.fill(); ctx.stroke(); },   // (the pillow at the head end)
    front(b) { const x0 = b.x + 32, y0 = b.y + 12, w = b.w - 38, h = b.h - 18;   // the blanket, its corner folded back
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w - 14, y0); ctx.lineTo(x0 + w, y0 + 14); ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0, y0 + h); ctx.closePath(); ctx.fillStyle = '#6f9fd8'; ctx.fill(); ctx.strokeStyle = 'rgba(30,50,90,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + w - 14, y0); ctx.lineTo(x0 + w - 14, y0 + 14); ctx.lineTo(x0 + w, y0 + 14); ctx.closePath(); ctx.fillStyle = '#c9dcf2'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; for (let x = x0 + 8; x < x0 + w - 16; x += 10) { ctx.beginPath(); ctx.moveTo(x, y0 + 3); ctx.lineTo(x, y0 + h - 3); ctx.stroke(); } },
    frontXf(st, b) { const lx = b.x + 32, ly = b.y + b.h; ctx.translate(lx, ly); ctx.rotate(-0.05 * st.k * (1 - st.d)); ctx.translate(-lx, -ly - 3 * st.k * (1 - st.d)); },   // (hover: the blanket lifts a little)
    fx(st, b) { if (st.d < 0.05) return; const a = st.d; ctx.save(); ctx.fillStyle = `rgba(59,51,32,${0.8 * a})`; ctx.font = `bold 15px ${HAND_FONT}`; ctx.textAlign = 'center';
      ctx.fillText('z', b.x + 22, b.y + 2 - 10 * a); ctx.font = `bold 11px ${HAND_FONT}`; ctx.fillText('z', b.x + 32, b.y - 4 - 18 * a); ctx.restore(); },   // (the press: a pencilled "z z" floats up)
    snd: v => sndRec('flip', v, { ms: 300, fade: 120 }) },
  pcrId: { hero: true, paper: '#f2f6fb', ink: '#1f2a44', lx: 0.12, shape: (p, b) => bmRR(p, b.x, b.y, b.w, b.h, 10), state: () => { const me = pcrMe(); return me ? `${me.num}|${season.team}` : ''; },
    body(b) { bmFill((p, q) => bmRR(p, q.x, q.y, q.w, q.h, 10), b, '#f2f6fb', 'rgba(40,50,70,0.55)'); const col = (NFL[season.team] && NFL[season.team].home[0]) || '#2a62b0', me = pcrMe();
      ctx.save(); ctx.beginPath(); bmRR(ctx, b.x, b.y, b.w, b.h, 10); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(b.x, b.y, b.w, 16); ctx.restore();   // (the team stripe)
      ctx.fillStyle = '#dfe6ee'; ctx.fillRect(b.x + 10, b.y + 22, 46, b.h - 32); ctx.strokeStyle = 'rgba(40,50,70,0.4)'; ctx.strokeRect(b.x + 10, b.y + 22, 46, b.h - 32);   // (the photo)
      ctx.fillStyle = '#9aa6b4'; ctx.beginPath(); ctx.arc(b.x + 33, b.y + 38, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(b.x + 33, b.y + b.h - 10, 17, Math.PI, 0); ctx.fill();
      ctx.fillStyle = col; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(me ? `#${me.num}` : '', b.x + b.w - 10, b.y + b.h - 14); },
    fx(st, b) { const t = bmSec(st), sw = Math.sin(t * 6) * 0.12 * st.k; ctx.save(); ctx.translate(b.x + b.w / 2, b.y + 2); ctx.rotate(sw); ctx.strokeStyle = '#7d848c'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, -4, 6, Math.PI, 0); ctx.stroke(); ctx.restore(); if (st.k > 0.01) menuMoving = true; },   // (the lanyard clip swings on hover)
    snd: v => sndRec('card', v, { fade: 40 }) },
  pcrShelf: { hero: true, paper: '#7a5232', anim: true, shape: (p, b) => p.rect(b.x + 6, b.y + 4, b.w - 12, b.h - 34), state: b => b.it ? b.it.id : '',
    body(b) { const r = b.it; if (r) pcrBuyIco(r.ico, b.x + b.w / 2, b.y + 28, 24); },
    fx(st, b) { const r = b.it; if (!r) return; const why = pcr ? pcrBuyWhy(r) : '', sw = Math.sin(bmSec(st) * 5) * 0.18 * st.k;   // (the price tag hangs off the shelf on its string, swinging on hover)
      ctx.strokeStyle = 'rgba(244,233,200,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x + b.w / 2, b.y + b.h - 34); ctx.lineTo(b.x + b.w / 2, b.y + b.h - 28); ctx.stroke();
      pcrTag(b.x + b.w / 2 - 2, b.y + b.h - 28, [`${r.price}¤`], why, sw);
      if (st.k > 0.5) { ctx.fillStyle = '#f4e9c8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 11px monospace'; ctx.fillText(r.name, b.x + b.w / 2, b.y - 6, b.w + 30); }
      if (st.k > 0.01 && st.k < 0.99) menuMoving = true; },
    snd: v => sndRec('tap', v) },
});

// --- player career: game day (QB)
// You play your offense's snaps while you are its QB. The coordinator's call (aiWantsRun) shows on a card before the snap: a run call snaps
// and hands off by itself and the back is the computer's (aiRun), a pass call is yours until the ball leaves your hand (then the computer
// finishes the play). Their drives and the kicks are simmed (simDefOn / simSTOn). pcr.g = this game's state (saved with the career).
const pcrTier = () => { const T = pcrPos().trust; let r = T[0]; for (let i = 0; i < T.length; i++) if (pcr.trust >= T[i].t) r = T[i]; return r; };
const pcrCoachCalls = () => pcrLive() && !pcrFourthOK();   // (4th down and the try: the coordinator's, no button or key)
const pcrToLocked = () => pcrLive() && !pcrTier().to;   // (timeouts: refused below the milestone)
const pcrFourthOK = () => pcrGameOn() && !!pcrTier().fourth && !pcr.col;   // (the trust milestone: 4th down and the try are his, the franchise's own choice)
function pcrRbCheck(pt) {   // (hotRouteClick, before the snap) a Career QB checks his back: the called route or BLOCK, nothing else, any trust; true = taken
  if (!pcrQbOn() || state !== 'pre' || !rb || rb.split || pcrRunCall() || !rb.route || !inCircle(pt, rb)) return false;
  const blk = !rb.passBlock; rb.passBlock = blk; rb.protect = blk; if (!blk) rb.assign = null;
  popup(rb, blk ? 'RB: BLOCK' : 'RB: ' + String(rb.route.name || 'ROUTE').toUpperCase(), '#ffd94a');
  return true;
}
function pcrMyCallTick() {   // (update) a call that is his by trust: armed while the choice waits, its kind read as the play starts (go / fg / two / xp; a punt is no mark), judged at the whistle by your points or a first down
  if (!pcrGameOn() || !pcr.g || pcr.col) return;
  const G = pcr.g;
  if (state === 'pre' && !G.bt) pcrBuyTick();
  if (state === 'pre' && pcrFourthOK() && (fourthPending || patMode === 'choose')) { G.decArm = patMode === 'choose' ? 'try' : '4th'; G.decPts = game.blue; G.dec = null; return; }
  if (G.decArm) {
    const a = G.decArm; G.decArm = null;
    G.dec = a === 'try' ? (patMode === 'two' ? 'two' : patMode === 'kick' ? 'xp' : null) : state === 'kick' ? 'fg' : state === 'punt' || (kickoff && kickoff.punt) ? null : down >= 4 ? 'go' : null;
  }
  if (G.dec && state === 'done') {
    const k = G.dec, d = game.blue - G.decPts; G.dec = null;
    const ok = k === 'go' ? d >= 6 || /FIRST DOWN/.test(msg) : d >= (k === 'fg' ? 3 : k === 'two' ? 2 : 1);
    pcrGrMark(ok ? 'decOk' : 'decBad'); pcrTrust(ok ? PCR.gr.decTrust : -PCR.gr.decTrust);
  }
}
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
const pcrDrillOn = () => !!PDR && PDR.pcr && !!pcr && !results && !LG_SAND;   // (a Career drill: your player is the hero)
const pcrViewOn = () => pcrGameOn() || pcrDrillOn();   // (a Career game or drill: rings and circles only under you)
const pcrShowFor = p => !pcrViewOn() || pcrMineP(p);   // (rings, pick circles, control: everyone outside a Career, only you in one)
const pcrMine = () => !!qb && !!pcr.g && qb.src === pcrMe();   // (you are the QB on the field)
const PCR_LIVE = new Set(['drop', 'pocket', 'run', 'flight', 'loose', 'fumble', 'picked']);
// the computer has the ball: a run call, the ball out of your hand, or a turnover. Your keys go to dkeys (inert) and controlledPlayer gives you nobody
function pcrWatch() {
  if (pcrWrAny()) return pcrWrWatch();
  if (pcrQbDrill()) return PCR_LIVE.has(state) && state !== 'drop' && state !== 'pocket' && !(state === 'run' && runner === qb);   // (a QB Career's drill: the ball out of his hands = the computer's)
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
  pcr.trust = Math.max(0, Math.min(100, pcr.trust + (d < 0 ? d * PCR.rec[pcr.rec].patience * PCR.gr.lossK : d * PCR.gr.gainK)));   // (earned slowly, lost fast: PCR.gr.gainK / lossK) if (pcr.trust >= T[T.length - 1].t) pcrAch('carTrust');
  if (d > 0) { let n = 0; for (let i = 1; i < T.length; i++) if (pcr.trust >= T[i].t) n++; pcrAchT('carPlTrust', n, ACH.car.plTrust); }
  if (pcrGameOn() && pcr.g && was >= PCR.game.benchT && pcr.trust < PCR.game.benchT && !pcr.g.bench) { pcr.g.bench = 1; showTopCallout('COACH SITS YOU A SERIES'); }   // (fell under the bench line in a game)
  for (let i = 1; i < T.length; i++) {   // (a milestone reached / lost: its card waits for the home (pcrHomeIn); one crossed both ways before then tells nothing)
    const n = T[i].n; if (!n) continue;
    if (was < T[i].t && pcr.trust >= T[i].t) { const j = pcr.msLost ? pcr.msLost.indexOf(n) : -1; if (j >= 0) pcr.msLost.splice(j, 1); else (pcr.msQ || (pcr.msQ = [])).push(n); }
    else if (was >= T[i].t && pcr.trust < T[i].t) { const j = pcr.msQ ? pcr.msQ.indexOf(n) : -1; if (j >= 0) pcr.msQ.splice(j, 1); else (pcr.msLost || (pcr.msLost = [])).push(n); }
  }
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
  pcrHandsNote(L, T, me); pcrTouchNote(L); pcrGrPlay(L);
  for (let i = 0; i < K.length; i++) { const k = K[i], n = (L[k] || 0) - (T[k] || 0); if (n > 0) { if (Pp.toKeys.includes(k)) G.to += n; if (k === 'rc') { goalEvent('wrRec', n); if (G.d3) { goalEvent('wr3rd', n); G.c3 = (G.c3 || 0) + n; } } if (k === 'pt' || k === 'rt') pcrAch('carTd', pcrTot('pt') + pcrTot('rt')); } T[k] = L[k] || 0; }
  if (G.to >= PCR.game.benchTO) { G.to = 0; G.bench = 1; }
  if (G.snapMax && ++G.snapN >= G.snapMax && !G.out) { G.out = true; G.snapCt = true; showTopCallout('SNAP COUNT: THE BACKUP FINISHES'); }   // (first game back: pulled after his snaps, no trust lost)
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
  startSim(Math.round(los / YL), [G.snapCt ? 'Snap count reached. Easy does it.' : G.out ? 'The backup takes the snaps.' : 'The coach sits you for a series.'], 'BLUE');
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
  const W = pcrWk(), f = W.film || (pcrBuyOn('filmSub') ? MATCH.opp : null); if (state !== 'pre' || !f || f !== MATCH.opp) return '';   // (a FILM PASS: the tip every game)
  const t = tendOf(f); return t.blitz > 1.1 ? 'FILM: THEY BLITZ. BEAT IT QUICK' : t.press ? 'FILM: PRESS CORNERS. WIN THE LINE' : 'FILM: THEY SIT BACK. FIND THE HOLE';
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
  const yb = Number.isFinite(yBot) ? yBot : TOUCH ? PCR_SW.noteY : H - BOT_BAR - 4 - 20 * hintScale() - 10, y = yb - h * k;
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
  const xp = PCR.game.goalXp * q.lv; pcrXp(xp);
  pcrTrust(pcrPos().tw.goal || 0); pcr.coins++;
  goalToast = { text: goalLabel(q), cr: 1, xp, t0: performance.now() };
}
function pcrGameDone(blue, red) {   // seasonGameDone in a Career: your pay, the trainer's games, the sit / start grade; trust and the depth battle from the result when you played
  const P = PCR.week; pcr.coins += pcrPay();   // (his deal's weekly pay)
  const G = pcr.g; pcr.g = null; { const m = pcrMe(); if (m) delete m.pcrChk; }   // (the game is over: its state goes, or a drill / the playoffs would read a stale game day)
  const me = pcrMe(), s0 = !!me && pcrStarts(me); if (me && !isOut(me) && !pcrHoldOut()) { const xp = MARKET.avgXP * (G && !G.out ? UPG.flat : UPG.bench), tr = pcrBuyOn('trainer'); upgGain(me, xp * (tr ? P.trainerK : 1)); if (tr) PCR_BUY_NOTE.push(['TRAINER', `+${Math.round(xp * (P.trainerK - 1))} XP`]); }   // (a game's XP, the way upgradeGame pays a starter / a man on the bench)
  pcrBuyUse('trainer'); pcrBuyUse('shot');
  { const f = PCR_BUY_BY.food; if (me && pcrBuyOn('food') && (me.cond ?? 100) < f.floor) { me.cond = f.floor; PCR_BUY_NOTE.push([f.tag, `CONDITION KEPT AT ${f.floor}`]); } }
  pcrBuyPrune();
  pcrTdWeek(); pcrReqWeek(); pcrLevWeek(blue, red, G); pcrPtGame(G);
  pcrSsGrade(); pcrRehabWeek(); pcrTradeRoll(); pcrRivalGame(blue, red);
  pcrGameMarks(me, blue, red, G);
  pcrStickGame(G, blue, red, false);
  pcrResNote(G);
  if (!G || G.out) { pcrLastG(me, blue, red, G, s0); return; }
  { const L = me && (PST[me.name] || { games: [] }).games.slice(-1)[0], gl = pcr.goals && pcr.goals.list || []; for (const q of gl) if (q.id === 'wrNoDrop' && !q.done && L && L.rc > 0 && !L.dr) { q.p = 1; goalDone(q); } }   // (NO DROPS: a game with catches and none dropped)
  { const gl = pcr.goals && pcr.goals.list || []; pcr.gs = gl.length && gl.every(q => q.done) ? (pcr.gs || 0) + 1 : 0; if (pcr.gs >= PCR.ink.streak) { pcr.gs = 0; pcrInk('awr', 'ALL GOALS FIVE GAMES RUNNING'); } }
  const W = pcrPos().tw; pcrTrust(blue > red ? W.win || 0 : blue < red ? W.loss || 0 : 0);
  pcrGrEnd(G, me);
  pcrDepth(P.depPlay * (blue > red ? 1 : -0.5) + P.depTrust * (pcr.trust - 50));
  pcrTrustDepth(); pcrResNote(G);
  pcrLastG(me, blue, red, G, s0);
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
// a QB Career's drill: he is only the QB; once the ball is out of his hands the computer runs the catch (aiRun), his keys go to dkeys
const pcrQbDrill = () => !!PDR && PDR.pcr && !!pcr && pcr.pos === 'QB' && !results && !LG_SAND;
function pcrQbDrillTick(dt) {   // (06 update)
  if (!ai) ai = { t: 0, wait: 99, snapped: true, throwAt: 0, truckUntil: 0 };   // (no random wait: nothing here snaps)
  for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false;
  if (state === 'run' && runner && runner !== qb) aiRun(dt);
  const w = pcrWatch(); if (w && !PDR.qbW) pcrKeysToD(); PDR.qbW = w;
  heldSync();
}
const PCR_REP_ROUTES = ['skinnyPost', 'slant', 'curl', 'hitch', 'out', 'comeback', 'post', 'corner', 'dig', 'speedOut'];   // (a WR's drill / reps: the 1v1 route, rolled each rep; TUT_ROUTES.fade is in the pool too)
const pcrRepRoute = () => { const i = Math.floor(Math.random() * (PCR_REP_ROUTES.length + 1)); return i < PCR_REP_ROUTES.length ? ROUTES[PCR_REP_ROUTES[i]] : TUT_ROUTES.fade; };
const pcrWG = () => pcrWrDrill() ? PDR.pcrG : pcr.g;   // (game day's state, or the drill's own: CALL FOR IT has no limit in a drill)
function pcrDrillCast(P, c) {   // (pracDrillNext, a drill's first rep) a WR Career's receiver drill: he is the hero receiver, the computer QB throws
  if (P.drills[P.di] && P.drills[P.di].self) { P.pcrG = null; return; }   // (a combine field event steps its man itself)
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
  pcrRrTick();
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
// pcrWrSteer = one steered step toward world direction (ax, ay) at his own top (x topK, never past cap: the defense's hands, wrCapTop) with the route code's
// own acceleration (relStep's off the line, CUT_REACCEL after a cut, SELL.burst on a double move's go). The first steered step starts from the velocity he
// really had (the route code moves him through r.speed and never writes svx / svy)
function pcrWrSteer(r, dt, cap, ax, ay, topK) {
  if (PCR_WR_ST !== r) { r.svx = r.vx || 0; r.svy = r.vy || 0; }
  const rel = clock < PCR.wr.relS && (state === 'drop' || state === 'pocket');
  const a = WR_ACCEL * accelK(r) * (rel ? PCR.wr.relAcc * (r.jammer ? 1 : REL.freeAccel) : 1) * (clock < (r.cutUntil || 0) ? CUT_REACCEL.accel : 1) * (clock < (r.burstUntil || 0) ? SELL.burst * Math.min(1.3, sellK(r)) : 1);
  const top = Math.min(effTop(r, r.topBase || WR_TOP) * (topK || 1), cap == null ? Infinity : cap);
  PCR_NOREV = state === 'flight' ? null : r;   // (no slow REVERSE turnaround before the catch: a stop is his own cut, pcrRrCut)
  try { steer(r, r.x + ax * PCR.wr.steerAim * YD, r.y + ay * PCR.wr.steerAim * YD, top, a, dt); } finally { PCR_NOREV = null; }   // (steer's steerTop applies runFade once)
  r.speed = Math.hypot(r.svx, r.svy); PCR_WR_ST = r;
  return true;
}
let PCR_WR_ST = null, PCR_NOREV = null;   // (the man steered last step: let go, he picks his route up from where he is; the man steer's REVERSE skips this step)
function pcrWrResume(r) {   // (updateReceiver, the first step after the keys let go) no turning back: the route's legs behind him are passed, the release is over, he keeps the speed he carries
  if (PCR_WR_ST !== r) return; PCR_WR_ST = null;
  if (!r.path) return;
  if (!PRR.fol) while (r.leg < r.path.length && (r.path[r.leg][0] < r.x - 0.5 * YL || Math.hypot(r.path[r.leg][0] - r.x, r.path[r.leg][1] - r.y) < 1.5 * YD)) r.leg++;   // (fol: E alone already put him on the route's next leg)
  if (r.rel) r.rel.done = true;
  r.speed = Math.hypot(r.svx || 0, r.svy || 0);
}

// --- player career: route running
// WASD = where he goes, E = how (technique), the stiff-arm key = his hands. Read for your Career receiver only (PRR.r), every step, from the held direction
// (defDir: keys or the stick) and the presses pcrWrKey notes; everything they start is the route code's own: relStep's releases (REL_MOVES), routeCut's
// breaks, topFake / topStutter, dblCheck / dblGo, the RIP odds, flagCall. Directions are tokens relative to him: 0 downfield, 1 down-inside, 2 inside,
// 3 back-inside, 4 back, 5 back-outside, 6 outside, 7 down-outside. A future RB Career reads the same tokens with its own release table.
const PRR = { r: null, pid: -1, tok: -1, tk: [-1, -1, -1, -1], tn: 0, eT: -9, eNew: false, eUsed: -9, eAl: -1, stT: -1, uRel: false, ph: 0, phT: 0, phX: 0, phY: 0, phDx: 0, phDy: 0,
  phCos: 1, phSq: 0, phLate: false, phV: 0, cutTok: -1, cutT: -9, cutN: 0, fol: false, folTok: -1, pend: -1, pendT: -9, pendX: 0, pendY: 0, pendA: 0,
  qh: false, qT: -9, qDone: false, qCd: -9, hfT: -9, hfAt: -9, hfWas: false, pushed: false, pushD: null, pushK: 1, shoved: false, jamFx: false, pushY: 0, segD: 0, segX: 1, segY: 0, lastRel: '', qTok: -1, qX: 0, qY: 0, lDx: 1, lDy: 0, dnT: -9 };
const pcrRrMe = r => r === PRR.r && PRR.pid === runPid && pcrWrAny();   // (05: the route code leaves this man's rip to his E)
function pcrRrTick() { const r = pcrWrAny() ? pcrMineR() : null; PRR.r = r; if (r && PRR.pid !== runPid) pcrRrNew(); }   // (pcrWrTick / pcrWrDrillTick, before the players move)
function pcrRrNew() {   // a new play: the buffer and every phase start over
  const P = PRR; P.pid = runPid; P.tok = -1; P.tn = 0; P.eT = -9; P.eNew = false; P.eUsed = -9; P.eAl = -1; P.stT = -1; P.uRel = false; P.ph = 0; P.cutTok = -1; P.cutT = -9; P.cutN = 0;
  P.fol = false; P.folTok = -1; P.pend = -1; P.qh = false; P.qT = -9; P.qDone = false; P.qCd = -9; P.hfT = -9; P.hfAt = -9; P.hfWas = false; P.pushed = false; P.pushD = null; P.pushK = 1;
  P.jamFx = false; P.pushY = 0; P.lastRel = ''; P.qTok = -1; P.dnT = -9;
  for (let i = 0; i < 4; i++) P.tk[i] = -1;
}
function pcrRrTok(d, r) {   // world direction -> his token
  const inS = Math.sign(MID - r.y) || 1, k = Math.round(Math.atan2(d.y * inS, d.x) / (Math.PI / 4));
  return ((k % 8) + 8) % 8;
}
const pcrRrSide = t => t === 2 || t === 3 ? 1 : t === 6 || t === 5 ? -1 : 0;   // (+1 inside, -1 outside, 0 neither)
const pcrRrDiag = t => t === 1 ? 1 : t === 7 ? -1 : 0;
function pcrRrPush1(t) { const P = PRR; if (P.tn < 4) P.tk[P.tn] = t; P.tn++; }
const pcrRrWin = r => pcrPerkK(r, 'wrBreak') * PCR.wr.brkWin + PCR.wr.brkAgi * Math.max(0, (r.src.raw.agi || 9) + (r.src.raw.awr || 9) - 18);   // (the cut's E window: pcrBrkK's)
function pcrRelWin(r) {   // s after the snap E is the release: wider with agility + awareness and QUICK RELEASE
  return (PCR.wr.relWin + PCR.rr.winAgi * Math.max(0, (r.src.raw.agi || 9) + (r.src.raw.awr || 9) - 18)) * pcrPerkK(r, 'wrRelease');
}
const PCR_RR_KEY = 'KeyF', PCR_RR_HAND = 'KeyR';   // route running: F = the release / the cut (before the snap F is CALL FOR IT), R = the hands move (before the snap R is your route)
function pcrRrKey(code) {   // (pcrWrKey) a press, noted for this step's read
  const P = PRR; if (P.pid !== runPid) pcrRrNew();
  if (code === PCR_RR_KEY) { P.eT = clock; P.eNew = true; P.tn = 0; for (let i = 0; i < 4; i++) P.tk[i] = -1; if (P.tok >= 0) pcrRrPush1(P.tok); }
}
// one step of your receiver (updateReceiver, in place of the route code): true = this step moved him (steered, his own release, a cut's phase)
function pcrRrStep(r, dt, cap) {
  if (!pcrWrAny() || !PCR_LIVE.has(state) || r.src !== pcrMe()) return false;
  const P = PRR; if (P.r !== r) P.r = r; if (P.pid !== runPid) pcrRrNew();
  const G = pcrWG(), pre = state === 'drop' || state === 'pocket', d = defDir();
  pcrRrQ(r, d, pre);
  if (pcrWrHas()) return false;
  const tok = d ? pcrRrTok(d, r) : -1, fresh = tok >= 0 && tok !== P.tok; P.tok = tok;
  if (fresh && P.eT >= 0 && clock - P.eT <= PCR.rr.buf) pcrRrPush1(tok);
  if (fresh && tok === 0) P.dnT = clock;   // (a fresh downfield press: the rocker's first half)
  const jammed = pre && clock < (r.jamUntil || 0) && !!r.jammer;
  if (jammed) pcrRrJam(r, dt); else P.jamFx = false;
  const eNew = P.eNew; P.eNew = false;
  if (eNew && jammed) { pcrRrRip(r, tok); P.eUsed = P.eT; }
  // the release: E inside the window = his own release move; a direction with none = he just runs (a free release)
  const R = r.rel, inWin = pre && G.snapT != null && clock - G.snapT <= pcrRelWin(r);
  if (pre && !R && r.route && r.path && r.path.length && !r.teBlock) pickRelease(r);
  if (pre && r.rel && !jammed) {
    const Q = r.rel;
    const open = !Q.decided || !Q.press;   // (no press: nothing to roll, his move is still his until the window shuts)
    if (eNew && inWin && open && !P.uRel) { P.eUsed = P.eT; P.uRel = true; Q.user = true; Q.uw = P.eT + PCR.rr.buf; Q.i = 0; Q.t = 0; Q.done = false; pcrRrRel(r, Q, true); }
    else if (P.uRel && fresh && Q.i <= 1 && open) pcrRrRel(r, Q, false);
    if (P.uRel && clock >= Q.uw && P.lastRel !== Q.name) { P.lastRel = Q.name; popup(r, Q.m.name || Q.name.toUpperCase(), '#7fe3ff', undefined, true); }   // (the release's name once the combo is closed)
    if (P.uRel) {
      if (!Q.done) { relStep(r, dt); PCR_WR_ST = null; return true; }
      P.uRel = false;
    } else if (d && !Q.done) {   // steering into the release with no E
      if (P.stT < 0) P.stT = clock;
      if (Q.decided) Q.done = true;
      else if (clock - P.stT >= PCR.rr.eWait || !inWin) { Q.name = 'free'; Q.m = REL_MOVES.free; Q.good = REL_LOOK[Q.key].good.indexOf('free') >= 0; Q.poor = Q.press || REL_LOOK[Q.key].poor.indexOf('free') >= 0; Q.slow = false; Q.done = true; relDecide(r); }
    }
  }
  // cuts: E + a new direction = a technique cut that way; E alone = the route's next break; a direction change without E steers round as before
  if (P.ph && fresh && d && clock - P.cutT <= PCR.rr.buf) { P.qTok = tok; P.qX = d.x; P.qY = d.y; }   // (a combo's next key during the cut's chop / throttle: it plays when that ends)
  if (pre && !jammed && !P.ph) {
    const hv = Math.hypot(r.vx || 0, r.vy || 0), win = pcrRrWin(r), eOk = (P.eT >= 0 && P.eUsed !== P.eT && clock - P.eT <= win) || (P.cutTok >= 0 && clock - P.cutT <= PCR.rr.buf);   // (a combo's next key right after a technique cut needs no new E)
    if (fresh && d && hv >= PCR.rr.minV * YD) {
      const c = (d.x * r.vx + d.y * r.vy) / hv, ang = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
      if (ang >= PCR.rr.cut[0]) {
        if (eOk) { P.eUsed = P.eT; pcrRrCut(r, d.x, d.y, ang, tok, false); }
        else { P.pend = tok; P.pendT = clock; P.pendX = d.x; P.pendY = d.y; P.pendA = ang; }
      }
    }
    if (eNew && P.eUsed !== P.eT && !P.ph) {
      if (P.pend >= 0 && clock - P.pendT <= PCR.rr.late && tok === P.pend) { P.eUsed = P.eT; pcrRrCut(r, P.pendX, P.pendY, P.pendA, P.pend, true); }
      else P.eAl = clock + PCR.rr.eAlone;
    }
    if (P.eAl > 0 && clock >= P.eAl) { P.eAl = -1; if (P.eUsed !== P.eT) { P.eUsed = P.eT; pcrRrRoute(r, !!d, hv); } }
  }
  if (P.fol && (tok !== P.folTok)) P.fol = false;   // (E alone put him back on his route: it runs until the held direction changes)
  if (P.ph) return pcrRrPhase(r, dt, cap);
  if (!d || P.fol) { if (devOn()) DEV.parTick(r, false); return false; }
  // steering: a direction within PCR.rr.mag of the drawn leg runs the leg's line (8-way keys don't zig-zag the stem)
  let ax = d.x, ay = d.y;
  if (!isRunPlay && r.path && r.path.length && pcrRrSeg(r) && P.segD < PCR.rr.frYd * YD) {
    const mag = (TOUCH ? PCR.rr.magT : PCR.rr.mag) + PCR.rr.magAwr * Math.max(0, (r.src.raw.awr || 9) - 9), c = d.x * P.segX + d.y * P.segY;
    if (c > Math.cos(mag * Math.PI / 180)) { ax = P.segX; ay = P.segY; }
  }
  const armsUp = P.qh && pre && !r.jamFightOn;   // (Q held with nobody on him: arms up early, a little slower)
  pcrWrSteer(r, dt, cap, ax, ay, armsUp ? PCR.rr.q.armsK : 1);
  r.offRoute = runPid;   // (off his route for the rest of the play: route reads (rrTick) stop reading it)
  if (pcr.g && !isRunPlay && state !== 'run' && pcr.g.frP !== runPid && pcrRrOff(r)) pcr.g.frP = runPid;   // (really off his route before the ball: FREELANCER)
  if (devOn()) DEV.parTick(r, true);
  return true;
}
// his user release: the move his combo calls for (relStep plays it, relDecide scores it against the real look); first = the E press itself
function pcrRrRel(r, R, first) {
  const P = PRR, t0 = P.tn > 0 ? P.tk[0] : -1, t1 = P.tn > 1 ? P.tk[1] : -1, t2 = P.tn > 2 ? P.tk[2] : -1, inS = R.inS || (Math.sign(MID - r.y) || 1);
  const dm = R.d, contact = !!dm && (dist(r, dm) < PCR.rr.contactYd * YD || r.jamFightOn === dm);
  let blitz = false; for (let i = 0; i < back7.length; i++) if (back7[i].blitz) { blitz = true; break; }
  let name, L = R.L || 1;
  const s0 = pcrRrSide(t0), g0 = pcrRrDiag(t0);
  if (t0 < 0) {   // E alone: the release this look calls for
    const lk = REL_LOOK[R.key]; let bw = -1e9; name = lk.good[0];
    for (let i = 0; i < lk.good.length; i++) { const n = lk.good[i]; if (lk.all.indexOf(n) < 0) continue; const w = relFitPt(r, REL_MOVES[n]); if (w > bw) { bw = w; name = n; } }
  } else if (contact && s0) { name = 'swim'; L = s0; }
  else if (contact && g0) { name = 'rip'; L = g0; }
  else if (contact && t0 === 0) name = 'club';
  else if (t0 === 0) name = t1 === 4 ? 'rocker' : t1 === 0 ? 'stutter' : R.press ? 'speed' : R.key === 'off' ? 'attack' : R.key === 'zone' ? 'climb' : 'speed';
  else if (s0 || g0) {
    const a = s0 || g0, s1 = pcrRrSide(t1);
    if (s1 === -a) {
      L = s1;
      if (t2 >= 0 && pcrRrSide(t2) === a) name = 'diamond';
      else { const lev = dm ? Math.sign((dm.y - r.y) * inS) : 0; name = R.press && lev === s1 ? 'crossFace' : R.press ? 'jabGo' : 'jab'; }
    } else { name = blitz ? 'quick' : 'slip'; L = a; }
  } else name = 'stutter';
  const m = REL_MOVES[name], old = R.m, lk = REL_LOOK[R.key];
  if (!first && R.name === name && R.L === L) return;
  R.name = name; R.m = m; R.L = L;
  R.good = lk.good.indexOf(name) >= 0 || (blitz && name === 'quick');
  R.poor = lk.poor.indexOf(name) >= 0 || (blitz && (name === 'stutter' || name === 'diamond' || name === 'rocker')) || (m.type === 'free' && R.press);
  R.slow = !!m.slow && (blitz || (r.path[0][0] - r.x) / YL <= 3.5);
  if (first || !old || !old.steps[R.i] || !m.steps[R.i] || old.steps[R.i][4] !== m.steps[R.i][4]) R.t = 0;   // (the same footwork keeps going: a slip that becomes a jab keeps its step)
  if (R.i >= m.steps.length) R.i = m.steps.length - 1;
  if (name === 'attack' && dm) dm.attacked = true;
  pcrTutDid('relGo'); if (t0 >= 0 && L === -1) pcrTutDid('relSide');
}
// jammed: the press man walks him off his stem toward his leverage side (inside leverage pushes him wide, outside squeezes him in), harder off two hands
function pcrRrJam(r, dt) {
  const P = PRR, j = r.jammer, T = PCR.rr.reroute, tech = j.jtk === 'two' ? T.two : j.jtk === 'mirror' ? T.mir : T.off;
  if (!P.jamFx) { P.jamFx = true; setRelFx(r, 'reroute', Math.max(0.2, r.jamUntil - clock), Math.sign(r.y - j.y)); }
  const k = Math.max(0.5, Math.min(1.5, jamBody(r, j))) * tech, max = T.max * YD * k;
  if (!k || P.pushY >= max) return;
  const st = Math.min(max - P.pushY, T.v * YD * k * dt), sd = Math.sign(r.y - j.y) || -(Math.sign(MID - r.y) || 1);
  r.y = clampRouteY(r.y + sd * st); P.pushY += st;
}
// E while jammed: the rip odds (RIP's formula), with a bonus going away from his leverage and a cost going into it
function pcrRrRip(r, tok) {
  const j = r.jammer; if (!j || r.ripTries >= RIP.tries || clock < r.ripAt) return;
  const s = pcrRrSide(tok), g = pcrRrDiag(tok), kind = s ? 'swim' : g ? 'rip' : tok === 0 || tok < 0 ? 'club' : null;
  if (!kind) return;
  r.ripTries++; r.ripAt = clock + RIP.gap;
  const inS = Math.sign(MID - r.y) || 1, lev = Math.sign((j.y - r.y) * inS), way = s || g, K = PCR.rr.rip;
  const odds = Math.min(RIP.max, RIP.base * rm(r, 'str', 'jam') * rm(r, 'agi', 'jamEvade') / (rm(j, 'str', 'jam') * jamBody(r, j))) * (way && way === -lev ? K.with : way && way === lev ? K.into : 1);
  setRelFx(r, kind, 0.3, way * inS);
  if (Math.random() < odds) {
    r.jamUntil = clock; r.slow = Math.min(r.slow, JAM.after * RIP.slow);
    j.stickUntil = Math.min(j.stickUntil || 0, clock + RIP.stick); j.jamWon = false;
    if (kind === 'swim') r.swimLeft = DL_SWIM.anim;
    r.jamFall = null; r.jamTrip = 0;
    popup(r, REL_MOVES[kind].name, '#7fe3ff', undefined, true);
    pcrTutDid('jamOff');
  }
}
// a technique cut toward (dx, dy), ang deg off his heading: the angle picks it (speed cut / plant / stop), the buffer picks the combo; late = E just after the turn
function pcrRrCut(r, dx, dy, ang, tok, late) {
  const P = PRR, C = PCR.rr, hv = Math.hypot(r.vx || 0, r.vy || 0) || 1, hx = (r.vx || 0) / hv, hy = (r.vy || 0) / hv, inS = Math.sign(MID - r.y) || 1;
  const pt = P.cutTok, recent = pt >= 0 && clock - P.cutT <= C.buf, ps = pcrRrSide(pt), ts = pcrRrSide(tok);
  let word = ang < C.cut[1] ? 'SPEED CUT' : ang < C.cut[3] ? 'PLANT' : 'STOP', go = false;
  if (recent && ps && ts === -ps) { topFake(r, ps * inS); word = 'FAKE'; pcrTutDid('eFake'); }   // (one way, then the other: the first was a head & shoulder fake)
  else if (recent && pt === 4 && tok <= 1 || recent && pt === 4 && tok === 7) { dblCheck(r, null); go = true; word = 'STOP & GO'; }
  else if (recent && ps && (tok === 0 || pcrRrDiag(tok))) { dblCheck(r, { x: P.lDx, y: P.lDy }); go = true; word = ps > 0 ? 'IN & UP' : 'OUT & UP'; }
  else if (((recent && pt === 0) || (P.eT >= 0 && P.dnT >= P.eT - PCR.rr.late && clock - P.dnT <= C.buf)) && (tok === 4 || tok === 3 || tok === 5)) { setRelFx(r, 'rock', 0.25); dblCheck(r, { x: 1, y: 0 }); word = 'ROCKER'; }   // (E and a fresh downfield press, then back)
  if (go) pcrTutDid('eDbl');
  P.cutTok = tok; P.cutT = clock; P.cutN++; P.lDx = dx; P.lDy = dy;
  // squeezed: the man on his hip, on the side he cuts to
  let sq = 0; const cm = coverMan(r, C.squeeze.yd);
  if (cm && dist(cm, r) < C.squeeze.yd * YD && (cm.x - r.x) * dx + (cm.y - r.y) * dy > 0) sq = C.squeeze.k;
  if (late) { pcrWG().brkT = null; word = 'LATE'; }
  r.speed = hv;
  if (go) { dblGo(r); r.svx = dx * r.speed; r.svy = dy * r.speed; r.hd = Math.atan2(dy, dx); }
  else if (ang < C.cut[1]) {   // speed cut: one plant step, a small loss, it can sell
    const pk = late ? 1 : pcrBrkK(r);
    r.speed *= 1 - (1 - (r.cut || CUT_SLOW)) * C.spdLoss * pk * (sq ? 1 + sq : 1);
    if (!sq) sellCut(r);
    noteBreak(r, 'plant', true);
    r.svx = dx * r.speed; r.svy = dy * r.speed; r.hd = Math.atan2(dy, dx);
  } else {   // hard plant (chop steps first) or stop (throttle down first): pcrRrPhase runs it, routeCut finishes it
    P.ph = ang < C.cut[3] ? 1 : 2; P.phT = clock + (P.ph === 1 ? C.chopS * (r.rtChop || 1) : C.stopS); P.phX = hx; P.phY = hy; P.phDx = dx; P.phDy = dy;
    P.phCos = Math.cos(ang * Math.PI / 180); P.phSq = sq; P.phLate = late; P.phV = hv;
    if (P.ph === 2) { setRelFx(r, 'sink', C.stopS + 0.1); pcrTutDid('eStop'); }
  }
  if (!sq || go) pcrRrRan(r, dx, dy);
  popup(r, sq ? 'SQUEEZED' : word, sq ? '#ffb36b' : '#7fe3ff', undefined, true);
  pcrTutDid('eCut');
}
function pcrRrPhase(r, dt, cap) {   // a plant's chop steps / a stop's throttle along his old line, then the break (routeCut) onto the new one
  const P = PRR, top = r.topBase || WR_TOP;
  if (clock >= P.phT && P.qTok >= 0) {   // (the combo's next key: the first cut was the fake / the stop it sells; it never turns him)
    const t = P.qTok, qx = P.qX, qy = P.qY, v = Math.hypot(r.svx || 0, r.svy || 0) || 1, c = ((r.svx || 0) * qx + (r.svy || 0) * qy) / v;
    P.qTok = -1; P.ph = 0;
    pcrRrCut(r, qx, qy, Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI, t, false);
    if (!P.ph) pcrWrSteer(r, dt, cap, qx, qy, 1);
    return true;
  }
  if (clock < P.phT) {
    if (P.ph === 1) { noteBreak(r, 'chop', true); pcrWrSteer(r, dt, Math.min(cap, Math.max(CUT_ANIM.chopFloor * top, Math.hypot(r.svx || 0, r.svy || 0) - CUT_ANIM.chopDecel * dt)), P.phX, P.phY, 1); }
    else pcrWrSteer(r, dt, Math.min(cap, Math.max(PCR.rr.stopFloor * top, Math.hypot(r.svx || 0, r.svy || 0) - TOP.throttle.decel * YD * dt)), P.phX, P.phY, 1);
    return true;
  }
  const BK = oxLive() ? ROUTE_TECH.brk[P.ph === 1 ? 'square' : 'stop'] : null;
  r.chopFrom = P.phV; r.speed = Math.hypot(r.svx || 0, r.svy || 0);
  routeCut(r, P.phCos, r.x + P.phDx * YD, r.y + P.phDy * YD, BK, P.phSq);
  r.chopFrom = null;
  r.svx = P.phDx * r.speed; r.svy = P.phDy * r.speed; r.hd = Math.atan2(P.phDy, P.phDx);
  if (P.ph === 2) r.relLook = clock + TOP.look;   // (the head snaps round to the QB out of a stop)
  P.ph = 0;
  pcrWrSteer(r, dt, cap, P.phDx, P.phDy, 1);
  return true;
}
// E alone: cut onto the drawn route's next break from where he is (its direction, its ROUTE_TECH.brk), then the route runs until the keys change;
// no break left = a stutter at the top
function pcrRrRoute(r, steering, hv) {
  const P = PRR, R = r.path; if (!R || !R.length || isRunPlay) return;
  let k = r.leg; while (k < R.length - 1 && R[k][0] < r.x - 0.5 * YL) k++;
  pcrTutDid('eRoute');
  if (k >= R.length - 1) { topStutter(r); popup(r, 'STUTTER', '#7fe3ff', undefined, true); return; }
  if (!steering) return;   // (running the drawn route already: the break is the route code's, sharpened by the E (pcrBrkK))
  const ax = R[k + 1][0] - R[k][0], ay = R[k + 1][1] - R[k][1], l = Math.hypot(ax, ay) || 1, dx = ax / l, dy = ay / l;
  const c = hv > 0 ? (dx * r.vx + dy * r.vy) / hv : 1, ang = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
  if (ang >= PCR.rr.cut[0] && hv >= PCR.rr.minV * YD) pcrRrCut(r, dx, dy, ang, pcrRrTok({ x: dx, y: dy }, r), false);
  r.leg = k + 1; P.fol = true; P.folTok = P.tok;
}
function pcrRrRan(r, dx, dy) {   // a cut near the drawn first break, the drawn way = he ran his route (the grade's 'route' mark)
  const G = pcr.g, R = r.path; if (!G || !R || R.length < 2 || isRunPlay || !G.grS) return;
  const ax = R[1][0] - R[0][0], ay = R[1][1] - R[0][1], l = Math.hypot(ax, ay) || 1;
  if (Math.hypot(r.x - R[0][0], r.y - R[0][1]) <= PCR.gr.routeYd * YD * 1.5 && (ax * dx + ay * dy) / l > 0.7) G.grRd = 0;
}
// the nearest leg of his drawn route (from the snap spot): PRR.segD = how far off it he is, segX / segY = its direction; false = no route
function pcrRrSeg(r) {
  const P = PRR, R = r.path, G = pcrWG(); let x0 = G && G.grX != null ? G.grX : G && G.sx != null ? G.sx : r.x, y0 = G && G.grY != null ? G.grY : G && G.sy != null ? G.sy : r.y, best = 1e9;
  for (let i = 0; i < R.length; i++) {
    const x1 = R[i][0], y1 = R[i][1], vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((r.x - x0) * vx + (r.y - y0) * vy) / L2)) : 0, q = Math.hypot(r.x - (x0 + vx * t), r.y - (y0 + vy * t));
    if (q < best && L2 > 0) { best = q; const l = Math.sqrt(L2); P.segX = vx / l; P.segY = vy / l; }
    x0 = x1; y0 = y1;
  }
  P.segD = best; return best < 1e9;
}
function pcrRrOff(r) {   // FREELANCER: far off every leg of the drawn route, or the grade's own miss (the first point never reached in time: pcrGrPlay's routeBad)
  const G = pcr.g, R = PCR.gr; if (!r.path || !r.path.length || !G || !G.grS) return false;
  if (pcrRrSeg(r) && PRR.segD > PCR.rr.frYd * YD) return true;
  const need = Math.hypot(G.grX - r.path[0][0], G.grY - r.path[0][1]) / YD / R.routeV + R.routeSlack;
  return clock - G.grT0 >= need && G.grRd > R.routeBad * YD;
}
// the stiff-arm key before he has the ball: a swat at the hand on him (before the throw), a push-off (the ball in the air to him: tap = forearm, hold = full extension)
const pcrQCode = () => PCR_RR_HAND;
let PCR_Q = '';
function pcrRrQ(r, d, pre) {
  const P = PRR, qc = PCR_Q || (PCR_Q = pcrQCode()), qh = !!(pcrWrHas() ? keys[qc] : dkeys[qc]), on = pre ? pcrRrHand(r) : null;
  if (on && !P.hfWas) P.hfAt = clock; P.hfWas = !!on;
  if (qh && !P.qh) { P.qT = clock; P.qDone = false; if (pre && on && !(clock < (r.jamUntil || 0)) && clock >= P.qCd) pcrRrSwat(r, on); }
  if (state === 'flight' && tgt === r && !P.pushed && P.qT > -9) {
    if (qh && clock - P.qT >= PCR.rr.q.holdS) pcrRrPush(r, true);
    else if (!qh && P.qh && !P.qDone && clock - P.qT < PCR.rr.q.holdS) pcrRrPush(r, false);
  }
  P.qh = qh;
}
function pcrRrHand(r) {   // the defender with a hand on him (a hand fight, a delay's hand on his hip), or null
  if (r.jamFightOn) return r.jamFightOn;
  for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.man === r && clock < (d.stickUntil || 0) && dist(d, r) < 1.7 * YD) return d; }
  return null;
}
function pcrRrSwat(r, d) {   // his strength + agility against the man's strength + coverage, a timing bonus when the hand has just landed
  const Q = PCR.rr.q, P = PRR; P.qCd = clock + Q.cd;
  const odds = Q.base + Q.per * ((zpt(r, 'str') + zpt(r, 'agi')) - (zpt(d, 'str') + zpt(d, 'cov'))) / 2 + (clock - P.hfAt <= Q.win ? Q.timed : 0);
  if (Math.random() < odds) {
    d.stickUntil = clock; P.hfT = clock + Q.free; setRelFx(r, 'swat', 0.3);
    const v = Math.hypot(r.svx || 0, r.svy || 0); if (v > 0) { const k = (v + Q.burst * YD) / v; r.svx *= k; r.svy *= k; } r.speed += Q.burst * YD;
    popup(r, 'HANDS OFF', '#7fe3ff', undefined, true); pcrTutDid('qHand');
  } else setRelFx(r, 'swatLost', 0.35);
}
function pcrRrPush(r, big) {   // the push-off, timed to the catch point
  const P = PRR, rem = (1 - ball.p) * ball.T; P.pushed = true; P.qDone = true;
  let d = null, bd = PCR.rr.pop.reach * YD;
  for (let i = 0; i < back7.length; i++) { const o = back7[i]; if (o.action) continue; const q = dist(o, r); if (q < bd) { bd = q; d = o; } }
  if (!d) { setRelFx(r, big ? 'push' : 'pop', 0.35); return; }
  if (rem > PCR.rr.full.early) big = true;   // (contact with the ball still far away: the shove that gets flagged)
  const C = big ? PCR.rr.full : PCR.rr.pop, side = Math.sign(d.y - r.y);
  setRelFx(r, big ? 'push' : 'pop', 0.35, side);
  if (!big && zpt(d, 'str') + zpt(d, 'cov') - 2 * zpt(r, 'str') > PCR.rr.pop.ride) { popup(d, 'RODE IT', '#ffb36b', undefined, true); return; }   // (a strong, sharp man rides through the forearm)
  const g = dist(d, r) || 1, ux = (d.x - r.x) / g, uy = (d.y - r.y) / g, sep = C.yd * rm(r, 'str', 0.1) * (rem <= PCR.rr.q.pushWin ? 1 : 0.7);
  d.biteUntil = clock + C.t; d.biteV = { x: ux * sep * YD / C.t, y: uy * sep * YD / C.t };
  if (big) { reelQuiet = true; try { if (Math.random() < C.floor) startReel(d, 'jukeAnkles', r); else routeStumble(d, r); } finally { reelQuiet = false; } }
  P.pushD = d; P.pushK = C.contest; r.speed *= C.cost; r.svx = (r.svx || 0) * C.cost; r.svy = (r.svy || 0) * C.cost;
  const flag = opiPush(r, d, big);
  if (flag) { P.shoved = true; pcrGrMark('opi'); } else pcrGrMark('push');
  pcrTutDid('qPush');
}
function pcrPushK(d) { return d && d === PRR.pushD && PRR.pid === runPid ? PRR.pushK : 1; }   // (bpMul: the pushed man's contest)
function pcrBlockOn(b) {   // (the block lesson) a defender has him in his blockers: a real block
  for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.blockers && d.blockers.indexOf(b) >= 0) return true; }
  for (let i = 0; i < dl.length; i++) { const d = dl[i]; if (d.blockers && d.blockers.indexOf(b) >= 0) return true; }
  return false;
}
// (updateBlocker) steered while blocking: a man locked on his block stays on it; otherwise he moves where you steer and the defender he runs into
// becomes his man (b.assign), so the game's own block code (blockersOn, the defender's side) makes the block
function pcrSteerBlock(b, dt) {
  if (!pcrWrAny() || !PCR_LIVE.has(state) || b.src !== pcrMe() || pcrWrHas()) return false;
  const d = defDir(); if (!d) return false;
  let ax = d.x, ay = d.y; const t = pcrBlockTgt(b), M = PCR.blk;
  if (t) {   // (a light magnet: held roughly at his man, the steer bends toward him, more in the last few yards; held away = no pull)
    const dx = t.x - b.x, dy = t.y - b.y, l = Math.hypot(dx, dy) / YD;
    if (l > 0.3) { const ux = dx / (l * YD), uy = dy / (l * YD), dl0 = Math.hypot(ax, ay) || 1, c = (ax * ux + ay * uy) / dl0;
      if (c > Math.cos(M.ang * Math.PI / 180)) { const k = l < M.near ? M.magNear : M.mag; ax = ax / dl0 * (1 - k) + ux * k; ay = ay / dl0 * (1 - k) + uy * k; const n = Math.hypot(ax, ay) || 1; ax /= n; ay /= n; } }
  }
  pcrWrSteer(b, dt, Infinity, ax, ay, 1); b.offRoute = runPid;
  if (pcr.g && !isRunPlay && state !== 'run') pcr.g.frP = runPid;   // (off his job before the ball: FREELANCER)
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
const pcrIsMe = (p, you) => !!p && !!you && p.src === you;   // (this body is your Career player, game or drill)
function pcrRingDraw(carrierNow) {   // (08 draw, world space) the yellow ring is always on your Career player: before the snap (a receiver: the QB's PASS circle is his) and every live state; a receiver's route stays drawn through the live play
  if ((rec && rec.replaying) || (ONL.on)) return;
  const pre = state === 'pre', live = PCR_LIVE.has(state) || state === 'kickoff' || state === 'punt';
  if (!(pre || live) || (pre && (fourthPending || patMode === 'choose' || pcr.pos === 'QB'))) return;
  const r = pcrMineR();
  const you = pcrMe();   // (games and drills: pcrMineP is false in a drill, which left the ring off his reps)
  const me = pcrIsMe(qb, you) ? qb : r || (pcrIsMe(runner, you) ? runner : null) || (pcrIsMe(carrierNow, you) ? carrierNow : null) || (kickoffPlay && pcrIsMe(rb, you) ? rb : null);   // (a kick return: the returner is you before the catch too)
  if (!me) return;
  const c = PCR.game.hl;
  if (!pre && PCR_LIVE.has(state) && !pcrWrHas()) { if (me === r && (isRunPlay || pcrArtLive() || pcrBlocking(r))) pcrBlockLive(r);   /* (a called run before the hand-off is a run too: never a flash of his pass route) */ else if (me === qb && pcrRunCall() && state === 'run' && runner !== qb) pcrBlockLive(qb); else if (me === r) { const G = pcrWG(); drawRoute(me, c, G.sx, G.sy); } }   // (blocking: a live line to the man he should block now; else his route as it was at the snap)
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
  if (PCR_RRQ.open && state === 'pre' && ai && !ai.snapped) ai.wait = ai.t + 99;   // (the route moves card is open: the snap waits)
  aiOffense(dt);   // (the computer QB: the call, the snap, the reads, the hand-off and the back)
  pcrRrTick();
  if (PCR_TUT.live) pcrTutTick(dt);
  if (pcrWrHas()) { for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false; heldSync(); }   // (yours to run: the computer lets go)
  if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(G.on); pcrCallDone(); }
  const w = pcrWrWatch(); if (w && !G.watch) pcrKeysToD(); else if (!w && G.watch && pcrWrHas()) pcrKeysToK(); G.watch = w;
}
function pcrWrKey(code) {   // F / R / SPACE (keyboard, or the touch taps through tkey); true = taken
  if (!pcrWrAny() || (rec && rec.replaying) || paused) return false;
  const G = pcrWG(), t = pcrTier();
  if (code === 'KeyF' && state === 'pre') { pcrCallFor(); return true; }
  if (code === 'Space' && state === 'pre') { pcrReady(); return true; }
  if (code === 'KeyR' && state === 'pre') { const r = pcrMineR(); const tl = pcrTutCur() && pcrTutCur().id === 'reroute'; if (r && (t.route || tl) && !G.routeDone) { G.routeDone = runPid; hotRoute(r); pcrTutDid('reroute'); } return true; }
  if (code === PCR_RR_KEY && G.snapT != null && (state === 'drop' || state === 'pocket')) {
    const r = pcrMineR();
    if (G.relT == null && r && clock - G.snapT <= pcrRelWin(r)) G.relT = clock - G.snapT; else G.brkT = clock;
    pcrRrKey(code);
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
function pcrCallFor() {   // CALL FOR IT: never refused. Full-weight calls a game = the coach tier's share + the QB trust level's, any past them a smaller one; the top tier's once-a-drive ask is a sure look with a HOT QB
  const G = pcrWG(), t = pcrTier(); if (G.cf === runPid) return;
  { const r = pcrMineR(); G.cfSep = state === 'pre' || !r ? -1 : pcrGrSep(r); }   // (how open he is at the call; called before the snap = read at the throw)
  G.cfT0 = clock;   // (the green hand's grow-in: drawOpenWave)
  if (G.free) { G.cf = runPid; G.cfSure = false; G.cfLow = false; return; }   // (a drill: always the full weight)
  G.cfN = G.cfN || 0;
  const sure = t.target && pcrPtMineLv() >= 3 && G.sureDrive !== G.drives, tl = pcrTutDid('callfor');   // (GET ME THE BALL: the coach's tier and a HOT QB)
  if (sure) G.sureDrive = G.drives; else G.cfN++;
  G.cf = runPid; G.cfSure = sure; G.cfLow = !sure && !tl && G.cfN > (t.callFor || 0) + (pcrPtLive() ? PCR.pt.cfLv[pcrPtMineLv()] : 0);
}
// (drawOpenWave) the receiver whose CALL FOR IT is up: your Career WR, from the call until the ball is thrown; null otherwise
const pcrCfWave = () => typeof pcr !== 'undefined' && pcr && pcr.pos === 'WR' && (pcrGameOn() || pcrWrDrill()) && !(rec && rec.replaying) && pcrCfOpen() && pcrWG().cf === runPid ? pcrMineR() : null;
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
// (aiTarget: the CPU QB's trust in each receiver, centred, + your CALL FOR IT; 0 for everyone outside a Career receiver's game)
function pcrTgtK(r) {
  if (!pcrWrAny()) return 0;
  const k = pcrPtPart(r), G = pcrWG(); if (r.src !== pcrMe() || G.cf !== runPid) return k;
  return k + (G.cfSure ? PCR.wr.sureW : G.cfLow ? PCR.wr.callLowW : PCR.wr.callW) * (pcrPtMineLv() === 0 ? 0.5 : 1);   // (COLD: a small CALL FOR IT weight)
}
function pcrChemK(P) {   // (throwBall's spray: your REPS with the man it is thrown to)
  if (!pcrOn() || !pcr.chem || pcr.pos !== 'QB' || !P || P.src !== pcrMe() || !tgt || !tgt.src) return 1;
  return 1 - PCR.chem.spray * pcrPtGet(tgt.src.name, tgt.src) / 100;
}
// (relDecide: your timed release; 0 = no press, never pressed, or not you)
function pcrRelK(r) {
  if (!pcrWrAny() || r.src !== pcrMe()) return 0;
  const t = pcrWG().relT; if (t == null) return 0;
  return t <= pcrRelWin(r) ? PCR.wr.relK * pcrPerkK(r, 'wrRelease') : -PCR.wr.relK / 2;
}
// (runRoute at a cut: x the speed it loses; E pressed inside the window just before it = a sharper cut)
function pcrBrkK(r) {
  if (!pcrWrAny() || r.src !== pcrMe() || pcrWG().brkT == null) return 1;
  const win = pcrPerkK(r, 'wrBreak') * PCR.wr.brkWin + PCR.wr.brkAgi * Math.max(0, (r.src.raw.agi || 9) + (r.src.raw.awr || 9) - 18), d = clock - pcrWG().brkT;
  pcrWG().brkT = null;
  return d >= 0 && d <= win ? PCR.wr.brkK : 1;
}
const pcrRetLive = () => pcrWrOn() && !!pcrMe() && kickReturner(season.team) === pcrMe();   // (a kick to your team: you return it live when you are the returner the kick unit sends back, tagged or the fastest; kickReturner skips a hurt man)
// touch, on the half away from the joystick, decided on the release (every end path clears the press): a TAP (under SWIPE.min px and tapMs ms)
// before the snap = READY (his own circle = his route, the ? card first), after it = CALL FOR IT; a SWIPE after the snap = E with the stroke's
// direction(s) as tokens relative to him (corners = a combo: back then forward = rocker, side then the other = fake), one along the drawn break = E
// alone. A press that rests without moving does nothing. Q stays a button (tkey's stiff-arm key, held while the finger is down). A mouse keeps the old taps.
// noteY = the bottom of the call note on touch; corner = cos of the turn that starts a new leg, legs = most legs read, brk = cos of along the break
let pcrTap = null, pcrQTap = null;
const PCR_SW = { tapMs: 300, legs: 3, corner: 0.5, brk: 0.82, noteY: 468, pts: 64 };
const PCR_Q_BTN = { x: 1164, y: 500, w: 96, h: 84 };
const pcrQBtnOn = () => TOUCH && pcrWrAny() && (state === 'drop' || state === 'pocket' || (state === 'flight' && pcrWrHas()));
function pcrWrDown(e, p) {
  if (!pcrWrAny() || (rec && rec.replaying) || paused) return false;
  if (pcrQBtnOn() && pcrQTap == null && inBtn(p, PCR_Q_BTN)) { pcrQTap = e.pointerId; tkey(pcrQCode(), true); return true; }
  if (pcrWrHas()) return false;
  if (TOUCH) {   // (the joystick's half is the stick's; the ? card and his own circle before the snap are taken wherever they are)
    const r = pcrMineR(), mine = state === 'pre' && (PCR_RRQ.open || inBtn(p, PCR_RRQ.btn) || (!!r && inCircle(p, r)));
    if (!mine && touchHalf(e) === stickSide()) return false;
    pcrTap = { id: e.pointerId, p, t: performance.now(), pts: [p] }; return true;
  }
  pcrTap = { id: e.pointerId, p }; return true;
}
canvas.addEventListener('pointermove', e => { const T = pcrTap; if (T && T.pts && T.id === e.pointerId && T.pts.length < PCR_SW.pts) T.pts.push(pointerPos(e)); });
function pcrQUp() { if (pcrQTap == null) return; pcrQTap = null; tkey(pcrQCode(), false); }
function pcrWrUp(e) {
  if (pcrQTap != null && e.pointerId === pcrQTap) { pcrQUp(); return; }
  const T = pcrTap; if (!T || T.id !== e.pointerId) return; pcrTap = null;
  if (!pcrWrAny()) return;
  if (state === 'pre' && pcrRrqClick(T.p)) return;   // (the route moves card first: it sits over the field)
  if (!T.pts) {   // (a mouse: before the snap your circle = your route, after it a click = E)
    if (state === 'pre') { if (pcrTier().route) { const r = pcrMineR(); if (r && inCircle(T.p, r)) pcrWrKey('KeyR'); } }
    else pcrWrKey(PCR_RR_KEY);
    return;
  }
  if (paused || (rec && rec.replaying)) return;
  const q = pointerPos(e), far = Math.hypot(q.x - T.p.x, q.y - T.p.y) >= SWIPE.min;
  if (!far) {   // a tap
    if (performance.now() - T.t > PCR_SW.tapMs) return;
    if (state === 'pre') { const r = pcrMineR(); if (r && pcrTier().route && inCircle(T.p, r)) pcrWrKey('KeyR'); else pcrWrKey('Space'); }
    else if (pcrCfOpen()) pcrCallFor();
    return;
  }
  if (T.pts.length < PCR_SW.pts) T.pts.push(q);
  if (pcrWG().snapT != null && (state === 'drop' || state === 'pocket')) pcrWrSwipe(T.pts);
}
// a swipe's legs (corners where it turns past PCR_SW.corner): into PCR_SWL as screen x0 y0 x1 y1 a leg; returns how many
const PCR_SWL = new Float64Array(4 * 3);
function pcrSwLegs(pts) {
  const Z = SWIPE.min * SWIPE.zig; let n = 0, sx = pts[0].x, sy = pts[0].y, ux = 0, uy = 0, fx = sx, fy = sy, best = 0;
  const put = (x1, y1) => { if (n < PCR_SW.legs) { const o = 4 * n++; PCR_SWL[o] = sx; PCR_SWL[o + 1] = sy; PCR_SWL[o + 2] = x1; PCR_SWL[o + 3] = y1; } };
  for (let i = 1; i < pts.length; i++) {
    const q = pts[i], dx = q.x - sx, dy = q.y - sy, l = Math.hypot(dx, dy);
    if (!ux && !uy) { if (l >= Z) { ux = dx / l; uy = dy / l; fx = q.x; fy = q.y; best = l; } continue; }
    const a = dx * ux + dy * uy; if (a > best) { best = a; fx = q.x; fy = q.y; }
    const bx = q.x - fx, by = q.y - fy, bl = Math.hypot(bx, by);
    if (bl >= Z && (bx * ux + by * uy) / bl < PCR_SW.corner) { put(fx, fy); sx = fx; sy = fy; ux = bx / bl; uy = by / bl; fx = q.x; fy = q.y; best = bl; }
  }
  if (ux || uy) put(fx, fy);   // (the last leg ends where it reached furthest)
  return n;
}
function pcrWrSwipe(pts) {   // E + the stroke's tokens (one leg along the drawn break = E alone: cut how the route cuts)
  const r = pcrMineR(), n = r ? pcrSwLegs(pts) : 0; if (!n) return;
  const P = PRR; let brk = false;
  pcrWrKey(PCR_RR_KEY);
  P.tn = 0; for (let i = 0; i < 4; i++) P.tk[i] = -1;
  for (let i = 0; i < n; i++) {
    const o = 4 * i, a = screenToWorld({ x: PCR_SWL[o], y: PCR_SWL[o + 1] }), b = screenToWorld({ x: PCR_SWL[o + 2], y: PCR_SWL[o + 3] }), d = { x: b.x - a.x, y: b.y - a.y };
    if (n === 1 && r.path && r.path.length > 1) {
      const L = r.path, j = Math.min(Math.max(1, (r.leg || 0) + 1), L.length - 1), vx = L[j][0] - L[j - 1][0], vy = L[j][1] - L[j - 1][1], vl = Math.hypot(vx, vy), dl = Math.hypot(d.x, d.y);
      brk = vl > 0 && dl > 0 && (vx * d.x + vy * d.y) / (vl * dl) >= PCR_SW.brk;
    }
    if (!brk) pcrRrPush1(pcrRrTok(d, r));
  }
}
const pcrWrCancel = e => { if (pcrTap && pcrTap.id === e.pointerId) pcrTap = null; if (pcrQTap != null && e.pointerId === pcrQTap) pcrQUp(); };
canvas.addEventListener('pointerup', pcrWrUp);
canvas.addEventListener('pointercancel', pcrWrCancel);
canvas.addEventListener('lostpointercapture', pcrWrCancel);
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => { if (pcrQTap != null && !(e.touches && e.touches.length)) pcrQUp(); }, true);   // (phones lose pointerups)
window.addEventListener('blur', pcrQUp);
// the route moves card: a "?" before the snap opens every combo as key pictures, one caption line, the long text behind MORE. Open = the snap waits
// (pcrWrTick); a click closes it (MORE flips it). Keys: E, Q, d = downfield, b = back, s = a side, o = the other side (arrows drawn the way his field runs)
const PCR_RRQ = { open: false, more: false, btn: { x: 1216, y: 430, w: 44, h: 44 }, card: { x: 250, y: 120, w: 780, h: 470 }, moreB: { x: 900, y: 538, w: 110, h: 38 } };
const PCR_RRQ_ROWS = [
  ['OFF THE LINE', null], ['Ed', 'Burst past him'], ['Es', 'Slip by'], ['Eso', 'Jab, cut away'], ['Esos', 'Diamond'], ['Edb', 'Rocker'], ['E', 'What the look wants'],
  ['ON THE ROUTE', null], ['Es', 'Sharp cut'], ['Eb', 'Stop'], ['Eso', 'Fake, cut back'], ['Ebd', 'Stop and go'], ['Esd', 'Out and up'], ['E', 'Your route\'s break'],
  ['HANDS', null], ['Es', 'Jammed: swim off'], ['Q', 'Swat a hand off'], ['Q', 'Ball up: tap, bump'], ['QQ', 'Hold: shove, flagged'],
];
const pcrRrqOn = () => pcrWrAny() && state === 'pre' && !paused && !(rec && rec.replaying);
function pcrRrqKey(ch, x, y) {   // one key picture
  const s = 30;
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y - s / 2, s, s, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2a2a';
  if (ch === 'E' || ch === 'Q') { ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch === 'E' ? 'F' : 'R', x + s / 2, y + 1); return; }   // (E / Q = the move / hands tokens: keys F / R)
  const a = ch === 'd' ? (MIRROR > 0 ? 0 : Math.PI) : ch === 'b' ? (MIRROR > 0 ? Math.PI : 0) : ch === 's' ? -Math.PI / 2 : Math.PI / 2;
  ctx.save(); ctx.translate(x + s / 2, y); ctx.rotate(a); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(2, -6); ctx.lineTo(8, 0); ctx.lineTo(2, 6); ctx.stroke(); ctx.restore();
}
function pcrRrqStroke(k, x, y) {   // (touch) a row's swipe: E's directions as one stroke with corners (d downfield, b back, s a side, o the other), E alone = along the route's bend
  ctx.save(); ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let px = x + 8, py = y, ax = 1, ay = 0; const seg = Math.min(22, 60 / Math.max(1, k.length - 1));
  ctx.beginPath(); ctx.moveTo(px, py);
  if (k.length === 1) { ctx.lineTo(px + 22, py); px += 22; ctx.lineTo(px, py - 14); py -= 14; ax = 0; ay = -1; }   // (along the break: the route's bend)
  for (let j = 1; j < k.length; j++) {
    const c = k[j]; ax = c === 'd' ? (MIRROR > 0 ? 1 : -1) : c === 'b' ? (MIRROR > 0 ? -1 : 1) : 0; ay = c === 's' ? -1 : c === 'o' ? 1 : 0;
    px += ax * seg; py += ay * seg * 0.6; ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - ax * 7 - ay * 6, py - ay * 7 + ax * 6); ctx.moveTo(px, py); ctx.lineTo(px - ax * 7 + ay * 6, py - ay * 7 - ax * 6); ctx.stroke();
  ctx.restore();
}
function pcrRrqDraw() {   // (pcrWrCardDraw)
  const Q = PCR_RRQ;
  if (!pcrRrqOn()) { Q.open = false; return; }
  menuBtn(Q.btn, '?', IN_GAME_PAPER.white, 26);
  if (!Q.open) return;
  const d0 = ctxDepth, C = Q.card;
  try {
    paperCard(C, IN_GAME_PAPER.white, () => {
      ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `bold 30px ${CAR_HAND}`; ctx.fillText('ROUTE MOVES', C.x + C.w / 2, C.y + 34);
      ctx.font = `20px ${CAR_HAND}`; ctx.fillText(TOUCH ? 'A swipe picks your move. R fights hands.' : 'E and a way picks your move. Q fights hands.', C.x + C.w / 2, C.y + 70);
      if (Q.more) {
        const L = wrapLines(KEYBINDS.find(k => k[0] === 'E + direction (career)')[1] + ' ' + KEYBINDS.find(k => k[0] === 'Q (career)')[1], 64);
        ctx.font = '16px monospace'; ctx.textAlign = 'left';
        for (let i = 0; i < L.length && i < 15; i++) ctx.fillText(L[i], C.x + 40, C.y + 110 + i * 24);
      } else {
        const R = PCR_RRQ_ROWS, per = 7;
        for (let i = 0; i < R.length; i++) {
          const col = i < per ? 0 : i < 2 * per ? 1 : 2, row = i - col * per, x = C.x + 30 + col * 252, y = C.y + 112 + row * 46, [k, t] = R[i];
          if (t == null) { ctx.font = `bold 18px ${CAR_HAND}`; ctx.textAlign = 'left'; ctx.fillStyle = '#c0453a'; ctx.fillText(k, x, y); continue; }
          if (TOUCH && k[0] === 'E') pcrRrqStroke(k, x, y); else for (let j = 0; j < k.length; j++) pcrRrqKey(k[j], x + j * 34, y);   // (touch: the swipe, not the keys)
          ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'left'; const mw = 240 - k.length * 34 - 8; let fs = 16; ctx.font = `${fs}px ${CAR_HAND}`; while (fs > 10 && ctx.measureText(t).width > mw) { fs--; ctx.font = `${fs}px ${CAR_HAND}`; } ctx.fillText(t, x + k.length * 34 + 4, y);   // (shrunk to fit its box)
        }
      }
    });
    menuBtn(Q.moreB, Q.more ? 'LESS' : 'MORE', IN_GAME_PAPER.yellow, 18);
  } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); }
}
function pcrRrqClick(p) {   // (pcrWrUp, before the snap) true = taken
  const Q = PCR_RRQ; if (!pcrRrqOn()) return false;
  if (Q.open) { if (inBtn(p, Q.moreB)) Q.more = !Q.more; else { Q.open = false; Q.more = false; if (ai && !ai.snapped) ai.wait = ai.t + PCR.tut.after; } return true; }
  if (inBtn(p, Q.btn)) { Q.open = true; return true; }
  return false;
}
function pcrRrBtnDraw() {   // (pcrWrCardDraw) the E and Q buttons on touch, from the snap
  if (!TOUCH || !pcrWrAny() || (rec && rec.replaying) || paused) return;
  if (pcrQBtnOn()) menuBtn(PCR_Q_BTN, 'R', pcrQTap != null ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.white, 30);
}
function pcrWrCardDraw() { pcrRrBtnDraw(); pcrWrCallDraw(); pcrRrqDraw(); }   // (the route moves card last: over the call note)
function pcrWrCallDraw() {   // the call before the snap, on the tutorial's yellow sticky note (touch: a tap is READY before the snap, CALL FOR IT after it)
  if (!pcrWrAny() || (rec && rec.replaying) || paused || !pcrCfOpen() || (state !== 'pre' && pcrWG().snapT == null)) return;
  const G = pcrWG(), t = pcrTier(), r = pcrMineR();
  if (!r) return;   // (a snap you are not in is simmed: pcrSimPlay)
  if (state === 'pre' && pcrCallReady()) {
    const run = pcrArtLive(), N = PCR_NOTE.wr, film = pcrFilmTip(), rn = run ? '' : pcrRouteName(r);
    if (N.run !== run || N.rn !== rn || N.job !== PCR_ART.job || N.film !== film || N.rt !== !!t.route || N.sch !== rb.scheme) {
      N.run = run; N.rn = rn; N.job = PCR_ART.job; N.film = film; N.rt = !!t.route; N.sch = rb.scheme; N.sig = '';
      const sc = SCHEMES[rb.scheme], rows = run ? [[`RUN: ${sc ? sc.name : 'HANDOFF'}`, 'head'], [PCR_ART.job || '', '']] : [[`ROUTE: ${rn}`, 'head']];
      if (film) rows.push([film, 'film']);
      rows.push([TOUCH ? 'TAP: READY, THEN CALL FOR IT' : `F: CALL FOR IT${t.route ? '  R: ROUTE' : ''}  SPACE: READY`, 'keys']);
      pcrNoteSet(N, N, rows);
    }
    PCR_STACK.y = pcrNoteDraw(N, pcrNoteX());
  }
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
      { id: 'ready', w: 'Ready? Press SPACE.', wt: 'Ready? Tap the field.', when: 'pre', pass: 'did', hold: true, kL: 'keys', keys: ['Space'], lab: 'SPACE', kT: 'press', at: 'ready', labT: 'READY' },
      { id: 'relGo', w: 'F and go. Beat him.', wt: 'Swipe ahead. Beat him.', tr: [0], when: 'live', pass: 'did', slow: true, kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F' },
      { id: 'catch', w: "Ball's coming. Catch it.", when: 'catch', pass: 'end', see: () => !!(playCatcher && pcrMineP(playCatcher)), slow: true, ring: 'me', play: 'pass' },
      { id: 'callfor', lap: true, w: 'Want it? Press F.', when: 'pre', pass: 'did', hold: true, kL: 'keys', keys: ['KeyF'], lab: 'F' },
      { id: 'callfor', tch: true, w: 'Want it? Tap the field.', when: 'live', pass: 'did', slow: true, kT: 'press', at: 'tap', labT: 'TAP' }],
    drive: [
      { id: 'jump', w: 'High ball? W to go up.', wt: 'High ball? Swipe UP to leap.', when: 'catch', pass: 'end', see: () => pcrTutCm(/jump/i), ft: true, slow: true, kL: 'keys', keys: ['KeyW'], lab: 'W', play: 'pass' },
      { id: 'block', w: 'Run play. Block him.', when: 'run', pass: 'end', see: () => { const r = pcrMineR(); return !!r && pcrBlockOn(r); }, ring: 'foe', play: 'run' },
      { id: 'relSide', w: "He's inside. Release outside.", wt: "He's inside. Swipe outside.", tr: [6], when: 'rel', pass: 'did', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'jamOff', w: 'Jammed? F and away.', wt: 'Jammed? Swipe away.', tr: [6], when: 'jam', pass: 'did', slow: true, kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'stem', w: 'Run at him. Stay straight.', when: 'live', pass: 'timer', play: 'pass' },
      { id: 'eRoute', w: 'F alone. Run your route.', wt: 'Swipe along your route.', tr: ['brk'], when: 'live', pass: 'did', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'eCut', w: 'F and a way. Cut.', wt: 'Swipe a way. Cut.', tr: [2], when: 'live', pass: 'did', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'eStop', w: 'F and back. Stop.', wt: 'Swipe back. Stop.', tr: [4], when: 'live', pass: 'did', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'eFake', w: 'Fake one way. Cut back.', wt: 'Swipe one way, then back.', tr: [6, 2], when: 'live', pass: 'did', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'eDbl', w: 'Cut, then burst deep.', wt: 'Swipe out, then up.', tr: [6, 0], when: 'live', pass: 'did', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F', play: 'pass', opt: 3 },
      { id: 'space', w: 'See space? Take it.', when: 'live', pass: 'timer', play: 'pass' },
      { id: 'qHand', w: 'Hands on you? Press R.', when: 'hands', pass: 'did', kL: 'keys', keys: ['KeyR'], lab: 'R', kT: 'press', at: 'q', labT: 'R', play: 'pass', opt: 3 },
      { id: 'qPush', w: 'Ball up? Tap R. Bump him.', when: 'catch', pass: 'did', see: () => PRR.pushed, kL: 'keys', keys: ['KeyR'], lab: 'R', kT: 'press', at: 'q', labT: 'R', play: 'pass', opt: 3 },
      { id: 'noShove', w: "Don't shove. Refs see it.", when: 'shoved', pass: 'timer', opt: 1 },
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
const PCR_TUT = { optN: 0, optP: -1, live: false, fin: false, pos: '', L: null, i: 0, t: 0, t0: -1, slo: 0, s: null, shown: false, did: false, pre: false, toDrive: false };
const pcrTutKey = pos => 'pocketPasser.pcrTut' + pos;
function pcrTutDone(pos) { try { return localStorage.getItem(pcrTutKey(pos)) === '1'; } catch (e) { return false; } }
function pcrTutSet(pos) { try { localStorage.setItem(pcrTutKey(pos), '1'); } catch (e) {} }
const pcrTutCur = () => PCR_TUT.live && !PCR_TUT.fin && !PCR_TUT.toDrive ? PCR_TUT.L[PCR_TUT.i] : null;
const pcrTutFt = () => { try { return localStorage.getItem(FT_KEY) === '1'; } catch (e) { return false; } };   // (an account that did the field tutorial skips the ft lessons)
function pcrTutStart(pos) {   // (pcrColDrive, after its reset: key drive 1 while this position's tutorial is not done) the quiet field first, then the drive
  const T = PCR_TUT, ft = pcrTutFt();
  T.live = true; T.fin = false; T.pos = pos; T.L = PCR_TUT_S[pos].pre.filter(s => !(s.ft && ft) && pcrTutDev(s)); T.i = 0; T.t = 0; T.t0 = -1; T.slo = 0; T.shown = false; T.did = false; T.toDrive = false;
  T.s = { q: game.quarter, secs: game.secs, blue: game.blue, red: game.red, los: los, ltg: lineToGain };
  T.pre = T.L.length > 0;
  if (T.pre) { pcrTutQuiet(); pcrTutRespot(''); } else pcrTutDrive();
}
function pcrTutQuiet() {   // the quiet field: the 'pair' 1v1 stage (12 ooSetup) = his QB and one receiver (a receiver Career: him), every rep from the drive's spot
  oo = { mode: 'pair', bench: [], force: {}, defOn: false, play: 'pass', target: null, cfg: null, quiet: true, los: PCR_TUT.s.los, who: pcr.pos === 'QB' ? null : pcrMineR };
}
function pcrTutDrive() {   // the quiet field is done: the real drive from its start, with the lessons that need a defense
  const T = PCR_TUT; T.pre = false; T.toDrive = false; T.i = 0; T.t = 0; T.t0 = -1; T.shown = false; T.did = false;
  T.L = PCR_TUT_S[T.pos].drive.filter(s => !(s.ft && pcrTutFt()) && pcrTutDev(s));
  if (oo && oo.quiet) oo = null;
  pcrTutRespot('NOW THE REAL THING');
  if (!T.L.length) pcrTutFin();
}
function pcrTutOff() { const T = PCR_TUT; T.live = false; T.fin = false; T.slo = 0; T.pre = false; T.toDrive = false; if (oo && oo.quiet) oo = null; }   // (pcrColEnd, leaving: the key is set only by pcrTutFin, so an unfinished tutorial drive starts over next time)
const pcrTutLock = () => PCR_TUT.live && !PCR_TUT.fin;   // (a teaching drive: no SIM, no fast CONTINUE)
function pcrTutNext() {
  const T = PCR_TUT; T.i++; T.t = 0; T.t0 = -1; T.shown = false; T.did = false; T.optN = 0;
  if (ai && state === 'pre' && !ai.snapped) {   // (a lesson that held the snap lets it go after a beat; the call shown stays, unless the next lesson needs its own play: then it is called again with the full read time, never snapped right after a new call)
    const pl = pcrTutPlay(), re = !!pl && ai.pre != null && ai.pre !== (pl === 'run');
    ai.wait = ai.t + (re ? PCR.wr.preWait : PCR.tut.after);
    if (re) { ai.pre = null; PCR_ART.t = -1e9; } }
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
  if (s.when === 'rel') { const G = pcrWG(), r = pcrMineR(); return live && !pcrWrHas() && !!r && G.snapT != null && clock - G.snapT <= pcrRelWin(r); }
  if (s.when === 'jam') { const r = pcrMineR(); return live && !!r && clock < (r.jamUntil || 0) && !!r.jammer; }
  if (s.when === 'hands') { const r = pcrMineR(); return (state === 'drop' || state === 'pocket') && !!r && !!pcrRrHand(r); }
  if (s.when === 'shoved') return state === 'pre' && PRR.shoved;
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
  else if (s.opt && state === 'done' && T.optP !== runPid) { T.optP = runPid; if (++T.optN >= s.opt) pcrTutNext(); }   // (a lesson for a moment that may not come: let go after opt plays without it)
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
    if (touch && s.tr && me) { ftNote(s.wt || s.w, B.x, B.y); pcrTutTrail(s.tr, T.t, me); return; }   // (touch: the finger's stroke, no key)
    if (s.card) { const C = PCR.game.card; ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.strokeRect(C.x - 6, C.y - 6, C.w + 12, C.h + 12); ctx.restore(); }
    ftNote(touch && s.wt ? s.wt : s.w, B.x, B.y);
    const kind = touch ? s.kT : s.kL; if (!kind) return;
    const O = PCR_TUT_O; O.t = T.t; O.label = touch ? (s.labT || s.lab) : s.lab; O.keys = kind === 'keys' ? s.keys : null; O.labelAt = null;
    let P = null;
    if (kind === 'keys') { const sk = s.keys.length === 1; PCR_TUT_PT.x = B.x + B.w / 2; PCR_TUT_PT.y = B.y + B.h + 36 + COLD.keycap * (sk ? 0.5 : 1.1); P = PCR_TUT_PT; }   // (below the note)
    else if (kind === 'joystick') { PCR_TUT_PT.x = 170; PCR_TUT_PT.y = H - 150; P = PCR_TUT_PT; O.dir[0] = Math.sin(T.t * 2); O.dir[1] = -Math.cos(T.t * 2); }
    else if (s.at === 'ready' || s.at === 'tap') { PCR_TUT_PT.x = pcrSwHalfX(); PCR_TUT_PT.y = H * PCR_TRAIL.y; P = PCR_TUT_PT; }   // (touch: a tap on the swipe half)
    else if (s.at === 'me' && me) P = pcrTutScr(me);
    else if (s.at === 'q') { const b = PCR_Q_BTN; PCR_TUT_PT.x = b.x + b.w / 2; PCR_TUT_PT.y = b.y + b.h / 2; P = PCR_TUT_PT; }
    if (P) coldPrompt(kind, P, O);
  } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); }
}
// touch lessons: the finger's stroke on the swipe half (the side away from the stick), legs = tokens relative to him (PCR_RR tokens, 'brk' = his
// route's next break), run in a loop with a fading trail; lap / tch = a lesson for the laptop / touch only. PCR_TRAIL: leg px, s a leg, rest s, y share of H
const PCR_TRAIL = { len: 110, leg: 0.45, rest: 0.7, y: 0.56, w: 7, col: 'rgba(255,255,255,0.85)' };
const pcrTutDev = s => !(s.lap && coldTouch()) && !(s.tch && !coldTouch());
const pcrSwHalfX = () => stickSide() > 0 ? W * 0.3 : W * 0.7;
function pcrTrailDir(k, me, o) {   // a token (or 'brk') as a unit screen direction into o
  let x, y;
  if (k === 'brk') { const L = me.path, j = L && L.length > 1 ? Math.min(Math.max(1, (me.leg || 0) + 1), L.length - 1) : 0; x = j ? L[j][0] - L[j - 1][0] : 1; y = j ? L[j][1] - L[j - 1][1] : 0; }
  else { const a = k * Math.PI / 4; x = Math.cos(a); y = Math.sin(a) * (Math.sign(MID - me.y) || 1); }
  const l = Math.hypot(x, y) || 1; o.x = MIRROR * x / l; o.y = y / l; return o;
}
const PCR_TRD = { x: 0, y: 0 };
function pcrTutTrail(tr, t, me) {
  const T = PCR_TRAIL, n = tr.length, u = t % (n * T.leg + T.rest), cx = pcrSwHalfX(), cy = H * T.y;
  let x = cx - pcrTrailDir(tr[0], me, PCR_TRD).x * T.len * 0.5, y = cy - PCR_TRD.y * T.len * 0.5;
  ctx.save(); ctx.strokeStyle = T.col; ctx.lineWidth = T.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = u > n * T.leg ? Math.max(0, 1 - (u - n * T.leg) / T.rest) : 1;
  ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, Math.min(1, (u - i * T.leg) / T.leg)); if (k <= 0) break;
    pcrTrailDir(tr[i], me, PCR_TRD); x += PCR_TRD.x * T.len * k; y += PCR_TRD.y * T.len * k; ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // (the fingertip)
  ctx.restore();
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
  if (pcr.back === W.key && pcr.backBat) { pcr.backBat = false; const o = pcrBackRival(me); if (o) { const mA = startersOf(season.team).has(me); W.bat = { g: me.group, a: (mA ? me : o).name, b: (mA ? o : me).name, yr: LEAGUE.year, done: false }; return; } }   // (back from injury: his replacement played well, win the job back)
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
  ch: pcrRects(i => ({ x: 200 + i * 300, y: 524, w: 280, h: 60 })),   // (kept objects: menuBtn's hover / press easing lives on the button)
  skip: { x: 790, y: 620, w: 230, h: 80 },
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
  const i = pcr.slot.indexOf(id); if (i < 0 || i >= pcrSlots()) return 1;   // (a slot the POSITION COACH lent and took back: off)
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
const pcrSlotsBase = () => { const me = pcrMe(), s = me ? me.stars : 0; return PCR.perkSlots[s >= 5 ? 2 : s >= 4 ? 1 : 0]; };
const pcrSlots = () => pcrSlotsBase() + (pcrBuyOn('coach') ? 1 : 0);   // (a POSITION COACH lends one slot)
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
  pcrStickSeason(yr, lead);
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
function pcrEvApply(fx) {   // a press answer's old keys (pcrPressFx)
  const me = pcrMe(), m = pcrPartner();
  if (fx.t) pcrTrust(fx.t);
  if (fx.c && m) pcrChemAdd(m, fx.c);
  if (fx.cr) pcr.coins = Math.max(0, pcr.coins + fx.cr);
  if (fx.f) LEAGUE.fans = Math.max(0, Math.min(1, (LEAGUE.fans || 0.4) + fx.f * 0.01));
  if (fx.m && me) moraleShift(me, fx.m);
  if (fx.e && me) me.cond = Math.max(30, Math.min(100, (me.cond ?? 100) + fx.e));
  autosaveSoon();
}
// injuries: a MILD one in a game is your call (the injury card); out, you pick the rehab plan; film still counts
function pcrRehab(plan) { pcr.rehab = plan; autosaveSoon(); }
function pcrRehabWeek() {   // (a week of your rehab plan, from pcrGameDone)
  const me = pcrMe(), R = PCR.off.rehab; if (!me || !(me.inj && me.inj.weeks > 0)) return;
  if (pcr.rehab === 'rush' && Math.random() < R.rush) { me.inj.weeks = Math.max(0, me.inj.weeks - 1); if (Math.random() < R.rushRe) { me.potPts = Math.max(scoreOf(me), me.potPts - R.rushPot * SCORE_K); if (me.potCaps) me.potCaps.pts = me.potPts; me.potential = starsOfScore(me.potPts); (pcr.news || (pcr.news = [])).push('RUSHED BACK: YOUR CEILING DROPPED'); } }
  else if (pcr.rehab === 'careful') me.rehab = Math.min(1, (me.rehab || 0) + R.careful);
}
// contracts (the PLAYER screen's CONTRACT folder; the talks are 11's NEGOTIATE screen, kind 'pcr'): everything in credits. pcr.pay = credits a game (null = the
// rookie deal: PCR.week.salary by draft round), pcr.bonus0 = the last signing bonus, pcr.inc = the incentive { key, n, cr }, pcr.ntc = the no-trade clause;
// pcr.dl = { lock (a week number: talks are closed until then), yr (the season a mid-deal RENEGOTIATE was used) }; pcr.deal = an open offer { team, pay, yrs, bonus,
// inc, fa } (his deal ran out, or a free agent's offer). The cap's salary ($M, me.salary) follows his pay in one place: pcrSalOf
const PCR_DEAL_CHIP = { ntc: { name: 'NO-TRADE', text: 'They can never trade you away' }, inc: { name: 'BIGGER INCENTIVE', text: 'More credits when you hit your season goal' } };
const PCR_INC_N = { py: 'PASS YD', ry: 'REC YD', cy: 'RUSH YD' };
const pcrRookiePay = () => { const S = PCR.week.salary, d = pcr.draft || {}; return S[Math.min(S.length - 1, Math.max(0, (d.round || 7) - 1))]; };
const pcrPay = () => pcr.pay != null ? pcr.pay : pcrRookiePay();
function pcrFairPay() {   // what he is worth a game now: stars, leverage, season grade, age
  const me = pcrMe(), D = PCR.deal; if (!me) return D.pay[0];
  const v = D.base + D.star * (me.stars || 0) + D.lev * pcrLev(null) + pcrGpaK(D.gpa) - D.age * Math.max(0, (me.age || 25) - D.ageAt);
  return Math.max(D.pay[0], Math.min(D.pay[1], Math.round(v)));
}
function pcrSalOf(pay) { const me = pcrMe(), a = me ? askOf(me) : { salary: CAP.minPay }; return Math.max(CAP.minPay, r1(a.salary * pay / Math.max(1, pcrFairPay()))); }   // (his credits a game -> the cap's salary: fair pay = his market salary)
const pcrOfferPay = () => Math.max(PCR.deal.pay[0], Math.round(pcrFairPay() * (PCR.deal.ask + (pcrBuyOn('agent') ? PCR.deal.agentAsk : 0))));   // (the team's first number)
const pcrDlLocked = () => !!pcr.dl && pcr.dl.lock > pcrWkN();
function pcrDealMay() {   // '' = he may ask now, else why not (the line under the folder's button)
  const me = pcrMe(); if (!me) return 'NOT NOW';
  if (pcrDlLocked()) return 'TALKS ARE OFF FOR NOW';
  if ((me.years || 1) <= 1) return '';
  if (pcr.dl && pcr.dl.yr === LEAGUE.year) return 'ALREADY ASKED THIS SEASON';
  return pcrLev(null) >= PCR.deal.renLev ? '' : 'NEEDS MORE LEVERAGE OR A LAST YEAR';
}
function pcrDealTalk(o) {   // the talks on the CONTRACT folder: o = an open offer (his deal ran out / a free agent's team), null = EXTEND / RENEGOTIATE
  const me = pcrMe(), D = PCR.deal; if (!me) return;
  if (results.screen !== 'pcrupg' || PCRU.tab !== 4) pcrUpgOpen(4);
  const ag = pcrBuyOn('agent'), ext = !o && (me.years || 1) <= 1, team = o ? o.team : season.team, inc = o ? o.inc : pcr.inc || pcrPos().inc;
  const ask = o ? { yrs: o.yrs, pay: o.pay, bonus: o.bonus || 0 } : { yrs: ext ? 2 : me.years, pay: ext ? pcrOfferPay() : Math.max(pcrOfferPay(), pcrPay()), bonus: 0 };
  ngOpen({ kind: 'pcr', who: pcr, name: 'YOUR CONTRACT', dir: -1, unit: 'C', ask, yrs: o || ext ? D.yrs.slice() : [me.years, me.years],
    lim: { pay: D.pay.slice(), bonus: [0, D.bonusMax] }, step: { yrs: 1, pay: 1, bonus: 1 }, perPay: D.perPay, bonusK: D.bonusK,
    chips: ['ntc', 'inc'], chipDef: PCR_DEAL_CHIP, chipMax: 2, chipK: -D.chipK, on: [], mod: ag ? D.agentMod : 0,
    labels: { left: 'THE TEAM OFFERS', pay: 'CREDITS / GAME', bonus: 'SIGNING BONUS', chips: 'EXTRAS: EACH ONE COOLS THE TEAM A LITTLE', warm: 'WARM: THE TEAM COMES UP A LITTLE' },
    sub: `${(NFL[team] ? NFL[team].nick : team).toUpperCase()}: ${o ? (o.fa ? 'A FREE AGENT OFFER' : 'YOUR DEAL IS UP') : ext ? 'YEARS ADDED TO YOUR DEAL' : `NEW PAY FOR YOUR ${yrWord(me.years)}`}`,
    mods: [`LEVERAGE ${Math.round(pcrLev(null) * 100)}`, `GRADE ${pcrGpaAvg() != null ? pcrGrLetter(pcrGpaAvg()) : '-'}`, `STARS ${me.stars || 0}`, `AGE ${me.age}`].concat(ag ? ['YOUR AGENT IS IN THE ROOM'] : []),
    sign: (m, chips) => pcrDealDone(team, m, chips, inc, !o && !ext ? 'reneg' : ext ? 'ext' : 'new'),
    fail: why => pcrDealFail(o, why) });
}
function pcrDealDone(team, m, chips, inc, how) {   // signed: his pay, years, extras, the bonus; a new team moves him
  const me = pcrMe(); if (!me) return;
  pcr.pay = m.pay; pcr.ntc = chips.indexOf('ntc') >= 0; pcr.bonus0 = m.bonus || 0; pcr.inc = inc ? { key: inc.key, n: inc.n, cr: inc.cr + (chips.indexOf('inc') >= 0 ? PCR.deal.inc : 0) } : null;
  me.years = how === 'ext' ? (me.years || 0) + m.yrs : how === 'reneg' ? me.years : m.yrs; me.signed = true;
  if (how === 'reneg') (pcr.dl || (pcr.dl = {})).yr = LEAGUE.year;
  me.salary = pcrSalOf(m.pay);
  pcr.coins += m.bonus || 0;
  pcr.deal = null; pcrPop = null; PCR_FA.length = 0;
  if (how !== 'reneg') pcrAch('carCarDeal');
  if (team !== season.team) pcrMove(team, 'SIGNED WITH');
  pcrNews(`SIGNED: ${m.pay}¤ A GAME, ${yrWord(me.years)}${pcr.ntc ? ', NO-TRADE' : ''}`);
  autosaveSoon();
}
function pcrDealFail(o, why) {   // the talks broke down: coach trust, talks closed for a few weeks; a deal that ran out goes to free agency, a free agent's team drops off the list
  pcrTrust(-PCR.deal.trust); (pcr.dl || (pcr.dl = {})).lock = pcrWkN() + PCR.deal.lockWk;
  showTopCallout(/INSULT/.test(why) ? 'THE TEAM IS INSULTED' : 'NO DEAL');
  if (o && o.fa) { pcrFaDrop(o.team); return; }
  if (o) pcrFaOffers();
}
function pcrDealOpen() {   // (offLeague: his deal is up) the team's offer waits for the talks (CONTINUE lists it)
  const me = pcrMe(); if (!me) return;
  pcr.deal = { team: season.team, pay: pcrOfferPay(), yrs: askOf(me).years, bonus: pcrBonus(pcrFairPay()), inc: pcrPos().inc };
  pcrDealGo();
}
function pcrDealGo() {   // open the talks on the deal that is waiting (an old Career's offer in $M is made again in credits)
  if (pcr.deal && pcr.deal.pay == null) { pcr.deal = null; pcrDealOpen(); return; }
  if (pcr.deal) pcrDealTalk(pcr.deal); else pcrUpgOpen(4);
}
const PCR_FA = [];   // the free agent's offers still on the table
function pcrFaOffers(tryout) {   // free agency: 3-5 teams by need and fit, pay around his worth (tryout = cut: one-year minimum deals)
  const me = pcrMe(), a = askOf(me), [lo, hi] = PCR.off.fa, F = { pos: pcr.pos, arch: pcr.arch }, fair = pcrFairPay(), D = PCR.deal;
  const ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team).map(k => [k, pcrNeed(k, pcr.pos) + 0.3 * pcrFit(k, F) + Math.random()]).sort((x, y) => y[1] - x[1]);
  const n = lo + Math.floor(Math.random() * (hi - lo + 1)); PCR_FA.length = 0;
  for (const [k] of ks.slice(0, n)) PCR_FA.push({ team: k, pay: tryout ? D.pay[0] : Math.max(D.pay[0], Math.min(D.pay[1], Math.round(fair * (0.8 + Math.random() * 0.4)))), yrs: tryout ? 1 : 1 + Math.floor(Math.random() * Math.min(4, a.years + 2)), role: pcrNeed(k, pcr.pos) > 0.5 ? 'STARTER' : 'BACKUP', bonus: tryout ? 0 : pcrBonus(fair), inc: pcrPos().inc, fa: true, tryout: !!tryout });
  pcr.deal = null; pcrPop = { k: 'fa', offers: PCR_FA, tryout: !!tryout };
}
function pcrFaPick(o) { if (o.tryout) pcrDealDone(o.team, { pay: o.pay, yrs: o.yrs, bonus: 0 }, [], o.inc, 'new'); else pcrDealTalk(o); }   // (a tryout signs at once; a real offer is talked over)
function pcrFaDrop(team) { const i = PCR_FA.findIndex(o => o.team === team); if (i >= 0) PCR_FA.splice(i, 1); if (PCR_FA.length) pcrPop = { k: 'fa', offers: PCR_FA, tryout: false }; else pcrFaOffers(true); }
// the CONTRACT folder (PLAYER screen tab 4): his deal as a paper contract, LEVERAGE, EXTEND / RENEGOTIATE, RETIRE in the offseason
const PCRU_CON = { sheet: { x: 424, y: 178, w: 540, h: 412 }, btn: { x: 984, y: 470, w: 250, h: 62 }, ret: { x: 984, y: 548, w: 250, h: 50 } };
function pcrConDraw(me) {
  const S = PCRU_CON.sheet, x = S.x, y = S.y, yr = LEAGUE.year;
  ctx.save(); ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.fillRect(x + 5, y + 6, S.w, S.h); ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, S.w, S.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(x, y, S.w, S.h);
  ctx.fillStyle = FOLDER.rule; for (let ry = y + 76; ry < y + S.h - 70; ry += 34) ctx.fillRect(x + 16, ry + 16, S.w - 32, 1.2);
  drawLogo(season.team, x + S.w - 44, y + 40, 40);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText('PLAYER CONTRACT', x + 20, y + 30, S.w - 100, 30, 26, 1);
  ctx.fillStyle = RES.dim; uiText(`${me.name.toUpperCase()}  #${me.num}`, x + 20, y + 58, S.w - 100, 18, 15, 1);
  const inc = pcr.inc || pcrPos().inc, got = inc ? Math.max(0, pcrSeasonTot(inc.key, yr)) : 0;
  const rows = [['PAY', `${pcrPay()} ¤ A GAME`], ['YEARS LEFT', yrWord(me.years || 1)], ['SIGNING BONUS', `${pcr.bonus0 || 0} ¤`], ['INCENTIVE', inc ? `${inc.n} ${PCR_INC_N[inc.key] || inc.key}: +${inc.cr} ¤` : 'NONE'], ['NO-TRADE CLAUSE', pcr.ntc ? 'YES' : 'NO']];
  rows.forEach(([a, b], i) => { const ry = y + 92 + i * 34; ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText(a, x + 22, ry, 200, 22, 16, 1); ctx.textAlign = 'right'; ctx.fillStyle = RES.line; uiText(b, x + S.w - 22, ry, 300, 24, 19, 1); });
  if (inc) pencilBar(x + 22, y + 92 + 5 * 34 - 8, S.w - 44, 14, Math.min(1, got / inc.n), got >= inc.n ? 'green' : 'yellow', 12, 4);   // (how close the incentive is)
  if (pcr.ntc) checkBox(x + S.w - 104, y + 92 + 4 * 34, 16, true, RES.line);
  ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 22, y + S.h - 40); ctx.lineTo(x + 300, y + S.h - 40); ctx.stroke();
  ctx.fillStyle = '#1f3a8a'; ctx.textAlign = 'left'; ctx.font = `bold 26px ${HAND_FONT}`; ctx.fillText(me.short || me.name, x + 30, y + S.h - 54, 260);
  ctx.fillStyle = RES.dim; ctx.font = 'bold 12px monospace'; ctx.fillText('SIGNED', x + 22, y + S.h - 24);
  if (pcr.pay == null) conStamp(x + S.w - 110, y + S.h - 48, 'ROOKIE DEAL', FOLDER.stamp, -0.08, 18);
  ctx.restore();
  // the right column: leverage, his worth, the button
  const R = PCRU_CON.btn, v = pcrLev(null);
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText('LEVERAGE', R.x, 196, R.w, 20, 16, 1);
  pencilBar(R.x, 214, R.w, 18, v, v >= PCR.off.lev.strong ? 'green' : v >= PCR.off.thr.weak ? 'yellow' : 'red', 16, 9);
  uiText('WORTH ABOUT', R.x, 262, R.w, 20, 16, 1); ctx.fillStyle = RES.line; uiText(`${pcrFairPay()} ¤ A GAME`, R.x, 290, R.w, 28, 24, 1);
  if (pcrBuyOn('agent')) { ctx.fillStyle = '#8a5a00'; uiText('YOUR AGENT IS ON IT', R.x, 330, R.w, 18, 14, 1); }
  const why = pcrDealMay(), lab = (me.years || 1) <= 1 ? 'EXTEND' : 'RENEGOTIATE';
  menuBtn(R, lab, why ? CARD_GRAY : '#6cc070', 22, null, !why);
  if (why) { ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText(why, R.x + R.w / 2, R.y - 16, R.w + 10, 16, 12, 1); }
  if (season.offseason) menuBtn(PCRU_CON.ret, 'RETIRE', '#e8c9c4', 20);
}
function pcrConClick(p) {
  if (inBtn(p, PCRU_CON.btn)) { if (pcrDealMay()) { pcrSnd('locked'); return; } pcrSnd('folder'); if (pcr.deal) pcrDealGo(); else pcrDealTalk(null); return; }
  if (season.offseason && inBtn(p, PCRU_CON.ret)) { pcrSnd('folder'); pcrPop = { k: 'retire' }; }
}
// moves: p.me changes teams; season.team / MATCH follow him (the computer's coach stays theirs), chemistry resets, most trust resets
function pcrMove(k, why, wish) {   // (wish = a team on his trade demand's wish list: more trust kept)
  const me = pcrMe(), R0 = ROSTER[season.team], R1 = ROSTER[k]; if (!me || !R1 || k === season.team) return;
  const old = season.team; if (why === 'TRADED TO') (pcr.exT || (pcr.exT = [])).push(old);   // (REPORT CARD'S IN: a team that traded you)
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
function pcrTdBoard(reason) {   // his short board: need at his spot, record, the job he would get, home for GO HOME
  const T = seasonTable(), sc = k => { const t = T[k] || { w: 0, l: 0 }, g = t.w + t.l, wp = g ? t.w / g : 0.5;
    return pcrNeed(k, pcr.pos) * (reason === 'time' ? 2 : 1) + wp * (reason === 'win' ? 2 : 0.5) + (k === pcr.home ? (reason === 'home' ? 5 : 0.3) : 0) + (reason === 'money' ? Math.max(0, capOf(k) - payroll(k)) / Math.max(1, capOf(k)) * 3 : 0); };
  return Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team).map(k => [k, sc(k)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
}
function pcrDemandAsk(reason) {   // the ask: costs trust and fans now
  const D = PCR.off.demand; pcrTrust(-D.t); LEAGUE.fans = Math.max(0, (LEAGUE.fans || 0.4) - D.f);
  pcr.td = { w0: season.week, reason, wish: pcrTdBoard(reason), lev: 0, stage: 'ask', promise: null, esc: 0, agent: 0, hold: 0, offer: '', late: false };
  pcr.td.lev = pcrLev(pcr.td);
  if (pcr.tdBroken) { pcr.tdBroken = false; pcrTdTrade(); return; }   // (a broken promise: this one is granted)
  pcrNews('YOU ASKED FOR A TRADE: ' + PCR_TD_RN[reason]); pcrPop = { k: 'td' }; autosaveSoon();
}
function pcrTdTrade() {   // the deal: a wish-list team first (a no-trade clause = wish-list teams only), else the teams that need him
  const t = pcr.td, wish = t ? t.wish : [], ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team);
  let k = wish.length && (pcr.ntc || Math.random() < PCR.off.demand.wishP) ? wish[Math.floor(Math.random() * wish.length)] : null;
  if (!k) { if (pcr.ntc) { pcr.td = null; pcrNews('NO WISH-LIST TEAM WOULD DEAL'); return; } const L = ks.sort((a, b) => pcrNeed(b, pcr.pos) - pcrNeed(a, pcr.pos)); k = L[Math.floor(Math.random() * Math.min(6, L.length))]; }
  const w = wish.indexOf(k) >= 0; pcr.td = null; pcrAch('carPlTrade'); pcrMove(k, 'TRADED TO', w);
}
function pcrTdWeek() {   // (pcrGameDone, every week) the front office's side of it
  const t = pcr.td, D = PCR.off.demand, me = pcrMe(); if (!t || !me) return;
  const soft = (1 - pcrCoachStyle(season.team).minus) * PCR.off.thr.styleK;   // (a lenient coach gives in earlier and breaks more promises, a strict one the other way)
  if (t.promise) {   // a counter he took: kept = trust back, broken = his next demand is granted
    if (Math.random() < D.keep - soft * PCR.off.thr.breakK) { if (t.promise === 'start' && !pcrStarts(me)) { const a = pcrAhead(), R = ROSTER[season.team]; if (a) { const i = R.indexOf(a), j = R.indexOf(me); R[i] = me; R[j] = a; } } else if (t.promise === 'ext') me.years = (me.years || 1) + D.extYrs;
      pcrTrust(D.t); pcrNews('PROMISE KEPT: ' + (t.promise === 'start' ? 'YOU START' : 'EXTENSION SIGNED')); }
    else { pcr.tdBroken = true; pcrNews('PROMISE BROKEN: ASK AGAIN AND YOU GO'); }
    pcr.td = null; return;
  }
  if (tradeDeadOn() && season.week > TRADE.deadline) { t.late = true; return; }   // (past the deadline: it waits for the offseason)
  const n = season.week - t.w0; t.lev = pcrLev(t); t.hold = 0;
  if (t.stage === 'ask') {   // week 1: the answer
    const r = Math.random(), sh = D.shop + t.lev * D.shopLev + soft;
    t.stage = r < sh ? 'shop' : r < sh + D.counter ? 'counter' : 'no';
    if (t.stage === 'counter') t.offer = pcrStarts(me) ? 'ext' : 'start';
    pcrPostAdd(t.stage === 'shop' ? `${NFL[season.team].nick} Shopping ${me.short}` : t.stage === 'counter' ? `${NFL[season.team].nick} Counter ${me.short}` : `${NFL[season.team].nick} Say No to ${me.short}`, t.stage === 'shop' ? 'The front office is taking calls.' : t.stage === 'counter' ? 'They want to keep him happy instead.' : 'The front office will not move him.');
    pcrNews(t.stage === 'shop' ? 'TRADE DEMAND: THEY ARE SHOPPING YOU' : t.stage === 'counter' ? 'TRADE DEMAND: THEY MADE A COUNTER' : 'TRADE DEMAND: THEY SAID NO');
    pcrPop = { k: 'td' }; return;
  }
  const last = n >= D.weeks[1], p = (t.stage === 'shop' ? D.go : D.goNo) + t.lev * D.goLev + t.esc * D.escGo + soft;
  if ((last && t.esc >= D.escFull) || Math.random() < p) { pcrTdTrade(); return; }
  if (last || (n >= D.weeks[0] && t.stage === 'shop' && !t.esc)) { pcrNews('TRADE DEMAND: NOBODY MET THE PRICE. YOU STAY'); pcr.td = null; return; }
  pcrPop = { k: 'td' };   // (another week: escalate or wait)
}
const pcrHoldOut = () => !!pcr && ((!!pcr.td && pcr.td.hold === season.week) || (!!pcr.req && pcr.req.hold === season.week));
function pcrTdSeasonEnd() {   // (the regular season is over) a demand that waited past the deadline is settled now; any other is cleared; an open request waits for the wishlist
  if (pcr.req) pcr.req.late = true;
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
  return PCR_ESC_L.concat(['WAIT']);
};
function pcrTdClick(i) {
  const t = pcr.td; if (!t) return; const L = pcrTdLabels(), k = L[i];
  if (k === 'TAKE IT') { t.promise = t.offer; t.stage = 'counter'; pcrNews('YOU TOOK THE COUNTER'); }
  else if (k === 'NO DEAL') t.stage = 'no';
  else if (PCR_ESC_L.indexOf(k) >= 0) pcrEsc(t, PCR_ESC[PCR_ESC_L.indexOf(k)]);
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
  if (i === 0) pcrXp(O.xp); else if (i === 1) pcrChemAdd(pcrRepsMan(), O.chem);
  else if (i === 3) { me.cond = 100; pcrXp(O.xp / 2); } else if (i === 4) pcrXp(O.xp * 0.8); else me.cond = Math.min(100, (me.cond ?? 100) + O.energy);
  autosaveSoon();
}
function pcrWishToggle(g) { const C = pcrCampWk(), i = C.wish.indexOf(g); if (i >= 0) C.wish.splice(i, 1); else if (C.wish.length < PCR.off.wish.max) C.wish.push(g); }
function pcrWishes() {   // (before offFinishFA: the front office weighs your requests by trust: the best free agent of that group, if the cap fits)
  const C = pcr.camp; if (!C || !C.wish) return;
  const R = ROSTER[season.team], O = PCR.off.wish, odds = O.odds * (O.trustW * pcr.trust / 100 + (1 - O.trustW) * pcrLev(null));
  if (pcr.req && pcr.req.late) { if (C.wish.indexOf(pcr.req.g) < 0) C.wish.push(pcr.req.g); pcr.req = null; }   // (a request that waited past the deadline joins the wishlist)
  for (const g of C.wish) { if (Math.random() >= odds) continue; const p = FA_POOL.filter(q => q.group === g && payroll(season.team) + payOf(q) <= capOf(season.team)).sort((a, b) => b.stars - a.stars)[0]; if (!p) continue;
    FA_POOL.splice(FA_POOL.indexOf(p), 1); p.signed = true; delete p.from; R.splice(depthAt(R, p), 0, p); (pcr.news || (pcr.news = [])).push(`FRONT OFFICE SIGNED ${p.short} (${g})`); }
}
function pcrOffNext() {   // CONTINUE in the offseason: awards / Paper Bowl first (the franchise's screens), then your deal, then the draft (simmed, shown on its board)
  if (!OFF || !OFF.stage) { offBegin(); return; }
  if (pcr.deal) { pcrDealGo(); return; }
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

// --- player career: leverage (what he has done: his numbers, wins in his starts, how hard he is to replace, his deal, awards, fans)
// pcrLev(o) = 0-1 for a trade request or demand (o: its escalations count, an agent's call counts more). The week's base is cached (PCR_LEV, key below);
// pcr.st = { yr, s, w } his starts / wins this season, pcr.poW = { yr, n } playoff wins, pcr.levN = a press nudge that fades a week (PCR.off.lev.fade)
const PCR_LEV = { k: '', v: 0, why: 0 }, LEV_CROWN = 1, LEV_WIN = 2, LEV_CLOCK = 4, LEV_STAR = 8, LEV_FANS = 16, LEV_ICO = [[LEV_CROWN, 'crown'], [LEV_WIN, 'tally'], [LEV_CLOCK, 'clock'], [LEV_STAR, 'star'], [LEV_FANS, 'fans']];
function pcrSeasonSum(p, key) {   // his regular-season total of one stat this year (-1 = no games)
  const gs = pstGames(p.name), yr = LEAGUE.year; let s = 0, c = 0;
  for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.yr === yr && !g.gp && g.wk !== 'PO') { s += g[key] || 0; c++; } }
  return c ? s : -1;
}
function pcrLevProd(me) {   // his league rank at his spot on his main stat: 1 = the best, 0 = the last
  const key = pcrPos().inc.key, mine = pcrSeasonSum(me, key); if (mine < 0) return 0;
  let n = 0, above = 0;
  for (const k of Object.keys(ROSTER)) { if (!NFL[k]) continue; const R = ROSTER[k];
    for (let i = 0; i < R.length; i++) { const p = R[i]; if (p === me || p.group !== me.group) continue; const t = pcrSeasonSum(p, key); if (t < 0) continue; n++; if (t > mine) above++; } }
  return n ? 1 - above / n : 0.5;
}
function pcrLevRep(me) {   // hard to replace: his score over the next healthy man of his group under him (none = 1)
  const R = ROSTER[season.team] || []; let past = false;
  for (let i = 0; i < R.length; i++) { const q = R[i]; if (q === me) { past = true; continue; }
    if (past && q.group === me.group && !isOut(q)) return Math.max(0, Math.min(1, (scoreOf(me) - scoreOf(q)) / PCR.off.lev.repGap)); }
  return 1;
}
function pcrLevBase() {
  const me = pcrMe(); if (!me) return PCR_LEV;
  const k = `${LEAGUE.year}:${season.week}:${season.team}:${me.years}:${me.stars}:${me.inj ? me.inj.weeks : 0}`; if (PCR_LEV.k === k) return PCR_LEV;
  const L = PCR.off.lev, w = L.w, yr = LEAGUE.year, st = pcr.st && pcr.st.yr === yr ? pcr.st : null;
  const prod = pcrLevProd(me), win = st && st.s ? st.w / st.s : 0.5, rep = pcrLevRep(me), yrs = 1 - Math.min(1, (me.years || 1) / 4), fans = LEAGUE.fans ?? 0.4;
  let aw = 0; for (const e of LEAGUE.awards || []) if (e.yr === yr && ((e.off && e.off.name === me.name) || (e.def && e.def.name === me.name))) aw++;
  const awd = Math.min(1, (aw + (pcr.poW && pcr.poW.yr === yr ? pcr.poW.n : 0) * L.poWin) / L.awardN);
  let v = w.prod * prod + w.win * win + w.rep * rep + w.years * yrs + w.stars * Math.min(1, (me.stars || 0) / 5) + w.gpa * Math.max(0, Math.min(1, 0.5 + pcrGpaK(1 / 60))) + w.award * awd + w.fans * fans;
  if (me.inj && me.inj.weeks > 0) v *= 1 - L.hurt;
  PCR_LEV.k = k; PCR_LEV.v = v;
  PCR_LEV.why = (prod >= L.crown ? LEV_CROWN : 0) | (st && st.s >= L.winN && win >= L.winOK ? LEV_WIN : 0) | ((me.years || 1) <= 1 ? LEV_CLOCK : 0) | (awd > 0 ? LEV_STAR : 0) | (fans >= L.fansOK ? LEV_FANS : 0);
  return PCR_LEV;
}
function pcrLev(o) {
  const b = pcrLevBase(); let v = b.v + (pcr.levN || 0);
  if (o) v += (o.esc || 0) * PCR.off.demand.escLev * (o.agent ? PCR.off.thr.agentK : 1);
  return Math.max(0, Math.min(1, v));
}
function pcrLevWeek(blue, red, G) {   // (pcrGameDone) starts and wins, the press nudge fading, a bet on this game settled
  const yr = LEAGUE.year, me = pcrMe();
  if (G && !G.out && me && pcrStarts(me)) { if (!pcr.st || pcr.st.yr !== yr) pcr.st = { yr, s: 0, w: 0 }; pcr.st.s++; if (blue > red) pcr.st.w++; }
  pcr.levN = Math.abs(pcr.levN || 0) < 0.005 ? 0 : (pcr.levN || 0) * PCR.off.lev.fade;
  pcrBetSettle(blue, red);
}
function pcrPoWin() { const yr = LEAGUE.year; if (!pcr.poW || pcr.poW.yr !== yr) pcr.poW = { yr, n: 0 }; pcr.poW.n++; }   // (poGameDone: a playoff win)
function pcrLevIco(kind, x, y) {   // a reason's pencil icon (crown / win tally / contract clock / award star / fans' pennant), 26 px
  ctx.save(); ctx.strokeStyle = RES.line; ctx.fillStyle = '#d9a21b'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
  if (kind === 'crown') { ctx.moveTo(x - 11, y + 8); ctx.lineTo(x - 12, y - 6); ctx.lineTo(x - 5, y + 1); ctx.lineTo(x, y - 9); ctx.lineTo(x + 5, y + 1); ctx.lineTo(x + 12, y - 6); ctx.lineTo(x + 11, y + 8); ctx.closePath(); ctx.fill(); }
  else if (kind === 'tally') { for (let i = 0; i < 4; i++) { ctx.moveTo(x - 9 + i * 5, y - 9); ctx.lineTo(x - 8 + i * 5, y + 9); } ctx.moveTo(x - 12, y + 6); ctx.lineTo(x + 11, y - 6); }
  else if (kind === 'clock') { ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.moveTo(x, y); ctx.lineTo(x, y - 7); ctx.moveTo(x, y); ctx.lineTo(x + 5, y + 2); }
  else if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? 5 : 11; if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
  else { ctx.moveTo(x - 9, y + 11); ctx.lineTo(x - 9, y - 11); ctx.lineTo(x + 11, y - 5); ctx.lineTo(x - 9, y + 1); ctx.fillStyle = '#c0392b'; ctx.fill(); }
  ctx.stroke(); ctx.restore();
}
function pcrLevDraw(P, o) {   // (a demand / request card) LEVERAGE as a pencil bar, an icon for every reason helping now
  const v = pcrLev(o), why = pcrLevBase().why; let n = 0; for (let i = 0; i < LEV_ICO.length; i++) if (why & LEV_ICO[i][0]) n++;
  const bw = P.w - 240 - n * 32;
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiWrap('LEVERAGE', P.x + 40, P.y + 140, 140, 22, 16, 1);
  pencilBar(P.x + 190, P.y + 131, bw, 18, v, v >= PCR.off.lev.strong ? 'green' : v >= PCR.off.thr.weak ? 'yellow' : 'red', 16, 9);
  let x = P.x + 190 + bw + 26; for (let i = 0; i < LEV_ICO.length; i++) if (why & LEV_ICO[i][0]) { pcrLevIco(LEV_ICO[i][1], x, P.y + 140); x += 32; }
}

// --- player career: requests (REQUEST A TRADE in TEAM's drop up: the front office trades for help at a spot or a named player)
// pcr.req = { k: 'pos' | 'man', g, man, team, w0, stage: 'ask' | 'maybe' | 'no', by, esc, agent, acted, hold, late } (one at a time); pcr.reqCd = { yr, wk } the next week one may be sent;
// pcr.reqBroken = a broken promise: the next ask is a yes. Coach trust decides what may be asked, leverage the answer (the next week, pcrReqWeek)
const PCR_REQ_G = ['QB', 'WR', 'TE', 'OL', 'RB'];
const pcrReqGroups = () => PCR_REQ_G.filter(g => !(pcr.pos === 'QB' && g === 'QB'));
const pcrTradeShut = () => tradeDeadOn() && season.week > TRADE.deadline;
const pcrReqWait = () => { const c = pcr.reqCd; return c && c.yr === LEAGUE.year ? Math.max(0, c.wk - season.week) : 0; };
function pcrReqDeal(p, k, quick) {   // the front office's package for p (on team k): picks first, then one player of matching value, never him; null = no deal (quick = no two-piece tries)
  const me = season.team, get = [{ kind: 'player', p, team: k }]; TCX = null;
  const ok = give => { const S = tradeSide(k, give, get); return !S.locked && S.ratio >= TRADE.accept && !tradeLegal(me, k, give, get); };
  const pk = picksOf(me).sort((a, b) => assetTV(a) - assetTV(b));
  for (let i = 0; i < pk.length; i++) if (ok([pk[i]])) return [pk[i]];
  if (pk.length > 1 && !quick) { const top = pk[pk.length - 1]; for (let i = 0; i < pk.length - 1; i++) if (ok([top, pk[i]])) return [top, pk[i]]; }
  const pl = playersOf(me).filter(a => !a.p.me && a.p.group !== 'K').sort((a, b) => assetTV(a) - assetTV(b));
  for (let i = 0; i < pl.length; i++) if (ok([pl[i]])) return [pl[i]];
  if (!quick) for (let i = 0; i < Math.min(PCR.off.req.mix, pl.length); i++) for (let j = 0; j < pk.length; j++) if (ok([pl[i], pk[j]])) return [pl[i], pk[j]];
  return null;
}
function pcrReqCands(g) {   // better men at group g on other teams than his team's best healthy one there, best first
  const R = ROSTER[season.team] || []; let top = 0; for (let i = 0; i < R.length; i++) if (R[i].group === g && !isOut(R[i]) && !R[i].me) top = Math.max(top, scoreOf(R[i]));
  const L = [];
  for (const k of Object.keys(ROSTER)) { if (!NFL[k] || k === season.team) continue; for (const p of ROSTER[k]) if (p.group === g && !p.me && !isOut(p) && scoreOf(p) > top) L.push({ p, k }); }
  return L.sort((a, b) => scoreOf(b.p) - scoreOf(a.p)).slice(0, PCR.off.req.cands);
}
let PCR_REQL = { key: '', L: [] };   // (the NAMED PLAYER list: built once a week per group)
function pcrReqList(g) {
  const key = `${LEAGUE.year}:${season.week}:${season.team}:${g}`; if (PCR_REQL.key === key) return PCR_REQL.L;
  const L = []; for (const c of pcrReqCands(g)) { if (L.length >= PCR.off.req.list) break; if (pcrReqDeal(c.p, c.k, true)) L.push(c); }
  PCR_REQL = { key, L }; return L;
}
function pcrReqAsk(kind, g, c) {
  pcr.req = { k: kind, g, man: c ? c.p.name : null, team: c ? c.k : null, w0: season.week, stage: 'ask', by: 0, esc: 0, agent: 0, acted: 0, hold: 0, late: pcrTradeShut() };
  pcrNews(kind === 'man' ? `YOU ASKED THEM TO TRADE FOR ${c.p.short || c.p.name}` : `YOU ASKED FOR HELP AT ${g}`);
  pcrPop = { k: 'req' }; autosaveSoon();
}
function pcrReqEnd() { pcr.req = null; pcr.reqCd = { yr: LEAGUE.year, wk: season.week + PCR.off.req.cd }; }
function pcrReqDo(q) {   // YES: the front office finds the deal (a named man, else the best man at the spot it can get), or tells him nobody would
  const me = season.team; let p = null, k = null, give = null;
  if (q.k === 'man') { const R = ROSTER[q.team] || []; p = R.find(x => x.name === q.man) || null; k = q.team; if (p) give = pcrReqDeal(p, k); }
  else for (const c of pcrReqCands(q.g)) { give = pcrReqDeal(c.p, c.k); if (give) { p = c.p; k = c.k; break; } }
  pcrReqEnd();
  if (!p || !give) { pcrNews('YOUR ASK: NOBODY WOULD DEAL'); pcrPop = { k: 'reqRes', t: ['NO DEAL OUT THERE', 'Nobody would trade with them'] }; return; }
  const get = [{ kind: 'player', p, team: k }], nm = p.short || p.name, mine = pcrMe();
  tradeMove(give, me, k); tradeMove(get, k, me); recalcTeamStars();
  const txt = `${me} gets ${assetName(get[0])} from ${k} for ${give.map(assetName).join(', ')}`;
  postNote('trade', { text: txt }, { w: 10, text: txt });
  pcrPostAdd(`${NFL[me].nick} Land ${nm}`, `${mine ? mine.short : 'Their star'} asked for help. The front office went and got it.`);
  pcrNews(`THE TEAM TRADED FOR ${nm}`); pcrPop = { k: 'reqRes', t: ['THEY MADE THE TRADE', `${nm} joins you`] };
}
function pcrReqWeek() {   // (pcrGameDone) the front office's side: the answer a week after the ask, a promise kept or broken by its week, a NO pushed on
  const q = pcr.req, R = PCR.off.req, T = PCR.off.thr; if (!q) return;
  if (pcrTradeShut()) { q.late = true; return; }   // (past the deadline: it waits for the offseason wishlist, pcrWishes)
  q.hold = 0;
  const lev = pcrLev(q), soft = (1 - pcrCoachStyle(season.team).minus) * T.styleK, nick = NFL[season.team].nick, nm = pcrMe() ? pcrMe().short : 'He';
  if (q.stage === 'ask') {
    if (pcr.reqBroken) { pcr.reqBroken = false; pcrReqDo(q); return; }
    const r = Math.random(), y = (R.yes + lev * R.yesLev + soft) * (q.k === 'man' ? R.manK : 1);
    if (r < y) { pcrReqDo(q); return; }
    q.stage = r < y + R.maybe ? 'maybe' : 'no';
    if (q.stage === 'maybe') { q.by = tradeDeadOn() ? TRADE.deadline : season.week + R.maybeWk; pcrNews('YOUR ASK: THEY PROMISED TO LOOK'); pcrPostAdd(`${nick} Promise ${nm} Help`, 'The front office says a deal is coming.'); }
    else { pcrNews('YOUR ASK: THEY SAID NO'); pcrPostAdd(`${nick} Turn Down ${nm}`, 'The front office likes the roster as it is.'); }
    pcrPop = { k: 'req' }; return;
  }
  if (q.stage === 'maybe') {
    if (season.week < q.by) return;
    if (Math.random() < R.keep - soft * T.breakK) { pcrReqDo(q); return; }
    pcr.reqBroken = true; pcr.levN = (pcr.levN || 0) + R.brokenLev; pcrReqEnd();
    pcrNews('PROMISE BROKEN: ASK AGAIN AND THEY DEAL'); pcrPostAdd(`${nick} Break Their Word`, `No trade came. ${nm} is not happy.`); return;
  }
  const n = season.week - q.w0, p = R.go + lev * R.goLev + q.esc * R.escGo + soft;
  if ((n >= R.weeks && q.esc >= PCR.off.demand.escFull) || Math.random() < p) { pcrReqDo(q); return; }
  if (n >= R.weeks) { pcrNews('YOUR ASK: NOTHING CAME OF IT'); pcrReqEnd(); return; }
  pcrPop = { k: 'req' };
}
const pcrReqMan = q => q.k === 'man' ? ((findPlayer(q.man) || {}).p || { short: q.man }).short || q.man : q.g;
function pcrReqText(P) {   // the card's two lines for each state (P = the card)
  const q = pcr.req, R = PCR.off.req;
  if (q) { const w = pcrReqMan(q);
    if (q.late) return ['ASK ON HOLD', 'It waits for the offseason'];
    if (q.stage === 'ask') return ['REQUEST SENT', `${q.k === 'man' ? 'Trade for' : 'Help at'} ${w}. Answer next week`];
    if (q.stage === 'maybe') return ['THEY PROMISED', `A deal for ${w} by week ${q.by}`];
    return ['THEY SAID NO', q.acted === season.week ? 'Your move is made this week' : 'Push harder, or wait']; }
  if (season.offseason) return ['REQUEST A TRADE', 'Use the wishlist in the offseason'];
  if (pcrReqWait()) return ['ASK AGAIN SOON', `Wait ${pcrReqWait()} more week${pcrReqWait() > 1 ? 's' : ''}`];
  if (!P.step) return ['REQUEST A TRADE', pcr.trust < R.posT ? 'More coach trust opens requests' : pcr.trust < R.manT ? 'More coach trust lets you name a player' : 'What does the team need?'];
  if (P.step === 'g') return [P.kind === 'man' ? 'NAME A PLAYER' : 'HELP AT A SPOT', 'Pick the spot'];
  return ['NAME A PLAYER', pcrReqList(P.g).length ? 'Who should they get?' : 'Nobody they could afford'];
}
function pcrReqLabels(P) {
  const q = pcr.req;
  if (q) return q.stage === 'no' && !q.late && q.acted !== season.week ? PCR_ESC_L.concat(['WAIT']) : ['OK'];
  if (season.offseason || pcrReqWait()) return ['OK'];
  if (!P.step) return ['HELP AT A SPOT', 'A NAMED PLAYER', 'NEVER MIND'];
  if (P.step === 'g') return pcrReqGroups().concat(['BACK']);
  return pcrReqList(P.g).map(c => `${c.p.short || c.p.name}\n${NFL[c.k] ? NFL[c.k].abbr || c.k : c.k} ${c.p.stars}★`).concat(['BACK']);
}
const pcrReqLock = i => !!pcrPop && pcrPop.k === 'req' && !pcr.req && !season.offseason && !pcrReqWait() && !pcrPop.step && ((i === 0 && pcr.trust < PCR.off.req.posT) || (i === 1 && pcr.trust < PCR.off.req.manT));
function pcrReqClick(P, i) {   // (pcrHomeClick, the card is closed before this: reopened for every step)
  const L = pcrReqLabels(P), lab = L[i], q = pcr.req; if (lab === 'OK' || lab === 'WAIT' || lab === 'NEVER MIND') return;
  if (q) { const e = PCR_ESC_L.indexOf(lab); if (e >= 0) pcrEsc(q, PCR_ESC[e]); return; }
  if (!P.step) { if (i < 2) pcrPop = { k: 'req', step: 'g', kind: i ? 'man' : 'pos' }; return; }
  if (lab === 'BACK') { pcrPop = { k: 'req', step: P.step === 'm' ? 'g' : 0, kind: P.kind }; return; }
  if (P.step === 'g') { const g = pcrReqGroups()[i]; if (P.kind === 'pos') pcrReqAsk('pos', g, null); else pcrPop = { k: 'req', step: 'm', kind: 'man', g }; return; }
  const c = pcrReqList(P.g)[i]; if (c) pcrReqAsk('man', P.g, c);
}

// --- player career: threats (one ladder for a refused or stalled request and the trade demand: REMIND HIM, AGENT CALLS, GO PUBLIC, HOLD OUT)
// a rung on weak leverage is a bluff: it backfires (trust, a fine, a series on the bench next game, a Post line), harder from a strict coach on AGENT CALLS and up
const PCR_ESC = ['remind', 'agent', 'public', 'hold'], PCR_ESC_L = ['REMIND HIM', 'AGENT CALLS', 'GO PUBLIC', 'HOLD OUT'];
function pcrEsc(o, kind) {   // o = pcr.td or pcr.req
  const D = PCR.off.demand, T = PCR.off.thr; if (!o || o.acted === season.week) return;
  o.acted = season.week;
  const rung = PCR_ESC.indexOf(kind), weak = pcrLev(o) < T.weak, st = pcrCoachStyle(season.team), nm = pcrMe() ? pcrMe().short : 'He', what = o === pcr.td ? 'trade demand' : 'trade request';
  if (kind === 'remind') { if (!weak) o.esc += T.remind; pcrNews('YOU REMINDED THE FRONT OFFICE'); }
  else if (kind === 'agent') { o.esc += 1; o.agent = 1; pcrTrust(-T.agentT * st.minus); pcrNews('YOUR AGENT CALLED THE FRONT OFFICE'); }
  else if (kind === 'public') { o.esc += 1; LEAGUE.fans = Math.max(0, (LEAGUE.fans || 0.4) - D.pubF); const c = pcr.chem || {}; for (const k in c) c[k] *= 1 - D.pubChem; pcrNews(`YOU WENT PUBLIC WITH YOUR ${what.toUpperCase()}`); pcrPostAdd(`${nm} Goes Public`, `He wants his ${what} heard, and now everybody has.`); }
  else { o.esc += D.holdEsc; o.hold = season.week; pcrTrust(-D.holdT); pcrNews('YOU ARE HOLDING OUT THIS WEEK'); }
  if (weak) pcrBluff(rung, st, nm);
  if (o === pcr.td) o.lev = pcrLev(o);
  autosaveSoon();
}
function pcrBluff(rung, st, nm) {
  const T = PCR.off.thr, hard = rung >= 1 ? st.minus : 1;
  pcrTrust(-T.bluffT[rung] * hard);
  let fine = 0; if (rung >= 1) { fine = Math.max(T.fine[0], Math.min(T.fine[1], Math.round(T.fine[0] + (rung - 1 + (hard - 1) * 2) * 1.5))); pcr.coins = Math.max(0, pcr.coins - fine); }
  const sit = rung >= 2 || (rung === 1 && hard > 1.1); if (sit) pcr.benchNext = 1;
  if (rung >= 1) pcrPostAdd(`${nm}'s Bluff Backfires`, sit ? 'The coach answered with the bench.' : 'The front office called it, and he blinked.');
  pcrNews(sit ? 'IT BACKFIRED: YOU SIT A SERIES NEXT GAME' : 'IT BACKFIRED: COACH IS NOT HAPPY');
  pcrPop = { k: 'reqRes', t: ['IT BACKFIRED', sit ? `You sit a series next game${fine ? `. Fined ${fine}¤` : ''}` : fine ? `Fined ${fine}¤` : 'Coach trusts you less'] };
}
function pcrPostAdd(h, b) { postNote('evt', { t: h, b }, { w: 9, team: season.team }); }   // (a Career story in the next issue)

// --- player career: position trust (PCR_PT, one row per Career spot: who trusts him, which grade marks move it, what each level does)
// the store is pcr.chem[name] (that man's trust in him 0-100, REPS builds it most; 'OL' = his line's); a game's marks move it at most cap a game, by the QB type's rates (PCR_QBT)
const PCR_PT_LV = ['COLD', 'NORMAL', 'WARM', 'HOT', 'LOCKED IN'];
const PCR_PT = {
  WR: { who: 'QB', lv: [0, 20, 45, 70, 90], cap: 10, redYd: 20,
    marks: { catch: 2, catch3: 3, contest: 3, route: 0.5, cfOpen: 1, workBack: 1.5, qbBlock: 1.5, drop: -4, pickOff: -4, routeBadTo: -2, cfFall: -1.5 },
    does: ['Last read, only when wide open', 'Normal reads', 'Thrown before the break, third-down looks', 'Contested balls, red zone looks, first look on a scramble', 'Throws to where you really are'] },
  QB: { who: 'WR', line: { clean: 0.4, sackBad: -3 }, lv: [0, 20, 45, 70, 90], cap: 10, start: 30, lineStart: 50, ignN: 3, ignT: -6,
    marks: { comp: 1.5, td: 2.5, pick: -4 },
    does: ['Slow to break back to you', 'Normal effort', 'Works back to you sooner', 'Fights for your throws', 'Every ball is his'] },
  RB: { who: 'OL', also: 'QB', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { run: 0.5, hole: 1, fum: -5, blitzPick: 2, blitzMiss: -3, screen: 1.5 },
    does: ['Line takes its time', 'Normal blocking', 'Line holds a beat longer', 'Checkdowns and screens come your way', 'The line plays for you'] },
  TE: { who: 'QB', also: 'OL', lv: [0, 20, 45, 70, 90], cap: 10, start: 35, marks: { catch: 2, drop: -4, blkOk: 1, blkMiss: -2 }, does: [] },
  OL: { who: 'QB', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { pancake: 1.5, sackAllowed: -4, holding: -3 }, does: [] },
  DL: { who: 'LB', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { sack: 2, gapLost: -2 }, does: [] },
  LB: { who: 'S', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { tackle: 1, missTk: -2, cover: 1 }, does: [] },
  CB: { who: 'S', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { pbu: 2, pick: 3, beaten: -4 }, does: [] },
  S: { who: 'CB', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { pbu: 2, pick: 3, bust: -4 }, does: [] },
  K: { who: 'K', lv: [0, 20, 45, 70, 90], cap: 10, start: 40, marks: { fg: 2, miss: -3 }, does: [] },
};
// quarterback types (derived, never stored): gain / loss = how fast his trust moves, start = where it begins (rook = a veteran's for a rookie), force = the level from which he forces
// contested balls, low = how much trust moves his reads below HOT (a game manager barely)
const PCR_QBT = { gun: { n: 'GUNSLINGER', gain: 1.4, loss: 1, start: 30, force: 2 }, mgr: { n: 'GAME MANAGER', gain: 0.8, loss: 1, start: 30, force: 4, low: 0.35 },
  vet: { n: 'VETERAN', gain: 0.6, loss: 0.5, start: 30, rook: 12, force: 3 }, rook: { n: 'ROOKIE', gain: 1.5, loss: 1.2, start: 8, force: 3 } };
function pcrQbType(p) {
  if (!p) return PCR_QBT.mgr;
  if (p.rookie || yrsPro(p) === 0) return PCR_QBT.rook;
  if ((p.age || 25) >= PCR.pt.vetAge) return PCR_QBT.vet;
  const a = p.raw ? p.raw.pow || 0 : 0, b = p.raw ? p.raw.awr || 0 : 0;
  return a > b ? PCR_QBT.gun : a < b ? PCR_QBT.mgr : strHash(p.name) & 1 ? PCR_QBT.gun : PCR_QBT.mgr;
}
const pcrPtLive = () => !!PCR_PT[pcr.pos] && !!(PCR.pos[pcr.pos] && PCR.pos[pcr.pos].open);
function pcrPtStart(p) {
  const T = PCR_PT[pcr.pos]; if (p === 'OL') return T.lineStart || T.start || 40;
  if (pcr.pos !== 'WR') return T.start || 30;
  const ty = pcrQbType(p); return ty.rook && LEAGUE.year === pcr.yr0 ? ty.rook : ty.start;
}
function pcrPtGet(name, p) { const c = pcr.chem; return c && c[name] != null ? c[name] : pcrPtStart(p || (name === 'OL' ? 'OL' : (findPlayer(name) || {}).p)); }
function pcrPtLv(v) { const C = PCR_PT[pcr.pos].lv; let l = 0; for (let i = 1; i < C.length; i++) if (v >= C[i]) l = i; return l; }
function pcrChemAdd(p, d, game) {   // that man's trust in him moves (REPS in full; a game's marks capped a game, at his QB type's rates)
  if (!p || !d || !pcr) return;
  const name = p === 'OL' ? 'OL' : p.name, c = pcr.chem || (pcr.chem = {}), was = pcrPtGet(name, p), ty = pcr.pos === 'WR' && p !== 'OL' ? pcrQbType(p) : null;
  let v = d * (ty ? (d > 0 ? ty.gain : ty.loss) : 1);
  if (game) { const G = pcr.g, cap = PCR_PT[pcr.pos].cap; if (!G) return;
    if (v > 0) { v = Math.min(v, Math.max(0, cap - (G.ptUp || 0))); G.ptUp = (G.ptUp || 0) + v; } else { v = Math.max(v, -Math.max(0, cap - (G.ptDn || 0))); G.ptDn = (G.ptDn || 0) - v; } }
  c[name] = Math.max(0, Math.min(100, was + v));
  if (pcr.pos === 'WR' && !pcr.ptMs && pcrPtLv(c[name]) >= 2 && pcrPtLv(was) < 2) { pcr.ptMs = 1; (pcr.msQ2 || (pcr.msQ2 = [])).push(PCR.pt.ms); }
}
function pcrPtMark(id) {   // (pcrGrMark, pcrPtCtx) one mark into position trust: a receiver's = his QB's, a QB's = the man the ball went to and his line
  const G = pcr.g, T = PCR_PT[pcr.pos]; if (!G || !T || pcr.col || !pcrPtLive() || !pcrGameOn()) return;
  if (pcr.pos === 'WR') {
    let k = id;
    if (id === 'catch') k = G.grThS > 0 && G.grThS < PCR.gr.covYd ? 'contest' : G.d3 || FIELD - los <= T.redYd * YL ? 'catch3' : 'catch';
    else if (id === 'routeBad') k = G.ptBad ? 'routeBadTo' : null;
    const v = k && T.marks[k]; if (v && qb && qb.src && qb.src !== pcrMe()) pcrChemAdd(qb.src, v, true);
  } else if (pcr.pos === 'QB') {
    if (T.line[id]) pcrChemAdd('OL', T.line[id], true);
    const v = T.marks[id]; if (v && tgt && tgt.src && tgt.src !== pcrMe()) pcrChemAdd(tgt.src, v, true);
  }
}
function pcrPtTick(G, r) {   // (pcrGrTick, a receiver's play, every step) working back to a scrambling QB, a block on the QB's run
  if (G.grThT < 0 && qb.scrambleAt != null && r.vx < -PCR.pt.wbV * YD) G.ptWB = 1;
  if (!G.ptQB && state === 'run' && runner === qb && !isRunPlay) for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.blockers && d.blockers.indexOf(r) >= 0) { G.ptQB = 1; break; } }
}
function pcrPtCtx(G, r) {   // (pcrGrPlay, a receiver's play) the QB's line this play: a sack or pick makes a blown route cost his trust; a pick off you, a scramble you worked back on, a block on his run
  const q = qb && qb.src, L = q ? pstRec(q) : null; G.ptBad = 0; if (!L) return;
  const sq = L.sq || 0, pi = L.pi || 0, same = G.ptQn === q.name, sk = same && sq > (G.ptSq || 0), pk = same && pi > (G.ptPi || 0);
  G.ptQn = q.name; G.ptSq = sq; G.ptPi = pi; G.ptBad = sk || pk ? 1 : 0;
  if (pk && tgt === r) pcrPtMark('pickOff');
  if (G.ptWB && playCatcher === r) pcrPtMark('workBack');
  if (G.ptQB) pcrPtMark('qbBlock');
}
function pcrPtGame(G) {   // (pcrGameDone, a QB's game) a starting receiver he never found for ignN games loses trust and wants the ball (a press question)
  if (pcr.pos !== 'QB' || !G || G.out) return; const T = PCR_PT.QB, R = ROSTER[season.team] || [], ig = pcr.ign || (pcr.ign = {}); let n = 0;
  for (let i = 0; i < R.length && n < 3; i++) { const p = R[i]; if (p.group !== 'WR' || isOut(p)) continue; n++;
    const L = (PST[p.name] || { games: [] }).games.slice(-1)[0], none = !L || !(L.rc > 0);
    ig[p.name] = none ? (ig[p.name] || 0) + 1 : 0;
    if (ig[p.name] >= T.ignN) { ig[p.name] = 0; pcrChemAdd(p, T.ignT); pcr.wantBall = { name: p.name, yr: LEAGUE.year, wk: season.week }; } }
}
// the CPU QB's say (Career receiver only, 0 / no change anywhere else): his trust in every receiver, worked out once per QB a game and kept on the game's state (G.pt)
function pcrPtSet(G) {
  const q = qb && qb.src; if (!q || !G) return null;
  let S = G.pt; if (S && S.qb === q.name) return S;
  const me = pcrMe(), R = ROSTER[season.team] || [], O = PCR.pt.oth, ty = pcrQbType(q), K = PCR.pt.lvK, cnt = { WR: 0, TE: 0, RB: 0 };
  S = G.pt = { qb: q.name, ty, w: {}, mean: 0 }; let sum = 0, n = 0;
  for (let i = 0; i < R.length; i++) { const p = R[i]; if (cnt[p.group] == null || p === q) continue; const d = cnt[p.group]++;
    let v; if (p === me) v = pcrPtGet(q.name, q); else v = O.base + O.star * (p.stars || 0) + (d === 0 ? O.d0 : d === 1 ? O.d1 : 0) + Math.min(O.yrCap, O.yr * Math.min(yrsPro(p), yrsPro(q))) + (strHash(p.name + q.name) % O.hash) - O.hash / 2;
    const k = K[pcrPtLv(Math.max(0, Math.min(100, v)))] * (ty.low && pcrPtLv(v) < 3 ? ty.low : 1); S.w[p.name] = k; sum += k; n++; }
  S.mean = n ? sum / n : 0;
  for (const nm in S.w) S.w[nm] = (S.w[nm] - S.mean) * PCR.pt.tgtW;
  return S;
}
function pcrPtMineLv() { const q = qb && qb.src && qb.src !== pcrMe() ? qb.src : null; return q ? pcrPtLv(pcrPtGet(q.name, q)) : 1; }   // (the QB on the field's level for him; none = NORMAL)
function pcrPtPart(r) {   // a receiver's trust term in the CPU QB's score (no CALL FOR IT)
  const G = pcrWG(), S = pcrPtSet(G); if (!S || !r || !r.src) return 0;
  if (r.src !== pcrMe()) return S.w[r.src.name] || 0;
  const P = PCR.pt, lv = pcrPtMineLv(); let k = (P.lvK[lv] * (S.ty.low && lv < 3 ? S.ty.low : 1) - S.mean) * P.tgtW;
  if (lv >= 2 && down >= 3) k += P.third;
  if (lv >= 3 && FIELD - los <= PCR_PT.WR.redYd * YL) k += P.red;
  if (lv >= 3 && qb.scrambleAt != null) k += P.scr;
  if (lv >= 4 && G.frP === runPid) k += P.offRt;
  return k;
}
const pcrPtEarly = r => pcrWrAny() && !!r.src && r.src === pcrMe() && pcrPtMineLv() >= 2;   // (aiTarget: WARM = thrown before his break)
const pcrPtCold = (r, sep, openMin) => pcrWrAny() && !!r.src && r.src === pcrMe() && pcrPtMineLv() === 0 && sep < openMin * PCR.pt.coldOpen;   // (COLD: wide open only)
function pcrPtForce(b) {   // (aiTarget / cpu2Pick) HOT and up (a gunslinger from WARM): a contested ball to him is still thrown
  if (!b || !b.r || !pcrWrAny() || b.r.src !== pcrMe()) return false;
  const S = pcrPtSet(pcrWG()); return !!S && pcrPtMineLv() >= S.ty.force && b.sep >= PCR.pt.forceSep && b.crowd < 3;
}
function pcrPtReads(L) {   // (cpu2Plan) the read order: COLD = his man last, HOT and up = first; a QB with a trusted first receiver looks there first until his is earned
  if (!pcrWrAny() || !L.length) return;
  const me = pcrMe(), S = pcrPtSet(pcrWG()); let mi = -1; for (let i = 0; i < L.length; i++) if (L[i].src === me) mi = i;
  const lv = pcrPtMineLv();
  if (mi >= 0 && lv === 0) { L.push(L.splice(mi, 1)[0]); return; }
  if (mi >= 0 && lv >= 3) { L.unshift(L.splice(mi, 1)[0]); return; }
  if (!S) return; let bi = -1, bw = PCR.pt.firstW; for (let i = 0; i < L.length; i++) { const w = L[i].src && L[i] !== L[mi] ? S.w[L[i].src.name] || 0 : 0; if (w > bw) { bw = w; bi = i; } }
  if (bi > 0) L.unshift(L.splice(bi, 1)[0]);
}
function pcrPtThrowNote(r) {   // (pcrGrTick, the moment the CPU QB throws) a nod over him when trust sent it to you, a head shake when trust sent it elsewhere and you were open
  if (!pcrWrOn() || !tgt || !qb || !tgt.src) return; const P = PCR.pt, a = pcrPtPart(r);
  if (tgt === r) { if (a >= P.nodMin) popup(qb, 'TRUST', '#ffffff', undefined, true, true, { k: 'nod', c: '#2e8b57' }); return; }
  if (pcrPtPart(tgt) - a >= P.nodMin && pcrGrSep(r) >= PCR.gr.openYd) popup(qb, 'TRUST', '#ffffff', undefined, true, true, { k: 'shake', c: '#c0392b' });
}
// a QB's Career: his receivers' trust in him (a small contested-catch term, how soon they work back on a scramble) and his line's (seconds on a rusher's shed); 1 / 0 anywhere else
const pcrPtQbT = t => pcrQbOn() && pcrMine() && !!t && !!t.src && t.src !== pcrMe() ? (pcrPtGet(t.src.name, t.src) - 50) / 50 : 0;
const pcrPtFight = t => 1 + PCR.pt.fightK * pcrPtQbT(t);
const pcrPtReact = r => 1 - PCR.pt.reactK * pcrPtQbT(r);
const pcrPtLineS = () => pcrQbOn() && pcrMine() ? PCR.pt.lineS * (pcrPtGet('OL', 'OL') - 50) / 50 : 0;
function pcrRepsMan() {   // REPS: the QB he picked on the REPS card, else his partner
  const m = pcrPartner(); if (pcr.pos !== 'WR' || !pcr.repsWith) return m;
  return (ROSTER[season.team] || []).find(q => q.name === pcr.repsWith && q.group === 'QB' && !isOut(q)) || m;
}
function pcrRepsNext() { const L = (ROSTER[season.team] || []).filter(q => q.group === 'QB' && !isOut(q)), m = pcrRepsMan(); if (L.length > 1) pcr.repsWith = L[(L.indexOf(m) + 1) % L.length].name; }
const pcrRepsQbs = () => pcr.pos === 'WR' && (ROSTER[season.team] || []).filter(q => q.group === 'QB' && !isOut(q)).length > 1;
function pcrPtRow(x, y) {   // (home) the man whose trust counts most: his face, his type word (a QB's), a pencil bar with the level ticks
  const m = pcrPartner(); if (!m) return; const v = pcrPtGet(m.name, m), C = PCR_PT[pcr.pos].lv, lv = pcrPtLv(v);
  if (m.face) drawAvatar(m.face, x + 16, y, 15);
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(pcr.pos === 'WR' ? 'QB TRUST' : `${m.short} TRUST`, x + 38, y - 8, 156, 18, 15, 1);
  ctx.fillStyle = RES.line; uiText(pcr.pos === 'WR' ? `${pcrQbType(m).n}  ${PCR_PT_LV[lv]}` : PCR_PT_LV[lv], x + 38, y + 10, 156, 16, 12, 1);
  pencilBar(x + 200, y - 9, 320, 18, v / 100, lv >= 3 ? 'green' : lv >= 1 ? 'yellow' : 'red', 16, 6);
  for (let i = 1; i < C.length; i++) { const tx = x + 200 + 320 * C[i] / 100; ctx.strokeStyle = v >= C[i] ? '#2e8b57' : RES.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, y - 13); ctx.lineTo(tx + 1, y + 13); ctx.stroke(); }
}
const pcrPtHome = () => { const m = pcr && pcr.pos && PCR_PT[pcr.pos] && pcrPartner(); return m ? pcrPtGet(m.name, m) : null; };
Object.assign(ICON.at, { nod: 'head', shake: 'head' });
Object.assign(DOODLE, {
  nod(ic, t) {   // a pencil head nodding (a dot face, an arc of chin strokes)
    const a = Math.sin(t * 9) * 0.25; ctx.save(); ctx.translate(0, a * 0.6);
    ddLine(ddEll(0, 0, 0.62, 0.7, 10, 0, Math.PI * 2), ddInk(ic.c), 0.09); ddLine([[-0.25, -0.1], [-0.2, -0.1]], ddInk(ic.c), 0.1); ddLine([[0.2, -0.1], [0.25, -0.1]], ddInk(ic.c), 0.1);
    ddLine(ddEll(0, 0.12, 0.28, 0.2, 6, 0.3, Math.PI - 0.3), ddInk(ic.c), 0.07); ctx.restore();
    ddLine([[0.9, -0.5], [0.9, 0.5]], ic.c, 0.07); ddLine([[0.75, 0.32], [0.9, 0.5], [1.05, 0.32]], ic.c, 0.07);
  },
  shake(ic, t) {   // a pencil head turning side to side, a flat mouth
    const a = Math.sin(t * 10) * 0.22; ctx.save(); ctx.translate(a, 0);
    ddLine(ddEll(0, 0, 0.62, 0.7, 10, 0, Math.PI * 2), ddInk(ic.c), 0.09); ddLine([[-0.25, -0.1], [-0.2, -0.1]], ddInk(ic.c), 0.1); ddLine([[0.2, -0.1], [0.25, -0.1]], ddInk(ic.c), 0.1);
    ddLine([[-0.22, 0.25], [0.22, 0.25]], ddInk(ic.c), 0.07); ctx.restore();
    ddLine([[-1.05, 0], [-0.8, -0.12], [-0.8, 0.12], [-1.05, 0]], ic.c, 0.06); ddLine([[1.05, 0], [0.8, -0.12], [0.8, 0.12], [1.05, 0]], ic.c, 0.06);
  },
});

// --- player career: press (the Post's question each week is about the player: PCR_PRESS in 00, need = pcrPressNeed, effects = pcrPressFx through the Post's own card and flow)
// pcr.prom = { id, yr, wk } a promise made to the press (can come back as a question), pcr.bet = { yr, wk } GUARANTEE A WIN, settled by that game (pcrBetSettle)
function pcrPressSlots(o) {
  const me = pcrMe(), g = gameOf(season.week) || gameOf(season.last), opp = g ? (g.h === season.team ? g.a : g.h) : null, m = pcrPartner();
  return Object.assign({ me: me ? me.short : 'He', team: pTeam(season.team), opp: opp && NFL[opp] ? pTeam(opp) : 'next week\'s team', coach: (STAFF[season.team] && STAFF[season.team].hc && STAFF[season.team].hc.name) || 'The coach', mate: m ? m.short : 'his QB', rival: pcr.rival ? pcr.rival.short : 'his rival' }, o || {});
}
function pcrPressNeed(e) {   // the question's need checked against what just happened: false = not this week, else its slots
  const me = pcrMe(), yr = LEAGUE.year, lg = pcr.lastG && pcr.lastG.yr === yr && pcr.lastG.wk === season.last ? pcr.lastG : null, n = e.need, O = PCR.off.press;
  if (!me || season.offseason) return false;
  if (n === 'any') return pcrPressSlots();
  if (n === 'big') return lg && lg.played && lg.gr >= O.bigGr ? pcrPressSlots() : false;
  if (n === 'win') return lg && lg.played && lg.win ? pcrPressSlots() : false;
  if (n === 'loss') return lg && lg.loss ? pcrPressSlots() : false;
  if (n === 'benched') return lg && lg.lost ? pcrPressSlots() : false;
  if (n === 'req') return pcr.req && pcr.req.stage !== 'ask' ? pcrPressSlots({ what: pcrReqMan(pcr.req) }) : false;
  if (n === 'td') return pcr.td && pcr.td.stage !== 'ask' ? pcrPressSlots() : false;
  if (n === 'deal') return (me.years || 1) <= 1 ? pcrPressSlots() : false;
  if (n === 'back') return pcr.backWk === season.week && pcr.backYr === yr ? pcrPressSlots() : false;
  if (n === 'rival') { const g = gameOf(season.week); return pcr.rival && g && (g.h === pcr.rival.team || g.a === pcr.rival.team) ? pcrPressSlots() : false; }
  if (n === 'blame') { const m = pcrPartner(); return m && pcrPtLive() && pcrPtLv(pcrPtGet(m.name, m)) === 0 ? pcrPressSlots() : false; }
  if (n === 'crit') return pcr.trust < O.critT ? pcrPressSlots() : false;
  if (n === 'race') { const R = pcrLevBase(); return R.why & LEV_CROWN ? pcrPressSlots() : false; }
  if (n === 'home') { const g = gameOf(season.week); return g && (g.h === pcr.home || g.a === pcr.home) && pcr.home !== season.team ? pcrPressSlots({ home: pTeam(pcr.home) }) : false; }
  if (n === 'exT') { const g = gameOf(season.week), o = g ? (g.h === season.team ? g.a : g.h) : null; return o && (pcr.exT || []).indexOf(o) >= 0 ? pcrPressSlots() : false; }
  if (n === 'rookie') return yr === pcr.yr0 && season.week >= O.rookWk ? pcrPressSlots() : false;
  if (n === 'want') { const w = pcr.wantBall, f = w && findPlayer(w.name); return w && w.yr === yr && f ? pcrPressSlots({ who: f.p.short || f.p.name, whoN: w.name }) : false; }
  if (n === 'comb') return yr === pcr.yr0 && pcr.comb ? pcrPressSlots() : false;
  if (n === 'prom') return pcr.prom && pcr.prom.yr === yr && season.week - pcr.prom.wk >= O.promWk ? pcrPressSlots({ said: pcr.prom.s || 'it' }) : false;
  return false;
}
function pcrPressRoll(r) {   // (postEventRoll in a Career) one question of the player's own a week at most
  const P = postS(), O = PCR.off.press; if (P.ev || postClock() - P.lastEv < O.gap || r() >= O.odds) return;
  const C = []; for (let i = 0; i < PCR_PRESS.length; i++) { const e = PCR_PRESS[i], sl = (!e.pos || e.pos === pcr.pos) && pcrPressNeed(e); if (sl) C.push([e, sl]); }
  if (!C.length) return;
  const c = rWeighted(r, C, x => x[0].w);
  P.ev = { id: c[0].id, pcr: 1, slots: c[1], yr: LEAGUE.year, wk: postWeek(), star: c[0].need === 'want' ? c[1].whoN : null, verb: c[0].verb || 'tab', born: postBuilding };
  P.lastEv = postClock();
  if (c[0].need === 'want') pcr.wantBall = null;
  if (c[0].need === 'prom') pcr.prom = null;
}
function pcrPressDef(E) { const d = PCR_PRESS.find(x => x.id === E.id); return d ? { title: d.title, body: d.body, opts: d.opts, verb: d.verb || 'tab', cat: d.cat || 'news', hl: d.hl, who: d.who } : null; }
// fx (an option's ['pcr', { ... }]): the old event keys t / c / cr / f / m / e (pcrEvApply), lev = a leverage nudge that fades, pt = trust with his partner (+ / -), rv = rivalry
// heat (settled in the rival game), bet = GUARANTEE A WIN on the next game, prom = a promise kept on pcr (s = what he said), qb = trust with the receiver who wants the ball
function pcrPressFx(fx, E, say) {
  pcrEvApply(fx);
  if (fx.lev) pcr.levN = (pcr.levN || 0) + fx.lev;
  if (fx.pt) { const m = pcrPartner(); if (m && pcrPtLive()) pcrChemAdd(m, fx.pt); }
  if (fx.qb && E.star) { const f = findPlayer(E.star); if (f && f.team === season.team) pcrChemAdd(f.p, fx.qb); }
  if (fx.rv && pcr.rival) pcr.rival.heat = (pcr.rival.heat || 0) + fx.rv;
  if (fx.bet) { pcr.bet = { yr: LEAGUE.year, wk: season.week }; say('The next game settles it.'); }
  if (fx.prom) pcr.prom = { id: E.id, yr: LEAGUE.year, wk: season.week, s: fx.prom };
  if (fx.t) say(fx.t > 0 ? 'The coach liked that.' : 'The coach did not like that.');
  if (fx.lev) say(fx.lev > 0 ? 'The front office took notice.' : 'The front office shrugged.');
  if (fx.f) say(fx.f > 0 ? 'The fans loved it.' : 'The fans were not happy.');
}
function pcrPressChips(fx, L) {   // (pcChipList with the extra tools) its stakes as arrows
  if (fx.t) L.push({ a: Math.sign(fx.t), t: 'COACH' }); if (fx.lev) L.push({ a: Math.sign(fx.lev), t: 'PULL' }); if (fx.f) L.push({ a: Math.sign(fx.f), t: 'FANS' });
  if (fx.pt || fx.qb) L.push({ a: Math.sign(fx.pt || fx.qb), t: pcr.pos === 'WR' ? 'QB' : 'TEAMMATE' }); if (fx.cr) L.push({ c: fx.cr }); if (fx.bet) L.push({ d: true, t: 'NEXT GAME' });
}
function pcrLastG(me, blue, red, G, s0) {   // (pcrGameDone) what the press asks about next: the result, his grade, a lost start, a return from injury
  const played = !!G && !G.out, hurt = !!me && !!me.inj && me.inj.weeks > 0, yr = LEAGUE.year;
  pcr.lastG = { yr, wk: season.week, played, win: blue > red, loss: blue < red, gr: played && G.gr && pcr.grLast ? pcr.grLast.p : 0, lost: !!s0 && !!me && !pcrStarts(me) };
  if (pcr.wasHurt && !hurt) { pcr.backYr = yr; pcr.backWk = season.week + 1; }
  pcr.wasHurt = hurt;
}
function pcrBetSettle(blue, red) {   // (pcrLevWeek) GUARANTEE A WIN: win = fans and leverage, loss = both drop; and a rivalry's heat
  const b = pcr.bet, O = PCR.off.press;
  if (b && b.yr === LEAGUE.year && blue !== red) { const w = blue > red ? 1 : -1; LEAGUE.fans = Math.max(0, Math.min(1, (LEAGUE.fans ?? 0.4) + w * O.betF)); pcr.levN = (pcr.levN || 0) + w * O.betL; pcrNews(w > 0 ? 'GUARANTEE DELIVERED' : 'GUARANTEE BROKEN'); }
  pcr.bet = null;
  const R = pcr.rival; if (R && R.heat && MATCH.opp === R.team && blue !== red) { LEAGUE.fans = Math.max(0, Math.min(1, (LEAGUE.fans ?? 0.4) + (blue > red ? 1 : -1) * R.heat * O.heatF)); R.heat = 0; }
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
function pcrCollegeOpen() { const F = pcrForm; pcrWorldNew(); F.stock = PCR.rec[F.rec].stock; F.trust0 = 0; F.col = { st: 0, school: pcrSchoolPick(), line: '', stay: PCR_COLLEGE.stay[Math.random() < 0.5 ? 0 : 1], qs: PCR_COLLEGE.ask.map((q, i) => i).filter(i => !PCR_COLLEGE.ask[i].need).sort(() => Math.random() - 0.5).slice(0, PCR.college.asks), ans: null, qt: 0 }; results.screen = 'pcrcollege';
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
function pcrColLine(kind) { const F = pcrForm, C = F.col, L = PCR_COLLEGE.drive[kind]; C.line = L[Math.floor(Math.random() * L.length)]; C.st++; C.qt = uiNow(); if (C.st === PCR.college.games + 1 && !C.cb) C.cb = pcbNew(F); menuSnd('tear', 0.8); autosaveSoon(true); }   // (the result line tears in; a key drive played or simmed is saved)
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
  if (pcbOn(F.col)) { results.screen = 'pcrcombine'; return; }   // (the combine comes before the first podium question)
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
  if (pcbOn(F.col)) { results.screen = 'pcrcombine'; return; }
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
// --- player career: the combine (after the last key drive, before the first podium question): a clipboard scorecard of events and position drills, each PLAY or SIM
// F.col.cb = { ev: { id: { v, g, sim } }, pos: { id: grade }, rv: { name, ev: { id: v } } (a made-up rival at his position), done, pot (the attribute a great showing
// lifts one step: applied in pcrStartTeam) }. Made when the last key drive ends (pcrColLine); a save past the drives without it skips the combine. His attributes
// set an event's range (PCR.combine.rng), his play picks the spot (q 0..1; SIM = the middle); g = his number against his position, moving draft stock by its weight.
// The dash, 3-cone, shuttle and the WR GAUNTLET run on the practice drill runner (PRAC_DRILLS unit 'car', self-stepped by pcbFieldTick), isolated like any drill;
// the weigh-in, bench, vertical and broad jump are played on this page with his own figure (PCB = the live one).
const PCR_COMB_POS = { QB: ['rings', 'onrun', 'pocket'], WR: ['routes', 'toetap', 'wrgaunt'],
  RB: ['gauntlet', 'rbblitz', 'bags'],   // (rbblitz = BLITZ PICKUP as the back, bags = weave, jump cut and hurdle a row of bags, then burst: ids for the RB career job, no drill yet)
  DL: ['duel'], CB: ['lockdown', 'pick'], S: ['lockdown', 'pick'], LB: ['angle'], K: ['ladder'], P: ['coffin'], KR: ['return'] };
const PCB_FIELD_EV = { forty: 'cb40', cone: 'cbcone', shuttle: 'cbshuttle' };   // (field events: their drill-runner ids)
const pcbOn = C => !!C && !!C.cb && !C.cb.done && !C.tryouts;
let PCB = null, PCB_RUN = null;   // (the page event being played; the field event / drill on the runner: { id, drill })
const PCB_AT = {};   // (id -> uiNow when its number landed: the pencil writes it in)
function pcbRound(id, v) { return id === 'bench' || id === 'broad' ? Math.round(v) : id === 'vert' ? Math.round(v * 2) / 2 : Math.round(v * 100) / 100; }
function pcbNew(F) {   // (the rival's numbers: his position's mean give or take, rolled once)
  const r = genRookie(F.pos, 0.5, 0, new Set([F.me.name])), M = PCR.combine.pos[F.pos] || PCR.combine.pos.WR, ev = {}, B = BODY_AVG[F.pos] || { ht: 74, wt: 210 };
  for (const id in M) ev[id] = pcbRound(id, M[id][0] + M[id][1] * (Math.random() + Math.random() - 1) * 1.2);
  ev.weigh = [Math.round(B.ht + Math.random() * 3 - 1.5), Math.round(B.wt + Math.random() * 16 - 8)];
  return { ev: {}, pos: {}, rv: { name: r.name, ev }, done: false, pot: null };
}
function pcbVal(id, q, me) {
  const [c, h, lo] = PCR.combine.rng[id](me.raw), worst = lo ? c + h : c - h, best = lo ? c - h : c + h;
  return pcbRound(id, worst + (best - worst) * Math.max(0, Math.min(1, q)));
}
const pcbPosK = (pos, id) => (PCR.combine.pos[pos] || PCR.combine.pos.WR)[id];
function pcbG(id, v, pos) { const [m, sd] = pcbPosK(pos, id), lo = PCR.combine.rng[id]({ spd: 8, str: 8, agi: 8 })[2], K = PCR.combine.gMax; return Math.max(-K, Math.min(K, (v - m) / sd * (lo ? -1 : 1))); }
function pcbFmt(id, v) {
  if (v == null) return '';
  if (id === 'weigh') return `${Math.floor(v[0] / 12)}-${v[0] % 12}  ${v[1]}`;
  if (id === 'bench') return `${v} REPS`;
  if (id === 'vert') return `${v} IN`;
  if (id === 'broad') return `${Math.floor(v / 12)} FT ${v % 12}`;
  return v.toFixed(2);
}
function pcbLand(id, q, sim) {   // an event's number lands on the scorecard: draft stock moves by how it compares
  const F = pcrForm, C = F.col.cb, me = F.me;
  if (id === 'weigh') C.ev.weigh = { v: [me.ht, me.wt], g: 0, sim: !!sim };
  else { const v = pcbVal(id, q, me), g = pcbG(id, v, F.pos); C.ev[id] = { v, g, sim: !!sim }; F.stock += PCR.combine.stock * pcbPosK(F.pos, id)[2] * g; }
  PCB_AT[id] = uiNow(); pcrSnd('pencil'); autosaveSoon(true);
}
function pcbDrillLand(id, grade, sim) { const F = pcrForm, C = F.col.cb; C.pos[id] = grade; if (sim) C.posSim = true; F.stock += PCR.combine.drill[grade] || 0; PCB_AT[id] = uiNow(); pcrSnd('pencil'); autosaveSoon(true); }
function pcbRows(F) {   // events, then his position's drills that exist
  const R = PCR.combine.ev.map(id => ({ id, ev: true })), D = PCR_COMB_POS[F.pos] || [];
  for (const id of D) { const d = PRAC_DRILLS.find(x => x.id === id); if (d) R.push({ id, ev: false, name: d.name }); }
  return R;
}
const pcbRowDone = (C, r) => r.ev ? !!C.ev[r.id] : !!C.pos[r.id];
function pcbNeed(need, C) {
  const E = C.ev, f = E.forty, b = E.bench;
  if (need === 'cbFast') return !!f && !f.sim && f.g >= 1;
  if (need === 'cbSlow') return !!f && f.g <= -1;
  if (need === 'cbWeak') return !!b && b.g <= -0.8;
  if (need === 'cbSim') return !!C.posSim || Object.keys(E).some(k => E[k].sim);
  if (need === 'cbStar') return !!C.pot;
  return false;
}
function pcbDone() {   // DONE: the potential step for a great showing, the podium questions drawn again (combine questions join the draw), on to the PRESS INTERVIEW
  const F = pcrForm, C = F.col, cb = C.cb, K = PCR.combine; let n = 0, w = 0, s = 0, top = null;
  for (const id of K.ev) { const e = cb.ev[id]; if (!e || e.sim || id === 'weigh') continue; const k = pcbPosK(F.pos, id)[2]; n++; w += k; s += k * e.g; if (!top || e.g * k > top[1]) top = [id, e.g * k]; }
  if (n >= K.potMin && w > 0 && s / w >= K.potG) { const a = PCR.pos[F.pos].arch[F.arch].w; cb.pot = Object.keys(a).sort((x, y) => a[y] - a[x])[0]; }
  cb.done = true;
  C.qs = PCR_COLLEGE.ask.map((q, i) => i).filter(i => !PCR_COLLEGE.ask[i].need || pcbNeed(PCR_COLLEGE.ask[i].need, cb)).sort(() => Math.random() - 0.5).slice(0, PCR.college.asks);
  C.ans = null; C.qt = uiNow(); results.screen = 'pcrcollege'; autosaveSoon(true);
}
function pcbStandIn(F) {   // (a drill's Career stand-in, as a key drive's: pcrDrillCast / the receiver code read it; dropped when the drill ends)
  const sig = PCR.pos[F.pos].arch[F.arch].sig;
  return { col: true, cb: true, pos: F.pos, arch: F.arch, rec: F.rec, name: F.me.name, face: F.me.face, school: F.col.school, trust: PCR.game.trust0 + (F.trust0 || 0),
    perks: PCR.perks[sig] ? { [sig]: 1 } : {}, slot: PCR.perks[sig] ? [sig] : [], chem: {}, coins: 0, g: { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: false, cont: false } };
}
function pcbRun(id, drill) {   // PLAY on the field: his copy on his own team's roster (a guest slot, put back by endExhibition), the drill runner, isolated
  const F = pcrForm, d = PRAC_DRILLS.find(x => x.id === (drill ? id : PCB_FIELD_EV[id])); if (!d) return;
  PCB_RUN = { id, drill: !!drill }; pcr = pcbStandIn(F);
  if (!pracDrillBegin('off', 'quick', [d], null, true, () => { const k = exhibition.saved.you; wsGuestOn(k, pcrColTeam(F.col.school, k, Object.assign({}, F.me))); })) { PCB_RUN = null; pcr = null; }
}
function pcbDrillDone(P, grade) {   // (pcrDrillDone while PCB_RUN: back on the scorecard)
  const R = PCB_RUN; PCB_RUN = null; pcr = null; results.screen = 'pcrcombine';
  if (!R || !pcrForm || !pcrForm.col || !pcrForm.col.cb) return;
  if (R.drill) pcbDrillLand(R.id, grade, false);
  else if (P.cbQ == null) pcbLand(R.id, 0.5, true);   // (left before the end: counted as a sim)
  else pcbLand(R.id, P.cbQ, false);
}
// the page: a clipboard on wood. Columns: event, his number, arrows, the scout's word, the rival's number, PLAY / SIM
const PCB_UI = { clip: { x: 220, y: 18, w: 820, h: 684 }, row0: 176, rowH: 46, cols: { name: 266, you: 522, arr: 594, note: 666, rv: 806 } };
const PCB_PLAY = pcrRects(i => ({ x: 856, y: PCB_UI.row0 + i * PCB_UI.rowH - 20, w: 66, h: 40 })), PCB_SIM = pcrRects(i => ({ x: 928, y: PCB_UI.row0 + i * PCB_UI.rowH - 20, w: 64, h: 40 }));
const PCB_BG = { c: null, pad: -1, dk: null };
function pcbBg() {   // (the wood, baked PAD-wide once a PAD / dark mode)
  const B = PCB_BG; if (!B.c || B.pad !== PAD || B.dk !== darkOn()) { B.pad = PAD; B.dk = darkOn();
    if (B.c) B.c.width = B.c.height = 0;
    B.c = ctxBake(-PAD, 0, W + 2 * PAD, H, () => { ctx.fillStyle = '#b5844f'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); ctx.strokeStyle = 'rgba(80,45,15,0.25)'; ctx.lineWidth = 2;
      for (let k = 0; k < 26; k++) { const y = 12 + k * 28; ctx.beginPath(); ctx.moveTo(-PAD, y); ctx.bezierCurveTo(300, y + 10 * Math.sin(k), 900, y - 10 * Math.cos(k * 1.7), W + PAD, y + 4); ctx.stroke(); } }); }
  ctx.drawImage(B.c, B.c._x, B.c._y, B.c._w, B.c._h);
}
function pcbClip(x, y, w, h) {   // the PHYSICALS clipboard: board, paper, the metal clip
  ctx.save(); ctx.fillStyle = 'rgba(40,25,5,0.35)'; ctx.fillRect(x + 6, y + 8, w, h);
  ctx.fillStyle = DL_LOOK.board; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#6b4a24'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = RES.bright; ctx.fillRect(x + 22, y + 34, w - 44, h - 52); ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(x + 22, y + 34, w - 44, h - 52);
  ctx.fillStyle = '#9aa3ab'; ctx.fillRect(x + w / 2 - 70, y + 12, 140, 40); ctx.strokeStyle = '#5d656c'; ctx.strokeRect(x + w / 2 - 70, y + 12, 140, 40);
  ctx.restore();
}
function pcrCombineDraw() {
  const F = pcrForm, C = F && F.col && F.col.cb; if (!C) { results.screen = F && F.col ? 'pcrcollege' : 'start'; return; }
  uiModal(); pcbBg();
  if (PCB) { pcbStageDraw(F); return; }
  const U = PCB_UI, X = U.cols, B = U.clip, now = uiNow(), rows = pcbRows(F);
  pcbClip(B.x, B.y, B.w, B.h);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('THE COMBINE', B.x + 250, 84, 360, 40, 32, 1);
  { const sx = B.x + B.w - 290, sy = 70;   // (draft stock: the college page's bar)
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(sx, sy, 240, 14); ctx.fillStyle = IN_GAME_PAPER.blue; ctx.fillRect(sx, sy, 240 * Math.max(0, Math.min(1, F.stock)), 14);
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('DRAFT STOCK', sx, sy + 30, 240, 20, 15, 1); }
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('EVENT', X.name, 134, 200, 20, 15, 1);
  ctx.textAlign = 'center'; uiText('YOU', X.you, 134, 120, 20, 15, 1); uiText(String(C.rv.name).toUpperCase(), X.rv - 10, 134, 120, 20, 13, 1);
  ctx.strokeStyle = 'rgba(120,140,190,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(B.x + 30, 150); ctx.lineTo(B.x + B.w - 30, 150); ctx.stroke();
  let all = true;
  rows.forEach((r, i) => {
    const y = U.row0 + i * U.rowH, done = pcbRowDone(C, r), age = PCB_AT[r.id] != null ? (now - PCB_AT[r.id]) / 1000 / PCR.combine.land : 1, a = Math.max(0, Math.min(1, age));
    if (a < 1) menuMoving = true;
    if (!done) all = false;
    if (i === PCR.combine.ev.length) { ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(B.x + 30, y - U.rowH / 2); ctx.lineTo(B.x + B.w - 30, y - U.rowH / 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(120,140,190,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(B.x + 30, y + U.rowH / 2); ctx.lineTo(B.x + B.w - 30, y + U.rowH / 2); ctx.stroke();
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(r.ev ? PCR_COLLEGE.evName[r.id] : r.name, X.name, y, 196, 30, 18, 1);
    if (r.ev) { const rv = C.rv.ev[r.id]; ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText(pcbFmt(r.id, rv), X.rv, y, 88, 26, 16, 1); }
    if (done) {
      ctx.save(); ctx.beginPath(); ctx.rect(X.you - 62, y - 22, 124 * a + (a >= 1 ? 1000 : 0), 44); ctx.clip();   // (the pencil writes it in)
      if (r.ev) { const e = C.ev[r.id]; ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'center'; uiText(pcbFmt(r.id, e.v), X.you, y, 120, 30, 19, 1); }
      else { const g = C.pos[r.id], col = { gold: '#e1b12c', silver: '#a7b0b8', bronze: '#b0703a' }[g] || '#999';
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X.you - 40, y, 11, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
        ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'left'; uiText(g.toUpperCase(), X.you - 22, y, 100, 26, 16, 1); }
      ctx.restore();
      if (r.ev && r.id !== 'weigh' && a > 0.5) { const e = C.ev[r.id];
        pcrArrows(X.arr, y, e.g * 1.5);
        ctx.fillStyle = e.sim ? RES.dim : e.g >= 0.8 ? '#2e8b57' : e.g <= -0.8 ? '#c0392b' : '#2b2b2b'; ctx.textAlign = 'left';
        uiText(e.sim ? 'SIM' : PCR_COLLEGE.note[r.id][e.g >= 0.8 ? 0 : e.g <= -0.8 ? 2 : 1], X.note, y, 96, 26, 14, 1); }
    } else { menuBtn(PCB_PLAY(i), 'PLAY', IN_GAME_PAPER.green, 16); menuBtn(PCB_SIM(i), 'SIM', RES.bright, 16); }
  });
  if (all) menuBtn(MENU_NEXT, 'DONE', IN_GAME_PAPER.green);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (homeLeave) drawLeaveBox('career');
}
function pcrCombineClick(p) {
  const F = pcrForm, C = F && F.col && F.col.cb; if (!C) return;
  if (PCB) { pcbStageClick(p); return; }
  if (inBtn(p, BACK_BTN)) { homeLeave = true; return; }
  const rows = pcbRows(F);
  if (rows.every(r => pcbRowDone(C, r))) { if (inBtn(p, MENU_NEXT)) pcbDone(); return; }
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; if (pcbRowDone(C, r)) continue;
    if (inBtn(p, PCB_SIM(i))) { if (r.ev) pcbLand(r.id, 0.5, true); else pcbDrillLand(r.id, 'silver', true); return; }
    if (inBtn(p, PCB_PLAY(i))) { if (!r.ev) pcbRun(r.id, true); else if (PCB_FIELD_EV[r.id]) pcbRun(r.id, false); else pcbStart(r.id); return; }
  }
}
// the draft-day card's combine line (his 40 and vertical)
function pcbCardLine(x, y) {
  const E = pcr && pcr.comb && pcr.comb.ev; if (!E || (!E.forty && !E.vert)) return;
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(`40 YD ${E.forty ? pcbFmt('forty', E.forty.v) : '-'}   VERT ${E.vert ? pcbFmt('vert', E.vert.v) : '-'}`, x, y, 360, 20, 15, 1);
}
// --- player career: combine page events (weigh-in, bench, vertical, broad jump): one press held and let go, never mashed
// PCB = { id, ph (phase), t0 (s, uiNow), q (0..1 once fin), fin, ... }; holds come from Space / a finger (main) and A / D or the arrow keys, or the two side pads on a
// phone (L / R: the bench bar's tilt). A finger is held from its press to its pointerup, pointercancel, lostpointercapture or the last touchend; a key to its keyup or blur.
const PCB_KEYS = { Space: 'main', KeyA: 'L', ArrowLeft: 'L', KeyD: 'R', ArrowRight: 'R' };
const PCB_PADS = { L: { x: 150, y: 470, w: 120, h: 110 }, R: { x: 1010, y: 470, w: 120, h: 110 } };   // (the bench's tilt pads, phones)
const PCB_RACK = { x: 520, y: 616, w: 240, h: 76 };
const PCBH = { n: { main: 0, L: 0, R: 0 }, ptr: new Map(), kb: {} };
const PCB_SEEN_KEY = 'pocketPasser.pcrCombSeen';
function pcbSeen(id) { try { return !!JSON.parse(localStorage.getItem(PCB_SEEN_KEY) || '{}')[id]; } catch (e) { return false; } }
function pcbSeenSet(id) { try { const o = JSON.parse(localStorage.getItem(PCB_SEEN_KEY) || '{}'); o[id] = 1; localStorage.setItem(PCB_SEEN_KEY, JSON.stringify(o)); } catch (e) {} }
const pcbLive = () => !!PCB && !PCB.fin && !!results && results.screen === PCB.scr && !settingsOpen && !slotUI && !homeLeave && !pcrPop;
const pcbTri = u => { const m = u % 2; return m < 1 ? m : 2 - m; };   // (0 -> 1 -> 0 over two units)
function pcbStart(id, scr) {
  PCB = { id, scr: scr || 'pcrcombine', ph: id === 'weigh' ? 'run' : id === 'bench' ? 'up' : 'ready', t0: uiNow() / 1000, lt: 0, q: null, fin: false, fs: 0, reps: 0, tilt: 0, tip: 0, fig: null, seen: pcbSeen(id) };
  pcbAllUp();
}
function pcbFin(E, q) { E.fin = true; E.q = Math.max(0, Math.min(1, q)); E.ft = uiNow(); pcbSeenSet(E.id); pcbAllUp(); menuSnd('marker', 0.8); }
function pcbSet(z, down, code) {
  if (code) { if (down) PCBH.kb[code] = 1; else { if (!PCBH.kb[code]) return; delete PCBH.kb[code]; } }
  const n = PCBH.n; if (down) { if (n[z]++ === 0) pcbInput(z, true); } else if (n[z] > 0 && --n[z] === 0) pcbInput(z, false);
}
function pcbAllUp() { const n = PCBH.n; PCBH.ptr.clear(); for (const k in PCBH.kb) delete PCBH.kb[k]; for (const z in n) if (n[z] > 0) { n[z] = 0; pcbInput(z, false); } }
function pcbInput(z, down) {   // a hold starts / ends (L / R only steer the bench bar, read in pcbStep)
  const E = PCB; if (!E || E.fin) return;
  pcbStep(); if (E.fin || z !== 'main') return;
  const t = uiNow() / 1000, a = t - E.t0, K = PCR.combine;
  if (E.id === 'vert') {
    if (down && E.ph === 'ready') { E.ph = 'load'; E.t0 = t; }
    else if (!down && E.ph === 'load') { E.pw = pcbTri(a / K.jump.cyc); E.ph = 'air'; E.t0 = t; E.tip = 1; }
    else if (down && E.ph === 'air' && E.sl == null) E.sl = Math.max(0, 1 - Math.abs(a - K.jump.air / 2) / K.jump.slap);   // (the slap at the peak)
  } else if (E.id === 'broad') {
    const B = K.broad;
    if (down && E.ph === 'ready') { E.ph = 'power'; E.t0 = t; E.msg = null; }
    else if (!down && E.ph === 'power') { E.pw = pcbTri(a / B.cyc); E.ph = 'angle'; E.t0 = t; E.tip = 1; }
    else if (down && E.ph === 'angle') { E.ang = 20 + 45 * pcbTri(a / B.ang); E.dk = E.pw * Math.max(0, 1 - Math.pow((E.ang - B.best) / B.wide, 2)); E.ph = 'air'; E.t0 = t; E.tip = 2; }
    else if (down && E.ph === 'air' && !E.stuck && !E.early) { if (a >= B.air - B.stick && a <= B.air + B.late) E.stuck = true; else if (a < B.air - B.stick) E.early = true; }
  } else if (E.id === 'rehab') {
    const R = PCR.off.inj, J = R.jog;
    if (down && E.ph === 'ready') { E.ph = 'band'; E.t0 = t; }
    else if (!down && E.ph === 'band') { E.s1 = Math.max(0, 1 - Math.abs(Math.min(1, a / R.band.s) - R.band.mark) / (R.band.win * 3.5)); E.ph = 'jog'; E.t0 = t; E.hits = []; }
    else if (down && E.ph === 'jog') { const i = Math.min(J.n - 1, Math.max(0, Math.round(a / J.gap) - 1)), d = Math.abs(a - (i + 1) * J.gap); if (E.hits[i] == null) E.hits[i] = d <= J.good ? 1 : d <= J.ok ? 0.5 : 0; }
  } else if (E.id === 'bench') {
    const P = K.bench;
    if (down && E.ph === 'up') { E.ph = 'down'; E.t0 = t; }
    else if (!down && E.ph === 'down') { const pr = a / P.down, win = Math.max(P.winMin, P.win - E.reps * P.winDrop); E.cnt = pr >= P.early && a <= P.down + win; E.ph = 'press'; E.t0 = t; E.p0 = Math.min(1, pr); E.tip = 1; }
  }
}
function pcbStep() {   // the clock's part of a page event (called by its draw and its input)
  const E = PCB; if (!E || E.fin) return;
  const t = uiNow() / 1000, dt = E.lt ? Math.min(0.1, Math.max(0, t - E.lt)) : 0, a = t - E.t0, K = PCR.combine; E.lt = t;
  if (E.id === 'weigh') { if (a >= K.weigh) pcbFin(E, 0.5); return; }
  if (E.id === 'rehab') { const R = PCR.off.inj, J = R.jog;
    if (E.ph === 'band' && a > R.band.s + 0.4) { E.s1 = 0; E.ph = 'jog'; E.t0 = t; E.hits = []; }   // (held past the end: the band slips)
    else if (E.ph === 'jog') { for (let i = 0; i < J.n; i++) if (E.hits[i] == null && a > (i + 1) * J.gap + J.ok) E.hits[i] = 0;
      if (E.hits.length >= J.n && a > J.n * J.gap + J.ok) { let s = 0; for (let i = 0; i < J.n; i++) s += E.hits[i] || 0; pcbFin(E, 0.5 * (E.s1 || 0) + 0.5 * s / J.n); } }
    return; }
  if (E.id === 'vert') { const J = K.jump;
    if (E.ph === 'air' && a >= J.air) { E.ph = 'land'; E.t0 = t; } else if (E.ph === 'land' && a >= J.land) pcbFin(E, 0.7 * E.pw + 0.3 * (E.sl || 0)); return; }
  if (E.id === 'broad') { const B = K.broad;
    if (E.ph === 'air' && a > B.air && (E.stuck || E.early)) { E.ph = 'land'; E.t0 = t; }
    else if (E.ph === 'air' && a > B.air + B.late) { E.ph = 'sat'; E.t0 = t; }   // (late: he falls back and sits, a scratch)
    else if (E.ph === 'land' && a > 0.6) pcbFin(E, E.dk * (E.early ? B.early : 1));
    else if (E.ph === 'sat' && a > 1.2) { if (E.fs < K.fs) { E.fs++; E.ph = 'ready'; E.t0 = t; E.tip = 0; E.stuck = E.early = false; E.msg = 'SCRATCH'; } else pcbFin(E, E.dk * 0.4); }
    return; }
  if (E.id === 'bench') { const P = K.bench, live = E.ph === 'down' || E.ph === 'press' || E.ph === 'up';
    if (live && E.reps > 0) { const dir = E.reps % 2 ? 1 : -1, n = PCBH.n; E.tilt += (P.tilt * (0.3 + E.reps / P.n) * dir + P.fix * ((n.L > 0 ? 1 : 0) - (n.R > 0 ? 1 : 0))) * dt; }
    if (live && Math.abs(E.tilt) > P.tiltMax) { E.ph = 'fail'; E.t0 = t; return; }
    if (E.ph === 'down' && a > P.down + Math.max(P.winMin, P.win - E.reps * P.winDrop)) { E.ph = 'fail'; E.t0 = t; }   // (held past the window: it sinks, the spotter lifts it)
    else if (E.ph === 'press' && a >= P.up * (E.cnt ? 1 : E.p0)) { if (E.cnt) E.reps++; E.ph = 'up'; E.t0 = t; if (E.reps >= P.n) pcbFin(E, 1); }
    else if (E.ph === 'fail' && a > 1.3) pcbFin(E, E.reps / P.n);
  }
}
function pcbFigs(E) {   // (his figure baked standing and with his arms up, once an event: transformed for crouch / jump / lying)
  if (E.fig) return E.fig;
  const m = pcrForm ? pcrForm.me : pcrMe(), keep = Object.assign({}, TEAMS.off), c0 = clock, out = {};
  Object.assign(TEAMS.off, makeKit(pcrForm ? MATCH.you : season.team, 'home'));
  try {
    for (const up of [false, true]) {
      const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: m.look, gear: gearFill(m, m.group), gearY: gearY(m) }); p.faceShow = p.face; p.armsUp = up; clock = 0;
      out[up ? 'up' : 'st'] = ctxBake(0, 0, 200, 300, () => { ctx.save(); ctx.translate(100, 270); ctx.scale(2, 2); drawPlayer(p); ctx.restore(); });
    }
  } finally { clock = c0; Object.assign(TEAMS.off, keep); }
  fpsQuiet(); return (E.fig = out);
}
function pcbFigAt(c, fx, fy, sq, rot) { ctx.save(); ctx.translate(fx, fy); if (rot) ctx.rotate(rot); ctx.scale(1, sq || 1); ctx.drawImage(c, -100, -270, 200, 300); ctx.restore(); }   // (fx, fy = his feet)
function pcbPrompt(id, step, x, y, now) {   // the event's one line; the first time on this account, the ghost hand / key does it too
  const L = PCR_COLLEGE.tips[id] || [], txt = L[Math.min(step, L.length - 1)]; if (!txt) return;
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(txt.toUpperCase(), x, y, 600, 30, 24, 1);
  if (PCB && !PCB.seen && typeof coldPrompt === 'function') { try { coldPrompt(coldTouch() ? 'press' : 'keys', { x, y: y + 70 }, { t: now / 1000, keys: ['Space'], hold: step === 0 && id !== 'weigh' }); } catch (e) {} }
}
function pcbStageDraw(F) {
  const E = PCB, K = PCR.combine; pcbStep(); menuMoving = true;
  const now = uiNow(), t = now / 1000, a = t - E.t0, fig = pcbFigs(E);
  pcbClip(140, 70, 1000, 540);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(PCR_COLLEGE.evName[E.id], W / 2, 136, 600, 36, 30, 1);
  const gx = 640, gy = 540;   // (his feet on the paper)
  ctx.strokeStyle = 'rgba(60,60,60,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(190, gy); ctx.lineTo(1090, gy); ctx.stroke();
  if (E.id === 'weigh') pcbWeighDraw(E, fig, gx, gy, a, F.me);
  else if (E.id === 'vert') pcbVertDraw(E, fig, gx, gy, a);
  else if (E.id === 'broad') pcbBroadDraw(E, fig, gy, a);
  else if (E.id === 'bench') pcbBenchDraw(E, fig, gy, a, F.me);
  if (E.msg) { ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; uiText(E.msg, W / 2, 230, 400, 30, 26, 1); }
  if (E.fin) {
    const v = E.id === 'weigh' ? [F.me.ht, F.me.wt] : pcbVal(E.id, E.q, F.me);
    ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'center'; uiText(pcbFmt(E.id, v), W / 2, 186, 400, 40, 34, 1);
    menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.green);
  } else pcbPrompt(E.id, E.tip, W / 2, 186, now);
  if (!E.fin && E.id === 'bench' && E.ph === 'up' && E.reps > 0) menuBtn(PCB_RACK, 'RACK IT', RES.bright, 20);
  if (!E.fin && E.id === 'bench' && coldTouch()) for (const k of ['L', 'R']) { const b = PCB_PADS[k], on = PCBH.n[k] > 0;
    ctx.fillStyle = on ? 'rgba(63,138,90,0.35)' : 'rgba(255,255,255,0.5)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, d = k === 'L' ? -1 : 1; ctx.fillStyle = RES.line; ctx.beginPath(); ctx.moveTo(cx + d * 26, cy); ctx.lineTo(cx - d * 14, cy - 24); ctx.lineTo(cx - d * 14, cy + 24); ctx.closePath(); ctx.fill(); }
}
function pcbStageClick(p) {
  const E = PCB; if (!E) return;
  if (E.fin) { if (inBtn(p, MENU_NEXT)) { const id = E.id, q = E.q; PCB = null; pcbLand(id, q, false); } return; }
  if (E.id === 'bench' && E.ph === 'up' && E.reps > 0 && inBtn(p, PCB_RACK)) pcbFin(E, E.reps / PCR.combine.bench.n);
}
const pcbOnBtn = p => !!PCB && ((PCB.fin && inBtn(p, MENU_NEXT)) || (PCB.id === 'bench' && PCB.ph === 'up' && PCB.reps > 0 && inBtn(p, PCB_RACK)));
function pcbWeighDraw(E, fig, gx, gy, a, me) {   // a tape runs up beside him, the needle swings and settles, the numbers are pencilled in
  const K = PCR.combine.weigh, up = Math.min(1, a / (K * 0.45)), sw = Math.max(0, a - K * 0.4), hp = 270 * me.ht / 80;
  ctx.fillStyle = '#d8d2c4'; ctx.fillRect(gx - 70, gy - 10, 140, 14); ctx.strokeStyle = '#555'; ctx.strokeRect(gx - 70, gy - 10, 140, 14);   // (the scale's plate)
  pcbFigAt(fig.st, gx, gy - 10);
  const tx = gx + 110, th = hp * up; ctx.fillStyle = '#f2d24c'; ctx.fillRect(tx, gy - th, 22, th); ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = 1.5; ctx.strokeRect(tx, gy - th, 22, th);
  ctx.beginPath(); for (let k = 0; k * 10 < th; k++) { ctx.moveTo(tx, gy - k * 10); ctx.lineTo(tx + (k % 4 ? 6 : 12), gy - k * 10); } ctx.stroke();
  const dx = gx - 240, dy = gy - 120, ang = -Math.PI / 2 + (me.wt / 300) * Math.PI * 1.6 * (1 - Math.exp(-sw * 3) * Math.cos(sw * 12)) * (sw > 0 ? 1 : 0);
  ctx.fillStyle = '#fffdf4'; ctx.beginPath(); ctx.arc(dx, dy, 60, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + Math.cos(ang) * 50, dy + Math.sin(ang) * 50); ctx.stroke();
  if (a > K * 0.8) { ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'center'; uiText(`${Math.floor(me.ht / 12)}-${me.ht % 12}`, tx + 11, gy - th - 24, 120, 24, 20, 1); uiText(`${me.wt} LB`, dx, dy + 84, 140, 24, 20, 1); }
}
function pcbVertDraw(E, fig, gx, gy, a) {   // the vane stand: he loads, jumps and slaps the highest vane he reaches; the vanes he hit swing away
  const J = PCR.combine.jump, base = gy - 330, N = J.vanes;
  ctx.strokeStyle = '#444'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(gx + 90, gy); ctx.lineTo(gx + 90, base - N * 12 - 10); ctx.stroke();
  const reach = E.ph === 'air' || E.ph === 'land' || E.fin ? Math.round(N * (0.7 * (E.pw || 0) + 0.3 * (E.sl || 0))) : 0, hitT = E.ph === 'air' ? a - J.air / 2 : 1;
  for (let i = 0; i < N; i++) { const y = base - i * 12, hit = i < reach && hitT > 0, sw = hit ? Math.min(1.2, (hitT + 0.3) * 4) : 0;
    ctx.save(); ctx.translate(gx + 90, y); ctx.rotate(-sw); ctx.fillStyle = i % 2 ? '#e74c3c' : '#f2f2f2'; ctx.fillRect(-70, -4, 70, 8); ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.strokeRect(-70, -4, 70, 8); ctx.restore(); }
  let sq = 1, z = 0, up = false;
  if (E.ph === 'load') { const m = pcbTri(a / J.cyc); sq = 1 - 0.18 * m; pcbMeter(gx - 240, gy - 260, m); }
  else if (E.ph === 'air') { const u = a / J.air, h = 4 * u * (1 - u); z = h * (60 + 140 * (E.pw || 0)); up = u > 0.3 && u < 0.75; }
  else if (E.ph === 'land') sq = 1 - 0.12 * Math.max(0, 1 - a / J.land);
  pcbFigAt(up ? fig.up : fig.st, gx, gy - z, sq);
}
function pcbMeter(x, y, m) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, y, 36, 220); ctx.fillStyle = m > 0.9 ? '#2e8b57' : '#e1a01b'; ctx.fillRect(x, y + 220 * (1 - m), 36, 220 * m); ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.strokeRect(x, y, 36, 220); ctx.beginPath(); ctx.moveTo(x - 6, y + 22); ctx.lineTo(x + 42, y + 22); ctx.stroke(); }
function pcbBroadDraw(E, fig, gy, a) {   // power, then angle, then a press to stick it; late = he falls back and sits, a scratch
  const B = PCR.combine.broad, x0 = 300, px = 560;
  ctx.fillStyle = '#e9e1cc'; ctx.fillRect(x0, gy, 760, 10); ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k <= 12; k++) { ctx.moveTo(x0 + k * 60, gy); ctx.lineTo(x0 + k * 60, gy + 10); } ctx.stroke();
  let fx = x0, z = 0, rot = 0, sq = 1;
  if (E.ph === 'power') { const m = pcbTri(a / B.cyc); pcbMeter(200, gy - 260, m); sq = 1 - 0.15 * m; }
  else if (E.ph === 'angle') { const ang = 20 + 45 * pcbTri(a / B.ang), r = ang * Math.PI / 180; ctx.strokeStyle = '#2a62b0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, gy - 60); ctx.lineTo(x0 + Math.cos(r) * 140, gy - 60 - Math.sin(r) * 140); ctx.stroke(); }
  else if (E.ph === 'air' || E.ph === 'land' || E.ph === 'sat' || E.fin) {
    const u = E.ph === 'air' ? Math.min(1, a / B.air) : 1, d = px * (E.dk || 0); fx = x0 + d * u; z = 4 * u * (1 - u) * (40 + 120 * Math.sin((E.ang || 40) * Math.PI / 180));
    if (E.ph === 'sat' || (E.fin && !E.stuck && !E.early)) { rot = -0.9 * Math.min(1, (E.ph === 'sat' ? a : 1) * 3); sq = 0.85; }
    else if (E.early && E.ph !== 'air') rot = 0.25;
    if (E.ph !== 'air') { ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, gy - 6); ctx.lineTo(fx, gy + 16); ctx.stroke(); }   // (the mark)
  }
  pcbFigAt(fig.st, fx, gy - z, sq, rot);
}
function pcbBenchDraw(E, fig, gy, a, me) {   // he lies on the bench: hold to lower, let go inside the window to drive it; the bar tilts as he tires
  const P = PCR.combine.bench, bx = 640, by = gy - 70, sh = bx - 190 * 0.72 + 30, fat = E.reps / P.n;
  ctx.fillStyle = '#5b4a3a'; ctx.fillRect(bx - 230, by, 340, 18); ctx.fillRect(bx - 200, by + 18, 14, gy - by - 18); ctx.fillRect(bx + 80, by + 18, 14, gy - by - 18);   // the bench
  pcbFigAt(fig.st, bx + 60, by - 4, 1, -Math.PI / 2);   // (lying, head to the left)
  let ext = 1;
  if (E.ph === 'down') ext = Math.max(0, 1 - a / P.down);
  else if (E.ph === 'press') ext = (1 - E.p0) + E.p0 * Math.min(1, a / (P.up * (E.cnt ? 1 : E.p0)));
  else if (E.ph === 'fail') ext = Math.min(1, Math.max(0, a - 0.5) / 0.6);
  const shake = Math.sin(a * 40) * 3 * fat, barY = by - 30 - 110 * Math.min(1, ext) + shake, rot = E.tilt * 0.3, skin = (me.look && me.look.skin) || '#c68642';
  ctx.strokeStyle = skin; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sh, by - 20); ctx.lineTo(sh, barY); ctx.stroke();   // (his arms to the bar)
  ctx.save(); ctx.translate(sh, barY); ctx.rotate(rot);
  ctx.strokeStyle = '#777'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-230, 0); ctx.lineTo(230, 0); ctx.stroke();
  ctx.fillStyle = '#2b2b2b'; for (const s of [-1, 1]) { ctx.fillRect(s * 190 - 8, -34, 16, 68); ctx.fillRect(s * 210 - 6, -28, 12, 56); }
  ctx.restore();
  if (E.ph === 'fail') { ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(sh - 40, by - 260); ctx.lineTo(sh - 30, barY - 6); ctx.moveTo(sh + 40, by - 260); ctx.lineTo(sh + 30, barY - 6); ctx.stroke();
    ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText('SPOTTER', sh, by - 280, 200, 22, 18, 1); }
  if (E.ph === 'down') { const win = Math.max(P.winMin, P.win - E.reps * P.winDrop), u = Math.min(1, a / (P.down + win));   // (the window: a band at his chest)
    ctx.fillStyle = 'rgba(46,139,87,0.25)'; ctx.fillRect(sh + 120, by - 140, 24, 120); ctx.fillStyle = '#2e8b57'; ctx.fillRect(sh + 120, by - 40, 24, 20 * win / P.win + 4);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(sh + 114, by - 140 + 120 * u - 2, 36, 4); }
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(`${E.reps}`, bx + 300, by - 120, 120, 60, 56, 1);
}
canvas.addEventListener('pointerdown', e => {   // (a page event's hold: the real press, captured; 14's touch deferral lets it through while pcbLive)
  if (!pcbLive() || e.button !== 0) return;
  const p = pointerPos(e); if (pcbOnBtn(p)) return;   // (NEXT / RACK IT: an ordinary click)
  e.stopImmediatePropagation();
  try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  const z = PCB.id === 'bench' && coldTouch() ? (inBtn(p, PCB_PADS.L) ? 'L' : inBtn(p, PCB_PADS.R) ? 'R' : 'main') : 'main';
  if (PCBH.ptr.has(e.pointerId)) return;
  PCBH.ptr.set(e.pointerId, z); pcbSet(z, true);
}, true);
function pcbPtrEnd(e) { const z = PCBH.ptr.get(e.pointerId); if (z == null) return; PCBH.ptr.delete(e.pointerId); pcbSet(z, false); }
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(ev, pcbPtrEnd, true);
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => { if (!e.touches.length && PCBH.ptr.size) { for (const [id, z] of PCBH.ptr) { PCBH.ptr.delete(id); pcbSet(z, false); } } }, { capture: true, passive: true });   // (phones lose pointerups)
window.addEventListener('blur', () => pcbAllUp());
window.addEventListener('keydown', e => { if (!pcbLive()) return; const z = PCB_KEYS[e.code]; if (!z) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pcbSet(z, true, e.code); }, true);
window.addEventListener('keyup', e => { if (PCB_KEYS[e.code] && PCBH.kb[e.code]) pcbSet(PCB_KEYS[e.code], false, e.code); }, true);

// --- player career: combine field events (40-yard dash, 3-cone, 20-yard shuttle) and the WR GAUNTLET, on the practice drill runner
// PRAC_DRILLS entries with self: true: their tick steps the rep (pracDrillTick skips the rest of update while it returns true): his field man moved by hand,
// the camera with him, the others parked on the sideline. Presses = Space (E too for a 3-cone cut) through the held keys, read only; P.cb = this rep, P.cbQ = its spot.
const pcbFieldOn = () => !!PDR && PDR.di >= 0 && !!PDR.drills[PDR.di] && !!PDR.drills[PDR.di].self && !(PDR.wait > 0);   // (14 onKeyDown: game keys only held, no snap / timeout)
function pcbFieldInit(P, kind) {
  const L = allPlayers(); let h = null;
  for (let i = 0; i < L.length; i++) if (L[i].src === P.hero) h = L[i];
  if (!h) return null;
  for (let i = 0, n = 0; i < L.length; i++) { const p = L[i]; if (p === h) continue; p.x = los - 6 * YL + n * 2.2 * YL; p.y = Y_MIN + 1.5 * YD; p.vx = p.vy = 0; p.moving = false; p.face = 1; p.hasBall = false; n++; }
  h.hasBall = false; h.x = kind === 'cone' ? los - 1.2 * YL : los; h.y = MID; h.vx = h.vy = 0; h.face = 1; h.faceShow = 1; h.moving = false; h.cbSt = null; h.armsUp = false;
  ball.x = los - 2 * YL; ball.y = Y_MAX - 2 * YD; ball.z = 0;
  camX = h.x; camY = h.y;
  return { kind, h, ph: 'ready', x0: los, y0: MID, sp: false, hold: 0, fs: 0, set: false, rt: 0, vx: 0, vy: 0, ux: 0, uy: 0, k: 1, qs: 0, qn: 0, got: false, next: 0, q: null, fin: false, post: 0, tip: 0, msg: null, seen: pcbSeen(kind) };
}
function pcbFieldTick(P, dt) {
  const d = P.drills[P.di];
  if (!P.cb) { P.cb = pcbFieldInit(P, d.cbKind); P.cbQ = null; }
  const S = P.cb; if (!S) return false;
  const sp = !!(keys.Space || (S.kind === 'cone' && keys.KeyE)), press = sp && !S.sp, rel = !sp && S.sp; S.sp = sp;
  if (!S.fin) PCB_FX[S.kind](S, dt, press, rel, sp);
  else { S.post += dt; const k = Math.max(0, 1 - 4 * dt); S.vx *= k; S.vy *= k;   // (past the line: he eases up, then the rep is scored)
    if (S.post > 0.8 && P.cbQ == null) { P.cbQ = S.q; S.h.moving = false; S.h.stride = null; S.h.armsUp = false; pcbSeenSet(S.kind); pracDrillRep(S.say || '', los, '', { q: S.q }); return true; } }
  const h = S.h; h.x += S.vx * dt; h.y += S.vy * dt; h.vx = S.vx; h.vy = S.vy;
  const v = Math.hypot(S.vx, S.vy); h.gs = v; h.moving = v > 0.3 * YD;
  if (h.moving) { h.run += dt * Math.min(STRIDE.max, STRIDE.rate * v / YD); const amp = Math.max(STRIDE.ampMin, Math.min(1, v / STRIDE.full)); h.stride = h.stride == null ? amp : h.stride + (amp - h.stride) * Math.min(1, dt * STRIDE.smooth); } else h.stride = null;
  if (Math.abs(S.vx) > 0.5 * YD) h.face = S.vx > 0 ? 1 : -1;
  h.faceShow = h.face;
  const ck = Math.min(1, dt * 5); camX += (h.x - camX) * ck; camY += (h.y - camY) * ck;
  return true;
}
const pcbClamp = v => Math.max(0, Math.min(1, v));
const PCB_FX = {
  forty(S, dt, press, rel, sp) {   // hold to set (three-point stance), let go; a press on each footfall as the cadence speeds up; a last press to lean
    const D = PCR.combine.dash, h = S.h;
    if (S.ph === 'ready') {
      if (sp) { S.hold += dt; if (S.hold >= D.setS && !S.set) { S.set = true; h.cbSt = 'three'; } }
      else if (rel) {
        if (S.set || S.fs >= PCR.combine.fs) { S.pen = S.set ? 0 : 0.15; S.ph = 'run'; S.rt = 0; S.next = D.cad0; S.tip = 1; h.cbSt = null; S.msg = null; }
        else { S.fs++; S.hold = 0; S.msg = 'FALSE START'; }   // (let go before he was set: one redo)
      }
      return;
    }
    S.rt += dt;
    const cad = D.cad0 + (D.cad1 - D.cad0) * Math.min(1, S.rt / D.cadS);
    if (S.rt > S.next + D.ok) { if (!S.got) { S.qs += 0.3; S.qn++; } S.got = false; S.next += cad; }   // (a step with no press: no stride gained)
    const vNow = (D.v0 + (D.v1 - D.v0) * Math.min(1, S.rt / D.rampS)) * S.k, rem = (S.x0 + D.yd * YL - h.x) / YL;
    if (rem / Math.max(1, vNow) <= D.leanS * 2) S.tip = 2;
    if (press) {
      const dn = Math.abs(S.rt - S.next);
      if (rem / Math.max(1, vNow) <= D.leanS) S.lean = true;
      else if (dn <= D.ok && !S.got) { const q = dn <= D.good ? 1 : 0.6; S.qs += q; S.qn++; S.got = true; S.k = Math.min(D.boost, S.k + (q === 1 ? 0.03 : 0.01)); }
      else { S.k = D.slip; S.qn++; S.msg = 'STUMBLE'; S.msgT = S.rt; }   // (off the beat: he stumbles a step)
    }
    if (S.msg && S.rt - (S.msgT || 0) > 0.6) S.msg = null;
    S.k += (1 - S.k) * Math.min(1, dt * 2.5);
    S.vx = vNow * YL;
    if (h.x >= S.x0 + D.yd * YL) { S.q = pcbClamp(0.85 * (S.qn ? S.qs / S.qn : 0.3) + (S.lean ? 0.15 : 0) - S.pen); S.fin = true; S.stop = S.rt; S.say = S.q >= 0.6 ? 'FAST TIME' : 'TIME YOUR STEPS'; }
  },
  cone(S, dt, press) {   // steered: around the L of three cones, the cut key at each one; a wide turn or a clipped cone costs time
    const C = PCR.combine.cone, h = S.h;
    if (!S.cones) { const dx = C.yd * YL, dy = C.yd * YD; S.cones = [[S.x0, S.y0], [S.x0 + dx, S.y0], [S.x0 + dx, S.y0 - dy]]; S.seq = [1, 0, 1, 2, 1, 0]; S.si = 0; S.down = [0, 0, 0]; S.pen = 0; }
    let ix = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0), iy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const il = Math.hypot(ix, iy); if (il) { ix /= il; iy /= il; }
    if (S.ph === 'ready') { if (!il && !press) return; S.ph = 'run'; S.rt = 0; }
    S.rt += dt;
    const tx = ix * C.top - S.ux, ty = iy * C.top - S.uy, dl = Math.hypot(tx, ty), mx = C.acc * dt;
    if (dl > mx) { S.ux += tx / dl * mx; S.uy += ty / dl * mx; } else { S.ux += tx; S.uy += ty; }
    for (let k = 0; k < 3; k++) { const c = S.cones[k]; if (!S.down[k] && Math.hypot((c[0] - h.x) / YL, (c[1] - h.y) / YD) < C.clipR) { S.down[k] = 1; S.pen += C.clipS; S.msg = 'CLIPPED IT'; } }
    const c = S.cones[S.seq[S.si]], ed = Math.hypot((c[0] - h.x) / YL, (c[1] - h.y) / YD);
    if ((press && ed <= C.cutR) || ed <= C.reachR) {
      S.si++;
      if (S.si >= S.seq.length) { S.q = pcbClamp((C.slow - S.rt - S.pen) / (C.slow - C.fast)); S.fin = true; S.stop = S.rt + S.pen; S.say = S.q >= 0.6 ? 'SHARP CUTS' : 'CUT AT THE CONE'; }
      else if (press) { const n = S.cones[S.seq[S.si]], nx = (n[0] - h.x) / YL, ny = (n[1] - h.y) / YD, nl = Math.hypot(nx, ny) || 1, v = Math.hypot(S.ux, S.uy) * C.cutK; S.ux = nx / nl * v; S.uy = ny / nl * v; }   // (a cut: turned on the spot)
    }
    S.vx = S.ux * YL; S.vy = S.uy * YD;
  },
  shuttle(S, dt, press) {   // a sprint to each line; a press as his hand reaches it. Early = he misses the line, late = he overruns it
    const U = PCR.combine.shut, h = S.h;
    if (!S.lines) { S.lines = [S.x0 + U.yd * YL, S.x0 - U.yd * YL, S.x0]; S.li = 0; S.dir = 1; S.turn = 0; }
    if (S.ph === 'ready') { if (!press) return; S.ph = 'run'; S.rt = 0; press = false; }
    S.rt += dt;
    const tg = S.lines[S.li], last = S.li === S.lines.length - 1;
    if (S.turn > 0) { S.turn -= dt; S.ux = 0; } else { S.dir = h.x < tg ? 1 : -1; const want = S.dir * U.v, d = want - S.ux, m = U.acc * dt; S.ux += Math.max(-m, Math.min(m, d)); }
    const off = (h.x - tg) * S.dir / YL;
    if (last) { if (h.x <= tg) { S.q = pcbClamp((U.slow - S.rt) / (U.slow - U.fast)); S.fin = true; S.stop = S.rt; S.say = S.q >= 0.6 ? 'QUICK FEET' : 'TOUCH IT ON TIME'; } }
    else if ((press && Math.abs(off) <= U.reach) || off > U.over) { S.msg = off > U.over ? 'OVERRAN IT' : null; S.li++; S.turn = 0.12; S.ux = 0; h.armsUp = false; }
    else if (press && off < -U.reach) S.msg = 'MISSED THE LINE';
    S.vx = S.ux * YL; S.vy = 0;
  },
  wrgaunt(S, dt, press) {   // across the field on a line, balls fired from alternating sides: catch, tuck, drop it, eyes to the next one
    const G = PCR.combine.gaunt, h = S.h;
    if (!S.balls) { S.balls = []; for (let i = 0; i < G.n; i++) S.balls.push({ at: 1.2 + i * G.gap, side: i % 2 ? 1 : -1, r: -1, rt: 0 }); S.sum = 0; S.upT = 0; S.yg = Y_MIN + 3 * YD; h.y = S.yg; }
    if (S.ph === 'ready') { if (!press) return; S.ph = 'run'; S.rt = 0; press = false; }
    S.rt += dt; S.vx = 0; S.vy = h.y < Y_MAX - 2 * YD ? G.v * YD : 0;
    for (let i = 0; i < S.balls.length; i++) { const b = S.balls[i]; if (b.r >= 0) continue;
      const d = S.rt - b.at;
      if (press && Math.abs(d) <= G.ok) { b.r = Math.abs(d) <= G.win ? 1 : 0.6; S.sum += b.r; b.rt = S.rt; h.armsUp = true; S.upT = 0.25; S.msg = b.r === 1 ? 'CLEAN' : 'BOBBLED'; }
      else if (press && d < -G.ok) S.msg = 'WAIT FOR IT';
      else if (d > G.ok) { b.r = 0; b.rt = S.rt; S.msg = 'DROPPED'; }
      break; }
    if (S.upT > 0 && (S.upT -= dt) <= 0) h.armsUp = false;
    const L = S.balls[S.balls.length - 1];
    if (L.r >= 0 && S.rt > L.at + 0.6) { S.q = pcbClamp(S.sum / G.n); S.fin = true; S.stop = S.rt; S.say = S.q >= 0.6 ? 'CLEAN HANDS' : 'EYES TO THE NEXT ONE'; }
  },
};
function pcbFieldDraw(P) {   // (pracDrillWorld, world space) the chalk, the timing gates, the cones, the gauntlet's balls; looks only
  const S = P.cb; if (!S) return;
  ctx.save(); ctx.strokeStyle = PRAC_DRILL.chalk; ctx.lineWidth = 0.35 * YD;
  const line = x => { ctx.beginPath(); ctx.moveTo(x, Y_MIN); ctx.lineTo(x, Y_MAX); ctx.stroke(); };
  if (S.kind === 'forty') { const D = PCR.combine.dash; for (const x of [S.x0, S.x0 + D.yd * YL]) { line(x); ctx.fillStyle = '#fffdf4'; ctx.fillRect(x - 0.4 * YD, MID - 4.5 * YD, 0.8 * YD, 1.6 * YD); ctx.fillRect(x - 0.4 * YD, MID + 3 * YD, 0.8 * YD, 1.6 * YD); ctx.strokeStyle = '#333'; ctx.lineWidth = 0.12 * YD; ctx.strokeRect(x - 0.4 * YD, MID - 4.5 * YD, 0.8 * YD, 1.6 * YD); ctx.strokeRect(x - 0.4 * YD, MID + 3 * YD, 0.8 * YD, 1.6 * YD); ctx.strokeStyle = PRAC_DRILL.chalk; ctx.lineWidth = 0.35 * YD; } }
  else if (S.kind === 'shuttle' && S.lines) { for (let i = 0; i < S.lines.length; i++) line(S.lines[i]); }
  else if (S.kind === 'cone' && S.cones) { for (let k = 0; k < 3; k++) { const c = S.cones[k], tg = !S.fin && S.seq[S.si] === k;
      if (tg) { ctx.beginPath(); ctx.arc(c[0], c[1], PCR.combine.cone.cutR * YD, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); if (S.down[k]) ctx.ellipse(c[0], c[1], 0.6 * YD, 0.25 * YD, 0.6, 0, Math.PI * 2); else { ctx.moveTo(c[0], c[1] - 0.9 * YD); ctx.lineTo(c[0] + 0.45 * YD, c[1] + 0.2 * YD); ctx.lineTo(c[0] - 0.45 * YD, c[1] + 0.2 * YD); ctx.closePath(); } ctx.fill(); } }
  else if (S.kind === 'wrgaunt') {
    ctx.beginPath(); ctx.moveTo(S.x0, Y_MIN); ctx.lineTo(S.x0, Y_MAX); ctx.stroke();
    const G = PCR.combine.gaunt; if (S.balls && S.ph === 'run') for (let i = 0; i < S.balls.length; i++) { const b = S.balls[i], ty = S.yg + G.v * YD * b.at, tx = S.x0;
      if (b.r > 0) continue;
      let x, y, z;
      if (b.r === 0) { if (S.rt - b.rt > 0.6) continue; x = tx + b.side * 0.8 * YL; y = ty + 0.5 * YD; z = 0; }
      else { const u = (S.rt - (b.at - G.fly)) / G.fly; if (u < 0) continue; x = tx + b.side * G.side * YL * (1 - u); y = ty; z = Math.sin(Math.PI * Math.min(1, u)) * 2.5 * YD + 1.2 * YD * Math.min(1, u); }
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 0.3 * YD, 0.35 * YD, 0.15 * YD, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a4b1e'; ctx.beginPath(); ctx.ellipse(x, y - z, 0.42 * YD, 0.26 * YD, 0.3, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
function pcbHud() {   // (08 draw, screen space, a combine field event) the timing gate's clock, the prompt, a miss's word
  const P = PDR, S = P && P.cb; if (!S || !pcrForm) return;
  const id = S.kind, ev = id !== 'wrgaunt', t = S.fin ? S.stop : S.rt, cx = W / 2, y = TOP_BAR + 40;
  ctx.save();
  if (ev) { ctx.fillStyle = '#fffdf4'; ctx.fillRect(cx - 90, y - 26, 180, 52); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.strokeRect(cx - 90, y - 26, 180, 52);
    ctx.fillStyle = S.fin ? '#2e8b57' : '#2b2b2b'; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(S.fin ? pcbFmt(id, pcbVal(id, S.q, pcrForm.me)) : (S.ph === 'ready' ? 0 : t).toFixed(2), cx, y + 2); }
  if (!S.fin) { const L = PCR_COLLEGE.tips[id] || [], txt = L[Math.min(S.tip, L.length - 1)] || '';
    ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.fillStyle = '#fff6c8'; ctx.strokeText(txt.toUpperCase(), cx, y + 54); ctx.fillText(txt.toUpperCase(), cx, y + 54);
    if (!S.seen && typeof coldPrompt === 'function') { try { coldPrompt(coldTouch() ? 'press' : 'keys', { x: cx, y: H - 170 }, { t: uiNow() / 1000, keys: [id === 'cone' ? 'KeyE' : 'Space'], hold: id === 'forty' && S.ph === 'ready' }); } catch (e) {} } }
  if (S.msg) { ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.fillStyle = '#ffb3a6'; ctx.strokeText(S.msg, cx, y + 92); ctx.fillText(S.msg, cx, y + 92); }
  ctx.restore();
}
// --- player career: injuries (his call at the timeout, rehab reps, the brace, the way back)
// The injury card for his own player (pcrInjDraw / pcrInjClick, from 12's drawInjuryCall / injuryClick): the severity is hidden until he gets checked.
// WALK IT OFF = kept in, playing hurt (only a MILD one: keepAllowed); GET CHECKED = out for the series (a MILD one: back after PCR.off.inj.chkDr changes of
// possession, s.pcrChk, cleared in 12's injClearTick) or the game, the real severity told; HIDE IT = kept in at full speed, inj.hid: reinjury odds x hideK,
// and a reinjury tells the coach (trust). Out: a weekly REHAB rep on the home card (PCB 'rehab': a band pull held to the mark, then a first jog in rhythm)
// fills the rehab meter; one weekly choice MENTOR YOUR BACKUP / STAY AWAY / FILM (pcr.wk.outC). The hurt part wears a brace for the season (GEAR.ybits
// brace on his face, looks only); back = pcr.back (this week's key: the press, a snap count, a battle if his replacement played well).
const pcrInjMine = c => !!c && !c.re && pcrOn() && !!pcr.g && c.s === pcrMe();
const PCR_INJ_B = pcrRects(i => ({ x: W / 2 - 330 + i * 225, y: 440, w: 210, h: 66 }));
function pcrInjDraw() {
  const { s } = injuryCall, can = keepAllowed(s);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, TOP_BAR, W + 2 * PAD, H - TOP_BAR - FIELD_BOT);
  resPanel(W / 2 - 360, 210, 720, 320, [['INJURY TIMEOUT', null]], RES.bright);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.line; uiText(`${s.name}  ${s.tag || ''}`, W / 2, 262, 660, 36, 30, 1);
  ctx.fillStyle = IN_GAME_PAPER.red; uiText('SOMETHING DOES NOT FEEL RIGHT', W / 2, 302, 660, 30, 24, 1);
  if (injuryCall.why) { ctx.fillStyle = RES.line; uiText(`CAUSE: ${injuryCall.why}`, W / 2, 330, 660, 20, 15, 1); }
  ctx.fillStyle = RES.dim; const L = PCR_COLLEGE.injLines;
  for (let i = 0; i < 3; i++) uiText(L[i], W / 2, 358 + i * 24, 660, 22, 16, 1);
  ['WALK IT OFF', 'GET CHECKED', 'HIDE IT'].forEach((t, i) => { const ok = i === 1 || can; menuBtn(PCR_INJ_B(i), t, !ok ? IN_GAME_PAPER.off : i === 1 ? IN_GAME_PAPER.green : i === 2 ? IN_GAME_PAPER.red : RES.bright, 20, null, ok); });
  if (!can) { ctx.fillStyle = RES.dim; uiText('Too hurt to stay in', W / 2, 520, 400, 20, 15, 1); }
}
function pcrInjClick(pt) {
  const c = injuryCall, s = c.s, can = keepAllowed(s); let i = -1;
  for (let j = 0; j < 3; j++) if (inBtn(pt, PCR_INJ_B(j)) && (j === 1 || can)) i = j;
  if (i < 0) return;
  if (i === 0) { s.inj.kept = true; annInjury(c.p, s, false); }
  else if (i === 2) { s.inj.kept = true; s.inj.hid = true; }   // (the coach is not told)
  else { injBench(c); if (can) s.pcrChk = game.drN || 0; showTopCallout(`${sevName(s.inj)} INJURY: OUT FOR THE ${can ? 'SERIES' : 'GAME'}`, '#ff6b6b'); }
  pcrBraceSet(s);
  injuryCall = null; recalcTeamStars(); game.runoff = game.runoffTotal = 0;
  msg = msg.replace(/  -  click$/, '') + `  -  ${s.short} ${i === 1 ? 'gets checked' : 'stays in'}  -  click`;
}
function pcrChkBack(s) {   // (12 injClearTick: a MILD one checked out for the series is back after chkDr changes of possession)
  const i = s.inj; if (!s.outGame || !i || i.re || i.sev !== 0) { delete s.pcrChk; return; }
  if ((game.drN || 0) - s.pcrChk < PCR.off.inj.chkDr) return;
  s.outGame = false; s.clr = true; i.cl = true; delete s.pcrChk;
  if (pcr && pcr.g) pcr.g.out = false;
  showTopCallout(`✓ ${(s.short || s.name).toUpperCase()} IS BACK IN`, '#5fd35f'); recalcTeamStars();
}
function pcrInjFound(s) { if (!pcrOn() || s !== pcrMe()) return; pcrTrust(-PCR.off.inj.hideTrust); showTopCallout('THE COACH FOUND OUT', '#ff6b6b'); (pcr.news || (pcr.news = [])).push('YOU HID AN INJURY: TRUST DOWN'); }   // (12 injuryHit: a hidden one got worse)
function pcrInjPart(me) { return pcr.injPart || (me.inj && me.inj.part) || ((me.name.length + season.week) % 2 ? 'legs' : 'arm'); }
function pcrBraceSet(me) { if (!pcr || !me) return; pcr.injPart = me.inj && me.inj.part || pcr.injPart || pcrInjPart(me); gearSet(me, 'brace', pcr.injPart === 'arm' ? 2 : 1); pcr.braceYr = LEAGUE.year; }
function pcrBackCheck() {   // (pcrHomeIn) out / back: the brace, pcr.back, a new season takes the brace off
  const me = pcrMe(); if (!me || !pcr) return;
  if (pcr.braceYr && pcr.braceYr !== LEAGUE.year) { gearSet(me, 'brace', 0); pcr.braceYr = null; pcr.injPart = null; }
  if (me.inj && me.inj.weeks > 0) { if (!pcr.outFrom) pcr.outFrom = { yr: LEAGUE.year, wk: season.week }; if (pcr.braceYr !== LEAGUE.year) pcrBraceSet(me); return; }
  if (pcr.outFrom && !isOut(me)) { pcr.back = `${LEAGUE.year}:${season.week}`; pcr.backFrom = pcr.outFrom; pcr.outFrom = null; pcr.backBat = true; }
}
function pcrBackRival(me) {   // the man who played in his place, if he played well (avg yards over the weeks he was out)
  const F = pcr.backFrom, R = ROSTER[season.team] || []; if (!F || F.yr !== LEAGUE.year) return null;
  const st = startersOf(season.team);
  for (const o of R) { if (o === me || o.group !== me.group || isOut(o) || st.has(o) === st.has(me)) continue;
    const gs = pstGames(o.name).filter(g => g.yr === LEAGUE.year && g.wk >= F.wk && g.wk < season.week && !g.gp); if (!gs.length) continue;
    const v = gs.reduce((t, g) => t + (g.py || 0) * 0.4 + (g.ry || 0) + (g.cy || 0), 0) / gs.length;
    if (v >= PCR.off.inj.backGood) return o; }
  return null;
}
function pcrRehabRep(q, sim) {   // the week's REHAB rep: a good one fills the rehab meter (the CAREFUL plan's), SIM = today's roll only
  const W = pcrWk(), me = pcrMe(); if (W.rehab || !me) return;
  W.rehab = true; const g = sim ? 'silver' : q >= PRAC_SES.cut.gold ? 'gold' : q >= PRAC_SES.cut.silver ? 'silver' : 'bronze';
  if (W.slots.length < PCR.week.slots) W.slots.push('rehab:' + g);
  if (!sim && q >= 0.6) me.rehab = Math.min(1, rehabOf(me) + PCR.off.inj.repK * q);
  autosaveSoon();
}
function pcrOutPick(i) {   // the weekly choice while out: 0 MENTOR YOUR BACKUP, 1 STAY AWAY, 2 FILM
  const W = pcrWk(), me = pcrMe(), K = PCR.off.inj; if (!me) return;
  W.outC = ['mentor', 'away', 'film'][i];
  if (i === 0) { const R = ROSTER[season.team] || [], b = R.find(o => o !== me && o.group === me.group && !isOut(o)); if (b) upgGain(b, K.mentorXp); pcrTrust(K.mentorT); showTopCallout('THE ROOM NOTICED'); }
  else if (i === 1) { if (me.inj && me.inj.weeks > 1 && Math.random() < K.awayP) { me.inj.weeks--; showTopCallout('HEALING FAST: A WEEK SOONER'); } else me.rehab = Math.min(1, rehabOf(me) + K.awayK); }
  else { pcrFilmOpen(); return; }
  autosaveSoon();
}
const pcrRustAt = (me, t) => { const r = rustOf(me); if (!r || !pcr || pcr.braceYr !== LEAGUE.year) return 0; const A = (pcrInjPart(me) === 'arm' ? INJ_BODY.armAt : INJ_BODY.legAt).filter(a => ATTRS[me.group].includes(a)); return A[0] === t ? r : 0; };
function pcrInjMark(me) {   // (UPGRADE, over his figure) the hurt part circled in red pencil
  if (!pcr || !me || !(pcr.braceYr === LEAGUE.year || (me.inj && me.inj.weeks > 0))) return;
  const legs = pcrInjPart(me) !== 'arm', x = legs ? 222 : 168, y = legs ? 500 : 372;
  ctx.save(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
  for (let k = 0; k <= 26; k++) { const a = k / 24 * Math.PI * 2, r = (legs ? 46 : 38) + 3 * Math.sin(k * 1.7); k ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); }
  ctx.stroke(); ctx.restore();
}
function pcbRehabDraw() {   // (the home, over the card) the REHAB rep: his figure, the band meter with its mark, then the jog's beats
  const E = PCB; pcbStep(); menuMoving = true;
  const now = uiNow(), a = now / 1000 - E.t0, K = PCR.off.inj, fig = pcbFigs(E);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  resPanel(240, 90, 800, 470, [['REHAB', null]], RES.bright);
  const gx = 520, gy = 500;
  if (E.ph === 'band' || E.ph === 'ready') { const m = E.ph === 'band' ? Math.min(1, a / K.band.s) : 0;
    pcbFigAt(fig.st, gx, gy, 1, -0.08 * m);
    ctx.strokeStyle = '#e74c3c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(gx + 230, gy - 150); ctx.quadraticCurveTo(gx + 160 - 80 * m, gy - 150, gx + 40 - 60 * m, gy - 150); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(860, 180, 40, 300); ctx.fillStyle = '#e1a01b'; ctx.fillRect(860, 180 + 300 * (1 - m), 40, 300 * m);
    const my = 180 + 300 * (1 - K.band.mark); ctx.fillStyle = 'rgba(46,139,87,0.4)'; ctx.fillRect(852, my - 300 * K.band.win, 56, 600 * K.band.win); ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.strokeRect(860, 180, 40, 300); }
  else { const u = E.ph === 'jog' ? a : 0; pcbFigAt(fig.st, gx + 40 * Math.sin(u * 2), gy - Math.abs(Math.sin(u * Math.PI / K.jog.gap)) * 10);
    for (let i = 0; i < K.jog.n; i++) { const on = E.hits && E.hits[i] != null; ctx.fillStyle = on ? (E.hits[i] >= 1 ? '#2e8b57' : E.hits[i] > 0 ? '#e1a01b' : '#c0392b') : 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.arc(760 + i * 50, 300, 16, 0, Math.PI * 2); ctx.fill(); } }
  if (E.fin) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(E.q >= 0.6 ? 'GOOD REP' : 'EASY DOES IT', W / 2, 150, 500, 34, 28, 1); menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.green); }
  else { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText((E.ph === 'jog' ? 'Tap on every step' : 'Hold, let go at the mark').toUpperCase(), W / 2, 150, 600, 30, 24, 1);
    if (!E.seen && typeof coldPrompt === 'function') { try { coldPrompt(coldTouch() ? 'press' : 'keys', { x: W / 2, y: 230 }, { t: now / 1000, keys: ['Space'], hold: E.ph !== 'jog' }); } catch (e) {} } }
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
  return Math.round(L.yd * (pcrTot('py') + pcrTot('ry') + pcrTot('cy')) + L.td * (pcrTot('pt') + pcrTot('rt') + pcrTot('ct')) + L.ink * ink + (pcr.xfDone ? L.xf : 0) + L.yr * ((LEAGUE.year || 1) - (pcr.yr0 || 1) + 1) + L.bowl * (pcr.bowls || 0) + L.mvp * (pcr.mvps || 0) + (pcr.leg || []).reduce((t, id) => t + ((PCR_BUY_BY[id] && PCR_BUY_BY[id].lg) || 0), 0));   // (+ his legacy shelf)
}
function pcrLegRow(L, x, y, r) { for (let i = 0; i < (L || []).length; i++) { const b = PCR_BUY_BY[L[i]]; if (b) pcrBuyIco(b.ico, x + (i - (L.length - 1) / 2) * r * 2.6, y, r); } }   // (a retired card's legacy shelf, centred on x)
function pcrHofList() { try { return JSON.parse(localStorage.getItem(PCR.hofKey) || '[]') || []; } catch (e) { return []; } }
function pcrHofMerge(a, b) {   // cloud sync: the union by id, never an overwrite
  let A = [], B = []; try { A = JSON.parse(a || '[]') || []; } catch (e) {} try { B = JSON.parse(b || '[]') || []; } catch (e) {}
  const by = {}; for (const e of [...A, ...B]) if (e && e.id && !by[e.id]) by[e.id] = e;
  return JSON.stringify(Object.values(by).sort((x, y) => (x.t || 0) - (y.t || 0)));
}
function pcrRetire() {   // RETIRE (any offseason): the legacy score, a card in the account's hall when it clears the bar; the save stays, retired
  const me = pcrMe(); if (!me || pcr.retired) return;
  const lg = pcrLegacy(), e = { id: `${me.name}|${pcr.yr0}|${Date.now()}`, name: me.name, pos: pcr.pos, arch: pcrPos().arch[pcr.arch].name, team: season.team, yrs: (LEAGUE.year || 1) - (pcr.yr0 || 1) + 1, legacy: lg, face: me.face, hof: lg >= PCR.legacy.hof, t: Date.now(), leg: (pcr.leg || []).slice() };
  if ((pcr.teams || []).length <= 1) pcrAch('carCarOne'); if (pcr.bowlYr === LEAGUE.year) pcrAch('carSxOld'); if (e.hof && pcr.draft && pcr.draft.undrafted) pcrAch('carSxUdfaHof');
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
    ctx.fillStyle = RES.dim; uiText(`${e.pos}  ${e.arch}`, x + 140, y + 166, 260, 20, 14, 1); uiText(`${e.yrs} YEARS  LEGACY ${e.legacy}`, x + 140, y + 188, 260, 20, 14, 1); pcrLegRow(e.leg, x + 140, y + 112, 9); });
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
  pcrLegRow(e.leg, W / 2, 510, 18);   // (his legacy shelf)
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

const pcrBonus = pay => Math.max(1, Math.min(PCR.off.bonusMax, Math.round(pay * PCR.off.bonusK)));   // (a signing bonus in credits, by his fair pay a game)
function pcrCut(me) {   // (a new season: buried on the chart with a low rating = released, then tryouts)
  const R = (ROSTER[season.team] || []).filter(q => q.group === me.group), at = R.indexOf(me), n = STARTERS[me.group] || 1;
  if (at < n + PCR.off.cutRank || me.stars > PCR.off.cutStars) return false;
  (pcr.news || (pcr.news = [])).push('THE TEAM RELEASED YOU'); (pcr.exT || (pcr.exT = [])).push(season.team); pcrFaOffers(true); return true;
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
const PCR_FIG = { c: null, key: '', gy: 0, box: { x: 70, y: 110, w: 300, h: 480 }, k: 3.5, oy: 430, front: false, btn: { x: 150, y: 548, w: 140, h: 44 }, pose: 'flexDouble' };   // (front = the PLAYER screen's FRONT VIEW toggle (btn): him facing the camera, a celebration's rest pose (pose at its first instant))   // (k = the figure's scale: about 122 x 52 px at 1; oy = where his own origin goes)
function pcrGearFig(m, kt, gv) {   // (gv = the gear to show: the GEAR rows' preview)
  const g = gv != null ? gv : gearFill(m, m.group), F = PCR_FIG, B = F.box, y = gv != null ? F.gy | 0 : gearY(m), front = F.front && results && results.screen === 'pcrupg', key = g + '|' + y + '|' + kt + '|' + darkOn() + '|' + front;
  if (F.key !== key) { F.key = key; F.c = ctxBake(B.x, B.y, B.w, B.h, () => pcrFigPaint(m, kt, g, y, front)); fpsQuiet(); }
  ctx.drawImage(F.c, B.x, B.y, B.w, B.h);
}
function pcrFigPaint(m, kt, g, y, front) {
  const keep = Object.assign({}, TEAMS.off), F = PCR_FIG, B = F.box, c0 = clock;
  Object.assign(TEAMS.off, makeKit(kt, 'home'));
  try {
    const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: m.look, gear: g, gearY: y | 0 });
    p.faceShow = p.face;
    if (front) {   // facing the camera: the celebration pose's rest at its first instant (the same front-on body the celebrations draw), his own scratch body
      clock = 0; const c = celebMake(F.pose, p, [], { t0: 0, keep: true, env: { away: 1, goalX: 1.5 * YD, postX: 2.2 * YD, mid: 0, yLo: -1e9, yHi: 1e9 } });
      if (c) { c.cast.forEach((q, k2) => { q.cel = c.cels[k2]; }); celebPlace(c, 0); p.x = 0; p.y = 0; }
    }
    ctx.save(); ctx.translate(B.x + B.w / 2, F.oy); ctx.scale(F.k, F.k); drawPlayer(p); ctx.restore();
  } finally { clock = c0; Object.assign(TEAMS.off, keep); }
}
function pcrGearClick(p) {
  const m = pcrGearMan();
  if (inBtn(p, BACK_BTN) || !m) { results.screen = pcrForm ? 'pcrnew' : 'pcrhome'; if (!pcrForm) autosaveSoon(); return; }
  pcrGearRowsClick(p, m);
}

// --- player career: PLAYER screen (pcrupg): ATTRIBUTES (XP) / GEAR (credits) / ANIMATIONS (credits) / PERKS (XP) / CONTRACT, the player's figure on the left, both wallets top right
// two wallets, never mixed: XP = franchise's own (upgGain / upgradeAttr / upgCost), credits = pcr.coins. Owned: pcr.own { gear: ['key:opt'], celeb: [id], iconic: [id] };
// option 0 of a gear row and PCR.shop.starter are free; an item a Career sticker gives (11's ACH_DEFS reward) is owned on every Career of the account once earned, and never sold
const PCRU_TABS = ['ATTRIBUTES', 'GEAR', 'ANIMATIONS', 'PERKS', 'CONTRACT'], PCRU_SH = ['td', 'first', 'big', 'team', 'ico'], PCRU_SHN = ['TOUCHDOWN', 'FIRST DOWN', 'BIG PLAY', 'TEAMMATES', 'ICONIC'];
const PCRU = { tab: 0, shelf: 0, page: 0, sel: null, cv: null, bg: null, gv: null, gcat: 0, rw: null,
  tabs: pcrRects(i => ({ x: 410 + i * 166, y: 106, w: 154, h: 44 })), q: { x: 940, y: 22, w: 48, h: 42 },   // (tabs: a tab's base flares 8 px each side, so the first and last stay on the panel)
  xpBadge: { x: 1150, y: 62, w: 90, h: 22 }, xfBox: { x: 410, y: 480, w: 830, h: 120 },
  plus: pcrRects(j => { const R = PCR_CARD_ROWS.upg; return { x: 400 + 850 - R.cut + 200 + 14, y: 150 + 196 + j * R.gap + (R.bar - R.plusH) / 2, w: R.plusW, h: R.plusH }; }),   // (beside pcrCard's big rows)
  gl: pcrRects(i => ({ x: 660, y: 222 + i * 62, w: 46, h: 46 })), gr: pcrRects(i => ({ x: 868, y: 222 + i * 62, w: 46, h: 46 })), gb: pcrRects(i => ({ x: 934, y: 222 + i * 62, w: 210, h: 46 })),   // (GEAR: one category's rows)
  sh: pcrRects(i => ({ x: 410 + i * 142, y: 160, w: 132, h: 46 })), pg: pcrRects(i => ({ x: 1134 + i * 58, y: 160, w: 48, h: 46 })),   // (shelf tabs and page arrows: one row, apart)
  card: pcrRects(i => ({ x: 410 + (i % 4) * 208, y: 214 + Math.floor(i / 4) * 196, w: 196, h: 184 })),
  cb: pcrRects(i => { const b = PCRU.card(i); return { x: b.x + 12, y: b.y + b.h - 50, w: b.w - 24, h: 42 }; }), pv: pcrRects(i => { const b = PCRU.card(i); return { x: b.x, y: b.y, w: b.w, h: b.h - 54 }; }),   // (pv = the card's preview button above its strip)
  xf: pcrRects(i => ({ x: 410 + i * 280, y: 480, w: 270, h: 120 })), xfb: pcrRects(i => { const b = PCRU.xf(i); return { x: b.x + b.w - 140, y: b.y + b.h - 50, w: 130, h: 40 }; }),
  perPage: 8, cardN: 2, cardK: 1.25, bakeMs: 5 };   // (cardN = still frames baked for a card's preview (its first and last: the move itself plays live, pcrCvDraw), at the bake scale cardK; bakeMs = a paint's slice of those bakes)
const PCR_ICO_ID = { juke: 'icoJuke', spin: 'icoSpin', truck: 'icoTruck', stiff: 'icoStiff' }, PCR_ICO_NAME = { icoJuke: 'ICONIC JUKE', icoSpin: 'ICONIC SPIN', icoTruck: 'ICONIC TRUCK', icoStiff: 'ICONIC STIFF ARM',
  sgDead: 'DEAD LEG', sgLeap: 'GOAL-LINE LEAP', sgAnkle: 'ANKLE BREAKER', sgToe: 'BACK-CORNER TOE TAP', sgFinger: 'FINGERTIP DIVE' };
// signature moves: a look swapped in only after the game has already picked that kind of catch, dive or juke for him (from = the looks it replaces, kind = the dive's kind,
// ez = in the end zone, goal = a run dive inside PCR.sig.goalYd of the goal line, jump = in the air); it never changes what he tries. sgWings = wings on his own cleared hurdle
const PCR_SIG = {
  sgHelmet: { fam: 'catch', from: ['jumpOne', 'oneHigh', 'sideOneLeap', 'oneLayout', 'oneFull'], to: 'helmetPin', jump: true },
  sgMoss: { fam: 'catch', from: ['mossOver', 'mossKnee', 'mossBack', 'riseWin', 'tangledW', 'rippedDown', 'mossFront'], to: 'mossOverTop' },
  sgToe: { fam: 'catch', from: ['mossToe', 'oneSideline', 'sideOneLeap'], to: 'backCorner', ez: true },
  sgPylon: { fam: 'dive', kind: 'pylon', to: 'longPylon' },
  sgFinger: { fam: 'dive', kind: 'over', from: ['basket', 'lookBack', 'lateHands', 'pinned', 'frontOver', 'shoelace'], to: 'fingertip' },
  sgLeap: { fam: 'dive', kind: 'run', to: 'goalLeap', goal: true },
  sgDead: { fam: 'juke', from: ['plantCut', 'shoulderDip', 'stutter', 'hesi', 'headFake'], to: 'deadLeg' },
  sgAnkle: { fam: 'juke', from: ['jumpCut', 'slideStep', 'skipCut', 'doubleJuke'], to: 'crossover' },
};
function pcrSigLook(p, fam, look, kind) {   // (catchAnim / diveLookPick / moveLookPick, after their pick) his owned, equipped signature's look, else the pick
  if (!pcr || !look || !pcrMineP(p)) return look;
  for (const id in PCR_SIG) { const S = PCR_SIG[id]; if (S.fam !== fam || !pcrIcoOn(id)) continue;
    if ((S.kind && S.kind !== kind) || (S.from && S.from.indexOf(look) < 0) || (S.ez && p.x < FIELD) || (S.goal && FIELD - p.x > PCR.sig.goalYd * YL) || (S.jump && p.action !== 'jump')) continue;
    const T = fam === 'catch' ? CATCH_ST : fam === 'dive' ? DIVE_ST : MV_LOOKS; if (!T[S.to]) continue;
    if (S.to === 'longPylon' && look !== 'longPylon') popup(p, CATCH_TEXT.longPylon, '#ffd23f', undefined, true);
    return S.to; }
  return look;
}
const pcrSigWings = c => !!pcr && pcrMineP(c) && pcrIcoOn('sgWings');   // (hurdleWings: wings on his own cleared hurdle)
const PCR_SIG_ACH = { oneH: 'carSgHelmet', jump: 'carSgMoss', pylon: 'carSgPylon', hurdle: 'carSgWings' };
function pcrSigNote(k, p) {   // a moment the rare signatures count (one-handed catch, jump ball won, pylon touchdown, defender hurdled)
  if (!pcr || (p && !pcrMineP(p))) return; const C = pcr.sgN || (pcr.sgN = {}); C[k] = (C[k] || 0) + 1; pcrAchT(PCR_SIG_ACH[k], C[k], PCR.sig[k]);
}
const PCR_EVG = { td: 'td', two: 'td', first: 'first', long: 'big', catch: 'big', miss: 'big' };   // (a celebration event -> the shelf whose equipped moves play)

// sounds: a press that knows what it did names its cue (never on top of a material's own sound); the rest = the menu channel
const PCR_SND_CUT = { eraser: { ms: 260, fade: 120 }, marker: { ms: 260, fade: 120 }, tear: { ms: 260, fade: 120 } };   // long recordings a Career cue can reach: one short stretch, not the whole file
function pcrSnd(k) { if (BTN_SND_DEF[k]) { btnSndAs(k); if (btnSndQ && btnSndQ.def) btnSndQ.wait = 0; } else btnSndCue(k, PCR_SND_CUT[k]); }   // (a named cue needs no wait for a card to paint: it plays on the next frame, not BTN_SND.wait / a finger's 200 ms later)
function pcrPopSnd(n0, c0) { pcrSnd(pcrWk().slots.length > n0 ? 'pencil' : pcr.coins < c0 ? 'coin' : pcrPop ? 'folder' : 'eraser'); }   // (the home popup's buttons: a slot filled, credits spent, another card, or it closed)

// owning things
const pcrPlain = f => { if (f) { f.gear = 0; f.eb = 0; f.gx = 0; f.gy = 0; } return f; };   // (a new player: every gear row at its plain option)
const pcrGearKeep = (f, old) => { if (f && old) { f.gear = old.gear | 0; f.eb = old.eb | 0; f.gx = old.gx | 0; f.gy = old.gy | 0; } return f; };   // (a new face keeps the gear he picked)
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
  const a = pcrRwAch(kind, id); if (a) return achTop(a) || (!!ACH_BY[a].rwAny && achHas(a));   // (a tiered sticker's item: its top step, rwAny = its first)
  if (kind !== 'celeb' && kind !== 'iconic' && id.endsWith(':0')) return true;
  if (kind === 'celeb' && pcrStarter(id)) return true;
  const O = pcrOwn(), L = O && O[kind === 'celeb' || kind === 'iconic' ? kind : 'gear'] || [];
  return L.indexOf(id) >= 0 || (id === 'towel:3' && L.indexOf('towelC:2') >= 0);   // (the old TOWEL COLOUR row's TEAM 2, bought before the rows were one)
}
function pcrCelEq(g) { pcrOwn(); const C = pcr.cel || (pcr.cel = {}); return C[g] || (C[g] = PCR.shop.starter[g].slice()); }   // (equipped celebrations of a shelf)
function pcrIcoList() { pcrOwn(); return pcr.ico || (pcr.ico = []); }
const pcrIcoOn = id => !!pcr && pcrIcoList().indexOf(id) >= 0 && pcrOwns('iconic', id);
const pcrIcoOK = (c, kind) => !pcrMineP(c) || pcrIcoOn(PCR_ICO_ID[kind]);   // (missReel: an iconic move plays for him only once owned and equipped)
const pcrIcoK = (c, kind) => pcrMineP(c) && pcrIcoOn(PCR_ICO_ID[kind]) ? PCR.shop.icoK : 1;   // (missReel: a bought, equipped iconic move comes icoK x as often)
const PCR_ICO_PIC = { icoJuke: 'ankle', icoSpin: 'tornado', icoTruck: 'impact', icoStiff: 'steam', sgDead: 'bolt', sgLeap: 'up', sgAnkle: 'ankle', sgToe: 'check', sgFinger: 'finger', sgHelmet: 'helmet', sgMoss: 'hands', sgPylon: 'flag', sgWings: 'wings' };   // (the shop card's picture of a broken-tackle reel: its ICONIC popup's doodle)
function pcrCelebPool(ev) {   // (celebPick, his own celebrations only: the shelf's equipped moves; null = the event's own pool)
  if (!pcr) return null;
  if (ev === 'tdPass') return pcrIcoOn('pcFollow') ? { pcFollow: 1 } : null;
  const g = PCR_EVG[ev]; if (!g) return null;
  if (ev === 'td' && pcr.g && pcr.g.ice && pcrIcoOn('pcCold')) return { pcCold: 1 };   // (ICE WATER's iconic move on a late go-ahead score)
  if (ev === 'td' && pcr.g && pcr.g.lng && pcrIcoOn('pcLongGone')) return { pcLongGone: 1 };   // (LONG DIVISION's iconic move on a long score)
  const M = {}, L = pcrCelEq(g);
  if (g === 'td') { const T = pcrCelEq('team'); for (let i = 0; i < T.length; i++) if (CELEB_MOVES[T[i]]) M[T[i]] = 1; }   // (his equipped TEAMMATES moves join his touchdowns: the teammates come in when they are near)
  if (ev === 'catch' && pcrIcoOn('pcPalm')) M.pcPalm = 2;
  if (ev === 'miss' && pcrIcoOn('pcNoNotes')) M.pcNoNotes = 2;
  for (let i = 0; i < L.length; i++) if (CELEB_MOVES[L[i]]) M[L[i]] = 1;
  return M;
}
function pcrSoloPool(ev) {   // his equipped moves for this event that need nobody else (no cast, no reactors), or null
  const M = pcrCelebPool(ev); if (!M) return null;
  let out = null; for (const id in M) { const mv = CELEB_MOVES[id]; if (mv && celebCastN(mv).pop() <= 1 && !mv.needs) (out || (out = {}))[id] = M[id]; }
  return out;
}
function pcrCelebSide(ev, hero, q) {   // (celebAsk) a teammate's celebration: his own player gets the usual prompt for a solo one beside it; nothing plays unless he presses
  if (!pcrGameOn() || !hero || pcrMineP(hero) || pcr.pos === 'QB' || !pcrSoloPool(ev)) return;   // (a QB never acts out a receiver's catch or score: his own moments are the TD pass's)
  const me = pcrMineR(); if (!me || me === hero || me.team !== hero.team || me.slOut) return;
  if (celebSides.some(s => s.hero === me)) return;
  celebSides.push({ ev, hero: me, pri: q.pri, at: q.at, till: q.at + CELEB.keyWait, o: { pcrSolo: true, side: true }, side: true, key: true, own: null });
}
function pcrItemName(kind, id) {
  const a = pcrRwAch(kind, id); if (a && ACH_BY[a]) return ACH_BY[a].reward.name;
  if (PCR_ICO_NAME[id]) return PCR_ICO_NAME[id];
  return id.replace(/^(dn|fd|tn|hs|pc)(?=[A-Z])/, '').replace(/([A-Z])/g, ' $1').trim().toUpperCase();
}
// TITLE / FOIL / DECAL (GEAR.ybits on his face: picked on the GEAR tab's CARD and HEAD shelves)
function pcrTitle(p) { const s = p && (p.src || p); if (!s || !s.me || !s.face) return ''; const v = gearYBit(gearY(s), 'title'); return v ? pcrGearRow('title')[2][v] || '' : ''; }
const PCR_FOIL = { c: null, k: '', cols: [null, ['#b0703a', '#e3a56a'], ['#9aa3ad', '#e6ebf0'], ['#c9a227', '#ffe27a'], null], holo: ['#ff7a7a', '#ffc46b', '#fff27a', '#8fe88a', '#7ac8ff', '#c39bff'], w: 12 };
function pcrFoilDraw(p, x, y, w, h) {   // a pencil-shaded foil frame round his card (HOLO: a rainbow hatch); baked once a size / foil
  const s = p && (p.src || p); if (!s || !s.me) return; const v = gearYBit(gearY(s), 'foil'); if (!v) return;
  const F = PCR_FOIL, k = v + '|' + w + '|' + h + '|' + darkOn();
  if (F.k !== k || !F.c || !F.c.width) { if (F.c) freeCanvas(F.c); F.k = k; F.c = ctxBake(0, 0, w, h, () => pcrFoilPaint(v, w, h)); fpsQuiet(); }
  ctx.drawImage(F.c, x, y, w, h);
}
function pcrFoilPaint(v, w, h) {
  const F = PCR_FOIL, b = F.w; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(b, b, w - 2 * b, h - 2 * b); ctx.clip('evenodd');
  const C = F.cols[v]; ctx.fillStyle = C ? C[0] : '#e8e8f0'; ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 2; for (let i = -h, j = 0; i < w + h; i += 5, j++) { ctx.strokeStyle = C ? (j % 3 ? C[1] : 'rgba(255,255,255,0.7)') : F.holo[j % F.holo.length]; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke(); }
  ctx.restore(); ctx.strokeStyle = 'rgba(40,40,40,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(1, 1, w - 2, h - 2); ctx.strokeRect(b, b, w - 2 * b, h - 2 * b);
}
function pcrRewardPic(rw, x, y, r) {   // (the sticker note's picture of a reward)
  if (rw.kind === 'title') { ctx.fillStyle = '#fffdf4'; ctx.fillRect(x - r * 0.75, y - r * 0.3, r * 1.5, r * 0.6); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.strokeRect(x - r * 0.75, y - r * 0.3, r * 1.5, r * 0.6); ctx.beginPath(); ctx.moveTo(x - r * 0.5, y); ctx.lineTo(x + r * 0.5, y); ctx.stroke(); return; }
  if (rw.kind === 'foil') { const v = +String(rw.id).split(':')[1], C = PCR_FOIL.cols[v]; ctx.fillStyle = C ? C[1] : '#c39bff'; ctx.fillRect(x - r * 0.45, y - r * 0.6, r * 0.9, r * 1.2); ctx.strokeStyle = C ? C[0] : '#7ac8ff'; ctx.lineWidth = 3; ctx.strokeRect(x - r * 0.45, y - r * 0.6, r * 0.9, r * 1.2); return; }
  if (rw.kind === 'decal') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill(); drawStar(x, y, r * 0.4, rw.id === 'decG:1' ? '#bfe6ff' : '#ffd23f', '#8a5a00'); return; }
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
  if (mine && s && Math.min(s.y - Y_MIN, Y_MAX - s.y) < 2 * YD) pcrSigNote('pylon');   // (a touchdown at the pylon)
  if (mine || threw) pcrTdMarks(mine, !!(kickoffPlay || puntRet || puntRetPlay));
}
function pcrHandsNote(L, T, me) {   // (pcrTally, before the tally moves on: ALL HANDS)
  const c = playCatcher; if (!c) return;
  if (pcr.pos === 'WR' && (L.rc || 0) > (T.rc || 0) && c.src === me && c.oneHanded) { pcrCount('carHands', PCR.ach.hands); pcrSigNote('oneH'); }
  if (pcr.pos === 'WR' && (L.rc || 0) > (T.rc || 0) && c.src === me && c.catchFx && /^(moss|riseWin|tangledW|rippedDown)/.test(c.catchFx.style || '')) pcrSigNote('jump');   // (a jump ball won)
  if (pcr.pos === 'QB' && (L.pc || 0) > (T.pc || 0) && c.src !== me && c.x - los >= PCR.ach.deepYd * YL) pcrCount('carHands', PCR.ach.hands);
}
function pcrGameMarks(me, blue, red, G) {   // (pcrGameDone, with the game's state it just dropped)
  const yr = LEAGUE.year || 1, T = pcr.teams || (pcr.teams = []), played = !!me && !!G && !G.out;
  if (!me || isOut(me)) { pcr.missYr = yr; pcr.hurtBk = 1; }   // (IRON MAN: a game he missed hurt; MAKE-UP WORK: his next start)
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

// --- player career: stickers
// The CAREER binder's newer rows (cat 'car', thresholds ACH.car in 01; the page, engine and credits in 11): added to ACH_DEFS here, each fired through
// pcrAch from a Career's own moments: game rows from his line at the final whistle (pcrStickGame, week and playoff games), season rows at pcrSeasonEnd,
// awards on the home in the offseason (pcrStickAwards), the rest where they happen. Position twins keep one sticker with steps 1 / 2 / 3 (pcrAchT).
const pcrCarT = o => Array.isArray(o) ? o : o[pcr ? pcr.pos : 'QB'] || o.WR;   // (a threshold list, by position where the stat differs)
const pcrStep = (v, L) => { let t = 0; for (let i = 0; i < L.length; i++) if (v >= L[i]) t = i + 1; return t; };
function pcrAchT(id, v, L) { const t = pcrStep(v || 0, L); if (t) pcrAch(id, t); }
function pcrLineNow(me) { const L = me && PST[me.name] && PST[me.name].games, g = L && L[L.length - 1]; return g && pstGame && g.id === pstGame.id ? g : null; }
const pcrPosGoals = o => () => pcr || Array.isArray(o) ? pcrCarT(o) : [0, 1, 2].map(i => Object.keys(o).map(k => k + ' ' + o[k][i]).join(' / '));   // (the note: his position's numbers)
function pcrTdMarks(mine, ret) {   // (pcrTdNote: a touchdown he scored or threw) the game's marks for the stickers read at the whistle
  const G = pcr.g, C = ACH.car, yd = ret ? 0 : Math.round((FIELD - los) / YL), opp = MATCH.opp;
  if (yd > (G.ltd || 0)) G.ltd = yd; G.lng = yd >= C.gmLong[0];
  G.qs = (G.qs || 0) | (1 << Math.min(3, Math.max(0, game.quarter - 1)));
  if (game.quarter >= 4 && game.blue > game.red && game.blue - 6 <= game.red) { G.drv = 1; if (game.secs <= 0) G.zero = 1; }
  if ((game.wx || {}).ext === 'bliz') pcrAch('carSxSnow');
  if (G.frP === runPid || (pcr.pos === 'QB' && G.grScr)) pcrAchT('carPlFree', achCount('carPlFree'), C.plFree);
  if (G.grHot) pcrAchT('carPlHot', achCount('carPlHot'), C.plHot);
  if (pcr.draft && opp === pcr.draft.team && opp !== season.team) pcrAch('carSxSwap');
  if (opp && NFL[opp]) { const V = pcr.vs || (pcr.vs = []); if (V.indexOf(opp) < 0) V.push(opp); if (V.length >= pcrTeamsN()) pcrAch('carCarAll'); }
  G.own = clock;
}
const pcrTeamsN = () => Math.max(1, Object.keys(NFL).length - 1);
function pcrTouchNote(L) {   // (pcrTally) his touches this play: the first of his pro career, the one after a taunt
  const G = pcr.g, tch = (pcr.pos === 'QB' ? (L.pa || 0) : (L.rc || 0)) + (L.ca || 0), td = (L.pt || 0) + (L.rt || 0) + (L.ct || 0), n = tch - (G.tc || 0), sc = td > (G.tdc || 0);
  G.tc = tch; G.tdc = td; if (n <= 0) return;
  if (!pcr.tch && sc) pcrAch('carSxFirst'); pcr.tch = (pcr.tch || 0) + n;
  if (G.taunt) { G.taunt = 0; if (sc) pcrAch('carSxTaunt'); }
}
function pcrCelebNote(q, h, mv) {   // (celebBegin) a celebration of his: a teammate's touchdown, a taunt
  if (typeof pcr === 'undefined' || !pcr || !pcr.g || !pcrGameOn() || !h || !h.src || h.src !== pcrMe()) return;
  if (q.o && q.o.pcrSolo && q.ev === 'td') pcrAchT('carPlCheer', achCount('carPlCheer'), ACH.car.plCheer);
  else if (mv.tag === 'taunt') pcr.g.taunt = 1;
}
function pcrPostNote(p) { if (typeof pcr !== 'undefined' && pcr && pcr.g && pcrGameOn() && p && p.src === pcrMe() && pcr.g.own != null && clock - pcr.g.own < 20) pcrAch('carSxPost'); }   // (a 'post' beat of his own celebration after his score)
function pcrXfLit(s) { if (typeof pcr !== 'undefined' && pcr && pcr.g && s && s.me) pcr.g.xf = 1; }   // (xfTurnOn: his STAR FACTOR lit this game)
function pcrRecAch(c, book) { if (!pcrMe()) return; const sc = c.scope || c.s || String(c.id || '').split('_')[0]; pcrAch('carCarRec', book !== 'L' ? 1 : sc === 'c' ? 3 : 2); }   // (achRecord: a record he broke)
function pcrGearAll(m) {   // (a GEAR row changed) PICTURE DAY: something worn on every shelf
  const G = gearOf(m), C = PCR.gear.cats; for (let i = 0; i < C.length; i++) { let on = false; for (const k of C[i][1]) if (pcrGv(G, k)) on = true; if (!on) return; }
  pcrAch('carPlGear');
}
function pcrStickStars(me) {   // stars, attributes, perks, owned moves (every game of his)
  const C = ACH.car, s = me.stars || 0; pcrAchT('carStRate', s, C.stRate);
  const A = ATTRS[me.group] || []; if (me.potCaps && me.raw) { let n = 0; for (let i = 0; i < A.length; i++) if ((me.raw[A[i]] || 0) >= (me.potCaps.o[A[i]] || 99)) n++; pcrAchT('carStAttr', n, [C.stAttr[0], C.stAttr[1], A.length || C.stAttr[2]]); }
  if (me.potential && s >= me.potential) pcrAch('carStPot');
  if (pcr.rec === 'walk' && s >= 5) pcrAch('carStWalk');
  if (s >= C.stRook && LEAGUE.year === pcr.yr0) pcrAch('carStRook');
  if (me.at && SPEED_ABS.groups.includes(me.group) && me.at.spd >= SPEED_ABS.cap) pcrAch('carStFast');
  pcrAchT('carStXp', pcr.xpT || 0, C.stXp);
  { const P = pcr.perks || {}; let n = 0; for (const k in P) if (P[k] > 0) n++; pcrAchT('carStPerk', n, [C.stPerk[0], C.stPerk[1], pcrPerkIds().length]); }
  { const L = pcrShelf('ico'); let n = 0; for (const r of L) if (pcrOwns('iconic', r[0])) n++; pcrAchT('carStAnim', n, [C.stAnim[0], C.stAnim[1], L.length]); }
  { const B = pcrCelBuy(); let n = 0; for (const id of B) if (pcrOwns('celeb', id)) n++; pcrAchT('carStCel', n, [C.stCel[0], C.stCel[1], B.length]); }
}
function pcrCelBuy() { const o = []; for (const g in PCR.shop.celeb) for (const r of PCR.shop.celeb[g]) if (r[1] != null && o.indexOf(r[0]) < 0) o.push(r[0]); return o; }   // (every celebration the shop sells)
function pcrStickGame(G, blue, red, isPo) {   // (pcrGameDone / poGameDone) the game's stickers from his own line
  const me = pcrMe(), C = ACH.car; if (!me) return;
  achDiffYear(); pcrStickStars(me);
  const L = G && !G.out ? pcrLineNow(me) : null, win = blue > red, pos = pcr.pos; if (!L) return;
  if (isPo) pcrAch('carSsnPlayoff', win ? 2 : 1);
  const td = pos === 'QB' ? (L.pt || 0) + (L.ct || 0) : (L.rt || 0) + (L.ct || 0);
  pcrAchT('carGmYd', pos === 'QB' ? L.py : pos === 'RB' ? L.cy : L.ry, pcrCarT(C.gmYd));
  pcrAchT('carGmTd', td, pcrCarT(C.gmTd)); if (td >= C.five) pcrAch('carSxFive');
  pcrAchT('carGmCatch', pos === 'QB' ? L.pc : L.rc, pcrCarT(C.gmCatch));
  pcrAchT('carGmLegs', pos === 'QB' ? L.cy : L.yac, C.gmLegs);
  pcrAchT('carGmLong', G.ltd, C.gmLong); pcrAchT('carGmBreak', L.mtf, C.gmBreak); pcrAchT('carGmBlock', L.pk, C.gmBlock);
  pcrAchT('carGmThird', pos === 'QB' ? L.t3c : G.c3, C.gmThird); pcrAchT('carPlKr', (L.ky || 0) + (L.uy || 0), C.plKr);
  if (pos === 'QB' ? (L.pa || 0) >= C.cleanQb && L.pc === L.pa : (L.tg || 0) >= C.cleanWr && L.rc === L.tg) pcrAch('carGmClean');
  if (((G.qs || 0) & 15) === 15) pcrAch('carGmQuarters');
  const gr = G.gr, gp = pcrGrHas(gr) ? pcrGrNow(gr) : -1;
  if (gp >= 0) {
    pcrAchT('carGmGrade', gp, C.gmGrade);
    if (gp >= C.gmGrade[2] && pcrCoachStyle(season.team).n === 'STRICT') pcrAch('carSxStrict');
    if (win && pcrGrLetter(gp) === 'F') pcrAch('carSxF');
    if (!G.bad && G.good > 0) pcrAchT('carPlBook', achCount('carPlBook'), C.plBook);
  }
  if (win) {
    pcrAch('cdWin', achDiffGame());
    if (pos === 'QB' ? (L.gw || 0) > 0 : G.drv) pcrAch('carGmDrive');
    if (game) pcrAchT('carGmComeback', game.achDef, C.gmComeback);
    pcr.winsS = (pcr.winsS || 0) + 1; pcrAchT('carCarWins', pcr.winsS, C.carWins);
    if (G.zero) pcrAch('carSxZero');
    if (pcr.hurtBk) pcrAch('carCarBack');
    if ((pcr.exT || []).indexOf(MATCH.opp) >= 0) pcrAch('carPlRevenge');
    if (G.bench || G.sub) pcrAch('carPlBench');
  }
  pcr.hurtBk = 0;
  if (G.xf) pcrAchT('carStLit', achCount('carStLit'), C.stLit);
  pcr.tdRun = td > 0 ? (pcr.tdRun || 0) + 1 : 0; pcrAchT('carSsnStreak', pcr.tdRun, C.ssnStreak);
  pcrAchT('carCarYd', pcrTot(pos === 'QB' ? 'py' : pos === 'RB' ? 'cy' : 'ry'), pcrCarT(C.carYd));
  { const st = pcrStarts(me); if (pcr.wasSt && !st && !isOut(me)) pcr.lost = 1; else if (st && pcr.lost) { pcr.lost = 0; pcrAch('carPlBack'); } pcr.wasSt = st; }   // (WON IT BACK)
  if (!isPo) { const W = pcrWk(); if (W.slots.length >= PCR.week.slots && W.slots.every(x => x.slice(0, 4) !== 'rest')) { const R = pcr.repsY && pcr.repsY.y === LEAGUE.year ? pcr.repsY : (pcr.repsY = { y: LEAGUE.year, n: 0 }); pcrAchT('carPlReps', ++R.n, C.plReps); } }   // (FIRST ONE IN: every practice slot worked)
}
function pcrStickSeason(yr, lead) {   // (pcrSeasonEnd) the regular season's rows
  const me = pcrMe(), C = ACH.car, pos = pcr.pos, T = k => pcrSeasonTot(k, yr); if (!me) return;
  const n = pstGames(me.name).filter(g => g.yr === yr && g.wk !== 'PO').length, full = n >= SEASON_WEEKS - C.ssnFull, main = pos === 'QB' ? 'py' : pos === 'RB' ? 'cy' : 'ry';
  pcrAchT('carSsnYd', T(main), pcrCarT(C.ssnYd));
  pcrAchT('carSsnTd', pos === 'QB' ? T('pt') + T('ct') : T('rt') + T('ct'), pcrCarT(C.ssnTd));
  { const A = pcr.gpa; if (A && A.yr === yr && A.n) pcrAchT('carSsnGpa', A.sum / A.n, C.ssnGpa); }
  { let w = 0; for (const e of LEAGUE.awards || []) if (e && e.yr === yr && ((e.off && e.off.name === me.name) || (e.def && e.def.name === me.name))) w++; pcrAchT('carSsnWeek', w, C.ssnWeek); }
  if (lead(main)) pcrAch('carSsnLead');
  if (full && (pos === 'QB' ? T('pa') >= ACH.qualPa && !T('pi') : !T('fl') && !T('dr'))) pcrAch('carSsnNoTo');
  if (n > 0) { pcr.yrs = (pcr.yrs || 0) + 1; pcrAchT('carCarYears', pcr.yrs, C.carYears); }
  if (full) { try { const ST = seasonTable(), cf = NFL[season.team].conf, rows = Object.values(ST).filter(r => NFL[r.k] && NFL[r.k].conf === cf), top = standSort(rows, ST, 'div')[0]; if (top && top.k === season.team) pcrAch('carSsnDiv'); } catch (e) {} }
}
function pcrStickAwards(me, yr) {   // (pcrSeasonMarks, once an offseason) the year's awards
  const C = ACH.car, A = season.awards, lo = achDiffLo(), has = id => A.some(a => a.id === id && a.name === me.name);
  if (has('OROTY')) pcrAch('carSsnRoy');
  if (has('SBMVP')) pcrAch('carSsnPlayoff', 3);
  if (season.allPro && (season.allPro.off || []).some(x => x && x.p && x.p.name === me.name)) pcrAch('carSsnPro');
  if (pcr.mvpYr === yr) { pcrAchT('carCarMvps', pcr.mvps, C.carMvps); pcrAch('cdMvp', lo); if (pcr.rec === 'walk') pcrAch('carSxWalkMvp'); }
  if (pcr.bowlYr === yr) { pcrAchT('carCarBowls', pcr.bowls, C.carBowls); pcrAch('cdBowl', lo); if (yr === pcr.yr0 && lo === 3) pcrAch('cdRookie'); }
  const G = pcr.gpa; if (pcr.mvpYr === yr && pcr.bowlYr === yr && G && G.yr === yr && G.n && G.sum / G.n >= C.gmGrade[2]) pcrAch('carSxPerfect');
}
// the rows (after 11's list: ACH_BY and the note's pictures through achDone)
(() => {
  const C = ACH.car, K = { cat: 'car' }, G = 'GAME', S = 'SEASON', L = 'LEGACY', R = 'STARS', PL = 'PLAYER', X = 'SECRET', T3 = [1, 2, 3];
  const add = (tab, id, name, cap, o) => { achDef(tab, id, name, cap, { ...K, ...o }); const d = ACH_DEFS[ACH_DEFS.length - 1]; ACH_BY[id] = d; achDone(d); };
  const st = (L0, o) => ({ steps: Array.isArray(L0) ? L0 : T3, goals: Array.isArray(L0) ? null : pcrPosGoals(L0), ...o });
  const tw = (L0, o) => ({ steps: T3, goals: L0, ...o });   // (steps 1 / 2 / 3 with their own words)
  const rw = (kind, id, name) => ({ reward: { kind, id, name } });
  add(G, 'carGmYd', 'SHOW AND TELL', 'Pile up yards at your position in one game', st(C.gmYd, rw('gear', 'sleeveX:1', 'GOLD ARM SLEEVE')));
  add(G, 'carGmTd', 'RECESS', 'Find the end zone again and again in one game', st(C.gmTd, rw('celeb', 'pcRecess', 'RECESS BELL')));
  add(G, 'carGmCatch', 'VELCRO', 'Catch everything, or complete everything, in one game', st(C.gmCatch));
  add(G, 'carGmLegs', 'FIELD TRIP', 'Run it yourself, or rack up yards after the catch', st(C.gmLegs));
  add(G, 'carGmLong', 'LONG DIVISION', 'Score or throw a long touchdown nobody can catch', st(C.gmLong, rw('iconic', 'pcLongGone', 'LONG GONE')));
  add(G, 'carGmBreak', 'SLIPPERY', 'Shake off tackler after tackler in one game', st(C.gmBreak));
  add(G, 'carGmBlock', 'HALL MONITOR', 'Put defenders on their backs with pancake blocks', st(C.gmBlock, rw('gear', 'pass:1', 'HALL PASS')));
  add(G, 'carGmThird', 'MOVE THE CHAINS', 'Come through on third down again and again', st(C.gmThird));
  add(G, 'carGmGrade', 'GOLD STAR', 'Finish a game with a top grade from your coach', tw(['A-', 'A', 'A+'], rw('title', 'title:1', 'THE A STUDENT')));
  add(G, 'carGmClean', 'NEAT HANDWRITING', 'A whole game without a single ball hitting the turf');
  add(G, 'carGmDrive', 'LAST BELL', 'Lead or finish the drive that wins the game');
  add(G, 'carGmQuarters', 'PERFECT ATTENDANCE', 'Score in every one of the four quarters');
  add(G, 'carGmComeback', 'EXTRA CREDIT', 'Win after digging out of a deep hole', st(C.gmComeback, rw('celeb', 'pcEraser', 'ERASER')));
  add(G, 'cdWin', 'TOUGH CROWD', 'Win a start on a tough preset', { steps: ACH.n.diff, diff: true });
  add(S, 'carSsnYd', 'YEARBOOK', 'A season full of yards at your position', st(C.ssnYd, rw('foil', 'foil:2', 'SILVER FOIL')));
  add(S, 'carSsnTd', 'HONOR ROLL', 'A season full of touchdowns', st(C.ssnTd, rw('gear', 'wrist:6', 'HONOR ROLL BAND')));
  add(S, 'carSsnGpa', "STRAIGHT A'S", 'Keep your grades up all season long', tw(['B+', 'A-', 'A'], rw('celeb', 'pcStraightA', "STRAIGHT A'S")));
  add(S, 'carSsnWeek', 'STUDENT OF THE WEEK', 'Win Player of the Week again and again', st(C.ssnWeek));
  add(S, 'carSsnLead', 'TOP OF THE CLASS', 'Lead the whole league in your main stat', rw('decal', 'decS:1', 'GOLD STAR DECAL'));
  add(S, 'carSsnPro', 'ALL-PRO', 'Make the All-Pro team', rw('title', 'title:2', 'ALL-PRO'));
  add(S, 'carSsnRoy', 'FRESHMAN PHENOM', 'Win rookie of the year', rw('gear', 'cleatX:1', 'ROOKIE STRIPE CLEATS'));
  add(S, 'carSsnPlayoff', 'FINALS WEEK', 'Start a playoff game, win one, then own the big one', tw(['START ONE', 'WIN ONE', 'TITLE GAME MVP']));
  add(S, 'carSsnStreak', 'ON A ROLL', 'Score a touchdown in game after game in a row', st(C.ssnStreak));
  add(S, 'carSsnDiv', 'CLASS PRESIDENT', 'Win your division as the starter');
  add(S, 'carSsnNoTo', 'CLEAN DESK', 'A whole season as the starter without a giveaway');
  add(S, 'cdMvp', 'EARNED IT', 'Win MVP on a tough preset', { steps: ACH.n.diff, diff: true, ...rw('gear', 'cleatX:3', 'GOLD CLEATS') });
  add(L, 'carCarYd', 'PERMANENT RECORD', 'A whole career of yards at your position', st(C.carYd, rw('foil', 'foil:3', 'GOLD FOIL')));
  add(L, 'carCarWins', "WINNER'S CIRCLE", 'Win games as the starter, year after year', st(C.carWins, rw('title', 'title:3', 'THE WINNER')));
  add(L, 'carCarYears', 'SENIORITY', 'Keep playing season after season', st(C.carYears));
  add(L, 'carCarBowls', 'TROPHY CASE', 'Win the Paper Bowl again and again', st(C.carBowls, rw('celeb', 'pcRingCount', 'RING COUNT')));
  add(L, 'carCarMvps', "TEACHER'S FAVORITE", 'Win MVP again and again', st(C.carMvps, rw('gear', 'visorG:1', 'GOLD VISOR')));
  add(L, 'carCarRec', 'ERASED', 'Break a team record, a league record, then history', tw(['TEAM', 'LEAGUE', 'LEAGUE CAREER']));
  add(L, 'carCarDeal', 'SIGNED IN PEN', 'Sign your second contract');
  add(L, 'carCarOne', 'LOYAL', 'Retire having played for one team only', rw('gear', 'patchX:2', "FOUNDER'S PATCH"));
  add(L, 'carCarBack', 'MAKE-UP WORK', 'Come back from an injury and win your next start');
  add(L, 'carCarAll', 'SEEN IT ALL', 'Score against every other team in the league', { prog: () => [pcr && pcr.vs ? pcr.vs.length : 0, pcrTeamsN()], ...rw('title', 'title:4', 'THE EVERYWHERE MAN') });
  add(L, 'cdBowl', 'THE HARD WAY', 'Win the Paper Bowl on a tough preset', { steps: ACH.n.diff, diff: true, ...rw('foil', 'foil:4', 'HOLO FOIL') });
  add(R, 'carStRate', 'RISING STAR', 'Climb the star ratings', st(C.stRate, rw('decal', 'decF:1', 'FIVE STARS DECAL')));
  add(R, 'carStAttr', 'MAXED OUT', 'Push attributes all the way to their cap', tw([C.stAttr[0], C.stAttr[1], 'ALL'], rw('iconic', 'pcNoNotes', 'NO NOTES')));
  add(R, 'carStPot', 'FULL POTENTIAL', 'Reach your full potential');
  add(R, 'carStLit', 'LIGHTS ON', 'Light up your STAR FACTOR in game after game', st(C.stLit));
  add(R, 'carStPerk', "TEACHER'S EDITION", 'Collect perks until the shelf is full', tw([C.stPerk[0], C.stPerk[1], 'ALL']));
  add(R, 'carStXp', 'BOOKWORM', 'Earn XP, season after season', st(C.stXp));
  add(R, 'carStFast', 'SIXTEEN', 'Reach the top of the speed scale', rw('gear', 'cleatX:2', 'SPEED LINES CLEATS'));
  add(R, 'carStWalk', 'LATE BLOOMER', 'Start as a WALK-ON, finish as a five star', rw('title', 'title:5', 'THE LATE BLOOMER'));
  add(R, 'carStRook', 'AHEAD OF THE CURVE', 'Four stars before your second season starts');
  add(R, 'carStAnim', 'SIGNATURE', 'Own your iconic animations, one by one', tw([C.stAnim[0], C.stAnim[1], 'ALL']));
  add(R, 'carStCel', 'CHOREOGRAPHER', 'Own a whole closet of celebrations', tw([C.stCel[0], C.stCel[1], 'ALL']));
  add(PL, 'carPlTrust', "TEACHER'S PET", 'Reach your coach trust milestones', st(C.plTrust, rw('gear', 'patchX:1', 'GOLD C PATCH')));
  add(PL, 'carPlBook', 'BY THE BOOK', 'Run every assignment right for a whole game', st(C.plBook, rw('title', 'title:6', 'THE PROFESSOR')));
  add(PL, 'carPlFree', 'FREELANCER', 'Break off your assignment and score anyway', st(C.plFree, rw('title', 'title:7', 'THE FREELANCER')));
  add(PL, 'carPlHot', 'CHANGE OF PLANS', 'Score on your own hot route or audible', st(C.plHot));
  add(PL, 'carPlDrill', 'PRACTICE MAKES PERFECT', 'Finish drills with gold, week after week', st(C.plDrill));
  add(PL, 'carPlReps', 'FIRST ONE IN', 'Work every practice slot, weeks in a season', st(C.plReps));
  add(PL, 'carPlGear', 'PICTURE DAY', 'Wear something from every gear shelf at once');
  add(PL, 'carPlTrade', 'NEW SCHOOL', 'Demand a trade and get it');
  add(PL, 'carPlRevenge', "REPORT CARD'S IN", 'Beat the team that traded or released you', rw('celeb', 'pcReportCard', 'REPORT CARD'));
  add(PL, 'carPlBench', 'OFF THE BENCH', 'Start on the bench, come in, and win', rw('celeb', 'pcSubIn', 'SUB IN'));
  add(PL, 'carPlBack', 'WON IT BACK', 'Lose your starting job, then win it back');
  add(PL, 'carPlCheer', 'GOOD TEAMMATE', "Celebrate a teammate's touchdown with him", st(C.plCheer));
  add(PL, 'carPlKr', 'RETURN TO SENDER', 'Pile up kick and punt return yards in a game', st(C.plKr));
  add(PL, 'carSgHelmet', 'SNAG CITY', 'Make one-handed catches, again and again', st(PCR.sig.oneH, { rwAny: true, ...rw('iconic', 'sgHelmet', 'HELMET CATCH') }));
  add(PL, 'carSgMoss', 'MOSSED', 'Win jump balls over defenders', st(PCR.sig.jump, { rwAny: true, ...rw('iconic', 'sgMoss', 'MOSS') }));
  add(PL, 'carSgPylon', 'CORNER OFFICE', 'Score touchdowns at the pylon', st(PCR.sig.pylon, { rwAny: true, ...rw('iconic', 'sgPylon', 'LONG PYLON DIVE') }));
  add(PL, 'carSgWings', 'FLIGHT SCHOOL', 'Hurdle defenders on your way', st(PCR.sig.hurdle, { rwAny: true, ...rw('iconic', 'sgWings', 'WINGS') }));
  const Q = { secret: true };
  add(X, 'carSxFirst', 'HELLO WORLD', 'Score on your very first touch as a pro', Q);
  add(X, 'carSxZero', 'PENCILS DOWN', 'Score the winning touchdown with no time left', { ...Q, ...rw('title', 'title:8', 'MR. ZERO ZERO') });
  add(X, 'carSxFive', 'SHOW-OFF', 'Five touchdowns in one game', Q);
  add(X, 'carSxSnow', 'SNOW ANGEL', 'Score a touchdown in a blizzard', { ...Q, ...rw('gear', 'sleeveX:2', 'WHITE-OUT SLEEVES') });
  add(X, 'carSxPost', 'RING THE BELL', 'Hit the goal post celebrating your own score', Q);
  add(X, 'carSxTaunt', 'BACK IT UP', 'Taunt them, then score on your very next touch', Q);
  add(X, 'carSxF', 'DETENTION', 'Win a game with an F on your report card', { ...Q, ...rw('title', 'title:9', 'CLASS CLOWN') });
  add(X, 'carSxStrict', 'TOUGH LOVE', 'Earn an A+ from a STRICT coach', Q);
  add(X, 'carSxWalkMvp', 'CINDERELLA', 'A WALK-ON who wins MVP', { ...Q, ...rw('decal', 'decG:1', 'GLASS SLIPPER DECAL') });
  add(X, 'carSxUdfaHof', 'NOBODY TO LEGEND', 'Go undrafted, then make the Hall of Fame', Q);
  add(X, 'carSxOld', 'ONE MORE YEAR', 'Win the Paper Bowl, then retire on top', Q);
  add(X, 'carSxPerfect', 'VALEDICTORIAN', 'A+ season, MVP and the Paper Bowl in one year', { ...Q, ...rw('celeb', 'pcValedictorian', 'VALEDICTORIAN') });
  add(X, 'carSxSwap', 'PEN PALS', 'Score against the team that drafted you', Q);
  add(X, 'cdRookie', 'PRODIGY', 'Win the Paper Bowl as a rookie on the toughest preset', { ...Q, diff: true });
  add(X, 'cdWalkOn', 'NO SHORTCUTS', 'WALK-ON to starter on the toughest preset', { ...Q, diff: true });
})();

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
  resPanel(60, 100, 320, 512, [], RES.bright);   // (its foot level with the right panel's, 150 + 462)
  const kt = season.team;
  pcrGearFig(me, kt, PCRU.tab === 1 ? pcrGearPv(me) : null); pcrInjMark(me);
  menuBtn(PCR_FIG.btn, PCR_FIG.front ? 'SIDE VIEW' : 'FRONT VIEW', RES.bright, 16);   // (the figure turns to face the camera: his gear as it looks from the front)
  ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('PLAYER', 220, 56, 300, 44, 40, 1);
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  { const rdy = me.upg || 0;   // (the XP bar lives on the home page's card)
    if (rdy) { const B = PCRU.xpBadge; ctx.fillStyle = '#2e8b57'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; uiText(`${rdy} READY`, B.x + B.w / 2, B.y + B.h / 2, B.w - 6, B.h - 4, 14, 1); } }
  menuBtn(PCRU.q, '?', RES.bright, 26);
  resPanel(400, 150, 850, 462, [], '#fffdf4');
  for (let i = 0; i < PCRU_TABS.length; i++) pcrTabDraw(PCRU.tabs(i), PCRU_TABS[i], PCRU.tab === i, i === 0 ? me.upg || 0 : 0);
  if (PCRU.tab === 0) pcrUpgAttrDraw(me); else if (PCRU.tab === 1) pcrGearRows(me); else if (PCRU.tab === 2) pcrAnimDraw(); else if (PCRU.tab === 3) pcrUpgPerksDraw(); else pcrConDraw(me);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  pcrPopDraw(); if (NG) drawNegotiate();   // (a card from the CONTRACT folder: RETIRE?, free agency; the talks)
}
function pcrUpgClick(p) {
  const me = pcrMe(); if (!pcr || !me) return;
  if (NG) { ngClick(p); return; }   // (the talks take every press)
  if (pcrPopClick(p)) return;
  if (inBtn(p, BACK_BTN)) { pcrUpgClose(); return; }
  if (inBtn(p, PCRU.q)) { tourStart(PCRU.tab === 3 ? 'pcrPerks' : PCRU.tab === 4 ? 'pcrDeal' : 'pcrUpg', true); return; }
  if (inBtn(p, PCR_FIG.btn)) { PCR_FIG.front = !PCR_FIG.front; pcrSnd('flip'); return; }
  for (let i = 0; i < PCRU_TABS.length; i++) if (inBtn(p, PCRU.tabs(i))) { if (PCRU.tab !== i) { PCRU.tab = i; PCRU.gv = null; pcrPvFree(); pcrSnd('flip'); } return; }
  if (PCRU.tab === 0) pcrUpgAttrClick(p, me); else if (PCRU.tab === 1) pcrGearRowsClick(p, me); else if (PCRU.tab === 2) pcrAnimClick(p); else if (PCRU.tab === 3) pcrUpgPerksClick(p); else pcrConClick(p);
}

// ATTRIBUTES: franchise's upgrade path (upgradeAttr, its costs and caps); this week's drill focus gives part of the cost back
function pcrUpgAttrDraw(me) {
  pcrCard(400, 150, 850, 462, true, true);   // (the whole panel: its border is the panel's)
  if (me.upg > 0) ATTRS[me.group].forEach((a, j) => { if (upgOpen(me, a)) { upgGlowBtn(j, PCRU.plus(j)); menuBtn(PCRU.plus(j), '+', IN_GAME_PAPER.green, 40); } });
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
  let g = gearFill(m, m.group), y = gearY(m); const V = PCRU.gv; PCR_FIG.gy = y; if (!V) return g;
  const put = (k, v) => { const yb = GEAR.ybits[k], b = yb || GEAR.bits[k], mk = ((1 << b[1]) - 1) << b[0]; if (yb) y = (y & ~mk) | ((v << b[0]) & mk); else g = (g & ~mk) | ((v << b[0]) & mk); };
  for (const k in V) { if (k === 'towel') { const T = PCR_TOWEL(V[k]); for (const j in T) put(j, T[j]); } else put(k, V[k]); }
  PCR_FIG.gy = y; return g;
}
const pcrGv = (G, key) => key === 'towel' ? (!G.towel ? 0 : G.towelX ? 3 + G.towelX : G.towelC2 ? 3 : G.towelC ? 2 : 1) : G[key] | 0;   // (a row's value: the TOWEL row = towel on + its colour: towelC TEAM 1, + towelC2 TEAM 2, towelX the rest)
const PCR_TOWEL = v => ({ towel: v ? 1 : 0, towelC: v === 2 || v === 3 ? 1 : 0, towelC2: v === 3 ? 1 : 0, towelX: v >= 4 ? v - 3 : 0 });   // (the TOWEL row's value -> its bits)
function pcrGs(m, key, v) { if (key === 'towel') { const T = PCR_TOWEL(v); for (const k in T) gearSet(m, k, T[k]); } else gearSet(m, key, v); }
const pcrGk = key => PCR.gear.kind[key] || 'gear';   // (the reward kind a GEAR row's items are)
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
    const a = pcrRwAch(pcrGk(key), it);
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
    if (d) { const v = (sh + d + n) % n; if (pcrOwns(pcrGk(key), key + ':' + v)) { pcrGs(m, key, v); delete V[key]; pcrSnd('card'); pcrGearAll(m); } else V[key] = v; return; }
    if (inBtn(p, PCRU.gb(i)) && V[key] != null) { const it = key + ':' + V[key], pr = PCR.shop.gear[key];
      if (!pcr || pcrForm || pcrRwAch(pcrGk(key), it) || !pr || pcr.coins < pr) { pcrSnd('locked'); return; }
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
      const mv = CELEB_MOVES[cd.id]; if (!mv || !m) { cd.bad = true; return; }
      const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: m.look, gear: gearFill(m, m.group), gearY: gearY(m) }); p.faceShow = p.face;
      const mates = []; for (let j = 1; j < celebCastN(mv)[0]; j++) { const q = makePlayer('off', 0, 0, 80 + j * 3, { grp: j % 2 ? 'OL' : 'WR', group: j % 2 ? 'OL' : 'WR' }); q.faceShow = q.face; mates.push(q); }   // (a TEAMMATES move: its fewest teammates, plain bodies in his kit)
      clock = 0;
      const c = celebMake(cd.id, p, mates, { t0: 0, keep: true, env: { away: 1, goalX: 1.5 * YD, postX: 2.2 * YD, mid: 0, yLo: -1e9, yHi: 1e9 } });
      Object.assign(c.cels[0], { aim: 0.2, dist: 1 }); c.cast.forEach((q, k2) => { q.cel = c.cels[k2]; });
      cd.p = p; cd.c = c; cd.secs = c.mv.secs;
    }
    const N = PCRU.cardN, t = cd.secs * i / (N - 1), p = cd.p; clock = t;
    pcrCvPose(cd, t);
    ctx.save(); ctx.setTransform(PCRU.cardK, 0, 0, PCRU.cardK, 0, 0);   // (a capped bake scale: small frames, never canvas-sized ones)
    try { cd.fr[i] = ctxBake(0, 0, b.w, b.h, () => { ctx.save(); ctx.translate(b.w / 2, oy); ctx.scale(k * pcrCvK(cd), k * pcrCvK(cd)); pcrCvMen(cd); ctx.restore(); }); } finally { ctx.restore(); }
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
function pcrCvPose(cd, t) { celebPlace(cd.c, Math.max(0, Math.min(cd.secs, celebWarp(cd.c.mv, cd.c.cels[0], t)))); const hx = cd.p.x, hy = cd.p.y, C = cd.c.cast; for (let i = 0; i < C.length; i++) { C[i].x -= hx; C[i].y -= hy; } }   // (the card's men at move time t, the hero at the card's spot: their own scratch bodies, nothing of the game's)
const pcrCvK = cd => cd.c && cd.c.cast.length > 1 ? PCR.shop.teamK : 1;   // (a TEAMMATES card: the group drawn smaller so it fits)
function pcrCvMen(cd) { const C = cd.c ? cd.c.cast.slice().sort((a, b) => a.y - b.y) : [cd.p]; for (let i = 0; i < C.length; i++) drawPlayer(C[i]); }   // (back to front)   // (the card's man at move time t: his own scratch body, nothing of the game's)
function pcrCvDraw(cd, b) {   // a card's preview: the first frame, the move played live at the paint rate, then its last frame held
  const n = cd.n; if (!n) return;
  let i = 0;
  if (cd.t0 >= 0 && n === PCRU.cardN) { const u = (uiNow() - cd.t0) / 1000; i = u >= cd.secs ? n - 1 : 0;
    if (u < cd.secs && cd.c) {   // (playing: drawn now, one drawPlayer a card, the bake's own transform at the card's spot; clock and the kit put back)
      menuMoving = true;
      const kt = season.team, F = PCR_FIG, B = F.box, k = F.k * b.h / B.h, oy = (F.oy - B.y) * b.h / B.h, c0 = clock, keep = Object.assign({}, TEAMS.off);
      Object.assign(TEAMS.off, makeKit(kt, 'home')); ctx.save();
      try { clock = u; pcrCvPose(cd, u); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); ctx.translate(b.x + b.w / 2, b.y + oy); ctx.scale(k * pcrCvK(cd), k * pcrCvK(cd)); pcrCvMen(cd); }
      catch (e) { console.warn(e); cd.bad = true; }
      finally { ctx.restore(); clock = c0; Object.assign(TEAMS.off, keep); }
      return; } }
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
      if (cd.bad && PCR_ICO_PIC[id] && DOODLE[PCR_ICO_PIC[id]]) { ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2 - 8); ctx.scale(b.h * 0.4, b.h * 0.4); ctx.lineJoin = ctx.lineCap = 'round'; ddSeed = 7919; try { DOODLE[PCR_ICO_PIC[id]]({ k: PCR_ICO_PIC[id], c: '#ff9f1c', p: 1, seed: 7 }, 1, 1); } catch (e) {} finally { ctx.restore(); } }   // (a reel has no celebration preview: its doodle)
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
const pcrGrNow = gr => Math.max(0, Math.min(100, pcrGrPct(gr.v, gr.a) - (gr.to || 0)));   // (the game's grade: the marks' average less the turnovers' flat hits, gr.to)
const pcrGrHas = gr => !!gr && (gr.a > 0 || gr.to > 0);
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
  pcrTrust(v * w * R.trustK); grsMark(v); pcrPtMark(id);
  if (PCR_JOB_BAD[id]) G.bad = (G.bad || 0) + 1; else if (PCR_JOB_OK[id]) G.good = (G.good || 0) + 1;   // (BY THE BOOK: every assignment right)
}
// a turnover of his (id pick / fum): outside the average, a flat hit on the game's grade of PCR.gr.to.pts (a whole letter: three steps of cut)
// x k = his share of the fault (1, half, 0) x the coach's minus; trust takes the matching hit, the corner rubs the letter out hard in red
function pcrGrTo(id, k) {
  const G = pcr.g, R = PCR.gr; if (!G || pcr.col || !pcrGameOn() || !(k > 0)) return;
  const hit = R.to.pts * k * pcrCoachStyle(season.team).minus, gr = G.gr || (G.gr = { v: 0, a: 0, sub: {} });
  gr.to = (gr.to || 0) + hit;
  pcrTrust(-hit * R.to.trust); grsMark(-1); GRS.hard = true; pcrPtMark(id);
  G.bad = (G.bad || 0) + 1;
}
const PCR_JOB_OK = { route: 1, blkOk: 1, comp: 1, cfOpen: 1 }, PCR_JOB_BAD = { routeBad: 1, blkMiss: 1, blkWrong: 1, sackBad: 1 };
function pcrGrTick(G, r, dt) {   // (every step of a play you are on the field for) what the whistle's marks read: the throw, the route's first point, blocks, a scramble
  if (!G || pcr.col) return;
  if (state === 'pre') { G.grS = 0; G.ptWB = 0; G.ptQB = 0; if (G.grA0 == null) G.grA0 = audiblesLeft; return; }
  if (!r || state === 'done') return;
  if (!G.grS) { G.grS = 1; G.grT0 = clock; G.grX = r.x; G.grY = r.y; G.grRd = Infinity; G.grThT = -1; G.grThS = 0; G.grBT = 0; G.grM = 0; G.grAs = r.assign || null; G.grAD = G.grAs ? Math.hypot(r.x - G.grAs.x, r.y - G.grAs.y) / YD : 0; G.grScr = 0;
    G.grHot = hotUsed.size > 0 || (G.grA0 != null && audiblesLeft < G.grA0) ? 1 : 0; G.grA0 = null; }
  if (G.grThT < 0 && state === 'flight') { G.grThT = clock - G.grT0; G.grThS = tgt ? pcrGrSep(tgt) : 0; if (G.cf === runPid && G.cfSep < 0) G.cfSep = pcrGrSep(r); if (pcr.pos === 'WR') pcrPtThrowNote(r); }
  if (G.grThT < 0 && !isRunPlay && r.path && r.path.length) { const q = Math.hypot(r.x - r.path[0][0], r.y - r.path[0][1]); if (q < G.grRd) G.grRd = q; }
  if (pcr.pos === 'QB') { if (state === 'run' && runner === r && G.call && !G.call.run) G.grScr = 1; return; }
  pcrPtTick(G, r);
  if (isRunPlay && r !== runner) { let hit = false; for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.blockers && d.blockers.indexOf(r) >= 0) { G.grM |= 1 << i; hit = true; } } if (hit) G.grBT += dt; }
}
function pcrGrPlay(L) {   // (pcrTally) this play's marks
  const G = pcr.g, R = PCR.gr, K = R.keys[pcr.pos]; if (!G || !K) return;
  const T = G.grL || (G.grL = {}), n = k => (L[k] || 0) - (T[k] || 0), mk = pcrGrMark, live = G.grS && !pcr.col; G.grS = 0;
  if (live && pcr.pos === 'QB') {
    const wild = n('pi') > 0 || (G.grThT >= 0 && !n('pc') && !n('pt') && !!tgt && Math.hypot(ball.x - tgt.x, ball.y - tgt.y) > R.missYd * YD);   // (picked, or far off its man: the read earns nothing)
    if (G.grThT >= 0 && !wild) { mk(G.grThS >= R.openYd ? 'open' : G.grThS < R.covYd ? 'cov' : null); mk('clean'); }
    else if (G.grThT >= 0 && G.grThS < R.covYd) mk('cov');
    if (n('sq') > 0 && clock - G.grT0 >= R.sackS) mk('sackBad');
    if (G.grScr) mk('scramble');
    for (let i = n('pc'); i > 0; i--) mk('comp'); for (let i = n('pt'); i > 0; i--) mk('td');
    const heave = (game.quarter === 2 || game.quarter >= 4) && game.secs <= R.to.heaveS;   // (a heave at the end of a half: nothing; a pick off a tip or his receiver's hands: half)
    for (let i = n('pi'); i > 0; i--) pcrGrTo('pick', heave ? 0 : ball.tipped || ball.text === 'Dropped!' ? R.to.half : 1);
    for (let i = n('fm'); i > 0; i--) pcrGrTo('fum', ball.blindStrip ? 0 : 1);   // (stripped from his blind side: not his)
    if (G.grHot && (n('py') + n('cy') >= R.audYd || n('pt') + n('ct') > 0)) mk('cmd');
  } else if (live && pcr.pos === 'WR') {
    const r = pcrMineR(); pcrPtCtx(G, r);
    if (r && isRunPlay && r !== runner) {
      const as = G.grAs, ai = !as ? -1 : dl.indexOf(as) >= 0 ? dl.indexOf(as) : back7.indexOf(as) >= 0 ? dl.length + back7.indexOf(as) : -1;
      const reach = clock - G.grT0 >= R.blkMinS + G.grAD / R.routeV;   // (had the time to get to his man: no minus for a block he couldn't reach)
      if (!G.grM) { if (reach) mk('blkMiss'); }
      else { let b = 0; for (let m = G.grM; m; m &= m - 1) b++; mk(ai < 0 || (G.grM >> ai) & 1 ? 'blkOk' : reach ? 'blkWrong' : null); if (G.grBT >= R.blkS) mk('blkEff'); if (b >= 2) mk('multi'); }
      for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.flat && d.flat.t >= G.grT0 && d.pancakeTried && d.pancakeTried.has(r)) mk('pancake'); }
    } else if (r && !isRunPlay && r.path && r.path.length) {
      const t = G.grThT >= 0 ? G.grThT : clock - G.grT0, need = Math.hypot(G.grX - r.path[0][0], G.grY - r.path[0][1]) / YD / R.routeV + R.routeSlack;
      if (G.grRd <= R.routeYd * YD) mk('route'); else if (t >= need && G.grRd > R.routeBad * YD) mk('routeBad');
    }
    if (G.cf === runPid && G.cfSep < 0 && r) G.cfSep = pcrGrSep(r);
    if (G.cf === runPid) mk(G.cfSep >= R.openYd ? 'cfOpen' : G.cfSep < R.covYd ? 'cfCov' : null);
    for (let i = n('rc'); i > 0; i--) mk('catch'); for (let i = n('rt'); i > 0; i--) mk('td'); for (let i = n('dr'); i > 0; i--) mk('drop'); for (let i = n('fm'); i > 0; i--) pcrGrTo('fum', 1);
    if (n('dr') > 0 && ball.picked && ball.text === 'Dropped!') pcrGrTo('pick', R.to.half);   // (his drop turned into a pick: half)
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
  const R = PCR.gr, p = pcrGrNow(gr), A = pcrGpa();
  pcrTrust((p - R.expect[me && pcrStarts(me) ? 0 : 1] - pcrCoachStyle(season.team).ex) * R.curveK);
  A.sum += p; A.n++; pcr.grLast = { p, l: pcrGrLetter(p), sub: gr.sub };   // (the last graded game, for the screens)
}
// --- career grade corner
// the live game's grade in the field's top right corner, shown only after a whistle that marked you: an arrow a mark, then the letter if it changed (old one erased, new one penciled)
// GRS = the show record, set in the step (grsMark from pcrGrMark, grsTick from update), only read by grsDraw. Not saved: a new pcr.g starts blank
const GRS_T = { r: 40, mx: 14, my: 60, arrow: 0.5, erase: 0.4, write: 0.55, hold: 1.4, fade: 0.5, vol: 0.35, ms: 520, font: 'bold 50px monospace', wob: 1.2, ring: '#c0392b',
  hard: { k: 2.2, vol: 0.6, col: 'rgba(192,57,43,0.75)' },   // a turnover's rub-out: k x the scrub's shake and size, red
  up: '#2e8b57', dn: '#c0392b', ink: { A: '#2e7d4f', B: '#2e7d4f', C: '#8a6d00', D: '#b03030', F: '#b03030' } };   // r = the paper's half size, my = below the TIMEOUT / REPLAY row (TOP_BAR + 12 .. + 50); times in s
const GRS = { g: null, q: new Int8Array(32), n: 0, t: -1, from: '', to: '', cur: '', s: 0, hard: false };   // q = this whistle's marks (1 / -1), cur = the letter last written, s = cues played (1 eraser, 2 pencil), hard = a turnover's red scrub
function grsLetter() { const gr = pcr.g && pcr.g.gr; return pcrGrHas(gr) ? pcrGrLetter(pcrGrNow(gr)) : ''; }
function grsMark(v) {   // (pcrGrMark) one mark into the show
  const S = GRS; if (S.g !== pcr.g) { S.g = pcr.g; S.cur = ''; S.t = -1; }
  if (S.t < 0 || S.t > S.n * GRS_T.arrow) { if (S.t >= 0) S.cur = S.to; S.t = 0; S.n = 0; S.s = 0; S.from = S.cur; S.hard = false; }
  if (S.n < S.q.length) S.q[S.n++] = v > 0 ? 1 : -1;
  S.to = grsLetter();
}
function grsEnd() { const T = GRS_T, S = GRS, A = S.n * T.arrow; return S.from === S.to ? A : A + (S.from ? T.erase : 0) + T.write + T.hold + T.fade; }
function grsTick(dt) {   // (update, every step while a show runs) its clock and its two cues
  const S = GRS, T = GRS_T; if (S.t < 0) return;
  if (S.g !== pcr.g || (state !== 'done' && state !== 'pre')) { S.cur = S.to; S.t = -1; return; }   // (a snap or a new game ends it)
  S.t += dt; const A = S.n * T.arrow;
  if (S.from !== S.to) {
    if (S.s < 1 && S.from && S.t >= A) { S.s = 1; sndRec('eraser', S.hard ? T.hard.vol : T.vol, { ms: T.ms, fade: 160 }); }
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
  ctx.fillStyle = 'rgba(255,253,244,0.8)'; ctx.beginPath(); ctx.ellipse(cx, cy, r - 2, r * 0.9 - 2, 0, 0, Math.PI * 2); ctx.fill();   // (a little paper under the letter, so it reads over the grass)
  ctx.strokeStyle = T.ring; ctx.lineWidth = 3; ctx.lineCap = 'round';   // (a teacher's red pencil circle, no box: two loose loops)
  for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(cx + (Math.random() - 0.5) * T.wob, cy + (Math.random() - 0.5) * T.wob, r - k * 2, r * 0.9 - k * 2, -0.2 + k * 0.15, 0.3 + k * 0.4, 0.3 + k * 0.4 + Math.PI * 2 * (0.95 + k * 0.03)); ctx.stroke(); }
  if (t < A) {   // an arrow a mark
    const i = Math.min(S.n - 1, Math.floor(t / T.arrow)), u = (t - i * T.arrow) / T.arrow, up = S.q[i] > 0, d = up ? -1 : 1, off = (1 - Math.min(1, u * 3)) * 8 * -d;
    ctx.strokeStyle = up ? T.up : T.dn; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const jx = (Math.random() - 0.5) * T.wob, jy = (Math.random() - 0.5) * T.wob;
      ctx.beginPath(); ctx.moveTo(cx + jx, cy - d * 16 + off + jy); ctx.lineTo(cx + jx, cy + d * 4 + off); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx, cy + d * 18 + off); ctx.lineTo(cx - 11, cy + d * 3 + off); ctx.lineTo(cx + 11, cy + d * 3 + off); ctx.closePath(); ctx.fill();
  } else if (ch) {
    ctx.font = T.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (S.from && t < w0) {   // the old letter rubbed out
      const u = (t - e0) / T.erase, hk = S.hard ? T.hard.k : 1; ctx.globalAlpha = a * (1 - u); ctx.fillStyle = T.ink[S.from[0]] || '#333'; ctx.fillText(S.from, cx + Math.sin(t * 60) * 2 * u * hk, cy + 2);
      ctx.globalAlpha = a * (S.hard ? 0.8 : 0.5) * Math.sin(u * Math.PI); ctx.fillStyle = S.hard ? T.hard.col : '#d9d4c4'; ctx.fillRect(cx - 26 * (S.hard ? 1.15 : 1) + Math.sin(t * 40 * hk) * 6 * hk, cy - 18, 52 * (S.hard ? 1.15 : 1), 38);   // (a turnover: scrubbed harder, in red)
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
const PCR_RES_T = { barS: 0.9, subs: { WR: ['ROUTES', 'BLOCKING', 'HANDS', 'AWARENESS'], QB: ['READS', 'POCKET', 'ACCURACY', 'COMMAND'] }, lit: '#d9a21b', stamp: { start: '#2e8b57', bench: '#c0392b' } };   // barS = the bar's move in s
let PCR_RES = null;   // { t0, t1, out, gr (pcr.grLast or null), at = when the bar's move began (uiNow), p0 / p1 = position trust at kickoff / now }
function pcrResNote(G) {   // (pcrGameDone) what the result screen shows
  const t0 = G ? G.t0 : pcr.trust, t1 = pcr.trust;
  PCR_RES = { t0, t1, out: !G || G.out, gr: G && G.gr ? pcr.grLast : null, at: null, p0: G && G.pt0 != null ? G.pt0 : null, p1: pcrPtHome(), buy: PCR_BUY_NOTE }; PCR_BUY_NOTE = [];   // (p0 / p1 = QB TRUST at kickoff / now)
}
function pcrInkLetter(l, x, y, size) {   // a pencil letter: drawn twice, a fixed little offset (a still screen never wobbles)
  ctx.fillStyle = GRS_T.ink[l[0]] || RES.line; ctx.font = `bold ${size}px monospace`;
  ctx.globalAlpha = 0.55; ctx.fillText(l, x + 0.8, y + 0.6); ctx.globalAlpha = 1; ctx.fillText(l, x, y);
}
function pcrGpaDraw() {   // (pcrHomeDraw, in season) the season's average letter, circled in pencil, right of THIS WEEK
  const a = pcrGpaAvg(); if (a == null) return;
  const l = pcrGrLetter(a), cx = 1178, cy = 251;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillStyle = RES.dim; uiText(pcrGpa().n ? 'SEASON GRADE' : 'LAST SEASON', cx - 22, cy, 170, 22, 15, 1);
  ctx.textAlign = 'center'; pcrInkLetter(l, cx, cy + 1, 20); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5;
  for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 0.6, cy + k * 0.4, 18 - k, 13 + k, -0.1 + k * 0.12, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
function pcrResPanel(x, y, w, h) {
  const P = PCR_RES, T = PCR_RES_T, Gs = PCR.game; resPanel(x, y, w, h, [['COACH TRUST', 16]]);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (P.buy && P.buy.length) { ctx.textAlign = 'right'; ctx.fillStyle = '#8a5a00'; uiText(P.buy.map(b => `${b[0]} ${b[1]}`).join('   '), x + w - 12, y + 16, w * 0.62, 16, 12, 1); ctx.textAlign = 'center'; }   // (what each bought thing added this game)
  const ry = y + 50, gr = !P.out && P.gr;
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
  const e = u * u * (3 - 2 * u), v = P.out ? P.t0 : P.t0 + (P.t1 - P.t0) * e, bx = x + 16, by = y + 78, bw = w - 150;
  pencilBar(bx, by, bw, 18, v / 100, v >= 50 ? 'green' : v >= 30 ? 'yellow' : 'red', 16, 5); pcrTrustTicks(bx, by, bw);
  const TT = pcrPos().trust; for (let i = 1; i < TT.length; i++) if (TT[i].t > v) { const tx = bx + bw * TT[i].t / 100; ctx.strokeStyle = T.lit; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx, by - 6); ctx.lineTo(tx + 1, by + 24); ctx.stroke(); break; }
  const d = P.out ? 0 : Math.sign(Math.round(P.t1 - P.t0));
  if (d) { const ax = bx + bw + 24, ay = by + 9, c = d > 0 ? GRS_T.up : GRS_T.dn; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay + d * 10); ctx.lineTo(ax, ay - d * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, ay - d * 12); ctx.lineTo(ax - 8, ay - d * 1); ctx.lineTo(ax + 8, ay - d * 1); ctx.closePath(); ctx.fill(); }
  if (P.p1 != null && pcrPtLive()) {   // QB TRUST (a QB: his partner receiver's): kickoff -> now, an arrow when it moved
    const p0 = P.p0 != null ? P.p0 : P.p1, q = p0 + (P.p1 - p0) * e, qy = y + 110, lv = pcrPtLv(q);
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(pcr.pos === 'WR' ? 'QB TRUST' : 'WR TRUST', bx, qy, 110, 16, 13, 1);
    pencilBar(bx + 116, qy - 6, bw - 116, 12, q / 100, lv >= 3 ? 'green' : lv >= 1 ? 'yellow' : 'red', 12, 6);
    const dq = Math.sign(Math.round(P.p1 - p0));
    if (dq) { const ax = bx + bw + 24, c = dq > 0 ? GRS_T.up : GRS_T.dn; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ax, qy + dq * 7); ctx.lineTo(ax, qy - dq * 1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, qy - dq * 9); ctx.lineTo(ax - 6, qy - dq * 1); ctx.lineTo(ax + 6, qy - dq * 1); ctx.closePath(); ctx.fill(); }
    ctx.textAlign = 'center';
  }
  // STARTER / BENCHED: trust crossed the coach's line this game
  const st = !P.out && P.t0 <= Gs.startT && P.t1 > Gs.startT ? 'start' : !P.out && P.t0 >= Gs.benchT && P.t1 < Gs.benchT ? 'bench' : null;
  if (st && u >= 1) { ctx.translate(x + w - 62, y + 60); ctx.rotate(-0.18); ctx.strokeStyle = T.stamp[st]; ctx.fillStyle = T.stamp[st]; ctx.lineWidth = 3; ctx.strokeRect(-52, -16, 104, 32);
    uiText(st === 'start' ? 'STARTER' : 'BENCHED', 0, 1, 96, 26, 20, 1); }
  ctx.restore();
}
