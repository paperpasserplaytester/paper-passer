// --- setup --------------------------------------------------------------------

// the properties the play code adds to a player as it goes (measured: 8 plays, by how many men get each), declared up front as
// undefined. Added one by one, every man walked his own path through the engine's shape tree and every new branch threw the optimized game code
// back to the slow tiers ("dependent prototype chain changed", ~135 times in 8 plays: the boxed numbers that were most of update()'s garbage).
// An undefined property reads exactly like a missing one; nothing checks for them with `in` (the online snapshot skips undefined values).
const PLAYER_LAZY = ['jamOn', 'jamOnP', 'lkB', 'ahP', 'ahx', 'ahy', 'pcrKeep', 'pcrKeepP', 'pcrSwT', 'pcrSwTo', 'pcrKeepT0', '__relPq', 'srNow', 'cbSt', 'cbKit', 'cbLook', 'offRoute', 'pcrSteer', 'truckUntil', 'shedBurstT', 'shedBurstV', 'engUx', 'engUy', 'bob', 'bobOk', 'bobSec', 'pkR', 'pkO', 'jabT', 'jkP', 'jkN', 'rrDt', 'rrUx', 'rrUy', 'rrP', 'rrRi', 'rrS', 'rrI', 'rrB', 'rrC', 'rrH', 'rrPr', 'rrT', 'rrOk', 'rrK', 'rrX', 'rrY', 'rrE', 'rrFs', 'rrLy', 'rrL', 'patOn', 'patT', 'ctT', 'ctPid', 'cgT', 'ctG', 'cgPid', 'qlP', 'qlN', 'shedX', 'shedY', 'pullBy', 'afSg', 'afTv', 'afGw', 'swK', 'swAt', 'faceT', 'afVt', 'afHc', 'afD0x', 'afD0y', 'afD1x', 'afD1y', 'afDAt', 'afHb', 'afHn', 'afC0x', 'afC0y', 'afC1x', 'afC1y', 'hbK', 'hbT', 'qcS', 'qcR', 'qcCv', 'qcI', 'bwP', 'bwD', 'bwV', 'bwA', 'bwHx', 'bwHy', 'bwGx', 'bwGy', 'afTg', 'afTgAt', 'afH0x', 'afH0y', 'afH1x', 'afH1y', 'afHAt', 'kpTry2', 'afLN', 'falterT0', 'stumL', 'stumX', 'stumN', 'stumU', 'pullT', 'afFx', 'afFy', 'afFvx', 'afFvy', 'afFa', 'afGx', 'afGy', 'afQx', 'afQy', 'afRx', 'afRy', 'afRz', 'afLaid', 'afCd', 'afRs', 'afWr', 'afWu', 'afWp', 'afWk', 'afWt', 'afSt', 'afGa', 'afGd', 'afPz', 'afOz', 'afLong', 'afTt', 'afTs', 'afT0', 'afPx', 'afPy', 'afPA', 'afPN', 'afPt', 'afOx', 'afOy', 'afOt', 'afLg', 'rcT', 'rcO', 'rcB', 'rcBs', 'gBr', 'gCl', 'gGa', 'gBy', 'rcAt', 'afHk', 'eyeX', 'faceWhy', 'afM', 'afF', 'afT', 'afAt', 'afN', 'afAct', 'afHave', 'afFA', 'afFc', 'bl2i', 'cRead', 'ceX', 'ceY', 'bpLib', 'bpTo', 'ocBust', 'rtK', 'rtChop', 'qsP', 'qsBy', 'qsDone', 'qsLook', 'qsWr', 'qsFz', 'bpI', 'bpD', 'bpOk', 'rlk', 'rlt', 'rld', 'rlCk', 'falterK', 'gPad', 'gPi', 'gSp', 'gTo', 'gBk', 'gSh', 'gHd', 'gTn', 'gFc', 'gFx', 'gDr', 'gOw', 'gQc', 'gQh', 'gQp', 'gQf', 'gap', 'gapGo', 'jy0', 'jyP', 'jtk', 'jbP', 'gaT', 'gaP', 'tkB', 'qeX', 'qeY', 'qeT', 'qeW', 'qeP', 'qeAx', 'qeAy', 'bpK', 'bpP', 'gtR', 'gtO', 'gtK', 'gtX', 'gtY', 'vlx', 'vly', 'raX', 'raT', 'raK', 'esT', 'esX', 'esY', 'slipS', 'engaged', 'reach', 'cx', 'sideTo', 'sx', 'sy', 'gs', 'fetchBall', 'fetched', 'downMiss', 'cPlan', 'cpRoll', 'cpAx', 'cpAy', 'cpPid', 'ohK', 'ohD', 'ohT', 'evx', 'evy', 'evAt', 'scrRoll', 'isPasser', 'screenStay', 'pulling', 'released',
  'pullHold', 'runWin', 'runPush', 'runDrive', 'runWhP', 'runFastP', 'runE', 'ranPid', 'ranYd', 'cy', 'stride', 'overShoulder', 'tipArms', 'tipK', 'sprPid', 'sprVy', 'sprVx', 'mpx', 'mpy', 'mvx', 'mvy', 'stLoop', 'stCrash',
  'countered', 'helped', 'tryAt', 'olHit', 'chaseKey', 'chip', 'pWant', 'pGap', 'pSeen', 'blkBy', 'mkT', 'mkI', 'pPid', 'pC', 'pAx', 'pAy', 'pHd', 'hy', 'hipOn', 'qbRead', 'paBiteUntil', 'rType', 'hipT',
  'hsy', 'wrAt', 'lockedTo', 'userJump', 'passX0', 'pancakeTried', 'pancakeAt', 'missK', 'settling', 'jamFightOn', 'handfight', 'rbl', 'rbp', 'coast', 'assign',
  'bt', 'breakFx', 'sealK', 'engAt', 'move', '__miss', 'diveRolled', 'divePick', 'paWait', 'hipAt', 'catchStyle', 'lieT', 'fightOn', 'eyes', 'recoverUntil', 'jumpPress',
  'divePress', 'jumpQ', 'toe', 'tackling', 'stiff', 'cradle', 'cock', 'etPid', 'etx', 'ety', 'engagedAtThrow', 'batRolled', 'leapBat', 'freezeUntil', 'driveY0',
  'driveAway', 'rblAdj', 'angleErr', 'mom', 'hx', 'tkStyle', 'resolved', 'blockers', 'clipMate', 'whiffed', 'blockUntil', 'blockMove', 'helpRoll', 'upAfter', 'upAt', 'hitStick', 'panPid', 'tipPid', 'hsPid', 'pickTkOk',
  'rbpDrive', 'shed', 'cutTried', 'rbpEng', 'swimLeft', 'swimSide', 'hitSpeed', 'lowDive', 'lungeAt', 'glanceUntil', 'sealed', 'freedAt', 'scrT', 'snapIn', 'exK', 'exE', 'paK', 'paT',
  'exThru', 'exGive', 'pvy', 'pvx', 'rvx', 'rvy', 'snapK', 'ready', 'fakeArms', 'twoArm', 'pk', 'exSet', 'pitchK', 'protect', 'pickedUp', 'fakeUntil', 'snapArm',
  'catchFrom', 'fpT', 'guard', 'stiffSide', 'ballPid', 'ballSide', 'ballFace', 'ballSwapUntil', 'truck', 'sprint', 'vsx', 'vsy', 'velAt', 'scrambleAt', 'tech', 'fwdX', 'fwdRun',
  'fwdAt', 'hole', 'joyA', 'xfSeen', 'reachGoal', 'hurdleAir', 'bullFx', 'cutUntil', 'stiffBy', 'push', 'pinT', 'pinPid', 'fightPid', 'fightRoll', 'trailAll', 'stiffTgt',
  'stiffSet', 'relLook', 'catchPull', 'diveCaught', 'jumpCaught', 'oneHanded', 'claspUntil', 'catchFx', 'ripNext', 'exRide', 'awaiting', 'lane', 'laneLeg',
  'noCutUntil', 'wrapUntil', 'stunUntil', 'catchSide', 'catchAt', 'catchTurn', 'exLean', 'faceHold', 'flat', 'hand', 'helper', 'helpTarget', 'helpT', 'openT0', 'rbpPush',
  'stumRec', 'swipeT', 'hipWait', 'diveCatch', 'jamDone', 'jammer', 'jamUntil', 'ripTries', 'ripAt', 'jamFall', 'jamTrip', 'stickUntil', 'contPid', 'contX', 'falterUntil',
  'falterRoll', 'stumbleRec', 'spinFx', 'rbpFrz', 'catchLook', 'catchLookFrom', 'catchLookT', 'catchBand', 'clHold', 'clRoll', 'catchPin', 'dbCommit', 'dbcPid',
  'jamHands', 'jamMove', 'jamMoveT', 'jamFoe', 'toeEnd', 'toeEndT', 'toeQ', 'exAim', 'exBack', 'exHandZ'];
function makePlayer(team, x, y, num, extra = {}) {
  const p = Object.assign({ team, x, y, z: 0, vx: 0, vy: 0, svx: 0, svy: 0, speed: 0, run: 0, moving: false,
    action: null, act: null, face: team === 'off' ? 1 : -1, num, big: false, hasBall: false,
    stam: 1, slow: 0, fatigue: 0, gear: 0, gearY: 0, gearZ: 0, pride: 0 }, extra);
  for (let i = 0; i < PLAYER_LAZY.length; i++) { const k = PLAYER_LAZY[i]; if (!(k in p)) p[k] = undefined; }
  return p;
}

function makeDefender(role, num) {
  return makePlayer('def', 0, 0, num, Object.assign({ role, rolled: false, prevD: Infinity }, DEF_ROLES[role]));
}

// Real rosters on the field: each side's stars go to their spots (by position tag), everyone else is a bench
// player rated a little under the star average, wearing his default number (bumped if a star already has it).
// slots = [player, group, preferred tags]; a star with no matching slot left takes any free one of his group.
let placePre = null;   // (rateOffense -> placeRoster: your depth chart's locked men by slot index, used once)
function placeRoster(team, slots, def = false) {   // def = these are the defense's spots
  // (your stars who are hurt or benched sit; the next man of their group, or a bench player, goes in)
  const yours = team === MATCH.you, used = new Set((ROSTER[team] || []).map(s => s.num));
  // the players picked to start (first STARTERS[group] of each group) fill the slots first; backups only take what's left
  // (a formation needing a 3rd receiver, or an injury, is how a backup gets on: the auto sub)
  const starting = startersOf(team), avail = (ROSTER[team] || []).filter(s => !isOut(s) && !s.restGame);   // (restGame = resting in a blowout: his backup plays)
  const pools = [avail.filter(s => starting.has(s)), avail.filter(s => !starting.has(s))];
  const take = (pool, grp, tags) => {
    let i = pool.findIndex(s => s.group === grp && tags.includes(s.tag));
    if (i < 0 && !tags.strict) i = pool.findIndex(s => s.group === grp);
    return i < 0 ? null : pool.splice(i, 1)[0];
  };
  // exact tag matches first, then whoever's left of the group
  const picks = slots.map(() => null);
  if (yours && placePre) {   // (your depth chart's locked men go to their spots first: placePre = slot index -> roster entry, from rateOffense)
    placePre.forEach((s, i) => { if (!s || s.restGame || !slots[i]) return; picks[i] = s; slots[i][1] = s.group; for (const pl of pools) { const j = pl.indexOf(s); if (j >= 0) pl.splice(j, 1); } });
    placePre = null;
  }
  if (oo && oo.cfg) {   // (1v1: the QB / receiver / defender picked on the 1V1 screen play those spots, whatever team they're from)
    const who = ooPl(oo.cfg);
    slots.forEach(([p], i) => { const s = p === who.qb ? oo.cfg.cast.qb : p === who.off ? oo.cfg.cast.off : p === who.def ? oo.cfg.cast.def : null; if (s) { picks[i] = s; for (const pl of pools) { const j = pl.indexOf(s); if (j >= 0) pl.splice(j, 1); } } });
  }
  for (const pool of pools) {
    slots.forEach(([, grp, tags], i) => { if (!picks[i]) { const t = [...tags]; t.strict = true; picks[i] = take(pool, grp, t); } });
    slots.forEach(([, grp, tags], i) => { if (!picks[i]) picks[i] = take(pool, grp, tags); });
  }
  if (typeof pcrPlace === 'function' && yours) pcrPlace(slots, picks, def && MATCH.you !== MATCH.opp);   // (CAREER: a receiver's / back's spot, or a defender's)
  // a star who's out: the bench player who takes his spot is a real backup, RATING.backup points worse again
  const outN = {};
  for (const s of ROSTER[team] || []) if (isOut(s)) outN[s.group] = (outN[s.group] || 0) + 1;
  slots.forEach(([p, grp], i) => {
    const s = picks[i];
    p.grp = grp; p.at = s ? s.at : benchAt(grp, team); p.star = !!s; p.src = s || null;
    if (!s && outN[grp] > 0) { outN[grp]--; p.at = Object.fromEntries(Object.entries(p.at).map(([k, v]) => [k, v - RATING.backup])); }
    if (!s && grp === 'QB') p.at = backupQbAt(p.at);   // a backup QB is far worse than any star QB
    const form = s && yours ? starForm(s) : 1;   // (condition / playing hurt)
    if (s && yours) p.at = condAt(s, form);   // (condition: +1 / -1 on every attribute, then playing hurt)
    p.spd0 = s ? s.at.spd : null; p.spd0At = s ? p.at : null;   // (top speed reads his unshifted SPEED: rz while p.at is still this object)
    p.name = s ? s.short : null;
    p.lefty = grp === 'QB' && !!s && s.hand === 'L';   // (a lefty throws with his left arm; see HANDED)
    p.ht = s ? s.ht : null; p.wt = s ? s.wt : null; p.look = s ? fieldLook(s) : null; p.gear = s ? gearFill(s, grp) : 0; p.gearZ = s ? gearZ(s, grp) : 0; p.gearY = gearY(s); p.pride = s && s.me && typeof pcrPride === 'function' ? pcrPride(s) : 0;   // (on-field gear: GEAR; gearZ 0 = a filler's helmet, rolled from his number at the paint)
    if (s) p.num = jerseyNum(s.num);
    else { let n = jerseyNum(p.num); while (used.has(String(n))) n = n % 99 + 1; p.num = String(n); used.add(p.num); }
  });
  // no two men on the field share a number for one team (a star with a number a teammate already wears takes the next free one)
  const seen = new Set();
  for (const [p] of slots) { if (p.star) seen.add(String(p.num)); }
  const taken = new Set();
  for (const [p] of slots) {
    let n = String(p.num);
    if (taken.has(n)) { let m = +n || 1; do { m = m % 99 + 1; } while (taken.has(String(m)) || seen.has(String(m)) || used.has(String(m))); p.num = String(m); n = p.num; }
    taken.add(n);
  }
}
// who starts: the first STARTERS[group] players of each group on the roster (11 a side); everyone else is a backup who
// subs in for injuries and formations that need a different mix (2 TE vs 2 slots), and rests while he's out
const STARTERS = { QB: 1, RB: 1, WR: 2, TE: 2, OL: 5, K: 1, DL: 4, LB: 3, CB: 2, S: 2 };
const ROSTER_SPOTS = 16;   // roster spots per side of the ball (8 per page)
// bought spots (YOUR franchise team only, kept in LEAGUE.spots): SPOT.cost credits each, one side at a time, up to SPOT.max a side; animation seconds
// leagueEvery: for every that many spots you buy (either side), every other team gains one on a random side (LEAGUE.aiSpots[team] = { off, def } extra spots;
// LEAGUE.spotBuys = how many you have bought)
// firstOff = the one-time ROSTER FULL offer's price share (LEAGUE.spotOffer = offered once a franchise, LEAGUE.spotSale = live until bought / LATER: spotCost)
const SPOT = { cost: 10, max: 24, slide: 0.45, crumple: 0.95, leagueEvery: 2, firstOff: 0.5 };
const spotsOf = (team, side) => {
  if (GAMEMODE.side && exGuestT(team)) return Math.min(SPOT.max, Math.max(ROSTER_SPOTS, (ROSTER[team] || []).filter(p => OFF_GROUPS.includes(p.group) === (side === 'off')).length));   // (a scrimmage guest: as many spots as it brought, the all-stars up to SPOT.max)
  if (typeof season === 'undefined' || !season || GAMEMODE.side || !LEAGUE) return ROSTER_SPOTS;
  if (humanK(team)) return LEAGUE.spots ? (LEAGUE.spots[side] || ROSTER_SPOTS) : ROSTER_SPOTS;
  const x = LEAGUE.aiSpots && LEAGUE.aiSpots[team];
  return Math.min(SPOT.max, ROSTER_SPOTS + ((x && x[side]) || 0));
};
function leagueSpots() {   // you bought a spot: the rest of the league keeps pace
  LEAGUE.spotBuys = (LEAGUE.spotBuys || 0) + 1;
  if (LEAGUE.spotBuys % SPOT.leagueEvery) return;
  const A = LEAGUE.aiSpots || (LEAGUE.aiSpots = {});
  for (const k of Object.keys(ROSTER)) {
    if (!NFL[k] || k === season.team) continue;
    const x = A[k] || (A[k] = { off: 0, def: 0 }), open = ['off', 'def'].filter(s => ROSTER_SPOTS + x[s] < SPOT.max);
    if (!open.length) continue;
    x[open[Math.floor(Math.random() * open.length)]]++;
    if (typeof AI_FILL !== 'undefined' && AI_FILL[k]) AI_FILL[k]++;   // (and it looks to fill it)
  }
}
function startersOf(team) {
  const n = {}, set = new Set();
  for (const s of ROSTER[team] || []) if ((n[s.group] = (n[s.group] || 0) + 1) <= (STARTERS[s.group] || 0)) set.add(s);
  return set;
}
// --- blowout rests
// (BLOWOUT tunables in 01-tuning) Between plays (reset) and before each simmed drive (startSim): the team far ahead late rests its
// starters who have a healthy named backup (s.restGame on the ROSTER entry, filtered out in placeRoster; never s.outGame = hurt).
// game.blowout = the resting team, game.restShare[name] = share of regulation played when he sat (a simmed game's condition cost, playShareK).
const blowoutOn = () => !!game && !tut && !GAMEMODE.side && !(oo && oo.cfg) && !ONL.on && !(typeof CO !== 'undefined' && CO);   // (reset runs once at load, before 15-coldopen defines CO)
const gameShare = () => ((Math.min(game.quarter, 4) - 1) * QUARTER_SECS + QUARTER_SECS - game.secs) / (4 * QUARTER_SECS);
// (a Career's own player never rests: his snaps are the game, and a rest only left drives he watched live with nobody to play. 17 loads later than reset's first run)
const restKeep = s => typeof pcrOn === 'function' && pcrOn() && s === pcrMe();
function blowoutTick() {   // true = starters just came out
  if (!blowoutOn()) return false;
  const lead = game.pts.you - game.pts.opp, m = Math.abs(lead), up = lead > 0 ? MATCH.you : MATCH.opp;
  if (game.blowout) { if (m <= BLOWOUT.back || up !== game.blowout || game.quarter > BLOWOUT.q) blowoutEnd(); return false; }
  const need = MATCH.playoff ? BLOWOUT.playoffLead : game.secs <= lateS(BLOWOUT.lateSecs) ? BLOWOUT.leadLate : BLOWOUT.lead;
  if (game.quarter !== BLOWOUT.q || m < need) return false;
  const S = startersOf(up), R = ROSTER[up] || [], el = gameShare(), sh = game.restShare || (game.restShare = {});
  let n = 0;
  for (const g of BLOWOUT.groups) {
    const st = R.filter(s => S.has(s) && s.group === g && !isOut(s) && !restKeep(s)), bk = R.filter(s => !S.has(s) && s.group === g && !isOut(s)).length;
    for (const s of st.slice(0, bk)) { s.restGame = true; sh[s.name] = el; n++; }
  }
  if (n) game.blowout = up;
  return n > 0;
}
function blowoutEnd() {   // the lead is back to `back` or less: the starters return (and play the rest of it)
  for (const s of ROSTER[game.blowout] || []) if (s.restGame) { s.restGame = false; if (game.restShare) delete game.restShare[s.name]; }
  game.blowout = null;
}
function blowoutClear() { for (const k of Object.keys(ROSTER)) for (const s of ROSTER[k] || []) if (s.restGame) s.restGame = false; }   // (a new game / the game's over)
// league sims: a blowout winner's named backups get BLOWOUT.simShare of its starters' stat volume (lines = pstSimGame's Map)
function blowoutSimLines(g, lines, add) {
  if (Math.abs(g.hs - g.as) < BLOWOUT.lead) return;
  const k = g.hs > g.as ? g.h : g.a, S = startersOf(k), R = ROSTER[k] || [], used = new Set();
  for (const [p, l] of [...lines]) {
    if (!S.has(p) || p.group === 'K' || !R.includes(p)) continue;
    const b = R.find(s => !S.has(s) && s.group === p.group && s.name && !isOut(s) && !used.has(s));
    if (!b) continue;
    used.add(b);
    const take = { gs: 1 };
    for (const c in l) if (c !== 'gs' && !PST_MAX.has(c) && typeof l[c] === 'number') { const v = Math.round(l[c] * BLOWOUT.simShare); if (v) { l[c] -= v; take[c] = v; } }
    add(b, take);
  }
}
function rateOffense() {
  const slots = [[qb, 'QB', ['QB']], [rb, 'RB', ['RB']]];
  // now and then a star wideout moves inside to the slot (his side's outside spot goes to a bench receiver)
  const wrTag = new Map(recs.map(r => [r, r.pos === 'WR' ? ['WR'] : []]));
  if (Math.random() < WR_IN_SLOT) {
    const s = pick(sides.filter(s => s.recs.some(r => r.pos === 'WR') && s.recs.some(r => r.pos === 'SLOT')));
    if (s) { wrTag.set(s.recs.find(r => r.pos === 'WR'), []); wrTag.set(s.recs.find(r => r.pos === 'SLOT'), ['WR']); }
  }
  for (const r of recs) if (!r.fb) slots.push(r.pos === 'TE' ? [r, 'TE', ['TE']] : [r, 'WR', wrTag.get(r)]);
  ['LT', 'LG', 'C', 'RG', 'RT'].forEach((t, i) => slots.push([ols[i], 'OL', [t]]));
  for (const r of recs) if (r.fb) slots.push([r, r.fbGrp || 'TE', [r.fbGrp || 'TE']]);   // (the fullback / second back goes in last, from whoever's left: formPersonnel's pick by group)
  placePre = offTeam() === MATCH.you ? depthPre(slots) : null;   // (your depth chart's locked slots; null without locks or outside a franchise: the old picks)
  placeRoster(tut ? MATCH.you : offTeam(), slots);   // (the two star wideouts play outside; slots are bench receivers)
  for (const p of [qb, rb, ...recs, ...ols]) {
    p.spdMult = p.spdRel = rm(p, 'spd', p.grp === 'OL' ? A5.ol.speed : 'speed');   // (top speed goes through effTop; a lineman's SPEED only nudges it)
    p.quickK = p.grp === 'OL' ? Math.max(0.9, Math.min(1.2, rm(p, 'spd', A5.ol.quick))) : null;   // (OL SPEED: acceleration and change of direction, in steer)
    // QB / RB / WR: top speed off the one shared scale (relative to the base speed his spot runs at)
    setAbsSpeed(p);
    // agility (receivers) / speed (backs: route running, change of direction): speed kept through a cut
    if (p.cut) p.cut = Math.min(0.95, p.cut * (p.grp === 'RB' ? rm(p, 'spd', 'cut') : rm(p, 'agi', ROUTE_RUN.cut)));
    if (p.catchMult || p === rb) p.catchMult = (p.catchMult || 1) * rm(p, 'ctc', 'catch') * (p === rb ? rbVis(RB_VISION.catchK) : 1) * pulseCatch();   // (the back's vision helps him track it; the crowd)
    if (p.jumpMult) p.jumpMult *= rm(p, 'ctc', 'jumpBall');
    if (p.jamMult) p.jamMult /= rm(p, 'str', 'jam');              // strong receivers shrug off the jam
  }
}
function rateDefense() {
  rateStash([...dl, ...back7], RATE_D_KEYS);   // (re-rated before the snap: the in-game depth chart)
  const [de1, dt1, dt2, de2] = dl;
  placeRoster(tut ? '' : defTeam(), [[de1, 'DL', ['LE']], [de2, 'DL', ['RE']], [dt1, 'DL', ['DT']], [dt2, 'DL', ['DT']],
    [lbM, 'LB', ['MLB']], [lbW, 'LB', ['WLB']], [lbS, 'LB', ['SLB']],
    [cbT, 'CB', ['CB']], [cbB, 'CB', ['CB']], [sT, 'S', ['FS']], [sB, 'S', ['SS']]], true);
  dcK = dcEdge();   // the defensive coordinator's coaching: his players read, break and rally better (DC_LOGIC)
  const ocK = sides.some(s => s.beats && s.beats.includes(shellKey(coverage))) ? ocSkill() : 0;   // (the called concept beats this shell)
  for (const d of [...dl, ...back7]) {
    const oc = d.star ? ocK : 0;   // (the other side's rating only touches star defenders: a non-star is as good as his own team makes him)
    if (d.lag) d.lag *= (1 - DC_LOGIC.lag * dcK) * (1 + OC_LOGIC.lag * oc);
    if (d.react) d.react *= (1 - DC_LOGIC.react * dcK) * (1 + OC_LOGIC.react * oc);
    if (d.shedAt) d.shedAt *= 1 - DC_LOGIC.shed * dcK;
    const abs = absTop(d);   // corners / safeties: the shared speed scale
    const sp = abs ? abs / d.top : rmSpd(d, 'speed');   // (top speed is the same on every difficulty: scrimmage's; difficulty only moves skills)
    d.top *= sp; if (d.zoneTop) d.zoneTop *= sp; if (d.rush) d.rush *= sp;
    d.accel *= rmSpd(d, 'accel');   // (acceleration too)
    if (d.push) d.push *= rm(d, 'str', 'shed');                   // bull rush
    if (d.pickTry) d.pickTry *= rm(d, 'ctc', 'ball') * (tut ? 1 : diffX('pick', d)) * (1 + DC_LOGIC.ball * dcK);
    d.covD = tut ? 1 : diffX('cover', d) * (1 - (COV_D.cut - COV_D.perD * diffD()));   // (the difficulty's share of his coverage: skills only, covSpeed takes it back out)
    d.cov = d.covD * (tut ? 1 : (1 + COVER_SKILL.team * (teamStars(defTeam()).def - STAR_AVG))) *
            (d.star ? 1 + COVER_SKILL.star * (d.role === 'LB' ? COVER_SKILL.lb : 1) : 1);
    d.cov *= 1 - OC_LOGIC.cov * oc;
    { const cz = rz(d, 'cov'); d.cov *= Math.max(0.2, 1 + A5.cov.cover * (cz < 0 ? cz * A5.cov.low : cz)) * pulseDef(d); }   // (COVERAGE rating; a poor one hurts only A5.cov.low as much; the home crowd lifts their defense a touch)
    d.jamWon = false;
    if (d.pickTry) d.pickTry *= (abilOn(d, 'ballhawk') ? ABIL_FX.ballhawk : 1) * (xfOn(d, 'magnetHands') ? XFX.magnetHands : 1);   // (Ballhawk / Magnet Hands: more pick tries)
  }
}
// Pass pro vs the rush, once the line knows who it's blocking: strength gets a rusher off the block sooner,
// blocking (and stamina, for holding it) keeps him on it longer; now and then he wins right at the snap.
function rateTrenches() {
  for (const d of [...dl, ...back7]) d.blkBy = null;
  for (const o of ols) {
    const d = o.assign;
    if (o === ols[2]) continue;   // (the center only helps)
    if (!d || !dl.includes(d)) continue;
    d.blkBy = o;
    // (PASS_PRO = the line's pass protection overall; the difficulty's shed = how fast their rushers get free)
    const weak = !tut && rm(d, 'str', 'shed') < 1.1;   // (bad / average rushers get help so they're a real threat)
    d.shedAt *= rmo(o, 'blk', 'shed') * rmo(o, 'sta', 'sustain') / (rm(d, 'str', 'shed') * rm(d, 'prs', A5.dl.shed) * pulseDef(d) * (back7.some(b => b.blitz) ? Math.max(0.85, Math.min(1.25, rm(d, 'prs', A5.dl.blitz))) : 1)) * PASS_PRO * diffX('shed', d) * (SIDE.ctl.off === 'cpu' ? diffX('cpuPass') : 1) * (weak ? WEAK_RUSH.shed : 1);   // (pass rush: the main lever on getting home)
    const rt = rushType(d), ak = (abilOn(d, 'longArms') ? ABIL_FX.longArms : 1) * (abilOn(d, 'finisher') ? ABIL_FX.finisher : 1)   // (Long Arms / Finisher: off the block sooner; Strong Base / Quick Feet: bull / speed rushes work less)
      / (abilOn(o, 'strongBase') && rt === 'power' ? ABIL_FX.strongBase : 1) / (abilOn(o, 'quickFeet') && rt === 'speed' ? ABIL_FX.quickFeet : 1);
    if (d.shedAt < 50) d.shedAt *= ak * ftRushK();   // (the rookie's first games: the rush gets home slower, ftRushK)
    if (!abilOn(o, 'brickWall') && Math.random() < QUICK_WIN * (d.role === 'DE' ? DE_MID.quick : 1) / ftRushK() ** 2 * (SIDE.ctl.off === 'cpu' ? 1 : diffX('rushMv')) / Math.sqrt(diffX('shed', d)) * (weak ? WEAK_RUSH.quick : 1) * rm(d, 'str', 'quickWin') * rm(d, 'prs', A5.dl.quickWin) / rmo(o, 'blk', 'quickWin')) d.shedAt = Math.min(d.shedAt, QUICK_WIN_T.min + Math.random() * QUICK_WIN_T.rnd);
    d.srNow = false;
    if (abilOn(d, 'speedRusher') && d.src && !noCount() && d.src.srDrive !== ABIL_ST.drive) { d.src.srDrive = ABIL_ST.drive; d.srNow = true; d.shedAt = Math.min(d.shedAt, ABIL_FX.speedRush); }   // (Speed Rusher: his first rush each drive wins; srNow = this is the rush he spends it on, the only one the quick-win floor skips)
    if (xfOn(d, 'unblockable')) d.shedAt = Math.min(d.shedAt, XFX.unblockable);   // (Unblockable: free inside 1.5 s)
    if (xfOn(o, 'fortress') && !xfOn(d, 'unblockable')) d.shedAt = 99;              // (Fortress: his man never gets home)
  }
  abilProt();
}
// the run game: how well the line (run blocking) and the back (awareness, slightly) open holes...
// ...against how well the defensive line closes them (run stopping)

function spot(x) {
  const yd = Math.round(x / YL);
  return yd === 50 ? 'the 50' : yd < 50 ? `OWN ${yd}` : `OPP ${100 - yd}`;
}

const ORDINAL = ['', '1st', '2nd', '3rd', '4th'];
function downAndDistance() {
  // (the ball's spotted exactly where the play ended: under a yard to the sticks or the goal line is "inches")
  const left = ((lineToGain >= FIELD ? FIELD : lineToGain) - los) / YL;
  const togo = left < 1 ? 'inches' : lineToGain >= FIELD ? 'Goal' : Math.round(left);
  if (!ORDINAL[down] || !Number.isFinite(left)) return '';   // (no down between plays / on a kickoff: never "undefined")
  return `${ORDINAL[down]} & ${togo}`;
}

function newDrive() { passStreak = 0; nextLos = 25 * YL; nextDown = 1; nextLtg = 35 * YL; wearRest(); if (typeof injClearTick === 'function') injClearTick(); }   // (a change of possession: the trainers may clear a benched mild man)

// Game state: four quarters on a game clock that runs faster than real time while a play is live,
// plus some runoff after in-bounds plays. A touchdown is worth 7 (the extra point is automatic).
let QUARTER_SECS = Math.round(Math.max(1, Math.min(8, +SETTINGS.quarterMin || 2)) * 60);   // (SETTINGS.quarterMin, set on the settings page)
const RUNOFF_SECS = 5;   // (the average; runoffSecs picks each play's)
const RUNOFF = { pass: [3, 2.5], run: [4.5, 2.5] };   // [min, + random] s: passes 3-5.5, runs 4.5-7 (a run keeps the clock going longer)
const runoffSecs = run => { const [lo, r] = run ? RUNOFF.run : RUNOFF.pass, tf = SIDE.ctl.off !== 'cpu' && !GAMEMODE.side && stT('Tempo Freak', 'off') ? TRAIT_BY['Tempo Freak'].v[0] : 1; return Math.round((lo + Math.random() * r) * tf * 10) / 10; };   // (Tempo Freak: your offense snaps faster)
// simulated drives, per play: playT / shortT = [min, +random] s a play / an incompletion or sack takes (then RUNOFF_SECS
// unless it stopped); kickT = a punt / field goal; hurry-up when <= half s are left in Q2, or <= late s in Q4 trailing
// or tied; milk the clock when ahead with <= milk s left; timeouts in Q4 only under toAt s; kick a FG with <= kickAt s left;
// oob = chance a gain ends out of bounds (normal / hurry-up, pass / run)
// late-game clock thresholds (half / late / milk / toAt here, SHEET.clock, the 4th-down and play-call cutoffs) are in real NFL seconds
// (a 15-min quarter) and scaled to this game's quarter by lateS: with 2-min quarters the "two-minute drill" is the last ~16 s, not the whole 4th
const CLOCK_REF = { nfl: 900, floor: 12 };
const lateS = s => Math.max(CLOCK_REF.floor, s * QUARTER_SECS / CLOCK_REF.nfl);
const lateAll = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lateS(v)]));
const SIM_CLOCK_MGMT = { playT: [4, 3], shortT: [3, 2], kickT: 5, half: 120, late: 120, milk: 300, toAt: 120, kickAt: 9,
                         oob: { pass: 0.12, run: 0.06, hurryPass: 0.55, hurryRun: 0.25 } };
// the computer offense's clock management, live and simulated (it reuses SIM_CLOCK_MGMT's windows: half = end of Q2, late = Q4 / overtime).
// runoff = seconds an in-bounds play burns before the next snap; a timeout is called after one when what's left after the runoff would be under
// plays snaps of playT NFL-seconds (lateS scales it); spike* = NFL-seconds left under which, with no timeouts and the clock running, it spikes the ball
// from spikePos (yards from its own goal line) on; oobBonus / oobYd = open-ness points for a throw within oobYd of a sideline when the clock needs stopping
const AI_CLOCK = { runoff: RUNOFF_SECS, playT: 7, plays: 2, spike: 30, spikePos: 50, oobBonus: 1.5, oobYd: 5 };
const clockWindow = (q, secs) => (q === 2 && secs <= lateS(SIM_CLOCK_MGMT.half)) || (q >= 4 && secs <= lateS(SIM_CLOCK_MGMT.late));
const clockStopWanted = (q, secs, trail) => trail >= 0 && clockWindow(q, secs);   // trailing or tied in the two-minute drill; never when leading
function clockTimeoutWanted(q, secs, trail, tos) {
  return tos > 0 && secs - AI_CLOCK.runoff > 0 && clockStopWanted(q, secs, trail) && secs - AI_CLOCK.runoff < lateS(AI_CLOCK.playT) * AI_CLOCK.plays;
}
const LIVE_STATES = new Set(['drop', 'pocket', 'flight', 'run', 'loose', 'fumble', 'picked', 'punt']);   // game clock runs in these
const game = { pts: { you: 0, opp: 0 }, tos: { you: 3, opp: 3 }, quarter: 1, secs: QUARTER_SECS, over: false, pendingQuarter: false, runoff: 0, runoffTotal: 0,
               lastRunoff: 0, qs: { you: [0, 0, 0, 0], opp: [0, 0, 0, 0] }, log: [] };
// pts / tos (timeouts) / qs / log's team / ot / recvFirst / kickPending are kept by side ('you' / 'opp'); blue / red = the score of the offense / the defense on the field now (read-only, never saved)
Object.defineProperties(game, { blue: { get() { return this.pts[SIDE.off]; } }, red: { get() { return this.pts[SIDE.def]; } } });
function checkQuarterEnd() {
  if (game.secs > 0 || game.pendingQuarter || game.over) return;
  if (patNext || patMode) return;
  if (game.penQ || REV || revWait) return;   // (a flag's accept / decline or a review still open: the period ends once it settles, from that play's own endPlay)
  if (game.untimed === 1 || (game.untimed === 2 && state !== 'done')) return;   // (an accepted foul on the defense at 0:00: one untimed down first)
  game.untimed = 0;   // a touchdown on the last play: the try still happens (this runs again after it)
  game.runoff = 0;   // the clock stops at the end of a quarter, and at the half
  if (game.quarter >= 4) { const ot = clockOut(); msg += ot ? `  -  ${ot}` : `  -  FINAL: ${scoreLine()}`; }
  else { game.pendingQuarter = true; msg += game.quarter === 2 ? '  -  HALFTIME' : `  -  END OF QUARTER ${game.quarter}`; if (game.quarter === 2) announceHalf(); else announceQuarter(); }
}
function announceQuarter() {
  if (game.quarter === 2) return;
  if (state === 'done' && !simGame && (replayAvail() || (rec && rec.replaying))) { game.qBanner = `END OF ${qLabel(game.quarter)}`; return; }   // (a replay of the last play is there: the banner waits until the player clicks the play / replay away)
  endWhistle(); showBanner(`END OF ${qLabel(game.quarter)}`, '#ffd94a', '#3a2a00');
}
function flushQBanner() {   // the held end-of-quarter banner, once the player has clicked past the play / replay
  if (!game.qBanner) return false;
  const t = game.qBanner; game.qBanner = null;
  endWhistle(); showBanner(t, '#ffd94a', '#3a2a00');
  return true;
}   // (every quarter gets a banner; the half has its own HALFTIME one)

// --- overtime
// Tied after the 4th: overtime, announced by a banner, after a coin toss. Regular season: one secs period, one
// timeout each, both teams get the ball (unless the kicking team scores a safety / defensive TD on the first drive),
// then more points wins, or the next score wins; still tied when the clock runs out = a tie.
// Playoffs (MATCH.playoff): postSecs periods until there's a winner, postTimeouts each per two periods.
const OT = { secs: 120, postSecs: 600, timeouts: 1, postTimeouts: 3 };
const postseason = () => !!MATCH.playoff;
const qLabel = q => q <= 4 ? ORDINAL[q] : q === 5 ? 'OT' : `${q - 4}OT`;
// zeros on the clock in the 4th or in overtime: returns what's next ('OVERTIME' / 'END OF OT'), or null = final
function clockOut() {
  if (game.quarter === 4 && game.blue === game.red && !tut) { game.pendingQuarter = true; announceOT(); return 'OVERTIME'; }
  if (game.quarter >= 5 && postseason()) {
    game.pendingQuarter = true; endWhistle(); showBanner(`END OF ${qLabel(game.quarter)}`, '#ffd94a', '#3a2a00');
    return `END OF ${qLabel(game.quarter)}`;
  }
  endGame();
  return null;
}
function announceOT() { endWhistle(); showBanner('OVERTIME', '#ffd94a', '#3a2a00', 'Tied after four quarters'); }
// on to the next quarter / period; starting overtime it tosses the coin and returns who receives
function staffHalftime() {   // staff traits at the half: Fire Starter III (trailing: a lift), Two-Minute Professor III (one free clock stop = a timeout), Script Writer III (the script again)
  dcHalf();   // (every team's DC re-weights at the half: defense)
  cpu2Half();   // (a 5-star OC re-plans the computer's offense)
  if (GAMEMODE.side || !xpcOn()) return;
  if (stT('Fire Starter') >= 3 && game.blue < game.red) moraleShiftAll(TRAIT_BY['Fire Starter'].half);
  if (stT('Two-Minute Professor') >= 3) game.tos.you++;
  if (stT('Script Writer') >= 3) game.scriptN = 0;
}
function nextPeriod() {
  if (game.quarter === 4 && game.blue !== game.red && !tut) { game.pendingQuarter = false; endGame(); return null; }   // (overtime is for ties only: every caller stops at game.over)
  game.quarter++; game.pendingQuarter = false;
  try { annPeriod(); } catch (e) {}   // (the break)
  try { crowdPeriod(); } catch (e) {}   // (the crowd at the break)
  if (SL.on) slTvWalk();   // (sideline: the TV official walks on for the break)
  if (game.quarter < 5) { game.secs = QUARTER_SECS; if (game.quarter === 3) { xfHalftime(); wearFreshArm = true; game.tos = { you: diffTO(), opp: 3 }; staffHalftime(); } return null; }
  const post = postseason();
  game.secs = QUARTER_SECS;   // overtime is as long as a quarter
  if (game.quarter === 5 || (post && game.quarter % 2 === 1)) {   // overtime starts (or a new playoff "half" of it): fresh timeouts
    const n = post ? OT.postTimeouts : OT.timeouts;
    game.tos = { you: n, opp: n };
  }
  if (game.quarter !== 5) return null;
  game.ot = { started: {}, done: {}, cur: null, score: game.blue + game.red };
  return Math.random() < 0.5 ? 'you' : 'opp';   // the overtime coin toss
}
// whose ball it is right now
const possessor = () => state === 'sim' && sim ? sideOf(sim.team) : SIDE.off;
// every frame in overtime: possessions and scores, and the game ends as soon as it's decided
function otWatch() {
  const o = game.ot;
  if (!o || game.over || game.quarter < 5 || game.pendingQuarter) return;
  const p = possessor();
  let check = false;
  if (p !== o.cur) { if (o.cur) o.done[o.cur] = true; o.cur = p; o.started[p] = true; check = true; }
  const total = game.blue + game.red;
  if (total !== o.score) {
    o.score = total; check = true;
    if (!patNext && !patMode) o.done[p] = true;   // any score ends that possession (your touchdown: once the try's done)
  }
  if (check) otCheck(p);
}
// a drive's over (any way: score, punt, turnover): that team has had its possession; is it decided before the next one?
function otDriveOver(team) {
  const o = game.ot;
  if (!o || game.over || game.quarter < 5) return;
  team = sideOf(team); o.started[team] = o.done[team] = true;
  o.score = game.blue + game.red;
  otCheck(team === 'you' ? 'opp' : 'you');
}
// is overtime decided? (p = whose ball it is)
function otCheck(p) {
  const o = game.ot;
  if (!o || game.over) return;
  const diff = game.pts.you - game.pts.opp, lead = diff > 0 ? 'you' : diff < 0 ? 'opp' : null, other = p === 'you' ? 'opp' : 'you';
  // the defense scored (safety, pick six) before it ever had the ball: that's the game
  const defFirst = lead && lead !== p && !o.started[lead];
  // both have had it (or the second team just went ahead on its first drive): more points wins; after that, next score wins
  const decided = lead && (defFirst || (o.done.you && o.done.opp) || (lead === p && o.done[other]));
  if (!decided) return;
  endGame();
  patNext = false; pendingSim = null; kickoffNext = false;
  showBanner(`${teamName(lead)} ${teamVerb(teamName(lead), 'WINS', 'WIN')}`, '#ffd94a', '#3a2a00', 'in overtime');
  if (state === 'sim' && sim) {
    // (a drive that hadn't been played out yet never happens)
    if (!sim.applied) { sim.lines = sim.shown.slice(); sim.i = sim.lines.length; sim.applied = true; sim.redPts = sim.bluePts = 0; }
    sim.shown.push({ t: `${teamName(lead)} ${teamVerb(teamName(lead), 'wins', 'win')} it in overtime! FINAL: ${scoreLine()}.`, final: true });
  }
  else msg = `${teamName(lead)} ${teamVerb(teamName(lead), 'WINS', 'WIN')} IN OVERTIME  -  FINAL: ${scoreLine()}  -  click`;
}
// halftime: the horn and a banner
// (the second half only starts once the player presses OK under the banner)
let halfHold = false;
const HALF_OK_BTN = { x: 640 - 80, y: 360 + 112, w: 160, h: 50 };
function halfOK() {
  if (halfT0) halfLeave = animNow(); halfHold = false; halfGo = false;
  const go = () => { if ((state === 'done' || (state === 'sim' && sim && sim.halfShown)) && !game.over) proceed(); };
  if (!hsBegin(go)) go();   // (the halftime show first, if there is one; it calls go when it ends)
}   // (from the sim panel: straight on to the second half, not back to the same sim screen)
function announceHalf() { if (game.halfSeen) return; endWhistle(true); if (simGame || simFast) return; game.halfSeen = true; halfHold = true;   // (once a game: checkQuarterEnd runs again while the half is pending, and the sim box has its own HALFTIME line)
  halfGo = false; halfT0 = halfLeave = 0; }   // (drawTurnoverBanner shows HALFTIME once the other banners are done)
// the final whistle: the horn sounds; a live game then shows the last play's replay with FINISH GAME over it
function endGame() { choreFlush('endGame'); game.over = true; endWhistle(true); crowdFinal(); celebGameEnd(); try { postDecider(); } catch (e) { console.warn('Post decider', e); } setTimeout(() => { if (game.over && !(hl && hl.mode === 'half' && !hl.bg)) annClear(true); }, 4000); }   // (the announcers' baked canvases go once the last line has had its say)   // (the winners celebrate before the result screen: see celebrations)
const finalReplay = () => game.over && !results && state === 'done' && !ONL.on && !pracLive();   // (practice, drills, reps, camps: no automatic replays, only the pause menu's)
let tossWinner = null;   // who receives the opening kickoff ('you' / 'opp'), settled on the matchup screen
let tossUntil = 0;   // performance.now() ms until the opening coin toss is decided: nobody is drawn on the field before that
const tossing = () => !tut && performance.now() < tossUntil;
// --- player stats (game / season / career) and the Hall of Fame list
// PST[name] = { pos, group, games: [ one line per game: counters below + yr, wk, opp, res ] }; seasons and careers are sums of games.
// Counters: pa pc py pt pi sq (QB: attempts, completions, yards, TDs, INTs thrown, times sacked), ca cy ct (carries, rush yds, rush TD),
// tg rc ry rt (targets, catches, rec yds, rec TD), tk sk ic (defense: tackles, sacks, INTs caught), fg fa xp xa (kicker).
// packed storage: LZW over the UTF-8 bytes, one code per character (0x100.. well below the surrogates, so cloud sync / JSON keep it
// intact), marked by LZ_MARK. The league's simulated stat lines (~1.4 MB a franchise as plain JSON) shrink ~6-8x; three franchises
const LZ_MARK = '\u0001Z', LZ_OFF = 0x100, LZ_MAX = 0xD000, LZ_CLEAR = LZ_MAX;   // (codes 0-255 = bytes, 256.. = dictionary, LZ_CLEAR = start a new dictionary)
// the same codes as the old string-keyed packer (identical text), keyed by prefixCode * 256 + byte, and resumable: lzJob(src) + lzStep(J, until)
// (true = more to do; J.s = the text once false). src = a string, or a plain object / array stringified a piece at a time: its entries, and inside entries
// that hold objects down to LZ_JOB.depth levels (a stat line or a player's ratings stay one piece), each from a snapshot of the keys when
// that level is reached (the joined text === JSON.stringify(src)). lzFreeze(J) = take the rest of the text now (the packing carries on in slices): the
// save calls it on any input so the text is the data as it was. lzPack(str) = the same job in one go.
const LZ_JOB = { chunk: 1024, enc: 0x10000, bits: 17, depth: 4, block: 1 << 16, out: 0x1000, batch: 4096 };   // bytes between clock checks / characters a long piece is encoded at a time / dictionary table size (2^bits slots, > 2 x LZ_MAX) / levels walked
const LZ_SPARE = [];   // (finished jobs' tables and byte buffers, reused: no 0.8 MB of garbage a key)
const lzPlain = v => v !== null && typeof v === 'object' && typeof v.toJSON !== 'function' && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);   // (JSON.stringify writes these key by key)
const lzNest = v => { for (const k in v) { const x = v[k]; if (x !== null && typeof x === 'object') return true; } return false; };   // (holds an object: worth walking into)
const lzFrame = v => { const arr = Array.isArray(v), keys = arr ? null : Object.keys(v); return { v, arr, keys, n: arr ? v.length : keys.length, i: 0, first: true }; };
function lzJob(src) {
  const J = { st: null, root: undefined, str: null, si: 0, rest: null, ri: 0, b: null, bl: 0, bi: 0, T: null, fin: false, next: 256, w: -1, c: new Uint16Array(LZ_JOB.block), cb: [], n: 0, s: LZ_MARK, ob: 0, oi: 0 };   // (codes in fixed blocks: growing one array meant ~1 MB copies)
  if (typeof src === 'string') J.str = src;
  else if (lzPlain(src)) { J.st = []; J.root = src; }
  else { J.str = JSON.stringify(src); if (J.str === undefined) J.str = ''; }
  return J;
}
function lzPiece(J) {   // the next piece of text, null at the end
  if (J.rest) return J.ri < J.rest.length ? J.rest[J.ri++] : null;
  for (;;) {
    if (J.str !== null) {
      if (J.si < J.str.length) {
        let e = Math.min(J.str.length, J.si + LZ_JOB.enc); const h = J.str.charCodeAt(e - 1); if (e < J.str.length && h >= 0xD800 && h <= 0xDBFF) e--;   // (never split a surrogate pair)
        const p = J.str.slice(J.si, e); J.si = e; return p;
      }
      J.str = null; J.si = 0;
    }
    const S = J.st; if (!S) return null;
    if (J.root !== undefined) { const f = lzFrame(J.root); J.root = undefined; S.push(f); return f.arr ? '[' : '{'; }
    if (!S.length) return null;
    const f = S[S.length - 1];
    if (f.i >= f.n) { S.pop(); return f.arr ? ']' : '}'; }
    const i = f.i++, k = f.arr ? i : f.keys[i], v = f.v[k], pre = (f.first ? '' : ',') + (f.arr ? '' : JSON.stringify(k) + ':');
    if (S.length < LZ_JOB.depth && lzPlain(v) && lzNest(v)) { f.first = false; const g = lzFrame(v); S.push(g); return pre + (g.arr ? '[' : '{'); }
    let t = JSON.stringify(v);
    if (t === undefined) { if (!f.arr) continue; t = 'null'; }   // (JSON.stringify leaves those keys out, writes null in an array)
    f.first = false;
    const p = pre + t;
    if (p.length > LZ_JOB.enc) { J.str = p; J.si = 0; continue; }
    return p;
  }
}
function lzFreeze(J) { if (J.rest) return; const R = []; for (let p; (p = lzPiece(J)) !== null;) R.push(p); J.rest = R; J.ri = 0; }
const LZ_ENC = new TextEncoder();
function lzStep(J, until) {
  const C = LZ_JOB.chunk;
  if (!J.fin && !J.T) { J.T = LZ_SPARE.pop() || { hk: new Int32Array(1 << LZ_JOB.bits), hv: new Uint16Array(1 << LZ_JOB.bits), buf: new Uint8Array(3 * (LZ_JOB.enc + LZ_JOB.batch) + 8) }; J.T.hk.fill(-1); }   // (open addressing: key = prefixCode * 256 + byte, -1 = empty; taken on the first step)
  const T = J.T;
  let c = J.c, n = J.n, w = J.w, next = J.next;
  if (!J.fin) {
    const hk = T.hk, hv = T.hv, buf = T.buf, M = hk.length - 1, SH = 32 - LZ_JOB.bits;
    while (J.b !== false) {
      if (!J.b || J.bi >= J.bl) {   // (the next batch of pieces: small pieces go in together, one encode and clock check per batch)
        let p = lzPiece(J); if (p === null) { J.b = false; break; }
        for (let q; p.length < LZ_JOB.batch && (q = lzPiece(J)) !== null;) p += q;
        J.b = true; J.bl = LZ_ENC.encodeInto(p, buf).written; J.bi = 0;
        if (performance.now() >= until) { J.n = n; J.w = w; J.next = next; return true; }
        continue;
      }
      const end = Math.min(J.bl, J.bi + C);
      for (let i = J.bi; i < end; i++) {
        const x = buf[i];
        if (w < 0) { w = x; continue; }
        const k = w * 256 + x; let h = Math.imul(k, 0x9E3779B1) >>> SH, q;
        while ((q = hk[h]) !== -1 && q !== k) h = (h + 1) & M;
        if (q === k) { w = hv[h]; continue; }
        if (n + 2 > c.length) { J.cb.push(c.subarray(0, n)); c = J.c = new Uint16Array(LZ_JOB.block); n = 0; }
        c[n++] = w + LZ_OFF;
        if (next < LZ_MAX) { hk[h] = k; hv[h] = next++; } else { c[n++] = LZ_CLEAR + LZ_OFF; hk.fill(-1); next = 256; }
        w = x;
      }
      J.bi = end;
      if (performance.now() >= until) { J.n = n; J.w = w; J.next = next; return true; }
    }
    if (w >= 0) { if (n + 1 > c.length) { J.cb.push(c.subarray(0, n)); c = J.c = new Uint16Array(LZ_JOB.block); n = 0; } c[n++] = w + LZ_OFF; w = -1; }
    J.cb.push(c.subarray(0, n));
    J.n = n; J.w = w; J.next = next; LZ_SPARE.length < 1 && LZ_SPARE.push(T); J.T = null; J.fin = true;
  }
  for (const B = J.cb; J.ob < B.length;) { const b = B[J.ob], e = Math.min(b.length, J.oi + LZ_JOB.out); J.s += String.fromCharCode.apply(null, b.subarray(J.oi, e)); J.oi = e; if (e >= b.length) { J.ob++; J.oi = 0; } if (J.ob < B.length && performance.now() >= until) return true; }
  J.c = null; return false;
}
function lzPack(str) { const J = lzJob(String(str)); lzStep(J, Infinity); return J.s; }
function lzUnpack(s) {
  const bytes = [], dict = [];
  let next = 256, prev = null;
  for (let i = LZ_MARK.length; i < s.length; i++) {
    const k = s.charCodeAt(i) - LZ_OFF;
    if (k === LZ_CLEAR) { dict.length = 0; next = 256; prev = null; continue; }
    const cur = k < 256 ? String.fromCharCode(k) : k < next ? dict[k] : prev + prev[0];
    if (prev !== null) dict[next++] = prev + cur[0];
    for (let j = 0; j < cur.length; j++) bytes.push(cur.charCodeAt(j));
    prev = cur;
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}
// lzUnpack as a resumable job (the sliced save load): lzUnStep(J, until) -> true while more is left; J.out = lzUnpack's exact string
function lzUnJob(s) { s = String(s); return s.startsWith(LZ_MARK) ? { s, i: LZ_MARK.length, b: new Uint8Array(Math.max(64, s.length * 2)), n: 0, dict: [], next: 256, prev: null, out: null } : { out: s }; }
function lzUnStep(J, until) {
  if (J.out !== null) return false;
  const s = J.s, dict = J.dict; let i = J.i, n = J.n, next = J.next, prev = J.prev, b = J.b;
  while (i < s.length) {
    const end = Math.min(s.length, i + 4096);
    for (; i < end; i++) {
      const k = s.charCodeAt(i) - LZ_OFF;
      if (k === LZ_CLEAR) { dict.length = 0; next = 256; prev = null; continue; }
      const cur = k < 256 ? String.fromCharCode(k) : k < next ? dict[k] : prev + prev[0];
      if (prev !== null) dict[next++] = prev + cur[0];
      if (n + cur.length > b.length) { const g = new Uint8Array(Math.max(b.length * 2, n + cur.length)); g.set(b.subarray(0, n)); b = g; }
      for (let j = 0; j < cur.length; j++) b[n++] = cur.charCodeAt(j);
      prev = cur;
    }
    if (i < s.length && performance.now() >= until) { J.i = i; J.n = n; J.next = next; J.prev = prev; J.b = b; return true; }
  }
  if (!J.dec) { J.dec = true; J.i = i; J.n = n; J.b = b; return true; }   // (the decode gets a slice of its own)
  J.out = new TextDecoder().decode(b.subarray(0, n)); J.s = J.b = J.dict = J.prev = null; return false;
}
// JSON.parse in slices for a big top-level object: members found by a string-aware scan, parsed ~64 KB at a time
// into one object in the text's key order (same result as JSON.parse; a bad chunk throws like it). Anything not an object = one JSON.parse.
function jsonJob(t) { return t.charCodeAt(0) === 123 ? { t, i: 1, st: 1, d: 0, s: false, e: false, o: {}, out: undefined } : { out: JSON.parse(t) }; }
function jsonStep(J, until) {
  if (J.out !== undefined) return false;
  const t = J.t, L = t.length; let i = J.i, d = J.d, s = J.s, e = J.e;
  while (i < L) {
    const end = Math.min(L, i + 8192);
    for (; i < end; i++) {
      const c = t.charCodeAt(i);
      if (s) { if (e) e = false; else if (c === 92) e = true; else if (c === 34) s = false; continue; }
      if (c === 34) s = true; else if (c === 123 || c === 91) d++;
      else if ((c === 125 || c === 93) && d > 0) d--;
      else if (d === 0 && (c === 44 || c === 125) && (c === 125 || i - J.st >= 65536)) {
        if (i > J.st && /\S/.test(t.slice(J.st, Math.min(i, J.st + 64)))) { const part = JSON.parse('{' + t.slice(J.st, i) + '}'); for (const k in part) { if (k === '__proto__') Object.defineProperty(J.o, k, { value: part[k], enumerable: true, writable: true, configurable: true }); else J.o[k] = part[k]; } }
        J.st = i + 1;
        if (c === 125) { J.out = J.o; J.t = null; return false; }
        if (performance.now() >= until) { J.i = i + 1; J.d = d; J.s = s; J.e = e; return true; }
      }
    }
    if (performance.now() >= until) { J.i = i; J.d = d; J.s = s; J.e = e; return true; }
  }
  throw new SyntaxError('jsonStep: unterminated object');
}
let LS_PRE = null;   // (Map key -> value already unpacked + parsed by the sliced load; lsPre(k) = undefined when not there: read localStorage as before)
const lsPre = k => LS_PRE && LS_PRE.has(k) ? LS_PRE.get(k) : undefined;
const lsJson = v => v == null ? null : JSON.parse(v.startsWith(LZ_MARK) ? lzUnpack(v) : v);
const lsPacked = o => lzPack(JSON.stringify(o));
const PST_KEY = 'pocketPasser.pstats', HOF_KEY = 'pocketPasser.hof';
let PST = {}, HOF = [];   // HOF: [{ team, p: { name, tag, group, stars, face, num, age } }]
const CHOF_KEY = 'pocketPasser.coachHof';
let CHOF = [];   // coaching Hall of Fame: [{ team, year, p: { name, group: 'HC', stars, face }, wins, games, po, titles, teams: [], rings: [kind] }] (a snapshot, so he stays after leaving)
try { CHOF = lsJson(localStorage.getItem(CHOF_KEY)) || []; } catch (e) {}
try { PST = lsJson(localStorage.getItem(PST_KEY)) || {}; } catch (e) {}
try { HOF = lsJson(localStorage.getItem(HOF_KEY)) || []; } catch (e) {}
// Extended counters (see "extended stats" below): gs sn fm fl (starts, snaps, fumbles, lost) | QB lp ay xc sy th pu db sc t3a t3c rzt rzd qc gw
// | runners lr r20 yc mtf ok on | receivers lc yac sep spn rr dr cc si ss | blockers pbn pbw rbn rbw qa ha | defense qh hu prn prw tfl rs ta ff fr pd bat bk dt mtk
// ctg crc cyd ctd cs icy rsp bs | kicker fgl a1-a4 m1-m4 ko kot kod kor | punter pn pg pnet pl i20 ptb pfc pry pbk hang | returns kn ky kt kl un uy ut ul fc rf
const PST_ZERO = Object.fromEntries('pk sa pr pa pc py pt pi sq ca cy ct tg rc ry rt tk sk ic fg fa xp xa gs sn fm fl lp ay xc sy th pu db sc t3a t3c rzt rzd qc gw lr r20 yc mtf ok on lc yac sep spn rr dr cc si ss pbn pbw rbn rbw qa ha qh hu prn prw tfl rs ta ff fr pd bat bk dt mtk ctg crc cyd ctd cs icy rsp bs fgl a1 m1 a2 m2 a3 m3 a4 m4 ko kot kod kor pn pg pnet pl i20 ptb pfc pry pbk hang kn ky kt kl un uy ut ul fc rf il'.split(' ').map(k => [k, 0]));
const PST_MAX = new Set(['lp', 'lr', 'lc', 'fgl', 'pl', 'kl', 'ul', 'il']);   // (il = longest interception return, for the records)   // (longest-of counters: a season is the max of its games, not the sum)
const PST_BLANK = () => ({ ...PST_ZERO });
let pstGame = null, playPass = null;   // pstGame: this game's id / week / opponent; playPass: the pass thrown this play
// (a: your team, b: theirs, whichever side has the ball right now; each line's opponent is the OTHER team from the player's)
// each franchise save keeps its own stats ('pocketPasser.pstats.<slot>', same for the league's simulated lines); an exhibition has none of that: it starts
// from empty lines, shows only its own game and is never stored (the franchise's stats are put back when it's left)
const pstKey = base => curSlot == null ? base : `${base}.${curSlot}`;
// a write that may not fit: true if stored; a failure is noted in storeFails (saveToSlot reports them with the STORAGE FULL note)
let storeFails = [];
function lsTry(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { storeFails.push(k); console.warn('storage: not saved', k, e && e.name); return false; } }
let pstStash = null;
function pstExhibitionOn() { if (!pstStash) pstStash = { PST, LPST, RECS }; PST = {}; LPST = {}; RECS = recBlank(); }
function pstExhibitionOff() { if (pstStash) { PST = pstStash.PST; LPST = pstStash.LPST; RECS = pstStash.RECS || recBlank(); pstStash = null; } }
function pstLoadSlot(i) {
  pstStash = null;
  const rd = (base, legacy) => { const pre = lsPre(`${base}.${i}`); if (pre !== undefined) return pre || {}; let v = null; try { v = localStorage.getItem(`${base}.${i}`); if (v == null && legacy) { v = localStorage.getItem(base); if (v != null) localStorage.removeItem(base); } } catch (e) {} try { return lsJson(v) || {}; } catch (e) { return {}; } };   // (stats from before the slots go to the first save loaded)
  PST = rd(PST_KEY, true); LPST = rd(LPST_KEY, true);
  RECS = recBlank();   // (the old records book is dead (LEAGUE.rbk is the record book): never read or written; storeTidy deletes the stored copies)
  { const l = rd(LGHL_KEY); LGHL = Array.isArray(l) ? l : []; }
  const h = rd(HOF_KEY, true); HOF = Array.isArray(h) ? h : [];   // (each franchise has its own Hall of Fame)
  const c = rd(CHOF_KEY); CHOF = Array.isArray(c) ? c : [];
}
function pstSaveSlot(i) {   // -> true if every stats key fit
  let ok = lsTry(`${PST_KEY}.${i}`, lsPacked(PST));
  ok = lsTry(`${HOF_KEY}.${i}`, lsPacked(HOF)) && ok; ok = lsTry(`${CHOF_KEY}.${i}`, lsPacked(CHOF)) && ok;
  ok = lsTry(`${LPST_KEY}.${i}`, lsPacked(LPST)) && ok;
  return ok;
}
function pstInit() { if (LG_SAND) return; if (GAMEMODE.side) pstExhibitionOn(); const a = MATCH.you, b = MATCH.opp; pstGame = { id: Date.now(), yr: GAMEMODE.side || !season ? 0 : LEAGUE.year, wk: GAMEMODE.side || !season ? 0 : MATCH.playoff ? 'PO' : season.week, rd: !GAMEMODE.side && season && MATCH.playoff && po ? po.round : null, opp: b, a, b }; }
// a play by a man with no stat line (a filler: p.src null) goes on his team's tally for this game, game.tf.you / .opp (the human's side, like game.ty);
// team totals (TEAM STATS) = the players' lines + this, so nothing that happened on the field is missing from them
function pstTF(p, k, n = 1) {
  if (!p || (p.src && p.src.name) || tut || LG_SAND || !game) return;
  const side = p.team === 'def' ? SIDE.def : SIDE.off;
  const T = (game.tf || (game.tf = { you: {}, opp: {} }))[side]; T[k] = (T[k] || 0) + n;
}
const PST_TF_KEYS = new Set(['pd', 'dt', 'kt', 'ut', 'ff', 'fr']);   // (extended stats through px that the team totals read)
// a game that never reached pstFinish and won't be resumed (RESET GAME, a week started over): every line it wrote is removed, so season totals and the
// week's lookups never read it. Never in a league tape's sandbox, a scrimmage / practice rep (their lines are thrown away anyway) or for the game suspended to resume
function pstDropAbandoned() {
  const g = pstGame; if (!g || g.done || LG_SAND || GAMEMODE.side || tut) return;
  const S = suspended && suspended.pre && suspended.pre.pg; if (S && S.id === g.id) return;
  for (const e of Object.values(PST)) if (e && e.games && e.games.length && e.games.some(x => x.id === g.id)) e.games = e.games.filter(x => x.id !== g.id);
}
// this game's stat line for a roster player (null in the tutorial or for a nobody)
function pstRec(s) {
  if (!s || !s.name || tut || LG_SAND) return null;   // (LG_SAND: a league tape being made, see 02)
  if (!pstGame) pstInit();
  const e = PST[s.name] || (PST[s.name] = { pos: s.tag, group: s.group, games: [] });
  e.pos = s.tag; e.group = s.group;
  let g = e.games[e.games.length - 1];
  if (!g || g.id !== pstGame.id) { const theirs = pstGame.b && (ROSTER[pstGame.b] || []).includes(s); g = Object.assign(PST_BLANK(), { id: pstGame.id, yr: pstGame.yr, wk: pstGame.wk, rd: pstGame.rd, opp: theirs ? pstGame.a : pstGame.opp, tm: theirs ? pstGame.b : pstGame.a }); e.games.push(g); }   // (tm = his team that day: franchise career records)
  return g;
}
// a play ended (endPlay): passing, receiving and rushing lines
function pstPlay(text, next, kind) {
  const pp = playPass; playPass = null;
  try { dynLiveNote(text, next, kind, pp); dynInGame(); } catch (e) {}   // (adaptive difficulty: the live-only tally)
  if (tut || patMode !== null || kind === 'fg' || kind === 'fgmiss' || kind === 'punt') return;
  if (/SACKED/.test(text)) { const q = pstRec(qb && qb.src); if (q) q.sq++; else pstTF(qb, 'sq'); xPlay(text, next, kind, pp, true); return; }
  xPlay(text, next, kind, pp, false);
  const td = kind === 'td', yds = kind === 'turnover' || !Number.isFinite(td ? FIELD : next) ? 0 : Math.round(((td ? FIELD : next) - los) / YL);
  { const T = (game.ty || (game.ty = { you: { rush: 0, pass: 0 }, opp: { rush: 0, pass: 0 } }))[SIDE.off];   // (team yards)
    if (pp) { if (playCatcher) T.pass += yds; } else if (runner) T.rush += yds; }
  if (SIDE.off === 'you') { game.scriptN = (game.scriptN || 0) + 1; if (pp && playCatcher) hotNote(playCatcher, 'catch', yds); else if (!pp && runner) hotNote(runner, 'run', yds); }   // (Script Writer's count, Feed the Hot Hand's tally)
  if (pp) {
    const Q = pstRec(pp.q), C = playCatcher ? pstRec(playCatcher.src) : null, T = C || pstRec(tgt && tgt.src);   // (the man who caught it was targeted: a pass that ended up with another receiver never gives catches > targets)
    if (Q) Q.pa++; else pstTF(qb, 'pa');
    if (T) T.tg++;
    if (playCatcher) {   // (a catch: the QB's completion whoever caught it; a catcher with no line goes on his team's tally, and so does a QB with none)
      if (C) { C.rc++; C.ry += yds; if (td) C.rt++; } else { pstTF(playCatcher, 'rc'); pstTF(playCatcher, 'ry', yds); if (td) pstTF(playCatcher, 'rt'); }
      if (Q) { Q.pc++; Q.py += yds; if (td) Q.pt++; } else { pstTF(qb, 'pc'); pstTF(qb, 'py', yds); if (td) pstTF(qb, 'pt'); }
    }
    pstLast = { pid: runPid, Q, C, R: null, yds, los, td, side: SIDE.off, pass: !!playCatcher };
  } else if (runner) {
    const R = pstRec(runner.src);
    if (R) { R.ca++; R.cy += yds; if (td) R.ct++; } else { pstTF(runner, 'ca'); pstTF(runner, 'cy', yds); if (td) pstTF(runner, 'ct'); }
    pstLast = { pid: runPid, Q: null, C: null, R, yds, los, td, side: SIDE.off, pass: false };
  }
}
// the booth reversed a ruling of short into a touchdown (refRevApply): the play's lines get the score and the last yards (touchdown() runs with revRedo, no pstPlay)
let pstLast = null;   // (the last scrimmage play's lines, this play only: runPid)
function pstTdLate() {
  const L = pstLast; if (!L || L.pid !== runPid || L.td) return;
  L.td = true; const add = Math.round((FIELD - L.los) / YL) - L.yds;
  if (L.C) { L.C.ry += add; L.C.rt++; if (L.Q) { L.Q.py += add; L.Q.pt++; } }
  else if (L.R) { L.R.cy += add; L.R.ct++; }
  const T = game.ty && game.ty[L.side]; if (T && (L.C || L.R)) T[L.pass ? 'pass' : 'rush'] += add;
}
// linemen: pk pancakes, sa sacks allowed, pr pressures allowed (a rusher beating the block: once a rusher a play; a sack counts as one too)
const pstOL = (b, k) => { const e = b && b.team === 'off' && (ols.includes(b) || recs.includes(b) || b === rb) && pstRec(b.src); if (e) { e[k]++; if (k === 'sa') e.qa++; if (k === 'sa' || k === 'pr') b.pbLost = runPid; } };   // (a tight end / receiver / back blocking counts too)
let pstSackPid = -1;
function pstTackle(d, sack) {
  if (d && d === ud && !sack && SIDE.ctl.off === 'cpu' && LEAGUE && LEAGUE.ft && ftOn()) LEAGUE.ft.tk = (LEAGUE.ft.tk || 0) + 1;   // (A6: his first regular tackle opens the hit stick lesson)
  const D = d && pstRec(d.src); if (D) { D.tk++; if (sack) D.sk++; } else if (d) { pstTF(d, 'tk'); if (sack) pstTF(d, 'sk'); }
  if (d) { lastTkl = d; lastTklPid = runPid; if (D && sack && d.blitz && d.src.group !== 'DL') D.bs++; for (const o of dl) if (o !== d && dist(o, d) < 2 * YD) { px(o, 'ta'); return pstTackle2(d, sack); } for (const o of back7) if (o !== d && dist(o, d) < 2 * YD) { px(o, 'ta'); break; } }
  pstTackle2(d, sack);
}
function pstTackle2(d, sack) {
  if (sack && d && pstSackPid !== runPid) {   // (a sack is the blocker's: the one who lost him, else the nearest lineman)
    pstSackPid = runPid;
    const blk = d.beat && (ols.includes(d.beat) || recs.includes(d.beat) || d.beat === rb) ? d.beat : ols.reduce((m, b) => (!m || dist(b, d) < dist(m, d) ? b : m), null);
    pstOL(blk, 'sa');
    if (d.pressPid !== runPid) { d.pressPid = runPid; pstOL(blk, 'pr'); px(d, 'prw'); }
  }
}
// a simulated defensive play of theirs: a tackle / sack / pick for one of your starters (a named star first)
function pstSimDef(flag, made, who) {   // -> the man who has the ball after a pick / fumble / strip (a defensive TD's scorer), else null
  if (tut) return null;
  const st = startersOf(MATCH.you), D = (ROSTER[MATCH.you] || []).filter(p => st.has(p) && !OFF_GROUPS.includes(p.group) && !isOut(p));
  if (!D.length) return null;
  const w = { tk: { LB: 3, S: 2, DL: 1.5, CB: 1.5 }, sk: { DL: 3, LB: 1.5, CB: 0.2, S: 0.2 }, ic: { CB: 3, S: 3, LB: 1, DL: 0 } };
  const choose = k => { const ws = D.map(p => w[k][p.group] || 0), t = ws.reduce((a, b) => a + b, 0); if (!t) return null; let r = Math.random() * t; return D.find((p, i) => (r -= ws[i]) < 0) || D[0]; };
  const named = who && D.find(p => p === who);
  const give = (k, p) => { const g = p && pstRec(p); if (g) g[k]++; };
  const rnd = Math.random, extra = (k, n = 1) => give(k, choose('tk'));
  for (const p of D) { const e = pstRec(p); if (e) { e.sn++; if (p.group === 'DL') e.prn++; else e.cs++; } }
  if (flag === 'sack' || flag === 'strip') { const p = named || choose('sk'); give('sk', p); give('tk', p); give('prw', p); give('tfl', p); if (p && p.group !== 'DL') give('bs', p); if (flag === 'strip') { give('ff', p); return p; } }
  else if (flag === 'int') { const p = named || choose('ic'); give('ic', p); give('pd', p); const g = p && pstRec(p); if (g) g.icy += Math.round(rnd() * 25); return p; }
  else if (flag === 'fumble' || flag === 'fumblekept') { const p = named || choose('tk'); give('tk', p); if (flag === 'fumble') { give('ff', p); const f = choose('tk'); give('fr', f); return f; } }
  else if (made) {
    const p = named || choose('tk'); give('tk', p);
    if (rnd() < 0.55) extra('ta');
    if (rnd() < 0.09) extra('mtk');
    if (rnd() < 0.07) give('tfl', p);
    if (rnd() < 0.3) give('rs', p);
    if (rnd() < 0.12) extra('hu');
  } else if (rnd() < 0.18) extra('pd');
  return null;
}
// a simulated kick of yours (simStat, the auto-kicked try): your kicker's line
function pstSimKick(k, good, team) { if (tut) return; const K = kickerFor(team || MATCH.you), g = K && K.name ? pstRec(K) : null; if (!g) return; if (k === 'fg') { g.fa++; if (good) g.fg++; } else { g.xa++; if (good) g.xp++; } }
// a simulated play of your offense (simStat): who the stat sheet gave it to is credited here too, with a lineman's share
function pstSimOff(s, Qi, Ri, tm) {   // tm = the team key when it's THEIR simulated drive: their starters get lines too (box score / stats page)
  const S0 = tm ? [...startersOf(tm)].filter(p => p && p.name && !isOut(p)) : null, by0 = gr => S0.filter(p => p.group === gr);
  const slot0 = i => i === 0 ? by0('QB')[0] : i === 1 ? by0('RB')[0] : i === 2 ? by0('WR')[0] : i === 3 ? (by0('WR')[1] || by0('TE')[0]) : null;
  const g = i => { if (tm) { const p = i != null && i >= 0 ? slot0(i) : null; return p ? pstRec(p) : null; } const p = i != null && i >= 0 && LEAGUE.roster[i] && LEAGUE.roster[i][2]; return p && !isOut(p) ? pstRec(p) : null; };
  const st = startersOf(tm || MATCH.you), benchRec = () => {   // (the sheet's "bench receiver" (index -1): a real starting WR / TE who isn't one of the named ones, so the QB's completion has a catcher's line)
    const named = new Set(tm ? [slot0(2), slot0(3)] : [2, 3].map(i => LEAGUE.roster[i] && LEAGUE.roster[i][2]));
    const p = (ROSTER[tm || MATCH.you] || []).find(p => st.has(p) && (p.group === 'WR' || p.group === 'TE') && !named.has(p) && !isOut(p) && p.name); return p ? pstRec(p) : null; };
  const Q = g(Qi), R = g(Ri) || (Ri === -1 && (s.pass || s.incompl) ? benchRec() : null), OL = tm ? by0('OL') : (ROSTER[MATCH.you] || []).filter(p => st.has(p) && p.group === 'OL' && !isOut(p));
  const ol = k => { if (!OL.length) return; const e = pstRec(OL[Math.floor(Math.random() * OL.length)]); if (e) e[k]++; };
  const rnd = Math.random, drop = !s.sacked && !s.qbRun && (s.pass || s.incompl || s.flag === 'int');
  for (const b of OL) { if (drop) { const e = pstRec(b); if (e) { e.pbn++; e.pbw++; } } else if (!s.sacked) { const e = pstRec(b); if (e) { e.rbn++; if (s.gain >= 3) e.rbw++; } } }
  if (s.sacked) {
    if (Q) { Q.sq++; Q.db++; Q.pu++; Q.on++; Q.sy += 4 + Math.round(rnd() * 5); }
    ol('sa'); ol('pr');
    const E = OL.length ? pstRec(OL[Math.floor(rnd() * OL.length)]) : null; if (E) { E.qa++; E.pbw = Math.max(0, E.pbw - 1); }
    return;
  }
  if (s.flag === 'int') { if (Q) { Q.pa++; Q.pi++; Q.db++; Q.on++; Q.ay += Math.round(8 + rnd() * 12); Q.xc += 0.5; } if (rnd() < 0.15) ol('pr'); return; }
  if (s.incompl) {
    const ay = Math.round(6 + rnd() * 14);
    if (Q) { Q.pa++; Q.db++; Q.on++; Q.ay += ay; Q.xc += xcOf(ay); if (rnd() < 0.2) Q.pu++; }
    if (R) { R.tg++; R.on++; R.ay += ay; R.sep += 1.2 + rnd() * 2; R.spn++; if (rnd() < 0.08) R.dr++; }
    if (rnd() < 0.2) ol('pr');
    return;
  }
  if (s.pass) {
    const yac = Math.min(s.gain, Math.round(s.gain * rnd() * 0.7)), ay = Math.max(0, s.gain - yac);
    if (Q) { Q.pa++; Q.pc++; Q.py += s.gain; if (s.td) Q.pt++; Q.db++; Q.on++; if (s.gain >= 10) Q.ok++; Q.ay += ay; Q.xc += xcOf(ay); if (s.gain > Q.lp) Q.lp = s.gain; if (rnd() < 0.2) Q.pu++; if (rnd() < 0.08) Q.th++; }
    if (R) { R.tg++; R.rc++; R.ry += s.gain; if (s.td) R.rt++; R.on++; if (s.gain >= 6) R.ok++; R.ay += ay; R.yac += yac; R.sep += 1.5 + rnd() * 3; R.spn++; if (s.gain > R.lc) R.lc = s.gain; if (rnd() < 0.12) R.cc++; }
    if (rnd() < 0.1) ol('pr');
  } else {
    const c = s.qbRun ? Q : R; if (c) { c.ca++; c.cy += s.gain; if (s.td) c.ct++; c.on++; if (s.gain >= 4) c.ok++; if (s.gain > c.lr) c.lr = s.gain; if (s.gain >= 20) c.r20++; c.yc += Math.round(Math.max(0, s.gain) * (0.4 + rnd() * 0.2)); if (rnd() < 0.18) c.mtf++; if (s.qbRun) { c.sc++; c.db++; } }
    if (rnd() < 0.2) ol('pk');
  }
}
function pstInt(d) {
  const D = d && pstRec(d.src); if (D) D.ic++; else pstTF(d, 'ic');
  const Q = playPass && !playPass.int ? pstRec(playPass.q) : null; if (Q) Q.pi++; else if (playPass && !playPass.int) pstTF(qb, 'pi');
  if (playPass) playPass.int = true;
}
// the game is over (openResults): everyone who started gets a line (games played), the stars' simulated defense / kicking lines are added, then it's saved
function pstFinish() { choreFlush('pstFinish');
  if (tut || (pstGame && pstGame.done)) return;
  try {
    if (!pstGame) pstInit();
    pstGame.done = true;
    const you = MATCH.you, mine = new Set((ROSTER[you] || []).map(s => s.name)), st = startersOf(you);
    for (const s of ROSTER[you] || []) if (st.has(s) && !isOut(s)) pstRec(s);
    xFinish(you, st);
    const sc =(a, b) => `${a > b ? 'W' : a < b ? 'L' : 'T'} ${a}-${b}`, res = sc(game.blue, game.red), resO = sc(game.red, game.blue);
    for (const [name, e] of Object.entries(PST)) {
      const g = e.games[e.games.length - 1];
      if (g && g.id === pstGame.id) { g.res = mine.has(name) ? res : resO; for (const k in PST_ZERO) if (!g[k]) delete g[k]; else if (g[k] % 1) g[k] = Math.round(g[k] * 100) / 100; }   // (zeros aren't stored: lines stay small)
    }
    STATS = statsFromPst();   // (one book: the stars' result-screen / XP rows are read from their lines for this game)
    if (!pstStash) bigSave(pstKey(PST_KEY), PST);   // (an exhibition's lines aren't kept; a write that doesn't fit no longer skips recFinal)
    recFinal();
    try { achFinal(); } catch (e) { console.warn('achievements', e); }   // (the game's stickers, given at the final whistle)
  } catch (err) {}
}

// --- records: the RECORD BOOK (RECORDS on the Hall of Fame; screen = drawRecords in 11-cards-trades). A league book + one book per franchise, for single
// game / season / career / team / playoffs. One table, RB_CATS, drives all of it: the made-up history, live tracking and the screen.
// Stored on LEAGUE.rbk (leagueReset = a new career = a new book; saved with the slot): { seed, L: { cat: [entry] }, F: { team: { cat: [entry] } },
// tm (this season's team totals), stk (win streaks), pbw (Paper Bowl wins: name -> { team: n }), news / chase (home screen popups) }.
// Only marks set in THIS league are stored. The made-up history (RB.hist seasons before your first) is rebuilt from the seed when it's needed
// (rbFakeBuild = league, rbFakeTeam = one franchise; deterministic, cached in RB_FAKE), and a book = that history + the stored entries, best RB.top kept.
// entry = { v, n (holder: a name, or a team code for team marks), t (team), y (season; <= 0 = the made-up years), w (week; 'PO' + r = round in the
// playoffs), p (position), y0 (first season of a career / streak) }. Simulated games count exactly like played ones; difficulty is never looked at.
// Feeds: recLive (every play you play: the call on the field), recFinal (pstFinish), recSim (pstSimGame), recTeamGame / rbTeamGame (every final score),
// rbWeek (seasons + careers: weekly, locked at season end, playoff careers after each round), rbPaperBowl (poAfter).
// The old RECS lists (RECS, REC_KEY, recBlank) only stay so old saves / exhibitions load; nothing reads them now.
const REC_KEY = 'pocketPasser.records';
const recBlank = () => ({ play: {}, game: {}, mine: { play: {}, game: {} }, tm: {}, who: {} });
let RECS = recBlank();
const myTeamCode = () => season ? season.team : MATCH.you;
const RB = {
  top: 5, hist: 40, games: 17,           // entries kept a category; made-up seasons before yours; games a season (17: NFL marks need no scaling)
  q: { pa: 14, ca: 6.25, fa: 1, gpa: 20 },   // season rates need these per team game (x games: 238 att / 106 carries / 17 FGA); gpa = attempts for a one-game rating
  jit: 0.02, capUp: 0.06,                // the made-up #1 lands within +-jit of its anchor; capped marks (99-yd plays, 158.3, 100%) aim capUp over the cap, so several tie on it
  cv: { g: 0.04, s: 0.1, t: 0.1, f: 0.07 },   // how far under #1 the rest sit (game / season / team / franchise lists): spread per unit of draw (a category's own `cv` wins)
  fGap: 0.45,                            // franchise lists: mean gap between neighbours, in draw units
  arcs: 150,                             // made-up careers per position group (career lists come from these arcs, not full rosters)
  fNoise: [0.7, 1.0], lean: 0.12,        // a franchise's #1 = base x a noise in this range, + its historic lean (pass / run / defense, ~-2..2) x lean
  fBase: 0.85,                           // franchise base where the base book (a long-history NFL franchise) has no number = the league anchor x this
  chaseWk: 8, chaseMax: 2, newsMax: 6, color: '#ffd94a', ink: '#5a3a00',
};
// made-up holders: a first initial from the draft pool + a surname from this list (kept clear of well-known NFL names)
const RB_SURN = ('Halvorsen Brannigan Castellow Delacroix Everly Fennimore Gallard Haverty Ingvarsen Kettering Lindqvist Pemberton Quintero Radcliffe Thackeray Ulrich ' +
  'Vanterpool Wexford Yardley Ambrose Birchfield Eckhart Hollister Imbler Jardine Kowalczyk Mottram Oduya Pellegrini Strickley Underhill Varga Whitcombe Abernathy ' +
  'Brightwell Cordell Dunmore Elsworth Farrington Hemsworth Ingleby Jolliffe Kinsella Lattimer Nettleton Ormsby Sorensen Tremblay Vickery Wainwright Yelverton Zellner ' +
  'Draycott Easterbrook Fairweather Huxley Lockhart Ashgrove Bellweather Quarrington').split(' ');
const rbN = k => g => g[k] || 0;
const rbScr = g => (g.cy || 0) + (g.ry || 0);
const rbAP = g => rbScr(g) + (g.ky || 0) + (g.uy || 0) + (g.icy || 0);
const rbRate = g => { if (!g.pa) return 0; const c = x => Math.max(0, Math.min(2.375, x)); return (c((g.pc / g.pa - 0.3) * 5) + c(((g.py || 0) / g.pa - 3) * 0.25) + c((g.pt || 0) / g.pa * 20) + c(2.375 - (g.pi || 0) / g.pa * 25)) / 6 * 100; };   // the NFL passer rating
// QBR (0-100) is our own, ESPN's isn't public: an EPA-like value per action play = (pass yds + 0.6 x QB rush yds + 20 a TD - 45 an INT - sack yds
// (6.5 a sack when not counted) - 25 a lost fumble) / (attempts + sacks + carries), through a logistic: a league-average ~6.0 = ~53, an elite ~9.5 = ~88.
const rbQbr = g => { const n = (g.pa || 0) + (g.sq || 0) + (g.ca || 0); if (!g.pa || !n) return 0; const v = ((g.py || 0) + 0.6 * (g.cy || 0) + 20 * ((g.pt || 0) + (g.ct || 0)) - 45 * (g.pi || 0) - (g.sy || 6.5 * (g.sq || 0)) - 25 * (g.fl || 0)) / n; return 100 / (1 + Math.exp(-(v - 5.8) / 1.9)); };
const rbQ = (k, per) => g => (g[k] || 0) >= per * RB.games;
// [id, scope, label, value of a line, anchor = the league #1 the made-up history aims at (real NFL marks nudged ~1-3%), franchise base (0 = anchor x fBase), options]
// scope: g = player game, s = season, c = career, tg / ts = team game / season, pg / pc / tp = playoff player game / career / team game.
// options: lo (lower is better), q (qualifier on the line), lock (season: only counted once the season is over), cap (can't go past), fmt (n / h (halves) / d1 /
// pct / rec), side (the historic lean that helps it: pass / run / def / st / off), pos (made-up holder's position), arc (career group), live (false = not play by play)
// Franchise bases: a long-history NFL franchise's book (Green Bay's, from memory); 0 where unsure.
const RB_RAW = [
  ['g_py', 'g', 'PASSING YARDS', 'py', 547, 480, { side: 'pass', pos: 'QB' }],
  ['g_pt', 'g', 'PASSING TDS', 'pt', 7, 6, { side: 'pass', pos: 'QB' }],
  ['g_pc', 'g', 'COMPLETIONS', 'pc', 44, 0, { side: 'pass', pos: 'QB' }],
  ['g_prt', 'g', 'PASSER RATING (20+ ATT)', rbRate, 158.3, 155, { side: 'pass', pos: 'QB', fmt: 'd1', cap: 158.3, q: g => (g.pa || 0) >= RB.q.gpa, live: false }],
  ['g_cy', 'g', 'RUSHING YARDS', 'cy', 291, 218, { side: 'run', pos: 'RB' }],
  ['g_ct', 'g', 'RUSHING TDS', 'ct', 6, 4, { side: 'run', pos: 'RB' }],
  ['g_ry', 'g', 'RECEIVING YARDS', 'ry', 329, 257, { side: 'pass', pos: 'WR' }],
  ['g_rc', 'g', 'RECEPTIONS', 'rc', 20, 14, { side: 'pass', pos: 'WR' }],
  ['g_rt', 'g', 'RECEIVING TDS', 'rt', 5, 4, { side: 'pass', pos: 'WR' }],
  ['g_scr', 'g', 'SCRIMMAGE YARDS', rbScr, 335, 0, { side: 'run', pos: 'RB' }],
  ['g_ap', 'g', 'ALL-PURPOSE YARDS', rbAP, 396, 0, { side: 'st', pos: 'RB' }],
  ['g_sk', 'g', 'SACKS', 'sk', 6.5, 5, { side: 'def', pos: 'DE', fmt: 'h' }],
  ['g_tfl', 'g', 'TACKLES FOR LOSS', 'tfl', 6, 0, { side: 'def', pos: 'DT' }],
  ['g_tk', 'g', 'TACKLES', 'tk', 24, 0, { side: 'def', pos: 'LB' }],
  ['g_ic', 'g', 'INTERCEPTIONS', 'ic', 4, 3, { side: 'def', pos: 'CB' }],
  ['g_ff', 'g', 'FORCED FUMBLES', 'ff', 4, 0, { side: 'def', pos: 'DE' }],
  ['g_lp', 'g', 'LONGEST PASS', 'lp', 99, 99, { side: 'pass', pos: 'QB', cap: 99 }],
  ['g_lr', 'g', 'LONGEST RUN', 'lr', 99, 98, { side: 'run', pos: 'RB', cap: 99 }],
  ['g_lc', 'g', 'LONGEST RECEPTION', 'lc', 99, 99, { side: 'pass', pos: 'WR', cap: 99 }],
  ['g_fgl', 'g', 'LONGEST FIELD GOAL', 'fgl', 65, 58, { side: 'st', pos: 'K' }],
  ['g_pl', 'g', 'LONGEST PUNT', 'pl', 97, 90, { side: 'st', pos: 'P' }],
  ['g_rtd', 'g', 'RETURN TDS (KR + PR)', g => (g.kt || 0) + (g.ut || 0), 2, 2, { side: 'st', pos: 'WR' }],
  ['s_py', 's', 'PASSING YARDS', 'py', 5412, 4643, { side: 'pass', pos: 'QB' }],
  ['s_pt', 's', 'PASSING TDS', 'pt', 54, 48, { side: 'pass', pos: 'QB' }],
  ['s_cp', 's', 'COMPLETION % (QUALIFIED)', g => g.pa ? 100 * g.pc / g.pa : 0, 73.7, 70.7, { side: 'pass', pos: 'QB', fmt: 'pct', q: rbQ('pa', RB.q.pa), lock: true }],
  ['s_prt', 's', 'PASSER RATING (QUALIFIED)', rbRate, 121.8, 121, { side: 'pass', pos: 'QB', fmt: 'd1', q: rbQ('pa', RB.q.pa), lock: true }],
  ['s_qbr', 's', 'QBR (QUALIFIED)', rbQbr, 86.4, 84, { side: 'pass', pos: 'QB', fmt: 'd1', q: rbQ('pa', RB.q.pa), lock: true }],
  ['s_lint', 's', 'FEWEST INTS (QUALIFIED)', 'pi', 2, 2, { side: 'pass', pos: 'QB', lo: true, q: rbQ('pa', RB.q.pa), lock: true }],
  ['s_cy', 's', 'RUSHING YARDS', 'cy', 2087, 1883, { side: 'run', pos: 'RB' }],
  ['s_ct', 's', 'RUSHING TDS', 'ct', 27, 19, { side: 'run', pos: 'RB' }],
  ['s_ypc', 's', 'YARDS PER CARRY (QUALIFIED)', g => g.ca ? g.cy / g.ca : 0, 8.3, 0, { side: 'run', pos: 'RB', fmt: 'd1', q: rbQ('ca', RB.q.ca), lock: true }],
  ['s_ry', 's', 'RECEIVING YARDS', 'ry', 1948, 1519, { side: 'pass', pos: 'WR' }],
  ['s_rc', 's', 'RECEPTIONS', 'rc', 147, 123, { side: 'pass', pos: 'WR' }],
  ['s_rt', 's', 'RECEIVING TDS', 'rt', 22, 18, { side: 'pass', pos: 'WR' }],
  ['s_scr', 's', 'SCRIMMAGE YARDS', rbScr, 2476, 2250, { side: 'run', pos: 'RB' }],
  ['s_td', 's', 'TOTAL TDS', g => (g.ct || 0) + (g.rt || 0) + (g.kt || 0) + (g.ut || 0) + (g.dt || 0), 30, 20, { side: 'run', pos: 'RB' }],
  ['s_sk', 's', 'SACKS', 'sk', 23, 19.5, { side: 'def', pos: 'DE', fmt: 'h' }],
  ['s_tfl', 's', 'TACKLES FOR LOSS', 'tfl', 38, 0, { side: 'def', pos: 'DE' }],
  ['s_ic', 's', 'INTERCEPTIONS', 'ic', 13, 10, { side: 'def', pos: 'CB' }],
  ['s_ff', 's', 'FORCED FUMBLES', 'ff', 10, 0, { side: 'def', pos: 'DE' }],
  ['s_pk', 's', 'PANCAKES', 'pk', 58, 0, { side: 'run', pos: 'OL' }],
  ['s_fg', 's', 'FIELD GOALS MADE', 'fg', 43, 33, { side: 'st', pos: 'K' }],
  ['s_fgp', 's', 'FIELD GOAL % (QUALIFIED)', g => g.fa ? 100 * g.fg / g.fa : 0, 100, 96, { side: 'st', pos: 'K', fmt: 'pct', cap: 100, q: rbQ('fa', RB.q.fa), lock: true }],
  ['s_kp', 's', 'KICKER POINTS', g => 3 * (g.fg || 0) + (g.xp || 0), 163, 141, { side: 'st', pos: 'K' }],
  ['c_py', 'c', 'PASSING YARDS', 'py', 87960, 61655, { arc: 'QB', pos: 'QB' }],
  ['c_pt', 'c', 'PASSING TDS', 'pt', 641, 475, { arc: 'QB', pos: 'QB' }],
  ['c_cy', 'c', 'RUSHING YARDS', 'cy', 18120, 8207, { arc: 'RB', pos: 'RB' }],
  ['c_ct', 'c', 'RUSHING TDS', 'ct', 161, 81, { arc: 'RB', pos: 'RB' }],
  ['c_ry', 'c', 'RECEIVING YARDS', 'ry', 22410, 9656, { arc: 'WR', pos: 'WR' }],
  ['c_rc', 'c', 'RECEPTIONS', 'rc', 1532, 743, { arc: 'WR', pos: 'WR' }],
  ['c_rt', 'c', 'RECEIVING TDS', 'rt', 194, 99, { arc: 'WR', pos: 'WR' }],
  ['c_sk', 'c', 'SACKS', 'sk', 197.5, 83.5, { arc: 'DE', pos: 'DE', fmt: 'h' }],
  ['c_tfl', 'c', 'TACKLES FOR LOSS', 'tfl', 172, 0, { arc: 'DE', pos: 'DE' }],
  ['c_ic', 'c', 'INTERCEPTIONS', 'ic', 79, 52, { arc: 'CB', pos: 'CB' }],
  ['c_gp', 'c', 'GAMES PLAYED', 'gp', 376, 258, { arc: 'K', pos: 'K' }],
  ['c_pb', 'c', 'PAPER BOWL WINS', 'pb', 7, 4, { arc: 'QB', pos: 'QB' }],
  ['t_pts', 'tg', 'POINTS IN A GAME', 'pts', 70, 57, { side: 'off' }],
  ['t_mar', 'tg', 'WINNING MARGIN', 'mar', 58, 0, { side: 'off' }],
  ['t_yds', 'tg', 'YARDS IN A GAME', 'yds', 720, 0, { side: 'off' }],
  ['t_spts', 'ts', 'POINTS IN A SEASON', 'pf', 598, 560, { side: 'off' }],
  ['t_spa', 'ts', 'FEWEST POINTS ALLOWED (SEASON)', 'pa', 172, 205, { side: 'def', lo: true, lock: true, q: s => (s.g || 0) >= RB.games }],
  ['t_syd', 'ts', 'YARDS IN A SEASON', 'yd', 7365, 6482, { side: 'off' }],
  ['t_stk', 'ts', 'LONGEST WIN STREAK', 'n', 20, 19, { side: 'off', streak: true, cv: 0.25 }],
  ['t_best', 'ts', 'BEST RECORD', s => (s.w || 0) + (s.t || 0) / 2, 16, 15, { side: 'off', fmt: 'rec', lock: true, q: s => (s.g || 0) >= RB.games }],
  ['p_py', 'pg', 'PASSING YARDS', 'py', 480, 0, { side: 'pass', pos: 'QB' }],
  ['p_pt', 'pg', 'PASSING TDS', 'pt', 6, 0, { side: 'pass', pos: 'QB' }],
  ['p_cy', 'pg', 'RUSHING YARDS', 'cy', 244, 0, { side: 'run', pos: 'RB' }],
  ['p_ry', 'pg', 'RECEIVING YARDS', 'ry', 238, 0, { side: 'pass', pos: 'WR' }],
  ['p_rc', 'pg', 'RECEPTIONS', 'rc', 15, 0, { side: 'pass', pos: 'WR' }],
  ['p_sk', 'pg', 'SACKS', 'sk', 4.5, 0, { side: 'def', pos: 'DE', fmt: 'h' }],
  ['p_ic', 'pg', 'INTERCEPTIONS', 'ic', 3, 0, { side: 'def', pos: 'CB' }],
  ['p_pts', 'tp', 'TEAM POINTS IN A GAME', 'pts', 62, 0, { side: 'off' }],
  ['pc_py', 'pc', 'CAREER PASSING YARDS', 'py', 13180, 0, { arc: 'QB', pos: 'QB' }],
  ['pc_pt', 'pc', 'CAREER PASSING TDS', 'pt', 86, 0, { arc: 'QB', pos: 'QB' }],
  ['pc_cy', 'pc', 'CAREER RUSHING YARDS', 'cy', 1560, 0, { arc: 'RB', pos: 'RB' }],
  ['pc_ry', 'pc', 'CAREER RECEIVING YARDS', 'ry', 2210, 0, { arc: 'WR', pos: 'WR' }],
  ['pc_rt', 'pc', 'CAREER RECEIVING TDS', 'rt', 21, 0, { arc: 'WR', pos: 'WR' }],
  ['pc_sk', 'pc', 'CAREER SACKS', 'sk', 16, 0, { arc: 'DE', pos: 'DE', fmt: 'h' }],
  ['pc_ic', 'pc', 'CAREER INTERCEPTIONS', 'ic', 9, 0, { arc: 'CB', pos: 'CB' }],
  ['pc_gp', 'pc', 'PLAYOFF GAMES PLAYED', 'gp', 47, 0, { arc: 'QB', pos: 'QB' }],
];
const RB_CATS = RB_RAW.map(([id, sc, l, f, a, fb, o]) => ({ id, sc, l, f: typeof f === 'string' ? rbN(f) : f, a, fb: fb || (o.lo ? a / RB.fBase : a * RB.fBase), ...o }));
const RB_BY = Object.fromEntries(RB_CATS.map(c => [c.id, c]));
const RB_ARC = { QB: [7, 20, 'pass'], RB: [5, 12, 'run'], WR: [6, 16, 'pass'], DE: [7, 17, 'def'], CB: [6, 15, 'def'], K: [10, 24, 'st'] };   // career groups: [shortest, longest season count, lean]
const RB_CHASE = new Set(['s_py', 's_pt', 's_cy', 's_ct', 's_ry', 's_rc', 's_rt', 's_scr', 's_td', 's_sk', 's_tfl', 's_ic', 's_fg']);   // season marks the chase note watches
const rbTeamCat = c => c.sc === 'tg' || c.sc === 'ts' || c.sc === 'tp';
const rbRound = (c, v) => c.fmt === 'h' || c.fmt === 'rec' ? Math.round(v * 2) / 2 : c.fmt === 'd1' || c.fmt === 'pct' ? Math.round(v * 10) / 10 : Math.round(v);
const rbStep = c => c.fmt === 'h' || c.fmt === 'rec' ? 0.5 : c.fmt === 'd1' || c.fmt === 'pct' ? 0.1 : 1;
const rbBetter = (c, a, b) => c.lo ? a < b - 1e-9 : a > b + 1e-9;
const rbSort = c => (a, b) => (c.lo ? a.v - b.v : b.v - a.v) || (a.y - b.y) || (String(a.w || '') < String(b.w || '') ? -1 : 1);   // (ties: who got there first)
function rbFmt(c, v) {
  if (c.fmt === 'rec') { const w = Math.floor(v), t = v % 1 ? 1 : 0; return `${w}-${RB.games - w - t}${t ? '-1' : ''}`; }
  if (c.fmt === 'pct') return v.toFixed(1) + '%';
  if (c.fmt === 'd1') return v.toFixed(1);
  if (c.fmt === 'h') return v % 1 ? v.toFixed(1) : String(v);
  return Math.round(v).toLocaleString('en-US');
}
const rbShort = n => { const s = String(n || ''); if (/^[A-Z]\. /.test(s)) return s; const i = s.indexOf(' '); return i > 0 ? `${s[0]}. ${s.slice(i + 1)}` : s; };   // "J. Doe"
const rbHolder = (c, e) => rbTeamCat(c) ? (NFL[e.n] ? teamFull(e.n) : String(e.n)) : rbShort(e.n);
const rbYear = y => y >= 1 ? pstYear(y) : NFL_START + y - 1;   // (made-up seasons are always shown as calendar years)
function rbk() { return LEAGUE.rbk || (LEAGUE.rbk = { seed: (Math.random() * 1e9) | 0, L: {}, F: {}, tm: null, stk: {}, pbw: {}, news: [], chase: [] }); }
let RB_PRE = false;   // (ROOT CAUSE of records falling on a new franchise's first day: the 16 weeks simmed before you take over fed the record book. While held (careerStart's skip) nothing is noted, and those games' lines carry `pre` so the season marks only count from the takeover)
const rbOn = () => !RB_PRE && !!season && !GAMEMODE.side && !tut && !pstStash && !!LEAGUE && LEAGUE.year >= 1;

// ---- the made-up history (fast, no game engine, no per-player objects, nothing but the top 5s kept) ----
const rbGauss = r => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(6.2831853 * r());   // N(0, 1) (a real tail: the season #1s need room above #5)
const rbGum = r => -Math.log(-Math.log(Math.min(1 - 1e-9, Math.max(1e-9, r()))));   // a tail draw: the best of many
let RB_FIRST = null;   // the first 140 of NAME_FIRST (09), frozen so a seeded book reads the same holders whatever names are added later
const rbName = r => { const F = RB_FIRST || (RB_FIRST = NAME_FIRST.slice(0, 140)); return `${F[Math.floor(r() * F.length)][0]}. ${RB_SURN[Math.floor(r() * RB_SURN.length)]}`; };
function rbKeep(top, s, o) {   // top RB.top by raw score, highest first (a tie keeps the earlier one)
  if (top.length >= RB.top && s <= top[top.length - 1].s) return;
  o.s = s; let i = top.length; top.push(o);
  while (i > 0 && top[i - 1].s < s) { top[i] = top[i - 1]; i--; }
  top[i] = o; if (top.length > RB.top) top.length = RB.top;
}
// raw scores -> values: #1 = the anchor (+- RB.jit), the rest by their ratio to #1
function rbScale(c, top, r, ratio) {
  if (!top.length) return [];
  const rec = c.fmt === 'rec', r1 = ratio(top[0]);   // (a best record stays at whole wins)
  let A = c.a * (1 + (c.cap ? RB.capUp : rec ? 0 : (r() * 2 - 1) * RB.jit));
  if (!c.cap && Math.abs(rbRound(c, A) - c.a) > 0.03 * c.a) A = c.a;   // (small whole numbers: rounding never takes #1 more than 3% off)
  return top.map(o => { const k = ratio(o) / r1; let v = c.lo ? A / k : A * k; if (c.cap) v = Math.min(c.cap, v); return Object.assign(o.e, { v: rec ? Math.round(v) : rbRound(c, v) }); });
}
let RB_FAKE = null;   // { seed, L: { cat: [entries] }, F: { team: { cat: [entries] } }, lean: { team: { pass, run, def, st, off } }, ms }
function rbFake() { const s = rbk().seed; if (!RB_FAKE || RB_FAKE.seed !== s) RB_FAKE = rbFakeBuild(s); return RB_FAKE; }
function rbFakeBuild(seed) {
  const t0 = performance.now(), T = Object.keys(NFL), nT = T.length, H = RB.hist, year0 = 1 - H, F = { seed, L: {}, F: {}, lean: {} };
  const r0 = bdRng('rbLean' + seed);
  for (const t of T) { const p = rbGauss(r0), u = rbGauss(r0), d = rbGauss(r0); F.lean[t] = { pass: p, run: u, def: d, st: rbGauss(r0) * 0.5, off: (p + u) / 2 }; }
  const pick = (r, side) => { let tot = 0; const w = T.map(t => { const x = Math.exp(0.6 * F.lean[t][side]); tot += x; return x; }); let x = r() * tot; for (let i = 0; i < nT; i++) if ((x -= w[i]) < 0) return T[i]; return T[nT - 1]; };
  for (const c of RB_CATS) {
    if (c.arc) continue;
    const r = bdRng(`rb:${seed}:${c.id}`), top = [], team = rbTeamCat(c), side = c.side || 'off', po = c.sc === 'pg' || c.sc === 'tp';
    if (c.sc === 's' || c.sc === 'ts') {   // every team's best season leader of its RB.hist seasons, straight from a tail draw (the max of 40 normals ~ 2.06 + 0.4 x Gumbel) + its lean
      for (let i = 0; i < nT; i++) {
        const t = T[i], z = 2.06 + 0.4 * rbGum(r) + RB.lean * 3 * F.lean[t][side];
        if (top.length < RB.top || z > top[top.length - 1].s) rbKeep(top, z, { e: { n: team ? t : '', t, y: year0 + Math.floor(r() * H), p: team ? 'TEAM' : c.pos } });
      }
    } else {   // a game mark: each season's best game, straight from a tail draw
      for (let y = 0; y < H; y++) {
        const z = rbGum(r);
        if (top.length < RB.top || z > top[top.length - 1].s) { const t = pick(r, side); rbKeep(top, z, { e: { n: team ? t : '', t, y: year0 + y, w: po ? 'PO' : 1 + Math.floor(r() * RB.games), ...(po ? { r: Math.floor(r() * 4) } : {}), p: team ? 'TEAM' : c.pos } }); }
      }
    }
    const cv = c.cv || (c.sc === 's' ? RB.cv.s : c.sc === 'ts' ? RB.cv.t : RB.cv.g);
    F.L[c.id] = rbScale(c, top, r, o => 1 + cv * o.s).map(e => { if (!e.n) e.n = rbName(r); return e; });
  }
  // careers: a few made-up arcs per position group (length, peak, durability, team success), each arc one holder across its group's lists
  const arcs = {};
  for (const g in RB_ARC) {
    const r = bdRng(`rbArc:${seed}:${g}`), [l0, l1, side] = RB_ARC[g], list = [];
    for (let i = 0; i < RB.arcs; i++) {
      const L = l0 + Math.floor(r() * (l1 - l0 + 1)), pk = Math.max(0.4, 1 + 0.2 * rbGauss(r)), dur = 0.7 + 0.3 * r();
      let vol = 0; for (let k = 0; k < L; k++) vol += 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, (k + 0.5) / L * 1.1));
      vol *= pk * dur;
      const t = pick(r, side), u = Math.exp(0.45 * rbGauss(r) + 0.25 * F.lean[t].off), y0 = year0 + Math.floor(r() * Math.max(1, H - L + 1));
      list.push({ g, vol, po: vol * u * (0.6 + 0.4 * r()), gp: L * 16.2 * dur, gpo: L * u * (0.5 + r()), pb: L * u * (0.5 + r()), t, y0, y1: Math.min(0, y0 + L - 1), r });
    }
    arcs[g] = list;
  }
  for (const c of RB_CATS) if (c.arc) {
    const r = bdRng(`rb:${seed}:${c.id}`), top = [], pc = c.sc === 'pc', key = c.id.endsWith('_gp') ? (pc ? 'gpo' : 'gp') : c.id === 'c_pb' ? 'pb' : pc ? 'po' : 'vol';
    const pool = c.id === 'c_gp' ? [...arcs.K, ...arcs.QB] : arcs[c.arc];
    for (const a of pool) rbKeep(top, a[key] * (key === 'vol' || key === 'po' ? 1 + 0.07 * rbGauss(r) : 1), { a });
    for (const o of top) { const a = o.a; if (!a.n) a.n = rbName(a.r); o.e = { n: a.n, t: a.t, y: a.y1, y0: a.y0, p: c.id === 'c_gp' ? a.g : c.pos }; }
    F.L[c.id] = rbScale(c, top, r, o => o.s);
  }
  F.ms = performance.now() - t0;
  return F;
}
// ---- franchise books: every franchise = the base book x its own noise (RB.fNoise) + its historic lean; never past the league's #5
// (so the league book really is the best of all of them), and the league's made-up entries of that team are in it ----
function rbFakeTeam(t) {
  const F = rbFake(); if (F.F[t]) return F.F[t];
  const B = {}, lean = F.lean[t] || { pass: 0, run: 0, def: 0, st: 0, off: 0 }, r = bdRng(`rbF:${F.seed}:${t}`), year0 = 1 - RB.hist;
  for (const c of RB_CATS) {
    const LL = F.L[c.id], L5 = LL[LL.length - 1], side = c.side || (c.arc ? RB_ARC[c.arc][2] : 'off'), team = rbTeamCat(c), po = c.sc === 'pg' || c.sc === 'tp';
    const nz = Math.max(RB.fNoise[0] - 0.05, Math.min(RB.fNoise[1], RB.fNoise[0] + (RB.fNoise[1] - RB.fNoise[0]) * (r() + r()) / 2 + RB.lean * lean[side]));
    const v1 = c.lo ? c.fb / nz : c.fb * nz, top = [{ s: 0 }];
    while (top.length < RB.top) top.push({ s: top[top.length - 1].s + Math.log(Math.max(1e-9, r())) * RB.fGap });   // (the gaps under #1 straight from the spacings of a top 5: no 40 draws per list)
    const own = top.map(o => {
      const k = 1 + RB.cv.f * o.s;
      let v = c.lo ? v1 / k : v1 * k; if (c.cap) v = Math.min(c.cap, v); v = rbRound(c, v);
      if (L5 && (c.cap ? rbBetter(c, v, L5.v) : !rbBetter(c, L5.v, v))) v = c.cap && L5.v === c.cap ? c.cap : rbRound(c, c.lo ? L5.v + rbStep(c) : L5.v - rbStep(c));   // (under the league's #5)
      const e = { v, n: team ? t : '', t, p: team ? 'TEAM' : c.pos };
      if (c.arc) { const L = RB_ARC[c.arc][0] + Math.floor(r() * (RB_ARC[c.arc][1] - RB_ARC[c.arc][0] + 1)); e.y0 = year0 + Math.floor(r() * Math.max(1, RB.hist - L + 1)); e.y = Math.min(0, e.y0 + L - 1); }
      else { e.y = year0 + Math.floor(r() * RB.hist); if (c.sc !== 's' && c.sc !== 'ts') { e.w = po ? 'PO' : 1 + Math.floor(r() * RB.games); if (po) e.r = Math.floor(r() * 4); } }
      if (!e.n) e.n = rbName(r);
      return e;
    }).filter(e => c.lo || e.v > 0);
    B[c.id] = [...LL.filter(e => e.t === t), ...own].sort(rbSort(c)).slice(0, RB.top);
  }
  F.F[t] = B;
  return B;
}
// ---- a book = the made-up history + this league's entries (memo per book / category, dropped when an entry goes in or another league loads) ----
const RB_MEMO = new Map();
let RB_VER = 0;   // bumps whenever any book changes (the record ribbon's cache)
function rbList(c, book) {
  const B = rbk(), key = book + '|' + c.id, m = RB_MEMO.get(key);
  if (m && m.B === B) return m.l;
  const fake = book === 'L' ? rbFake().L[c.id] : NFL[book] ? rbFakeTeam(book)[c.id] : [], live = ((book === 'L' ? B.L : B.F[book]) || {})[c.id] || [];
  const l = [...fake, ...live].sort(rbSort(c)).slice(0, RB.top);
  RB_MEMO.set(key, { B, l });
  return l;
}
const rbKey = (c, e) => c.streak ? `${e.t}|${e.y0}|${e.w0}` : c.sc === 'c' || c.sc === 'pc' ? e.n : c.sc === 's' || c.sc === 'ts' ? `${e.n}|${e.y}` : `${e.n}|${e.y}|${e.w}|${e.r == null ? '' : e.r}`;
// a candidate for one book: in if it beats the book's last kept entry (the same holder's same game / season / career / streak is replaced; repl = also by a
// worse number, for marks that can drop). Returns { rank, old (the #1 before, someone else), broke, tie } (broke / tie only when he wasn't #1 already) or null.
function rbTry(c, e, book, repl) {
  if (!book || (book !== 'L' && !NFL[book]) || !Number.isFinite(e.v) || (!c.lo && e.v <= 0)) return null;
  if (LEAGUE.year === 1 && (book === MATCH.you || e.t === MATCH.you)) return null;   // (his franchise's first season, rookie or veteran start: nothing by his team or its players enters a book)
  e.v = rbRound(c, e.v);
  const list = rbList(c, book), last = list[list.length - 1];
  if (!repl && list.length >= RB.top && !rbBetter(c, e.v, last.v) && !list.some(x => x.y >= 1 && x.n === e.n)) return null;   // (the quick no)
  const k = rbKey(c, e), same = list.find(x => x.y >= 1 && rbKey(c, x) === k);   // (live entries only: made-up years are <= 0)
  if (same && (same.v === e.v || (!repl && !rbBetter(c, e.v, same.v)))) return null;
  const others = same ? list.filter(x => x !== same) : list, wasTop = !!same && list[0] === same;
  const fits = others.length < RB.top || rbBetter(c, e.v, others[others.length - 1].v);
  if (!fits && !same) return null;
  const S = rbk(), store = book === 'L' ? S.L : (S.F[book] || (S.F[book] = {})), live = store[c.id] || (store[c.id] = []), li = live.findIndex(x => rbKey(c, x) === k);
  if (li >= 0) live.splice(li, 1);
  if (fits) live.push(e);
  RB_MEMO.delete(book + '|' + c.id); RB_VER++;
  const now = rbList(c, book), rank = now.indexOf(e) + 1;
  store[c.id] = live.filter(x => now.includes(x)); if (!store[c.id].length) delete store[c.id];
  if (!rank) return null;
  const old = others[0];
  const broke = !wasTop && rank === 1 && (!old || rbBetter(c, e.v, old.v));
  // own: he broke a #1 that was already his (a different game / season of his): the old holder is himself. The same game / season growing is not news.
  const own = broke && !!old && (rbTeamCat(c) ? old.t === e.t : old.n === e.n);
  return { rank, old, broke, own, tie: !wasTop && !!old && old.v === e.v };
}
const rbScopeWord = c => c.sc === 'g' || c.sc === 'tg' ? 'single-game' : c.sc === 's' || c.sc === 'ts' ? 'season' : c.sc === 'c' ? 'career' : 'playoff';
// a #1 fell (or was tied): the home-screen line (league marks for anyone, franchise marks for your team only) + the Post
function rbNote(c, book, res, e) {
  try { achRecord(c, book, res, e); } catch (x) {}   // (achievements: a record broken by your team)
  if (!res || res.rank > 2 || !(res.broke || res.tie)) return;
  const S = rbk(), lg = book === 'L', me = myTeamCode();
  if (!lg && e.t !== me) return;
  const old = res.old, sw = rbScopeWord(c), who = rbTeamCat(c) ? teamFull(e.t) : `${rbShort(e.n)} (${e.t})`, oldWho = old ? rbHolder(c, old) : '';
  const what = /^LONGEST /.test(c.l) ? aAn(`${rbFmt(c, e.v)}-yard ${c.l.slice(8).toLowerCase()}`) : `${rbFmt(c, e.v)} ${c.l.toLowerCase()}`;
  const tm = rbTeamCat(c), nick = k => NFL[k] ? `the ${NFL[k].nick}` : String(k), up = t => t.charAt(0).toUpperCase() + t.slice(1);   // (team marks: "the Bears" = they / their)
  const tWho = tm ? up(nick(e.t)) : who, tOld = tm && old ? nick(old.n) : oldWho;
  const txt = tm ? `${tWho} ${res.broke ? 'break' : 'tie'} ${old && !res.own ? poss(tOld) + ' ' : res.own ? 'their own ' : 'the '}${lg ? 'league' : 'franchise'} ${sw} record: ${what}${old ? ` (was ${rbFmt(c, old.v)})` : ''}.`
    : `${who}: ${what}, ${res.broke ? 'breaks' : 'ties'} ${old ? poss(oldWho) + ' ' : 'the '}${lg ? 'league' : 'franchise'} ${sw} record${old ? ` (${rbFmt(c, old.v)})` : ''}.`;
  if (!S.news.includes(txt)) { S.news.push(txt); if (S.news.length > RB.newsMax) S.news.shift(); }
  if (res.broke && res.rank === 1) {   // (the home popup's card: a mark that really fell, kept structured)
    const X = S.newsX || (S.newsX = []), key = `${book}|${c.id}|${e.n}|${e.y}|${e.w}`;
    const it = { key, n: e.n, t: e.t, team: rbTeamCat(c), cat: c.id, l: c.l, v: rbFmt(c, e.v), oldBy: old && !res.own ? oldWho : '', oldV: old ? rbFmt(c, old.v) : '', lg, sw, own: !!res.own };
    const i = X.findIndex(x => x.key === key || (x.cat === c.id && x.n === e.n && x.lg === lg)); if (i >= 0) X.splice(i, 1);
    X.push(it); if (X.length > RB.newsMax) X.shift();
  }
  if (lg && e.t === me && !rbTeamCat(c)) try { trophyAdd('record', rbShort(e.n)); } catch (err) {}   // (one of your players set a league record: the trophy room's shelf, once a season)
  try { const P = postS(); (P.notes || (P.notes = [])).push({ k: (tm ? 'recordTeam' : 'record') + (res.own ? 'Own' : ''), w: lg ? 9 : 6, team: NFL[e.t] ? e.t : null, big: lg, sl: { p: tWho, team: NFL[e.t] ? pTeam(e.t) : '', what: c.l.toLowerCase(), val: rbFmt(c, e.v), old: old ? (tm ? up(tOld) : oldWho) : 'the old mark', was: old ? rbFmt(c, old.v) : '', book: lg ? 'league' : 'franchise', scope: sw,
    Book: lg ? 'League' : 'Franchise', Scope: sw.replace(/(^|-)([a-z])/g, (m, a, b) => a + b.toUpperCase()), What: c.l.toLowerCase().replace(/\b[a-z]/g, m => m.toUpperCase()) } }); } catch (err) {}
}
// ---- live tracking ----
// one player's line for one game (played or simulated) against every game mark of the league book and his franchise's
function rbGameLine(name, pos, team, g, yr, wk, rd, live) {
  const out = [], isPO = wk === 'PO';
  if (!name || !team || !yr) return out;
  for (const c of RB_CATS) {
    if (c.sc !== (isPO ? 'pg' : 'g') || (live && c.live === false) || (c.q && !c.q(g))) continue;
    const v = c.f(g); if (!(v > 0)) continue;
    const e = { v, n: name, t: team, y: yr, w: wk, p: pos }; if (isPO) e.r = rd;
    for (const book of ['L', team]) { const res = rbTry(c, { ...e }, book, !live); if (res) { out.push({ c, book, res, e: { ...e, v: rbRound(c, v) } }); rbNote(c, book, res, e); } }
  }
  return out;
}
const recOn = () => rbOn() && !!pstGame && !!pstGame.yr;
const RB_CALLED = new Set();   // marks already called on the field this game
function recLive() {   // after every play of a game you play: a game mark falling right now gets its call (trophy over him, the old holder named, the crowd)
  perfNote('recLive');   // (FRAME TIMES spike tag)
  if (!recOn()) return;
  try {
    if (RB_CALLED.gid !== pstGame.id) { RB_CALLED.clear(); RB_CALLED.gid = pstGame.id; }
    let call = null;
    for (const p of allPlayers()) {
      const s = p && p.src; if (!s || !s.name) continue;
      const e = PST[s.name], g = e && e.games[e.games.length - 1];
      if (!g || g.id !== pstGame.id) continue;
      for (const x of rbGameLine(s.name, s.tag, g.tm || pstGame.a, g, pstGame.yr, pstGame.wk, pstGame.rd, true)) {
        if (x.res.rank !== 1 || !(x.res.broke || x.res.tie) || !x.res.old) continue;   // (own records count: broke is true for them)
        const k = x.book + x.c.id + s.name;
        if (RB_CALLED.has(k)) continue; RB_CALLED.add(k);
        if (!call || (x.book === 'L' && call.x.book !== 'L')) call = { p, x };
      }
    }
    if (call && !pstStash) {
      const { p, x } = call, fav = p.team === 'off' ? SIDE.off : SIDE.def;
      try { crowdOvation(fav); } catch (err) {}   // (the long ovation, a visitor's short)
      try { celebNote('rec', p); } catch (err) {}   // (a record fell on this play: its celebration is bigger, celebHype)
      annSayOwn(x.res.own ? 'stk_recordOwn' : x.res.broke ? 'stk_record' : 'stk_recordTie', { pri: 2.5, add: true, vars: { p: annName(p), old: rbHolder(x.c, x.res.old), mark: rbFmt(x.c, x.e.v) + ' ' + x.c.l, bk: x.book === 'L' ? 'league' : 'team' } });   // (the booth calls it; announcers off = no call, the home news note still tells him)
      if (rec && !rec.replaying) rec.big = true;
    }
  } catch (err) {}
}
function recFinal() {   // the game is over (pstFinish): every line that played (rates like passer rating are only judged now), then saved
  if (!recOn()) return;
  try {
    for (const [name, e] of Object.entries(PST)) {
      const g = e.games[e.games.length - 1];
      if (g && g.id === pstGame.id) rbGameLine(name, e.pos, g.tm || (pstGame.b && (ROSTER[pstGame.b] || []).some(s => s.name === name) ? pstGame.b : pstGame.a), g, pstGame.yr, pstGame.wk, pstGame.rd, false);
    }
    recSave();
  } catch (err) {}
}
function recSim(p, l, tm, yr, wk) {   // a simulated game's line for one starter (pstSimGame)
  if (!rbOn()) return;
  try { rbGameLine(p.name, p.tag, tm, l, yr, wk, wk === 'PO' && po ? po.round : null, false); } catch (err) {}
}
function recTeamGame(g, wk) { rbTeamGame(g, wk); }   // (old name: every regular-season final score)
function rbYards(g) {   // your played game's team yards (game.ty) onto the schedule entry; a simulated one of yours falls back to an estimate from the points
  try { if (g && g.hy == null && game && game.ty && !game.simAll) { const y = game.ty, you = y.you.rush + y.you.pass, op = y.opp.rush + y.opp.pass, mine = g.h === season.team; g.hy = mine ? you : op; g.ay = mine ? op : you; } } catch (e) {}
}
// a final score (yours and every simulated one; wk = 'PO' in the playoffs): team game marks, this season's team totals, win streaks
function rbTeamGame(g, wk) {
  if (!rbOn() || g.hs == null || g.rbd) return;
  g.rbd = 1;
  const yr = LEAGUE.year, S = rbk(), isPO = wk === 'PO', rd = isPO && po ? po.round : null;
  if (!isPO && (!S.tm || S.tm.yr !== yr)) S.tm = { yr, T: {} };
  for (const [t, pf, pa, yd] of [[g.h, g.hs, g.as, g.hy], [g.a, g.as, g.hs, g.ay]]) {
    const yds = yd != null ? yd : Math.round(LSIM.yBase + pf * LSIM.yPerPt), tg = { pts: pf, mar: pf > pa ? pf - pa : 0, yds };
    for (const c of RB_CATS) if (c.sc === (isPO ? 'tp' : 'tg')) {
      const v = c.f(tg); if (!(v > 0)) continue;
      const e = { v, n: t, t, y: yr, w: wk, p: 'TEAM' }; if (isPO) e.r = rd;
      for (const book of ['L', t]) rbNote(c, book, rbTry(c, { ...e }, book, true), e);
    }
    if (!isPO) { const s = S.tm.T[t] || (S.tm.T[t] = { w: 0, l: 0, t: 0, pf: 0, pa: 0, yd: 0, g: 0 }); s.g++; s.pf += pf; s.pa += pa; s.yd += yds; if (pf > pa) s.w++; else if (pf < pa) s.l++; else s.t++; }
    const k = S.stk[t] || (S.stk[t] = { n: 0 });   // win streaks run on through the playoffs and into the next season
    if (pf > pa) {
      if (!k.n) { k.y0 = yr; k.w0 = isPO ? 'PO' + rd : wk; }
      k.n++;
      const c = RB_BY.t_stk, e = { v: k.n, n: t, t, y: yr, y0: k.y0, w0: k.w0, p: 'TEAM' };
      if (k.n >= 3) for (const book of ['L', t]) rbNote(c, book, rbTry(c, { ...e }, book, false), e);
    } else k.n = 0;
  }
}
// seasons and careers: the season so far (counting marks weekly, rates and team records once it's over), careers whenever they move.
// mode: 'wk' (after a week), 'end' (the regular season is over: locks the season), 'po' (after a playoff round: playoff careers, Paper Bowl wins)
const RB_SUMK = 'py pt pc pa pi sq sy cy ca ct ry rc rt ky uy icy kt ut dt tk sk ic tfl ff pk fg fa xp fl'.split(' ');
function rbSum(gs) { const s = { gp: 0 }; for (const k of RB_SUMK) s[k] = 0; for (const g of gs) { s.gp += g.gp || 1; for (const k of RB_SUMK) if (g[k]) s[k] += g[k]; } return s; }
function rbWeek(mode) {
  if (!rbOn()) return;
  const t0 = performance.now(), yr = LEAGUE.year, S = rbk(), me = myTeamCode(), teamOf = {}, chase = [], isPO = mode === 'po', final = mode === 'end';
  for (const t of Object.keys(ROSTER)) for (const p of ROSTER[t] || []) if (p && p.name) teamOf[p.name] = t;
  const names = new Set([...Object.keys(PST), ...Object.keys(LPST)]);
  for (const name of names) {
    const gs = pstGames(name);
    if (!gs.length || gs[gs.length - 1].yr !== yr && !gs.some(g => g.yr === yr)) continue;   // (careers only move for men who played this season)
    const ent = PST[name] || LPST[name], pos = ent.pos, poL = gs.filter(g => g.wk === 'PO');
    const reg = gs.filter(g => g.wk !== 'PO'), cur = reg.filter(g => g.yr === yr && !g.gp && !g.pre), lastL = (isPO ? poL : cur)[(isPO ? poL : cur).length - 1];
    const team = (lastL && lastL.tm) || teamOf[name] || '';
    if (!team) continue;
    const pbw = S.pbw[name] || {}, byT = (lines, f) => { const o = {}; for (const g of lines) { const t = g.tm || team; (o[t] || (o[t] = [])).push(g); } return o; };
    if (!isPO) {
      if (cur.length) {
        const sm = rbSum(cur);
        for (const c of RB_CATS) {
          if (c.sc !== 's' || (c.lock && !final) || (c.q && !c.q(sm))) continue;
          const v = c.f(sm); if (c.lo ? !(v >= 0) : !(v > 0)) continue;
          const e = { v, n: name, t: team, y: yr, p: pos };
          for (const book of ['L', team]) rbNote(c, book, rbTry(c, { ...e }, book, !!c.lock), e);
          if (mode === 'wk' && season.week > RB.chaseWk && RB_CHASE.has(c.id) && sm.gp) {   // on pace for a season mark?
            const pace = v / sm.gp * RB.games;
            for (const book of team === me ? ['L', team] : ['L']) {
              const top = rbList(c, book).find(x => !(x.n === name && x.y === yr));
              if (top && pace >= top.v && v < top.v) chase.push({ mine: team === me, n: name, k: pace / top.v, txt: `${rbShort(name)} (${team}) is on pace for ${rbFmt(c, pace)} ${c.l.toLowerCase()}: needs ${rbFmt(c, top.v - v + (c.fmt === 'h' ? 0.5 : 1))} more to break the ${book === 'L' ? 'league' : 'franchise'} season mark (${rbFmt(c, top.v)}, ${rbHolder(c, top)}).` });
            }
          }
        }
      }
      const C = rbSum(reg), T = byT(reg); C.pb = Object.values(pbw).reduce((a, b) => a + b, 0);
      for (const c of RB_CATS) if (c.sc === 'c' && c.id !== 'c_pb') {
        const v = c.f(C); if (v > 0) { const e = { v, n: name, t: team, y: yr, y0: reg[0].yr, p: pos }; rbNote(c, 'L', rbTry(c, { ...e }, 'L', false), e); }
        for (const t in T) { const sm = rbSum(T[t]), v2 = c.f(sm); if (v2 > 0) { const e = { v: v2, n: name, t, y: yr, y0: T[t][0].yr, p: pos }; rbNote(c, t, rbTry(c, { ...e }, t, false), e); } }
      }
    } else if (poL.length) {   // playoff careers + Paper Bowl wins
      const C = rbSum(poL), T = byT(poL), c0 = RB_BY.c_pb, pb = Object.values(pbw).reduce((a, b) => a + b, 0);
      for (const c of RB_CATS) if (c.sc === 'pc') {
        const v = c.f(C); if (v > 0) { const e = { v, n: name, t: team, y: yr, y0: poL[0].yr, p: pos }; rbNote(c, 'L', rbTry(c, { ...e }, 'L', false), e); }
        for (const t in T) { const v2 = c.f(rbSum(T[t])); if (v2 > 0) { const e = { v: v2, n: name, t, y: yr, y0: T[t][0].yr, p: pos }; rbNote(c, t, rbTry(c, { ...e }, t, false), e); } }
      }
      if (pb > 0) { const e = { v: pb, n: name, t: team, y: yr, y0: (reg[0] || poL[0]).yr, p: pos }; rbNote(c0, 'L', rbTry(c0, { ...e }, 'L', false), e); for (const t in pbw) { const e2 = { ...e, v: pbw[t], t }; rbNote(c0, t, rbTry(c0, { ...e2 }, t, false), e2); } }
    }
  }
  if (!isPO && S.tm && S.tm.yr === yr) for (const [t, s] of Object.entries(S.tm.T)) for (const c of RB_CATS) {   // team seasons
    if (c.sc !== 'ts' || c.streak || (c.lock && !final) || (c.q && !c.q(s))) continue;
    const v = c.f(s); if (c.lo ? !(v >= 0) : !(v > 0)) continue;
    const e = { v, n: t, t, y: yr, p: 'TEAM' };
    for (const book of ['L', t]) rbNote(c, book, rbTry(c, { ...e }, book, !!c.lock), e);
  }
  chase.sort((a, b) => b.mine - a.mine || b.k - a.k);
  S.chase = mode === 'wk' ? [...new Set(chase.map(x => x.txt))].slice(0, RB.chaseMax) : [];
  S.ms = performance.now() - t0;
}
function rbPaperBowl(champ) {   // the Paper Bowl is over: a win for everyone on the champion's roster who played in it, then the playoff careers
  if (!rbOn()) return;
  const S = rbk(), yr = LEAGUE.year;
  for (const p of ROSTER[champ] || []) {
    if (!p || !p.name || !pstGames(p.name).some(x => x.yr === yr && x.wk === 'PO' && x.rd === 3 && !x.gp)) continue;
    const w = S.pbw[p.name] || (S.pbw[p.name] = {}); w[champ] = (w[champ] || 0) + 1;
  }
  rbWeek('po');
}
// the record ribbon on a player card: the #1s he holds right now (league first, then any franchise's)
function recSave() { if (pstStash) return true; return bigSave(pstKey(LGHL_KEY), LGHL); }   // (the dead RECS book is no longer stored)

// --- extended stats: the same lines carry ~100 more counters. Hot path = plain adds on the cached line (px); nothing is built per frame, lines drop their
// zeros when saved (pstFinish), and every derived number (ratings, rates, AV, grades) is only computed when the stats page draws it.
// No penalties exist in the game, so there are no penalty stats. Live plays: pstSnap / pstThrow / pstCatch / pstBreak / pstMiss / pstFumble / pstRecover /
// xPlay (endPlay) / pstSpecial (kicks, punts, returns). Simulated: pstSimOff / pstSimDef (your sim drives), pstSimGame (league), xFinish (game end).
let lastTkl = null, lastTklPid = -1, lastFum = null, playPick = null, rzDrive = false;
const XC = { base: 0.78, per: 0.016, min: 0.2 };   // expected completion % by air yards (for completion % over expected)
const PRESS_HEAT = 0.4;                             // pressure() at the throw that counts as a pressured dropback
const xcOf = ay => Math.max(XC.min, XC.base - XC.per * Math.max(0, ay));
const pxs = p => (p && p.src && !tut ? pstRec(p.src) : null);
function px(p, k, n = 1) { const g = pxs(p); if (g) g[k] += n; else if (PST_TF_KEYS.has(k)) pstTF(p, k, n); }
const statPx = px;
function pxMax(p, k, v) { const g = pxs(p); if (g && v > g[k]) g[k] = v; }
function pstSnap() {   // snaps, and where receivers lined up (a tight end tight to the line = in-line, otherwise slot)
  if (tut || patMode !== null) return;
  for (const r of recs) if (r.src && r.src.group === 'TE') { let m = 99; for (const b of ols) m = Math.min(m, Math.abs(b.y - r.y)); px(r, m < 3.5 * YD ? 'si' : 'ss'); }
}
function pstThrow() {   // who is covering the target and how open he is, the moment the ball leaves
  const pp = playPass; if (!pp || !tgt || tut) return;
  let m = 99, cov = null; for (const d of back7) { const k = dist(d, tgt); if (k < m) { m = k; cov = d; } }
  pp.sep = Math.min(m, 10 * YD) / YD; if (m <= 6 * YD) pp.cov = cov;
}
function pstCatch() {
  const pp = playPass; if (!pp || !tgt || tut) return;
  pp.cx = tgt.x; let m = 99; for (const d of back7) m = Math.min(m, dist(d, tgt));
  if (m < 1.4 * YD) pp.cc = true;
}
function pstBreak(text, by) {   // drops, passes defended, batted passes
  if (tut || !by) return;
  if (by.team === 'off') { if (text === 'Dropped!') px(by, 'dr'); return; }
  if (/^(Broken up|Tipped|Batted down)/.test(text)) { px(by, 'pd'); if (text !== 'Broken up!') by.tipPid = runPid; if (text !== 'Broken up!' && dl.includes(by)) px(by, 'bat'); }
}
function pstMiss(d, c) {   // a missed tackle, and the first contact on the runner (yards after contact count from there)
  if (tut) return;
  if (d.team === 'def') px(d, 'mtk');
  if (c.team === 'off') { px(c, 'mtf'); if (c.contPid !== runPid) { c.contPid = runPid; c.contX = c.x; } }
}
function pstFumble(c) {
  if (tut || c.team !== 'off') return;
  px(c, 'fm'); lastFum = c;
  if (lastTkl && lastTklPid === runPid) px(lastTkl, 'ff');
}
function pstRecover(near) {
  if (tut) return;
  px(near, 'fr'); if (near.team === 'def' && lastFum) px(lastFum, 'fl'); lastFum = null;
}
// a scrimmage play ended (called from pstPlay, for runs, passes and sacks)
function xPlay(text, next, kind, pp, sack) {
  if (!pstGame) pstInit();
  const td = kind === 'td', turn = kind === 'turnover', end = td ? FIELD : Number.isFinite(next) ? next : los, yds = turn ? 0 : Math.round((end - los) / YL);
  const ytg = Math.max(1, (lineToGain - los) / YL), good = td || yds >= ytg * (down <= 1 ? 0.4 : down === 2 ? 0.6 : 1), first = td || yds >= ytg;
  const pass = !isRunPlay, rusher = !pp && !sack && runner ? runner : null, scr = pass && rusher === qb;
  for (const p of allPlayers()) px(p, 'sn');
  const Q = pxs(qb), tkl = lastTkl && lastTklPid === runPid ? lastTkl : null;
  if (pass) {
    for (const d of dl) px(d, 'prn'); for (const d of back7) px(d, d.blitz ? 'prn' : 'cs');
    for (const r of recs) px(r, 'rr');
    for (const b of ols) { px(b, 'pbn'); if (b.pbLost !== runPid) px(b, 'pbw'); }
    if (Q && (sack || pp || scr)) {
      Q.db++; Q.on++;
      if (sack) { Q.sy += Math.max(0, Math.round((los - end) / YL)); Q.pu++; if (tkl) px(tkl, 'tfl'); }
      if (scr) Q.sc++;
      if (pp && (pp.hit || pp.heat >= PRESS_HEAT)) Q.pu++;
      if (down === 3) { Q.t3a++; if (first && !sack) Q.t3c++; }
      if (good && !sack) Q.ok++;
    }
    if (pp && pp.hit) {
      const h = pp.hit; px(h, 'qh'); if (Q) Q.th++;
      if (h.pressPid !== runPid) { h.pressPid = runPid; px(h, 'prw'); }
      const b = h.beat; if (b && b.team === 'off') { px(b, 'qa'); if (b.pbLost !== runPid) { b.pbLost = runPid; px(b, 'pr'); } }
    }
  } else {
    const strong = yds >= 3 || td;
    for (const b of ols) { px(b, 'rbn'); if (strong) px(b, 'rbw'); }
    for (const r of recs) if (r.src && r.src.group === 'TE') { px(r, 'rbn'); if (strong) px(r, 'rbw'); }
  }
  if (pp) {   // the pass: air yards, yards after catch, expected completions, who was targeted / covering
    const C = playCatcher, air = pp.cx != null ? (pp.cx - los) / YL : pp.ay, a = Math.round(air * 10) / 10;
    if (Q) { Q.ay += a; Q.xc += xcOf(air); }
    px(tgt, 'ay', a); px(tgt, 'on'); if (pp.sep != null) { px(tgt, 'sep', pp.sep); px(tgt, 'spn'); }
    if (C) {
      pxMax(C, 'lc', yds); if (Q) { if (yds > Q.lp) Q.lp = yds; } if (pp.cx != null) px(C, 'yac', Math.max(0, Math.round((end - pp.cx) / YL)));
      if (pp.cc) px(C, 'cc'); if (good) px(C, 'ok');
    }
    const D = pp.cov; if (D) { px(D, 'ctg'); if (C) { px(D, 'crc'); px(D, 'cyd', yds); if (td) px(D, 'ctd'); } }
  }
  if (rusher) {   // the run: long runs, yards after contact, success, run stops / tackles for loss
    const R = pxs(rusher);
    if (R) {
      R.on++; if (good) R.ok++; if (yds > R.lr) R.lr = yds; if (yds >= 20) R.r20++;
      R.yc += rusher.contPid === runPid ? Math.max(0, Math.round((end - rusher.contX) / YL)) : Math.max(0, Math.min(1, yds));
    }
    if (tkl) { if (yds < 0) px(tkl, 'tfl'); if (!good && yds < 4) px(tkl, 'rs'); if (isRunPlay && (tkl.role === 'S' || tkl.role === 'CB')) px(tkl, 'rsp'); }
  }
  if (los >= FIELD - 20 * YL && !rzDrive) { rzDrive = true; px(qb, 'rzt'); }   // red zone: trips and touchdowns on them
  if (td && rzDrive) px(qb, 'rzd');
  if (td || turn) rzDrive = false;
  if (game.quarter >= 4 && pstGame) { const t = pstGame.tr || (pstGame.tr = {});   // (pstGame: null in the league-tape sandbox, which now plays 4th-quarter snaps)
    if (game.blue < game.red) t.you = true; else if (game.red < game.blue) t.opp = true; }
  if (playPick) {   // an interception: return yards, and a pick six
    const d = playPick.d, ryd = Math.max(0, Math.round((playPick.x - d.x) / YL)); px(d, 'icy', ryd); pxMax(d, 'il', ryd);
    if (/PICK SIX/.test(text)) px(d, 'dt'); playPick = null;
  } else if (/SCOOP AND SCORE/.test(text) && runner) px(runner, 'dt');
  lastTkl = lastFum = null;
}
// kicks, punts and their returns (endPlay, before the scrimmage stats): field-goal distance ranges, punter lines, returner lines
function pstSpecial(text, next, kind) {
  if (tut || (rec && rec.replaying)) return;
  try {
    const off = MATCH.you;
    if (kind === 'fg' || kind === 'fgmiss') {
      rzDrive = false;
      const K = kickerFor(offTeam()), g = K && K.name ? pstRec(K) : null;   // (the kicking team)
      if (patMode !== null) { if (g && patMode === 'kick') { g.xa++; if (kind === 'fg') g.xp++; } return; }   // (the try's kick)
      if (g) { g.fa++; if (kind === 'fg') g.fg++; }
      const d = Math.round(kickDistance());
      if (g && Number.isFinite(d)) { const b = d < 30 ? 1 : d < 40 ? 2 : d < 50 ? 3 : 4; g['a' + b]++; if (kind === 'fg') { g['m' + b]++; if (d > g.fgl) g.fgl = d; } }
      return;
    }
    const R = puntPlay && puntPlay.ret, ko = puntPlay && puntPlay.ko;
    if (kind === 'td' && R && /RETURN/i.test(text)) {   // returned for a touchdown
      const y = Math.round(puntPlay.catchX / YL);
      px(R, ko ? 'kn' : 'un'); px(R, ko ? 'ky' : 'uy', y); px(R, ko ? 'kt' : 'ut'); pxMax(R, ko ? 'kl' : 'ul', y); return;
    }
    if (kind !== 'punt') return;
    rzDrive = false;
    const m = /Punt (-?\d+) yards/.exec(text), r = /returned (\d+) yards/.exec(text), kr = /Kickoff returned (\d+) yards/.exec(text);
    if (kr && R) { px(R, 'kn'); px(R, 'ky', +kr[1]); pxMax(R, 'kl', +kr[1]); return; }
    if (!m) return;
    const gross = +m[1], ry = r ? +r[1] : 0, tb = /TOUCHBACK/.test(text), P = kickerFor(off), g = P && P.name ? pstRec(P) : null;
    if (g) {
      g.pn++; g.pg += gross; g.pnet += gross - ry - (tb ? 20 : 0); if (gross > g.pl) g.pl = gross; g.pry += ry; g.hang += puntAirT(gross);
      if (tb) g.ptb++; else if (/fair catch/i.test(text)) g.pfc++; else if (Number.isFinite(next) && next >= FIELD - 20 * YL) g.i20++;
    }
    if (R) { if (/fair catch/i.test(text)) px(R, 'fc'); else if (r) { px(R, 'un'); px(R, 'uy', ry); pxMax(R, 'ul', ry); } }
  } catch (e) {}
}
// game over (pstFinish): starts for both teams, comebacks, the kicker's kickoffs and unmatched kicks, snaps for drives that were simulated
function xFinish(you, st, res) {
  const opp = pstGame.opp, tr = pstGame.tr || {}, win = game.blue > game.red, lose = game.red > game.blue, rnd = Math.random;
  for (const team of [you, opp]) {
    if (!team || !ROSTER[team]) continue;
    const mine = team === you, stT = mine ? st : startersOf(team), snaps = 56 + Math.round(rnd() * 12);
    for (const s of ROSTER[team]) {
      if (!stT.has(s) || (mine && isOut(s))) continue;
      const g = mine || (PST[s.name] && PST[s.name].games.length && PST[s.name].games[PST[s.name].games.length - 1].id === pstGame.id) ? pstRec(s) : null;
      if (!g) continue;
      g.gs = 1; if (s.group !== 'K') g.sn = Math.max(g.sn, snaps);
      if (s.group === 'QB' && ((mine && tr.you && win) || (!mine && tr.opp && lose))) { g.qc++; if (Math.abs(game.blue - game.red) <= 8) g.gw++; }
    }
  }
  const K = (ROSTER[you] || []).find(s => s.group === 'K' && st.has(s)), g = K && pstRec(K);
  if (g) {
    const sSt = (K.stars || 2.5) - 2.5, mine = Math.floor(game.blue / 3);
    let a = g.fa - (g.a1 + g.a2 + g.a3 + g.a4), m = g.fg - (g.m1 + g.m2 + g.m3 + g.m4);   // kicks nobody timed (simulated): spread over the ranges
    while (a-- > 0) { const b = 1 + (rnd() < 0.15 ? 0 : rnd() < 0.5 ? 1 : rnd() < 0.85 ? 2 : 3), hit = m > 0; g['a' + b]++; if (hit) { g['m' + b]++; m--; const d = [24, 34, 44, 52][b - 1] + Math.round(rnd() * 6); if (d > g.fgl) g.fgl = d; } }
    const ko = 2 + g.xa + g.fg + (rnd() < 0.5 ? 0 : 1); g.ko += ko; g.kot += Math.round(ko * Math.min(0.9, 0.38 + 0.09 * (K.stars || 2.5) + 0.05 * sSt)); g.kod += Math.round(ko * (59 + 2 * sSt + rnd() * 4)); if (rnd() < 0.04) g.kor++;
    if (g.pn === 0 && game.defSimmed) xPunts(g, K);
  }
}
function xPunts(g, K) {   // simulated punts for a kicker whose punts weren't played
  const n = Math.max(0, Math.round(3.5 + (Math.random() - 0.5) * 3)), sSt = (K.stars || 2.5) - 2.5;
  for (let i = 0; i < n; i++) {
    const gr = Math.round(43 + 2.2 * sSt + (Math.random() + Math.random() - 1) * 9), tb = Math.random() < 0.08, fc = !tb && Math.random() < 0.3, ry = tb || fc ? 0 : Math.round(Math.random() * 14);
    g.pn++; g.pg += gr; g.pnet += gr - ry - (tb ? 20 : 0); g.pry += ry; if (gr > g.pl) g.pl = gr; g.hang += 3.6 + gr / 60 + Math.random() * 0.3;
    if (tb) g.ptb++; else if (fc) g.pfc++; else if (Math.random() < 0.38) g.i20++;
  }
}
// a simulated kicker line for one league game (pstSimGame)
function xSimKick(add, K, fg, fa, td) {
  const rnd = Math.random, sSt = (K.stars || 2.5) - 2.5, o = { fgl: 0, a1: 0, m1: 0, a2: 0, m2: 0, a3: 0, m3: 0, a4: 0, m4: 0 };
  let made = fg;
  for (let i = 0; i < fa; i++) {
    const b = 1 + (rnd() < 0.15 ? 0 : rnd() < 0.5 ? 1 : rnd() < 0.85 ? 2 : 3), hit = made > 0; o['a' + b]++;
    if (hit) { made--; o['m' + b]++; o.fgl = Math.max(o.fgl, [24, 34, 44, 52][b - 1] + Math.round(rnd() * 6)); }
  }
  const ko = 2 + td + fg; o.ko = ko; o.kot = Math.round(ko * Math.min(0.9, 0.38 + 0.09 * (K.stars || 2.5))); o.kod = Math.round(ko * (59 + 2 * sSt + rnd() * 4)); o.kor = rnd() < 0.03 ? 1 : 0;
  const n = Math.max(0, Math.round(3.8 + (rnd() - 0.5) * 3.5));
  for (let i = 0; i < n; i++) {
    const gr = Math.round(43 + 2.2 * sSt + (rnd() + rnd() - 1) * 9), tb = rnd() < 0.08, fc = !tb && rnd() < 0.3, ry = tb || fc ? 0 : Math.round(rnd() * 14);
    o.pn = (o.pn || 0) + 1; o.pg = (o.pg || 0) + gr; o.pnet = (o.pnet || 0) + gr - ry - (tb ? 20 : 0); o.pry = (o.pry || 0) + ry; o.pl = Math.max(o.pl || 0, gr); o.hang = (o.hang || 0) + 3.6 + gr / 60 + rnd() * 0.3;
    if (tb) o.ptb = (o.ptb || 0) + 1; else if (fc) o.pfc = (o.pfc || 0) + 1; else if (rnd() < 0.38) o.i20 = (o.i20 || 0) + 1;
  }
  add(K, o);
}
// derived numbers (only computed when the stats page draws them)
const xpct = (a, b) => b > 0 ? (100 * a / b).toFixed(1) + '%' : '-';
const xrate = (a, b, d = 1) => b > 0 ? (a / b).toFixed(d) : '-';
const xclamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const xrating = (att, cmp, yds, td, int) => { if (!att) return '-'; const c = v => xclamp(v, 0, 2.375); return ((c((cmp / att - 0.3) * 5) + c((yds / att - 3) * 0.25) + c(td / att * 20) + c(2.375 - int / att * 25)) / 6 * 100).toFixed(1); };
const xanya = g => (g.pa + g.sq) ? (g.py + 20 * g.pt - 45 * g.pi - g.sy) / (g.pa + g.sq) : 0;
const RYOE_BASE = 4.2;   // league-average yards per carry that rush yards over expected is measured against
const xgp = g => g.gp != null ? g.gp : 1;
function xGrade(g, grp) {   // PFF-style 0-100 grade from the win rates, tackling and splash plays
  const n = Math.max(1, xgp(g)), tk = g.tk + g.ta, mtr = tk + g.mtk ? g.mtk / (tk + g.mtk) : 0.1;
  if (grp === 'OL') return xclamp(30 + 38 * (g.pbn ? (g.pbn - g.pr) / g.pbn : 0.8) + 32 * (g.rbn ? g.rbw / g.rbn : 0.55) - 8 * g.sa / n + 0.3 * g.pk / n, 25, 95);
  if (grp === 'DL') return xclamp(52 + 100 * ((g.prn ? g.prw / g.prn : 0.1) - 0.1) + 2 * (g.sk + g.ff) / n + 0.5 * tk / n + 1.5 * g.tfl / n - 12 * (mtr - 0.1), 30, 95);
  if (grp === 'TE') return xclamp(35 + 35 * (g.pbn ? (g.pbn - g.pr) / g.pbn : 0.8) + 30 * (g.rbn ? g.rbw / g.rbn : 0.55), 25, 95);
  const ra = g.ctg ? 100 * (g.crc / g.ctg) * 0.4 + g.cyd / g.ctg * 5 + g.ctd / g.ctg * 80 : 70;   // (a coverage man's grade leans on what throws at him did)
  return xclamp(66 + (90 - xclamp(ra, 0, 158)) * 0.15 - 40 * (mtr - 0.1) + 3 * (g.ic + g.pd) / n + 0.3 * tk / n + 1.5 * g.tfl / n, 30, 95);
}
function xAV(g, grp) {   // approximate value: a weighted blend of the production a position is judged on
  const v = {
    QB: g.py * 0.01 + g.pt * 0.7 - g.pi * 0.8 + g.cy * 0.03 + g.ct * 0.5 - g.sq * 0.1, RB: g.cy * 0.02 + g.ct * 0.8 + g.ry * 0.02 + g.rt * 0.8 + g.rc * 0.05 - g.fl * 0.6,
    WR: g.ry * 0.025 + g.rt * 0.8 + g.rc * 0.05, TE: g.ry * 0.025 + g.rt * 0.8 + g.rc * 0.05 + g.pk * 0.05,
    OL: g.gs * 0.4 + g.pk * 0.05 - g.sa * 0.3 - g.pr * 0.03 + (g.rbn ? g.rbw / g.rbn : 0.55) * g.gs * 0.3,
    DL: g.sk * 1.4 + g.tk * 0.12 + g.ta * 0.06 + g.tfl * 0.4 + g.ff * 0.8 + g.hu * 0.15 + g.qh * 0.2 + g.gs * 0.1, LB: g.tk * 0.12 + g.ta * 0.06 + g.tfl * 0.4 + g.sk * 1.2 + g.ic * 1.5 + g.pd * 0.3 + g.ff * 0.8 + g.gs * 0.1,
    CB: g.ic * 1.6 + g.pd * 0.35 + g.tk * 0.1 + g.ta * 0.05 + g.ff * 0.8 + g.dt * 2 + g.gs * 0.1, S: g.ic * 1.6 + g.pd * 0.35 + g.tk * 0.12 + g.ta * 0.06 + g.ff * 0.8 + g.dt * 2 + g.gs * 0.1,
    K: (3 * g.fg + g.xp) * 0.04,
  }[grp];
  const k = { QB: 0.2, RB: 0.45, WR: 0.45, TE: 0.45, OL: 0.5, DL: 0.45, LB: 0.45, CB: 0.4, S: 0.4, K: 0.5 }[grp] || 0.3;
  return Math.max(0, (v || 0) * k + (g.kr || 0)).toFixed(1);
}

// League-wide simulated stat lines: every computer-vs-computer game (simGameScore) writes a box score for both teams' starters,
// built from the score and their stars. Kept apart from PST (LPST, its own key; only non-zero counters stored) so it can't crowd out
// your players' real lines. Seasons before last are folded into one line a season (gp = games). pstGames(name) = both, in order.
const LPST_KEY = 'pocketPasser.pstatsL';
const LSIM = { plays: 62, yBase: 170, yPerPt: 7.5, yNoise: 45, pass: 0.6, pa: 33, cmp: 0.6, cmpStar: 0.03, int: 0.85, sack: 2.2, tackles: 50 };
let LPST = {};
try { LPST = lsJson(localStorage.getItem(LPST_KEY)) || {}; } catch (e) {}
const pois = l => { let n = 0, t = Math.exp(-Math.max(0, l)), p = Math.random(); while (p > t && n < 20) { n++; p *= Math.random(); } return n; };
const nz = o => { const r = {}; for (const k in o) if (o[k]) r[k] = o[k] % 1 ? Math.round(o[k] * 100) / 100 : o[k]; return r; };
function pstGames(name) {
  const a = (PST[name] || { games: [] }).games, b = GAMEMODE.side ? [] : (LPST[name] || { games: [] }).games;
  if (!b.length) return a;
  const key = g => (g.yr || 0) * 100 + (g.wk === 'PO' ? 60 : g.gp ? 0 : g.wk || 0);
  return [...a, ...b].map((g, i) => [g, i]).sort((x, y) => key(x[0]) - key(y[0]) || x[1] - y[1]).map(x => x[0]);
}
function lpstSave(fold) {   // (fold = only fold the old seasons; the full autosave right after writes the stats)
  const yr = LEAGUE ? LEAGUE.year : 0;
  for (const e of Object.values(LPST)) {   // (fold old seasons)
    const old = e.games.filter(g => !g.gp && g.yr < yr);   // (the richer lines would crowd out storage: only this season keeps game-by-game lines)
    if (!old.length) continue;
    const by = {};   // (one line per season, team and regular season / playoffs: the record book's franchise careers and playoff marks need them apart)
    for (const g of old) { const po = g.wk === 'PO', key = `${g.yr}|${g.tm || ''}|${po ? 'P' : ''}`, s = by[key] || (by[key] = Object.assign({ yr: g.yr, gp: 0 }, g.tm ? { tm: g.tm } : {}, po ? { wk: 'PO' } : {})); s.gp += g.gp || 1; for (const k in g) if (typeof g[k] === 'number' && k !== 'yr' && k !== 'rd' && k !== 'gp') s[k] = PST_MAX.has(k) ? Math.max(s[k] || 0, g[k]) : (s[k] || 0) + g[k]; }
    e.games = [...Object.values(by), ...e.games.filter(g => g.gp || g.yr >= yr)];
  }
  return pstStash || fold ? true : bigSave(pstKey(LPST_KEY), LPST);
}
function pstSimGame(g, wk) {
  if (!season || GAMEMODE.side || tut || !LEAGUE || g.hs == null) return;
  const yr = LEAGUE.year, sides = [[g.h, g.a, g.hs, g.as], [g.a, g.h, g.as, g.hs]], nrm = k => (Math.random() + Math.random() + Math.random() - 1.5) * k;
  const lines = new Map(), add = (p, o) => { const l = lines.get(p) || lines.set(p, PST_BLANK()).get(p); for (const k in o) l[k] = PST_MAX.has(k) ? Math.max(l[k], o[k]) : l[k] + o[k]; };
  const spread = (list, wts, n, f) => { const t = wts.reduce((a, b) => a + b, 0); if (!t) return; for (let i = 0; i < n; i++) { let r = Math.random() * t; const j = wts.findIndex(w => (r -= w) < 0); f(list[j < 0 ? 0 : j]); } };
  const st = k => [...startersOf(k)].filter(p => p && p.name), sk = p => 0.6 + 0.15 * (p.stars || 2);
  const off = {};
  for (const [k, o, pts] of sides) {
    const S = st(k), by = gr => S.filter(p => p.group === gr), Q = by('QB')[0], R = by('RB')[0], W = by('WR'), T = by('TE'), K = by('K')[0], OL = by('OL');
    const td = Math.floor(pts / 7), fg =Math.max(0, Math.round((pts - 7 * td) / 3));
    const yds = Math.max(80, Math.round(LSIM.yBase + pts * LSIM.yPerPt + nrm(LSIM.yNoise))), share = Math.max(0.35, Math.min(0.8, LSIM.pass + nrm(0.12)));
    const pY = Math.round(yds * share), rY = yds - pY, pTD = Math.round(td * (0.55 + nrm(0.25))), rTD = Math.max(0, td - Math.max(0, pTD)), passTD = td - rTD;
    const pa = Math.max(15, Math.round(LSIM.pa + nrm(8))), pc = Math.round(pa * Math.max(0.4, Math.min(0.8, LSIM.cmp + LSIM.cmpStar * ((Q ? Q.stars : 2) - 3) + nrm(0.08))));
    const pi = pois(LSIM.int - 0.1 * ((Q ? Q.stars : 2) - 3)), sq = pois(LSIM.sack), ra = Math.max(12, Math.round(LSIM.plays - pa - sq + nrm(6)));
    off[k] = { pa, pc, pi, sq, ra, pY, passTD };
    g[k === g.h ? 'hy' : 'ay'] = yds;   // (team yards, for the record book's team marks)
    const plays = pa + sq + ra, dbk = pa + sq, airAvg = 7.4 + nrm(1.2) + 0.2 * ((Q ? Q.stars : 3) - 3);
    for (const p of S) if (p.group !== 'K' && OFF_GROUPS.includes(p.group)) add(p, { gs: 1, sn: plays });
    if (Q) {
      const qca = Math.min(ra, pois(3)), qy = Math.max(-5, Math.round(nrm(14) + 8)), sc = Math.min(qca, pois(1.8));
      add(Q, { pa, pc, py: pY, pt: passTD, pi, sq, ca: qca, cy: qy, sc, ct: pois(0.12), fm: pois(0.5), fl: pois(0.2), db: dbk + sc, on: dbk + sc, ok: Math.round(dbk * (0.42 + nrm(0.06))),
               ay: Math.round(pa * airAvg), xc: Math.round(pa * 0.6 * 100) / 100, lp: Math.max(12, Math.round(pY / Math.max(1, pc) * 2.4 + Math.random() * 22)), sy: Math.round(sq * (6.4 + nrm(1.5))),
               pu: Math.round(dbk * Math.max(0.05, 0.22 + nrm(0.05))), th: pois(3.6), lr: Math.max(0, Math.round(qy * 0.6)) });
    }
    if (R) { const ca = Math.round(ra * 0.72), cy = Math.round(rY * 0.8);
             add(R, { ca, cy, ct: rTD, on: ca, ok: Math.round(ca * Math.max(0.3, Math.min(0.6, 0.44 + nrm(0.06)))), lr: Math.max(3, Math.round(cy / Math.max(1, ca) * 3 + Math.random() * 14)), r20: pois(ca * 0.035),
                      yc: Math.round(cy * (0.5 + nrm(0.06))), mtf: pois(ca * 0.07), fm: pois(0.25), fl: pois(0.1) }); }
    // receiving: catches / yards / TDs shared by targets (WR1 > WR2 > WR3 > TE > RB), by stars
    const rc = [...W.map((p, i) => [p, [1, 0.75, 0.55][i] || 0.4]), ...T.map(p => [p, 0.55]), ...(R ? [[R, 0.32]] : [])].map(([p, w]) => [p, w * sk(p)]);
    if (rc.length) {
      const ps = rc.map(x => x[0]), ws = rc.map(x => x[1]), per = Math.max(1, Math.round(pY / Math.max(1, pc)));
      spread(ps, ws, Math.max(0, pa - pc), p => add(p, { tg: 1, on: 1, ay: Math.max(0, Math.round(airAvg + nrm(5))), sep: Math.round((2.2 + nrm(1)) * 10) / 10, spn: 1 }));
      spread(ps, ws, pc, p => { const ry = Math.max(0, per + Math.round(nrm(per * 0.8))), yac = Math.round(ry * Math.max(0.1, 0.45 + nrm(0.15))); add(p, { tg: 1, on: 1, ay: Math.max(0, Math.round(airAvg + nrm(5))), sep: Math.round((2.2 + nrm(1)) * 10) / 10, spn: 1, rc: 1, ry, yac, lc: ry, ok: ry >= 6 ? 1 : 0, cc: Math.random() < 0.12 ? 1 : 0 }); });
      spread(ps, ws, passTD, p => add(p, { rt: 1 }));
      spread(ps, ws, pois((pa - pc) * 0.1), p => add(p, { dr: 1 }));
      for (const p of ps) { const te = p.group === 'TE', n = p === R ? Math.round(dbk * 0.5) : dbk + Math.round(nrm(3)); add(p, { rr: n, fm: pois(0.05), ss: te ? Math.round(plays * 0.38) : p.group === 'WR' ? plays : 0, si: te ? Math.round(plays * 0.62) : 0 });
        if (te) add(p, { pbn: Math.round(dbk * 0.3), pbw: Math.round(dbk * 0.24), rbn: Math.round(ra * 0.8), rbw: Math.round(ra * 0.47), pk: pois(0.5) }); }
    }
    for (const b of OL) { const pr = pois(1.2); add(b, { pk: pois(1.1), pr, ha: pr, pbn: dbk, pbw: Math.max(0, dbk - pr), rbn: ra, rbw: Math.round(ra * xclamp(0.58 + 0.04 * ((b.stars || 3) - 3) + nrm(0.04), 0.35, 0.8)) }); }
    if (OL.length) spread(OL, OL.map(() => 1), sq, b => add(b, { sa: 1, qa: 1 }));
    if (K) { const fa = fg + pois(0.35); add(K, { fg, fa, xp: td, xa: td, gs: 1 }); xSimKick(add, K, fg, fa, td); }
    const KR = W[W.length - 1] || R;   // kick / punt returns for the receiver or back who returns them
    if (KR) { const un = pois(2.4), kn = 2 + pois(1.1), uy = Math.round(un * (8.5 + nrm(2))), ky = Math.round(kn * (22 + nrm(3)));
              add(KR, { un, uy, ul: un ? Math.max(4, Math.round(uy / un * 2 + Math.random() * 8)) : 0, kn, ky, kl: Math.max(15, Math.round(ky / kn * 1.7 + Math.random() * 10)), fc: pois(0.8), kt: Math.random() < 0.012 ? 1 : 0, ut: Math.random() < 0.01 ? 1 : 0, rf: Math.random() < 0.02 ? 1 : 0 }); }
  }
  for (const [k, o] of sides) {   // defense: tackles, sacks and picks against the other side's offense
    const D = st(k).filter(p => !OFF_GROUPS.includes(p.group)), O = off[o];
    if (!D.length || !O) continue;
    const w = (tab) => D.map(p => (tab[p.group] || 0) * sk(p));
    const nT = Math.max(20, Math.round(LSIM.tackles * (O.ra + O.pc) / 55 + nrm(6))), dbk = O.pa + O.sq, tw = w({ LB: 3, S: 2, CB: 1.5, DL: 1.5 }), rw = w({ DL: 3, LB: 1.5, CB: 0.2, S: 0.2 }), cw = w({ CB: 3, S: 1.6, LB: 1.4 });
    for (const p of D) add(p, { gs: 1, sn: O.pa + O.sq + O.ra + pois(2), prn: p.group === 'DL' ? dbk : p.group === 'LB' ? Math.round(dbk * 0.18) : 0, cs: p.group === 'DL' ? 0 : Math.round(dbk * (p.group === 'LB' ? 0.8 : 1)) });
    spread(D, tw, nT, p => add(p, { tk: 1 }));
    spread(D, tw, Math.round(nT * 0.55), p => add(p, { ta: 1 }));
    spread(D, tw, pois(nT * 0.1), p => add(p, { mtk: 1 }));
    spread(D, w({ DL: 3, LB: 2.5, S: 0.8, CB: 0.4 }), pois(O.ra * 0.07), p => add(p, { tfl: 1 }));
    spread(D, w({ DL: 3, LB: 3, S: 1.5, CB: 0.5 }), pois(O.ra * 0.38), p => add(p, { rs: 1 }));
    spread(D, w({ S: 2, CB: 1 }), pois(O.ra * 0.12), p => add(p, { rsp: 1 }));
    spread(D, rw, O.sq, p => add(p, { sk: 1, tk: 1, tfl: 1, prw: 1, bs: p.group === 'DL' ? 0 : 1 }));
    spread(D, rw, pois(3.4), p => add(p, { qh: 1, prw: 1 }));
    spread(D, rw, pois(dbk * 0.2), p => add(p, { hu: 1, prw: 1 }));
    spread(D, w({ CB: 3, S: 3, LB: 1 }), O.pi, p => add(p, { ic: 1, pd: 1, icy: Math.round(Math.random() * 28) }));
    spread(D, w({ CB: 3, S: 2, LB: 1, DL: 0.4 }), pois(Math.max(2, (O.pa - O.pc) * 0.3)), p => add(p, { pd: 1 }));
    spread(D, w({ DL: 1 }), pois(0.9), p => add(p, { bat: 1, pd: 1 }));
    spread(D, cw, O.pa, p => add(p, { ctg: 1 }));
    spread(D, cw, O.pc, p => add(p, { crc: 1, cyd: Math.max(0, Math.round(O.pY / Math.max(1, O.pc) + nrm(5))) }));
    spread(D, cw, O.passTD, p => add(p, { ctd: 1 }));
    spread(D, tw, pois(0.75), p => add(p, { ff: 1 }));
    spread(D, tw, pois(0.6), p => add(p, { fr: 1 }));
    spread(D, tw, pois(0.05), p => add(p, { dt: 1 }));
    spread(D, w({ DL: 0.3 }), pois(0.04), p => add(p, { bk: 1 }));
  }
  blowoutSimLines(g, lines, add);   // (a blowout: the backups get some of it)
  const res = (a, b) => `${a > b ? 'W' : a < b ? 'L' : 'T'} ${a}-${b}`;
  for (const [p, l] of lines) {
    const mine = (ROSTER[g.h] || []).includes(p), opp = mine ? g.a : g.h, r = mine ? res(g.hs, g.as) : res(g.as, g.hs);
    const e = LPST[p.name] || (LPST[p.name] = { pos: p.tag, group: p.group, games: [] });
    e.pos = p.tag; e.group = p.group;
    const tm = mine ? g.h : g.a, rd = wk === 'PO' && po ? po.round : undefined;   // (tm = his team that day; rd = the playoff round)
    e.games.push({ yr, wk, opp, res: r, tm, ...(rd != null ? { rd } : {}), ...(RB_PRE ? { pre: 1 } : {}), ...nz(l) });
    if (AWD_POOL) AWD_POOL.push({ p, g: l, k: tm, win: mine ? g.hs > g.as : g.as > g.hs });   // (weekly awards candidates)
    recSim(p, l, tm, yr, wk);   // (single-game records)
  }
  if (wk !== 'PO') try { lgHLAdd(g, wk, lines); } catch (e) {}   // (the game's best stat line, for the halftime show's AROUND THE LEAGUE)
}

function newGame() {
  if (typeof ftNewGame === 'function') ftNewGame();   // (field tutorial: no defense card or drive count left over, A1 / A2)
  game.achP = game.achDef = game.achH = game.achLT = game.achFg = game.achMv = null;   // (achievements: pending stickers never survive a RESET GAME / a new game)
  if (typeof fpsQuiet === 'function') fpsQuiet(FPS_CAP.startMs, 'game start');   // (the first seconds of a game never count toward the 30 lock)
  pstDropAbandoned();   // (RESET GAME / a week started over: the unfinished game's lines go, unless it was left to be resumed)
  pstGame = null; playPass = null;   // (a new game's stat lines)
  if (game) { game.penQ = null; game.penPick = null; game.penDeclined = false; } revWait = null; REV = null;   // (no flag card / review left over from a game quit mid-way)
  annClear(true);  // (the announcers: new bags, the baked faces freed)
  crowdNewGame();   // (the crowd logic's state starts over, its context is rebuilt)
  fillMorale();   // (every roster entry has morale / rehab fields)
  depthSync(MATCH.you);   // (your locked depth-chart men lead their groups again, so startersOf / the sims agree with the chart)
  if (rec && rec.replaying) endReplay();   // (RESET GAME mid-replay: the tape's teams go back first)
  kitHold = false;
  twoP = GAMEMODE.two && !tut ? { def: !SETTINGS.simDefense && !simDefLocked() } : (simMode === 'offense' || (!simDefOn() && simMode !== 'defense')) && !tut ? { ai: true, simO: simMode === 'offense' || pcrSimOff() } : null;   // (def: the other player defends live, IJKL / U / O, unless the settings' SIM DEFENSE is on; ai: you play their drives on defense)
  sideSet('you');   // (quit on their drive: a new game starts from your side)
  moveWear = { juke: 1, spin: 1, truck: 1, stiff: 1 }; lastMove = null; moveStreak = 0;
  SA_GAME = {};   // (stiff-arm wins this game, per runner: smart tacklers adapt, see saAdapt)
  halfHold = false;
  highlights = []; lastRec = null;   // (a new game's tapes)
  if (hl && hl.bg) hlClose(); HTS.clips = []; HTS.cards = []; HTS.game = []; HT = null; pgPending = true;   // (and no halftime reel left from the old game; the pregame show comes up once the game screen does)
  kick = null; kickoff = null; aim = null;   // (a restart: no reticle or meters left over from the old game's kick)
  patNext = false; patMode = null; tryFlip = null; pendingSim = null; kickoffNext = false; kickoffPlay = false; fourthPending = false;   // (left right after a score: the old game's try / kickoff must not carry into this one)
  Object.assign(game, { dynLive: null, dynIG: null, halfSeen: false, pts: { you: 0, opp: 0 }, tos: { you: diffTO(), opp: 3 }, quarter: 1, secs: QUARTER_SECS, over: false, pendingQuarter: false, runoff: 0, runoffTotal: 0,
                        lastRunoff: 0, qs: { you: [0, 0, 0, 0], opp: [0, 0, 0, 0] }, log: [], ot: null,
                        defSimmed: false, ty: { you: { rush: 0, pass: 0 }, opp: { rush: 0, pass: 0 } }, tf: { you: {}, opp: {} }, scriptN: 0, hot: {} });   // ty = team rushing / passing yards this game (live plays); scriptN = your snaps so far (Script Writer); hot = catches / good runs (Feed the Hot Hand)
  if (!GAMEMODE.side && xpcOn() && stT('Two-Minute Professor') >= 3) game.tos.you++;   // (Two-Minute Professor III: one free clock stop a half)
  nextLos = 25 * YL; nextDown = 1; nextLtg = 35 * YL;
  game.recvFirst = tossWinner || (Math.random() < 0.5 ? 'you' : 'opp');   // the coin toss (already settled on the matchup screen)
  if (LEAGUE.ft && LEAGUE.ft.g === 1 && !tut && !ONL.on && !GAMEMODE.side) game.recvFirst = 'you';   // (field tutorial: the opening kick comes to you)
  tossWinner = null;
  tossUntil = 0;                                            // (both teams are on the field from the first frame)
  game.kickPending = game.recvFirst;                        // the game starts with a kickoff
  injuriesNewGame();
  xfNewGame();
  wxNewGame();
  slNewGame();   // (a new seeded sideline cast at the next reset)
}

const clampRouteY = y => Math.max(Y_MIN + 2.5 * YD, Math.min(Y_MAX - 2.5 * YD, y));   // routes keep some room from the sideline
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
let puntRetPlay = false;   // the live return of THEIR punt (a kickoff-style return: startKickoff(punt)); a touchback is to the 20 then, not the 30
const kickTB = () => (puntRetPlay ? 20 : KICKOFF.touchback);
let puntPlay = null, puntRet = false;  // the punt in the air / on the ground (see "punting"); a live return is on (the pick return runs it)
let fgExit = [];   // the offense's skill players jogging off as the field-goal unit comes on (their stand-ins; only during that swap)
// everyone on the field. Called many times a frame: the same array is handed back while the line-ups are unchanged (checked man by man), and a NEW one is made
// when they change, so an array a caller kept (a tape's cast, a loop in progress) never changes under it. Callers must not sort / push / splice it: copy first.
let AP_LIST = [];
function apSame(a, L, i) { for (let k = 0; k < L.length; k++) if (a[i++] !== L[k]) return -1; return i; }
function allPlayers() {
  const a = AP_LIST; let i = 0;
  if (a.length && (qb.out || a[i++] === qb) && (rb.out || a[i++] === rb) && (i = apSame(a, ols, i)) >= 0 && (i = apSame(a, recs, i)) >= 0 && (i = apSame(a, dl, i)) >= 0 && (i = apSame(a, back7, i)) >= 0 && (i = apSame(a, fgExit, i)) >= 0 && i === a.length) return a;
  return AP_LIST = [...(qb.out ? [] : [qb]), ...rbL(), ...ols, ...recs, ...dl, ...back7, ...fgExit];
}
// p.out = the one flag for 'not part of this play' (a practice cast, a tutorial step, a combine event). castTrim() takes every flagged man out of the line-up
// lists, so allPlayers(), defenders(), catchers() and every loop over ols / recs / dl / back7 skip him; CAST_ALL keeps the full lists meanwhile.
// castFull() = the full lists again, flags kept (an audible lines everybody up, then castTrim). reset() makes new men: nobody is out.
// While a cast is on, a line spot is olAt(i) (0-4, 2 = the center; undefined = he's out), never ols[i].
let CAST_ALL = null;
const NO_MEN = [];
const rbL = () => rb.out ? NO_MEN : [rb];   // (the back, for a list of men)
const olAt = i => { const o = (CAST_ALL ? CAST_ALL.ols : ols)[i]; return o && !o.out ? o : undefined; };
function castFull() { if (CAST_ALL) ({ ols, recs, dl, back7 } = CAST_ALL); CAST_ALL = null; }
function castTrim() {
  castFull();
  const all = [qb, rb, ...ols, ...recs, ...dl, ...back7]; if (!all.some(p => p.out)) return;
  CAST_ALL = { ols, recs, dl, back7 };
  for (const p of all) if (p.out) {
    p.vx = p.vy = p.svx = p.svy = 0; p.action = p.act = null; p.engaged = p.tackling = p.moving = p.hasBall = false; p.blitz = false; p.fmTo = null;
    if (p.team === 'off' && !ols.includes(p) && p !== qb) { p.route = null; p.path = []; if (p === rb) p.passBlock = true; else p.teBlock = true; }   // (no route, no play art, not a target)
  }
  const on = L => L.filter(p => !p.out);
  ols = on(ols); recs = on(recs); dl = on(dl); back7 = on(back7);
  for (const p of all) {   // (nobody blocks, covers or chases a man who isn't there)
    if (p.assign && p.assign.out) p.assign = null;
    if (p.coverOn && p.coverOn.out) p.coverOn = null;
    if (p.man && p.man.out) { p.man = null; if (!p.zone) p.zone = { d: 8, y: p.y, r: 8 }; }
  }
}
function castSet(on) { castFull(); for (const p of [qb, rb, ...ols, ...recs, ...dl, ...back7]) p.out = !on.has(p); castTrim(); }   // (on = a Set of the men on the field)
// eligible targets this play (a back who stayed in to protect isn't one)
// (nor is a tight end who stayed in to block)
const catchers = () => {
  const rs = recs.filter(r => !r.teBlock);
  return rb.route && !rb.protect ? [...rs, rb] : rs;
};

let RESET_N = 0;   // counts line-up changes (reset() and the kicks' / subs' placements: startKickoff, startFieldGoal, startPunt, dcApply): online snapshots carry it (g.rz) so the guest cuts every player at a new line-up instead of sliding them there
function reset() { choreFlush('reset'); sndLaterClear(); fadeForNextPlay(); RESET_N++; lineOver = false; if (typeof FT !== 'undefined') FT.pk = null;
  runPid++;   // (a new play: everyone's yards run start over)
  annReset();   // (the announcers: a finished line goes, one still being written runs into the pre-snap)
  flagPen = null;   // (no flag carries into the next play)
  if (kitHold) { kitHold = false; applyKits(); }   // (the kick's bodies kept their kits behind the sim box: the real ones come back with the new play)
  if (Array.isArray(ols) && qb) for (const p of allPlayers()) { if (!p) continue; p.armsUp = false; p.refToss = 0; p.refTossK = 0; p.penK = 0; p.penL = 0; p.penJump = 0; p.penAf = 0; p.penV = ''; p.coast = null; p.crease = null; p.flat = null; p.pcrSteer = false; }   // (crease / flat: the paper reactions, one play only)   // (not on the very first reset at load: nobody exists yet)
  //   // (a kick rusher's raised arms never carry into the next play; nor an old scorer's end-zone coast: the camera panned to him, by then an unrelated man, at every later whistle until the next kickoff)
  if (tut && tut.koUnflip) { tut.koUnflip = false; if (twoP && twoP.koOnly) { sideSet('you'); twoP = null; } }   // (the tutorial's kickoff return is over: the sides go back now, not while the players are still on the field in their kits)
  if (tut && !(tutStep() || {}).kick) { kick = null; kickoff = null; kickoffPlay = false; puntPlay = null; puntRet = puntRetPlay = false; game.kickPending = null; }   // (nothing of a kicking lesson lingers into the next play)
  if (game.over && !results) { if (ONL.on) onlFinish(null, 'FINAL'); else openResults(); return; }   // the final whistle: show the result screen first
  if (game.over) { results = null; newGame(); STATS = newStats(); }
  else if (game.pendingQuarter) {
    const otRecv = nextPeriod();
    if (game.over) { if (ONL.on) onlFinish(null, 'FINAL'); else openResults(); return; }   // (a non-tied 4th just ended)
    // (the period ended with you on defense: back to your side first, so the kickoff is set up like any other)
    if ((game.quarter === 3 || otRecv) && twoP && twoP.ai && !tut) sideSet('you');
    if (game.quarter === 3) { newDrive(); game.kickPending = secondHalfRecv(); }   // second half: fresh timeouts, kickoff to whoever didn't get the opening one
    if (otRecv) { newDrive(); patMode = null; patNext = false; pendingSim = null; kickoffNext = false; game.kickPending = otRecv; }   // overtime: the toss winner receives
  }
  if (blowoutTick()) showTopCallout('STARTERS RESTING');   // (a big 4th-quarter lead: the starters with a backup sit, before the line-ups are placed)
  if (tut) tutSeed();   // (the tutorial: every step lines up the same way every time)
  los = Math.max(YL, Math.min(FIELD - 0.2 * YL, nextLos));   // (spotted exactly: inside the 1 is goal to go from inches)
  sideSet(!tut || (twoP && twoP.koOnly) ? SIDE.off : (tutStep() || {}).side === 'def' ? 'opp' : 'you');   // (the tutorial's defense lessons: the practice squad's ball)
  down = nextDown;
  lineToGain = nextLtg;
  state = 'pre';
  // (SAVE GAME mid-game keeps the game as of this snap)
  if (!tut && !GAMEMODE.side && !game.over) preSnap = { yl: YL, off: SIDE.off, game: JSON.parse(JSON.stringify(game)), los, down, ltg: lineToGain, patMode, stats: JSON.parse(JSON.stringify(STATS)), pg: pstGame ? JSON.parse(JSON.stringify(pstGame)) : null, sm: simMode };   // (pg: this game's stat-line id, so a resumed game keeps writing the same lines; sm: SIM OFFENSE / DEFENSE)
  noPlayLines = false; kickoffPlay = false;   // (a fresh snap setup: a kickoff's flags must not outlive it, or the lines stayed hidden for the whole next play when it was advanced quickly)
  ballFar = -Infinity; downPend = null;
  fourthPending = !pracLive() && (patMode === 'choose' || down === 4 || (fgOption() && !preKickLive()));   // (a practice rep never asks punt / kick / go: its keys would be eaten before READY)   // (4th down = the centre choice for everyone again; after it the corner buttons (preKickBtns) keep the other option. A field goal on another down: your offense = corner only)
  preKickBack = null;
  if (SIDE.ctl.off === 'cpu' && down === 4 && patMode === null && !tut) showBanner('4TH DOWN', '#ffffff', '#3a1b1b', downAndDistance());   // (their 4th down, on defense: you see it coming)
  clock = 0;
  audiblesLeft = 2; defAudLeft = 2;
  tgt = runner = null; playCatcher = null;
  firstDownCall = false; celebReset();   // (last play's celebration never carries into this snap)
  if (typeof tuiReleaseAll === 'function') tuiReleaseAll();   // (phones: no stiff arm / truck / button held from the last play)
  slReset();   // (sideline people: the chain crew walks to the new spots; see 07-drawing)
  if (ols && ols.length) for (const p of allPlayers()) p.coast = null;
  xfHit = null; xfAir = 0; xfDrop = false; pickThrown = false; xfCont = 0; xfPicker = null;
  snaps = []; fgExit = slSubTake();   // (the old units jogging off after a change of possession, if any: see slSubOff)
  puntPlay = null; puntRet = false; puntRetPlay = false;   // (a punt return's flag must not outlive it: every later play was scored as a return = 1st and 10 at the spot)
  popups = []; yardsTag = null; for (const q of CATCH_CALLS) q.callPend = null; CATCH_CALLS.length = 0;
  impacts = [];
  if (rec && !rec.replaying) keepHighlight(rec);   // (a big play: into this game's highlights)
  if (rec && !rec.replaying && rec.frames && rec.frames.length > 5) lastRec = rec;   // (a punt's tape is kept too) (the pause menu's REPLAY button)
  rec = null;
  userZoom = 1;
  isRunPlay = impatient = false;
  bulletMode = false;          // every down starts with the lob

  // offense: QB, RB, five linemen, four receivers = 11
  // under center or in the shotgun (a two-point try or a goal-line snap stays under center)
  // the formation (FORMS / LIVE_FORM): the coordinator picks one for the down, distance and score (liveFormPick)
  liveForm = !tut && !(oo && oo.cfg) ? liveFormPick() : null;
  const LF = liveForm ? LIVE_FORM[liveForm] : null;
  shotgun = LF ? LF.gun : patMode === null && los < FIELD - 3 * YL && Math.random() < SHOTGUN.chance;
  qbDepth = LF && LF.qbD ? LF.qbD * YD : shotgun ? SHOTGUN.depth : UC_DEPTH;
  qb = makePlayer('off', los - qbDepth, MID, '12');
  // the back usually sets up beside the QB; sometimes deep in an I
  const rbSide = Math.random() < 0.5 ? -1 : 1;
  rb = Math.random() < 0.8
    ? makePlayer('off', los - (shotgun ? SHOTGUN.depth + 1.4 * YD : 4 * YD), MID + rbSide * 1.8 * YD, '28')   // (always a little behind the QB: a smoother handoff)
    : makePlayer('off', los - (shotgun ? SHOTGUN.depth + 2 * YD : 6.5 * YD), MID, '28');
  rb.side = rbSide;
  if (LF && LF.rb) { rb.x = los - LF.rb.d * YD; rb.y = MID + LF.rb.w * rbSide * YD; }
  ols = [-2, -1, 0, 1, 2].map((k, i) => makePlayer('off', los - 1.0 * YD, MID + k * SPLITS.ol * YD, String(70 + i * 2), { big: true, top: OL_RUN, accel: 8 * YD }));

  // the defense's look comes first: when it crowds the box to blitz, the offense brings in tight ends
  coverage = pickCoverage();
  const blitzLook = covBlitz(coverage) || coverage === GOAL_LINE || coverage === COVER_0;
  const teRoll = Math.random();
  // (a very good star tight end gets used: fewer snaps without one, more with two)
  const teK = tut ? 0 : Math.max(0, Math.min(1, ((ROSTER[offTeam()] || []).filter(s => s.group === 'TE' && !isOut(s)).reduce((m, s) => Math.max(m, s.stars || 0), 0) - TE_STAR.from + 1) / (6 - TE_STAR.from)));
  const teZero = (blitzLook ? 0.2 : 0.72) * (1 - TE_STAR.zero * teK), teTwo = (blitzLook ? 0.35 : 0.05) + TE_STAR.two * teK;
  const teCount = LF && LF.te ? LF.te(teRoll) : teRoll < teZero ? 0 : teRoll > 1 - teTwo ? 2 : 1;

  formation = LF && LF.shape ? '2x1' : Math.random() < 0.65 ? '2x2' : '3x1';
  const tripsTop = Math.random() < 0.5;
  // (trips receivers line up ~5.5 yards apart, so their routes can keep 5 yards of spacing)
  const topYds = formation === '2x2' ? SPLITS.two : tripsTop ? SPLITS.trips : SPLITS.one;
  const botYds = formation === '2x2' ? SPLITS.two : tripsTop ? SPLITS.one : SPLITS.trips;
  const nums = ['11', '81', '17', '84'];
  recs = [];
  sides = [
    { name: 'Top', dir: 1, recs: topYds.map((yd, i) => makePlayer('off', los - (i ? 1.2 : 0.8) * YD, fromTop(yd), '')) },
    { name: 'Bottom', dir: -1, recs: botYds.map((yd, i) => makePlayer('off', los - (i ? 1.2 : 0.8) * YD, fromBot(yd), '')) },
  ];
  if (LF && LF.shape) liveSides(LF.shape);   // (two-back and goal line sets: three men on the sides, each placed outside-in; tight ends in line)
  // tight ends replace slots (innermost first, from the side with more of them), lining up
  // inline just outside the tackle (a second one on the same side sets up as a wing)
  // (never two on one side: the second goes to the other side, or there's only one; always just outside the widest lineman)
  for (let n = 0; n < (LF && LF.shape ? 0 : teCount); n++) {
    const s = [...sides].filter(sd => !sd.recs.some(q => q.isTE)).sort((a, b) => b.recs.filter((r, i) => i && !r.isTE).length - a.recs.filter((r, i) => i && !r.isTE).length)[0];
    const slots = s ? s.recs.filter((r, i) => i && !r.isTE) : [];
    if (!slots.length) break;
    const r = slots[slots.length - 1];
    r.isTE = true;
    r.x = los - 1.0 * YD;
    const olOut = Math.max(...ols.map(o => Math.abs(o.y - MID)));
    r.y = MID - s.dir * Math.max(SPLITS.te * YD, olOut + TE_OUT * YD);
  }
  // position groups: outside receivers are the burners, slots run crisper routes and shake defenders,
  // tight ends are big, slower targets
  let teNum = 0;
  for (const s of sides) s.recs.forEach((r, i) => {
    r.num = r.isTE ? ['87', '89'][teNum++] : nums[recs.length]; r.color = ROUTE_COLORS[recs.length];
    Object.assign(r, r.isTE ? { pos: 'TE', topBase: 7.9 * YD, cut: 0.5, jamMult: 0.7, big: true, catchMult: 0.97, jumpMult: 1, size: 1.03 }
                   : i === 0 ? { pos: 'WR', topBase: 9.8 * YD, cut: 0.6, jamMult: 1, catchMult: 1.03, jumpMult: 1.3, size: 1.02 }
                   : { pos: 'SLOT', topBase: 9.0 * YD, cut: 0.76, jamMult: 0.5, catchMult: 1.06, jumpMult: 0.85, size: 0.97 });
    recs.push(r);
  });
  if (LF && LF.fb) liveFullback(LF);   // (the fullback / second back: a tight-end-type blocker who can release, in the backfield)
  if (LF) for (const s of sides) if (s.recs.some(r => r.isTE && !r.fb)) for (const r of s.recs) if (!r.isTE) r.x = los - LIVE_OFF_BALL * YD;   // (a receiver outside the TE sets a yard off, so the TE stays eligible)
  if (LF) formation = (Math.max(...sides.map(s => s.recs.length)) >= 3 ? '3x1' : '2x2') + formation.slice(3);
  const teN = recs.filter(r => r.isTE && !r.fb).length;
  if (teN) formation += `  ${teN} TE`;
  if (recs.some(r => r.fb)) formation += '  FB';
  if (shotgun) formation += qbDepth < SHOTGUN.depth ? '  Pistol' : '  Gun';
  Object.assign(rb, { pos: 'RB', topBase: 9.5 * YD, cut: 0.6, jamMult: 0.8 });
  rb.color = RB_COLOR;
  // now and then the back splits out as the innermost receiver and runs his part of that side's concept
  // (running the clock out - ahead late in the 4th - the back stays in the backfield, except on 3rd / 4th and long)
  const clockOut = game.quarter === 4 && game.blue > game.red && game.secs <= CLOCK_OUT.secs && !(down >= 3 && (lineToGain - los) / YL >= CLOCK_OUT.longYds);
  rb.split = tut ? (tutStep() || {}).id === 'scramble' : ooBackHome() ? false : LF && LF.split != null ? LF.split : !clockOut && Math.random() < 0.15;   // (ooBackHome: a practice cast built around the back in the backfield)
  if (liveForm === 'SHOTGUN' && rb.split) liveForm = 'EMPTY';   // (the tutorial's scramble step: always)
  if (rb.split) {
    const s = sides[formation.startsWith('3x1') ? (tripsTop ? 1 : 0) : (Math.random() < 0.5 ? 0 : 1)];
    rb.x = los - YD;
    rb.y = s.dir > 0 ? fromTop(s.recs.length === 1 ? 16 : 22) : fromBot(s.recs.length === 1 ? 16 : 22);
    s.recs.push(rb);
  }
  rb.home = { x: rb.x, y: rb.y };
  rateOffense();
  assignRoutes();

  // defense: 2 DE, 2 DT, 3 LB, 2 CB, 2 S = 11
  dl = [['DE', '91', -SPLITS.de], ['DT', '93', -SPLITS.dt], ['DT', '99', SPLITS.dt], ['DE', '97', SPLITS.de]].map(([role, num, off]) => {
    const d = makeDefender(role, num);
    d.x = los + 1.2 * YD; d.y = MID + off * YD; d.side = Math.sign(off);
    d.shedAt = (role === 'DE' ? 2.6 + Math.random() * 1.8 : 3.0 + Math.random() * 1.9) * DL_SHED;
    return d;   // (now and then one wins his matchup at the snap: rateTrenches)
  });
  cbT = makeDefender('CB', '24'); cbB = makeDefender('CB', '31');
  sT = makeDefender('S', '21');   sB = makeDefender('S', '33');
  lbW = makeDefender('LB', '54'); lbM = makeDefender('LB', '52'); lbS = makeDefender('LB', '50');
  back7 = [cbT, cbB, sT, sB, lbW, lbM, lbS]; CAST_ALL = null;
  dcCheck();   // (a good DC checks out of a shell the called concepts beat)
  rateDefense();
  alignDefense(); lbExtraBlitz(); spreadZones(); blitzCover();

  // pass pro: tackles take the ends, guards the tackles, center doubles a tackle
  // (or picks up a linebacker shooting the middle)
  ols[0].assign = dl[0]; ols[1].assign = dl[1]; ols[3].assign = dl[2]; ols[4].assign = dl[3];
  ols[2].assign = lbM.blitz ? lbM : pick([dl[1], dl[2]]);
  dropPickup();
  rateTrenches();
  audiblesLeft = audMax(); defAudLeft = 2; awrReset();   // (defense audibles are their own count; QB awareness: up to 4 audibles; which blitzers he reads; hot routes start fresh)
  loadWear();
  if (ud) ud = defenders()[udIdx] || lbM;   // (your defender is this line-up's man at once: the camera frames him before the next defTick)
  if (ud && pcrDbOn()) pcrDbUd();

  ball = { x: qb.x + 6 * S, y: qb.y, z: 0, inAir: false, loose: false, live: false, rot: 0, spin: 0, vx: 0, vy: 0, vz: 0 };
  aim = null;
  resetPylons();   // (the grounds crew stands them back up)
  preSnapMsg();
  refPlace(); if (typeof slCamSet === 'function') slCamSet();   // (the cameramen and the officials on their spots for this line-up, the same instant as the players)
  xfAnnounce();   // (a Star Factor that switched on / off last play is announced now, before the next snap)
  if (tut) tutSetup();
  if (oo) ooSetup();
  if (tut && tutStep() && tutStep().kick && !tut.koMirror) { const k = tutStep().kick; if (k === 'fg') startFieldGoal(); else if (k === 'punt') startPunt(); else { tut.koMirror = true; try { startMyKickoff([]); } finally { tut.koMirror = false; } } return; }   // (the kicking lessons: straight to the kick; the kickoff is the real one, with the aiming reticle)
  // the opening kickoff (and the one to start the second half) comes before any snap
  if (game.kickPending && !tut) { const recv = game.kickPending; game.kickPending = null; startHalfKick(ballKey(recv)); }
  if (state === 'pre' && !tut && typeof pcrGameOn === 'function' && pcrGameOn()) pcrPreSim();   // (CAREER: a line-up he is not in goes to the sim box in this same step, never painted first; typeof: 17 loads later and reset runs once at load)
}
// coin toss: recvFirst gets the opening kickoff, the other team the second-half kickoff
const secondHalfRecv = () => game.recvFirst === 'opp' ? 'you' : 'opp';

// --- two players (exhibition: both sides set to PLAYER)
// Player 2 takes the other team's drives live, on the same controls. twoP = the mode while the other team's drives are played: { ai: you defend them, the computer runs the offense;
// def: two players, the defender plays live; simO: your own offense is simulated; koOnly: only while your mirrored kick is returned; simD: their next drive is simulated }
let twoP = null;
var kitHold = false;   // (var: reset() can run before this line) the players still on the field after your mirrored kick keep the kits they wore on it until the next reset (behind the sim box; mirrorDone)
// sets SIDE: `off` has the ball. Nothing else moves: the teams, scores and timeouts are kept by side
function sideSet(off = SIDE.off) {
  const was = SIDE.off, def = off === 'you' ? 'opp' : 'you', two = !!twoP && !twoP.ai && !tut, C = SIDE.ctl;
  SIDE.off = off; SIDE.def = def;
  SIDE.user = !two ? 'you' : !ONL.on ? null : ONL.guest ? 'opp' : 'you';
  C.off = two || off === 'you' ? off : 'cpu'; C.def = two ? (twoP.def ? def : 'cpu') : off === 'opp' ? def : 'cpu';
  SIDE.userUnit = SIDE.user === null ? (twoP.def ? 'both' : 'off') : SIDE.user === off ? 'off' : 'def';
  if (was !== off) applyKits();
}
// startSim's stand-in: instead of simulating their drive, Player 2 gets the ball at startYd (their own yard line)
let liveKicked = false;   // the kickoff was just played live (its write-up says "kicks off"): twoPlayerBall must not start a second one
let puntNext = null;   // their punt to be fielded live: { from: their yard line, land: where it comes down (their yards) }
function twoPlayerBall(startYd, preface) {
  sideSet(SIDE.def);
  sim = null; pendingSim = null; kickoffNext = false; kickoffPlay = false; patNext = false; patMode = null;
  nextLos = Math.max(1, Math.min(99, startYd)) * YL; nextDown = 1; nextLtg = Math.min(FIELD, nextLos + 10 * YL);
  if (twoP.simO && SIDE.ctl.off !== 'cpu') { simGame = true; return startSim(startYd, preface, 'BLUE'); }   // (sim offense: your drive, kickoff return and all, is simulated)
  if (puntNext && SIDE.ctl.off !== 'cpu') {   // their punt: you return it live (the other end of the field from their punter, who kicks from his own line)
    const pn = puntNext; puntNext = null;
    reset();
    if (!pracLive()) showBanner('PUNT RETURN', '#ffffff', '#1b2a3a', teamName('BLUE'));
    const los0 = FIELD - pn.from * YL;
    startKickoff({ los: los0, punterX: Math.min(FIELD + ENDZONE - YL, los0 + PUNT.depth * YL), land: FIELD - pn.land * YL, ltg: los0 - (pn.togo || 10) * YL });   // (ltg = the punt team's line to gain: a blocked punt they keep, puntBlkEnd)
    return;
  }
  const wasLive = liveKicked; liveKicked = false;
  if (!wasLive && preface.some(t => /kicks off/.test(t)) && SIDE.ctl.off !== 'cpu') {   // a kickoff: Player 1 (or 2) kicks it away and the other one returns it live (the computer's returns are simulated)
    reset();
    showBanner(twoP.ai ? `${teamName('BLUE')} RECEIVE`.toUpperCase() : `PLAYER ${SIDE.off === 'opp' ? 2 : 1} RECEIVES`, '#ffffff', '#1b2a3a', teamName('BLUE'));
    startKickoff();
    return;
  }
  if (twoP.ai) twoP.luck = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 * SIM_LUCK.drive;   // (this drive's luck, as in simulateDrive)
  reset();
  const last = preface.length ? preface[preface.length - 1] : teamName('BLUE');
  if (pracLive() || (pcr && PCR_TUT.live && SIDE.off === 'opp')) return;   // (a drill or a rep has no drive banner: a wait there says CLICK TO START, pcrStartText)
  showBanner(twoP.ai ? (SIDE.off === 'opp' ? `${teamName('RED')} DEFENSE`.toUpperCase() : `${teamName('BLUE')} BALL`.toUpperCase()) : `PLAYER ${SIDE.off === 'opp' ? 2 : 1}'S BALL`, '#ffffff', '#1b2a3a', last);
}
function startHalfKick(recv) {
  if (recv === 'BLUE' && twoP && twoP.simO) { const k = kickoffPreface('RED'); simGame = true; startSim(k.yd, [game.quarter === 1 ? `${teamName('BLUE')} ${teamVerb(teamName('BLUE'), 'wins', 'win')} the toss and will receive.` : 'Second half.', ...k.lines], 'BLUE'); return; }
  if (recv === 'BLUE') { showBanner(`${teamName('BLUE')} ${teamVerb(teamName('BLUE'), 'RECEIVES', 'RECEIVE')}`.toUpperCase(), '#ffffff', '#1b2a3a', game.quarter >= 5 ? 'Overtime coin toss' : game.quarter === 1 ? 'Opening coin toss' : 'Second half'); startKickoff(); return; }
  const intro = [game.quarter === 1 ? `${teamName('RED')} ${teamVerb(teamName('RED'), 'wins', 'win')} the toss and will receive.` : game.quarter >= 5 ? `OVERTIME. ${teamName('RED')} ${teamVerb(teamName('RED'), 'wins', 'win')} the toss and will receive.` : 'Second half.'];
  showBanner(`${teamName('RED')} ${teamVerb(teamName('RED'), 'RECEIVES', 'RECEIVE')}`.toUpperCase(), '#ffffff', '#1b2a3a', game.quarter >= 5 ? 'Overtime coin toss' : game.quarter === 1 ? 'Opening coin toss' : 'Second half');   // (announced whoever gets it)
  if (kickLive()) return startMyKickoff(intro);   // (you kick it: power, aim, the kick)
  const k = kickoffPreface('BLUE');
  startSim(k.yd, [...intro, ...k.lines]);
  stBanner('KICKOFF', k.lines);
}

// Routes are re-drawn until no two route runners come within ROUTE_SPACING.yards of each other while they
// run them (after the release; if no draw manages it, the best-spaced one is kept).
// During the play, push = how fast (yards/s, at full overlap) two runners that still get too close slide apart.
// yieldRate = how hard the lesser option brakes when the two are still closing on each other.
// accept / tries: the pre-snap draw is only re-rolled (up to tries times) when two runners would end up nearly on
// top of each other (under accept yards); crossing paths are fine, the in-play spacing below sorts them out.
// (Kept low so the call sheet's route weights aren't skewed toward routes that never cross.)
// Two routes that run side by side (within parallel yards for over share of the way, same combo or not) are a re-roll.
const ROUTE_SPACING = { yards: 5, release: 3, horizon: 30, tries: 6, accept: 3, push: 18, yieldRate: 12, parallel: 3.5, share: 0.4, inPlay: false,
  combo: 1.0, comboN: 3, rbPace: 1.4 };   // two men of one combo closer than combo yd for comboN samples in a row count too (never the mesh)
// the back is sampled
//  at rbPace x the receivers' yards: measured from the snap spots he is 1.4x as far along his path at 1, 1.5 and 2 s (they lose ground at releases and
//  breaks, his route is clean). The old model put him rbLag 2 yd BEHIND, 4-6 yd off where he really was)
const SPACING_EXEMPT = ['Mesh', 'Scissors', 'Sail'];   // combos whose routes cross or stack by design: the in-play 5-yard spacing leaves them alone
const MESH_BOOST = 6;   // x call odds for Mesh
// the mesh play: a drag from each side crossing at `depth` yd, the second at `deep` yd over the first, `width` lateral units across; chance = odds a play is a mesh, x (1 + oc x coordinator skill), x man against man / Cover 0
const MESH = { chance: 0.1, oc: 1, man: 2, depth: 5, deep: 6.5, width: 26 };
let meshPair = null;   // the two receivers running this play's mesh
const ROUTE_KEYS = ['route', 'path', 'leg', 'speed', 'jumped', 'catchMode', 'cont', 'teBlock', 'teRoute', 'assign',
                    'routeName', 'runType', 'runSide', 'runLane', 'runName', 'cRead'];
function assignRoutes() {
  let best = null;
  // (keeps rolling past the usual tries while every call so far has had 3+ of one route)
  for (let i = 0; i < ROUTE_SPACING.tries || (best.gap < 0 && i < 40); i++) {
    assignRoutesOnce();
    const gap = tooManySame() ? -1 : routeSpacing();
    if (!best || gap > best.gap) {
      best = { gap, players: [...recs, rb].map(p => Object.fromEntries(ROUTE_KEYS.map(k => [k, p[k]]))), combos: sides.map(s => [s.combo, s.beats]) };
    }
    if (gap >= ROUTE_SPACING.accept) return;
  }
  [...recs, rb].forEach((p, i) => Object.assign(p, best.players[i]));
  sides.forEach((s, i) => { [s.combo, s.beats] = best.combos[i]; });
}
// no more than MAX_SAME receivers on one route (slant and slant2 count as the same route)
const MAX_SAME = 2;
const routeKind = rt => (rt.name || Object.keys(ROUTES).find(k => ROUTES[k] === rt) || '').toLowerCase().replace(/[^a-z]/g, '');
function tooManySame() {
  const n = {};
  for (const r of [...recs, rb]) {   // (the back's route counts too)
    if (r.teBlock || !r.route || (r === rb && (rb.passBlock || rb.split))) continue;
    const k = routeKind(r.route);
    if (k && (n[k] = (n[k] || 0) + 1) > MAX_SAME) return true;
  }
  return false;
}
// where a route runner is after running s yards of it (stop routes sit at the end; the rest keep going)
function routePos(r, s) {
  let x = r.x, y = r.y;
  for (const [px, py] of r.path) {
    const L = Math.hypot((px - x) / YL, (py - y) / YD);
    if (s <= L) { const k = L ? s / L : 0; return [x + (px - x) * k, y + (py - y) * k]; }
    s -= L; x = px; y = py;
  }
  return r.route && r.route.stop ? [x, y] : [x + r.cont.x * s * YL, clampRouteY(y + r.cont.y * s * YD)];
}
// closest any two route runners get (in yards), running their routes at the same pace, after the release
function routeSpacing() {
  const runners = [...recs.filter(r => r !== rb && !r.teBlock), rb].filter(r => r.route && r.path.length);
  // two receivers in the same combo are spaced by its design (a slant under a flat, a snag inside a corner):
  // only judge them against the other side, the back and a tight end (so no combo gets re-rolled away)
  const comboOf = r => r.isTE || r === rb ? null : sides.findIndex(s => s.recs.includes(r));
  let min = Infinity, samples = 0;
  const near = runners.map(() => runners.map(() => 0));   // samples each pair spent running side by side
  const cc = runners.map(() => runners.map(() => 0));   // (same combo: samples in a row too close)
  for (let s = ROUTE_SPACING.release; s <= ROUTE_SPACING.horizon; s += 0.5) {
    const ps = runners.map(r => routePos(r, r === rb ? s * ROUTE_SPACING.rbPace : s));
    samples++;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const d = Math.hypot((ps[i][0] - ps[j][0]) / YL, (ps[i][1] - ps[j][1]) / YD);
      if (d < ROUTE_SPACING.parallel) near[i][j]++;
      if (meshPair && meshPair.includes(runners[i]) && meshPair.includes(runners[j])) continue;   // (the mesh crossers pass right over each other by design)
      const ci = comboOf(runners[i]);
      if (ci !== null && ci >= 0 && ci === comboOf(runners[j])) { cc[i][j] = d < ROUTE_SPACING.combo ? cc[i][j] + 1 : 0; if (cc[i][j] >= ROUTE_SPACING.comboN) min = Math.min(min, d); continue; }   // (one combo's men running on top of each other)
      min = Math.min(min, d);
    }
  }
  // the same route run right next to each other: never acceptable, even inside one combo
  for (let i = 0; i < runners.length; i++) for (let j = i + 1; j < runners.length; j++)
    if (near[i][j] > samples * ROUTE_SPACING.share && !(comboOf(runners[i]) !== null && comboOf(runners[i]) >= 0 && comboOf(runners[i]) === comboOf(runners[j]) && SPACING_EXEMPT.includes(sides[comboOf(runners[i])].combo.split('  ')[0]))) return 0;   // (a mesh's two crossers run together by design)
  return min;
}

// --- route concepts (v0.82 offense job, phase 1; table CONCEPTS + OC_LV in 01)
let ocCall = null;   // this play's call: { row, L, side } (host only; read by the binder's read numbers and the computer's reads)
function ocLevel(key) {   // the top level in this coordinator's book: his stars (.5 up) + Mad Scientist
  const c = (STAFF[key] || STAFF.KC).oc;
  return Math.ceil((c.stars || 1) - 1e-6) + (traitOn(c, 'Mad Scientist') ? 1 : 0);
}
const conceptLvW = (c, L) => c.lv <= L ? 1 : c.lv === L + 1 ? OC_LV.overW : 0;
const conceptBeats = (c, cov) => c.beats.includes(shellKey(cov)) || (!!CONCEPT_KEYS[cov] && c.beats.includes(CONCEPT_KEYS[cov]));
function conceptSetupK(c, L) {   // a set-up concept once its setup was called enough this game
  if (!c.setup || L < OC_LV.setupLv) return 1;
  const u = game.ocUse && game.ocUse[c.setup];
  return u >= OC_LV.setupN ? OC_LV.setupK : 1;
}
function conceptRoute(n) { return ROUTES[n] || ROUTES.hitch; }   // a route name -> its route (no option routes: the art is the route)
function conceptBust(s, row, L) {   // a call one level over his head: ONE man runs it a little wrong
  if (row.lv <= L) return;
  const qw = traitOn((STAFF[offTeam()] || STAFF.KC).oc, 'Quarterback Whisperer') ? 0.5 : 1;
  if (Math.random() >= OC_LV.bust * qw) return;
  const men = s.recs.filter(r => r.route && r.path && r.path.length);
  if (!men.length) return;
  routeBust(men[Math.floor(Math.random() * men.length)]);
}
function routeBust(r) {   // he runs it a little wrong (a call over his head, or a road crowd on a big down): the pencil "?" at the whistle
  const d = (Math.random() < 0.5 ? -1 : 1) * OC_LV.bustYd * YL;
  for (const p of r.path) p[0] = Math.min(ROUTE_X_MAX, Math.max(r.x + YL, p[0] + d));
  r.ocBust = 1;
}
function pulseBust(s) {   // the road offense on a big down in a loud place: now and then one receiver runs the wrong route (PULSE.wrong; per side, so half the cap each)
  const W = PULSE.wrong;
  if (!pulseXOn() || !roadOff() || !game) return;
  const late = game.quarter >= 4 && game.secs <= lateS(W.lateS) && Math.abs(game.blue - game.red) <= W.close;
  if (!(down >= 3 || los >= FIELD - 20 * YL || late)) return;
  const l = pulseLive(); if (l <= W.from) return;
  const men = s.recs.filter(r => r.route && r.path && r.path.length && !r.ocBust);
  if (!men.length) return;
  const r = men[Math.floor(Math.random() * men.length)];
  if (Math.random() < Math.min(W.cap / 2, W.p / 2 * (l - W.from) / (1 - W.from) * Math.pow(1 / Math.max(0.5, rm(r, 'awr', 0.1)), W.awr * 10))) routeBust(r);
}
function ocBustNote() {   // endPlay: the man who ran it wrong gets a pencil "?"
  for (const r of recs) if (r.ocBust) { r.ocBust = 0; if (r === tgt && r.toe) continue; popup(r, '?', '#ffffff', undefined, true, true, { k: 'qmark', c: '#ffffff', one: true }); }
}
DOODLE.qmark = function (ic) {   // a pencilled question mark
  const ink = ddInk(ic.c);
  ddLine([[-0.42, -0.45], [-0.3, -0.78], [0.05, -0.92], [0.4, -0.75], [0.45, -0.42], [0.18, -0.18], [0.02, 0.05], [0.02, 0.32]], ink, 0.13);
  ddLine([[0.0, 0.62], [0.05, 0.7]], ink, 0.2);
};
function conceptReads(s) {   // read order on each man (1 = first): the binder's numbers first (bookReadOf), else the table's
  const row = s.cRow, base = row.full && !s.cFront ? row.full.front.length : 0, n = row.full ? (s.cFront ? row.full.front.length : row.full.back.length) : s.recs.length;
  const bk = typeof bookReadOf === 'function' ? bookReadOf(s, row.name) : null;
  for (let i = 0; i < s.recs.length; i++) {
    const r = s.recs[i];
    r.cRead = bk && bk[i] ? bk[i] : row.read.indexOf(base + Math.min(i, n - 1)) + 1;
  }
}
// a whole-field concept fits the formation's split when every crossing route in each side's list has a receiver to run it (3x1 Mesh: the lone
// side has nobody for its shallow, so no Mesh). FULL_CROSS = the routes that make a concept a crossing one; FULL_FILL = what an extra receiver
// runs, the first one his side isn't already running (never a duplicate)
const FULL_CROSS = new Set(['shallow', 'shallowHi', 'deepCross', 'drag']), FULL_FILL = ['flat', 'hitch', 'out', 'go', 'sit'];
function conceptFits(c) {
  const fr = Math.max(sides[0].recs.length, sides[1].recs.length), bk = Math.min(sides[0].recs.length, sides[1].recs.length), F = c.full;
  for (let i = 0; i < F.front.length; i++) if (FULL_CROSS.has(F.front[i]) && i >= fr) return false;
  for (let i = 0; i < F.back.length; i++) if (FULL_CROSS.has(F.back[i]) && i >= bk) return false;
  return true;
}
function fullRoute(R, i) {   // receiver i of a side running list R: his route, or a complementary one past the list's end
  if (i < R.length) return R[i];
  let k = 0; for (let j = 0; j < FULL_FILL.length; j++) if (!R.includes(FULL_FILL[j])) { if (k === i - R.length) return FULL_FILL[j]; k++; }
  return R[R.length - 1];
}
function conceptFullPick(L, comboW) {   // a whole-field concept for the play (before the per-side pool)
  if (sides.length < 2 || Math.random() >= OC_LV.full) return null;
  const pool = [];
  for (const c of CONCEPT_LIST) if (c.full && conceptLvW(c, L) > 0 && conceptFits(c))
    pool.push({ name: c.name, routes: c.full.front.concat(c.full.back), beats: conceptBeats(c, coverage) ? c.beats.concat(shellKey(coverage)) : c.beats, pro: true, row: c });
  return pool.length ? wpick(pool, x => comboW(x) * conceptLvW(x.row, L) * conceptSetupK(x.row, L)).row : null;
}
function conceptSidePick(n, L, comboW) {
  const pool = [], key = shellKey(coverage);
  for (const c of CONCEPT_LIST) {
    const R = n === 2 ? c.r2 : c.r3, o = n === 2 ? c.o2 : c.o3;
    if (!R || c.size === 'full' || !conceptLvW(c, L)) continue;
    pool.push({ name: c.name, routes: R, beats: conceptBeats(c, coverage) ? c.beats.concat(key) : c.beats, pro: !o, w: o ? o[1] : 1, row: c });
  }
  return wpick(pool, x => comboW(x) * conceptLvW(x.row, L) * conceptSetupK(x.row, L));
}
function assignRoutesOnce() {
  rb.x = rb.home.x; rb.y = rb.home.y;
  rb.route = null;
  rb.routeName = null;
  rb.passBlock = false;
  const u = deepUrgency();
  const soloW = deepWeight(u, a => [a]), deepW = deepWeight(u, c => c.routes.map(n => ROUTES[n]));
  // the coordinator: playbook combos come up more the better he is, and he leans to the ones that beat this shell
  const oc = ocSkill(), key = shellKey(coverage);
  const want = oc > 0 ? sheetWant(sheetCtx()) : null;   // (the decision sheet: which kinds of call suit this down, distance and field position)
  const comboW = c => deepW(c) * (c.name === 'Mesh' ? MESH_BOOST : 1) * (c.pro ? PRO_ODDS.base + PRO_ODDS.gain * oc : 1) * (c.beats && c.beats.includes(key) ? 1 + PRO_ODDS.counter * oc : 1) * (1 + OC_LOGIC.sit * oc * (sitFit(c) - 0.5))
    * (want ? Math.max(0.1, 1 + SHEET.concept * oc * (sheetFit(c, want) - 0.5)) : 1) * liveFitK(c.name) * (ox ? cpu2CallK(c.name) : 1);   // (and what fits the formation: liveFitK)   // (the computer's game plan, CPU2)
  // the coordinator's book (OC_LV): a whole-field concept first, else one from his level per side
  const ox = oxLive(), L = ox ? ocLevel(offTeam()) : 0;
  ocCall = null;
  let full = null, front = null;
  if (ox) {
    if (!game.ocUse) game.ocUse = {};
    full = conceptFullPick(L, comboW);
    if (full) { front = sides.reduce((a, b) => b.recs.length > a.recs.length ? b : a); ocCall = { row: full, L }; game.ocUse[full.name] = (game.ocUse[full.name] || 0) + 1; }
  }
  for (const s of sides) {
    let combo;
    s.beats = [];
    s.cRow = null; s.cFront = false;
    if (full) {
      const R = s === front ? full.full.front : full.full.back;
      combo = { name: full.name, list: s.recs.map((r, i) => conceptRoute(fullRoute(R, i))) };
      s.beats = full.beats; s.cRow = full; s.cFront = s === front;
    } else if (ox && s.recs.length > 1) {
      const c = conceptSidePick(s.recs.length === 2 ? 2 : 3, L, comboW);
      combo = { name: c.name, list: c.routes.map(conceptRoute) };
      s.beats = c.row.beats; s.cRow = c.row;
      if (!ocCall) ocCall = { row: c.row, L };
      game.ocUse[c.name] = (game.ocUse[c.name] || 0) + 1;
    } else if (s.recs.length === 1) {
      const solo = wpick(SOLO, soloW);
      combo = { name: solo.name, list: [solo] };
    } else {
      const n = s.recs.length === 2 ? 2 : 3;
      const pool = (n === 2 ? COMBOS2 : COMBOS3).map(c => ({ ...c, beats: BASE_BEATS[c.name] }))
        .concat(PRO_COMBOS.map(c => ({ name: c.name, routes: n === 2 ? c.r2 : c.r3, beats: c.beats, pro: true })));
      const c = wpick(pool, comboW);
      combo = { name: c.name, list: c.routes.map(n => ROUTES[n]) };
      s.beats = c.beats || [];
    }
    s.combo = combo.name + (livePoor(combo.name) ? '  (poor fit)' : '');
    s.recs.forEach((r, i) => { setPath(r, combo.list[i], s.dir); });
    // two slants side by side: the outside man takes his stem out first, then cuts in behind the inside man for spacing
    // tight ends do their own thing: stay in and block the edge, or release into a route
    // from the receiver tree
    const tes = s.recs.filter(r => r.isTE);
    for (const r of tes) {
      r.teBlock = Math.random() < (r.fb ? LIVE_FB.block : 0.4);
      r.assign = null;
      if (r.teBlock) { r.route = null; r.path = []; continue; }
      const solo = r.fb ? pick(SOLO.filter(q => LIVE_FB.routes.includes(q.name))) : wpick(SOLO, soloW);
      setPath(r, solo, s.dir);
      r.teRoute = solo.name;
    }
    // (the outside man of any two slants on a side, tight end included, whoever is farthest from the middle)
    const slanters = s.recs.filter(r => r.route && r.path.length && routeKind(r.route).startsWith('slant'));
    if (slanters.length >= 2) {
      const o = slanters.reduce((a, b) => Math.abs(b.y - MID) > Math.abs(a.y - MID) ? b : a), p = SLANT_SPACE;
      setPath(o, { name: 'Slant', pts: [[p.stem, -p.out], [p.depth, p.inside]] }, s.dir);
    }
    bookRouteSide(s, combo.name);   // (your OC's pencilled routes for this call)
    if (s.cRow) { conceptBust(s, s.cRow, L); conceptReads(s); }
    pulseBust(s);
    if (tes.length) s.combo += '  (TE: ' + tes.map(r => r.teBlock ? 'block' : r.teRoute).join(', ') + ')';
  }
  // mesh: one drag from each side, crossing the field at about 5 yd, the second just over the first (the 5-yard spacing leaves the pair alone)
  meshPair = null;
  if (!full && !tut && patMode === null && sides.length >= 2 && Math.random() < Math.min(0.5, MESH.chance * (1 + MESH.oc * oc) * (key === 'c1' || key === 'c0' ? MESH.man : 1) * liveFitK('Mesh'))) {
    const pick = s => s.recs.filter(r => !r.isTE && r.route && r.path.length).sort((a, b) => Math.abs(a.y - MID) - Math.abs(b.y - MID))[0];
    const two = [...sides].sort(() => Math.random() - 0.5).map(s => [s, pick(s)]).filter(x => x[1]).slice(0, 2);
    if (two.length === 2 && two[0][0] !== two[1][0]) {
      const lowFirst = Math.random() < 0.5;
      two.forEach(([s, r], i) => {
        const hi = (i === 0) === lowFirst;
        setPath(r, { name: hi ? 'MeshHigh' : 'MeshLow', pts: [[hi ? 2 : 1.5, 0], [hi ? MESH.deep : MESH.depth, MESH.width]] }, s.dir);
        s.combo = 'Mesh' + (livePoor('Mesh') ? '  (poor fit)' : '');
      });
      meshPair = [two[0][1], two[1][1]];
    }
  }
  routeTechSet();   // (route technique by attribute, ROUTE_TECH)
  awrSticks();   // (3rd down: aware receivers sit down past the sticks)
  // From the backfield the back has one design per play: an inside or outside run to a side.
  // Hand it to him and that's his path; throw it and he runs the same path as a simple route.
  if (!rb.split) {
    const dr = oo ? pdrDrill() : null, rt = dr && dr.runType, forced = !!dr && dr.play === 'run';   // (a back's inside / outside drill: every rep that kind of scheme; forced = a run every rep, so the art is the run)
    let call = liveRunCall();   // (a formation: the scheme comes from what fits it, by the coordinator)
    if (rt && call && call.outside !== (rt === 'outside')) call = null;
    const outside = rt ? rt === 'outside' : call ? call.outside : !tut && Math.random() < 0.45;   // (the tutorial always runs it inside)
    const nearBack = liveForm === 'PRO SET' && !tut && recs.find(r => r.fb);   // (pro set: the play goes to the near back's side; he leads, the far back carries)
    const scheme = call ? call.scheme : pickScheme(outside), off = rb.y - qb.y, cross = Math.abs(off) > RUN_MESH.offset * YD && scheme !== 'sweep' && scheme !== 'pinPull';   // (an offset back's handoff crosses the QB's face: away from his side, so it meshes; a toss goes to his own side)
    const side = nearBack ? (Math.sign(nearBack.y - MID) || 1) : cross ? -Math.sign(off) : outside ? (rb.side || 1) : (Math.random() < 0.5 ? -1 : 1);   // +1 = bottom of the screen
    const L = (dx, dy) => [los + dx * YL, clampRouteY(MID + dy * YD * side)];
    rb.runType = outside ? 'outside' : 'inside';
    rb.scheme = scheme;
    rb.runSide = side;
    rb.runLane = outside && rb.scheme === 'pinPull' ? rbpPinLane(L)   // flat to 2 yd outside the pin, then up
                         : outside && rb.scheme === 'outsideZone' ? RBP.lane.stretch.map(([x, y]) => L(x, y))   // the stretch: a handoff, aimed at the end man's outside hip
                         : outside ? [L(-2.5, 5), L(0.5, 8.5), L(10, 9)]      // the toss: bounce it to the edge, turn it up
                         : rbpLane(rb.scheme, L);                   // downhill at the scheme's aiming point (playbook: IZ guard's hip, B gap, iso A gap, counter step)
    rb.path = rb.runLane.map(p => [...p]);
    if (!forced && !outside && ols.length > 1 && Math.abs(rb.y - MID) < 5 * YD && rb.x < los - 0.5 * YL) {   // (only a back lined up in the backfield: one lined up wide as a receiver just runs his route) (as a route out of the backfield he slips through a gap between two linemen, not through a lineman: the nearest gap to his lane; a handoff still follows the run lane)
      const ys = ols.map(o => o.y).sort((a, b) => a - b), gaps = ys.slice(1).map((y, i) => (y + ys[i]) / 2);
      const ty = rb.path[1][1], g = gaps.reduce((a, b) => Math.abs(b - ty) < Math.abs(a - ty) ? b : a);
      rb.path[0][1] = g; rb.path[1][1] = g;
    }
    rb.route = { pts: [], stop: false };
    rb.runCatch = false; rb.leg = 0; rb.pathDoneAt = null; rb.hd = null; rb.scrReact = null; rb.breakFx = null; rb.chopFrom = null; rb.speed = 0; rb.jumped = false; rb.catchMode = null;
    const [ax, ay] = rb.path[rb.path.length - 2], [bx, by] = rb.path[rb.path.length - 1];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    rb.cont = { x: (bx - ax) / len, y: (by - ay) / len };
    rb.routeName = `${outside ? 'Outside' : 'Inside'} run ${side > 0 ? 'bottom' : 'top'}` + (call ? ` (${SCHEMES[rb.scheme].name}${call.poor ? ', poor fit' : ''})` : '');
    // on a pass he either stays in to block all play or runs that path as his route (shown in the play art)
    rb.passBlock = Math.random() < RB_PASS_BLOCK && !forced && !(typeof pcrQbOn === "function" && pcrQbOn());   // (a Career QB: the back runs the called route; only the player's check (pcrRbCheck) keeps him in. The roll stays: same order. typeof: the first reset runs at load, before 17)
    if (!tut && !forced && Math.random() < (SCREEN.rbChance + (want ? SHEET.screen * oc * want.screen : 0)) * ((liveCalls() || {}).screen || 1)) {
      // swing screen: a shallow arc out to the side behind the line, dipping back, then turning up the sideline
      rb.passBlock = false;
      const P = (dx, dy) => [rb.x + dx * YL, clampRouteY(rb.y + dy * YD * side)];
      if (oxLive()) {   // (he settles facing the QB inside the numbers, never drifting onto the sideline paint)
        const yIn = y => Math.max(Y_MIN + SCREEN2.swingIn * YD, Math.min(Y_MAX - SCREEN2.swingIn * YD, y));
        const sw = SCREEN2.swingYd, sb = SCREEN2.swingBack;   // (a short arc out and back, then he settles)
        rb.path = [P(-0.55 * sb, 0.4 * sw), P(-0.9 * sb, 0.75 * sw), P(-sb, sw)]; for (const q of rb.path) q[1] = yIn(q[1]);
        rb.path.push([rb.path[2][0], rb.path[2][1]]);   // (kept 4 long for the cont below)
        rb.route = { pts: [], stop: true, screen: true };
      } else {
        rb.path = [P(-0.4, 4), P(-0.5, 8.5), P(-0.3, 12.5), P(0.5, 16)];
        rb.route = { pts: [], stop: false, screen: true };
      }
      const [cx, cy] = rb.path[2], [dx2, dy2] = rb.path[3], l2 = Math.hypot(dx2 - cx, dy2 - cy) || 1;
      rb.cont = { x: (dx2 - cx) / l2, y: (dy2 - cy) / l2 };
      rb.routeName = `Swing screen ${side > 0 ? 'bottom' : 'top'}`;
    } else if (oxLive() && !rb.passBlock && !forced) rbPassRoute();   // (the call never decides run vs pass: a real pass route until a handoff puts the run design back)
  }
}
// (OC_LV): the back's pass route out of the backfield. The run design (runLane, scheme, runSide, runName) stays as it is for handoff(); his first steps follow
// the run lane for OC_LV.rbMesh yd (a handoff in that window meets him exactly where it always did), then he breaks into the concept's back route, else one
// from OC_LV.rbW, to the open side. The art shows this route, never a run arrow.
const RB_P0 = { x: 0, y: 0 };   // (A5: where the back's pass route started, rbPassRoute; read by handoff)
function rbPassRoute() {
  const row = ocCall && ocCall.row, cn = row ? (row.full ? row.full.rb : row.rb) : null;
  let R = cn ? rbRouteOf(cn) : null;
  if (!R) { let t = 0; for (const k in OC_LV.rbW) t += OC_LV.rbW[k]; let v = Math.random() * t; for (const k in OC_LV.rbW) { v -= OC_LV.rbW[k]; if (v <= 0) { R = rbRouteOf(k); break; } } }
  if (!R) return;
  RB_P0.x = rb.x; RB_P0.y = rb.y;
  const run = rb.path, x0 = rb.x, y0 = rb.y, [lx, ly] = run[0], L = Math.hypot(lx - x0, ly - y0) || 1, k = Math.min(1, OC_LV.rbMesh * YD / L);
  const mx = x0 + (lx - x0) * k, my = y0 + (ly - y0) * k;
  const n0 = sides.length > 1 ? sides[0].recs.length : 0, n1 = sides.length > 1 ? sides[1].recs.length : 0;
  let dir = n0 === n1 ? (rb.runSide || 1) : (n0 < n1 ? sides[0].dir : sides[1].dir);
  if (OC_LV.rbMeshSame && oxLive() && Math.abs(my - y0) > 0.4 * YD && Math.sign(my - y0) !== dir) dir = Math.sign(my - y0);   // (the route goes the way his mesh step went, never back across it)
  rb.runName = rb.routeName;
  setPath(rb, Object.assign({}, R, { pts: R.pts, rbPass: true }), dir);
  const dx = mx - x0, dy = my - y0;
  for (const q of rb.path) { q[0] += dx; q[1] = clampRouteY(q[1] + dy); }
  rb.path.unshift([mx, my]);
  rb.speed = 0;
  rb.routeName = R.name + ` ${dir > 0 ? 'bottom' : 'top'}`;
  rb.cRead = row && row.rbFirst ? 1 : 0;   // (Mesh Rail: the back is read 1)
}

// dir: which way +lateral yards go (+1 = down the screen)
const SCREEN_UP = 3 * 0.8;   // yards (YL) a screen route may go upfield before coming straight back: 3 steps
function setPath(r, route, dir) {
  r.route = route;
  // no route runs out the back of the end zone: a stem that would is flattened at the back line
  // a screen: at most SCREEN_STEPS steps upfield, then straight back to the catch spot (any receiver, the back or tight end included)
  r.path = route.pts.map(([dx, dy]) => [Math.min(r.x + (route.screen ? Math.min(dx, SCREEN_UP) : dx) * YL, ROUTE_X_MAX), clampRouteY(r.y + dy * WS * YD * dir)]);
  r.runCatch = false; r.hitStick = false;
  r.screenCap = route.screen ? Math.max(r.x, ...r.path.map(p => p[0])) + 0.2 * YL : null;   // (a screen never goes past what its art shows: if the art stays behind the line, so does he)
  r.leg = 0; r.pathDoneAt = null; r.endPlan = null; r.esT = null; r.esX = null; r.esY = null; r.esH = null; r.scrReact = null; r.hd = null; r.breakFx = null; r.chopFrom = null; r.chatterUntil = 0;
  r.rtK = undefined; r.rtChop = undefined;   // (set again by routeTechSet)
  r.rel = null; r.relFx = null; r.relLook = 0; r.tech = null; r.stackOn = null; r.workBack = 0; r.dblHoldUntil = 0; r.burstUntil = 0;   // (releases / top of the route / double moves)
  r.speed = startSpeed(r);
  r.jumped = false;
  r.catchMode = null; r.fightOne = false;
  const [ax, ay] = r.path.length > 1 ? r.path[r.path.length - 2] : [r.x, r.y];
  const [bx, by] = r.path[r.path.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  r.cont = { x: (bx - ax) / len, y: (by - ay) / len };
  if (bx >= ROUTE_X_MAX) r.cont = { x: 0, y: Math.sign(r.cont.y) || (r.y > MID ? 1 : -1) };   // already at the back line: slide along it
  // an out that ends on the sideline keeps going: he turns it up the boundary instead of running out of room
  else if (!route.stop && clampRouteY(by + r.cont.y * YD) === by && Math.abs(r.cont.y) > 0.3) r.cont = { x: 1, y: 0 };
}
const ROUTE_X_MAX = FIELD + ENDZONE - 2 * YL;
// the outside man of two slants: stem yards downfield while drifting out yards, then cut in to depth yards deep, inside yards from where he lined up
const SLANT_SPACE = { stem: 4, out: 3.5, depth: 14, inside: 7.5 };   // (a longer, wider outside stem first: the inside slant is under him by the time he cuts)

// Zones: d = depth past the line, y = field position, r = zone radius (yards).
const LB_ZONE = { up: 4, redzone: 2, min: 3, runs: 3 };   // runs = extra yards after a run streak, x the DC's skill   // yards the linebackers' zones move toward the line (extra in the red zone); never closer than min
// a tackle whose end dropped into coverage picks up a blitzer (else helps inside)
function dropPickup() {
  for (const o of [ols[0], ols[4]]) if (o.assign && o.assign.dropZone) o.assign = back7.find(d => d.blitz && !ols.some(b => b.assign === d)) || (o === ols[0] ? dl[1] : dl[2]);
}
const BLITZ_DISGUISE = { lb: 4.5, s: 7, start: 3,
  base: { lb: 5, s: 12, cb: 6.5, lbW: 5, sY: 17 },   // a blitzer lines up at his NORMAL coverage spot (yd off the ball; LB spacing lbW yd from the middle, safeties sY from their sideline, a corner over his outside man)
  walk: { delay: 1.2, speed: 2.2, show: 0.35, showX: { lb: 2.5, s: 4, cb: 2 } } };   // pre-snap walk-up: after delay s at the line he creeps (speed yd/s) toward showX yd off the ball and `show` of the way to his gap: that's when the QB reads it
// blitzers' pre-snap walk-up (called every frame before the snap): the disguise holds a beat, then they creep up and give it away
let blitzWalkT = 0;
function blitzWalk(dt) {
  if (state !== 'pre' || tut || (kickoff && kickoff.forming) || coverage === GOAL_LINE) return;
  if (allPlayers().some(p => p.fmTo)) return;   // (still lining up)
  blitzWalkT += dt;
  bwWalk(dt);   // (per-man plans)
  if (blitzWalkT < BLITZ_DISGUISE.walk.delay * (SIDE.ctl.off === 'cpu' ? 1 : diffX('disg'))) return;   // (CPU DISGUISE: shows it later)
  for (const d of back7) {
    const w = d.blitzShow;
    if (!d.blitz || !w || d.bwP || d.action || (d === ud && typeof udCtl === 'function' && udCtl(d))) continue;
    d.walked = true;
    bwStep(d, w.x, w.y, BLITZ_DISGUISE.walk.speed, dt);
  }
}
function bwStep(d, gx, gy, v, dt) {   // a pre-snap walk to a fixed spot: eases in over the last easeYd, stands still once inside stopYd
  const B = BLITZ_WALK, px = d.x, py = d.y, ex = gx - d.x, ey = gy - d.y, L = Math.hypot(ex, ey);
  if (L <= B.stopYd * YD) { d.vx = d.vy = 0; d.moving = false; return; }
  const k = Math.min(1, v * YD * dt * Math.max(B.easeMin, Math.min(1, L / (B.easeYd * YD))) / L); d.x += ex * k; d.y += ey * k; d.face = -1; setVelocity(d, px, py, dt);
}   // blitzers line up this many yards (YL) off the ball (linebackers / safeties) so it reads like coverage; start = yd/s of running start at the snap
const ALIGN_TIGHT = { y: 1.5, x: 3, step: 0.5, tries: 12 };   // yd: two back-seven men never line up closer than this across AND along the field (T-DEF-ALIGN's tight rule); step / tries = alignFreeY's search across
const BLITZ_PRE = { lb: 3.5, s: 4, cb: 3.5, show: 2, edgeY: 6, edgeOut: 1.2, slop: 0.7, gap: 2, behind: 2, manX: 8, front: { wide: 0.6, contain: 1 } };   // front: yd the tackles widen vs mugs / the contain end widens   // DEF_CALLS blitzers' pre-snap spot (yd off the ball; a call's bx overrides: mugs = 1), creep to show yd; a rush lane edgeY+ yd off the middle = an edge rusher, lined up edgeOut yd outside the end
const DEF_SPACE = { zone: 9, depth: 4, pos: 3.5, iters: 3, rd: { deep: 5, under: 3.5, min: 2, share: 1 } };   // rd = DEF_CALLS zone depth sizes (yd): deep, underneath (max), min, share = yd an underneath zone may reach past the deep floor   // alignDefense spacing: same-level zone landmarks (within depth yd of each other) at least zone yd apart across; pre-snap spots at least pos yd apart
function alignDefense() {
  const top = sides[0].recs, bot = sides[1].recs;
  blitzWalkT = 0; for (const d of back7) { d.blitzShow = null; d.walked = false; d.bwP = null; }
  dl.forEach((d, i) => { d.dropZone = false; d.zone = null; d.y = MID + [-SPLITS.de, -SPLITS.dt, SPLITS.dt, SPLITS.de][i] * YD; });   // (a re-align after an audible starts from the line again)
  const set = (p, x, y, zone) => { if (p.blitzCov) { p.cov /= p.blitzCov; p.blitzCov = 0; } p.x = los + x * YL; p.y = y; p.zone = zone; p.svx = p.svy = 0; p.turned = false; p.hips = 'square'; p.hipSide = 0; p.hipWant = null; p.zoneSince = 0; p.passOff = 0; p.matchAt = 0; p.recTurn = 0; p.headTo = 'qb'; p.lookAt = null; p.blitz = false; p.man = null; p.coverOn = null; p.carrying = null; p.angleErr = 0; p.mom = 0; p.hx = undefined; p.eyes = null; p.hsx = null; p.breakFx = null; p.fightOn = null; p.gapY = null;
    p.biteUntil = 0; p.biteV = null; p.readOn = null; p.readUntil = 0; p.lungeY = 0; p.attacked = false; };
  // press man: walk up on the receiver, try to jam him at the line, then run with him
  const press = (p, r) => {
    // leverage: mostly inside, sometimes outside or square (the receiver's release reads it: REL_LOOK)
    const lev = Math.random(), shade = lev < PRESS_LEV.inside ? 0.5 : lev < PRESS_LEV.inside + PRESS_LEV.outside ? -0.5 : 0;
    set(p, 0.9, r.y + Math.sign(MID - r.y) * shade * YD, { d: 8, y: r.y, r: 8 });
    Object.assign(p, { man: r, jamTried: false, falseStepUntil: 0, passed: false });
  };
  // a blitzer walks up and rushes: much quicker off the edge than a lineman, and only the
  // back (or the center, up the middle) is there to pick him up
  const blitz = (p, x, y) => {
    // disguised: backers and safeties line up where they would in coverage (their normal spot and spacing, not bunched on the gap), walk up late
    // before the snap (blitzWalk: the read) and get a running start at the snap (the goal line stays tight)
    const B = BLITZ_DISGUISE.base, dis = coverage !== GOAL_LINE && !dl.includes(p), T = dis && dcLive(coverage) && !DEF_CALLS[coverage].noTell ? DEF_CALLS[coverage] : null;
    let deep = dis ? Math.max(x, p.role === 'S' ? B.s : p.role === 'CB' ? B.cb : B.lb) : x;
    let ay = y;
    if (T) {   // (DEF_CALLS: he lines up over his own rush lane, depth by the call (bx: mugs in the gap), an edge rusher outside the end; creeps to BLITZ_PRE.show)
      const P = BLITZ_PRE, s = Math.sign(y - MID) || 1, de = MID + s * SPLITS.de * YD;
      if (Math.abs(y - MID) >= P.edgeY * YD) ay = s > 0 ? Math.max(y, de + P.edgeOut * YD) : Math.min(y, de - P.edgeOut * YD);
      deep = Math.max(x, T.bx != null ? T.bx : p.role === 'S' ? P.s : p.role === 'CB' ? P.cb : P.lb);
      set(p, deep, ay, { d: 5, y: ay, r: 6 });
      p.blitzShow = deep > P.show + 0.2 ? { x: los + Math.max(x, P.show) * YL, y: ay } : null;
      p.walked = !p.blitzShow;
    } else if (dis) {
      if (p.role === 'S') ay = p === sT ? fromTop(B.sY) : fromBot(B.sY);
      else if (p.role === 'CB') { const rr = p === cbT ? top[0] : bot[0]; ay = rr ? rr.y + Math.sign(MID - rr.y) * 0.8 * YD : y; }
      else ay = p === lbW ? MID - B.lbW * YD : p === lbS ? MID + B.lbW * YD : MID;
    }
    if (!T) {
      set(p, deep, ay, { d: 5, y, r: 6 });
      const sx = (BLITZ_DISGUISE.walk.showX[p.role === 'S' ? 's' : p.role === 'CB' ? 'cb' : 'lb']);
      p.blitzShow = dis ? { x: los + Math.min(deep, Math.max(x, sx)) * YL, y: ay + (y - ay) * BLITZ_DISGUISE.walk.show } : null;
      p.walked = !dis;
    }
    Object.assign(p, { blitz: true, edge: Math.abs(y - MID) > 3 * YD, side: Math.sign(y - MID) || 1,
                       rush: (p.role === 'LB' ? 9.0 : 9.5) * YD * rm(p, 'spd', 'speed') * defTraitK(p, 'rush') /* (Send Everybody II: your blitzers get home faster) */, rushV: deep > x ? BLITZ_DISGUISE.start * YD : 0, push: 1.0 * YD, shedAt: 99, shed: false, rbHit: false });
  };
  // strong side = the side with more receivers (top on a tie); SAM / WILL / SS / FS and the ends and tackles are named from it
  const strongTop = sides[0].recs.length >= sides[1].recs.length, sg = strongTop ? -1 : 1;
  const sam = strongTop ? lbW : lbS, will = strongTop ? lbS : lbW;
  let ssP = strongTop ? sT : sB, fsP = strongTop ? sB : sT;
  const carS = typeof pcrDbMe === 'function' && pcrDbMe(ssP);   // (a Career safety is never the one rolled into the box: he takes the deep safety's spot and the other safety rolls down)
  if (carS) { const t = ssP; ssP = fsP; fsP = t; }
  const deW = strongTop ? dl[3] : dl[0], dtW = strongTop ? dl[2] : dl[1];
  const strongY = n => strongTop ? fromTop(n) : fromBot(n), weakY = n => strongTop ? fromBot(n) : fromTop(n);
  const samY = MID + sg * 6.5 * YD, willY = MID - sg * 6.5 * YD;
  // three deep thirds (corners too unless they're in man) with the other safety in the middle
  const thirds = cbs => {
    if (cbs) { set(cbT, 7, top[0].y, { d: 15, y: fromTop(9), r: 9, deep: true }); set(cbB, 7, bot[0].y, { d: 15, y: fromBot(9), r: 9, deep: true }); }
    set(fsP, 13, MID, { d: 16, y: MID, r: 9, deep: true });
  };
  // man coverage with leverage to the inside (toward the free safety)
  const manOn = (p, r, x) => {
    set(p, x, r.y + Math.sign(MID - r.y) * 0.5 * YD, { d: 7, y: r.y, r: 7 });
    Object.assign(p, { man: r, jamTried: true, falseStepUntil: 0, passed: false });
  };
  // a lineman drops into a hook / flat: sits in the throwing lane (poor in coverage), never rushes
  const dropDE = (p, zone) => Object.assign(p, { dropZone: true, zone, man: null, lag: 0.26, react: 0.2, zoneTop: p.top * 0.95, pickTry: 0.4, reachZ: 44 * S, runRead: 0.3, cov: 0.8, covD: 1 });
  if (dcLive(coverage)) dcAlign(DEF_CALLS[coverage], { set, press, manOn, blitz, dropDE, top, bot });   // (DEF_CALLS: the table's jobs; the branches below = DCALL off / calls not on the table yet)
  else if (coverage === 'Cover 1 Press') {
    // both corners press the outside receivers; free safety alone deep, everyone else in zones underneath
    press(cbT, top[0]);
    press(cbB, bot[0]);
    set(sT, 13, MID, { d: 17, y: MID, r: 13, deep: true });
    set(sB, 7, fromBot(15), { d: 7, y: fromBot(12), r: 7 });
    set(lbW, 5, MID - 5 * YD, { d: 7, y: fromTop(14), r: 7 });
    set(lbM, 5, MID, { d: 9, y: MID, r: 7 });
    set(lbS, 5, MID + 5 * YD, { d: 8, y: MID + 6 * YD, r: 6 });
  } else if (coverage === GOAL_LINE) {
    // goal line (inside 3, QB under center): the two corners play out-wide jack zones (the flats at the pylons),
    // and everyone else - three backers and both safeties - blitzes the gaps with the four down linemen
    set(cbT, 2.5, top[0].y, { d: 3, y: fromTop(6), r: 5 });
    set(cbB, 2.5, bot[0].y, { d: 3, y: fromBot(6), r: 5 });
    blitz(lbW, 1, MID - 3 * YD);
    set(lbM, 3, MID, { d: 5, y: MID, r: 6 });   // the middle backer drops into the hole over the middle
    blitz(lbS, 1, MID + 3 * YD);
    blitz(sT, 1.5, MID - 6.5 * YD);
    blitz(sB, 1.5, MID + 6.5 * YD);
    for (const b of [lbW, lbS, sT, sB]) b.rush *= GOAL_LINE_D.rush;   // (short field: the rush has less room to build speed)
  } else if (coverage === COVER_0) {
    // Cover 0: the corners press the outside receivers, the rest of the secondary and backers lock man on everyone else
    // (nearest first, at most three), and whoever is left over comes with the line. No deep help at all.
    press(cbT, top[0]);
    press(cbB, bot[0]);
    const free = [sT, sB, lbW, lbM, lbS];
    for (const r of recs.filter(r => r !== top[0] && r !== bot[0]).slice(0, 3)) {
      free.sort((a, b) => Math.abs(a.y - r.y) - Math.abs(b.y - r.y));
      const d = free.shift();
      set(d, d.role === 'S' ? 4 : 3, r.y + Math.sign(MID - r.y) * 0.5 * YD, { d: 6, y: r.y, r: 6 });
      Object.assign(d, { man: r, jamTried: true, falseStepUntil: 0, passed: false });
    }
    free.forEach((d, i) => blitz(d, 1.5, MID + (i % 2 ? 1 : -1) * (1 + 2.5 * Math.floor(i / 2)) * YD));
  } else if (coverage === 'Cover 1 Blitz') {
    // Mike shoots the A gap (five rush); everyone else is man with outside leverage, the free safety alone over the top
    thirds(false);
    set(lbW, 5, MID - 5 * YD, { d: 7, y: fromTop(14), r: 7 }); set(lbS, 5, MID + 5 * YD, { d: 7, y: fromBot(14), r: 7 }); set(ssP, 7, strongY(14), { d: 7, y: MID, r: 7 });
    set(cbT, 7, top[0].y, { d: 8, y: top[0].y, r: 8 }); set(cbB, 7, bot[0].y, { d: 8, y: bot[0].y, r: 8 });
    manOn(cbT, top[0], 7); manOn(cbB, bot[0], 7);
    const free = [lbW, lbS, ssP];   // (corners funnel everything toward the FS; the backers and the strong safety take the rest, nearest first)
    for (const r of recs.filter(r => r !== top[0] && r !== bot[0]).slice(0, 3)) { free.sort((a, b) => Math.abs(a.y - r.y) - Math.abs(b.y - r.y)); const d = free.shift(); if (d) manOn(d, r, d.role === 'S' ? 5 : 4); }
    blitz(lbM, 1.5, MID + 0.6 * YD);
  } else if (coverage === 'Fire Zone') {
    // five rush (both tackles, the strong end, SAM, WILL); the weak end drops to the flat, MIKE to the middle hook, the strong safety to the strong flat-curl
    thirds(true);
    blitz(sam, 1, samY); blitz(will, 1, willY);
    set(lbM, 5, MID, { d: 9, y: MID, r: 7 });
    set(ssP, 6, strongY(14), { d: 6, y: strongY(9), r: 6 });
    dropDE(deW, { d: 4, y: weakY(9), r: 6 });
  } else if (coverage === 'Sim Pressure') {
    // four rush, but not the expected four: WILL comes off the weak edge while the weak end drops; seven in a Cover 3 shell behind it
    thirds(true);
    blitz(will, 1, willY);
    set(sam, 5, samY, { d: 9, y: strongY(6), r: 6 });
    set(lbM, 5, MID, { d: 9, y: MID, r: 6 });
    set(ssP, 6, strongY(14), { d: 6, y: strongY(9), r: 6 });
    dropDE(deW, { d: 4, y: weakY(9), r: 6 });
  } else if (coverage === 'Overload') {
    // strong-side overload: the weak tackle slants strong while the strong tackle, strong end, SAM and the strong safety all come; the weak end, WILL, MIKE drop
    thirds(true);
    dtW.y += (strongTop ? -1 : 1) * 1.2 * YD;
    blitz(sam, 1, samY); blitz(ssP, 1.5, strongY(7));
    set(will, 5, willY, { d: 9, y: weakY(6), r: 6 });
    set(lbM, 5, MID, { d: 9, y: MID, r: 6 });
    dropDE(deW, { d: 4, y: weakY(9), r: 6 });
  } else if (coverage === 'Corner Blitz') {
    // a corner comes off the edge; his safety rotates over the top to take his deep third
    const topSide = Math.random() < 0.5;
    const c = topSide ? cbT : cbB, oc = topSide ? cbB : cbT, ss = topSide ? sT : sB, fs = topSide ? sB : sT;
    const side = topSide ? top : bot;
    blitz(c, 1.5, side[side.length - 1].y + (topSide ? 1.5 : -1.5) * YD);
    set(oc, 7, (topSide ? bot : top)[0].y, { d: 15, y: topSide ? fromBot(9) : fromTop(9), r: 9, deep: true });
    set(ss, 11, topSide ? fromTop(12) : fromBot(12), { d: 15, y: topSide ? fromTop(9) : fromBot(9), r: 9, deep: true });
    set(fs, 13, MID, { d: 16, y: MID, r: 9, deep: true });
    set(lbW, 5, MID - 5 * YD, { d: 6, y: fromTop(10), r: 6 });
    set(lbM, 5, MID, { d: 9, y: MID, r: 7 });
    set(lbS, 5, MID + 5 * YD, { d: 6, y: fromBot(10), r: 6 });
  } else if (coverage === 'Edge Blitz') {
    // both outside backers walk up on the edges and come; fire zone behind them
    // (behind it, the corners squat in the flats the backers left and the safeties split the deep halves)
    blitz(lbW, 1, MID - 6.5 * YD);
    blitz(lbS, 1, MID + 6.5 * YD);
    set(cbT, 1.5, top[0].y + 0.8 * YD, { d: 5, y: fromTop(9), r: 6 });
    set(cbB, 1.5, bot[0].y - 0.8 * YD, { d: 5, y: fromBot(9), r: 6 });
    set(sT, 12, fromTop(17), { d: 16, y: fromTop(14), r: 11, deep: true });
    set(sB, 12, fromBot(17), { d: 16, y: fromBot(14), r: 11, deep: true });
    set(lbM, 5, MID, { d: 9, y: MID, r: 8 });
  } else if (coverage === 'Cover 2') {
    set(cbT, 1.5, top[0].y + 0.8 * YD, { d: 5, y: fromTop(9), r: 6 });
    set(cbB, 1.5, bot[0].y - 0.8 * YD, { d: 5, y: fromBot(9), r: 6 });
    set(sT, 12, fromTop(17), { d: 16, y: fromTop(14), r: 11, deep: true });
    set(sB, 12, fromBot(17), { d: 16, y: fromBot(14), r: 11, deep: true });
    set(lbW, 5, MID - 5 * YD, { d: 9, y: fromTop(18), r: 6 });
    set(lbM, 5, MID, { d: 10, y: MID, r: 6 });
    set(lbS, 5, MID + 5 * YD, { d: 9, y: fromBot(18), r: 6 });
  } else if (coverage === 'Cover 3') {
    const rotTop = formation.startsWith('3x1') ? top.length >= 3 : Math.random() < 0.5;
    const ss = rotTop ? sT : sB, fs = rotTop ? sB : sT;
    set(cbT, 7, top[0].y, { d: 15, y: fromTop(9), r: 9, deep: true });
    set(cbB, 7, bot[0].y, { d: 15, y: fromBot(9), r: 9, deep: true });
    set(fs, 13, MID, { d: 16, y: MID, r: 9, deep: true });
    set(ss, 7, rotTop ? fromTop(14) : fromBot(14), { d: 6, y: rotTop ? fromTop(9) : fromBot(9), r: 6 });
    set(lbW, 5, MID - 5 * YD, rotTop ? { d: 9, y: MID - 6 * YD, r: 6 } : { d: 6, y: fromTop(9), r: 6 });
    set(lbM, 5, MID, { d: 9, y: rotTop ? MID + 6 * YD : MID - 6 * YD, r: 6 });
    set(lbS, 5, MID + 5 * YD, rotTop ? { d: 6, y: fromBot(9), r: 6 } : { d: 9, y: MID + 6 * YD, r: 6 });
  } else {
    set(cbT, 7, top[0].y, { d: 14, y: fromTop(8), r: 7, deep: true });
    set(cbB, 7, bot[0].y, { d: 14, y: fromBot(8), r: 7, deep: true });
    set(sT, 10, fromTop(18), { d: 14, y: fromTop(20), r: 7, deep: true });
    set(sB, 10, fromBot(18), { d: 14, y: fromBot(20), r: 7, deep: true });
    set(lbW, 5, MID - 5 * YD, { d: 6, y: fromTop(13), r: 6 });
    set(lbM, 5, MID, { d: 8, y: MID, r: 6 });
    set(lbS, 5, MID + 5 * YD, { d: 6, y: fromBot(13), r: 6 });
  }
  // (Defensive Logic PDF: a blitz is mostly paired with man coverage and one deep safety, not with empty zones) the other blitz calls
  // turn into man behind the rush most of the time: a free safety over the top, everyone else locked on the nearest receiver
  if (!tut && !dcLive(coverage) && BLITZ_COVERAGES.includes(coverage) && coverage !== 'Cover 1 Blitz' && Math.random() < BLITZ_MAN) {   // (DEF_CALLS: the table already says what plays behind the rush)
    const live = back7.filter(d => !d.blitz && !d.man);
    const fs = live.find(d => d === fsP) || live.find(d => d.role === 'S');
    if (fs) {
      set(fs, 13, MID, { d: 16, y: MID, r: 9, deep: true });
      const rest = live.filter(d => d !== fs);
      for (const r of [...recs].sort((a, b) => Math.abs(b.y - MID) - Math.abs(a.y - MID))) {
        rest.sort((a, b) => (Math.abs(a.y - r.y) - (a.role === 'CB' ? 3 * YD : 0)) - (Math.abs(b.y - r.y) - (b.role === 'CB' ? 3 * YD : 0)));   // (corners take the outside men)
        const d = rest.shift();
        if (d) manOn(d, r, d.role === 'CB' ? 7 : d.role === 'S' ? 5 : 4);
      }
    }
  }
  // one backer left in a zone with everyone else on a man, rushing or deep: he takes the middle hook, not the outside backer's zone
  bookJobsLive({ set, manOn, blitz });   // (your DC's pencilled jobs, when you play defense)
  rotateToOpen(set);
  // (any position: a lone corner or safety left in an outside zone takes the middle too; checked after the rotation, which can leave one)
  const zoners = back7.filter(d => !d.blitz && !d.man && d.zone && !d.zone.deep);
  if (!tut && zoners.length === 1 && Math.abs(zoners[0].zone.y - MID) > 2 * YD) { const z = zoners[0]; z.zone = { d: z.role === 'LB' ? 9 : 8, y: MID, r: 7 }; z.y = MID; }
  // the red zone: little room behind them, so only one man (the one nearest the middle) stays a deep zone, the zones are
  // no deeper than the field is long, and they all crowd toward the middle of the field
  if (redZone() && !kickoffPlay) {
    const room = (FIELD - los) / YL;
    back7.filter(d => d.zone && d.zone.deep && !d.blitz && !d.man).sort((a, b) => Math.abs(a.zone.y - MID) - Math.abs(b.zone.y - MID)).slice(1).forEach(d => { d.zone.deep = false; });
    for (const d of back7) if (d.zone && !d.blitz && !d.man) {
      d.zone.d = Math.min(d.zone.d, Math.max(4, room - 1.5));
      d.zone.y = MID + (d.zone.y - MID) * REDZONE_D.middle;
    }
  }
  // the linebackers' zones sit a few yards closer to the line (more in the red zone)
  for (const d of [lbW, lbM, lbS]) if (d.zone && !d.blitz && !d.man) d.zone.d = Math.max(LB_ZONE.min, d.zone.d - LB_ZONE.up - (redZone() && !kickoffPlay ? LB_ZONE.redzone : 0) - (tut ? 0 : LB_ZONE.runs * dcAdapt() * Math.min(1, runHeat() / RUN_STREAK.max)));   // (a sharp DC creeps them up after run after run)
  // red zone: the deep zone goes behind the underneath ones instead of on top of them (as deep as the end zone allows, smaller if it must be)
  if (redZone() && !kickoffPlay) {
    const deep = back7.find(d => d.zone && d.zone.deep && !d.blitz && !d.man);
    if (deep) {
      const z = deep.zone, back = (FIELD + ENDZONE - los) / YL - RZ_DEEP.edge;   // (the end line, in yards from the line of scrimmage)
      const under = back7.filter(d => d !== deep && d.zone && !d.blitz && !d.man);
      const clear = () => under.every(u => Math.hypot((z.d - u.zone.d) * YL, (z.y - u.zone.y) / 0.6) >= (z.r + u.zone.r + RZ_DEEP.gap) * YD);   // (the zones are drawn 0.6 as tall as wide)
      for (let r = z.r; r >= RZ_DEEP.minR; r -= 0.5) { z.r = r; z.d = Math.max(z.d, back - r * YD / YL); if (clear()) break; }
    }
  }
  // keyed on the QB running it: an off-ball linebacker spies him (mirrors him from QB_RUN_STREAK.spyDepth yd off the line)
  // (and against a QB who can run, a linebacker spies him most snaps from the start)
  for (const d of back7) d.spy = false;
  const spyOdds = QB_SPY.base + (rz(qb, 'spd') >= QB_SPY.speed ? QB_SPY.mobile : 0) + qbHeat() * QB_SPY.heat + (shortToGo() ? QB_SPY.short : 0);   // (short yardage: they know he can sneak / scramble for it)
  if (!tut && Math.random() < spyOdds) { const s = [lbM, lbW, lbS].find(d => !d.blitz && !d.man); if (s) s.spy = true; }
  // a man whose receiver stays in to block has nobody to cover: he comes on the blitz, or spies the QB (only one spy at a time)
  if (!tut && !kickoffPlay && patMode === null) {
    for (const r of [...recs, rb]) {
      if (!(r === rb ? r.passBlock : r.teBlock)) continue;
      const d = back7.find(x => x.man === r && !x.blitz && !x.spy);
      if (!d) continue;
      if (!back7.some(x => x.spy) && d.role === 'LB' && Math.random() < BLOCKER_MAN.spy) d.spy = true;
      else if (back7.filter(x => x.blitz).length < BLOCKER_MAN.maxBlitz) blitz(d, 1.5, Math.max(MID - 6.5 * YD, Math.min(MID + 6.5 * YD, d.y)));
    }
  }
  // short yardage: the linebackers creep up into the box, ready for the run
  // ...and the corners / safeties cheat up to take away the short pass
  if (!tut && shortToGo()) {
    for (const d of [lbW, lbM, lbS]) if (!d.blitz && !d.man) d.x = Math.min(d.x, los + SHORT_YARDAGE.lbDepth * YL);
    for (const d of [cbT, cbB]) if (!d.blitz && !d.man) d.x = Math.min(d.x, los + SHORT_YARDAGE.cbDepth * YL);
    for (const d of [sT, sB]) if (!d.blitz && !d.man) d.x = Math.min(d.x, los + SHORT_YARDAGE.sDepth * YL);
  }
  // spacing: no two zone landmarks (or pre-snap spots) of the same level stacked on top of each other: pushed apart across the field
  if (!tut && !kickoffPlay && (coverage !== GOAL_LINE || dcLive(coverage))) {
    const tb = dcLive(coverage), zs = back7.filter(d => d.zone && (tb || (!d.blitz && !d.man)));   // (DEF_CALLS: blitzers and man men join the spot half; blitzers are never pushed off their lane)   // (DEF_CALLS: blitzers join the spot half, never pushed off their lane)
    for (let it = 0; it < DEF_SPACE.iters; it++) for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) {
      const a = zs[i], b = zs[j];
      if ((a.spy || b.spy) && !a.blitz && !b.blitz) continue;   // (a spy only steps off a blitzer's spot: his own job is the QB)
      if ((a.man || b.man) && !a.blitz && !b.blitz) {   // (man men: spots only, never their man's landmark)
        if (Math.abs(a.x - b.x) < DEF_SPACE.pos * YL && Math.abs(a.y - b.y) < DEF_SPACE.pos * YD) { const s = b.y >= a.y ? 1 : -1, push = (DEF_SPACE.pos * YD - Math.abs(b.y - a.y)) / 2; a.y = Math.max(Y_MIN + YD, a.y - s * push); b.y = Math.min(Y_MAX - YD, b.y + s * push); }
        continue;
      }
      if (a.blitz || b.blitz) {
        if (a.blitz && b.blitz) {   // (two blitzers on one lane: the one farther out moves out to his own gap)
          if (Math.abs(a.y - b.y) < BLITZ_PRE.gap * YD && Math.abs(a.x - b.x) < DEF_SPACE.pos * YL) { const o = Math.abs(a.y - MID) >= Math.abs(b.y - MID) ? a : b, k = o === a ? b : a, s = Math.sign(o.y - MID) || (o.y >= k.y ? 1 : -1); o.y = k.y + s * BLITZ_PRE.gap * YD; o.zone = { ...o.zone, y: o.y }; if (o.blitzShow) o.blitzShow.y = o.y; }
          continue;
        }
        const f = a.blitz ? b : a, o = a.blitz ? a : b;
        if (Math.abs(f.x - o.x) < BLITZ_PRE.behind * YL && Math.abs(f.y - o.y) < BLITZ_PRE.gap * YD) { if (f.man) f.y = o.y + (f.man.y >= o.y ? 1 : -1) * BLITZ_PRE.gap * YD; else { const s = Math.sign((f.zone ? f.zone.y : MID) - o.y) || Math.sign(MID - o.y) || 1; f.y = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, o.y + s * BLITZ_PRE.gap * YD)); } }   // (a man defender steps toward his man, a zone man slides across toward his landmark: never a stack 2 yd behind the blitzer)
        continue;
      }
      if (!!a.zone.deep === !!b.zone.deep && Math.abs(a.zone.d - b.zone.d) < DEF_SPACE.depth) {
        const gap = DEF_SPACE.zone * YD, dy = b.zone.y - a.zone.y;
        if (Math.abs(dy) < gap) { const s = dy >= 0 ? 1 : -1, push = (gap - Math.abs(dy)) / 2; a.zone = { ...a.zone, y: Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, a.zone.y - s * push)) }; b.zone = { ...b.zone, y: Math.max(Y_MIN + 2 * YD, Math.min(Y_MAX - 2 * YD, b.zone.y + s * push)) }; }
      }
      if (Math.abs(a.x - b.x) < DEF_SPACE.pos * YL && Math.abs(a.y - b.y) < DEF_SPACE.pos * YD) { const s = b.y >= a.y ? 1 : -1, push = (DEF_SPACE.pos * YD - Math.abs(b.y - a.y)) / 2; a.y = Math.max(Y_MIN + YD, a.y - s * push); b.y = Math.min(Y_MAX - YD, b.y + s * push); }
    }
    for (const f of zs) if (!f.blitz && !f.man) for (const o of zs) if (o.blitz && Math.abs(f.x - o.x) < ALIGN_TIGHT.x * YL && Math.abs(f.y - o.y) < ALIGN_TIGHT.y * YD) {   // (a zone man between two blitzers can be slid from one onto the other: the nearest clear spot)
      f.y = alignFreeY(f, Math.sign((f.zone ? f.zone.y : MID) - o.y) || 1); break;
    }
  }
  gapShade();   // (the spacing pass above may have nudged a gap backer off his gap)
  if (dcLive(coverage)) { dcDisguise(); dcZoneRd(); }   // (DEF_CALLS: the pre-snap look,; zone depth sizes)
  if (dcLive(coverage)) for (const d of back7) if (d.man && !d.blitz && d.x > los + BLITZ_PRE.manX * YL) d.x = los + BLITZ_PRE.manX * YL;   // (a man defender's shown depth is capped: a two-high show never leaves him 12 yd off his man)
}

// --- defensive calls: lining up from the table (DEF_CALLS in 01; dead ball only)
const DC_ROLES = ['cbS', 'cbW', 'ss', 'fs', 'sam', 'mike', 'will'], DC_TAKEN = [];
function dcAlign(C, H) {
  const { set, press, manOn, blitz, dropDE, top, bot } = H;
  const D = v => v >= 90 ? Math.max(1, Math.min(DCALL.sit.zMax, (FIELD - los) / YL + v - 100)) : v, X = v => v >= 90 ? Math.min(D(v), DCALL.sit.xMax) : v;   // (90+ = from the goal line, 100 = on it)
  // strength: more receivers, then the tight end's side, then the wide side (the ball's far side)
  const te = r => r.isTE ? 1 : 0, tT = top.reduce((s, r) => s + te(r), 0), tB = bot.reduce((s, r) => s + te(r), 0);
  let sTop = top.length !== bot.length ? top.length > bot.length : tT !== tB ? tT > tB : (ball ? ball.y : MID) >= MID;
  const Mm = game.dcMem;   // (once the protection has shown which way it turns, pressure calls come from the other side)
  if (C.blitz && Mm && game.quarter >= 2 && Math.abs(Mm.slide) >= DCALL.dis.memMin) sTop = Mm.slide > 0;
  const sg = sTop ? -1 : 1, man = { cbS: sTop ? cbT : cbB, cbW: sTop ? cbB : cbT, ss: sTop ? sT : sB, fs: sTop ? sB : sT, sam: sTop ? lbW : lbS, mike: lbM, will: sTop ? lbS : lbW };
  DCS.rm = man;   // (the binder's pencilled jobs read the same roles: bookJobsLive)
  const sideOf = k => k === 'mike' || k === 'cbS' || k === 'ss' || k === 'sam' ? sg : -sg;
  const best = recs.reduce((b, r) => !b || rz(r, 'ctc') + rz(r, 'spd') > rz(b, 'ctc') + rz(b, 'spd') ? r : b, null);
  const Y = (v, s) => {
    if (typeof v === 'number') return s < 0 ? fromTop(v) : fromBot(v);
    if (v === 'm') return MID;
    if (Array.isArray(v)) return MID + s * v[1] * YD;
    const L = s < 0 ? top : bot;
    if (v === 'r1') return L[0] ? L[0].y : MID + s * 9 * YD;
    if (v === 'r1o') return L[0] ? L[0].y + s * YD : MID + s * 10 * YD;
    if (v === 'r2') return L[1] ? L[1].y : MID + s * 6 * YD;
    if (v === 'r3') return L[2] ? L[2].y : MID + s * 4 * YD;
    if (v === 'ap') return L[1] ? (L[1].y + MID + s * DCALL.apex * YD) / 2 : MID + s * 5 * YD;
    if (v === 'best') return best ? best.y : MID;
    return MID;
  };
  DC_TAKEN.length = 0; for (const p of back7) p.peel = false;
  const pickT = (tg, k) => {   // the receiver a man job means ('a|b' = first one there and free)
    const s = sideOf(k), L = s < 0 ? top : bot, p = man[k];
    for (const t of tg.split('|')) {
      let r = null;
      if (t === 'r1') r = L[0]; else if (t === 'r2') r = L[1]; else if (t === 'r3') r = L[2]; else if (t === 'best') r = best;
      else if (t === 'te') r = recs.find(x => x.isTE && !DC_TAKEN.includes(x)) || null;
      else if (t === 'any') { let bd = 1e9; for (const x of recs) if (!DC_TAKEN.includes(x) && Math.abs(x.y - p.y) < bd) { bd = Math.abs(x.y - p.y); r = x; } }
      if (r && !DC_TAKEN.includes(r)) return r;
    }
    return null;
  };
  // pass 1: zones, blitzes and named men; pass 2: 'any' men (nearest free receiver, after everyone else has his)
  for (let pass = 0; pass < 2; pass++) for (const k of DC_ROLES) {
    const J = C.j[k], p = man[k], s = sideOf(k);
    if (!J || (J[0] === 'm' && J[1].startsWith('any')) !== (pass === 1)) continue;
    if (J[0] === 'z') set(p, Math.min(X(J[1]), X(J[3])), Y(J[2], s), { d: D(J[3]), y: Y(J[4], s), r: J[5], deep: !!J[6] });
    else if (J[0] === 'b') { blitz(p, J[1], Y(J[2], s)); p.peel = J[3] === 'peel'; p.peeled = false; if (C.noTell) p.blitzShow = null; }
    else if (J[0] === 'o') { const y = Y('best', s); set(p, 12, y, { d: 15, y, r: 8, deep: true }); }
    else {
      const r = pickT(J[1], k);
      if (r) { DC_TAKEN.push(r); if (J[0] === 'p') press(p, r); else manOn(p, r, J[2]); }
      else if (J[3] === 'b') blitz(p, 1.5, MID + s * 2 * YD);
      else { const y = Y(['m', 4], s); set(p, 5, y, { d: 8, y, r: 6 }); }   // (nobody left: a hook)
    }
  }
  // the front: heavy sets (two tight ends or three or fewer wide) squeeze the backers in and bring a down safety into the box; trips bump the mike over
  const heavy = recs.filter(r => r.isTE).length >= 2 || recs.length <= 3, Hv = DCALL.heavy;
  for (const p of [lbW, lbM, lbS]) if (heavy && p.zone && !p.blitz && !p.man && !p.zone.deep) { p.x = Math.max(los + 3 * YL, p.x - Hv.lbUp * YL); p.y = MID + (p.y - MID) * Hv.lbIn; }
  if (heavy && man.ss.zone && !man.ss.zone.deep && !man.ss.blitz && !man.ss.man) { man.ss.x = los + Hv.boxX * YL; man.ss.y = MID + sg * Hv.boxY * YD; }
  if ((sTop ? top : bot).length >= 3 && lbM.zone && !lbM.blitz && !lbM.man && !lbM.zone.deep) { lbM.y += sg * DCALL.trips * YD; lbM.zone = { ...lbM.zone, y: lbM.zone.y + sg * DCALL.trips * YD }; }
  const BX = DCALL.box;   // (the backers' landmarks from the research table: the mike shades to the strength, base zone backers stand level)
  const zb = p => p && p.zone && !p.blitz && !p.man && !p.zone.deep;
    if (zb(lbM)) lbM.y += sg * BX.mikeS * YD;
    if (!C.blitz) { const L3 = [lbW, lbM, lbS].filter(zb); if (L3.length >= 2) { let m = 0; for (const p of L3) m += (p.x - los) / YL; m /= L3.length;
      const dep = heavy ? Math.max(3, Math.min(BX.depth[1], m)) : Math.max(BX.depth[0], Math.min(BX.depth[1], m)); for (const p of L3) p.x = los + dep * YL; } }
  // situations: a dropping end, the goal line's shorter rush, the two-minute drill's sidelines, third and long's drops to the sticks
  const SS = DCALL.sit, sit = DCS.sit;
  if (C.drop) dropDE(sTop === !C.dropS ? dl[3] : dl[0], { d: D(C.drop[0]), y: Y(C.drop[1], C.dropS ? sg : -sg), r: C.drop[2] });
  // the front adjusts to the call (table flags): mugged A gaps widen the tackles, the line slants away from an overload, the end away from a one-side blitz keeps contain
  const F = BLITZ_PRE.front;
  if (C.front === 'wide') { dl[1].y -= F.wide * YD; dl[2].y += F.wide * YD; }
  if (C.slant) { dl[1].y -= sg * C.slant * YD; dl[2].y -= sg * C.slant * YD; }
  if (C.blitz) { let bs = 0, n = 0; for (const p of back7) if (p.blitz) { bs += Math.sign(p.zone.y - MID); n++; } if (n && Math.abs(bs) === n) { const e = bs > 0 ? dl[0] : dl[3]; if (!e.dropZone) e.y += -Math.sign(bs) * F.contain * YD; } }
  if (C.read) {   // mug read-out: the center turns away from the back, so the backer on the far side from him drops into the low hole
    const far = [lbM, man.will].find(p => p.blitz && Math.sign(p.y - MID) !== Math.sign((rb ? rb.y : MID) - MID));
    if (far) { const y = far.y; set(far, 1.5, y, { d: 5, y: MID, r: 6 }); far.peel = false; }
  }
  if (coverage === GOAL_LINE) for (const p of back7) if (p.blitz) p.rush *= GOAL_LINE_D.rush;
  for (const p of back7) if (p.zone && !p.zone.deep && !p.blitz && !p.man) {
    const o = p.zone.y - MID;
    if (sit === 'two' && Math.abs(o) > 8 * YD) p.zone = { ...p.zone, y: p.zone.y + Math.sign(o) * SS.side * YD };
    if (sit === 'tl') p.zone = { ...p.zone, d: Math.min(SS.sticks, Math.max(p.zone.d, (Math.min(lineToGain, FIELD) - los) / YL + 1)) };
  }
  dcFits(C);   // (force / alley / cutback by side)
  dcGaps();   // (POS_RULES.gap: one interior gap per lineman / box backer)
  // nobody lines up perfectly: a little slop by coverage rating (the zone landmark is still right)
  const N = DCALL.neat;
  for (const p of back7) { const e = N.yd * Math.max(N.min, 1 - N.k * rz(p, 'cov')); p.x = Math.max(los + 0.8 * YL, p.x + (Math.random() * 2 - 1) * 0.5 * e * YL); p.y += (Math.random() * 2 - 1) * e * YD; if (p.blitz && p.zone) p.y = Math.max(p.zone.y - BLITZ_PRE.slop * YD, Math.min(p.zone.y + BLITZ_PRE.slop * YD, p.y)); }   // (a blitzer's slop stays over his lane)
}

// --- run fits by call (prompt 2 phase 5): per side, who forces (keeps the run inside, or spills it with an inside wrong-arm), who fills the alley inside him,
// and who stays home for the cutback when the run goes away. Kinds: 'CB' / 'S' / 'LB' (outermost on that side) / 'flat' (outermost non-deep man not a corner) /
// 'deep' (a deep safety: his side's, else the middle one). From C.run, else DC_FIT by the call's shell. Played in pursueMove (dcFitAim).
const DC_FIT = { c2: { F: 'CB', A: 'S', C: 'LB', spill: false }, c3: { F: 'flat', A: 'deep', C: 'LB', spill: true }, c4: { F: 'LB', A: 'S', C: 'S', spill: false },
                 c1: { F: 'flat', A: 'deep', C: 'LB', spill: true }, c0: { F: 'flat', A: 'LB', C: 'LB', spill: true } };
// --- gap ownership (v0.78, POS_RULES.gap): set once at the alignment. GAP.ol = the offensive line low y to high, gapY(g) = that gap's centre now (it moves with the line).
// Linemen take the gap they sit on, blitzers the gap they rush, box backers the open gaps inside-out, the down safety (else the alley man) the last interior one.
const GAP = { ol: [], pullAt: -1, pullDir: 0, n: 0 };
function gapY(g) {
  const O = GAP.ol, G = POS_RULES.gap; if (O.length < 5) return MID;
  return g === 3 ? (O[1].y + O[2].y) / 2 : g === 4 ? (O[2].y + O[3].y) / 2 : g === 2 ? (O[0].y + O[1].y) / 2 : g === 5 ? (O[3].y + O[4].y) / 2
    : g === 1 ? O[0].y - G.cOut * YD : g === 6 ? O[4].y + G.cOut * YD : g === 0 ? O[0].y - G.dOut * YD : O[4].y + G.dOut * YD;
}
function dcGaps() {
  for (const d of dl) { d.gap = -1; d.gapGo = false; } for (const d of back7) { d.gap = -1; d.gapGo = false; }
  GAP.pullAt = -1; GAP.pullDir = 0;
  if (typeof CO === 'undefined' || !dfxLive() || !ols || ols.length < 5) { GAP.ol.length = 0; return; }   // (load-safe: reset() runs before 15 defines CO)
  GAP.ol = ols.slice().sort((a, b) => a.y - b.y);
  const own = [null, null, null, null, null, null, null, null], near = (d, lo, hi) => { let b = -1, bd = 1e9; for (let g = lo; g <= hi; g++) { if (own[g]) continue; const q = Math.abs(gapY(g) - d.y); if (q < bd) { bd = q; b = g; } } return b; };
  for (const d of dl) { const g = near(d, 1, 6); if (g >= 0) { own[g] = d; d.gap = g; } }   // (the gap he is shaded on)
  for (const d of back7) if (d.blitz) { const g = near(d, 0, 7); if (g >= 0) { own[g] = d; d.gap = g; } }   // (a blitzer owns the gap he rushes)
  const box = d => !d.blitz && !d.man && d.role === 'LB' && !(d.zone && d.zone.deep) && !d.fitF && !d.fitA && d.gap < 0;
  for (let tier = 0; tier < 2; tier++) for (;;) {   // (open gaps inside-out: between the tackles first, then C; each time the closest open gap / free box backer pair)
    let b = null, bg = -1, bd = POS_RULES.gap.reach * YD;
    for (let g = tier ? 1 : 2; g <= (tier ? 6 : 5); g++) { if (own[g] || (tier && g > 1 && g < 6)) continue; const gy = gapY(g); for (const d of back7) if (box(d)) { const q = Math.abs(gy - d.y); if (q < bd) { bd = q; b = d; bg = g; } } }
    if (!b) break; own[bg] = b; b.gap = bg;
  }
  for (const g of [3, 4, 2, 5]) {   // (one gap short: the down safety, else the alley man)
    if (own[g]) continue; let b = null, bd = 1e9;
    for (const d of back7) if (d.gap < 0 && !d.blitz && !d.man && d.role === 'S' && !(d.zone && d.zone.deep)) { const q = Math.abs(gapY(g) - d.y); if (q < bd) { bd = q; b = d; } }
    if (!b) for (const d of back7) if (d.gap < 0 && d.fitA && !d.man) {   /* (a man defender never takes a gap: his job is his man) */ const q = Math.abs(gapY(g) - d.y); if (q < bd) { bd = q; b = d; } }
    if (b && bd < POS_RULES.gap.reachS * YD) { own[g] = b; b.gap = g; }   // (never a man from across the field)
  }
  gapShade();
}
// the nearest spot across (side s first, ALIGN_TIGHT.step yd steps) where no other back-seven man is within ALIGN_TIGHT; none = where he is
function alignFreeY(o, s, y0 = o.y) {
  const T = ALIGN_TIGHT, clear = y => { if (y < Y_MIN + YD || y > Y_MAX - YD) return false; for (const q of back7) if (q !== o && Math.abs(q.x - o.x) < T.x * YL && Math.abs(q.y - y) < T.y * YD) return false; return true; };
  if (clear(y0)) return y0;
  for (let k = 1; k <= T.tries; k++) for (const w of [s, -s]) { const y = y0 + w * k * T.step * YD; if (clear(y)) return y; }
  return y0;
}
function gapShade() {   // (a gap backer stacks over his gap; anyone else on top of him moves off, ALIGN_TIGHT)
  if (!GAP.ol.length) return;
  for (const d of back7) if (d.gap >= 0 && !d.blitz) {
    const ny = d.y + (gapY(d.gap) - d.y) * POS_RULES.gap.shade;
    let fixed = false; for (const o of back7) if (o !== d && (o.blitz || o.gap >= 0) && Math.abs(o.x - d.x) < ALIGN_TIGHT.x * YL && Math.abs(o.y - ny) < ALIGN_TIGHT.y * YD) { fixed = true; break; }
    d.y = fixed ? alignFreeY(d, Math.sign(d.y - ny) || 1, ny) : ny;   // (a blitzer / another gap backer there: as close to his gap as stays clear)
    for (const o of back7) if (o !== d && !o.blitz && !o.man && !(o.gap >= 0) && Math.abs(o.x - d.x) < ALIGN_TIGHT.x * YL && Math.abs(o.y - d.y) < ALIGN_TIGHT.y * YD) {   // (a man with no gap job right on top of him slides across, his zone landmark kept)
      const s = Math.sign(o.y - d.y) || Math.sign((o.zone ? o.zone.y : MID) - d.y) || 1;
      o.y = alignFreeY(o, s);
    }
  }
}
function dcFits(C) {
  const R = C.run || DC_FIT[C.sk] || DC_FIT.c3;
  DCS.spill = !!R.spill;
  for (const d of back7) { d.fitF = false; d.fitA = false; d.fitC = false; d.fitS = Math.sign(d.y - MID) || 1; }
  const pickOf = (kind, s, not) => {
    let b = null, bo = -1;
    for (const d of back7) {
      if (d.blitz || d === not || d.fitF || d.fitA) continue;
      const deepOK = d.zone && d.zone.deep, side = d.fitS === s;
      const ok = kind === 'CB' ? d.role === 'CB' && side : kind === 'S' ? d.role === 'S' && side : kind === 'LB' ? d.role === 'LB' && side
               : kind === 'flat' ? d.role !== 'CB' && !deepOK && side : kind === 'deep' ? d.role === 'S' && deepOK : false;
      if (!ok) continue;
      const o = kind === 'deep' ? (side ? 2 : 1) * YD * 30 - Math.abs(d.y - MID) : Math.abs(d.y - MID);   // (outermost; a deep man prefers his own side)
      if (o > bo) { bo = o; b = d; }
    }
    return b;
  };
  for (const s of [-1, 1]) {
    const f = pickOf(R.F, s, null); if (f) { f.fitF = true; f.fitS = s; }   // (fitS = the side he serves: a middle deep man can alley to either)
    const a = pickOf(R.A, s, f); if (a) { a.fitA = true; a.fitS = s; }
  }
  for (const s of [-1, 1]) { let c = null, bo = 1e9; for (const d of back7) if (!d.blitz && !d.fitF && !d.fitA && !d.fitC && d.fitS === s && (R.C === 'S' ? d.role === 'S' : d.role === 'LB') && Math.abs(d.y - MID) < bo) { bo = Math.abs(d.y - MID); c = d; } if (c) c.fitC = true; }
}

// a blitzer with a peel (DEF_CALLS 'peel') turns and runs with the back once the back has leaked out on his side; true = he left the rush
function dcLaneFree(r) {   // (no blocker within 1.2 yd of the line from him to the QB)
  const ax = r.x, ay = r.y, bx = qb.x - ax, by = qb.y - ay, l2 = bx * bx + by * by || 1, R = 1.2 * YD;
  const chk = o => { if (!o || o === qb || o.team !== 'off') return false; const u = ((o.x - ax) * bx + (o.y - ay) * by) / l2; if (u <= 0 || u >= 1) return false; return Math.hypot(o.x - ax - u * bx, o.y - ay - u * by) < R; };
  for (let i = 0; i < ols.length; i++) if (chk(ols[i])) return false;
  for (let i = 0; i < recs.length; i++) if (chk(recs[i])) return false;
  return !chk(rb);
}
function dcPeel(r) {
  if (r.peeled || !rb || !rb.route || rb.protect || (state !== 'drop' && state !== 'pocket')) return false;
  { const dq = Math.hypot(r.x - qb.x, r.y - qb.y);   // (never peels once he is on the QB: inside qbYd, or a free lane to him inside laneYd)
    if (dq < DCALL.peel.qbYd * YD || (dq < DCALL.peel.laneYd * YD && dcLaneFree(r))) return false; }
  if (dfxLive()) {   // (POS_RULES: a snap read only: the back releasing to his side early is taken from in front; after the window or across the line he rushes for good)
    if (clock > DCALL.peel.t * (1 + POS_RULES.peel.late * (1 - 2 * prSkill(r))) || r.x < los) { r.peel = false; return false; }
    const s = Math.sign(r.y - qb.y) || 1;
    if (Math.abs(rb.y - r.y) > DCALL.peel.yd * YD || ((rb.y - qb.y) * s <= 0 && rb.vy * s <= 0)) return false;
  } else if (rb.x < los + DCALL.peel.depth * YL || Math.abs(rb.y - r.y) > DCALL.peel.yd * YD) return false;
  r.peeled = true; r.peel = false; r.blitz = false; r.blitzShow = null; r.shed = false;
  Object.assign(r, { man: rb, zone: { d: 5, y: rb.y, r: 6 }, jamTried: true, falseStepUntil: 0, passed: false });
  return true;
}

// --- disguises and bluffs (prompt 2 phase 4): only the PRE-SNAP spots change (zones / men / rushes stay the call's), so at the snap everyone goes
// where the call really sends him. dsgFake = shows a blitz he won't run (the QB's read and arrows can bite), dsgHide = a real blitzer with no tell.
function dcDisguise() {
  const X = DCALL.dis, M = dcMem(), early = game.quarter === 1 && M.shows < X.learnMax;
  for (const d of back7) { d.dsgFake = false; d.dsgHide = false; }
  const sk = z => Math.max(0.3, Math.min(1.5, 1 + X.rateK * rz(z, 'cov')));   // (sharper men disguise more)
  // same shell, different coverage: one deep safety shows two high, two deep show one high (he rotates at the snap)
  const deep = [sT, sB].filter(s => s.zone && s.zone.deep && !s.blitz), live = [sT, sB].filter(s => !s.blitz);
  if (live.length === 2 && Math.random() < X.shell * (sk(sT) + sk(sB)) / 2) {
    if (deep.length === 1) for (const s of live) { s.x = los + X.twoX * YL; s.y = s === sT ? fromTop(X.twoY) : fromBot(X.twoY); }
    else if (deep.length === 2) { const dn = Math.random() < 0.5 ? sT : sB, up = dn === sT ? sB : sT; dn.x = los + X.downX * YL; dn.y = dn === sT ? fromTop(X.downY) : fromBot(X.downY); up.x = los + X.oneX * YL; up.y = MID; }
  }
  const blz = back7.filter(d => d.blitz), lbs = [lbW, lbM, lbS].filter(d => !d.blitz && !d.man && d.zone && !d.zone.deep);
  const fake = d => { d.dsgFake = true; if (!tut) { d.bwGx = los + X.showX * YL; d.bwGy = MID + (Math.sign(d.y - MID) || 1) * X.gapY * YD; return; } d.x = los + X.showX * YL; d.y = MID + (Math.sign(d.y - MID) || 1) * X.gapY * YD; };
  if (!blz.length) {   // show blitz and drop out (more of it early: learning how they protect)
    if (lbs.length && Math.random() < X.show * (early ? X.learnK : 1) * sk(lbs[0])) { fake(lbs[Math.floor(Math.random() * lbs.length)]); if (early) M.shows++; }
  } else {
    if (!(!tut) && Math.random() < X.hide) for (const d of blz) { d.blitzShow = null; d.dsgHide = true; }   // show nothing and bring it
    for (const d of blz) if (d.role === 'S' && abilOn(d, 'lateRotation')) { d.blitzShow = null; d.dsgHide = true; }   // (Late Rotation: no tell; a deep one also reads as two-high to the CPU QB: cpu2Shell)
    const side = Math.sign(blz.reduce((s, d) => s + d.y - MID, 0)) || 1, other = lbs.filter(d => Math.sign(d.y - MID) === -side);
    if (other.length && Math.random() < X.bluff) fake(other[0]);   // bluff the other side so the line slides there
  }
  bwPlans();
}
// one walk plan per blitzer / bluffer (BLITZ_WALK), each with his own delay (slots in a hashed order) and speed; 'none' = a blitzer with no tell (dsgHide)
function bwPlans() {
  const B = BLITZ_WALK; if (tut || coverage === GOAL_LINE) return;
  const dc = dcCoach(), st = Math.max(0.6, Math.min(1.4, (dc && dc.stars || 3) / 3)), pid = +runPid || 0, walk = [];
  for (const d of back7) {
    if (!d || !(d.blitz || d.dsgFake) || (d === ud && typeof udCtl === 'function' && udCtl(d))) continue;
    const rk = d.role === 'S' ? 's' : d.role === 'CB' ? 'cb' : 'lb', W = B.w[rk], sk = Math.max(0, Math.min(1, (0.5 + 0.25 * rz(d, 'cov')) * st));
    let tot = 0; for (const k of BW_KEYS) if (!(d.dsgFake && k === 'none')) tot += W[k] * (1 + (B.sharp[k] - 1) * sk);
    let r = bwH(pid, d.num, 1) * tot, P = 'creep';
    for (const k of BW_KEYS) { if (d.dsgFake && k === 'none') continue; r -= W[k] * (1 + (B.sharp[k] - 1) * sk); if (r <= 0 && W[k] > 0) { P = k; break; } }
    if (d.blitz && d.role === 'S' && abilOn(d, 'lateRotation')) P = 'none';
    const hx = d.x, gy = d.dsgFake ? d.bwGy : d.blitzShow ? d.blitzShow.y : d.y, gl = d.dsgFake ? d.bwGx : los + B.gapX[rk] * YL;
    d.bwP = P; d.bwA = null; d.bwHx = hx; d.bwHy = d.y; d.bwGy = gy; d.walked = false;
    d.bwGx = Math.min(hx, P === 'mug' ? Math.min(gl, los + B.mugX[rk] * YL) : P === 'creep' ? hx + (gl - hx) * B.creepShare : P === 'roll' ? Math.max(gl, los + B.rollX * YL) : gl);
    if (P === 'creep') d.bwGy = d.y + (gy - d.y) * B.creepShare;
    d.bwV = B.speed[0] + (B.speed[1] - B.speed[0]) * bwH(pid, d.num, 2);
    if (d.blitz) { d.dsgHide = P === 'none'; d.blitzShow = null; }
    if (P !== 'none') walk.push(d);
  }
  const ord = d => bwH(pid, d.num, 3) + (d.bwP === 'mug' ? -1 : d.bwP === 'creep' || d.bwP === 'roll' ? 1 : 0);   // (muggers early, creepers / rollers late)
  walk.sort((a, b) => ord(a) - ord(b));
  let trv = 0; for (const d of walk) trv = Math.max(trv, Math.hypot(d.bwGx - d.x, d.bwGy - d.y) / (d.bwV * YD));
  walk.forEach((d, i) => {   // slots on the ARRIVAL: each man's start = his slot minus his own walk, so two rarely arrive together
    const at = B.delay0 + trv + i * B.gap + bwH(pid, d.num, 4) * B.jit + (d.bwP === 'creep' ? B.creepLate : d.bwP === 'roll' ? B.rollLate : 0);
    d.bwD = Math.max(0, at - Math.hypot(d.bwGx - d.x, d.bwGy - d.y) / (d.bwV * YD));
  });
}
// (BLITZ_CALL): the QB's blitz read happens before the snap, for both QBs. One roll per back-seven man, a wait after he first shows; a read = BLITZ!,
// the QB points at him (bpArm), the back's play art becomes a pickup (rb.qcI, 08) and he slides toward him. On the computer's offense a receiver's finished, right
// blitz point sets his hot route now too (bptConvert), so his art redraws before the snap. Host only (the guest never steps 'pre'); a snap before a man's roll = not read.
const QBC = { pid: -1, t: 0, on: false };
function qbCallTick(dt) {
  if (state !== 'pre' || !back7 || !rb || !qb || !recs) return;
  if (QBC.pid !== runPid) {
    QBC.pid = runPid; QBC.t = 0; QBC.on = false;
    for (const d of back7) if (d) { d.qbRead = false; d.qcS = -1; d.qcR = false; }
    for (const p of recs) p.qcCv = 0; rb.qcCv = 0; rb.qcI = -1; qb.bpI = -1;
  }
  QBC.t += dt;
  if (tut || pracLive() || (kickoff && kickoff.forming)) return;
  if (oxLive() && SIDE.ctl.off === 'cpu') for (let n = -1; n < recs.length; n++) {   // (only the computer's offense hot-routes itself: a human's men run what he called until he changes it)
    const p = n < 0 ? rb : recs[n];
    if (p && p.bpI >= 0 && p.bpOk && !p.qcCv && QBC.t >= (p.bpD || 0) + BPA.end) { p.qcCv = 1; bptConvert(p); if (p === rb && rb.assign) rb.qcI = back7.indexOf(rb.assign); }
  }
  if (QBC.on || rb.split || allPlayers().some(p => p.fmTo)) return;
  const awr = attr5(qb, 'awr', null), stars = qb.src && qb.src.stars ? qb.src.stars : 2, R = BLITZ_READ;
  const acc = Math.max(R.floor, Math.min(R.max, awr != null ? R.base + R.perAwr * (awr - R.awrFrom) : R.base + R.perStar * (stars - 1)));
  const a01 = Math.max(0, Math.min(1, 0.5 + 0.25 * diffAwrZ(qb, rz(qb, 'awr')))), wait = BLITZ_PT.late + (BLITZ_PT.early - BLITZ_PT.late) * a01;
  for (const d of back7) {
    if (!d || d.qcR) continue;
    const near = d.role !== 'CB' && d.x - los < R.depth * YL;
    if (!(near || ((d.blitz || d.dsgFake) && d.walked) || (d.blitz && d.dsgHide && QBC.t > BLITZ_CALL.noneT))) continue;
    if (d.qcS < 0) d.qcS = QBC.t;
    if (QBC.t - d.qcS < wait) continue;
    d.qcR = true;
    if (Math.random() < (d.blitz ? acc * (d.dsgHide ? DCALL.dis.hideRead : 1) : (d === ud && SIDE.ctl.def !== 'cpu' ? acc : (1 - acc) * R.bait))) { qbCall(d); break; }
  }
}
function qbCall(d) {   // the call stands: a bluffer who backs out has won (the back stays in for nobody)
  if (pcrTutLive()) return;   // (a Career camp rep is scripted: the QB never checks the back into protection)
  QBC.on = true; d.qbRead = true;
  popup(qb, 'BLITZ!', '#ffd94a');
  qb.bpI = back7.indexOf(d); qb.bpD = QBC.t;   // (he points: bpArm's arm out + two helmet taps)
  if (pcrQbOn()) return;   // (a Career QB: the back stays on his call unless the player checks him, pcrRbCheck)
  rb.protect = true; rb.passBlock = true; rb.assign = d; rb.qcI = qb.bpI;   // (his job changes, never his spot)
}
function bwWalk(dt) {   // (from blitzWalk, before the snap: each planned man on his own delay; never the man you steer)
  const B = BLITZ_WALK, dk = SIDE.ctl.off === 'cpu' ? 1 : diffX('disg'), t = blitzWalkT;
  for (const d of back7) {
    const P = d && d.bwP; if (!P || P === 'none' || d.action || (d === ud && typeof udCtl === 'function' && udCtl(d))) continue;
    const u = t - d.bwD * dk; if (u <= 0) continue;
    let gx = d.bwGx, gy = d.bwGy, v = d.bwV;
    if (P === 'sugar' && d.bwA != null && t - d.bwA > B.sugarSit) { gx = d.bwHx; gy = d.bwHy; v *= B.backK; }   // (a sugar man sits, then backs out; the life at a spot is drawn: bwLook)
    bwStep(d, gx, gy, v, dt);
    if (d.bwA == null && Math.hypot(d.bwGx - d.x, d.bwGy - d.y) < 0.3 * YD) d.bwA = t;
    if (!d.walked && Math.hypot(d.x - d.bwHx, d.y - d.bwHy) > 0.5 * YD) d.walked = true;
  }
}
function dcMem() { return game.dcMem || (game.dcMem = { shows: 0, slide: 0 }); }   // this game's notes (game is new each newGame)
function dcMemNote() {   // at the snap: where the protection turned when we showed pressure (read fakes), for later blitzes away from it
  if (!dfxLive()) return;
  let s = 0;
  for (const d of back7) if (d.dsgFake && d.qbRead) s += Math.sign(d.y - MID);
  if (s) dcMem().slide += Math.sign(s);
}

// Nobody left uncovered at the line: any receiver with no defender over him gets one rotated onto him.
// First choice is an underneath man nobody else needs; failing that, a safety comes down
// (only while at least two others stay deep).
// with men coming, the ones left in coverage play tighter (they know there's no help and the ball is coming out)
// With few receivers running routes (the rest are in to block), the backers who aren't tied to a man can come too
const FEW_ROUTES = { max: 2, odds: 0.6 };
function lbExtraBlitz() {
  if (tut || catchers().filter(r => r.route && r.path && r.path.length).length > FEW_ROUTES.max) return;
  for (const d of back7) {
    if (d.role !== 'LB' || d.blitz || d.man || Math.random() >= FEW_ROUTES.odds) continue;
    Object.assign(d, { x: los + 1.2 * YL, blitz: true, zone: { d: 5, y: d.y, r: 6 }, edge: Math.abs(d.y - MID) > 3 * YD, side: Math.sign(d.y - MID) || 1,
                       rush: 9 * YD * rm(d, 'spd', 'speed'), rushV: 0, push: YD, shedAt: 99, shed: false, rbHit: false, gapY: null });
  }
}
// zones of the same level (two underneath, or two deep) never overlap: each one owns its own piece of the field, as the
// Defensive Logic sheet draws them. Overlapping pairs are pushed apart sideways (keeping their order, so a flat stays outside
// its hook); if the sideline stops that, they stack in depth, and as a last resort they shrink. Zones are drawn as ellipses
// r yd long (downfield) and ZONE_GAP.tall x r wide.
const ZONE_GAP = { tall: 0.6, margin: 1.5, passes: 8, minR: 4, tMargin: -1 };   // tMargin = DEF_CALLS zones across (r + r + tMargin: a yard of shared edge allowed)   // margin = yd of grass kept between neighbours
// how a zone is drawn (world units): centre y and half-length (downfield) / half-width. Underneath zones are the plain 0.6 ellipse; a deep zone
// is stretched across to the whole strip of field it owns (halfway to the next deep zone, or to the sideline), e.g. Cover 2's two halves
function zoneShape(d, out) {   // (out = the caller's scratch object, filled in place; the deep neighbours found in one pass, the same numbers as the sorted list gave)
  const zn = d.zone, rr = Math.max(2, zn.r || 5) * YD, rx = zn.rd ? Math.max(2, zn.rd) * YD : rr;   // (rd = DEF_CALLS depth size: the zone is played as this ellipse, zoneDefend)
  const o = out || {};
  if (!zn.deep) { o.cy = zn.y; o.rx = rx; o.ry = zn.rd ? rr * (d.role === 'S' ? 1.15 : 1) : rx * ZONE_GAP.tall; return o; }
  const y = zn.y; let eq = 0, below = -Infinity, above = Infinity;   // (sorted deeps: i = the first y equal to his; deeps[i - 1] = the largest below, deeps[i + 1] = another equal one, else the smallest above)
  for (const q of back7) { if (q.blitz || q.man || !q.zone || !q.zone.deep) continue; const v = q.zone.y; if (v === y) eq++; else if (v < y) { if (v > below) below = v; } else if (v < above) above = v; }
  const lo = eq && below > -Infinity ? (below + y) / 2 : Y_MIN, hi = eq > 1 ? y : eq && above < Infinity ? (above + y) / 2 : Y_MAX;
  o.cy = (lo + hi) / 2; o.rx = rx; o.ry = Math.max(rr * ZONE_GAP.tall, (hi - lo) / 2); return o;
}
function dcZoneRd() {   // DEF_CALLS: every zone gets a depth size rd; an underneath zone is trimmed in depth (never width) to stop below the deep men's floor (alignDefense, again after spreadZones)
  const Z = DEF_SPACE.rd;
  let floor = Infinity;
  for (const d of back7) if (d.zone && d.zone.deep && !d.blitz && !d.man) { d.zone.rd = Math.min(d.zone.r, Z.deep); floor = Math.min(floor, d.zone.d - d.zone.rd); }
  const trim = d => { if (d.zone && !d.zone.deep && !d.blitz && !d.man) d.zone.rd = Math.max(Z.min, Math.min(d.zone.r, Z.under, floor + Z.share - d.zone.d)); };
  for (const d of back7) trim(d);
  for (const d of dl) if (d.dropZone) trim(d);
  // two underneath zones still sharing grass across (a sideline left no room to spread them): split them in depth
  for (const a of back7) for (const b of back7) {
    if (a === b || !a.zone || !b.zone || a.zone.deep || b.zone.deep || a.blitz || b.blitz || a.man || b.man || !a.zone.rd || !b.zone.rd) continue;
    const across = (a.zone.r * (a.role === 'S' ? 1.15 : 1) + b.zone.r * (b.role === 'S' ? 1.15 : 1)) * YD - Math.abs(a.zone.y - b.zone.y), lim = Math.abs(a.zone.d - b.zone.d) + Z.share * 2;
    if (across <= Z.share * 2 * YD) continue;
    while (a.zone.rd + b.zone.rd > lim && (a.zone.rd > Z.min || b.zone.rd > Z.min)) { if (a.zone.rd >= b.zone.rd) a.zone.rd = Math.max(Z.min, a.zone.rd - 0.25); else b.zone.rd = Math.max(Z.min, b.zone.rd - 0.25); }
    if (a.zone.rd + b.zone.rd > lim) for (let k = 0; k < 40 && (a.zone.r * (a.role === 'S' ? 1.15 : 1) + b.zone.r * (b.role === 'S' ? 1.15 : 1)) * YD - Math.abs(a.zone.y - b.zone.y) > Z.share * 2 * YD && (a.zone.r > ZONE_GAP.minR || b.zone.r > ZONE_GAP.minR); k++) { a.zone.r = Math.max(ZONE_GAP.minR, a.zone.r - 0.25); b.zone.r = Math.max(ZONE_GAP.minR, b.zone.r - 0.25); }   // (same depth too: narrower, as spreadZones does)
  }
}
function spreadZones() {
  const z = back7.filter(d => !d.blitz && !d.man && d.zone).map(d => d.zone), lo = Y_MIN + 3 * YD, hi = Y_MAX - 3 * YD;
  // sideways gap two zones still need (world y), 0 when they're already clear of each other downfield
  const need = (a, b) => {
    const R = (a.r + b.r + ZONE_GAP.margin) * YD, dx = ((a.d || 0) - (b.d || 0)) * YL;
    if (a.rd && b.rd) { const Rd = (a.rd + b.rd + ZONE_GAP.margin) * YD; return Math.abs(dx) >= Rd ? 0 : (a.r + b.r + ZONE_GAP.tMargin) * YD * Math.sqrt(1 - (dx / Rd) ** 2); }   // (DEF_CALLS zones: as played, rd deep x r across)
    return Math.abs(dx) >= R ? 0 : ZONE_GAP.tall * R * Math.sqrt(1 - (dx / R) ** 2);
  };
  for (let pass = 0; pass < ZONE_GAP.passes; pass++) {
    let moved = false;
    for (let i = 0; i < z.length; i++) for (let j = i + 1; j < z.length; j++) {
      const a = z[i], b = z[j];
      if (!!a.deep !== !!b.deep) continue;
      const gap = need(a, b), dy = a.y - b.y;
      if (Math.abs(dy) >= gap - 0.5) continue;
      moved = true;
      const s = Math.sign(dy) || (a.y < MID ? -1 : 1), push = (gap - Math.abs(dy)) / 2 + 1;   // a goes its way, b the other
      const ay = Math.max(lo, Math.min(hi, a.y + s * push)), by = Math.max(lo, Math.min(hi, b.y - s * push));
      // (one pinned at a sideline: the other takes the rest of the push)
      a.y = ay; b.y = by;
      const left = gap - Math.abs(a.y - b.y);
      if (left > 0.5) { if (a.y === ay && (s > 0 ? ay < hi : ay > lo)) a.y = Math.max(lo, Math.min(hi, a.y + s * left)); else b.y = Math.max(lo, Math.min(hi, b.y - s * left)); }
    }
    if (!moved) break;
  }
  // still crowded (no room across the field): stack in depth, then shrink
  for (let i = 0; i < z.length; i++) for (let j = i + 1; j < z.length; j++) {
    const a = z[i], b = z[j];
    if (!!a.deep !== !!b.deep || Math.abs(a.y - b.y) >= need(a, b) - 0.5) continue;
    const [hiZ, loZ] = (a.d || 0) >= (b.d || 0) ? [a, b] : [b, a];
    hiZ.d = (hiZ.d || 0) + 2; loZ.d = Math.max(3, (loZ.d || 0) - 2);
    while (Math.abs(a.y - b.y) < need(a, b) - 0.5 && (a.r > ZONE_GAP.minR || b.r > ZONE_GAP.minR)) { a.r = Math.max(ZONE_GAP.minR, a.r - 0.5); b.r = Math.max(ZONE_GAP.minR, b.r - 0.5); }
  }
  if (dcLive(coverage)) dcZoneRd();   // (the depth sizes again, on the final spots)
}
function blitzCover() {
  if (tut || !back7.some(d => d.blitz)) return;
  for (const d of back7) if (!d.blitz && d.cov && !d.blitzCov) { d.blitzCov = BLITZ_COVER; d.cov *= BLITZ_COVER; }
}
function rotateToOpen(set) {
  const live = back7.filter(d => !d.blitz);
  const covers = r => live.filter(d => Math.abs(d.y - r.y) < ROTATE.lateral * YD && d.x < los + ROTATE.depth * YL);
  for (const r of recs) {
    if (covers(r).length) continue;
    // defenders who are the only cover on some other receiver stay put
    const needed = new Set(recs.filter(o => o !== r).map(covers).filter(c => c.length === 1).map(c => c[0]));
    const deep = live.filter(d => d.zone && d.zone.deep);
    const pool = live.filter(d => !d.man && !needed.has(d) && (!(d.zone && d.zone.deep) || (d.role === 'S' && deep.length >= 3)));
    pool.sort((a, b) => ((a.zone && a.zone.deep) - (b.zone && b.zone.deep)) || Math.abs(a.y - r.y) - Math.abs(b.y - r.y));
    const d = pool[0];
    if (!d) continue;
    const inside = Math.sign(MID - r.y) * ROTATE.shade * YD;
    set(d, d.role === 'LB' ? 4.5 : 5.5, r.y + inside, { d: 6, y: r.y + inside, r: 6 });
  }
}

function preSnapMsg() {
  msg = `${downAndDistance()} at ${spot(los)}   ${liveForm ? FORM_BY[liveForm].short + ' (' + formation + ')' : formation}   Top: ${sides[0].combo}  |  Bottom: ${sides[1].combo}` +
        `${rb.routeName ? '  |  RB: ' + rb.routeName : ''}\n` +
        `Drag the QB circle to pass  -  click the RB circle to run  -  right-click lob/bullet  -  ${boundKey('audible')} audible (${audiblesLeft})`;
}

// the tutorial keeps audibles locked until its audible step
const audibleLocked = () => (!!tut && (tutStep() || {}).id !== 'audible') || pcrTutLive() || pcbBareField() || ooSb();   // (the QUICK PLAY 1V1 too; a Career PRACTICE or a combine event / drill calls no audibles)
// Formation changes: an audible can move a receiver across the formation (2x2 <-> 3x1) or swap a tight end for a slot receiver (or back).
// The players really jog there (p.fmTo, stepFormation) and the snap waits until everybody's set; subs run on from the sideline as the man they
// replace jogs off.
const FM = { chance: 0.7, speed: 8 * YD, accel: 14 * YD, turn: 4 * YD };   // accel = how fast a man gets up to his jog and slows into his spot (per s^2); turn = a move at least this long, mostly along the field, turns him to run; shorter ones he shuffles, squared up
// a man subbed out who is already past his sideline (SIDELINE.sub.inPad) with a bench seat waiting (slArr): the play no longer waits on him, he walks on and sits
// (slSubTick), or finishes as a sideline person at the snap (slSubFlush). Sideline people off: he still runs all the way off (no seat to hand him to)
const fmOut = p => { const to = p.fmTo || p.fgTo, pad = SIDELINE.sub.inPad * YD; return !!(to && to.leave && p.slArr && SL.on && SL.cast && (p.y < -pad || p.y > FW + pad)); };
const fmHolds = p => { const to = p.fmTo || p.fgTo; return !!to && !to.tov && !fmOut(p); };
const fmBusy = () => allPlayers().some(fmHolds);   // (the one wait for the snap, the kickoff, the punt and the field goal unit; tov: the old units jogging off after a change of possession never hold anything up)
const FM_STALL_S = 8;   // a man still jogging to his spot after this many s is counted (SAFETY_N.stall: the bench asserts 0), never moved
// a jog's start on the sideline (y = the edge): moved along it to a gap no sideline person or prop covers, as slSubTo seats a man
const fmStart = (x, y) => SL.on && SL.cast ? slSubFree({ x, y }, y > MID ? 1 : 0) : { x, y };
// the offense's own sideline: the home team's bench is the top one (the visitors' the bottom), so everyone running on or off goes that way
const offHomeTop = () => homeOff();
const ownEdge = () => offHomeTop() ? Y_MIN - 3 * YD : Y_MAX + 3 * YD;
const leaveEdge = () => ownEdge() + (offHomeTop() ? -1 : 1) * 16 * YD;   // (a man subbed out runs fully off screen before he's removed)
// who ends up where: put the players back where they were and have them run to the new spots
function fmRun(snap) {
  for (const s of snap) {
    if (s.p.out) continue;
    if (s.p.team === 'def' && typeof udCtl === 'function' && udCtl(s.p) && DEF_INPUT.slice(0, 8).some(k => dkeys[k])) { s.p.x = s.x; s.p.y = s.y; continue; }   // (an audible never drags your defender back to his spot while you're steering him)
    const to = { x: s.p.x, y: s.p.y }; if (Math.hypot(to.x - s.x, to.y - s.y) < 0.3 * YD) continue; s.p.fmTo = to; s.p.x = s.x; s.p.y = s.y; }
}
const recBase = r => r.isTE ? { pos: 'TE', topBase: 7.9 * YD, cut: 0.5, jamMult: 0.7, big: true, catchMult: 0.97, jumpMult: 1, size: 1.03 }
                 : r.pos === 'WR' ? { pos: 'WR', topBase: 9.8 * YD, cut: 0.6, jamMult: 1, catchMult: 1.03, jumpMult: 1.3, size: 1.02 }
                 : { pos: 'SLOT', topBase: 9.0 * YD, cut: 0.76, jamMult: 0.5, catchMult: 1.06, jumpMult: 0.85, size: 0.97 };
const sideYds = n => n >= 3 ? SPLITS.trips : n === 2 ? SPLITS.two : SPLITS.one;
function audibleFormation() {
  const moved = [], mv = (p, x, y) => { moved.push({ p, x: p.x, y: p.y }); p.x = x; p.y = y; };
  if (tut || rb.split || (liveForm && !LIVE_FORM[liveForm].shift) || Math.random() > FM.chance) return moved;
  const tes = recs.filter(r => r.isTE), canShift = !tes.length && sides[0].recs.length + sides[1].recs.length === 4;
  const canSwapTE = tes.length > 0, canAddTE = tes.length < 2 && sides.some(s => s.recs.some((r, i) => i && !r.isTE && r !== rb));
  const opts = [canShift && 'shift', canSwapTE && 'toSlot', canAddTE && 'toTE'].filter(Boolean);
  if (!opts.length) return moved;
  const how = pick(opts), setSide = s => s.recs.forEach((r, i) => { if (r !== rb && !r.isTE) mv(r, los - (i ? 1.2 : 0.8) * YD, s.dir > 0 ? fromTop(sideYds(s.recs.length)[i]) : fromBot(sideYds(s.recs.length)[i])); });
  if (how === 'shift') {
    const big = sides.find(s => s.recs.length === 3), small = big ? sides.find(s => s !== big) : null;
    const from = big || pick(sides), to = small || sides.find(s => s !== from);
    to.recs.push(from.recs.splice(big ? 2 : 1, 1)[0]);
    formation = formation.replace(/^(2x2|3x1)/, big ? '2x2' : '3x1');
    setSide(from); setSide(to);
  } else {
    const old = how === 'toSlot' ? pick(tes) : pick(sides.flatMap(s => s.recs.filter((r, i) => i && !r.isTE && r !== rb)));
    const s = sides.find(q => q.recs.includes(old)), i = s.recs.indexOf(old), already = s.recs.filter(q => q.isTE && q !== old).length;
    const st = fmStart(los - 6 * YL, ownEdge()), sub = makePlayer('off', st.x, st.y, '');
    Object.assign(sub, { out: old.out, isTE: how === 'toTE', num: old.num, color: old.color, pos: how === 'toTE' ? 'TE' : 'SLOT' }, recBase({ isTE: how === 'toTE', pos: 'SLOT' }));
    if (how === 'toSlot') { sub.isTE = false; delete sub.isTE; }
    s.recs[i] = sub; recs[recs.indexOf(old)] = sub;
    const ty = how === 'toTE' ? MID - s.dir * (SPLITS.te + already * 1.2) * YD : s.dir > 0 ? fromTop(sideYds(s.recs.length)[i]) : fromBot(sideYds(s.recs.length)[i]);
    moved.push({ p: sub, x: sub.x, y: sub.y });
    sub.x = how === 'toTE' ? los - 0.5 * YD : los - YD; sub.y = ty;
    // the man he replaces jogs off to the sideline and is gone
    const gone = Object.assign({}, old, { fmTo: Object.assign(slSubTo(los - 6 * YL, 1, offHomeTop() ? 0 : 1, 0, 1, old), { leave: true }), hasBall: false });   // (sideline people on: a gap by his bench, slSubTo)
    fgExit.push(gone);
    formation = formation.replace(/ \d TE/, '');
    const n = recs.filter(r => r.isTE).length;
    if (n) formation = formation.replace(/(  Gun)?$/, `  ${n} TE$1`);
  }
  // fresh ratings for the new look (the receivers' own multipliers start over first: rateOffense builds on them)
  for (const r of recs) Object.assign(r, recBase(r));
  Object.assign(rb, { catchMult: undefined, cut: 0.6, jamMult: 0.8 });
  const keep = moved.map(m => ({ p: m.p, x: m.x, y: m.y }));
  rateOffense();
  return keep;
}
// each frame before the snap: whoever's jogging to a new spot (or off the field) takes a step
function stepFormation(dt) {
  for (const p of allPlayers()) {
    const to = p.fmTo;
    if (!to) continue;
    if (to.pace == null) { to.pace = 0.8 + Math.random() * 0.4; to.delay = Math.random() * 0.5; to.t = 0; }   // (each man his own pace and his own start)
    if ((to.t += dt) < to.delay) continue;
    if (to.t > FM_STALL_S && !to.st) { to.st = 1; SAFETY_N.stall++; }
    const dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy);
    // (eased: he builds up to his jog and slows into his spot, no instant start / dead stop; and he only turns his back for a real run along the field)
    to.sp = Math.min((to.v || (to.leave && SL.on ? SIDELINE.sub.v * YD : FM.speed)) * to.pace, (to.sp || 0) + FM.accel * dt, Math.sqrt(2 * FM.accel * d) + 0.6 * YD);
    if (to.far == null) to.far = !!to.leave || (d > FM.turn && Math.abs(dx) > Math.abs(dy) * 0.6);
    const step = to.sp * dt;
    if (d <= step) { p.x = to.x; p.y = to.y; p.fmTo = null; p.vx = p.vy = 0; p.moving = false; p.face = p.team === 'def' ? -1 : 1; if (to.leave) fgExit = fgExit.filter(g => g !== p); continue; }
    p.x += dx / d * step; p.y += dy / d * step; p.moving = true; p.vx = dx / d * step / dt; p.vy = dy / d * step / dt; p.face = to.far ? (dx > 0 ? 1 : -1) : p.team === 'def' ? -1 : 1;
  }
}
// A saved / suspended game comes back at its last pre-snap, with the audibles left, the routes the receivers were running (audibles and hot
// routes included), the defense's call and the timeouts as they were: playCfg reads them, applyPlayCfg puts them on a fresh reset().
function playCfg() {
  if (!recs || !sides) return null;
  const copy = o => o ? JSON.parse(JSON.stringify(o)) : null;
  return { aud: audiblesLeft, daud: defAudLeft, fm: formation, cov: COVERAGES.indexOf(coverage), sides: sides.map(s => s.recs.length),
           recs: recs.map(r => ({ x: r.x, y: r.y, te: !!r.isTE, block: !!r.teBlock, route: copy(r.route), hot: r.hot || null, hotI: r.hotI == null ? null : r.hotI })),
           hotUsed: [...hotUsed].map(r => recs.indexOf(r)), rbName: rb.routeName || null };
}
function syncPre() {   // (the save / suspend point: timeouts used since the snap was set up, and the play call as it stands before the snap)
  if (!preSnap || tut || GAMEMODE.side) return;
  preSnap.game.tos = { ...game.tos };
  if (state === 'pre') preSnap.play = playCfg();
}
function applyPlayCfg(c) {
  if (!c) return;
  try {
    audiblesLeft = c.aud; defAudLeft = c.daud;
    if (!sides || c.sides.length !== sides.length || sides.some((s, i) => s.recs.length !== c.sides[i]) || c.recs.length !== recs.length || c.recs.some((q, i) => q.te !== !!recs[i].isTE)) return;   // (a different personnel group came up: only the counts carry over)
    if (c.fm) formation = c.fm;
    const cv = COVERAGES[c.cov];
    if (cv) coverage = cv;
    const spots = recs.map(r => ({ x: r.x, y: r.y }));
    recs.forEach((r, i) => { r.x = c.recs[i].x; r.y = c.recs[i].y; });   // (the defense lines up against the receivers where they stood)
    alignDefense(); lbExtraBlitz(); spreadZones(); blitzCover();
    for (const d of defenders()) {
      d.y = Math.max(fromTop(1), Math.min(fromBot(1), d.y));
      if (d.zone && d.zone.y != null) d.zone.y = Math.max(fromTop(1), Math.min(fromBot(1), d.zone.y));
    }
    ols[2].assign = lbM.blitz ? lbM : pick([dl[1], dl[2]]); ols[0].assign = dl[0]; ols[4].assign = dl[3]; dropPickup();
    recs.forEach((r, i) => { r.x = spots[i].x; r.y = spots[i].y; });
    recs.forEach((r, i) => {
      const q = c.recs[i], s = sides.find(s => s.recs.includes(r));
      r.x = q.x; r.y = q.y; r.teBlock = q.block;
      if (q.route) setPath(r, q.route, s ? s.dir : 1);
      r.hot = q.hot; r.hotI = q.hotI == null ? undefined : q.hotI;
    });
    hotUsed = new Set(c.hotUsed.filter(i => i >= 0).map(i => recs[i]));
    if (c.rbName) rb.routeName = c.rbName;
    preSnapMsg();
  } catch (e) { /* (a save from before this existed, or a play call that no longer fits: the fresh play stands) */ }
}
function audible() {
  runQ = 0;   // (a new look: a waiting hand-off click is forgotten)
  if (state !== 'pre' || audiblesLeft <= 0 || audibleLocked() || fmBusy()) return;
  if (pcrOn()) pcrFirst('aud');   // (a Career QB's first audible: its note waits for the next menu)
  audiblesLeft--; castFull();
  for (const s of sides) s.recs.forEach((r, i) => { if (r !== rb && !r.isTE) r.x = los - (i ? 1.2 : 0.8) * YD; });
  const moved = audibleFormation();
  if (!(SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu')) coverage = pickCoverage(coverage, true);   // the defense checks out of its call too (two players: only when its player audibles)
  assignRoutes();                      // (the coordinator calls the new concept against the new look)
  // (an aware QB's audible lands on a concept that beats the shell more often: a few re-draws)
  for (let i = 0; i < 3 && SIDE.ctl.off !== 'cpu' && !sides.some(s => s.beats && s.beats.includes(shellKey(coverage))) && Math.random() < A5.qb.audSmart * Math.max(0, rz(qb, 'awr') + 2); i++) assignRoutes();
  if (!(SIDE.ctl.off !== 'cpu' && SIDE.ctl.def !== 'cpu')) {   // (the defense lines up against the NEW spots: the receivers are still standing at the new spots here, fmRun sends them from the old ones after)   // (two players: the defense stays exactly as its player set it, whatever the offense shows)
    dcCheck();
    const dOld = defenders().map(p => ({ p, x: p.x, y: p.y }));
    alignDefense(); lbExtraBlitz(); spreadZones(); blitzCover();
    for (const d of defenders()) {   // (a wide audible look must not put anyone's spot or zone out of bounds)
      d.y = Math.max(fromTop(1), Math.min(fromBot(1), d.y));
      if (d.zone && d.zone.y != null) d.zone.y = Math.max(fromTop(1), Math.min(fromBot(1), d.zone.y));
    }
    fmRun(dOld);
  }
  fmRun(moved);                        // (the routes start from the new spots; the players run there)
  { const left = audiblesLeft; awrReset(); audiblesLeft = left; }   // (a new look: a fresh read of the blitz, fresh hot routes)
  ols[2].assign = lbM.blitz ? lbM : pick([dl[1], dl[2]]);
  ols[0].assign = dl[0]; ols[4].assign = dl[3]; dropPickup();
  castTrim();
  preSnapMsg();
  if (tut) { tutSetup(); tutEvent('audible'); }
}

function snap(run = false) {
  if (pcrRunCall()) run = true;   // (CAREER: the coordinator called a run, whoever snaps it)
  if (!run && oo && oo.cfg && oo.cfg.kind === 'rb' && oo.play !== 'pass' && state === 'pre') { handoff(); return; }   // (1v1 RB vs LB is only ever a run play; a back's pass drill throws)
  if (fmBusy() || pcrSnapHeld()) return;   // (everyone has to be set first: a formation change is still being run; a Career lesson is still being read)
  game.toLock = false;   // (timeouts open again)
  // no play may start with 0:00 on the clock (only a try after a score)
  if (game.secs <= 0 && patMode === null && !tut && !game.over) { checkQuarterEnd(); if (game.pendingQuarter || game.over) return; }
  if (preSnap && !tut && !GAMEMODE.side) { preSnap.game.tos = { ...game.tos }; preSnap.play = playCfg(); }   // (the call as it stands at the snap: audibles, hot routes)
  annSnap();   // (the announcers: cleared at the snap)
  goalToast = null;   // (a finished goal's plaque goes as the next play starts)
  achSnap();   // (difficulty stickers: the lowest preset step any snap of this game was on)
  if (state === 'pre' && patMode === null && flagPreSnap()) return;   // (a false start / offside: dead ball, no play)
  state = 'drop';
  clock = 0;
  if (SL.on) slFreeze();   // (a crew walk still going stops where it is: nobody on the sideline moves during a play unless he's hit)
  qb.coast = null;
  pstSnap();
  snapFly ={ dur: oo && oo.cfg ? 0.01 : shotgun ? (qbDepth < SHOTGUN.depth ? SNAP_FLY.pistol : SNAP_FLY.gun) : SNAP_FLY.center, hz: snapHeight() };   // (1v1: he snaps it to himself, the ball is already in his hands)
  playMoves = {};
  snapSfx();
  keepHighlight(rec); if (rec && rec.frames && rec.frames.length > 5 && !rec.replaying) lastRec = rec; rec = { frames: [], t: 0, doneT: 0, replaying: false };
  try { if (!(oo && oo.cfg)) { protTape(); rec.frames.push(captureFrame()); rec.t += REPLAY_PRE; } } catch (e) {}
  { const cen = olAt(2); if (cen) cen.mkT = null; }   // (the tape starts on the pre-snap stances)
  for (const d of [...dl, ...back7]) if (!d.action && (d.gs || 0) < 0.3 * YD) { d.moving = false; d.run = 0; d.stride = null; d.breakFx = null; d.svx = d.svy = 0; }   // (a defender standing still at the snap starts from a clean pose)
  // the back checks for blitzers before releasing (a split-out back just runs his route)
  rb.protect = !rb.split && !!rb.route && rb.passBlock;
  let readBlitz = false;
  // the QB reads your man creeping up to the line as a blitz (a sharper QB more often): the back stays in to pick him up
  // (either QB: a backer or safety on the line, or a blitz coming, is read by the QB's AWARENESS. A real blitzer is picked up with that chance; a man who only looks
  //  like one - lined up on the line in a zone, or the one you control creeping up - fools a less aware QB some of the time. What he reads, the protection answers)
  const qc = QBC.pid === runPid;   // (the read was made before the snap)
  if (!qc) for (const d of back7) d.qbRead = false;
  if (qc) { if (!run && !tut && !rb.split) { readBlitz = back7.some(d => d.qbRead); dcMemNote(); } }
  else if (!run && !tut && !rb.split && back7.some(d => d.blitz || (d.role !== 'CB' && d.x - los < BLITZ_READ.depth * YL))) {
    const awr = attr5(qb, 'awr', null), stars = qb.src && qb.src.stars ? qb.src.stars : 2;
    const acc = Math.max(BLITZ_READ.floor, Math.min(BLITZ_READ.max, awr != null ? BLITZ_READ.base + BLITZ_READ.perAwr * (awr - BLITZ_READ.awrFrom) : BLITZ_READ.base + BLITZ_READ.perStar * (stars - 1)));
    for (const d of back7) {
      const looks = d.blitz || (d.role !== 'CB' && d.x - los < BLITZ_READ.depth * YL);
      if (looks && Math.random() < (d.blitz ? acc * (d.dsgHide ? DCALL.dis.hideRead : 1) : (d === ud && SIDE.ctl.def !== 'cpu' ? acc : (1 - acc) * BLITZ_READ.bait))) d.qbRead = true;   // (DEF_CALLS: a no-tell blitz is read less)
    }
    if (back7.some(d => d.qbRead) && !pcrQbOn()) { rb.protect = true; rb.passBlock = true; readBlitz = true; popup(qb, 'BLITZ!', '#ffd94a'); }   // (a Career QB: only the player checks the back, pcrRbCheck)
    dcMemNote();
  }
  if (dfxLive()) { dcCallMade(coverage); dcMrRoll(); }
  if (!run && dfxLive()) rrSnap();   // (ROUTE_READ: each cover man's route read)   // (the DC's repeat list; Mind Reader)
  sackPlay = false;
  rb.pickedUp = readBlitz;   // (a read blitz: he stays in for the whole play)
  passer = null; passerMode = false;
  for (const p of allPlayers()) if (p.team === 'def' && !p.action && !p.fmTo && Math.hypot(p.vx || 0, p.vy || 0) < 0.3 * YD) { p.moving = false; p.stride = null; }   // (a defender still flagged as moving when the ball is snapped starts from a standing pose)
  for (const p of allPlayers()) { p.downMiss = false; p.scrRoll = null; p.isPasser = false; p.screenStay = false; p.pulling = false; p.released = false; p.pullHold = 0; p.runWin = null; p.rlk = null; }
  // play action after run after run: the back seven bite (a handoff right after the snap cancels it)
  const heat = run ? 0 : Math.min(1, runHeat() / RUN_STREAK.max * (SIDE.ctl.off === 'cpu' && !tut ? 0.8 + 0.6 * ocSkill() : 1));   // (a good coordinator sets up play action after a run series: the defense bites harder)
  let bit = null;
  for (const d of back7) {
    d.paBiteUntil = 0;
    if (heat > 0 && !d.blitz && Math.random() < (PLAY_ACTION.chance[d.role] || 0) * heat / rm(d, 'cov', A5.cov.sell) ** DB_TURN.paRead) {   // (a better cover man bites less)
      d.paBiteUntil = PLAY_ACTION.time[d.role] * heat * (0.7 + Math.random() * 0.6) * (1 - DC_LOGIC.pa * dcK);   // (a coached defense recovers to its drops)
      bit = bit || d;
      if (d.role === 'S' && d.zone && d.zone.deep && !d.man && POS_RULES.saf.pa && dfxLive()) d.paBiteUntil = 0;   // (POS_RULES: a deep-zone safety's first step is back; only a down safety bites. The roll is kept: same random order)
    }
  }
  // (a sold fake is shown: the QB holds the ball out to the back and pulls it to his hip, the back folds his arms over an empty belly for a few steps. Looks only: PA_LOOK)
  qb.paT = bit && !shotgun ? snapFly.dur : null; qb.exGive = qb.exThru = null;
  rb.fakeUntil = bit && !rb.split && !rb.protect ? snapFly.dur + PA_LOOK.rb : 0;
  passProt = null;
  if (!run) {
    // play action: the line waits for the fake to clear before it commits to the rush
    if (heat > 0) for (const d of dl) { if (d.shedAt < 50) d.shedAt += PA_RUSH.hold * heat; d.paWait = clock + PA_RUSH.wait * heat; }
    protCall();
  }
  msg = 'Release to throw  -  right-click toggles lob/bullet  -  WASD moves the QB';
}

// Run play: the QB hands it off at the mesh, or (sometimes, from an offset back) pitches it.
const RUN_QUEUE = 3;   // s a hand-off clicked while the formation is still setting waits for everyone to be set (then it goes)
let runQ = 0;          // when that click was made (performance.now(); 0 = none)
// how well a run block holds on the man blocked (the difficulty's run block rows by his level: the line, the second level, the perimeter; above 1 = holds longer, pancakes more)
const RUN_LV = { LB: 1, CB: 2, S: 2 }, RUN_KEYS = { you: ['runBlkL', 'runBlk2', 'runBlkP'], cpu: ['cpuRunL', 'cpuRun2', 'cpuRunP'] };
const runBlkK = d => SIDE.ctl.off === 'cpu' ? diffX(RUN_KEYS.cpu[RUN_LV[d.role] || 0]) / diffX('youRunStop') : diffX(RUN_KEYS.you[RUN_LV[d.role] || 0]);
const runDK = d => !kickoffPlay && !puntRetPlay && (isRunPlay || (state === 'run' && runner === qb)) ? runBlkK(d) : 1;   // (a run play or a QB run; return blocks are the returns rows')
const runDiffK = d => -Math.log(Math.max(0.2, runBlkK(d))) * RUN_BLOCK.diffK;   // (> 0 = the front stops the run better: a stronger CPU RUN BLOCK / PLAYER RUN BLOCK shrinks it)
function handoff() {
  if (rb.out) return;
  if (fmBusy()) { runQ = performance.now(); return; }   // (online the guest sees the jog end late: his click on the back landed here and "did nothing")
  runQ = 0;
  if (state === 'pre') { snap(true); if (state !== 'drop') return; }   // (a snap that was refused or flagged dead: no run starts without a snap)
  aim = null;
  isRunPlay = true;
  const drawCall = !!passProt && clock >= RBP.draw;   // (handed off out of a pass set: a draw)
  if (passProt) {   // (handed off after a pass snap: back to the run assignments, no stunt)
    ols.forEach((o, i) => { o.assign = passProt.orig[i]; });
    for (const d of dl) { d.stLoop = null; d.stCrash = null; d.paWait = 0; }
    passProt = null;
  }
  const swing = !!(rb.route && rb.route.screen && rb.path.length) && !(pcrGameOn() && pcrPlayRun());   // his route was a swing: he runs it as an outside run (a Career coach's run call runs the called run, as its art shows)
  let rbFree = false;   // (A5: your back already out on his pass route when you click him = he takes it where he is and runs free, no run art)
  if (rb.route && rb.route.rbPass && SIDE.ctl.off !== 'cpu') rbFree = Math.hypot(rb.x - RB_P0.x, rb.y - RB_P0.y) > (OC_LV.rbMesh + OC_LV.freeYd) * YD;   // (past the stretch his route shares with the run lane)
  if (rbFree) { rb.path = [[rb.x, rb.y], [rb.x + 4 * YL, rb.y]]; if (rb.runName) rb.routeName = rb.runName; }
  else if (rb.route && rb.route.rbPass) { rb.path = rb.runLane.map(p => [...p]); if (rb.runName) rb.routeName = rb.runName; }   // (his pass route was the art; the run design comes back)
  rb.route = null;
  rb.hole = null;
  rb.awaiting = true;
  runner = rb;
  runStart = clock;
  rbpStart(drawCall, swing);   // run blocking playbook: names, box count / check, the table (before the pulls: a check can flip the side)
  const cen = olAt(2), cenMan = cen ? cen.assign : null;   // (a cast with no line: nobody blocks up front)
  if (cen && !dl.includes(cenMan)) cen.assign = lbM.out ? null : lbM;   // (the center only climbs to the Mike once the down lineman is handled: he stays on his man, then moves up when it's shed)  // run blocks hold a while, unless a lineman wins quickly and blows it up in the backfield
  for (const r of dl) { r.driveY0 = undefined; r.driveAway = undefined; r.sealK = 0; r.rblAdj = 0; }
  for (const b of ols) { b.lockedTo = null; b.pulling = false; b.rbl = blockLogic(b); }
  // the guard away from the play pulls: he leaves his man and leads the back through the hole (the man he left is held up a beat)
  const sch = SCHEMES[rb.scheme] || SCHEMES.insideZone;   // this run's scheme: who pulls, how the line blocks (zone: no pull; power / trap / counter / sweep: pullers)
  const playDE = rb.runSide ? dl.find(r => r.role === 'DE' && (r.y - MID) * rb.runSide > 0) : null;
  if (rb.runSide && sch.pull && ols.length === 5) {
    // the backside guard (and for counter / sweep the backside tackle too) pulls: he leaves his man and leads the back (the man he left is held up a beat)
    const pullers = [[ols[1], ols[3]].sort((a, b) => (a.y - b.y) * rb.runSide)[0]];
    if (sch.pull > 1) pullers.push([ols[0], ols[4]].sort((a, b) => (a.y - b.y) * rb.runSide)[0]);
    pullers.forEach((puller, i) => {
      const left = puller.assign;
      puller.pulling = true; puller.assign = null;
      if (left && dl.includes(left)) {
        left.pullHold = PULL.delay * (0.7 + 0.6 * puller.rbl);   // (the center / tackle slide over: cleaner when coached)
        // trap: the man is left alone on purpose and hit from the side; a sharp puller gets him, a sloppy one whiffs and he's in the backfield
        if (sch.trap) { left.pullHold = 0; left.rblAdj += Math.random() < RBL.trapOdds + (1 - RBL.trapOdds) * puller.rbl * 0.8 ? RBL.trapHit : -RBL.trapMiss; }
      }
      // kick-out (first puller): turns the first man outside the tackle out of the lane; a sloppy one lets him squeeze down. The second wraps to the first backer
      if (!i && playDE) playDE.rblAdj += (puller.rbl - 0.5) * RBL.kick * sch.kick;
    });
  } else if (rb.runSide && playDE && ols.length === 5) playDE.rblAdj += (ols[rb.runSide > 0 ? 4 : 0].rbl - 0.5) * RBL.reach * sch.reach;   // zone: the tackle reaches / seals the edge man
  rbpApply();   // (the playbook's targets for every blocker; the doubles below count from them)
  // tight ends: down block / post the end with the tackle (play side), bag or cut off the backside end; a TE wins by angle, not power
  for (const te of recs.filter(r => r.isTE && r.teBlock)) {
    te.rbl = blockLogic(te, 'str');
    const side = Math.sign(te.y - MID) === rb.runSide, de = dl.find(r => r.role === 'DE' && (Math.sign(r.y - MID) === Math.sign(te.y - MID)));
    if (de) de.rblAdj += (te.rbl - 0.5) * RBL.te * (side ? 1 : 0.6);
  }
  // receivers: stalk / crack blocks and finishing them (updateBlocker, the whiff roll); sold as a route first, the safety / corner is slow to come down
  const wrs = recs.filter(r => !r.isTE);
  for (const w of wrs) w.rbl = blockLogic(w, 'str');
  for (const w of wrs) {
    const d = back7.filter(x => !x.blitz && !x.action).sort((p, q) => dist(p, w) - dist(q, w))[0];
    if (d && dist(d, w) < 9 * YD && w.rbl > 0.5) d.paBiteUntil = Math.max(d.paBiteUntil || 0, clock + RBL.disguise * (w.rbl - 0.5));
  }
  // combo, then climb: the center works off the down lineman before he climbs (the guard / tackle take him over);
  // a sloppy center leaves early and the man is free. The rest of the line follows its landmark rules (RBL) to the degree it's coached
  if (dl.includes(cenMan)) cenMan.rblAdj += (cen.rbl - 0.5) * RBL.combo * sch.combo;
  const lineK = ols.length ? ols.reduce((t, b) => t + b.rbl, 0) / ols.length : 0.5;
  // the center makes the call (finds the Mike, who's uncovered, who's doubled): a sloppy center means more busted assignments down the line
  const call = 1 + RBL.call * (0.5 - (cen ? cen.rbl : 0.5));
  for (const r of dl) {
    r.runWhP = 0;
    const mine = ols.filter(b => b.assign === r);
    const o = mine[0];
    if (o) {
      r.rblAdj += (mine.reduce((t, b) => t + b.rbl, 0) / mine.length - 0.5) * RBL.hold * sch.hold * (mine.length > 1 ? RBL.double : 1);   // leverage, pad level, finish (a double holds him)
      r.runWhP = RBL.miss * (1 - o.rbl) * call / runBlkK(r);   // missed assignment / bad communication: a free defender (rolled in runBlockRoll: he keeps his own time)
    }
    if (r.role === 'DE' && rb.runSide && (r.y - MID) * rb.runSide < 0) r.rblAdj += (lineK - 0.5) * RBL.seal * sch.seal;   // backside cut-off keeps the chase from the cutback
  }  // (ratings: the line's run blocking and the back's awareness against each lineman's run stopping)
  // one matchup roll per lineman (RUN_BLOCK, runBlockRoll): ratings, size, a double team, the scheme's leverage and his move decide his block; nothing from earlier plays
  runPatience = 0;
  const sy = shortToGo();   // (short yardage: sold out for it)
  for (const r of dl) runBlockRoll(r, sy);
  // runBlock (read by the hole code / patience): won at the point of attack = big, 2+ quick losses there = stuffed (outside runs stay normal)
  runBlock = 'normal';
  if (rb.runType === 'inside' && rb.runLane) {
    const hy = rb.runLane[1][1]; let n = 0, won = 0, lost = 0, near = null;
    for (const r of dl) { if (!near || Math.abs(r.y - hy) < Math.abs(near.y - hy)) near = r; if (Math.abs(r.y - hy) < RUN_BLOCK.poaYd * YD) { n++; if (RUN_BLOCK.sh[r.runWin] < 0) won++; else if (r.runWin === 'fast' || r.runWin === 'whiff') lost++; } }
    if (!n && near) { n = 1; if (RUN_BLOCK.sh[near.runWin] < 0) won = 1; }
    runBlock = lost >= 2 ? 'stuffed' : won * 2 > n && !lost ? 'big' : 'normal';
  }
  rb.protect = false;
  state = 'run';
  // the designed path: outside runs are pitched to him on the way to the edge; inside runs
  // (or a back too far away for a clean mesh) follow the lane after the handoff
  rb.lane = rbFree ? null : swing ? rb.path.map(p => [...p]) : rb.runLane;
  rb.laneLeg = 0;
  // pitched: a swing, the toss sweep, pin & pull, an old-style outside run (no playbook: the tutorial / 1v1), a back lined up too wide to hand it to, or any
  // handoff that can't be made in stride (meshPlan: his path runs away from the QB). Everything else is handed off on the move, the stretch included
  ball.pitch = null; qb.exGive = qb.exThru = null; qb.exRide = 0;
  let pitched = swing || rb.scheme === 'sweep' || rb.scheme === 'pinPull' || (rb.runType === 'outside' && !rbpLive()) || Math.abs(rb.y - qb.y) > 3 * YD;
  if (!pitched && meshPlan(rb, meshState(), RB_RUN).none) { if (clock > RUN_MESH.snapWin) pitched = true; else SAFETY_N.mesh++; }   // (a called handoff always meshes: no plan = counted, he still comes to the QB's hip; late out of a pass set = pitched)
  if (pitched) {
    const side = rb.runSide || Math.sign(rb.y - qb.y) || 1, snapIn = snapFly ? snapFly.dur + RUN_MESH.after : 0;
    // when it leaves his hands (s after the snap, never before the snap is in): the toss at RBP.toss, the others at OUTSIDE_RUN.lead; called late (out of a pass set): a beat from now
    const base = rbpLive() && rbp.play === 'sweep' ? (liveForm === 'PRO SET' ? RBP.toss.pro : RBP.toss.t) : rbpLive() && rbp.play === 'pinPull' ? RBP.toss.pin : swing || rb.runType === 'outside' ? OUTSIDE_RUN.lead : 0;
    ball.pitch = { t: 0, T: OUTSIDE_RUN.pitchT, at: clock > RUN_MESH.snapWin ? clock + PITCH.late : Math.max(snapIn, base), out: false, fx: qb.x, fy: qb.y, fz: 0, side };
    meshState().plan = null; meshState().sx = null; meshState().v = 0;
    msg = 'Pitch!';
  } else msg = 'Handoff...';
  abilRunBlocks();   // (abilities on the run blocks: Seal Block, Run Stuffer, Human Wall, Lead Wall)
}
// tight ends in the formation: a star TE rated from+ stars lifts the odds (full effect at 5 stars): zero = share of the
// no-TE snaps that go away, two = extra chance of two tight ends
const TE_STAR = { from: 4, zero: 0.65, two: 0.18 };
// run blocking: the line flows toward the run's side (yd/s the blocked men are carried that way), and on inside runs a lineman
// who's free (his man shed or he has none) goes for an unblocked defensive end before climbing to the backers (a DE within
// deFirst yd of him, ahead of the ball; climbing to a DE counts that much closer than a backer)
const RUN_FLOW = { drift: 0.7, deFirst: 9 };
// Run-blocking logic (NFL run blocking PDF): how closely each lineman follows his rules (aiming point, combo then climb, pull & kick-out,
// backside cut-off, hands inside / pad level) = blockLogic 0..1, from the OC's coaching (oc share) and his own run blocking.
// 0.5 = the line as it always was; higher holds blocks longer and drives men further, lower breaks assignments.
// hold / combo / kick / seal = seconds added to a man's block at full (+-0.5) discipline (combo: the man the center left; kick: the DE a puller turns out;
// seal: backside ends); drive = share of the drive distance gained / lost; miss x (1 - logic) = chance of a busted assignment that frees his man missLoss s early
// reach = the tackle's reach / seal on the edge man (zone), te = TE post / seal on his end, double = how much more a double team holds,
// call = busted assignments x (1 + call x (0.5 - center's logic)) (the center's pre-snap Mike call), trapOdds/trapHit/trapMiss = the trap block (s),
// level2 = share the second-level hold grows with logic, climbMiss = chance a lineman misses his climb x (1 - logic), stalk = receiver's block holds longer,
// crack = slot receivers go after the inside backer / safety, disguise = s a sold route holds the nearest defender, chop = chance a cut on an already
// engaged man is tried anyway (a chop block: no penalty here), cutSkill = cut block success x (1 + cutSkill x (logic - 0.5))
const RBL = { oc: 0.45, rate: 0.9, hold: 0.7, combo: 0.5, kick: 0.5, seal: 0.5, drive: 0.35, miss: 0.04, missLoss: 0.9,
              reach: 0.5, te: 0.5, double: 1.3, call: 0.8, trapOdds: 0.25, trapHit: 1.1, trapMiss: 0.5, level2: 0.5, climbMiss: 0.03,
              stalk: 0.6, crack: 0.5, disguise: 0.8, chop: 0.25, cutSkill: 0.6 };
// (dlFirst: 0 = the scheme sends free linemen straight to the second level / edge; otherwise they clean up any unblocked down lineman first)
// run schemes (PDF): pull = pullers (0 none, 1 backside guard, 2 guard + tackle), kick / reach / combo / hold / seal / drive / climb = multipliers on the RBL effects,
// trap = the puller's man is left alone on purpose and hit from the side
const SCHEMES = {
  insideZone: { name: 'INSIDE ZONE', pull: 0, kick: 0, reach: 0.6, combo: 1.2, hold: 1, seal: 0.8, drive: 1, climb: 1.1 },
  duo:        { name: 'DUO',         pull: 0, kick: 0, reach: 0.4, combo: 1.5, hold: 1.3, seal: 0.6, drive: 1.2, climb: 0.8 },
  power:      { name: 'POWER',       pull: 1, kick: 1.4, reach: 0, combo: 1, hold: 1, seal: 0.8, drive: 1.1, climb: 1 },
  counter:    { name: 'COUNTER',     pull: 2, kick: 1.2, reach: 0, combo: 0.8, hold: 1, seal: 0.6, drive: 1, climb: 1 },
  trap:       { name: 'TRAP',        pull: 1, kick: 0.6, reach: 0, combo: 0.8, hold: 1, seal: 0.8, drive: 0.9, climb: 0.9, trap: true },
  draw:       { name: 'DRAW',        pull: 0, kick: 0, reach: 0, combo: 0.6, hold: 1.1, seal: 0.8, drive: 0.8, climb: 0.9 },   // (a handoff out of a pass set: RBP.draw)
  outsideZone:{ name: 'OUTSIDE ZONE',dlFirst: 0, pull: 0, kick: 0, reach: 1.4, combo: 0.5, hold: 1, seal: 1.5, drive: 1, climb: 0.9 },
  sweep:      { name: 'TOSS SWEEP',  dlFirst: 0, pull: 1, kick: 1, reach: 0, combo: 0.5, hold: 0.9, seal: 1, drive: 1, climb: 1 },
  pinPull:    { name: 'PIN & PULL',  dlFirst: 0, pull: 0, kick: 0, reach: 0.8, combo: 0.5, hold: 1, seal: 1.2, drive: 1, climb: 1 },   // (shotgun pitch; the pullers come from the playbook's read of the front: rbpPinPlan. Only ever called through liveRunCall)
};
const SCHEME_ODDS = { inside: [['insideZone', 0.4], ['duo', 0.15], ['power', 0.2], ['counter', 0.1], ['trap', 0.15]], outside: [['outsideZone', 0.65], ['sweep', 0.35]] };
const pickScheme = outside => { let r = Math.random(); for (const [k, w] of SCHEME_ODDS[outside ? 'outside' : 'inside']) if ((r -= w) < 0) return k; return outside ? 'outsideZone' : 'insideZone'; };
// rating = the lineman's run blocking (linemen: rbk); skill players use their strength
const blockLogic = (o, a = 'rbk') => Math.max(0, Math.min(1, ocSkill() * RBL.oc + (0.5 + ((a === 'rbk' ? rmo(o, a, 'runHole') : rm(o, a, 'block')) - 1) * RBL.rate) * (1 - RBL.oc)));
// one run-block matchup (RUN_BLOCK): his run stop / strength / rush vs his blocker(s)' run block / strength / line logic, height and weight both ways, a double team,
// the scheme's leverage (rblAdj) and the difficulty -> r.runWin (pancaked / driven / sealed / stale / slow / fast / whiff / free), his shed time and the push / drive updateLine reads
const RB_OUT = ['pancaked', 'driven', 'sealed', 'stale', 'slow', 'fast'];
function runBlockRoll(r, sy) {
  const B = RUN_BLOCK, W = B.w, help = rbpLive() && rbp.helpers ? rbp.helpers : null;
  let n = 0, oz = 0;
  const add = b => { n++; oz += W.rbk * rz(b, 'rbk') + W.bstr * rz(b, 'str') + W.rbl * 2 * ((b.rbl ?? 0.5) - 0.5) + W.wt * wz(b) - W.ht * hz(b); };
  for (const b of ols) if (b.assign === r) add(b);
  if (help) for (const b of help) if (b.assign === r && !ols.includes(b) && b !== runner) add(b);
  let win, p = 0;
  if (!n) win = 'free';   // (nobody on him by design: the read key, a free man)
  else if (Math.random() < r.runWhP) win = 'whiff';
  else {
    const e = W.rst * rz(r, 'rst') + W.str * rz(r, 'str') + W.prs * rz(r, 'prs') + W.wt * wz(r) - W.ht * hz(r) - oz / n - (n > 1 ? B.dbl * (n - 1) : 0) - B.adjK * ((r.rblAdj || 0) + (r.pullHold || 0)) + runDiffK(r);
    r.runE = e;
    let tot = 0;
    for (const k of RB_OUT) tot += B.odds[k] * Math.exp(B.sh[k] * B.k * e) * (sy ? (B.sh[k] > 0 ? SHORT_YARDAGE.stuff : B.sh[k] < -0.8 ? SHORT_YARDAGE.big : 1) : 1);
    let roll = Math.random() * tot;
    for (const k of RB_OUT) { const w = B.odds[k] * Math.exp(B.sh[k] * B.k * e) * (sy ? (B.sh[k] > 0 ? SHORT_YARDAGE.stuff : B.sh[k] < -0.8 ? SHORT_YARDAGE.big : 1) : 1); if (k === 'fast') p = w / tot; if (!win && (roll -= w) <= 0) win = k; }
    win = win || 'stale';
  }
  r.runFastP = win === 'free' ? 1 : r.runWhP + (1 - r.runWhP) * p;   // (the bench's T-RUN-SHED reads it)
  const t = B.t[win];
  r.runWin = win; r.runPush = B.push[win] * YD; r.runDrive = B.drive[win] * YD;
  const deK = r.role !== 'DE' ? 1 : win === 'slow' ? DE_MID.runSlow : B.sh[win] <= 0 ? DE_MID.runT : 1;   // (DE_MID: an end doesn't take forever to get off a run block)
  r.shedAt = clock + (t[0] + Math.random() * t[1]) * deK;
}
const RUN_HELP ='WASD / IJKL / arrows run  double-tap W or S juke  V dive  R spin  hold Q stiff arm  hold C truck  hold G protect';

