// --- player card (the player page as one trading card: portrait in a pentagon of his 5 attributes, taped sticky notes, folder tabs).
// Used everywhere except the offseason screens (offDetail: draft / FA / re-sign / trade / Paper Bowl), which keep the old page.
const CARD = { x: 310, y: 92, w: 660, h: 560, cx: 640, cy: 392, r0: 75, r1: 165, u: 4.5,   // card box, pentagon centre, spoke radius at 0 and at 15, portrait scale
  tabY: 625, tabW: 166, tabH: 80, tabGap: 10,   // (tabH = the BACK button's height; they sit in front of the card's bottom edge)   // folder tabs along the bottom edge
  rateY: 488, ageY: 512,   // rating row / age curve, from the card's top
  noteL: { x: 54, y: 104, w: 236, h: 380 }, noteR: { x: 990, y: 132, w: 236, h: 340 }, tilt: 0.03, tip: { x: 340, y: 556, w: 600, h: 40 } };
const CARD_AVG = 0.5;   // an attribute this far above / below the position average is shown green / red
const CARD_KR = { x: 900, y: 80, w: 62, h: 84 }, CARD_HOF = { x: 830, y: 80, w: 62, h: 84 };   // ribbons on the card corner
// what the 5th attribute does (from the A5 tunables); the other attributes use ATTR_HELP
const CARD_HELP5 = {
  QB: { awr: 'Spots blitzes and open receivers, escapes the pocket, throws fewer picks, calls more audibles and hot routes.' },
  WR: { awr: 'Sits down in zones, adjusts to bad balls, gets off the jam, keeps his feet in on sideline catches, stops short of the sticks.' },
  RB: { bal: 'Stumbles less and keeps his speed through jukes and spins.' },
  OL: { spd: 'Top speed and quickness off the snap.' },
  DL: { prs: 'Pass rush: sheds blocks, wins at the snap, hurries the throw, pushes harder on a blitz call.' },
  LB: { cov: 'Stays on his man, reads zones, bites less on double moves, a stickier jam.' },
  K: { poi: 'Poise: big kicks and getting iced.' },
};
CARD_HELP5.TE = CARD_HELP5.WR; CARD_HELP5.CB = CARD_HELP5.S = CARD_HELP5.LB;
const cardHelp = (p, a) => (ATTR_HELP[p.group] || {})[a] || (CARD_HELP5[p.group] || {})[a] || '';
let cardMaxed = false;   // the card's player has nothing left to upgrade (AT PEAK stamp instead of the XP bar's text)
let cardSel = -1, cardSpokes = [], cardPlayer = null, cardAt = 0;   // (cardAt: the paint (UI_LAST) a card was last drawn in, so the press that opened one plays the card sound: btnSndPlay)   // the spoke tapped (its explanation stays up), spoke label boxes (hover / click)
// card extras: COMPARE tab (cycles through his position group's teammates; the other pentagon is laid over his), editable nickname (p.nick is saved with the roster),
// a personality tag and a scouting blurb (both worked out from his ratings and mood each frame: looks only, nothing is saved)
const CARD_NICK = { x: 0, y: 0, w: 220, h: 30 }, CARD_NICK_MAX = 14, CARD_CMP_COL = '#2a62b0';
let cardCmp = null, cardNickOn = false;
const CARD_PERS = { film: 12, strong: 13, fast: 13, young: 23, vet: 31, glue: 80, sour: 25 };   // personality tag cut-offs: an attribute this high, ages, mood this high / low
function cardPersonality(p, own) {
  const r = a => p.raw && p.raw[a] != null ? Math.round(p.raw[a]) : 0, m = own ? moodOf(p) : LEAGUE.morale;
  if (m < CARD_PERS.sour) return 'DISGRUNTLED';
  if (m >= CARD_PERS.glue) return 'LOCKER-ROOM GLUE';
  if (p.age <= CARD_PERS.young) return 'HUNGRY YOUNGSTER';
  if (r('awr') >= CARD_PERS.film) return 'FILM RAT';
  if (r('spd') >= CARD_PERS.fast) return 'FLASHY';
  if (r('str') >= CARD_PERS.strong) return 'WORKHORSE';
  if (p.age >= CARD_PERS.vet) return 'GRIZZLED VET';
  return 'QUIET PRO';
}
function cardNickSet(on) {   // the nickname field opens / closes (the phone keyboard with it)
  const p = cardPlayer; cardNickOn = on;
  kbField('nick', on, () => (p && p.nick) || '', v => { if (p) p.nick = String(v).replace(/[^A-Za-z0-9 '\-.]/g, '').slice(0, CARD_NICK_MAX); }, () => { cardNickSet(false); autosaveSoon(); }, CARD_NICK_MAX);
}
function cardExtrasClick(pt, team, p) {   // COMPARE tab / nickname box; true if taken
  cardNickSet(team === MATCH.you && inBtn(pt, CARD_NICK));
  if (cardNickOn) return true;
  if (!offDetail() && !cardLite() && cardNoteFlip(pt)) return true;
  return false;
}
function nickKey(e) {   // typing his nickname: true if the key was taken
  if (!cardNickOn || !cardPlayer || !results || results.screen !== 'roster') return false;
  const p = cardPlayer;
  if (txtEditKey(e, 'nick', () => p.nick || '', v => { p.nick = v; }, CARD_NICK_MAX, /[^A-Za-z0-9 '\-.]/g)) return true;
  const s = p.nick || '';
  if (e.key === 'Enter' || e.key === 'Escape') { cardNickSet(false); autosaveSoon(); }
  else if (e.key === 'Backspace') p.nick = s.slice(0, -1);
  else if (!e.ctrlKey && !e.metaKey && e.key.length === 1 && /[A-Za-z0-9 '\-.]/.test(e.key) && s.length < CARD_NICK_MAX) p.nick = s + e.key;
  else return false;
  e.preventDefault(); return true;
}
function cardAvgs(group) {   // the league's average of each attribute for a position group
  const sum = {}, n = {};
  for (const list of Object.values(ROSTER)) for (const q of list) if (q.group === group && q.raw) for (const a of ATTRS[group]) if (q.raw[a] != null) { sum[a] = (sum[a] || 0) + q.raw[a]; n[a] = (n[a] || 0) + 1; }
  const o = {}; for (const a of ATTRS[group]) o[a] = n[a] ? sum[a] / n[a] : 8;
  return o;
}
function cardSpokeClick(pt) {
  const i = cardSpokes.findIndex(b => inBtn(pt, b));
  if (i < 0) return false;
  cardSel = cardSel === i ? -1 : i; return true;
}
// the attribute-hit table: HIT button in the card's top right corner opens a paper panel over the pentagon (the XP bar and the
// +1 pops live outside / on top of it): attribute, base, morale, fatigue, injury, final from attrHit, hits red, gains green
let cardHit = false, cardHitOn = false;
const CARD_HIT_BTN = { x: CARD.x + 24, y: CARD.y + 128, w: 84, h: 34 }, HIT_PANEL = { x: CARD.x + 28, y: CARD.y + 172, w: CARD.w - 56, rowH: 32, rights: [0, 0.46, 0.61, 0.75, 0.87, 0.98] };   // rights = right edge (share of the panel width) of each number column
const hitNum = (v, unit) => `${v > 0.005 ? '+' : v < -0.005 ? '-' : ''}${Math.abs(v) < 0.005 ? '0' : Math.abs(v).toFixed(unit ? 2 : 1)}`;
function drawAttrHit(p, INK, DIM) {
  const rows = attrHit(p), P = HIT_PANEL, lim = isLimited(rows.s && rows.s.group ? rows.s : null), h = 52 + (rows.length + 1) * P.rowH + 46 + (lim ? 24 : 0);
  ctx.fillStyle = RES.shade; ctx.fillRect(P.x + 5, P.y + 6, P.w, h);
  ctx.fillStyle = RES.bright; ctx.fillRect(P.x, P.y, P.w, h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(P.x, P.y, P.w, h);
  ctx.textBaseline = 'middle'; ctx.fillStyle = RES.line; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left'; ctx.fillText('ATTRIBUTE HIT', P.x + 16, P.y + 24);
  ctx.font = 'bold 13px monospace'; ctx.fillStyle = RES.dim; ctx.textAlign = 'right'; ctx.fillText('base  >  fatigue  >  injury  >  morale  =  final', P.x + P.w - 16, P.y + 24);
  const col = i => P.x + P.w * P.rights[i], y0 = P.y + 52;
  ctx.font = 'bold 14px monospace'; ctx.fillStyle = RES.dim;
  [['ATTRIBUTE', 0], ['BASE', 1], ['MORALE', 2], ['FATIGUE', 3], ['INJURY', 4], ['FINAL', 5]].forEach(([t, i]) => { ctx.textAlign = i ? 'right' : 'left'; ctx.fillText(t, i ? col(i) : P.x + 16, y0); });
  ctx.fillStyle = RES.dim; ctx.fillRect(P.x + 12, y0 + 16, P.w - 24, 1);
  rows.forEach((r, j) => {
    const y = y0 + (j + 1) * P.rowH;
    ctx.textAlign = 'left'; ctx.font = 'bold 17px monospace'; ctx.fillStyle = INK; ctx.fillText(r.k === 'top' ? 'TOP SPEED (yd/s)' : attrName(p, r.k), P.x + 16, y, P.w * 0.32);
    ctx.textAlign = 'right';
    const d = r.unit ? 2 : 1;
    ctx.font = 'bold 17px monospace'; ctx.fillStyle = INK; ctx.fillText(r.base.toFixed(d), col(1), y);
    [['morale', 2], ['fatigue', 3], ['injury', 4]].forEach(([k, i]) => { const v = r[k]; ctx.fillStyle = v < -0.005 ? MORALE.hit : v > 0.005 ? MORALE.gain : DIM; ctx.fillText(hitNum(v, r.unit), col(i), y); });
    ctx.font = 'bold 19px monospace'; const dv = r.final - r.base; ctx.fillStyle = dv < -0.05 ? MORALE.hit : dv > 0.05 ? MORALE.gain : INK; ctx.fillText(r.final.toFixed(d), col(5), y);
  });
  const sy = y0 + (rows.length + 1) * P.rowH + 24;
  ctx.textAlign = 'left'; ctx.font = 'bold 17px monospace'; const sm = attrSummary(rows), tot = attrHitTotals(rows); ctx.fillStyle = tot.hit < -0.05 ? MORALE.hit : tot.gain > 0.05 ? MORALE.gain : INK; ctx.fillText(sm, P.x + 16, sy);
  const s = rows.s, who = s && s.group ? s : null;
  if (who && lim) { ctx.textAlign = 'left'; ctx.font = 'bold 14px monospace'; ctx.fillStyle = '#8a5a00'; ctx.fillText(`LIMITED: ${Math.round(RECOVERY.limited.ratings * 100)}% ratings, ${Math.round(RECOVERY.limited.speed * 100)}% speed, tires ${RECOVERY.limited.wearK}x faster. REHAB ${Math.round(rehabOf(who) * 100)}%`, P.x + 16, sy + 24, P.w - 32); }
  else if (!moraleOn()) { ctx.textAlign = 'right'; ctx.font = 'bold 14px monospace'; ctx.fillStyle = DIM; ctx.fillText('MORALE IS OFF (settings)', P.x + P.w - 16, sy); }
}
function cardNote(b, tilt, body) {   // a yellow sticky note taped on at the top; body draws in note-local coordinates (0..w, 0..h)
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate(tilt); ctx.translate(-b.w / 2, -b.h / 2);
  ctx.fillStyle = RES.shade; ctx.fillRect(5, 6, b.w, b.h);
  ctx.fillStyle = '#fff3a0'; ctx.fillRect(0, 0, b.w, b.h); ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1.2; ctx.strokeRect(0, 0, b.w, b.h);
  body(b.w, b.h);
  ctx.fillStyle = 'rgba(225,215,175,0.8)'; ctx.fillRect(b.w / 2 - 36, -10, 72, 22); ctx.strokeStyle = 'rgba(120,100,70,0.35)'; ctx.strokeRect(b.w / 2 - 36, -10, 72, 22);   // tape
  ctx.restore();
}
// the notes on TOUCH: the same rows in bigger type, paged when they don't fit (tap the note: next page). CARD_T = px sizes, CARD_PG = this card's pages
const CARD_T = { title: 28, key: 20, val: 24, keyH: 26, lineH: 28, gap: 12, bar: 14, top: 52, foot: 36, pad: 14 };
const CARD_PG = { p: null, L: 0, R: 0, nL: 1, nR: 1 };
function cardStatusRows(p, own, m, cOn) {   // the STATUS note as rows: { k, v, col, bar: [share, tone], tag }
  const R = [];
  if (cOn) R.push({ k: 'CONDITION', v: injLabel(p) || `${conditionLabel(condOf(p))} (${condOf(p)}%)`, bar: own && !p.inj && !GAMEMODE.side ? [condOf(p) / 100, condTone(condOf(p))] : null,
    tag: own && SETTINGS.injuries && !GAMEMODE.side && (p.iron || 0) >= INJURY.ironAt ? `IRON x${p.iron}` : '' });
  if (own && SETTINGS.injuries && !GAMEMODE.side && (p.limited || p.inj)) R.push({ k: p.limited ? 'LIMITED' : 'REHAB', v: `${Math.round(rehabOf(p) * 100)}%`, col: p.limited ? '#8a5a00' : '#c0392b', bar: [rehabOf(p), p.limited ? null : 'red'] });
  R.push({ k: 'MOOD', v: moraleLabel(m), bar: GAMEMODE.side ? null : [m / 100, m >= 80 ? 'green' : m < 25 ? 'red' : null] });
  if (p.ability && unlOn('abil')) R.push({ k: 'ABILITY', v: `${abilName(p.ability)}${{ X: ' (STAR FACTOR)', S: ' (ABILITY)', F: ' (FIT)' }[p.tier] || ''}`, col: p.tier === 'X' ? '#c0392b' : '#8a5a00' });
  else R.push({ k: 'ABILITY', v: 'NONE', dim: true });
  return R;
}
function cardNoteT(side, title, rows, w, h, INK, DIM) {
  const T = CARD_T, S = CARD_PG, mw = w - 2 * T.pad, pages = [[]];
  if (S.p !== cardPlayer) { S.p = cardPlayer; S.L = S.R = 0; }
  ctx.font = `bold ${T.val}px monospace`;
  let y = T.top;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], ls = tourWrap(String(r.v), mw), rh = T.keyH + ls.length * T.lineH + (r.bar ? T.bar + 8 : 0) + T.gap;
    if (y + rh > h - T.foot && pages[pages.length - 1].length) { pages.push([]); y = T.top; }
    pages[pages.length - 1].push([r, ls, y]); y += rh;
  }
  const n = pages.length, pg = Math.min(S[side], n - 1); S[side] = pg; S['n' + side] = n;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.font = `bold ${T.title}px monospace`; ctx.fillText(title, T.pad, 26);
  for (const [r, ls, y0] of pages[pg]) {
    ctx.font = `bold ${T.key}px monospace`; ctx.fillStyle = DIM; ctx.fillText(r.k, T.pad, y0 + T.keyH / 2, mw);
    if (r.tag) { ctx.textAlign = 'right'; ctx.fillStyle = '#2e7d32'; ctx.fillText(r.tag, w - T.pad, y0 + T.keyH / 2); ctx.textAlign = 'left'; }
    ctx.font = `bold ${T.val}px monospace`; ctx.fillStyle = r.dim ? DIM : r.col || INK;
    for (let j = 0; j < ls.length; j++) ctx.fillText(ls[j], T.pad, y0 + T.keyH + T.lineH / 2 + j * T.lineH, mw);
    if (r.bar) pencilBar(T.pad, y0 + T.keyH + ls.length * T.lineH + 4, mw - 8, T.bar, r.bar[0], r.bar[1], 10, 9);
  }
  if (n > 1) { ctx.font = `bold ${T.val}px monospace`; ctx.fillStyle = DIM; ctx.textAlign = 'right'; ctx.fillText(`${pg + 1}/${n}  TAP ▸`, w - T.pad, h - T.foot / 2); ctx.textAlign = 'left'; }
}
function cardNoteFlip(pt) {   // TOUCH: a tap on a paged note turns it (not on the note's ? button)
  if (!TOUCH) return false;
  for (const [sd, b] of [['L', CARD.noteL], ['R', CARD.noteR]]) {
    if (CARD_PG['n' + sd] > 1 && inBtn(pt, b) && !(HELP_BTNS.ability && sd === 'R' && inBtn(pt, HELP_BTNS.ability))) { CARD_PG[sd] = (CARD_PG[sd] + 1) % CARD_PG['n' + sd]; return true; }
  }
  return false;
}
let cardStatsOnly = false;   // a retired player's card (the new-season popup): nothing but STATS and BACK
const RETIRE_FX = { gap: 0.16, drop: 0.38, stamp: 0.2, from: 260 };   // retirement cards: seconds between cards, the drop, the RETIRED stamp; px they fall from
// the BIO note's OUTLOOK row: his development type once a scout / trainer read it (yours), INJURY PRONE for anyone with a history
// the BIO note's RELEASE row (WR / TE): how good his releases are as stars, and his signature release
const cardRelease = p => { if (p.group !== 'WR' && p.group !== 'TE') return []; const n = Math.round(relQAt(p.at, p.group) * 4) + 1, sg = relSig(p.name, p.at, p.group), m = sg && REL_MOVES[sg];
  return [['RELEASE', '★'.repeat(n) + '☆'.repeat(5 - n) + (m ? '  ' + (m.name || sg.toUpperCase()) : '')]]; };
const cardOutlook = (p, own) => { const t = [own && p.devSeen && season && !GAMEMODE.side ? devWord(p) : '', injProne(p) ? 'INJURY PRONE' : ''].filter(Boolean); return t.length ? [['OUTLOOK', t.join(', ')]] : []; };
function drawPlayerCard(team, p, kr) {
  const od = offDetail();   // (offseason screens: the same card for draft / FA / re-sign / trade / Paper Bowl players, their action buttons sit in the right column)
  const C = CARD, own = rosterOwn(team) && !od && !cardStatsOnly, g = p.group, at = ATTRS[g], { main, trim } = sideKit(team, p), INK = '#3b3320', DIM = 'rgba(59,51,32,0.6)';
  if (od) {
    Object.assign(SIGN_BTN, { x: 990, y: 560, w: 236, h: 66 }); Object.assign(DRAFT_SCOUT_BTN, { x: 990, y: 520, w: 236, h: 62 }); Object.assign(DRAFT_PICK_BTN, { x: 990, y: 594, w: 236, h: 66 });
    Object.assign(TR_STATS_BTN, { x: 990, y: 520, w: 236, h: 62 }); Object.assign(TR_GO_BTN, { x: 990, y: 594, w: 236, h: 68 }); Object.assign(PB_STATS_BTN, { x: 60, y: 600, w: 200, h: 70 });
  }
  cardAt = UI_LAST;
  if (cardPlayer !== p) { cardPlayer = p; cardSel = -1; cardCmp = null; if (cardNickOn) cardNickSet(false); cardHit = false; }
  cardHitOn = own && !GAMEMODE.side && !!ATTRS[g] && !!p.at && unlOn('card');   // (the HIT button: your own players)
  ctx.fillStyle = RES.line; ctx.font = 'bold 36px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const title = `${teamFull(team)}`.toUpperCase();
  uiTitle(title, W / 2, 46, 36, undefined, { w: 620 });
  const tw = Math.min(310, ctx.measureText(title).width / 2);
  drawLogo(team, W / 2 - tw - 44, 46, 54); drawLogo(team, W / 2 + tw + 44, 46, 54);

  // the card
  resPanel(C.x, C.y, C.w, C.h, [], RES.bright);
  ctx.strokeStyle = main; ctx.lineWidth = 3; ctx.strokeRect(C.x + 10, C.y + 10, C.w - 20, C.h - 20);
  ctx.lineWidth = 1; ctx.strokeStyle = RES.dim; ctx.strokeRect(C.x + 16, C.y + 16, C.w - 32, C.h - 32);
  pcrFoilDraw(p, C.x, C.y, C.w, C.h);   // (a CAREER player's card foil, baked)
  // nameplate and the position badge
  const np = { x: C.cx - 170, y: C.y + 18, w: 340, h: 42 };
  ctx.fillStyle = main; ctx.fillRect(np.x, np.y, np.w, np.h); ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.strokeRect(np.x + 3, np.y + 3, np.w - 6, np.h - 6);
  ctx.fillStyle = paperInk(main); ctx.textAlign = 'center';
  if (own) { Object.assign(CARD_NICK, np); tapNow(np); }   // (click the nameplate to type a nickname into the title)
  const nm = `${p.num != null ? '#' + p.num + '  ' : ''}${p.name.toUpperCase()}${p.nick || cardNickOn ? ` "${(p.nick || '').toUpperCase()}${cardNickOn && Math.floor(performance.now() / 500) % 2 ? '|' : ''}"` : ''}`; let nf = 22; ctx.font = `bold ${nf}px monospace`;
  while (nf > 12 && ctx.measureText(nm).width > np.w - 24) ctx.font = `bold ${--nf}px monospace`;
  ctx.fillText(nm, C.cx, np.y + np.h / 2 + 1);
  { const tl = pcrTitle(p); if (tl) { ctx.fillStyle = '#8a5a00'; ctx.font = 'italic bold 15px monospace'; ctx.fillText(tl, C.cx, np.y + np.h + 12, np.w); } }   // (a CAREER player's TITLE, pencilled under the plate)
  ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(C.x + 54, C.y + 52, 28, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = main; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = paperInk(trim); ctx.font = 'bold 20px monospace'; ctx.fillText(p.tag, C.x + 54, C.y + 53);
  ctx.fillStyle = RES.dim; if (TOUCH) { ctx.textAlign = 'left'; uiText(POS_NAME[p.tag] || g, C.x + 22, C.y + 96, 190, 28, 15, 1); ctx.textAlign = 'center'; } else uiText(POS_NAME[p.tag] || g, C.x + 54, C.y + 90, 104, 22, 12, 1, undefined, 80);
  // ribbons on the corner: kick returner and Hall of Fame (your own players)
  if (own && !cardLite()) {
    drawBookmark(CARD_KR, p === kr, true);
    if (unlOn('hof')) drawBookmark(CARD_HOF, HOF.some(h => h.p.name === p.name), true, 'HOF');
  }

  // the pentagon: rings, spokes, the position average (dotted), his potential (gold dashes), his ratings (pencil)
  const avg = cardAvgs(g), showPot = (own && unlOn('upg')) || (od && (results.screen === 'fa' || results.screen === 'resign' || (results.screen === 'draft' && !!p.scout))), sp = shownPotential(p), potA = showPot ? potAttrs(p, sp.pts) : null;
  const raw = at.map(a => Math.max(0, Math.min(15, Math.round(p.raw[a])))), ang = i => -Math.PI / 2 + i * 2 * Math.PI / 5;
  const pt = (i, v) => { const r = C.r0 + (C.r1 - C.r0) * v / 15; return [C.cx + Math.cos(ang(i)) * r, C.cy + Math.sin(ang(i)) * r]; };
  const poly = (vals, wob, r) => { ctx.beginPath(); vals.forEach((v, i) => { const [x, y] = pt(i, v); const j = wob ? (r() - 0.5) * wob : 0; i ? ctx.lineTo(x + j, y + j) : ctx.moveTo(x + j, y + j); }); ctx.closePath(); };
  ctx.save(); ctx.strokeStyle = 'rgba(122,134,163,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
  [5, 10, 15].forEach(v => { poly(at.map(() => v)); ctx.stroke(); });
  ctx.setLineDash([]); at.forEach((a, i) => { const [x, y] = pt(i, 15); ctx.beginPath(); ctx.moveTo(C.cx, C.cy); ctx.lineTo(x, y); ctx.stroke(); });
  ctx.restore();
  ctx.save(); ctx.strokeStyle = RES.dim; ctx.lineWidth = 2; ctx.setLineDash([3, 5]); poly(at.map(a => avg[a])); ctx.stroke(); ctx.restore();
  if (potA && at.some(a => potA[a] > Math.round(p.raw[a]))) { ctx.save(); ctx.strokeStyle = '#d9a400'; ctx.lineWidth = 2; ctx.setLineDash([8, 5]); poly(at.map((a, i) => Math.max(raw[i], potA[a]))); ctx.stroke(); ctx.restore(); }
  ctx.save(); poly(raw); ctx.globalAlpha = 0.3; ctx.fillStyle = main; ctx.fill(); ctx.globalAlpha = 1; ctx.clip();
  ctx.strokeStyle = 'rgba(60,60,70,0.28)'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = -C.r1 * 2; k < C.r1 * 2; k += 7) { ctx.moveTo(C.cx + k - C.r1, C.cy + C.r1); ctx.lineTo(C.cx + k + C.r1, C.cy - C.r1); } ctx.stroke(); ctx.restore();
  const raw2 = cardCmp ? at.map(a => Math.max(0, Math.min(15, Math.round(cardCmp.raw[a] || 0)))) : null;   // (compare mode: the other player's pentagon over his)
  if (raw2) { ctx.save(); ctx.strokeStyle = CARD_CMP_COL; ctx.lineWidth = 2.6; ctx.setLineDash([7, 4]); poly(raw2); ctx.stroke(); ctx.restore(); raw2.forEach((v, i) => { const [x, y] = pt(i, v); ctx.fillStyle = CARD_CMP_COL; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); }); }
  const rnd = seeded(p.num * 31 + 7 || 11);
  ctx.save(); ctx.strokeStyle = 'rgba(30,30,45,0.78)'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; poly(raw, 3, rnd); ctx.stroke(); ctx.lineWidth = 1.2; poly(raw, 3, rnd); ctx.stroke(); ctx.restore();
  raw.forEach((v, i) => { const [x, y] = pt(i, v); ctx.fillStyle = 'rgba(30,30,45,0.85)'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); });
  const R = 13.5 * C.u;
  ctx.fillStyle = RES.shade; ctx.beginPath(); ctx.ellipse(C.cx, C.cy + R * 0.98, R * 0.8, 7, 0, 0, Math.PI * 2); ctx.fill();
  drawPortrait(p, C.cx, C.cy + R * 0.98, C.u, team, true);   // (the full page: his yearbook photo)

  // the spokes' labels: name, value out of 15 (green above the position average, red below), the +1 buttons
  const hov = hoverPt && !behindPop() ? hoverPt : null;
  cardSpokes = []; let hovSpoke = -1;
  at.forEach((a, i) => {
    const [px, py] = pt(i, 15), side = i === 0 ? 0 : i <= 2 ? 1 : -1, d = raw[i] - avg[a];
    const lx = side === 0 ? C.cx : px + side * 16, ly = side === 0 ? py - 40 : py;
    const box = { x: side === 0 ? C.cx - 64 : side > 0 ? lx : lx - 140, y: ly - 22, w: side === 0 ? 128 : 140, h: 44 };
    cardSpokes.push(box); if (hov && inBtn(hov, box)) hovSpoke = i;
    ctx.textAlign = side === 0 ? 'center' : side > 0 ? 'left' : 'right'; ctx.textBaseline = 'middle';
    ctx.fillStyle = (hovSpoke === i || cardSel === i) ? RES.line : RES.dim; uiText(attrName(p, a), lx, ly - 11, 150, 22, 16, 1, undefined, 140);
    ctx.font = 'bold 26px monospace'; ctx.fillStyle = d >= CARD_AVG ? '#2e8b57' : d <= -CARD_AVG ? '#c0392b' : RES.line; ctx.fillText(`${raw[i]}/15`, lx, ly + 13);
    if (raw2) {   // his number beside it
      ctx.fillStyle = CARD_CMP_COL; ctx.font = 'bold 26px monospace'; const w22 = ctx.measureText(`${raw[i]}/15`).width; ctx.font = `bold ${TOUCH ? 20 : 13}px monospace`;
      ctx.textAlign = side === 0 ? 'left' : side > 0 ? 'left' : 'right';
      ctx.fillText(`vs ${raw2[i]}`, side === 0 ? lx + w22 / 2 + 6 : side > 0 ? lx + w22 + 6 : lx - w22 - 6, ly + 14);
    }
    if (own && upgOpen(p, a)) {
      const b = upgBtn(i); b.w = 58; b.h = 30; b.y = ly + 13 - 15; b.x = side === 0 ? C.cx + 52 : side > 0 ? lx + 86 : lx - 86 - b.w;
      upgGlowBtn(i); menuBtn(b, '+1', IN_GAME_PAPER.go, 18);
    }
  });
  // one-line help for the hovered / tapped spoke
  const si = hovSpoke >= 0 ? hovSpoke : cardSel, tp = C.tip;
  if (si >= 0) {
    const ls = wrapLines(`${attrName(p, at[si])}: ${cardHelp(p, at[si])}`, 74).slice(0, 2);
    if (potA) ls.unshift(`POTENTIAL ${Math.max(raw[si], potA[at[si]])}/15  (NOW ${raw[si]}/15)`);   // (hover / tap an attribute: how high it can go)
    const th = 4 + ls.length * 18;
    ctx.fillStyle = '#fff3a0'; ctx.fillRect(tp.x, tp.y, tp.w, th); ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 1.2; ctx.strokeRect(tp.x, tp.y, tp.w, th);
    ctx.fillStyle = INK; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left'; ls.forEach((l, k) => ctx.fillText(l, tp.x + 10, tp.y + 14 + k * 18));
  }

  // rating -> potential on one row, AT PEAK stamp
  // stars (rating, with his potential outlined): right side, under the STATUS note and above the XP bar; AT PEAK stamp: left, under the BIO note, above the mentor tags
  const sy = C.noteR.y + C.noteR.h + 26, sSz = 18, sx = C.noteR.x + C.noteR.w / 2 - 4.4 * sSz;
  starsRow(sx, sy, p.stars, sSz);
  if (showPot) {
    potRow(sx, sy, p.stars, sp.stars, sSz);
  }
  cardMaxed = own && upgRoom(p) <= 0 && !(p.upg || 0);   // (nothing left to upgrade: the AT PEAK stamp takes the XP bar's text line)
  if (cardMaxed) {
    ctx.save(); ctx.translate(C.noteR.x + C.noteR.w / 2, C.noteR.y + C.noteR.h + 54); ctx.rotate(-0.06); ctx.strokeStyle = '#c0392b'; ctx.fillStyle = '#c0392b'; ctx.lineWidth = 3;
    ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const sw = ctx.measureText('AT PEAK').width + 20; ctx.strokeRect(-sw / 2, -13, sw, 26); ctx.fillText('AT PEAK', 0, 1); ctx.restore();
  }
  // career pencil: growth, prime, decline, mileage, points lost, rust (dlCardPencil, the player decline screens at the end of this file)
  if (!cardLite()) dlCardPencil(p, C.noteL.x + 12, C.noteL.w - 24, C.noteL.y + C.noteL.h + 16, own);

  // left note: age, size, contract, value
  if (!cardLite()) cardNote(C.noteL, -C.tilt, (w, h) => {
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.font = 'bold 20px monospace'; if (!TOUCH) ctx.fillText('BIO', 16, 24);
    const rows = [['AGE', `${p.age}${g === 'QB' ? `  ${p.hand === 'L' ? 'LEFT' : 'RIGHT'}-HANDED` : ''}`], ['HEIGHT / WEIGHT', `${heightStr(p.ht)}  ${p.wt} LB`], ['CONTRACT', contractStr(p)], ...(unlOn('trade') ? [['TRADE VALUE', valueStr(p)]] : []), ['PERSONALITY', cardPersonality(p, own)], ...cardRelease(p), ...cardOutlook(p, own)];
    if (TOUCH) { cardNoteT('L', 'BIO', rows.map(([k, v]) => ({ k, v })), w, h, INK, DIM); if (own && season && !GAMEMODE.side && !tut && career.prac) pracTagsDraw(p, w - 150, 12, true); return; }
    let y = 52; const tight = rows.length > 6, kv = tight ? 20 : 22, lh = tight ? 18 : 20, gap = tight ? 4 : 14;   // (a seventh row: tighter, so the note still holds them all)
    rows.forEach(([k, v]) => {
      ctx.font = 'bold 14px monospace'; ctx.fillStyle = DIM; ctx.fillText(k, 16, y);
      ctx.font = 'bold 17px monospace'; ctx.fillStyle = INK; const ls = wrapLines(String(v), 20); ls.forEach((l, i) => ctx.fillText(l, 16, y + kv + i * lh, w - 24)); y += kv + ls.length * lh + gap;
    });
    if (own && season && !GAMEMODE.side && !tut && career.prac) pracTagsDraw(p, w - 150, 12, true);   // (FOCUS / MENTOR / MENTOREE / BATTLE WIN: top right of the BIO note)
  });
  if (own && !cardLite()) drawHonors(p, 70, 574, 280, 11, 5);
  // right note: condition, mood, X-Factor
  const m = own ? moodOf(p) : LEAGUE.morale;
  if (!cardLite()) cardNote(C.noteR, C.tilt, (w, h) => {
    const cOn = unlOn('cond') || !!p.inj;   // (CONDITION waits for its unlock; an injury still shows)
    if (TOUCH) { cardNoteT('R', 'STATUS', cardStatusRows(p, own, m, cOn), w, h, INK, DIM); return; }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.font = 'bold 20px monospace'; ctx.fillText('STATUS', 16, 26);
    ctx.font = 'bold 14px monospace'; ctx.fillStyle = DIM; if (cOn) ctx.fillText('CONDITION', 16, 60);
    if (cOn && own && SETTINGS.injuries && !GAMEMODE.side && (p.iron || 0) >= INJURY.ironAt) { ctx.textAlign = 'right'; ctx.fillStyle = '#2e7d32'; ctx.fillText(`IRON MAN x${p.iron}`, w - 18, 60); ctx.textAlign = 'left'; }   // (iron man: cheaper weeks)
    ctx.font = 'bold 17px monospace'; ctx.fillStyle = INK; if (cOn) ctx.fillText(injLabel(p) || `${conditionLabel(condOf(p))} (${condOf(p)}%)`, 16, 83, w - 28);
    if (cOn && own && !p.inj && !GAMEMODE.side) pencilBar(16, 96, w - 36, 16, condOf(p) / 100, condTone(condOf(p)), 10, 9);
    if (own && SETTINGS.injuries && !GAMEMODE.side && (p.limited || p.inj)) {   // rehab: the meter fills each game (LIMITED = back, but slower and quicker to tire until it's full)
      ctx.font = 'bold 13px monospace'; ctx.fillStyle = p.limited ? '#8a5a00' : '#c0392b'; ctx.fillText(`${p.limited ? 'LIMITED' : 'REHAB'}  ${Math.round(rehabOf(p) * 100)}%`, 16, 121, w - 28);
      ctx.fillStyle = 'rgba(59,51,32,0.2)'; ctx.fillRect(16, 127, w - 36, 4); ctx.fillStyle = p.limited ? '#d9a400' : '#c0392b'; ctx.fillRect(16, 127, (w - 36) * rehabOf(p), 4);
    }
    ctx.font = 'bold 14px monospace'; ctx.fillStyle = DIM; ctx.fillText('MOOD', 16, 142);
    ctx.font = 'bold 17px monospace'; ctx.fillStyle = INK; ctx.fillText(moraleLabel(m), 16, 165);
    if (!GAMEMODE.side) pencilBar(16, 178, w - 36, 16, m / 100, m >= 80 ? 'green' : m < 25 ? 'red' : null, 10, 4);
    if (p.ability && unlOn('abil')) {
      ctx.font = 'bold 17px monospace'; ctx.fillStyle = p.tier === 'X' ? '#c0392b' : '#8a5a00';
      wrapLines(`${abilName(p.ability)}${{ X: ' (STAR FACTOR)', S: ' (ABILITY)', F: ' (FIT)' }[p.tier] || ''}`, 19).forEach((l, i) => ctx.fillText(l, 16, 254 + i * 21, w - 28));
    } else { ctx.font = 'bold 17px monospace'; ctx.fillStyle = DIM; ctx.fillText('NONE', 16, 254); }
  });
  if (p.ability && unlOn('abil')) { Object.assign(HELP_ABIL_BTN, { x: C.noteR.x + C.noteR.w - 44, y: C.noteR.y + 12, w: 28, h: 28 }); HELP_BTNS.ability = HELP_ABIL_BTN; drawHelpIcon(HELP_BTNS.ability); } else HELP_BTNS.ability = null;
  Object.assign(HELP_BTNS.attrs, { x: C.x + C.w - 50, y: C.y + 100, w: 28, h: 28 }); drawHelpIcon(HELP_BTNS.attrs);   // (what each attribute does, all five)
  if (own && unlOn('upg')) { drawUpgradeBar(p, C.noteR.x + 8, C.noteR.y + C.noteR.h + 60, C.noteR.w - 16, 26, cardMaxed); drawCardPops(p); }   // (under the right note)
  if (own && results && results.screen === 'roster' && xpcCanBuy()) { coinBox(CARD_COIN.x, CARD_COIN.y, LEAGUE.coins, RES.bright); drawXpcCard(p); }   // (the credits / XP box, and what the XP bank buys him)

  if (cardHitOn && !cardLite()) {   // the attribute-hit table: button in the corner (shows his total hit), the panel when open
    const ht = attrHitTotals(attrHit(p)), hit = ht.hit + ht.gain;   // (the net: red ink when it is a hit overall, btnMatOf reads the sign)
    menuBtn(CARD_HIT_BTN, cardHit ? 'CLOSE' : Math.abs(hit) < 0.05 ? 'HIT' : `HIT ${hit > 0 ? '+' : ''}${hit.toFixed(1)}`, cardHit ? RES.bright : (hit < -0.05 ? '#f3c4bd' : '#ecd8a0'), 15);
    if (cardHit) drawAttrHit(p, INK, DIM);
  }
  // folder tabs along the bottom edge: STATS, BENCH, DROP, TRADE
  const onTrade = !!results && results.screen === 'trade', tabs = od ? [] : [[STATS_BTN, 'STATS', RES.bright]];
  if (onTrade) menuBtn(TR_STATS_BTN, 'STATS', RES.bright, 22);
  if (!od && own && results && results.screen === 'roster' && xpcCanBuy() && unlOn('shop')) tabs.push([XPC_ONE_BTN, 'UPGRADE', IN_GAME_PAPER.go]);   // (the one UPGRADE tab beside STATS: xpcOneOpen)
  if (od) offDetailExtras(team, p);
  if (own && benchable(p)) {   // BENCH (starters; BENCHED again puts him back) and PROMOTE TO WR1 etc. (anyone below the top of his position)
    const dn = depthNo(team, p);
    if (unlOn('bench') && (p.benchNext || startersOf(team).has(p))) tabs.push([BENCH_BTN, p.benchNext ? 'BENCHED' : 'BENCH', p.benchNext ? SEL : RES.bright]);
    if (unlPromo() && !p.benchNext && dn > 1) tabs.push([PROMOTE_BTN, `PROMOTE\nTO ${p.group}${dn - 1}`, RES.bright]);
  }
  if (own && !GAMEMODE.side && !dcg && unlDrop()) tabs.push([DROP_BTN, 'DROP', RES.bright]);
  if (own && !GAMEMODE.side && season && !dcg && unlOn('trade')) tabs.push([TRADE_BTN, 'SHOP HIM', RES.bright]);
  const tw0 = tabs.length * C.tabW + (tabs.length - 1) * C.tabGap, x0 = C.cx - tw0 / 2;   // (the back arrow stays home at BACK_X; the tabs centre under the card on their own)
  tabs.forEach(([b, label, bg], i) => { Object.assign(b, { x: x0 + i * (C.tabW + C.tabGap), y: C.tabY, w: C.tabW, h: C.tabH }); menuBtn(b, label, bg === SEL || bg === IN_GAME_PAPER.go ? bg : '#ecd8a0', label.includes('\n') ? 17 : 24); });
  HELP_BTNS.bench = unlPromo() || unlOn('drop') ? HELP_BENCH_BTN : null;   // (the BENCH / DROP tips come with those buttons)
  if (HELP_BTNS.bench) drawHelpIcon(HELP_BTNS.bench);
  tipCtx = { team, p, own, bench: own && benchable(p), drop: own && !GAMEMODE.side };
  if (!od && !cardStatsOnly) ROSTER_ARROWS.forEach((b, i) => menuBtn(b, i ? '▸' : '◂', RES.bright, 30));
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function drawCardPops(p) {   // an upgrade just spent: a flash on the spoke's label and a floating +1
  const now = performance.now();
  for (let j = UPG_POPS.length - 1; j >= 0; j--) {
    const u = UPG_POPS[j], t = (now - u.at) / 1000;
    if (u.p !== p || t > 2) { UPG_POPS.splice(j, 1); continue; }
    const box = cardSpokes[u.i]; if (!box) continue;
    if (t < UPG_FX.pop) { const k = t / UPG_FX.pop; ctx.fillStyle = `rgba(120,240,150,${0.7 * (1 - k)})`; ctx.fillRect(box.x - 4, box.y - 4, box.w + 8, box.h + 8); }
    if (t < UPG_FX.float) {
      const k = t / UPG_FX.float, e = 1 - (1 - k) * (1 - k);
      ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${Math.round(26 + 8 * (1 - k))}px monospace`; ctx.lineWidth = 4; ctx.strokeStyle = '#fffdf4'; ctx.fillStyle = '#2e8b57';
      ctx.strokeText('+1', box.x + box.w / 2, box.y + box.h / 2 - UPG_FX.rise * e); ctx.fillText('+1', box.x + box.w / 2, box.y + box.h / 2 - UPG_FX.rise * e); ctx.restore();
    }
  }
}
function drawPlayerPage(team, p, kr) {
  drawPlayerCard(team, p, kr);   // (every player page is the card now)
}

// --- the stats page (STATS on a player page): GAME (every game of his career, arrows step through them), SEASON (arrows = seasons), CAREER
// (totals and the last seasons). Columns depend on the position group (a QB's INT THROWN, a defender's INTS CAUGHT).
const PST_COLS = (() => {
  // (the first 8 columns of each group are the SEASONS table; the page shows them all as tiles: more than 8 shrink the tiles)
  const gp = ['GP', xgp], gs = ['GS', 'gs'], sn = ['SNAPS', 'sn'], fum = [['FUMBLES', 'fm'], ['FUM LOST', 'fl']];
  const av = grp => ['AV', g => xAV(g, grp)], gr = grp => ['GRADE', g => xGrade(g, grp).toFixed(1)];
  const ret = [['KR NO/YDS', g => `${g.kn}/${g.ky}`], ['KR LONG/TD', g => `${g.kl}/${g.kt}`], ['PR NO/YDS', g => `${g.un}/${g.uy}`], ['PR LONG/TD', g => `${g.ul}/${g.ut}`], ['FAIR CATCH', 'fc']];
  const ctr = ['QB HITS', 'qh'], hur = ['HURRIES', 'hu'], prs = ['PRESSURES', g => g.sk + g.qh + g.hu];
  const tkl = [['TACKLES', g => g.tk + g.ta], ['SOLO', 'tk'], ['ASSISTS', 'ta'], ['TFL', 'tfl'], ['MISSED TKL', 'mtk'], ['MISSED TKL %', g => xpct(g.mtk, g.tk + g.ta + g.mtk)]];
  const turn = [['FORCED FUM', 'ff'], ['FUM REC', 'fr'], ['DEF TD', 'dt']];
  const qbs = [['CMP/ATT', g => `${g.pc}/${g.pa}`], ['CMP %', g => xpct(g.pc, g.pa)], ['PASS YDS', 'py'], ['PASS TD', 'pt'], ['INT THROWN', 'pi'], ['Y/A', g => xrate(g.py, g.pa)], ['LONG', 'lp'], ['RATING', g => xrating(g.pa, g.pc, g.py, g.pt, g.pi)],
    ['QBR', g => g.pa + g.sq ? xclamp(50 + (xanya(g) - 6.2) * 13, 0, 100).toFixed(1) : '-'], ['ANY/A', g => g.pa + g.sq ? xanya(g).toFixed(2) : '-'], ['AIR YDS', g => Math.round(g.ay)], ['CMP % OVER EXP', g => g.pa ? ((g.pc - g.xc) / g.pa * 100).toFixed(1) + '%' : '-'],
    ['TIMES SACKED', 'sq'], ['SACK YDS', 'sy'], ...fum, ['TIMES HIT', 'th'], ['PRESSURE %', g => xpct(g.pu, g.db)], ['CARRIES', 'ca'], ['RUSH YDS', 'cy'], ['RUSH TD', 'ct'], ['SCRAMBLES', 'sc'],
    ['3RD DOWN %', g => xpct(g.t3c, g.t3a)], ['RZ TD %', g => xpct(g.rzd, g.rzt)], ['4Q COMEBACKS', 'qc'], ['GAME-WIN DRIVES', 'gw'], gp, gs, sn, av('QB')];
  const rbs = [['CARRIES', 'ca'], ['RUSH YDS', 'cy'], ['YDS/CARRY', g => xrate(g.cy, g.ca)], ['RUSH TD', 'ct'], ['LONG RUN', 'lr'], ['20+ RUNS', 'r20'], ['TARGETS', 'tg'], ['CATCHES', 'rc'], ['REC YDS', 'ry'], ['REC TD', 'rt'], ['YAC', 'yac'],
    ['YDS AFTER CONTACT', 'yc'], ['MISSED TKL FORCED', 'mtf'], ['RUSH YDS OVER EXP', g => g.ca ? (g.cy - RYOE_BASE * g.ca).toFixed(1) : '-'], ['SUCCESS %', g => xpct(g.ok, g.on)], ...fum, ...ret, gp, gs, sn, av('RB')];
  const rec = [['TARGETS', 'tg'], ['CATCHES', 'rc'], ['CATCH %', g => xpct(g.rc, g.tg)], ['REC YDS', 'ry'], ['YDS/REC', g => xrate(g.ry, g.rc)], ['REC TD', 'rt'], ['LONG', 'lc'], ['YAC', 'yac'], ['AIR YDS', g => Math.round(g.ay)],
    ['ADOT', g => xrate(g.ay, g.tg)], ['SEPARATION', g => g.spn ? (g.sep / g.spn).toFixed(1) + ' yd' : '-'], ['YDS/ROUTE', g => xrate(g.ry, g.rr, 2)], ['DROPS', 'dr'], ['CONTESTED', 'cc'], ['END-AROUND ATT', 'ca'], ['SUCCESS %', g => xpct(g.ok, g.on)], ...fum];
  const wrs = [...rec, ['KR NO/YDS', g => `${g.kn}/${g.ky}`], ['PR NO/YDS', g => `${g.un}/${g.uy}`], ['SLOT SNAPS', 'ss'], gp, gs, sn, av('WR')];
  const tes = [...rec, ['RUN BLOCK GRADE', g => xclamp(35 + 60 * (g.rbn ? g.rbw / g.rbn : 0.5), 25, 95).toFixed(1)], ['PASS BLOCK GRADE', g => xclamp(35 + 60 * (g.pbn ? (g.pbn - g.pr) / g.pbn : 0.8), 25, 95).toFixed(1)], ['INLINE SNAPS', 'si'], ['SLOT SNAPS', 'ss'], ['PANCAKES', 'pk'], gp, gs, sn, av('TE')];
  const ols = [['SACKS ALLOWED', 'sa'], ['QB HITS ALLOWED', 'qa'], ['HURRIES ALLOWED', 'ha'], ['PRESSURES ALLOWED', 'pr'], ['PASS BLOCK WIN %', g => xpct(g.pbn - g.pr, g.pbn)], ['RUN BLOCK WIN %', g => xpct(g.rbw, g.rbn)], ['PANCAKES', 'pk'], ['GRADE', g => xGrade(g, 'OL').toFixed(1)],
    ['RUN BLOCK GRADE', g => xclamp(30 + 65 * (g.rbn ? g.rbw / g.rbn : 0.55), 25, 95).toFixed(1)], ['PASS BLOCK GRADE', g => xclamp(30 + 65 * (g.pbn ? (g.pbn - g.pr) / g.pbn : 0.85), 25, 95).toFixed(1)], gp, gs, sn, av('OL')];
  const dls = [['SACKS', 'sk'], ctr, hur, prs, ['PASS RUSH WIN %', g => xpct(g.prw, g.prn)], ...tkl, ['RUN STOPS', 'rs'], ...turn, ['PASS DEF', 'pd'], ['BATTED PASSES', 'bat'], ['BLOCKED KICKS', 'bk'], gr('DL'), gp, gs, sn, av('DL')];
  const cov = [['TARGETS', 'ctg'], ['COMP % ALLOWED', g => xpct(g.crc, g.ctg)], ['YDS ALLOWED', 'cyd']];
  const lbs = [...tkl, ['SACKS', 'sk'], ctr, prs, ['PASS DEF', 'pd'], ['INTS', 'ic'], ...cov, ...turn, gr('LB'), gp, gs, sn, av('LB')];
  const dbs = grp => [['INTS', 'ic'], ['INT RET YDS', 'icy'], ['PASS DEF', 'pd'], ['TARGETS', 'ctg'], ['REC ALLOWED', 'crc'], ['YDS ALLOWED', 'cyd'], ['TD ALLOWED', 'ctd'], ['RATING ALLOWED', g => g.ctg ? xrating(g.ctg, g.crc, g.cyd, g.ctd, g.ic) : '-'],
    ['YDS/COV SNAP', g => xrate(g.cyd, g.cs, 2)], ...tkl, ...(grp === 'S' ? [['RUN SUPPORT TKL', 'rsp'], ['BLITZ SACKS', 'bs']] : []), ...turn, ['KR NO/YDS', g => `${g.kn}/${g.ky}`], ['PR NO/YDS', g => `${g.un}/${g.uy}`], gr(grp), gp, gs, sn, av(grp)];
  const ks = [['FIELD GOALS', g => `${g.fg}/${g.fa}`], ['FG %', g => xpct(g.fg, g.fa)], ['LONG FG', 'fgl'], ['0-29 YDS', g => `${g.m1}/${g.a1}`], ['30-39 YDS', g => `${g.m2}/${g.a2}`], ['40-49 YDS', g => `${g.m3}/${g.a3}`], ['50+ YDS', g => `${g.m4}/${g.a4}`],
    ['EXTRA POINTS', g => `${g.xp}/${g.xa}`], ['XP %', g => xpct(g.xp, g.xa)], ['POINTS', g => 3 * g.fg + g.xp], ['KICKOFFS', 'ko'], ['TOUCHBACK %', g => xpct(g.kot, g.ko)], ['KICKOFF AVG', g => xrate(g.kod, g.ko)], ['ONSIDE REC', 'kor'],
    ['PUNTS', 'pn'], ['GROSS AVG', g => xrate(g.pg, g.pn)], ['NET AVG', g => xrate(g.pnet, g.pn)], ['LONG PUNT', 'pl'], ['INSIDE 20', 'i20'], ['PUNT TOUCHBACKS', 'ptb'], ['FAIR CATCHES', 'pfc'], ['RET YDS ALLOWED', 'pry'], ['BLOCKED PUNTS', 'pbk'], ['HANG TIME', g => g.pn ? (g.hang / g.pn).toFixed(2) + 's' : '-'], gp, gs, av('K')];
  return { QB: qbs, RB: rbs, WR: wrs, TE: tes, DL: dls, LB: lbs, CB: dbs('CB'), S: dbs('S'), OL: ols, K: ks };
})();
// BASIC stats are the page's default (the box-score numbers); ADVANCED = every other column of the group (the SV_MODE button switches)
const PST_BASIC = (() => {
  const tk = ['TACKLES', 'SOLO', 'ASSISTS', 'TFL', 'FORCED FUM', 'FUM REC', 'DEF TD'], rc = ['TARGETS', 'CATCHES', 'CATCH %', 'REC YDS', 'YDS/REC', 'REC TD', 'LONG', 'FUMBLES'], gg = ['GP', 'GS'];
  return { QB: ['CMP/ATT', 'CMP %', 'PASS YDS', 'PASS TD', 'INT THROWN', 'Y/A', 'LONG', 'RATING', 'TIMES SACKED', 'CARRIES', 'RUSH YDS', 'RUSH TD', 'FUMBLES', ...gg],
    RB: ['CARRIES', 'RUSH YDS', 'YDS/CARRY', 'RUSH TD', 'LONG RUN', 'TARGETS', 'CATCHES', 'REC YDS', 'REC TD', 'FUMBLES', 'FUM LOST', ...gg], WR: [...rc, ...gg], TE: [...rc, ...gg],
    DL: ['SACKS', ...tk, 'PASS DEF', ...gg], LB: ['SACKS', ...tk, 'PASS DEF', 'INTS', ...gg], CB: ['INTS', 'PASS DEF', ...tk, ...gg], S: ['INTS', 'PASS DEF', ...tk, ...gg],
    OL: ['SACKS ALLOWED', 'PANCAKES', ...gg], K: ['FIELD GOALS', 'FG %', 'LONG FG', 'EXTRA POINTS', 'XP %', 'POINTS', 'PUNTS', 'GROSS AVG', 'NET AVG', 'LONG PUNT', 'GP'] };
})();
function statCols(group, mode) {
  const all = PST_COLS[group] || [], b = new Set(PST_BASIC[group] || []), basic = all.filter(c => b.has(c[0])), adv = all.filter(c => !b.has(c[0]));
  return mode === 'adv' ? (adv.length ? adv : all) : (basic.length ? basic : all);
}
const SV_MODE = { x: 540, y: 620, w: 200, h: 56 };
const statStr = v => v == null || v !== v ? '0' : String(v);   // (a missing or NaN stat reads 0, never "undefined")
let statsView = null;   // { p, team, from: 'roster' | 'hof', tab: 'game' | 'season' | 'career', gi: game index, si: season index }
const SV_TABS = [['game', 'GAME'], ['season', 'SEASON'], ['career', 'CAREER'], ['log', 'SUMMARY']].map(([t, l], i) => ({ t, l, x: 190 + i * 250, y: 66, w: 230, h: 54 }));
const SV_ARROWS = [{ x: 12, y: 330, w: 46, h: 90 }, { x: W - 58, y: 330, w: 46, h: 90 }];
const STATS_BTN = { x: 468, y: 614, w: 176, h: 68 };   // (the same 16 px gap as BENCH / DROP / TRADE)
const pstSeasons = gs => { const m = new Map(); for (const g of gs) { const k = g.yr + (g.wk === 'PO' ? ':po' : ''); if (!m.has(k)) m.set(k, { yr: g.yr, po: g.wk === 'PO', list: [] }); m.get(k).list.push(g); } return [...m.values()]; };   // (playoff games are their own entry: the regular season's totals stay clean)
const pstSum = gs => { const t = gs.reduce((s, g) => { for (const k in s) s[k] = PST_MAX.has(k) ? Math.max(s[k], g[k] || 0) : s[k] + (g[k] || 0); return s; }, PST_BLANK()); t.gp = gs.reduce((n, g) => n + (g.gp || 1), 0); return t; };
const pstYear = yr => yearCal ? NFL_START + yr - 1 : `YR ${yr}`;   // (franchise season number -> the NFL year, or "YR n" while the home year box is on coaching years)
const pstSeasonName = (yr, po) => (yr ? `SEASON ${pstYear(yr)}` : 'SCRIMMAGES') + (po ? ' PLAYOFFS' : '');
const pstGameName = g => g.gp ? `${pstYear(g.yr)} SEASON TOTAL (${g.gp} GAMES)` : `${g.yr ? `${pstYear(g.yr)} ` : ''}${g.wk === 'PO' ? (PO_ROUNDS[g.rd] || 'PLAYOFFS') : g.wk ? 'WEEK ' + g.wk : 'SCRIMMAGE'}  VS ${g.opp}${g.res ? '  ' + g.res : ''}`;
function statsOpen(p, team, from) {
  const gs = pstGames(p.name);
  statsView = { p, team, from, mode: 'basic', tab: 'game', gi: gs.length - 1, si: pstSeasons(gs).length - 1 };
}
function drawStatsPage() {
  const v = statsView, p = v.p, gs = pstGames(p.name), allCols = PST_COLS[p.group] || [], cols = statCols(p.group, v.mode).filter(c => v.tab !== 'game' || (c[0] !== 'GP' && c[0] !== 'GS')), seasons = pstSeasons(gs);   // (games played / started mean nothing for one game)
  paperBg();
  ctx.fillStyle = RES.line; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  uiTitle(`${p.name.toUpperCase()} - ${p.tag}`, W / 2, 34, 34, undefined, { w: 1000 });
  SV_TABS.forEach(b => menuBtn(b, b.l, v.tab === b.t ? SEL : RES.bright, 26));
  resPanel(70, 140, 1140, 470, [], RES.bright);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let head = 'NO GAMES PLAYED YET', sub = '', line = null, n = 0, table = null;
  if (gs.length) {
    if (v.tab === 'game') { n = gs.length; v.gi = Math.max(0, Math.min(n - 1, v.gi)); line = { ...PST_BLANK(), ...gs[v.gi] }; head = pstGameName(line); sub = `GAME ${v.gi + 1} OF ${n}`; }
    else if (v.tab === 'season') { n = seasons.length; v.si = Math.max(0, Math.min(n - 1, v.si)); const s = seasons[v.si]; line = pstSum(s.list); head = pstSeasonName(s.yr, s.po); sub = `${line.gp} GAME${line.gp > 1 ? 'S' : ''}  -  ${v.si + 1} OF ${n}`; }
    else if (v.tab === 'log') { line = pstSum(gs); head = 'BY SEASON'; sub = `${seasons.length} SEASON${seasons.length > 1 ? 'S' : ''}  -  FIRST ${Math.min(8, cols.length)} STATS`; table = seasons.slice(-9); }
    else { line = pstSum(gs); head = 'CAREER'; sub = `${line.gp} GAME${line.gp > 1 ? 'S' : ''}  -${seasons.length} SEASON${seasons.length > 1 ? 'S' : ''}`; }
  }
  ctx.fillStyle = RES.line; uiTitle(head, W / 2, 174, 28, undefined, { w: 1080 });
  ctx.fillStyle = RES.dim; ctx.font = 'bold 17px monospace'; ctx.fillText(sub, W / 2, 202);
  if (line && !allCols.length) { ctx.fillStyle = RES.dim; ctx.font = 'bold 24px monospace'; ctx.fillText(p.group === 'OL' ? 'LINEMEN HAVE NO BOX SCORE STATS' : 'NO STATS FOR THIS POSITION', W / 2, 330); ctx.fillText(`GAMES PLAYED: ${line.gp != null ? line.gp : 1}`, W / 2, 372); }
  else if (line) {
    if (table) {   // BY SEASON: one row a season, the group's first 8 stats
      const tc = cols.slice(0, 8), ty = 240, cw = Math.floor(1080 / (tc.length + 1));
      ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.fillStyle = RES.dim;
      ctx.beginPath(); ctx.moveTo(90, ty + 14); ctx.lineTo(1190, ty + 14); ctx.stroke();
      uiText('SEASON', 90 + cw / 2, ty, cw - 8, 24, 13, 1, undefined, cw - 8); tc.forEach(([lab], i) => uiText(lab, 90 + cw * (i + 1.5), ty, cw - 8, 24, 13, 1, undefined, cw - 8));
      table.forEach((s, r) => {
        const sum = pstSum(s.list), y = ty + 38 + r * 36;
        ctx.fillStyle = RES.line; uiText(pstSeasonName(s.yr, s.po), 90 + cw / 2, y, cw - 8, 32, 17, 1, undefined, cw - 8);
        tc.forEach(([, f], i) => uiText(statStr(typeof f === 'function' ? f(sum) : sum[f]), 90 + cw * (i + 1.5), y, cw - 8, 32, 17, 1, undefined, cw - 8));
      });
    } else {   // tiles: 4 a row up to 8 stats, then 5 or 6 a row with the tiles shrunk to fit the panel
      const nC = cols.length, per = nC <= 8 ? 4 : nC <= 15 ? 5 : 6, rows = Math.ceil(nC / per), gap = nC <= 8 ? 14 : 8, y0 = nC <= 8 ? 236 : 222, tw = Math.floor((1100 - gap * (per - 1)) / per), th = Math.min(112, Math.floor((596 - y0 - gap * (rows - 1)) / rows));
      const lf = th > 90 ? 15 : th > 60 ? 14 : 12, vf = th > 90 ? 52 : th > 70 ? 38 : th > 54 ? 30 : 24;
      cols.forEach(([lab, f], i) => {
        const inRow = Math.min(per, nC - Math.floor(i / per) * per), x = 70 + (1140 - (inRow * tw + (inRow - 1) * gap)) / 2 + (i % per) * (tw + gap), y = y0 + Math.floor(i / per) * (th + gap);
        ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, tw, th); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, tw, th);
        ctx.fillStyle = RES.dim; uiText(lab, x + tw / 2, y + lf + 2, tw - 10, 2 * lf - 4, lf, 1, undefined, tw - 10);
        ctx.fillStyle = RES.line; ctx.font = `bold ${vf}px monospace`; ctx.fillText(statStr(typeof f === 'function' ? f(line) : line[f]), x + tw / 2, y + th * 0.66, tw - 10);
      });
    }
  }
  if (allCols.length) menuBtn(SV_MODE, v.mode === 'adv' ? 'BASIC' : 'ADVANCED', RES.bright, 24);   // (switch between the two screens)
  if (v.tab !== 'career' && n > 1) SV_ARROWS.forEach((b, i) => menuBtn(b, i ? '▸' : '◂', RES.bright, 30));
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function statsClick(pt) {
  const v = statsView, gs = pstGames(v.p.name), ns = pstSeasons(gs).length;
  const t = SV_TABS.find(b => inBtn(pt, b));
  if (t) { v.tab = t.t; return; }
  if ((PST_COLS[v.p.group] || []).length && inBtn(pt, SV_MODE)) { v.mode = v.mode === 'adv' ? 'basic' : 'adv'; return; }
  const a = SV_ARROWS.findIndex(b => inBtn(pt, b)), d = a ? 1 : -1;
  if (a >= 0) { if (v.tab === 'game' && gs.length) v.gi = (v.gi + d + gs.length) % gs.length; else if (v.tab === 'season' && ns) v.si = (v.si + d + ns) % ns; return; }
  if (inBtn(pt, BACK_BTN)) statsView = null;
}

// --- the Hall of Fame (HOME): players you tagged with the black HOF banner on their page, offense and defense (kickers = offense), 10 a page.
// Each card is a portrait in a black suit on a wood panel; click one for his stats page. They stay here after they leave the team.
const hofView = { side: 'off', page: 0 };
let hofReturn = 'roster';   // the Hall of Fame is opened from the roster screen's bottom right button
const HOF_CARDS = Array.from({ length: 10 }, (_, i) => ({ x: 62 + (i % 5) * 234, y: 104 + Math.floor(i / 5) * 262, w: 220, h: 246 }));
const hofList = () => pcrOn() ? HOF : HOF.filter(h => OFF_GROUPS.includes(h.p.group) === (hofView.side === 'off'));   // (a CAREER: one list, no OFFENSE / DEFENSE flip)
function hofToggle(team, p) {
  const i = HOF.findIndex(h => h.p.name === p.name);
  if (i >= 0) HOF.splice(i, 1);
  else { HOF.push({ team, p: { name: p.name, tag: p.tag, group: p.group, stars: p.stars, face: p.face, num: p.num, age: p.age } }); postWire('hof', p, team); }
  bigSave(pstKey(HOF_KEY), HOF);
}
const HOF_KEEP = ['tag', 'group', 'stars', 'face', 'num', 'age'];
function hofOpen(from) {   // the Hall of Fame page: each card first takes his live page's looks (name changes follow through wsdRenameAll), so a card is never an old copy
  if (from) hofReturn = from;
  results.screen = 'hof';
  const live = new Map(); for (const k of Object.keys(ROSTER)) for (const q of ROSTER[k] || []) live.set(q.name, q); for (const q of FA_POOL || []) if (!live.has(q.name)) live.set(q.name, q);
  let ch = false;
  for (const h of HOF) { const q = h && h.p && live.get(h.p.name); if (!q) continue; for (const f of HOF_KEEP) if (q[f] !== undefined && q[f] !== h.p[f]) { h.p[f] = q[f]; ch = true; } }
  if (ch) bigSave(pstKey(HOF_KEY), HOF);
}
function hofCard(h, bb) {
  const p = h.p;
  menuBtn(bb, '', '#6b4120', 20, b => {
    ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
    for (let k = 0; k < b.h; k += 9) {   // wood grain
      const r = seeded(k * 31 + b.x);
      ctx.strokeStyle = `rgba(${r() < 0.5 ? '30,15,4' : '150,100,50'},${0.18 + r() * 0.2})`; ctx.lineWidth = 1 + r() * 1.5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y + k); ctx.bezierCurveTo(b.x + b.w * 0.3, b.y + k + r() * 8 - 4, b.x + b.w * 0.7, b.y + k + r() * 8 - 4, b.x + b.w, b.y + k + r() * 6 - 3); ctx.stroke();
    }
    ctx.restore();
    const px = b.x + 12, py = b.y + 12, pw = b.w - 24, ph = 148, R = 13.5 * 4.6;
    ctx.fillStyle = '#b98650'; ctx.fillRect(px, py, pw, ph);
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    drawAvatar(p.face || makeFace(Math.random), b.x + b.w / 2, py + ph - R * 0.98, R, { shirt: '#101116', trim: '#ffffff', num: '', bg: '#c99a62' });
    const cx = b.x + b.w / 2, by = py + ph;   // white shirt V and a gold tie over the suit
    ctx.fillStyle = '#f4f4f0'; ctx.beginPath(); ctx.moveTo(cx - 17, by - 38); ctx.lineTo(cx + 17, by - 38); ctx.lineTo(cx, by - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9b24a'; ctx.beginPath(); ctx.moveTo(cx - 5, by - 34); ctx.lineTo(cx + 5, by - 34); ctx.lineTo(cx + 7, by - 8); ctx.lineTo(cx, by - 2); ctx.lineTo(cx - 7, by - 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#2a1706'; ctx.lineWidth = 3; ctx.strokeRect(px, py, pw, ph);
    if (faceAgedNow(p.face)) drawRookieSnap(p.face, px + 30, py + 44, 46, { shirt: '#2a62b0', num: p.num, bg: '#d9e2f2' }, -0.16);   // (his rookie photo tucked in the corner)
    ctx.font = 'bold 18px monospace'; const tw = ctx.measureText(p.group || p.tag).width + 12;
    ctx.fillStyle = '#d9b24a'; ctx.fillRect(px + pw - tw - 5, py + 5, tw, 24); ctx.strokeRect(px + pw - tw - 5, py + 5, tw, 24);
    ctx.fillStyle = '#1a0f05'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.group || p.tag, px + pw - tw / 2 - 5, py + 18);
    ctx.fillStyle = '#d9b24a'; ctx.fillRect(b.x + 14, b.y + 172, b.w - 28, 60);   // the brass plaque
    ctx.strokeStyle = '#2a1706'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 14, b.y + 172, b.w - 28, 60);
    let fs = 20; ctx.font = `bold ${fs}px monospace`;
    while (fs > 11 && ctx.measureText(p.name).width > b.w - 44) ctx.font = `bold ${--fs}px monospace`;
    ctx.fillStyle = '#1a0f05'; ctx.fillText(p.name, b.x + b.w / 2, b.y + 190);
    starsRow(b.x + b.w / 2 - 4.4 * 11, b.y + 216, p.stars, 11);
  });
}
const HOF_ACH_BTN = { x: 140, y: 620, w: 240, h: 80 };   // ACHIEVEMENTS on both Halls of Fame (beside BACK)
function drawHof() {
  paperBg();
  if (statsView && statsView.from === 'hof') return drawStatsPage();
  const list = hofList(), pages = Math.max(1, Math.ceil(list.length / HOF_CARDS.length));
  hofView.page = Math.min(hofView.page, pages - 1);
  ctx.fillStyle = RES.line; ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('HALL OF FAME', W / 2, 46);
  if (!pcrOn()) menuBtn(ROSTER_TABS.off, hofView.side === 'def' ? 'DEFENSE' : 'OFFENSE', SEL, 26);   // (one button: shows the side, a click flips it)
  HOF_CARDS.forEach((bb, i) => { const h = list[hofView.page * HOF_CARDS.length + i]; if (h) hofCard(h, bb); });
  if (!list.length) { ctx.fillStyle = RES.dim; uiText(pcrOn() ? 'NO PLAYERS YET' : `NO ${hofView.side === 'off' ? 'OFFENSIVE' : 'DEFENSIVE'} PLAYERS YET`, W / 2, TOUCH ? 300 : 330, 1100, 60, 24, 1); uiText(`${TOUCH ? 'tap' : 'click'} the black HOF banner on a player page to send him here`, W / 2, TOUCH ? 390 : 366, 800, 90, 16, 2); }
  if (pages > 1) ROSTER_ARROWS.forEach((b, i) => menuBtn(b, i ? '▸' : '◂', RES.bright, 30));
  ctx.fillStyle = RES.dim; uiText(`PAGE ${hofView.page + 1} / ${pages}`, W / 2, 660, 300, 34, 18, 1);
  menuBtn(REC_BTN, 'RECORDS', RES.bright, 24);
  if (career && season) menuBtn(TROPHY_BTN, 'TROPHY ROOM', RES.bright, 24);
  menuBtn(HOF_ACH_BTN, 'ACHIEVEMENTS', RES.bright, 22);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function hofClick(pt) {
  if (statsView) return statsClick(pt);
  if (!pcrOn() && inBtn(pt, ROSTER_TABS.off)) { hofView.side = hofView.side === 'def' ? 'off' : 'def'; hofView.page = 0; return; }
  const list = hofList(), pages = Math.max(1, Math.ceil(list.length / HOF_CARDS.length)), a = ROSTER_ARROWS.findIndex(b => inBtn(pt, b));
  if (a >= 0) { if (pages > 1) hofView.page = (hofView.page + (a ? 1 : -1) + pages) % pages; return; }
  const i = HOF_CARDS.findIndex((b, k) => hofView.page * HOF_CARDS.length + k < list.length && inBtn(pt, b));
  if (i >= 0) { const h = list[hofView.page * HOF_CARDS.length + i]; statsOpen(h.p, h.team, 'hof'); return; }
  if (inBtn(pt, REC_BTN)) { recOpen(); results.screen = 'records'; return; }
  if (inBtn(pt, HOF_ACH_BTN)) { achOpen('hof'); return; }
  if (career && season && inBtn(pt, TROPHY_BTN)) { trView.page = 0; trView.sel = null; results.screen = 'trophy'; return; }
  if (inBtn(pt, BACK_BTN)) { results.screen = hofReturn; hofReturn = 'roster'; }
}
// --- the records screen = the RECORD BOOK (RECORDS on the Hall of Fame): LEAGUE / FRANCHISE (the team button opens the team picker; default = yours)
// x GAME / SEASON / CAREER / TEAM / PLAYOFFS. A row = a category's #1 (value, holder, team, season); tap it for the top 5 (ties share a rank: T-2).
// Gold rows = set in this league; ★ = your team (league book). Pages when the open lists run long. Data, tracking, made-up history: "records" in 03.
const REC_BTN = { x: 1020, y: 620, w: 240, h: 80 };   // (the same size as TROPHY_BTN beside it)
const REC_BOOKS = [['L', 'LEAGUE'], ['F', 'FRANCHISE']].map(([t, l], i) => ({ t, l, x: 400 + i * 200, y: 12, w: 190, h: 48 }));
const REC_TEAM_BTN = { x: 812, y: 12, w: 408, h: 48 };
const REC_TABS = [['g', 'GAME'], ['s', 'SEASON'], ['c', 'CAREER'], ['t', 'TEAM'], ['p', 'PLAYOFFS']].map(([t, l], i) => ({ t, l, x: 60 + i * 234, y: 70, w: 220, h: 50 }));
const REC_TABS_PCR = REC_TABS.filter(b => b.t !== 't').map((b, i) => ({ ...b, x: 60 + i * 313 }));   // (a CAREER: your own marks only, no TEAM tab)
const recTabs = () => pcrOn() ? REC_TABS_PCR : REC_TABS;
const REC_ROW = { y: 136, get h() { return TOUCH ? 46 : 30; }, get per() { return TOUCH ? 10 : 15; }, wheel: 2 };   // (TOUCH: taller rows, fewer a screen)
   // wheel = rows a notch of the mouse wheel scrolls
const REC_GROUPS = { g: [['', ['g']]], s: [['', ['s']]], c: [['', ['c']]], t: [['SINGLE GAME', ['tg']], ['SEASON', ['ts']]], p: [['SINGLE GAME', ['pg', 'tp']], ['CAREER', ['pc']]] };
const recView = { tab: 'g', book: 'L', team: null, open: null, page: 0 };
function recOpen() { recView.open = null; recView.page = 0; recView.team = myTeamCode(); }
const recBook = () => recView.book === 'L' ? 'L' : (NFL[recView.team] ? recView.team : myTeamCode());
const recRank = (c, l, i) => { const v = l[i].v; return (l.some((x, j) => j !== i && x.v === v) ? 'T-' : '#') + (l.filter(x => rbBetter(c, x.v, v)).length + 1); };
function recRows() {
  const rows = [], book = recBook();
  for (const [head, scs] of REC_GROUPS[recView.tab]) {
    if (head && !pcrOn()) rows.push({ head });
    for (const c of RB_CATS) if (scs.includes(c.sc)) {
      const l = rbList(c, book);
      if (pcrOn()) {   // (a CAREER: only the categories where you are in the book, your best place)
        const nm = (pcrMe() || pcr.retired || {}).name, i = rbTeamCat(c) || !nm ? -1 : l.findIndex(x => x.n === nm);
        if (i >= 0) rows.push({ c, e: l[i], rk: recRank(c, l, i), tie: 0 });
        continue;
      }
      rows.push({ c, e: l[0], tie: l.length ? l.filter(x => x.v === l[0].v).length : 0 });
      if (recView.open === c.id) for (let i = 1; i < l.length; i++) rows.push({ c, e: l[i], rk: recRank(c, l, i), sub: true });
    }
  }
  return rows;
}
// the list scrolls (mouse wheel: recWheel; the arrows jump a screenful); recView.page = the first row shown
function recPage() { const all = recRows(), max = Math.max(0, all.length - REC_ROW.per); recView.page = Math.max(0, Math.min(Math.round(recView.page), max)); return { rows: all.slice(recView.page, recView.page + REC_ROW.per), pages: max > 0 ? 2 : 1, max, n: all.length }; }
function recWheel(d) { recView.page = (recView.page || 0) + Math.sign(d) * REC_ROW.wheel; recPage(); }
function recWhen(c, e) {
  if (c.sc === 'c' || c.sc === 'pc' || c.streak) return e.y0 != null && e.y0 !== e.y ? `${rbYear(e.y0)}-${rbYear(e.y)}` : `${rbYear(e.y)}`;
  if (e.w === 'PO') return `${rbYear(e.y)} ${PO_ROUNDS[e.r] || 'PLAYOFFS'}`;
  return e.w ? `${rbYear(e.y)} WK ${e.w}` : `${rbYear(e.y)}`;
}
function drawRecords() {
  paperBg();
  const v = recView, me = myTeamCode(), book = recBook();
  ctx.fillStyle = RES.line; ctx.font = 'bold 38px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('RECORD BOOK', 60, 37, 330);
  REC_BOOKS.forEach((b, i) => { b.y = TOUCH ? 8 : 12; b.w = TOUCH ? 196 : 190; b.h = TOUCH ? 56 : 48; b.x = 400 + i * (TOUCH ? 204 : 200); menuBtn(b, b.l, v.book === b.t ? SEL : RES.bright, TOUCH ? 24 : 22); });
  if (v.book === 'F') menuBtn(REC_TEAM_BTN, '', RES.bright, 20, bb => {
    drawLogo(book, bb.x + 30, bb.y + bb.h / 2, 38);
    ctx.fillStyle = RES.line; ctx.font = 'bold 19px monospace'; ctx.textAlign = 'left'; ctx.fillText(`${teamFull(book)} ▾`.toUpperCase(), bb.x + 60, bb.y + bb.h / 2 + 1, bb.w - 70); ctx.textAlign = 'center';
  });
  if (pcrOn() && v.tab === 't') v.tab = 'g';
  recTabs().forEach(b => { b.h = TOUCH ? 56 : 50; menuBtn(b, b.l, v.tab === b.t ? SEL : RES.bright, 24); });
  resPanel(60, 128, 1160, REC_ROW.per * REC_ROW.h + 16, [], RES.bright);
  const { rows, pages, max, n } = recPage();
  if (!n && pcrOn()) { ctx.fillStyle = RES.dim; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NONE OF YOUR MARKS ARE IN THIS BOOK YET', W / 2, 330); }
  rows.forEach((r, i) => {
    const y0 = REC_ROW.y + i * REC_ROW.h, y = y0 + REC_ROW.h / 2;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    if (r.head) { ctx.fillStyle = RES.dim; uiText(r.head, 84, y + 2, 380, REC_ROW.h - 4, 15, 1); const hw = ctx.measureText(r.head).width; ctx.strokeStyle = RES.dim; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(96 + hw, y + 2); ctx.lineTo(1196, y + 2); ctx.stroke(); return; }
    const { c, e } = r, mine = e && book === 'L' && e.t === me;
    if (e && e.y >= 1) { ctx.fillStyle = 'rgba(255,205,60,0.32)'; ctx.fillRect(70, y0 + 2, 1140, REC_ROW.h - 4); }   // (set in this league)
    if (!r.sub && i && !rows[i - 1].head) { ctx.strokeStyle = 'rgba(120,110,90,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(80, y0); ctx.lineTo(1200, y0); ctx.stroke(); }
    ctx.fillStyle = r.sub ? RES.dim : RES.line;
    uiText(r.sub ? `      ${r.rk}` : r.rk ? `${r.rk}  ${c.l}` : `${v.open === c.id ? '▾' : '▸'} ${c.l}`, 84, y, 380, REC_ROW.h - 4, 15, 1, undefined, 380);
    if (!e) { ctx.fillStyle = RES.dim; ctx.fillText('-', 520, y); return; }
    ctx.fillStyle = RES.gold; ctx.textAlign = 'right';
    uiText(rbFmt(c, e.v), 598, y, 128, REC_ROW.h - 4, 18, 1, undefined, 128);
    ctx.textAlign = 'left'; ctx.fillStyle = RES.line;
    uiText(`${mine ? '★ ' : ''}${rbHolder(c, e)}${!r.sub && r.tie > 1 ? `  +${r.tie - 1} TIED` : ''}`, 618, y, 268, REC_ROW.h - 4, 16, 1, undefined, 268);
    ctx.fillStyle = RES.dim;
    if (!rbTeamCat(c)) uiText(`${NFL[e.t] ? shortName(e.t).toUpperCase() : e.t || ''}${e.p ? '  ' + e.p : ''}`, 900, y, 122, REC_ROW.h - 4, 14, 1, undefined, 120);
    uiText(recWhen(c, e), 1030, y, 172, REC_ROW.h - 4, 14, 1, undefined, 176);
  });
  if (pages > 1) {   // a scroll bar down the right of the panel, the arrows jump a screenful
    const th = REC_ROW.per * REC_ROW.h, bh = Math.max(30, th * REC_ROW.per / n), by = REC_ROW.y + (th - bh) * v.page / max;
    ctx.fillStyle = 'rgba(120,110,90,0.18)'; ctx.fillRect(1206, REC_ROW.y, 8, th); ctx.fillStyle = RES.dim; ctx.fillRect(1206, by, 8, bh);
    ROSTER_ARROWS.forEach((b, i) => menuBtn(b, i ? '▸' : '◂', RES.bright, 30)); ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; uiText(`ROWS ${v.page + 1}-${Math.min(n, v.page + REC_ROW.per)} OF ${n}  (${TOUCH ? 'arrows' : 'scroll'} for more)`, 680, TOUCH ? 626 : 618, 600, 26, 16, 1);
  }
  ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  uiText(`QUALIFIED = ${RB.q.pa * RB.games} ATT / ${Math.ceil(RB.q.ca * RB.games)} CARRIES / ${RB.q.fa * RB.games} FGA   GOLD = SET IN YOUR LEAGUE   ★ = YOUR TEAM   TAP A ROW FOR THE TOP 5`, 570, TOUCH ? 668 : 650, 820, TOUCH ? 50 : 20, 13, 2, undefined, TOUCH ? 820 : 900);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function recClick(pt) {
  const t = recTabs().find(b => inBtn(pt, b)); if (t) { recView.tab = t.t; recView.open = null; recView.page = 0; return; }
  const b = REC_BOOKS.find(b => inBtn(pt, b)); if (b) { recView.book = b.t; recView.open = null; recView.page = 0; return; }
  if (recView.book === 'F' && inBtn(pt, REC_TEAM_BTN)) { teamPick = 'records'; pickConf = NFL[recBook()].conf.slice(0, 3); return; }
  if (inBtn(pt, BACK_BTN)) { hofOpen(); return; }
  const { rows, pages } = recPage(), a = ROSTER_ARROWS.findIndex(b => inBtn(pt, b));
  if (a >= 0) { if (pages > 1) { recView.page += (a ? 1 : -1) * (REC_ROW.per - 1); recPage(); } return; }
  const i = Math.floor((pt.y - REC_ROW.y) / REC_ROW.h), r = pt.x >= 70 && pt.x <= 1210 && i >= 0 ? rows[i] : null;
  if (r && r.c && !pcrOn()) recView.open = recView.open === r.c.id ? null : r.c.id;
}
// --- coaching Hall of Fame: RETIRE on the head coach page snapshots him into CHOF (own key, per franchise slot), with an induction scene
const chofView = { page: 0 }, CHOF_ANIM = { dark: 1200, plaque: 1400, hold: 3600 };   // ms: lights go down, the plaque drops in, then click to continue
let chofAnim = null;   // { t0, e }
const HC_ROW = { cx: (114 + 760) / 2, gap: 18, y: 625, h: 80, w: [190, 150, 210], fs: 24 };   // head coach page bottom row: RETIRE / FACE / DEMAND TRADE centred as a group between BACK (ends x 114) and the MAIN ABILITY label (starts about x 770; HC_MAIN_BTN), BACK's height
const RETIRE_BTN = { y: HC_ROW.y, w: HC_ROW.w[0], h: HC_ROW.h };
const HC_FACE_BTN = { y: HC_ROW.y, w: HC_ROW.w[1], h: HC_ROW.h };   // head coach page: FACE = picture day (the coach creator, CANCEL restores)
const MOVE_BTN = { y: HC_ROW.y, w: HC_ROW.w[2], h: HC_ROW.h };   // (head coach page: leave for another team, JOB MARKET, all year)
{ let x = HC_ROW.cx - (HC_ROW.w[0] + HC_ROW.w[1] + HC_ROW.w[2] + 2 * HC_ROW.gap) / 2; for (const b of [RETIRE_BTN, HC_FACE_BTN, MOVE_BTN]) { b.x = Math.round(x); x += b.w + HC_ROW.gap; } }
// a little box with a check mark when `on` (centered on y, left edge x, s px square); replaces the text [X] / [ ]
function checkBox(x, y, s, on, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeRect(x + 1, y - s / 2 + 1, s - 2, s - 2);
  if (on) { ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.02); ctx.lineTo(x + s * 0.42, y + s * 0.26); ctx.lineTo(x + s * 0.86, y - s * 0.34); ctx.stroke(); }
  ctx.restore();
}
function chofSave() { return bigSave(pstKey(CHOF_KEY), CHOF); }
function retireCoach() {
  const t = career.tenure, spans = [...(career.past || []), ...(t ? [{ ...t }] : [])];
  const e = {
    team: season.team, year: nflYear(), p: { name: [career.first, career.last].filter(Boolean).join(' ') || 'Coach', group: 'HC', stars: hcStars(season.team), face: career.face },
    wins: spans.reduce((n, s) => n + (s.wins || 0), 0), games: spans.reduce((n, s) => n + (s.games || 0), 0), po: spans.reduce((n, s) => n + (s.po || 0), 0), titles: spans.reduce((n, s) => n + (s.titles || 0), 0),
    teams: spans.map(s => s.team), rings: (career.rings || []).map(r => r.kind || 'gold'),
  };
  CHOF.push(e); career.retired = true; chofSave(); autosaveSoon();
  chofAnim = { t0: performance.now(), e }; results.screen = 'chof';
}
function drawInduction() {
  const a = chofAnim, t = performance.now() - a.t0, e = a.e, C = CHOF_ANIM, cx = W / 2;
  ctx.fillStyle = '#0b0b14'; ctx.fillRect(0, 0, W, H);
  const lit = Math.min(1, Math.max(0, (t - 300) / C.dark));   // a spotlight cone opens on the stage
  const g = ctx.createRadialGradient(cx, 120, 10, cx, 420, 520);
  g.addColorStop(0, `rgba(255,236,170,${0.55 * lit})`); g.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 40, 0); ctx.lineTo(cx + 40, 0); ctx.lineTo(cx + 420, H); ctx.lineTo(cx - 420, H); ctx.closePath(); ctx.fill();
  const k = Math.min(1, Math.max(0, (t - C.dark) / C.plaque)), ease = 1 - Math.pow(1 - k, 3);   // the plaque drops in
  const py = -300 + (300 + 150) * ease;
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = '#6b4120'; ctx.fillRect(cx - 230, py, 460, 420); ctx.strokeStyle = '#2a1706'; ctx.lineWidth = 6; ctx.strokeRect(cx - 230, py, 460, 420);
  ctx.fillStyle = '#b98650'; ctx.fillRect(cx - 200, py + 24, 400, 230); ctx.strokeRect(cx - 200, py + 24, 400, 230);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 200, py + 24, 400, 230); ctx.clip();
  drawAvatar(e.p.face || makeFace(Math.random), cx, py + 240, 120, { shirt: '#101116', trim: '#ffffff', num: '', bg: '#c99a62' }); ctx.restore();
  ctx.fillStyle = '#d9b24a'; ctx.fillRect(cx - 200, py + 276, 400, 120); ctx.strokeRect(cx - 200, py + 276, 400, 120);
  ctx.fillStyle = '#1a0f05'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiTitle(e.p.name, cx, py + 306, 30, undefined, { w: 380 });
  ctx.font = 'bold 16px monospace'; ctx.fillText(`${e.wins}-${e.games - e.wins} IN ${e.games} GAMES`, cx, py + 338); ctx.fillText(`${e.titles} PAPER BOWL${e.titles === 1 ? '' : 'S'}  ${e.teams.length} TEAM${e.teams.length === 1 ? '' : 'S'}`, cx, py + 362);
  ctx.restore();
  const ft = Math.max(0, t - C.dark - C.plaque);   // gold sparkles drift down once he is in
  if (ft > 0) {
    const r = seeded(77);
    for (let i = 0; i < 90; i++) { const x = r() * W, sp = 40 + r() * 120, y = ((r() * H + ft * sp / 1000) % (H + 40)) - 20, s = 3 + r() * 5; ctx.fillStyle = `rgba(255,${190 + Math.floor(r() * 60)},60,${0.5 + 0.5 * Math.sin(ft / 200 + i)})`; ctx.fillRect(x, y, s, s); }
  }
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 36px monospace'; ctx.globalAlpha = Math.min(1, Math.max(0, (t - 300) / 800));
  ctx.fillText('INDUCTED INTO THE COACHING HALL OF FAME', cx, 60); ctx.globalAlpha = 1;
  if (t > C.hold) { ctx.font = 'bold 18px monospace'; ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(t / 300)})`; ctx.fillText('CLICK TO CONTINUE', cx, 690); }
}
function drawCoachHof() {
  if (chofAnim) return drawInduction();
  paperBg();
  const pages = Math.max(1, Math.ceil(CHOF.length / HOF_CARDS.length));
  chofView.page = Math.min(chofView.page, pages - 1);
  ctx.fillStyle = RES.line; ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('COACHING HALL OF FAME', W / 2, 46);
  HOF_CARDS.forEach((bb, i) => { const h = CHOF[chofView.page * HOF_CARDS.length + i]; if (h) hofCard(h, bb); });
  if (!CHOF.length) { ctx.fillStyle = RES.dim; uiText('NO COACHES YET', W / 2, TOUCH ? 300 : 330, 1100, 60, 24, 1); uiText('retire your head coach (front office > head coach) to be inducted', W / 2, TOUCH ? 390 : 366, 800, 90, 16, 2); }
  if (pages > 1) ROSTER_ARROWS.forEach((b, i) => menuBtn(b, i ? '▸' : '◂', RES.bright, 30));
  ctx.fillStyle = RES.dim; uiText(`PAGE ${chofView.page + 1} / ${pages}`, W / 2, 660, 300, 34, 18, 1);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function chofClick(pt) {
  if (chofAnim) { if (performance.now() - chofAnim.t0 > CHOF_ANIM.hold) chofAnim = null; return; }
  const pages = Math.max(1, Math.ceil(CHOF.length / HOF_CARDS.length)), a = ROSTER_ARROWS.findIndex(b => inBtn(pt, b));
  if (a >= 0) { if (pages > 1) chofView.page = (chofView.page + (a ? 1 : -1) + pages) % pages; return; }
  const i = HOF_CARDS.findIndex((b, k) => chofView.page * HOF_CARDS.length + k < CHOF.length && inBtn(pt, b));
  if (i >= 0) {
    const h = CHOF[chofView.page * HOF_CARDS.length + i], rg = h.rings.filter(k => k !== 'gold');
    offPopShow({ title: h.p.name.toUpperCase(), demo: { k: 'rings', n: h.titles }, lines: [`RECORD ${h.wins}-${h.games - h.wins}, ${h.po} PLAYOFF TRIPS`, `${h.titles} PAPER BOWL TITLES${rg.length ? ` (${rg.join(', ').toUpperCase()} RINGS)` : ''}`, `TEAMS: ${h.teams.map(k => NFL[k] ? NFL[k].nick : k).join(', ')}`, `RETIRED ${h.year}`] });
    return;
  }
  if (inBtn(pt, BACK_BTN)) results.screen = 'home';
}
// BENCH / DROP / TRADE: three even buttons, a third of the attributes box (x 660-1220) each
const BENCH_BTN = { x: 660, y: 614, w: 176, h: 68 }, PROMOTE_BTN = { x: 0, y: -999, w: 0, h: 0 };   // (PROMOTE: placed with the folder tabs)
const DROP_BTN = { x: 852, y: 614, w: 176, h: 68 };
const TRADE_BTN = { x: 1044, y: 614, w: 176, h: 68 };
// the little ? buttons on a player page: what his ability does, what benching does (click = a popup)
const HELP_ABIL_BTN = {}, HELP_BENCH_BTN = { x: 54, y: 16, w: 32, h: 32 };   // (top left: the credits / XP boxes are top right)
const HELP_BTNS = { ability: null, bench: null, attrs: { x: 1184, y: 562, w: 28, h: 28 } };
// what each rating does, by position group (the ? in the corner of the ATTRIBUTES box)
const ATTR_HELP = {
  QB: { str: 'Wins stiff arms and trucks, resists hit moves and big hits, keeps the ball secure.', spd: 'Top speed and acceleration: scrambling, and juke, spin and hurdle success.', acc: 'Throw accuracy, especially on the run or under pressure.', pow: 'Ball speed and deep-throw range.' },
  RB: { str: 'Wins stiff arms and trucks, resists hit moves and big hits, keeps the ball secure.', spd: 'Top speed and acceleration, cuts, and juke, spin and hurdle success.', ctc: 'Hands out of the backfield.', awr: 'Vision: finds the hole and the cutback.' },
  WR: { str: 'Wins stiff arms and trucks, resists hit moves and big hits, keeps the ball secure after the catch. Also beats the jam and wins contested balls.', spd: 'Top speed and acceleration.', ctc: 'Hands, jump balls and catches in traffic.', agi: 'Route cuts, shaking press coverage, and juke, spin and hurdle success.' },
  OL: { blk: 'Pass blocking: keeps rushers off the QB.', sta: 'Stays fresh deep into the game.', str: 'Power: holds ground and wins the push.', rbk: 'Run blocking: opens holes.' },
  DL: { str: 'Sheds blocks, bull-rushes, and holds up against juke and spin moves.', tck: 'Brings ballcarriers down and forces fumbles.', rst: 'Run stop: plugs holes and stuffs runs.', spd: 'Top speed and acceleration: pass-rush burst and pursuit.' },
  LB: { str: 'Sheds blocks, jams, lays big hits, and holds up against juke and spin moves.', tck: 'Brings ballcarriers down and forces fumbles.', ctc: 'Ball skills: coverage, deflections and picks.', spd: 'Top speed and acceleration: pursuit and coverage.' },
};
ATTR_HELP.K = { spd: 'Only matters when he has to make a tackle.', awr: 'Composure: how well he holds up under a rush.', kpw: 'Maximum range, how easy short kicks are, and kickoffs that sail out of the end zone.', kac: 'Slows down the accuracy click on long kicks, and helps onside kicks.' };
ATTR_HELP.TE = ATTR_HELP.WR; ATTR_HELP.CB = ATTR_HELP.S = ATTR_HELP.LB;
// the pentagon's legend in the ATTRIBUTES "?": [swatch kind (drawn by 12's pdLineExtra), 2-3 words]
const ATTR_LEGEND = [['pen', 'his ratings'], ['dot', 'position average'], ['gold', 'his potential'], ['num', 'above / below average']];
function attrHelp(p) {
  const lines = [];
  for (const a of ATTRS[p.group]) {
    const name = attrName(p, a);
    wrapLines(`${name}: ${(ATTR_HELP[p.group] || {})[a] || ''}`, 54).forEach((l, i) => lines.push(i ? '   ' + l : l));
  }
  lines.push('', 'THE PENTAGON');   // (what the card's lines mean)
  ATTR_LEGEND.forEach(([, t]) => lines.push(t));
  return lines;
}
function drawHelpIcon(b) {   // the same "?" paper button as the tutorials' (animated like the other buttons)
  menuBtn(b, '?', RES.bright, Math.round(b.h * 0.62));
}
// a click on a ? button: true if it opened a popup
function helpClick(pt, p) {
  if (HELP_BTNS.ability && p && p.ability && inBtn(pt, HELP_BTNS.ability)) { offPopShow(abilPop(p)); return true; }   // (name, tier tag, looping demo, tier strip)
  if (p && inBtn(pt, HELP_BTNS.attrs)) { offPopShow(scrollPop({ title: 'ATTRIBUTES', ...attrPop(p) })); return true; }
  if (HELP_BTNS.bench && tipCtx && inBtn(pt, HELP_BTNS.bench)) { offPopShow(tipsPage(0)); return true; }
  return false;
}
// the ? at the top right of a player page: every tip on the page, one per card, paged with the arrows
let tipCtx = null;
function tipsList() {
  const { p, own, bench, drop } = tipCtx, L = [];
  if (p.ability && ABIL_DEFS[p.ability]) L.push({ t: abilName(p.ability).toUpperCase(), lines: abilCap(p.ability), more: abilMore(p.ability), demo: { k: p.ability, p, o: { tier: true } } });   // (with its demo)
  L.push({ t: 'ATTRIBUTES', ...attrPop(p) });
  if (bench) L.push({ t: 'BENCH', demo: { k: 'bench' }, lines: ['One week off. Back to 100%.'], more: 'Sits him out the next game only (offense or defense). He takes the week off, so his condition goes back to 100%, and the next player at his position starts in his place. Press BENCHED again to put him back.' });
  if (drop) L.push({ t: 'DROP', demo: { k: 'drop' }, lines: ['Cut him. Free his cap and spot.'], more: 'Releases him to free agency for good. His salary comes off your cap and his roster spot opens up. You can drop anybody: if that leaves a position short of its starters, an unnamed backup plays it. Other teams will sign the good ones fast; to get him back you have to pay ¤ in FRONT OFFICE > FREE AGENTS (3 to 25 by stars). Dropping a good player also hurts mood and the fans.' });
  if (p.salary != null) L.push({ t: 'CONTRACT', demo: { k: 'contract', years: p.years, pay: p.salary }, lines: [`${fmtM(p.salary)} a year, ${p.years} year${p.years === 1 ? '' : 's'} left.`], more: (`${p.name} is paid ${fmtM(p.salary)} a year for ${p.years} year${p.years === 1 ? '' : 's'} (${fmtM(p.salary * p.years)} in all). The yearly amount counts against your salary cap every season until the deal runs out.`) });
  if (own) L.push({ t: 'KICK RETURNER', demo: { k: 'kr' }, lines: ['Tap the bookmark. He returns kicks.'], more: 'Click the bookmark at the top left to make him your kick returner. Click it again to untag him; with nobody tagged it is your fastest back, receiver or defensive back.' });
  if (results.screen === 'draft') L.push({ t: 'SCOUT & DRAFT', demo: { k: 'scoutDraft' }, lines: ['Scout for a peek. Draft to keep.'], more: 'SCOUT shows a guess at his potential and value (a few scouts a round). DRAFT signs him to his rookie deal and needs an open roster spot on his side of the ball. His true potential shows once he is yours.' });
  if (results.screen === 'fa' && OFF && OFF.fa.sel === p) L.push({ t: 'SIGN', demo: { k: 'sign' }, lines: ['Need a roster spot, cap room and ¤.'], more: 'Needs an open roster spot on his side of the ball, cap room for his salary, and ¤: 3 for a 1-star up to 25 for a 5-star.' });
  return L;
}
// the ? beside CONDITION / MORALE on the home screen: what it is, exactly what it does, how to raise it (numbers from INJURY / COND_EDGE / MORALE / RECOVERY)
function teamTips(kind) {
  if (kind === 'cond') return [
    { t: 'CONDITION', demo: { k: 'cond1' }, lines: ['Fresh legs. Hits and games wear it.'], more: (`How fresh and healthy your players are, 0-100%. Each player has his own; the TEAM number is their average. Hits wear it down during a game (tackle -${INJURY.cond.tackle}, sack -${INJURY.cond.sack}, hit stick -${INJURY.cond.stick}) and every game played costs about ${INJURY.weekly}-${INJURY.weekly + INJURY.weeklyRnd} more.`) },
    { t: 'WHAT IT DOES', demo: { k: 'cond2' }, lines: ['Tired players play worse and get hurt.'], more: (`Ratings: a player loses up to ${Math.round(INJURY.play * 100)}% of his ratings as his condition falls toward 0. ${COND_EDGE.hi}%+ gives every attribute +1; under ${COND_EDGE.lo}% gives every attribute -1. Injuries: the odds of getting hurt rise as condition drops (up to ${1 + INJURY.condK}x at 0%), and hurt players get worse injuries. Only matters with injuries on.`) },
    { t: 'UPS AND DOWNS', demo: { k: 'condUD' }, lines: ['Rest fills the tank. Every hit drains it.'], more: (`Raises it: sitting a game (back to full), a light practice week, a better medical facility and trainers. Lowers it: every game played (about ${INJURY.weekly}-${INJURY.weekly + INJURY.weeklyRnd}), sacks (-${INJURY.cond.sack}), hit sticks (-${INJURY.cond.stick}), tackles (-${INJURY.cond.tackle}) and heavy practice weeks.`) },
    { t: 'HOW TO RAISE IT', demo: { k: 'cond3' }, lines: ['Rest them. Train lighter. Upgrade medical.'], more: 'Players who sit out a game come back fully rested. During the week, PRACTICE sets the load: a lighter load lets condition recover, a heavy one wears players down (older players more). Better trainers, a CONDITIONING specialist, the Physio trait and a higher medical facility level all bring condition back faster. Timeouts in a game shake off some in-game fatigue.' },
  ];
  return [
    { t: 'MORALE', demo: { k: 'mor1' }, lines: ['How confident your team feels.'], more: (`How confident your players feel, 0-100%. Each player has his own mood; TEAM morale is the average. 50% is neutral. ${MORALE.tiers.fired}%+ = FIRED UP, ${MORALE.tiers.steady}%+ = STEADY, ${MORALE.tiers.rattled}%+ = SHAKEN, lower = RATTLED.`) },
    { t: 'WHAT IT DOES', demo: { k: 'mor2' }, lines: ['Fired up plays better. Rattled plays worse.'], more: (`Every rating is multiplied by up to +${Math.round(MORALE.max * 100)}% at 100% morale and down to -${Math.round(MORALE.max * 100)}% at 0%, so a rattled team plays worse and a fired-up team plays better. Mood also helps players shake off fatigue between drives and affects how easily they drop a wide-open catch.`) },
    { t: 'UPS AND DOWNS', demo: { k: 'morUD' }, lines: ['Wins and touchdowns lift it. Turnovers sink it.'], more: (`Raises it: a win (+${MORALE.ev.win}), a touchdown (+${MORALE.ev.td}, the whole team +${MORALE.ev.tdTeam}), a deep catch (+${MORALE.ev.deep}) and good answers to the midweek news. Lowers it: a loss (${MORALE.ev.loss}), an interception (${MORALE.ev.pick}), a fumble (${MORALE.ev.fumble}), a drop (${MORALE.ev.drop}), a sack (${MORALE.ev.sack}), a big hit (${MORALE.ev.bigHit}) and being benched (${MORALE.ev.bench}).`) },
    { t: 'HOW IT CHANGES', demo: { k: 'mor3' }, lines: ['Big plays lift it. Mistakes sink it.'], more: (`In games: touchdown +${MORALE.ev.td} (team +${MORALE.ev.tdTeam}), deep catch +${MORALE.ev.deep}, win +${MORALE.ev.win}; drop ${MORALE.ev.drop}, fumble ${MORALE.ev.fumble}, interception ${MORALE.ev.pick}, sack ${MORALE.ev.sack}, big hit ${MORALE.ev.bigHit}, loss ${MORALE.ev.loss}, benched ${MORALE.ev.bench}. It drifts back toward 50% over time.`) },
    { t: 'HOW TO RAISE IT', demo: { k: 'mor4' }, lines: ['Win, make plays, answer the news well.'], more: 'Win games and make big plays. Answer midweek news well (thank a mentor, visit the hospital, buy the gear the trainers ask for). Timeouts calm a shaky team toward neutral. Players coming back from injury get a boost; weeks on the injury list, being benched and trades away hurt.' },
  ];
}
function teamTipPage(kind, i) {
  const L = teamTips(kind), n = L.length, k = (i % n + n) % n, t = L[k];
  return scrollPop({ title: `${t.t}  ${k + 1}/${n}`, lines: t.lines, ...(t.demo ? { demo: t.demo } : {}), ...(t.more ? { more: t.more } : {}), ...(t.lineIco ? { lineIco: t.lineIco } : {}),
    btns: [{ label: '◂', keep: true, on: () => { offPop = teamTipPage(kind, k - 1); } }, { label: 'OK' }, { label: '▸', keep: true, on: () => { offPop = teamTipPage(kind, k + 1); } }] });
}
function tipsPage(i) {
  const L = tipsList(), n = L.length, k = (i % n + n) % n, most = Math.max(...L.map(t => t.lines.length)), t = L[k];
  return scrollPop({ title: `${t.t}  ${k + 1}/${n}`, lines: t.lines, ...(t.demo ? { demo: t.demo } : {}), ...(t.more ? { more: t.more } : {}), ...(t.lineIco ? { lineIco: t.lineIco } : {}),
    btns: [{ label: '◂', keep: true, on: () => { offPop = tipsPage(k - 1); } }, { label: 'OK' }, { label: '▸', keep: true, on: () => { offPop = tipsPage(k + 1); } }] });
}
// DROP: release him to free agency (his salary comes off the cap). A team keeps at least a full starting lineup at each position.
function dropPlayer(team, p) {
  const short = ROSTER[team].filter(q => q.group === p.group).length <= (STARTERS[p.group] || 0);   // (anybody can go: a short position gets a worse backup)
  offPopShow({ title: 'DROP HIM?', lines: [`${p.name} (${p.tag}, ${p.stars} stars)`, short ? 'An unnamed backup plays his spot.' : `Frees ${fmtM(payOf(p))} of cap and a roster spot.`, 'He goes to free agency.'],
    btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => { rosterView.sel = null; releasePlayer(team, p); } }] });
}
function releasePlayer(team, p) {
  delete p.benchNext; faRelease(p, team); vacate(team, p); if (season && team === season.team) moraleStarGone(p); moveMood(p, -1); recalcTeamStars(); autosaveSoon();
}
// a starter who is hurt: the best healthy backup at his position takes his place in the lineup (the hurt man drops to the backups)
function autoPromote(team) {
  if (!SETTINGS.injuries) return;
  const R = ROSTER[team];
  // a starter who is back (healthy, not benched) takes his job back from the backup who filled in
  for (const b of [...startersOf(team)]) {
    const s = b.subFor;
    if (!s) continue;
    if (!R.includes(s)) { delete b.subFor; continue; }   // (traded / cut meanwhile)
    if (s.inj && s.inj.weeks > 0) continue;               // (still hurt)
    delete b.subFor;
    if (startersOf(team).has(s)) continue;
    const i = R.indexOf(s), j = R.indexOf(b);
    R[i] = b; R[j] = s;
  }
  for (const s of [...startersOf(team)]) {
    if (!(s.inj && s.inj.weeks > 0)) continue;
    const st = startersOf(team), b = R.filter(q => q.group === s.group && !st.has(q) && !isOut(q)).sort((x, y) => y.stars - x.stars)[0];
    if (!b) continue;
    const i = R.indexOf(s), j = R.indexOf(b);
    R[i] = b; R[j] = s; b.subFor = s;   // (remembered: when he's back, he starts again)
  }
}
// the franchise saves to its slot a moment after a roster / front office change (batched: several changes in a row save once)
let autoSaveT = null;
const AUTOSAVE = { waitMs: 3000, maxMs: 8000 };   // (requests within waitMs of each other = one save, at most maxMs after the first; then it waits LEAVE_WAIT.frames painted frames)
let autoSaveA = 0, autoSaveP = false, autoSaveFull = false;
function autosaveSoon(full) {   // full = a game finished / left / a week went by: everything is written, right after the next page paints. No arg = a settings / roster change (light, debounced)
  if (full) autoSaveFull = true;
  if (autoSaveP) return;   // (already waiting for its frames: it saves what is there then)
  const t = performance.now(); if (!autoSaveA) autoSaveA = t;
  if (autoSaveT) clearTimeout(autoSaveT);
  const wait = autoSaveFull ? 0 : Math.max(0, Math.min(AUTOSAVE.waitMs, autoSaveA + AUTOSAVE.maxMs - t));
  autoSaveT = setTimeout(() => {
    autoSaveT = null; autoSaveP = true;
    let done = false; const go = () => { if (done) return; done = true; const light = !autoSaveFull; autoSaveP = false; autoSaveA = 0; autoSaveFull = false;
      if (results && !GAMEMODE.side && !tut && season && !ONL.on && (curSlot !== null || slotPend)) { try { if (curSlot === null) autoAssignSlot(); else saveToSlot(curSlot, true, undefined, undefined, light); } catch (e) {} } };   // (not mid-offseason: a load restarts that from the top) (the open slot, or a new franchise's first real save takes its free slot)
    if (document.hidden) return go();
    let n = LEAVE_WAIT.frames; const step = () => { if (--n > 0 && !document.hidden) requestAnimationFrame(step); else go(); }; requestAnimationFrame(step); setTimeout(go, LEAVE_WAIT.maxMs);   // (no frames coming: saved anyway)
  }, wait);
}
const benchable = p => !GAMEMODE.side && !(SETTINGS.injuries && p.inj && p.inj.weeks > 0);
// hurt: "BAD INJURY (2 WK)"; null if he's fine
const injLabel = p => SETTINGS.injuries && p.inj ? (p.inj.season ? 'OUT FOR THE SEASON' : `${SEV_NAME[p.inj.sev]} INJURY${p.inj.weeks > 0 ? ` (${p.inj.weeks} WK)` : ''}`) : null;
function rosterClick(pt) {
  if (wsdRM) { wsdRmClick(pt); return; }   // (the EDIT menu is modal: drawn with uiModal, it takes every click on the release like any popup)
  const team = viewTeam(), own = rosterOwn(team), ps = rosterPs(team);
  if (statsView && statsView.from === 'roster') {
    if (rosterView.sel == null) statsView = null;
    else { statsClick(pt); if (!statsView && rosterView.statsOnly) rosterView.sel = null; return; }   // (stats-only list: BACK goes straight back to the list)
  }
  if (rosterView.sel == null) {
    if (teamUpgClick(pt)) return;   // (TEAM UPGRADES popup open: it takes every click)
    if (FVS.autoDD) { const it = fvAutoItems().find(q => inBtn(pt, q.b)); FVS.autoDD = false; if (it) fvAuto(team, it.i === 1); return; }   // (AUTO's two choices)
    if (rosterAutoOn(team) && !FVS.dd && !FVS.pick && inBtn(pt, FV_AUTO_BTN)) { if (rosterAutoList()) { fvAuto(team, true); return; } FVS.autoDD = true; return; }
    if (formView() && fvClick(pt, team, ps)) return;   // (formation view: quick-pick list, page name, arrows, presses in the view)
    if (dcg) {   // (the in-game depth chart: your team only, its side / view / page are set by the game situation)
      if (inBtn(pt, BACK_BTN)) { dcClose(); return; }
      if (inBtn(pt, ROSTER_TITLE_BTN) || inBtn(pt, ROSTER_TABS.off) || inBtn(pt, HOF_ROSTER_BTN) || inBtn(pt, BUY_SPOT_BTN) || inBtn(pt, UPG_BTN) || inBtn(pt, UPG_ALL_BTN)) return;
      if (inBtn(pt, ROSTER_VIEW_TAB) && (dcg.st || rosterView.side !== 'off')) return;
    }
    if (wsdFrOn() && unlOn('league') && inBtn(pt, ROSTER_TITLE_BTN)) { if (!suspended) wsdRM = { team }; return; }   // (a franchise's roster title = the EDIT menu)
    if (unlOn('league') && inBtn(pt, ROSTER_TITLE_BTN)) { teamPick = 'roster'; pickConf = NFL[team].conf.slice(0, 3); return; }   // (the title: look at any team's roster)
    if (rosterView.side !== 'upg' && inBtn(pt, ROSTER_TABS.off)) { rosterView.side = rosterUI.side = rosterView.side === 'off' ? 'def' : 'off'; rosterView.pos = null; rosterView.page = 0; rosterUISave(); return; }   // OFFENSE <-> DEFENSE
    if (rosterView.side === 'off' && !rosterView.statsOnly && unlOn('form') && inBtn(pt, ROSTER_VIEW_TAB)) { rosterUI.view = rosterUI.view === 'form' ? 'simple' : 'form'; rosterView.page = 0; rosterUISave(); return; }   // FORMATION <-> SIMPLE
    if (own && !rosterView.statsOnly && unlOn('upg') && rosterView.side === 'upg' && upgTotal(team) > 0 && inBtn(pt, UPG_ALL_BTN)) {   // UPGRADE ALL: one random attribute for every player with an upgrade ready
      let n = 0;
      for (const p of [...(ROSTER[team] || [])]) {
        while (p.upg > 0) {
          const open = (ATTRS[p.group] || []).filter(a => upgOpen(p, a));
          if (!open.length || !upgradeAttr(team, p, open[Math.floor(Math.random() * open.length)])) break;
          n++;
        }
      }
      if (n) upgradeSfx();
      return;
    }
    if (!dcg && !rosterView.statsOnly && unlOn('hof') && inBtn(pt, HOF_ROSTER_BTN)) { hofOpen('roster'); return; }   // HALL OF FAME
    if (!dcg && own && !rosterView.statsOnly && season && !GAMEMODE.side && unlOn('shop') && inBtn(pt, BUY_SPOT_BTN)) { if (rosterView.side === 'upg') rosterView.side = rosterUI.side; rosterView.tu = true; return; }   // TEAM UPGRADES popup
    if (own && !rosterView.statsOnly && unlOn('upg') && (upgTotal(team) > 0 || rosterView.side === 'upg') && inBtn(pt, UPG_BTN)) { rosterView.side = rosterView.side === 'upg' ? 'off' : 'upg'; rosterView.page = 0; return; }
    const pages = rosterPages(ps, rosterView.side, team), a = formView() ? -1 : ROSTER_ARROWS.findIndex(b => inBtn(pt, b));
    if (a >= 0) { rosterView.page = ((rosterView.page || 0) + (a ? 1 : -1) + pages) % pages; return; }
    const i = formView() ? -1 : ROSTER_CARDS.findIndex((b, k) => (rosterView.page || 0) * ROSTER_CARDS.length + k < ps.length && inBtn(pt, b));
    if (i >= 0) { rosterView.sel = (rosterView.page || 0) * ROSTER_CARDS.length + i; if (rosterView.statsOnly) statsOpen(ps[rosterView.sel], team, 'roster'); return; }
    if (inBtn(pt, BACK_BTN)) { results.screen = rosterReturn || 'home'; rosterReturn = null; rosterView.team = null; rosterView.ro = false; rosterView.pos = null; rosterView.statsOnly = false; FVS.team = null; }
    return;
  }
  if (helpClick(pt, ps[rosterView.sel])) return;
  if (inBtn(pt, STATS_BTN)) { statsOpen(ps[rosterView.sel], team, 'roster'); return; }
  if (own && unlOn('hof') && unlOn('card') && inBtn(pt, CARD_HOF)) { hofToggle(team, ps[rosterView.sel]); return; }
  if (own && xpcCardClick(pt, ps[rosterView.sel])) return;   // (XP bank: boost his potential / buy an upgrade)
  if (own) {   // +1 beside an attribute: spend an upgrade (he may move in the list when his rating changes: keep following him)
    const q = ps[rosterView.sel], i = ATTRS[q.group].findIndex((a, k) => upgOpen(q, a) && inBtn(pt, upgBtn(k)));
    if (i >= 0 && upgradeAttr(team, q, ATTRS[q.group][i])) {
      upgradeSfx();
      UPG_POPS.push({ p: q, i, box: Math.max(0, Math.min(14, Math.round(q.raw[ATTRS[q.group][i]]) - 1)), at: performance.now() });   // (pop + floating +1)
      const was = rosterView.sel, list = rosterSide(team, rosterView.side), at = list.indexOf(q);
      if (at < 0 && rosterView.side === 'upg') {   // (stay on his card while the +1 plays; then on to the next player with an upgrade. The last one stays open until BACK)
        rosterView.held = q; rosterView.sel = list.length;
        rosterView.next = list.length ? { t0: performance.now(), idx: Math.min(was, list.length - 1) } : null;
      }
      else rosterView.sel = at < 0 ? null : at;
      return; }
  }
  if (own && !GAMEMODE.side && !dcg && unlDrop() && inBtn(pt, DROP_BTN)) { if (parkedBlock()) return; dropPlayer(team, ps[rosterView.sel]); return; }
  if (own && !GAMEMODE.side && season && !dcg && unlOn('trade') && inBtn(pt, TRADE_BTN)) { shopHim(ps[rosterView.sel]); return; }
  if (own && unlOn('card') && inBtn(pt, CARD_KR)) { tagReturner(team, ps[rosterView.sel]); return; }
  if (cardHitOn && inBtn(pt, CARD_HIT_BTN)) { cardHit = !cardHit; return; }   // (HIT: the attribute-hit table)
  if (cardExtrasClick(pt, team, ps[rosterView.sel]) || cardSpokeClick(pt)) return;   // (a spoke's label on the card: tap = what that attribute does)
  const promo = own && unlPromo() && benchable(ps[rosterView.sel]) && !ps[rosterView.sel].benchNext && depthNo(team, ps[rosterView.sel]) > 1 && inBtn(pt, PROMOTE_BTN);
  if (promo || (own && unlOn('bench') && benchable(ps[rosterView.sel]) && (ps[rosterView.sel].benchNext || startersOf(team).has(ps[rosterView.sel])) && inBtn(pt, BENCH_BTN))) {
    const q = ps[rosterView.sel];
    if (promo) promoteUp(team, q);   // (he swaps with the man right above him, in every formation)
    else { q.benchNext = !q.benchNext; if (q.benchNext) { moraleShift(q, MORALE.ev.bench); depthDropAll(q); } }   // (benched: out of every formation, morale takes a hit; unbenched: back everywhere)
    recalcTeamStars();
    rosterView.sel = Math.max(0, rosterSide(team, rosterView.side).indexOf(q));   // (stay on his card, wherever the list moved him)
    autosaveSoon();
    return;
  }
  const a = ROSTER_ARROWS.findIndex(b => inBtn(pt, b));
  if (a >= 0) { rosterView.sel = (rosterView.sel + (a ? 1 : -1) + ps.length) % ps.length; return; }
  if (inBtn(pt, BACK_BTN)) { rosterView.sel = null; rosterView.held = null; }
}

// FRONT OFFICE (from home): the coaching staff. Your head coach (you; the old one was fired when you were hired) and the
// offensive and defensive coordinators, as cards like the roster's; click one for his page: trait, stars and play-calling
// tendencies (TEND_RAW). Stars = smarter play calls and clock management, and slightly better non-star players; a better
// offensive coordinator calls more, and more effective, combinations for the defense he sees, a better defensive one adapts
// to the other team's tendencies. Staffs as of Oct 18, 2026: 'team|OC|stars|trait|DC|stars|trait'.
const STAFF_RAW = `BUF|Pete Carmichael Jr.|3|Negotiator|Jim Leonhard|3|Talent Spotter
MIA|Bobby Slowik|3|Scout|Sean Duggan|2|Positive
NE|Josh McDaniels|4|Talent Spotter|Zak Kuhr|2|Scout
NYJ|Frank Reich|3|Likeable|Brian Duker|2|Talent Spotter
BAL|Declan Doyle|2|Scout|Anthony Weaver|4|Motivator
CIN|Dan Pitcher|3|Positive|Al Golden|3|Motivator
CLE|Travis Switzer|2|Physio|Mike Rutenberg|2|Scout
PIT|Brian Angelichio|2|Likeable|Patrick Graham|4|Negotiator
HOU|Nick Caley|3|Talent Spotter|Matt Burke|4|Physio
IND|Jim Bob Cooter|3|Likeable|Lou Anarumo|4|Motivator
JAX|Grant Udinski|3|Scout|Anthony Campanile|3|Positive
TEN|Brian Daboll|4|Talent Spotter|Gus Bradley|3|Physio
DEN|Davis Webb|3|Motivator|Vance Joseph|5|Negotiator
KC|Eric Bieniemy|4|Motivator|Steve Spagnuolo|5|Likeable
LV|Andrew Janocko|2|Positive|Rob Leonard|3|Scout
LAC|Mike McDaniel|4|Talent Spotter|Chris O'Leary|3|Likeable
DAL|Klayton Adams|3|Physio|Christian Parker|3|Talent Spotter
NYG|Matt Nagy|3|Negotiator|Dennard Wilson|3|Motivator
PHI|Sean Mannion|2|Positive|Vic Fangio|5|Talent Spotter
WAS|David Blough|2|Likeable|Daronte Jones|2|Physio
CHI|Press Taylor|3|Scout|Dennis Allen|4|Negotiator
DET|Drew Petzing|3|Physio|Kelvin Sheppard|3|Motivator
GB|Adam Stenavich|3|Positive|Jonathan Gannon|3|Physio
MIN|Wes Phillips|3|Likeable|Brian Flores|5|Motivator
ATL|Tommy Rees|2|Talent Spotter|Jeff Ulbrich|3|Positive
CAR|Brad Idzik|2|Negotiator|Ejiro Evero|4|Scout
NO|Doug Nussmeier|3|Physio|Brandon Staley|3|Talent Spotter
TB|Zac Robinson|3|Motivator|Todd Bowles|4|Negotiator
ARI|Nathaniel Hackett|3|Likeable|Nick Rallis|3|Physio
LAR|Nate Scheelhaase|3|Scout|Chris Shula|4|Talent Spotter
SF|Klay Kubiak|3|Positive|Raheem Morris|4|Likeable
SEA|Brian Fleury|3|Negotiator|Aden Durde|4|Scout`;
const STAFF = {};
for (const l of STAFF_RAW.split('\n')) {
  const [k, on, os, ot, dn, ds, dt] = l.split('|');
  STAFF[k] = { oc: { role: 'OFFENSIVE COORDINATOR', name: on, stars: +os, trait: TRAIT_OLD[ot] || ot }, dc: { role: 'DEFENSIVE COORDINATOR', name: dn, stars: +ds, trait: TRAIT_OLD[dt] || dt } };
  for (const c of [STAFF[k].oc, STAFF[k].dc]) c.face = coachGear(decodeFace(COACH_FACE[c.name]), c.name);
}
const TRAIT_INFO = Object.fromEntries(STAFF_TRAITS.filter(t => ['co', 'oc', 'dc'].includes(t.role)).map(t => [t.id, t.lv[0]]));   // (coordinator traits: level 1's text; full texts via traitText)
const coordRole = c => /DEFENSIVE/.test(c.role || '') || c.role === 'dc' ? 'dc' : 'oc';
const traitChoices = c => traitPool(coordRole(c)).filter(t => t !== c.trait);   // (a coordinator's second-trait picks)
function staffMigrate() {   // old saves: renamed traits, doubled traits (every staff entry; trainers keep their own Physio)
  for (const s of Object.values(STAFF)) { traitMig(s.oc); traitMig(s.dc); if (s.sc) { traitMig(s.sc.off); traitMig(s.sc.def); } if (s.tr) { traitMig(s.tr.off, true); traitMig(s.tr.def, true); } }
  if (career.prac && career.prac.tr) { traitMig(career.prac.tr.off, true); traitMig(career.prac.tr.def, true); }
  // anyone still without an age gets one read from his face (faces are never changed here: only the yearly step ages them)
  for (const s of Object.values(STAFF)) { staffAged(s.oc, 'oc'); staffAged(s.dc, 'dc'); if (s.hc) staffAged(s.hc, 'hc'); if (s.sc) { staffAged(s.sc.off, 'so'); staffAged(s.sc.def, 'sd'); } if (s.tr) { staffAged(s.tr.off, 'to'); staffAged(s.tr.def, 'td'); } }
  if (career.prac && career.prac.tr) { staffAged(career.prac.tr.off, 'to'); staffAged(career.prac.tr.def, 'td'); }
  try { careerAge(); } catch (e) {}
}
const STAFF_CARDS = [{ x: 70, y: 128, w: 360, h: 452 }, { x: 460, y: 128, w: 360, h: 452 }, { x: 850, y: 128, w: 360, h: 452 }];   // (inside the filing drawer, see drawFoDrawer)
const staffView = { sel: null };
const staffOf = team => {
  const s = STAFF[team] || STAFF.KC, t = memoTend(team, (s.tend || TEND_RAW[team] || 'P S M 3 0 O').split(' '));
  const f0 = String(career.first || '').trim(), l0 = String(career.last || '').trim();
  const hc = { role: 'HEAD COACH', name: (l0 && f0.toLowerCase().endsWith(l0.toLowerCase()) ? f0 : [f0, l0].filter(Boolean).join(' ')) || 'Coach', /* no doubled last name when it was typed into both lines */ face: career.face, hc: true, stars: hcStars(team) };
  const word = { O: 'OFTEN', S: 'SOMETIMES', R: 'RARELY', H: 'HIGH', M: 'MEDIUM', L: 'LOW' };
  s.oc.lines = [`PREFERS TO ${t[0] === 'P' ? 'PASS' : 'RUN'}`, `GOES FOR IT ON 4TH: ${word[t[1]]}`, `FAVORITE: ${ocFavForm(team).short}`];
  s.dc.lines = [`CORNERS: ${t[5] === 'P' ? 'PRESS' : 'OFF'}`, `BLITZ: ${word[t[2]]}`, `MAIN SHELL: COVER ${t[3]}${t[4] === '1' ? '   COVER 0: OFTEN' : ''}`];
  const u = hcTend();
  hc.lines = [`PREFERS TO ${u.pass >= 0.5 ? 'PASS' : 'RUN'}`, `GOES FOR IT ON 4TH: ${u.go > 0.35 ? 'OFTEN' : u.go < 0.15 ? 'RARELY' : 'SOMETIMES'}`];
  return [hc, s.oc, s.dc];
};
const traitName = c => `${c.trait}${(c.tlvl || 1) > 1 ? ' ' + 'I'.repeat(Math.min(3, c.tlvl)) : ''}${c.trait2 ? ' + ' + c.trait2 : ''}`;
const traitUpReady = c => !!c && !!c.trait && ((c.stars >= 3 && (c.tlvl || 1) < 2) || (c.stars >= 4 && (c.tlvl || 1) < 3));   // (level 2 at 3 stars, 3 at 4 stars)
const GOALS_BTN = { x: 800, y: 620, w: 220, h: 80 }, TRAIT_UP_BTN = { x: 610, y: 532, w: 360, h: 52 };
const TRAIT_BTNS = [];   // (cached so menuBtn's hover / press easing carries between frames; two rows of three inside the panel)
const traitPickBtn = i => { const col = i % 5, row = Math.floor(i / 5); return Object.assign(TRAIT_BTNS[i] || (TRAIT_BTNS[i] = {}), { x: STAFF_X + col * 160, y: 500 + row * 40, w: 154, h: 34 }); };
const STAFF_TIPS = new WeakMap();   // (one persistent button object per card, so the "?" keeps its hover / press easing)
const staffTipBtn = b => { let t = STAFF_TIPS.get(b); if (!t) STAFF_TIPS.set(b, t = {}); t.x = b.x + b.w - 52; t.y = b.y + 18; t.w = 32; t.h = 32; return t; };
function staffTip(c) {
  const text = c.hc ? 'You are the head coach: you call the plays, make the picks and run the roster. The coordinators work for you.'
    : c.role[0] === 'O' ? 'Your offensive coordinator helps set how good your offense is in simulated drives and games, and how well your routes are called. More stars and a better trait help. His tendencies show how he likes to attack, and his favorite formation is the one he lines up in most. A sharper coordinator picks the formation that fits the down and distance and calls plays that fit it; a weak one calls poor fits (a run with no lead blocker, four verticals with two receivers).'
    : 'Your defensive coordinator helps set how good your defense is in simulated drives and games, and how well coverages and blitzes are called against the other team. More stars and a better trait help. His tendencies show his favorite schemes.';
  const short = c.hc ? 'You call the shots. They work for you.' : c.role[0] === 'O' ? 'Runs your offense. More stars, smarter calls.' : 'Runs your defense. More stars, better stops.';
  offPopShow({ title: c.role, lines: [short], more: text, demo: { k: c.hc ? 'hc' : c.role[0] === 'O' ? 'oc' : 'dc' } });
}
function teamEdge(team) {   // the page edge in the team colour (Front Office and Roster)
  // (border removed on purpose: the edge is no longer drawn)
}
function drawStaffCard(b, c, team, pc) {   // a manila personnel folder: role tab, paper-clipped photo, typed name label, stamped stars, a ruled sheet (ability + XP), the contract stamp; pc = a Career's view: the sheet lists these lines instead (no ?, XP, contract or honors)
  const [main] = kitColors(team, 'home'), kind = c.hc ? 'hc' : c.role[0] === 'O' ? 'oc' : 'dc', bcol = FOLDER.role[kind], mine = !pc && team === MATCH.you && contractsOn();
  const tx = b.x + 12, tw = b.w - 76;
  ctx.fillStyle = bcol; ctx.fillRect(tx, b.y + 10, tw, 36);   // the role tab, with the role's doodle
  ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(tx, b.y + 10, tw, 36);
  staffIcon(kind, tx + 24, b.y + 29, 14);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(c.hc ? 'HEAD COACH' : c.role[0] === 'O' ? 'OFF. COORDINATOR' : 'DEF. COORDINATOR', tx + 46, b.y + 29, tw - 50, 34, 17, 1, undefined, tw - 56);
  ctx.strokeStyle = 'rgba(120,90,30,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x + 6, b.y + 53); ctx.lineTo(b.x + b.w - 6, b.y + 53); ctx.stroke();   // (the folder's crease)
  const px = b.x + 22, py = b.y + 66, ps = 142;   // the photo, paper-clipped on
  ctx.save(); ctx.translate(px + ps / 2, py + ps / 2); ctx.rotate(-0.03); ctx.translate(-(px + ps / 2), -(py + ps / 2));
  ctx.fillStyle = 'rgba(40,25,5,0.22)'; ctx.fillRect(px - 3, py - 2, ps + 10, ps + 12);
  ctx.fillStyle = RES.bright; ctx.fillRect(px - 6, py - 6, ps + 12, ps + 14); ctx.strokeStyle = 'rgba(70,50,20,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(px - 6, py - 6, ps + 12, ps + 14);
  ctx.fillStyle = mixHex(main, 0.72, 255); ctx.fillRect(px, py, ps, ps);
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, ps, ps); ctx.clip();
  drawAvatar(c.face, px + ps / 2, py + ps / 2 + 6, 70, { shirt: c.hc ? '#2a62b0' : c.role[0] === 'O' ? '#2a62b0' : '#b82a30' });
  ctx.restore();
  ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(px, py, ps, ps);
  ctx.restore();
  ctx.strokeStyle = '#7d828c'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px + 24, py + 20); ctx.lineTo(px + 24, py - 12); ctx.arc(px + 31, py - 12, 7, Math.PI, 0); ctx.lineTo(px + 38, py + 12); ctx.stroke(); ctx.lineCap = 'butt';   // (the clip)
  if (!pc) { menuBtn(staffTipBtn(b), '?', RES.bright, 20);   // the ? in the corner: what this coach does
    if (coachUpgReady(c, team)) upgArrow(px + 8, py + 8); }   // an upgrade is waiting on his page: the corner sticker
  if (mine) {   // the contract stamp under the ? tab, and the EXTEND sticker on a deal that is running out
    const d = c.hc ? hcDeal() : hireFill(c, kind), left = c.hc ? d.yrs : Math.max(0, d.years || 0);
    conStamp(b.x + 266, b.y + 84, c.hc ? `${yrWord(left)} · ${d.pay} ¤` : `${yrWord(left)} · $${d.sal.toFixed(1)}M`, undefined, undefined, TOUCH ? 17 : 14);
    if (unlOn('deals') && (c.hc ? left <= CONTRACT.hc.extLeft : conStaffExt(d))) conSticker(conExtBtn(b), 'EXTEND');
    else if (!c.hc && conLoyal(d)) { ctx.fillStyle = '#5a4a20'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText('LOYAL: DISCOUNT', b.x + 266, b.y + 130, 150, 20, 12, 1, undefined, 150); }
  }
  if (!c.hc && c.age) { ctx.fillStyle = '#5a4a20'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`AGE ${c.age}`, b.x + 266, b.y + 190, 150, 26, 13, 1); }
  ctx.fillStyle = RES.bright; ctx.fillRect(b.x + 16, b.y + 224, b.w - 32, 34); ctx.strokeStyle = 'rgba(70,50,20,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(b.x + 16, b.y + 224, b.w - 32, 34);   // the typed name label
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   // (set after the arrow: it leaves a white fill behind, which made the text vanish)
  let fs = 23; ctx.font = `bold ${fs}px monospace`;
  while (fs > 13 && ctx.measureText(c.name).width > b.w - 44) ctx.font = `bold ${--fs}px monospace`;
  ctx.fillText(c.name, b.x + b.w / 2, b.y + 242);
  starsRow(b.x + b.w / 2 - 4.4 * 13, b.y + 278, c.stars, 13);
  const sy = b.y + 298, sh = b.h - 306;   // the ruled sheet sticking out of the folder: ability text + XP bar
  ctx.fillStyle = RES.bright; ctx.fillRect(b.x + 14, sy, b.w - 28, sh); ctx.strokeStyle = 'rgba(70,50,20,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(b.x + 14, sy, b.w - 28, sh);
  ctx.fillStyle = FOLDER.rule; for (let ry = sy + 28; ry < sy + sh - 4; ry += 18) ctx.fillRect(b.x + 20, ry, b.w - 40, 1.5);
  if (pc) {   // (a Career: what the player sees of his coaches, one line a rule)
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const n = Math.min(7, pc.length), step = TOUCH ? Math.min(28, (sh - 8) / n) : 18;
    for (let j = 0; j < n; j++) { ctx.fillStyle = j ? RES.line : RES.gold; uiText(pc[j], b.x + b.w / 2, sy + (TOUCH ? step * 0.8 : 22) + j * step, b.w - 34, step + 2, j ? 14 : 16, 1, undefined, b.w - 40); }
    return;
  }
  const top = c.hc ? HC_ABIL.filter(a => hcStars(team) >= a.at).pop() : null;
  ctx.font = 'bold 18px monospace'; ctx.fillStyle = c.hc && !top ? RES.line : RES.gold; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(c.hc ? (top ? top.name : 'NO ABILITY YET') : traitName(c).toUpperCase(), b.x + b.w / 2, sy + Math.max(20, sh * 0.3), b.w - 40);   // (no effect line under it: name + XP bar, centred on the sheet)
  const xpY = sy + Math.max(56, sh * 0.66), xpLbl = coachBar(b.x + 30, xpY, b.w - 60, kind, c);   // the XP bar, label and the next reward under it
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(xpLbl, b.x + 30, xpY - 12, b.w - 60, 22, 13, 1);
  if (c.hc && pcrOn() && team === season.team) { ctx.fillStyle = '#a33a2a'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.fillText(pcrCoachStyle(team).n, b.x + b.w / 2, (sy + Math.max(20, sh * 0.3) + xpY - 12) / 2 + 6, b.w - 40); }   // (a Career: how your coach grades, one word)
  ctx.textAlign = 'center';
  if (team === MATCH.you) drawHonors(c, b.x + 20, sy + sh - 14, b.x + b.w - 20, 10, 3);   // (rings from your Paper Bowl wins, bottom right like a player's card)
}
// --- staff folder (a coach's page): one manila folder with three tabs (HEAD COACH / OFFENSIVE COORD / DEFENSIVE COORD); the tab you click sets
// staffView.sel, so every button / click below keeps keying on it. Layout shared by the three: portrait + nameplate left, stamps + rating top right,
// XP bar drawn as a folder tab, role content in the middle.
const STAFF_TAB = { x: 70, y: 88, w: 250, h: 40, gap: 6, cols: ['#2a4d8f', '#d9822b', '#3f7f6e'], names: ['HEAD COACH', 'OFFENSIVE COORD', 'DEFENSIVE COORD'] };   // tabs: head coach navy, offense orange, defense green
const STAFF_BODY = { x: 70, y: 126, w: 1140, h: 492 };
const STAFF_L = { cx: 210, cy: 246, r: 92, nameY: 346, honorY: 412, xpY: 452 };   // left column (portrait disc, nameplate, honors, XP tab)
const STAFF_X = 380;   // left edge of the middle content
const staffTabBtn = i => ({ x: STAFF_TAB.x + i * (STAFF_TAB.w + STAFF_TAB.gap), y: STAFF_TAB.y, w: STAFF_TAB.w, h: STAFF_TAB.h });
// staff chemistry (looks only: no game effect yet): how alike the three coaches' styles are, from the tendencies. Pass lean: the head coach's pass share
// against the coordinator's lean (0.5 +- lean); aggression: the HC's go-for-it rate, the OC's 4th-down scale and the DC's blitz-call rate, each 0-1; a link
// is 1 - the gap. span = pass-share gap that counts as a full clash; good / ok = meter cut-offs for the labels.
const CHEM = { lean: 0.1, span: 0.3, good: 70, ok: 45 };
function staffChem(team) {
  const u = hcTend(), t = tendOf(team), clamp = v => Math.max(0, Math.min(1, v));
  const hcA = clamp(u.go / (TEND_BASE.go * TEND_4TH.O)), ocA = clamp(t.fourth / TEND_4TH.O), dcA = clamp(t.blitzCall / TEND_CALL.blitz.H);
  const lean = clamp(1 - Math.abs(u.pass - (0.5 + (t.pass ? CHEM.lean : -CHEM.lean))) / CHEM.span), r = v => Math.round(v * 100);
  const hcOc = (lean + (1 - Math.abs(hcA - ocA))) / 2, hcDc = 1 - Math.abs(hcA - dcA), ocDc = 1 - Math.abs(ocA - dcA);
  return { hcOc: r(hcOc), hcDc: r(hcDc), ocDc: r(ocDc), total: r((hcOc + hcDc + ocDc) / 3) };
}
function drawStaffFolder(team, staff) {
  const S = STAFF_TAB, B = STAFF_BODY, L = STAFF_L, sel = staffView.sel, c = staff[sel], col = S.cols[sel], INK = '#3b3320', mine = team === MATCH.you;
  const role = c.hc ? 'hc' : c.role[0] === 'O' ? 'oc' : 'dc';
  ctx.fillStyle = RES.shade; ctx.fillRect(B.x + 5, B.y + 6, B.w, B.h);
  ctx.fillStyle = '#efe0b8'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(B.x, B.y, B.w, B.h);
  [0, 1, 2].forEach(i => {   // the tabs (the open one joins the folder)
    const b = staffTabBtn(i), on = i === sel, hov = !on && hoverPt && !behindPop() && inBtn(hoverPt, b), top = on ? 0 : 5, bot = b.h + (on ? 3 : 0);
    ctx.beginPath(); ctx.moveTo(b.x, b.y + bot); ctx.lineTo(b.x + 12, b.y + top); ctx.lineTo(b.x + b.w - 12, b.y + top); ctx.lineTo(b.x + b.w, b.y + bot); ctx.closePath();
    ctx.fillStyle = on ? S.cols[i] : mixHex(S.cols[i], hov ? 0.35 : 0.55, 255); ctx.fill(); ctx.strokeStyle = S.cols[i]; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = on ? paperInk(S.cols[i]) : INK; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(S.names[i], b.x + b.w / 2, b.y + (on ? 21 : 26));
    if (mine && coachUpgReady(staff[i], team)) { ctx.fillStyle = '#3fbf6a'; ctx.beginPath(); ctx.arc(b.x + b.w - 20, b.y + 22, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); }   // (an upgrade is ready on that tab)
  });
  { const ch = staffChem(team), x = 868, w = 340; staffLabel(`STAFF CHEMISTRY: ${ch.total}%  ${ch.total >= CHEM.good ? 'IN SYNC' : ch.total >= CHEM.ok ? 'WORKABLE' : 'CLASHING'}`, x, 98);
    ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, 108, w, 12); penHatch(x, 108, w * ch.total / 100, 12, ch.total >= CHEM.good ? '#2e8b57' : ch.total >= CHEM.ok ? '#b07a10' : '#c0392b', 8); penOutline(x, 108, w, 12, 8, INK, 2);
    staffLabel(`HC-OC ${ch.hcOc}  ·  HC-DC ${ch.hcDc}  ·  OC-DC ${ch.ocDc}`, x, 133); }
  // left: portrait on a disc, paper-clipped, nameplate, honors
  ctx.fillStyle = mixHex(col, 0.7, 255); ctx.beginPath(); ctx.arc(L.cx, L.cy, L.r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  drawAvatar(c.face, L.cx, L.cy, L.r - 6, { shirt: c.role[0] === 'D' ? '#b82a30' : '#2a62b0' });
  ctx.strokeStyle = '#8a8f98'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L.cx - 66, L.cy - 52); ctx.lineTo(L.cx - 66, L.cy - 98); ctx.arc(L.cx - 58, L.cy - 98, 8, Math.PI, 0); ctx.lineTo(L.cx - 50, L.cy - 60); ctx.stroke();   // (the paper clip)
  ctx.fillStyle = col; ctx.fillRect(100, L.nameY, 220, 40); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(100, L.nameY, 220, 40);
  const editing = staffNameOn && mine && !c.hc;   // (click a coordinator's nameplate to rename him)
  if (mine && !c.hc) tapNow(STAFF_NAME_BTN);
  let nf = 20; const nm = c.name.toUpperCase() + (editing && Math.floor(performance.now() / 500) % 2 ? '|' : ''); ctx.font = `bold ${nf}px monospace`; while (nf > 11 && ctx.measureText(nm).width > 204) ctx.font = `bold ${--nf}px monospace`;
  ctx.fillStyle = paperInk(col); ctx.textAlign = 'center'; ctx.fillText(nm, 210, L.nameY + 21);
  if (mine) drawHonors(c, 100, L.honorY, 320, 14, 3);
  // XP bar drawn as a folder tab filling up, the next reward under it
  const st = role === 'hc' ? hcStars(MATCH.you) : c.stars, X = (career.cxp || {})[role] || 0, need = coachNeed(role, st), max = st >= 5, fr = max ? 1 : Math.min(1, X / need), tb = { x: 100, y: L.xpY, w: 220, h: 30 };
  ctx.beginPath(); ctx.moveTo(tb.x, tb.y + tb.h); ctx.lineTo(tb.x + 10, tb.y); ctx.lineTo(tb.x + tb.w - 10, tb.y); ctx.lineTo(tb.x + tb.w, tb.y + tb.h); ctx.closePath();
  ctx.fillStyle = '#fffdf4'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = col; ctx.globalAlpha = 0.8; ctx.fillRect(tb.x, tb.y, tb.w * fr, tb.h); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left'; ctx.fillText(max ? 'MAX RANK' : `XP ${Math.floor(X)} / ${need}`, tb.x, tb.y + tb.h + 18);
  if (mine && xpcCanBuy() && unlOn('shop')) { const mx = xpcCoachMax(c, role); xpcBtn(XPC_COACH_BTN, mx ? 'MAX RANK' : `TRAIN +${XPC.coach.chunk} XP`, xpcCoachPrice(c, role), !mx); ctx.textAlign = 'left'; }   // (XP bank -> coach XP)
  // top right: rating, role stamp, trait stamp
  ctx.fillStyle = 'rgba(59,51,32,0.6)'; ctx.font = 'bold 13px monospace'; ctx.fillText('RATING', STAFF_X, 152);
  starsRow(STAFF_X + 8, 184, c.stars, 15);
  if (c.hc && (career.hcCeil || 5) > 5) {   // the 6th star: red (grey until he earns it)
    const cx = STAFF_X + 8 + 5 * 15 * 2.2, f = Math.max(0, Math.min(1, c.stars - 5));
    drawStar(cx, 184, 15, '#e9d2d2');
    if (f) { ctx.save(); ctx.beginPath(); ctx.rect(cx - 17, 167, 34 * f, 34); ctx.clip(); drawStar(cx, 184, 15, '#e01b1b'); ctx.restore(); }
  }
  const stamp = (txt, x, y, tilt, w) => { ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center';
    const sw = Math.min(w, ctx.measureText(txt).width + 24); ctx.strokeRect(-sw / 2, -20, sw, 40); ctx.fillText(txt, 0, 1, sw - 12); ctx.restore(); };
  stamp(c.role, 740, 180, -0.05, 250);
  if (c.hc) {
    if (mine && redStar()) { Object.assign(RED_BTN, { x: 880, y: 160, w: 320, h: 40 }); menuBtn(RED_BTN, career.redUsed === LEAGUE.year ? 'RED STAR USED' : 'RED STAR: GIVE STAR FACTOR', career.redUsed === LEAGUE.year ? CARD_GRAY : '#e01b1b', 15); }
  } else stamp(`TRAIT: ${traitName(c).toUpperCase()}`, 1040, 180, 0.04, 300);
  ctx.textAlign = 'left'; ctx.fillStyle = INK;
  if (c.hc) staffHC(c, mine, col, INK);
  else if (role === 'oc') staffOC(c, team, col, INK);
  else staffDC(c, team, col, INK);
  if (!c.hc) staffTraitRow(c, col);
}
// --- role diagrams (all from the tendency data: hcTend for the head coach, tendOf(team) = TEND_RAW / STAFF.tend for the coordinators)
const STAFF_DIAG = { y: 226, h: 214, bandY: 452, pie: { x: 450, y: 334, r: 66 }, board: { x: 380, y: 226, w: 360, h: 214 }, right: 760 };   // diagram area; the bottom band (traits / abilities); layout of each
const staffLabel = (t, x, y) => { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(59,51,32,0.6)'; ctx.font = 'bold 13px monospace'; ctx.fillText(t, x, y); };
function staffTile(x, y, w, h, head, val, sub, col) {   // a taped stat tile
  ctx.fillStyle = '#fff3a0'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(59,51,32,0.6)'; uiText(head, x + w / 2, y + 14, w - 8, 22, 12, 1, undefined, w - 8);
  ctx.fillStyle = col; ctx.font = 'bold 24px monospace'; ctx.fillText(val, x + w / 2, y + h / 2 + 4, w - 8);
  if (sub) { ctx.fillStyle = '#3b3320'; uiText(sub, x + w / 2, y + h - 12, w - 8, 20, 12, 1, '#px monospace', w - 8); }
}
function staffPie(cx, cy, r, fr, c1, c2) {   // a pencil pie: fr = the first slice (from 12 o'clock)
  const a0 = -Math.PI / 2, a1 = a0 + fr * Math.PI * 2;
  [[a0, a1, c1], [a1, a0 + Math.PI * 2, c2]].forEach(([s, e, c]) => { if (e - s < 0.001) return; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, s, e); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#3b3320'; ctx.lineWidth = 2.5; ctx.stroke(); });
}
function staffHC(c, mine, col, INK) {
  const D = STAFF_DIAG, u = hcTend(), pc = v => `${Math.round(v * 100)}%`, OR = STAFF_TAB.cols[1];
  staffLabel(u.plays ? 'PASS VS RUN' : 'PASS VS RUN (START VALUES)', STAFF_X, D.y + 10);
  staffPie(D.pie.x, D.pie.y, D.pie.r, u.pass, col, OR);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 16px monospace';
  ctx.fillStyle = col; ctx.fillRect(D.pie.x + 86, D.pie.y - 28, 14, 14); ctx.fillStyle = INK; ctx.fillText(`PASS ${pc(u.pass)}`, D.pie.x + 108, D.pie.y - 21);
  ctx.fillStyle = OR; ctx.fillRect(D.pie.x + 86, D.pie.y - 4, 14, 14); ctx.fillStyle = INK; ctx.fillText(`RUN ${pc(1 - u.pass)}`, D.pie.x + 108, D.pie.y + 3);
  ctx.font = 'bold 14px monospace'; ctx.fillText(u.pass > 0.56 ? 'PASS HEAVY' : u.pass < 0.44 ? 'RUN HEAVY' : 'BALANCED', D.pie.x + 86, D.pie.y + 30);
  // 4th-down aggression: a pencil bar (the markers = conservative / aggressive cut-offs)
  const bx = 690, bw = 230; staffLabel('4TH DOWN: GOES FOR IT', bx, D.y + 10);
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(bx, D.y + 28, bw, 22); penHatch(bx, D.y + 28, bw * Math.min(1, u.go / 0.5), 22, col, 6); penOutline(bx, D.y + 28, bw, 22, 6, INK, 2);
  ctx.fillStyle = INK; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left'; ctx.fillText(`${pc(u.go)}  ${u.go > 0.35 ? 'AGGRESSIVE' : u.go < 0.15 ? 'CONSERVATIVE' : 'SELECTIVE'}`, bx, D.y + 66);
  // headline numbers
  const tiles = [['DEEP SHOTS', pc(u.deep), 'OF THROWS'], ['YDS / THROW', u.ypa.toFixed(1), `${u.ypc.toFixed(1)} YDS / RUSH`], ['SACKED', pc(u.sack), `INT ${pc(u.int)}`]];
  tiles.forEach(([h, v, s], i) => staffTile(690 + i * 168, D.y + 92, 156, 84, h, v, s, col));
  // abilities as sticky notes: locked ones fade and say which star unlocks them
  staffLabel('ABILITIES', STAFF_X, D.bandY + 4);
  HC_ABIL.forEach((a, i) => {
    const on = c.stars >= a.at, x = STAFF_X + i * 272, y = D.bandY + 18, w = 262, h = 56;
    ctx.save(); ctx.globalAlpha = on ? 1 : 0.45; ctx.fillStyle = '#fff3a0'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = on ? '#2e8b57' : INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px monospace'; ctx.fillText(`${on ? '✓ ' : ''}${a.name}`, x + w / 2, y + h / 2, w - 20); ctx.textAlign = 'left'; ctx.restore();   // (name only: no unlock / effect line)
  });
  // main ability: ONE red button at the bottom right; each click cycles NONE -> the 6 abilities -> NONE (a new franchise starts on NONE)
  if (mine && season && !GAMEMODE.side) {
    const b = HC_MAIN_BTN, m = HC_MAIN.find(a => a.id === career.hcMain);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    ctx.fillStyle = INK; uiText(m ? `MAIN ABILITY (${m.side === 'off' ? 'OFFENSE' : 'DEFENSE'})` : 'MAIN ABILITY', b.x - 16, b.y + 16, 380, 24, 15, 1);
    { const r = HC_MORE_BTN(), hv = hoverPt && inBtn(hoverPt, r); ctx.font = 'bold 16px monospace'; ctx.fillStyle = hv ? '#2a62b0' : INK; ctx.fillText('MORE', r.x + r.w - 20, r.y + r.h / 2);   // MORE + a down caret: the description as a popup (hcMoreClick)
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r.x + r.w - 14, r.y + r.h / 2 - 3); ctx.lineTo(r.x + r.w - 9, r.y + r.h / 2 + 3); ctx.lineTo(r.x + r.w - 4, r.y + r.h / 2 - 3); ctx.stroke(); ctx.lineCap = 'butt'; }
    ctx.textAlign = 'left';
    menuBtn(b, m ? m.name : 'NONE', '#c0392b', 20);
  }
}
function staffTraitRow(c, col) {   // a coordinator's trait: what it does, then the upgrade / second-trait buttons (the bottom band)
  if (!unlOn('book')) return;   // (staff traits open with PLAYBOOKS; they still work before that)
  const D = STAFF_DIAG, INK = '#3b3320';
  staffLabel('TRAIT', STAFF_X, D.bandY + 4);
  const lv = traitOn(c, c.trait);
  ctx.font = '15px monospace'; ctx.fillStyle = INK; ctx.fillText(TRAIT_BY[c.trait] ? `${c.trait} ${'I'.repeat(lv)}: ${traitText(c.trait, lv)}${c.trait2 ? `   + ${c.trait2}: ${traitText(c.trait2, 1)}` : ''}` : '', STAFF_X, D.bandY + 26, 800);
  if (c.quirk && STAFF_QUIRKS[c.quirk]) { ctx.fillStyle = '#8a3b12'; ctx.font = 'bold 13px monospace'; ctx.fillText(`QUIRK: ${c.quirk.toUpperCase()} (${STAFF_QUIRKS[c.quirk].text})`, STAFF_X, D.bandY + 44, 800); }
  Object.assign(TRAIT_UP_BTN, { x: STAFF_X, y: D.bandY + 56, w: 400, h: 52 });
  if (c.stars >= 5 && !c.trait2) {
    traitChoices(c).forEach((t, i) => {
      const b = traitPickBtn(i), ph = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * UPG_FX.pulse * Math.PI * 2 - i * 0.5);   // (a soft green pulse rippling along the buttons)
      ctx.save(); ctx.shadowColor = `rgba(90,230,130,${0.4 + 0.4 * ph})`; ctx.shadowBlur = UPG_FX.glow * (0.5 + 0.6 * ph);
      ctx.fillStyle = `rgba(90,230,130,${0.15 + 0.2 * ph})`; ctx.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); ctx.restore();
      menuBtn(b, t.toUpperCase(), IN_GAME_PAPER.go, 12);
    });
  } else if (traitUpReady(c)) menuBtn(TRAIT_UP_BTN, `UPGRADE ${c.trait.toUpperCase()} TO ${'I'.repeat((c.tlvl || 1) + 1)}`, IN_GAME_PAPER.go, 18);
}
function staffOC(c, team, col, INK) {
  const D = STAFF_DIAG, B = D.board, t = tendOf(team), pass = t.pass;
  // his favorite formation (FORMS, ocFavForm), drawn on the board; his go-to run and pass call from it (a weak OC's can be a bad pairing)
  const fav = ocFavForm(team), calls = ocCalls(team, fav), fx = B.x, fy = D.y + 24, fw = 340, fh = 186;
  staffLabel(`FAVORITE FORMATION: ${fav.short} (${fav.pers} PERS.)`, B.x, D.y + 10);
  drawFormation(fav, fx, fy, fw, fh - 40, {});
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(fx, fy + fh - 40, fw, 40); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(fx, fy, fw, fh);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 12px monospace';
  calls.forEach((c, i) => { const y = fy + fh - 29 + i * 17; ctx.fillStyle = INK; ctx.fillText(`GO-TO ${c.t.toUpperCase()}:`, fx + 8, y); ctx.fillStyle = c.good ? '#2e8b57' : '#c0392b'; ctx.fillText(`${c.n.toUpperCase()}${c.good ? '' : '  (POOR FIT)'}`, fx + 112, y, fw - 120); });
  ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.fillText(pass ? 'LEANS PASS' : 'LEANS RUN', fx + fw - 8, fy + fh - 29);
  // tendency tiles
  const rx = D.right + 20, four = t.fourth >= 1.5 ? 'OFTEN' : t.fourth > 0.7 ? 'SOMETIMES' : 'RARELY';
  staffLabel('TENDENCIES', rx, D.y + 10);
  staffTile(rx, D.y + 24, 200, 80, 'OFFENSE LEANS', pass ? 'PASS' : 'RUN', `ODDS ${pass ? '+' : '-'}${Math.round(TEND_PASS * 100)}% TO PASS`, col);
  staffTile(rx + 214, D.y + 24, 200, 80, '4TH DOWN: GO FOR IT', four, `x${t.fourth} VS A NORMAL TEAM`, col);
  // your players that fit
  const groups = pass ? ['QB', 'WR', 'TE'] : ['RB', 'OL'], fit = (ROSTER[MATCH.you] || []).filter(p => groups.includes(p.group) && !isOut(p)).sort((a, b) => b.stars - a.stars).slice(0, 4);
  staffLabel(`STAR PLAYERS (${groups.join(' / ')})`, rx, D.y + 126);
  fit.forEach((p, i) => {
    const x = rx + 40 + i * 104, R = 13.5 * 1.9;
    drawPortrait(p, x, D.y + 146 + R * 2 * 0.5 + R * 0.5, 1.9, MATCH.you);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; uiText(p.name.split(' ').slice(-1)[0].toUpperCase(), x, D.y + 202, 100, 16, 12, 1, undefined, 100);
    ctx.fillStyle = '#b07a10'; uiText(`${p.tag} ${p.stars}★`, x, D.y + 218, 100, 16, 13, 1, undefined, 100);
  });
}
function staffDC(c, team, col, INK) {
  const D = STAFF_DIAG, B = D.board, t = tendOf(team), BD = '#26372f', CH = 'rgba(245,245,235,0.9)';
  staffLabel('SCHEME BOARD', B.x, D.y + 10);
  const bx = B.x, by = D.y + 24, bw = 340, bh = 190, los = by + 62;
  ctx.fillStyle = BD; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 5; ctx.strokeRect(bx, by, bw, bh);
  ctx.strokeStyle = CH; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.moveTo(bx + 8, los); ctx.lineTo(bx + bw - 8, los); ctx.stroke(); ctx.setLineDash([]);   // the line of scrimmage
  const ex = (x, y, f = CH) => { ctx.strokeStyle = f; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke(); };
  // the deep zones for his main shell: 2 halves, 3 thirds or 4 quarters
  const n = t.shell, zx = bx + 14, zw = bw - 28, zy = by + 112;
  ctx.strokeStyle = 'rgba(245,245,235,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.strokeRect(zx, zy, zw, by + bh - 10 - zy);
  for (let k = 1; k < n; k++) { ctx.beginPath(); ctx.moveTo(zx + zw * k / n, zy); ctx.lineTo(zx + zw * k / n, by + bh - 10); ctx.stroke(); } ctx.setLineDash([]);
  (n === 3 ? [1.5] : n === 2 ? [0.5, 1.5] : [1, 3]).forEach(k => ex(zx + zw * k / n, zy + 34));   // safeties (3 = one high, 4 = two of the four quarters)
  for (let k = 0; k < 4; k++) ex(bx + 90 + k * 54, los + 14);   // line
  [bx + 130, bx + 170, bx + 210].forEach(x => ex(x, los + 44));   // linebackers
  const cy = t.press ? los + 14 : los + 50; ex(bx + 30, cy); ex(bx + bw - 30, cy);   // corners: up on the line (press) or off
  // blitz arrows from the linebackers (how many: his blitz tendency)
  const nb = { H: 3, M: 2, L: 1 }[Object.keys(TEND_BLITZ).find(k => TEND_BLITZ[k] === t.blitz)] || 1;
  [bx + 170, bx + 130, bx + 210].slice(0, nb).forEach(x => { ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, los + 36); ctx.lineTo(x, by + 16); ctx.stroke(); ctx.fillStyle = '#ff8a7a'; ctx.beginPath(); ctx.moveTo(x, by + 8); ctx.lineTo(x - 7, by + 22); ctx.lineTo(x + 7, by + 22); ctx.closePath(); ctx.fill(); });
  ctx.fillStyle = CH; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`COVER ${n}`, zx + 6, zy + 12);
  if (t.c0) { ctx.fillStyle = '#ff8a7a'; ctx.textAlign = 'right'; ctx.fillText('COVER 0: OFTEN', bx + bw - 12, zy + 12); }
  // dials
  const dial = (cx, cy, fr, head, txt) => {
    ctx.strokeStyle = 'rgba(59,51,32,0.3)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, 34, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, cy, 34, Math.PI, Math.PI + Math.PI * Math.max(0.04, Math.min(1, fr))); ctx.stroke(); ctx.lineCap = 'butt';
    const a = Math.PI + Math.PI * Math.max(0, Math.min(1, fr)); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(59,51,32,0.7)'; uiText(head, cx, cy + 16, 108, 18, 12, 1, undefined, 108); ctx.font = 'bold 15px monospace'; ctx.fillStyle = INK; ctx.fillText(txt, cx, cy + 34, 108);
  };
  const rx = D.right + 20, dy = D.y + 80, lv = { H: 'HIGH', M: 'MEDIUM', L: 'LOW' }[Object.keys(TEND_BLITZ).find(k => TEND_BLITZ[k] === t.blitz)] || 'MEDIUM';
  staffLabel('TENDENCIES', rx, D.y + 10);
  dial(rx + 52, dy, t.blitzCall / TEND_CALL.blitz.H, 'BLITZ', lv);
  dial(rx + 162, dy, t.press ? 0.9 : 0.2, 'CORNERS', t.press ? 'PRESS' : 'OFF');
  dial(rx + 272, dy, (t.shell - 1) / 4, 'MAIN SHELL', `COVER ${t.shell}`);
  dial(rx + 382, dy, t.c0 ? 0.9 : 0.1, 'COVER 0', t.c0 ? 'OFTEN' : 'RARE');
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '14px monospace';
  [`BLITZ CALLS: ${Math.round(t.blitzCall * 100)}% OF SNAPS`, `SIM SACK ODDS x${t.blitz} ON HIS BLITZES`, t.c0 ? `COVER 0 ON ${Math.round(TEND_C0.rate * 100)}% OF SNAPS (+${Math.round(TEND_C0.sack * 100)}% SACKS, BIG GAINS x${TEND_C0.gain})` : 'RARELY CALLS COVER 0'].forEach((l, i) => ctx.fillText(l, rx, D.y + 150 + i * 22, 440));
}
function drawStaff() {
  const team = MATCH.you, staff = staffOf(team);
  paperBg();
  if (staffView.team && (staffView.team === MATCH.you || !foOn() || !STAFF[staffView.team])) staffView.team = null;
  if (staffView.team) { drawFoView(staffView.team); return; }   // (another team's front office: read-only + POACH)
  if (staffView.sel == null && foOn()) menuBtn(FO_TITLE_BTN, '', RES.bright, 20);   // (the title is a menu: any team's front office)
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const title = staffView.sel == null ? `${NFL[team].city.toUpperCase()} FRONT OFFICE${foOn() ? ' ▾' : ''}` : `${NFL[team].city.toUpperCase()} COACHING STAFF`;   // (the folder's role stamp names the role once)
  uiTitle(title, W / 2, 44, 40);
  const tw = ctx.measureText(title).width / 2;
  drawLogo(team, W / 2 - tw - 40, 44, 50); drawLogo(team, W / 2 + tw + 40, 44, 50);
  if (xpcOn()) coinBox(STAFF_COIN.x, STAFF_COIN.y, LEAGUE.coins, RES.bright);   // (credits / XP bank: click to flip)
  if (staffView.sel == null && ygOn()) menuBtn(YGOALS_BTN, 'YEARLY\nGOALS', IN_GAME_PAPER.yellow, 17);   // (this season's 5 yearly goals: the weekly GOALS tab's yellow, top left)
  if (staffView.sel == null) {
    if (foOn()) { ctx.save(); ctx.fillStyle = 'rgba(214,190,140,0.75)'; for (const [x, r] of [[FO_TITLE_BTN.x + 30, -0.5], [FO_TITLE_BTN.x + FO_TITLE_BTN.w - 30, 0.5]]) { ctx.save(); ctx.translate(x, FO_TITLE_BTN.y + 6); ctx.rotate(r); ctx.fillRect(-26, -9, 52, 18); ctx.restore(); } ctx.restore(); }   // (the title is a label strip taped to the drawer front)
    drawFoDrawer(FOT.tab === 'staff' || !contractsOn());
    drawFoTabs();
    if (FOT.tab === 'hc') drawHcTab(); else if (FOT.tab === 'pl') drawPlTab();
    else staff.forEach((c, i) => {
      if (team === MATCH.you && coachUpgReady(c, team)) {   // an upgrade is ready: a pulsing green glow behind the card
        const b = STAFF_CARDS[i], k = upgPulse();
        ctx.save(); ctx.shadowColor = `rgba(90,230,130,${0.5 + 0.4 * k})`; ctx.shadowBlur = 14 + UPG_FX.glow * k; ctx.fillStyle = 'rgba(90,230,130,0.5)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.restore();
      }
      menuBtn(STAFF_CARDS[i], '', FOLDER.manila, 20, b => drawStaffCard(b, c, team));
    });
    // (no cap display here: the bottom row is TRADES / FREE AGENTS / HIRING BOARD / the +25M cap button)
    foRow(team);   // (TRADES / FREE AGENTS / STAFF & HIRING / DRAFT BOARD as they open, centred; locked ones off screen)
    if (FOT.tab === 'staff') drawConSmall();
    for (const b of [...FO_ROW_ON, BACK_BTN]) foDivider(b);   // (index-card dividers standing at the drawer's front edge)
    if (FO_ROW_ON.includes(FO_HIRE_BTN)) menuBtn(FO_HIRE_BTN, 'STAFF & HIRING', RES.bright, 20);   // (the staff screen, which has its own HIRING BOARD)
    if (unlOn('scouts')) { menuBtn(CAP_UP_BTN, 'DRAFT BOARD', xpcOn() ? RES.bright : CARD_GRAY, 20, null, xpcOn()); unlFlash(CAP_UP_BTN, 'scouts'); }   // (where TEAM UPGRADES was: the midseason draft board, your franchise only)
    if (unlOn('fa')) { menuBtn(FO_FA_BTN, 'FREE AGENTS', RES.bright, 20); unlFlash(FO_FA_BTN, 'fa'); }
    if (unlOn('trade')) { menuBtn(FO_TR_BTN, 'TRADES', RES.bright, 20); if (team === MATCH.you) redDot(FO_TR_BTN, offersNew()); }
    drawCapFx();
  } else drawStaffFolder(team, staff);
  if (staffView.sel >= 1 && team === MATCH.you && season && !GAMEMODE.side) menuBtn(STAFF_HIRE_BTN, 'HIRING BOARD', RES.bright, 20);
  if (staffView.sel >= 1 && team === MATCH.you && season && !GAMEMODE.side && xpcOn() && unlOn('book')) menuBtn(BOOK_BTN, 'PLAYBOOK', '#fff3a0', 22);   // (his binder)
  if (staffView.sel === 0 && team === MATCH.you && season && !GAMEMODE.side) { const ok = jobsOn(); menuBtn(MOVE_BTN, 'JOB MARKET', ok ? RES.bright : CARD_GRAY, HC_ROW.fs, null, ok); }   // (all year)
  if (staffView.sel === 0 && team === MATCH.you && season && !GAMEMODE.side) menuBtn(RETIRE_BTN, career.retired ? 'RETIRED' : 'RETIRE', career.retired ? CARD_GRAY : RES.bright, HC_ROW.fs, null, !career.retired);
  if (staffView.sel === 0 && team === MATCH.you && season && !GAMEMODE.side && !career.retired) menuBtn(HC_FACE_BTN, 'FACE', RES.bright, HC_ROW.fs);
  if (redUI.on) drawRedPick();
  else menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (foMsg && performance.now() - foMsg.t < 3500 && !NG) {   // a line about the last deal (signed / refused / locked)
    ctx.font = 'bold 17px monospace'; const w = Math.min(1100, ctx.measureText(foMsg.text).width + 36);
    ctx.fillStyle = RES.strip; ctx.fillRect(W / 2 - w / 2, 608, w, 30); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(W / 2 - w / 2, 608, w, 30);
    ctx.fillStyle = '#22305a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(foMsg.text, W / 2, 624, 1060);
  }
  if (NG) drawNegotiate();
}
// red star picker: any player of yours with an ability that is not yet a star factor
const redUI = { on: false, page: 0 }, RED_BTN = { x: 930, y: 140, w: 270, h: 46 }, RED_PER = 10;
const RED_ROW = rectCache(i => ({ x: 200, y: 130 + i * 42, w: 880, h: 38 })), RED_PREV = { x: 200, y: 560, w: 120, h: 44 }, RED_NEXT = { x: 960, y: 560, w: 120, h: 44 }, RED_CLOSE = { x: 560, y: 560, w: 160, h: 44 };
const redList = () => (ROSTER[MATCH.you] || []).filter(p => p.ability && p.tier && p.tier !== 'X').sort((a, b) => b.stars - a.stars);
function drawRedPick() {
  const L = redList(), pages = Math.max(1, Math.ceil(L.length / RED_PER));
  redUI.page = Math.min(redUI.page, pages - 1);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H); uiModal();
  resPanel(170, 80, 940, 540, [['RED STAR: PICK A PLAYER TO GIVE A STAR FACTOR', null]], '#e01b1b');
  L.slice(redUI.page * RED_PER, redUI.page * RED_PER + RED_PER).forEach((p, i) => {
    menuBtn(RED_ROW(i), `${p.name}  ${p.group}  ${p.stars}★   ${abilName(p.ability)} (${p.tier})  ->  STAR FACTOR`, RES.bright, 18);
  });
  if (!L.length) { ctx.fillStyle = RES.dim; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.fillText('EVERY PLAYER ALREADY HAS ONE', W / 2, 300); }
  if (redUI.page > 0) menuBtn(RED_PREV, '< PREV', RES.bright, 18);
  if (redUI.page < pages - 1) menuBtn(RED_NEXT, 'NEXT >', RES.bright, 18);
  menuBtn(RED_CLOSE, 'CLOSE', RES.bright, 18);
}
function redClick(pt) {
  const L = redList();
  if (inBtn(pt, RED_CLOSE)) { redUI.on = false; return; }
  if (redUI.page > 0 && inBtn(pt, RED_PREV)) { redUI.page--; return; }
  if (inBtn(pt, RED_NEXT)) { redUI.page++; return; }
  const i = Array.from({ length: RED_PER }, (_, j) => j).find(j => inBtn(pt, RED_ROW(j)));
  const p = i != null ? L[redUI.page * RED_PER + i] : null;
  if (p) offPopShow(abilPop(p, abilAfter(p, 'X'), { from: p.ability, title: 'RED STAR', lines: [...wrapLines(`Give ${p.name} a star factor? ${abilName(p.ability)} becomes ${abilName(abilAfter(p, 'X'))}.`, POP_DEMO.wrap), 'One use per season.'], btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => { redGive(p); redUI.on = false; upgradeSfx(); autosaveSoon(); } }] }));
}
const STAFF_HIRE_BTN = { x: 930, y: 628, w: 290, h: 56 };
const FO_HIRE_BTN = { x: 20, y: 636, w: 270, h: 64 };   // front office main page: STAFF & HIRING (the staff screen, 'hire'; BACK returns here)
const FO_FA_BTN = {}, FO_TR_BTN = {};   // (FO_* = the front office's bottom-row copies)
const FO_ROW = { c: 690, w: 270, gap: 16, y: 636, h: 64, off: -9999 }, FO_ROW_ON = [];   // (the front office's bottom row, centred on c; FO_ROW_ON = the buttons drawn this paint)
function foRow(team) {
  const R = FO_ROW, all = [FO_TR_BTN, FO_FA_BTN, FO_HIRE_BTN, CAP_UP_BTN]; FO_ROW_ON.length = 0;
  if (unlOn('trade')) FO_ROW_ON.push(FO_TR_BTN); if (unlOn('fa')) FO_ROW_ON.push(FO_FA_BTN); if (season && !GAMEMODE.side && team === MATCH.you) FO_ROW_ON.push(FO_HIRE_BTN); if (unlOn('scouts')) FO_ROW_ON.push(CAP_UP_BTN);
  for (const b of all) Object.assign(b, { x: R.off, y: R.y, w: R.w, h: R.h });
  const tot = FO_ROW_ON.length * R.w + Math.max(0, FO_ROW_ON.length - 1) * R.gap;
  FO_ROW_ON.forEach((b, i) => { b.x = Math.round(R.c - tot / 2 + i * (R.w + R.gap)); });
}

const HC_MAIN_BTN = { x: 990, y: 625, w: 260, h: 80 };
const HC_MORE_BTN = () => ({ x: HC_MAIN_BTN.x - 112, y: HC_MAIN_BTN.y + 30, w: 96, h: 30 });   // MORE under the MAIN ABILITY label
function hcMoreClick() {   // the main ability's description, one line (copy rules)
  const m = HC_MAIN.find(a => a.id === career.hcMain);
  offPopShow({ title: m ? m.name : 'MAIN ABILITY', lines: [m ? m.desc[0].toUpperCase() + m.desc.slice(1) : 'Tap the red button to pick one'] });
}   // (head coach page, bottom right, mirrors RETIRE: cycles the main ability)
let staffNameOn = false;   // typing a new name for the open coordinator
const STAFF_NAME_BTN = { x: 100, y: STAFF_L.nameY, w: 220, h: 40 }, STAFF_NAME_MAX = 22;
function staffNameSet(on) {   // the open coordinator's name field opens / closes (the phone keyboard with it)
  const c = (STAFF[MATCH.you] || {})[staffView.sel === 1 ? 'oc' : 'dc']; staffNameOn = on && !!c;
  kbField('staff', staffNameOn, () => (c && c.name) || '', v => { if (c) c.name = String(v).replace(/[^A-Za-z0-9 '\-.]/g, '').slice(0, STAFF_NAME_MAX); }, () => staffNameDone(c), STAFF_NAME_MAX);
}
function staffNameDone(c) { staffNameSet(false); if (c && !c.name.trim()) c.name = 'COACH'; autosaveSoon(); }
function staffNameKey(e) {   // true if the key was taken
  if (!staffNameOn || !results || results.screen !== 'staff' || staffView.sel == null || staffView.sel < 1) return false;
  const c = (STAFF[MATCH.you] || {})[staffView.sel === 1 ? 'oc' : 'dc']; if (!c) return false;
  if (txtEditKey(e, 'staff', () => c.name || '', v => { c.name = v; }, STAFF_NAME_MAX, /[^A-Za-z0-9 '\-.]/g)) return true;
  const s = c.name || '';
  if (e.key === 'Enter' || e.key === 'Escape') staffNameDone(c);
  else if (e.key === 'Backspace') c.name = s.slice(0, -1);
  else if (!e.ctrlKey && !e.metaKey && e.key.length === 1 && /[A-Za-z0-9 '\-.]/.test(e.key) && s.length < STAFF_NAME_MAX) c.name = s + e.key;
  else return false;
  e.preventDefault(); return true;
}
// --- front office viewer + poaching: the FRONT OFFICE title is a menu (the roster screen's team picker, teamPick 'front'). Another team's front
// office (staffView.team) is read-only: head coach, coordinators (with tendencies), trainers, scouts; POACH (tunables POACH) on everyone but the head coach.
const FO_TITLE_BTN = { x: W / 2 - 380, y: 8, w: 760, h: 72 };
const FO_CARDS = [{ x: 40, y: 96, w: 390, h: 262 }, { x: 445, y: 96, w: 390, h: 262 }, { x: 850, y: 96, w: 390, h: 262 }, ...[0, 1, 2, 3].map(i => ({ x: 40 + i * 303, y: 372, w: 291, h: 236 }))];
const FO_POACH = FO_CARDS.map(b => ({ x: b.x + b.w - 118, y: b.y + b.h - 44, w: 106, h: 34 }));
const FO_ROLES = [null, 'oc', 'dc', 'to', 'td', 'so', 'sd'];   // the card in each slot (0 = the head coach)
let POA = null, foMsg = null;   // the offer popup { team, role, sal, cred }; a line under the cards { t, text }
const PO_P = { x: 140, y: 100, w: 1000, h: 560 };
const PO_BTN = { sm: { x: 720, y: 290, w: 58, h: 48 }, sp: { x: 1040, y: 290, w: 58, h: 48 }, cm: { x: 720, y: 356, w: 58, h: 48 }, cp: { x: 1040, y: 356, w: 58, h: 48 }, cancel: { x: 180, y: 576, w: 300, h: 62 }, offer: { x: 800, y: 576, w: 300, h: 62 } };
const foOn = () => xpcOn() && unlOn('league');   // your franchise only (other teams' offices open with THE LEAGUE)
function foFill(team) {   // another team's staff, filled in the first time it is looked at: a head coach, the coordinators' pay / age / specialty, two trainers, two scouts
  const s = STAFF[team], t = (s.tend || TEND_RAW[team] || 'P S M 3 0 O').split(' ');
  if (!s.hc || !s.hc.name) s.hc = Object.assign(s.hc || {}, { name: `${pick(NAME_FIRST)} ${pick(NAME_LAST)}`, face: makeFace(Math.random, true) });   // (his stars may already be there: cpuHc)
  staffAged(s.hc, 'hc');   // (other teams' head coaches get an age from their face; old saves too)
  for (const r of ['oc', 'dc']) { const p = s[r]; if (!p.spec) p.spec = r === 'oc' ? (t[0] === 'P' ? 'PASS-HEAVY' : 'RUN-HEAVY') : t[2] === 'L' ? 'COVERAGE' : t[2] === 'H' && t[4] === '1' ? 'BLITZ-HAPPY' : 'RUN-STOPPER'; hireFill(p, r); if (p.quirk === undefined) p.quirk = hireQuirk(r); }
  if (!s.tr) s.tr = { off: pracTrainerNew('off'), def: pracTrainerNew('def') };
  scoutsOf(team);
  return s;
}
const foGet = (team, role) => { const s = foFill(team), side = HIRE_ROLE[role].side; return role === 'oc' || role === 'dc' ? s[role] : isScout(role) ? s.sc[side] : s.tr[side]; };
function foSet(team, role, p) { const s = STAFF[team], side = HIRE_ROLE[role].side; if (role === 'oc' || role === 'dc') { s[role] = p; recalcTeamStars(); } else if (isScout(role)) s.sc[side] = p; else s.tr[side] = p; }
// scouting another team's staff: a card is redacted until scouted (POACH.scoutK of the poach's least credits, at least 1); a report lasts the season
// (LEAGUE.foScout = { y: year, n: [names] }: by name, so it survives him moving teams or being replaced). DOS = the open dossier { team, role, t0, fresh }.
let DOS = null;
const DOS_P = { x: 170, y: 70, w: 940, h: 600 };
const DOS_BTN = { poach: { x: 200, y: 580, w: 220, h: 80 }, book: { x: 440, y: 580, w: 220, h: 80 }, close: { x: 860, y: 580, w: 220, h: 80 } };
const foScouted = p => !!p && !!LEAGUE.foScout && LEAGUE.foScout.y === LEAGUE.year && LEAGUE.foScout.n.includes(p.name);
const foScoutCost = p => Math.max(1, Math.round(poachCredMin(p) * POACH.scoutK));
const foStarRange = p => { const h = bdHash(`${p.name}|${LEAGUE.year}`), lo = Math.max(1, Math.floor(p.stars) - (h < 0.55 ? 1 : 0)), hi = Math.min(5, Math.ceil(p.stars) + (h > 0.4 ? 1 : 0)); return lo === hi ? `${lo}★` : `${lo}-${hi}★ ?`; };
const poachWord = pr => pr < 0.3 ? 'UNLIKELY' : pr < 0.6 ? 'POSSIBLE' : 'LIKELY';
function foScout(team, role, b) {   // pay and open his dossier
  const p = foGet(team, role), cost = foScoutCost(p);
  if (foScouted(p)) { DOS = { team, role, t0: uiNow(), fresh: false }; return; }
  if (LEAGUE.coins < cost) { foMsg = { t: performance.now(), text: `NEED ${cost} ¤ TO SCOUT HIM` }; return; }
  LEAGUE.coins -= cost; try { spendFx(b, cost); } catch (e) {}
  if (!LEAGUE.foScout || LEAGUE.foScout.y !== LEAGUE.year) LEAGUE.foScout = { y: LEAGUE.year, n: [] };
  LEAGUE.foScout.n.push(p.name); DOS = { team, role, t0: uiNow(), fresh: true }; autosaveSoon();
}
function drawDossier() {   // the scout report: a manila dossier, the photo clipped on, black bars peeling off, SCOUTED stamp
  const P = DOS_P, p = foGet(DOS.team, DOS.role), coord = DOS.role === 'oc' || DOS.role === 'dc', a = DOS.fresh ? (uiNow() - DOS.t0) / 900 : 9;
  if (a < 1.6) menuMoving = true;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H); uiModal();
  ctx.fillStyle = 'rgba(40,25,5,0.3)'; ctx.fillRect(P.x + 8, P.y + 10, P.w, P.h);
  ctx.fillStyle = FOLDER.manila; ctx.fillRect(P.x, P.y, P.w, P.h); ctx.fillRect(P.x + 30, P.y - 26, 220, 30); penOutline(P.x, P.y, P.w, P.h, 21);
  ctx.fillStyle = RES.line; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('SCOUT REPORT', P.x + 44, P.y - 11);
  const px = P.x + 40, py = P.y + 40;   // the photo, paper-clipped
  ctx.save(); ctx.translate(px + 80, py + 90); ctx.rotate(-0.04); ctx.fillStyle = '#ffffff'; ctx.fillRect(-86, -96, 172, 192); ctx.fillStyle = '#c9d6e6'; ctx.fillRect(-76, -86, 152, 152);
  ctx.save(); ctx.beginPath(); ctx.rect(-76, -86, 152, 152); ctx.clip(); drawAvatar(p.face, 0, -10, 70, { shirt: DOS.role === 'dc' || DOS.role === 'td' || DOS.role === 'sd' ? '#b82a30' : '#2a62b0' }); ctx.restore();
  ctx.fillStyle = RES.line; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText(p.name, 0, 82, 160); ctx.restore();
  ctx.strokeStyle = '#8a8f99'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px + 60, py - 18); ctx.lineTo(px + 60, py + 26); ctx.arc(px + 70, py + 26, 10, Math.PI, 0, true); ctx.lineTo(px + 80, py - 10); ctx.stroke();   // (the clip)
  const tx = P.x + 270, tw = P.w - 300, line = (lab, val, i) => {
    const y = P.y + 54 + i * 40;
    ctx.fillStyle = RES.dim; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left'; ctx.fillText(lab, tx, y);
    ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace'; ctx.fillText(val, tx + 170, y, tw - 180);
    const k = Math.max(0, Math.min(1, a - i * 0.08)); if (k < 1) { ctx.fillStyle = '#111111'; const bw = (tw - 170) * (1 - k); ctx.fillRect(tx + 166 + (tw - 170) * k, y - 12, bw, 24); }   // (the bar peels off to the right)
  };
  const lv = traitOn(p, p.trait), s = STAFF[DOS.team] || {}, t = (s.tend || TEND_RAW[DOS.team] || 'P S M 3 0 O').split(' '), w = { O: 'OFTEN', S: 'SOMETIMES', R: 'RARELY', H: 'HIGH', M: 'MEDIUM', L: 'LOW' };
  const rows = [['ROLE', HIRE_ROLE[DOS.role].label], ['TRUE STARS', `${p.stars} ★`], ['TRAIT', p.trait ? `${p.trait} ${'I'.repeat(lv)}${p.trait2 ? ' + ' + p.trait2 : ''}` : '-'], ['QUIRK', p.quirk || 'NONE'], ['SPECIALTY', p.spec || '-'],
    ['TENDENCIES', DOS.role === 'oc' ? `${t[0] === 'P' ? 'PASS' : 'RUN'} FIRST, 4TH: ${w[t[1]]}` : DOS.role === 'dc' ? `BLITZ ${w[t[2]]}, COVER ${t[3]}, ${t[5] === 'P' ? 'PRESS' : 'OFF'}` : '-'],
    ['GO-TO CALLS', DOS.role === 'oc' ? ocCalls(DOS.team, ocFavForm(DOS.team)).map(c => c.n).join(', ') : DOS.role === 'dc' ? `${DC_FAMS[dcFamOf(p)].name}: ${dcBookOf(p).slice(0, 3).map(covShow).join(', ')}` : '-'],   // (DC: his scheme family + favourite calls, defense) ['CONTRACT', `${yrWord(p.years)} AT $${(p.sal || 0).toFixed(1)}M`],
    ['POACH CHANCE', poachWord(poachP(p, DOS.team, r1(p.sal * POACH.minRaise), poachCredMin(p)))]];
  rows.forEach(([l, v], i) => line(l, v, i));
  if (a > 1.2) conStamp(P.x + 150, P.y + 300, 'SCOUTED', FOLDER.stamp, -0.18, 26);
  const lock = poachLocked(p);
  if (unlOn('poach')) menuBtn(DOS_BTN.poach, lock ? 'NO' : 'POACH', lock ? CARD_GRAY : '#6cc070', 22, null, !lock);
  if (coord) menuBtn(DOS_BTN.book, 'HIS BINDER', RES.bright, 22);
  menuBtn(DOS_BTN.close, 'CLOSE', RES.bright, 22);
}
function dossierClick(pt) {
  const p = foGet(DOS.team, DOS.role);
  if (inBtn(pt, DOS_BTN.close) || !inBtn(pt, DOS_P)) { DOS = null; return; }
  if (unlOn('poach') && inBtn(pt, DOS_BTN.poach) && !poachLocked(p)) { const { team, role } = DOS; DOS = null; poachOpen(team, role); return; }
  if ((DOS.role === 'oc' || DOS.role === 'dc') && inBtn(pt, DOS_BTN.book)) { bookOpen(DOS.team, DOS.role, true); return; }
}
const poachNow = () => LEAGUE.year * POACH.yearWeeks + (season.offseason ? POACH.yearWeeks - 1 : season.week);   // a running week count
const poachLocked = p => (p.lock || 0) > poachNow();
const poachCredMin = p => POACH.credMin + Math.round(POACH.credStar * p.stars);
function poachP(p, team, sal, cred) {   // chance he says yes: how far the offer beats his pay, minus his stars and his team's winning
  let w = 0.5; try { const T = seasonTable()[team]; if (T && T.w + T.l + T.t) w = winPct(T); } catch (e) {}
  const q = p.quirk === 'Loyal' ? STAFF_QUIRKS.Loyal.poach : p.quirk === 'Climber' ? STAFF_QUIRKS.Climber.poach : 1;   // (Loyal stays put, a Climber listens)
  return Math.max(POACH.pMin, Math.min(POACH.pMax, (POACH.base + POACH.perRaise * (sal / p.sal - POACH.minRaise) + POACH.perCred * (cred - poachCredMin(p)) - POACH.perStar * (p.stars - 1) - POACH.perWin * (w - 0.5)) * q));
}
function poachOpen(team, role) { const p = foGet(team, role); POA = { team, role, sal: r1(p.sal * POACH.minRaise), cred: poachCredMin(p) }; }
function poachOffer() {
  const { team, role, sal, cred } = POA, t = foGet(team, role), cur = hireFill(hireGet(role), role), after = r1(crewPay() - cur.sal + sal), cost = cred + buyoutOf(cur), say = text => { foMsg = { t: performance.now(), text }; };
  if (after > staffBudget()) { say(`OVER BUDGET: ${after}M OF ${staffBudget()}M`); return; }
  if (LEAGUE.coins < cost) { say(`NEED ${cost} ¤${cost > cred ? ` (${cred} + ${cost - cred} TO BUY OUT ${cur.name})` : ''}`); return; }
  POA = null;
  if (Math.random() >= poachP(t, team, sal, cred)) { t.lock = poachNow() + POACH.lockWeeks; say(`${t.name} SAID NO: HE WON'T TALK FOR ${POACH.lockWeeks} WEEKS`); autosaveSoon(); return; }
  LEAGUE.coins -= cost;
  const pool = hirePool()[role], rep = pool.length ? pool.splice(rint(0, pool.length - 1), 1)[0] : hireCand(role), short = HIRE_ROLE[role].short;
  foSet(team, role, hirePerson(rep, rep.ask, rep.want));   // (they fill the job from the hiring pool)
  if (!cur.interim) pool.push({ role, name: cur.name, stars: cur.stars, spec: cur.spec, trait: cur.trait, trait2: cur.trait2 || null, age: cur.age, ask: r1(cur.sal), want: Math.max(1, cur.years || 1), lo: cur.stars, hi: cur.stars, scouted: true, refused: false, face: cur.face });   // (your old man: on the hiring board)
  const mine = { ...t, sal, years: POACH.years }; delete mine.lock; delete mine.lines; delete mine.asg;
  hireSet(role, mine); cardShowStaff(mine, role, 'POACHED');
  (LEAGUE.coachNews = LEAGUE.coachNews || []).push(`You hired ${t.name} (${short}, ${t.stars} stars) away from the ${teamFull(team)} for $${sal.toFixed(1)}M a year. ${rep.name} takes over there${cur.interim ? '' : `, and ${cur.name} is on the hiring board`}.`);
  say(`${t.name} JOINS YOU`); upgradeSfx(); autosaveSoon();
}
function foCard(i, team, c, label, lines, role) {
  const b = FO_CARDS[i], off = label.startsWith('OFF'), col = !role ? '#22305a' : off ? '#2a62b0' : '#b82a30', [main] = kitColors(team, 'home'), big = i < 3;
  ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.fillRect(b.x + 4, b.y + 5, b.w, b.h);
  ctx.fillStyle = FOLDER.manila; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(b.x, b.y, b.w, b.h);   // (a manila folder, like your own)
  ctx.fillStyle = col; ctx.fillRect(b.x + 8, b.y + 8, b.w - 16, 28); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(label, b.x + 18, b.y + 23, b.w - 36, 28, 15, 1, undefined, b.w - 36);
  const ax = b.x + 54, ay = b.y + 86;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, 40, 0, Math.PI * 2); ctx.fillStyle = mixHex(main, 0.72, 255); ctx.fill(); ctx.clip(); drawAvatar(c.face, ax, ay, 37, { shirt: !role || off ? '#2a62b0' : '#b82a30' }); ctx.restore();
  ctx.beginPath(); ctx.arc(ax, ay, 40, 0, Math.PI * 2); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = RES.line; ctx.font = `bold ${big ? 20 : 17}px monospace`; ctx.textAlign = 'left'; uiText(c.name, b.x + 106, b.y + 62, b.w - 116, 32, big ? 20 : 17, 1, undefined, b.w - 116);
  if (role && foOn() && !foScouted(c)) {   // (redacted until you scout him: name, role and a star range only)
    ctx.fillStyle = RES.line; ctx.font = 'bold 16px monospace'; ctx.fillText(foStarRange(c), b.x + 106, b.y + 88);
    ctx.fillStyle = '#111111'; ctx.fillRect(b.x + 106, b.y + 103, Math.min(200, b.w - 120), 16);
    lines.filter(Boolean).slice(0, big ? 5 : 3).forEach((l, j) => ctx.fillRect(b.x + 16, b.y + 138 + j * 19, Math.min(b.w - 32, 120 + (strHash(l) % 160)), 14));
    menuBtn(FO_POACH[i], `SCOUT ${foScoutCost(c)}¤`, '#ffd23f', 15);
    return;
  }
  starsRow(b.x + 114, b.y + 88, c.stars, big ? 11 : 10);
  if (role && c.quirk) { ctx.save(); ctx.translate(b.x + b.w - 70, b.y + 52); ctx.rotate(0.08); ctx.fillStyle = '#ffb07a'; ctx.fillRect(-48, -11, 96, 22); ctx.fillStyle = RES.line; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText(c.quirk.toUpperCase(), 0, 1, 90); ctx.restore(); ctx.textAlign = 'left'; }   // (the quirk sticker)
  ctx.fillStyle = RES.gold; ctx.font = 'bold 13px monospace';
  if (role) uiText([c.spec, c.trait ? traitName(c).toUpperCase() : ''].filter(Boolean).join('  /  '), b.x + 106, b.y + 112, b.w - 116, 24, 13, 1, undefined, b.w - 116);
  ctx.fillStyle = RES.line; ctx.font = '13px monospace';
  if (TOUCH) { ctx.textBaseline = 'top'; uiWrap(lines.filter(Boolean).slice(0, big ? 5 : 3).join('  ·  '), b.x + 16, b.y + 132, b.w - 32, b.h - 178, 13, big ? 5 : 3); ctx.textBaseline = 'middle'; }   // (a phone: one wrapped block, as big as the folder takes)
  else lines.filter(Boolean).slice(0, big ? 5 : 3).forEach((l, j) => ctx.fillText(l, b.x + 16, b.y + 146 + j * 19, b.w - 32));
  if (!role) return;
  conStamp(b.x + 84, b.y + b.h - 27, `${yrWord(c.years)} · $${c.sal.toFixed(1)}M`, '#22305a', -0.03, TOUCH ? 17 : 13);   // (his contract)
  if (foRO) return;
  menuBtn(FO_POACH[i], foOn() ? 'REPORT' : poachLocked(c) ? 'NO' : 'POACH', foOn() ? RES.bright : poachLocked(c) ? CARD_GRAY : '#6cc070', 16, null, foOn() || !poachLocked(c));   // (the POACH button lives on his report now)
}
let foRO = false;   // (drawFoView for a Career's own team: view only, no POACH / SCOUT, no credits)
function drawFoView(team, ro) {
  foRO = !!ro;
  const s = foFill(team), st = staffOf(team), t = (s.tend || TEND_RAW[team] || 'P S M 3 0 O').split(' '), word = { O: 'OFTEN', S: 'SOMETIMES', R: 'RARELY' }, fav = ocFavForm(team);
  const title = b => {
    ctx.fillStyle = RES.line; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const t = `${NFL[team].city.toUpperCase()} FRONT OFFICE${ro ? '' : ' ▾'}`; ctx.fillText(t, b.x + b.w / 2, b.y + b.h / 2, b.w - 150);
    const tw = Math.min(b.w - 150, ctx.measureText(t).width) / 2; drawLogo(team, b.x + b.w / 2 - tw - 36, b.y + b.h / 2, 46); drawLogo(team, b.x + b.w / 2 + tw + 36, b.y + b.h / 2, 46);
  };
  if (ro) title(FO_TITLE_BTN); else { menuBtn(FO_TITLE_BTN, '', RES.bright, 20, title); coinBox(STAFF_COIN.x, STAFF_COIN.y, LEAGUE.coins, RES.bright); }   // (view only: a plain title, no team picker or credits)
  { const D = { x: 28, y: 88, w: 1224, h: 528 }; ctx.fillStyle = FOLDER.inside; ctx.fillRect(D.x, D.y, D.w, D.h); ctx.strokeStyle = '#555a64'; ctx.lineWidth = 2.5; ctx.strokeRect(D.x, D.y, D.w, D.h); }   // (the drawer)
  foCard(0, team, { name: s.hc.name, face: s.hc.face, stars: hcStars(team) }, s.hc.interim ? 'INTERIM COACH' : 'HEAD COACH', ['TENDENCIES', `PREFERS TO ${t[0] === 'P' ? 'PASS' : 'RUN'}`, `GOES FOR IT ON 4TH: ${word[t[1]] || 'SOMETIMES'}`], null);
  foCard(1, team, s.oc, 'OFFENSIVE COORDINATOR', [...st[1].lines, `GO-TO CALLS: ${ocCalls(team, fav).map(c => c.n).join(', ')}`], 'oc');
  foCard(2, team, s.dc, 'DEFENSIVE COORDINATOR', st[2].lines, 'dc');
  foCard(3, team, s.tr.off, 'OFFENSE TRAINER', [pracSpecOf('off', s.tr.off.spec).text], 'to');
  foCard(4, team, s.tr.def, 'DEFENSE TRAINER', [pracSpecOf('def', s.tr.def.spec).text], 'td');
  if (scoutsOn()) for (const [i, r] of [[5, 'so'], [6, 'sd']]) { const sc = hireFill(s.sc[HIRE_ROLE[r].side], r); foCard(i, team, sc, HIRE_ROLE[r].label, [`READS POTENTIAL WITHIN ${(DRAFT.scoutErr * scoutErrK(sc)).toFixed(1)} PTS`], r); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim;
  if (!ro) uiText(`YOUR STAFF PAYROLL $${crewPay().toFixed(1)}M OF $${staffBudget().toFixed(1)}M`, W / 2, 630, 800, 26, 15, 1);
  if (foMsg && performance.now() - foMsg.t < 3500) { ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace'; ctx.fillText(foMsg.text, W / 2, 662); }
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (POA) drawPoach();
  if (DOS) drawDossier();
  drawSpendFx();
}
function drawPoach() {
  const P = PO_P, t = foGet(POA.team, POA.role), cur = hireFill(hireGet(POA.role), POA.role), after = r1(crewPay() - cur.sal + POA.sal), bud = staffBudget(), pr = poachP(t, POA.team, POA.sal, POA.cred), buy = buyoutOf(cur);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H); uiModal();
  resPanel(P.x, P.y, P.w, P.h, [[`POACH ${t.name}`, 30]], RES.bright);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.line; ctx.font = '19px monospace';
  ctx.fillText(`${HIRE_ROLE[POA.role].label}, ${t.stars} stars. He makes $${t.sal.toFixed(1)}M with the ${NFL[POA.team].city}.`, P.x + 30, P.y + 84, P.w - 60);
  ctx.fillText(`He replaces ${cur.name} (${cur.stars} stars, $${cur.sal.toFixed(1)}M)${buy ? `: buyout ${buy} ¤` : ''}.`, P.x + 30, P.y + 116, P.w - 60);
  ctx.font = 'bold 23px monospace';
  ctx.fillText('SALARY / YEAR', P.x + 30, PO_BTN.sm.y + 24); ctx.fillText('CREDITS UP FRONT', P.x + 30, PO_BTN.cm.y + 24);
  ctx.textAlign = 'center'; ctx.fillText(`$${POA.sal.toFixed(1)}M`, 909, PO_BTN.sm.y + 24); ctx.fillText(`${POA.cred} ¤`, 909, PO_BTN.cm.y + 24);
  for (const k of ['sm', 'cm']) menuBtn(PO_BTN[k], '-', RES.bright, 28); for (const k of ['sp', 'cp']) menuBtn(PO_BTN[k], '+', RES.bright, 28);
  ctx.textAlign = 'left'; ctx.font = '19px monospace'; ctx.fillStyle = after > bud ? '#c81b1b' : RES.line;
  ctx.fillText(`STAFF PAYROLL $${crewPay().toFixed(1)}M > $${after.toFixed(1)}M OF $${bud.toFixed(1)}M`, P.x + 30, P.y + 360, P.w - 60);
  ctx.fillStyle = RES.line; ctx.fillText(`CHANCE: ${pr < 0.3 ? 'UNLIKELY' : pr < 0.6 ? 'POSSIBLE' : 'LIKELY'}     A NO LOCKS HIM FOR ${POACH.lockWeeks} WEEKS`, P.x + 30, P.y + 400, P.w - 60);
  menuBtn(PO_BTN.cancel, 'CANCEL', RES.bright, 26); menuBtn(PO_BTN.offer, 'MAKE OFFER', '#6cc070', 26);
}
function foClick(pt) {
  const team = staffView.team;
  if (DOS) { dossierClick(pt); return; }
  if (POA) {
    const t = foGet(POA.team, POA.role), lo = r1(t.sal * POACH.minRaise), hi = r1(t.sal * POACH.maxRaise), c0 = poachCredMin(t);
    if (inBtn(pt, PO_BTN.cancel) || !inBtn(pt, PO_P)) POA = null;
    else if (inBtn(pt, PO_BTN.sm)) POA.sal = Math.max(lo, r1(POA.sal - POACH.step));
    else if (inBtn(pt, PO_BTN.sp)) POA.sal = Math.min(hi, r1(POA.sal + POACH.step));
    else if (inBtn(pt, PO_BTN.cm)) POA.cred = Math.max(c0, POA.cred - 1);
    else if (inBtn(pt, PO_BTN.cp)) POA.cred = Math.min(c0 + POACH.credMore, POA.cred + 1);
    else if (inBtn(pt, PO_BTN.offer)) { const role = POA.role; if (role === 'oc' || role === 'dc') bookWarn(hireGet(role), poachOffer); else poachOffer(); }   // (his binder marks leave with the man he replaces)
    return;
  }
  if (inBtn(pt, BACK_BTN)) { staffView.team = null; return; }
  if (inBtn(pt, FO_TITLE_BTN)) { teamPick = 'front'; pickConf = NFL[team].conf.slice(0, 3); return; }
  for (let i = 1; i < FO_ROLES.length; i++) if (inBtn(pt, FO_POACH[i]) && (i < 5 || scoutsOn())) {
    if (foOn()) { foScout(team, FO_ROLES[i], FO_POACH[i]); return; }   // (SCOUT / REPORT -> the dossier, POACH from there)
    if (!poachLocked(foGet(team, FO_ROLES[i]))) { poachOpen(team, FO_ROLES[i]); return; }
  }
}
// --- binder marks (v0.64; tunables BOOK in 01-tuning, the screen is `// --- binder screen`): circles / cross-outs / route + job edits stored on the coordinator
const bookOn = () => typeof xpcOn === 'function' && xpcOn() && !!season && !GAMEMODE.side && !tut && !(typeof ONL !== 'undefined' && ONL.on) && !(typeof CO !== 'undefined' && CO);
const bookOf = c => c ? (c.book || (c.book = { m: {}, r: {}, j: {} })) : null;
const myCoord = role => (STAFF[MATCH.you] || {})[role];
function bookForms(team, c) {   // the formations in this OC's binder: his favourite first, then his style's (FORM.favPass / favRun), BOOK.forms + Mad Scientist
  const t = tendOf(team), fav = ocFavForm(team).id, W = Object.entries(t.pass ? FORM.favPass : FORM.favRun).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const n = BOOK.forms + (TRAIT_BY['Mad Scientist'].forms[traitOn(c, 'Mad Scientist') - 1] || 0);
  return [fav, ...W, ...Object.keys(LIVE_CALLS)].filter((k, i, a) => LIVE_CALLS[k] && a.indexOf(k) === i).slice(0, n);
}
function bookBudget(c, kind) {   // pencils ('pens') / circles and cross-outs ('marks') this coordinator has (your head coach's stars count)
  const B = BOOK[kind], hc = hcStars(MATCH.you);
  let n = Math.round(B.base + B.perStar * (c.stars || 1) + B.perHC * hc);
  if (kind === 'pens') { n += TRAIT_BY['Mad Scientist'].pens[traitOn(c, 'Mad Scientist') - 1] || 0; if (c.quirk === 'Stubborn') n += STAFF_QUIRKS.Stubborn.pens; }
  return Math.max(0, n);
}
const bookUsed = (c, what) => { const b = bookOf(c); return what === 'circle' ? Object.values(b.m).filter(v => v === 1).length : what === 'cross' ? Object.values(b.m).filter(v => v === -1).length : (bookPensR(c, b)) + Object.keys(b.j).length; };
// --- binder v0.82 (offense job 1.3, OC_LV.on): his level, route pencils (one level up = 2), concept stamps (a whole side = 1), read numbers, beats chips, full-field calls
const bookOcL = c => Math.ceil((c && c.stars || 1) - 1e-6) + (traitOn(c, 'Mad Scientist') ? 1 : 0);
const BOOK_PEN_LIST = ['hitch', 'slant', 'flat', 'go', 'speedOut', 'curl', 'drag', 'seam', 'dig', 'post', 'corner', 'comeback', 'out', 'stick', 'snag', 'hook', 'whip', 'wheel', 'deepOut',
  'skinnyPost', 'cornerDeep', 'pivot', 'sit', 'hitchGo', 'slantGo', 'outUp', 'postCorner', 'cornerPost', 'option', 'blazeOut'];
const BOOK_FULL_MAX = 3;   // whole-field concepts listed on a page (his top ones)
const bookConceptR = (c, n) => c && (n === 2 ? c.r2 : n === 3 ? c.r3 : null);
function bookStampOf(b, pre, n) {   // the concept a side's keys spell out (all n men pencilled), else null
  const R = [];
  for (let i = 0; i < n; i++) { const v = b.r[`${pre}${n}-${i}`]; if (!v) return null; R.push(v); }
  const j = R.join();
  for (const c of CONCEPT_LIST) { const cr = bookConceptR(c, n); if (cr && cr.join() === j) return c; }
  return null;
}
function bookPensR(c, b) {   // route pencils: a stamped side = 1, a route above his level = 2, else 1
  const L = bookOcL(c), seen = new Set(); let n = 0;
  for (const k in b.r) {
    const m = k.match(/^(.*\|)(\d)-(\d)$/);
    if (m) { const g = m[1] + m[2]; if (seen.has(g)) continue; if (bookStampOf(b, m[1], +m[2])) { seen.add(g); n += 1; continue; } }
    const rt = ROUTES[b.r[k]]; n += rt && (rt.lv || 1) > L ? 2 : 1;
  }
  return n;
}
function bookReadOf(s, name) {   // assignRoutes: your OC's read numbers for this call, per man on the side (null = none)
  if (!bookOn() || SIDE.ctl.off === 'cpu' || !liveForm) return null;
  const c = myCoord('oc'), rd = c && c.book && c.book.rd && c.book.rd[`${liveForm}|${name}`]; if (!rd) return null;
  const L = s.recs.filter(r => !r.fb), out = [];
  for (let i = 0; i < s.recs.length; i++) { const j = L.indexOf(s.recs[i]); out.push(j >= 0 ? rd[`${L.length}-${j}`] || 9 : 9); }
  return out;
}
function bookFullCalls(team) {   // his top whole-field concepts (OC_LV): extra pass calls on every page
  const c = (STAFF[team] || {}).oc, L = bookOcL(c);
  return CONCEPT_LIST.filter(x => x.full && x.lv <= L).sort((a, b) => b.lv - a.lv).slice(0, BOOK_FULL_MAX);
}
const BOOK_STAMP = { 1: { x: 572, y: 128, w: 112, h: 30 }, '-1': { x: 76, y: 128, w: 112, h: 30 } }, BOOK_READ_BTN = { x: 330, y: 128, w: 100, h: 30 };
function bookCallK(name, side = 'off') {   // x a call's weight from your coordinator's circles (BOOK.moreK) / cross-outs (0); 1 when it isn't yours
  if (!bookOn()) return 1;
  let c, key;
  if (side === 'off') { if (SIDE.ctl.off === 'cpu') return 1; c = myCoord('oc'); key = `${liveForm}|${name}`; }
  else { if (!yourDefLive()) return 1; c = myCoord('dc'); key = name; }
  const v = c && c.book && c.book.m[key];
  return v === 1 ? BOOK.moreK : v === -1 ? 0 : 1;
}
function bookFormK(id) {   // your live formation pick: a formation outside your OC's binder is rarely called
  if (!bookOn() || SIDE.ctl.off === 'cpu') return 1;
  const c = myCoord('oc'); return c && !bookForms(MATCH.you, c).includes(id) ? BOOK.offBook : 1;
}
const bookSimK = side => { if (!bookOn()) return 0; const c = myCoord(side === 'off' ? 'oc' : 'dc'); return c && c.book ? Math.min(BOOK.simK, Object.values(c.book.m).filter(v => v === 1).length) : 0; };
function bookWarn(c, then) {   // before he goes: his binder marks leave with him
  if (!c || !c.book || !(Object.keys(c.book.m).length + Object.keys(c.book.r).length + Object.keys(c.book.j).length + (c.book.memo ? 1 : 0))) { then(); return; }
  offPopShow({ title: 'HEADS UP', lines: ['HIS BINDER MARKS LEAVE WITH HIM'], btns: [{ label: 'CANCEL' }, { label: 'GO ON', go: true, on: then }] });
}
// --- binder screen (v0.64; results.screen 'book', state BK): PLAYBOOK on your OC / DC page, HIS BINDER on a scouted rival's dossier (read-only)
const BOOK_JOBS = {   // the printed job of each back-seven man per call (from alignDefense; Cover 3 / Corner Blitz drawn on one side)
  'Cover 1 Press': { cbT: 'MAN', cbB: 'MAN', sT: 'DEEP', sB: 'FLAT', lbW: 'MID', lbM: 'MID', lbS: 'MID' },
  'Cover 2': { cbT: 'FLAT', cbB: 'FLAT', sT: 'DEEP', sB: 'DEEP', lbW: 'MID', lbM: 'MID', lbS: 'MID' },
  'Cover 3': { cbT: 'DEEP', cbB: 'DEEP', sT: 'DEEP', sB: 'FLAT', lbW: 'MID', lbM: 'MID', lbS: 'MID' },
  'Cover 4': { cbT: 'DEEP', cbB: 'DEEP', sT: 'DEEP', sB: 'DEEP', lbW: 'FLAT', lbM: 'MID', lbS: 'FLAT' },
  'Cover 1 Blitz': { cbT: 'MAN', cbB: 'MAN', sT: 'DEEP', sB: 'MAN', lbW: 'MAN', lbM: 'BLITZ', lbS: 'MAN' },
  'Corner Blitz': { cbT: 'BLITZ', cbB: 'DEEP', sT: 'DEEP', sB: 'DEEP', lbW: 'FLAT', lbM: 'MID', lbS: 'FLAT' },
  'Edge Blitz': { cbT: 'FLAT', cbB: 'FLAT', sT: 'DEEP', sB: 'DEEP', lbW: 'BLITZ', lbM: 'MID', lbS: 'BLITZ' },
  'Fire Zone': { cbT: 'DEEP', cbB: 'DEEP', sT: 'DEEP', sB: 'FLAT', lbW: 'BLITZ', lbM: 'MID', lbS: 'BLITZ' },
  'Sim Pressure': { cbT: 'DEEP', cbB: 'DEEP', sT: 'DEEP', sB: 'FLAT', lbW: 'BLITZ', lbM: 'MID', lbS: 'MID' },
  'Overload': { cbT: 'DEEP', cbB: 'DEEP', sT: 'DEEP', sB: 'BLITZ', lbW: 'MID', lbM: 'MID', lbS: 'BLITZ' },
  'Cover 0': { cbT: 'MAN', cbB: 'MAN', sT: 'MAN', sB: 'MAN', lbW: 'MAN', lbM: 'BLITZ', lbS: 'BLITZ' },
};
const BOOK_SIT = [   // the defensive binder's tabs (defSheet's situations, display weights)
  { n: '1ST DOWN', w: { 'Cover 3': 3, 'Cover 2': 1, 'Cover 4': 0.5, 'Cover 1 Press': 0.5 } },
  { n: '2ND DOWN', w: { 'Cover 1 Press': 2, 'Cover 1 Blitz': 1.5, 'Cover 3': 2, 'Cover 2': 2, 'Sim Pressure': 0.5, 'Cover 4': 1 } },
  { n: '3RD & SHORT', w: { 'Cover 1 Blitz': 3, 'Cover 1 Press': 2, 'Fire Zone': 2, 'Sim Pressure': 1 } },
  { n: '3RD & LONG', w: { 'Sim Pressure': 2, 'Edge Blitz': 1, 'Cover 3': 1, 'Cover 2': 1, 'Cover 4': 3 } },
  { n: 'RED ZONE', w: { 'Cover 1 Blitz': 2, 'Cover 1 Press': 2, 'Cover 2': 1 } },
  { n: 'BACKED UP', w: { 'Cover 1 Blitz': 3, 'Cover 1 Press': 1, 'Overload': 1 } },
  { n: 'LATE GAME', w: { 'Cover 4': 3, 'Cover 3': 2, 'Cover 2': 2, 'Cover 1 Press': 2, 'Corner Blitz': 1, 'Edge Blitz': 1, 'Overload': 1, 'Cover 0': 1 } },
];
const BOOK_SLOTS = ['cbT', 'sT', 'lbW', 'lbM', 'lbS', 'sB', 'cbB'];
const BOOK_ROLE = { cbT: 'cbS', sT: 'ss', lbW: 'sam', lbM: 'mike', lbS: 'will', sB: 'fs', cbB: 'cbW' };   // (DEF_CALLS roles on the defense page: strength drawn on top)
const BOOK_SIT_TAG = { '3RD & SHORT': 'short', '3RD & LONG': 'tl', 'RED ZONE': 'rz', 'BACKED UP': 'backed', 'LATE GAME': 'two' };   // (a situation tab's DC_TAGS situation)
const BOOK_DEF_TABS = [{ n: 'BASE', base: true }, ...BOOK_SIT, { n: 'PRESSURES', pr: true }];   // (BASE, the situations, PRESSURES)
const BOOK_DTABS = [], bookTabD = i => BOOK_DTABS[i] || (BOOK_DTABS[i] = { x: 40 + i * 128, y: 72, w: 122, h: 36 });
function bookDefCovs(c, ti) {   // { call: bar weight } on this tab, from his playbook (DCALL off: the old printed calls)
  const T = BOOK_DEF_TABS[ti] || BOOK_DEF_TABS[0], tg = BOOK_SIT_TAG[T.n], w = {}, B = dcBookOf(c);
  let n = 0;
  for (const k of B) {
    const D = DEF_CALLS[k];
    if (!D || (!D.j && !BOOK_JOBS[k]) || n >= 16) continue;
    const bz = !!D.blitz || k === COVER_0, only = DC_CALL.only[k];
    let v = 0;
    if (T.base) v = !bz && !only ? 1 : 0;
    else if (T.pr) v = bz ? D.bw || 0.5 : 0;
    else v = (T.w[k] || T.w[D.like] || 0) + (tg && D.tags && D.tags[tg] ? 2 * D.tags[tg] : 0);
    if (v > 0) { w[k] = v; n++; }
  }
  return w;
}
function bookJobOf(cov, s) {   // the printed job of a slot: the table's job when the call has one
  const J = DEF_CALLS[cov] && DEF_CALLS[cov].j && DEF_CALLS[cov].j[BOOK_ROLE[s]];
  if (!J) return (BOOK_JOBS[cov] || {})[s] || 'MID';
  if (J[0] === 'p' || J[0] === 'm') return 'MAN';
  if (J[0] === 'b') return 'BLITZ';
  if (J[0] === 'o' || J[6]) return 'DEEP';
  return J[4] === 'r1' || J[4] === 'r1o' || (typeof J[4] === 'number' && J[4] <= 10) ? 'FLAT' : 'MID';
}
function bookSpot(cov, s) {   // [x, y] on the defense page (LOS at BOOK_LAY.defBase): where the table lines him up (depth, a lane off the middle), else the printed spot
  const J = DEF_CALLS[cov] && DEF_CALLS[cov].j && DEF_CALLS[cov].j[BOOK_ROLE[s]], P = BOOK_SPOT[s];
  if (!J) return P;
  const dep = J[0] === 'z' ? J[1] : J[0] === 'p' ? 0.9 : J[0] === 'm' ? J[2] : J[0] === 'b' ? (DEF_CALLS[cov].bx || BLITZ_PRE.lb) : 12, L = J[0] === 'z' || J[0] === 'b' ? J[2] : null, sd = P[0] < 380 ? -1 : 1;
  const x = L === 'm' ? 380 : Array.isArray(L) ? 380 + sd * L[1] * 12 : P[0];
  return [Math.max(90, Math.min(670, x)), BOOK_LAY.defBase - 8 - Math.min(16, dep) * 14];
}
const BOOK_SPOT = { cbT: [110, 392], sT: [235, 230], lbW: [285, 338], lbM: [380, 326], lbS: [475, 338], sB: [525, 230], cbB: [650, 392] };   // (defense page, px)
const BOOK_REC = [[110, 438], [190, 440], [570, 440], [650, 438]], BOOK_QB = [380, 480];
let BK = null;   // { team, role, ro, tab, call, back }
const BOOK_BTN = { x: 620, y: 625, w: 260, h: 80 }, BOOK_MEMO_BTN = { x: 130, y: 625, w: 220, h: 80 };
const BOOK_TABS = [], bookTab = i => BOOK_TABS[i] || (BOOK_TABS[i] = { x: 60 + i * 146, y: 72, w: 140, h: 36 });
// TOUCH: finger-tall call rows, `per` a page with two pager buttons under them (BK.page); a row off the page is parked off screen
const BOOK_T = { per: 7, pitch: 68, h: 64 }, BOOK_PG = [{ x: 712, y: 618, w: 196, h: 66 }, { x: 916, y: 618, w: 196, h: 66 }];
const bookPage = () => (BK && BK.page) || 0;   // (no binder open: the first page, for a tour that asks where a row sits)
const bookRowY = i => TOUCH ? 124 + (i - bookPage() * BOOK_T.per) * BOOK_T.pitch : 124 + i * 29;
const bookRowOff = i => TOUCH && Math.floor(i / BOOK_T.per) !== bookPage();
const bookPages = n => TOUCH ? Math.max(1, Math.ceil(n / BOOK_T.per)) : 1;
const BOOK_ROWS = [], bookRow = i => { const r = BOOK_ROWS[i] || (BOOK_ROWS[i] = { x: 712, y: 0, w: 400, h: 27 }); r.x = bookRowOff(i) ? -9999 : 712; r.y = bookRowY(i); r.h = TOUCH ? BOOK_T.h : 27; return r; };
const BOOK_MK = [], bookMk = (i, k) => { const r = BOOK_MK[i * 2 + k] || (BOOK_MK[i * 2 + k] = { x: 0, y: 0, w: 46, h: 27 }); r.x = bookRowOff(i) ? -9999 : TOUCH ? 1117 + k * 64 : 1120 + k * 52; r.y = bookRowY(i); r.w = TOUCH ? 62 : 46; r.h = TOUCH ? BOOK_T.h : 27; return r; };
function bookPagerDraw(n) {
  const P = bookPages(n); if (P < 2) return;
  const pg = Math.min(BK.page || 0, P - 1);
  menuBtn(BOOK_PG[0], `◂ ${pg + 1}/${P}`, RES.bright, 18); menuBtn(BOOK_PG[1], `${(pg + 1) % P + 1}/${P} ▸`, '#fff3a0', 18);
}
function bookPagerClick(pt, n) {   // true = the pager took it
  const P = bookPages(n); if (P < 2) return false;
  const d = inBtn(pt, BOOK_PG[0]) ? -1 : inBtn(pt, BOOK_PG[1]) ? 1 : 0; if (!d) return false;
  BK.page = ((BK.page || 0) + d + P) % P; return true;
}
function bookOpen(team, role, ro) { BK = { team, role, ro: !!ro, tab: 0, call: null, back: results.screen }; results.screen = 'book'; }
const bookCoord = () => (STAFF[BK.team] || {})[BK.role];
const bookCanEdit = () => !BK.ro && bookOn() && BK.team === MATCH.you;
function bookCalls(team, fid) {   // a formation page's calls: [{ name, kind 'pass' | 'run', good, w }] ('how often' = its weight, normalised on the page)
  const C = LIVE_CALLS[fid], sk = ocSkillOf(team), lp = ([a, b]) => a + (b - a) * sk, c = (STAFF[team] || {}).oc, mk = n => { const v = c && c.book && c.book.m[`${fid}|${n}`]; return v === 1 ? BOOK.moreK : v === -1 ? 0 : 1; };
  const L = [...C.good.map(n => ({ name: n, kind: 'pass', good: true, w: lp(LIVE_FIT.good) * mk(n) })), ...C.bad.map(n => ({ name: n, kind: 'pass', good: false, w: lp(LIVE_FIT.bad) * mk(n) })),
    ...Object.entries(C.run || {}).map(([k, w]) => ({ name: k, kind: 'run', good: true, w: lp(LIVE_FIT.run) * w * mk(k) })), ...(C.badRun || []).map(k => ({ name: k, kind: 'run', good: false, w: lp(LIVE_FIT.badRun) * mk(k) })),
    ...(bookFullCalls(team).map(x => ({ name: x.name, kind: 'pass', good: true, w: lp(LIVE_FIT.good) * OC_LV.full * mk(x.name) })))];   // (his whole-field concepts)
  const mx = Math.max(0.01, ...L.map(x => x.w)); L.forEach(x => { x.f = x.w / mx; }); return L;
}
const bookCallLabel = x => x.kind === 'run' ? ((SCHEMES[x.name] && SCHEMES[x.name].name) || x.name).toUpperCase() : x.name.toUpperCase();
function bookSideSlots(f) {   // the formation's receivers by side (sign of w), outside-in: { 1: [i...], -1: [i...] } (index into f.slots)
  const S = { 1: [], '-1': [] };
  f.slots.forEach((s, i) => { if (!['OL', 'QB', 'RB', 'FB'].includes(s.role) && s.w) S[Math.sign(s.w)].push(i); });
  for (const k of [1, -1]) S[k].sort((a, b) => Math.abs(f.slots[b].w) - Math.abs(f.slots[a].w));
  return S;
}
function bookSlotXY(f, x, y, w, h, s, L) {   // the same math as drawFormation (big); L = the page's fitted layout (bookOffLayout)
  const los = L ? L.los : y + h * 0.27, sx = w / 41, sy = L ? L.sy : (h - (los - y) - 72) / 7.2, r = 15, lat = v => Math.sign(v) * (Math.min(Math.abs(v), 5) * 2 + Math.max(0, Math.abs(v) - 5) * 0.85);
  return { px: x + w / 2 + lat(s.w) * sx, py: los + (s.on ? r + 2 : r + 2 + s.d * sy), los, sx };
}
// the page fits the play: offense = the line of scrimmage low enough that the deepest route end fits above it and the deepest back (and his name) just below;
// defense = the whole picture (deepest zone / safety to the rushers and the QB) centred in the box. Tunables: px margins, backfield px a yard, route px a yard (min / max)
const BOOK_LAY = { top: 30, bot: 30, bf: 22, names: 34, ydMin: 4, ydMax: 14, edge: 10, run: 26, defPad: 14, defBase: 420 };
function bookOffLayout(c, f, call) {
  const D = BOOK_DIAG, L = BOOK_LAY, r = 15, maxD = Math.max(0, ...f.slots.map(s => s.on ? 0 : s.d || 0));
  const los = D.y + D.h - L.bot - (r + 2 + maxD * L.bf + L.names), lay = { los, sy: L.bf, syR: L.ydMax, sxR: 1.6 * D.w / 41 };
  const sel = call && bookCalls(BK.team, f.id).find(x => x.name === call), R = sel && sel.kind === 'pass' ? bookOffRoutes(c, f, call) : [];
  let deep = 1;
  for (const q of R) { const rt = ROUTES[q.route]; if (rt) for (const [dx] of rt.pts) deep = Math.max(deep, dx); }
  lay.syR = Math.max(L.ydMin, Math.min(L.ydMax, (los - D.y - L.top) / deep));
  if (!R.length) lay.syR = Math.min(lay.syR, (los - D.y - L.top) / (L.run / 10));
  for (const q of R) { const rt = ROUTES[q.route]; if (!rt) continue; const P = bookSlotXY(f, D.x, D.y, D.w, D.h, f.slots[q.si], lay);
    for (const [, dy] of rt.pts) { const m = -q.side * dy; if (!m) continue; const room = m < 0 ? P.px - D.x - L.edge : D.x + D.w - L.edge - P.px; lay.sxR = Math.min(lay.sxR, Math.max(0, room) / Math.abs(m)); } }
  return lay;
}
function bookArrow(x0, y0, x1, y1, seed, len = 11) {   // (adds a hand-drawn arrowhead at x1, y1 pointing away from x0, y0)
  const a = Math.atan2(y1 - y0, x1 - x0);
  penLine(x1, y1, x1 - len * Math.cos(a - 0.45), y1 - len * Math.sin(a - 0.45), seed, 0.6); penLine(x1, y1, x1 - len * Math.cos(a + 0.48), y1 - len * Math.sin(a + 0.48), seed + 1, 0.6);
}
function bookDefShift(c, cov) {   // px the defense page's printed spots move so the whole call fits the box (BOOK_SPOT / BOOK_REC / BOOK_QB are drawn at LOS = BOOK_LAY.defBase)
  const D = BOOK_DIAG; let top = 1e9, bot = -1e9;
  for (const sl of BOOK_SLOTS) { const [, y] = bookSpot(cov, sl), j = bookJob(c, cov, sl); top = Math.min(top, y - 30, j === 'DEEP' ? 170 - 36 : j === 'MID' ? 300 - 28 : j === 'FLAT' ? 350 - 30 : 1e9); bot = Math.max(bot, y + 31); }
  bot = Math.max(bot, BOOK_QB[1] + 12, ...BOOK_REC.map(r => r[1] + 12));
  return Math.round(D.y + D.h / 2 - (top + bot) / 2);
}
const BOOK_NAMED = { 'Mesh': ['go', 'shallow', 'shallowHi'], 'Y-Cross': ['go', 'deepCross', 'drag'], 'Wheel': ['slant', 'wheel', 'flat'] };   // plays the combo tables don't list: a side's routes for the diagram, outside-in
const BOOK_FILL = ['go', 'seam', 'drag', 'flat'];   // (any extra man past a combo's length: these, in order)
function bookComboRoutes(name, n) {   // always routes for all n men on the side (the diagram never comes up empty)
  const c = (n === 2 ? COMBOS2 : COMBOS3).find(c => c.name === name) || COMBOS2.find(c => c.name === name) || COMBOS3.find(c => c.name === name), p = PRO_COMBOS.find(c => c.name === name);
  const cc = CONCEPTS[name];
  let R = (p && (n === 2 ? p.r2 : p.r3)) || (c && c.routes) || BOOK_NAMED[name] || (cc && (cc.r3 || cc.r2)) || (n === 2 ? COMBOS2[0].routes : COMBOS3[0].routes);
  R = n === 1 ? [R[0]] : n === 2 && R.length > 2 ? [R[0], R[R.length - 1]] : R.slice(0, n);
  for (let k = 0; R.length < n; k++) R.push(BOOK_FILL[k % BOOK_FILL.length]);
  return R;
}
const BOOK_DIAG = { x: 70, y: 124, w: 620, h: 470 };
// the notebook page behind it (looks only): band = the crayon strip the tabs sit on, rules = blue lines under the call rows (rx = where they start), margin = red line x, coil = px between spiral loops, tape = [x, tilt]
const BOOK_PAGE = { x: 32, y: 64, w: 1212, h: 548, band: 46, rx: 700, rule0: 152, ruleGap: 29, margin: 58, coil: 38, tape: [[170, -0.08], [1120, 0.07]] };
function bookOffRoutes(c, f, call) {   // [{ slot index, route, edited, key }] for the chosen pass call
  const out = [], S = bookSideSlots(f);
  const fu = CONCEPTS[call] && CONCEPTS[call].full, fr = S[1].length >= S[-1].length ? 1 : -1;   // (a whole-field concept = one diagram, the front side has more men)
  for (const k of [1, -1]) { const L = S[k], R = fu ? bookFullR(fu, k === fr, L.length) : bookComboRoutes(call, L.length); if (!R) continue;
    L.forEach((si, i) => { const key = `${f.id}|${call}|${L.length}-${i}`, ed = c && c.book && c.book.r[key]; out.push({ si, route: ed || R[i], edited: !!ed, key, side: k }); }); }
  return out;
}
function bookFullR(fu, front, n) { const R = front ? fu.front : fu.back, out = []; for (let i = 0; i < n; i++) out.push(R[Math.min(i, R.length - 1)]); return out; }
function drawBook() {
  const c = bookCoord(); if (!c) { results.screen = BK.back; return; }
  const off = BK.role === 'oc', ed = bookCanEdit(), col = off ? '#2a62b0' : '#b82a30';
  paperBg();
  // a spiral notebook page, not an office binder (cream sheet with a shadow, a crayon band in the side's colour behind the tabs, blue rules
  // under the calls, a red margin, pencil coils, two tape strips). Same rects as before, so every click still lands where it did.
  const BP = BOOK_PAGE;
  ctx.fillStyle = 'rgba(40,25,5,0.16)'; ctx.fillRect(BP.x + 6, BP.y + 7, BP.w, BP.h);
  ctx.fillStyle = off ? '#fffdf4' : '#fffaf2'; ctx.fillRect(BP.x, BP.y, BP.w, BP.h);
  penHatch(BP.x, BP.y, BP.w, BP.band, col, off ? 7 : 8);
  ctx.save(); ctx.strokeStyle = 'rgba(90,140,210,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let y = BP.rule0; y < BP.y + BP.h - 6; y += BP.ruleGap) penLine(BP.rx, y, BP.x + BP.w - 10, y, y * 3 + 11, 0.8);
  ctx.stroke(); ctx.strokeStyle = 'rgba(220,70,70,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); penLine(BP.margin, BP.y + BP.band, BP.margin, BP.y + BP.h - 4, 57, 0.8); ctx.stroke();
  ctx.strokeStyle = PEN.graphite; ctx.lineWidth = 2.2; for (let ry = BP.y + BP.band + 18; ry < BP.y + BP.h - 10; ry += BP.coil) { penEllipse(BP.x + 2, ry, 11, 6, ry); ctx.stroke(); }   // (the spiral)
  ctx.restore();
  penOutline(BP.x, BP.y, BP.w, BP.h, 31);
  for (const [tx, rot] of BP.tape) tapeStrip(tx, BP.y + 2, 96, 24, rot);
  ctx.fillStyle = RES.line; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${c.name.toUpperCase()}'S ${off ? 'OFFENSE' : 'DEFENSE'}`, 40, 30, 520);
  { const tw = Math.min(520, ctx.measureText(`${c.name.toUpperCase()}'S ${off ? 'OFFENSE' : 'DEFENSE'}`).width); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); penLine(38, 45, 42 + tw, 47, 93, 1.4); ctx.stroke(); ctx.restore(); }   // (a pencil underline in the side's colour)
  starsRow(580, 30, c.stars, 10);
  const st = staffOf(BK.team)[off ? 1 : 2]; ctx.fillStyle = RES.dim; uiText((st.lines || []).join('  ·  '), 40, 54, TOUCH ? 960 : 700, 24, 13, 1, undefined, 700);
  let sx = 760; for (const t of [c.trait, c.trait2, c.quirk].filter(Boolean)) { ctx.save(); ctx.translate(sx + 55, 24); ctx.rotate(-0.05); ctx.fillStyle = t === c.quirk ? '#ffb07a' : '#fff3a0'; ctx.fillRect(-55, -11, 110, 22); ctx.fillStyle = RES.line; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText(t.toUpperCase(), 0, 1, 104); ctx.restore(); sx += 118; }
  if (ed) { ctx.textAlign = 'right'; ctx.fillStyle = RES.line; ctx.font = `bold ${tpx(13)}px monospace`;
    ctx.fillText(`✎ ${Math.max(0, bookBudget(c, 'pens') - bookUsed(c, 'pens'))}  ◯ ${Math.max(0, bookBudget(c, 'marks') - bookUsed(c, 'circle'))}  ✕ ${Math.max(0, bookBudget(c, 'marks') - bookUsed(c, 'cross'))}`, 1240, 52); }
  if (BK.ro) { ctx.textAlign = 'right'; ctx.fillStyle = '#c81b1b'; ctx.font = 'bold 14px monospace'; ctx.fillText('SCOUTED COPY: READ ONLY', 1240, 52); }
  if (off) drawBookOff(c, ed); else drawBookDef(c, ed);
  if (ed) menuBtn(BOOK_MEMO_BTN, 'HC MEMO', '#fff3a0', 20);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (BK.memo) drawMemo(c);
}
function drawBookOff(c, ed) {
  const forms = bookForms(BK.team, c); BK.tab = Math.min(BK.tab, forms.length - 1);
  forms.forEach((fid, i) => menuBtn(bookTab(i), FORM_BY[fid].short, i === BK.tab ? '#fff3a0' : RES.bright, 14));
  const f = FORM_BY[forms[BK.tab]], D = BOOK_DIAG, calls = bookCalls(BK.team, f.id);
  if (BK.call && !calls.some(x => x.name === BK.call)) BK.call = null;
  if (!BK.call) { const fp = calls.find(x => x.kind === 'pass' && x.good) || calls.find(x => x.kind === 'pass'); if (fp) BK.call = fp.name; }   // (never a bare page: his top pass call shows)
  const sel = calls.find(x => x.name === BK.call), lay = bookOffLayout(c, f, BK.call), pts = BK.pts = [];
  drawFormation(f, D.x, D.y, D.w, D.h, { ps: formPersonnel(BK.team, f), los: lay.los, sy: lay.sy, hand: true, pts });
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (sel && sel.kind === 'pass') for (const R of bookOffRoutes(c, f, sel.name)) {   // the routes: a wobbly red pencil as printed, grey dashes where edited; a hand-drawn arrowhead
    const s = f.slots[R.si], P = bookSlotXY(f, D.x, D.y, D.w, D.h, s, lay), rt = ROUTES[R.route]; if (!rt) continue;
    const L = [[P.px, P.py - 15]]; for (const [dx, dy] of rt.pts) { const q = [P.px - R.side * dy * lay.sxR, lay.los - dx * lay.syR]; pts.push(q.slice()); L.push([Math.max(D.x + 4, Math.min(D.x + D.w - 4, q[0])), Math.max(D.y + 4, q[1])]); }
    const sd = R.si * 31 + R.route.length * 7, col = R.edited ? '#6b6b6b' : '#c0392b', n = L.length - 1;
    ctx.strokeStyle = col; ctx.lineWidth = R.edited ? 2.2 : 2.8; ctx.beginPath();
    if (R.edited) penDash(L.flat(), sd, 7, 4, 0.9); else penPoly(L, sd, 1.3);
    if (n > 0) bookArrow(L[n - 1][0], L[n - 1][1], L[n][0], L[n][1], sd + 9);
    ctx.stroke();
    ctx.fillStyle = col; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText(R.route.toUpperCase(), P.px, P.py + 50);
  }
  else if (sel) {   // a run: T-ends on the blockers on the line, the carrier's path up through the line
    ctx.strokeStyle = '#3b3320'; ctx.lineWidth = 2.2; ctx.beginPath();
    f.slots.forEach((s, i) => { if (!s.on) return; if (!(s.role === 'OL' || s.role === 'TE' || s.role === 'WING')) return; const P = bookSlotXY(f, D.x, D.y, D.w, D.h, s, lay), t = P.py - 15 - BOOK_LAY.run;
      penLine(P.px, P.py - 17, P.px, t, i * 5 + 3, 0.6); penLine(P.px - 8, t, P.px + 8, t, i * 5 + 4, 0.5); pts.push([P.px - 8, t]); });
    ctx.stroke();
    const bi = f.slots.findIndex(s => s.role === 'RB' || s.k === 'RB' || s.k === 'TB' || s.k === 'HB');
    if (bi >= 0) { const P = bookSlotXY(f, D.x, D.y, D.w, D.h, f.slots[bi], lay), e = [P.px, lay.los - BOOK_LAY.run - 30]; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2.8; ctx.beginPath(); penPoly([[P.px, P.py - 17], [P.px + 6, lay.los + 4], e], 77, 1.2); bookArrow(P.px + 6, lay.los + 4, e[0], e[1], 79); ctx.stroke(); pts.push(e); }
  }
  ctx.restore();
  ctx.textAlign = 'left'; ctx.fillStyle = RES.dim;
  uiText(sel ? (sel.kind === 'pass' ? (ed ? 'TAP A RECEIVER: PENCIL A NEW ROUTE (TAP AGAIN TO CYCLE / ERASE)' : 'HIS ROUTES') : 'A RUN: NO ROUTE EDITS') : 'PICK A CALL TO SEE ITS ROUTES', D.x, D.y + D.h + (TOUCH ? 24 : 6), D.w, TOUCH ? 34 : 14, 12, 1, undefined, D.w);
  if (sel && sel.kind === 'pass') bookOffExtras(c, f, sel, lay, ed);
  if ((BK.page || 0) >= bookPages(calls.length)) BK.page = 0;
  bookPagerDraw(calls.length);
  calls.forEach((x, i) => {
    if (bookRowOff(i)) return;
    const b = bookRow(i), mk = c.book && c.book.m[`${f.id}|${x.name}`];
    menuBtn(b, '', x.name === BK.call ? '#fff3a0' : RES.bright, 14, bb => {
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = bb.ink;
      uiText(`${x.kind === 'run' ? 'RUN' : 'PASS'}  ${bookCallLabel(x)}`, bb.x + 8, bb.y + bb.h / 2, 208, bb.h - 4, 13, 2, undefined, 200);
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = '#fffdf4'; ctx.fillRect(bb.x + 222, bb.y + 8, 110, 11); penHatch(bb.x + 222, bb.y + 8, 110 * x.f, 11, x.good ? '#2e8b57' : '#c0392b', i + 3);
      if (TOUCH) ctx.font = 'bold 20px monospace';
      ctx.fillStyle = x.good ? '#2e8b57' : '#c0392b'; ctx.fillText(x.good ? '✓' : 'POOR FIT', TOUCH ? bb.x + 222 : bb.x + 340, TOUCH ? bb.y + bb.h - 18 : bb.y + bb.h / 2, TOUCH ? 150 : 58);
      if (mk === 1) { ctx.strokeStyle = '#2a3f8f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bb.x + 110, bb.y + bb.h / 2, 112, bb.h / 2 + 1, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (mk === -1) { ctx.strokeStyle = '#2a3f8f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bb.x + 4, bb.y + bb.h / 2); ctx.lineTo(bb.x + 214, bb.y + bb.h / 2 - 2); ctx.stroke(); }
    });
    if (ed) { menuBtn(bookMk(i, 0), '◯', mk === 1 ? '#bcd3ff' : RES.bright, 15); menuBtn(bookMk(i, 1), '✕', mk === -1 ? '#ffc4bc' : RES.bright, 15); }
  });
}
function bookOffExtras(c, f, sel, lay, ed) {   // beats chips, read numbers, stamp / read buttons
  const D = BOOK_DIAG, cc = CONCEPTS[sel.name], b = bookOf(c), rd = (b.rd && b.rd[`${f.id}|${sel.name}`]) || {}, S = bookSideSlots(f);
  if (cc) { let x = D.x + 8; const y = D.y + D.h - 24;   // the shells it beats: a chip each with a green check
    ctx.font = 'bold 12px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const k of cc.beats) { const t = k.toUpperCase(), w = ctx.measureText(t).width + 26; ctx.fillStyle = '#eef7ea'; ctx.fillRect(x, y, w, 20); ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, 20);
      ctx.fillStyle = '#2e8b57'; ctx.fillText('✓', x + 4, y + 10); ctx.fillStyle = RES.line; ctx.fillText(t, x + 18, y + 10); x += w + 6; }
    starsRow(D.x + D.w - 70, D.y + D.h - 14, cc.lv, 6); }
  for (const k of [1, -1]) S[k].forEach((si, i) => { const v = rd[`${S[k].length}-${i}`]; if (!v) return;   // read numbers: pencilled circles over the men
    const P = bookSlotXY(f, D.x, D.y, D.w, D.h, f.slots[si], lay); ctx.strokeStyle = '#2a3f8f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.px + 20, P.py - 30, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#2a3f8f'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center'; ctx.fillText(String(v), P.px + 20, P.py - 29); });
  if (!ed) return;
  if (TOUCH) for (const k of [1, -1]) Object.assign(BOOK_STAMP[k], { y: 112, h: 66 });   // (a finger-tall stamp)
  if (!(cc && cc.full)) for (const k of [1, -1]) if (S[k].length >= 2) { const st = bookStampOf(b, `${f.id}|${sel.name}|`, S[k].length); menuBtn(BOOK_STAMP[k], st ? st.name.toUpperCase() : 'STAMP', st ? '#fff3a0' : RES.bright, 11); }
  menuBtn(BOOK_READ_BTN, 'READS 1-2-3', BK.rdMode ? '#bcd3ff' : RES.bright, 11);
}
function bookStampClick(c, f, call, k) {   // cycle this side through his concepts for its count (one pencil for the whole side); past the last = erased
  const b = bookOf(c), S = bookSideSlots(f), n = S[k].length, pre = `${f.id}|${call}|`, L = bookOcL(c);
  const list = CONCEPT_LIST.filter(x => x.size !== 'full' && bookConceptR(x, n) && x.lv <= L), cur = bookStampOf(b, pre, n), nx = list[(list.indexOf(cur) + 1)] || null;
  const old = {}; for (let i = 0; i < n; i++) old[i] = b.r[`${pre}${n}-${i}`];
  for (let i = 0; i < n; i++) { const key = `${pre}${n}-${i}`; if (nx) b.r[key] = bookConceptR(nx, n)[i]; else delete b.r[key]; }
  if (bookUsed(c, 'pens') > bookBudget(c, 'pens')) { for (let i = 0; i < n; i++) { const key = `${pre}${n}-${i}`; if (old[i]) b.r[key] = old[i]; else delete b.r[key]; } foMsg = { t: performance.now(), text: 'NO PENCILS LEFT' }; return; }
  autosaveSoon();
}
function bookReadClick(c, f, call, k, i) {   // read mode: the next number on this man (1-3); tap a numbered man = clear the call's numbers
  const b = bookOf(c), rd = b.rd || (b.rd = {}), key = `${f.id}|${call}`, o = rd[key] || (rd[key] = {}), sk = `${bookSideSlots(f)[k].length}-${i}`;
  if (o[sk]) delete rd[key]; else { const n = Object.keys(o).length; if (n < 3) o[sk] = n + 1; }
  autosaveSoon();
}
function bookDefNames(team) {   // your eleven by job slot (best healthy men per group): { DL: [..4], cbT, cbB, sT, sB, lbW, lbM, lbS }
  const R = (ROSTER[team] || []).filter(p => !isOut(p)), top = (g, n) => R.filter(p => p.group === g).sort((a, b) => b.stars - a.stars).slice(0, n);
  const [cb1, cb2] = top('CB', 2), [s1, s2] = top('S', 2), [l1, l2, l3] = top('LB', 3);
  return { DL: top('DL', 4), cbT: cb1, cbB: cb2, sT: s1, sB: s2, lbW: l2, lbM: l1, lbS: l3 };
}
const bookJob = (c, cov, slot) => (c && c.book && c.book.j[`${cov}|${slot}`]) || bookJobOf(cov, slot);
const lastName = p => p ? p.name.split(' ').filter(w => !/^(JR|SR|II|III|IV|V)\.?$/i.test(w)).slice(-1)[0].toUpperCase() : 'WALK-ON';
function drawBookDef(c, ed) {
  BOOK_DEF_TABS.forEach((s, i) => menuBtn(bookTabD(i), s.n, i === BK.tab ? '#fff3a0' : RES.bright, 11));
  const sit = { w: bookDefCovs(c, BK.tab) }, covs = Object.keys(sit.w), mx = Math.max(0.01, ...covs.map(k => sit.w[k]));
  if (!BK.call || !covs.includes(BK.call)) BK.call = covs[0];
  const D = BOOK_DIAG, cov = BK.call, N = bookDefNames(BK.team), sh = bookDefShift(c, cov), los = BOOK_LAY.defBase + sh, Y = v => v + sh, pts = BK.pts = [];
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(D.x, D.y, D.w, D.h);
  ctx.save(); ctx.strokeStyle = 'rgba(90,140,210,0.28)'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 1; k < 9; k++) penLine(D.x + 6, D.y + k * D.h / 9, D.x + D.w - 6, D.y + k * D.h / 9, 300 + k, 0.7); ctx.stroke(); ctx.restore();
  penOutline(D.x, D.y, D.w, D.h, 41);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); penDashLine(D.x + 4, los, D.x + D.w - 4, los, 77, 8, 5, 0.8); ctx.strokeStyle = '#3b3320'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(110,110,110,0.6)'; ctx.lineWidth = 1.8;   // (a greyed offense: pencil boxes and O's)
  for (let i = 0; i < 5; i++) { const x = 320 + i * 30; ctx.beginPath(); penPoly([[x - 10, los + 6], [x + 10, los + 6], [x + 10, los + 26], [x - 10, los + 26], [x - 10, los + 6]], 500 + i, 0.9); ctx.stroke(); pts.push([x, los + 26]); }
  for (const [x, y] of [...BOOK_REC, BOOK_QB]) { penEllipse(x, Y(y), 10, 10, x + y); ctx.stroke(); pts.push([x, Y(y) + 10]); }
  const jobs = Object.fromEntries(BOOK_SLOTS.map(s => [s, bookJob(c, cov, s)]));
  const zone = (zx, zy, rx, ry, col, sd) => { zx = Math.max(D.x + rx + 4, Math.min(D.x + D.w - rx - 4, zx)); penEllipse(zx, zy, rx, ry, sd); penHatchE(zx, zy, rx, ry, col, sd); penEllipse(zx, zy, rx, ry, sd); ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke(); pts.push([zx - rx, zy - ry], [zx + rx, zy + ry]); };   // (a hatched pencil bubble)
  for (const s of BOOK_SLOTS) {   // jobs: zone = hatched bubble, man = a pencil string to his man, blitz = a marker arrow
    const [x, y0] = bookSpot(cov, s), y = Y(y0), j = jobs[s], left = x < 380;
    if (j === 'DEEP') zone(x + (left ? 30 : -30) * (s[0] === 'c' ? 1 : 0), Y(170), 85, 34, '#c99a12', x + 1);
    else if (j === 'MID') zone(x, Y(300), 55, 26, '#2f8a4a', x + 2);
    else if (j === 'FLAT') zone(left ? 120 : 640, Y(350), 60, 28, '#c46a22', x + 3);
    else if (j === 'MAN') { const r = BOOK_REC.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y0) < Math.hypot(a[0] - x, a[1] - y0) ? b : a), ry = Y(r[1]), q = []; for (let k = 0; k <= 8; k++) { const t = k / 8, mx = (x + r[0]) / 2, my = (y + ry) / 2 - 18; q.push((1 - t) * (1 - t) * x + 2 * t * (1 - t) * mx + t * t * r[0], (1 - t) * (1 - t) * y + 2 * t * (1 - t) * my + t * t * ry); } ctx.strokeStyle = '#7a4a1a'; ctx.lineWidth = 1.6; ctx.beginPath(); penDash(q, x + 7, 3, 4, 0.6); ctx.stroke(); }
    else if (j === 'BLITZ') { const ex = BOOK_QB[0] + (x - 380) * 0.2, ey = Y(BOOK_QB[1]) - 16; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3.4; ctx.beginPath(); penLine(x, y + 12, ex, ey, x + 11, 1.4); bookArrow(x, y + 12, ex, ey, x + 13, 14); ctx.stroke(); pts.push([ex, ey]); }
  }
  const X = (x, y, rr, sd) => { ctx.beginPath(); penLine(x - rr, y - rr, x + rr, y + rr, sd, 1); penLine(x + rr, y - rr, x - rr, y + rr, sd + 1, 1); ctx.stroke(); };   // (a marker X)
  ctx.strokeStyle = '#b82a30'; ctx.lineWidth = 3.4;
  N.DL.forEach((p, i) => { const x = 380 + (i - (N.DL.length - 1) / 2) * 52, y = los - 18; ctx.strokeStyle = '#b82a30'; ctx.lineWidth = 3.4; X(x, y, 8, 600 + i); ctx.fillStyle = RES.line; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillText(lastName(p).slice(0, 7), x, y - 18, 50); pts.push([x, y - 24]); });   // (spread so the names don't run together)
  for (const s of BOOK_SLOTS) {
    const [x, y0] = bookSpot(cov, s), y = Y(y0), edt = c.book && c.book.j[`${cov}|${s}`];
    ctx.strokeStyle = '#b82a30'; ctx.lineWidth = 3.6; X(x, y, 11, x + y0);
    ctx.fillStyle = RES.line; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.slice(0, 2).toUpperCase(), x + 17, y - 9);
    ctx.font = 'bold 11px monospace'; ctx.fillText(lastName(N[s]), x, y - 22, 90);
    ctx.fillStyle = edt ? '#6b6b6b' : '#2a3f8f'; ctx.font = edt ? 'italic bold 11px monospace' : 'bold 11px monospace'; ctx.fillText(edt ? `✎ ${jobs[s]}` : jobs[s], x, y + 25);
    pts.push([x, y - 30], [x, y + 31]);
  }
  ctx.restore();
  if (!BOOK_SLOTS.some(s => jobs[s] === 'DEEP')) { ctx.save(); ctx.translate(D.x + D.w - 110, D.y + 50); ctx.rotate(0.1); ctx.fillStyle = '#ff6b6b'; ctx.fillRect(-90, -24, 180, 48); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText('NO DEEP HELP', 0, 1); ctx.restore(); }
  ctx.textAlign = 'left'; ctx.fillStyle = RES.dim;
  uiText(SETTINGS.simDefense ? 'JOB EDITS NEED CPU DEFENSE OFF (SETTINGS)' : ed ? 'TAP A DEFENDER: PENCIL A NEW JOB (TAP AGAIN TO CYCLE / ERASE)' : 'HIS JOBS', D.x, D.y + D.h + (TOUCH ? 24 : 6), D.w, TOUCH ? 34 : 14, 12, 1, undefined, D.w);
  if ((BK.page || 0) >= bookPages(covs.length)) BK.page = 0;
  bookPagerDraw(covs.length);
  covs.forEach((k, i) => {
    if (bookRowOff(i)) return;
    const b = bookRow(i), mk = c.book && c.book.m[k];
    menuBtn(b, '', k === BK.call ? '#fff3a0' : RES.bright, 14, bb => {
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = bb.ink; uiText(`${BLITZ_COVERAGES.includes(k) || k === COVER_0 || (DEF_CALLS[k] && DEF_CALLS[k].blitz) ? 'BLITZ' : 'COVER'}  ${covShow(k)}`, bb.x + 8, bb.y + bb.h / 2, 208, bb.h - 4, 13, 2, undefined, 200);
      ctx.fillStyle = '#fffdf4'; ctx.fillRect(bb.x + 222, bb.y + 8, 150, 11); penHatch(bb.x + 222, bb.y + 8, 150 * sit.w[k] / mx * (mk === 1 ? 1 : mk === -1 ? 0 : 0.8), 11, '#2a62b0', i + 5);
      if (mk === 1) { ctx.strokeStyle = '#2a3f8f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bb.x + 110, bb.y + bb.h / 2, 112, bb.h / 2 + 1, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (mk === -1) { ctx.strokeStyle = '#2a3f8f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bb.x + 4, bb.y + bb.h / 2); ctx.lineTo(bb.x + 214, bb.y + bb.h / 2 - 2); ctx.stroke(); }
    });
    if (ed) { menuBtn(bookMk(i, 0), '◯', mk === 1 ? '#bcd3ff' : RES.bright, 15); menuBtn(bookMk(i, 1), '✕', mk === -1 ? '#ffc4bc' : RES.bright, 15); }
  });
}
function bookSignature(c, key) {   // a Stubborn coordinator's signature call can't be crossed out
  if (c.quirk !== 'Stubborn') return false;
  if (BK.role === 'oc') { const fav = ocFavForm(BK.team).id; return key === `${fav}|${LIVE_CALLS[fav].good[0]}`; }
  const t = (STAFF[BK.team].tend || TEND_RAW[BK.team] || 'P S M 3 0 O').split(' '); return key === `Cover ${t[3]}`;
}
function bookMark(c, key, v) {   // circle (1) / cross out (-1); the same again clears it
  const b = bookOf(c), cur = b.m[key];
  if (cur === v) { delete b.m[key]; autosaveSoon(); return; }
  if (v === -1 && bookSignature(c, key)) { foMsg = { t: performance.now(), text: 'STUBBORN: HIS SIGNATURE CALL STAYS' }; return; }
  if (bookUsed(c, v === 1 ? 'circle' : 'cross') >= bookBudget(c, 'marks')) return;
  b.m[key] = v; autosaveSoon();
}
function bookEditCap(c) { return c.stars >= 5 ? BOOK.perCall5 : BOOK.perCall; }
function bookCycle(c, store, key, prefix, list, printed) {   // tap again: the next choice; back to the printed one = erased
  const b = bookOf(c), cur = b[store][key], i = list.indexOf(cur || printed), nx = list[(i + 1) % list.length];
  if (!cur) {   // a new pencil mark: budgets
    if (bookUsed(c, 'pens') >= bookBudget(c, 'pens')) { foMsg = { t: performance.now(), text: 'NO PENCILS LEFT' }; return; }
    if (Object.keys(b[store]).filter(k => k.startsWith(prefix)).length >= bookEditCap(c)) { foMsg = { t: performance.now(), text: 'ONE EDIT PER CALL' }; return; }
  }
  if (nx === printed) delete b[store][key]; else b[store][key] = nx;
  autosaveSoon();
}
function bookClick(pt) {
  const c = bookCoord(); if (!c) { results.screen = BK.back; return; }
  if (BK.memo) { memoClick(c, pt); return; }
  if (inBtn(pt, BACK_BTN)) { results.screen = BK.back; BK = null; return; }
  const off = BK.role === 'oc', ed = bookCanEdit();
  if (ed && inBtn(pt, BOOK_MEMO_BTN)) { BK.memo = true; return; }
  const ntab = off ? bookForms(BK.team, c).length : BOOK_DEF_TABS.length;
  for (let i = 0; i < ntab; i++) if (inBtn(pt, off ? bookTab(i) : bookTabD(i))) { BK.tab = i; BK.call = null; BK.page = 0; return; }
  if (off) {
    const f = FORM_BY[bookForms(BK.team, c)[BK.tab]], calls = bookCalls(BK.team, f.id);
    if (bookPagerClick(pt, calls.length)) return;
    for (let i = 0; i < calls.length; i++) {
      if (ed && inBtn(pt, bookMk(i, 0))) { bookMark(c, `${f.id}|${calls[i].name}`, 1); return; }
      if (ed && inBtn(pt, bookMk(i, 1))) { bookMark(c, `${f.id}|${calls[i].name}`, -1); return; }
      if (inBtn(pt, bookRow(i))) { BK.call = BK.call === calls[i].name ? null : calls[i].name; return; }
    }
    const sel = calls.find(x => x.name === BK.call), fu = sel && CONCEPTS[sel.name] && CONCEPTS[sel.name].full;
    if (ed && sel && sel.kind === 'pass') {   // (concept stamps, read numbers)
      if (inBtn(pt, BOOK_READ_BTN)) { BK.rdMode = !BK.rdMode; return; }
      if (!fu) for (const k of [1, -1]) if (bookSideSlots(f)[k].length >= 2 && inBtn(pt, BOOK_STAMP[k])) { bookStampClick(c, f, sel.name, k); return; }
    }
    if (ed && sel && sel.kind === 'pass') for (const R of bookOffRoutes(c, f, sel.name)) {
      const P = bookSlotXY(f, BOOK_DIAG.x, BOOK_DIAG.y, BOOK_DIAG.w, BOOK_DIAG.h, f.slots[R.si], bookOffLayout(c, f, sel.name));
      if (Math.hypot(pt.x - P.px, pt.y - P.py) <= 22) {
        const SL = bookSideSlots(f)[R.side], si = SL.indexOf(R.si);
        if (BK.rdMode) { bookReadClick(c, f, sel.name, R.side, si); return; }
        if (fu) return;   // (a whole-field concept: no pencils on it)
        const pr = bookComboRoutes(sel.name, SL.length)[si], L = bookOcL(c);
        const list = BOOK_PEN_LIST.filter(r => r !== pr && ROUTES[r] && (ROUTES[r].lv || 1) <= L + 1);
        bookCycle(c, 'r', R.key, `${f.id}|${sel.name}|`, [pr, ...list], pr);
        if (bookUsed(c, 'pens') > bookBudget(c, 'pens')) { delete bookOf(c).r[R.key]; foMsg = { t: performance.now(), text: 'NO PENCILS LEFT' }; }
        return; }
    }
  } else {
    const covs = Object.keys(bookDefCovs(c, BK.tab));
    if (bookPagerClick(pt, covs.length)) return;
    for (let i = 0; i < covs.length; i++) {
      if (ed && inBtn(pt, bookMk(i, 0))) { bookMark(c, covs[i], 1); return; }
      if (ed && inBtn(pt, bookMk(i, 1))) { bookMark(c, covs[i], -1); return; }
      if (inBtn(pt, bookRow(i))) { BK.call = covs[i]; return; }
    }
    if (ed && !SETTINGS.simDefense) for (const s of BOOK_SLOTS) { const [x, y0] = bookSpot(BK.call, s), y = y0 + bookDefShift(c, BK.call); if (Math.hypot(pt.x - x, pt.y - y) <= 20) { const pr = bookJobOf(BK.call, s); bookCycle(c, 'j', `${BK.call}|${s}`, `${BK.call}|`, [pr, ...BOOK.jobs.filter(j => j !== pr)], pr); return; } }
  }
}
// --- head coach memo (v0.64): clipped to the binder's cover. 3+ HC stars: the OC's favourite formation (c.form, which ocFavForm reads) / the DC's main shell;
// 5 stars: the lean (OC pass / run, DC blitz level and press / off). Stored ON the coordinator (c.form, c.book.memo) so it leaves with him; memoTend applies it.
const MEMO_P = { x: 200, y: 80, w: 880, h: 560 };
const MEMO_BTN = { clear: { x: 230, y: 548, w: 220, h: 80 }, done: { x: 830, y: 548, w: 220, h: 80 } };
const MEMO_STAMPS = [], memoStamp = (i, n) => MEMO_STAMPS[i] || (MEMO_STAMPS[i] = { x: MEMO_P.x + 30 + i * (820 / Math.max(3, n)), y: MEMO_P.y + 120, w: 820 / Math.max(3, n) - 10, h: 110 });
const MEMO_SAW = [{ x: MEMO_P.x + 40, y: MEMO_P.y + 300, w: 380, h: 110 }, { x: MEMO_P.x + 460, y: MEMO_P.y + 300, w: 380, h: 110 }];
function memoTend(k, a) {   // a = the team's tendency letters (array); your coordinators' memo overrides them
  if (!season || GAMEMODE.side || k !== season.team || pcrOn()) return a;   // (a CAREER: your team's computer coordinators keep their own lean)
  const s = STAFF[k] || {}, o = s.oc && s.oc.book && s.oc.book.memo, d = s.dc && s.dc.book && s.dc.book.memo;
  if (o && o.lean) a[0] = o.lean;
  if (d) { if (d.shell) a[3] = d.shell; if (d.blitz) a[2] = d.blitz; if (d.press) a[5] = d.press; }
  return a;
}
function drawMemo(c) {
  const P = MEMO_P, off = BK.role === 'oc', hc = hcStars(MATCH.you), [s3, s5] = BOOK.memoStars, m = bookOf(c).memo || {}, t = memoTend(BK.team, (STAFF[BK.team].tend || TEND_RAW[BK.team] || 'P S M 3 0 O').split(' '));
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H); uiModal();
  ctx.save(); ctx.translate(P.x + P.w / 2, P.y + P.h / 2); ctx.rotate(-0.01); ctx.fillStyle = '#fffdf2'; ctx.fillRect(-P.w / 2, -P.h / 2, P.w, P.h); ctx.restore(); penOutline(P.x, P.y, P.w, P.h, 51);
  ctx.fillStyle = '#9aa0a8'; ctx.fillRect(P.x + P.w / 2 - 40, P.y - 14, 80, 24);   // (the clip)
  ctx.fillStyle = RES.line; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FROM THE DESK OF THE HEAD COACH', P.x + P.w / 2, P.y + 34);
  ctx.fillStyle = RES.dim; uiText(`TO: ${c.name.toUpperCase()}   ·   YOUR STARS: ${hc}`, P.x + P.w / 2, P.y + 60, P.w - 60, 24, 14, 1);
  const lock = (need, y) => { ctx.fillStyle = 'rgba(255,253,242,0.8)'; ctx.fillRect(P.x + 20, y, P.w - 40, 130); ctx.fillStyle = '#8a3b12'; ctx.font = 'bold 18px monospace'; ctx.fillText(`🔒 NEEDS ${need} HEAD COACH STARS`, P.x + P.w / 2, y + 65); };
  ctx.textAlign = 'left'; ctx.fillStyle = RES.line; uiText(off ? 'FAVOURITE FORMATION' : 'MAIN SHELL', P.x + 30, P.y + 100, 400, 24, 15, 1);
  const opts = off ? Object.keys(LIVE_CALLS) : ['2', '3', '4'], cur = off ? ocFavForm(BK.team).id : t[3];
  opts.forEach((o, i) => { const b = memoStamp(i, opts.length); menuBtn(b, '', o === cur ? '#fff3a0' : RES.bright, 12, bb => {
    if (off) drawFormation(FORM_BY[o], bb.x + 6, bb.y + 6, bb.w - 12, bb.h - 30); else { ctx.fillStyle = FORM_COL.field; ctx.fillRect(bb.x + 6, bb.y + 6, bb.w - 12, bb.h - 30); ctx.fillStyle = 'rgba(255,230,60,0.6)'; for (let k = 0; k < +o; k++) ctx.fillRect(bb.x + 10 + k * (bb.w - 20) / +o, bb.y + 12, (bb.w - 20) / +o - 4, 26); }
    ctx.fillStyle = bb.ink; ctx.textAlign = 'center'; uiText(off ? FORM_BY[o].short : `COVER ${o}`, bb.x + bb.w / 2, bb.y + bb.h - 12, bb.w - 8, 20, 12, 1, undefined, bb.w - 8);
    if (o === cur) { ctx.strokeStyle = '#2a3f8f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(bb.x + bb.w / 2, bb.y + bb.h / 2, bb.w / 2 + 2, bb.h / 2 + 2, 0, 0, Math.PI * 2); ctx.stroke(); } }); });
  if (hc < s3) lock(s3, P.y + 110);
  ctx.textAlign = 'left'; ctx.fillStyle = RES.line; uiText('THE LEAN', P.x + 30, P.y + 285, 400, 24, 15, 1);
  const saws = off ? [['PASS', 'RUN', t[0] === 'P' ? -1 : 1]] : [['LIGHT BLITZ', 'HEAVY BLITZ', t[2] === 'L' ? -1 : t[2] === 'H' ? 1 : 0], ['PRESS', 'OFF', t[5] === 'P' ? -1 : 1]];
  saws.forEach(([a, b2, v], i) => { const B = MEMO_SAW[i]; menuBtn(B, '', RES.bright, 12, bb => {   // a pencil balanced on an eraser: click a side to tip it
    const cx = bb.x + bb.w / 2, cy = bb.y + 62; ctx.fillStyle = '#f2a1b4'; ctx.fillRect(cx - 16, cy, 32, 22);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(v * 0.18); ctx.fillStyle = '#f5c542'; ctx.fillRect(-150, -8, 300, 10); ctx.fillStyle = '#3b3320'; ctx.beginPath(); ctx.moveTo(150, -8); ctx.lineTo(166, -3); ctx.lineTo(150, 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = bb.ink; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left'; ctx.fillText(a, bb.x + 10, bb.y + 18); ctx.textAlign = 'right'; ctx.fillText(b2, bb.x + bb.w - 10, bb.y + 18); }); });
  if (hc < s5) lock(s5, P.y + 290);
  menuBtn(MEMO_BTN.clear, 'CLEAR MEMO', RES.bright, 20, null, !!(c.form || (c.book && c.book.memo)));
  menuBtn(MEMO_BTN.done, 'DONE', RES.bright, 22);
}
function memoClick(c, pt) {
  const off = BK.role === 'oc', hc = hcStars(MATCH.you), [s3, s5] = BOOK.memoStars, b = bookOf(c), m = b.memo || (b.memo = {});
  if (inBtn(pt, MEMO_BTN.done) || !inBtn(pt, MEMO_P)) { BK.memo = false; if (!Object.keys(m).length) delete b.memo; autosaveSoon(); return; }
  if (inBtn(pt, MEMO_BTN.clear)) { if (m.form) delete c.form; delete b.memo; BK.memo = false; autosaveSoon(); return; }
  const opts = off ? Object.keys(LIVE_CALLS) : ['2', '3', '4'];
  if (hc >= s3) for (let i = 0; i < opts.length; i++) if (inBtn(pt, memoStamp(i, opts.length))) { if (off) { c.form = opts[i]; m.form = opts[i]; } else m.shell = opts[i]; return; }
  if (hc >= s5) for (let i = 0; i < (off ? 1 : 2); i++) { const B = MEMO_SAW[i]; if (!inBtn(pt, B)) continue; const left = pt.x < B.x + B.w / 2;
    if (off) m.lean = left ? 'P' : 'R';
    else if (i === 0) { const t = memoTend(BK.team, (STAFF[BK.team].tend || TEND_RAW[BK.team] || 'P S M 3 0 O').split(' '))[2], L = ['L', 'M', 'H'], j = Math.max(0, Math.min(2, L.indexOf(t) + (left ? -1 : 1))); m.blitz = L[j]; }
    else m.press = left ? 'P' : 'O';
    return; }
}
function bookJobsLive(H) {   // alignDefense's end: your DC's pencilled jobs for this call (you play defense). H = { set, manOn, blitz } from alignDefense
  if (!bookOn() || !yourDefLive()) return;
  const c = myCoord('dc'); if (!c || !c.book || !(BOOK_JOBS[coverage] || dcLive(coverage))) return;
  const M = dcLive(coverage) && DCS.rm, P = M ? { cbT: M.cbS, sT: M.ss, lbW: M.sam, lbM: M.mike, lbS: M.will, sB: M.fs, cbB: M.cbW } : { cbT, cbB, sT, sB, lbW, lbM, lbS }, taken = new Set(back7.map(d => d.man).filter(Boolean));   // (DEF_CALLS: slots by strength, as the page draws them)
  for (const s of BOOK_SLOTS) {
    const j = c.book.j[`${coverage}|${s}`], p = P[s]; if (!j || !p) continue;
    const top = p.y < MID, side = top ? fromTop : fromBot;
    if (j === 'DEEP') H.set(p, 12, side(16), { d: 16, y: side(14), r: 10, deep: true });
    else if (j === 'MID') H.set(p, 5, MID, { d: 9, y: MID, r: 7 });
    else if (j === 'FLAT') H.set(p, 3, side(9), { d: 4, y: side(9), r: 6 });
    else if (j === 'MAN') { const r = recs.filter(r => !taken.has(r)).sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0]; if (r) { taken.add(r); H.manOn(p, r, p.role === 'CB' ? 7 : 5); } }
    else if (j === 'BLITZ') H.blitz(p, 1.5, Math.max(MID - 6 * YD, Math.min(MID + 6 * YD, p.y)));
  }
}
function bookRouteSide(s, name) {   // assignRoutes: your OC's pencilled routes for this formation + call on this side (never counts as a hot route)
  if (!bookOn() || SIDE.ctl.off === 'cpu' || !liveForm) return;
  const c = myCoord('oc'); if (!c || !c.book) return;
  const L = s.recs.filter(r => !r.fb);
  L.forEach((r, i) => { const k = c.book.r[`${liveForm}|${name}|${L.length}-${i}`]; if (k && ROUTES[k]) { r.teBlock = false; setPath(r, ROUTES[k], s.dir); r.bookEdit = true; } });
}
// --- contracts (tunables CONTRACT in 01-tuning; gate contractsOn(); off = AUTO): your head coach deal (career.hcDeal, credits paid at the season's
// end), staff extensions + poach alerts (years / sal / since / inc / sour on the staff entries), player extensions (salary / years / inc / capCut / walk
// on the roster entries). One shared NEGOTIATE popup (NG). The front office's main page is a filing drawer with three tabs (FOT.tab).
const FOT = { tab: 'staff', pd: { filter: 'exp', page: 0, sel: null } };   // the drawer tab; PLAYER DEALS list state
let NG = null;   // the NEGOTIATE popup (see ngOpen)
const FO_TABS = [['staff', 'STAFF'], ['hc', 'MY CONTRACT'], ['pl', 'PLAYER DEALS']];
const FO_TAB_BTNS = FO_TABS.map((t, i) => ({ x: 150 + i * 190, y: 86, w: 180, h: 30 })), FO_TOUR_BTN = { x: 724, y: 84, w: 34, h: 32 };
const FO_DRAWER = { x: 40, y: 116, w: 1200, h: 490 };
const FOLDER = { manila: '#ecd596', tab: '#d9bd74', inside: '#8b8478', wall: '#6f695e', metal: '#b9b4a8', rule: 'rgba(60,110,190,0.2)', stamp: '#b82a30', sticker: '#ffd23f', role: { hc: '#22305a', oc: '#2a62b0', dc: '#b82a30' } };
const conSay = text => { foMsg = { t: performance.now(), text }; };
const conNote = text => { (LEAGUE.conNews = LEAGUE.conNews || []).push(text); };
const conWin = () => { let w = 0.5; try { const T = jobMyT(); if (T && T.w + T.l + T.t) w = winPct(T); } catch (e) {} return w; };
const conLocked = who => (who.ngLock || 0) > poachNow();
const yrWord = n => `${n} YR${n === 1 ? '' : 'S'}`;
// ---- your head coach deal
function hcFair(team = season.team) {   // credits a season the owner thinks you are worth
  const C = CONTRACT.hc, t = career.tenure && career.tenure.team === team ? career.tenure : null, d = career.hcDeal;
  const offers = OFF && OFF.offers ? Object.keys(OFF.offers).length : d && d.team === team ? d.offers || 0 : 0;
  return Math.round(Math.max(C.pay[0], Math.min(C.pay[1], C.pay[0] + C.perStar * hcStars(team) + C.perWin * ((team === season.team ? conWin() : 0.5) - 0.5) + C.perPO * (t ? t.po : 0) + C.perOffer * Math.min(C.offerMax, offers))));
}
function hcDealNew(team, k = 1) {
  const C = CONTRACT.hc;
  return { team, yrs: rint(C.yrs[0], C.yrs[1]), pay: Math.max(C.pay[0], Math.round(hcFair(team) * k)), bonus: 0, perks: [], inc: ['po', 'div', 'pb', 'goal'], buyout: C.buyout, patience: CONTRACT.owner.patience, g0: career.goalsDone || 0, offers: 0 };
}
function hcDeal() {   // made on first use (old saves, a new career)
  if (!season) return null;
  if (!career.hcDeal || career.hcDeal.team !== season.team) career.hcDeal = hcDealNew(season.team);
  return career.hcDeal;
}
function conPerk(k) { if (!contractsOn()) return 0; const d = career.hcDeal; return d && d.team === season.team && d.perks && d.perks.includes(k) ? CONTRACT.perks[k].k : 0; }
function conNewTeam(team) { const fired = !!(career.hcDeal && career.hcDeal.fired); career.hcDeal = hcDealNew(team, fired ? CONTRACT.hc.lapse : 1); }
const conFired = () => !!OFF && contractsOn() && !!(career.hcDeal && career.hcDeal.fired);
function conTarget(team = season.team, hc = hcStars(team), st = teamStars(team)) {   // wins the owner wants this season (team / hc / st given: a preview, the questionnaire's scouting report)
  const O = CONTRACT.owner;
  return Math.max(3, Math.min(12, Math.round((O.target + O.perStar * (hc - 2) + O.perTeam * ((st.off + st.def) / 2 - STAR_AVG)) * 17) + originK('wins')));   // (+ a COACH'S KID origin early on)
}
function conHit(id, me = season.team) {   // is this incentive met (this season, so far)
  if (id === 'po') return !!(po && po.seed && po.seed[me]) || ((season.fin || {})[me] || 0) > 0;
  if (id === 'pb') return !!(season.pb && season.pb.win === me);
  if (id === 'goal') return (career.goalsDone || 0) - ((career.hcDeal && career.hcDeal.g0) || 0) >= CONTRACT.inc.goal.goals;
  if (id === 'div') { const T = seasonTable(), d = NFL[me].conf, m = T[me]; return !!m && m.w + m.l + m.t > 0 && Object.keys(NFL).every(k => k === me || NFL[k].conf !== d || !T[k] || winPct(T[k]) <= winPct(m)); }
  return false;
}
function conSeasonEnd(me) {   // the new-season step, before newSeason: your pay + incentives, what you owe on incentive chips, the owner's patience, a lapsed deal. Returns news lines
  const out = [], d = hcDeal(); if (!d || !xpcOn()) return out;
  const on = contractsOn(), I = CONTRACT.inc, O = CONTRACT.owner, T = jobMyT(me), got = d.inc.filter(id => conHit(id, me));
  const pay = d.pay + got.reduce((t, id) => t + I[id].hc, 0);
  let owe = 0; const who = [];
  if (on) for (const p of [...(ROSTER[me] || []), ...conStaff().map(x => x.c)]) { const n = (p.inc || []).reduce((t, id) => t + (conHit(id, me) ? I[id].pl : 0), 0); if (n) { owe += n; who.push(p.name); } }
  owe = Math.min(owe, LEAGUE.coins + pay);
  LEAGUE.coins += pay - owe; if (pay > owe) { payToFly += pay - owe; payFrom = [W / 2, H / 2]; }
  out.push(`Your contract paid ${pay} credits (${d.pay} salary${got.length ? ' + ' + got.map(id => I[id].name.toLowerCase()).join(', ') : ''}).`);
  if (owe) out.push(`Incentives hit: you paid ${plural(owe, 'credit')} to ${who.slice(0, 3).join(', ')}${who.length > 3 ? ` +${who.length - 3} more` : ''}.`);
  const need = conTarget(), made = season.mine ? winPct(T) >= need / 17 : T.w >= need;   // (after a midseason move: judged on your own games here)
  d.last = { w: winPct(T), po: got.includes('po'), y: LEAGUE.year };
  d.patience = Math.max(on ? 0 : 1, Math.min(O.max, d.patience + (made ? 1 : -1)));
  d.yrs--; d.offers = OFF && OFF.offers ? Object.keys(OFF.offers).length : 0; d.g0 = career.goalsDone || 0;
  if (on && d.patience <= 0 && (season.played || 0) >= 8) {   // fired: the buyout, and a few teams always call
    const buy = Math.round(d.buyout * d.pay * Math.max(0, d.yrs)); LEAGUE.coins += buy; payToFly += buy; d.fired = true;
    if (OFF && OFF.offers) for (const k of Object.keys(ROSTER).filter(k => NFL[k] && moveOk(k)).sort((a, b) => teamStars(a).off + teamStars(a).def - teamStars(b).off - teamStars(b).def).slice(0, 3)) if (!OFF.offers[k]) OFF.offers[k] = offerBonus(k, 0.3);
    out.push(`THE OWNER FIRED YOU after ${plural(T.w, 'win')} (he wanted ${need}). Buyout: ${buy} credits for the ${Math.max(0, d.yrs)} season${d.yrs === 1 ? '' : 's'} left.`);
  } else if (d.yrs <= 0) {   // ran out: renewed (on his terms if you never asked for an extension)
    const n = hcDealNew(me, on ? CONTRACT.hc.lapse : 1); n.patience = Math.max(1, d.patience); n.last = d.last; n.offers = d.offers; if (!on) n.perks = d.perks || [];
    career.hcDeal = n;
    out.push(on ? `Your deal ran out: the owner renewed you on his terms (${n.pay} credits a season, ${plural(n.yrs, 'year')}). Ask for an extension earlier next time.` : `Your head coach contract was renewed: ${n.pay} credits a season for ${plural(n.yrs, 'year')}.`);
  } else out.push(`The owner wanted ${plural(need, 'win')} and got ${T.w}: his patience ${made ? 'grows' : 'wears thinner'}.`);
  return out;
}
// a season with no contract touched (no talks, tag, let-go or walk call: LEAGUE.conTouched): staff on their last year first, then players in a contract year,
// best stars first, at their asks, while the staff budget / the cap allows. Whoever doesn't fit follows the normal rules. Returns news lines
function conAutoExtend(me) {
  if (!contractsOn() || LEAGUE.conTouched === LEAGUE.year) return [];
  const got = [], miss = [];
  for (const { role, c } of conStaff().filter(x => conStaffExt(x.c) && !x.c.sour && !conLocked(x.c)).sort((a, b) => b.c.stars - a.c.stars)) {
    const a = conStaffAsk(role, c);
    if (r1(crewPay() - c.sal + a.pay) > staffBudget()) { miss.push(c.name); continue; }
    c.sal = a.pay; c.years = Math.max(0, c.years || 0) + a.yrs; got.push(`${c.name} (${HIRE_ROLE[role].short})`);
  }
  for (const p of (ROSTER[me] || []).filter(p => p.salary != null && (p.years || 1) <= 1 && !p.walk && !conLocked(p)).sort((a, b) => b.stars - a.stars)) {
    const a = conPlAsk(p);
    if (capRoom(me) + payOf(p) - a.salary < 0) { miss.push(p.name); continue; }
    p.salary = a.salary; p.years = Math.max(1, p.years || 1) + (a.years || 1); delete p.xAsk; delete p.capCut; p.signStars = p.stars; p.perfXP = 0; p.perfG = 0;
    got.push(`${p.name} (${p.group})`);
  }
  const out = [];
  if (got.length) out.push(`Your front office extended: ${got.slice(0, 6).join(', ')}${got.length > 6 ? ` +${got.length - 6} more` : ''}.`);
  if (miss.length) out.push(`It could not afford: ${miss.slice(0, 5).join(', ')}${miss.length > 5 ? ` +${miss.length - 5} more` : ''}.`);
  return out;
}
// ---- staff
const conStaff = () => hireRolesAll().map(role => { const c = hireFill(hireGet(role), role); if (c.since == null) c.since = LEAGUE.year; return { role, c }; });
const conLoyal = c => !c.interim && LEAGUE.year - (c.since == null ? LEAGUE.year : c.since) >= CONTRACT.staff.loyalYrs;
const conStaffOn = () => contractsOn() && unlOn('poach');   // (your staff's deals are yours to run from the second offseason: before that they work as AUTO)
const conStaffExt = c => conStaffOn() && !c.interim && (c.years || 0) <= CONTRACT.staff.extendAt;
const conStaffBuy = c => Math.max(2, buyoutOf(c) + Math.round(c.stars));   // credits a team pays you to take him
function conStaffAsk(role, c, raised) {
  const S = CONTRACT.staff;
  return { yrs: c.stars >= 4 ? 3 : 2, pay: r1(Math.max(c.sal, salOf(role, c.stars) * S.raise) * (conLoyal(c) ? S.loyal : 1) * (raised ? S.poachRaise : 1) * (c.quirk === 'Loyal' ? STAFF_QUIRKS.Loyal.ask : 1)), bonus: 0 };   // (a Loyal man asks less)
}
function conStaffOpen(role, raised) {
  const c = hireFill(hireGet(role), role), S = CONTRACT.staff, w = conWin();
  if (c.interim) { conSay('AN INTERIM: HIRE SOMEONE ON THE HIRING BOARD'); return; }
  if (conLocked(c)) { conSay(`${c.name} WON'T TALK UNTIL NEXT WEEK`); return; }
  const ask = conStaffAsk(role, c, raised);
  ngOpen({ kind: 'staff', who: c, name: c.name, dir: 1, unit: 'M', ask, yrs: S.yrs, chips: ['po', 'div', 'pb'], chipMax: 3, chipK: CONTRACT.neg.chip,
    sub: `${HIRE_ROLE[role].label}  ${c.stars} STARS   NOW $${c.sal.toFixed(1)}M, ${yrWord(Math.max(0, c.years))} LEFT`,
    mod: 0.2 * (w - 0.5) - (c.sour ? 0.25 : 0),
    mods: [`TEAM SUCCESS ${w >= 0.5 ? '+' : '-'}`, conLoyal(c) ? `LOYALTY DISCOUNT ${Math.round((1 - S.loyal) * 100)}%` : `LOYALTY DISCOUNT AFTER ${S.loyalYrs} SEASONS`, raised ? 'ANOTHER TEAM IS CALLING: RAISED ASK' : '', c.sour ? 'STILL SORE ABOUT THE OFFER YOU REFUSED' : ''],
    check: m => { const after = r1(crewPay() - c.sal + m.pay); return after > staffBudget() ? `OVER THE STAFF BUDGET: $${after.toFixed(1)}M OF $${staffBudget().toFixed(1)}M` : m.bonus > LEAGUE.coins ? `NEED ${m.bonus} CREDITS FOR THE BONUS` : null; },
    sign: (m, chips) => {
      c.sal = m.pay; c.years = Math.max(0, c.years || 0) + m.yrs; c.inc = chips.slice(); delete c.sour; LEAGUE.coins -= m.bonus;
      conNote(`${c.name} (${HIRE_ROLE[role].short}) signed an extension: $${m.pay.toFixed(1)}M a year through ${yrWord(c.years).toLowerCase()}.`);
      conSay(`${c.name} SIGNS: ${yrWord(c.years)} AT $${m.pay.toFixed(1)}M`);
    } });
}
function conWeek() {   // once a week (leagueWeek): another team may call for one of your staff
  if (!conStaffOn() || LEAGUE.poachAsk || !season || season.offseason) return;
  const S = CONTRACT.staff;
  for (const { role, c } of conStaff()) {
    if (c.interim || c.sour) continue;
    const coord = role === 'oc' || role === 'dc', hc = coord && (c.stars >= S.hcStars || (c.quirk === 'Climber' && c.stars >= S.hcStars - 1));   // (a Climber gets head coach calls a star sooner)
    const qk = c.quirk === 'Climber' ? STAFF_QUIRKS.Climber.poach : c.quirk === 'Loyal' ? STAFF_QUIRKS.Loyal.poach : 1;
    if (Math.random() < qk * S.poach * (c.years <= 1 ? S.poachShort : 1) * (1 + S.poachStar * Math.max(0, c.stars - 3)) * (hc ? S.poachHC : 1)) {
      LEAGUE.poachAsk = { role, name: c.name, team: pick(Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team)), hc }; return;
    }
  }
}
function conStaffGo(a, buy) {   // LET HIM GO: they pay the buyout, an interim fills in
  const c = hireGet(a.role); LEAGUE.conTouched = LEAGUE.year;
  LEAGUE.coins += buy; payToFly += buy; payFrom = [W / 2, H / 2];
  hireSet(a.role, hireInterim(a.role)); if (career.cxp && (a.role === 'oc' || a.role === 'dc')) career.cxp[a.role] = 0;
  (LEAGUE.coachNews = LEAGUE.coachNews || []).push(`${c.name} left for the ${teamFull(a.team)}${a.hc ? ' as their new head coach' : ''}. They paid you ${buy} credits. An interim fills in: open the hiring board.`);
  autosaveSoon();
}
function conNews() {   // from homeNews: extensions signed, a poach attempt on your staff, deals about to run out
  if (career.hcDeal && career.hcDeal.fired && !OFF) { career.hcDeal.fired = false; career.hcDeal.patience = 1; }   // (a stale flag: the owner gives it one more year)
  const cn = LEAGUE.conNews || [];
  if (cn.length && contractsOn() && unlOn('deals')) offPopShow({ title: 'CONTRACTS', lines: cn.slice(-5).flatMap(t => wrapLines(t, 54)) });
  LEAGUE.conNews = [];
  const a = LEAGUE.poachAsk; LEAGUE.poachAsk = null;
  if (!contractsOn()) return;
  if (a) {
    const c = hireGet(a.role);
    if (c && c.name === a.name && !c.interim) {
      const buy = conStaffBuy(c), S = CONTRACT.staff;
      offPopShow({ title: 'POACH ATTEMPT', lines: [...wrapLines(`The ${teamFull(a.team)} want ${c.name}, your ${HIRE_ROLE[a.role].label.toLowerCase()} (${c.stars} stars, ${yrWord(Math.max(0, c.years)).toLowerCase()} left)${a.hc ? ', as their head coach' : ''}.`, 54), '',
        `LET HIM GO: they pay you ${buy} credits.`, 'EXTEND: keep him, at a raised ask.', 'REFUSE: he stays, sore, and likely leaves later.'], btns: [
        { label: 'LET HIM GO', on: () => conStaffGo(a, buy) },
        { label: 'EXTEND', go: true, on: () => { results.screen = 'staff'; staffView.sel = null; staffView.team = null; FOT.tab = 'staff'; conStaffOpen(a.role, true); } },
        { label: 'REFUSE', on: () => { c.sour = LEAGUE.year; moraleShiftAll(S.refuseMorale); (LEAGUE.coachNews = LEAGUE.coachNews || []).push(`You refused the ${teamFull(a.team)}. ${c.name} is not happy about it, and the locker room noticed.`); autosaveSoon(); } }] });
    }
  }
  if (season && !season.offseason && season.week >= 10 && LEAGUE.conAlert !== LEAGUE.year && !tutqYear1() && unlOn('deals')) {   // once a season: who is about to run out
    LEAGUE.conAlert = LEAGUE.year;
    const st = conStaff().filter(x => conStaffExt(x.c)).map(x => `${x.c.name} (${HIRE_ROLE[x.role].short})`), pl = (ROSTER[season.team] || []).filter(p => p.salary != null && (p.years || 1) <= 1 && !p.walk).length, d = hcDeal(), L = [];
    if (d.yrs <= 1) L.push('Your own deal ends after this season: ask for an extension (MY CONTRACT).');
    if (st.length) L.push(`Staff on their last year: ${st.join(', ')}. Extend them or they leave.`);
    if (conStaff().some(x => conStaffExt(x.c) && x.c.book && (Object.keys(x.c.book.m).length || Object.keys(x.c.book.r).length || Object.keys(x.c.book.j).length || x.c.book.memo))) L.push('HIS BINDER MARKS LEAVE WITH HIM.');
    if (pl) L.push(`${pl} player${pl > 1 ? 's are' : ' is'} in a contract year (PLAYER DEALS).`);
    if (L.length) offPopShow({ title: 'CONTRACTS RUNNING OUT', lines: [...L.flatMap(t => wrapLines(t, 54)), '', 'Open the FRONT OFFICE.'] });
  }
}
// ---- players
const CON_AGENTS = ['LOYAL', 'GREEDY', 'RING CHASER'];
const conAgent = p => { const h = bdHash('agent' + p.name); return CON_AGENTS[h < 0.3 ? 0 : h < 0.65 ? 1 : 2]; };
function conAgentKnown(p) {   // your scout for his side has read his agent (always, with the scouts off)
  if (!scoutsOn()) return true;
  const sc = scoutsOf(season.team)[OFF_GROUPS.includes(p.group) ? 'off' : 'def'];
  return sc.stars >= CONTRACT.pl.agentStars || scoutKnows(sc) === p.group;
}
function conPlAsk(p) {   // his ask for an extension, with the breakdown: market value (askOf, kept for the year), morale, contender discount, age, agent
  const P = CONTRACT.pl; let x = p.xAsk;
  if (!x || x.y !== LEAGUE.year || x.st !== p.stars) { const a = askOf(p); x = p.xAsk = { y: LEAGUE.year, st: p.stars, m: a.salary, yrs: a.years }; }
  const type = conAgent(p), mor = -P.moraleK * (moraleOf(p) - MORALE.neutral) / MORALE.neutral, con = conWin() >= P.contendWin ? -P.contend * (type === 'RING CHASER' ? P.ringK : 1) : 0, age = (p.age || 25) >= P.ageAt ? -P.age : 0, ag = P.agent[type] - 1;
  const pc = stT("Players' Coach", OFF_GROUPS.includes(p.group) ? 'off' : 'def') >= 3 ? -TRAIT_BY["Players' Coach"].ask : 0;   // (Players' Coach III: his side asks a little less)
  return { market: x.m, mor, con, age, ag, type, salary: Math.max(CAP.minPay, r1(x.m * (1 + mor + con + age + ag + pc))), years: x.yrs };
}
const conMood = p => { const m = moraleOf(p); return m >= MORALE.neutral * 1.3 ? 'HAPPY' : m <= MORALE.neutral * 0.7 ? 'UNHAPPY' : 'FINE'; };
const conCapCut = (pay, bonus) => r1(Math.min(bonus * CONTRACT.pl.bonusM, pay * CONTRACT.pl.bonusPct));
const conPlOpen = () => !!season && !season.offseason;   // (the offseason has its own CONTRACTS EXPIRING screen)
function conPlNegotiate(p) {
  const me = season.team, a = conPlAsk(p), P = CONTRACT.pl, w = conWin();
  if (conLocked(p)) { conSay(`${p.name} WON'T TALK UNTIL NEXT WEEK`); return; }
  ngOpen({ kind: 'pl', who: p, name: p.name, dir: 1, unit: 'M', ask: { yrs: a.years, pay: a.salary, bonus: 0 }, yrs: P.yrs, chips: ['po', 'div', 'pb'], chipMax: 3, chipK: CONTRACT.neg.chip,
    sub: `${p.group}  AGE ${p.age}  ${p.stars} STARS   NOW ${fmtM(payOf(p))}, ${yrWord(p.years || 1)} LEFT   CAP SPACE ${fmtM(capRoom(me))}`,
    mod: 0.1 * (w - 0.5),
    mods: [`MOOD: ${conMood(p)}`, a.con ? 'CONTENDER DISCOUNT' : '', a.age ? 'AGE DISCOUNT' : '', `AGENT: ${conAgentKnown(p) ? a.type : 'UNSCOUTED'}`, `BONUS: 1 CREDIT = ${fmtM(P.bonusM)} OFF THIS YEAR'S CAP HIT (MAX ${Math.round(P.bonusPct * 100)}%)`],
    check: m => { const room = capRoom(me) + payOf(p) - (m.pay - conCapCut(m.pay, m.bonus)); return room < 0 ? `OVER THE CAP BY ${fmtM(-room)}` : m.bonus > LEAGUE.coins ? `NEED ${m.bonus} CREDITS FOR THE BONUS` : null; },
    sign: (m, chips) => {
      const cut = conCapCut(m.pay, m.bonus);
      p.salary = m.pay; p.years = Math.max(1, p.years || 1) + m.yrs; p.inc = chips.slice(); if (cut > 0) p.capCut = { y: LEAGUE.year, m: cut }; else delete p.capCut;
      delete p.walk; delete p.xAsk; p.signStars = p.stars; p.perfXP = 0; p.perfG = 0; LEAGUE.coins -= m.bonus; moveMood(p, 1);
      conNote(`${p.name} (${p.group}) signed an extension: ${fmtM(m.pay)} a year, ${m.yrs} more year${m.yrs > 1 ? 's' : ''}.`);
      conSay(`${p.name} SIGNS: ${fmtM(m.pay)} FOR ${yrWord(m.yrs)} MORE`);
    } });
}
function conTag(p) {   // the franchise tag: one a year, a pricey 1-year deal, no talks
  LEAGUE.conTouched = LEAGUE.year;   // (touched: no automatic extensions this year)
  const me = season.team, P = CONTRACT.pl, pay = r1(conPlAsk(p).market * P.tagK), room = capRoom(me) + payOf(p) - pay;
  if (LEAGUE.tagYr === LEAGUE.year) { conSay('THE FRANCHISE TAG IS USED FOR THIS YEAR'); return; }
  if ((p.years || 1) > 1) { conSay('ONLY A PLAYER IN HIS LAST YEAR CAN BE TAGGED'); return; }
  if (room < 0) { conSay(`THE TAG (${fmtM(pay)}) PUTS YOU OVER THE CAP BY ${fmtM(-room)}`); return; }
  if (LEAGUE.coins < P.tagCred) { conSay(`THE TAG COSTS ${P.tagCred} CREDITS`); return; }
  offPopShow({ title: 'FRANCHISE TAG', demo: { k: 'ftag' }, lines: wrapLines(`Tag ${p.name}? He plays next season for ${fmtM(pay)} (one year), and it costs ${P.tagCred} credits. One tag a year.`, 54), btns: [{ label: 'CANCEL' }, { label: 'TAG HIM', go: true, on: () => {
    LEAGUE.coins -= P.tagCred; LEAGUE.tagYr = LEAGUE.year; p.salary = pay; p.years = 2; p.tagged = LEAGUE.year; delete p.walk; delete p.xAsk; delete p.capCut;
    conNote(`${p.name} (${p.group}) got the franchise tag: ${fmtM(pay)} for one more year.`); conSay(`${p.name} IS TAGGED`); upgradeSfx(); autosaveSoon(); } }] });
}
// ---- the NEGOTIATE popup: { kind 'hc' | 'staff' | 'pl', who (carries ngLock), name, sub, dir (+1 you pay him / -1 the owner pays you), unit 'M' | 'C',
// ask { yrs, pay, bonus } (theirs; it moves toward a WARM counter), yrs [lo, hi], chips [ids], chipMax, chipK (interest per chip), mod, mods [lines],
// check(me, chips) -> error text | null, sign(me, chips) }
const NG_P = { x: 40, y: 100, w: 1200, h: 610 };   // (below the title strip and the coin box)
const NG_ROWS = ['yrs', 'pay', 'bonus'], NG_B = { walk: { x: NG_P.x + 30, y: NG_P.y + NG_P.h - 68, w: 340, h: 54 }, meet: { x: NG_P.x + 430, y: NG_P.y + NG_P.h - 68, w: 340, h: 54 }, send: { x: NG_P.x + 830, y: NG_P.y + NG_P.h - 68, w: 340, h: 54 } };
const NG_STEP = NG_ROWS.map((k, i) => ({ m: { x: NG_P.x + 650, y: NG_P.y + 149 + i * 58, w: 56, h: 46 }, p: { x: NG_P.x + 1100, y: NG_P.y + 149 + i * 58, w: 56, h: 46 } }));
const NG_CHIPS = [0, 1, 2, 3].map(i => ({ x: NG_P.x + 30 + i * 285, y: NG_P.y + 346, w: 270, h: 44 }));
function ngOpen(o) {
  const N = CONTRACT.neg, hc = o.kind === 'hc', a = o.ask;
  LEAGUE.conTouched = LEAGUE.year;   // (any talks this season: no automatic extensions at its end)
  NG = { ...o, ask0: { ...a }, me: { ...a }, on: (o.on || []).slice(), tries: N.tries, msg: '',
    lim: o.lim ? { yrs: o.yrs, ...o.lim } : { yrs: o.yrs, pay: hc ? [CONTRACT.hc.pay[0], CONTRACT.hc.pay[1] + 5] : [Math.max(CAP.minPay, r1(a.pay * N.payLo)), r1(a.pay * N.payHi)], bonus: [0, hc ? CONTRACT.hc.bonusMax : N.bonusMax] },
    step: o.step || { yrs: 1, pay: hc ? CONTRACT.hc.payStep : Math.max(N.payStep, r1(a.pay * 0.02)), bonus: 1 } };   // (o.lim / o.step / o.labels / o.chipDef / o.perPay / o.bonusK / o.fail: a kind's own rules, the Career's 'pcr')
}
function ngInterest(m = NG.me, chips = NG.on) {   // 0-1: COLD < cold <= WARM < signs <= SIGNS
  const N = CONTRACT.neg, a = NG.ask, d = NG.dir, hc = NG.kind === 'hc';
  const bonus = NG.bonusK != null ? -NG.bonusK * (m.bonus - a.bonus) : hc ? -N.perPay * CONTRACT.hc.bonusK * (m.bonus - a.bonus) / Math.max(1, a.pay * Math.max(1, m.yrs)) : N.perBonus * (m.bonus - a.bonus);
  return Math.max(0, Math.min(1, N.base + d * (NG.perPay != null ? NG.perPay : N.perPay) * (m.pay / a.pay - 1) - N.perYr * Math.abs(m.yrs - a.yrs) + bonus + NG.chipK * chips.length + (NG.mod || 0)));
}
const ngFmt = (k, v) => k === 'yrs' ? yrWord(v) : k === 'bonus' || NG.unit === 'C' ? `${v} ¤` : `$${v.toFixed(1)}M`;
function ngEnd(text, lock) { if (NG.fail) { const f = NG.fail; NG = null; f(text || '', lock); autosaveSoon(); return; } if (lock) NG.who.ngLock = poachNow() + CONTRACT.neg.lockWeeks; if (text) conSay(text); NG = null; autosaveSoon(); }
function ngDone() {
  const err = NG.check ? NG.check(NG.me, NG.on) : null;
  if (err) { NG.msg = err; return; }
  const g = NG; NG = null; g.sign(g.me, g.on); autosaveSoon();
  if (g.kind === 'hc') try { jobStayed(); } catch (e) { console.warn('jobs', e); }   // (extending your own deal cools every live offer)
  if (sndRec('pencil', 1, { ms: SND_USE.signMs, fade: 160, at: Math.random() * SND_USE.penAt })) setTimeout(() => sndRec('stamp', 1, { fade: 80, tag: 'ng' }), SND_USE.signMs); else upgradeSfx();   // (signed in pencil, then stamped)
}
function ngSend() {
  const N = CONTRACT.neg, v = ngInterest(), err = NG.check ? NG.check(NG.me, NG.on) : null, a = NG.ask;
  if (err) { NG.msg = err; return; }
  if (v >= N.signs) { ngDone(); return; }
  NG.tries--;
  if (v < N.low) { ngEnd(`${NG.name} IS INSULTED: NO TALKS UNTIL NEXT WEEK`, true); return; }
  if (NG.tries <= 0) { ngEnd(`NO DEAL WITH ${NG.name}: TRY AGAIN NEXT WEEK`, true); return; }
  if (v >= N.cold) {   // warm: his ask comes part of the way toward you (never past the floor)
    const lim = NG.ask0.pay * (1 - NG.dir * N.floor), to = a.pay + (NG.me.pay - a.pay) * N.give, st = NG.step.pay;
    a.pay = NG.dir > 0 ? Math.max(lim, to) : Math.min(lim, to); a.pay = NG.unit === 'C' ? Math.round(a.pay) : Math.round(a.pay / st) * st; a.pay = r1(a.pay);
    NG.msg = NG.dir > 0 ? 'WARM: HE COMES DOWN A LITTLE' : NG.labels && NG.labels.warm || 'WARM: THE OWNER COMES UP A LITTLE';
  } else NG.msg = 'COLD: NO MOVEMENT. A LOWBALL ENDS THE TALKS';
}
function drawNegotiate() {
  const P = NG_P, N = CONTRACT.neg, hc = NG.kind === 'hc', v = ngInterest(), lx = P.x + 30, rx = P.x + 620, Lb = NG.labels, CD = NG.chipDef || (hc ? CONTRACT.perks : CONTRACT.inc);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H); uiModal();
  resPanel(P.x, P.y, P.w, P.h, [[`NEGOTIATE: ${NG.name}`.toUpperCase().slice(0, 60), 30]], RES.bright);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; ctx.font = 'bold 17px monospace'; ctx.fillText(NG.sub || '', lx, P.y + 74, P.w - 60);
  ctx.fillStyle = RES.line; ctx.font = 'bold 22px monospace';
  ctx.fillText(Lb ? Lb.left : hc ? 'THE OWNER OFFERS' : 'HIS ASK', lx, P.y + 114); ctx.fillText('YOUR COUNTER', rx, P.y + 114);
  ctx.fillRect(lx, P.y + 132, 540, 2); ctx.fillRect(rx, P.y + 132, 540, 2);
  ctx.strokeStyle = RES.shade; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.x + 595, P.y + 104); ctx.lineTo(P.x + 595, P.y + 316); ctx.stroke();
  NG_ROWS.forEach((k, i) => {
    const y = P.y + 172 + i * 58, lab = k === 'yrs' ? 'YEARS' : Lb ? Lb[k] : k === 'pay' ? (hc ? 'CREDITS / SEASON' : 'SALARY / YEAR') : (hc ? 'SIGNING BONUS (YOURS)' : 'SIGNING BONUS (CREDITS)'), fixed = NG.lim[k][0] === NG.lim[k][1];
    ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; ctx.font = 'bold 17px monospace'; ctx.fillText(lab, lx, y);
    ctx.textAlign = 'right'; ctx.fillStyle = RES.line; ctx.font = 'bold 25px monospace'; ctx.fillText(ngFmt(k, NG.ask[k]), lx + 540, y);
    ctx.textAlign = 'center'; ctx.fillStyle = NG.me[k] === NG.ask[k] ? RES.line : RES.gold; ctx.font = 'bold 27px monospace'; ctx.fillText(ngFmt(k, NG.me[k]), P.x + 903, y);
    menuBtn(NG_STEP[i].m, '-', fixed ? CARD_GRAY : RES.bright, 28, null, !fixed); menuBtn(NG_STEP[i].p, '+', fixed ? CARD_GRAY : RES.bright, 28, null, !fixed);
  });
  ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; ctx.font = 'bold 17px monospace';
  ctx.fillText(Lb ? Lb.chips : hc ? `PERKS: ASK FOR UP TO ${NG.chipMax} (EACH COSTS YOU SOME GOODWILL)` : 'INCENTIVES: HE LIKES THEM, YOU PAY ONLY IF THEY ARE HIT', lx, P.y + 328, P.w - 60);
  NG.chips.forEach((id, i) => { const on = NG.on.includes(id), c = CD[id]; menuBtn(NG_CHIPS[i], hc || NG.chipDef ? c.name : `${c.name} ${c.pl}¤`, on ? SEL : RES.bright, 17); });
  { const hov = hoverPt ? NG.chips.findIndex((id, i) => inBtn(hoverPt, NG_CHIPS[i])) : -1, mods = (NG.mods || []).filter(Boolean);
    ctx.fillStyle = RES.dim; ctx.font = '17px monospace'; ctx.textAlign = 'left';
    ctx.fillText(hov >= 0 && (hc || NG.chipDef) ? CD[NG.chips[hov]].text.toUpperCase() : mods.slice(0, 3).join('   '), lx, P.y + 410, P.w - 60);
    if (mods.length > 3 && hov < 0) ctx.fillText(mods.slice(3).join('   '), lx, P.y + 432, P.w - 60); }
  // the interest meter
  const mx = lx, my = P.y + 450, mw = 860, mh = 34, zones = [[0, N.cold, 'COLD', '#9db8d8'], [N.cold, N.signs, 'WARM', '#f2c94c'], [N.signs, 1, 'SIGNS', '#6cc070']];
  for (const [a, b, lab, col] of zones) {
    ctx.fillStyle = col; ctx.fillRect(mx + mw * a, my, mw * (b - a), mh);
    ctx.fillStyle = '#22305a'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center'; ctx.fillText(lab, mx + mw * (a + b) / 2, my + mh / 2 + 1);
  }
  ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(mx, my, mw, mh);
  { const x = mx + mw * v; ctx.fillStyle = RES.line; ctx.beginPath(); ctx.moveTo(x, my + mh + 2); ctx.lineTo(x - 10, my + mh + 16); ctx.lineTo(x + 10, my + mh + 16); ctx.closePath(); ctx.fill(); ctx.fillRect(x - 1.5, my - 4, 3, mh + 8); }
  ctx.textAlign = 'left'; ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace'; ctx.fillText('TRIES', mx + mw + 24, my + mh / 2 + 1);
  for (let i = 0; i < N.tries; i++) { ctx.beginPath(); ctx.arc(mx + mw + 110 + i * 30, my + mh / 2, 10, 0, Math.PI * 2); ctx.fillStyle = i < NG.tries ? RES.gold : RES.shade; ctx.fill(); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.stroke(); }
  const err = NG.check ? NG.check(NG.me, NG.on) : null;
  ctx.textAlign = 'center'; ctx.font = 'bold 19px monospace'; ctx.fillStyle = err ? '#c81b1b' : RES.line; ctx.fillText(err || NG.msg || (v >= N.signs ? 'THIS OFFER GETS SIGNED' : 'EACH COUNTER COSTS A TRY'), P.x + P.w / 2, P.y + 518, P.w - 60);
  ctx.fillStyle = RES.shade; ctx.fillRect(P.x + 16, P.y + P.h - 80, P.w - 32, 2);   // the bottom strip
  menuBtn(NG_Q, '?', RES.bright, 30);   // (the deal's tour: TOUR_STEPS.negotiate)
  menuBtn(NG_B.walk, 'NOT NOW', RES.bright, 26); menuBtn(NG_B.meet, hc || NG.dir < 0 ? 'TAKE OFFER' : 'MEET ASK', RES.bright, 26); menuBtn(NG_B.send, 'SEND COUNTER', err ? CARD_GRAY : '#6cc070', 26, null, !err);
}
const NG_Q = { x: NG_P.x + NG_P.w - 62, y: NG_P.y + 6, w: 48, h: 48 };   // NEGOTIATE popup: the ? (top right of the panel, under the coin box)
function ngClick(pt) {
  if (inBtn(pt, NG_Q)) { tourStart('negotiate', true); return; }
  if (inBtn(pt, NG_B.walk)) { NG = null; return; }
  if (inBtn(pt, NG_B.meet)) { NG.me = { ...NG.ask }; if (ngInterest() < CONTRACT.neg.signs) NG.on = []; ngDone(); return; }   // (his terms as they stand; perks that he won't give are dropped)
  if (inBtn(pt, NG_B.send)) { ngSend(); return; }
  NG_ROWS.forEach((k, i) => {
    const [lo, hi] = NG.lim[k], st = NG.step[k], d = inBtn(pt, NG_STEP[i].m) ? -1 : inBtn(pt, NG_STEP[i].p) ? 1 : 0;
    if (d) { NG.me[k] = Math.max(lo, Math.min(hi, k === 'pay' && NG.unit !== 'C' ? r1(NG.me[k] + d * st) : NG.me[k] + d * st)); NG.msg = ''; }
  });
  const ci = NG.chips.findIndex((id, i) => inBtn(pt, NG_CHIPS[i]));
  if (ci >= 0) { const id = NG.chips[ci]; if (NG.on.includes(id)) NG.on = NG.on.filter(x => x !== id); else if (NG.on.length < NG.chipMax) NG.on.push(id); else NG.msg = `UP TO ${NG.chipMax}`; }
}
// ---- the filing drawer (the front office's main page) and its three tabs
function conStamp(x, y, text, col = FOLDER.stamp, rot = -0.06, size = 14) {   // an inked rubber stamp
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `bold ${size}px monospace`;
  const w = ctx.measureText(text).width + 16, h = size + 12;
  ctx.globalAlpha = 0.85; ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 1); ctx.restore();
}
const CON_EXT = new WeakMap();   // (one rect per card: the EXTEND sticker)
const conExtBtn = b => { let t = CON_EXT.get(b); if (!t) CON_EXT.set(b, t = {}); t.x = b.x + 196; t.y = b.y + 114; t.w = 140; t.h = 34; return t; };
function conSticker(r, text) {
  ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(0.05 + 0.02 * Math.sin(performance.now() / 400));
  ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.fillRect(-r.w / 2 + 3, -r.h / 2 + 4, r.w, r.h);
  ctx.fillStyle = FOLDER.sticker; ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.strokeRect(-r.w / 2, -r.h / 2, r.w, r.h);
  ctx.fillStyle = '#5a3a00'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 1); ctx.restore();
}
function drawFoDrawer(peek) {   // the inside of an open filing drawer; peek = the coloured tabs of the folders behind, along its bottom
  const D = FO_DRAWER;
  ctx.save();
  ctx.fillStyle = FOLDER.inside; ctx.fillRect(D.x, D.y, D.w, D.h);
  ctx.fillStyle = FOLDER.wall; ctx.fillRect(D.x, D.y, 12, D.h); ctx.fillRect(D.x + D.w - 12, D.y, 12, D.h); ctx.fillRect(D.x, D.y, D.w, 8);
  ctx.strokeStyle = FOLDER.metal; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(D.x + 12, D.y + 5); ctx.lineTo(D.x + D.w - 12, D.y + 5); ctx.stroke();   // (the hanging rail)
  if (peek) [['#22305a', 96], ['#2a62b0', 276], ['#b82a30', 486], ['#3f8a5a', 666], ['#b07a10', 876], ['#2a62b0', 1056]].forEach(([c, x]) => {
    ctx.fillStyle = FOLDER.tab; ctx.fillRect(x - 30, D.y + D.h - 14, 170, 14); ctx.fillStyle = c; ctx.fillRect(x, D.y + D.h - 24, 96, 14); ctx.strokeStyle = 'rgba(40,25,5,0.4)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, D.y + D.h - 24, 96, 14);
  });
  ctx.fillStyle = FOLDER.metal; ctx.fillRect(D.x - 10, D.y + D.h, D.w + 20, 14);   // the drawer's front edge
  ctx.strokeStyle = '#555a64'; ctx.lineWidth = 2.5; ctx.strokeRect(D.x - 10, D.y + D.h, D.w + 20, 14); ctx.strokeRect(D.x, D.y, D.w, D.h);
  ctx.restore();
}
function drawFoTabs() {   // hanging-folder tabs on the drawer's top edge (MANAGE CONTRACTS only) + the ? tour
  if (!contractsOn() || !unlOn('deals')) { FOT.tab = 'staff'; return; }   // (the drawer's tabs open with CONTRACTS)
  FO_TABS.forEach(([id, label], i) => {
    const b = FO_TAB_BTNS[i], on = FOT.tab === id, hov = !NG && !offPop && hoverPt && inBtn(hoverPt, b), y = b.y + (on ? 0 : 4);
    ctx.beginPath(); ctx.moveTo(b.x + 10, y); ctx.lineTo(b.x + b.w - 10, y); ctx.lineTo(b.x + b.w, b.y + b.h + 2); ctx.lineTo(b.x, b.y + b.h + 2); ctx.closePath();
    ctx.fillStyle = on ? FOLDER.manila : hov ? '#e4cb88' : FOLDER.tab; ctx.fill(); ctx.strokeStyle = RES.line; ctx.lineWidth = on ? 2.5 : 1.5; ctx.stroke();
    ctx.fillStyle = '#3b3320'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(label, b.x + b.w / 2, y + (b.h + 2 - (y - b.y)) / 2 + 1, b.w - 14, b.h, on ? 16 : 15, 1);
    if (TOUCH) UI_BTNS.push(b);   // (a finger target: padded with the other buttons)
  });
  if (TOUCH) Object.assign(FO_TOUR_BTN, { x: 716, y: 77, w: UI_TEXT.tip, h: UI_TEXT.tip });   // (clear of the title above)
  menuBtn(FO_TOUR_BTN, '?', RES.bright, 20);
}
function foDivider(b) { ctx.fillStyle = RES.bright; ctx.fillRect(b.x + 18, b.y - 9, 86, 16); ctx.strokeStyle = 'rgba(120,100,70,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(b.x + 18, b.y - 9, 86, 16); }   // an index card's tab, standing at the drawer's front
function foSheet(x, y, w, h, title) {   // a ruled sheet lying in the drawer
  ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.fillRect(x + 4, y + 5, w, h);
  ctx.fillStyle = RES.bright; ctx.fillRect(x, y, w, h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = FOLDER.rule; for (let ry = y + 62; ry < y + h - 8; ry += 24) ctx.fillRect(x + 10, ry, w - 20, 1.5);
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; uiText(title, x + 16, y + 21, w - 32, 32, 18, 1); ctx.fillRect(x + 10, y + 38, w - 20, 2);
}
const HC_BTNS = { offers: { x: 70, y: 532, w: 300, h: 52 }, reneg: { x: 390, y: 532, w: 300, h: 52 }, ext: { x: 710, y: 532, w: 340, h: 52 } };
const hcRenegOk = d => !!d.last && d.renegYr !== LEAGUE.year && (d.last.w >= CONTRACT.hc.renegWin || d.last.po);
function drawHcTab() {
  const me = season.team, d = hcDeal(), C = CONTRACT.hc, I = CONTRACT.inc, O = CONTRACT.owner, T = seasonTable()[me] || { w: 0, l: 0, t: 0 }, ten = tenureOf();
  foSheet(60, 132, 560, 384, 'CURRENT DEAL');
  ctx.font = 'bold 16px monospace'; ctx.fillStyle = RES.line;
  [[`YEARS LEFT`, yrWord(d.yrs)], ['PAY (AT THE SEASON\'S END)', `${d.pay} ¤ / SEASON`], ['BUYOUT IF FIRED', `${Math.round(d.buyout * d.pay * d.yrs)} ¤`]].forEach(([a, b], i) => {
    ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText(a, 76, 190 + i * 24, 340, 24, 16, 1); ctx.textAlign = 'right'; ctx.fillStyle = RES.line; uiText(b, 604, 190 + i * 24, 200, 24, 16, 1); });
  ctx.textAlign = 'left'; ctx.fillStyle = RES.gold; uiText(`PERKS (UP TO ${C.perkMax})`, 76, 270, 500, 24, 16, 1);
  ctx.font = '14px monospace'; ctx.fillStyle = RES.line;
  if (d.perks.length) d.perks.forEach((k, i) => uiText(`${CONTRACT.perks[k].name}: ${CONTRACT.perks[k].text}`, 76, TOUCH ? 300 + i * 30 : 294 + i * 24, 530, 30, 14, 1, '#px monospace', 520)); else { ctx.fillStyle = RES.dim; uiText('NONE: ASK FOR SOME WHEN YOU NEGOTIATE', 76, 296, 530, 26, 14, 1, '#px monospace'); }
  ctx.fillStyle = RES.gold; uiText('THIS SEASON\'S INCENTIVES', 76, 366, 530, 24, 16, 1);
  d.inc.forEach((id, i) => {
    const x = 76 + (i % 2) * 270, yy = (TOUCH ? 398 : 394) + Math.floor(i / 2) * (TOUCH ? 40 : 28), hit = conHit(id, me);
    checkBox(x, yy, 18, hit, RES.line);
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; uiText(`${I[id].name}${id === 'goal' ? ` (${Math.max(0, (career.goalsDone || 0) - (d.g0 || 0))}/${I.goal.goals})` : ''}  +${I[id].hc} ¤`, x + 26, yy, 240, 38, 14, 2, '#px monospace', 236);
  });
  // the owner
  foSheet(640, 132, 580, 180, 'THE OWNER');
  const mood = ['FURIOUS', 'YOU ARE ON THE HOT SEAT', 'UNEASY', 'CONTENT', 'PLEASED', 'DELIGHTED'][Math.max(0, Math.min(5, d.patience))], need = conTarget();
  ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText('PATIENCE', 656, 190, 118, 24, 16, 1);
  for (let i = 0; i < O.max; i++) { ctx.beginPath(); ctx.arc(780 + i * 30, 190, 10, 0, Math.PI * 2); ctx.fillStyle = i < d.patience ? (d.patience <= O.hot ? '#c81b1b' : '#3f8a5a') : RES.shade; ctx.fill(); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = RES.dim; uiText('MOOD', 656, 232, 118, 24, 16, 1); ctx.fillStyle = d.patience <= O.hot ? '#c81b1b' : RES.line; uiText(mood, 780, 232, 430, 24, 16, 1);
  ctx.fillStyle = RES.dim; uiText('TARGET', 656, 260, 118, 24, 16, 1); ctx.fillStyle = RES.line; uiText(`WIN ${need} GAMES (${T.w} SO FAR)`, 780, 260, 430, 24, 16, 1);
  ctx.fillStyle = RES.dim; uiText('MAKE IT: A PIP BACK. MISS IT: ONE GONE. NONE LEFT: FIRED, WITH THE BUYOUT.', 656, TOUCH ? 290 : 290, 550, 40, 13, 2, '#px monospace', 550);
  // leverage
  foSheet(640, 326, 580, 190, 'YOUR LEVERAGE');
  [['WIN % THIS SEASON', `${Math.round(conWin() * 100)}%`], ['PLAYOFF RUNS HERE', `${ten.po}`], ['JOB OFFERS LAST OFFSEASON', `${d.offers || 0}`]].forEach(([a, b], i) => {
    ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText(a, 656, 384 + i * 24, 420, 24, 16, 1); ctx.textAlign = 'right'; ctx.fillStyle = RES.line; uiText(b, 1204, 384 + i * 24, 120, 24, 16, 1); });
  ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText('COACH RATING', 656, 456, 400, 24, 16, 1); starsRow(1204 - 4 * 22 - 10, 456, hcStars(me), 10);
  ctx.fillStyle = RES.gold; uiText(`THE OWNER WOULD PAY ABOUT ${hcFair(me)} ¤ A SEASON`, 656, 492, 550, 26, 16, 1, undefined, 550);
  // buttons
  const lock = conLocked(d), rn = hcRenegOk(d) && !lock, ex = d.yrs <= C.extLeft && !lock;
  { const ok = jobsOn(); menuBtn(HC_BTNS.offers, 'JOB MARKET', ok ? RES.bright : CARD_GRAY, 20, null, ok); }
  menuBtn(HC_BTNS.reneg, 'RENEGOTIATE', rn ? RES.bright : CARD_GRAY, 20, null, rn);
  menuBtn(HC_BTNS.ext, 'ASK FOR EXTENSION', ex ? '#6cc070' : CARD_GRAY, 20, null, ex);
  ctx.fillStyle = '#f4efe0'; ctx.textAlign = 'center';
  if (!rn) uiText(lock ? 'TALKS ARE OFF UNTIL NEXT WEEK' : d.renegYr === LEAGUE.year ? 'ALREADY DONE THIS YEAR' : `LOCKED: NEEDS A ${Math.round(C.renegWin * 100)}% SEASON OR A PLAYOFF RUN`, HC_BTNS.reneg.x + 150, 600, 316, 30, 12, 2, undefined, 296);
  if (!ex) uiText(lock ? 'TALKS ARE OFF UNTIL NEXT WEEK' : `OPENS WITH ${yrWord(C.extLeft)} OR LESS LEFT`, HC_BTNS.ext.x + 170, 600, 330, 30, 12, 2, undefined, 330);
}
function hcNegotiate(ext) {
  const d = hcDeal(), C = CONTRACT.hc, fair = hcFair(), ten = tenureOf();
  ngOpen({ kind: 'hc', who: d, name: 'YOUR CONTRACT', dir: -1, unit: 'C', ask: { yrs: ext ? 2 : d.yrs, pay: ext ? fair : Math.max(d.pay, fair), bonus: 0 }, yrs: ext ? [1, C.yrs[1]] : [d.yrs, d.yrs],
    chips: Object.keys(CONTRACT.perks), chipMax: C.perkMax, chipK: -C.perkCost, on: d.perks, mod: 0,
    sub: `${ext ? 'EXTENSION: YEARS ADDED TO THE' : 'NEW PAY FOR THE'} ${yrWord(d.yrs)} YOU HAVE LEFT AT ${d.pay} ¤ A SEASON`,
    mods: [`WIN % ${Math.round(conWin() * 100)}`, `PLAYOFF RUNS ${ten.po}`, `JOB OFFERS ${d.offers || 0}`, `COACH RATING ${hcStars(season.team)}`],
    sign: (m, chips) => {
      d.pay = m.pay; if (ext) d.yrs += m.yrs; else d.renegYr = LEAGUE.year; d.perks = chips.slice(); d.bonus = m.bonus;
      if (m.bonus) { LEAGUE.coins += m.bonus; payToFly += m.bonus; payFrom = [W / 2, H / 2]; }
      conNote(`You signed ${ext ? 'an extension' : 'a new deal'}: ${m.pay} credits a season, ${yrWord(d.yrs).toLowerCase()} left${chips.length ? ', with ' + chips.map(k => CONTRACT.perks[k].name.toLowerCase()).join(' and ') : ''}.`);
      conSay(`SIGNED: ${m.pay} ¤ A SEASON, ${yrWord(d.yrs)}`);
    } });
}
// PLAYER DEALS
const PD = { x: 60, y: 128, w: 700, rowY: 190, get rowH() { return TOUCH ? 62 : 40; }, listH: 280, thumbW: 10, cap: { y: 474, h: 124 } };   // listH = the scrolled list's height (wheel, or drag on the bar at its right); cap = the salary cap sheet under it
const PD_BTNS = { exp: { x: 60, y: 128, w: 130, h: 30 }, all: { x: 198, y: 128, w: 90, h: 30 }, prev: { x: 60, y: 520, w: 60, h: 34 }, next: { x: 700, y: 520, w: 60, h: 34 },
  walk: { x: 780, y: 536, w: 150, h: 52 }, tag: { x: 938, y: 536, w: 130, h: 52 }, neg: { x: 1076, y: 536, w: 144, h: 52 } };
const pdRow = i => ({ x: PD.x, y: PD.rowY + i * PD.rowH - (FOT.pd.sc || 0), w: PD.w, h: PD.rowH - 4 });
const pdBox = () => ({ x: PD.x, y: PD.rowY, w: PD.w, h: PD.listH });
const pdTrack = () => ({ x: PD.x + PD.w + 4, y: PD.rowY, w: PD.thumbW, h: PD.listH });
const pdMax = () => Math.max(0, conPlList().length * PD.rowH - PD.listH);
function pdScroll(v) { FOT.pd.sc = Math.max(0, Math.min(pdMax(), v)); }
function pdTrackTo(y) { const T = pdTrack(); pdScroll((y - T.y) / T.h * (pdMax() + PD.listH) - PD.listH / 2); }   // (a click / drag on the bar centres the thumb there)
const pdWheel = dy => { if (!contractsOn() || FOT.tab !== 'pl' || NG || offPop || !hoverPt || !inBtn(hoverPt, { x: PD.x, y: PD.rowY, w: PD.w + 20, h: PD.listH })) return false; wheelBy('pd', FOT.pd.sc || 0, dy); return true; };
function conPlList() { const R = (ROSTER[season.team] || []).filter(p => p.salary != null), L = FOT.pd.filter === 'exp' ? R.filter(p => (p.years || 1) <= 1) : R.slice(); return L.sort((a, b) => b.stars - a.stars); }
function drawPlTab() {
  const me = season.team, S = FOT.pd, L = conPlList(), open = conPlOpen();
  pdScroll(S.sc || 0); if (S.sel && !L.includes(S.sel)) S.sel = null; if (!S.sel && L.length) S.sel = L[0];
  menuBtn(PD_BTNS.exp, 'EXPIRING', S.filter === 'exp' ? SEL : RES.bright, 15); menuBtn(PD_BTNS.all, 'ALL', S.filter === 'all' ? SEL : RES.bright, 15);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillStyle = '#f4efe0'; uiText(`CAP SPACE ${fmtM(capRoom(me))}   TAG: ${LEAGUE.tagYr === LEAGUE.year ? 'USED' : 'READY'}`, PD.x + PD.w, 143, 700, 26, 16, 1);
  ctx.fillStyle = '#f4efe0'; ctx.textAlign = 'left';
  [['PLAYER', 12, 180], ['POS', 222, 40], ['STARS', 262, 100], ['MOOD', 366, 68], ['AGENT', 436, 108], ['LEFT', 548, 70]].forEach(([t, x, w]) => uiText(t, PD.x + x, 176, w, 22, 12, 1)); ctx.textAlign = 'right'; uiText('ASK', PD.x + PD.w - 12, 176, 80, 22, 12, 1);
  ctx.save(); { const B = pdBox(); ctx.beginPath(); ctx.rect(B.x - 2, B.y - 2, B.w + 4, B.h + 4); ctx.clip(); }
  L.forEach((p, i) => {
    const b = pdRow(i); if (b.y + b.h < PD.rowY || b.y > PD.rowY + PD.listH) return;
    const a = conPlAsk(p), sel = S.sel === p, hov = !NG && !offPop && hoverPt && inBtn(hoverPt, b), cy = b.y + b.h / 2 + 1;
    ctx.fillStyle = sel ? '#fff3a0' : hov ? '#fff9d6' : RES.bright; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#22305a'; ctx.textAlign = 'left'; uiText(p.name, b.x + 12, cy, 204, b.h - 4, 16, 2, undefined, 204);
    uiText(p.group, b.x + 222, cy, 40, 30, 14, 1); starsRow(b.x + 270, cy - 1, p.stars, 8);
    const md = conMood(p); ctx.fillStyle = md === 'HAPPY' ? '#2f8f3a' : md === 'UNHAPPY' ? '#c81b1b' : '#22305a'; uiText(md, b.x + 366, cy, 68, 30, 14, 1, undefined, 66);
    const kn = conAgentKnown(p); ctx.fillStyle = kn ? '#22305a' : '#7a86a3'; uiText(kn ? a.type : 'UNSCOUTED', b.x + 436, cy, 108, 30, 14, 1, undefined, 106);
    ctx.fillStyle = (p.years || 1) <= 1 ? '#c81b1b' : '#22305a'; uiText(p.walk ? 'WALK' : `${p.years || 1}Y`, b.x + 548, cy, 60, 30, 14, 1);
    ctx.textAlign = 'right'; ctx.fillStyle = '#22305a'; uiText(`${fmtM(a.salary)}/${a.years}Y`, b.x + b.w - 12, cy, 96, 30, 14, 1);
  });
  ctx.restore();
  { const mx = pdMax(), T = pdTrack(); S.sc = wheelShow('pd', S.sc || 0, mx); if (mx > 0) { const th = Math.max(30, T.h * PD.listH / (mx + PD.listH)), ty = T.y + (T.h - th) * (S.sc || 0) / mx; ctx.fillStyle = 'rgba(244,239,224,0.25)'; ctx.fillRect(T.x, T.y, T.w, T.h); ctx.fillStyle = '#f4efe0'; ctx.fillRect(T.x, ty, T.w, th); } }
  // the salary cap, previewing the selected player's ask (his current deal off, the new one on)
  foSheet(PD.x, PD.cap.y, PD.w, PD.cap.h, 'SALARY CAP');
  { const q = S.sel, pv = q && open && (q.years || 1) <= 1 ? [{ group: q.group, ask: { salary: conPlAsk(q).salary } }] : []; drawCapBar(me, PD.x + 18, PD.cap.y + 58, PD.w - 36, pv.length ? [q] : [], false, pv); }
  if (!L.length) { ctx.fillStyle = '#f4efe0'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.fillText(S.filter === 'exp' ? 'NOBODY IS IN A CONTRACT YEAR' : 'NO CONTRACTS', PD.x + PD.w / 2, 320); }
  // the selected player: his ask, broken down
  foSheet(780, 128, 440, 396, S.sel ? S.sel.name.toUpperCase().slice(0, 30) : 'PICK A PLAYER');
  const p = S.sel;
  if (p) {
    const a = conPlAsk(p), kn = conAgentKnown(p), pc = v => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(Math.round(v * 100))}%`;
    ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText(`${p.group}   AGE ${p.age}   NOW ${fmtM(payOf(p))}, ${yrWord(p.years || 1)} LEFT`, 796, 180, 410, 28, 14, 1, undefined, 410);
    starsRow(796 + 8, 208, p.stars, 9);
    [['MARKET VALUE', fmtM(a.market)], [`MORALE (${conMood(p)})`, pc(a.mor)], ['CONTENDER DISCOUNT', pc(a.con)], ['AGE', pc(a.age)], [`AGENT (${kn ? a.type : 'UNSCOUTED'})`, kn ? pc(a.ag) : '?']].forEach(([l, v], i) => {
      ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; uiText(l, 796, 252 + i * 24, 250, 22, 15, 1); ctx.textAlign = 'right'; ctx.fillStyle = RES.line; uiText(v, 1204, 252 + i * 24, 150, 22, 15, 1); });
    ctx.fillStyle = RES.line; ctx.fillRect(796, 384, 408, 2);
    ctx.textAlign = 'left'; uiText('HIS ASK', 796, 404, 140, 30, 19, 1); ctx.textAlign = 'right'; ctx.fillStyle = RES.gold; uiText(`${fmtM(a.salary)} x ${yrWord(a.years)}`, 1204, 404, 262, 30, 19, 1);
    ctx.textAlign = 'left'; ctx.fillStyle = RES.dim;
    const notes = [p.walk ? 'YOU ARE LETTING HIM WALK AT THE SEASON\'S END.' : '', p.tagged === LEAGUE.year ? 'FRANCHISE TAGGED THIS YEAR.' : '', (p.inc || []).length ? `INCENTIVES: ${p.inc.map(id => CONTRACT.inc[id].name).join(', ')}` : '', p.capCut && p.capCut.y === LEAGUE.year ? `BONUS: ${fmtM(p.capCut.m)} OFF THIS YEAR'S CAP HIT` : '', !kn ? 'A BETTER SCOUT WOULD KNOW HIS AGENT.' : '', !open ? 'PLAYER DEALS REOPEN WHEN THE SEASON STARTS.' : conLocked(p) ? 'HE WON\'T TALK UNTIL NEXT WEEK.' : ''].filter(Boolean);
    const nn = Math.min(4, notes.length); for (let i = 0; i < nn; i++) uiText(notes[i], 796, TOUCH ? 424 + (i + 0.5) * 90 / nn : 434 + i * 22, 410, TOUCH ? 90 / nn : 22, 13, TOUCH && nn < 3 ? 2 : 1, '#px monospace', 410);
    const exp = (p.years || 1) <= 1, can = open && !conLocked(p);
    menuBtn(PD_BTNS.walk, p.walk ? 'KEEP HIM' : 'LET HIM\nWALK', exp && open ? RES.bright : CARD_GRAY, 15, null, exp && open);
    menuBtn(PD_BTNS.tag, `TAG\n${CONTRACT.pl.tagCred} ¤`, exp && open && LEAGUE.tagYr !== LEAGUE.year ? RES.bright : CARD_GRAY, 15, null, exp && open && LEAGUE.tagYr !== LEAGUE.year);
    menuBtn(PD_BTNS.neg, 'NEGOTIATE', can ? '#6cc070' : CARD_GRAY, 17, null, can);
  }
}
function conFoClick(pt) {   // the drawer's own clicks (true = taken): tabs, the ? tour, EXTEND stickers, the MY CONTRACT and PLAYER DEALS pages
  if (!contractsOn() || !unlOn('deals')) return false;
  const ti = FO_TAB_BTNS.findIndex(b => inBtn(pt, b));
  if (ti >= 0) { FOT.tab = FO_TABS[ti][0]; return true; }
  if (inBtn(pt, FO_TOUR_BTN)) { tourStart('deals', true); return true; }
  if (FOT.tab === 'staff') {
    const i = STAFF_CARDS.findIndex(b => inBtn(pt, conExtBtn(b)));
    if (i === 0 && hcDeal().yrs <= CONTRACT.hc.extLeft) { FOT.tab = 'hc'; return true; }
    if (i >= 1 && conStaffExt(hireGet(i === 1 ? 'oc' : 'dc'))) { conStaffOpen(i === 1 ? 'oc' : 'dc'); return true; }
    const j = conSmall().findIndex(s => inBtn(pt, s.b)); if (j >= 0) { conStaffOpen(conSmall()[j].role); return true; }
    return false;
  }
  if (!inBtn(pt, { x: FO_DRAWER.x, y: FO_DRAWER.y, w: FO_DRAWER.w, h: FO_DRAWER.h + 14 })) return false;
  if (FOT.tab === 'hc') {
    const d = hcDeal(), lock = conLocked(d);
    if (inBtn(pt, HC_BTNS.offers)) jmOpen();
    else if (inBtn(pt, HC_BTNS.reneg) && hcRenegOk(d) && !lock) hcNegotiate(false);
    else if (inBtn(pt, HC_BTNS.ext) && d.yrs <= CONTRACT.hc.extLeft && !lock) hcNegotiate(true);
    return true;
  }
  const S = FOT.pd, L = conPlList(), p = S.sel, open = conPlOpen();
  if (inBtn(pt, PD_BTNS.exp)) { S.filter = 'exp'; S.sc = 0; S.sel = null; }
  else if (inBtn(pt, PD_BTNS.all)) { S.filter = 'all'; S.sc = 0; S.sel = null; }
  else if (pdMax() > 0 && inBtn(pt, pdTrack())) pdTrackTo(pt.y);
  else if (p && open && inBtn(pt, PD_BTNS.neg)) conPlNegotiate(p);
  else if (p && open && inBtn(pt, PD_BTNS.tag)) conTag(p);
  else if (p && open && (p.years || 1) <= 1 && inBtn(pt, PD_BTNS.walk)) { LEAGUE.conTouched = LEAGUE.year; if (p.walk) delete p.walk; else p.walk = LEAGUE.year; autosaveSoon(); }
  else if (inBtn(pt, pdBox())) { const i = L.findIndex((_, k) => inBtn(pt, pdRow(k))); if (i >= 0) S.sel = L[i]; }
  return true;
}
// the trainers and scouts have no card on your own front office: when one of them is on his last year, a small EXTEND sticker for him sits on the drawer's front
const CON_SMALL = [0, 1, 2, 3].map(i => ({ x: 150 + i * 250, y: 606, w: 236, h: 24 }));
function conSmall() { return contractsOn() ? conStaff().filter(x => x.role !== 'oc' && x.role !== 'dc' && conStaffExt(x.c)).slice(0, 4).map((x, i) => ({ ...x, b: CON_SMALL[i] })) : []; }
function drawConSmall() {
  if (!unlOn('deals')) return;
  for (const s of conSmall()) {
    ctx.fillStyle = FOLDER.sticker; ctx.fillRect(s.b.x, s.b.y, s.b.w, s.b.h); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.strokeRect(s.b.x, s.b.y, s.b.w, s.b.h);
    ctx.fillStyle = '#5a3a00'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`EXTEND ${HIRE_ROLE[s.role].short}: ${s.c.name}`.toUpperCase(), s.b.x + s.b.w / 2, s.b.y + s.b.h / 2 + 1, s.b.w - 10);
  }
}
function staffClick(pt) {
  if (NG) { ngClick(pt); return; }   // (the NEGOTIATE popup takes every click)
  if (staffView.team && (staffView.team === MATCH.you || !foOn() || !STAFF[staffView.team])) staffView.team = null;
  if (staffView.team) { foClick(pt); return; }
  if (staffView.sel == null && !redUI.on && ygOn() && inBtn(pt, YGOALS_BTN)) { ygShow(undefined, 0); return; }
  if (staffView.sel == null && foOn() && !redUI.on && inBtn(pt, FO_TITLE_BTN)) { teamPick = 'front'; pickConf = NFL[MATCH.you].conf.slice(0, 3); return; }   // (the title: look at any team's front office)
  const nameOn = staffView.sel >= 1 && inBtn(pt, STAFF_NAME_BTN); staffNameSet(nameOn); if (nameOn) return;
  if (staffView.sel == null && !redUI.on && conFoClick(pt)) return;   // (the drawer's tabs, EXTEND stickers, MY CONTRACT / PLAYER DEALS)
  if (redUI.on) { redClick(pt); return; }
  if (staffView.sel != null) { const t = [0, 1, 2].find(i => inBtn(pt, staffTabBtn(i))); if (t !== undefined) { staffView.sel = t; return; } }   // (the folder tabs)
  if (staffView.sel === 0 && season && !GAMEMODE.side && !career.retired && (!staffView.team || staffView.team === MATCH.you) && inBtn(pt, HC_FACE_BTN)) { coachOpen('staff', true); return; }
  if (staffView.sel === 0 && season && !GAMEMODE.side && !career.retired && inBtn(pt, RETIRE_BTN)) { offPopShow({ title: 'RETIRE?', lines: wrapLines('Your head coach retires and is inducted into the coaching Hall of Fame.', 50), btns: [{ label: 'CANCEL' }, { label: 'RETIRE', go: true, on: retireCoach }] }); return; }
  if (staffView.sel === 0 && MATCH.you && redStar() && career.redUsed !== LEAGUE.year && inBtn(pt, RED_BTN)) { redUI.on = true; redUI.page = 0; return; }
  if (staffView.sel == null && unlOn('fa') && inBtn(pt, FO_FA_BTN)) { offOpenFA(); return; }
  if (staffView.sel == null && unlOn('trade') && inBtn(pt, FO_TR_BTN)) { tradeOpen('staff'); return; }
  if (staffView.sel == null && season && !GAMEMODE.side && MATCH.you && inBtn(pt, FO_HIRE_BTN)) { HB.pg = 0; HB.hireBack = 'staff'; results.screen = 'hire'; return; }
  if (inBtn(pt, BACK_BTN)) { if (staffView.sel == null) results.screen = 'home'; else staffView.sel = null; return; }
  if (staffView.sel === 0 && season && !GAMEMODE.side && jobsOn() && inBtn(pt, MOVE_BTN)) { jmOpen(); return; }
  if (staffView.sel === 0 && season && !GAMEMODE.side && (!staffView.team || staffView.team === MATCH.you) && inBtn(pt, HC_MORE_BTN())) { hcMoreClick(); return; }
  if (staffView.sel === 0 && season && !GAMEMODE.side && inBtn(pt, HC_MAIN_BTN)) {   // your head coach's page: the main ability button cycles NONE -> each ability -> NONE
    hcMainCycle(); return;
  }
  if (staffView.sel != null && xpcCanBuy() && unlOn('shop') && inBtn(pt, XPC_COACH_BTN)) { const c = staffOf(MATCH.you)[staffView.sel]; if (c) xpcTrain(c, c.hc ? 'hc' : c.role[0] === 'O' ? 'oc' : 'dc'); return; }   // TRAIN: bank XP -> his coach XP
  if (staffView.sel >= 1 && season && !GAMEMODE.side && xpcOn() && unlOn('book') && (!staffView.team || staffView.team === MATCH.you) && inBtn(pt, BOOK_BTN)) { bookOpen(MATCH.you, staffView.sel === 1 ? 'oc' : 'dc', false); return; }
  if (staffView.sel >= 1 && season && !GAMEMODE.side && inBtn(pt, STAFF_HIRE_BTN)) { HB.role = staffView.sel === 1 ? 'oc' : 'dc'; HB.sel = null; HB.cand = null; HB.back = 'staff'; results.screen = 'board'; return; }
  if (staffView.sel >= 1) {   // a coordinator's page: upgrade his trait (3 stars) / equip a second one (5 stars)
    const c = (STAFF[MATCH.you] || {})[staffView.sel === 1 ? 'oc' : 'dc'];
    if (!unlOn('book')) {} else if (c && c.stars >= 5 && !c.trait2) { const L = traitChoices(c), i = L.findIndex((t, j) => inBtn(pt, traitPickBtn(j))); if (i >= 0) { c.trait2 = L[i]; upgradeSfx(); autosaveSoon(); return; } }
    else if (c && traitUpReady(c) && inBtn(pt, TRAIT_UP_BTN)) { c.tlvl = (c.tlvl || 1) + 1; upgradeSfx(); autosaveSoon(); return; }
  }
  if (staffView.sel == null && unlOn('scouts') && inBtn(pt, CAP_UP_BTN)) { if (xpcOn() && boardClass()) dboardOpen('staff'); return; }   // DRAFT BOARD
  if (staffView.sel == null) {
    const t = STAFF_CARDS.findIndex(b => inBtn(pt, staffTipBtn(b)));
    if (t >= 0) { staffTip(staffOf(MATCH.you)[t]); return; }
    const i = STAFF_CARDS.findIndex(b => inBtn(pt, b)); if (i >= 0) {
      staffView.sel = i;
      if (i === 0 && !SETTINGS.hcTipSeen && season && !GAMEMODE.side) { SETTINGS.hcTipSeen = true; saveSettings(); offPopShow({ title: 'HEAD COACH', demo: { k: 'hcTip' }, lines: ['Finish goals, earn stars, unlock perks.'], more: () => ['You are the head coach. Your stars grow from the weekly coaching goals you finish, and each star milestone unlocks a perk:', ...HC_ABIL.map(a => `${a.at} STARS - ${a.name}: ${a.desc}.`), 'MAIN ABILITY: pick one of six at the bottom (3 offense, 3 defense). It nudges the game in your favor, like fewer fumbles or more picks. Click it again to take it off. The green arrow on your card shows when you have no main ability equipped.', 'Coordinators: at 3 stars upgrade their trait, at 5 equip a second one.'].join(' ') }); }
    }
  }
}

// --- job market (v0.78): the classifieds back page of the Post. HELP WANTED = live offers (LEAGUE.jobs.offers), POSITION WANTED = your ad (PUT MY NAME OUT,
// DEMAND A MOVE = the cold-call phone book), a clicked ad tears out (WHY THEY'RE CALLING / WHAT YOU'D WALK INTO / THE DEAL), YESTERDAY'S PAPER = pulled / filled offers.
// Rules are 09's job market block (jobTake / jobWhyNot / jobColdPrice). State JM; the sheet is baked once (JM_SHEET); the tear-out reads uiNow() + menuMoving while it runs.
const JM_LOOK = { split: 640, fillY: 520, ty: [28, 48, 68, 74], fs: [15, 12], my: [40, 68, 96, 136, 164], mfs: [18, 14], sheet: { x: 130, y: 84, w: 1020, h: 624 }, ad: { x: 150, y: 196, w: 228, h: 108, gx: 12, gy: 12, cols: 2, max: 6 },
  me: { x: 660, y: 196, w: 470, h: 236 }, hist: { x: 150, y: 592, w: 188, h: 100, gap: 10, max: 5 }, card: { x: 240, y: 92, w: 800, h: 560 },
  tear: 0.32, ink: '#1f1f22', paper: '#f4f0e3', red: '#c0392b', gold: '#b07a10', book: { x: 170, y: 96, w: 940, h: 560, cols: 3, rh: 44 } };
const JM_BTN = { out: { x: 680, y: 446, w: 210, h: 56 }, demand: { x: 904, y: 446, w: 210, h: 56 }, now: { x: 270, y: 580, w: 230, h: 58 }, shake: { x: 525, y: 580, w: 230, h: 58 },
  pass: { x: 780, y: 580, w: 230, h: 58 }, clip: { x: 270, y: 190, w: 740, h: 64 }, bookX: { x: 990, y: 108, w: 100, h: 44 } };
// TOUCH: the page fills the screen (bigger ads, rows and print; directory in 4 columns of finger-tall rows). Laid over JM_LOOK / JM_BTN by jmLayout
const JM_TOUCH = { look: { split: 783, fillY: 9999, ty: [32, 66, 96, 100], fs: [18, 17], my: [52, 96, 130, 200, 244], mfs: [24, 18],
    sheet: { x: 124, y: 6, w: 1152, h: 710 }, ad: { x: 140, y: 122, w: 312, h: 132, gx: 10, gy: 10, cols: 2, max: 6 }, me: { x: 792, y: 122, w: 470, h: 302 },
    hist: { x: 140, y: 590, w: 216, h: 118, gap: 8, max: 5 }, book: { x: 14, y: 8, w: 1252, h: 704, cols: 4, rh: 74 } },
  btn: { out: { x: 792, y: 436, w: 230, h: 86 }, demand: { x: 1032, y: 436, w: 230, h: 86 }, now: { x: 270, y: 576, w: 230, h: 68 }, shake: { x: 525, y: 576, w: 230, h: 68 },
    pass: { x: 780, y: 576, w: 230, h: 68 }, bookX: { x: 1146, y: 14, w: 108, h: 66 } } };
function jmLayout() { if (!TOUCH) return; Object.assign(JM_LOOK, JM_TOUCH.look); for (const k in JM_TOUCH.btn) Object.assign(JM_BTN[k], JM_TOUCH.btn[k]); }
let JM = null, JM_SHEET = null;   // JM = { back, sel: team | null, cold, list, t0, prices }
const jmUnread = () => { const J = LEAGUE && LEAGUE.jobs; if (!J || !J.offers) return 0; let n = 0; for (const k in J.offers) if (J.offers[k].unread && J.offers[k].st !== 'shook') n++; return n; };
function jmOpen() {
  if (!season || GAMEMODE.side || !jobsOn()) return;
  const off = !!season.offseason;   // (the offseason's market: one visit, right after the Paper Bowl, on the same page)
  if (off && !(OFF && OFF.stage === 'jobs')) { btnSndAs('locked'); offPopShow({ title: 'JOB MARKET', lines: [OFF && OFF.stage ? 'Closed until the new season.' : 'Opens right after the Paper Bowl.'] }); return; }
  jmLayout(); JM = { back: results.screen, off, sel: null, cold: false, list: false, t0: 0, prices: null }; results.screen = 'jobs';
}
const jmMustPick = () => conFired() && !jobsS().shake;   // (fired: no staying)
function jmOffNext() {   // the offseason market's CONTINUE: a handshake takes you there, else you stay
  if (jmMustPick()) { btnSndAs('locked'); return; }
  const sh = jobsS().shake;
  if (sh) { LEAGUE.coins += sh.cr; payToFly += sh.cr; payFrom = [W / 2, H / 2]; jobMoveNow(sh.team); }
  JM = null; offJobsDone();
}
const jmAds = () => Object.keys(jobsS().offers).filter(k => NFL[k]).slice(0, JM_LOOK.ad.max);
const jmAdRect = i => { const A = JM_LOOK.ad; return { x: A.x + (i % A.cols) * (A.w + A.gx), y: A.y + Math.floor(i / A.cols) * (A.h + A.gy), w: A.w, h: A.h }; };
const jmHist = () => jobsS().hist.filter(o => o.cause !== 'closed' && o.cause !== 'expired').slice(0, JM_LOOK.hist.max);
const jmHistRect = i => { const H = JM_LOOK.hist; return { x: H.x + i * (H.w + H.gap), y: H.y, w: H.w, h: H.h }; };
const jmColdList = () => { const J = jobsS(); return Object.keys(ROSTER).filter(k => NFL[k] && k !== season.team && !J.offers[k]).sort(); };
const jmBookRect = (i, n) => { const B = JM_LOOK.book, cw = (B.w - 40) / B.cols, per = Math.ceil(n / B.cols); return { x: B.x + 20 + Math.floor(i / per) * cw, y: B.y + 76 + (i % per) * B.rh, w: cw - 10, h: B.rh - 6 }; };
function jmSelect(k, cold) { foFill(k); facOfTeam(k); JM.sel = k; JM.cold = !!cold; JM.t0 = uiNow(); const o = jobsS().offers[k]; if (o) o.unread = false; }
function jmSheetDraw() {   // the baked newspaper page (no live state)
  const L = JM_LOOK, S = L.sheet;
  ctx.fillStyle = 'rgba(40,25,5,0.18)'; ctx.fillRect(S.x + 7, S.y + 8, S.w, S.h);
  ctx.fillStyle = L.paper; ctx.fillRect(S.x, S.y, S.w, S.h);
  ctx.fillStyle = L.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `bold 30px ${HAND_FONT}`; ctx.fillText('THE PAPER PASSER POST', S.x + S.w / 2, S.y + 42);
  ctx.font = 'bold 13px monospace'; ctx.fillText('CLASSIFIEDS  ·  HEAD COACHES', S.x + S.w / 2, S.y + 64);
  ctx.fillRect(S.x + 16, S.y + 72, S.w - 32, 2.5); ctx.fillRect(S.x + 16, S.y + 77, S.w - 32, 1);
  ctx.font = `bold 20px ${HAND_FONT}`; ctx.textAlign = 'left'; ctx.fillText('HELP WANTED', L.ad.x, S.y + 102); ctx.fillText('POSITION WANTED', L.me.x, S.y + 102); ctx.fillText('YESTERDAY\'S PAPER', L.hist.x, L.hist.y - 12);   // (column heads)
  ctx.fillRect(L.split, S.y + 86, 1.2, L.hist.y - S.y - 110); ctx.fillRect(S.x + 16, L.hist.y - 36, S.w - 32, 1.5);
  ctx.fillStyle = 'rgba(30,30,30,0.1)'; for (let y = L.fillY; y < L.hist.y - 46; y += 7) ctx.fillRect(L.me.x, y, L.me.w, 1.4);   // (filler type under your ad)
}
function jmCal(x, y, n) {   // the tear-off calendar: one page per week left
  for (let i = Math.min(3, n) - 1; i >= 0; i--) { ctx.fillStyle = i ? '#e8e2d0' : '#fffdf6'; ctx.fillRect(x + i * 2, y + i * 2, 30, 32); ctx.strokeStyle = 'rgba(30,30,30,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + i * 2, y + i * 2, 30, 32); }
  ctx.fillStyle = JM_LOOK.red; ctx.fillRect(x, y, 30, 8);
  ctx.fillStyle = JM_LOOK.ink; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.fillText(String(n), x + 15, y + 27);
}
function jmTag(x, y, t, s = 13) { ctx.font = `bold ${s}px monospace`; const w = ctx.measureText(t).width + 14; ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, y, w, s + 7); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, s + 7); ctx.fillStyle = '#5a3a00'; ctx.textAlign = 'left'; ctx.fillText(t, x + 7, y + s + 2); }
function jmAdDraw(k, o, r) {
  const L = JM_LOOK, cool = o.st === 'cooling', shook = o.st === 'shook';
  ctx.save();
  try {
    if (cool) ctx.globalAlpha = 0.45;
    ctx.fillStyle = L.paper; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = L.ink; ctx.lineWidth = 1.5; ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
    drawLogo(k, r.x + 40, r.y + 48, 50);
    ctx.fillStyle = L.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; uiText('HEAD COACH', r.x + 72, r.y + L.ty[0], r.w - 116, 28, L.fs[0], 1, undefined, r.w - 116);
    uiText(teamFull(k), r.x + 72, r.y + L.ty[1], r.w - 80, 28, L.fs[1], 1, '#px monospace', r.w - 80); uiText(jobRecS(jobRec(k)), r.x + 72, r.y + L.ty[2], r.w - 80, 28, L.fs[1], 1, '#px monospace', r.w - 80);
    jmTag(r.x + 72, r.y + L.ty[3], `+${o.cr} ¤`, TOUCH ? 20 : 13);
    if (!shook) jmCal(r.x + r.w - 42, r.y + 10, Math.max(0, o.due - season.week + 1));
  } finally { ctx.restore(); }
  if (cool) { ctx.fillStyle = L.red; ctx.font = `bold 44px ${HAND_FONT}`; ctx.textAlign = 'center'; ctx.fillText('?', r.x + r.w - 30, r.y + r.h - 16); }
  else if (o.unread && !shook) { ctx.strokeStyle = 'rgba(200,40,30,0.85)'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.53, r.h * 0.56, -0.04, -2.2, -2.2 + Math.PI * 2.1); ctx.stroke(); }
  if (shook) bmStampText('SIGNED', r.x + r.w / 2, r.y + r.h / 2, L.red, 1.4, 0.9, -0.16);
  if (!JM.sel && !JM.list && !shook) UI_BTNS.push(r);
}
function jmMeDraw(J) {
  const L = JM_LOOK, r = L.me, T = jobMyT();
  ctx.fillStyle = L.paper; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = L.ink; ctx.lineWidth = 2; ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
  drawAvatar(career.face, r.x + 74, r.y + 104, 58, { shirt: L.ink });
  ctx.fillStyle = L.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; uiText(coachName().toUpperCase(), r.x + 150, r.y + L.my[0], r.w - 170, 36, L.mfs[0], 1, undefined, r.w - 170);
  uiText('HEAD COACH SEEKS A STAGE', r.x + 150, r.y + L.my[1], r.w - 164, 28, L.mfs[1], 1, '#px monospace', r.w - 164);
  starsRow(r.x + 160, r.y + L.my[2], hcStars(season.team), TOUCH ? 14 : 10);
  ctx.fillStyle = L.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  uiText(`THIS SEASON  ${jobRecS(T)}`, r.x + 150, r.y + L.my[3], r.w - 164, 28, L.mfs[1], 1, '#px monospace'); uiText(teamFull(season.team), r.x + 150, r.y + L.my[4], r.w - 164, 28, L.mfs[1], 1, '#px monospace', r.w - 164);
  if (J.out && !JM.off) { ctx.fillStyle = L.red; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 8, 8, 0, Math.PI * 2); ctx.fill(); ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText('YOUR NAME IS OUT', r.x + r.w / 2, r.y + r.h - 18); }
  if (JM.off && jmMustPick()) { ctx.fillStyle = L.red; ctx.textAlign = 'center'; uiText('You were fired. Pick a team to go on.', r.x + r.w / 2, r.y + r.h - 18, r.w - 24, 28, 16, 1); }
  const on = !J.shake;
  menuBtn(JM_BTN.out, J.out ? 'TAKE NAME BACK' : 'PUT MY NAME OUT', JM.off ? CARD_GRAY : J.out ? '#ffe08a' : RES.bright, 17, null, on && !JM.off);
  menuBtn(JM_BTN.demand, 'DEMAND A MOVE', RES.bright, 17, null, on);
  if (JM.off && !JM.sel) { const ok = !jmMustPick(); menuBtn(MENU_NEXT, 'CONTINUE ▸', ok ? IN_GAME_PAPER.go : CARD_GRAY, 24, null, ok); }
}
function jmHistDraw(o, r) {
  const L = JM_LOOK, filled = o.cause === 'filled';
  ctx.fillStyle = L.paper; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = 'rgba(30,30,30,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
  drawLogo(o.k, r.x + 26, r.y + 26, 30);
  ctx.fillStyle = L.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; uiText(teamFull(o.k), r.x + 46, r.y + 24, r.w - 52, 28, TOUCH ? 16 : 12, 1, undefined, r.w - 52);
  if (TOUCH) uiText(jobWhyLine(o.cause, o.cd), r.x + 8, r.y + r.h - 10, r.w - 14, 62, 13, 3, '#px monospace', r.w - 14);
  else { ctx.font = '11px monospace'; wrapLines(jobWhyLine(o.cause, o.cd), 24).slice(0, 3).forEach((t, i) => ctx.fillText(t, r.x + 8, r.y + 58 + i * 13, r.w - 14)); }
  bmStampText(filled ? 'POSITION FILLED' : 'WITHDRAWN', r.x + r.w / 2, r.y + (TOUCH ? 48 : 40), L.red, 0.8, 0.85, -0.12);
}
function drawJobs() {
  if (!JM || !season) { results.screen = 'home'; JM = null; return; }
  paperBg(); jmLayout();
  const L = JM_LOOK, S = L.sheet, key = DM_P.getTransform.call(ctx).a + '|' + darkOn() + TOUCH;
  if (!JM_SHEET || JM_SHEET.key !== key) JM_SHEET = { key, c: ctxBake(S.x - 10, S.y - 10, S.w + 30, S.h + 30, jmSheetDraw) };
  ctx.drawImage(JM_SHEET.c, S.x - 10, S.y - 10, S.w + 30, S.h + 30);
  const J = jobsS(), ads = jmAds(), hist = jmHist();
  ads.forEach((k, i) => jmAdDraw(k, J.offers[k], jmAdRect(i)));
  ctx.fillStyle = 'rgba(30,30,30,0.55)'; ctx.font = '15px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (!ads.length) { ctx.fillStyle = '#5a4a30'; uiText(Object.keys(J.open).length ? 'Openings out there. Nobody called yet.' : 'No openings around the league.', L.ad.x, L.ad.y + (TOUCH ? 60 : 30), 560, 90, 15, 2); }
  jmMeDraw(J);
  hist.forEach((o, i) => jmHistDraw(o, jmHistRect(i)));
  ctx.fillStyle = 'rgba(30,30,30,0.55)'; ctx.font = '15px monospace'; ctx.textAlign = 'left';
  if (!hist.length) { ctx.fillStyle = '#5a4a30'; uiText('No offers pulled yet.', L.hist.x, L.hist.y + 30, 440, 40, 15, 1); }
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  if (JM.list) jmBookDraw(J); else if (JM.sel) jmCardDraw(J);
}
function jmBookDraw(J) {   // DEMAND A MOVE: a phone book page of every team that did not call
  const L = JM_LOOK, B = L.book, ks = jmColdList();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H); uiModal();
  ctx.fillStyle = '#f7f1d8'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = L.ink; ctx.lineWidth = 2; ctx.strokeRect(B.x + 4, B.y + 4, B.w - 8, B.h - 8);
  ctx.fillStyle = L.ink; ctx.font = `bold 24px ${HAND_FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText('HEAD COACHES  ·  DIRECTORY', B.x + 24, B.y + 44);
  ctx.font = '13px monospace'; ctx.fillText('Pick a team. You pay to get in.', B.x + 24, B.y + 64);
  if (!JM.prices) { JM.prices = {}; for (const k of ks) JM.prices[k] = jobColdPrice(k); }
  ks.forEach((k, i) => {
    const r = jmBookRect(i, ks.length), ok = moveOk(k), p = JM.prices[k];
    const my = r.y + (TOUCH ? r.h / 2 : 16); ctx.fillStyle = L.ink; ctx.textAlign = 'left';
    if (TOUCH) { ctx.textBaseline = 'middle'; uiText(teamFull(k), r.x + 40, my, r.w - 122, r.h - 8, 13, 2, 'bold #px monospace', r.w - 122); ctx.textBaseline = 'alphabetic'; } else { ctx.font = 'bold 13px monospace'; ctx.fillText(teamFull(k), r.x + 34, r.y + 22, r.w - 100); }
    drawLogo(k, r.x + (TOUCH ? 18 : 14), my, TOUCH ? 34 : 24);
    if (ok) { if (TOUCH) jmTag(r.x + r.w - 76, my - 13, `${p} ¤`, 19); else jmTag(r.x + r.w - 62, r.y + 6, `${p} ¤`); UI_BTNS.push(r); }
    else { ctx.strokeStyle = L.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x + 4, my + 2); ctx.lineTo(r.x + r.w - 8, my - 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(30,30,30,0.18)'; ctx.fillRect(r.x, r.y + r.h + 2, r.w, 1);
  });
  menuBtn(JM_BTN.bookX, 'CLOSE', RES.bright, 18);
}
function jmCardDraw(J) {   // the clipped ad
  const L = JM_LOOK, C = L.card, k = JM.sel, o = JM.cold ? null : J.offers[k];
  if (!JM.cold && !o) { JM.sel = null; return; }
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H); uiModal();
  const ts = (uiNow() - JM.t0) / 1000, e = Math.min(1, ts / L.tear); if (ts < L.tear + 0.1) menuMoving = true;   // (a few frames past the end: the finished card gets painted)
  const S = STAFF[k] || {}, st = teamStars(k), F = (LEAGUE.facOf || {})[k] || {};
  ctx.save();
  try {
    const cx = C.x + C.w / 2, cy = C.y + C.h / 2, sc = 0.7 + 0.3 * e; ctx.translate(cx, cy); ctx.rotate((1 - e) * -0.1); ctx.scale(sc, sc); ctx.translate(-cx, -cy); ctx.globalAlpha *= Math.min(1, e * 1.5);
    ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.fillRect(C.x + 8, C.y + 10, C.w, C.h);
    ctx.fillStyle = L.paper; ctx.beginPath(); ctx.moveTo(C.x, C.y);   // (torn edges: a seeded zigzag)
    for (let x = C.x; x <= C.x + C.w; x += 20) ctx.lineTo(x, C.y + ((x / 20) % 2 ? 5 : 0)); for (let y = C.y; y <= C.y + C.h; y += 20) ctx.lineTo(C.x + C.w - ((y / 20) % 2 ? 5 : 0), y);
    for (let x = C.x + C.w; x >= C.x; x -= 20) ctx.lineTo(x, C.y + C.h - ((x / 20) % 2 ? 5 : 0)); ctx.closePath(); ctx.fill();
    drawLogo(k, C.x + 60, C.y + 54, 70);
    ctx.fillStyle = L.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; uiTitle(`${teamFull(k)}  ·  HEAD COACH`, C.x + 110, C.y + 52, 26, 'bold #px ' + HAND_FONT, { w: C.w - 130 });
    ctx.font = '14px monospace'; ctx.fillText(`${jobRecS(jobRec(k))} THIS SEASON`, C.x + 110, C.y + 76);
    // WHY THEY'RE CALLING
    const cl = JM_BTN.clip; ctx.fillStyle = '#ebe3c8'; ctx.fillRect(cl.x, cl.y, cl.w, cl.h); ctx.strokeStyle = 'rgba(30,30,30,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(cl.x, cl.y, cl.w, cl.h);
    ctx.fillStyle = '#9aa0a8'; ctx.fillRect(cl.x + 14, cl.y - 4, 3, 14); ctx.fillRect(cl.x + 14, cl.y - 4, 18, 3);   // (the staple)
    ctx.fillStyle = L.ink; ctx.font = 'bold 12px monospace'; ctx.fillText(JM.cold ? 'WHY YOU\'RE CALLING' : 'WHY THEY\'RE CALLING', cl.x + 40, cl.y + 20);
    uiText(JM.cold ? (jobsS().open[k] ? 'Their job is open. You want it.' : 'You want in. Their coach will be fired.') : jobWhyLine(o.why.k, o.why), cl.x + 40, cl.y + 46, cl.w - 60, 26, 15, 1, '#px monospace', cl.w - 60);
    // WHAT YOU'D WALK INTO
    const y1 = C.y + 186; ctx.font = 'bold 13px monospace'; ctx.fillText('WHAT YOU\'D WALK INTO', C.x + 30, y1);
    ctx.font = '13px monospace'; ctx.fillText('OFF', C.x + 30, y1 + 28); starsRow(C.x + 80, y1 + 23, st.off, 8); ctx.fillStyle = L.ink; ctx.font = '13px monospace'; ctx.textAlign = 'left'; ctx.fillText('DEF', C.x + 30, y1 + 52); starsRow(C.x + 80, y1 + 47, st.def, 8); ctx.textBaseline = 'alphabetic';
    drawCapBar(k, C.x + 30, y1 + 70, 420);
    Object.keys(PRAC_FAC).forEach((n, i) => { const x = C.x + 520 + (i % 3) * 84, y = y1 + 10 + Math.floor(i / 3) * 40, lv = F[n] ? F[n].lvl : 1;
      ctx.fillStyle = lv > 1 ? '#cfe6c8' : '#e3ddcb'; ctx.fillRect(x, y, 76, 32); ctx.fillStyle = L.ink; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(PRAC_FAC[n].name.split(' ')[0], x + 38, y + 13, 72); ctx.font = 'bold 13px monospace'; ctx.fillText(`LVL ${lv}`, x + 38, y + 28); });
    ctx.textAlign = 'center'; const crew = [['OC', S.oc], ['DC', S.dc], ['TR', S.tr && S.tr.off], ['TR', S.tr && S.tr.def], ['SC', S.sc && S.sc.off], ['SC', S.sc && S.sc.def]];
    crew.forEach(([lab, c], i) => { const x = C.x + 70 + i * 92, y = y1 + 152; if (c && c.face) drawAvatar(c.face, x, y, 28, { shirt: L.ink }); ctx.fillStyle = L.ink; ctx.font = 'bold 11px monospace'; ctx.fillText(lab, x, y + 44); });
    // THE DEAL
    const y2 = C.y + 410; ctx.textAlign = 'left'; ctx.font = 'bold 13px monospace'; ctx.fillText('THE DEAL', C.x + 30, y2);
    if (JM.cold) { const p = JM.prices ? JM.prices[k] : jobColdPrice(k); jmTag(C.x + 30, y2 + 14, `YOU PAY ${p} ¤`); } else jmTag(C.x + 30, y2 + 14, `+${o.cr} ¤ TO SIGN`);
    bmStampText('YOUR CONTRACT CARRIES OVER', C.x + 520, y2 + 26, '#2a62b0', 0.9, 0.85, -0.05);
  } finally { ctx.restore(); }
  if (e < 1) return;
  if (JM.off && !JM.cold) { menuBtn(JM_BTN.now, 'TAKE THE JOB', IN_GAME_PAPER.go, 18); menuBtn(JM_BTN.pass, 'PASS', RES.bright, 18); return; }
  const why = jobWhyNot(k, JM.cold ? 'cold' : 'now'), sh = JM.cold ? null : jobWhyNot(k, 'shake');
  if (JM.cold) { const p = JM.prices ? JM.prices[k] : jobColdPrice(k), hg = haggled(k);
    menuBtn(JM_BTN.now, `SIGN\n-${p} ¤`, why ? CARD_GRAY : IN_GAME_PAPER.go, 18, null, !why);
    menuBtn(JM_BTN.shake, hg ? 'HAGGLED' : 'HAGGLE', hg ? CARD_GRAY : RES.bright, 18, null, !hg); }
  else { menuBtn(JM_BTN.now, 'TAKE IT NOW', why ? CARD_GRAY : IN_GAME_PAPER.go, 18, null, !why); menuBtn(JM_BTN.shake, 'SHAKE ON\nNEXT YEAR', sh ? CARD_GRAY : RES.bright, 18, null, !sh); }
  menuBtn(JM_BTN.pass, 'PASS', RES.bright, 18);
  if (why) { ctx.fillStyle = '#f4efe0'; ctx.textAlign = 'center'; uiText(why, JM_BTN.now.x + JM_BTN.now.w / 2, JM_BTN.now.y + JM_BTN.now.h + 18, JM_BTN.now.w + 40, 22, 12, 1); }
}
function jmDo(k, how) {
  const r = jobTake(k, how);
  if (r !== 'ok') { btnSndAs('locked'); offPopShow({ title: 'NO DEAL', lines: [String(r)] }); return; }
  if (how === 'shake') { JM.sel = null; return; }
  const off = JM.off; JM = null; results.screen = 'home';
  if (off) offJobsDone();
}
function jobsClick(pt) {
  if (!JM) { results.screen = 'home'; return; }
  const J = jobsS();
  if (JM.list) {
    if (inBtn(pt, JM_BTN.bookX)) { JM.list = false; return; }
    const ks = jmColdList(), i = ks.findIndex((k, j) => inBtn(pt, jmBookRect(j, ks.length)));
    if (i >= 0 && moveOk(ks[i])) { JM.list = false; jmSelect(ks[i], true); }
    return;
  }
  if (JM.sel) {
    const k = JM.sel, o = J.offers[k];
    if (inBtn(pt, JM_BTN.pass)) {
      if (JM.cold || !o || o.st === 'shook' || (JM.off && jmMustPick())) { JM.sel = null; return; }   // (fired: an offer is only put back, never thrown away)
      offPopShow({ title: 'PASS?', lines: [`Turn down the ${teamFull(k)}?`, 'They won\'t call again this season.'], btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => { delete J.offers[k]; J.pass[k] = LEAGUE.year; JM.sel = null; autosaveSoon(); } }] });
      return;
    }
    if (inBtn(pt, JM_BTN.clip) && !JM.cold && postOn()) { JM = null; postOpen(); return; }   // (the clipping: the Post, where the story ran)
    if (JM.cold) {
      const p = JM.prices ? JM.prices[k] : jobColdPrice(k);
      if (inBtn(pt, JM_BTN.now) && !jobWhyNot(k, 'cold')) offPopShow({ title: 'DEMAND THE MOVE?', lines: [`Their coach gets fired. You take over now.`, `It costs you ${p} ¤.`], btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => jmDo(k, 'cold') }] });
      else if (inBtn(pt, JM_BTN.shake) && !haggled(k)) {   // haggle once (the old offseason rule)
        if (!career.haggle || career.haggle.yr !== LEAGUE.year) career.haggle = { yr: LEAGUE.year };
        const win = Math.random() < 0.25 + 0.5 * offerWant(k); career.haggle[k] = win ? 1 - OFFER_PAY.haggleWin : 1 + OFFER_PAY.haggleLose;
        if (JM.prices) JM.prices[k] = jobColdPrice(k);
        offPopShow({ title: win ? 'THEY AGREE' : 'THEY HARDEN', lines: [`New price: ${jobColdPrice(k)} ¤.`] });
      }
      return;
    }
    if (JM.off) { if (inBtn(pt, JM_BTN.now)) offPopShow({ title: 'ACCEPT?', lines: [`Take the ${teamFull(k)} job?`, 'You will leave your current team.', `They pay you ${o.cr} ¤.`], btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => jmDo(k, 'now') }] }); return; }
    if (inBtn(pt, JM_BTN.now) && !jobWhyNot(k, 'now')) offPopShow({ title: 'TAKE IT NOW?', lines: [`Coach the ${teamFull(k)} from this week.`, `They pay you ${o.cr} ¤.`], btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => jmDo(k, 'now') }] });
    else if (inBtn(pt, JM_BTN.shake) && !jobWhyNot(k, 'shake')) offPopShow({ title: 'SHAKE ON IT?', lines: ['Their job is yours next season.', 'Nobody else calls after this.'], btns: [{ label: 'CANCEL' }, { label: 'OK', go: true, on: () => jmDo(k, 'shake') }] });
    return;
  }
  if (JM.off && inBtn(pt, MENU_NEXT)) { jmOffNext(); return; }
  if (inBtn(pt, BACK_BTN)) { results.screen = JM.back || 'staff'; JM = null; return; }
  if (J.shake) return;
  if (!JM.off && inBtn(pt, JM_BTN.out)) { J.out = !J.out; autosaveSoon(); return; }
  if (inBtn(pt, JM_BTN.demand)) { JM.list = true; JM.prices = null; return; }
  const ads = jmAds(), i = ads.findIndex((k, j) => inBtn(pt, jmAdRect(j)));
  if (i >= 0 && J.offers[ads[i]].st !== 'shook') jmSelect(ads[i], false);
}
// the JOB MARKET button: a classified ad with a red pencil tally of unread offers (sprite state)
Object.assign(BTN_KIND, { jobad: Object.assign({}, BTN_KIND.classified, { state: () => { const n = jmUnread(); return n ? String(Math.min(9, n)) : ''; },
  body(b, m, paper, ss) {
    BTN_KIND.classified.body(b);
    const n = +ss || 0; if (!n) return;
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
    const x0 = b.x + b.w - 14 - Math.min(4, n) * 5, y0 = b.y + 6;
    for (let i = 0; i < Math.min(4, n); i++) { ctx.moveTo(x0 + i * 5, y0); ctx.lineTo(x0 + i * 5 + 1, y0 + 12); }
    if (n >= 5) { ctx.moveTo(x0 - 3, y0 + 10); ctx.lineTo(x0 + 18, y0 + 2); }
    ctx.stroke();
  } }) });
BTN_LABEL_MAT['JOB MARKET'] = BM('jobad');

// --- coaching goals and coach XP --------------------------------------------------------------------
// Each week the head coach sets a few goals for that week's game (3, +1 at 3.5 and 5 stars). A finished goal pays credits (its level, 1-5),
// XP to the head coach and both coordinators, and boosts every player's XP from that game (GOAL.boost..boostMax by head coach stars).
// Coaches level on XP, not attributes: the head coach in half stars, coordinators in whole stars. XP comes from goals and from each
// game: the result (head coach), how the offense played (OC) and how the defense played (DC), separately. State: career.goals, career.cxp.
const GOAL = { base: 3, xp: 25, boost: 1.2, boostMax: 1.5, weights: [3, 3, 2, 1.5, 1] };   // xp = coach XP per goal level; weights = how often levels 1-5 are picked
const COACH = { hcBase: 1000, hcPer: 500, coBase: 1500, coPer: 1500, win: 40, tie: 20, loss: 8, game: 30, playoff: 150, champ: 300, legend: 1.25, mentor: 1.1,
  hcGame: 0.35,   // the head coach's share of a game's XP (most of his XP is the season payout now)
  season: { base: 300, win: 18, pct: 120, pf: 0.1, pa: 0.1, min: 150 },   // the end-of-season payout: base + per win + x win % + per point scored - per point allowed (+ COACH.playoff / champ)
  cpu: { lo: 1.5, hi: 4.5, retireAt: 4, retire: 0.12, newLo: 1.5, newHi: 3 } };   // other teams' head coaches: seeded stars, and a 4+ star coach may leave each year (a new one comes in)   // XP a half star (HC) / star (coordinator) costs = base + per x current stars; game = XP for a great game on one side
const GOAL_DEFS = [   // per level 1-5: min = yards a play needs to count, n = how many (or the total, for cum)
  { id: 'catch', ev: 'catch', min: [10, 15, 20, 30, 30], n: [3, 4, 3, 2, 3], text: (m, n) => `MAKE ${n} CATCHES OF ${m}+ YARDS` },
  { id: 'rush', ev: 'rush', min: [5, 8, 10, 15, 20], n: [3, 3, 4, 3, 3], text: (m, n) => `RUSH ${n} TIMES FOR ${m}+ YARDS` },
  { id: 'air', ev: 'air', cum: 1, n: [80, 120, 180, 240, 320], text: (m, n) => `GET ${n} AIR YARDS ON CATCHES` },
  { id: 'td', ev: 'td', n: [1, 2, 3, 4, 5], text: (m, n) => `SCORE ${n} TOUCHDOWN${n > 1 ? 'S' : ''}` },
  { id: 'juke', ev: 'juke', n: [2, 3, 5, 7, 10], text: (m, n) => `PERFORM ${n} JUKE MOVES` },
  { id: 'spin', ev: 'spin', n: [1, 2, 3, 5, 7], text: (m, n) => `PERFORM ${n} SPIN MOVES` },
  { id: 'hurdle', ev: 'hurdle', n: [1, 2, 3, 4, 5], text: (m, n) => `HURDLE ${n} DEFENDER${n > 1 ? 'S' : ''}` },
  { id: 'truck', ev: 'truck', n: [1, 2, 3, 4, 6], text: (m, n) => `TRUCK ${n} DEFENDER${n > 1 ? 'S' : ''}` },
  { id: 'stiff', ev: 'stiff', n: [1, 2, 3, 5, 6], text: (m, n) => `STIFF ARM ${n} DEFENDER${n > 1 ? 'S' : ''}` },
  { id: 'xf', ev: 'xf', n: [1, 1, 1, 2, 2], text: (m, n) => `ACTIVATE A STAR FACTOR${n > 1 ? ` ${n} TIMES` : ''}` },
  // defense (only when you play their drives: SIM DEFENSE off). hold = checked when the game ends (their live rushing / passing yards, points)
  { id: 'dRush', side: 'def', hold: 'rush', n: [120, 100, 80, 60, 45], text: (m, n) => `HOLD THEM UNDER ${n} RUSH YARDS` },
  { id: 'dPass', side: 'def', hold: 'pass', n: [300, 250, 200, 160, 120], text: (m, n) => `HOLD THEM UNDER ${n} PASS YARDS` },
  { id: 'dPts', side: 'def', hold: 'pts', n: [28, 24, 17, 14, 10], text: (m, n) => `HOLD THEM UNDER ${n} POINTS` },
  { id: 'dInt', side: 'def', ev: 'dint', n: [1, 1, 2, 2, 3], text: (m, n) => `INTERCEPT ${n} PASS${n > 1 ? 'ES' : ''}` },
  { id: 'dTo', side: 'def', ev: 'dto', n: [1, 2, 2, 3, 4], text: (m, n) => `FORCE ${n} TURNOVER${n > 1 ? 'S' : ''}` },
  { id: 'dFum', side: 'def', ev: 'dfum', n: [1, 1, 1, 2, 2], text: (m, n) => `RECOVER ${n} FUMBLE${n > 1 ? 'S' : ''}` },
  { id: 'dTd', side: 'def', ev: 'dtd', rare: 1, n: [1, 1, 1, 1, 2], text: (m, n) => n > 1 ? `SCORE ${n} DEFENSIVE TOUCHDOWNS` : 'SCORE A DEFENSIVE TOUCHDOWN' },
  // special teams
  { id: 'fg', side: 'st', ev: 'fg', n: [1, 2, 2, 3, 4], text: (m, n) => `MAKE ${n} FIELD GOAL${n > 1 ? 'S' : ''}` },
  { id: 'fgLong', side: 'st', ev: 'fglong', min: [35, 40, 45, 50, 55], n: [1, 1, 1, 1, 1], text: (m, n) => `MAKE A ${m}+ YARD FIELD GOAL` },
  { id: 'stTd', side: 'st', ev: 'sttd', rare: 1, n: [1, 1, 1, 1, 1], text: () => 'SCORE A KICK / PUNT RETURN TOUCHDOWN' },
  { id: 'retYd', side: 'st', ev: 'retyd', cum: 1, n: [40, 60, 90, 120, 160], text: (m, n) => `GET ${n} KICK / PUNT RETURN YARDS` },
  // a CAREER receiver's own (side 'car': never in a franchise's pool; fired from 17's pcrTally, NO DROPS checked at the end of the game)
  { id: 'wrRec', side: 'car', ev: 'wrRec', cum: 1, n: [3, 4, 5, 6, 8], text: (m, n) => `MAKE ${n} CATCHES` },
  { id: 'wrNoDrop', side: 'car', hold: 'drop', n: [1, 1, 1, 1, 1], text: () => 'NO DROPS ALL GAME' },
  { id: 'wr3rd', side: 'car', ev: 'wr3rd', n: [1, 2, 2, 3, 3], text: (m, n) => `MAKE ${n} THIRD-DOWN CATCH${n > 1 ? 'ES' : ''}` },
  { id: 'rbCarry', side: 'car', ev: 'rbCarry', cum: 1, n: [8, 10, 12, 15, 18], text: (m, n) => `CARRY IT ${n} TIMES` },
  { id: 'rbNoFum', side: 'car', hold: 'rbFum', n: [1, 1, 1, 1, 1], text: () => 'NO FUMBLES ALL GAME' },
  { id: 'dbPick', side: 'car', ev: 'dbPick', n: [1, 1, 1, 2, 2], text: (m, n) => `PICK OFF ${n} PASS${n > 1 ? 'ES' : ''}` },   // (a CAREER defensive back's: fired from 17's pcrTally)
  { id: 'dbPbu', side: 'car', ev: 'dbPbu', cum: 1, n: [1, 2, 2, 3, 4], text: (m, n) => `BREAK UP ${n} PASS${n > 1 ? 'ES' : ''}` },
  { id: 'dbTkl', side: 'car', ev: 'dbTkl', cum: 1, n: [3, 4, 5, 6, 8], text: (m, n) => `MAKE ${n} TACKLES` },
];
const GOAL_SIDE_MAX = { def: 2, st: 1 };   // most defense / special teams goals in one week; rare goals make the pool only this often
const GOAL_RARE = 0.35;
const DEF_EVS = new Set(['dint', 'dto', 'dfum', 'dtd']);
const goalHoldVal = h => { if (h === 'pts') return game.pts.opp; const t = game.ty && game.ty.opp; return t ? Math.max(0, t[h]) : 0; };
// a goal's bar (0-1) and its numbers; a hold goal's bar is what's left of the allowance
function goalProg(q) {
  if (q.yr) return { prog: q.done ? 1 : Math.min(1, q.p / q.n), txt: `${Math.min(q.p, q.n)} / ${q.n}` };   // (a yearly goal)
  const d = GOAL_BY[q.id], need = d.n[q.lv - 1];
  if (d.hold) { const v = q.done ? q.p : goalHoldVal(d.hold); return { prog: q.done ? 1 : Math.max(0, 1 - v / need), txt: `${v} / ${need}` }; }
  return { prog: Math.min(1, q.p / need), txt: `${Math.min(q.p, need)} / ${need}` };
}
// the final whistle (openResults): the hold goals pass if every one of their drives was played live
function goalsGameEnd() {
  const g = career.goals;
  if (!g || GAMEMODE.side || tut || !season || simDefOn() || game.defSimmed) return;
  for (const q of g.list) {
    const d = GOAL_BY[q.id];
    if (q.done || !d.hold) continue;
    const v = goalHoldVal(d.hold);
    if (v < d.n[q.lv - 1]) { q.p = v; goalDone(q); }
  }
}
const GOAL_BY = Object.fromEntries(GOAL_DEFS.map(d => [d.id, d]));
const GOAL_POPUPS = { JUKED: 'juke', 'SPIN MOVE': 'spin', 'SPUN AWAY': 'spin', HURDLE: 'hurdle', TRUCKED: 'truck', TRUCK: 'truck', 'STIFF ARM': 'stiff' };
const HC_ABIL = [   // head coach abilities, unlocked at star milestones
  { at: 2, name: 'TASKMASTER', desc: '+1 ¤ from every goal' },
  { at: 3, name: 'MENTOR', desc: '+10% XP on every player' },
  { at: 5, name: 'LEGEND', desc: '+25% XP to all coaches' },
];
const hcAbil = name => hcStars(MATCH.you) >= HC_ABIL.find(a => a.name === name).at;
const goalLabel = q => { if (q.yr) return YGOAL_BY[q.id].text(q.n); const d = GOAL_BY[q.id]; return d.text(d.min ? d.min[q.lv - 1] : 0, d.n[q.lv - 1]); };
const goalCount = () => GOAL.base + (hcStars(MATCH.you) >= 3.5 ? 1 : 0) + (hcStars(MATCH.you) >= 5 ? 1 : 0);
function goalsEnsure() {   // this week's goals (made the first time they're needed)
  if (!season || GAMEMODE.side || tut || !LEAGUE) return null;
  if (pcrOn()) return pcrGoals();   // (CAREER: your own three, on pcr)
  const key = `${LEAGUE.year}:${season.week}`;
  try { ygEnsure(); } catch (e) {}   // (this season's yearly goals, made with the first weekly ones)
  if (career.goals && career.goals.key === key) return career.goals;
  const hasX = (ROSTER[MATCH.you] || []).some(p => p.tier === 'X' && !isOut(p));
  const pool = GOAL_DEFS.filter(d => d.side !== 'car' && (d.id !== 'xf' || hasX) && (d.side !== 'def' || !simDefOn()) && (!d.rare || Math.random() < GOAL_RARE)), list = [], per = {};
  while (list.length < goalCount() && pool.length) {
    const d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    if (d.side && (per[d.side] || 0) >= GOAL_SIDE_MAX[d.side]) continue;
    if (d.side) per[d.side] = (per[d.side] || 0) + 1;
    let r = Math.random() * GOAL.weights.reduce((a, b) => a + b, 0), lv = 1;
    while (lv < 5 && (r -= GOAL.weights[lv - 1]) >= 0) lv++;
    if (d.id === 'xf') lv = 2;   // (activating a star factor is always the level-2 goal: 1 time, 2 credits)
    list.push({ id: d.id, lv, p: 0, done: false });
  }
  return career.goals = { key, list, fresh: true };
}
function goalsReset() {   // the game was reset: this week's goals start over (credits for finished ones are taken back, so they can't be farmed)
  const g = career.goals;
  if (!g || GAMEMODE.side || tut || !season) return;
  for (const q of g.list) { if (q.done) { LEAGUE.coins = Math.max(0, LEAGUE.coins - (q.lv + (hcAbil('TASKMASTER') ? 1 : 0))); if (q.bx > 0) { career.xpBank = Math.max(0, xpBank() - q.bx); LEAGUE.xpNew = Math.max(0, (LEAGUE.xpNew || 0) - q.bx); } } q.p = 0; q.done = false; q.bx = 0; }   // (its bank XP back too)
}
// a finished goal's bank XP (XPC.goalXp per credit, your franchise only, under XPC.cap): straight into career.xpBank, shown by homeNews' xpNew flight; returns what went in
function goalXpBank(cr) {
  if (!xpcOn() || !(cr > 0)) return 0;
  const add = Math.max(0, Math.min(cr * XPC.goalXp, (XPC.cap || Infinity) - xpBank()));
  career.xpBank = xpBank() + add; LEAGUE.xpNew = (LEAGUE.xpNew || 0) + add;
  return add;
}
function goalEvent(ev, val = 1) {
  if (LG_SAND || noCount()) return;   // (a league tape being made; a practice drill / a scrimmage)
  const g = goalsEnsure();
  const simming = state === 'sim' || simGame || simFast || simMode === 'offense';
  const defEv = DEF_EVS.has(ev);
  if (!simming && !((ev !== 'xf' && !defEv && SIDE.ctl.off === 'cpu') || (defEv && SIDE.ctl.off !== 'cpu'))) achEvent(ev, val);   // (achievements: same live-play / side rules)
  if (!g || simming || (ev !== 'xf' && !defEv && SIDE.ctl.off === 'cpu') || (defEv && SIDE.ctl.off !== 'cpu')) return;   // (no progress in simmed play, a star factor lit in a sim included; one lit while you play defense live still counts; defense goals only on their live drives)
  for (const q of g.list) {
    const d = GOAL_BY[q.id];
    if (q.done || !d.ev || d.ev !== ev) continue;
    if (d.cum) q.p += val; else if (val >= (d.min ? d.min[q.lv - 1] : 0)) q.p++;
    if (q.p >= d.n[q.lv - 1]) goalDone(q);
  }
}
function goalPopup(p, text) {   // a move popup on the runner: a juke, spin, hurdle, truck or stiff arm
  const ev = GOAL_POPUPS[text];
  if (!ev || !p || (rec && rec.replaying)) return;
  const mine = p.team === 'off' || ((ev === 'truck' || ev === 'stiff') && runner && runner.team === 'off');   // (a truck / stiff arm pops over the defender)
  if (mine) goalEvent(ev);
}
function goalDone(q) {
  q.done = true;
  if (pcrOn()) { pcrGoalDone(q); return; }   // (CAREER: yours pay you)
  const cr = q.lv + (hcAbil('TASKMASTER') ? 1 : 0), xp = GOAL.xp * q.lv;
  LEAGUE.coins += cr; payToFly += cr;
  const bx = goalXpBank(cr);   // (+ bank XP, your franchise only: flies to the box on the next home screen like the credits)
  q.bx = bx;
  coachXP({ hc: xp, oc: xp, dc: xp });
  career.goalsDone = (career.goalsDone || 0) + 1;
  goalToast = { text: goalLabel(q), cr, xp: bx, t0: performance.now() };
  autosaveSoon();
}
function goalBoost() {   // x on every player's XP from a game in which a goal was finished
  const g = career.goals;
  if (!g || !g.list.some(q => q.done)) return 1 * (hcAbil('MENTOR') ? COACH.mentor : 1);
  const t = Math.max(0, Math.min(1, (hcStars(MATCH.you) - 0.5) / 4.5));
  return (GOAL.boost + (GOAL.boostMax - GOAL.boost) * t) * (hcAbil('MENTOR') ? COACH.mentor : 1);
}
// --- yearly goals (5 a season, your franchise only; team season totals: live + simmed games, regular season) ---
// (targets = about 10% over the league's per-game average, measured on a simmed year 1)
// per def: k = PST counter(s) summed over your roster's lines this season, wins / pts = from seasonTable; pg = target per game played; cr = credits (bank XP via goalXpBank)
const YGOAL = { n: 5, spread: 0.12, round: [[200, 50], [40, 5], [0, 1]] };   // spread = random +- share on each target; round = [above, to the nearest]
const YGOAL_DEFS = [
  { id: 'pyd', k: ['py'], pg: 210, cr: 8, text: n => `${n} passing yards` },
  { id: 'cyd', k: ['cy'], pg: 120, cr: 8, text: n => `${n} rushing yards` },
  { id: 'tyd', k: ['py', 'cy'], pg: 330, cr: 9, text: n => `${n} total yards` },
  { id: 'ptd', k: ['pt'], pg: 1.5, cr: 7, text: n => `${n} passing TDs` },
  { id: 'ctd', k: ['ct'], pg: 1.3, cr: 6, text: n => `${n} rushing TDs` },
  { id: 'rc', k: ['rc'], pg: 21, cr: 5, text: n => plural(n, 'catch', 'catches') },
  { id: 'pts', pts: true, pg: 22, cr: 7, text: n => `Score ${plural(n, 'point')}` },
  { id: 'win', wins: true, pg: 0.6, cr: 10, text: n => `Win ${plural(n, 'game')}` },
  { id: 'sk', k: ['sk'], pg: 2.3, cr: 6, def: true, text: n => plural(n, 'sack') },
  { id: 'ic', k: ['ic'], pg: 0.9, cr: 6, def: true, text: n => plural(n, 'interception') },
];
const YGOAL_BY = Object.fromEntries(YGOAL_DEFS.map(d => [d.id, d]));
const YGOALS_BTN = { x: 30, y: 4, w: 112, h: 80 };   // (front office: the top left corner, BACK's height; left of the title (x 260) and above the folder tabs (y 86))
const ygOn = () => !!(season && !GAMEMODE.side && !tut && LEAGUE && career && xpcOn() && unlOn('goalsY'));
function ygGames() { const me = season.team; return season.sched.filter(wk => wk.some(g => g.h === me || g.a === me)).length || 17; }
function ygEnsure() {
  if (!ygOn()) return null;
  const yr = LEAGUE.year, Y = career.ygoals;
  if (Y && Y.yr === yr) return Y;
  const pool = YGOAL_DEFS.slice(), list = [], gp = ygGames();
  while (list.length < YGOAL.n && pool.length) {
    const d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    let n = d.pg * gp * (1 + (Math.random() * 2 - 1) * YGOAL.spread);
    const r = YGOAL.round.find(x => n >= x[0]); n = Math.max(1, Math.round(n / r[1]) * r[1]);
    list.push({ yr: true, id: d.id, n, lv: d.cr, p: 0, done: false });
  }
  return career.ygoals = { yr, list, told: false };
}
function ygVal(d) {
  const me = season.team;
  if (d.wins || d.pts) { const T = seasonTable()[me] || {}; return d.wins ? T.w || 0 : T.pf || 0; }
  let v = 0;
  for (const p of ROSTER[me] || []) for (const g of pstGames(p.name)) if (g.yr === LEAGUE.year && g.wk !== 'PO' && (g.tm == null || g.tm === me)) for (const k of d.k) v += g[k] || 0;
  return v;
}
function ygUpdate() {   // progress from the stored totals; a goal past its target pays once (credits + bank XP)
  const Y = ygEnsure(); if (!Y) return null;
  for (const q of Y.list) {
    if (q.done) continue;
    q.p = ygVal(YGOAL_BY[q.id]);
    if (q.p >= q.n) { q.done = true; LEAGUE.coins += q.lv; payToFly += q.lv; q.bx = goalXpBank(q.lv); autosaveSoon(); }
  }
  return Y;
}
function ygShow(title = 'YEARLY GOALS', unc) {   // (unc 0 = just appears, no uncrumple: the YEARLY GOALS button)
  const Y = ygUpdate(); if (!Y) return;
  offPopShow({ title, unc, goals: Y, lines: [], note: 'Season totals, live and simmed. Finish one: ¤ and bank XP.' });
}
function ygSeasonEnd() {   // awards day, once a season (after the Paper Bowl, playoffs or not)
  const Y = ygOn() && career.ygoals && career.ygoals.yr === LEAGUE.year ? career.ygoals : null;
  if (!Y || Y.told) return;
  Y.told = true; ygUpdate();
  const n = Y.list.filter(q => q.done).length;
  ygShow(`YEARLY GOALS: ${n} / ${Y.list.length}`);
}
function goalsShow(title, hide = false, unc) {   // (unc 0 = just appears, no uncrumple: the GOALS button)
  const g = goalsEnsure();
  if (!g) return;
  const t = Math.max(0, Math.min(1, (hcStars(MATCH.you) - 0.5) / 4.5));
  offPopShow({ title, hide, unc, goals: g, lines: [], note: `Finish a goal: ¤, coach XP and x${(GOAL.boost + (GOAL.boostMax - GOAL.boost) * t).toFixed(2)} XP on your players.` });
}
// coach XP and levels
const coachNeed = (role, stars) => role === 'hc' ? COACH.hcBase + COACH.hcPer * stars : COACH.coBase + COACH.coPer * stars;
function coachXP(add) {
  const me = MATCH.you, S = STAFF[me];
  if (!season || GAMEMODE.side || tut || !S) return;
  const X = career.cxp || (career.cxp = { hc: 0, oc: 0, dc: 0 }), k = hcAbil('LEGEND') ? COACH.legend : 1, quiet = pcrOn(), news = quiet ? [] : LEAGUE.coachNews || (LEAGUE.coachNews = []);   // (a Career: the coaches climb on their own, nothing announced)
  let up = false;
  for (const r of ['hc', 'oc', 'dc']) {
    if (!add[r]) continue;
    X[r] = (X[r] || 0) + add[r] * k;
    if (r === 'hc') {
      let st = career.hcStars ?? 0.5;
      const top = career.hcCeil || 5;   // (6 once a winning tenure elsewhere raised the ceiling: the red star)
      while (st < top && X.hc >= coachNeed('hc', st)) { X.hc -= coachNeed('hc', st); st += 0.5; up = true; news.push(`Your head coach reached ${st} stars!${HC_ABIL.filter(a => a.at === st).map(a => ` New ability: ${a.name}.`).join('')}`); }
      career.hcStars = st; if (st >= top) X.hc = Math.min(X.hc, coachNeed('hc', top));
    } else {
      const c = S[r];
      while (c.stars < 5 && X[r] >= coachNeed(r, c.stars)) { X[r] -= coachNeed(r, c.stars); c.stars++; up = true; news.push(`${c.name} (${r.toUpperCase()}) reached ${c.stars} stars!${c.stars === 3 ? ' He can upgrade his trait.' : c.stars === 5 ? ' He can equip a second trait.' : ''}`); }
      if (c.stars >= 5) X[r] = Math.min(X[r], coachNeed(r, 5));
      if (quiet) { while (traitUpReady(c)) c.tlvl = (c.tlvl || 1) + 1; if (c.stars >= 5 && !c.trait2) c.trait2 = traitChoices(c)[0] || null; }   // (a Career: his trait levels up by itself)
    }
  }
  if (up) recalcTeamStars();
}
function coachGame(blue, red) {   // a game of yours is over: XP by result, and each side's own performance
  const tm = (STATS || []).filter(s => s), o = tm.filter(s => !s.def), d = tm.filter(s => s.def);
  const offP = Math.max(0, Math.min(1.6, blue / 24) - 0.15 * o.reduce((n, s) => n + (s.int || 0) + (s.fum || 0), 0));
  const defP = Math.max(0, Math.min(1.5, 1.5 - red / 20)) + Math.min(0.5, d.reduce((n, s) => n + 0.2 * (s.int || 0) + 0.1 * ((s.sack || 0) + (s.ff || 0)), 0));
  const res = blue > red ? COACH.win : blue === red ? COACH.tie : COACH.loss;
  coachXP({ hc: (res + COACH.game * (offP + defP) / 2) * COACH.hcGame, oc: COACH.game * offP, dc: COACH.game * defP });
}
function coachSeasonXP(k, po) {   // a season's head coach payout for team k (record, win %, points for / against, playoffs, title), from the season's own table; null = no games
  const T = seasonTable(), r = T[k]; if (!r) return null;
  const g = r.w + r.l + r.t; if (!g) return null;
  const S = COACH.season, xp = S.base + S.win * r.w + S.pct * (r.w + r.t / 2) / g + S.pf * r.pf - S.pa * r.pa + (po && po.seed && po.seed[k] ? COACH.playoff : 0) + (po && po.champ === k ? COACH.champ : 0);
  return { xp: Math.max(S.min, Math.round(xp)), rec: recStr(r) };
}
function cpuHc(k) {   // another team's head coach (STAFF[k].hc), stars seeded COACH.cpu.lo-hi in half stars by a hash of the team the first time (old saves too)
  const S = typeof STAFF !== 'undefined' && STAFF[k]; if (!S) return null;
  const h = S.hc || (S.hc = {}), C = COACH.cpu;
  if (h.stars == null) { h.stars = C.lo + Math.floor(bdHash(`hc:${k}:${h.name || ''}`) * ((C.hi - C.lo) * 2 + 1)) * 0.5; h.xp = 0; }
  return h;
}
function cpuHcSeason(me, po) {   // end of a season: every other head coach gets the same payout and climbs; a 4+ star coach may leave for a new one (seeded lower)
  const C = COACH.cpu;
  for (const k of Object.keys(NFL)) {
    if (k === me) continue;
    const h = cpuHc(k), p = h && coachSeasonXP(k, po); if (!p) continue;
    h.xp = (h.xp || 0) + p.xp;
    while (h.stars < 5 && h.xp >= coachNeed('hc', h.stars)) { h.xp -= coachNeed('hc', h.stars); h.stars += 0.5; }
    if (h.stars >= C.retireAt && bdHash(`hcgo:${k}:${LEAGUE.year}:${h.name || ''}`) < C.retire) {   // (moves on: a new coach, named by foFill when he is first looked at)
      STAFF[k].hc = { stars: C.newLo + Math.floor(bdHash(`hcnew:${k}:${LEAGUE.year}`) * ((C.newHi - C.newLo) * 2 + 1)) * 0.5, xp: 0 };
    }
  }
}
function coachBar(x, y, w, role, c) {   // XP toward the next star under a coach's card / page
  const st = role === 'hc' ? hcStars(MATCH.you) : c.stars, X = (career.cxp || {})[role] || 0, max = st >= 5, need = coachNeed(role, st);
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, w, 10);
  penHatch(x, y, w * (max ? 1 : Math.min(1, X / need)), 10, '#2a62b0', x * 3 + y);
  penOutline(x, y, w, 10, x * 3 + y, RES.line, 2); ctx.fillStyle = RES.line;
  return max ? 'MAX RANK' : `XP ${Math.floor(X)} / ${need}`;
}

// --- achievements ----------------------------------------------------------------------------------
// One sticker list for the whole account (ACH_KEY in 01, plain JSON: { v, got: { id: { t tier, y year, w week, tm team } }, n: { counter: number }, seen: [ids] }).
// Earned only in your franchise (achLive). Pays NOTHING (no credits, no XP): stickers only unlock coach gear and the secret celebrations.
// Single-game feats wait on game.achP during the game and are given at the final whistle (achFinal from pstFinish), so RESET GAME can't farm them.
// Season / stars feats at the season's end (achSeasonEnd from tenureTally), lifetime counters as they happen. No polling: every check is a hook.
let ACHV = null, ACH_TQ = [], ACH_T = null;   // ACHV = the account's list (read once); ACH_TQ = toasts waiting, ACH_T = the one showing
function achData() {
  if (ACHV) return ACHV;
  let o = null; try { o = JSON.parse(localStorage.getItem(ACH_KEY) || 'null'); } catch (e) {}
  if (!o || typeof o !== 'object') o = {};
  o.v = ACH.v; if (!o.got || typeof o.got !== 'object') o.got = {}; if (!o.n || typeof o.n !== 'object') o.n = {}; if (!Array.isArray(o.seen)) o.seen = [];
  return (ACHV = o);
}
const achHas = id => !!achData().got[id];
const achTier = id => { const g = achData().got[id]; return g ? g.t || 1 : 0; };
const achLive = () => xpcOn() && !noCount() && !LG_SAND && !pracLive() && !(typeof CO !== 'undefined' && CO);   // (franchise only: never a scrimmage, drill, tutorial, online, a league tape or the cold open)
const achMine = () => game.pts.you, achTheirs = () => game.pts.opp;
function achSave() { chore('achSave', () => { try { localStorage.setItem(ACH_KEY, JSON.stringify(achData())); } catch (e) {} }, { key: 'achSave' }); }   // (a chore: never a write inside a play)
function achGive(id, tier = 1, quiet) {
  const d = ACH_BY[id], A = achData(); if (!d) return false;
  tier = Math.max(1, Math.min(d.steps ? d.steps.length : 1, tier | 0 || 1));
  const g = A.got[id]; if (g && (g.t || 1) >= tier) return false;
  A.got[id] = { t: tier, y: (LEAGUE && LEAGUE.year) || 1, w: season ? season.week : 0, tm: season ? season.team : '' };
  if (d.cat === 'car') achPay(d, tier);
  const i = A.seen.indexOf(id); if (i >= 0) A.seen.splice(i, 1);   // (a new tier peels in again on the page)
  achSave(); if (!quiet) achToast(d, tier);
  return true;
}
function achPay(d, tier) {   // a CAREER sticker's credits to the Career that earned it, each step once per account (A.pay = { id: highest step paid })
  const A = achData(), P = A.pay || (A.pay = {}), t0 = P[d.id] || 0; if (tier <= t0 || typeof pcr === 'undefined' || !pcr) return;
  let n = 0; for (let t = t0 + 1; t <= tier; t++) n += achPayOf(d, t);
  P[d.id] = tier; pcr.coins = (pcr.coins || 0) + n;
}
function achCount(id, add = 1) { const A = achData(); A.n[id] = (A.n[id] || 0) + add; achSave(); return A.n[id]; }
function achSteps(id, v) {   // a counted sticker: the highest step v reaches
  const d = ACH_BY[id]; if (!d || !(v > 0)) return; const s = d.steps || [d.min || 1]; let t = 0;
  for (let i = 0; i < s.length; i++) if (v >= s[i]) t = i + 1;
  if (t) achGive(id, t);
}
function achPend(id) { if (!game || game.simAll || !achLive()) return; const P = game.achP || (game.achP = []); if (!P.includes(id)) P.push(id); }
function achEvent(ev, val) {   // goalEvent (with its side rules) + a few play spots: live plays of your franchise only
  if (!game || game.simAll || !achLive() || state === 'sim' || simGame || simFast || simMode === 'offense') return;
  const pl = typeof runPid !== 'undefined' ? runPid : 0; let M = game.achMv;
  if (!M || M.pl !== pl) M = game.achMv = { pl, j: 0, s: 0, t: 0, h: 0 };   // (moves on this play)
  if (ev === 'juke') M.j = 1; else if (ev === 'spin') M.s = 1; else if (ev === 'truck') M.t = 1; else if (ev === 'hurdle') M.h++;
  if (M.j && M.s && M.t) achPend('moveMix'); if (M.h >= 2) achPend('hurdle2');
  if (ev === 'xf') achPend('starLit'); else if (ev === 'sttd') achPend('retTd'); else if (ev === 'pick6') achPend('pick6');
  else if (ev === 'dsafe') achPend('safety'); else if (ev === 'dgls') achPend('goalLine'); else if (ev === 'blk') achPend('kickBlock');
  else if (ev === 'fg') game.achFg = [achMine(), achTheirs()];
  else if (ev === 'td' && game.quarter >= 4 && game.secs <= 0) game.achLT = achTheirs();   // (a touchdown on the game's last play: their score then)
}
function achPlayEnd() { if (!game || !(achLive() || (typeof pcr !== 'undefined' && pcr && pcrAchOK()))) return; const d = achTheirs() - achMine(); if (d > (game.achDef || 0)) game.achDef = d; if (game.quarter <= 2) game.achH = d; }   // (endPlay: biggest deficit, the deficit at the half)
function achLine(name, me) {   // his line of this game
  const L = PST[name] && PST[name].games; if (!L || !pstGame) return null;
  for (let i = L.length - 1; i >= Math.max(0, L.length - 3); i--) { const g = L[i]; if (g && g.id === pstGame.id && (g.tm == null || g.tm === me)) return g; }
  return null;
}
const achStarter = (st, name) => !!st && (st.has ? st.has(name) : Array.isArray(st) ? st.includes(name) : !!st[name]);
function achFinal() {   // pstFinish, after recFinal: the final whistle
  if (!game) return; const P = game.achP || []; game.achP = null;
  if (!achLive() || !pstGame || game.simAll) return;   // (SIM GAME: no game feats)
  const me = season.team; if (MATCH.you !== me && MATCH.opp !== me) return;
  const my = achMine(), th = achTheirs(), win = my > th, N = ACH.n, defLive = !simDefOn() && !game.defSimmed;
  for (const id of P) { const d = ACH_BY[id]; if (d && (!d.def || defLive)) achGive(id); }
  { const opp = MATCH.you === me ? MATCH.opp : MATCH.you; if (win && opp && opp !== me && (career.past || []).some(q => q && q.team === opp)) { achGive('beatOld'); if (MATCH.playoff) achGive('beatOldPo'); } }   // (a team you left)
  let ic = 0, pn = 0, to = 0, sk = 0, fr = 0, bq = 0, br = 0, r100 = 0;
  for (const s of ROSTER[me] || []) {
    const g = achLine(s.name, me); if (!g) continue;
    ic += g.ic || 0; pn += g.pn || 0; to += (g.pi || 0) + (g.fl || 0);
    achSteps('passYd', g.py || 0); achSteps('passTd', g.pt || 0);
    if ((g.pa || 0) >= ACH.minThrows && g.pc === g.pa) achGive('noInc');
    if ((g.py || 0) >= N.dual[0] && (g.cy || 0) >= N.dual[1]) achGive('dualQb');
    achSteps('rushYd', g.cy || 0); achSteps('rushTd4', g.ct || 0);
    if ((g.cy || 0) >= N.allP[0] && (g.ry || 0) >= N.allP[1]) achGive('allPurpose');
    achSteps('longRun', g.lr || 0);
    achSteps('recYd', g.ry || 0); achSteps('catches', g.rc || 0); achSteps('recTd3', g.rt || 0);
    if ((g.lc || 0) >= N.longTd && (g.rt || 0) > 0) achGive('td99');
    if (defLive) { achSteps('sack3', g.sk || 0); achSteps('tackles', g.tk || 0); sk += g.sk || 0; fr += g.fr || 0; }
    achSteps('fgLong', g.fgl || 0); achSteps('fg5', g.fg || 0);
    if (s.group === 'QB') { achSteps('qbRush', g.cy || 0); if ((g.py || 0) > bq) bq = g.py; }
    if (s.group === 'TE') achSteps('teYd', g.ry || 0);
    if (s.group === 'RB') { achSteps('rbRec', g.ry || 0); if ((g.cy || 0) > br) br = g.cy; }
    if ((g.ry || 0) >= N.rec100) r100++;
    if ((g.pa || 0) >= ACH.minThrows && rbRate(g) >= ACH.perfect) achGive('perfect');
    if (win && s.group === 'QB' && s.rookie && (g.pa || 0) >= ACH.minThrows) achGive('rookieQb');
  }
  const ty = game.ty || {}, yds = o => o ? (o.rush || 0) + (o.pass || 0) : 0;
  if (defLive) { achSteps('picks3', ic); achSteps('teamSacks', sk); achSteps('takeaways', ic + fr); }
  achSteps('recs100', r100);
  if (defLive && th === 0) achGive('shutout');
  if (defLive && ty.opp && yds(ty.opp) < N.under) achGive('under100');
  achSteps('pts50', my); achSteps('yds600', yds(ty.you));
  if (pn === 0 && to === 0) achGive('clean');
  if (win) achSteps('win40', my - th);
  if (win && game.quarter >= 5) achGive('otWin');
  const F = game.achFg; if (win && F && F[1] === th && (my === F[0] || my - F[0] === 3) && my - 3 <= th) achGive('fgWin');
  const wx = game.wx || {}, ext = wx.ext, def = game.achDef || 0;
  if (win && ext === 'bliz') achGive('blizWin'); if (win && ext === 'storm') achGive('stormWin');
  if (win && game.achLT != null && game.achLT === th && def > 0 && (ext === 'storm' || (wx.rain || 0) > 0)) achGive('dream');
  if (win) achSteps('blizzard21', ext === 'bliz' && (game.achH || 0) > 0 ? Math.max(def, N.comeback[0]) : def);
  const champ = win && MATCH.playoff && typeof po !== 'undefined' && po && po.round >= PO_ROUNDS.length - 1;
  if (champ) achGive('champion');
  const dl = achDiffGame(); if (win && dl) { achGive('dWin', dl); if (champ) achGive('dBowl', dl); }
  if (achBenched(me)) {   // every healthy star sat by your depth chart
    achSteps('benchQb', bq); achSteps('benchRb', br); achSteps('benchYds', yds(ty.you));
    if (win) {
      achGive('benchWin', MATCH.playoff ? 3 : my - th >= N.benchBy ? 2 : 1);
      if (!MATCH.playoff) { const B = LEAGUE.achBR && LEAGUE.achBR.y === LEAGUE.year ? LEAGUE.achBR : (LEAGUE.achBR = { y: LEAGUE.year, n: 0 }); achSteps('benchRun', ++B.n); }
      if (champ) achGive('benchBowl');
    }
  }
}
function achBenched(me) {   // none of your stars (LEAGUE.roster, kickers aside) has a line this game, and at least half of them were healthy: sat, not hurt
  let n = 0, sat = 0; const R = LEAGUE.roster || [];
  for (let i = 0; i < R.length; i++) { const p = R[i] && R[i][2]; if (!p || !p.name || p.group === 'K') continue; n++; if (achLine(p.name, me)) return false; if (!isOut(p)) sat++; }
  return n > 0 && sat * 2 >= n;
}
// difficulty stickers: a game counts at the lowest preset step any of its snaps was on (game.achDL, achSnap from snap()); a season at its lowest game (LEAGUE.achDY)
const achDiffStep = () => diffMode() === 'preset' && !firstGameEasy() ? ACH.diffStep[DIFFV.preset] || 0 : 0;
function achSnap() { if (!game || tut || GAMEMODE.side || LG_SAND) return; const v = achDiffStep(); if (game.achDL == null || v < game.achDL) game.achDL = v; }
const achDiffGame = () => game && game.achDL != null ? Math.min(game.achDL, achDiffStep()) : achDiffStep();
function achDiffYear() {   // (a franchise / Career game is done, played or simmed) the season's lowest step so far
  const D = LEAGUE.achDY && LEAGUE.achDY.y === LEAGUE.year ? LEAGUE.achDY : (LEAGUE.achDY = { y: LEAGUE.year, lo: 3 });
  D.lo = Math.min(D.lo, achDiffGame()); return D.lo;
}
const achDiffLo = () => LEAGUE.achDY && LEAGUE.achDY.y === LEAGUE.year ? LEAGUE.achDY.lo : 0;
function achGameDone(blue, red) {   // seasonGameDone: every franchise game, played or simmed
  if (!achLive()) return;
  const Y = LEAGUE.achY; if (!Y || Y.y !== LEAGUE.year) LEAGUE.achY = { y: LEAGUE.year, w0: season.week };   // (the first week you coached this year: stars need week 1)
  achDiffYear();
  if (blue > red) {
    const A = achData(), k = 'tw_' + season.team;
    achSteps('wins', achCount('wins'));
    if (!A.n[k]) { A.n[k] = 1; achSteps('teams3', achCount('teams')); }
  }
}
function achSeasonEnd() {   // tenureTally: once a season, after the Paper Bowl
  if (!achLive()) return;
  const me = season.team, T = seasonTable()[me] || {}, N = ACH.n, Y = LEAGUE.achY, full = !!Y && Y.y === LEAGUE.year && Y.w0 === 1 && !season.mine;
  const poMade = ((season.fin || {})[me] || 0) > 0, dlo = achDiffLo(); if (poMade) achGive('playoffs');
  if (poMade && full && dlo > 0) achGive('dPlayoff', dlo);
  if (season.pb && season.pb.win === me) achSteps('bowls', achCount('bowls'));
  for (const s of ROSTER[me] || []) {   // careers (any team he played for)
    let pt = 0, cy = 0; for (const g of pstGames(s.name)) if (g.wk !== 'PO') { pt += g.pt || 0; cy += g.cy || 0; }
    achSteps('careerPt', pt); achSteps('careerCy', cy);
  }
  for (const s of ROSTER[me] || []) {   // careers on the new LEGACY rows (every game in the book, playoffs too)
    let py = 0, ry = 0, rc = 0, sk = 0, ct = 0, kp = 0; for (const g of pstGames(s.name)) { py += g.py || 0; ry += g.ry || 0; rc += g.rc || 0; sk += g.sk || 0; ct += g.ct || 0; kp += 3 * (g.fg || 0) + (g.xp || 0); }
    if (s.group === 'QB') achSteps('careerPy', py); if (s.group === 'WR' || s.group === 'TE') { achSteps('careerRy', ry); achSteps('careerRec', rc); }
    if (!OFF_GROUPS.includes(s.group)) achSteps('careerSk', sk); if (s.group === 'RB') achSteps('careerRt', ct); if (s.group === 'K') achSteps('careerKp', kp);
  }
  if (!full) return;   // (the rest: a regular season you coached from week 1)
  achSteps('sWins', T.w || 0); if ((T.w || 0) > 0 && !(T.l > 0)) { achGive('unbeaten'); if (dlo === 3) achGive('dUnbeaten'); }
  achSteps('sPts', T.pf || 0);
  for (const s of ROSTER[me] || []) {
    const t = {}; for (const g of pstGames(s.name)) if (g.yr === LEAGUE.year && g.wk !== 'PO' && (g.tm == null || g.tm === me)) for (const k of ['pa', 'py', 'pt', 'pi', 'cy', 'ct', 'ry', 'rc', 'rt', 'sk', 'ic', 'tk', 'fg', 'fa']) t[k] = (t[k] || 0) + (g[k] || 0);
    achSteps('sPassYd', t.py); achSteps('sPassTd', t.pt); if (t.pa >= ACH.qualPa && !t.pi) achGive('noPickSsn');
    achSteps('sRushYd', t.cy); achSteps('sRecYd', t.ry); achSteps('catch100', t.rc); achSteps('sSacks', t.sk);
    if (s.group === 'QB') achSteps('sQbRush', t.cy); achSteps('sRushTd', t.ct); achSteps('sRecTd', t.rt); achSteps('sPicks', t.ic); achSteps('sTackles', t.tk);
    if (s.group === 'K' && t.fa >= ACH.kMin && t.fg === t.fa) achGive('perfectK');
  }
  achSteps('hcStars', hcStars(me)); const S = STAFF[me] || {};
  if (S.oc) achSteps('ocStars', S.oc.stars || 0); if (S.dc) achSteps('dcStars', S.dc.stars || 0);
  if (formulaOn()) { const ts = teamStars(me); achSteps('offStars', ts.off); achSteps('defStars', ts.def); if (ts.off >= 5 && ts.def >= 5) achGive('bothFive'); }
  const st = startersOf(me);
  for (const s of ROSTER[me] || []) if ((s.stars || 0) >= 5 && achStarter(st, s.name)) { achGive('star5'); if (ACH.groups.includes(s.group)) achGive('pos' + s.group); }
  achSteps('posAll', ACH.groups.filter(g => achHas('pos' + g)).length);
}
function achRecord(c, book, res, e) {   // rbNote: a record broken by your team
  if (res && res.broke && e && typeof pcr !== 'undefined' && pcr && pcrAchOK() && pcrMe() && e.n === pcrMe().name) pcrRecAch(c, book);   // (a Career: a record he broke)
  if (!res || !res.broke || !e || !season || e.t !== season.team || !achLive()) return;
  if (book !== 'L') { achGive('recFr'); return; }
  achGive('recLg'); const sc = c.scope || c.s || String(c.id || '').split('_')[0]; if (sc === 's' || sc === 'c') achGive('history');
}
function achCard(tag, p) { if (!achLive()) return; if (tag === 'DRAFTED') achGive('draft1'); else if (tag === 'TRADED FOR') achGive('trade1'); else if (tag === 'SIGNED' && (p.stars || 0) >= 5) achGive('fa5'); }   // (cardShowAdd: your acquisitions only)
function achMerge(a, b) {   // cloud sync: union of stickers (higher tier wins, the earlier date kept), max of each counter, union of seen
  let A = null, B = null; try { A = JSON.parse(a); } catch (e) {} try { B = JSON.parse(b); } catch (e) {}
  if (!A || typeof A !== 'object') return b; if (!B || typeof B !== 'object') return a;
  const o = { v: Math.max(A.v || 1, B.v || 1), got: {}, n: {}, seen: [], pay: {} }, ga = A.got || {}, gb = B.got || {};
  { const pa = A.pay || {}, pb = B.pay || {}; for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) o.pay[k] = Math.max(+pa[k] || 0, +pb[k] || 0); }   // (credits paid: the higher step, so no second payout)
  for (const id of new Set([...Object.keys(ga), ...Object.keys(gb)])) {
    const x = ga[id], y = gb[id]; if (!x || !y) { o.got[id] = x || y; continue; }
    const hi = (x.t || 1) >= (y.t || 1) ? x : y, lo = hi === x ? y : x, early = (lo.y || 0) < (hi.y || 0) || ((lo.y || 0) === (hi.y || 0) && (lo.w || 0) < (hi.w || 0));
    o.got[id] = early && (lo.t || 1) === (hi.t || 1) ? lo : hi;
  }
  const na = A.n || {}, nb = B.n || {}; for (const k of new Set([...Object.keys(na), ...Object.keys(nb)])) o.n[k] = Math.max(+na[k] || 0, +nb[k] || 0);
  o.seen = [...new Set([...(A.seen || []), ...(B.seen || [])])].filter(id => o.got[id]);
  return JSON.stringify(o);
}
function achToast(d, tier) { ACH_TQ.push({ d, tier, t0: 0 }); }
const ACH_SND = { notesMs: 500, o: { fade: 60 } };
function achToastDraw() {   // frame(): the unlock strip, on whatever screen is up (a secret shows its real name only here)
  if (!ACH_T) { if (!ACH_TQ.length) return; ACH_T = ACH_TQ.shift(); menuSnd('sticker', 1, ACH_SND.o); setTimeout(() => menuSnd('notes', 1, ACH_SND.o), ACH_SND.notesMs); }   // (each unlock, once: the sticker peeling on, its three notes after)
  const now = uiNow(); if (!ACH_T.t0) ACH_T.t0 = now;
  const age = now - ACH_T.t0; if (age > ACH.toastMs) { ACH_T = null; menuMoving = true; return; }
  menuMoving = true;
  const scr = results ? results.screen : '', T = ACH_T, b = ACH_TB;
  if (T.at !== scr) { T.at = scr; T.y = achToastY(); } b.y = T.y;   // (picked once a screen, so it holds still)
  const a = Math.max(0, Math.min(1, age / 250, (ACH.toastMs - age) / 400)), tc = ACH_TIER_COL[T.d.steps ? T.tier : 0];
  ctx.save();
  try {
    ctx.globalAlpha = a; ctx.translate(0, -(1 - a) * 20);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(b.x + 4, b.y + 5, b.w, b.h);
    ctx.fillStyle = '#fffdf4'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#ffe680'; ctx.globalAlpha = a * 0.85; ctx.fillRect(W / 2 - 40, b.y - 9, 80, 18); ctx.globalAlpha = a;
    const cx = b.x + 44, cy = b.y + b.h / 2;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#888'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(cx, cy, 21, 0, Math.PI * 2); ctx.fill();
    drawStar(cx, cy, 11, '#fffdf4', '#3a3a3a');
    ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px monospace'; ctx.fillText((T.d.secret ? 'SECRET STICKER!' : T.d.steps ? ACH_TIER_NAME[T.tier] + ' STICKER!' : 'NEW STICKER!') + (T.d.reward ? '  + ' + T.d.reward.name : ''), cx + 40, cy - 14);
    ctx.font = 'bold 24px monospace'; ctx.fillText(T.d.name, cx + 40, cy + 12);
  } finally { ctx.restore(); }
}
const ACH_TOAST_Y = [96, 8, 176, 560, 642];   // (the strip's spots, best first)
function achToastY() {   // the first spot that covers no live button on the page
  for (const y of ACH_TOAST_Y) {
    let free = true;
    for (let i = 0; i < UI_BTNS.length && free; i++) { const q = UI_BTNS[i]; if (q && q.x < ACH_TB.x + ACH_TB.w && q.x + q.w > ACH_TB.x && q.y < y + ACH_TB.h && q.y + q.h > y - 9) free = false; }
    if (free) return y;
  }
  return ACH_TOAST_Y[0];
}
const ACH_TIER_COL = ['#e94f4f', '#c98a4b', '#b9c2cc', '#f2c84b'], ACH_TIER_NAME = ['', 'BRONZE', 'SILVER', 'GOLD'];   // (0 = a single sticker's own red)

// the list: id, cat, tab, name, cap (one line, 8-10 words), steps (ACH.n key: bronze / silver / gold), def (needs your defense played live),
// secret (hidden until earned), prog (counted progress: [have, need]), ico (a DOODLE / sticker picture), unl (what it unlocks)
const ACH_DEFS = [];
function achDef(tab, id, name, cap, o) { ACH_DEFS.push(Object.assign({ id, cat: 'fr', tab, name, cap }, o || {})); }
(() => {
  const N = ACH.n, st = k => ({ steps: N[k] }), cnt = (k, need) => ({ prog: () => [achData().n[k] || 0, typeof need === 'function' ? need() : need] });
  const G = 'GAME', S = 'SEASON', L = 'LEGACY', R = 'STARS', C = 'COACH', PL = 'PLAYER', X = 'SECRET', D = { def: true };
  achDef(G, 'passYd', 'AIR RAID', 'Throw for 400 yards in a single game', st('passYd'));
  achDef(G, 'passTd', 'TOUCHDOWN MACHINE', 'Throw five touchdown passes in one game', st('passTd'));
  achDef(G, 'noInc', 'PINPOINT', 'Complete every single pass on fifteen throws or more');
  achDef(G, 'dualQb', 'DUAL THREAT', 'Throw for 300 and run for 100 yards');
  achDef(G, 'rushYd', 'WORKHORSE', 'Run for 150 yards in a single game', st('rushYd'));
  achDef(G, 'rushTd4', 'GOAL LINE BULLY', 'One back piles up rushing touchdowns in a game', st('rushTd'));
  achDef(G, 'allPurpose', 'SWISS ARMY BACK', 'Run for 100 and catch for 100 yards');
  achDef(G, 'longRun', 'GONE!', 'Break off a long run nobody can catch', st('longRun'));
  achDef(G, 'recYd', 'BIG PLAY MAGNET', 'Catch passes for 150 yards in one game', st('recYd'));
  achDef(G, 'catches', 'SURE HANDS', 'Haul in ten catches in a single game', st('catches'));
  achDef(G, 'recTd3', 'END ZONE REGULAR', 'One receiver keeps catching touchdowns in a game', st('recTd'));
  achDef(G, 'td99', 'NINETY-NINE', 'Score on a catch that goes 99 yards');
  achDef(G, 'sack3', 'QB HUNTER', 'One defender keeps sacking the quarterback in a game', { ...D, ...st('sacks') });
  achDef(G, 'picks3', 'BALL HAWKS', 'Your defense keeps picking off passes in one game', { ...D, ...st('picks') });
  achDef(G, 'pick6', 'PICK SIX', 'Take an interception all the way back', D);
  achDef(G, 'shutout', 'SHUTOUT', 'Keep them off the scoreboard for the whole game', D);
  achDef(G, 'under100', 'BRICK WALL', 'Hold them under 100 total yards all game', D);
  achDef(G, 'safety', 'TWO FOR US', 'Tackle them in their own end zone', D);
  achDef(G, 'goalLine', 'GOAL LINE STAND', 'Stop them on downs right at your goal line', D);
  achDef(G, 'fgLong', 'BIG LEG', 'Boot a field goal from 50 yards out', st('fgLong'));
  achDef(G, 'fg5', 'POINT COLLECTOR', 'Your kicker splits the uprights again and again', st('fgs'));
  achDef(G, 'fgWin', 'ICE IN THE VEINS', 'Win the game with a field goal');
  achDef(G, 'retTd', 'TAKE IT BACK', 'Return a kick or punt for a touchdown');
  achDef(G, 'kickBlock', 'SWAT TEAM', 'Get a hand on their kick and block it');
  achDef(G, 'pts50', 'HALF A HUNDRED', 'Light up the scoreboard in a single game', st('pts'));
  achDef(G, 'yds600', 'YARD SALE', 'Pile up a mountain of offense in one game', st('yds'));
  achDef(G, 'clean', 'CLEAN SHEET', 'No punts and no turnovers for a whole game');
  achDef(G, 'win40', 'BLOWOUT', 'Win a game by a whole lot of points', st('winBy'));
  achDef(G, 'otWin', 'BONUS TIME', 'Win a game that goes to overtime');
  achDef(G, 'hurdle2', 'DOUBLE HURDLE', 'Hurdle two defenders on the very same play');
  achDef(G, 'moveMix', 'ALL THE MOVES', 'Juke, spin and truck on the same run');
  achDef(G, 'starLit', 'STAR POWER', 'Light up a star factor during a game');
  achDef(G, 'blizWin', 'SNOW DAY', 'Win a game played in a blizzard');
  achDef(G, 'stormWin', 'STORM CHASER', 'Win a game played in a thunderstorm');
  achDef(G, 'qbRush', 'HAPPY FEET', 'Your quarterback runs wild in a single game', st('qbRush'));
  achDef(G, 'teYd', 'SEAM BUSTER', 'Your tight end racks up catch yards in a game', st('teYd'));
  achDef(G, 'rbRec', 'OUT OF THE BACKFIELD', 'A running back piles up catch yards in a game', st('rbRec'));
  achDef(G, 'tackles', 'EVERYWHERE', 'One defender makes tackle after tackle in a game', { ...D, ...st('tackles') });
  achDef(G, 'teamSacks', 'MEET AT THE QB', 'Your defense swarms the quarterback for sacks', { ...D, ...st('teamSacks') });
  achDef(G, 'takeaways', 'FINDERS KEEPERS', 'Your defense takes the ball away again and again', { ...D, ...st('takeaways') });
  achDef(G, 'recs100', 'SHARE THE WEALTH', 'Several receivers top 100 yards in one game', st('recs100'));
  achDef(G, 'benchWin', 'BENCH MOB', 'Win with every one of your stars on the bench', st('benchWin'));
  achDef(G, 'benchQb', 'UNDERSTUDY', 'Your backup quarterback airs it out, stars all benched', st('benchQb'));
  achDef(G, 'benchRb', 'SPARE TIRE', 'Your backup back runs wild, stars all benched', st('benchRb'));
  achDef(G, 'benchYds', 'WHO NEEDS STARS', 'Pile up yards with every star on the bench', st('benchYds'));
  achDef(G, 'dWin', 'TOUGH GRADER', 'Win a game you played on a tough preset', { steps: N.diff, diff: true });
  achDef(S, 'sPassYd', 'GUNSLINGER', 'One passer throws for 4,000 yards in a season', st('sPassYd'));
  achDef(S, 'sPassTd', 'TD FACTORY', 'One passer throws forty touchdowns in a season', st('sPassTd'));
  achDef(S, 'noPickSsn', 'NO GIFTS', 'A full passing season without a single interception');
  achDef(S, 'sRushYd', 'GROUND KING', 'One back runs for 1,500 yards in a season', st('sRushYd'));
  achDef(S, 'sRecYd', 'NUMBER ONE TARGET', 'One receiver catches for 1,400 yards in a season', st('sRecYd'));
  achDef(S, 'catch100', 'CENTURY CLUB', 'One receiver hauls in a pile of catches in a season', st('sCatch'));
  achDef(S, 'sSacks', 'SACK MASTER', 'One defender piles up 15 sacks in a season', st('sSacks'));
  achDef(S, 'perfectK', 'AUTOMATIC', 'Your kicker never misses a field goal all season');
  achDef(S, 'sWins', 'WINNING SEASON', 'Win ten games in a regular season', st('sWins'));
  achDef(S, 'playoffs', 'POSTSEASON', 'Lead your team into the playoffs');
  achDef(S, 'rookieQb', 'ROOKIE STARTER', 'A rookie quarterback wins a game you played');
  achDef(S, 'sQbRush', 'DUAL ENGINE', 'Your quarterback runs for a pile of yards all season', st('sQbRush'));
  achDef(S, 'sRushTd', 'PAYDIRT', 'One back keeps finding the end zone all season', st('sRushTd'));
  achDef(S, 'sRecTd', 'RED ZONE MAGNET', 'One receiver keeps catching touchdowns all season', st('sRecTd'));
  achDef(S, 'sPicks', 'NO FLY ZONE', 'One defender keeps picking off passes all season', st('sPicks'));
  achDef(S, 'sTackles', 'TACKLE MACHINE', 'One defender keeps making tackles all season long', st('sTackles'));
  achDef(S, 'sPts', 'SCOREBOARD OPERATOR', 'Your team scores a pile of points all season', st('sPts'));
  achDef(S, 'benchRun', 'SECOND STRING SEASON', 'Win games in one season with every star benched', st('benchRun'));
  achDef(S, 'dPlayoff', 'HARD ROAD', 'Make the playoffs with every game on a tough preset', { steps: N.diff, diff: true });
  achDef(L, 'wins', 'WINNER', 'Win games with any of your franchises', Object.assign(st('wins'), cnt('wins', () => N.wins[Math.min(2, achTier('wins'))])));
  achDef(L, 'bowls', 'CHAMPION', 'Win the Paper Bowl with any franchise', Object.assign(st('bowls'), cnt('bowls', () => N.bowls[Math.min(2, achTier('bowls'))])));
  achDef(L, 'recFr', 'RECORD BREAKER', 'Break one of your franchise records');
  achDef(L, 'recLg', 'IN THE BOOKS', 'Break one of the league records');
  achDef(L, 'trade1', 'DEALMAKER', 'Pull off your very first trade');
  achDef(L, 'draft1', 'DRAFT DAY', 'Make your very first draft pick');
  achDef(L, 'fa5', 'BIG FISH', 'Sign a five star free agent');
  achDef(L, 'careerPt', 'ARM OF A LEGEND', 'A quarterback piles up career touchdown passes', st('careerPt'));
  achDef(L, 'careerCy', 'TEN THOUSAND', 'A back piles up career rushing yards', st('careerCy'));
  achDef(L, 'careerPy', 'PAPER TRAIL', 'A quarterback piles up career passing yards', st('careerPy'));
  achDef(L, 'careerRy', 'LIFETIME TARGET', 'A receiver piles up career receiving yards', st('careerRy'));
  achDef(L, 'careerRec', 'CATCH COLLECTOR', 'A receiver hauls in catch after catch, career long', st('careerRec'));
  achDef(L, 'careerSk', 'CAREER MENACE', 'A defender piles up career sacks', st('careerSk'));
  achDef(L, 'careerRt', 'END ZONE LANDLORD', 'A back piles up career rushing touchdowns', st('careerRt'));
  achDef(L, 'careerKp', 'POINT PRINTER', 'A kicker piles up career points', st('careerKp'));
  achDef(L, 'dBowl', 'HIGHEST MARKS', 'Win the Paper Bowl on a tough preset', { steps: N.diff, diff: true });
  achDef(R, 'hcStars', 'TOP COACH', 'Finish a full season as a three star coach', st('hc'));
  achDef(R, 'ocStars', 'PLAY CALLER', 'Your offensive coordinator ends a season at three stars', st('oc'));
  achDef(R, 'dcStars', 'DEFENSIVE MIND', 'Your defensive coordinator ends a season at three stars', st('dc'));
  achDef(R, 'offStars', 'POWER OFFENSE', 'Finish a full season with a strong offense', st('side'));
  achDef(R, 'defStars', 'IRON DEFENSE', 'Finish a full season with a strong defense', st('side'));
  achDef(R, 'bothFive', 'COMPLETE TEAM', 'Five stars on offense and defense in one year');
  achDef(R, 'star5', 'FIRST STAR', 'Finish a full season starting a five star player');
  for (const g of ACH.groups) achDef(R, 'pos' + g, '5-STAR ' + g, 'Finish a full season with a five star ' + g + ' starting', { grp: g });
  achDef(R, 'posAll', 'FULL HOUSE', 'A five star starter at every position group', { steps: [ACH.groups.length], prog: () => [ACH.groups.filter(g => achHas('pos' + g)).length, ACH.groups.length] });
  achDef(C, 'midJob', 'NEW SHERIFF', 'Take over a new team in the middle of a season');
  achDef(C, 'beatOld', 'NO HARD FEELINGS', 'Beat a team you used to coach');   // (career.past = the teams you left)
  achDef(C, 'beatOldPo', 'SEND THEM PACKING', 'Knock a team you used to coach out of the playoffs');
  achDef(C, 'bloodRing', 'BAD BLOOD', 'Win the title through a team you left');
  achDef(C, 'silverRing', 'REDEMPTION', 'Win a title back with a team you once left');
  achDef(C, 'teams3', 'JOURNEYMAN', 'Win games with three different teams', Object.assign({ steps: [N.teams] }, cnt('teams', N.teams)));
  achDef(C, 'tag', 'FRANCHISE TAG', 'Use the franchise tag on one of your players');
  achDef(C, 'battle', 'NEXT MAN UP', 'A backup wins his battle and you start him');
  achDef(X, 'dream', 'DREAM FINISH', 'Win on a last play touchdown in the rain after trailing', { secret: true });
  achDef(X, 'perfect', 'PERFECT GAME', 'A perfect passer rating in one game', { secret: true });
  achDef(X, 'unbeaten', 'UNBEATEN', 'Go through a whole regular season without a loss', { secret: true });
  achDef(X, 'champion', 'PAPER BOWL CHAMPS', 'Win the Paper Bowl in a game you played', { secret: true });
  achDef(X, 'history', 'HISTORY MAKER', 'Break a league season or career record', { secret: true });
  achDef(X, 'blizzard21', 'ICE COLD COMEBACK', 'Climb out of a deep hole to win', { secret: true, ...st('comeback') });
  achDef(X, 'benchBowl', 'SUBSTITUTE TEACHER', 'Win the Paper Bowl with every star on the bench', { secret: true });
  achDef(X, 'dUnbeaten', 'NO ERASER', 'An unbeaten regular season on the toughest preset', { secret: true, diff: true });
  // CAREER (cat 'car'): fired only by a Career's own moments (17-player-career.js, pcrAch)
  const K = { cat: 'car' };
  achDef(L, 'carDraft', 'DRAFT DAY', 'Hear your name called in CAREER', K);
  achDef(L, 'carStart', 'FIRST START', 'Start a game in CAREER', K);
  achDef(G, 'carTd', 'SIX ON THE BOARD', 'Score touchdowns in CAREER', { ...K, steps: [1, 10, 50], rwAny: true, reward: { kind: 'celeb', id: 'pcBallSpin', name: 'BALL SPIN' } });
  achDef(L, 'carInk', 'INKED', 'Earn INK in CAREER', { ...K, steps: [1, 4, 8] });
  achDef(R, 'carXf', 'STAR POWER', 'Earn a STAR FACTOR in CAREER', K);
  achDef(S, 'carBowl', 'PAPER BOWL CHAMP', 'Win the Paper Bowl in CAREER', { ...K, reward: { kind: 'celeb', id: 'pcKissRing', name: 'KISS THE RING' } });
  achDef(S, 'carMvp', 'MOST VALUABLE', 'Win MVP in CAREER', { ...K, reward: { kind: 'gear', id: 'chain:1', name: 'GOLD CHAIN' } });
  achDef(L, 'carHof', 'HALL OF FAMER', 'Retire into the CAREER HALL OF FAME', { ...K, reward: { kind: 'jacket', id: 'gold', name: 'GOLD JACKET' } });
  achDef(PL, 'carUdfa', 'NOBODY TO STARTER', 'Go undrafted, then win the starting job', K);
  // CAREER stickers with a reward only they give (17: pcrOwns, the UPGRADE screen): reward = { kind: 'gear' | 'celeb' | 'iconic' | 'jacket', id (QB: the quarterback's item), name }
  const Rw = (kind, id, name, QB) => ({ ...K, reward: { kind, id, name, QB } });
  achDef(L, 'carTopTen', 'TOP TEN', 'Get drafted in the first ten picks', Rw('celeb', 'pcCapTip', 'CAP TIP'));
  achDef(PL, 'carPress', 'PRESS DARLING', 'Raise your stock with every press answer', Rw('celeb', 'pcMicDrop', 'MIC DROP'));
  achDef(G, 'carCentury', 'CENTURY', '100 receiving yards, 300 passing yards or 10 tackles in a game', Rw('gear', 'glove:5', 'GOLD-TRIM GLOVES', 'wrist:5'));
  achDef(G, 'carCalled', 'CALLED IT', 'Score on a ball you called for', Rw('celeb', 'pcToldYou', 'TOLD YOU'));
  achDef(G, 'carIce', 'ICE WATER', 'A go-ahead touchdown in the last two minutes', Rw('iconic', 'pcCold', 'COLD BLOODED'));
  achDef(L, 'carHands', 'ALL HANDS', 'Ten one-handed catches or ten deep completions', Rw('iconic', 'pcPalm', 'PALMED IT', 'pcFollow'));
  achDef(G, 'carKrTd', 'TAKE IT BACK', 'Return a kick for a touchdown', Rw('celeb', 'pcAirplane', 'AIRPLANE'));
  achDef(PL, 'carJob', 'WON THE JOB', 'Win three position battles', Rw('gear', 'eb:6', 'PENCIL EYE BLACK'));
  achDef(PL, 'carFilm', 'FILM JUNKIE', 'Read every look right in ten film sessions', Rw('gear', 'visor:3', 'TINTED VISOR'));
  achDef(S, 'carIron', 'IRON MAN', 'Play a full season without missing a game', Rw('gear', 'cleat:3', 'TAPED ANKLES'));
  achDef(S, 'carThousand', 'THOUSAND', 'A 1,000-yard receiving, 4,000-yard passing or 8-pick season', Rw('gear', 'towel:2', 'TEAM TOWEL'));
  achDef(PL, 'carTrust', 'FULL TRUST', 'Reach the top tier of coach trust', Rw('gear', 'patch:1', 'CAPTAIN PATCH'));
  achDef(L, 'carRival', 'OLD RIVAL', 'Beat your rival three times', Rw('celeb', 'pcWaveBye', 'WAVE GOODBYE'));
  achDef(G, 'carHome', 'HOMETOWN HERO', 'Beat your hometown team', Rw('gear', 'cleatH:1', 'HOMETOWN CLEATS'));
  achDef(L, 'carLifer', 'LIFER', 'Five seasons with one team', Rw('gear', 'sleeveT:1', 'TALLY SLEEVE'));
  achDef(L, 'carJourney', 'JOURNEYMAN', 'Play for three teams', Rw('celeb', 'pcSuitcase', 'SUITCASE'));
})();
function achDone(d) {   // a row's last touches (here and for rows added by later files): the note's UNLOCKS picture, a difficulty sticker's preset names
  if (d.reward && !d.unl) d.unl = { name: d.reward.name, pic: (x, y, r) => pcrRewardPic(d.reward, x, y, r) };   // (faded until earned)
  if (d.diff && d.steps && !d.goals) d.goals = () => [dn('NORMAL'), dn('HARD'), dn('UNFAIR')];
  if (d.id === 'benchWin') d.goals = ['WIN', 'BY ' + ACH.n.benchBy, 'PLAYOFF WIN'];
}
for (const d of ACH_DEFS) achDone(d);
const ACH_BY = Object.fromEntries(ACH_DEFS.map(d => [d.id, d]));
const achCats = () => [...new Set(ACH_DEFS.map(d => d.cat))];   // (the binder tabs: FRANCHISE now, ONLINE / CAREER when their rows are added)
if (typeof conTag === 'function') { const conTag0 = conTag; conTag = function (p) { const r = conTag0.apply(this, arguments); if (p && p.tagged && achLive()) achGive('tag'); return r; }; }   // (the franchise tag: only when it went through)

// --- achievements page -----------------------------------------------------------------------------
// START SCREEN > ACHIEVEMENTS (results.screen 'ach'): a school sticker sheet. Earned = full colour, white die-cut border, shadow, pressed on a few
// degrees off; tiers stack bronze < silver < gold with the old one peeking out; locked = a dashed pencil outline + faint doodle; secret = a plain "?".
// Each sticker is baked once (ctxBake, ACHP.spr keyed id | tier | mode | dark) and freed on BACK. A still page paints nothing: only the peel-in
// of a newly earned sticker reads the clock (uiNow + menuMoving while it plays). Drag / wheel scrolls the grid.
const ACH_BTN = { x: 30, y: 540, w: 210, h: 70 };   // (start screen, left column: right above ACCOUNT)
const ACH_PG = { x0: 136, y0: 172, get cw() { return TOUCH ? 185 : 139; }, get ch() { return TOUCH ? 172 : 152; }, get cols() { return TOUCH ? 6 : 8; },   // (TOUCH: fewer, wider stickers so the names read)
  top: 162, bot: 714, r: 42, peelS: 0.9, stagger: 0.22, tilt: 0.08, drop: 90, squash: 0.14, dust: 6, note: { w: 330 },
  flipS: 0.28,   // (a tap on a tiered sticker flips it to its next tier, this many s)
  wood: { ph: 92, grain: 11, knots: 5, light: ['#b9834f', '#a8743f', '#c08d58'], dark: ['#4a3222', '#3f2a1c', '#523826'], seam: 'rgba(30,15,5,0.55)', line: 'rgba(60,30,10,0.22)' } };   // (the wooden board behind the stickers, baked once)
const ACH_TAB_COL = { GAME: '#e94f4f', SEASON: '#3d8fd6', LEGACY: '#8e5bd1', STARS: '#f2a33b', COACH: '#3fae6a', PLAYER: '#1f9e9a', SECRET: '#2c2c54' };
const ACH_LABELS = [[44, 10, 380, 54, -0.012], [44, 108, 194, 42, 0.01]];   // (x, y, w, h, tilt)
const achCatBtn = rectCache(i => ({ x: 640 + i * 186, y: TOUCH ? 8 : 12, w: 176, h: TOUCH ? 60 : 46 }));   // (TOUCH: the binder tabs and the row under them are one size)
const achTabBtn = rectCache(i => ({ x: 250 + i * (TOUCH ? 172 : 170), y: TOUCH ? 98 : 106, w: TOUCH ? 164 : 160, h: TOUCH ? 60 : 46 }));
let ACHP = null;   // { cat, tab, sc (scroll), max, sel (tapped id), drag, pt (peel start per id), pq }
const achTabs = cat => ACH.tabs[cat] || ACH.tabs.fr;   // (the open binder tab's row of tabs)
function achOpen(back) { const c0 = achCats()[0]; ACHP = { back: back || null, cat: c0, tab: achTabs(c0)[0], sc: 0, max: 0, sel: null, pt: {}, pq: 0, spr: {}, fresh: {}, view: {}, flip: null, bg: null }; results.screen = 'ach'; }
function achSeeTab(P) {   // (the open tab's new stickers count as seen; they still peel in when they scroll into view: P.fresh. Other tabs keep their tally)
  const A = achData(); let n = 0; for (const id in A.got) { const d = ACH_BY[id]; if (d && d.cat === P.cat && d.tab === P.tab && !A.seen.includes(id)) { A.seen.push(id); P.fresh[id] = 1; n++; } }
  if (n) achSave();
}
function achWoodDraw(dk) {   // planks, grain, knots (achHash: the same board every bake)
  const Wd = ACH_PG.wood, cols = dk ? Wd.dark : Wd.light, x0 = -PAD, x1 = W + PAD;
  for (let r = 0, y = 0; y < H; r++, y += Wd.ph) {
    const k = 'pl' + r; ctx.fillStyle = cols[Math.floor(achHash(k) * cols.length) % cols.length]; ctx.fillRect(x0, y, x1 - x0, Wd.ph);
    ctx.strokeStyle = Wd.line; ctx.lineWidth = 1.2;
    for (let j = 0; j < Wd.grain; j++) { const gy = y + 6 + (Wd.ph - 12) * (j + achHash(k, j)) / Wd.grain, a = 2 + 4 * achHash(k, j + 40), f = 0.004 + 0.006 * achHash(k, j + 80), ph = 6.3 * achHash(k, j + 120);
      ctx.beginPath(); for (let x = x0; x <= x1; x += 24) { const yy = gy + a * Math.sin(x * f + ph); x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); }
    const sx = x0 + (x1 - x0) * achHash(k, 300); ctx.strokeStyle = Wd.seam; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx, y + Wd.ph); ctx.moveTo(x0, y + Wd.ph); ctx.lineTo(x1, y + Wd.ph); ctx.stroke();   // (plank end + seam)
    ctx.fillStyle = Wd.seam; for (const nx of [sx - 10, sx + 10]) for (const ny of [y + 14, y + Wd.ph - 14]) { ctx.beginPath(); ctx.arc(nx, ny, 2.5, 0, 7); ctx.fill(); }   // (nails)
  }
  for (let i = 0; i < Wd.knots; i++) { const kx = x0 + (x1 - x0) * achHash('kn', i), ky = H * achHash('kn', i + 20), kr = 7 + 9 * achHash('kn', i + 40);
    ctx.fillStyle = dk ? 'rgba(15,8,3,0.55)' : 'rgba(90,50,20,0.55)'; ctx.beginPath(); ctx.ellipse(kx, ky, kr * 1.6, kr, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = Wd.line; ctx.lineWidth = 1.5; for (let q = 1; q <= 3; q++) { ctx.beginPath(); ctx.ellipse(kx, ky, kr * 1.6 + q * 7, kr + q * 4, 0, 0, 7); ctx.stroke(); } }
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0, 0, x1 - x0, 6);   // (a little shade along the top)
}
function achWoodBg(P) {   // baked once a page visit (PAD-wide), again only if PAD or dark mode changes
  const dk = darkOn(); let c = P.bg; if (c && (c.pad !== PAD || c.dk !== dk || !c.width)) { freeCanvas(c); c = P.bg = null; }   // (!width: freed under us, e.g. a memory sweep)
  if (!c) { c = P.bg = ctxBake(-PAD, 0, W + 2 * PAD, H, () => achWoodDraw(dk)); c.pad = PAD; c.dk = dk; }
  if (c.width && c.height) ctx.drawImage(c, c._x, c._y, c._w, c._h);
}
function achClose() { if (ACHP) { for (const k in ACHP.spr) freeCanvas(ACHP.spr[k]); if (ACHP.bg) freeCanvas(ACHP.bg); } const bk = ACHP && ACHP.back; ACHP = null; results.screen = bk || 'start'; }
function achUnseen(cat, tab) { const A = achData(); let n = 0; for (const id in A.got) { const d = ACH_BY[id]; if (d && !A.seen.includes(id) && (cat == null || d.cat === cat) && (tab == null || d.tab === tab)) n++; } return n; }   // (cat / tab = only that binder tab's new stickers, for its red dot)
function achHash(s, k = 0) { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 10000) / 10000; }
function achShape(tab, r, dx = 0, dy = 0) {   // the die-cut outline by tab
  ctx.beginPath();
  if (tab === 'SEASON') { const s = r * 0.9, q = r * 0.3; ctx.moveTo(dx - s + q, dy - s); ctx.arcTo(dx + s, dy - s, dx + s, dy + s, q); ctx.arcTo(dx + s, dy + s, dx - s, dy + s, q); ctx.arcTo(dx - s, dy + s, dx - s, dy - s, q); ctx.arcTo(dx - s, dy - s, dx + s, dy - s, q); ctx.closePath(); }
  else if (tab === 'LEGACY') { ctx.moveTo(dx, dy - r); ctx.lineTo(dx + r * 0.85, dy - r * 0.62); ctx.quadraticCurveTo(dx + r * 0.85, dy + r * 0.55, dx, dy + r); ctx.quadraticCurveTo(dx - r * 0.85, dy + r * 0.55, dx - r * 0.85, dy - r * 0.62); ctx.closePath(); }
  else if (tab === 'STARS') { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.84 : r; ctx.lineTo(dx + Math.cos(a) * rr, dy + Math.sin(a) * rr); } ctx.closePath(); }
  else if (tab === 'PLAYER') { const s = r * 0.92, q = r * 0.34; ctx.moveTo(dx - q, dy - s); ctx.lineTo(dx + q, dy - s); ctx.lineTo(dx + s, dy - s * 0.55); ctx.lineTo(dx + s * 0.78, dy - s * 0.05); ctx.lineTo(dx + s * 0.56, dy - s * 0.12); ctx.lineTo(dx + s * 0.56, dy + s); ctx.lineTo(dx - s * 0.56, dy + s); ctx.lineTo(dx - s * 0.56, dy - s * 0.12); ctx.lineTo(dx - s * 0.78, dy - s * 0.05); ctx.lineTo(dx - s, dy - s * 0.55); ctx.closePath(); }   // (a jersey die-cut)
  else if (tab === 'COACH') { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; ctx.lineTo(dx + Math.cos(a) * r, dy + Math.sin(a) * r); } ctx.closePath(); }
  else ctx.arc(dx, dy, r, 0, Math.PI * 2);
}
function achGlyph(tab, R, col, earnedSecret) {   // the pencil doodle in the middle
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const s = R * 0.5;
  if (tab === 'SECRET') { if (earnedSecret) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = i % 2 ? s * 0.3 : s * 1.1; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); } else { ctx.font = `bold ${Math.round(R * 1.1)}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2); } }
  else if (tab === 'GAME') { ctx.beginPath(); ctx.ellipse(0, 0, s * 1.1, s * 0.62, -0.5, 0, Math.PI * 2); ctx.stroke(); ctx.save(); ctx.rotate(-0.5); ctx.beginPath(); ctx.moveTo(-s * 0.45, 0); ctx.lineTo(s * 0.45, 0); for (let i = -2; i <= 2; i++) { ctx.moveTo(i * s * 0.18, -s * 0.14); ctx.lineTo(i * s * 0.18, s * 0.14); } ctx.stroke(); ctx.restore(); }
  else if (tab === 'SEASON') { ctx.strokeRect(-s, -s * 0.75, s * 2, s * 1.65); ctx.beginPath(); ctx.moveTo(-s, -s * 0.3); ctx.lineTo(s, -s * 0.3); ctx.moveTo(-s * 0.5, -s); ctx.lineTo(-s * 0.5, -s * 0.55); ctx.moveTo(s * 0.5, -s); ctx.lineTo(s * 0.5, -s * 0.55); ctx.stroke(); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(-s * 0.7 + i * s * 0.55, s * 0.05 + j * s * 0.4, s * 0.25, s * 0.2); }
  else if (tab === 'LEGACY') { ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.8); ctx.lineTo(s * 0.7, -s * 0.8); ctx.quadraticCurveTo(s * 0.7, s * 0.2, 0, s * 0.3); ctx.quadraticCurveTo(-s * 0.7, s * 0.2, -s * 0.7, -s * 0.8); ctx.moveTo(0, s * 0.3); ctx.lineTo(0, s * 0.75); ctx.moveTo(-s * 0.45, s * 0.8); ctx.lineTo(s * 0.45, s * 0.8); ctx.moveTo(-s * 0.7, -s * 0.6); ctx.quadraticCurveTo(-s * 1.15, -s * 0.5, -s * 0.6, -s * 0.05); ctx.moveTo(s * 0.7, -s * 0.6); ctx.quadraticCurveTo(s * 1.15, -s * 0.5, s * 0.6, -s * 0.05); ctx.stroke(); }
  else if (tab === 'PLAYER') { ctx.beginPath(); ctx.moveTo(-s * 0.35, -s); ctx.quadraticCurveTo(0, -s * 0.7, s * 0.35, -s); ctx.lineTo(s * 0.95, -s * 0.6); ctx.lineTo(s * 0.7, -s * 0.15); ctx.lineTo(s * 0.5, -s * 0.25); ctx.lineTo(s * 0.5, s); ctx.lineTo(-s * 0.5, s); ctx.lineTo(-s * 0.5, -s * 0.25); ctx.lineTo(-s * 0.7, -s * 0.15); ctx.lineTo(-s * 0.95, -s * 0.6); ctx.closePath(); ctx.stroke(); ctx.font = `bold ${Math.round(R * 0.5)}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', 0, s * 0.3); }   // (a jersey outline with a number)
  else if (tab === 'STARS') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? s * 0.45 : s * 1.05; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(s * 0.25, s * 0.2, s * 0.55, 0, Math.PI * 2); ctx.moveTo(-s * 0.2, -s * 0.15); ctx.lineTo(-s * 1.05, -s * 0.15); ctx.lineTo(-s * 1.05, s * 0.2); ctx.lineTo(-s * 0.3, s * 0.2); ctx.moveTo(s * 0.25, -s * 0.35); ctx.quadraticCurveTo(s * 0.4, -s * 1.2, -s * 0.6, -s * 1.0); ctx.stroke(); }
  ctx.restore();
}
function achStickerDraw(d, t, mode, R) {
  ctx.save();
  if (mode === 'lk') {   // (a tier not earned yet: that tier's sticker, faded, with the dashed pencil line)
    ctx.globalAlpha = 0.32; ctx.restore(); ctx.save(); ctx.globalAlpha = 0.32; achStickerDraw(d, t, 'on', R); ctx.globalAlpha = 1;
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#4d5156'; ctx.lineWidth = 2.5; achShape(d.tab, R + 3); ctx.stroke(); ctx.restore(); return;
  }
  if (mode !== 'on') {   // locked: dashed pencil outline (secret: a plain round one with a "?")
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#8a8f96'; ctx.lineWidth = 2; achShape(mode === 'q' ? 'SECRET' : d.tab, R); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = mode === 'q' ? 0.55 : 0.25; achGlyph(mode === 'q' ? 'SECRET' : d.tab, R, '#7a7f86', false);
    ctx.restore(); return;
  }
  const steps = d.steps ? t : 1;
  for (let i = 1; i <= steps; i++) {   // lower tiers first, each peeking out up-left of the one on top of it
    const o = (steps - i) * 7; ctx.save(); ctx.translate(-o, -o);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; achShape(d.tab, R + 5, 3, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; achShape(d.tab, R + 5); ctx.fill();
    ctx.fillStyle = d.steps ? ACH_TIER_COL[i] : ACH_TAB_COL[d.tab]; achShape(d.tab, R); ctx.fill();
    if (d.steps) { ctx.save(); achShape(d.tab, R); ctx.clip(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-R, -R * 0.15); ctx.lineTo(-R * 0.15, -R); ctx.lineTo(R * 0.15, -R); ctx.lineTo(-R, R * 0.15); ctx.fill(); ctx.restore(); }   // (foil sheen)
    if (i === steps) achGlyph(d.tab, R, '#fffdf4', true);
    ctx.restore();
  }
  ctx.restore();
}
function achSprite(d, t, mode) {
  const k = d.id + '|' + t + '|' + mode + '|' + (darkOn() ? 1 : 0), S = ACHP.spr; if (S[k]) return S[k];
  const R = ACH_PG.r, p = R + 24;
  return (S[k] = ctxBake(-p, -p, 2 * p, 2 * p, () => achStickerDraw(d, t, mode, R)));
}
const achList = () => ACH_DEFS.filter(d => d.cat === ACHP.cat && d.tab === ACHP.tab);
function achCell(i) { const G = ACH_PG; return { cx: G.x0 + (i % G.cols) * G.cw + G.cw / 2, cy: G.y0 + Math.floor(i / G.cols) * G.ch + 56 - ACHP.sc }; }
function drawAch() {
  if (!ACHP) achOpen();
  const P = ACHP, A = achData(), G = ACH_PG, cats = achCats(), inCat = ACH_DEFS.filter(d => d.cat === P.cat);
  achWoodBg(P); if (achUnseen(P.cat, P.tab)) achSeeTab(P);   // (looking at a tab is seeing it, a sticker earned meanwhile included)
  for (const [lx, ly, lw, lh, r] of ACH_LABELS) { ctx.save(); ctx.translate(lx + lw / 2, ly + lh / 2); ctx.rotate(r); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-lw / 2 + 4, -lh / 2 + 5, lw, lh); ctx.fillStyle = '#fbf6e6'; ctx.fillRect(-lw / 2, -lh / 2, lw, lh); ctx.restore(); }   // (paper labels under the title and the count)
  ctx.fillStyle = RES.line; ctx.font = 'bold 38px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('ACHIEVEMENTS', 60, 37, 400);
  ctx.font = 'bold 22px monospace'; ctx.fillText(`${inCat.filter(d => A.got[d.id]).length} / ${inCat.length} STICKERS`, 56, 129, 172);
  cats.forEach((c, i) => { menuBtn(achCatBtn(i), ACH.cats[c] || c.toUpperCase(), P.cat === c ? SEL : RES.bright, 20); redDot(achCatBtn(i), achUnseen(c)); });   // (the red tally on the exact category / tab holding new stickers)
  achTabs(P.cat).forEach((t, i) => { const L = inCat.filter(d => d.tab === t); menuBtn(achTabBtn(i), `${t} ${L.filter(d => A.got[d.id]).length}/${L.length}`, P.tab === t ? SEL : RES.bright, TOUCH ? 20 : 16); redDot(achTabBtn(i), achUnseen(P.cat, t)); });
  menuBtn(TOUR_Q_BTN, '?', RES.bright, 30);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  const L = achList(), now = uiNow(); let anim = false, hov = null, peeling = 0;
  P.max = Math.max(0, G.y0 + Math.ceil(L.length / G.cols) * G.ch - G.bot + 8); P.sc = wheelShow('ach', Math.max(0, Math.min(P.max, P.sc)), P.max);
  ctx.save(); ctx.beginPath(); ctx.rect(0, G.top, W, G.bot - G.top); ctx.clip();
  L.forEach((d, i) => {
    const { cx, cy } = achCell(i); if (cy < G.top - 90 || cy > G.bot + 90) return;
    const g = A.got[d.id], t = g ? g.t || 1 : 0, F = P.flip && P.flip.id === d.id ? P.flip : null, fu = F ? (now - F.t0) / 1000 / G.flipS : 1;
    const vw = d.steps && P.view[d.id] ? (F && fu < 0.5 ? F.from : P.view[d.id]) : t;   // (the tier shown: a tapped tiered sticker flips through all of its tiers)
    const spr = achSprite(d, vw || t, g ? (vw > t ? 'lk' : 'on') : d.steps && P.view[d.id] && !d.secret ? 'lk' : d.secret ? 'q' : 'off');
    let sx = 1, sy = 1, dy = 0, al = 1, curl = 0, dust = -1;
    if (F) { if (fu >= 1) P.flip = null; else { sx = Math.abs(Math.cos(Math.PI * fu)); anim = true; } }
    const vis = cy + G.r > G.top && cy - G.r < G.bot;   // (any part of the cell on screen)
    if (g && P.fresh[d.id] && (vis || P.pt[d.id] != null)) {   // the peel-in: drops curled, lands, a thumb squashes it flat, the curl snaps last, paper dust
      if (P.pt[d.id] == null) P.pt[d.id] = now + 250 + P.pq++ * G.stagger * 1000;
      const u = (now - P.pt[d.id]) / 1000 / G.peelS; anim = true; peeling++;
      if (u < 0) al = 0;
      else if (u < 0.55) { const e = 1 - Math.pow(1 - u / 0.55, 3); dy = -G.drop * (1 - e); al = Math.min(1, u / 0.18); curl = 1; }
      else if (u < 0.8) { const k = (u - 0.55) / 0.25, q = Math.sin(Math.PI * k); sx = 1 + G.squash * q; sy = 1 - G.squash * q; curl = 1 - 0.4 * k; dust = k; }
      else if (u < 1) { const k = (u - 0.8) / 0.2; curl = k < 0.5 ? 0.6 * (1 - k * 2) : 0; sy = 1 + 0.04 * Math.sin(Math.PI * k); dust = 1 + k; }
      else { delete P.fresh[d.id]; peeling--; }
    }
    const rot = g ? (achHash(d.id) - 0.5) * 2 * G.tilt : 0;
    ctx.save(); ctx.translate(cx, cy + dy); ctx.rotate(rot); ctx.translate(0, G.r); ctx.scale(sx, sy); ctx.translate(0, -G.r); ctx.globalAlpha = al;
    ctx.drawImage(spr, spr._x, spr._y, spr._w, spr._h);
    if (curl > 0) { const c = 30 * curl, x = G.r * 0.72, y = G.r * 0.72; ctx.fillStyle = '#f1ede2'; ctx.strokeStyle = '#9a968c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - c, y + 6); ctx.lineTo(x + 6, y - c); ctx.lineTo(x - c * 0.75, y - c * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    if (dust >= 0) { ctx.save(); ctx.fillStyle = '#b8b2a4'; for (let j = 0; j < G.dust; j++) { const a = Math.PI * (0.05 + 0.9 * achHash(d.id, j)), r = 20 + dust * 30; ctx.globalAlpha = Math.max(0, 0.6 * (1 - dust / 2)); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (G.r + r) * (j % 2 ? 1 : -1), cy + G.r - Math.sin(a) * r * 0.5, 2 + 2 * achHash(d.id, j + 9), 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const nm = g || !d.secret ? d.name : '? ? ?'; ctx.strokeStyle = 'rgba(255,248,230,0.9)'; ctx.lineWidth = 4;   // (a light outline: readable on the wood)
    if (TOUCH) { ctx.fillStyle = g ? '#fffdf4' : '#e8dcc4'; ctx.fillRect(cx - G.cw / 2 + 4, cy + G.r + 6, G.cw - 8, 46); ctx.fillStyle = g ? '#2b2b2b' : '#5d5a55'; uiText(nm, cx, cy + G.r + 29, G.cw - 14, 44, 13, 2); }   // (a phone: a paper tag, up to two lines)
    else { ctx.font = 'bold 13px monospace'; ctx.strokeText(nm, cx, cy + G.r + 22, G.cw - 8); ctx.fillStyle = g ? '#2b2b2b' : '#5d5a55'; ctx.fillText(nm, cx, cy + G.r + 22, G.cw - 8); }
    if (d.reward) { ctx.fillStyle = g ? '#8a5a00' : 'rgba(70,70,70,0.4)'; uiText(g ? '★ ' + d.reward.name : '? ? ?', cx, cy + G.r + (TOUCH ? 66 : 38), G.cw - 8, TOUCH ? 24 : 14, 11, 1, undefined, G.cw - 8); }   // (its reward: a grey silhouette until earned)
    const hp = hoverPt; if (hp && hp.y > G.top && hp.y < G.bot && Math.abs(hp.x - cx) < G.cw / 2 && Math.abs(hp.y - cy) < G.ch / 2) hov = { d, cx, cy };
    else if (!hov && P.sel === d.id) hov = { d, cx, cy };
  });
  ctx.restore();
  if (!peeling) P.pq = 0;   // (no peel running: the next sticker scrolled in starts at once, not behind every earlier one)
  if (anim) menuMoving = true;
  if (hov) achNote(hov.d, hov.cx, hov.cy, d => d.steps && P.view[d.id] ? P.view[d.id] : 0);
}
function achWrap(s, w) { const out = []; let line = ''; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } if (line) out.push(line); return out; }
function achNote(d, cx, cy, viewOf) {   // the sticky note: name, the line, when it was earned, progress, what it unlocks (viewOf: the tier a tap flipped it to)
  const A = achData(), g0 = A.got[d.id], hide = d.secret && !g0, N = ACH_PG.note, w = N.w;
  const sh = (viewOf && viewOf(d)) || (g0 ? g0.t || 1 : 0), g = g0 && (!d.steps || (g0.t || 1) >= sh) ? g0 : null, goal = d.steps && sh ? d.steps[sh - 1] : null;   // (g: the shown tier is earned, so its date shows)
  ctx.save();
  try {
    ctx.font = 'bold 15px monospace'; const cap = achWrap(hide ? 'A secret sticker. Keep playing to find it.' : d.cap, w - 30);
    const pr = !hide && d.prog ? d.prog() : null, un = !hide && d.unl ? d.unl : null, pay = achPayOf(d, sh || 1), h = 58 + cap.length * 20 + (g ? 24 : 0) + (goal != null && !hide ? 24 : 0) + (d.diff && !hide ? 22 : 0) + (pay ? 30 : 0) + (pr ? 30 : 0) + (un ? 54 : 0);
    let x = cx + 70, y = cy - h / 2; if (x + w > W - 12) x = cx - 70 - w; y = Math.max(ACH_PG.top + 4, Math.min(H - h - 8, y));
    ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.015); ctx.translate(-w / 2, -h / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(5, 6, w, h); ctx.fillStyle = '#fff176'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = '#2b2b2b'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px monospace'; ctx.fillText(hide ? '? ? ?' : d.name + (d.steps && sh ? '  ' + ACH_TIER_NAME[sh] : ''), 15, 32, w - 30);
    ctx.font = 'bold 15px monospace'; let yy = 58; for (const l of cap) { ctx.fillText(l, 15, yy); yy += 20; }
    if (goal != null && !hide) { ctx.fillText(`${ACH_TIER_NAME[sh]}: ${achGoalTxt(d, sh)}${g ? '  ✓' : ''}`, 15, yy + 2, w - 30); yy += 24; }   // (the shown tier's goal)
    if (d.diff && !hide) { ctx.font = 'bold 13px monospace'; ctx.fillStyle = '#8a3a00'; ctx.fillText('PRESET DIFFICULTY ONLY', 15, yy + 1); ctx.fillStyle = '#2b2b2b'; ctx.font = 'bold 15px monospace'; yy += 22; }
    if (pay) { for (let i = 0; i < pay; i++) achCoin(24 + i * 26, yy + 2); yy += 30; }   // (the credits this step pays a Career: coins, no words)
    if (g) { ctx.fillStyle = '#5a4a00'; ctx.fillText(`Y${g.y} WK ${g.w}  ${g.tm || ''}`, 15, yy + 2); yy += 24; ctx.fillStyle = '#2b2b2b'; }
    if (pr) {   // pencil progress bar
      const bw = w - 110, k = Math.max(0, Math.min(1, pr[0] / pr[1]));
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.5; ctx.strokeRect(15, yy - 7, bw, 14); ctx.fillStyle = '#7d8a96'; ctx.fillRect(16, yy - 6, (bw - 2) * k, 12);
      ctx.fillStyle = '#2b2b2b'; ctx.fillText(`${Math.min(pr[0], pr[1])} / ${pr[1]}`, 25 + bw, yy); yy += 30;
    }
    if (un) { ctx.font = 'bold 14px monospace'; ctx.fillText((un.kind === 'celeb' ? 'UNLOCKS CELEBRATION: ' : 'UNLOCKS: ') + un.name, 15, yy + 4, w - 80); try { achUnlPic(un, w - 38, yy + 4, !!g && achTier(d.id) >= (d.steps ? d.steps.length : 1)); } catch (e) {} }
  } finally { ctx.restore(); }
}
function achGoalTxt(d, t) {   // a step's goal: its own words (goals), else the number (thousands with commas)
  const G = d.goals ? (typeof d.goals === 'function' ? d.goals() : d.goals) : null, v = G ? G[t - 1] : d.steps[t - 1];
  return typeof v === 'number' ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : String(v);
}
function achPayOf(d, t) { return d.cat !== 'car' ? 0 : d.secret ? ACH.paySecret : d.steps ? ACH.pay[Math.min(t, 3)] || 0 : ACH.paySingle; }   // (credits one step pays a Career)
function achCoin(x, y) { ctx.save(); ctx.fillStyle = '#f2c84b'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8a5a00'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('¤', x, y + 1); ctx.restore(); }
function achUnlPic(un, x, y, got) {   // a small picture of the unlock (fills it)
  ctx.save(); ctx.globalAlpha = got ? 1 : 0.45; ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke();
  if (typeof un.pic === 'function') un.pic(x, y, 20); ctx.restore();
}
function achClick(p) {
  const P = ACHP; if (!P) return;
  if (inBtn(p, BACK_BTN)) { achClose(); return; }
  if (inBtn(p, TOUR_Q_BTN)) { tourStart('ach', true); return; }
  const cats = achCats(); for (let i = 0; i < cats.length; i++) if (inBtn(p, achCatBtn(i))) { if (P.cat !== cats[i]) P.tab = achTabs(cats[i])[0]; P.cat = cats[i]; P.sc = 0; P.sel = null; return; }
  const T = achTabs(P.cat); for (let i = 0; i < T.length; i++) if (inBtn(p, achTabBtn(i))) { P.tab = T[i]; P.sc = 0; P.sel = null; return; }
  if (p.y < ACH_PG.top || p.y > ACH_PG.bot) { P.sel = null; return; }
  const L = achList(); P.sel = null;
  for (let i = 0; i < L.length; i++) { const { cx, cy } = achCell(i); if (Math.abs(p.x - cx) < ACH_PG.cw / 2 && Math.abs(p.y - cy) < ACH_PG.ch / 2) {
    const d = L[i]; P.sel = d.id;
    if (d.steps && d.steps.length > 1 && (achHas(d.id) || !d.secret)) {   // (a tiered sticker: flip to its next tier, round and round)
      const cur = P.view[d.id] || achTier(d.id) || 1, nx = cur % d.steps.length + 1;
      P.flip = { id: d.id, t0: uiNow(), from: cur, to: nx }; P.view[d.id] = nx; menuMoving = true;
    }
    return; } }
}
// the unlock strip is a button: a click opens the sticker sheet, BACK returns to the screen under it (menus only, never mid-game)
const ACH_TB = { x: 340, y: 96, w: 600, h: 70 };
window.addEventListener('pointerdown', e => {
  if (!ACH_T || !ACH_T.t0 || e.button || !results || results.screen === 'ach' || typeof offPop !== 'undefined' && offPop || pageTurning()) return;
  const p = pointerPos(e); if (!inBtn(p, ACH_TB)) return;
  e.stopPropagation(); e.preventDefault(); const bk = results.screen; ACH_T = null; ACH_TQ.length = 0; achOpen(bk); menuMoving = true;
}, true);
function achWheel(dy) { if (ACHP) wheelBy('ach', ACHP.sc, dy); }
{ const S = () => results && results.screen === 'ach' && ACHP ? wheelS('ach', ACHP.sc) : null;   // (a finger or a held mouse drags the sheet; the flick's own end listeners lift it)
  canvas.addEventListener('pointerdown', e => { const s = S(); if (!s) return; const p = pointerPos(e); if (p.y > ACH_PG.top && p.y < ACH_PG.bot) flickDown(s, p.y); });
  canvas.addEventListener('pointermove', e => { const s = S(); if (s) flickMove(s, pointerPos(e).y); }); }
function achBtnDraw() {   // start screen: the button and the red tally of stickers not looked at yet
  const b = ACH_BTN; menuBtn(b, 'ACHIEVEMENTS', '#fff4c9', 19);
  ctx.save();
  const n = achUnseen();
  if (n) { ctx.fillStyle = '#d93a3a'; ctx.beginPath(); ctx.arc(b.x + b.w - 6, b.y + 6, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n > 99 ? '99' : String(n), b.x + b.w - 6, b.y + 7); }
  ctx.restore();
}

// --- achievement unlocks: coach creator gear (ACH_GEAR in 01) + the secret celebrations (CELEB_MOVES with `ach`, in 07)
const achTop = id => { const d = ACH_BY[id]; return !!d && achTier(id) >= (d.steps ? d.steps.length : 1); };   // (a tiered sticker unlocks only at its top step)
const ACH_GEAR_BY = Object.fromEntries(ACH_GEAR.map(([k, v, id]) => [k + ':' + v, id]));
function achUnlocked(kind, key) {
  if (kind === 'gear') { const id = ACH_GEAR_BY[key]; return !id || achTop(id); }
  if (kind === 'celeb') { const m = CELEB_MOVES[key], d = m && ACH_BY[m.ach]; return !m || !m.ach || achTop(m.ach) || (!!d && !!d.rwAny && achHas(m.ach)); }
  return true;
}
function achGearLocked(k, v) {
  if (k === 'xt') { for (const [kk, b] of ACH_GEAR) if (kk === 'xt' && (v & b) && !achUnlocked('gear', 'xt:' + b)) return true; return false; }
  return ACH_GEAR_BY[k + ':' + v] ? !achUnlocked('gear', k + ':' + v) : false;
}
function achGearClamp(f) {   // coachClamp / RANDOM: an unearned item drops to the default
  if (!f) return f;
  for (const [k, v] of ACH_GEAR) { if (k === 'xt') { if ((f.xt & v) && !achUnlocked('gear', 'xt:' + v)) f.xt &= ~v; } else if (f[k] === v && !achUnlocked('gear', k + ':' + v)) f[k] = 0; }
  return f;
}
const achGearName = (k, v) => k === 'xt' ? ACH_XT_NAMES[v] : FACE_NAMES[k][v];
const achPadlock = (x, y, s, col) => { ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = s * 0.18; ctx.beginPath(); ctx.arc(x, y - s * 0.35, s * 0.32, Math.PI, 0); ctx.stroke(); ctx.fillRect(x - s * 0.45, y - s * 0.35, s * 0.9, s * 0.75); ctx.restore(); };
function achLockChip(x, y, w, h, bit) {   // the creator: a locked achievement chip = a pencil outline, a padlock, the sticker's name
  ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
  achPadlock(x + w / 2, y + h * 0.4, 12, RES.dim);
  const d = ACH_BY[ACH_GEAR_BY['xt:' + bit]]; ctx.fillStyle = RES.dim; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d ? d.name : '', x + w / 2, y + h - 6, w - 2);
  ctx.restore();
}
function achLockNote(o, x, y) {   // under a list row: the locked achievement options, padlock + the sticker that unlocks each
  const L = ACH_GEAR.filter(([k, v]) => k === o.k && !achUnlocked('gear', k + ':' + v)); if (!L.length) return;
  ctx.save(); ctx.fillStyle = RES.dim; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = L.map(([k, v, id]) => `${achGearName(k, v)} (${ACH_BY[id].name})`).join('  '); ctx.fillText(s, x + 7, y, 300); achPadlock(x - Math.min(300, ctx.measureText(s).width) / 2 - 4, y + 2, 9, RES.dim);
  ctx.restore();
}
let ACH_PIC_FACE = null;
function achGearPic(k, v) { return (x, y, r) => {   // the sticky note: a small coach wearing it
  if (!ACH_PIC_FACE) { let s = 7; ACH_PIC_FACE = makeFace(() => (s = (s * 9301 + 49297) % 233280) / 233280, true); }
  const f = Object.assign({}, ACH_PIC_FACE, { hat: 0, hs: 0, xt: 0, fit: 0 }); if (k === 'xt') f.xt = v; else f[k] = v;
  drawAvatar(f, x, y, r);
}; }
const ACH_CEL_PIC = {
  dreamNap: (x, y, r) => { ctx.font = `bold ${r}px monospace`; ctx.fillStyle = '#3a3a3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Zz', x, y); },
  reportCard: (x, y, r) => { ctx.font = `bold ${r}px monospace`; ctx.fillStyle = '#d93a3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('A+', x, y); },
  paperCrown: (x, y, r) => { ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.3); ctx.lineTo(x - r * 0.6, y - r * 0.3); ctx.lineTo(x - r * 0.3, y); ctx.lineTo(x, y - r * 0.5); ctx.lineTo(x + r * 0.3, y); ctx.lineTo(x + r * 0.6, y - r * 0.3); ctx.lineTo(x + r * 0.6, y + r * 0.3); ctx.closePath(); ctx.stroke(); },
  ringCheck: (x, y, r) => achSpark(x, y, r * 0.7, 1),
  rewriteIt: (x, y, r) => { ctx.font = `bold ${r}px monospace`; ctx.fillStyle = '#3a3a3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('10', x, y); },
  snowAngel: (x, y, r) => { ctx.beginPath(); ctx.ellipse(x, y + r * 0.1, r * 0.3, r * 0.5, 0, 0, Math.PI * 2); ctx.moveTo(x - r * 0.3, y - r * 0.1); ctx.lineTo(x - r * 0.7, y - r * 0.4); ctx.moveTo(x + r * 0.3, y - r * 0.1); ctx.lineTo(x + r * 0.7, y - r * 0.4); ctx.stroke(); },
};
const ACH_CEL_NAME = { dreamNap: 'DREAM NAP', reportCard: 'REPORT CARD', paperCrown: 'PAPER CROWN', ringCheck: 'RING CHECK', rewriteIt: 'REWRITE IT', snowAngel: 'SNOW ANGEL' };
(() => {   // fill each sticker's `unl` (one picture: the first thing it unlocks)
  for (const [k, v, id] of ACH_GEAR) { const d = ACH_BY[id]; if (!d) continue; const nm = achGearName(k, v); d.unl = d.unl ? Object.assign(d.unl, { name: d.unl.name + ' + ' + nm }) : { kind: 'gear', key: k + ':' + v, name: nm, pic: achGearPic(k, v) }; }
  for (const id in CELEB_MOVES) { const m = CELEB_MOVES[id], d = m.ach && ACH_BY[m.ach]; if (d) d.unl = { kind: 'celeb', key: id, name: ACH_CEL_NAME[id] || (d.reward && d.reward.id === id && d.reward.name) || id, pic: ACH_CEL_PIC[id] }; }
})();

// --- player upgrades ------------------------------------------------------------------------------
// Every starter earns XP in each game you play (half from his stat line where the stat sheet has one, else a flat share). Enough XP =
// one upgrade: +1 to an attribute of your choice on his page, never past his potential. A 3-star needs about a full season of average
// games to climb to 4 stars; the better a player already is, the more XP each point costs.
const UPG = { potChange: 0, base: 4.5, grow: 1.06, mid: 40, flat: 1, stat: 0.5, statK: 1.2, bench: 0.2, xpK: 0.4, rookieK: 0.6, perYr: 0.12, maxK: 2 };   // base = average games' XP one point costs at a 40 rating; grow = x per rating point; flat = x average XP for a starter with no stat line; stat = share of a stat line's XP; bench = x average XP for a healthy backup who sat (passive); rookieK / perYr / maxK = cost x for a rookie, + per year in the league (age past 22), capped
const yrsPro = p => p.rookie ? 0 : Math.max(0, (p.age || 22) - 22);   // (years in the league: no draft year on file, so age stands in)
const upgCost = p => MARKET.avgXP * UPG.base * Math.pow(UPG.grow, scoreOf(p) - UPG.mid) * Math.min(UPG.maxK, UPG.rookieK + UPG.perYr * yrsPro(p));
const upgRoom = p => Math.max(0, ptsOf(p) - scoreOf(p) - (p.upg || 0));   // (attribute points left under his potential, past the upgrades already waiting)
const ATTR_ROW = 88;   // player page: one attribute row (five rows)
const UPG_BTNS = [];   // (kept per row so menuBtn's hover / press easing carries between frames)
const upgBtn = i => UPG_BTNS[i] || (UPG_BTNS[i] = { x: 1000, y: 138 + i * ATTR_ROW - 16, w: 110, h: 32 });
// looks of the upgrade buttons: pulse = glow cycles per second while one's ready, glow = its blur px; pop = seconds the new box flashes,
// float = seconds the "+1" rises, rise = px it rises, badge = how far the roster-card / home arrow badge bobs (px)
const UPG_FX = { pulse: 1.4, glow: 14, pop: 0.45, float: 0.9, rise: 46, badge: 2.5 };
const UPG_POPS = [];   // { p, i, box, at }: upgrades just spent (pop on the new box + floating +1)
const upgradeSfx = () => playSfx('audio/upgrade.mp3', 0.7, 3000, 250);   // any upgrade: a player's +1, a coach's trait / ability, more cap
const coachUpgReady = (c, team) => team === MATCH.you && !!season && !pcrOn() && !GAMEMODE.side && !tut && (c.hc ? !career.hcMain : unlOn('book') && ((c.stars >= 5 && !c.trait2) || traitUpReady(c)));   // (coordinator upgrades show only once PLAYBOOKS unlocks: 'Coordinators learn traits too')   // (head coach: no main ability equipped yet)
const upgPulse = () => 0.5 + 0.5 * Math.sin(performance.now() / 1000 * UPG_FX.pulse * Math.PI * 2);
function upgGlowBtn(i, bb) {   // soft green glow behind a ready +1 (drawn before the button; bb = another screen's + button)
  const b = bb || upgBtn(i), k = upgPulse();
  ctx.save(); ctx.shadowColor = `rgba(90,230,130,${0.45 + 0.4 * k})`; ctx.shadowBlur = UPG_FX.glow * (0.6 + 0.6 * k);
  ctx.fillStyle = `rgba(90,230,130,${0.18 + 0.2 * k})`; ctx.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); ctx.restore();
}
const upgOpen = (p, a) => !(results && rosterReturn === 'draft' && results.screen !== 'home') && (p.upg || 0) > 0 && (p.upgAttr == null || p.upgAttr === a) && p.raw[a] < 15 && !spdCapped(p, a) && scoreOf(p) < ptsOf(p) && potAttrs(p, ptsOf(p))[a] > Math.round(p.raw[a]);   // (only where his potential leaves an empty box)
function upgCash(p) {   // a waiting upgrade he has no potential left to spend on: its XP goes to the XP bank instead
  while ((p.upg || 0) > 0 && !upgSpendable(p)) { p.upg--; p.upgAttr = null; xpBankAdd(upgCost(p)); }
}
function upgGain(p, xp) {   // true if this earned him a new upgrade
  upgCash(p);
  const had = p.upg || 0;
  p.xp = (p.xp || 0) + xp * UPG.xpK;   // (xpK: 60% less XP per game)
  if (p.me && typeof pcr !== 'undefined' && pcr) pcr.xpT = (pcr.xpT || 0) + xp * UPG.xpK;   // (BOOKWORM: every XP a Career earns)
  for (let g = 0; g < 20 && upgRoom(p) > 0 && p.xp >= upgCost(p); g++) { p.xp -= upgCost(p); p.upg = (p.upg || 0) + 1; }
  if (upgRoom(p) <= 0 && p.xp > 0 && xpcOn()) { xpBankAdd(p.xp); p.xp = 0; }   // (at his ceiling: his spare XP goes to the team's XP bank, x XPC.rate)
  return (p.upg || 0) > had;
}
function upgradeGame() {   // one of your games is over: XP for every starter who played
  const me = MATCH.you, st = startersOf(me), stat = new Map(), got = [], bm0 = goalBoost();   // (bm: coaching goals done this week)
  LEAGUE.roster.forEach((r, i) => { if (r[2] && STATS[i]) stat.set(r[2], statXP(STATS[i])); });
  for (const p of ROSTER[me] || []) {
    p.gameXP = 0; p.upgThisGame = false;   // (what the end-of-week list shows)
    const side = OFF_GROUPS.includes(p.group) ? 'off' : 'def', TS = TRAIT_BY['Talent Spotter'];   // Quarterback Whisperer (QB), Talent Spotter II (young players on his side)
    const bm = bm0 * (p.group === 'QB' ? stV('Quarterback Whisperer', 'off') || 1 : 1) * (stT('Talent Spotter', side) >= 2 && (p.age || 30) <= TS.young ? TS.xp : 1);
    upgCash(p);
    if (isOut(p)) continue;
    if (!st.has(p)) { p.gameXP = Math.round(MARKET.avgXP * UPG.bench * bm); if (p.upgThisGame = upgGain(p, MARKET.avgXP * UPG.bench * bm)) got.push(p.name); continue; }   // (on the bench: a little XP from practice, much slower than playing)
    const xp = stat.has(p) ? MARKET.avgXP * (1 - UPG.stat) + stat.get(p) * UPG.stat * UPG.statK : MARKET.avgXP * UPG.flat;
    p.gameXP = Math.round(xp * bm);
    if (p.upgThisGame = upgGain(p, xp * bm)) got.push(p.name);
  }
  if (got.length) { LEAGUE.upgNew = [...new Set([...(LEAGUE.upgNew || []), ...got])]; unlEv('upg'); }   // (the first upgrade earned opens UPGRADES)
}
function resortGroup(team, group) {   // depth chart: the best player of a group first, after a rating changes
  const cm = pcrOn() && team === season.team ? pcrMe() : null; if (cm && cm.group === group) return;   // (a Career player's group: its order is won in battles and lost to injuries, never re-sorted by rating)
  const R = ROSTER[team], at = R.map((p, i) => p.group === group ? i : -1).filter(i => i >= 0), ps = at.map(i => R[i]).sort((a, b) => scoreOf(b) - scoreOf(a));
  at.forEach((i, j) => { R[i] = ps[j]; });
}
function upgradeAttr(team, p, a) {
  if (!upgOpen(p, a)) return false;
  const pot0 = ptsOf(p), caps = potAttrs(p, pot0);
  p.raw[a]++; p.at[a]++; p.upg--; p.upgAttr = null;   // (one upgrade raises one attribute: spent on `a`, and a second ready upgrade may pick any)
  if (Math.random() < UPG.potChange) { p.potFixed = false; rate(p); }   // (rarely, the upgrade moves his ceiling)
  else { p.potFixed = true; p.potPts = pot0; rate(p); p.potPts = Math.max(scoreOf(p), pot0); p.potential = starsOfScore(p.potPts); p.potCaps = { pts: ptsOf(p), o: caps }; }   // (his potential stays where it was, box by box)
  resortGroup(team, p.group); recalcTeamStars(); autosaveSoon();
  return true;
}
// XP bank spending (prices and rules in XPC; your franchise only). On a player's card: POTENTIAL (+ half a star through potPts, the way the offseason
// trainer raises it; counted in p.potBuys, saved on the roster entry) and UPGRADE (one waiting +1, spent with the normal +1 buttons = upgradeAttr, so
// never past his potential). On a coach's page: TRAIN (bank XP -> coachXP, the stars / traits / abilities come from the progression that was there).
const XPC_COACH_BTN = { x: 100, y: 566, w: 220, h: 46 };
const xpcCanBuy = () => xpcShow() && !dcg && !(results && rosterReturn === 'draft' && results.screen !== 'home');
// the one XP popup: the first time the bank can buy a potential boost on your roster, your best candidate's card + the bank (said once a career)
let xpNudgeAt = 0;
function xpNudge() {
  if (!xpcOn() || career.xpNudged || !season || tut || GAMEMODE.side || !unlOn('shop')) return;
  const me = MATCH.you, R = (ROSTER[me] || []).filter(p => p.name && xpcPotOpen(p)); if (!R.length) return;
  const need = XPC.nudge || Math.max(XPC.pot.base, Math.min(...R.map(xpcPotPrice))), bank = Math.floor(xpBank());
  if (bank < need) return;
  const c = R.filter(p => xpcPotPrice(p) <= bank).sort((a, b) => (b.stars || 0) - (a.stars || 0) || (a.age || 30) - (b.age || 30))[0]; if (!c) return;
  career.xpNudged = 1; autosaveSoon();
  const go = () => { coinGo(false); rosterView.tu = false; const sd = OFF_GROUPS.includes(c.group) ? 'off' : 'def'; rosterView.side = sd; rosterUI.side = sd; rosterUI.view = 'simple';
    const i = rosterPs(me).indexOf(c); if (i >= 0) { rosterView.page = Math.floor(i / ROSTER_CARDS.length); rosterView.sel = i; } xpNudgeAt = performance.now(); };
  offPopShow({ title: 'XP BANK', demo: { k: 'xpHalf', stars: c.potential }, xpBig: bank, player: { p: c, k: me, open: go }, lines: [`POTENTIAL +½★  ${xpcPotPrice(c)} XP`], btns: [{ label: 'LATER' }, { label: 'UPGRADE', go: true, on: go }] });
}
const xpcPotOpen = p => (starsOfScore(ptsOf(p)) < XPC.pot.max || p.dl > 0) && ptsOf(p) < ATTR_TOTAL;   // (p.dl = ceiling lost to decline: buyable back past the usual limit)
const xpcPotPrice = p => Math.ceil(XPC.pot.base * Math.pow(XPC.pot.grow, (starsOfScore(ptsOf(p)) - 1) * 2) * (1 + XPC.pot.again * (p.potBuys || 0)));
const xpcBoxes = p => { const caps = potAttrs(p, ptsOf(p)); return (ATTRS[p.group] || []).reduce((n, a) => n + Math.max(0, caps[a] - Math.round(p.raw[a])), 0); };   // empty boxes left under his potential
const xpcUpgOpen = p => xpcBoxes(p) > (p.upg || 0);   // (a box must be left for it once his waiting upgrades are spent)
const xpcUpgPrice = p => Math.ceil(XPC.quick * upgCost(p));
const xpcCoachStars = (c, role) => role === 'hc' ? hcStars(MATCH.you) : c.stars;
const xpcCoachMax = (c, role) => xpcCoachStars(c, role) >= (role === 'hc' ? career.hcCeil || 5 : 5);
const xpcCoachPrice = (c, role) => Math.ceil((role === 'hc' ? XPC.coach.hc : XPC.coach.co) * (1 + XPC.coach.grow * xpcCoachStars(c, role)));
function xpcBuy(price, title, lines, go, demo, noAsk) {   // pay `price` from the bank, then `go`; a large buy asks first unless noAsk (demo = { p, id }: shown as the ability popup with the new one's demo)
  if (!xpcCanBuy() || xpBank() < price) return;
  const from = spendRect(), run = () => { if (!xpSpend(price, from)) return; go(); upgradeSfx(); autosaveSoon(); };
  const cost = `Costs ${price} XP from the bank (you have ${Math.floor(xpBank())}).`, bb = [{ label: 'CANCEL' }, { label: 'BUY', go: true, on: run }];
  if (price >= XPC.confirm && !noAsk) offPopShow(demo ? abilPop(demo.p, demo.id, { title, lines: [...lines, cost], btns: bb, from: demo.from }) : { title, lines: [...lines, cost], btns: bb });
  else run();
}
function xpcBoostPot(p) {
  if (!xpcPotOpen(p)) return;
  const back = p.dl > 0 ? Math.min(p.dl, STAR_HALF) : 0, to = Math.min(ATTR_TOTAL, ptsOf(p) + (back || STAR_HALF));   // (lost to decline: that much back first, not counted in potBuys)
  xpcBuy(xpcPotPrice(p), 'BOOST HIS POTENTIAL?', wrapLines(`${p.name}: potential ${starsOfScore(ptsOf(p))} to ${starsOfScore(to)} stars.`, 50), () => {
    p.potPts = to; p.potFixed = true; p.potCaps = null; p.potential = starsOfScore(to); if (back) { p.dl -= back; if (p.dl <= 0) delete p.dl; } else p.potBuys = (p.potBuys || 0) + 1;   // (potFixed: ptsOf keeps the ceiling exactly here; an injury can still take potential away, injuryPotential)
    if (p.ask != null) p.ask = askOf(p);   // (an expiring contract's ask; trade value and the ask are worked out live everywhere else)
    recalcTeamStars();
  });
}
function xpcQuickUpg(p) {
  if (!xpcUpgOpen(p)) return;
  xpcBuy(xpcUpgPrice(p), 'BUY AN UPGRADE?', wrapLines(`${p.name} gets one upgrade: press +1 on an attribute to spend it.`, 50), () => { p.upg = (p.upg || 0) + 1; });
}
function xpcTrain(c, role) {
  if (xpcCoachMax(c, role)) return;
  xpcBuy(xpcCoachPrice(c, role), 'TRAIN YOUR COACH?', wrapLines(`${role === 'hc' ? 'Your head coach' : c.name} gets ${XPC.coach.chunk} coach XP toward his next star.`, 50), () => { coachXP({ [role]: XPC.coach.chunk }); recalcTeamStars(); }, null, true);   // (training never asks first)
}
// His ability up a tier (FIT -> ABILITY -> STAR FACTOR; the button sits on the STATUS note, under the ability). Goes through tierGive, like the red
// star: the tier is on the roster entry (p.tier; p.xfBought = the year a Star Factor was bought), never in the generated SIGS data. Limits in XPC.tier;
// career.xfBuys = Star Factors ever bought (price), career.xfYear / xfYearN = this season's count.
const xpcTierTo = p => !p.ability ? null : p.tier === 'F' ? 'S' : p.tier === 'S' ? 'X' : null;
const xpcTierPrice = p => Math.ceil(xpcTierTo(p) === 'X' ? XPC.tier.X * (1 + XPC.tier.again * (career.xfBuys || 0)) : XPC.tier.S);
function xpcTierWhy(p) {   // '' when the next tier can be bought for him, else what's in the way (the greyed button says it)
  const T = XPC.tier;
  if (xpcTierTo(p) === 'S') return p.stars >= T.needS ? '' : `NEEDS ${T.needS} STARS`;
  if (p.stars < T.needX) return `NEEDS ${T.needX} STARS`;
  if (career.xfYear === LEAGUE.year && (career.xfYearN || 0) >= T.perSeason) return `${T.perSeason} STAR FACTOR A SEASON`;
  if ((ROSTER[MATCH.you] || []).filter(q => q.xfBought).length >= T.max) return `${T.max} BOUGHT ALREADY`;
  return '';
}
function xpcTierUp(p) {
  const to = xpcTierTo(p);
  if (!to || xpcTierWhy(p)) return;
  const nx = abilAfter(p, to);
  xpcBuy(xpcTierPrice(p), to === 'X' ? 'BUY A STAR FACTOR?' : 'BUY AN ABILITY?', wrapLines(`${p.name}: ${abilName(p.ability)} becomes ${abilName(nx)}, ${to === 'X' ? 'a STAR FACTOR' : 'an ABILITY'}.`, POP_DEMO.wrap), () => {
    tierGive(p, to);
    if (to === 'X') {
      p.xfBought = LEAGUE.year; career.xfBuys = (career.xfBuys || 0) + 1;
      if (career.xfYear !== LEAGUE.year) { career.xfYear = LEAGUE.year; career.xfYearN = 0; }
      career.xfYearN++;
    }
    if (p.ask != null) p.ask = askOf(p);
    recalcTeamStars();
  }, { p, id: nx, from: p.ability });
}
function xpcBtn(b, title, price, ok, star) {   // a bank button: what it buys, then the price with the XP token (greyed when it's closed or you can't afford it); star = the gold star factor star before the title
  const can = ok && xpBank() >= price, big = b.h > 40, fs = big ? 15 : 12;
  menuBtn(b, '', can ? RES.bright : CARD_GRAY, fs, bb => {
    ctx.fillStyle = can ? RES.line : 'rgba(70,55,30,0.6)'; ctx.font = `bold ${fs}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ty = bb.y + bb.h / 2 - (ok ? fs * 0.55 : 0), sw = star ? 9 : 0;
    ctx.fillText(title, bb.x + bb.w / 2 + sw, ty, bb.w - 8 - sw * 2);
    if (star) { ctx.save(); if (!can) ctx.globalAlpha = 0.5; drawStar(bb.x + bb.w / 2 + sw - Math.min(bb.w - 8 - sw * 2, ctx.measureText(title).width) / 2 - 10, ty - 1, 6.5, '#ffd23f', '#8a5a00', 1.2); ctx.restore(); }
    if (!ok) return;
    const s = String(price), tw = ctx.measureText(s).width, r = big ? 7 : 6, y = bb.y + bb.h / 2 + fs * 0.65;
    ctx.fillStyle = can ? XPC.col : 'rgba(70,55,30,0.6)'; ctx.fillText(s, bb.x + bb.w / 2 - r - 2, y);
    ctx.save(); if (!can) ctx.globalAlpha = 0.5; xpIcon(bb.x + bb.w / 2 + tw / 2 + r, y - 1, r); ctx.restore();
  }, can);
}
// ONE UPGRADE button beside STATS (it replaced POTENTIAL +½★ / UPGRADE +1 under the bar and the ability button on the STATUS note).
// It opens a popup with the three buys; each still goes through its own function (xpcTierUp / xpcBoostPot / xpcQuickUpg: same prices, gates and
// XPC.confirm). A choice that can't be bought is greyed with the reason. XPC_ONE = the popup's layout.
const XPC_ONE_BTN = { x: 276, y: 614, w: 176, h: 68 };
const XPC_ONE = { w: 640, top: 108, rowH: 88, gap: 12, cancel: { w: 220, h: 62 } };
function xpcChoices(p) {
  const to = xpcTierTo(p), tierWhy = to ? xpcTierWhy(p) : p.ability ? 'TOP TIER ALREADY' : 'NO ABILITY YET';
  const L = [
    { t: to === 'X' ? 'ADD A STAR FACTOR' : 'ADD AN ABILITY', sub: p.ability ? `${abilName(p.ability)} goes up a tier` : 'He needs a fit first', price: to ? xpcTierPrice(p) : 0, why: tierWhy, star: to === 'X', go: () => xpcTierUp(p) },
    { t: 'MORE POTENTIAL', sub: p.dl > 0 ? 'Buy back what age took' : 'Half a star more to grow into', price: xpcPotPrice(p), why: xpcPotOpen(p) ? '' : 'POTENTIAL MAXED', go: () => xpcBoostPot(p) },
    { t: 'ADD XP', sub: 'One +1 to spend on an attribute', price: xpcUpgPrice(p), why: xpcUpgOpen(p) ? '' : 'NO EMPTY BOX LEFT', go: () => xpcQuickUpg(p) },
  ];
  { const o = extOptions(p, 'xp').find(x => x.id === 'lon'); if (o) L.push({ t: 'LONGEVITY PROGRAM', sub: 'One more year in his pencil', price: o.xp, why: '', go: () => extLongevity(p) }); }   // (player decline: past prime, max DECLINE.ext.lon.max)
  for (const c of L) if (!c.why && xpBank() < c.price) c.why = `NEEDS ${c.price} XP`;
  return L;
}
function xpcOneOpen(p) {
  const S = { rows: [], cancel: { ...XPC_ONE.cancel } };
  offPop = { custom: { draw: () => xpcOneDraw(p, S), click: pt => xpcOneClick(p, S, pt), wheel() {}, arrows() {} } };
}
function xpcOneDraw(p, S) {
  const L = xpcChoices(p), O = XPC_ONE, h = O.top + L.length * (O.rowH + O.gap) + 100, card = S.card || (S.card = { x: W / 2 - O.w / 2, y: Math.round((H - h) / 2), w: O.w, h });
  ctx.save(); ctx.fillStyle = 'rgba(30,25,10,0.5)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  ctx.save(); ctx.translate(4, 6); tornPath(card); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill(); ctx.restore();
  tornPath(card); ctx.fillStyle = '#fffdf4'; ctx.fill();
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(W / 2, card.y + 10, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 34px monospace'; ctx.fillText('UPGRADE', W / 2, card.y + 50, O.w - 60);
  ctx.font = 'bold 15px monospace'; ctx.fillStyle = RES.dim; ctx.fillText(`${p.name.toUpperCase()}  ·  BANK ${Math.floor(xpBank())} XP`, W / 2, card.y + 84, O.w - 60);
  L.forEach((c, i) => {
    const b = S.rows[i] || (S.rows[i] = {}); Object.assign(b, { x: card.x + 30, y: card.y + O.top + i * (O.rowH + O.gap), w: O.w - 60, h: O.rowH });
    const ok = !c.why;
    popBtnDraw = true;
    menuBtn(b, '', ok ? IN_GAME_PAPER.go : CARD_GRAY, 18, bb => {
      const ink = ok ? '#fffdf4' : 'rgba(70,55,30,0.6)', sw = c.star ? 18 : 0;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink; ctx.font = 'bold 22px monospace'; ctx.fillText(c.t, bb.x + 20 + sw, bb.y + 30, bb.w - 200);
      if (c.star) { ctx.save(); if (!ok) ctx.globalAlpha = 0.5; drawStar(bb.x + 26, bb.y + 29, 8, '#ffd23f', '#8a5a00', 1.2); ctx.restore(); }
      ctx.font = 'bold 14px monospace'; ctx.fillStyle = ok ? 'rgba(255,253,244,0.85)' : 'rgba(70,55,30,0.55)'; ctx.fillText(c.sub, bb.x + 20, bb.y + 60, bb.w - 200);
      ctx.textAlign = 'right';
      if (c.price) { const s = String(c.price); ctx.font = 'bold 24px monospace'; ctx.fillStyle = ok ? '#fffdf4' : 'rgba(70,55,30,0.6)'; ctx.fillText(s, bb.x + bb.w - 46, bb.y + (c.why ? 28 : bb.h / 2)); ctx.save(); if (!ok) ctx.globalAlpha = 0.5; xpIcon(bb.x + bb.w - 26, bb.y + (c.why ? 27 : bb.h / 2 - 1), 10); ctx.restore(); }
      if (c.why) { ctx.font = 'bold 14px monospace'; ctx.fillStyle = '#c0392b'; ctx.fillText(c.why, bb.x + bb.w - 16, bb.y + (c.price ? 62 : bb.h / 2), 200); }
    }, ok);
    popBtnDraw = false;
  });
  Object.assign(S.cancel, { x: W / 2 - S.cancel.w / 2, y: card.y + card.h - 80 });
  popBtnDraw = true; menuBtn(S.cancel, 'CANCEL', RES.bright, 26); popBtnDraw = false;
  ctx.restore();
}
function xpcOneClick(p, S, pt) {   // a buyable row: close, then its own buy (which may ask to confirm); CANCEL / outside the card: close
  const L = xpcChoices(p);
  for (let i = 0; i < L.length; i++) if (S.rows[i] && inBtn(pt, S.rows[i])) { if (L[i].why) return; offPop = null; L[i].go(); return; }
  if (inBtn(pt, S.cancel) || !S.card || !inBtn(pt, S.card)) offPop = null;
}
function drawXpcCard(p) {   // the glow on the UPGRADE tab when the XP nudge sent you here (the tab itself is one of drawPlayerPage's folder tabs)
  if (!xpcCanBuy()) return;
  if (xpNudgeAt && performance.now() - xpNudgeAt < XPC.nudgeGlow * 1000 && xpcPotOpen(p)) { const b = XPC_ONE_BTN, k = 0.5 + 0.5 * Math.sin(performance.now() / 160); ctx.save(); ctx.strokeStyle = XPC.col; ctx.globalAlpha = 0.35 + 0.5 * k; ctx.lineWidth = 4 + 3 * k; ctx.strokeRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10); ctx.restore(); }   // (the XP nudge sent you here)
}
function xpcCardClick(pt, p) {   // true if the UPGRADE button took the click
  if (dlPencilClick(pt)) return true;   // (the career pencil's MORE / LESS)
  if (!xpcCanBuy()) return false;
  if (inBtn(pt, XPC_ONE_BTN)) { xpcOneOpen(p); return true; }
  return false;
}
function drawUpgradeBar(p, x = 690, y = 570, w = 480, wrap = 0, noText = false) {   // under the attributes (or on the card): his XP toward the next upgrade; wrap = characters a line holds (0 = one line)
  const need = upgCost(p), xp = p.xp || 0, rdy = p.upg || 0, room = upgRoom(p) > 0 || rdy > 0;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `bold ${wrap ? 13 : 15}px monospace`; ctx.fillStyle = rdy ? '#2e8b57' : RES.dim;
  const txt = rdy ? `${rdy} UPGRADE${rdy > 1 ? 'S' : ''} READY: PRESS +1 ON AN ATTRIBUTE` : room ? `XP ${Math.floor(xp)} / ${Math.ceil(need)} TO THE NEXT UPGRADE` : 'AT HIS POTENTIAL: SPARE XP GOES TO THE XP BANK';
  const ls = wrap ? wrapLines(txt, wrap) : [txt];
  if (!noText) ls.forEach((l, i) => ctx.fillText(l, x, y + i * 16, w - 10));
  const by = y + 12 + (ls.length - 1) * 16;
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, by, w, 10);
  penHatch(x, by, w * Math.min(1, room ? xp / need : 1), 10, rdy ? '#2e8b57' : '#2a62b0', 5);
  penOutline(x, by, w, 10, 5, RES.line, 2);
}
// the home screen after a game: who has an upgrade ready, and the big trades around the league
// celebration fines (celebFineRoll, 07) and showboats gone wrong, settled after the game: your players' fines cost credits (never below 0) with the spend
// show; every one gets a Post note (the other teams' players: the note only)
function celFineNews() {
  const F = LEAGUE.celFines || [], lines = [];
  for (const f of F) {
    if (f.done) continue;
    f.done = 1;
    try { postNote(f.fail ? 'showFail' : 'fine', { p: f.name, team: pTeam(f.team) }, { w: f.cpu ? 3 : 7, team: f.team }); } catch (e) {}
    if (f.cpu || f.fail) continue;
    const cr = Math.min(f.cr || 1, LEAGUE.coins || 0);
    lines.push(`${f.name} fined for his celebration: -${f.cr || 1} CR`);
    if (cr > 0) { LEAGUE.coins -= cr; try { spendFx(HOME_BTNS[2], cr); } catch (e) {} }
  }
  if (F.length > 40) LEAGUE.celFines = F.slice(-40);
  if (lines.length) offPopShow({ title: 'LEAGUE OFFICE', lines: lines.flatMap(t => wrapLines(t, 54)) });
}
const NEWS_DIG = { first: 1, w: 54 };   // the week's digest: each section's first `first` item on the card, everything behind MORE
function newsDigest(dig) {   // [[section, items]]: one section = its own popup as before; several = one THIS WEEK card (the first item of each, the rest behind MORE)
  if (!dig.length) return;
  const jobs = dig.some(d => d[0] === 'JOB MARKET'), btns = jobs ? [{ label: 'OK' }, { label: 'JOB MARKET', go: true, on: () => jmOpen() }] : undefined;
  if (dig.length === 1) { const [t, L] = dig[0]; offPopShow({ title: t, lines: L.flatMap(x => wrapLines(x, NEWS_DIG.w)), btns }); return; }
  const lines = [], more = [];
  for (const [t, L] of dig) { lines.push(t + (L.length > NEWS_DIG.first ? `  +${L.length - NEWS_DIG.first}` : '')); for (const x of L.slice(0, NEWS_DIG.first)) lines.push(...wrapLines(x, NEWS_DIG.w)); more.push(t + ': ' + L.join('  ')); }
  offPopShow({ title: 'THIS WEEK', lines, more: more.join('   '), btns });
}
function homeNews() {
  const up = LEAGUE.upgNew || [], tr = LEAGUE.tradeNews || [];
  if (loadQuiet) { loadQuiet = false; LEAGUE.upgCoins = 0; LEAGUE.xpNew = 0; LEAGUE.xpSim = 0; coinFly = []; coinPending = 0; xpPending = 0; payToFly = 0; payFrom = null; }   // (opened from the load screen: already banked, no tokens fly)
  try { celFineNews(); } catch (e) { console.warn('fines', e); }   // (celebration fines from the last game)
  try { dlHomeNews(); } catch (e) { console.warn('decline news', e); }   // (player decline: the farewell tour note, the unretirement phone)
  if (LEAGUE.upgCoins) {   // maxed-out players paid credits: explained the first time only, then they just fly from the ROSTER button to the credits box
    const n = LEAGUE.upgCoins; LEAGUE.upgCoins = 0;
    if (!LEAGUE.maxedTipSeen) { LEAGUE.maxedTipSeen = 1; offPopShow({ title: 'MAXED-OUT PLAYERS', lines: wrapLines(`Players with no potential left turned their XP into ${plural(n, 'credit')}.`, 54) }); }
    flyCoins(n, false, [HOME_BTNS[2].x + HOME_BTNS[2].w / 2, HOME_BTNS[2].y + HOME_BTNS[2].h / 2]);
  }
  const rb = [HOME_BTNS[2].x + HOME_BTNS[2].w / 2, HOME_BTNS[2].y + HOME_BTNS[2].h / 2];
  if (!xpcShow()) { LEAGUE.xpSim = 0; LEAGUE.xpNew = 0; }   // (A14: year 1 banks quietly: no flight, no line, no tour)
  if (LEAGUE.xpSim >= 1) { flyXP(LEAGUE.xpSim, rb); LEAGUE.xpSim = 0; }   // (simulated: no popup, the tokens just fly like xpNew's)
  if (LEAGUE.xpNew >= 1) {   // XP banked by players at their potential: tokens fly from the ROSTER button to the credits box (after any credits)
    if (!(career.tut && career.tut.xp) && season && !season.offseason) LEAGUE.xpIntro = 1;   // (TUTQ: the XP tour comes the first time he EARNS XP from a game)
    flyXP(LEAGUE.xpNew, rb); LEAGUE.xpNew = 0;
  }
  const plOf = (name, team) => (ROSTER[team] || []).find(q => q.name === name || q.short === name);   // (news popups show player cards)
  if (up.length && !LEAGUE.upgTipSeen) { LEAGUE.upgTipSeen = 1; const me = MATCH.you, cards = up.map(n => plOf(n, me)).filter(Boolean).map(p => ({ p, team: me, ico: 'up', icoCol: '#2f9a4a', sub: '+1 READY' }));
    if (cards.length) catPopShow({ title: 'UPGRADES READY', cats: [{ name: 'PRESS +1 ON HIS CARD', cards }], noOpen: true });
    else offPopShow({ title: 'UPGRADES READY', lines: [...wrapLines(up.slice(0, 8).join(', '), 54), '', 'Open the player on your ROSTER and press +1.'] }); }
  const dig = [];   // the week's text news (league, scouts, facilities, staff, job market): ONE popup at the end (newsDigest), never one each
  if (tr.length) dig.push(['AROUND THE LEAGUE', tr.slice(0, 5)]);
  LEAGUE.injNews = [];   // (league injuries: no popup, the Post's wire carries them, written in injNewsAdd)
  LEAGUE.upgNew = []; LEAGUE.tradeNews = []; if (season && !season.offseason) LEAGUE.tradeCards = [];   // (in-season deals were told here: the new-season popup shows the offseason ones)
  scoutWeek();
  { const sn = LEAGUE.scoutNews || []; if (sn.length && scoutsOn() && unlOn('scouts')) dig.push(['SCOUTS', sn.slice(0, 4)]); LEAGUE.scoutNews = []; }
  { const R = LEAGUE.rbk, rx = R ? R.newsX || [] : [], fresh = !!LEAGUE.recFresh;   // the record book: only league / franchise marks that really fell, only on the first home screen after a game; ties and chases stay in the Post
    if (fresh && rx.length && !SETTINGS.hideRecPop && !tutqYear1()) {   // (not in a rookie's first year)
      const cats = rx.slice(-6).map(r => { const p = r.team ? null : plOf(r.n, r.t);
        return { name: `${r.lg ? 'LEAGUE' : 'FRANCHISE'} ${r.sw.toUpperCase()} RECORD`, lines: [], feat: { card: p ? { p, team: r.t } : null, team: r.t, big: r.v, label: r.l, was: r.oldV, wasBy: r.oldBy ? `(${r.oldBy})` : '', mark: r.own ? 'OWN RECORD' : r.lg ? 'LEAGUE' : 'FRANCHISE', markCol: r.lg ? '#c81b1b' : '#2a62b0' } }; });
      catPopShow({ title: 'RECORD BOOK', cats, hide: 'hideRecPop' });
    }
    if (R && (fresh || !season || season.offseason)) { R.news = []; R.chase = []; R.newsX = []; } }
  LEAGUE.recFresh = 0;
  const pn = LEAGUE.pracNews || [];   // (each battle = the two cards, VS between, the winner stamped; old saves' text lines still show as text)
  if (pn.length && !SETTINGS.hideBattlePop && unlOn('battles')) {
    const me = MATCH.you, cats = pn.slice(0, 4).map(b => { if (typeof b === 'string') return { name: 'PRACTICE BATTLE', lines: wrapLines(b, 80) };
      const w = plOf(b.win, me), l = plOf(b.lose, me); if (!w || !l) return { name: `${b.g} BATTLE`, lines: wrapLines(b.line || '', 80) };
      return { name: `${b.g} BATTLE`, lines: [[b.pot ? `▲${b.pot.toFixed(1)}★ POTENTIAL` : '', b.got ? `▲${b.stars.toFixed(1)}★ RATING` : '', b.took ? 'STARTER' : ''].filter(Boolean).join('   ')], feat: { vs: [{ p: w, team: me, win: true }, { p: l, team: me, win: false }], label: b.g } }; });
    catPopShow({ title: 'PRACTICE BATTLES', cats, hide: 'hideBattlePop' });
  }
  LEAGUE.pracNews = [];
  const fn = LEAGUE.facNews || [];
  if (fn.length) dig.push(['FACILITIES', fn]);
  LEAGUE.facNews = [];
  LEAGUE.diffNews = [];
  try { conNews(); } catch (e) { console.warn('contracts', e); }   // (extensions signed, a poach attempt on your staff, deals running out)
  const cn = LEAGUE.coachNews || [];
  if (cn.length) dig.push(['COACHING STAFF', cn]);
  LEAGUE.coachNews = [];
  { const J = LEAGUE.jobs, jn = (J && J.news) || [];   // (the job market's week: offers, cooling, pulls, leaks)
    if (jn.length && jobsOn()) dig.push(['JOB MARKET', jn.slice(-5)]);
    if (J) J.news = []; }
  newsDigest(dig);
  { const S = STAFF[MATCH.you] || {}, seen = LEAGUE.staffAlert || (LEAGUE.staffAlert = {}), ready = [];   // a coordinator with a trait upgrade (3 stars) or a second trait (5 stars) waiting: said once each
    for (const r of ['oc', 'dc']) {
      const c = S[r]; if (!c || tut || GAMEMODE.side || !unlFO()) continue;   // (not seen while the FRONT OFFICE is shut: it shows once it opens)
      if (c.stars >= 5 && !c.trait2) { if (!seen[r + '2']) { seen[r + '2'] = 1; ready.push({ c, t: `${r.toUpperCase()}: SECOND TRAIT` }); } }
      else if (traitUpReady(c) && !seen[r + '1']) { seen[r + '1'] = 1; ready.push({ c, t: `${r.toUpperCase()}: UPGRADE ${String(c.trait || '').toUpperCase()}` }); }
    }
    if (ready.length) catPopShow({ title: 'COACH UPGRADE READY', cats: ready.map(x => ({ name: x.t, lines: ['FRONT OFFICE > his page'], cards: [{ staff: x.c, team: MATCH.you }] })), noOpen: true }); }
  { const g = season && !season.offseason ? goalsEnsure() : null;   // this week's goals, announced once
    if (g && g.fresh && unlOn('goalsW')) { g.fresh = false; if (!SETTINGS.hideGoalsTip) goalsShow('NEW WEEKLY GOALS', true); } }
  if (season && !season.offseason && tradeDeadOn()) {   // the trade deadline: a heads-up three weeks out, and on the last week to deal
    const left = TRADE.deadline - season.week + 1, tag = `${LEAGUE.year}:${season.week}`;
    if ((left === 1 || left === 3) && LEAGUE.ddAlert !== tag) {
      LEAGUE.ddAlert = tag;
      offPopShow({ title: 'TRADE DEADLINE', lines: [left === 1 ? 'Last week to trade. Deal now!' : `${left} weeks left to make trades.`], more: left === 1 ? 'This is the last week to make a trade. After this week\'s game the window closes until after the draft.' : `The trade deadline is ${left} weeks away: trades close after week ${TRADE.deadline - 1}.` });
    }
  }
  if (xpcOn() && unlOn('shop') && !LEAGUE.cap100 && LEAGUE.coins >= CAP.nudge && capOwn() < CAP.max) {   // 100 credits for the first time in this franchise: off to TEAM UPGRADES, the first cap purchase at a discount
    LEAGUE.cap100 = 1; LEAGUE.capSale = 1; autosaveSoon();
    offPopShow({ title: `${CAP.nudge} CREDITS!`, lines: [`More cap = keep your stars. +${fmtM(CAP.step)}`, `FIRST TIME: ${Math.round((1 - CAP.firstOff) * 100)}% OFF`], more: `You have enough credits for a TEAM UPGRADE. More SALARY CAP (+${fmtM(CAP.step)}) is the best first buy: it lets you keep your stars and sign better players.`, price: { was: CAP.cost, now: capCost() },
      btns: [{ label: 'LATER' }, { label: 'TEAM UPGRADES', go: true, on: () => coinGo(false) }] });
  }
  try { xpNudge(); } catch (e) { console.warn('xp nudge', e); }   // (the one XP popup, once)
  try { postEventShow(); } catch (e) { console.warn('post', e); }   // (a midweek event from the Post)
  offersShow();   // (other teams' offers for your players)
}

// --- trades (paper_passer_trade_logicv2.pdf) --------------------------------------------------------------
// Every player and pick has a trade value (TV, in points). A team sees it through its own mode (contender / neutral / rebuilding) and a
// deal goes through when what it gets beats what it gives by `accept` (a dice roll a little under), with both payrolls under the cap.
// Windows: the offseason after the draft, and in-season until the deadline after week 10 (TRADE.deadline; off in settings = no deadline). Your picks: this draft and the next two.
const TRADE = {
  capNear: 4, capCredit: 2, capFix: { pay: 0.1, third: 0.2 },   // a deal both like that misses the cap by capNear $M or less: you can PAY capCredit credits per $M (a one-season cap credit) or RESTRUCTURE the incoming man; the computer pays one down itself at accept + capFix.pay, and moves one of its own to a third team at accept + capFix.third
  accept: 1.05, maybe: 0.92, dice: 4, lock: 1.5, deadline: 10, depth: 0.75, weekly: 3, offseason: 7, aiChance: 0.3, bigKeep: 0.75,   // bigKeep = odds a computer deal with a 4+ star player in it is called off anyway (big trades are rare)   // ratio for a yes / for a dice roll; the d6 needed; ratio a contender wants for a 4+ star QB; the last season.week trades are open; every extra incoming asset counts x depth; computer deals tried a week / in the offseason
  base: [0, 2, 6, 17, 42, 90], pay: [0, 1, 2.5, 7, 16, 28],   // TV and fair $M a year by whole stars (half stars in between)
  hi: 13, lo: 7, attr: 0.1, xf: 0.2, xfStar: 0.5,             // best attribute at least hi / at most lo = +- attr; a superstar ability (S) = + xf, a star factor (X) = + xfStar
  // a player's value = the surplus he brings over the years a team controls him: sum of (production - salary) x discount^year x the chance he still plays
  prod: [0, 2, 5, 12, 28, 60],                                // production a year (TV) by whole stars: superlinear, one star is worth far more than several average players
  payTV: 0.7,                                                 // TV a $M of salary costs
  horizon: 5, resign: 0.35,                                   // years looked ahead; past his contract only this share of a year's surplus counts, at a fair salary (he has to be re-signed)
  peak: { QB: [27, 35], RB: [23, 27], WR: [24, 30], TE: [25, 30], OL: [25, 31], DL: [24, 30], LB: [24, 29], CB: [24, 30], S: [24, 30], K: [26, 38] },   // [grows toward his potential until, declines after] by position
  grow: 0.3, decline: { RB: 0.5, QB: 0.3, K: 0.2, def: 0.4 },   // stars a year gained before the peak (never past his potential) / lost after it
  retire: [35, 0.2],                                          // chance a year he retires: 0 up to this age (retireAge; QBs 3 later), + this for every year past it
  ownFloorSt: 4,                                              // a contract year never counts below zero for a man rated this many stars or more (that year) who is in his prime (age <= his group's peak end)
  negFut: 0.15,                                               // share of any other FUTURE contract year's surplus that counts when it is negative (a team can cut him; this season counts in full)
  floor: 0.5, tight: 0.9,                                     // the least a player is worth; x for an incoming player whose salary is more than the team's cap room
  slotGames: 8,                                               // projected draft slot: team rating at week 0, all record after this many games (redone once a week: projSlots)
  pos: { QB: [1.9, 1.5], EDGE: [1.25, 1.2], OT: [1.2, 1.1], WR: [1.1, 1.1], CB: [1.1, 1.1], DT: [1, 1], S: [0.85, 0.8], LB: [0.85, 0.8], G: [0.85, 0.7], TE: [0.8, 0.8], RB: [0.65, 0.6], K: [0.2, 0.15] },   // [value x, fair-salary x] (the draft board ranks by the first too)
  tags: { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', LT: 'OT', RT: 'OT', LG: 'G', C: 'G', RG: 'G', LE: 'EDGE', RE: 'EDGE', DT: 'DT', MLB: 'LB', WLB: 'LB', SLB: 'LB', CB: 'CB', SS: 'S', FS: 'S', K: 'K' },
  // now / disc = how a team weighs this season against later ones (a contender wants help now, a rebuilder is happy to wait)
  mode: { contend: { pick: 0.5, young: 0.95, old: 1.05, star: 1.2, need: 0.25, now: 1.4, disc: 0.78 }, neutral: { pick: 1, young: 1, old: 1, star: 1, need: 0.15, now: 1, disc: 0.85 }, rebuild: { pick: 1.8, young: 1.1, old: 0.8, star: 0.9, need: 0.05, now: 0.6, disc: 0.9 } },   // (the three add up to about the same over five years: only the timing differs)
  needSev: [[0, 1], [1, 0.8], [1.5, 0.65], [2, 0.5], [99, 0]], needK: 2.4, noNeed: 0.95, sugGain: 1, sugPerPos: 2, sugMax: 10,   // a position's weakest starter (stars) -> how big the need is (0-1); a need adds mode.need x needK x that; a player who fills no need x noNeed; suggestions: at least sugGain stars better than your weakest, most per position, most in the list
  pickScale: 0.7, hold: 1.25, holdTop: 1.6,   // pickScale = x every draft pick's trade value; hold / holdTop = x the value a contender / a top-4 team puts on its own 3+ star players when asked to give them up
  surplus: 0.85, bad: -0.25, sweet: 2, sweetCap: 0.5, strapped: 5, shed: 1.1,   // x for a spare at a stocked position; a deal this overpaid (s) needs a sweetener of `sweet` TV per $M a year per year left (at most sweetCap of his TV); under `strapped` $M of cap a team pays x `shed` for dumping salary
  unproven: 0.6, mood: 0.1, condHit: 0.3,   // unproven rookie x; morale +-mood; poor condition up to -condHit
  attrW: 0.5,                                                 // how much his real attribute total (scoreOf, as stars) counts next to his star rating in his base TV (0 = stars only)
  prone: 0.06, proneMin: 0.6,                                 // each injury he has had takes this off his trade value (x), down to proneMin
  future: [1, 0.85, 0.7, 0.6],                                // pick TV x by years out
  starKeep: 4, loyal: 1.35, keepStar: 0.7,                    // stars at starKeep+ are what a team builds around: they're worth x loyal to it when it's asked to give them up, and a computer seller leaves them off the block keepStar of the time (and cuts them last)
};
const lerpTab = (tab, x) => { const i = Math.max(1, Math.min(4, Math.floor(x))); return tab[i] + (tab[i + 1] - tab[i]) * Math.max(0, Math.min(1, x - i)); };
const pickKey = (y, r, o) => `${y}:${r}:${o}`;
const pickOwner = (y, r, o) => (LEAGUE.picks || {})[pickKey(y, r, o)] || o;
const tradeYears = () => { const y0 = LEAGUE.year + (season && season.offseason && OFF && OFF.draftDone ? 1 : 0); return [y0, y0 + 1, y0 + 2]; };
const pickBase = (rnd, slot) => rnd === 1 ? (slot <= 5 ? 90 : slot <= 10 ? 65 : slot <= 20 ? 45 : 30) : rnd === 2 ? (slot <= 16 ? 22 : 16) : [0, 0, 0, 10, 6, 4, 2][rnd] || 1;
const PICK_STEPS = [[90, '1ST TOP 5'], [65, '1ST 6-10'], [45, '1ST 11-20'], [30, '1ST 21+'], [22, '2ND EARLY'], [16, '2ND LATE'], [10, '3RD'], [6, '4TH'], [4, '5TH'], [2, '6TH'], [1, 'LATE 6TH']];
function pickPackage(tv) {   // the picks a value would fetch if he were traded for picks only
  const out = []; let left = tv;
  for (const [v, name] of PICK_STEPS) {
    let n = 0; while (left >= v - 0.001 && n < 9) { left -= v; n++; }
    if (n) out.push(n > 1 ? `${n}x ${name}` : name);
    if (out.length >= 3) break;
  }
  return out.length ? out.join(' + ') : 'NOTHING';
}
const tradeKey = p => TRADE.tags[p.tag] || 'LB';
function overpay(p) {   // $M a year over a fair deal, once he is overpaid by more than a quarter
  const fair = lerpTab(TRADE.pay, p.stars) * TRADE.pos[tradeKey(p)][1];
  return (fair - payOf(p)) / fair < TRADE.bad ? payOf(p) - fair : 0;
}
// his trade value: year by year (TRADE.horizon) his projected stars (growing toward his potential before his position's peak, declining after it) give a
// production, his salary comes off it (a fair one once his contract is up, and only TRADE.resign of that year), each year discounted and weighed by the
// chance he hasn't retired. m = the valuing team's { now, disc } (TRADE.mode; none = a neutral team).
const tvMix = p => { const aStars = Math.max(0.5, Math.min(5, 1 + (scoreOf(p) - 20) / 8)); return p.stars * (1 - TRADE.attrW) + aStars * TRADE.attrW; };   // (attributes count too, not just the star rating)
function tvPlayer(p, m) {
  const best = Math.max(...ATTRS[p.group].map(a => p.raw[a])), M = m || TRADE.mode.neutral, [pv, ps] = TRADE.pos[tradeKey(p)];
  const mixSt = tvMix(p), PS = perfShift(p);   // (PS.shift = how he is playing, in stars: strongest now, fading by TV_PERF.fade a year)
  const [a0, a1] = TRADE.peak[p.group] || [24, 30], dec = TRADE.decline[p.group] || TRADE.decline.def, pot = Math.max(mixSt, p.potential || p.stars), ra = retireAge(p) - (p.group === 'QB' ? 3 : 0);
  let v = 0, v0 = 0, alive = 1, st = mixSt, age = p.age;   // (v0 = the same without his play: the guard below)
  const yearV = (s, own, y) => { s = Math.max(0.5, Math.min(5, s)); const net = lerpTab(TRADE.prod, s) * pv - (own ? payOf(p) : lerpTab(TRADE.pay, s) * ps) * TRADE.payTV; return !own && net <= 0 ? 0 : own && net < 0 && s >= TRADE.ownFloorSt && age <= a1 ? 0 : (own ? (y && net < 0 ? TRADE.negFut : 1) : TRADE.resign) * net; };   // (nobody re-signs a man who isn't worth it; a star in his prime is never a minus while he is under contract)
  for (let y = 0; y < TRADE.horizon; y++) {
    age = p.age + y;
    if (y) { st = age <= a0 ? Math.min(pot, st + TRADE.grow) : age > a1 ? st - dec : st; alive *= 1 - Math.min(0.9, Math.max(0, (ra + y - TRADE.retire[0]) * TRADE.retire[1])); }
    const own = y < (p.years || 1), k = (y ? Math.pow(M.disc, y) : M.now) * alive;
    v += yearV(st + PS.shift * Math.pow(TV_PERF.fade, y), own, y) * k;
    if (PS.shift) v0 += yearV(st, own, y) * k;
  }
  v = Math.max(TRADE.floor, v);
  if (PS.shift) { v0 = Math.max(TRADE.floor, v0); v = Math.max(v0 * (1 - TV_PERF.maxMove), Math.min(v0 * (1 + TV_PERF.maxMove), v)); }   // (a man paid about what he produces would swing wildly on a small shift)
  if (best >= TRADE.hi) v *= 1 + TRADE.attr; else if (best <= TRADE.lo) v *= 1 - TRADE.attr;
  v *= p.sagaTV || 1;   // (saga news moves it: ARC_FX tv)
  if (p.tier === 'X') v *= 1 + TRADE.xfStar; else if (p.tier === 'S') v *= 1 + TRADE.xf;
  if (p.rookie && !p.proven) v *= TRADE.unproven;   // (an unproven rookie has not shown anything yet)
  if (season && ROSTER[season.team] && ROSTER[season.team].includes(p)) {   // (his mood and health, for your own players)
    v *= 1 + TRADE.mood * (LEAGUE.morale - 50) / 50;
    if (SETTINGS.injuries && p.cond != null) v *= 1 - TRADE.condHit * (1 - condOf(p) / 100);
  }
  if (SETTINGS.injuries && p.injN) v *= Math.max(TRADE.proneMin, 1 - TRADE.prone * p.injN);   // (frequently injured: worth less)
  if (SETTINGS.injuries && p.inj && p.inj.weeks > 0) v *= p.inj.weeks > (season ? Math.max(0, SEASON_WEEKS - season.week + 1) : 17) ? 0.3 : 0.7;   // (and less again while hurt)
  return v * (1 + Math.max(-TV_PERF.down, Math.min(TV_PERF.up, TV_PERF.k * PS.z * PS.w)));   // (a small extra for recent form)
}
// how he has actually played: a per-game score by position (perfScore) against this season's starters at his position (perfLeague: z = SDs from
// their mean; last season counts x lastK), turned into "played like an N-star" and blended into his rating in tvPlayer (perfShift), trusted by
// real games played (n / (n + trust)). Scrimmages / tutorial / no lines = neutral.
const TV_PERF = {
  k: 0.05, up: 0.1, down: 0.1,             // end multiplier: x (1 + k x z x trust), capped at +up / -down
  mix: 0.5, cap: 1, fade: 0.7,             // share of (played-like stars - rating) that moves his rating; played-like is kept within +-cap stars of his rating; x fade a year ahead
  maxMove: 0.5,                            // his play never moves the base value by more than this share (before the end multiplier, so about +-0.6 in all)
  zMax: 2.5, trust: 6, minSn: 20,          // z clamp; games for half trust; a game counts if he started or played minSn+ snaps
  minGames: 3, minN: 3, lastK: 0.5,        // league games per starter before this season's baseline stands alone (blended toward last season until then); starters needed for a baseline; last season's weight
  sdMin: { st: 0.25, sc: 0.05 },           // floors on the SD of starters' stars / of scores (x |mean|)
  base: { ypc: 4.2, succ: 0.44, yprr: 1.4, ctch: 0.62, fg: 0.84, xp: 0.95 },   // a rate with no attempts behind it counts as this
  w: {   // weights of each position's score (vol = per-game yards + 20 a TD, per 100)
    QB: { eff: 1, vol: 2, to: 1.5 },                         // eff = adjusted net yards / attempt (xanya), to = picks + lost fumbles a game
    RB: { ypc: 0.5, succ: 4, vol: 2, to: 1.5 },              // succ = successful plays / plays (ok / on)
    WR: { yprr: 1, ctch: 2, drop: 4, vol: 2 },               // yards per route run, catch %, drops per target
    TE: { yprr: 1, ctch: 2, drop: 4, vol: 2, blk: 0.02 },    // + blocking grade (xGrade TE, 0-100)
    OL: { g: 0.1 }, DL: { g: 0.1 }, LB: { g: 0.1 }, CB: { g: 0.1 }, S: { g: 0.1 },   // grade (xGrade, 0-100)
    K: { b: [1, 1.3, 1.7, 2.2], fg: 1, xp: 0.3 },            // FG % weighted by distance bucket (<30, 30s, 40s, 50+), XP %
  },
};
function perfScore(t, grp) {   // per-game score of a pstSum total (needs t.gp); higher = better; null = nothing to judge
  const W = TV_PERF.w[grp], B = TV_PERF.base, n = t.gp || 0, r = (a, b, d) => b > 0 ? a / b : d;
  if (!W || !n) return null;
  if (W.g) return W.g * xGrade(t, grp);
  if (grp === 'QB') return t.pa + t.sq ? W.eff * xanya(t) + W.vol * (t.py + t.cy + 20 * (t.pt + t.ct)) / n / 100 - W.to * (t.pi + t.fl) / n : null;
  if (grp === 'RB') return t.ca + t.tg ? W.ypc * r(t.cy, t.ca, B.ypc) + W.succ * r(t.ok, t.on, B.succ) + W.vol * (t.cy + t.ry + 20 * (t.ct + t.rt)) / n / 100 - W.to * t.fl / n : null;
  if (grp === 'WR' || grp === 'TE') {
    if (!(t.tg + t.rr + (W.blk ? t.rbn + t.pbn : 0))) return null;
    return W.yprr * r(t.ry, t.rr, B.yprr) + W.ctch * r(t.rc, t.tg, B.ctch) - W.drop * r(t.dr, t.tg, 0) + W.vol * (t.ry + 20 * t.rt) / n / 100 + (W.blk ? W.blk * xGrade(t, 'TE') : 0);
  }
  if (grp === 'K') {
    let wa = 0, wm = 0; for (let i = 1; i <= 4; i++) { wa += W.b[i - 1] * (t['a' + i] || 0); wm += W.b[i - 1] * (t['m' + i] || 0); }
    const fg = wa ? wm / wa : t.fa ? t.fg / t.fa : null, xp = t.xa ? t.xp / t.xa : null;
    return fg == null && xp == null ? null : W.fg * (fg == null ? B.fg : fg) + W.xp * (xp == null ? B.xp : xp);
  }
  return null;
}
// his lines of this season and last: [{ s: score, n: real games }, same for last season] (null = none). Folded seasons (gp) count as their games.
function perfParts(name, grp) {
  const yr = LEAGUE.year, cur = [], last = [], real = g => g.gp ? Math.min(g.gp, Math.max(g.gs || 0, Math.floor((g.sn || 0) / TV_PERF.minSn))) : (g.gs || g.sn >= TV_PERF.minSn ? 1 : 0);
  for (const g of pstGames(name)) if (g.yr > 0 && (g.yr === yr || g.yr === yr - 1) && real(g)) (g.yr === yr ? cur : last).push(g);
  const part = gs => { if (!gs.length) return null; const s = perfScore(pstSum(gs), grp); return s == null ? null : { s, n: gs.reduce((a, g) => a + real(g), 0) }; };
  return [part(cur), part(last)];
}
// league baselines per position: mean / SD of this season's starters' scores (now), last season's (last), and of their stars (st). Rebuilt once a week.
let PERF_LG = null;
const perfTag = () => season ? `${LEAGUE.year}:${season.week}:${season.offseason ? 1 : 0}` : '-';
function perfLeague() {
  const tag = perfTag(); if (PERF_LG && PERF_LG.tag === tag) return PERF_LG;
  const acc = {}, ms = (a, fl) => { const m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / a.length); return { m, sd: Math.max(sd, fl(m)) }; };
  for (const k of Object.keys(ROSTER)) {
    if (!NFL[k]) continue;
    for (const p of startersOf(k)) {
      if (!p || !p.name || !TV_PERF.w[p.group]) continue;
      const a = acc[p.group] || (acc[p.group] = { c: [], l: [], st: [], g: 0, n: 0 }), [c, l] = perfParts(p.name, p.group);
      a.st.push(p.stars || 0); a.n++;
      if (c) { a.c.push(c.s); a.g += c.n; }
      if (l) a.l.push(l.s);
    }
  }
  const G = {}, scFl = m => Math.abs(m) * TV_PERF.sdMin.sc + 1e-6;
  for (const grp in acc) {
    const a = acc[grp], cur = a.c.length >= TV_PERF.minN ? ms(a.c, scFl) : null, last = a.l.length >= TV_PERF.minN ? ms(a.l, scFl) : null, f = Math.min(1, a.g / a.n / TV_PERF.minGames);
    const now = !cur ? null : f >= 1 ? cur : last ? { m: last.m + (cur.m - last.m) * f, sd: last.sd + (cur.sd - last.sd) * f } : null;   // (early season: leans on last season, or no baseline yet)
    G[grp] = { now, last, st: ms(a.st, () => TV_PERF.sdMin.st) };
  }
  return (PERF_LG = { tag, G });
}
// { shift (stars added to his rating now), z (SDs from his position's starters), w (trust 0-1) }; cached per player per week (tvPlayer runs for every roster in aiTrades)
const PERF_NONE = Object.freeze({ shift: 0, z: 0, w: 0, perfSt: null });
const perfCache = new Map();
function perfShift(p) {
  if (!p || !p.name || !LEAGUE || !season || GAMEMODE.side || tut || !TV_PERF.w[p.group]) return PERF_NONE;
  const L = perfLeague(), ck = `${L.tag}:${p.group}`, hit = perfCache.get(p.name);
  if (hit && hit.k === ck) return hit.v;
  const g = L.G[p.group], [c, l] = g ? perfParts(p.name, p.group) : [null, null], zc = (s, b) => Math.max(-TV_PERF.zMax, Math.min(TV_PERF.zMax, (s - b.m) / b.sd));
  let zs = 0, ws = 0;
  if (c && g.now) { zs += zc(c.s, g.now) * c.n; ws += c.n; }
  if (l && g.last) { const k = TV_PERF.lastK * l.n; zs += zc(l.s, g.last) * k; ws += k; }
  let v = PERF_NONE;
  if (ws > 0) {
    const z = zs / ws, w = ws / (ws + TV_PERF.trust), mix = tvMix(p), perfSt = Math.max(mix - TV_PERF.cap, Math.min(mix + TV_PERF.cap, g.st.m + z * g.st.sd));
    v = { shift: (perfSt - mix) * TV_PERF.mix * w, z, w, perfSt };
  }
  perfCache.set(p.name, { k: ck, v });
  return v;
}
// each team's mode, projected draft slot (1 = the worst team) and payroll, worked out once per evaluation (TCX = null makes it redo)
let TCX = null;
function tcx() {
  if (TCX) return TCX;
  const T = season ? seasonTable() : {}, teams = Object.keys(ROSTER).filter(k => NFL[k]), X = {}, S = projSlots();
  const norm = k => { const st = teamStars(k); return (st.off + st.def - 2) / 8; };
  teams.forEach(k => {
    const r = T[k], g = r ? r.w + r.l + r.t : 0, pct = g >= 4 ? winPct(r) : null, n = norm(k), ages = [...startersOf(k)].map(p => p.age), i = (S[k] || 16) - 1;
    const old = ages.length && ages.reduce((t, a) => t + a, 0) / ages.length > 29, hi = pct != null ? pct >= 0.6 : n >= 0.7, lo = pct != null ? pct <= 0.35 : n <= 0.3;
    const rb = rbOf(k);
    X[k] = { slot: i + 1, top: i >= teams.length - 4, mode: rb >= 0.5 || old || lo ? 'rebuild' : hi && rb < 0.2 ? 'contend' : 'neutral', rb, pay: payroll(k), cap: capOf(k) };
  });
  return TCX = X;
}
// every team's projected draft slot (1 = the worst team picks first): its rating at first, its record more and more as the games go by (TRADE.slotGames).
// Worked out once a week and kept on LEAGUE.slotC, so a pick's value holds still between games.
function projSlots() {
  const tag = season ? `${LEAGUE.year}:${season.week}:${season.offseason ? 1 : 0}:${season.team}` : '-', hit = LEAGUE.slotC;
  if (hit && hit.tag === tag) return hit.m;
  const T = season ? seasonTable() : {}, teams = Object.keys(ROSTER).filter(k => NFL[k]), m = {};
  const strength = k => { const st = teamStars(k), r = T[k], g = r ? r.w + r.l + r.t : 0, w = Math.min(1, g / TRADE.slotGames); return (1 - w) * (st.off + st.def - 2) / 8 + w * (r ? winPct(r) : 0.5); };
  teams.map(k => [k, strength(k)]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).forEach(([k], i) => { m[k] = i + 1; });
  LEAGUE.slotC = { tag, m };
  return m;
}
const pickSlot = a => { const s = projSlots()[a.orig] || 16; return a.year > tradeYears()[0] ? Math.round(16.5 + (s - 16.5) * 0.7) : s; };   // (a future pick: a bad team's counts as a high pick, a good one's as a late one, but less surely)
// a pick = the chart at its projected slot x the class. The coming draft: how the valuing team k's own scouts see that part of the visible class (boardFactor:
// top 5 / rest of round 1 / round 2 / later; no team = the public board). Later drafts: an average class and TRADE.future's discount (nobody has seen them).
function pickTV(a, k) {
  const out = Math.max(0, a.year - tradeYears()[0]), slot = pickSlot(a);
  return pickBase(a.round, slot) * TRADE.future[Math.min(out, 3)] * TRADE.pickScale * (out ? 1 : boardFactor(k, boardBand(a.round, slot)));
}
// the trade screen's tag on a pick: 'proj #N · STRONG' (the class as YOUR scouts see it at that pick; later drafts have no class to look at)
function pickTag(a) {
  const slot = pickSlot(a), n = (a.round - 1) * Object.keys(projSlots()).length + slot;
  return `proj #${n} · ${a.year > tradeYears()[0] || !boardClass() || boardLive(boardClass()) ? 'CLASS ?' : boardLabel(boardFactor(season.team, boardBand(a.round, slot)), BOARD.tag)}`;
}
function stockedAt(k, p) {   // his group's weakest starter on team k (0 = a hole)
  const n = STARTERS[p.group] || 1, G = ROSTER[k].filter(q => q.group === p.group).sort((x, y) => y.stars - x.stars);   // (a roster only names its best players: the rest of a lineup is unnamed backups)
  return G.length ? G[Math.min(n, G.length) - 1].stars : 0;
}
// team needs (like the ? on the home screen): a position group whose weakest starter is a hole or a weak one. sev 0-1; your own empty starting spots count as holes
const needSev = weak => TRADE.needSev.find(([w]) => weak <= w)[1];
function teamNeeds(k) {
  const me = season && k === season.team, out = {};
  for (const g of Object.keys(STARTERS)) {
    if (g === 'K') continue;
    const weak = me && ROSTER[k].filter(q => q.group === g && !isOut(q)).length < STARTERS[g] ? 0 : stockedAt(k, { group: g }), sev = needSev(weak);
    if (sev > 0) out[g] = { g, weak, sev, side: OFF_GROUPS.includes(g) ? 'off' : 'def' };
  }
  return out;
}
const needList = k => Object.values(teamNeeds(k)).sort((a, b) => b.sev - a.sev).map(n => n.g);
// players worth going after for `me`: he fills a need, is at least a star better than the weakest starter there, and the price (their view of him) stays sane
function tradeSuggestions(me) {
  const N = teamNeeds(me), out = [];
  TCX = null;
  for (const k of Object.keys(ROSTER)) {
    if (!NFL[k] || k === me) continue;
    for (const p of ROSTER[k]) {
      const nd = N[p.group];
      if (!nd || p.stars < nd.weak + TRADE.sugGain || p.stars < 2) continue;
      const cost = tvFor({ kind: 'player', p, team: k }, k, false), gain = Math.min(3, p.stars - nd.weak);
      out.push({ k, p, nd, cost, gain, cap: payroll(me) + payOf(p) <= capOf(me), score: nd.sev * gain / Math.sqrt(1 + cost / TRADE.base[3]) });
    }
  }
  out.sort((a, b) => b.score - a.score);
  const seen = {}, top = [];
  for (const s of out) { seen[s.p.group] = (seen[s.p.group] || 0) + 1; if (seen[s.p.group] <= TRADE.sugPerPos) top.push(s); if (top.length >= TRADE.sugMax) break; }
  return top;
}
function sugPage(i, L) {
  const n = L.length + 1, k = (i % n + n) % n, nav = [{ label: '◂', keep: true, on: () => { offPop = sugPage(k - 1, L); } }, { label: 'OK' }, { label: '▸', keep: true, on: () => { offPop = sugPage(k + 1, L); } }];
  if (!k) {
    const N = Object.values(teamNeeds(season.team)).sort((a, b) => b.sev - a.sev), lines = N.length ? N.map(x => `  ${x.side === 'off' ? 'OFF' : 'DEF'}  ${x.g.padEnd(3)} ${x.weak ? `weakest starter ${x.weak} stars` : 'EMPTY STARTING SPOT'}`) : ['No needs: every spot has a good starter.'];
    return { title: `YOUR NEEDS  1/${n}`, lines: ['Players who fill these are worth more to you', 'and to the team trading them away...', '', ...lines], btns: nav };
  }
  const s = L[k - 1], p = s.p, t = fmtM(payOf(p));
  return { title: `SUGGESTION  ${k + 1}/${n}`, player: { p, k: s.k, open: () => { TR.sel = { p, k: s.k }; } }, lines: [`${s.k}${p.tag}  ${p.short || p.name}  ${p.stars} STARS  ${p.age}Y`, `Your weakest ${p.group}: ${s.nd.weak ? s.nd.weak + ' stars' : 'empty spot'} (+${+(p.stars - s.nd.weak).toFixed(1)})`, `Pay: ${t} for ${p.years}Y   ${s.cap ? 'FITS UNDER YOUR CAP' : 'SEND SALARY BACK (CAP)'}`, `They value him at about ${Math.round(s.cost)} TV`],
    btns: [nav[0], { label: 'PROPOSE TRADE', go: true, on: () => tradeStart(s.k, p) }, nav[2]] };
}
// --- category popups: a paper card with optional tabs (OFFENSE / DEFENSE), ◂ ▸ arrows between categories and a scrollable body of player cards (and text lines).
// Used by the home screen's "what's missing" ? and the new-season news. catPopShow({ title, tabs: [{ label, cats }] | cats, tab, noOpen, done }); a category is
// { name, lines: [text], cards: [{ p, team, sub } | { empty: 'WR' } | { staff, team }] }. A click on a player card opens his page (unless noOpen).
const CPOP = { x: 70, y: 80, w: 1140, h: 604, top: 176, cols: 3, cw: 270, ch: 248, gap: 24, row: 272, line: 26, featW: 420, win: '#2f7d3a', lose: 'rgba(255,253,244,0.45)' };   // featW / win / lose:'s featured cards (records, practice battles)
const cpHideBtn = rectCache(() => ({ x: CPOP.x + CPOP.w - 250, y: CPOP.y + CPOP.h - 62, w: 220, h: 44 }));   // DON'T SHOW AGAIN (o.hide = the SETTINGS key)
// a red rubber stamp, rotated (WIN, OWN RECORD, ...)
function cpStamp(text, cx, cy, col = '#c81b1b', size = 24, rot = -0.2) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.font = `bold ${size}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 22, h = size + 14;
  ctx.fillStyle = 'rgba(255,253,244,0.82)'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.fillStyle = col; ctx.fillText(text, 0, 2);
  ctx.restore();
}
const cpTabBtn = rectCache(i => ({ x: CPOP.x + 40 + i * 190, y: CPOP.y + 62, w: 176, h: 40 }));
const cpArrow = rectCache(d => ({ x: d ? CPOP.x + CPOP.w - 120 : CPOP.x + 40, y: CPOP.y + 112, w: 80, h: 44 }));
const cpOK = rectCache(() => ({ x: CPOP.x + CPOP.w / 2 - 90, y: CPOP.y + CPOP.h - 66, w: 180, h: 52 }));
const cpView = () => ({ x: CPOP.x + 20, y: CPOP.y + CPOP.top, w: CPOP.w - 40, h: CPOP.h - CPOP.top - 78 });
const cpScrollBtn = rectCache(d => ({ x: CPOP.x + CPOP.w - 66, y: d ? CPOP.y + CPOP.h - 140 : CPOP.y + CPOP.top + 4, w: 46, h: 46 }));
function catPopShow(o) { offPopShow({ title: o.title, custom: catPopCtl(o) }); }
function catPopCtl(o) {
  const S = { tab: o.tab || 0, cat: 0, scroll: 0, t0: performance.now(), view: null };   // (t0 = when this category opened: retirement cards deal in; view = a retired player's page)
  const cats = () => (o.tabs ? o.tabs[S.tab].cats : o.cats);
  const layout = () => {
    const c = cats()[S.cat], V = cpView(), items = [], list = c.cards || []; let y = 0;
    for (const t of c.lines || []) { items.push({ kind: 'line', y, t }); y += CPOP.line; }
    if ((c.lines || []).length) y += 10;
    if (c.feat) {   // a featured layout: one card + its big number (records), or two cards with a VS between them (practice battles)
      const F = c.feat, cw = CPOP.cw, ch = CPOP.ch;
      if (F.vs) { const gap = 120, x0 = (V.w - 2 * cw - gap) / 2; items.push({ kind: 'card', d: F.vs[0], x: x0, y, w: cw, h: ch }, { kind: 'card', d: F.vs[1], x: x0 + cw + gap, y, w: cw, h: ch }, { kind: 'vs', x: V.w / 2, y: y + ch / 2, F }); }
      else { const x0 = (V.w - cw - 30 - CPOP.featW) / 2; items.push(F.card ? { kind: 'card', d: F.card, x: x0, y, w: cw, h: ch } : { kind: 'logo', t: F.team, x: x0, y, w: cw, h: ch }, { kind: 'feat', F, x: x0 + cw + 30, y, w: CPOP.featW, h: ch }); }
      y += ch + 44;
    }
    let i = 0;
    while (i < list.length) {
      if (list[i].staff) { items.push({ kind: 'card', d: list[i], x: (V.w - 360) / 2, y, w: 360, h: 480 }); y += 500; i++; continue; }
      let n = 0; while (i + n < list.length && !list[i + n].staff && n < CPOP.cols) n++;
      const x0 = (V.w - (n * CPOP.cw + (n - 1) * CPOP.gap)) / 2;
      for (let j = 0; j < n; j++) items.push({ kind: 'card', d: list[i + j], x: x0 + j * (CPOP.cw + CPOP.gap), y, w: CPOP.cw, h: CPOP.ch });
      y += CPOP.row; i += n;
    }
    return { items, h: y, V, max: Math.max(0, y - V.h) };
  };
  return {
    draw() {
      if (S.view) {   // a retirement card was clicked: his player page, only STATS and BACK
        popBtnDraw = true; cardStatsOnly = true;
        try { paperBg(); if (statsView && statsView.from === 'retire') drawStatsPage(); else drawPlayerCard(S.view.team, S.view.p, null); } catch (e) { S.view = null; statsView = null; }
        cardStatsOnly = false; popBtnDraw = false;
        return;
      }
      const L = layout(), V = L.V;
      S.scroll = Math.max(0, Math.min(L.max, S.scroll));
      ctx.save(); ctx.fillStyle = 'rgba(30,25,10,0.55)'; ctx.fillRect(0, 0, W, H); uiModal(); ctx.restore();
      resPanel(CPOP.x, CPOP.y, CPOP.w, CPOP.h, [[o.title, null]], RES.bright);
      popBtnDraw = true;
      if (o.tabs) o.tabs.forEach((t, i) => menuBtn(cpTabBtn(i), t.label, S.tab === i ? SEL : RES.bright, 20));
      const cs = cats(), c = cs[S.cat];
      if (cs.length > 1) { menuBtn(cpArrow(0), '◂', RES.bright, 28); menuBtn(cpArrow(1), '▸', RES.bright, 28); }
      popBtnDraw = false;
      ctx.fillStyle = RES.line; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${c.name}   ${S.cat + 1}/${cs.length}`, CPOP.x + CPOP.w / 2, CPOP.y + 134, 760);
      ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
      popBtnDraw = true;
      for (const it of L.items) {
        const y = V.y + it.y - S.scroll;
        if (it.kind === 'line') { if (y > V.y - 30 && y < V.y + V.h) { ctx.fillStyle = RES.line; ctx.font = 'bold 17px monospace'; ctx.textAlign = c.feat ? 'center' : 'left'; ctx.textBaseline = 'middle'; ctx.fillText(it.t, c.feat ? V.x + V.w / 2 : V.x + 24, y + CPOP.line / 2, V.w - 100); } continue; }
        if (it.kind === 'vs') { drawDoodle('bolt', V.x + it.x, y - 26, 84, '#ffd23f'); ctx.fillStyle = RES.line; ctx.font = 'bold 36px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', V.x + it.x, y + 40); if (it.F.label) { ctx.font = 'bold 16px monospace'; ctx.fillText(it.F.label, V.x + it.x, y + 78, 116); } continue; }
        if (it.kind === 'logo') { resPanel(V.x + it.x, y, it.w, it.h, [], RES.bright); drawLogo(it.t, V.x + it.x + it.w / 2, y + it.h / 2, 150); continue; }
        if (it.kind === 'feat') {   // the record: trophy, the new number big, what it is, the old mark struck through
          const F = it.F, x = V.x + it.x;
          drawDoodle(F.ico || 'trophy', x + 54, y + 62, 96, F.col || (typeof RB !== 'undefined' ? RB.color : '#e0b021'));
          ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.font = 'bold 60px monospace'; ctx.fillText(F.big, x + 116, y + 62, it.w - 120);
          ctx.font = 'bold 18px monospace'; ctx.fillText(F.label || '', x + 8, y + 132, it.w - 12);
          if (F.was) {
            ctx.font = 'bold 26px monospace'; ctx.fillStyle = PRICE_TAG.was; const ww = ctx.measureText(F.was).width; ctx.fillText(F.was, x + 8, y + 182);
            ctx.strokeStyle = PRICE_TAG.strike; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 4, y + 186); ctx.quadraticCurveTo(x + 8 + ww / 2, y + 180, x + 12 + ww, y + 176); ctx.stroke();
            if (F.wasBy) { ctx.fillStyle = RES.dim; uiText(F.wasBy, x + 22 + ww, y + 184, it.w - ww - 30, 22, 15, 1, undefined, it.w - ww - 30); }
          }
          if (F.mark) cpStamp(F.mark, x + it.w - 90, y + 222, F.markCol || '#c81b1b', 18, -0.12);
          continue;
        }
        if (y + it.h < V.y || y > V.y + V.h) continue;
        const d = it.d, bb = rectKeep(it, { x: V.x + it.x, y, w: it.w, h: it.h });
        if (d.staff) menuBtn(bb, '', RES.bright, 20, b => drawStaffCard(b, d.staff, d.team));
        else if (d.empty) menuBtn(bb, '', CARD_GRAY, 20, b => {
          ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = 'bold 54px monospace'; ctx.fillText(d.empty, b.x + b.w / 2, b.y + 96);
          ctx.font = 'bold 22px monospace'; ctx.fillText('EMPTY SPOT', b.x + b.w / 2, b.y + 160);
          uiText('an unnamed backup plays here', b.x + b.w / 2, b.y + 196, b.w - 20, 22, 14, 1, '#px monospace', b.w - 20);
        });
        else if (d.retire) {   // a retirement: the card drops in (one after another), then the RETIRED stamp lands on it
          const n = L.items.filter(q => q.kind === 'card').indexOf(it), F = RETIRE_FX, tt = (performance.now() - S.t0) / 1000 - n * F.gap, k = Math.max(0, Math.min(1, tt / F.drop));
          if (tt < 0) continue;
          const e = 1 - (1 - k) * (1 - k), tilt = ((deskHash(d.p.name) % 100) / 100 - 0.5) * 0.08, cxx = bb.x + bb.w / 2, cyy = bb.y + bb.h / 2;
          ctx.save(); ctx.translate(cxx, cyy - (1 - e) * F.from); ctx.rotate(tilt + (1 - e) * 0.5); ctx.translate(-cxx, -cyy); ctx.globalAlpha = Math.min(1, k * 2);
          rosterCard(d.p, bb, d.team, null, null);
          const sk = Math.max(0, Math.min(1, (tt - F.drop) / F.stamp));
          if (sk > 0) {
            ctx.translate(cxx, bb.y + 84); ctx.rotate(-0.22); ctx.scale(2.2 - 1.2 * sk, 2.2 - 1.2 * sk); ctx.globalAlpha = sk;
            ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = '#c81b1b'; ctx.lineWidth = 3; ctx.strokeRect(-84, -22, 168, 44);
            ctx.fillStyle = 'rgba(255,253,244,0.75)'; ctx.fillRect(-82, -20, 164, 40); ctx.fillStyle = '#c81b1b'; ctx.fillText('RETIRED', 0, 2);
          }
          ctx.restore();
          if (d.sub && k >= 1) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(d.sub, bb.x + bb.w / 2, bb.y + bb.h + 12, bb.w - 16, 22, 14, 1, undefined, bb.w - 16); }
        }
        else if (d.p) {
          rosterCard(d.p, bb, d.team, null, null);
          if (d.win === false) { ctx.fillStyle = CPOP.lose; ctx.fillRect(bb.x, bb.y, bb.w, bb.h); }   // (the battle's loser fades back, the winner gets the stamp)
          if (d.win === true) { cpStamp('WIN', bb.x + bb.w - 58, bb.y + 132, CPOP.win, 26, 0.18); drawDoodle('check', bb.x + 34, bb.y + 34, 40, CPOP.win); }
          if (d.ico) drawDoodle(d.ico, bb.x + bb.w - 28, bb.y + 30, 40, d.icoCol || RES.line);
          if (d.sub) { ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(d.sub, bb.x + bb.w / 2, bb.y + bb.h + 12, bb.w - 16, 22, 14, 1, undefined, bb.w - 16); }
        }
      }
      popBtnDraw = false;
      ctx.restore();
      if (L.max > 0) { popBtnDraw = true; menuBtn(cpScrollBtn(0), '▲', RES.bright, 20, undefined, S.scroll > 0); menuBtn(cpScrollBtn(1), '▼', RES.bright, 20, undefined, S.scroll < L.max); popBtnDraw = false; }
      popBtnDraw = true; menuBtn(cpOK(), 'OK', IN_GAME_PAPER.go, 24); if (o.hide) menuBtn(cpHideBtn(), "DON'T SHOW AGAIN", RES.bright, 15); popBtnDraw = false;
    },
    click(pt) {
      if (S.view) {   // (his page: STATS opens the stats page, BACK returns to the cards)
        if (statsView && statsView.from === 'retire') { statsClick(pt); return; }
        if (inBtn(pt, STATS_BTN)) { statsOpen(S.view.p, S.view.team, 'retire'); return; }
        if (inBtn(pt, BACK_BTN)) { S.view = null; statsView = null; }
        return;
      }
      if (inBtn(pt, cpOK())) { offPopClose(); if (o.done) o.done(); return; }
      if (o.hide && inBtn(pt, cpHideBtn())) { SETTINGS[o.hide] = true; saveSettings(); offPopClose(); if (o.done) o.done(); return; }   // (settings can turn it back on)
      if (o.tabs) for (let i = 0; i < o.tabs.length; i++) if (inBtn(pt, cpTabBtn(i))) { S.tab = i; S.cat = 0; S.scroll = 0; S.t0 = performance.now(); return; }
      const n = cats().length;
      if (n > 1) for (const d of [0, 1]) if (inBtn(pt, cpArrow(d))) { S.cat = (S.cat + (d ? 1 : -1) + n) % n; S.scroll = 0; S.t0 = performance.now(); return; }
      const L = layout();
      for (const d of [0, 1]) if (L.max > 0 && inBtn(pt, cpScrollBtn(d))) { S.scroll += (d ? 1 : -1) * CPOP.row; return; }
      const V = L.V;
      const rt = inBtn(pt, V) && L.items.find(i => i.kind === 'card' && i.d.retire && inBtn(pt, { x: V.x + i.x, y: V.y + i.y - S.scroll, w: i.w, h: i.h }));
      if (rt) { S.view = { p: rt.d.p, team: rt.d.team }; return; }   // (a retirement card: his page)
      if (!inBtn(pt, V) || o.noOpen) return;
      const it = L.items.find(i => i.kind === 'card' && i.d.p && inBtn(pt, { x: V.x + i.x, y: V.y + i.y - S.scroll, w: i.w, h: i.h }));
      if (it && season && !GAMEMODE.side && it.d.team !== MATCH.you) { offPopClose();   // (your own man: no trade page)
        tradeOpen(results.screen); TR.sel = { p: it.d.p, k: it.d.team }; TR.awSel = TR.sel; }
    },
    wheel(dy) { S.scroll += dy; },
    arrows(d) { const n = cats().length; if (n > 1 && !S.view) { S.cat = (S.cat + d + n) % n; S.scroll = 0; S.t0 = performance.now(); } },
  };
}
// the home screen's ? on OFFENSE / DEFENSE: what's holding each side's rating back, as player cards
function needsCats(side) {
  const me = season.team, off = side === 'off', R = (ROSTER[me] || []).filter(p => !isOut(p) && !p.benchNext);
  const groups = SIDE_SLOTS[side].filter(g => g !== 'P'), empty = [], starters = [];
  for (const g of groups) {
    const ps = R.filter(p => p.group === g).sort((a, b) => b.stars - a.stars), n = SIDE_W[g].length;
    for (let i = ps.length; i < n; i++) empty.push({ empty: g });
    starters.push(...ps.slice(0, n));
  }
  const weak = starters.filter(p => p.group !== 'K').sort((a, b) => a.stars - b.stars).slice(0, 6), co = (STAFF[me] || {})[off ? 'oc' : 'dc'], xf = starters.filter(p => p.tier === 'X');
  const note = wrapLines('The rating comes from your starters, coordinator, head coach, depth, abilities, veterans, rookies and who is out. It never depends on other teams or the difficulty.', 90);
  return [
    { name: 'EMPTY STARTING SPOTS', lines: empty.length ? ['An unnamed backup plays each of these and drags the rating down a lot.'] : ['Every starting spot is filled.'], cards: empty },
    { name: 'WEAKEST STARTERS', lines: ['Your lowest rated starters: upgrading them lifts the side the most.'], cards: weak.map(p => ({ p, team: me, sub: `${p.group}  ${p.stars} STARS` })) },
    { name: off ? 'OFFENSIVE COORDINATOR' : 'DEFENSIVE COORDINATOR', lines: co ? [!off ? `${co.name}: ${co.stars} stars. More stars = smarter calls, bigger playbook.` : `${co.name}: ${co.stars} stars. ${co.stars < SIDE_TIP.coach ? 'A better one (FRONT OFFICE) lifts the whole side.' : 'A solid coordinator.'}`] : ['No coordinator.'], cards: co ? [{ staff: co, team: me }] : [] },
    { name: 'STAR FACTOR', lines: xf.length ? ['Your star factor starters: each one adds a little to the rating.'] : ['NO STAR FACTOR STARTER: each one adds a little to the rating.', ...note], cards: xf.map(p => ({ p, team: me, sub: `${p.group}  ${p.stars} STARS` })) },
  ];
}
function needsPop(side) {
  const tipCats = k => teamTips(k).map(t => ({ name: t.t, lines: t.lines, cards: [] }));
  catPopShow({ title: 'TEAM TIPS', tabs: [{ label: 'OFFENSE', cats: needsCats('off') }, { label: 'DEFENSE', cats: needsCats('def') }, { label: 'CONDITION', cats: tipCats('cond') }, { label: 'MORALE', cats: tipCats('mor') }], tab: side === 'off' ? 0 : side === 'def' ? 1 : side === 'cond' ? 2 : side === 'mor' ? 3 : 0 });
}
function modeMix(X) {   // a rebuilding team is between 'neutral' and full 'rebuild' by how far in it is (at least 40%)
  if (X.mode !== 'rebuild') return TRADE.mode[X.mode];
  const t = Math.max(0.4, X.rb || 0), N = TRADE.mode.neutral, R = TRADE.mode.rebuild, o = {};
  for (const f in N) o[f] = N[f] + (R[f] - N[f]) * t;
  return o;
}
function tvFor(a, k, inc) {   // team k's view of an asset (inc: it is coming in, so need / surplus / bad contracts count)
  const X = tcx()[k], m = modeMix(X);
  if (a.kind === 'pick') return pickTV(a, k) * m.pick;
  const p = a.p; let v = tvPlayer(p, m);   // (m.now / m.disc: a contender pays for this season, a rebuilder for the later ones)
  if (p.age <= 24) v *= m.young; if (p.age >= 28) v *= m.old; if (p.stars >= 3) v *= m.star;
  if (!inc) {   // (his own star: they hold on to him; a contender, and most of all a top team, keeps its good players over picks)
    if (p.stars >= 3 && (X.top || X.mode === 'contend')) v *= X.top ? TRADE.holdTop : TRADE.hold;
    return p.stars >= TRADE.starKeep ? v * TRADE.loyal : v;
  }
  if (X.cap - X.pay < payOf(p)) v *= TRADE.tight;   // (no cap room for him as it stands: something else has to go)
  const weak = stockedAt(k, p), sev = needSev(weak), need = sev > 0 && p.stars > weak;
  if (need) v *= 1 + m.need * TRADE.needK * sev; else if (weak >= 3 && weak >= p.stars) v *= TRADE.surplus; else v *= TRADE.noNeed;
  const over = overpay(p);
  if (over > 0 && !(X.mode === 'contend' && need)) v -= Math.min(v * TRADE.sweetCap, TRADE.sweet * over * (p.years || 1));   // (a bad contract needs a sweetener)
  return v;
}
function tradeSide(k, recv, give) {   // team k gets `recv` and sends `give`
  const X = tcx()[k], vs = recv.map(a => tvFor(a, k, true)).sort((x, y) => y - x);
  let got = vs.reduce((t, v, i) => t + (i ? v * TRADE.depth : v), 0);   // (roster spots are limited: the best incoming asset counts in full, the rest less)
  const pay = l => l.reduce((t, a) => t + (a.kind === 'player' ? payOf(a.p) : 0), 0), strapped = X.cap - X.pay < TRADE.strapped;
  if (strapped && pay(give) > pay(recv)) got *= TRADE.shed;
  const sent = give.reduce((t, a) => t + tvFor(a, k, false), 0), bad = (0.5 - foSkill(k)) * 2;   // (a poorly run team misjudges deals in its favour's disfavour: it likes lopsided ones; a well run one is pickier, half as much)
  const ratio = sent > 0 ? got / sent * (1 + MGMT.trade * (bad > 0 ? bad : bad / 2)) : Infinity;
  const qb = give.some(a => a.kind === 'player' && a.p.group === 'QB' && a.p.stars >= 4);
  return { ratio, strapped, locked: X.mode === 'contend' && qb && ratio < TRADE.lock };
}
function tradeDecide(k, giveA, getA) {   // the computer team k is offered giveA for getA
  TCX = null;
  const S = tradeSide(k, giveA, getA); let ok, roll = null;
  if (isRival(k)) S.ratio *= RIVAL.trade;   // (a rival wants more from you)
  if (conPerk('say')) S.ratio /= conPerk('say');   // (your HC deal's FINAL SAY perk)
  if (S.locked) ok = false;
  else if (S.ratio >= TRADE.accept) ok = true;
  else if (S.ratio >= TRADE.maybe) { roll = rint(1, 6) + (S.strapped ? 1 : 0); ok = roll >= TRADE.dice; }
  else ok = false;
  return { ok, roll, lock: S.locked, ratio: S.ratio };
}
const assetName = a => a.kind === 'pick' ? `${nflYear(a.year)} ROUND ${a.round}${a.x ? ' (EXTRA PICK)' : a.orig !== a.owner ? ` (${a.orig})` : ''}` : `${a.p.short || a.p.name} ${a.p.tag} ${a.p.stars}★`;
// the same assets inside a sentence (the Post, trade news): "a 2027 2nd-round pick and WR J. Smith"
const assetPhrase = a => {
  if (a.kind !== 'pick') return `${a.p.tag} ${a.p.short || a.p.name}`;
  const pick = `${ordinal(a.round)}-round pick`, named = yearCal ? `${nflYear(a.year)} ${pick}` : pick;
  return (a.x ? 'an extra ' + named : aAn(named)) + (yearCal ? '' : ` in year ${a.year}`) + (!a.x && a.orig !== a.owner ? ` (from ${a.orig})` : '');
};
const assetList = l => { const w = l.map(assetPhrase); return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}` : w[0] || 'nothing'; };
const sameAsset = (a, b) => a.kind === b.kind && (a.kind === 'pick' ? !!a.x === !!b.x && pickKey(a.year, a.round, a.orig) === pickKey(b.year, b.round, b.orig) : a.p === b.p);
const assetTV = a => a.kind === 'pick' ? pickTV(a) : tvPlayer(a.p);
function playersOf(team) { return ROSTER[team].map(p => ({ kind: 'player', p, team })).sort((a, b) => scoreOf(b.p) - scoreOf(a.p) || b.p.stars - a.p.stars); }
function picksOf(team) {
  const teams = Object.keys(ROSTER).filter(k => NFL[k]), out = [];
  for (const y of tradeYears()) for (let r = 1; r <= DRAFT.rounds; r++) {
    for (const o of teams) if (pickOwner(y, r, o) === team) out.push({ kind: 'pick', year: y, round: r, orig: o, owner: team });
    const xo = (LEAGUE.xp || {})[`${y}:${r}`];   // (an extra slot: a round you skipped, carried to this year's draft; tradeable like any pick)
    if (xo && xo.owner === team) out.push({ kind: 'pick', year: y, round: r, orig: xo.orig, owner: team, x: true });
  }
  return out.sort((a, b) => a.year - b.year || a.round - b.round || (a.orig === team ? 0 : 1) - (b.orig === team ? 0 : 1) || (a.x ? 1 : 0) - (b.x ? 1 : 0));
}
function tradeClosed() {   // why trades are shut right now (null = open)
  if (!season) return 'NO SEASON';
  if (!unlOn('trade')) return 'NOT YET: TRADES OPEN NEXT SEASON';   // (the UNLOCKS table)
  if (season.offseason) return null;   // (open through the whole offseason)
  if (tradeDeadOn() && season.week > TRADE.deadline) return `DEADLINE PASSED (AFTER WEEK ${TRADE.deadline})`;   // (season.week = the week to play: open through week deadline's game)
  return null;
}
const tradeDeadOn = () => SETTINGS.deadline !== false;   // settings > FRANCHISE: TRADE DEADLINE on (old settings files have none: on); off = trades stay open all season, for everyone
const bonusSpot = t => [...String(t)].reduce((s, c) => s + c.charCodeAt(0), 0) % 3 === 0;   // some computer teams carry an extra roster spot in a trade (a third of them, fixed per team)
function tradeLegal(me, k, giveA, getA) {   // me sends giveA to k and gets getA: the cap and the rosters have to work out for both
  const pl = l => l.filter(a => a.kind === 'player').map(a => a.p), gp = pl(giveA), tp = pl(getA), tn = t => t === season.team ? 'YOUR TEAM' : `THE ${NFL[t].nick.toUpperCase()}`;
  for (const [t, out, inn] of [[me, gp, tp], [k, tp, gp]]) {
    const was = payroll(t), now = was - out.reduce((s, p) => s + payOf(p), 0) + inn.reduce((s, p) => s + payOf(p), 0);
    if (now > capOf(t) && now > was && !TR.capFree && !(me === season.team && t !== me)) return `${tn(t)} WOULD BE OVER THE SALARY CAP.`;   // (a computer team taking your deal ignores its own cap: aiCapFixTeam sorts it out right after)   // (cap-free trades from the re-sign screen skip this)
    for (const side of [true, false]) {
      const n = ROSTER[t].filter(q => OFF_GROUPS.includes(q.group) === side).length, after = n - out.filter(p => OFF_GROUPS.includes(p.group) === side).length + inn.filter(p => OFF_GROUPS.includes(p.group) === side).length;
      if (after > spotsOf(t, side ? 'off' : 'def') + (t !== season.team && bonusSpot(t) ? 1 : 0) && after > n) return `${tn(t)} HAVE NO ROSTER SPOT ON ${side ? 'OFFENSE' : 'DEFENSE'}. DROP SOMEONE FIRST.`;
    }
  }   // (a computer team left with nobody at a spot fills it itself: a filler plays it, then free agents / the draft)
  return null;
}
function tradeMove(list, from, to) {
  for (const a of list) {
    if (a.kind === 'pick' && a.x) { const xk = `${a.year}:${a.round}`; if (LEAGUE.xp && LEAGUE.xp[xk]) LEAGUE.xp[xk].owner = to; continue; }
    if (a.kind === 'pick') { (LEAGUE.picks || (LEAGUE.picks = {}))[pickKey(a.year, a.round, a.orig)] = to; continue; }
    const R = ROSTER[from], p = a.p, i = R.indexOf(p);
    if (i < 0) continue;
    R.splice(i, 1); abilMoved(p, from); delete p.benchNext; if (krTags[from] === p.name) delete krTags[from];
    if (season && from === season.team) moraleStarGone(p);   // (you sent a star away: the locker room feels it)
    if (typeof OFF !== 'undefined' && OFF && OFF.expiring) { const ex = OFF.expiring.indexOf(p); if (ex >= 0) { OFF.expiring.splice(ex, 1); delete p.ask; if (OFF.rs) { OFF.rs.chk = (OFF.rs.chk || []).filter(q => q !== p); if (OFF.rs.sel === p) OFF.rs.sel = null; } } }   // (traded away with an expiring deal: gone from the contracts page too; his new team has his deal)
    uniqueNum(ROSTER[to], p); ROSTER[to].splice(depthAt(ROSTER[to], p), 0, p);
    p.newWk = season && to === season.team ? 2 : 0;   // (a player new to your team shows a NEW tag for two weeks)
    if (season && to === season.team) { cardShowAdd(p, to, 'TRADED FOR'); pcrBatNew(p, to); }   // (a Career: a man new at his spot means a battle)
  }
  TCX = null;
}
// team k likes a deal that puts it over the cap: { add } = one of their players (not a star they'd keep) whose salary going to you makes the cap work for
// both and they still say yes; else { cuts } = their cheapest-to-lose non-starters, released after the trade until they fit; null = neither works
function tradeCapFix(me, k, giveA, getA) {
  TCX = null;
  const inDeal = new Set([...giveA, ...getA].filter(a => a.kind === 'player').map(a => a.p));
  const adds = playersOf(k).filter(a => !inDeal.has(a.p) && a.p.group !== 'K' && a.p.stars < TRADE.starKeep).sort((a, b) => assetTV(a) - assetTV(b));
  const add = adds.find(a => !tradeLegal(me, k, giveA, [...getA, a]) && tradeSide(k, giveA, [...getA, a]).ratio >= TRADE.accept);
  if (add && Math.random() < 0.6) return { add };
  const out = new Set(getA.filter(a => a.kind === 'player').map(a => a.p)), inn = giveA.filter(a => a.kind === 'player').map(a => a.p);
  const R = ROSTER[k], keep = new Set(Object.keys(STARTERS).flatMap(g => R.filter(q => q.group === g).sort((a, b) => b.stars - a.stars).slice(0, STARTERS[g])));
  let pay = payroll(k) - [...out].reduce((t, p) => t + payOf(p), 0) + inn.reduce((t, p) => t + payOf(p), 0);
  const pool = R.filter(p => !out.has(p) && !keep.has(p) && p.group !== 'K').sort((a, b) => (a.stars - 0.5) / payOf(a) - (b.stars - 0.5) / payOf(b)), cuts = [];
  for (const p of pool) { if (pay <= capOf(k)) break; cuts.push(p); pay -= payOf(p); }
  if (pay <= capOf(k) && cuts.length <= 3) return { cuts };
  return add ? { add } : null;
}
// team k likes a deal but has no roster spot for what it takes in: { add } = one of their non-starters goes to you too (if your side has room), else { cuts } = their least valuable non-starter on that side is released
function tradeSpotFix(me, k, giveA, getA, off) {
  const inDeal = new Set([...giveA, ...getA].filter(a => a.kind === 'player').map(a => a.p));
  const R = ROSTER[k], keep = new Set(Object.keys(STARTERS).flatMap(g => R.filter(q => q.group === g).sort((a, b) => b.stars - a.stars).slice(0, STARTERS[g])));
  const pool = playersOf(k).filter(a => !inDeal.has(a.p) && !keep.has(a.p) && a.p.group !== 'K' && OFF_GROUPS.includes(a.p.group) === off).sort((a, b) => assetTV(a) - assetTV(b));
  const add = pool.find(a => !tradeLegal(me, k, giveA, [...getA, a]) && tradeSide(k, giveA, [...getA, a]).ratio >= TRADE.accept);
  if (add && Math.random() < 0.5) return { add };
  if (pool.length) return { cuts: [pool[0].p] };
  return add ? { add } : null;
}
// the smallest thing of yours that would make the computer team say yes
function tradeCounter(me, k, giveA, getA) {
  const mine = [...picksOf(me), ...playersOf(me)].filter(a => !giveA.some(g => sameAsset(g, a))).sort((a, b) => assetTV(a) - assetTV(b));
  TCX = null;
  for (const a of mine) {
    const S = tradeSide(k, [...giveA, a], getA);
    if (S.ratio >= TRADE.accept && !S.locked && !tradeLegal(me, k, [...giveA, a], getA)) return a;
  }
  return null;
}
// the other teams trade with each other: a seller offers a player or pick and the first partner asset both sides like goes
function aiTrades(me, tries, fire) {   // fire = a teardown team's fire sale: it sells, a contender (if any) buys, every star is for sale
  if (!season || (!season.offseason && tradeDeadOn() && season.week > TRADE.deadline)) return;
  const teams = Object.keys(ROSTER).filter(k => NFL[k] && k !== me);
  for (let t = 0; t < tries; t++) {
    TCX = null;
    if (!fire && Math.random() > TRADE.aiChance) continue;
    const A = fire || pick(teams), others = teams.filter(k => k !== A), con = fire ? others.filter(k => tcx()[k].mode === 'contend') : [], B = pick(con.length ? con : others);
    // every one-for-one swap both teams like (the lower of the two ratios must clear the bar); the pricier ones are likelier
    const sale = [...playersOf(A).filter(a => a.p.stars >= 3 && a.p.group !== 'K' && !a.p.me && !(!fire && a.p.stars >= TRADE.starKeep && !(tcx()[A].rb > 0.4 && a.p.age >= 28) && Math.random() < TRADE.keepStar)), ...(fire ? [] : picksOf(A).filter(a => a.round <= 3))];   // (most of the time their stars aren't for sale)
    const buy = [...playersOf(B).filter(a => a.p.stars >= 2 && a.p.group !== 'K' && !a.p.me), ...picksOf(B)], deals = [];   // (a CAREER's own player moves only through his own trade talk)
    const blunder = Math.random() < AI_SETBACK.blunder;   // (now and then a front office gets fleeced: it takes a deal well under value)
    for (const x of sale) for (const y of buy) {
      const sa = tradeSide(A, [y], [x]), sb = tradeSide(B, [x], [y]);
      if ((blunder ? Math.max(sa.ratio, sb.ratio) >= TRADE.accept && Math.min(sa.ratio, sb.ratio) >= AI_SETBACK.blunderMin : Math.min(sa.ratio, sb.ratio) >= TRADE.accept) && !sa.locked && !sb.locked && !tradeLegal(A, B, [x], [y])) deals.push([x, y, assetTV(x)]);
    }
    if (!deals.length) continue;
    const withPick = deals.filter(d => d[0].kind === 'pick' || d[1].kind === 'pick'), pool = withPick.length && Math.random() < 0.4 ? withPick : deals;
    const [x, best] = pick(pool.sort((a, b) => b[2] - a[2]).slice(0, 5));
    const star = [x, best].find(a => a.kind === 'player' && a.p.stars >= 4);
    if (star && !fire && Math.random() < TRADE.bigKeep) continue;   // (a 4+ star deal: most of the time it falls through)
    tradeMove([x], A, B); tradeMove([best], B, A);
    { const big = [x, best].find(a => a.kind === 'player' && a.p.stars >= 3.5); if (big) { const [fr, tt, gt] = big === x ? [A, B, best] : [B, A, x], text = `${fr} sends ${assetPhrase(big)} to ${tt} for ${assetPhrase(gt)}`; postNote('trade', { text }, { w: 4 + big.p.stars, text }); } }
    if (star && (LEAGUE.tradeNews || (LEAGUE.tradeNews = [])).length < 8) {
      const [from, to, got] = star === x ? [A, B, best] : [B, A, x];
      LEAGUE.tradeNews.push(`${from} sends ${assetPhrase(star)} to ${to} for ${assetPhrase(got)}`);
      (LEAGUE.tradeCards || (LEAGUE.tradeCards = [])).push({ name: star.p.name, from, to, got: assetName(got), gotP: got.kind === 'player' ? got.p.name : null });   // (the new-season popup's trade cards: player, FROM -> TO)
    }
  }
  recalcTeamStars();
}
// a trade you propose costs credits like signing free agents does: signCost (3 for a 1-star up to 25 for a 5-star) per player you get, the lowest rate per pick
const TRADE_COST_K = 0.5;   // trades cost this share of what signing the players / picks would
const tradeCost = getA => Math.round(getA.reduce((t, a) => t + (a.kind === 'player' ? signCost(a.p) : OFFSEASON.signCost[0]), 0) * TRADE_COST_K);
// the other teams make YOU offers for your players (popups on the home screen after a game, then gone): mostly fair, now and then a bit bad or a bit good
// for you, never lopsided. Accepting costs no credits.
const OFFERS = { life: [2, 4], chance: 0.2, max: 3, fair: [0.9, 1.1], bad: [0.75, 0.9], good: [1.1, 1.3], pBad: 0.15, pGood: 0.15, minAI: 0.8, tries: 12,   // odds per slot per week; most offers a week; their asset's value / yours; odds of a worse / better one; the least the proposing team must like it (its own ratio)
  multi: 0.45, give2: 0.35, getMax: 3, combos: 40 };   // odds an offer is a package (several players / picks); of it also asking for a 2nd player of yours; most assets they put in; combos tried
let PENDING_OFFERS = [];
const tvSum = L => L.reduce((t, a) => t + (assetTV(a) || 0), 0);
// an offer as it waits in LEAGUE.offers: asset refs (trRef, like savedTrades) so it saves with the franchise. off = made in the offseason
const offerMake = (team, give, get) => ({ me: season.team, team, give: give.map(trRef), get: get.map(trRef), yr: LEAGUE.year, off: !!season.offseason, exp: season.week + rint(OFFERS.life[0], OFFERS.life[1]) });
// how an offer is pitched: the value band of what it sends back, and whether it may be a package
function offerRoll() {
  const r = Math.random();
  return [r < OFFERS.pBad ? OFFERS.bad : r < OFFERS.pBad + OFFERS.pGood ? OFFERS.good : OFFERS.fair, Math.random() < OFFERS.multi];
}
// team A's offer for `give` (your assets): players / picks of theirs worth about that, that both sides can take. null = none
function offerFrom(me, A, give, band, multi) {
  const tv = tvSum(give) || 1, pool = [...playersOf(A).filter(a => a.p.group !== 'K'), ...picksOf(A)];
  const ok = get => { const q = tvSum(get) / tv; return q >= band[0] && q <= band[1] && !tradeLegal(me, A, give, get) && tradeSide(A, give, get).ratio >= OFFERS.minAI; };
  if (multi) for (let c = 0; c < OFFERS.combos; c++) {   // (a package: 2-3 of their assets, each worth less than the whole)
    const n2 = rint(2, OFFERS.getMax), L = pool.filter(y => assetTV(y) < tv), s = [];
    while (s.length < n2 && L.length) s.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]);
    if (s.length >= 2 && ok(s)) return s;
  }
  const cand = pool.filter(y => ok([y]));
  return cand.length ? [pick(cand)] : null;
}
const offerTeams = me => Object.keys(ROSTER).filter(k => NFL[k] && k !== me);
function aiOffers(me) {
  PENDING_OFFERS = [];
  if (!season || season.offseason || tradeClosed() || pcrOn()) return;   // (offers go to a coach: never in a CAREER)
  for (let n = 0; n < OFFERS.max; n++) {
    if (Math.random() > OFFERS.chance) continue;
    TCX = null;
    const mine = playersOf(me).filter(a => a.p.stars >= 2 && a.p.group !== 'K' && !PENDING_OFFERS.some(o => o.give.some(g => g.name === a.p.name)));
    if (!mine.length) continue;
    const [band, multi] = offerRoll();
    for (let t = 0; t < OFFERS.tries; t++) {   // (a team and a player of yours at random until its assets add up to about what he is worth)
      const x = pick(mine), A = pick(offerTeams(me));
      if (x.p.stars >= 4 && Math.random() < TRADE.bigKeep) continue;   // (unasked offers for your 4+ star players are rare)
      const give = [x];
      if (multi && Math.random() < OFFERS.give2) { const x2 = pick(mine.filter(a => a !== x)); if (x2) give.push(x2); }
      const get = offerFrom(me, A, give, band, multi);
      if (get) { PENDING_OFFERS.push(offerMake(A, give, get)); break; }
    }
  }
}
const SHOP_HIM = { offers: 5, mood: { HAPPY: -8, FINE: -5, UNHAPPY: -2 } };   // most teams that answer; his morale when you put him out there, by his mood
// SHOP HIM: you call around the league about one of yours and open the offers. Once a player a week (once an offseason): again = just his offers.
// story = the locker room choice: no morale cost (the choice has its own) and a popup instead of jumping to the screen
function shopHim(p, story) {
  if (!season || pcrOn() || (!story && parkedBlock())) return;
  const why = tradeClosed(), me = season.team;
  if (why) { if (!story) offPopShow({ title: 'TRADES CLOSED', lines: [`${why}.`] }); return; }
  const stamp = `${LEAGUE.year}:${season.offseason ? 'off' : season.week}`, done = LEAGUE.shopped || (LEAGUE.shopped = {});
  const his = o => o.give.some(r => r.kind === 'player' && r.name === p.name);
  if (done[p.name] !== stamp) {
    done[p.name] = stamp;
    if (!story) moraleShift(p, SHOP_HIM.mood[conMood(p)]);
    TCX = null;
    const give = [{ kind: 'player', p, team: me }], teams = offerTeams(me), found = [];
    while (teams.length && found.length < SHOP_HIM.offers) {
      const A = teams.splice(Math.floor(Math.random() * teams.length), 1)[0], get = offerFrom(me, A, give, ...offerRoll());
      if (get) found.push(offerMake(A, give, get));
    }
    LEAGUE.offers = offerList().filter(o => !(his(o) && found.some(f => f.team === o.team))).concat(found);
    autosaveSoon();
  }
  const live = offerList().filter(offerLive), mine = live.filter(his);
  if (!mine.length) { offPopShow({ title: 'NO TAKERS', lines: [`Nobody is biting on ${p.name} right now.`] }); return; }
  LEAGUE.offers = mine.concat(live.filter(o => !his(o)));   // (his offers head the list)
  const go = () => { results.screen = 'staff'; staffView.sel = null; tradeOpen('staff'); offersOpen(); };
  if (story) offPopShow({ title: 'TRADE OFFERS', lines: [`${plural(mine.length, 'team')} called about ${p.name}.`], btns: [{ label: 'LATER' }, { label: 'GO TO OFFERS', go: true, on: go }] });
  else { tradeOpen(results.screen); offersOpen(); }
}
function offerAccept(o) {
  const me = season.team, give = o.give.map(r => trFind(r, me)), get = o.get.map(r => trFind(r, o.team));
  const why = give.includes(null) || get.includes(null) ? 'SOMETHING IN THIS OFFER IS NO LONGER AVAILABLE.' : tradeClosed() ? 'TRADES ARE CLOSED.' : tradeLegal(me, o.team, give, get);
  if (why) { offPopShow({ title: 'CAN\'T DO THAT', lines: wrapLines(why, 54) }); return; }
  tradeMove(give, me, o.team); tradeMove(get, o.team, me);
  if (TR.ret === 'draft') draftReown();   // (picks that changed hands update on the board in place)
  postNote('myTrade', { team: pTeam(me), give: assetList(give), get: assetList(get) }, { w: 12, team: me });
  for (const a of give) if (a.kind === 'player') moveMood(a.p, -1);
  for (const a of get) if (a.kind === 'player') moveMood(a.p, 1);
  recalcTeamStars(); autosaveSoon();
  tradeDonePop(give, get);
}
// TRADE DONE, after every trade of yours: a card for each player / pick under SENT and GOT, then the lines. now = a page tour can't hold it
const TDONE = { w: 540, gap: 12, cols: 3, top: 134, bottom: 604, line: 26 };   // w = a side's width, cols = most cards across it
const tdoneRect = rectCache((side, i) => ({ x: 0, y: 0, w: 270, h: 248 }));
function tradeDonePop(sent, got, lines = [], btn = { label: 'OK' }) {
  const more = lines.flatMap(l => wrapLines(l, 80));
  const on = [sent, got].map(L => L.map(a => a.kind === 'player' ? Object.keys(ROSTER).find(t => ROSTER[t].includes(a.p)) || a.team : null));   // (a card wears the colours of the team he is on now)
  const draw = () => {
    const card = { x: CPOP.x, y: 20, w: CPOP.w, h: CPOP.y + CPOP.h - 26 };
    ctx.save(); ctx.fillStyle = 'rgba(30,25,10,0.5)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
    popCardFrame(card);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    uiTitle('TRADE DONE', W / 2, 62, 34);
    const areaH = TDONE.bottom - TDONE.top - more.length * TDONE.line;
    [sent, got].forEach((L, side) => {
      const mid = W / 2 + (side ? 1 : -1) * (TDONE.w / 2 + 12);
      ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 24px monospace';
      ctx.fillText(side ? 'GOT' : 'SENT', mid, 110);
      const cols = Math.min(L.length, TDONE.cols), rows = Math.ceil(L.length / cols);
      const k = Math.min(1, (TDONE.w - TDONE.gap * (cols - 1)) / (cols * 270), (areaH - TDONE.gap * (rows - 1)) / (rows * 248));
      L.forEach((a, i) => {
        const x = mid - (cols * 270 * k + (cols - 1) * TDONE.gap) / 2 + (i % cols) * (270 * k + TDONE.gap), y = TDONE.top + Math.floor(i / cols) * (248 * k + TDONE.gap);
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k); popBtnDraw = true;
        offAssetCard(a, tdoneRect(side, i), on[side][i]);
        popBtnDraw = false; ctx.restore();
      });
    });
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 18px monospace';
    more.forEach((l, i) => ctx.fillText(l, W / 2, TDONE.bottom - (more.length - 1 - i) * TDONE.line - 8, card.w - 40));
    popBtnDraw = true; menuBtn(cpOK(), btn.label, btn.go ? IN_GAME_PAPER.go : RES.bright, 22); popBtnDraw = false;
    ctx.restore();
  };
  const click = pt => { if (!inBtn(pt, cpOK())) return; btnSndAs('folder'); offPopClose(); if (btn.on) btn.on(); };
  offPopShow({ title: 'TRADE DONE', now: true, custom: { draw, click, wheel() {}, arrows() {} } });
}
const offersNew = () => offerList().filter(o => offerLive(o) && !o.seen).length;   // (the red dots on FRONT OFFICE / TRADES / OFFERS)
function redDot(b, n) {   // a red dot with a number on a button's top-right corner
  if (!n) return;
  const x = b.x + b.w - 6, y = b.y + 6;
  ctx.save(); ctx.fillStyle = '#c81b1b'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x, y + 1); ctx.restore();
}
// offers wait in FRONT OFFICE > TRADES > OFFERS (LEAGUE.offers); the home popup only says who is asking
const offerList = () => LEAGUE.offers || (LEAGUE.offers = []);
// is a saved ref still on that team? (cheap: the red dots ask every frame)
const refHeld = (r, team) => r.kind === 'player' ? ROSTER[team].some(p => p.name === r.name)
  : tradeYears().includes(r.year) && (r.x ? ((LEAGUE.xp || {})[`${r.year}:${r.round}`] || {}).owner === team : pickOwner(r.year, r.round, r.orig) === team);
// (weekly offers stay 2-4 weeks, then the team moves on; offseason ones last until the offseason ends)
const offerLive = o => !!season && o.me === season.team && o.yr === LEAGUE.year && (o.off ? !!season.offseason : o.exp > season.week) && !!ROSTER[o.team]
  && o.give.every(r => refHeld(r, o.me)) && o.get.every(r => refHeld(r, o.team));
function offersShow() {
  if (!unlOn('trade')) { PENDING_OFFERS = []; return; }   // (no trade offers before TRADES opens)
  LEAGUE.offers = offerList().filter(offerLive);
  if (!PENDING_OFFERS.length) return;
  const fresh = PENDING_OFFERS; PENDING_OFFERS = [];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  LEAGUE.offers = LEAGUE.offers.filter(o => !fresh.some(f => f.team === o.team && same(f.give[0], o.give[0]))).concat(fresh);
  autosaveSoon();
  if (LEAGUE.offerTold) return;   // (only the very first offer pops up; after that the red dots on FRONT OFFICE / TRADES count them)
  LEAGUE.offerTold = true;
  const who = [...new Set(fresh.map(o => NFL[o.team].nick))];
  offPopShow({ title: fresh.length > 1 ? 'TRADE OFFERS' : 'TRADE OFFER',
    lines: [...wrapLines(`The ${who.join(', the ')} ${who.length > 1 ? 'have' : 'has'} a trade offer for you.`, 54), '', ...wrapLines('It waits in FRONT OFFICE > TRADES > OFFERS for a few weeks. No need to answer now. From now on new offers show as a red dot on FRONT OFFICE and TRADES.', 54)],
    btns: [{ label: 'LATER' }, { label: 'GO TO OFFERS', go: true, on: () => { results.screen = 'staff'; staffView.sel = null; tradeOpen('staff'); offersOpen(); } }] });   // (straight to the offers screen; its back arrow lands on the trade screen)
}
function offersOpen() {   // the OFFERS button on the trade screen: each offer in full, accept or reject
  LEAGUE.offers = offerList().filter(offerLive);
  if (!LEAGUE.offers.length) { offPopShow({ title: 'NO OFFERS', lines: ['No offers yet. Check back after games.'], more: 'Nobody has made you an offer. Offers come in after games while the trade window is open, and wait 2-4 weeks.' }); return; }
  OFFUI.sel = 0; OFFUI.page = null; results.screen = 'toffers';
}
// the offers screen: the list on the left, the picked offer on the right (what they want from you -> what they give), ACCEPT / REJECT
const OFFUI = { sel: 0, page: null, idx: [0, 0] };   // idx = which asset of a package each side shows (arrows scroll)
const OFF_ROW = rectCache(i => ({ x: 30, y: 104 + i * 76, w: 340, h: 68 }));
const OFF_CARDS = [{ x: 430, y: 130, w: 270, h: 248 }, { x: 830, y: 130, w: 270, h: 248 }];
const OFF_ARROW = rectCache((s, d) => ({ x: OFF_CARDS[s].x + (d ? OFF_CARDS[s].w - 60 : 0), y: 404, w: 60, h: 40 }));
const OFF_ACCEPT = { x: 430, y: 468, w: 270, h: 62 }, OFF_REJECT = { x: 830, y: 468, w: 270, h: 62 };
// one side of an offer as a card: his roster card, or the draft pick
function offAssetCard(a, bb, team) {
  if (a.kind === 'player') { rosterCard(a.p, bb, team, null, `${fmtM(payOf(a.p))} ${a.p.years}Y`); return; }
  menuBtn(bb, '', RES.bright, 20, b => {
    ctx.fillStyle = b.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px monospace'; ctx.fillText('DRAFT PICK', b.x + b.w / 2, b.y + 56);
    ctx.font = 'bold 34px monospace'; ctx.fillText(`ROUND ${a.round}`, b.x + b.w / 2, b.y + 112);
    ctx.font = 'bold 26px monospace'; ctx.fillText(String(nflYear(a.year)), b.x + b.w / 2, b.y + 160);
    uiText(a.x ? 'EXTRA PICK' : a.orig !== a.owner ? `FROM ${NFL[a.orig].nick.toUpperCase()}` : 'THEIR OWN', b.x + b.w / 2, b.y + 200, b.w - 16, 24, 16, 1);
    ctx.fillText(`~${Math.round(assetTV(a))} TV`, b.x + b.w / 2, b.y + 226);
  });
}
const offerAssets = o => [o.give.map(r => trFind(r, o.me)), o.get.map(r => trFind(r, o.team))];
function drawTOffers() {
  const list = season ? offerList().filter(offerLive) : [];
  if (!list.length) { results.screen = 'trade'; return; }
  OFFUI.sel = Math.min(OFFUI.sel, list.length - 1);
  TCX = null; paperBg();
  if (OFFUI.page) {   // a player's full card (either side of the offer)
    drawPlayerPage(OFFUI.page.team, OFFUI.page.p, null);
    menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
    return;
  }
  ctx.fillStyle = RES.line; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TRADE OFFERS', W / 2, 44);
  list.slice(0, 7).forEach((o, i) => {
    const left = o.exp - season.week;
    menuBtn(OFF_ROW(i), '', i === OFFUI.sel ? SEL : RES.bright, 16, b => {
      drawLogo(o.team, b.x + 36, b.y + b.h / 2, 46);
      ctx.fillStyle = b.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 18px monospace'; ctx.fillText(NFL[o.team].nick.toUpperCase(), b.x + 72, b.y + 24, b.w - 84);
      const pk = o.give.length + o.get.length > 2;
      uiText(`${o.off ? 'OFFSEASON' : `${left} WK${left === 1 ? '' : 'S'} LEFT`}${pk ? '  ·  PACKAGE' : ''}`, b.x + 72, b.y + 48, b.w - 84, 20, 13, 1);
    });
    if (!o.seen) redDot(OFF_ROW(i), '!');
  });
  const o = list[OFFUI.sel], sides = offerAssets(o);
  if (o !== OFFUI.cur) { OFFUI.cur = o; OFFUI.idx = [0, 0]; }
  o.seen = true;
  ctx.fillStyle = RES.line; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center';
  ctx.fillText(`THE ${NFL[o.team].nick.toUpperCase()} ASK FOR`, OFF_CARDS[0].x + 135, 106);
  ctx.fillText('AND OFFER', OFF_CARDS[1].x + 135, 106);
  ctx.font = 'bold 60px monospace'; ctx.fillText('▸', (OFF_CARDS[0].x + OFF_CARDS[0].w + OFF_CARDS[1].x) / 2, 254);
  [[sides[0], season.team], [sides[1], o.team]].forEach(([L, t], i) => {
    const bb = OFF_CARDS[i], k = OFFUI.idx[i] = Math.min(OFFUI.idx[i], L.length - 1), a = L[k];
    if (L.length > 1) {   // (a package: arrows scroll through it, the count and total value between them)
      menuBtn(OFF_ARROW(i, 0), '◂', RES.bright, 24, null, k > 0);
      menuBtn(OFF_ARROW(i, 1), '▸', RES.bright, 24, null, k < L.length - 1);
      ctx.font = 'bold 15px monospace'; ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${k + 1} / ${L.length}  ~${Math.round(tvSum(L))} TV`, bb.x + bb.w / 2, 424);
    }
    offAssetCard(a, bb, t);
    if (a.kind === 'player') {
      ctx.font = 'bold 14px monospace'; ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${+scoreOf(a.p).toFixed(2)} PTS  ~${Math.round(assetTV(a))} TV`, bb.x + bb.w / 2, bb.y + 262);
    }
  });
  menuBtn(OFF_ACCEPT, 'ACCEPT', IN_GAME_PAPER.go, 24);
  menuBtn(OFF_REJECT, 'REJECT', IN_GAME_PAPER.red, 24);
  ctx.font = 'bold 14px monospace'; ctx.fillStyle = RES.dim; ctx.textAlign = 'center';
  ctx.fillText(`NO ¤ NEEDED.  THIS OFFER EXPIRES ${o.off ? 'WHEN THE OFFSEASON ENDS' : `AFTER WEEK ${o.exp - 1}`}.`, (OFF_CARDS[0].x + OFF_CARDS[1].x + OFF_CARDS[1].w) / 2, 568);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
}
function offersClick(pt) {
  if (OFFUI.page) { if (!helpClick(pt, OFFUI.page.p) && inBtn(pt, BACK_BTN)) OFFUI.page = null; return; }
  if (inBtn(pt, BACK_BTN)) { results.screen = 'trade'; return; }
  const list = offerList().filter(offerLive), o = list[OFFUI.sel];
  if (o) for (const [i, L, t] of offerAssets(o).map((L, i) => [i, L, i ? o.team : o.me])) {
    const k = Math.min(OFFUI.idx[i], L.length - 1), a = L[k];
    if (L.length > 1) { if (inBtn(pt, OFF_ARROW(i, 0))) { OFFUI.idx[i] = Math.max(0, k - 1); return; } if (inBtn(pt, OFF_ARROW(i, 1))) { OFFUI.idx[i] = Math.min(L.length - 1, k + 1); return; } }
    if (a.kind === 'player' && inBtn(pt, OFF_CARDS[i])) { OFFUI.page = { p: a.p, team: t }; return; }
  }
  const i = list.slice(0, 7).findIndex((_, r) => inBtn(pt, OFF_ROW(r)));
  if (i >= 0) { OFFUI.sel = i; return; }
  if (!o) return;
  const drop = () => { LEAGUE.offers = list.filter(x => x !== o); autosaveSoon(); };
  if (inBtn(pt, OFF_REJECT)) drop();
  else if (inBtn(pt, OFF_ACCEPT)) { drop(); offerAccept(o); }
}
const TR_SUG_BTN = { x: 440, y: 640, w: 220, h: 58 };   // SUGGESTIONS (the cap bar is shortened to make room)   // (bottom row, after ROSTER)
// --- the trade screens: 'trade' = every player in the league (best attribute total first), 'tradeb' = the offer
const TR = { sel: null, page: 0, side: null, pos: 'ALL', team: null, dd: false, ret: 'staff', v: 0, partner: null, give: [], get: [], tab: [0, 1], pg: [0, 0], grp: ['ALL', 'ALL'], pendingGive: null };
const TR_TEAM_BTN = { x: W - 220, y: 12, w: 200, h: 60 },   // (the team filter: where the DEFENSE button was, drawn as its own kind of button, drawTrTeamBtn)
  TR_NEW_BTN = { x: 880, y: 12, w: 160, h: 56 }, TR_GO_BTN = { x: 852, y: 614, w: 250, h: 68 }, TR_STATS_BTN = { x: 660, y: 614, w: 176, h: 68 };   // (both under the attributes card)
const TB = { x: [40, 660], y: 100, w: 580, h: 470, rows: 8 };
const tbTabBtn = rectCache((s, t) => ({ x: TB.x[s] + 12 + t * 156, y: TB.y + 44, w: 148, h: 36 }));
const tbRow = rectCache((s, i) => ({ x: TB.x[s] + 12, y: TB.y + 88 + i * 42, w: TB.w - 24, h: 38 }));
const tbArrow = rectCache((s, d) => ({ x: d ? TB.x[s] + TB.w - 72 : TB.x[s] + 12, y: TB.y + 428, w: 60, h: 34 }));
const tbAssets = s => { const t = s ? TR.partner : season.team; return TR.tab[s] ? playersOf(t).filter(a => TR.grp[s] === 'ALL' || a.p.group === TR.grp[s]) : picksOf(t); };
// PLAYERS tab = his real roster cards, by position group (tabs), 3 x 2 a page (wheel / arrows page through): TV top left, contract big under the card
const TBC = { groups: ['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'], sc: 0.5, cols: 3, rows: 2, gapX: 30, gapY: 8, tag: 22, top: 122, lift: 8, grow: 0.06, pop: 0.18, ease: 12 };
const tbPer = s => TR.tab[s] ? TBC.cols * TBC.rows : TB.rows;
const tbGrpBtn = rectCache((s, i) => { const w = (TB.w - 24) / TBC.groups.length; return { x: TB.x[s] + 12 + i * w, y: TB.y + 86, w: w - 3, h: 30 }; });
const tbCard = rectCache((s, i) => { const cw = 270 * TBC.sc, ch = 248 * TBC.sc, tot = TBC.cols * cw + (TBC.cols - 1) * TBC.gapX, c = i % TBC.cols, r = Math.floor(i / TBC.cols);
  return { x: TB.x[s] + (TB.w - tot) / 2 + c * (cw + TBC.gapX), y: TB.y + TBC.top + r * (ch + TBC.tag + TBC.gapY), w: cw, h: ch + TBC.tag }; });
const TBC_FX = {}, TBC_BB = {};
function tbDrawCard(s, i, a, on) {
  const b = tbCard(s, i), key = `${s}:${a.p.name}`, o = TBC_FX[key] || (TBC_FX[key] = { h: 0, sel: on ? 1 : 0, pop: 0, t: performance.now() }), now = performance.now(), dt = Math.min(0.1, (now - o.t) / 1000); o.t = now;
  const over = hoverPt && inBtn(hoverPt, b) && !offPop;
  o.h += ((over ? 1 : 0) - o.h) * Math.min(1, dt * TBC.ease);
  if (on !== (o.sel > 0.5) && o.pop <= 0) o.pop = 1;   // (just picked / dropped: a little pop)
  o.sel += ((on ? 1 : 0) - o.sel) * Math.min(1, dt * TBC.ease); o.pop = Math.max(0, o.pop - dt * 3);
  const k = 1 + TBC.grow * o.h + TBC.pop * Math.sin(o.pop * Math.PI), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  ctx.save(); ctx.translate(cx, cy - o.h * TBC.lift); ctx.rotate(((deskHash(a.p.name) % 100) / 100 - 0.5) * 0.04 * (1 - o.h)); ctx.scale(k, k); ctx.translate(-cx, -cy);
  if (o.sel > 0.02) { ctx.save(); ctx.globalAlpha = o.sel; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffd23f'; ctx.fillRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10); ctx.restore(); }
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(TBC.sc, TBC.sc);
  rosterCard(a.p, TBC_BB[key] || (TBC_BB[key] = { x: 0, y: 0, w: 270, h: 248 }), a.team, null);
  ctx.restore();
  // TV badge (top left) and the contract tag (under the card, big)
  const tv = `~${Math.round(trTV(a, s))} TV`; ctx.font = 'bold 15px monospace'; const tw = ctx.measureText(tv).width + 12;
  ctx.fillStyle = '#fffdf4'; ctx.fillRect(b.x + 3, b.y + 3, tw, 22); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(b.x + 3, b.y + 3, tw, 22);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tv, b.x + 3 + tw / 2, b.y + 15);
  const ty = b.y + b.h - TBC.tag; ctx.fillStyle = on ? '#ffe680' : '#fffdf4'; ctx.fillRect(b.x, ty, b.w, TBC.tag); ctx.strokeRect(b.x, ty, b.w, TBC.tag);
  ctx.fillStyle = RES.line; ctx.font = 'bold 18px monospace'; ctx.fillText(`${fmtM(payOf(a.p))}/${a.p.years}Y`, cx, ty + TBC.tag / 2 + 1, b.w - 6);
  if (o.sel > 0.5) { ctx.fillStyle = '#2e8b57'; ctx.beginPath(); const kx = b.x + b.w - 16, ky = b.y + b.h - TBC.tag - 18; ctx.arc(kx, ky, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx - 6, ky); ctx.lineTo(kx - 1, ky + 5); ctx.lineTo(kx + 6, ky - 5); ctx.stroke(); }   // (the check: bottom right of the photo, clear of the position tag
  ctx.restore();
}
function tbWheel(e) {   // the mouse wheel over a PLAYERS panel pages its cards
  const pt = pointerPos(e);
  for (const s of [0, 1]) if (inBtn(pt, { x: TB.x[s], y: TB.y, w: TB.w, h: TB.h })) {
    const pages = Math.max(1, Math.ceil(tbAssets(s).length / tbPer(s)));
    if (Math.abs(e.deltaY) > 2) TR.pg[s] = Math.max(0, Math.min(pages - 1, TR.pg[s] + Math.sign(e.deltaY)));
    return true;
  }
  return false;
}
let TR_LIST = { key: '', list: [] };
function trList() {
  const key = `${TR.side}|${TR.pos}|${TR.team}|${TR.v}|${TR.q || ''}`, qq = (TR.q || '').trim().toLowerCase();
  if (TR_LIST.key !== key) TR_LIST = { key, list: Object.keys(ROSTER).filter(k => NFL[k] && (!TR.team || k === TR.team)).flatMap(k => ROSTER[k].map(p => ({ p, k })))
    .filter(({ p }) => !TR.side || OFF_GROUPS.includes(p.group) === (TR.side === 'off')).filter(({ p }) => TR.pos === 'ALL' || (TR.pos === 'BM' ? TR_BM_SET.has(p.name) : p.group === TR.pos))
    .filter(({ p }) => !qq || (p.name && p.name.toLowerCase().includes(qq)))
    .sort((a, b) => scoreOf(b.p) - scoreOf(a.p) || b.p.stars - a.p.stars) };
  return TR_LIST.list;
}
// bookmarked players (the blank bookmark on a trade card / page; BOOKMARKS in the filter menu lists them), saved by name
const TR_BM_KEY = 'pocketPasser.trbm';
let TR_BM_SET = new Set();
try { TR_BM_SET = new Set(JSON.parse(localStorage.getItem(TR_BM_KEY)) || []); } catch (e) {}
const TR_BM = ROSTER_CARDS.map(bb => ({ x: bb.x + 18, y: bb.y + 10, w: 30, h: 40 }));
const TR_TABS = [1, 2, 3, 4].map(i => ({ x: 270 + i * 188, y: 640, w: 168, h: 58 }));   // the folder tabs: same size, clear of BACK and the ? tip (slot 0 = SEARCH, TR_SEARCH)
// SEARCH (the first folder tab): typing a name filters the list to players whose name holds the text (any team, any case; side / position / team filters still apply)
const TR_SEARCH = { tab: SRCH.btn, box: SRCH.box, max: 18 };   // (the magnifier top left beside OFFENSE / DEFENSE: srchDraw)
const TR_SRCH = { st: null, k: 'q', f: 'qFoc', max: TR_SEARCH.max, on: () => { TR.page = 0; TR.v++; } };
const trSrch = () => { TR_SRCH.st = TR; return TR_SRCH; };
function trSearchDraw() { srchDraw(trSrch()); }
function trSearchFocus(on) { srchFocus(trSrch(), on); }
// typing while the search field has the focus: true = the key was taken (so no game key fires)
function trSearchKey(e) {
  if (!results || results.screen !== 'trade' || !TR.qFoc || TR.sel || teamPick) return false;
  return srchKey(trSrch(), e);
}
function trSearchClick(pt) { return srchClick(trSrch(), pt); }   // true = taken
const TR_FLAG = ROSTER_CARDS.map(bb => ({ x: bb.x + 54, y: bb.y + 10, w: 84, h: 40 }));   // sticky flag spot (your own players)
function trBookmark(p) {
  if (TR_BM_SET.has(p.name)) TR_BM_SET.delete(p.name); else TR_BM_SET.add(p.name);
  try { localStorage.setItem(TR_BM_KEY, JSON.stringify([...TR_BM_SET])); } catch (e) {}
  TR.v++;   // (the BOOKMARKS list changes)
}
const trDDItems = () => [...FA_POSITIONS.filter(pos => pos === 'ALL' || !TR.side || OFF_GROUPS.includes(pos) === (TR.side === 'off')), 'BM']
  .map((pos, i) => ({ label: pos === 'BM' ? 'BOOKMARKS' : pos, pos, b: { x: FA_TITLE_BTN.x, y: FA_TITLE_BTN.y + FA_TITLE_BTN.h + 4 + i * 38, w: FA_TITLE_BTN.w, h: 36 } }));
function tradeOpen(ret) { if (parkedBlock()) return; TR.ret = ret; TR.sel = null; TR.page = 0; TR.dd = false; TR.q = ''; if (TR.qFoc) trSearchFocus(false); TR.v++; TCX = null; results.screen = 'trade'; }
function tradePartner(k) {   // a team was picked to trade with
  TR.partner = k; TR.give = TR.pendingGive || []; TR.get = []; TR.tab = TR.give.length ? [1, 0] : [0, 1]; TR.pg = [0, 0]; TR.grp = ['ALL', 'ALL']; TR.pendingGive = null;
  teamPick = null; results.screen = 'tradeb';
}
function tradeStart(k, p) {   // PROPOSE TRADE (another team's player) / TRADE HIM (yours: pick a team yourself)
  const why = tradeClosed(), me = season.team;
  if (why) { offPopShow({ title: 'TRADES CLOSED', lines: [`${why}.`], more: `${why}. Trades run until the deadline after week ${TRADE.deadline}, and again after the draft.` }); return; }
  if (k === me) { TR.pendingGive = [{ kind: 'player', p, team: me }]; teamPick = 'tradePartner'; pickConf = 'AFC'; return; }
  TR.pendingGive = null; tradePartner(k);
  TR.get = [{ kind: 'player', p, team: k }]; TR.tab = [0, 1]; TR.grp = ['ALL', p.group]; TR.pg = [0, Math.floor(Math.max(0, playersOf(k).filter(a => a.p.group === p.group).findIndex(a => a.p === p)) / (TBC.cols * TBC.rows))];
}
function drawTrade() {
  if (!season) { results.screen = 'home'; return; }
  const me = season.team, closed = tradeClosed();
  TCX = null;
  paperBg();
  if (TR.sel) {
    const { p, k } = TR.sel;
    if (statsView && statsView.from === 'trade') return drawStatsPage();   // (STATS beside TRADE FOR HIM)
    drawPlayerPage(k, p, null);
    drawBookmark(KR_BTN, TR_BM_SET.has(p.name), true, '');
    menuBtn(TR_GO_BTN, k === me ? 'TRADE HIM' : 'PROPOSE TRADE', closed ? CARD_GRAY : IN_GAME_PAPER.go, 22, null, !closed);
    if (closed) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#c81b1b'; uiText(`TRADES CLOSED: ${closed}`, TR_GO_BTN.x, TR_GO_BTN.y + TR_GO_BTN.h + 16, TR_GO_BTN.w, 24, 14, 1, undefined, TR_GO_BTN.w); }
    return;
  }
  const list = trList(), pages = Math.ceil(list.length / OFFSEASON.perPage) || 1;
  TR.page = Math.min(TR.page, pages - 1);
  const hdrLogo = TR.team || me;   // (the team in focus flanks the title)
  menuBtn(FA_TITLE_BTN, `${TR.pos !== 'ALL' ? (TR.pos === 'BM' ? 'BOOKMARKS' : TR.pos) : 'TRADES'} ${TR.dd ? '▴' : '▾'}`, TR.dd ? SEL : RES.bright, TR.pos === 'BM' ? 22 : 30,
    b => { drawLogo(hdrLogo, b.x + 56, b.y + b.h / 2, 46); drawLogo(hdrLogo, b.x + b.w - 56, b.y + b.h / 2, 46); });
  menuBtn(FA_SIDE_BTNS[0].b, TR.side === 'off' ? 'OFFENSE' : TR.side === 'def' ? 'DEFENSE' : 'ALL', TR.side ? SEL : RES.bright, 22);   // (one button, as on free agents: ALL > OFFENSE > DEFENSE)
  menuBtn(TR_TEAM_BTN, '', TR.team ? '#3d5a80' : '#2c3e57', 20, drawTrTeamBtn);
  stampBtn(TR_NEW_BTN, 'NEW TRADE', '#c81b1b', !closed);
  // the window: a taped countdown note while it is open (weeks left before the deadline), a CLOSED stamp over the cards when shut
  if (!closed) {
    const left = season.offseason ? 0 : tradeDeadOn() ? TRADE.deadline - season.week + 1 : 99;
    tapedNote(W / 2, 86, season.offseason ? 'OFFSEASON WINDOW OPEN' : !tradeDeadOn() ? 'NO DEADLINE: OPEN ALL SEASON' : left <= 1 ? 'LAST WEEK TO TRADE!' : `${left} WEEKS LEFT TO TRADE`, !season.offseason && left <= DESKFX.softWeeks ? '#c81b1b' : '#2e8b57', -0.02, 13);
  }
  const pgL = list.slice(TR.page * OFFSEASON.perPage, (TR.page + 1) * OFFSEASON.perPage);
  cardOrder(pgL.length).forEach(i => {
    const { p, k } = pgL[i], bb = ROSTER_CARDS[i];
    cardLift(i, bb, ((deskHash(p.name) % 100) / 100 - 0.5) * 0.024, () => {
      rosterCard(p, bb, k, null, `${fmtM(payOf(p))} ${p.years}Y`);
      const pts = `${+scoreOf(p).toFixed(2)} PTS`;
      ctx.font = 'bold 14px monospace'; ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (SETTINGS.injuries && injProne(p)) {   // (trade talks: an injury-prone man says so, in red, after his points)
        const t1 = `${k}  ${pts}  `, w1 = ctx.measureText(t1).width, w2 = ctx.measureText('INJURY PRONE').width, x0 = bb.x + (bb.w - w1 - w2) / 2;
        ctx.fillText(t1, x0, bb.y + 238, bb.w); ctx.fillStyle = '#c81b1b'; ctx.fillText('INJURY PRONE', x0 + w1, bb.y + 238);
      } else { ctx.textAlign = 'center'; ctx.fillText(`${k}  ${pts}`, bb.x + bb.w / 2, bb.y + 238); }
      drawBookmark(TR_BM[i], TR_BM_SET.has(p.name), true, '');   // (blank: a bookmark to find him under BOOKMARKS)
      if (k === me) drawTrFlag(TR_FLAG[i], p, true);
      cardFoil(p, bb, i);
      if (closed) { ctx.fillStyle = 'rgba(110,115,125,0.32)'; ctx.fillRect(bb.x, bb.y, bb.w, bb.h); }   // (view only)
    });
  });
  if (closed) {
    ctx.save(); ctx.translate(318, 660); ctx.rotate(-0.1); ctx.globalAlpha = 0.9;   // (bottom left, off the cards and the page line)
    ctx.font = 'bold 44px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sw = ctx.measureText('CLOSED').width + 30;
    ctx.fillStyle = 'rgba(255,253,244,0.85)'; ctx.fillRect(-sw / 2, -28, sw, 56);
    ctx.strokeStyle = '#c81b1b'; ctx.lineWidth = 5; ctx.strokeRect(-sw / 2, -28, sw, 56);
    ctx.fillStyle = '#c81b1b'; ctx.fillText('CLOSED', 0, 3); ctx.restore();
    ctx.fillStyle = '#fff6d2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(closed, 318, 704, 270, 24, 13, 1);
  }
  if (!list.length) { ctx.font = 'bold 26px monospace'; ctx.fillStyle = '#26303d'; ctx.textAlign = 'center'; ctx.fillText('NOBODY', W / 2, 330); }
  if (pages > 1) {
    ROSTER_ARROWS.forEach((b, i) => menuBtn(b, i ? '▸' : '◂', RES.bright, 30));
    ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`PAGE ${TR.page + 1} / ${pages}`, W / 2, 620, 300, 30, 16, 1);
  }
  if (TR.pruneV !== TR.v) { TR.pruneV = TR.v; trPrune(); }
  const nSaved = (LEAGUE.savedTrades || []).length;   // (the four folder tabs along the bottom edge; counts are badges)
  folderTab(TR_TABS[0], 'SAVED', '#f3e3a0', nSaved, '#2e8b57');
  folderTab(TR_TABS[1], 'SUGGESTIONS', '#cfe3f5');
  folderTab(TR_TABS[2], 'ROSTER', '#d4e8cc');
  folderTab(TR_TABS[3], 'OFFERS', '#f5d3d3', offersNew() || offerList().filter(offerLive).length, '#c81b1b');
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  trSearchDraw();
  tourQDraw();
  if (TR.dd) { uiModal(); trDDItems().forEach(it => menuBtn(it.b, it.label, TR.pos === it.pos ? SEL : RES.bright, 20)); }   // (the open menu: its own buttons animate, everything drawn before it holds still)
}
// the trade list's team filter: a dark card with the team's logo (three small ones for ALL TEAMS), a pencil funnel = "filter by team", and the name
function drawTrTeamBtn(b) {
  const cx = b.x + 44, cy = b.y + b.h / 2;
  if (TR.team) drawLogo(TR.team, cx, cy, 44);
  else ['NE', 'KC', 'SF'].filter(k => NFL[k]).forEach((k, i) => drawLogo(k, cx - 14 + i * 14, cy - 6 + i * 6, 28));
  const fx = b.x + b.w - 30, fy = b.y + 14;   // (the funnel)
  ctx.save(); ctx.strokeStyle = '#ffd94a'; ctx.fillStyle = 'rgba(255,217,74,0.25)'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 12, fy); ctx.lineTo(fx + 12, fy); ctx.lineTo(fx + 3, fy + 12); ctx.lineTo(fx + 3, fy + 22); ctx.lineTo(fx - 3, fy + 26); ctx.lineTo(fx - 3, fy + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(TR.team ? NFL[TR.team].nick.toUpperCase() : 'ALL TEAMS', b.x + 70 + (b.w - 110) / 2, cy, b.w - 110);
  ctx.font = 'bold 10px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillText('FILTER', fx, b.y + b.h - 9);
  ctx.restore();
}
// one TV scale on the offer builder: every number is the PARTNER's view (your assets as they'd receive them, theirs as they'd give them up),
// and the totals are exactly what the TV meter weighs (the best incoming asset in full, the rest x TRADE.depth)
const trTV = (a, s) => tvFor(a, TR.partner, !s);
function trTotals() {
  const vs = TR.give.map(a => trTV(a, 0)).sort((p, q) => q - p);
  return { give: Math.round(vs.reduce((t, v, i) => t + (i ? v * TRADE.depth : v), 0)), get: Math.round(TR.get.reduce((t, a) => t + trTV(a, 1), 0)) };
}
function drawTradeB() {
  if (!season || !TR.partner) { results.screen = 'trade'; return; }
  const me = season.team, k = TR.partner;
  TCX = null;
  paperBg();
  ctx.fillStyle = RES.line; ctx.font = 'bold 36px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const title = `TRADE WITH ${NFL[k].city.toUpperCase()} ${NFL[k].nick.toUpperCase()}`, tw = ctx.measureText(title).width / 2;
  uiTitle(title, W / 2, 44, 36, undefined, { w: 760 });
  drawLogo(k, W / 2 - Math.min(tw, 380) - 44, 44, 50); drawLogo(k, W / 2 + Math.min(tw, 380) + 44, 44, 50);
  ctx.font = 'bold 13px monospace'; ctx.fillStyle = RES.dim;
  ctx.fillText(`THEIR NEEDS: ${needList(k).join(' ') || 'NONE'}      YOUR NEEDS: ${needList(me).join(' ') || 'NONE'}`, W / 2, 86);
  for (const s of [0, 1]) {
    const t = s ? k : me, sel = s ? TR.get : TR.give, list = tbAssets(s), per = tbPer(s), pages = Math.max(1, Math.ceil(list.length / per));
    TR.pg[s] = Math.min(TR.pg[s], pages - 1);
    resPanel(TB.x[s], TB.y, TB.w, TB.h, [[s ? `YOU GET (${k})` : `YOU GIVE (${me})`, null]], RES.bright);
    ['PICKS', 'PLAYERS'].forEach((lab, tb) => menuBtn(tbTabBtn(s, tb), lab, TR.tab[s] === tb ? SEL : RES.bright, 18));
    if (TR.tab[s]) {   // the cards
      TBC.groups.forEach((g, gi) => menuBtn(tbGrpBtn(s, gi), g, TR.grp[s] === g ? SEL : RES.bright, 13, b => { ctx.fillStyle = POS_COL[g] || RES.line; ctx.fillRect(b.x + 3, b.y + b.h - 5, b.w - 6, 3); }));
      const pg = list.slice(TR.pg[s] * per, (TR.pg[s] + 1) * per), fx = a => (TBC_FX[`${s}:${a.p.name}`] || {}).h || 0;
      pg.map((a, i) => ({ a, i })).sort((x, y) => fx(x.a) - fx(y.a)).forEach(({ a, i }) => tbDrawCard(s, i, a, sel.some(x => sameAsset(x, a))));
    } else
    list.slice(TR.pg[s] * TB.rows, (TR.pg[s] + 1) * TB.rows).forEach((a, i) => {
      const on = sel.some(x => sameAsset(x, a)), tv = Math.round(trTV(a, s));
      const txt = a.kind === 'pick' ? `${nflYear(a.year)} ROUND ${a.round}${a.x ? ' (EXTRA)' : a.orig !== t ? ` (${a.orig})` : ''}  ${pickTag(a)}`
        : `${a.p.tag.padEnd(3)} ${a.p.short || a.p.name}  ${a.p.stars}★  ${a.p.age}y  ${fmtM(payOf(a.p))}/${a.p.years}y`;
      menuBtn(tbRow(s, i), '', on ? SEL : RES.bright, 16, b => {
        ctx.fillStyle = b.ink; ctx.textBaseline = 'middle'; ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'left'; ctx.fillText(txt, b.x + 12, b.y + b.h / 2 + 1, b.w - 90);
        ctx.textAlign = 'right'; ctx.fillText(`~${tv}`, b.x + b.w - 12, b.y + b.h / 2 + 1);
      });
    });
    if (!list.length) { ctx.font = 'bold 18px monospace'; ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.fillText(TR.tab[s] ? 'NO PLAYERS' : 'NO PICKS', TB.x[s] + TB.w / 2, TB.y + 200); }
    if (pages > 1) {
      menuBtn(tbArrow(s, 0), '◂', RES.bright, 22); menuBtn(tbArrow(s, 1), '▸', RES.bright, 22);
      ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiText(`${TR.pg[s] + 1} / ${pages}`, TB.x[s] + TB.w / 2, TB.y + 445, 160, 26, 14, 1);
    }
  }
  const pay = l => l.reduce((t, a) => t + (a.kind === 'player' ? payOf(a.p) : 0), 0), T = trTotals();
  ctx.font = 'bold 16px monospace'; ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`YOU GIVE ${TR.give.length}  ~${T.give} TV     YOU GET ${TR.get.length}  ~${T.get} TV${TR.give.length > 1 ? `   (EXTRAS x${TRADE.depth})` : ''}`, 140, 598, 640);
  const mine = payroll(me) - pay(TR.give) + pay(TR.get), theirs = payroll(k) - pay(TR.get) + pay(TR.give);
  ctx.font = 'bold 14px monospace'; ctx.fillStyle = RES.dim;
  ctx.fillText(`PLAYER CAP AFTER: ${fmtM(mine)} / ${fmtM(capOf(me))}      CPU: ${fmtM(theirs)} / ${fmtM(capOf(k))}`, 140, 628, 640);
  const closed = tradeClosed();
  const tcost = tradeCost(TR.get);
  ctx.fillStyle = closed ? '#c81b1b' : '#2e8b57'; ctx.fillText(closed ? `TRADES CLOSED: ${closed}` : `CLICK ASSETS TO ADD THEM, THEN PROPOSE.  COSTS ${tcost} ¤ (YOU HAVE ${LEAGUE.coins} ¤).`, 140, 658, 640);
  drawTradeMeter(k);
  menuBtn(MENU_NEXT, 'PROPOSE ▸', closed ? CARD_GRAY : IN_GAME_PAPER.go, 24, null, !closed);
  menuBtn(TR_SAVE_BTN, 'SAVE TRADE', RES.bright, 20);
  menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
  tourQDraw();
  if (NG) drawNegotiate();   // (RESTRUCTURE: the incoming player's talks)
}
// SAVE TRADE: keeps the trade you are building (who with, what each side gives) in LEAGUE.savedTrades; SAVED on the trade list brings one back
const TR_SAVE_BTN = { x: 800, y: 612, w: 220, h: 54 }, TR_SAVED_MAX = 8;
const trRef = a => a.kind === 'pick' ? { kind: 'pick', year: a.year, round: a.round, orig: a.orig, x: !!a.x } : { kind: 'player', name: a.p.name };
const trFind = (ref, team) => (ref.kind === 'pick' ? picksOf(team).find(a => a.year === ref.year && a.round === ref.round && a.orig === ref.orig && !!a.x === !!ref.x) : playersOf(team).find(a => a.p.name === ref.name)) || null;
function trSave() {
  if (!TR.give.length && !TR.get.length) { offPopShow({ title: 'NOTHING TO SAVE', lines: ['Add something to the trade first.'] }); return; }
  const list = LEAGUE.savedTrades || (LEAGUE.savedTrades = []);
  if (list.length >= TR_SAVED_MAX) list.shift();
  list.push({ k: TR.partner, give: TR.give.map(trRef), get: TR.get.map(trRef) });
  autosaveSoon();
  offPopShow({ title: 'TRADE SAVED', lines: ['Find it under SAVED on the trade list.'] });
}
function trPrune() {   // a saved trade goes away once any asset in it is gone (traded, cut, retired, pick used) or its partner is gone
  const L = LEAGUE.savedTrades; if (!L || !season) return;
  const ok = S => NFL[S.k] && ROSTER[S.k] && S.give.every(r => trFind(r, season.team)) && S.get.every(r => trFind(r, S.k));
  const keep = L.filter(ok);
  if (keep.length !== L.length) { LEAGUE.savedTrades = keep; autosaveSoon(); }
}
function trSavedPage(i) {
  trPrune();
  const list = LEAGUE.savedTrades || [];
  if (!list.length) return { title: 'SAVED TRADES', lines: ['No saved trades.'] };
  const n = list.length, k = (i % n + n) % n, S = list[k];
  const side = (refs, team) => refs.map(r => trFind(r, team)).filter(Boolean), me = season.team;
  const give = side(S.give, me), get = side(S.get, S.k), gone = S.give.length + S.get.length - give.length - get.length;
  return { title: `SAVED TRADE  ${k + 1}/${n}`, lines: [`WITH THE ${NFL[S.k].nick.toUpperCase()}`, `YOU GIVE: ${give.map(assetName).join(', ') || '-'}`, `YOU GET: ${get.map(assetName).join(', ') || '-'}`, ...(gone ? [`${gone} asset(s) no longer available.`] : [])].flatMap(l => wrapLines(l, 54)),
    btns: [{ label: '◂', keep: true, on: () => { offPop = trSavedPage(k - 1); } }, { label: 'DELETE', keep: true, on: () => { list.splice(k, 1); autosaveSoon(); offPop = trSavedPage(Math.min(k, list.length - 1)); } },
      { label: 'LOAD', go: true, on: () => { if (tradeClosed()) return; TR.partner = S.k; TR.give = give; TR.get = get; TR.tab = [0, 0]; TR.pg = [0, 0]; teamPick = null; results.screen = 'tradeb'; } }, { label: '▸', keep: true, on: () => { offPop = trSavedPage(k + 1); } }] };
}
// a deal both sides like that misses the cap by a little (TRADE.capNear): how far over team t would be
function trCapOver(me, k, t) {
  const pl = l => l.filter(a => a.kind === 'player').map(a => a.p), out = t === me ? pl(TR.give) : pl(TR.get), inn = t === me ? pl(TR.get) : pl(TR.give);
  return payroll(t) - out.reduce((s, p) => s + payOf(p), 0) + inn.reduce((s, p) => s + payOf(p), 0) - capOf(t);
}
function trCapNear(me, k, theirs) {   // true = handled (a popup is up)
  const t = theirs ? k : me, over = r1(trCapOver(me, k, t) + 0.05), nick = NFL[k].nick.toUpperCase(), T = TRADE;
  if (!(over > 0) || over > T.capNear) return false;
  const say = (title, lines, btns) => offPopShow({ title, lines: lines.flatMap(l => wrapLines(l, 54)), btns });
  if (!theirs) {   // yours: pay it down with credits, or ask the incoming man to take less
    const inc = TR.get.filter(a => a.kind === 'player').map(a => a.p).sort((a, b) => payOf(b) - payOf(a))[0];
    if (!inc) return false;
    const n = Math.max(1, Math.ceil(over * T.capCredit));
    say('CAP SQUEEZE', [`This trade puts you ${fmtM(over)} over the salary cap.`, `PAY ${n} ¤: a one-season cap credit on ${poss(inc.name)} deal (this season only).`, `RESTRUCTURE: ask ${inc.name} to take ${fmtM(over)} less a year (he can say no).`], [{ label: 'NO THANKS' }, { label: `PAY ${n} ¤`, green: true, on: () => {
      if (LEAGUE.coins < n + tradeCost(TR.get)) { say('NOT ENOUGH ¤', [`You need ${n} ¤ for the cap credit plus ${tradeCost(TR.get)} ¤ for the trade.`]); return; }
      const prev = inc.capCut, base = prev && prev.y === LEAGUE.year ? prev.m : 0;
      inc.capCut = { y: LEAGUE.year, m: r1(base + over) };
      if (tradeLegal(me, k, TR.give, TR.get)) { if (prev) inc.capCut = prev; else delete inc.capCut; say('CAN\'T DO THAT', ['The cap credit is not enough.']); return; }
      const c0 = LEAGUE.coins; LEAGUE.coins -= n;
      TR.capGo = true; try { tradePropose(); } finally { TR.capGo = false; }
      if (!ROSTER[me].includes(inc)) { LEAGUE.coins = c0; if (prev) inc.capCut = prev; else delete inc.capCut; }   // (they said no after all: nothing paid)
    } }, { label: 'RESTRUCTURE', on: () => trRestructure(me, k, inc, over) }]);
    return true;
  }
  // theirs: tradeCapFix first (salary back to you / cuts), then a pay-down on a man they take in, then one of theirs to a third team; the better the deal for them, the further they go
  const ratio = tradeSide(k, TR.give, TR.get).ratio, fix = tradeCapFix(me, k, TR.give, TR.get);
  if (fix) return false;   // (the old counters handle it)
  const inn = TR.give.filter(a => a.kind === 'player').map(a => a.p).sort((a, b) => payOf(b) - payOf(a))[0];
  let plan = null;
  if (inn && ratio >= T.accept + T.capFix.pay && payOf(inn) - over >= CAP.minPay) plan = { kind: 'pay', p: inn, text: `They pay down ${poss(inn.name)} cap hit this season by ${fmtM(over)}.` };
  else if (ratio >= T.accept + T.capFix.third) {
    const inDeal = new Set([...TR.give, ...TR.get].filter(a => a.kind === 'player').map(a => a.p));
    for (const p of (ROSTER[k] || []).filter(p => !inDeal.has(p) && p.group !== 'K' && payOf(p) >= over && p.stars < T.starKeep).sort((a, b) => payOf(a) - payOf(b))) { const d = aiCapTrade(me, k, p, true); if (d) { plan = { kind: 'third', p, B: d[0], text: `They send ${p.name} to the ${NFL[d[0]].nick} for cap room.` }; break; } }
  }
  if (!plan) return false;
  say('CAP SQUEEZE', [`The ${nick} like it, but it puts them ${fmtM(over)} over the salary cap.`, plan.text], [{ label: 'NO THANKS' }, { label: 'GO AHEAD', go: true, on: () => {
    if (plan.kind === 'pay') { const prev = plan.p.capCut; plan.p.capCut = { y: LEAGUE.year, m: r1((prev && prev.y === LEAGUE.year ? prev.m : 0) + over) }; TR.capGo = true; try { tradePropose(); } finally { TR.capGo = false; } if (ROSTER[me].includes(plan.p)) { if (prev) plan.p.capCut = prev; else delete plan.p.capCut; } }
    else { if (aiCapTrade(me, k, plan.p)) { TR.capGo = true; try { tradePropose(); } finally { TR.capGo = false; } } else say('CAN\'T DO THAT', ['That deal fell through.']); }
  } }]);
  return true;
}
function trRestructure(me, k, inc, over) {   // the incoming man takes less a year so the deal fits (his years stay)
  const yrs = Math.max(1, inc.years || 1), base = inc.salary;
  ngOpen({ kind: 'pl', who: inc, name: inc.name, dir: 1, unit: 'M', ask: { yrs, pay: base, bonus: 0 }, yrs: [yrs, yrs], chips: [], chipMax: 0, chipK: 0,
    sub: `RESTRUCTURE TO MAKE THE TRADE WORK: ${fmtM(over)} OFF A YEAR NEEDED (NOW ${fmtM(base)})`, mod: -0.05, mods: [`MOOD: ${conMood(inc)}`],
    check: m => base - m.pay < over - 1e-6 ? `NEED ${fmtM(over)} OFF HIS SALARY` : null,
    sign: m => { inc.salary = m.pay; TR.capGo = true; try { tradePropose(); } finally { TR.capGo = false; } if (!ROSTER[me].includes(inc)) inc.salary = base; } });
}
function tradePropose() {
  const me = season.team, k = TR.partner, why = tradeClosed(), nick = NFL[k].nick.toUpperCase();
  const say = (title, lines, btns) => offPopShow({ title, lines: lines.flatMap(l => wrapLines(l, 54)), btns });
  if (why) { say('TRADES CLOSED', [`${why}.`]); return; }
  if (!TR.give.length || !TR.get.length) { say('NOTHING TO TRADE', ['A trade needs at least one asset going each way.']); return; }
  const ill = tradeLegal(me, k, TR.give, TR.get);
  let capCuts = null;
  if (ill && ill.includes('SALARY CAP') && !TR.capGo && tradeDecide(k, TR.give, TR.get).ok && trCapNear(me, k, !ill.startsWith('YOUR'))) return;   // (close on the cap: pay / restructure, or the computer's own fix, confirmed first)
  if (ill) {
    // (they like it but it puts THEM over the cap: they counter with salary coming back to you, or take it and cut players to fit)
    const theirs = !ill.startsWith('YOUR'), spotIssue = /NO ROSTER SPOT/.test(ill);
    const fix = theirs && tradeDecide(k, TR.give, TR.get).ok ? (ill.includes('SALARY CAP') ? tradeCapFix(me, k, TR.give, TR.get) : spotIssue ? tradeSpotFix(me, k, TR.give, TR.get, /OFFENSE/.test(ill)) : null) : null;   // (they like it but can't fit it: they drop someone or add a player to the deal)
    if (!fix) { say('CAN\'T DO THAT', [ill]); return; }
    if (fix.add) { say(spotIssue ? 'ROSTER COUNTER' : 'CAP COUNTER', [`The ${nick} like it, but it ${spotIssue ? 'leaves them without a roster spot' : 'puts them over the salary cap'}.`, `They'll do it if you also take: ${assetName(fix.add)}.`], [{ label: 'NO THANKS' }, { label: 'ADD IT', go: true, on: () => { TR.get.push(fix.add); } }]); return; }
    capCuts = fix.cuts;
  }
  const cost = tradeCost(TR.get);
  if (LEAGUE.coins < cost) { say('NOT ENOUGH ¤', [`This trade costs ${cost} ¤ and you have ${LEAGUE.coins}.`]); return; }
  const D = tradeDecide(k, TR.give, TR.get);
  if (D.ok) {
    const gp = TR.give.slice(), tp = TR.get.slice();
    LEAGUE.coins -= cost;
    tradeMove(gp, me, k); tradeMove(tp, k, me);
    if (TR.ret === 'draft') draftReown();   // (a trade made during the draft: picks that changed hands update on the board in place)
    postNote('myTrade', { team: pTeam(me), give: assetList(gp), get: assetList(tp) }, { w: 12, team: me });
    const capOut = aiCapFixTeam(me, k);   // (they went over their cap for this deal: they trade or drop players until they fit)
    if (capCuts && capCuts.length) { for (const p of capCuts) { const R = ROSTER[k], i = R.indexOf(p); if (i >= 0) { faRelease(p, k); vacate(k, p); } } recalcTeamStars(); }   // (to fit under their cap)
    gp.forEach(a => { if (a.kind === 'player') moveMood(a.p, -1); }); tp.forEach(a => { if (a.kind === 'player') moveMood(a.p, 1); });
    recalcTeamStars(); TR.give = []; TR.get = []; TR.v++; trPrune(); autosaveSoon();
    tradeDonePop(gp, tp, [`It cost ${cost} ¤.`, ...(capCuts && capCuts.length ? [`To make room they released: ${capCuts.map(p => `${p.short || p.name} ${p.tag}`).join(', ')}.`] : []), ...(capOut.length ? [`To get under their cap they moved: ${capOut.map(p => `${p.short || p.name} ${p.tag}`).join(', ')}.`] : [])], { label: 'TO ROSTER', go: true, on: () => { offOpenRoster(); rosterReturn = TR.ret && OFF_SCREENS.includes(TR.ret) ? TR.ret : null; } });   // (leaving the roster goes to the home screen, or back into the offseason step the trade started in: never to the roster / front office / trade screen it came through)
    return;
  }
  const c = D.lock ? null : tradeCounter(me, k, TR.give, TR.get);
  const lines = [D.lock ? `THE ${nick} WON'T MOVE A 4 OR 5 STAR QB WITHOUT A BIG WIN.` : D.roll ? 'So close, but they want a little more for this.' : 'They want more for this.'];
  if (c) lines.push(`They would do it if you added: ${assetName(c)}.`);
  btnSndAs('locked'); say('REJECTED', lines, c ? [{ label: 'NO THANKS' }, { label: 'ADD IT', go: true, on: () => { TR.give.push(c); } }] : undefined);
}
function tradeClick(pt) {
  if (!season) return;
  if (tourQClick(pt)) return;
  if (results.screen === 'tradeb') {
    if (NG) { ngClick(pt); return; }
    if (inBtn(pt, BACK_BTN)) { results.screen = 'trade'; return; }
    if (inBtn(pt, MENU_NEXT)) { tradePropose(); return; }
    if (inBtn(pt, TR_SAVE_BTN)) { trSave(); return; }
    for (const s of [0, 1]) {
      const t = [0, 1].find(tb => inBtn(pt, tbTabBtn(s, tb)));
      if (t !== undefined) { TR.tab[s] = t; TR.pg[s] = 0; return; }
      if (TR.tab[s]) { const gi = TBC.groups.findIndex((g, i) => inBtn(pt, tbGrpBtn(s, i))); if (gi >= 0) { TR.grp[s] = TBC.groups[gi]; TR.pg[s] = 0; return; } }
      const list = tbAssets(s), per = tbPer(s), pages = Math.max(1, Math.ceil(list.length / per));
      if (pages > 1) for (const d of [0, 1]) if (inBtn(pt, tbArrow(s, d))) { TR.pg[s] = (TR.pg[s] + (d ? 1 : -1) + pages) % pages; return; }
      const i = Array.from({ length: per }, (_, r) => r).find(r => inBtn(pt, TR.tab[s] ? tbCard(s, r) : tbRow(s, r))), a = i === undefined ? null : list[TR.pg[s] * per + i];
      if (a) { const sel = s ? TR.get : TR.give, at = sel.findIndex(x => sameAsset(x, a)); if (at >= 0) sel.splice(at, 1); else sel.push(a); return; }
    }
    return;
  }
  if (TR.sel) {
    const { p, k } = TR.sel;
    if (statsView && statsView.from === 'trade') { statsClick(pt); return; }
    if (inBtn(pt, TR_STATS_BTN)) { statsOpen(p, k, 'trade'); return; }
    if (helpClick(pt, p)) return;
    if (inBtn(pt, KR_BTN)) { trBookmark(p); return; }
    if (inBtn(pt, BACK_BTN)) { const fromAw = TR.awSel === TR.sel; TR.sel = null; TR.awSel = null; if (fromAw) results.screen = TR.ret || 'home'; return; }   // (opened from the weekly awards card: back to the franchise screen, not the trade list)
    if (inBtn(pt, TR_GO_BTN)) tradeStart(k, p);
    return;
  }
  if (TR.dd) { const it = trDDItems().find(i => inBtn(pt, i.b)); if (it) { TR.pos = it.pos; TR.page = 0; TR.v++; } TR.dd = false; return; }
  if (trSearchClick(pt)) return;
  if (inBtn(pt, FA_TITLE_BTN)) { TR.dd = true; return; }
  if (inBtn(pt, FA_SIDE_BTNS[0].b)) {   // (one button: ALL > OFFENSE > DEFENSE)
    TR.side = TR.side === 'off' ? 'def' : TR.side === 'def' ? null : 'off'; TR.page = 0; TR.v++;
    if (TR.pos !== 'ALL' && TR.pos !== 'BM' && TR.side && OFF_GROUPS.includes(TR.pos) !== (TR.side === 'off')) TR.pos = 'ALL';
    return;
  }
  if (inBtn(pt, TR_TABS[3])) { offersOpen(); return; }
  if (inBtn(pt, TR_TABS[1])) { offPopShow(sugPage(0, tradeSuggestions(season.team))); return; }
  if (inBtn(pt, TR_TABS[0])) { offPopShow(trSavedPage(0)); return; }
  if (inBtn(pt, TR_TEAM_BTN)) { teamPick = 'tradeTeam'; pickConf = TR.team ? NFL[TR.team].conf.slice(0, 3) : 'AFC'; return; }
  if (inBtn(pt, TR_NEW_BTN)) {
    const why = tradeClosed();
    if (why) { offPopShow({ title: 'TRADES CLOSED', lines: [`${why}.`], more: `${why}. Trades run until the deadline after week ${TRADE.deadline}, and again after the draft.` }); return; }
    TR.pendingGive = null; teamPick = 'tradePartner'; pickConf = 'AFC'; return;
  }
  if (inBtn(pt, TR_TABS[2])) { offOpenRoster(); return; }
  const list = trList(), pages = Math.ceil(list.length / OFFSEASON.perPage) || 1, a = ROSTER_ARROWS.findIndex(b => inBtn(pt, b));
  if (a >= 0 && pages > 1) { TR.page = (TR.page + (a ? 1 : -1) + pages) % pages; return; }
  const fi = TR_FLAG.findIndex((b, k) => inBtn(pt, b) && list[TR.page * OFFSEASON.perPage + k] && list[TR.page * OFFSEASON.perPage + k].k === season.team);
  if (fi >= 0) { trTagCycle(list[TR.page * OFFSEASON.perPage + fi].p); return; }   // (none -> trade block -> untouchable -> none)
  const bi = TR_BM.findIndex((b, k) => inBtn(pt, b) && list[TR.page * OFFSEASON.perPage + k]);
  if (bi >= 0) { trBookmark(list[TR.page * OFFSEASON.perPage + bi].p); return; }
  const i = ROSTER_CARDS.findIndex(b => inBtn(pt, b)), c = i >= 0 ? list[TR.page * OFFSEASON.perPage + i] : null;
  if (c) { TR.sel = c; return; }
  if (inBtn(pt, BACK_BTN)) results.screen = TR.ret;
}

// Next week's matchup: the two teams face off. PLAY starts a new game; SIM GAME plays it out in the sim box
// (uniforms and the ball aren't wired yet).
const SIM_GAME_BTN = { x: 1020, y: 18, w: 240, h: 62 };
// ex = the exhibition version: any two teams (a SWAP button under each name), no records, nothing counts
// SIM OFFENSE: your drives (and your special teams) are simulated and you play their drives on defense. SIM DEFENSE: their drives are simulated and you play yours.
const SIM_ALL_BTN = { x: 1020, y: 86, w: 240, h: 46 }, SIM_O_BTN = { x: 1020, y: 138, w: 240, h: 46 }, SIM_D_BTN = { x: 1020, y: 190, w: 240, h: 46 };
let simMenu = false;   // the matchup screen's SIM drop down is open
let simMode = 'none';   // this game's sim side: 'none' | 'offense' | 'defense'
function drawMatchup(ex = false) {
  return ex ? drawMatchupEx() : drawMatchupF();   // (franchise: the pregame scene; exhibition / online: the scrimmage board below)
}
// --- scrimmage board (the exhibition / online setup screen, drawMatchupEx) ------------------------
// A "game builder" board: taped slips for uniforms / ball / weather, a sticky note that fills in, a helmet carousel (click a helmet or a
// peeking neighbour to slide the next team in), PLAYER / CPU icons with a flame meter for the CPU's level, a tale of the tape under each name,
// rivalry badges, the weather as a little scene, a QUICK MATCH dice and a KICKOFF stamp (the helmets bump before the game loads).
// Looks only, except: helmet / peek click = next / previous team, QUICK MATCH, CPU flames = next difficulty.
const EX_FX = { slideMs: 380, shuffleMs: 850, collideMs: 950, peekDx: 150, peekR: 24, wobble: 0.07, hoverPlay: 0.1 };   // carousel slide / dice shuffle / PLAY bump (ms), peeking helmets, hover wobble (rad), tilt while PLAY is hovered
const EXA = { ex: null, last: [null, null], slide: [null, null], shuffle: null, go: 0, typed: { str: '', t0: 0 } };   // animation state (go = ms the PLAY bump began)
const HELM_X = [300, 980], HELM_Y = 296, HELM_R = 100;   // (the helmets get the room)
const HELM_BTNS = HELM_X.map(cx => ({ x: cx - HELM_R, y: HELM_Y - HELM_R, w: HELM_R * 2, h: HELM_R * 2 }));
const PEEK_BTNS = HELM_X.flatMap(cx => [-1, 1].map(d => ({ x: cx + d * EX_FX.peekDx - 34, y: HELM_Y + 40 - 34, w: 68, h: 68 })));   // [home prev, home next, road prev, road next]
const QM_BTN = { x: 900, y: 638, w: 124, h: 58 };   // QUICK MATCH, a small button beside KICKOFF
const EX_WX_BTN = { x: 208, y: 622, w: 134, h: 74 };   // the weather cell of the bottom strip (uniforms and ball are UNI_BTNS / BALL_BTN beside it)
const DIFF_BTNS = HELM_X.map(cx => ({ x: cx - 125, y: 134, w: 250, h: 28 }));   // the CPU side's flame meter: a click raises the level
// pairings with history: Super Bowl rematches, classic non-division rivals, playoff foes (divisional rivals come from the division)
const RIV_SB = new Set(['KC-PHI', 'KC-SF', 'NE-NYG', 'NE-PHI', 'PIT-SEA', 'DEN-SEA', 'CIN-LAR', 'KC-TB', 'BAL-SF', 'IND-NO', 'GB-PIT', 'NE-SEA', 'ATL-NE', 'CAR-DEN', 'LAR-NE', 'DAL-PIT', 'BUF-DAL', 'DAL-DEN', 'BUF-WAS', 'MIA-WAS', 'MIA-SF', 'MIN-PIT', 'BAL-NYJ', 'BAL-NYG', 'BUF-NYG', 'GB-NE', 'CIN-SF', 'DEN-SF', 'KC-MIN', 'DAL-MIA']);
const RIV_CLASSIC = new Set(['DAL-SF', 'DAL-GB', 'GB-SF', 'IND-NE', 'NE-PIT', 'DEN-NE', 'PHI-SF', 'DAL-HOU', 'CHI-DAL']);
const RIV_PLAYOFF = new Set(['BUF-KC', 'CIN-KC', 'BAL-KC', 'BUF-CIN', 'JAX-KC', 'JAX-PIT', 'HOU-KC', 'DET-SF']);
const exGuestT = k => { const G = GUESTS; return G && G[k] ? G[k].t : null; };   // (the scrimmage guest playing in slot k, or null)
function rivalBadge(a, b) {
  const ga = exGuestT(a), gb = exGuestT(b);   // (a guest only borrows its slot: the slot's division, history or name mean nothing for it)
  if (ga || gb) return ga && gb && /^as/.test(ga.id) && /^as/.test(gb.id) && ga.id !== gb.id ? 'PRO BOWL' : null;
  const k = [a, b].sort().join('-');
  if (RIV_SB.has(k)) return 'SUPER BOWL REMATCH';
  if (!NFL[a] || !NFL[b]) return null;   // (an online lobby side with no team yet threw here mid-paint)
  if (NFL[a].conf === NFL[b].conf) return 'DIVISIONAL RIVALS';
  if (RIV_CLASSIC.has(k)) return 'CLASSIC RIVALS';
  if (RIV_PLAYOFF.has(k)) return 'PLAYOFF FOES';
  return null;
}
// tale of the tape: the star QB and a pass-heavy / run-heavy style (QB + top 3 WR vs RB + the line, against the league's average)
let tapeMemo = null;
function teamTapes() {
  const mark = ROSTER[Object.keys(ROSTER)[0]];
  if (tapeMemo && tapeMemo.mark === mark) return tapeMemo.by;
  const sum = p => Object.values(p.at).reduce((a, b) => a + b, 0), by = {}, raw = {};
  for (const k of Object.keys(NFL)) {
    const r = ROSTER[k] || [], top = (g, n) => r.filter(p => p.group === g).sort((a, b) => sum(b) - sum(a)).slice(0, n);
    const avg = a => a.length ? a.reduce((s, p) => s + sum(p), 0) / a.length : 0;
    const qb = top('QB', 1)[0], rb = top('RB', 1)[0];
    raw[k] = (qb ? sum(qb) : 0) + avg(top('WR', 3)) - (rb ? sum(rb) : 0) - avg(top('OL', 5));
    by[k] = { qb: qb ? qb.name : 'unknown' };
  }
  const v = Object.values(raw), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1;
  for (const k of Object.keys(by)) { const z = (raw[k] - m) / sd; by[k].style = z > 0.45 ? 'PASS-HEAVY' : z < -0.45 ? 'RUN-HEAVY' : 'BALANCED'; }
  tapeMemo = { mark, by };
  return by;
}
function scoutNote(key) {
  const s = teamStars(key), d = s.off - s.def;
  return s.off >= 4 && s.def >= 4 ? 'Loaded on both sides of the ball.'
    : s.off <= 2 && s.def <= 2 ? 'Rebuilding. Anything can happen.'
    : d >= 1.5 ? 'The offense carries this squad.'
    : d <= -1.5 ? 'Defense wins the games here.'
    : s.off >= 4 ? 'Strong offense, a few soft spots.'
    : s.def >= 4 ? 'Stout defense, grind-it-out style.'
    : 'Balanced, no glaring holes.';
}
// the helmet carousel: the team next to this side's in the list (never the other side's team)
function exNeighbor(role, dir) {
  const keys = Object.keys(NFL), other = MATCH[role === 'you' ? 'opp' : 'you'];
  let i = keys.indexOf(MATCH[role]);
  for (let n = 0; n < keys.length; n++) { i = (i + dir + keys.length) % keys.length; if (keys[i] !== other) return keys[i]; }
  return MATCH[role];
}
function exStep(role, dir, online) {
  wsGuestOff(MATCH[role]);
  MATCH[role] = exNeighbor(role, dir);
  if (online) { applyKits(); onlSendSel(); } else defaultKits();
}
const EX_WX_POOL = ['AUTO', 0, 0, 1, 2, 4, 5, 7, 8];   // QUICK MATCH's weather: mostly clear
function exQuickMatch() { if (!EXA.shuffle) EXA.shuffle = { t0: performance.now() }; }
function exQuickApply() {
  randomTeam('you'); randomTeam('opp');
  if (SETTINGS.weather !== false) WX_PICK.code = EX_WX_POOL[Math.floor(Math.random() * EX_WX_POOL.length)];
  MATCH.ball = Math.floor(Math.random() * BALLS.length);
}
// --- scrimmage guests: ALL-STARS / CUSTOM are two more tabs of the team picker, beside AFC / NFC (offline scrimmage only; wsGuestOn borrows the slot of the side being picked)
const EXG = { pg: 0 };   // pg = the CUSTOM list's page
const PICK_TAB = { w: 172, h: 60, y: 12 };   // every team picker tab is this size: ALL-STARS / CUSTOM here, AFC / NFC (PICK_TABS, 12)
const PICK_GTABS = { ALL: { x: 212, y: PICK_TAB.y, w: PICK_TAB.w, h: PICK_TAB.h, tid: 'tabALL' }, CUS: { x: W - 212 - PICK_TAB.w, y: PICK_TAB.y, w: PICK_TAB.w, h: PICK_TAB.h, tid: 'tabCUS' } };
const EXG_P = { rows: 6, row: { x: 340, y: 120, w: 600, h: 64, gap: 10 }, prev: { x: 340, y: 568, w: 120, h: 56 }, next: { x: 820, y: 568, w: 120, h: 56 } };
const EXG_ROWS = Array.from({ length: EXG_P.rows }, (_, i) => ({ x: EXG_P.row.x, y: EXG_P.row.y + i * (EXG_P.row.h + EXG_P.row.gap), w: EXG_P.row.w, h: EXG_P.row.h }));
const exGuestOk = () => !!(GAMEMODE.side && !LOBBY.open && !GAMEMODE.test && !GAMEMODE.ov && !onlLobbyActive());
const exGuestPick = () => exGuestOk() && !!results && results.screen === 'exhibition' && (teamPick === 'you' || teamPick === 'opp');   // (the picker is choosing a scrimmage side: the guest tabs show)
const exgTab = () => exGuestPick() && (pickConf === 'ALL' || pickConf === 'CUS');
function exgStars(t, sd) {   // a binder's side: the mean stars of its best men in the sleeves' counts
  let s = 0, n = 0;
  for (const [g, c] of WS_DESK.sleeves) if (wsdSideOf(g) === sd) { const m = t.roster.filter(p => p.group === g).map(p => p.stars || 0).sort((a, b) => b - a).slice(0, c); for (const v of m) { s += v; n++; } }
  return n ? Math.round(s / n * 2) / 2 : 0;
}
function exgTabsDraw() { if (exGuestPick()) for (const k in PICK_GTABS) pickTabDraw(PICK_GTABS[k], k); }
// the ALL-STARS tab: the two conferences face off, a big card each (built once a visit: EXG.as, cleared when the tab opens)
const EXG_AS = { AFC: { x: 90, y: 104, w: 490, h: 510, tid: 'asAFC' }, NFC: { x: W - 580, y: 104, w: 490, h: 510, tid: 'asNFC' } };   // (the VS sits in the gap)
function exgAsInfo(c) {
  const A = EXG.as || (EXG.as = {});
  if (A[c]) return A[c];
  const t = wsAllStar(c), best = g => t.roster.filter(p => p.group === g).sort((a, b) => (b.stars || 0) - (a.stars || 0))[0];
  return A[c] = { off: ALLSTAR.stars, def: ALLSTAR.stars, n: t.roster.length, logo: wsBakeLogo(ALLSTAR[c].logo), stars: ['QB', 'WR', 'DL', 'CB'].map(g => [g, best(g)]).filter(x => x[1]) };
}
const exgCurAs = () => { const G = GUESTS, g = G && teamPick && G[MATCH[teamPick]]; return g && g.t && g.t.id || null; };
function exgAsDraw() {
  const cur = exgCurAs();
  ctx.fillStyle = RES.line; ctx.font = 'bold 54px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('VS', W / 2, EXG_AS.AFC.y + EXG_AS.AFC.h / 2);
  for (const c of ['AFC', 'NFC']) {
    const I = ALLSTAR[c], R = EXG_AS[c], inf = exgAsInfo(c);
    menuBtn(R, '', I.home[0], 24, b => {
      const cx = b.x + b.w / 2;
      ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffffff';   // (a ring of faint stars behind the badge)
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; drawStar(cx + Math.cos(a) * 150, b.y + 130 + Math.sin(a) * 92, 14, '#ffffff', '#ffffff'); }
      ctx.restore();
      if (inf.logo) ctx.drawImage(inf.logo, cx - 70, b.y + 60, 140, 140);
      const ink = '#fffaf0'; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `900 64px ${HAND_FONT}`; ctx.fillText(c, cx, b.y + 240);
      ctx.font = 'bold 24px monospace'; ctx.fillText('ALL-STARS', cx, b.y + 284);
      ctx.font = 'bold 18px monospace'; ctx.textAlign = 'left';
      ctx.fillText('O', b.x + 70, b.y + 330); ctx.fillText('D', b.x + 270, b.y + 330);
      for (let s = 0; s < Math.ceil(inf.off); s++) drawStar(b.x + 100 + s * 26, b.y + 330, 11, '#ffd23f', '#8a5a00');
      for (let s = 0; s < Math.ceil(inf.def); s++) drawStar(b.x + 300 + s * 26, b.y + 330, 11, '#ffd23f', '#8a5a00');
      ctx.font = '17px monospace';
      inf.stars.forEach(([g, p], i) => { const y = b.y + 376 + i * 28; ctx.fillStyle = 'rgba(255,250,240,0.7)'; ctx.fillText(g, b.x + 70, y); ctx.fillStyle = ink; ctx.fillText(String(p.name).slice(0, 24), b.x + 130, y); });
      if (cur === 'as' + c) {   // (the side being picked has this one: a gold frame and a tag)
        ctx.strokeStyle = RES.gold; ctx.lineWidth = 6; ctx.strokeRect(b.x + 8, b.y + 8, b.w - 16, b.h - 16);
        ctx.fillStyle = RES.gold; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.fillText('PICKED', cx, b.y + 30);
      }
    });
  }
}
function exgListDraw() {   // the open guest tab: the two all-star teams, or the workshop's teams (paged)
  const P = EXG_P, ink = RES.line;
  if (pickConf === 'ALL') { exgAsDraw(); return; }
  const L = wsdLoad().teams, pgs = Math.max(1, Math.ceil(L.length / P.rows)); EXG.pg = Math.min(EXG.pg, pgs - 1);
  if (!L.length) { ctx.fillStyle = ink; ctx.font = '24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Make a team in the WORKSHOP first', W / 2, 330); }
  for (let i = 0; i < P.rows; i++) {
    const t = L[EXG.pg * P.rows + i]; if (!t) break;
    menuBtn(EXG_ROWS[i], '', RES.bright, 18, b => {   // (a binder short of a spot still plays: the game's unnamed bench men and walk-on kicker fill it, placeRoster / kickerFor)
      const cy = b.y + b.h / 2; ctx.textBaseline = 'middle';
      ctx.fillStyle = t.home[0]; ctx.fillRect(b.x + 14, cy - 16, 18, 32); ctx.fillStyle = t.home[1]; ctx.fillRect(b.x + 32, cy - 16, 18, 32);
      ctx.fillStyle = ink; ctx.textAlign = 'left'; { const nw = b.w - 62 - 140; uiText(`${t.city} ${t.nick}`, b.x + 62, cy, nw, b.h - 8, 20, 2, 'bold #px monospace', nw); }   // (the name fits the gap before the stars)
      ctx.textAlign = 'right'; ctx.font = 'bold 16px monospace';
      ctx.fillText(`${exgStars(t, 0)} / ${exgStars(t, 1)}`, b.x + b.w - 40, cy); drawStar(b.x + b.w - 22, cy, 10, '#ffd23f', '#8a5a00');
    });
  }
  if (pgs > 1) { menuBtn(P.prev, '<', RES.bright, 24, undefined, EXG.pg > 0); menuBtn(P.next, '>', RES.bright, 24, undefined, EXG.pg < pgs - 1); }
}
const exgShut = () => { if (pickConf === 'ALL' || pickConf === 'CUS') pickConf = 'AFC'; };   // (the picker closed on a guest tab: every other picker reads pickConf as AFC / NFC)
function exgClick(p) {   // true if the picker's guest tabs / list took the press
  if (!exGuestPick()) return false;
  const k = Object.keys(PICK_GTABS).find(k => inBtn(p, PICK_GTABS[k])); if (k) { pickConf = k; EXG.pg = 0; EXG.as = null; return true; }
  if (!exgTab()) return false;
  const P = EXG_P, put = t => { wsGuestOn(MATCH[teamPick], t); defaultKits(); teamPick = null; exgShut(); };
  if (pickConf === 'ALL') {   // (only a card takes the press: the AFC / NFC tabs and CANCEL go on to teamPickClick)
    const c = ['AFC', 'NFC'].find(c => inBtn(p, EXG_AS[c]));
    if (c) put(wsAllStar(c));
    return !!c;
  }
  const L = wsdLoad().teams, pgs = Math.max(1, Math.ceil(L.length / P.rows));
  if (pgs > 1 && inBtn(p, P.prev)) { EXG.pg = Math.max(0, EXG.pg - 1); return true; }
  if (pgs > 1 && inBtn(p, P.next)) { EXG.pg = Math.min(pgs - 1, EXG.pg + 1); return true; }
  const r = EXG_ROWS.findIndex(b => inBtn(p, b)), t = r >= 0 && L[EXG.pg * P.rows + r];
  if (t) put(t);
  return !!t;
}
// PLAY on the exhibition: the helmets bump first, then the game loads (advanceResults)
function exPlay() {
  if (EXA.go) return;
  EXA.go = performance.now();
  setTimeout(() => { if (EXA.go) matchBumpSfx(); }, EX_FX.collideMs * 0.65);   // (once, the moment the helmets meet: drawMatchupEx's charge -> bump)
  setTimeout(() => { EXA.go = 0; if (results && results.screen === 'exhibition' && GAMEMODE.side) { simMode = 'none'; reset(); } }, EX_FX.collideMs);
}
const exWx = () => {   // the weather shown here: { code, dome }
  if (SETTINGS.weather === false) return null;
  const f = wxForecast(), pickd = WX_PICK.code != null && WX_PICK.code !== 'AUTO';
  return { code: pickd ? WX_PICK.code : f.code, dome: !pickd && f.roof === 'dome' };
};
const fr = v => v - Math.floor(v);
// the weather as a scene inside a rectangle: tint plus rain streaks, snow flakes or wind dashes (dens / sc shrink it for the little preview)
function wxScene(code, x, y, w, h, dens = 1, sc = 1, a = 1) {
  const snow = code >= 7, rain = code >= 4 && code <= 6, wind = code >= 1 && code <= 3, lvl = snow ? code - 7 : rain ? code - 4 : code - 1, t = performance.now() / 1000;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (snow) { ctx.fillStyle = `rgba(215,228,248,${(0.14 + lvl * 0.05) * a})`; ctx.fillRect(x, y, w, h); }
  else if (rain) { ctx.fillStyle = `rgba(60,90,140,${(0.07 + lvl * 0.05) * a})`; ctx.fillRect(x, y, w, h); }
  else if (code === 0) { ctx.fillStyle = `rgba(255,222,110,${0.07 * a})`; ctx.fillRect(x, y, w, h); }
  const base = rain ? [28, 60, 110][lvl] : snow ? [26, 56, 100][lvl] : wind ? [4, 8, 14][lvl] : 0, n = Math.ceil(base * dens);
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const r1 = fr(Math.sin(i * 12.9898) * 43758.5453), r2 = fr(Math.sin(i * 78.233) * 12345.678), r3 = fr(Math.sin(i * 39.346) * 24634.6345);
    if (rain) {
      const px = x + (r1 * w + t * 60 * sc) % w, py = y + (r2 * h + t * (520 + r3 * 280) * sc) % h, len = (12 + r3 * 10) * sc;
      ctx.strokeStyle = `rgba(70,110,170,${0.5 * a})`; ctx.lineWidth = Math.max(1, 1.4 * sc);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - len * 0.25, py - len); ctx.stroke();
    } else if (snow) {
      const px = x + ((r1 * w + Math.sin(t * 0.9 + i) * 16 * sc) % w + w) % w, py = y + (r2 * h + t * (28 + r3 * 34) * sc) % h, rr = (1.4 + r3 * 2.2) * sc;
      ctx.fillStyle = `rgba(255,255,255,${0.95 * a})`; ctx.strokeStyle = `rgba(120,140,170,${0.5 * a})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (wind) {
      const px = x + (r1 * w + t * (240 + r3 * 220) * sc) % w, py = y + r2 * h, len = (34 + r3 * 30) * sc;
      ctx.strokeStyle = `rgba(90,100,120,${0.35 * a})`; ctx.lineWidth = Math.max(1, 2 * sc);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - len * 0.6, py - 5 * sc, px - len, py); ctx.stroke();
    }
  }
  ctx.restore();
}
// pencil field lines behind everything: yard lines, hash marks and a goalpost scribble at each end
function exFieldDoodle() {   // (faint: it must not compete with the content; built across the widened desk too)
  ctx.save(); ctx.strokeStyle = 'rgba(70,60,40,0.07)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = -3; i < 15; i++) {
    const x = 70 + i * 104;
    ctx.beginPath(); for (let y = 78; y <= 700; y += 31) ctx.lineTo(x + Math.sin(y * 0.05 + i * 2.1) * 2.2, y); ctx.stroke();
    for (let y = 110; y < 690; y += 62) { ctx.beginPath(); ctx.moveTo(x + 46, y); ctx.lineTo(x + 58, y); ctx.stroke(); }
  }
  ctx.restore();
}
function tapeStrip(x, y, w, h, rot) {   // a piece of masking tape
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(232,214,160,0.8)'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(150,125,70,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}
function slip(x, y, w, h, rot, paper = '#fffdf4') {   // a slip of paper taped down by its top corners
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(40,25,5,0.16)'; ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
  ctx.fillStyle = paper; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 1.2; ctx.strokeRect(-w / 2, -h / 2, w, h);
  tapeStrip(-w / 2 + 24, -h / 2 + 1, 48, 16, -0.5); tapeStrip(w / 2 - 24, -h / 2 + 1, 48, 16, 0.5);
  ctx.restore();
}
function card(x, y, w, h) {   // a plain paper card: no tape
  ctx.fillStyle = 'rgba(40,25,5,0.14)'; ctx.fillRect(x + 2, y + 3, w, h);
  ctx.fillStyle = 'rgba(255,253,244,0.92)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
}
function rowStars(x, y, n, col, other) {   // stars in a row, left to right (a partial one is clipped)
  for (let i = 0; i < Math.ceil(n - 0.01); i++) {
    const sx = x + 8 + i * 19, f = Math.min(1, n - i), fill = i >= 5 ? '#e0101a' : col, rim = i >= 5 ? '#ffd23a' : other;
    if (f < 1) drawStar(sx, y, 8, 'rgba(0,0,0,0.18)', rim, 1.5);
    ctx.save(); if (f < 1) { ctx.beginPath(); ctx.rect(sx - 10, y - 10, 20 * f, 20); ctx.clip(); }
    drawStar(sx, y, 8, fill, rim, 1.5); ctx.restore();
  }
}
function drawPadIcon(cx, cy, ink) {   // a game controller doodle
  ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.4; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 16, cy - 9); ctx.lineTo(cx + 16, cy - 9); ctx.quadraticCurveTo(cx + 27, cy - 9, cx + 24, cy + 3); ctx.quadraticCurveTo(cx + 22, cy + 12, cx + 15, cy + 9);
  ctx.lineTo(cx + 9, cy + 3); ctx.lineTo(cx - 9, cy + 3); ctx.lineTo(cx - 15, cy + 9); ctx.quadraticCurveTo(cx - 22, cy + 12, cx - 24, cy + 3); ctx.quadraticCurveTo(cx - 27, cy - 9, cx - 16, cy - 9); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 16, cy - 4); ctx.lineTo(cx - 8, cy - 4); ctx.moveTo(cx - 12, cy - 8); ctx.lineTo(cx - 12, cy); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + 9, cy - 5, 1.8, 0, 7); ctx.arc(cx + 16, cy - 2, 1.8, 0, 7); ctx.fill();
  ctx.restore();
}
function drawBotIcon(cx, cy, ink) {   // a little robot doodle
  ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.4; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeRect(cx - 14, cy - 9, 28, 21);
  ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.lineTo(cx, cy - 16); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx - 19, cy); ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 19, cy); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy - 18, 2.2, 0, 7); ctx.arc(cx - 6, cy - 2, 2.4, 0, 7); ctx.arc(cx + 6, cy - 2, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 7, cy + 6); ctx.lineTo(cx - 3.5, cy + 8); ctx.lineTo(cx, cy + 6); ctx.lineTo(cx + 3.5, cy + 8); ctx.lineTo(cx + 7, cy + 6); ctx.stroke();
  ctx.restore();
}
function drawDie(cx, cy, s, ink) {   // a die showing five
  ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
  for (const [dx, dy] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(cx + dx * s * 0.5, cy + dy * s * 0.5, s * 0.17, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawFlame(cx, by, h, fill, ink) {   // a scribbled flame standing on by
  const w = h * 0.62;
  ctx.beginPath(); ctx.moveTo(cx, by - h);
  ctx.bezierCurveTo(cx + w * 0.2, by - h * 0.7, cx + w, by - h * 0.55, cx + w * 0.7, by - h * 0.2);
  ctx.bezierCurveTo(cx + w * 0.55, by, cx + w * 0.2, by, cx, by);
  ctx.bezierCurveTo(cx - w * 0.2, by, cx - w * 0.6, by - h * 0.05, cx - w * 0.7, by - h * 0.3);
  ctx.bezierCurveTo(cx - w * 0.8, by - h * 0.5, cx - w * 0.2, by - h * 0.6, cx, by - h);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
}
function drawFlameMeter(b, now, o) {   // the CPU's level: six flames that grow, lit up to the current difficulty (o = { lvl, txt }: someone else's, the online guest's view of the host's)
  const lvl = o ? o.lvl : DIFFS.indexOf(curDiff()) + 1, x0 = b.x + 14, over = !o && hoverPt && inBtn(hoverPt, b);
  ctx.save(); ctx.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    const lit = i < lvl, h = 12 + i * 3, sway = lit ? Math.sin(now / 160 + i * 1.7) * 1.2 : 0;
    drawFlame(x0 + i * 24 + sway, b.y + b.h - 3, h * (over ? 1.08 : 1), lit ? ['#ffd23a', '#ffb02a', '#ff8a1e', '#f4601a', '#e0301a', '#b3120f'][i] : null, lit ? RES.line : 'rgba(70,60,40,0.35)');
  }
  ctx.fillStyle = RES.line; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(o ? o.txt : exCustom() ? 'CUSTOM' : dn(curDiff()), b.x + 160, b.y + b.h / 2 + 1);
  ctx.restore();
}
function stampFace(b) {   // PLAY as an ink stamp
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate(-0.07);
  ctx.strokeStyle = ctx.fillStyle = '#fff8e8'; ctx.lineWidth = 4; ctx.strokeRect(-b.w / 2 + 10, -b.h / 2 + 9, b.w - 20, b.h - 18);
  ctx.lineWidth = 1.5; ctx.strokeRect(-b.w / 2 + 16, -b.h / 2 + 15, b.w - 32, b.h - 30);
  ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KICKOFF', 0, -6);
  ctx.font = 'bold 13px monospace'; ctx.fillText('PLAY BALL ▸', 0, 16);
  ctx.fillStyle = '#c0392b';   // (worn spots where the ink didn't take)
  for (let i = 0; i < 16; i++) ctx.fillRect(-b.w / 2 + 12 + fr(Math.sin(i * 37.7) * 999) * (b.w - 24), -b.h / 2 + 10 + fr(Math.sin(i * 91.3) * 777) * (b.h - 20), 2 + i % 3, 2);
  ctx.restore();
}
function drawMatchupEx() {
  const now = performance.now(), online = LOBBY.open, lobby = onlLobbyActive(), roles = sideRoles(), keys = Object.keys(NFL);
  if (EXA.ex !== GAMEMODE) { EXA.ex = GAMEMODE; EXA.last = [null, null]; EXA.slide = [null, null]; EXA.shuffle = null; EXA.go = 0; }
  if (EXA.shuffle && now - EXA.shuffle.t0 >= EX_FX.shuffleMs) { EXA.shuffle = null; exQuickApply(); EXA.last = [null, null]; EXA.slide = [null, null]; }
  const shuffling = !!EXA.shuffle;
  // the team shown on each side (the dice flickers through teams), and a slide when a side's team changes
  const shown = roles.map((role, side) => shuffling ? keys[Math.floor(fr(Math.sin(Math.floor(now / 90) * (side + 3.1)) * 9999) * keys.length)] : MATCH[role]);
  if (!shuffling) roles.forEach((role, side) => {
    const k = MATCH[role];
    if (EXA.last[side] && EXA.last[side] !== k) EXA.slide[side] = { t0: now, from: EXA.last[side], dir: keys.indexOf(k) > keys.indexOf(EXA.last[side]) ? 1 : -1 };
    EXA.last[side] = k;
  });
  paperBg();
  exFieldDoodle();
  const wx = exWx(), WW = W + 2 * DESK_X;   // (the weather covers the widened desk too, out to the screen's edges)
  if (wx) {
    if (!wx.dome) wxScene(wx.code, -DESK_X, 0, WW, H, WW / W, 1, 1);
    ctx.save(); ctx.translate(1196, 52); if (wx.code === 0 && !wx.dome) ctx.rotate(now / 6000);
    wxIcon(wx.dome ? 0 : wx.code, 0, 0, 30, wx.dome, RES.line);
    ctx.restore();
  }
  if (!tossWinner) tossWinner = Math.random() < 0.5 ? 'you' : 'opp';   // (the opening coin toss is decided here, before the game)
  // title, with a hand-drawn underline
  ctx.fillStyle = RES.line; ctx.font = 'bold 50px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const title = online ? 'ONLINE' : 'SCRIMMAGE', tw = ctx.measureText(title).width / 2;
  uiTitle(title, W / 2, 42, 50);
  ctx.save(); ctx.strokeStyle = '#c0392b'; ctx.lineCap = 'round';
  for (const [lw, off, sh] of [[4, 0, 6], [2.5, 4, -2]]) {
    ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const u = i / 24; ctx.lineTo(W / 2 - tw - sh + u * (tw * 2 + sh * 2), 74 + off + Math.sin(u * 9 + off) * 2 + u * 1.5); }
    ctx.stroke();
  }
  ctx.restore();
  // bottom: the taped GAME NOTES strip, same as the franchise matchup: weather | uniforms | ball
  { const S0 = MT_STRIP;
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(S0.x + 3, S0.y + 4, S0.w, S0.h);
    ctx.fillStyle = RES.bright; ctx.fillRect(S0.x, S0.y, S0.w, S0.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(S0.x, S0.y, S0.w, S0.h);
    ctx.save(); ctx.fillStyle = 'rgba(232,220,176,0.92)';
    for (const [tx, ty, a] of [[S0.x + 6, S0.y + 2, -0.7], [S0.x + S0.w - 6, S0.y + 2, 0.7], [S0.x + 6, S0.y + S0.h - 2, 0.7], [S0.x + S0.w - 6, S0.y + S0.h - 2, -0.7]]) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); ctx.fillRect(-22, -8, 44, 16); ctx.restore(); }
    ctx.restore();
    ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 14px monospace';
    ctx.fillText('UNIFORMS', 470, 630); ctx.fillText('BALL ' + (MATCH.ball + 1), 696, 630);
    ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
    for (const dx of [346, 604]) { ctx.beginPath(); ctx.moveTo(dx, S0.y + 12); ctx.lineTo(dx, S0.y + S0.h - 12); ctx.stroke(); }
    ctx.setLineDash([]);
    if (SETTINGS.weather === false) { ctx.fillStyle = RES.dim; ctx.font = 'bold 16px monospace'; ctx.fillText('WEATHER OFF', 236, 668); }
  }
  roles.map((role, side) => [UNI_BTNS[side], shown[side], MATCH[role + 'Kit']]).forEach(([b, team, kit]) => {
    menuBtn(b, kit === 'alt' ? 'ALT' : kit.toUpperCase(), RES.bright, 20, undefined, onlMineSide(UNI_BTNS.indexOf(b)));
    if (!team || !NFL[team] || !NFL[team][kit === 'alt' ? 'alt' : kit]) return;   // (an online lobby side with no team yet threw here mid-paint)
    const [m, s] = kitColors(team, kit);
    for (let i = 0; i < 4; i++) { const dx = b.x + 10 + i * 24; ctx.fillStyle = '#0b1a3a'; ctx.fillRect(dx - 1, b.y + b.h + 3, 18, 8); ctx.fillStyle = i % 2 ? s : m; ctx.fillRect(dx, b.y + b.h + 4, 16, 6); }
  });
  menuBtn(BALL_BTN, '', RES.bright, 22, b => { ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate(-0.12); drawFootball(30, 15, 1, -4); ctx.restore(); }, onlHostOnly());
  drawWxCard(true);
  if (lobby) drawOnlLobbyExtras();   // (online lobby: CONTROL FEEL + the connection warning, 13-post-online)
  const badge = rivalBadge(shown[0], shown[1]);
  if (badge) {   // the one thing the screen doesn't already say
    ctx.save(); ctx.translate(640, 472); ctx.rotate(-0.03);
    ctx.fillStyle = 'rgba(40,25,5,0.2)'; ctx.fillRect(-106, -22, 224, 52); ctx.fillStyle = '#ffe97a'; ctx.fillRect(-110, -26, 224, 52);
    tapeStrip(0, -26, 54, 15, 0.05);
    ctx.fillStyle = '#c0392b'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(badge, 0, 2, 206);
    ctx.restore();
  }
  // the two sides
  const youRole = online ? (LOBBY.role || 'you') : 'you', meSide = online ? roles.indexOf(youRole) : GAMEMODE.two ? -1 : roles.indexOf('you');
  const go = EXA.go ? Math.min(1, (now - EXA.go) / EX_FX.collideMs) : 0, easeOut = u => 1 - (1 - u) * (1 - u) * (1 - u);
  const playHover = !!(hoverPt && inBtn(hoverPt, MENU_NEXT));
  const tapes = teamTapes();
  roles.forEach((role, side) => {
    const x = HELM_X[side], key = shown[side], mineSide = onlMineSide(side);
    if (!NFL[key]) return;   // (an online lobby side with no team yet threw here mid-paint)
    const hov = !!(hoverPt && inBtn(hoverPt, HELM_BTNS[side])) && !shuffling && mineSide;
    const hovCarousel = hov || (!!(hoverPt && (inBtn(hoverPt, PEEK_BTNS[side * 2]) || inBtn(hoverPt, PEEK_BTNS[side * 2 + 1]))) && mineSide);
    // PLAYER / CPU (online: you / opponent), with the CPU's flame meter
    const isMe = online ? role === youRole : (role === 'you' || !!GAMEMODE.two);
    menuBtn(CTRL_BTNS[side], '', isMe ? SEL : RES.bright, 22, b => {
      (isMe ? drawPadIcon : drawBotIcon)(b.x + 36, b.y + b.h / 2 + 1, b.ink);
      ctx.fillStyle = b.ink; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(online ? (isMe ? 'YOU' : 'OPPONENT') : isMe ? 'PLAYER' : 'CPU', b.x + b.w / 2 + 20, b.y + b.h / 2 + 2, b.w - 76);
    }, !online);
    if (!online && !GAMEMODE.two && role === 'opp') drawFlameMeter(DIFF_BTNS[side], now);
    // the helmets: faded neighbours (clear when you hover), the team in the middle (sliding in when it changes), hover wobble, and the bump
    const dirIn = side ? -1 : 1;
    let dx = 0, tilt = 0, lift = 0;
    if (go) {
      const wind = 0.4, charge = 0.65, gap = (HELM_X[1] - HELM_X[0] - (2 * HELM_R * 0.9 - 40)) / 2;   // (the helmets meet in the middle whatever their size)
      if (go < wind) dx = -40 * easeOut(go / wind);
      else if (go < charge) { const u = (go - wind) / (charge - wind); dx = -40 + (gap + 40) * u * u; tilt = 0.36 * u; }
      else { const u = (go - charge) / (1 - charge); dx = gap - 30 * Math.sin(u * 9) * (1 - u); tilt = 0.36 - 0.1 * u; lift = -10 * Math.max(0, Math.sin(u * 6)) * (1 - u); }
      dx *= dirIn; tilt *= dirIn;
    } else if (playHover) tilt = EX_FX.hoverPlay * dirIn;
    if (hov) tilt += Math.sin(now / 80) * EX_FX.wobble;
    const helm = (k, cx, cy, r, alpha, th, t) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, cy + r); ctx.rotate(t); ctx.translate(-cx, -cy - r);
      drawBigHelmet(cx, cy, r, th, !!side, k); ctx.restore();
    };
    const peekA = (1 - go) * (shuffling ? 0.1 : hovCarousel ? 0.6 : 0.14);
    if (peekA > 0.01 && !go) for (const d of [-1, 1]) { const nk = shuffling ? key : exNeighbor(role, d); helm(nk, x + d * EX_FX.peekDx, HELM_Y + 40, EX_FX.peekR, peekA, makeKit(nk, 'home'), 0); }
    const sl = EXA.slide[side], u = sl ? Math.min(1, (now - sl.t0) / EX_FX.slideMs) : 1, e = easeOut(u);
    if (sl && u >= 1) EXA.slide[side] = null;
    const theme = shuffling ? makeKit(key, 'home') : role === 'you' ? TEAMS.off : TEAMS.def;
    if (sl && u < 1) {
      helm(sl.from, x + dx - sl.dir * e * 240, HELM_Y + lift, HELM_R, 1 - e, makeKit(sl.from, 'home'), tilt);
      helm(key, x + dx + sl.dir * (1 - e) * 240, HELM_Y + lift, HELM_R, e, theme, tilt);
    } else helm(key, x + dx, HELM_Y + lift - (hov ? 4 : 0), HELM_R, 1, theme, tilt);
    // "click to switch", a doodle arrow pointing up at the helmet
    if (mineSide && !go && !shuffling) {
      const bob = Math.sin(now / 300) * 2;
      ctx.save(); ctx.strokeStyle = ctx.fillStyle = RES.dim; ctx.lineWidth = 2; ctx.lineCap = ctx.lineJoin = 'round';
      ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(TOUCH ? 'tap to switch' : 'click to switch', x + 14, 412);
      ctx.beginPath(); ctx.moveTo(x - 70, 413); ctx.quadraticCurveTo(x - 88, 403 - bob, x - 74, 389 - bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 74, 388 - bob); ctx.lineTo(x - 83, 395 - bob); ctx.moveTo(x - 74, 388 - bob); ctx.lineTo(x - 66, 397 - bob); ctx.stroke();
      ctx.restore();
    }
    // "you are" arrow (outside the helmet)
    if (side === meSide) {
      const o = side ? 1 : -1, ax = side ? W - 100 : 100;
      ctx.save(); ctx.translate(ax, 238); ctx.rotate(o * 0.08); ctx.fillStyle = ctx.strokeStyle = '#c0392b'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(online ? 'YOU' : 'YOU ARE', 0, 0); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round';
      const sx = ax - o * 40, ex = side ? x + HELM_R - 16 : x - HELM_R + 16;
      ctx.beginPath(); ctx.moveTo(sx, 256); ctx.quadraticCurveTo((sx + ex) / 2, 300, ex, 286); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex, 286); ctx.lineTo(ex + o * 13, 276); ctx.moveTo(ex, 286); ctx.lineTo(ex + o * 13, 297); ctx.stroke();
      ctx.restore();
    }
    // the team name (a button to pick from the full list) and the dice (a random team)
    menuBtn(NAME_BTNS[side], NFL[key].city, RES.bright, 44, undefined, mineSide);
    menuBtn(SWAP_BTNS[side], '', RES.bright, 22, b => drawDie(b.x + b.w / 2, b.y + b.h / 2, 13, b.ink), mineSide);
    // one info card: division and style, the star QB, offence and defence stars side by side (the scouting note only on hover)
    const tp = tapes[key] || { qb: 'unknown', style: 'BALANCED' }, st = teamStars(key), kc = kitColors(key, 'home'), cardB = { x: x - 215, y: 502, w: 430, h: 78 };
    card(cardB.x, cardB.y, cardB.w, cardB.h);
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const gt = exGuestT(key), div = gt ? (/^as/.test(gt.id) ? 'PRO BOWL' : 'CUSTOM') : NFL[key].conf;   // (a guest has no division: the slot it borrows does)
    ctx.font = 'bold 18px monospace'; ctx.fillText(`${div}  |  ${tp.style}`, x, 520, 410);
    ctx.fillText(`QB ${tp.qb}`, x, 540, 410);
    ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
    ctx.fillText('OFF', x - 150, 563); rowStars(x - 112, 563, st.off, kc[0], kc[1]);
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.fillText('DEF', x + 12, 563); rowStars(x + 50, 563, st.def, kc[1], kc[0]);
    if (hov || (hoverPt && inBtn(hoverPt, cardB))) { ctx.fillStyle = RES.dim; ctx.font = 'italic 14px monospace'; ctx.textAlign = 'center'; ctx.fillText(scoutNote(key), x, 598, 420); }
    ctx.textAlign = 'center';
  });
  // QUICK MATCH (not online: each player picks their own team), small, beside KICKOFF
  if (!online) menuBtn(QM_BTN, '', RES.bright, 20, b => {
    drawDie(b.x + 24, b.y + b.h / 2, 11, b.ink);
    ctx.fillStyle = b.ink; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('QUICK', b.x + b.w / 2 + 18, b.y + b.h / 2 - 9); ctx.fillText('MATCH', b.x + b.w / 2 + 18, b.y + b.h / 2 + 9);
  });
  if (shuffling) {   // papers shuffling around the centre
    const u = (now - EXA.shuffle.t0) / EX_FX.shuffleMs;
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const a = u * 7 + i * 0.7, rr = 120 + 70 * Math.sin(u * Math.PI) * (0.6 + 0.4 * fr(i * 0.37));
      ctx.save(); ctx.translate(W / 2 + Math.cos(a) * rr * 1.7, 340 + Math.sin(a) * rr * 0.7); ctx.rotate(a * 1.6);
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9; ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = 'rgba(120,100,70,0.6)'; ctx.lineWidth = 1.5;
      ctx.fillRect(-26, -18, 52, 36); ctx.strokeRect(-26, -18, 52, 36); ctx.restore();
    }
    ctx.restore();
  }
  if (go > 0.65) {   // the bump: a flash and POW
    const u = (go - 0.65) / 0.35;
    ctx.save(); ctx.globalAlpha = Math.max(0, 0.5 - u * 0.7); ctx.fillStyle = '#fff'; ctx.fillRect(-DESK_X, 0, WW, H); ctx.restore();
    ctx.save(); ctx.translate(W / 2, HELM_Y - 30); ctx.rotate(-0.1); ctx.globalAlpha = Math.max(0, 1 - u); const sc = 0.8 + u * 0.5; ctx.scale(sc, sc);
    ctx.fillStyle = '#c0392b'; ctx.strokeStyle = '#ffe97a'; ctx.lineWidth = 6; ctx.font = 'bold 64px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText('POW!', 0, 0); ctx.fillText('POW!', 0, 0); ctx.restore();
  }
  // back, settings, PLAY (a bold red KICKOFF stamp: the loudest thing on the page)
  menuBtn(BACK_BTN, '', RES.bright, 22, back => {
    ctx.fillStyle = RES.line; ctx.beginPath();
    ctx.moveTo(back.x + 20, back.y + 40); ctx.lineTo(back.x + 42, back.y + 20); ctx.lineTo(back.x + 42, back.y + 32);
    ctx.lineTo(back.x + 64, back.y + 32); ctx.lineTo(back.x + 64, back.y + 48); ctx.lineTo(back.x + 42, back.y + 48);
    ctx.lineTo(back.x + 42, back.y + 60); ctx.closePath(); ctx.fill();
  });
  if (GAMEMODE.side) menuBtn(EX_SET_BTN, '', '#8b8e90', 24, gearIcon);   // (this exhibition's settings, top left)
  const host = !lobby || LOBBY.role === 'you';
  menuBtn(MENU_NEXT, host ? '' : 'WAITING\nON HOST', host ? '#c0392b' : RES.bright, 18, host ? stampFace : undefined, host);
  if (lobby && ol.note) { ctx.save(); ctx.fillStyle = '#c0392b'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ol.note, W / 2, 712); ctx.restore(); }
}
// --- matchup scene (franchise only) --------------------------------------------------------------
// Pregame moment: helmets slam in from the sides (shake, dust, VS pop), tilted toward each other with an idle bob and glint; the favourite
// is bigger with a crown, the underdog is taped up. Scribbled play diagram behind, sticky scouting notes, a stakes stamp, weather in the
// scene, mascot doodles, and one taped GAME NOTES strip (forecast / uniforms / ball) along the bottom.
const MT = { slide: 0.8, shake: 0.35, shakePx: 7, tilt: 0.1, bob: 4, big: 1.1, small: 0.94, homeEdge: 0.3, even: 0.4, oddsK: 0.5, restart: 400, flakes: 46, drips: 12,
  settle: 0.3, inQuiet: 250 };   // (the league tapes, Post photos and the game warm-up wait for the entrance + settle s, and no input in the last inQuiet ms)   // (seconds / px / radians; restart = ms of no drawing before the intro replays)
const F_UNI = [{ x: 358, y: 646, w: 108, h: 44 }, { x: 474, y: 646, w: 108, h: 44 }], F_BALL = { x: 628, y: 646, w: 136, h: 44 };
const MT_STRIP = { x: 130, y: 614, w: 650, h: 90 };
let mtLast = 0, mtT0 = 0, mtSfxT0 = -1;
let mtInT = 0;   // (the last press / key on any screen: heavy work waits for a quiet hand)
for (const t of ['pointerdown', 'keydown']) window.addEventListener(t, () => { mtInT = performance.now(); }, true);
window.addEventListener('pointermove', e => { if (e.buttons) mtInT = performance.now(); }, true);
let mtAnyT = -1e9;   // (the last press, key or pointer move of any kind: the league tapes wait LG_TAPE.idleMs after it)
for (const t of ['pointerdown', 'pointermove', 'keydown']) window.addEventListener(t, () => { mtAnyT = performance.now(); }, true);
let mtOn = false, mtEnterT = 0;
function mtWatch() {   // (every frame, from lgTapeTick, before the paint) the intro plays when the screen comes up, never again while it stays up
  const on = !!results && results.screen === 'matchup', now = performance.now();
  if (on && !mtOn) { mtEnterT = now; mtLast = 0; }
  else if (on && mtLast) mtLast = now;   // (a still menu skips its paints: the old 400 ms test replayed the intro after any idle spell)
  mtOn = on;
}
function mtSettled() {   // the matchup screen's entrance is over (or it isn't showing one) and no hand is busy
  const now = performance.now();
  if (now - mtInT < MT.inQuiet || Object.keys(HELD.kb).length) return false;
  if (!results || results.screen !== 'matchup' || GAMEMODE.side) return true;   // (no franchise entrance to protect)
  if (!mtT0 || mtT0 < mtEnterT) return false;   // (the screen came up and its first paint hasn't run yet)
  return now - mtT0 > (MT.slide + MT.shake + MT.settle) * 1000;
}
const mtHash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function mtPen(x1, y1, x2, y2, seed) {   // a wobbly pen line
  ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i <= 4; i++) { const f = i / 4; ctx.lineTo(x1 + (x2 - x1) * f + (mtHash(seed + i) - 0.5) * 5, y1 + (y2 - y1) * f + (mtHash(seed + i + 9) - 0.5) * 5); }
  ctx.stroke();
}
function mtArrow(x1, y1, x2, y2, seed) {
  mtPen(x1, y1, x2, y2, seed); const a = Math.atan2(y2 - y1, x2 - x1);
  mtPen(x2, y2, x2 - Math.cos(a - 0.5) * 16, y2 - Math.sin(a - 0.5) * 16, seed + 3); mtPen(x2, y2, x2 - Math.cos(a + 0.5) * 16, y2 - Math.sin(a + 0.5) * 16, seed + 5);
}
function mtDiagram() {   // X's and O's, arrows and a dashed route, in faint pen
  ctx.save(); ctx.globalAlpha = 0.28; ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 5; i++) {
    const ox = 430 + i * 105, oy = 430 + (i === 2 ? 18 : 0);
    ctx.beginPath(); for (let a = 0; a <= 6.7; a += 0.4) { const r = 15 + (mtHash(i * 7 + a * 5) - 0.5) * 3, px = ox + Math.cos(a) * r, py = oy + Math.sin(a) * r; if (a) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
    const xx = 455 + i * 100, xy = 372;
    mtPen(xx - 13, xy - 13, xx + 13, xy + 13, 50 + i * 7); mtPen(xx + 13, xy - 13, xx - 13, xy + 13, 70 + i * 7);
  }
  mtArrow(535, 405, 535, 330, 120); mtArrow(745, 405, 700, 340, 140);
  ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(420, 470); ctx.quadraticCurveTo(780, 490, 872, 252); ctx.stroke(); ctx.setLineDash([]);
  mtArrow(862, 270, 872, 250, 160);
  ctx.restore();
}
function mtWeather(code, now) {   // light snow = flakes + a frosty edge; rain = ink drips down from the top
  if (code >= 7) {
    ctx.save();
    for (const [x, y, w, h, g] of [[0, 0, 44, H, [0, 0, 44, 0]], [W - 44, 0, 44, H, [W, 0, W - 44, 0]], [0, 0, W, 34, [0, 0, 0, 34]], [0, H - 34, W, 34, [0, H, 0, H - 34]]]) {
      const gr = ctx.createLinearGradient(g[0], g[1], g[2], g[3]); gr.addColorStop(0, 'rgba(225,238,255,0.55)'); gr.addColorStop(1, 'rgba(225,238,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
    }
    const n = Math.round(MT.flakes * (code === 7 ? 0.6 : code === 8 ? 1 : 1.6)), t = now / 1000;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(120,150,190,0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const sp = 28 + mtHash(i + 3) * 36, x = ((mtHash(i) * W + Math.sin(t * 0.8 + i) * 22 - t * 10) % W + W) % W, y = (mtHash(i + 40) * H + t * sp) % H, r = 2 + mtHash(i + 80) * 2.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  } else if (code >= 4) {
    ctx.save(); ctx.fillStyle = RES.line; ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.55;
    for (let i = 0; i < MT.drips; i++) {
      const x = 60 + mtHash(i + 5) * (W - 120), cyc = 3 + mtHash(i + 20) * 3, f = ((now / 1000 + mtHash(i + 30) * cyc) % cyc) / cyc, len = 30 + Math.min(1, f * 1.6) * (60 + mtHash(i + 60) * 90);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, len); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, len + 3, 4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}
function mtWrap(text, w) {
  const out = []; let line = '';
  for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (line && ctx.measureText(t).width > w) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line);
  return out;
}
function mtScout(role, off, def) {   // 3 one-line notes for a team
  const key = MATCH[role], gap = off - def;
  const star = gap >= 1 ? 'Strong offense, soft defense' : gap <= -1 ? 'Tough defense, shaky offense' : 'Balanced team';
  if (role === 'you') return ['YOUR NOTES', [(MATCH.home === 'you' ? 'Home crowd behind us' : 'Road game, quiet crowd'), star, `Offense ${off.toFixed(1)} / Defense ${def.toFixed(1)} stars`]];
  const t = tendOf(key);
  const alt = [t.c0 ? 'Loves Cover 0 on defense' : null, t.blitz > 1 ? 'Blitzes a lot' : t.blitz < 1 ? 'Rarely blitzes' : null, t.fourth > 1 ? 'Goes for it on 4th down' : t.fourth < 1 ? 'Plays it safe on 4th' : null, t.press ? 'Plays press coverage' : null].filter(Boolean);
  return ['SCOUTING REPORT', [t.pass ? 'Pass-heavy offense' : 'Run-first offense', alt[0] || 'Mixes up coverages', star]];
}
function mtGameTag() {   // the stamp over the VS: a rival (career.rivals) or a same-division opponent
  if (!season || MATCH.playoff || !NFL[MATCH.you] || !NFL[MATCH.opp]) return null;
  if (rivalGame()) return 'RIVALS';
  return NFL[MATCH.you].conf === NFL[MATCH.opp].conf ? 'DIVISION GAME' : null;
}
function mtStakes() {   // [text, 1 = good news]
  if (MATCH.playoff && po) return po.round >= PO_ROUNDS.length - 1 ? ['PAPER BOWL', 0] : ['WIN OR GO HOME', 0];
  if (!season) return null;
  const me = MATCH.you, opp = MATCH.opp;
  if (season.sched.some(wk => wk.some(g => g.hs != null && ((g.h === me && g.a === opp && g.hs < g.as) || (g.a === me && g.h === opp && g.as < g.hs))))) return ['REVENGE GAME', 0];
  let st = ''; try { st = playoffStatus(me); } catch (e) {}   // (rival / division games get their own stamp over the VS: mtGameTag)
  if (st === 'CLINCHED') return ['PLAYOFFS CLINCHED', 1];
  if (st === 'IN THE HUNT' && season.week >= SEASON_WEEKS - 3) return ['MUST WIN', 0];
  if (st === 'ELIMINATED') return ['SPOILER ALERT', 0];
  return null;
}
const MT_NOTE = { w: 200, h: 176, font: 16, head: 17, lh: 21, top: 40 }, MT_SC = [0, 0], MT_NOTE_AT = [null, null];   // sticky note size / font (px), scroll per side, where each note sits (hit area)
function mtSticky(x, y, side, p, head, lines) {
  const N = MT_NOTE, hw = N.w / 2, hh = N.h / 2;
  ctx.save(); ctx.translate(x + hw, y + hh); ctx.rotate(side ? 0.05 : -0.05); ctx.globalAlpha = Math.min(1, p * 1.5);
  ctx.translate((1 - p) * (side ? 240 : -240), 0);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-hw + 4, -hh + 8, N.w, N.h);
  ctx.fillStyle = '#fff4a8'; ctx.fillRect(-hw, -hh, N.w, N.h);
  ctx.fillStyle = 'rgba(232,220,176,0.9)'; ctx.save(); ctx.translate(0, -hh); ctx.rotate(0.04); ctx.fillRect(-30, -9, 60, 18); ctx.restore();
  ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = `bold ${N.head}px ${HAND_FONT}`; ctx.fillText(head, -hw + 12, -hh + 10, N.w - 24);
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.5; mtPen(-hw + 12, -hh + 34, 70, -hh + 34, 300 + side);
  ctx.font = `${N.font}px ${HAND_FONT}`;
  const rows = []; for (const l of lines) for (const [i, w] of mtWrap(l, N.w - 30).entries()) rows.push((i ? '   ' : '- ') + w);
  const view = N.h - N.top - 8, total = rows.length * N.lh, max = Math.max(0, total - view);
  MT_SC[side] = wheelShow(side ? 'mt1' : 'mt0', Math.max(0, Math.min(max, MT_SC[side] || 0)), max);
  MT_NOTE_AT[side] = { x, y, w: N.w, h: N.h, max };
  ctx.save(); ctx.beginPath(); ctx.rect(-hw, -hh + N.top, N.w, view + 4); ctx.clip();
  rows.forEach((r, i) => ctx.fillText(r, -hw + 12, -hh + N.top + 2 + i * N.lh - MT_SC[side], N.w - 22));
  ctx.restore();
  if (max > 0) {   // a scroll bar on the right edge
    const bh = Math.max(18, view * view / total), by = -hh + N.top + (view - bh) * (MT_SC[side] / max);
    ctx.fillStyle = 'rgba(60,50,20,0.35)'; ctx.fillRect(hw - 7, by, 4, bh);
  }
  ctx.restore();
}
const mtNoteHit = pt => [0, 1].find(sd => { const n = MT_NOTE_AT[sd]; return n && results && (results.screen === 'matchup' || results.screen === 'exhibition') && pt.x >= n.x && pt.x <= n.x + n.w && pt.y >= n.y && pt.y <= n.y + n.h; });
let mtDrag = null;
canvas.addEventListener('pointerdown', e => { const pt = pointerPos(e), sd = mtNoteHit(pt); mtDrag = sd != null ? { id: e.pointerId, sd, y: pt.y } : null; }, true);
canvas.addEventListener('pointermove', e => { if (!mtDrag || mtDrag.id !== e.pointerId) return; const pt = pointerPos(e); MT_SC[mtDrag.sd] = Math.max(0, Math.min(MT_NOTE_AT[mtDrag.sd] ? MT_NOTE_AT[mtDrag.sd].max : 0, MT_SC[mtDrag.sd] - (pt.y - mtDrag.y))); mtDrag.y = pt.y; }, true);
['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, e => { if (mtDrag && mtDrag.id === e.pointerId) mtDrag = null; }, true));
function mtMascot(side, role, now) {   // a couple of fans peeking in from the edge, one waving a pennant
  const key = MATCH[role], c = NFL[key].home, dir = side ? -1 : 1, ex = side ? W : 0, y = 440, wv = Math.sin(now / 260 + side) * 0.35;
  ctx.save(); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = RES.line;
  [[26, 24, 0], [74, 14, 1]].forEach(([dx, r, k]) => {
    const hx = ex + dir * dx, hy = y + k * 10;
    ctx.fillStyle = '#f2cfa4'; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c[k ? 1 : 0]; ctx.beginPath(); ctx.arc(hx, hy - 2, r, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = RES.line; ctx.beginPath(); ctx.arc(hx - 7, hy + 3, 2, 0, 7); ctx.arc(hx + 7, hy + 3, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy + 8, 6, 0.1, Math.PI - 0.1); ctx.stroke();
  });
  const bx = ex + dir * 52, by = y + 24;   // the pennant on a stick, waving
  ctx.save(); ctx.translate(bx, by); ctx.rotate(wv * dir);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -92); ctx.stroke();
  ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(dir * 46, -76); ctx.lineTo(0, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore(); ctx.restore();
}
function mtDrawHelmet(side, role, mark, now, el) {
  const e = Math.min(1, el / MT.slide), ease = e * e, baseX = side ? 980 : 300;
  const r = 92 * (mark > 0 ? MT.big : mark < 0 ? MT.small : 1), x = baseX + (side ? 1 : -1) * (1 - ease) * 700, y = 298 + Math.sin(now / 700 + side * 2) * MT.bob * ease;
  ctx.save(); ctx.translate(x, y); ctx.rotate((side ? -1 : 1) * MT.tilt * ease + (1 - ease) * (side ? 0.5 : -0.5));
  drawBigHelmet(0, 0, r, role === 'you' ? TEAMS.off : TEAMS.def, !!side, MATCH[role]);
  if (mark < 0) {   // scrappy: tape across the dome
    ctx.strokeStyle = RES.line; ctx.lineWidth = 2;
    for (const a of [-0.55, 0.55]) { ctx.save(); ctx.translate(-r * 0.15 * (side ? -1 : 1), -r * 0.5); ctx.rotate(a); ctx.fillStyle = '#e8dcb0'; ctx.fillRect(-r * 0.45, -r * 0.09, r * 0.9, r * 0.18); ctx.strokeRect(-r * 0.45, -r * 0.09, r * 0.9, r * 0.18); ctx.restore(); }
  }
  if (mark > 0) {   // a doodled crown
    ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = RES.line; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-26, -r - 4); ctx.lineTo(-30, -r - 34); ctx.lineTo(-14, -r - 20); ctx.lineTo(0, -r - 40); ctx.lineTo(14, -r - 20); ctx.lineTo(30, -r - 34); ctx.lineTo(26, -r - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const ph = (now / 1000 + side * 1.3) % 4;   // a glint every few seconds
  if (ph < 0.5 && e >= 1) {
    const s = Math.sin(Math.PI * ph / 0.5) * r * 0.2, gx = -r * 0.3 * (side ? -1 : 1), gy = -r * 0.55;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(gx, gy - s); ctx.lineTo(gx + s * 0.25, gy - s * 0.25); ctx.lineTo(gx + s, gy); ctx.lineTo(gx + s * 0.25, gy + s * 0.25); ctx.lineTo(gx, gy + s); ctx.lineTo(gx - s * 0.25, gy + s * 0.25); ctx.lineTo(gx - s, gy); ctx.lineTo(gx - s * 0.25, gy - s * 0.25); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawMatchupF() {
  const now = performance.now();
  if (now - mtLast > MT.restart) mtT0 = now;   // (the screen just came up: play the entrance)
  mtLast = now;
  const el = (now - mtT0) / 1000, land = el - MT.slide;   // land > 0 once the helmets have met
  if (land >= 0 && mtSfxT0 !== mtT0) { mtSfxT0 = mtT0; matchBumpSfx(); }   // (the landing's thud: once per intro, again only when MT.restart replays it)
  const T = season ? seasonTable() : null;
  paperBg();
  if (!tossWinner) tossWinner = Math.random() < 0.5 ? 'you' : 'opp';
  const roles = sideRoles();
  const strength = {};   // [offense, defense] stars, as shown
  strength.you = [LEAGUE.offense, LEAGUE.defense]; strength.opp = [LEAGUE.nextOffense, LEAGUE.nextDefense];
  const sc = r => strength[r][0] + strength[r][1] + (MATCH.home === r ? MT.homeEdge : 0), d = sc('you') - sc('opp');
  const favRole = Math.abs(d) < MT.even ? null : d > 0 ? 'you' : 'opp';
  ctx.save();
  if (land > 0 && land < MT.shake) ctx.translate((Math.random() - 0.5) * MT.shakePx * (1 - land / MT.shake), (Math.random() - 0.5) * MT.shakePx * (1 - land / MT.shake));
  mtDiagram();
  // title
  ctx.fillStyle = RES.line; ctx.font = 'bold 50px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const title = MATCH.playoff && po ? PO_ROUNDS[po.round] : `WEEK ${season ? season.week : 1}`, tw = ctx.measureText(title).width / 2;
  uiTitle(title, W / 2, 46, 50);
  if (rivalGame()) { ctx.fillStyle = '#e01b1b'; ctx.font = 'bold 20px monospace'; ctx.fillText('RIVAL GAME: WIN = 2X CREDITS, LOSS = 0', W / 2, 84); }
  roles.forEach((role, side) => { const [m, s] = NFL[MATCH[role]].home; [m, '#fff', s].forEach((c, i) => drawStar(W / 2 + (side ? tw + 40 + i * 36 : -tw - 112 + i * 36), 44, 15, c)); });
  // helmets, VS, labels
  roles.forEach((role, side) => mtDrawHelmet(side, role, favRole == null ? 0 : role === favRole ? 1 : -1, now, el));
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 34px monospace';
  ctx.fillText('HOME', 300, 134); ctx.fillText('AWAY', 980, 134);
  if (land > 0.1) {   // the odds: the favorite and each team's chance to win (from the star gap + home edge)
    const pYou = Math.max(0.05, Math.min(0.95, 1 / (1 + Math.exp(-MT.oddsK * d)))), pc = Math.round(pYou * 100);
    const txt = favRole == null ? `EVEN MATCHUP  ${pc}% - ${100 - pc}%` : `FAVORITE: ${shortName(MATCH[favRole])}  ${favRole === 'you' ? pc : 100 - pc}% TO WIN`;
    ctx.font = 'bold 20px monospace'; ctx.fillStyle = RES.dim; ctx.fillText(txt, W / 2, 176, 560);
  }
  if (land > 0) {   // dust where they met, then the VS bolt pops
    const f = Math.min(1, land / 0.5);
    ctx.save(); ctx.translate(W / 2, 300); ctx.globalAlpha = 1 - f; ctx.strokeStyle = RES.line; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + 0.2, r0 = 50 + f * 40, r1 = r0 + 26 * (1 - f); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
    ctx.restore();
    const q = Math.min(1, land / 0.3), vs = q < 1 ? q * (1 + 0.35 * Math.sin(q * Math.PI) * (1 - q * 0.3)) : 1;
    ctx.save(); ctx.translate(W / 2, 300); ctx.scale(vs, vs); ctx.rotate(-0.08);
    ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = RES.line; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(14, -92); ctx.lineTo(-36, 6); ctx.lineTo(-4, 6); ctx.lineTo(-18, 92); ctx.lineTo(42, -16); ctx.lineTo(6, -16); ctx.lineTo(30, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 78px monospace'; ctx.lineWidth = 8; ctx.strokeStyle = RES.bg; ctx.strokeText('VS', 0, -2); ctx.fillStyle = RES.line; ctx.fillText('VS', 0, -2);
    ctx.lineWidth = 4; ctx.strokeStyle = RES.line; mtPen(-52, 46, 52, 40, 400); mtPen(-40, 56, 44, 52, 410);
    ctx.restore();
  }
  // stakes stamp
  const stk = mtStakes();
  if (stk && land > 0.35) {
    const q = Math.min(1, (land - 0.35) / 0.25), col = stk[1] ? '#2a6f3a' : '#b3261e';
    ctx.save(); ctx.translate(W / 2, 206); ctx.rotate(-0.1); ctx.scale(1 + (1 - q) * 0.8, 1 + (1 - q) * 0.8); ctx.globalAlpha = 0.9 * q;
    ctx.font = 'bold 28px monospace'; const sw = ctx.measureText(stk[0]).width / 2 + 16;
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(-sw, -24, sw * 2, 48); ctx.lineWidth = 1.5; ctx.strokeRect(-sw + 5, -19, sw * 2 - 10, 38);
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(stk[0], 0, 1);
    ctx.restore();
  }
  // RIVALS / DIVISION GAME: the same rubber stamp, slammed down over the VS a beat later
  const tag = mtGameTag();
  if (tag && land > 0.6) {
    const q = Math.min(1, (land - 0.6) / 0.25), col = '#b3261e';
    ctx.save(); ctx.translate(W / 2, 312); ctx.rotate(0.12); ctx.scale(1 + (1 - q) * 0.8, 1 + (1 - q) * 0.8); ctx.globalAlpha = 0.9 * q;
    ctx.font = 'bold 28px monospace'; const sw = ctx.measureText(tag).width / 2 + 16;
    ctx.fillStyle = 'rgba(255,253,244,0.85)'; ctx.fillRect(-sw, -24, sw * 2, 48);
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(-sw, -24, sw * 2, 48); ctx.lineWidth = 1.5; ctx.strokeRect(-sw + 5, -19, sw * 2 - 10, 38);
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, 0, 1);
    ctx.restore();
  }
  // names, records, stars
  roles.map((role, side) => [role, side, NFL[MATCH[role]].city, T ? recStr(T[MATCH[role]]) : '0-0']).forEach(([role, side, name, rec]) => {
    const x = side ? 980 : 300, kc = NFL[MATCH[role]].home;
    ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; uiTitle(name, x, 470, 50, undefined, { w: 400 });
    ctx.font = 'bold 22px monospace'; ctx.fillText(rec, x, 512);
    [['OFFENSE', strength[role][0], kc[0]], ['DEFENSE', strength[role][1], kc[1]]].forEach(([lab, n, col], i) => {
      const y = 550 + i * 38;
      ctx.fillStyle = RES.line; ctx.font = 'bold 24px monospace'; ctx.textAlign = side ? 'right' : 'left'; ctx.fillText(lab, side ? x + 30 : x - 40, y);
      matchStars(side, x, y, n, col, kc[i ? 0 : 1]);
    });
    if (land > 0.2) { const [head, lines] = mtScout(role, strength[role][0], strength[role][1]); mtSticky(side ? W - 216 : 16, 190, side, Math.min(1, (land - 0.2) / 0.3), head, lines); }
    mtMascot(side, role, now);
  });
  ctx.restore();
  // weather in the scene
  if (SETTINGS.weather !== false) { const f = wxForecast(); if (f.roof !== 'dome') mtWeather(f.code, now); }
  // buttons
  if (simLocked()) simMenu = false; else menuBtn(SIM_GAME_BTN, simMenu ? 'SIM ▴' : 'SIM ▾', simMenu ? SEL : RES.bright, 22);
  menuBtn(EXHIB_BTN, '◂ SCRIMMAGE', RES.bright, 22);
  if (simMenu) { { const on = !ftSimLock(); menuBtn(SIM_ALL_BTN, 'SIM GAME', RES.bright, 20, undefined, on); menuBtn(SIM_O_BTN, 'SIM OFFENSE', RES.bright, 20, undefined, on); menuBtn(SIM_D_BTN, 'SIM DEFENSE', RES.bright, 20, undefined, on); } }   // (SIM greyed in the field tutorial's first game)
  // the taped GAME NOTES strip: forecast | uniforms | ball
  const S0 = MT_STRIP;
  ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(S0.x + 3, S0.y + 4, S0.w, S0.h);
  ctx.fillStyle = RES.bright; ctx.fillRect(S0.x, S0.y, S0.w, S0.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(S0.x, S0.y, S0.w, S0.h);
  ctx.save(); ctx.fillStyle = 'rgba(232,220,176,0.92)';
  for (const [tx, ty, a] of [[S0.x + 6, S0.y + 2, -0.7], [S0.x + S0.w - 6, S0.y + 2, 0.7], [S0.x + 6, S0.y + S0.h - 2, 0.7], [S0.x + S0.w - 6, S0.y + S0.h - 2, -0.7]]) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); ctx.fillRect(-22, -8, 44, 16); ctx.restore(); }
  ctx.restore();
  ctx.fillStyle = RES.dim; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 14px monospace';
  ctx.fillText('FORECAST', 236, 630); ctx.fillText('UNIFORMS', 470, 630); ctx.fillText('BALL ' + (MATCH.ball + 1), 696, 630);
  ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
  for (const dx of [346, 604]) { ctx.beginPath(); ctx.moveTo(dx, S0.y + 12); ctx.lineTo(dx, S0.y + S0.h - 12); ctx.stroke(); }
  ctx.setLineDash([]);
  if (SETTINGS.weather === false) { ctx.fillStyle = RES.dim; ctx.font = 'bold 16px monospace'; ctx.fillText('WEATHER OFF', 236, 668); }
  else {
    const f = wxForecast(), dome = f.roof === 'dome', sub = !dome && f.roof === 'retract' && (f.code >= 4 || f.code === 3) ? 'ROOF MAY CLOSE' : null;
    ctx.fillStyle = RES.line; wxIcon(f.code, 168, 664, 12, dome, RES.line);
    ctx.font = 'bold 19px monospace'; ctx.textAlign = 'center'; ctx.fillText(dome ? 'INDOORS' : WX_LABELS[f.code], 246, sub ? 662 : 668);
    if (sub) { ctx.font = 'bold 12px monospace'; ctx.fillText(sub, 246, 680); }
  }
  roles.map((role, side) => [F_UNI[side], MATCH[role], MATCH[role + 'Kit']]).forEach(([b, team, kit]) => {
    menuBtn(b, kit === 'alt' ? 'ALT' : kit.toUpperCase(), RES.bright, 20);
    const [m, s] = kitColors(team, kit);
    for (let i = 0; i < 4; i++) { const dx = b.x + 10 + i * 24; ctx.fillStyle = '#0b1a3a'; ctx.fillRect(dx - 1, b.y + b.h + 3, 18, 8); ctx.fillStyle = i % 2 ? s : m; ctx.fillRect(dx, b.y + b.h + 4, 16, 6); }
  });
  menuBtn(F_BALL, '', RES.bright, 22, b => { ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate(-0.12); drawFootball(30, 15, 1, -4); ctx.restore(); });
  menuBtn(BACK_BTN, '', RES.bright, 22, back => {
    ctx.fillStyle = RES.line; ctx.beginPath();
    ctx.moveTo(back.x + 20, back.y + 40); ctx.lineTo(back.x + 42, back.y + 20); ctx.lineTo(back.x + 42, back.y + 32);
    ctx.lineTo(back.x + 64, back.y + 32); ctx.lineTo(back.x + 64, back.y + 48); ctx.lineTo(back.x + 42, back.y + 48);
    ctx.lineTo(back.x + 42, back.y + 60); ctx.closePath(); ctx.fill();
  });
  menuBtn(MENU_NEXT, parkedFor() ? 'RESUME ▸' : 'PLAY ▸', IN_GAME_PAPER.go);
  if (season && unlOn('goalsW') && goalsEnsure()) { menuBtn(GOALS_BTN, 'GOALS', RES.bright, 24); unlFlash(GOALS_BTN, 'goalsW'); }   // (weekly goals open after game 2)
}
// a team's stars on the matchup screen: always on the outside of the OFFENSE / DEFENSE label (left team's run left, right team's run right).
// A partial star is the outermost one, filled on the label's side over an empty outline, so it reads like a half star either way round
function matchStars(side, x, y, n, col, other) {
  const dir = side ? 1 : -1, cnt = Math.ceil(n - 0.01);
  for (let s = 0; s < cnt; s++) {
    const sx = x + (side ? 50 : -60) + dir * s * 22, f = Math.min(1, n - s), fill = s >= 5 ? '#e0101a' : col, rim = s >= 5 ? '#ffd23a' : other;
    if (f < 1) drawStar(sx, y, 10, 'rgba(0,0,0,0.18)', rim);
    ctx.save();
    if (f < 1) { ctx.beginPath(); ctx.rect(side ? sx - 13 : sx + 13 - 26 * f, y - 13, 26 * f, 26); ctx.clip(); }
    drawStar(sx, y, 10, fill, rim);
    ctx.restore();
  }
}
const EX_SET_BTN = { x: 20, y: 14, w: 76, h: 72 };   // (the settings gear: top left of the scrimmage screen)
const UNI_BTNS = F_UNI, BALL_BTN = F_BALL;   // (the scrimmage screen's bottom strip uses the franchise matchup's buttons)
const BACK_X = 30, BACK_BTN = { x: BACK_X, y: 625, w: 84, h: 80 };   // (a page with a centred row moves it into the row for that paint)
const EXHIB_BTN = { x: 20, y: 18, w: 240, h: 62 };
const NAME_BTNS = [{ x: 90, y: 430, w: 420, h: 64 }, { x: 770, y: 430, w: 420, h: 64 }];   // the team names (exhibition): home (left) / road (right)
const CTRL_BTNS = [{ x: 205, y: 84, w: 190, h: 44 }, { x: 885, y: 84, w: 190, h: 44 }];   // PLAYER / CPU for each side (above its helmet)
// two opposing arrows: the swap sign beside a team-name button
function drawSwapIcon(cx, cy) {
  ctx.strokeStyle = RES.line; ctx.fillStyle = RES.line; ctx.lineWidth = 4;
  for (const [dy, dir] of [[-8, 1], [8, -1]]) {
    const tip = cx + dir * 16;
    ctx.beginPath(); ctx.moveTo(cx - dir * 16, cy + dy); ctx.lineTo(tip - dir * 6, cy + dy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip, cy + dy); ctx.lineTo(tip - dir * 9, cy + dy - 6); ctx.lineTo(tip - dir * 9, cy + dy + 6); ctx.closePath(); ctx.fill();
  }
}

// --- player decline screens (tunables DL_LOOK; engine in 09-season `// --- player decline` / `// --- longer careers`) ---------------
// The card pencil (career left, prime, mileage, points lost, rust), PHYSICALS (offseason clipboard), the retirement letter (tear-off tabs),
// the farewell tour note, the unretirement phone, the mentor tags. Popups are offPop customs (uiModal behind them), clocks read uiNow().
const DL_LOOK = { body: '#f2c230', stripe: '#d9a514', wood: '#e8c79a', lead: '#3a3a3a', eraser: '#e88a9a', band: '#b9bfc4', cap: '#cfd6dc', smudge: 'rgba(232,120,150,0.4)',
  red: '#c0392b', green: '#2e8b3e', board: '#a87a4a', paper: '#fffdf5',
  startAge: 21, endOdds: 36, biteMi: 50, biteMax: 8, erase: 0.15, grow: 0.7, letterIn: 0.6, file: 0.6, tear: 0.5, ringS: 3, physRows: 8 };
const DL_CARD = { more: false, rect: null, worn: false, grow: null };
const dlEndAge = p => p.age + Math.max(0, DL_LOOK.endOdds - retireAge(p));   // (the age his retire odds turn high: the pencil's point)
const dlEase = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
// a yellow school pencil from x to x + L, h tall: o = { cone (share of the length that is the sharpened wood), bites, erase (1 full .. 0.2), rust, lon (extender caps), seed }
function dlPencil(x, y, L, h, o) {
  const D = DL_LOOK, eW = Math.max(h * 0.3, h * 1.1 * (o.erase == null ? 1 : o.erase)), fW = h * 0.75, lead = h * 0.45, tx = x + L, bx = x + eW + fW;
  const cx0 = Math.max(bx + 2, tx - Math.max(h * 1.3, (L - eW - fW) * (o.cone || 0)));
  ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = RES.line; ctx.lineJoin = 'round';
  if (o.rust) { ctx.fillStyle = D.smudge; ctx.beginPath(); ctx.ellipse(x - h * 0.5, y + h * 0.6, h * 0.9, h * 0.5, -0.3, 0, Math.PI * 2); ctx.fill(); }
  for (let i = (o.lon || 0) - 1; i >= 0; i--) { const cw = h * 0.6 * (i + 1) + eW * 0.7; ctx.fillStyle = D.cap; ctx.fillRect(x - h * 0.6 * (i + 1), y - 2, cw, h + 4); ctx.strokeRect(x - h * 0.6 * (i + 1), y - 2, cw, h + 4); }
  ctx.fillStyle = D.eraser; ctx.beginPath(); ctx.moveTo(x + h * 0.25, y); ctx.lineTo(x + eW, y); ctx.lineTo(x + eW, y + h); ctx.lineTo(x + h * 0.25, y + h); ctx.quadraticCurveTo(x, y + h / 2, x + h * 0.25, y); ctx.fill(); ctx.stroke();
  ctx.fillStyle = D.band; ctx.fillRect(x + eW, y - 1, fW, h + 2); ctx.strokeRect(x + eW, y - 1, fW, h + 2);
  ctx.beginPath(); for (let i = 1; i < 3; i++) { ctx.moveTo(x + eW + fW * i / 3, y - 1); ctx.lineTo(x + eW + fW * i / 3, y + h + 1); } ctx.stroke();
  ctx.fillStyle = D.body; ctx.fillRect(bx, y, cx0 - bx, h); ctx.fillStyle = D.stripe; ctx.fillRect(bx, y + h * 0.36, cx0 - bx, h * 0.28); ctx.strokeRect(bx, y, cx0 - bx, h);
  ctx.fillStyle = D.wood; ctx.beginPath(); ctx.moveTo(cx0, y); ctx.lineTo(tx - lead, y + h * 0.33); ctx.lineTo(tx - lead, y + h * 0.67); ctx.lineTo(cx0, y + h); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = D.body; ctx.beginPath(); ctx.moveTo(cx0, y); for (let i = 0; i < 3; i++) ctx.quadraticCurveTo(cx0 + h * 0.35, y + h * (i + 0.5) / 3, cx0, y + h * (i + 1) / 3); ctx.closePath(); ctx.fill(); ctx.stroke();   // (where the paint ends)
  ctx.fillStyle = D.lead; ctx.beginPath(); ctx.moveTo(tx - lead, y + h * 0.33); ctx.lineTo(tx, y + h / 2); ctx.lineTo(tx - lead, y + h * 0.67); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1.2;
  for (let i = 0; i < (o.bites || 0); i++) {   // tooth marks (mileage): spread along the paint, from his name so they never move
    const k = ((o.seed || 0.37) * 7.3 + i * 0.618) % 1, mx = bx + 5 + (cx0 - bx - 10) * k;
    ctx.beginPath(); ctx.arc(mx, y, h * 0.17, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(mx + 3, y + h, h * 0.14, Math.PI, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function dlApple(x, y, r) {   // a teacher's apple on a desk line (the kid with a mentor)
  ctx.save(); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x - r * 1.8, y + r * 1.05); ctx.lineTo(x + r * 1.8, y + r * 1.05); ctx.stroke();
  ctx.fillStyle = DL_LOOK.red; ctx.beginPath(); ctx.arc(x - r * 0.35, y, r * 0.75, 0, Math.PI * 2); ctx.arc(x + r * 0.35, y, r * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b4a1e'; ctx.beginPath(); ctx.moveTo(x, y - r * 0.6); ctx.lineTo(x + r * 0.2, y - r * 1.2); ctx.stroke();
  ctx.fillStyle = DL_LOOK.green; ctx.beginPath(); ctx.ellipse(x + r * 0.55, y - r * 1.05, r * 0.45, r * 0.22, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// the player card's career pencil (replaced the age-curve hill): x, w = the slot, y = its top. own = your player (wear shown when decline is on)
function dlCardPencil(p, ax, aw, ay, own) {
  const D = DL_LOOK, on = !!own && declineOn(); let end = dlEndAge(p);
  const G = DL_CARD.grow;
  if (G && G.p === p) { const k = (uiNow() - G.t0) / 1000 / D.grow; if (k < 1) { end -= 1 - dlEase(k); menuMoving = true; } else DL_CARD.grow = null; }   // (LONGEVITY PROGRAM: the pencil grows)
  const lonW = (p.lon || 0) * 18 * 0.6, span = Math.max(1, end - D.startAge), left = Math.max(0, end - p.age), pe = primeEnd(p), h = 18;
  const L = (aw - 8 - lonW) * Math.max(0.12, Math.min(1, left / span)), cone = left > 0 ? Math.max(0, Math.min(1, (end - Math.max(p.age, pe)) / left)) : 1;
  const lost = (p.dl || 0) + (p.da || 0), bites = on ? Math.min(D.biteMax, Math.floor(miOf(p) / D.biteMi)) : 0, rust = on ? rustOf(p) : 0;
  dlPencil(ax + 4 + lonW, ay + 3, L, h, { cone, bites, erase: on ? Math.max(0.2, 1 - D.erase * lost) : 1, rust: rust > 0, lon: p.lon || 0, seed: nameHash(p.name) });
  const x = on ? dlExtOf(p) : null;
  if (x && x.kid) dlApple(ax + 4 + lonW + L + 16, ay + 10, 7);
  if (on && p.fw === LEAGUE.year) {   // farewell tour ribbon
    ctx.save(); ctx.fillStyle = '#2d4f7a'; ctx.fillRect(ax + aw - 132, ay - 20, 132, 18); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FAREWELL TOUR', ax + aw - 66, ay - 11); ctx.restore();
  }
  const ro = retireOdds(p), phase = p.age <= 28 && p.potential > p.stars ? 'STILL GROWING' : p.age <= pe ? 'IN HIS PRIME' : ro < 0.35 ? 'WEARING DOWN' : 'LAST LEGS';
  let l1 = `AGE ${p.age}: ${phase}`, l2 = ro > 0 ? (ro < 0.15 ? 'RETIREMENT POSSIBLE' : ro < 0.35 ? 'RETIREMENT LIKELY' : ro < 0.6 ? 'RETIREMENT VERY LIKELY' : 'ABOUT TO RETIRE') : '';
  if (on && DL_CARD.more) { l1 = `MILEAGE ${Math.round(miOf(p))}  PRIME UNTIL ${pe}`; l2 = `LOST ${p.dl || 0} CEILING  ${p.da || 0} POINTS${rust ? `  RUST -${rust}` : ''}`; }
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  uiText(l1, ax, ay + 40, on ? aw - 62 : aw, 24, 14, 1, undefined, on ? aw - 52 : aw); if (l2) uiText(l2, ax, ay + (TOUCH ? 63 : 58), aw, 24, 14, 1, undefined, aw);
  if (on) { ctx.fillStyle = RES.dim; ctx.textAlign = 'right'; uiText(DL_CARD.more ? 'LESS' : 'MORE', ax + aw, ay + 40, 56, 24, 12, 1); }
  DL_CARD.rect = on ? { x: ax, y: ay - 2, w: aw, h: 50 } : null;
  DL_CARD.worn = on && (lost > 0 || rust > 0 || bites > 0);
}
const dlPencilClick = pt => !!(DL_CARD.rect && inBtn(pt, DL_CARD.rect) && (DL_CARD.more = !DL_CARD.more, true));
// questionnaire demo: 0 = off (the pencil only gets shorter), 2 = on (two teams' pencils wear down)
function dlPencilDemo(x, y, w, h, t, mode) {
  ctx.save(); ctx.fillStyle = '#e9dcc0'; ctx.fillRect(x, y, w, h);
  const u = (t % 4) / 4, rows = mode === 2 ? [0.38, 0.68] : [0.52];
  rows.forEach((ry, i) => {
    const uu = (u + i * 0.3) % 1, L = w * 0.82 * (1 - 0.5 * uu);
    dlPencil(x + w * 0.1, y + h * ry - 9, L, 18, { cone: 0.2 + 0.6 * uu, bites: mode ? Math.floor(uu * 6) : 0, erase: mode ? 1 - 0.8 * uu : 1, seed: 0.21 + i * 0.4 });
  });
  ctx.restore();
}
// MENTOR sticker on the vet's roster card, an apple on the kid's (roster cards: rosterCard)
function dlRosterTag(p, bb, team) {
  if (!bb || !declineOn()) return;
  const x = dlExtOf(p); if (!x) return;
  if (x.mentor) {
    const w = 70, h = 30; ctx.save(); ctx.translate(bb.x + 6 + w / 2, bb.y - 6 + h / 2); ctx.rotate(-0.08);
    ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = DL_LOOK.red; ctx.fillRect(-w / 2, -h / 2, w, 11);
    ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = 'bold 8px monospace'; ctx.fillText('HELLO', 0, -h / 2 + 6);
    ctx.fillStyle = DL_LOOK.red; ctx.font = 'bold 13px monospace'; ctx.fillText('MENTOR', 0, 6); ctx.restore();
  }
  if (x.kid) dlApple(bb.x + bb.w - 16, bb.y + 14, 7);
}
// a popup's dim + modal; returns nothing
const dlDim = () => { ctx.fillStyle = 'rgba(20,14,6,0.5)'; ctx.fillRect(0, 0, W, H); uiModal(); };
const dlCustom = (draw, click) => ({ draw, click, wheel() {}, arrows() {} });
function dlCardView(S) {   // a clicked row's player page (only BACK works), like the retirement cards
  popBtnDraw = true; cardStatsOnly = true;
  try { paperBg(); drawPlayerCard(S.view.team, S.view.p, null); } catch (e) { S.view = null; }
  cardStatsOnly = false; popBtnDraw = false;
}
// --- PHYSICALS (offseason: who lost a step, who held up, who is rusty) ---
function dlPhysShow() {
  const P = OFF && OFF.phys; if (!P || !season) return;
  const me = season.team, R = ROSTER[me] || [], mine = P.mine.filter(r => R.includes(r.p)), lg = declineOn() ? P.lg.filter(r => r.k).slice(0, 24) : [];
  if (!mine.length && !lg.length) return;
  const sc = r => r.dl + r.a.length * 2 + (r.rust ? 0.5 : 0);
  mine.sort((a, b) => sc(b) - sc(a)); lg.sort((a, b) => sc(b) - sc(a));
  const S = { tab: mine.length ? 0 : 1, page: 0, view: null, tabs: [mine, lg], rows: [], b: {} };
  offPopShow({ title: 'PHYSICALS', custom: dlCustom(() => dlPhysDraw(S), pt => dlPhysClick(S, pt)) });
}
function dlPhysLine(lines) {   // the new-season summary: one line (a fully simmed offseason still says it)
  const P = OFF && OFF.phys; if (!P || !season) return;
  const R = ROSTER[season.team] || [], n = P.mine.filter(r => R.includes(r.p) && (r.dl || r.a.length)).length;
  if (n) lines.push(`  PHYSICALS: ${n} vet${n > 1 ? 's' : ''} lost a step.`);
}
const DL_PHYS = { x: 300, y: 28, w: 680, h: 664, rowY: 160, rowH: 56 };
function dlPhysDraw(S) {
  if (S.view) return dlCardView(S);
  const D = DL_LOOK, B = DL_PHYS, list = S.tabs[S.tab], per = D.physRows, pages = Math.max(1, Math.ceil(list.length / per));
  dlDim();
  ctx.save();
  ctx.fillStyle = 'rgba(40,25,5,0.35)'; ctx.fillRect(B.x + 6, B.y + 8, B.w, B.h);
  ctx.fillStyle = D.board; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = '#6b4a24'; ctx.lineWidth = 2; ctx.strokeRect(B.x, B.y, B.w, B.h);
  const px = B.x + 24, py = B.y + 40, pw = B.w - 48, ph = B.h - 60;
  ctx.fillStyle = RES.bright; ctx.fillRect(px, py, pw, ph); ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#9aa3ab'; ctx.fillRect(B.x + B.w / 2 - 70, B.y + 16, 140, 40); ctx.strokeStyle = '#5d656c'; ctx.strokeRect(B.x + B.w / 2 - 70, B.y + 16, 140, 40);   // the clip
  ctx.fillStyle = '#f3e3a0'; ctx.fillRect(px, py, 30, ph); ctx.strokeStyle = RES.line; ctx.lineWidth = 1;   // height-chart ruler
  ctx.beginPath(); for (let yy = py + 6; yy < py + ph; yy += 10) { const big = ((yy - py - 6) / 10) % 5 === 0; ctx.moveTo(px + 30, yy); ctx.lineTo(px + 30 - (big ? 14 : 7), yy); } ctx.stroke();
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 30px monospace'; ctx.fillText('PHYSICALS', px + pw / 2 + 15, py + 34);
  ctx.restore();
  S.b.tabs = [];
  if (S.tabs[1].length) ['YOUR TEAM', 'AROUND THE LEAGUE'].forEach((t, i) => { const b = S.b.tabs[i] = { x: px + 60 + i * 280, y: py + 62, w: 260, h: 36 }; if (S.tabs[i].length) menuBtn(b, t, S.tab === i ? SEL : RES.bright, 16); });
  S.rows = [];
  list.slice(S.page * per, S.page * per + per).forEach((r, i) => {
    const y = B.rowY + 10 + i * B.rowH, team = r.k || season.team, rb = { x: px + 40, y, w: pw - 50, h: B.rowH - 4, r };
    S.rows.push(rb);
    ctx.save(); ctx.strokeStyle = 'rgba(120,140,190,0.35)'; ctx.beginPath(); ctx.moveTo(px + 36, y + B.rowH - 2); ctx.lineTo(px + pw - 8, y + B.rowH - 2); ctx.stroke(); ctx.restore();
    try { drawPortrait(r.p, px + 62, y + 46, 1.45, team); } catch (e) {}
    ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 18px monospace'; ctx.fillText(r.p.name, px + 96, y + 17, 250);
    ctx.fillStyle = RES.dim; ctx.font = 'bold 13px monospace'; ctx.fillText(`${r.k ? r.k + ' ' : ''}${r.p.tag || r.p.group}  AGE ${r.p.age}`, px + 96, y + 37, 250);
    let mx = px + 370;
    for (let j = 0; j < r.dl; j++, mx += 22) dlArrow(mx, y + 26, DL_LOOK.red);   // (a ceiling point)
    for (const a of r.a) { dlArrow(mx, y + 26, DL_LOOK.red); ctx.fillStyle = DL_LOOK.red; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left'; ctx.fillText(a.toUpperCase(), mx + 10, y + 27); mx += 52; }
    if (r.rust) { dlBandAid(mx + 18, y + 26); mx += 52; }
    if (!r.dl && !r.a.length && !r.rust) dlCheck(px + 382, y + 26);
  });
  S.b.prev = pages > 1 && S.page > 0 ? { x: px + 40, y: py + ph - 56, w: 80, h: 44 } : null;
  S.b.next = pages > 1 && S.page < pages - 1 ? { x: px + pw - 260, y: py + ph - 56, w: 80, h: 44 } : null;
  if (S.b.prev) menuBtn(S.b.prev, '<', RES.bright, 22);
  if (S.b.next) menuBtn(S.b.next, '>', RES.bright, 22);
  S.b.done = { x: px + pw - 170, y: py + ph - 56, w: 160, h: 44 }; menuBtn(S.b.done, 'DONE', '#9be09b', 20);
}
function dlArrow(x, y, c) { ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y + 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.lineTo(x, y + 12); ctx.lineTo(x + 6, y + 3); ctx.closePath(); ctx.fill(); ctx.restore(); }
function dlCheck(x, y) { ctx.save(); ctx.strokeStyle = DL_LOOK.green; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x - 2, y + 9); ctx.lineTo(x + 14, y - 11); ctx.stroke(); ctx.restore(); }
function dlBandAid(x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.fillStyle = '#e8b98a'; ctx.strokeStyle = 'rgba(120,80,40,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f6dcc0'; ctx.fillRect(-7, -6, 14, 12);
  ctx.fillStyle = 'rgba(120,80,40,0.5)'; for (const dx of [-15, -11, 11, 15]) { ctx.beginPath(); ctx.arc(dx, 0, 1.2, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
}
function dlPhysClick(S, pt) {
  if (S.view) { if (inBtn(pt, BACK_BTN)) S.view = null; return; }
  const b = S.b;
  if (b.done && inBtn(pt, b.done)) { offPopClose(); return; }
  if (b.prev && inBtn(pt, b.prev)) { S.page--; return; }
  if (b.next && inBtn(pt, b.next)) { S.page++; return; }
  for (let i = 0; i < (b.tabs || []).length; i++) if (b.tabs[i] && S.tabs[i].length && inBtn(pt, b.tabs[i])) { S.tab = i; S.page = 0; return; }
  const r = S.rows.find(x => inBtn(pt, x));
  if (r) S.view = { p: r.r.p, team: r.r.k || season.team };
}
// --- the retirement letter (one per retiring player of yours: OFF.retireAsk) ---
const dlLettersShow = () => { for (const x of OFF.retireAsk || []) offPopShow({ title: 'A LETTER', custom: dlLetterCtl(x.p) }); };
const DL_LETTER = { x: 360, y: 70, w: 560, h: 430, tabH: 54, env: { x: 400, y: 520, w: 480, h: 170 } };
const DL_TAB = { oneMore: 'ONE MORE YEAR', ring: 'CHASE A RING', record: 'CHASE THE RECORD', mentor: 'MENTOR THE KID', go: 'LET HIM GO' };
function dlLetterCtl(p) {
  const S = { p, t0: 0, opts: null, torn: null, res: null, resT: 0, b: {} };
  return dlCustom(() => dlLetterDraw(S), pt => dlLetterClick(S, pt));
}
function dlLetterDraw(S) {
  const D = DL_LOOK, Lr = DL_LETTER, E = Lr.env, p = S.p, now = uiNow();
  if (!S.t0) { S.t0 = now; S.opts = [...extOptions(p, 'retire').filter(o => DL_TAB[o.id]), { id: 'go' }]; }
  dlDim();
  const kIn = dlEase((now - S.t0) / 1000 / D.letterIn), kOut = S.res === 'go' || S.res === 'no' ? dlEase((now - S.resT) / 1000 / D.file - 0.8) : 0;
  if (kIn < 1 || (S.res && (now - S.resT) / 1000 < D.file + 1)) menuMoving = true;
  const ly = E.y - (E.y - Lr.y) * kIn + (E.y - Lr.y) * kOut, x = Lr.x, w = Lr.w, h = Lr.h;
  ctx.save();
  ctx.fillStyle = '#d9c38f'; ctx.fillRect(E.x, E.y, E.w, E.h); ctx.strokeStyle = 'rgba(90,60,20,0.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(E.x, E.y, E.w, E.h);   // envelope back
  ctx.beginPath(); ctx.rect(0, 0, W, E.y + 40); ctx.clip();   // (the letter slides out of the envelope's mouth)
  ctx.fillStyle = 'rgba(40,25,5,0.25)'; ctx.fillRect(x + 6, ly + 7, w, h);
  ctx.fillStyle = RES.bright; ctx.fillRect(x, ly, w, h); ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(x, ly, w, h);
  ctx.strokeStyle = 'rgba(120,150,210,0.35)'; ctx.beginPath(); for (let yy = ly + 70; yy < ly + h - Lr.tabH - 10; yy += 34) { ctx.moveTo(x + 20, yy); ctx.lineTo(x + w - 20, yy); } ctx.stroke();
  const yrs = Math.max(1, yrsPro(p));
  ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = 'italic bold 22px monospace';
  ['Coach,', `${yrs} seasons. My legs say it is time.`, 'Thank you for every snap.', `- ${p.name}`].forEach((t, i) => ctx.fillText(t, x + 30, ly + 64 + i * 34 + (i === 3 ? 34 : 0), w - 170));
  const fx = x + w - 120, fy = ly + 24;   // yearbook photo, paper-clipped
  ctx.fillStyle = '#fff'; ctx.fillRect(fx, fy, 96, 112); ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.strokeRect(fx, fy, 96, 112);
  try { drawPortrait(p, fx + 48, fy + 96, 2.6, season.team); } catch (e) {}
  ctx.strokeStyle = '#8f99a3'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(fx + 30, fy + 26); ctx.lineTo(fx + 30, fy - 10); ctx.arc(fx + 37, fy - 10, 7, Math.PI, 0); ctx.lineTo(fx + 44, fy + 16); ctx.stroke();
  if (S.res === 'go' || S.res === 'no') {   // he signs the yearbook
    ctx.strokeStyle = '#1d3a8a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx + 8, fy + 92); ctx.bezierCurveTo(fx + 30, fy + 60, fx + 40, fy + 110, fx + 58, fy + 80); ctx.bezierCurveTo(fx + 66, fy + 70, fx + 78, fy + 100, fx + 90, fy + 84); ctx.stroke();
  }
  const ty = ly + h - Lr.tabH, n = S.opts.length, tw = w / n;
  ctx.setLineDash([5, 4]); ctx.strokeStyle = RES.dim; ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); ctx.stroke(); ctx.setLineDash([]);
  S.b.tabs = [];
  S.opts.forEach((o, i) => {
    const tx = x + i * tw, torn = S.torn && S.torn.i === i, kt = torn ? dlEase((now - S.torn.t0) / 1000 / D.tear) : 0, broke = o.id === 'oneMore' && LEAGUE.coins < o.cost;
    ctx.save(); if (torn) { ctx.translate(tx + tw / 2, ty + Lr.tabH / 2 + 260 * kt * kt); ctx.rotate(0.6 * kt); ctx.translate(-(tx + tw / 2), -(ty + Lr.tabH / 2)); ctx.globalAlpha = 1 - kt; }
    ctx.fillStyle = broke ? '#e4e0d6' : RES.bright; ctx.fillRect(tx + 1, ty + 1, tw - 2, Lr.tabH - 2);
    if (i) { ctx.setLineDash([3, 3]); ctx.strokeStyle = RES.dim; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + Lr.tabH); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = broke ? RES.dim : o.id === 'go' ? DL_LOOK.red : RES.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${n > 3 ? 12 : 14}px monospace`;
    ctx.fillText(DL_TAB[o.id], tx + tw / 2, ty + (o.cost ? 18 : 27), tw - 8);
    if (o.cost) { ctx.font = 'bold 12px monospace'; ctx.fillText(`${o.cost} CREDITS`, tx + tw / 2, ty + 38, tw - 8); }
    ctx.restore();
    if (!torn) S.b.tabs[i] = { x: tx, y: ty, w: tw, h: Lr.tabH, o, broke };
  });
  if (S.res && S.res !== 'go') {   // the stamp
    const txt = S.res === 'no' ? 'HE SAID NO' : 'ONE MORE YEAR', k = Math.min(1, (now - S.resT) / 250);
    ctx.save(); ctx.translate(x + w / 2 - 50, ly + h / 2 - 10); ctx.rotate(-0.18); ctx.scale(2 - k, 2 - k); ctx.globalAlpha = k;
    ctx.strokeStyle = DL_LOOK.red; ctx.fillStyle = DL_LOOK.red; ctx.lineWidth = 4; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sw = ctx.measureText(txt).width + 30; ctx.strokeRect(-sw / 2, -28, sw, 56); ctx.fillText(txt, 0, 2); ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = '#e6d3a0'; ctx.beginPath(); ctx.moveTo(E.x, E.y + 40); ctx.lineTo(E.x + E.w / 2, E.y + E.h * 0.7); ctx.lineTo(E.x + E.w, E.y + 40); ctx.lineTo(E.x + E.w, E.y + E.h); ctx.lineTo(E.x, E.y + E.h); ctx.closePath(); ctx.fill();   // envelope front
  ctx.strokeStyle = 'rgba(90,60,20,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  S.b.skip = S.res ? null : { x: 1060, y: 40, w: 170, h: 48 };
  S.b.ok = S.res ? { x: W / 2 - 90, y: 632, w: 180, h: 54 } : null;
  if (S.b.skip) menuBtn(S.b.skip, 'SKIP', RES.bright, 18);
  if (S.b.ok) menuBtn(S.b.ok, 'OK', '#9be09b', 22);
}
function dlLetterClick(S, pt) {
  const b = S.b, p = S.p;
  if (b.ok && inBtn(pt, b.ok)) { offPopClose(); return; }
  if (b.skip && inBtn(pt, b.skip)) { retireLetGo(p); offPopClose(); return; }
  if (S.res || (uiNow() - S.t0) / 1000 < DL_LOOK.letterIn) return;
  const i = (b.tabs || []).findIndex(t => t && inBtn(pt, t)); if (i < 0) return;
  const t = b.tabs[i]; if (t.broke) return;
  let res;
  if (t.o.id === 'go') { retireLetGo(p); res = 'go'; }
  else if (t.o.id === 'oneMore') { const r = extOneMore(p); if (r == null) return; res = r ? 'more' : 'no'; if (!r) retireLetGo(p); }
  else { if (!extChase(p, t.o.id)) return; res = 'more'; }
  S.torn = { i, t0: uiNow() }; S.res = res; S.resT = uiNow();
}
// --- home screen: the farewell tour note (preseason) and the unretirement phone ---
function dlHomeNews() {
  if (!season || !declineOn() || season.offseason) return;
  if (LEAGUE.dlCall && !LEAGUE.dlCall.shown) { LEAGUE.dlCall.shown = 1; offPopShow({ title: 'PHONE', custom: dlPhoneCtl() }); }
  if (!season.played && LEAGUE.fwAsk !== LEAGUE.year) {
    LEAGUE.fwAsk = LEAGUE.year;
    const c = farewellCands().sort((a, b) => b.stars - a.stars)[0];
    if (c) offPopShow({ title: 'FAREWELL TOUR', custom: dlFarewellCtl(c) });
  }
}
function dlFarewellCtl(p) {
  const S = { b: {} }, N = { x: 410, y: 150, w: 460, h: 330 };
  return dlCustom(() => {
    dlDim();
    cardNote(N, -0.03, (w, h) => {
      try { drawPortrait(p, 80, 150, 3, season.team); } catch (e) {}
      ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 22px monospace'; ctx.fillText(p.name, 150, 70, w - 165);
      ctx.font = 'bold 15px monospace'; ctx.fillStyle = '#5a4a20'; ctx.fillText(`${p.tag || p.group}  AGE ${p.age}`, 150, 98, w - 165);
      ctx.font = 'italic bold 18px monospace'; ctx.fillStyle = RES.line; wrapLines('One last season. Then he hangs them up.', 22).forEach((l, i) => ctx.fillText(l, 150, 140 + i * 24, w - 165));
    });
    S.b.yes = { x: N.x + 250, y: N.y + N.h - 80, w: 180, h: 54 }; S.b.no = { x: N.x + 40, y: N.y + N.h - 80, w: 180, h: 54 };
    menuBtn(S.b.no, 'NOT YET', RES.bright, 20); menuBtn(S.b.yes, 'ACCEPT', '#9be09b', 20);
  }, pt => {
    if (inBtn(pt, S.b.yes || {})) {
      if (extFarewell(p)) try { postNote('farewell', { p: p.name, team: pTeam(season.team), yrs: Math.max(1, yrsWith(p)) }, { w: 9, team: season.team }); } catch (e) { console.warn('post', e); }
      offPopClose();
    } else if (inBtn(pt, S.b.no || {})) offPopClose();
  });
}
function dlPhoneCtl() {
  const S = { t0: 0, ans: false, res: null, rang: false, b: {} }, P = { x: W / 2 - 90, y: 210, w: 180, h: 150 };
  return dlCustom(() => {
    const c = LEAGUE.dlCall || S.c, now = uiNow(); if (!S.t0) { S.t0 = now; S.c = c; }
    if (!S.rang) { S.rang = true; try { sndRec('phone', 0.8); } catch (e) {} }
    dlDim();
    if (!S.ans) {
      const t = (now - S.t0) / 1000, ring = t < DL_LOOK.ringS, sh = ring ? Math.sin(t * 40) * 4 * (Math.floor(t * 2) % 2 ? 0 : 1) : 0;
      if (ring) menuMoving = true;
      ctx.save(); ctx.translate(P.x + P.w / 2 + sh, P.y + P.h / 2); ctx.fillStyle = '#3a3a3a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-70, 60); ctx.lineTo(-50, -10); ctx.lineTo(50, -10); ctx.lineTo(70, 60); ctx.closePath(); ctx.fill(); ctx.stroke();   // body
      ctx.beginPath(); ctx.ellipse(0, -30, 82, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // handset
      ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(0, 26, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a3a3a'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4.6 - 0.4; ctx.beginPath(); ctx.arc(Math.cos(a) * 14, 26 + Math.sin(a) * 14, 3.2, 0, Math.PI * 2); ctx.fill(); }
      if (ring) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; for (const s of [-1, 1]) for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(0, -20, 90 + i * 16, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke(); } }
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Pick up the phone', W / 2, P.y + P.h + 50);
      return;
    }
    const N = { x: 410, y: 160, w: 460, h: 320 };
    cardNote(N, 0.02, (w) => {
      try { drawPortrait(c.p, 80, 150, 3, season.team); } catch (e) {}
      ctx.fillStyle = RES.line; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 22px monospace'; ctx.fillText(c.p.name, 150, 70, w - 165);
      ctx.font = 'italic bold 18px monospace';
      wrapLines(S.res === 'cap' ? 'No cap room. He wishes you luck.' : 'I still have it, Coach. Need me?', 22).forEach((l, i) => ctx.fillText(l, 150, 120 + i * 24, w - 165));
    });
    S.b = S.res ? { ok: { x: W / 2 - 90, y: N.y + N.h - 80, w: 180, h: 54 } } : { no: { x: N.x + 40, y: N.y + N.h - 80, w: 180, h: 54 }, yes: { x: N.x + 250, y: N.y + N.h - 80, w: 180, h: 54 } };
    if (S.b.ok) menuBtn(S.b.ok, 'OK', RES.bright, 20); else { menuBtn(S.b.no, 'NO', RES.bright, 20); menuBtn(S.b.yes, 'YES', '#9be09b', 20); }
  }, pt => {
    if (!S.ans) { if (inBtn(pt, { x: P.x - 40, y: P.y - 40, w: P.w + 80, h: P.h + 80 })) S.ans = true; return; }
    if (S.b.ok && inBtn(pt, S.b.ok)) { offPopClose(); return; }
    if (S.b.yes && inBtn(pt, S.b.yes)) { const r = unretAnswer(true); if (r === false) S.res = 'cap'; else offPopClose(); return; }
    if (S.b.no && inBtn(pt, S.b.no)) { unretAnswer(false); offPopClose(); }
  });
}
// the formation view (depth chart): a pencil line from a mentored kid's card to his mentor's; a mentor who isn't on this page = a MENTOR tag
// with his name under the kid's card (view units, inside drawFormView's zoom; looks only, no hit areas)
function dlFormLines(team, L, people, C, over) {   // over false = the lines (drawn before the cards: only the gaps show), true = the bench mentors' tags
  if (!declineOn()) return;
  const at = new Map(); for (const c of L) { const p = people[c.i]; if (p) at.set(p, c); }
  ctx.save(); ctx.strokeStyle = RES.line; ctx.lineCap = 'round';
  try { for (const [p, c] of at) {
    const x = dlExtOf(p); if (!x || !x.kid) continue;
    const v = (ROSTER[team] || []).find(q => q.name === x.kid), vc = v && at.get(v), kx = c.bb.x + C.w / 2, ky = c.bb.y + C.h + 54;
    if (vc) {   // both on the page: a sketched curve card centre to card centre (twice, a hair apart: pencil)
      if (over) continue;
      const ax = c.bb.x + C.w / 2, ay = c.bb.y + C.h / 2, bx = vc.bb.x + C.w / 2, by = vc.bb.y + C.h / 2, d = Math.hypot(bx - ax, by - ay) || 1, mx = (ax + bx) / 2 + (by - ay) / d * 40, my = (ay + by) / 2 - (bx - ax) / d * 40;
      for (const o of [0, 3]) { ctx.globalAlpha = o ? 0.35 : 0.8; ctx.lineWidth = o ? 2.5 : 4; ctx.beginPath(); ctx.moveTo(ax + o, ay); ctx.quadraticCurveTo(mx + o, my, bx - o, by); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else if (over) {   // the mentor is on the bench: his tag hangs off the kid's card
      const w = 150, h = 40, tx = kx - w / 2, ty = ky + 26;
      ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx, ky - 4); ctx.lineTo(kx + 3, ty); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff'; ctx.fillRect(tx, ty, w, h); ctx.fillStyle = DL_LOOK.red; ctx.fillRect(tx, ty, w, 14);
      ctx.strokeStyle = 'rgba(120,100,70,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(tx, ty, w, h); ctx.strokeStyle = RES.line;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = 'bold 11px monospace'; ctx.fillText('MENTOR', kx, ty + 7);
      ctx.fillStyle = DL_LOOK.red; ctx.font = 'bold 17px monospace'; ctx.fillText(String(x.kid).split(' ').slice(-1)[0].toUpperCase(), kx, ty + 27, w - 10);
    }
  } } catch (e) { console.warn('mentor lines', e); } finally { ctx.restore(); }   // (back to the start depth on any path)
}

// --- workshop desk
// WORKSHOP: make your own players, teams and leagues on a craft desk. results.screen = 'workshop', state WSD, tunables WS_DESK.
// Store (this file's): pocketPasser.ws = { v, cards, teams, leagues: [{ id, name, t, c (spine colours) }], active, tour } (lsPacked, read with lsJson),
// each league body under pocketPasser.ws.lg.<id> ({ id, name, v, teams: { slotKey: team } }; written by a sliced chore, read in a chore).
// The engine branch owns the new-career league row, the identity swap and the file format: its functions are only called inside
// functions behind typeof (wsStockLeague, wsWorldLeague, wsFixPlayer, wsFixTeam, wsExport, wsImport). This file provides wsLogoBake.
// Views: desk (stack, copier, binders, shoeboxes, loose cards) / card (the editor + extras drawer + STAR FACTOR stickers) /
// binder (COVER = identity + logo stamp, SLEEVES = offense left, defense right, kicker pocket) / box (corkboard of divisions).
// Looks: every clock is uiNow(), menuMoving only while an fx runs or a field is typed in; the desk art is baked once (ctxBake).
const WS_KEY = 'pocketPasser.ws', WS_LG = 'pocketPasser.ws.lg.';
const WS_DESK = {
  mat: { x: 300, y: 112, w: 680, h: 500 }, stack: { x: 66, y: 316, w: 150, h: 196 }, copier: { x: 36, y: 26, w: 230, h: 168 },
  mini: { w: 100, h: 136, gx: 106, gy: 160, cols: 6, rows: 3, x0: 325, y0: 124 },   // (x0 / gx leave room for the page arrows on the mat's edges)
  binder: { x: 1000, y: 112, w: 46, h: 214, gap: 4, cols: 5, rows: 2, rowGap: 30 }, box: { x: 300, y: 8, w: 124, h: 92, gap: 12, max: 5 },   // (max = boxes the top row shows at once: it scrolls sideways past that)
  cap: { league: 10, card: 150, team: 32 },   // the most shoeboxes / loose cards / custom teams a desk keeps (all on this device: the workshop never syncs)
  card: { x: 430, y: 112, w: 420, h: 440 }, attrMax: 15,   // the pentagon's outer ring = the cap (wsdMax): every base attribute stops at 15, SPEED too; only morale / condition (the game's hit) push a man past it
  ht: [64, 84], wt: [150, 380], age: [20, 40], sal: [0.5, 60], yrs: [1, 6],
  fly: 0.75, land: 0.18, copyT: 2.0, stampT: 1.5, slideT: 0.45, glintT: 0.3, coverT: 0.5, shutHold: 0.12, flipT: 0.45, drawerT: 0.28, stickT: 0.35, eraseT: 0.5, swapT: 0.3,
  sideMax: 24,   // the most men a binder holds a side (the kicker's own pocket aside; = SPOT.max, the game's biggest roster side)
  sleeves: [['QB', 1], ['RB', 1], ['WR', 3], ['TE', 1], ['OL', 5], ['DL', 4], ['LB', 3], ['CB', 2], ['S', 2]],   // a binder's required sleeves (+ the kicker's pocket); the rest of a roster = his bench
  tagOf: { QB: ['QB'], RB: ['RB'], WR: ['WR'], TE: ['TE'], OL: ['LT', 'LG', 'C', 'RG', 'RT'], DL: ['LE', 'DT', 'DT', 'RE'], LB: ['WLB', 'MLB', 'SLB'], CB: ['CB'], S: ['SS', 'FS'], K: ['K'] },
  gcol: { QB: '#c0392b', RB: '#e67e22', WR: '#2e86c1', TE: '#16a085', OL: '#7b241c', DL: '#1b4f72', LB: '#6c3483', CB: '#1e8449', S: '#b7950b', K: '#717d7e' },
  pencils: ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#1e8449', '#16a085', '#2e86c1', '#1b4f72', '#0b1a3a', '#6c3483', '#a93226', '#7b241c', '#5d4037', '#b7950b', '#717d7e', '#000000', '#ffffff', '#c9b27c'],
  shapes: ['shield', 'circle', 'star', 'bolt', 'paw', 'wave', 'diamond', 'hex', 'crown', 'flame'],
  strip: ['cond', 'inj', 'benchNext', 'outGame', 'missed', 'xp', 'upg', 'scout', 'seen', 'flag', 'bd', 'rep', 'scQ', 'warn', 'walk', 'tagged', 'capCut', 'xAsk', 'inc', 'lock', 'potBuys', 'xfBought', 'fresh', 'hof'],   // per-franchise fields a copy leaves behind (wsFixPlayer does it when the engine is here)
};
const WSD_B = {   // desk / editor / binder / box buttons
  cpStock: { x: 36, y: 206, w: 230, h: 46 }, cpMine: { x: 36, y: 258, w: 230, h: 46 }, imp: { x: 130, y: 625, w: 150, h: 80 },
  pgL: { x: 283, y: 317, w: 40, h: 90 }, pgR: { x: 957, y: 317, w: 40, h: 90 }, bpgL: { x: 1000, y: 625, w: 54, h: 80 }, bpgR: { x: 1196, y: 625, w: 54, h: 80 },   // (the mat's page arrows on its left / right edges; the binders' along the bottom row at BACK's height)
 
  extras: { x: 990, y: 560, w: 260, h: 64 }, save: { x: 990, y: 632, w: 260, h: 74 },   // (EXTRAS + SAVE big on the right, the rest along the bottom at BACK's height)
  face: { x: 130, y: 625, w: 132, h: 80 }, exp: { x: 271, y: 625, w: 132, h: 80 }, cimp: { x: 412, y: 625, w: 132, h: 80 },
  copy: { x: 553, y: 625, w: 132, h: 80 }, out: { x: 835, y: 625, w: 132, h: 80 },   // (TAKE OUT up top, RESET beside COPY: WSD_RD.rst)
  abL: { x: 990, y: 496, w: 84, h: 56 }, abR: { x: 1166, y: 496, w: 84, h: 56 },
  tabCov: { x: 58, y: 40, w: 176, h: 46 }, tabSlv: { x: 238, y: 40, w: 176, h: 46 }, tabCo: { x: 418, y: 40, w: 176, h: 46 }, bSave: { x: 700, y: 625, w: 102, h: 80 }, bExp: { x: 810, y: 625, w: 102, h: 80 }, bImp: { x: 920, y: 625, w: 102, h: 80 }, bCopy: { x: 1030, y: 625, w: 102, h: 80 },
  trL: { x: 124, y: 625, w: 40, h: 80 }, trR: { x: 640, y: 625, w: 40, h: 80 },
  open: { x: 130, y: 625, w: 250, h: 80 }, use: { x: 392, y: 625, w: 250, h: 80 }, xImp: { x: 668, y: 625, w: 130, h: 80 }, xExp: { x: 810, y: 625, w: 130, h: 80 }, xSave: { x: 956, y: 625, w: 142, h: 80 },   // (the shoebox's row, all at BACK's height)
  repL: { x: 964, y: 350, w: 40, h: 100 }, repR: { x: 1206, y: 350, w: 40, h: 100 },   // (the replace shelf's page arrows)
};
let WSS = null, WSD = null, WSD_SLOTS = null, WSD_DIVS = null, wsdN = 0;   // WSS = the loaded index; WSD = the open desk (null = closed)
const WSD_F = {}, wsdF = n => WSD_F[n] || (WSD_F[n] = `bold ${n}px monospace`);   // (font strings made once)
const WSD_PT = { x: 0, y: 0, s: 0 }, WSD_R = { x: 0, y: 0, w: 0, h: 0 };   // scratch: belong to the function that fills them, never kept
const wsdId = k => `${k}${Date.now().toString(36)}${(wsdN++).toString(36)}`;
const wsdK = (t0, now, T) => Math.max(0, Math.min(1, (now - t0) / 1000 / T));
const wsdEase = k => 1 - (1 - k) * (1 - k);
const wsdSlots = () => WSD_SLOTS || (WSD_SLOTS = Object.keys(NFL).filter(k => NFL[k] && NFL[k].conf).slice(0, 32));
function wsdDivs() {
  if (WSD_DIVS) return WSD_DIVS;
  const d = {}, order = []; for (const k of wsdSlots()) { const c = NFL[k].conf; if (!d[c]) { d[c] = []; order.push(c); } d[c].push(k); }
  return (WSD_DIVS = order.map(c => ({ name: c, keys: d[c] })));
}
const WSD_SND = { eraser: { ms: 450, fade: 120 }, swoosh: { ms: 300, fade: 120 }, tear: { ms: 380, fade: 120 } };   // a stretch of each long recording (eraser 6.5 s, swoosh 5 s, tear 0.9 s); short cues play whole
const wsdQuiet = () => !!(WSD && WSD.btIn && WSD.btIn.fr && results && results.screen === 'workshop');   // editing a franchise team: the workshop plays no sound effects
function wsdSnd(k, v, o) { if (wsdQuiet()) return; try { if (typeof sndRec === 'function') sndRec(k, v == null ? 0.6 : v, o || WSD_SND[k]); } catch (e) {} }   // (o = sndRec's options)   // (o = sndRec's options: a stretch of a long recording)

// store
function wsdLoad() {
  if (WSS) return WSS;
  try { WSS = lsJson(localStorage.getItem(WS_KEY)); } catch (e) { WSS = null; }
  if (!WSS || WSS.v !== 1) WSS = { v: 1, cards: [], teams: [], leagues: [], active: null };
  for (const k of ['cards', 'teams', 'leagues']) if (!Array.isArray(WSS[k])) WSS[k] = [];
  return WSS;
}
function wsdSave() {   // the index, as a chore (a stringify of every desk binder is not a tap's work)
  wsdLoad(); chore('wsIndex', () => { try { localStorage.setItem(WS_KEY, lsPacked(WSS)); } catch (e) { console.warn('workshop save', e); } return false; }, { key: 'wsIndex' });
}
const WSL = {};   // league bodies read this session (id -> body)
function wsdLeague(id) {
  if (WSL[id]) return WSL[id];
  try { WSL[id] = lsJson(localStorage.getItem(WS_LG + id)); } catch (e) { console.warn('workshop league read', e); }
  return WSL[id] || null;
}
function wsdLeagueSave(L) {   // sliced: one team's text a slice, packed + written in the last one
  WSL[L.id] = L; const ks = Object.keys(L.teams), parts = []; let i = 0;
  const m = WSS && WSS.leagues.find(x => x.id === L.id); if (m) { m.name = L.name; m.c = wsdLgCols(L); m.t = Date.now(); }
  chore('wsLeague', until => {
    while (i < ks.length) { parts.push(JSON.stringify(ks[i]) + ':' + JSON.stringify(L.teams[ks[i]])); i++; if (performance.now() > until) return true; }
    const txt = `{"id":${JSON.stringify(L.id)},"name":${JSON.stringify(L.name)},"v":1,"teams":{${parts.join(',')}}}`;
    try { localStorage.setItem(WS_LG + L.id, lzPack(txt)); } catch (e) { console.warn('workshop league save', e); }
    return false;
  }, { key: 'wsLg' + L.id });
}
const wsdLgCols = L => wsdSlots().slice(0, 8).map(k => { const t = L.teams[k]; return t ? t.home[0] : '#888'; });
function wsdCopyPlayer(p) {   // a deep copy with the per-franchise fields stripped
  const q = JSON.parse(JSON.stringify(p));
  for (const k of WS_DESK.strip) delete q[k];
  if (typeof wsFixPlayer === 'function') try { wsFixPlayer(q); } catch (e) { console.warn('wsFixPlayer', e); }   // (fixes in place; returns the list of changes)
  return q;
}
function wsdTeamOf(k, roster) {   // a team (the contract's shape) copied from slot k's identity + a roster
  const t = NFL[k] || {};
  const T = { id: wsdId('t'), src: k, city: t.city || k, nick: t.nick || '', abbr: k, helmet: t.helmet || '#f4f4f4', home: (t.home || ['#22305a', '#ffffff']).slice(),
    away: (t.away || ['#ffffff', '#22305a']).slice(), alt: (t.alt || ['ALT', '#0b1a3a', '#ffffff']).slice(), logo: null, climate: WX_CLIMATE[k] ? k : 'BUF', ez: t.nick || k,
    roster: (roster || []).map(wsdCopyPlayer), staff: null };
  return wsdFixT(T);
}
function wsdFixT(T) { if (typeof wsFixTeam === 'function') try { wsFixTeam(T); } catch (e) { console.warn('wsFixTeam', e); } return T; }   // (fixes in place)
const wsdMax = () => typeof WSE === 'object' ? WSE.attrMax : WS_DESK.attrMax;   // the most a base attribute takes, every one (the engine's WSE.attrMax)
const WSD_AVG = {};
function wsdAvg(g, a) {   // the position's average (every team's men of that group)
  const c = WSD_AVG[g] || (WSD_AVG[g] = {}); if (c[a] != null) return c[a];
  let s = 0, n = 0; for (const k in ROSTER) for (const p of ROSTER[k]) if (p.group === g && p.raw && p.raw[a] != null) { s += p.raw[a]; n++; }
  return (c[a] = n ? Math.round(s / n) : 10);
}
function wsdNewPlayer(tag) {   // a blank card: position average everywhere, a made-up face
  tag = TAG_GROUP[tag] ? tag : 'QB'; const g = TAG_GROUP[tag], raw = {};
  for (const a of ATTRS[g]) raw[a] = wsdAvg(g, a);
  let s = (Date.now() + wsdN * 7919) % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const p = { tag, group: g, num: String(10 + Math.floor(r() * 80)), name: 'Blank Card', short: 'B.Card', at: Object.assign({}, raw), raw, age: 22, salary: 1, years: 3,
    ht: g === 'OL' || g === 'DL' ? 77 : 73, wt: g === 'OL' || g === 'DL' ? 305 : g === 'K' ? 190 : 215, face: makeFace(r), look: null, hand: 'R', potPts: 0, potential: 1, stars: 1, ability: null, tier: null };
  wsdLook(p); wsdRate(p); return p;
}
function wsdLook(p) {   // the on-field look follows the face (skin, hair colour, beard)
  const f = p.face; if (!f) return;
  const o = p.look || {}; p.look = { skin: faceSkin(f) || o.skin || '#c68c5a', hair: FACE_HAIRS[f.hc] || o.hair || '#17110d', beard: (f.facial || 0) > 0 };
}
function wsdRate(p) {   // attributes in range (1 to 15, every one), stars + potential redone
  for (const a of ATTRS[p.group]) { const mx = wsdMax(p, a); p.raw[a] = Math.max(1, Math.min(mx, Math.round(+p.raw[a] || 1))); if (!p.at) p.at = {}; p.at[a] = p.raw[a]; }
  const sc = scoreOf(p); p.stars = starsOfScore(sc);
  if (!(p.potPts >= sc)) p.potPts = sc; p.potential = starsOfScore(p.potPts);
}
function wsdSetTag(p, tag) {   // a position magnet: a new group keeps the five numbers by spoke
  const g = TAG_GROUP[tag]; if (!g) return;
  if (p.hand !== 'L' && p.hand !== 'R') p.hand = 'R';
  if (g !== p.group) {
    const A0 = ATTRS[p.group], A1 = ATTRS[g], raw = {}; for (let i = 0; i < 5; i++) raw[A1[i]] = p.raw[A0[i]];
    p.raw = raw; p.at = Object.assign({}, raw);
    if (p.ability && (!ABIL_DEFS[p.ability] || !ABIL_DEFS[p.ability].pos.includes(g))) { p.ability = null; p.tier = null; }
  }
  p.tag = tag; p.group = g; wsdRate(p);
}
function wsdNewTeam() {
  return wsdFixT({ id: wsdId('t'), src: null, city: 'HOMETOWN', nick: 'PENCILS', abbr: 'HOM', helmet: '#f4f4f4', home: ['#2e86c1', '#ffffff'], away: ['#ffffff', '#2e86c1'],
    alt: ['ALT', '#0b1a3a', '#f1c40f'], logo: { shape: 'shield', text: 'P', c1: '#2e86c1', c2: '#ffffff' }, climate: 'BUF', ez: 'PENCILS', roster: [], staff: null });
}
function wsdRoom(kind) {   // room on the desk for one more league / card / team (WS_DESK.cap); full = a thud and a toast
  const mx = WS_DESK.cap[kind], n = (kind === 'card' ? WSS.cards : kind === 'team' ? WSS.teams : WSS.leagues).length;
  if (n < mx) return true; ioToast(`DESK IS FULL: ${mx} ${kind === 'card' ? 'PLAYER CARDS' : kind === 'team' ? 'TEAMS' : 'LEAGUES'}`); wsdSnd('thud', 0.4); return false;
}
function wsdAddLeague(teams, name) {   // a new shoebox from a full set of slot teams (null when the shelf is full)
  if (!wsdRoom('league')) return null;
  const id = wsdId('L'), L = { id, name, v: 1, teams };
  WSS.leagues.push({ id, name, t: Date.now(), c: wsdLgCols(L) }); wsdLeagueSave(L); wsdSave(); if (WSD) WSD.lgO = wsdRowMax('lg'); return L;
}
function wsdNewLeague(kind) {   // a copy of the stock league (or the loaded franchise's), built in slices
  if (!wsdRoom('league')) return;
  const D = WSD, ks = wsdSlots(), teams = {}; let i = 0, eng = null, tried = false;
  if (D) D.busy = true;
  chore('wsCopyLg', until => {
    if (!tried) { tried = true; try { const f = kind === 'mine' ? (typeof wsWorldLeague === 'function' && wsWorldLeague) : (typeof wsStockLeague === 'function' && wsStockLeague); if (f) eng = f(); } catch (e) { console.warn('workshop league copy', e); } }
    if (eng && eng.teams) { wsdAddLeague(JSON.parse(JSON.stringify(eng.teams)), kind === 'mine' ? 'MY LEAGUE' : 'DEFAULT LEAGUE'); if (D) D.busy = false; return false; }
    while (i < ks.length) { const k = ks[i++]; teams[k] = wsdTeamOf(k, ROSTER[k]); if (i < ks.length && performance.now() > until) return true; }
    wsdAddLeague(teams, kind === 'mine' ? 'MY LEAGUE' : 'DEFAULT LEAGUE'); if (D) D.busy = false; return false;
  });
}

// open / close / copy in
function wsdTourId() { const D = WSD; return !D ? 'workshop' : D.view === 'card' ? 'wsCard' : D.view === 'binder' ? (D.tab === 'slv' ? 'wsSleeves' : D.tab === 'co' ? 'wsCoach' : 'wsCover') : D.view === 'box' ? 'wsBox' : 'workshop'; }
const WSD_TOURS = ['workshop', 'wsCard', 'wsCover', 'wsSleeves', 'wsCoach', 'wsBox'];
function wsdTourSkip(id) { if (!WSD_TOURS.includes(id) || !WSS) return; const T = WSS.tours || (WSS.tours = {}); T[id] = 1; wsdSave(); }   // (SKIP ends only this page's tour, so the card tour still comes up the first time a card opens)   // (SKIP on any workshop tour: no page tour comes up by itself again; ? still shows them)
function wsdTourAuto(now) {   // each page's tour runs by itself the first time that page is open (WSS.tours; the old one-tour flag WSS.tour = the desk's)
  const D = WSD; if (!D || !WSS || (typeof tour !== 'undefined' && tour)) return;
  if (D.view === 'binder' && D.anim) return;   // (after the cover has swung open / a page has turned)
  const T = WSS.tours || (WSS.tours = {}), id = wsdTourId(); if (id === 'workshop' && WSS.tour) T.workshop = 1;
  const fr = ftSeenFresh('wsTours') && !career.seen['ws_' + id];   // (A17: a ROOKIE franchise sees each workshop page's tour again)
  if (T[id] && !fr) return; try { tourStart(id, true); } catch (e) {}
  if (typeof tour !== 'undefined' && tour && tour.id === id) { T[id] = 1; if (fr) career.seen['ws_' + id] = 1; wsdSave(); }   // (ROOT CAUSE: it was marked seen BEFORE tourStart, which refuses while another tour is up, so a page's tour could be lost for good; now only a tour that really started counts)
}
function wsdOpen(from) {
  wsdLoad();
  if (!WSD) WSD = { from: from || (results ? results.screen : 'start'), view: 'desk', pg: 0, bpg: 0, made: 0, slid: 0, fx: [], hide: null, ed: null, bt: null, tab: 'cov', tr: 0,
    L: null, Lm: null, sel: null, drag: null, down: null, ty: null, dr: false, drT: 0, abPg: 0, anim: null, coSel: 'hc', rpg: 0, colT: 'home0', lv: 0, logoC: null, logoV: -1, bg: null, cop: null, busy: false };
  results.screen = 'workshop';
  wsdTourAuto();
}
function wsdClose() {
  const D = WSD; if (!D) return; wsdTypeEnd(false); wsdAnimEnd();
  for (const c of [D.bg, D.cop, D.logoC]) if (c) try { freeCanvas(c); } catch (e) {}
  results.screen = D.from && D.from !== 'workshop' ? D.from : 'start'; WSD = null;
}
function wsdCopyIn(kind, obj, from) {   // the photocopier: a copy of a card / team lands on the desk, the original never changes
  wsdOpen(from); const D = WSD, now = uiNow() || performance.now();
  let item = null;
  if (!wsdRoom(kind)) return;
  if (kind === 'card') { item = wsdCopyPlayer(obj); WSS.cards.push(item); D.pg = Math.floor((WSS.cards.length - 1) / (WS_DESK.mini.cols * WS_DESK.mini.rows)); wsdCardShow(WSS.cards.length - 1); D.hide = item; }
  else if (kind === 'team') { item = obj; WSS.teams.push(item); }
  wsdSave(); D.view = 'desk'; D.fx.push({ k: 'copy', t0: now, kind, p: item, snd: 0 });
}
function wsdTake(o) {   // an imported file: a card, a binder or a shoebox (told apart by shape)
  if (!o || !WSD) return; if (o.data && !o.group && !o.roster && !o.teams) o = o.data; if (o.obj) o = o.obj;
  if (o.teams) { if (wsdAddLeague(o.teams, String(o.name || 'IMPORTED').slice(0, 24))) WSD.fx.push({ k: 'copy', t0: uiNow() || performance.now(), kind: 'box', snd: 0 }); return; }
  if (o.roster) { o.id = wsdId('t'); wsdCopyIn('team', wsdFixT(o)); return; }
  if (o.group && o.raw) wsdCopyIn('card', o);
}
const WSD_KIND = { card: 'wsPlayer', team: 'wsTeam', league: 'wsLeague' };   // (the engine's file kinds)
function wsdExport(kind, obj) {
  const k = WSD_KIND[kind] || kind;
  if (typeof wsExport === 'function') { try { wsExport(k, obj); return; } catch (e) { console.warn('wsExport', e); } }
  ioExport(k, obj, `paper-passer-${kind}`);
}
function wsdImportInto(into, kind, d) {   // true = handled (a wrong kind says so and stops)
  const D = WSD, put = (a, b) => { const id = a.id; for (const key of Object.keys(a)) delete a[key]; Object.assign(a, b); if (id) a.id = id; };   // (in place: the binder / league keeps pointing at it; RESET puts it back)
  if (into.team) {
    const t = into.team;
    if (kind === 'wsTeam') { const fr = D && D.btIn && D.btIn.fr; put(t, d); if (fr) for (const q of t.roster) delete q.wsO; }
    else if (kind === 'wsPlayer') { const sd = wsdSideOf(d.group); if (d.group !== 'K' && wsdSideN(t, sd) >= WS_DESK.sideMax) { ioToast('THAT SIDE IS FULL'); return true; } t.roster.push(d); }
    else { ioToast('NOT A TEAM OR PLAYER FILE'); return true; }
    wsdBinderKeep();
  } else if (into.league) {
    const L = into.league;
    if (kind === 'wsLeague') { for (const k of Object.keys(L.teams)) if (d.teams[k]) L.teams[k] = d.teams[k]; }
    else if (kind === 'wsTeam') { if (!D.sel) { ioToast('PICK A PIN FIRST'); return true; } d.id = wsdId('t'); L.teams[D.sel] = d; }
    else { ioToast('NOT A LEAGUE OR TEAM FILE'); return true; }
    D.dirty = true;
  } else {
    if (kind !== 'wsPlayer') { ioToast('NOT A PLAYER CARD'); return true; }
    put(into, d);
  }
  if (D) D.lv++; wsdSnd('swoosh', 0.4); return true;
}
function wsdImport(into) {   // into = what is open: a card (a player file replaces him), { team } (a team file replaces it, a player goes on its bench), { league } (a league file, or a team into the picked pin)   // one IMPORT for all three kinds: the file says which, then the engine's own fixes run on it (wsImport takes one kind a picker)
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const rd = new FileReader();
    rd.onerror = () => ioToast('COULD NOT READ THE FILE');
    rd.onload = async () => { let o = null; try { o = JSON.parse(await ioFileText(rd.result)); } catch (e) {}   // (gzipped or plain, ioFileText)
      if (!o || o.app !== IO.app || !o.data || !(o.v >= 1 && o.v <= IO.ver) || !Object.values(WSD_KIND).includes(o.kind)) { ioToast('NOT A WORKSHOP FILE'); return; }
      const d = o.data;
      try {
        if (o.kind === 'wsPlayer' && typeof wsFixPlayer === 'function') wsFixPlayer(d);
        else if (o.kind === 'wsTeam') wsdFixT(d);
        else if (o.kind === 'wsLeague' && typeof WS_STOCK === 'object' && typeof wsStockLeague === 'function') {   // (the same clean-up as wsImport: stock slots only, missing slots from stock)
          if (!d.teams || typeof d.teams !== 'object') { ioToast('NOT A WORKSHOP FILE'); return; }
          for (const k of Object.keys(d.teams)) if (!WS_STOCK.nfl[k]) delete d.teams[k];
          const st = wsStockLeague(); for (const k of Object.keys(WS_STOCK.nfl)) { if (!d.teams[k]) d.teams[k] = st.teams[k]; wsdFixT(d.teams[k]); }
        }
      } catch (e) { console.warn('workshop import', e); }
      if (into && wsdImportInto(into, o.kind, d)) return;
      wsdTake(d);
    };
    rd.readAsArrayBuffer(f);
  };
  inp.click();
}
// text fields: tap a nameplate / number, type in pencil (the shared hidden input on touch, keys on a laptop)
function wsdType(get, set, max, num, r) {
  wsdTypeEnd(false); const D = WSD; if (!D) return;
  D.ty = { get, set, max, num, r: r ? { x: r.x, y: r.y, w: r.w, h: r.h } : null, old: String(get()), t0: uiNow() || performance.now() };
  if (r) { D.fx.push({ k: 'erase', t0: D.ty.t0, r: D.ty.r }); wsdSnd('eraser', 0.5); set(''); }   // (rubbed out, then written in pencil)
  if (KB_TOUCH) { KB_T = { get, set: v => wsdTySet(v), done: () => wsdTypeEnd(false) }; try { if (!kbIn) kbSetup(); kbIn.maxLength = max; kbSync(); } catch (e) {} }
}
function wsdTySet(v) { const T = WSD && WSD.ty; if (!T) return; v = String(v); if (T.num) v = v.replace(/[^0-9.]/g, ''); else v = v.replace(/[^A-Za-z0-9 '\-.]/g, ''); T.set(v.slice(0, T.max)); }
function wsdTypeEnd() {
  const D = WSD; if (!D || !D.ty) return; const T = D.ty; D.ty = null; if (T.r && String(T.get()) === '' && T.old) T.set(T.old);
  if (KB_T && KB_T.done && KB_TOUCH) { KB_T = null; try { kbIn.maxLength = 14; kbSync(); } catch (e) {} }
  if (D.ed && D.ed.p) { wsdRate(D.ed.p); D.ed.p.short = wsdShort(D.ed.p.name); }
}
const wsdShort = n => { const w = String(n || '').trim().split(/\s+/); return w.length > 1 ? `${w[0][0]}.${w.slice(1).join(' ')}` : w[0] || ''; };
window.addEventListener('keydown', e => {
  const D = WSD; if (!D || !D.ty || !results || results.screen !== 'workshop') return;
  if (KB_TOUCH && typeof kbIn !== 'undefined' && kbIn && document.activeElement === kbIn) return;   // (the hidden input types it)
  e.preventDefault(); e.stopPropagation();
  if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') { wsdTypeEnd(); return; }
  const v = String(D.ty.get());
  if (e.key === 'Backspace') wsdTySet(v.slice(0, -1)); else if (e.key.length === 1) wsdTySet(v + e.key);
}, true);

// the stamp logo (the engine draws team logos with it)
function wsdLogoPath(g, shape) {
  g.beginPath();
  const poly = (pts) => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
  const ring = (n, R, r) => { for (let i = 0; i < n * (r ? 2 : 1); i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / (n * (r ? 2 : 1)), q = r && i % 2 ? r : R; if (i) g.lineTo(50 + q * Math.cos(a), 52 + q * Math.sin(a)); else g.moveTo(50 + q * Math.cos(a), 52 + q * Math.sin(a)); } g.closePath(); };
  if (shape === 'circle') g.arc(50, 50, 44, 0, Math.PI * 2);
  else if (shape === 'star') ring(5, 48, 21);
  else if (shape === 'bolt') poly([60, 4, 16, 56, 46, 56, 34, 96, 84, 40, 54, 40, 68, 4]);
  else if (shape === 'paw') { g.ellipse(50, 66, 27, 22, 0, 0, Math.PI * 2); for (const [x, y] of [[22, 36], [39, 20], [61, 20], [78, 36]]) { g.moveTo(x + 11, y); g.arc(x, y, 11, 0, Math.PI * 2); } }
  else if (shape === 'wave') { g.moveTo(6, 92); g.lineTo(6, 46); g.bezierCurveTo(22, 20, 38, 20, 50, 42); g.bezierCurveTo(62, 64, 80, 30, 94, 18); g.lineTo(94, 92); g.closePath(); }
  else if (shape === 'diamond') poly([50, 4, 94, 50, 50, 96, 6, 50]);
  else if (shape === 'hex') ring(6, 46, 0);
  else if (shape === 'crown') poly([8, 86, 8, 28, 30, 54, 50, 14, 70, 54, 92, 28, 92, 86]);
  else if (shape === 'flame') { g.moveTo(50, 4); g.bezierCurveTo(92, 40, 94, 72, 70, 92); g.quadraticCurveTo(50, 100, 30, 92); g.bezierCurveTo(6, 72, 12, 40, 50, 4); g.closePath(); }
  else { g.moveTo(12, 8); g.lineTo(88, 8); g.lineTo(88, 48); g.quadraticCurveTo(88, 80, 50, 95); g.quadraticCurveTo(12, 80, 12, 48); g.closePath(); }   // shield
}
function wsLogoBake(spec, px, stamp) {   // -> a canvas px square with the stamp logo (stamp = the rubber-stamp look: a few ink gaps)
  px = Math.max(16, Math.round(px || 128)); spec = spec || {};
  const c = cvMake('menu'); c.width = c.height = px; const g = c.getContext('2d');
  g.scale(px / 100, px / 100); g.lineJoin = 'round';
  if (spec.img) { wsLogoImgOn(c, spec.img); return c; }   // (an imported picture: drawn in when it has decoded)
  wsdLogoPath(g, spec.shape); g.fillStyle = spec.c1 || '#2e86c1'; g.fill(); g.lineWidth = 5; g.strokeStyle = spec.c2 || '#ffffff'; g.stroke();
  const t = String(spec.text || '').slice(0, 3).toUpperCase();   // (the desk's typing gives two letters; the all-stars' AFC / NFC are three)
  if (t) {
    g.font = `bold ${t.length > 2 ? 27 : t.length > 1 ? 36 : 48}px ${HAND_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const y = spec.shape === 'shield' || spec.shape === 'crown' || spec.shape === 'paw' ? 58 : 54;
    g.lineWidth = 6; g.strokeStyle = spec.c1 || '#2e86c1'; g.strokeText(t, 50, y); g.fillStyle = spec.c2 || '#ffffff'; g.fillText(t, 50, y);
  }
  if (stamp) { let s = 99; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.beginPath(); g.arc(r() * 100, r() * 100, 0.6 + r() * 2.2, 0, Math.PI * 2); g.fill(); } }
  return c;
}
// an imported logo picture: one decoded Image per data URL (WS_LOGO_IMG); a canvas baked before it decoded is filled in place when it does, so
// every copy (LOGOS, the cover, the binder spine) shows it without a rebake. Fitted inside the square, its shape kept.
const WS_LOGO_IMG = new Map();
function wsLogoImgOn(c, url) {
  let im = WS_LOGO_IMG.get(url);
  if (!im) { im = new Image(); im.src = url; WS_LOGO_IMG.set(url, im); }
  const put = () => { const g = c.getContext('2d'), n = c.width, k = Math.min(n / im.naturalWidth, n / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.drawImage(im, (n - w) / 2, (n - h) / 2, w, h); };
  if (im.complete && im.naturalWidth) put(); else im.addEventListener('load', put, { once: true });
}
const WS_LOGO_PX = 200;   // an imported logo picture is stored this size (px square, PNG data URL in the team file)
function wsdLogoImport(t) {   // IMPORT on the cover's logo box: a picture file becomes the team's logo
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const rd = new FileReader();
    rd.onerror = () => ioToast('COULD NOT READ THE FILE');
    rd.onload = () => { const im = new Image();
      im.onerror = () => ioToast('NOT A PICTURE');
      im.onload = () => {
        const n = WS_LOGO_PX, c = cvMake('menu'); c.width = c.height = n;
        const k = Math.min(n / im.naturalWidth, n / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
        c.getContext('2d').drawImage(im, (n - w) / 2, (n - h) / 2, w, h);
        let url = ''; try { url = c.toDataURL('image/png'); } catch (e) {} try { freeCanvas(c); } catch (e) {}
        if (!url) { ioToast('NOT A PICTURE'); return; }
        wsdLogoOn(t); t.logo.img = url; if (WSD) { WSD.lgT = uiNow(); WSD.lv++; } wsdSnd('stamp', 0.4);
      };
      im.src = rd.result; };
    rd.readAsDataURL(f); };
  inp.click();
}

// drawing: the baked desk + copier, then the view, then the fx on top
function wsdRR(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function wsdBgPaint() {   // (baked: the wood, the mat, the blank stack, the tools)
  ctx.fillStyle = deskPattern() || '#8a6a44'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H);
  wsdMatPaint(WS_DESK.mat); wsdBgTools();
}
function wsdMatPaint(M) {   // the green cutting mat (the desk's, or the phone card editor's own: wsdCardView)
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; wsdRR(M.x + 6, M.y + 8, M.w, M.h, 14); ctx.fill();
  ctx.fillStyle = '#2f6f4e'; wsdRR(M.x, M.y, M.w, M.h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1;
  for (let x = M.x + 20; x < M.x + M.w; x += 20) { ctx.globalAlpha = (x - M.x) % 100 ? 0.6 : 1.4; ctx.beginPath(); ctx.moveTo(x, M.y + 6); ctx.lineTo(x, M.y + M.h - 6); ctx.stroke(); }
  for (let y = M.y + 20; y < M.y + M.h; y += 20) { ctx.globalAlpha = (y - M.y) % 100 ? 0.6 : 1.4; ctx.beginPath(); ctx.moveTo(M.x + 6, y); ctx.lineTo(M.x + M.w - 6, y); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.strokeStyle = '#1f5038'; ctx.lineWidth = 3; wsdRR(M.x, M.y, M.w, M.h, 14); ctx.stroke();
}
function wsdBgTools() {   // (the rest of wsdBgPaint: the stack, the tools)
  const S = WS_DESK.stack;   // the stack of blank cards
  for (let i = 7; i >= 0; i--) {
    ctx.save(); ctx.translate(S.x + S.w / 2 + (i % 3 - 1) * 2, S.y + S.h / 2 + i * 3); ctx.rotate((i % 2 ? 1 : -1) * 0.02 * (i % 4));
    ctx.fillStyle = 'rgba(40,25,10,0.25)'; ctx.fillRect(-S.w / 2 + 4, -S.h / 2 + 5, S.w, S.h);
    ctx.fillStyle = i ? '#efe8d4' : RES.bright; ctx.fillRect(-S.w / 2, -S.h / 2, S.w, S.h); ctx.strokeStyle = '#b9ae92'; ctx.lineWidth = 1.5; ctx.strokeRect(-S.w / 2, -S.h / 2, S.w, S.h);
    ctx.restore();
  }
  ctx.fillStyle = RES.dim; ctx.font = wsdF(TOUCH ? 28 : 18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NEW PLAYER', S.x + S.w / 2, S.y + S.h / 2, S.w - 12);   // (as big as the stack allows on a phone)

  const B = WS_DESK.binder; if (!TOUCH) { ctx.fillStyle = 'rgba(40,25,10,0.28)'; ctx.fillRect(B.x - 6, B.y + B.h + 2, B.cols * (B.w + B.gap) + 8, 10); ctx.fillRect(B.x - 6, B.y + 2 * B.h + B.rowGap + 2, B.cols * (B.w + B.gap) + 8, 10); }   // shelf shadows (none on a phone: covers, not spines)
}
function wsdCopierPaint() {   // (baked: the boxy photocopier with its glass lid and tray)
  const C = WS_DESK.copier, x = C.x, y = C.y;
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; wsdRR(x + 6, y + 10, C.w, C.h, 10); ctx.fill();
  ctx.fillStyle = '#c9cbc6'; wsdRR(x, y + 30, C.w, C.h - 30, 10); ctx.fill(); ctx.strokeStyle = '#6d706b'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#a9aca6'; ctx.fillRect(x + 10, y + 40, C.w - 20, 46);   // the glass bed
  ctx.fillStyle = 'rgba(160,200,215,0.55)'; ctx.fillRect(x + 14, y + 44, C.w - 28, 38); ctx.strokeStyle = '#6d706b'; ctx.strokeRect(x + 14, y + 44, C.w - 28, 38);
  ctx.fillStyle = '#d9dbd5'; ctx.fillRect(x + 6, y + 18, C.w - 12, 20); ctx.strokeRect(x + 6, y + 18, C.w - 12, 20);   // the lid, lifted
  ctx.fillStyle = '#4a4d48'; ctx.fillRect(x + 20, y + 100, 90, 34); ctx.fillStyle = '#9be59a'; ctx.fillRect(x + 26, y + 106, 46, 22);   // the panel
  ctx.fillStyle = '#3f8a5a'; ctx.beginPath(); ctx.arc(x + 92, y + 117, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b5b8b2'; ctx.fillRect(x + C.w - 60, y + 108, 74, 14); ctx.strokeRect(x + C.w - 60, y + 108, 74, 14);   // the tray
  ctx.fillStyle = '#4a4d48'; ctx.font = wsdF(16); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('COPIER', x + 16, y + 152);
}
function wsdBake() {
  const D = WSD, dk = darkOn();
  if (!D.bg || D.bg._dk !== dk || D.bg._pad !== PAD) { if (D.bg) try { freeCanvas(D.bg); } catch (e) {} D.bg = ctxBake(-PAD, 0, W + 2 * PAD, H, wsdBgPaint); D.bg._dk = dk; D.bg._pad = PAD; /* (ROOT CAUSE: baked 0..W only, so a wide phone's extra sides stayed empty: the wood now runs -PAD .. W + PAD) */ if (D.cop) try { freeCanvas(D.cop); } catch (e) {} D.cop = ctxBake(WS_DESK.copier.x - 4, WS_DESK.copier.y, WS_DESK.copier.w + 30, WS_DESK.copier.h + 14, wsdCopierPaint); try { fpsQuiet(); } catch (e) {} }
  const b = D.bg; ctx.drawImage(b, b._x, b._y, b._w, b._h);
}
function wsdCopierDraw(now) {   // the copier, shaking twice while a copy comes out
  const c = WSD.cop; let dx = 0;
  for (const f of WSD.fx) if (f.k === 'copy') { const t = (now - f.t0) / 1000; if (t > 0.9 && t < 1.25) dx = Math.sin((t - 0.9) / 0.35 * Math.PI * 4) * 3; }
  ctx.drawImage(c, c._x + dx, c._y, c._w, c._h);
}
function wsdMini(p, x, y, w, h) {   // a loose card, small
  const k = w / 100;
  ctx.fillStyle = RES.shade; ctx.fillRect(x + 3 * k, y + 4 * k, w, h);
  ctx.fillStyle = RES.bright; ctx.fillRect(x, y, w, h); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = WS_DESK.gcol[p.group] || RES.line; ctx.fillRect(x, y, w, 18 * k);
  ctx.fillStyle = '#ffffff'; ctx.font = wsdF(Math.round(13 * k)); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(p.tag, x + 5 * k, y + 9.5 * k);
  ctx.textAlign = 'right'; ctx.fillText(p.num, x + w - 5 * k, y + 9.5 * k);
  if (p.face) drawAvatar(p.face, x + w / 2, y + 54 * k, 27 * k);
  ctx.fillStyle = RES.line; ctx.textAlign = 'center'; ctx.font = wsdF(Math.round(12 * k)); ctx.fillText(p.short || p.name, x + w / 2, y + h - 34 * k, w - 8);
  for (let i = 0; i < 5; i++) drawStar(x + w / 2 + (i - 2) * 17 * k, y + h - 15 * k, 6.5 * k, i + 1 <= p.stars ? '#ffd23f' : i + 0.5 <= p.stars ? '#ffeaa0' : 'rgba(0,0,0,0.06)', '#8a5a00', 1);
  if (p.ability) drawStar(x + w - 9 * k, y + 28 * k, 8 * k, '#ffd23f', '#8a5a00', 1.5);
}
function wsdSlotXY(i) { const M = WS_DESK.mini, n = M.cols * M.rows, j = i % n; WSD_PT.x = M.x0 + (j % M.cols) * M.gx; WSD_PT.y = M.y0 + Math.floor(j / M.cols) * M.gy - (TOUCH && WSD && WSD.cSc ? WSD.cSc.v : 0); return WSD_PT; }   // (phone: minus the cards' scroll)
function wsdBinderRect(i) { const B = WS_DESK.binder, j = i % (B.cols * B.rows);
  if (TOUCH) { WSD_R.x = B.x + Math.floor(j / B.rows) * (B.w + B.gap) - (WSD && WSD.bSc ? WSD.bSc.v : 0); WSD_R.y = B.y + (j % B.rows) * (B.h + B.rowGap); WSD_R.w = B.w; WSD_R.h = B.h; return WSD_R; }   // (phone: covers in columns of two, scrolled sideways)
  WSD_R.x = B.x + (j % B.cols) * (B.w + B.gap); WSD_R.y = B.y + Math.floor(j / B.cols) * (B.h + B.rowGap); WSD_R.w = B.w; WSD_R.h = B.h; return WSD_R; }
const WSD_LGR = { x: WS_DESK.box.x, y: WS_DESK.box.y, w: (WS_DESK.box.max - 1) * (WS_DESK.box.w + WS_DESK.box.gap) - WS_DESK.box.gap, h: WS_DESK.box.h };   // the shoebox row's window (scrolled sideways)
const WSD_NEWB = { x: WS_DESK.box.x + (WS_DESK.box.max - 1) * (WS_DESK.box.w + WS_DESK.box.gap), y: WS_DESK.box.y, w: WS_DESK.box.w, h: WS_DESK.box.h };   // NEW LEAGUE: the empty box, pinned at the row's end (never scrolls)
const WSD_LGBAR = { dy: 4, h: 6, min: 30 };   // the row's scroll bar under the boxes (gap below them, height, shortest thumb)
function wsdBoxN() { return WSS.leagues.length; }
function wsdRowMax(row) { if (row === 'sv') return wsdSvMax(wsdSvList()); const B = WS_DESK.box; return Math.max(0, wsdBoxN() * (B.w + B.gap) - B.gap - WSD_LGR.w); }
function wsdBoxRect(i) { const B = WS_DESK.box; WSD_R.x = B.x + i * (B.w + B.gap) - (WSD && WSD.lgO || 0); WSD_R.y = B.y; WSD_R.w = B.w; WSD_R.h = B.h; return WSD_R; }
// the saves shelf (bottom row, laptop + phone): one LINKED box per used save slot, read straight from the slot when opened; nothing is stored,
// a save box is read-only (an edit first makes a real copy: wsdSvFork), never trashed, never the scrimmage league itself
const WSD_SV = { x: WSD_LGR.x, y: 612, w: WSD_LGR.w, h: WS_DESK.box.h, bw: WS_DESK.box.w, gap: WS_DESK.box.gap, nameMax: 12 }, WSD_SVR = { x: 0, y: 0, w: 0, h: 0 };
const WSD_SVTAB = [{ x: WSD_NEWB.x, y: 612, w: WSD_NEWB.w, h: 44, mat: BM('ticket') }, { x: WSD_NEWB.x, y: 660, w: WSD_NEWB.w, h: 44, mat: BM('idcard') }];   // the shelf's tabs at its right end, right under NEW LEAGUE (the row is the top row's twin: 4 boxes on show, the same scroll bar): FRANCHISE saves / CAREER saves (WSD.svTab 'car'); their own looks (no icon), not the big start buttons' by label
const WSD_SVBIG = WSD_SVTAB.map(t => ({ x: t.x, y: 612, w: t.w, h: 92, mat: t.mat }));   // (a phone: one big button over both tabs' space, a tap flips FRANCHISE / CAREER)
const wsdTabSz = (t, w) => Math.min(15, Math.floor(w / (t.length * 0.62)));   // (a monospace label fitted to its tab's inner width)
function wsdSvName(m) { const nm = String(m.name || 'Coach').toUpperCase(); return nm.length <= WSD_SV.nameMax ? nm : (m.pcr ? '' : 'COACH ') + nm.split(' ').pop(); }
function wsdSvList() {   // rebuilt only when the slot metas change (a new save, a deleted slot, a renamed coach)
  const D = WSD, M = slotMetas(), car = D.svTab === 'car'; if (D.svM === M && D.svT === car) return D.svL;
  const out = [];
  for (let i = 0; i < SLOTS; i++) { const m = M[i]; if (!m || !m.team || !!m.pcr !== car) continue; let c = null; try { const st = WS_STOCK.nfl[m.team]; c = wsdLgCols({ teams: { [m.team]: m.id ? { ...st, ...m.id } : st } }); } catch (e) {} out.push({ slot: i, m, name: wsdSvName(m), c, sv: true }); }
  D.svM = M; D.svT = car; D.svL = out; D.svO = Math.min(D.svO || 0, wsdSvMax(out)); return out;
}
function wsdSvMax(L) { const S = WSD_SV; return Math.max(0, L.length * (S.bw + S.gap) - S.gap - S.w); }
function wsdSvRect(i) { const S = WSD_SV, R = WSD_SVR; R.x = S.x + i * (S.bw + S.gap) - (WSD.svO || 0); R.y = S.y; R.w = S.bw; R.h = S.h; return R; }
function wsdSvDraw() {
  if (!slotMetas().some(Boolean)) return;
  if (TOUCH) {
    const car = WSD.svTab === 'car', t = car ? 'CAREER' : 'FRANCHISE', big = WSD_SVBIG[car ? 1 : 0];
    menuBtn(big, t, RES.bright, Math.min(22, Math.floor((big.w - 50) / (t.length * 0.62))));
  } else {
    menuBtn(WSD_SVTAB[0], 'FRANCHISE', WSD.svTab !== 'car' ? SEL : RES.bright, wsdTabSz('FRANCHISE', WSD_SVTAB[0].w * 0.8 - 20)); menuBtn(WSD_SVTAB[1], 'CAREER', WSD.svTab === 'car' ? SEL : RES.bright, wsdTabSz('CAREER', WSD_SVTAB[1].w - 60));
    { const t = WSD_SVTAB[WSD.svTab === 'car' ? 1 : 0]; penOutline(t.x - 5, t.y - 4, t.w + 10, t.h + 8, 9, '#ffd23f', 3); }   // (the open tab: materials keep their own paper, so a yellow pencil box marks it)
  }
  const L = wsdSvList(), S = WSD_SV;
  if (!L.length) { ctx.fillStyle = 'rgba(255,248,225,0.85)'; ctx.font = wsdF(16); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(WSD.svTab === 'car' ? 'NO CAREER SAVES YET' : 'NO FRANCHISE SAVES YET', S.x + S.w / 2, S.y + S.h / 2); return; }
  ctx.save();
  try {
    ctx.beginPath(); ctx.rect(S.x, S.y - 4, S.w, S.h + 8); ctx.clip();
    for (let i = 0; i < L.length; i++) {
      const r = wsdSvRect(i); if (r.x + r.w < S.x || r.x > S.x + S.w) continue; wsdBox(L[i], r, false);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(r.x + r.w - 40, r.y + 2, 38, 18); ctx.fillStyle = '#3a2a10'; ctx.font = wsdF(12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SAVE', r.x + r.w - 21, r.y + 11); ctx.fillText(String(L[i].m.year || ''), r.x + r.w / 2, r.y + r.h - 9);   // (the save mark + the year)
    }
  } finally { ctx.restore(); }
  wsdRowBar(S, wsdSvMax(L), WSD.svO);
}
function wsdRowBar(G, mx, o) {   // a shoebox row's scroll bar under it: thumb = the part of the row on show
  if (!(mx > 0)) return; const Bb = WSD_LGBAR, y = G.y + G.h + Bb.dy, tw = Math.max(Bb.min, G.w * G.w / (G.w + mx)), tx = G.x + (G.w - tw) * (o || 0) / mx;
  ctx.fillStyle = 'rgba(40,25,10,0.5)'; ctx.fillRect(G.x, y, G.w, Bb.h); ctx.fillStyle = '#fff4c9'; ctx.fillRect(tx, y, tw, Bb.h); ctx.strokeStyle = 'rgba(40,25,10,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(tx, y, tw, Bb.h);
}
function wsdSvMove(p) { const D = WSD, g = D.drag, o = Math.max(0, Math.min(wsdRowMax(g.row), g.o - (p.x - g.x))); if (g.row === 'lg') D.lgO = o; else D.svO = o; }
function wsdLgTap(pt) {
  const L = WSS.leagues, n = wsdBoxN();
  for (let i = 0; i < n; i++) if (inBtn(pt, wsdBoxRect(i))) { wsdOpenBox(L[i]); return; }
}
function wsdSvTap(pt) { const L = wsdSvList(); for (let i = 0; i < L.length; i++) if (inBtn(pt, wsdSvRect(i))) { wsdSvOpen(L[i]); return; } }
function wsdSvOpen(e) {   // read + build in slices (a slot's text is big); the loaded franchise's own slot reads the live league
  const D = WSD; if (D.busy) return; D.busy = true; let d = null, step = 0;
  chore('wsCopyLg', () => {
    if (!step++) { if (e.slot !== curSlot) { try { d = lsJson(localStorage.getItem(SLOT_KEY(e.slot))); } catch (er) { d = null; } } return true; }
    let L = null; try { L = e.slot === curSlot ? wsWorldLeague() : wsLeagueFromSave(d, e.name); } catch (er) { console.warn('workshop save box', er); }
    if (WSD) { WSD.busy = false; if (L) { L.id = 'save.' + e.slot; L.name = e.name; L.sv = e; wsdTypeEnd(); WSD.view = 'box'; WSD.Lm = e; WSD.sel = null; WSD.snapL = null; WSD.cf = null; WSD.L = L; } }
    return false;
  });
}
function wsdSvFork() {   // an edit on a save box: a stored copy first, the edit lands on it (the save is never changed)
  const D = WSD, L = D.L; if (!L || !L.sv) return L;
  const C = wsdAddLeague(JSON.parse(JSON.stringify(L.teams)), (L.sv.m.pcr ? '' : 'COACH ') + String(L.sv.m.name || '').toUpperCase().split(' ').pop() + ' (COPY)'); if (!C) return null;   // (a full shelf: no copy, no edit)
  D.Lm = WSS.leagues[WSS.leagues.length - 1]; D.L = C; return C;
}
function wsdSvEdit(pt) {   // the box view's presses that change the league
  const D = WSD; if (inBtn(pt, { x: 960, y: 100, w: 290, h: 50 }) || inBtn(pt, WSD_B.use) || inBtn(pt, WSD_B.xSave) || inBtn(pt, WSD_B.xImp)) return true;
  if (!D.sel) return false; if (inBtn(pt, WSD_B.open)) return true;
  return !!wsdRepAt(pt);
}
function wsdSpine(t, r, label) {   // a binder standing on its spine, in its team colours
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(r.x + 3, r.y + 4, r.w, r.h);
  ctx.fillStyle = t ? t.home[0] : '#e6dfcc'; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (t) { ctx.fillStyle = t.home[1]; ctx.fillRect(r.x, r.y + 20, r.w, 8); ctx.fillRect(r.x, r.y + r.h - 28, r.w, 8); }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#d8d8d8'; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h - 46, 6, 0, Math.PI * 2); ctx.fill();   // the finger hole
  ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - 10); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = t ? t.home[1] : RES.dim; ctx.font = wsdF(t ? 17 : 18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 0, r.h - 70); ctx.restore();
}
function wsdBox(m, r, active) {   // a shoebox at the back, lid off, binder spines poking out
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(r.x + 4, r.y + 6, r.w, r.h);
  if (m) for (let i = 0; i < 8; i++) { ctx.fillStyle = m.c && m.c[i] || '#999'; ctx.fillRect(r.x + 8 + i * 13.5, r.y + 4 - (i % 3) * 3, 11, 30); }
  ctx.fillStyle = m ? '#c79a62' : '#d8c3a0'; ctx.fillRect(r.x, r.y + 24, r.w, r.h - 24); ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y + 24, r.w, r.h - 24);
  ctx.fillStyle = '#5a3c1e'; ctx.font = wsdF(m ? 14 : 15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m ? m.name : 'NEW LEAGUE', r.x + r.w / 2, r.y + 58, r.w - 12);
  if (active) drawStar(r.x + r.w - 12, r.y + 32, 9, '#ffd23f', '#8a5a00', 1.5);
}
function drawWorkshop() {
  const D = WSD; if (!D) { results.screen = 'start'; return; }
  wsdLay();   // (the phone's tables in while TOUCH is on)
  const now = uiNow();
  ctx.save();
  try {
    wsdBake();
    if (D.view === 'card') wsdCardView(now); else if (D.view === 'binder') wsdBinderView(now); else if (D.view === 'box') wsdBoxView(now); else wsdDeskView(now);
    wsdTourAuto(now);
    wsdRstDel(now);   // (RESET / the trash can: // --- workshop reset and delete)
    wsdFxDraw(now);
    wsdAskDraw(); trashTipDraw(WSD.tip);
    if (D.ty) menuMoving = true;   // (the pencil's caret blinks while a field is typed in)
    menuBtn(BACK_BTN, '', RES.bright, 22, backArrow);
    menuBtn(TOUR_Q_BTN, '?', RES.bright, 26);
  } catch (e) { console.warn('workshop draw', e); } finally { ctx.restore(); }
  if (D.anim && D.anim.done) { const then = D.anim.then; wsdAnimEnd(); if (then) then(); menuMoving = true; }   // (the binder is shut: leave it, after this paint)
}
// the desk's two scrolled lists (flick scrollers, 10): the loose cards up / down on the mat (WSD.cSc), the binders sideways (WSD.bSc)
function wsdDeskScroll(now) {
  const D = WSD, M = WS_DESK.mini, B = WS_DESK.binder, mt = WS_DESK.mat, sh = WSD_T.shelf;
  if (!D.cSc) D.cSc = flickNew(); if (!D.bSc) D.bSc = flickNew();
  const rows = Math.ceil(WSS.cards.length / M.cols); flickTick(D.cSc, Math.max(0, M.y0 + (rows - 1) * M.gy + M.h + 12 - (mt.y + mt.h)), now);
  const cols = Math.ceil((WSS.teams.length + 1) / B.rows); flickTick(D.bSc, Math.max(0, B.x + cols * (B.w + B.gap) - B.gap + 10 - (sh.x + sh.w)), now);
}
function wsdCardShow(i) {   // phone: scroll the mat so card i shows (a new card / a copy flies to its spot)
  const D = WSD; if (!TOUCH || !D) return; if (!D.cSc) D.cSc = flickNew();
  const M = WS_DESK.mini, mt = WS_DESK.mat, y = M.y0 + Math.floor(i / M.cols) * M.gy, need = Math.max(0, y + M.h + 12 - (mt.y + mt.h));
  if (need > D.cSc.v || y - D.cSc.v < mt.y) { D.cSc.t = D.cSc.v = need; D.cSc.vel = 0; }
}
const WSD_LOGOS = new WeakMap();   // team -> { k, c } (its logo stamp baked once for the cover)
function wsdCover(t, r, label) {   // phone: a binder facing out: team colour, logo, abbreviation (wsdSpine's place)
  const sh = WSD_T.shelf; if (r.x > sh.x + sh.w || r.x + r.w < sh.x) return;
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(r.x + 4, r.y + 6, r.w, r.h);
  ctx.fillStyle = t ? t.home[0] : '#e6dfcc'; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = t ? t.home[1] : 'rgba(0,0,0,0.12)'; ctx.fillRect(r.x, r.y, 14, r.h);   // (the spine edge)
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
  const cx = r.x + r.w / 2 + 7, cy = r.y + 92;
  if (t && t.logo) { const k = JSON.stringify(t.logo); let L = WSD_LOGOS.get(t); if (!L || L.k !== k) { L = { k, c: wsLogoBake(t.logo, 192) }; WSD_LOGOS.set(t, L); } ctx.drawImage(L.c, cx - 56, cy - 56, 112, 112); }
  else { ctx.fillStyle = t ? t.home[1] : 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = t ? t.home[0] : '#e6dfcc'; ctx.font = wsdF(48); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t ? String(label || '?')[0] : '+', cx, cy + 2); }
  ctx.fillStyle = t ? t.home[1] : RES.dim; ctx.font = wsdF(t ? 36 : 24); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, cx, r.y + r.h - 46, r.w - 30);
}
function wsdDeskView(now) {
  const D = WSD, M = WS_DESK.mini, n = M.cols * M.rows;
  wsdCopierDraw(now);
  if (D.from && D.from !== 'start') menuBtn(WSD_B.cpMine, 'COPY MY LEAGUE', RES.bright, 17);
  menuBtn(WSD_B.imp, 'IMPORT', IN_GAME_PAPER.yellow, 26);
  const L = WSS.leagues, G = WSD_LGR, nb0 = wsdBoxN();   // the shoeboxes, scrolled sideways, + an empty one while there is room
  D.lgO = Math.min(D.lgO || 0, wsdRowMax('lg'));   // (a trashed box: the row never scrolls past its end)
  ctx.save(); try { ctx.beginPath(); ctx.rect(G.x - 4, G.y - 4, G.w + 8, G.h + 8); ctx.clip(); for (let i = 0; i < nb0; i++) { const r = wsdBoxRect(i); if (r.x + r.w >= G.x && r.x <= G.x + G.w) wsdBox(L[i], r, WSS.active === L[i].id); } } finally { ctx.restore(); }
  ctx.save(); try { if (L.length >= WS_DESK.cap.league) ctx.globalAlpha = 0.45; wsdBox(null, WSD_NEWB, false); } finally { ctx.restore(); }   // (a full shelf: greyed, a tap says why)
  wsdRowBar(G, wsdRowMax('lg'), D.lgO);
  wsdSvDraw();
  const T = WSS.teams, B = WS_DESK.binder, nb = B.cols * B.rows, t0 = D.bpg * nb;   // the binders, then one blank one after the last (on the last page only)
  const sh = TOUCH ? WSD_T.shelf : null, bk = sh ? wsdCover : wsdSpine;   // (covers facing out, scrolled sideways inside the shelf)
  if (sh) { wsdDeskScroll(now); ctx.save(); ctx.beginPath(); ctx.rect(sh.x, sh.y, sh.w, sh.h); ctx.clip(); }
  try { for (let i = 0; i < nb; i++) { const j = t0 + i; if (j > T.length) break; if (j === T.length) { bk(null, wsdBinderRect(i), 'NEW TEAM'); break; } bk(T[j], wsdBinderRect(i), T[j].abbr); } } finally { if (sh) ctx.restore(); }
  if (T.length + 1 > nb) { menuBtn(WSD_B.bpgL, '<', RES.bright, 22); menuBtn(WSD_B.bpgR, '>', RES.bright, 22); }
  const C = WSS.cards, c0 = D.pg * n;
  const mt = TOUCH ? WS_DESK.mat : null; if (mt) { ctx.save(); ctx.beginPath(); ctx.rect(mt.x + 3, mt.y + 3, mt.w - 6, mt.h - 6); ctx.clip(); }   // (phone: the cards scroll on the mat)
  try { for (let i = c0; i < Math.min(C.length, c0 + n); i++) { if (C[i] === D.hide) continue; const q = wsdSlotXY(i); if (mt && (q.y > mt.y + mt.h || q.y + M.h < mt.y)) continue; wsdMini(C[i], q.x, q.y, M.w, M.h); } } finally { if (mt) ctx.restore(); }
  if (C.length > n) { menuBtn(WSD_B.pgL, '<', RES.bright, 22); menuBtn(WSD_B.pgR, '>', RES.bright, 22); }
  if (!C.length) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = wsdF(22); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Tap NEW PLAYER to start one', WS_DESK.mat.x + WS_DESK.mat.w / 2, WS_DESK.mat.y + WS_DESK.mat.h / 2); }
  if (D.busy) { ctx.fillStyle = '#fff4c9'; ctx.font = wsdF(16); ctx.textAlign = 'center'; ctx.fillText('copying...', WS_DESK.copier.x + WS_DESK.copier.w / 2, WS_DESK.copier.y + 10); }
}

// the card editor
const WSD_E = { cx: 640, cy: 402, r0: 18, r1: 108, name: { x: 450, y: 124, w: 292, h: 42 }, num: { x: 752, y: 120, w: 84, h: 50 },
  ru: { x: 362, y: 130, w: 46, h: 300 }, sc: { x: 312, y: 452, w: 108, h: 92 }, mag: { x: 302, y: 70, w: 34, h: 34, gap: 1.6 }, sheet: { x: 990, y: 112, w: 260, h: 380 },
  dr: { x: 400, w: 480, top: 12, pad: 12, lab: 16, bw: 40, bh: 34, bhT: 44, gap: 8, cols: 3 },   // the EXTRAS drawer: one row = label + [-] value [+]; bhT = button height on touch (44+)
  stars: { dx: 206, dy: 84, gap: 30 } };   // the star row, beside the position (clear of the STAR FACTOR sticker and the pentagon's top label)
const WSD_POS = [['QB', ['QB']], ['RB', ['RB']], ['WR', ['WR']], ['TE', ['TE']], ['OL', ['OL']], ['DL', ['DL']], ['LB', ['LB']], ['K', ['K']], ['DB', ['CB', 'S']]];   // the card editor's position buttons: label -> the groups it covers
const WSD_PB = { x: 40, y: 38, w: 112, h: 62, dx: 121 };   // their row over the top of the mat
function wsdPosRect(i) { const B = WSD_PB; WSD_R.x = B.x + i * B.dx; WSD_R.y = B.y; WSD_R.w = B.w; WSD_R.h = B.h; return WSD_R; }
function wsdPosTap(p, i) {   // a group button: its first spot; DB flips CB <-> safety
  const gs = WSD_POS[i][1], g = gs.length > 1 && gs.includes(p.group) ? gs[(gs.indexOf(p.group) + 1) % gs.length] : gs.includes(p.group) ? p.group : gs[0];
  if (g !== p.group) wsdSetTag(p, WS_DESK.tagOf[g][0]);
}
const WSD_DR = [['AGE', 'age'], ['POTENTIAL', 'pot'], ['PAY', 'sal'], ['YEARS', 'yrs'], ['HAND', 'hand']].map(([lab, k], i) => ({ lab, k,
  m: { x: 0, y: 0, w: 40, h: 34, i }, p: { x: 0, y: 0, w: 40, h: 34, i }, col: i % 3, row: Math.floor(i / 3) }));
function wsdCorner(i, v) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5, r = WSD_E.r0 + (WSD_E.r1 - WSD_E.r0) * v / WS_DESK.attrMax; WSD_PT.x = WSD_E.cx + r * Math.cos(a); WSD_PT.y = WSD_E.cy + r * Math.sin(a); return WSD_PT; }
function wsdAbils(g) {   // the STAR FACTORS his position can have, F -> S -> X
  const c = wsdAbils.c || (wsdAbils.c = {}); if (c[g]) return c[g];
  const o = { F: 0, S: 1, X: 2 }; return (c[g] = Object.keys(ABIL_DEFS).filter(k => ABIL_DEFS[k].pos.includes(g)).sort((a, b) => (o[ABIL_DEFS[a].tier] || 0) - (o[ABIL_DEFS[b].tier] || 0)));
}
const wsdHtTxt = h => `${Math.floor(h / 12)}'${h % 12}"`;
// --- the card editor on a phone (phone tap job; TOUCH only, the laptop's editor is unchanged): the magnets on top, a mat to the edges, the card 1.4x
// (WSD_T.cz), STAR FACTORS (gold star + how many are on) opens the sticker sheet as a popup with the three tabs (WSD.pp 'ab'), BODY opens height /
// weight / EXTRAS as wide rows (WSD.pp 'body'), SAVE stays, the rest sits in the OPTIONS fan (optFan, 10).
function wsdCardMatDraw() {
  const D = WSD, M = WSD_T.cmat, dk = darkOn();
  if (!D.matP || D.matP._dk !== dk) { if (D.matP) try { freeCanvas(D.matP); } catch (e) {} D.matP = ctxBake(M.x - 2, M.y - 2, M.w + 12, M.h + 14, () => wsdMatPaint(M)); D.matP._dk = dk; }
  const b = D.matP; ctx.drawImage(b, b._x, b._y, b._w, b._h);
}
const WSD_OPT = [{ k: 'face', label: 'EDIT FACE' }, { k: 'copy', label: 'COPY' }, { k: 'rst', label: 'RESET' }, { k: 'exp', label: 'EXPORT' }, { k: 'cimp', label: 'IMPORT' }];
const WSD_OPT_T = WSD_OPT.concat([{ k: 'out', label: 'TAKE OUT', bg: IN_GAME_PAPER.red }]);
const wsdOptItems = () => WSD.ed && WSD.ed.team ? WSD_OPT_T : WSD_OPT;
const WSD_BODY = [['HEIGHT', 'ht'], ['WEIGHT', 'wt'], ['AGE', 'age'], ['POTENTIAL', 'pot'], ['PAY', 'sal'], ['YEARS', 'yrs'], ['HAND', 'hand']];
const WSD_BODY_R = WSD_BODY.map(() => ({ m: { x: 0, y: 0, w: 0, h: 0 }, p: { x: 0, y: 0, w: 0, h: 0 } }));
function wsdBodyRow(i) { const B = WSD_T.bodyP, r = WSD_BODY_R[i], y = B.y + B.top + i * B.row; r.p.w = r.m.w = B.bw; r.p.h = r.m.h = B.bh; r.p.x = B.x + B.w - B.bw - 24; r.m.x = r.p.x - B.bw - 230; r.m.y = r.p.y = y; return r; }
function wsdBodyCan(p, k, s) { const W_ = WS_DESK; return k === 'ht' ? (s < 0 ? p.ht > W_.ht[0] : p.ht < W_.ht[1]) : k === 'wt' ? (s < 0 ? p.wt > W_.wt[0] : p.wt < W_.wt[1]) : wsdCanStep(p, k, s); }
function wsdBodyStep(p, i, s) {
  const k = WSD_BODY[i][1], W_ = WS_DESK; if (!wsdBodyCan(p, k, s)) return;
  if (k === 'ht') p.ht = Math.max(W_.ht[0], Math.min(W_.ht[1], p.ht + s)); else if (k === 'wt') p.wt = Math.max(W_.wt[0], Math.min(W_.wt[1], p.wt + 5 * s)); else wsdStep(p, k, s);
  wsdSnd('click', 0.3);
}
const WSD_TAB_R = [0, 1, 2].map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
function wsdAbTab(i) { const S = WSD_E.sheet, g = 8, r = WSD_TAB_R[i]; r.w = (S.w - 2 * g) / 3; r.h = WSD_T.tabH; r.x = S.x + i * (r.w + g); r.y = WSD_T.tabY; return r; }
function wsdCardPhone(p, now) {
  const D = WSD, P = WSD_T;
  menuBtn(P.star, '', IN_GAME_PAPER.yellow, 26);
  drawStar(P.star.x + 56, P.star.y + P.star.h / 2, 30, p.ability ? '#ffd23f' : '#f6ecb0', '#8a5a00', 2);
  ctx.fillStyle = '#5a3c00'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = wsdF(28); ctx.fillText('STAR FACTORS', P.star.x + 100, P.star.y + 36, P.star.w - 120);
  ctx.font = wsdF(20); ctx.fillText(p.ability && ABIL_DEFS[p.ability] ? '1 ON: ' + ABIL_DEFS[p.ability].name : 'NONE ON YET', P.star.x + 100, P.star.y + 74, P.star.w - 120);
  menuBtn(P.body, `${wsdHtTxt(p.ht)}  ${p.wt} LB  + EXTRAS`, RES.bright, 24);
  menuBtn(P.save, 'SAVE', IN_GAME_PAPER.go, 30);
  optFan('wsCard', P.opt, wsdOptItems());
  if (D.pp === 'ab') {   // the sticker sheet, full height, its tabs across the top
    ctx.fillStyle = 'rgba(20,14,6,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
    for (let i = 0; i < WSD_ABC.length; i++) menuBtn(wsdAbTab(i), WSD_ABC[i][1], i === D.abPg % WSD_ABC.length ? IN_GAME_PAPER.yellow : RES.bright, 24);
    wsdSheet(p, now);
  } else if (D.pp === 'body') {   // height, weight and the extras as wide rows
    const B = P.bodyP; ctx.fillStyle = 'rgba(20,14,6,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
    ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(B.x + 5, B.y + 6, B.w, B.h); ctx.fillStyle = '#fbf3d9'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = '#c9b27c'; ctx.lineWidth = 1.5; ctx.strokeRect(B.x, B.y, B.w, B.h);
    ctx.fillStyle = '#8a5a00'; ctx.font = wsdF(30); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('BODY + EXTRAS', B.x + 30, B.y + 46);
    menuBtn(P.done, 'DONE', IN_GAME_PAPER.go, 26);
    for (let i = 0; i < WSD_BODY.length; i++) {
      const [lab, k] = WSD_BODY[i], r = wsdBodyRow(i), cy = r.m.y + r.m.h / 2;
      ctx.fillStyle = RES.line; ctx.font = wsdF(26); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lab, B.x + 30, cy);
      ctx.save(); if (!wsdBodyCan(p, k, -1)) ctx.globalAlpha = 0.35; menuBtn(r.m, '-', RES.bright, 36); ctx.restore();
      ctx.save(); if (!wsdBodyCan(p, k, 1)) ctx.globalAlpha = 0.35; menuBtn(r.p, '+', RES.bright, 36); ctx.restore();
      ctx.fillStyle = '#3a3a3a'; ctx.font = wsdF(28); ctx.textAlign = 'center'; ctx.fillText(k === 'ht' ? wsdHtTxt(p.ht) : k === 'wt' ? `${p.wt} LB` : wsdDrawerVal(p, k), (r.m.x + r.m.w + r.p.x) / 2, cy, r.p.x - r.m.x - r.m.w - 10);
    }
  }
}
function wsdCardDown0Off(pt) { const s0 = WSD_E.sheet; WSD_E.sheet = WSD_R_OFF; try { wsdCardDown0(pt); } finally { WSD_E.sheet = s0; } }   // (the laptop's handler, with the hidden sheet out of its way)
const WSD_R_OFF = { x: -9999, y: -9999, w: 0, h: 0 };
function wsdCardAct(k) {   // a phone button / fan pick = the laptop button's own code
  const r = k === 'rst' ? WSD_RD.rst.card : WSD_B[k]; if (!r) return;
  const c = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  if (k === 'rst') { WSD.rstFan = true; try { wsdRstDelDown(c); wsdRstDelDown(c); } finally { WSD.rstFan = false; } return; }   // (picking RESET in the fan is the second tap: the fan was the first)
  wsdCardDown0Off(c);
}
function wsdCardDown(pt) {
  if (!TOUCH) return wsdCardDown0(pt);
  const D = WSD, P = WSD_T, p = D.ed.p;
  if (D.pp === 'ab') {
    for (let i = 0; i < WSD_ABC.length; i++) if (inBtn(pt, wsdAbTab(i))) { D.abPg = i; D.abSc = null; wsdSnd('flip', 0.4); return; }
    if (wsdAbIn(pt)) { if (!D.abSc) D.abSc = flickNew(); flickDown(D.abSc, pt.y); D.drag = { k: 'abs' }; return; }
    if (!inBtn(pt, WSD_E.sheet)) D.pp = null; return;   // (a tap outside closes it)
  }
  if (D.pp === 'body') {
    if (inBtn(pt, P.done) || !inBtn(pt, P.bodyP)) { D.pp = null; return; }
    for (let i = 0; i < WSD_BODY.length; i++) { const r = wsdBodyRow(i); if (inBtn(pt, r.m)) { wsdBodyStep(p, i, -1); return; } if (inBtn(pt, r.p)) { wsdBodyStep(p, i, 1); return; } }
    return;
  }
  const f = optFanClick('wsCard', pt, P.opt, wsdOptItems());
  if (f) { if (f !== 'open' && f !== 'close') wsdCardAct(f); return; }
  if (pt.y < P.cmat.y) return wsdCardDown0Off(pt);   // (the magnets: screen units)
  if (inBtn(pt, P.star)) { D.pp = 'ab'; D.abSc = null; wsdTypeEnd(); wsdSnd('flip', 0.4); return; }
  if (inBtn(pt, P.body)) { D.pp = 'body'; wsdTypeEnd(); return; }
  if (inBtn(pt, P.save)) { wsdCardAct('save'); return; }
  const q = wsdCzIn(pt), C = WS_DESK.card, E = WSD_E, m = 20;   // the card: its own units
  if (q.x < C.x - m || q.x > C.x + C.w + m || q.y < C.y - m || q.y > C.y + C.h + m || inBtn(q, E.ru) || inBtn(q, E.sc)) return;
  D.drag = null; wsdCardDown0Off({ x: q.x, y: q.y }); if (D.drag) D.drag.cz = true;
}
function wsdCardFace(p, now) {   // the card itself: nameplate, number, face, stars, sticker, the pentagon (drawn 1.4x on a phone: wsdCardView)
  const D = WSD, E = WSD_E, C = WS_DESK.card;
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(C.x + 6, C.y + 8, C.w, C.h);   // the card
  ctx.fillStyle = RES.bright; ctx.fillRect(C.x, C.y, C.w, C.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(C.x, C.y, C.w, C.h);
  ctx.fillStyle = WS_DESK.gcol[p.group]; ctx.fillRect(C.x, C.y, C.w, 6);
  const T = D.ty, typing = k => T && T.r && T.r.x === k.x && T.r.y === k.y;   // nameplate + number
  for (const [r, v] of [[E.name, p.name], [E.num, p.num]]) {
    ctx.fillStyle = typing(r) ? '#fff9db' : '#f3eedf'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#3a3a3a'; ctx.font = wsdF(r === E.num ? 30 : 24); ctx.textAlign = r === E.num ? 'center' : 'left'; ctx.textBaseline = 'middle';
    const tx = r === E.num ? r.x + r.w / 2 : r.x + 10; ctx.fillText(v, tx, r.y + r.h / 2 + 1, r.w - 16);
    if (typing(r) && Math.floor(now / 450) % 2 === 0) { const w = Math.min(ctx.measureText(v).width, r.w - 16); ctx.fillRect(r === E.num ? tx + w / 2 + 2 : tx + w + 2, r.y + 9, 2.5, r.h - 18); }
  }
  if (p.face) drawAvatar(p.face, C.x + 72, C.y + 120, 50);
  ctx.textAlign = 'left'; ctx.fillStyle = RES.line; ctx.font = wsdF(20); ctx.fillText(p.tag, C.x + 140, C.y + 88);
  ctx.font = wsdF(15); ctx.fillStyle = RES.dim; ctx.fillText(`AGE ${p.age}   ${wsdHtTxt(p.ht)}   ${p.wt} LB`, C.x + 140, C.y + 114);
  for (let i = 0; i < 5; i++) { const x = C.x + E.stars.dx + i * E.stars.gap, y = C.y + E.stars.dy; drawStar(x, y, 11, i + 1 <= p.stars ? '#ffd23f' : i + 0.5 <= p.stars ? '#ffeaa0' : 'rgba(0,0,0,0.05)', '#8a5a00', 1.5);
    if (i + 0.5 <= p.potential && i + 0.5 > p.stars) { ctx.strokeStyle = '#3f8a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.stroke(); } }   // (green rings = room to grow)
  if (p.ability && ABIL_DEFS[p.ability]) { drawStar(C.x + C.w - 34, C.y + 92, 22, '#ffd23f', '#8a5a00', 2); ctx.fillStyle = '#8a5a00'; ctx.font = wsdF(12); ctx.textAlign = 'center'; ctx.fillText(ABIL_DEFS[p.ability].name, C.x + C.w - 34, C.y + 128, 110); }
  const A = ATTRS[p.group];   // the pentagon: drag a corner, or tap its number
  ctx.strokeStyle = 'rgba(34,48,90,0.18)'; ctx.lineWidth = 1;
  for (let lv = 5; lv <= WS_DESK.attrMax; lv += 5) { ctx.beginPath(); for (let i = 0; i < 5; i++) { const q = wsdCorner(i, lv); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } ctx.closePath(); ctx.stroke(); }
  ctx.beginPath(); for (let i = 0; i < 5; i++) { const q = wsdCorner(i, p.raw[A[i]]); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } ctx.closePath();
  ctx.fillStyle = 'rgba(46,134,193,0.28)'; ctx.fill(); ctx.strokeStyle = '#2e86c1'; ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = A[i], v = p.raw[a], q = wsdCorner(i, v), hx = q.x, hy = q.y, lk = v >= wsdMax(p, a);
    ctx.fillStyle = D.drag && D.drag.k === 'attr' && D.drag.i === i ? '#ffd23f' : '#2e86c1'; ctx.beginPath(); ctx.arc(hx, hy, TOUCH ? 11 : 7, 0, Math.PI * 2); ctx.fill();
    const L = wsdCorner(i, WS_DESK.attrMax + 4.5), lx = L.x, ly = L.y;
    ctx.fillStyle = T && T.ai === i ? '#c0392b' : RES.line; ctx.font = wsdF(TOUCH ? WSD_T.attrF : 19); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(T && T.ai === i ? T.get() + (Math.floor(now / 450) % 2 ? '' : '|') : v, lx, ly - (TOUCH ? 12 : 9));
    ctx.fillStyle = RES.dim; ctx.font = wsdF(TOUCH ? WSD_T.attrNameF : 12); ctx.fillText(a.toUpperCase(), lx, ly + (TOUCH ? 16 : 9));
    if (lk) { ctx.fillStyle = '#7a6a3a'; ctx.fillRect(lx + 18, ly - 14, 12, 10); ctx.strokeStyle = '#7a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx + 24, ly - 15, 4, Math.PI, 0); ctx.stroke(); }   // (the padlock: at the cap)
  }
}
function wsdCardView(now) {
  const D = WSD, p = D.ed && D.ed.p; if (!p) { D.view = 'desk'; return; }
  const E = WSD_E;
  for (let i = 0; i < WSD_POS.length; i++) {   // the position buttons (one a group: OL / DL / LB / DB stand for every spot in them)
    const [lab, gs] = WSD_POS[i], r = wsdPosRect(i), on = gs.includes(p.group), y = r.y - (on ? 4 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(r.x + 3, y + 4, r.w, r.h);
    ctx.fillStyle = WS_DESK.gcol[gs[0]]; ctx.fillRect(r.x, y, r.w, r.h); if (on) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.strokeRect(r.x, y, r.w, r.h); }
    ctx.fillStyle = '#ffffff'; ctx.font = wsdF(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, r.x + r.w / 2, y + r.h / 2 + (on && gs.length > 1 ? -7 : 1));
    if (on && gs.length > 1) { ctx.font = wsdF(12); ctx.fillText(p.tag, r.x + r.w / 2, y + r.h - 11); }   // (DB: which one, CB or a safety; tap again to switch)
  }
  const T = D.ty;
  if (TOUCH) { const Z = WSD_T.cz; wsdCardMatDraw(); ctx.save(); try { ctx.translate(Z.ox, Z.oy); ctx.scale(Z.k, Z.k); wsdCardFace(p, now); } finally { ctx.restore(); } }   // (the card 1.4x on its own mat; hits map back: wsdCzIn)
  else wsdCardFace(p, now);
  if (!TOUCH) {   // (a phone sets height / weight in the BODY popup: wsdBodyPop)
  wsdRulerDraw(E.ru, WS_DESK.ht, p.ht, T && T.k === 'ht' ? T.get() + '|' : wsdHtTxt(p.ht));
  wsdScaleDraw(E.sc, WS_DESK.wt, p.wt, T && T.k === 'wt' ? T.get() + '|' : `${p.wt} lb`);
  }
  if (TOUCH) { wsdCardPhone(p, now); return; }
  wsdSheet(p, now);
  menuBtn(WSD_B.extras, D.dr ? 'CLOSE' : 'EXTRAS', IN_GAME_PAPER.yellow, 26); menuBtn(WSD_B.save, 'SAVE', IN_GAME_PAPER.go, 30);
  menuBtn(WSD_B.face, 'EDIT\nFACE', RES.bright, 20); menuBtn(WSD_B.exp, 'EXPORT', RES.bright, 20); menuBtn(WSD_B.cimp, 'IMPORT', IN_GAME_PAPER.yellow, 20); menuBtn(WSD_B.copy, 'COPY', RES.bright, 20);
  if (D.ed.team) menuBtn(WSD_B.out, 'TAKE\nOUT', IN_GAME_PAPER.red, 20);
  wsdDrawer(p, now);
}
// the height ruler and the bathroom scale (the card editor; Career NEW PLAYER's BUILD page): R / S = the rect, [lo, hi] = the range it shows, v = the mark, txt = its label
function wsdRulerDraw(R, [h0, h1], v, txt) {
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(R.x + 3, R.y + 4, R.w, R.h); ctx.fillStyle = '#e9d38a'; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.strokeStyle = '#8a7330'; ctx.lineWidth = 1.5; ctx.strokeRect(R.x, R.y, R.w, R.h);
  ctx.strokeStyle = '#5a4a20'; ctx.lineWidth = 1;
  for (let h = h0; h <= h1; h++) { const y = R.y + R.h - (h - h0) / (h1 - h0) * R.h; ctx.beginPath(); ctx.moveTo(R.x + R.w, y); ctx.lineTo(R.x + R.w - (h % 12 ? (h % 2 ? 6 : 10) : 18), y); ctx.stroke(); }
  const hy = R.y + R.h - (v - h0) / (h1 - h0) * R.h; ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(R.x - 2, hy); ctx.lineTo(R.x - 14, hy - 8); ctx.lineTo(R.x - 14, hy + 8); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(R.x + 14, R.y + R.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#5a4a20'; ctx.font = wsdF(TOUCH ? WSD_T.valF : 16); ctx.textAlign = 'center'; ctx.fillText(txt, 0, 0, R.h - 10); ctx.restore();
}
function wsdScaleDraw(S, [w0, w1], v, txt) {
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; wsdRR(S.x + 3, S.y + 4, S.w, S.h, 12); ctx.fill(); ctx.fillStyle = '#e4e6e1'; wsdRR(S.x, S.y, S.w, S.h, 12); ctx.fill(); ctx.strokeStyle = '#7b7e79'; ctx.lineWidth = 2; ctx.stroke();
  const dx = S.x + S.w / 2, dy = S.y + 40; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(dx, dy, 28, Math.PI, 0); ctx.fill(); ctx.stroke();
  const wa = Math.PI + (v - w0) / (w1 - w0) * Math.PI; ctx.strokeStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 24 * Math.cos(wa), dy + 24 * Math.sin(wa)); ctx.stroke();
  ctx.fillStyle = '#3a3a3a'; ctx.font = wsdF(TOUCH ? WSD_T.valF : 16); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, dx, S.y + S.h - (TOUCH ? 20 : 18), S.w - 8);
}
const wsdRulerAt = (R, [h0, h1], y) => Math.max(h0, Math.min(h1, Math.round(h0 + (R.y + R.h - y) / R.h * (h1 - h0))));   // (the mark a drag at y gives)
const wsdScaleAt = (S, [w0, w1], x) => Math.max(w0, Math.min(w1, Math.round(w0 + (x - S.x) / S.w * (w1 - w0))));
const WSD_ABC = [['X', 'STAR FACTORS'], ['S', 'ABILITIES'], ['F', 'FITS']];   // the sticker sheet's categories (WSD.abPg = which one), flipped by the arrows under it
const WSD_AB = { get row() { return TOUCH ? WSD_T.abRow : 40; }, head: 46, top: () => WSD_E.sheet.y + WSD_AB.head, ease: 14 };
// phone sizes in the workshop (TOUCH only; a laptop keeps the old ones). abRow / abFont / abStar = sticker rows 2x, arrows = the category arrows 2x,
// attrF / attrNameF = the pentagon's numbers / names, corner / labW / labH = finger-sized hit areas (px radius / half sizes), valF = height / weight readouts, titleF = the card's title
const WSD_T = { abRow: 80, abFont: 26, abStar: 22, abTitle: 26, arrL: { x: 990, y: 494, w: 104, h: 62 }, arrR: { x: 1146, y: 494, w: 104, h: 62 }, arrL0: { x: 990, y: 496, w: 84, h: 56 }, arrR0: { x: 1166, y: 496, w: 84, h: 56 },
  attrF: 24, attrNameF: 13, corner: 46, labW: 46, labH: 38, valF: 26, titleF: 34,   // (attrF / attrNameF are drawn 1.4x with the card zone now)
  // the card editor: magnets on top, a mat to the edges, the card drawn cz.k x (cz = its transform; hits map back through wsdCzIn),
  // STAR FACTORS / BODY buttons on the right (each opens a popup: the sticker sheet = pop + tabs, height / weight / extras = bodyP rows), SAVE + OPTIONS
  pb: { x: 40, y: 6, w: 112, h: 70, dx: 121 }, cmat: { x: 12, y: 84, w: 1256, h: 630 }, cz: { k: 1.4, ox: -462, oy: -67 },
  star: { x: 770, y: 100, w: 480, h: 104 }, body: { x: 770, y: 218, w: 480, h: 90 }, save: { x: 770, y: 620, w: 260, h: 84 }, opt: { x: 1050, y: 620, w: 200, h: 84 },
  pop: { x: 200, y: 100, w: 880, h: 606 }, tabY: 12, tabH: 80, bodyP: { x: 210, y: 12, w: 860, h: 696, top: 92, row: 84, bw: 120, bh: 72 }, done: { x: 820, y: 26, w: 230, h: 60 },
  // the desk: loose cards 4 a row, scrolled up / down on the mat (one 'page' = all: rows 99); binders = covers in 2 rows scrolled sideways (cols 99)
  dmat: { x: 290, y: 112, w: 650, h: 500 }, mini: { w: 150, h: 204, gx: 160, gy: 226, cols: 4, rows: 99, x0: 300, y0: 128 },
  binder: { x: 960, y: 112, w: 150, h: 236, gap: 10, cols: 99, rows: 2, rowGap: 26 }, shelf: { x: 950, y: 104, w: 325, h: 512 }, stack: { x: 66, y: 392, w: 150, h: 196 },
  cpStock: { x: 36, y: 202, w: 230, h: 80 }, cpMine: { x: 36, y: 290, w: 230, h: 80 },
  tray: { n: 999, x: 132, dx: 108, y: 586, w: 95, h: 130, x0: 124, x1: 690 }, pgH: 492,
  // the logo stamp's buttons and swatches: three 36 px rows that end above the shorter phone page (pgH); the stamp itself shrinks to the page in wsdLogoBox
  lgb: [{ x: 860, y: 462, w: 50, h: 36 }, { x: 920, y: 462, w: 50, h: 36 }, { x: 860, y: 503, w: 250, h: 36 }, { x: 860, y: 544, w: 250, h: 36 }, { x: 980, y: 462, w: 130, h: 36 }],
  lgSw: [{ k: 'lg1', lab: 'LOGO', x: 1130, y: 503, w: 100, h: 36 }, { k: 'lg2', lab: 'LETTERS', x: 1130, y: 544, w: 100, h: 36 }] };   // (tray: the sleeves page's loose cards, scrolled sideways; pgH = the sleeve pages' height over it)
// the phone tables go into the workshop's own tables while TOUCH is on (the laptop's are kept and put back), so every reader keeps one rect
const WSD_LAY = { on: null, keep: null };
function wsdLay() {
  if (WSD_LAY.on === TOUCH) return;
  const P = WSD_T, T = [[WS_DESK, 'mini', P.mini], [WS_DESK, 'binder', P.binder], [WS_DESK, 'mat', P.dmat], [WS_DESK, 'stack', P.stack], [WSD_B, 'cpStock', P.cpStock], [WSD_B, 'cpMine', P.cpMine], [WSD_PB, null, P.pb], [WSD_E, 'sheet', P.pop], [WSD_LGB, null, P.lgb], [WSD_CP2, 'lgSw', P.lgSw]];
  if (!WSD_LAY.keep) WSD_LAY.keep = T.map(([o, k]) => JSON.parse(JSON.stringify(k ? o[k] : o))).concat([JSON.parse(JSON.stringify(WSD_TRAY)), WSD_PG.l.h]);
  T.forEach(([o, k, ph], i) => Object.assign(k ? o[k] : o, TOUCH ? ph : WSD_LAY.keep[i]));
  Object.assign(WSD_TRAY, TOUCH ? P.tray : WSD_LAY.keep[T.length]); WSD_PG.l.h = WSD_PG.r.h = TOUCH ? P.pgH : WSD_LAY.keep[T.length + 1];
  WSD_LAY.on = TOUCH; if (WSD && WSD.bg) { try { freeCanvas(WSD.bg); } catch (e) {} WSD.bg = null; }   // (the desk is baked again with the new mat / stack)
}
function wsdCzIn(pt) { const Z = WSD_T.cz; WSD_PT.x = (pt.x - Z.ox) / Z.k; WSD_PT.y = (pt.y - Z.oy) / Z.k; return WSD_PT; }   // (screen -> the card zone's own units)
function wsdCzR(r) { const Z = WSD_T.cz; return TOUCH ? { x: r.x * Z.k + Z.ox, y: r.y * Z.k + Z.oy, w: r.w * Z.k, h: r.h * Z.k } : r; }   // (a card-zone rect on screen: the tours)
const wsdInR = (pt, r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
const wsdDeskVis = (pt, k) => !TOUCH || wsdInR(pt, k === 'b' ? WSD_T.shelf : k === 't' ? { x: WSD_TRAY.x0, y: WSD_TRAY.y - 6, w: WSD_TRAY.x1 - WSD_TRAY.x0, h: H } : WS_DESK.mat);   // (a scrolled item counts only where it shows)
const wsdAbList = p => wsdAbils(p.group).filter(k => ABIL_DEFS[k].tier === WSD_ABC[WSD.abPg % WSD_ABC.length][0]);
const wsdAbIn = pt => { const S = WSD_E.sheet; return pt.x >= S.x && pt.x <= S.x + S.w && pt.y >= WSD_AB.top() && pt.y <= S.y + S.h; };
const wsdAbY = i => WSD_AB.top() + i * WSD_AB.row + WSD_AB.row / 2 - (WSD.abSc ? WSD.abSc.v : 0);
function wsdSheet(p, now) {   // the sticker sheet: one category a page, peel one onto the card, tap it again to peel it off; the list scrolls
  const D = WSD, S = WSD_E.sheet, L = wsdAbList(p), [tier, title] = WSD_ABC[D.abPg % WSD_ABC.length], top = WSD_AB.top(), vh = S.y + S.h - top - 4;
  if (!D.abSc) D.abSc = flickNew();
  const mx = Math.max(0, L.length * WSD_AB.row - vh), sc = D.abSc; flickTick(sc, mx, now, WSD_AB.ease);   // (the shared flick scroller, 10)
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(S.x + 4, S.y + 5, S.w, S.h); ctx.fillStyle = '#fbf3d9'; ctx.fillRect(S.x, S.y, S.w, S.h); ctx.strokeStyle = '#c9b27c'; ctx.lineWidth = 1.5; ctx.strokeRect(S.x, S.y, S.w, S.h);
  drawStar(S.x + 22, S.y + 23, tier === 'X' ? 12 : 10, tier === 'X' ? '#ffd23f' : tier === 'S' ? '#ffe27a' : '#f6ecb0', '#8a5a00', 1.5); ctx.fillStyle = '#8a5a00'; ctx.font = wsdF(TOUCH ? WSD_T.abTitle : 18); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(title, S.x + 40, S.y + 23, S.w - 50);
  ctx.save();
  try {
    ctx.beginPath(); ctx.rect(S.x, top, S.w, vh); ctx.clip();
    for (let i = 0; i < L.length; i++) {
      const k = L[i], dd = ABIL_DEFS[k], y = wsdAbY(i), on = p.ability === k; if (y < top - WSD_AB.row || y > top + vh + WSD_AB.row) continue;
      const sr = TOUCH ? WSD_T.abStar : 14;
      if (on) { ctx.strokeStyle = '#c9b27c'; ctx.setLineDash([4, 3]); ctx.strokeRect(S.x + 25 - sr - 1, y - sr - 1, 2 * sr + 2, 2 * sr + 2); ctx.setLineDash([]); }   // (the peeled spot)
      else drawStar(S.x + 25, y, tier === 'X' ? sr : sr - 2, tier === 'X' ? '#ffd23f' : tier === 'S' ? '#ffe27a' : '#f6ecb0', '#8a5a00', 1.5);
      ctx.fillStyle = on ? '#b07a10' : RES.line; ctx.font = wsdF(TOUCH ? WSD_T.abFont : 16); ctx.textAlign = 'left'; ctx.fillText(dd.name, S.x + (TOUCH ? 54 : 48), y, S.w - (TOUCH ? 64 : 60));
    }
    if (!L.length) { ctx.fillStyle = RES.dim; ctx.font = wsdF(14); ctx.textAlign = 'center'; ctx.fillText('None for this position', S.x + S.w / 2, top + 40); }
  } finally { ctx.restore(); }
  if (mx > 0) { const th = Math.max(30, vh * vh / (vh + mx)), ty = top + (vh - th) * sc.v / mx; ctx.fillStyle = 'rgba(60,60,60,0.35)'; ctx.fillRect(S.x + S.w - 6, ty, 4, th); }   // (the scroll thumb)
  if (TOUCH) return;   // (the popup has tabs across the top instead of the arrows: wsdCardPhone)
  Object.assign(WSD_B.abL, TOUCH ? WSD_T.arrL : WSD_T.arrL0); Object.assign(WSD_B.abR, TOUCH ? WSD_T.arrR : WSD_T.arrR0);   // (twice the size on a phone; the hit test reads the same rects)
  menuBtn(WSD_B.abL, '<', RES.bright, TOUCH ? 40 : 26); menuBtn(WSD_B.abR, '>', RES.bright, TOUCH ? 40 : 26);
  ctx.fillStyle = RES.line; ctx.font = wsdF(14); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${D.abPg % WSD_ABC.length + 1} / ${WSD_ABC.length}`, (WSD_B.abL.x + WSD_B.abL.w + WSD_B.abR.x) / 2, WSD_B.abL.y + WSD_B.abL.h / 2);
}
function wsdDrawerVal(p, k) { return k === 'age' ? String(p.age) : k === 'pot' ? `${p.potential} *` : k === 'sal' ? `$${p.salary}M` : k === 'yrs' ? `${p.years} YR` : p.hand === 'L' ? 'LEFT' : 'RIGHT'; }
function wsdCanStep(p, k, s) {   // false = that - / + can do nothing (drawn greyed)
  const W_ = WS_DESK, lim = (v, r) => s < 0 ? v > r[0] : v < r[1];
  return k === 'age' ? lim(p.age, W_.age) : k === 'pot' ? (s < 0 ? p.potential > p.stars : p.potential < 5) : k === 'sal' ? lim(p.salary, W_.sal) : k === 'yrs' ? lim(p.years, W_.yrs) : true;
}
function wsdTinyBtn(b, plus, off) {   // the drawer's - / + (plain pencilled boxes: too small for a button material); off = greyed
  ctx.globalAlpha = off ? 0.35 : 1; ctx.fillStyle = RES.bright; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 1.5; ctx.strokeRect(b.x, b.y, b.w, b.h);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 8, cy); ctx.lineTo(cx + 8, cy); if (plus) { ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 8); } ctx.stroke(); ctx.globalAlpha = 1;
}
function wsdDrH() { const R = WSD_E.dr, bh = TOUCH ? R.bhT : R.bh; return R.top + R.pad + 2 * (R.lab + bh + R.gap); }   // the drawer's height (2 rows of 3)
function wsdDrawer(p, now) {   // the extras drawer slides out under the card
  const D = WSD, C = WS_DESK.card, k0 = wsdK(D.drT, now, WS_DESK.drawerT), k = D.dr ? wsdEase(k0) : 1 - wsdEase(k0);
  if (k0 < 1) menuMoving = true; if (k <= 0.01) return;
  const R = WSD_E.dr, x = R.x, w = R.w, h = wsdDrH(), y = C.y + C.h - 10, bh = TOUCH ? R.bhT : R.bh, cw = (w - 16) / R.cols;
  ctx.save();
  try {
    ctx.beginPath(); ctx.rect(x - 6, y, w + 20, h * k + 12); ctx.clip();
    const yy = y - h + h * k;
    ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(x + 4, yy + 6, w, h); ctx.fillStyle = '#b98a56'; ctx.fillRect(x, yy, w, h); ctx.strokeStyle = '#6e4a24'; ctx.lineWidth = 2; ctx.strokeRect(x, yy, w, h);
    ctx.fillStyle = '#f3eedf'; ctx.fillRect(x + 8, yy + 8, w - 16, h - 16);
    for (const r of WSD_DR) {
      const cx = x + 8 + r.col * cw + 6, ry = yy + R.top + r.row * (R.lab + bh + R.gap), bw = R.bw, by = ry + R.lab;
      ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(r.lab, cx, ry + R.lab / 2);
      r.m.x = cx; r.m.y = by; r.p.x = cx + cw - 12 - bw; r.p.y = by; r.m.w = r.p.w = bw; r.m.h = r.p.h = bh;
      wsdTinyBtn(r.m, false, !wsdCanStep(p, r.k, -1)); wsdTinyBtn(r.p, true, !wsdCanStep(p, r.k, 1));
      ctx.fillStyle = RES.line; ctx.font = wsdF(16); ctx.textAlign = 'center'; ctx.fillText(wsdDrawerVal(p, r.k), (r.m.x + bw + r.p.x) / 2, by + bh / 2 + 1, r.p.x - r.m.x - bw - 6);
    }
  } finally { ctx.restore(); }
}

// the binder: COVER (identity + logo stamp) / SLEEVES (offense left, defense right, kicker pocket)
const WSD_PG = { l: { x: 40, y: 92, w: 590, h: 530 }, r: { x: 650, y: 92, w: 590, h: 530 } };
const WSD_FLD = [['city', 'CITY', 14], ['nick', 'NICKNAME', 14], ['abbr', 'ABBR', 4], ['ez', 'END ZONE', 14]];
function wsdCol(t, k) { return k === 'helmet' ? t.helmet : k === 'home0' ? t.home[0] : k === 'home1' ? t.home[1] : k === 'away0' ? t.away[0] : k === 'away1' ? t.away[1] : k === 'alt1' ? t.alt[1] : k === 'alt2' ? t.alt[2] : k === 'lg1' ? (t.logo && t.logo.c1) : (t.logo && t.logo.c2); }
function wsdColSet(t, k, c) {
  if (k === 'helmet') t.helmet = c; else if (k === 'home0') t.home[0] = c; else if (k === 'home1') t.home[1] = c; else if (k === 'away0') t.away[0] = c; else if (k === 'away1') t.away[1] = c;
  else if (k === 'alt1') t.alt[1] = c; else if (k === 'alt2') t.alt[2] = c; else { wsdLogoOn(t); if (k === 'lg1') t.logo.c1 = c; else t.logo.c2 = c; }
  WSD.lv++;
}
function wsdLogoOn(t) { if (!t.logo) t.logo = { shape: 'shield', text: (t.nick || t.city || 'P')[0], c1: t.home[0], c2: t.home[1] }; WSD.lv++; }
const WSD_SC = { left: 12, top: 30, bot: 8, pw: 142, ph: 188, sw: 132, sh: 176, cols: 4, ease: 14, wheel: 1, shake: 0.35, shakePx: 7, newTag: ['WR', 'CB'] };   // the sleeve pages: grid pitch, sleeve size, scroll ease (per s), shake on a full side
const wsdSideOf = g => g === 'DL' || g === 'LB' || g === 'CB' || g === 'S' ? 1 : 0;   // 0 = OFFENSE page (the kicker too), 1 = DEFENSE
function wsdSideN(t, s) { let n = 0, k = 0; for (const p of t.roster) if (wsdSideOf(p.group) === s) { if (p.group === 'K' && !k++) continue; n++; } return n; }   // men on that side (the first kicker has his own pocket: he doesn't count)
function wsdSleeves(t) {   // every sleeve: [group, 0, player or null, side, n (place on its page), kind 'man' | 'add']; no sleeve is tied to a position: his men in position order, then one NEW CARD sleeve
  const out = [], n = [0, 0], ord = WSD_ORD;
  const L = t.roster.slice().sort((a, b) => (ord[a.group] ?? 50) - (ord[b.group] ?? 50));   // (a stable sort: roster order inside a position)
  for (const p of L) { const sd = wsdSideOf(p.group); out.push([p.group, 0, p, sd, n[sd]++, 'man']); }
  for (let sd = 0; sd < 2; sd++) if (wsdSideN(t, sd) < WS_DESK.sideMax) out.push([WSD_SC.newTag[sd], 0, null, sd, n[sd]++, 'add']);
  return out;
}
const WSD_ORD = { QB: 0, RB: 1, WR: 2, TE: 3, OL: 4, K: 5, DL: 6, LB: 7, CB: 8, S: 9 };   // the page order by position
function wsdNeeds(t, sd) {   // what a legal team still lacks on that side ('' = nothing): the red note over the page
  const have = {}; for (const p of t.roster) have[p.group] = (have[p.group] || 0) + 1;
  const need = WS_DESK.sleeves.concat([['K', 1]]).filter(([g]) => wsdSideOf(g) === sd).filter(([g, c]) => (have[g] || 0) < c).map(([g, c]) => `${c - (have[g] || 0)} ${g}`);
  return need.length ? 'NEEDS ' + need.join(', ') : '';
}
function wsdScMax(S, sd) { let m = 0; for (const e of S) if (e[3] === sd) m = Math.max(m, e[4]); const P = WSD_PG.l, rows = Math.floor(m / WSD_SC.cols) + 1; return Math.max(0, rows * WSD_SC.ph - (P.h - WSD_SC.top - WSD_SC.bot)); }
function wsdSleeveRect(e) {   // a sleeve's rect on its page, scrolled
  const C = WSD_SC, P = e[3] ? WSD_PG.r : WSD_PG.l, n = e[4], sc = WSD.sc ? WSD.sc.v[e[3]] : 0;
  WSD_R.x = P.x + C.left + (n % C.cols) * C.pw; WSD_R.y = P.y + C.top + Math.floor(n / C.cols) * C.ph - sc; WSD_R.w = C.sw; WSD_R.h = C.sh; return WSD_R;
}
function wsdPageAt(pt) { for (let sd = 0; sd < 2; sd++) { const P = sd ? WSD_PG.r : WSD_PG.l; if (pt.x >= P.x && pt.x <= P.x + P.w && pt.y >= P.y + WSD_SC.top - 4 && pt.y <= P.y + P.h) return sd; } return -1; }
function wsdWheel(pt, dy) {   // (the canvas wheel listener in 14) true = used
  const D = WSD; if (D && D.view === 'card' && wsdAbIn(pt)) { if (!D.abSc) D.abSc = flickNew(); D.abSc.t += dy; return true; }   // (the sticker sheet)
  if (!D || D.view !== 'binder' || D.tab !== 'slv') return false; if (!D.sc) D.sc = { t: [0, 0], v: [0, 0] };
  const sd = wsdPageAt(pt); if (sd < 0) return false; D.sc.t[sd] += dy * WSD_SC.wheel; return true;
}
function wsdSpread(t, tab, now) {   // one open spread: boards, both pages, rings and that tab's contents
  const L = WSD_PG.l, R = WSD_PG.r;
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(L.x + 6, L.y + 8, R.x + R.w - L.x, L.h);
  ctx.fillStyle = t.home[0]; ctx.fillRect(L.x - 10, L.y - 10, R.x + R.w - L.x + 20, L.h + 20);   // the binder's boards
  for (const P of [L, R]) { ctx.fillStyle = RES.bright; ctx.fillRect(P.x, P.y, P.w, P.h); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(P.x, P.y, P.w, P.h); }
  for (let i = 0; i < 3; i++) { const y = L.y + 90 + i * 175; ctx.strokeStyle = '#a8aaa6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(640, y, 14, 9, 0, 0, Math.PI * 2); ctx.stroke(); }   // the rings
  if (tab === 'cov') wsdCoverPage(t, now); else if (tab === 'co') wsdCoachPage(t, now); else wsdSleevePage(t, now);
}
// the divider tabs standing up from the boards; the open one is the page's own paper and joins the page under it
const WSD_TABS = [['cov', 'TEAM', 'tabCov'], ['slv', 'PLAYERS', 'tabSlv'], ['co', 'COACHES', 'tabCo']];
function wsdTabsDraw(tab) {
  for (const [id, lab, key] of WSD_TABS) {
    const r = WSD_B[key], on = tab === id, y = on ? r.y : r.y + 6, b = on ? WSD_PG.l.y + 1 : WSD_PG.l.y - 10;
    ctx.beginPath(); ctx.moveTo(r.x, b); ctx.lineTo(r.x + 8, y + 8); ctx.quadraticCurveTo(r.x + 11, y, r.x + 20, y);
    ctx.lineTo(r.x + r.w - 20, y); ctx.quadraticCurveTo(r.x + r.w - 11, y, r.x + r.w - 8, y + 8); ctx.lineTo(r.x + r.w, b);
    ctx.fillStyle = on ? RES.bright : '#cdbf98'; ctx.fill(); ctx.strokeStyle = 'rgba(40,25,10,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = on ? RES.line : '#6a5a3a'; ctx.font = wsdF(TOUCH ? 24 : 20); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, r.x + r.w / 2, y + 23, r.w - 30);
  }
}
// the turns: D.anim = { k: 'open' | 'flip' | 'close', t0, from (the tab turned away from), dir, then (close: what leaving does) }.
// A spread is baked once a turn and drawn in halves about the spine (x = 640), so both faces of the turning leaf carry what is really on them.
function wsdSpreadBake(t, tab, now) { const L = WSD_PG.l, R = WSD_PG.r, x = L.x - 10, y = L.y - 10; return ctxBake(x, y, R.x + R.w + 16 - x, L.h + 28, () => wsdSpread(t, tab, now)); }
function wsdHalf(c, side, sx) {   // half of a baked spread (0 = left, 1 = right), squeezed toward the spine to sx of its width
  if (sx < 0.002) return;
  const x0 = side ? 640 : c._x, w = side ? c._x + c._w - 640 : 640 - c._x;
  ctx.drawImage(c, (x0 - c._x) * c._s, 0, w * c._s, c.height, 640 + (x0 - 640) * sx, c._y, w * sx, c._h);
}
function wsdBoard(t, sx) {   // the front cover, swinging on the spine
  const R = WSD_PG.r, w = (R.w + 10) * sx; if (sx < 0.002) return;
  ctx.fillStyle = t.home[0]; ctx.fillRect(640, R.y - 10, w, R.h + 20); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(640, R.y - 10, w, R.h + 20);
  ctx.save(); ctx.translate(640, 0); ctx.scale(sx, 1);
  ctx.fillStyle = t.home[1]; ctx.fillRect(14, R.y - 10, 8, R.h + 20); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = wsdF(84); ctx.fillText(t.abbr, (R.w + 10) / 2, R.y + R.h / 2 - 30, R.w - 80); ctx.font = wsdF(28); ctx.fillText(`${t.city} ${t.nick}`, (R.w + 10) / 2, R.y + R.h / 2 + 50, R.w - 80);
  ctx.restore();
}
function wsdLeafShade(side, sx, a) { const R = WSD_PG.r, w = (R.w + 10) * sx; ctx.fillStyle = `rgba(40,25,10,${(0.3 * a).toFixed(3)})`; ctx.fillRect(side ? 640 : 640 - w, R.y - 10, w, R.h + 20); }
function wsdTurnDraw(t, now) {
  const D = WSD, A = D.anim, T = A.k === 'flip' ? WS_DESK.flipT : WS_DESK.coverT, k = wsdK(A.t0, now, T), e = k * k * (3 - 2 * k);
  menuMoving = true;
  if (!A.b) A.b = wsdSpreadBake(t, D.tab, now);
  if (A.k === 'flip' && !A.a) A.a = wsdSpreadBake(t, A.from, now);
  const sx = Math.abs(Math.cos(e * Math.PI)), half = e < 0.5, sh = Math.sin(e * Math.PI);
  if (A.k === 'flip') {   // a page lifts off one side and lands on the other; its back is the new spread's facing page
    const f = A.dir > 0 ? 1 : 0, o = 1 - f;   // (f = the side the leaf lifts from)
    wsdHalf(A.a, o, 1); wsdHalf(A.b, f, 1);
    if (half) { wsdHalf(A.a, f, sx); wsdLeafShade(f, sx, sh); } else { wsdHalf(A.b, o, sx); wsdLeafShade(o, sx, sh); }
  } else {   // the cover: shut = only the right half is there; its inside is the left page
    const front = A.k === 'close' ? !half : half;
    ctx.fillStyle = t.home[0]; ctx.fillRect(626, WSD_PG.l.y - 10, 16, WSD_PG.l.h + 20);   // (the spine)
    wsdHalf(A.b, 1, 1);
    if (front) wsdBoard(t, sx); else { wsdHalf(A.b, 0, sx); wsdLeafShade(0, sx, sh); }
  }
  if (k >= 1) {
    if (A.k !== 'close') wsdAnimEnd();
    else if (now - A.t0 >= (T + WS_DESK.shutHold) * 1000) A.done = true;
  }
}
function wsdAnimEnd() { const D = WSD, A = D && D.anim; if (!A) return; for (const c of [A.a, A.b]) if (c) try { freeCanvas(c); } catch (e) {} D.anim = null; }
function wsdTurn(k, o) { wsdAnimEnd(); WSD.anim = Object.assign({ k, t0: uiNow() || performance.now() }, o); if (k !== 'open') wsdSnd('flip', 0.5); }
function wsdTabTo(tab) {
  const D = WSD; wsdTypeEnd(); if (tab === D.tab) return;
  const at = id => WSD_TABS.findIndex(x => x[0] === id), from = D.tab; D.tab = tab; wsdTurn('flip', { from, dir: at(tab) > at(from) ? 1 : -1 });
}
function wsdBinderView(now) {
  const D = WSD, t = D.bt; if (!t) { D.view = 'desk'; return; }
  const A = D.anim, cover = A && A.k !== 'flip';
  if (A) wsdTurnDraw(t, now); else wsdSpread(t, D.tab, now);
  if (!cover) { wsdTabsDraw(D.tab); if (D.tab === 'slv') wsdTray(now); }
  menuBtn(WSD_B.bSave, 'SAVE', IN_GAME_PAPER.go, 20); menuBtn(WSD_B.bExp, 'EXPORT', RES.bright, 17); menuBtn(WSD_B.bImp, 'IMPORT', IN_GAME_PAPER.yellow, 17); menuBtn(WSD_B.bCopy, 'COPY', RES.bright, 18);
}
function wsdCoverPage(t, now) {
  const D = WSD, T = D.ty;
  for (let i = 0; i < WSD_FLD.length; i++) {   // nameplates
    const [k, lab] = WSD_FLD[i], r = wsdFieldRect(i);
    ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lab, r.x, r.y - 9);
    ctx.fillStyle = T && T.k === k ? '#fff9db' : '#f3eedf'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#3a3a3a'; ctx.font = wsdF(20); ctx.fillText(t[k] + (T && T.k === k && Math.floor(now / 450) % 2 ? '|' : ''), r.x + 8, r.y + r.h / 2 + 1, r.w - 12);
  }
  const cr = wsdClimRect(), ck = t.climate, cl = WX_CLIMATE[ck] || [];   // weather: a stock city's climate
  ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.textAlign = 'left'; ctx.fillText('WEATHER LIKE', cr.x, cr.y - 9);
  ctx.fillStyle = '#f3eedf'; ctx.fillRect(cr.x, cr.y, cr.w, cr.h); ctx.strokeStyle = RES.dim; ctx.strokeRect(cr.x, cr.y, cr.w, cr.h);
  ctx.fillStyle = RES.line; ctx.font = wsdF(18); ctx.fillText((NFL[ck] && NFL[ck].city) || ck, cr.x + 50, cr.y + cr.h / 2, cr.w - 60);
  const ix = cr.x + 24, iy = cr.y + cr.h / 2; ctx.lineWidth = 2;
  if (cl[7]) { ctx.strokeStyle = '#717d7e'; ctx.beginPath(); ctx.arc(ix, iy + 8, 15, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ix - 18, iy + 8); ctx.lineTo(ix + 18, iy + 8); ctx.stroke(); }
  else if (cl[0] > 20) { ctx.strokeStyle = '#2e86c1'; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(ix - 13 * Math.cos(a), iy - 13 * Math.sin(a)); ctx.lineTo(ix + 13 * Math.cos(a), iy + 13 * Math.sin(a)); ctx.stroke(); } }
  else { ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.arc(ix, iy, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#e67e22'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(ix + 12 * Math.cos(a), iy + 12 * Math.sin(a)); ctx.lineTo(ix + 17 * Math.cos(a), iy + 17 * Math.sin(a)); ctx.stroke(); } }
  wsdColPage(t, now);   // the right page: tap the helmet, a jersey, its number or a swatch; the pencils under them colour it
  const lg = wsdLogoBox();   // the logo stamp maker
  ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.textAlign = 'left'; ctx.fillText(t.logo ? (t.logo.img ? 'LOGO PICTURE' : 'LOGO STAMP') : 'DEFAULT LOGO', lg.x, lg.y - 10);
  const ls = lg.s, lh = ls / 2; ctx.fillStyle = '#f7f2e3'; ctx.fillRect(lg.x, lg.y, ls, ls); ctx.strokeStyle = RES.dim; ctx.strokeRect(lg.x, lg.y, ls, ls);
  if (t.logo) { if (D.logoV !== D.lv || !D.logoC) { if (D.logoC) try { freeCanvas(D.logoC); } catch (e) {} D.logoC = wsLogoBake(t.logo, 256, true); D.logoV = D.lv; }
    const pk = wsdK(D.lgT || 0, now, 0.25); if (pk < 1) menuMoving = true; const s = 1 + (1 - wsdEase(pk)) * 0.25, r = lh * 0.78;   // (r: at its biggest the pop (x 1.25) still ends inside the box)
    ctx.save(); ctx.translate(lg.x + lh, lg.y + lh); ctx.rotate(-0.05); ctx.scale(s, s); ctx.globalAlpha = 0.92; ctx.drawImage(D.logoC, -r, -r, 2 * r, 2 * r); ctx.restore(); }
  else if (t.src) try { drawLogo(t.src, lg.x + lh, lg.y + lh, ls * 0.8); } catch (e) {}
  menuBtn(wsdLgBtn(0), '<', RES.bright, 20); menuBtn(wsdLgBtn(1), '>', RES.bright, 20); menuBtn(wsdLgBtn(2), t.logo && !t.logo.img ? `LETTERS: ${t.logo.text || '-'}` : 'MAKE A STAMP', RES.bright, 16);
  if (t.logo && t.src) menuBtn(wsdLgBtn(3), 'DEFAULT LOGO', RES.bright, 16);
  menuBtn(wsdLgBtn(4), 'IMPORT', IN_GAME_PAPER.yellow, 16);   // (a picture file as the logo)
}
const wsdFieldRect = i => { WSD_R.x = 70; WSD_R.y = 130 + i * 66; WSD_R.w = i === 2 ? 120 : 300; WSD_R.h = 40; return WSD_R; };
const WSD_CP2 = { hx: 750, hy: 190, hr: 60, jx: 878, jdx: 122, jy: 136, js: 1.15, swY: 270, swW: 44, swH: 30, pnY: 330, pnDx: 62, pnX: 676, pnRow: 9, pnW: 28, pnH: 52, pnHit: 56, pnRowDy: 58, up: 8,
  lgSw: [{ k: 'lg1', lab: 'LOGO', x: 1130, y: 512, w: 100, h: 44 }, { k: 'lg2', lab: 'LETTERS', x: 1130, y: 562, w: 100, h: 44 }] };   // the colour page (right page): helmet, three jerseys, swatches, two rows of pencils (56 px hit boxes), the logo's two swatches
const WSD_KITS = [['HOME', 'home0', 'home1'], ['AWAY', 'away0', 'away1'], ['ALT', 'alt1', 'alt2']];
const wsdPencilRect = i => { const C = WSD_CP2, r = Math.floor(i / C.pnRow), c = i % C.pnRow; WSD_R.x = C.pnX + c * C.pnDx; WSD_R.y = C.pnY + r * C.pnRowDy; WSD_R.w = C.pnHit; WSD_R.h = C.pnHit; return WSD_R; };
function wsdSwRect(k) {   // a swatch's rect by its colour key (helmet / the kits' two / the logo's two)
  const C = WSD_CP2; if (k === 'helmet') { WSD_R.x = C.hx - 30; WSD_R.y = C.swY; WSD_R.w = 60; WSD_R.h = C.swH; return WSD_R; }
  for (const s of C.lgSw) if (s.k === k) { WSD_R.x = s.x; WSD_R.y = s.y; WSD_R.w = s.w; WSD_R.h = s.h; return WSD_R; }
  for (let i = 0; i < 3; i++) { const j = WSD_KITS[i].indexOf(k); if (j < 1) continue; const cx = C.jx + i * C.jdx + 30 * C.js; WSD_R.x = j === 1 ? cx - C.swW - 3 : cx + 3; WSD_R.y = C.swY; WSD_R.w = C.swW; WSD_R.h = C.swH; return WSD_R; }
  return null;
}
function wsdJersey(x, y, k) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60 * k, y); ctx.lineTo(x + 76 * k, y + 22 * k); ctx.lineTo(x + 64 * k, y + 30 * k); ctx.lineTo(x + 60 * k, y + 100 * k); ctx.lineTo(x, y + 100 * k); ctx.lineTo(x - 4 * k, y + 30 * k); ctx.lineTo(x - 16 * k, y + 22 * k); ctx.closePath(); }
function wsdNumBox(i) { const C = WSD_CP2, x = C.jx + i * C.jdx, k = C.js; WSD_R.x = x + 8 * k; WSD_R.y = C.jy + 36 * k; WSD_R.w = 44 * k; WSD_R.h = 44 * k; return WSD_R; }
const WSD_KIT = { shell: '', stripe: '' };   // (scratch: drawBigHelmet wants a kit, not a team: fix of the stray blue shell / stripe)
function wsdColHit(pt, t) {   // the colour key under a tap on the right page, or null
  const C = WSD_CP2; if (Math.hypot(pt.x - C.hx, pt.y - C.hy) < C.hr) return 'helmet';
  for (let i = 0; i < 3; i++) { if (inBtn(pt, wsdNumBox(i))) return WSD_KITS[i][2]; const x = C.jx + i * C.jdx, k = C.js; if (pt.x >= x - 16 * k && pt.x <= x + 76 * k && pt.y >= C.jy && pt.y <= C.jy + 100 * k) return WSD_KITS[i][1]; }
  for (const k of ['helmet', 'home0', 'home1', 'away0', 'away1', 'alt1', 'alt2']) if (inBtn(pt, wsdSwRect(k))) return k;
  if (t.logo) for (const s of C.lgSw) if (inBtn(pt, s)) return s.k;
  return null;
}
function wsdPick(x, y) { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y - 16); ctx.lineTo(x + 16, y - 12); ctx.closePath(); ctx.fill(); ctx.stroke(); }   // (the pencil-tip marker on the picked part)
function wsdColPage(t, now) {
  const D = WSD, C = WSD_CP2, sel = D.colT, k = C.js, Y = '#ffd23f';
  WSD_KIT.shell = t.helmet; WSD_KIT.stripe = t.home[1] !== t.helmet ? t.home[1] : t.home[0] !== t.helmet ? t.home[0] : '#ffffff';
  try { drawBigHelmet(C.hx, C.hy, C.hr, WSD_KIT, false, t.logo ? null : t.src); } catch (e) {}
  if (sel === 'helmet') { ctx.strokeStyle = Y; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(C.hx, C.hy, C.hr + 8, 0, Math.PI * 2); ctx.stroke(); wsdPick(C.hx + C.hr * 0.7, C.hy - C.hr * 0.7); }
  for (let i = 0; i < 3; i++) {
    const x = C.jx + i * C.jdx, y = C.jy, a = i === 0 ? t.home : i === 1 ? t.away : [t.alt[1], t.alt[2]], lab = WSD_KITS[i][0], kb = WSD_KITS[i][1], kn = WSD_KITS[i][2];
    ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, x + 30 * k, y - 14);
    wsdJersey(x, y, k); ctx.fillStyle = a[0]; ctx.fill(); ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = a[1]; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 14 * k, y + 1); ctx.lineTo(x + 30 * k, y + 12 * k); ctx.lineTo(x + 46 * k, y + 1);   // (collar)
    ctx.moveTo(x + 74 * k, y + 24 * k); ctx.lineTo(x + 63 * k, y + 30 * k); ctx.moveTo(x - 14 * k, y + 24 * k); ctx.lineTo(x - 3 * k, y + 30 * k); ctx.stroke();   // (sleeve cuffs)
    ctx.fillStyle = a[1]; ctx.font = wsdF(34); ctx.fillText('1', x + 30 * k, y + 58 * k);
    if (sel === kb) { wsdJersey(x, y, k); ctx.strokeStyle = Y; ctx.lineWidth = 3.5; ctx.stroke(); wsdPick(x + 70 * k, y + 8); }
    if (sel === kn) { const r = wsdNumBox(i); ctx.strokeStyle = Y; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h); wsdPick(r.x + r.w, r.y); }
  }
  const sw = (key, lab, c) => { const r = wsdSwRect(key); if (!r) return; const on = sel === key;
    ctx.fillStyle = c || '#dddddd'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = on ? '#b07a10' : '#555'; ctx.lineWidth = on ? 3 : 1; ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = RES.dim; ctx.font = wsdF(10); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, r.x + r.w / 2, r.y + r.h + 10, r.w + 16); };
  sw('helmet', 'HELMET', t.helmet); for (let i = 0; i < 3; i++) { sw(WSD_KITS[i][1], 'JERSEY', wsdCol(t, WSD_KITS[i][1])); sw(WSD_KITS[i][2], 'NUMBER', wsdCol(t, WSD_KITS[i][2])); }
  if (t.logo) for (const s of C.lgSw) { const on = sel === s.k; ctx.fillStyle = '#f3eedf'; ctx.fillRect(s.x, s.y, s.w, s.h); ctx.strokeStyle = on ? '#b07a10' : RES.dim; ctx.lineWidth = on ? 3 : 1; ctx.strokeRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = wsdCol(t, s.k) || '#dddddd'; ctx.fillRect(s.x + 6, s.y + 7, 22, s.h - 14); ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.strokeRect(s.x + 6, s.y + 7, 22, s.h - 14);
    ctx.fillStyle = RES.line; ctx.font = wsdF(11); ctx.textAlign = 'left'; ctx.fillText(s.lab, s.x + 33, s.y + s.h / 2, s.w - 36); }
  const cur = wsdCol(t, sel);
  for (let i = 0; i < WS_DESK.pencils.length; i++) {   // the coloured pencils (the one matching the picked part stands taller)
    const r = wsdPencilRect(i), c = WS_DESK.pencils[i], w = C.pnW, h = C.pnH, px = r.x + (r.w - w) / 2, py = r.y + (r.h - h) / 2 - (cur && cur.toLowerCase() === c ? C.up : 0);
    ctx.fillStyle = c; ctx.fillRect(px, py + 14, w, h - 14); ctx.fillStyle = '#e8c9a0'; ctx.beginPath(); ctx.moveTo(px, py + 14); ctx.lineTo(px + w / 2, py); ctx.lineTo(px + w, py + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(px + w / 2 - 3, py + 5); ctx.lineTo(px + w / 2, py); ctx.lineTo(px + w / 2 + 3, py + 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(px, py + 14, w, h - 14);
  }
}
const wsdClimRect = () => { WSD_R.x = 70; WSD_R.y = 420; WSD_R.w = 300; WSD_R.h = 44; return WSD_R; };
const wsdLogoBox = () => { WSD_PT.x = 690; WSD_PT.y = 462; WSD_PT.s = Math.min(150, WSD_PG.r.y + WSD_PG.r.h - 8 - WSD_PT.y); return WSD_PT; };   // (s = its side: the shorter phone page (WSD_T.pgH) shrinks it to stay on the page)
const WSD_LGB = [{ x: 860, y: 462, w: 50, h: 44 }, { x: 920, y: 462, w: 50, h: 44 }, { x: 860, y: 512, w: 250, h: 44 }, { x: 860, y: 562, w: 250, h: 44 }, { x: 980, y: 462, w: 130, h: 44 }];
const wsdLgBtn = i => WSD_LGB[i];
function wsdSleevePage(t, now) {
  const D = WSD, S = wsdSleeves(t), SC = WSD_SC;
  if (!D.sc) D.sc = { t: [0, 0], v: [0, 0] };
  ctx.fillStyle = RES.dim; ctx.font = wsdF(14); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let sd = 0; sd < 2; sd++) {   // each page scrolls on its own (eased only while it moves)
    const P = sd ? WSD_PG.r : WSD_PG.l, mx = wsdScMax(S, sd); D.sc.t[sd] = Math.max(0, Math.min(mx, D.sc.t[sd]));
    const d = D.sc.t[sd] - D.sc.v[sd]; if (Math.abs(d) > 0.5) { D.sc.v[sd] += d * Math.min(1, SC.ease * uiDt(D.sc.at, now)); menuMoving = true; } else D.sc.v[sd] = D.sc.t[sd];
    const sk = D.shk && D.shk.s === sd ? wsdK(D.shk.t0, now, SC.shake) : 1;   // (ROOT CAUSE of the half-drawn binder after sliding in many cards: this read `C` before its const below (a TDZ throw) once a full side shook, so the other page and the tray never drew) if (sk < 1) menuMoving = true;
    ctx.fillStyle = RES.dim; ctx.font = wsdF(14); ctx.textAlign = 'left'; ctx.fillText(`${sd ? 'DEFENSE' : 'OFFENSE'}  ${wsdSideN(t, sd)}/${WS_DESK.sideMax}`, P.x + 14, P.y + 14);
    { const nd = wsdNeeds(t, sd); if (nd) { ctx.fillStyle = '#c0392b'; ctx.font = wsdF(13); ctx.textAlign = 'right'; ctx.fillText(nd, P.x + P.w - 14, P.y + 14, P.w - 190); } }   // (missing spots: a legal team fills them with walk-ons)
    ctx.save();
    try {
      if (sk < 1) ctx.translate(Math.sin(sk * Math.PI * 6) * SC.shakePx * (1 - sk), 0);   // (a full side refuses the card)
      ctx.beginPath(); ctx.rect(P.x, P.y + SC.top - 4, P.w, P.h - SC.top + 4); ctx.clip();
      for (const e of S) {
        if (e[3] !== sd) continue; const p = e[2], kind = e[5], r = wsdSleeveRect(e); if (r.y > P.y + P.h || r.y + r.h < P.y + SC.top - 4) continue;
        const hid = p && D.fx.some(f => f.k === 'slide' && f.p === p);
        if (p && !hid) wsdMini(p, r.x + 4, r.y + 4, r.w - 8, (r.w - 8) * 1.36);
        else if (!p) { const add = kind === 'add', col = add ? '#7a8a7a' : '#c0392b'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); ctx.setLineDash([]);
          ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.font = wsdF(add ? 34 : 15); ctx.fillText('+', r.x + r.w / 2, r.y + r.h / 2 - 10); ctx.font = wsdF(13); ctx.fillText(D.hold ? 'SLIDE IN' : 'NEW PLAYER', r.x + r.w / 2, r.y + r.h / 2 + 20); }
        ctx.fillStyle = 'rgba(220,235,245,0.22)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = 'rgba(120,140,160,0.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h);   // the clear sleeve
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + r.h - 20); ctx.lineTo(r.x + 30, r.y + r.h - 40); ctx.stroke();
      }
    } finally { ctx.restore(); }
    if (mx > 0) { const vh = P.h - SC.top - SC.bot, th = Math.max(30, vh * vh / (vh + mx)), ty = P.y + SC.top + (vh - th) * D.sc.v[sd] / mx; ctx.fillStyle = 'rgba(60,60,60,0.35)'; ctx.fillRect(P.x + P.w - 7, ty, 4, th); }   // (the scroll thumb)
  }
  D.sc.at = now;
}
function wsdTray(now) {
  const D = WSD; ctx.textAlign = 'center';
  const T = WSD_TRAY, C = WSS.cards, n = T.n, c0 = D.tr * n;   // the tray of loose cards
  ctx.fillStyle = 'rgba(40,25,10,0.3)'; if (TOUCH) ctx.fillRect(T.x0, T.y - 6, T.x1 - T.x0, H - T.y + 6); else ctx.fillRect(170, 626, 464, 92);
  const tsc = TOUCH ? (D.trSc || (D.trSc = flickNew())) : null;   // (bigger cards, scrolled sideways)
  if (tsc) { flickTick(tsc, Math.max(0, C.length * T.dx - (T.x1 - T.x0) + 8), now); ctx.save(); ctx.beginPath(); ctx.rect(T.x0, T.y - 10, T.x1 - T.x0, H - T.y + 10); ctx.clip(); }
  try { for (let i = c0; i < Math.min(C.length, c0 + n); i++) { const x = T.x + (i - c0) * T.dx - (tsc ? tsc.v : 0), held = D.hold === C[i]; if (tsc && (x > T.x1 || x + T.w < T.x0)) continue; wsdMini(C[i], x, held ? T.y - 4 : T.y, T.w, T.h); if (held) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(x - 2, T.y - 6, T.w + 4, T.h + 4); } } } finally { if (tsc) ctx.restore(); }
  if (C.length > n) { menuBtn(WSD_B.trL, '<', RES.bright, 18); menuBtn(WSD_B.trR, '>', RES.bright, 18); }
}

// --- binder coaches: t.staff = { hc, oc, dc, tend } (STAFF's shapes); trainers and scouts are not kept: the game makes them as usual
const WSD_CO = { rows: [0, 1, 2].map(i => ({ x: 58, y: 130 + i * 150, w: 554, h: 138 })), roles: ['hc', 'oc', 'dc'], names: ['HEAD COACH', 'OFFENSIVE COORDINATOR', 'DEFENSIVE COORDINATOR'],
  photo: { x: 672, y: 126, w: 150, h: 150 }, face: { x: 672, y: 290, w: 150, h: 52 }, name: { x: 846, y: 146, w: 374, h: 46 }, fresh: { x: 846, y: 290, w: 240, h: 52 },
  stars: [0, 1, 2, 3, 4].map(i => ({ x: 848 + i * 72, y: 212, w: 66, h: 64 })),
  styL: { x: 672, y: 384, w: 60, h: 52 }, styR: { x: 1160, y: 384, w: 60, h: 52 }, trL: { x: 672, y: 470, w: 60, h: 52 }, trR: { x: 1160, y: 470, w: 60, h: 52 } };
function wsdSpecFrom(tend, role) { const t = tend.split(' '); return role === 'oc' ? (t[0] === 'P' ? 'PASS-HEAVY' : 'RUN-HEAVY') : t[2] === 'L' ? 'COVERAGE' : t[2] === 'H' && t[4] === '1' ? 'BLITZ-HAPPY' : 'RUN-STOPPER'; }
function wsdNewCoach(role) {
  if (role === 'hc') return { name: `${pick(NAME_FIRST)} ${pick(NAME_LAST)}`, face: makeFace(Math.random, true), stars: 1 + rint(0, 6) / 2, xp: 0 };
  const c = hireCand(role);
  return { role: role === 'oc' ? 'OFFENSIVE COORDINATOR' : 'DEFENSIVE COORDINATOR', name: c.name, stars: c.stars, spec: c.spec, trait: c.trait, age: c.age, face: c.face };
}
function wsdStaffFill(t) {   // any coach the team lacks: its source team's, else a new one
  const st = t.staff || (t.staff = {}), S = t.src && STAFF[t.src];
  if (S) cpuHc(t.src);
  if (!st.tend) st.tend = (S && S.tend) || TEND_RAW[t.src] || 'P S M 3 0 O';
  for (const r of WSD_CO.roles) {
    if (!st[r]) st[r] = S && S[r] ? JSON.parse(JSON.stringify(S[r])) : wsdNewCoach(r);
    const c = st[r];
    if (!c.name) c.name = `${pick(NAME_FIRST)} ${pick(NAME_LAST)}`;
    if (!c.face) c.face = makeFace(Math.random, true);
    if (c.stars == null) c.stars = 3;
    if (r !== 'hc') { if (!COORD_SPEC[r][c.spec]) c.spec = wsdSpecFrom(st.tend, r); if (!c.trait) c.trait = pick(traitPool(r)); }
  }
}
const wsdCoachYou = role => role === 'hc' && !!(WSD.btIn && WSD.btIn.fr === MATCH.you);   // (the franchise's own head coach is the user: the HEAD COACH page edits them)
const wsdCoach = (t, role) => wsdCoachYou(role) ? staffOf(MATCH.you)[0] : t.staff[role];
function wsdSetSpec(t, role, spec) {   // a coordinator's style sets the team's tendencies
  const a = t.staff.tend.split(' '); for (const [i, v] of Object.entries(COORD_SPEC[role][spec].t)) a[i] = v;
  t.staff.tend = a.join(' '); t.staff[role].spec = spec;
}
function wsdCoachPage(t, now) {
  const D = WSD, C = WSD_CO, R = WSD_PG.r, mid = R.x + R.w / 2;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = RES.dim; ctx.font = wsdF(14); ctx.fillText('COACHING STAFF  ·  tap one to edit', 58, 110);
  C.rows.forEach((r, i) => {
    const role = C.roles[i], c = wsdCoach(t, role), on = D.coSel === role;
    ctx.fillStyle = 'rgba(40,25,10,0.2)'; ctx.fillRect(r.x + 3, r.y + 4, r.w, r.h); ctx.fillStyle = on ? '#fff4c9' : '#f3eedf'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = STAFF_TAB.cols[i]; ctx.fillRect(r.x, r.y, 14, r.h);
    ctx.strokeStyle = on ? '#b07a10' : RES.dim; ctx.lineWidth = on ? 3 : 1; ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = mixHex(t.home[0], 0.72, 255); ctx.fillRect(r.x + 26, r.y + 12, 114, 114);
    ctx.save(); try { ctx.beginPath(); ctx.rect(r.x + 26, r.y + 12, 114, 114); ctx.clip(); drawAvatar(c.face, r.x + 83, r.y + 74, 56, { shirt: t.home[0] }); } finally { ctx.restore(); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = STAFF_TAB.cols[i]; ctx.font = wsdF(14); ctx.fillText(C.names[i], r.x + 158, r.y + 24, r.w - 170);
    ctx.fillStyle = RES.line; ctx.font = wsdF(26); ctx.fillText(c.name, r.x + 158, r.y + 56, r.w - 170);
    starsRow(r.x + 158, r.y + 90, c.stars, 12);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; ctx.font = wsdF(14); ctx.fillText(wsdCoachYou(role) ? 'That is you' : role === 'hc' ? 'Runs the team' : `${c.spec} · ${traitName(c)}`, r.x + 158, r.y + 118, r.w - 170);
  });
  const role = D.coSel, c = wsdCoach(t, role), you = wsdCoachYou(role), P = C.photo, T = D.ty;
  ctx.fillStyle = mixHex(t.home[0], 0.72, 255); ctx.fillRect(P.x, P.y, P.w, P.h);
  ctx.save(); try { ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip(); drawAvatar(c.face, P.x + P.w / 2, P.y + P.h / 2 + 6, 74, { shirt: t.home[0] }); } finally { ctx.restore(); }
  ctx.strokeStyle = RES.line; ctx.lineWidth = 2; ctx.strokeRect(P.x, P.y, P.w, P.h);
  const N = C.name, typing = T && T.k === 'coach';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.fillText(C.names[C.roles.indexOf(role)], N.x, N.y - 12);
  ctx.fillStyle = typing ? '#fff9db' : '#f3eedf'; ctx.fillRect(N.x, N.y, N.w, N.h); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.strokeRect(N.x, N.y, N.w, N.h);
  ctx.fillStyle = '#3a3a3a'; ctx.font = wsdF(24); ctx.fillText(c.name + (typing && Math.floor(now / 450) % 2 ? '|' : ''), N.x + 10, N.y + N.h / 2 + 1, N.w - 18);
  C.stars.forEach((r, i) => drawStar(r.x + r.w / 2, r.y + r.h / 2, 26, i + 1 <= c.stars ? '#ffd23f' : i + 0.5 <= c.stars ? '#ffeaa0' : 'rgba(0,0,0,0.07)', '#8a5a00', 2));
  const note = s => { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; ctx.font = wsdF(17); ctx.fillText(s, mid, 420, R.w - 40); };
  if (you) { note('Change yourself on the HEAD COACH page.'); return; }
  menuBtn(C.face, 'EDIT FACE', RES.bright, 20); menuBtn(C.fresh, 'NEW COACH', IN_GAME_PAPER.yellow, 20);
  if (role === 'hc') { note('A team you coach yourself uses you instead.'); return; }
  for (const [lab, val, text, l, r] of [['STYLE', c.spec, COORD_SPEC[role][c.spec].text, C.styL, C.styR], ['TRAIT', traitName(c), TRAIT_INFO[c.trait] || '', C.trL, C.trR]]) {
    const x = l.x + l.w + 8, w = r.x - 8 - x;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.fillText(lab, x, l.y - 10);
    ctx.fillStyle = '#f3eedf'; ctx.fillRect(x, l.y, w, l.h); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.strokeRect(x, l.y, w, l.h);
    ctx.textAlign = 'center'; ctx.fillStyle = RES.line; ctx.font = wsdF(20); ctx.fillText(val, x + w / 2, l.y + 18, w - 16); ctx.fillStyle = RES.dim; ctx.font = wsdF(12); ctx.fillText(text, x + w / 2, l.y + 39, w - 16);
    menuBtn(l, '<', RES.bright, 24); menuBtn(r, '>', RES.bright, 24);
  }
}
function wsdCoachDown(pt) {
  const D = WSD, t = D.bt, C = WSD_CO;
  for (let i = 0; i < 3; i++) if (inBtn(pt, C.rows[i])) { wsdTypeEnd(); D.coSel = C.roles[i]; wsdSnd('click', 0.4); return; }
  const role = D.coSel; if (wsdCoachYou(role)) return;
  const c = t.staff[role];
  if (inBtn(pt, C.name)) { wsdType(() => c.name, v => { c.name = v; }, 22, false, C.name); wsdTyK('coach'); return; }
  for (let i = 0; i < 5; i++) if (inBtn(pt, C.stars[i])) { c.stars = c.stars === i + 1 ? Math.max(1, i + 0.5) : i + 1; wsdSnd('click', 0.4); return; }
  if (inBtn(pt, C.face)) { wsdTypeEnd(); coachOpen('workshop', false, { face: c.face, name: c.name, done: f => { c.face = f; wsdBinderKeep(); } }); return; }
  if (inBtn(pt, C.fresh)) { wsdTypeEnd(); t.staff[role] = wsdNewCoach(role); if (role !== 'hc') wsdSetSpec(t, role, t.staff[role].spec); wsdSnd('flip', 0.5); return; }
  if (role === 'hc') return;
  const step = (list, v, s) => list[(list.indexOf(v) + s + list.length) % list.length];
  if (inBtn(pt, C.styL) || inBtn(pt, C.styR)) { wsdSetSpec(t, role, step(Object.keys(COORD_SPEC[role]), c.spec, inBtn(pt, C.styL) ? -1 : 1)); wsdSnd('click', 0.4); return; }
  if (inBtn(pt, C.trL) || inBtn(pt, C.trR)) { c.trait = step(traitPool(role), c.trait, inBtn(pt, C.trL) ? -1 : 1); if (c.trait2 === c.trait) delete c.trait2; delete c.tlvl; wsdSnd('click', 0.4); return; }
}

// the shoebox: the lid = a corkboard, one index card a division, a push pin a team
const WSD_CORK = { x: 30, y: 92, w: 910, h: 530, cw: 214, ch: 250, gap: 10 };
function wsdPinXY(d, i) { const C = WSD_CORK, cx = C.x + 12 + (d % 4) * (C.cw + C.gap), cy = C.y + 12 + Math.floor(d / 4) * (C.ch + C.gap); WSD_PT.x = cx + 18; WSD_PT.y = cy + 50 + i * 48; return WSD_PT; }
function wsdBoxView(now) {
  const D = WSD, Lg = D.L, C = WSD_CORK;
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(C.x + 6, C.y + 8, C.w, C.h); ctx.fillStyle = '#c49a64'; ctx.fillRect(C.x, C.y, C.w, C.h); ctx.strokeStyle = '#6e4a24'; ctx.lineWidth = 6; ctx.strokeRect(C.x, C.y, C.w, C.h);
  if (!Lg) { ctx.fillStyle = '#3a2a14'; ctx.font = wsdF(22); ctx.textAlign = 'center'; ctx.fillText('opening the box...', C.x + C.w / 2, C.y + C.h / 2); menuMoving = true; return; }
  const nm = { x: 960, y: 100, w: 290, h: 50 }, T = D.ty;
  ctx.fillStyle = T && T.k === 'lname' ? '#fff9db' : '#f3eedf'; ctx.fillRect(nm.x, nm.y, nm.w, nm.h); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1.5; ctx.strokeRect(nm.x, nm.y, nm.w, nm.h);
  ctx.fillStyle = '#3a3a3a'; ctx.font = wsdF(22); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText((Lg.name || (T ? '' : 'UNNAMED LEAGUE')) + (T && T.k === 'lname' && Math.floor(now / 450) % 2 ? '|' : ''), nm.x + 10, nm.y + nm.h / 2, nm.w - 16);
  const dv = wsdDivs(), dg = D.drag && D.drag.k === 'pin' ? D.drag : null;
  for (let d = 0; d < dv.length; d++) {
    const cx = C.x + 12 + (d % 4) * (C.cw + C.gap), cy = C.y + 12 + Math.floor(d / 4) * (C.ch + C.gap);
    ctx.fillStyle = 'rgba(40,25,10,0.3)'; ctx.fillRect(cx + 3, cy + 4, C.cw, C.ch); ctx.fillStyle = RES.bright; ctx.fillRect(cx, cy, C.cw, C.ch);
    ctx.strokeStyle = '#d98a8a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy + 32); ctx.lineTo(cx + C.cw, cy + 32); ctx.stroke();
    ctx.fillStyle = RES.line; ctx.font = wsdF(16); ctx.textAlign = 'center'; ctx.fillText(dv[d].name, cx + C.cw / 2, cy + 17);
    for (let i = 0; i < dv[d].keys.length; i++) { const k = dv[d].keys[i]; if (dg && dg.slot === k) continue; const q = wsdPinXY(d, i); wsdPin(Lg.teams[k], q.x, q.y, D.sel === k, 0); }
  }
  if (dg) { const ag = (now - dg.t0) / 1000; menuMoving = true; wsdPin(Lg.teams[dg.slot], dg.x, dg.y, true, Math.sin(ag * 14) * 0.25 * Math.exp(-ag * 1.5) + Math.max(-0.4, Math.min(0.4, -dg.vx * 0.02))); }
  const sw = D.fx.find(f => f.k === 'swap'); if (sw) menuMoving = true;
  const st = D.sel && Lg.teams[D.sel];   // the side panel: REPLACE with a desk team or a stock team, on a shelf of binders
  ctx.fillStyle = '#f3eedf'; ctx.fillRect(960, 162, 290, 456); ctx.strokeStyle = RES.dim; ctx.lineWidth = 1; ctx.strokeRect(960, 162, 290, 456);
  ctx.fillStyle = RES.line; ctx.font = wsdF(st ? 17 : 13); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(st ? `REPLACE ${st.abbr}` : 'Drag a pin onto another to swap', 970, 182, st ? 220 : 270);
  if (st) {
    const all = wsdRepList(), n = WSD_REP.cols * WSD_REP.rows, pages = Math.ceil(all.length / n); D.rpg = Math.max(0, Math.min(pages - 1, D.rpg));
    ctx.textAlign = 'right'; ctx.font = wsdF(14); ctx.fillStyle = RES.dim; ctx.fillText(`${D.rpg + 1}/${pages}`, 1240, 182);
    for (let i = 0; i < n; i++) { const o = all[D.rpg * n + i]; if (!o) break; const r = wsdRepRect(i);
      wsdSpine(o.t, r, o.abbr); if (o.desk) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h); } }
    menuBtn(WSD_B.repL, '<', IN_GAME_PAPER.go, 26); menuBtn(WSD_B.repR, '>', IN_GAME_PAPER.go, 26);
    menuBtn(WSD_B.open, `EDIT ${st.abbr}`, RES.bright, 26);
  }
  const act = WSS.active === Lg.id; menuBtn(WSD_B.use, act ? 'DEFAULT LEAGUE' : 'SET AS DEFAULT', act ? IN_GAME_PAPER.go : RES.bright, 24);
  menuBtn(WSD_B.xSave, 'SAVE', IN_GAME_PAPER.go, 18); menuBtn(WSD_B.xImp, 'IMPORT', IN_GAME_PAPER.yellow, 18); menuBtn(WSD_B.xExp, 'EXPORT', RES.bright, 18);
}
function wsdPin(t, x, y, sel, rot) {   // a push pin with a paper flag in the team's colours
  if (!t) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(4, -14, 160, 34);
  ctx.fillStyle = t.home[0]; ctx.fillRect(0, -18, 160, 34); ctx.fillStyle = t.home[1]; ctx.fillRect(0, 10, 160, 6);
  if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(-1, -19, 162, 36); }
  ctx.fillStyle = t.home[1]; ctx.font = wsdF(15); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`${t.abbr}  ${t.nick}`, 18, -2, 136);
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(0, -2, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-2, -5, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function wsdRepList() {   // desk teams first (gold edge), then the stock teams (cached while the desk's binders don't change)
  const D = WSD; if (D.rep && D.rep.n === WSS.teams.length) return D.rep.l;
  const l = WSS.teams.map(t => ({ desk: true, t, abbr: t.abbr })).concat(wsdSlots().map(k => ({ desk: false, k, t: NFL[k], abbr: k })));
  D.rep = { n: WSS.teams.length, l }; return l;
}
const WSD_REP = { cols: 4, rows: 2, x: 1010, y: 200, w: 44, h: 200, gap: 5, rowGap: 12 };   // the replace shelf: binder spines, a page of cols x rows
const wsdRepRect = i => { const P = WSD_REP; WSD_R.x = P.x + (i % P.cols) * (P.w + P.gap); WSD_R.y = P.y + Math.floor(i / P.cols) * (P.h + P.rowGap); WSD_R.w = P.w; WSD_R.h = P.h; return WSD_R; };
function wsdRepAt(pt) { const all = wsdRepList(), n = WSD_REP.cols * WSD_REP.rows; for (let i = 0; i < n; i++) if (all[WSD.rpg * n + i] && inBtn(pt, wsdRepRect(i))) return all[WSD.rpg * n + i]; return null; }

// the fx: a new card flying off the stack, the copier, the stamp, a card into a sleeve, a sticker, the eraser
function wsdFxDraw(now) {
  const D = WSD, F = D.fx;
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i], t = (now - f.t0) / 1000; let done = false;
    ctx.save();
    try {
      if (f.k === 'fly') done = wsdFxFly(f, t);
      else if (f.k === 'copy') done = wsdFxCopy(f, t);
      else if (f.k === 'erase') done = wsdFxErase(f, t);
      else if (f.k === 'ball') done = trashBall(f, t);
      else if (f.k === 'stamp') {
        done = t > WS_DESK.stampT; const k = Math.min(1, t / 0.12), s = 1.7 - 0.7 * k;
        if (t > 0.12 && !f.snd) { f.snd = 1; wsdSnd('stamp', 0.7); }
        ctx.globalAlpha = t > WS_DESK.stampT - 0.4 ? Math.max(0, (WS_DESK.stampT - t) / 0.4) : k; ctx.translate(f.x, f.y); ctx.scale(s, s); conStamp(0, 0, 'SAVED', '#c0392b', -0.12, 22);
      } else if (f.k === 'slide') {
        const k = Math.min(1, t / WS_DESK.slideT), e = wsdEase(k), r = f.r;
        if (k < 1) { ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - (1 - e) * 120); ctx.rotate((1 - e) * 0.25); wsdMini(f.p, -(r.w - 8) / 2, -(r.w - 8) * 0.68, r.w - 8, (r.w - 8) * 1.36); }
        else { const g = (t - WS_DESK.slideT) / WS_DESK.glintT; if (f.j != null) f.j = null; ctx.globalAlpha = Math.max(0, 1 - g); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(r.x + g * r.w, r.y); ctx.lineTo(r.x + g * r.w - 40, r.y + r.h); ctx.stroke(); }
        done = t > WS_DESK.slideT + WS_DESK.glintT;
      } else if (f.k === 'stick') {
        const k = Math.min(1, t / WS_DESK.stickT), e = wsdEase(k); done = k >= 1;
        drawStar(f.x0 + (f.x1 - f.x0) * e, f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 50, 12 + 10 * e, '#ffd23f', '#8a5a00', 2);
      } else if (f.k === 'swap') done = t > WS_DESK.swapT;
    } catch (e) { console.warn('workshop fx', e); done = true; } finally { ctx.restore(); }
    if (done) F.splice(i, 1); else menuMoving = true;
  }
}
function wsdFxFly(f, t) {   // peeled off the stack (a curl), one flip in the air, lands with a bounce + a paper slap
  const S = WS_DESK.stack, M = WS_DESK.mini, k = Math.min(1, t / WS_DESK.fly), e = wsdEase(k);
  const x = S.x + 25 + (f.x1 - S.x - 25) * e, y = S.y + 30 + (f.y1 - S.y - 30) * e - Math.sin(e * Math.PI) * 110;
  let by = 0, end = false; if (k >= 1) { const b = (t - WS_DESK.fly) / WS_DESK.land; if (!f.snd) { f.snd = 1; if (!wsdQuiet()) try { paperSfx(); } catch (er) {} } by = -Math.sin(Math.min(1, b) * Math.PI) * 10; if (b >= 1) { if (WSD.hide === f.p) WSD.hide = null; end = true; } }   // (the landing frame still draws him: the grid behind already skipped the hidden card, and a still menu keeps this frame)
  const sx = k < 1 ? Math.cos(e * Math.PI * 2) : 1, sc = 1 + Math.sin(e * Math.PI) * 0.25;
  ctx.translate(x + M.w / 2, y + by + M.h / 2); ctx.scale(sx * sc, sc); ctx.rotate((1 - e) * -0.2);
  if (Math.abs(sx) < 0.02) return false;
  if (k < 0.5 && sx < 0) { ctx.fillStyle = '#efe8d4'; ctx.fillRect(-M.w / 2, -M.h / 2, M.w, M.h); ctx.strokeStyle = '#b9ae92'; ctx.strokeRect(-M.w / 2, -M.h / 2, M.w, M.h); }   // (the blank back)
  else wsdMini(f.p, -M.w / 2, -M.h / 2, M.w, M.h);
  if (k < 0.25) { const c = 30 * (1 - k * 4); ctx.fillStyle = '#d9d0b8'; ctx.beginPath(); ctx.moveTo(M.w / 2 - c, M.h / 2); ctx.lineTo(M.w / 2, M.h / 2 - c); ctx.lineTo(M.w / 2 - c * 0.8, M.h / 2 - c * 0.8); ctx.closePath(); ctx.fill(); }   // (the curled corner)
  return end;
}
function wsdFxCopy(f, t) {   // a green bar sweeps the glass, the copier shakes twice, the copy slides out warm and curled, then settles on the desk
  const C = WS_DESK.copier, M = WS_DESK.mini;
  if (t < 0.9) { const k = t / 0.9, x = C.x + 14 + k * (C.w - 40); ctx.fillStyle = 'rgba(120,255,140,0.35)'; ctx.fillRect(x - 10, C.y + 42, 30, 42); ctx.fillStyle = 'rgba(160,255,170,0.95)'; ctx.fillRect(x, C.y + 44, 8, 38); return false; }
  if (t < 1.25) return false;
  if (!f.snd) { f.snd = 1; wsdSnd('swoosh', 0.5); }
  const k = Math.min(1, (t - 1.25) / (WS_DESK.copyT - 1.25)), e = wsdEase(k);
  let x1 = 600, y1 = 360; if (f.kind === 'card' && f.p) { const i = WSS.cards.indexOf(f.p), q = wsdSlotXY(Math.max(0, i)); x1 = q.x; y1 = q.y; } else if (f.kind === 'team') { const r = wsdBinderRect(Math.max(0, WSS.teams.length - 1)); x1 = r.x; y1 = r.y; } else { const r = wsdBoxRect(Math.max(0, WSS.leagues.length - 1)); x1 = r.x; y1 = r.y; }
  const x0 = C.x + C.w - 30, y0 = C.y + 100, x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e;
  ctx.translate(x + M.w / 2, y + M.h / 2); ctx.rotate((1 - e) * 0.1);
  ctx.fillStyle = 'rgba(255,200,120,0.18)'; ctx.fillRect(-M.w / 2 - 6, -M.h / 2 - 6, M.w + 12, M.h + 12);   // (warm)
  if (f.kind === 'card' && f.p) wsdMini(f.p, -M.w / 2, -M.h / 2, M.w, M.h); else { ctx.fillStyle = RES.bright; ctx.fillRect(-M.w / 2, -M.h / 2, M.w, M.h); ctx.strokeStyle = RES.line; ctx.strokeRect(-M.w / 2, -M.h / 2, M.w, M.h); ctx.fillStyle = RES.line; ctx.font = wsdF(14); ctx.textAlign = 'center'; ctx.fillText(f.kind === 'team' ? (f.p && f.p.abbr) || 'TEAM' : 'LEAGUE', 0, 0); }
  const cu = 14 * (1 - e); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-M.w / 2, M.h / 2); ctx.quadraticCurveTo(0, M.h / 2 - cu, M.w / 2, M.h / 2); ctx.stroke();   // (the curl)
  if (k >= 1) { if (WSD.hide === f.p) WSD.hide = null; return true; }
  return false;
}

// input: taps act on the press (like the other menu screens), drags (corners, ruler, scale, pins) finish on any end path
function wsdTyK(k, ai) { if (WSD && WSD.ty) { WSD.ty.k = k; WSD.ty.ai = ai; } }
function wsdStamp(x, y) { WSD.fx.push({ k: 'stamp', t0: uiNow() || performance.now(), x, y, snd: 0 }); }
function wsdEdit(p, team, back) { const D = WSD; wsdTypeEnd(); D.ed = { p, team, back: back || 'desk' }; D.abSc = null; D.snapC = null; D.cf = null; D.view = 'card'; D.dr = false; D.drT = 0; D.abPg = 0; }
function wsdOpenBinder(t, where) { const D = WSD; wsdTypeEnd(); wsdStaffFill(t); D.bt = t; D.btIn = where || null; D.snapB = null; D.cf = null; D.sc = null; D.view = 'binder'; D.tab = 'cov'; D.coSel = 'hc'; D.hold = null; D.lv++; wsdTurn('open'); wsdSnd('click', 0.6); }
function wsdOpenBox(m) {
  const D = WSD; wsdTypeEnd(); D.view = 'box'; D.Lm = m; D.sel = null; D.snapL = null; D.cf = null; D.L = WSL[m.id] || null;
  if (!D.L) chore('wsLgLoad', () => { const L = wsdLeague(m.id); if (WSD && WSD.Lm === m) WSD.L = L || { id: m.id, name: m.name, v: 1, teams: {} }; return false; });
}
function wsdTourDesk() { const D = WSD; if (D && (D.view === 'binder' || D.view === 'box') && !wsdUnsaved()) wsdBack(); }   // (the desk tour's next step lights the desk: back from the binder / box it opened)
function wsdBack() {
  const D = WSD; wsdTypeEnd();
  if (D.trash) { wsdTrashOff(false); return; }   // (BACK with the trash on = trash off, deletions undone)
  if (!D.askOk && (D.view === 'card' || D.view === 'binder' || D.view === 'box') && wsdUnsaved()) { D.ask = { t0: uiNow() || performance.now() }; return; }   // (unsaved changes: SAVE & EXIT / DISCARD / KEEP EDITING)
  if (D.view === 'card') { const b = D.ed.back; if (!D.ed.team) wsdSave(); D.ed = null; D.view = b === 'binder' ? 'binder' : 'desk'; return; }
  if (D.view === 'binder' && D.btIn && D.btIn.fr) { wsdTurn('close', { then: () => { D.bt = null; wsdClose(); } }); return; }   // (EDIT TEAM: BACK = the roster screen, unsaved edits dropped)
  if (D.view === 'binder') { wsdBinderKeep(); wsdTurn('close', { then: () => { D.view = D.btIn && D.btIn.L ? 'box' : 'desk'; D.bt = null; } }); return; }
  if (D.view === 'box') { D.view = 'desk'; D.L = null; return; }
  wsdClose();
}
function wsdFrPlain(t) { const c = JSON.parse(JSON.stringify(t)); c.roster = c.roster.map(q => { delete q.wsO; delete q.signedWs; return wsdCopyPlayer(q); }); return wsdFixT(c); }   // (a franchise team as a plain workshop team: the franchise's own fields left behind)
function wsdBinderKeep() { const D = WSD; if (D.btIn && D.btIn.fr) return;   // (a franchise binder writes only on SAVE)
  if (D.btIn && D.btIn.L) wsdLeagueSave(D.btIn.L); else wsdSave(); }
// the menus' tap snap (tapSnapIn, 14) for the workshop's own rects: a press in none of this view's targets moves to the nearest small
// button within TAP_SNAP.reach. The view's big targets (cards, binders, boxes, the card, the sheet, the drawer) go in the list too, so a press on them
// never moves. Touch only; never with the trash on, its tip up or a question open (those take every press).
const WSD_SNAP_L = [], WSD_SNAP_R = [];
function wsdSnapPt(pt) {
  const D = WSD; if (!TOUCH || !D || D.tip || D.trash || D.ask) return pt;
  const L = WSD_SNAP_L; L.length = 0; let ri = 0;
  const add = r => { if (r && r.w > 0) L.push(r); }, box = (x, y, w, h) => { const r = WSD_SNAP_R[ri] || (WSD_SNAP_R[ri] = {}); ri++; r.x = x; r.y = y; r.w = w; r.h = h; L.push(r); };
  add(BACK_BTN); add(TOUR_Q_BTN); if (wsdTrashHere()) add(TRASH_RD.trash);
  if (D.view === 'desk') {
    const M = WS_DESK.mini, n = M.cols * M.rows, C = WSS.cards, B = WS_DESK.binder, nb = B.cols * B.rows, T = WSS.teams;
    add(WS_DESK.stack); add(WSD_B.imp); if (D.from && D.from !== 'start') add(WSD_B.cpMine);
    if (C.length > n) { add(WSD_B.pgL); add(WSD_B.pgR); } if (T.length + 1 > nb) { add(WSD_B.bpgL); add(WSD_B.bpgR); }
    { const mt = WS_DESK.mat, sh = WSD_T.shelf; box(mt.x, mt.y, mt.w, mt.h); box(sh.x, sh.y, sh.w, sh.h); }   // (the scrolled cards / binders: their whole areas, never one card)
    box(WSD_LGR.x, WSD_LGR.y, WSD_LGR.w, WSD_LGR.h); box(WSD_NEWB.x, WSD_NEWB.y, WSD_NEWB.w, WSD_NEWB.h); if (wsdSvList().length) box(WSD_SV.x, WSD_SV.y, WSD_SV.w, WSD_SV.h); if (slotMetas().some(Boolean)) { if (TOUCH) add(WSD_SVBIG[0]); else { add(WSD_SVTAB[0]); add(WSD_SVTAB[1]); } }   // (the scrolled shoebox rows: whole areas)
  } else if (D.view === 'card') {   // (a phone's editor: its magnets, STAR FACTORS, BODY, SAVE, OPTIONS; the card itself never pulls or moves a press)
    if (D.pp || optFanOpen('wsCard')) return pt;   // (a popup / the fan takes the press as it is)
    const P = WSD_T, K = wsdCzR(WS_DESK.card); box(K.x - 28, K.y - 28, K.w + 56, K.h + 56);
    for (let i = 0; i < WSD_POS.length; i++) { const r = wsdPosRect(i); box(r.x, r.y, r.w, r.h); }   // (wsdPosRect hands back one shared object: copied)
    add(P.star); add(P.body); add(P.save); add(P.opt);
  } else { const q = tapSnapIn(pt, L, 0); return q.y < 120 ? q : pt; }   // (binder / box: only the top-corner buttons, never pulled into a sleeve or the shelf)
  return tapSnapIn(pt, L, 0);
}
function wsdDown(pt) {
  const D = WSD; if (!D || D.anim) return;   // (a turning page takes no press)
  if (wsdAskDown(pt)) { D.down = { x: pt.x, y: pt.y, moved: false }; return; }
  D.down = { x: pt.x, y: pt.y, moved: false }; pt = wsdSnapPt(pt);   // (a near miss lands on the nearest button; D.down keeps the finger's own spot for the drag test)
  if (inBtn(pt, BACK_BTN)) { wsdBack(); return; }
  if (inBtn(pt, TOUR_Q_BTN)) { try { tourStart(wsdTourId(), true); } catch (e) {} return; }   // (the tour of the page you are on)
  if (wsdRstDelDown(pt)) return;
  if (D.ty && !(D.ty.r && inBtn(pt, D.ty.r))) wsdTypeEnd();
  if (D.view === 'card') return wsdCardDown(pt);
  if (D.view === 'binder') return wsdBinderDown(pt);
  if (D.view === 'box') return wsdBoxDown(pt);
  const M = WS_DESK.mini, n = M.cols * M.rows, now = uiNow() || performance.now();   // the desk
  if (inBtn(pt, WS_DESK.stack)) {
    if (!wsdRoom('card')) return; const p = wsdNewPlayer('QB'); WSS.cards.push(p); D.pg = Math.floor((WSS.cards.length - 1) / n); wsdCardShow(WSS.cards.length - 1); D.hide = p; D.made++;
    const q = wsdSlotXY(WSS.cards.length - 1); D.fx.push({ k: 'fly', t0: now, p, x1: q.x, y1: q.y, snd: 0 }); wsdSnd('flip', 0.5); wsdSave(); return;
  }
  if (D.from && D.from !== 'start' && inBtn(pt, WSD_B.cpMine)) { wsdNewLeague('mine'); D.fx.push({ k: 'copy', t0: now, kind: 'box', snd: 0 }); return; }
  if (inBtn(pt, WSD_B.imp)) { wsdImport(); return; }
  if (TOUCH && wsdDeskVis(pt, 'm')) {   // (a press on the mat scrolls the cards; a still release opens the one under it: wsdDeskTap)
    let ci = -1; for (let i = D.pg * n; i < Math.min(WSS.cards.length, D.pg * n + n); i++) { const q = wsdSlotXY(i); if (pt.x >= q.x && pt.x <= q.x + M.w && pt.y >= q.y && pt.y <= q.y + M.h) ci = i; }
    if (!D.cSc) D.cSc = flickNew(); flickDown(D.cSc, pt.y); D.drag = { k: 'dsc', i: ci }; return;
  }
  if (TOUCH && wsdDeskVis(pt, 'b')) {   // (the shelf: sideways)
    let bi = -1; for (let j = 0; j <= WSS.teams.length; j++) if (inBtn(pt, wsdBinderRect(j))) bi = j;
    if (!D.bSc) D.bSc = flickNew(); flickDown(D.bSc, pt.x); D.drag = { k: 'bsc', i: bi }; return;
  }
  const C = WSS.cards; if (C.length > n) { const mx = Math.floor((C.length - 1) / n); if (inBtn(pt, WSD_B.pgL)) { D.pg = Math.max(0, D.pg - 1); return; } if (inBtn(pt, WSD_B.pgR)) { D.pg = Math.min(mx, D.pg + 1); return; } }
  if (!TOUCH) for (let i = D.pg * n; i < Math.min(C.length, D.pg * n + n); i++) { const q = wsdSlotXY(i); if (pt.x >= q.x && pt.x <= q.x + M.w && pt.y >= q.y && pt.y <= q.y + M.h) { wsdEdit(C[i], null, 'desk'); return; } }   // (a phone: wsdDeskTap)
  const B = WS_DESK.binder, nb = B.cols * B.rows, T = WSS.teams;
  if (T.length + 1 > nb) { const mx = Math.floor(T.length / nb); if (inBtn(pt, WSD_B.bpgL)) { D.bpg = Math.max(0, D.bpg - 1); return; } if (inBtn(pt, WSD_B.bpgR)) { D.bpg = Math.min(mx, D.bpg + 1); return; } }
  if (!TOUCH) for (let i = 0; i < nb; i++) { const r = wsdBinderRect(i), j = D.bpg * nb + i; if (!inBtn(pt, r) || j > T.length) continue; if (j === T.length) { if (!wsdRoom('team')) return; const t = wsdNewTeam(); T.push(t); wsdSave(); wsdOpenBinder(t, null); } else wsdOpenBinder(T[j], null); return; }
  if (slotMetas().some(Boolean)) {   // (the shelf's FRANCHISE / CAREER tabs; a phone's one button flips between them)
    if (TOUCH && inBtn(pt, WSD_SVBIG[0])) { D.svTab = D.svTab === 'car' ? 'fr' : 'car'; D.svO = 0; return; }
    if (!TOUCH) for (let i = 0; i < 2; i++) if (inBtn(pt, WSD_SVTAB[i])) { D.svTab = i ? 'car' : 'fr'; D.svO = 0; return; }
  }
  if (inBtn(pt, WSD_SV) && wsdSvList().length) { D.drag = { k: 'svs', row: 'sv', x: pt.x, o: D.svO || 0 }; return; }   // (the two shoebox rows: a drag scrolls, a still release opens a box: wsdUp)
  if (inBtn(pt, WSD_NEWB)) { if (wsdRoom('league')) { wsdNewLeague('stock'); D.fx.push({ k: 'copy', t0: now, kind: 'box', snd: 0 }); } return; }
  if (inBtn(pt, WSD_LGR)) { D.drag = { k: 'svs', row: 'lg', x: pt.x, o: D.lgO || 0 }; return; }
}
function wsdCardDown0(pt) {   // (the laptop editor's press; a phone goes through wsdCardDown first)
  const D = WSD, p = D.ed.p, E = WSD_E, now = uiNow() || performance.now();
  for (let i = 0; i < WSD_POS.length; i++) if (inBtn(pt, wsdPosRect(i))) { wsdPosTap(p, i); wsdSnd('click', 0.4); return; }   // (the position buttons)
  if (D.dr) {   // the open drawer sits over the card's bottom edge and the scale: it goes first, and eats taps on its paper
    for (const r of WSD_DR) { if (inBtn(pt, r.m)) { if (wsdCanStep(p, r.k, -1)) wsdStep(p, r.k, -1); return; } if (inBtn(pt, r.p)) { if (wsdCanStep(p, r.k, 1)) wsdStep(p, r.k, 1); return; } }
    const R = E.dr, y0 = WS_DESK.card.y + WS_DESK.card.h - 10; if (pt.x >= R.x && pt.x <= R.x + R.w && pt.y >= y0 && pt.y <= y0 + wsdDrH()) return;
  }
  if (inBtn(pt, E.name)) { wsdType(() => p.name, v => { p.name = v; }, 22, false, E.name); wsdTyK('name'); return; }
  if (inBtn(pt, E.num)) { wsdType(() => p.num, v => { p.num = v.replace(/\D/g, '').slice(0, 2); }, 2, true, E.num); wsdTyK('num'); return; }
  const A = ATTRS[p.group];
  let ci = -1, cd = TOUCH ? WSD_T.corner : 18;   // (the nearest corner within a finger's reach; a corner beats its own number only when the press is nearer the corner)
  for (let i = 0; i < 5; i++) { const q = wsdCorner(i, p.raw[A[i]]), d = Math.hypot(pt.x - q.x, pt.y - q.y); if (d < cd) { cd = d; ci = i; } }
  for (let i = 0; i < 5; i++) {
    const L = wsdCorner(i, WS_DESK.attrMax + 4.5); if (Math.abs(pt.x - L.x) < (TOUCH ? WSD_T.labW : 26) && Math.abs(pt.y - L.y) < (TOUCH ? WSD_T.labH : 22) && !(ci >= 0 && cd < Math.hypot(pt.x - L.x, pt.y - L.y))) { const a = A[i]; wsdType(() => String(p.raw[a]), v => { p.raw[a] = v === '' ? p.raw[a] : +v; wsdRate(p); }, 2, true, null); wsdTyK('attr', i); D.ty.get = () => D.ty.txt == null ? String(p.raw[a]) : D.ty.txt; D.ty.set = v => { D.ty.txt = v; if (v !== '') { p.raw[a] = +v; wsdRate(p); } }; return; }
  }
  if (ci >= 0) { D.drag = { k: 'attr', i: ci }; return; }
  if (inBtn(pt, E.ru)) { D.drag = { k: 'ht' }; wsdMoveTo(pt); return; }
  if (inBtn(pt, E.sc)) { D.drag = { k: 'wt' }; return; }   // (a tap types the weight; a drag swings the needle)
  if (inBtn(pt, WSD_B.abL)) { D.abPg = (D.abPg + WSD_ABC.length - 1) % WSD_ABC.length; D.abSc = null; wsdSnd('flip', 0.4); return; }   // (the arrows flip categories)
  if (inBtn(pt, WSD_B.abR)) { D.abPg = (D.abPg + 1) % WSD_ABC.length; D.abSc = null; wsdSnd('flip', 0.4); return; }
  if (wsdAbIn(pt)) { if (!D.abSc) D.abSc = flickNew(); flickDown(D.abSc, pt.y); D.drag = { k: 'abs' }; return; }   // (a drag scrolls the sheet, a tap peels: wsdSheetTap on the release)
  if (inBtn(pt, WSD_B.extras)) { D.dr = !D.dr; D.drT = now; return; }
  if (inBtn(pt, WSD_B.face)) { wsdTypeEnd(); coachOpen('workshop', false, { face: p.face, name: p.name, done: f => { p.face = f; wsdLook(p); if (D.ed && D.ed.team) wsdBinderKeep(); else wsdSave(); } }); return; }   // (the coach creator on his face: player rows only)
  if (inBtn(pt, WSD_B.save)) { wsdRate(p); if (D.snapC && D.snapC.o === p) D.snapC.s = JSON.stringify(p); if (D.ed.team) wsdBinderKeep(); else wsdSave(); wsdStamp(WS_DESK.card.x + WS_DESK.card.w - 70, WS_DESK.card.y + WS_DESK.card.h - 60); return; }
  if (inBtn(pt, WSD_B.exp)) { wsdExport('card', p); return; }
  if (inBtn(pt, WSD_B.cimp)) { wsdImport(p); return; }   // (a player file into this card: RESET puts him back)
  if (inBtn(pt, WSD_B.copy)) { if (!wsdRoom('card')) return; const q = wsdCopyPlayer(p); WSS.cards.push(q); D.hide = q; D.pg = Math.floor((WSS.cards.length - 1) / (WS_DESK.mini.cols * WS_DESK.mini.rows)); wsdCardShow(WSS.cards.length - 1); wsdSave(); D.ed = null; D.view = 'desk'; D.fx.push({ k: 'copy', t0: now, kind: 'card', p: q, snd: 0 }); return; }
  if (D.ed.team && inBtn(pt, WSD_B.out)) { if (!wsdRoom('card')) return; const t = D.ed.team, i = t.roster.indexOf(p); if (i >= 0) t.roster.splice(i, 1); WSS.cards.push(p); wsdBinderKeep(); wsdSave(); D.ed = null; D.view = 'binder'; D.tab = 'slv'; return; }
}
function wsdSheetTap(pt) {   // a tap on the sticker sheet: peel one on, or the one on off
  const D = WSD, p = D.ed.p, now = uiNow() || performance.now(), L = wsdAbList(p), i = Math.floor((pt.y - WSD_AB.top() + (D.abSc ? D.abSc.v : 0)) / WSD_AB.row), k = L[i]; if (!k) return;
  if (p.ability === k) { p.ability = null; p.tier = null; wsdSnd('tear', 0.4); }   // peeled off
  else { p.ability = k; p.tier = ABIL_DEFS[k].tier; D.fx.push({ k: 'stick', t0: now, x0: S.x + 25, y0: wsdAbY(i), x1: WS_DESK.card.x + WS_DESK.card.w - 34, y1: WS_DESK.card.y + 92 }); }
}
function wsdStep(p, k, s) {   // the drawer's - / + buttons
  const W_ = WS_DESK;
  if (k === 'age') p.age = Math.max(W_.age[0], Math.min(W_.age[1], p.age + s));
  else if (k === 'pot') { const P = Math.max(p.stars, Math.min(5, p.potential + s * 0.5)); p.potPts = Math.max(scoreOf(p), STAR_AT + (P - 1) * 2 * STAR_HALF); p.potential = starsOfScore(p.potPts); }   // (never under his rating)
  else if (k === 'sal') p.salary = Math.max(W_.sal[0], Math.min(W_.sal[1], Math.round((p.salary + s * (p.salary >= 10 ? 1 : 0.5)) * 2) / 2));
  else if (k === 'yrs') p.years = Math.max(W_.yrs[0], Math.min(W_.yrs[1], p.years + s));
  else if (k === 'hand') p.hand = p.hand === 'L' ? 'R' : 'L';
}
function wsdDeskTap(g) {   // phone: a still tap on a scrolled list = what the old press did
  const D = WSD, T = WSS.teams;
  if (g.k === 'dsc') { if (g.i >= 0 && WSS.cards[g.i]) wsdEdit(WSS.cards[g.i], null, 'desk'); }
  else if (g.k === 'bsc') { if (g.i === T.length) { if (!wsdRoom('team')) return; const t = wsdNewTeam(); T.push(t); wsdSave(); wsdOpenBinder(t, null); } else if (g.i >= 0 && T[g.i]) wsdOpenBinder(T[g.i], null); }
  else if (g.k === 'trs' && g.i >= 0 && WSS.cards[g.i]) D.hold = D.hold === WSS.cards[g.i] ? null : WSS.cards[g.i];
}
function wsdMoveTo(pt) {   // a drag in progress
  const D = WSD, g = D && D.drag; if (!g) return;
  if (g.cz) { const q = wsdCzIn(pt); pt = { x: q.x, y: q.y }; }   // (phone: a drag that began on the card works in the card's own units)
  if (g.k === 'attr') {
    const p = D.ed.p, a = -Math.PI / 2 + g.i * Math.PI * 2 / 5, pr = (pt.x - WSD_E.cx) * Math.cos(a) + (pt.y - WSD_E.cy) * Math.sin(a);
    const v = Math.round((pr - WSD_E.r0) / (WSD_E.r1 - WSD_E.r0) * WS_DESK.attrMax), at = ATTRS[p.group][g.i];
    if (v !== p.raw[at]) { p.raw[at] = v; wsdRate(p); }
  } else if (g.k === 'ht') D.ed.p.ht = wsdRulerAt(WSD_E.ru, WS_DESK.ht, pt.y);
  else if (g.k === 'wt' && D.down && D.down.moved && !TOUCH) {   // (a phone types the weight, no needle swing)
    D.ed.p.wt = wsdScaleAt(WSD_E.sc, WS_DESK.wt, pt.x); }
  else if (g.k === 'pin') { g.vx = pt.x - 30 - g.x; g.x = pt.x - 30; g.y = pt.y; }
  else if (g.k === 'scr' && D.down && D.down.moved) D.sc.t[g.s] = g.o - (pt.y - g.y);
  else if (g.k === 'abs' && D.abSc) flickMove(D.abSc, pt.y);
  else if (g.k === 'dsc' && D.cSc) flickMove(D.cSc, pt.y); else if (g.k === 'bsc' && D.bSc) flickMove(D.bSc, pt.x); else if (g.k === 'trs' && D.trSc) flickMove(D.trSc, pt.x);   // (phone: the desk's / tray's scrolled lists)   // (the sticker sheet dragged)   // (a sleeve page dragged)
}
function wsdUp(pt, cancel) {
  const D = WSD; if (!D || !D.drag) { if (D) D.down = null; return; }
  const g = D.drag; D.drag = null;
  const moved = D.down && pt && Math.hypot(pt.x - D.down.x, pt.y - D.down.y) > 6; D.down = null;
  if (g.k === 'abs' && D.abSc) flickUp(D.abSc, cancel || !pt);   // (the sheet keeps its glide)
  if (g.k === 'dsc' || g.k === 'bsc' || g.k === 'trs') { const S = g.k === 'dsc' ? D.cSc : g.k === 'bsc' ? D.bSc : D.trSc; if (S && flickUp(S, cancel || !pt)) wsdDeskTap(g); return; }
  if (cancel || !pt) return;
  if (g.k === 'svs') { if (Math.abs(pt.x - g.x) <= 6) { if (g.row === 'lg') wsdLgTap(pt); else wsdSvTap(pt); } return; }
  if (g.k === 'scr') { if (!moved) wsdSleeveTap(pt); return; }
  if (g.k === 'abs') { if (!moved) wsdSheetTap(pt); return; }
  if (g.k === 'ht' && !moved) { const p = D.ed.p; wsdType(() => String(p.ht), v => { p.ht = v; }, 2, true, null); wsdTyK('ht'); D.ty.set = v => { D.ty.txt = v; const n = +v; if (n >= WS_DESK.ht[0] && n <= WS_DESK.ht[1]) p.ht = n; }; D.ty.get = () => D.ty.txt == null ? String(p.ht) : D.ty.txt; }
  else if (g.k === 'wt' && !moved) { const p = D.ed.p; wsdType(() => String(p.wt), v => { p.wt = v; }, 3, true, null); wsdTyK('wt'); D.ty.set = v => { D.ty.txt = v; const n = +v; if (n >= WS_DESK.wt[0] && n <= WS_DESK.wt[1]) p.wt = n; }; D.ty.get = () => D.ty.txt == null ? String(p.wt) : D.ty.txt; }
  else if (g.k === 'pin') {
    if (!moved) { D.sel = D.sel === g.slot ? null : g.slot; return; }
    const dv = wsdDivs(); let best = null, bd = 50;
    for (let d = 0; d < dv.length; d++) for (let i = 0; i < dv[d].keys.length; i++) { const q = wsdPinXY(d, i), dd = Math.hypot(pt.x - 30 - q.x, pt.y - q.y); if (dd < bd && dv[d].keys[i] !== g.slot) { bd = dd; best = dv[d].keys[i]; } }
    if (best && wsdSvFork()) { const L = D.L, a = L.teams[g.slot]; L.teams[g.slot] = L.teams[best]; L.teams[best] = a; D.fx.push({ k: 'swap', t0: uiNow() || performance.now() }); D.swaps = (D.swaps || 0) + 1; wsdSnd('thud', 0.6); D.dirty = true; }   // (they trade slots)
  }
}
canvas.addEventListener('pointermove', e => { if (WSD && WSD.drag && results && results.screen === 'workshop') { const p = pointerPos(e); if (WSD.down && Math.hypot(p.x - WSD.down.x, p.y - WSD.down.y) > 6) WSD.down.moved = true; if (WSD.drag.k === 'svs') wsdSvMove(p); else wsdMoveTo(p); } });
canvas.addEventListener('pointerup', e => { if (WSD) wsdUp(pointerPos(e), false); });
for (const t of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(t, () => { if (WSD) wsdUp(null, true); });
window.addEventListener('touchend', () => { if (WSD && WSD.drag) wsdUp(null, true); }); window.addEventListener('touchcancel', () => { if (WSD) wsdUp(null, true); });
function wsdBinderDown(pt) {
  const D = WSD, t = D.bt, now = uiNow() || performance.now();
  for (const [id, , key] of WSD_TABS) if (inBtn(pt, WSD_B[key])) { wsdTabTo(id); return; }
  if (inBtn(pt, WSD_B.bSave)) { if (D.btIn && D.btIn.fr) { if (wsdFrSave()) wsdStamp(1080, 560); return; } if (D.snapB && D.snapB.o === t) D.snapB.s = JSON.stringify(t); wsdBinderKeep(); wsdStamp(1080, 560); return; }   // (a franchise binder: SAVE writes the team back)
  if (inBtn(pt, WSD_B.bExp)) { wsdExport('team', D.btIn && D.btIn.fr ? wsdFrPlain(t) : t); return; }
  if (inBtn(pt, WSD_B.bImp)) { wsdImport({ team: t }); return; }   // (a team file replaces this binder, a player file goes on its bench)
  if (inBtn(pt, WSD_B.bCopy)) { const c = D.btIn && D.btIn.fr ? wsdFrPlain(t) : wsdFixT(JSON.parse(JSON.stringify(t))); c.id = wsdId('t'); wsdTurn('close', { then: () => { D.view = 'desk'; D.bt = null; wsdCopyIn('team', c); } }); return; }
  if (D.tab === 'co') return wsdCoachDown(pt);
  if (D.tab === 'cov') {
    for (let i = 0; i < WSD_FLD.length; i++) { const [k, , mx] = WSD_FLD[i], r = wsdFieldRect(i); if (inBtn(pt, r)) { wsdType(() => t[k], v => { t[k] = k === 'abbr' ? v.toUpperCase().replace(/[^A-Z]/g, '') : v.toUpperCase(); }, mx, false, r); wsdTyK(k); return; } }
    { const ck = wsdColHit(pt, t); if (ck) { D.colT = ck; wsdSnd('click', 0.3); return; } }   // (tap the part itself, or its swatch)
    for (let i = 0; i < WS_DESK.pencils.length; i++) if (inBtn(pt, wsdPencilRect(i))) { wsdColSet(t, D.colT, WS_DESK.pencils[i]); wsdSnd('scratch', 0.4, { fade: 60, tag: 'wsp' }); return; }
    if (inBtn(pt, wsdClimRect())) { const ks = Object.keys(WX_CLIMATE).filter(k => NFL[k]), i = ks.indexOf(t.climate); t.climate = ks[(i + 1) % ks.length]; return; }
    const B = WSD_LGB, sh = WS_DESK.shapes;
    if (inBtn(pt, B[4])) { wsdLogoImport(t); return; }
    if ((inBtn(pt, B[0]) || inBtn(pt, B[1]) || inBtn(pt, B[2])) && t.logo && t.logo.img) { delete t.logo.img; D.lv++; D.lgT = now; wsdSnd('stamp', 0.4); return; }   // (a picture logo: the stamp tools turn it back into a stamp)
    if (inBtn(pt, B[0]) || inBtn(pt, B[1])) { wsdLogoOn(t); const i = sh.indexOf(t.logo.shape); t.logo.shape = sh[(i + (inBtn(pt, B[0]) ? sh.length - 1 : 1)) % sh.length]; D.lgT = now; wsdSnd('stamp', 0.4); return; }
    if (inBtn(pt, B[2])) { const was = !!t.logo; wsdLogoOn(t); if (was) { wsdType(() => t.logo.text, v => { t.logo.text = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2); D.lv++; }, 2, false, B[2]); wsdTyK('lgt'); } D.lgT = now; return; }
    if (t.logo && t.src && inBtn(pt, B[3])) { t.logo = null; D.lv++; return; }
    return;
  }
  const sd = wsdPageAt(pt);
  if (sd >= 0) { if (!D.sc) D.sc = { t: [0, 0], v: [0, 0] }; D.drag = { k: 'scr', s: sd, y: pt.y, o: D.sc.t[sd] }; return; }   // (a page: a drag scrolls it, a tap acts on the release: wsdSleeveTap)
  const T = WSD_TRAY, C = WSS.cards, n = T.n;
  if (TOUCH && wsdDeskVis(pt, 't')) {   // (a press on the tray scrolls it; a still release picks the card: wsdDeskTap)
    if (!D.trSc) D.trSc = flickNew(); let ci = -1; for (let i = 0; i < C.length; i++) { const x = T.x + i * T.dx - D.trSc.v; if (pt.x >= x - (T.dx - T.w) / 2 && pt.x <= x + T.w + (T.dx - T.w) / 2) ci = i; }
    flickDown(D.trSc, pt.x); D.drag = { k: 'trs', i: ci }; return;
  }
  if (C.length > n) { if (inBtn(pt, WSD_B.trL)) { D.tr = Math.max(0, D.tr - 1); return; } if (inBtn(pt, WSD_B.trR)) { D.tr = Math.min(Math.floor((C.length - 1) / n), D.tr + 1); return; } }
  for (let i = D.tr * n; i < Math.min(C.length, D.tr * n + n); i++) { const x = T.x + (i - D.tr * n) * T.dx; if (pt.x >= x - (T.dx - T.w) / 2 && pt.x <= x + T.w + (T.dx - T.w) / 2 && pt.y >= 620 && pt.y <= H) { D.hold = D.hold === C[i] ? null : C[i]; return; } }   // (the whole slot, down to the screen's edge: a finger needs no aim)
}
const WSD_TRAY = { n: 6, x: 178, dx: 76, y: 630, w: 62, h: 85 };   // the sleeves page's loose-card tray, bigger cards
function wsdSwapOK(c, p) { return !!(c && p && p.group === c.group); }   // a slid-in card replaces only a man of his own position (WR onto WR); onto anyone else he is added
function wsdSleeveTap(pt) {   // a tap (no drag) on a sleeve page
  const D = WSD, t = D.bt, now = uiNow() || performance.now(), S = wsdSleeves(t), sd = wsdPageAt(pt);
  for (const e of S) {
    if (e[3] !== sd) continue; const r = wsdSleeveRect(e); if (!inBtn(pt, r)) continue; const g0 = e[0], p = e[2];
    if (p && !D.hold) { wsdEdit(p, t, 'binder'); return; }
    const g = D.hold ? D.hold.group : g0, sd2 = wsdSideOf(g), firstK = g === 'K' && !t.roster.some(x => x.group === 'K');   // (a card keeps its own position: it lands on its own side's page)
    const swap = wsdSwapOK(D.hold, p);
    if (!firstK && !swap && wsdSideN(t, sd2) >= WS_DESK.sideMax) { D.shk = { s: sd2, t0: now }; wsdSnd('thud', 0.4); return; }   // a full side refuses another card
    const j = { x: r.x, y: r.y, w: r.w, h: r.h };
    if (D.hold) {   // a held loose card slides in, keeping his position (onto a filled sleeve: in his place)
      const c = D.hold, q = wsdCopyPlayer(c);
      const i = swap ? t.roster.indexOf(p) : -1; if (i >= 0) t.roster.splice(i, 1, q); else t.roster.push(q);
      D.slid++; D.fx.push({ k: 'slide', t0: now, p: q, r: j }); wsdSnd('swoosh', 0.4); wsdBinderKeep(); return;   // (the loose card stays on the desk and in the hand: sleeve him again anywhere)
    }
    const q = wsdNewPlayer(WS_DESK.tagOf[g][0]);   // NEW PLAYER: a blank one (offense WR, defense CB: change it on his card)
    t.roster.push(q); D.fx.push({ k: 'slide', t0: now, p: q, r: j }); wsdBinderKeep(); return;
  }
}
function wsdBoxDown(pt) {
  const D = WSD; let L = D.L; if (!L) return;
  if (L.sv && wsdSvEdit(pt)) { L = wsdSvFork(); if (!L) return; }
  if (inBtn(pt, { x: 960, y: 100, w: 290, h: 50 })) { wsdType(() => L.name, v => { L.name = v.toUpperCase(); D.dirty = true; }, 22, false, { x: 960, y: 100, w: 290, h: 50 }); wsdTyK('lname'); return; }
  if (inBtn(pt, WSD_B.use)) { WSS.active = WSS.active === L.id ? null : L.id; wsdSave(); return; }
  if (inBtn(pt, WSD_B.xSave)) { wsdLeagueSave(L); wsdSave(); D.dirty = false; wsdStamp(830, 560); return; }
  if (inBtn(pt, WSD_B.xExp)) { wsdExport('league', L); return; }
  if (inBtn(pt, WSD_B.xImp)) { wsdImport({ league: L }); return; }   // (a league file replaces this shoebox's teams, a team file goes into the picked pin's slot)
  if (D.sel && inBtn(pt, WSD_B.open)) { wsdOpenBinder(L.teams[D.sel], { L, slot: D.sel }); return; }
  if (D.sel && (inBtn(pt, WSD_B.repL) || inBtn(pt, WSD_B.repR))) { const n = Math.ceil(wsdRepList().length / (WSD_REP.cols * WSD_REP.rows)); D.rpg = (D.rpg + (inBtn(pt, WSD_B.repL) ? n - 1 : 1)) % n; wsdSnd('flip', 0.4); return; }
  if (D.sel) { const o = wsdRepAt(pt); if (o) { const nt = o.desk ? wsdFixT(JSON.parse(JSON.stringify(o.t))) : wsdTeamOf(o.k, ROSTER[o.k]); nt.id = wsdId('t'); L.teams[D.sel] = nt; D.dirty = true; wsdSnd('thud', 0.5); return; } }
  const dv = wsdDivs();
  for (let d = 0; d < dv.length; d++) for (let i = 0; i < dv[d].keys.length; i++) { const q = wsdPinXY(d, i); if (pt.x >= q.x - 10 && pt.x <= q.x + 160 && pt.y >= q.y - 20 && pt.y <= q.y + 18) { D.drag = { k: 'pin', slot: dv[d].keys[i], x: q.x, y: q.y, vx: 0, t0: uiNow() || performance.now() }; return; } }
}

// --- workshop: EDIT on the franchise roster (v0.81): ONE button where COPY TEAM was opens a paper menu (EDIT TEAM / COPY TEAM / EXPORT TEAM); EDIT TEAM = the binder on a working copy, SAVE writes it back (wsApplyTeam in 14)
const WSD_RM = { box: { x: 450, y: 200, w: 380, h: 300 }, items: [['EDIT TEAM', 'edit'], ['COPY TEAM', 'copy'], ['EXPORT TEAM', 'exp']] };
let wsdRM = null;   // the open menu: { team }
const wsdFrOn = () => typeof season !== 'undefined' && !!season && !!season.team && !GAMEMODE.side && !(typeof tut !== 'undefined' && tut);   // (a franchise: the roster's button is EDIT)
const WSD_RM_B = WSD_RM.items.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));   // one button object per item, kept frame to frame: menuBtn's hover easing / press look stick to it
function wsdRmRect(i) { const B = WSD_RM.box, b = WSD_RM_B[i]; b.x = B.x + 40; b.y = B.y + 74 + i * 68; b.w = B.w - 80; b.h = 54; return b; }
function wsdRmDraw() {   // dim + uiModal like every popup
  const B = WSD_RM.box; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H); uiModal();
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(B.x + 6, B.y + 8, B.w, B.h); ctx.fillStyle = RES.bright; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(B.x, B.y, B.w, B.h);
  ctx.fillStyle = RES.line; ctx.font = wsdF(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${(NFL[wsdRM.team] || {}).nick || wsdRM.team}`.toUpperCase(), B.x + B.w / 2, B.y + 36, B.w - 30);
  for (let i = 0; i < WSD_RM.items.length; i++) menuBtn(wsdRmRect(i), WSD_RM.items[i][0], i === 0 ? IN_GAME_PAPER.yellow : RES.bright, 20);
}
function wsdRmClick(p) {   // (from rosterClick while the menu is up: a click off its buttons closes it)
  const k = wsdRM.team; let it = null; for (let i = 0; i < WSD_RM.items.length; i++) if (inBtn(p, wsdRmRect(i))) it = WSD_RM.items[i][1];
  wsdRM = null; if (!it || !ROSTER[k]) return;
  if (it === 'copy') wsdCopyIn('team', wsdTeamOf(k, ROSTER[k]));
  else if (it === 'exp') { const t = wsdTeamLive(k); for (const q of t.roster) { delete q.wsO; for (const f of WS_DESK.strip) delete q[f]; } wsdExport('team', t); }
  else wsdFrEdit(k);
}
function wsdTeamLive(k) {   // slot k as it is in this franchise (identity incl. a custom one), roster deep-copied with every field kept; wsO = his name when the edit began (renames follow it)
  const T = wsdTeamOf(k, []), n = NFL[k] || {}, id = typeof WSE === 'object' && WSE.cur && WSE.cur[k];
  T.abbr = n.abbr || k; T.ez = n.ez || n.nick || k;
  if (id) for (const f of ['src', 'city', 'nick', 'abbr', 'ez', 'helmet', 'home', 'away', 'alt', 'logo', 'climate']) if (id[f] != null) T[f] = JSON.parse(JSON.stringify(id[f]));
  T.roster = (ROSTER[k] || []).map(p => { const q = JSON.parse(JSON.stringify(p)); q.wsO = p.name; return q; });
  const S = STAFF[k]; if (S) T.staff = JSON.parse(JSON.stringify({ hc: S.hc && S.hc.name ? S.hc : undefined, oc: S.oc, dc: S.dc, tend: S.tend }));
  if (typeof wsFixTeam === 'function') try { wsFixTeam(T, true); } catch (e) { console.warn('wsFixTeam', e); }
  return T;
}
function wsdFrEdit(k) {
  if (OFF) { try { ioToast('FINISH THIS OFFSEASON STEP FIRST'); } catch (e) {} return; }   // (a trade / the draft / a negotiation may be mid-step: never guess)
  const t = wsdTeamLive(k); wsdOpen(results.screen); wsdOpenBinder(t, { fr: k });
}
function wsdFrSave() {   // SAVE in a franchise binder: the working copy into the live franchise
  const D = WSD, k = D.btIn.fr, t = D.bt, seen = new Set();
  for (const p of t.roster) { const nm = String(p.name || '').trim(); if (seen.has(nm)) { try { ioToast(`TWO MEN NAMED ${nm.toUpperCase()}`); } catch (e) {} return false; } seen.add(nm); }
  const old = ROSTER[k] || [], had = new Set(old.map(p => p.name)), kept = new Set(), ren = [];
  for (const p of t.roster) {
    if (p.wsO && had.has(p.wsO)) { kept.add(p.wsO); if (p.wsO !== p.name) ren.push([p.wsO, p.name]); }
    else if (!p.signedWs) { p.signed = true; p.newWk = 2; p.signedWs = 1; }   // (a man added from a loose card: what a signed free agent gets)
  }
  for (const p of old) if (!kept.has(p.name)) { p.from = k; FA_POOL.push(p); }   // removed men become free agents (never deleted)
  const c = JSON.parse(JSON.stringify(t)); for (const q of c.roster) { delete q.wsO; delete q.signedWs; }
  wsApplyTeam(k, c, { staff: true });
  wsdRenameAll(k, ren);
  try { depthSync(k); } catch (e) {}
  for (const p of t.roster) p.wsO = p.name;   // (the working copy now matches the live team)
  D.snapB = { o: t, j: JSON.stringify(t) };
  try { autosaveSoon(true); } catch (e) {}
  return true;
}
function wsdRenameAll(k, ren) {   // a renamed man keeps what was keyed by his name (the record book is not moved: its lines keep the old name)
  for (const [a, b] of ren) {
    if (PST[a] && !PST[b]) { PST[b] = PST[a]; delete PST[a]; }
    if (LPST[a] && !LPST[b]) { LPST[b] = LPST[a]; delete LPST[a]; }
    const walk = o => { if (!o || typeof o !== 'object') return; for (const key of Object.keys(o)) { if (o[key] === a) o[key] = b; else walk(o[key]); } };
    if (LEAGUE && LEAGUE.depth) walk(LEAGUE.depth);   // (depth locks: slot -> name)
    if (krTags[k] === a) krTags[k] = b;
    if (a in TR_TAGS) { TR_TAGS[b] = TR_TAGS[a]; delete TR_TAGS[a]; }
    const bat = career && career.prac && career.prac.bat; if (Array.isArray(bat)) for (const x of bat) { if (x.a === a) x.a = b; if (x.b === a) x.b = b; }
    for (const h of HOF) if (h && h.p && h.p.name === a) h.p.name = b;
  }
  if (ren.length) bigSave(pstKey(HOF_KEY), HOF);   // (the renamed cards kept)
  if (ren.length) try { localStorage.setItem(KR_KEY, JSON.stringify(krTags)); localStorage.setItem(TR_TAG_KEY, JSON.stringify(TR_TAGS)); } catch (e) {}
}
// BACK with unsaved changes asks first: SAVE & EXIT / DISCARD / KEEP EDITING (card, binder, shoebox)
const WSD_ASK = { box: { x: 410, y: 210, w: 460, h: 300 }, b: [['SAVE & EXIT', 'save'], ['DISCARD', 'drop'], ['KEEP EDITING', 'stay']] };
function wsdAskRect(i) { const B = WSD_ASK.box; WSD_R.x = B.x + 50; WSD_R.y = B.y + 92 + i * 64; WSD_R.w = B.w - 100; WSD_R.h = 52; return WSD_R; }
function wsdUnsaved() {   // changed since it opened or was last SAVEd
  const D = WSD; if (D.view === 'box') return !!D.L && !!D.dirty;
  const o = wsdRdObj(); if (!o) return false; const S = D[o[1]];
  return !!S && S.o === o[0] && JSON.stringify(o[0]) !== (S.s || S.j);
}
function wsdAskDraw() {
  const D = WSD, B = WSD_ASK.box; if (!D.ask) return;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(B.x + 6, B.y + 8, B.w, B.h); ctx.fillStyle = RES.bright; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(B.x, B.y, B.w, B.h);
  ctx.fillStyle = RES.line; ctx.font = wsdF(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('UNSAVED CHANGES', B.x + B.w / 2, B.y + 46, B.w - 30);
  for (let i = 0; i < WSD_ASK.b.length; i++) menuBtn(Object.assign({}, wsdAskRect(i)), WSD_ASK.b[i][0], i === 0 ? IN_GAME_PAPER.go : i === 1 ? IN_GAME_PAPER.red : RES.bright, 20);
}
function wsdAskDown(pt) {   // true = used (the popup is modal)
  const D = WSD; if (!D.ask) return false;
  let k = null; for (let i = 0; i < WSD_ASK.b.length; i++) if (inBtn(pt, wsdAskRect(i))) k = WSD_ASK.b[i][1];
  if (!k) return true;
  D.ask = null; if (k === 'stay') return true;
  const o = wsdRdObj();
  if (k === 'save') {
    if (D.view === 'card') { wsdRate(D.ed.p); if (D.ed.team) wsdBinderKeep(); else wsdSave(); }
    else if (D.view === 'binder') { if (D.btIn && D.btIn.fr) { if (!wsdFrSave()) return true; } else wsdBinderKeep(); }
    else if (D.view === 'box' && D.L) { wsdLeagueSave(D.L); wsdSave(); D.dirty = false; }
  } else {   // DISCARD: put back what it held when it opened (in place, like RESET)
    const S = o && D[o[1]];
    if (S && S.o === o[0]) { const v = JSON.parse(S.j); for (const key of Object.keys(o[0])) delete o[0][key]; Object.assign(o[0], v); D.lv++; }
    else if (D.view === 'box' && D.Lm) delete WSL[D.Lm.id];   // (no snapshot yet: the body is read again from storage next time)
    if (D.view === 'card' && D.ed.team) wsdBinderKeep();
    D.dirty = false;
  }
  D.askOk = true; try { wsdBack(); } finally { if (WSD) WSD.askOk = false; }
  return true;
}
// --- workshop reset and delete (v0.81): RESET puts back what the view held when it opened (same object, so the binder / league still points at it), next to COPY;
// --- trash can (shared: the workshop desk and the gallery)
// grey can = off, red button with a white X = on: a tap deletes what is under it at once; the green check beside it keeps the deletions, the X (or BACK) puts
// everything back. The first press shows what it does, once per account (WSS.trashTip). A screen hands trashDown its own adapter
// S = { st() (its live trash state, .n = deletions), here() (the can is shown), tip() / tipSet(v) (the open tip), on(), off(keep), hit(pt), pre() (optional) }.
const TRASH_RD = { trash: { x: 1144, y: 14, w: 50, h: 50 }, ok: { x: 1084, y: 14, w: 50, h: 50 }, tip: { x: 370, y: 170, w: 540, h: 380 }, ballT: 0.8 };   // the can (left of ?), its green check, the one-time tip, the paper ball (s)
const TRASH_TIP = ['Tap the trash can: it turns red.', 'Tap anything to delete it right away.', 'The green check keeps what you deleted.', 'Tap the white X to bring it all back.'];
const TRASH_TB = { x: 0, y: 0, w: 180, h: 56 };   // (the tip's GOT IT, placed by trashTipBtn)
function trashIco(b) {   // a pencilled trash can
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + 2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 11, cy - 9); ctx.lineTo(cx - 8, cy + 13); ctx.lineTo(cx + 8, cy + 13); ctx.lineTo(cx + 11, cy - 9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 14, cy - 12); ctx.lineTo(cx + 14, cy - 12); ctx.moveTo(cx - 4, cy - 16); ctx.lineTo(cx + 4, cy - 16); ctx.moveTo(cx - 3.5, cy - 4); ctx.lineTo(cx - 2.5, cy + 9); ctx.moveTo(cx + 3.5, cy - 4); ctx.lineTo(cx + 2.5, cy + 9); ctx.stroke();
}
function trashXIco(b) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 10, cy - 10); ctx.lineTo(cx + 10, cy + 10); ctx.moveTo(cx + 10, cy - 10); ctx.lineTo(cx - 10, cy + 10); ctx.stroke(); }   // the trash is on: a pencilled X turns it off
function trashOkIco(b) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 12, cy); ctx.lineTo(cx - 3, cy + 10); ctx.lineTo(cx + 13, cy - 11); ctx.stroke(); }
function trashBtns(T, here) { if (!here && !T) return; menuBtn(TRASH_RD.trash, '', T ? IN_GAME_PAPER.red : IN_GAME_PAPER.off, 20, T ? trashXIco : trashIco); if (T && T.n) menuBtn(TRASH_RD.ok, '', IN_GAME_PAPER.go, 20, trashOkIco); }   // (T = the screen's live trash state)
function trashTipDraw(tip) {   // the trash can's one-time note
  const B = TRASH_RD.tip; if (!tip) return;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-PAD, 0, W + 2 * PAD, H); uiModal();
  ctx.fillStyle = 'rgba(40,25,10,0.35)'; ctx.fillRect(B.x + 6, B.y + 8, B.w, B.h); ctx.fillStyle = '#fff3a0'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.strokeStyle = RES.line; ctx.lineWidth = 2.5; ctx.strokeRect(B.x, B.y, B.w, B.h);
  trashIco({ x: B.x + 24, y: B.y + 22, w: 50, h: 50 }); ctx.fillStyle = IN_GAME_PAPER.red; ctx.globalAlpha = 0.9; ctx.fillRect(B.x + 24, B.y + 22, 50, 50); ctx.globalAlpha = 1; trashIco({ x: B.x + 24, y: B.y + 22, w: 50, h: 50 });
  ctx.fillStyle = RES.line; ctx.font = wsdF(26); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('THE TRASH CAN', B.x + 90, B.y + 47);
  ctx.font = wsdF(18); for (let i = 0; i < TRASH_TIP.length; i++) ctx.fillText(TRASH_TIP[i], B.x + 30, B.y + 112 + i * 44, B.w - 60);
  menuBtn(trashTipBtn(), 'GOT IT', IN_GAME_PAPER.go, 22);
}
function trashTipBtn() { const B = TRASH_RD.tip; TRASH_TB.x = B.x + B.w / 2 - 90; TRASH_TB.y = B.y + B.h - 80; return TRASH_TB; }
function trashDown(pt, S) {   // true = used (a screen calls it before its own clicks)
  if (S.tip()) { if (inBtn(pt, trashTipBtn())) { S.tipSet(null); wsdLoad().trashTip = 1; wsdSave(); S.on(); } return true; }   // (modal; GOT IT turns the trash on)
  const T = S.st();
  if ((S.here() || T) && inBtn(pt, TRASH_RD.trash)) { if (S.pre) S.pre(); if (T) S.off(false); else if (!wsdLoad().trashTip) S.tipSet({ t0: uiNow() || performance.now() }); else S.on(); return true; }
  if (T && T.n && inBtn(pt, TRASH_RD.ok)) { S.off(true); return true; }
  if (T) { if (inBtn(pt, BACK_BTN)) return false; S.hit(pt); return true; }   // (trash on: a tap deletes, nothing opens)
  return false;
}
function trashBall(f, t) {   // the deleted thing crumples into a paper ball and drops off the page (f = { t0, r, c })
  const T = TRASH_RD.ballT, r = f.r, cx = r.x + r.w / 2, cy = r.y + r.h / 2, k = Math.min(1, t / (T * 0.35)), fall = Math.max(0, t - T * 0.35) / (T * 0.65);
  const w = r.w + (44 - r.w) * k, h = r.h + (44 - r.h) * k, y = cy + fall * fall * 520, rot = fall * 4;
  ctx.globalAlpha = 1 - Math.max(0, fall - 0.7) / 0.3; ctx.translate(cx, y); ctx.rotate(rot);
  ctx.fillStyle = k < 1 ? '#f3eedf' : '#ece6d4'; ctx.strokeStyle = 'rgba(80,70,50,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, q = 0.5 + 0.12 * ((i * 7) % 3) * k; const px = Math.cos(a) * w * q, py = Math.sin(a) * h * q; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); if (f.c) { ctx.fillStyle = f.c; ctx.globalAlpha *= 0.5; ctx.fill(); }
  if (k >= 1) { ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(4, 2); ctx.lineTo(-4, 10); ctx.moveTo(8, -10); ctx.lineTo(2, -2); ctx.stroke(); }
  return t > T;
}
// the workshop's RESET (per view, beside COPY) and its trash adapter: on the desk a tap deletes a card, binder or shoebox, in a binder a tap takes a player out
const WSD_RD = { rst: { card: { x: 694, y: 625, w: 132, h: 80 }, binder: { x: 1140, y: 625, w: 102, h: 80 }, box: { x: 1110, y: 625, w: 140, h: 80 } }, sureS: 3, eraseT: 0.55 };   // RESET per view, the RESET confirm window (s), the eraser sweep (s)
const WSD_TR = { st: () => WSD.trash, here: () => wsdTrashHere(), tip: () => WSD.tip, tipSet: v => { WSD.tip = v; }, on: () => wsdTrashOn(), off: k => wsdTrashOff(k), hit: pt => wsdTrashHit(pt), pre: () => wsdTypeEnd() };
function wsdRdObj() {   // what the view edits: [object, snapshot slot, rect the eraser sweeps]
  const D = WSD; if (D.view === 'card' && D.ed) return [D.ed.p, 'snapC', WS_DESK.card];
  if (D.view === 'binder' && D.bt) return [D.bt, 'snapB', { x: WSD_PG.l.x, y: WSD_PG.l.y, w: WSD_PG.r.x + WSD_PG.r.w - WSD_PG.l.x, h: WSD_PG.l.h }];
  if (D.view === 'box' && D.L) return [D.L, 'snapL', WSD_CORK];
  return null;
}
const wsdTrashHere = () => WSD.view === 'desk' || WSD.view === 'binder' && WSD.tab === 'slv';   // (the desk: cards / binders / shoeboxes; a binder's sleeves: players)
function wsdRstDel(now) {   // (from the desk's draw, after the view)
  const D = WSD, o = wsdRdObj();
  trashBtns(D.trash, wsdTrashHere());
  if (!o) return;
  const [obj, slot] = o, S = D[slot];
  if (!S || S.o !== obj) {   // the snapshot is taken when the view opens (its first paint; a shoebox's big text in a chore)
    if (slot === 'snapL') { if (!D.snapLq) { D.snapLq = obj; chore('wsSnap', () => { if (WSD && WSD.L === obj) WSD.snapL = { o: obj, j: JSON.stringify(obj) }; if (WSD) WSD.snapLq = null; return false; }); } }
    else D[slot] = { o: obj, j: JSON.stringify(obj) };
  }
  const sure = D.cf && D.cf.k === 'rst' && now - D.cf.t0 < WSD_RD.sureS * 1000;
  if (D.view === 'card' && (D.dr || TOUCH)) return;   // (the open drawer covers the bottom row; a phone has RESET in the OPTIONS fan)
  menuBtn(WSD_RD.rst[D.view], sure ? 'SURE?' : 'RESET', sure ? IN_GAME_PAPER.yellow : RES.bright, D.view === 'card' ? 20 : 18);
}
function wsdTrashOn() {   // what the desk / binder held when the trash went on (put back if it goes off without the check)
  const D = WSD; D.trash = { n: 0, cards: WSS.cards.slice(), teams: WSS.teams.slice(), leagues: WSS.leagues.slice(), active: WSS.active, gone: [], bt: D.bt || null, roster: D.bt ? D.bt.roster.slice() : null };
}
function wsdTrashOff(keep) {   // keep = the green check: the deletions stay (saved); else everything comes back
  const D = WSD, T = D.trash; if (!T) return; D.trash = null;
  if (!keep) {
    const put = (a, b) => { a.length = 0; for (const x of b) a.push(x); };
    put(WSS.cards, T.cards); put(WSS.teams, T.teams); put(WSS.leagues, T.leagues); WSS.active = T.active; if (T.bt) put(T.bt.roster, T.roster);
    D.lv++; wsdSnd('flip', 0.4); return;
  }
  for (const m of T.gone) { try { localStorage.removeItem(WS_LG + m.id); } catch (e) {} delete WSL[m.id]; }   // (franchises started on a deleted league keep their own rosters + identity in their saves)
  if (T.bt) wsdBinderKeep(); wsdSave(); wsdStamp(1000, 90);
}
function wsdTrashHit(pt) {   // trash on: what is under the tap goes at once ({ r } of what went, or null)
  const D = WSD, now = uiNow() || performance.now(), T = D.trash;
  const ball = (r, c) => { D.fx.push({ k: 'ball', t0: now, r: { x: r.x, y: r.y, w: r.w, h: r.h }, c }); try { crumpleSfx(0.7); } catch (e) {} T.n++; };
  if (D.view === 'binder') {
    const sd = wsdPageAt(pt); if (sd < 0) return false;
    for (const e of wsdSleeves(D.bt)) { if (e[3] !== sd || !e[2]) continue; const r = wsdSleeveRect(e); if (!inBtn(pt, r)) continue; const i = D.bt.roster.indexOf(e[2]); if (i >= 0) D.bt.roster.splice(i, 1); ball(r, null); return true; }
    return false;
  }
  const M = WS_DESK.mini, n = M.cols * M.rows, C = WSS.cards;
  for (let i = D.pg * n; i < Math.min(C.length, D.pg * n + n); i++) { const q = wsdSlotXY(i); if (wsdDeskVis(pt, 'm') && pt.x >= q.x && pt.x <= q.x + M.w && pt.y >= q.y && pt.y <= q.y + M.h) { const r = { x: q.x, y: q.y, w: M.w, h: M.h }; C.splice(i, 1); ball(r, null); D.pg = Math.min(D.pg, Math.max(0, Math.floor((C.length - 1) / n))); return true; } }
  const B = WS_DESK.binder, nb = B.cols * B.rows, TT = WSS.teams;
  for (let i = 0; i < nb; i++) { const j = D.bpg * nb + i, r = wsdBinderRect(i); if (j < TT.length && wsdDeskVis(pt, 'b') && inBtn(pt, r)) { const t = TT[j]; TT.splice(j, 1); ball(r, t.home[0]); D.bpg = Math.min(D.bpg, Math.floor(TT.length / nb)); return true; } }
  const L = WSS.leagues;
  if (inBtn(pt, WSD_LGR)) for (let i = 0; i < L.length; i++) { const r = wsdBoxRect(i); if (inBtn(pt, r)) { const m = L[i]; L.splice(i, 1); if (WSS.active === m.id) WSS.active = null; T.gone.push(m); ball(r, null); return true; } }
  return false;
}
function wsdRstDelDown(pt) {   // true = used (from wsdDown, before the views' own clicks)
  const D = WSD, now = uiNow() || performance.now();
  if (trashDown(pt, WSD_TR)) return true;
  if (D.trash) return false;   // (BACK with the trash on: the desk's BACK puts everything back)
  const o = wsdRdObj(); if (!o || D.view === 'card' && (D.dr || TOUCH && !D.rstFan) || !inBtn(pt, WSD_RD.rst[D.view])) return false;   // (rstFan: the phone's fan pick, wsdCardAct)
  if (!D.cf || D.cf.k !== 'rst' || now - D.cf.t0 > WSD_RD.sureS * 1000) { D.cf = { k: 'rst', t0: now }; return true; }   // the first tap asks
  D.cf = null; wsdTypeEnd();
  const [obj, slot, R] = o, S = D[slot]; if (!S || S.o !== obj) return true;
  const v = JSON.parse(S.j); for (const key of Object.keys(obj)) delete obj[key]; Object.assign(obj, v);   // (in place: same object)
  D.lv++; D.hold = null; D.sel = null; if (D.sc) { D.sc.t[0] = D.sc.t[1] = 0; }
  D.fx.push({ k: 'erase', t0: now, r: { x: R.x, y: R.y, w: R.w, h: R.h } }); wsdSnd('eraser', 0.5);
  if (D.view === 'card') { if (!D.ed.team) wsdSave(); else wsdBinderKeep(); } else if (D.view === 'binder') wsdBinderKeep(); else D.dirty = true;
  return true;
}
function wsdFxErase(f, t) {   // an eraser sweeps across the rect, crumbs behind it
  const T = WSD_RD.eraseT, k = Math.min(1, t / T), r = f.r, x = r.x - 30 + (r.w + 60) * k, y = r.y + r.h * (0.3 + 0.4 * Math.sin(k * Math.PI * 3) * 0.5 + 0.2);
  ctx.globalAlpha = 1 - Math.max(0, (k - 0.85) / 0.15);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(r.x, r.y, Math.max(0, x - r.x), r.h);
  ctx.fillStyle = 'rgba(160,140,120,0.7)'; for (let i = 0; i < 10; i++) { const cx = x - 20 - i * 14, cy = y + ((i * 37) % 23) - 11; if (cx > r.x) ctx.fillRect(cx, cy, 3, 2); }
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4); ctx.fillStyle = '#e9a7a0'; ctx.fillRect(-26, -14, 52, 28); ctx.fillStyle = '#3b6fb5'; ctx.fillRect(-26, -14, 18, 28); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(-26, -14, 52, 28); ctx.restore();
  return t > T;
}
// COPY TO WORKSHOP elsewhere: the player card (any team's player, free agents, prospects) and any team's roster screen
const WSD_CP = { card: { x: 1000, y: 486, w: 220, h: 46 }, roster: { x: 146, y: 646, w: 190, h: 56 } };   // (clear of BACK and the roster page's bottom-left corner piece)
let wsdCopyHit = null;   // { kind, obj, at (the paint that drew it) }
function wsdCopyBtn(kind, b, obj) { if (results && results.screen === 'workshop') return; menuBtn(b, kind === 'card' ? 'COPY TO WORKSHOP' : 'COPY TEAM', '#e8f3ff', 16); wsdCopyHit = { kind, obj, b, at: UI_LAST }; }
{
  const pc = drawPlayerCard; drawPlayerCard = function (team, p, kr) { pc.apply(this, arguments); try { if (p && !(results && results.screen === 'roster') && !wsdFrOn()) wsdCopyBtn('card', WSD_CP.card, p); } catch (e) {} };   // (no COPY TO WORKSHOP on the roster's player pages)
  const dr = drawRoster; drawRoster = function () { dr.apply(this, arguments); try { if (typeof rosterView !== 'undefined' && !rosterView.sel && rosterView.sel !== 0) {
    const k = rosterView.team || MATCH.you;
    if (wsdFrOn()) { }   // (a franchise: no EDIT / COPY button any more (it sat on the salary line); the workshop copies from the start screen)
    else wsdCopyBtn('team', WSD_CP.roster, k); }
    if (wsdRM) wsdRmDraw(); } catch (e) {} };
}
window.addEventListener('pointerdown', e => {   // (after the screen's own handler: the copy button sits over a page that has its own clicks)
  const h = wsdCopyHit; if (!h || !results || results.screen === 'workshop' || h.at !== UI_LAST || e.button) return;
  const p = pointerPos(e); if (!inBtn(p, h.b)) return;
  e.stopPropagation(); e.preventDefault(); wsdCopyHit = null;
  if (h.kind === 'card') wsdCopyIn('card', h.obj);
  else { const k = h.obj; if (ROSTER[k]) wsdCopyIn('team', wsdTeamOf(k, ROSTER[k])); }
}, true);
function wsdStartBtn() { menuBtn(START_BTNS.ws, 'WORKSHOP', '#e3f1e6', 32); }   // (the middle column, under CAREER: its own cutting-mat material, BTN_KIND.cutmat)
