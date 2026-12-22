// --- player career: tables
// CAREER mode: you are one drafted player (an open PCR.pos row: QB or WR today), not the coach. The computer runs your team like any other.
// PCR = every tunable and table, pcr = the career's state (null = not in a Career; saved as the save's `pcr` block), pcrOn() = a Career game / week
// is the one on screen. Loaded after 00-16: nothing earlier touches PCR / pcr at load time, only inside functions.
// Every position difference comes from PCR.pos[pos]: arch (archetypes: base attribute weights summing to 5, `cap` = a low ceiling for one attribute,
// ht / wt = body offsets from the group's average, fit = what a team's scheme rewards, sig = signature perk id), goals, perks, ink, drills, trust tiers,
// chem (the REPS partner), depth (how many of the group play), snap (how your snaps come), age (decline start vs the group's), ev (events tag), rival.
// A new position's row also needs: side ('off' | 'def' | 'st'), jobs (PCR.jobs; the first = its core), reps / drills (PRAC_DRILLS ids: a few players / the team),
// film (a PCR_FILMS kind), market { k (null = from the league), ageAt, yrs, inc [{ key, n, cr, name }] }, perks (PCR.perks ids), body { ht, wt } (offset ranges),
// arch[x].line, stat (main PST key), ptLbl / ptName, rivalG, req / wish (groups), mat (NEW PLAYER button look), hand / kr flags. DEV.pcrRows checks the ids.
// the Career's own button labels wear the franchise's button materials (10, BTN_LABEL_MAT: new keys only)
Object.assign(BTN_LABEL_MAT, { 'EXTEND': BM('contract', null, 'gold'), 'RENEGOTIATE': BM('contract', null, 'gold'), 'REQUEST A PLAYER': BM('carbon', 'btnSwap'), 'TRADE TALK': BM('carbon', 'btnSwap'), 'GEAR': BM('clipboard', 'btnJersey'), 'DRAFT NIGHT': BM('ticket', 'btnFootball'), 'PERKS': BM('foil', 'star'),
  'STANDINGS': BM('clipboard', 'btnPodium'), 'DRILL': BM('playbook', 'btnCone'), 'REPS': BM('card', 'btnFootball', 'go'), 'FILM': BM('card', 'btnFilm', 'go'), 'REST': BM('sticky'),
  'RETIRE': BM('card', null, 'danger'), 'DEMAND TRADE': BM('carbon', 'btnSwap'), 'TRANSFER': BM('carbon', 'btnSwap'), 'SIM IT': BM('dice', 'dice') });
// NEW PLAYER's own button looks, passed by button (the rect's `mat`), never by label: recruit cards, position buttons, the CUSTOM gear card
Object.assign(DOODLE, {
  btnPodium(ic) { const h = [0.7, 1.1, 0.45], x0 = [-0.32, -0.95, 0.32], c = ['#c99a1b', '#8d99a6', '#a8683a'];   // (a ranked podium: 1 in the middle, 2 left, 3 right)
    for (let i = 0; i < 3; i++) { const y = 0.85 - h[i] * (i === 0 ? 1.45 : 1); ddShape([[x0[i], y], [x0[i] + 0.63, y], [x0[i] + 0.63, 0.85], [x0[i], 0.85]], c[i]); }
    ddLine([[-0.12, -0.55], [0, -0.68], [0, -0.3]], '#3b3320', 0.08); ddLine([[-1, 0.85], [1, 0.85]], '#3b3320', 0.08); },
  btnGlove(ic) { const c = ic.c || '#3a7d44'; ddShape([[-0.55, 0.9], [-0.6, 0.1], [-0.95, -0.25], [-0.8, -0.4], [-0.45, -0.15], [-0.45, -0.85], [-0.25, -0.9], [-0.15, -0.3], [-0.05, -0.95], [0.15, -0.95], [0.2, -0.3], [0.35, -0.85], [0.55, -0.8], [0.5, -0.2], [0.7, -0.6], [0.88, -0.5], [0.6, 0.3], [0.5, 0.9]], c); ddLine([[-0.55, 0.62], [0.52, 0.62]], '#ffffff', 0.1); },
  btnLock(ic) { const c = ic.c || '#8a2a2a'; ddLine([[-0.45, -0.05], [-0.45, -0.5], [-0.3, -0.82], [0, -0.92], [0.3, -0.82], [0.45, -0.5], [0.45, -0.05]], c, 0.16); ddShape([[-0.75, -0.05], [0.75, -0.05], [0.75, 0.9], [-0.75, 0.9]], c); ddShape([[-0.1, 0.25], [0.1, 0.25], [0.07, 0.6], [-0.07, 0.6]], '#ffffff'); },   // (the lockdown corner)
  btnSled(ic) { const c = ic.c || '#5b4a2e'; ddLine([[-0.95, 0.8], [0.95, 0.8]], c, 0.12); for (const x of [-0.55, 0.55]) { ddLine([[x, 0.8], [x, 0.1]], c, 0.1); ddShape([[x - 0.32, -0.75], [x + 0.32, -0.75], [x + 0.32, 0.15], [x - 0.32, 0.15]], ic.c2 || '#c0392b'); } },   // (a two-man blocking sled)
  btnBolt(ic) { ddShape([[0.25, -0.95], [-0.55, 0.12], [-0.05, 0.12], [-0.3, 0.95], [0.6, -0.2], [0.08, -0.2], [0.4, -0.95]], ic.c || '#e0a10a'); },   // (the pass rush: off the ball like lightning)
  btnTarget(ic) { const c = ic.c || '#2f5fa8', R = [0.9, 0.55, 0.2]; for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 16; i++) pts.push([Math.cos(i / 16 * 6.283) * R[k], Math.sin(i / 16 * 6.283) * R[k]]); ddLine(pts, c, 0.1); } ddLine([[-1, 0], [1, 0]], c, 0.07); ddLine([[0, -1], [0, 1]], c, 0.07); },   // (the linebacker: find the ball, fill)
  btnTE(ic) { ddShape([[-0.85, 0.2], [0.85, 0.2], [0.85, 0.9], [-0.85, 0.9]], ic.c2 || '#7a6a4a'); ctx.save(); ctx.translate(0.05, -0.38); ctx.rotate(-0.4); ctx.scale(0.62, 0.62); DOODLE.btnFootball({ c: ic.c || '#8b4a1f' }, 0); ctx.restore(); },   // (block, then catch: a ball over a pad)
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
  pcrTE: pcrPosKind('#efe7d6', 'rgba(110,90,50,0.5)', b => { ctx.fillStyle = 'rgba(122,106,74,0.22)'; ctx.fillRect(b.x + 8, b.y + b.h - 14, b.w - 16, 5); }),   // (a blocking strip under the ball)
  pcrOL: pcrPosKind('#ecdcc0', 'rgba(100,70,30,0.55)', b => { ctx.strokeStyle = 'rgba(100,70,30,0.25)'; ctx.lineWidth = 2; for (let x = b.x + 10; x < b.x + b.w - 6; x += 16) { ctx.beginPath(); ctx.moveTo(x, b.y + b.h - 8); ctx.lineTo(x + 8, b.y + b.h - 16); ctx.stroke(); } }),   // (trench chalk hash)
  pcrDL: pcrPosKind('#fbf1d4', 'rgba(150,110,20,0.55)', b => { ctx.strokeStyle = 'rgba(224,161,10,0.35)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + 14 + i * 9); ctx.lineTo(b.x + 30, b.y + 14 + i * 9); ctx.stroke(); } }),   // (speed lines)
  pcrLB: pcrPosKind('#e2e9f4', 'rgba(47,95,168,0.5)', b => { ctx.strokeStyle = 'rgba(47,95,168,0.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x + b.w - 26, b.y + 20, 9, 0, 6.283); ctx.stroke(); }),   // (a coach's O)
  pcrDB: pcrPosKind('#f3e3e3', 'rgba(130,60,60,0.5)', b => { ctx.strokeStyle = 'rgba(150,60,60,0.28)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const x = b.x + b.w - 44 + i * 12; ctx.beginPath(); ctx.moveTo(x, b.y + 12); ctx.lineTo(x + 8, b.y + 22); ctx.moveTo(x + 8, b.y + 12); ctx.lineTo(x, b.y + 22); ctx.stroke(); } }),   // (a coach's X marks)
  pcrGear: { hero: true, anim: true, paper: '#fbfaf3', ink: '#5b6470', icoLive: true, shape: BTN_KIND.index.shape, body: BTN_KIND.index.body,
    fx(st, b, ic) { if (!ic) return; const k = ic.r / 25; ctx.save(); ctx.translate(ic.x, ic.y); ctx.rotate(bmSec(st) * 2.4 * st.k); ctx.scale(k, k); gearIcon({ x: -0.5, y: -1.5, w: 1, h: 1 }, '#6b7480'); ctx.restore(); if (st.k > 0.01) menuMoving = true; },
    snd: v => sndRec('eraser', v, { ms: 260, fade: 120 }) },
});
// a layout rect by index, made once and kept: menuBtn keeps a button's hover / press easing on its rect object, so a fresh object each frame never animates
function pcrRects(f) { const C = new Map(); return (i, n) => { const k = n == null ? i : i * 64 + n; let b = C.get(k); if (!b) C.set(k, b = f(i, n)); return b; }; }
const PCR = {
  bars: { m: { x: 140, y: 640, w: 520, h: 56 }, c: { x: 690, y: 640, w: 560, h: 56 }, mGood: 60, mBad: 40, cGood: 75, cBad: 50 },   // the PLAYER screen's MORALE / CONDITION bars (under the panels, right of BACK); green from Good, red under Bad
  rec: {   // recruit type: raw = starting attribute total (of 75), pts = potential (of 60), stock = draft stock 0-1, patience = x trust lost
    five: { name: 'FIVE-STAR', stars: 5, tip: 'Big talent and draft buzz, but coaches lose patience fast', raw: 43, pts: 48, stock: 0.95, patience: 1.4 },
    three: { name: 'THREE-STAR', stars: 3, tip: 'A steady start with room to grow either way', raw: 38, pts: 50, stock: 0.6, patience: 1 },
    walk: { name: 'WALK-ON', stars: 0, tip: 'Low start, big ceiling, and coaches give you time', raw: 33, pts: 55, stock: 0.25, patience: 0.8 },
  },
  recOrder: ['five', 'three', 'walk'],
  pos: {
    QB: { open: true, name: 'QUARTERBACK', side: 'off', gm: 'pp', jobs: ['THROW', 'CARRY'], chem: 'WR', depth: 1, snap: 'start', age: 3, ev: 'qb', rival: 'def', rivalG: ['CB', 'S', 'LB', 'DL'], hand: true, stat: 'py', ptLbl: 'WR TRUST', ptName: true,
      // keys = what he can press: [moment, key id (pcrKeyLabel), touch words, what it does, trust gate, this play's job] (the CONTROLS page, the route card, the sticky note)
      keys: [['pre', 'next', 'NEXT', 'Next coach note'], ['pre', 'drag', 'Drag the QB', 'Snap and aim'], ['pre', 'click', 'Tap a receiver', 'Hot route', 'hot'], ['pre', 'aud', 'AUDIBLE', 'Audible', 'aud'], ['pre', 'aud', 'AUDIBLE', 'Wave off a run', 'wave'],
        ['pre', 'back', 'Tap the back', 'Back runs a route or blocks'], ['pre', 'to', 'TIMEOUT', 'Timeout', 'to'], ['route', 'drag', 'Lift your finger', 'Let go to throw'], ['route', 'lob', TOUCH_GESTURES.lob.short, 'Lob or bullet'],
        ['ball', 'moves', 'Gestures', 'Juke, spin, hurdle, stiff arm']],
      reps: ['rings'], drills: ['pocket', 'twomin', 'redzone', 'hot', 'onrun'], film: 'cover', bat: ['rings', 'pocket', 'twomin'], batLean: { blk: 'pocket', big: 'rings', book: 'hot' }, batAt: { rings: 'acc', pocket: 'awr', twomin: 'awr', hot: 'awr' }, perks: ['qbTouch', 'qbDeep', 'qbRun', 'qbRead', 'qbSecure'], ink: {}, req: ['WR', 'TE', 'OL', 'RB'], wish: ['QB', 'WR', 'OL', 'RB', 'TE'],
      market: { k: 1, ageAt: 30, yrs: [1, 4], inc: [{ key: 'py', n: 3000, cr: 3, name: 'PASS YD' }] }, body: { ht: [-2, 2], wt: [-15, 13] }, mat: ['pcrQB', 'btnFootball'],
      // trust milestones (pcr.trust 0-100), each with its unlock note: hot routes / audibles allowed, to = timeouts, wave = Q turns a run call into a pass, call = you call your own plays, fourth = 4th down and the try are yours
      trust: [{ t: 0, aud: 0, hot: 0, n: 'Coach calls it all' }, { t: 25, aud: 0, hot: 1, n: 'One hot route a game' }, { t: 40, aud: 0, hot: 1, to: 1, n: 'Timeouts are yours' },
        { t: 50, aud: 1, hot: 1, to: 1, wave: 1, n: 'One audible. Q waves off a run' }, { t: 65, aud: 9, hot: 9, to: 1, wave: 1, n: 'Hot routes and audibles, any time' },
        { t: 80, aud: 9, hot: 9, to: 1, wave: 1, call: 1, n: 'Call your own plays' }, { t: 90, aud: 9, hot: 9, to: 1, wave: 1, call: 1, fourth: 1, n: 'Fourth down is your call' }],
      tw: { win: 3, loss: -4, goal: 3 },   // trust per win / loss / goal met (losses x the recruit's patience); a play's trust = its marks (PCR.gr)
      tk: ['pc', 'pt', 'pi', 'sq', 'fm'], toKeys: ['pi', 'fm'],   // (your PST line's keys trust reads after each play; the turnovers that bench you)
      goals: ['catch', 'air', 'td'],   // GOAL_DEFS ids the QB's three goals a game come from
      arch: {
        pocket: { name: 'POCKET PASSER', w: { str: 0.9, spd: 0.7, acc: 1.35, pow: 1.0, awr: 1.05 }, cap: { spd: 8 }, ht: 1, wt: 4, fit: { pass: 1, form: 0.5 }, sig: 'qbTouch', line: 'Accurate from a clean pocket' },
        gun: { name: 'GUNSLINGER', w: { str: 1.0, spd: 0.85, acc: 0.95, pow: 1.35, awr: 0.85 }, cap: { awr: 9 }, ht: 1, wt: 8, fit: { pass: 1, form: 0 }, sig: 'qbDeep', line: 'Big arm, takes chances' },
        scram: { name: 'SCRAMBLER', w: { str: 0.9, spd: 1.4, acc: 0.85, pow: 0.95, awr: 0.9 }, cap: { acc: 10 }, ht: -1, wt: -10, fit: { pass: -1, form: -0.5 }, sig: 'qbRun', line: 'Makes plays with his legs' },
        gen: { name: 'FIELD GENERAL', w: { str: 0.85, spd: 0.8, acc: 1.05, pow: 0.9, awr: 1.4 }, cap: { pow: 9 }, ht: 0, wt: 0, fit: { pass: 0.5, form: 0.5 }, sig: 'qbRead', line: 'Reads the defense first' },
      } },
    WR: { open: true, name: 'RECEIVER', side: 'off', gm: 'pp', jobs: ['ROUTE', 'BLOCK', 'RETURN'], chem: 'QB', depth: 3, snap: 'form', age: -1, ev: 'wr', rival: 'CB', rivalG: ['CB'], kr: true, stat: 'ry', ptLbl: 'QB TRUST',
      keys: [['pre', 'next', 'NEXT', 'Next coach note'], ['pre', 'ready', 'Tap the field', 'Ready, snap it now'], ['pre', 'call', 'Tap after the snap', 'Call for it'], ['pre', 'hand', 'Tap your circle', 'Change your route', 'route'],
        ['route', 'move', 'Swipe a way', 'Release, then cut'], ['route', 'call', 'Tap', 'Call for it'], ['route', 'hand', 'R button', 'Fight a hand off'],
        ['air', 'airSteer', 'Stick', 'Steer at the X'], ['air', 'cW', 'Swipe up', 'Go up for it'], ['air', 'cS', 'Swipe down', 'Dive and secure it'], ['air', 'cD', 'Swipe back', 'One hand'], ['air', 'cA', 'Swipe forward', 'Catch it in stride'], ['air', 'hand', 'Tap R', 'Push off. Hold = flag'], ['ball', 'moves', 'Gestures', 'Juke, spin, hurdle, stiff arm'], ['block', 'steer', 'Stick', 'Hold toward your man']],
      reps: ['routes', 'release', 'contest', 'toetap'], drills: ['wr7'], film: 'cover', bat: ['routes', 'release', 'contest'], batLean: { blk: 'release', big: 'toetap', book: 'routes' }, batAt: { routes: 'agi', release: 'str', contest: 'ctc', toetap: 'ctc' }, perks: ['wrRelease', 'wrBreak', 'wrJump', 'wrHands', 'wrYac', 'wrFeet'], ink: {}, req: ['QB', 'WR', 'TE', 'OL', 'RB'], wish: ['QB', 'WR', 'OL', 'RB', 'TE'],
      market: { k: null, ageAt: 30, yrs: [1, 4], inc: [{ key: 'ry', n: 800, cr: 3, name: 'REC YD' }] }, body: { ht: [-3, 4], wt: [-15, 23] }, mat: ['pcrWR', 'btnGlove'],
      // trust milestones: callFor = the coach's share of full CALL FOR ITs a game (QB trust adds its own, PCR.pt.cfLv), to = timeouts, route = R changes your own route before the snap, target = once a drive CALL FOR IT is a sure look, fourth = 4th down and the try are yours
      trust: [{ t: 0, callFor: 1, n: 'Coach gives you one CALL FOR IT' }, { t: 35, callFor: 2, n: 'Coach gives you two CALL FOR ITs' }, { t: 45, callFor: 2, to: 1, n: 'Timeouts are yours' },
        { t: 55, callFor: 2, to: 1, route: 1, n: 'R changes your route' }, { t: 80, callFor: 2, to: 1, route: 1, target: 1, n: 'GET ME THE BALL once a drive, QB willing' },
        { t: 90, callFor: 2, to: 1, route: 1, target: 1, fourth: 1, n: 'Fourth down is your call' }],
      tw: { win: 2.5, loss: -3, goal: 3 }, tk: ['rc', 'rt', 'dr', 'fm'], toKeys: ['dr', 'fm'], goals: ['wrRec', 'wrNoDrop', 'wr3rd'],
      arch: {
        deep: { name: 'DEEP THREAT', w: { str: 0.8, spd: 1.4, ctc: 1.0, agi: 1.0, awr: 0.8 }, cap: { str: 8 }, ht: 0, wt: -8, fit: { pass: 1, form: 0.5, qb: 'pow' }, sig: 'wrRelease', line: 'Runs past everybody' },
        poss: { name: 'POSSESSION', w: { str: 1.0, spd: 0.8, ctc: 1.4, agi: 0.85, awr: 0.95 }, cap: { spd: 10 }, ht: 1, wt: 6, fit: { pass: 0.5, form: 0, qb: 'acc' }, sig: 'wrHands', line: 'Catches everything near him' },
        tech: { name: 'ROUTE TECHNICIAN', w: { str: 0.7, spd: 0.95, ctc: 1.0, agi: 1.2, awr: 1.15 }, cap: { str: 8 }, ht: -1, wt: -6, fit: { pass: 0.5, form: 0.5, qb: 'acc' }, sig: 'wrBreak', line: 'Wins with sharp cuts' },
        big: { name: 'BIG BODY', w: { str: 1.4, spd: 0.85, ctc: 1.1, agi: 0.75, awr: 0.9 }, cap: { agi: 9 }, ht: 3, wt: 18, fit: { pass: 0.5, form: -0.5, qb: 'pow' }, sig: 'wrJump', line: 'Wins jump balls' },
        play: { name: 'PLAYMAKER', w: { str: 0.85, spd: 1.2, ctc: 0.8, agi: 1.25, awr: 0.9 }, cap: { ctc: 10 }, ht: -2, wt: -10, fit: { pass: 0, form: 0.5, qb: 'acc' }, sig: 'wrYac', line: 'Dangerous after the catch' },
      } },
    RB: { open: true, name: 'RUNNING BACK', side: 'off', gm: 'pr', jobs: ['CARRY', 'ROUTE', 'BLOCK', 'RETURN'], chem: 'OL', depth: 1, snap: 'share', age: -3, ev: 'rb', rival: 'LB', rivalG: ['LB'], stat: 'cy', ptLbl: 'OL TRUST',
      keys: [['pre', 'next', 'NEXT', 'Next coach note'], ['pre', 'ready', 'Tap the field', 'Ready, snap it now'], ['pre', 'call', 'Tap yourself', 'Give me the ball', 'ask', 'CARRY'], ['pre', 'call', 'Tap after the snap', 'Call for it', null, 'ROUTE'],
        ['route', 'move', 'Swipe a way', 'Release, then cut'], ['route', 'call', 'Tap', 'Call for it'], ['air', 'airSteer', 'Stick', 'Steer at the X'],
        ['ball', 'move', '', 'Burst through the hole'], ['ball', 'cover', 'BALL button', 'Cover up: press in the green'], ['ball', 'moves', 'Gestures', 'Juke, spin, hurdle, truck'],
        ['block', 'steer', 'Stick', 'Hold toward the rusher'], ['block', 'move', 'Swipe a way', 'Sell the play fake']],
      reps: ['rbmesh', 'rbblitz', 'rbswing', 'rbopen', 'gauntlet'], drills: ['rb9', 'rb9out', 'rbblitzT', 'rbscreen', 'rbgoal', 'rbtwo'], film: 'blitz', bat: ['rbmesh', 'rbblitz', 'gauntlet'], batLean: { blk: 'rbblitz', big: 'gauntlet', book: 'rbopen' }, batAt: { rbmesh: 'ctc', rbblitz: 'str', gauntlet: 'bal', rbopen: 'awr' },
      perks: ['rbTruck', 'rbBurst', 'rbJuke', 'rbHands', 'rbVice', 'rbGuard', 'rbWork', 'rbNose', 'rbFilm'], ink: {}, req: ['QB', 'WR', 'TE', 'OL'], wish: ['QB', 'WR', 'OL', 'RB', 'TE'],
      market: { k: null, ageAt: 27, yrs: [1, 3], inc: [{ key: 'cy', n: 800, cr: 3, name: 'RUSH YD' }, { key: 'scy', n: 1100, cr: 3, name: 'SCRIMMAGE YD' }, { key: 'tds', n: 8, cr: 3, name: 'TOUCHDOWNS' }] }, body: { ht: [-3, 2], wt: [-15, 19] }, mat: ['pcrRB', 'btnCleat'],
      // trust milestones: share = the coach's base share of the carries (pcrRbShare), third = in on third downs, goal = in at the goal line, ask = GIVE ME THE BALL (askN a game), fourth = 4th down and the try are yours
      trust: [{ t: 0, share: 0.45, n: 'Coach splits the carries' }, { t: 30, share: 0.55, third: 1, n: 'Third downs are yours' }, { t: 45, share: 0.6, third: 1, to: 1, n: 'Timeouts are yours' },
        { t: 55, share: 0.65, third: 1, goal: 1, to: 1, n: 'Goal line carries are yours' }, { t: 80, share: 0.75, third: 1, goal: 1, to: 1, ask: 1, n: 'GIVE ME THE BALL once a drive' },
        { t: 90, share: 0.8, third: 1, goal: 1, to: 1, ask: 1, fourth: 1, n: 'Fourth down is your call' }],
      tw: { win: 2.5, loss: -3, goal: 3 }, tk: ['ca', 'cy', 'ct', 'rc', 'fm'], toKeys: ['fm'], goals: ['rush', 'td', 'rbCarry', 'rbNoFum'],
      arch: {
        power: { name: 'POWER BACK', w: { str: 1.25, spd: 0.8, ctc: 0.8, awr: 0.9, bal: 1.25 }, cap: { spd: 10 }, ht: 0, wt: 14, fit: { pass: -1, form: 0.5 }, sig: 'rbTruck', line: 'Runs through tackles' },
        speed: { name: 'SPEED BACK', w: { str: 0.85, spd: 1.45, ctc: 0.85, awr: 0.9, bal: 0.95 }, cap: { ctc: 9 }, ht: -1, wt: -10, fit: { pass: 0, form: -0.5 }, sig: 'rbBurst', line: 'One crease and gone' },
        elus: { name: 'ELUSIVE BACK', w: { str: 0.75, spd: 1.2, ctc: 0.9, awr: 0.9, bal: 1.25 }, cap: { str: 8 }, ht: -2, wt: -8, fit: { pass: 0, form: 0 }, sig: 'rbJuke', line: 'Makes the first man miss' },
        recv: { name: 'RECEIVING BACK', w: { str: 0.85, spd: 0.95, ctc: 1.3, awr: 1.15, bal: 0.75 }, cap: { bal: 9 }, ht: 0, wt: -4, fit: { pass: 1, form: -0.5 }, sig: 'rbHands', line: 'A receiver out of the backfield' },
      } },
    // closed spots (drawn on NEW PLAYER, pick nothing): each job adds the rest of a row when its position opens
    TE: { open: false, name: 'TIGHT END', side: 'off', jobs: ['ROUTE', 'BLOCK'], mat: ['pcrTE', 'btnTE'] }, OL: { open: false, name: 'LINEMAN', side: 'off', jobs: ['BLOCK'], mat: ['pcrOL', 'btnSled'] },
    DL: { open: false, name: 'DEFENSIVE LINE', side: 'def', jobs: ['RUSH', 'FIT'], mat: ['pcrDL', 'btnBolt'] }, LB: { open: false, name: 'LINEBACKER', side: 'def', jobs: ['FIT', 'COVER', 'RUSH'], mat: ['pcrLB', 'btnTarget'] },
    // a defender: their drives are live (the playable defense, his man pinned to ud), his own offense's are simmed (twoP.simO). arch.grp = his roster group (CB / S),
    // arch.chem = the REPS / trust partner's group (corner and safety trust each other)
    DB: { open: true, name: 'DEFENSIVE BACK', side: 'def', gm: 'cp', jobs: ['COVER', 'FIT', 'RUSH', 'RETURN'], chem: 'S', depth: 2, snap: 'start', age: -1, ev: 'db', rival: 'WR', rivalG: ['WR'], stat: 'ic', ptLbl: 'DB TRUST', ptName: true,
      keys: [['pre', 'next', 'NEXT', 'Next coach note'], ['pre', 'call', 'Tap the field', 'Press or play off', 'press'], ['cover', 'steer', 'Stick', 'Stay on your man'], ['cover', 'move', 'Swipe a way', 'Jam him at the line'],
        ['cover', 'hand', 'Tap', 'Fight his hands'], ['air', 'steer', 'Stick', 'Go get the ball'], ['ball', 'cover', 'BALL button', 'Loose ball: press in the green']],
      reps: ['dbpress', 'dbbreak', 'dbtip', 'dbtackle'], drills: ['db7', 'dbzone', 'dbtwo', 'dbblitz'], film: 'offense', bat: ['dbpress', 'dbbreak', 'dbtip'], batLean: { blk: 'dbtackle', big: 'dbtip', book: 'dbbreak' }, batAt: { dbpress: 'str', dbbreak: 'cov', dbtip: 'ctc', dbtackle: 'tck' }, perks: ['dbJam', 'dbShadow', 'dbQuick', 'dbHawk', 'dbHit', 'dbFilm', 'dbSure', 'dbPunch', 'dbClose', 'dbClean'], ink: {},
      req: ['DL', 'LB', 'CB', 'S'], wish: ['DL', 'LB', 'CB', 'S', 'QB'],
      market: { k: null, ageAt: 30, yrs: [1, 4], inc: [{ key: 'ic', n: 4, cr: 3, name: 'PICKS' }, { key: 'pd', n: 12, cr: 2, name: 'BREAKUPS' }, { key: 'gs', n: 12, cr: 2, name: 'STARTS' }] }, body: { ht: [-3, 3], wt: [-14, 18] }, mat: ['pcrDB', 'btnLock'],
      // trust milestones: press = press or off and his shade are his, shadow = he follows their best receiver, jump = an early break key jumps the route, blitz = he may blitz
      trust: [{ t: 0, n: 'Coach lines you up' }, { t: 30, press: 1, n: 'Press or off is yours' }, { t: 50, press: 1, shadow: 1, n: 'Shadow their best receiver' },
        { t: 65, press: 1, shadow: 1, jump: 1, n: 'Free to jump routes' }, { t: 80, press: 1, shadow: 1, jump: 1, blitz: 1, n: 'Call your own blitz' }],
      tw: { win: 2.5, loss: -3, goal: 3 }, tk: ['tk', 'ic', 'pd', 'crc', 'ctd'], toKeys: ['ctd'], goals: ['dbPick', 'dbPbu', 'dbTkl'],
      arch: {
        press: { name: 'PRESS', grp: 'CB', chem: 'S', w: { str: 1.3, tck: 0.8, ctc: 0.85, spd: 1.0, cov: 1.05 }, cap: { ctc: 10 }, ht: 1, wt: 4, fit: { pass: 0, form: 0, press: 1 }, sig: 'dbJam', line: 'Wins at the line' },
        lock: { name: 'LOCKDOWN', grp: 'CB', chem: 'S', w: { str: 0.8, tck: 0.7, ctc: 0.95, spd: 1.2, cov: 1.35 }, cap: { tck: 9 }, ht: 0, wt: -4, fit: { pass: 0, form: 0, press: 0.5 }, sig: 'dbShadow', line: 'Sticks to one receiver' },
        slot: { name: 'SLOT', grp: 'CB', chem: 'S', w: { str: 0.85, tck: 1.15, ctc: 0.9, spd: 1.1, cov: 1.0 }, cap: { str: 9 }, ht: -2, wt: -8, fit: { pass: 0, form: 0.5, blitz: 0.5 }, sig: 'dbQuick', line: 'Quick inside, tackles well' },
        cf: { name: 'CENTERFIELD', grp: 'S', chem: 'CB', w: { str: 0.75, tck: 0.85, ctc: 1.3, spd: 1.15, cov: 0.95 }, cap: { str: 8 }, ht: 1, wt: -2, fit: { pass: 0, form: 0, press: -0.5 }, sig: 'dbHawk', line: 'Roams deep, takes the ball' },
        box: { name: 'BOX', grp: 'S', chem: 'CB', w: { str: 1.25, tck: 1.35, ctc: 0.7, spd: 0.9, cov: 0.8 }, cap: { ctc: 9 }, ht: 1, wt: 10, fit: { pass: 0, form: 0, blitz: 1 }, sig: 'dbHit', line: 'Plays the run, hits hard' },
        hyb: { name: 'HYBRID', grp: 'S', chem: 'CB', w: { str: 1.0, tck: 1.0, ctc: 1.0, spd: 1.0, cov: 1.0 }, cap: {}, ht: 0, wt: 0, fit: { pass: 0, form: 0, blitz: 0.5 }, sig: 'dbFilm', line: 'Lines up anywhere' },
      } },
  },
  posOrder: ['QB', 'WR', 'RB', 'TE', 'OL', 'DL', 'LB', 'DB'],
  jobs: ['THROW', 'ROUTE', 'CARRY', 'BLOCK', 'COVER', 'RUSH', 'FIT', 'RETURN', 'KICK'],   // what a row's jobs may be (a row: side 'off' | 'def' | 'st', jobs = its jobs, the first = what the position is built around)
  // draft night: he goes into a real class at the slot his stock says (picks / spread), the teams pick on the franchise board (draftChoice); need, fit and hometown only break ties
  draft: { picks: 224, spread: 24, need: 1, fit: 0.6, home: 0.35, tie: 0.8, age: 21 },   // (tie = how much need / fit / hometown add to a team's score of him on the board)
  // settings rows the coach owns in a Career (greyed, one note on a press)
  setLock: ['simDef', 'spd', 'deals', 'scouts', 'deadline'],
  // NEW PLAYER (laptop units): page 1 WHO = face, name, hand, hometown (left) | position tabs + buttons, recruit (right); page 2 BUILD = the figure + GEAR (left) |
  // ruler and scale | archetypes, difficulty (right)
  ui: {
    face: { x: 190, y: 296, w: 160, h: 48 }, num: { x: 360, y: 296, w: 110, h: 48 }, first: { x: 170, y: 360, w: 320, h: 50 }, last: { x: 170, y: 418, w: 320, h: 50 },
    hand: [{ x: 170, y: 474, w: 152, h: 46 }, { x: 338, y: 474, w: 152, h: 46 }], homePrev: { x: 170, y: 552, w: 46, h: 46 }, homeNext: { x: 444, y: 552, w: 46, h: 46 }, homeY: [510, 552],   // (homeY = the hometown row without / with LEFTY / RIGHTY: the row's hand)
    side: pcrRects(i => ({ x: 560 + i * 196, y: 128, w: 184, h: 44 })),   // (OFFENSE / DEFENSE)
    pos: pcrRects((i, k) => { const sd = k >> 4, n = k & 15, r = PCR.pos[pcrSideRows(sd)[i]], w = Math.floor((560 - (n - 1) * 10) / n); return { x: 560 + i * (w + 10), y: 190, w, h: 72, mat: r.mat ? BM(r.mat[0], r.mat[1]) : undefined }; }),   // (k = side x 16 + the side's count)
    rec: pcrRects(i => ({ x: 560 + i * 190, y: 330, w: 180, h: 96, wrap: 1, wrapPad: 40, mat: BM(['pcrFive', 'pcrThree', 'pcrWalk'][i]) })), recQ: { x: 1092, y: 290, w: 30, h: 30 }, recQT: { x: 1040, y: 280, w: 96, h: 46 },   // (one ? for the three recruits; recQT = its bigger tap area on TOUCH, clear of the buttons)
    lg: { x: 800, y: 626, w: 220, h: 68 },   // (the workshop's leagues, when there are any: bottom right, beside NEXT)
    ru: { x: 440, y: 150, w: 46, h: 290 }, sc: { x: 401, y: 482, w: 108, h: 92 }, ruN: { x: 440, y: 245, w: 36, h: 100 }, scN: { x: 401, y: 520, w: 108, h: 54 },   // (ruN / scN = the typed numbers on the ruler / scale: a tap there opens the number entry)
    ruG: { x: 404, y: 140, w: 120, h: 310 }, scG: { x: 381, y: 470, w: 148, h: 112 },   // (the grab areas: a press anywhere here holds the ruler / scale, wider than the drawn ruler for a finger)
    arch: pcrRects((i, n) => { const w = Math.floor((680 - (n - 1) * 10) / n); return { x: 550 + i * (w + 10), y: 130, w, h: 300 }; }),
    diffPrev: { x: 550, y: 520, w: 50, h: 50 }, diffNext: { x: 830, y: 520, w: 50, h: 50 }, custom: { x: 900, y: 520, w: 210, h: 50, mat: BM('pcrGear', 'btnGearLive') },
    card: { x: 340, y: 120, w: 600, h: 440 },
  },
  nameMax: 14,
  // the GEAR page (01's GEAR kinds through gearOf / gearSet; looks only): a row = [key, label, names by value, sets, ids]. A merged row's option writes
  // several stored kinds (sets[v]: kind -> value) and is owned / earned / priced as its old item id (ids[v], 'kind:value'); plain rows: { key: v } and 'key:v'
  gear: { rows: [['shell', 'SHELL', ['TEAM ISSUE', 'CLASSIC', 'FLEX', 'VENT', 'PLATE', 'BUCKET', 'LEATHER']], ['mask', 'MASK', ['BY POSITION', 'OPEN', 'WIRE', 'TWO BAR', 'CAGE', 'BULL', 'KICKER']],
      ['maskC', 'MASK COLOUR', ['TEAM', 'CHROME', 'BLACK', 'WHITE', 'TEAM 2']], ['cap', 'PADDED CAP', ['NONE', 'TEAM 1', 'TEAM 2', 'BLACK', 'WHITE']],
      ['visor', 'VISOR', ['NONE', 'CLEAR', 'SMOKE', 'TINTED', 'GOLD MIRROR', 'RED', 'PURPLE', 'BLUE'], [{ visor: 0, visorG: 0, visorT: 0 }, { visor: 1, visorG: 0, visorT: 0 }, { visor: 2, visorG: 0, visorT: 0 }, { visor: 3, visorG: 0, visorT: 0 }, { visorG: 1, visorT: 0 },
        { visor: 1, visorG: 0, visorT: 1 }, { visor: 1, visorG: 0, visorT: 2 }, { visor: 1, visorG: 0, visorT: 3 }], ['visor:0', 'visor:1', 'visor:2', 'visor:3', 'visorG:1', 'visorT:1', 'visorT:2', 'visorT:3']],
      ['eb', 'EYE BLACK', ['NONE', 'STRIPS', 'SMEARED', 'STICKER', 'TRIANGLES', 'ONE SIDE', 'PENCIL']],
      ['stripe', 'STRIPE', ['SINGLE', 'NONE', 'TRIPLE', 'TAPERED']], ['chin', 'CHIN STRAP', ['WHITE', 'BLACK', 'TEAM 1', 'TEAM 2']],
      ['dec1', 'DECAL 1', 'DEC'], ['dec2', 'DECAL 2', 'DEC2'], ['dec3', 'DECAL 3', 'DEC'],
      ['glove', 'GLOVES', ['KIT', 'BARE', 'WHITE', 'BLACK', 'TWO-TONE', 'GOLD TRIM']], ['wrist', 'WRISTS', ['NONE', 'TAPE ONE', 'TAPE BOTH', 'BAND ONE', 'BAND BOTH', 'PLAYBOOK', 'HONOR ROLL']],
      ['sleeve', 'SLEEVES', ['NONE', 'ONE', 'BOTH']],
      ['sleeveC', 'SLEEVE COLOUR', ['TEAM', 'BLACK', 'WHITE', 'TEAM 2', 'GOLD', 'WHITE-OUT'], [{ sleeveC: 0, sleeveX: 0 }, { sleeveC: 1, sleeveX: 0 }, { sleeveC: 2, sleeveX: 0 }, { sleeveC: 3, sleeveX: 0 }, { sleeveX: 1 }, { sleeveX: 2 }],
        ['sleeveC:0', 'sleeveC:1', 'sleeveC:2', 'sleeveC:3', 'sleeveX:1', 'sleeveX:2']],
      ['sleeveT', 'SLEEVE MARKS', ['NONE', 'TALLIES']], ['tat', 'TATTOOS', ['NONE', 'FOREARM', 'UPPER ARM', 'BOTH']],
      ['cleat', 'CLEATS', ['KIT', 'WHITE', 'BLACK', 'HIGH-TOP SPATS', 'HOMETOWN', 'ROOKIE STRIPE', 'SPEED LINES', 'GOLD'],
        [{ cleat: 0, cleatH: 0, cleatX: 0 }, { cleat: 1, cleatH: 0, cleatX: 0 }, { cleat: 2, cleatH: 0, cleatX: 0 }, { cleat: 3, cleatH: 0, cleatX: 0 }, { cleatH: 1, cleatX: 0 }, { cleatX: 1 }, { cleatX: 2 }, { cleatX: 3 }],
        ['cleat:0', 'cleat:1', 'cleat:2', 'cleat:3', 'cleatH:1', 'cleatX:1', 'cleatX:2', 'cleatX:3']],
      ['towel', 'TOWEL', ['NONE', 'WHITE', 'TEAM 1', 'TEAM 2', 'BLACK', 'RED', 'BLUE', 'GOLD', 'GREEN', 'PINK', 'ORANGE'], 'TOWEL'],
      ['towelS', 'TOWEL STYLE', ['PLAIN', 'STRIPED', 'HALL PASS', 'PLAY SHEET', 'STREAMER'], [{ towelS: 0, pass: 0 }, { towelS: 1, pass: 0, towel: 1 }, { pass: 1 }, { towelS: 2, pass: 0, towel: 1 }, { towelS: 3, pass: 0, towel: 1 }],   // (a style puts a towel on)
        ['towelS:0', 'towelS:1', 'pass:1', 'towelS:2', 'towelS:3']],
      ['patch', 'PATCH', ['NONE', 'CAPTAIN C', 'ROOKIE CLASS', 'PLAYOFF', 'PAPER BOWL', 'HOMETOWN', 'AWARD RIBBON', 'GOLD C', 'FOUNDER'],
        [{ patch: 0, patchX: 0, patchL: 0 }, { patch: 1, patchX: 0, patchL: 0 }, { patch: 0, patchX: 0, patchL: 1 }, { patch: 0, patchX: 0, patchL: 2 }, { patch: 0, patchX: 0, patchL: 3 }, { patch: 0, patchX: 0, patchL: 4 }, { patch: 0, patchX: 0, patchL: 5 },
          { patch: 0, patchX: 1, patchL: 0 }, { patch: 0, patchX: 2, patchL: 0 }], ['patch:0', 'patch:1', 'patchL:1', 'patchL:2', 'patchL:3', 'patchL:4', 'patchL:5', 'patchX:1', 'patchX:2']],
      ['chain', 'CHAIN', ['NONE', 'THIN GOLD', 'ROPE', 'SILVER', 'NUMBER PENDANT', 'STAR', 'BOLT', 'DOG TAG', 'PAPER CLIP CHAIN', 'PENCIL CHARM', 'DOUBLE', 'THICK SILVER'], 'CHAIN'],
      ['title', 'TITLE', ['NONE', 'THE A STUDENT', 'ALL-PRO', 'THE WINNER', 'THE EVERYWHERE MAN', 'THE LATE BLOOMER', 'THE PROFESSOR', 'THE FREELANCER', 'MR. ZERO ZERO', 'CLASS CLOWN']],
      ['foil', 'CARD FOIL', ['NONE', 'BRONZE', 'SILVER', 'GOLD', 'HOLO']]],
    decals: ['NONE', 'GOLD STAR', 'FIVE STARS', 'GLASS SLIPPER', 'BOLT', 'FLAME', 'PAPER PLANE', 'PENCIL', 'A+', 'CROWN', 'ANCHOR', 'MY NUMBER', 'TAPE STRIP', 'ERASER SMUDGE', 'PRIDE STICKERS'],   // (GEAR.zbits dec1-3 values; PRIDE STICKERS on DECAL 2 only)
    decalId: ['dec:0', 'decS:1', 'decF:1', 'decG:1'],   // (the three that were rewards keep their old ids; the rest are 'dec:N', one buy for every spot)
    cats: [['HEAD', ['shell', 'mask', 'maskC', 'cap', 'visor', 'eb', 'stripe', 'chin', 'dec1', 'dec2', 'dec3'], 'head'], ['ARMS', ['glove', 'wrist', 'sleeve', 'sleeveC', 'sleeveT', 'tat'], 'arms'], ['FEET', ['cleat'], 'feet'],
      ['EXTRAS', ['towel', 'towelS', 'patch', 'chain'], 'waist'], ['CARD', ['title', 'foil'], 'card']],   // (the GEAR tab's shelves: rows, the figure's close-up)
    perPage: 6,   // (rows a shelf page shows: more turn pages with the arrows)
    kind: { title: 'title', foil: 'foil', decS: 'decal', decF: 'decal', decG: 'decal' } },   // (item ids whose rewards are a TITLE / FOIL / DECAL sticker reward, not gear)   // (rows whose rewards are a TITLE / FOIL / DECAL sticker reward, not gear)
  // the week: three practice slots (DRILL / REPS / FILM / REST). xp = XP a grade (x sitXp for a man who doesn't start), dep = depth-battle bar a grade,
  // film = awareness XP, rest = condition back, chem = chemistry a REPS (0-100), trust = coach trust a DRILL / REPS medal earns. salary = a rookie deal's credits a game by draft round.
  week: { slots: 3, xp: { bronze: 4, silver: 8, gold: 12 }, trust: { bronze: 0, silver: 1, gold: 2 }, dep: { bronze: 0.06, silver: 0.12, gold: 0.2 }, sitXp: 1.5, film: 5, rest: 15, chem: 12, repsK: { bronze: 0.5, silver: 1, gold: 1.5 }, restTrust: 1, depPlay: 0.08, depTrust: 0.002,
    salary: [4, 3, 2, 2, 1, 1, 1], trainerK: 1.5, ssSway: { QB: 0.8, WR: 0.5, RB: 0.5 }, ssGood: 50, ssBad: 15, ssTrust: 2 },
  // his own deal (credits, the CONTRACT folder): fair pay a week = base + per star + leverage + season grade (gpa a point over the average) - age past the row's market.ageAt, x the market share (pcrMarketK, mkt = its clamp), inside pay;
  // ask = the team's first offer as a share of fair (+ agent); (the years he may sign for: market.yrs); bonusMax = signing bonus credits; trust = coach trust a talk that ends badly costs,
  // lockWk = weeks before he may ask again; inc = what the BIGGER INCENTIVE chip adds to its credits; chipK = interest each extra costs; renLev = leverage that opens a mid-deal RENEGOTIATE;
  // perPay / bonusK = the talks' interest per share of pay over their offer / per bonus credit (11's ngInterest)
  deal: { base: 1, star: 1, lev: 2, gpa: 0.05, age: 0.5, mkt: [0.45, 1], pay: [1, 10], ask: 0.85, agentAsk: 0.1, agentMod: 0.06, bonusMax: 8, trust: 4, lockWk: 3, inc: 2, chipK: 0.06, renLev: 0.62, perPay: 0.8, bonusK: 0.04 },
  // medals (pcrMedal*): s = the whole show (s), drop = the drop's share of it, big / small = radius over the home / in a slot, ribbon = its length (x radius), spark = pencil sparkles on gold
  medal: { s: 1.5, drop: 0.35, big: 56, small: 16, ribbon: 1.9, spark: 6, col: { bronze: ['#a8683a', '#d9965f'], silver: ['#8d99a6', '#dfe6ee'], gold: ['#d9a21b', '#ffe27a'] }, rib: { bronze: '#7d4a2a', silver: '#3d5a80', gold: '#b02a2a' } },
  // signature moves (PCR_SIG): achievement counts for the rare ones, bronze / silver / gold
  sig: { oneH: [5, 15, 30], pylon: [1, 4, 10], jump: [3, 10, 25], hurdle: [3, 10, 25], goalYd: 3, sideYd: 2.5 },
  homeUi: { right: { x: 680, y: 90, w: 560, h: 510 }, card: { x: 40, y: 90, w: 600, h: 510 }, slot: pcrRects(i => ({ x: 696 + i * 182, y: 274, w: 170, h: 50 })), slotBig: pcrRects(i => ({ x: 696 + i * 182, y: 300, w: 170, h: 120 })),   // (slotBig: the slots while the equipment room is still shut, using its room)
      // (an empty slot is a + that opens the DRILL / REPS / FILM / REST card, pcrPop 'prac')
    q: { x: 1192, y: 98, w: 40, h: 36 }, hatch: { x: 692, y: 432, w: 536, h: 136 }, shelf: pcrRects(i => ({ x: 742 + i * 88, y: 466, w: 80, h: 92, mat: BM('pcrShelf') })), shPg: pcrRects(i => ({ x: i ? 1188 : 698, y: 488, w: 36, h: 48 })),
    hatchS: { x: 692, y: 372, w: 536, h: 196 }, shelfS: pcrRects(i => ({ x: 742 + i * 88, y: 452, w: 80, h: 92, mat: BM('pcrShelf') })), shPgS: pcrRects(i => ({ x: i ? 1188 : 698, y: 474, w: 36, h: 48 })),   // (in season the practice row is gone: the room is taller, its objects well under its title)
    locker: { x: 56, y: 536, w: 280, h: 56 }, legacy: { x: 344, y: 536, w: 280, h: 56 }, rival: 584,   // (shelf = the hatch's objects, shPg = its page arrows; locker / legacy = the strips at the card's foot; rival = the RIVAL line, inside the panel)
    links: pcrRects(i => ({ x: 141 + i * 223, y: 620, w: 211, h: 80, wrap: 2, mat: i === 2 ? BM('pcrTeam', 'btnJersey') : i === 3 ? BM('pcrId') : undefined })),   // (links: HOME_BACK / MENU_NEXT's row, even gaps; the settings gear = the franchise home's HOME_BTNS[0]; TEAM = its own locker-felt look)
    team: pcrRects(i => ({ x: 141 + 2 * 223, y: 620 - (i + 1) * 88, w: 211, h: 80 })),   // (TEAM's drop up, over the card: 0 = ROSTER, 1 = FRONT OFFICE) plus: pcrRects(j => ({ x: 600, y: 286 + j * 34, w: 30, h: 26 })),
    pop: { x: 290, y: 210, w: 700, h: 260 }, popTodo: { x: 290, y: 150, w: 700, h: 380 }, popCards: { x: 290, y: 30, w: 700, h: 660, cw: 270, ch: 248, gap: 40, cy: 130, bar: 22 },   // popCards = WHO STARTS? / POSITION BATTLE: the two men as player cards (cw x ch, cy below the top), each with his attribute bars under it (bar = px a row)
    cslot: pcrRects(i => ({ x: 696 + i * 106, y: 274, w: 98, h: 50 })), camp: pcrRects(i => ({ x: 696 + i * 90, y: 338, w: 84, h: 48 })),   // (the offseason's training block: its week slots and buttons)
    popOff: { x: 220, y: 96, w: 840, h: 510, slip: { w: 148, h: 150, gap: 12, y: 236 } }, offS: pcrRects(i => ({ x: 700 + i * 88, y: 135, w: 84, h: 32 })),   // popOff = an offseason step's card (slip = an offer's paper slip), offS = the step strip's boxes
    rehab: pcrRects(i => ({ x: 816 + i * 136, y: 332, w: 128, h: 36 })) },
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
  // a ball thrown to him: x = the turf X's size (px) where it comes down (pcrBallX); in the air he runs to it like a franchise target, WASD picks the catch
  track: { x: 16 },
  mir: { first: 0.35, win: 0.75, gap: 0.45, side: 1.1, shove: 2.2, shoveS: 0.35, need: 3, miss: 2, hold: 1.2 },   // the mirror block (pcrMirTick): first = s after he locks on to his man's first move, win = s to answer it, gap = s between moves, side = yd/s the man slides his way, shove = yd/s he is driven back for shoveS s on a right read, need = right reads for a pancake, miss = wrong ones that lose him, hold = s the block is kept past each move
  blk: { mag: 0.25, magNear: 0.45, near: 3, ang: 60, gone: 3, switchS: 0.5, switchYd: 8, flickS: 0.3 },   // steered blocking's magnet: share of the held direction bent toward his man (magNear inside near yd), only while held within ang deg of him;
  // his man is the one from the snap (pcrKeepTick): let go when he is down, a teammate has him with the carrier past, he is gone yd behind the ball, or the player holds toward another man within switchYd for switchS s; flickS = the line's redraw flick
  wr: { qbHold: 1.25, pocketS: 0.45,   // qbHold = x the computer QB's set + read times in a Career receiver's game (not drills), pocketS = s his line's blockers hold longer (each rusher's shed)
    relWin: 0.45, relK: 2, brkWin: 0.3, brkAgi: 0.02, brkK: 0.45, callW: 2.5, callLowW: 0.8, sureW: 6, steerAim: 3, preWait: 6, relS: 0.9, relAcc: 1.6, jamAccS: 0.9, jamAfter: 0.45, jamRec: 2.2, qbZ: 2.2, diffYd: 7 },   // (relS = s after the snap a steered man accelerates at relAcc x WR_ACCEL, x REL.freeAccel unjammed: relStep's release; jamAccS = the same burst for s after a jam lets go; jamAfter = x JAM.after (his slowdown off a jam), jamRec = x WR_RECOVER (shaking it off); qbZ = rating steps over average (RATING.spread) a game-day QB needs before his throws stop spraying: ACCURACY_FLOOR from there down; diffYd = a defender within this many yd of you (or on you) plays to the difficulty, the rest of the field at PRO: pcrDiffOff)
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
  battle: { xp: 12, dep: 0.15, trust: 2, force: false, reps: 2, gapWk: 3, knownK: 1.1, sweepK: 1.5, badN: 3, badGr: 59, goodN: 2, goodGr: 81,
    roll: { base: 0.55, span: 1, mid: 0.65, luckK: 0.5, lo: 0.05, hi: 0.99 },
    why: { week: 'Coach wants to see who wants it more', back: 'He played well while you were hurt', camp: 'Every job is open in camp', rookie: 'The rookie they drafted wants your spot',
      new: 'The new guy wants your spot', bad: 'Your grades have slipped', good: 'Your grades earned you a shot', first: 'Your first starting job is earned, not given' },
    rev: { write: 0.35, count: 1, drop: 0.45, hold: 0.4 },
    ui: { card: { x: 120, y: 14, w: 1040, h: 692 }, cw: 230, ch: 248, cy: 132, row: [218, 306, 394], dx: 62, r: 26, sc: 120, tally: 470, line: 520, btn: 92 } },
  // POSITION BATTLE: xp = your win's XP (a gold drill's), dep / trust = DEPTH BATTLE and trust a win adds (a loss takes; trust x sweepK on a 2-0), force = a battle every week (probes),
  // reps = reps an event (never more than the drill's own), gapWk = weeks after a battle before the next, knownK = x the rival's score in his known event, badN / badGr = straight
  // games graded under badGr as the starter (goodN / goodGr = over, as the backup) = a battle; roll = a simmed score 0-1: base + span x ((his battle weight + the event's
  // attribute) / 2 - mid) + BATTLE.luck x luckK x (-1..1), clamped lo..hi; why = the coach's line by trigger; rev = the reveal's beats (s); ui = the battle card's layout
  // stillPx / stillMs / stillMax = a new note waits for the camera: moved under stillPx px a paint for stillMs ms, at most stillMax ms
  // hip = a push-off rep's cover man (pcrHipRide): back / in = yd behind / inside the receiver, pull = per s of the gap closed on top of his velocity, top = x the receiver's speed at most (min yd/s), acc = yd/s per s
  qb: { minS: 0.6, react: 0.3, callOpen: 1, callForce: 1.2, forceSep: 0.5, proOpen: 2.4, hold: 3.2, goS: 1.7, cutS: 0.3, pad: 1.4, padV: 6, drillOpen: 1, colErr: 0.12, drillErr: 0.15, sitP: 0.12 },   // the computer QB around a Career player (pcrQbCue): minS = s after the snap a throw may come, react = s from your call to the throw, callOpen / proOpen = yd of room a called man needs (college / pro), callForce = s after which college throws it to you with only forceSep yd, hold = s a college QB may keep it, pad = yd a man running padV+ yd/s is led past his own pace, cutS = s after a cut no ball leaves, goS = s a break-less route runs first, drillOpen = yd of room a drill's break throw wants, colErr / drillErr = x every miss, sitP = odds a DB's drill QB holds it to the sack clock
  tut: { hip: { back: 0.7, in: 0.6, pull: 4, top: 1.3, min: 4, acc: 40 }, stillPx: 0.6, stillMs: 150, stillMax: 1600, noteYd: 12, keepS: 4.5, brkS: 0.2, thrMax: 4, after: 1, slowS: 0.4, tries: 3, pocketS: 6, moYd: 3, moS: 0.8, moRange: 7, catchS: 0.8, outS: 0.35, inS: 0.3, notePad: 34, pastYd: 4, hit: { reachK: 1.6, winK: 2, moRange: 7 } },   // PRACTICE: notePad = px kept between a note and a body it dodges, pastYd = yd a runner may get past a DB in a tackle rep before the try is whistled, hit = the hit stick rep only (your hit stick never whiffs there): reach / press window x reachK / winK, its slow motion starts moRange yd out, after = s from the last note to the snap, slowS = s the slow motion eases in, tries = plays a rep gets before it moves on, pocketS = s a receiver's quiet pocket may last before it is whistled incomplete, endS = s from a rep's last lesson to its whistle, moYd / moS / moRange = a moment: yd from the break, s of flight left, yd between him and the other man, catchS = s after the catch a rep that was only about the catch is whistled, outS / inS = s the old note peels off / the new one drops in
  rem: { games: 3, gap: 2, n: { juke: 6, spin: 6, stiff: 6, truck: 8, hurdle: 8, catchHigh: 5, catchLow: 5, catchOne: 8, release: 5, callfor: 6 } },   // reminders: in key drives and his first `games` pro games, gap = plays between two notes, n[id] = chances unused before its note   // (steerAim = yd ahead a held direction aims him; preWait = s the computer QB waits before the snap, SPACE = ready)
  chem: { spray: 0.25 },   // a QB's full chemistry with his receiver = this much less spray on throws to him
  focus: { rings: 'acc', pocket: 'awr', twomin: 'awr', routes: 'agi', gauntlet: 'bal', redzone: 'acc', hot: 'awr', onrun: 'spd', release: 'str', contest: 'ctc', toetap: 'awr', wr7: 'awr', rbmesh: 'awr', rbblitz: 'str', rbswing: 'ctc', rbopen: 'bal', rb9: 'awr', rb9out: 'spd', rbroute1: 'ctc', rbblitzT: 'str', rbscreen: 'ctc', rbgoal: 'str', rbtwo: 'awr', dbpress: 'str', dbbreak: 'cov', dbtip: 'ctc', dbtackle: 'tck', db7: 'cov', dbzone: 'awr', dbtwo: 'cov', dbblitz: 'tck', refund: 0.3 },   // a week's drill focuses an attribute: an upgrade spent on it gives back this share of an upgrade's XP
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
    // (a feat that starts with # = a Career count, pcr.cnt: blitzes picked up, film sessions)
    rbTruck: { pos: 'RB', name: 'BULLDOZER', line: 'Run through arm tackles', feat: 'ca', need: 60, k: [1, 1.15, 1.3, 1.45] },
    rbBurst: { pos: 'RB', name: 'HOME RUN', line: 'Faster once you break free', feat: 'cy', need: 400, k: [1, 1.03, 1.06, 1.09] },
    rbJuke: { pos: 'RB', name: 'ANKLE BREAKER', line: 'Jukes work more often', feat: 'mtf', need: 10, k: [1, 1.1, 1.2, 1.3] },
    rbHands: { pos: 'RB', name: 'SOFT HANDS', line: 'Catch more out of the backfield', feat: 'rc', need: 15, k: [1, 0.85, 0.72, 0.6] },
    rbVice: { pos: 'RB', name: 'VICE GRIP', line: 'A wider loose ball window', feat: 'ca', need: 120, k: [1, 1.2, 1.4, 1.6] },
    rbGuard: { pos: 'RB', name: 'BODYGUARD', line: 'Hold blitzers longer', feat: '#rbPick', need: 8, k: [1, 1.2, 1.4, 1.6] },
    rbWork: { pos: 'RB', name: 'WORKHORSE', line: 'Tire slower late in games', feat: 'ca', need: 200, k: [1, 0.85, 0.72, 0.6] },
    rbNose: { pos: 'RB', name: 'NOSE FOR IT', line: 'Fall forward at the goal line', feat: 'ct', need: 5, k: [1, 1.5, 2, 2.5] },
    rbFilm: { pos: 'RB', name: 'FILM JUNKIE', line: 'Spot more blitzers', feat: '#rbFilm', need: 4, k: [1, 1.25, 1.5, 1.8] },
    // a defensive back's (hooks in the DB game day: pcrDbJamD, pcrDbFlipWin, pcrDbSpdK, pcrDbPick, pcrDbHitK, the film hint, pcrDbHf; pcrPerkK at each)
    dbJam: { pos: 'DB', name: 'HEAVY HANDS', line: 'Jams land more often', feat: 'pd', need: 6, k: [1, 1.25, 1.5, 1.8] },
    dbShadow: { pos: 'DB', name: 'SHADOW STEP', line: 'Stay on him a step longer', feat: 'ctg', need: 30, k: [1, 1.25, 1.5, 1.8] },
    dbQuick: { pos: 'DB', name: 'QUICK FEET', line: 'Recover faster when he beats you', feat: 'pd', need: 10, k: [1, 1.04, 1.08, 1.12] },
    dbHawk: { pos: 'DB', name: 'BALL HAWK', line: 'Hold on to more picks', feat: 'ic', need: 3, k: [1, 1.15, 1.3, 1.45] },
    dbHit: { pos: 'DB', name: 'ENFORCER', line: 'Hit sticks land more often', feat: 'tk', need: 30, k: [1, 1.15, 1.3, 1.45] },
    dbFilm: { pos: 'DB', name: 'FILM RAT', line: 'More RUN? / PASS? hints', feat: 'tk', need: 10, k: [1, 1.5, 2, 3] },
    dbSure: { pos: 'DB', name: 'SURE TACKLER', line: 'Miss fewer open-field tackles', feat: 'tk', need: 40, k: [1, 0.85, 0.72, 0.6] },
    dbPunch: { pos: 'DB', name: 'PEANUT PUNCH', line: 'Punch more balls loose', feat: 'ff', need: 1, k: [1, 1.25, 1.5, 1.8] },
    dbClose: { pos: 'DB', name: 'CLOSING SPEED', line: 'Faster while the ball is in the air', feat: 'pd', need: 15, k: [1, 1.03, 1.06, 1.09] },
    dbClean: { pos: 'DB', name: 'CLEAN HANDS', line: 'Fewer flags when you hand fight', feat: 'gs', need: 8, k: [1, 0.7, 0.45, 0.25] },
  },
  perkSlots: [3, 4, 5], perkCost: [1, 2, 3], xfCost: 3,   // (xfCost = waiting upgrades a STAR FACTOR costs on the PERKS tab)
  // the UPGRADE screen's shop (credits): gear = a row's price (option 0 is free), celeb = [id, price] by event group (td / first / big), iconic = [id, price, pos];
  // price null = a Career sticker's reward (11's ACH_DEFS reward), never for sale. starter = what every new player has equipped; eqMax = celebrations equipped a group
  shop: { gear: { glove: 4, wrist: 3, sleeve: 3, sleeveC: 2, tat: 6, cleat: 4, towel: 2, visor: 5, visorT: 5, eb: 2, patch: 6, chain: 6, cleatH: 5, sleeveT: 4, foil: 6,
    shell: 5, mask: 4, maskC: 4, cap: 6, stripe: 3, chin: 2, dec: 3, towelS: 3, patchL: 4, chainS: 5 },   // (priced by an item id's kind: a merged row's options cost what their own kind does)
    celeb: { td: [['flexDouble', 4], ['flexOne', 4], ['ballSpin', 4], ['cash', 4], ['lookBack', 4], ['flexCrab', 4], ['doubleFistPump', 4], ['helmetRaise', 4], ['kneeSlide', 5], ['golfSwing', 5], ['bowArrow', 5], ['powerUp', 5], ['vertReach', 5],
        ['topSpin', 6], ['ballHang', 6], ['paperShuffle', 6], ['paperCrownQuick', 7], ['jackhammer', 6], ['shovelDig', 6], ['fishReel', 6], ['paperPlane', 7], ['headstand', 8], ['backflip', 10],
        ['pcBallSpin', null], ['pcCapTip', null], ['pcMicDrop', null], ['pcToldYou', null], ['pcAirplane', null], ['pcWaveBye', null], ['pcSuitcase', null], ['pcKissRing', null], ['pcRecess', null], ['pcEraser', null], ['pcStraightA', null], ['pcRingCount', null], ['pcSubIn', null], ['pcReportCard', null], ['pcValedictorian', null]],
      first: [['twoFingers', 4], ['armWindmill', 5], ['fdFin', 5], ['fdBallToRef', 5], ['fdPointChains', 6], ['fdStareDown', 6], ['tapeMeasure', 6], ['fdMoveChains', 7], ['fdSpinPoint', 8]],
      big: [['chestPound', 4], ['helmetTap', 4], ['straps', 4], ['catchSignal', 5], ['stickyHands', 5], ['scream', 5], ['waveBye', 5]],
      take: [['dfBallUp', 5], ['straps', 5], ['handcuffs', 5], ['shadowBox', 5], ['punchOut', 6], ['dfPickPocket', 6], ['dfJumper', 7], ['dfPhone', 7], ['dfMagic', 8]],
      stop: [['dfSwat', 5], ['dfRipOut', 5], ['armsWave', 5], ['groundPound', 5], ['straps', 5], ['safetySignal', 6], ['dfBox', 6], ['dfBinoculars', 6], ['dfSackCount', 6], ['dfRingBell', 6], ['dfLockKey', 6], ['dfWatch', 6], ['dfPushups', 6], ['dfTimber', 7], ['dfLunch', 7], ['dfSnowAngel', 7], ['dfBoxSnap', 8]],
      dance: [['dnSprinkler', 5], ['dnLawnmower', 5], ['dnHeelClick', 5], ['dnShimmy', 5], ['dnDiscoPoint', 5], ['dnPogo', 5], ['dnRobot', 6], ['dnRunningMan', 6], ['dnBackslide', 6], ['dnShoppingCart', 6], ['dnCharleston', 6], ['dnTwister', 7], ['dnToprock', 7], ['dnWorm', 8], ['dnCossack', 9]],
      dunk: [['goalpostHug', 5], ['goalpostDunk', 6], ['postHangSwing', 8], ['postFingerRoll', 8], ['postBounceMiss', 8], ['postSelfLob', 9], ['postWindmill', 9], ['postReverse', 9], ['postSpin360', 10], ['postAlleyOop', 11], ['postDoubleOop', 12]],
      hs: [['hsShoulderBump', 4], ['hsHighLow', 4], ['hsForearm', 4], ['hsLinemanSlap', 4], ['chestBump', 4], ['fistBump', 4], ['highFive', 4], ['hsFootTap', 5], ['hsDapPull', 5], ['hsSnapPoint', 5], ['hsSalute', 5], ['hsMirror', 6], ['hsRPS', 6], ['hsBehindBack', 7], ['hsDrumline', 8],
        ['dgVolley', 8, 'DB'], ['teammateDunk', 9], ['linemanLift', 9], ['hsChain6', 10],
        ['hsClapBack', 5], ['hsSnapCount', 5], ['hsFingerGuns', 5], ['hsForearmX', 6], ['hsPeaceOut', 6], ['hsHammerAnvil', 6], ['hsWristWrap', 7],
        ['hsShoulderRoll', 7], ['hsFlutter', 7], ['hsRowboat', 7], ['hsTakeFlight', 8], ['hsLockSmith', 8], ['hsMirrorWipe', 8], ['hsRocketLaunch', 9], ['hsBookOpen', 9], ['hsTypewriter', 10]],
      grp: [['crossedArms', 7], ['groupFlex', 7], ['groupJump', 8], ['campfire', 9], ['goalLineLounge', 9], ['bowlingRoll', 9], ['grpPhoto', 9], ['grpStatue', 9], ['dgHuddleBounce', 9, 'DB'], ['carriedOff', 10], ['dogpile', 10], ['dnLineDance', 10], ['grpSharks', 10], ['grpBowling', 10], ['grpRowBoat', 10], ['grpMosh', 10], ['grpSpotlight', 10],
        ['dgBoxTeam', 10, 'DB'], ['dgWall', 10, 'DB'], ['grpDominoes', 11], ['grpLeapfrog', 11], ['grpTugWar', 11], ['grpRelay', 11], ['dgDice', 11, 'DB'], ['dgHotPotato', 11, 'DB'], ['grpCannon', 12], ['dgPhotoRun', 12, 'DB']],
      taunt: [['tnShush', 5, 'QB|DB'], ['tnZipLips', 5, 'QB|DB'], ['tnEarCup', 5, 'QB'], ['fingerWag', 5, 'WR|TE|DB'], ['getBack', 5, 'WR|TE'], ['thumbsDown', 5, 'DB'], ['tnCheckWatch', 6, 'QB'], ['crCantHear', 6, 'QB'],
        ['stepOver', 6, 'WR|TE|RB'], ['tnLookAround', 6, 'WR|TE'], ['tnBrushShoulders', 6, 'WR|TE'], ['deniedX', 6, 'WR|TE|DB'], ['shoulderDust', 6, 'RB'], ['tnPointScoreboard', 7, 'QB|DB'], ['tnByeWave', 7, 'WR|TE|RB'],
        ['tnStareDown', 7, 'RB'], ['tnPillow', 7, 'RB'], ['fdFlexOver', 7, 'RB'], ['tnCold', 7, 'DB'], ['crBowToBoos', 8, 'QB'], ['tnTooSmall', 8, 'WR|TE|RB'], ['tnTrashDump', 8, 'DB'], ['dfPickPocketFoe', 9, 'DB']],
      tdp: [['hsPullUp', 5], ['hsElbowSlide', 6], ['hsSecret', 7], ['hsGuardian', 8]],
      crowd: [['crPumpUp', 5], ['crEarBoth', 5], ['cmFlex', 5], ['cmShout', 5], ['crShushWalk', 6], ['crShushBoth', 6], ['crConductor', 6], ['cmSignLens', 6], ['cmLensTap', 6], ['crWallSit', 7], ['crWallBall', 8], ['crFakeLeap', 8], ['cmSlideIn', 8], ['crScoreboard', 7], ['crWallStand', 8], ['crWaveBye', 8], ['cmDirector', 8]] },   // (a row's third item = the positions that see it, 'WR|TE': pcrPosOK)
    allYouW: 4,   // ALL YOU's weight on his touchdown once equipped (each equipped touchdown move weighs 1)
    joinW: 1.5,   // the whole of a joined shelf's equipped moves (DANCES / GROUP / CROWD / TAUNTS, PCR_SHELVES' join) weighs this many of his main shelf's moves in the pick
    fitSolo: { s: 0.4, wx: 7, up: 9, dn: 2.5, n: 16, min: 0.4, a: 24 },   // a solo card's fit (pcrCvFit): bake scale, yd measured each side / above / below his start, poses laid over each other, least zoom, alpha that counts as drawn
    icoK: 4, teamOff: 2.5, fitW: 0.9,   // teamOff = yd beyond his mark a card's teammate starts (on his mark's side) / fitW = share of the card's width the cast's widest spread fills (never drawn bigger than a solo card)   // icoK = x the iconic odds of a bought, equipped iconic broken tackle (still capped by the roll's own odds x this)
    iconic: [['icoJuke', 15], ['icoSpin', 18], ['icoStiff', 20], ['icoTruck', 25], ['pcCold', null], ['pcPalm', null, 'WR'], ['pcFollow', null, 'QB'], ['pcLongGone', null], ['pcNoNotes', null], ['pcAllYou', null],
      ['sgDead', 10], ['sgLeap', 10], ['sgAnkle', 12], ['sgToe', 12, 'WR'], ['sgToeDrag', 12, 'DB'], ['sgPeanut', 14, 'DB'], ['sgFinger', 14, 'WR'], ['sgHelmet', null, 'WR'], ['sgMoss', null, 'WR'], ['sgPylon', null], ['sgWings', null]],   // (sg* = signature moves: PCR_SIG)
    celebK: 2,   // what a celebration costs: its table price x this (gear is not scaled)
    starter: { td: ['spike'], first: ['firstDownPoint'], big: ['fistPump'], take: ['ballHigh'], stop: ['pointOtherWay'], dance: [], dunk: [], hs: [], grp: [], taunt: [], tdp: ['pointTo'], crowd: [] },   // one plain move a situation; every other move is bought, from `buy` for a few coins
    buy: { td: [['fistPump', 3], ['fdSkyPoint', 3]], first: [['spike', 3], ['fistPump', 3]], big: [['spike', 3], ['fdSkyPoint', 3]], take: [['dfFishing', 3], ['dfHomeRun', 3]], stop: [['dfNoGood', 3], ['dfSafety', 3]], hs: [['hsChestBump', 3]] }, eqMax: 4, jacket: '#d4a017' },
  ach: { iceSecs: 120, century: { WR: ['ry', 100], QB: ['py', 300], RB: ['cy', 100], DB: ['tk', 10] }, thousand: { WR: ['ry', 1000], QB: ['py', 4000], RB: ['cy', 1000], DB: ['ic', 8] }, hands: 10, deepYd: 20, job: 3, film: 10, lifer: 5, teams: 3, rival: 3 },   // (Career stickers' bars)
  // INK: +1 to one attribute's potential cap, max per attribute / a career; xfStars = the overall stars that offer a STAR FACTOR; drift = a season line that looks like another archetype
  ink: { per: 2, max: 8, streak: 5 }, xfStars: 4,
  drift: { QB: [['scram', 'cy', 250], ['gun', 'ypc', 13]], WR: [['deep', 'ypr', 16], ['poss', 'rc', 70]], RB: [['recv', 'rc', 45], ['power', 'ct', 12]],
    DB: [['box', 'tk', 80], ['cf', 'ic', 6], ['slot', 'tk', 60, 'CB'], ['press', 'pd', 14, 'CB'], ['lock', 'ic', 4, 'CB'], ['hyb', 'pd', 10, 'S']] },   // (4th = only out of that group: a corner with a box safety's tackles moves to safety)
  // off the field: rehab plans (rush = a week back half the time, reinjury / ceiling risk; careful = rehab meter up); fa = free-agent offers;
  // move = trust kept on a new team (+ a base), demand = trust / fans a trade demand costs and its odds, cpuTrade = a week's odds the team deals you;
  // camp = the five-week training block (xp / chem / energy), wish = front office requests (odds x trust)
  // bonusK / bonusMax = a signing bonus in credits by his fair pay, cutRank / cutStars = this far down the chart at these stars or fewer = released
  off: { rehab: { rush: 0.5, rushRe: 0.15, rushPot: 1, careful: 0.25 },
    fa: [3, 5], bonusK: 0.8, bonusMax: 6, cutRank: 3, cutStars: 2, move: { keep: 0.5, base: 20, wish: 0.25 }, demand: { t: 15, f: 0.02, weeks: [2, 3], escLev: 0.15, shop: 0.35, shopLev: 0.35, counter: 0.3, go: 0.25, goNo: 0.05, goLev: 0.3, escGo: 0.25, escFull: 2, keep: 0.7, extYrs: 1, wishP: 0.75, pubF: 0.02, pubChem: 0.3, holdEsc: 1.5, holdT: 6 }, cpuTrade: 0.006, camp: { weeks: 5, xp: 10, chem: 20, energy: 15 }, wish: { odds: 0.8, trustW: 0.5 },
    // the offseason chain: askN = spots one REQUESTS card may ask for, askLev = leverage a granted ask costs, askDraft = a granted spot's bonus on his team's picks in rounds 1-2 (DRAFT_AI points); chain: phone = most real offers under contract, intN = interest slips,
    // showK = share of the gap to the best outside offer SHOW THEM THE OFFER closes, showT = its trust cost, gone = odds TEST THE MARKET loses the team's offer at leverage 0,
    // stayT = STAY's trust, noT = a refused trade's trust hit, ignK = an ignored ask's add to the trade odds;
    // rel = DEMAND A RELEASE: base + lev x leverage - his value to them (vStart starter, vCheap paid under his worth, vYoung at age young or less) + offer (a real offer) + ign
    // (an ignored ask), past sure leverage at least sureP, clamped min / max; banYrs = seasons that team is closed, fans = fans lost, payK = what teams without an offer bid,
    // trade = share of refusals that become a trade, noT = a flat no's trust hit
    askN: 3, askLev: 0.04, askDraft: 4, chain: { phone: 3, intN: 3, showK: 0.5, showT: 3, gone: 0.6, stayT: 3, noT: 8, ignK: 0.15 },
    rel: { base: 0.2, lev: 0.5, vStart: 0.15, vCheap: 0.1, vYoung: 0.1, young: 25, offer: 0.15, ign: 0.15, sure: 0.8, sureP: 0.9, min: 0.03, max: 0.95, banYrs: 2, fans: 0.04, payK: 0.8, trade: 0.5, noT: 10 },
    // lev = leverage weights (sum 1: league rank on his main stat, wins in his starts, gap to the man behind him, contract years left, stars, season grade, awards + playoff wins, fans), hurt = share lost while out,
    // repGap = score points that make him irreplaceable, crown / winOK / winN / fansOK = when a reason's icon shows, strong / thr.weak = strong and weak leverage, fade = a press nudge kept a week
    lev: { w: { prod: 0.22, win: 0.14, rep: 0.14, years: 0.1, stars: 0.12, gpa: 0.1, award: 0.1, fans: 0.08 }, hurt: 0.3, repGap: 6, awardN: 2, poWin: 0.5, crown: 0.75, winOK: 0.6, winN: 2, fansOK: 0.6, strong: 0.62, fade: 0.8 },
    // req = REQUEST A PLAYER: posT / manT = coach trust for HELP AT A SPOT / A NAMED PLAYER, yes + yesLev x leverage (x manK for a named man) = a yes, maybe = a promise kept at keep,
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
  college: { diffD: 0.1, offQ: { lo: 0.05, span: 0.35, grp: ['QB', 'WR', 'TE', 'OL'] }, dbDiff: 'NORMAL', dbLook: 1.6, endS: 2, pracLine: 'Practice done. Key drive next.', boost: 1.18, stay: 0.03, transfer: 0.09, big: 0.06, quiet: 0.01, rough: -0.05, sim: 0.01, games: 4, slide: 1.25, tryouts: 3, asks: 2, sit: [{ q: 4, secs: 150, us: 14, them: 17, yd: 30 }, { q: 2, secs: 95, us: 7, them: 7, yd: 45 }, { q: 4, secs: 70, us: 21, them: 24, yd: 22 }, { q: 4, secs: 45, us: 10, them: 13, yd: 52 }], react: 2.4, bubble: 0.6 },   // asks = podium questions a career (drawn from PCR_COLLEGE.ask); sit = each key drive's situation (quarter, clock s, score, own yard line); react = s of the answer's lean / doodle / flashes; bubble = s the question takes to rise; when he plays DB: offQ = the other school's passing game (genRookie u = lo + random x span, 0 = the class's best; other players 0.3-0.8), dbDiff = the drive's difficulty (difficulty weakens the other team: EASY made the offense doubly soft), dbLook = x the CPU QB's look at his man / side
  // the combine (pcb*): stock = draft stock per weighted grade point (g = his number against his position's mean / spread, capped at gMax), drill = stock by
  // a position drill's medal; potG / potMin = the weighted average grade over at least potMin played events that gives one potential step; fs = redos
  // (a false start, a scratch); rng = an event's range from his attributes: [centre, half-width, lower is better]; pos = [mean, spread, weight] by position;
  // dash / cone / shut / gaunt = the field events (s, yd, yd/s; fast / slow = raw s mapped onto the range), bench / jump / broad = the page events (s)
  combine: { stock: 0.012, gMax: 2, potG: 0.9, potMin: 4, fs: 1, land: 0.9, drill: { gold: 0.01, silver: 0.003, bronze: -0.005, sim: 0 },
    ev: ['weigh', 'forty', 'bench', 'vert', 'broad', 'cone', 'shuttle'],
    rng: { forty: a => [5.05 - 0.055 * a.spd, 0.1, true], bench: a => [6 + 1.4 * a.str, 4, false], vert: a => [25 + 0.6 * a.spd + 0.4 * (a.agi || a.str), 3, false],
      broad: a => [100 + 1.2 * a.spd + 0.8 * a.str, 6, false], cone: a => [7.4 - 0.045 * (a.agi || a.spd), 0.12, true], shuttle: a => [4.55 - 0.03 * (a.agi || a.spd), 0.08, true] },
    pos: { QB: { forty: [4.85, 0.15, 0.3], bench: [18, 4, 0.05], vert: [31, 3, 0.2], broad: [113, 6, 0.2], cone: [7.25, 0.15, 0.3], shuttle: [4.35, 0.12, 0.3] },
      WR: { forty: [4.5, 0.08, 1], bench: [14, 4, 0.15], vert: [35.5, 2.5, 0.6], broad: [122, 5, 0.4], cone: [7.1, 0.15, 0.5], shuttle: [4.25, 0.1, 0.5] },
      RB: { forty: [4.52, 0.08, 0.9], bench: [19, 4, 0.3], vert: [35, 2.5, 0.5], broad: [120, 5, 0.4], cone: [7.15, 0.15, 0.6], shuttle: [4.25, 0.1, 0.6] },
      DB: { forty: [4.48, 0.08, 1], bench: [14, 4, 0.15], vert: [36, 2.5, 0.6], broad: [123, 5, 0.4], cone: [7.1, 0.15, 0.6], shuttle: [4.2, 0.1, 0.6] } },
    camK: 2.5, camSettle: 240,   // (camK = how fast a field event's camera follows him, x dt; camSettle = steps a position drill's camera is run ahead at its setup)
    dash: { leanT: 0.04, yd: 40, tol: 0.25, good: 0.1, avgK: 0.3, gap0: 0.42, miss: 0.85, setS: 0.5, v0: 6, v1: 9.6, rampS: 1.6, leanS: 0.35, slip: 0.7, boost: 1.08 },   // (a tap's gap vs his own average gap: within tol (x the average) = a stride, within good = a clean one, outside = a stumble; avgK = how fast the average follows; gap0 = s he may wait for the first tap; no tap by the average x (1 + 2 tol) = a missed step, speed x miss)
    cone: { yd: 9.5, top: 10.5, acc: 36, cutR: 2, reachR: 0.5, wideS: 0.3, earlyS: 0.08, cutK: 0.85, fast: 6.5, slow: 7.7 },   // (top / acc: yd/s, yd/s^2; yd = the L's leg, long enough that an average body's run is a real 3-cone time: the clock is the run, unscaled; timing only: a press within cutR yd of the cone = a sharp cut, none by reachR = rounded wide (+wideS s), a press too early = +earlyS s)
    stage: { x: 27, y: 0, z: 2.4 },   // (the page events' still shot of the real field, the whole screen: yd from the goal line (away from the midfield logo), yd off the middle, zoom)
    cam: { forty: { z: 1.1 }, wrgaunt: { z: 1.3 }, cone: { z: 1.25, fit: [4.75, -4.75] }, shuttle: { z: 1.35, fit: [0, 0] } },   // (the field events' camera: z = the zoom, fit = a still frame centred that many yd from the start)
    shut: { yd: 7, v: 7.8, acc: 28, turn: 0.08, reach: 0.6, over: 1.6, fast: 4, slow: 4.6, slip: 0.55 },   // (yd = start to each line; turn = s planted at a line; slip: his speed x this after a mistimed tap: it slows him, the drill runs on)
    gaunt: { n: 6, gap: 1.4, fly: 0.9, win: 0.09, ok: 0.18, v: 3.5, side: 12, spin: 26, dropV: 1.2, dropUp: 1.5 },   // (win / ok: s either side of the ball's arrival for a clean / bobbled catch; spin: the spiral's turn rate; dropV / dropUp: yd/s the tucked ball leaves his hands with, ahead and up)
    bench: { down: 0.8, up: 0.6, win: 0.46, winMin: 0.16, winFloor: 0.05, wtExp: 0.5, early: 0.8, tilt: 0.26, fix: 0.95, tiltMax: 1.6 },   // (one press = one rep; the window shrinks to winMin by his expected reps (strength, weight^wtExp, position), then on to winFloor)
    jump: { cyc: 1.1, air: 0.72, slap: 0.22, land: 0.5, vanes: 12 },
    broad: { cyc: 1.1, ang: 1.4, air: 0.8, stick: 0.16, late: 0.06, early: 0.92, best: 42, wide: 26, arcShow: 0.5 }, weigh: 3.2 },
  legacy: { yd: 0.01, td: 1.5, ink: 6, xf: 10, yr: 3, bowl: 25, mvp: 30, hof: 120 }, hofKey: 'pocketPasser.careerHof', tourKey: 'pocketPasser.pcrTours', firstKey: 'pocketPasser.pcrFirst',
  // the run art (pcrRunArtDraw): every = s between rebuilds before the snap, past = yd past the line the carrier's arrow ends, slot = yd from the middle a
  // receiver cracks inside, press = yd short of his man a line stops, bar = T half-width (px), w / wMine / wRun = line widths, head = arrowhead, hop = a climb's arc, ring = his target's ring
  cam: { ahead: 2.5 },   // the camera (pcrCamMan): yd of room kept in front of a non-QB Career player
  art: { audP: 0.12, audS: 2.2, audSRb: 3.6, every: 0.2, past: 4, slot: 12, press: 0.8, bar: 18, w: 4, wMine: 6, wRun: 9, head: 26, hop: 30, ring: 30, range: 9 },   // (range = yd a live block line looks for a free defender; audP = odds the computer QB audibles once you are READY, audS = s from then to the snap, audSRb a back's: time to read the new art)
  // the Career back (pcrRb*): holeYd = yd off the called lane that still counts as hitting the hole as he crosses the line (a cutback through a closed lane
  // counts, a bounce only when the edge was open: edgeYd = yd to the nearest defender outside), danceS / danceYd = s behind the line and a loss this big = dancing;
  // gain = yd a carry that counts as a gain mark; burst = the patience key at the line (win = s the press may come before he reaches it, k = x his top for s);
  // cover = the LOOSE BALL meter (win = s the meter is up, perf = the middle share that is perfect, sz / h = the meter's size in world px); loose = the loose-ball meter's win s; share = the committee (start = base share as the
  // starter, back = as a backup, hot = added for the drive after a hot carry of hotYd+, load = carries in a game before the coach rests him, loadK = share lost a
  // carry past it, wearK = x his load from WEAR's zone); askW = GIVE ME THE BALL's run weight (askN a game); fake = a sold play fake holds the nearest backer
  // (s, within yd); lineS = s his line holds longer by OL trust level (WARM+); fb = odds he lines up at FB off a tailback snap when the formation has one
  rb: { leakYd: 0.8, fullShare: 0.75, holeYd: 1.6, edgeYd: 3, danceS: 1.6, danceYd: -1, gain: 4, burst: { win: 0.35, k: 1.08, s: 0.6 },
    cover: { win: 0.55, perf: 0.25, sz: 120, h: 20 }, loose: { win: 0.5 },
    share: { start: 0.65, back: 0.3, hot: 0.15, hotYd: 15, load: 18, loadK: 0.03, min: 0.15, max: 0.92 }, askW: 3, askN: 1, runRolls: 1,
    fake: { s: 0.45, yd: 7 }, lineS: 0.06, fb: 0.5 },
  game: { sayS: 1.5, walkK: 0.35, walkYd: 4, benchT: 20, startT: 70, benchGap: 4, benchTO: 3, trust0: 40, goalXp: 4, goalLv: [1, 3], hl: '#ffd94a', card: { x: 24, y: 560, w: 330, h: 74 }, noteWrapK: 24 },   // hl = your own route and ring before the snap; benchTO = turnovers in a game that sit you a series; card = the call card (laptop units)
  // the CAREER grade (pcrGr*): marks = [subject, size (+ plus, - minus)] per position; kind = 'ob' did your job / 'pr' production;
  // mixLo / mixHi = the 'pr' share of the mix at trust 0 / 100 (eased); trustK = trust per weighted mark; a grade = base + span x plusses / (all marks + prior), letters at cut;
  // gameCap = the most one game moves his trust (marks + the win / loss), each way, from kickoff;
  // gainK / lossK = x every trust gain / loss (trust comes slowly and goes fast); decTrust = trust a 4th down / try that was his call wins or loses (+ its decOk / decBad mark); openYd / covYd = open / covered (yd to the nearest defender); route: within routeYd of the route's first point = run right, still past routeBad once he had the time
  // (its yd / routeV s + routeSlack) = wrong; blkS = s on blocks for an effective one, blkMinS = a run play this long (+ his yd to his man at the snap / routeV) with no block = missed, a wrong block before then no minus; missYd = an incompletion landing this far off its man = a wild throw (no READS / POCKET plus); sackS = a sack after this long = a bad one;
  // audYd = yards for an audible / hot route that worked; keys = the PST keys the marks read; expect = the grade the coach wants from a starter / a backup (curveK trust a point
  // off it at the whistle); styles = the head coach's strictness (minus marks x, expected grade +), lean = his hidden subject x leanK; mid = an average grade: the season average
  // moves the depth gap (depthK points a grade point), the deal's top offer (dealK share) and the award score (awardK)
  // cost = credits the FRONT OFFICE's asks cost, charged when one is confirmed: pos = DEMAND A POSITION (always granted), req = REQUEST A PLAYER, trade = DEMAND TRADE
  cost: { pos: 10, req: 20, trade: 30 },
  // air = a QB completion's mark x (base + perYd x (air yards (the throw to the catch point) + yacK x the yards after the catch)), at most max, x tight / covered
  // by the room his man had at the throw, less up to missCut as the ball's spray nears missYd: always a plus. tdLen = a TD pass's mark x (base + its yards / yd), at most max.
  // styleK = how much of the coach's style (minus x, expected +) reaches the grade
  gr: { air: { base: 0.5, perYd: 0.07, yacK: 0.8, max: 3, tight: 0.85, covered: 0.6, missYd: 3, missCut: 0.35 }, tdLen: { base: 0.8, yd: 40, max: 2 }, styleK: 0.35, mixLo: 0.25, mixHi: 0.75, trustK: 0.8, gameCap: 6, gainK: 0.48, dbGainK: 1, dbTrustFloor: 59, lossK: 1.8, decTrust: 3, base: 60, span: 40, prior: 2, openYd: 2.5, covYd: 1.2, routeYd: 1.5, routeBad: 3, routeV: 6, routeSlack: 0.6, blkS: 0.6, blkMinS: 1.2, missYd: 3,
    sackS: 2.5, scrGood: 5, scrBad: 1, audYd: 5, to: { pts: 8, half: 0.5, heaveS: 5, trust: 0.3 }, expect: [74, 64], curveK: 0.12, mid: 70, depthK: 0.1, dealK: 1, awardK: 0.04, leanK: 1.3,
    kind: { ROUTES: 'ob', BLOCKING: 'ob', HANDS: 'pr', AWARENESS: 'pr', READS: 'ob', POCKET: 'ob', ACCURACY: 'pr', COMMAND: 'pr', VISION: 'ob', PROTECTION: 'ob', RUNNING: 'pr', SECURITY: 'pr', COVERAGE: 'ob', TECHNIQUE: 'ob', TACKLING: 'pr', BALL: 'pr' },
    keys: { QB: ['pc', 'pt', 'pi', 'sq', 'fm', 'py', 'cy', 'ct'], WR: ['rc', 'rt', 'dr', 'fm'], RB: ['ca', 'cy', 'ct', 'rc', 'rt', 'dr', 'fm', 'mtf'], DB: ['tk', 'ta', 'ic', 'pd', 'ctg', 'crc', 'cyd', 'ctd', 'ff', 'mtk', 'dt'] },
    marks: {
      QB: { decOk: ['COMMAND', 2], decBad: ['COMMAND', -3], open: ['READS', 0.4], cov: ['READS', -0.8], clean: ['POCKET', 0.25], sackBad: ['POCKET', -2], scramble: ['POCKET', -0.75], scrGain: ['POCKET', 0.6], scrTd: ['POCKET', 1.2], comp: ['ACCURACY', 0.6], td: ['ACCURACY', 1.5],
        inc: ['ACCURACY', -0.5], dropPick: ['ACCURACY', -1], pickAcc: ['ACCURACY', -1.5], cmd: ['COMMAND', 0.6] },   // (inc = a throw nobody caught that wasn't dropped, pickAcc = a pick of his: ACCURACY is earned, not a tally of completions)   // (the expected plays, the open read, a clean pocket, a completion, his command, are small plusses: the job, not a gold star)   // (a pick / lost fumble is a flat hit outside the marks: pcrGrTo)
      WR: { decOk: ['AWARENESS', 2], decBad: ['AWARENESS', -4], route: ['ROUTES', 0.5], routeBad: ['ROUTES', -1], blkOk: ['BLOCKING', 0.5], blkWrong: ['BLOCKING', -0.75], blkMiss: ['BLOCKING', -1.5], blkEff: ['BLOCKING', 0.75], pancake: ['BLOCKING', 1.5],
        multi: ['BLOCKING', 1], cfOpen: ['AWARENESS', 0.35], cfCov: ['AWARENESS', -1], cfFall: ['AWARENESS', -1], catch: ['HANDS', 1], td: ['HANDS', 1.5], drop: ['HANDS', -2],
        push: ['ROUTES', 0.5], opi: ['ROUTES', -1.5] },
      // (a QB run, scramble or called, is graded on what it made: scrTd = he scored, scrGain = a first down or scrGood yd, scramble = under scrBad yd)
      // a defensive back's (pcrDbGrPlay): tight = an untargeted snap with his man covered, phase = on time at the break, a breakup / pick / a short tackle / a forced fumble;
      // deep = beaten deep, bust = left his zone or man, miss = a missed tackle, flag, bite = bit on a double move, given = a catch on him (a pick-six / a TD on him = pcrGrTo),
      // near = a catch within PCR.db.nearYd of him that was not his job, hitStk = a hit stick, tip = a tipped pass, blocked = a blocker had him and the run gained blockYd+, pancaked = flattened by a blocker
      DB: { decOk: ['COVERAGE', 2], decBad: ['COVERAGE', -4], tight: ['COVERAGE', 0.4], phase: ['TECHNIQUE', 0.6], jam: ['TECHNIQUE', 0.6], jamLost: ['TECHNIQUE', -1], pbu: ['BALL', 1.5], pick: ['BALL', 2.5],
        tkShort: ['TACKLING', 1], tk: ['TACKLING', 0.4], ff: ['TACKLING', 1.5], deep: ['COVERAGE', -2.5], bust: ['COVERAGE', -2], miss: ['TACKLING', -1.75], flag: ['TECHNIQUE', -1.5], bite: ['TECHNIQUE', -1.5], given: ['COVERAGE', -1.25],
        near: ['COVERAGE', -0.5], hitStk: ['TACKLING', 1], tip: ['BALL', 1], blocked: ['TACKLING', -1], pancaked: ['TACKLING', -1.5] },
      RB: { hole: ['VISION', 1], holeBad: ['VISION', -1.25], cutback: ['VISION', 1], dance: ['VISION', -1], blitzPick: ['PROTECTION', 1.5], blitzMiss: ['PROTECTION', -2], blkOk: ['PROTECTION', 0.5],
        route: ['PROTECTION', 0.4], routeBad: ['PROTECTION', -0.75], gain: ['RUNNING', 0.6], loss: ['RUNNING', -0.6], broke: ['RUNNING', 0.75],
        td: ['RUNNING', 1.5], catch: ['RUNNING', 0.8], drop: ['RUNNING', -1.5], decOk: ['VISION', 2], decBad: ['VISION', -4] } },
    cut: [[96, 'A+'], [91, 'A'], [86, 'A-'], [81, 'B+'], [76, 'B'], [71, 'B-'], [65, 'C+'], [59, 'C'], [53, 'C-'], [47, 'D+'], [42, 'D'], [37, 'D-']],
    styles: [{ n: 'STRICT', minus: 1.4, ex: 8 }, { n: 'TOUGH', minus: 1.2, ex: 4 }, { n: 'FAIR', minus: 1, ex: 0 }, { n: 'EASYGOING', minus: 0.85, ex: -4 }, { n: 'LENIENT', minus: 0.7, ex: -8 }],
    leans: ['blk', 'big', 'book'], lean: { blk: { QB: 'POCKET', WR: 'BLOCKING', RB: 'PROTECTION', DB: 'TACKLING' }, big: { QB: 'ACCURACY', WR: 'HANDS', RB: 'RUNNING', DB: 'BALL' }, book: { QB: 'READS', WR: 'ROUTES', RB: 'VISION', DB: 'COVERAGE' } } },
  // DEFENSIVE BACK game day (17's game day (DB)): idle = s with no keys before the computer plays his man (his real assignment); jam = F + a direction after the snap,
  // win = s it may come after the snap (tutWin in the jam lesson, where his man's release waits for it; nearYd = how close to him or his man a touch jam stroke must start), right / wrong = press score off the release roll when the jam goes to his release side / the other, lost = s slowed (x slowK) when beaten
  // off the line (/ QUICK FEET); hf = F after the jam's window within yd of his man: cd s, slow = the receiver's slow s, odds = base + per rating point, legal = yd past the line that are free, flag = a
  // fight's flag odds past it (x CLEAN HANDS); rep = the CPU QB's look at his man (DEF.userZone); sideK = the CPU QB's extra look (about yd of separation) at any target on his half of the field
  // falls toward floor as his season grade climbs from mid to top; tightYd = the untargeted snap's tight cover; deepYd = yd past the line a catch on him counts as beaten deep;
  // film = the RUN? / PASS? hint's odds a snap (x FILM RAT), favR = odds it names a receiver's favourite route; shrink = the call card's text scale
  // offYd = yd off the ball PRESS / OFF sets him; hf.speedK = x the ridden man's speed;
  // bustYd = yd off his man at a throw to him = a blown assignment (x SHADOW STEP) (zoneOut = x his zone's size off its spot); shade = yd his
  // partner safety moves off his side by trust level (COLD .. LOCKED IN: negative = over the top of him)
  db: { idle: 0.05, jam: { win: 0.6, tutWin: 1.4, nearYd: 3, bonus: 1.5, lost: 0.5, slowK: 0.45 },
    hf: { yd: 1.3, cd: 0.7, slow: 0.35, base: 0.5, per: 0.05, legal: 5, flag: 0.18, speedK: 0.75 }, rep: { floor: -0.4, mid: 70, top: 92 }, sideK: 0.8,
    tightYd: 1.5, nearYd: 3, blockYd: 5, deepYd: 15, film: 0.35, favR: 0.25, shortYd: 4, offYd: 6, bustYd: 4, zoneOut: 1.8, shade: [-2, 0, 1, 2, 3] },
};
let pcr = null;
const pcrOn = () => !!pcr && (!GAMEMODE.side || !!GAMEMODE.pcrCol) && !tut && !ONL.on;   // (GAMEMODE.pcrCol = a college key drive: a scrimmage the Career's game-day code runs)
const pcrPos = () => PCR.pos[pcr.pos];
const pcrG = o => (PCR.pos[o.pos].arch && PCR.pos[o.pos].arch[o.arch] && PCR.pos[o.pos].arch[o.arch].grp) || o.pos;   // (his roster group from a form / pcr: the archetype's grp, else the position: a DB is CB or S)
// your own entry on your team's roster (p.me)
function pcrMe() { const R = (PCB_RUN && GAMEMODE.side ? ROSTER[GAMEMODE.saved.you] : season && ROSTER[season.team]) || []; for (let i = 0; i < R.length; i++) if (R[i].me) return R[i]; return null; }
const homeScr = () => pcrOn() ? 'pcrhome' : 'home';

// --- player career: attributes from archetype + recruit type
// at = the archetype's weights x the recruit's total; the potential caps fill from the best attribute down to the recruit's ceiling, never past the archetype's low cap
function pcrAttrs(pos, arch, rec) {
  const A = ATTRS[pcrG({ pos, arch })], a = PCR.pos[pos].arch[arch], R = PCR.rec[rec], at = {}, cap = {};
  for (const k of A) { at[k] = Math.max(1, Math.min(a.cap[k] || 15, Math.round(R.raw * a.w[k] / 5))); cap[k] = a.cap[k] || 15; }
  const order = [...A].sort((x, y) => a.w[y] - a.w[x]);
  for (let d = R.raw - A.reduce((t, k) => t + at[k], 0), g = 0; d !== 0 && g < 200; g++) { const k = order[g % A.length], v = at[k] + Math.sign(d); if (v >= 1 && v <= cap[k]) { at[k] = v; d -= Math.sign(d); } }
  const o = { ...at };
  for (let left = Math.round(R.pts / SCORE_K) - A.reduce((t, k) => t + o[k], 0), g = 0; left > 0 && g < 400; g++) { const k = order[g % A.length]; if (o[k] < cap[k]) { o[k]++; left--; } }
  return { at, o };
}
function pcrMakeMe(F) {   // F = the NEW PLAYER form: your roster entry, in the shape genRookie makes
  const used = new Set([...Object.values(ROSTER).flat(), ...FA_POOL].map(p => p.name));
  const p = genRookie(pcrG(F), 0.5, 0, used), B = pcrBodyAvg(F), { at, o } = pcrAttrs(F.pos, F.arch, F.rec), f = F.face;
  const name = `${F.first.trim() || 'Rookie'} ${F.last.trim() || 'Player'}`;
  Object.assign(p, { name, short: `${name[0]}.${name.split(' ').slice(1).join(' ')}`, at: { ...at }, raw: { ...at }, face: f, age: PCR.draft.age, me: true,
    ht: Math.round(B.ht) + pcrBodyOff(F, 'ht'), wt: Math.round(B.wt) + pcrBodyOff(F, 'wt'), look: { skin: faceSkin(f), hair: FACE_HAIRS[f.hc], beard: faceHasBeard(f) } });
  if (F.num != null) p.num = F.num;   // (his own pick, any 0-99: position limits do not apply)
  if (PCR.pos[F.pos].hand) p.hand = F.hand; else delete p.hand;
  p.potPts = ATTRS[pcrG(F)].reduce((t, k) => t + o[k], 0) * SCORE_K; p.potCaps = { pts: p.potPts, o }; p.potFixed = true;
  p.stars = starsOfScore(scoreOf(p)); p.potential = starsOfScore(p.potPts); p.salary = draftPayFor(pcrG(F), scoreOf(p));
  giveAbility(p, true);
  return p;
}

// --- player career: the draft
const pcrNeed = (k, pos) => { const G = (ROSTER[k] || []).filter(q => q.group === pos).sort((x, y) => y.stars - x.stars).slice(0, PCR.pos[pos] ? PCR.pos[pos].depth : 2); if (!G.length) return 1;
  const w = G[G.length - 1].stars, old = pos === 'QB' && (G[0].age || 0) > 33 ? 0.3 : 0; return Math.max(0, Math.min(1, (4.5 - w) / 3 + old)); };
function pcrFit(k, F) {   // the OC's pass lean, his favourite formation's pass share (two-back sets for a back), the QB's arm for a receiver
  const a = PCR.pos[F.pos].arch[F.arch].fit, t = tendOf(k), fm = ocFavForm(k) || {};
  let v = a.pass * (t.pass ? 1 : -1) + a.form * (((fm.pass != null ? fm.pass : 0.5) - 0.5) * 2);
  if (F.pos === 'RB' && fm.pers && fm.pers[0] === '2') v += 0.5;
  if (a.qb) { const qb = (ROSTER[k] || []).find(q => q.group === 'QB'); if (qb) v += ((qb.raw[a.qb] || 8) - 8) / 7; }
  if (a.press || a.blitz) v += (a.press || 0) * (t.press ? 1 : -1) + (a.blitz || 0) * ((t.blitz || 1) - 1) * 3;   // (a defensive back: the defense's press and blitz lean)
  return v;
}
function pcrDraftTie(k) {   // (draftChoice, his row only: today's need at his spot, scheme fit and his hometown, as a small tiebreak between teams)
  const F = pcrForm, D = PCR.draft; if (!F) return 0;
  return D.tie * (D.need * pcrNeed(k, pcrG(F)) + D.fit * pcrFit(k, F) + (k === F.home ? D.home : 0));
}

// --- player career: start (the franchise's careerStart, minus the coach)
function pcrStart() {   // draft night (the world and his roster entry were made when the college page opened)
  if (!pcrForm.me) pcrWorldNew();
  pcrDraftNight(pcrForm.me);
}
function pcrWorldNew() {   // a fresh league for the career and his roster entry (on no team yet): before the college key drives, which need a season
  const F = pcrForm;
  resetWorld(); WSE.prv = null; WSE.prvWas = null; WSE.prvSt = null; wsUnapply();
  { const id = wsLgEff(pcrForm.lg), lb = id && wsLeagueBody(id); if (lb) wsApply(lb); }   // (a workshop league picked on NEW PLAYER: its names, colours, rosters)
  careerReset(); leagueReset(); newSaveSettings(true);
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
  pcrFirst('draft');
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
  if (PCR.pos[F.pos].kr) krTags[d.team] = me.name;   // (a rookie at a returning spot returns kicks: the row's kr)
  pcr = { school: F.col ? F.col.school : pcrSchoolPick(), pos: F.pos, arch: F.arch, rec: F.rec, name: me.name, face: me.face, home: F.home, draft: d, yr0: LEAGUE.year, coins: 0, trust: PCR.game.trust0 + (F.trust0 || 0), g: null, goals: null, slide: d.slide ? 1 : 0, rival: pcrRivalPick(d.team, F.pos), wk0: season.week };   // (wk0 = the first home week: pcrHomeStage)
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
const pcrSchoolLabel = k => { try { const S = pcrSchool(k); return `${S.city || ''} ${S.nick || ''}`.trim().toUpperCase(); } catch (e) { return ''; } };   // (the save list's CAREER row)
const pcrProSchool = P => { try { return String(pcrSchool(P.col.school).city || '').toUpperCase(); } catch (e) { return ''; } };

// --- player career: NEW PLAYER page
let pcrForm = null;   // { pos, arch, rec, first, last, face, hand, home, focus, page (1 WHO / 2 BUILD), side (the position tab), dh / dw (body offsets, null = the archetype's) } while NEW PLAYER is open
function pcrOpenNew() {
  slotUI = null; settingsOpen = false; pcr = null;
  const teams = Object.keys(NFL);
  pcrForm = { pos: 'QB', arch: 'pocket', rec: 'three', first: pick(NAME_FIRST), last: pick(NAME_LAST), face: pcrPlain(makeFace(Math.random)), hand: 'R', home: pick(teams), focus: null, num: null, lg: null, page: 1, side: 0, dh: null, dw: null };
  NEWDIFF = newDiffDraft();   // (a new Career starts on ADAPTIVE: the arrows pick a preset)
  if (!results) {
    let record = { w: 0, l: 0, t: 0 };
    try { record = { ...record, ...JSON.parse(localStorage.getItem(RECORD_KEY) || '{}') }; } catch (e) {}
    results = { record, screen: 'pcrnew' };
    game.over = true; paused = false; gameMode('season'); teamPick = null; tutPrompt = null;
  } else results.screen = 'pcrnew';
}
const PCR_DIFFS = () => ['ADAPTIVE', ...DIFFS];
const pcrDiffName = () => NEWDIFF.mode === 'dynamic' ? 'ADAPTIVE' : NEWDIFF.mode === 'custom' ? 'CUSTOM' : NEWDIFF.preset;
function pcrDiffStep(d) {
  const L = PCR_DIFFS(), i = Math.max(0, L.indexOf(pcrDiffName())), n = L[(i + d + L.length) % L.length];
  if (n === 'ADAPTIVE') NEWDIFF.mode = 'dynamic'; else { NEWDIFF.mode = 'preset'; NEWDIFF.preset = n; }
}
function pcrLabel(t, x, y) { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(t, x, y, 300, 22, 18, 1); }
const pcrNewPg = n => !!pcrForm && (pcrForm.page || 1) === n;   // (which NEW PLAYER page is up: the tours read it)
const PCR_SIDES = ['off', 'def'], PCR_SIDE_N = ['OFFENSE', 'DEFENSE'];
function pcrSoonDraw(F) {   // (the NEW PLAYER page) a closed position's COMING SOON note over its button, PCR_SOON.ms long
  const S = F.soon; if (!S || (F.side | 0) !== S.sd) return;
  const u = (uiNow() - S.t) / PCR_SOON.ms; if (u >= 1) { F.soon = null; return; }
  const b = pcrPosBtn(S.sd, S.i), w = 190, h = 44, x = b.x + b.w / 2 - w / 2, y = b.y - h - 6;
  ctx.save(); ctx.globalAlpha = u > 0.8 ? (1 - u) / 0.2 : 1; ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.03); ctx.translate(-x - w / 2, -y - h / 2);
  ctx.fillStyle = 'rgba(40,30,10,0.25)'; ctx.fillRect(x + 3, y + 4, w, h); ctx.fillStyle = '#ffe680'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#3a3020'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('COMING SOON', x + w / 2, y + h / 2, w - 16, h - 8, 22, 1);
  ctx.restore(); menuMoving = true;
}
const PCR_SOON = { ms: 1600 };   // how long a closed position's COMING SOON note stays up
function pcrSideRows(sd) { const L = []; for (const k of PCR.posOrder) if (PCR.pos[k].side === PCR_SIDES[sd]) L.push(k); return L; }
const pcrPosBtn = (sd, i) => { const n = pcrSideRows(sd).length; return PCR.ui.pos(i, sd * 16 + n); };
function pcrNewPosRects() { const sd = pcrForm.side | 0, L = pcrSideRows(sd), R = []; for (let i = 0; i < L.length; i++) if (PCR.pos[L[i]].open) R.push(pcrPosBtn(sd, i)); R.push(PCR.ui.side(1 - sd), PCR.ui.side(sd)); return R; }   // (the NEW PLAYER tour's position step: every open position of the tab that is up, then both tabs. The hand points at the first: a position, or the other tab when none is open)
// his body on BUILD: offsets from his group's average (F.dh / F.dw, null = the average), inside the workshop's limits (WS_DESK.ht / wt) for every position; the archetype never moves it
const pcrBodyAvg = F => BODY_AVG[pcrG(F)] || { ht: 74, wt: 210 };
const pcrBodyRange = (F, k) => WS_DESK[k];   // (what the ruler / scale shows)
function pcrBodyLim(F, k) { const B = Math.round(pcrBodyAvg(F)[k]), R = pcrBodyRange(F, k); return [R[0] - B, R[1] - B]; }
const pcrBodyOff = (F, k) => { const v = k === 'ht' ? F.dh : F.dw, L = pcrBodyLim(F, k); return v == null ? 0 : Math.max(L[0], Math.min(L[1], v)); };
function pcrBodySet(F, k, abs) { const c = Math.max(pcrBodyLim(F, k)[0], Math.min(pcrBodyLim(F, k)[1], Math.round(abs) - Math.round(pcrBodyAvg(F)[k]))); if (k === 'ht') F.dh = c; else F.dw = c; }
function pcrBodyTypeSet(P, v) {   // the typed digits so far: a height / weight inside the limits shows at once; a jersey number (0-99) always does
  P.bType = String(v).replace(/[^0-9]/g, '').slice(0, P.bKey === 'num' ? 2 : 3); const n = +P.bType;
  if (P.bKey === 'num') { P.num = P.bType === '' ? null : n; return; }
  const R = WS_DESK[P.bKey]; if (n >= R[0] && n <= R[1]) pcrBodySet(P, P.bKey, n);
}
function pcrBodyType(k) {   // a tap on the height / weight number (or the ruler / scale on a phone) or the jersey box opens number typing (inches / pounds / 0-99); Enter / done clamps it
  const F = pcrForm; F.focus = null; F.bType = ''; F.bKey = k;
  if (!KB_TOUCH) return;   // (a keyboard types straight into pcrKey)
  KB_T = { pcr: true, get: () => pcrForm ? pcrForm.bType || '' : '', set: v => { if (pcrForm) pcrBodyTypeSet(pcrForm, v); }, done: () => pcrBodyTypeEnd() };
  try { if (!kbIn) kbSetup(); kbIn.maxLength = k === 'num' ? 2 : 3; kbIn.inputMode = 'numeric'; kbSync(); } catch (e) {}
}
function pcrBodyTypeEnd(next) {   // next = this same tap opens another typed field: the phone keyboard stays up (a blur and a focus in one tap can leave it shut)
  const F = pcrForm; if (!F || !F.bKey) return;
  if (F.bType && F.bKey !== 'num') pcrBodySet(F, F.bKey, +F.bType);
  F.bKey = null; F.bType = '';
  if (next) return;
  if (KB_T && KB_T.pcr) KB_T = null;
  try { if (kbIn) { kbIn.inputMode = 'text'; kbIn.blur(); } } catch (e) {}
}
const PCRN = { drag: null, id: null, down: null, p0: null, moved: false, type: false };   // the ruler / scale finger: drag 'ht' | 'wt' while held, id = its pointer, p0 = where it pressed, type = a still release opens number typing (the typed number, or any press on a phone)
window.addEventListener('pointerdown', e => { PCRN.down = e.isTrusted ? e.pointerId : null; }, true);   // (the press's pointer, read by pcrBuildClick: the click handlers get only the point. A replayed press (14's held tap) = null: any pointer drives it)
function pcrNewDraw() {
  const F = pcrForm;
  if (!F) { results.screen = 'start'; return; }
  uiModal(); deskBg();   // (the wood desk, PAD-wide; the form's blocks are torn sheets on it)
  ctx.fillStyle = '#fff4dc'; ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NEW PLAYER', W / 2, 46);
  if (pcrNewPg(2)) pcrBuildDraw(F); else pcrWhoDraw(F);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  menuBtn(PCR_NEW_NEXT, pcrNewPg(2) ? 'CONTINUE' : 'NEXT', IN_GAME_PAPER.go);
  if (F.pathAsk) { uiModal(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); ftPathDraw(); }   // (the franchise's ROOKIE / VETERAN card: ROOKIE = the tutorial key drive again)
}
// TOUCH: page 1's left column restacked so every button is finger-tall (no HOMETOWN label: the flag and city say it)
function pcrWhoTouch(U) { const set = (b, y, h = 62) => Object.assign(b, { y, h }); set(U.face, 282); set(U.num, 282); set(U.first, 348); set(U.last, 414); U.hand.forEach(b => set(b, 480)); for (const b of [U.homePrev, U.homeNext]) Object.assign(b, { w: 66, h: 56 }); U.homeNext.x = 424; U.homeY = [546, 546]; }
function pcrWhoDraw(F) {   // page 1: who he is
  const U = PCR.ui, R = PCR.pos[F.pos];
  resPanel(140, 84, 380, 524, [], RES.bright); resPanel(540, 84, 600, 524, [], RES.bright);
  if (TOUCH) pcrWhoTouch(U);
  const hy = U.homeY[R.hand ? 1 : 0]; U.homePrev.y = U.homeNext.y = hy;
  drawAvatar(F.face, 330, 196, 92, { shirt: '#2a62b0', num: '' });
  menuBtn(U.face, 'FACE', RES.bright, 22);
  tapNow(U.num); menuBtn(U.num, `# ${F.num == null ? (F.bKey === 'num' ? '_' : '--') : F.num}`, F.bKey === 'num' ? '#fff3a0' : RES.bright, 22);
  tapNow(U.first); tapNow(U.last);
  menuBtn(U.first, F.first + (F.focus === 'first' ? '_' : ''), F.focus === 'first' ? '#fff3a0' : RES.bright, 22);
  menuBtn(U.last, F.last + (F.focus === 'last' ? '_' : ''), F.focus === 'last' ? '#fff3a0' : RES.bright, 22);
  if (R.hand) { menuBtn(U.hand[0], 'LEFTY', F.hand === 'L' ? SEL : RES.bright, 20); menuBtn(U.hand[1], 'RIGHTY', F.hand === 'R' ? SEL : RES.bright, 20); }
  if (!TOUCH) pcrLabel('HOMETOWN', 170, hy - 20);
  menuBtn(U.homePrev, '<', RES.bright, 24); menuBtn(U.homeNext, '>', RES.bright, 24);
  const hm = hy + U.homePrev.h / 2; drawLogo(F.home, 260, hm, 34);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiWrap(NFL[F.home] ? String(NFL[F.home].city).toUpperCase() : F.home, 286, hm, 150, 42, 20, 2);
  pcrLabel('POSITION', 560, 108);
  const sd = F.side | 0;
  PCR_SIDE_N.forEach((t, i) => menuBtn(U.side(i), t, i === sd ? SEL : RES.bright, 20));
  pcrSideRows(sd).forEach((k, i) => { const b = pcrPosBtn(sd, i), op = !!PCR.pos[k].open; menuBtn(b, k, op ? RES.bright : '#d9d3c3', 24, undefined, op); if (!op) drawDoodle('btnLock', b.x + b.w - 16, b.y + 17, 20, '#6b6458', 0); if (F.pos === k) pcrPicked(b, i); });   // (a closed spot: greyed with a lock, a tap says COMING SOON)
  pcrSoonDraw(F);
  pcrLabel('RECRUIT', 560, 304); drawHelpIcon(U.recQ);
  PCR.recOrder.forEach((k, i) => { const b = U.rec(i); menuBtn(b, k === 'walk' ? '' : PCR.rec[k].name, RES.bright, 22); if (F.rec === k) pcrPicked(b, i + 8); });
  { const R = PCR.rec[F.rec]; if (R) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(R.tip, 840, 500, 560, 120, 36, 3); } }   // (the picked recruit's line, as big as the free space under the cards allows)
  if (wsLeagues().length) menuBtn(U.lg, `LEAGUE:
${wsLgName(F.lg)}`, RES.bright, 18);   // (the workshop's leagues: the default one -> each other -> STOCK)
}
function pcrBuildDraw(F) {   // page 2: his body, his style, how hard
  const U = PCR.ui, B = pcrBodyAvg(F);
  resPanel(60, 100, 320, 500, [], RES.bright);
  { const m = pcrGearMan(); pcrGearFig(m, MATCH.you, null); }   // (the GEAR page's figure, front-on)
  resPanel(392, 100, 126, 500, [], RES.bright);
  ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('HEIGHT', 455, 126, 110, 20, 16, 1); uiText('WEIGHT', 455, 466, 110, 20, 16, 1);
  { const ht = Math.round(B.ht) + pcrBodyOff(F, 'ht'), wt = Math.round(B.wt) + pcrBodyOff(F, 'wt');
    wsdRulerDraw(U.ru, pcrBodyRange(F, 'ht'), ht, wsdHtTxt(ht)); wsdScaleDraw(U.sc, pcrBodyRange(F, 'wt'), wt, `${wt} lb`); }
  resPanel(530, 84, 720, 370, [], RES.bright); resPanel(530, 470, 720, 136, [], RES.bright);
  pcrLabel('ARCHETYPE', 550, 108);
  const A = Object.keys(pcrPosOf(F).arch), attrs = ATTRS[pcrG(F)];
  A.forEach((k, i) => { const a = pcrPosOf(F).arch[k], b = U.arch(i, A.length), v = pcrAttrs(F.pos, k, F.rec); menuBtn(b, '', F.arch === k ? '#fff3a0' : RES.bright, 18, q => {
    ctx.fillStyle = q.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(a.name, q.x + q.w / 2, q.y + 26, q.w - 12, 40, 18, 2);
    ctx.fillStyle = RES.dim; uiWrap(a.line, q.x + q.w / 2, q.y + 76, q.w - 14, 40, 14, 2);   // (what it means, one line)
    attrs.forEach((t, j) => { const y = q.y + 116 + j * 34, x0 = q.x + 50, bw = q.w - 60;
      ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(t.toUpperCase(), q.x + 8, y + 7, 40, 18, 14, 1);
      pencilBar(x0, y, bw, 14, v.at[t] / 15, a.cap[t] ? 'red' : 'blue', 5, i * 7 + j);   // (coloured pencil; the weak attribute in red)
      const ox = x0 + bw * v.o[t] / 15; ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ox, y - 3); ctx.lineTo(ox, y + 17); ctx.stroke(); }); }); });
  pcrLabel('DIFFICULTY', 550, 494);
  menuBtn(U.diffPrev, '<', RES.bright, 24); menuBtn(U.diffNext, '>', RES.bright, 24);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(DIFF_SHOW[pcrDiffName()] || pcrDiffName(), (U.diffPrev.x + U.diffPrev.w + U.diffNext.x) / 2, U.diffPrev.y + 25, U.diffNext.x - U.diffPrev.x - U.diffPrev.w - 14, 40, 26, 1);   // (shrinks to the gap between the arrows: PLAYBOOK LEGEND)
  menuBtn(U.custom, 'CUSTOM', RES.bright, 20);
}
const pcrPosOf = F => PCR.pos[F.pos];
const pcrPicked = (b, n) => penOutline(b.x - 7, b.y - 7, b.w + 14, b.h + 14, n * 11 + 5, '#2f5fa8', 3.5);   // (the picked card: a blue pencil box around it)
function pcrFocus(k) {
  pcrBodyTypeEnd(!!k);
  const F = pcrForm; F.focus = k;
  if (!KB_TOUCH) return;
  if (!k) { if (KB_T && KB_T.pcr) { KB_T = null; try { kbSync(); } catch (e) {} } return; }   // (the phone's input drops its focus with the field, so the next tap on a name opens it fresh)
  KB_T = { pcr: true, get: () => pcrForm && pcrForm.focus ? pcrForm[pcrForm.focus] : '', set: v => { if (pcrForm && pcrForm.focus) pcrForm[pcrForm.focus] = String(v).replace(/[^A-Za-z '\-.]/g, '').slice(0, PCR.nameMax); }, done: () => pcrFocus(null) };
  try { if (!kbIn) kbSetup(); kbIn.maxLength = PCR.nameMax; kbIn.inputMode = 'text'; kbSync(); } catch (e) {}
}
function pcrNewClick(p) {
  const F = pcrForm, U = PCR.ui;
  if (!F) return;
  if (F.pathAsk) { if (inBtn(p, QC_PATH.rook) || inBtn(p, QC_PATH.vet)) { F.path = inBtn(p, QC_PATH.rook) ? 'rookie' : 'vet'; F.pathAsk = false; pcrCollegeOpen(); } else if (!inBtn(p, QC.card)) F.pathAsk = false; return; }
  if (pcrNewPg(2)) { pcrBuildClick(F, p); return; }
  if (inBtn(p, U.first)) { pcrFocus('first'); return; }
  if (inBtn(p, U.last)) { pcrFocus('last'); return; }
  pcrFocus(null);
  if (inBtn(p, U.num)) { pcrBodyType('num'); return; }
  if (inBtn(p, BACK_BTN)) { pcrForm = null; results.screen = 'start'; return; }
  if (inBtn(p, U.face)) { coachOpen('pcrnew', null, { face: F.face, done: f => { if (pcrForm) pcrForm.face = pcrGearKeep(f, pcrForm.face); } }); return; }
  if (PCR.pos[F.pos].hand) for (let i = 0; i < 2; i++) if (inBtn(p, U.hand[i])) { F.hand = i ? 'R' : 'L'; return; }
  const teams = Object.keys(NFL);
  if (inBtn(p, U.homePrev) || inBtn(p, U.homeNext)) { btnSndAs('tap'); const i = teams.indexOf(F.home); F.home = teams[(i + (inBtn(p, U.homeNext) ? 1 : -1) + teams.length) % teams.length]; return; }
  for (let i = 0; i < PCR_SIDE_N.length; i++) if (inBtn(p, U.side(i))) { btnSndAs('tap'); F.side = i; return; }
  { const sd = F.side | 0, L = pcrSideRows(sd); for (let i = 0; i < L.length; i++) { const k = L[i]; if (!PCR.pos[k].open && inBtn(p, pcrPosBtn(sd, i))) { F.soon = { sd, i, t: uiNow() }; pcrSnd('locked'); return; } if (PCR.pos[k].open && inBtn(p, pcrPosBtn(sd, i)) && F.pos !== k) { F.pos = k; F.arch = Object.keys(PCR.pos[k].arch)[0]; F.dh = F.dw = null; return; } } }
  if (inBtn(p, TOUCH ? U.recQT : U.recQ)) { offPopShow({ title: 'RECRUITS', lines: PCR.recOrder.flatMap(k => [`${PCR.rec[k].name}  ${'★'.repeat(PCR.rec[k].stars)}`, PCR.rec[k].tip]) }); return; }
  for (let i = 0; i < PCR.recOrder.length; i++) if (inBtn(p, U.rec(i))) { F.rec = PCR.recOrder[i]; return; }
  if (wsLeagues().length && inBtn(p, U.lg)) { F.lg = wsLgNext(F.lg); return; }
  if (inBtn(p, PCR_NEW_NEXT)) { F.page = 2; if (tour) tourEnd(true); }
}
function pcrBuildClick(F, p) {
  const U = PCR.ui;
  if (inBtn(p, BACK_BTN)) { pcrBodyTypeEnd(); pcrFocus(null); F.page = 1; PCRN.drag = null; if (tour) tourEnd(true); return; }   // (everything picked stays)
  const gk = pcrBodyGrab(p);
  if (gk) {   // the ruler / scale: held from the press (14 lets it through at once); moved = a drag, which wins over the typed number; a still release types (pcrBodyUp)
    Object.assign(PCRN, { drag: gk, id: PCRN.down, p0: p, moved: false, type: KB_TOUCH || inBtn(p, gk === 'ht' ? U.ruN : U.scN) });
    if (!PCRN.type) { pcrBodyTypeEnd(); PCRN.moved = true; pcrBodyMove(p); }   // (a mouse on the ruler itself: the mark jumps to it at once)
    return;
  }
  pcrBodyTypeEnd();
  const A = Object.keys(pcrPosOf(F).arch);
  for (let i = 0; i < A.length; i++) if (inBtn(p, U.arch(i, A.length))) { btnSndAs('card'); F.arch = A[i]; return; }
  if (inBtn(p, U.diffPrev)) { btnSndAs('tap'); pcrDiffStep(-1); return; }
  if (inBtn(p, U.diffNext)) { btnSndAs('tap'); pcrDiffStep(1); return; }
  if (inBtn(p, U.custom)) { settingsOpen = true; diffUI = { scroll: 0, sel: 0, car: true }; return; }
  if (inBtn(p, PCR_NEW_NEXT)) { if (pcrTutDone(F.pos)) F.pathAsk = true; else { F.path = 'rookie'; pcrCollegeOpen(); } }   // (this position's tutorial finished before: ROOKIE / VETERAN, else the tutorial is forced)
}
function pcrBodyMove(pt) {   // the held ruler / scale: the mark follows the finger inside pcrBodyLim
  const F = pcrForm, k = PCRN.drag; if (!F || !k || !results || results.screen !== 'pcrnew' || !pcrNewPg(2)) { PCRN.drag = null; return; }
  const B = Math.round(pcrBodyAvg(F)[k]), L = pcrBodyLim(F, k), v = (k === 'ht' ? wsdRulerAt(PCR.ui.ru, pcrBodyRange(F, k), pt.y) : wsdScaleAt(PCR.ui.sc, pcrBodyRange(F, k), pt.x)) - B;
  const c = Math.max(L[0], Math.min(L[1], v)); if (k === 'ht') F.dh = c; else F.dw = c;
}
function pcrBodyGrab(p) {   // -> 'ht' | 'wt' when a press at p holds the ruler / scale (NEW PLAYER page 2, nothing over it), else null
  const F = pcrForm, U = PCR.ui;
  if (!F || !results || results.screen !== 'pcrnew' || !pcrNewPg(2) || F.pathAsk || offPop || settingsOpen || slotUI) return null;
  return inBtn(p, U.ruG) ? 'ht' : inBtn(p, U.scG) ? 'wt' : null;
}
function pcrBodyDrag(e) {
  if (!PCRN.drag || (PCRN.id != null && e.pointerId !== PCRN.id)) return;   // (a second finger never moves the mark)
  const pt = pointerPos(e);
  if (!PCRN.moved) { if (Math.hypot(pt.x - PCRN.p0.x, pt.y - PCRN.p0.y) <= TAP_DEFER.move) return; PCRN.moved = true; pcrBodyTypeEnd(); }   // (past a tap's drift: a drag, and any typing closes)
  pcrBodyMove(pt);
}
function pcrBodyUp(e) {   // every end path lets go: up (anywhere on the page), cancel, lost capture, touchend / touchcancel, blur; only the up of a still press types
  const k = PCRN.drag; if (!k || (e && e.pointerId != null && PCRN.id != null && e.pointerId !== PCRN.id)) return;
  const tap = e && e.type === 'pointerup' && !PCRN.moved && PCRN.type;
  PCRN.drag = PCRN.id = PCRN.p0 = null; PCRN.moved = PCRN.type = false;
  if (tap && pcrForm && pcrNewPg(2)) { pcrBodyTypeEnd(true); pcrBodyType(k); }   // (in the real release: a phone keyboard may open from it)
}
window.addEventListener('pointermove', pcrBodyDrag);
window.addEventListener('pointerup', pcrBodyUp);
for (const t of ['pointercancel', 'lostpointercapture', 'blur']) window.addEventListener(t, pcrBodyUp);
window.addEventListener('touchend', e => { if (PCRN.drag && !e.touches.length) pcrBodyUp({ type: 'pointerup', pointerId: PCRN.id }); }, { passive: true });   // (phones lose pointerups: the last finger off is the release)
window.addEventListener('touchcancel', e => { if (PCRN.drag && !e.touches.length) pcrBodyUp({ type: 'touchcancel', pointerId: PCRN.id }); }, { passive: true });
function pcrKey(e) {   // typing a name on NEW PLAYER: true if the key was taken
  const F = pcrForm;
  if (F && results && results.screen === 'pcrnew' && !F.focus && e.key === 'Escape' && pcrNewPg(1) && !F.pathAsk && !settingsOpen && !offPop && !slotUI && !tour) { e.preventDefault(); return true; }   // (Esc never backs out of page 1: BACK does)
  if (F && F.bKey && results && results.screen === 'pcrnew') {   // typing a height / weight / jersey number
    if (txtEditKey(e, 'pcrb', () => F.bType, v => pcrBodyTypeSet(F, v), 3, /[^0-9]/g)) return true;
    if (e.key === 'Backspace') pcrBodyTypeSet(F, F.bType.slice(0, -1));
    else if (e.key === 'Enter' || e.key === 'Escape') pcrBodyTypeEnd();
    else if (!e.ctrlKey && !e.metaKey && /^[0-9]$/.test(e.key)) pcrBodyTypeSet(F, F.bType + e.key);
    else return false;
    e.preventDefault(); return true;
  }
  if (!F || !results || results.screen !== 'pcrnew' || !F.focus) return false;
  const k = F.focus;
  if (txtEditKey(e, 'pcr' + k, () => F[k], v => { F[k] = v; }, PCR.nameMax, /[^A-Za-z '\-.]/g)) return true;
  if (e.key === 'Backspace') F[k] = F[k].slice(0, -1);
  else if (e.key === 'Enter' || e.key === 'Escape') pcrFocus(null);
  else if (e.key === 'Tab') pcrFocus(k === 'first' ? 'last' : 'first');
  else if (!e.ctrlKey && !e.metaKey && e.key.length === 1 && /[A-Za-z '\-.]/.test(e.key) && F[k].length < PCR.nameMax) F[k] += e.key;
  else return false;
  e.preventDefault();
  return true;
}

// --- player career: draft day card + home
const PCR_CARD_ROWS = { gap: 34, bar: 18, cut: 240, home: { bar: 22, foot: 84 }, upg: { gap: 53, bar: 26, cut: 340, plusW: 100, plusH: 48, tcut: 384, tx: [1090, 1166], tw: 72, th: 66 } };   // attribute rows: px apart, bar height, width taken off the card for the label (home = the home card: rows + the XP bar spread over its height above foot px (the locker strip); upg = the PLAYER page: room for a finger-sized +)
function pcrCard(x, y, w, h, xp = true, big) {   // your card: face, name, position, archetype, team, stars, attributes (+ the XP line unless xp is false; 'bar' = the home's, rows spread to fill it); big = the PLAYER page's rows
  const me = pcrMe(); if (!me) return;
  resPanel(x, y, w, h, [], RES.bright);
  pcrFoilDraw(me, x, y, w, h);   // (his card foil)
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
  ATTRS[me.group].forEach((t, j) => { const yy = y + 196 + j * gap, x0 = x + 200, bw = w - (big && TOUCH ? R.tcut : R.cut);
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
  menuBtn(MENU_NEXT, 'CONTINUE', IN_GAME_PAPER.go);
}
function pcrDraftClick(p) { if (OFF && OFF.draft && OFF.draft.watch) { draftBoardClick(p); return; } if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhome'; }
// --- player career: home and the week
// the home opens up over his first three weeks: 0 = the team, his card and CONTINUE (no panel, no practice needed), 1 = the panel, 2 = everything, and the menu buttons are shown off
const pcrHomeStage = () => !pcr || pcr.wk0 == null || season.offseason || LEAGUE.year !== pcr.yr0 ? 2 : Math.max(0, Math.min(2, season.week - pcr.wk0));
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
  if (P.k === 'move') return [`${P.why} THE ${pcrNick(P.team)}`, PCR_MOVE_WHY[P.how] || ''];
  if (P.k === 'pull') return ["YOU'VE GOT PULL", 'Use it.'];
  if (P.k === 'off' || P.k === 'offFa' || P.k === 'offRel') return pcrOffText(P);
  if (P.k === 'fa') return P.tryout ? [season.offseason ? 'TRYOUTS' : 'YOU WERE CUT', 'Pick a tryout'] : P.take ? [pcrOffLive() && pcrOffLive().mkt ? 'FREE AGENT' : 'TAKE AN OFFER', 'Sign with one of them'] : ['FREE AGENCY', 'Pick your next team'];
  if (P.k === 'ms') return [P.h || 'COACH TRUSTS YOU MORE', P.L.map(t => t.replace(/ /g, '\u00a0') + '\u00a0\u00a0').join(' ').trim()];   // (each milestone kept whole on a wrapped line)
  if (P.k === 'todo') return ['BEFORE YOU CONTINUE', ''];
  if (P.k === 'demand') return ['DEMAND A TRADE?', 'Why do you want out?'];
  if (P.k === 'pos') return ['WHERE DO YOU LINE UP?', pcrWant() ? 'Coach has it on his board' : 'Coach picks, unless you say'];
  if (P.k === 'td') return pcrTdText();
  if (P.k === 'retire') return ['RETIRE?', `Your legacy so far: ${pcrLegacy()}`];
  if (P.k === 'reps') { const m = pcrRepsMan(); return ['REPS', m ? `Five balls with ${m.short}` : 'Five balls with your partner']; }
  if (P.k === 'prac') return ['THIS WEEK', 'How do you spend this slot?'];
  if (P.k === 'buy') return [`BUY ${P.r.name}?`, `${P.r.line}.  ${P.r.price}¤`];
  if (P.k === 'rehab') return ['REHAB', 'A band pull, then a first jog'];
  if (P.k === 'out') return ['WHILE YOU ARE OUT', 'One choice this week'];
  return P.k === 'drill' ? ['DRILL', 'Play it for a better grade'] : P.k === 'ss' ? ['WHO STARTS?', 'Coach wants your opinion'] : P.k === 'drift' ? [`PLAYING LIKE A ${pcrPos().arch[P.arch].name}`, 'Switch: a ceiling point moves'] : ['', '']; };
const pcrPopLabels = () => { const P = pcrPop;
  if (P.k === 'req') return pcrReqLabels(P);
  if (P.k === 'reqRes' || P.k === 'pull' || P.k === 'move') return ['OK'];
  if (P.k === 'ms') return ['OK'];
  if (P.k === 'todo') return pcrTodoBtns(P).map(t => t[0]).concat(pcrTodoAuto(P) ? ['AUTO', 'OK'] : ['OK']);
  if (P.k === 'demand') return ['PLAYING TIME', 'WANT TO WIN', 'MONEY', 'GO HOME'].map(t => `${t}\n${PCR.cost.trade}¤`).concat(['NEVER MIND']);
  if (P.k === 'pos') return [pcrSpots()[P.s][1], ...(pcr.pos === 'RB' ? [] : [PCR_WANT.sides[P.d][1]]), `ASK COACH\n${PCR.cost.pos}¤`, 'NEVER MIND'];
  if (P.k === 'td') return pcrTdLabels();
  if (P.k === 'retire') return ['HANG THEM UP', 'KEEP PLAYING'];
  if (P.k === 'off' || P.k === 'offFa' || P.k === 'offRel') return pcrOffLabels(P);
  if (P.k === 'fa') return P.offers.map(o => `${pcrNick(o.team)} ${o.role}\n${o.pay}¤ ${o.yrs} YR`).concat(pcrFaMore(P));
  if (P.k === 'reps') return pcrRepsQbs() ? ['PLAY', 'SIM', `QB: ${pcrRepsMan().short}`] : ['PLAY', 'SIM'];
  if (P.k === 'buy') return ['YES', 'NO'];
  if (P.k === 'prac') { const h = pcrHurt(); return [h ? 'REHAB' : 'DRILL', 'REPS', 'FILM', 'REST', 'BACK']; }
  if (P.k === 'rehab') return ['PLAY', 'SIM'];
  if (P.k === 'out') return ['MENTOR YOUR BACKUP', 'STAY AWAY', 'FILM'];
  return P.k === 'drill' ? ['PLAY', 'SIM'] : P.k === 'ss' ? [P.a.short, P.b.short] : P.k === 'drift' ? ['SWITCH', 'STAY'] : []; };
const PCR_POPB = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
const PCR_BED_MAT = BM('pcrBed');   // (REST on any card: the bed, never the sticky note)
const pcrPopCards = () => !!pcrPop && pcrPop.k === 'ss';   // (the popup shows two player cards)
const pcrFaMore = P => (P.take && !(pcrOffLive() && pcrOffLive().mkt) ? ['BACK'] : []).concat(P.tryout && season.offseason ? ['RETIRE'] : []);   // (the free agency card's buttons after the offers: BACK to the CONTRACT card, RETIRE when only tryouts are left)
const pcrPopOff = () => !!pcrPop && (pcrPop.k === 'off' || pcrPop.k === 'offFa' || pcrPop.k === 'offRel' || (pcrPop.k === 'fa' && season.offseason));   // (an offseason step's card: the wide one)
const pcrPopRect = () => pcrPopCards() ? PCR.homeUi.popCards : pcrPop && pcrPop.k === 'todo' ? PCR.homeUi.popTodo : pcrPopOff() ? PCR.homeUi.popOff : PCR.homeUi.pop;
function pcrTodoBtns(P) {   // BEFORE YOU CONTINUE's buttons: [label, what it opens]; practice left = DRILL / REPS / FILM / REST, then the other business (AUTO and OK go under them all)
  const B = [];
  for (const t of P.L) { if (t[1] === 'drill' || t[1] === 'rest') { if (!B.some(b => b[1] === 'drill')) B.push(['DRILL', 'drill'], ['REPS', 'reps'], ['FILM', 'film'], ['REST', 'rest']); }
    else B.push([t[1] === 'bat' ? 'POSITION\nBATTLE' : t[1] === 'out' ? 'WHILE YOU\nARE OUT' : t[0], t[1]]); }
  return B;
}
const pcrTodoAuto = P => P.L.some(t => t[1] === 'drill' || t[1] === 'rest');   // (practice is left: AUTO sits beside OK)
const pcrHurt = () => { const me = pcrMe(); return !!(me && me.inj && me.inj.weeks > 0); };
function pcrAutoWeek() {   // AUTO: every open practice slot gets a random pick (a hurt man: REHAB once, FILM, REST), landed as a BRONZE result by the same path a played one takes
  for (let n = PCR.week.slots - pcrWk().slots.length; n > 0; n--) {
    const C = !pcrHurt() ? ['drill', 'reps', 'film', 'rest'] : pcrWk().rehab ? ['film', 'rest'] : ['rehab', 'film', 'rest'], k = C[Math.floor(Math.random() * C.length)];
    if (k === 'rehab') pcrRehabRep(0, false); else pcrSlot(k, k === 'film' ? 1 : k === 'rest' ? 'cond' : 'bronze');   // (film: 1 right answer = bronze)
  }
}
function pcrPracPick(i) {   // the practice card's choice i (DRILL / REHAB, REPS, FILM, REST): a hurt man gets REHAB once, then FILM and REST only
  const hurt = pcrHurt();
  if (hurt && i === 0 && !pcrWk().rehab) { pcrSnd('folder'); pcrPop = { k: 'rehab' }; return; }
  if (hurt && i < 2) { pcrSnd('locked'); pcrPop = { k: 'prac' }; return; }
  if (i === 3) { pcrSlot('rest', 'cond'); return; }
  pcrSnd('folder'); if (i === 2) { pcrFilmOpen(); return; } pcrPop = { k: ['drill', 'reps'][i] };
}
const PCR_POPC = [0, 1].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
function pcrPopCard(i) { const P = PCR.homeUi.popCards, b = PCR_POPC[i]; b.w = P.cw; b.h = P.ch; b.x = P.x + P.w / 2 + (i ? P.gap / 2 : -P.gap / 2 - P.cw); b.y = P.y + P.cy; return b; }   // (card i of the two)
const pcrPopMen = () => [pcrPop.a, pcrPop.b];
const PCR_ST_OL = ['OL', 'T', 'G', 'C', 'OT', 'OG'], PCR_ST_DL = ['DL', 'DE', 'DT'], PCR_ST_K = ['K', 'P'], PCR_ST_REC = ['WR', 'TE'];
function pcrPosStats(p) {   // his season so far: only his position's numbers, two short lines under his card (WHO STARTS?, POSITION BATTLE)
  const yr = LEAGUE.year, gs = pstGames(p.name).filter(g => g.yr === yr && !g.gp), t = gs.length ? pstSum(gs) : null, g = p.group;
  if (!t) return ['NO GAMES YET', ''];
  if (g === 'QB') return [`${t.pc}/${t.pa}  ${t.py} YD`, `${t.pt} TD  ${t.pi} INT`];
  if (g === 'RB') return [`${t.ca} CAR  ${t.cy} YD`, `${t.ct} TD`];
  if (PCR_ST_REC.includes(g)) return [`${t.rc} REC  ${t.ry} YD`, `${t.rt} TD`];
  if (PCR_ST_OL.includes(g)) return [`${t.pk} PANCAKES`, `${t.sa} SACKS ALLOWED`];
  if (g === 'LB') return [`${t.tk} TKL  ${t.sk} SACK`, `${t.ic} INT`];
  if (PCR_ST_DL.includes(g)) return [`${t.tk} TKL  ${t.sk} SACK`, `${t.ff} FF`];
  if (PCR_ST_K.includes(g)) return [`FG ${t.fg}/${t.fa}`, `XP ${t.xp}/${t.xa}`];
  return [`${t.tk} TKL  ${t.pd} PBU`, `${t.ic} INT`];
}
const PCR_POS_ST_H = 50;   // px the stat lines take under a WHO STARTS? card, above his bars
function pcrPosStatsDraw(p, b) {
  const L = pcrPosStats(p); ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  uiText(L[0], b.x + b.w / 2, b.y + b.h + 18, b.w, 22, 18, 1);
  if (L[1]) uiText(L[1], b.x + b.w / 2, b.y + b.h + 40, b.w, 22, 18, 1);
}
function pcrPopBars(p, b, dy = 0) {   // (under a WHO STARTS? card, dy px lower) his attributes as the franchise card's pencil bars
  const A = ATTRS[p.group] || [], rh = PCR.homeUi.popCards.bar;
  for (let j = 0; j < A.length; j++) { const t = A[j], yy = b.y + b.h + 12 + dy + j * rh;
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(ATTR_NAME[t] || t, b.x, yy + 7, 120, rh - 4, 13, 1);
    pencilBar(b.x + 124, yy, b.w - 124, 14, (p.raw ? p.raw[t] : 0) / 15, 'blue', 12, 3 + j); }
}
function pcrPopBtn(i, n) { if (pcrPop && pcrPop.k === 'ss') return pcrPopCard(i);
  if (pcrPopOff()) return pcrOffBtn(pcrPop, i, n);
  if (pcrPop && pcrPop.k === 'todo') { const P = pcrPopRect(), b = PCR_POPB[Math.min(i, PCR_POPB.length - 1)], gap = 14; b.wrap = 0;   // (the choices in one row, OK alone under them)
    const two = pcrTodoAuto(pcrPop), low = two ? 2 : 1;   // (the bottom row: AUTO and OK, or OK alone)
    if (i >= n - low) { b.w = 220; b.h = 64; b.x = P.x + (P.w - low * b.w - (low - 1) * gap) / 2 + (i - (n - low)) * (b.w + gap); b.y = P.y + P.h - 84; return b; }
    const m = n - low, w = (P.w - 40 - (m - 1) * gap) / m; b.x = P.x + 20 + i * (w + gap); b.y = P.y + P.h - 170; b.w = w; b.h = 64; return b; }
  const P = pcrPopRect(), gap = 14, w = (P.w - 40 - (n - 1) * gap) / n, b = PCR_POPB[i]; b.wrap = 0; b.x = P.x + 20 + i * (w + gap); b.y = P.y + P.h - 84; b.w = w; b.h = 64; return b; }
function pcrWk() {
  const key = `${LEAGUE.year}:${season.week}`;
  if (!pcr.wk || pcr.wk.key !== key) { const me = pcrMe(), w0 = pcr.wk; pcr.wk = { key, slots: [], film: null, ss: null, asked: false, m0: w0 && w0.m1 != null ? w0.m1 : me ? moraleRaw(me) : null, c0: w0 && w0.c1 != null ? w0.c1 : me ? me.cond ?? 100 : null }; PCR_MDL.q.length = 0; }
  { const me = pcrMe(); if (me) { pcr.wk.m1 = moraleRaw(me); pcr.wk.c1 = me.cond ?? 100; } }   // (m0 / c0 = last week's MORALE / CONDITION, m1 / c1 = the latest: the PLAYER screen's arrows)
  return pcr.wk;
}
function pcrAhead() {   // the man right ahead of you on the depth chart (null = you are the first of your group)
  const me = pcrMe(), R = ROSTER[season.team] || []; let prev = null;
  for (let i = 0; i < R.length; i++) { if (R[i] === me) return prev; if (R[i].group === me.group) prev = R[i]; }
  return null;
}
function pcrRole() {   // his role on the depth chart: STARTER, SPLIT REPS (a back who shares the carries), BACKUP, 3RD STRING
  const me = pcrMe(); if (!me) return '';
  if (pcr.col) return 'STARTER';
  const t = pcrMain('CARRY') ? pcrTier() : null;
  const st = startersOf(season.team);
  if (st.has(me)) return t && t.share && t.share < PCR.rb.fullShare ? 'SPLIT REPS' : 'STARTER';
  const R = ROSTER[season.team] || []; let n = 0, s = 0; for (let i = 0; i < R.length && R[i] !== me; i++) if (R[i].group === me.group) { n++; if (st.has(R[i])) s++; }
  return n - s <= 0 ? 'BACKUP' : '3RD STRING';   // (n - s = backups of his group ahead of him)
}
function pcrRoleNote() { const r = pcrRole(); if (!r) return; const w = ftNoteW(), h = ftNoteH(r), x = W - w - 24; ftNote(r, x, noteBoxClear(x, H - h - 40, w, h, -1)); }   // (drawSim: the sticky note bottom right, moved up off the coordinator's note when a simmed kick follows his call)
function pcrDepth(d) {   // the depth-battle bar: full = a battle for the job of the man ahead, empty = the man behind gets a battle for yours
  const me = pcrMe(); if (!me || !d) return;
  pcr.dep = Math.max(-1, Math.min(1, (pcr.dep || 0) + d));
  if (pcr.dep >= 1 && pcrAhead()) { pcrBatAsk('good'); pcr.dep = 0; }
  else if (pcr.dep <= -1) { if (pcrBehind(me)) pcrBatAsk('bad'); pcr.dep = 0; }
}
function pcrXp(xp) {   // XP is yours alone: the trainer and a man who sits get more
  const me = pcrMe(); if (!me) return;
  const st = startersOf(season.team).has(me), W = PCR.week;
  upgGain(me, xp * (st ? 1 : W.sitXp) * (pcrBuyOn('trainer') ? W.trainerK : 1) * (pcr.slide && LEAGUE.year === pcr.yr0 ? PCR.college.slide : 1));
}
function pcrSlot(kind, grade) {   // one practice slot spent
  const W = pcrWk(), me = pcrMe(), P = PCR.week; if (W.slots.length >= P.slots || !me) return;
  if (kind === 'film' && grade >= 3) pcrCount('carFilm', PCR.ach.film);   // (FILM JUNKIE: every look read right)
  if (kind === 'film' && pcrMain('CARRY')) pcrCount('rbFilm', Infinity);   // (a back's FILM JUNKIE perk counts sessions)
  if (kind === 'drill' && grade === 'gold') pcrAchT('carPlDrill', achCount('carPlDrill'), ACH.car.plDrill);
  if (kind === 'drill' || kind === 'reps' || kind === 'film') pcrMedalQ(W.slots.length, kind === 'film' ? pcrFilmMedal(grade) : grade);   // (a medal swings down onto the slot)
  if (kind === 'drill' || kind === 'reps') pcrTrust(P.trust[grade] || 0);   // (a silver or gold drill / reps: the coach notices)
  if (kind === 'drill') { W.slots.push('drill:' + grade); pcrXp(P.xp[grade]); pcrDepth(P.dep[grade]); if (pcr.drillId) W.focus = PCR.focus[pcr.drillId] || null; pcr.drillId = null; }
  else if (kind === 'reps') { W.slots.push('reps:' + grade); pcrChemAdd(pcrRepsMan(), P.chem * P.repsK[grade]); }   // (chemistry from the session's completions: its grade)
  else if (kind === 'film') {   // grade = right answers of 3 (0 = SIM): awareness XP by it, and 2+ right = a tip on game day's call card
    W.slots.push(grade > 0 ? 'film:' + pcrFilmMedal(grade) : 'film'); pcrXp(P.film * (pcrBuyOn('film') ? 2 : 1) * Math.max(1, grade) / 3); W.film = grade >= 2 ? pcrFilmOpp() : null;
  }
  else if (kind === 'rest') {   // REST = condition back (the coach notices: a little trust)
    W.slots.push('rest:' + grade); pcrFirst('rest');
    me.cond = Math.min(100, (me.cond ?? 100) + P.rest);
    pcrTrust(-P.restTrust);
  }
  autosaveSoon();
}
const pcrFilmOpp = () => { const g = gameOf(season.week); return g ? (g.h === season.team ? g.a : g.h) : null; };
function pcrPartner() {   // your REPS man: QB = your first receiver, WR = your starting QB
  const c = (pcrPos().arch[pcr.arch] || {}).chem || pcrPos().chem, R = ROSTER[season.team] || [], me = pcrMe();   // (arch.chem: a corner's partner is a safety, a safety's a corner)
  return R.find(q => q !== me && q.group === c && !isOut(q)) || null;
}
function pcrDrillPick(L, k) {   // one drill of a row's list, never the one played last time from it (pcr[k]) unless it is the only one; one roll, outside the search
  const C = L.length > 1 ? L.filter(id => id !== pcr[k]) : L, id = C.length > 1 ? C[Math.floor(Math.random() * C.length)] : C[0]; pcr[k] = id;
  return PRAC_DRILLS.find(x => x.id === id);
}
function pcrDrill(kind) {   // PLAY a drill of your position: REPS = row.reps (a few players, graded for chemistry), DRILL = row.drills (the team); the practice drill runner, isolated (pracLive), graded by its own score
  pcr.drillKind = kind || 'drill'; pcrFirst(kind === 'reps' ? 'reps' : 'drill');
  if (kind === 'reps') { const d = pcrDrillPick(pcrPos().reps, 'repsLast'); pcr.drillId = null; pracDrillBegin('off', 'quick', [d], null, true, () => { PDR.reps = true; }); return; }
  const d = pcrDrillPick(pcrPos().drills, 'drillLast');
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
  const me = pcrMe(), R = (ROSTER[season.team] || []).filter(q => q !== me && q.group === (pcrMain('THROW') ? 'WR' : me.group) && !isOut(q));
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
  const hp0 = hoverPt, still = pcrTeamMenu && !pcrPop; if (still) hoverPt = null;   // (TEAM's drop up is open: the buttons behind it hold still)
  try {
  ctx.textBaseline = 'middle';
  if (pcr.news && pcr.news.length) { ctx.fillStyle = RES.gold; uiText(pcr.news[pcr.news.length - 1], W / 2, 80, 700, 18, 16, 1); }
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  homeYearBox();
  pcrCard(C.x, C.y, C.w, C.h, 'bar'); pcrStripDraw();
  const stage = pcrHomeStage();
  if (!stage) { drawLogo(season.team, Rr.x + Rr.w / 2, Rr.y + 190, 250); ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(`YOU SIGNED WITH THE ${pcrNick(season.team)}`, Rr.x + Rr.w / 2, Rr.y + 390, Rr.w - 30, 34, 26, 1); }
  else {
  resPanel(Rr.x, Rr.y, Rr.w, Rr.h, [], RES.bright);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(`${teamFull(season.team)}   ${T.w}-${T.l}${T.t ? '-' + T.t : ''}`, 700, 118, 480, 30, 24, 1);
  const g = !season.offseason && season.week <= SEASON_WEEKS ? gameOf(season.week) : null;
  ctx.fillStyle = RES.dim; if (season.offseason) pcrOffStrip(); else uiText(season.week > SEASON_WEEKS ? 'PLAYOFFS' : g ? `WEEK ${season.week}  ${g.h === season.team ? 'vs' : 'at'} ${teamFull(g.h === season.team ? g.a : g.h)}` : `WEEK ${season.week}  BYE`, 700, 150, 520, 26, 20, 1);
  const bar = (y, label, v, col) => { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiWrap(label, 700, y, 194, 32, 17, 2); pencilBar(900, y - 9, 320, 18, v, col, 16, 5); };   // (nothing is drawn over a bar)
  if (me) { const st = startersOf(season.team).has(me), a = pcrAhead();
    bar(186, (st ? 'STARTER' : 'DEPTH BATTLE') + (a ? ` vs ${a.short}` : ''), ((pcr.dep || 0) + 1) / 2, st ? 'green' : 'yellow'); }
  bar(218, 'COACH TRUST', pcr.trust / 100, pcr.trust >= 50 ? 'green' : pcr.trust >= 30 ? 'yellow' : 'red');
  pcrTrustTicks(900, 209, 320);
  if (season.offseason) pcrCampDraw(); else {
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('THIS WEEK', 700, 256, 300, 22, 17, 1);
  pcrGpaDraw();
  const open = Wk.slots.length < PCR.week.slots && !season.offseason;
  for (let i = 0; i < PCR.week.slots; i++) { const b = pcrSlotR(i), sl = Wk.slots[i];
    if (!sl && open) { menuBtn(b, '+', RES.bright, 30); continue; }   // (an empty slot: the + opens the practice card)
    ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash(sl ? [] : [6, 5]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
    if (sl) { const [k, gr] = sl.split(':'), md = PCR_MEDAL_OF[gr]; ctx.fillStyle = gr === 'gold' ? '#d9a21b' : gr === 'silver' ? '#8d99a6' : gr === 'bronze' ? '#a8683a' : RES.line; ctx.textAlign = 'center'; uiText(md ? gr.toUpperCase() : gr ? `${k.toUpperCase()} ${gr.toUpperCase()}` : k.toUpperCase(), b.x + b.w / 2 - (md ? 14 : 0), b.y + b.h / 2, b.w - (md ? 34 : 10), b.h - 8, 18, 1);
      if (md && !PCR_MDL.q.some(e => e.i === i)) pcrMedalAt(md, b.x + b.w - 26, b.y + b.h / 2, PCR.medal.small); } }   // (the medal it earned sits over the word, once its show has played)
  if (me && me.inj && me.inj.weeks > 0) { ctx.fillStyle = IN_GAME_PAPER.red; ctx.textAlign = 'left'; uiText(`OUT ${me.inj.weeks} WK`, 700, 350, 110, 24, 17, 1); ['rush', 'normal', 'careful'].forEach((k, i) => menuBtn(U.rehab(i), k.toUpperCase(), (pcr.rehab || 'normal') === k ? SEL : RES.bright, 16)); }
  else if (Wk.film && NFL[Wk.film]) { const t = tendOf(Wk.film); ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(`FILM: ${NFL[Wk.film].nick.toUpperCase()} ${t.blitz > 1.1 ? 'BLITZ A LOT' : 'SIT BACK'}, ${t.press ? 'PRESS' : 'PLAY OFF'}`, 700, 348, 520, 24, 17, 1); }
  else if (pcrPtLive()) pcrPtRow(700, 348);   // (spans 331 .. 366: clear of the slots above and the equipment room below)
  }
  if (pcrHatchOpen()) pcrHatchDraw();
  if (pcr.rival) { const R = pcr.rival, g = gameOf(season.week); ctx.fillStyle = g && (g.h === R.team || g.a === R.team) ? IN_GAME_PAPER.red : RES.dim; ctx.textAlign = 'left'; uiText(`RIVAL ${R.short} (${R.team})  ${R.w}-${R.g - R.w}${g && (g.h === R.team || g.a === R.team) ? '  THIS WEEK' : ''}`, 700, U.rival, 520, 20, 15, 1); }
  menuBtn(U.q, '?', RES.bright, 22);   // (the panel's tour: TOUR_STEPS.pcrPanel)
  }
  PCR_LINKS.forEach((t, i) => menuBtn(U.links(i), t, i === 2 && pcrTeamMenu ? SEL : RES.bright, 18, i === 2 ? pcrTeamArrow : undefined));
  if (me && me.upg > 0) { const b = U.links(3); upgArrow(b.x + b.w - 38, b.y + 3); }
  postHomeBtn(HOME_POST);
  menuBtn(HOME_BTNS[0], '', '#8b8e90', HOME_FS, gearIcon);   // (settings: the franchise home's gear, left of THE POST)
  menuBtn(HOME_BACK, '', RES.bright, 22, backArrow);
  { const busy = pcrTodo().length > 0 && !season.offseason; menuBtn(MENU_NEXT, parkedFor() ? 'RESUME' : 'CONTINUE', busy ? MENU_LOCK_GREY : IN_GAME_PAPER.go, 24, undefined, !busy); }   // (greyed while the week has business left: a press lists it)
  pcrMedalDraw();
  } finally { if (still) hoverPt = hp0; }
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
  if (pcrPop.k === 'bat') { pcrBatDraw(); return; }   // (the battle's own full card)
  const P = pcrPopRect(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  popCardFrame(P);   // (the franchise popup's pinned torn card)
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const T = pcrPopText(); uiText(T[0], W / 2, P.y + 50, P.w - 40, 40, 32, 1); ctx.fillStyle = RES.dim;
  if (pcrPop.k === 'ms') { const top = P.y + 82, bot = P.y + P.h - 92; uiWrap(T[1], W / 2, (top + bot) / 2, P.w - 40, bot - top, 20, 6); }   // (milestones won / lost: as many as came, wrapped and shrunk to the room above OK)
  else if (pcrPop.k === 'todo') { for (let i = 0; i < pcrPop.L.length; i++) uiText(pcrPop.L[i][0], W / 2, P.y + 100 + i * 30, P.w - 40, 28, 20, 1); }   // (one blocker a line)
  else uiText(T[1], W / 2, P.y + 104, P.w - 40, 30, 20, 1);
  if (pcrPop.k === 'move') { drawLogo(pcrPop.team, P.x + 64, P.y + 110, 72); ctx.fillStyle = RES.line; uiText(pcrPop.got ? `The ${pcrNick(pcrPop.old)} got ${pcrPop.got}` : pcrPop.how === 'rel' ? 'Released.' : `Your ${pcrNick(pcrPop.old)} deal ran out`, W / 2, P.y + 142, P.w - 240, 26, 20, 1); }   // (the new team's logo; what the old team got)
  if ((pcrPop.k === 'demand' || pcrPop.k === 'td' || pcrPop.k === 'req') && pcr) { pcrLevDraw(P, pcrPop.k === 'req' ? pcr.req : pcr.td);
    PCR_TD_Q.x = P.x + P.w - 62; PCR_TD_Q.y = P.y + 16; drawHelpIcon(PCR_TD_Q); }   // (his leverage as a pencil bar; ? = one line)
  if (pcrPopOff()) pcrOffDraw(pcrPop);
  if (pcrPopCards()) { const M = pcrPopMen(); for (let i = 0; i < 2; i++) if (M[i]) { const b = pcrPopCard(i); rosterCard(M[i], b, season.team, null); pcrPosStatsDraw(M[i], b); pcrPopBars(M[i], b, PCR_POS_ST_H); } }   // (WHO STARTS?: the cards are the buttons)
  const L = pcrPopCards() && pcrPop.k === 'ss' ? [] : pcrPopLabels(); for (let i = 0; i < L.length; i++) { const lock = (pcrPop.k === 'todo' && (L[i] === 'DRILL' || L[i] === 'REPS') && pcrHurt()) || (pcrPop.k === 'prac' && pcrHurt() && (i === 1 || (i === 0 && pcrWk().rehab))) || pcrReqLock(i); const pb = pcrPopBtn(i, L.length); pb.mat = L[i] === 'REST' ? PCR_BED_MAT : undefined; menuBtn(pb, L[i], lock ? MENU_LOCK_GREY : pcrOffSel(pcrPop, i) ? SEL : i === 0 && (pcrPop.k === 'drill' || pcrPop.k === 'reps') ? IN_GAME_PAPER.go : RES.bright, L.length > 2 && !(pcrPop.k === 'todo' && i >= L.length - (pcrTodoAuto(pcrPop) ? 2 : 1)) ? 16 : 22, null, !lock);
    if (L[i] === 'SIM' && (pcrPop.k === 'drill' || pcrPop.k === 'reps')) pcrMedalAt('bronze', pb.x + pb.w - 26, pb.y + pb.h / 2, PCR.medal.small); }   // (SIM earns a bronze: the medal on the button, no word)
}
function pcrPopClick(p) {   // a press while the card is up (true = it took the press)
  if (!pcrPop) return false;
  if (pcrPop.k === 'bat') return pcrBatClick(p);
  if ((pcrPop.k === 'demand' || pcrPop.k === 'td' || pcrPop.k === 'req') && inBtn(p, PCR_TD_Q)) { offPopShow(pcrPop.k === 'req' ? { title: 'REQUEST A PLAYER', lines: ['Trust picks the ask. Pull gets the yes.'] } : { title: 'TRADE DEMAND', lines: ['More pull, better odds. Bluffing backfires.'] }); return true; }   // (the popup's ?)
  const Pp = pcrPop, n = pcrPopLabels().length; let i = -1; for (let j = 0; j < n; j++) if (inBtn(p, pcrPopBtn(j, n))) i = j; if (i < 0) return true;
  if (pcrReqLock(i)) { pcrSnd('locked'); return true; }   // (a greyed ask: the card stays)
  pcrPop = null; const a = i === 0, n0 = pcrWk().slots.length, c0 = pcr.coins;
  if (Pp.k === 'drill') { if (a) pcrDrill(); else pcrSlot('drill', 'bronze'); }
  else if (Pp.k === 'reps') { if (a) pcrDrill('reps'); else if (i === 1) pcrSlot('reps', 'bronze'); else { pcrRepsNext(); pcrPop = Pp; } }   // (QB: the QB the REPS go to)
  else if (Pp.k === 'prac') { if (i < 4) pcrPracPick(i); }   // (BACK: the card just closes)
  else if (Pp.k === 'buy') { if (a) pcrBuy(Pp.r, Pp.b); }
  else if (Pp.k === 'rehab') { if (a) pcbStart('rehab', 'pcrhome'); else pcrRehabRep(0.5, true); }
  else if (Pp.k === 'out') pcrOutPick(i);
  else if (Pp.k === 'ss') pcrSsPick(a ? Pp.a : Pp.b, a ? Pp.b : Pp.a);
  else if (Pp.k === 'drift') { if (a) pcrDrift(Pp.arch); }
  else if (Pp.k === 'req') pcrReqClick(Pp, i);
  else if (Pp.k === 'todo') { const B = pcrTodoBtns(Pp), t = B[i]; if (i === B.length && pcrTodoAuto(Pp)) { pcrAutoWeek(); const L = pcrTodo(); if (L.length) pcrPop = { k: 'todo', L }; }   // (AUTO: other business stays listed)
    else if (t) { if ((t[1] === 'drill' || t[1] === 'reps') && pcrHurt()) { pcrPop = Pp; pcrSnd('locked'); return true; } if (t[1] === 'film') { pcrFilmOpen(); return true; } if (t[1] === 'bat') { pcrBatOpen(); return true; } if (t[1] === 'rest') pcrSlot('rest', 'cond'); else pcrPop = { k: t[1] }; } }   // (BEFORE YOU CONTINUE: a button opens that thing, REST is done at once, OK closes)
  else if (Pp.k === 'demand') { if (i < 4) { pcrPop = Pp; pcrDestPick(k => { pcrPop = null; pcrDemandAsk(PCR_TD_R[i], k); }); } }   // (the card stays under the picker: CANCEL comes back to it)
  else if (Pp.k === 'pos') { const j = pcr.pos === 'RB' && i > 0 ? i + 1 : i; if (j === 0) { Pp.s = (Pp.s + 1) % pcrSpots().length; pcrPop = Pp; } else if (j === 1) { Pp.d = (Pp.d + 1) % PCR_WANT.sides.length; pcrPop = Pp; } else if (j === 2) pcrWantSet(Pp); }   // (the first two buttons cycle; RB has no side button)
  else if (Pp.k === 'td') pcrTdClick(i);
  else if (Pp.k === 'retire') { if (a) pcrRetire(); }
  else if (Pp.k === 'off' || Pp.k === 'offFa' || Pp.k === 'offRel') pcrOffClick(Pp, i);
  else if (Pp.k === 'fa') { if (i < Pp.offers.length) pcrFaPick(Pp.offers[i], Pp.take); else if (pcrFaMore(Pp)[i - Pp.offers.length] === 'RETIRE') pcrPop = { k: 'retire' }; else pcrOffCard(2); }
  if (Pp.k === 'move' && results.screen === 'pcrhome') pcrHomeCards();   // (the cards that waited behind it)
  pcrPopSnd(n0, c0); pcrMoveCard();
  return true;
}
const PCR_MOVE_WHY = { cpu: 'Traded at the deadline', demand: 'Trade demand granted', rel: 'Released, then signed here', fa: 'Signed in free agency' };
function pcrMoveCard() { if (pcrPop || !pcr || !pcr.moved) return; pcrPop = Object.assign({ k: 'move' }, pcr.moved); pcr.moved = null; autosaveSoon(); }   // (a move waits in pcr.moved until no other card is up)
function pcrHomeClick(p) {
  const U = PCR.homeUi, me = pcrMe();
  if (pcr.retired) { if (inBtn(p, BACK_BTN)) { results.screen = 'start'; saveSoon(); } else if (inBtn(p, MENU_NEXT)) results.screen = 'pcrhof'; return; }
  if (statsView && statsView.from === 'pcr') { statsClick(p); return; }
  if (PCB && PCB.id === 'rehab') { if (PCB.fin && inBtn(p, MENU_NEXT)) { const q = PCB.q; PCB = null; pcrRehabRep(q, false); } return; }   // (the REHAB rep is up)
  if (pcrPopClick(p)) return;
  { const E = PCR_MDL.q[0]; if (E && E.ph === 0 && E.t0 != null) { E.ph = 1; E.t0 = null; return; } }   // (a press skips the big medal show: it lands on its slot)
  const stage = pcrHomeStage();
  if (stage && inBtn(p, U.q)) { tourStart(season.offseason ? 'pcrOff' : 'pcrPanel', true); return; }
  if (pcrTeamMenu) { pcrTeamMenu = false; if (inBtn(p, U.team(0))) pcrTeamOpen(); else if (inBtn(p, U.team(1))) pcrFoOpen(); return; }   // (the drop up takes the click; anywhere else just closes it)
  if (inBtn(p, HOME_BACK)) { homeLeave = true; return; }   // (the franchise's ARE YOU SURE box: LEAVE saves, 14)
  if (inBtn(p, HOME_BTNS[0])) { settingsOpen = true; return; }
  if (homeYearClick(p)) return;
  if (season.offseason && pcrOffStripClick(p)) return;
  if (inBtn(p, MENU_NEXT)) { const L = pcrTodo(); if (L.length && !season.offseason) { pcrSnd('folder'); pcrPop = { k: 'todo', L }; return; } pcrWeek(); return; }
  if (inBtn(p, HOME_POST)) { if (postOn()) postOpen(); return; }
  if (stage && pcrWk().slots.length < PCR.week.slots && !season.offseason) for (let i = 0; i < PCR.week.slots; i++) if (!pcrWk().slots[i] && inBtn(p, pcrSlotR(i))) { pcrSnd('folder'); pcrPop = { k: 'prac' }; return; }
  if (stage && pcrHatchOpen() && pcrHatchClick(p)) return;
  if (season.offseason) for (let i = 0; i < PCR_CAMP.length; i++) if (inBtn(p, U.camp(i))) { pcrCampDo(i); return; }
  if (stage && me && me.inj && me.inj.weeks > 0) for (let i = 0; i < 3; i++) if (inBtn(p, U.rehab(i))) { pcrRehab(['rush', 'normal', 'careful'][i]); return; }
  for (let i = 0; i < PCR_LINKS.length; i++) if (inBtn(p, U.links(i))) {
    if (i === 0) { if (po && !season.offseason) results.screen = 'playoffs'; else lgvOpen(); } else if (i === 1) { if (me) statsOpen(me, season.team, 'pcr'); } else if (i === 2) pcrTeamMenu = true; else if (i === 3) pcrUpgOpen(0);
    return;
  }
}
function pcrSeasonMarks() {   // (the home after a game / in the offseason: a title, an MVP, undrafted to starter)
  const me = pcrMe(), yr = LEAGUE.year; if (!me) return;
  if (season.offseason && season.pb && season.pb.win === season.team && pcr.bowlYr !== yr) { pcr.bowlYr = yr; pcr.bowls = (pcr.bowls || 0) + 1; pcrAch('carBowl'); }
  if (season.offseason && season.awards && pcr.mvpYr !== yr && season.awards.some(a => a.id === 'MVP' && a.name === me.name)) { pcr.mvpYr = yr; pcr.mvps = (pcr.mvps || 0) + 1; pcrAch('carMvp'); pcrInk(Object.keys(pcrPos().arch[pcr.arch].w)[0], 'MVP'); }
  if (pcr.draft && pcr.draft.undrafted && startersOf(season.team).has(me)) pcrAch('carUdfa');
  if (pcr.rec === 'walk' && startersOf(season.team).has(me) && achDiffStep() === 3 && (achDiffLo() === 3 || !(LEAGUE.achDY && LEAGUE.achDY.y === yr))) pcrAch('cdWalkOn');
  if (season.offseason && season.awards && season.awards.length && pcr.awYr !== yr) { pcr.awYr = yr; pcrStickAwards(me, yr); if (season.awards.some(a => a.name === me.name)) pcrFirst('award'); }
}
function pcrStarts(me) {   // you play this game: among the first healthy men of your group (a backup takes over when the man ahead is hurt)
  if (!me || isOut(me)) return false;
  const R = ROSTER[season.team] || [], n = (STARTERS[me.group] || 1) + (pcrMain('ROUTE') ? 1 : 0); let k = 0;
  for (let i = 0; i < R.length && k < n; i++) { if (R[i].group !== me.group || isOut(R[i])) continue; if (R[i] === me) return true; k++; }
  return false;
}
function pcrTodo() {   // what this week still needs before CONTINUE moves on: [line, the popup that answers it] (only the real blockers)
  const L = []; if (!pcr || pcr.retired || !season) return L;
  const W = pcr.wk && pcr.wk.key === `${LEAGUE.year}:${season.week}` ? pcr.wk : null;
  if (W && W.bat && !W.bat.done && !season.offseason) L.push(['Your position battle', 'bat']);
  { const O = pcrOffLive(), t = O ? pcrOffNeed(O, O.step) : ''; if (t) L.push([t, 'off']); }   // (the offseason chain: what its step still needs; CONTINUE opens that card)
  if (!season.offseason && !parkedFor() && pcrHomeStage()) { const n = PCR.week.slots - pcrWk().slots.length, me = pcrMe(), hurt = me && me.inj && me.inj.weeks > 0;
    if (n > 0) L.push([`Practice: ${n} left`, hurt ? 'rest' : 'drill']);
    if (hurt && !pcrWk().outC) L.push(['WHILE YOU ARE OUT', 'out']); }   // (every practice slot of the week is used before the game: its line adds the practice buttons, a hurt man's too)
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
  const title = `${NFL[team].city.toUpperCase()} FRONT OFFICE`; uiTitle(title, W / 2, 44, 40);
  const tw = ctx.measureText(title).width / 2; drawLogo(team, W / 2 - tw - 40, 44, 50); drawLogo(team, W / 2 + tw + 40, 44, 50);
  drawFoDrawer(false);
  const hc = { name: s.hc.name, face: s.hc.face, hc: true, stars: (cpuHc(team) || s.hc).stars || 0 }   /* (his team's own head coach: the franchise's hcStars is the account's coach) */, fav = ocFavForm(team);
  const L = [[s.hc.interim ? 'INTERIM COACH' : 'YOUR HEAD COACH', `COACH TRUST ${Math.round(pcr.trust)}%`, `GRADES: ${pcrCoachStyle(team).n}`, `PREFERS TO ${t[0] === 'P' ? 'PASS' : 'RUN'}`, `GOES FOR IT ON 4TH: ${word[t[1]] || 'SOMETIMES'}`],
    [st[1].trait ? traitName(st[1]).toUpperCase() : 'OFFENSE', ...st[1].lines, `GO-TO: ${ocCalls(team, fav).slice(0, 2).map(c => c.n).join(', ')}`],
    [st[2].trait ? traitName(st[2]).toUpperCase() : 'DEFENSE', ...st[2].lines]];
  [hc, st[1], st[2]].forEach((c, i) => { const b = STAFF_CARDS[i]; ctx.fillStyle = FOLDER.manila; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1.2; ctx.strokeRect(b.x, b.y, b.w, b.h); drawStaffCard(b, c, team, L[i]); });
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  { const off = season.offseason, ok = s => !off || pcrFoOff(s) >= 0;   // (his trade business: the cards open over this page; in the offseason the REQUESTS and STAY OR GO steps)
    menuBtn(PCR_FO_BTN.req, 'REQUEST A PLAYER', ok(3) ? RES.bright : MENU_LOCK_GREY, 20, null, ok(3)); menuBtn(PCR_FO_BTN.td, pcr.td ? 'TRADE TALK' : 'DEMAND TRADE', ok(4) ? '#e8c9c4' : MENU_LOCK_GREY, 20, null, ok(4));
    if (pcrSpots()) menuBtn(PCR_FO_BTN.pos, 'DEMAND A\nPOSITION', RES.bright, 20); }
  pcrPopDraw();
}
const pcrFoOff = s => { const O = pcrOffLive(); return O && O.step === s && !O.done[s] ? s : -1; };   // (the offseason: a FRONT OFFICE row opens its step's card while that step is on)
const PCR_FO_BTN = { req: { x: 760, y: 625, w: 230, h: 80 }, td: { x: 1010, y: 625, w: 230, h: 80 }, pos: { x: 510, y: 625, w: 230, h: 80 } };
// DEMAND A POSITION: where he lines up (pcr.want = { spot, side }; none = the coach's call). spots = [key, label] by position (QB none); side = LEFT / RIGHT (top / bottom of the screen) / EITHER, DB and WR only
const PCR_WANT = { spots: { DB: [['CB', 'CORNER'], ['S', 'SAFETY']], WR: [['OUT', 'OUTSIDE'], ['SLOT', 'SLOT']], RB: [['TB', 'RUNNING BACK'], ['FB', 'FULLBACK']] }, sides: [['', 'EITHER'], ['L', 'LEFT'], ['R', 'RIGHT']] };
const pcrSpots = () => pcr && PCR_WANT.spots[pcr.pos] || null;
const pcrWantBest = () => pcr.pos === 'DB' ? pcrG(pcr) : pcr.pos === 'WR' ? (pcr.arch === 'slot' ? 'SLOT' : 'OUT') : 'TB';   // (the spot his archetype is built for)
const pcrWant = () => pcr && pcr.want || null;
const pcrGroupLabel = p => (pcr && pcr.pos === 'DB' && pcr.want && p && p === pcrMe() && pcr.want.spot) || p.group;   // (the roster's position label: the spot he demanded; his group stays what ratings and saves use)
function pcrWantSet(P) {   // ASK COACH: the card's spot and side become his, always granted; a change costs PCR.cost.pos credits (the same ask again is free)
  const S = pcrSpots()[P.s][0], sd = pcr.pos === 'RB' ? '' : PCR_WANT.sides[P.d][0], was = pcrWant();
  if (was && was.spot === S && was.side === sd) { showTopCallout('COACH NOTES IT'); return; }
  if (pcr.coins < PCR.cost.pos) { pcrSnd('locked'); return; }
  pcr.coins -= PCR.cost.pos; pcrSnd('coin'); pcr.want = { spot: S, side: sd }; showTopCallout('COACH AGREES'); autosaveSoon();
}
function pcrFoClick(p) {
  if (pcrPopClick(p)) return;
  if (inBtn(p, BACK_BTN)) { results.screen = 'pcrhome'; return; }
  if (season.offseason) { const s = inBtn(p, PCR_FO_BTN.req) ? 3 : inBtn(p, PCR_FO_BTN.td) ? 4 : 0; if (s) { if (pcrFoOff(s) >= 0) { pcrSnd('folder'); pcrOffCard(s); } else pcrSnd('locked'); } return; }
  if (inBtn(p, PCR_FO_BTN.pos) && pcrSpots()) { pcrSnd('folder'); const w = pcrWant(), S = pcrSpots(); pcrPop = { k: 'pos', s: Math.max(0, S.findIndex(x => w ? x[0] === w.spot : x[0] === pcrWantBest())), d: Math.max(0, PCR_WANT.sides.findIndex(x => w && x[0] === w.side)) }; }
  else if (inBtn(p, PCR_FO_BTN.req)) { pcrSnd('folder'); pcrPop = { k: 'req', step: 0 }; }
  else if (inBtn(p, PCR_FO_BTN.td)) { pcrSnd('folder'); pcrPop = { k: pcr.td ? 'td' : 'demand' }; }
}
function pcrTeamOpen() { rosterView.team = season.team; rosterView.ro = true; rosterView.sel = null; rosterView.page = 0; rosterView.pos = null; rosterView.side = 'off'; rosterReturn = 'pcrhome'; results.screen = 'roster'; }   // (TEAM: the franchise roster of his team, view only)
function pcrHomeIn() { results.screen = 'pcrhome'; pcrBackCheck(); pcrSeasonMarks(); if (season.week > SEASON_WEEKS && !season.offseason) pcrSeasonEnd(); if (!season.offseason && season.week <= 1) pcrSeasonStart(); pcrSeatNote(); pcrMoveCard(); if (!pcrPop && !season.offseason && pcrHomeStage()) pcrBatRoll(); if (!pcrPop && pcrBatOpen()) return; pcrHomeCards(); }   // (back home after a game / a load: an open battle first, then this week's question)
function pcrHomeCards() { pcrMoveCard(); if (!pcrPop && pcr.msQ && pcr.msQ.length) { pcrPop = { k: 'ms', L: pcr.msQ.map(n => n.toUpperCase()) }; pcr.msQ = []; } if (!pcrPop && pcr.msLost && pcr.msLost.length) { pcrPop = { k: 'ms', h: 'COACH TOOK IT BACK', L: pcr.msLost.map(n => 'LOST: ' + n.toUpperCase()) }; pcr.msLost = []; } if (!pcrPop && pcr.msQ2 && pcr.msQ2.length) { pcrPop = { k: 'ms', h: 'QB TRUST', L: pcr.msQ2.map(n => n.toUpperCase()) }; pcr.msQ2 = []; } if (!pcrPop && !pcr.pullSeen && !season.offseason && pcrLev(null) >= PCR.off.lev.strong) { pcr.pullSeen = 1; pcrPop = { k: 'pull' }; }   /* (trust unlocks from the game: one card) */ if (!pcrPop) pcrXfOffer(); if (!pcrPop) pcrSsAsk(); if (!pcrPop && pcrHurt() && !season.offseason && !pcrWk().outC) pcrPop = { k: 'out' }; }   // (the cards that wait behind a battle)
function pcrPoNext() {   // CONTINUE in the playoffs (the Career keeps its home: the bracket is only a view): the round's other games are simmed, then his game starts; once his team is out the rest are simmed and the season ends
  if (!po) poStart();
  po.anim = null; po.auto = false;
  let g = poPending()[0];
  while (!po.over && g && !poHas(g, season.team)) { poSimGame(g); poAfter(); g = poPending()[0]; }
  autosaveSoon();
  if (po.over) { const champ = po.champ; seasonEnds(); pcrHomeIn(); if (!pcrPop) pcrPop = { k: 'reqRes', t: champ === season.team ? ['PAPER BOWL CHAMPIONS!', 'You won it all'] : [`THE ${pcrNick(champ)} WIN IT ALL`, 'Your shot comes next year'] }; return; }
  poPlay(g);
  if (parkedFor(g)) { resumeGame(); return; }   // (the game he left in this round)
  pcrGameGo();
}
function pcrGameNew() {   // this game's state (a week's game or a playoff game): made at its start, dropped when it is done (pcrGameDone / poGameDone), so nothing after it reads it
  pcr.g = { call: null, to: 0, bench: pcr.benchNext ? 1 : 0, benched: false, out: false, tally: null, watch: false, fresh: true, cont: false, gr: null, t0: pcr.trust, pt0: pcrPtHome(), snapMax: pcr.back === `${LEAGUE.year}:${season.week}` ? PCR.off.inj.snaps : 0, snapN: 0 }; PCR_RES = null; pcr.benchNext = 0;   // (benchNext = a bluff that backfired: he sits a series)   // (gr = the game's grade, blank until the first mark; t0 = trust at kickoff)
  PCR_SAY = null; PCR_BUY_NOTE = [];
}
function pcrWeek() {   // CONTINUE: the offseason chain, the playoffs, a bye week, or this week's game
  if (season.offseason) { pcrOffNext(); return; }
  if (pcrBatGate()) return;   // (an open battle: its card first)
  if (season.week > SEASON_WEEKS) { pcrPoNext(); return; }
  if (isByeNow()) { seasonByeStep(); return; }
  if (parkedFor()) { resumeGame(); return; }   // (the game you left: pcr.g came back with it)
  seasonMatch(); simMode = 'none'; gameDiscard();
  pcrGameNew(); pcrGameGo();
}
function pcrGameGo() {   // his game starts (pcr.g is made): played or simmed
  const me = pcrMe();
  if (pcrHoldOut()) { pcr.g.out = true; startSimGame(); }   // (holding out: the game goes on without him)
  else if (pcrStarts(me)) { pcrAch('carStart'); reset(); } else if ((pcrMain('ROUTE') || pcrMain('CARRY')) && me && !isOut(me)) reset(); else startSimGame();   // (the starter plays; a healthy backup receiver dresses: every snap he is not in is simmed, pcrSimPlay; a backup QB or a hurt man: the game is simmed)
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
  pcrFirst('buy');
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
const pcrSlotR = i => pcrHatchOpen() ? PCR.homeUi.slot(i) : PCR.homeUi.slotBig(i);   // (this week's slot rect)
const pcrHatchOpen = () => { if (!pcr || pcr.col) return true; if (pcr.yr0 === LEAGUE.year && season.week <= 1 && !season.offseason && !pcrAcctTaught()) return false; pcrFirst('equip'); return true; };   // (a first Career's first week: no EQUIPMENT ROOM yet; week 2 opens it with its note)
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
    ctx.fillStyle = RES.dim; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; uiText(t, R.x + R.w - 6, R.y + (TOUCH ? 12 : 9), 90, TOUCH ? 22 : 12, TOUCH ? 14 : 11, 1); }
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
  setTimeout(() => { sndRec('stamp', kind === 'gold' ? 1 : kind === 'silver' ? 0.85 : 0.7, { fade: 80, tag: 'md' }); if (kind === 'gold') sndRec('scratch', 0.5, { fade: 60 }); }, ms);
}
function pcrMedalDraw() {   // (pcrHomeDraw, after everything but popups) the queue's head: big over the home, then small onto its slot
  const Q = PCR_MDL.q, E = Q[0]; if (!E) return;
  const M = PCR.medal, now = uiNow(), big = E.ph === 0, S = M.s * (big ? 1 : 0.8);
  if (E.t0 == null) { E.t0 = now; if (big) pcrMedalSnd(E.kind, S * M.drop * 1000); }   // (the stamp once a medal: the big landing, not again on its slot)
  const u = (now - E.t0) / 1000 / S; menuMoving = true;
  const b = pcrSlotR(E.i), x = big ? W / 2 : b.x + b.w - 26, y = big ? H / 2 - 20 : b.y + b.h / 2, r = big ? M.big : M.small;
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
const pcrToLocked = () => pcrTutLive() || (pcrLive() && !pcrTier().to);   // (timeouts: refused below the milestone, and in PRACTICE)
// below the timeout milestone the head coach runs his team's timeouts, by the clock only (NFL seconds, scaled by lateS). win = the end-of-half window;
// need = his drive: called when what the runoff leaves is under this; last = under this a timeout is the last play's, so the one he keeps may go;
// keepFg = timeouts he keeps for a late field goal / the last play while more than `last` is left; def = their drive: called while over this is left
const PCR_COACH_TO = { win: 120, need: 40, last: 12, keepFg: 1, def: 6 };
const PCR_CTO = { pid: -1 };
function pcrCoachTO() {   // (06 update, every step) once a play at the whistle: his team trailing or tied late in a half with the clock running; never leading, never on a stopped clock
  if (state !== 'done' || PCR_CTO.pid === runPid || tut || !pcrLive() || !pcrToLocked() || game.over || toLocked() || (rec && rec.replaying)) return;
  PCR_CTO.pid = runPid;
  const C = PCR_COACH_TO, onD = SIDE.ctl.off === 'cpu', tos = game.tos.you, trail = game.pts.opp - game.pts.you;
  const q = game.quarter, left = game.secs - game.runoff;
  if (tos <= 0 || game.runoff <= 0 || left <= 0 || trail < 0) return;
  if (!((q === 2 || q >= 4) && game.secs <= lateS(C.win))) return;
  if (onD ? left <= lateS(C.def) : left >= lateS(C.need) || (tos <= C.keepFg && left > lateS(C.last))) return;
  const n = tos; callTimeout(false, false, true);
  if (game.tos.you < n) pcrSay('to');
}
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
    pcrGrMark(ok ? 'decOk' : 'decBad'); pcrTrust(ok ? PCR.gr.decTrust : -PCR.gr.decTrust); grsPlay();
  }
}
// the coordinator's decisions (the try, 4th down, a late kick) are made the moment the down is set, before anyone lines up (proceed calls it right after reset,
// in the same step): a kick unit he is not on is simmed at once, a go / a two-point try lines the offense up once; the note tells it for PCR.game.sayS
let PCR_SAY = null;
const PCR_DEC_SAY = { two: 'Coach: go for two', xp: 'Coach: kick it', fg: 'Coach: field goal unit', punt: 'Coach: punt', go: 'Coach: go for it', to: 'Coach: timeout', kneel: 'Coach: take a knee', spike: 'Coach: spike it' };
const pcrSay = k => { PCR_SAY = { t: PCR_DEC_SAY[k], at: uiNow(), rows: null }; };
const pcrHcSkill = () => Math.max(0, Math.min(1, (hcStars(MATCH.you) - 1) / 4));   // (your head coach's stars as 0-1: his 4th down and try calls, aiDecideKind / aiGoTwo)
const pcrDecHold = () => pcrLive() && SIDE.ctl.off !== 'cpu' && !tut && !pcrSimGo();
function pcrDecTick(prevAt) {   // (aiDecide in a Career) decide now, say it on the note, play it at once
  ai.snapped = true; fourthPending = false;
  const k = aiDecideKind(); ai.snapped = false;
  if (k == null) return;
  pcrSay(k);
  aiDecide(prevAt === 'set' || patMode === 'choose' ? 'set' : prevAt, k);   // (a kick he is not on: the unit is placed and simmed, never walked on over the offense)
}
function pcrSayDraw() {   // (08 draw, beside the call cards) the coordinator's decision on a sticky note
  const S = PCR_SAY; if (!S || !pcrGameOn() || (rec && rec.replaying)) return;
  if (uiNow() - S.at > (PCR.game.sayS + 0.6) * 1000) { PCR_SAY = null; return; }
  if (!S.rows) { S.rows = PCR_NOTE.say; pcrNoteSet(S.rows, S, [[S.t, 'head']]); }
  menuMoving = true; pcrNoteDraw(S.rows, pcrNoteX(), PCR_STACK.y - PCR_STACK_GAP);   // (above the call card when one shows: NaN = the layout line)
}
function pcrExitMan() { if (!pcrGameOn()) return null; for (let i = 0; i < fgExit.length; i++) if (pcrMineP(fgExit[i])) return fgExit[i]; return null; }   // (his stand-in leaving for a field goal)
const pcrExitOn = () => { const m = pcrExitMan(); return !!m && !!m.fgTo && !pcrSimGo(); };
function pcrTrustTicks(x, y, w) {   // (the home's COACH TRUST bar: a pencil tick at every milestone, green once reached)
  const T = pcrPos().trust;
  for (let i = 1; i < T.length; i++) { const tx = x + w * T[i].t / 100; ctx.strokeStyle = pcr.trust >= T[i].t ? '#2e8b57' : RES.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, y - 4); ctx.lineTo(tx + 1, y + 22); ctx.stroke(); }
}
const pcrCap = (k, v) => pcrOn() && pcr.g && pcrMain('THROW') ? Math.min(v, pcrTier()[k] || 0) : v;   // (audMax / hotMax under a QB's trust tier)
// one gate for every position: pcrLive = a live game of yours (never a menu's league tape, a drill, a sim or the other unit's drive), pcrPlayOn = and his man is on
// the field this play (pcrMineB). Position code tests the row (pcrMain = the row's first job: THROW = the QB's game code, ROUTE = the receiver's) or the play's job (pcrJob)
const pcrLive = () => pcrOn() && !!pcr.g && !results && !LG_SAND && !pracLive() && !simGame && SIDE.userUnit === (pcrSimOff() ? 'def' : 'off');
const pcrPlayOn = () => pcrLive() && !!pcrMineB();
// which side of a Career game is simmed, by his row's side: an offensive player's games sim the other team's drives (and the kicks unless he returns them),
// a defender's sim his own offense (twoP.simO: newGame / resumeGame), a kicker's play the kicks
const pcrSimOff = () => pcrOn() && pcrPos().side === 'def';
const pcrSimDef = () => pcrOn() && !pcrSimOff();
const pcrSimST = () => pcrOn() && pcrPos().side !== 'st';
const pcrMain = j => !!pcr && PCR.pos[pcr.pos].jobs[0] === j;
const pcrQbOn = () => pcrLive() && pcrMain('THROW');
const pcrGameOn = () => pcrOn() && !!pcr.g && !results && !LG_SAND && !pracLive();   // (a Career game of yours is on the field: never a drill, even with a parked game's state kept)
const pcrMineP = p => !!p && pcrGameOn() && p.src === pcrMe();   // this body is your Career player (false outside a Career game)
const PCR_SIM_BTN = { label: 'CONTINUE', w: 240, h: 48 };   // the sim box's one button in a Career (drawSim, click in 14)
const pcrSimGo = () => pcrGameOn() && !!pcr.g.cont;   // (CONTINUE pressed: the box runs at SIM_FAST until your next snap)
const pcrDrillOn = () => !!PDR && PDR.pcr && !!pcr && !results && !LG_SAND;   // (a Career drill: your player is the hero)
const pcrOnField = () => pcrOn() && !results && !LG_SAND && (pcrGameOn() || pcrDrillOn() || pcrTutLive() || !!PCB || !!PCB_RUN || (pracLive() && !!pcrMineR()));   // (a Career player of any kind is on the field: game, drill / camp / practice rep, the combine, a tutorial rep)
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
const pcrBackMine = p => pcrMain('CARRY') && !!p && !!p.src && p.src === pcrMe();   // (a Career back's own body: the QB's RUN pick circle is never drawn under it)
const pcrRunRing = p => !!p && pcrRunCall() && pcrCallReady() && p === pcrRunMan();
function pcrQbSteer(q, dt) {   // (06 update, a run call's ball out of his hands) the QB still steers his own man (carry out the fake, lead, body up a man); no keys = his normal job
  if (!pcrQbOn() || q !== qb || !pcrMine() || state !== 'run' || runner === qb || !pcrRunCall() || !runner || runner.awaiting) return false;   // (the exchange first: his footwork to the mesh / the pitch is the play, the back waits on it)
  const d = defDir(); if (!d) return false;
  steer(q, q.x + d.x * PCR.wr.steerAim * YD, q.y + d.y * PCR.wr.steerAim * YD, effTop(q, QB_SPEED), RUN_ACCEL * accelK(q), dt);
  q.speed = Math.hypot(q.svx, q.svy);
  return true;
}
const PCR_QB_RUN = { floor: 0.32, after: 5, push: 0.7, short: 2, shortK: 0.55, lead: 0.5 };   // a QB Career's coordinator still runs it: once `after` calls are in and runs are under `floor` of them, a pass call turns into a run `push` of the time; togo <= short = a run shortK of the time; a lead in the 4th = lead
function pcrRunNeed(G) {   // (pcrCall) true = the pass the sheet rolled becomes a run: a QB Career never goes a game with a handful of handoffs
  const Q = PCR_QB_RUN, togo = (lineToGain - los) / YL;
  if (tut || patMode !== null || !rb || rb.split || pcrTutPlay()) return false;
  const { hurry, plan } = sheetClock(sheetCtx(), aiFollows());
  if (hurry || (plan && plan.hail) || (down >= 3 && togo >= 5)) return false;
  const cx = sheetCtx(), nR = G.nRun || 0, n = nR + (G.nPass || 0);
  if (togo <= Q.short && Math.random() < Q.shortK) return true;
  if (cx.q >= 4 && cx.trail < 0 && Math.random() < Q.lead) return true;
  return n >= Q.after && nR / n < Q.floor && Math.random() < Q.push;
}
function pcrCall() {   // the coordinator's call for this snap (top trust: none, you call it the franchise way)
  const G = pcr.g;
  if (pcrTier().call) { G.call = { run: false, own: true }; return; }
  if (!tut && patMode === null && aiFollows() && sheetPlan(sheetCtx()).kneel) { G.call = { run: false, kneel: true }; ai.kneel = true; pcrSay('kneel'); snap(false); return; }   // (the clock plays aiPre runs for a computer offense)
  if (!tut && aiSpikeWanted()) { G.call = { run: false, spike: true }; ai.spike = true; pcrSay('spike'); snap(false); return; }
  const run = aiWantsRun() || pcrRunNeed(G);
  if (run) G.nRun = (G.nRun || 0) + 1; else G.nPass = (G.nPass || 0) + 1;
  G.call = { run, form: liveForm, name: !run && ocCall && ocCall.row ? ocCall.row.name : null };   // (a run's name is its scheme: never the pass concept's)
}
function pcrWave() {   // Q on a run call: waved off to a pass (trust tier 'wave')
  if (!pcrQbOn() || state !== 'pre' || !pcrRunCall() || !pcrTier().wave) return false;
  pcr.g.call.run = false; pcr.g.call.waved = true; PCR_ART.t = -1e9; showTopCallout('RUN WAVED OFF');
  return true;
}
function pcrTrust(d, G = pcr.g) {   // G = the game this moves trust in (its marks and its final win / loss): one game never moves it more than PCR.gr.gameCap from kickoff (G.t0), either way
  if (!d) return; const was = pcr.trust, T = pcrPos().trust;
  if (d < 0 && pcr.pos === 'DB' && G && G === pcr.g && pcrGameOn() && (pcrGrHas(G.gr) ? pcrGrNow(G.gr) : pcrGrPct(0, 0)) >= PCR.gr.dbTrustFloor) return;   // (a back's trust only drops while his game grade is under a C)
  pcr.trust = Math.max(0, Math.min(100, pcr.trust + (d < 0 ? d * PCR.rec[pcr.rec].patience * PCR.gr.lossK : d * (pcr.pos === 'DB' ? PCR.gr.dbGainK : PCR.gr.gainK))));
  if (G && G.t0 != null) pcr.trust = d > 0 ? Math.min(pcr.trust, Math.max(was, G.t0 + PCR.gr.gameCap)) : Math.max(pcr.trust, Math.min(was, G.t0 - PCR.gr.gameCap));   // (earned slowly, lost fast: PCR.gr.gainK / lossK) if (pcr.trust >= T[T.length - 1].t) pcrAch('carTrust');
  if (d > 0) { let n = 0; for (let i = 1; i < T.length; i++) if (pcr.trust >= T[i].t) n++; pcrAchT('carPlTrust', n, ACH.car.plTrust); }
  if (pcrGameOn() && pcr.g && was >= PCR.game.benchT && pcr.trust < PCR.game.benchT && !pcr.g.bench) { pcr.g.bench = 1; showTopCallout('COACH SITS YOU A SERIES'); }   // (fell under the bench line in a game)
  for (let i = 1; i < T.length; i++) {   // (a milestone reached / lost: its card waits for the home (pcrHomeIn); one crossed both ways before then tells nothing)
    const n = T[i].n; if (!n) continue;
    if (was < T[i].t && pcr.trust >= T[i].t) { pcrFirst('tier'); const j = pcr.msLost ? pcr.msLost.indexOf(n) : -1; if (j >= 0) pcr.msLost.splice(j, 1); else (pcr.msQ || (pcr.msQ = [])).push(n); }
    else if (was >= T[i].t && pcr.trust < T[i].t) { const j = pcr.msQ ? pcr.msQ.indexOf(n) : -1; if (j >= 0) pcr.msQ.splice(j, 1); else (pcr.msLost || (pcr.msLost = [])).push(n); }
  }
}
function pcrTrustDepth() {   // (the weekly depth step) low trust puts your job up for grabs against a close man behind; high trust earns a shot at a close man ahead. Always told, never a direct swap
  const me = pcrMe(), R = ROSTER[season.team], G = PCR.game; if (!me || !R || isOut(me) || pcrBatGap()) return;
  if (pcr.trust < G.benchT && pcrStarts(me)) { let k = R.indexOf(me) + 1; while (k < R.length && (R[k].group !== me.group || isOut(R[k]))) k++;
    const b = R[k]; if (b && scoreOf(b) >= scoreOf(me) - Math.max(0, G.benchGap - pcrGpaK(PCR.gr.depthK)) && pcrBatAsk('bad', b)) pcrNews('LOW TRUST: YOUR JOB IS UP FOR GRABS'); }
  else if (pcr.trust > G.startT && !pcrStarts(me)) { const a = pcrAhead();
    if (a && scoreOf(a) - scoreOf(me) <= G.benchGap + pcrGpaK(PCR.gr.depthK) && pcrBatAsk('good', a)) pcrNews('TRUST EARNED A SHOT AT THE JOB'); }
}
function pcrTally(on) {   // a finished play you were on the field for: its marks (pcrGrPlay: the grade and trust, read from your PST line), turnovers toward a benching
  const G = pcr.g, me = pcrMe(), L = me && on ? pstRec(me) : null; if (!L) return;
  const T = G.tally || (G.tally = {}), Pp = pcrPos(), K = Pp.tk;
  pcrHandsNote(L, T, me); pcrTouchNote(L); pcrGrPlay(L); grsPlay();
  for (let i = 0; i < K.length; i++) { const k = K[i], n = (L[k] || 0) - (T[k] || 0); if (n > 0) { if (Pp.toKeys.includes(k)) G.to += n; if (pcrMain('COVER')) { if (k === 'ic') { goalEvent('dbPick', n); pcrFirst('dbPick'); } if (k === 'pd') goalEvent('dbPbu', n); if (k === 'tk') goalEvent('dbTkl', n); } if (k === 'rc') { goalEvent('wrRec', n); if (G.d3) { goalEvent('wr3rd', n); G.c3 = (G.c3 || 0) + n; } } if (k === 'pt' || k === 'rt') pcrAch('carTd', pcrTot('pt') + pcrTot('rt')); } T[k] = L[k] || 0; }
  if (G.to >= PCR.game.benchTO) { G.to = 0; G.bench = 1; }
  if (G.snapMax && ++G.snapN >= G.snapMax && !G.out) { G.out = true; G.snapCt = true; showTopCallout('SNAP COUNT: THE BACKUP FINISHES'); }   // (first game back: pulled after his snaps, no trust lost)
}
function pcrKeysToD() {   // the computer just took the ball: keys you are holding stop steering (re-owned to dkeys, never written)
  for (const src of ['kb', 'touch']) { const M = HELD[src]; for (const p in M) { const h = M[p]; if (h.k) { h.d = h.k; delete h.k; } } }
  heldSync();
}
function pcrQbTick(dt) {
  if (pcrColTick()) return;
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
    if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(pcrMine()); }
  }
  if (PCR_TUT.live) pcrTutTick(dt);
  pcrRemTick();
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
  G.on = pcrPlayOn() && (!pcrMain('CARRY') || pcrRbIn() || pcrRbFb());   // (a back: the committee's snap, or the fullback's)
  if (!G.on && patMode === null && !fourthPending) { pcrSimPlay(); return true; }   // (not in this formation's personnel: this snap is simmed)
  return false;
}
// the starters rest in a blowout and he is the next man at his spot
const pcrRestIn = me => !!me && !!game.blowout && game.blowout === MATCH.you && !me.restGame && !isOut(me) && (ROSTER[season.team] || []).find(s => s.group === me.group && !isOut(s) && !s.restGame) === me;
const pcrBlowoutIn = () => pcrOn() && !!pcr.g && !pcr.g.out && !game.over && pcrMain('THROW') && pcrRestIn(pcrMe());   // (startSim: a QB only watching a simmed game)
// sat for a series (turnovers), or not on the field (hurt, the backup in): this drive runs in the sim box, then theirs, then you're back
function pcrBench(out) {
  const G = pcr.g; G.bench = 0; G.benched = true;
  if (out) G.out = true;
  simGame = true;
  startSim(Math.round(los / YL), [G.snapCt ? 'Snap count reached. Easy does it.' : G.out ? 'The backup takes the snaps.' : pcrStarts(pcrMe()) ? 'The coach sits you for a series.' : 'The starter is back in.'], 'BLUE');
}
function pcrSimPlay() {   // one snap you are not on the field for: that play in the sim box, then the next snap is live (simCutBack) and checked again
  simGame = true;
  startSim(los / YL, [], 'BLUE', { down, togo: Math.max(1, (lineToGain - los) / YL), one: true });
}
function pcrSimStart(team) {   // (startSim: their drive = your next one is a new drive; a benched drive is over once theirs starts, unless you are out for the game; a college drive ends: true)
  if (pcrCol && PCR_TUT.live && !PCR_TUT.fin) { pcrTutDead(); return true; }   // (PRACTICE: the ball never changes hands, the rep goes on)
  if (pcrCol && pcrCol.db) { if (team === 'BLUE' && SIDE.off === 'you') { pcrColEnd(); return true; } return false; }   // (a defensive stand: their drive is over once his offense would have the ball)
  if (pcrCol && team === 'RED') { pcrColEnd(); return true; }
  const G = pcrOn() && pcr.g; if (!G) return false;
  if (pcrMain('COVER')) { if (team === 'BLUE' && SIDE.off === 'you') G.fresh = true; return false; }   // (a defensive back: his own offense's drive starts = their next one is a new series; pcrDbSit decides theirs)
  if (team !== 'RED') return false;
  G.fresh = true;
  if (G.benched || (!G.out && !game.simAll && !simFast)) { G.benched = G.benched && !!G.out; simGame = !!G.out; }   // (their drive in the box is never a simmed game while you play: a one-play sim that ended your drive left simGame on, which simmed every drive after it)
}
// the call cards (QB and WR): the coach's sticky note (the field note's look: yellow paper, tape, pencil ink), laid out from its own drawn height so note + keys end
// above the names strip (touch: above the CALL FOR IT / READY buttons). Its rows are rebuilt only when what they say changes (N.sig), never per paint.
const PCR_NOTE = { qb: { sig: '', rows: [], n: 0, slot: 1 }, wr: { sig: '', rows: [], n: 0, slot: 2 }, db: { sig: '', rows: [], n: 0, slot: 3 }, say: { sig: '', rows: [], n: 0, slot: 4 } };   // rows: [text, kind] kind '' | 'head' | 'film' | 'bar' | 'keys'; slot = its NOTE_BOX slot
const PCR_RN = new Map(), PCR_NF = { h: 'bold ' + (COACH_NOTE.font + 4) + 'px monospace', b: 'bold ' + COACH_NOTE.font + 'px monospace', k: 'bold 13px monospace' };   // (the note's fonts: built once)
function pcrRouteName(r) {   // the route's name as the play art / hot route menu calls it: never blank
  if (r && pcrTutLive() && PCR_TUT.rep && PCR_TUT.rep.route) return PCR_TUT.rep.route.toUpperCase();   // (a scripted rep: its own route)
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
// --- player career: note layout
// One layout for the field's sticky notes. Blocked (each + PCR_LAY.m px): every live button of the last paint (UI_BTNS_PREV; a placed note's own NEXT /
// SKIP left out), the key tips box, the names tip, the phone's touch buttons (#tbtns), the other fixed notes (NOTE_BOX), the top bar (viewTop) and the
// safe-area edges. The info notes (call card, route note, DB job note, decision note: pcrNoteDraw) sit on the LOWEST clear spot of the backfield's bottom
// corner, as near the screen's side as the safe area allows (pcrNoteX), stepping up PCR_LAY.step px (none clear = the lowest). Placed notes (pcrNotePlace)
// take the clear backfield spot nearest their target, the field only when no backfield spot is clear and the spot is off every player, route and the ball.
const PCR_LAY = { m: 10, step: 6, edge: 12, side: 16, refresh: 500, fieldStep: 40, fieldCols: 6, fieldPad: 2 };   // fieldStep = px between a placed note's extra rows, fieldCols = the field's columns tried, fieldPad = yd a field note keeps off the play; m = px kept off anything blocked, step = px a note steps up, edge = px off the top / bottom, side = px off the safe area's side, refresh = ms between reads of the touch buttons / safe area
const PCR_LAY_C = { t: -1e9, tb: { x: 0, y: 0, w: 0, h: 0 }, tbOn: false, xL: 0, xR: W };
function pcrLayRead() {   // (cached PCR_LAY.refresh ms: page layout reads) the touch buttons' box and the safe area's sides, in canvas px
  const C = PCR_LAY_C, now = performance.now(); if (now - C.t < PCR_LAY.refresh) return C; C.t = now; C.tbOn = false; C.xL = -PAD; C.xR = W + PAD;
  try {
    const r = canvas.getBoundingClientRect(), I = safeInsets(), a = pointerPos({ clientX: r.left + I.l, clientY: r.top + r.height / 2 }), b = pointerPos({ clientX: r.right - I.r, clientY: r.top + r.height / 2 });
    C.xL = Math.max(-PAD, Math.min(a.x, b.x)); C.xR = Math.min(W + PAD, Math.max(a.x, b.x));
    if (TOUCH && TUI.on && tbtns) { const R = tbtns.getBoundingClientRect(); if (R.width > 0 && R.height > 0) { const p = pointerPos({ clientX: R.left, clientY: R.top }), q = pointerPos({ clientX: R.right, clientY: R.bottom }); C.tb.x = Math.min(p.x, q.x); C.tb.y = Math.min(p.y, q.y); C.tb.w = Math.abs(q.x - p.x); C.tb.h = Math.abs(q.y - p.y); C.tbOn = true; } }
  } catch (e) {}
  return C;
}
function pcrLayBlocked(x, y, w, h, slot) {   // true = a note's box (its buttons included) at x, y sits on, or within PCR_LAY.m of, something blocked; slot = its own NOTE_BOX slot (-1: none)
  const m = PCR_LAY.m, X = x - m, Y = y - m, Wd = w + 2 * m, Hd = h + 2 * m, L = UI_BTNS_PREV, NB = PCR_TUT_BTN;
  for (let i = 0; !paused && i < L.length; i++) { const b = L[i]; if (!b || !b.w || b === NB.next || b === NB.skip) continue; if (ftOv(X, Y, Wd, Hd, b.x, b.y, b.w, b.h)) return true; }
  const F = NOTE_BOX.L; for (let i = 0; i < F.length; i++) { const b = F[i]; if (i !== slot && b.f >= NOTE_BOX.n - 1 && ftOv(X, Y, Wd, Hd, b.x, b.y, b.w, b.h)) return true; }
  if (keyTipsShown()) { const r = ftKeysBox(); if (ftOv(X, Y, Wd, Hd, r.x, r.y, r.w, r.h)) return true; }
  const NR = NAMES_RECT || NAMES_PREV; if (NR && ftOv(X, Y, Wd, Hd, NR.x, NR.y, NR.w, NR.h)) return true;
  const C = pcrLayRead(); if (C.tbOn && ftOv(X, Y, Wd, Hd, C.tb.x, C.tb.y, C.tb.w, C.tb.h)) return true;
  return y < viewTop() + PCR_LAY.edge || y + h > H - PCR_LAY.edge || x < C.xL + PCR_LAY.side || x + w > C.xR - PCR_LAY.side;
}
function pcrInfoBot(x, w, h, yb0, slot) {   // the bottom (screen px) of an info note w x h at x: the lowest clear spot at or above yb0
  for (let yb = yb0; yb - h >= viewTop() + PCR_LAY.edge; yb -= PCR_LAY.step) if (!pcrLayBlocked(x, yb - h, w, h, slot)) return yb;
  return yb0;
}
function pcrNoteDraw(N, x, yBot) {   // the info note on its layout spot (stacked: its lowest clear spot at or above yBot); returns its top (screen px)
  const C = COACH_NOTE, k = ftNk() * C.popK.lap, lh = C.lh, w = C.w;
  let h = 14; for (let i = 0; i < N.n; i++) h += N.rows[i][1] === 'bar' ? 22 : N.rows[i][1] === 'head' ? lh + 6 : lh;
  const yb = pcrInfoBot(x, w * k, h * k, Number.isFinite(yBot) ? yBot : H - PCR_LAY.edge, N.slot), y = yb - h * k;
  N.hx = x + w * k / 2; N.hy = y + h * k / 2; N.hw = w * k; N.hh = h * k; N.ha = C.tilt; N.hlN = PCR_HL.n;   // (its outline as drawn this paint: the tutorial's highlight)
  noteBoxSet(N.slot, x, y, w * k, h * k);   // (placed notes keep off it)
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
const pcrCardUp = () => pcrQbOn() && state === 'pre' && !!pcr.g.call && !(rec && rec.replaying) && pcrCallReady();   // (the call card is on screen: pcrCardDraw, the tutorial's card lessons)
function pcrCardDraw() {   // the QB's call before the snap
  if (!pcrCardUp()) return;
  const G = pcr.g, N = PCR_NOTE.qb, film = pcrFilmTip(), c = G.call;
  const f = c.form && FORM_BY[c.form] ? FORM_BY[c.form].short : '';
  if (N.sig !== c || N.film !== film || N.wv !== !!c.waved || N.run !== !!c.run) {
    N.film = film; N.wv = !!c.waved; N.run = !!c.run; N.sig = '';
    const sc = c.run && rb ? SCHEMES[rb.scheme] : null, rows = [[c.own ? 'YOUR CALL' : c.run ? `RUN: ${sc ? sc.name : f}` : `PASS: ${c.name || f}`, 'head']];
    if (c.run) rows.push([TOUCH ? 'Tap the green circle.' : 'Click the green circle.', '']);
    if (film) rows.push([film, 'film']);
    rows.push(['TRUST', 'bar']);
    if (c.waved) rows.push(['WAVED OFF: YOUR PASS', 'keys']);
    pcrNoteSet(N, c, rows);
  }
  PCR_STACK.y = pcrNoteDraw(N, pcrNoteX());
}
const pcrNoteX = () => { const C = pcrLayRead(); return MIRROR < 0 ? C.xR - PCR_LAY.side - COACH_NOTE.w * ftNk() * COACH_NOTE.popK.lap : C.xL + PCR_LAY.side; };   // (every Career info note sits on the backfield's side, at the safe area's edge: screen right when the drive goes left)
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
  const G = pcr.g; pcr.g = null; pcr.remG = (pcr.remG || 0) + 1; { const m = pcrMe(); if (m) delete m.pcrChk; }   // (the game is over: its state goes, or a drill / the playoffs would read a stale game day)
  const me = pcrMe(), s0 = !!me && pcrStarts(me); if (me && !isOut(me) && !pcrHoldOut()) { const xp = MARKET.avgXP * (G && !G.out ? UPG.flat : UPG.bench), tr = pcrBuyOn('trainer'); upgGain(me, xp * (tr ? P.trainerK : 1)); if (tr) PCR_BUY_NOTE.push(['TRAINER', `+${Math.round(xp * (P.trainerK - 1))} XP`]); }   // (a game's XP, the way upgradeGame pays a starter / a man on the bench)
  pcrBuyUse('trainer'); pcrBuyUse('shot');
  { const f = PCR_BUY_BY.food; if (me && pcrBuyOn('food') && (me.cond ?? 100) < f.floor) { me.cond = f.floor; PCR_BUY_NOTE.push([f.tag, `CONDITION KEPT AT ${f.floor}`]); } }
  pcrBuyPrune();
  pcrTdWeek(); pcrReqWeek(); pcrLevWeek(blue, red, G); pcrPtGame(G);
  pcrSsGrade(); pcrRehabWeek(); pcrTradeRoll(); pcrRivalGame(blue, red); if (pcrMain('COVER')) pcrDbRepGame();
  pcrGameMarks(me, blue, red, G);
  pcrStickGame(G, blue, red, false);
  pcrResNote(G);
  if (!G || G.out) { pcrLastG(me, blue, red, G, s0); return; }
  { const L = me && (PST[me.name] || { games: [] }).games.slice(-1)[0], gl = pcr.goals && pcr.goals.list || []; for (const q of gl) if ((q.id === 'wrNoDrop' && !q.done && L && L.rc > 0 && !L.dr) || (q.id === 'rbNoFum' && !q.done && L && L.ca > 0 && !L.fm)) { q.p = 1; goalDone(q); } }   // (NO FUMBLES: a game with carries and none put on the ground)   // (NO DROPS: a game with catches and none dropped)
  { const gl = pcr.goals && pcr.goals.list || []; pcr.gs = gl.length && gl.every(q => q.done) ? (pcr.gs || 0) + 1 : 0; if (pcr.gs >= PCR.ink.streak) { pcr.gs = 0; pcrInk('awr', 'ALL GOALS FIVE GAMES RUNNING'); } }
  const W = pcrPos().tw; pcrTrust(blue > red ? W.win || 0 : blue < red ? W.loss || 0 : 0, G);
  pcrGrEnd(G, me);
  pcrDepth(P.depPlay * (blue > red ? 1 : -0.5) + P.depTrust * (pcr.trust - 50));
  pcrTrustDepth(); pcrResNote(G);
  pcrLastG(me, blue, red, G, s0);
}

// --- player career: game day (WR)
// The computer QB runs the offense (aiOffense, its own HELD.ai) from the snap. Your keys go to dkeys until the ball is yours: in the air to you (the
// ball-in-the-air controls) or in your hands (with the ball). E right after the snap = your release off a press man (relDecide), E just before a cut =
// a sharper break (runRoute's speed loss); SPACE after the snap = CALL FOR IT (aiTarget's score), R = your own route (trust). Plays you only block or
// sit out run at PCR.wr.watch speed. A rookie returns kicks live.
const pcrWrOn = () => pcrLive() && (pcrMain('ROUTE') || pcrMain('CARRY'));   // (a receiver or a back: the computer QB's game day)
const pcrAutoCatch = w => !!pcr && !!w && pcrWrAny() && w === pcrMineR();   // (updateFlight: your Career receiver's hands go for a ball at him by themselves, a leap included: catching is not a button)
const pcrCpuQb = () => pcrWrOn() && !pcrWrDrill();   // (throwBall: your team's QB is the computer's on a receiver's / back's game day; a drill keeps PRAC_DRILL.qbAcc)
// a WR Career's drill (PDR.pcr, a receiver drill: pcrDrillCast set PDR.pcrG): the computer QB throws, you are the receiver, as on game day
const pcrCallDrill = () => !!PDR && PDR.pcr && !!PDR.pcrG && !!pcr && !results && !LG_SAND;   // (a Career drill whose hero runs a route: a WR's drill, or a back's drill marked toMe: CALL FOR IT works there)
const pcrWrDrill = () => pcrCallDrill() && pcrMain('ROUTE');
const pcrWrAny = () => pcrWrOn() || pcrWrDrill();
// a QB Career's drill: he is only the QB; once the ball is out of his hands the computer runs the catch (aiRun), his keys go to dkeys
const pcrQbDrill = () => !!PDR && PDR.pcr && !!pcr && pcrMain('THROW') && !results && !LG_SAND;
function pcrQbDrillTick(dt) {   // (06 update)
  if (!ai) ai = { t: 0, wait: 99, snapped: true, throwAt: 0, truckUntil: 0 };   // (no random wait: nothing here snaps)
  for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false;
  if (state === 'run' && runner && runner !== qb) aiRun(dt);
  const w = pcrWatch(); if (w && !PDR.qbW) pcrKeysToD(); PDR.qbW = w;
  heldSync();
}
const PCR_REP_ROUTES = ['skinnyPost', 'slant', 'curl', 'hitch', 'out', 'comeback', 'post', 'corner', 'dig', 'speedOut'];   // (a WR's drill / reps: the 1v1 route, rolled each rep; TUT_ROUTES.fade is in the pool too)
function pcrRepRoute() {   // a Career drill / reps route: no route twice in one practice session until every one has run (PDR.rtUsed)
  const n = PCR_REP_ROUTES.length + 1, U = PDR ? (PDR.rtUsed || (PDR.rtUsed = [])) : [];
  if (U.length >= n) U.length = 0;
  let i = Math.floor(Math.random() * (n - U.length)); for (let k = 0; k < n; k++) if (U.indexOf(k) < 0 && i-- === 0) { i = k; break; }
  U.push(i); return i < PCR_REP_ROUTES.length ? ROUTES[PCR_REP_ROUTES[i]] : TUT_ROUTES.fade;
}
const pcrWG = () => pcrCallDrill() ? PDR.pcrG : pcr.g;   // (game day's state, or the drill's own: CALL FOR IT has no limit in a drill)
function pcrDrillCast(P, c) {   // (pracDrillNext, a drill's first rep) a WR Career's receiver drill: he is the hero receiver, the computer QB throws
  if (P.drills[P.di] && P.drills[P.di].self) { P.pcrG = null; return; }   // (a combine field event steps its man itself)
  P.pcrG = pcr && c && c.off && c.off.me && ((pcrMain('ROUTE') && c.kind === 'wr') || (pcrMain('CARRY') && !!P.drills[P.di].toMe)) ? { cf: null, cfN: 0, free: true, watch: false, relT: null, brkT: null, snapT: null, routeDone: null } : null;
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
function pcrMineB() { const me = pcrMe(); if (!me) return null; const A = allPlayers(); for (let i = 0; i < A.length; i++) if (A[i] && A[i].src === me) return A[i]; return null; }   // (his body, any position)
// this play's job (one of the row's jobs), read once the call is made and kept for the play (PCR_JOB.n = the reset it belongs to): null before the call / off the field
const PCR_JOB = { n: -1, j: null };
function pcrJob() {
  if (PCR_JOB.n === RESET_N && PCR_JOB.j) return PCR_JOB.j;
  if (!pcrPlayOn()) return null;
  const me = pcrMe(), R = pcrPos().jobs; let j = null;
  if ((state === 'kickoff' || state === 'punt') && R.indexOf('RETURN') >= 0 && kickReturner(season.team) === me) j = 'RETURN';
  else if (R.indexOf('THROW') >= 0 && qb && qb.src === me) j = 'THROW';
  else { const run = pcrMain('THROW') ? (pcr.g.call ? !!pcr.g.call.run : null) : ai && ai.pre != null && !(state === 'pre' && ai.snapped) ? !!ai.pre : null;   // (the call: the QB's call card, the computer QB's aiWantsRun; before the snap a snapped ai is the last play's, its call is not this one)
    if (run == null) return null;
    j = run ? (R.indexOf('CARRY') >= 0 ? 'CARRY' : R.indexOf('BLOCK') >= 0 ? 'BLOCK' : R[0]) : R.indexOf('ROUTE') >= 0 ? 'ROUTE' : R[0]; }
  PCR_JOB.n = RESET_N; PCR_JOB.j = j; return j;
}
function pcrMineR() { const me = pcrMe(); if (!me) return null; for (let i = 0; i < recs.length; i++) if (recs[i] && recs[i].src === me) return recs[i]; return rb && rb.src === me ? rb : null; }   // (his receiver, or a Career back in the backfield)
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
  const rel = (clock < PCR.wr.relS || (!!r.jammer && clock >= r.jamUntil && clock < r.jamUntil + PCR.wr.jamAccS)) && (state === 'drop' || state === 'pocket' || (state === 'run' && isRunPlay && runner !== r));   // (the release burst, on a run call too, and again as a jam lets him go)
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

// --- player career: game day (RB)
// The Career back plays the receiver's game day (pcrWrOn: the computer QB runs the offense, his keys sit in dkeys until the ball is his). Added for him:
// the committee (pcrRbIn: coach trust sets his share of the drives, the trust tiers give him third downs and the goal line, a hot carry keeps him on for
// the drive, a heavy load sits him), the hole (pcrRbLine: where he crosses the line against the called lane), F with the ball near the line = plant and
// burst, F early on play action = sell the fake, F before the snap = GIVE ME THE BALL (tier ask), LOOSE BALL (a meter by a fumble near him
// traffic or the ball is loose, G timed: pcrCov*), pass protection (a held direction picks the rusher he takes). PRB = this play's state (draw reads it only).
const PRB = { pid: -1, up: false, kind: '', t0: 0, win: 0, res: '', resT: -9, key: -1, next: 0, feet: false, bT: -9, burstP: -1, line: false, fakeP: -1, lp: -1 };
const pcrRbOn = () => pcrLive() && pcrMain('CARRY');
const pcrRbDrill = () => !!PDR && PDR.pcr && !!pcr && pcrMain('CARRY') && !results && !LG_SAND;
const pcrCovOn = () => !!pcr && ((pcrMain('CARRY') && (pcrRbOn() || pcrRbDrill())) || pcrDbOn());   // (a defensive back: its loose-ball meter)
const pcrRbMe = c => !!c && c.src === pcrMe() && c.team === 'off';   // (his body: the tailback, or the fullback)
function pcrRbNew() { const P = PRB; P.pid = runPid; P.up = false; P.res = ''; P.resT = -9; P.key = -1; P.next = 0; P.feet = false; P.bT = -9; P.line = false; }
function pcrRbShare() {   // his share of the drives (the trust tier's, a backup's less), less a heavy load
  const S = PCR.rb.share, G = pcr.g, me = pcrMe(), t = pcrTier();
  let v = (t.share || S.start) * (me && pcrStarts(me) ? 1 : S.back / S.start);
  const over = (G.load || 0) - S.load; if (over > 0) v -= over * S.loadK;
  return Math.max(S.min, Math.min(S.max, v));
}
function pcrRbIn() {   // (pcrPreSim, each snap) is he the back this snap? the goal line / third down by the tiers, else this drive's roll; a hot carry or his ask keeps him in
  const G = pcr.g, t = pcrTier(); if (pcr.col || PCR_TUT.live) return true;
  if (G.rbP === runPid) return G.rbIn;
  if (G.fresh || G.rbDr == null) G.rbDr = Math.random() < pcrRbShare();   // (a new drive's first snap, read before pcrPreSim counts the drive: placeRoster asks first)
  const kept = !G.fresh && (G.hot === G.drives || G.askD === G.drives), goal = FIELD - los <= 5 * YL, v = pcrRestIn(pcrMe()) || (goal ? !!t.goal : down === 3 ? !!t.third : !!G.rbDr || kept);
  G.rbP = runPid; G.rbIn = v;
  if (!v) pcrFirst('rbShare');
  return v;
}
function pcrRbFbRoll() { const G = pcr.g; if (G.fbP !== runPid) { G.fbP = runPid; G.fbIn = !pcr.col && Math.random() < PCR.rb.fb; } return G.fbIn; }   // (pcrPlace: off the tailback snap, he lines up at fullback this often)
const pcrRbFb = () => { const r = pcrMineR(); return !!r && r !== rb && !!r.fb; };   // (he is the fullback this snap)
function pcrRbWants() {   // (pcrArtTick) the coordinator's call; GIVE ME THE BALL puts weight on the run (askW looks at it)
  let r = aiWantsRun(); const G = pcr.g;
  if (!r && pcrMain('CARRY')) for (let i = 1; i < (G && G.askP === runPid ? PCR.rb.askW : 1) + PCR.rb.runRolls && !r; i++) r = aiWantsRun();   // (runRolls = extra tries at a run call a snap: the coach leans on the back)
  return r;
}
function pcrRbAsk() {   // E before the snap: GIVE ME THE BALL (the tier's ask, askN a game); he taps his chest twice toward the QB
  const G = pcr.g, t = pcrTier(); if (!G || state !== 'pre') return;
  if (!t.ask) { showTopCallout('NOT YET: EARN MORE TRUST'); return; }
  if ((G.askN || 0) >= PCR.rb.askN || G.askP === runPid) { showTopCallout('COACH HEARD YOU ALREADY'); return; }
  G.askN = (G.askN || 0) + 1; G.askP = runPid; G.askD = G.drives;
  const me = pcrMineB();
  if (ai && !ai.snapped && ai.pre === false) pcrSetCall(pcrRbWants());
  popup(me || rb, 'GIVE ME THE BALL', '#ffd94a', undefined, true);
}
function pcrRbKey(code) {   // (pcrWrKey / onKeyDown with the ball) E = ask, F = burst / sell, G = LOOSE BALL; true = taken
  if (!pcrCovOn()) return false;
  if (code === 'KeyG' && PRB.up) { pcrCovPress(); return false; }   // (G still holds the ball tight: the press only times the meter)
  if (code === 'KeyE' && state === 'pre' && pcrRbOn() && pcrJob() !== 'ROUTE') { pcrRbAsk(); return true; }   // (E before the snap on a run: GIVE ME THE BALL; on a pass his job is ROUTE and E falls through to CALL FOR IT)
  if (code !== PCR_RR_KEY) return false;
  const c = runner;
  if (state === 'run' && isRunPlay && pcrRbMe(c) && c.hasBall && PRB.burstP !== runPid && c.x >= los - PCR.rb.burst.win * Math.max(YD, Math.hypot(c.vx || 0, c.vy || 0)) && c.x <= los + YL) {
    PRB.burstP = runPid; PRB.bT = clock + PCR.rb.burst.s; noteBreak(c, 'plant', true); popup(c, 'BURST', '#7fe3ff', undefined, true); return true; }
  if ((state === 'drop' || state === 'pocket') && pcrRbMe(rb) && !rb.hasBall && rb.fakeUntil > clock - 0.2 && PRB.fakeP !== runPid) {   // play action: he sells the fake, the nearest backer holds a beat
    PRB.fakeP = runPid; rb.fakeUntil = clock + PCR.rb.fake.s; let best = null, bd = PCR.rb.fake.yd * YD;
    for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.role !== 'LB' || d.blitz) continue; const q = dist(d, rb); if (q < bd) { bd = q; best = d; } }
    if (best) best.paBiteUntil = Math.max(best.paBiteUntil || 0, clock + PCR.rb.fake.s);
    popup(rb, 'FAKE', '#7fe3ff', undefined, true); return true; }
  return false;
}
function pcrRbTopK(c) {   // (updateCarrier's cap) the burst, HOME RUN in the open, WORKHORSE late; 1 for everyone else
  if (!pcr || !pcrCovOn() || !pcrRbMe(c)) return 1;
  let k = 1;
  if (clock < PRB.bT) k *= PCR.rb.burst.k;
  if (c.x > los + 5 * YL && pcrRbFree(c)) k *= pcrPerkK(c, 'rbBurst');
  if (game.quarter >= 4) k *= 1 + (1 - pcrPerkK(c, 'rbWork')) * 0.05;
  return k;
}
function pcrRbFree(c) { for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.action !== 'down' && d.x > c.x - YL && dist(d, c) < 5 * YD) return false; } return true; }
function pcrRbLine(c) {   // (pcrRbTick, the step he crosses the line with the ball on a run) the hole: on the called lane, a cutback through a closed lane, a bounce to an open edge
  const L = rb.runLane, R = PCR.rb; if (!L || !L.length || PRB.line) return; PRB.line = true;
  let ly = L[L.length - 1][1]; for (let i = 0; i < L.length; i++) { const q = i ? L[i - 1] : [rb.home ? rb.home.x : c.x, rb.home ? rb.home.y : c.y], p = L[i]; if (p[0] >= los) { const k = (los - q[0]) / ((p[0] - q[0]) || 1); ly = q[1] + (p[1] - q[1]) * Math.max(0, Math.min(1, k)); break; } }
  if (Math.abs(c.y - ly) <= R.holeYd * YD) { pcrGrMark('hole'); return; }
  let shut = false, edge = true;
  for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.action === 'down') continue; const free = !(d.blockers && d.blockers.length);
    if (Math.hypot(d.x - los, d.y - ly) < 1.5 * YD) shut = true; if (free && dist(d, c) < R.edgeYd * YD) edge = false; }
  const out = Math.abs(c.y - MID) > Math.abs(ly - MID);
  pcrGrMark(!out && shut ? 'cutback' : out && edge ? 'hole' : 'holeBad');
}
function pcrRbTick(dt) {   // (pcrWrTick, a Career back's game) the hole, a hot carry, the load, pass protection, LOOSE BALL
  const G = pcr.g, c = runner, m = pcrMineB();
  pcrCovTick();
  if (state === 'run' && isRunPlay && pcrRbMe(c) && c.hasBall) {
    if (c.x >= los && !PRB.line) pcrRbLine(c);
    if (!PRB.line && !G.rbBk) G.rbBk = clock; }
  if ((state === 'drop' || state === 'pocket') && m === rb && rb.protect && !rb.action) { if (rb.x > los + PCR.rb.leakYd * YL && !rb.engaged) pcrRbLeak(); else pcrRbPick(); }
}
function pcrRbLeak() {   // he steers out past the line instead: he is a receiver now (a flat look for the QB), and the protection grade pays for it (rbLeft)
  const G = pcr.g; G.rbLeft = 1; rb.protect = false; rb.passBlock = false; rb.assign = null; rb.engaged = false;
  rb.path = [[rb.x + 5 * YL, rb.y], [rb.x + 6 * YL, clampRouteY(rb.y + (Math.sign(rb.y - MID) || 1) * 8 * YD)]]; rb.leg = 0; rb.route = rb.route || ROUTES.Swing || ROUTES.hitch;
  popup(rb, 'LEAKS OUT', '#ffd94a', undefined, true);
}
function pcrRbPick() {   // pass protection: a held direction gives him the free rusher that way (the game's own block code holds him on it)
  const d = defDir(); if (!d) return;
  const best = pcrProtPick(rb, d);
  if (best && rb.assign !== best) { rb.assign = best; rb.pickedUp = true; }
}
// LOOSE BALL: a fumble on the ground near his man (a back or a defensive back) opens a small timing meter (the kick meter's paper look) by the ball for
// cover.win s (x VICE GRIP); G with the needle in the green wins it (pcrLooseWin, updateFumble), and the game decides scoop or fall on it.
function pcrCovOpen(kind, key) { const P = PRB; P.up = true; P.kind = kind; P.key = key; P.t0 = clock; P.win = PCR.rb.cover.win * pcrPerkK(pcrMe(), 'rbVice'); P.res = ''; P.resT = -9; P.feet = false; pcrFirst('rbCover'); }
function pcrCovTick() {
  const P = PRB; if (P.pid !== runPid) pcrRbNew();
  if (!P.up && state === 'fumble' && P.lp !== fumbleT) { const m = pcrMineB(); if (m && !m.action && dist(m, ball) < LOOSE_DIVE.at * 2 * YD) { P.lp = fumbleT; pcrCovOpen('loose', fumbleT); } }
  if (P.up && clock - P.t0 > P.win) { P.up = false; if (!P.res) { P.res = 'miss'; P.resT = clock; } P.next = clock + 0.6; }
}
function pcrCovPress() {
  const P = PRB; if (!P.up || P.res) return;
  const u = Math.abs((clock - P.t0) / P.win - 0.5) * 2, C = PCR.rb.cover;
  P.res = u <= C.perf ? 'perf' : u <= 0.6 ? 'good' : 'miss'; P.resT = clock; P.up = false; P.next = clock + 0.6;
  const m = pcrMineB();
  if (m) popup(m, P.res === 'perf' ? 'ALL HIS' : P.res === 'good' ? 'GOT TO IT' : 'TOO LATE', P.res === 'miss' ? '#ffb36b' : '#7fe3ff', undefined, true);
}
const pcrLooseWin = p => !!p && pcrCovOn() && p.src === pcrMe() && PRB.kind === 'loose' && PRB.key === fumbleT && (PRB.res === 'good' || PRB.res === 'perf');   // (updateFumble: his timed press wins it)
const PCR_COV_BTN = { x: 1164, y: 400, w: 96, h: 84 };
let pcrCovTap = null;
const pcrCovBtnOn = () => TOUCH && pcrCovOn() && PRB.up && !paused && !(rec && rec.replaying);
function pcrCovDown(e, p) { if (!pcrCovBtnOn() || pcrCovTap != null || !inBtn(p, PCR_COV_BTN)) return false; pcrCovTap = e.pointerId; tkey('KeyG', true); return true; }
function pcrCovUp() { if (pcrCovTap == null) return; pcrCovTap = null; tkey('KeyG', false); }
function pcrCovDraw() {   // (08 draw, world space) the meter over his man: paper, the green band, the gold middle, the needle; the result's colour holds a beat
  const P = PRB, m = pcrMineB(); if (!pcrCovOn() || !m || (rec && rec.replaying)) return;
  const shown = P.up || (P.res && clock - P.resT < 0.5); if (!shown) return;
  const C = PCR.rb.cover, w = C.sz, h = C.h, x = m.x - w / 2, y = m.y - 80;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 3, y + 3, w, h); ctx.fillStyle = '#f4efe0'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(46,139,87,0.55)'; ctx.fillRect(x + w * 0.2, y, w * 0.6, h);
  ctx.fillStyle = 'rgba(217,162,27,0.9)'; ctx.fillRect(x + w * (0.5 - C.perf / 2), y, w * C.perf, h);
  ctx.strokeStyle = 'rgba(40,34,20,0.8)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  const u = P.up ? Math.min(1, (clock - P.t0) / P.win) : Math.min(1, (P.resT - P.t0) / P.win);
  ctx.strokeStyle = P.up ? '#2a2418' : P.res === 'miss' ? '#c0392b' : '#2e8b57'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + w * u, y - 4); ctx.lineTo(x + w * u, y + h + 4); ctx.stroke();
  ctx.restore();
}
function pcrCovBtnDraw() { if (pcrCovBtnOn()) menuBtn(PCR_COV_BTN, 'BALL', pcrCovTap != null ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.white, 22); }
function pcrRbDrillTick(dt) {   // (06 update, a Career back's drill, practice and combine alike) the computer QB snaps on READY (aiPre / pcrDrillWait) and runs the rest; the ball in his hands = his keys; the LOOSE BALL meter is his
  pcrArtTick();   // (his snap spot: pcrRingDraw draws his route from it; a run drill's run art, as on game day)
  aiOffense(dt);
  if (pcrWrHas()) { for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false; heldSync(); }
  pcrCovTick();
}
function pcrRbGrTick(G, r, dt) {   // (pcrGrTick, a Career back's play) the rushers he had his hands on in protection, a blitzer through his side
  if (isRunPlay || !rb.protect || r !== rb) return;
  for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.blockers && d.blockers.indexOf(r) >= 0 && d.blitz) G.rbPk = 1; }
  if (!G.rbSd) G.rbSd = Math.sign(r.y - MID) || 1;
}
function pcrRbGrPlay(G, L, n, mk) {   // (pcrGrPlay, a Career back) this play's marks
  const R = PCR.rb, r = rb && rb.src === pcrMe() ? rb : null;
  if (r && !isRunPlay && rb.protect) {
    if (G.rbPk) { mk('blitzPick'); pcrCount('rbPick', Infinity); }
    else { if (/SACK/.test(msg)) for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.blitz && (Math.sign(d.y - MID) || 1) === G.rbSd && dist(d, qb) < 2 * YD) { mk('blitzMiss'); break; } } else mk('blkOk'); }
  } else if (r && !isRunPlay && r.path && r.path.length && !rb.protect) { if (G.grRd <= pcrGrRoute() * YD) mk('route'); }
  const ca = n('ca'), cy = n('cy');
  if (ca > 0) { G.load = (G.load || 0) + ca * pcrPerkK(pcrMe(), 'rbWork'); mk(cy >= R.gain ? 'gain' : cy < 0 ? 'loss' : null); if (cy >= R.share.hotYd) G.hot = G.drives; goalEvent('rbCarry', ca); }
  if (ca > 0 && !PRB.line && cy <= R.danceYd && G.rbBk && clock - G.rbBk >= R.danceS) mk('dance');
  if (G.rbLeft && !isRunPlay) mk('blitzMiss');
  G.rbBk = 0; G.rbPk = 0; G.rbSd = 0; G.rbLeft = 0;
  for (let i = n('mtf'); i > 0; i--) mk('broke'); for (let i = n('ct') + n('rt'); i > 0; i--) mk('td');
  for (let i = n('rc'); i > 0; i--) mk('catch'); for (let i = n('dr'); i > 0; i--) mk('drop'); for (let i = n('fm'); i > 0; i--) pcrGrTo('fum', 1);
}

// --- player career: game day (DB)
// A defensive back plays their drives (twoP.ai: aiOffense runs their offense, defTick his defender) and his own offense's drives run in the
// sim box (twoP.simO, set by newGame / resumeGame from pcrSimOff). His man is ud from the snap to the whistle (pcrDbUd: no switching, no in-flight re-pick);
// hands off = the computer plays his real assignment after PCR.db.idle s. Before the snap the coordinator's call is on the note (his job from DEF_CALLS:
// MAN / ZONE / BLITZ) with his line or zone in pencil. E before the snap = press or off (trust), F = the jam and only the jam (relDecide reads
// pcrDbJamD), a phone's tap near his man = a hand fight, R = attack the ball (the playable defense's leap), G by a loose ball =
// the LOOSE BALL meter (kind 'loose'). The in-air and tackle keys are the playable defense's own. pcr.g's DB fields are reset each snap (G.dbN = the reset they belong to).
const pcrDbOn = () => pcrLive() && pcrMain('COVER');
const pcrDbMe = d => !!d && pcrDbOn() && !!pcr.g && d.src === pcrMe();
const pcrDbCamp = () => campLive() && !!pcr && pcrMain('COVER');   // (a defensive back's training camp: the carrier tries no moves, his tackles always land)
const pcrDbLock = () => !!pcr && !tut && !ONL.on && pcrMain('COVER') && (pcrDbOn() || pcrDrillOn() || PCR_TUT.live);   // (his game, drills and practice: his man only, no switching or audible)
// the same technique in a franchise / scrimmage you defend in (playable defense): steering a corner or safety, F after the snap = the jam (and nothing else),
// R near his man before the throw = a hand fight. Its state = UDB
// (pcr.g's fields the technique reads), reset each snap and when you switch men; no career tiers or perks (everything open, x 1)
const UDB = { n: -1, who: null, snapT: null, man: null, jam: null, jamRes: null, hfT: -9, flag: false };
const fdbOn = () => !pcrDbOn() && SIDE.ctl.off === 'cpu' && SIDE.ctl.def !== 'cpu' && !tut && !ONL.on && !campLive() && !!ud && back7.includes(ud) && (ud.role === 'CB' || ud.role === 'S') && udCtl(ud);
const fdbMe = d => !!d && d === ud && fdbOn();
const dbMe = d => pcrDbMe(d) || fdbMe(d);
const dbG = () => pcrDbOn() ? pcr.g : UDB;
const dbTier = k => !pcrDbOn() || !!pcrTier()[k];
function fdbTick() {   // (06 update, their ball, after defTick) the franchise DB's snap state: the jam's result and his man's break, like pcrDbPlay
  const G = UDB;
  if (state === 'pre') { if (G.n !== RESET_N) { G.n = RESET_N; G.who = null; G.snapT = null; G.man = null; G.jam = G.jamRes = null; G.hfT = -9; G.flag = false; } return; }
  if (!fdbOn()) return;
  const me = ud;
  if (G.snapT == null) G.snapT = clock;
  if (G.who !== me) { G.who = me; G.man = me.man || null; G.jam = G.jamRes = null; }   // (a switch: the new man's own technique)
  const r = G.man;
  if (G.jam && !G.jamRes && r && r.rel && r.rel.decided) { G.jamRes = r.rel.res; if (G.jamRes === 'clean') { me.pcrSlowU = clock + PCR.db.jam.lost; setRelFx(me, 'beaten', 0.7); popup(me, 'BEATEN', '#ff9f1c', undefined, true, true); } else if (G.jamRes === 'jam') popup(me, 'JAMMED', '#7fe3ff', undefined, true, true); }
}
function fdbKey(c) {   // (defKeyDown) true = taken; an R that is no hand fight falls through to the leap / spin
  if (!fdbOn()) return false;
  const me = ud;
  if (c === 'KeyF') {
    if ((state === 'drop' || state === 'pocket') && UDB.snapT != null && UDB.who === me) pcrDbTech(UDB, me);
    return true;   // (F is the jam and nothing else)
  }
  if (c === 'KeyR' && (state === 'drop' || state === 'pocket') && UDB.who === me && !me.engaged) return pcrDbHf(UDB, me);
  return false;
}
const pcrDbNoBlitz = () => pcrDbOn() ? !pcrTier().blitz : pcrDrillOn() && pcrMain('COVER') && (pdrDrill() || {}).id !== 'dbblitz';   // (defTick: below the blitz milestone his man never turns into a rusher)
const pcrDbIdle = () => pcrDbOn() ? PCR.db.idle : DEF.idle;   // (udIdle: hands off = his assignment at once)
function pcrDbSit() {   // (startSim, their drive starting) true = it runs in the box too: sat for a series, or out
  if (!pcrOn() || !pcr.g || !pcrMain('COVER') || pcr.col) return false;
  const G = pcr.g, me = pcrMe();
  if (G.out || !me || isOut(me)) { G.out = true; return true; }
  if (G.bench) { G.bench = 0; G.benched = true; return true; }
  G.benched = false; return false;
}
function pcrDbUd() {   // (defTick) his man is ud; a snap he is not on the field for = the computer has everyone
  const me = pcrMineB();
  if (me && defenders().includes(me)) { if (ud !== me) pickUd(me); udFlight = null; return true; }
  udAuto = true; return false;
}
function pcrDbTick(dt) {   // (06 update, after defTick, their ball)
  const G = pcr.g; if (!G) return;
  if (PCR_TUT.live) { if (pcrColTick()) return; pcrTutTick(dt); }   // (PRACTICE: the reps, then the dead ball ends it)
  pcrRemTick();
  if (pcrCol && pcrCol.db && !PCR_TUT.live) { if (state === 'picked') pcrCol.to = true; if (game.over || (state === 'done' && playSettled() && pcrCol.to)) { pcrColEnd(); return; } }   // (a college defensive stand: a turnover or the final whistle ends it)
  const me = pcrMineB();
  if (state === 'pre') {
    if (G.dbN !== RESET_N) { G.dbN = RESET_N; G.tallied = false; G.snapT = null; G.jam = null; G.jamRes = null; G.hfT = -9; G.flag = false; G.thSep = -1; G.thBust = false; G.thMine = false; G.catchD = null; G.blk = false; G.tkYd = null; G.al = false; pcrDbHint(G); }
    if (G.fresh && patMode === null && !fourthPending) { G.fresh = false; G.drives = (G.drives || 0) + 1; }
    G.cont = false;
    if (!G.al && me && !bannerUp()) { G.al = true; if (!oo) pcrDbAlign(G, me); }   // (a practice rep (oo) set his man up itself: no side swap or SHADOW onto a parked receiver)
    return;
  }
  if (G.snapT == null) { G.snapT = clock; G.on = !!me; G.grS = G.on ? 1 : 0; G.grT0 = clock; G.job = !me ? null : me.blitz ? 'RUSH' : me.man ? 'MAN' : 'ZONE'; G.man = me && me.man || null; G.zone = me && me.zone && !me.man ? me.zone : null; if (G.man && G.man.rel && G.man.rel.press && pcrJamWin() !== PCR.db.jam.win) G.man.rel.uw = clock + pcrJamWin(); }   // (the jam lesson: his man's release waits out the longer window)
  if (me && G.on) pcrDbPlay(G, me);
  if (state === 'done' && !G.tallied) { G.tallied = true; if (G.tkYd == null) G.tkYd = (ball.x - los) / YL; pcrTally(G.on); }
}
function pcrDbPlay(G, me) {   // (every step of a live snap he is on) the jam's result, his man's break, his cover at the throw, the loose ball
  const r = G.man, D = PCR.db;
  if (G.jam && !G.jamRes && r && r.rel && r.rel.decided) { G.jamRes = r.rel.res; if (G.jamRes === 'clean') { me.pcrSlowU = clock + D.jam.lost / pcrPerkK(me, 'dbQuick'); setRelFx(me, 'beaten', 0.7); popup(me, 'BEATEN', '#ff9f1c', undefined, true, true); } else if (G.jamRes === 'jam') popup(me, 'JAMMED', '#7fe3ff', undefined, true, true); }
  if (G.thSep < 0 && state === 'flight' && !ball.pitch) {
    G.thMine = !!tgt && (r ? tgt === r : !!G.zone && Math.hypot(tgt.x - (los + G.zone.d * YL), tgt.y - G.zone.y) < (G.zone.r || 5) * YD);   // (a throw at his man / into his zone: the only catches his grade answers for)
    if (r) { G.thSep = dist(me, r) / YD; G.thBust = tgt === r && G.thSep > D.bustYd * pcrPerkK(me, 'dbShadow'); }
    else if (G.zone) { const zx = los + G.zone.d * YL, zy = G.zone.y, rr = (G.zone.r || 5) * YD; G.thSep = 0; G.thBust = !!tgt && Math.hypot(tgt.x - zx, tgt.y - zy) < rr && Math.hypot(me.x - zx, me.y - zy) > rr * D.zoneOut; }
    else G.thSep = 0;
  }
  if (state === 'run' && runner && runner.team === 'off' && !isRunPlay && G.catchD == null) G.catchD = dist(me, runner) / YD;   // (how close he was when the pass was caught)
  if (state === 'run' && me.blockers && me.blockers.length) G.blk = true;
  if (state === 'done' && G.tkYd == null) G.tkYd = (ball.x - los) / YL;
  pcrCovTick();   // (a loose ball near his man: the LOOSE BALL meter, kind 'loose')
}
function pcrDbKey(c) {   // (defKeyDown, after the pick return's keys) true = taken
  const G = pcr.g, me = ud; if (!G || !pcrDbMe(me)) return false;
  if (c === 'KeyG' && PRB.up) { pcrCovPress(); return true; }   // (the loose-ball meter: G in the green wins it, pcrLooseWin)
  if (c === 'KeyE' && state === 'pre') { pcrDbPress(me); return true; }
  if (c === PCR_RR_KEY) {
    if (state === 'drop' || state === 'pocket') pcrDbTech(G, me);
    return true;   // (F is the jam and nothing else)
  }
  return false;   // (R falls through: attack the ball, as the playable defense)
}
function pcrDbPress(me) {   // E before the snap (the press milestone): press or off on his man
  if (!dbTier('press') || !me.man) return;
  const r = me.man, up = (me.fmTo ? me.fmTo.x : me.x) - los < 2 * YL;
  me.jamTried = up;
  me.fmTo = up ? { x: los + PCR.db.offYd * YL, y: me.fmTo ? me.fmTo.y : me.y } : { x: los + 0.9 * YL, y: r.y + Math.sign(MID - r.y) * 0.5 * YD };   // (he walks there: stepFormation, the snap waits for him)
  Object.assign(me.fmTo, { pace: 1, delay: 0, t: 0, far: false }); me.svx = me.svy = 0; me.vx = me.vy = 0;
  popup(me, up ? 'OFF' : 'PRESS', '#ffd94a', undefined, true, true);
}
function pcrDbTech(G, me) {   // F (touch: a swipe) after the snap: the jam (press, release not decided yet, inside jam.win), true = jammed. His technique is jam2Tech's (relDecide). His hips turn on their own with his steps
  const r = G.man;
  if (r && !G.jam && me.man === r && r.rel && r.rel.press && !r.rel.decided && clock - G.snapT <= pcrJamWin()) { G.jam = true; me.pcrJamT = clock; pcrTutDid('dbJam'); return true; }
  return false;
}
function pcrDbSpdK(d) {   // (userDefMove) his steered speed: beaten off the line = slower, the ball in the air = CLOSING SPEED
  if (!dbMe(d)) return 1;
  let k = 1;
  if (d.pcrSlowU > clock) k *= PCR.db.jam.slowK;
  if (state === 'flight') k *= pcrPerkK(d, 'dbClose');
  return k;
}
const pcrDbAutoJam = d => !dbMe(d) || (fdbMe(d) && !UDB.jam && clock >= PCR.db.jam.win * 0.9);   // (userDefMove's automatic jam at the snap: his own jam is F; a franchise DB who never pressed F still gets the old one as its window closes)
function pcrDbJamD(d, R, diff) {   // (relDecide) his jam = a better press score (HEAVY HANDS)
  const G = dbMe(d) ? dbG() : null;
  return G && G.jam ? diff - PCR.db.jam.bonus * pcrPerkK(d, 'dbJam') : diff;
}
const pcrJamWin = () => pcrTutLive() && !!PCR_TUT.rep && PCR_TUT.rep.sec === 'jam' ? PCR.db.jam.tutWin : PCR.db.jam.win;   // (s after the snap a jam may come)
const pcrDbRrSkip = d => pcrDbMe(d);   // (rrSnap) his own read replaces the computed one
// touch (the receiver's swipes, mirrored): off the stick's half, a SWIPE that starts on or near him or his man (PCR.db.jam.nearYd) inside the jam window = the jam, as soon as it
// has run SWIPE.min px (any direction); a TAP = the hand fight after the snap, press / off before it; a loose ball = the LOOSE BALL button.
// Every end path ends the finger (pointerup / cancel / lost capture, touchend / touchcancel when the pointerup is lost)
let pcrDbTap = null;
function pcrDbDown(e, p) {   // (14 pointerdown, their ball) true = taken
  if (pcrCovDown(e, p)) return true;   // (COVER on a loose ball)
  if (!pcrDbOn() || !TOUCH || (rec && rec.replaying) || paused || touchHalf(e) === stickSide()) return false;
  const w = screenToWorld(p), me = ud, r = me && me.man, n = PCR.db.jam.nearYd * YD;
  pcrDbTap = { id: e.pointerId, p, q: p, t: performance.now(), jam: !!me && (Math.hypot(w.x - me.x, w.y - me.y) < n || (!!r && Math.hypot(w.x - r.x, w.y - r.y) < n)), done: false }; return true;
}
function pcrDbMove(e) {   // (pointermove) a jam stroke acts once it is long enough, never waiting for the release
  const T = pcrDbTap; if (!T || T.id !== e.pointerId) return; T.q = pointerPos(e);
  if (T.done || !T.jam || paused || (state !== 'drop' && state !== 'pocket') || Math.hypot(T.q.x - T.p.x, T.q.y - T.p.y) < SWIPE.min) return;
  const G = pcr.g, me = ud; if (!G || !pcrDbMe(me) || G.snapT == null || clock - G.snapT > pcrJamWin()) return;
  if (pcrDbTech(G, me)) T.done = true;
}
function pcrDbUp(e, cancel) {
  const T = pcrDbTap; if (!T || T.id !== e.pointerId) return; pcrDbTap = null;
  if (cancel || T.done || !pcrDbOn() || paused || (rec && rec.replaying)) return;
  const G = pcr.g, me = ud; if (!G || !pcrDbMe(me)) return;
  const q = e.q || pointerPos(e), far = Math.hypot(q.x - T.p.x, q.y - T.p.y) >= SWIPE.min;
  if (state === 'pre') { if (!far && performance.now() - T.t <= PCR_SW.tapMs) pcrDbPress(me); return; }
  if (state !== 'drop' && state !== 'pocket') return;
  if (!far) { pcrDbHf(G, me); return; }
  if (T.jam) pcrDbTech(G, me);   // (a stroke on or near him or his man, short of SWIPE.min until the release)
}
canvas.addEventListener('pointerup', e => pcrDbUp(e, false));
canvas.addEventListener('pointercancel', e => pcrDbUp(e, true));
canvas.addEventListener('lostpointercapture', e => pcrDbUp(e, true));
canvas.addEventListener('pointermove', pcrDbMove);
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => {   // (phones lose pointerups: the last finger off, after the pointerup's turn, is the release at its last point)
  if (!pcrDbTap || e.touches.length) return; const id = pcrDbTap.id;
  setTimeout(() => { const T = pcrDbTap; if (T && T.id === id) pcrDbUp({ pointerId: id, q: T.q }, ev === 'touchcancel'); }, STICK_LOST.touchWait);
}, { passive: true });
function pcrDbHf(G, me) {   // R before the throw near his man: a hand fight. Won = he rides the receiver off his line; past hf.legal yd any fight may draw a flag (CLEAN HANDS)
  const H = PCR.db.hf, r = G.man; if (!r || clock - G.hfT < H.cd || dist(me, r) > H.yd * YD) return false;
  G.hfT = clock; me.hfT = clock;
  setRelFx(me, 'spar', 0.5);
  if (Math.random() < H.base + H.per * (rpt(me, 'str') - rpt(r, 'str'))) { r.falterUntil = Math.max(r.falterUntil || 0, clock + H.slow); r.speed *= H.speedK; popup(r, 'RIDDEN', '#7fe3ff', undefined, true, true); }
  if (r.x - los > H.legal * YL && Math.random() < H.flag * pcrPerkK(me, 'dbClean') && flagCall('dhold', me, (me.x + r.x) / 2, (me.y + r.y) / 2, { foul: true, v: r })) { G.flag = true; setRelFx(me, 'tug', 0.6); }
  return true;
}
// a defender's whole snap job (spot, cover, and a called blitzer's rusher fields from alignDefense): pcrDbAlign trades all of it, so a man handed a blitz always has his rush speed
const PCR_DB_SPOT = ['x', 'y', 'man', 'zone', 'jamTried', 'blitz', 'edge', 'side', 'rush', 'rushV', 'push', 'shedAt', 'shed', 'rbHit', 'blitzShow', 'walked'];
function pcrDbAlign(G, me) {   // (the first settled step before a snap) he takes his group's top-of-the-screen spot; SHADOW: he swaps onto their best receiver; his partner safety shades by his trust in him
  if (me.y > MID) {
    let o = null; for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d !== me && d.group === me.group && d.y < MID && (!o || d.y > o.y)) o = d; }
    if (o) for (const k of PCR_DB_SPOT) { const t = me[k]; me[k] = o[k]; o[k] = t; }
  }
  if (pcrTier().shadow && me.man && me.group !== 'S') {
    const best = recs.reduce((b, r) => !b || rz(r, 'ctc') + rz(r, 'spd') > rz(b, 'ctc') + rz(b, 'spd') ? r : b, null);
    let o = null; for (let i = 0; i < back7.length; i++) if (back7[i] !== me && back7[i].man === best && !back7[i].blitz) o = back7[i];
    if (best && best !== me.man && o) {
      const ra = me.man, ax = me.x - ra.x, ay = me.y - ra.y, bx = o.x - best.x, by = o.y - best.y, jt = me.jamTried;
      me.man = best; o.man = ra; me.jamTried = o.jamTried; o.jamTried = jt;
      me.x = best.x + ax; me.y = best.y + ay; o.x = ra.x + bx; o.y = ra.y + by;
      if (me.zone) me.zone = { d: me.zone.d, y: best.y, r: me.zone.r }; if (o.zone) o.zone = { d: o.zone.d, y: ra.y, r: o.zone.r };
      popup(me, 'SHADOW', '#ffd94a', undefined, true, true); pcrFirst('dbShadow');
    }
  }
  if (me.group === 'CB' && pcrPtLive()) {   // (a safety who trusts him shades away: he can gamble; one who does not sits over the top of him)
    const m = pcrPartner(), lv = m ? pcrPtLv(pcrPtGet(m.name, m)) : 1, sh = PCR.db.shade[lv] || 0;
    for (let i = 0; i < back7.length; i++) { const s = back7[i]; if (s.src !== m || !s.zone || !s.zone.deep) continue; const dir = Math.sign(s.zone.y - me.y) || 1; s.zone = { d: s.zone.d, y: s.zone.y + dir * sh * YD, r: s.zone.r, deep: true }; }
  }
}
function pcrDbHint(G) {   // (a new snap) FILM: over their formation a small RUN? / PASS? (the formation's pass share), now and then his man's route or the third-down favourite
  G.hint = null;
  const W = pcrWk(), F = W.dbFilm, opp = pcrFilmOpp(); if (!F || !opp || F.opp !== opp || patMode !== null) return;
  if (Math.random() >= PCR.db.film * pcrPerkK(pcrMe(), 'dbFilm')) return;
  const me = pcrMineB(), fm = FORM_BY[liveForm], p = fm && fm.pass != null ? fm.pass : 0.5;
  if (F.t3 && down >= 3 && F.t3n) G.hint = `${F.t3n}?`;
  else if (F.rt && me && me.man && Math.random() < PCR.db.favR) G.hint = pcrRouteName(me.man) + '?';
  else if (F.rp) G.hint = p > 0.55 ? 'PASS?' : p < 0.45 ? 'RUN?' : Math.random() < p ? 'PASS?' : 'RUN?';
  if (G.hint) pcrFirst('dbHint');
}
function pcrDbGrPlay(G, n, mk) {   // (pcrGrPlay) a defensive back's marks, off his PST line and what pcrDbTick saw
  const D = PCR.db, thrown = G.thSep >= 0, tg = n('ctg') > 0 && G.thMine;   // (a catch on a man who was not his job is not his)
  if (G.jamRes === 'jam') mk('jam'); else if (G.jamRes === 'clean') mk('jamLost');
  const near = !tg && G.catchD != null && G.catchD <= D.nearYd, me = pcrMineB();   // (a catch beside him on a man who is not his job)
  if (near && G.job !== 'RUSH') mk('near');
  else if (thrown && !tg && G.job !== 'RUSH' && (G.job === 'ZONE' || G.thSep <= D.tightYd) && (G.catchD == null || G.catchD > D.nearYd)) mk('tight');
  if (me && me.hsPid === runPid) mk('hitStk');
  if (me && me.tipPid === runPid) mk('tip');
  if (me && me.panPid === runPid) mk('pancaked'); else if (G.blk && G.tkYd != null && G.tkYd >= D.blockYd && isRunPlay) mk('blocked');
  if (tg && n('crc') > 0) { if (G.thBust) { mk('bust'); G.to++; } else if (n('cyd') >= D.deepYd) { mk('deep'); G.to++; } else mk('given'); }
  else if (tg && G.thBust) mk('bust');
  if (tg && n('ctd') > 0) pcrGrTo('td', 1);
  for (let i = n('pd'); i > 0; i--) mk('pbu');
  for (let i = n('ic'); i > 0; i--) mk('pick');
  if (n('dt') > 0) pcrDbBig();
  if (n('tk') + n('ta') > 0) mk(G.tkYd != null && G.tkYd <= D.shortYd ? 'tkShort' : 'tk');
  for (let i = n('ff'); i > 0; i--) mk('ff');
  for (let i = n('mtk'); i > 0; i--) mk('miss');
  if (G.flag) mk('flag');
}
function pcrDbBig() {   // a score of his own (a pick-six, a scoop and score): a full letter up, the mirror of pcrGrTo
  const G = pcr.g, R = PCR.gr; if (!G || pcr.col || !pcrGameOn()) return;
  const gr = G.gr || (G.gr = { v: 0, a: 0, sub: {} }); gr.to = (gr.to || 0) - R.to.pts; pcrTrust(R.to.pts * R.to.trust); grsMark(R.to.pts);
}
// reputation: the CPU QB's extra look at the man he covers (DEF.userZone) falls toward PCR.db.rep.floor as his season grade climbs (QBs stop testing him)
function pcrDbRepK() { const a = pcr && pcrGpaAvg(), R = PCR.db.rep; return a == null ? 0 : Math.max(0, Math.min(1, (a - R.mid) / (R.top - R.mid))); }
const pcrDbLook = () => pcr && pcr.col ? PCR.college.dbLook : 1;   // (college reads no pro grades: the full look, x dbLook)
const pcrDbRep = z => pcrDbOn() ? (z + (PCR.db.rep.floor - z) * pcrDbRepK()) * pcrDbLook() : z;
const pcrDbSide = (d, r) => pcrDbMe(d) && (r.y < MID) === (d.y < MID) ? PCR.db.sideK * pcrDbLook() : 0;   // (the CPU QB's lean toward his side of the field)
const pcrDbRepLv = () => { const k = pcrDbRepK(); return k >= 0.7 ? 2 : k >= 0.3 ? 1 : 0; };
const PCR_DB_REP = ['QBS TEST YOU', 'QBS RESPECT YOU', 'QBS AVOID YOU'];
function pcrDbRepGame() {   // (pcrGameDone) a new reputation level is news: the Post
  const lv = pcrDbRepLv(), was = pcr.repLv || 0; if (lv === was) return; pcr.repLv = lv;
  const me = pcrMe(); if (lv > was && me) pcrPostAdd(lv >= 2 ? `Nobody Throws At ${me.short}` : `QBs Learn ${poss(me.short)} Name`, lv >= 2 ? 'Quarterbacks look the other way now. His side of the field is closed.' : 'Fewer balls come his way. The tape says why.');
}
function pcrDbJobName(me) {   // the call card's head: MAN: #84, ZONE: DEEP THIRD, BLITZ
  if (me.blitz) return 'BLITZ';
  if (me.man) return `MAN: #${me.man.num || ''}`;
  const z = me.zone; if (!z) return 'READ IT';
  const sk = DEF_CALLS[coverage] && DEF_CALLS[coverage].sk;
  if (z.deep) return Math.abs(z.y - MID) < 4 * YD ? 'ZONE: DEEP MIDDLE' : sk === 'c2' || sk === 'c6' ? 'ZONE: DEEP HALF' : sk === 'c4' ? 'ZONE: DEEP QUARTER' : 'ZONE: DEEP THIRD';
  return Math.abs(z.y - MID) > 9 * YD && z.d <= 7 ? 'ZONE: FLAT' : z.d <= 8 ? 'ZONE: HOOK' : 'ZONE: CURL';
}
const pcrDbCardUp = () => pcrDbOn() && state === 'pre' && !fourthPending && patMode === null && !(rec && rec.replaying) && !!pcrMineB();
function pcrDbCardDraw() {   // (08 draw, beside the call cards) the coordinator's call before the snap, the film hint over their formation
  if (!pcrDbOn() || (rec && rec.replaying)) return;
  const G = pcr.g, me = pcrMineB(); if (!G || !me) return;
  const z = camZ(), sx = (x) => W / 2 + MIRROR * (x - camX) * z, sy = y => viewCenterY() + (y - camY) * z;
  if (state === 'pre' && G.hint && qb) { ctx.save(); ctx.font = `bold ${Math.round(22 * Math.max(0.8, z))}px ${HAND_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(40,34,20,0.85)'; ctx.fillText(G.hint, sx(qb.x - 3 * YL), sy(qb.y) - 30 * z); ctx.restore(); }
  if (!pcrDbCardUp()) return;
  const N = PCR_NOTE.db, job = pcrDbJobName(me), call = covShow(coverage), film = G.hint ? 'FILM: WATCH THE FORMATION' : '';
  if (N.job !== job || N.call !== call || N.film !== film) {
    N.job = job; N.call = call; N.film = film; N.sig = '';
    const rows = [[job, 'head'], [`CALL: ${call}`, '']];
    if (film) rows.push([film, 'film']);
    rows.push(['TRUST', 'bar']);
    pcrNoteSet(N, N, rows);
  }
  PCR_STACK.y = pcrNoteDraw(N, pcrNoteX());
}
// --- player career: route running
// WASD = where he goes, E = how (technique), the stiff-arm key = his hands. Read for your Career receiver only (PRR.r), every step, from the held direction
// (defDir: keys or the stick) and the presses pcrWrKey notes; everything they start is the route code's own: relStep's releases (REL_MOVES), routeCut's
// breaks, topFake / topStutter, dblCheck / dblGo, the RIP odds, flagCall. Directions are tokens relative to him: 0 downfield, 1 down-inside, 2 inside,
// 3 back-inside, 4 back, 5 back-outside, 6 outside, 7 down-outside. A future RB Career reads the same tokens with its own release table.
const PRR = { r: null, pid: -1, tok: -1, tk: [-1, -1, -1, -1], tn: 0, eT: -9, eNew: false, eUsed: -9, eAl: -1, stT: -1, uRel: false, ph: 0, phT: 0, phX: 0, phY: 0, phDx: 0, phDy: 0,
  phCos: 1, phSq: 0, phLate: false, phV: 0, cutTok: -1, cutT: -9, cutN: 0, fol: false, folTok: -1, pend: -1, pendT: -9, pendX: 0, pendY: 0, pendA: 0,
  qh: false, qT: -9, qDone: false, qCd: -9, hfT: -9, hfAt: -9, hfWas: false, pushed: false, pushRem: 9, pushD: null, pushK: 1, jamFx: false, pushY: 0, segD: 0, segX: 1, segY: 0, lastRel: '', qTok: -1, qX: 0, qY: 0, lDx: 1, lDy: 0, dnT: -9 };
const pcrRrMe = r => r === PRR.r && PRR.pid === runPid && pcrWrAny();   // (05: the route code leaves this man's rip to his E)
function pcrRrTick() { const r = pcrWrAny() ? pcrMineR() : null; PRR.r = r; if (r && PRR.pid !== runPid) pcrRrNew(); }   // (pcrWrTick / pcrWrDrillTick, before the players move)
function pcrRrNew() {   // a new play: the buffer and every phase start over
  const P = PRR; P.pid = runPid; P.tok = -1; P.tn = 0; P.eT = -9; P.eNew = false; P.eUsed = -9; P.eAl = -1; P.stT = -1; P.uRel = false; P.ph = 0; P.cutTok = -1; P.cutT = -9; P.cutN = 0;
  P.fol = false; P.folTok = -1; P.pend = -1; P.qh = false; P.qT = -9; P.qDone = false; P.qCd = -9; P.hfT = -9; P.hfAt = -9; P.hfWas = false; P.pushed = false; P.pushRem = 9; P.pushD = null; P.pushK = 1;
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
const PCR_RR_KEY = 'KeyF', PCR_RR_HAND = 'KeyR';   // route running: F = the release / the cut, R = the hands move (before the snap R is your route); CALL FOR IT = E
function pcrRrKey(code) {   // (pcrWrKey) a press, noted for this step's read
  const P = PRR; if (P.pid !== runPid) pcrRrNew();
  if (code === PCR_RR_KEY) { P.eT = clock; P.eNew = true; P.tn = 0; for (let i = 0; i < 4; i++) P.tk[i] = -1; if (P.tok >= 0) pcrRrPush1(P.tok); }
}
// one step of your receiver (updateReceiver, in place of the route code): true = this step moved him (steered, his own release, a cut's phase)
const pcrAirMine = r => state === 'flight' && !!r && tgt === r && r.src === pcrMe();   // (the pass in the air is his)
const pcrAirDir = () => dirFrom(dkeys.ArrowUp, dkeys.ArrowDown, dkeys.ArrowLeft, dkeys.ArrowRight);   // (05 updateReceiver: his ball in the air, W A S D pick the catch (flightAction), only the arrows / the phone's stick steer)
const pcrAirStick = () => pcrWrAny() && pcrAirMine(tgt);   // (14 stickOn: the stick stays on while his ball is in the air, swipes pick the catch)
function pcrRrStep(r, dt, cap) {
  if (!pcrWrAny() || !PCR_LIVE.has(state) || r.src !== pcrMe()) return false;
  const P = PRR; if (P.r !== r) P.r = r; if (P.pid !== runPid) pcrRrNew();
  const G = pcrWG(), pre = state === 'drop' || state === 'pocket', d = defDir();
  pcrRrQ(r, d, pre);
  if (pcrWrHas()) return false;
  if (state === 'flight' && tgt === r) return false;   // (a ball thrown to him: updateReceiver runs him to it like a franchise target; WASD only picks the catch)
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
  r.ripTries++; r.ripAt = clock + RIP.gap; pcrTutDid('relGo');   // (against a press, his first F off the line is the rip: the tutorial's release)
  const inS = Math.sign(MID - r.y) || 1, lev = Math.sign((j.y - r.y) * inS), way = s || g, K = PCR.rr.rip;
  const odds = Math.min(RIP.max, RIP.base * rm(r, 'str', 'jam') * rm(r, 'agi', 'jamEvade') / (rm(j, 'str', 'jam') * jamBody(r, j))) * (way && way === -lev ? K.with : way && way === lev ? K.into : 1);
  setRelFx(r, kind, 0.3, way * inS);
  if (Math.random() < odds) {
    r.jamUntil = clock; r.slow = Math.min(r.slow, JAM.after * RIP.slow);
    j.stickUntil = Math.min(j.stickUntil || 0, clock + RIP.stick); j.jamWon = false;
    if (kind === 'swim') r.swimLeft = DL_SWIM.anim;
    r.jamFall = null; r.jamTrip = 0;
    popup(r, REL_MOVES[kind].name, '#7fe3ff', undefined, true);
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
  let k = r.leg; while (k < R.length - 1 && R[k][0] < r.x - 0.5 * YL && R[k + 1][0] >= R[k][0]) k++;   // (a corner behind him is passed only while the route still runs downfield: a curl's top stays his break once he is past it)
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
  if (Math.hypot(r.x - R[0][0], r.y - R[0][1]) <= pcrGrRoute() * YD * 1.5 && (ax * dx + ay * dy) / l > 0.7) G.grRd = 0;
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
    popup(r, 'HANDS OFF', '#7fe3ff', undefined, true);
  } else setRelFx(r, 'swatLost', 0.35);
}
function pcrRrPush(r, big) {   // the push-off, timed to the catch point
  const P = PRR, rem = (1 - ball.p) * ball.T; P.pushed = true; P.pushRem = rem; P.qDone = true;   // (pushRem: flight s left at the push, PRACTICE's push lesson)
  let d = null, bd = PCR.rr.pop.reach * YD;
  for (let i = 0; i < back7.length; i++) { const o = back7[i]; if (o.action) continue; const q = dist(o, r); if (q < bd) { bd = q; d = o; } }
  if (!d) { setRelFx(r, big ? 'push' : 'pop', 0.35); return; }
  const tl = pcrTutLive(); if (tl) big = false; else if (rem > PCR.rr.full.early) big = true;   // (contact with the ball still far away: the shove that gets flagged)
  const C = big ? PCR.rr.full : PCR.rr.pop, side = Math.sign(d.y - r.y);
  setRelFx(r, big ? 'push' : 'pop', 0.35, side);
  if (!tl && !big && zpt(d, 'str') + zpt(d, 'cov') - 2 * zpt(r, 'str') > PCR.rr.pop.ride) { popup(d, 'RODE IT', '#ffb36b', undefined, true); return; }   // (a strong, sharp man rides through the forearm)
  const g = dist(d, r) || 1, ux = (d.x - r.x) / g, uy = (d.y - r.y) / g, sep = C.yd * rm(r, 'str', 0.1) * (rem <= PCR.rr.q.pushWin ? 1 : 0.7);
  d.biteUntil = clock + C.t; d.biteV = { x: ux * sep * YD / C.t, y: uy * sep * YD / C.t };
  if (big) { reelQuiet = true; try { if (Math.random() < C.floor) startReel(d, 'jukeAnkles', r); else routeStumble(d, r); } finally { reelQuiet = false; } }
  P.pushD = d; P.pushK = C.contest; r.speed *= C.cost; r.svx = (r.svx || 0) * C.cost; r.svy = (r.svy || 0) * C.cost;
  const flag = !tl && opiPush(r, d, big);   // (PRACTICE: a push-off always works and never draws a flag)
  pcrGrMark(flag ? 'opi' : 'push');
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
// the mirror block (tunables PCR.mir): while your man is locked on his defender, the defender goes left or right (up / down the screen) again and again. Steer
// the same way inside the window = you stay in front of him and shove him back; PCR.mir.need right reads put him on his back, PCR.mir.miss wrong ones let him by.
// PMB = this block: d (his man), way (+1 down the screen / -1 up, 0 = between moves), t0 / t1 (the move's window), hit / miss, vx / vy = how his man moves (05 reads them)
const PMB = { pid: -1, d: null, way: 0, t0: 0, t1: 0, hit: 0, miss: 0, vx: 0, vy: 0, shT: -9, res: '', resT: -9, held: 0 };
function pcrMirOff() { const P = PMB; P.d = null; P.way = 0; P.vx = P.vy = 0; }
function pcrMirTick(b) {   // (the Career ticks: a receiver's or a back's own man, every step)
  const P = PMB, M = PCR.mir; if (P.pid !== runPid) { P.pid = runPid; pcrMirOff(); P.hit = P.miss = 0; }
  let d = null; if (b && !b.action && PCR_LIVE.has(state) && !pcrWrHas()) for (let i = 0; i < back7.length + dl.length; i++) { const q = i < back7.length ? back7[i] : dl[i - back7.length]; if (q.blockers && q.blockers.length === 1 && q.blockers[0] === b && !q.action && q.engaged && clock < q.blockUntil && dist(q, b) < BLOCK_RANGE * 1.6) { d = q; break; } }
  if (!d) { pcrMirOff(); return; }
  if (P.d !== d) { P.d = d; P.hit = P.miss = 0; P.way = 0; P.t1 = clock + M.first; P.vx = P.vy = 0; }
  d.blockUntil = Math.max(d.blockUntil, clock + 0.1);   // (he is on him until the reads decide it)
  if (clock > P.shT) { P.vx = 0; P.vy = 0; }
  const D = defDir(), h = D && Math.abs(D.y) > 0.35 ? Math.sign(D.y) : 0;
  if (!P.way) { if (clock >= P.t1) { P.way = Math.random() < 0.5 ? 1 : -1; P.t0 = clock; P.t1 = clock + M.win; } return; }
  if (h === P.way) {   // a right read
    P.hit++; P.res = 'hit'; P.resT = clock; P.way = 0; P.t1 = clock + M.gap; P.shT = clock + M.shoveS; P.vx = M.shove * YD; P.vy = 0; d.blockUntil = clock + M.hold;
    if (P.hit >= M.need) { pcrMirOff(); tryPancake(b, d, null, true); }
    return;
  }
  P.vy = P.way * M.side * YD; P.shT = P.t1;
  if (clock < P.t1) return;
  P.miss++; P.res = 'miss'; P.resT = clock; P.way = 0; P.t1 = clock + M.gap;
  if (P.miss >= M.miss) { d.blockUntil = clock; pcrMirOff(); popup(b, 'BEAT', '#ff9f1c', undefined, true); }
}
function pcrMirDraw() {   // (pcrRingDraw, world space) the way he goes as a big pencil arrow beside him with its key (a phone: the arrow), closing as the time runs; a pip for every right read
  const P = PMB, d = P.d; if (!d || P.pid !== runPid) return;
  const x = d.x - 46 * MIRROR, y = d.y - 10, M = PCR.mir;
  ctx.save(); ctx.translate(x, y); ctx.scale(MIRROR, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < M.need; i++) { ctx.beginPath(); ctx.arc(-18 + i * 18, 62, 6, 0, Math.PI * 2); ctx.fillStyle = i < P.hit ? '#5cd65c' : 'rgba(255,255,255,0.55)'; ctx.fill(); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2; ctx.stroke(); }
  if (P.way) {
    const u = Math.max(0, Math.min(1, (P.t1 - clock) / M.win)), w = P.way;
    ctx.beginPath(); ctx.arc(0, 0, 28 + 26 * u, 0, Math.PI * 2); ctx.strokeStyle = u > 0.35 ? '#ffd23f' : '#ff7a5a'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, w * 46); ctx.lineTo(-13, w * 28); ctx.lineTo(13, w * 28); ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b1b1b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 28px monospace';
    if (!coldTouch()) ctx.fillText(w < 0 ? 'W' : 'S', 0, 1); else { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -w * 11); ctx.lineTo(0, w * 11); ctx.moveTo(-8, w * 3); ctx.lineTo(0, w * 11); ctx.lineTo(8, w * 3); ctx.stroke(); }
  } else if (clock - P.resT < 0.3) { ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fillStyle = P.res === 'hit' ? 'rgba(92,214,92,0.85)' : 'rgba(255,90,74,0.85)'; ctx.fill(); }
  ctx.restore();
}
// --- player career: the play's art
// The coach calls run or pass before the snap (a receiver's computer QB: ai.pre, read by aiPre; a QB: pcr.g.call). A run shows a coach's whiteboard
// instead of route art: the carrier's bold arrow through the called gap (rb.runLane) to a few yards past the line, every tight end / fullback a thin
// line to his RBP_PLAYS man ending in a T bar (a lead blocker curls through the hole first, a climb gets a small second hop), each wide receiver to
// the nearest defensive back on his side (a slot cracks inside on a safety / backer); no art for the linemen. Built in the step before the snap
// (every PCR.art.every s), frozen at the snap: the live play shows only his own line. Lines live in one flat array (PCR_ART.L, PCR_ART_N numbers a line).
const PCR_CALL_TXT = { px: 32, lw: 7 };   // a Career back's RUN / PASS under his ring before the snap: font px, outline width
const PCR_ART_N = 10;   // own, x0, y0, via x, via y (NaN = none), x1, y1, next x, next y (NaN = none), his number (the pencil's seed)
const PCR_ART = { run: false, t: -1e9, key: null, chk: null, n: 0, L: new Float64Array(16 * PCR_ART_N), cn: 0, C: new Float64Array(16), job: '', mine: -1 };
function pcrSetCall(run) {   // the ONE place a computer QB's call is written (first call, GIVE ME THE BALL, an audible): a back split out cannot take a handoff, so that look is always a pass; art, job and note are made again from it
  ai.pre = !!run && !rb.split; PCR_ART.t = -1e9; PCR_ART.chk = null; PCR_JOB.n = -1; return ai.pre;
}
function pcrPlayRun() {   // the coach's call before the snap is a run
  { const tp = pcrTutPlay(); if (tp && patMode === null && !fourthPending && !rb.split) return tp === 'run'; }   // (a camp / tutorial rep: its own scripted call, so RUN / PASS under the back is the truth, game or not)
  if (pcrRbDrill()) { const d = pdrDrill(); return !!d && d.play === 'run' && !rb.split; }   // (a Career back's drill: its own call, the art follows it)
  if (!pcrGameOn() || patMode !== null || fourthPending || rb.split) return false;
  if (pcrMain('THROW')) return !!pcr.g.call && !!pcr.g.call.run;   // (a QB's call can still change before the snap: Q waves off a run)
  const j = pcrJob(); return j === 'BLOCK' || j === 'CARRY';   // (anyone else: his job on the computer QB's call)
}
const PCR_CAM_PT = { x: 0, y: 0, who: null };
function pcrCamMan() {   // (cam2Shot's keeper) a non-QB Career player off the ball: a spot PCR.cam.ahead yd in front of him stays in frame, he wins over the ball / QB; his own ball = the carrier camera
  if (!pcrGameOn() || pcrMain('THROW') || pcrWrHas() || kickoffPlay) return null;
  const r = pcrMineR() || (state === 'kick' ? pcrExitMan() : null); if (!r) return null;
  PCR_CAM_PT.x = r.x + PCR.cam.ahead * YD; PCR_CAM_PT.y = r.y; PCR_CAM_PT.who = r; return PCR_CAM_PT;
}
const pcrArtKey = () => pcrMain('THROW') ? pcr.g.call : ai;   // (the play the art belongs to: the QB's call object, a receiver's computer QB's ai)
const pcrArtLive = () => PCR_ART.run && PCR_ART.key === pcrArtKey() && pcrPlayRun();   // (run art built for THIS play's run call: never a cache from the last play)
const pcrRunArtOn = () => (pcrGameOn() || pcrRbDrill()) && state === 'pre' && pcrArtLive() && !(rec && rec.replaying);
function pcrCallReady() {   // the coach's call for this snap is settled (the art and the call card show only then, once): a call made, and for a run its lane and art built
  if (!pcrGameOn()) return true;
  const run = pcrMain('THROW') ? !!pcr.g.call && !!pcr.g.call.run : !!ai && ai.pre === true;
  if (pcrMain('THROW') ? !pcr.g.call : !ai || ai.pre == null) return patMode !== null || fourthPending;   // (a try / 4th down: no Career call to wait for)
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
  const G = pcr.g, me = pcrMain('THROW') ? qb : pcrMineR();
  if (me && G) { G.sx = me.x; G.sy = me.y; }   // (a drill outside a game week has no game state: no snap spot to keep)
  if (!pcrMain('THROW') && !pcrRbDrill() && ai && !ai.snapped && ai.pre == null && patMode === null && !fourthPending && !fmBusy()) pcrSetCall(pcrRbWants());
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
function pcrBallX() {   // (08 draw, world space) a pencil X where a ball thrown to him comes down, shrinking as it arrives; over the shoulder: a small arrow for the shoulder
  if (state !== 'flight' || !ball || !tgt || typeof pcr === 'undefined' || !pcr || !pcrIsMe(tgt, pcrMe())) return;
  const T = PCR.track, f = Math.max(0, Math.min(1, ball.p || 0)), s = T.x * (1 - 0.6 * f), x = ball.tx, y = ball.ty + FOOT, j = () => (Math.random() - 0.5) * 1.6;
  ctx.save(); ctx.strokeStyle = PCR.game.hl; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - s + j(), y - s * 0.5 + j()); ctx.lineTo(x + s + j(), y + s * 0.5 + j()); ctx.moveTo(x + s + j(), y - s * 0.5 + j()); ctx.lineTo(x - s + j(), y + s * 0.5 + j()); ctx.stroke();
  const hv = Math.hypot(tgt.vx || 0, tgt.vy || 0), bx = ball.tx - ball.fx, by = ball.ty - ball.fy, bl = Math.hypot(bx, by) || 1;
  if (hv > YD && (bx * tgt.vx + by * tgt.vy) / (bl * hv) > 0.5) {   // (thrown the way he runs: over a shoulder, the side the ball comes from)
    const hx = tgt.vx / hv, hy = tgt.vy / hv, sd = Math.sign(hx * (ball.fy - tgt.y) - hy * (ball.fx - tgt.x)) || 1, px = -hy * sd, py = hx * sd, ex = x + px * s * 1.8, ey = y + py * s * 0.9;
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + px * s * 0.9, y + py * s * 0.45); ctx.lineTo(ex, ey);
    ctx.moveTo(ex, ey); ctx.lineTo(ex - px * 6 + hx * 5, ey - py * 3 + hy * 2.5); ctx.moveTo(ex, ey); ctx.lineTo(ex - px * 6 - hx * 5, ey - py * 3 - hy * 2.5); ctx.stroke();
  }
  ctx.restore();
}
function pcrKeepTick(me, dt) {   // (pcrWrTick, the step) the man he blocks this play: the snap's assignment, kept; b.assign may follow contact for the block code, this does not
  if (me.pcrKeepP !== runPid) { me.pcrKeepP = runPid; me.pcrKeep = null; me.pcrSwT = 0; me.pcrSwTo = null; me.pcrKeepT0 = -9; }
  if (!PCR_LIVE.has(state) || pcrWrHas() || !(isRunPlay || pcrBlocking(me) || pcrArtLive())) return;
  const M = PCR.blk, c = runner; let k = me.pcrKeep;
  if (k && (k.action === 'down' || (c && c !== me && c.x > k.x + YL && k.blockers && k.blockers.length && k.blockers.indexOf(me) < 0) || k.x < (c ? c.x : los) - M.gone * YL)) k = null;   // (down, a teammate has him and the carrier is past, out of the play)
  if (k) {   // (a deliberate switch: held toward another man for switchS s)
    const d = defDir(); let to = null;
    if (d) { let bc = Math.cos(M.ang * Math.PI / 180), dl0 = Math.hypot(d.x, d.y) || 1;
      for (let i = 0; i < back7.length + dl.length; i++) { const q = i < back7.length ? back7[i] : dl[i - back7.length]; if (q === k || q.action === 'down') continue; const dx = q.x - me.x, dy = q.y - me.y, l = Math.hypot(dx, dy); if (l < 1e-6 || l > M.switchYd * YD) continue;
        const cs = (dx * d.x + dy * d.y) / (l * dl0), kx = k.x - me.x, ky = k.y - me.y, kl = Math.hypot(kx, ky) || 1; if (cs > bc && cs > (kx * d.x + ky * d.y) / (kl * dl0)) { bc = cs; to = q; } } }
    if (to && to === me.pcrSwTo) { me.pcrSwT += dt; if (me.pcrSwT >= M.switchS) { k = to; me.pcrSwT = 0; me.pcrSwTo = null; } } else { me.pcrSwTo = to; me.pcrSwT = 0; }
  } else { const a = me.assign; k = me.pcrKeep == null && a && (back7.indexOf(a) >= 0 || dl.indexOf(a) >= 0) && a.action !== 'down' ? a : pcrBlockPick(me); }   // (the snap's man, else today's nearest-between pick, then held)
  if (k !== me.pcrKeep) { if (k && me.pcrKeep) me.pcrKeepT0 = clock; me.pcrKeep = k; if (k && pcr.g && pcr.g.grS) pcr.g.grAs = k; }   // (the grade judges against the kept man)
}
function pcrBlockPick(me) {   // the nearest free defender between him and the carrier inside PCR.art.range
  const c = runner; if (!c || c === me) return null;
  let best = null, bd = PCR.art.range * YD;
  for (let i = 0; i < back7.length + dl.length; i++) { const d = i < back7.length ? back7[i] : dl[i - back7.length]; if (d.action === 'down' || (d.blockers && d.blockers.length)) continue;
    if ((d.x - me.x) * (c.x - me.x) + (d.y - me.y) * (c.y - me.y) < 0 && dist(d, c) > dist(me, c)) continue;   // (not between him and the carrier)
    const q = dist(me, d); if (q < bd) { bd = q; best = d; } }
  return best;
}
function pcrBlockTgt(me) {   // the man he should block now (read-only: the art, the ring, the magnet): the kept man, else his assignment, else the nearest-between pick
  if (me.pcrKeepP === runPid && me.pcrKeep) return me.pcrKeep;
  const a = me.assign; if (a && (back7.indexOf(a) >= 0 || dl.indexOf(a) >= 0) && a.action !== 'down') return a;
  return pcrProt(me) ? pcrProtPick(me, null) : pcrBlockPick(me);
}
const pcrProt = me => me === rb && !isRunPlay && !!(rb.protect || rb.passBlock) && state !== 'flight';   // (a Career back kept in to block for the pass)
function pcrProtPick(me, d) {   // the rusher he should take: a blitzer first, then the nearest free man; d = a held direction: only a man that way
  let best = null, bs = -1e9;
  for (let i = 0; i < dl.length + back7.length; i++) { const r = i < dl.length ? dl[i] : back7[i - dl.length]; if (r.action || !(r.blitz || i < dl.length)) continue;
    const dx = r.x - me.x, dy = r.y - me.y, l = Math.hypot(dx, dy) || 1, c = d ? (dx * d.x + dy * d.y) / l : 1; if (c < 0.3 || (d && l > 12 * YD)) continue;
    const taken = r.engaged && !(r.blockers && r.blockers.indexOf(me) >= 0), s = c * 2 - l / YD * 0.15 + (r.blitz ? 2 : 0) - (taken ? 1.5 : 0); if (s > bs) { bs = s; best = r; } }
  return best;
}
function pcrBlockLive(me) {   // (world space, the live play while he blocks) a hashed pencil line from his feet to his man, the block mark and the target ring
  const d = pcrBlockTgt(me); if (!d) return;
  const off = FOOT - 2, hl = PCR.game.hl, sd = (me.num | 0) * 17 + 5, K = PCR.art;
  ctx.save(); ctx.strokeStyle = hl; ctx.lineWidth = K.wMine; ctx.lineCap = 'round';
  ctx.beginPath(); penDashLine(me.x, me.y + off, d.x, d.y + off, sd, OVL_DASH.dash, OVL_DASH.gap, OVL_DASH.amp); ctx.stroke();
  pcrArtT(me.x, me.y + off, d.x, d.y + off);
  penEllipse(d.x, d.y + FOOT, K.ring, K.ring * 0.5, sd + 3); ctx.stroke();
  { const f = me.pcrKeepP === runPid ? 1 - (clock - me.pcrKeepT0) / PCR.blk.flickS : 0; if (f > 0) { const r = K.ring * (1.2 + 0.6 * f); ctx.lineWidth = K.wMine * f; ctx.beginPath(); ctx.moveTo(d.x - r, d.y + FOOT - r * 0.5); ctx.quadraticCurveTo(d.x, d.y + FOOT - r * 0.9, d.x + r, d.y + FOOT - r * 0.3); ctx.stroke(); } }   // (a new man: a quick pencil flick over him)
  ctx.restore();
}
let pcrRingN = 0;   // (painted frames with your ring: the checks read it)
const pcrIsMe = (p, you) => !!p && !!you && p.src === you;   // (this body is your Career player, game or drill)
function pcrRingDraw(carrierNow) {   // (08 draw, world space) the yellow ring is always on your Career player: before the snap (a receiver: the QB's PASS circle is his) and every live state; a receiver's route stays drawn through the live play
  if ((rec && rec.replaying) || (ONL.on)) return;
  const pre = state === 'pre', live = PCR_LIVE.has(state) || state === 'kickoff' || state === 'punt';
  if (!(pre || live) || (pre && (fourthPending || patMode === 'choose' || (pcrMain('THROW') && !pcrDrillOn())))) return;   // (a QB's own drill / rep rings him before the snap too)
  const r = pcrMineR();
  const you = pcrMe() || (pcrDrillOn() ? PDR.hero : null);   // (the combine's player is no roster entry yet: the drill's hero)   // (games and drills: pcrMineP is false in a drill, which left the ring off his reps)
  const me = pcrIsMe(qb, you) ? qb : r || (pcrIsMe(runner, you) ? runner : null) || (pcrIsMe(carrierNow, you) ? carrierNow : null) || (kickoffPlay && pcrIsMe(rb, you) ? rb : null);   // (a kick return: the returner is you before the catch too)
  if (!me) return;
  const c = PCR.game.hl;
  if (!pre && PCR_LIVE.has(state) && !pcrWrHas()) { if (me === r && r === rb && isRunPlay && runner !== r) { /* (a Career back before the exchange: the gap was on the art) */ } else if (me === r && (isRunPlay || pcrArtLive() || pcrBlocking(r) || pcrProt(r))) { pcrBlockLive(r); pcrMirDraw(); }   /* (a called run before the hand-off is a run too: never a flash of his pass route) */ else if (me === qb && pcrRunCall() && state === 'run' && runner !== qb) pcrBlockLive(qb); else if (me === r) { const G = pcrWG(); drawRoute(me, c, G.sx, G.sy); } }   // (blocking: a live line to the man he should block now; else his route as it was at the snap)
  if (pre && me === rb && pcrMain('CARRY') && !pcrPlayRun()) { if (rb.passBlock) pcrBlockLive(me); else if (rb.route && rb.path && rb.path.length) drawRoute(me, c); else pcrBlockLive(me); }   // (a Career back on a pass call: his route before the snap, or his block when he stays in)
  if (!ringFree(me)) return;
  ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 5; penRingHatch(me.x, me.y + FOOT, PICK_R * 0.85, PICK_R * 0.42, c, 23); penEllipse(me.x, me.y + FOOT, PICK_R * 0.85, PICK_R * 0.42, 23); ctx.stroke(); ctx.restore();
  if (pre && me === rb && pcrMain('CARRY')) { const run = pcrPlayRun(), word = run ? 'RUN' : rb.passBlock || rb.protect ? 'BLOCK' : 'PASS'; ctx.save(); ctx.font = `bold ${PCR_CALL_TXT.px}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = PCR_CALL_TXT.lw; ctx.strokeStyle = '#1b1b1b'; ctx.fillStyle = run ? '#5cd65c' : word === 'BLOCK' ? '#ffffff' : '#ffd63f'; const ty = me.y + FOOT + PICK_R * 0.5; ctx.translate(me.x, ty); ctx.scale(MIRROR, 1); ctx.strokeText(word, 0, 0); ctx.fillText(word, 0, 0); ctx.restore(); }   // (a Career back reads the call here: RUN, PASS or BLOCK under his ring)
  pcrRingN++;
}
function pcrPlace(slots, picks, def) {   // (placeRoster, your team) a receiver in this snap's personnel lines up at the top wide receiver spot (smallest world y); in a key drive he is in every snap's personnel; a back the committee puts in takes the back's spot; def = your team on defense: a Career defender is in every snap's (a corner or a safety, never a backer), at the top spot of his group; pcrDbSit sits him a drive at a time
  if (def) {
    if (!pcr || !pcrMain('COVER') || LG_SAND) return;
    const me = pcrMe(), w = pcrWant(); if (!me || isOut(me) || (picks.indexOf(me) >= 0 && !w)) return;
    const grp = w && w.spot || me.group, R = w && w.side === 'R';   // (DEMAND A POSITION: his spot, and the top / bottom one of it)
    let best = -1; for (let i = 0; i < slots.length; i++) { const p = slots[i][0]; if (p && slots[i][1] === grp && (grp === 'CB' ? p === cbT || p === cbB : grp === 'S' ? p === sT || p === sB : true) && (best < 0 || (R ? p.y > slots[best][0].y : p.y < slots[best][0].y))) best = i; }
    const at = picks.indexOf(me); if (best < 0 || at === best) return;
    if (at >= 0) picks[at] = slots[at][1] === slots[best][1] ? picks[best] : null;   // (his old spot goes to the man he displaces, or a bench man of its group)
    picks[best] = me;
    return; }
  if (pcrWrOn() && pcrMain('CARRY') && pcr.g) {   // (a back: the committee's snap at tailback, else the coach may line him up at fullback)
    const me = pcrMe(); if (!me || isOut(me)) return;
    const at = picks.indexOf(me), tb = slots.findIndex(s => s[0] === rb), fb = slots.findIndex(s => s[0] && s[0] !== rb && s[0].fb);
    if (pcrRbIn()) { if (tb >= 0 && at !== tb) { if (at >= 0) picks[at] = picks[tb]; picks[tb] = me; } return; }
    if (fb >= 0 && at !== fb && ((pcrWant() || {}).spot === 'FB' || pcrRbFbRoll())) { const old = picks[fb]; picks[fb] = me; if (at >= 0) picks[at] = (ROSTER[season.team] || []).find(q => q.group === 'RB' && q !== me && !isOut(q) && picks.indexOf(q) < 0) || old; }   // (his tailback spot goes to the next back)
    return; }
  if (!pcrWrOn() || !pcrMain('ROUTE')) return;
  const me = pcrMe(); if (!me || isOut(me)) return;
  const at = picks.indexOf(me); if (at < 0 && !pcr.col) return;
  let best = -1, alt = -1;
  for (let i = 0; i < slots.length; i++) {
    const p = slots[i][0], g = slots[i][1]; if (!p || !recs.includes(p)) continue;
    if (g === 'WR' && (best < 0 || p.y < slots[best][0].y)) best = i;
    if (g === 'TE' && !p.fb && (alt < 0 || p.y < slots[alt][0].y)) alt = i;
  }
  if (best < 0) best = alt;
  { const w = pcrWant(), W = []; for (let i = 0; i < slots.length; i++) if (slots[i][0] && slots[i][1] === 'WR' && recs.includes(slots[i][0])) W.push(i);   // (DEMAND A POSITION: the slot is the middle one of three or more, outside is the top / bottom one)
    if (w && W.length) { const y = i => slots[i][0].y; if (w.spot === 'SLOT' && W.length > 2) best = W.slice().sort((a, b) => Math.abs(y(a) - MID) - Math.abs(y(b) - MID))[0]; else if (w.side) best = W.slice().sort((a, b) => w.side === 'R' ? y(b) - y(a) : y(a) - y(b))[0]; } }
  if (best < 0 || best === at) return;
  const was = picks[best]; picks[best] = me; if (at >= 0) picks[at] = was;
}
function pcrKeysToK() {   // the ball just became yours: the keys you are holding steer the catch / the run (re-owned to keys, never written)
  for (const src of ['kb', 'touch']) { const M = HELD[src]; for (const p in M) { const h = M[p]; if (h.d && !h.k) { h.k = h.d; delete h.d; } } }
  heldSync();
}
function pcrWrTick(dt) {
  if (pcrColTick()) return;
  pcrArtTick();
  const G = pcr.g, me = pcrMe();
  pcrGrTick(G, G.on ? pcrMineR() : null, dt);
  { const r = G.on || pcr.col ? pcrMineR() : null; if (r) pcrKeepTick(r, dt); pcrMirTick(r); }   // (college has no snap count: he is on for every snap)
  if (state === 'pre') {
    G.tallied = false; G.relT = null; G.brkT = null;
    if (pcrPreSim()) return;
    G.cont = false;   // (back on the field: CONTINUE's fast sim is over)
  } else if (G.snapT == null) { G.snapT = clock; G.d3 = down === 3; }
  if (state === 'pre') G.snapT = null;
  aiOffense(dt);   // (the computer QB: the call, the snap, the reads, the hand-off and the back)
  if (pcrMain('CARRY')) pcrRbTick(dt);
  pcrRrTick();
  if (PCR_TUT.live) pcrTutTick(dt);
  pcrRemTick();
  pcrFbTick(dt);
  if (pcrWrHas() && !(pcrTutLive() && state === 'flight' && !pcrTutWasdK())) { for (let i = 0; i < AI_KEYS.length; i++) HELD.ai[AI_KEYS[i]] = false; heldSync(); }   // (yours to run: the computer lets go; in PRACTICE it tracks a ball in the air for him until he steers)
  if (state === 'done' && !G.tallied) { G.tallied = true; pcrTally(G.on); pcrCallDone(); }
  const w = pcrWrWatch(); if (w && !G.watch) pcrKeysToD(); else if (!w && G.watch && pcrWrHas()) pcrKeysToK(); G.watch = w;
}
function pcrWrKey(code) {   // F / R / SPACE (keyboard, or the touch taps through tkey); true = taken
  if (!(pcrWrAny() || pcrCallDrill()) || (rec && rec.replaying) || paused) return false;
  const G = pcrWG(), t = pcrTier();
  if (pcrRbKey(code)) return true;
  if (!pcrWrAny()) { if (code !== 'KeyE' || !(state === 'pre' || pcrCfOpen())) return false; pcrCallFor(); return true; }   // (a back's route drill: only E, CALL FOR IT)
  if (code === 'KeyF' && state === 'pre') return true;   // (before the snap F does nothing: there is no route yet)
  if (code === 'Space' && state === 'pre') { pcrReady(); return true; }
  if (code === 'KeyE' && (state === 'pre' || pcrCfOpen())) { pcrCallFor(); return true; }   // (E = CALL FOR IT, before the snap and after it until the throw)
  if (code === 'KeyR' && state === 'pre') { const r = pcrMineR(); if (r && t.route && !G.routeDone) { G.routeDone = runPid; hotRoute(r); } return true; }
  if (code === PCR_RR_KEY && G.snapT != null && (state === 'drop' || state === 'pocket')) {
    const r = pcrMineR();
    if (G.relT == null && r && clock - G.snapT <= pcrRelWin(r)) G.relT = clock - G.snapT; else G.brkT = clock;
    pcrRrKey(code);
    return true;
  }
  return false;
}
function pcrSnapHeld() {   // (snap / pcrReady) a note waiting for NEXT (a PRACTICE note, a reminder / unlock, a camp's) or a held lesson other than 'ready' is up: the snap waits
  const s = pcrTutCur(); return !!(s && (s.pass === 'next' || (s.hold && s.id !== 'ready')) && pcrTutShowNow(s)) || pcrRemUp();
}
const pcrTutPass = () => pcrTutLive() && !!PCR_TUT.rep && PCR_TUT.play === 'pass' && !pcrMain('THROW');   // (ftCampPass: a PRACTICE throw gets the camp's accuracy and range)
function pcrHipRide(d, r, dt) {   // (pressMan, a push-off rep before the push) the cover man sits on his hip, a step behind and inside, matching his speed whatever his own top: tight enough that a push opens it
  if (!r || (PRR.pid === runPid && PRR.pushed) || !(state === 'drop' || state === 'pocket' || state === 'flight')) return false;
  const H = PCR.tut.hip, side = Math.sign(MID - r.y) || 1, tx = r.x - H.back * YL, ty = r.y + side * H.in * YD;
  let wx = (r.vx || 0) + (tx - d.x) * H.pull, wy = (r.vy || 0) + (ty - d.y) * H.pull; const w = Math.hypot(wx, wy), top = Math.max(H.min * YD, Math.hypot(r.vx || 0, r.vy || 0) * H.top);
  if (w > top) { wx *= top / w; wy *= top / w; }
  const ax = wx - d.svx, ay = wy - d.svy, a = Math.hypot(ax, ay), m = H.acc * YD * dt;
  if (a > m) { d.svx += ax / a * m; d.svy += ay / a * m; } else { d.svx = wx; d.svy = wy; }
  d.x += d.svx * dt; d.y += d.svy * dt; d.coverOn = r; return true;
}
// The computer QB's throws in a Career (06 aiPocket, before his own reads). Tunables PCR.qb. pcrQbCue = who he throws to this step: 'wait' = not yet, null =
// his own reads decide. A PRACTICE rep throws on its cue; a one-man drill on the break or the call, and by the sack clock whatever the coverage; a game
// answers CALL FOR IT (at once when you are open, a covered one after callForce s in college), and a college QB never holds it past hold s.
const pcrQbMissK = () => !pcr ? 1 : pcrTutLive() || !!PCB_RUN ? 0 : pcrDrillOn() && !pcrMain('THROW') ? PCR.qb.drillErr : pcr.col && pcrWrOn() ? PCR.qb.colErr : 1;   // (x every miss roll of the computer QB: aiPocket's aim and throwBall's spray)
function pcrQbSep(r) { let s = 1e9; for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (!grounded(d)) s = Math.min(s, dist(d, r)); } return s / YD; }
function pcrQbOneMan() { let m = null; const C = catchers(); for (let i = 0; i < C.length; i++) { const r = C[i]; if (r.isPasser || r.out || !r.path || !r.path.length || r.passBlock) continue; if (m) return null; m = r; } return m; }   // (the only man out in a route, or null)
function pcrQbBroke(r) {   // a beat after he is out of his break; a route with no break: once he has had time to run by his man
  if (r.leg == null || !r.path || r.path.length < 2) return clock >= PCR.qb.goS;
  if ((r.leg || 0) > Math.max(0, rrIdx(r)) || (PRR.pid === runPid && PRR.r === r && PRR.cutN > 0)) { if (ai.brkT == null) ai.brkT = clock; return clock - ai.brkT >= PCR.tut.brkS; }
  return false;
}
function pcrQbCue(heat) {
  if (!pcr || tut || pcrMain('THROW') || !ai || qb.action || ai.spike) return null;
  const Q = PCR.qb, me = pcrMain('COVER') ? null : pcrMineR(), w = me || pcrQbOneMan();
  if (w && ai.legN !== w.leg) { ai.legN = w.leg; ai.legT = clock; }
  if (w && ((w.leg > 0 && clock - ai.legT < Q.cutS) || (w.path && w.leg < w.path.length - 1 && dist(w, { x: w.path[w.leg][0], y: w.path[w.leg][1] }) < Math.hypot(w.vx || 0, w.vy || 0) * (deliverT(qb, heat) + 0.1)))) return pcrTutQb() || pcrDrillOn() ? 'wait' : null;   // (planting his cut, or about to: a ball now would beat him to the spot)
  if (pcrTutQb()) return pcrTutThrowNow() ? me || pcrQbOneMan() || null : 'wait';
  if (pcrDrillOn()) {
    const d = pdrDrill(); if (!d || d.self || d.run || d.play === 'run' || (oo && oo.play === 'run')) return null;
    const one = pcrQbOneMan(), due = PRAC_DRILL.two.hold - PRAC_DRILL.clock.early - deliverT(qb, heat);
    if (ai.sit == null) ai.sit = pcrMain('COVER') && Math.random() < Q.sitP;   // (now and then the coverage holds him to the sack clock)
    if (one) {
      const G = pcrCallDrill() ? pcrWG() : null, called = !!G && G.cf === runPid && clock >= Q.minS, broke = pcrQbBroke(one);
      if (called || (broke && pcrQbSep(one) >= Q.drillOpen) || (broke && !pcrMain('COVER')) || (clock >= due && !ai.sit)) return one;
      return 'wait';
    }
    if (me && pcrCallDrill() && me.path && me.path.length) {   // (his own drill: open or calling, it comes to him; the others only as the clock runs out on a covered man)
      const sep = pcrQbSep(me);
      if (clock >= Q.minS && ((pcrWG().cf === runPid && sep >= Q.forceSep) || (pcrQbBroke(me) && sep >= Q.callOpen) || (clock >= due && sep >= Q.forceSep))) return me;
      if (clock < due) return 'wait';
    }
    if (pdrClockOn(d) && clock >= due) { if (ai.sit) return 'wait'; const p = aiTarget(true); return p && p.r || me || null; }   // (the clock is nearly up: his best man gets a chance at it)
    return null;
  }
  if (!pcrWrOn() || !me || isRunPlay) return null;
  const G = pcr.g, col = !!pcr.col, open = me.route && me.path && me.path.length && !me.passBlock && !me.protect && !me.teBlock && !me.action && me.x > qb.x + YD && !(me.jammer && clock < (me.jamUntil || 0));
  if (open && G.cf === runPid) {
    if (ai.cfAt == null) ai.cfAt = clock;
    const age = clock - ai.cfAt, sep = pcrQbSep(me), late = clock >= (G.cfT0 > clock ? Q.minS : 0.8);
    if (late && age >= Q.react && dist(me, qb) <= maxThrow(me.x - qb.x, me.y - qb.y) * 0.95 && (sep >= (col ? Q.callOpen : Q.proOpen) || (col && age >= Q.callForce && sep >= Q.forceSep)) && !(!col && pcrPtMineLv() === 0)) return me;
  }
  if (col && clock >= Q.hold) {   // (a college QB's clock: the ball is out, never a sack in a clean pocket)
    if (open && pcrQbSep(me) >= Q.callOpen) return me;
    const p = aiTarget(true); if (p && p.r && (p.sep >= Q.forceSep || clock >= Q.hold + 0.6)) return p.r;
    if (clock >= Q.hold + 0.9) { aiThrowAway(); return 'wait'; }
  }
  return null;
}
function pcrLead(r) {   // where he will be when a ball thrown now gets there: the wind-up (deliverT) and the ball's real speed in the flight time, his route walked through its break (AL2 = the answer); true = a bullet
  const heat = pressure(); let x = r.x, y = r.y, b = true;
  PCR_LEAD_ON = r;
  try { for (let i = 0; i < 5; i++) { const d = Math.hypot(x - qb.x, y - qb.y); b = d < 13 * YL; aiLead2(r, deliverT(qb, heat) + d / passSpd(qb, d, b) * PASS_ARC.time); x = AL2.x; y = AL2.y; } } finally { PCR_LEAD_ON = null; }
  if (r.route && (r.route.brk === 'stop' || r.route.stop) && r.path && r.path.length > 1 && r.offRoute !== runPid) {   // (a route he sits down on: the ball goes to the seat, never past it)
    const E = r.path[r.path.length - 1]; AL2.x = E[0]; AL2.y = E[1]; return Math.hypot(E[0] - qb.x, E[1] - qb.y) < 13 * YL;
  }
  const v = Math.hypot(r.vx || 0, r.vy || 0), lx = AL2.x - r.x, ly = AL2.y - r.y, l = Math.hypot(lx, ly);
  if (v > PCR.qb.padV * YD && l > YD && (lx * r.vx + ly * r.vy) / (l * v) > 0.8) { AL2.x += lx / l * PCR.qb.pad * YD; AL2.y += ly / l * PCR.qb.pad * YD; }   // (at speed: a step out in front, he runs under it and never stops for it)
  AL2.x = Math.min(FIELD + ENDZONE - AI_LEAD2.endYd * YL, AL2.x); AL2.y = pdrSideOn() ? pdrSideY(r.y) : Math.max(Y_MIN + AI_LEAD2.sideYd * YD, Math.min(Y_MAX - AI_LEAD2.sideYd * YD, AL2.y));
  return b;
}
let PCR_LEAD_ON = null;   // (06 aiLead2: this man is led through his break whatever the QB's awareness)
function pcrQbFire(r, sep) {
  bulletMode = pcrLead(r);
  const dx = AL2.x - qb.x, dy = AL2.y - qb.y, a = Math.random() * Math.PI * 2, err = DEF.aimErr * (0.5 + Math.random()) * Math.hypot(dx, dy) / Math.max(0.4, rm(qb, 'acc', 'accuracy')) * CPU_OFF.aim * pcrQbMissK();
  aim = { sx: 0, sy: 0, cx: -MIRROR * (dx + Math.cos(a) * err) / AIM_POWER, cy: -(dy + Math.sin(a) * err) / AIM_POWER };
  if (r === rb) { rb.protect = false; rb.passBlock = false; rb.assign = null; }
  const forced = (sep == null ? pcrQbSep(r) : sep) < 1.5;
  THROW_TO = r; throwBall(); if (!(qb.action === 'throw')) THROW_TO = null; ball.forced = forced;
}
const tutCatch = () => !!tgt && ((pcrTutLive() && pcrMineP(tgt) && !pcrMain('COVER')) || (campLive() && tgt.team === 'off' && (CAMP_REP[CAMPR.id] || {}).set === 'catch'));   // (the taught catch in a Career PRACTICE or a franchise camp: perfectly timed, never dropped or broken up)
const pcrTutQb = () => pcrTutPass() && (state === 'drop' || state === 'pocket');   // (aiPocket: the computer QB throws on the rep's cue)
function pcrTutThrowNow() {   // the rep's cue: 'call' = his CALL FOR IT, a number = s after the snap, else as he breaks (rrIdx)
  const th = PCR_TUT.rep.thr, G = pcr.g;
  if (th === 'call') return !!G && G.cf === runPid;
  if (typeof th === 'number') return clock >= th;
  const r = pcrMineR(); if (!r) return clock >= 2.4;   // (else a beat after he leaves his stem: on the break leg, or turned off the stem's line; never before he is out of it)
  const T = PCR_TUT; if (T.brkP !== runPid) { T.brkP = runPid; T.brkT = null; }
  const br = (r.leg || 0) > Math.max(0, rrIdx(r)) || (PRR.pid === runPid && PRR.cutN > 0);
  if (br && T.brkT == null) T.brkT = clock;
  return (T.brkT != null && clock - T.brkT >= PCR.tut.brkS) || clock >= PCR.tut.thrMax;
}
// a Career drill / reps rep (not a camp, a battle, the combine or a rep the computer runs) never snaps by itself: the computer offense waits for READY (aiPre);
// a QB snaps his own by dragging back from anywhere in the backfield, like a game
const pcrDrillWait = () => pracLive() && !!PDR && !!PDR.pcr && !pcrMain('THROW') && !PDR.go && !PDR.note && !PDR.camp && !PDR.bat && PDR.di >= 0 && !(PDR.wait > 0) && state === 'pre' && !!PDR.drills[PDR.di] && !PDR.drills[PDR.di].self && !PDR.drills[PDR.di].cpu;
// CLICK / TAP TO START: the one look for a snap or an event that waits on the player, up after START_IDLE.s of no input (a click / tap / Space starts)
const START_IDLE = { s: 2.5 };
const PCR_START = { k: null, at: 0 };
const pcrReadyNote = () => { const s = state === 'pre' ? pcrTutCur() : null; return !!s && s.id === 'ready' && pcrTutShowNow(s); };   // (a PRACTICE's READY step)
const pcrStartWait = () => pcrDrillWait() || pcrReadyNote();
function pcrStartText(k, y = TOP_BAR + 34, snap) {   // snap = the wait is a snap: SPACE / a tap tells the QB, said at once
    // k = which wait this is: a new one starts the quiet time over
  if (k !== PCR_START.k) { PCR_START.k = k; PCR_START.at = PERF_NOW(); }
  menuMoving = true;
  if (!snap && PERF_NOW() - Math.max(PCR_START.at, menuInputAt) < START_IDLE.s * 1000) return;
  ctx.save(); ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; pfOut(snap ? (coldTouch() ? 'TAP WHEN READY' : 'SPACE WHEN READY') : coldTouch() ? 'TAP TO START' : 'CLICK TO START', W / 2, y, '#fffdf4', 4, 420); ctx.restore();
}
const pcrDrillNoRun = () => pracLive() && !!PDR && !!PDR.pcr && PDR.di >= 0 && pcrMain('THROW') && !!PDR.drills[PDR.di] && !PDR.drills[PDR.di].sackClock;   // (a Career QB's pass drill, roll-outs too: tapping the back does not hand it off; the 7-on-7 drills still may)
function pcrDrillReady() { if (!pcrDrillWait()) return false; PDR.go = true; if (ai && !ai.snapped) ai.wait = ai.t; return true; }   // (SPACE / a tap: the rep's snap comes now)
function pcrReady() {   // SPACE / READY before the snap: the computer QB's wait ends now
  if (pcrSnapHeld()) return;
  if (pcrDrillReady()) return;
  if (!ai || ai.snapped || ai.t >= ai.wait) return;
  if (pcrTutDid('ready')) PCR_TUT.held = false;   // (READY: the snap now, not after the notes' beat)
  if (ai.aud) return;   // (he is audibling: the snap comes when he is done)
  if (pcrGameOn() && !pcrTutLive() && !pcrMain('THROW') && !pcrMain('COVER') && ai.pre != null && Math.random() < PCR.art.audP) {   // the computer QB checks out of it, only once you are ready: the new play's art is drawn, then he snaps
    const f0 = formation, was = ai.pre; audible();   // (a new formation and new routes against the defense he sees, when he has one left)
    const run = pcrSetCall(!was); ai.aud = true; ai.wait = ai.t + (pcrMain('CARRY') ? PCR.art.audSRb : PCR.art.audS) + (formation !== f0 ? 0.8 : 0);   // (the call flips run / pass when the new look can run it; a new look gets its shift time too)
    if (qb) popup(qb, 'AUDIBLE!', '#ffd23f'); showTopCallout(run === was ? 'AUDIBLE: NEW ROUTES' : run ? 'AUDIBLE: RUN' : 'AUDIBLE: PASS'); return; }
  ai.wait = ai.t;
}
const pcrCfOpen = () => state === 'drop' || state === 'pocket';   // (CALL FOR IT after the snap: until the ball is thrown)
function pcrCallFor() {   // CALL FOR IT: never refused. Full-weight calls a game = the coach tier's share + the QB trust level's, any past them a smaller one; the top tier's once-a-drive ask is a sure look with a HOT QB
  const G = pcrWG(), t = pcrTier(); if (G.cf === runPid) return;
  { const r = pcrMineR(); G.cfSep = !r ? -1 : pcrGrSep(r); }   // (how open he is at the call)
  G.cfT0 = clock;   // (the green hand's grow-in: drawOpenWave)
  if (G.free) { G.cf = runPid; G.cfSure = false; G.cfLow = false; return; }   // (a drill: always the full weight)
  G.cfN = G.cfN || 0;
  const sure = t.target && pcrPtMineLv() >= 3 && G.sureDrive !== G.drives, tl = pcrTutDid('callfor');   // (GET ME THE BALL: the coach's tier and a HOT QB)
  if (sure) G.sureDrive = G.drives; else G.cfN++;
  G.cf = runPid; G.cfSure = sure; G.cfLow = !sure && !tl && G.cfN > (t.callFor || 0) + (pcrPtLive() ? PCR.pt.cfLv[pcrPtMineLv()] : 0);
}
// (drawOpenWave) the receiver whose CALL FOR IT is up: your Career WR, from the call until the ball is thrown; null otherwise
const pcrCfWave = () => typeof pcr !== 'undefined' && pcr && (((pcrMain('ROUTE') || pcrJob() === 'ROUTE') && pcrGameOn()) || pcrCallDrill()) && !(rec && rec.replaying) && pcrCfOpen() && pcrWG().cf === runPid ? pcrMineR() : null;
function pcrCallDone() {   // (after the play: a called-for ball that fell or was picked costs trust)
  const G = pcr.g; if (G.cf !== runPid) return;
  G.cf = null;
  const me = pcrMe(); if (tgt && tgt.src === me && !(playCatcher && playCatcher.src === me)) pcrGrMark('cfFall');
}
function pcrSureR() {   // (aiTarget) the receiver the QB reads alone: yours on a pass-play catch lesson or a sure CALL FOR IT, else null
  if (!pcrWrAny()) return null;
  const G = pcrWG();
  return pcrTutQb() || (G.cf === runPid && G.cfSure) ? pcrMineR() : null;
}
// (aiTarget: the CPU QB's trust in each receiver, centred, + your CALL FOR IT; 0 for everyone outside a Career receiver's game)
function pcrTgtK(r) {
  if (!pcrWrAny()) return 0;
  const k = pcrPtPart(r), G = pcrWG(); if (r.src !== pcrMe() || G.cf !== runPid) return k;
  return k + (G.cfSure ? PCR.wr.sureW : G.cfLow ? PCR.wr.callLowW : PCR.wr.callW) * (pcrPtMineLv() === 0 ? 0.5 : 1);   // (COLD: a small CALL FOR IT weight)
}
function pcrChemK(P) {   // (throwBall's spray: your REPS with the man it is thrown to)
  if (!pcrOn() || !pcr.chem || !pcrMain('THROW') || !P || P.src !== pcrMe() || !tgt || !tgt.src) return 1;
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
const pcrRetLive = () => pcrLive() && !!pcrMe() && kickReturner(season.team) === pcrMe();   // (a kick to your team: you return it live when you are the returner the kick unit sends back, tagged or the fastest; kickReturner skips a hurt man)
// touch, on the half away from the joystick, decided on the release (every end path clears the press): a TAP (under SWIPE.min px and tapMs ms)
// before the snap = READY (his own circle = his route, the ? card first), after it = CALL FOR IT; a SWIPE after the snap = E with the stroke's
// direction(s) as tokens relative to him (corners = a combo: back then forward = rocker, side then the other = fake), one along the drawn break = E
// alone. A press that rests without moving does nothing. Q stays a button (tkey's stiff-arm key, held while the finger is down). A mouse keeps the old taps.
// corner = cos of the turn that starts a new leg, legs = most legs read, brk = cos of along the break
let pcrTap = null, pcrQTap = null;
const PCR_SW = { tapMs: 300, legs: 3, corner: 0.5, brk: 0.82, pts: 64 };
const PCR_Q_BTN = { x: 1164, y: 500, w: 96, h: 84 };
const pcrQBtnOn = () => TOUCH && pcrWrAny() && (state === 'drop' || state === 'pocket' || (state === 'flight' && pcrWrHas()));
function pcrWrDown(e, p) {
  if (!(pcrWrAny() || pcrCallDrill()) || (rec && rec.replaying) || paused) return false;
  if (pcrQBtnOn() && pcrQTap == null && inBtn(p, PCR_Q_BTN)) { pcrQTap = e.pointerId; tkey(pcrQCode(), true); return true; }
  if (pcrWrHas()) return false;
  if (TOUCH) {   // (the joystick's half is the stick's; the ? card and his own circle before the snap are taken wherever they are)
    const r = pcrMineR(), mine = state === 'pre' && !!r && inCircle(p, r);
    if (!mine && touchHalf(e) === stickSide()) return false;
    pcrTap = { id: e.pointerId, p, t: performance.now(), pts: [p] }; return true;
  }
  pcrTap = { id: e.pointerId, p }; return true;
}
canvas.addEventListener('pointermove', e => { const T = pcrTap; if (T && T.pts && T.id === e.pointerId && T.pts.length < PCR_SW.pts) T.pts.push(pointerPos(e)); });
function pcrQUp() { if (pcrQTap == null) return; pcrQTap = null; tkey(pcrQCode(), false); }
const pcrRbTap = () => pcrCallDrill() ? pcrCallFor() : pcrRbAsk();   // (a back's own circle before the snap: CALL FOR IT in his route drill, GIVE ME THE BALL on game day)
function pcrWrUp(e) {
  if (pcrCovTap != null && e.pointerId === pcrCovTap) { pcrCovUp(); return; }
  if (pcrQTap != null && e.pointerId === pcrQTap) { pcrQUp(); return; }
  const T = pcrTap; if (!T || T.id !== e.pointerId) return; pcrTap = null;
  if (!(pcrWrAny() || pcrCallDrill())) return;
  if (!T.pts) {   // (a mouse: before the snap your circle = your route, after it a click = E)
    if (state === 'pre') { const r = pcrMineR(); if (r && r === rb && inCircle(T.p, r)) pcrRbTap(); else if (pcrTier().route && r && inCircle(T.p, r)) pcrWrKey('KeyR'); else if (pcrStartWait()) pcrReady(); }
    else pcrWrKey(PCR_RR_KEY);
    return;
  }
  if (paused || (rec && rec.replaying)) return;
  const q = pointerPos(e), far = Math.hypot(q.x - T.p.x, q.y - T.p.y) >= SWIPE.min;
  if (!far) {   // a tap
    if (performance.now() - T.t > PCR_SW.tapMs) return;
    if (state === 'pre') { const r = pcrMineR(); if (r && r === rb && inCircle(T.p, r)) pcrRbTap(); else if (r && pcrTier().route && inCircle(T.p, r)) pcrWrKey('KeyR'); else pcrWrKey('Space'); }   // (a back's own circle: GIVE ME THE BALL)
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
const pcrWrCancel = e => { if (pcrTap && pcrTap.id === e.pointerId) pcrTap = null; if (pcrQTap != null && e.pointerId === pcrQTap) pcrQUp(); if (pcrCovTap != null && e.pointerId === pcrCovTap) pcrCovUp(); };
canvas.addEventListener('pointerup', pcrWrUp);
canvas.addEventListener('pointercancel', pcrWrCancel);
canvas.addEventListener('lostpointercapture', pcrWrCancel);
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => { if (!(e.touches && e.touches.length)) { if (pcrQTap != null) pcrQUp(); if (pcrCovTap != null) pcrCovUp(); } }, true);   // (phones lose pointerups)
window.addEventListener('blur', () => { pcrQUp(); pcrCovUp(); });
// the route moves card: a "?" beside the pause menu's gear (a Career receiver's game, paused) opens every combo as key pictures, one caption line, the long
// text behind MORE; a click closes it (MORE flips it). Keys: E, Q, d = downfield, b = back, s = a side, o = the other side (arrows drawn the way his field runs)
const PCR_RRQ = { open: false, more: false, btn: { x: PAUSE_GEAR.x + PAUSE_STEP.x, y: PAUSE_GEAR.y + PAUSE_STEP.y, w: PAUSE_GEAR.w, h: PAUSE_GEAR.h }, card: { x: 140, y: 120, w: 1000, h: 470 }, moreB: { x: 1010, y: 538, w: 110, h: 38 } };
const PCR_RRQ_ROWS = [
  ['OFF THE LINE', null], ['Ed', 'Burst past him'], ['Es', 'Slip by'], ['Eso', 'Jab, cut away'], ['Esos', 'Diamond'], ['Edb', 'Rocker'], ['E', 'What the look wants'],
  ['ON THE ROUTE', null], ['Es', 'Sharp cut'], ['Eb', 'Stop'], ['Eso', 'Fake, cut back'], ['Ebd', 'Stop and go'], ['Esd', 'Out and up'], ['E', 'Your route\'s break'],
  ['HANDS', null], ['Es', 'Jammed: swim off'], ['Q', 'Swat a hand off'], ['Q', 'Ball up: tap, bump'], ['QQ', 'Hold: shove, flagged'],
  ['BALL IN THE AIR', null], ['W', 'High ball: go up', 's'], ['S', 'Low ball: dive', 'o'], ['D', 'Out of reach: one hand', 'b'], ['A', 'Room: catch in stride', 'd'],
];   // (the catch rows: flightAction's keys, the swipe on touch = the third item)
const pcrRrqOn = () => pcrWrAny() && pauseGearOn() && !(rec && rec.replaying);
function pcrRrqKey(ch, x, y) {   // one key picture
  const s = 30;
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y - s / 2, s, s, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2a2a';
  if (ch === 'W' || ch === 'A' || ch === 'S' || ch === 'D') { ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch === 'A' || ch === 'D' ? pcrAdTxt(ch) : ch, x + s / 2, y + 1); return; }   // (a catch key: its letter, A / D following the drive)
  if (ch === 'E' || ch === 'Q') { ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pcrKeyLabel(ch === 'E' ? 'move' : 'hand'), x + s / 2, y + 1); return; }   // (E / Q = the move / hands tokens: their real keys)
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
function pcrRrqDraw() {   // (08 drawPauseIcons, beside the gear)
  const Q = PCR_RRQ;
  if (!pcrRrqOn()) { Q.open = false; return; }
  menuBtn(Q.btn, '?', IN_GAME_PAPER.white, 26);
  if (!Q.open) return;
  uiModal();
  const d0 = ctxDepth, C = Q.card;
  try {
    paperCard(C, IN_GAME_PAPER.white, () => {
      ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `bold 30px ${CAR_HAND}`; ctx.fillText('ROUTE MOVES', C.x + C.w / 2, C.y + 34);
      ctx.font = `20px ${CAR_HAND}`; ctx.fillText(TOUCH ? `Swipe: your move. ${pcrKeyLabel('hand')}: hands. Ball up: swipe the catch.` : `${pcrKeyLabel('move')} and a way: your move. ${pcrKeyLabel('hand')}: hands. Ball up: WASD catches.`, C.x + C.w / 2, C.y + 70);
      if (Q.more) {
        const L = pcrKeysList(), M = PCR_KEY_MOM; ctx.font = '16px monospace'; ctx.textAlign = 'left';
        for (let i = 1, n = 0, on = false; i < L.length && n < 15; i++) { if (L[i][1] === '') { on = L[i][0] === M.route || L[i][0] === M.air; continue; } if (on) ctx.fillText(L[i][0] + ': ' + L[i][1], C.x + 40, C.y + 110 + n++ * 24); }   // (his position's rows on the route and with the ball in the air)
      } else {
        const R = PCR_RRQ_ROWS, per = 7;
        for (let i = 0; i < R.length; i++) {
          const col = Math.floor(i / per), row = i - col * per, x = C.x + 24 + col * 244, y = C.y + 112 + row * 46, [k, t, sw] = R[i];
          if (t == null) { ctx.font = `bold 18px ${CAR_HAND}`; ctx.textAlign = 'left'; ctx.fillStyle = '#c0453a'; ctx.fillText(k, x, y); continue; }
          if (TOUCH && sw) pcrRrqStroke('E' + sw, x, y); else if (TOUCH && k[0] === 'E') pcrRrqStroke(k, x, y); else for (let j = 0; j < k.length; j++) pcrRrqKey(k[j], x + j * 34, y);   // (touch: the swipe, not the keys)
          ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'left'; const mw = 236 - (TOUCH && sw ? 1 : k.length) * 34 - 8; let fs = 16; ctx.font = `${fs}px ${CAR_HAND}`; while (fs > 10 && ctx.measureText(t).width > mw) { fs--; ctx.font = `${fs}px ${CAR_HAND}`; } ctx.fillText(t, x + k.length * 34 + 4, y);   // (shrunk to fit its box)
        }
      }
    });
    menuBtn(Q.moreB, Q.more ? 'LESS' : 'MORE', IN_GAME_PAPER.yellow, 18);
  } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); }
}
function pcrRrqClick(p) {   // (14's pointerdown while paused, before the gear) true = taken
  const Q = PCR_RRQ; if (!pcrRrqOn()) return false;
  if (Q.open) { if (inBtn(p, Q.moreB)) Q.more = !Q.more; else { Q.open = false; Q.more = false; } return true; }
  if (topLeftHit(p) === Q.btn) { Q.open = true; return true; }
  return false;
}
// his position's keys (PCR.pos[pos].keys): a key id resolves to the binding the handlers really take, never a typed letter
const PCR_KEY_MOM = { pre: 'BEFORE THE SNAP', route: 'ON YOUR ROUTE', pocket: 'IN THE POCKET', cover: 'IN COVERAGE', air: 'BALL IN THE AIR', ball: 'WITH THE BALL', block: 'BLOCKING' };
const PCR_KEY_ORDER = ['pre', 'route', 'cover', 'air', 'ball', 'block'];
const pcrKeyName = c => c === 'Space' ? 'SPACE' : c.indexOf('Key') === 0 ? c.slice(3) : c;
function pcrKeyLabel(id) {   // (laptop) the key picture's text
  switch (id) {
    case 'move': return pcrKeyName(PCR_RR_KEY); case 'hand': return pcrKeyName(PCR_RR_HAND);
    case 'call': return 'E'; case 'ready': return 'SPACE'; case 'cover': return 'G'; case 'aud': return 'Q'; case 'to': return 'T';
    case 'steer': return 'WASD'; case 'airSteer': return 'ARROWS'; case 'drag': return 'Drag the QB'; case 'click': return 'Click a receiver'; case 'back': return 'Click the back';
    case 'cW': return 'W'; case 'cS': return 'S'; case 'cD': return pcrAdTxt('D'); case 'cA': return pcrAdTxt('A');   // (the catch keys: flightAction's W / S / D / A, A and D following the drive's way on screen)
    case 'lob': return 'V'; case 'next': return 'Enter'; case 'moves': return 'I K Y U N O';
  }
  return id;
}
const pcrKeyOk = R => !R[4] || !!pcrTier()[R[4]];   // (its coach trust milestone is reached)
const PCR_KEYS_C = { sig: '', L: null };
function pcrKeysList() {   // the CONTROLS page's YOUR POSITION rows: [header, ''] / [key, what, dim]; kept until the position, the trust tier or the layout changes
  const P = pcrPos(), K = P.keys || [], tu = !!TUI.on, sig = pcr.pos + '|' + (pcrTier().t || 0) + '|' + tu;
  if (PCR_KEYS_C.sig === sig) return PCR_KEYS_C.L;
  const L = [['YOUR POSITION: ' + P.name, '']];
  for (let m = 0; m < PCR_KEY_ORDER.length; m++) {
    let mo = PCR_KEY_ORDER[m], head = false;
    for (let i = 0; i < K.length; i++) { const R = K[i]; if (R[0] !== mo) continue;
      if (!head) { head = true; L.push([mo === 'route' && pcrMain('THROW') ? PCR_KEY_MOM.pocket : PCR_KEY_MOM[mo], '']); }
      if (tu && !R[2]) continue;   // (no touch way to do it)
      const ok = pcrKeyOk(R); L.push([tu ? R[2] : pcrKeyLabel(R[1]), R[3] + (R[5] === 'CARRY' ? ' (run call)' : R[5] === 'ROUTE' ? ' (pass call)' : '') + (ok ? '' : ' - more coach trust'), !ok]); }
  }
  PCR_KEYS_C.sig = sig; PCR_KEYS_C.L = L; return L;
}
function pcrKeysAll(base) {   // (08 drawKeybinds) in a Career: his position first, then the general list
  if (typeof pcr === 'undefined' || !pcr || !pcr.pos || !PCR.pos[pcr.pos] || !PCR.pos[pcr.pos].keys) return base;
  const L = pcrKeysList(); if (PCR_KEYS_C.base !== base || PCR_KEYS_C.all0 !== L) { PCR_KEYS_C.base = base; PCR_KEYS_C.all0 = L; PCR_KEYS_C.all = L.concat(base); }
  return PCR_KEYS_C.all;
}
function pcrRrBtnDraw() {   // (pcrWrCardDraw) the E and Q buttons on touch, from the snap
  if (!TOUCH || !pcrWrAny() || (rec && rec.replaying) || paused) return;
  if (pcrQBtnOn()) menuBtn(PCR_Q_BTN, 'R', pcrQTap != null ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.white, 30);
}
function pcrWrCardDraw() { pcrRrBtnDraw(); pcrWrCallDraw(); }
function pcrWrCallDraw() {   // the call before the snap, on the tutorial's yellow sticky note (touch: a tap is READY before the snap, CALL FOR IT after it)
  if (!pcrWrAny() || (rec && rec.replaying) || !(state === 'pre' || pcrCfOpen()) || (state !== 'pre' && pcrWG().snapT == null)) return;   // (before the snap, and until the throw)
  const r = pcrMineR();
  if (!r) return;   // (a snap you are not in is simmed: pcrSimPlay)
  if (state === 'pre' && pcrCallReady()) {
    const run = pcrArtLive(), N = PCR_NOTE.wr, film = pcrFilmTip(), rn = run ? '' : pcrRouteName(r);
    if (N.run !== run || N.rn !== rn || N.job !== PCR_ART.job || N.film !== film || N.sch !== rb.scheme || N.pb !== !!rb.protect) {
      N.run = run; N.rn = rn; N.job = PCR_ART.job; N.film = film; N.sch = rb.scheme; N.pb = !!rb.protect; N.sig = '';
      const sc = SCHEMES[rb.scheme], fb = pcrMain('CARRY') && r !== rb, back = r === rb || fb, rows = fb ? [[run ? 'FULLBACK: LEAD BLOCK' : 'FULLBACK: FLAT', 'head'], [run ? PCR_ART.job || 'Lead the way' : rn, '']] : run ? [[`RUN: ${sc ? sc.name : 'HANDOFF'}`, 'head'], [back ? 'Hit the called gap' : PCR_ART.job || '', '']] : back && rb.protect ? [['BLOCK: FIND THE BLITZER', 'head']] : [[`ROUTE: ${rn}`, 'head']];
      if (film) rows.push([film, 'film']);
      pcrNoteSet(N, N, rows);
    }
    PCR_STACK.y = pcrNoteDraw(N, pcrNoteX());
  }
}

// --- player career: key drive tutorial
// A position's college prologue gives up to three PRACTICES, one before each key drive (pcrForm.col.pr = practices done, pcrColPracI). The account key
// (pocketPasser.pcrTut<pos>) is written when the position's last practice ends. PCR_TUT_S[pos] = a list of practices, each a list of reps. A rep is a
// scripted play: cast = the oo mode (who is on the field; the center always stays over the ball), play = pass / run / read (a coin flip, no hint), route
// = his route (fixed, no coordinator roll), press = the corner pressed on him (+1 inside / -1 outside shade), thr = when the computer QB throws to him
// ('call' = on CALL FOR IT, a number = s after the snap, else as he breaks), L = its lessons in order, the first one a pre-play note. A lesson: id, words
// (laptop w / touch wt), when it may show, how it passes (next = NEXT / Enter on the note, did = pcrTutDid(id or one of dids) from the input it teaches,
// key = pk pressed while it is up (pks = keys that pass any lesson), snap / throw (need = the throw it must be), see = the moment see() is true), hold = the snap waits for it, b = the
// PCR_BASICS id it teaches (learned as it passes), sec / also = the rep's TUT_SECT section(s), mo = its moment (pcrTutMo): slow motion only while it is open.
// A rep plays on PCR.tut.keepS after its last lesson (a press goes on at once); a play without them runs it again, the PCR.tut.tries-th moves on. No clock, no score, no downs.
// A new position = one more list of practices and its PCR_BASICS rows.
const PT_RDY = { id: 'ready', b: 'ready', when: 'pre', pass: 'did', hold: true };   // (no note: pcrStartText is its prompt)
const PT_RDY_T = Object.assign({}, PT_RDY, { teach: true, w: 'Set? SPACE tells the QB to snap.', wt: 'Set? Tap: tells the QB to snap.', ring: 'me', kL: 'keys', keys: ['Space'], lab: 'SPACE', kT: 'press', at: 'tap', labT: 'TAP' });   // (a practice's first snap: what READY is)
const PT_CATCH = { id: 'catch', w: 'Here it comes. Run under it.', when: 'catch', mo: 'last', pass: 'see', see: () => !!(playCatcher && pcrMineP(playCatcher)) || state === 'done', ring: 'me' };   // (passes when the throw is over: a drop never fails the rep)
const PT_CALL = { id: 'callfor', b: 'callfor', w: 'Want it? E: call for it.', wt: 'Want it? Tap: call for it.', when: 'live', mo: 'live', pass: 'did', kL: 'keys', keys: ['KeyE'], lab: 'E', kT: 'press', at: 'tap', labT: 'TAP' };
const PT_RB_GOT = Object.assign({}, PT_CATCH, { id: 'rbGot', w: 'Now catch it.', see: () => !!(playCatcher && pcrMineP(playCatcher)) });   // (only a catch passes: a drop = the rep again)
const PT_REL = { id: 'release', b: 'release', dids: ['relGo', 'relSide'], w: 'F and a way: beat the press.', wt: 'Swipe a way: beat the press.', tr: [0], when: 'rel', pass: 'did', mo: 'rel', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F' };
const PT_CUT = { id: 'cut', b: 'cut', dids: ['eCut', 'eStop', 'eRoute', 'eFake', 'eDbl'], w: 'Top of the route? F to cut.', wt: 'Swipe back at the top.', tr: [4], when: 'live', pass: 'did', mo: 'brk', kL: 'keys', keys: ['KeyF'], lab: 'F', kT: 'press', at: 'e', labT: 'F' };
const pcrTutWasd = () => !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || dkeys.KeyW || dkeys.KeyA || dkeys.KeyS || dkeys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || dkeys.ArrowUp || dkeys.ArrowDown || dkeys.ArrowLeft || dkeys.ArrowRight);
const PT_WASD = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const pcrTutWasdK = () => !!(HELD.kb.KeyW || HELD.kb.KeyA || HELD.kb.KeyS || HELD.kb.KeyD || HELD.kb.ArrowUp || HELD.kb.ArrowDown || HELD.kb.ArrowLeft || HELD.kb.ArrowRight || HELD.touch.KeyW || HELD.touch.KeyA || HELD.touch.KeyS || HELD.touch.KeyD);   // (his own steering keys, laptop or stick)
const PT_MOVE = (b, w, wt) => ({ id: 'move' + b, b: 'move', w, wt, when: b === 'c' ? 'carry' : 'live', mo: b === 'c' ? null : 'live', pass: 'see', see: pcrTutWasd, pks: PT_WASD, kL: 'keys', keys: ['KeyW', 'KeyA', 'KeyS', 'KeyD'], lab: 'WASD', kT: 'joystick', labT: 'MOVE' });
// carrier / pocket moves: [laptop, touch, keys, key label, touch kind, touch label]; mo 'tk' = a tackler closing, 'rush' = a rusher closing on the QB
const PT_MV = {
  juke: ['Tap W or S twice. Juke.', 'Swipe up or down. Juke him.', ['KeyW', 'KeyS'], 'TAP TWICE', 'JUKE'],
  spin: ['Grabbed? R to spin.', 'Grabbed? Circle to spin.', ['KeyR'], 'R', 'SPIN'],
  stiff: ['Hold Q. Stiff arm him.', 'Swipe back. Stiff arm him.', ['KeyQ'], 'HOLD Q', 'HOLD'],
  truck: ['Hold C. Run him over.', 'Hold still. Run him over.', ['KeyC'], 'HOLD C', 'HOLD'],
  hurdle: ['He dives low? E: hurdle.', 'He dives low? Double tap.', ['KeyE'], 'E', 'HURDLE'] };
const pcrTutMoved = id => moveDidSince(id, 0) || (id === 'truck' && !!(runner && runner.truck)) || (id === 'stiff' && !!((runner && runner.stiff) || (qb && qb.stiffLock && clock < qb.stiffLock.until)));
function ptMv(id, qbk) { const M = PT_MV[id]; return { id, b: id, w: M[0], wt: M[1], when: qbk ? 'pocket' : 'carry', pass: 'see', see: () => pcrTutMoved(id) || (!!qbk && !!qb && qb.action === id), mo: qbk ? 'rush' : 'tk', kL: 'keys', keys: M[2], lab: M[3], kT: TOUCH_GESTURES[id].demo, tg: id, at: 'me', labT: M[4] }; }
const PT_QTHR = { id: 'qthrN', w: 'Now throw it.', when: 'pocket', mo: 'pocket', pass: 'throw' };   // (after a free-rusher move: the throw, in slow motion)
const ptN = (id, w, o) => Object.assign({ id, w, when: 'pre', pass: 'next' }, o);   // (a pre-play note: NEXT)
const ptCatchKey = (id, b, w, wt, re, key) => ({ id, b, w, wt, when: 'catch', pass: 'see', see: () => pcrTutCm(re), mo: 'flight', kL: 'keys', keys: [key], lab: key.slice(3) });
const PT_CATCH_REPS = [   // the WASD catching reps: a receiver's, and a back's from the slot
  { sec: 'catch', cast: 'wr', route: 'go', play: 'pass', thr: 1.7, L: [ptN('cAllN', 'Ball in the air? WASD picks how you catch.', { wt: 'Ball in the air? A swipe picks the catch.', kL: 'keys', keys: ['KeyW', 'KeyA', 'KeyS', 'KeyD'], kT: 'swipe', tg: 'jump' }), ptN('jumpN', 'W: go up over him.', { wt: 'Swipe up: go up over him.', ring: 'me' }), PT_RDY, ptCatchKey('jump', 'catchHigh', 'Ball up! W now. Go get it.', 'Ball up! Swipe UP now.', /jump/i, 'KeyW')] },
  { sec: 'catch', cast: 'pair', route: 'hitch', play: 'pass', thr: 1.6, L: [ptN('icoN', 'Green hands: timed it right. Red hands: off.'), ptN('lowN', 'S: secure it, or dive.', { wt: 'Swipe down: secure it, or dive.' }), PT_RDY, ptCatchKey('low', 'catchLow', 'Ball up! S now. Secure it.', 'Ball up! Swipe DOWN now.', /secure|dive|low/i, 'KeyS')] },
  { sec: 'catch', cast: 'pair', route: 'out', play: 'pass', thr: 'brk', L: [ptN('oneN', 'D: reach out, one hand.', { wt: 'Swipe back: reach out, one hand.' }), PT_RDY, ptCatchKey('onehand', 'catchOne', 'Ball up! D now. One hand.', 'Ball up! Swipe BACK now.', /one/i, 'KeyD')] },
  { sec: 'catch', cast: 'pair', route: 'slant', play: 'pass', thr: 'brk', L: [ptN('strideN', 'A: catch it running, keep going.', { wt: 'Swipe forward: catch it running.' }), PT_RDY, { id: 'runcatch', b: 'catchStride', w: 'Ball up! A now. In stride.', wt: 'Ball up! Swipe FORWARD now.', when: 'catch', pass: 'see', see: () => !!(tgt && pcrMineP(tgt) && tgt.runCatch), mo: 'flight', kL: 'keys', keys: ['KeyA'], lab: 'A' }] },
];
const PCR_TUT_S = {
  WR: [
    [{ sec: 'move', also: 'callfor', cast: 'pair', route: 'go', play: 'pass', thr: 'call', L: [ptN('you', "That's you. Yellow ring.", { ring: 'me' }), ptN('route', 'Yellow line. Your route.', { ring: 'me' }), PT_RDY_T, PT_MOVE('r', 'WASD runs your route.', 'The stick runs your route.'), PT_CALL, PT_CATCH] },
      ...PT_CATCH_REPS],
    [{ sec: 'routes', cast: 'pair', route: 'curl', play: 'pass', thr: 'brk', L: [ptN('curl', 'A curl. Release, then cut.', { ring: 'me' }), PT_RDY, PT_REL, PT_CUT, PT_CATCH] },
      { sec: 'routes', cast: 'wr', route: 'go', play: 'pass', thr: 1.7, hip: true, L: [ptN('fade', 'He sticks to you on a fade. R shoves him off.', { wt: 'He sticks to you on a fade. The R button shoves him.', ring: 'foe', kL: 'keys', keys: ['KeyR'] }), PT_RDY,
        { id: 'push', b: 'pushoff', w: 'Defender close? R now. Push off.', wt: 'Defender close? R button now.', when: 'push', pass: 'see', see: () => PRR.pid === runPid && PRR.pushed, mo: 'push', kL: 'keys', keys: ['KeyR'], lab: 'R', kT: 'press', at: 'q', labT: 'R' }, PT_CATCH] },
      { sec: 'power', cast: 'pairTk', route: 'hitch', play: 'pass', thr: 99, caught: true, tkYd: 16, L: [ptN('stiffN', 'Ball is yours. Stiff arm him.'), PT_RDY, ptMv('stiff')] },
      { sec: 'power', cast: 'pairTk', route: 'hitch', play: 'pass', thr: 99, caught: true, tkYd: 16, L: [ptN('truckN', 'Ball is yours. Truck him.'), PT_RDY, ptMv('truck')] }],
    [{ sec: 'evade', cast: 'pairTk', route: 'hitch', play: 'pass', thr: 'brk', tkYd: 16, L: [ptN('spinN', 'Catch it. Then spin away.'), PT_RDY, ptMv('spin')] },
      { sec: 'evade', cast: 'pairTk', route: 'hitch', play: 'pass', thr: 'brk', tkYd: 16, L: [ptN('jukeN', 'Catch it. Then juke him.'), PT_RDY, ptMv('juke')] },
      { sec: 'air', cast: 'pairTk', route: 'hitch', play: 'pass', thr: 'brk', tkYd: 16, L: [ptN('hurdleN', 'Catch it. Then hurdle him.'), PT_RDY, ptMv('hurdle')] },
      { sec: 'block', cast: 'wrRun', play: 'run', L: [ptN('blockN', 'Run play. Block your man.', { ring: 'foe' }), PT_RDY, { id: 'block', b: 'runblock', w: 'Run into him. Block.', when: 'run', pass: 'see', see: () => { const r = pcrMineR(); return !!r && pcrBlockOn(r); }, ring: 'foe' }, { id: 'mirror', w: 'Mirror him. W or S, the way he goes.', wt: 'Mirror him. Stick the way he goes.', when: 'run', pass: 'see', see: () => PMB.pid === runPid && (PMB.hit >= 2 || (!!PMB.res && PMB.res === 'hit' && !PMB.d)), mo: 'mir', ring: 'foe' }] }]],
  QB: [
    [{ sec: 'snap', cast: 'pair', play: 'pass', L: [{ id: 'qsnap', b: 'snap', w: 'Drag anywhere back here to throw.', when: 'pre', pass: 'snap', ghost: 'pass' }, { id: 'qthrow', b: 'snap', w: 'Let go to throw.', when: 'pocket', pass: 'throw' }] },
      { sec: 'bullet', cast: 'pair', play: 'pass', L: [ptN('qbN', 'Now a bullet. Fast and flat.'), { id: 'qbDrag', w: 'Drag back to snap.', when: 'pre', pass: 'snap', ghost: 'pass' }, { id: 'qbullet', b: 'bullet', w: 'V or right click: bullet. Let go.', wt: 'Tap while dragging: bullet.', when: 'pocket', pass: 'throw', need: () => !!bulletMode, kL: 'bullet', keys: ['KeyV'], lab: 'V' }] },
      { sec: 'pocket', cast: 'qbRush', bare: 1, play: 'pass', press: 1, L: [ptN('qlosN', 'Throw before the line, or run.', { ghost: 'qlos' }), ptN('qsN', 'Rushed? Take off.', { ghost: 'qscram' }), { id: 'qscram', b: 'scramble', w: 'Aim behind you, or run past the line.', when: 'pocket', pass: 'see', see: () => state === 'run' && runner === qb, mo: 'rush' }, PT_MOVE('c', 'WASD: run with it.', 'Stick: run with it.')] },
      { sec: 'handoff', cast: 'rbAlone', play: 'run', L: [ptN('qrN', 'Run call. Hand it off.'), { id: 'qhand', b: 'handoff', w: 'Click the green circle.', wt: 'Tap the green circle.', when: 'pre', pass: 'see', see: () => state === 'run' || !!(rb && rb.hasBall), kL: 'press', kT: 'press', at: 'rb', lab: 'CLICK', labT: 'TAP' }] }],
    [{ sec: 'evade', cast: 'qbRush', open: true, play: 'pass', L: [ptN('qspN', 'Free rusher. Spin away.'), ptMv('spin', true)] },
      { sec: 'evade', cast: 'qbRush', open: true, play: 'pass', L: [ptN('qjkN', 'Free rusher. Juke him.'), ptMv('juke', true), PT_QTHR] },
      { sec: 'power', cast: 'qbRush', open: true, play: 'pass', L: [ptN('qstN', 'Free rusher. Stiff arm him.'), ptMv('stiff', true), PT_QTHR] }]],
  RB: [
    [{ sec: 'move', also: 'handoff', cast: 'rbAlone', play: 'run', L: [ptN('you', "That's you. Yellow ring.", { ring: 'me' }), ptN('rbRun', 'Green line means a run.'), PT_RDY_T, { id: 'take', b: 'take', w: 'Take it from the QB.', when: 'live', pass: 'see', see: () => !!(runner && pcrMineP(runner)) }, PT_MOVE('c', 'WASD: follow the line.', 'Stick: follow the line.')] },
      { sec: 'callfor', cast: 'rbAir', route: 'Option', play: 'pass', thr: 'call', L: [ptN('rbPass', 'PASS under you means a pass.', { ring: 'me' }), PT_RDY, PT_CALL, PT_CATCH] },
      { sec: 'routes', cast: 'rbAir', route: 'Option', play: 'pass', thr: 'brk', L: [ptN('rbCut', 'Route call. F to cut.', { wt: 'Route call. Swipe to cut.', ring: 'me' }), PT_RDY, PT_CUT, PT_RB_GOT] },   // (a back has no release: the cut and the catch)
      ...PT_CATCH_REPS.map(r => Object.assign({}, r, { cast: 'rbSlot', press: 0 }))],
    [{ sec: 'evade', cast: 'run', play: 'run', L: [ptN('rjN', 'One tackler. Juke him.'), PT_RDY, ptMv('juke')] },
      { sec: 'evade', cast: 'run', play: 'run', L: [ptN('rsN', 'One tackler. Spin away.'), PT_RDY, ptMv('spin')] },
      { sec: 'power', cast: 'run', play: 'run', L: [ptN('raN', 'One tackler. Stiff arm him.'), PT_RDY, ptMv('stiff')] },
      { sec: 'power', cast: 'run', play: 'run', L: [ptN('rtN', 'One tackler. Run him over.'), PT_RDY, ptMv('truck')] },
      { sec: 'air', cast: 'run', play: 'run', L: [ptN('rhN', 'One tackler. Hurdle him.'), PT_RDY, ptMv('hurdle')] }]],
  DB: [
    [{ sec: 'cover', cast: 'db', route: 'go', play: 'pass', thr: 2.4, L: [ptN('dYou', "That's you. Yellow ring.", { ring: 'me' }), PT_MOVE('d', 'WASD: stay on him.', 'Stick: stay on him.')] },
      { sec: 'tackle', cast: 'tackle', play: 'run', L: [ptN('dtkN', 'He runs. Go get him.', { ring: 'run' }), { id: 'dtk', b: 'tackle', w: 'Run into him. Tackle.', when: 'run', pass: 'see', see: () => PCR_TUT.tk === runPid, mo: 'dtk', ring: 'run' }] },
      { sec: 'tackle', cast: 'tackle', play: 'run', L: [ptN('ddN', 'Too far? Dive at him.', { ring: 'run' }), { id: 'ddive', b: 'divetackle', w: 'Slipping away? V: dive.', wt: 'Slipping away? Swipe down: dive.', when: 'run', pass: 'see', see: () => PCR_TUT.tk === runPid && PCR_TUT.tkDive, mo: 'dtk', ring: 'run', kL: 'keys', keys: ['KeyV'], lab: 'V', kT: 'swipe', tg: 'd4', at: 'me', labT: 'DIVE' }] },
      { sec: 'hit', cast: 'tackle', play: 'run', L: [ptN('dhN', 'C for big hits: they can knock it loose.', { wt: 'Hit sticks can knock it loose.', ring: 'run' }), { id: 'dhit', b: 'hitstick', w: 'Close? C for a big hit.', wt: 'Close? Swipe at him: big hit.', when: 'run', pass: 'see', see: () => PCR_TUT.tk === runPid && PCR_TUT.tkHit, mo: 'dtk', ring: 'run', kL: 'keys', keys: ['KeyC'], lab: 'C', kT: 'swipe', tg: 'd2', at: 'me', labT: 'HIT' }] }],
    [{ sec: 'jam', cast: 'db', route: 'hitch', play: 'pass', press: 1, thr: 'brk', L: [ptN('dZn', 'Snap, then F to jam him.', { wt: 'Snap, then swipe on him.', pic: 'jam', ring: 'me' }),
        { id: 'djam', b: 'jam', dids: ['dbJam'], w: 'F to jam.', wt: 'Swipe on him.', pic: 'jam', when: 'djam', pass: 'did', mo: 'djam' }] },
      { sec: 'pick', cast: 'db', route: 'go', play: 'pass', thr: 2, L: [ptN('dMan', 'Man to man. Stay on him.', { ring: 'me' }), { id: 'dpick', b: 'pick', w: 'Ball up? R to pick.', wt: 'Ball up? Swipe up: pick.', when: 'flight', pass: 'key', pk: 'KeyR', mo: 'pick', kL: 'keys', keys: ['KeyR'], lab: 'R', kT: 'swipe', tg: 'd3', at: 'me', labT: 'PICK' }] }]]
};
// One list of basics for the whole account: who = the Career spots that need it (the later ones too), fr = the franchise field tutorial teaches it (an
// account with FT_KEY set knows it), ft = the field tutorial's lesson ids that mark it as they are learned. Learned ids live in pocketPasser.basics
// (synced like any pocketPasser key). The reminders (PCR_REM) read them.
const PCR_BASICS = {
  snap: { who: ['QB'], fr: 1, ft: ['throw', 'pass'], ghost: 'pass' },
  bullet: { who: ['QB'], fr: 1, ft: ['bullet'], ghost: 'bullet' },
  scramble: { who: ['QB'], fr: 1, ft: [] },
  handoff: { who: ['QB'], fr: 1, ft: ['run'] },
  move: { who: ['WR', 'RB', 'TE', 'DB', 'LB', 'DL', 'OL', 'QB'], fr: 1, ft: [] },
  ready: { who: ['WR', 'RB', 'TE'], fr: 0, ft: [] },
  callfor: { who: ['WR', 'RB', 'TE'], fr: 0, ft: [] },
  release: { who: ['WR', 'TE'], fr: 0, ft: [] },
  cut: { who: ['WR', 'RB', 'TE'], fr: 0, ft: [] },
  pushoff: { who: ['WR', 'TE'], fr: 0, ft: [] },
  juke: { who: ['WR', 'RB', 'TE', 'QB'], fr: 1, ft: ['juke', 'jab'], ghost: 'juke' },
  spin: { who: ['WR', 'RB', 'TE', 'QB'], fr: 1, ft: ['spin'], ghost: 'spin' },
  stiff: { who: ['WR', 'RB', 'TE', 'QB'], fr: 1, ft: ['stiff'], ghost: 'stiff' },
  truck: { who: ['WR', 'RB', 'TE'], fr: 1, ft: ['truck'] },
  hurdle: { who: ['WR', 'RB', 'TE'], fr: 1, ft: ['hurdle'], ghost: 'hurdle' },
  catchHigh: { who: ['WR', 'TE'], fr: 1, ft: ['jump', 'jumpcatch'], ghost: 'high' },
  catchLow: { who: ['WR', 'TE'], fr: 1, ft: ['low'] },
  catchStride: { who: ['WR', 'TE'], fr: 1, ft: [] },
  catchOne: { who: ['WR', 'TE'], fr: 1, ft: ['one', 'onehand'] },
  runblock: { who: ['WR', 'TE', 'OL'], fr: 0, ft: [] },
  tackle: { who: ['DB', 'LB', 'DL'], fr: 1, ft: ['d2', 'd4'] },
  hitstick: { who: ['DB', 'LB', 'DL'], fr: 1, ft: ['d2'] },
  divetackle: { who: ['DB', 'LB', 'DL'], fr: 1, ft: ['d4'] },
  pick: { who: ['DB', 'LB'], fr: 1, ft: ['d3', 'pick'] },
  jam: { who: ['DB', 'LB'], fr: 0, ft: [] },
  take: { who: ['RB'], fr: 0, ft: [] }
};
const BASICS_KEY = 'pocketPasser.basics';
let BASICS_C = null;   // (the store, read once)
function basicsGet() { if (!BASICS_C) { try { BASICS_C = JSON.parse(localStorage.getItem(BASICS_KEY) || '{}') || {}; } catch (e) { BASICS_C = {}; } } return BASICS_C; }
function basicKnown(id) { const B = PCR_BASICS[id]; if (!B) return true; if (basicsGet()[id]) return true; if (!B.fr) return false; try { return localStorage.getItem(FT_KEY) === '1'; } catch (e) { return false; } }
function basicLearn(id) { if (!PCR_BASICS[id] || basicsGet()[id]) return; BASICS_C[id] = 1; try { localStorage.setItem(BASICS_KEY, JSON.stringify(BASICS_C)); } catch (e) {} }
function basicFt(ftId) { for (const k in PCR_BASICS) if (PCR_BASICS[k].ft.includes(ftId)) basicLearn(k); }   // (the field tutorial learned ftId: every basic it teaches)
// Tutorial SECTIONS, one list for the franchise and every Career position: a practice's reps are grouped by rep.sec (rep.also = a second section the same
// rep finishes). Before a section's first rep its note (name + one line) waits for CONTINUE; SKIP SECTION sits beside it once the account has finished
// the section anywhere: stored as 'S.<id>' in pocketPasser.basics when its last rep passes, or every basic in b is known (the franchise's lessons mark
// those through basicFt).
const TUT_SECT = {
  move: { name: 'MOVEMENT', w: 'Go where you want.', b: ['move'] },
  snap: { name: 'SNAP AND THROW', w: 'Get it out there.', b: ['snap'] },
  bullet: { name: 'BULLETS', w: 'Fast and flat throws.', b: ['bullet'] },
  pocket: { name: 'POCKET AND SCRAMBLE', w: 'Beat the rush.', b: ['scramble'] },
  handoff: { name: 'HANDOFFS', w: 'Every run starts here.', b: ['handoff'] },
  callfor: { name: 'READY AND CALL FOR IT', w: 'Ask for the ball.', b: ['callfor'] },
  routes: { name: 'ROUTE RUNNING', w: 'Get open on time.', b: ['release', 'cut'] },
  catch: { name: 'WASD CATCHING', nameT: 'SWIPE CATCHING', w: 'Pick the right catch.', b: ['catchHigh', 'catchLow'] },
  evade: { name: 'BREAK TACKLES: SPIN AND JUKE', w: 'Make him miss.', b: ['juke', 'spin'] },
  power: { name: 'BREAK TACKLES: STIFF ARM AND TRUCK', qbName: 'BREAK TACKLES: STIFF ARM', w: 'Go right through him.', b: ['stiff', 'truck'] },
  air: { name: 'HURDLE AND DIVE', w: 'Fly over, reach for more.', b: ['hurdle'] },
  block: { name: 'BLOCKING', w: 'Clear the way.', b: ['runblock'] },
  cover: { name: 'COVERAGE', w: 'Stick to your man.', b: [] },
  jam: { name: 'JAM AND PRESS', w: 'Win at the line.', b: ['jam'] },
  tackle: { name: 'TACKLING', w: 'Bring him down.', b: ['tackle', 'divetackle'] },
  hit: { name: 'BIG HITS', w: 'Knock the ball loose.', b: ['hitstick'] },
  pick: { name: 'PICKS', w: 'Take the ball away.', b: ['pick'] }
};
function secDone(id) { const S = TUT_SECT[id]; if (!S) return false; if (basicsGet()['S.' + id]) return true; if (!S.b.length) return false; for (let i = 0; i < S.b.length; i++) if (!basicKnown(S.b[i])) return false; return true; }
function secLearn(id) { if (!TUT_SECT[id] || basicsGet()['S.' + id]) return; BASICS_C['S.' + id] = 1; try { localStorage.setItem(BASICS_KEY, JSON.stringify(BASICS_C)); } catch (e) {} }
const PCR_SEC_N = {};   // (each section's note lesson, built once a section and device)
function pcrSecNote(id) {   // the section's note: a pre-play NEXT note, CONTINUE / SKIP SECTION under it
  const tu = !!coldTouch(), qbq = PCR_TUT.pos === 'QB', k = id + (tu ? ':t' : ':l') + (qbq ? 'q' : ''); if (PCR_SEC_N[k]) return PCR_SEC_N[k];
  const S = TUT_SECT[id]; return PCR_SEC_N[k] = { id: 'sec:' + id, secN: id, w: ((qbq && S.qbName) || (tu && S.nameT) || S.name) + '. ' + S.w, when: 'pre', pass: 'next' };
}
const pcrTutCm = re => !!(tgt && pcrMineP(tgt) && re.test(tgt.catchMode || ''));   // (the catch-type lessons: his catch mode this throw)
// P = practice, R = rep, rep = its row, L = its lessons for this device (after SKIP), i = the lesson up, tries = plays of this rep without its lessons,
// endAt = uiNow() when a passed rep is whistled, toNext = passed (next rep at the dead ball), held = the snap is being held, tk / tkHit / tkDive = his last
// tackle's play and kind (pcrTutTk), out* / inT = the note change (the checked note peels off, the next one drops in: PCR.tut.outS / inS)
const PCR_TUT = { live: false, fin: false, sure: false, still: -1, pos: '', P: 0, R: 0, rep: null, play: null, L: null, i: 0, t: 0, t0: -1, slo: 0, s: null, shown: false, tries: 0, endAt: 0, toNext: false, thr: false, brkT: null, brkP: -1, gaveP: -1,
  held: false, tk: -1, tkHit: false, tkDive: false, outT: -1e9, outTx: '', outX: 0, outY: 0, inT: 0, inSnd: true };
const pcrTutKey = pos => 'pocketPasser.pcrTut' + pos;
function pcrTutDone(pos) { try { return localStorage.getItem(pcrTutKey(pos)) === '1'; } catch (e) { return false; } }
function pcrTutSet(pos) { try { localStorage.setItem(pcrTutKey(pos), '1'); } catch (e) {} }
const pcrTutCur = () => PCR_TUT.live && !PCR_TUT.fin && !PCR_TUT.toNext && PCR_TUT.L ? PCR_TUT.L[PCR_TUT.i] || null : null;
const pcrTutLive = () => PCR_TUT.live && !PCR_TUT.fin;
const pcrTutHitOn = () => pcrTutLive() && !!PCR_TUT.rep && PCR_TUT.rep.sec === 'hit';   // (the hit stick rep: PCR.tut.hit)
const pcrCpuSure = () => !!pcr && !!pcr.pos && !pcrMain('THROW') && pcrQbMissK() < 1;   // (you are not the QB in a Career camp rep, a drill or a college game: the computer QB never misreads)
const pcrTutSure = () => PCR_TUT.live && !PCR_TUT.fin && !!PCR_TUT.sure;   // (a rep that teaches a break-tackle move: the move always beats him)
const pcrHush = () => pcrTutLive() || pracLive() || !!PCB || !!PCB_RUN;   // (02's annLive / crowdQuiet: no booth and no crowd in Career tutorials, drills, reps and the combine)
function pcrTutStart(pos, pi) {   // (pcrColDrive, after its reset: PRACTICE pi + 1)
  const T = PCR_TUT;
  T.live = true; T.fin = false; T.pos = pos; T.P = pi; T.slo = 0; T.held = false;
  T.s = { q: game.quarter, secs: game.secs, pts: { ...game.pts }, los: los, ltg: lineToGain };
  pcrTutRep(0);
}
function pcrTutRep(k) {   // rep k of this practice: its cast, its call, its lessons for this device; past the last = the practice is over
  const T = PCR_TUT, reps = PCR_TUT_S[T.pos][T.P];
  if (k >= reps.length) { if (oo && oo.quiet) oo = null; pcrTutFin(); return; }
  const R = reps[k]; T.R = k; T.rep = R; T.L = R.L.filter(pcrTutDev); T.sure = false; T.still = -1; for (let i = 0; i < T.L.length; i++) if (PT_MV[T.L[i].id] && T.L[i].kL === 'keys') T.sure = true; T.i = 0; T.tries = 0; T.toNext = false; T.endAt = 0;
  if (R.sec && (!k || reps[k - 1].sec !== R.sec)) T.L.unshift(pcrSecNote(R.sec));   // (a section's first rep: its note comes first)
  T.play = R.play;
  const cast = R.cast;
  oo = { mode: cast, force: {}, defOn: false, play: T.play, target: null, cfg: null, quiet: true, los: T.s.los, who: pcrMain('THROW') ? null : pcrMineR, route: R.route || null, press: R.press || 0, open: !!R.open, bare: !!R.bare, tkYd: R.tkYd || 0, hip: !!R.hip, dWho: pcrMain('COVER') ? pcrMineB : null, olStill: cast === 'rbAlone' || cast === 'rbAir' };   // (olStill: no rushers, the line holds its set)
  pcrTutBegin();
  pcrTutRespot(k ? `REP ${k + 1} OF ${reps.length}` : `PRACTICE ${T.P + 1}`);
}
function pcrTutBegin() { const T = PCR_TUT; T.t = 0; T.t0 = -1; T.shown = false; T.thr = false; PCR_TUT_NB.key = null; }   // (a new step or try: its note is placed again once)
function pcrTutOff() { const T = PCR_TUT; T.live = false; T.fin = false; T.slo = 0; T.toNext = false; if (oo && oo.quiet) oo = null; }   // (pcrColEnd, leaving: an unfinished PRACTICE starts over next time)
const pcrTutLock = () => PCR_TUT.live && !PCR_TUT.fin;   // (PRACTICE: no SIM, no fast CONTINUE)
function pcrTutNext(ok) {   // the lesson up passed (ok = he did it: its basic is learned); its note gets its check and peels off
  const T = PCR_TUT, s = pcrTutCur(); if (!s) return;
  if (ok && s.b) basicLearn(s.b);
  if (ok && PT_MV[s.id] && T.rep && T.rep.cast === 'qbRush') T.still = runPid;   // (the rusher is beaten: he stays put for the rest of the play, steer)
  if (T.shown && (s.id !== 'ready' || s.teach) && pcrTutShowNow(s)) { T.outT = uiNow(); T.outTx = pcrNoteW(s, coldTouch()) || s.w; T.outX = PCR_TUT_NB.x; T.outY = PCR_TUT_NB.y; }
  T.i++; T.thr = false; pcrTutBegin();
  if (T.i >= T.L.length && ok) pcrSecPassed();
  if (T.i >= T.L.length) { T.toNext = true; T.i = T.L.length - 1; T.endAt = PCR_LIVE.has(state) && !pcrTutJamRep() ? uiNow() + PCR.tut.keepS * 1000 : 0; }   // (passed: the play goes on keepS s, then the whistle; a click / tap / Space / Enter goes on at once: pcrTutHurry)
}
const pcrTutJamRep = () => !!PCR_TUT.rep && PCR_TUT.rep.sec === 'jam';
function pcrSecPassed() {   // (the rep's last step passed) the section's last rep: the section is done for the whole account
  const T = PCR_TUT, R = T.rep, reps = PCR_TUT_S[T.pos][T.P], nx = reps[T.R + 1]; if (!R || !R.sec || (nx && nx.sec === R.sec)) return;
  secLearn(R.sec); if (R.also) secLearn(R.also);
}
function pcrTutFin() {
  const T = PCR_TUT;
  T.fin = true; T.slo = 0;
  if (T.P >= PCR_TUT_S[T.pos].length - 1) pcrTutSet(T.pos);   // (the position's last practice: the only place the account key is written; pcrColTick ends PRACTICE)
}
function pcrTutDid(id) { const s = pcrTutCur(); if (!s || s.pass !== 'did' || (s.id !== id && !(s.dids && s.dids.includes(id)))) return false; pcrTutNext(true); return true; }
const pcrTutPlay = () => pcrTutLive() && PCR_TUT.rep ? PCR_TUT.play : null;   // (aiWantsRun: the rep's call)
function pcrTutTk(d) { if (!pcrTutLive() || !pcrMain('COVER') || d.src !== pcrMe()) return; const T = PCR_TUT; T.tk = runPid; T.tkHit = !!d.hitStick; T.tkDive = !!d.userDive || d.action === 'dive'; }   // (tackleCarrier: his tackle)
function pcrTutKeySeen(code) { const s = pcrTutCur(); if (s && ((s.pass === 'key' && s.pk === code) || (s.pks && s.pks.includes(code))) && pcrTutUp()) pcrTutNext(true); }   // (onKeyDown, every key: a key lesson's key, a move lesson's first press)
const pcrTutUp = () => { const s = pcrTutCur(); return !!s && PCR_TUT.shown && pcrTutShowNow(s); };
function pcrTutShowNow(s) {   // may this step's prompt be up now? (its target, a card / the R button, must be up too)
  const live = PCR_LIVE.has(state);
  if (s.card && !pcrCardUp()) return false;
  if (s.at === 'q' && coldTouch() && !pcrQBtnOn()) return false;
  if (s.when === 'pre') return state === 'pre' && !fourthPending && patMode === null;
  if (s.when === 'live') return live && !pcrWrHas();
  if (s.when === 'pocket') return state === 'drop' || state === 'pocket';
  if (s.when === 'catch') return state === 'flight' && pcrWrHas();
  if (s.when === 'push') return pcrWrHas() && pcrTutMo('push');   // (from the throw)
  if (s.when === 'flight') return state === 'flight';
  if (s.when === 'carry') return state === 'run' && !!runner && pcrMineP(runner);
  if (s.when === 'run') return live && isRunPlay && !pcrWrHas();
  if (s.when === 'rel') { const G = pcrWG(), r = pcrMineR(); return live && !pcrWrHas() && !!r && G.snapT != null && clock - G.snapT <= pcrRelWin(r); }
  if (s.when === 'djam') { const G = pcr.g; return live && !!G && !G.jam && G.snapT != null && clock - G.snapT <= pcrJamWin(); }
  return false;
}
// a lesson's MOMENT (slow motion only while it is open): rel = the release window, brk = within PCR.tut.moYd of his break, djam = the
// jam window, flight / push = the ball in the air, last = its last PCR.tut.moS s, mir = a mirror block's moves, pick = the last moS s and he is on the ball, tk = a tackler closing on him, rush = a rusher closing on
// the QB, dtk = he is closing on the runner (all inside PCR.tut.moRange)
function pcrTutBrk(r) { if (!r || !r.path) return false; const bi = rrIdx(r); if (bi < 0 || (r.leg || 0) > bi) return false; const P = r.path[bi]; return Math.hypot(r.x - P[0], r.y - P[1]) < PCR.tut.moYd * YD; }
function pcrTutClose(a, b) { if (!a || !b) return false; const dx = b.x - a.x, dy = b.y - a.y; return Math.hypot(dx, dy) < (pcrTutHitOn() ? PCR.tut.hit.moRange : PCR.tut.moRange) * YD && dx * ((b.vx || 0) - (a.vx || 0)) + dy * ((b.vy || 0) - (a.vy || 0)) < 0; }
function pcrTutFoe(a) { for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d && !d.engaged && pcrTutClose(a, d)) return true; } return false; }
const PT_DJAM = { when: 'djam' };
const pcrTutLeft = () => state === 'flight' && ball.T ? (1 - ball.p) * ball.T <= PCR.tut.moS : false;
function pcrTutMo(m) {
  if (m === 'rel') return pcrTutShowNow(PT_REL);
  if (m === 'live') return PCR_LIVE.has(state) && state !== 'flight' && !pcrWrHas();
  if (m === 'pocket') return state === 'drop' || state === 'pocket';
  if (m === 'brk') return PCR_LIVE.has(state) && pcrTutBrk(pcrMineR());
  if (m === 'djam') return pcrTutShowNow(PT_DJAM);
  if (m === 'last') return pcrTutLeft();
  if (m === 'flight' || m === 'push') return state === 'flight';   // (the catch / push lessons: slow from the throw until he answers)
  if (m === 'mir') return !!PMB.d && PMB.pid === runPid;
  if (m === 'pick') { const me = pcrMineB(); return pcrTutLeft() && !!me && !!tgt && dist(me, tgt) < PCR.tut.moYd * YD; }
  if (m === 'tk') return state === 'run' && !!runner && pcrMineP(runner) && pcrTutFoe(runner);
  if (m === 'rush') return (state === 'drop' || state === 'pocket') && pcrTutFoe(qb);
  if (m === 'dtk') { const me = pcrMineB(); return (state === 'run' || state === 'drop' || state === 'pocket') && !!runner && !!me && pcrTutClose(me, runner); }
  return false;
}
function pcrTutRespotDue() {
  const X = pcrCol; if (!X) return false;
  return game.over || state === 'kickoff' || state === 'sim' || state === 'kick' || patMode !== null || (state === 'done' && playSettled() && (game.blue !== X.b0 || X.to));   // (a try or a field goal after a score: back to the spot, PRACTICE never kicks)
}
function pcrTutRespot(say) {   // (each rep, each try) the ball goes back to the practice's spot, same clock and score
  const S = PCR_TUT.s, X = pcrCol; PCR_TUT.slo = 0;
  celebReset(); rec = null; simGame = false; sim = null; camJump = true;   // (the camera starts on this rep's shot, never panning over from where the last one ended)
  game.over = false; game.quarter = S.q; game.secs = S.secs; game.pts = { ...S.pts }; game.kickPending = null;
  patMode = null; fourthPending = false; patNext = false; kickoffNext = false; tryFlip = null; pendingSim = null; X.to = false; X.b0 = S.pts[X.db ? 'opp' : 'you'];
  nextLos = S.los; nextDown = 1; nextLtg = S.ltg;
  if (X.db) sideSet('opp');   // (a defensive back's practice: their ball every rep)
  state = 'done'; reset(); if (say) showTopCallout(say);
}
const PCR_TUT_REREAD = new Set(['QB', 'RB']);   // practices whose tip notes are shown again on a repeated rep
function pcrTutDead() {   // (the play is over, or pcrColTick needs the spot back) passed = the next rep; else the rep again, the last try moves on
  const T = PCR_TUT;
  if (T.toNext) { pcrTutRep(T.R + 1); return; }
  if (++T.tries >= PCR.tut.tries) { pcrTutRep(T.R + 1); return; }   // (its moment never came, or he missed it each time: on to the next rep)
  let j = T.L[0] && T.L[0].secN ? 1 : 0; if (!PCR_TUT_REREAD.has(T.pos)) while (j < T.L.length - 1 && T.L[j].pass === 'next') j++;   // (QB / RB: the rep's tip note comes back up with AGAIN; receivers / DBs keep it read)
  T.i = j; T.endAt = 0; pcrTutBegin(); pcrTutRespot('AGAIN');   // (the notes he read stay read)
}
function pcrTutTick(dt) {   // (pcrWrTick / pcrQbTick / pcrDbTick after the computer's step)
  const T = PCR_TUT, s = pcrTutCur(), now = uiNow();
  const up = !!s && pcrTutShowNow(s), slow = !!(up && s.mo && pcrTutMo(s.mo));
  T.slo = slow && s.mo === 'djam' ? 1 : slow ? Math.min(1, T.slo + dt / ftSlowK() / PCR.tut.slowS) : Math.max(0, T.slo - dt / ftSlowK() / PCR.tut.slowS);
  if (!T.inSnd && now >= T.inT + PCR.tut.inS * 1000) { T.inSnd = true; menuSnd('tap', 0.45); }   // (the new note lands)
  if (T.fin) return;
  game.quarter = T.s.q; game.secs = T.s.secs;   // (PRACTICE runs no clock)
  if (T.rep && T.rep.caught && T.gaveP !== runPid && state === 'pocket' && qb && !ball.inAir) pcrTutCaught();   // (a rep that starts with the ball already his)
  if (pcrTutJamRep() && state === 'run' && runner && runner.team === 'off') { T.toNext = false; endPlay('HE CAUGHT IT', runner.x); return; }   // (the jam rep: his man catches it = the try failed, AGAIN)
  if (T.toNext && T.endAt && now >= T.endAt && PCR_LIVE.has(state)) { T.endAt = 0; endPlay('GOOD REP', los); return; }   // (passed: the whistle, he never plays out the rest)
  if (state === 'run' && runner && pcrMineP(runner) && T.play === 'pass' && !(T.rep && T.rep.caught) && !pcrMain('COVER') && !T.L.some(x => x.when === 'carry')) {   // (a rep about the catch ends at the catch: he never plays out the run)
    if (T.catP !== runPid) { T.catP = runPid; T.catT = now; } else if (now - T.catT > PCR.tut.catchS * 1000 && !(s && s.pass === 'see' && s.see())) { T.endAt = 0; endPlay(T.toNext ? 'GOOD REP' : 'CAUGHT', los); return; } }
  if (state === 'done' && playSettled()) { pcrTutDead(); return; }
  if (oo && oo.quiet && !pcrMain('THROW') && (state === 'drop' || state === 'pocket') && pcrWG().snapT != null && clock - pcrWG().snapT > PCR.tut.pocketS) { endPlay('Held too long  -  incomplete', los); return; }
  if (T.rep && T.rep.cast === 'tackle' && state === 'run' && runner) { const me = pcrMineB(); if (me && !me.action && runner.x - me.x > PCR.tut.pastYd * YL && (runner.vx || 0) > (me.vx || 0)) { endPlay('GOT AWAY', runner.x); return; } }   // (a DB tackle rep: the runner is past him and pulling away, the try is over: AGAIN)
  if (!s) return;
  if (up) { if (!T.shown) { T.shown = true; T.t0 = now; T.inT = Math.max(now, T.outT + PCR.tut.outS * 1000); T.inSnd = false; } T.t += dt / ftSlowK(); }
  const hold = s.when === 'pre' && (s.pass === 'next' || s.hold);
  if (state === 'pre' && ai && !ai.snapped && !fourthPending) { if (hold) { ai.wait = ai.t + 99; T.held = true; } else if (T.held) { T.held = false; ai.wait = ai.t + PCR.tut.after; } }   // (the snap waits for the notes)
  if (s.pass === 'see' && T.shown && s.see()) { pcrTutNext(true); return; }
  if (s.pass === 'snap' && T.shown && state !== 'pre') { pcrTutNext(true); return; }
  if (s.pass === 'throw') {   // (the throw passes once the ball is caught or dead, not when it leaves his hand, even one let go as its note lands; the rep ends there; the wrong throw: whistled, the rep again; a dead ball with no throw (a sack) = a try, pcrTutDead above)
    if (state === 'flight') { if (s.need && !s.need()) { endPlay('NOT A BULLET', los); return; } T.thr = true; return; }
    if (T.thr) { pcrTutThrown(); return; } }
}
// NEXT / SKIP on a pre-play note: a click / tap acted on at its release (every end path clears it), Enter = NEXT. Nothing reaches a note still landing.
const PCR_TUT_BTN = { next: { x: 0, y: 0, w: 160, h: 54 }, skip: { x: 0, y: 0, w: 210, h: 54 }, skipW: 210, n: -1 };   // (skipW: SKIP SECTION's width when it shows)
let pcrTutTap = null;   // { id, k: 'next' | 'skip' }
const pcrTutLanded = () => uiNow() >= Math.max(PCR_TUT.inT, PCR_TUT_NB.inT) + PCR.tut.inS * 1000;
function pcrTutAsk() { const s = pcrTutCur(); return !!s && s.pass === 'next' && PCR_TUT.shown && pcrTutShowNow(s) && !paused && !(rec && rec.replaying); }   // (a NEXT note is up)
function pcrTutSkipOK() {   // SKIP SECTION: on a section's note, once the account has finished that section (and the rep's second one) anywhere
  const s = pcrTutCur(), R = PCR_TUT.rep; return !!s && !!s.secN && secDone(s.secN) && !!R && (!R.also || secDone(R.also));
}
function pcrTutSkip() {   // the whole section: on to the first rep after it (past the last = the practice is over)
  const T = PCR_TUT, reps = PCR_TUT_S[T.pos][T.P], sec = T.rep.sec; let k = T.R + 1;
  while (k < reps.length && reps[k].sec === sec) k++;
  pcrTutRep(k);
}
function pcrTutPress(k) { if (!pcrTutAsk() || !pcrTutLanded()) return false; if (k === 'skip') { if (pcrTutSkipOK()) pcrTutSkip(); } else pcrTutNext(true); return true; }
function pcrTutCaught() {   // the rep's ball is in his hands from the start: the QB's ball is handed to his receiver as a plain catch (catchBall: the run begins)
  const T = PCR_TUT, r = pcrMineR(); T.gaveP = runPid; if (!r) return;
  qb.hasBall = false; tgt = r; ball.x = ball.fx = ball.tx = r.x; ball.y = ball.fy = ball.ty = r.y; ball.z = 0;
  catchBall('CAUGHT');
}
function pcrTutThrown() { const T = PCR_TUT; T.thr = false; pcrTutNext(true); if (T.toNext && T.endAt) T.endAt = uiNow(); }   // (a throw lesson passed: the rep's whistle now)
function pcrTutHurry() {   // (a press) a passed rep's keepS beat, a passed rep's dead ball, or a throw lesson's ball in the air: on to the next rep now
  const T = PCR_TUT; if (!T.live || T.fin) return false;
  if (!T.toNext) { const s = pcrTutCur(); if (!s || s.pass !== 'throw' || !T.thr || state !== 'flight') return false; pcrTutThrown(); return true; }
  if (state === 'done') { pcrTutDead(); return true; }
  if (!PCR_LIVE.has(state) || pcrTutJamRep() || (T.endAt && uiNow() >= T.endAt)) return false; T.endAt = uiNow(); return true;   // (a rep passed before the snap has no beat set yet: the press still ends the play)
}
function pcrNoteKey(code) {   // (onKeyDown) ENTER or SPACE on a coach's note = its button (SPACE only where it does nothing else) or on past a passed rep
  const sp = code === 'Space';
  if (!sp && code !== 'Enter' && code !== 'NumpadEnter') return false;
  if (pcrTutHurry()) return true;
  if (sp && ftNoteSpace()) return true;
  if (sp && (state === 'done' || state === 'sim' || state === 'kick')) return false;
  return pcrTutPress('next') || pcrRemPress();
}
function pcrNoteDown(e, p) {   // (the game's pointerdown, first) true = the press is on a note's button (or hurries a passed rep on)
  if (pcrTutHurry()) return true;
  const B = PCR_TUT_BTN; let k = null;
  if (B.n === PCR_HL.n - 1) { if (inBtn(p, B.next)) k = 'next'; else if (B.skip.w && inBtn(p, B.skip)) k = 'skip'; }
  if (!k) return false;
  pcrTutTap = { id: e.pointerId, k }; return true;
}
function pcrNoteGo(k) { pcrTutTap = null; if (ftSecPress(k)) return; if (!pcrTutPress(k)) pcrRemPress(); }   // (14 ftSecPress: the franchise field tutorial's section note uses these buttons too)
canvas.addEventListener('pointerup', e => { const T = pcrTutTap; if (!T || e.pointerId !== T.id) return; e.stopImmediatePropagation(); if (btnPress && btnPress.held) { btnPress.held = false; btnPress.upAt = performance.now(); }   /* (the window's pointerup never sees this one: the button springs back here) */ const B = PCR_TUT_BTN, p = pointerPos(e); if (inBtn(p, T.k === 'skip' ? B.skip : B.next)) pcrNoteGo(T.k); else pcrTutTap = null; }, true);
canvas.addEventListener('pointercancel', e => { if (pcrTutTap && e.pointerId === pcrTutTap.id) pcrTutTap = null; });
canvas.addEventListener('lostpointercapture', e => { if (pcrTutTap && e.pointerId === pcrTutTap.id) pcrTutTap = null; });
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => { if (pcrTutTap && !(e.touches && e.touches.length)) { const k = pcrTutTap.k; if (ev === 'touchend') pcrNoteGo(k); else pcrTutTap = null; } }, true);   // (phones lose pointerups: the press began on the button)
window.addEventListener('blur', () => { pcrTutTap = null; });
// (draw(), screen space, after the call cards) the note at the top left, the prompt on the thing to press, the ring on the man to watch
const PCR_HL = { n: 0, miss: new Set() };   // n = this paint's number (a target stamps it as it is drawn), miss = 'pos:id:l|t' of lessons up with no drawn target (tools/bench/ftjob/pcrtut.js)
const PCR_TUT_PT = { x: 0, y: 0 }, PCR_TUT_O = { t: 0, label: '', keys: null, dir: [0, -1], r: 60, labelAt: null }, PCR_TUT_NB = { x: 24, y: 0, w: 330, h: 120, key: null, last: '', lU: 0, bx: 0, by: 0, bw: 0, bh: 0, kW: 0, still: false, wk: null, w0: 0, inT: 0 };   // (wk / w0 = the note waiting for the camera and since when, inT = when it may land)
const PCR_CAMQ = { x: 0, y: 0, z: 0, at: 0 };   // (pcrTutDraw, draw-only: the camera at the last paint, when it last moved)
function pcrCamStill(now) { const Q = PCR_CAMQ, mv = Math.hypot(camX - Q.x, camY - Q.y) * camZ() + Math.abs(zoom - Q.z) * W; Q.x = camX; Q.y = camY; Q.z = zoom; if (mv > PCR.tut.stillPx) Q.at = now; return now - Q.at >= PCR.tut.stillMs; }
function pcrTutScr(p) { const z = camZ(); PCR_TUT_PT.x = W / 2 + MIRROR * (p.x - camX) * z; PCR_TUT_PT.y = viewCenterY() + (p.y - camY) * z; return PCR_TUT_PT; }
// A / D are forward / back (flipKey): a lesson's laptop key and its words follow the way this drive goes on screen
// A Career note's words for this device: the touch line on a phone. A line that names a key and has no touch line is refused on touch (never shown;
// logged once so it shows up while building).
const PCR_KEYNAMED = /\b(?:[B-HJ-Z]|WASD|Enter|[Cc]lick)\b/, PCR_KEYWARN = new Set();
function pcrNoteW(o, touch) {
  if (!touch || o.wt) return touch ? o.wt : o.w;
  if (!PCR_KEYNAMED.test(o.w)) return o.w;
  if (!PCR_KEYWARN.has(o.w)) { PCR_KEYWARN.add(o.w); console.error('Career note names a key with no touch line: ' + o.w); }
  return null;
}
const pcrAdTxt = t => MIRROR < 0 || !t ? t : t.replace(/([AD])(?=:|$)/g, c => c === 'A' ? 'D' : 'A');
const PCR_AD_K = [];
function pcrAdKeys(L) { if (MIRROR < 0 || !L) return L; PCR_AD_K.length = 0; for (let i = 0; i < L.length; i++) PCR_AD_K.push(L[i] === 'KeyA' || L[i] === 'KeyD' ? flipKey(L[i]) : L[i]); return L.length === 4 ? L : PCR_AD_K; }   // (WASD stays WASD)
const PCR_NOTE_AV = [];   // (pcrTutDraw: the bodies a note keeps off, refilled each paint: him, every ringed man, the rep's other man)
const PCR_NOTE_XS = [], PCR_NOTE_YS = [];
function pcrNoteHits(x, y, w, h) {   // what a note at x, y would sit on: a drawn field sticky note or anything pcrLayBlocked blocks (blocked), then the dodged bodies (him, AV[0], counts most)
  const m = PCR.tut.notePad + FIELD_TUT.board.ringYd * YD * camZ(); NOTE_BOX.L[5].f = -9; let n = 40 * noteBoxHits(x, y, w, h);   // (its own old box is no obstacle)
  for (let i = 0; i < PCR_NOTE_AV.length; i++) { const P = pcrTutScr(PCR_NOTE_AV[i]); if (P.x > x - m && P.x < x + w + m && P.y > y - m * 0.6 && P.y < y + h + m * 0.6) n += i ? 4 : 12; }
  if (pcrLayBlocked(x, y, w, h, -1)) n += 40;   // (buttons, tips, the touch buttons, the bar and the edges: blocked like a drawn note)
  return n;
}
const PCR_NOTE_MOVE = 6;   // yd the camera may drift before a Career note is placed again
function pcrNotePlace(text, under = 70) {   // a Career note sits in the offense's backfield (behind the line, off the play), kept on screen, off every drawn field sticky note (NOTE_BOX) and off every body in PCR_NOTE_AV; sets PCR_TUT_NB's x / y
  const B = PCR_TUT_NB;
  const same = B.last === text && B.kW === W && B.lU === under && Math.hypot(camX - B.cx, camY - B.cy) < PCR_NOTE_MOVE * YL;
  if (same) { B.key = text; noteBoxSet(5, B.bx, B.by, B.bw, B.bh); return B.y; }   // (placed once: whatever comes and goes around it, and when the same note comes back on the next try, it keeps its spot; the info notes step round it: NOTE_BOX slot 5)
  const k = ftNk(), BT = PCR_TUT_BTN, w = Math.max(ftNoteW(), BT.next.w + 12 + BT.skipW), h = pcrNoteH(text) + under, z = camZ();   // (w: the note or its NEXT + SKIP row, whichever is wider)
  const LC = pcrLayRead(), sx = W / 2 + MIRROR * (los - PCR.tut.noteYd * YL - camX) * z, top = viewTop() + PCR_LAY.edge, bot = H - h - PCR_LAY.edge, cl = v => Math.max(top, Math.min(bot, v)), xl = LC.xL + PCR_LAY.side, xr = LC.xR - PCR_LAY.side - w, cx = v => Math.max(xl, Math.min(xr, v));
  const lx = W / 2 + MIRROR * (los - camX) * z, fx = v => cx(MIRROR < 0 ? Math.max(v, lx + 12) : Math.min(v, lx - 12 - w));   // (fx: the offense's side of the line only; a line off screen leaves that side's edge column)
  const XS = PCR_NOTE_XS; XS.length = 0; XS.push(fx(sx - w / 2), fx(xl), fx(xr), fx(sx - w * 1.5), fx(sx + w * 0.5));
  const YS = PCR_NOTE_YS; YS.length = 0; YS.push(cl(viewCenterY() - h / 2));
  for (let i = 0; i < PCR_NOTE_AV.length; i++) { const P = pcrTutScr(PCR_NOTE_AV[i]), m = PCR.tut.notePad + FIELD_TUT.board.ringYd * YD * z; YS.push(cl(P.y + m * 0.6 + 4), cl(P.y - h - m * 0.6 - 4)); }
  const NP = NOTE_BOX.pad + 4; for (let i = 0; i < 5; i++) { const b = NOTE_BOX.L[i]; if (b.f < NOTE_BOX.n - 1) continue; XS.push(fx(b.x - w - NP), fx(b.x + b.w + NP)); YS.push(cl(b.y - h - NP), cl(b.y + b.h + NP)); }   // (beside, above and below each drawn note)
  YS.push(top, bot); for (let y = bot; y > top; y -= PCR_LAY.fieldStep) YS.push(y);
  let bx = XS[0], by = YS[0], bn = 1e9;
  for (let xi = 0; xi < XS.length && bn; xi++) for (let yi = 0; yi < YS.length; yi++) { const n = pcrNoteHits(XS[xi], YS[yi], w, h); if (n < bn) { bn = n; bx = XS[xi]; by = YS[yi]; if (!n) break; } }
  if (bn) { const AP = allPlayers(); for (let i = 0; i <= PCR_LAY.fieldCols && bn; i++) { const x = cx(xl + (xr - xl) * i / PCR_LAY.fieldCols); for (let yi = 0; yi < YS.length; yi++) if (!pcrNoteHits(x, YS[yi], w, h) && pcrFieldClear(x, YS[yi], w, h, AP)) { bn = 0; bx = x; by = YS[yi]; break; } } }   // (no clear backfield spot: the field, off the whole play)
  B.x = bx + (w - ftNoteW()) / 2; B.y = by; B.w = ftNoteW(); B.h = ftNoteH(text); B.key = B.last = text; B.lU = under; B.kW = W; B.cx = camX; B.cy = camY; B.bx = bx; B.by = by; B.bw = w; B.bh = h; noteBoxSet(5, bx, by, w, h);
  return by;
}
function pcrFieldClear(x, y, w, h, AP) {   // a note's spot on the field is off every player, every route still to run and the ball's way (each + PCR_LAY.fieldPad yd)
  const m = PCR_LAY.fieldPad * YD * camZ(), X = x - m, Y = y - m, X2 = x + w + m, Y2 = y + h + m, inR = P => P.x > X && P.x < X2 && P.y > Y && P.y < Y2;
  for (let i = 0; i < AP.length; i++) if (inR(pcrTutScr(AP[i]))) return false;
  const cs = catchers(); for (let i = 0; i < cs.length; i++) { const L = cs[i].path; if (!L) continue; for (let j = 1; j < L.length; j++) for (let s = 0; s <= 6; s++) { const u = s / 6; PCR_FC_P.x = L[j - 1][0] + (L[j][0] - L[j - 1][0]) * u; PCR_FC_P.y = L[j - 1][1] + (L[j][1] - L[j - 1][1]) * u; if (inR(pcrTutScr(PCR_FC_P))) return false; } }
  if (ball && ball.inAir) { PCR_FC_P.x = ball.tx; PCR_FC_P.y = ball.ty; if (inR(pcrTutScr(PCR_FC_P))) return false; }
  return true;
}
const PCR_FC_P = { x: 0, y: 0 };
const pcrNoteH = text => ftNoteH(text) + 24 * ftNoteS();   // (ftNote's height on screen, its pin and shadow included)
function pcrNoteOut(text, x, y, t0) {   // the checked note: a check, then it peels up from its top right corner, curls and flutters off the top
  const u = (uiNow() - t0) / (PCR.tut.outS * 1000); if (u < 0 || u >= 1) return;
  const k = ftNoteS(), px = Math.min(W - 8, x + ftNoteW()), e = u * u;
  ctx.save(); ctx.translate(px, y - e * (y + 260 * k)); ctx.rotate(-1.1 * e + 0.12 * Math.sin(u * 18) * u); ctx.scale(1 - 0.25 * u, 1 - 0.55 * e); ctx.translate(-px, -y);
  ftNote(text, x, y); ftCheckMark(x + ftNoteW() - 4 * k, y + 6 * k, k);   // (the check on the note's top right corner, clear of its words)
  ctx.restore(); menuMoving = true;
}
function pcrNoteIn(text, x, y, t0) {   // the next note: drops in from just above its spot, a small overshoot and a slight tilt, then settles
  const v = (uiNow() - t0) / (PCR.tut.inS * 1000); if (v < 0) return false;
  if (v >= 1) { ftNote(text, x, y); return true; }
  const c = 1.70158, q = v - 1, b = 1 + (c + 1) * q * q * q + c * q * q;   // (ease out, with the overshoot)
  ctx.save(); ctx.translate(x, y - 60 * (1 - b)); ctx.rotate(0.07 * (1 - v)); ctx.translate(-x, -y); ftNote(text, x, y); ctx.restore(); menuMoving = true; return false;
}
function pcrNoteBtns(y, skip, tap, lab) {   // NEXT / GOT IT / CONTINUE (a section's note) and SKIP SECTION under a note at y
  const B = PCR_TUT_BTN, row = B.next.w + (skip ? 12 + PCR_TUT_BTN.skipW : 0), x = PCR_TUT_NB.x + (ftNoteW() - row) / 2; B.next.x = x; B.next.y = y; B.skip.w = skip ? PCR_TUT_BTN.skipW : 0; B.skip.x = x + B.next.w + 12; B.skip.y = y; B.n = PCR_HL.n - 1;
  menuBtn(B.next, lab || 'GOT IT', tap && tap.k === 'next' ? IN_GAME_PAPER.yellow : lab === 'NEXT' || lab === 'CONTINUE' ? IN_GAME_PAPER.red : IN_GAME_PAPER.blue, 22);
  if (skip) menuBtn(B.skip, 'SKIP SECTION', tap && tap.k === 'skip' ? IN_GAME_PAPER.yellow : IN_GAME_PAPER.white, 22);
}
function pcrTutDraw() {
  const T = PCR_TUT, s = pcrTutCur(), n = PCR_HL.n++; NOTE_BOX.n++;   // (the boxes drawn before this paint's notes are the ones that count now)
  if (rec && rec.replaying) return;
  const B = PCR_TUT_NB, d0 = ctxDepth;
  try {
    if (T.live && T.outTx) pcrNoteOut(T.outTx, T.outX, T.outY, T.outT);
    const still = pcrCamStill(uiNow());
    if (T.live && T.toNext && !T.fin && (PCR_LIVE.has(state) || state === 'done')) { ctx.save(); ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; pfOut(coldTouch() ? 'TAP TO CONTINUE' : 'CLICK TO CONTINUE', W / 2, TOP_BAR + 34, '#fffdf4', 4, 420); ctx.restore(); }   // (the rep is passed: a press ends it now, pcrTutHurry)
    if (pcrStartWait() && !(s && s.teach)) pcrStartText(RESET_N, TOP_BAR + 34, true);
    if (!s || (s.id === 'ready' && !s.teach) || !T.shown || !pcrTutShowNow(s)) return;
    const touch = coldTouch(), me = pcrMain('THROW') ? qb : pcrMain('COVER') ? pcrMineB() : pcrMineR(), N = PCR_NOTE.qb;
    const cardOff = !!s.card && N.hlN !== n;
    if (cardOff || (!me && (s.ring === 'me' || s.at === 'me' || s.tr))) PCR_HL.miss.add(T.pos + ':' + s.id + ':' + (touch ? 't' : 'l'));   // (its target is not drawn: nothing lit, the note still shows)
    menuMoving = true;
    if (s.ghost) { const gt = ghostTick(s.ghost, T.t0); if (gt >= 0) ghostDraw(s.ghost, gt); }
    const AV = PCR_NOTE_AV; AV.length = 0; if (me) AV.push(me);
    let foe = null; if (me && !pcrMain('COVER')) { let fd = 1e9; for (let i = 0; i < back7.length; i++) { const d = back7[i], q = dist(d, me); if (q < fd) { fd = q; foe = d; } } }   // (a receiver / back: the defender on him)
    const run = s.ring === 'run' ? (runner && runner !== me ? runner : rb) : null;
    const other = pcrMain('THROW') ? oo && oo.man : pcrMain('COVER') ? (me && me.man) || (pcr.g && pcr.g.man) || run : foe;   // (the rep's other man: the QB's receiver, the DB's man, the man on a receiver / back)
    if (other && other !== me) AV.push(other); if (run && run !== other) AV.push(run);
    if (s.ring === 'me' && me) ftRing(me);
    if (run) ftRing(run);
    if (s.ring === 'foe' && foe) { ftRing(foe); if (foe !== other) AV.push(foe); }
    const txt = touch ? pcrNoteW(s, true) : pcrAdTxt(s.w); if (!txt) return;
    if (B.key !== txt || B.kW !== W) { const now = uiNow(); if (B.wk !== txt) { B.wk = txt; B.w0 = now; } if (!still && now - B.w0 < PCR.tut.stillMax) { B.inT = now; menuMoving = true; return; } }   // (a new note while the camera still moves: placed once it holds still, it lands from then)
    pcrNotePlace(txt, s.pass === 'next' ? (s.keys && !touch ? 190 : 70) : touch ? 70 : 180);   // (180: the keycaps go under a laptop note)
    if (!pcrNoteIn(txt, B.x, B.y, Math.max(T.inT, B.inT))) return;   // (still landing: no prompt, no button)
    if (s.pic === 'jam') pcrJamPic(other, T.t);
    if (s.pass === 'next') { pcrNoteBtns(B.y + pcrNoteH(txt) + 8, pcrTutSkipOK(), pcrTutTap, s.secN ? 'CONTINUE' : T.L[T.i + 1] && T.L[T.i + 1].pass === 'next' ? 'NEXT' : 'GOT IT'); if (s.keys && !touch) { const O = PCR_TUT_O; O.t = T.t; O.label = ''; O.keys = pcrAdKeys(s.keys); O.labelAt = null; PCR_TUT_PT.x = B.x + B.w / 2; PCR_TUT_PT.y = B.y + pcrNoteH(txt) + 8 + PCR_TUT_BTN.next.h + 20 + COLD.keycap * (s.keys.length > 1 ? 1.1 : 0.5); coldPrompt('keys', PCR_TUT_PT, O); } return; }   // (the note's keys under its button)
    if (s.pic) return;
    if (touch && s.tr && me) { pcrTutTrail(s.tr, T.t, me); return; }   // (touch: the finger's stroke, no key)
    if (s.card && !cardOff) { ctx.save(); ctx.translate(N.hx, N.hy); ctx.rotate(N.ha); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.strokeRect(-N.hw / 2 - 6, -N.hh / 2 - 6, N.hw + 12, N.hh + 12); ctx.restore(); }   // (the sticky note's own outline, at its angle)
    const kind = touch ? s.kT : s.kL; if (!kind) return;
    const O = PCR_TUT_O; O.t = T.t; O.label = touch ? (s.labT || s.lab) : pcrAdTxt(s.lab); O.keys = kind === 'keys' ? pcrAdKeys(s.keys) : null; O.labelAt = null;
    let P = null;
    if (kind === 'bullet') { PCR_TUT_PT.x = B.x + B.w / 2; PCR_TUT_PT.y = B.y + B.h + 36 + COLD.keycap * 0.5; P = PCR_TUT_PT; }   // (laptop: the V cap or the mouse's right button, below the note)
    else if (kind === 'keys') { const sk = s.keys.length === 1; PCR_TUT_PT.x = B.x + B.w / 2; PCR_TUT_PT.y = B.y + B.h + 36 + COLD.keycap * (sk ? 0.5 : 1.1); P = PCR_TUT_PT; }   // (below the note)
    else if (kind === 'joystick') { PCR_TUT_PT.x = 170; PCR_TUT_PT.y = H - 150; P = PCR_TUT_PT; O.dir[0] = Math.sin(T.t * 2); O.dir[1] = -Math.cos(T.t * 2); }
    else if (s.at === 'tap') { PCR_TUT_PT.x = pcrSwHalfX(); PCR_TUT_PT.y = H * PCR_TRAIL.y; P = PCR_TUT_PT; }   // (touch: a tap on the swipe half)
    else if (s.at === 'me' && me) P = pcrTutScr(me);
    else if (s.at === 'rb' && rb) P = pcrTutScr(rb);
    else if (s.at === 'q') { const b = PCR_Q_BTN; PCR_TUT_PT.x = b.x + b.w / 2; PCR_TUT_PT.y = b.y + b.h / 2; P = PCR_TUT_PT; ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(P.x, P.y, Math.max(b.w, b.h) / 2 + 6, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }   // (the round R button: a ring; pcrTutShowNow holds the lesson while it is down)
    if (P && kind === 'swipe') { const d = O.dir; O.dir = tgDir(s.tg); coldPrompt(kind, P, O); O.dir = d; } else if (P) coldPrompt(kind, P, O);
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
function pcrJamPic(r, t) {   // the jam's picture on his man: touch = a finger stroking up on him; laptop = F
  if (!r) return; const P = pcrTutScr(r), O = PCR_TUT_O, d = O.dir; O.t = t; O.labelAt = null; O.label = 'JAM';
  if (coldTouch()) { O.keys = null; O.dir = 'up'; coldPrompt('swipe', P, O); O.dir = d; }
  else { O.keys = null; O.ch = 'F'; coldPrompt('key1', P, O); }
}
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
// --- player career: reminders and unlocks
// One pre-snap note at a time, each with NEXT (the snap is held), never during a play, never slowing. Reminders: a learned move (PCR_BASICS) left unused for
// PCR.rem.n[id] chances gets one note, once per move; the lessons that left PRACTICE (PCR_LEFT) show once each the first time their situation comes up.
// Both run in every key drive and his first PCR.rem.games pro games (pcr.remG). Unlocks (PCR_UNLOCK): the first pre-snap where a tool a trust milestone
// gave him can be used (pcrTier()[flag]), one note, his man ringed; using the tool checks it off. Counters on pcrForm.rem in college, pcr.rem as a pro
// (S = { u: { id: chances since the last use }, rs: notes seen, un: unlocks told, pt: plays, at: the play of the last note }).
const PCR_REM_TXT = { juke: ['Tackler close? Juke him.', 'Tackler close? Swipe: juke.'], spin: ['Grabbed? R spins you free.', 'Grabbed? Circle: spin free.'], stiff: ['Hold Q. Stiff arm him.', 'Swipe back. Stiff arm him.'],
  truck: ['Hold C. Run right through.', 'Hold still. Run right through.'], hurdle: ['Diving tackler? E: hurdle.', 'Diving tackler? Double tap.'], catchHigh: ['High ball? W goes up.', 'High ball? Swipe up.'],
  catchLow: ['Low ball? S dives for it.', 'Low ball? Swipe down.'], catchOne: ['Out of reach? D: one hand.', 'Out of reach? Swipe back.'], release: ['F and a way off the line.', 'Swipe a way off the line.'], callfor: ['Open? E calls for it.', 'Open? Tap: call for it.'] };
const pcrRemPass = () => !!(ai && ai.pre === false);   // (a receiver's / back's pass call, once the computer QB has called it)
const pcrRemPressed = () => { const r = pcrMineR(); if (!r) return false; for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.man === r && Math.abs(d.x - r.x) < REL.pressYd * YL) return true; } return false; };
const PCR_LEFT = [
  { id: 'rdy', w: 'Set? SPACE tells the QB to snap.', wt: 'Set? Tap: tells the QB to snap.', ring: true, sit: () => !pcrMain('THROW') && !pcrMain('COVER') && !basicKnown('ready') },   // (no who = every position; these are the old camp notes too, shown the first time each fits a play)
  { id: 'runQB', who: 'QB', w: 'Run call. Hand it off.', sit: () => !!pcr.col && pcrRunCall() && !basicKnown('handoff') },   // (the first run call of his college drives: what his spot does on it)
  { id: 'runWR', who: 'WR', w: 'Run play. Block your man.', sit: () => !!pcr.col && pcrPlayRun() },
  { id: 'runRB', who: 'RB', w: 'Run call. Take it and go.', sit: () => !!pcr.col && pcrPlayRun() },
  { id: 'grade', w: 'Every play grades you here.', sit: () => !pcr.col },
  { id: 'trust', w: 'Good plays earn coach trust.', sit: () => !pcr.col },
  { id: 'ptrust', w: 'Teammates trust you more each game.', sit: () => !pcr.col },
  { id: 'rshare', who: 'RB', w: 'Earn trust. Earn more carries.', sit: () => !pcr.col },
  { id: 'rpro', who: 'RB', w: 'WASD picks who you block.', wt: 'The stick picks who you block.', sit: () => !pcr.col && pcrRemPass() },
  { id: 'rgoal', who: 'RB', w: 'Goal line carries take trust.', sit: () => !pcr.col && FIELD - los <= 5 * YL },
  { id: 'djam', who: 'DB', w: 'F to jam him.', wt: 'Swipe on him: jam.', sit: () => !pcr.col },
  { id: 'jamEsc', who: 'WR', w: 'Jammed? F and away.', wt: 'Jammed? Swipe away.', sit: pcrRemPressed },
  { id: 'hands', who: 'WR', w: 'Hands on you? R fights them.', wt: 'Hands on you? Swipe to fight.', sit: pcrRemPressed },
  { id: 'stem', who: 'WR', w: 'Run at him. Then break.', sit: pcrRemPass },
  { id: 'fake', who: 'WR', w: 'F one way, then back: fake.', wt: 'Swipe one way, then back.', sit: pcrRemPass },
  { id: 'dbl', who: 'WR', w: 'F out, then up: double move.', wt: 'Swipe out, then up.', sit: () => { const r = pcrMineR(); return pcrRemPass() && !!r && !!r.route && !!r.route.double; } },   // (only on a route that IS a double move)
  { id: 'qcard', who: 'QB', w: 'Coach calls it. Read the card.', card: true, sit: () => !pcr.col && !pcrRunCall() },
  { id: 'qaway', who: 'QB', w: 'Nobody open? Aim out of bounds.', sit: () => !pcrRunCall() },
  { id: 'hole', who: 'RB', w: 'Thicker green line? Hit that gap.', sit: () => !!(ai && ai.pre === true) && !pcrRbFb() },
  { id: 'rblk', who: 'RB', w: 'BLOCK under you? Stay in. Hit the ringed man.', ring: true, sit: () => !!ai && (ai.pre === true ? pcrRbFb() : ai.pre === false && !!rb.passBlock && pcrMineP(rb)) },
  { id: 'burst', who: 'RB', lap: true, w: 'At the line, F: burst.', sit: () => !!(ai && ai.pre === true) },
];
const PCR_UNLOCK = {
  hot: { w: 'Click a receiver: hot route.', wt: 'Tap a receiver: hot route.' },
  to: { w: 'Timeouts are yours now: T.', wt: 'Timeouts are yours now.' },
  aud: { w: 'Q calls an audible now.', wt: 'AUDIBLE is yours now.' },
  wave: { w: 'Bad run call? Q waves off.', wt: 'Bad run call? Wave it off.', sit: () => pcrRunCall() },
  call: { w: 'Call your own plays now.' },
  fourth: { w: 'Fourth down is your call.', sit: () => down === 4 },
  route: { w: 'R changes your own route.', wt: 'Tap yourself: new route.', ring: true, done: () => !!pcr.g && pcr.g.routeDone === runPid },
  target: { w: 'Once a drive, E: sure look.', wt: 'Once a drive, tap: sure look.', ring: true, done: () => !!pcr.g && pcr.g.cf === runPid && pcr.g.cfSure },
  ask: { w: 'E: GIVE ME THE BALL.', wt: 'Tap yourself: GIVE ME THE BALL.', ring: true, done: () => !!pcr.g && pcr.g.askP === runPid },
  press: { w: 'E before the snap: press or off.', wt: 'Tap before the snap: press or off.', ring: true },
  shadow: { w: 'You shadow their best receiver.', ring: true },
  jump: { w: 'Free to jump routes now.', ring: true },
  blitz: { w: 'You may call your own blitz.', ring: true } };
const PCR_REM = { cur: null, held: false, inT: 0, pid: -1, pf: 0, pu: 0 };   // cur = { id, kind 'rem' | 'left' | 'un', w, ring, done }; pid = the play counted, pf / pu = chances / uses this play (bits of PCR_REM_IDS)
const PCR_REM_IDS = Object.keys(PCR_REM_TXT);
const PCR_REM_SIT = { release: pcrRemPass, callfor: pcrRemPass, catchHigh: pcrRemPass, catchLow: pcrRemPass, catchOne: pcrRemPass };   // (a reminder only before a play it can be used on: pass moves on a pass call)
function pcrRemS() { if (pcr && !pcr.col) return pcr.rem || (pcr.rem = { u: {}, rs: {}, un: {}, pt: 0, at: -99 }); const F = pcrForm || {}; return F.rem || (F.rem = { u: {}, rs: {}, un: {}, pt: 0, at: -99 }); }
const pcrRemOn = () => pcrGameOn() && !pcrTutLive() && (!!pcr.col || (pcr.remG || 0) < PCR.rem.games);   // (reminders / left-over lessons: key drives and his first pro games)
const pcrRemUp = () => !!PCR_REM.cur && pcrGameOn() && state === 'pre' && patMode === null && (!fourthPending || PCR_REM.cur.id === 'fourth') && !(rec && rec.replaying);
function pcrRemBit(i, use) { if (use) PCR_REM.pu |= 1 << i; else PCR_REM.pf |= 1 << i; }
function pcrRemWatch() {   // (every live step of his game) the chances this play gives, and what he used
  const I = PCR_REM_IDS, r = pcrMineR();
  if (state === 'run' && runner && pcrMineP(runner) && pcrTutFoe(runner)) for (let i = 0; i < 5; i++) { pcrRemBit(i, false); if (pcrTutMoved(I[i])) pcrRemBit(i, true); }   // (juke .. hurdle: a tackler closing on him)
  if (state === 'flight' && tgt && pcrMineP(tgt)) { pcrRemBit(5, false); pcrRemBit(6, false); pcrRemBit(7, false); const m = tgt.catchMode || ''; if (/jump/i.test(m)) pcrRemBit(5, true); if (/secure|dive|low/i.test(m)) pcrRemBit(6, true); if (/one/i.test(m)) pcrRemBit(7, true); }
  if ((state === 'drop' || state === 'pocket') && r && r.route && !pcrMain('THROW')) { const G = pcrWG(); pcrRemBit(8, false); pcrRemBit(9, false); if (G.relT != null) pcrRemBit(8, true); if (G.cf === runPid) pcrRemBit(9, true); }
}
function pcrRemPlayEnd(S) {   // (the play is over) chances counted against each learned move
  const I = PCR_REM_IDS; S.pt++;
  for (let i = 0; i < I.length; i++) { const b = 1 << i; if (PCR_REM.pu & b) S.u[I[i]] = 0; else if (PCR_REM.pf & b) S.u[I[i]] = (S.u[I[i]] || 0) + 1; }
  PCR_REM.pf = 0; PCR_REM.pu = 0;
}
function pcrRemPick(S) {   // the note due before this snap, or null
  const T = pcrTier(), touch = coldTouch();
  for (const f in PCR_UNLOCK) { const U = PCR_UNLOCK[f]; if (!pcrNoteW(U, touch)) continue; if (!pcr.col && T[f] && !S.un[f] && (!U.sit || U.sit())) return { id: f, kind: 'un', w: pcrNoteW(U, touch), ring: !!U.ring, done: U.done || null }; }
  if (!pcrRemOn() || S.pt - S.at < PCR.rem.gap) return null;
  for (let i = 0; i < PCR_LEFT.length; i++) { const L = PCR_LEFT[i]; if ((!L.who || L.who === pcr.pos) && !S.rs[L.id] && !(L.lap && touch) && pcrNoteW(L, touch) && L.sit()) return { id: L.id, kind: 'left', w: pcrNoteW(L, touch), ring: !!L.ring, done: null, card: !!L.card }; }
  for (let i = 0; i < PCR_REM_IDS.length; i++) { const id = PCR_REM_IDS[i], n = PCR.rem.n[id]; if (n && !S.rs[id] && PCR_BASICS[id].who.includes(pcr.pos) && basicKnown(id) && (S.u[id] || 0) >= n && (!PCR_REM_SIT[id] || PCR_REM_SIT[id]())) return { id, kind: 'rem', w: PCR_REM_TXT[id][touch ? 1 : 0], ring: false, done: null }; }
  return null;
}
function pcrRemTick() {   // (the Career game ticks, after the play's own step)
  if (!pcrGameOn() || pcrTutLive() || (rec && rec.replaying)) { PCR_REM.cur = null; return; }
  const S = pcrRemS(), R = PCR_REM;
  if (PCR_LIVE.has(state)) pcrRemWatch();
  if (state === 'done' && R.pid !== runPid) { R.pid = runPid; pcrRemPlayEnd(S); }
  if (state !== 'pre') { if (R.cur) R.cur = null; return; }
  if (!R.cur) { R.cur = pcrRemPick(S); if (R.cur) { R.inT = uiNow(); S.at = S.pt; if (R.cur.kind === 'un') S.un[R.cur.id] = 1; else S.rs[R.cur.id] = 1; } }   // (told once, whatever he does with it)
  if (R.cur && R.cur.done && R.cur.done()) { pcrRemPress(); return; }
  if (ai && !ai.snapped) { if (pcrRemUp()) { ai.wait = ai.t + 99; R.held = true; } else if (R.held) { R.held = false; ai.wait = ai.t + PCR.tut.after; } }
}
function pcrRemPress() { if (!pcrRemUp() || uiNow() < PCR_REM.inT + PCR.tut.inS * 1000) return false; PCR_REM.cur = null; menuSnd('tap', 0.45); return true; }   // (NEXT / Enter / the tool used)
function pcrRemDraw() {   // (draw(), beside pcrTutDraw) the note, NEXT under it, his man ringed for a tool of his own
  pcrFbDraw();
  if (!pcrRemUp()) return;
  const R = PCR_REM, B = PCR_TUT_NB, d0 = ctxDepth, tch = coldTouch(), y = pcrNotePlace(R.cur.w = tch ? R.cur.w : pcrAdTxt(R.cur.w0 || (R.cur.w0 = R.cur.w)), 190);
  try {
    if (R.cur.ring) { const me = pcrMain('COVER') ? pcrMineB() : pcrMain('THROW') ? qb : pcrMineR(); if (me) ftRing(me); }
    if (R.cur.card) { const N = PCR_NOTE.qb; ctx.save(); ctx.translate(N.hx, N.hy); ctx.rotate(N.ha); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.strokeRect(-N.hw / 2 - 6, -N.hh / 2 - 6, N.hw + 12, N.hh + 12); ctx.restore(); }   // (the play card, outlined)
    if (pcrNoteIn(R.cur.w, B.x, y, R.inT)) { pcrNoteBtns(y + pcrNoteH(R.cur.w) + 8, false, pcrTutTap); pcrNoteKeysDraw(R.cur.w, y + pcrNoteH(R.cur.w) + 8 + PCR_TUT_BTN.next.h, (uiNow() - R.inT) / 1000); }
  } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); }
}
const PCR_KEY_IN = /\b(SPACE|WASD|[A-HJ-Z])\b/g, PCR_KEY_C = new Map();   // (a note's words -> the keys they name, read once)
function pcrNoteKeysDraw(w, y, t) {   // the key a note names, as a picture under its button (a phone: the finger's tap or swipe)
  let K = PCR_KEY_C.get(w); if (K === undefined) { K = []; const m = w.match(PCR_KEY_IN); if (m) for (const k of m) for (const c of k === 'SPACE' ? ['Space'] : k === 'WASD' ? ['KeyW', 'KeyA', 'KeyS', 'KeyD'] : ['Key' + k]) if (K.indexOf(c) < 0) K.push(c); PCR_KEY_C.set(w, K); }
  const O = PCR_TUT_O, B = PCR_TUT_NB, tch = coldTouch(), kind = !tch ? (K.length ? 'keys' : null) : /swipe/i.test(w) ? 'swipe' : /tap|hold/i.test(w) ? 'press' : null; if (!kind) return;
  O.t = t; O.label = ''; O.labelAt = null; O.keys = kind === 'keys' ? pcrAdKeys(K) : null; PCR_TUT_PT.x = B.x + B.w / 2; PCR_TUT_PT.y = y + 20 + COLD.keycap * (K.length > 1 ? 1.1 : 0.5);
  const d = O.dir; if (kind === 'swipe') O.dir = /up|away/i.test(w) ? 'up' : /down/i.test(w) ? 'down' : MIRROR * (/back/i.test(w) ? -1 : 1) > 0 ? 'right' : 'left';
  coldPrompt(kind, PCR_TUT_PT, O); O.dir = d; menuMoving = true;
}
// the first time he lead blocks for the other back: the play goes slow and a note says what to do (once an account)
const PCR_FB = { show: false, t: 0, slo: 0, pid: -1, inT: 0, s: 3.5, w: '', stay: false, preBk: false };   // s = real seconds the note and the slow last
function pcrFbTick(dt) {
  const F = PCR_FB, live = PCR_LIVE.has(state);
  if (state === 'pre') F.preBk = !!rb.passBlock;
  if (!F.show) {
    if (live && isRunPlay && !pcr.col && !pcrTutLive() && pcrRbFb() && F.pid !== runPid) { F.pid = runPid; if (pcrSeen('fbBlock')) { F.show = true; F.stay = false; F.w = 'Lead the way. Block for him.'; F.t = 0; F.inT = uiNow(); } }
    else if ((state === 'drop' || state === 'pocket') && !F.preBk && rb.passBlock && pcrMain('CARRY') && pcrMineP(rb) && F.pid !== runPid) { F.pid = runPid; F.show = true; F.stay = true; F.w = 'Stay in. Block.'; F.t = 0; F.inT = uiNow(); }   // (sent in to block after the snap)
    return;
  }
  const real = dt / ftSlowK(), up = live && F.pid === runPid && F.t < F.s;
  F.t += real; F.slo = up && !F.stay ? Math.min(1, F.slo + real / PCR.tut.slowS) : Math.max(0, F.slo - real / PCR.tut.slowS);
  if (!live || (!up && F.slo <= 0)) { F.show = false; F.slo = 0; }
}
function pcrFbDraw() {
  const F = PCR_FB; if (!F.show || F.t >= F.s || !pcrGameOn() || (rec && rec.replaying)) return;
  const d0 = ctxDepth, B = PCR_TUT_NB, y = pcrNotePlace(F.w), me = pcrMineR();
  try { if (me) ftRing(me); pcrNoteIn(F.w, B.x, y, F.inT); } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); }
}
// --- player career: position battles
// A battle = pcr.wk.bat { g, a (the man ahead on the depth chart), b, yr, done, why (trigger), ev (3 event ids from the row's bat, the third = the head coach's lean),
// kn (the rival's known event), rs (his scores, rolled at creation: a reload never rerolls), ms (yours, null = not run), how ('play' / 'sim'), job, rem (REMATCH) }.
// Triggers (one a week, none while hurt, in the offseason or within PCR.battle.gapWk weeks of the last): the franchise's weekly roll (BATTLE.chance, its pair rule),
// back from injury, camp (pcrSeasonStart: the man ahead / a drafted rookie / the man behind a starter), a man new at his spot (pcrBatNew), grades (pcrBatGrade).
// The card (pcrBatDraw) takes the home first; START plays the next event as his own rep (pracDrillBegin, isolated: pracLive), SIM rolls his score the rival's way.
// Best of three, a tie = the starter's. OK settles it: the winner takes the spot (pracBattleSettle keeps the group, then the winner goes ahead of the loser).
function pcrBehind(me) { const R = ROSTER[season.team] || []; let k = R.indexOf(me) + 1; while (k > 0 && k < R.length && R[k].group !== me.group) k++; return k > 0 && k < R.length ? R[k] : null; }   // (the man right behind you)
function pcrBatJob(a) {   // the spot on the line: STARTING QB, WR2 ... (the starter's place in his group)
  const R = ROSTER[season.team] || [], g = a.group; let k = 0; for (let i = 0; i < R.length; i++) { if (R[i].group === g) k++; if (R[i] === a) break; }
  return (STARTERS[g] || 1) === 1 && k === 1 ? `STARTING ${g}` : `${g}${k}`;
}
function pcrBatScore(s, id, known) {   // a simmed event score (0-100) from his battle weight, the event's attribute and luck
  const B = PCR.battle.roll, a = (pcrPos().batAt || {})[id], at = a && s.raw ? (s.raw[a] || 0) / 15 : 0.5, q = pracBattleW(s) / (BATTLE.wRate + BATTLE.wAwr + BATTLE.wCond);
  let v = B.base + B.span * ((q + at) / 2 - B.mid) + BATTLE.luck * B.luckK * (Math.random() * 2 - 1);
  if (known) v *= PCR.battle.knownK;
  return Math.round(100 * Math.max(B.lo, Math.min(B.hi, v)));
}
function pcrBatMake(me, o, why) {   // a new battle against o, everything about the rival rolled now
  const R = ROSTER[season.team] || [], mA = R.indexOf(me) < R.indexOf(o), a = mA ? me : o, row = pcrPos(), ev = (row.bat || []).filter(id => PRAC_DRILLS.some(d => d.id === id));
  if (ev.length < 3) return;
  const ln = row.batLean && row.batLean[pcrCoachStyle(season.team).lean]; if (ln && ln !== ev[0] && ln !== ev[1] && PRAC_DRILLS.some(d => d.id === ln)) ev[2] = ln;
  const kn = Math.floor(Math.random() * 3), rs = ev.map((id, i) => pcrBatScore(o, id, i === kn));
  pcrWk().bat = { g: me.group, a: a.name, b: (mA ? o : me).name, yr: LEAGUE.year, done: false, why, ev, kn, rs, ms: [null, null, null], how: [], job: pcrBatJob(a), rem: !!(pcr.batFoe && pcr.batFoe.n === o.name) };
  pcrFirst('battle');
}
const pcrBatGap = () => !PCR.battle.force && !!pcr.batLast && pcrWkN() - pcr.batLast < PCR.battle.gapWk;
function pcrBatFirst(me) {   // the rival for his first starting job, always won in a battle (null = no job to win; filling in for a hurt starter is not one)
  const R = ROSTER[season.team] || [];
  if (!startersOf(season.team).has(me) || pcr.jobWon || (pcr.batFoe && pcr.batFoe.w) || (me.subFor && R.includes(me.subFor))) return null;
  const o = pcrBehind(me); return o && !isOut(o) ? o : null;
}
function pcrBatAsk(why, o) {   // queue a battle (pcrBatRoll makes it); false = one is already waiting or open
  if (pcr.batDue || (pcr.wk && pcr.wk.bat && !pcr.wk.bat.done)) return false;
  pcr.batDue = o ? { why, n: o.name } : { why }; return true;
}
function pcrBatGate() {   // before a game starts: the camp battle / first job battle exists and is over, else its card takes the home and the game waits
  if (season.week <= 1) pcrSeasonStart();
  const me = pcrMe(), W = pcrWk();
  if (me && !W.bat && !isOut(me) && !pcrHurt() && !pcrBatGap()) { const o = pcrBatFirst(me); if (o) { W.batR = 1; pcrBatMake(me, o, 'first'); } }
  if (!pcrBatOpen()) return false;
  results.screen = 'pcrhome'; return true;
}
function pcrSeatNote() {   // (pcrHomeIn) the man ahead went out and you moved up, or he is back and you moved down: told once (battles tell their own)
  const me = pcrMe(); if (!me || season.offseason || isOut(me)) return;
  const R = ROSTER[season.team] || [], S = startersOf(season.team), st = S.has(me), w = pcr.seat && pcr.seat.t === season.team ? pcr.seat : null, man = q => R.find(s => s.name === q.n);
  const tell = t => { pcrNews(t); showTopCallout(t); };
  let out = w && w.out;
  if (w && !w.st && st) { out = w.L.find(q => !man(q) || isOut(man(q))); if (out) { const p = man(out); tell(`${out.s} IS ${!p ? 'GONE' : p.inj && p.inj.weeks > 0 ? 'HURT' : 'OUT'}: YOU'RE STARTING`); } }
  else if (w && w.st && !st && out) { const p = man(out); if (p && !isOut(p) && S.has(p)) tell(`${out.s} IS BACK: YOU'RE THE BACKUP`); }
  pcr.seat = { t: season.team, st, out: st ? out || null : null, L: R.filter(s => s !== me && s.group === me.group && S.has(s)).map(s => ({ n: s.name, s: s.short })) };
}
function pcrBatRoll() {   // (pcrHomeIn) once a week
  const W = pcrWk(), me = pcrMe();
  if (W.batR || W.bat || !me || season.offseason || season.week <= 1 || season.week > SEASON_WEEKS || isOut(me) || pcrHurt()) return;
  const a = pcrAhead(), due = pcr.batDue, atAhead = !!due && !!a && (due.n ? due.n === a.name : due.why !== 'bad');   // (a waiting battle for the job right ahead never sits out the gap)
  if (pcrBatGap() && !atAhead) return;
  W.batR = 1;
  const R = ROSTER[season.team] || [];
  if (pcr.back === W.key && pcr.backBat) { pcr.backBat = false; const o = pcrBackRival(me); if (o) { pcrBatMake(me, o, 'back'); return; } }   // (back from injury: his replacement played well, win the job back)
  const d = pcr.batDue; pcr.batDue = null;
  if (d) { const o = d.n ? R.find(s => s.name === d.n && s.group === me.group) : d.why === 'bad' ? pcrBehind(me) : pcrAhead(); if (o && !isOut(o)) { pcrBatMake(me, o, d.why); return; } }   // (a man new at your spot, or your grades)
  const st = startersOf(season.team), mineA = st.has(me), L = [];
  const first = pcrBatFirst(me); if (first) { pcrBatMake(me, first, 'first'); return; }
  if (!PCR.battle.force && Math.random() >= BATTLE.chance) return;
  for (let i = 0; i < R.length; i++) { const s = R[i]; if (s !== me && s.group === me.group && !isOut(s) && st.has(s) !== mineA && Math.abs(s.stars - me.stars) <= BATTLE.gap) L.push(s); }
  if (!L.length) return;
  pcrBatMake(me, L[Math.floor(Math.random() * L.length)], 'week');
}
function pcrBatNew(p, to) {   // (tradeMove / faSign / aiPickups) a man joins a Career's team at his spot in season: a battle when the gap allows
  if (!pcr || pcr.retired || !season || to !== season.team || p.me || p.group !== pcrG(pcr)) return;
  if (season.offseason) pcr.batRookie = p.name; else pcr.batDue = { why: 'new', n: p.name };   // (an offseason arrival: camp's battle is against him)
}
function pcrBatGrade(p, me) {   // (pcrGrEnd) badN straight games under badGr as the starter, or goodN over goodGr as the backup
  const B = PCR.battle, st = pcrStarts(me), S = pcr.batGr || (pcr.batGr = { lo: 0, hi: 0 });
  S.lo = st && p < B.badGr ? S.lo + 1 : 0; S.hi = !st && p > B.goodGr ? S.hi + 1 : 0;
  if (S.lo >= B.badN) { S.lo = 0; pcr.batDue = { why: 'bad' }; } else if (S.hi >= B.goodN) { S.hi = 0; pcr.batDue = { why: 'good' }; }
}
function pcrBatOpen() {   // (pcrHomeIn, before every other card) an open battle takes the screen
  if (season.offseason) return false;
  const x = pcrWk().bat; if (!x || x.done) return false;
  if (!x.ev) { const o = pcrBatFoe(), me = pcrMe(); if (o && me) pcrBatMake(me, o, 'week'); else { x.done = true; return false; } }   // (a battle from an older build: its events rolled now)
  pcrPop = { k: 'bat', rq: [], rv: null }; sndRec('pencil', 0.7, { ms: 700, fade: 150 });
  return true;
}
const pcrBatFoe = () => { const x = pcrWk().bat, me = pcrMe(); if (!x || !me) return null; const n = x.a === me.name ? x.b : x.a; return (ROSTER[season.team] || []).find(s => s.name === n) || null; };
function pcrBatTally(x) {   // [your event wins, his, events run, decided]
  const me = pcrMe(), mA = !!me && x.a === me.name; let m = 0, h = 0, n = 0;
  for (let i = 0; i < 3; i++) { const v = x.ms[i]; if (v == null) continue; n++; if (v > x.rs[i] || (v === x.rs[i] && mA)) m++; else h++; }
  return [m, h, n, m >= 2 || h >= 2 || n >= 3];
}
const pcrBatNext = x => { if (pcrBatTally(x)[3]) return -1; for (let i = 0; i < 3; i++) if (x.ms[i] == null) return i; return -1; };
function pcrBatPlay() {   // START: the next event as his own rep (the row's REPS look when it is one of its reps)
  const x = pcrWk().bat, i = x ? pcrBatNext(x) : -1; if (i < 0) return;
  const id = x.ev[i], d = PRAC_DRILLS.find(q => q.id === id), reps = pcrPos().reps.includes(id);
  if (!d) { pcrBatSim(false); return; }
  const e = Object.create(d, { reps: { value: Math.max(1, Math.min(d.reps, PCR.battle.reps)), enumerable: true } });
  pcrPop = null; pcr.drillId = null;
  if (!pracDrillBegin('off', 'quick', [e], null, true, () => { PDR.pcrBat = { i }; if (reps) PDR.reps = true; })) { pcrPop = { k: 'bat', rq: [], rv: null }; pcrBatSim(false); }
}
function pcrBatEvDone(P, left, score) {   // (pracDrillEnd of a battle event) back on the card; LEAVE = the event stays open
  results.screen = 'pcrhome';
  const x = pcrWk().bat, i = P.pcrBat.i;
  if (!left && x && !x.done && x.ms[i] == null) { x.ms[i] = Math.round(100 * Math.max(0, Math.min(1, score))); x.how[i] = 'play'; }
  pcrPop = { k: 'bat', rq: left ? [] : [i], rv: null }; autosaveSoon();
  return null;
}
function pcrBatSim(all) {   // SIM / SIM ALL: his scores rolled the way the rival's are, revealed one after another
  const x = pcrWk().bat, me = pcrMe(); if (!x || !me || !pcrPop) return;
  for (let i = pcrBatNext(x); i >= 0; i = all ? pcrBatNext(x) : -1) { x.ms[i] = pcrBatScore(me, x.ev[i], false); x.how[i] = 'sim'; pcrPop.rq.push(i); }
  autosaveSoon();
}
function pcrBatEnd() {   // OK after the last reveal: settled
  const x = pcrWk().bat, me = pcrMe(), bt = x ? pracBattleOf(x) : null;
  pcrPop = null;
  if (!x) return;
  if (!bt || !me) { x.done = true; pcrHomeCards(); return; }
  const T = pcrBatTally(x), mA = bt.a === me, won = T[0] > T[1];
  pcrBatClose(bt, won === mA ? bt.a : bt.b, T[2] === 2);
  pcrHomeCards();
}
function pcrBatClose(bt, winner, sweep) {
  const x = pcrWk().bat, R = ROSTER[season.team], loser = winner === bt.a ? bt.b : bt.a; x.done = true;
  delete winner.subFor; delete loser.subFor;   // (the battle settles the job: a healed starter does not take it back on his own)
  const rec = pracBattleSettle(bt, winner, true); rec.by = x.how.includes('play') ? 'play' : 'sim';
  const i = R.indexOf(winner), j = R.indexOf(loser), swap = j >= 0 && i > j; if (swap) { R.splice(i, 1); R.splice(j, 0, winner); rec.took = true; }   // (the winner takes the loser's spot, the men between move down one)
  const me = pcrMe(), won = !!me && rec.win === me.name, B = PCR.battle, foe = won ? loser : winner;
  if (won) pcr.jobWon = true;
  if (swap) { pcr.dep = 0; pcrFirst(won ? 'start' : 'bench'); if (won) pcrCount('carJob', PCR.ach.job); } else pcrDepth(won ? B.dep : -B.dep);
  pcrTrust((won ? B.trust : -B.trust) * (sweep ? B.sweepK : 1));
  const F = pcr.batFoe && pcr.batFoe.n === foe.name ? pcr.batFoe : (pcr.batFoe = { n: foe.name, w: 0, l: 0 }); if (won) F.w++; else F.l++;   // (your battle rival: a rematch says so)
  pcr.batLast = pcrWkN();
  showTopCallout(won ? 'YOU WON THE BATTLE' : 'YOU LOST THE BATTLE');
  pcrNews(won ? `YOU BEAT ${foe.short} FOR ${x.job}` : `${foe.short} BEAT YOU FOR ${x.job}`);
  autoPromote(season.team); recalcTeamStars(); pcr.seat = null; autosaveSoon();   // (the battle told him itself: pcrSeatNote starts over)
  return rec;
}
// the card: both player cards face to face, VS, the job, the coach's reason, three event rows (your score + ring | name | ring + his score), the stakes in red,
// START / SIM / SIM ALL (OK once decided). A reveal = your score penciled, his counting up, a medal dropping into the winner's ring (pcrMedalAt / pcrMedalSnd)
const PCR_BAT_C = [0, 1].map(() => ({ x: 0, y: 0, w: 0, h: 0 })), PCR_BAT_B = [0, 1, 2].map(() => ({ x: 0, y: 0, w: 0, h: 0 })), PCR_BAT_Q = { x: 0, y: 0, w: 44, h: 40 }, PCR_BAT_ROW = [0, 1, 2].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
function pcrBatRowR(i) { const U = PCR.battle.ui, b = PCR_BAT_ROW[i]; b.x = W / 2 - U.dx - U.sc - 30; b.y = U.card.y + U.row[i] - 16; b.w = 2 * (U.dx + U.sc + 30); b.h = 2 * U.r + 46; return b; }   // (an event row: the tour's rect)
function pcrBatBtn(i, n) { const P = PCR.battle.ui.card, b = PCR_BAT_B[i], w = n === 1 ? 240 : 220, gap = 24; b.w = w; b.h = 64; b.x = W / 2 - (n * w + (n - 1) * gap) / 2 + i * (w + gap); b.y = P.y + P.h - PCR.battle.ui.btn; return b; }
const pcrBatMedal = v => v >= 100 * PRAC_SES.cut.gold ? 'gold' : v >= 100 * PRAC_SES.cut.silver ? 'silver' : 'bronze';
function pcrBatDraw() {
  const x = pcrWk().bat, B = PCR.battle, U = B.ui, P = U.card, me = pcrMe(), o = pcrBatFoe(), Pp = pcrPop, now = uiNow(), RV = B.rev;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  popCardFrame(P);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!x || !me || !o || !x.ev) { ctx.fillStyle = RES.line; uiText('THE BATTLE IS OFF', W / 2, P.y + 200, 700, 50, 40, 1); menuBtn(pcrBatBtn(0, 1), 'OK', RES.bright, 22); return; }
  if (!Pp.rv && Pp.rq.length) Pp.rv = { i: Pp.rq.shift(), t0: now, s: 0 };
  const rv = Pp.rv, rt = rv ? (now - rv.t0) / 1000 : 0, T1 = RV.write, T2 = T1 + RV.count, T3 = T2 + RV.drop;
  if (rv) { menuMoving = true; if (rt >= T3 + RV.hold) Pp.rv = null; }
  const mA = x.a === me.name, shown = i => !(rv && rv.i === i) && Pp.rq.indexOf(i) < 0;   // (a row still waiting for its reveal shows no scores)
  ctx.fillStyle = x.rem ? IN_GAME_PAPER.red : RES.dim; uiText(x.rem ? 'REMATCH' : 'POSITION BATTLE', W / 2, P.y + 38, 420, 28, 22, 1);
  ctx.fillStyle = RES.line; uiText(x.job, W / 2, P.y + 82, 520, 52, 48, 1);
  ctx.fillStyle = RES.dim; uiText(B.why[x.why] || B.why.week, W / 2, P.y + 120, 640, 26, 20, 1);
  for (let i = 0; i < 2; i++) { const b = PCR_BAT_C[i], m = i ? o : me; b.w = U.cw; b.h = U.ch; b.x = i ? P.x + P.w - 36 - U.cw : P.x + 36; b.y = P.y + U.cy; rosterCard(m, b, season.team, null); pcrPosStatsDraw(m, b); }
  ctx.fillStyle = RES.line; uiText('VS', W / 2, P.y + 168, 120, 50, 48, 1);
  for (let i = 0; i < 3; i++) {
    const y = P.y + U.row[i], ry = y + 36, xl = W / 2 - U.dx, xr = W / 2 + U.dx, d = PRAC_DRILLS.find(q => q.id === x.ev[i]), m = x.ms[i], h = x.rs[i];
    ctx.fillStyle = RES.line; uiText(d ? d.name : x.ev[i].toUpperCase(), W / 2, y, 2 * U.dx + 2 * U.sc, 24, 18, 1);
    ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); for (const cx of [xl, xr]) { ctx.beginPath(); ctx.arc(cx, ry, U.r, 0, 7); ctx.stroke(); } ctx.setLineDash([]);
    if (i === x.kn) drawStar(xr + U.r + 2, ry - U.r + 2, 9, '#ffd23f', '#8a5a00', 1.5);   // (his known event)
    if (m == null) continue;
    const live = !!rv && rv.i === i; if (!live && !shown(i)) continue;
    const wM = m > h || (m === h && mA), ink = w => w ? '#2e7d4f' : IN_GAME_PAPER.red;
    if (live && rv.s === 0) { rv.s = 1; sndRec('scratch', 0.45, { fade: 60 }); }
    const a = live ? Math.min(1, rt / T1) : 1; ctx.globalAlpha = a; ctx.fillStyle = live && rt < T2 ? RES.line : ink(wM); uiText(String(m), xl - U.r - U.sc / 2, ry, U.sc, 44, 40, 1); ctx.globalAlpha = 1;
    if (!live || rt >= T1) { const k = live ? Math.min(1, (rt - T1) / RV.count) : 1; ctx.fillStyle = live && rt < T2 ? RES.line : ink(!wM); uiText(String(Math.round(h * k * (2 - k))), xr + U.r + U.sc / 2, ry, U.sc, 44, 40, 1); }
    if (!live || rt >= T2) {
      const kind = pcrBatMedal(wM ? m : h), cx = wM ? xl : xr, u = live ? Math.min(1, (rt - T2) / RV.drop) : 1;
      if (live && rv.s === 1) { rv.s = 2; pcrMedalSnd(kind, RV.drop * 1000); }
      pcrMedalAt(kind, cx, ry - (1 - u * u * (3 - 2 * u)) * 120, U.r - 4, kind === 'gold' && u < 1 ? Math.cos(u * Math.PI * 2) : 1);
    }
  }
  const Tl = pcrBatTally(x), done = Tl[3] && !rv && !Pp.rq.length;
  ctx.fillStyle = RES.line; uiText(`YOU ${Tl[0]}  -  ${Tl[1]} ${o.short}`, W / 2, P.y + U.tally, 600, 36, 30, 1);
  ctx.fillStyle = IN_GAME_PAPER.red; uiText(done ? (Tl[0] > Tl[1] ? 'YOU WIN THE JOB' : 'HE TAKES THE JOB') : mA ? 'LOSE AND HE STARTS' : 'WIN AND YOU START', W / 2, P.y + U.line, 640, 40, 34, 1);
  PCR_BAT_Q.x = P.x + P.w - 62; PCR_BAT_Q.y = P.y + 16; drawHelpIcon(PCR_BAT_Q);
  if (done) { menuBtn(pcrBatBtn(0, 1), 'OK', IN_GAME_PAPER.go, 22); return; }
  const busy = !!rv || Pp.rq.length > 0;
  ['START', 'SIM', 'SIM ALL'].forEach((t, i) => menuBtn(pcrBatBtn(i, 3), t, busy ? MENU_LOCK_GREY : i === 0 ? IN_GAME_PAPER.go : RES.bright, 22, null, !busy));
}
function pcrBatClick(p) {   // (pcrPopClick while the battle card is up)
  const x = pcrWk().bat, Pp = pcrPop;
  if (!x || !x.ev || !pcrMe() || !pcrBatFoe()) { if (inBtn(p, pcrBatBtn(0, 1))) { if (x) x.done = true; pcrPop = null; pcrHomeCards(); } return true; }
  if (inBtn(p, PCR_BAT_Q)) { tourStart('pcrBat', true); return true; }
  if (Pp.rv || Pp.rq.length) { Pp.rv = null; Pp.rq.length = 0; return true; }   // (a press skips the reveals)
  if (pcrBatTally(x)[3]) { if (inBtn(p, pcrBatBtn(0, 1))) pcrBatEnd(); return true; }
  if (inBtn(p, pcrBatBtn(0, 3))) pcrBatPlay(); else if (inBtn(p, pcrBatBtn(1, 3))) pcrBatSim(false); else if (inBtn(p, pcrBatBtn(2, 3))) pcrBatSim(true);
  return true;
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
const PCR_FILMS = { cover: () => pcrFilmCover(false), blitz: () => pcrFilmCover(true), offense: () => pcrFilmOff() };   // film kinds (a row's film): cover = name the coverage, blitz = name the pressure (a back: next week's blitzes only)   // (offense = read next week's offense: a defender)
// offense film (a defensive back): three questions on next week's offense, from its own tendencies: RUN or PASS out of their favourite set, their top receiver's favourite
// route (a hash of his name over PCR_DB_FAVR), the QB's third-down favourite (the best hands of his top three). What he gets right = that game's hints (pcrDbHint, pcrWk().dbFilm)
function pcrFilmOffDone(P) {   // (the offense film's last look) what he read right = this game's hints
  const L = P.looks, ok = i => !!L[i] && L[i].pick === L[i].right;
  pcrWk().dbFilm = { opp: P.k, rp: ok(0), rt: ok(1), t3: ok(2), t3n: L[2] ? L[2].n : null };
}
const PCR_DB_FAVR = ['SLANT', 'CURL', 'POST', 'OUT', 'GO', 'DIG', 'COMEBACK'];
function pcrFilmOff() {
  const k = pcrFilmOpp() || season.team, t = tendOf(k), fm = ocFavForm(k), R = (ROSTER[k] || []).filter(q => (q.group === 'WR' || q.group === 'TE') && !isOut(q)).sort((a, b) => (b.stars || 0) - (a.stars || 0)).slice(0, 3);
  const looks = [], top = R[0], sh = q => q ? q.short || q.name : '?';
  looks.push({ q: `${fm && fm.short ? fm.short : 'Their set'}: RUN or PASS?`, ch: ['RUN', 'PASS'], right: t.pass ? 1 : 0, pick: -1, t: 0, hi: -1, tell: t.pass ? 'They throw out of it.' : 'They pound it out of it.' });
  if (top) { const fv = PCR_DB_FAVR[strHash(top.name) % PCR_DB_FAVR.length], ch = [fv]; for (let i = 1; ch.length < 3 && i < PCR_DB_FAVR.length; i++) { const o = PCR_DB_FAVR[(strHash(top.name) + i * 3) % PCR_DB_FAVR.length]; if (!ch.includes(o)) ch.push(o); }
    for (let i = ch.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const q = ch[i]; ch[i] = ch[j]; ch[j] = q; }
    looks.push({ q: `${poss(sh(top))} favourite route?`, ch, right: ch.indexOf(fv), pick: -1, t: 0, hi: 3, tell: `${sh(top)} lives on the ${fv.toLowerCase()}.` }); }
  if (R.length >= 2) { const best = R.reduce((b, q) => !b || (q.raw && b.raw && (q.raw.ctc || 0) > (b.raw.ctc || 0)) ? q : b, null), ch = R.map(sh);
    looks.push({ q: 'Third down: who gets it?', ch, right: R.indexOf(best), pick: -1, t: 0, hi: 2, tell: `On third down it goes to ${sh(best)}.`, n: sh(best) }); }
  pcrFilm = { k, st: 'card', n: 0, looks, ok: 0, off: true, top: sh(top), fm: fm && fm.short ? fm.short : '', pass: !!t.pass, fp: fm && fm.pass != null ? fm.pass : 0.5 };
  results.screen = 'pcrfilm';
}
function filmOffBoard(look) {   // the chalk board with the offense lined up; the man the question is about circled
  const B = FILM.board, O = FILM.off, chalk = '#f4f1e6';
  ctx.save(); ctx.fillStyle = '#7a5530'; ctx.fillRect(B.x - 12, B.y - 12, B.w + 24, B.h + 24); ctx.fillStyle = '#2f4a3a'; ctx.fillRect(B.x, B.y, B.w, B.h);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(244,241,230,0.45)'; ctx.beginPath(); penLine(B.x + 14, filmBY(0), B.x + B.w - 14, filmBY(0), 91, 1); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = chalk;
  const dot = (x, d, sq, sd) => { const px = filmBX(x), py = filmBY(-d); ctx.beginPath(); if (sq) ctx.rect(px - 9, py - 9, 18, 18); else penEllipse(px, py, 9, 9, sd); ctx.stroke(); };
  O.ol.forEach((x, i) => dot(x, 0.6, true, i));
  const rx = [O.r1w, O.r2w, O.te, O.r1s], rd = [0.6, 1.4, 0.6, 0.6];
  for (let i = 0; i < 4; i++) dot(rx[i], rd[i], false, 11 + i); dot(O.qb, O.qbD, false, 15); dot(O.rb, O.rbD, false, 16);
  if (look.hi >= 0) { ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 3; penEllipse(filmBX(rx[look.hi]), filmBY(-rd[look.hi]), 22, 22, 77); ctx.stroke(); }
  ctx.restore();
}
function pcrFilmOpen() { pcrFirst('film'); PCR_FILMS[pcrPos().film](); }   // (the home's FILM slot: the row's film kind)
function pcrFilmCover(blitz) {   // name-the-coverage film (blitz = only the calls that send a man): the looks are rolled here
  const k = pcrFilmOpp() || season.team, t = tendOf(k), W = FILM.w, keys = [], wts = [];
  for (const key in DEF_CALLS) {
    const c = DEF_CALLS[key]; if (!filmCallOk(c, key) || (blitz && !c.blitz)) continue;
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
    const x = 300, y = 110, w = 680, h = 400, bars = P.off ? [[P.pass ? 0.8 : 0.3, P.pass ? 'They like to throw' : 'They like to run'],
      [P.fp, P.fm ? `Favourite set: ${P.fm}` : 'No favourite set'], [0.7, `Top target: ${P.top}`]] : [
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
    if (P.off) filmOffBoard(L); else filmBoardDraw(L);
    ctx.save(); ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(`LOOK ${P.n + 1} OF ${P.looks.length}: ${P.off ? L.q : 'What coverage?'}`, FILM.board.x, 508, 600, 20, 18, 1); ctx.restore();
    for (let i = 0; i < 3; i++) {
      if (!L.ch[i]) continue;
      const b = FILM.ch(i), right = L.pick >= 0 && i === L.right, wrong = L.pick === i && i !== L.right;
      menuBtn(b, P.off ? L.ch[i] : covShow(L.ch[i]), right ? IN_GAME_PAPER.yellow : wrong ? '#e8b4a8' : RES.bright, 20, null, L.pick < 0);
      if (right) { ctx.save(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; penEllipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + 12, b.h / 2 + 10, 500 + i); ctx.stroke(); ctx.restore(); }
    }
    if (L.pick >= 0) {
      ctx.save(); ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(P.off ? L.tell : filmTell(L.call), 560, 660, 680, 30, 24, 1); ctx.restore();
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
  if (inBtn(p, MENU_NEXT)) { if (P.n + 1 < P.looks.length) P.n++; else { const ok = P.ok; pcrFilm = null; results.screen = 'pcrhome'; pcrSlot('film', ok); if (P.off) pcrFilmOffDone(P); } }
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
  for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (key === 'ypc' || key === 'ypr') { n += key === 'ypc' ? g.pc || 0 : g.rc || 0; y += key === 'ypc' ? g.py || 0 : g.ry || 0; } else t += pcrLineV(g, key); }
  return key === 'ypc' || key === 'ypr' ? (n >= 10 ? y / n : 0) : t;
}
function pcrSeasonTot(key, yr) {   // this season's total (drift)
  const me = pcrMe(); if (!me) return 0; const gs = pstGames(me.name); let t = 0, n = 0, y = 0;
  for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.yr !== yr) continue; if (key === 'ypc' || key === 'ypr') { n += key === 'ypc' ? g.pc || 0 : g.rc || 0; y += key === 'ypc' ? g.py || 0 : g.ry || 0; } else t += pcrLineV(g, key); }
  return key === 'ypc' || key === 'ypr' ? (n >= 15 ? y / n : 0) : t;
}
const pcrLineV = (g, key) => key === 'scy' ? (g.cy || 0) + (g.ry || 0) : key === 'tds' ? (g.ct || 0) + (g.rt || 0) : g[key] || 0;   // (a game line's value: scy = scrimmage yards, tds = rushing + receiving touchdowns)
const pcrFeat = f => f[0] === '#' ? (pcr.cnt && pcr.cnt[f.slice(1)]) || 0 : pcrTot(f);   // (a perk's career total: # = a Career count)
const pcrPerkOpen = id => id === pcrPos().arch[pcr.arch].sig || pcrFeat(PCR.perks[id].feat) >= PCR.perks[id].need;
const pcrSlotsBase = () => { const me = pcrMe(), s = me ? me.stars : 0; return PCR.perkSlots[s >= 5 ? 2 : s >= 4 ? 1 : 0]; };
const pcrSlots = () => pcrSlotsBase() + (pcrBuyOn('coach') ? 1 : 0);   // (a POSITION COACH lends one slot)
function pcrPerkIds() { return pcrPos().perks.filter(id => !!PCR.perks[id]); }   // (the row's perk ids, from the one table)
function pcrPerkBuy(id) {   // the next rank: upgrades you have waiting
  const me = pcrMe(), r = (pcr.perks || (pcr.perks = {}))[id] || 0; if (!me || r >= 3 || !pcrPerkOpen(id)) return;
  const c = PCR.perkCost[r]; if ((me.upg || 0) < c) return;
  me.upg -= c; pcr.perks[id] = r + 1; pcrPerkSlot(id, true); autosaveSoon();
}
function pcrPerkSlot(id, on) {
  const S = pcr.slot || (pcr.slot = []), i = S.indexOf(id);
  if (!on) { if (i >= 0) S.splice(i, 1); return; }
  pcrFirst('perk');
  if (i < 0 && S.length < pcrSlots() && (pcr.perks[id] || 0) > 0) S.push(id);
}
// INK: earned by feats only (never bought, never below NORMAL); the feat decides the attribute; at most PCR.ink.per an attribute, PCR.ink.max a career
const pcrInkOK = () => DIFFV.mode === 'dynamic' || DIFFV.mode === 'custom' || DIFFS.indexOf(DIFFV.preset) >= DIFFS.indexOf('NORMAL');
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
  if (pcrMain('THROW')) { if (lead('py')) pcrInk('pow', 'PASSING YARDS LEADER'); if (lead('pt')) pcrInk('acc', 'TD PASS LEADER'); }
  if (pcrMain('ROUTE')) { if (lead('ry')) pcrInk(low('spd', 'agi'), 'RECEIVING YARDS TITLE'); if (lead('rc')) pcrInk('ctc', 'RECEPTIONS TITLE'); }
  pcrStickSeason(yr, lead);
  if (pcr.inc && pcrSeasonTot(pcr.inc.key, yr) >= pcr.inc.n) { pcr.coins += pcr.inc.cr; (pcr.news || (pcr.news = [])).push(`INCENTIVE MET: +${pcr.inc.cr} CREDITS`); }
  const D = PCR.drift[pcr.pos] || [];
  for (let i = 0; i < D.length; i++) { const [arch, key, at, from] = D[i]; if (arch !== pcr.arch && (!from || from === pcrG(pcr)) && pcrSeasonTot(key, yr) >= at) { pcrPop = { k: 'drift', arch }; break; } }   // (from = only out of that roster group)
}
function pcrDrift(arch) {   // take the drift: one ceiling point moves from your old archetype's best attribute to the new one's
  const me = pcrMe(), A = pcrPos().arch, from = Object.keys(A[pcr.arch].w).sort((x, y) => A[pcr.arch].w[y] - A[pcr.arch].w[x])[0], to = Object.keys(A[arch].w).sort((x, y) => A[arch].w[y] - A[arch].w[x])[0];
  if (me && me.potCaps && from !== to && me.potCaps.o[to] < 15 && me.potCaps.o[from] > me.raw[from]) { me.potCaps.o[to]++; me.potCaps.o[from]--; }
  const g = pcrG({ pos: pcr.pos, arch }); if (me && me.group !== g) { me.group = g; me.tag = g; }   // (a corner drifting to safety, or back: the coach lines him up in his new group)
  pcr.arch = arch; autosaveSoon();
}
function pcrXfOffer() {   // a STAR FACTOR at a milestone (no rookie gets one): three from the existing pool for your position, shown on the UPGRADE screen's PERKS tab (bought with upgrades)
  const me = pcrMe(); if (!me || pcr.xfDone || pcr.xfIds || me.tier === 'X' || me.stars < PCR.xfStars) return;
  const pool = abilPool(me.group, 'X', false).slice(), pick3 = [];
  while (pool.length && pick3.length < 3) pick3.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  if (pick3.length) pcr.xfIds = pick3;
}
function pcrXfTake(id) { const me = pcrMe(); if (!me) return; pcrFirst('xf'); me.ability = id; me.tier = 'X'; pcr.xfDone = true; pcrAch('carXf'); autosaveSoon(); }

// --- player career: the UPGRADE screen's PERKS tab (ranks for waiting upgrades, three+ slots, and the STAR FACTOR once the milestone is reached)
const PCR_PK = pcrRects(i => ({ x: 410 + (i % 3) * 280, y: 182 + Math.floor(i / 3) * 148, w: 270, h: 136 })), PCR_PKB = pcrRects(i => { const b = PCR_PK(i); return { x: b.x + b.w - 128, y: b.y + b.h - 50, w: 118, h: 40 }; });
function pcrUpgPerksDraw() {
  const me = pcrMe(), ids = pcrPerkIds(), S = pcr.slot || [];
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(`${S.length} / ${pcrSlots()} SLOTS`, 412, 164, 400, 24, 20, 1);
  ids.forEach((id, i) => { const P = PCR.perks[id], b = PCR_PK(i), r = (pcr.perks && pcr.perks[id]) || 0, open = pcrPerkOpen(id), on = S.indexOf(id) >= 0;
    ctx.fillStyle = on ? '#fff3a0' : open ? RES.bright : '#e6e2d4'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(P.name, b.x + 12, b.y + 24, b.w - 24, 26, 20, 1);
    ctx.fillStyle = RES.dim; uiText(open ? P.line : `${Math.round(pcrFeat(P.feat))} / ${P.need} TO UNLOCK`, b.x + 12, b.y + 54, b.w - 24, 22, 15, 1);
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
function pcrPerkHelp() {   // the PERKS tab's ?
  offPopShow({ title: 'PERKS', ico: 'pdArrowUp', lines: ['Big career stats unlock perks. Upgrades buy ranks.'],
    more: `A career total, like catches or passing yards, unlocks each perk. Your archetype starts with its own. A perk's three ranks cost ${PCR.perkCost.join(', then ')} waiting upgrades. Only slotted perks work: ${PCR.perkSlots[0]} slots, ${PCR.perkSlots[1]} at 4 stars, ${PCR.perkSlots[2]} at 5. Full XP bars from games and practice bank the waiting upgrades.` });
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
const pcrInc = () => pcrPos().market.inc[0];   // (the incentive a team offers: the row's first; market.inc = the choices, each with its own name)
const pcrIncName = key => { for (const k in PCR.pos) { const M = PCR.pos[k].market, I = M && M.inc; if (I) for (let i = 0; i < I.length; i++) if (I[i].key === key) return I[i].name; } return key; };
// his group's market: the league's starters' mean asking salary at his spot over the same for QB (clamped PCR.deal.mkt), once a season; a row's market.k = a fixed share instead
const PCR_MKT = { yr: null, k: {} };
function pcrMarketK() {
  const M = pcrPos().market, g = pcrMe() ? pcrMe().group : pcr.pos; if (M.k != null) return M.k;
  if (PCR_MKT.yr !== LEAGUE.year) { PCR_MKT.yr = LEAGUE.year; PCR_MKT.k = {}; }
  if (PCR_MKT.k[g] == null) { const avg = gr => { let s = 0, n = 0; for (const t of Object.keys(ROSTER)) { if (!NFL[t]) continue; const R = (ROSTER[t] || []).filter(q => q.group === gr).slice(0, STARTERS[gr] || 1); for (const q of R) { s += askOf(q).salary || 0; n++; } } return n ? s / n : 0; };
    const q = avg('QB'), [lo, hi] = PCR.deal.mkt; PCR_MKT.k[g] = q > 0 ? Math.max(lo, Math.min(hi, avg(g) / q)) : hi; }
  return PCR_MKT.k[g];
}
const pcrRookiePay = () => { const S = PCR.week.salary, d = pcr.draft || {}; return S[Math.min(S.length - 1, Math.max(0, (d.round || 7) - 1))]; };
const pcrPay = () => pcr.pay != null ? pcr.pay : pcrRookiePay();
function pcrFairPay() {   // what he is worth a game now: stars, leverage, season grade, age
  const me = pcrMe(), D = PCR.deal; if (!me) return D.pay[0];
  const v = D.base + D.star * (me.stars || 0) + D.lev * pcrLev(null) + pcrGpaK(D.gpa) - D.age * Math.max(0, (me.age || 25) - pcrPos().market.ageAt);
  return Math.max(D.pay[0], Math.min(D.pay[1], Math.round(v * pcrMarketK())));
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
  pcrFirst('deal');
  if (results.screen !== 'pcrupg' || PCRU.tab !== 4) pcrUpgOpen(4);
  const ag = pcrBuyOn('agent'), ext = !o && (me.years || 1) <= 1, team = o ? o.team : season.team, inc = o ? o.inc : pcr.inc || pcrInc();
  const ask = o ? { yrs: o.yrs, pay: o.pay, bonus: o.bonus || 0 } : { yrs: ext ? 2 : me.years, pay: ext ? pcrOfferPay() : Math.max(pcrOfferPay(), pcrPay()), bonus: 0 };
  ngOpen({ kind: 'pcr', who: pcr, name: 'YOUR CONTRACT', dir: -1, unit: 'C', ask, yrs: o || ext ? pcrPos().market.yrs.slice() : [me.years, me.years],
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
  pcrMoveCard();
  pcrNews(`SIGNED: ${m.pay}¤ A GAME, ${yrWord(me.years)}${pcr.ntc ? ', NO-TRADE' : ''}`);
  const O = pcrOffLive(); if (O) { O.signed = 1; O.offers = O.offers.filter(o => o.team !== season.team); if (O.step === 2 || (O.step === 4 && O.mkt)) { O.mkt = null; pcrOffAdv(O); } results.screen = 'pcrhome'; }   // (the offseason chain: the step is done, back on the home)
  autosaveSoon();
}
function pcrDealFail(o, why) {   // the talks broke down: coach trust, talks closed for a few weeks; a deal that ran out goes to free agency, a free agent's team drops off the list
  pcrTrust(-PCR.deal.trust); (pcr.dl || (pcr.dl = {})).lock = pcrWkN() + PCR.deal.lockWk;
  showTopCallout(/INSULT/.test(why) ? 'THE TEAM IS INSULTED' : 'NO DEAL');
  if (o && o.fa) { pcrFaDrop(o.team); return; }
  const O = pcrOffLive(); if (o && O) { pcr.deal = null; O.gone = 1; pcrOffCard(2); return; }   // (the offseason chain: his team's offer is gone, the CONTRACT card shows what is left)
  if (o) pcrFaOffers();
}
function pcrDealMake() {   // (the CONTRACT step, once) his team's offer when his deal is up
  const me = pcrMe(); if (!me) return;
  pcr.deal = { team: season.team, pay: pcrOfferPay(), yrs: askOf(me).years, bonus: pcrBonus(pcrFairPay()), inc: pcrInc() };
}
function pcrDealGo() {   // open the talks on the deal that is waiting (an old Career's offer in $M is made again in credits)
  if (pcr.deal && pcr.deal.pay == null) pcrDealMake();
  if (pcr.deal) pcrDealTalk(pcr.deal); else pcrUpgOpen(4);
}
const PCR_FA = [];   // the free agent's offers still on the table
const pcrBanned = k => !!(pcr.ban && pcr.ban[k] >= LEAGUE.year);   // (a team that released him on his demand: closed to him for PCR.off.rel.banYrs seasons)
function pcrRoleAt(k) { const me = pcrMe(), g = me ? me.group : pcrG(pcr), s = me ? scoreOf(me) : 0; return g + (1 + (ROSTER[k] || []).filter(q => q !== me && q.group === g && scoreOf(q) > s).length); }   // (where he would line up there: WR2)
function pcrOfferList(n, tryout, payK, skip) {   // n (or [lo, hi]) teams by need and fit, never his team, a banned one or skip's; pay around his worth x payK (tryout = one-year minimum deals). L.rest = the next teams in line
  const me = pcrMe(), a = askOf(me), F = { pos: pcr.pos, arch: pcr.arch }, fair = pcrFairPay(), D = PCR.deal;
  const ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team && !pcrBanned(k) && !(skip && skip.indexOf(k) >= 0)).map(k => [k, pcrNeed(k, pcrG(pcr)) + 0.3 * pcrFit(k, F) + Math.random()]).sort((x, y) => y[1] - x[1]);
  const m = Array.isArray(n) ? n[0] + Math.floor(Math.random() * (n[1] - n[0] + 1)) : n, L = [];
  for (const [k] of ks.slice(0, m)) L.push({ team: k, pay: tryout ? D.pay[0] : Math.max(D.pay[0], Math.min(D.pay[1], Math.round(fair * (payK || 1) * (0.8 + Math.random() * 0.4)))), yrs: tryout ? 1 : 1 + Math.floor(Math.random() * Math.min(4, a.years + 2)), role: pcrRoleAt(k), bonus: tryout ? 0 : pcrBonus(fair), inc: pcrInc(), fa: true, tryout: !!tryout });
  L.rest = ks.slice(m).map(x => x[0]);
  return L;
}
function pcrFaOffers(tryout) {   // free agency: 3-5 teams by need and fit, pay around his worth (tryout = cut: one-year minimum deals)
  PCR_FA.length = 0; PCR_FA.push(...pcrOfferList(PCR.off.fa, tryout));
  pcr.deal = null; pcrPop = { k: 'fa', offers: PCR_FA, tryout: !!tryout };
}
function pcrFaPick(o, take) { if (o.tryout || take) pcrDealDone(o.team, { pay: o.pay, yrs: o.yrs, bonus: o.bonus || 0 }, [], o.inc, 'new'); else pcrDealTalk(o); }   // (a tryout or an offer taken as it stands signs at once; a real offer is talked over)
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
  const inc = pcr.inc || pcrInc(), got = inc ? Math.max(0, pcrSeasonTot(inc.key, yr)) : 0;
  const rows = [['PAY', `${pcrPay()} ¤ A GAME`], ['YEARS LEFT', yrWord(me.years || 1)], ['SIGNING BONUS', `${pcr.bonus0 || 0} ¤`], ['INCENTIVE', inc ? `${inc.n} ${pcrIncName(inc.key)}: +${inc.cr} ¤` : 'NONE'], ['NO-TRADE CLAUSE', pcr.ntc ? 'YES' : 'NO']];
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
  if (why) { ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText(why, R.x + R.w / 2, R.y - (TOUCH ? 24 : 16), R.w + 10, TOUCH ? 46 : 16, 12, TOUCH ? 2 : 1); }
  if (season.offseason) menuBtn(PCRU_CON.ret, 'RETIRE', '#e8c9c4', 20);
}
function pcrConClick(p) {
  if (inBtn(p, PCRU_CON.btn)) { if (pcrDealMay()) { pcrSnd('locked'); return; } pcrSnd('folder'); if (pcr.deal) pcrDealGo(); else pcrDealTalk(null); return; }
  if (season.offseason && inBtn(p, PCRU_CON.ret)) { pcrSnd('folder'); pcrPop = { k: 'retire' }; }
}
// moves: p.me changes teams; season.team / MATCH follow him (the computer's coach stays theirs), chemistry resets, most trust resets
function pcrMove(k, why, wish, how) {   // (wish = a team on his trade demand's wish list: more trust kept; how = 'cpu' his team dealt him / 'demand' his demand went through, else a signing: 'rel' after a release, 'fa' in free agency)
  const me = pcrMe(), R0 = ROSTER[season.team], R1 = ROSTER[k]; if (!me || !R1 || k === season.team) return;
  const old = season.team, trade = why === 'TRADED TO', got = trade ? pickPackage(Math.max(1, tvPlayer(me))).replace(/ \+ /g, ', ') : null;   // (a trade's return: the picks his trade value fetches, before he moves)
  pcr.moved = { team: k, old, why, how: how || (trade ? 'cpu' : pcr.relBy ? 'rel' : 'fa'), got }; pcr.relBy = null;   // (the move card on his home: pcrMoveCard)
  if (got) pcrNews(`THE ${pcrNick(old)} GOT ${got}`); if (why === 'TRADED TO') pcrFirst('trade'); if (why === 'TRADED TO') (pcr.exT || (pcr.exT = [])).push(old);   // (REPORT CARD'S IN: a team that traded you)
  R0.splice(R0.indexOf(me), 1); uniqueNum(R1, me); R1.splice(depthAt(R1, me), 0, me);
  if (krTags[old] === me.name) delete krTags[old];
  season.team = k; MATCH.you = k; if (MATCH.opp === k) MATCH.opp = old;
  if (!season.offseason && season.week <= SEASON_WEEKS && gameOf(season.week)) seasonMatch(); else defaultKits();
  pcr.chem = {}; pcr.dep = 0; pcr.td = null; pcr.trust = Math.round(pcr.trust * (PCR.off.move.keep + (wish ? PCR.off.move.wish : 0)) + PCR.off.move.base);
  recalcTeamStars(); (pcr.news || (pcr.news = [])).push(`${why} THE ${(NFL[k] ? NFL[k].nick : k).toUpperCase()}`);
  autosaveSoon();
}
// DEMAND TRADE over a few weeks (pcr.td = { w0, reason, wish, lev, stage, promise, esc, hold, offer, late, post }, saved with the Career; cleared by pcrMove and at season end):
// week 0 the ask (a reason and the team he wants, t.dest); week 1 the front office answers (SHOPPING YOU / a counter / NO); after a NO or a stall, one escalation a week
// (GO PUBLIC / HOLD OUT); resolved by PCR.off.demand.weeks; fully escalated it always goes through by the last week. Past the deadline it waits for the offseason
const PCR_TD_R = ['time', 'win', 'money', 'home'], PCR_TD_RN = { time: 'PLAYING TIME', win: 'WANT TO WIN', money: 'MONEY', home: 'GO HOME' };
const pcrNews = s => (pcr.news || (pcr.news = [])).push(s);
let PCR_DEST = null;   // (the DEMAND TRADE team picker's answer, 12's teamPick 'pcrdest')
function pcrDestPick(then) { PCR_DEST = then; teamPick = 'pcrdest'; pickConf = 'AFC'; }
function pcrDemandAsk(reason, dest) {   // the ask: costs trust and fans now
  const D = PCR.off.demand; pcr.coins -= PCR.cost.trade; pcrSnd('coin'); pcrTrust(-D.t); LEAGUE.fans = Math.max(0, (LEAGUE.fans || 0.4) - D.f);
  pcr.td = { w0: season.week, reason, wish: [dest], dest, lev: 0, stage: 'ask', promise: null, esc: 0, agent: 0, hold: 0, offer: '', late: false };
  pcr.td.lev = pcrLev(pcr.td);
  if (pcr.tdBroken) { pcr.tdBroken = false; pcrTdTrade(); return; }   // (a broken promise: this one is granted)
  pcrNews('YOU ASKED FOR A TRADE: ' + PCR_TD_RN[reason]); pcrPop = { k: 'td' }; autosaveSoon();
}
function pcrTdTrade() {   // the deal: the team he asked for, else a wish-list team (a no-trade clause = wish-list teams only), else the teams that need him
  const t = pcr.td, wish = t ? t.wish : [], ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team && !pcrBanned(k));
  let k = t && ks.indexOf(t.dest) >= 0 ? t.dest : wish.length && (pcr.ntc || Math.random() < PCR.off.demand.wishP) ? wish[Math.floor(Math.random() * wish.length)] : null;
  if (!k) { if (pcr.ntc) { pcr.td = null; pcrNews('NO WISH-LIST TEAM WOULD DEAL'); return; } const L = ks.sort((a, b) => pcrNeed(b, pcrG(pcr)) - pcrNeed(a, pcrG(pcr))); k = L[Math.floor(Math.random() * Math.min(6, L.length))]; }
  const w = wish.indexOf(k) >= 0; pcr.td = null; pcrAch('carPlTrade'); pcrMove(k, 'TRADED TO', w, 'demand');
}
function pcrTdWeek() {   // (pcrGameDone, every week) the front office's side of it
  const t = pcr.td, D = PCR.off.demand, me = pcrMe(); if (!t || !me) return;
  const soft = (1 - pcrCoachStyle(season.team).minus) * PCR.off.thr.styleK;   // (a lenient coach gives in earlier and breaks more promises, a strict one the other way)
  if (t.promise) {   // a counter he took: kept = trust back, broken = his next demand is granted
    if (Math.random() < D.keep - soft * PCR.off.thr.breakK) { if (t.promise === 'start' && !pcrStarts(me)) { const a = pcrAhead(); if (a) pcr.batDue = { why: 'good', n: a.name }; } else if (t.promise === 'ext') me.years = (me.years || 1) + D.extYrs;
      pcrTrust(D.t); pcrNews('PROMISE KEPT: ' + (t.promise !== 'start' ? 'EXTENSION SIGNED' : pcrStarts(me) ? 'YOU START' : 'A SHOT AT THE JOB')); }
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
  if (t.stage === 'ask') return ['TRADE DEMAND SENT', t.dest ? `You want the ${pcrNick(t.dest)}` : `Wish list: ${t.wish.map(k => NFL[k] ? NFL[k].abbr || k : k).join(', ')}`];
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
  if (Math.random() < PCR.off.cpuTrade * (1 + (50 - pcr.trust) / 50)) { const ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team && !pcrBanned(k)); pcrMove(ks[Math.floor(Math.random() * ks.length)], 'TRADED TO'); }
}
// the offseason (inside the franchise's own order: awards -> Paper Bowl -> the chain below -> the draft, simmed -> offFinishFA): the training block, your requests
const PCR_CAMP = ['CAMP', 'TEAMMATES', 'GAUNTLET', 'BODY', 'PLAYBOOK', 'REST'];
function pcrCampWk() { const k = 'off:' + LEAGUE.year; if (!pcr.camp || pcr.camp.key !== k) pcr.camp = { key: k, slots: [], gauntlet: false }; return pcr.camp; }
function pcrCampDo(i) {
  const C = pcrCampWk(), O = PCR.off.camp, me = pcrMe(); if (C.slots.length >= O.weeks || !me) return;
  if (i === 2) { if (C.gauntlet) return; C.gauntlet = true; pcr.gauntlet = true; C.slots.push('gauntlet'); pcrDrill(); return; }
  C.slots.push(PCR_CAMP[i].toLowerCase());
  if (i === 0) pcrXp(O.xp); else if (i === 1) pcrChemAdd(pcrRepsMan(), O.chem);
  else if (i === 3) { me.cond = 100; pcrXp(O.xp / 2); } else if (i === 4) pcrXp(O.xp * 0.8); else me.cond = Math.min(100, (me.cond ?? 100) + O.energy);
  autosaveSoon();
}
function pcrWishes(O) {   // (the DRAFT step) the REQUESTS card's asks: a granted spot gets the best free agent of that group the cap fits (else the draft may cover it), a named one is signed if he fits
  const A = O.ask; O.askRes = []; if (!A) return;
  const R = ROSTER[season.team], fits = q => payroll(season.team) + payOf(q) <= capOf(season.team);
  const sign = p => { FA_POOL.splice(FA_POOL.indexOf(p), 1); p.signed = true; delete p.from; R.splice(depthAt(R, p), 0, p); pcrNews(`FRONT OFFICE SIGNED ${p.short}`); return p.short; };
  if (A.fa) { const p = FA_POOL.find(q => q.name === A.fa); O.askRes.push({ w: p ? p.short : A.fa, r: !A.yes[0] ? 'ign' : p && fits(p) ? 'signed' : 'room', who: A.yes[0] && p && fits(p) ? sign(p) : '' }); return; }
  A.g.forEach((g, i) => { if (!A.yes[i]) { O.askRes.push({ w: g, r: 'ign' }); return; }
    const p = FA_POOL.filter(q => q.group === g && fits(q)).sort((a, b) => b.stars - a.stars)[0];
    O.askRes.push(p ? { w: g, r: 'signed', who: sign(p) } : { w: g, r: 'room' }); });   // ('room' waits for the draft: DRAFTED ONE or NO ROOM)
}
function pcrDraftNews() {   // (draftFinish: a rookie at your spot is a job threat)
  const D = OFF && OFF.draft; if (!D) return;
  const mine = (ROSTER[season.team] || []).filter(p => p.fresh && p.group === pcrG(pcr) && !p.me);
  for (const p of mine) (pcr.news || (pcr.news = [])).push(`THE TEAM DRAFTED ${p.short} AT YOUR SPOT`);
  if (mine.length) pcr.batRookie = mine.reduce((a, b) => b.stars > a.stars ? b : a).name;   // (camp's battle is against him)
  const O = pcrOffLive(); if (O && O.askRes) for (const e of O.askRes) if (e.r === 'room' && (ROSTER[season.team] || []).some(p => p.fresh && p.group === e.w)) e.r = 'drafted';   // (a granted spot nobody signed: the draft may have filled it)
}
function pcrSeasonStart() {   // (a new season's first home, or before its first game): camp's battle against a rookie drafted at your spot, else your first starting job, else the man ahead, else the man behind a starter within BATTLE.gap stars
  if (pcr.yrSeen === LEAGUE.year) return; pcr.yrSeen = LEAGUE.year;
  const me = pcrMe(), rk = pcr.batRookie; pcr.batRookie = null; if (!me) return;
  if (pcrCut(me) || isOut(me) || pcrHurt() || pcrBatGap()) return;
  const R = ROSTER[season.team] || [], r = rk && R.find(s => s.name === rk && s.group === me.group && !isOut(s)), a = pcrAhead(), b = pcrBehind(me);
  const f = pcrBatFirst(me), o = r || f || (a && !isOut(a) ? a : b && !isOut(b) && Math.abs(b.stars - me.stars) <= BATTLE.gap ? b : null);
  if (o) { pcrWk().batR = 1; pcrBatMake(me, o, o === f ? 'first' : r && r.fresh ? 'rookie' : 'camp'); }
}

function pcrCampDraw() {   // the offseason's training block (home's right panel)
  const U = PCR.homeUi, C = pcrCampWk(), O = PCR.off.camp;
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('TRAINING BLOCK', 700, 256, 300, 22, 17, 1);
  for (let i = 0; i < O.weeks; i++) { const b = U.cslot(i), sl = C.slots[i]; ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash(sl ? [] : [6, 5]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
    if (sl) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(sl.toUpperCase(), b.x + b.w / 2, b.y + b.h / 2, b.w - 8, b.h - 8, 14, 1); } }
  const open = C.slots.length < O.weeks;
  PCR_CAMP.forEach((t, i) => menuBtn(U.camp(i), t, RES.bright, 13, null, open && !(i === 2 && C.gauntlet)));
}

// --- player career: the offseason chain (CONTINUE walks AWARDS / OFFERS / CONTRACT / REQUESTS / STAY OR GO / DRAFT: a strip of steps on the home's panel, each step a card over the home)
// pcr.off = { yr, step (the step CONTINUE is on: 0 = the awards are still running, 5 = the draft), done / skip / seen (by step), up (his deal ran out), offers (real offers:
// { team, role, pay, yrs, bonus, inc, fa }), interest (teams that would trade for him), pick { g, fa } (the REQUESTS card's picks), ask { g, fa, yes } (sent: the front office's
// answer is rolled at once), askRes (after the draft), ign (asks it ignored), out (the STAY OR GO answer), sh / tm (SHOW THEM THE OFFER / TEST THE MARKET used), gone (his team
// pulled its offer), signed, mkt (a granted release's market, until he signs) }; saved with the Career, cleared at the new season
const PCR_OFF_S = ['AWARDS', 'OFFERS', 'CONTRACT', 'REQUESTS', 'STAY OR GO', 'DRAFT'];
function pcrOff() { const y = LEAGUE.year; if (!pcr.off || pcr.off.yr !== y) pcr.off = { yr: y, step: 0, done: [], skip: [], seen: [], up: false, offers: [], interest: [], pick: { g: [], fa: null }, ask: null, askRes: null, ign: 0, out: null }; return pcr.off; }
const pcrOffLive = () => !!pcr && !!season && season.offseason && !!pcr.off && pcr.off.yr === LEAGUE.year && pcr.off.step > 0 ? pcr.off : null;
function pcrOffUp() { pcrOff().up = true; }   // (offLeague: his deal ran out; the team's offer is made at the CONTRACT step)
function pcrOffStart() {   // (the Paper Bowl's NEXT) AWARDS is done: the phone rings
  const O = pcrOff(); if (O.step) return O;
  O.step = 1; O.done[0] = 1; O.up = O.up || !!pcr.deal;
  const lev = pcrLev(null), C = PCR.off.chain, weak = lev < PCR.off.thr.weak;
  if (O.up) { O.offers = pcrOfferList(PCR.off.fa); O.interest = []; }
  else { const n = weak ? 0 : Math.max(1, Math.round((lev - PCR.off.thr.weak) / (1 - PCR.off.thr.weak) * C.phone)), L = pcrOfferList(n);
    O.offers = L.slice(); O.interest = weak ? [] : L.rest.slice(0, C.intN); }
  autosaveSoon(); return O;
}
function pcrOffNeed(O, s) {   // '' = step s may be passed, else what it still needs
  if (s === 2 && O.up && !O.signed) return 'Sign a deal to go on';
  if (s === 4 && O.mkt) return 'Pick your new team';
  return '';
}
function pcrOffAdv(O) {   // the step on is done: on to the next one that applies (CONTRACT only when his deal is up or the folder would let him extend)
  O.done[O.step] = 1; pcrPop = null;
  while (O.step < 5) { O.step++; if (O.step === 2 && !O.up && pcrDealMay()) { O.skip[2] = 1; O.done[2] = 1; continue; } break; }
  autosaveSoon();
}
function pcrOffNext() {   // CONTINUE in the offseason: awards / Paper Bowl first (the franchise's screens), then the step's card; a step seen with nothing left moves on
  if (!OFF || !OFF.stage) { pcrFirst('off'); offBegin(); return; }
  const O = pcrOffLive() || pcrOffStart();
  if (O.step < 5 && (!O.seen[O.step] || pcrOffNeed(O, O.step))) { pcrOffCard(O.step); return; }
  if (O.step < 5) pcrOffAdv(O);
  if (O.step < 5) { pcrOffCard(O.step); return; }
  O.done[5] = 1; pcrWishes(O); autosaveSoon(); offToDraft();
}
function pcrOffCard(s) {   // open step s's card over the home
  const O = pcrOffLive(); if (!O) return;
  results.screen = 'pcrhome'; O.seen[s] = 1; pcrTeamMenu = false;
  if (s === 2 && O.up && !pcr.deal && !O.gone && !O.signed) pcrDealMake();
  if (s === 3 && pcr.req && pcr.req.late) { if (pcr.req.k === 'pos' && O.pick.g.indexOf(pcr.req.g) < 0) O.pick.g.push(pcr.req.g); pcr.req = null; }   // (a request that waited past the deadline is on the card)
  if (s === 4 && O.mkt) { pcrPop = { k: 'fa', offers: O.mkt, tryout: O.mkt.every(o => o.tryout), take: true }; return; }
  pcrPop = { k: 'off', s };
}
const pcrOffBest = O => O.offers.reduce((m, o) => !m || o.pay > m.pay ? o : m, null);
const pcrOffAskP = () => { const W = PCR.off.wish; return Math.max(0, Math.min(1, W.odds * (W.trustW * pcr.trust / 100 + (1 - W.trustW) * pcrLev(null)))); };
function pcrOffRelP(O) {   // the odds his team lets him go: leverage up, his value to them down, a real offer or an ignored ask up; past sure leverage they nearly always do
  const R = PCR.off.rel, me = pcrMe(), lev = pcrLev(null); if (!me) return 0;
  const v = (startersOf(season.team).has(me) ? R.vStart : 0) + (pcrPay() < pcrFairPay() ? R.vCheap : 0) + ((me.age || 25) <= R.young ? R.vYoung : 0);
  let p = R.base + R.lev * lev - v + (O.offers.length ? R.offer : 0) + (O.ign ? R.ign : 0);
  if (lev >= R.sure) p = Math.max(p, R.sureP);
  return Math.max(R.min, Math.min(R.max, p));
}
const pcrOffMkt = O => pcrLev(null) < PCR.off.thr.weak ? 'TRYOUTS ONLY' : O.offers.length ? `${O.offers.length} TEAM${O.offers.length > 1 ? 'S' : ''} WOULD HONOR AN OFFER` : 'TEAMS WOULD BID LOW';
const pcrOffFas = () => FA_POOL.filter(q => pcrPos().wish.indexOf(q.group) >= 0).sort((a, b) => b.stars - a.stars).slice(0, 5);   // (the REQUESTS card's named free agents: the best at the spots he may ask for)
const pcrNick = k => (NFL[k] ? NFL[k].nick : k).toUpperCase();
function pcrOffText(P) {
  const O = pcrOffLive(); if (!O) return ['', ''];
  if (P.k === 'offFa') return ['NAME A FREE AGENT', pcrOffFas().length ? 'Who should they sign?' : 'Nobody out there'];
  if (P.k === 'offRel') return ['DEMAND A RELEASE?', pcrOffMkt(O)];
  if (P.s === 1) return ['THE PHONE', O.offers.length ? (O.up ? 'Teams want you. Hear your team next' : 'Only a trade or a release frees you') : 'A quiet phone this year'];
  if (P.s === 2) { const d = pcr.deal; if (!O.up) return ['EXTEND YOUR DEAL?', 'Lock in more years now'];
    return ['YOUR DEAL IS UP', d ? `${pcrNick(season.team)}: ${d.pay}¤ A GAME FOR ${yrWord(d.yrs)}` : O.offers.length ? 'Your team pulled its offer' : 'Nobody is left. Try out']; }
  if (P.s === 3) { const k = O.pick; return ['ASK FOR HELP', k.fa ? `Sign ${(FA_POOL.find(q => q.name === k.fa) || { short: k.fa }).short}` : k.g.length ? `Help at ${k.g.join(', ')}` : `Pick up to ${PCR.off.askN} spots or one free agent`]; }
  if (P.s === 4) return ['STAY OR GO?', 'One ask this offseason'];
  return ['', ''];
}
function pcrOffLabels(P) {
  const O = pcrOffLive(); if (!O) return ['OK'];
  if (P.k === 'offFa') return pcrOffFas().map(q => `${q.short}\n${q.group} ${q.stars}★`).concat(['BACK']);
  if (P.k === 'offRel') return ['DEMAND IT', 'BACK'];
  if (P.s === 1) return ['OK'];
  if (P.s === 2) { if (!O.up) return ['TALK IT OVER', 'NOT NOW']; const L = [];
    if (pcr.deal) { L.push('SIGN', 'TALK IT OVER'); if (!O.sh && pcrOffBest(O)) L.push('SHOW THEM THE OFFER'); }
    if (O.offers.length) L.push('TAKE ANOTHER OFFER');
    if (!O.tm && (pcr.deal || O.offers.length)) L.push('TEST THE MARKET');
    return L.length ? L : ['TRYOUTS']; }
  if (P.s === 3) return pcrPos().wish.concat(['FREE AGENT', 'SEND', 'SKIP']);
  if (P.s === 4) return ['STAY', 'DEMAND A TRADE', 'DEMAND A RELEASE'];
  return ['OK'];
}
function pcrOffBtn(P, i, n) {   // the REQUESTS card: the spots in one row, the rest under them; every other card one row
  const R = PCR.homeUi.popOff, b = PCR_POPB[Math.min(i, PCR_POPB.length - 1)], gap = 14; b.wrap = P.k === 'off' || P.k === 'offRel' ? 2 : 0;   // (two lines for a long label; the free agents' labels carry their own line break)
  if (P.k === 'off' && P.s === 3) { const g = pcrPos().wish.length, top = i < g, m = top ? g : n - g, j = top ? i : i - g, w = (R.w - 40 - (m - 1) * gap) / m;
    b.x = R.x + 20 + j * (w + gap); b.y = R.y + R.h - (top ? 166 : 84); b.w = w; b.h = 64; return b; }
  const w = (R.w - 40 - (n - 1) * gap) / n; b.x = R.x + 20 + i * (w + gap); b.y = R.y + R.h - 84; b.w = w; b.h = 64; return b;
}
const pcrOffSel = (P, i) => { const O = pcrOffLive(); return !!O && P.k === 'off' && P.s === 3 && ((i < pcrPos().wish.length && O.pick.g.indexOf(pcrPos().wish[i]) >= 0) || (i === pcrPos().wish.length && !!O.pick.fa)); };
function pcrOffSlip(o, x, y, w, h, terms) {   // an offer's paper slip: the logo, the team, the role, the pay and years (terms false = interest only)
  ctx.save(); ctx.fillStyle = 'rgba(40,25,5,0.2)'; ctx.fillRect(x + 4, y + 5, w, h); ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  const k = terms ? o.team : o; drawLogo(k, x + w / 2, y + (terms ? 34 : h / 2 - 8), terms ? 44 : 34);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!terms) { uiText(pcrNick(k), x + w / 2, y + h - 14, w - 8, 16, 13, 1); ctx.restore(); return; }
  uiText(pcrNick(k), x + w / 2, y + 70, w - 10, 20, 16, 1); ctx.fillStyle = RES.dim; uiText(o.role, x + w / 2, y + 92, w - 10, 18, 15, 1);
  ctx.fillStyle = RES.line; uiText(`${o.pay}¤ A GAME`, x + w / 2, y + 114, w - 10, 20, 17, 1); uiText(yrWord(o.yrs), x + w / 2, y + 134, w - 10, 18, 15, 1);
  ctx.restore();
}
function pcrOffDraw(P) {   // the card's own art under its two lines: offer slips, the odds as pencil bars
  const O = pcrOffLive(), R = PCR.homeUi.popOff, S = R.slip; if (!O) return;
  const bar = (lab, v, y) => { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(lab, R.x + 40, y + 9, 230, 22, 16, 1); pencilBar(R.x + 280, y, R.w - 320, 18, v, v >= 0.6 ? 'green' : v >= 0.3 ? 'yellow' : 'red', 16, 6); };
  if (P.k === 'offRel') { bar('THEY LET YOU GO', pcrOffRelP(O), R.y + 160); return; }
  if (P.k !== 'off') return;
  if (P.s === 1) { const n = O.offers.length, x0 = R.x + (R.w - (n * S.w + (n - 1) * S.gap)) / 2;
    O.offers.forEach((o, i) => pcrOffSlip(o, x0 + i * (S.w + S.gap), R.y + S.y - 96, S.w, S.h, true));
    const m = O.interest.length, iw = 120, ix = R.x + (R.w - (m * iw + (m - 1) * S.gap)) / 2;
    if (m) { ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText('WOULD TRADE FOR YOU', R.x + R.w / 2, R.y + S.y + 72, 400, 18, 15, 1); }
    O.interest.forEach((k, i) => pcrOffSlip(k, ix + i * (iw + S.gap), R.y + S.y + 88, iw, 76, false)); return; }
  if (P.s === 2 && O.up) { const b = pcrOffBest(O); if (b) { ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText('BEST OTHER OFFER', R.x + R.w / 2, R.y + S.y - 112, 300, 18, 15, 1); pcrOffSlip(b, R.x + (R.w - S.w) / 2, R.y + S.y - 96, S.w, S.h, true); } return; }
  if (P.s === 3) { bar('THEY LISTEN', pcrOffAskP(), R.y + 160); return; }
  if (P.s === 4) { bar('A RELEASE', pcrOffRelP(O), R.y + 160); ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText(pcrOffMkt(O), R.x + R.w / 2, R.y + 214, R.w - 80, 20, 17, 1); }
}
function pcrOffTrade(O, forced, dest) {   // DEMAND A TRADE: one answer. Yes = the team he picked; a forced one (no dest) = a team with a real offer first, then one that showed interest
  const D = PCR.off.demand, C = PCR.off.chain, t0 = season.team;
  if (forced || Math.random() < D.shop + pcrLev(null) * D.shopLev + O.ign * C.ignK) {
    pcr.td = { dest, wish: dest ? [dest] : (O.offers.length ? O.offers.map(o => o.team) : O.interest).filter(k => ROSTER[k] && !pcrBanned(k)) }; pcrTdTrade(); pcr.td = null;
    if (season.team !== t0) { O.offers = O.offers.filter(o => o.team !== season.team); pcrPostAdd(`${NFL[t0].nick} Trade ${pcrMe().short}`, 'He asked out. They found a deal.'); return ['TRADED', `Welcome to the ${pcrNick(season.team)}`]; }
    return ['NO DEAL', 'Nobody would trade for you']; }
  pcrTrust(-C.noT); pcrPostAdd(`${NFL[t0].nick} Keep ${pcrMe().short}`, 'His trade demand was turned down.'); pcrNews('TRADE DEMAND: THEY SAID NO');
  return ['THEY SAID NO', 'You stay put this year'];
}
function pcrOffRelease(O) {   // DEMAND A RELEASE: granted = his deal and unpaid bonus are gone, that team is closed, fans drop, he picks from his market; refused = a trade, or a flat no
  const R = PCR.off.rel, me = pcrMe(), old = season.team;
  if (Math.random() < pcrOffRelP(O)) {
    pcr.deal = null; pcr.bonus0 = 0; pcr.ntc = false; me.years = 1; delete me.signed;
    (pcr.ban || (pcr.ban = {}))[old] = LEAGUE.year + R.banYrs; (pcr.exT || (pcr.exT = [])).push(old); pcr.relBy = old;
    LEAGUE.fans = Math.max(0, (LEAGUE.fans ?? 0.4) - R.fans);
    const weak = pcrLev(null) < PCR.off.thr.weak, keep = weak ? [] : O.offers.filter(o => !pcrBanned(o.team));
    O.mkt = weak ? pcrOfferList(PCR.off.fa, true) : keep.concat(pcrOfferList(Math.max(1, PCR.off.fa[0] - keep.length), false, R.payK, keep.map(o => o.team)));
    pcrPostAdd(`${NFL[old].nick} Release ${me.short}`, 'He asked to go. They let him.'); pcrNews('RELEASED: YOU ARE A FREE AGENT');
    pcrPop = { k: 'fa', offers: O.mkt, tryout: weak, take: true }; autosaveSoon(); return;
  }
  if (Math.random() < R.trade) { pcrNews("WE'LL TRADE YOU, WE WON'T GIVE YOU AWAY"); const t = pcrOffTrade(O, true); pcrOffAdv(O); pcrPop = pcr.moved ? null : { k: 'reqRes', t: [t[0], "We'll trade you, we won't give you away"] }; pcrMoveCard(); return; }
  pcrTrust(-R.noT); pcrPostAdd(`${NFL[old].nick} Refuse ${me.short}`, 'His release demand was turned down.'); pcrNews('RELEASE DEMAND: THEY SAID NO');
  pcrOffAdv(O); pcrPop = { k: 'reqRes', t: ['THEY SAID NO', 'You are going nowhere'] };
}
function pcrOffClick(P, i) {   // (pcrPopClick: the card is closed before this; a choice that keeps it reopens it)
  const O = pcrOffLive(); if (!O) return;
  const lab = (P.k === 'off' || P.k === 'offFa' || P.k === 'offRel' ? pcrOffLabels(P) : [])[i];
  if (P.k === 'offFa') { if (lab !== 'BACK') { const q = pcrOffFas()[i]; if (q) { O.pick.fa = q.name; O.pick.g = []; } } pcrPop = { k: 'off', s: 3 }; return; }
  if (P.k === 'offRel') { if (lab === 'DEMAND IT') { O.out = 'rel'; pcrOffRelease(O); } else pcrPop = { k: 'off', s: 4 }; return; }
  if (P.s === 1) { pcrOffAdv(O); return; }
  if (P.s === 2) {
    if (lab === 'NOT NOW') { pcrOffAdv(O); return; }
    if (lab === 'TALK IT OVER') { pcrDealTalk(O.up ? pcr.deal : null); return; }
    if (lab === 'SIGN') { const d = pcr.deal; pcrDealDone(season.team, { pay: d.pay, yrs: d.yrs, bonus: d.bonus || 0 }, [], d.inc, 'new'); return; }
    if (lab === 'SHOW THEM THE OFFER') { const b = pcrOffBest(O), d = pcr.deal, C = PCR.off.chain; O.sh = 1; pcrTrust(-C.showT);
      const up = b && b.pay > d.pay ? Math.max(1, Math.round((b.pay - d.pay) * C.showK)) : 0; d.pay += up; showTopCallout(up ? `THEY CAME UP ${up}¤` : 'THEY WILL NOT MOVE'); pcrPop = P; autosaveSoon(); return; }
    if (lab === 'TAKE ANOTHER OFFER') { pcrPop = { k: 'fa', offers: O.offers, tryout: false, take: true }; return; }
    if (lab === 'TEST THE MARKET') { O.tm = 1; if (pcr.deal && Math.random() < PCR.off.chain.gone * (1 - pcrLev(null))) { pcr.deal = null; O.gone = 1; }
      O.offers = pcrOfferList(PCR.off.fa); showTopCallout(O.gone ? 'YOUR TEAM MOVED ON' : 'THE MARKET ANSWERED'); pcrPop = P; autosaveSoon(); return; }
    if (lab === 'TRYOUTS') { pcrFaOffers(true); return; }
    return;
  }
  if (P.s === 3) { const W = pcrPos().wish;
    if (i < W.length) { const g = W[i], k = O.pick.g.indexOf(g); O.pick.fa = null; if (k >= 0) O.pick.g.splice(k, 1); else if (O.pick.g.length < PCR.off.askN) O.pick.g.push(g); else pcrSnd('locked'); pcrPop = P; return; }
    if (lab === 'FREE AGENT') { pcrPop = { k: 'offFa' }; return; }
    if (lab === 'SEND' && (O.pick.fa || O.pick.g.length)) { const pk = pcrOffAskP(), n = O.pick.fa ? 1 : O.pick.g.length;
      O.ask = { g: O.pick.fa ? [] : O.pick.g.slice(), fa: O.pick.fa, yes: [] };
      for (let j = 0; j < n; j++) { const y = Math.random() < pk; O.ask.yes.push(y); if (y) pcr.levN = (pcr.levN || 0) - PCR.off.askLev; else O.ign++; }
      pcrNews('YOUR REQUESTS ARE IN'); }
    pcrOffAdv(O); return;
  }
  if (P.s === 4) {
    if (lab === 'STAY') { O.out = 'stay'; pcrTrust(PCR.off.chain.stayT); pcrOffAdv(O); return; }
    if (lab === 'DEMAND A TRADE') { pcrPop = P; pcrDestPick(d => { O.out = 'trade'; const t = pcrOffTrade(O, false, d); pcrOffAdv(O); pcrPop = pcr.moved ? null : { k: 'reqRes', t }; pcrMoveCard(); }); return; }
    if (lab === 'DEMAND A RELEASE') pcrPop = { k: 'offRel' };
  }
}
const pcrAskGroups = () => { const O = pcrOffLive(), A = O && O.ask; return A ? A.g.filter((g, i) => A.yes[i]) : []; };   // the spots his team said yes to (its draft leans there, draftChoice)
function pcrOffAnswer(next) {   // (draftFinish) the REQUESTS answer comes back as a card, then the new season
  const O = pcrOffLive(), A = O && O.askRes; if (!A || !A.length) { next(); return; }
  const W = { signed: e => `SIGNED ${e.who}`, drafted: e => `${e.w}: DRAFTED ONE`, room: e => `${e.w}: NO ROOM`, ign: e => `${e.w}: THEY IGNORED YOU` };
  offPopShow({ title: 'YOUR REQUESTS', lines: A.map(e => W[e.r](e)), btns: [{ label: 'OK', go: true, on: next }] });
}
function pcrOffStrip() {   // the step strip across the panel's top
  const O = pcr.off && pcr.off.yr === LEAGUE.year ? pcr.off : null;
  stepStrip(PCR_OFF_S, O ? O.step : 0, i => !!(O && O.done[i]), i => !!(O && O.skip[i]), PCR.homeUi.offS);
}
function pcrOffStripClick(p) {   // a box of a step reached reopens its card (AWARDS and DRAFT have none)
  const O = pcrOffLive(); if (!O) return false;
  for (let i = 1; i < 5; i++) if (inBtn(p, PCR.homeUi.offS(i))) { if (i <= O.step && !O.skip[i]) { pcrSnd('folder'); pcrOffCard(i); } else pcrSnd('locked'); return true; }
  return false;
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
  const key = pcrPos().stat, mine = pcrSeasonSum(me, key); if (mine < 0) return 0;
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

// --- player career: requests (REQUEST A PLAYER on the FRONT OFFICE page: the front office trades for help at a spot or a named player)
// pcr.req = { k: 'pos' | 'man', g, man, team, w0, stage: 'ask' | 'maybe' | 'no', by, esc, agent, acted, hold, late } (one at a time); pcr.reqCd = { yr, wk } the next week one may be sent;
// pcr.reqBroken = a broken promise: the next ask is a yes. Coach trust decides what may be asked, leverage the answer (the next week, pcrReqWeek)
const pcrReqGroups = () => pcrPos().req;   // (the spots he may ask help at: the row's req)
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
  pcrFirst('req'); pcr.coins -= PCR.cost.req; pcrSnd('coin');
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
  if (pcrReqWait()) return ['ASK AGAIN SOON', `Wait ${pcrReqWait()} more week${pcrReqWait() > 1 ? 's' : ''}`];
  if (!P.step) return ['REQUEST A PLAYER', pcr.trust < R.posT ? 'More coach trust opens requests' : pcr.trust < R.manT ? 'More coach trust lets you name a player' : 'What does the team need?'];
  if (P.step === 'g') return [P.kind === 'man' ? 'NAME A PLAYER' : 'HELP AT A SPOT', 'Pick the spot'];
  return ['NAME A PLAYER', pcrReqList(P.g).length ? 'Who should they get?' : 'Nobody they could afford'];
}
function pcrReqLabels(P) {
  const q = pcr.req;
  if (q) return q.stage === 'no' && !q.late && q.acted !== season.week ? PCR_ESC_L.concat(['WAIT']) : ['OK'];
  if (pcrReqWait()) return ['OK'];
  if (!P.step) return [`HELP AT A SPOT\n${PCR.cost.req}¤`, `A NAMED PLAYER\n${PCR.cost.req}¤`, 'NEVER MIND'];
  if (P.step === 'g') return pcrReqGroups().concat(['BACK']);
  return pcrReqList(P.g).map(c => `${c.p.short || c.p.name}\n${NFL[c.k] ? NFL[c.k].abbr || c.k : c.k} ${c.p.stars}★`).concat(['BACK']);
}
const pcrReqLock = i => {   // a greyed ask: too little trust, or too few credits for its price (PCR.cost)
  const P = pcrPop; if (!P) return false;
  if (P.k === 'pos') return i === pcrPopLabels().length - 2 && pcr.coins < PCR.cost.pos;
  if (P.k === 'demand') return i < 4 && pcr.coins < PCR.cost.trade;
  return P.k === 'req' && !pcr.req && !pcrReqWait() && !P.step && ((i === 0 && pcr.trust < PCR.off.req.posT) || (i === 1 && pcr.trust < PCR.off.req.manT) || (i < 2 && pcr.coins < PCR.cost.req));
};
function pcrReqClick(P, i) {   // (pcrHomeClick, the card is closed before this: reopened for every step)
  const L = pcrReqLabels(P), lab = L[i], q = pcr.req; if (lab === 'OK' || lab === 'WAIT' || lab === 'NEVER MIND') return;   // (the first step's labels carry their price after a line break)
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
  pcrFirst('threat');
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
  if (rung >= 1) pcrPostAdd(`${poss(nm)} Bluff Backfires`, sit ? 'The coach answered with the bench.' : 'The front office called it, and he blinked.');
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
  CB: { who: 'S', lv: [0, 20, 45, 70, 90], cap: 12, start: 40, marks: { pbu: 2, pick: 3, beaten: -4 },   // (a Career corner: his safety's trust moves that safety's deep spot, PCR.db.shade)
    does: ['Sits right over the top of you', 'Normal help over the top', 'Gives you a little room', 'Shades away: you can gamble', 'Leaves you on an island'] },
  S: { who: 'CB', lv: [0, 20, 45, 70, 90], cap: 12, start: 40, marks: { pbu: 2, pick: 3, bust: -4 },
    does: ['Plays scared, begs for help', 'Normal trust in your help', 'Trusts you over the top', 'Presses, knowing you are there', 'Plays with total trust'] },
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
const pcrPtK = () => pcrG(pcr);   // (his PCR_PT row: a defensive back's by his roster group, CB or S)
const pcrPtLive = () => !!PCR_PT[pcrPtK()] && !!(PCR.pos[pcr.pos] && PCR.pos[pcr.pos].open);
function pcrPtStart(p) {
  const T = PCR_PT[pcrPtK()]; if (p === 'OL') return T.lineStart || T.start || 40;
  if (!pcrMain('ROUTE')) return T.start || 30;
  const ty = pcrQbType(p); return ty.rook && LEAGUE.year === pcr.yr0 ? ty.rook : ty.start;
}
function pcrPtGet(name, p) { if (pcr.col) return 100; const c = pcr.chem; return c && c[name] != null ? c[name] : pcrPtStart(p || (name === 'OL' ? 'OL' : (findPlayer(name) || {}).p)); }   // (a college key drive: his QB / receivers trust him all the way)
function pcrPtLv(v) { const C = PCR_PT[pcrPtK()].lv; let l = 0; for (let i = 1; i < C.length; i++) if (v >= C[i]) l = i; return l; }
function pcrChemAdd(p, d, game) {   // that man's trust in him moves (REPS in full; a game's marks capped a game, at his QB type's rates)
  if (!p || !d || !pcr) return;
  const name = p === 'OL' ? 'OL' : p.name, c = pcr.chem || (pcr.chem = {}), was = pcrPtGet(name, p), ty = pcrMain('ROUTE') && p !== 'OL' ? pcrQbType(p) : null;
  let v = d * (ty ? (d > 0 ? ty.gain : ty.loss) : 1);
  if (game) { const G = pcr.g, cap = PCR_PT[pcrPtK()].cap; if (!G) return;
    if (v > 0) { v = Math.min(v, Math.max(0, cap - (G.ptUp || 0))); G.ptUp = (G.ptUp || 0) + v; } else { v = Math.max(v, -Math.max(0, cap - (G.ptDn || 0))); G.ptDn = (G.ptDn || 0) - v; } }
  c[name] = Math.max(0, Math.min(100, was + v)); if (pcrPtLv(c[name]) > pcrPtLv(was)) pcrFirst('ptLv');
  if (pcrMain('ROUTE') && !pcr.ptMs && pcrPtLv(c[name]) >= 2 && pcrPtLv(was) < 2) { pcr.ptMs = 1; (pcr.msQ2 || (pcr.msQ2 = [])).push(PCR.pt.ms); }
}
function pcrPtMark(id) {   // (pcrGrMark, pcrPtCtx) one mark into position trust: a receiver's = his QB's, a QB's = the man the ball went to and his line
  const G = pcr.g, T = PCR_PT[pcrPtK()]; if (!G || !T || pcr.col || !pcrPtLive() || !pcrGameOn()) return;
  if (pcrMain('ROUTE')) {
    let k = id;
    if (id === 'catch') k = G.grThS > 0 && G.grThS < PCR.gr.covYd ? 'contest' : G.d3 || FIELD - los <= T.redYd * YL ? 'catch3' : 'catch';
    else if (id === 'routeBad') k = G.ptBad ? 'routeBadTo' : null;
    const v = k && T.marks[k]; if (v && qb && qb.src && qb.src !== pcrMe()) pcrChemAdd(qb.src, v, true);
  } else if (pcrMain('CARRY')) {
    const k = id === 'hole' || id === 'cutback' ? 'hole' : id === 'gain' ? 'run' : id === 'catch' ? 'screen' : id, v = T.marks[k];
    if (v) pcrChemAdd(k === 'screen' && qb && qb.src && qb.src !== pcrMe() ? qb.src : 'OL', v, true);
  } else if (pcrMain('COVER')) {   // (a defensive back: his partner corner / safety)
    const v = T.marks[id === 'deep' ? 'beaten' : id], m = pcrPartner(); if (v && m) pcrChemAdd(m, v, true);
  } else if (pcrMain('THROW')) {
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
  if (!pcrMain('THROW') || !G || G.out) return; const T = PCR_PT.QB, R = ROSTER[season.team] || [], ig = pcr.ign || (pcr.ign = {}); let n = 0;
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
const pcrPtCold = (r, sep, openMin) => pcrWrAny() && !pcrTutLive() && !!r.src && r.src === pcrMe() && pcrPtMineLv() === 0 && sep < openMin * PCR.pt.coldOpen;   // (COLD: wide open only; never in PRACTICE, where the throw comes on the rep's cue)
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
const pcrPtLineS = () => pcrQbOn() && pcrMine() ? PCR.pt.lineS * (pcrPtGet('OL', 'OL') - 50) / 50 : pcrRbOn() ? PCR.rb.lineS * Math.max(0, pcrPtLv(pcrPtGet('OL', 'OL')) - 1) : 0;   // (a back: WARM and up, his line holds longer)
function pcrRepsMan() {   // REPS: the QB he picked on the REPS card, else his partner
  const m = pcrPartner(); if (!pcrMain('ROUTE') || !pcr.repsWith) return m;
  return (ROSTER[season.team] || []).find(q => q.name === pcr.repsWith && q.group === 'QB' && !isOut(q)) || m;
}
function pcrRepsNext() { const L = (ROSTER[season.team] || []).filter(q => q.group === 'QB' && !isOut(q)), m = pcrRepsMan(); if (L.length > 1) pcr.repsWith = L[(L.indexOf(m) + 1) % L.length].name; }
const pcrRepsQbs = () => pcrMain('ROUTE') && (ROSTER[season.team] || []).filter(q => q.group === 'QB' && !isOut(q)).length > 1;
const PCR_PT_ROW = { tw: 236 };   // the home trust row's text column on TOUCH (laptop 156)
function pcrPtRow(x, y) {   // (home) the man whose trust counts most: his face, his type word (a QB's), a pencil bar with the level ticks
  const m = pcrPartner(); if (!m) return; const v = pcrPos().chem === 'OL' ? pcrPtGet('OL', 'OL') : pcrPtGet(m.name, m), C = PCR_PT[pcrPtK()].lv, lv = pcrPtLv(v);
  if (m.face) drawAvatar(m.face, x + 16, y, 15);
  const tw = TOUCH ? PCR_PT_ROW.tw : 156, bx = x + 44 + tw, bw = x + 520 - bx, h = TOUCH ? 22 : 18;   // (TOUCH: a wider name column, a shorter bar)
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(pcrPos().ptName ? `${m.short} TRUST` : pcrPos().ptLbl, x + 38, y - 9, tw, h, 15, 1, undefined, tw);   // (a long name squeezes, never onto the bar)
  ctx.fillStyle = RES.line; uiText(pcrMain('ROUTE') ? `${pcrQbType(m).n}  ${PCR_PT_LV[lv]}` : PCR_PT_LV[lv], x + 38, y + 11, tw, h - 2, 12, 1, undefined, tw);
  pencilBar(bx, y - 9, bw, 18, v / 100, lv >= 3 ? 'green' : lv >= 1 ? 'yellow' : 'red', 16, 6);
  for (let i = 1; i < C.length; i++) { const tx = bx + bw * C[i] / 100; ctx.strokeStyle = v >= C[i] ? '#2e8b57' : RES.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, y - 13); ctx.lineTo(tx + 1, y + 13); ctx.stroke(); }
}
const pcrPtHome = () => { const m = pcr && pcr.pos && PCR_PT[pcrPtK()] && pcrPartner(); return m ? (pcrPos().chem === 'OL' ? pcrPtGet('OL', 'OL') : pcrPtGet(m.name, m)) : null; };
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
  if (fx.pt || fx.qb) L.push({ a: Math.sign(fx.pt || fx.qb), t: pcrMain('ROUTE') ? 'QB' : 'TEAMMATE' }); if (fx.cr) L.push({ c: fx.cr }); if (fx.bet) L.push({ d: true, t: 'NEXT GAME' });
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

// --- player career: college prologue (stay or transfer, PRACTICE, three key drives, the combine), then the draft; SKIP = straight to the draft
// pcrForm.col = { st (stage 0 stay, 2-4 key drives, 5 / 6 interview, 7 tryouts), pr (PRACTICES done: practice k comes before key drive k + 1 while pcrTutKD), school, line (the last result) }; pcrForm.stock moves with every answer
const PCR_COLB = pcrRects(i => ({ x: 340 + i * 310, y: 470, w: 290, h: 80 })), PCR_SKIP = MENU_NEXT;   // (SKIP TO DRAFT takes NEXT's corner whenever NEXT is not up)
const pcrTutKD = () => !!pcrForm && (pcrForm.path ? pcrForm.path === 'rookie' : !pcrTutDone(pcrForm.pos));   // (PRACTICE is played: ROOKIE, or this position's tutorial never finished on the account)
function pcrColPracI(C) {   // the PRACTICE due before this key drive (0-2), or -1: none left for this slot = the drive itself
  const L = PCR_TUT_S[pcrForm.pos], k = C.st - 2;
  return L && pcrTutKD() && k >= 0 && k < L.length && C.st <= PCR.college.games && (C.pr || 0) <= k ? k : -1;
}
const pcrColPrac = C => pcrColPracI(C) >= 0;   // (this step is PRACTICE: never a key drive, no SIM, no skip)
function pcrColFix(C) { if (C.pr == null) C.pr = C.st >= 2 ? 1 : 0; if (C.st === 1) C.st = 2; }   // (stay is followed by key drive 1's slot; a save from the one-practice prologue: st 1 = PRACTICE 1 still to come, past it = PRACTICE 1 done)
const pcrAcctTaught = () => { for (const k in PCR.pos) if (pcrTutDone(k)) return true; return false; };   // (an account that finished a Career tutorial: SKIP TO DRAFT is offered; the first Career plays it all)
const pcrSkipName = C => C.cb ? 'SKIP TO DRAFT' : 'SKIP TO COMBINE';   // (before the combine exists the skip goes to it; after it, on to the draft)
function pcrSkip(F) {   // the skip button: the college games left are skipped to the combine, or (the combine done) on to draft night
  F.stock = PCR.rec[F.rec].stock; F.trust0 = 0;
  const C = F.col; if (C.cb) { pcrStart(); return; }
  C.st = PCR.college.games + 1; C.cb = pcbNew(F); pcrFirst('combine'); results.screen = 'pcrcombine'; autosaveSoon(true);
}
const pcrSkipOn = C =>pcrAcctTaught() && !C.tryouts && !pcrColPrac(C) && !pcrDraftStep(C) && !(pcrAskOn(C) && C.ans);   // (never on the forced first key drive)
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
  ctx.font = `bold ${fs}px ${HAND_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink; ctx.fillText(S.mono, bx + b * 0.09 + (x1 - bx) * 0.3, (yT + yB) / 2 + fs * 0.04);
}
function pcrPennant(k, cx, cy, s) {   // a school's pennant in an s box centred on (cx, cy): baked once a school and size bucket
  const px = PCR_PEN.sizes.find(z => z >= s) || PCR_PEN.sizes[PCR_PEN.sizes.length - 1], id = k + '|' + px;
  let c = PCR_PEN.cache.get(id); if (!c) { const S = pcrSchool(k); c = ctxBake(0, 0, px, px, () => pcrPennantPaint(S, px)); PCR_PEN.cache.set(id, c); }
  ctx.drawImage(c, cx - s / 2, cy - s / 2, s, s);
}
function pcrCollegeOpen() { const F = pcrForm; pcrWorldNew(); F.stock = PCR.rec[F.rec].stock; F.trust0 = 0; F.col = { st: 0, school: pcrSchoolPick(), line: '', stay: PCR_COLLEGE.stay[Math.random() < 0.5 ? 0 : 1], qs: PCR_COLLEGE.ask.map((q, i) => i).filter(i => !PCR_COLLEGE.ask[i].need).sort(() => Math.random() - 0.5).slice(0, PCR.college.asks), ans: null, qt: 0 }; results.screen = 'pcrcollege';
  autoAssignSlot(); if (curSlot === null) { slotUI = { mode: 'save', scroll: 0, confirm: null }; note('SLOTS FULL: PICK ONE TO SAVE YOUR CAREER'); } }   // (the player exists now: saved at once)
// --- player career: a college key drive, played live on the Career game-day code
// His school and this drive's opponent (PCR_SCHOOLS) borrow two stock slots as scrimmage guests (wsGuestOn: GUESTS, put back by wsGuestOff),
// with generated college rosters (genRookie) and his roster entry copied in. gameMode('college') and no WORLD0: noCount() (T-SCRIM-ISO), so no
// league stats, records, achievements, wear or injuries carry out; pcr is a stand-in for the drive only. The situation comes from PCR.college.sit;
// the drive ends on a score, a pick, the other team's ball (startSim -> pcrSimStart), a kickoff or the final whistle. Stock moves by what he did,
// the swings are K.big / quiet / rough.
let pcrCol = null;   // the live college drive: { keep, b0, to, touch, slots }
const pcrColSit = n => PCR.college.sit[Math.max(0, Math.min(PCR.college.sit.length - 1, n - 1))];
const pcrColOpp = C => (C.opp && C.opp[C.st]) || ((C.opp || (C.opp = {}))[C.st] = pcrSchoolPick(C.school));
function pcrColLine(kind) { const F = pcrForm, C = F.col, L = kind === 'practice' ? [PCR.college.pracLine] : PCR_COLLEGE.drive[kind]; C.line = L[Math.floor(Math.random() * L.length)]; if (kind === 'practice') C.pr = (C.pr || 0) + 1; else C.st++; C.qt = uiNow(); if (C.st === PCR.college.games + 1 && !C.cb) { C.cb = pcbNew(F); pcrFirst('combine'); } menuSnd('tear', 0.8); autosaveSoon(true); }   // (the result line tears in; a key drive played or simmed is saved)
function pcrColTeam(k, slot, me, Q) {   // a school as a scrimmage guest team (the slot's roster shape, generated players); Q = PCR.college.offQ for the groups it names
  const S = pcrSchool(k), used = new Set(), roster = [];
  for (const p of ROSTER[slot] || []) { if (me && p.group === me.group && !roster.some(q => q.me)) { roster.push(me); continue; } const q = Q && Q.grp.includes(p.group); roster.push(genRookie(p.group, q ? Q.lo + Math.random() * Q.span : 0.3 + Math.random() * 0.5, 0, used)); }
  return { city: S.city, nick: S.nick, abbr: S.mono, helmet: S.col[0], home: [S.col[0], S.col[1]], away: ['#ffffff', S.col[0]], alt: ['ALT', S.col[1], S.col[0]],
    logo: { shape: 'shield', text: S.mono, c1: S.col[0], c2: S.col[1] }, climate: pcrClimate(k), ez: S.nick, roster, staff: null };
}
function pcrColMe(me) {   // his college copy: attributes x PCR.college.boost (capped at the attribute max); never his real entry or the save
  const c = Object.assign({}, me), r = {}; for (const k in me.raw) r[k] = Math.min(15, me.raw[k] * PCR.college.boost); c.raw = r; return c;
}
function pcrColDrive() {
  const F = pcrForm, C = F.col, S = pcrColSit(C.st), ks = Object.keys(WS_STOCK.nfl), a = ks[0], b = ks[1];
  pcrCol = { keep: { you: MATCH.you, opp: MATCH.opp, youKit: MATCH.youKit, oppKit: MATCH.oppKit, home: MATCH.home, team: season.team, kr: krTags[a] }, b0: S.us, to: false, touch: false };
  const db = PCR.pos[F.pos].jobs[0] === 'COVER';
  gameMode('college', { diff: db ? PCR.college.dbDiff : 'EASY', dD: PCR.college.diffD });
  WX_PICK.code = pcrColPrac(C) ? 0 : wxCode(wxRoll(pcrClimate(C.school), 9));   // (one fall roll for his school's climate: wxNewGame plays it as picked weather; PRACTICE = CLEAR)
  pstExhibitionOn();   // (the drive's stat lines go to a throwaway book, as a scrimmage's do)
  wsGuestOn(a, pcrColTeam(C.school, a, pcrColMe(F.me))); wsGuestOn(b, pcrColTeam(pcrColOpp(C), b, null, db ? PCR.college.offQ : null));
  MATCH.you = a; MATCH.opp = b; MATCH.home = 'you'; season.team = a; defaultKits();
  const sig = PCR.pos[F.pos].arch[F.arch].sig;
  pcr = { col: true, pos: F.pos, arch: F.arch, rec: F.rec, name: F.me.name, face: F.me.face, school: C.school, trust: PCR.game.trust0 + (F.trust0 || 0), perks: PCR.perks[sig] ? { [sig]: 1 } : {}, slot: PCR.perks[sig] ? [sig] : [], chem: {}, coins: 0,
    g: { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: false, cont: false } };
  if (PCR.pos[F.pos].kr) krTags[a] = F.me.name;
  results = null; newGame(); STATS = newStats(); game.kickPending = null;
  game.quarter = S.q; game.secs = S.secs; game.pts = { you: S.us, opp: S.them };
  nextLos = S.yd * YL; nextDown = 1; nextLtg = (S.yd + 10) * YL;
  reset();
  if (pcrMain('COVER')) { game.pts = { you: S.them, opp: S.us }; pcrCol.db = true; pcrCol.them0 = S.us; twoPlayerBall(S.yd, []); }   // (a defensive back's key drive = a defensive stand: up by the margin, their ball)
  if (pcrColPrac(C)) { pcrCol.prac = true; pcrTutStart(F.pos, pcrColPracI(C)); }   // (PRACTICE: this slot's practice)
}
const pcrColOver = () => pcrKeyGo() && !pcrCol.prac && state === 'done' && (game.blue !== pcrCol.b0 || pcrCol.to);   // (the key drive's result is in: no next play, pcrColTick ends it)
const pcrKeyGo = () => !!(pcrCol && GAMEMODE.pcrCol);   // (aiDecide: a key drive goes for it on 4th down)
function pcrColTick() {   // (top of the Career ticks: true = the drive just ended)
  const X = pcrCol; if (!X || !GAMEMODE.pcrCol) return false;
  if (state === 'picked') X.to = true;
  if (PCR_TUT.live && !PCR_TUT.fin && pcrTutRespotDue()) { pcrTutDead(); return false; }   // (PRACTICE cannot end before its reps do: the play is over, the next rep or this one again)
  if (X.prac && PCR_TUT.fin && (state === 'pre' || (state === 'done' && playSettled()))) { pcrColEnd(); return true; }   // (its last lesson passed: PRACTICE is over at the dead ball)
  if ((runner && pcrMineP(runner)) || (playCatcher && pcrMineP(playCatcher)) || (pcrMain('THROW') && state !== 'pre')) X.touch = true;
  if (state === 'done' && playSettled() && (game.blue !== X.b0 || X.to)) {   // (the drive is over only once it has fully played out: the return run back, the celebration done, a beat to see it)
    if (X.endT == null) X.endT = clock;
    if (!celebBusy() && clock - X.endT >= PCR.college.endS) { pcrColEnd(); return true; }
    return false; }
  if (state === 'kickoff' || game.over) { pcrColEnd(); return true; }
  return false;
}
function pcrColEnd(simmed) {   // the drive is over: its result moves his stock, everything borrowed goes back, back to the college page; simmed = SIM DRIVE from the pause menu: the college page's SIM IT roll
  const X = pcrCol, F = pcrForm, K = PCR.college, pts = game.pts.you - X.b0;
  const dp = X.db ? game.pts.opp - X.them0 : 0;   // (a defensive stand: their points)
  const kind = X.prac ? 'practice' : X.db ? (X.to || dp <= 0 ? 'big' : dp < 6 ? 'quiet' : 'rough') : X.to ? 'rough' : pts >= 6 && X.touch ? 'big' : pts > 0 || X.touch ? 'quiet' : 'rough', done = !X.prac || PCR_TUT.fin;
  if (!X.prac) F.stock += simmed ? (Math.random() * 2 - 1) * K.sim : K[kind];   // (PRACTICE never moves his stock)
  pcrTutOff();
  celebReset(); rec = null; simGame = false; sim = null;
  wsGuestsOff(); pstExhibitionOff();
  twoP = null; sideSet('you');
  const P = X.keep; MATCH.you = P.you; MATCH.opp = P.opp; MATCH.youKit = P.youKit; MATCH.oppKit = P.oppKit; MATCH.home = P.home; season.team = P.team; applyKits();
  { const a = Object.keys(WS_STOCK.nfl)[0]; if (P.kr === undefined) delete krTags[a]; else krTags[a] = P.kr; }
  gameMode('season'); pcr = null; pcrCol = null; state = 'done'; paused = false;
  results = { screen: 'pcrcollege' }; if (done) pcrColLine(simmed ? 'quiet' : X.db && !X.prac ? 'db' + kind : kind);   // (PRACTICE left before its end: played again next time)
}
function pcrColOpts() {
  const C = pcrForm.col;
  if (C.tryouts) return C.tryouts.map(k => (NFL[k] ? NFL[k].nick : k).toUpperCase());   // (after draft night: nobody called)
  if (C.st === 0) return ['STAY', 'TRANSFER'];
  if (C.st <= PCR.college.games) return pcrColPrac(C) ? ['PRACTICE'] : ['PLAY IT', 'SIM IT'];   // (PRACTICE has no SIM)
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
  if (pcrColPrac(C)) return ['PRACTICE ' + (pcrColPracI(C) + 1), C.line && C.st > 1 ? C.line + ' Now practice.' : 'Learn it here. Nothing counts.'];   // (after a key drive: its line first)
  if (C.st <= G) { const S = pcrColSit(C.st); return [`KEY DRIVE ${C.st - 1} OF ${G - 1}: ${S.us < S.them ? 'DOWN BY ' + (S.them - S.us) : 'TIED'}, ${Math.floor(S.secs / 60)}:${String(S.secs % 60).padStart(2, '0')} LEFT`, C.line || `Own ${S.yd} vs ${pcrSchool(pcrColOpp(C)).nick}`]; }
  if (pcrAskOn(C)) return ['PRESS INTERVIEW', pcrAsk(C).q];
  return [C.qs.length ? 'PRESS INTERVIEW' : 'DRAFT NIGHT', C.qs.length ? 'The scouts want to hear from you' : 'Your phone is face up on the table'];   // (each stage its own line: the last key drive's line stays with the drives)
}
function pcrColPick(i) {
  const F = pcrForm, C = F.col, K = PCR.college, G = K.games;
  if (C.tryouts) { const k = C.tryouts[i]; pcrStartTeam(k, { team: k, pick: 0, round: 0, undrafted: true, slide: false }); return; }
  if (C.st === 0) { F.stock += i === 0 ? K.stay : (Math.random() * 2 - 1) * K.transfer; if (i === 1) C.school = pcrSchoolPick(C.school); C.st++; pcrColFix(C); autosaveSoon(true); return; }
  if (C.st <= G) {   // a key drive: PLAY IT = the live drive (pcrColDrive), SIM IT = a small random stock roll
    if (i === 0 || pcrColPrac(C)) { pcrColDrive(); return; }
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
  if (pcrDraftStep(F.col)) menuBtn(MENU_NEXT, 'DRAFT NIGHT', IN_GAME_PAPER.go);
  else { O.forEach((t, i) => menuBtn(PCR_COLB(i), t, i === 0 ? IN_GAME_PAPER.go : RES.bright, 22));   if (pcrSkipOn(F.col)) menuBtn(PCR_SKIP, pcrSkipName(F.col), RES.bright, 18); }
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (homeLeave) drawLeaveBox('career');
}
function pcrCollegeClick(p) {
  const F = pcrForm; if (!F || !F.col) return;
  if (pcbOn(F.col)) { results.screen = 'pcrcombine'; return; }
  if (inBtn(p, BACK_BTN)) { homeLeave = true; return; }   // (the player is made: the franchise's ARE YOU SURE box, LEAVE = the main screen, never back to NEW PLAYER)
  if (pcrDraftStep(F.col)) { if (inBtn(p, MENU_NEXT)) pcrColPick(0); return; }
  if (pcrSkipOn(F.col) && inBtn(p, PCR_SKIP)) { pcrSkip(F); return; }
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
  ctx.fillStyle = '#2e8b57'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(pcrAsk(C).q, 320, by, 480, 84, 24, 2);   // (centred in the bubble, two lines inside it)
  ctx.restore();
  // draft stock + trust: arrows only after the pick
  { const Sx = MENU_NEXT.x, Sy = MENU_NEXT.y - 84;   // (a small paper strip just above NEXT, right-aligned with it)
    resPanel(Sx, Sy, MENU_NEXT.w, 72, [], RES.bright);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; uiWrap('DRAFT STOCK', Sx + 10, Sy + 20, 128, 22, 15, 1); uiWrap('COACH TRUST', Sx + 10, Sy + 52, 128, 22, 15, 1);
    if (A && ra > 0.35) { pcrArrows(Sx + 154, Sy + 20, A.s / 0.015); pcrArrows(Sx + 154, Sy + 52, A.t / 2.5); } }
  if (!A) { const L = pcrAsk(C).ch; for (let i = 0; i < 4; i++) { const b = PCR_POD_CARD(i); b.wrap = 3; menuBtn(b, L[i][0], IN_GAME_PAPER.go, 17); } }   // (the answer is the card's own label: wrapped to 3 lines, then smaller)
  else {   // the picked card slides up to the mics, a pencil reaction over the crowd, flashes along the bottom
    const b = PCR_POD_CARD(A.i), up = Math.min(1, ra * 2.5), cy = b.y - up * 150;
    resPanel(b.x + (640 - b.w / 2 - b.x) * up, cy, b.w, b.h, [], RES.bright);
    ctx.fillStyle = IN_GAME_PAPER.go; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(pcrAsk(C).ch[A.i][0], b.x + (640 - b.w / 2 - b.x) * up + b.w / 2, cy + b.h / 2, b.w - 16, b.h - 12, 17, 3);
    if (ra < 1) pcrReact(A.r, ra, now);
    menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.go);
  }
  if (pcrSkipOn(F.col)) menuBtn(PCR_SKIP, pcrSkipName(F.col), RES.bright, 18);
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
// F.col.cb = { ev: { id: { v, g, sim } }, pos: { id: grade }, done, pot (the attribute a great showing
// lifts one step: applied in pcrStartTeam) }. Made when the last key drive ends (pcrColLine); a save past the drives without it skips the combine. His attributes
// set an event's range (PCR.combine.rng), his play picks the spot (q 0..1; SIM = the middle); g = his number against his position, moving draft stock by its weight.
// The dash, 3-cone, shuttle and the WR GAUNTLET run on the practice drill runner (PRAC_DRILLS unit 'car', self-stepped by pcbFieldTick), isolated like any drill;
// the weigh-in, bench, vertical and broad jump are played on this page with his own figure (PCB = the live one).
const PCR_COMB_POS = { QB: ['rings', 'onrun'], WR: ['routes', 'wrgaunt', 'toetap'], DB: ['dbpress', 'wrgaunt'],   // (a gauntlet is always a position's second drill; a defensive back runs his 1v1 press drill, then the gauntlet of catches)
  RB: ['rbroute1', 'gauntlet', 'bags'],   // (rbroute1 = a route against one linebacker, bags = weave, jump cut and hurdle a row of bags, then burst: an id for the RB career job, no drill yet)
  DL: ['duel'], CB: ['lockdown', 'pick'], S: ['lockdown', 'pick'], LB: ['angle'], K: ['ladder'], P: ['coffin'], KR: ['return'] };
const PCB_FIELD_EV = { forty: 'cb40', cone: 'cbcone', shuttle: 'cbshuttle' };   // (field events: their drill-runner ids)
const pcbOn = C => !!C && !!C.cb && !C.cb.done && !C.tryouts;
const pcrProStage = C => !C || C.st <= PCR.college.games ? 'COLLEGE KEY DRIVES' : C.tryouts ? 'TRYOUTS' : pcbOn(C) ? 'THE COMBINE' : pcrAskOn(C) ? 'PRESS INTERVIEW' : 'DRAFT NIGHT';   // (a Career save row's stage line)
let PCB = null, PCB_RUN = null;   // (the page event being played; the field event / drill on the runner: { id, drill })
const PCB_AT = {};   // (id -> uiNow when its number landed: the pencil writes it in)
const pcbBareField = () => !!PCB_RUN;   // (07 the field bake: a combine event or drill on the field = plain black end zones, no name or logo)
const PCB_NO_LINES = { forty: 1, cone: 1, shuttle: 1, bench: 1, vert: 1, broad: 1 };   // (combine events on plain grass: no yard lines, hash ticks or numbers; the position drills keep them)
const pcbNoLines = () => PCB_RUN ? !PCB_RUN.drill && !!PCB_NO_LINES[PCB_RUN.id] : !!PCB && !!PCB_NO_LINES[PCB.id];   // (07 the field bake)
const PCB_EZ = '#151515';
const PCB_REF = { spd: 8, str: 8, agi: 8 };   // (an average body: the pace a field event is tuned for)
function pcbRound(id, v) { return id === 'bench' || id === 'broad' ? Math.round(v) : id === 'vert' ? Math.round(v * 2) / 2 : Math.round(v * 100) / 100; }
function pcbNew(F) {   // a fresh scorecard: the weigh-in is read off his body, nothing to play
  return { ev: { weigh: { v: [F.me.ht, F.me.wt], g: 0, sim: false } }, pos: {}, done: false, pot: null };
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
  if (id === 'broad') return `${Math.floor(v / 12)} FT ${v % 12} IN`;
  return v.toFixed(2);
}
function pcbLand(id, q, sim, v0) {   // an event's number lands on the scorecard: draft stock moves by how it compares
  const F = pcrForm, C = F.col.cb, me = F.me;
  if (id === 'weigh') C.ev.weigh = { v: [me.ht, me.wt], g: 0, sim: !!sim };
  else { const v = v0 != null ? v0 : pcbVal(id, q, me), g = pcbG(id, v, F.pos), o = C.ev[id], k = PCR.combine.stock * pcbPosK(F.pos, id)[2];
    const lo = PCR.combine.rng[id](PCB_REF)[2];
    if (!o || (lo ? v < o.v : v > o.v)) { C.ev[id] = { v, g, sim: !!sim }; F.stock += k * (g - (o ? o.g : 0)); } }   // (a retry replaces only a worse number: compared on the number itself, since g is capped at gMax and two capped tries would tie)
  PCB_AT[id] = uiNow(); pcrSnd('pencil'); autosaveSoon(true);
}
function pcbDrillLand(id, grade, sim) { const F = pcrForm, C = F.col.cb, o = C.pos[id], D = PCR.combine.drill; if (sim && !o) C.posSim = true;
  if (!o || PCB_GR[grade] > PCB_GR[o]) { C.pos[id] = grade; F.stock += (D[grade] || 0) - (o ? D[o] || 0 : 0); }   // (a retry only replaces a worse grade)
  PCB_AT[id] = uiNow(); pcrSnd('pencil'); autosaveSoon(true); }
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
  C.ans = null; C.qt = uiNow(); results.screen = 'pcrcollege'; autosaveSoon(true); if (C.qs && C.qs.length) pcrFirst('press');
}
function pcbStandIn(F) {   // (a drill's Career stand-in, as a key drive's: pcrDrillCast / the receiver code read it; dropped when the drill ends)
  const sig = PCR.pos[F.pos].arch[F.arch].sig;
  return { col: true, cb: true, pos: F.pos, arch: F.arch, rec: F.rec, name: F.me.name, face: F.me.face, school: F.col.school, trust: PCR.game.trust0 + (F.trust0 || 0),
    perks: PCR.perks[sig] ? { [sig]: 1 } : {}, slot: PCR.perks[sig] ? [sig] : [], chem: {}, coins: 0, g: { call: null, to: 0, bench: 0, benched: false, out: false, tally: null, watch: false, fresh: false, cont: false } };
}
function pcbRun(id, drill) {   // PLAY on the field: his copy on his own team's roster (a guest slot, put back by endExhibition), the drill runner, isolated
  const F = pcrForm, d = PRAC_DRILLS.find(x => x.id === (drill ? id : PCB_FIELD_EV[id])); if (!d) return;
  PCB_RUN = { id, drill: !!drill }; pcr = pcbStandIn(F);
  if (!pracDrillBegin('off', 'quick', [d], null, true, () => { const k = GAMEMODE.saved.you; wsGuestOn(k, pcrColTeam(F.col.school, k, Object.assign({}, F.me))); })) { PCB_RUN = null; pcr = null; }
}
function pcbDrillTrim(d) {   // (12's drill setup, every rep) a combine position drill: him, his QB or one receiver, no line; THROW ON THE RUN keeps one free rusher off the edge
  if (!PCB_RUN || !PCB_RUN.drill || !oo) return;
  PCB_RUN.first = false;   // (pcbFirstDown: this rep's own)
  const hero = pcrMineB(), need = d.keep || ''; let keep = need.indexOf('rb') >= 0 ? rb : hero && hero !== qb && hero.team === 'off' ? hero : null;   // (d.keep = the men the drill's own setup needs: 'rb' the back, 'ols' the line; a defender hero keeps the receiver he covers)
  castFull();
  for (const r of recs) { if (!keep && !r.out) keep = r; if (r !== keep) r.out = true; }
  if (rb !== keep) rb.out = true;
  if (need.indexOf('ols') < 0) for (const o of ols) o.out = true;
  if (d.id === 'onrun' && dl[0]) dl[0].out = false;
  castTrim();
  if (d.id === 'onrun' && dl[0]) dl[0].blitz = true;
  if (PDR && PDR.rings) pdrRings(PDR);   // (one ring: the kept receiver's)
  if (hero && !d.contact) { Object.assign(TEAMS.off, pcbKit(hero.look)); hero.cbKit = true; if (qb) qb.cbKit = true; if (keep) keep.cbKit = true; }   // (combine clothes in the drills with no contact: no pads, no helmets; the team's kit comes back with the next game's kits)
}
const pcbCpuQb = () => !!PCB_RUN && PCB_RUN.drill && !!pcrForm && (pcrForm.pos === 'WR' || pcrForm.pos === 'RB');   // (04 throwBall / maxThrow: a receiver's or back's combine drill: the computer QB throws on the money with his full arm; real games untouched)
function pcbFirstDown() {   // (the 1V1 ROUTES row's tick) the WR combine's 1V1: a catch carried to the first-down line wins the rep, the whistle goes there
  if (!PCB_RUN || !PCB_RUN.drill || state !== 'run' || !runner || runner === qb || runner.team !== 'off' || runner.x < lineToGain) return;
  PCB_RUN.first = true; endPlay('FIRST DOWN!', runner.x, '');
}
function pcbDrillDone(P, grade) {   // (pcrDrillDone while PCB_RUN: back on the scorecard)
  const R = PCB_RUN; PCB_RUN = null; pcr = null; results.screen = 'pcrcombine'; PCB_BACK.until = uiNow() + PCB_BACK.ms;
  if (!R || !pcrForm || !pcrForm.col || !pcrForm.col.cb) return;
  if (R.drill) { if (P.left) pcbDrillLand(R.id, 'sim', true); else pcbDrillLand(R.id, grade, false); }   // (left before the end: the sim grade, as the SIM button gives)
  else if (P.cbQ == null) pcbLand(R.id, 0.5, true);   // (left before the end: counted as a sim)
  else pcbLand(R.id, P.cbQ, false, P.cbV);   // (a timed event: the time on its clock)
}
// the page: a clipboard on wood. Columns: event, his number, arrows, the scout's word, the rival's number, PLAY / SIM
const PCB_UI = { clip: { x: 220, y: 18, w: 820, h: 684 }, row0: 176, rowH: 46, cols: { name: 266, you: 522, arr: 594, note: 666 } };
const PCB_PLAY = pcrRects(i => ({ x: 856, y: PCB_UI.row0 + i * PCB_UI.rowH - 20, w: 66, h: 40 })), PCB_SIM = pcrRects(i => ({ x: 928, y: PCB_UI.row0 + i * PCB_UI.rowH - 20, w: 64, h: 40 }));
const PCB_RETRY = pcrRects(i => ({ x: 856, y: PCB_UI.row0 + i * PCB_UI.rowH - 20, w: 136, h: 40 }));   // (every done row but the weigh-in retries as often as he likes; the better result stands)
const pcbCanRetry = r => r.id !== 'weigh';
const PCB_GR = { sim: 0, bronze: 1, silver: 2, gold: 3 };
const PCB_BG = { c: null, pad: -1, dk: null };
function pcbBg() {   // (the wood, baked PAD-wide once a PAD / dark mode)
  const B = PCB_BG; if (!B.c || B.pad !== PAD || B.dk !== darkOn()) { B.pad = PAD; B.dk = darkOn();
    if (B.c) B.c.width = B.c.height = 0;
    B.c = ctxBake(-PAD, 0, W + 2 * PAD, H, () => { ctx.fillStyle = '#b5844f'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); ctx.strokeStyle = 'rgba(80,45,15,0.25)'; ctx.lineWidth = 2;
      for (let k = 0; k < 26; k++) { const y = 12 + k * 28; ctx.beginPath(); ctx.moveTo(-PAD, y); ctx.bezierCurveTo(300, y + 10 * Math.sin(k), 900, y - 10 * Math.cos(k * 1.7), W + PAD, y + 4); ctx.stroke(); } }); }
  ctx.drawImage(B.c, B.c._x, B.c._y, B.c._w, B.c._h);
}
function pcbTurf(x, y, w, h) {   // the combine's page events stand on the real field: the game's own field draw (its cache) in a still shot by midfield, every camera global put back
  const cx = camX, cy = camY, zm = zoom, pp = passPull, d0 = ctxDepth;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  try {
    camX = PCR.combine.stage.x * YL; camY = MID + PCR.combine.stage.y * YD; passPull = 1; zoom = PCR.combine.stage.z / (userZoom * (TOUCH ? TOUCH_ZOOM : 1));
    ctx.translate(W / 2, viewCenterY()); const z = camZ(); ctx.scale(MIRROR * z, z); ctx.translate(-camX, -camY);
    fieldScene = true; try { drawField(); } finally { fieldScene = false; }
  } catch (e) { drawFail(e); } finally { while (ctxDepth > d0) ctx.restore(); camX = cx; camY = cy; zoom = zm; passPull = pp; }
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
  uiModal();
  if (PCB) { pcbStageDraw(F); return; }   // (a page event stands on the field itself: no wood around it)
  pcbBg();
  const U = PCB_UI, X = U.cols, B = U.clip, now = uiNow(), rows = pcbRows(F);
  pcbClip(B.x, B.y, B.w, B.h);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('THE COMBINE', B.x + 250, 84, 360, 40, 32, 1);
  { const sx = B.x + B.w - 290, sy = 70;   // (draft stock: the college page's bar)
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(sx, sy, 240, 14); ctx.fillStyle = IN_GAME_PAPER.blue; ctx.fillRect(sx, sy, 240 * Math.max(0, Math.min(1, F.stock)), 14);
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('DRAFT STOCK', sx, sy + 30, 240, 20, 15, 1); }
  ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText('EVENT', X.name, 134, 200, 20, 15, 1);
  ctx.textAlign = 'center'; uiText('YOU', X.you, 134, 120, 20, 15, 1);
  ctx.strokeStyle = 'rgba(120,140,190,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(B.x + 30, 150); ctx.lineTo(B.x + B.w - 30, 150); ctx.stroke();
  let all = true;
  rows.forEach((r, i) => {
    const y = U.row0 + i * U.rowH, done = pcbRowDone(C, r), age = PCB_AT[r.id] != null ? (now - PCB_AT[r.id]) / 1000 / PCR.combine.land : 1, a = Math.max(0, Math.min(1, age));
    if (a < 1) menuMoving = true;
    if (!done) all = false;
    if (i === PCR.combine.ev.length) { ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(B.x + 30, y - U.rowH / 2); ctx.lineTo(B.x + B.w - 30, y - U.rowH / 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(120,140,190,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(B.x + 30, y + U.rowH / 2); ctx.lineTo(B.x + B.w - 30, y + U.rowH / 2); ctx.stroke();
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(r.ev ? PCR_COLLEGE.evName[r.id] : r.name, X.name, y, 196, 30, 18, 1);
    if (done) {
      ctx.save(); ctx.beginPath(); ctx.rect(X.you - 62, y - 22, 124 * a + (a >= 1 ? 1000 : 0), 44); ctx.clip();   // (the pencil writes it in)
      if (r.ev) { const e = C.ev[r.id]; ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'center'; uiText(pcbFmt(r.id, e.v), X.you, y, 120, 30, 19, 1); }
      else if (C.pos[r.id] === 'sim') { ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText('SIM', X.you, y, 100, 26, 16, 1); }
      else { const g = C.pos[r.id], col = { gold: '#e1b12c', silver: '#a7b0b8', bronze: '#b0703a' }[g] || '#999';
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X.you - 40, y, 11, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
        ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'left'; uiText(g.toUpperCase(), X.you - 22, y, 100, 26, 16, 1); }
      ctx.restore();
      if (r.ev && r.id !== 'weigh' && a > 0.5) { const e = C.ev[r.id];
        pcrArrows(X.arr, y, e.sim || Math.abs(e.g) < 0.8 ? 0 : e.g * 1.5);   // (the word's own cut: no arrow beside a neutral word)
        ctx.fillStyle = e.sim ? RES.dim : e.g >= 0.8 ? '#2e8b57' : e.g <= -0.8 ? '#c0392b' : '#2b2b2b'; ctx.textAlign = 'left';
        uiText(e.sim ? 'SIM' : PCR_COLLEGE.note[r.id][e.g >= 0.8 ? 0 : e.g <= -0.8 ? 2 : 1], X.note, y, 96, 26, 14, 1); }
    } else { menuBtn(PCB_PLAY(i), 'PLAY', IN_GAME_PAPER.go, 16); menuBtn(PCB_SIM(i), 'SIM', RES.bright, 16); }
    if (done && pcbCanRetry(r)) menuBtn(PCB_RETRY(i), 'RETRY', RES.bright, 16);
  });
  if (all) menuBtn(MENU_NEXT, 'DONE', IN_GAME_PAPER.go);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (homeLeave) drawLeaveBox('career');
}
const PCB_BACK = { ms: 600, until: 0 };   // (back from a drill on the field: the scorecard takes no tap for ms, so the last taps of a drill's burst never press PLAY / SIM)
function pcrCombineClick(p) {
  const F = pcrForm, C = F && F.col && F.col.cb; if (!C || uiNow() < PCB_BACK.until) return;
  if (PCB) { pcbStageClick(p); return; }
  if (inBtn(p, BACK_BTN)) { homeLeave = true; return; }
  const rows = pcbRows(F);
  for (let i = 0; i < rows.length; i++) {   // a retry: the row is played again, the better result stands
    const r = rows[i]; if (!pcbRowDone(C, r) || !pcbCanRetry(r) || !inBtn(p, PCB_RETRY(i))) continue;
    if (!r.ev) pcbRun(r.id, true); else if (PCB_FIELD_EV[r.id]) pcbRun(r.id, false); else pcbStart(r.id);
    return;
  }
  if (rows.every(r => pcbRowDone(C, r))) { if (inBtn(p, MENU_NEXT)) pcbDone(); return; }
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; if (pcbRowDone(C, r)) continue;
    if (inBtn(p, PCB_SIM(i))) { if (r.ev) pcbLand(r.id, 0.5, true); else pcbDrillLand(r.id, 'sim', true); return; }   // (a simmed drill: its own grade, worth nothing either way)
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
// PCB = { id, ph (phase), t0 (s, uiNow), q (0..1 once fin), fin, ... }; holds come from Space / a finger (main) and, on a keyboard, A / D or the arrow keys (the bench bar; a phone has no tilt)
// phone (L / R: the bench bar's tilt). A finger is held from its press to its pointerup, pointercancel, lostpointercapture or the last touchend; a key to its keyup or blur.
// the combine's clothes: a grey shirt with no number, black shorts, no helmet (p.cbKit), bare hands
const pcbKit = look => { const sk = (look && look.skin) || '#c68642'; return { shell: '#6b7178', stripe: '#6b7178', jersey: '#8d939b', trim: '#7a8088', num: '#8d939b', pants: '#2b2b2b', sock: '#f2f2f2', glove: sk, shoe: '#222222' }; };
const PCB_KEYS = { Space: 'main', KeyA: 'L', ArrowLeft: 'L', KeyD: 'R', ArrowRight: 'R' };
const PCB_BENCH = { w: 380, top: 70, k: 1.6, low: 2, high: 9.5, plate: 5.3, tilt: 40, rackH: 130, hook: 40, rackS: 0.45, chest: 2, man: 7, headX: 120, sh: [0.5, 9.75], back: 2.5, spotX: -280, spotIn: -170, stepS: 0.3, lean: 0.24, reps: { x: 1020, y: 96, w: 200, h: 62 } };   // the side-on bench (px): pad width, pad top above the ground, the figure bake scale (pcbFigs), bar low / high above his chest, plate radius (a 45 lb plate: about a quarter of his height across), px of drift a unit of tilt, rack upright height, the hook's drop below its top, s the bar takes onto the hooks, chest past the shoulder (low / high / plate / chest / sh / back in the model's units), man = px a model unit, headX = his shoulder in from the pad's end, sh = the model's shoulder (units in front of / up from his feet), back = units from his spine to the pad, the spotter's feet from the centre (waiting / stepped in), s to step in, his forward lean (rad), the REPS box
const PCBH = { n: { main: 0, L: 0, R: 0, field: 0 }, ptr: new Map(), kb: {}, hit: false };   // (field = a click / finger held in a field event, hit = one that pressed since its last step)
const PCB_SEEN_KEY = 'pocketPasser.pcrCombSeen';
function pcbSeen(id) { try { return !!JSON.parse(localStorage.getItem(PCB_SEEN_KEY) || '{}')[id]; } catch (e) { return false; } }
function pcbSeenSet(id) { try { const o = JSON.parse(localStorage.getItem(PCB_SEEN_KEY) || '{}'); o[id] = 1; localStorage.setItem(PCB_SEEN_KEY, JSON.stringify(o)); } catch (e) {} }
const pcbLive = () => !!PCB && !PCB.fin && !!results && results.screen === PCB.scr && !settingsOpen && !slotUI && !homeLeave && !pcrPop;
const pcbTri = u => { const m = u % 2; return m < 1 ? m : 2 - m; };   // (0 -> 1 -> 0 over two units)
function pcbStart(id, scr) {
  PCB = { id, scr: scr || 'pcrcombine', ph: id === 'weigh' ? 'run' : id === 'bench' ? 'up' : 'ready', t0: uiNow() / 1000, lt: 0, q: null, v: null, fin: false, fs: 0, reps: 0, tilt: 0, tip: 0, fig: null, seen: pcbSeen(id), drop: id === 'bench' ? pcbBenchDrop() : 0 };
  if (id === 'bench') PCB.spot = pcbSpotPick();
  pcbAllUp();
}
function pcbBenchDrop() {   // the bench window's shrink a rep: it reaches its smallest near the reps his strength, weight and position give (the range's centre)
  const P = PCR.combine.bench, F = pcrForm, me = F && F.me; if (!me) return (P.win - P.winMin) / 12;
  const B = pcrBodyAvg(F), wtK = Math.pow((me.wt || B.wt) / B.wt, P.wtExp), exp = Math.max(4, PCR.combine.rng.bench(me.raw)[0] * wtK);
  return (P.win - P.winMin) / exp;
}
const pcbWin = E => { const P = PCR.combine.bench; return Math.max(P.winFloor, P.win - E.reps * E.drop); };   // (this rep's window, s)
const pcbEvVal = (E, me) => E.v != null ? E.v : pcbVal(E.id, E.q, me);   // (the shown and saved number: the bench's own reps, else from q)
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
    else if (down && E.ph === 'angle') { E.ang = 20 + 45 * pcbTri(a / B.ang); E.dk = pcbBroadK(E, E.ang); E.ph = 'air'; E.t0 = t; E.tip = 2; }
    else if (down && E.ph === 'air' && !E.stuck && !E.early) { if (a >= B.air - B.stick && a <= B.air + B.late) E.stuck = true; else if (a < B.air - B.stick) E.early = true; }
  } else if (E.id === 'rehab') {
    const R = PCR.off.inj, J = R.jog;
    if (down && E.ph === 'ready') { E.ph = 'band'; E.t0 = t; }
    else if (!down && E.ph === 'band') { E.s1 = Math.max(0, 1 - Math.abs(Math.min(1, a / R.band.s) - R.band.mark) / (R.band.win * 3.5)); E.ph = 'jog'; E.t0 = t; E.hits = []; }
    else if (down && E.ph === 'jog') { const i = Math.min(J.n - 1, Math.max(0, Math.round(a / J.gap) - 1)), d = Math.abs(a - (i + 1) * J.gap); if (E.hits[i] == null) E.hits[i] = d <= J.good ? 1 : d <= J.ok ? 0.5 : 0; }
  } else if (E.id === 'bench') {
    const P = K.bench;
    if (down && E.ph === 'up') { E.ph = 'down'; E.t0 = t; }
    else if (!down && E.ph === 'down') { const pr = a / P.down, win = pcbWin(E); E.cnt = pr >= P.early && a <= P.down + win; E.ph = 'press'; E.t0 = t; E.p0 = Math.min(1, pr); E.tip = 1; }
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
    else if (E.ph === 'sat' && a > 1.2) { if (E.fs < K.fs) { E.fs++; E.ph = 'ready'; E.t0 = t; E.tip = 0; E.stuck = E.early = false; E.msg = 'SCRATCH: TAP SOONER TO STICK IT'; } else pcbFin(E, E.dk * 0.4); }
    return; }
  if (E.id === 'bench') { const P = K.bench, live = E.ph === 'down' || E.ph === 'press' || E.ph === 'up';
    if (live && E.reps > 0 && !coldTouch()) { const dir = E.reps % 2 ? 1 : -1, n = PCBH.n; E.tilt += (P.tilt * (0.3 + Math.min(1.5, E.reps * E.drop / (P.win - P.winMin))) * dir + P.fix * ((n.R > 0 ? 1 : 0) - (n.L > 0 ? 1 : 0))) * dt; }   // (+tilt draws the bar to the right: A / Left move it left. A phone: the bar stays level)
    if (live && Math.abs(E.tilt) > P.tiltMax) { E.ph = 'fail'; E.t0 = t; return; }
    if (E.ph === 'down' && a > P.down + pcbWin(E)) { E.ph = 'fail'; E.t0 = t; }   // (held past the window: it sinks, the spotter lifts it)
    else if (E.ph === 'press' && a >= P.up * (E.cnt ? 1 : E.p0)) { if (E.cnt) E.reps++; else { E.ph = 'fail'; E.t0 = t; return; } E.ph = 'up'; E.t0 = t; }   // (one press = one rep; a press out of the window: the bar stalls, the spotter takes it)
    else if (E.ph === 'fail' && a > 1.3) { E.v = E.reps; pcbFin(E, 0); }
  }
}
function pcbFigs(E) {   // (his figure baked standing and with his arms up, once an event: transformed for crouch / jump / lying)
  if (E.fig) return E.fig;
  const m = pcrForm ? pcrForm.me : pcrMe(), keep = Object.assign({}, TEAMS.off), c0 = clock, out = {};
  Object.assign(TEAMS.off, pcbKit(m.look));
  try {
    for (const up of [false, true]) {
      const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: fieldLook(m), gear: gearFill(m, m.group), gearY: gearY(m), gearZ: gearZ(m, m.group) }); p.faceShow = p.face; p.cbKit = true; clock = 0;
      if (up) { pcrPoseOn(p, 'vertReach'); clock = 1; }   // (up = one hand reaching, for the vertical)
      ctx.save(); ctx.scale(PCB_BENCH.k, PCB_BENCH.k); try { out[up ? 'up' : 'st'] = ctxBake(0, 0, 200, 340, () => { ctx.save(); ctx.translate(100, 270); ctx.scale(2, 2); drawPlayer(p); ctx.restore(); }); } finally { ctx.restore(); }   // (baked at PCB_BENCH.k for a crisp figure)
    }
  } finally { clock = c0; Object.assign(TEAMS.off, keep); }
  fpsQuiet(); return (E.fig = out);
}
function pcbFigAt(c, fx, fy, sq, rot) { ctx.save(); ctx.translate(fx, fy); if (rot) ctx.rotate(rot); ctx.scale(1, sq || 1); ctx.drawImage(c, -100, -270, 200, 340); ctx.restore(); }   // (fx, fy = his feet; 70 px below them so his shoes and a dangling foot stay whole)
function pcbPrompt(id, step, x, y, now) {   // the event's one line; the first time on this account, the ghost hand / key does it too
  if (id === 'bench' && coldTouch()) step = 0;   // (no bar steering on a phone: its tip is never shown)
  const L = PCR_COLLEGE.tips[id] || [], tilt = id === 'bench' && step >= 1; let txt = L[Math.min(step, L.length - 1)]; if (!txt) return;
  if (tilt) txt += ': A / D';   // (the bar's tilt is steered with A / D or the arrows)
  const side = id === 'vert'; if (side) x = 200;   // (the vertical's line sits left in white, clear of the vanes and the jumper)
  ctx.save(); ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 5; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   // (white with a dark edge on the turf, like the field prompts)
  for (let k = 0; k < 2; k++) uiText(txt.toUpperCase(), x, y, side ? 320 : 600, 30, 24, 1);
  ctx.restore();
  const E = PCB, ready = !!E && (E.id === 'bench' ? E.ph === 'up' && !E.reps : E.ph === 'ready');
  if (ready) pcrStartText(E);   // (not begun yet: CLICK TO START, no key cap)
  else if (PCB && !PCB.seen && typeof coldPrompt === 'function') { try { coldPrompt(coldTouch() ? 'press' : 'keys', { x, y: y + 70 }, { t: now / 1000, keys: ['Space'], hold: step === 0 && id !== 'weigh' }); } catch (e) {} }
}
function pcbStageDraw(F) {
  const E = PCB, K = PCR.combine; pcbStep(); menuMoving = true;
  const now = uiNow(), t = now / 1000, a = t - E.t0, fig = pcbFigs(E);
  pcbTurf(-PAD, 0, W + 2 * PAD, H);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (E.id === 'vert') uiText(PCR_COLLEGE.evName[E.id], 1110, 76, 260, 36, 30, 1); else uiText(PCR_COLLEGE.evName[E.id], W / 2, 136, 600, 36, 30, 1);   // (the vertical's title top right, over its number, clear of the vanes)
  const gx = 640, gy = 540;   // (his feet on the paper)
  if (E.id === 'weigh') { ctx.strokeStyle = 'rgba(60,60,60,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(190, gy); ctx.lineTo(1090, gy); ctx.stroke(); }   // (the weigh-in's floor line; the other events stand on bare grass)
  if (E.id === 'weigh') pcbWeighDraw(E, fig, gx, gy, a, F.me);
  else if (E.id === 'vert') pcbVertDraw(E, fig, gx, gy, a);
  else if (E.id === 'broad') pcbBroadDraw(E, fig, gy, a);
  else if (E.id === 'bench') pcbBenchDraw(E, fig, gy, a, F.me);
  if (E.msg) { ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; uiText(E.msg, W / 2, 96, 600, 30, 26, 1); }
  if (E.fin) {
    const v = E.id === 'weigh' ? [F.me.ht, F.me.wt] : pcbEvVal(E, F.me);
    ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'center'; if (E.id === 'vert') uiText(pcbFmt(E.id, v), 1110, 126, 260, 40, 34, 1); else uiText(pcbFmt(E.id, v), W / 2, 186, 400, 40, 34, 1);   // (the vertical's number top right, clear of the vanes)
    menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.go);
  } else pcbPrompt(E.id, E.tip, W / 2, 186, now);
}
function pcbStageClick(p) {
  const E = PCB; if (!E) return;
  if (E.fin) { if (inBtn(p, MENU_NEXT)) { const id = E.id, q = E.q, v = E.v; PCB = null; pcbLand(id, q, false, v); } return; }
}
const pcbOnBtn = p => !!PCB && PCB.fin && inBtn(p, MENU_NEXT);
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
const pcbBroadK = (E, ang) => E.pw * Math.max(0, 1 - Math.pow((ang - PCR.combine.broad.best) / PCR.combine.broad.wide, 2));   // (power and angle -> the jump's 0..1)
const pcbBroadLen = k => { const me = pcrForm && pcrForm.me; return me ? 60 * pcbVal('broad', k, me) / 12 : 560 * k; };   // (px along the tape, 60 a foot)
const pcbBroadZ = (u, ang) => 4 * u * (1 - u) * (40 + 120 * Math.sin(ang * Math.PI / 180));   // (his feet's height u of the way through the flight)
function pcbBroadDraw(E, fig, gy, a) {   // power, then angle, then a press to stick it; late = he falls back and sits, a scratch
  const B = PCR.combine.broad, x0 = 300;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, gy - 6); ctx.lineTo(x0, gy + 18); for (let k = 3; k <= 15; k++) { ctx.moveTo(x0 + k * 60, gy - 2); ctx.lineTo(x0 + k * 60, gy + 14); } ctx.stroke();   // (like the NFL's: the start line, then a short white line every foot across the landing zone, 60 px a foot)
  for (let k = 3; k <= 15; k += 3) { const bx = x0 + k * 60; ctx.fillStyle = '#2a62b0'; ctx.fillRect(bx - 15, gy + 22, 30, 24); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`${k}`, bx, gy + 34, 26, 20, 16, 1); }   // (the small blue numbered blocks beside them)
  let fx = x0, z = 0, rot = 0, sq = 1;
  if (E.ph === 'power') { const m = pcbTri(a / B.cyc); pcbMeter(200, gy - 260, m); sq = 1 - 0.15 * m; }
  else if (E.ph === 'angle') {   // the first part of the very flight this angle would give him, dashed: where it lands is left to guess
    const ang = 20 + 45 * pcbTri(a / B.ang), d = pcbBroadLen(pcbBroadK(E, ang));
    const ft = gy + 2 * FOOT;   // (his feet: the figure is baked at twice the model, which stands FOOT above them)
    ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.beginPath(); ctx.moveTo(x0, ft);
    for (let i = 1; i <= 16; i++) { const u = B.arcShow * i / 16; ctx.lineTo(x0 + d * u, ft - pcbBroadZ(u, ang)); }
    ctx.stroke(); ctx.restore(); }
  else if (E.ph === 'air' || E.ph === 'land' || E.ph === 'sat' || E.fin) {
    const u = E.ph === 'air' ? Math.min(1, a / B.air) : 1; fx = x0 + pcbBroadLen((E.dk || 0) * (E.early ? B.early : 1)) * u;   // (the tape: 60 px a foot; he lands on the number he gets)
    z = pcbBroadZ(u, E.ang || 40); if (E.ph === 'air') { sq = 1 + 0.06 * Math.sin(Math.PI * u); rot = 0.35 * (0.5 - u); }   // (an arc in the air: up and forward, leaning in, then down onto the mark)
    if (E.ph === 'sat' || (E.fin && !E.stuck && !E.early)) { rot = -0.9 * Math.min(1, (E.ph === 'sat' ? a : 1) * 3); sq = 0.85; }
    else if (E.early && E.ph !== 'air') rot = 0.25;
    if (E.ph !== 'air') { ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, gy - 6); ctx.lineTo(fx, gy + 16); ctx.stroke(); }   // (the mark)
  }
  pcbFigAt(fig.st, fx, gy - z, sq, rot);
}
function pcbSpotPick() {   // (the bench's spotter: a random league player, picked as the event starts)
  const ks = Object.keys(ROSTER), L = ROSTER[ks[Math.floor(Math.random() * ks.length)]] || [], q = L[Math.floor(Math.random() * L.length)];
  return q && q.look ? q : null;
}
function pcbManMake(m) {   // (a combine page's live figure: his look and gear, combine clothes)
  const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: fieldLook(m), gear: gearFill(m, m.group), gearY: gearY(m), gearZ: gearZ(m, m.group) });
  p.faceShow = p.face; p.cbKit = true; p.cbBar = { x: 0, y: 0 }; p.kit = pcbKit(m.look); return p;
}
const PCB_TEAM_KEEP = {};
function pcbManDraw(p, x, y, rot, u) {   // the game's own player model with its origin (the model's 0, 0: his feet are FOOT / S below it) at (x, y), turned rot, u px a model unit; his hands on p.cbBar (model units); the team kit and clock put back
  const c0 = clock, sz = figK(p), m = u / (S * sz); Object.assign(PCB_TEAM_KEEP, TEAMS.off); Object.assign(TEAMS.off, p.kit); clock = 0;
  ctx.save();
  try { ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(m, m); ctx.translate(0, -FOOT * (1 - sz)); drawPlayer(p); }
  finally { ctx.restore(); clock = c0; Object.assign(TEAMS.off, PCB_TEAM_KEEP); }
}
function pcbBenchDraw(E, fig, gy, a, me) {   // side on: he lies on the bench, both hands on the bar over his chest; his arms press it, a spotter stands behind his head and takes the bar when he fails; hold to lower, let go inside the window to drive it; the bar shakes and tips as he tires
  const P = PCR.combine.bench, B = PCB_BENCH, cx = 640, hy = gy - 30, fat = Math.min(1.5, E.reps * E.drop / (P.win - P.winMin)), u = B.man;
  if (!E.lift) { E.lift = pcbManMake(me); E.lift.cbLie = true; E.spotM = pcbManMake(E.spot || me); }   // (cbLie: 07 draws no turf shadow under a man lying on the pad)
  const by = gy - B.top, top = by - 16, x0 = cx - B.w / 2, sx = x0 + B.headX, fx = sx + B.sh[1] * u, fy = top - B.back * u, sy = fy - B.sh[0] * u;   // (fx / fy = his model's origin; his shoulder at sx / sy: lying on his back, head toward the rack)
  let ext = 1;
  if (E.ph === 'down') ext = Math.max(0, 1 - a / P.down);
  else if (E.ph === 'press') ext = (1 - E.p0) + E.p0 * Math.min(1, a / (P.up * (E.cnt ? 1 : E.p0)));
  else if (E.ph === 'fail') ext = Math.min(1, Math.max(0, a - 0.5) / 0.6);
  const e = Math.min(1, ext), shake = E.ph === 'fail' ? 0 : Math.sin(a * 40) * 3 * fat;
  let barX = sx + B.chest * u + E.tilt * B.tilt + shake, barY = sy - (B.low + (B.high - B.low) * e) * u;   // (pressed up = high over his chest; a tired bar drifts and shakes)
  if (E.fin) { const k = Math.min(1, (uiNow() - E.ft) / 1000 / B.rackS), s = k * k * (3 - 2 * k);   // (racked: it eases back and settles on the hooks)
    barX += (sx - 4 - barX) * s; barY += (top - B.rackH + B.hook - 0.6 * u - barY) * s; }
  ctx.fillStyle = '#55555c'; ctx.fillRect(sx - 18, top - B.rackH, 10, B.rackH + 16); ctx.fillRect(sx - 18, top - B.rackH + B.hook, 22, 6);   // (the rack's upright and its hook, behind his head)
  ctx.fillStyle = '#3d3d42'; ctx.fillRect(x0 + 24, by, 14, gy - by); ctx.fillRect(x0 + B.w - 38, by, 14, gy - by);   // (the bench's legs)
  // the spotter: well back, leaned over and watching him, hands hanging; only a failed rep brings him in to take the bar
  const st = E.ph === 'fail' ? Math.max(0, Math.min(1, (a - 0.25) / B.stepS)) : 0, qx = cx + B.spotX + (B.spotIn - B.spotX) * st, S2 = E.spotM;
  const ca = Math.cos(B.lean), sa = Math.sin(B.lean), wx = barX - 6 - qx, wy = barY + 4 - gy, ft = FOOT / S;   // (the grip in his own leaned frame)
  S2.cbBar.x = 3.5 + ((wx * ca + wy * sa) / u - 3.5) * st; S2.cbBar.y = -0.5 + ((wy * ca - wx * sa) / (u * FIGURE.tall) + ft + 0.5) * st;
  ctx.save(); ctx.translate(qx, gy); ctx.rotate(B.lean); pcbManDraw(S2, 0, -ft * u, 0, u); ctx.restore();   // (leaned about his feet, on the ground)
  ctx.fillStyle = '#7a1f1f'; ctx.fillRect(x0, top, B.w, 18); ctx.strokeStyle = '#3a0f0f'; ctx.lineWidth = 2; ctx.strokeRect(x0, top, B.w, 18);   // (the bench's pad)
  const L = E.lift, dx = barX - fx, dy = barY + 2 - fy; L.cbBar.x = -dy / u; L.cbBar.y = dx / u;   // (the bar in his own frame: he lies turned a quarter, face up)
  pcbManDraw(L, fx, fy, -Math.PI / 2, u);
  ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(barX, barY, B.plate * u, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4a4a4f'; ctx.beginPath(); ctx.arc(barX, barY, B.plate * u * 0.62, 0, Math.PI * 2); ctx.fill();   // (the bar end on, over his hands: they grip it inside the plates)
  ctx.fillStyle = '#9a9aa0'; ctx.beginPath(); ctx.arc(barX, barY, 0.6 * u, 0, Math.PI * 2); ctx.fill();
  if (E.ph === 'down') { const win = pcbWin(E), w = Math.min(1, a / (P.down + win)), mx = cx + 380;   // (the window: a band at the bottom of the stroke)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(mx, hy - 260, 28, 200); const b0 = P.early * P.down / (P.down + win); ctx.fillStyle = '#2e8b57'; ctx.fillRect(mx, hy - 260 + 200 * b0, 28, 200 * (1 - b0));   // (green = the release that counts: it shrinks each rep)
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(mx - 6, hy - 260 + 200 * w - 2, 40, 4); }
  const R = B.reps;
  if (!coldTouch()) { const lx = R.x + R.w / 2, ly = R.y + R.h + 30, gw = 120, t = Math.max(-1, Math.min(1, E.tilt / P.tiltMax));   // (the level: the bar's drift as a needle, red near the spotter's limit)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(lx - gw / 2, ly - 9, gw, 18); ctx.fillStyle = 'rgba(46,139,87,0.45)'; ctx.fillRect(lx - gw * 0.2, ly - 9, gw * 0.4, 18);
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 2; ctx.strokeRect(lx - gw / 2, ly - 9, gw, 18);
    ctx.fillStyle = Math.abs(t) > 0.7 ? '#c0392b' : '#2b2b2b'; ctx.fillRect(lx + t * gw / 2 - 3, ly - 14, 6, 28); }
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.strokeRect(R.x, R.y, R.w, R.h);
  ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`REPS: ${E.reps}`, R.x + R.w / 2, R.y + R.h / 2, R.w - 20, R.h - 14, 34, 1);
}
canvas.addEventListener('pointerdown', e => {   // (a page event's hold: the real press, captured; 14's touch deferral lets it through while pcbLive)
  if (!pcbLive() || e.button !== 0) return;
  const p = pointerPos(e); if (pcbOnBtn(p)) return;   // (NEXT / RACK IT: an ordinary click)
  e.stopImmediatePropagation();
  try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  if (PCBH.ptr.has(e.pointerId)) return;
  PCBH.ptr.set(e.pointerId, 'main'); pcbSet('main', true);
}, true);
function pcbPtrEnd(e) { const z = PCBH.ptr.get(e.pointerId); if (z == null) return; PCBH.ptr.delete(e.pointerId); pcbSet(z, false); }
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(ev, pcbPtrEnd, true);
for (const ev of ['touchend', 'touchcancel']) window.addEventListener(ev, e => { if (!e.touches.length && PCBH.ptr.size) { for (const [id, z] of PCBH.ptr) { PCBH.ptr.delete(id); pcbSet(z, false); } } }, { capture: true, passive: true });   // (phones lose pointerups)
canvas.addEventListener('pointerdown', e => {   // (a field event: a click / finger is its press and hold, like Space; the bar, the key tips and NEXT stay buttons)
  if (!pcbFieldOn() || e.button !== 0 || paused || results || settingsOpen || slotUI || PDR.note) return;
  const p = pointerPos(e); if (p.y < TOP_BAR || tipRectAt(p) || (pcbNextWait(PDR.cb) && inBtn(p, MENU_NEXT))) return;
  e.stopImmediatePropagation();
  try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  if (PCBH.ptr.has(e.pointerId)) return;
  PCBH.hit = true; PCBH.ptr.set(e.pointerId, 'field'); pcbSet('field', true);
}, true);
window.addEventListener('blur', () => pcbAllUp());
window.addEventListener('keydown', e => { if (!pcbLive()) return; const z = PCB_KEYS[e.code]; if (!z) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pcbSet(z, true, e.code); }, true);
window.addEventListener('keyup', e => { if (PCB_KEYS[e.code] && PCBH.kb[e.code]) pcbSet(PCB_KEYS[e.code], false, e.code); }, true);

// --- player career: combine field events (40-yard dash, 3-cone, 20-yard shuttle) and the WR GAUNTLET, on the practice drill runner
// PRAC_DRILLS entries with self: true: their tick steps the rep (pracDrillTick skips the rest of update while it returns true): his field man moved by hand,
// the camera with him, the others out (p.out). Presses = Space (E too for a 3-cone cut) through the held keys, read only, or a click / finger (PCBH); P.cb = this rep, P.cbQ = its spot.
const pcbFieldEv = () => !!PDR && PDR.di >= 0 && !!PDR.drills[PDR.di] && !!PDR.drills[PDR.di].self;   // (a combine field event on the field: 07 / 08 draw no play lines, play art or hole marker under him)
const pcbFieldOn = () => !!PDR && PDR.di >= 0 && !!PDR.drills[PDR.di] && !!PDR.drills[PDR.di].self && !(PDR.wait > 0);   // (14 onKeyDown: game keys only held, no snap / timeout)
function pcbFieldInit(P, kind) {
  castFull();
  const h = [qb, rb, ...ols, ...recs, ...dl, ...back7].find(p => p.src === P.hero);   // (the offense's man first: a defensive back's own defense lines a second him up too)
  if (!h) return null;
  castSet(new Set([h]));   // (only his man on the field)
  h.path = []; h.route = null; h.hasBall = false; h.cbKit = true; h.cbLook = null; Object.assign(TEAMS.off, pcbKit(h.look));   // (combine clothes: the team is off the field, its kit comes back with the next game's kits)
  h.x = kind === 'cone' ? los - 1.2 * YL : los; h.y = MID; h.vx = h.vy = 0; h.face = 1; h.faceShow = 1; h.moving = false; h.cbSt = null; h.armsUp = false;
  ball.out = true;   // (no ball on the field: the gauntlet draws its own)
  camX = h.x; camY = h.y; PCBH.hit = false;
  const me = pcrForm && pcrForm.me, rg = PCR.combine.rng[kind], pace = rg && me && me.raw ? rg(PCB_REF)[0] / rg(me.raw)[0] : 1;   // (his attributes set the pace: a faster / quicker man runs it faster, the clock just times it)
  return { kind, h, pace, hit: null, ph: 'ready', x0: los, y0: MID, sp: false, hold: 0, fs: 0, set: false, rt: 0, vx: 0, vy: 0, ux: 0, uy: 0, k: 1, qs: 0, qn: 0, got: false, next: 0, q: null, fin: false, post: 0, tip: 0, msg: null, seen: pcbSeen(kind) };
}
function pcbDrillCam(P, d) {   // (12 pracDrillNext, after a combine drill's setup) the drill's shot from its first frame: a field event is set up at once (only his man, its camera), a position drill's camera is settled on its pre-snap shot
  if (!PCB_RUN || !d) return;
  if (d.self) { P.cb = pcbFieldInit(P, d.cbKind); P.cbQ = null; P.cbV = null; const S = P.cb; if (!S) return;
    const Z = PCR.combine.cam[S.kind] || PCR.combine.cam.forty; camX = Z.fit ? S.x0 + Z.fit[0] * YL : S.h.x; camY = Z.fit ? S.y0 + Z.fit[1] * YD : S.h.y; zoom = Z.z / (userZoom * passPull * (TOUCH ? TOUCH_ZOOM : 1)); return; }
  for (let i = 0; i < PCR.combine.camSettle; i++) updateCamera(1 / 60);   // (a dead ball: the camera's own easing run ahead to where it settles)
}
function pcbFieldTick(P, dt) {
  const d = P.drills[P.di];
  if (!P.cb) { P.cb = pcbFieldInit(P, d.cbKind); P.cbQ = null; P.cbV = null; }
  const S = P.cb; if (!S) return false;
  clock += dt;   // (this step skips the rest of update(), its clock too: the pose easing, the cut and catch looks and the tuck all run on it)
  const ptr = PCBH.n.field > 0 || PCBH.hit, key = !!(keys.Space || (S.kind === 'cone' && keys.KeyE)), sp = key || ptr, press = sp && !S.sp, rel = !sp && S.sp; S.sp = sp; PCBH.hit = false;
  if (press) S.byClick = !key;
  if (!S.fin) PCB_FX[S.kind](S, dt, press, rel, sp);
  else { S.post += dt; const k = Math.max(0, 1 - 4 * dt); S.vx *= k; S.vy *= k;   // (past the line: he eases up, then the rep is scored)
    if (press && pcbNextWait(S)) S.go = true;   // (the 3-cone / gauntlet hold their shot until NEXT: SPACE or the button)
    if (S.post > 0.8 && P.cbQ == null && (!PCB_NEXT_ON[S.kind] || S.go)) { P.cbQ = S.q; P.cbV = S.kind === 'wrgaunt' ? null : pcbRound(S.kind, S.stop); S.h.moving = false; S.h.stride = null; S.h.armsUp = false; pcbSeenSet(S.kind); pracDrillRep(S.say || '', los, '', { q: S.q }); pracDrillNext(); return true; } }   // (scored: straight back to the scorecard, no rest beat: that beat ran the normal game step on the event's bare field, the computer snapping to a parked QB)
  if (S.balls) pcbGauntRoll(S, dt);
  const h = S.h; h.x += S.vx * dt; h.y += S.vy * dt; h.vx = S.vx; h.vy = S.vy;
  const v = Math.hypot(S.vx, S.vy); h.gs = v; h.moving = v > 0.3 * YD;
  if (h.moving) { h.run += dt * Math.min(STRIDE.max, STRIDE.rate * v / YD); const amp = Math.max(STRIDE.ampMin, Math.min(1, v / STRIDE.full)); h.stride = h.stride == null ? amp : h.stride + (amp - h.stride) * Math.min(1, dt * STRIDE.smooth); } else h.stride = null;
  if (Math.abs(S.vx) > 0.5 * YD) h.face = S.vx > 0 ? 1 : -1;   // (the drawn facing eases round to it: afFace)
  const Z = PCR.combine.cam[S.kind] || PCR.combine.cam.forty, ck = Math.min(1, dt * PCR.combine.camK), fx = Z.fit ? S.x0 + Z.fit[0] * YL : h.x, fy = Z.fit ? S.y0 + Z.fit[1] * YD : h.y;   // (the cone / shuttle sit still in a zoomed frame of the whole drill; the dash / gauntlet follow him)
  camX += (fx - camX) * ck; camY += (fy - camY) * ck; zoom += (Z.z / (userZoom * passPull * (TOUCH ? TOUCH_ZOOM : 1)) - zoom) * ck;
  return true;
}
const PCB_NEXT_ON = { cone: 1, wrgaunt: 1 };   // (field events that wait on NEXT at the end, the camera kept on the drill)
const pcbNextWait = S => !!S && S.fin && !!PCB_NEXT_ON[S.kind] && S.post > 0.8 && !S.go;
canvas.addEventListener('pointerup', e => { if (!pcbFieldEv() || !PDR || !pcbNextWait(PDR.cb) || !inBtn(pointerPos(e), MENU_NEXT)) return; e.stopImmediatePropagation(); PDR.cb.go = true; }, true);   // (NEXT acts on the release)
const PCB_SHUT_RING = { far: 3, k: 0.6, w: 0.22, flash: 0.5, go: '#5cd65c', wait: 'rgba(255,255,255,0.85)', bad: '#ff5a4a' };   // the shuttle's tap ring: yd of approach it shrinks over, x that distance, line width (yd), s the tap's flash lasts, colours
const PCB_LOOK = { x: 0, y: 0 };
const PCB_NO_OPP = [];   // (the gauntlet's catch look: nobody near him)   // (the gauntlet's head target: the ball on its way to him)
const pcbClamp = v => Math.max(0, Math.min(1, v));
const PCB_FX = {
  forty(S, dt, press, rel, sp) {   // hold to set (three-point stance), let go; taps at a steady beat of his own choosing (each gap near his average gap); a last press to lean
    const D = PCR.combine.dash, h = S.h;
    if (S.ph === 'ready') {
      if (rel && S.byClick && !S.set) S.auto = true;   // (a quick click / tap: he sets and goes by himself)
      if (sp || (S.auto && !S.set)) { S.hold += dt; if (S.hold >= D.setS && !S.set) { S.set = true; h.cbSt = 'three'; } }
      else if (rel || S.auto) {
        if (S.set || S.fs >= PCR.combine.fs) { S.pen = S.set ? 0 : 0.15; S.ph = 'run'; S.rt = 0; S.lt = 0; S.avg = 0; S.ref = false; S.tip = 1; h.cbSt = null; S.msg = null; }
        else { S.fs++; S.hold = 0; S.msg = 'FALSE START'; }   // (let go before he was set: one redo)
      }
      return;
    }
    S.rt += dt;
    if (S.rt - S.lt > (S.avg ? S.avg * (1 + 2 * D.tol) : D.gap0)) { S.qs += 0.3; S.qn++; S.k = Math.min(S.k, D.miss); S.ref = false; S.avg = 0; S.lt = S.rt; }   // (no tap in time: a missed step, the beat starts over)
    const vNow = (D.v0 + (D.v1 - D.v0) * Math.min(1, S.rt / D.rampS)) * S.k * S.pace, rem = (S.x0 + D.yd * YL - h.x) / YL;
    if (rem / Math.max(1, vNow) <= D.leanS * 2) S.tip = 2;
    if (press) {
      if (rem / Math.max(1, vNow) <= D.leanS) S.lean = true;
      else {   // (each tap's gap against his own average gap: steady = a stride, off his beat = a stumble)
        const gap = S.rt - S.lt, d = S.ref && S.avg ? Math.abs(gap / S.avg - 1) : 0;
        if (S.ref && !S.avg) S.avg = gap; else if (S.avg) S.avg += (gap - S.avg) * D.avgK;
        S.ref = true; S.lt = S.rt;
        if (d <= D.tol) { const q = d <= D.good ? 1 : 0.6; S.qs += q; S.qn++; S.k = Math.min(D.boost, S.k + (q === 1 ? 0.03 : 0.01)); }
        else { S.k = D.slip; S.qn++; S.msg = 'STUMBLE'; S.msgT = S.rt; }
      }
    }
    if (S.msg && S.rt - (S.msgT || 0) > 0.6) S.msg = null;
    S.k += (1 - S.k) * Math.min(1, dt * 2.5);
    S.vx = vNow * YL;
    if (h.x >= S.x0 + D.yd * YL) { S.q = pcbClamp(0.85 * (S.qn ? S.qs / S.qn : 0.3) + (S.lean ? 0.15 : 0) - S.pen); S.fin = true; S.stop = S.rt + (S.pen || 0) - (S.lean ? D.leanT : 0); S.say = S.q >= 0.6 ? 'FAST TIME' : 'TAP A STEADY BEAT'; }
  },
  cone(S, dt, press) {   // he runs the L of three cones by himself: a press as he reaches each cone = a sharp cut; no press = he rounds it wide (time lost)
    const C = PCR.combine.cone, h = S.h;
    if (!S.cones) { const dx = C.yd * YL, dy = C.yd * YD; S.cones = [[S.x0, S.y0], [S.x0 + dx, S.y0], [S.x0 + dx, S.y0 - dy]]; S.seq = [1, 0, 1, 2, 1, 0]; S.si = 0; S.pen = 0; }
    if (S.ph === 'ready') { if (!press) return; S.ph = 'run'; S.rt = 0; press = false; }
    S.rt += dt;
    const c = S.cones[S.seq[S.si]], ex = (c[0] - h.x) / YL, ey = (c[1] - h.y) / YD, ed = Math.hypot(ex, ey);
    let next = false;
    if (press && ed <= C.cutR) { next = true; S.msg = null; }
    else if (press) { S.pen += C.earlyS; S.msg = 'WAIT FOR THE CONE'; }
    else if (ed <= C.reachR) { next = true; S.pen += C.wideS; S.msg = 'ROUNDED IT'; }
    if (next) {
      S.si++;
      if (S.si >= S.seq.length) { S.q = pcbClamp((C.slow - S.rt - S.pen) / (C.slow - C.fast)); S.fin = true; S.stop = S.rt + S.pen; S.say = S.q >= 0.6 ? 'SHARP CUTS' : 'CUT AT THE CONE'; }
      else { const n = S.cones[S.seq[S.si]], d = Math.atan2((n[1] - h.y) / YD, (n[0] - h.x) / YL) - Math.atan2(S.uy, S.ux), ang = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
        noteBreak(h, ang > CUT_ANIM.chopAngle ? 'chop' : 'plant', true, ang); S.ux *= C.cutK; S.uy *= C.cutK; }   // (the plant: speed lost at the turn, the routes' cut look by its angle)
    }
    if (!S.fin) { const n = S.cones[S.seq[S.si]], nx = (n[0] - h.x) / YL, ny = (n[1] - h.y) / YD, nl = Math.hypot(nx, ny) || 1, tx = nx / nl * C.top * S.pace - S.ux, ty = ny / nl * C.top * S.pace - S.uy, dl = Math.hypot(tx, ty), mx = C.acc * S.pace * dt;
      if (dl > mx) { S.ux += tx / dl * mx; S.uy += ty / dl * mx; } else { S.ux += tx; S.uy += ty; } }
    S.vx = S.ux * YL; S.vy = S.uy * YD;
  },
  shuttle(S, dt, press) {   // a sprint to each line; a press as his hand reaches it. Early = he misses the line, late = he overruns it
    const U = PCR.combine.shut, h = S.h;
    if (!S.lines) { S.lines = [S.x0 + U.yd * YL, S.x0 - U.yd * YL, S.x0]; S.li = 0; S.dir = 1; S.turn = 0; }
    if (S.ph === 'ready') { if (!press) return; S.ph = 'run'; S.rt = 0; press = false; }
    S.rt += dt;
    const tg = S.lines[S.li], last = S.li === S.lines.length - 1;
    S.dir = Math.sign(tg - (S.li ? S.lines[S.li - 1] : S.x0)) || 1;   // (each leg's way, line to line: he keeps going past a line he never touched, until it counts as overrun)
    if (S.turn > 0) { S.turn -= dt; S.ux = 0; } else { const want = S.dir * U.v * S.pace, d = want - S.ux, m = U.acc * S.pace * dt; S.ux += Math.max(-m, Math.min(m, d)); }
    const off = (h.x - tg) * S.dir / YL;
    if (last) { if (off >= 0) { S.q = pcbClamp((U.slow - S.rt) / (U.slow - U.fast)); S.fin = true; S.stop = S.rt; S.say = S.q >= 0.6 ? 'QUICK FEET' : 'TOUCH IT ON TIME'; } }
    else if ((press && Math.abs(off) <= U.reach) || off > U.over) { const ok = !(off > U.over); S.msg = ok ? null : 'OVERRAN IT'; S.hit = { x: tg, y: h.y, t: S.rt, ok }; S.li++; S.turn = U.turn; noteBreak(h, 'chop', true, Math.PI); S.ux = 0; h.armsUp = false; }   // (S.hit: the line's ring flashes green on time, red overrun)
    else if (press && off < -U.reach) { S.msg = 'MISSED THE LINE'; S.hit = { x: tg, y: h.y, t: S.rt, ok: false }; S.ux *= U.slip; }   // (a tap off the line: he stutters, slower, and runs on to touch it)
    S.vx = S.ux * YL; S.vy = 0;
  },
  wrgaunt(S, dt, press) {   // across the field on a line, balls fired from alternating sides: catch, tuck, drop it, eyes to the next one
    const G = PCR.combine.gaunt, h = S.h;
    if (!S.balls) { S.balls = []; for (let i = 0; i < G.n; i++) S.balls.push({ at: 1.2 + i * G.gap, side: i % 2 ? 1 : -1, r: -1, rt: 0, o: null }); S.sum = 0; S.upT = 0; S.yg = Y_MIN + 3 * YD; h.y = S.yg; S.bx = ball.x; S.by = ball.y; }   // (o: the ball once it is off his hands or past him, stepped by the game's own ballTurf; bx / by: where the world ball waits between catches)
    if (S.ph === 'ready') { if (!press) return; S.ph = 'run'; S.rt = 0; press = false; }
    const letGo = () => { const b = S.held; h.hasBall = false; h.catchFx = null;   // (one ball in his hands: the last one leaves the tuck as a loose ball on the game's bounce and roll, its catch look with it)
      if (b) { b.o = { x: h.x, y: h.y + (h.ballSide || 1) * figX(h, BOUNCE.tuckSide * S), z: (h.z || 0) + figZ(h, TUCK_Z * S), vx: h.face * G.dropV * YD, vy: S.vy, vz: G.dropUp * YD, rot: 0.3, spin: 3, sprl: 0, spiral: 0, lie: null, rock: 0, wob: 0 }; S.held = null; }
      ball.tucked = false; ball.x = S.bx; ball.y = S.by; ball.z = 0; };
    S.rt += dt; S.vx = 0; S.vy = h.y < Y_MAX - 2 * YD ? G.v * YD : 0;
    for (let i = 0; i < S.balls.length; i++) { const b = S.balls[i]; if (b.r >= 0) continue;
      const d = S.rt - b.at;
      if (press && Math.abs(d) <= G.ok) { b.r = Math.abs(d) <= G.win ? 1 : 0.6; S.sum += b.r; b.rt = S.rt; if (S.held) letGo(); h.hasBall = true; h.armsUp = false; S.held = b; h.catchFx = null; if (b.r === 1) catchAnim('normal', false, h, PCB_NO_OPP); if (!h.catchFx) h.catchFx = { style: b.r === 1 ? 'possession' : 'bobble', t: clock, dur: 0.4, size: 0.5 }; S.upT = 0.45; S.msg = b.r === 1 ? 'CLEAN' : 'BOBBLED';   // (caught: the game's catch look, then the game's tuck clock brings it from his hands to the tuck: the world ball is the one he holds)
        ball.inAir = false; ball.loose = false; ball.tucked = true; ball.x = h.x; ball.y = h.y; ball.z = (h.z || 0) + figZ(h, TUCK_Z * S); h.ctT = clock; h.ctPid = runPid; }
      else if (press && d < -G.ok) S.msg = 'WAIT FOR IT';
      else if (d > G.ok) { b.r = 0; b.rt = S.rt; S.msg = 'DROPPED';   // (missed: it flies on past him at its own speed and comes down on the turf)
        const vx = G.side * YL / G.fly; b.o = { x: S.x0 - b.side * vx * d, y: S.yg + G.v * YD * b.at, z: 1.2 * YD, vx: -b.side * vx, vy: 0, vz: (1.2 - 2.5 * Math.PI) * YD / G.fly, rot: 0, spin: 0, sprl: 0, spiral: 0, lie: null, rock: 0, wob: 0 }; }
      break; }
    if (S.upT > 0 && (S.upT -= dt) <= 0) letGo();
    h.cbLook = null;   // (eyes straight down his line, then on each ball as it is fired at him: he squares up to its thrower before it arrives)
    for (let i = 0; i < S.balls.length; i++) { const b = S.balls[i]; if (b.r >= 0) continue; const u = (S.rt - (b.at - G.fly)) / G.fly; if (u >= -0.15 && u <= 1) { PCB_LOOK.x = S.x0 + b.side * G.side * YL * (1 - Math.max(0, u)); PCB_LOOK.y = S.yg + G.v * YD * b.at; h.cbLook = PCB_LOOK; if (!S.held) h.face = b.side; } break; }
    h.armsUp = false;   // (every ball that reaches him gets the hands up, caught, bobbled or missed)
    if (!S.held) for (let i = 0; i < S.balls.length; i++) { const d = S.rt - S.balls[i].at; if (d > -0.35 && d < 0.2 && !(S.balls[i].r > 0)) { h.armsUp = true; break; } }
    const L = S.balls[S.balls.length - 1];
    if (L.r >= 0 && S.rt > L.at + 0.6) { S.q = pcbClamp(S.sum / G.n); S.fin = true; S.stop = S.rt; S.say = S.q >= 0.6 ? 'CLEAN HANDS' : 'EYES TO THE NEXT ONE'; }
  },
};
function pcbFieldDraw(P) {   // (pracDrillWorld, world space) the chalk, the timing gates, the cones, the gauntlet's balls; looks only
  const S = P.cb; if (!S) return;
  ctx.save(); ctx.strokeStyle = PRAC_DRILL.chalk; ctx.lineWidth = 0.35 * YD;
  const line = x => { ctx.beginPath(); ctx.moveTo(x, Y_MIN); ctx.lineTo(x, Y_MAX); ctx.stroke(); };
  if (S.kind === 'forty') { const D = PCR.combine.dash; for (const x of [S.x0, S.x0 + D.yd * YL]) { line(x); ctx.fillStyle = '#fffdf4'; ctx.fillRect(x - 0.4 * YD, MID - 4.5 * YD, 0.8 * YD, 1.6 * YD); ctx.fillRect(x - 0.4 * YD, MID + 3 * YD, 0.8 * YD, 1.6 * YD); ctx.strokeStyle = '#333'; ctx.lineWidth = 0.12 * YD; ctx.strokeRect(x - 0.4 * YD, MID - 4.5 * YD, 0.8 * YD, 1.6 * YD); ctx.strokeRect(x - 0.4 * YD, MID + 3 * YD, 0.8 * YD, 1.6 * YD); ctx.strokeStyle = PRAC_DRILL.chalk; ctx.lineWidth = 0.35 * YD; } }
  else if (S.kind === 'shuttle' && S.lines) { for (let i = 0; i < S.lines.length; i++) line(S.lines[i]);
    const U = PCR.combine.shut, T = PCB_SHUT_RING, h = S.h;
    if (!S.fin && S.li < S.lines.length - 1 && S.ph === 'run') {   // (the line to touch: a ring that closes on it as he gets there, lit while a tap is on time)
      const tg = S.lines[S.li], d = Math.abs(h.x - tg) / YL, now = d <= U.reach, r = (U.reach + Math.min(T.far, d) * T.k) * YD;
      ctx.lineWidth = T.w * YD; ctx.strokeStyle = now ? T.go : T.wait; ctx.beginPath(); ctx.arc(tg, h.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = T.w * 0.6 * YD; ctx.beginPath(); ctx.arc(tg, h.y, U.reach * YD, 0, Math.PI * 2); ctx.stroke(); }
    const X = S.hit; if (X && S.rt - X.t < T.flash) { const u = (S.rt - X.t) / T.flash; ctx.globalAlpha = 1 - u; ctx.fillStyle = X.ok ? T.go : T.bad; ctx.beginPath(); ctx.arc(X.x, X.y, (U.reach + u * 0.8) * YD, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; } }
  else if (S.kind === 'cone' && S.cones) { for (let k = 0; k < 3; k++) { const c = S.cones[k], tg = !S.fin && S.seq[S.si] === k;
      if (tg && S.ph === 'run') { const C = PCR.combine.cone, T = PCB_SHUT_RING, h = S.h, d = Math.hypot((c[0] - h.x) / YL, (c[1] - h.y) / YD), now = d <= C.cutR;   // (the shuttle's two rings: one closing on the cone as he nears it, lit while a press is on time)
        ctx.lineWidth = T.w * YD; ctx.strokeStyle = now ? T.go : T.wait; ctx.beginPath(); ctx.arc(c[0], c[1], (C.cutR + Math.min(T.far, d) * T.k) * YD, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = T.w * 0.6 * YD; ctx.beginPath(); ctx.arc(c[0], c[1], C.cutR * YD, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = PRAC_DRILL.chalk; ctx.lineWidth = 0.35 * YD; }
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); { ctx.moveTo(c[0], c[1] - 0.9 * YD); ctx.lineTo(c[0] + 0.45 * YD, c[1] + 0.2 * YD); ctx.lineTo(c[0] - 0.45 * YD, c[1] + 0.2 * YD); ctx.closePath(); } ctx.fill(); } }
  else if (S.kind === 'wrgaunt') {
    ctx.beginPath(); ctx.moveTo(S.x0, Y_MIN); ctx.lineTo(S.x0, Y_MAX); ctx.stroke();
    const G = PCR.combine.gaunt; if (S.balls && S.ph === 'run') for (let i = 0; i < S.balls.length; i++) { const b = S.balls[i], ty = S.yg + G.v * YD * b.at, tx = S.x0;
      const o = b.o; if (o) { pcbGauntBall(o.x, o.y, o.z, o.lie != null ? o.lie : Math.atan2(o.vy, o.vx), -1); continue; }   // (off his hands or past him: where the loose-ball step has it)
      if (b.r > 0) continue;   // (caught: the game ball in his hands)
      const u = (S.rt - (b.at - G.fly)) / G.fly; if (u < 0) continue;   // (in the air: nose first, spiralling)
      pcbGauntBall(tx + b.side * G.side * YL * (1 - u), ty, Math.sin(Math.PI * Math.min(1, u)) * 2.5 * YD + 1.2 * YD * Math.min(1, u), b.side > 0 ? Math.PI : 0, S.rt * G.spin); }
  }
  ctx.restore();
}
function pcbGauntRoll(S, dt) {   // (the step) every gauntlet ball off his hands or past him falls, bounces and rolls out on the game's own loose-ball step (ballTurf), the world ball put back after each
  const keep = ball;
  try { for (let i = 0; i < S.balls.length; i++) { const o = S.balls[i].o; if (o) { ball = o; ballTurf(dt, false); } } } finally { ball = keep; }
}
function pcbGauntBall(x, y, z, nose, spin) {   // (world space) a gauntlet ball drawn like the game ball: its shadow, nose along the flight, the laces rolling round when spin >= 0
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 12 * S, 6 * S * BALL_SIZE, 3 * S * BALL_SIZE, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(x, y - z + 10 * S * Math.max(0, 1 - z / (10 * S))); ctx.scale(S, S); ctx.rotate(nose);   // (low to the turf it eases down onto its shadow: no pop as a bounce comes down)
  if (spin >= 0) { const c = Math.cos(spin), sn = Math.sin(spin); drawFootball(7.5, 4.2, sn > -0.2 ? Math.min(1, 0.4 + sn) : 0, c * 2.6); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, -c * 1.6, 7, 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
  else drawFootball(7.5, 4.2);
  ctx.restore();
}
function pcbHud() {   // (08 draw, screen space, a combine field event) the timing gate's clock, the prompt, a miss's word
  const P = PDR, S = P && P.cb; if (!S || !pcrForm) return;
  const id = S.kind, ev = id !== 'wrgaunt', t = S.fin ? S.stop : S.rt, cx = W / 2, y = TOP_BAR + 40;
  ctx.save();
  if (ev) { ctx.fillStyle = '#fffdf4'; ctx.fillRect(cx - 90, y - 26, 180, 52); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.strokeRect(cx - 90, y - 26, 180, 52);
    ctx.fillStyle = S.fin ? '#2e8b57' : '#2b2b2b'; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(S.fin ? pcbFmt(id, pcbRound(id, t)) : (S.ph === 'ready' ? 0 : t).toFixed(2), cx, y + 2); }   // (the card gets this same number: P.cbV)
  if (!S.fin) { const L = PCR_COLLEGE.tips[id] || [], txt = L[Math.min(S.tip, L.length - 1)] || '';
    ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.fillStyle = '#fff6c8'; ctx.strokeText(txt.toUpperCase(), cx, y + 54); ctx.fillText(txt.toUpperCase(), cx, y + 54);
    if (S.ph === 'ready') pcrStartText(S, H - 170);   // (not begun yet: CLICK TO START, no key cap)
    else if (!S.seen && typeof coldPrompt === 'function') { try { coldPrompt(coldTouch() ? 'press' : 'keys', { x: cx, y: H - 170 }, { t: uiNow() / 1000, keys: [id === 'cone' ? 'KeyE' : 'Space'] }); } catch (e) {} } }
  if (pcbNextWait(S)) menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.go);   // (the 3-cone / gauntlet: the shot holds until NEXT)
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
  ['WALK IT OFF', 'GET CHECKED', 'HIDE IT'].forEach((t, i) => { const ok = i === 1 || can; menuBtn(PCR_INJ_B(i), t, !ok ? IN_GAME_PAPER.off : i === 1 ? IN_GAME_PAPER.go : i === 2 ? IN_GAME_PAPER.red : RES.bright, 20, null, ok); });
  if (!can) { ctx.fillStyle = RES.dim; uiText('Too hurt to stay in', W / 2, 520, 400, 20, 15, 1); }
}
function pcrInjClick(pt) {
  pcrFirst('injCall');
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
  pcrFirst('rehab');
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
  if (E.fin) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiText(E.q >= 0.6 ? 'GOOD REP' : 'EASY DOES IT', W / 2, 150, 500, 34, 28, 1); menuBtn(MENU_NEXT, 'NEXT', IN_GAME_PAPER.go); }
  else { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText((E.ph === 'jog' ? 'Tap on every step' : 'Hold, let go at the mark').toUpperCase(), W / 2, 150, 600, 30, 24, 1);
    if (E.ph === 'ready') pcrStartText(E, 230);
    else if (!E.seen && typeof coldPrompt === 'function') { try { coldPrompt(coldTouch() ? 'press' : 'keys', { x: W / 2, y: 230 }, { t: now / 1000, keys: ['Space'], hold: E.ph !== 'jog' }); } catch (e) {} } }
}
// --- player career: rival, retirement and the account's CAREER HALL OF FAME
function pcrRivalPick(team, pos) {   // one defender on a division rival: QB = their best defender, WR = their best corner
  const conf = NFL[team] && NFL[team].conf, ks = Object.keys(ROSTER).filter(k => NFL[k] && k !== team && NFL[k].conf === conf), g = PCR.pos[pos].rivalG;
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
  pcrFirst('retire');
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
  menuBtn(MENU_NEXT, 'THE HALL', IN_GAME_PAPER.go);
}

// --- player career: tours (once an account: pocketPasser.pcrTours)
function pcrTourAuto() {
  const id = results.screen === 'pcrnew' ? (pcrNewPg(2) ? 'pcrBuild' : 'pcrNew') : results.screen === 'pcrupg' ? (PCRU.tab === 3 ? 'pcrPerks' : 'pcrUpg') : ['pcrHomeA', 'pcrHomeB', 'pcrHome'][pcrHomeStage()]; let T = {};
  try { T = JSON.parse(localStorage.getItem(PCR.tourKey) || '{}') || {}; } catch (e) {}
  if (T[id]) return false;
  tourStart(id); if (!tour || tour.id !== id) return false;   // (only a tour that really started counts as seen: tourStart refuses while another is up)
  T[id] = 1; try { localStorage.setItem(PCR.tourKey, JSON.stringify(T)); } catch (e) {}
  return true;
}

const pcrBonus = pay => Math.max(1, Math.min(PCR.off.bonusMax, Math.round(pay * PCR.off.bonusK)));   // (a signing bonus in credits, by his fair pay a game)
function pcrCut(me) {   // (a new season: buried on the chart with a low rating = released, then tryouts)
  const R = (ROSTER[season.team] || []).filter(q => q.group === me.group), at = R.indexOf(me), n = STARTERS[me.group] || 1;
  if (at < n + PCR.off.cutRank || me.stars > PCR.off.cutStars) return false;
  (pcr.news || (pcr.news = [])).push('THE TEAM RELEASED YOU'); (pcr.exT || (pcr.exT = [])).push(season.team); pcr.relBy = season.team; pcrFaOffers(true); return true;
}

// --- player career: first-time notes (once an account: pocketPasser.pcrFirst)
// PCR_FIRST: id -> [words, more], fired by pcrFirst(id) from its hook (grep pcrFirst('id')); a fired note waits in PCR_FIRSTQ for the next quiet menu
// (tourWatch), where it opens as a one-step page tour: the sticky note with MORE behind it. PCR_FIRST_POS[pos] = a position's own notes, same format.
const PCR_FIRST = {
  equip: ['The equipment room is open', 'Credits you earn buy gear, looks and boosts here. Tap an object to see it.'],
  combine: ['Play it or sim it', 'Each event is yours to play. SIM gives a fair score. Good numbers raise your draft stock.'],
  press: ['Answers move your stock', 'Every answer moves your draft stock or the coaches\' trust. The arrows show which way.'],
  draft: ['Watch for your name', 'Teams pick in order. Your stock decides how soon one calls you.'],
  drill: ['Team work. Earn a medal.', 'You play a short drill of your position with the team. Bronze, silver or gold comes from how you do. Better medals give more XP, move you up the depth chart and raise coach trust. SIM takes a bronze without playing.'],
  reps: ['You and a partner', 'A few balls with your QB or your top receiver. Good reps build trust between you two, so he looks your way more on game day. It also gives a little XP.'],
  film: ["Study next week's team", "Film shows a few of next week's looks. Call each one right and on game day a pencil tip over their formation tells you what is coming. More right answers = more tips."],
  rest: ['Rest heals you faster', 'Skip the work for a week. You get back condition, so you run faster late in games, and an injury heals sooner. You give up the XP and medal that week.'],
  upgrade: ['XP makes you better', 'Every full XP bar banks one upgrade. Spend it on any attribute up to your ceiling.'],
  perk: ['Perks change how you play', 'Only slotted perks work in games. More stars open more slots.'],
  xf: ['Your star power, earned', 'Your STAR FACTOR lights up when you get hot in a game.'],
  buy: ['Credits buy looks and moves', 'Gear, celebrations and big buys. Credits never buy attributes.'],
  battle: ['Win it to start', 'You and the man beside you on the depth chart go head to head. The winner starts.'],
  bench: ['Earn the job back', 'Practice well and play well when you get in. Trust brings you back.'],
  start: ['You\'re the starter now', 'Every snap is yours. Keep the grade up to keep the job.'],
  tier: ['Trust unlocks more control', 'Each coach trust milestone hands you a new tool, like hot routes or timeouts.'],
  ptLv: ['He\'s looking for you now', 'Trust between you grew a level. The ball finds you more often.'],
  deal: ['Ask for what you\'re worth', 'Your leverage sets what they will pay. Push too hard and talks can stall.'],
  req: ['Leverage gets requests granted', 'The more you have done, the more the front office listens.'],
  threat: ['Push harder, risk more', 'Each step up the ladder puts more pressure on them and on your trust.'],
  trade: ['New team, same you', 'Your attributes, perks and gear come with you.'],
  injCall: ['Play hurt or sit?', 'Playing hurt risks a worse injury. Sitting heals but costs snaps.'],
  rehab: ['Rehab brings you back', 'A good rehab rep fills the meter faster. SIM rolls it for you.'],
  off: ['Camp picks next year\'s growth', 'Your offseason picks decide where you grow most next season.'],
  award: ['That goes on your shelf', 'Awards raise your leverage and count toward the Hall.'],
  retire: ['Your career, in the Hall', 'A big enough legacy puts you in the account\'s Hall of Fame.']
};
const PCR_FIRST_POS = {
  QB: { aud: ['New look? Call an audible.', 'An audible swaps the whole play before the snap. Trust decides how many you get.'] },
  WR: {},
  RB: { rbShare: ['You share the carries', 'The coach splits the drives. More trust, more of them are yours.'],
    rbCover: ['Loose ball? Time G', 'A fumble near you opens a meter. G with the needle in the green gets you to the ball first.'] },
  DB: { dbShadow: ['You follow their best now', 'Coach trusts you on their top receiver. Wherever he lines up, you go.'],
    dbPick: ['That one is yours', 'Picks swing games. Each one moves your grade and coach trust.'],
    dbHint: ['Film pays off on Sunday', 'You studied this team. A pencil RUN? or PASS? shows over their formation.'] }
};
const PCR_FIRSTQ = [];
function pcrSeen(id) {   // true the first time on the account (and marks it)
  let S = {}; try { S = JSON.parse(localStorage.getItem(PCR.firstKey) || '{}') || {}; } catch (e) {}
  if (S[id]) return false; S[id] = 1; try { localStorage.setItem(PCR.firstKey, JSON.stringify(S)); } catch (e) {}
  return true;
}
function pcrFirst(id) {   // the first time this happens on the account: its note waits for the next quiet menu
  const P = PCR_FIRST[id] || (pcr && PCR_FIRST_POS[pcr.pos] && PCR_FIRST_POS[pcr.pos][id]); if (!P || !pcrSeen(id)) return;
  PCR_FIRSTQ.push(P);
}
function pcrFirstShow() {   // (tourWatch, a quiet menu) the next waiting note as a one-step tour
  if (!PCR_FIRSTQ.length || pageTurning() || pcrPop) return false;
  if (tour) return false;   // (tourStart refuses while a tour is up: the note waits in the queue)
  const P = PCR_FIRSTQ[0];
  TOUR_STEPS.pcrFirst = [{ scr: results.screen, text: P[0], more: P[1] }];
  tourStart('pcrFirst', true); if (tour && tour.id === 'pcrFirst') PCR_FIRSTQ.shift(); return !!tour;
}

// --- player career: GEAR (your own gloves, tape, sleeves, tattoos, cleats, towel, visor, eye black; saved on your face, worn on the field)
// the man the gear goes on: NEW PLAYER's form face (before you exist on a roster), else your roster entry
const pcrFaceLook = f => ({ skin: faceSkin(f), hair: FACE_HAIRS[f.hc], beard: faceHasBeard(f) });
function pcrGearMan() {   // (the man the figure draws: on NEW PLAYER he is built from the form as it stands, face and body)
  const F = pcrForm; if (!F) return pcrMe();
  const B = pcrBodyAvg(F);
  return { face: F.face, look: pcrFaceLook(F.face), name: `${F.first} ${F.last}`, group: pcrG(F), num: F.num, ht: Math.round(B.ht) + pcrBodyOff(F, 'ht'), wt: Math.round(B.wt) + pcrBodyOff(F, 'wt') };
}
// the player figure (NEW PLAYER, the PLAYER screen): the in-game body in his team's home kit with every picked item on, large; baked once per gear / kit / dark mode (a still menu paints nothing)
const PCR_FIG = { c: null, cz: null, ease: null, easeMs: 90, zkey: '', key: '', gy: 0, gz: 0, box: { x: 70, y: 110, w: 300, h: 480 }, k: 3.35, oy: 448, front: false, btn: { x: 150, y: 548, w: 140, h: 44 }, pose: 'frontRest', at: 1 };   // (front = the PLAYER screen's FRONT VIEW toggle (btn): him facing the camera, a celebration's rest pose (pose at its first instant))   // (k = the figure's scale: about 122 x 52 px at 1; oy = where his own origin goes)
function pcrGearFig(m, kt, gv) {   // (gv = the gear to show: the GEAR rows' preview)
  const g = gv != null ? gv : gearFill(m, m.group), F = PCR_FIG, B = F.box, y = gv != null ? F.gy | 0 : gearY(m), z = gv != null ? F.gz | 0 : gearZ(m, m.group), front = !!results && ((F.front && results.screen === 'pcrupg') || results.screen === 'pcrnew'), key = g + '|' + y + '|' + z + '|' + kt + '|' + darkOn() + '|' + front + '|' + RK + '|' + JSON.stringify(m.look) + '|' + m.ht + '|' + m.wt + '|' + m.num + '|' + PADS.ver;
  if (F.key !== key) { F.key = key; F.zkey = ''; ctx.save(); try { const R = Math.max(2, RK); ctx.setTransform(R, 0, 0, R, 0, 0); if (F.c) freeCanvas(F.c); F.c = ctxBake(B.x, B.y, B.w, B.h, () => pcrFigPaint(m, kt, g, y, front, z, null)); } finally { ctx.restore(); } fpsQuiet(); }   // (baked at 2x or the canvas scale, whichever is sharper: re-baked when the canvas scale changes)
  // the close-up of the shelf's body part: eased from where it was (the full bake scaled), then its own sharp bake (a still menu paints nothing)
  const on = gv != null && PCRU.tab === 1 && results && results.screen === 'pcrupg', zs = on ? pcrGearZoomNow(front) : null;
  if (results && results.screen === 'pcrnew') { pcrFigEase(m); return; }
  if (!zs || (zs.z === 1 && !PCRU.zp)) { ctx.drawImage(F.c, B.x, B.y, B.w, B.h); return; }
  if (zs.e < 1) { menuMoving = true; ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip(); ctx.translate(B.x + B.w / 2, B.y + B.h / 2); ctx.scale(zs.z, zs.z); ctx.translate(-zs.X, -zs.Y); ctx.drawImage(F.c, B.x, B.y, B.w, B.h); ctx.restore(); return; }
  const zk = F.key + '|' + PCRU.zp;
  if (F.zkey !== zk) { F.zkey = zk; ctx.save(); try { const R = Math.max(2, RK); ctx.setTransform(R, 0, 0, R, 0, 0); if (F.cz) freeCanvas(F.cz); F.cz = ctxBake(B.x, B.y, B.w, B.h, () => pcrFigPaint(m, kt, g, y, front, z, zs)); } finally { ctx.restore(); } fpsQuiet(); }
  ctx.drawImage(F.cz, B.x, B.y, B.w, B.h);
}
function pcrFigEase(m) {   // NEW PLAYER: a new height or weight grows the figure into its size (the bake is already that size: drawn scaled from the old one, about his feet)
  const F = PCR_FIG, B = F.box, tw = figBuild(m), th = figHt(m), now = uiNow(), E = F.ease || (F.ease = { w: tw, h: th, t: now });
  const u = 1 - Math.exp(-Math.min(100, now - E.t) / F.easeMs); E.t = now; E.w += (tw - E.w) * u; E.h += (th - E.h) * u;
  if (Math.abs(tw - E.w) + Math.abs(th - E.h) < 0.004) { E.w = tw; E.h = th; } else menuMoving = true;
  const x = B.x + B.w / 2, y = F.oy + FOOT * F.k;
  ctx.save(); ctx.translate(x, y); ctx.scale(E.w / tw, E.h / th); ctx.translate(-x, -y); ctx.drawImage(F.c, B.x, B.y, B.w, B.h); ctx.restore();
}
// the figure's close-ups: a body part's spot (sprite units at the figure's scale 1, side view; front-on x = 0) and zoom
const PCR_FIG_ZOOM = { head: [2, -60, 1.2], arms: [3, -40, 1.35], waist: [0, -22, 1.4], feet: [1, 12, 1.6], ms: 350 };
function pcrGearZoomAt(part, front) {   // { X, Y (screen spot that goes to the box's middle), z }
  const F = PCR_FIG, B = F.box, Z = part && PCR_FIG_ZOOM[part];
  if (!Z) return { X: B.x + B.w / 2, Y: B.y + B.h / 2, z: 1 };
  return { X: B.x + B.w / 2 + (front ? 0 : Z[0]) * F.k, Y: F.oy + Z[1] * F.k, z: Z[2] };
}
function pcrGearZoomNow(front) {
  const to = pcrGearZoomAt(PCRU.zp, front), fr = PCRU.zf || to, e = smooth01((uiNow() - (PCRU.zt0 || 0)) / PCR_FIG_ZOOM.ms);
  return { X: fr.X + (to.X - fr.X) * e, Y: fr.Y + (to.Y - fr.Y) * e, z: fr.z + (to.z - fr.z) * e, e };
}
function pcrPoseOn(p, id) {   // (a figure bake) p held in a front-on pose move: the caller sets clock past its lead-in before drawPlayer
  clock = 0; const c = celebMake(id, p, [], { t0: 0, keep: true, env: { away: 1, goalX: 1.5 * YD, postX: 2.2 * YD, mid: 0, yLo: -1e9, yHi: 1e9 } });
  if (c) { c.cast.forEach((q, k2) => { q.cel = c.cels[k2]; }); celebPlace(c, 0); p.x = 0; p.y = 0; }
}
function pcrFigPaint(m, kt, g, y, front, z, zs) {
  const keep = Object.assign({}, TEAMS.off), F = PCR_FIG, B = F.box, c0 = clock, m0 = MIRROR, n0 = DP_NUM_RES;
  Object.assign(TEAMS.off, makeKit(kt, 'home'));
  MIRROR = 1; DP_NUM_RES = Math.ceil(DP_NUM_RES * F.k);   // (no field mirror on a menu: the jersey number reads the right way round; the number cached at the size he is drawn)
  try {
    const p = makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: fieldLook(m), ht: m.ht, wt: m.wt, gear: g, gearY: y | 0, gearZ: z | 0, pride: pcrPride(m) });
    p.faceShow = p.face;
    if (front) pcrPoseOn(p, F.pose);   // facing the camera: a front-on pose (the same body the celebrations draw), his own scratch body
    if (front) clock = F.at;   // (the pose held, past its lead-in)
    ctx.save(); if (zs) { ctx.translate(B.x + B.w / 2, B.y + B.h / 2); ctx.scale(zs.z, zs.z); ctx.translate(-zs.X, -zs.Y); } ctx.translate(B.x + B.w / 2, F.oy); ctx.scale(F.k, F.k); drawPlayer(p); ctx.restore();
  } finally { clock = c0; Object.assign(TEAMS.off, keep); MIRROR = m0; DP_NUM_RES = n0; }
}

// --- player career: PLAYER screen (pcrupg): ATTRIBUTES (XP) / GEAR (credits) / ANIMATIONS (credits) / PERKS (XP) / CONTRACT, the player's figure on the left, both wallets top right
// two wallets, never mixed: XP = franchise's own (upgGain / upgradeAttr / upgCost), credits = pcr.coins. Owned: pcr.own { gear: ['key:opt'], celeb: [id], iconic: [id] };
// option 0 of a gear row and PCR.shop.starter are free; an item a Career sticker gives (11's ACH_DEFS reward) is owned on every Career of the account once earned, and never sold
const PCRU_TABS = ['ATTRIBUTES', 'GEAR', 'ANIMATIONS', 'PERKS', 'CONTRACT'];
// the ANIMATIONS tab's shelves, in tab order: id = a PCR.shop.celeb key ('ico' = PCR.shop.iconic), ev = the celebration events of his own play that pick from this shelf's
// equipped moves, join = the shelves (by id) whose events these moves also join (all of them weighing PCR.shop.joinW), side = the only side of the ball that sees it (PCR.pos[].side)
const PCR_SHELVES = [
  { id: 'take', name: 'TAKEAWAY', side: 'def', ev: ['pick', 'fumRec', 'fumForce'] },
  { id: 'stop', name: 'STOP', side: 'def', ev: ['pbu', 'hit', 'sack', 'stop', 'tfl', 'block'] },
  { id: 'td', name: 'TOUCHDOWN', ev: ['td', 'two', 'tdPass'], src: ['td', 'tdp', 'dunk'] },   // (src = the PCR.shop rows this shelf lists; tdp = a QB's, played as his receiver celebrates the score he threw; a dunk needs the goal post close by)
  { id: 'first', name: 'FIRST DOWN', side: 'off', ev: ['first'] },
  { id: 'big', name: 'BIG PLAY', side: 'off', ev: ['long', 'catch', 'miss', 'stiff'] },
  { id: 'dance', name: 'DANCES', join: ['td'] },
  { id: 'grp', name: 'GROUP', join: ['td', 'take', 'stop'], src: ['hs', 'grp'] },   // (handshakes are in here too)
  { id: 'crowd', name: 'CROWD', join: ['td', 'take', 'stop'] },
  { id: 'taunt', name: 'TAUNTS', join: ['td', 'first', 'big', 'take', 'stop'] },   // (rows by position; each still needs what it needs (a foe, a man down) and plays only while TAUNTS is on in settings: pcrTauntsOff)
  { id: 'ico', name: 'ICONIC' },
];
const PCR_SHV = {};   // (the shelves one side of the ball sees: built once a side)
function pcrShelves() { const P = pcr && PCR.pos[pcr.pos], sd = (P && P.side) || 'off', k = sd + ':' + (pcr ? pcr.pos : ''); return PCR_SHV[k] || (PCR_SHV[k] = PCR_SHELVES.filter(S => (!S.side || S.side === sd) && (!S.pos || S.pos === (pcr && pcr.pos)))); }
const pcrPosOK = (r, pos) => !r[2] || ('|' + r[2] + '|').indexOf('|' + pos + '|') >= 0;   // (a shop row's 3rd item: the positions that see it, 'WR|TE')
const pcrTauntsOff = () => !(CELEB.tauntSet[SETTINGS.taunts] ?? 1);   // (TAUNTS OFF in settings: the TAUNTS shelf is greyed)
function pcrShelfOf(ev) { const L = pcrShelves(); for (let i = 0; i < L.length; i++) if (L[i].ev && L[i].ev.indexOf(ev) >= 0) return L[i]; return null; }
const PCRU = { tab: 0, shelf: 0, page: 0, sel: null, cv: null, bg: null, gv: null, gcat: 0, rw: null,
  tabs: pcrRects(i => ({ x: 410 + i * 166, y: 106, w: 154, h: 44 })), q: { x: 940, y: 22, w: 48, h: 42 },   // (tabs: a tab's base flares 8 px each side, so the first and last stay on the panel)
  xpBadge: { x: 1150, y: 62, w: 90, h: 22 }, xfBox: { x: 410, y: 480, w: 830, h: 120 },
  plus: pcrRects(j => { const R = PCR_CARD_ROWS.upg; if (TOUCH) return { x: R.tx[j % 2], y: 150 + 196 + j * R.gap + 15 - R.th / 2, w: R.tw, h: R.th };   // (TOUCH: finger-tall, zigzag so neighbours never stack)
    return { x: 400 + 850 - R.cut + 200 + 14, y: 150 + 196 + j * R.gap + (R.bar - R.plusH) / 2, w: R.plusW, h: R.plusH }; }),   // (beside pcrCard's big rows)
  gl: pcrRects(i => TOUCH ? { x: 648, y: 230 + i * 74, w: 68, h: 68 } : { x: 660, y: 222 + i * 62, w: 46, h: 46 }), gr: pcrRects(i => TOUCH ? { x: 858, y: 230 + i * 74, w: 68, h: 68 } : { x: 868, y: 222 + i * 62, w: 46, h: 46 }), gb: pcrRects(i => TOUCH ? { x: 934, y: 230 + i * 74, w: 210, h: 68 } : { x: 934, y: 222 + i * 62, w: 210, h: 46 }),   // (GEAR: one category's rows)
  sh: pcrRects(i => ({ x: 410 + i * 142, y: TOUCH ? 154 : 160, w: 132, h: TOUCH ? 66 : 46 })), gp: pcrRects(i => TOUCH ? { x: 1110 + i * 70, y: 154, w: 66, h: 66 } : { x: 1134 + i * 58, y: 160, w: 48, h: 46 }),   // (GEAR's category tabs, its page arrows for a long shelf)
  st: i => pcrLay().st[i - PCRU.sto] || null, sa: i => pcrLay().sa[i], pg: i => pcrLay().pg[i],   // (ANIMATIONS / the shop: the shown shelf tabs (sto = the first shown), their scroll arrows, the page arrows)
  card: i => pcrLay().card[i], cb: i => pcrLay().cb[i], pv: i => pcrLay().pv[i],   // (pv = the card's preview button above its strip)
  xf: pcrRects(i => ({ x: 410 + i * 280, y: 480, w: 270, h: 120 })), xfb: pcrRects(i => { const b = PCRU.xf(i); return { x: b.x + b.w - 140, y: b.y + b.h - 50, w: 130, h: 40 }; }),
  get perPage() { const L = pcrLay(); return L.cols * L.rows; }, sto: 0, fr: false, figH: 230, cardN: 2, cardK: 1.25, bakeMs: 5 };   // (fr = the franchise shop is showing the page)
// the ANIMATIONS page inside its pane (cv: the PLAYER screen's, fr: the franchise shop's bigger box): one row of tall shelf tabs between their scroll arrows,
// the cards under them (rows x cols), the page arrows on the pane's sides, halfway down the cards
const PCRU_PANE = { cv: { x: 400, y: 150, w: 850, h: 462, cols: 4 }, fr: { x: 40, y: 150, w: 1200, h: 462, cols: 6 }, tabW: 118, tabWT: 160 };
const PCRU_LAY = {};
function pcrLay() {
  const key = PCRU.fr ? 'fr' : 'cv'; if (PCRU_LAY[key]) return PCRU_LAY[key];
  const P = PCRU_PANE[key], m = 6, aw = TOUCH ? 60 : 36, x0 = P.x + m + aw + 8, cw = P.w - 2 * (m + aw + 8), g = TOUCH ? 8 : 6, th = TOUCH ? 138 : 72, ty = P.y + 6;
  const nv = Math.floor((cw + g) / ((TOUCH ? PCRU_PANE.tabWT : PCRU_PANE.tabW) + g)), tw = Math.floor((cw - (nv - 1) * g) / nv);
  const rows = TOUCH ? 1 : 2, cy = ty + th + 8, ch = Math.floor((P.y + P.h - 6 - cy - (rows - 1) * 8) / rows), cg = 10, cwd = Math.floor((cw - (P.cols - 1) * cg) / P.cols), ah = TOUCH ? 120 : 72, am = rows > 1 ? cy + ch + 4 : cy + ch / 2;
  const L = { cols: P.cols, rows, nv, st: [], sa: [], pg: [], card: [], cb: [], pv: [] };
  for (let s = 0; s < nv; s++) L.st.push({ x: x0 + s * (tw + g), y: ty, w: tw, h: th });
  for (let i = 0; i < 2; i++) { const x = i ? P.x + P.w - m - aw : P.x + m; L.sa.push({ x, y: ty, w: aw, h: th }); L.pg.push({ x, y: Math.round(am - ah / 2), w: aw, h: ah }); }
  for (let j = 0; j < P.cols * rows; j++) { const b = { x: x0 + (j % P.cols) * (cwd + cg), y: cy + Math.floor(j / P.cols) * (ch + 8), w: cwd, h: ch }, bh = TOUCH ? 66 : 42;
    L.card.push(b); L.cb.push({ x: b.x + 10, y: b.y + b.h - bh - 8, w: b.w - 20, h: bh }); L.pv.push({ x: b.x, y: b.y, w: b.w, h: b.h - (TOUCH ? 78 : 54) }); }
  return (PCRU_LAY[key] = L);
}   // (cardN = still frames baked for a card's preview (its first and last: the move itself plays live, pcrCvDraw), at the bake scale cardK; bakeMs = a paint's slice of those bakes)
const PCR_ICO_ID = { juke: 'icoJuke', spin: 'icoSpin', truck: 'icoTruck', stiff: 'icoStiff' }, PCR_ICO_NAME = { icoJuke: 'ICONIC JUKE', icoSpin: 'ICONIC SPIN', icoTruck: 'ICONIC TRUCK', icoStiff: 'ICONIC STIFF ARM',
  sgDead: 'DEAD LEG', sgLeap: 'GOAL-LINE LEAP', sgAnkle: 'ANKLE BREAKER', sgToe: 'BACK-CORNER TOE TAP', sgFinger: 'FINGERTIP DIVE', sgToeDrag: 'TOE-DRAG PICK', sgPeanut: 'PEANUT PUNCH' };
// signature moves: a look swapped in only after the game has already picked that kind of catch, dive or juke for him (from = the looks it replaces, kind = the dive's kind,
// ez = in the end zone, goal = a run dive inside PCR.sig.goalYd of the goal line, jump = in the air); it never changes what he tries. sgWings = wings on his own cleared hurdle
const PCR_SIG = {
  sgHelmet: { fam: 'catch', from: ['jumpOne', 'oneHigh', 'sideOneLeap', 'oneLayout', 'oneFull'], to: 'helmetPin', jump: true },
  sgMoss: { fam: 'catch', from: ['mossOver', 'mossKnee', 'mossBack', 'riseWin', 'tangledW', 'rippedDown', 'mossFront'], to: 'mossOverTop' },
  sgToe: { fam: 'catch', from: ['mossToe', 'oneSideline', 'sideOneLeap'], to: 'backCorner', ez: true },
  sgPylon: { fam: 'dive', kind: 'pylon', to: 'longPylon' },
  sgFinger: { fam: 'dive', kind: 'over', from: ['basket', 'lookBack', 'lateHands', 'frontOver', 'shoelace'], to: 'fingertip' },
  sgLeap: { fam: 'dive', kind: 'run', to: 'goalLeap', goal: true },
  sgDead: { fam: 'juke', from: ['plantCut', 'shoulderDip', 'stutter', 'hesi', 'headFake'], to: 'deadLeg' },
  sgToeDrag: { fam: 'pick', from: ['highPoint', 'undercut', 'scoop', 'overShoulder', 'pickOneHand', 'pickTipped'], to: 'pickToeTap', side: true },   // (a defensive back's: the toe-drag pick at the sideline)
  sgPeanut: { fam: 'punch', kind: 'tk', to: 'uppercut' },   // (the peanut punch: the fist up through his tucked arm)
  sgAnkle: { fam: 'juke', from: ['jumpCut', 'slideStep', 'skipCut', 'doubleJuke'], to: 'crossover' },
};
function pcrSigLook(p, fam, look, kind) {   // (catchAnim / diveLookPick / moveLookPick, after their pick) his owned, equipped signature's look, else the pick
  if (!pcr || !look || !pcrMineP(p)) return look;
  for (const id in PCR_SIG) { const S = PCR_SIG[id]; if (S.fam !== fam || !pcrIcoOn(id)) continue;
    if ((S.kind && S.kind !== kind) || (S.from && S.from.indexOf(look) < 0) || (S.ez && p.x < FIELD) || (S.goal && FIELD - p.x > PCR.sig.goalYd * YL) || (S.jump && p.action !== 'jump')) continue;
    if (S.side && Math.min(p.y - Y_MIN, Y_MAX - p.y) > PCR.sig.sideYd * YD) continue;   // (side = at the sideline)
    const T = fam === 'catch' || fam === 'pick' ? CATCH_ST : fam === 'dive' ? DIVE_ST : fam === 'punch' ? PUNCH_LOOKS : MV_LOOKS; if (!T[S.to]) continue;
    if (S.to === 'longPylon' && look !== 'longPylon') popup(p, CATCH_TEXT.longPylon, '#ffd23f', undefined, true);
    return S.to; }
  return look;
}
const pcrSigWings = c => !!pcr && pcrMineP(c) && pcrIcoOn('sgWings');   // (hurdleWings: wings on his own cleared hurdle)
const PCR_SIG_ACH = { oneH: 'carSgHelmet', jump: 'carSgMoss', pylon: 'carSgPylon', hurdle: 'carSgWings' };
function pcrSigNote(k, p) {   // a moment the rare signatures count (one-handed catch, jump ball won, pylon touchdown, defender hurdled)
  if (!pcr || (p && !pcrMineP(p))) return; const C = pcr.sgN || (pcr.sgN = {}); C[k] = (C[k] || 0) + 1; pcrAchT(PCR_SIG_ACH[k], C[k], PCR.sig[k]);
}

// sounds: a press that knows what it did names its cue (never on top of a material's own sound); the rest = the menu channel
const PCR_SND_CUT = { eraser: { ms: 260, fade: 120 }, marker: { ms: 260, fade: 120 }, tear: { ms: 260, fade: 120 } };   // long recordings a Career cue can reach: one short stretch, not the whole file
function pcrSnd(k) { if (BTN_SND_DEF[k]) { btnSndAs(k); if (btnSndQ && btnSndQ.def) btnSndQ.wait = 0; } else btnSndCue(k, PCR_SND_CUT[k]); }   // (a named cue needs no wait for a card to paint: it plays on the next frame, not BTN_SND.wait / a finger's 200 ms later)
function pcrPopSnd(n0, c0) { pcrSnd(pcrWk().slots.length > n0 ? 'pencil' : pcr.coins < c0 ? 'coin' : pcrPop ? 'folder' : 'eraser'); }   // (the home popup's buttons: a slot filled, credits spent, another card, or it closed)

// owning things
const pcrPlain = f => { if (f) { f.gear = 0; f.eb = 0; f.gx = 0; f.gy = 0; f.gz = 0; } return f; };   // (a new player: every gear row at its plain option)
const pcrGearKeep = (f, old) => { if (f && old) { f.gear = old.gear | 0; f.eb = old.eb | 0; f.gx = old.gx | 0; f.gy = old.gy | 0; f.gz = old.gz | 0; } return f; };   // (a new face keeps the gear he picked)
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
const pcrSrc = g => { const S = PCR_SHELVES.find(x => x.id === g); return ((S && S.src) || [g]).filter(k => k !== 'tdp' || !pcr || pcr.pos === 'QB'); };   // (the PCR.shop keys a shelf lists)
const pcrStartOf = g => [].concat(...pcrSrc(g).map(k => PCR.shop.starter[k] || []));
const pcrInRow = (id, k) => (PCR.shop.starter[k] || []).indexOf(id) >= 0 || (PCR.shop.buy[k] || []).some(r => r[0] === id) || (PCR.shop.celeb[k] || []).some(r => r[0] === id);
const pcrTdOk = (id, ev) => ev === 'tdPass' ? pcrInRow(id, 'tdp') : !pcrInRow(id, 'tdp') || pcrInRow(id, 'td') || pcrInRow(id, 'dunk');   // (TOUCHDOWN holds both his scores and, a QB's, the ones he threw: each plays on its own kind)
function pcrCelEq(g) { pcrOwn(); const C = pcr.cel || (pcr.cel = { sv: 4 }); pcrCelFix(C); return C[g] || (C[g] = pcrStartOf(g)); }   // (equipped celebrations of a shelf)
function pcrShelfMerge(Q, start) {   // equipped lists under a shelf id that is now part of another (PCR_SHELVES' src) move onto it, still equipped
  for (const S of PCR_SHELVES) if (S.src && S.src.some(k => k !== S.id && Q[k])) {
    const A = [];
    for (const k of S.src) for (const id of Q[k] || (start && (k !== 'tdp' || pcr.pos === 'QB') ? PCR.shop.starter[k] || [] : [])) if (A.indexOf(id) < 0) A.push(id);
    for (const k of S.src) delete Q[k];
    Q[S.id] = A;
  }
}
function pcrCelFix(C) {   // equipped lists saved before PCR_SHELVES (no sv): each id goes to the shelf that lists it (TEAMMATES = 'team' split into HANDSHAKES / GROUP), still equipped
  if (C.sv === 4) return; const old = C.sv !== 3; C.sv = 4;   // (under 3: taunts moved to their own TAUNTS shelf, four handshakes to TD PASS: an equipped one follows its row. 4: merged shelves)
  if (!old) return pcrShelfMerge(C, true);
  const S = PCR.shop.starter, L = PCR.shop.celeb;
  const homeOf = (id, g) => { if (S[g] && S[g].indexOf(id) >= 0) return g; for (const k in L) for (const r of L[k]) if (r[0] === id) return k; for (const k in S) if (S[k].indexOf(id) >= 0) return k; const m = CELEB_MOVES[id]; return g !== 'team' ? g : m && celebCastN(m).pop() > 2 ? 'grp' : 'hs'; };
  for (const g of Object.keys(C)) { const A = C[g]; if (!Array.isArray(A)) continue;
    for (let i = A.length - 1; i >= 0; i--) { const id = A[i], h = homeOf(id, g); if (h === g) continue;
      A.splice(i, 1); const B = C[h] || (C[h] = g === 'team' ? [] : (S[h] || []).slice()); if (B.indexOf(id) < 0) B.unshift(id); } }
  delete C.team;
  pcrShelfMerge(C, true);
}
function pcrIcoList() { pcrOwn(); return pcr.ico || (pcr.ico = []); }
const pcrIcoOn = id => !!pcr && pcrIcoList().indexOf(id) >= 0 && pcrOwns('iconic', id);
const pcrIcoOK = (c, kind) => !pcrMineP(c) || pcrIcoOn(PCR_ICO_ID[kind]);   // (missReel: an iconic move plays for him only once owned and equipped)
const pcrIcoK = (c, kind) => pcrMineP(c) && pcrIcoOn(PCR_ICO_ID[kind]) ? PCR.shop.icoK : 1;   // (missReel: a bought, equipped iconic move comes icoK x as often)
const PCR_ICO_PIC = { icoJuke: 'ankle', icoSpin: 'tornado', icoTruck: 'impact', icoStiff: 'steam', sgDead: 'bolt', sgLeap: 'up', sgAnkle: 'ankle', sgToe: 'check', sgFinger: 'finger', sgHelmet: 'helmet', sgMoss: 'hands', sgPylon: 'flag', sgWings: 'wings', sgToeDrag: 'check', sgPeanut: 'impact' };   // (the shop card's picture of a broken-tackle reel: its ICONIC popup's doodle)
function pcrCelebPool(ev) {   // (celebPick, his own celebrations only: the shelf's equipped moves; null = the event's own pool)
  if (!pcr) return null;
  if (ev === 'tdPass' && pcrIcoOn('pcFollow')) return { pcFollow: 1 };
  const SH = pcrShelfOf(ev); if (!SH) return null; const g = SH.id;
  if (ev === 'td' && pcr.g && pcr.g.ice && pcrIcoOn('pcCold')) return { pcCold: 1 };   // (ICE WATER's iconic move on a late go-ahead score)
  if (ev === 'td' && pcr.g && pcr.g.lng && pcrIcoOn('pcLongGone')) return { pcLongGone: 1 };   // (LONG DIVISION's iconic move on a long score)
  const M = {}, L = pcrCelEq(g), J = pcrShelves();
  for (let j = 0; j < J.length; j++) if (J[j].join && J[j].join.indexOf(g) >= 0 && (ev !== 'tdPass' || J[j].id === 'taunt')) { const T = pcrCelEq(J[j].id); for (let i = 0; i < T.length; i++) if (CELEB_MOVES[T[i]]) M[T[i]] = PCR.shop.joinW / T.length; }   // (joined shelves: each move plays only when its needs pass, celebCan: teammates near, the post close by)
  if (ev === 'catch' && pcrIcoOn('pcPalm')) M.pcPalm = 2;
  if (ev === 'miss' && pcrIcoOn('pcNoNotes')) M.pcNoNotes = 2;
  if (ev === 'td' && pcrIcoOn('pcAllYou')) M.pcAllYou = PCR.shop.allYouW;
  for (let i = 0; i < L.length; i++) if (CELEB_MOVES[L[i]] && (g !== 'td' || pcrTdOk(L[i], ev))) M[L[i]] = 1;
  return M;
}
function pcrSoloPool(ev) {   // his equipped moves for this event that need nobody else (no cast, no reactors), or null
  const M = pcrCelebPool(ev); if (!M) return null;
  let out = null; for (const id in M) { const mv = CELEB_MOVES[id]; if (mv && celebCastN(mv).pop() <= 1 && !mv.needs) (out || (out = {}))[id] = M[id]; }
  return out;
}
function pcrCelebSide(ev, hero, q) {   // (celebAsk) a teammate's celebration: his own player gets the usual prompt for a solo one beside it; nothing plays unless he presses
  if (!pcrGameOn() || !hero || pcrMineP(hero) || pcrMain('THROW') || !pcrSoloPool(ev)) return;   // (a QB never acts out a receiver's catch or score: his own moments are the TD pass's)
  const me = pcrMineR(); if (!me || me === hero || me.team !== hero.team || me.slOut) return;
  if (celebSides.some(s => s.hero === me)) return;
  celebSides.push({ ev, hero: me, pri: q.pri, at: q.at, till: q.at + CELEB.keyWait, o: { pcrSolo: true, side: true }, side: true, key: true, own: null });
}
function pcrItemName(kind, id) {
  const a = pcrRwAch(kind, id); if (a && ACH_BY[a]) return ACH_BY[a].reward.name;
  if (PCR_ICO_NAME[id]) return PCR_ICO_NAME[id];
  return id.replace(/^(dn|fd|tn|hs|pc|df|rd|cm|ms)(?=[A-Z])/, '').replace(/([A-Z])/g, ' $1').trim().toUpperCase();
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
  pcr.g.ice = (mine || threw) && game.quarter >= 4 && game.secs <= PCR.ach.iceSecs && game.pts.you > game.pts.opp && game.pts.you - 6 <= game.pts.opp;
  if (pcr.g.ice) pcrAch('carIce');
  if (mine && (kickoffPlay || puntRet || puntRetPlay)) pcrAch('carKrTd');
  if (mine && pcr.g.cf === runPid) pcrAch('carCalled');
  if (mine && s && Math.min(s.y - Y_MIN, Y_MAX - s.y) < 2 * YD) pcrSigNote('pylon');   // (a touchdown at the pylon)
  if (mine || threw) pcrTdMarks(mine, !!(kickoffPlay || puntRet || puntRetPlay));
}
function pcrHandsNote(L, T, me) {   // (pcrTally, before the tally moves on: ALL HANDS)
  const c = playCatcher; if (!c) return;
  if (pcrMain('ROUTE') && (L.rc || 0) > (T.rc || 0) && c.src === me && c.oneHanded) { pcrCount('carHands', PCR.ach.hands); pcrSigNote('oneH'); }
  if (pcrMain('ROUTE') && (L.rc || 0) > (T.rc || 0) && c.src === me && c.catchFx && /^(moss|riseWin|tangledW|rippedDown)/.test(c.catchFx.style || '')) pcrSigNote('jump');   // (a jump ball won)
  if (pcrMain('THROW') && (L.pc || 0) > (T.pc || 0) && c.src !== me && c.x - los >= PCR.ach.deepYd * YL) pcrCount('carHands', PCR.ach.hands);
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
  if (game.quarter >= 4 && game.pts.you > game.pts.opp && game.pts.you - 6 <= game.pts.opp) { G.drv = 1; if (game.secs <= 0) G.zero = 1; }
  if ((game.wx || {}).ext === 'bliz') pcrAch('carSxSnow');
  if (G.frP === runPid || (pcrMain('THROW') && G.grScr)) pcrAchT('carPlFree', achCount('carPlFree'), C.plFree);
  if (G.grHot) pcrAchT('carPlHot', achCount('carPlHot'), C.plHot);
  if (pcr.draft && opp === pcr.draft.team && opp !== season.team) pcrAch('carSxSwap');
  if (opp && NFL[opp]) { const V = pcr.vs || (pcr.vs = []); if (V.indexOf(opp) < 0) V.push(opp); if (V.length >= pcrTeamsN()) pcrAch('carCarAll'); }
  G.own = clock;
}
const pcrTeamsN = () => Math.max(1, Object.keys(NFL).length - 1);
function pcrTouchNote(L) {   // (pcrTally) his touches this play: the first of his pro career, the one after a taunt
  const G = pcr.g, tch = (pcrMain('THROW') ? (L.pa || 0) : (L.rc || 0)) + (L.ca || 0), td = (L.pt || 0) + (L.rt || 0) + (L.ct || 0), n = tch - (G.tc || 0), sc = td > (G.tdc || 0);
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
function pcrCelBuy() { const o = [], J = pcrShelves(); for (const S of J) if (S.id !== 'ico') for (const r of pcrShelf(S.id)) if (r[1] && o.indexOf(r[0]) < 0) o.push(r[0]); return o; }   // (every celebration the shop sells his position)
function pcrStickGame(G, blue, red, isPo) {   // (pcrGameDone / poGameDone) the game's stickers from his own line
  const me = pcrMe(), C = ACH.car; if (!me) return;
  achDiffYear(); pcrStickStars(me);
  const L = G && !G.out ? pcrLineNow(me) : null, win = blue > red, qbL = pcrMain('THROW'), main = pcrPos().stat; if (!L) return;
  if (isPo) pcrAch('carSsnPlayoff', win ? 2 : 1);
  const td = qbL ? (L.pt || 0) + (L.ct || 0) : (L.rt || 0) + (L.ct || 0);
  pcrAchT('carGmYd', L[main], pcrCarT(C.gmYd));
  pcrAchT('carGmTd', td, pcrCarT(C.gmTd)); if (td >= C.five) pcrAch('carSxFive');
  pcrAchT('carGmCatch', qbL ? L.pc : L.rc, pcrCarT(C.gmCatch));
  pcrAchT('carGmLegs', qbL ? L.cy : L.yac, C.gmLegs);
  pcrAchT('carGmLong', G.ltd, C.gmLong); pcrAchT('carGmBreak', L.mtf, C.gmBreak); pcrAchT('carGmBlock', L.pk, C.gmBlock);
  pcrAchT('carGmThird', qbL ? L.t3c : G.c3, C.gmThird); pcrAchT('carPlKr', (L.ky || 0) + (L.uy || 0), C.plKr);
  if (qbL ? (L.pa || 0) >= C.cleanQb && L.pc === L.pa : (L.tg || 0) >= C.cleanWr && L.rc === L.tg) pcrAch('carGmClean');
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
    if (qbL ? (L.gw || 0) > 0 : G.drv) pcrAch('carGmDrive');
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
  pcrAchT('carCarYd', pcrTot(pcrPos().stat), pcrCarT(C.carYd));
  { const st = pcrStarts(me); if (pcr.wasSt && !st && !isOut(me)) pcr.lost = 1; else if (st && pcr.lost) { pcr.lost = 0; pcrAch('carPlBack'); } pcr.wasSt = st; }   // (WON IT BACK)
  if (!isPo) { const W = pcrWk(); if (W.slots.length >= PCR.week.slots && W.slots.every(x => x.slice(0, 4) !== 'rest')) { const R = pcr.repsY && pcr.repsY.y === LEAGUE.year ? pcr.repsY : (pcr.repsY = { y: LEAGUE.year, n: 0 }); pcrAchT('carPlReps', ++R.n, C.plReps); } }   // (FIRST ONE IN: every practice slot worked)
}
function pcrStickSeason(yr, lead) {   // (pcrSeasonEnd) the regular season's rows
  const me = pcrMe(), C = ACH.car, qbL = pcrMain('THROW'), T = k => pcrSeasonTot(k, yr); if (!me) return;
  const n = pstGames(me.name).filter(g => g.yr === yr && g.wk !== 'PO').length, full = n >= SEASON_WEEKS - C.ssnFull, main = pcrPos().stat;
  pcrAchT('carSsnYd', T(main), pcrCarT(C.ssnYd));
  pcrAchT('carSsnTd', qbL ? T('pt') + T('ct') : T('rt') + T('ct'), pcrCarT(C.ssnTd));
  { const A = pcr.gpa; if (A && A.yr === yr && A.n) pcrAchT('carSsnGpa', A.sum / A.n, C.ssnGpa); }
  { let w = 0; for (const e of LEAGUE.awards || []) if (e && e.yr === yr && ((e.off && e.off.name === me.name) || (e.def && e.def.name === me.name))) w++; pcrAchT('carSsnWeek', w, C.ssnWeek); }
  { const ts = teamStars(season.team); if (ts.off >= 5 && ts.def >= 5) pcrAch('carAllYou'); }
  if (lead(main)) pcrAch('carSsnLead');
  if (full && (qbL ? T('pa') >= ACH.qualPa && !T('pi') : !T('fl') && !T('dr'))) pcrAch('carSsnNoTo');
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
  add(L, 'carAllYou', 'ALL YOU', 'Finish a season on a 5 star team.', rw('iconic', 'pcAllYou', 'ALL YOU'));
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
function pcrUpgOpen(tab) { PCRU.fr = false; PCRU.sto = Math.max(0, PCRU.shelf - 1); PCRU.tab = tab || 0; PCRU.page = 0; PCRU.sel = null; PCRU.gv = null; PCRU.gcat = 0; PCRU.ord = null; pcrPvFree(); results.screen = 'pcrupg'; }
function pcrUpgClose() { pcrPvFree(); freeCanvas(PCRU.bg); PCRU.bg = null; PCRU.gv = null; results.screen = 'pcrhome'; autosaveSoon(); }
function pcrTabDraw(b, label, on, badge) {   // a folder tab standing on the page below it
  UI_BTNS.push(b);
  const y0 = on ? b.y - 6 : b.y, x0 = b.x, x1 = b.x + b.w, yb = b.y + b.h;
  ctx.save(); ctx.beginPath(); ctx.moveTo(x0 - 8, yb); ctx.lineTo(x0, y0 + 10); ctx.quadraticCurveTo(x0 + 2, y0, x0 + 14, y0); ctx.lineTo(x1 - 14, y0); ctx.quadraticCurveTo(x1 - 2, y0, x1, y0 + 10); ctx.lineTo(x1 + 8, yb); ctx.closePath();
  ctx.fillStyle = on ? '#fffdf4' : '#e3d7b6'; ctx.fill(); ctx.strokeStyle = 'rgba(40,50,70,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = on ? RES.line : RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(label, (x0 + x1) / 2, (y0 + yb) / 2, b.w - 20, 30, 18, 1);
  if (badge) upgArrow(x1 - 30, y0 - 12);
  ctx.restore();
}
function pcrUpgDraw() {
  const me = pcrMe(); if (!pcr || !me) { results.screen = pcr ? 'pcrhome' : 'start'; return; }
  uiModal(); achWoodBg(PCRU);
  resPanel(60, 100, 320, 512, [], RES.bright);   // (its foot level with the right panel's, 150 + 462)
  const kt = season.team;
  if (PCRU.tab === 1 && pcrGearCat()[2] === 'card') { pcrGearPv(me); pcrGearCard(me); } else { pcrGearFig(me, kt, PCRU.tab === 1 ? pcrGearPv(me) : null); pcrInjMark(me); }
  menuBtn(PCR_FIG.btn, PCR_FIG.front ? 'SIDE VIEW' : 'FRONT VIEW', RES.bright, 16);   // (the figure turns to face the camera: his gear as it looks from the front)
  ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('PLAYER', 220, 56, 300, 44, 40, 1);
  coinBox(HOME_COIN.x, HOME_COIN.y, pcr.coins, RES.bright);
  { const rdy = me.upg || 0;   // (the XP bar lives on the home page's card)
    if (rdy) { const B = PCRU.xpBadge, gx = TOUCH ? 24 : 0, gy = TOUCH ? 6 : 0; ctx.fillStyle = '#2e8b57'; ctx.fillRect(B.x - gx, B.y - gy, B.w + gx, B.h + 2 * gy); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; uiText(`${rdy} READY`, B.x + (B.w - gx) / 2, B.y + B.h / 2, B.w + gx - 6, B.h + 2 * gy - 4, 14, 1); } }
  menuBtn(PCRU.q, '?', RES.bright, 26);
  resPanel(400, 150, 850, 462, [], '#fffdf4');
  for (let i = 0; i < PCRU_TABS.length; i++) pcrTabDraw(PCRU.tabs(i), PCRU_TABS[i], PCRU.tab === i, i === 0 ? me.upg || 0 : 0);
  if (PCRU.tab === 0) pcrUpgAttrDraw(me); else if (PCRU.tab === 1) pcrGearRows(me); else if (PCRU.tab === 2) pcrAnimDraw(); else if (PCRU.tab === 3) pcrUpgPerksDraw(); else pcrConDraw(me);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  pcrMcDraw(me);
  pcrPopDraw(); if (NG) drawNegotiate();   // (a card from the CONTRACT folder: RETIRE?, free agency; the talks)
}
function pcrHeart(x, y, r) {   // a pencil heart doodle
  ctx.fillStyle = '#d4281f'; ctx.strokeStyle = '#5a1010'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9); ctx.fill(); ctx.stroke();
}
function pcrMcArrow(x, y, up) {   // moved this week: a small pencil arrow
  ctx.strokeStyle = up ? '#2e8b57' : '#c0453a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; const d = up ? -1 : 1;
  ctx.beginPath(); ctx.moveTo(x, y - 8 * d); ctx.lineTo(x, y + 8 * d); ctx.moveTo(x - 6, y + 2 * d); ctx.lineTo(x, y + 8 * d); ctx.lineTo(x + 6, y + 2 * d); ctx.stroke(); ctx.lineCap = 'butt';
}
function pcrMcDraw(me) {   // MORALE and CONDITION under the panels: colored-pencil bars, no numbers, an arrow when it moved since last week (a still page: drawn only when the menu paints)
  const B = PCR.bars, w = pcr.wk, rows = moraleOn() ? 2 : 1;
  for (let i = 2 - rows; i < 2; i++) {
    const R = i === 0 ? B.m : B.c, v = i === 0 ? moraleRaw(me) : me.cond ?? 100, v0 = !w ? null : i === 0 ? w.m0 : w.c0, g = i === 0 ? B.mGood : B.cGood, b = i === 0 ? B.mBad : B.cBad, cy = R.y + R.h / 2;
    if (i === 0) drawFace(R.x + 20, cy, 16, null, v); else pcrHeart(R.x + 20, cy, 15);
    ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(i === 0 ? 'MORALE' : 'CONDITION', R.x + 46, cy, 140, 30, 20, 1);
    pencilBar(R.x + 190, cy - 9, R.w - 230, 18, Math.max(0, Math.min(1, v / 100)), v >= g ? 'green' : v >= b ? 'yellow' : 'red', 16, 21 + i);
    if (v0 != null && Math.abs(v - v0) >= 1) pcrMcArrow(R.x + R.w - 18, cy, v > v0);
  }
}
function pcrUpgClick(p) {
  const me = pcrMe(); if (!pcr || !me) return;
  if (NG) { ngClick(p); return; }   // (the talks take every press)
  if (pcrPopClick(p)) return;
  if (inBtn(p, BACK_BTN)) { pcrUpgClose(); return; }
  if (inBtn(p, PCRU.q)) { if (PCRU.tab === 3) pcrPerkHelp(); else tourStart(PCRU.tab === 4 ? 'pcrDeal' : 'pcrUpg', true); return; }   // (PERKS: how they work; its walkthrough shows itself the first visit)
  if (inBtn(p, PCR_FIG.btn)) { PCR_FIG.front = !PCR_FIG.front; pcrSnd('flip'); return; }
  for (let i = 0; i < PCRU_TABS.length; i++) if (inBtn(p, PCRU.tabs(i))) { if (PCRU.tab !== i) { PCRU.tab = i; PCRU.gv = null; PCRU.ord = null; pcrPvFree(); pcrSnd('flip'); } return; }
  if (PCRU.tab === 0) pcrUpgAttrClick(p, me); else if (PCRU.tab === 1) pcrGearRowsClick(p, me); else if (PCRU.tab === 2) pcrAnimClick(p); else if (PCRU.tab === 3) pcrUpgPerksClick(p); else pcrConClick(p);
}

// ATTRIBUTES: franchise's upgrade path (upgradeAttr, its costs and caps); this week's drill focus gives part of the cost back
function pcrUpgAttrDraw(me) {
  pcrCard(400, 150, 850, 462, true, true);   // (the whole panel: its border is the panel's)
  if (me.upg > 0) ATTRS[me.group].forEach((a, j) => { if (upgOpen(me, a)) { upgGlowBtn(j, PCRU.plus(j)); menuBtn(PCRU.plus(j), '+', IN_GAME_PAPER.go, 40); } });
}
function pcrUpgAttrClick(p, me) {
  const A = ATTRS[me.group];
  for (let j = 0; j < A.length; j++) if (inBtn(p, PCRU.plus(j))) {
    if (!(me.upg > 0) || !upgOpen(me, A[j])) { pcrSnd('locked'); return; }
    if (upgradeAttr(season.team, me, A[j])) { pcrFirst('upgrade'); if (pcrWk().focus === A[j]) me.xp = (me.xp || 0) + PCR.focus.refund * upgCost(me); btnSndAs('none'); upgradeSfx(); }
    return;
  }
}

// GEAR: the rows (also NEW PLAYER's gear page: owned = plain + rewards, the rest price-tagged for later); arrows preview, an owned option is worn at once, BUY = bought and worn
function pcrGearPv(m) {   // his gear with the rows' previews on top (the figure): returns f.gear's int, PCR_FIG.gy / gz = the other two
  let g = gearFill(m, m.group), y = gearY(m), z = gzRaw(m); const V = PCRU.gv;
  if (V) for (const k in V) { const row = pcrGearRow(k); if (!row) continue; const S = pcrRowO(row).s[V[k]] || {};
    for (const j in S) { const zb = GEAR.zbits[j], yb = GEAR.ybits[j], b = zb || yb || GEAR.bits[j]; if (!b) continue; const mk = ((1 << b[1]) - 1) << b[0], v = (S[j] << b[0]) & mk; if (zb) z = (z & ~mk) | v; else if (yb) y = (y & ~mk) | v; else g = (g & ~mk) | v; } }
  const r = gzRoll(m.name, m.group, m.wt); if (!(z & 7)) z |= r & 7; if (!(z & 0x38)) z |= r & 0x38;
  PCR_FIG.gy = y; PCR_FIG.gz = z; return g;
}
function pcrRowO(row) {   // a GEAR row's options { n: names, s: what each writes, id: its item id }, built once
  if (row.o) return row.o;
  const key = row[0], st = row[3], D = PCR.gear.decals; let n = row[2], S = null, I = null;
  if (n === 'DEC' || n === 'DEC2') { n = n === 'DEC2' ? D : D.slice(0, -1); I = n.map((_, v) => PCR.gear.decalId[v] || 'dec:' + v); }
  if (st === 'TOWEL') S = n.map((_, v) => ({ towel: v ? 1 : 0, towelC: v === 2 || v === 3 ? 1 : 0, towelC2: v === 3 ? 1 : 0, towelX: v >= 4 ? v - 3 : 0 }));
  else if (st === 'CHAIN') { S = n.map((_, v) => ({ chain: v ? 1 : 0, chainS: v > 1 ? v - 1 : 0 })); I = n.map((_, v) => v > 1 ? 'chainS:' + (v - 1) : 'chain:' + v); }
  else if (Array.isArray(st)) { S = st; I = row[4]; }
  if (!S) S = n.map((_, v) => ({ [key]: v }));
  if (!I) I = n.map((_, v) => key + ':' + v);
  return (row.o = { n, s: S, id: I });
}
function pcrGv(G, key) {   // a row's value: the first option whose stored kinds all match (else its first)
  const row = pcrGearRow(key); if (!row) return 0; const S = pcrRowO(row).s;
  for (let v = 0; v < S.length; v++) { let ok = true; for (const k in S[v]) if ((G[k] | 0) !== S[v][k]) { ok = false; break; } if (ok) return v; }
  return 0;
}
function pcrGs(m, key, v) { const row = pcrGearRow(key), S = row && pcrRowO(row).s[v]; if (S) for (const k in S) gearSet(m, k, S[k]); }
const pcrGk = id => PCR.gear.kind[String(id).split(':')[0]] || 'gear';   // (the reward kind an item id is)
const pcrGprice = id => PCR.shop.gear[String(id).split(':')[0]];
const pcrGearCat = () => PCR.gear.cats[Math.min(PCR.gear.cats.length - 1, PCRU.gcat || 0)];
const pcrGearRow = key => { const R = PCR.gear.rows; for (let i = 0; i < R.length; i++) if (R[i][0] === key) return R[i]; return null; };
function pcrGearPage(cat) { const n = PCR.gear.perPage, pg = Math.min(PCRU.gpg || 0, Math.max(0, Math.ceil(cat[1].length / n) - 1)); return cat[1].slice(pg * n, pg * n + n); }   // (the rows on this shelf page)
function pcrGearLock(m, key, v) {   // a row option that cannot be worn yet: its one-line reason, else ''
  const G = gearOf(m), V = PCRU.gv || {}, sh = V.shell != null ? V.shell : G.shell;
  if (key === 'visor' && v && sh === 6) return 'NO MASK, NO VISOR';   // (LEATHER: a throwback with no mask to hold one)
  if (key === 'patch' && v === 4 && !(pcr && pcr.bowls > 0)) return 'WIN A PAPER BOWL';
  return '';
}
function pcrGearRows(m) {   // one shelf at a time (HEAD / ARMS / FEET / EXTRAS / CARD on the tabs), a big row an item; a long shelf turns pages
  const G = gearOf(m), V = PCRU.gv || {}, C = PCR.gear.cats, cat = pcrGearCat(), L = pcrGearPage(cat), pages = Math.ceil(cat[1].length / PCR.gear.perPage);
  for (let i = 0; i < C.length; i++) { const t = PCRU.sh(i); t.wrap = 2; menuBtn(t, C[i][0], (PCRU.gcat || 0) === i ? SEL : RES.bright, 15); }
  if (pages > 1) { menuBtn(PCRU.gp(0), '<', RES.bright, 22, null, (PCRU.gpg || 0) > 0); menuBtn(PCRU.gp(1), '>', RES.bright, 22, null, (PCRU.gpg || 0) < pages - 1); }
  for (let i = 0; i < L.length; i++) { const row = pcrGearRow(L[i]); if (!row) continue;
    const key = row[0], label = row[1], O = pcrRowO(row), names = O.n, cur = pcrGv(G, key), sh = V[key] != null ? V[key] : cur, l = PCRU.gl(i), b = PCRU.gb(i), it = O.id[sh], lk = pcrGearLock(m, key, sh);
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiWrap(label, 424, l.y + l.h / 2, Math.min(226, l.x - 428), 44, 18, 2);
    menuBtn(l, '<', RES.bright, 22); menuBtn(PCRU.gr(i), '>', RES.bright, 22);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; uiWrap(names[sh] || String(sh), (l.x + l.w + PCRU.gr(i).x) / 2, l.y + l.h / 2, Math.min(150, PCRU.gr(i).x - l.x - l.w - 4), 44, 18, 2);
    if (lk) { ctx.fillStyle = RES.dim; uiWrap(lk, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 16, 2); continue; }
    if (sh === cur) { ctx.fillStyle = '#2e8b57'; uiWrap('WORN', b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 18, 1); continue; }
    const a = pcrRwAch(pcrGk(it), it);
    if (a) { pcrFoil(b, a); continue; }
    if (pcrOwns(pcrGk(it), it)) { ctx.fillStyle = '#2e8b57'; uiWrap('OWNED', b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 18, 1); continue; }
    const pr = pcrGprice(it); b.wrap = 2;
    if (pcr && !pcrForm) menuBtn(b, `BUY ${pr}¤`, RES.bright, 18, null, pcr.coins >= pr); else { ctx.fillStyle = RES.dim; uiWrap(`${pr}¤ LATER`, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 18, 1); }
  }
}
function pcrFoil(b, a) {   // (a reward's card: a foil star and the sticker's name in place of a price)
  drawStar(b.x + 14, b.y + b.h / 2, 11, '#ffe27a', '#8a5a00'); ctx.fillStyle = '#8a5a00'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiWrap(ACH_BY[a] ? ACH_BY[a].name : a, b.x + 30, b.y + b.h / 2, b.w - 32, b.h - 4, 14, 2);
}
function pcrGearZoomTo(part) { if (PCRU.zp !== part) { PCRU.zf = pcrGearZoomNow(); PCRU.zp = part; PCRU.zt0 = uiNow(); } }   // (the figure eases to a body part: a row on that shelf being changed)
function pcrGearRowsClick(p, m) {
  const G = gearOf(m), V = PCRU.gv || (PCRU.gv = {}), C = PCR.gear.cats, cat = pcrGearCat(), L = pcrGearPage(cat), pages = Math.ceil(cat[1].length / PCR.gear.perPage);
  for (let i = 0; i < C.length; i++) if (inBtn(p, PCRU.sh(i))) { if ((PCRU.gcat || 0) !== i) { PCRU.gcat = i; PCRU.gpg = 0; PCRU.gv = null; pcrGearZoomTo(null); pcrSnd('flip'); } return; }
  if (pages > 1) for (let d = 0; d < 2; d++) if (inBtn(p, PCRU.gp(d))) { const n = Math.max(0, Math.min(pages - 1, (PCRU.gpg || 0) + (d ? 1 : -1))); if (n !== (PCRU.gpg || 0)) { PCRU.gpg = n; pcrSnd('flip'); } return; }
  for (let i = 0; i < L.length; i++) { const row = pcrGearRow(L[i]); if (!row) continue; const key = row[0], O = pcrRowO(row), n = O.n.length, cur = pcrGv(G, key), sh = V[key] != null ? V[key] : cur;
    const d = inBtn(p, PCRU.gr(i)) ? 1 : inBtn(p, PCRU.gl(i)) ? -1 : 0;
    if (d) { const v = (sh + d + n) % n, it = O.id[v]; if (cat[2] !== 'card') pcrGearZoomTo(cat[2]); else if (key === 'foil' && v === 4) PCRU.shine0 = uiNow();
      if (!pcrGearLock(m, key, v) && pcrOwns(pcrGk(it), it)) { pcrGs(m, key, v); delete V[key]; pcrSnd('card'); pcrGearAll(m); } else V[key] = v; return; }
    if (inBtn(p, PCRU.gb(i)) && V[key] != null) { const it = O.id[V[key]], pr = pcrGprice(it);
      if (!pcr || pcrForm || pcrGearLock(m, key, V[key]) || pcrRwAch(pcrGk(it), it) || !pr || pcr.coins < pr) { pcrSnd('locked'); return; }
      if (!pcrOwns(pcrGk(it), it)) { pcr.coins -= pr; pcrOwn().gear.push(it); pcrSnd('coin'); } else pcrSnd('card');
      pcrGs(m, key, V[key]); delete V[key]; autosaveSoon(); return; }
  }
}
// PRIDE STICKERS (DECAL 2): one a touchdown or takeaway of his this season, from his PST lines, at most 12 (read once a figure / a game's roster)
function pcrPride(m) { if (!m || !m.me || typeof pstGames !== 'function') return 0; const gs = pstGames(m.name), yr = LEAGUE.year, K = PCR_PRIDE_K; let t = 0; for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.yr !== yr) continue; for (let j = 0; j < K.length; j++) t += g[K[j]] || 0; } return Math.min(12, t); }
const PCR_PRIDE_K = ['pt', 'ct', 'rt', 'dt', 'kt', 'ut', 'ic', 'fr'];
// the GEAR tab's left panel on the CARD shelf: his player card large, with the previewed title and foil (HOLO: one shine across it when picked)
function pcrGearCard(m) {
  const f = m.face; if (!f) return; const y0 = f.gy; f.gy = PCR_FIG.gy;
  const w = 580, h = 360, k = 308 / w, x = 66, y = 356 - h * k / 2;
  try { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); pcrCard(0, 0, w, h, false);
    const t = (uiNow() - (PCRU.shine0 || -1e9)) / 900;
    if (t >= 0 && t < 1 && gearYBit(f.gy, 'foil') === 4) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.globalAlpha = 0.55 * Math.sin(Math.PI * t); ctx.fillStyle = '#ffffff'; const sx = -200 + (w + 400) * t; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 90, 0); ctx.lineTo(sx - 60, h); ctx.lineTo(sx - 150, h); ctx.closePath(); ctx.fill(); ctx.restore(); menuMoving = true; }
    ctx.restore();
  } finally { f.gy = y0; }
}
// ANIMATIONS: shelves of celebrations by event + ICONIC; BUY then EQUIP. Each card is a preview of its move (his figure in his kit, baked a few frames a paint:
// PCRU.cv = { key, cards: [{ id, n, fr, secs, t0, p, c }], t0 }); all play once together when the page's bakes are done, then hold the last frame; a click replays one
function pcrShelf(k) {
  const pos = pcr ? pcr.pos : 'WR';
  const dear = r => { const c = r.slice(); if (c[1]) c[1] *= PCR.shop.celebK; return c; };   // (the tables hold base prices; null = a sticker reward, 0 = a starter)
  if (k === 'ico') return PCR.shop.iconic.filter(r => pcrPosOK(r, pos)).map(dear);
  const EQ = pcr ? pcrCelEq(k) : [];   // (an equipped move always stays on its shelf, so it can be taken off)
  const out = [], seen = {}, add = r => { if (!seen[r[0]]) { seen[r[0]] = 1; out.push(r); } };
  for (const g of pcrSrc(k)) {
    for (const id of PCR.shop.starter[g] || []) add([id, 0]);
    for (const r of PCR.shop.buy[g] || []) if (EQ.indexOf(r[0]) >= 0 || pcrCanDo(r[0], pos)) add(r);
    for (const r of PCR.shop.celeb[g] || []) if (r[2] ? pcrPosOK(r, pos) : EQ.indexOf(r[0]) >= 0 || pcrCanDo(r[0], pos)) add(r);
  }
  return out.map(dear);
}
// a move his position can ever do: a row naming positions decides by them (pcrShelf); a move in no event pool stays; else one of the events whose pools hold it must be one his position plays
const PCR_POS_EV = { all: ['td', 'two', 'first', 'long', 'miss', 'stiff', 'win', 'otWin', 'poWin', 'bowlWin', 'xf', 'ooWin', 'onside', 'puntDeep'],
  QB: ['tdPass'], WR: ['catch', 'pancake'], TE: ['catch', 'pancake'], RB: ['catch', 'pancake'],
  DL: ['pick', 'fumRec', 'fumForce', 'block', 'sack', 'stop', 'hit', 'tfl', 'pbu', 'safety'], DB: ['pick', 'fumRec', 'fumForce', 'block', 'sack', 'stop', 'hit', 'tfl', 'pbu', 'safety'] };
let PCR_MOVE_EV = null;   // (move id -> the events whose pools hold it: built once)
function pcrCanDo(id, pos) {
  if (!PCR_MOVE_EV) { PCR_MOVE_EV = {}; for (const ev in CELEB_EVENTS) { const E = CELEB_EVENTS[ev]; for (const P of [E.moves, E.team]) if (P) for (const m in P) (PCR_MOVE_EV[m] || (PCR_MOVE_EV[m] = [])).push(ev); } }
  const E = PCR_MOVE_EV[id]; if (!E) return true;
  const A = PCR_POS_EV.all, B = PCR_POS_EV[pos] || [];
  for (let i = 0; i < E.length; i++) if (A.indexOf(E[i]) >= 0 || B.indexOf(E[i]) >= 0) return true;
  return false;
}
function pcrAnimList(k, EQ) {   // the shelf as the tab shows it: equipped moves first, shop order otherwise; taken when the shelf is opened (PCRU.ord = null) and held while he taps, so cards never jump
  const key = k + ':' + (PCRU.fr ? 'fr' : pcr ? pcr.pos : '');
  if (PCRU.ord && PCRU.ord.key === key) return PCRU.ord.L;
  const S = PCRU.fr ? fcelShelf(k) : pcrShelf(k), L = S.filter(r => EQ.indexOf(r[0]) >= 0).concat(S.filter(r => EQ.indexOf(r[0]) < 0));
  PCRU.ord = { key, L }; return L;
}
function pcrPvFree() { const V = PCRU.cv; if (V) for (let i = 0; i < V.cards.length; i++) { const fr = V.cards[i].fr; for (let j = 0; j < fr.length; j++) freeCanvas(fr[j]); } PCRU.cv = null; }
function pcrCvSet(L) {   // the page's card set (a new shelf / page / tab frees the old one)
  if (PCRU.cv && PCRU.cv.L === L && PCRU.cv.page === PCRU.page) return PCRU.cv;   // (keyed by the list itself: a new order is a new list, so a card always holds its own move)
  pcrPvFree();
  const cards = [], n = PCRU.perPage;
  for (let j = 0; j < n; j++) { const r = L[PCRU.page * n + j]; if (!r) break; cards.push({ id: r[0], n: 0, fr: [], secs: 0, t0: -1, p: null, c: null, bad: false }); }
  return (PCRU.cv = { L, page: PCRU.page, cards, t0: -1 });
}
function pcrCvView(id) { const mv = CELEB_MOVES[id], v = PCRU.cvV && PCRU.cvV[id]; return v != null && mv && mv.views === 'both' ? v : celebBest(mv); }   // (1 side, 0 front)
const pcrCvFlip = b => TOUCH ? { x: b.x + b.w - 98, y: b.y + 38, w: 90, h: 66 } : { x: b.x + b.w - 70, y: b.y + 38, w: 62, h: 24 };   // (a 'both' move's FRONT / SIDE flip, inside its card)
function pcrCvFrame(cd, i) {   // bake frame i of a card's move (game state put back: clock, the kit)
  const m = PCRU.fr ? FCEL.fig : pcrMe(), kt = season.team, b = PCRU.card(0), F = PCR_FIG, B = F.box, hk = Math.min(b.h, PCRU.figH), k = F.k * hk / B.h, oy = (F.oy - B.y) * hk / B.h + (b.h - hk) / 2, c0 = clock, keep = Object.assign({}, TEAMS.off);
  Object.assign(TEAMS.off, makeKit(kt, 'home'));
  try {
    if (!cd.c) {
      const mv = CELEB_MOVES[cd.id]; if (!mv || !m) { cd.bad = true; return; }
      const p = PCRU.fr ? makePlayer('off', 0, 0, m.num, { grp: m.group, group: m.group }) : makePlayer('off', 0, 0, m.num || 1, { grp: m.group, group: m.group, look: fieldLook(m), gear: gearFill(m, m.group), gearY: gearY(m), gearZ: gearZ(m, m.group) }); p.faceShow = p.face;   // (the franchise shop: a plain player of his team)
      p.hasBall = celebUsesBall(mv);   // (a move with a ball in its script: he has it, so the ball and its spin show)
      const sv = pcrCvView(cd.id), nm = celebCastN(mv)[0];   // (the move's best view, or the card's FRONT / SIDE flip)
      const make = (P, sd) => {   // (a TEAMMATES move: its fewest teammates, plain bodies in his kit, at P (null = his spot))
        const mates = []; for (let j = 1; j < nm; j++) { const q = makePlayer('off', P ? P[j - 1].x : 0, P ? P[j - 1].y : 0, 80 + j * 3, { grp: j % 2 ? 'OL' : 'WR', group: j % 2 ? 'OL' : 'WR' }); q.faceShow = q.face; mates.push(q); }
        const on = SL.on; SL.on = false; clock = 0;   // (a card has its own stage: no mark off the live sideline's cameraman, mascot or bench)
        try { return celebMake(cd.id, p, mates, { t0: 0, keep: true, sv, sd, env: PCR_CV_ENV }); } finally { SL.on = on; }
      };
      let c = make(null);
      if (nm > 1 && c.marks) { const P = []; for (let j = 1; j < nm; j++) { const mk = c.marks[j] || c.marks[c.marks.length - 1], sg = Math.sign(mk.x) || (j % 2 ? 1 : -1); P.push({ x: mk.x + sg * PCR.shop.teamOff * YD, y: mk.y }); } c = make(P, c.cels[0].sd); }   // (each teammate starts a few yards off, on the side his mark is on, and jogs in)
      Object.assign(c.cels[0], { aim: 0.2, dist: 1 }); c.cast.forEach((q, k2) => { q.cel = c.cels[k2]; });
      if (c.mv.onBegin === celebWallBegin) celebWallBegin(c);   // (his seat height on the wall, as in a game)
      const sk = c.cels[0].j ? 0 : c.cels[0].g || 0; for (const cl of c.cels) cl.t0 = -sk;   // (nothing to walk to: the card starts at his keys, never a wait)
      cd.p = p; cd.c = c; cd.secs = c.mv.secs - sk; cd.mx = 0; cd.K = 1; cd.tx = b.w / 2; cd.ty = oy;
      pcrCvProps(cd);
      if (nm <= 1 || mv.needs === 'post') pcrCvFit(cd, b, k);
      else {   // (fit the cast's real spread over the whole move into the card)
        let lo = 0, hi = 0; for (let f = 0; f <= 12; f++) { pcrCvPose(cd, cd.secs * f / 12); for (let j = 0; j < c.cast.length; j++) { lo = Math.min(lo, c.cast[j].x); hi = Math.max(hi, c.cast[j].x); } }
        cd.mx = (lo + hi) / 2; cd.K = Math.min(1, PCR.shop.fitW * b.w / (k * (hi - lo + 2 * YD)));
      }
    }
    const N = PCRU.cardN, t = cd.secs * i / (N - 1), p = cd.p; clock = t;
    pcrCvPose(cd, t);
    ctx.save(); ctx.setTransform(PCRU.cardK, 0, 0, PCRU.cardK, 0, 0);   // (a capped bake scale: small frames, never canvas-sized ones)
    try { cd.fr[i] = ctxBake(0, 0, b.w, b.h, () => { ctx.save(); ctx.translate(cd.tx, cd.ty); ctx.scale(k * pcrCvK(cd), k * pcrCvK(cd)); pcrCvMen(cd); ctx.restore(); }); } finally { ctx.restore(); }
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
const PCR_CV_ENV = { away: 1, goalX: 1.5 * YD, postX: 2.2 * YD, mid: 0, yLo: -1e9, yHi: 1e9 };   // (a card's stage: his end zone and goal post just ahead of him)
function pcrCvPose(cd, t) {   // (the card's men at move time t, the cast's middle at the card's spot: their own scratch bodies, nothing of the game's)
  const c = cd.c, hc = c.cels[0];
  if (hc.b && cd.rel === undefined) {   // (where he stood when it left his hand, found once: the loose ball is measured from there, as in the game's step)
    cd.rel = null;
    for (let u = 0; u <= c.mv.secs; u += 1 / 30) if (!celebBallAt(c.mv, u, null, hc).hand) { celebPlace(c, u); cd.rel = [c.hero.x, c.hero.y, c.hero.face]; break; }
  }
  const tw = Math.max(0, Math.min(c.mv.secs, celebWarp(c.mv, hc, t - hc.t0))); celebPlace(c, tw); celebGait(c, tw); cd.tw = tw;
  const hx = cd.fx != null ? cd.fx : cd.p.x + (cd.mx || 0), hy = cd.fy != null ? cd.fy : cd.p.y, C = cd.c.cast; cd.hx = hx; cd.hy = hy;   // (a solo card: a fixed stage at his start, so his run and the post stay put; a group: on him)
  for (let i = 0; i < C.length; i++) { C[i].x -= hx; C[i].y -= hy; C[i].faceShow = C[i].face; }   // (the drawn facing = the placed one: a card has no real time for afFace to turn him)
  if (cd.rel) hc.ba = [cd.rel[0] - hx, cd.rel[1] - hy, cd.rel[2]];
  if (cd.foe) { cd.foe.x = cd.foeX - hx; cd.foe.y = cd.foeY - hy; }   // (a taunt's man stays on his spot)
}
const pcrCvK = cd => cd.K || 1;
const pcrCvPlaying = (cd, V) => !!cd && !!V && cd.t0 >= 0 && cd.t0 !== V.t0 && cd.n === PCRU.cardN && (uiNow() - cd.t0) / 1000 < cd.secs;   // (a card replaying its move on a click: the page's first play-through together, V.t0, keeps its labels)   // (a TEAMMATES card: the group fitted to the card)
function pcrCvMen(cd, meas) {   // (back to front; meas = pcrCvFit's measuring pass: no backdrop)
  const post = cd.c && CELEB_MOVES[cd.id].needs === 'post';   // (a goal post move: the post he plays on)
  if (cd.wall && !meas) pcrCvWall(cd);
  if (post && !meas) { ctx.save(); ctx.translate(-cd.hx, -cd.hy - MID); drawGoalPost(PCR_CV_ENV.postX, 1); ctx.restore(); }   // (measuring leaves the post out: the frame is the player's own lowest to highest point, not the uprights')
  if (cd.pr && !cd.prFront) pcrCvSl(cd);
  const C = cd.c ? cd.c.cast.slice() : [cd.p]; if (cd.foe) C.push(cd.foe); C.sort((a, b) => a.y - b.y); for (let i = 0; i < C.length; i++) drawPlayer(C[i]);
  if (post && !meas) { ctx.save(); ctx.translate(-cd.hx, -cd.hy - MID); drawGoalPostTop(PCR_CV_ENV.postX, 1); ctx.restore(); }
  if (cd.pr && cd.prFront) pcrCvSl(cd);
}
function pcrCvSl(cd) { ctx.save(); ctx.translate(-cd.hx, -cd.hy); try { slLibDraw(cd.pr, cd.tw || 0); } finally { ctx.restore(); } }   // (the card's sideline people and props, at move time)
// a card's props: what the move plays to, staged beside him as the game stages it (the cameraman, the mascot and its routine, his bench: the animation
// library's sideline people, slLibMake) and the stand's wall (pcrCvWall). World spots, set once from where he is when his keys start
const PCR_CV_MASCOT = { msChestBump: ['mascotBump'], msHandshake: ['mascotShake'], msGiveBall: ['mascotBallUp'], msCopy: ['mascotCopy', 0, 2.2], msPiggyback: ['mascotCarry', 1], msShushMascot: ['mascotSad', 0, 0, 1] };   // (id -> [the mascot's routine, he rides it, his distance off it (yd), the other team's mascot])
function pcrCvProps(cd) {
  const c = cd.c, p = cd.p, nd = [].concat(c.mv.needs || []); cd.pr = null; cd.prFront = false; cd.foe = null;
  cd.wall = nd.indexOf('wall') >= 0 || nd.indexOf('wallNear') >= 0;
  const fo = nd.indexOf('foe') >= 0, dn = nd.indexOf('down') >= 0;
  if (fo || dn) {   // (a taunt's man: 'foe' = an opponent on his feet facing him, 'down' = one on the turf at his feet; cel.dist yd ahead, where the game puts him)
    celebPlace(c, 0); const f = p.face || 1, q = makePlayer('def', 0, 0, 24, { grp: 'DB', group: 'DB' });
    q.face = -f; q.faceShow = q.face; if (dn) { q.action = 'down'; q.act = { t: 1, angle: 0 }; }
    cd.foe = q; cd.foeX = p.x + f * (c.cels[0].dist || 1) * YD; cd.foeY = p.y;
  }
  const cam = nd.indexOf('cam') >= 0, ms = PCR_CV_MASCOT[cd.id], bn = nd.indexOf('bench') >= 0;
  if (!cam && !ms && !bn) return;
  const g = c.cels[0].g || 0; celebPlace(c, Math.min(cd.secs, g)); const x = p.x, y = p.y, f = p.face || 1;
  let L;
  if (cam) {   // (a front move: he plays down to the man in front of him, a little to one side; a side move: the man just ahead, facing him)
    L = slLibMake(SLK.CAM, 'camHold'); const P = L.people[0], fr = pcrCvView(cd.id) === 0, d = CELEB.cam.stand * YD;
    let a;
    if (fr) { P.hx = x + f * d * CELEB.aim.camAside; P.hy = y + d; P.f = Math.sign(x - P.hx) || -f; a = Math.atan2(y - 12 * S - (P.hy - (P.up || 0) - 16 * S), x - P.hx) + (P.ke || 0); }
    else {   // (side: the lens where a game's mark has it, celebCamMark)
      a = Math.atan2(Math.sin(CELEB.cam.tilt), -f * Math.cos(CELEB.cam.tilt)); P.f = -f; P.hx = P.hy = 0;
      const at = CM_AT[cd.id] || { x: 0 }, o = slLensAt(P, 0, 0, a), gap = celebCamGap(p, P, Math.abs(o.x), Math.cos(a), at.x), back = cd.id === 'cmShout' ? CM_STEP * YD : 0;   // (celebCamStep's step, taken at once)
      P.hx = x - Math.cos(a) * (gap + back) - o.x; P.hy = y - (at.dy != null ? at.dy : Math.sin(a) * gap) - o.y;
    }
    cd.prFront = fr; L.A[0] = { t0: 0, a0: a, a1: a, T: 0.01, id: SLRI.camHold, r0: 0 };
  } else if (ms) {
    let t = season.team; if (ms[3] || !MASCOTS[t]) for (const k in MASCOTS) if (k !== season.team) { t = k; break; }
    const K = makeKit(t, 'home'), c3 = K.shell === K.jersey ? K.trim : K.shell;
    L = slLibMake(SLK.MASCOT, MASC_IDLE[MASCOTS[t].idle], { set: { mt: t, c1: K.jersey, c2: K.jersey, c3, cs: c3 } });
    const P = L.people[0]; P.hx = x + f * (ms[1] ? CELEB.mascot.ride : ms[2] || CELEB.mascot.stand) * YD; P.hy = y - 0.3 * YD; P.f = ms[1] ? f : -f;
    L.A[0] = { id: SLRI[ms[0]], t0: g };
  } else {   // (the bench: a few teammates along his jog (HIGH FIVES), or the bench he sits on with two either side)
    const seat = !c.mv.dx; L ={ people: [], W: [], A: [], H: [], len: cd.secs };
    if (seat) { L.props = [{ id: 'bench', s: 0, x, y: y + FOOT, sp: 'bench', spf: '', L: 0, ca: 0, cb: 0, bx: 0, hit: 0, spl: '' }]; L.R = [null]; }
    for (let j = 0; j < 4; j++) { const M = slLibMake(SLK.BENCH, seat ? 'sit' : 'benchCheer'), P = M.people[0]; P.num = String(21 + j * 7);
      if (seat) { P.hx = x + (j < 2 ? -1 : 1) * (1 + (j % 2)) * CELEB.bench.lane * 1.3 * YD; P.hy = y; } else { P.hx = x + f * (1.2 + j * 1.1) * YD; P.hy = y - CELEB.bench.lane * YD; }
      P.f = seat ? (j < 2 ? 1 : -1) : -f; L.people.push(P); L.W.push(null); L.A.push(M.A[0]); L.H.push(null); }
    if (L.props && !SL.spr) slSprites();
  }
  cd.pr = L;
}
function pcrCvWall(cd) {   // (a wall move: the top stand's wall where the game has it (CROWD), its front row of fans over it; drawn behind everything, never measured)
  const C = CROWD, x0 = cd.fx - 24 * YD, w = 48 * YD, yf = -C.wall - C.wallH, fan = ['#c0453a', '#2f5fa8', '#e2b23a', '#3d8b4f', '#e7b48f', '#8d5a3b'];
  ctx.save(); ctx.translate(-cd.hx, -cd.hy);
  ctx.fillStyle = '#8b8f99'; ctx.fillRect(x0, yf - 1.6 * YD, w, 1.6 * YD);
  for (let i = 0; i < 96; i++) { ctx.fillStyle = fan[(i * 7) % fan.length]; ctx.beginPath(); ctx.arc(x0 + (i + 0.5) * w / 96, yf - 0.55 * YD - ((i * 5) % 3) * 0.2 * YD, 0.22 * YD, 0, 6.2832); ctx.fill(); }
  crowdRuler(x0, x0 + w, x0, yf, C.wallH, true, 1);
  ctx.restore();
}
// D2 a solo card's zoom: the move's whole reach over its time (his run, the post, its props), from one small bake of a few of its poses laid over each other:
// the zoom (never bigger than before, at least fitSolo.min) and the spot that put it in the card's open window, between the name band and the button strip
function pcrCvFit(cd, b, k) {
  const c = cd.c, p = cd.p, A = PCR.shop.fitSolo; celebPlace(c, 0); cd.fx = p.x; cd.fy = p.y;
  const X = A.wx * YD, T = A.up * YD, Bt = A.dn * YD; let cv = null, D = null;
  ctx.save(); ctx.setTransform(A.s, 0, 0, A.s, 0, 0);
  try { cv = ctxBake(-X, -T, 2 * X, T + Bt, () => { for (let f = 0; f <= A.n; f++) { clock = cd.secs * f / A.n; pcrCvPose(cd, clock); pcrCvMen(cd, true); } });
    D = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; }
  catch (e) { D = null; } finally { ctx.restore(); }
  if (!D) { if (cv) freeCanvas(cv); return; }
  const w = cv.width, h = cv.height, s = cv._s; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > A.a) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  freeCanvas(cv); if (x1 < 0) return;
  const lx0 = -X + x0 / s, lx1 = -X + (x1 + 1) / s, ly0 = -T + y0 / s, ly1 = -T + (y1 + 1) / s, wy0 = 38, wy1 = b.h - (TOUCH ? 78 : 56) - 2, ww = b.w - 10;
  const K = Math.max(A.min, Math.min(1, ww / (k * (lx1 - lx0)), (wy1 - wy0) / (k * (ly1 - ly0))));
  cd.K = K; cd.tx = b.w / 2 - k * K * (lx0 + lx1) / 2; cd.ty = (wy0 + wy1) / 2 - k * K * (ly0 + ly1) / 2;
}
function pcrCvDraw(cd, b) {   // a card's preview: the first frame, the move played live at the paint rate, then its last frame held
  const n = cd.n; if (!n) return;
  let i = 0;
  if (cd.t0 >= 0 && n === PCRU.cardN) { const u = (uiNow() - cd.t0) / 1000; i = u >= cd.secs ? n - 1 : 0;
    if (u < cd.secs && cd.c) {   // (playing: drawn now, one drawPlayer a card, the bake's own transform at the card's spot; clock and the kit put back)
      menuMoving = true;
      const kt = season.team, F = PCR_FIG, B = F.box, hk = Math.min(b.h, PCRU.figH), k = F.k * hk / B.h, c0 = clock, keep = Object.assign({}, TEAMS.off);
      Object.assign(TEAMS.off, makeKit(kt, 'home')); ctx.save();
      try { clock = u; pcrCvPose(cd, u); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); ctx.translate(b.x + cd.tx, b.y + cd.ty); ctx.scale(k * pcrCvK(cd), k * pcrCvK(cd)); pcrCvMen(cd); }
      catch (e) { console.warn(e); cd.bad = true; }
      finally { ctx.restore(); clock = c0; Object.assign(TEAMS.off, keep); }
      return; } }
  const c = cd.fr[Math.min(n - 1, i)]; if (c && c.width) ctx.drawImage(c, b.x, b.y, b.w, b.h);
}
function pcrAnimDraw() {
  const FR = PCRU.fr, SH = FR ? FCEL_SHELVES : pcrShelves(), Ly = pcrLay(); PCRU.shelf = Math.min(PCRU.shelf, SH.length - 1);
  const k = SH[PCRU.shelf].id, kind = k === 'ico' ? 'iconic' : 'celeb', EQ = FR ? fcelEq(k) : k === 'ico' ? pcrIcoList() : pcrCelEq(k), L = pcrAnimList(k, EQ), n = PCRU.perPage, pages = Math.max(1, Math.ceil(L.length / n)), coins = FR ? LEAGUE.coins : pcr.coins;
  PCRU.page = Math.min(PCRU.page, pages - 1); PCRU.sto = Math.max(0, Math.min(PCRU.sto, SH.length - Ly.nv));
  for (let s = 0; s < Ly.nv && PCRU.sto + s < SH.length; s++) { const i = PCRU.sto + s, t = Ly.st[s]; t.wrap = 2; t.wrapPad = TOUCH ? 26 : 16; menuBtn(t, SH[i].name, PCRU.shelf === i ? SEL : SH[i].id === 'taunt' && pcrTauntsOff() ? '#d8d4c8' : RES.bright, 15); }
  if (SH.length > Ly.nv) { menuBtn(PCRU.sa(0), '◂', IN_GAME_PAPER.go, 18, null, PCRU.sto > 0); menuBtn(PCRU.sa(1), '▸', IN_GAME_PAPER.go, 18, null, PCRU.sto < SH.length - Ly.nv); }   // (the shelf tabs scroll)
  const off = k === 'taunt' && pcrTauntsOff();   // (taunts are off: the shelf is shown greyed, nothing on it can be bought or equipped)
  if (pages > 1) { menuBtn(PCRU.pg(0), '◂', IN_GAME_PAPER.go, 18, null, PCRU.page > 0); menuBtn(PCRU.pg(1), '▸', IN_GAME_PAPER.go, 18, null, PCRU.page < pages - 1); }
  const V = pcrCvSet(L); pcrCvTick(V);
  for (let j = 0; j < V.cards.length; j++) { const cd = V.cards[j], r = L[PCRU.page * n + j], [id, pr] = r, b = PCRU.card(j), own = FR ? fcelOwns(id, pr) : pr === 0 || pcrOwns(kind, id), on = EQ.indexOf(id) >= 0, a = pcrRwAch(kind, id), pl = pcrCvPlaying(cd, V);
    menuBtn(PCRU.pv(j), '', PCRU.sel === id ? '#fff3a0' : own ? RES.bright : '#ece7d8', 16, () => {   // (the preview fills the card edge to edge; its name on a paper band at the top)
      ctx.fillStyle = own ? '#eef0e6' : '#e2ddcc'; ctx.fillRect(b.x, b.y, b.w, b.h);
      pcrCvDraw(cd, b);
      if (pl) { ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h); return; }   // (playing: the move alone, no name or price over it)
      if (cd.bad && PCR_ICO_PIC[id] && DOODLE[PCR_ICO_PIC[id]]) { ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2 - 8); ctx.scale(b.h * 0.4, b.h * 0.4); ctx.lineJoin = ctx.lineCap = 'round'; ddSeed = 7919; try { DOODLE[PCR_ICO_PIC[id]]({ k: PCR_ICO_PIC[id], c: '#ff9f1c', p: 1, seed: 7 }, 1, 1); } catch (e) {} finally { ctx.restore(); } }   // (a reel has no celebration preview: its doodle)
      ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,253,244,0.78)'; ctx.fillRect(b.x, b.y, b.w, 34);
      ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiWrap(pcrItemName(kind, id), b.x + b.w / 2, b.y + 17, b.w - 12, 32, 16, 2);
      const fh = TOUCH ? 78 : 56; ctx.fillStyle = 'rgba(255,253,244,0.78)'; ctx.fillRect(b.x, b.y + b.h - fh, b.w, fh);
      if (a) drawStar(b.x + b.w - 16, b.y + 50, 12, achHas(a) ? '#ffd23f' : '#ffe9a0', '#8a5a00');
      if (kind === 'celeb' && CELEB_MOVES[id] && CELEB_MOVES[id].views === 'both') { const f = pcrCvFlip(b), sv = pcrCvView(id); ctx.fillStyle = 'rgba(255,253,244,0.9)'; ctx.fillRect(f.x, f.y + (a ? 26 : 0), f.w, f.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 1; ctx.strokeRect(f.x, f.y + (a ? 26 : 0), f.w, f.h); ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(sv ? 'SIDE' : 'FRONT', f.x + f.w / 2, f.y + (a ? 26 : 0) + f.h / 2, f.w - 6, f.h, 12, 1); }
    });
    const cb = PCRU.cb(j); cb.wrap = 2;
    if (pl) continue;
    if (own) menuBtn(cb, on ? 'EQUIPPED' : pr === 0 ? 'EQUIP · STARTER' : 'EQUIP', on ? SEL : RES.bright, 15, null, !off);
    else if (a) pcrFoil(cb, a);
    else menuBtn(cb, `BUY ${pr}¤`, RES.bright, 16, null, !off && coins >= pr); }
  if (off) { const b0 = PCRU.card(0), b1 = PCRU.card(Math.min(n, V.cards.length || 1) - 1), br = PCRU.card(Ly.cols - 1), x1 = br.x + br.w, y1 = b1.y + b1.h;
    ctx.fillStyle = 'rgba(236,231,216,0.62)'; ctx.fillRect(b0.x, b0.y, x1 - b0.x, y1 - b0.y);
    ctx.fillStyle = '#fff6d2'; ctx.fillRect(b0.x + 170, b0.y + 70, x1 - b0.x - 340, 50); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b0.x + 170, b0.y + 70, x1 - b0.x - 340, 50);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('Taunts are off in settings', (b0.x + x1) / 2, b0.y + 95, x1 - b0.x - 360, 40, 22, 1); }
  if (PCRU.eqNote && performance.now() - PCRU.eqNote < 2600) {   // the full-shelf warning: a small yellow sticky note
    const N = COACH_NOTE, t = `${PCR.shop.eqMax} EQUIPPED. TAKE ONE OFF FIRST`, ls = wrapLines(t, N.wrap), h = 24 + ls.length * N.lh;
    ctx.save(); ctx.translate(W / 2, H * 0.42); ctx.rotate(N.tilt); ctx.scale(1.3, 1.3); ctx.translate(-N.w / 2, -h / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(4, 5, N.w, h); ctx.fillStyle = N.paper; ctx.fillRect(0, 0, N.w, h);
    ctx.fillStyle = 'rgba(200,170,40,0.35)'; ctx.fillRect(N.w / 2 - 30, -8, 60, 16);
    ctx.fillStyle = N.ink; ctx.font = `bold ${N.font}px monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ls.forEach((l, i) => ctx.fillText(l, 12, 20 + i * N.lh));
    ctx.restore();
  }
}
function pcrAnimClick(p) {
  const FR = PCRU.fr, SH = FR ? FCEL_SHELVES : pcrShelves(), Ly = pcrLay();
  for (let s = 0; s < Ly.nv && PCRU.sto + s < SH.length; s++) if (inBtn(p, Ly.st[s])) { const i = PCRU.sto + s; if (PCRU.shelf !== i) { PCRU.shelf = i; PCRU.page = 0; PCRU.ord = null; pcrPvFree(); pcrSnd('flip'); } return; }
  if (SH.length > Ly.nv) for (let d = 0; d < 2; d++) if (inBtn(p, PCRU.sa(d))) { const s = Math.max(0, Math.min(SH.length - Ly.nv, PCRU.sto + (d ? 1 : -1))); if (s !== PCRU.sto) { PCRU.sto = s; pcrSnd('flip'); } return; }
  const k = SH[Math.min(PCRU.shelf, SH.length - 1)].id, main = !FR && !!SH[Math.min(PCRU.shelf, SH.length - 1)].ev, kind = k === 'ico' ? 'iconic' : 'celeb', EQ = FR ? fcelEq(k) : k === 'ico' ? pcrIcoList() : pcrCelEq(k), L = pcrAnimList(k, EQ), n = PCRU.perPage;
  if (inBtn(p, PCRU.pg(0))) { if (PCRU.page > 0) { PCRU.page--; pcrPvFree(); } return; }
  if (inBtn(p, PCRU.pg(1))) { if (PCRU.page < Math.ceil(L.length / n) - 1) { PCRU.page++; pcrPvFree(); } return; }
  for (let j = 0; j < n; j++) { const r = L[PCRU.page * n + j]; if (!r) break; const [id, pr] = r, own = FR ? fcelOwns(id, pr) : pr === 0 || pcrOwns(kind, id), q = EQ.indexOf(id);
    if (inBtn(p, PCRU.cb(j)) && !pcrCvPlaying(PCRU.cv && PCRU.cv.cards[j], PCRU.cv)) {
      if (k === 'taunt' && pcrTauntsOff()) { pcrSnd('locked'); return; }
      if (!own && FR) { if (pr == null || LEAGUE.coins < pr) { pcrSnd('locked'); return; } LEAGUE.coins -= pr; fcelData().own.push(id); EQ.push(id); pcrSnd('coin'); autosaveSoon(); return; }   // (the franchise: bought = equipped, no limit a shelf)
      if (!own) { if (pr == null || pcr.coins < pr) { pcrSnd('locked'); return; } pcr.coins -= pr; pcrOwn()[kind].push(id); if (k === 'ico' || EQ.length < PCR.shop.eqMax) EQ.push(id); pcrSnd('coin'); autosaveSoon(); return; }
      if (q >= 0) { if (main && EQ.length <= 1) { pcrSnd('locked'); return; } EQ.splice(q, 1); }   // (a shelf of his own plays keeps one; a joined shelf may be empty)
      else { if (!FR && k !== 'ico' && EQ.length >= PCR.shop.eqMax) { pcrSnd('locked'); PCRU.eqNote = performance.now(); return; } EQ.push(id); }
      pcrSnd('card'); autosaveSoon(); return; }
    if (inBtn(p, PCRU.pv(j))) {
      PCRU.sel = id; const V = PCRU.cv, cd = V && V.cards[j], f = pcrCvFlip(PCRU.card(j)), fy = pcrRwAch(kind, id) ? 26 : 0;
      if (cd && kind === 'celeb' && CELEB_MOVES[id] && CELEB_MOVES[id].views === 'both' && p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y + fy && p.y <= f.y + fy + f.h) {   // (the FRONT / SIDE flip: the card is baked again in the other view)
        (PCRU.cvV = PCRU.cvV || {})[id] = 1 - pcrCvView(id); for (let i = 0; i < cd.fr.length; i++) freeCanvas(cd.fr[i]); cd.fr = []; cd.n = 0; cd.c = null; cd.p = null; cd.t0 = -1; pcrSnd('card'); return; }
      if (cd && cd.n === PCRU.cardN) cd.t0 = uiNow(); return; }   // (replay this card's move)
  }
}

// --- franchise shop (the home screen's cart, HOME_CART): the ANIMATIONS page in a bigger box under one folder tab, every celebration of every position,
// bought with the franchise's credits (LEAGUE.coins) and kept in the league save: LEAGUE.fcel { own: [id], eq: { shelf id: [id] } }, as many equipped
// a shelf as he likes. His own team's players pick from them beside the usual pools (celebPick: fcelPool)
const FCEL = { priceK: 1.5, min: 6, max: 30,   // price = the Career price x priceK, between min and max credits (a free agent costs 3-25: OFFSEASON.signCost)
  w: 2,   // weight of an equipped move on its own shelf's events in the pick (the event's usual moves weigh about 1); a joined shelf's share PCR.shop.joinW like Career
  fig: { num: 88, group: 'WR' }, tab: { x: 50, y: 106, w: 260, h: 44 }, tabs: ['CELEBRATIONS'] };   // fig = the cards' player (his team's kit); tab = the folder tab's spot
const FCEL_SHELVES = PCR_SHELVES.filter(S => S.id !== 'ico');   // (ICONIC is Career's broken-tackle reels)
function fcelData() { const D = LEAGUE.fcel || (LEAGUE.fcel = { own: [], eq: {} }); if (!D.sv) { D.sv = 2; pcrShelfMerge(D.eq, false); } return D; }
function fcelStart() { LEAGUE.fcel = { own: [], eq: {}, sv: 2 }; for (const S of FCEL_SHELVES) LEAGUE.fcel.eq[S.id] = fcelShelf(S.id).filter(r => r[1] === 0).map(r => r[0]); }   // (a new franchise: every shelf's starters equipped, as a Career shelf starts)
function fcelEq(k) { const Q = fcelData().eq; return Q[k] || (Q[k] = []); }
const fcelOwns = (id, pr) => pr === 0 || (pcrRwAch('celeb', id) ? pcrOwns('celeb', id) : fcelData().own.indexOf(id) >= 0);   // (a Career sticker's move: owned once the sticker is earned)
function fcelShelf(k) {   // (a shelf for every position: each move once, the Career price scaled; starters free)
  const S = PCR.shop, out = [], seen = {}, add = (id, pr) => { if (seen[id]) return; seen[id] = 1; out.push([id, pr == null || pr === 0 ? pr : Math.max(FCEL.min, Math.min(FCEL.max, Math.round(pr * FCEL.priceK)))]); };
  for (const g of (PCR_SHELVES.find(x => x.id === k) || {}).src || [k]) { for (const id of S.starter[g] || []) add(id, 0); for (const r of S.buy[g] || []) add(r[0], r[1]); for (const r of S.celeb[g] || []) add(r[0], r[1]); }
  return out;
}
const fcelOn = () => !!season && !GAMEMODE.side && !tut && !ONL.on && !pcrOn();
function fcelPool(moves, ev, mix) {   // (celebPick, his own team in a franchise) the pool's moves he owns, plus the equipped ones when mix or nothing is left. For an event no shelf sells for (a won game, a kick...) a move sold on no shelf is free
  const price = {}, M0 = {}, sells = FCEL_SHELVES.some(S => S.ev && S.ev.indexOf(ev) >= 0);
  for (const S of FCEL_SHELVES) for (const r of fcelShelf(S.id)) if (!(r[0] in price) || r[1] === 0) price[r[0]] = r[1];
  for (const id in moves) if (id in price ? fcelOwns(id, price[id]) : !sells) M0[id] = moves[id];
  return mix || !Object.keys(M0).length ? fcelMix(M0, ev) : M0;
}
function fcelMix(moves, ev) {   // (fcelPool) the pool plus the franchise's equipped moves for this event; else the pool itself
  const Q = fcelData().eq; let M = null;
  for (let s = 0; s < FCEL_SHELVES.length; s++) { const S = FCEL_SHELVES[s], E = Q[S.id]; if (!E || !E.length) continue;
    let w = S.ev && S.ev.indexOf(ev) >= 0 ? FCEL.w : 0;
    if (!w && S.join && (ev !== 'tdPass' || S.id === 'taunt')) for (let j = 0; j < S.join.length; j++) { const G = PCR_SHELVES.find(x => x.id === S.join[j]); if (G && G.ev && G.ev.indexOf(ev) >= 0) { w = FCEL.w * PCR.shop.joinW / E.length; break; } }
    if (w) for (let i = 0; i < E.length; i++) if (CELEB_MOVES[E[i]] && (S.id !== 'td' || pcrTdOk(E[i], ev))) { M = M || Object.assign({}, moves); M[E[i]] = Math.max(moves[E[i]] || 0, w); } }
  return M || moves;
}
function fshopOpen() { PCRU.fr = true; PCRU.sto = 0; PCRU.shelf = 0; PCRU.page = 0; PCRU.sel = null; PCRU.ord = null; pcrPvFree(); results.screen = 'fshop'; }
function fshopClose() { pcrPvFree(); freeCanvas(PCRU.bg); PCRU.bg = null; PCRU.fr = false; PCRU.ord = null; results.screen = 'home'; autosaveSoon(); }
function fshopDraw() {
  if (!season) { results.screen = 'start'; return; }
  uiModal(); achWoodBg(PCRU);
  ctx.fillStyle = '#fffdf4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiTitle('SHOP', W / 2, 56, 40);
  coinBox(HOME_COIN.x, HOME_COIN.y, LEAGUE.coins, RES.bright);
  const P = PCRU_PANE.fr; resPanel(P.x, P.y, P.w, P.h, [], '#fffdf4');
  pcrTabDraw(FCEL.tab, FCEL.tabs[0], true, 0);
  pcrAnimDraw();
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function fshopClick(p) {
  if (inBtn(p, BACK_BTN)) { fshopClose(); return; }
  if (inBtn(p, FCEL.tab)) return;
  pcrAnimClick(p);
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
const pcrGrMinus = st => 1 + (st.minus - 1) * PCR.gr.styleK;   // (the coach's strictness as it reaches a grade)
const pcrGrOpen = () => PCR.gr.openYd;   // grading is the same at every difficulty
const pcrGrRoute = () => PCR.gr.routeYd;
const pcrGrBlk = () => PCR.gr.blkS;
function pcrGrMark(id, k) {   // one plus or minus for this play: into the game's grade and trust
  const G = pcr.g, R = PCR.gr, M = R.marks[pcr.pos], m = id && M && M[id]; if (!m || !G || pcr.col || !pcrGameOn()) return;
  const st = pcrCoachStyle(season.team), sub = m[0], pr = pcrGrPr(), w = 2 * (R.kind[sub] === 'pr' ? pr : 1 - pr);
  let v = m[1] * (k == null ? 1 : k); if (v < 0) v *= pcrGrMinus(st); if (R.lean[st.lean][pcr.pos] === sub) v *= R.leanK;
  const gr = G.gr || (G.gr = { v: 0, a: 0, sub: {} }), s = gr.sub[sub] || (gr.sub[sub] = [0, 0]);
  gr.v += v * w; gr.a += Math.abs(v) * w; s[0] += v; s[1] += Math.abs(v);
  pcrTrust(v * w * R.trustK); grsMark(v * w); pcrPtMark(id);
  if (PCR_JOB_BAD[id]) G.bad = (G.bad || 0) + 1; else if (PCR_JOB_OK[id]) G.good = (G.good || 0) + 1;   // (BY THE BOOK: every assignment right)
}
// a turnover of his (id pick / fum): outside the average, a flat hit on the game's grade of PCR.gr.to.pts (a whole letter: three steps of cut)
// x k = his share of the fault (1, half, 0) x the coach's minus; trust takes the matching hit, the corner rubs the letter out hard in red
function pcrGrTo(id, k) {
  const G = pcr.g, R = PCR.gr; if (!G || pcr.col || !pcrGameOn() || !(k > 0)) return;
  const hit = R.to.pts * k * pcrGrMinus(pcrCoachStyle(season.team)), gr = G.gr || (G.gr = { v: 0, a: 0, sub: {} });
  gr.to = (gr.to || 0) + hit;
  pcrTrust(-hit * R.to.trust); grsMark(-hit, true); pcrPtMark(id);
  G.bad = (G.bad || 0) + 1;
}
const PCR_JOB_OK = { route: 1, blkOk: 1, comp: 1, cfOpen: 1, tight: 1, phase: 1 }, PCR_JOB_BAD = { routeBad: 1, blkMiss: 1, blkWrong: 1, sackBad: 1, bust: 1, deep: 1 };
function pcrGrTick(G, r, dt) {   // (every step of a play you are on the field for) what the whistle's marks read: the throw, the route's first point, blocks, a scramble
  if (!G || pcr.col) return;
  if (state === 'pre') { G.grS = 0; G.ptWB = 0; G.ptQB = 0; if (G.grA0 == null) G.grA0 = audiblesLeft; return; }
  if (!r || state === 'done') return;
  if (!G.grS) { G.grS = 1; G.grT0 = clock; G.grX = r.x; G.grY = r.y; G.grRd = Infinity; G.grThT = -1; G.grThS = 0; G.grBT = 0; G.grM = 0; G.grAs = r.assign || null; G.grAD = G.grAs ? Math.hypot(r.x - G.grAs.x, r.y - G.grAs.y) / YD : 0; G.grScr = 0; G.grLtg = (lineToGain - los) / YL;
    G.grHot = hotUsed.size > 0 || (G.grA0 != null && audiblesLeft < G.grA0) ? 1 : 0; G.grA0 = null; }
  if (state === 'flight') G.grFx = ball.x;   // (the last flight spot = the catch point)
  if (G.grThT < 0 && state === 'flight') { G.grBx = ball.x; G.grMiss = ball.miss || 0; G.grThT = clock - G.grT0; G.grThS = tgt ? pcrGrSep(tgt) : 0; if (G.cf === runPid && G.cfSep < 0) G.cfSep = pcrGrSep(r); if (pcrMain('ROUTE')) pcrPtThrowNote(r); }
  if (G.grThT < 0 && !isRunPlay && r.path && r.path.length) { const q = Math.hypot(r.x - r.path[0][0], r.y - r.path[0][1]); if (q < G.grRd) G.grRd = q; }
  if (pcrMain('THROW')) { if (state === 'run' && runner === r) G.grScr = 1; return; }
  pcrPtTick(G, r); if (pcrMain('CARRY')) pcrRbGrTick(G, r, dt);
  if (isRunPlay && r !== runner) { let hit = false; for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.blockers && d.blockers.indexOf(r) >= 0) { G.grM |= 1 << i; hit = true; } } if (hit) G.grBT += dt; }
}
function pcrGrPlay(L) {   // (pcrTally) this play's marks
  const G = pcr.g, R = PCR.gr, K = R.keys[pcr.pos]; if (!G || !K) return;
  const T = G.grL || (G.grL = {}), n = k => (L[k] || 0) - (T[k] || 0), mk = pcrGrMark, live = G.grS && !pcr.col; G.grS = 0;
  if (live && pcrMain('THROW')) {
    const wild = n('pi') > 0 || (G.grThT >= 0 && !n('pc') && !n('pt') && !!tgt && Math.hypot(ball.x - tgt.x, ball.y - tgt.y) > R.missYd * YD);   // (picked, or far off its man: the read earns nothing)
    const caught = n('pc') > 0, dropped = !caught && !n('pi') && ball.text === 'Dropped!';   // (a catch is never marked down for who was on him; a drop marks nothing against him)
    if (G.grThT >= 0 && !wild) { mk(G.grThS >= pcrGrOpen() ? 'open' : G.grThS < R.covYd && !caught && !dropped ? 'cov' : null); mk('clean'); }
    else if (G.grThT >= 0 && G.grThS < R.covYd && !caught) mk('cov');
    if (n('sq') > 0 && clock - G.grT0 >= R.sackS) mk('sackBad');
    if (G.grScr) { const yd = n('cy'); mk(n('ct') > 0 ? 'scrTd' : yd >= R.scrGood || yd >= G.grLtg ? 'scrGain' : yd < R.scrBad ? 'scramble' : null); }
    { const A = R.air, air = Math.max(0, ((G.grFx || 0) - (G.grBx || 0)) / YL), yac = Math.max(0, n('py') - air);
      const room = G.grThS >= pcrGrOpen() ? 1 : G.grThS >= R.covYd ? A.tight : A.covered, acc = 1 - A.missCut * Math.min(1, (G.grMiss || 0) / (A.missYd * YD));
      for (let i = n('pc'); i > 0; i--) mk('comp', Math.min(A.max, A.base + A.perYd * (air + A.yacK * yac)) * room * acc);
      for (let i = n('pt'); i > 0; i--) mk('td', Math.min(R.tdLen.max, R.tdLen.base + Math.max(0, n('py')) / R.tdLen.yd)); }
    const heave = (game.quarter === 2 || game.quarter >= 4) && game.secs <= R.to.heaveS;   // (a heave at the end of a half: nothing; a pick off a tip or his receiver's hands: half)
    for (let i = n('pi'); i > 0; i--) { const k = heave ? 0 : ball.tipped || ball.text === 'Dropped!' ? R.to.half : 1; pcrGrTo('pick', k); if (k >= 1) mk('pickAcc'); }
    if (G.grThT >= 0 && !n('pc') && !n('pi') && !heave && ball.text !== 'Dropped!' && !(G.call && G.call.spike)) mk(ball.text === 'Dropped the pick!' ? 'dropPick' : 'inc');
    for (let i = n('fm'); i > 0; i--) pcrGrTo('fum', ball.blindStrip ? 0 : 1);   // (stripped from his blind side: not his)
    if (G.grHot && (n('py') + n('cy') >= R.audYd || n('pt') + n('ct') > 0)) mk('cmd');
  } else if (live && pcrMain('ROUTE')) {
    const r = pcrMineR(); pcrPtCtx(G, r);
    if (r && isRunPlay && r !== runner) {
      const as = G.grAs, ai = !as ? -1 : dl.indexOf(as) >= 0 ? dl.indexOf(as) : back7.indexOf(as) >= 0 ? dl.length + back7.indexOf(as) : -1;
      const reach = clock - G.grT0 >= R.blkMinS + G.grAD / R.routeV;   // (had the time to get to his man: no minus for a block he couldn't reach)
      if (!G.grM) { if (reach) mk('blkMiss'); }
      else { let b = 0; for (let m = G.grM; m; m &= m - 1) b++; mk(ai < 0 || (G.grM >> ai) & 1 ? 'blkOk' : reach ? 'blkWrong' : null); if (G.grBT >= pcrGrBlk()) mk('blkEff'); if (b >= 2) mk('multi'); }
      for (let i = 0; i < dl.length + back7.length; i++) { const d = i < dl.length ? dl[i] : back7[i - dl.length]; if (d.flat && d.flat.t >= G.grT0 && d.pancakeTried && d.pancakeTried.has(r)) mk('pancake'); }
    } else if (r && !isRunPlay && r.path && r.path.length) {
      const t = G.grThT >= 0 ? G.grThT : clock - G.grT0, need = Math.hypot(G.grX - r.path[0][0], G.grY - r.path[0][1]) / YD / R.routeV + R.routeSlack;
      if (G.grRd <= pcrGrRoute() * YD) mk('route'); else if (t >= need && G.grRd > R.routeBad * YD) mk('routeBad');
    }
    if (G.cf === runPid && G.cfSep < 0 && r) G.cfSep = pcrGrSep(r);
    if (G.cf === runPid) mk(G.cfSep >= pcrGrOpen() ? 'cfOpen' : G.cfSep < R.covYd ? 'cfCov' : null);
    for (let i = n('rc'); i > 0; i--) mk('catch'); for (let i = n('rt'); i > 0; i--) mk('td'); for (let i = n('dr'); i > 0; i--) mk('drop'); for (let i = n('fm'); i > 0; i--) pcrGrTo('fum', 1);
    if (n('dr') > 0 && ball.picked && ball.text === 'Dropped!') pcrGrTo('pick', R.to.half);   // (his drop turned into a pick: half)
  } else if (live && pcrMain('CARRY')) pcrRbGrPlay(G, L, n, mk);
  else if (live && pcrMain('COVER')) pcrDbGrPlay(G, n, mk);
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
  const cv = (p - R.expect[me && pcrStarts(me) ? 0 : 1] - pcrCoachStyle(season.team).ex * R.styleK) * R.curveK;
  pcrTrust(pcr.pos === 'DB' && p >= R.dbTrustFloor ? Math.max(0, cv) : cv);
  A.sum += p; A.n++; pcr.grLast = { p, l: pcrGrLetter(p), sub: gr.sub }; if (me) pcrBatGrade(p, me);   // (the last graded game, for the screens)
}
// --- career grade corner
// the live game's grade in the field's top right corner, always up (the starting grade until the first mark). A whistle that marked you plays a show: one arrow for the play's net (none when it nets 0), then the letter if it changed (old one erased, new one penciled)
// GRS = the show record, set in the step (grsMark collects a play's marks unseen, grsPlay at the whistle starts the show, grsTick from update), only read by grsDraw. Not saved: a new pcr.g starts blank
const GRS_T = { r: 40, mx: 14, my: 60, arrow: 1.0, flash: 5, flashCol: '255,226,110', erase: 0.4, write: 0.55, hold: 1.4, fade: 0.5, vol: 0.35, ms: 520, font: 'bold 50px monospace', wob: 1.2, ring: '#c0392b',
  hard: { k: 2.2, vol: 0.6, col: 'rgba(192,57,43,0.75)' },   // a turnover's rub-out: k x the scrub's shake and size, red
  up: '#2e8b57', dn: '#c0392b', ink: { A: '#2e7d4f', B: '#2e7d4f', C: '#8a6d00', D: '#b03030', F: '#b03030' } };   // r = the paper's half size, my = below the TIMEOUT / REPLAY row (TOP_BAR + 12 .. + 50); times in s
const GRS = { g: null, q: new Int8Array(1), note: false, n: 0, t: -1, from: '', to: '', cur: '', s: 0, hard: false, net: 0, pend: false, hardP: false, sum: 0, at: -1 };   // q = the show's arrow (1 / -1, n = 0 or 1), cur = the letter last written, s = cues played (1 eraser, 2 pencil), hard = a turnover's red scrub; net / pend / hardP = the play's marks so far, unseen; sum / at = the running show's net and the step it started on
const grsStart = () => pcrGrLetter(pcrGrPct(0, 0));   // (no mark yet: the grade he starts a game on)
function grsLetter() { const G = pcr.g; return !G ? '' : pcrGrHas(G.gr) ? pcrGrLetter(pcrGrNow(G.gr)) : grsStart(); }
function grsNew() { const S = GRS; if (S.g !== pcr.g) { S.g = pcr.g; S.cur = grsStart(); S.t = -1; S.net = 0; S.pend = false; S.hardP = false; S.note = false; } }
function grsMark(v, hard) {   // (pcrGrMark, pcrGrTo, pcrDbBig) one weighted mark of this play, held for the whistle
  const S = GRS; grsNew(); S.net += v; S.pend = true; if (hard) S.hardP = true;
}
function grsPlay() {   // (pcrTally, a 4th down / try call's mark) the whistle: one show for the play's net; a second call in the same step joins it
  const S = GRS; grsNew(); if (!S.pend) return;
  if (pcr.col) { S.net = 0; S.pend = false; S.hardP = false; return; }   // (a college drive is not graded on screen)
  if (pcrSeen('gradeHow')) S.note = true;   // (his first graded NFL play: the note under the corner, up until the next snap)
  const join = S.t >= 0 && S.at === clock, sum = (join ? S.sum : 0) + S.net, hard = (join && S.hard) || S.hardP;
  S.net = 0; S.pend = false; S.hardP = false;
  if (!join) { if (S.t >= 0) S.cur = S.to; S.from = S.cur; }
  S.to = grsLetter(); S.sum = sum; S.hard = hard;
  S.n = Math.abs(sum) > 1e-9 ? 1 : 0; S.q[0] = sum > 0 ? 1 : -1;
  if (!S.n && S.from === S.to) { S.cur = S.to; S.t = -1; return; }   // (nets 0, same letter: no show)
  S.t = 0; S.s = 0; S.at = clock;
}
function grsEnd() { const T = GRS_T, S = GRS, A = S.n * T.arrow; return S.from === S.to ? A : A + (S.from ? T.erase : 0) + T.write + T.hold + T.fade; }
function grsTick(dt) {   // (update, every step while a show runs) its clock and its two cues
  const S = GRS, T = GRS_T;
  if (S.note && state !== 'done' && state !== 'pre') S.note = false;
  if (S.t < 0) return;
  if (S.g !== pcr.g || (state !== 'done' && state !== 'pre')) { S.cur = S.to; S.t = -1; return; }   // (a snap or a new game ends it)
  S.t += dt; const A = S.n * T.arrow;
  if (S.from !== S.to) {
    if (S.s < 1 && S.from && S.t >= A) { S.s = 1; sndRec('eraser', S.hard ? T.hard.vol : T.vol, { ms: T.ms, fade: 160 }); }
    if (S.s < 2 && S.t >= A + (S.from ? T.erase : 0)) { S.s = 2; sndRec('pencil', T.vol, { ms: T.ms, fade: 160, at: sndRnd() * SND_USE.penAt }); }
  }
  if (S.t >= grsEnd()) { S.cur = S.to; S.t = -1; }
}
function grsPaper(cx, cy) { ctx.fillStyle = 'rgba(255,253,244,0.8)'; ctx.beginPath(); ctx.ellipse(cx, cy, GRS_T.r - 2, GRS_T.r * 0.9 - 2, 0, 0, Math.PI * 2); ctx.fill(); }   // (a little paper under the letter, so it reads over the grass)
function grsText(L, cx, cy) { ctx.font = GRS_T.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = GRS_T.ink[L[0]] || '#333'; ctx.fillText(L, cx, cy + 2); }
function grsDraw() {   // (draw(), after the scoreboard) never in a replay, a reel or paused
  const S = GRS, T = GRS_T; if (!pcrGameOn() || pcr.col || (rec && rec.replaying) || hl || reelOn() || paused) return;
  const r = T.r, cx = W - TOP_PAD - T.mx - r, cy = TOP_BAR + T.my + r;
  if (S.note && state === 'pre') grsNote(cx - r, cy);
  if (S.t < 0) { const L = grsLetter(); if (!L) return; ctx.save(); grsPaper(cx, cy); grsText(L, cx, cy); ctx.restore(); return; }   // (no mark showing: the grade stays up, still)
  const t = S.t, A = S.n * T.arrow, ch = S.from !== S.to;
  const e0 = A, w0 = A + (S.from ? T.erase : 0), h0 = w0 + T.write, f0 = h0 + T.hold;
  let a = 1; if (t < 0.15) a = t / 0.15; if (ch && t > f0) a = Math.max(0, 1 - (t - f0) / T.fade); if (!ch && t > A - 0.15) a = Math.max(0, (A - t) / 0.15);   // (the ring's and the arrows' alpha: the paper and the letter stay)
  ctx.save(); grsPaper(cx, cy);
  ctx.fillStyle = `rgba(${T.flashCol},${(0.25 + 0.25 * Math.sin(t * T.flash * Math.PI * 2)) * a})`; ctx.beginPath(); ctx.ellipse(cx, cy, r - 2, r * 0.9 - 2, 0, 0, Math.PI * 2); ctx.fill();   // (the grade flashes for as long as a mark shows)
  ctx.globalAlpha = a; ctx.strokeStyle = t < A ? (S.q[Math.min(S.n - 1, Math.floor(t / T.arrow))] > 0 ? T.up : T.dn) : T.ring; ctx.lineWidth = 3; ctx.lineCap = 'round';   // (a teacher's red pencil circle, no box: two loose loops)
  for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(cx + (Math.random() - 0.5) * T.wob, cy + (Math.random() - 0.5) * T.wob, r - k * 2, r * 0.9 - k * 2, -0.2 + k * 0.15, 0.3 + k * 0.4, 0.3 + k * 0.4 + Math.PI * 2 * (0.95 + k * 0.03)); ctx.stroke(); }
  if (t < A) {   // an arrow a mark
    const i = Math.min(S.n - 1, Math.floor(t / T.arrow)), u = (t - i * T.arrow) / T.arrow, up = S.q[i] > 0, d = up ? -1 : 1, off = (1 - Math.min(1, u * 3)) * 8 * -d;
    ctx.strokeStyle = up ? T.up : T.dn; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const jx = (Math.random() - 0.5) * T.wob, jy = (Math.random() - 0.5) * T.wob;
      ctx.beginPath(); ctx.moveTo(cx + jx, cy - d * 16 + off + jy); ctx.lineTo(cx + jx, cy + d * 4 + off); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx, cy + d * 18 + off); ctx.lineTo(cx - 11, cy + d * 3 + off); ctx.lineTo(cx + 11, cy + d * 3 + off); ctx.closePath(); ctx.fill();
  } else if (ch && S.from && t < w0) {   // the old letter rubbed out
    const u = (t - e0) / T.erase, hk = S.hard ? T.hard.k : 1; ctx.font = T.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 1 - u; ctx.fillStyle = T.ink[S.from[0]] || '#333'; ctx.fillText(S.from, cx + Math.sin(t * 60) * 2 * u * hk, cy + 2);
    ctx.globalAlpha = (S.hard ? 0.8 : 0.5) * Math.sin(u * Math.PI); ctx.fillStyle = S.hard ? T.hard.col : '#d9d4c4'; ctx.fillRect(cx - 26 * (S.hard ? 1.15 : 1) + Math.sin(t * 40 * hk) * 6 * hk, cy - 18, 52 * (S.hard ? 1.15 : 1), 38);   // (a turnover: scrubbed harder, in red)
  } else if (ch && S.to && t < h0) {   // the new one penciled in, left to right
    ctx.globalAlpha = 1; ctx.font = T.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const u = Math.max(0, Math.min(1, (t - w0) / T.write)), tw = ctx.measureText(S.to).width;
    ctx.save(); ctx.beginPath(); ctx.rect(cx - tw / 2 - 4, cy - r, (tw + 8) * u, 2 * r); ctx.clip();
    ctx.fillStyle = T.ink[S.to[0]] || '#333';
    for (let k = 0; k < 2; k++) ctx.fillText(S.to, cx + (Math.random() - 0.5) * T.wob, cy + 2 + (Math.random() - 0.5) * T.wob);
    ctx.restore();
  } else if (S.to) { ctx.globalAlpha = 1; grsText(S.to, cx, cy); }
  ctx.restore();
}
function grsNote(gx, gy) {   // the sticky note under the grade, its arrow at the letter
  const w = ftNoteW(), x = gx - w - 50, y = gy + 26;
  ftNote('Your play grade. Good plays raise it.', x, y);
  ctx.save(); ctx.strokeStyle = GRS_T.ring; ctx.fillStyle = GRS_T.ring; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const x0 = x + w + 4, y0 = y + 30, x1 = gx - 4, y1 = gy + 6, a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 14 * Math.cos(a - 0.45), y1 - 14 * Math.sin(a - 0.45)); ctx.lineTo(x1 - 14 * Math.cos(a + 0.45), y1 - 14 * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// --- career result panel
// the result screen's COACH TRUST panel (drawResults, a Career: in the season tiles' spot): your grade, your spot's subjects, trust from kickoff to now. PCR_RES = the game, set by pcrGameDone
const PCR_RES_T = { barS: 0.9, subs: { WR: ['ROUTES', 'BLOCKING', 'HANDS', 'AWARENESS'], QB: ['READS', 'POCKET', 'ACCURACY', 'COMMAND'], RB: ['VISION', 'PROTECTION', 'RUNNING', 'SECURITY'], DB: ['COVERAGE', 'TECHNIQUE', 'TACKLING', 'BALL'] }, lit: '#d9a21b', stamp: { start: '#2e8b57', bench: '#c0392b' } };   // barS = the bar's move in s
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
function pcrResGrade(P, x, ry) {   // the game's grade, circled, and his spot's subjects beside it (ry = the row's middle)
  const T = PCR_RES_T, gr = !P.out && P.gr;
  if (gr) {
    pcrInkLetter(gr.l, x + 52, ry, 34); ctx.strokeStyle = RES.line; ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.ellipse(x + 52 + k, ry + k * 0.5, 30 - k, 22 + k, -0.08 + k * 0.1, 0, Math.PI * 2); ctx.stroke(); }
    const S = T.subs[pcr.pos] || [];
    for (let i = 0; i < S.length; i++) { const sx = x + 150 + i * 92, s = gr.sub[S[i]];
      ctx.fillStyle = RES.dim; uiText(S[i], sx, ry - 16, 88, 16, 13, 1);
      if (s && s[1] > 0) pcrInkLetter(pcrGrLetter(pcrGrPct(s[0], s[1])), sx, ry + 8, 22); else { ctx.fillStyle = RES.dim; uiText('-', sx, ry + 8, 40, 22, 20, 1); } }
  } else { ctx.fillStyle = RES.dim; uiText(P.out ? 'DID NOT PLAY' : 'NO GRADE', x + 140, ry, 240, 26, 20, 1); }
}
function pcrPoRes(G) {   // (poGameDone) a playoff game's report card for the result screen: its grade only (playoff grades never move trust or the season's average)
  const gr = G && pcrGrHas(G.gr) ? G.gr : null, p = gr ? pcrGrNow(gr) : 0;
  PCR_RES = { po: true, out: !G || G.out, gr: gr ? { p, l: pcrGrLetter(p), sub: gr.sub } : null };
}
function pcrRepCard(x, y, w, h) {   // (the result screen, a Career playoff game: in the momentum graph's spot) REPORT CARD
  resPanel(x, y, w, h, [['REPORT CARD', 16]]);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; pcrResGrade(PCR_RES, x, y + h / 2 + 12); ctx.restore();
}
function pcrResPanel(x, y, w, h) {
  const P = PCR_RES, T = PCR_RES_T, Gs = PCR.game; resPanel(x, y, w, h, [['COACH TRUST', 16]]);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (P.buy && P.buy.length) { ctx.textAlign = 'right'; ctx.fillStyle = '#8a5a00'; uiText(P.buy.map(b => `${b[0]} ${b[1]}`).join('   '), x + w - 12, y + 16, w * 0.62, 16, 12, 1); ctx.textAlign = 'center'; }   // (what each bought thing added this game)
  pcrResGrade(P, x, y + 50);
  // the trust bar: kickoff -> now (flat when you did not play)
  const now = uiNow(); if (P.at == null) P.at = now;
  const u = P.out ? 1 : Math.min(1, (now - P.at) / 1000 / T.barS); if (u < 1) menuMoving = true;
  const e = u * u * (3 - 2 * u), v = P.out ? P.t0 : P.t0 + (P.t1 - P.t0) * e, bx = x + 16, by = y + 76, bw = w - 150;
  pencilBar(bx, by, bw, 18, v / 100, v >= 50 ? 'green' : v >= 30 ? 'yellow' : 'red', 16, 5); pcrTrustTicks(bx, by, bw);
  const TT = pcrPos().trust; for (let i = 1; i < TT.length; i++) if (TT[i].t > v) { const tx = bx + bw * TT[i].t / 100; ctx.strokeStyle = T.lit; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx, by - 6); ctx.lineTo(tx + 1, by + 24); ctx.stroke(); break; }
  const d = P.out ? 0 : Math.sign(Math.round(P.t1 - P.t0));
  if (d) { const ax = bx + bw + 24, ay = by + 9, c = d > 0 ? GRS_T.up : GRS_T.dn; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay + d * 10); ctx.lineTo(ax, ay - d * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, ay - d * 12); ctx.lineTo(ax - 8, ay - d * 1); ctx.lineTo(ax + 8, ay - d * 1); ctx.closePath(); ctx.fill(); }
  if (P.p1 != null && pcrPtLive()) {   // QB TRUST (a QB: his partner receiver's): kickoff -> now, an arrow when it moved
    const p0 = P.p0 != null ? P.p0 : P.p1, q = p0 + (P.p1 - p0) * e, qy = y + 106, lv = pcrPtLv(q);
    ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(pcrPos().ptLbl, bx, qy, 110, 16, 13, 1);
    pencilBar(bx + 116, qy - 6, bw - 116, 12, q / 100, lv >= 3 ? 'green' : lv >= 1 ? 'yellow' : 'red', 12, 6);
    const dq = Math.sign(Math.round(P.p1 - p0));
    if (dq) { const ax = bx + bw + 24, c = dq > 0 ? GRS_T.up : GRS_T.dn; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ax, qy + dq * 7); ctx.lineTo(ax, qy - dq * 1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax, qy - dq * 9); ctx.lineTo(ax - 6, qy - dq * 1); ctx.lineTo(ax + 6, qy - dq * 1); ctx.closePath(); ctx.fill(); }
    ctx.textAlign = 'center';
  }
  if (pcrMain('COVER') && !P.out) { ctx.fillStyle = RES.dim; ctx.textAlign = 'left'; uiText(PCR_DB_REP[pcrDbRepLv()], x + 16, y + h - 8, w * 0.6, 16, 13, 1); ctx.textAlign = 'center'; }   // (a defensive back's reputation, the last row under the trust and partner bars: how much QBs test him)
  // STARTER / BENCHED: trust crossed the coach's line this game
  const st = !P.out && P.t0 <= Gs.startT && P.t1 > Gs.startT ? 'start' : !P.out && P.t0 >= Gs.benchT && P.t1 < Gs.benchT ? 'bench' : null;
  if (st && u >= 1) { ctx.translate(x + w - 62, y + 60); ctx.rotate(-0.18); ctx.strokeStyle = T.stamp[st]; ctx.fillStyle = T.stamp[st]; ctx.lineWidth = 3; ctx.strokeRect(-52, -16, 104, 32);
    uiText(st === 'start' ? 'STARTER' : 'BENCHED', 0, 1, 96, 26, 20, 1); }
  ctx.restore();
}
if (devOn()) DEV.pcrRows();   // (the dev build checks every Career row's ids once at load)
