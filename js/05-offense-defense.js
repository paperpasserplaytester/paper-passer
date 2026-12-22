// --- offense ------------------------------------------------------------------------

// a handoff or a pitch: the QB gets out from under center off the snap (a step or two; a half step in the gun) to hand it off or flip it. He doesn't
// keep backing up in front of the back: after this he steps to the back's path (meshQB) and the back takes it on the move (RUN_MESH)
const RUN_DROP = { time: 0.3, depth: 1.0 * YL, gun: 0.3 * YL };   // s the drop takes; how far back under center / in the gun
function runDrop(dt) {
  const px = qb.x, py = qb.y, p = Math.min(1, clock / RUN_DROP.time), from = qbDepth;
  qb.x = los - from - (shotgun ? RUN_DROP.gun : Math.max(0, UC_OLD + RUN_DROP.depth - from)) * p;   // (under center: measured from the line, so it ends where it always did wherever he lines up)
  qb.face = 1; setVelocity(qb, px, py, dt);
}
// where the QB in the pocket comes to rest if he lets go of the stick now: his forward pocket speed run down at updateQB's own rate (a climb stops on it, not on where he is)
function qbStopX() { const v = Math.max(0, qb.pvx || 0), a = QB_POCKET_ACCEL * Math.max(POCKET_MOVE.accelMin, Math.min(2.2, rm(qb, 'spd', 0.4))); return qb.x + v * v / (2 * a); }
function updateQB(dt) {
  const px = qb.x, py = qb.y;
  if (state === 'drop') {
    // under center: the full drop; in the gun he catches the snap and just takes a short setup step
    const still = tut && (tutStep() || {}).still;   // (the blitz lesson: the QB stands where he is, no drop)
    const p = still ? 1 : Math.min(clock / (shotgun ? SHOTGUN.time : DROP_TIME), 1);
    const from = qbDepth, to = shotgun ? qbDepth + SHOTGUN.step : SIDE.ctl.off === 'cpu' && ai && ai.c2 ? qbpDrop() : DROP_DEPTH + (SIDE.ctl.off === 'cpu' && !tut ? CPU_QB.extraDrop : 0);   // (the computer QB drops a little deeper; CPU2: by the call's 3 / 5 / 7 steps)
    qb.x = still ? los - qbDepth : los - from - (to - from) * p;
    qb.pvx = qb.pvy = 0;
    if (qb.action === 'throw' && qb.act && qb.act.D) deliverTick(qb, qb.act, dt);   // (thrown off the drop: the delivery runs here too)
    if (p >= 1 && state === 'drop') state = 'pocket';
  } else if (state === 'pocket') {
    if (qb.action) updateAction(qb, dt);          // a juke or spin in the pocket
    else if (tut && (tutStep() || {}).still) qb.pvx = qb.pvy = 0;
    else {
      // he can't flip direction on a dime: his velocity builds toward where he wants to go, a reversal takes a beat
      const d = pocketDir(), top = Math.max(effTop(qb, QB_RUN * qbTire(true)) * CARRY_BASE, QB_RUN * POCKET_MOVE.topMin);   // (the same top speed as once he crosses the line; a slow QB still slides around the pocket at a floor)
      const wx = d ? d.x * top * (d.k ?? 1) : 0, wy = d ? d.y * top * (d.k ?? 1) : 0;   // (k = the computer QB's pace to his spot)
      qb.pvx = qb.pvx || 0; qb.pvy = qb.pvy || 0;
      const ax = wx - qb.pvx, ay = wy - qb.pvy, al = Math.hypot(ax, ay), m = QB_POCKET_ACCEL * dt * Math.max(POCKET_MOVE.accelMin, Math.min(2.2, rm(qb, 'spd', 0.4)));   // (a faster QB changes direction faster; a slow one is floored so he can still move behind the line)
      if (al > m) { qb.pvx += ax / al * m; qb.pvy += ay / al * m; } else { qb.pvx = wx; qb.pvy = wy; }
      qb.x += qb.pvx * dt; qb.y += qb.pvy * dt;
    }
    clampField(qb);
  }
  qb.stiff = state === 'pocket' && keys.KeyQ && !qb.action ? (qb.stiff || { t: 0 }) : (runner === qb ? qb.stiff : null);
  setVelocity(qb, px, py, dt);
  if (qb.stiffLock && runner !== qb && updateStiffLock(qb)) return;   // (the pocket QB's hold-off: the carrier's own struggle; once he runs, updateCarrier owns it)
  // eased velocity for throw range only (accuracy on the run still uses his real speed)
  // (the drop itself doesn't count: it starts from standing once he's set in the pocket)
  const ease = state === 'pocket' ? Math.min(1, dt / SCRAMBLE_RANGE_EASE) : 0;
  qb.rvx = ease ? (qb.rvx || 0) + (qb.vx - (qb.rvx || 0)) * ease : 0;
  qb.rvy = ease ? (qb.rvy || 0) + (qb.vy - (qb.rvy || 0)) * ease : 0;
  qb.face = aim && thrower() === qb && runner !== qb ? throwFaceFor(qb, throwTarget().x) : qb.action === 'throw' && qb.act && qb.act.face ? qb.act.face : 1;   // (aiming behind him: he turns to look at it; through the delivery: where he is throwing)
  if (throwQueued && (state !== 'drop' || !snapFly || clock >= snapFly.dur)) { if (state === 'drop' || state === 'pocket') { if (throwQueuedAim) { aim = throwQueuedAim; throwQueuedAim = null; } throwBall(); } throwQueued = false; }   // (the early throw goes now that the snap has arrived)
  qb.snapK = state === 'drop' && snapFly && clock < snapFly.dur ? Math.max(0.001, clock / snapFly.dur) : 0;   // (the snap is on its way: arms at his sides, then hands out to clap onto it)
  qb.cradle = (!!aim || state === 'drop' || state === 'pocket') && !qb.action && !qb.stiff && !qb.snapK;
  qb.ready = qb.cradle && !!aim && runner !== qb;   // aiming: the chest hold raised just a little, ready to throw
  lineCheck();   // (any part of him past the line: a QB run, the throw gone for the play)
}

// A hard cut can fool the defender on him: on a double move he usually bites on the fake,
// and now and then a cut breaks his ankles (frozen in place, or down on the seat of his pants).
// Where a defensive back's eyes are: on his receiver (man coverage), on the QB (zone), and once the
// ball is thrown on the ball (receiver near him) or the receiver (further away).
// Eyes on the receiver = tighter coverage and he almost never bites on moves (he sees the whole route);
// eyes on the QB = a beat slower on the receiver and the one who falls for double moves.
const lookingAt = d => d.eyes || (d.man ? 'receiver' : 'qb');
const lagOf = d => d.lag * (lookingAt(d) === 'receiver' ? 0.6 : lookingAt(d) === 'qb' ? 1.15 : 1) / covOf(d) * cpuDK(d, 'dbReact') / (d.role === 'LB' ? cpuDK(d, 'lbRead') : 1);   // (CPU DB REACTION: to breaks too) (CPU LB READS: a backer's pass read)   // (better cover men read it sooner)
// coverage quality x: the difficulty (d.covD), how good the whole defense is, star cover men (star linebackers most of all),
// and a corner who won his jam at the line (d.cov is set per play in rateDefense)
const COVER_SKILL = { team: 0.025, star: 0.06, lb: 1.8, jam: 2.1, speed: 0.5 };   // (jam: a won jam makes him much better in coverage the rest of the play)
const ROUTE_END = { after: 0.8, deep: 0.5, apart: 6, reread: 1.4, keepK: 4, awrMin: 1, look: 0.8, room: 8, lane: 4, laneK: 1.2, moveK: 0.15, noise: 3 };   // apart = yd a spot is kept from every other catcher (now and where he is headed, look s ahead); an aware man (rm awr >= awrMin) picks a spot every reread s by room from the nearest defender (capped room yd) + laneK x the throwing lane (capped lane yd) - moveK x yd moved, + noise x (2 - rm) of luck; a low-aware man keeps the drift below, spacing still obeyed. A direction is held: both re-read it only every reread s, and a spot the way he is already going is worth keepK more
// the spots an aware receiver weighs (yd from where he is: along the field, across): stay, a ring at 4, a ring at 7
const ROUTE_END_CAND = [[0, 0]]; for (const R of [4, 7]) for (let i = 0; i < 8; i++) ROUTE_END_CAND.push([R * Math.cos(i * Math.PI / 4), R * Math.sin(i * Math.PI / 4)]);   // a receiver who has run his whole route (not a stop route) while the QB still holds it: after `after` s he goes deep (odds `deep`) or works toward the QB's side
const COVER_FADE = { after: 2.5, per: 0.07, min: 0.55 };   // coverage skill x (1 - per) for every second a play runs past `after` s (floor min): the longer a play lasts, the worse the coverage
const covOf = d => (d.cov || 1) * (d.man && abilOn(d, 'mirror') ? ABIL_FX.mirror : 1) * (d.jamWon ? COVER_SKILL.jam : 1) * (tut ? 1 : Math.max(COVER_FADE.min, 1 - COVER_FADE.per * Math.max(0, clock - COVER_FADE.after)));
const COVER_YOU_DEF = 1;   // x the computer's coverage speed while you play defense (1 = the original quality)
const covSpeed = d => (1 + (covOf(d) / (d.covD || 1) - 1) * COVER_SKILL.speed) * (1 + passHeat() * PASS_STREAK.cover) * (SIDE.ctl.off === 'cpu' && !tut ? COVER_YOU_DEF : 1);   // (only part of it shows up as straight-line speed, and none of the difficulty's share: a DB's legs are the same on every level)
const glancing = d => d.glanceP === runPid && clock < d.glanceUntil;   // (a man DB peeking at the QB on a double move: dbPeek)
const dbEyes = d => glancing(d) ? 'qb' : lookingAt(d);   // (where his eyes really are: the fakes and the route read go by this)
const biteMult = d => (dbEyes(d) === 'receiver' ? 0.25 : dbEyes(d) === 'qb' ? 2.4 : 1.2) * cpuDK(d, 'fakeBite');   // (CPU FAKE BITES)
// his head is not on his man: a man defender looking at the QB or the ball (or peeking, or turned round), a zone man not yet reading the route
const rrBlind = d => glancing(d) || (d.man ? d.headTo === 'qb' || d.headTo === 'ball' || dbEyes(d) !== 'receiver' : d.headTo !== 'zone');
// the receiver looks back to the QB on a double move's first half: a CPU man DB may look with him (CPU DB PEEKS, less the better his awareness)
function dbPeek(r) {
  for (const d of back7) {
    if (d.man !== r || d.blitz || d.action || diffMineP(d) || udCtl(d)) continue;
    const z = diffAwrZ(d, rz(d, 'cov'));
    if (Math.random() < cpuDK(d, 'dbGlance') * Math.max(0.4, Math.min(1.6, 1 - 0.3 * z))) { d.glanceP = runPid; d.glanceUntil = r.relLook; }
  }
}

// --- receiver releases & route technique (Receiver_Releases.pdf) ---
// Every route: release (off the line), stem, break (top of the route), finish. At the snap each receiver reads the look in front of him
// (pickRelease): press man with inside / outside / square leverage, off man, zone, a linebacker to avoid (chip), or a stack / bunch
// partner, and a blitz on top (hot). AWARENESS = odds he picks a release that suits the look (and, among those, the one that suits his
// ratings); AGILITY and SPEED (STRENGTH for hand moves) win it. Against press it's the PDF's roll vs the man's STRENGTH + COVERAGE
// (relDecide): clean (the corner lunges at air), delayed (a hand fight, a beat slower) or jammed (landJam). Off / zone looks have no roll.
// Each release is footwork (REL_MOVES steps: [seconds, downfield, lateral (+ = his release side), x top speed, pose, roll here]) drawn
// with REL_POSE through poseFx. Top of the route: routeTech (throttle down, sink the hips, head & shoulder fake, stutter at the top),
// stackDrift (stack the defender on long stems), the head snapping round to the QB (p.relLook), work back to the QB (stop routes).
// Double moves: route.dbl (SOLO) -> dblMove / dblCheck: pace (a real-looking stop or cut, then a burst), eyes (looks for the QB), shoulders
// (leans into the fake), all sold better by agility / awareness / speed (sellK); the cover man rolls COVERAGE (+ eyes / disciplined deep
// zone) vs it: sold (long bite), a step (short bite), nothing, or he reads it and jumps the second move (d.readOn, in fooled).
const REL = {
  latAcc: 45,   // yd/s/s (x accelK) the release's sideways speed can change, so a jab the other way plants through zero
  pressYd: 2.6, levYd: 0.25, stackYd: 2.4, chipYd: 2.5, chipAhead: 5,   // press = a man defender this close at the snap; square = shaded under levYd; stack = a teammate this close sideways; chip = a backer this close / ahead
  smart: { base: 0.3, per: 0.09, min: 0.1, max: 0.95 },   // odds he picks a release that suits the look: base + per x (awareness - 9)
  fit: 1.25,                 // among those he leans to the one that suits him: weight x fit per rating point over 9
  cleanStumble: 0.5,         // x the odds a cleanly beaten press man also stumbles
  win: 2.9, hold: -0.6, noise: 2.5, base: 0, body: 1,   // roll (body = x log(jamBody): size / strength edge): base + receiver total - press total + noise (points over each one's position average); over win = clean, over hold = delayed, else jammed
  good: 1, poor: -1.5,       // a release that suits the look / a poor one for it
  read: 12, readPen: 1.5,    // a man with this much COVERAGE reads fakes (jab / stutter / rocker / diamond)
  weakPress: 6,              // a speed release beats a man whose press (str + cov average) is under this outright
  bottleneck: 2,             // Bottleneck X-Factor: + press
  beat: 1.5,                 // x JAM.missStep: how long a corner beaten clean is lost (lunging toward the fake)
  delay: { slow: 0.3, stick: 1.0 },   // delayed: x (1 - slow) through the rest of the release; the corner stays on him stick s
  quick: 1.0,                // slow releases (stutter, rocker, diamond) vs the blitz or on a quick route: - this
  attackBite: 1.4,           // attacked the cushion: x odds his man bites on a head fake (+ SELL.attack on double moves)
  freeAccel: 1.15,           // free release: x accel off the line
  zoneJam: 0.35,             // a zone defender at the line lands his jam this x as often on a man who picked the right release
  call: false,               // callouts on a clean release vs press
  firstStep: 1.5,            // First Step STAR FACTOR: + to his release roll vs press
  // repertoire: the relQ a man needs to know a release (unlisted = everyone knows it); a look whose releases he doesn't know falls back to these
  rep: { jab: 0.1, stutter: 0.15, rip: 0.2, club: 0.2, swim: 0.25, swipe: 0.25, jabGo: 0.25, stemBend: 0.25, rub: 0.2, switch: 0.2, slip: 0.3, hop: 0.3, bang: 0.3,
         rocker: 0.35, pushPull: 0.35, crossFace: 0.4, hesi: 0.45, shake: 0.45, dblSwipe: 0.5, diamond: 0.52 },
  repFall: { press: 'speed', other: 'free' },
  sig: 2.5,                  // his signature release (a hash of his name among the ones he knows): x weight when it suits the look
};
// release looks (looks only): the lower body plays the footwork, the upper body what is really in front of him, both decided in relStep
const REL_ANIM = {
  handYd: 1.6,               // yd: the press man's hands can be on him (hand work shows only then)
  ease: 0.12,                // s an upper-body channel (hands there / a man watching) takes to ease in or out
  late: 0.35,                // share of a step a poor releaser's hands come late (x (1 - relQ))
  fakeAlone: 0.35,           // a fake's body sell with nobody watching him, x
  qPer: 0.22, qMix: [0.4, 0.3, 0.3],   // relQ = 0.5 + qPer x (agility, strength, awareness z-scores mixed by qMix), 0-1
  amp: [0.6, 1.15],          // body sell x at relQ 0 / 1
  snap: [1.35, 0.75],        // pose time warp (k ^ this) at relQ 0 / 1: poor = slow into it, good = snaps into it
  wide: [1.3, 0.95],         // leg spread x at relQ 0 / 1 (poor = wide, choppy steps)
  jamT: 0.55,                // s the receiver's knocked-back look after a jam lands
  turnD: 1.5,                // a clean win this far past REL.win turns the press man all the way around
  spar: 0.6,                 // s both men's spar look on a delayed release
  pump: [[2, -9, 1.35, 0.9], [-1, -10.5, 1.55, 0.9]],   // arms the hand work eases out of / into (close to the running arms)
  glance: { every: 2.6, share: 0.22, yaw: 0.5 },   // pre-snap: a look at the press man every s, for this share of it, this far round (rad)
};
const relQ = r => Math.max(0, Math.min(1, 0.5 + REL_ANIM.qPer * (REL_ANIM.qMix[0] * rz(r, 'agi') + REL_ANIM.qMix[1] * rz(r, 'str') + REL_ANIM.qMix[2] * rz(r, 'awr'))));
const relQAt = (at, grp) => { const A = RATING_AVG[grp], z = a => at && A && at[a] != null ? (at[a] - A[a]) / RATING.spread : 0;   // (relQ from a roster entry's ratings: the card, the signature)
  return Math.max(0, Math.min(1, 0.5 + REL_ANIM.qPer * (REL_ANIM.qMix[0] * z('agi') + REL_ANIM.qMix[1] * z('str') + REL_ANIM.qMix[2] * z('awr')))); };
const relKnows = (n, q) => !(REL.rep[n] > q);
const REL_SIG_POOL = ['jabGo', 'rip', 'swim', 'club', 'crossFace', 'stutter', 'rocker', 'slip', 'diamond', 'hesi', 'swipe', 'dblSwipe', 'pushPull', 'hop', 'shake', 'stemBend'];
function relSig(name, at, grp) {   // his signature release: a hash of his name among the releases his ratings know (null = no name / none known)
  if (!name || (grp !== 'WR' && grp !== 'TE')) return null;
  const q = relQAt(at, grp); let n = 0;
  for (let i = 0; i < REL_SIG_POOL.length; i++) if (relKnows(REL_SIG_POOL[i], q)) n++;
  if (!n) return null;
  let k = Math.floor(abilHash(name + ':rel') * n);
  for (let i = 0; i < REL_SIG_POOL.length; i++) if (relKnows(REL_SIG_POOL[i], q) && k-- === 0) return REL_SIG_POOL[i];
  return null;
}
const REL_MOVES = {
  speed:     { type: 'speed', name: 'SPEED RELEASE', steps: [[0.42, 1, 0.45, 1.05, 'burst', 1]] },
  quick:     { type: 'speed', name: 'QUICK RELEASE', steps: [[0.25, 1, 0.3, 1.05, 'burst', 1]] },
  jab:       { type: 'fake', name: 'JAB STEP', steps: [[0.15, 0.25, -1, 0.6, 'jab', 1], [0.3, 1, 0.55, 0.95, 'burst']] },
  jabGo:     { type: 'fake', name: 'JAB & GO', steps: [[0.15, 0.25, -1, 0.6, 'jab', 1], [0.32, 1, 0.65, 0.95, 'rip']] },
  stutter:   { type: 'fake', name: 'STUTTER RELEASE', slow: true, steps: [[0.32, 0.2, 0, 0.3, 'stutter', 1], [0.3, 1, 0.35, 1.02, 'burst']] },
  rocker:    { type: 'fake', name: 'ROCKER STEP', slow: true, steps: [[0.2, -0.6, 0, 0.35, 'rock', 1], [0.32, 1, 0.3, 1.02, 'burst']] },
  slip:      { type: 'fake', name: 'SLIP RELEASE', steps: [[0.28, 0.35, 1, 0.75, 'slip', 1], [0.22, 1, 0.2, 0.95, 'burst']] },
  crossFace: { type: 'fake', name: 'CROSS-FACE', steps: [[0.14, 0.3, -0.6, 0.6, 'jab', 1], [0.34, 0.8, 0.9, 0.92, 'club']] },
  diamond:   { type: 'combo', name: 'DIAMOND RELEASE', slow: true, steps: [[0.15, 0.3, -1, 0.6, 'jab'], [0.2, 0.2, 1, 0.6, 'jab'], [0.17, 0.4, -0.6, 0.6, 'jab', 1], [0.3, 1, 0.3, 0.98, 'burst']] },
  swim:      { type: 'hands', name: 'SWIM RELEASE', steps: [[0.12, 0.6, 0.3, 0.6, 'hands'], [0.3, 1, 0.6, 0.9, 'swim', 1]] },
  rip:       { type: 'hands', name: 'RIP RELEASE', steps: [[0.12, 0.6, 0.3, 0.6, 'hands'], [0.3, 1, 0.6, 0.9, 'rip', 1]] },
  club:      { type: 'hands', name: 'CLUB RELEASE', steps: [[0.12, 0.6, 0.3, 0.6, 'hands'], [0.28, 1, 0.5, 0.9, 'club', 1]] },
  free:      { type: 'free', steps: [[0.3, 1, 0.15, 1.02, 'burst']] },        // free release: full speed into the stem
  attack:    { type: 'free', at: true, steps: [[0.5, 1, 0, 1.04, 'burst']] },   // attack the cushion: straight at the off man
  climb:     { type: 'free', steps: [[0.45, 1, 0.25, 1, 'burst']] },             // zone release: an angle to his landmark
  chip:      { type: 'free', steps: [[0.35, 0.8, 0.7, 0.95, 'burst']] },         // widen / tighten around a backer's chip
  stack:     { type: 'free', steps: [[0.4, 0.9, 0.6, 1, 'burst']] },             // the back man of a stack goes opposite the front one
  hesi:      { type: 'fake', name: 'HESITATION', slow: true, steps: [[0.22, 0.1, 0, 0.15, 'hesi', 1], [0.3, 1, 0.35, 1.06, 'burst']] },   // dead stop off the line, then gone
  swipe:     { type: 'hands', name: 'SWIPE RELEASE', steps: [[0.12, 0.6, 0.3, 0.6, 'hands'], [0.28, 1, 0.5, 0.92, 'swipe', 1]] },     // the near hand chops his hands down
  dblSwipe:  { type: 'hands', name: 'DOUBLE SWIPE', steps: [[0.12, 0.6, 0.3, 0.6, 'hands'], [0.15, 0.6, 0.4, 0.7, 'swipe'], [0.26, 1, 0.5, 0.9, 'swipe2', 1]] },
  pushPull:  { type: 'hands', name: 'PUSH-PULL', steps: [[0.18, 0.5, 0.1, 0.5, 'push'], [0.26, 1, 0.7, 0.95, 'pull', 1]] },        // lean into him, then yank past
  hop:       { type: 'fake', name: 'HOP RELEASE', steps: [[0.2, 0.15, 0, 0.3, 'hop', 1], [0.3, 1, 0.45, 1.02, 'burst']] },          // a two-foot reset of his feet, then a side
  shake:     { type: 'fake', name: 'SHAKE RELEASE', steps: [[0.12, 0.25, -1, 0.65, 'jab'], [0.12, 0.25, 1, 0.65, 'jab', 1], [0.3, 1, 0.5, 0.98, 'burst']] },   // a quick jab-jab-go
  stemBend:  { type: 'free', steps: [[0.3, 1, 0.55, 1.02, 'bend'], [0.2, 1, -0.15, 1.02, 'burst']] },   // off coverage: angle at his leverage, then straighten
  arc:       { type: 'free', steps: [[0.5, 0.6, 1, 0.95, 'burst']] },             // a TE's wide loop round the end
  flex:      { type: 'free', steps: [[0.4, 0.9, 0.5, 1, 'burst']] },              // a TE's flex release into the seam
  bang:      { type: 'free', steps: [[0.25, 0.4, -0.3, 0.55, 'chipHit'], [0.35, 1, 0.4, 0.95, 'burst']] },   // a TE chips the end, then releases
  rub:       { type: 'free', steps: [[0.4, 0.85, -0.7, 0.98, 'burst']] },         // bunch / stack: cross under the teammate
  switch:    { type: 'free', steps: [[0.42, 0.9, 0.75, 1, 'burst']] },            // bunch / stack: swap sides with him
};
// the look -> every release he might try, the right ones, the poor ones (PDF 5); L = release side (+1 inside, -1 outside, 0 = his route's way)
const REL_PRESS = ['speed', 'jab', 'jabGo', 'stutter', 'rocker', 'swim', 'rip', 'club', 'slip', 'crossFace', 'diamond', 'hesi', 'swipe', 'dblSwipe', 'pushPull', 'hop', 'shake'];
const REL_LOOK = {
  pressIn:  { all: REL_PRESS, good: ['jabGo', 'rip', 'swim', 'speed', 'swipe', 'shake'], poor: ['slip', 'stutter', 'hop'], L: -1 },
  pressOut: { all: REL_PRESS, good: ['crossFace', 'jab', 'speed', 'swipe', 'pushPull'], poor: ['rip'], L: 1 },
  pressSq:  { all: REL_PRESS, good: ['stutter', 'rocker', 'swim', 'club', 'diamond', 'hesi', 'hop', 'dblSwipe'], poor: ['speed'], L: 0 },
  off:      { all: ['free', 'attack', 'speed', 'jab', 'stutter', 'swim', 'rip', 'stemBend', 'hesi'], good: ['free', 'attack', 'stemBend'], poor: ['swim', 'rip', 'club'], L: 0 },
  zone:     { all: ['climb', 'free', 'speed', 'jab', 'stutter', 'rocker'], good: ['climb', 'free'], poor: ['jab', 'stutter', 'rocker', 'diamond'], L: 0 },
  chip:     { all: ['chip', 'climb', 'free'], good: ['chip'], poor: ['free'], L: 0 },
  stack:    { all: ['stack', 'free', 'climb', 'rub', 'switch'], good: ['stack', 'rub', 'switch'], poor: [], L: 0 },
  te:       { all: ['arc', 'flex', 'bang', 'climb', 'free'], good: ['arc', 'flex', 'bang'], poor: ['free'], L: 0 },   // a TE off the line with no press man and no backer to chip
};
// top of the route (PDF 3)
const TOP = {
  sink: 0.7,                                        // yd before a sharp break (or a stop): the hips sink
  throttle: { yd: 1.8, floor: 0.45, decel: 10 },    // stop routes / stop-type double moves: a smooth slow-down over the last yd (to x top, decel yd/s per s)
  fake: { base: 0.15, per: 0.07, awr: 0.03, yd: 0.5, dur: 0.5, bite: 0.2, odds: 0.35 },   // head & shoulder fake AT a breaking cut (within yd of it), left / right, dur s long: odds = base + per x (agility - 9) + awr x (awareness - 9); the man on him bites bite s x sellK, odds x biteMult / coverage
  stutter: { base: 0.05, per: 0.05, yd: 1.3, t: 0.18, freeze: 0.12, odds: 0.3 },   // stutter at the top of a vertical break (post / corner): odds as fake; freezes the man on him freeze s x sellK
  stack: { min: 8, ahead: 10, max: 1.1, per: 0.12, freeze: 0.12 },   // stems min+ yd: drift onto the deep man's line (up to max yd, x awareness); stacked at the break = he's frozen a beat
  look: 0.55,                                       // s the head snaps round to the QB after a quick / stop break
  workBack: { yd: 0.9, speed: 2.2 },                // a settled stop route works back toward the QB this far (yd/s)
};
// double moves (PDF 4)
const SELL = {
  agi: 0.25, awr: 0.18, spd: 0.08, xf: 1.15, min: 0.6, max: 1.6,   // sellK: how well he sells it (RATE_K-style per rating step); Route Technician x xf
  hold: 0.22, holdK: 0.6, floor: 0.12,              // stop-type first move: a real-looking stop, hold s x (1 + holdK x (sell - 1)) at x floor top speed
  look: 0.45,                                       // s he looks back for the QB on the fake (eyes and head)
  burst: 1.9, burstT: 0.45,                         // second move: x accel for burstT s (slow, then go)
  soldPts: 6, noise: 2.5, attack: 1, xfPts: 1,      // the check (points over position average): (0.45 agility + 0.3 awareness + 0.25 speed) + soldPts x (sell - 1) (+ attacked cushion / Route Technician) + noise
  eyesMan: 1.0, eyesQb: -2.5, zoneDeep: 1.2,          // ...vs COVERAGE + these: eyes on the receiver (disciplined), on the QB (reads the eyes: bites), a deep zone (disciplined)
  stumbleSpeed: 1,   // a DB's stumble from a route / release plays at this pace (1 = real speed: it's cut short instead, DB_STUMBLE.cut)
  big: 2.5, narrow: 0, readAt: -1.8, stumble: 0.3,   // diff over big = sold, over narrow = a step, under readAt (with REL.read coverage, or 2 more) = he reads it; stumble = x sellK chance a sold one leaves the DB stumbling
  bite: { big: 0.6, narrow: 0.25, speed: 0.75, freeze: 0.22 },   // (the DB's reaction time to recover: shorter bites, not a faster DB)   // bite s (x sellK), drift speed on the fake (x his top); sold: freeze odds (x sellK)
  readT: 1.4, readSpd: 1.06,                        // read it: runs the second move's line for readT s at x top
  range: 6,                                         // yd: cover men this close play into it
};
// release / top-of-route poses (sprite space, +x = the way he faces; L = world-y side): R lean, tx/ty shift, sx/sy squash, legs, arms [sx, sy, a, bend]
const REL_POSE = {
  burst:    k => ({ R: 0.3 * (1 - 0.4 * k) + 0.12 * (1 - smooth01(Math.min(1, k * 3))), ty: 1.4 * (1 - smooth01(Math.min(1, k * 2.5))) }),   // (a low drive step out of the stance, then the lean of the sprint)
  jab:      (k, L) => ({ R: 0.1, ty: 1.3 * L * Math.sin(Math.PI * k), sy: 0.95, legs: [[-3, 0.2, 0.25], [5, -0.75, 0.5]] }),
  stutter:  k => { const c = Math.sin(Math.PI * 8 * k); return { R: 0.12, ty: 1 + 0.4 * Math.abs(c), legs: [[-2.5, 0.15 + 0.3 * c, 0.35], [2.5, -0.15 - 0.3 * c, 0.35]] }; },   // (chopping feet in place)
  rock:     k => ({ R: -0.22 * Math.sin(Math.PI * Math.min(1, k * 1.3)), tx: -1.5 * Math.sin(Math.PI * k), legs: [[-5, 0.55, 0.35], [2.5, -0.15, 0.1]] }),
  hands:    () => ({ R: 0.16, ty: 0.8, legs: [[-3.5, 0.3, 0.3], [3, -0.35, 0.35]], arms: [[2, -10, -0.2, 1.1], [-1, -10.5, -0.1, 1.1]] }),   // (feet set, both hands up in front ready for his)
  swim:     k => ({ R: 0.2 + 0.1 * Math.sin(Math.PI * k), arms: [[2, -10.5, -0.6 - 1.8 * smooth01(Math.min(1, k * 1.6)), 0.5], [-1, -10, 0.25 + 0.5 * smooth01(Math.min(1, k * 2)), 0.8]] }),   // (the near arm over the top of his, the far hand presses his arm down)
  rip:      k => ({ R: 0.38, sy: 0.93, arms: [[2, -9, 1.3 - 2.8 * smooth01(Math.min(1, k * 1.5)), -0.35], [-1, -10.5, 2.3, 0.5]] }),
  club:     k => ({ R: 0.22, arms: [[-1, -10.5, -1.4 + 2.6 * smooth01(Math.min(1, k * 1.8)), 0.3], [2, -9, 0.5, -0.4]] }),
  slip:     (k, L) => ({ R: 0.06, sx: 0.78, ty: 0.8 * L, legs: [[-4, 0.35, 0.15], [4, -0.35, 0.15]] }),
  sink:     () => ({ ty: 2.4, R: 0.12, sy: 0.96 }),
  shoulder: (k, L) => ({ R: 0.14, sx: 0.85 }),   // (the head turns sideways: see headFakeTurn in drawPlayer)
  // a Career receiver's hands (pcrRrQ / pcrRrPush / pcrRrStep): swat = the near forearm chops down across the hand on him, lost = it lands on a locked
  // arm and his shoulder is tugged back, pop = the bent forearm's short pop at chest height, push = the arm locked straight out, reroute = leaning into the jam
  swat:     k => ({ R: 0.08, arms: [[-1, -10.5, -1.2 + 2.6 * smooth01(Math.min(1, k * 2.2)), 0.5], [2, -9, 0.4, -0.3]] }),
  swatLost: k => ({ R: -0.18 * Math.sin(Math.PI * Math.min(1, k * 1.4)), tx: -1 * Math.sin(Math.PI * k), arms: [[-1, -10.5, -1.2 + 1.4 * smooth01(Math.min(1, k * 2)), 0.5], [2, -9, 0.4, -0.3]] }),
  pop:      k => ({ R: 0.1, arms: [[2, -10, 0.6 - 0.8 * Math.sin(Math.PI * Math.min(1, k * 1.6)), 1.3], [-1, -10.5, 1.6, 0.6]] }),
  push:     k => ({ R: 0.22 * smooth01(Math.min(1, k * 2)), arms: [[2, -10, -0.15, 0.05 + 1.1 * (1 - smooth01(Math.min(1, k * 2.5)))], [-1, -10.5, 1.4, 0.6]] }),
  reroute:  (k, L) => ({ R: 0.2, sx: 0.9, ty: 0.9 * L, legs: [[-4, 0.4, 0.2], [3, -0.4, 0.2]], arms: [[2, -10, -0.4, 0.9], [-1, -10.5, -0.2, 0.9]] }),
  // a cover man's (relDecide's jam results for every press man, a Career defensive back's hands, rrTick's bite): jamTwo = both hands punched into the chest, jamOne = one stiff
  // hand on the shoulder steering him wide, jamMiss = lunged past him at air, spar = forearms sparring at the top of the route, tug = a fist on the jersey (the flag's look),
  // beaten = one arm reaching back, a half stumble, then the head down into the sprint
  jamTwo:   k => ({ R: 0.24 * smooth01(Math.min(1, k * 2.5)), arms: [[2, -10, -0.1, 0.05 + 1.1 * (1 - smooth01(Math.min(1, k * 3)))], [-1, -10.5, -0.05, 0.05 + 1.1 * (1 - smooth01(Math.min(1, k * 3)))]] }),
  jamOne:   (k, L) => ({ R: 0.16, ty: 0.6 * L, arms: [[2, -10.5, -0.35, 0.1 + 0.9 * (1 - smooth01(Math.min(1, k * 3)))], [-1, -10.5, 1.4, 0.6]] }),
  jamMiss:  (k, L) => ({ R: 0.42 * Math.sin(Math.PI * Math.min(1, k * 1.2)), tx: 2 * Math.sin(Math.PI * k), ty: 1.2 * L, sy: 0.94, arms: [[2, -9, -0.25, 0.25], [-1, -10.5, -0.35, 0.3]], legs: [[5, -0.6, 0.35], [-4, 0.45, 0.3]] }),
  spar:     k => ({ R: 0.12, arms: [[2, -10, 0.5 - 0.9 * Math.sin(Math.PI * Math.min(1, k * 2)), 1.2], [-1, -10.5, 0.5 - 0.9 * Math.sin(Math.PI * Math.min(1, Math.max(0, k * 2 - 0.6))), 1.2]] }),
  tug:      k => ({ R: -0.14 * Math.sin(Math.PI * Math.min(1, k * 1.5)), tx: -0.8 * Math.sin(Math.PI * k), arms: [[2, -9.5, -0.3 + 0.5 * smooth01(Math.min(1, k * 2)), 0.9], [-1, -10.5, 1.3, 0.6]] }),
  hesi:     k => ({ R: -0.06 + 0.1 * smooth01(Math.max(0, k * 1.5 - 0.5)), ty: 1.8 * Math.sin(Math.PI * Math.min(1, k * 1.2)), sy: 0.95, legs: [[-4.5, 0.45, 0.45], [4, -0.5, 0.45]] }),   // (sinks and freezes, then leans out of it)
  swipe:    k => ({ R: 0.14, arms: [[2, -10.5, -1.1 + 2.5 * smooth01(Math.min(1, k * 2.2)), 0.45], [-1, -10.5, 0.4, 0.8]] }),   // (the near forearm chops down across his hands)
  swipe2:   k => ({ R: 0.18, arms: [[2, -9, 1.2, 0.6], [-1, -10.5, -1.1 + 2.5 * smooth01(Math.min(1, k * 2.2)), 0.45]] }),     // (then the far one)
  pull:     (k, L) => ({ R: 0.36 * smooth01(Math.min(1, k * 2)), ty: 0.9 * L * smooth01(k), arms: [[2, -10, -0.2 + 1.7 * smooth01(Math.min(1, k * 1.8)), 0.4], [-1, -10.5, 1.2, 0.7]] }),   // (yanks his hand off and leans past)
  hop:      k => ({ ty: -2.2 * Math.sin(Math.PI * k), R: 0.05, legs: [[-2, 0.25 + 0.35 * Math.sin(Math.PI * k), 0.9 * Math.sin(Math.PI * k)], [2, 0.15 + 0.35 * Math.sin(Math.PI * k), 0.9 * Math.sin(Math.PI * k)]] }),   // (both feet off, tucked, and down set)
  bend:     (k, L) => ({ R: 0.26, ty: 0.7 * L * Math.sin(Math.PI * k) }),   // (leaning into the angle at his leverage)
  chipHit:  k => ({ R: 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.3)), sx: 0.92, arms: [[2, -10, -0.1, 0.4 + 0.7 * (1 - smooth01(Math.min(1, k * 2.5)))], [-1, -10.5, 0, 0.9]] }),   // (a shoulder and a pop into the end)
  // the receiver knocked back by a jam: popped upright, shoulders turned, the back foot catches him (the hand fight draws his arms)
  jammed:   (k, L) => ({ R: -0.3 * Math.sin(Math.PI * Math.min(1, k * 1.6)), tx: -1.5 * Math.sin(Math.PI * k), ty: 0.8 * L * Math.sin(Math.PI * k), sx: 1 - 0.18 * Math.sin(Math.PI * k), legs: [[-5, 0.5, 0.4], [3, -0.2, 0.3]] }),
  // a press man beaten clean: hips opened the wrong way then flipped, or turned all the way round to chase
  hipsWrong: (k, L) => ({ R: 0.18 * Math.sin(Math.PI * Math.min(1, k * 1.4)), sx: 1 - 0.2 * Math.sin(Math.PI * k), ty: 1 * L * Math.sin(Math.PI * k), legs: [[4, -0.5, 0.3], [-3, 0.6, 0.35]], arms: [[2, -9.5, 0.4, 0.5], [-1, -10.5, 1.3, 0.6]] }),
  turned:   k => ({ R: 0.2 * Math.sin(Math.PI * k), tw: Math.cos(Math.PI * Math.sin(Math.PI * k)), arms: [[2, -10, -0.5 + 0.6 * k, 0.3], [-1, -10.5, 1.3, 0.6]] }),
  beaten:   k => ({ R: k < 0.5 ? -0.18 * Math.sin(Math.PI * k * 2) : 0.34 * smooth01((k - 0.5) * 2), tx: -1 * Math.sin(Math.PI * Math.min(1, k * 2)), arms: [[2, -10, -0.6 + 0.4 * k, 0.2], [-1, -10.5, 1.4, 0.6]] }),
};
const rpt = (p, a) => (p && p.grp && RATING_AVG[p.grp] && RATING_AVG[p.grp][a] != null ? RATING_AVG[p.grp][a] : 9) + rz(p, a) * RATING.spread;   // rating points (1-15 scale)
const sellK = r => Math.max(SELL.min, Math.min(SELL.max, rm(r, 'agi', SELL.agi) * rm(r, 'awr', SELL.awr) * rm(r, 'spd', SELL.spd) * (xfOn(r, 'stepAhead') ? SELL.xf : 1)) * (xfOn(r, 'doubleDutch') ? ABIL_FX.doubleDutch : 1));   // (Double Dutch: every DB bites on his first move)
const setRelFx = (r, kind, dur, L = 0) => { r.relFx = { kind, t: clock, dur, L }; };
const coverMan = (r, yd) => back7.find(d => d.man === r && !d.action && !d.blitz) || back7.filter(d => !d.blitz && !d.action && dist(d, r) < yd * YD).sort((a, b) => dist(a, r) - dist(b, r))[0];
const REL_ARM_NEAR = 3 * YD;   // a contact look's arms / a fake's full sell need an opponent this close
// the upper body's channels (hands on him / a man watching him) are 0 / 1 targets switched in the step at an age of the look (ht / wt, s after f.t, so a replay's
// shifted t keeps them), eased over REL_ANIM.ease from the weight they had when they switched (h0 / w0)
const relChan = (a, t0, v0, age) => a == null ? 0 : v0 + (a - v0) * smooth01((age - t0) / REL_ANIM.ease);
const REL_FAKE = { jab: 1, stutter: 1, rock: 1, slip: 1, hesi: 1, hop: 1 };   // (body fakes: sold only as hard as someone is there to sell them to)
function relFoe(p) {   // an opponent close enough for a contact look's arms
  const A = p.team === 'def' ? recs : back7, r2 = REL_ARM_NEAR * REL_ARM_NEAR;
  for (let i = 0; i < A.length; i++) { const o = A[i], dx = o.x - p.x, dy = o.y - p.y; if (dx * dx + dy * dy < r2) return true; }
  return false;
}
function relPose(p, ac) {
  const f = p.relFx, P = f && REL_POSE[f.kind];
  if (!P || p.action || p.hasBall) return null;
  const age = ac - f.t;
  if (age < 0 || age > f.dur) return null;
  const A = REL_ANIM, e = Math.min(0.07, f.dur / 3), w = smooth01(age / e) * (1 - smooth01((age - f.dur + e) / e));
  const rl = !!f.rl, qq = f.q == null ? 0.5 : f.q;
  const k0 = age / f.dur, q = P(rl ? Math.pow(k0, A.snap[0] + (A.snap[1] - A.snap[0]) * qq) : k0, f.L || 0);
  let amp = 1, hw = 0, arms = q.arms, legs = w > 0.35 ? q.legs : null;
  if (rl) {   // (a release step: sharper by relQ, fakes sold to whoever is watching, hand work only on hands that are there)
    amp = A.amp[0] + (A.amp[1] - A.amp[0]) * qq;
    if (REL_FAKE[f.kind]) amp *= A.fakeAlone + (1 - A.fakeAlone) * relChan(f.wa, f.wt, f.w0, age);
    hw = relChan(f.ha, f.ht + (f.ha ? A.late * (1 - qq) * f.dur : 0), f.h0, age);
    if (f.sp) arms = REL_POSE.spar(k0).arms;
  } else if (arms) hw = relFoe(p) ? 1 : 0;
  const o = p.__relPq || (p.__relPq = { R: 0, tx: 0, ty: 0, sx: 1, sy: 1, tw: null, legs: null, arms: null, la: [[0, 0, 0], [0, 0, 0]], aa: [[0, 0, 0, 0], [0, 0, 0, 0]] });
  const wa = w * amp;
  o.R = (q.R || 0) * wa; o.tx = (q.tx || 0) * wa; o.ty = (q.ty || 0) * wa; o.sx = 1 + ((q.sx || 1) - 1) * wa; o.sy = 1 + ((q.sy || 1) - 1) * wa;
  o.tw = q.tw == null ? null : 1 + (q.tw - 1) * w;
  if (legs && rl) {   // (a poor releaser's steps are wide and choppy)
    const sp = A.wide[0] + (A.wide[1] - A.wide[0]) * qq, la = o.la;
    for (let i = 0; i < 2; i++) { la[i][0] = legs[i][0] * sp; la[i][1] = legs[i][1] * Math.min(1.2, amp); la[i][2] = legs[i][2]; }
    legs = la;
  }
  o.legs = legs;
  if (!arms || w <= 0.2 || hw <= 0.05) o.arms = null;
  else if (!rl) o.arms = arms;
  else {   // (eased out of / into the running arms)
    const aa = o.aa, pm = A.pump;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) aa[i][j] = pm[i][j] + (arms[i][j] - pm[i][j]) * hw;
    o.arms = aa;
  }
  return o;
}
// a footwork step's look: the upper-body channels carry on from the step before
function relFxStep(r, R, st) {
  const o = r.relFx; setRelFx(r, st[4], st[0], Math.sign(st[2] * R.L * R.inS));
  const f = r.relFx; f.rl = 1; f.q = R.q == null ? 0.5 : R.q;
  if (o && o.rl) { const d = o.t - f.t; f.ha = o.ha; f.ht = o.ht + d; f.h0 = o.h0; f.wa = o.wa; f.wt = o.wt + d; f.w0 = o.w0; f.sp = o.sp; }
  else { f.ha = 0; f.ht = -9; f.h0 = 0; f.wa = 0; f.wt = -9; f.w0 = 0; f.sp = 0; }
}
// hands on him: the press man in reach before the roll, while his jam look plays, through a delayed release's hand fight, or a chipping backer
function relHands(r, R) {
  return !!R.d && (!!r.jamFightOn || relHandsOn(r, R));
}
function relHandsOn(r, R) {   // (the press man's own hands, whatever the fight flag said last step)
  const d = R.d; if (!d) return false;
  const dx = d.x - r.x, dy = d.y - r.y, h = REL_ANIM.handYd * YD;
  if (dx * dx + dy * dy > h * h) return false;
  if (R.key === 'chip') return true;
  if (!R.press) return false;
  const jf = d.relFx;
  return !R.decided || clock < (d.stickUntil || 0) || (!!jf && (jf.kind === 'jamTwo' || jf.kind === 'jamOne' || jf.kind === 'spar') && clock - jf.t < jf.dur);
}
// the hand fight's current move (looks only, while jamHands = the press man with his hands on him; both men carry it: jamMove, jamMoveT = when it began): his release plan's own hand move first, then one his ratings know
// every JAM_FIGHT.beat s, picked by a hash of him, the beat and the play (never the game's random numbers: who wins is decided elsewhere)
const JAM_HAND_MOVES = ['rip', 'swim', 'club', 'crossFace', 'swipe', 'dblSwipe', 'pushPull'];
function jamMoveTick(r) {
  const d = r.jamHands;
  if (r.jamFoe && r.jamFoe !== d) { r.jamFoe.jamMove = null; r.jamFoe.jamMoveT = null; r.jamFoe = null; }
  if (!d) { r.jamMove = null; r.jamMoveT = null; return; }
  if (!r.jamMove || clock - r.jamMoveT >= JAM_FIGHT.beat) {
    const R = r.rel; let mv = !r.jamMove && R && JAM_HAND_MOVES.includes(R.name) ? R.name : null;
    if (!mv) {
      const q = relQ(r); let n = 0;
      for (let i = 0; i < JAM_HAND_MOVES.length; i++) if (relKnows(JAM_HAND_MOVES[i], q)) n++;
      let k = ((r.num | 0) * 7 + Math.floor(clock / JAM_FIGHT.beat) * 13 + (runPid | 0)) % Math.max(1, n);
      for (let i = 0; i < JAM_HAND_MOVES.length && !mv; i++) if (relKnows(JAM_HAND_MOVES[i], q) && k-- === 0) mv = JAM_HAND_MOVES[i];
      if (mv === r.jamMove && n > 1) { k = 0; for (let i = 0; i < JAM_HAND_MOVES.length; i++) if (relKnows(JAM_HAND_MOVES[i], q) && JAM_HAND_MOVES[i] !== r.jamMove) { mv = JAM_HAND_MOVES[i]; break; } }   // (a new beat, a new move)
    }
    r.jamMove = mv || 'swipe'; r.jamMoveT = clock;
  }
  r.jamFoe = d; d.jamMove = r.jamMove; d.jamMoveT = r.jamMoveT;
}
function relWatch(r) {   // a cover man near enough to sell a fake to
  const r2 = REL_ARM_NEAR * REL_ARM_NEAR;
  for (let i = 0; i < back7.length; i++) { const d = back7[i]; if (d.blitz) continue; const dx = d.x - r.x, dy = d.y - r.y; if (dx * dx + dy * dy < r2) return true; }
  return false;
}
function relChanTick(r, R) {
  const f = r.relFx; if (!f || !f.rl) return;
  const age = clock - f.t, h = relHands(r, R) ? 1 : 0, w = relWatch(r) ? 1 : 0;
  if (h !== f.ha) { f.h0 = relChan(f.ha, f.ht, f.h0, age); f.ha = h; f.ht = age; }
  if (w !== f.wa) { f.w0 = relChan(f.wa, f.wt, f.w0, age); f.wa = w; f.wt = age; }
}
// pre-snap (looks only): a look at the press man in front of him now and then
function relGlance(p) {
  const G = REL_ANIM.glance, bx = REL.pressYd * YL, by = REL.pressYd * YD;
  let d = null;
  for (let i = 0; i < back7.length; i++) { const b = back7[i]; if (Math.abs(b.x - p.x) < bx && Math.abs(b.y - p.y) < by) { d = b; break; } }
  if (!d) return 0;
  const ph = (lookNow() / 1000 / G.every + (p.num || 0) * 0.37) % 1;
  return ph > G.share ? 0 : G.yaw * Math.sin(Math.PI * ph / G.share) * (Math.sign(d.y - p.y) || 1);
}
const zpt = (p, a) => rz(p, a) * RATING.spread;   // rating points over his position's star average (rolls compare these, so WR and CB scales don't matter)
const relTotal = (r, m) => {
  const spd = zpt(r, 'spd'), agi = zpt(r, 'agi'), str = zpt(r, 'str');
  return m.type === 'speed' ? 0.6 * spd + 0.4 * agi : m.type === 'hands' ? 0.4 * agi + 0.2 * spd + 0.4 * str : m.type === 'combo' ? 0.5 * agi + 0.5 * spd : 0.65 * agi + 0.35 * spd;
};
const relFitPt = (r, m) => m.type === 'speed' ? rpt(r, 'spd') : m.type === 'hands' ? rpt(r, 'str') : m.type === 'combo' ? 18 - rpt(r, 'spd') + Math.max(0, hz(r)) : m.type === 'fake' ? rpt(r, 'agi') : 9;   // (the diamond suits taller / slower men)
function pickRelease(r) {
  const inS = Math.sign(MID - r.y) || 1;
  const man = back7.find(d => d.man === r && !d.blitz);
  const press = !!man && Math.abs(man.x - r.x) < REL.pressYd * YL && Math.abs(man.y - r.y) < REL.pressYd * YD;
  const blitz = back7.some(d => d.blitz);
  const side = sides.find(s => s.recs.includes(r));
  const mate = side && side.recs.find(o => o !== r && o.route && o.path && o.path.length && !o.teBlock && Math.abs(o.y - r.y) < REL.stackYd * YD);
  const back = mate && (r.x < mate.x - 0.3 * YL || (Math.abs(r.x - mate.x) <= 0.3 * YL && Math.abs(r.y - MID) < Math.abs(mate.y - MID)));
  const chipper = !press && back7.find(d => !d.blitz && d.role === 'LB' && !(d.zone && d.zone.deep) && d.x > r.x && d.x - r.x < REL.chipAhead * YL && Math.abs(d.y - r.y) < REL.chipYd * YD);
  let key, d = man || null;
  if (press) { const lev = (man.y - r.y) * inS; key = lev > REL.levYd * YD ? 'pressIn' : lev < -REL.levYd * YD ? 'pressOut' : 'pressSq'; }
  else if (back) { key = 'stack'; if (!mate.rel) pickRelease(mate); }
  else if (chipper && (r.isTE || r.pos === 'SLOT')) { key = 'chip'; d = chipper; }
  else key = man ? 'off' : 'zone';
  if (r.isTE && (key === 'off' || key === 'zone')) key = 'te';
  const look = REL_LOOK[key], q = relQ(r), all = look.all.filter(n => relKnows(n, q)), good = look.good.filter(n => relKnows(n, q)), poor = [...look.poor];
  if (!all.length) all.push(press ? REL.repFall.press : REL.repFall.other);
  const quickRoute = (r.path[0][0] - r.x) / YL <= 3.5;
  if (blitz) { if (!all.includes('quick')) all.push('quick'); good.push('quick'); poor.push('stutter', 'diamond', 'rocker'); }
  const smart = Math.max(REL.smart.min, Math.min(REL.smart.max, REL.smart.base + REL.smart.per * (rpt(r, 'awr') - 9)));
  const okGood = good.filter(n => all.includes(n)), src = r.src, sig = src ? relSig(src.name, src.at, r.grp) : null;
  const name = Math.random() < smart && okGood.length ? wpick(okGood.map(n => ({ n, w: REL.fit ** (relFitPt(r, REL_MOVES[n]) - 9) * (n === sig ? REL.sig : 1) }))).n : all[Math.floor(Math.random() * all.length)];
  let L = look.L;
  if (key === 'stack') L = -((mate.rel && mate.rel.L) || 1);
  else if (key === 'chip') L = Math.sign((r.y - chipper.y) * inS) || -1;   // widen or tighten away from him
  else if (!L) { const p1 = r.path[Math.min(1, r.path.length - 1)]; L = Math.sign((p1[1] - r.y) * inS) || (Math.random() < 0.5 ? 1 : -1); }
  const m = REL_MOVES[name];
  r.rel = { vy: 0, name, m, key, d, L, inS, i: 0, t: 0, done: !m.steps.length, press, good: good.includes(name), poor: poor.includes(name), slow: !!m.slow && (blitz || quickRoute), res: press ? null : 'free', decided: !press, q };
  if (name === 'attack' && d) d.attacked = true;
}
// the release roll against press (PDF 6)
function relDecide(r) {
  const R = r.rel, d = R.d;
  R.decided = true;
  if (!R.press || !d || d.jamTried || d.action) { R.res = 'free'; return; }
  const m = R.m, cov = rpt(d, 'cov');
  const prs = 0.5 * zpt(d, 'str') + 0.5 * zpt(d, 'cov') + (abilOn(d, 'jammer') ? REL.bottleneck : abilOn(d, 'strongJam') ? REL.bottleneck * ABIL_FX.strongJamRel : 0) + (abilOn(d, 'copycat') ? REL.bottleneck * ABIL_FX.copycat : 0) + REL.body * Math.log(jamBody(r, d));
  let tot = pcrRelK(r) + REL.base + (xfOn(r, 'firstStep') ? REL.firstStep : 0) + relTotal(r, m) + (m.type === 'speed' ? -1 : m.type === 'combo' ? 2 : m.type === 'free' ? 0 : 1) + (R.good ? REL.good : 0) + (R.poor ? REL.poor : 0) - (R.slow ? REL.quick : 0);
  if ((m.type === 'fake' || m.type === 'combo') && cov >= REL.read) tot -= REL.readPen;   // a man who reads it isn't fooled by footwork
  const tech = dfxLive() && (!udCtl(d) || (dbMe(d) && dbG().jam)) ? jam2Tech(d, r) : null, J = JAM2;   // (JAM2: his technique moves his press score)
  const diff = pcrDbJamD(d, R, m.type === 'speed' && 0.5 * (rpt(d, 'str') + cov) < REL.weakPress ? 99 : tot - (tech ? prs + (tech === 'two' ? J.twoPrs : tech === 'mirror' ? J.mirPrs : J.offPrs) : prs) + (Math.random() * 2 - 1) * REL.noise);   // (pcrDbJamD: a Career defensive back's own jam)
  d.jamTried = true;
  if (diff >= REL.win) {
    R.res = 'clean'; setRelFx(d, diff >= REL.win + REL_ANIM.turnD ? 'turned' : ((d.num | 0) + (runPid | 0)) % 2 ? 'hipsWrong' : 'jamMiss', diff >= REL.win + REL_ANIM.turnD ? 0.6 : 0.5, -R.L * R.inS);   // (the look: turned all the way round on a big win, else lunged past him or hips opened the wrong way)
    d.falseStepUntil = clock + JAM.missStep * REL.beat * (tech === 'two' ? J.two[2] : 1); d.lungeY = -R.L * R.inS;   // lunged at air, toward the fake side
    if (tech === 'two') d.jbP = runPid;   // (JAM2: beat a two-hand jam = he starts the route out of phase)
    if (REL.call) popup(r, m.name, '#7fe3ff', undefined, true);
    if (Math.random() < SELL.stumble * REL.cleanStumble * sellK(r) * cpuDK(d, 'dbStum')) { reelQuiet = true; try { routeStumble(d, r); } finally { reelQuiet = false; } }   // (a clean release can leave the press man stumbling)
  } else if (diff >= REL.hold) {
    R.res = 'delay'; r.slow = Math.max(r.slow || 0, REL.delay.slow); d.stickUntil = clock + REL.delay.stick; relSpar(r, d);
  } else if (tech === 'mirror' || jamBusy(d, r)) {   // (JAM2: no hands thrown, or his hands are still on another man: a stalemate, he is on him in phase)
    R.res = 'delay'; r.slow = Math.max(r.slow || 0, REL.delay.slow); d.stickUntil = clock + JAM.stick * J.stick; relSpar(r, d);
  } else if (tech) {
    R.res = 'jam'; R.done = true; const T = tech === 'two' ? J.two : J.off, jm = r.jamMult; r.jamMult = (jm || 1) * T[1]; landJam(r, d); r.jamMult = jm; setRelFx(d, tech === 'two' ? 'jamTwo' : 'jamOne', 0.45, R.L * R.inS); setRelFx(r, 'jammed', REL_ANIM.jamT, -R.L * R.inS);   // (rerouted: longer off two hands)
  } else {
    R.res = 'jam'; R.done = true; landJam(r, d); setRelFx(r, 'jammed', REL_ANIM.jamT, -R.L * R.inS);
  }
}
const relSpar = (r, d) => { if (r.relFx && r.relFx.rl) r.relFx.sp = 1; setRelFx(d, 'spar', REL_ANIM.spar); };   // (a delayed release: both men's hands fight)
// one frame of the release footwork
function relStep(r, dt) {
  const R = r.rel, st = R.m.steps[R.i];
  if (!st) { R.done = true; if (!R.decided) relDecide(r); return; }
  if (R.t === 0) { relFxStep(r, R, st); if (st[4] === 'swim') r.swimLeft = DL_SWIM.anim; }
  relChanTick(r, R);
  R.t += dt;
  const want = st[3] * effTop(r, r.topBase || WR_TOP) * runFade(r) * (R.res === 'delay' ? 1 - REL.delay.slow : 1);
  r.speed += Math.max(-3 * WR_ACCEL * dt, Math.min(1.6 * WR_ACCEL * accelK(r) * (R.name === 'free' ? REL.freeAccel : 1) * dt, want - r.speed));
  let ux = st[1], uy = st[2] * R.L * R.inS;
  if (R.m.at && R.d) uy = Math.max(-0.5, Math.min(0.5, (R.d.y - r.y) / YD));   // attacking the cushion: straight at him
  const l = Math.hypot(ux, uy) || 1, sp = Math.max(0, r.speed);
  if (REL.latAcc > 0) {   // (the sideways part eases toward this step's, the downfield part as before)
    const vx = ux / l * sp, tv = uy / l * sp, mv = REL.latAcc * YD * accelK(r) * dt, v0 = R.vy || 0;
    R.vy = v0 + Math.max(-mv, Math.min(mv, tv - v0));
    r.x += vx * dt; const y1 = clampRouteY(r.y + R.vy * dt); if (y1 !== r.y + R.vy * dt) R.vy = 0; r.y = y1;
    r.hd = Math.atan2(R.vy, Math.max(0.2 * (sp || 1), vx));
  } else {
    r.x += ux / l * sp * dt; r.y = clampRouteY(r.y + uy / l * sp * dt);
    r.hd = Math.atan2(uy, Math.max(0.2, ux));
  }
  if (st[4] === 'stutter') noteBreak(r, 'chop', true);
  if (st[4] === 'hands' && R.d && dist(r, R.d) < 2 * YD) r.jamFightOn = R.d;
  if (st[5] && !R.decided && R.t >= st[0] * 0.7 && !(R.uw > clock)) relDecide(r);   // (uw: a Career receiver's E combo may still change the move: pcrRrRel)
  if (R.done) return;
  if (R.t >= st[0]) { R.i++; R.t = 0; if (R.i >= R.m.steps.length) { R.done = true; if (!R.decided) relDecide(r); } }
}
// top of the route: throttle down / sink the hips / head & shoulder fake / stutter at the top, coming into the break at point r.leg
function routeTech(r, bc, dt) {
  const T = r.tech || (r.tech = {}), pt = r.path[r.leg], nx = r.path[r.leg + 1];
  if (T.leg !== r.leg) { T.leg = r.leg; T.fake = T.stut = T.sink = false; }
  if (!nx || state === 'flight') return;
  const toB = Math.hypot(pt[0] - r.x, pt[1] - r.y) / YD, top = r.topBase || WR_TOP, lat = nx[1] - pt[1], dbl = r.route.dbl;
  const stopNext = (r.route.stop && r.leg === r.path.length - 2) || (dbl && dbl.kind === 'stop' && r.leg === dbl.at);
  if (stopNext && toB < TOP.throttle.yd) {   // throttle down: ease into the stop (no overrunning it, and it sells the stop)
    r.speed = Math.max(TOP.throttle.floor * top, r.speed - TOP.throttle.decel * YD * dt);
    if (nx[0] < pt[0] && oxLive()) r.speed = Math.min(r.speed, YD * Math.max(ROUTE_TECH.stopV, Math.sqrt(2 * ROUTE_TECH.stopDec * toB)));   // (a come-back stop runs down to a stop before it turns back)
    if (toB < TOP.sink && !T.sink) { T.sink = true; setRelFx(r, 'sink', 0.35); }
  } else if (bc < Math.cos(CUT_ANIM.plantAngle) && toB < TOP.sink && !T.sink) { T.sink = true; setRelFx(r, 'sink', 0.3); }   // sink the hips into a sharp cut
  const skill = (k) => k.base + k.per * (rpt(r, 'agi') - 9) + (k.awr || 0.03) * (rpt(r, 'awr') - 9);
  // head & shoulder fake the other way at a breaking cut (double moves sell their own way)
  if (!T.fake && !dbl && bc < 0.85 && Math.abs(lat) > 1.5 * YD && toB < TOP.fake.yd) {
    T.fake = true;
    if (Math.random() < skill(TOP.fake)) topFake(r, -Math.sign(lat));
  }
  // stutter at the top of a vertical break (post / corner): choppy steps freeze the man on him
  if (!T.stut && !dbl && nx[0] - pt[0] > 3 * YL && Math.abs(lat) > 1.5 * YD && toB < TOP.stutter.yd) {
    T.stut = true;
    if (Math.random() < skill(TOP.stutter)) topStutter(r);
  }
}
function topFake(r, side) {   // the head & shoulder fake toward world side (+1 / -1 y): the man on him may bite that way (routeTech; a Career receiver's E fake)
  setRelFx(r, 'shoulder', TOP.fake.dur, side);
  const d = coverMan(r, 4);
  if (d && Math.random() < TOP.fake.odds * biteMult(d) * sellK(r) * (d.attacked ? REL.attackBite : 1) / rm(d, 'cov', A5.cov.sell) * (abilOn(d, 'filmStudy') ? ABIL_FX.filmStudy : 1)) {
    d.biteUntil = clock + TOP.fake.bite * sellK(r) / cpuDK(d, 'dbRec'); d.biteV = { x: 0, y: side * d.top * 0.5 };
  }
}
function topStutter(r) {   // choppy steps at the top: the man on him may freeze (routeTech; a Career receiver's E with no break left)
  r.chatterUntil = clock + TOP.stutter.t; setRelFx(r, 'stutter', TOP.stutter.t);
  const d = coverMan(r, 6);
  if (d && Math.random() < TOP.stutter.odds * sellK(r) / rm(d, 'cov', A5.cov.sell) * (abilOn(d, 'filmStudy') ? ABIL_FX.filmStudy : 1)) sellStumble(d, r);
}
// stack the defender: on a long stem he works onto the deep man's line so the man can't see the break (eases back off it near the break)
function stackDrift(r, lx, ly) {
  const toB = (lx - r.x) / YL;
  if (toB < 1.5 || state === 'flight') return 0;
  const d = back7.find(o => !o.blitz && !o.action && (o.man === r || (o.zone && o.zone.deep)) && o.x > r.x && o.x - r.x < TOP.stack.ahead * YL && Math.abs(o.y - r.y) < 4 * YD);
  if (!d) { r.stackOn = null; return 0; }
  const k = Math.max(0, Math.min(1, 0.5 + TOP.stack.per * (rpt(r, 'awr') - 9)));
  r.stackOn = Math.abs(r.y - d.y) < 0.8 * YD ? d : null;
  return Math.max(-TOP.stack.max * YD, Math.min(TOP.stack.max * YD, d.y - ly)) * k * Math.min(1, (toB - 1.5) / 3);
}
// a double move: he just reached path point k
function dblMove(r, k) {
  const D = r.route.dbl, q = sellK(r);
  if (!D || state === 'flight') return;
  if (D.kind === 'break' && k === D.at - 1) {   // the first move: a real-looking cut, eyes back to the QB, shoulders leaning into it
    const a = r.path[k], b = r.path[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (!D.noLook) { r.relLook = clock + SELL.look * q; dbPeek(r); } setRelFx(r, 'shoulder', TOP.fake.dur, Math.sign(b[1] - a[1]));
    dblCheck(r, { x: (b[0] - a[0]) / l, y: (b[1] - a[1]) / l });
  } else if (D.kind === 'stop' && k === D.at) {   // the stop: hold it like the real route (pace), look for the QB; a stick-nod sells it with a shoulder fake away from where he goes next
    r.dblHoldUntil = clock + SELL.hold * (1 + SELL.holdK * (q - 1));
    const nx = r.path[k + 1], side = nx ? -Math.sign(nx[1] - r.path[k][1]) || (r.y < MID ? 1 : -1) : (r.y < MID ? 1 : -1);
    r.relLook = clock + SELL.look * q; dbPeek(r); if (D.nod) setRelFx(r, 'shoulder', TOP.fake.dur, side); else setRelFx(r, 'sink', r.dblHoldUntil - clock);
    dblCheck(r, null);
  } else if (D.kind === 'break' && k === D.at) dblGo(r);
}
function dblGo(r) {   // the second move: burst
  r.dblHoldUntil = 0; r.cutUntil = 0; r.burstUntil = clock + SELL.burstT; setRelFx(r, 'burst', SELL.burstT);
}
// the cover men roll against the fake (dir = the fake's direction; null = a stop: they drive downhill on it)
function dblCheck(r, dir) {
  const q = sellK(r);
  const rt = 0.45 * zpt(r, 'agi') + 0.3 * zpt(r, 'awr') + 0.25 * zpt(r, 'spd') + SELL.soldPts * (q - 1) + (xfOn(r, 'stepAhead') ? SELL.xfPts : 0);
  let any = false;
  for (const d of back7) {
    if (d.blitz || d.action || !(d.man === r || dist(d, r) < SELL.range * YD)) continue;
    const look = dbEyes(d), cov = rpt(d, 'cov');
    const dd = zpt(d, 'cov') + (look === 'receiver' ? SELL.eyesMan : look === 'qb' ? SELL.eyesQb : 0) + (d.zone && d.zone.deep && !d.man ? SELL.zoneDeep : 0);
    const fb = cpuDK(d, 'fakeBite'), rk = 1 / cpuDK(d, 'dbRec');   // (CPU FAKE BITES / CPU DB RECOVERY)
    const diff = rt + (d.attacked ? SELL.attack : 0) - dd + (Math.random() * 2 - 1) * SELL.noise + (fb > 1 ? (fb - 1) * SELL.noise : 0) - (fb < 1 && Math.random() > fb ? 99 : 0);   // (hard: some fakes he never bites on)
    const v = dir ? { x: dir.x * d.top * SELL.bite.speed, y: dir.y * d.top * SELL.bite.speed }
                  : (() => { const dx = r.x - d.x, dy = r.y - d.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l * d.top * SELL.bite.speed, y: dy / l * d.top * SELL.bite.speed }; })();
    if (diff >= SELL.big) {
      d.biteUntil = clock + SELL.bite.big * q * rk; d.biteV = v;
      const sk = (d.hips && d.hips !== 'square' ? DB_TURN.stumbleHips : 1) / (rm(d, 'agi', 'cut') * rm(d, 'cov', A5.cov.sell));   // (turned hips = off balance; agility + coverage keep his feet)
      if (Math.random() < SELL.stumble * q * sk * cpuDK(d, 'dbStum')) { reelQuiet = true; try { routeStumble(d, r); } finally { reelQuiet = false; } }   // (a sold double move can leave him stumbling)
      else if (Math.random() < SELL.bite.freeze * q * sk * cpuDK(d, 'dbStum')) sellStumble(d, r);   // (fooled, he stumbles and fights to recover; he doesn't stand there)
      if (!any) popup(d, 'SOLD IT', '#7fe3ff', undefined, true);   // (broken-ankle icon at the fooled cover man's feet)
      any = true;
    } else if (diff >= SELL.narrow) { d.biteUntil = clock + SELL.bite.narrow * q * rk; d.biteV = v; }
    else if (diff < SELL.readAt && (cov >= REL.read || diff < SELL.readAt - 2)) {
      d.readOn = r; d.readUntil = clock + SELL.readT;
    }
  }
}

// a DB stumbling on a route: played at real speed but cut off after cut[0..1] of it (shorter on average, never sped up), then he scrambles back
// to the man who beat him (his priority until the ball is thrown): rec s of a hard chase at x accel, aimed lead s ahead of the receiver
const DB_STUMBLE = { cut: [0.35, 0.7], rec: 1.6, accel: 1.6, lead: 0.35 };
function routeStumble(d, r) {
  startReel(d, 'jukeStumble', r, SELL.stumbleSpeed, DB_STUMBLE.cut[0] + Math.random() * (DB_STUMBLE.cut[1] - DB_STUMBLE.cut[0]));
  if (d.action === 'reel') d.stumRec = { r, at: null };
}
function stumbleRecover(d, dt) {   // true = he spent this frame chasing back to his man (pressMan / zoneDefend call it first)
  const s = d.stumRec;
  if (!s) return false;
  if (d.action === 'reel') return false;
  if (s.at == null) s.at = clock;
  const r = s.r;
  if (!(state === 'drop' || state === 'pocket') || clock - s.at > DB_STUMBLE.rec || !r || r.hasBall) { d.stumRec = null; return false; }
  const px = d.x, py = d.y, tx = r.x + (r.vx || 0) * DB_STUMBLE.lead + (d.zone && d.zone.deep ? COVER.attachGap * YD : 0), ty = r.y + (r.vy || 0) * DB_STUMBLE.lead;
  if (Math.hypot(tx - d.x, ty - d.y) < 1.2 * YD) { d.stumRec = null; return false; }   // (back on him: normal coverage again)
  steer(d, tx, ty, d.top, d.accel * DB_STUMBLE.accel, dt);
  clampField(d); setVelocity(d, px, py, dt);
  d.face = Math.sign(d.vx) || d.face; d.eyes = 'receiver'; d.coverOn = r;
  return true;
}
// a cover man fooled by a sold route: the stumble animation (he fights to recover) in place of standing frozen
function sellStumble(d, r) {
  if (d.action || grounded(d)) return;
  reelQuiet = true; try { routeStumble(d, r); } finally { reelQuiet = false; }
}
function sellCut(r) {
  if (state !== 'drop' && state !== 'pocket' && state !== 'flight') return;
  const dbl = !!r.route.double;
  for (const d of back7) {
    if (d.action || dist(d, r) > (dbl ? 5.5 : 4) * YD) continue;
    // (a good route runner sells the fake: more bites, and longer ones; routes with a dbl spec sell it in dblCheck)
    if (dbl && !r.route.dbl && Math.random() < Math.min(0.85, 0.45 * biteMult(d) * rm(r, agil(r), ROUTE_RUN.sell) / rm(d, 'cov', A5.cov.sell))) d.biteUntil = clock + 0.4 * rm(r, agil(r), ROUTE_RUN.sellTime) / rm(d, 'cov', A5.cov.sell) / cpuDK(d, 'dbRec');   // (a cover man bites less, and less long, on a double move)
    const odds = (dbl ? ANKLES.double : ANKLES.base) * (r.pos === 'SLOT' ? 1.3 : 1) * biteMult(d) * rm(r, agil(r), 'moves') / (rm(d, 'spd', 'moveResist') * rm(d, 'str', 0.09) * rm(d, 'cov', DB_STEADY.cov) * rm(d, agil(d), DB_STEADY.agi) * rm(d, 'spd', DB_STEADY.spd)) * cpuDK(d, 'dbStum');   // (CPU DEFENDER STUMBLES) (a better DB in coverage, agility and speed is hard to put off balance)
    if (Math.random() < odds) {
      if (Math.random() < (dbl ? 0.6 : ANKLES.offBal)) { sellStumble(d, r); popup(d, 'OFF BALANCE', '#7fe3ff'); }
      else {   // ankles broken: legs go out from under him (rarely the iconic version: spun round, flat on his back)
        const ico = Math.random() < iconicOdds(r, d, 'juke');
        startReel(d, ico ? 'icoAnkles' : 'jukeAnkles', r);
        popup(d, 'ANKLES BROKEN', '#7fe3ff', undefined, false, false, { k: 'ankle', c: ico ? 'iconic' : 'ankle' });
        if (ico && rec && !rec.replaying) rec.big = true;
      }
    }
  }
}

// one break of a route, run at (nx, ny) next: the plant, the speed it sheds and the slow re-accel, the sell rolls, the cut look. runRoute's breaks and a
// Career receiver's hand-made technique cuts (pcrRrCut) both come here. sq > 0 = squeezed by the man on his hip: x (1 + sq) the loss, no sell
function routeCut(r, cos, nx, ny, BK, sq) {
  if (BK && BK.plant && cos < 0.5 && (cos > -0.5 || r.speed < 2 * YD || BK.plant > 1)) r.hd = Math.atan2(ny - r.y, nx - r.x);   // (a square / stop / pivot break is planted, not swung)
  if (cos < 0.5) {
    // the sharper the break, the more speed he sheds (slots lose less), and he's slow to get back up to speed
    // (chop steps coming in already bled some of it: he ends up no slower than the cut alone would leave him)
    const sharp = Math.min(1, (0.5 - cos) / 1.5), pk = pcrBrkK(r);   // (pk: a CAREER receiver's timed cut keeps more of his speed)
    const after = (r.chopFrom ?? r.speed) * (1 - (1 - (r.cut || CUT_SLOW)) * (abilOn(r, 'cleanBreaks') ? ABIL_FX.cleanBreaks : 1) * (0.5 + 0.5 * sharp) * 1.15 * (1 + WXF.cut * wxP()) * (r.rtK ?? 1) * (BK ? BK.keep : 1) * pk * (sq ? 1 + sq : 1));   // (slick field: more speed lost on the break)   // (agility keeps speed out of the cut)
    r.speed = Math.min(r.speed, after);
    r.cutUntil = clock + CUT_REACCEL.base + CUT_REACCEL.sharp * sharp * (BK ? BK.keep : 1) * pk;
    if (!sq) sellCut(r);
  }
  if (cos < Math.cos(CUT_ANIM.plantAngle)) noteBreak(r, cos < Math.cos(CUT_ANIM.chopAngle) ? 'chop' : 'plant', true);
}
function settleStep(r, tx, ty, step) {
  const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy);
  if (d <= step) { r.x = tx; r.y = ty; return true; }
  r.x += dx / d * step; r.y += dy / d * step; r.hd = Math.atan2(dy, dx);
  return false;
}
function runRoute(r, dt) {
  if (r.screenCap != null && r.route && r.route.screen && r.x > r.screenCap && !r.hasBall) r.x -= Math.min(r.x - r.screenCap, Math.max(r.speed, 4 * YD) * 1.3 * dt);   // (eased back at running pace: the old snap to the cap looked like a teleport)
  const step = r.speed * dt;
  // scramble drill: route's done and the QB is on the move, so work the same way he's going
  // (on the sideline, keep going up it)
  // (only once he's actually left the pocket: shuffling around inside it, or drifting back, doesn't move anyone)
  const scrambling = state === 'pocket' && inPocket() === 0 && Math.abs(qb.vy) > 1.5 * YD;
  // only once the route's really run: a stop route settled, or a release route carried on for a beat past its last break
  if (r.leg >= r.path.length && r.pathDoneAt == null) r.pathDoneAt = clock;
  const routeDone = r.leg >= r.path.length && (r.route.stop || clock - r.pathDoneAt >= SCRAMBLE_DRILL.after);
  // he needs a beat to see the QB's on the move (and the scramble has to last) before he breaks off to help
  if (!scrambling) qb.scrambleAt = null; else if (qb.scrambleAt == null) qb.scrambleAt = clock;
  if (r.scrReact == null) r.scrReact = (SCRAMBLE_DRILL.react[0] + Math.random() * (SCRAMBLE_DRILL.react[1] - SCRAMBLE_DRILL.react[0])) / (r === rb ? rbVis(RB_VISION.catchK) : 1);
  const seen = scrambling && clock - qb.scrambleAt >= r.scrReact * pcrPtReact(r) && clock - r.pathDoneAt >= r.scrReact * 0.5;   // (pcrPtReact: a QB Career's receivers who trust him break back sooner)
  if (state === 'drop' || state === 'pocket') qsAdjust(r, dt);   // (he reads his QB, QB_SYNC)
  if (seen && routeDone && SCRAMBLE_DRILL.on) {
    if (r.qsFz && oxLive() && false) { r.speed = 0; return; }   // (a low-awareness man freezes)
    r.speed = Math.max(r.speed, 0.6 * WR_TOP);
    const atLine = r.y < Y_MIN + 2.5 * YD || r.y > Y_MAX - 2.5 * YD;
    let [ux, uy] = atLine && Math.sign(qb.vy) === Math.sign(r.y - MID) ? [1, 0] : [0.3, Math.sign(qb.vy) * 0.85];
    if (oxLive()) { const dep = (r.x - los) / YL; ux = dep > QB_SYNC.scrDeep ? ux : dep < QB_SYNC.scrShort ? 1 : ux;   // (a deep man keeps working across, never back toward the line)
        // (deep men come back, short men go deep; never two in one area)
      if (routeEndCrowd(r, r.x + ux * 3 * YD, r.y + uy * 3 * YD)) { ux = dep > QB_SYNC.scrDeep ? Math.abs(ux) * 0.5 || 0.5 : -ux * 0.5 || 0.5; uy = -uy; } }
    turnMove(r, r.x + ux * 3 * YD, r.y + uy * 3 * YD, step, dt);
    r.y = clampRouteY(r.y);
    return;
  }
  if (r.leg < r.path.length) {
    const from = r.leg ? r.path[r.leg - 1] : null;
    // how sharp is the break at the spot he's running to? (cos of the turn; 1 = straight on)
    const breakCos = k => {
      const p = r.path[k], nx = r.path[k + 1];
      if (!nx) return 1;
      const pv = k ? r.path[k - 1] : [r.x - 1, r.y];
      const ax = p[0] - pv[0], ay = p[1] - pv[1], bx = nx[0] - p[0], by = nx[1] - p[1];
      return (ax * bx + ay * by) / ((Math.hypot(ax, ay) * Math.hypot(bx, by)) || 1);
    };
    const bc = breakCos(r.leg);
    routeTech(r, bc, dt);   // top of the route: throttle down, sink the hips, head & shoulder fake, stutter
    // a stop-type double move: hold the stop (pace), then burst
    if (r.dblHoldUntil) {
      if (clock < r.dblHoldUntil) r.speed = Math.min(r.speed, SELL.floor * (r.topBase || WR_TOP));
      else dblGo(r);
    }
    // hitch & go: a quick chatter of the feet at the hitch (still facing downfield), then he's gone
    if (clock < (r.chatterUntil || 0)) {
      r.speed = Math.min(r.speed, CUT_ANIM.chopFloor * (r.topBase || WR_TOP));
      noteBreak(r, 'chop', true);
    }
    // a sharp break: gather with quick chop steps coming into it, so he can sink and plant
    const BK = r.route.brk && oxLive() ? ROUTE_TECH.brk[r.route.brk] : null;   // (how this break is run)
    if (bc < Math.cos(CUT_ANIM.chopAngle) && Math.hypot(r.path[r.leg][0] - r.x, r.path[r.leg][1] - r.y) < CUT_ANIM.chopDist * (r.rtChop || 1) * (BK ? BK.chop : 1)) {   // (agility sets how long he throttles into it)
      if (r.chopFrom == null) r.chopFrom = r.speed;
      r.speed = Math.max(Math.min(r.speed, CUT_ANIM.chopFloor * (r.topBase || WR_TOP)), r.speed - CUT_ANIM.chopDecel * dt);   // (the chop never speeds up a man the throttle already slowed)
      noteBreak(r, 'chop', true);
    }
    // the last little leg of a hitch / curl: a straight, unhurried settle onto the spot (a turn-rate-limited heading
    // would orbit a point this close and leave him spinning)
    const [lx, ly] = r.path[r.leg];
    const settling = r.route.stop && r.leg === r.path.length - 1 && Math.hypot(lx - r.x, ly - r.y) < SETTLE.dist * YD;
    const jab = BK && r.leg > 0 && r.leg < r.path.length - 1 && Math.hypot(lx - from[0], ly - from[1]) < ROUTE_TECH.jabYd * YD;   // (a short jab leg: straight off the plant)
    const sty = r.leg === 0 && r.path.length > 1 && (lx - los) / YL >= TOP.stack.min ? stackDrift(r, lx, ly) : 0;   // stack the defender on a long stem
    if (settling || jab ? settleStep(r, lx, ly, settling ? Math.min(step, SETTLE.speed * YD * dt) : step) : turnMove(r, lx, ly + sty, step, dt)) {
      r.leg++;
      if (r.leg === 1 && r.stackOn && bc < 0.9 && r.stackOn.x > r.x - YL) sellStumble(r.stackOn, r);   // stacked: he never saw the break
      if (r.route.stop || (r.path[0][0] - los) / YL <= 6) r.relLook = clock + TOP.look;   // snap the head round to the QB
      dblMove(r, r.leg - 1);
      if (r.route.chatter && r.leg === 1) r.chatterUntil = clock + r.route.chatter;
      const next = r.leg < r.path.length ? r.path[r.leg] : null;
      if (next) {
        routeCut(r, bc, next[0], next[1], BK, 0);
        if (r === rb && abilOn(r, 'texasTwoStep')) for (const d of back7) if (d.man === r && d.role === 'LB' && !udCtl(d) && !(d.biteUntil > clock)) { d.biteUntil = clock + ABIL_FX.texasTwoStep; d.biteV = { x: 0, y: -Math.sign(r.vy || 1) * d.top * 0.5 }; }   // (Texas Two-Step: a free step on the backer out of his break)
      } else if (r.route.stop) r.speed = 0;
      r.chopFrom = null;
      if (clock < (r.burstUntil || 0)) r.cutUntil = 0;   // a double move's second move: no slow re-accel out of it
    }
  } else if (!r.route.stop) {
    // the route's run out and the QB still has it: he either works with the QB (drifts to his side, a throwing lane) or takes off deep
    let cx = r.cont.x, cy = r.cont.y;
    if (!tut && !isRunPlay && (state === 'drop' || state === 'pocket') && r.pathDoneAt != null && clock - r.pathDoneAt >= ROUTE_END.after) {
      if (r.endPlan == null) r.endPlan = Math.random() < ROUTE_END.deep ? 'deep' : 'qb';
      const aw = coldNo() ? rm(r, 'awr', A5.wr.space) : 0;
      if (aw >= ROUTE_END.awrMin) {   // aware: works to open space (room, a lane, never next to a teammate)
        if (!(clock < r.esT)) { r.esT = clock + ROUTE_END.reread; routeEndPick(r, aw); }
        const dx = r.esX - r.x, dy = r.esY - r.y, l = Math.hypot(dx, dy);
        if (l > 0.6 * YD) { cx = dx / l; cy = dy / l; } else { cx = cy = 0; r.speed = Math.min(r.speed, 1.5 * YD); }
      } else {
        if (!(clock < r.esT)) {   // (picked, then held: never a new way every step)
          r.esT = clock + ROUTE_END.reread;
          if (r.endPlan === 'deep') { cx = 1; cy = 0.15 * (Math.sign(r.cont.y) || 0); }
          else if (Math.abs(qb.y - r.y) > 2 * YD) { cx = 0.3; cy = Math.sign(qb.y - r.y) * 0.9; }
          else { cx = 0.6; cy = 0; }
          if (coldNo() && routeEndCrowd(r, r.x + cx * 3 * YD, r.y + cy * 3 * YD)) { cy = -cy || (r.y > MID ? -0.8 : 0.8); cx *= 0.5; }   // (headed next to a teammate: the other way)
          r.esX = cx; r.esY = cy;
        }
        cx = r.esX; cy = r.esY;
      }
      if (cx || cy) r.speed = Math.max(r.speed, 0.7 * WR_TOP);
    }
    turnMove(r, r.x + cx * 3 * YD, r.y + cy * 3 * YD, step, dt);
    if (r.x > ROUTE_X_MAX) {            // flatten at the back of the end zone instead of running out of it
      r.x = ROUTE_X_MAX;
      r.cont = { x: 0, y: Math.sign(r.cont.y) || (r.y > MID ? 1 : -1) };
    }
    if (r.y < Y_MIN + 2.5 * YD || r.y > Y_MAX - 2.5 * YD) {
      r.y = clampRouteY(r.y);
      r.cont = { x: 1, y: 0 };
    }
  } else if ((r.workBack || 0) < TOP.workBack.yd * YD && (state === 'drop' || state === 'pocket')) {
    // work back to the QB: a settled hitch / curl / comeback comes back a step to show a target
    const wbV = oxLive() ? Math.min(TOP.workBack.speed * YD, Math.sqrt(2 * ROUTE_TECH.wbAcc * YD * (r.workBack || 0)) + ROUTE_TECH.wbAcc * YD * dt) : TOP.workBack.speed * YD;   // (builds up from the stop)
    const st = wbV * dt, dx = qb.x - r.x, dy = (qb.y - r.y) * 0.3, l = Math.hypot(dx, dy) || 1;
    if (!tut && coldNo() && routeEndCrowd(r, r.x + dx / l * 1.5 * YD, r.y + dy / l * 1.5 * YD)) { r.speed = 0; return; }   // (working back would put him next to a teammate: he holds)
    r.x += dx / l * st; r.y = clampRouteY(r.y + dy / l * st); r.workBack = (r.workBack || 0) + st; r.speed = wbV;
  } else {
    r.speed = 0;
  }
}

// --- QB sync (v0.82 offense job, phase 3; QB_SYNC in 01): the reticle (yours, or the CPU QB's eyes) is read by the receivers as it is by the defenders (qeTrack)
const QSA = { t: -1, on: false, x: 0, y: 0, still: 0 };
function qsAimNow() {   // this frame's reticle (cached per step)
  if (QSA.t === clock) return QSA.on;
  const dt = clock > QSA.t ? clock - QSA.t : 0; QSA.t = clock;
  let on = false, x = 0, y = 0;
  if ((state === 'drop' || state === 'pocket') && !runner) {
    if (SIDE.ctl.off !== 'cpu' && aim) { let dx = -MIRROR * (aim.cx - aim.sx) * AIM_POWER, dy = (aim.sy - aim.cy) * AIM_POWER; const L = Math.hypot(dx, dy), cap = maxThrow(dx, dy); if (L > cap && L > 0) { dx *= cap / L; dy *= cap / L; } x = qb.x + dx; y = qb.y + dy; on = true; }
    else if (SIDE.ctl.off === 'cpu' && CPU_EYE.on) { x = CPU_EYE.x; y = CPU_EYE.y; on = true; }
  }
  if (on && QSA.on && Math.hypot(x - QSA.x, y - QSA.y) < QB_SYNC.parkYd * YD) QSA.still += dt; else QSA.still = 0;
  QSA.on = on; QSA.x = x; QSA.y = y;
  return on;
}
function bptConvert(r) {   // a man who pointed and was right: his hot route (slant / hitch / fade by leverage); the back picks the man up
  const d = back7[r.bpI]; if (!d || pracLive() || pcrTutLive()) return;
  if (r === rb) { if (!pcrQbOn()) { rb.passBlock = true; rb.protect = true; rb.assign = d; } return; }   // (a Career QB: only the player checks the back)
  const s = sides.find(q => q.recs.includes(r)); if (!s) return;
  const inside = Math.abs(d.y - MID) < Math.abs(r.y - MID);
  setPath(r, ROUTES[d.role === "CB" ? "go" : inside ? "slant" : "hitch"], s.dir);
}
// a receiver only reads your reticle once he has run his whole drawn route (go / seam / fade: past minYd downfield), and only while he can see the QB:
// head snapped round (relLook, not from the reticle itself) or running across / back toward the line (not straight away)
function qsCanSee(r) {
  const L = QB_SYNC.late;
  const P = r.path, k = r.route ? routeKind(r.route) : '';
  if (P.length === 1 || k === 'go' || k === 'seam' || k === 'fade') { if ((r.x - los) / YL < L.minYd) return false; }
  else if (r.leg < P.length) return false;   // (the whole drawn path, to its last line and arrow, is run first)
  if (r.relLook > clock && !r.qsLook) return true;
  const sp = Math.hypot(r.vx || 0, r.vy || 0); if (sp < YD) return true;
  return (r.vx || 0) / sp < QB_SYNC.lookCos;
}
function qsAdjust(r, dt) {
  if (pracLive()) return;   // (practice: every man runs the route he was given, the one drawn)
  if (!oxLive() && !(r.bpI >= 0)) return;
  if (r.qsP !== runPid) {   // the snap: blitz point hot route, an uncovered man looks at once, per-play rolls
    r.qsP = runPid; r.qsBy = 0; r.qsDone = 0; r.qsLook = 0; r.qsWr = 0;
    if (r.bpI >= 0 && r.bpOk && oxLive() && false) bptConvert(r);   // (set before the snap, qbCallTick)
    if (!oxLive()) return;
    const awr = rtSkill(diffAwrZ(r, rz(r, 'awr')));
    r.qsFz = 0;
    let near = 1e9; for (const d of back7) if (d) near = Math.min(near, Math.hypot(d.x - r.x, d.y - r.y));
    if (near > QB_SYNC.uncovYd * YD) r.relLook = clock + TOP.look;
    return;
  }
  if (!oxLive() || !r.path || r.teBlock || r.passBlock || (r.leg < 1 && !(r.path.length === 1)) || !qsAimNow() || !qsCanSee(r)) return;
  const Q = QB_SYNC, awr = rtSkill(diffAwrZ(r, rz(r, 'awr'))), chem = abilOn(qb, 'chemistry') ? Q.chemK : 1;
  const ax = QSA.x - qb.x, ay = QSA.y - qb.y, rx = r.x - qb.x, ry = r.y - qb.y;
  const cos = (ax * rx + ay * ry) / ((Math.hypot(ax, ay) * Math.hypot(rx, ry)) || 1), cone = (Q.cone[0] + (Q.cone[1] - Q.cone[0]) * awr) * chem * (abilOn(r, 'teachersPet') ? 1.3 : 1) * Math.PI / 180;
  if (cos < Math.cos(cone) || Math.hypot(QSA.x - r.x, QSA.y - r.y) > Q.near * YD) {   // (not his ball: a lean he took while the reticle swept past him eases back, so a far fade stays a fade)
    if (r.qsBy && !r.qsDone) { const st = Math.max(-Q.rate * dt, Math.min(Q.rate * dt, -r.qsBy)); shiftRoute(r, 0, st); r.qsBy += st; }
    return;
  }
  if (!r.qsLook) { r.qsLook = 1; r.relLook = clock + TOP.look * (abilOn(r, 'teachersPet') ? 0.5 : 1); if (Math.random() < Q.wrong) { r.qsWr = 1; r.ocBust = 1; } }   // (head round early; a rare wrong read = a '?')
  if (r.qsDone || !r.route) return;
  const kind = routeKind(r.route), out = Math.sign(r.y - MID) || 1, k = shellKey(coverage);
  const ahead = QSA.x > r.x - YL;
  if (ahead && QSA.still > Q.settle) {   // throw him open: he leans toward the reticle (wrong read: a little the other way); only once the reticle has settled on him, never as it sweeps by
    const B = Q.late.bend, bend = B[0] + (B[1] - B[0]) * awr, want = Math.max(-bend, Math.min(bend, (QSA.y - r.y) / YD)) * (r.qsWr ? -0.5 : 1);
    const st = Math.max(-Q.rate * dt, Math.min(Q.rate * dt, want - r.qsBy));
    if (st) { shiftRoute(r, 0, st); r.qsBy += st; }
  }
}
// --- route technique (v0.82 offense job, phase 2; tunables ROUTE_TECH / ROUTE_BRK / ROUTE_STEM in 01): at the snap, by AGILITY / AWARENESS / SPEED
const rtSkill = z => Math.max(0, Math.min(1, 0.5 + 0.25 * z));
function rtTurnCos(P, i, x0, y0) {   // cos of the turn at path point i (1 = straight on)
  const p = P[i], nx = P[i + 1]; if (!nx) return 1;
  const pv = i ? P[i - 1] : [x0, y0], ax = p[0] - pv[0], ay = p[1] - pv[1], bx = nx[0] - p[0], by = nx[1] - p[1];
  return (ax * bx + ay * by) / ((Math.hypot(ax, ay) * Math.hypot(bx, by)) || 1);
}
function routeTechSet() {
  if (pracLive() || !oxLive() || !back7 || !recs) return;
  const T = ROUTE_TECH, key = shellKey(coverage), man = key === 'c0' || key === 'c1' || CONCEPT_KEYS[coverage] === '2m';
  let deep = 0; for (const d of back7) if (d && d.x > los + T.deepYd * YL) deep++;
  const exact = typeof abilOn === 'function' && qb && xfOn(qb, 'honorRoll');   // (Honor Roll: every man runs exact depths)
  for (const r of recs) {
    const rt = routeTag(r.route), P = r.path;
    if (!rt || !P || !P.length || r.teBlock || rt.screen) continue;
    const agi = rtSkill(rz(r, 'agi')), awr0 = rtSkill(diffAwrZ(r, rz(r, 'awr'))), kind = routeKind(rt), mid = Math.sign(MID - r.y) || 1;
    const rr = cpuDK(r, 'cpuRte'), awr = Math.min(1, awr0 * rr);   // (CPU ROUTE RUNNING: the computer's receivers only: less depth error / drift, better leverage)
    r.rtK = xfOn(r, 'origami') ? ABIL_FX.xfOrigami : 1 - T.cutKeep * agi;   // (Origami: no speed lost in the cut)
    r.rtChop = (T.chopLo + (T.chopHi - T.chopLo) * agi) * (abilOn(r, 'sharpCorners') ? ABIL_FX.sharpCorners : 1);
    if (kind === 'comeback') { const d = (T.comeback[0] - P[0][0] / YL + r.x / YL) * YL; for (const p of P) p[0] = Math.min(ROUTE_X_MAX, p[0] + d); }   // looks like a go to 15, back to 13
    if (!exact && P.length >= 2) { const e = (1 - awr0) * T.depthErr * (Math.random() * 2 - 1) * YL / rr; for (const p of P) p[0] = Math.min(ROUTE_X_MAX, Math.max(Math.min(p[0], los + YL), p[0] + e)); }   // (only the error is floored at 1 yd: a drawn flat stays flat)
    for (let i = 0; i < P.length - 1; i++) if (rtTurnCos(P, i, r.x, r.y) < 0.3 && rt.brk === 'roll') P[i + 1][0] = Math.min(ROUTE_X_MAX, P[i + 1][0] + (1 - agi) * T.roundYd * YL / rr);   // a round cut drifts upfield (roll breaks only)
    if (rt.brk === 'speed' && (kind === 'go' || kind === 'goconv' || kind === 'fade')) { const L = P[P.length - 1]; L[1] = Math.max(Y_MIN + T.sideYd * YD, Math.min(Y_MAX - T.sideYd * YD, L[1])); }
    if (rt.stem === 'in' && P.length >= 2 && P[0][0] - r.x > 4 * YL) P.unshift([r.x + 0.55 * (P[0][0] - r.x), clampRouteY(r.y + mid * T.stemIn * YD)]);
    else if (rt.stem === 'out' && P.length >= 2) {   // an in-breaker leans his stem off his man's leverage
      let near = null, nd = 1e9; for (const d of back7) { if (!d) continue; const dd = Math.hypot(d.x - r.x, d.y - r.y); if (dd < nd) { nd = dd; near = d; } }
      if (near && nd < 10 * YD) { const inside = Math.sign(near.y - r.y) === mid; P[0][1] = clampRouteY(P[0][1] + (inside ? -mid : mid) * T.levYd * awr * YD); }
    }
    if (!T.stopStays && rt.stop && man && rt.brk === 'stop' && Math.random() < awr * T.manAwr) {   // vs man: he keeps running out of it
      const a = P.length > 1 ? P[P.length - 2] : [r.x, r.y], b = P[P.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const dy = Math.abs(b[1] - a[1]) > 0.2 * YD ? (b[1] - a[1]) / l : -mid * 0.9, dx = Math.abs(b[1] - a[1]) > 0.2 * YD ? (b[0] - a[0]) / l : 0.3;
      P.push([Math.min(ROUTE_X_MAX, b[0] + dx * T.manRun * YL), clampRouteY(b[1] + dy * T.manRun * YD)]);
      r.route = Object.assign({}, rt, { stop: false });
    } else if (rt.stop && !man && rt.brk === 'stop') {   // vs zone: the sit slides into the window between the two nearest underneath men
      const E = P[P.length - 1]; let a = null, b = null, da = 1e9, db = 1e9;
      for (const d of back7) { if (!d || d.x < los + T.underYd[0] * YL || d.x > los + T.underYd[1] * YL) continue; const dd = Math.abs(d.y - E[1]); if (dd < da) { b = a; db = da; a = d; da = dd; } else if (dd < db) { b = d; db = dd; } }
      if (a && b) { const wy = (a.y + b.y) / 2, m = Math.max(-T.winYd * YD, Math.min(T.winYd * YD, wy - E[1])); E[1] = clampRouteY(E[1] + m * (abilOn(r, 'sitDownArtist') ? 1 : awr)); }
    }
    if (kind === 'post' || kind === 'skinnypost' || kind === 'postshort') { const E = P[P.length - 1]; E[1] = clampRouteY(E[1] + (deep >= 2 ? mid * T.postMid : deep === 1 ? -mid * T.postSkinny : 0) * awr * YD); }
    const a = P.length > 1 ? P[P.length - 2] : [r.x, r.y], b = P[P.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    r.cont = { x: (b[0] - a[0]) / l, y: (b[1] - a[1]) / l };
  }
}
// --- open space (ROUTE_END): not in the cold open (its scripted men), never next to another catcher
const coldNo = () => !(typeof CO !== 'undefined' && CO);
// another catcher (on or off a route, the back too) is within ROUTE_END.apart yd of (x, y), now or where he is headed (his own spot, or look s on)
function routeEndCrowd(r, x, y) {
  const A = ROUTE_END.apart * YD, T = ROUTE_END.look;
  for (let i = -1; i < recs.length; i++) {
    const c = i < 0 ? rb : recs[i];
    if (!c || c === r || c.teBlock || (c === rb && (!rb.route || rb.protect))) continue;
    if (Math.hypot(c.x - x, c.y - y) < A) return true;
    const fx = c.esT != null && c.pathDoneAt != null ? c.esX : c.x + (c.vx || 0) * T, fy = c.esT != null && c.pathDoneAt != null ? c.esY : c.y + (c.vy || 0) * T;
    if (Math.hypot(fx - x, fy - y) < A) return true;
  }
  return false;
}
// an aware receiver's next spot: the best open one by room from the defense + a throwing lane, a short move; a spot by a teammate is never picked
function routeEndPick(r, aw) {
  const E = ROUTE_END; let best = -1e9, bx = r.x, by = r.y, any = false;
  for (const o of ROUTE_END_CAND) {
    const x = Math.min(ROUTE_X_MAX, Math.max(los + 2 * YL, r.x + o[0] * YL)), y = clampRouteY(r.y + o[1] * YD);
    if (routeEndCrowd(r, x, y)) continue;
    let room = E.room * YD, lane = E.lane * YD;
    const lx = x - qb.x, ly = y - qb.y, ll = lx * lx + ly * ly || 1;
    for (const d of back7) {
      if (!d || d.action) continue;
      room = Math.min(room, Math.hypot(d.x - x, d.y - y));
      const t = Math.max(0, Math.min(1, ((d.x - qb.x) * lx + (d.y - qb.y) * ly) / ll));
      lane = Math.min(lane, Math.hypot(d.x - qb.x - lx * t, d.y - qb.y - ly * t));
    }
    const s = (room + E.laneK * lane - E.moveK * Math.hypot(x - r.x, y - r.y)) / YD + Math.random() * E.noise * Math.max(0, 2 - aw)
      + (r.esH != null && (x !== r.x || y !== r.y) ? E.keepK * Math.cos(Math.atan2(y - r.y, x - r.x) - r.esH) : 0);
    if (s > best) { best = s; bx = x; by = y; any = true; }
  }
  if (!any && r.esX != null && !routeEndCrowd(r, r.esX, r.esY)) return;   // (nowhere clear: keep the spot he had if it still is)
  r.esX = bx; r.esY = by;
  if (Math.hypot(bx - r.x, by - r.y) > 0.6 * YD) r.esH = Math.atan2(by - r.y, bx - r.x);
}

// Two route runners within ROUTE_SPACING.yards of each other (past the release) slide apart: each shifts
// himself and the rest of his route away from the other, mostly sideways so the timing holds.
// (The target of a pass in the air goes for the ball and doesn't move; the other man makes all the room.)
function spaceReceivers(dt) {
  if (!ROUTE_SPACING.inPlay) return;   // (off: receivers hold their route paths, however close they get)
  const rs = catchers().filter(r => r !== runner && !r.action && r.route && r.x > los + ROUTE_SPACING.release * YL);
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i], b = rs[j];
    const sa = sides.find(s => s.recs.includes(a));
    if (sa && sa.recs.includes(b) && SPACING_EXEMPT.includes(sa.combo.split('  ')[0])) continue;   // designed to cross/stack: don't push them apart
    let dx = (b.x - a.x) / YL, dy = (b.y - a.y) / YD;
    const d = Math.hypot(dx, dy), want = ROUTE_SPACING.yards + 1.5;   // starts easing them apart a little early so they stay clear of 5
    if (d >= want) continue;
    if (d < 0.01) { dx = 0; dy = Math.sign(b.y - MID) || 1; }   // right on top of each other: split by side of the field
    const n = Math.hypot(dx * 0.5, dy) || 1, ux = dx * 0.5 / n, uy = dy / n;
    const amt = ROUTE_SPACING.push * (1 - d / want) * dt;
    const aMoves = !(state === 'flight' && a === tgt), bMoves = !(state === 'flight' && b === tgt);
    const share = aMoves && bMoves ? 0.5 : 1;
    if (aMoves) shiftRoute(a, -ux * amt * share, -uy * amt * share);
    if (bMoves) shiftRoute(b, ux * amt * share, uy * amt * share);
    // still closing on each other (a crosser, or a man pinned on the sideline): the lesser option throttles
    // down a beat to let the other one through (back < tight end < slot < outside receiver; the target never)
    // (nobody throttles down for spacing: an untouched route runner never loses speed mid-route)
  }
}
function shiftRoute(r, yx, yy) {   // in yards: downfield, lateral
  const ox = yx * YL, oy = yy * YD, y0 = r.y;
  r.x += ox; r.y = clampRouteY(r.y + oy);
  const oyr = r.y - y0;   // what the sideline let him have
  for (let k = r.leg; k < r.path.length; k++) { r.path[k][0] += ox; r.path[k][1] = clampRouteY(r.path[k][1] + oyr); }
}

// a receiver who can reach the ball's landing spot before it comes down
const canPlayBall = r => Math.hypot(ball.tx - r.x, ball.ty - r.y) <= (r.speed || WR_TOP) * (1 - ball.p) * ball.T + CATCH_RADIUS;
// A throw that isn't on his route: how far (0..1) the landing spot is from the rest of his route, generously (within yards of it is a
// route throw, so the QB has lots of room; then it ramps up over span yards). A miss makes him read the ball read x later (a share of
// TRACK.read) and run slow x slower to it. Cached per throw (cleared when the ball isn't in the air).
const ROUTE_MATCH = { yards: 9, span: 9, read: 1.6, slow: 0.2 };   // (a throw that isn't on his route: he reads it later and gets to it slower)
function routeMiss(r) {
  if (r.missK != null) return r.missK;
  const pts = [[r.x, r.y], ...r.path.slice(Math.min(r.leg || 0, r.path.length))];
  const last = pts[pts.length - 1];
  if (r.route && !r.route.stop) pts.push([last[0] + r.cont.x * 20 * YL, clampRouteY(last[1] + r.cont.y * 20 * YD)]);   // (a route keeps running)
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[Math.min(i + 1, pts.length - 1)];
    const dx = (bx - ax) / YL, dy = (by - ay) / YD, px = (ball.tx - ax) / YL, py = (ball.ty - ay) / YD, l2 = dx * dx + dy * dy;
    const k = l2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(px - dx * k, py - dy * k));
  }
  return r.missK = Math.max(0, Math.min(1, (best - ROUTE_MATCH.yards) / ROUTE_MATCH.span));
}
// the receiver (route runner) nearest where the ball is coming down
const nearestToBall = () => [...recs, rb].filter(r => r.route && !r.teBlock && !r.protect).sort((a, b) => Math.hypot(ball.tx - a.x, ball.ty - a.y) - Math.hypot(ball.tx - b.x, ball.ty - b.y))[0];
// A player who's gotten to the predicted landing spot early doesn't stand there: while the ball's still well short of it he
// steps back toward the ball itself (then the usual jump/reach for it takes over as it arrives)
const BALL_MEET = { zone: 1.3, far: 3, step: 0.6, ease: 0.25 };   // waiting at the spot: within zone yd of it, a ball under far yd off draws him step yd toward it; ease = slowest he jogs into the spot when early (x speed, inside TRACK.settle)
// --- ball tracking ---------------------------------------------------------------------
// How a man reads a pass in the air (tunables BT in 01-tuning): his skill, this throw's read (made once a throw, kept on p.bt), where he
// thinks it lands right now, how long it takes him to get somewhere off the momentum he has, and the spot on its path he should meet it at.
function btSkill(p) {
  return Math.max(0, Math.min(1, 0.5 + BT.k * (BT.w.ctc * rz(p, 'ctc') + BT.w.awr * diffAwrZ(p, rz(p, 'awr')) + BT.w.cov * diffAwrZ(p, rz(p, 'cov')))));   // (AWARENESS sliders on the two reads)
}
const btReadK = p => 1 + BT.read * (1 - 2 * btSkill(p));   // x the time before he locates the ball
function btRead(p) {
  const b = p.bt;
  if (b && b.fx === ball.fx && b.fy === ball.fy && b.T === ball.T) return b;
  const s = btSkill(p), fl = Math.hypot(ball.tx - ball.fx, ball.ty - ball.fy) || 1, ux = (ball.tx - ball.fx) / fl, uy = (ball.ty - ball.fy) / fl;
  // the misjudgment: mostly its depth (short / long), a little to either side; worse on deep lobs, small on bullets
  const mag = BT.err * YD * (1 - s) ** 1.5 * Math.min(1, fl / (BT.errDeep * YL)) * (ball.bullet ? BT.errBullet : 1) * (0.4 + 0.6 * Math.random());
  const al = (Math.random() < 0.5 ? -1 : 1) * mag * BT.along, ac = (Math.random() * 2 - 1) * mag * (1 - BT.along);
  const sp = Math.hypot(p.vx || 0, p.vy || 0), away = sp > YD ? Math.max(0, (p.vx * ux + p.vy * uy) / sp) : 0;   // (running away from the passer: his back is to it)
  return p.bt = { fx: ball.fx, fy: ball.fy, T: ball.T, s, ex: ux * al - uy * ac, ey: uy * al + ux * ac, late: BT.blind * away * (1.5 - s),
                  lock: BT.lock[0] + (BT.lock[1] - BT.lock[0]) * (1 - s), cp: 1, come: false };
}
// how far off the real landing spot his read still is (shrinks smoothly to nothing by his lock point: he adjusts as it comes down)
function btOff(p) {
  if (tut) return { x: 0, y: 0 };
  const b = btRead(p), k = Math.max(0, Math.min(1, (b.lock - ball.p) / (b.lock * 0.6))), e = k * k * (3 - 2 * k) + wxFlashK() * WX_X.storm.flashBt;   // (a lightning flash: everyone loses it for a beat)
  return { x: b.ex * e, y: b.ey * e };
}
// seconds for him to get to a spot from the speed and heading he has now (a reversal and a standing start both cost time)
function btTime(p, x, y, top) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), sp = Math.hypot(p.vx || 0, p.vy || 0), tp = Math.max(YD, top);
  if (d < 1) return 0;
  const cos = sp > 0.5 * YD ? (p.vx * dx + p.vy * dy) / (sp * d) : 1, fr = Math.min(1, sp / tp);
  return d / tp + BT.turn * (1 - cos) / 2 * fr + BT.start * (1 - fr) * Math.min(1, d / (3 * YD));
}
// where he goes to catch it: where he thinks it lands, or (when he'd only be standing there waiting) the earliest spot on its way down
// he can be at with the ball under maxZ: he works back to the ball. Returns { x, y, t = s until the ball is there }.
function btMeet(p, top, maxZ, R, come, dt) {
  const b = btRead(p), o = btOff(p), rem = (1 - ball.p) * ball.T;
  let cp = 1;
  if (come && !tut && !b.come && rem - btTime(p, ball.tx + o.x, ball.ty + o.y, top) > BT.early) b.come = true;   // (once he's coming back for it he keeps coming)
  if (come && b.come) {
    for (let i = 1; i < 24; i++) {
      const q = ball.p + (1 - ball.p) * i / 24;
      if (q < BT.from || passZ(ball, q) > maxZ * BT.come) continue;
      const x = passX(ball, q) + o.x, y = passY(ball, q) + o.y;
      if (btTime(p, x, y, top) - R * 0.5 / Math.max(YD, top) + BT.margin <= (q - ball.p) * ball.T) { cp = q; break; }
    }
  }
  b.cp = Math.max(ball.p, Math.min(1, b.cp + (cp - b.cp) * Math.min(1, BT.ease * dt)));   // (the spot slides along the path, never jumps)
  return { x: passX(ball, b.cp) + o.x, y: passY(ball, b.cp) + o.y, t: (b.cp - ball.p) * ball.T };
}
// true when the rest of the pass's path comes within R of where he stands with the ball no higher than maxZ
function btInPath(p, R, maxZ) {
  for (let i = 0; i <= 12; i++) {
    const q = ball.p + (1 - ball.p) * i / 12;
    if (passZ(ball, q) > maxZ) continue;
    if (Math.hypot(passX(ball, q) - p.x, passY(ball, q) - p.y) <= R) return true;
  }
  return false;
}
// a stray ball's cover man (DB_TRACK): the earliest spot on the pass's way down (ball under chest x his reach) he can be at when it is, into DBM (false = none)
const DBM = { x: 0, y: 0, t: 0 }, DBG = { pid: -1, b: null, who: null };
function dbMeet(d) {
  const T = DB_TRACK, top = d.top || 6 * YD, mz = (d.reachZ || 30 * S) * T.chest;
  for (let i = 1; i <= 24; i++) {
    const q = ball.p + (1 - ball.p) * i / 24;
    if (q < T.from || passZ(ball, q) > mz) continue;
    const x = passX(ball, q), y = passY(ball, q), t = (q - ball.p) * ball.T;
    if (btTime(d, x, y, top) <= t) { DBM.x = x; DBM.y = y; DBM.t = t; return true; }
  }
  return false;
}
// once a throw (from DB_TRACK.at s out): the target won't get there and no catcher is near where it comes down = the back-seven man who meets it soonest
// goes for it (DBG.who). No random numbers: the catch itself rolls in updateFlight as before
function dbGoPick(rem) {
  const G = DBG; if ((G.pid === runPid && G.b === ball) || rem > DB_TRACK.at || rem <= 0.05 || !tgt || tgt.isPasser || tgt.hasBall || ball.bob || !dfxLive()) return;
  const cs = catchers();   // (any catcher who can still get to where it comes down, by his own momentum: not a stray ball)
  for (let i = 0; i < cs.length; i++) { const r = cs[i]; if (!r.isPasser && btTime(r, ball.tx, ball.ty, r.top || WR_TOP) - catchRadius(r) * DB_TRACK.near / Math.max(YD, r.top || WR_TOP) <= rem + DB_TRACK.slack) return; }
  G.pid = runPid; G.b = ball; G.who = null;
  let bt = Infinity;
  for (let i = 0; i < back7.length; i++) {
    const d = back7[i];
    if (d.action || grounded(d) || udCtl(d) || pushedOff(d) || d.blitz || !dbMeet(d)) continue;
    const t = btTime(d, DBM.x, DBM.y, d.top || 6 * YD);
    if (t < bt) { bt = t; G.who = d; }
  }
}
// defendBall: the stray ball's man attacks its path, eyes on it, through the meet spot; catching hands only at the end (true = moved)
function dbGoMove(d, dt) {
  const G = DBG; if (G.pid !== runPid || G.b !== ball || G.who !== d || !ball.inAir || state !== 'flight') return false;
  const px = d.x, py = d.y, rem = (1 - ball.p) * ball.T;
  let mx = ball.tx, my = ball.ty; if (dbMeet(d)) { mx = DBM.x; my = DBM.y; }
  const ux = mx - d.x, uy = my - d.y, ul = Math.hypot(ux, uy);
  const ax = ul > 0.2 * YD ? mx + ux / ul * DB_TRACK.thru * YD : ball.x, ay = ul > 0.2 * YD ? my + uy / ul * DB_TRACK.thru * YD : ball.y;
  steer(d, ax, ay, d.top, d.accel, dt); clampField(d); setVelocity(d, px, py, dt);
  d.eyes = 'ball'; d.headTo = 'ball'; d.lookAt = null;
  d.tipArms = false; d.tipK = 0; d.engaged = false; d.fightOn = null;
  d.reach = rem < DB_TRACK.hands;
  if (d.reach) d.face = Math.sign(ball.x - d.x) || d.face;   // (his body turns to the ball once, as he plays it; before that only his head follows it and he faces his run (setVelocity): a ball thrown over him never turns him round and back)
  return true;
}
function ballOrSpot(p, x, y) {
  // (at the spot he waits on it; only a ball nearly on him (within 3 yd) draws him a step to meet it. Stepping toward a far-off ball took him
  //  off the spot, then back onto it, every frame: the jitter on the sideline when the throw sails out of bounds)
  // (the step is a fixed point BALL_MEET.step yd from the spot toward the ball, picked only from where the ball is, never from where he
  //  stands: aiming at the ball itself walked him out of the 0.8 yd zone, back to the spot, in again... the rocking under a lob)
  const dx = ball.x - x, dy = ball.y - y, bd = Math.hypot(dx, dy);
  if (state !== 'flight' || Math.hypot(p.x - x, p.y - y) > BALL_MEET.zone * YD || bd > BALL_MEET.far * YD || bd < 0.05 * YD) return { x, y };
  const k = Math.min(bd, BALL_MEET.step * YD) / bd;
  return { x: x + dx * k, y: Math.max(Y_MIN + 4, Math.min(Y_MAX - 4, y + dy * k)) };
}
// where the ball will meet his body: the point of its remaining path nearest where his run takes him by then (a loose ball: where it is now).
// Fills CL_MEET (x, y, z, t = s from now): no objects made
const CL_MEET = { x: 0, y: 0, z: 0, t: 0 };
function catchMeet(p) {
  const M = CL_MEET;
  if (state !== 'flight' || !ball.inAir || ball.fx === undefined) { M.x = ball.x; M.y = ball.y; M.z = ball.z || 0; M.t = 0; return M; }
  const vx = p.vx || 0, vy = p.vy || 0; let bd = Infinity;
  for (let i = 0; i <= 12; i++) {
    const q = ball.p + (1 - ball.p) * i / 12, t = (q - ball.p) * ball.T, A = passAt(ball, q), g = Math.hypot(A.x - p.x - vx * t, A.y - p.y - vy * t);
    if (g < bd) { bd = g; M.x = A.x; M.y = A.y; M.z = A.z; M.t = t; }
  }
  return M;
}
// the look a man takes the ball in, from where it meets his body (catchMeet) and how he moves against the throw (CATCH_LOOK): 'over' = running away from
// the QB, a lob dropping in ahead of him from behind (not a bullet, fallen CATCH_LOOK.overDrop sprite units from its arch: a flat ball is taken 'across',
// hands out to it, head back, still running); 'turn' = it arrives short of him, or he is settling / slowing / coming back: he turns to face it;
// 'across' = running across the field, the ball coming from the side; 'back' = thrown behind him at the sideline (the back-shoulder turn)
function catchLookOf(p) {
  const L = CATCH_LOOK, M = catchMeet(p), vx = p.vx || 0, vy = p.vy || 0, sp = Math.hypot(vx, vy);
  // (the look he has now keeps a margin on each test, so a meet spot hovering on a line never swings him back and forth)
  const cur = p.catchLook, turned = cur === 'turn' || cur === 'back', K = cur ? L.keep : 0;
  if (sp < L.run * YD * (turned ? 1 + K : 1 - K)) return 'turn';
  const air = state === 'flight' && ball.inAir && ball.fx !== undefined, dx = air ? ball.tx - ball.fx : ball.vx || 0, dy = air ? ball.ty - ball.fy : ball.vy || 0;
  const align = (dx * vx + dy * vy) / ((Math.hypot(dx, dy) || 1) * sp);   // (+1 running with the throw, away from the QB; -1 coming back at it)
  if (cur === 'over' && align > L.across) return 'over';   // (running away with it dropping in over him: he stays running away, head back)
  if (align < -L.back + (turned ? K : -K)) return 'turn';
  if (align < L.across + (cur === 'across' ? K : 0)) return 'across';
  const ahead = ((M.x - p.x - vx * M.t) * vx + (M.y - p.y - vy * M.t) * vy) / sp;   // (where it meets him against where his run has him by then: < 0 = short of him)
  if (ahead >= -L.short * YD * (turned ? 1 - 2 * K : 1 + 2 * K)) {
    if (!(air && !ball.bullet && (passZ(ball, 0.5) - M.z) / S > L.overDrop + (cur === 'across' ? L.keepDrop : 0))) return 'across';
    // (over the shoulder or attacking it, both realistic: the ball not leading him far, or arriving chest high or higher. One roll a reach, off clRoll)
    const band = catchBandOf(M.z - (p.z || 0), null), k = ((p.clRoll || 0) * 7.31) % 1;
    if (((ahead >= L.attackYd * YD && band !== 'chest' && band !== 'high') || k >= L.attack) && (!ball.bullet || (k * 3.71) % 1 < L.bulletOver)) return 'over';   // (a bullet: over the shoulder a third as often, hands out to it instead)
    return ahead < L.attackShort * YD && sp <= L.run * 1.5 * YD ? 'turn' : 'across';   // (arriving short: shoulders round to it; else hands out in front, still running)
  }
  return toSideline(p) < L.side * YD ? 'back' : 'turn';
}
// the ball's height at his body when it gets there, as a band (CATCH_BAND); cur keeps its band inside the margin
function catchBandOf(z, cur) {
  const B = CATCH_BAND, of = v => v > B.head * S ? 'high' : v > B.chest * S ? 'chest' : v > B.knee * S ? 'waist' : 'low';
  return cur && (of(z + B.hyst * S) === cur || of(z - B.hyst * S) === cur) ? cur : of(z);
}
// the same decision for a defender up for a pick: the ball's band against his own height when it gets there (his hands go there, jumpAim), and a ball
// from behind him turns him to face the throw
function pickLookTick(d, a) {
  const M = catchMeet(d);
  d.catchBand = catchBandOf(M.z - airZ(Math.min(a.dur, a.t + M.t), a.H), d.catchBand);
  if (ball.fx !== undefined && (ball.fx - d.x) * d.face < 0 && Math.abs(ball.fx - d.x) > 0.15 * YD) d.face = -d.face;
}
// ONE catch decision, made in the step every step while his hands are up for it (r.reach): his look (catchLookOf), held CATCH_LOOK.hold s before a new
// one is taken; a change starts the drawing's blend clock (catchLookT, from catchLookFrom). The extra styles are choices inside a look (catchStyle, from one
// roll a reach): 'over' -> over / overBasket, 'back' -> back, 'across' -> wide (well off his path) / hands / body, 'turn' -> hands / body. 'turn' and
// 'back' set his facing chest to the QB (the drawing eases the turn)
function catchLookTick(r, dt) {
  if (!r.reach) { if (r.catchLook) { r.catchLookFrom = r.catchLook; r.catchLookT = clock; } r.catchLook = null; r.catchBand = null; r.catchStyle = null; r.overShoulder = false; r.clRoll = null; return; }
  if (r.clRoll == null) r.clRoll = Math.random();
  const want = catchLookOf(r), M = CL_MEET;
  if (!r.catchLook || want === r.catchLook) { r.clHold = 0; if (!r.catchLook) { r.catchLookFrom = null; r.catchLook = want; r.catchLookT = clock; } }
  else if ((r.clHold = (r.clHold || 0) + dt) >= (/turn|back/.test(want + r.catchLook) ? CATCH_LOOK.turnHold : CATCH_LOOK.hold)) {   // (a change that swings him round waits longer)
     r.catchLookFrom = r.catchLook; r.catchLook = want; r.catchLookT = clock; r.clHold = 0; }
  r.catchBand = catchBandOf(M.z - (r.z || 0), r.catchBand);
  const lk = r.catchLook, k = r.clRoll, rs = Math.hypot(r.vx || 0, r.vy || 0) || 1;
  const across = Math.abs((M.x - r.x) * (r.vy || 0) - (M.y - r.y) * (r.vx || 0)) / rs;
  r.catchSide = (Math.abs(M.y - r.y) > CATCH_LOOK.behind * YD || ball.fy == null ? Math.sign(M.y - r.y) : Math.sign(ball.fy - r.y)) || 1;   // (dead behind him: the side the throw comes from)
  r.catchStyle = lk === 'over' ? (k < OVER_BASKET.chance && r.catchBand !== 'high' ? 'overBasket' : 'over') : lk === 'back' ? 'back'
    : lk === 'across' && across > CATCH_LOOK.wide * YD ? 'wide' : k < (ball.bullet ? CATCH_LOOK.bodyBullet : CATCH_LOOK.body) ? 'body' : 'hands';
  r.overShoulder = r.catchStyle === 'over';   // ('overBasket' is drawn as its own low, in-tight catch)
  if ((lk === 'turn' || lk === 'back') && !r.action) r.face = Math.sign((ball.inAir && ball.fx !== undefined ? ball.fx : qb.x) - r.x) || r.face;   // (chest to the QB)
}
// a route runner's top speed while the defense has hands on him: jammed / hand-fought / stumbling (Infinity = free). One rule for the route code and a
// steered Career receiver (pcrRrStep's steer top), so the defense's hands slow him the same whoever drives
function wrCapTop(r, jammed, fighting) {
  let c = Infinity;
  if (r.falterUntil && !r.hasBall && r !== runner && clock < r.falterUntil) c = JAM.stumSpeed * WR_TOP;
  if (jammed) c = Math.min(c, JAM.slow * WR_TOP);
  else if (fighting) c = Math.min(c, (r.pos === 'SLOT' ? HANDFIGHT.slot : HANDFIGHT.slow) * WR_TOP);
  return c;
}
function updateReceiver(r, dt) {
  if (state !== 'flight') { r.missK = null; r.settling = false; }
  if (r.action) { updateAction(r, dt); catchLookTick(r, dt); return; }   // (up in a leap / laid out: his look is still checked every step)
  if (r.ahP !== runPid) { r.ahP = runPid; r.ahx = r.vx; r.ahy = r.vy; } else { const k = Math.min(1, dt / AI_LEAD2.headS); r.ahx += (r.vx - r.ahx) * k; r.ahy += (r.vy - r.ahy) * k; }   // (his heading over the last AI_LEAD2.headS s: aiLead2 off his route)
  const px = r.x, py = r.y;
  r.speed = Math.min(effTop(r, r.topBase || WR_TOP) * runFade(r), r.speed + WR_ACCEL * accelK(r) * (clock < (r.cutUntil || 0) ? CUT_REACCEL.accel : 1) * (clock < (r.burstUntil || 0) ? SELL.burst * Math.min(1.3, sellK(r)) : 1) * dt);

  if ((state === 'drop' || state === 'pocket') && !r.jamDone && r.x < los + JAM_ZONE && r !== rb) {
    // press corners jam on their own (never a deep-zone defender or a blitzer: they don't play press)
    const d = back7.find(d => !d.action && !d.man && !d.blitz && !(d.zone && d.zone.deep) && dist(d, r) <= JAM_RANGE);
    // corners are the best press players; slots slip jams quicker; the right release (climb / chip avoidance) dodges most of them
    if (d && Math.random() < Math.min(1, 1 / rm(r, 'agi', 'jamEvade')) * (r.rel && r.rel.good ? REL.zoneJam : 1)) landJam(r, d);
  }
  if (clock < (r.jamUntil || 0) && (state === 'drop' || state === 'pocket') && r.jammer && r.ripTries < RIP.tries && clock >= r.ripAt && !pcrRrMe(r)) {   // (a Career receiver rips on his own E: pcrRrRip)
    // a jammed receiver fights to get off it: a rip (swim) through the jammer's hands, a couple of tries while he's held
    r.ripTries++; r.ripAt = clock + RIP.gap;
    if (Math.random() < Math.min(RIP.max, RIP.base * rm(r, 'str', 'jam') * rm(r, 'agi', 'jamEvade') / (rm(r.jammer, 'str', 'jam') * jamBody(r, r.jammer)))) {
      r.jamUntil = clock; r.slow = Math.min(r.slow, JAM.after * RIP.slow);
      r.jammer.stickUntil = Math.min(r.jammer.stickUntil || 0, clock + RIP.stick); r.jammer.jamWon = false;
      r.swimLeft = DL_SWIM.anim;   // (a visible rip over the jammer's arms, no callout)
      r.jamFall = null; r.jamTrip = 0;   // (ripped free: no shove to the turf, no stumble later)
    }
  }
  // your own DB's jam holds only while his hands are on the man: once he is off him the hold, the shove and the late trip all end
  if (r.jammer && (clock < r.jamUntil || r.jamTrip) && dbMe(r.jammer) && dist(r, r.jammer) > REL_ANIM.handYd * YD) { r.jamUntil = Math.min(r.jamUntil, clock); r.jamFall = null; r.jamTrip = 0; }
  // a jam he's been losing for a while: finally shoved to the turf, or sent stumbling off the line
  if (r.jamFall && clock >= r.jamFall.at) {
    const kind = r.jamFall.kind; r.jamFall = null;
    if ((state === 'drop' || state === 'pocket') && r.jammer && !r.action) {
      if (kind === 'sit') { r.action = 'sit'; r.act = { t: 0, dur: 1.1 }; r.svx = r.svy = 0; r.jamUntil = clock + 1.1; popup(r, 'SHOVED DOWN', '#ffb36b'); }
      else { r.jamUntil = clock; r.slow = Math.min(0.6, (r.slow || 0) + JAM.stumSlow); r.falterUntil = clock + JAM.stumDur; r.falterK = 2; }
    }
  }
  // a hard jam can knock his feet out of rhythm: he stumbles a few steps into the route
  if (r.jamTrip && clock >= r.jamTrip) {
    r.jamTrip = 0;
    if ((state === 'drop' || state === 'pocket' || state === 'flight') && !r.action && !r.hasBall) { r.slow = Math.min(0.6, (r.slow || 0) + JAM.stumSlow); r.falterUntil = clock + JAM.stumDur; r.falterK = 2; popup(r, 'STUMBLES', '#ffb36b'); }
  }
  if (r.falterUntil && !r.hasBall && r !== runner) {   // (route runner stumbling: legs under him again after it)
    if (clock >= r.falterUntil) { r.falterUntil = 0; r.stumbleRec = clock; r.speed = (r.speed || 0) * STUMBLE.keep; }
    else r.speed = Math.min(r.speed, JAM.stumSpeed * WR_TOP);
  }
  const jammed =clock < (r.jamUntil || 0) && (state === 'drop' || state === 'pocket');
  // (drawn: hands up fighting the jammer's hands; also while a press man has his hands on him without a full jam: he never just accepts it)
  r.jamFightOn = jammed && r.jammer ? r.jammer : (state === 'drop' || state === 'pocket') && !r.action ? back7.find(d => (d.fightOn === r || (d.man === r && r.handfight)) && dist(d, r) < 1.7 * YD) || null : null;
  r.jamHands = r.jamFightOn || ((state === 'drop' || state === 'pocket') && !r.action && r.rel && r.rel.d && relHandsOn(r, r.rel) ? r.rel.d : null);   // (looks only: the hand fight shows for as long as a press man's hands are on him, not just the jam's own beat)
  jamMoveTick(r);
  const fighting = r.handfight;
  r.handfight = false;
  const cap = wrCapTop(r, jammed, fighting && !(clock < PRR.hfT && pcrRrMe(r)));   // (a Career receiver who swatted the hand off runs free of it: pcrRrQ)
  if (cap < r.speed) r.speed = cap;
  // chip and release (protCall): the tight end bumps the end on his side, then gets into his route
  if (r.chip && (state === 'drop' || state === 'pocket') && clock < r.chip.until) {
    const d = r.chip.d;
    moveToward(r, d.x - BLOCK_RANGE * 0.8, d.y, Math.max(r.speed, 3 * YD) * dt);
    if (!r.chip.hit && dist(r, d) <= BLOCK_RANGE * 1.15) {
      r.chip.hit = true; r.chip.until = Math.min(r.chip.until, clock + (abilOn(r, 'chipAndGo') ? 0 : CHIP.stick));   // (Chip and Go: straight into his route)
      if (!d.shed && d.shedAt < 50) d.shedAt += CHIP.hold * rm(r, 'str', 0.3);
      popup(r, 'CHIP', '#7fe3ff');
    }
    clampField(r); setVelocity(r, px, py, dt); r.face = 1; r.moving = true;
    return;
  }
  if (pcrRrStep(r, dt, cap)) { clampField(r); setVelocity(r, px, py, dt); r.moving = true; return; }   // (CAREER: your receiver while you steer him, or his own release / cut)
  if (PCR_WR_ST === r) pcrWrResume(r);
  // the release off the line (picked at the snap; its footwork runs until it's done, then the route)
  if ((state === 'drop' || state === 'pocket') && r !== rb && r.route && r.path && r.path.length && !r.teBlock) {
    if (!r.rel) pickRelease(r);
    if (jammed || r.action) r.rel.done = true;
    else if (!r.rel.done) {
      relStep(r, dt);
      clampField(r); setVelocity(r, px, py, dt); r.face = 1; r.moving = true;
      if (r.rel.done && clock < (r.jamUntil || 0)) jamFace(r, r.jammer);
      return;
    }
  }

  if (r === tgt && state === 'flight' && (keys.ShiftLeft || keys.ShiftRight || keys.KeyA)) r.runCatch = true;   // Shift held as it's thrown counts too
  const steerDir = arrowDir() || (r === tgt && state === 'flight' && pcrWrAny() && r.src === pcrMe() ? pcrAirDir() : null), step = r.speed * dt;   // (a Career receiver: only the arrows / the phone's stick steer him with the ball in the air; W A S D pick its catch)
  const pf = r.face; let holdFace = false;   // (settled under the ball: tiny creeping steps must not flip which way he faces)
  const picker = back7.find(d => d.hasBall);
  if (r === tgt && state === 'flight' && steerDir) {
    r.x += steerDir.x * step; r.y += steerDir.y * step;
  } else if (r === tgt && state === 'flight' && ball.bob && ball.bob.p === r) {
    // bobbling it: he keeps running the way he was going, easing down as he fights it, and works his hands under the pop
    const hs = Math.hypot(r.vx || 0, r.vy || 0), R = BOBBLE.run, B = ball.bob;
    r.speed = Math.max(R.keep * B.v0, Math.min(r.speed, Math.max(hs, B.v0)) - R.dec * YD * dt);
    const H = bobHand(B, 0), ux = hs > 0.2 * YD ? r.vx / hs : r.face, uy = hs > 0.2 * YD ? r.vy / hs : 0;
    r.x += (ux * r.speed + (ball.x - H.x) * R.steer) * dt; r.y += (uy * r.speed + (ball.y - H.y) * R.steer) * dt;
    holdFace = true;
  } else if (r === tgt && state === 'loose') {
    // a bobble: he can't stop and turn on a dime, so he often has to lay out for it
    const l = looseLanding();
    steer(r, l.x, l.y, WR_TOP, TRACK.looseAccel, dt);
    const d = Math.hypot(l.x - r.x, l.y - r.y);
    // lays out only when running won't get him there in time
    if (l.t < 0.3 && d - Math.hypot(r.vx, r.vy) * l.t > LOOSE_REACH * DIVE_NEED && d <= DIVE_ATTEMPT) startDive(r, l.x, l.y, Math.max(0.15, l.t), DIVE_LUNGE);
  } else if (r === tgt && state === 'flight' && ball.age > WR_READ * TRACK.read * (1 + ROUTE_MATCH.read * routeMiss(r)) * btReadK(r) + btRead(r).late) {
    // (where he's going for it: his read of the landing spot, or back up the ball's path when he'd only be waiting on it)
    const topNow = effTop(r, r.topBase || WR_TOP) * runFade(r);
    const mp = btMeet(r, topNow, r.toe ? TOE_REACH[r.toe] : r.catchMode === 'jump' || r.catchMode === 'jumpOne' ? JUMP_REACH : STAND_CATCH, catchRadius(r), !r.runCatch, dt);
    const edge = r.toe ? 0.3 * YD : 4, bx = r.toe ? Math.min(mp.x, FIELD + ENDZONE - edge) : mp.x, by = Math.max(Y_MIN + edge, Math.min(Y_MAX - edge, mp.y));   // (a sideline attempt works right up to the line for it)
    const miss = routeMiss(r);   // (off his route: he gets to it a little slower)
    r.speed = Math.min(r.speed, topNow * (1 - ROUTE_MATCH.slow * miss));   // (slow x slower at most: a cap, never a decay that compounds every step)
    if (r.route.stop && r.leg >= r.path.length && !r.runCatch) { const t = ballOrSpot(r, bx, by); moveToward(r, t.x, t.y, step); }   // hitch/comeback: settle under it
    else {
      // keep running through the catch: ease off to arrive with the ball, but never pull up and wait
      const dx = bx - r.x, dy = by - r.y, d = Math.hypot(dx, dy), hs = Math.hypot(r.vx, r.vy);
      const remaining = Math.max(0.05, mp.t);
      // right under it (even catching on the run): ease in and go at the ball itself, never farther from the spot than the catch radius
      // (running through it and turning back, over and over, looks like a jitter and takes him out of the radius)
      // (once he's in, he stays in: no flipping between running at it and settling under it on the edge of the zone, which was the back-and-forth jitter)
      const settling = !r.runCatch && !r.toe && (r.settling || d <= TRACK.settle * YD);   // (the catch-and-run key: he never settles under it, he runs through the catch into the run; a ball too far out still gets the dive)
      if (settling) {
        r.settling = true;
        const gap = d;   // (the landing spot itself, not the ball's moving spot in the air)
        // on the spot: he waits for it; anywhere farther he keeps stepping to it, slower as he gets close (never stands short of a catchable ball)
        if (gap > TRACK.stand * YD) moveToward(r, bx, by, Math.min(step, step * Math.max(0.35, gap / (0.8 * YD))));
        holdFace = true;
      }
      const behind = hs > YD && (dx * r.vx + dy * r.vy) < 0 && d < TRACK.overrun * YD;
      let ux = d > 0.4 * YD && !behind ? dx / d : hs > YD ? r.vx / hs : r.cont.x;
      let uy = d > 0.4 * YD && !behind ? dy / d : hs > YD ? r.vy / hs : r.cont.y;
      // momentum: he can't turn on a dime. His heading swings onto the ball as fast as his speed and agility allow; a ball behind
      // him makes him plant (shed speed) before he can come back for it
      if (!settling && hs > BT.mom.min * YD && d > TRACK.settle * YD) {
        const cur = Math.atan2(r.vy, r.vx), da = wrapAngle(Math.atan2(uy, ux) - cur);
        const lim = BT.mom.rate * Math.max(0.75, Math.min(1.3, rm(r, 'agi', 0.3))) / Math.max(0.35, hs / Math.max(YD, topNow)) * dt;
        if (Math.abs(da) > lim) {
          r.speed = Math.max(BT.mom.min * YD, r.speed - BT.mom.brake * topNow * Math.abs(da) / Math.PI * dt - WR_ACCEL * accelK(r) * dt);
          ux = Math.cos(cur + Math.sign(da) * lim); uy = Math.sin(cur + Math.sign(da) * lim);
        }
      }
      // (catching on the run eases off too when he'd get there early: at full speed he ran past the spot, turned, ran back... the
      //  back-and-forth. On time, d / remaining is already full speed, so he still catches it in stride)
      // (early: he gathers into it, slowing smoothly over the last BT.gather yd instead of running up and stopping dead)
      const gk = smooth01((d - TRACK.settle * YD) / ((BT.gather - TRACK.settle) * YD));
      const spd = Math.min(r.speed, Math.max(d / remaining, (BALL_MEET.ease + (0.6 - BALL_MEET.ease) * gk) * r.speed));
      if (!settling) { r.x += ux * spd * dt; r.y += uy * spd * dt; }
    }
  } else if (picker && r === tgt) {
    moveToward(r, picker.x, picker.y, step);
  } else if (state === 'flight' && r !== tgt && ball.age > WR_READ * TRACK.read * btReadK(r) + btRead(r).late && canPlayBall(r) && nearestToBall() === r) {
    // the receiver closest to where it's coming down goes for it too, targeted or not (to where he reads it landing)
    const o = btOff(r), t = ballOrSpot(r, ball.tx + o.x, Math.max(Y_MIN + 4, Math.min(Y_MAX - 4, ball.ty + o.y)));
    moveToward(r, t.x, t.y, step);
  } else {   // (everyone else keeps running his route: receivers only block once it's caught, on a run, or when the QB scrambles)
    runRoute(r, dt);
  }
  clampField(r);
  setVelocity(r, px, py, dt);
  // (also holds while he's anywhere near the landing spot with the ball in the air: small corrections as he tracks it mustn't flip his chest back and forth)
  const nearSpot = r === tgt && state === 'flight' && Math.hypot(ball.tx - r.x, ball.ty - r.y) < 2.5 * YD;
  if (holdFace && Math.hypot(r.vx, r.vy) < 2.5 * YD || nearSpot && Math.hypot(r.vx, r.vy) < 5 * YD) r.face = pf;
  if (jammed && r.jammer && !r.action) jamFace(r, r.jammer);
  if (jammed || fighting) tire(r, WR_TOP, dt);   // an untouched route runner keeps his legs
  else r.slow = Math.max(0, (r.slow || 0) - WR_RECOVER * (pcrMineP(r) ? PCR.wr.jamRec : 1) * dt);   // ...and shakes off a jam's slowdown, back up to full speed
  r.engaged = jammed || fighting;
  const near = dist(r, ball);
  const inReachZ = ball.z <= (r.reachZ || 44 * S) * 1.5 + (r.z || 0);   // (a ball sailing over his head, out of reach: hands come down, not frozen up)
  r.reach = r === tgt && inReachZ && clock >= (r.noReachUntil || 0) && ((state === 'flight' && ball.age > WR_READ && near < 4 * YD) || (state === 'loose' && near < 3 * YD));
  catchLookTick(r, dt);
}

// the keys that steer a carrier: a computer-run back on the human's side (a Career teammate) reads only the computer's own presses (HELD.ai, aiRun), never the
// human's. A key held as he takes the ball (a pitch caught in stride) steers him from that step: the play art is his only while nothing is held. The computer's offense (SIDE.ctl.off 'cpu') reads keys as they are
const carKeys = c => SIDE.ctl.off === 'cpu' || !cpuRun(c) ? keys : HELD.ai;
function carKey(c, k) { return !!carKeys(c)[k]; }
// a computer-run carrier by a sideline (within near yd) with no free defender ahead of him in his lane (look yd on, wide yd to a side) runs straight upfield
const SIDE_LANE = { near: 4, look: 6, wide: 3 };
const sideLaneOpen = c => Math.min(c.y - Y_MIN, Y_MAX - c.y) < SIDE_LANE.near * YD &&
  ![...dl, ...back7].some(d => !d.action && !d.engaged && d.x > c.x && d.x - c.x < SIDE_LANE.look * YD && Math.abs(d.y - c.y) < SIDE_LANE.wide * YD);
function updateCarrier(c, top, dt) {
  if (!(ANN_S.pl.race && ANN_S.pl.last)) annRunTick(c);   // (the announcers' live calls: reads only)
  // run play: the back hasn't got it yet; he takes the handoff at the mesh or catches the pitch
  if (c.awaiting) return updateMesh(c, dt, top);
  // held keys: stiff arm (Q), truck (C), sprint (A), protect the ball (G: no stiff arm / truck)
  // (a screen catcher set up to throw has the QB's pocket controls: no truck, no sprint)
  const setUp = passerMode && c === passer, K = carKeys(c), cpuB = rbCpu(c);
  c.guard = !setUp && !!K.KeyG && (!c.action || c.action === 'dive' || c.action === 'slide');
  c.stiff = (K.KeyQ || (c.stiffLock && clock - (c.stiffLock.t0 ?? 0) < STIFF.minHold)) && !c.action && !c.guard ? (c.stiff || { t: 0, t0: clock }) : null;   // (a hold-off that has started lasts at least STIFF.minHold, even on a tap)
  if (!c.stiff) c.stiffSide = 0;   // (a new hold picks the arm again)
  if (c.stiff || c.stiffLock) moveDid('stiff');
  ballArm(c);   // the ball rides in his outside arm (nearest the sideline), so the free arm is on the field side
  c.truck = !setUp && K.KeyC && !c.action && !c.guard;
  if (c.truck) moveDid('truck');
  c.sprint = false;   // (no sprint any more, on any device: a held key / the phone's automatic one made runners and returners drift. The carrier's speed has BURST built in instead: see below)
  if (c.stiffLock && updateStiffLock(c)) return;   // the stiff arm ended in a tackle
  if (state === 'run' && stumbleCheck(c)) return;   // a stumble can take him down (balance)
  if (c.falterUntil && clock >= c.falterUntil) {   // the stumble is over: gather (STUMBLE.recover, a low driving lean) and accelerate back up
    c.falterUntil = 0; c.slow = 0; c.stumbleRec = clock; c.speed = (c.speed || 0) * STUMBLE.keep;
  }
  if (c.action) {
    updateAction(c, dt);
    if (c.diveCatch && c.action === 'dive' && c.act.t >= c.act.dur) {   // lying on the turf after a diving catch
      if (c.diveCatch.land == null) c.diveCatch.land = clock;
      if ([...back7, ...dl].some(d => d.action !== 'down' && !d.hasBall && dist(d, c) <= DIVE_CATCH.touch * YD)) {   // touched while down: that's the play
        const t = c.diveCatch.text; c.diveCatch = null;
        return endPlay(`${t} ${yardsFrom(markX(c))} yds`, markX(c));
      }
      if (clock - c.diveCatch.land >= DIVE_CATCH.lie) { c.diveCatch = null; getUp(c); c.speed = WR_TOP * DIVE_CATCH.speed; c.slow = 0; }
    }
    const pylonDive = c.action === 'dive' && c.act && c.act.pylon;
    if (pylonDive) {   // flying for the pylon: up off the turf, ball stretched out for the corner
      // (his height: the dive's own arc under AIR.g, peak PYLON.dive.h, set in updateAction above)
      if (!c.act.called && ballX(c) >= FIELD) { c.act.called = true; popup(c, 'PYLON DIVE', '#ffd94a'); }
      if (crossedGoal(c)) { c.z = 0; return touchdown(); }   // (a pylon dive that breaks the plane or touches the pylon always scores)
    }
    const ended = (c.action === 'dive' && c.runDive) || c.action === 'slide';
    if (ended && c.act.t >= c.act.dur) {
      if (pylonDive) c.z = 0;
      if (crossedGoal(c)) return touchdown();
      if (c.action === 'slide' && c === qb && SIDE.ctl.off !== 'cpu' && !tut) popup(c, 'SMART SLIDE', '#7dff8a');   // (giving himself up: no hit on your QB)
      endPlay(`${c.action === 'slide' ? 'QB slide' : c === qb ? 'QB dives forward' : 'Dives forward'}, ${yardsFrom(markX(c))} yds`, markX(c));
    }
    return;
  }
  const px = c.x, py = c.y;
  let cap = effTop(c, top) * CARRY_BASE * runFade(c);
  cap *= BURST;   // (the old sprint speed, now everyone's)
  if (tut && c.sprint && Math.hypot(c.vx, c.vy) > 3 * YD && (tut.sprintT = (tut.sprintT || 0) + dt) > 1.2) tutEvent('sprint');   // (tutorial: sprint for a second)
  if (c.truck) cap *= TRUCK_SLOW;
  if (c.stiff) cap *= 0.92;
  if (c.stiffLock) cap *= c.stiffLock.slow ?? STIFF.slow;   // fighting a man off with the arm (stronger / heavier than him: barely slowed; weaker: nearly stopped)
  if (c.guard) cap *= PROTECT.slow;
  if (clock < (c.boostUntil ?? -9)) cap *= POWER_BOOST.speed;   // fresh off a won stiff arm / truck
  cap *= pcrRbTopK(c);   // (a Career back: the burst at the line, HOME RUN)
  // on a run, hitting the hole too early means the blocks haven't had time to set up
  const pinWait = rbpLive() && rbp.play === 'pinPull' && c === rb && !!rbp.pp && !rbp.pp.read;   // pin & pull, before the read: the pullers need the time
  cap *= rbpPinK(c, dt) * rbReadK(c, dt);   // (on his play art before the read: the scheme's tempo / pin & pull's patience behind puller 1's outside hip; eased, never a snap)
  if (isRunPlay && c === rb && c.sprint && clock - runStart < (pinWait ? RBP.pin.patience : 0.7) && !impatient) {
    impatient = true;
    for (const r of dl) r.shedAt -= 0.6;
  }
  // ...and waiting on it (not sprinting, still behind the line) lets the blocks hold and the hole develop
  if (isRunPlay && c === rb && !c.sprint && c.x < los + YD && runPatience < 1.5) {
    runPatience += dt;
    for (const r of dl) if (!r.shed && r.runWin !== 'fast' && r.runWin !== 'whiff' && r.runWin !== 'free') r.shedAt += RUN_PATIENCE.hold * dt * (abilOn(c, 'patientEyes') ? ABIL_FX.patientEyes : 1);   // (Patient Eyes: his holes hold longer)
  }
  if (c.catchTurn) {   // caught turned back to the QB: planted while he pulls it in, then a slow turn to face downfield, and only then the burst
    if (c.ctPid !== runPid) c.catchTurn = 0;
    else if (catchTuckK(c) < CATCH_TURN.tuck) cap = Math.min(cap, CATCH_TURN.plant * YD);
    else { if (c.catchTurn < 0) { c.catchTurn = clock + CATCH_TURN.turn; c.catchAt = c.catchTurn; } if (clock < c.catchTurn) cap = Math.min(cap, CATCH_TURN.v * YD); else c.catchTurn = 0; }
    if (c.catchTurn) c.speed = Math.min(c.speed, cap);
  }
  c.speed = Math.min(cap, c.speed + RUN_ACCEL * accelK(c) * (abilOn(c, 'burst') ? ABIL_FX.burst : 1) * rbSlowAccel(c) * (clock - (c.catchAt ?? -9) < CATCH_REACCEL.time ? CATCH_REACCEL.accel : 1) * dt);
  if (c.speed > cap) c.speed = Math.max(cap, c.speed - RUN_ACCEL * 2 * dt);
  // carrying the ball: he runs downfield by default (left arrow / J too); D backs up; A is sprint, not a direction
  const kD = K.KeyD && !ignoreD;   // (a D pressed for a one-hander in the air isn't "back up" once he has the ball)
  let d = dirFrom(carKey(c, 'KeyW') || carKey(c, 'ArrowUp'), carKey(c, 'KeyS') || carKey(c, 'ArrowDown'), carKey(c, 'ArrowLeft'), (kD && carKey(c, 'KeyD')) || carKey(c, 'ArrowRight'));
  // on a designed run he follows his lane until you take over the steering; with nobody on the field to block for him (a drill's benched line) the lane is
  // the blocking's design with no blocking: dropped, he goes straight downfield
  if (c.lane && !runBlockersOn(c)) c.lane = null;
  if (d || (c.sprint && SIDE.ctl.off !== 'cpu' && !cpuRun(c) && clock - runStart > 0)) c.lane = null;   // (sprinting takes the lane off too: he heads straight upfield instead of finishing the sideways art)
  else if (c.lane && c.lane[c.laneLeg]) {
    if (cpuB) rbLaneRead(c);   // (a computer back: art legs behind him are skipped; a lane a free man has closed is dropped for the hole read)
    if (c.lane && c.lane[c.laneLeg]) {
      const [wx, wy] = c.lane[c.laneLeg], dx = wx - c.x, dy = wy - c.y, dd = Math.hypot(dx, dy) || 1;
      if (dd < 0.7 * YD) c.laneLeg++;
      d = { x: dx / dd, y: dy / dd };
    }
  }
  // hands off the controls: drift toward the nearest hole the blocking is opening up
  // (only until he's through the line; he keeps the hole he picked unless it closes)
  if (!K.KeyW && !K.KeyS && !kD && !K.ArrowUp && !K.ArrowDown && !K.ArrowLeft && !K.ArrowRight &&
      c.x < los + 2 * YD && !(c.lane && c.lane[c.laneLeg])) {   // (a back on his lane just follows the play art)
    const base = d || { x: 1, y: 0 };
    if (!c.hole || c.x > c.hole.x - 0.3 * YD || holePlugged(c.hole) || (cpuB && rbDance(c) && Math.abs(c.hole.y - c.y) > Math.abs(c.hole.x - c.x))) c.hole = findHole(c, base);   // (a computer back dancing sideways too long: a hole more ahead of him, downhill)
    const h = c.hole;
    if (h) {
      const hx = h.x - c.x, hy = h.y - c.y, hd = Math.hypot(hx, hy) || 1;
      const mx = base.x * 0.6 + hx / hd * 0.5, my = base.y * 0.6 + hy / hd * 0.5, ml = Math.hypot(mx, my) || 1;
      d = { x: mx / ml, y: my / ml };
    }
  } else c.hole = null;
  d = d || { x: 1, y: 0 };
  // steering like a joystick: W/S alone runs a shallow diagonal (mostly sideways, still gaining ground);
  // W/S with left / J (or sprinting with A) runs the steeper upfield diagonal; W/S with D angles back.
  // The heading swings around to the new direction rather than snapping.
  const lat = (K.KeyW || K.ArrowUp) !== (K.KeyS || K.ArrowDown);
  const lng = !!K.ArrowLeft !== !!(kD || K.ArrowRight);
  if (lat) {
    const a = (lng || c.sprint ? JOYSTICK.angle : JOYSTICK.lateral) * Math.PI / 180;
    d = { x: (lng ? Math.sign(d.x) : 1) * Math.cos(a), y: Math.sign(d.y) * Math.sin(a) };
  }
  if (cpuRun(c) && sideLaneOpen(c)) d = { x: 1, y: 0 };
  if (cpuB) d = rbFwd(c, d, dt);   // (a computer back: forward or sideways, backward only to slip a free man, never past backMax)
  const want = Math.atan2(d.y, d.x);
  if (c.joyA === undefined) c.joyA = want;
  else {
    // the heading always swings round (keys or not); a hard cut bleeds speed and plants a foot
    let diff = want - c.joyA;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const turn = JOYSTICK.turn * dt * (1 + CUT_ANIM.slowTurn * (1 - Math.min(1, c.speed / (top || 1)))) * wxGrip();
    c.joyA += Math.max(-turn, Math.min(turn, diff));
    retReverse(c, Math.cos(c.joyA), dt);   // (a returner running back and then upfield again: big loss of speed and legs)
    if (Math.abs(diff) > CUT_ANIM.carrierCut && clock >= (c.noCutUntil || 0)) {
      c.speed = Math.max(0.3 * top, c.speed - CUT_ANIM.carrierBleed * top * dt);
      noteBreak(c, Math.abs(diff) > CUT_ANIM.chopAngle ? 'chop' : 'plant');
      if (c.speed > 0.55 * top) wxSlip(c, 1, dt);   // (a hard cut on a slick field can trip him up)
    }
  }
  d = { x: Math.cos(c.joyA), y: Math.sin(c.joyA) };
  d = blockerAvoid(c, d);   // (his own blockers: he slides round them instead of running into their backs)
  if (cpuB) d = rbFwd(c, d, 0);   // (the step itself keeps the same rule: sliding round a blocker never turns into a retreat)
  const wk = wxRunK(d.x, d.y);   // (wind at his back / in his face)
  c.x += d.x * c.speed * wk * dt; c.y += d.y * c.speed * wk * dt;
  clampField(c);
  setVelocity(c, px, py, dt);
  tire(c, top, dt);
}

// a ball carrier's own teammates in his path: look = yd ahead he reads, r = yd of body to clear, k = how hard he bends round (the heading he wants is kept)
const OWN_AVOID = { look: 2.6, r: 1.15, k: 1.6, lock: 0.25, slipMin: 0.3 };   // lock = yd off dead ahead inside which he keeps the side he picked (c.slipS: no flip every frame)
function blockerAvoid(c, d) {
  let nx = 0, ny = 0;
  const L = OWN_AVOID.look * YD, R = OWN_AVOID.r * YD;
  for (const b of allPlayers()) {
    if (b === c || b.team !== c.team || b.action === 'down' || (b.z || 0) > 20 * S) continue;
    const rx = b.x - c.x, ry = b.y - c.y, along = rx * d.x + ry * d.y;
    if (along <= 0 || along > L) continue;
    const lat = -rx * d.y + ry * d.x;   // (+ = he's on my left of the heading)
    if (Math.abs(lat) >= R) continue;
    const w = (1 - along / L) * (1 - Math.abs(lat) / R), side = Math.abs(lat) > OWN_AVOID.lock * YD ? (lat > 0 ? -1 : 1) : (c.slipS ? c.slipS : (b.y > MID ? -1 : 1));   // (dead ahead: the side he already picked (c.slipS = his side of the man), else toward the middle of the field)
    nx += -d.y * side * w; ny += d.x * side * w;
  }
  if (!nx && !ny) return d;
  const ox = d.x + nx * OWN_AVOID.k, oy = d.y + ny * OWN_AVOID.k, ol = Math.hypot(ox, oy) || 1;
  return { x: ox / ol, y: oy / ol };
}
// a computer-run carrier on a run play (a CPU back, a Career teammate): the RB_LOGIC rules. Yours never
const rbCpu = c => isRunPlay && !kickoffPlay && c !== qb && !c.awaiting && cpuRun(c);
const rbDance = c => c.latPid === runPid && c.latT > RB_LOGIC.latMax;   // (rbFwd's clock: sideways too long behind the line this play)
// yd from a spot to the nearest free defender (cap 6): the room a hole has
function holeRoom(h) {
  let r = 6 * YD;
  for (let i = 0, n = dl.length + back7.length; i < n; i++) {
    const d = i < dl.length ? dl[i] : back7[i - dl.length];
    if (!rbFree(d)) continue;
    const q = Math.hypot(d.x - h.x, d.y - h.y); if (q < r) r = q;
  }
  return r;
}
// a computer back on his play art: legs already behind him are skipped (the counter step, the toss spot he is past); once his read is made, a lane a free man
// stands in (within plug yd of it, look yd ahead) is dropped and the hole read takes over: bounce to the next gap, the edge, or the cutback
function rbLaneRead(c) {
  const L = c.lane, G = RB_LOGIC;
  while (L[c.laneLeg + 1] && L[c.laneLeg][0] < c.x - 0.5 * YD) c.laneLeg++;
  if (L[c.laneLeg][0] < c.x - 0.5 * YD) { c.lane = null; return; }
  if (c.x >= los + 2 * YD || (rbpLive() && c === rb && !(rbp.play === 'pinPull' ? rbp.pp && rbp.pp.read : rbp.rd))) return;   // (pressing the called gap: the read comes first)
  const dx = L[c.laneLeg][0] - c.x, dy = L[c.laneLeg][1] - c.y, dd = Math.hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd;
  for (let i = 0, n = dl.length + back7.length; i < n; i++) {
    const d = i < dl.length ? dl[i] : back7[i - dl.length];
    if (!rbFree(d)) continue;
    const rx = d.x - c.x, ry = d.y - c.y, along = rx * ux + ry * uy;
    if (along > 0 && along < G.look * YD && Math.abs(ry * ux - rx * uy) < G.plug * YD) { c.lane = null; c.hole = null; return; }
  }
}
// a computer back's heading: at least CARRY_FWD upfield, the same as yours. Backward only behind the line and only for a real reason: a free tackler right in front
// of him with no lane sideways, or bouncing an outside run whose edge is sealed; never past backMax yd behind where he took it. Sideways too long behind the line
// (latMax s) = downhill. dt 0 = the step after blockerAvoid (no clock)
function rbFwd(c, d, dt) {
  const G = RB_LOGIC, behind = c.x < los + 2 * YD, sy = Math.sign(d.y) || (c.y < MID ? 1 : -1);
  if (c.latPid !== runPid) { c.latPid = runPid; c.latT = 0; }
  if (dt) c.latT = behind && Math.abs(d.x) < 0.5 ? c.latT + dt : Math.max(0, c.latT - 2 * dt);
  let fwd = behind && c.latT > G.latMax ? Math.max(G.downhill, CARRY_FWD) : CARRY_FWD;
  if (behind && c.x < los) {
    let front = false, side = false, edge = false;
    const ex = c.x, ey = c.y + sy * G.escape * YD;
    for (let i = 0, n = dl.length + back7.length; i < n; i++) {
      const t = i < dl.length ? dl[i] : back7[i - dl.length];
      if (!rbFree(t)) continue;
      if (t.x > c.x - 0.5 * YD && Math.hypot(t.x - c.x, t.y - c.y) < G.escape * YD) front = true;
      if (Math.hypot(t.x - ex, t.y - ey) < G.escape * YD) side = true;
      if ((t.y - c.y) * (c.y < MID ? -1 : 1) > 0 && Math.hypot(t.x - c.x, t.y - c.y) < G.edge * YD) edge = true;   // (a free man between him and the near sideline)
    }
    if (front && side) fwd = -1;   // (boxed in: he gives ground to slip him)
    else if (edge && c.runType === 'outside') fwd = Math.min(fwd, G.bounce);   // (the edge is sealed: he bounces it back inside)
  }
  if (c.takePid === runPid && c.x <= c.takeX - G.backMax * YD) fwd = Math.max(fwd, 0);
  if (d.x >= fwd) return d;
  return { x: fwd, y: sy * Math.sqrt(1 - fwd * fwd) };
}
// A hole: the gap between two blockers who are both locked on defenders, a little in front of
// the runner and with no free defender sitting in it. Returns the best one (close to where he's
// already headed), or null.
const holePlugged = h => [...dl, ...back7].some(d => !d.engaged && !d.action && dist(d, h) < 1.4 * YD);
function runBlockersOn(c) {   // (updateCarrier) anyone of his on the field who can block for him: a lineman or another receiver
  if (ols.length) return true;
  for (let i = 0; i < recs.length; i++) if (recs[i] !== c) return true;
  return false;
}
function findHole(c, dir) {
  const bs = [...ols, ...recs, ...rbL()].filter(b => b !== c && b.engaged && b.x > c.x + 0.5 * YD && b.x < c.x + 7 * YD * (c === rb ? rbVis(RB_VISION.gap) : 1) * (abilOn(c, 'vision') ? ABIL_FX.vision : 1))
                                  .sort((a, b) => a.y - b.y);
  let best = null;
  const vis = c === rb ? rbVis(RB_VISION.gap) : 1;   // sharp vision: squeezes through tighter gaps, reads wider ones
  // the edge outside the last block is a gap too. A computer back reads the front: each gap's room to the nearest free man counts (an open lane beats a nearer
  // tight one), and the cutback is wider. Dancing sideways too long (RB_LOGIC.latMax) narrows it to what is ahead of him
  const cpu = rbCpu(c), G = RB_LOGIC, cone = !cpu ? 0.5 : rbDance(c) ? G.downhill : G.cone;
  // already outside the last block on his side with open grass ahead: straight up his line, never a cut back across the formation
  if (bs.length && (c.y < bs[0].y - 0.5 * YD || c.y > bs[bs.length - 1].y + 0.5 * YD)) { const ahead = { x: c.x + G.edgeKeep * YD, y: c.y }; if (!holePlugged(ahead)) return ahead; }
  for (let i = 0; i + 1 < bs.length; i++) {
    const a = bs[i], b = bs[i + 1], gap = b.y - a.y;
    if (gap < 1.2 * YD / vis || gap > 7 * YD * vis || Math.abs(a.x - b.x) > 2.5 * YD * vis) continue;
    const hole = { x: Math.max(a.x, b.x) + 0.8 * YD, y: (a.y + b.y) / 2 };
    if (holePlugged(hole)) continue;
    // don't cut back across the formation for it: stay near the line he's already running
    const hx = hole.x - c.x, hy = hole.y - c.y, hd = Math.hypot(hx, hy) || 1;
    if ((hx * dir.x + hy * dir.y) / hd < cone) continue;
    const score = hd + Math.abs(hx * dir.y - hy * dir.x) * 1.5 - (cpu ? G.roomK * holeRoom(hole) : 0);
    if (!best || score < best.score) best = { ...hole, score };
  }
  if (bs.length) for (let e = 0; e < 2; e++) {   // the edges: outside the last block on each side, when nobody free is out there
    const b = e ? bs[bs.length - 1] : bs[0], hole = { x: b.x + 0.8 * YD, y: Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, b.y + (e ? 1 : -1) * G.edge * YD)) };
    const hx = hole.x - c.x, hy = hole.y - c.y, hd = Math.hypot(hx, hy) || 1, room = holeRoom(hole);
    if (room < G.plug * YD || (hx * dir.x + hy * dir.y) / hd < cone) continue;
    const score = hd + Math.abs(hx * dir.y - hy * dir.x) * 1.5 - (cpu ? G.roomK * room : 0);
    if (!best || score < best.score) best = { ...hole, score };
  }
  return best;
}

// The handoff or pitch on a run play: in stride. The QB and the ball go to the back; the back never slows, stops, waits or turns back for it.
// Handoff: at the snap the mesh is worked out from the back's path and build-up (meshPlan): the first spot on his path the QB's footwork (EXCH_QB) can have the
// ball at as he goes by. If there is none (the shotgun: the snap is still in the air when he passes) the mesh is where his path passes the QB and his FIRST STEPS
// are shorter: one smooth build-up from the snap, set once and never touched again, so he is still accelerating through it. If even that can't work (he runs
// away from the QB) it is pitched. Pitch: thrown to where he will be (his velocity x the flight time), chest high, out in front of him.
// Only a QB who can't move (hit, the tutorial's still steps) or a missing play art falls back to the old "come to his hip"; a draw's pass set is the play itself.
const RUN_MESH = { after: 0.04, behindLos: 1.0, aheadQB: 2, offset: 0.5,   // offset = yd beside the QB that makes the back offset: his inside run goes to the other side (assignRoutes)  // s after the snap lands before it can change hands; least yd behind the line it does; a pitch is out before he is this far ahead of the QB
  side: 0.6, reach: 1.15, far: 3,        // handoff: the QB's spot is side yd beside the back's path; it changes hands within reach yd; the ball starts going out to him far yd away
  start: 4.5, accel: 12, speed: 7.5,     // the back's build-up down his path before he has it: first-step yd/s, yd/s^2, top yd/s
  slow: 0.5, lead: 0.03, minD: 0.8,      // a mesh that comes too soon for the ball: his first step is no faster than slow x the even speed to it; the ball is there lead s early; a mesh under minD yd down his path = a pitch instead
  snapWin: 0.12,                         // a handoff called within this many s of the snap is timed from the snap; later = out of a pass set (the draw: he waits in his set)
  wrap: 0.1, low: 0.12,                  // s both arms stay over the ball after the take (low = the goal-line take), then straight to the outside arm (ballArm)
  toss: [3.5, 8], gun: [1.5, 6] };       // a pitch: the back's first-step yd/s and yd/s^2 under center / in the shotgun or pistol (an open step and a crossover: the pitch meets him a few yards from the QB, not across the field)
// pitches: speed = the ball's yd/s (soft, catchable), tMin / tMax = flight s, arc = sprite units of loft, wind = s of wind-up before it leaves, thru = s the hands follow through,
// late = a pitch called after the snap window leaves this many s later; chest / front = where it meets him (sprite units up from the belt / ahead of him); swing = sprite units the wind-up draws the ball back
const PITCH = { speed: 12, tMin: 0.2, tMax: 0.42, arc: 5, wind: 0.16, thru: 0.32, late: 0.15, chest: 6, front: 5, swing: 3.5, hold: 0.1 };   // hold = s both hands stay on it after the catch, then the tuck
// one row per run: [QB under center, QB in the shotgun, QB in the pistol, the back's take]. The GOAL LINE formation's handoffs are all 'low' / 'lowTake'.
// (closest matches: duo = the inside-run exchange (iso); trap = the reverse pivot with power / counter; shotgun inside zone = the ride; a pitch from the gun or
//  pistol - pin & pull, a toss called there, an old-style outside run, a swing - = the flip; under center = the toss)
const EXCH = {
  insideZone: ['open', 'gun', 'pistol', 'pocket'], zoneRead: ['open', 'ride', 'ride', 'pocket'], duo: ['open', 'gun', 'pistol', 'pocket'], goalLine: ['low', 'low', 'low', 'lowTake'],
  power: ['reverse', 'gun', 'pistol', 'jab'], counter: ['reverse', 'gun', 'pistol', 'jab'], trap: ['reverse', 'gun', 'pistol', 'jab'],
  outsideZone: ['stretch', 'stretch', 'stretch', 'open'], sweep: ['toss', 'flip', 'flip', 'pitch'], pinPull: ['toss', 'flip', 'flip', 'pitch'], draw: ['draw', 'draw', 'draw', 'set'] };
// the QB's moves. v = footwork yd/s to the mesh, range = most yd he goes to meet the back, deep = yd behind his usual hand-off depth (reverse pivot: a deep handoff),
// turn = s with his back to the line (a reverse pivot: exBack), ext = how far the ball is held out (sprite units), y = sprite units lower than the chest-to-pocket line
// (slipped low), ride = s his hands stay on it in the back's belly
const EXCH_QB = {
  open:    { v: 4.5, range: 2,   deep: 0,    turn: 0,    ext: 8, y: 0 },     // inside run under center: opens to the play side, steps back at an angle, ball out belt-high in both hands
  reverse: { v: 5,   range: 2.5, deep: 0.6,  turn: 0.32, ext: 8, y: 0 },     // power / counter / trap: back to the line, a deep handoff
  stretch: { v: 6.5, range: 4,   deep: 0.3,  turn: 0,    ext: 9, y: 0 },   // stretch: opens and runs flat to the mesh with the ball reached out
  gun:     { v: 4,   range: 1.5, deep: 0,    turn: 0,    ext: 8, y: 0 },     // shotgun: catch, one pivot step, held out as the back crosses his face
  ride:    { v: 4,   range: 1.5, deep: 0,    turn: 0,    ext: 8, y: 0, ride: 0.12 },   // zone read: rides it in the back's belly, eyes on the read key
  pistol:  { v: 4,   range: 1.5, deep: 0.3,  turn: 0,    ext: 7, y: 0 },     // pistol: catch, open to one side, hand back to the back coming downhill
  draw:    { v: 3.5, range: 3,   deep: 0,    turn: 0,    ext: 6, y: 1.5 },     // draw: slipped low to the back out of the pass set
  low:     { v: 5,   range: 1.5, deep: -0.3, turn: 0,    ext: 7, y: 1.5 },     // goal line: quick and low, off the snap
  toss:    { turn: 0.3 }, flip: { turn: 0 } };                                // pitches: the toss reverse-pivots first; the flip is one motion off the catch
// the defense keys an outside run late: until this many s after the snap the back seven stay in their reads (unless the back is within near yd of them), as they
// did while a pitch sat in the QB's hands for a second. The exchange is early and in stride now; this keeps what the defense is given the same (toss / stretch / pin & pull)
const RUN_READ = { toss: 1.35, stretch: 1.1, gun: 1.35, pin: 1.2, near: 3 };   // (gun = any other outside run from the shotgun / pistol: the back starts slower there, so the flip is short)
// a defender whose man is blocking a run (or who has a receiver or back on him) reads run at once: the block gives it away
function runBlocked(d) {
  const m = d.man;
  if (m && (m.rbp || m.teBlock)) return true;
  return !!(d.blockers && d.blockers.some(b => b && !ols.includes(b) && b !== qb));
}
// a defender whose man runs off on a run play (a route, not a block) holds his read shorter: x RUN_REACT.runOff, shorter again with his awareness
function runOffK(d) {
  const m = d.man;
  return m && recs.includes(m) ? RUN_REACT.runOff * (1 - RUN_REACT.runOffAwr * rtSkill(rz(d, 'awr'))) : 1;
}
function runReading(d, c) {
  if (!isRunPlay || c !== rb || kickoffPlay || dl.includes(d) || udCtl(d) || tut) return false;
  const k = (rb.scheme === 'pinPull' ? RUN_READ.pin : rb.runType !== 'outside' ? 0 : rb.scheme === 'sweep' && !shotgun ? RUN_READ.toss : shotgun ? RUN_READ.gun : RUN_READ.stretch)
    * (abilOn(d, 'greenDot') ? ABIL_FX.greenDot : 1) * (xfOn(d, 'heatSeeker') || xfOn(d, 'answerKey') ? 0 : 1) / cpuDK(d, 'runRead');   // (CPU RUN READS) (Answer Key: knows it at the snap)   // (Green Dot: reads it early; Heat Seeker: at once)
  return clock < k && dist(d, c) > RUN_READ.near * YD;
}
const EXCH_GIVE = 0.22;   // s the empty hands take to come away after a handoff
// the ball through a handoff: from the QB's chest into the back's pocket (sprite units over each man's feet); the QB faces the mesh (flips only past flip yd
// either side of the back), his eyes / shoulders turn to the back's pocket at rate 1/s (exAim), a reverse pivot eases his back round to the camera (exBack)
const EXCH_BALL = { chest: 10, pocket: 9, flip: 0.25, rate: 10 };
const PA_LOOK = { qb: 0.42, rb: 0.75 };   // play action (a sold fake): s the QB shows the ball to the back and pulls it to his hip; s the back keeps his arms folded over an empty belly
function exchOf() {
  const play = rbpLive() ? rbp.play : rb.scheme, row = EXCH[play] || EXCH.insideZone, col = shotgun ? (qbDepth < SHOTGUN.depth ? 2 : 1) : 0;
  let k = row[col], r = row[3];
  if (ball.pitch) { if (k !== 'toss' && k !== 'flip') k = shotgun ? 'flip' : 'toss'; r = 'pitch'; }
  else if (k === 'toss' || k === 'flip') { k = shotgun ? 'gun' : 'open'; r = 'pocket'; }   // (a pitch play that is being handed off after all)
  else if (liveForm === 'GOAL LINE') { k = 'low'; r = 'lowTake'; }
  return { k, rb: r, Q: EXCH_QB[k] };
}
const carryCap = (c, top) => effTop(c, top || RB_RUN) * CARRY_BASE * runFade(c) * BURST;   // (what updateCarrier lets him run: nothing before the take is faster, so the take never slows him)
let meshSt = null;   // this exchange's working state (per play, never on the players): plan = meshPlan's numbers, v = the back's speed, t / d = s and px down his path, sx / sy = the QB's hand-off spot
const meshState = () => meshSt && meshSt.pid === runPid ? meshSt : (meshSt = { pid: runPid, plan: null, v: 0, t: 0, d: 0, sx: null, sy: null });
const meshQBFree = () => !qb.action && !(tut && (tutStep() || {}).still);   // (the tutorial's still steps: the QB stands where he is)
const meshOn = () => !!meshSt && meshSt.pid === runPid && meshSt.sx != null;
// the plan for a handoff, made once (handoff calls it; none = it can't be handed off in stride: pitch it)
function meshPlan(c, st, top) {
  const M = RUN_MESH, X = exchOf(), Q = X.Q && X.Q.v ? X.Q : EXCH_QB.open, late = clock > M.snapWin;
  const legs = c.lane && c.lane[c.laneLeg || 0] ? c.lane.slice(c.laneLeg || 0, (c.laneLeg || 0) + 2) : null;
  const vmax = Math.max(M.start * YD, Math.min(M.speed * YD, carryCap(c, top)));
  const pl = st.plan = { tb: snapFly ? snapFly.dur + M.after : 0, hip: !legs, set: late && !!legs, none: false, v0: M.start * YD, a: M.accel * YD, vmax, D: 0, X, Q, t0: clock };
  st.v = 0; st.t = 0; st.d = 0; st.sx = st.sy = null;
  if (!legs || late) return pl;   // (the draw: the QB brings it to him in his set, updateMesh keeps the spot beside him)
  // where the QB hands it off from: his own depth in the gun, his old run-drop depth under center (deeper on a reverse pivot)
  const qx = shotgun ? qb.x - Q.deep * YD : los - Math.max(qbDepth, UC_OLD + RUN_DROP.depth + Q.deep * YD), qy = qb.y;
  const at = d => {   // the spot d px down his path
    let ax = c.x, ay = c.y;
    for (const [bx, by] of legs) { const L = Math.hypot(bx - ax, by - ay); if (d <= L || L < 1) { const k = L < 1 ? 0 : d / L; return [ax + (bx - ax) * k, ay + (by - ay) * k]; } d -= L; ax = bx; ay = by; }
    return [ax, ay];
  };
  const beside = (mx, my) => {   // the QB's spot beside that point of the path (right on it: he steps off it, away from the play)
    let nx = qx - mx, ny = qy - my; const nl = Math.hypot(nx, ny);
    if (nl > 0.05 * YD) { nx /= nl; ny /= nl; } else { nx = 0; ny = -(rb.runSide || Math.sign(c.y - qb.y) || 1); }
    return [Math.min(mx + nx * M.side * YD, los - M.behindLos * YD), my + ny * M.side * YD];
  };
  const tA = (vmax - pl.v0) / pl.a, run = t => t <= tA ? pl.v0 * t + pl.a * t * t / 2 : pl.v0 * tA + pl.a * tA * tA / 2 + vmax * (t - tA);
  const qb0 = (shotgun ? snapFly.dur : 0) - clock;   // (in the gun he can't leave before the snap is in)
  // 1) the back at his own build-up: the first spot the QB's footwork can have the ball at as he goes by
  for (let t = Math.max(0.02, pl.tb + M.lead - clock); t < 1.2; t += 0.02) {
    const d = run(t), [mx, my] = at(d);
    if (mx > los - (M.behindLos + 0.3) * YD) break;
    const [sx, sy] = beside(mx, my), dq = Math.hypot(qb.x - sx, qb.y - sy);
    if (dq <= Q.range * YD && Math.max(0, qb0) + dq / (Q.v * YD) <= t) { st.sx = sx; st.sy = sy; pl.mx = mx; pl.my = my; pl.D = d; return pl; }
  }
  // 2) no such spot: the mesh is where his path passes the QB, and his first steps are shortened so he gets there as the ball does
  let best = null, sofar = 0, ax = c.x, ay = c.y;
  for (const [bx, by] of legs) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    if (L > 1) { const k = Math.max(0, Math.min(1, ((qx - ax) * dx + (qy - ay) * dy) / (L * L))), mx = ax + dx * k, my = ay + dy * k, d = Math.hypot(qx - mx, qy - my); if (!best || d < best.d - 1) best = { d, mx, my, D: sofar + L * k }; }
    sofar += L; ax = bx; ay = by;
  }
  if (!best || best.D < M.minD * YD || best.d > Q.range * YD) { pl.none = true; return pl; }
  [st.sx, st.sy] = beside(best.mx, best.my); pl.mx = best.mx; pl.my = best.my; pl.D = best.D;
  const T = Math.max(pl.tb, Math.max(0, qb0) + Math.hypot(qb.x - st.sx, qb.y - st.sy) / (Q.v * YD)) + M.lead - clock;
  if (T > 0 && run(T) > pl.D) { pl.v0 = Math.min(pl.v0, M.slow * pl.D / T); pl.a = 2 * (pl.D - pl.v0 * T) / (T * T); }
  return pl;
}
// the QB's part of a handoff: his footwork to the spot beside the back's path (under center from the snap, in the gun once he has it). False = not a handoff / he can't move
function meshQB(dt) {
  const c = runner, st = meshSt;
  if (!c || !c.awaiting || ball.pitch || !isRunPlay || kickoffPlay || !meshQBFree() || !meshOn() || !st.plan) return false;
  const px = qb.x, py = qb.y, Q = st.plan.Q;
  if (!(shotgun && snapFly && clock < snapFly.dur) || st.plan.set) moveToward(qb, st.sx, st.sy, Q.v * YD * dt);
  clampField(qb); setVelocity(qb, px, py, dt); qb.pvx = qb.pvy = 0;
  const rev = !!Q.turn && clock - st.plan.t0 < Q.turn && clock - st.plan.t0 > 0.06;   // (reverse pivot: the beat after the snap)
  // he turns to where the mesh is, not after the running back: one turn, never a second one as the back crosses him
  const at = st.plan.mx != null ? { x: st.plan.mx, y: st.plan.my } : c, dx = st.plan.mx != null ? at.x - st.sx : at.x - qb.x;
  qb.face = Math.abs(dx) > EXCH_BALL.flip * YD ? Math.sign(dx) : qb.face;
  exchLook(at, dt, rev && revBack(at));
  return true;
}
// the QB's eyes and shoulders through an exchange (plain props the drawing reads): exAim = the world angle to the back's pocket, eased; exBack = 0..1 his back
// round to the camera on a reverse pivot (power / counter / trap, the toss; revBack), eased
const revBack = c => c.x < qb.x && c.y < qb.y;   // (his back shows only when the mesh is behind him and the back comes from up the screen: the short way round; else he turns by the front)
function exchLook(c, dt, back) {
  if (!c) return;
  const a = Math.atan2(c.y - qb.y, c.x - qb.x), k = Math.min(1, EXCH_BALL.rate * dt);
  qb.exAim = qb.exAim == null ? a : qb.exAim + wrapAngle(a - qb.exAim) * k;
  qb.exBack = (qb.exBack || 0) + ((back ? 1 : 0) - (qb.exBack || 0)) * k;
}
// the back has it: his arms close over it, the ball comes across from the QB's hands, the QB's empty hands come away
function meshTook(c) {
  const X = meshSt && meshSt.plan ? meshSt.plan.X : null;
  c.pk = 0; c.exSet = false; c.pitchK = 0;
  c.takeX = c.x; c.takePid = runPid;   // (where he took it: RB_LOGIC.backMax counts from here)
  c.wrapUntil = clock + (X && X.rb === 'lowTake' ? RUN_MESH.low : RUN_MESH.wrap);
  catchFromSet(c);
  if (!ball.pitch) { qb.exGive = clock; qb.exRide = X && X.Q && X.Q.ride ? clock + X.Q.ride : 0; }
  wxBobbleNote(c, false);   // (thunderstorm: a wet handoff now and then)
}
// where the ball is in the QB's hands before a pitch: at his belt, drawn back (away from the back) through the wind-up and swung through as it leaves
// he faces down the pitch line to the back, turning there once (a toss under center with the back behind him is the reverse pivot: his back to the line)
const pitchFace = () => { const c = runner; return c && c !== qb && Math.abs(c.x - qb.x) > EXCH_BALL.flip * YD ? Math.sign(c.x - qb.x) : qb.face || 1; };
function pitchHand(c, e) {
  const dx = c.x - qb.x, dy = c.y - qb.y, d = Math.hypot(dx, dy) || 1, w = -Math.sin(Math.PI * Math.max(0, Math.min(1, e))) * figX(qb, PITCH.swing * S);
  ball.x = qb.x + figX(qb, 4 * S) * qb.face + dx / d * w; ball.y = qb.y + dy / d * w * 0.7; ball.z = qb.z + figZ(qb, -S); ball.rot = 0;
}
function updateMesh(c, dt, top) {
  const px = c.x, py = c.y, M = RUN_MESH, st = meshState();
  let wp = c.lane && c.lane[c.laneLeg || 0];
  if (wp && Math.hypot(wp[0] - c.x, wp[1] - c.y) < 0.7 * YD && c.lane[(c.laneLeg || 0) + 1]) wp = c.lane[c.laneLeg = (c.laneLeg || 0) + 1];
  const xCap = los - M.behindLos * YD;
  if (ball.pitch) {
    const p = ball.pitch, cap = Math.min(carryCap(c, top) * rbpPinK(c, dt), RB_RUN * (p.out ? OUTSIDE_RUN.pitchStep : OUTSIDE_RUN.leadStep));   // (pin & pull: his patience speed is the same before and after the catch)
    // already running: one build-up from the snap along his path (an open step and a crossover in the gun, while the snap is in the air), never held for the ball
    const [v0, acc] = shotgun ? M.gun : M.toss;
    st.v = Math.min(cap, Math.max(st.v, v0 * YD) + acc * YD * dt);
    if (wp) moveToward(c, wp[0], wp[1], st.v * dt); else moveToward(c, c.x + 2 * YD, c.y + p.side * 2 * YD, st.v * dt);
    if (c.x > xCap && c.x > px) c.x = Math.max(px, xCap);   // (never across the line without it)
    clampField(c); setVelocity(c, px, py, dt);
    const landed = !snapFly || clock >= snapFly.dur;
    if (!p.out) {
      // it goes at its time, or now if he is about to get even with the QB (a pitch is never forward) - but not before the snap is in
      if (landed && (clock >= p.at || c.x >= Math.min(qb.x + M.aheadQB * YD, xCap) - 0.8 * YD)) {
        pitchHand(c, 1);
        p.out = true; p.t = 0; p.fx = ball.x; p.fy = ball.y; p.fz = ball.z;
        const vx = (c.x - px) / dt, vy = (c.y - py) / dt, d0 = Math.hypot(c.x - p.fx, c.y - p.fy);
        // thrown to where he will be: the flight time for that distance (he keeps moving, so the lead is worked out twice)
        let T = Math.max(PITCH.tMin, Math.min(PITCH.tMax, d0 / (PITCH.speed * YD)));
        T = Math.max(PITCH.tMin, Math.min(PITCH.tMax, Math.hypot(c.x + vx * T - p.fx, c.y + vy * T - p.fy) / (PITCH.speed * YD)));
        p.T = T; p.ax = c.x + vx * T; p.ay = c.y + vy * T;
        qb.exThru = clock;
      } else if (landed) pitchHand(c, 1 - (p.at - clock) / PITCH.wind);
      c.pitchK = 0;
      return;
    }
    p.t += dt;
    const k = Math.min(1, p.t / p.T), hx = c.x + figX(c, PITCH.front * S) * c.face, hz = c.z + figZ(c, PITCH.chest * S), e = k * k;
    // (aimed at the lead spot; over the flight it homes on his hands, so it lands in them wherever he really is: chest high, out in front of his number)
    const tx = p.ax + figX(c, PITCH.front * S) * c.face + (hx - p.ax - figX(c, PITCH.front * S) * c.face) * e, ty = p.ay + (c.y - p.ay) * e;
    ball.x = p.fx + (tx - p.fx) * k; ball.y = p.fy + (ty - p.fy) * k;
    ball.z = p.fz + (hz - p.fz) * k + Math.sin(Math.PI * k) * PITCH.arc * S; ball.rot = k * Math.PI;
    c.pitchK = Math.max(0.001, k);
    // a defender in the lane of the pitch can bat it down (one look each; a batted pitch is a live ball)
    p.looked = p.looked || new Set();
    for (const d of defenders()) {
      if (p.looked.has(d) || d.action || (d.engaged && dl.includes(d)) || dist(d, ball) > PITCH_PICK.range * YD) continue;
      p.looked.add(d);
      const r = Math.random(), skill = rm(d, 'ctc', 'ball');
      if (r < PITCH_PICK.bat * skill) {   // (a pitch can be batted down, never picked off)
        const bx = ball.x, by = ball.y; ball.pitch = null; c.awaiting = false; c.pitchK = 0;
        d.action = 'swat'; d.act = { t: 0, dur: 0.3 };
        popup(d, 'BATTED DOWN', '#ff6b6b');
        fumble(c, false, 'PITCH BATTED'); ball.x = bx; ball.y = by; ball.z = Math.max(ball.z, 6 * S);
        return;
      }
    }
    if (k >= 1) {
      c.noCutUntil = clock + 0.6; c.joyA = undefined;
      catchSfx();
      c.awaiting = false; c.hasBall = true; c.speed = st.v;   // (the speed he is running at: caught in stride)
      meshTook(c); c.wrapUntil = clock + PITCH.hold;   // (a two-hand catch at his chest, pulled in, then tucked to the outside arm)
      ball.pitch = null;
    }
  } else {
    const pl = st.plan || meshPlan(c, st, top), ready = clock >= pl.tb;
    if (pl.hip || pl.none || !meshQBFree() || !wp) {   // no play art, or the QB can't move (hit, the tutorial's still steps): the back comes to his hip, as he always did
      const sd = Math.sign(c.y - qb.y) || 1;
      st.v = Math.min(pl.vmax, Math.max(st.v, pl.v0) + M.accel * YD * dt);
      moveToward(c, qb.x, qb.y + sd * M.side * YD, st.v * dt);
      st.sx = null;
    } else if (pl.set) {   // the draw: he sits in his pass set, hands up, and the QB slips it to him (that wait is the play)
      const nx = qb.x - c.x, ny = qb.y - c.y, nl = Math.hypot(nx, ny) || 1;
      st.sx = c.x + nx / nl * M.side * YD; st.sy = c.y + ny / nl * M.side * YD; st.v = 0;
    } else {   // on his path from the snap, building speed: nothing here looks at the ball
      st.t += dt; st.v = Math.min(pl.vmax, pl.v0 + pl.a * st.t); st.d += st.v * dt;
      moveToward(c, wp[0], wp[1], st.v * dt);
      if (st.d > pl.D + 0.4 * YD) {   // (past the mesh without it, the exchange was held up: the QB goes after him)
        const nx = qb.x - c.x, ny = qb.y - c.y, nl = Math.hypot(nx, ny) || 1;
        st.sx = Math.min(c.x + (c.x - px) / dt * 0.1 + nx / nl * M.side * YD, xCap); st.sy = c.y + (c.y - py) / dt * 0.1 + ny / nl * M.side * YD;
      }
    }
    if (c.x > xCap && c.x > px) c.x = Math.max(px, xCap);   // (never across the line without it: only reached when the exchange was broken up)
    const d = dist(qb, c);
    c.pk = pl.set ? 0 : smooth01((M.far * YD - d) / ((M.far - M.reach) * YD));   // his arms open into the pocket as he closes on the QB
    c.exSet = !!pl.set;
    c.exLean = pl.X.rb === 'lowTake' ? 0.2 : pl.X.rb === 'jab' && st.t < 0.2 ? -0.16 * Math.sin(Math.PI * st.t / 0.2) : 0;   // (low pads on the goal line; the jab step on power / counter / trap)
    clampField(c); setVelocity(c, px, py, dt);
    if (ready && d <= M.reach * YD && !rbpKeep(c)) {   // (zone read: the QB may pull it instead)
      c.awaiting = false; c.hasBall = true;
      c.speed = pl.set ? M.start * YD : st.v;   // (the speed he has: nothing zeroed, capped or restarted)
      if (wp && !pl.set) c.joyA = Math.atan2(c.y - py, c.x - px);   // (his heading is the path he is already on)
      c.noCutUntil = clock + 0.6;
      meshTook(c);
    }
  }
  if (!c.awaiting && runner === c) { runStart = clock; msg = 'Handoff!  -  ' + RUN_HELP; if (DCS.mr) dcMrRun(); }
}
// the ball in the QB's hands on the way to a handoff: out toward the back as he closes (EXCH_QB ext / y). False = no handoff going on
function exchHold() {
  const c = runner;
  if (state !== 'run' || !isRunPlay || !c || c === qb || !c.awaiting || ball.pitch || qb.action || kickoffPlay || qb.hasBall) return false;
  const M = RUN_MESH, Q = meshSt && meshSt.pid === runPid && meshSt.plan ? meshSt.plan.Q : EXCH_QB.open;
  const dx = c.x - qb.x, dy = c.y - qb.y, d = Math.hypot(dx, dy) || 1, e = smooth01((M.far * YD - d) / ((M.far - M.reach) * YD)), r = figX(qb, Q.ext * S) * e;
  const zq = qb.z + figZ(qb, EXCH_BALL.chest * S), zb = (c.z || 0) + figZ(c, EXCH_BALL.pocket * S);   // (rides at his chest, put into the back's pocket)
  ball.x = qb.x + figX(qb, 4 * S) * qb.face * (1 - e) + dx / d * r; ball.y = qb.y + dy / d * r * 0.7; ball.z = zq + (zb - zq) * e - figZ(qb, Q.y * S); ball.rot = 0;
  qb.exK = 'hold'; qb.exE = e; qb.exHandZ = ball.z - qb.z;
  return true;
}
// this frame's exchange looks, as plain numbers the drawing (and the replay tape, and an online guest) can read: the QB's exK / exE, the back's wrap, play action's fake
function exchPose() {
  if (!qb || !rb) return;
  qb.exK = null; qb.exE = 0;
  if (state !== 'run' || !isRunPlay) { qb.exAim = null; qb.exBack = 0; qb.exHandZ = null; }
  qb.paK = qb.paT != null && clock >= qb.paT && clock - qb.paT < PA_LOOK.qb && (state === 'drop' || state === 'pocket') && !aim ? (clock - qb.paT) / PA_LOOK.qb : 0;
  rb.fakeArms = !!rb.fakeUntil && clock < rb.fakeUntil && !rb.hasBall && !rb.action && (state === 'drop' || state === 'pocket');
  for (const p of [rb]) { p.twoArm = !!p.hasBall && clock < (p.wrapUntil || 0); if (!p.awaiting) { p.pk = 0; p.exSet = false; p.pitchK = 0; if (p.exLean && !p.twoArm) p.exLean = 0; } }
  if (state !== 'run' || !isRunPlay || qb.action || runner === qb || kickoffPlay) return;
  const p = ball.pitch, g = qb.exGive, th = qb.exThru;
  if (p && !p.out) { if (!snapFly || clock >= snapFly.dur) { qb.exK = 'wind'; qb.exE = Math.max(0, Math.min(1, 1 - (p.at - clock) / PITCH.wind)); } }
  else if (th != null && clock >= th && clock - th < PITCH.thru) { qb.exK = 'thru'; qb.exE = (clock - th) / PITCH.thru; }
  else if (g != null && clock >= g && clock - g < Math.max(EXCH_GIVE, (qb.exRide || 0) - g)) { qb.exK = clock < (qb.exRide || 0) ? 'ride' : 'give'; qb.exE = Math.min(1, (clock - g) / EXCH_GIVE); }
  else if (g != null && clock >= g && rbpLive() && rbp.fakeT && clock - rbp.fakeT < RBP.fake.time) qb.exK = 'fake';
  if (!qb.exK && !meshOn() && !p) { qb.exAim = null; qb.exBack = 0; qb.exHandZ = null; }   // (no exchange on: nothing for the drawing to read)
}

// --- showboating (v0.51): YOUR ball carrier showing off mid-play, by choice: 2 quick clicks (either button; 3 taps on a phone: tap 2 is still the hurdle).
// Each further click within SHOW.keep keeps it going and every SHOW.cycle s moves to the next look; inside the 5 with nobody near, the next click picks a
// finish (shGoalPlace / shWalkIn / shBackIn / shDiveIn / shStopStep). Cost: top speed x SHOW.speed (showSpeedK in effTop), fumbles (tackleCarrier: SHOW.fum*),
// no stiff arm / truck / protect (any of them, a move, a tackle or the whistle ends it). Reward: a score while (or within 1 s after) showing off adds SHOW.hype
// to the celebration (celebNote 'show'). State p.show = { id, t0, n, k, fin, pt (shGoalPlace: s the ball went down), st (shStopStep: s he stopped) }: a plain
// prop (taped, synced). Looks: MV_LOOKS family 'show' (07, mvPose). Never for the computer's carriers, the tutorial or the cold open.
const SHOW_LOOKS = { S: ['shFlexRun', 'shHelmetTap', 'shBallOut'], A: ['shPeace', 'shHighStep', 'shDeuces', 'shLookBackWave'] };
const SHOW_ALL = ['shPeace', 'shBallOut', 'shHighStep', 'shHelmetTap', 'shLookBackWave', 'shPointGoal', 'shFlexRun', 'shDeuces', 'shBackpedal'];
const SHOW_FIN = ['shGoalPlace', 'shWalkIn', 'shBackIn', 'shDiveIn', 'shStopStep'];
let showTaps = [], showPend = null;
const showLive = () => state === 'run' || state === 'picked' || state === 'kickoff';
const showToGoal = c => c.team === 'off' && state === 'run' ? (FIELD - c.x) / YL : 99;   // (yd to go: the finishes are for a run to the opponent's goal)
const showFoes = (c, yd) => allPlayers().some(d => d.team !== c.team && !lyingDown(d) && !d.slOut && dist(d, c) < yd * YD);
// may this click / tap start or keep it? (online: the host counts both its own clicks and the guest's, each for his own man: celebOwn)
function showCan(c, e) {
  if (!c || !c.hasBall || !showLive() || tut || (typeof CO !== 'undefined' && CO) || (rec && rec.replaying) || paused) return false;
  if (ONL.on) return ONL.host && celebOwn(c) === (e && ONL.fromGuest ? 'g' : 'h');
  return c === controlledPlayer();
}
const showCarry = () => { const c = allPlayers().find(p => p.hasBall); return !!c && showCan(c, null); };   // (a carry of yours is live: right-click is no bullet toggle)
// a click (desktop / the guest's): true = it was a showboat click
function showClick(e) {
  if (ONL.on && ONL.guest) return false;
  const c = allPlayers().find(p => p.hasBall);
  if (!showCan(c, e)) return false;
  if (c.show) { showKeep(c); return true; }
  const now = performance.now();
  showTaps = showTaps.filter(t => now - t < SHOW.gap); showTaps.push(now);
  if (showTaps.length >= 2) { showTaps = []; showStart(c); }
  return true;
}
// the phone's third tap (the second was the hurdle): starts it when the hurdle lands, or at once if there was none
function showPhone() {
  const c = allPlayers().find(p => p.hasBall);
  if (!showCan(c, null)) return;
  if (c.show) { showKeep(c); return; }
  if (c.action) showPend = { c, till: clock + 1.6 }; else showStart(c);
}
function showStart(c) {
  const A = celebArch(c), pool = (SHOW_LOOKS[A] || SHOW_ALL).filter(id => showLookOK(c, id));
  c.show = { id: pool[Math.floor(Math.random() * pool.length)] || 'shPeace', t0: clock, n: 0, k: clock };
  c.guard = false;
}
// a defender within yd BEHIND him (the way he came from)
const showBehind = (c, yd) => { const dir = Math.sign(c.vx || 0) || (c.team === 'off' ? 1 : -1); return allPlayers().some(d => d.team !== c.team && !lyingDown(d) && !d.slOut && (d.x - c.x) * dir < 0 && dist(d, c) < yd * YD); };
// looks that read alike (two signs, two waves...) never follow each other
const SHOW_KIN = { shPeace: 'sign', shDeuces: 'sign', shLookBackWave: 'look', shBallOut: 'ball', shBackpedal: 'back', shHighStep: 'legs', shHelmetTap: 'head', shPointGoal: 'point', shFlexRun: 'flex' };
const showLookOK = (c, id) => id !== 'shBackpedal' || (showToGoal(c) < 12 && !showFoes(c, 5) && !showBehind(c, SHOW.behindYd));
function showKeep(c) {
  const s = c.show; s.k = clock;
  if (!s.fin && showToGoal(c) < 5 && !showFoes(c, 5)) {   // inside the 5, nobody near: this click picks a finish
    const fins = SHOW_FIN.filter(id => (id !== 'shDiveIn' || showToGoal(c) > 1.5) && (id !== 'shBackIn' || !showBehind(c, SHOW.behindYd)));
    c.show = { id: fins[Math.floor(Math.random() * fins.length)], t0: clock, n: s.n + 1, k: clock, fin: 1, pv: s.id, pvK: s.k0 ?? s.t0 };   // (pv / pvK: the look it blends from, 07 mvPose)
  }
}
function showEnd(c) { c.showLast = c.show && c.show.id; c.show = null; c.showEnd = clock; }   // (showLast + showEnd: the look blends back out to the run, 07 mvPose)
// his top speed x this while he shows off (effTop)
function showSpeedK(p) {
  const s = p.show; if (!s) return 1;
  const d = showToGoal(p), Z = SHOW;
  switch (s.id) {
    case 'shBackpedal': case 'shBackIn': return 0.75;
    case 'shWalkIn': return Z.slowTo;
    case 'shGoalPlace': return s.pt != null || d <= Z.placeYd ? 0.02 : Z.slowTo + (1 - Z.slowTo) * Math.max(0, Math.min(1, (d - Z.placeYd) / (4 - Z.placeYd)));
    case 'shStopStep': return s.st == null ? (d <= 1.05 ? 0.02 : Z.speed) : clock - s.st < 0.9 ? 0.02 : Z.slowTo;
  }
  return Z.speed;
}
// where the held ball is along the field while he sets it down (ballX, 04: the touchdown is called when IT crosses)
// (ac = the clock to read it on: a replay passes its own, with the taped ptA)
const showPlaceX = (c, ac) => { const s = c.show; if (!s || s.id !== 'shGoalPlace' || s.pt == null) return null; const t0 = ac != null && s.ptA != null ? s.ptA : s.pt, now = ac != null && s.ptA != null ? ac : clock;
  return c.x + c.face * (6 * S + ((SHOW.placeYd + 0.4) * YL - 6 * S) * smooth01((now - t0) / 0.5)); };
// every frame (update): ends it, cycles the looks, runs the finishes; the placed ball is left on the grass after the score
function showTick() {
  if (showPend && (clock > showPend.till || !showPend.c.hasBall)) showPend = null;
  if (showPend && !showPend.c.action && showLive()) { showStart(showPend.c); showPend = null; }
  if (!ols || !ols.length) return;
  for (const c of allPlayers()) {
    const s = c.show; if (!s) continue;
    if (state === 'done' && s.id === 'shGoalPlace' && s.pt != null && c.hasBall) {   // scored by setting it down (its tip broke the plane): he finishes the reach, then the ball stays on the turf there
      if (clock - s.pt < 0.5) continue;
      const x = showPlaceX(c); c.hasBall = false;
      Object.assign(ball, { x, y: c.y, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, rot: 0, loose: true, live: false, inAir: false, tucked: false });
      showEnd(c); continue;
    }
    const diving = s.id === 'shDiveIn' && c.action === 'dive';
    if (!c.hasBall || !showLive() || (c.action && !diving) || c.stiff || c.truck || c.guard) { showEnd(c); continue; }
    if (!s.fin && clock - s.k > SHOW.keep) { showEnd(c); continue; }
    if (s.fin) {
      const d = showToGoal(c);
      if (s.id === 'shGoalPlace' && s.pt == null && (d <= SHOW.placeYd + 0.05 || (d < 2.5 && Math.hypot(c.vx || 0, c.vy || 0) < 0.6 * YD))) s.pt = clock;
      if (s.id === 'shStopStep' && s.st == null && d <= 1.05) { s.st = clock; celebSfx('scrape', celebFav(c)); }
      if (s.id === 'shDiveIn' && !s.dv && d <= 3 && !c.action && c === runner) { s.dv = 1; runAction('Tab'); }
      if (s.id === 'shDiveIn' && s.dv && !c.action && clock - s.t0 > 0.5) showEnd(c);
    } else if (clock - s.t0 > SHOW.cycle && s.k > s.t0 + 0.2) {   // still clicking: the next look, never the same twice running
      const pool = SHOW_ALL.filter(id => id !== s.id && SHOW_KIN[id] !== SHOW_KIN[s.id] && showLookOK(c, id));
      c.show = { id: pool[Math.floor(Math.random() * pool.length)] || s.id, t0: clock, n: s.n + 1, k: s.k, pv: s.id, pvK: s.k0 ?? s.t0 };
    }
    if (c.show && c.show.id === 'shHelmetTap') { const ph = Math.floor((clock - c.show.t0) * 2); if (ph !== c.show.ph) { c.show.ph = ph; celebSfx('tap', celebFav(c)); } }   // (two taps a second)
  }
}
// tackled / stripped while showing off: the crowd groans, the Post hears about it (showFail: no credits; no callout on the field)
function showFail(c) {
  try { if (celebHome(c)) crowdGroan(0.6); } catch (e) {}
  const name = c.src && c.src.name;
  if (name && xpcOn()) (LEAGUE.celFines || (LEAGUE.celFines = [])).push({ name, move: c.show.id, fail: 1, yr: LEAGUE.year || 1, wk: season ? season.week : 0, team: MATCH[celebFav(c)] });
  showEnd(c);
}
// a score: showing off now or a second ago = the celebration's hype bonus (touchdown, before the whistle code)
function showTd() {
  const c = allPlayers().find(p => p.hasBall);
  if (c && (c.show || clock - (c.showEnd ?? -9) < 1)) celebNote('show', c);
}
function runAction(code, jab) {
  const c = runner;
  if (!c || c.action || c.awaiting) return;
  if (keys.KeyG && code !== 'KeyA' && code !== 'Tab') return;   // protecting the ball: no spins or jukes (dives / slides still OK)
  const len = Math.hypot(c.vx, c.vy) || 1, dx = c.vx / len || 1, dy = c.vy / len || 0;
  if (code === 'KeyR') {
    if (c.spinReady > clock) return;
    c.action = 'spin'; wxMoveSlip(c);   // (a puddle / thunderstorm: the plant foot can go)
    const bq = balMove(c, 'moveTime'), bs = Math.min(1.25, balMove(c, 'moveSpeed'));   // (balance: quicker moves, more speed kept through them)
    c.act = { t: 0, dur: 0.45 / bq, vx: c.vx * 0.8 * bs, vy: c.vy * 0.8 * bs };
    moveLookPick(c, 'spin', c.act);   // (looks only: see move looks, 07-drawing)
    c.spinT = clock;
    c.spinReady = clock + SPIN_COOLDOWN * moveCoolK(c);
  } else if (code === 'KeyA' || code === 'Tab') {   // (A: the kickoff kneel; Tab: dive / slide)
    if (kickoffPlay && c === rb && c.x < 0) {   // kickoff returner in the end zone: take a knee (a touchback only if he caught it there)
      c.action = 'kneel'; c.act = { t: 0 }; c.svx = c.svy = 0;
      popup(c, kickCaughtEZ ? 'TOUCHBACK' : 'SAFETY', kickCaughtEZ ? '#7fe3ff' : '#ff6b6b');
      if (kickCaughtEZ) endPlay('Down in the end zone: TOUCHBACK', kickTB() * YL);
      else endPlay('Down in his own end zone', 0);
      return;
    }
    if (code !== 'Tab') return;
    if (c === qb && !isRunPlay && c.x < los - 0.5 * YD && !kickoffPlay) {   // the QB "diving" in the backfield: he takes a knee (down where he is)
      c.action = 'kneel'; c.act = { t: 0 }; c.svx = c.svy = c.vx = c.vy = 0;
      popup(c, 'KNEE', '#7fe3ff');
      return endPlay(`QB takes a knee  -  ${yardsFrom(c.x) === 0 ? 'no gain' : 'loss of ' + Math.abs(yardsFrom(c.x)) + ' yd'}`, c.x);
    }
    // QB: slides, unless a dive would get him the first down or the score
    const reachX = c.x + Math.max(0, dx) * 3 * YD;
    const fourth = down === 4 && !kickoffPlay && state === 'run';   // (4th down: the QB always dives, never gives himself up with a slide)
    const qbDive = fourth || (dx > 0.3 && ((c.x < lineToGain && reachX >= lineToGain) || reachX >= FIELD || !!pylonFor(c)));
    if (c === qb && !qbDive) {
      c.action = 'slide';
      c.act = { t: 0, dur: 0.45, fx: c.x, fy: c.y, tx: c.x + dx * 1.5 * YD, ty: c.y + dy * 1.5 * YD, angle: Math.PI };
    } else {
      const pyl = pylonFor(c);
      if (pyl) {   // near the front pylon: a full-extension dive for the corner of the end zone
        startDive(c, FIELD + 0.6 * YL, pyl.y, PYLON.dive.dur, PYLON.dive.lunge);
        c.act.pylon = true;
      } else if (c === qb && fourth && dx < 0.3) startDive(c, c.x + 3 * YD, c.y, 0.4, 2.5 * YD);   // (going sideways / back on 4th down: he still dives forward)
      else startDive(c, c.x + dx * 3 * YD, c.y + dy * 3 * YD, 0.4, 2.5 * YD);
      c.runDive = true;
      if (tut) tutEvent('dive');
    }
  } else if (code === 'KeyE') {
    // hurdle: needs space. A defender at least HURDLE.minGap yards ahead (or nobody close) is cleared; one inside that
    // gap gets a hand on him in the air
    if (c.hurdleReady > clock || c.guard || Math.hypot(c.vx, c.vy) < 2 * YD) return;
    const ahead = [...back7, ...dl].filter(o => o.action !== 'down' && !o.hasBall && !(o.action === 'dive' && o.act && o.act.t >= o.act.dur))
      .map(o => ({ o, f: ((o.x - c.x) * dx + (o.y - c.y) * dy), side: Math.abs((o.x - c.x) * -dy + (o.y - c.y) * dx) }))
      .filter(q => q.f > 0 && q.f < HURDLE.maxGap * YD && q.side < 1.4 * YD).sort((a, b) => a.f - b.f)[0];
    if (ahead && lagRew()) { const s = histSpot(ahead.o, lagRew()); if (s) ahead.f = Math.max(ahead.f, (s.x - c.x) * dx + (s.y - c.y) * dy); }   // (an online guest's hurdle: the gap he saw counts, if it was bigger)
    let space = !ahead || ahead.f >= Math.max(MV_WIN.hurdleMin, HURDLE.maxGap - (HURDLE.maxGap - HURDLE.minGap) * mvWinK(c)) * YD;   // (MOVE TIMING WINDOW: the PLAYER runner's clear window grows / shrinks from its far end)
    // each extra defender in the hurdle's path cuts the odds again (stacks)
    const extra = [...back7, ...dl].filter(o => o !== (ahead && ahead.o) && o.action !== 'down' && !o.hasBall &&
      (o.x - c.x) * dx + (o.y - c.y) * dy > 0 && (o.x - c.x) * dx + (o.y - c.y) * dy < HURDLE.maxGap * YD && Math.abs((o.x - c.x) * -dy + (o.y - c.y) * dx) < 1.4 * YD).length;
    // even with room, a defender in the way can still get a hand on him - likelier the taller the defender
    if (space && ahead && !(ahead.o.action === 'dive' && abilOn(c, 'hurdler')) && Math.random() > Math.max(0.1, (HURDLE.userClear - HURDLE.tall * hz(ahead.o) + HURDLE.tallMe * hz(c) - HURDLE.heavy * wz(c)) * rm(c, agil(c), 'hurdle')) * HURDLE.stack ** extra) space = false;   // (a taller hurdler clears more often)   // (a heavier carrier gets less lift)
    c.action = 'hurdle';
    c.act = { t: 0, dur: HURDLE.userDur, vx: c.vx, vy: c.vy, h: HURDLE.userH, user: true, space, mid: space ? null : ahead.o,
              backward: clock - (c.spinT ?? -9) < 0.6, cleared: [] };   // (spin + hurdle = a backwards hurdle)
    c.act.style = hurdleStyle(c.act.backward);
    moveLookPick(c, 'hurdle', c.act);   // (looks only)
    if (space && ahead && ahead.f <= HURDLED.near * YD) hurdledBy(c, ahead.o);   // (the man he's going over reacts under him)
    c.hurdleReady = clock + HURDLE.cooldown;
    c.act.wing = !!(space && ahead);   // (the wings go up once he is off the ground: updateAction's hurdle branch)
    if (tut && space) tutEvent('hurdle');
  } else if (jab && (code === 'KeyW' || code === 'KeyS') && !(c.jukeReady > clock)) {   // code = the SECOND key (the way he ends up going); still a 'juke' for every reader
    c.action = 'juke'; wxMoveSlip(c);
    jabStart(c, code === 'KeyW' ? -1 : 1, balMove(c, 'moveTime'), Math.min(1.25, balMove(c, 'moveSpeed')), 1);
    moveLookPick(c, 'juke', c.act);   // (looks only)
    c.jukeReady = clock + JUKE_COOLDOWN * JAB.coolK * moveCoolK(c);
  } else if ((code === 'KeyW' || code === 'KeyS') && !(c.jukeReady > clock)) {
    const side = code === 'KeyW' ? -1 : 1;
    c.action = 'juke'; wxMoveSlip(c);
    const jd = 0.3 / balMove(c, 'moveTime'), bs = Math.min(1.25, balMove(c, 'moveSpeed'));
    c.act = { t: 0, dur: jd, vx: c.vx * 0.6 * bs, vy: side * 1.6 * YD / jd, side };
    moveLookPick(c, 'juke', c.act);   // (looks only)
    c.jukeT = clock;
    c.jukeReady = clock + JUKE_COOLDOWN * moveCoolK(c);
  }
}

// After the catch (or on a run) teammates block for the ball carrier. Receivers'
// blocks are weaker and shorter than linemen's; the defender decides when he rips free.
// everyone who can block for the ball carrier (on a kickoff the QB is out there blocking too)
const blockerPool = () => kickoffPlay ? [...ols, ...recs, rb, qb] : [...ols, ...recs, ...rbL()];
// a missed block: his man is loose, not held by anybody, and has got past him toward the ball carrier. The blocker lets him go and finds
// a new assignment to help the ballcarrier (he won't pick the same man again for MISSED_BLOCK.skip s)
const CLIMB = { hold: 0.4, past: 1.2, slow: 0.4 };   // a lineman who has won his block lets go once the back is `past` yards beyond him and his man (after `hold` s of contact) and climbs; the beaten man is slowed
const MISSED_BLOCK = { past: 0.6 * YD, far: 1.6, skip: 1.2 };
// every man a blocker has missed / been shed by is skipped for MISSED_BLOCK.skip s (a list, not one slot: with one slot, missing B forgot A, so he went back to A,
// missed him again, back to B... a re-aim every frame = the stutter). '__' prop: never sent online
// the game's own record that a carrier's move started this play (clock time; -1 = not yet), read by the tutorials' lessons: every input source ends up here
const MOVE_DID = { pid: -1, juke: -1, spin: -1, hurdle: -1, dive: -1, truck: -1, stiff: -1 };
function moveDid(id) {
  if (MOVE_DID.pid !== runPid) { MOVE_DID.pid = runPid; MOVE_DID.juke = MOVE_DID.spin = MOVE_DID.hurdle = MOVE_DID.dive = MOVE_DID.truck = MOVE_DID.stiff = -1; }
  if (MOVE_DID[id] === -1) MOVE_DID[id] = clock;
}
const moveDidSince = (id, t) => MOVE_DID.pid === runPid && MOVE_DID[id] != null && MOVE_DID[id] >= 0 && MOVE_DID[id] >= t;
runAction = (o => function () { const c = runner, was = c && c.action, r = o.apply(this, arguments); if (c && c.action && c.action !== was && c.action !== 'kneel' && c.action !== 'slide') moveDid(c.action); return r; })(runAction);   // (a juke / jab, spin, hurdle or dive that really started, from keys, touch gestures or the computer)
function missMark(b, d) { const L = (b.__miss || []).filter(m => m[0] !== d && m[2] === runPid && clock < m[1]); L.push([d, clock + MISSED_BLOCK.skip, runPid]); b.__miss = L; }   // (runPid: the clock restarts every play)
const missedNow = (b, x) => !!b.__miss && b.__miss.some(m => m[0] === x && m[2] === runPid && clock < m[1]);
const WR_RETRY = { stun: 0.3, again: 0.5 };   // a receiver whose block whiffs is back at it after stun s: again = chance he goes at the same man (else the next one)
const blockMissed = (b, d) => {
  if (!d || !runner || d.action || b.action || (b.stunUntil || 0) > clock) return false;
  const held = d.engaged || (d.blockers && d.blockers.includes(b) && clock < d.blockUntil);
  if (held || dist(d, b) <= BLOCK_RANGE * MISSED_BLOCK.far) return false;
  if (dist(d, runner) >= dist(b, runner) - MISSED_BLOCK.past) return false;
  missMark(b, d);
  return true;
};
// run / after-catch blockers: threat = s to reach the runner under which an unblocked man must be blocked before anyone doubles; danger = yd of cost
// per s he needs to get there (closer to the runner = blocked first), capped at cap s; double = yd of cost for doubling while a threat is free
// pass pickup (updateLine): a back / in-line TE only takes a rusher he can meet in front of him (at most `behind` yd back of himself, and he never retreats
// more than that from his spot); aGap / bGap = yd from the ball's spot to the edge of the A and B gaps
const PICKUP = { behind: 1, aGap: 1.4, bGap: 3 };
const pickupAhead = (b, r) => r.x >= b.x - PICKUP.behind * YD;
const BLOCK_PRI = { threat: 2.2, danger: 2.2, cap: 4, double: 25, catchK: 2, unreach: 12, top0: 6.5 };   // top0 = yd/s read for a man off the shared speed scale (down linemen); catchK = x danger after a catch (the nearest man no longer beats the most dangerous); unreach = yd added for a man who can't get to the runner (threat time at the cap)
const WR_SIDE = { free: 6, cross: 18, lat: 0.6, still: 0.18 };   // run blocks: yd sideways a receiver looks freely; cost (yd) of a man across the back from him; cost per yd sideways past free; yd from his spot he holds still
// a second-level / perimeter block: the blocker has to be on the ball carrier's side of his man (no blocking in the back). BLOCK_SIDE = the cosine of the widest
// ran along beside him), negative = a little past square to the side too
const BLOCK_SIDE = -0.25;
const blockSideOK = (b, d, c) => { const ax = b.x - d.x, ay = b.y - d.y, cx = c.x - d.x, cy = c.y - d.y; return ax * cx + ay * cy > BLOCK_SIDE * Math.hypot(ax, ay) * Math.hypot(cx, cy); };
// the blockers with their hands on this back-seven man right now
const blockersOn = (d, c) => blockerPool().filter(b => b !== c && b.assign === d && !b.action && !(b.stunUntil > clock) && dist(b, d) <= BLOCK_RANGE * 1.2 && blockSideOK(b, d, c));
function updateBlocker(b, dt, speed) {
  speed = pcrMineP(b) ? effTop(b, b === rb ? RB_RUN : b.topBase || WR_TOP) : Math.min(speed, ownTop(b));   // (a Career player blocks at his own full speed; the flat blocking speed never takes a man past his own top speed: a tight end at fullback leads at a tight end's pace)
  if (rbpOwned(b)) return;   // (a tight end on a down lineman: updateLine runs that block)
  b.engaged = false;
  if (b.action) { const r = updateAction(b, dt); diveUp(b); return r; }
  if (rbpRide(b, dt, speed)) return;   // (beaten: riding his man)
  if (b.stunUntil > clock || !runner) { b.moving = false; return; }
  { const px = b.x, py = b.y; if (pcrSteerBlock(b, dt)) { clampField(b); setVelocity(b, px, py, dt); b.moving = true; return; } }   // (CAREER: your player steered on a run / after the catch)
  if (rbpSkill(b, dt, speed)) return;   // (the FB's path, a stalk's stem, the toss lead, draw routes)
  const c = runner, px = b.x, py = b.y;
  const leadBlock = recs.includes(b) && !kickoffPlay && (isRunPlay || runner === qb);   // (receivers on a run / QB run block out in front of him, never back toward him)
  const blockers = blockerPool();
  // block the nearest man (receivers prefer DBs); two can double him, a third looks elsewhere
  const others = x => blockers.filter(o => o !== b && o.assign === x).length;
  let d = b.assign;
  const nm = rbpNamed(b);   // (the playbook's named man: kept until his release rule)
  if (nm) d = b.assign = nm;
  // (on an inside run a free lineman looks to the unblocked defensive ends first)
  const endsFirst = !kickoffPlay && isRunPlay && ols.includes(b) && !(c.x > b.x + CLIMB.past * YD);   // (the back is already past him: straight to the second level)   // (a lineman who's done with his man (or missed him) takes the end in front of the back before any backer)
  const allDL = endsFirst && (SCHEMES[rb.scheme] || SCHEMES.insideZone).dlFirst !== 0;   // (...and, unless the scheme says otherwise, any unblocked down lineman, tackles too, before he climbs)
  const ends = endsFirst ? dl.filter(x => (allDL || x.role === 'DE') && !x.sealed && !x.action && x.x > c.x - YD && dist(x, b) < RUN_FLOW.deFirst * YD && !ols.some(o => o !== b && o.assign === x && !x.shed)) : [];
  const pool = kickoffPlay ? [...back7, ...dl] : [...ends, ...back7];   // on a kickoff everyone on the coverage team is a target
  // a chaser closing on the carrier from behind / the side is fair game for anyone near the carrier, and goes first
  const chaser = x => dist(x, c) < PURSUIT_BLOCK.range && dist(b, c) < PURSUIT_BLOCK.near;
  const peel = d && !chaser(d) && !(d.blockers && d.blockers.includes(b) && clock < d.blockUntil) &&
               pool.some(x => chaser(x) && !x.action && !x.hasBall && others(x) < 2);
  const onHim = !!d && !!d.blockers && d.blockers.includes(b) && dist(b, d) <= BLOCK_RANGE * 1.6;
  const leadBad = leadBlock && !!d && (d.x < c.x - RUN_WR.past * YD || (!onHim && clock - (b.wrAt || 0) > RUN_WR.hold));   // (a man he's on is never dropped on a timer)   // (a man the runner has gone past is dropped at once; otherwise the pick holds for a beat so it doesn't flip every frame)
  // seconds until this man can get to the runner (his own speed toward him, less the runner pulling away), read from where both will be a beat from now
  // (BLOCK_LOOK.ahead s; a more aware receiver reads further ahead), so the blocker picks the man who is about to be dangerous, not only the one who is now
  const look = Math.max(0, BLOCK_LOOK.ahead + BLOCK_LOOK.awrAhead * rz(b, 'awr'));
  const ttr = x => { const dx = c.x + (c.vx || 0) * look - x.x - (x.vx || 0) * look, dy = c.y + (c.vy || 0) * look - x.y - (x.vy || 0) * look, dd = Math.hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd;
    const tNow = dd / Math.max(2 * YD, (x.vx || 0) * ux + (x.vy || 0) * uy - ((c.vx || 0) * ux + (c.vy || 0) * uy) + (x.speed ? 0 : 5 * YD)), top = ownTop(x);
    return BLOCK_LOOK.reachMix * dd / Math.max(YD, top < 1e6 ? top : BLOCK_PRI.top0 * YD) + (1 - BLOCK_LOOK.reachMix) * tNow; };   // (where he can get to as well as how fast he closes now: a man standing in the hole is dangerous)
  // the most dangerous men first: an unblocked man who can get to the runner soon (BLOCK_PRI.threat s) is taken before anybody doubles a blocked one
  const freeThreat = pool.some(x => x !== d && !x.action && !x.hasBall && !x.engaged && others(x) === 0 && dist(x, b) < 14 * YD && ttr(x) < BLOCK_PRI.threat);
  const locked = !!d && d.blockers && d.blockers.includes(b) && clock < d.blockUntil;
  const dropDouble = !!d && !locked && others(d) >= 1 && freeThreat;
  // must re-pick now (his man is gone / tripled / beat him) vs could re-pick (someone more dangerous): the soft kind waits BLOCK_LOOK.hold s and needs a clearly better man
  // a receiver attached to his man finishes the block first: only a man who is very unlikely to make the tackle gets let go early (WR_FINISH)
  const attached = recs.includes(b) && !!d && !d.action && !!d.blockers && d.blockers.includes(b) && dist(b, d) <= BLOCK_RANGE * WR_FINISH.reach;
  const finish = attached && !(d.x < c.x - RUN_WR.past * YD && dist(d, c) > WR_FINISH.far * YD);   // (stays on him until the back is past AND the man can't get back to him)
  const fresh = clock - (b.wrAt || 0) < BLOCK_LOOK.minHold;   // (a man just picked is kept a beat: the end-first / missed tests flicker as the play moves)
  const hardPick = !d || !pool.includes(d) || d.action === 'dive' || (!finish && others(d) >= 2) || (!fresh && ends.length && !ends.includes(d)) || (!fresh && blockMissed(b, d)) || (!finish && leadBlock && d.x < c.x - RUN_WR.past * YD);
  const softPick = !hardPick && !finish && (peel || dropDouble || leadBad) && clock - (b.wrAt || 0) > BLOCK_LOOK.hold;
  if ((hardPick || softPick) && !nm) {
    const isWR = recs.includes(b);
    const slot = isWR && isRunPlay && Math.abs(b.y - MID) < 12 * YD;   // crack block: a slot receiver comes back inside on the safety / backer
    const cost = x => dist(x, b) * (isWR && x.role !== 'LB' ? 0.7 : 1) * (slot && (x.role === 'S' || x.role === 'LB') ? 1 - RBL.crack * ((b.rbl ?? 0.5) - 0.5) : 1) +others(x) * 3 * YD - (chaser(x) ? PURSUIT_BLOCK.bonus : 0) - (ends.includes(x) ? 30 * YD : 0) + Math.min(BLOCK_PRI.cap, ttr(x)) * BLOCK_PRI.danger * (isRunPlay ? 1 : BLOCK_PRI.catchK) * YD + (ttr(x) >= BLOCK_PRI.cap ? BLOCK_PRI.unreach * YD : 0) + dbl(x);
    const dbl = x => freeThreat && (others(x) > 0 || x.engaged) ? BLOCK_PRI.double * YD : 0;   // (doubling / helping waits until every dangerous man has a blocker)
    const far = x => isRunPlay && (x.y - c.y) * (b.y - c.y) < 0 && Math.abs(x.y - c.y) > WR_SIDE.free * YD ? WR_SIDE.cross * YD : 0;   // (a man across the back from him, away from the play: someone else's)
    const lcost = x => ttr(x) * RUN_WR.k * YD + others(x) * 3 * YD + (x.engaged ? RUN_WR.blocked * YD : 0) - (ends.includes(x) ? 30 * YD : 0) + dbl(x) + far(x) + Math.max(0, Math.abs(x.y - b.y) - WR_SIDE.free * YD) * WR_SIDE.lat;
    // (a less aware blocker misjudges: a fixed per-play error on each man, so his choice is worse but doesn't flicker)
    const err = x => ((((x.num || 0) * 37 + (b.num || 0) * 11 + runPid * 7) % 17) / 16 - 0.5) * Math.max(0, BLOCK_LOOK.noise - BLOCK_LOOK.awrNoise * rz(b, 'awr')) * YD;
    const fc = x => leadBlock ? lcost(x) : cost(x);
    const old = d;
    // (awareness only decides close calls: the clear best man is taken; inside BLOCK_LOOK.clear of him, the misjudging picks)
    let nd = null, n2 = null, f1 = 1e9, f2 = 1e9;
    for (const x of pool) { if (x.action || x.hasBall || others(x) >= 2 || !(leadBlock ? x.x >= c.x - RUN_WR.level * YD : (x.x > c.x - YD || chaser(x))) || dist(x, b) >= 14 * YD || missedNow(b, x)) continue;
      const f = fc(x); if (f < f1) { n2 = nd; f2 = f1; nd = x; f1 = f; } else if (f < f2) { n2 = x; f2 = f; } }
    if (n2 && f2 - f1 <= BLOCK_LOOK.clear * YD) { let fe = 1e9;
      for (const x of pool) { if (x.action || x.hasBall || others(x) >= 2 || !(leadBlock ? x.x >= c.x - RUN_WR.level * YD : (x.x > c.x - YD || chaser(x))) || dist(x, b) >= 14 * YD || missedNow(b, x)) continue;
        const f = fc(x); if (f - f1 > BLOCK_LOOK.clear * YD) continue; const g = f + err(x); if (g < fe) { fe = g; nd = x; } } }
    if (softPick && nd && old && nd !== old && fc(old) - fc(nd) < BLOCK_LOOK.switch * YD) nd = old;   // (not clearly better: stays on his man, no jitter)
    d = nd; b.assign = d;
    if (d !== old || hardPick) b.wrAt = clock;
  }
  if (d) {
    if (Math.abs(d.x - b.x) > 0.15 * YD) b.face = d.x >= b.x ? 1 : -1;   // (squared up to the man he's about to block / is blocking)
    // locked up; pursue() places us (but only while the lock is real: a stale one - his man diving, or us out of position - must not freeze us)
    if (udCtl(d) ? d.userBlockUntil > clock && !d.action && dist(b, d) <= BLOCK_RANGE * 1.2 : d.blockers && d.blockers.includes(b) && clock < d.blockUntil && !d.action && dist(b, d) <= BLOCK_RANGE * 1.4 && blockSideOK(b, d, c)) return;   // (the defender you steer: his own lock (userDefMove) places us; a computer lock left on him from before is not ours to hold)
    const dx = c.x - d.x, dy = c.y - d.y, dd = Math.hypot(dx, dy) || 1, tx = d.x + dx / dd * BLOCK_RANGE * 0.9, ty = d.y + dy / dd * BLOCK_RANGE * 0.9;
    if (Math.hypot(tx - b.x, ty - b.y) > WR_SIDE.still * YD || dist(b, d) > BLOCK_RANGE * 1.2) moveToward(b, tx, ty, speed * dt);   // (already on his spot in front of the man: he holds it, no running in place)
  } else {
    // nobody to block yet: hustle to the ball carrier (full speed if he's behind the play) and lead the way
    const behind = b.x < c.x;
    if (leadBlock) moveToward(b, Math.max(b.x, c.x + 6 * YD), b.y + (b.y > c.y ? 1 : -1) * 0.3 * YD, speed * dt);   // (down the field ahead of him, looking for the first man to wall off)
    else moveToward(b, c.x + (behind ? c.vx * 0.4 : 3 * YD), c.y + (b.y > c.y ? 2 : -2) * YD, speed * (behind ? 1 : 0.6) * dt);
  }
  clampField(b);
  setVelocity(b, px, py, dt);
  if (d && Math.abs(d.x - b.x) > 0.15 * YD) b.face = d.x >= b.x ? 1 : -1;   // (after the move: always eyes on his man, whichever way he's running)
  if (kickoffPlay && d && dist(b, d) < 8 * YD) b.face = Math.sign(d.x - b.x) || b.face;   // (return blocks: squared up to his man, never turned away from the coverage)
}

// --- run blocking playbook ------------------------------------------------------------
// Run_Blocking_Playbook.pdf: one engine for every run block (read the call, count the box, choose the target, the block, the release).
// rbpStart (handoff, before the pulls) names everyone from the play side (rbpRoles: BT BG C PG PT = backside / playside tackle, guard,
// center; WDE NT T3 SDE = backside end, nose (backside DT), 3-tech (playside DT), strong end; WILL MIKE SAM, SS FS; TE / TE2 = playside /
// backside in-line tight end, FB = fullback or near back, wrs), counts the box (rbpCheck: 2+ free = the coordinator checks to the other
// side or to zone) and picks the table (RBP_PLAYS = the PDF's assignments; the game's duo = Iso, sweep = Toss; a handoff after a pass set
// = DRAW; shotgun inside zone = ZONE READ, the read key left alone). rbpApply (after the old pull code) hands out the targets.
// rbpTick (updateLine, each run frame) = the triggers: R1 combo climbs + the center's peel, R3 pulls (kick-out / log / trap / wrap /
// wrong arm), R4 backside cut-off, the FB's first color, the stalks. R2 / R6 sit in updateLine's release code (rbpLetGo / rbpNextOf),
// R5 = rbpBeaten / rbpRide (a grab can draw a holding flag: rbpPen, enforced in endPlay). Hooks: rbpNamed / rbpSkill (updateBlocker),
// rbpPuller (updateLine), rbpFrozen (pursueMove: the QB's fake, the read key), rbpQB (the QB carries out the fake), rbpKeep (zone read pull).
const RBP = {
  combo: { drive: 1, lb: 1.5, t: 0.7, pistol: 0.6, proSet: 0.2, over: 1.2 },   // R1: the climber leaves once the DL is driven back drive yd, a LB is within lb yd of the double, or t s (pistol mesh 0.6; pro set holds +0.2 s); a LB who flowed over yd over the top = he stays and finishes the DL
  gl: { yd: 5, move: 1, lb: 1, max: 2 },   // goal line (ball within yd): climbs only once the DL is moved move yd or the LB is within lb yd, and never past max yd
  hold: { past: 2, deep: 3, chase: 3, far: 12 },   // R2: let go once the runner is past yd, or the man is driven deep yd past the LOS; then the named next level (within far yd) or the nearest chaser within chase yd
  pull: { off: 2, depth: 1, wrapDepth: 1.6, speed: 1.25, at: 0.8, blitz: 2 },   // R3: done once his man is turned off yd off the runner's track (or the runner passes); flat pull depth yd behind the LOS (the wrap: behind the guard), turns up within at yd of his aim; a blitzer within blitz yd is taken first (the FB gets the old man)
  cut: { t: 1.2, toss: 2, past: 3, seal: 0.3 },   // R4: backside cut-off holds until his man is sealed past the center (his head seal yd across, the man not through him) and t s are up with the runner past the A / B gap, or the runner is past yd beyond the LOS; the toss sweep: a flat toss s
  stretch: { move: 3 },   // outside zone: a climber stays on his man until he has moved him this many yd sideways (or the runner is past)
  stand: 0.3,   // a lineman held at a line he may not cross (goal-line climb cap, downfield before a pass) stands still under this many yd/s sideways
  ride: { time: 0.7, slow: 0.3, grab: 0.3, grabTime: 1.5, grabSlow: 0.55, flag: 0.1, past: 3, yds: 10 },   // R5: a beaten blocker rides his man time s (slow on him); grab x (1 - logic) = he grabs instead and hangs on grabTime s (more slow; flag odds per s once the runner is past yd); yds = the penalty
  cap: { ride: 2.5, max: 3 },   // R6: drives stop at ride s, no block lasts past max s
  box: { wide: 2, deep: 7, mid: 0.5, check: [0.25, 0.85] },   // step 2: the box = up to wide yd outside the end man, deep yd off the ball; a man within mid yd of the middle (the Mike) counts half on each side; odds a 2+ free count is checked (weak .. sharp OC)
  fake: { freeze: 0.5, time: 0.55, yd: 1.8 },   // the QB's boot fake: the free men are held freeze s; he carries it out time s, yd toward the backside
  read: { hold: [0.35, 0.8], crash: 0.3, pull: [0.55, 0.95], pistol: 0.5 },   // zone read: the key sits hold s (slow .. fast QB); crashes on the back crash x (1.3 - 0.6 DC); the QB reads it and pulls pull (awareness); pistol inside zone is a read this share
  kick: { push: 1.6, wrong: 0.22, wrongHold: 0.35, squeeze: 0.8 },   // kick-out / log drive yd/s, wrong-arm odds, s the spilled block lasts, a force man this far inside the hole = squeezed (log him)
  stalk: { x: 5, z: 4, gun: 3, rel: 10, push: 0.8, hips: 2 },   // stem yd (X on the line, Z / slot off it, shotgun / pistol), release once the runner is rel yd past him or his DB turns and runs (hips yd/s), wall drive yd/s
  lead: { show: 1.5, first: 5, down: 0.5 },   // FB / near back: a backer within show yd of the hole, coming downhill at down yd/s or faster, shows; else the nearest unblocked man within first yd of it
  lane: { insideZone: 1.2, duo: 0.5, goalLine: 1.5, power: 1.5, counter: 1.5, trap: 0.8, draw: 0.5, step: 0.7, stretch: [[-2, 2.4], [0.5, 5.5], [10, 8.5]] },   // the back's aiming point (x SPLITS.ol off the middle: IZ = the playside guard's outside hip, power / counter / the goal-line dive = B gap, trap = just inside the trapped man, iso / draw = A gap); step = counter step yd
  toss: { t: 0.34, pro: 0.32, pin: 0.46 },   // the toss sweep leaves the QB's hands this many s after the snap (pro set: pro; pin = the pin & pull's catch-and-flip in the gun, never before the snap is in)
  // pin & pull (shotgun, to the offset back's side). w = call weight (x the outside-run share); min5 = never inside this many yd of the goal line;
  // wide = the end this many yd outside the pin man is reached instead of pinned (reachLoss s off that block); out = the back's aiming point, yd outside the pin;
  // inside = puller 2 turns up this many yd inside it; sq = a force man this many yd inside the aiming point (and not upfield) has squeezed: log him;
  // speed = the back's patience speed until the read (x his top), hip / hipSlow = out ahead of puller 1's outside hip by this many yd: x hipSlow more; ease = how fast that share changes (/s); read = yd from puller 1's block
  // where he decides; numbers = a bounce turns up this many yd in from the sideline; bend = a cutback goes this many yd inside puller 2;
  // crack = [range yd, depth yd] of a safety / backer walked down inside the receiver; patience = s after the catch a sprint counts as impatient;
  // fit = call weight x: tight end on that side, the box loaded up after runs (tight), an end lined up wide, a blitz look; sim = simulated plays: loss / 10+ gain share
  pin: { w: 0.5, min5: 5, wide: 1.2, reachLoss: 0.25, out: 2, inside: 1, sq: 0.5, speed: 0.85, hip: 0.5, hipSlow: 0.85, ease: 1.2, read: 3, numbers: 9, bend: 1, crack: [8, 5], patience: 1,
         fit: { te: 1.4, tight: 1.5, wideEnd: 0.3, blitz: 0.4 }, sim: { loss: 0.2, big: 0.13 } },
  draw: 0.9,       // a handoff after this long in a pass set = a draw
  scramble: 2.5,   // a QB scramble out of a pass set: the line lets go and climbs after s
  downfield: 1,    // yd a lineman may release before a pass is thrown (RPO)
};
// [block, target, next]: base / post / down / reach / cut (cut-off) / ride / wash on a down lineman; combo = with the post man, then climb to next;
// peel = the center's base block, peeling to next; climb / hook; release = leave the read key, go to next; pullKick / pullWrap / pullTrap /
// pullLead = pulls; lead = FB first color (next = preferred); kick = FB kick-out. FORCE = Sam (or the box safety in his place), EDGE = first man outside
const RBP_PLAYS = {
  insideZone: { BT: ['cut', 'WDE', 'WILL'], BG: ['combo', 'NT', 'WILL'], C: ['post', 'NT'], PG: ['post', 'T3'], PT: ['combo', 'T3', 'MIKE'], TE: ['base', 'SDE', 'SS'], TE2: ['base', 'WDE'], FB: ['lead', 'MIKE'] },
  zoneRead:   { BT: ['release', 'WDE', 'WILL'], BG: ['combo', 'NT', 'MIKE'], C: ['post', 'NT'], PG: ['post', 'T3'], PT: ['combo', 'T3', 'SS'], TE: ['base', 'SDE', 'SS'], TE2: ['base', 'WDE'], FB: ['lead', 'MIKE'] },
  outsideZone:{ BT: ['cut', 'WDE', 'WILL'], BG: ['climb', 'WILL'], C: ['reach', 'NT'], PG: ['combo', 'T3', 'MIKE'], PT: ['reach', 'T3'], TE: ['reach', 'SDE', 'SS'], TE2: ['base', 'WDE'], FB: ['lead', 'SAM'] },
  duo:        { BT: ['cut', 'WDE', 'WILL'], BG: ['combo', 'NT', 'WILL'], C: ['post', 'NT'], PG: ['base', 'T3'], PT: ['base', 'SDE'], TE: ['hook', 'SAM'], TE2: ['base', 'WDE'], FB: ['lead', 'MIKE'] },
  power:      { BT: ['cut', 'WDE', 'WILL'], BG: ['pullKick', 'FORCE', 'SS'], C: ['peel', 'NT', 'WILL'], PG: ['post', 'T3'], PT: ['combo', 'T3', 'MIKE'], TE: ['down', 'SDE', 'SS'], TE2: ['base', 'WDE'], FB: ['lead', 'MIKE'] },
  counter:    { BG: ['pullKick', 'FORCE', 'FS'], BT: ['pullWrap', 'MIKE', 'WILL'], C: ['base', 'NT'], PG: ['post', 'T3'], PT: ['combo', 'T3', 'WILL'], TE: ['down', 'SDE', 'SS'], TE2: ['base', 'WDE'], FB: ['lead', 'MIKE'] },
  trap:       { BT: ['cut', 'WDE', 'WILL'], BG: ['pullTrap', 'T3', 'SS'], C: ['base', 'NT'], PG: ['climb', 'MIKE'], PT: ['base', 'SDE'], TE: ['hook', 'SAM'], TE2: ['base', 'WDE'], FB: ['lead', 'WILL'] },
  sweep:      { BT: ['cut', 'WDE', 'WILL'], BG: ['pullLead', 'EDGE'], C: ['reach', 'NT'], PG: ['climb', 'MIKE'], PT: ['reach', 'T3'], TE: ['reach', 'SDE'], TE2: ['base', 'WDE'], FB: ['kick', 'FORCE'] },
  goalLine:   { BT: ['cut', 'WDE', 'WILL'], BG: ['combo', 'NT', 'MIKE'], C: ['post', 'NT'], PG: ['post', 'T3'], PT: ['combo', 'T3', 'SAM'], TE: ['base', 'SDE'], TE2: ['base', 'WDE'], FB: ['lead', 'MIKE'] },
  // (goalLine = the GOAL LINE formation's dive only; never three on one man: C + BG double the nose, BT cuts off the backside end, or climbs to WILL when TE2 has him: rbpApply)
  draw:       { BT: ['ride', 'WDE'], BG: ['wash', 'NT'], C: ['wash', 'NT'], PG: ['wash', 'T3'], PT: ['ride', 'SDE'], TE: ['base', 'SDE'], TE2: ['base', 'WDE'] },
  // pin & pull: the base look only (vs a 4-3 with a tight end). rbpPinPlan re-reads the front every snap: covered = pin (down) or reach, uncovered = pull (two at most)
  pinPull:    { BT: ['cut', 'WDE', 'WILL'], BG: ['climb', 'WILL'], C: ['down', 'NT'], PG: ['down', 'T3'], PT: ['pullKick', 'FORCE', 'SS'], TE: ['down', 'SDE'], TE2: ['base', 'WDE'], FB: ['kick', 'FORCE'] },
};
// pin & pull (RBP.pin): the call, the lane, who pins / reaches / pulls, the crack, the back's read
const rbpPinTes = P => recs.filter(r => r.isTE && !r.fb && P(r) > 0 && Math.abs(r.y - MID) < (SPLITS.te + 2) * YD);
// may it be called? Shotgun (not the pistol), the back offset beside the QB, not inside the 5, never in the tutorial / 1v1 (liveRunCall is off there)
const rbpPinOK = () => !tut && shotgun && liveForm === 'SHOTGUN' && !rb.split && Math.abs(rb.y - MID) > 0.5 * YD && patMode === null && FIELD - los > RBP.pin.min5 * YL && ols.length === 5;
// call weight from the look (the defense isn't lined up yet when the play is called: its call, the end's usual split and the run streak stand in; rbpPinCheck reads the real front at the snap)
function rbpPinFit() {
  const s = rb.side || 1, P = p => (p.y - MID) * s, F = RBP.pin.fit, tes = rbpPinTes(P), end = Math.max(...ols.map(P), ...tes.map(P));
  let k = tes.length ? F.te : 1;
  if (SPLITS.de * YD > end + RBP.pin.wide * YD) k *= F.wideEnd;   // (their end lines up wide of the last blocker: hard to pin)
  if (covBlitz(coverage) || coverage === COVER_0) k *= F.blitz;   // (pressure off the edge gets there before the pullers)
  else k *= 1 + (F.tight - 1) * Math.min(1, runHeat() / RUN_STREAK.max);   // (the box loaded up after run on run: get outside it)
  return k;
}
// the back's path: flat toward the sideline, bending up to RBP.pin.out yd outside the pin (the play-side tight end, else the tackle)
function rbpPinLane(L) {
  const s = rb.side || 1, P = p => (p.y - MID) * s, pin = Math.max(...ols.map(P), ...rbpPinTes(P).map(P)) / YD, a = pin + RBP.pin.out;
  const d = Math.min(-2, (rb.x - los) / YL), w0 = Math.abs(rb.y - MID) / YD;
  return [L(d * 0.8, Math.max(w0 + 1, a - 2.5)), L(-1.2, a), L(1.5, a + 0.5), L(10, a + 1)];
}
// who does what: the end is pinned by the tight end (the tackle with none), or reached when he's too wide. Then, outside in, each play-side lineman and the center:
// a man in his inside gap = pin (down), on him / shaded outside = reach, uncovered = pull (two at most; a third climbs). Backside: cut off, like the stretch
function rbpPinPlan(R) {
  const P = R.P, F = RBP.pin, gap = SPLITS.ol * YD, plan = { BT: ['cut', 'WDE', 'WILL'], TE2: ['base', 'WDE'], FB: ['kick', 'FORCE'] }, used = new Set(), pull = [];
  const dls = dl.filter(d => !d.dropZone && !d.action), end = R.TE || R.PT;
  if (R.WDE) used.add(R.WDE);
  if (R.SDE) { plan[R.TE ? 'TE' : 'PT'] = [P(R.SDE) > P(end) + F.wide * YD ? 'reach' : 'down', R.SDE]; used.add(R.SDE); }
  else if (R.TE) plan.TE = ['hook', 'SAM'];
  for (const role of R.TE || !R.SDE ? ['PT', 'PG', 'C'] : ['PG', 'C']) {
    const b = R[role], free = dls.filter(d => !used.has(d));
    const ins = free.filter(d => P(d) < P(b) - 0.15 * YD && P(d) > P(b) - 0.85 * gap).sort((p, q) => P(q) - P(p))[0];
    const d = ins || free.filter(d => P(d) >= P(b) - 0.15 * YD && P(d) < P(b) + 0.6 * gap)[0];
    if (d) { used.add(d); plan[role] = [ins ? 'down' : 'reach', d]; }
    else if (pull.length < 2) pull.push(role);
    else plan[role] = ['climb', 'MIKE'];
  }
  // a play-side lineman nobody has: the nearest puller stays in and reaches him instead
  for (const d of dls.filter(x => !used.has(x) && P(x) > -0.2 * gap)) {
    const role = [...pull].sort((p, q) => Math.abs(P(R[p]) - P(d)) - Math.abs(P(R[q]) - P(d)))[0];
    if (!role) break;
    pull.splice(pull.indexOf(role), 1); used.add(d); plan[role] = ['reach', d];
  }
  const bs = dls.find(d => !used.has(d));   // (a backside tackle left over: the backside guard cuts him off, else he climbs)
  plan.BG = bs ? ['cut', bs, 'WILL'] : ['climb', 'WILL'];
  if (R.TE2) { plan.BT = ['climb', 'WILL']; if (!bs) plan.BG = ['climb', 'MIKE']; }   // (the backside tight end has that end)
  pull.sort((p, q) => P(R[q]) - P(R[p]));   // (the outside one leads)
  if (pull[0]) plan[pull[0]] = ['pullKick', 'FORCE', 'SS'];   // puller 1: the force. Kick him out if he's wide / upfield, log him if he squeezed (rbpTick)
  if (pull[1]) plan[pull[1]] = ['pullWrap', 'MIKE', 'WILL'];   // puller 2: turns up inside puller 1 onto the first backer coming inside-out
  return { plan, pull };
}
// at the snap: more men outside the pin than pullers + receivers (+ the fullback), nobody free to pull, the end out too wide or a blitz off that edge = the coordinator
// checks out of it (his usual odds) into the inside zone
function rbpPinCheck(R) {
  const P = R.P, F = RBP.pin, end = R.TE || R.PT, { pull } = rbpPinPlan(R);
  const out = back7.filter(d => P(d) > P(end) + 0.3 * YD && d.x - los <= RBP.box.deep * YL && !d.action).length;
  const have = pull.length + R.wrs.filter(w => P(w) > P(end)).length + (R.FB ? 1 : 0);
  const wideEnd = !!R.SDE && P(R.SDE) > P(end) + (F.wide + 1) * YD, edge = back7.some(d => d.blitz && P(d) > P(end) - YD);
  if (pull.length && (!(out > have || wideEnd || edge) || Math.random() >= lerpOc(RBP.box.check))) return false;
  const L = (dx, dy) => [los + dx * YL, clampRouteY(MID + dy * YD * R.s)];
  rb.scheme = 'insideZone'; rb.runType = 'inside'; rb.runLane = rbpLane('insideZone', L);
  rb.routeName = `Inside run ${R.s > 0 ? 'bottom' : 'top'} (${SCHEMES.insideZone.name})`;
  popup(qb, 'CHECK!', '#7fe3ff');
  return true;
}
// the play-side receiver cracks a safety / backer walked down inside him (then puller 1 takes the corner); else he stalks the corner like any run. Also sets up the read (rbp.pp)
function rbpPinSetup(R, tgt) {
  const P = R.P, end = R.TE || R.PT, [rng, deep] = RBP.pin.crack;
  const p1 = ols.find(o => o.rbp && o.rbp.kind === 'pullKick') || null, p2 = ols.find(o => o.rbp && o.rbp.kind === 'pullWrap') || null;
  rbp.pp = { aim: P(end) + RBP.pin.out * YD, p1, p2, ty: P(R.PT), read: null };
  const eb = end.rbp;
  if (R.SDE && eb && eb.kind === 'reach' && eb.t === R.SDE) R.SDE.rblAdj = (R.SDE.rblAdj || 0) - RBP.pin.reachLoss;   // (a reach on a wide end holds less than a pin)
  const w = R.wrs.filter(r => P(r) > P(end) + YD && r.rbp && r.rbp.kind === 'stalk').sort((p, q) => P(q) - P(p))[0];
  if (!w) return;
  const ok = d => !!d && d.role !== 'CB' && !d.action && P(d) < P(w) - YD && P(d) > P(end) - 0.5 * YD && d.x - los < deep * YL && dist(d, w) < rng * YD;
  const f = rbpWho('FORCE'), m = ok(f) ? f : back7.filter(ok).sort((p, q) => dist(p, w) - dist(q, w))[0];
  if (!m) return;
  const corner = w.rbp.t;
  w.rbp = { kind: 'stalk', t: m, stem: w.x, ps: true, sw: true, crack: true }; w.assign = m; tgt.add(m);
  if (p1 && corner) { p1.rbp.t = corner; p1.assign = corner; tgt.add(corner); }
}
// the back's patience before the read, as a share of his top speed: RBP.pin.speed on his play art, x hipSlow while he is out ahead of puller 1's outside hip.
// Eased both ways (ease /s), and the same number before and after the catch, so his speed never jumps
function rbpPinK(c, dt) {
  if (!rbpLive() || rbp.play !== 'pinPull' || c !== rb || !rbp.pp) return 1;
  const pp = rbp.pp, F = RBP.pin, p1 = pp.p1, P = rbp.R.P;
  let want = 1;
  if (!pp.read && c.lane && c.lane[c.laneLeg || 0]) want = F.speed * (p1 && p1.rbp && p1.rbp.pull && !p1.rbp.mode && P(c) > P(p1) + F.hip * YD ? F.hipSlow : 1);
  pp.k = pp.k == null ? want : pp.k + Math.max(-F.ease * dt, Math.min(F.ease * dt, want - pp.k));
  return pp.k;
}
// the back's one read, about RBP.pin.read yd from puller 1's block (computer carriers; yours keeps his play art, the patience speed just ends there):
// the force kicked out = BANG, cut up inside him; logged = BOUNCE, stay outside and turn up at the numbers; the pin lost or a man in the backfield = BEND,
// plant and cut back behind puller 2 (never before he's past the tackle's original spot). Full speed from the cut on
function rbpPinRead(c) {
  const pp = rbp.pp;
  if (!pp || pp.read || c !== rb || !c.hasBall || c.awaiting) return;
  const R = rbp.R, s = R.s, P = R.P, F = RBP.pin, p1 = pp.p1, a1 = p1 && p1.rbp, t1 = a1 && a1.t;
  if (!c.lane || !c.lane[c.laneLeg]) { pp.read = 'off'; return; }   // (off the play art: you're steering, or it's run out. Every back still on it reads: computer backs, Career teammates, yours until you steer)
  const lost = !!R.SDE && !R.SDE.action && R.SDE.shed && !R.SDE.sealed && P(R.SDE) > P(c) - 3 * YD;
  const back = [...dl, ...back7].some(d => !d.action && !d.engaged && !(d.blockers && d.blockers.length) && d.x < los - 0.5 * YL && P(d) > P(c) && dist(d, c) < 4 * YD);
  const near = (!!t1 && dist(c, t1) < F.read * YD) || (!!a1 && !!a1.mode && dist(c, p1) < (F.read + 1) * YD) || c.x > los - 1.3 * YL;
  if (!near && !lost && !back) return;
  let call = lost || back ? 'bend' : a1 && a1.mode ? (a1.mode === 'log' ? 'bounce' : 'bang') : t1 && P(t1) < pp.aim - F.sq * YD ? 'bounce' : 'bang';
  if (call === 'bend' && P(c) < pp.ty) { if (!near) return; call = 'bang'; }   // (no cutback before the tackle's spot)
  pp.read = call;
  const Y = p => clampRouteY(MID + s * p), x1 = Math.max(c.x + 0.5 * YD, los + 0.5 * YL);
  if (call === 'bang') { const y = Y(t1 ? Math.max(pp.aim - 2 * YD, P(t1) - 1.6 * YD) : pp.aim - YD); c.lane = [[x1, y], [los + 10 * YL, y]]; }
  else if (call === 'bounce') { const y = Y(Math.max(FW / 2 - F.numbers * YD, P(c) + YD, t1 ? P(t1) + 2 * YD : 0)); c.lane = [[Math.max(c.x + YD, los - 0.5 * YL), y], [los + 12 * YL, y]]; }
  else { const y = Y(pp.p2 ? P(pp.p2) - F.bend * YD : pp.ty - YD); c.lane = [[x1, y], [los + 10 * YL, y]]; noteBreak(c, 'plant'); }
  c.laneLeg = 0;
}
// the back's read on every other called run (RB_READ): the scheme's man, read off the blocks as they stand (no new roll), ONE decision, then findHole past it.
// Computer backs and yours until you steer (a movement key drops the lane and the read with it). Pin & pull keeps rbpPinRead
const rbFree = d => !!d && !d.action && (!!d.shed || (!d.engaged && !(d.blockers && d.blockers.length)));   // (a down lineman's block = d.engaged; the back seven's = d.blockers)
function rbBlk(d) {   // the man blocking him (null = nobody we can name)
  if (d.blockers && d.blockers.length) return d.blockers[0];
  for (let i = 0; i < ols.length; i++) if (ols[i].engaged && ols[i].assign === d) return ols[i];
  for (let i = 0; i < recs.length; i++) if (recs[i].engaged && recs[i].assign === d) return recs[i];
  return null;
}
const rbAwrZ = c => diffAwrZ(c, rz(c, 'awr'));   // (CPU / PLAYER AWARENESS sliders by side)
function rbEmpty(yP, R) {   // no free defender within RB_READ.empty yd of that spot just past the line
  const x = los + YL, y = MID + R.s * yP, r = RB_READ.empty * YD;
  for (let i = 0; i < dl.length; i++) if (rbFree(dl[i]) && Math.hypot(dl[i].x - x, dl[i].y - y) < r) return false;
  for (let i = 0; i < back7.length; i++) if (rbFree(back7[i]) && Math.hypot(back7[i].x - x, back7[i].y - y) < r) return false;
  return true;
}
// yd of room in the lane at yP (play-side frame) from the back to deep yd past the line: the nearest free defender across, or a blocked one standing in it
function rbRoom(c, yP, R) {
  const x1 = los + RB_READ.deep * YL; let r = 9 * YD;
  for (let i = 0; i < dl.length + back7.length; i++) {
    const d = i < dl.length ? dl[i] : back7[i - dl.length];
    if (d.action === 'down' || d.x < c.x || d.x > x1) continue;
    const lat = Math.abs(R.P(d) - yP);
    if ((rbFree(d) || lat < 0.8 * YD) && lat < r) r = lat;
  }
  return r;
}
// the scheme read keys one man; awareness may blur a close call, never this one: a lane with a man in it gives way to a wide-open lane within reach
function rbObvious(c, y, aim, gap, R) {
  const G = RB_READ;
  if (rbRoom(c, y, R) >= G.plug * YD) return y;
  let best = y, bestD = Infinity;
  for (let k = -G.reach; k <= G.reach; k++) {   // (the open lane nearest the one he read)
    const yk = aim + k * gap;
    if (Math.abs(yk - R.P(c)) > G.reach * gap || Math.abs(clampRouteY(MID + R.s * yk) - (MID + R.s * yk)) > 0.5 * YD) continue;
    if (Math.abs(yk - y) < bestD && rbRoom(c, yk, R) >= G.empty * YD) { bestD = Math.abs(yk - y); best = yk; }
  }
  return best;
}
// share of his top speed before the read: the scheme's tempo, eased both ways; 1 once he has cut
function rbReadK(c, dt) {
  if (!rbpLive() || c !== rb || rbp.play === 'pinPull' || rbp.rd === 'off') return 1;
  const want = !rbp.rd && c.lane && c.lane[c.laneLeg] ? RB_READ.tempo[rbp.play] ?? 1 : 1;
  rbp.rk = rbp.rk == null ? want : rbp.rk + Math.max(-RB_READ.ease * dt, Math.min(RB_READ.ease * dt, want - rbp.rk));
  return rbp.rk;
}
function rbRead(c) {
  if (rbp.play === 'pinPull') return rbpPinRead(c);
  if (rbp.rd || c !== rb || !c.hasBall || c.awaiting) return;
  const G = RB_READ, sch = rbp.play, R = rbp.R, P = R.P, press = G.press[sch] || 0;
  if (!c.lane || !c.lane[c.laneLeg]) { rbp.rd = 'off'; return; }   // (you're steering, or the art has run out)
  if (!press) { rbp.rd = 'hit'; return; }   // (goal line: hit the called gap, no cutback)
  const z = rbAwrZ(c);
  if (c.x < los - press * Math.max(G.lo, Math.min(G.hi, 1 + G.awrK * z)) * YL) return;   // (still pressing the aiming point)
  const gap = G.gap * SPLITS.ol * YD, aim = (rbp.holeY - MID) * R.s;
  let y = aim, call = 'bang';
  if (sch === 'insideZone' || sch === 'zoneRead') {   // the first down lineman playside, then the next one inside
    const m = R.T3, n = R.NT;
    if (rbFree(m) && Math.abs(P(m) - aim) < 2 * gap) { if (rbFree(n)) { call = 'cut'; y = -gap; } else { call = 'bend'; y = aim - gap; } }
  } else if (sch === 'outsideZone') {   // the end man: reached = bounce, widens = bang inside him, penetration = bend back
    const m = R.SDE, f = rbpWho('FORCE');
    if (m && rbFree(m) && m.x < los - 0.3 * YL) { call = 'bend'; y = aim - gap; }
    else if (m && !rbFree(m) && rbBlk(m) && P(rbBlk(m)) > P(m) - 0.2 * YD && !(rbFree(f) && P(f) > P(m))) { call = 'bounce'; y = P(m) + 2 * YD; }   // (never outside with the edge unblocked)
    else if (m && P(m) > aim + YD) y = P(m) - 1.5 * YD;
  } else if (sch === 'duo') {   // the Mike: press the double, go opposite the way he fills
    const M = R.MIKE;
    if (M) { call = 'duo'; y = P(M) + (M.vy || 0) * R.s * 0.4 >= aim ? aim - gap : aim + 0.6 * gap; }
  } else if (sch === 'power' || sch === 'counter' || sch === 'trap') {   // inside the kick-out / trapped man, tight off the puller's hip
    const a = R.BG && R.BG.rbp, K = (a && a.t && typeof a.t === 'object') ? a.t : rbpWho(sch === 'trap' ? 'T3' : 'FORCE');
    if (K) { call = 'kick'; y = Math.max(aim - gap, Math.min(aim + gap, P(K) - 1.2 * YD)); }
  } else if (sch === 'sweep') {   // the force: sealed inside = outside, kicked out / free = cut up inside him
    const F = rbpWho('FORCE');
    if (F) { const bk = rbFree(F) ? null : rbBlk(F), sealed = !!bk && P(bk) > P(F); call = sealed ? 'out' : 'in'; y = sealed ? P(F) + 2.5 * YD : P(F) - 1.5 * YD; }
  } else if (sch === 'draw') {   // the widest lane the rush left
    const o = [R.BT, R.BG, R.C, R.PG, R.PT]; let best = -1;
    for (let i = 0; i + 1 < o.length; i++) {
      if (!o[i] || !o[i + 1]) continue;
      const gy = (P(o[i]) + P(o[i + 1])) / 2; let room = 9 * YD;
      for (let j = 0; j < dl.length; j++) if (dl[j].x < los + 2 * YL) room = Math.min(room, Math.abs(P(dl[j]) - gy));
      if (room > best) { best = room; y = gy; }
    }
    call = 'lane';
  }
  if (z < G.wrongZ && ((runPid * 2654435761) >>> 0) % 1000 < 1000 * G.wrong * Math.min(1, G.wrongZ - z)) y = call === 'bang' ? aim - gap : aim;   // (a very poor back misreads now and then: hashed per play)
  if (y < aim - gap && !rbEmpty(y, R)) y = aim - gap;   // (one gap of cutback unless the lane is empty)
  y = rbObvious(c, y, aim, gap, R);
  for (let k = 0; k < 2; k++) for (let i = 0; i < ols.length + R.tes.length; i++) {   // (never into a blocker's back: off his near hip, the side toward the aim)
    const b = i < ols.length ? ols[i] : R.tes[i - ols.length];
    if (b.engaged && b.x > c.x && b.x < los + 2 * YL && Math.abs(P(b) - y) < 0.9 * YD) y = P(b) + (y <= P(b) ? -1 : 1) * YD;
  }
  rbp.rd = call;
  const back = y < aim - 0.5 * gap, Y = clampRouteY(MID + R.s * y), x1 = back ? Math.max(c.x + 0.3 * YD, Math.min(c.x + 0.8 * YD, los - 0.6 * YL)) : Math.max(c.x + 0.8 * YD, los + 0.5 * YL);   // (never backward; a cutback crosses behind the line's backs, then turns up)
  c.lane = [[x1, Y], [los + 10 * YL, Y]]; c.laneLeg = 0;
  if (Math.abs(y - P(c)) > 0.5 * gap) noteBreak(c, 'plant');
}
let rbp = null, rbpPen = null;   // this run's plan; a holding flag waiting for the whistle
const rbpLive = () => !!rbp && rbp.pid === runPid && isRunPlay;
const rbpOL = b => ols.includes(b) || (rbpLive() && rbp.helpers.includes(b));   // linemen + tight ends on a down lineman
const rbpBall = () => runner === rb || (rbpLive() && runner === qb);   // (a zone-read keep is still the run)
function rbpLane(sch, L) {   // the back's aiming point on an inside run (the counter step first on counter)
  if (tut) return [L(-1.5, 1), L(2, 1.4), L(10, 1.4)];
  const k = (RBP.lane[sch === 'duo' && liveForm === 'GOAL LINE' ? 'goalLine' : sch] ?? RBP.lane.insideZone) * SPLITS.ol, pts = [L(-1.5, k * 0.75), L(2, k), L(10, k)];
  if (sch === 'counter') pts.unshift(L(-2.2, -RBP.lane.step));
  return pts;
}
function rbpRoles() {
  const s = rb.runSide || 1, P = p => (p.y - MID) * s, by = a => [...a].sort((p, q) => P(p) - P(q));
  const o = by(ols), de = by(dl.filter(d => d.role === 'DE')), dts = by(dl.filter(d => d.role !== 'DE'));
  const R = { s, P, BT: o[0], BG: o[1], C: o[2], PG: o[3], PT: o[4] };
  R.WDE = de.find(d => P(d) < 0) || null; R.SDE = [...de].reverse().find(d => P(d) >= 0) || null;
  R.T3 = dts.length ? dts[dts.length - 1] : null; R.NT = dts.length > 1 ? dts[0] : null;
  const ob = by([lbW, lbS].filter(d => !d.out));
  R.MIKE = lbM.out ? null : lbM; R.WILL = ob[0] || null; R.SAM = ob[1] || null;
  const ss = [sT, sB].filter(d => !d.out).sort((a, b) => a.x - b.x);   // (the safety nearer the ball is the box safety)
  R.SS = ss[0] || null; R.FS = ss[1] || null;
  R.tes = recs.filter(r => r.isTE && !r.fb && Math.abs(r.y - MID) < (SPLITS.te + 2) * YD);
  R.TE = R.tes.filter(r => P(r) > 0).sort((a, b) => P(a) - P(b))[0] || null;
  R.TE2 = R.tes.filter(r => P(r) <= 0).sort((a, b) => P(b) - P(a))[0] || null;
  R.FB = recs.find(r => r.fb && Math.abs(r.y - MID) < 5 * YD && r.x < los) || null;
  R.wrs = recs.filter(r => r !== R.TE && r !== R.TE2 && r !== R.FB);
  const edge = Math.max(...ols.map(p => Math.abs(p.y - MID)), ...R.tes.map(p => Math.abs(p.y - MID)));
  R.box = [...dl.filter(d => !d.dropZone), ...back7].filter(d => Math.abs(d.y - MID) <= edge + RBP.box.wide * YD && d.x - los <= RBP.box.deep * YL);
  return R;
}
// step 2: free = box defenders on the play side (a man on the middle = half on each side, like the center) - (half the center + guard + tackle + tight ends + lead back there). 2+ free: check to the other side, or to zone
function rbpCheck(R) {
  if (rb.scheme === 'pinPull') return oo && pdrDrill() && pdrDrill().runType === 'outside' ? false : rbpPinCheck(R);   // (an outside run drill stays outside)
  const P = R.P, mid = RBP.box.mid * YD, free = k => R.box.reduce((n, d) => n + (P(d) * k > mid ? 1 : P(d) * k < -mid ? 0 : 0.5), 0) - (2.5 + R.tes.filter(t => P(t) * k > 0).length + (R.FB ? 1 : 0));
  const ps = free(1), bs = free(-1);
  if (ps < 2 || Math.random() >= lerpOc(RBP.box.check)) return false;
  if (bs < ps) { rb.runSide = -(rb.runSide || 1); rb.runLane = rb.runLane.map(([x, y]) => [x, 2 * MID - y]); rb.routeName = (rb.routeName || '').replace(/top|bottom/, m => m === 'top' ? 'bottom' : 'top'); }
  else if (SCHEMES[rb.scheme] && SCHEMES[rb.scheme].pull && rb.runType === 'inside') rb.scheme = 'insideZone';
  else return false;
  popup(qb, 'CHECK!', '#7fe3ff');
  return true;
}
function rbpStart(draw, swing) {
  rbp = null; rbpPen = null;
  if (tut || kickoffPlay || swing || ols.length < 5 || dl.length < 2 || rb.split || !rb.runSide || !rb.runLane) return;
  let R = rbpRoles();
  rbp = { pid: runPid, t0: clock, R, draw, gl: FIELD - los <= RBP.gl.yd * YL, combos: [], helpers: [], free: [], leads: [], fakeT: 0, key: null, crash: false, read: false };
  if (draw) {   // a handoff after a pass set: the draw (the line rides the rush where it's going, the back hits the A gap)
    rb.scheme = 'draw'; rb.runType = 'inside';
    const y = MID + R.s * RBP.lane.draw * SPLITS.ol * YD;
    rb.runLane = [[Math.min(rb.x, los - 1.2 * YL), y], [los + 2 * YL, y], [los + 10 * YL, y]];
  } else if (clock < 0.6 && !pcrGameOn() && rbpCheck(R)) rbp.R = R = rbpRoles();   // (a Career checked once at the call: pcrArtTick)
  const sch = rb.scheme;
  rbp.play = draw ? 'draw' : sch === 'insideZone' && shotgun && (liveForm !== 'PISTOL' || Math.random() < RBP.read.pistol) ? 'zoneRead'
    : sch === 'duo' && liveForm === 'GOAL LINE' ? 'goalLine' : RBP_PLAYS[sch] ? sch : 'insideZone';
  rbp.trig = (liveForm === 'PISTOL' ? RBP.combo.pistol : RBP.combo.t) + (liveForm === 'PRO SET' ? RBP.combo.proSet : 0);
  rbp.holeY = rb.runLane[rb.runLane.length - 1][1];
}
function rbpWho(k) {   // a name -> the man (light box: a missing backer's job goes to the next one in the box, then a safety)
  if (!k || !rbp) return null;
  if (typeof k === 'object') return k;   // (pin & pull names its men directly)
  const R = rbp.R, inBox = d => !!d && R.box.includes(d) && !d.blitz;
  if (k === 'FORCE') {   // the force: the first man outside the end blocker near the line (the Sam, or the safety who walked down in his place)
    const end = R.TE || R.PT, ey = end.y, f = back7.filter(d => d.role !== 'CB' && R.P(d) > R.P(end) - YD && d.x - los < RBP.box.deep * YL)
      .sort((p, q) => Math.hypot(p.x - los, p.y - ey) - Math.hypot(q.x - los, q.y - ey))[0];
    return f || R.SAM || R.SS;
  }
  if (k === 'EDGE') return null;
  const p = R[k];
  if (k === 'WDE' || k === 'NT' || k === 'T3' || k === 'SDE' || k === 'SS' || k === 'FS') return p || null;
  return inBox(p) ? p : [R.MIKE, R.WILL, R.SAM].find(inBox) || R.SS || null;
}
const rbpTaken = (d, b) => [...ols, ...recs, ...rbL()].some(o => o !== b && o !== runner && o.assign === d);
function rbpClimbTo(k, b) {   // the climber's man: the named backer if he's there and free, else the nearest other one (no backers left: a safety)
  const R = rbp.R, ok = d => !!d && !d.action && !d.hasBall && !rbpTaken(d, b) && dist(d, b) < RBP.hold.far * YD;
  const n = rbpWho(k);
  return ok(n) ? n : [R.MIKE, R.WILL, R.SAM, R.SS, R.FS].filter(ok).sort((p, q) => dist(p, b) - dist(q, b))[0] || null;
}
function rbpChaser(b) {   // the nearest defender within RBP.hold.chase yd still in the play
  const c = runner;
  return [...dl, ...back7].filter(x => !x.action && !x.hasBall && x !== b.assign && !rbpTaken(x, b) && dist(x, b) < RBP.hold.chase * YD && (!c || x.x > c.x - 2 * YD))
    .sort((p, q) => dist(p, b) - dist(q, b))[0] || null;
}
function rbpNextOf(b) {   // after a block: the named next level, else the nearest chaser within 3 yd (no extra credit for holding a man the runner is past)
  const a = b.rbp;
  let n = a && a.next ? rbpWho(a.next) : null;
  if (n && (n.action || n.hasBall || (dl.includes(n) && n.shed) || dist(n, b) > RBP.hold.far * YD || rbpTaken(n, b))) n = null;
  n = n || rbpChaser(b);
  if (a) { a.t = n; a.rel = !n; a.next = null; a.pull = false; a.kind = n ? 'climb' : a.kind; }
  return n;
}
function rbpLetGo(r, bs) {   // a block that's done: his man is sealed (slowed, not freed to chase), the blockers are loose
  for (const b of bs) { b.assign = null; b.lockedTo = null; b.engaged = false; }
  r.sealed = true; r.shed = true; r.freedAt = clock; r.slow = Math.max(r.slow || 0, CLIMB.slow); r.engaged = false;
}
function rbpApply() {
  if (!rbpLive()) return;
  const R = rbp.R, s = R.s, P = R.P, plan = rbp.play === 'pinPull' ? rbpPinPlan(R).plan : { ...RBP_PLAYS[rbp.play] }, tgt = new Set();
  if (rbp.play === 'insideZone' && R.TE2) { plan.BT = ['climb', 'WILL']; plan.BG = ['post', 'NT']; }   // 12 personnel: TE-L takes WDE, LT scoops to WILL, LG posts with C
  if (rbp.play === 'goalLine' && R.TE2) plan.BT = ['climb', 'WILL'];   // (TE2 has the backside end: the tackle climbs to WILL)
  if (!R.FB && plan.FB && plan.FB[0] === 'kick' && plan.BG && plan.BG[0] === 'pullLead') plan.BG = ['pullKick', 'FORCE', 'SS'];   // (no fullback to kick out the force: the pulling guard does)
  if (!R.TE && plan.TE && plan.TE[1] === 'SDE' && plan.PT) {   // no tight end on the play side: the tackle takes the end (his block), the guard has the 3-tech alone
    plan.PT = [...plan.TE];
    const zone = rbp.play === 'outsideZone' || rbp.play === 'sweep';
    if (!Object.values(plan).some(e => e && e !== plan.PG && e[1] === 'T3')) plan.PG = [zone ? 'reach' : 'base', 'T3'];
    else if (plan.PG && plan.PG[0] === 'post') plan.PG = ['base', 'T3'];
  }
  for (const role of ['BT', 'BG', 'C', 'PG', 'PT', 'TE', 'TE2', 'FB']) {
    const b = R[role], e = plan[role];
    if (!b || !e) continue;
    const [kind, tk, nk] = e, t = rbpWho(tk);
    const a = b.rbp = { kind, t, next: nk || null, role };
    if (ols.includes(b)) { b.lockedTo = null; b.pulling = a.pull = kind.startsWith('pull'); }
    else if (b.rbl == null) b.rbl = blockLogic(b, 'str');
    if (kind === 'release') { a.t = rbpWho(nk); a.next = null; rbp.key = t; }   // the read key is left alone on purpose
    else if (kind === 'lead') { a.t = null; a.pref = tk; a.next = null; a.aim = { x: los - 0.3 * YL, y: rbp.play === 'duo' || rbp.play === 'goalLine' ? rbp.holeY : R.PT.y + s * 0.6 * YD }; rbp.leads.push(b); }   // (iso / dive: straight into the hole; else the playside tackle's outside hip)
    else if (kind === 'combo' || kind === 'peel') a.next = null;
    b.assign = a.t || null;
    if (!b.assign) continue;
    tgt.add(b.assign);
    const d = b.assign;
    if (dl.includes(d)) {
      if (!ols.includes(b)) rbp.helpers.push(b);
      // which way he drives him: down / reach / cut-off = inside (on the backside: away from the play), a TE's base = out to HIS sideline (the backside TE: away from the play), draw = where the rusher is going
      const dr = kind === 'down' || kind === 'reach' || kind === 'cut' ? -s : kind === 'base' && !ols.includes(b) ? (Math.sign(b.y - MID) || s) : kind === 'ride' ? (Math.sign(d.y - MID) || s)
        : kind === 'wash' ? (Math.sign(d.vy || 0) || Math.sign(d.y - rbp.holeY) || s) : 0;
      if (dr && !d.rbpDrive) d.rbpDrive = dr;
      if (kind === 'combo' || kind === 'peel') { const L = rbpWho(nk); rbp.combos.push({ b, d, lb: nk, x0: d.x, lp0: L ? P(L) : 0, done: false, peel: kind === 'peel' }); }
    }
  }
  for (const o of ols) o.pulling = !!(o.rbp && o.rbp.pull);   // (the table's pullers, nobody else)
  // blitz: the nearest uncovered lineman (a climber) picks up a blitzer nobody has
  for (const d of back7.filter(x => x.blitz && !tgt.has(x))) {
    const k = ols.filter(o => o.rbp && (o.rbp.kind === 'climb' || o.rbp.kind === 'combo' || o.rbp.kind === 'release')).sort((p, q) => dist(p, d) - dist(q, d))[0];
    if (!k) continue;
    const cb = rbp.combos.find(c => c.b === k); if (cb) cb.done = true;
    k.rbp.kind = 'climb'; k.rbp.t = d; k.assign = d; tgt.add(d);
  }
  // receivers: stalk the man covering them (the slot: the nickel; his man blitzing: the next man in the box)
  const dbs = back7.filter(d => !R.box.includes(d) || d.role === 'CB'), used = new Set();
  for (const w of [...R.wrs].sort((p, q) => Math.abs(q.y - MID) - Math.abs(p.y - MID))) {
    let m = dbs.filter(d => !used.has(d)).sort((p, q) => dist(p, w) - dist(q, w))[0] || null;
    if (m && m.blitz) m = R.SS && !tgt.has(R.SS) ? R.SS : null;
    if (m) { used.add(m); tgt.add(m); }
    if (w.rbl == null) w.rbl = blockLogic(w, 'str');
    w.rbp = { kind: 'stalk', t: m, stem: w.x + (shotgun ? RBP.stalk.gun : w.x > los - 1.05 * YD ? RBP.stalk.x : RBP.stalk.z) * YL, ps: P(w) > 0 };
    w.assign = m;
  }
  if (rbp.play === 'pinPull') rbpPinSetup(R, tgt);   // (the crack on a walked-down safety / backer; the back's read)
  // the zone-read key sits on the keep threat (longer with a fast QB) unless he crashes on the back (a sloppier defense more often): then the QB should pull it
  if (rbp.key) {
    const k = rbp.key;
    rbp.crash = Math.random() < RBP.read.crash * (1.3 - 0.6 * dcK);
    if (!rbp.crash) { k.rbpHome = true; k.rbpFrz = clock + RBP.read.hold[0] + (RBP.read.hold[1] - RBP.read.hold[0]) * Math.max(0, Math.min(1, 0.5 + 0.25 * rz(qb, 'spd'))); }
  }
  // the free men (nobody has them): the QB's fake holds them a beat
  const climbs = rbp.combos.map(c => rbpWho(c.lb));
  rbp.free = R.box.filter(d => !tgt.has(d) && d !== rbp.key && !climbs.includes(d));
}
function rbpTick(dt) {
  if (!rbpLive() || state !== 'run' || !runner) return;
  const R = rbp.R, s = R.s, P = R.P, c = runner, el = clock - rbp.t0, gl = rbp.gl;
  // R1: the combo's climber leaves on the first trigger (DL driven back / LB close / time); a LB over the top: he stays and finishes the DL.
  // The center peels only when both happen (NT driven back AND a backer scraping into the A gap)
  for (const k of rbp.combos) {
    if (k.done) continue;
    if (k.b.assign !== k.d || k.d.shed || k.d.action) { k.done = true; continue; }
    const L = rbpWho(k.lb), moved = k.d.x - k.x0 >= (gl ? RBP.gl.move : RBP.combo.drive) * YL;
    const near = !!L && !L.action && dist(L, k.d) <= (gl ? RBP.gl.lb : RBP.combo.lb) * YD;
    let go;
    if (k.peel) go = moved && !!L && !L.action && Math.abs(L.y - R.C.y) < (0.5 * SPLITS.ol + 1.5) * YD && L.x < los + 3 * YL;
    else {
      if (L && !L.action && P(L) - P(k.d) > RBP.combo.over * YD && P(L) - k.lp0 > YD && L.x <= k.d.x + 2 * YL) { k.done = true; continue; }
      go = moved || near || (!gl && el >= rbp.trig);
    }
    if (!go) continue;
    k.done = true;
    const n = rbpClimbTo(k.lb, k.b);
    if (!n) continue;
    k.b.assign = n; k.b.lockedTo = null; k.b.rbp.t = n; k.b.rbp.kind = 'climb';
  }
  // R4: the backside cut-off holds until his man is sealed past the center AND the runner is past the A / B gap after RBP.cut.t s, or the runner is well past the line
  // (the toss sweep only: a flat RBP.cut.toss s); then WILL if he's filling the cutback
  for (const b of ols) {
    const a = b.rbp;
    if (!a || a.kind !== 'cut' || a.rel || !a.t || b.assign !== a.t || a.t.shed) continue;
    const past = P(c) > P(R.PG) || c.x > los + YL, m = a.t;
    const sealed = P(m) < P(R.C) && P(b) - P(m) >= RBP.cut.seal * YD && m.x > b.x - RBP.cut.seal * YD;   // (his head is across and the man isn't through him)
    if (rbp.play === 'sweep' ? el >= RBP.cut.toss : (sealed && el >= RBP.cut.t && past) || c.x > los + RBP.cut.past * YL) {
      rbpLetGo(a.t, [b]);
      const W = R.WILL, fill = W && !W.action && !W.engaged && !rbpTaken(W, b) && P(W) < P(R.C) + YD && W.x < los + 4 * YL;
      const n = fill ? W : rbpChaser(b);
      a.t = n; a.rel = !n; a.kind = 'climb'; b.assign = n;
    }
  }
  // R3: the pullers. Kick out the force (log him if he squeezed inside the aim), trap the DL from the inside, wrap to the first backer; the toss lead takes the first man outside.
  // A force man may wrong-arm it (spills the run). Done once his man is turned off the runner's track or the runner passes: then the next level.
  // The toss lead rides his man to the sideline until he is turned inside (or down)
  for (const b of ols) {
    const a = b.rbp;
    if (!a || !a.pull || a.rel || !a.pulled) continue;
    if (a.kind === 'pullLead' && !a.t) {
      const n = back7.filter(d => !d.action && !d.hasBall && !rbpTaken(d, b) && P(d) > P(R.PT) && dist(d, b) < 9 * YD).sort((p, q) => dist(p, b) - dist(q, b))[0];
      if (n) { a.t = n; b.assign = n; }
      continue;
    }
    const t = a.t;
    if (!t) continue;
    const touching = (t.blockers && t.blockers.includes(b)) || (b.lockedTo === t && b.engaged);
    if (touching && !a.mode) {
      a.mode = a.kind === 'pullTrap' ? 'trap' : a.kind === 'pullWrap' ? 'wrap' : a.kind === 'pullLead' ? (P(t) > P(c) ? 'kick' : 'log')
        : rbp.pp ? (P(t) > rbp.pp.aim - RBP.pin.sq * YD || t.x < los ? 'kick' : 'log')   // (pin & pull: wide of the aiming point or upfield = kicked out; squeezed inside it = logged)
        : P(t) < (rbp.holeY - MID) * s + RBP.kick.squeeze * YD ? 'log' : 'kick';
      const dir = a.mode === 'log' ? -s : s;
      if (back7.includes(t) && a.mode !== 'wrap') {
        if (a.mode === 'kick' && a.kind === 'pullKick' && Math.random() < RBP.kick.wrong * Math.max(0.3, 1 + 0.3 * zc(rz(t, 'str')) - 0.3 * zc(rz(b, 'rbk')))) {
          t.blockUntil = Math.min(t.blockUntil || clock, clock + RBP.kick.wrongHold);        } else t.rbpPush = { by: b, v: dir * RBP.kick.push * YD };
      }
      if (dl.includes(t)) { t.rbpDrive = dir; t.driveY0 = undefined; }
    }
    const pushed = t.rbpPush ? Math.sign(t.rbpPush.v) : t.rbpDrive || s;
    const off = a.mode && a.mode !== 'wrap' && Math.abs(t.y - c.y) > RBP.pull.off * YD && Math.sign(t.y - c.y) === pushed;
    const turnedIn = a.kind === 'pullLead' && P(t) < P(c) - YD;
    if (a.kind === 'pullLead' ? turnedIn || t.action === 'down' || t.hasBall : off || c.x > b.x + RBP.hold.past * YL || t.action === 'down' || (dl.includes(t) && t.shed)) { a.mode = null; b.assign = rbpNextOf(b); }
  }
  // FB / near back: first color. Aim at the outside hip of the playside tackle (iso / dive: the hole); the first backer to show at the hole (the named one if nobody has him),
  // else (once he's there) the nearest unblocked man near it; let go once his man is flattened or the runner passes, then the next threat within 3 yd
  const hx = los + YL, hy = rbp.holeY, hd = d => Math.hypot(d.x - hx, d.y - hy);
  for (const b of rbp.leads) {
    const a = b.rbp;
    if (a.rel || b === runner) continue;
    if (a.t) { if (a.t.action === 'down' || a.t.hasBall || c.x > b.x + RBP.hold.past * YL) { b.assign = rbpChaser(b); a.t = b.assign; a.rel = !a.t; } continue; }
    const pref = rbpWho(a.pref), cand = back7.filter(d => !d.action && !d.hasBall && !rbpTaken(d, b));
    const shows = cand.filter(d => hd(d) < RBP.lead.show * YD && (d.vx || 0) <= -RBP.lead.down * YD).sort((p, q) => hd(p) - hd(q));
    let n = shows.includes(pref) ? pref : shows[0];
    if (!n && a.aimed) n = cand.filter(d => hd(d) < RBP.lead.first * YD).sort((p, q) => hd(p) - (p === pref ? YD : 0) - hd(q) + (q === pref ? YD : 0))[0] || rbpChaser(b);
    if (n) { a.t = n; b.assign = n; a.aimed = true; }
  }
  // stalks: the playside Z switches to a box safety who fills outside; let go once the runner is 10 yd past or his DB turns and runs; wall him to the sideline
  for (const w of R.wrs) {
    const a = w.rbp;
    if (!a || a.kind !== 'stalk' || a.rel || !a.t || w === runner) continue;
    const t = a.t;
    if (a.ps && !a.sw && R.SS && R.SS !== t && !R.SS.action && dist(R.SS, w) < 4 * YD && P(R.SS) > P(w) - 2 * YD && !rbpTaken(R.SS, w)) { a.sw = true; a.t = R.SS; w.assign = R.SS; continue; }
    if (c.x > w.x + RBP.stalk.rel * YL || ((t.vx || 0) > RBP.stalk.hips * YD && t.x > c.x + 3 * YL) || t.action === 'down') { a.rel = true; continue; }
    if (t.blockers && t.blockers.includes(w) && !t.rbpPush) t.rbpPush = { by: w, v: (a.crack ? -s : Math.sign(t.y - MID) || s) * RBP.stalk.push * YD };   // (a crack drives him inside, a stalk walls him to the sideline)
  }
  rbRead(c);   // (the back's one read: RB_READ; pin & pull = rbpPinRead)
  // second-level blocks (climbs, hooks, the FB's kick-out): done once the runner is past or the man is down (the goal-line 2 yd cap: end of updateLine)
  const fbk = R.FB && R.FB.rbp && !rbp.leads.includes(R.FB) ? [R.FB] : [];
  for (const b of [...ols, ...R.tes, ...fbk]) {
    const a = b.rbp;
    if (!a || a.rel || a.pull || !a.t || !back7.includes(a.t) || b === runner) continue;
    const t = a.t, on = !!t.blockers && t.blockers.includes(b);
    if (t.action === 'down' || t.hasBall || c.x > b.x + RBP.hold.past * YL) { a.mode = null; a.y0 = null; b.assign = rbpNextOf(b); continue; }
    if (a.kind === 'kick') {   // the FB's kick-out: the pulling guard's drive (a force man who squeezed inside is logged) and his release (turned off the runner's track)
      if (on && !a.mode) {
        a.mode = (rb.runType === 'outside' ? P(t) > P(c) : P(t) >= (rbp.holeY - MID) * s + RBP.kick.squeeze * YD) ? 'kick' : 'log';
        t.rbpPush = { by: b, v: (a.mode === 'log' ? -s : s) * RBP.kick.push * YD };
      }
      if (a.mode && t.rbpPush && Math.abs(t.y - c.y) > RBP.pull.off * YD && Math.sign(t.y - c.y) === Math.sign(t.rbpPush.v)) { a.mode = null; b.assign = rbpNextOf(b); }
    } else if (rbp.play === 'outsideZone' && a.kind === 'climb' && on) {   // the stretch: he stays on until his man is moved RBP.stretch.move yd sideways
      if (a.y0 == null) a.y0 = t.y;
      else if (Math.abs(t.y - a.y0) >= RBP.stretch.move * YD) { a.y0 = null; b.assign = rbpNextOf(b); }
    }
  }
}
// a lineman at a line he may not cross stops there: no jogging in place against an invisible wall
function olScreenPlay() { if (rb && rb.route && rb.route.screen) return true; for (let i = 0; i < recs.length; i++) if (recs[i] && recs[i].route && recs[i].route.screen) return true; return false; }   // (a screen is on: the line sells it, PRO.stand never holds them)
function olNoMan(b, rushers) { for (let i = 0; i < rushers.length; i++) { const x = rushers[i]; if (!x.action && dist(x, b) < PRO.free.range * YD) return false; } return true; }   // (no rusher near this free lineman)
function olHoldAt(b, lim) {
  if (b.x <= lim) return;
  b.x = lim; b.vx = Math.min(b.vx || 0, 0);
  if (Math.hypot(b.vx, b.vy || 0) < RBP.stand * YD) { b.vx = b.vy = 0; b.moving = false; }
}
// the pull: drop step, flat and tight (1 yd behind the line), turn up at his aim; a blitzer in the path is the first threat (the FB takes the old man)
function rbpPuller(b, dt) {
  const a = b.rbp;
  if (!rbpLive() || !a || !a.pull || a.pulled || state !== 'run') return false;
  const R = rbp.R, s = R.s, t = a.t;
  const aimY = a.kind === 'pullLead' ? MID + s * (Math.abs((R.TE || R.PT).y - MID) + 1.5 * YD) : a.kind === 'pullWrap' && rbp.pp ? MID + s * (rbp.pp.aim - RBP.pin.inside * YD)   // (pin & pull's second puller: up inside the first)
    : a.kind === 'pullWrap' || !t ? rbp.holeY : t.y - s * 0.6 * YD;
  if ((aimY - b.y) * s < RBP.pull.at * YD) { a.pulled = true; return false; }
  const bz = back7.find(d => d.blitz && !d.action && dist(d, b) < RBP.pull.blitz * YD && !rbpTaken(d, b));
  if (bz) {
    if (t && R.FB && R.FB.rbp && !R.FB.rbp.rel) { R.FB.rbp.t = t; R.FB.assign = t; }
    a.t = bz; b.assign = bz; a.pulled = true; a.pull = false; a.kind = 'climb';
    return false;
  }
  const px = b.x, py = b.y;
  moveToward(b, los - (a.kind === 'pullWrap' ? RBP.pull.wrapDepth : RBP.pull.depth) * YL, aimY, OL_RUN * RBP.pull.speed * dt);
  clampField(b); setVelocity(b, px, py, dt); b.face = 1; b.moving = true;
  return true;
}
function rbpNamed(b) {   // his named man while the rules keep him on it (updateBlocker won't re-pick)
  if (!rbpLive() || !b.rbp || state !== 'run') return null;
  const a = b.rbp, t = a.t;
  if (a.rel || !t || t.action === 'down' || t.hasBall || (dl.includes(t) && t.shed) || t === rbp.key || b === runner) return null;
  return t;
}
const rbpOwned = b => rbpLive() && state === 'run' && rbp.helpers.includes(b) && !!b.assign && dl.includes(b.assign) && !b.assign.shed && !b.action && !b.rbpRide;
const rbpLine = () => rbpLive() && state === 'run' ? rbp.helpers.filter(b => b !== runner && b.assign && dl.includes(b.assign) && !b.assign.shed) : [];
const FB_ALLEY = { ahead: 3, wide: 3.5 };   // the lead back's look: yd ahead of the runner along his run, yd either side of that line
function rbpSkill(b, dt, speed) {   // moves before the block: the FB to his aiming point, a stalk's stem (sell the route, break down), the toss lead turning up, draw routes clearing the box
  if (!rbpLive() || !b.rbp || state !== 'run') return false;
  const a = b.rbp, c = runner;
  let tx = null, ty = b.y;
  if (a.kind === 'lead' && c && c.hasBall && !c.awaiting && (a.aimed || a.t) && clock >= (a.alleyAt || 0)) {   // (the back has it: the lead back takes the biggest threat in the alley the back is running to)
    a.alleyAt = clock + 0.25;
    const sp = Math.hypot(c.vx || 0, c.vy || 0) || 1, ax = c.x + (c.vx || 0) / sp * FB_ALLEY.ahead * YD, ay = c.y + (c.vy || 0) / sp * FB_ALLEY.ahead * YD;
    const cand = [...back7, ...dl].filter(x => !x.action && !x.hasBall && x.x > c.x - 0.5 * YD && Math.abs(x.y - ay) < FB_ALLEY.wide * YD && !(x.engaged && dl.includes(x)) && !(x.blockers && x.blockers.some(o => o !== b && dist(o, x) < BLOCK_RANGE * 1.3)))
      .sort((p, q) => Math.hypot(p.x - ax, p.y - ay) / (1 + (p.vx || 0) * -1 / (5 * YD)) - Math.hypot(q.x - ax, q.y - ay) / (1 + (q.vx || 0) * -1 / (5 * YD)));
    if (cand[0] && cand[0] !== a.t) { a.t = cand[0]; b.assign = cand[0]; b.wrAt = clock; }
  }
  if (a.kind === 'lead' && !a.t && !a.aimed) { tx = a.aim.x; ty = a.aim.y; if (Math.hypot(b.x - tx, b.y - ty) < YD) a.aimed = true; }
  else if (a.kind === 'stalk' && rbp.draw && c.x < los + YL) tx = b.x + 3 * YD;
  else if (a.kind === 'stalk' && !a.rel && a.t && b.x < a.stem && dist(b, a.t) > 1.6 * YD) tx = a.stem;
  else if (a.kind === 'pullLead' && a.pulled && !a.t) tx = Math.max(b.x, c.x) + 3 * YD;
  if (tx == null) return false;
  const px = b.x, py = b.y;
  moveToward(b, tx, ty, speed * dt); clampField(b); setVelocity(b, px, py, dt); b.face = 1; b.moving = true;
  return true;
}
// R5: beaten (his hip got past): turn and ride him the way he's going, never grab. A sloppy blocker grabs anyway: holding odds once the runner is 3+ yd past
function rbpBeaten(r, eng) {
  for (const b of eng) {
    if (!rbpOL(b)) continue;
    b.stunUntil = clock + 0.12;
    const grab = Math.random() < RBP.ride.grab * (1 - (b.rbl ?? 0.5));
    b.rbpRide = { d: r, until: clock + (grab ? RBP.ride.grabTime : RBP.ride.time) * runDK(r), grab, s: grab ? flagSev('hold') : 0 };
    if (grab && flagsOn()) penLook(b, 'hold', r, b.rbpRide.s);   // (the grab shows, flagged or not)
  }
}
function rbpRide(b, dt, speed) {
  const w = b.rbpRide;
  if (!w) return false;
  const d = w.d;
  if (clock >= w.until || d.action || !rbpLive() || state !== 'run') { b.rbpRide = null; return false; }
  const px = b.x, py = b.y;
  moveToward(b, d.x - 0.3 * YD, d.y + (Math.sign(b.y - d.y) || 1) * 0.7 * YD, speed * 1.1 * dt);
  d.slow = Math.max(d.slow || 0, w.grab ? RBP.ride.grabSlow : RBP.ride.slow);
  if (w.grab && !w.seen && runner && runner.x > b.x + RBP.ride.past * YL) { w.seen = true; if (flagsOn()) rbpFlag(b, d); }   // (the grab is the foul; called once the runner is past him, by REF.call)
  clampField(b); setVelocity(b, px, py, dt); b.face = d.x >= b.x ? 1 : -1; b.moving = true;
  return true;
}
// holding (R5) at the whistle: 10 yd from the line (half the distance when closer), replay the down. Declined after a turnover / kick, or a loss worse than the penalty
function rbpPenalty(kind, next) {
  const p = rbpPen; rbpPen = null;
  if (!p || patMode !== null || kind === 'fg' || kind === 'fgmiss' || kind === 'punt' || (kind !== 'td' && kind !== 'turnover' && !(next > 0))) return null;
  game.toLock = true; const spot = Math.max(los - RBP.ride.yds * YL, los / 2);   // (never declined here: the fouled side chooses, penChoose / the card)
  return { spot, sig: 'rfHold', fouled: 'def', key: 'penHold', num: p.num || '', yds: Math.round((los - spot) / YL), text: `HOLDING, offense${p.num ? ' #' + p.num : ''}: ${Math.round((los - spot) / YL)} yards, replay ${['1st', '2nd', '3rd', '4th'][down - 1] || 'the'} down` };
}
// --- penalties (v0.68; gate flagsOn(), odds x flagK(its slider) = x PENALTIES: ALL x that penalty's slider; REF tunables in 01). Each is read off what the players
// actually did, for both teams alike (your own defender / rusher too); the official who can see it throws the flag (refFlag, 07; every official who could is
// knocked down = no flag), and the result goes through endPlay's one `pen` line (flagPenalty -> { spot, text, first?, sig }). Accept / decline
// `// --- penalty choice` below (the fouled side picks: a card for a person, penChoose for the CPU). Sims never run this code. Offside / false start on plays from scrimmage: not built (no pre-snap movement exists).
let flagPen = null;   // the flag waiting for the whistle: { type, num, x, y, ghost }
const FLAG_NAME = { pphold: 'HOLDING', hold: 'HOLDING', dhold: 'DEFENSIVE HOLDING', dpi: 'PASS INTERFERENCE', opi: 'PASS INTERFERENCE', rough: 'ROUGHING THE PASSER', false: 'FALSE START', offside: 'OFFSIDE', encroach: 'ENCROACHMENT' };
const PEN_KEY = { pphold: 'penPpHold', hold: 'penHold', dhold: 'flag', dpi: 'penDpi', opi: 'penOpi', rough: 'penRough', false: 'penFalse', offside: 'penOffside', encroach: 'penOffside' };   // (announcer line set per foul, ANN_LINES)
const FLAG_SIG = { pphold: 'rfHold', hold: 'rfHold', dhold: 'rfHold', dpi: 'rfPI', opi: 'rfPI', rough: 'rfRough', false: 'rfFalse', offside: 'rfOffside', encroach: 'rfOffside' };
const FLAG_SLIDER = { pphold: 'flHold', hold: 'flHold', dpi: 'flDpi', dhold: 'flDpi', opi: 'flOpi', rough: 'flRough', false: 'flFalse', offside: 'flOff', encroach: 'flOff' };
function flagSev(kind) { const r = REF.call.sev[kind] || [0.3, 1]; return r[0] + (r[1] - r[0]) * Math.random(); }
function flagSeen(type, s, x, y) {   // the chance a foul of severity s at (x, y) is called: a clear one (REF.edge.clear) always, a subtle one missed now and then, more often far from the nearest official (REF.edge.miss)
  const C = REF.call, E = REF.edge; let dn = 0.5;
  if (typeof SL !== 'undefined' && SL.cast && SL.cast.rf) {
    const i = refNearest(x, y); if (i < 0) return 0;   // (everyone who could see it is on the turf)
    const a = refAt(i); dn = Math.max(0, Math.min(1, (Math.hypot(a.x - x, a.y - y) / YD - C.near) / (C.far - C.near)));
  }
  const p = s >= E.clear ? 1 : 1 - (E.miss[0] + (E.miss[1] - E.miss[0]) * dn) * (1 - 0.5 * s / E.clear);
  return Math.min(1, p * flagK(FLAG_SLIDER[type] || 'flHold'));
}
function flagCount() { return flagPen ? 1 + (flagPen.more ? flagPen.more.length : 0) : 0; }
function flagNote(e) {
  if (!flagPen) flagPen = e; else (flagPen.more || (flagPen.more = [])).push(e);
  if (!e.ghost && pcrGameOn() && !LG_SAND) showTopCallout(`FLAG  -  ${FLAG_NAME[e.type] || 'PENALTY'}`, '#ffd23f');   // (a Career: his camera is on him, often far from the flag, so the call is told at the top of the screen)
}
// a foul: o = { odds (chance it happens), foul (it already happened), s (severity), v (his man), looked, look (look kind) }; true = flagged. A clean play is never flagged here (borderline plays: flagEdge)
function flagCall(type, p, x, y, o = {}) {
  if ((type === 'hold' || type === 'pphold') && p && xfOn(p, "teachersNotLooking")) return false;   // (Teacher's Not Looking: beaten, he rides the rusher with no flag)
  if (!flagsOn() || (rec && rec.replaying) || flagCount() >= REF.call.most || (p && p.flagPid === runPid)) return false;
  const forced = REF.force === type || (REF.force === 'hold' && type === 'pphold');
  if (!(forced || o.foul || Math.random() < (o.odds || 0))) return false;
  const s = forced ? 1 : o.s != null ? o.s : flagSev(o.look || type);
  if (!o.looked) penLook(p, o.look || type, o.v, s);   // (the foul you can see comes first; the official reacts to it)
  penTally(type, p, 'foul');
  if (!forced && !flagBig(type, p, o.look)) { penTally(type, p, 'small'); return false; }   // (a small look is a no-call, whatever the dice)
  if (!forced && Math.random() >= REF.callK) { penTally(type, p, 'small'); return false; }   // (much rarer flags)
  if (forced) REF.force = null;
  else if (Math.random() >= flagSeen(type, s, x, y)) { penTally(type, p, 'missed'); return false; }   // (a subtle one nobody flagged)
  if (p) p.flagPid = runPid;
  penTally(type, p, 'called');
  flagNote({ type, num: (p && p.num) || '', x, y, ghost: false, ev: true, s, side: p ? p.team : '' });
  try { refFlag(x, y, !!o.late); } catch (e) {}
  popup(p, 'FLAG', '#ffd23f');
  penTape(x, y); penAfter(p, o.v, x, y, type === 'rough');
  return true;
}
// the foul's drawn look is a big one (REF.big): what the player saw decides the call. A man the player steers: userSteered (no dice fouls, see flagRoute / flagFlight)
function flagBig(type, p, look) {
  const B = REF.big; if (!p || B.proc.includes(type)) return true;
  const kind = look || (type === 'dhold' ? (p.penK === 6 ? 'tackle' : 'grab') : type), a = (PEN_VARS[kind] || []).find(x => x[0] === p.penV);
  if (!a) return true;   // (no look drawn: the old call)
  return B.v.includes(a[3]) || B.own.includes(kind + '.' + a[0]);
}
const userSteered = p => !!p && typeof controlledPlayer === 'function' && controlledPlayer() === p && !(ONL.on && ONL.guest);
function userInto(p, o) {   // the player is steering p into o right now (his held direction points at him): the only way your own man commits a contact foul
  const K = SIDE.ctl.off === 'cpu' ? dkeys : keys, d = dirFrom(K.KeyW || K.ArrowUp, K.KeyS || K.ArrowDown, K.ArrowLeft, K.KeyD || K.ArrowRight); if (!d) return false;
  const g = dist(p, o) || 1; return ((o.x - p.x) * d.x + (o.y - p.y) * d.y) / g > REF.user.aim;
}
// a BORDERLINE play (just under a foul's line: REF.edge): a soft look always shows; very rarely an official flags it anyway (wrong call: ghost = true, so the booth / truth know).
// Odds rise with the nearest official's distance; every official on the turf = no flag. TEST: REF.force 'edge' flags the next one (flagForceTick makes one on a pass)
function flagEdge(type, p, v, x, y) {
  if (!flagsOn() || !p || (rec && rec.replaying) || flagCount() >= REF.call.most || p.flagPid === runPid || p.edgePid === runPid) return false;
  p.edgePid = runPid;
  const E = REF.edge, s = E.s[0] + (E.s[1] - E.s[0]) * Math.random(), forced = REF.force === 'edge';
  if (!(p.penL > 0)) penLook(p, type, v, s);
  penTally(type, p, 'edge');
  let dn = 0.5;
  if (typeof SL !== 'undefined' && SL.cast && SL.cast.rf) { const i = refNearest(x, y); if (i < 0) return false; const a = refAt(i); dn = Math.max(0, Math.min(1, (Math.hypot(a.x - x, a.y - y) / YD - REF.call.near) / (REF.call.far - REF.call.near))); }
  if (!forced && Math.random() >= E.wrong * (1 + (E.farK - 1) * dn) * diffX('flags')) return false;
  if (forced) REF.force = null;
  p.flagPid = runPid; penTally(type, p, 'wrong');
  flagNote({ type, num: p.num || '', x, y, ghost: true, ev: true, s, side: p.team });
  try { refFlag(x, y); } catch (e) {}
  popup(p, 'FLAG', '#ffd23f'); penTape(x, y); penAfter(p, v, x, y, type === 'rough');
  return true;
}
// a block finished to the ground is a borderline hold (it can look like a takedown). Wraps tryPancake (a function declaration: reassigning it is intentional)
{ const tp0 = tryPancake; tryPancake = function (b, d, odds) { const was = d && d.action, r = tp0(b, d, odds); if (d && d.action && d.action !== was && state === 'run' && b && b.team === 'off' && d.team === 'def' && Math.random() < REF.edge.hold) flagEdge('hold', b, d, (b.x + d.x) / 2, (b.y + d.y) / 2); return r; }; }
// console tally (penTallyShow()): fouls that happened / were called / missed, borderline plays and wrong calls, by type and side (you = diffMineP). Never saved
const PEN_TALLY = {};
function penTally(type, p, what) { const k = type + ' ' + (p ? (diffMineP(p) ? 'you' : 'cpu') : '?'), t = PEN_TALLY[k] || (PEN_TALLY[k] = { foul: 0, called: 0, missed: 0, edge: 0, wrong: 0, small: 0 }); t[what]++; }
// pass protection (the line's beaten moment, updateLine): a sloppy blocker grabs his man instead of letting him go (he loses a step): beaten and still reaching for him
function ppHold(r, b) {
  const H = REF.pphold; if (!flagsOn() || !b) return;
  const skill = Math.max(0, Math.min(1, 0.5 + 0.22 * zc(rz(b, 'blk'))));
  const grab = REF.force === 'pphold' || REF.force === 'hold' || Math.random() < H.grab * (1.4 - skill);
  if (!grab) return;
  r.slow = Math.max(r.slow || 0, H.slow);
  flagCall('pphold', b, (b.x + r.x) / 2, (b.y + r.y) / 2, { foul: true, v: r });
}
// defensive holding on a route (update, while the QB has it): a cover man on a receiver past REF.dhold.past YL gets one roll a play: a jersey grab or an early tackle
function flagRoute() {
  if (!flagsOn() || (state !== 'drop' && state !== 'pocket') || (rec && rec.replaying) || !Array.isArray(recs)) return;
  const D = REF.dhold, fd = REF.force === 'dhold';
  for (const r of recs) {
    if (!r || r.team !== 'off' || r.action || r === rb || r.x - los < D.past * YL) continue;
    for (const d of back7) {
      if (d.action || d.dhPid === runPid || dist(d, r) > D.r * YD * (fd ? 2 : 1) || (!fd && userSteered(d))) continue;   // (never a dice hold on the man you steer)
      d.dhPid = runPid;
      if (!fd && Math.random() >= D.odds) continue;
      const tk = fd || Math.random() < D.tackle, s = flagSev(tk ? 'tackle' : 'grab');
      r.slow = Math.max(r.slow || 0, tk ? D.slow[1] : D.slow[0]);   // (held: he loses a step)
      penLook(d, tk ? 'tackle' : 'grab', r, s);
      flagCall('dhold', d, (d.x + r.x) / 2, (d.y + r.y) / 2, { foul: true, s, v: r, looked: true });
      if (fd) return;
    }
  }
}
// a foul's look (looks only). Plain per-frame props, taped and sent like refToss: p.penK kind (1 holding: beaten, arms still reaching for him, 2 DPI arm bar, 3 OPI push-off,
// 4 roughing shove, 5 a jump early / into his man, 6 an early tackle on a route, 7 a jersey grab on a route; his man: 8 held (ripping an arm free), 9 shoved / grabbed (arms flung out)),
// p.penS severity 0-1 (how big the look is), p.penL s left of p.penD, p.penDx / penDy = world offset to his man (kept up to date by penLookTick from PEN_V, never stored on him)
function penTape(x, y) { if (rec && !rec.replaying) { rec.flagBig = true; (rec.flags || (rec.flags = [])).push({ x, y, t: rec.t || 0 }); } }   // a flagged play is a BIG PLAY: its replay pushes in on each foul (flagCam, 02)
const PEN_LK = { pphold: 1, hold: 1, dpi: 2, opi: 3, rough: 4, false: 5, offside: 5, encroach: 5, tackle: 6, grab: 7, guilty: 10, point: 11, slow: 12, plead: 13 }, PEN_VK = { pphold: 8, hold: 8, opi: 9, encroach: 9, tackle: 9, dpi: 9, grab: 9 }, PEN_V = new Map();
// look variants (looks only), like MV_LOOKS: kind -> [id, severity from, to, his man's reaction, fits (p, v) = this situation calls for it]; p.penV = the id (drawn in 07: arms in
// drawPlayer's foul block, body lean / legs in PEN_POSE via poseFx). A fitting variant is picked 3 times in 4. Victim ids: rip / spun / dragged (held, K8), flung / stagger / floored / stumble (K9)
const PEN_VARS = {
  hold: [['tug', 0, 0.55, 'rip'], ['hook', 0.3, 0.85, 'spun'], ['hug', 0.5, 1, 'rip'], ['takedown', 0.75, 1, 'dragged']],
  pphold: [['tug', 0, 0.7, 'rip'], ['edge', 0, 1, 'spun', (p, v) => v && qb && Math.abs(v.y - qb.y) > Math.abs(p.y - qb.y) + 0.3 * YD], ['spin', 0.25, 1, 'rip', (p, v) => v && /spin/.test(v.action || '')], ['fall', 0.7, 1, 'dragged']],
  grab: [['waist', 0, 1, 'stumble'], ['arm', 0, 1, 'stumble'], ['jersey', 0.15, 1, 'stumble']],
  tackle: [['wrap', 0, 1, 'stumble']],
  dpi: [['armbar', 0, 0.6, 'flung'], ['early', 0.5, 1, 'stumble'], ['hookturn', 0.3, 0.9, 'spun'], ['pin', 0.2, 0.8, 'flung'], ['back', 0.6, 1, 'stumble', (p, v) => v && (v.x - p.x) * (v.vx || 0) > 0]],
  opi: [['push', 0, 1, 'stagger'], ['pick', 0, 1, 'floored', p => Math.abs(p.vy || 0) > Math.abs(p.vx || 0)], ['pull', 0.4, 1, 'floored', p => (p.z || 0) > 0.4 * S], ['shove', 2, 2, 'floored']],   // (shove: only a Career receiver's full extension asks for it, opiPush; never rolled)
  rough: [['shove', 0, 0.75], ['drive', 0.6, 1], ['low', 0.5, 1]],
  false: [['flinch', 0, 0.35], ['pop', 0.3, 0.75], ['lurch', 0.7, 1]],
  offside: [['timed', 0, 1], ['over', 0, 0.5]],
  encroach: [['into', 0, 1, 'flung']],
  guilty: [['helmet', 0, 1], ['palms', 0, 1]], point: [['point', 0, 1]], slow: [['slow', 0, 1]], plead: [['plead', 0, 1]],
};
const PEN_VKV = { rip: 8, spun: 8, dragged: 8, flung: 9, stagger: 9, floored: 9, stumble: 9 };
function penVar(kind, s, p, v) {
  const L = PEN_VARS[kind]; if (!L) return null;
  let c = L.filter(a => s >= a[1] && s <= a[2] && (!a[4] || a[4](p, v)));
  const fit = c.filter(a => a[4]); if (fit.length && Math.random() < 0.75) c = fit;
  return c.length ? c[Math.floor(Math.random() * c.length)] : L[0];
}
function penLook(p, kind, v, s = 0.6, vid) {
  if (!p || !PEN_LK[kind]) return;
  const a = (vid && (PEN_VARS[kind] || []).find(x => x[0] === vid)) || penVar(kind, s, p, v) || [];
  const one = (q, k, w, id) => { q.penK = k; q.penV = id || ''; q.penS = s; q.penD = q.penL = (REF.look.dur[kind] || 0.7) * (0.7 + 0.6 * s); q.penDx = w ? w.x - q.x : (q.face || 1) * YD; q.penDy = w ? w.y - q.y : 0; if (w) PEN_V.set(q, w); else PEN_V.delete(q); };
  one(p, PEN_LK[kind], v, a[0]);
  if (v && PEN_VK[kind] && !(v.penL > 0) && !v.action) one(v, PEN_VKV[a[3]] || PEN_VK[kind], p, a[3]);   // (his man reacts)
}
// after the flag (at the whistle, penLookTick): the guilty man's hands on his helmet or palms up, his man points at the flag (a QB hit late: slow to get up, hands on knees); cleared by reset
function penAfter(p, v, x, y, rough) {
  if (p) { p.penAf = 1; p.penFx = x; p.penFy = y; }
  if (v) { v.penAf = rough ? 3 : 2; v.penFx = x; v.penFy = y; }
}
// animation library EXTRAS: every look variant as [label, (A, B) => stage it] (own clock: the library may not run update)
function penLibList() {
  const out = [];
  for (const k of Object.keys(PEN_VARS)) for (const a of PEN_VARS[k]) out.push(['PENALTY: ' + (FLAG_NAME[k] || k.toUpperCase()) + ' ' + a[0].toUpperCase(), (A, B) => {
    B.x = A.x + (A.face || 1) * 1.1 * YD; B.y = A.y;
    const s = (a[1] + a[2]) / 2, go = () => { penLook(A, k, PEN_VK[k] ? B : null, s, a[0]); if (k === 'point') A.penDx = (A.face || 1) * 4 * YD; };
    let t0 = performance.now(); go();
    A.tick = () => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; for (const q of [A, B]) if (q.penL > 0) { q.penL -= dt; if (q.penL <= 0) q.penK = 0; } if (!(A.penL > 0) && !(B.penL > 0)) go(); };
  }]);
  return out;
}
function penLookTick(dt) {   // (update) the looks run out; his hand stays on his man; a jump early carries him over the line (p.penJump: yd left, taped as his x)
  for (const p of allPlayers()) {
    if (!p) continue;
    if (p.penJump) { const st = Math.sign(p.penJump) * Math.min(Math.abs(p.penJump), REF.pre.jumpV * YL * dt); p.x += st; p.penJump -= st; if (Math.abs(p.penJump) < 0.01) p.penJump = 0; }
    if (p.penAf && state === 'done' && !p.action && !(p.penL > 0)) { const k = p.penAf; p.penAf = 0; penLook(p, k === 1 ? 'guilty' : k === 3 ? 'slow' : k === 4 ? 'plead' : 'point', null, 0.6); p.penDx = p.penFx - p.x; p.penDy = p.penFy - p.y; }
    if (!(p.penL > 0)) continue;
    p.penL -= dt; const v = PEN_V.get(p);
    if (p.penL <= 0 || (p.action && p.penK !== 5)) { p.penL = 0; p.penK = 0; PEN_V.delete(p); } else if (v) { p.penDx = v.x - p.x; p.penDy = v.y - p.y; }
  }
}
// the pass in the air (updateFlight): a defender running into the target before the ball gets there (DPI), the target shoving off at the catch (OPI),
// a rusher who gets to the QB well after the ball is gone and finishes the hit (roughing; he can pull up instead)
// a Career receiver's push-off with the ball in the air (pcrRrPush): the second way into his OPI beside userInto. big = the full extension (the shove
// look, called at the normal OPI odds); the forearm is the push look, flagged only at PCR.rr.pop.call. True = flagged
function opiPush(r, d, big) {
  if (!flagsOn() || (rec && rec.replaying) || r.opiPid === runPid) return false;
  r.opiPid = runPid;
  const x = (d.x + r.x) / 2, y = (d.y + r.y) / 2;
  let f;
  if (big) { penLook(r, 'opi', d, 0.8, 'shove'); f = flagCall('opi', r, x, y, { odds: REF.opi.odds, v: d, looked: true }); }
  else if (Math.random() >= PCR.rr.pop.call) return false;
  else { penLook(r, 'opi', d, 0.8, 'shove'); f = flagCall('opi', r, x, y, { foul: true, v: d, looked: true }); }
  if (f) {   // the man he shoved pleads with the nearest official at the whistle: palms up toward him (penLookTick's after-look 4)
    d.penAf = 4;
    const i = typeof SL !== 'undefined' && SL.cast && SL.cast.rf ? refNearest(d.x, d.y) : -1;
    if (i >= 0) { const a = refAt(i); d.penFx = a.x; d.penFy = a.y; }
  }
  return f;
}
function flagFlight(rem) {
  if (!flagsOn() || !tgt || (rec && rec.replaying)) return;
  const D = REF.dpi, O = REF.opi, R = REF.rough, fd = REF.force;
  for (const d of back7) {
    if (d.dpiPid === runPid || d.action) continue;
    const g = dist(d, tgt); if (g > D.r * YD * (fd === 'dpi' ? 1.6 : 1)) continue;
    d.dpiPid = runPid;
    const closing = (((d.vx || 0) - (tgt.vx || 0)) * (tgt.x - d.x) + ((d.vy || 0) - (tgt.vy || 0)) * (tgt.y - d.y)) / (g || 1);
    if (closing < D.v * YD && fd !== 'dpi') continue;   // (running stride for stride is not contact)
    if (userSteered(d) && fd !== 'dpi') { d.dpiPid = runPid; if (rem >= D.early && closing >= D.v * REF.user.dpiV * YD && userInto(d, tgt)) flagCall('dpi', d, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2, { foul: true, v: tgt }); continue; }   // (your man is flagged only for running through him early, no dice)
    const watch = d.eyes === 'ball' || (typeof watchingBall === 'function' && watchingBall(d)), odds = D.odds * (watch ? D.watch : 1);
    if (rem < D.early && fd !== 'dpi') { if (rem >= D.early - REF.edge.dpi && Math.random() < odds && flagEdge('dpi', d, tgt, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2)) break; continue; }   // (contact as the ball arrives is a fair play on it; just before = borderline)
    if (flagCall('dpi', d, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2, { odds, v: tgt })) break;
  }
  if ((rem < O.window || fd === 'opi') && tgt.opiPid !== runPid) for (const d of back7) {
    const g = dist(d, tgt); if (g > O.r * YD * (fd === 'opi' ? 1.6 : 1)) continue;
    tgt.opiPid = runPid;
    const closing = (((tgt.vx || 0) - (d.vx || 0)) * (d.x - tgt.x) + ((tgt.vy || 0) - (d.vy || 0)) * (d.y - tgt.y)) / (g || 1);
    if (userSteered(tgt) && fd !== 'opi') { if (closing >= O.v * REF.user.opiV * YD && userInto(tgt, d)) flagCall('opi', tgt, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2, { foul: true, v: d }); break; }   // (your receiver only for a hard push-off you steered him into)
    if (closing >= O.v * YD || fd === 'opi') flagCall('opi', tgt, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2, { odds: O.odds, v: d });
    else if (closing >= (O.v - REF.edge.opi) * YD && Math.random() < O.odds) flagEdge('opi', tgt, d, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2);   // (an arm out, not quite a push: borderline)
    break;
  }
  if (qb && (!qb.action || qb.action === 'throw') && ball.age > PRESSURE_THROW.window + R.late && ball.age < R.max) for (const r of [...dl, ...back7]) {
    if (r.roughPid === runPid || r.engaged || r.action) continue;
    if (dist(r, qb) > R.r * YD * (fd === 'rough' ? 2.5 : 1)) continue;
    r.roughPid = runPid;
    if (fd !== 'rough' && (Math.hypot(r.vx || 0, r.vy || 0) < R.v * YD || (!userSteered(r) && Math.random() >= R.hit))) continue;   // (slow, or he pulls up; yours pulls up only if you slowed him)
    lateHit(r);
    flagCall('rough', r, qb.x, qb.y, { foul: true, v: qb });
    break;
  }
  else if (qb && (!qb.action || qb.action === 'throw') && ball.age > PRESSURE_THROW.window + R.late - REF.edge.rough && ball.age <= PRESSURE_THROW.window + R.late) for (const r of [...dl, ...back7]) {   // (a hit right at the edge of late: borderline, a soft shove)
    if (r.roughPid === runPid || r.engaged || r.action || dist(r, qb) > R.r * YD) continue;
    r.roughPid = runPid;
    if (Math.hypot(r.vx || 0, r.vy || 0) < R.v * YD || Math.random() >= R.hit) continue;
    flagEdge('rough', r, qb, qb.x, qb.y);
    break;
  }
}
// TEST ONLY (REF.force, from update()): makes the forced foul happen on this play even when no natural chance comes: a blocker in a block for holding,
// the nearest defender to the target / the nearest rusher to the QB during the flight, the nearest cover man for defensive holding
function flagForceTick() {
  const fd = REF.force; if (!fd || !flagsOn()) return;
  const blk = () => [...ols, ...recs].filter(b => b.team === 'off' && (b.engaged || b.lockedTo)).sort((a, b) => dist(a, qb) - dist(b, qb))[0] || ols[0];
  if (fd === 'hold' && state === 'run' && runner && clock > 0.4) { const b = blk(), d = dl.slice().sort((a, c) => dist(a, b) - dist(c, b))[0]; if (b) { REF.force = null; rbpFlag(b, d || runner, true); } }
  else if ((fd === 'pphold' || fd === 'hold') && (state === 'pocket' || state === 'drop') && clock > 0.5) { const b = blk(), r = dl.slice().sort((a, c) => dist(a, b) - dist(c, b))[0]; if (b) flagCall('pphold', b, b.x, b.y, { foul: true, v: r }); }
  else if (fd === 'dhold' && (state === 'pocket' || state === 'drop') && clock > 0.6) flagRoute();
  else if (fd === 'dpi' && state === 'flight' && tgt) { const d = back7.slice().sort((a, b) => dist(a, tgt) - dist(b, tgt))[0]; if (d) flagCall('dpi', d, tgt.x, tgt.y, { foul: true, v: tgt }); }
  else if (fd === 'edge' && state === 'flight' && tgt) { const d = back7.slice().sort((a, b) => dist(a, tgt) - dist(b, tgt))[0]; if (d && dist(d, tgt) < 2.5 * YD) flagEdge('dpi', d, tgt, (d.x + tgt.x) / 2, (d.y + tgt.y) / 2); }
  else if (fd === 'opi' && state === 'flight' && tgt) { const d = back7.slice().sort((a, b) => dist(a, tgt) - dist(b, tgt))[0]; flagCall('opi', tgt, tgt.x, tgt.y, { foul: true, v: d }); }
  else if (fd === 'rough' && state === 'flight' && qb && (!qb.action || qb.action === 'throw')) { const r = [...dl, ...back7].filter(d => !d.action).sort((a, b) => dist(a, qb) - dist(b, qb))[0]; if (r) { lateHit(r); flagCall('rough', r, qb.x, qb.y, { foul: true, v: qb }); } }
}
// run-block holding (rbpRide): the grab is the foul (its look plays); flagged with REF.call's odds, read once the runner is past him (the moment it shows)
function rbpFlag(b, d, forced) {
  if (b.flagPid === runPid || flagCount() >= REF.call.most) return;
  const s = (b.rbpRide && b.rbpRide.s) || flagSev('hold');
  if (!(b.penL > 0)) penLook(b, 'hold', d, s);
  penTally('hold', b, 'foul');
  if (!forced && Math.random() >= flagSeen('hold', s, (b.x + d.x) / 2, (b.y + d.y) / 2)) { b.flagPid = runPid; penTally('hold', b, 'missed'); return; }
  penTally('hold', b, 'called'); penAfter(b, d, (b.x + d.x) / 2, (b.y + d.y) / 2);
  b.flagPid = runPid; flagNote({ type: 'hold', num: b.num || '', x: (b.x + d.x) / 2, y: (b.y + d.y) / 2, ghost: false, ev: true, s, side: 'off' });
  popup(b, 'HOLDING', '#ffd23f'); try { refFlag((b.x + d.x) / 2, (b.y + d.y) / 2); } catch (e) {} penTape((b.x + d.x) / 2, (b.y + d.y) / 2);
}
// at the snap (snap(), plays from scrimmage only): a lineman jumps early. False start = an offensive lineman (more often on the road in a loud stadium, PULSE);
// offside = a defensive lineman across the line, encroachment = into his man (obvious). The jump always shows; it is called by REF.call (a small flinch can go unseen:
// then the play goes on). Called = dead ball, no play: he lurches over (penJump), the tape gets a short clip of it, the flag, the whistle (flagPenalty, dead)
function flagPreSnap() {
  if (!flagsOn() || flagPen || (rec && rec.replaying) || !ols || !dl || !ols.length || !dl.length) return false;
  const P = REF.pre, fd = REF.force, loud = typeof roadOff === 'function' && roadOff() ? 1 + P.road * (pulseLvl() || 0) : 1;
  let type = fd === 'false' ? 'false' : (fd === 'offside' || fd === 'encroach') && state === 'pre' ? fd : null;
  if (!type) { if (Math.random() < P.fs * loud * flagK('flFalse')) type = 'false'; else if (Math.random() < P.off * flagK('flOff')) type = Math.random() < P.enc ? 'encroach' : 'offside'; }
  if (!type) return false;
  const forced = fd === type; if (forced) REF.force = null;
  const g = type === 'false' ? ols : dl, p = g[Math.floor(Math.random() * g.length)], dir = type === 'false' ? 1 : -1, s = forced ? 1 : flagSev(type);
  const v = type === 'encroach' ? ols.slice().sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0] : null;
  penTally(type, p, 'foul');
  if (!forced && Math.random() >= flagSeen(type, s, los, p.y) / flagK(FLAG_SLIDER[type])) { penLook(p, type, v, s * 0.5); penTally(type, p, 'missed'); return false; }
  penTally(type, p, 'called'); penAfter(p, v, los, p.y);   // (a flinch nobody flagged: the play goes on; the slider already scaled the roll above)
  keepHighlight(rec); if (rec && rec.frames && rec.frames.length > 5 && !rec.replaying) lastRec = rec; rec = { frames: [], t: 0, doneT: 0, replaying: false };   // (the jump gets its own short tape)
  try { rec.frames.push(captureFrame()); rec.t = REPLAY_PRE; } catch (e) {}
  p.vx = 0; p.vy = 0; p.penJump = type === 'encroach' && v ? (v.x + 0.5 * YL) - p.x : dir * P.jump * YL * (0.6 + 0.8 * s);   // (he is across: one lurch, then everyone stops)
  penLook(p, type, v, s);
  flagNote({ type, num: p.num || '', x: los, y: p.y, ghost: false, ev: true, s, side: p.team });
  try { refFlag(los, p.y); } catch (e) {}
  penTape(los, p.y);
  popup(p, type === 'false' ? 'FALSE START' : type === 'encroach' ? 'ENCROACHMENT' : 'OFFSIDE', '#ffd23f');
  state = 'done';   // (no play: wear, star factors and stats skip it)
  endPlay(type === 'false' ? 'False start' : type === 'encroach' ? 'Encroachment' : 'Offside', los, '');
  return true;
}
function lateHit(r) {   // a hit on the QB after the ball is gone (only with penalties on: flagFlight)
  const hx = qb.x - r.x, hy = qb.y - r.y, hl = Math.hypot(hx, hy) || 1;
  tackleLunge(r, qb.x, qb.y, 0.2, 0.95 * YD); r.recoverUntil = clock + 1;
  if (r.action === 'dive' && r.act && DIVE_ST.spear) r.act.look = 'spear';   // (the late hit reads: a spear, helmet first; looks only)
  qb.action = 'down';
  qb.act = { t: 0, fall: true, back: hx * qb.face < 0, side: Math.abs(hy) > 1.5 * Math.abs(hx) ? Math.sign(hy) : 0, launch: false, vx: hx / hl * 3 * YD, vy: hy / hl * 3 * YD, angle: Math.atan2(hy, hx) };
  tackleSfx(false); try { injuryHit(qb, 'sack'); } catch (e) {}
}
// at the whistle (endPlay): the flag's result, or null (declined / none). Offense fouls: from the line, replay the down; DPI: the spot of the foul, first down;
// roughing: 15 from the line (or the end of a completed gain), first down. Half the distance to the goal when closer
function flagPenalty(kind, next) {   // every flag of the play: fouls on both teams offset (replay the down, no yards); several on one team = the worst one is enforced
  const f0 = flagPen; flagPen = null;
  if (!f0 || patMode !== null || kind === 'fg' || kind === 'fgmiss' || kind === 'punt') return null;
  const res = [f0, ...(f0.more || [])].map(f => flagOne(f, kind, next)).filter(Boolean);
  if (!res.length) return null;
  const dn = ['1st', '2nd', '3rd', '4th'][down - 1] || 'the';
  if (res.some(r => r.fouled === 'off') && res.some(r => r.fouled === 'def')) return { spot: los, dead: true, off2: true, sig: 'rfWaveOff', key: 'flag', num: '', fouled: '', yds: 0, text: `OFFSETTING PENALTIES (${res.map(r => r.name).join(' + ')}): replay ${dn} down` };
  const w = r => (r.yds || 0) + (r.first ? 10 : 0), best = res.sort((a, b) => w(b) - w(a))[0];
  if (res.length > 1) { best.text += `  (${res.length} flags: the worst one)`; best.others = res.length - 1; }   // (the banner names the enforced one, the rest declined)
  return best;
}
function flagOne(f, kind, next) {   // one flag's result, or null
  const dn = ['1st', '2nd', '3rd', '4th'][down - 1] || 'the', who = f.num ? ' #' + f.num : '', name = FLAG_NAME[f.type] || 'PENALTY', sig = FLAG_SIG[f.type];
  const P = (o) => ({ sig, num: f.num, key: PEN_KEY[f.type], name, ...o });   // (never declined here: the fouled side chooses, penChoose / the card; dead-ball fouls have no choice)
  if (f.type === 'pphold' || f.type === 'opi' || f.type === 'hold') {   // (against the offense: from the line, replay the down)
    const spot = Math.max(los - (f.type === 'hold' ? RBP.ride.yds : REF[f.type].yds) * YL, los / 2);
    return P({ spot, fouled: 'def', yds: Math.round((los - spot) / YL), text: `${name}, offense${who}: ${Math.round((los - spot) / YL)} yards, replay ${dn} down` });
  }
  if (f.type === 'dpi') {   // (against the defense: the spot of the foul, first down)
    const spot = Math.max(los + YL, Math.min(FIELD - YL, f.x));
    return P({ spot, first: true, fouled: 'off', yds: Math.round((spot - los) / YL), text: `${name}, defense${who}: ${Math.round((spot - los) / YL)} yards, FIRST DOWN` });
  }
  if (f.type === 'dhold') {   // (5 from the line, first down)
    const spot = Math.min(los + REF.dhold.yds * YL, (los + FIELD) / 2);
    return P({ spot, first: true, fouled: 'off', yds: Math.round((spot - los) / YL), text: `${name}, defense${who}: ${Math.round((spot - los) / YL)} yards, FIRST DOWN` });
  }
  if (f.type === 'false') {   // (dead ball: 5 back, replay the down)
    const spot = Math.max(los - REF.pre.yds * YL, los / 2);
    return P({ spot, dead: true, fouled: 'def', yds: Math.round((los - spot) / YL), text: `FALSE START, offense${who}: ${Math.round((los - spot) / YL)} yards, replay ${dn} down` });
  }
  if (f.type === 'offside' || f.type === 'encroach') {   // (dead ball: 5 ahead, a first down if that reaches the sticks)
    const spot = Math.min(los + REF.pre.yds * YL, (los + FIELD) / 2), first = spot + BALL_TIP >= lineToGain;
    return P({ spot, dead: true, first, fouled: 'off', yds: Math.round((spot - los) / YL), text: `${name}, defense${who}: ${Math.round((spot - los) / YL)} yards, ${first ? 'FIRST DOWN' : 'replay ' + dn + ' down'}` });
  }
  if (f.type === 'rough') {   // (15 from the end of a completed gain, else the line; first down)
    const base = kind !== 'turnover' && kind !== 'td' && Number.isFinite(next) && next > los ? next : los, spot = Math.min(FIELD - YL, base + Math.min(REF.rough.yds * YL, (FIELD - base) / 2));
    return P({ spot, first: true, fouled: 'off', yds: Math.round((spot - base) / YL), text: `${name}, defense${who}: ${Math.round((spot - base) / YL)} yards, FIRST DOWN` });
  }
  return null;
}
// --- penalty choice (v0.68; tunables REF.choose). A live-ball foul no longer settles inside endPlay: penAsk parks both outcomes on game.penQ = { text, next, kind (the
// play), pen (the enforced result), st (state at the whistle), ph 'call' | 'pick', mine ('card' = a human picks, else the CPU), rec (penChoose: the CPU's pick and the
// card's highlight), play / acc (outcome objects for the card) }; state = 'done'. penTick (update) = the referee's call (refPenCall, 07) + the announcers' foul line,
// then the choice: the card (penDraw / penClick / penKey) or the CPU after REF.choose.cpuS, shown as a banner; penResolve sets game.penPick and calls endPlay again,
// which takes the chosen result (its normal whistle: the relay walks the ball to that spot, any click skips it). proceed() waits while penQ is set. Dead-ball fouls
// (false start, offside) never get here. Online: the CPU-style pick for both sides (no guest card yet). Sims never run this code.
function penOut(o) {   // a result -> { td, turn, safety, downs, x, d, togo } (offense's view)
  if (o.pen) { const p = o.pen; return { x: p.spot, d: p.first ? 1 : down, togo: p.first ? Math.min(10, (FIELD - p.spot) / YL) : (lineToGain - p.spot) / YL, stop: true }; }
  const T = String(o.text || ''), n = o.next;
  if (o.kind === 'td' || /TOUCHDOWN/.test(T)) return { td: true };
  if (o.kind === 'turnover') { const h = allPlayers().find(p => p.hasBall && p.team === 'def'); return { turn: true, x: h ? h.x : Number.isFinite(n) ? n : los }; }
  if (Number.isFinite(n) && n <= 0) return { safety: true };
  const x = Number.isFinite(n) ? n : los, stop = /incomplete|out of bounds|pushed out|stepped out|sideline catch/i.test(T);
  if (x + BALL_TIP >= lineToGain && x > los) return { x, d: 1, togo: Math.min(10, (FIELD - x) / YL), stop };
  if (down >= 4) return { downs: true, x, stop: true };
  return { x, d: down + 1, togo: (lineToGain - x) / YL, stop };
}
function penEP(o) {   // the offense's expected points for an outcome (a rough down / distance / field position table)
  const C = REF.choose, ep1 = yd => C.ep0 + C.epK * Math.max(0, Math.min(100, yd));
  if (o.td) return 7;
  if (o.safety) return -2 - C.kickV;
  if (o.turn || o.downs) return -ep1(100 - o.x / YL);
  const yd = o.x / YL, t = Math.max(0.3, o.togo);
  if (o.d >= 4) return Math.max(yd >= C.fgYd ? C.fgV : -9, -ep1(Math.max(20, 100 - yd - C.punt)), t <= C.goYd ? ep1(yd) - C.goCost : -9);
  return ep1(yd) - (C.downK[o.d - 1] || 0) * (0.5 + t / 10);
}
function penChoose(fouled, play, pen) {   // 'accept' | 'decline' for the fouled side ('off' / 'def')
  const P = penOut(play), A = penOut({ pen }), C = REF.choose;
  if (P.td) return fouled === 'off' ? 'decline' : 'accept';   // (never take your own touchdown off the board, always take theirs)
  if (P.turn) return fouled === 'def' ? 'decline' : 'accept';   // (keep your pick / recovery; wipe out your own turnover)
  if (P.safety) return fouled === 'def' ? 'decline' : 'accept';
  if (fouled === 'off' && game.secs <= 0) return 'accept';   // (a defensive foul at 0:00: take it)
  let vP = penEP(P), vA = penEP(A);
  const late = (game.quarter === 2 || game.quarter >= 4) && game.secs <= lateS(C.lateS), offLead = game.blue - game.red, lead = fouled === 'off' ? offLead : -offLead;
  if (late && lead !== 0) {   // (the leading side wants the clock running, the trailing side wants it stopped)
    const want = lead > 0 ? 'run' : 'stop', k = C.clock * (fouled === 'off' ? 1 : -1);
    if ((want === 'stop') === !!A.stop) vA += k; if ((want === 'stop') === !!P.stop) vP += k;
  }
  return (fouled === 'off' ? vA > vP : vA < vP) ? 'accept' : 'decline';
}
function penHuman(fouled) {   // does a person pick for the fouled side?
  if (ONL.on) return false;
  if (typeof pvpOn === 'function' && pvpOn()) return true;
  return fouled === 'off' ? SIDE.ctl.off !== 'cpu' : SIDE.ctl.off === 'cpu';
}
function penWho(pen) {   // Smith' }
  if (pen.off2) return { name: 'OFFSETTING PENALTIES', on: '' };
  const T = String(pen.text || ''), head = T.split(':')[0], side = /defense/i.test(head) ? 'def' : 'off';
  let tm = ''; try { tm = teamName(side === 'off' ? 'BLUE' : 'RED'); } catch (e) {}
  const pl = pen.num ? allPlayers().find(p => String(p.num) === String(pen.num) && p.team === side) : null, nm = pl && ((pl.src && pl.src.name) || pl.name);
  return { name: head.split(',')[0].trim().toUpperCase() || 'PENALTY', on: `${tm}${pen.num ? ' #' + pen.num : ''}${nm ? ' ' + nm : ''}`.trim() };
}
function penBanner(pen, head, line) {   // every flag, for or against you, announcers on or off; line = the result ("2nd & 20 at your 25")
  game.toLock = true;   // (a flag stopped the clock: no timeout until the next snap)
  const w = penWho(pen), yd = (pen.off2 ? 'replay the down' : pen.first ? 'automatic first down' : (pen.yds || 0) + ' yards') + (line ? '  -  ' + line : '');
  showBanner((head || 'FLAG') + ': ' + w.name, '#ffd23f', '#3a2a00', (w.on ? 'on ' + w.on + '  -  ' : '') + yd + (pen.others ? `  -  ${pen.others} more declined` : ''), true);
  return w;
}
const penMine = () => (SIDE.ctl.off === 'cpu' ? 'def' : 'off');   // ("your" / "their" in a result line = your side)
function penWaved(reason) {   // a flag was thrown but comes to nothing (a kick / PAT / kickoff play, or no foul stood): say so, never silent
  showBanner('FLAG PICKED UP', '#ffd23f', '#3a2a00', 'no foul  -  the play stands', true);
  try { refPenCall({ sig: 'rfWaveOff' }); } catch (e) {}
  try { annSay('flagWaved', { pri: 3 }); } catch (e) {}
  msg = 'FLAG PICKED UP  -  no foul' + (reason ? ' (' + reason + ')' : '');
}
function penAsk(text, next, kind, pen) {   // (endPlay) park a live-ball foul; false = settle it at once (as before)
  if (tut || (rec && rec.replaying) || patMode !== null || !pen.fouled) return false;
  const play = { text, next, kind }, rec0 = penChoose(pen.fouled, play, pen);
  game.penQ = { text, next, kind, pen, st: state, t0: performance.now(), ph: 'call', mine: penHuman(pen.fouled) ? 'card' : 'cpu', rec: rec0, sel: rec0, play: penOut(play), acc: penOut({ pen }) };
  state = 'done'; doneAt = performance.now(); aim = null;
  game.penQ.who = penBanner(pen); msg = 'FLAG: ' + game.penQ.who.name + (game.penQ.who.on ? ' on ' + game.penQ.who.on : '');
  sndLater(whistle, 150);
  try { refPenCall(pen); } catch (e) {}
  try { annSay(pen.key || 'flag', { pri: 3, vars: { yd: pen.yds || 0, num: pen.num || null } }); annFlag(pen); } catch (e) {}
  return true;
}
function penTick() {   // (update, while game.penQ) the call, then the choice
  const q = game.penQ; if (!q || state !== 'done' || game.penPick) return;
  const C = REF.choose, e = (performance.now() - q.t0) / 1000;
  if (q.ph === 'call' && e >= C.callS && pclipStart()) { q.ph = 'clip'; return; }   // (the foul's own clip first)
  if (q.ph === 'clip') { if (PCLIP || (rec && rec.replaying)) return; q.ph = 'call'; q.t0 = performance.now() - C.callS * 1000; }
  if (q.ph === 'call' && e >= C.callS) { q.ph = 'pick'; q.tp = performance.now(); const w = q.who || penWho(q.pen); msg = 'FLAG: ' + w.name + (w.on ? ' on ' + w.on : '') + (q.mine === 'card' ? '  -  accept or decline?' : ''); }
  if (q.ph === 'pick' && q.mine !== 'card' && (performance.now() - q.tp) / 1000 >= C.cpuS) penResolve(q.rec);
}
function penResolve(pick) {
  const q = game.penQ; if (!q || game.penPick) return;
  const w = q.who || penWho(q.pen), acc = pick === 'accept', o = acc ? q.acc : q.play;
  let line = ''; try { line = penResLine(o, penMine()); } catch (e) {}   // (what it means now: "2nd & 20 at your 25")
  const sub = (acc ? (q.pen.first ? 'automatic first down' : (q.pen.yds || 0) + ' yards') : 'the play stands') + (line ? '  -  ' + line : '');
  showBanner((acc ? 'ACCEPTED: ' : 'DECLINED: ') + w.name, '#ffd23f', '#3a2a00', (w.on ? 'on ' + w.on + '  -  ' : '') + sub, true);
  game.penPick = pick;
  try { endPlay(q.text, q.next, q.kind); } catch (e) { console.warn(e); game.penPick = null; game.penQ = null; state = 'done'; }
  msg = (acc ? 'ACCEPTED: ' : 'DECLINED: ') + w.name + '  -  ' + sub;   // (after endPlay, so its own msg doesn't wipe it)
}
const penOrd = d => ['1st', '2nd', '3rd', '4th'][Math.max(1, Math.min(4, d)) - 1];
function penResLine(o, mine) {   // an outcome as the card shows it ("1st & 10 at the 35")
  if (o.td) return 'Touchdown'; if (o.safety) return 'Safety'; if (o.turn) return 'Turnover'; if (o.downs) return 'Turnover on downs';
  const yd = Math.round(o.x / YL), n = yd > 50 ? 100 - yd : yd, own = (yd <= 50) === (mine === 'off');
  const goal = o.x + o.togo * YL >= FIELD - 0.5 * YL, t = Math.round(o.togo);
  return `${penOrd(o.d)} & ${goal ? 'goal' : t < 1 ? 'inches' : t} at ${n === 50 ? 'the 50' : (own ? 'your ' : 'their ') + n}`;
}
const PEN_CARD = { w: 560, h: 250, bw: 240, bh: 104, gap: 24, y: 0.42 };   // (the accept / decline card, screen px)
function penRects() { const C = PEN_CARD, x0 = W / 2 - C.w / 2, y0 = H * C.y - C.h / 2, by = y0 + C.h - C.bh - 22; return { x0, y0, acc: { x: W / 2 - C.gap / 2 - C.bw, y: by, w: C.bw, h: C.bh }, dec: { x: W / 2 + C.gap / 2, y: by, w: C.bw, h: C.bh } }; }
function penDraw() {   // (end of draw(), screen) the card, for a person's pick
  const q = game && game.penQ; if (!q || q.ph !== 'pick' || q.mine !== 'card' || game.penPick || (rec && rec.replaying)) return;
  const C = PEN_CARD, R = penRects(), side = q.pen.fouled;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H); uiModal();
  ctx.translate(R.x0 + C.w / 2, R.y0 + C.h / 2); ctx.rotate(-0.012); ctx.translate(-(R.x0 + C.w / 2), -(R.y0 + C.h / 2));
  ctx.fillStyle = '#fbf6e4'; ctx.strokeStyle = '#3a3528'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.rect(R.x0, R.y0, C.w, C.h); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(R.x0 + 18, R.y0 + 16, 34, 26); ctx.strokeRect(R.x0 + 18, R.y0 + 16, 34, 26);   // (the flag)
  ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 24px monospace';
  ctx.fillText(String(q.pen.text || 'PENALTY').split(':')[0].toUpperCase().slice(0, 34), R.x0 + 64, R.y0 + 30);
  { const w = q.who || penWho(q.pen); if (w.on) { ctx.font = 'bold 17px monospace'; ctx.fillStyle = '#3a3528'; ctx.fillText(('on ' + w.on).slice(0, 44), R.x0 + 64, R.y0 + 58); } }
  ctx.font = '15px monospace'; ctx.fillStyle = '#5a5244'; ctx.fillText('Take the yards or keep the play?', R.x0 + 64, R.y0 + 84);
  for (const [k, r, lab, o] of [['accept', R.acc, 'ACCEPT', q.acc], ['decline', R.dec, 'DECLINE', q.play]]) {
    const on = q.sel === k;
    ctx.fillStyle = on ? '#fff2a8' : '#ffffff'; ctx.strokeStyle = on ? '#c98f00' : '#3a3528'; ctx.lineWidth = on ? 4 : 2;
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = k === 'accept' ? '#1f6f2e' : '#8a2a1e'; ctx.font = 'bold 26px monospace'; ctx.fillText(lab, r.x + r.w / 2, r.y + 32);
    ctx.fillStyle = '#2a2a2a'; ctx.font = '16px monospace'; ctx.fillText(penResLine(o, side), r.x + r.w / 2, r.y + 72);
    if (k === q.rec) { ctx.fillStyle = '#c98f00'; ctx.font = 'bold 13px monospace'; ctx.fillText('COACH PICK', r.x + r.w / 2, r.y - 10); }
  }
  ctx.restore();
}
function penClick(pt) {   // (pointerdown while game.penQ) true = used
  const q = game && game.penQ; if (!q) return false;
  if (q.ph !== 'pick' || q.mine !== 'card') return true;   // (nothing to press yet: the call is on)
  const R = penRects(), inR = r => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  if (inR(R.acc)) penResolve('accept'); else if (inR(R.dec)) penResolve('decline');
  return true;
}
// after the referee's call, before the choice, the tape plays only the foul (REF.flagCam.lead s before each rec.flags[i].t to REF.clip.hold s
// after it, camera on the flag's spot). Plays itself like the booth's tape (no scrub / pan / slow motion / save), nothing drawn over it (draw()), a click / tap / key
// skips it. rec.clipShown: the regular replay afterwards skips flagCam, and a flag alone no longer makes it a big play (replayWanted). Off with replays NONE / online.
let PCLIP = null;   // { fl (flags by time), i, rt (its own clock), msg, end }
const pclipOn = () => !!(PCLIP && rec && rec.replaying);
function pclipStart() {
  const q = game && game.penQ; if (!q || q.clipped) return false;
  q.clipped = true;
  if (SETTINGS.replays === 'NONE' || ONL.on || tut || pracLive() || !rec || rec.replaying || !rec.frames || rec.frames.length < 2 || !rec.flags || !rec.flags.length) return false;
  const fl = rec.flags.slice().sort((a, b) => a.t - b.t);
  PCLIP = { fl, i: 0, rt: Math.max(rec.frames[0].t, fl[0].t - REF.flagCam.lead), msg: msg, age: 0, dtR: 0, w: 0, pk: 0, sp: 1, tx: fl[0].x, ty: fl[0].y, out: null, note: null, who: q.who || null };
  startReplay(); rec.fromClick = true; rec.intro = null; rec.rewind = null; rec.rt = PCLIP.rt; rec.idx = 0;
  return true;
}
function pclipTape(dt, fr) {   // (stepReplay while pclipOn) the clip's clock
  const P = PCLIP, f = P.fl[P.i], t0 = fr[0].t, endT = fr[fr.length - 1].t, C = REF.clip, ss = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  P.age += dt; P.dtR = dt;
  if (P.out) {   // (the tape holds its last frame while the camera eases back, then the dead ball)
    P.out.t += dt; P.w = (1 - ss(P.out.t / P.out.S)) * ss(P.age / C.inS);
    if (P.out.t >= P.out.S) P.end = true;
    return Math.max(t0, Math.min(endT, P.rt));
  }
  const ft = Math.min(endT, f.t), r = C.slowRamp;   // (slow motion about the foul, eased: no step in speed)
  const slow = ss((P.rt - (ft - C.slowLead - r)) / r) * (1 - ss((P.rt - (ft + C.slowHold)) / r));
  P.sp = 1 - (1 - C.slowK) * slow;
  P.pk = 1 - ss(Math.abs(P.rt - ft) / C.pushW);
  P.w = ss(P.age / C.inS);
  P.rt += dt * P.sp;
  if (P.rt >= ft + C.hold) {
    if (P.i + 1 < P.fl.length) { P.i++; P.rt = Math.max(t0, P.fl[P.i].t - REF.flagCam.lead); }   // (the camera eases on to the next flag: pclipCam)
    else P.out = { t: 0, S: C.outS };
  }
  return Math.max(t0, Math.min(endT, P.rt));
}
function pclipCam() {   // (stepReplay's camera while pclipOn) eased in from the tape's own camera, an extra push at the foul, flag to flag without a jump
  const P = PCLIP, f = P.fl[P.i], C = REF.clip, F = REF.flagCam, k = 1 - Math.exp(-C.follow * (P.dtR || 0));
  P.tx += (f.x - P.tx) * k; P.ty += (f.y - P.ty) * k;
  camX += (P.tx - camX) * F.pan * P.w; camY += (P.ty - camY) * F.pan * P.w;
  zoom *= 1 + (F.push * (1 + (C.push - 1) * P.pk) - 1) * P.w;
}
function pclipEnd(skip) {   // (replayTick once it ran out, or a skip) back to the dead ball: the card comes next (penTick)
  const P = PCLIP; if (!P) return;
  if (!P.end && rec && rec.replaying) { if (!P.out) P.out = { t: 0, S: skip ? REF.clip.skipS : REF.clip.outS }; else P.out.S = Math.min(P.out.S, REF.clip.skipS); return; }   // (a skip / the end eases out first: pclipTape)
  PCLIP = null; if (P.note) freeCanvas(P.note);
  if (rec && rec.replaying) { camFadeStart(); endReplay(); }
  if (rec) { rec.played = false; rec.clipShown = true; rec.fromClick = false; }
  msg = P.msg; pressAt = 0;
}
function pclipNote() {   // (draw(), the pclip branch) the PENALTY REPLAY sticky note + the foul, baked once a clip
  const P = PCLIP, N = REF.clip.note; if (!P) return;
  if (!P.note) {
    const w = P.who || (game.penQ && game.penQ.who) || null, sub = w ? w.name + (w.on ? '  -  ' + w.on : '') : '';
    P.note = ctxBake(0, 0, N.w + 12, N.h + 12, () => {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(9, 9, N.w, N.h);
      ctx.fillStyle = N.paper; ctx.fillRect(4, 4, N.w, N.h); ctx.fillStyle = N.band; ctx.fillRect(4, 4, N.w, 9);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = N.ink; ctx.font = `bold ${N.font}px ${HAND_FONT}`;
      ctx.fillText('PENALTY REPLAY', 4 + N.w / 2, 4 + N.h * (sub ? 0.42 : 0.55));
      if (sub) { ctx.fillStyle = N.sub; ctx.font = `${N.subFont}px ${HAND_FONT}`; ctx.fillText(sub.length > 34 ? sub.slice(0, 33) + '.' : sub, 4 + N.w / 2, 4 + N.h * 0.78); }
    });
  }
  const pop = Math.min(1, P.age / N.pop), a = pop * P.w, s = 0.85 + 0.15 * pop, cx = W / 2, cy = TOP_BAR + N.y + N.h / 2;
  ctx.save(); ctx.globalAlpha *= Math.max(0, Math.min(1, P.out ? P.w : pop)); ctx.translate(cx, cy); ctx.rotate(N.tilt); ctx.scale(s, s);
  ctx.drawImage(P.note, -P.note._w / 2, -P.note._h / 2, P.note._w, P.note._h); ctx.restore();
  if (TOUCH) { ctx.save(); ctx.globalAlpha *= 0.7 * a; ctx.fillStyle = '#fff'; ctx.font = `13px ${HAND_FONT}`; ctx.textAlign = 'center'; ctx.fillText('tap to skip', cx, cy + N.h / 2 + 16); ctx.restore(); }
}
function penKey(code) {   // (keydown while game.penQ) arrows / A D pick a side, Enter / Space takes it; true = used
  const q = game && game.penQ; if (!q) return false;
  if (q.ph !== 'pick' || q.mine !== 'card') return true;
  if (code === 'ArrowLeft' || code === 'KeyA') q.sel = 'accept';
  else if (code === 'ArrowRight' || code === 'KeyD') q.sel = 'decline';
  else if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') penResolve(q.sel || q.rec);
  return true;
}
// the QB's fake holds the free men a beat; the zone-read key sits home on the keep threat
function rbpFrozen(d, c, dt) {
  if (!(d.rbpFrz > clock) || d.action || d.engaged || !rbpLive() || c !== rb || udCtl(d) || dist(d, c) < 1.6 * YD) return false;
  const px = d.x, py = d.y;
  if (d.rbpHome) steer(d, d.x - 0.2 * YD, d.y + (qb.y - d.y) * 0.1, d.top * 0.25, d.accel, dt);
  else steer(d, qb.x, qb.y, d.top * 0.35, d.accel, dt);
  clampField(d); setVelocity(d, px, py, dt);
  return true;
}
// after the handoff the QB carries out the boot fake (the free men bite); on a pitch he trails the back
function rbpQB(dt) {
  if (!rbpLive() || qb.action || runner === qb || !runner) return false;
  const px = qb.x, py = qb.y, s = rbp.R.s;
  if (ball.pitch) { qb.pvx = qb.pvy = 0; }   // (a pitch: he stands where he took the snap and flips it)
  else if (rb.runType === 'outside' && rbp.play !== 'pinPull') moveToward(qb, runner.x - 3 * YD, runner.y - s * YD, QB_SPEED * 0.8 * dt);   // (pin & pull: the boot fake away, below)
  else {
    if (runner.awaiting) return false;
    if (!rbp.fakeT) { rbp.fakeT = clock; for (const d of rbp.free) d.rbpFrz = Math.max(d.rbpFrz || 0, clock + RBP.fake.freeze); }
    if (clock - rbp.fakeT > RBP.fake.time) return false;
    moveToward(qb, qb.x - 0.4 * YD, qb.y - s * RBP.fake.yd * YD, QB_SPEED * 0.8 * dt);
  }
  clampField(qb); setVelocity(qb, px, py, dt); qb.face = 1;
  return true;
}
// zone read at the mesh: the key crashed on the back, so the QB (if he reads it) pulls it and runs; the back carries out the fake and lead-blocks
function rbpKeep(c) {
  return false;   // (no automatic QB keepers: the QB only runs it when you take him past the line yourself)
}
// a QB scramble out of a pass set: after RBP.scramble s nobody holds a block any more; they climb toward the ball
function rbpScramble() { for (const b of ols) if (b.assign && dl.includes(b.assign)) { b.assign = null; b.lockedTo = null; } }

// --- pass protection & pass rush ------------------------------------------------------
// protPre (every frame before the snap) reads the shown box: the Mike and the call (man / half slide / full slide). protCall (from snap, pass plays)
// hands the call out, the DL may run a stunt, an in-line TE on a route may chip. protTick (from updateLine) keeps every rusher it can account for blocked.
// Moves / counters in updateLine (pickRushMove, rushCounter).
let passProt = null;
const rushRating = d => rz(d, 'prs') + 0.5 * (rz(d, 'str') + rz(d, 'spd'));
const zc = v => Math.max(-2, Math.min(2, v || 0));
const RUSH_MOVES = { power: ['bull', 'longarm'], finesse: ['swim', 'spin', 'rip'], speed: ['speed'] };
const MOVE_TYPE = { bull: 'power', longarm: 'power', swim: 'finesse', spin: 'finesse', rip: 'finesse', speed: 'speed', inside: 'finesse',
  stutter: 'power', pushpull: 'power', hump: 'power', stack: 'power', cliprip: 'finesse', clubswim: 'finesse', chop: 'finesse', swipe: 'finesse', ispin: 'finesse', dip: 'speed', s2p: 'speed' };
const MOVE_BEAT = { power: 'str', finesse: 'blk', speed: 'spd' };   // the blocker's rating that answers each kind of rush
const MOVE_NAME = { swim: 'SWIM', spin: 'SPIN', rip: 'RIP', speed: 'EDGE', inside: 'INSIDE MOVE',
  pushpull: 'PUSH-PULL', hump: 'HUMP', cliprip: 'CLUB-RIP', clubswim: 'CLUB-SWIM', chop: 'CROSS-CHOP', swipe: 'SWIPE', ispin: 'INSIDE SPIN', dip: 'DIP & BEND' };
const RUSH_DRIVE = { bull: 2.2, longarm: 1.7, stutter: 2.2, s2p: 2, stack: 1 };   // moves that drive the blocker back (x his push on a pass rush, a run's bull shove); the rest win by getting past him
const RUSH_SPIN = { spin: 1, ispin: 1 };
const RUSH_TRY = { gap: [0.25, 0.4], spinExtra: 0.8, bull: 0.35 };   // seconds between a blocked rusher's attempts at his move (looks only); a spin waits longer; how long a bull-rush shove shows
function rushType(r) {
  if (r.rType) return r.rType;
  const z = { power: rz(r, 'str'), speed: rz(r, 'spd'), finesse: rz(r, 'prs') };
  let t = Object.keys(z).sort((a, b) => z[b] - z[a])[0];
  if (!z.power && !z.speed && !z.finesse) t = r.role === 'DE' ? (Math.random() < 0.55 ? 'speed' : 'finesse') : (Math.random() < 0.6 ? 'power' : 'finesse');   // (a non-star: by position)
  if (t === 'speed' && r.role !== 'DE' && !r.edge) t = 'finesse';   // (only an edge man bends the corner)
  return r.rType = t;
}
// his first move when he gets hands on in a pass rush, and how his blocker answers it
// a stalled rush: switch to the other kind of move (or, off a speed rush the tackle overset for, the inside counter)
// --- rush moves by the matchup (v0.81, RUSH2): his type's share, then each move by what suits his size against this blocker,
// the blocker's weak rating (MOVE_BEAT) and what he has shown this game. One Math.random a pick; no allocations.
const RM_W = new Array(16), RM_M = new Array(16), RM_TY = ['power', 'finesse', 'speed'];
const rmKey = r => r.name || (r.team + r.num);
function rushSize(m, r, b) {   // x for how his height / weight suit the move against this blocker
  const F = RUSH2, z = F.size[m]; if (!z) return 1;
  const dh = Math.max(-6, Math.min(6, (r.ht || F.ht) - ((b && b.ht) || F.htB))), bw = (b && b.wt) || F.wtB, dw = Math.max(-60, Math.min(60, (r.wt || F.wt) - bw));
  const k = z === 'reach' ? 1 + F.htK * dh : z === 'short' ? 1 - F.htK * dh : z === 'mass' ? 1 + F.wtK * dw : 1 + F.wtK * Math.max(-60, Math.min(60, F.wtB - bw)) + 0.1 * zc(rz(r, 'spd'));
  return Math.max(F.sizeMin, Math.min(F.sizeMax, k));
}
function rushSeen(m, r) {   // 1, x seen (his best move this game: the blocker expects it) or x off (a counter off it)
  const M = game.rmv && game.rmv[rmKey(r)]; if (!M || !M.best) return 1;
  if (M.best === m) return RUSH2.seen;
  const c = RUSH2.counter[M.best]; return c && c.indexOf(m) >= 0 ? RUSH2.off : 1;
}
function rushFitIn(m, r, b) {
  let k = rushSize(m, r, b) * rushSeen(m, r);
  if (m === 's2p' && b) k *= 1 + RUSH2.bail * Math.max(0, zc(rz(r, 'spd')) - zc(rz(b, 'spd')));   // (a tackle who must bail for his speed is soft in the chest)
  return k;
}
function rushShedFit(m, r, b) {   // s added to his shed time by how well the move suits the matchup
  const sk = rushSeen(m, r);
  return -RUSH2.fitK * Math.max(-1, Math.min(1, rushSize(m, r, b) - 1)) + (sk < 1 ? RUSH2.offShed : sk > 1 ? -RUSH2.offShed : 0) + pcrPtLineS();   // (pcrPtLineS: a QB Career's line trust)
}
function rushPickIn(r, b, only, from) {   // weighted pick over his types (only = one type); from = the move being countered (its counters x off)
  const t = rushType(r), canSpd = r.role === 'DE' || r.edge;
  let nT = 0; for (let i = 0; i < 3; i++) if (RM_TY[i] !== t && (RM_TY[i] !== 'speed' || canSpd)) nT++;
  let n = 0, tot = 0;
  for (let i = 0; i < 3; i++) {
    const ty = RM_TY[i]; if (only ? ty !== only : (ty === 'speed' && !canSpd && ty !== t)) continue;
    const L = RUSH2.moves[ty], c0 = from && RUSH2.counter[from];
    let S = 0; const n0 = n;
    for (let j = 0; j < L.length; j++) { if (L[j] === from) continue; const w = RUSH2.w[L[j]] * rushFitIn(L[j], r, b) * (c0 && c0.indexOf(L[j]) >= 0 ? RUSH2.off : 1); RM_W[n] = w; RM_M[n++] = L[j]; S += w; }
    const share = (only ? 1 : ty === t ? 1 - RUSH.offType : RUSH.offType / Math.max(1, nT)) * Math.max(0.3, 1 - (b ? RUSH2.weak * zc(rz(b, MOVE_BEAT[ty])) : 0));
    for (let j = n0; j < n; j++) { RM_W[j] = share * RM_W[j] / (S || 1); tot += RM_W[j]; }
  }
  if (!n) return RUSH_MOVES[t][0];
  let x = Math.random() * tot;
  for (let i = 0; i < n; i++) if ((x -= RM_W[i]) < 0) return RM_M[i];
  return RM_M[n - 1];
}
function pickRushMove(r, b) {
  const mv = r.move = rushPickIn(r, b, null, null), t = MOVE_TYPE[mv];
  r.shedAt += RUSH.shed[mv] + rushShedFit(mv, r, b) + (b && ols.includes(b) ? RUSH.react * zc(rz(b, MOVE_BEAT[t])) : 0) + (t === 'speed' ? wxRushSlow() : 0);
  if (SIDE.ctl.off !== 'cpu') r.shedAt -= (diffX('rushMv') - 1) * DIFF_HOOK.rushMvSec + (oxLive() ? DIFF_HOOK.cpuRushSec : 0);   // (CPU PASS RUSH MOVES; the computer's line wins a beat sooner against you at every level)
  if (pcrWrOn()) r.shedAt += PCR.wr.pocketS;   // (a Career receiver's game: his line holds a little longer)
}
function rushCounter(r, b) {
  r.countered = true;
  const t = MOVE_TYPE[r.move] || 'power';
  if (t === 'speed' && Math.random() < RUSH.overset * (1 + 0.3 * zc(rz(b, 'spd')))) {   // the tackle oversets for his speed: inside move, inside spin, or speed-to-power if he bails
    const I = RUSH2.inside, wi = I.inside, ws = I.ispin * rushSize('rip', r, b), wp = I.s2p * rushFitIn('s2p', r, b);
    const x = Math.random() * (wi + ws + wp);
    r.move = x < wi ? 'inside' : x < wi + ws ? 'ispin' : 's2p';
    if (Math.random() < RUSH.slideWith * rmo(b, 'blk', 0.6)) return;   // he shifts his inside hand and slides with him
    r.shedAt -= RUSH.switchGain; return;
  }
  if (zc(rz(b, MOVE_BEAT[t])) <= 0 && Math.random() < 0.5) return;   // (the move is working well enough: he keeps at it)
  const nt = t === 'power' ? 'finesse' : 'power', from = r.move;
  r.move = rushPickIn(r, b, nt, from);
  r.shedAt -= RUSH.switchGain - RUSH.react * zc(rz(b, MOVE_BEAT[nt])) - rushShedFit(r.move, r, b);
}
// a run play: stack-and-shed, rip under a reach block, swim, spin off a receiver's stalk (one Math.random, like the old bull / swim roll)
function rushRunMove(r, b) {
  const R = RUSH2.run, reach = b && (r.y - b.y) * (rb.runSide || 0) > 0, stalk = b && recs.includes(b);
  const w0 = R.stack * rushSize('bull', r, b) * (1 + 0.15 * zc(rz(r, 'str') - (b ? rz(b, 'str') : 0))), w1 = R.swim * rushSize('swim', r, b),
    w2 = R.rip * rushSize('rip', r, b) * (reach ? RUSH2.reachK : 1), w3 = R.spin * (stalk ? RUSH2.stalkK : 1);
  const x = Math.random() * (w0 + w1 + w2 + w3);
  r.move = x < w0 ? 'stack' : x < w0 + w1 ? 'swim' : x < w0 + w1 + w2 ? 'rip' : 'spin';
  if (r.move !== 'stack') r.shedAt -= DL_SWIM.runShed;   // (getting past him frees him sooner)
}
function rushMemo(r) {   // he beat his man with r.move: the blocker (and the next one) starts expecting it
  const G = game.rmv || (game.rmv = {}), k = rmKey(r), M = G[k] || (G[k] = { n: {}, best: null }), m = r.move;
  M.n[m] = (M.n[m] || 0) + 1;
  if (M.n[m] >= RUSH2.showN && (!M.best || M.n[m] > (M.n[M.best] || 0))) M.best = m;
}
const OL_REBLOCK = { lane: 2.4, hold: [0.45, 0.7], odds: 0.7 };   // a lineman between a freed rusher and the QB: lane = yd off the rusher-QB line, hold = s the new block lasts (base, random), odds = x his blocking to re-engage
function olInLane(r, b) {
  const dx = qb.x - r.x, dy = qb.y - r.y, L2 = dx * dx + dy * dy || 1, t = ((b.x - r.x) * dx + (b.y - r.y) * dy) / L2;
  return t > 0.05 && t < 1 && Math.hypot(b.x - (r.x + t * dx), b.y - (r.y + t * dy)) < OL_REBLOCK.lane * YD;
}
// --- the protection solver. PIR = this play's read before the snap; a blocker's pWant = the man the call gave him, pGap = the gap he slides to;
// a rusher's pSeen = when the line first saw something it did not expect of him (undefined = expected), blkBy = the blocker his win time is rated against
const PIR = { pid: -1, t: 0, next: 0, u: 0, mike: null, call: 'man', side: 0, pointed: null, at: 0 };
const protHelper = () => !rb.out && !rb.split && !!(rb.passBlock || !rb.route);
// the box by what each man SHOWS (his spot, a walk-up), never by d.blitz: the DL, and backers / safeties / corners close to the line and the ball
function protBox() {
  const B = [];
  for (const d of dl) B.push(d);
  for (const d of back7) if (d.x - los < PROT.boxDepth * YL && Math.abs(d.y - MID) < (PROT.boxWide + (d.walked ? PROT.walkWide : 0)) * YD) B.push(d);
  return B;
}
function protRead() {
  const cen = olAt(2);
  if (PIR.pid !== runPid) { PIR.pid = runPid; PIR.t = PIR.next = PIR.at = 0; PIR.u = Math.random(); PIR.mike = null; PIR.pointed = null; }
  const box = protBox(), score = d => (d.x - los) / YL + PROT.mikeIn * Math.abs(d.y - MID) / YD;
  const lbs = box.filter(d => !dl.includes(d)).sort((a, b) => score(a) - score(b));
  const err = Math.max(PROT.mikeMin, Math.min(PROT.mikeMax, PROT.mike - PROT.mikeZ * zc(cen ? rz(cen, 'blk') : 0)));
  PIR.mike = lbs[PIR.u < err && lbs.length > 1 ? 1 : 0] || null;   // (the center points at the wrong man: more often the worse he blocks)
  let diff = 0;
  for (const d of box) if (dl.includes(d) || d === PIR.mike || d.x - los < PROT.showDepth * YL) diff += Math.sign(d.y - MID);
  const n = ols.length + (protHelper() ? 1 : 0) + recs.filter(t => t.teBlock).length;
  let side = Math.sign(diff), call = !side ? 'man' : n > 5 && Math.abs(diff) < PROT.fullBy ? 'half' : 'full';
  if (!side && SIDE.ctl.off === 'cpu' && cpu2On() && cpu2Awr() >= CPU2.slideAwr) {   // (the computer's line slides to the best man it sees)
    const best = box.slice().sort((a, b) => rushRating(b) - rushRating(a))[0];
    if (best && (side = Math.sign(best.y - MID))) call = n > 5 ? 'half' : 'full';
  }
  if (tut) { side = 0; call = 'man'; }
  PIR.side = side; PIR.call = call;
  return box;
}
// before the snap: the read is redone as men walk up or back out (and after audibles), and the center points at the man he names (bpArm)
function protPre(dt) {
  if (state !== 'pre' || !back7 || !rb || !recs || !dl || (kickoff && kickoff.forming)) return;
  const cen = olAt(2);
  if (PIR.pid !== runPid) { protRead(); if (cen) cen.mkT = null; }
  PIR.t += dt;
  if (cen && cen.mkT != null && (cen.mkT += dt) >= PROT.pointS) cen.mkT = null;
  if (PIR.t < PIR.next) return;
  PIR.next = PIR.t + PROT.read;
  if (!cen || tut || pracLive() || allPlayers().some(q => q.fmTo)) { PIR.at = PIR.t; return; }
  protRead();
  if (cen.mkT == null && PIR.mike && PIR.mike !== PIR.pointed && PIR.t - PIR.at >= PROT.pointAfter) { PIR.pointed = PIR.mike; cen.mkT = 0; cen.mkI = back7.indexOf(PIR.mike); }
}
// the replay opens on the center's point: the tape gets those pre-snap frames (from snap, before anyone moves)
function protTape() {
  const cen = olAt(2); if (!cen || !PIR.pointed || PIR.pid !== runPid) return;
  cen.mkI = back7.indexOf(PIR.pointed);
  for (let t = 0; t < PROT.pointS; t += 1 / PROT.tapeHz) { cen.mkT = t; rec.t = t; rec.frames.push(captureFrame()); }
  rec.t = PROT.pointS;
}
// how long this blocker takes to see something new (PASS BLOCK; the back also by his pickup vision)
const protSee = b => Math.max(PROT.reactMin, Math.min(PROT.reactMax, PROT.react - PROT.reactZ * zc(rz(b, 'blk')))) /
  (b === rb ? rbVis(RB_VISION.pickup) * (abilOn(rb, 'blitzPupil') ? ABIL_FX.blitzPupil : 1) * pcrPerkK(rb, 'rbFilm') : 1);
const protLocked = (b, r) => b.lockedTo === r && dist(b, r) <= BLOCK_RANGE * 1.7;
function protCan(b, r) {   // can he get to this man before the man gets to the QB (and has he seen him)
  const lineman = ols.includes(b);
  if (r.shed && !(lineman ? !r.olHit && olInLane(r, b) : b === rb && !r.rbHit)) return false;
  if (protLocked(b, r)) return true;
  if (!pickupAhead(b, r) || (b.assign !== r && r.pSeen != null && clock < r.pSeen + ((r.stLoop || r.stCrash) && ols.some(o => abilOn(o, 'captain')) ? 0 : protSee(b)))) return false;
  const eta = dist(r, qb) / Math.max(YD, r.rush || r.speed || 0), x = r.x + (qb.x - r.x) * PROT.meet, y = r.y + (qb.y - r.y) * PROT.meet;
  return Math.hypot(b.x - x, b.y - y) <= OL_SPEED * eta + BLOCK_RANGE + PROT.slack * YD;
}
// the matching: every rusher ranked by threat (inside before outside, then time to the QB), each given at most one blocker so the most (and most
// dangerous) men are covered for the least movement; the man he is on, and the man the call gave him, count in his favour
const PM_R = [], PM_B = [], PM_V = new Float64Array(128), PM_N = new Float64Array(128), PM_C = new Int8Array(16 * 128);
function protMatch(blockers, rushers) {
  PM_B.length = PM_R.length = 0;
  for (const b of blockers) if (!b.action && !(b.stunUntil > clock) && !b.released && !(oo && oo.olStill && ols.includes(b)) && PM_B.length < 7) PM_B.push(b);
  for (const r of rushers) if (!r.action && !(r.stLoop && !r.stLoop.done) && dist(r, qb) < PROT.see * YD) PM_R.push(r);
  const inside = r => Math.abs(r.y - qb.y) < PROT.inside * YD ? 0 : 1, eta = r => dist(r, qb) / Math.max(YD, r.rush || r.speed || 0);
  PM_R.sort((a, c) => inside(a) - inside(c) || eta(a) - eta(c));
  if (PM_R.length > 16) PM_R.length = 16;
  const nb = PM_B.length, full = 1 << nb, gaps = clock < PROT.callS;
  PM_V.fill(-1e9); PM_V[0] = 0;
  for (let i = 0; i < PM_R.length; i++) {
    const r = PM_R[i], w = PROT.w - PROT.wStep * i;
    const cross = !!(r.stCrash || r.stLoop) || (r.blitz && !r.engaged && Math.abs(r.vy || 0) > PROT.crossV * YD);   // (a man crossing gaps is nobody's to hold on to: he is passed off)
    for (let m = 0; m < full; m++) { PM_N[m] = PM_V[m]; PM_C[i * 128 + m] = -1; }
    for (let j = 0; j < nb; j++) {
      const b = PM_B[j]; if (!protCan(b, r)) continue;
      const v = w - PROT.lat * Math.abs(r.y - (gaps && b.pGap != null ? b.pGap : b.y)) / YD - PROT.far * dist(b, r) / YD +
        (cross ? 0 : (b.assign === r ? PROT.stick : 0) + (protLocked(b, r) ? PROT.locked : 0)) + (b.pWant === r ? PROT.want : 0);
      for (let m = 0; m < full; m++) if (!(m & (1 << j)) && PM_V[m] + v > PM_N[m | (1 << j)]) { PM_N[m | (1 << j)] = PM_V[m] + v; PM_C[i * 128 + (m | (1 << j))] = j; }
    }
    PM_V.set(PM_N);
  }
  let m = 0;
  for (let k = 1; k < full; k++) if (PM_V[k] > PM_V[m]) m = k;
  const got = new Array(nb).fill(null);
  for (let i = PM_R.length - 1; i >= 0; i--) { const j = PM_C[i * 128 + m]; if (j >= 0) { got[j] = PM_R[i]; m ^= 1 << j; } }
  return got;
}
function protSet(b, r) { if (b.assign !== r) { b.assign = r; b.lockedTo = null; } }
function protTick(blockers, rushers) {
  const got = protMatch(blockers, rushers), on = r => blockers.filter(o => o.assign === r).length;
  for (let j = 0; j < PM_B.length; j++) if (got[j]) protSet(PM_B[j], got[j]);
  // a blocker with nobody of his own helps the neighbor who is losing soonest (the back: only once he has waited, RB_DOUBLE.after)
  for (let j = 0; j < PM_B.length; j++) {
    if (got[j]) continue;
    const b = PM_B[j], cur = b.assign;
    b.assign = null;
    let best = null, bv = 1e9;
    if (b !== rb || clock > RB_DOUBLE.after) for (const r of PM_R) {
      if (r.shed || !got.includes(r) || on(r) >= 2 || dist(r, b) > (b === rb ? RB_DOUBLE.range : PROT.help) * YD || !pickupAhead(b, r)) continue;
      const v = Math.min(r.shedAt - clock, PROT.losing) + PROT.helpFar * dist(r, b) / YD - (r === cur ? PROT.helpStick : 0);
      if (v < bv) { bv = v; best = r; }
    }
    b.assign = cur; protSet(b, best);
    if (best && !best.helped && best.shedAt < 50 && best.shedAt - clock < PRO.help.losing) { best.helped = true; best.shedAt += PRO.help.hold; }
  }
}
// a different man is blocking him now: the time he still needs is re-rated by that blocker's own ratings (rateTrenches' factors), the share already used kept
const protHold = (b, r) => { const t = rushType(r); return rmo(b, 'blk', 'shed') * rmo(b, 'sta', 'sustain') * (abilOn(b, 'strongBase') && t === 'power' ? ABIL_FX.strongBase : 1) * (abilOn(b, 'quickFeet') && t === 'speed' ? ABIL_FX.quickFeet : 1); };
function protRerate(r, eng) {
  if (!eng.length || eng.includes(r.blkBy)) return;
  if (r.blkBy && r.shedAt < 50 && r.shedAt > clock) r.shedAt = clock + (r.shedAt - clock) * protHold(eng[0], r) / protHold(r.blkBy, r);
  r.blkBy = eng[0];
}
function protCall() {
  const box = protRead(), mike = PIR.mike, side = PIR.side, call = PIR.call;
  passProt = { slide: call === 'man' ? 0 : side, orig: ols.map(o => o.assign), next: 0 };
  for (const o of ols) o.passX0 = o.x;   // (pass pro: the line holds this depth, it never steps upfield, even at a blitzing backer)
  for (const d of [...dl, ...back7]) { d.stLoop = null; d.stCrash = null; d.rType = null; d.countered = false; d.helped = false; d.tryAt = 0; d.olHit = false; d.pSeen = undefined; }
  for (const b of [...ols, ...recs, rb]) { b.chip = null; b.pWant = b.pGap = null; }
  // --- hand out the call: big on big (linemen on the DL, center and back on the backers), or gaps on the slide side
  const line = [...ols].sort((a, b) => a.y - b.y), front = [...dl].sort((a, b) => a.y - b.y), lbs = box.filter(d => !dl.includes(d) && d !== mike);
  const gap = o => o.y + side * PROT.gapStep * YD, slides = o => call === 'full' || (call === 'half' && (o === olAt(2) || Math.sign(o.y - MID) === side));
  const men = line.filter(o => o !== olAt(2));
  men.forEach((o, i) => { if (slides(o)) o.pGap = gap(o); else o.pWant = front[i] || null; });
  const cen = olAt(2);
  if (cen) { if (slides(cen)) cen.pGap = gap(cen); else cen.pWant = mike || front.filter(d => d.role === 'DT').sort((a, b) => rushRating(b) - rushRating(a))[0] || null; }
  const away = list => list.filter(d => !side || Math.sign(d.y - MID) === -side).sort((a, b) => Math.abs(b.y - MID) - Math.abs(a.y - MID));
  if (protHelper()) rb.pWant = call === 'full' ? away(front)[0] || null : away(lbs)[0] || lbs[0] || mike;
  if (rb.qcI >= 0 && back7[rb.qcI]) rb.pWant = back7[rb.qcI];   // (the QB checked him to a man)
  for (const t of recs) if (t.teBlock) t.pWant = front.find(d => d.role === 'DE' && Math.sign(d.y - MID) === Math.sign(t.y - MID)) || null;
  // the line expects the DL, the Mike and the back's man: anyone else who comes is seen late (protSee)
  for (const d of back7) if (d !== mike && d !== rb.pWant) d.pSeen = 0;
  for (const o of ols) protSet(o, o.pWant);
  const first = [...ols, ...(protHelper() ? rbL() : []), ...recs.filter(t => t.teBlock)], rushers = [...dl.filter(d => !d.dropZone), ...back7.filter(d => d.blitz)];
  for (const b of first) if (!ols.includes(b)) protSet(b, b.pWant);
  protTick(first, rushers);
  for (const d of dl) if (d.shedAt < 50) d.shedAt *= PROT.rush;
  // the back on an end holds a beat, not a tackle's worth
  if (rb.assign && rb.assign.role === 'DE' && rb.assign.shedAt < 50 && protHelper()) rb.assign.shedAt = Math.min(rb.assign.shedAt, clock + PRO.backEdge[0] + Math.random() * PRO.backEdge[1]);
  if (passProt.slide) popup(cen || qb, 'SLIDE', '#7fe3ff');
  // stunt / twist: the crasher takes a blocker across while the looper comes around into the other gap; the line passes it off by gap (protTick)
  if (!tut && Math.random() < STUNT.chance * (1 + STUNT.dcK * dcK)) {
    const ok = d => d && !d.dropZone && !udCtl(d) && ols.some(o => o !== cen && o.assign === d);
    const pairs = [[dl[0], dl[1]], [dl[1], dl[0]], [dl[3], dl[2]], [dl[2], dl[3]], [dl[1], dl[2]], [dl[2], dl[1]]].filter(([p, l]) => ok(p) && ok(l));
    if (pairs.length) {
      const [P, L] = pick(pairs);
      const B = ols.find(o => o !== cen && o.assign === P), A = ols.find(o => o !== cen && o.assign === L);
      if (A && B && A !== B) {
        P.stCrash = { y: A.y, until: clock + STUNT.loop + 0.3 }; P.shedAt += STUNT.penCost;
        L.stLoop = { until: clock + STUNT.loop, x: los - STUNT.depth * YD, y: B.y + Math.sign(B.y - L.y) * 0.5 * YD, done: false };
        P.pSeen = L.pSeen = clock + STUNT.loop * PROT.stuntShow;
        A.pWant = B.pWant = null;
      }
    }
  }
  // chip and release: an in-line tight end on a route bumps the end on his side first
  for (const te of recs.filter(t => t.isTE && !t.teBlock && t.route)) {
    const de = dl.find(d => d.role === 'DE' && !d.dropZone && Math.sign(d.y - MID) === Math.sign(te.y - MID));
    if (de && dist(te, de) < CHIP.range * YD && Math.random() < CHIP.chance) te.chip = { d: de, until: clock + CHIP.time, hit: false };
  }
}

// --- the line -----------------------------------------------------------------------

// The QB can make a rusher miss in the pocket: a well-timed juke or spin, or a stiff arm (Q held).
// the pocket QB's stiff arm (Q held): never mid-throw, and only with his off arm (the ball is in his throwing hand: a rusher on that side gets no arm)
const qbStiffOK = r => !!qb.stiff && qb.action !== 'throw' && dist(r, qb) <= STIFF_RANGE && (pcrTutSure() || ((Math.sign(r.y - qb.y) || 1) !== (qb.face || 1) * (qb.lefty ? -1 : 1)));   // (a sure rep: either side, mid-drag too)
function escapeSack(r) {
  if (abilOn(r, 'containRules') && (qb.y - MID) * (r.y - MID) > 0 && !(clock - (r.missedQB || -9) < 1)) return false;   // (Contain Rules: the QB never escapes his side)
  if (clock - (r.missedQB || -9) < 1) return true;   // already beaten, still recovering
  const juked = clock - (qb.jukeT ?? -9) < 0.4, spun = clock - (qb.spinT ?? -9) < 0.45;
  // (ratings: QB change of direction vs the rusher's speed, strength vs strength; the rusher's tackling finishes it)
  if (qb.stiffLock && qb.stiffLock.d === r) return true;   // (held off on the end of his arm: updateStiffLock decides it)
  if (qbStiffOK(r)) { const tk = stiffArm(qb, r); if (tk || (qb.stiffLock && qb.stiffLock.d === r)) return true; }   // (the carrier's stiff arm: its odds, hold-off and looks; a tackle out of it is the sack)
  const moves = rm(qb, 'spd', 'moves') / (rm(r, 'spd', 'moveResist') * rm(r, 'str', 0.09));
  const chance = Math.min(0.9, Math.max(juked ? 0.55 * moves : 0, spun ? 0.5 * moves : 0) / rm(r, 'tck', 'tackle') * rm(qb, 'awr', A5.qb.pocket) * pcrPerkK(qb, 'qbRun'));   // (awareness: he feels the rush and slips it)
  if (pcrTutSure() && !(juked || spun)) return true;   // (a Career rep that teaches a move: the rusher never sacks him, the move beats him when he does it)
  if (!((juked || spun) && pcrTutSure()) && (!chance || Math.random() >= chance)) return false;   // (a Career camp rep that teaches the move: it always works)
  r.missedQB = clock; qb.escapedAt = clock; xfEvent(qb.src, 'escape');
  for (const d of back7) if (!d.action) d.slow = Math.max(d.slow || 0, ESCAPE.slow);   // (a broken play: the coverage breaks down behind him, so the shot downfield is there)
  const kind = spun ? 'spin' : 'juke';
  const ico = missReel(qb, r, kind);   // the beaten rusher reacts like a tackler beaten by a ball carrier (juke / spin / stiff-arm reels, iconic ones)
  r.recoverUntil = clock + 0.9;
  if (!ico) popup(spun ? qb : r, spun ? 'SPUN AWAY' : 'JUKED', '#ffd94a');   // (tornado round him / broken ankle at the rusher's feet)
  return true;
}

// Pocket moves: double-tap W/S juke, R spin (Q is read as held).
// the jab's act (runner and pocket): side = the cut's way (the second key); bq / bs = balMove time / speed; k = x the sideways yards (the pocket's 1.4 / 1.6 of the runner's)
// jukeT is NOT set here: updateAction sets it (and jabT) when the cut starts, so the tackle roll judges the real cut
function jabStart(c, side, bq, bs, k) {
  const dur = JAB.dur / bq, fk = JAB.fakeS / bq;
  c.act = { t: 0, dur, fk, jab: true, side, vx: c.vx * JAB.fwd * bs, vy1: -side * JAB.fakeYd * k * YD / fk, vy2: side * JAB.cutYd * k * YD / (dur - fk), vy: 0 };
  c.act.vy = c.act.vy1;
}
function pocketAction(code, jab) {
  const p = thrower();   // the QB, or a screen catcher set up to throw
  if (p.action) return;
  if (jab && (code === 'KeyW' || code === 'KeyS') && !(p.jukeReady > clock)) {   // jab juke in the pocket (no forward carry, the pocket juke's shorter step)
    p.action = 'juke'; jabStart(p, code === 'KeyW' ? -1 : 1, 1, 1, 1.4 / 1.6); p.act.vx = 0;
    if (p === qb) qbLookPick(p, 'jab', p.act);   // (looks only: the QB's own pocket looks)
    p.jukeReady = clock + JUKE_COOLDOWN * JAB.coolK * moveCoolK(p); return;
  }
  if (code === 'KeyR' && !(p.spinReady > clock)) {
    p.action = 'spin';
    p.act = { t: 0, dur: 0.45, vx: p.vx * 0.5, vy: p.vy * 0.5 };
    p.spinT = clock; p.spinReady = clock + SPIN_COOLDOWN * moveCoolK(p);
    if (p === qb) qbLookPick(p, 'spin', p.act);
  } else if ((code === 'KeyW' || code === 'KeyS') && !(p.jukeReady > clock)) {
    const side = code === 'KeyW' ? -1 : 1;
    p.action = 'juke';
    p.act = { t: 0, dur: 0.3, vx: 0, vy: side * 1.4 * YD / 0.3 };
    p.jukeT = clock; p.jukeReady = clock + JUKE_COOLDOWN * moveCoolK(p);
    if (p === qb) qbLookPick(p, 'juke', p.act);
  }
}

// a screen pass is caught (the guards and center release downfield to block); a run play's pulling guard (set in handoff)
// a pass that has been caught and is now being run (not during the throw or while it's in the air): the line and the QB are released past the line to block downfield
const passCaught = () => state === 'run' && !isRunPlay && !kickoffPlay && !!runner && runner !== qb && !passer;
// --- screens v0.82 (SCREEN2 in 01): sell, let go, slip flat, then jobs in order out at the catch (kick out the widest, the first backer, turn back on the chase)
let SC2 = null;
function scr2Tick() {
  if (!oxLive() || isRunPlay || kickoffPlay) { SC2 = null; return; }
  if (!SC2 || SC2.pid !== runPid) {
    SC2 = { pid: runPid, man: null, side: 0, men: [], go: false, jobs: false, cx: 0, cy: 0 };
    const m = rb.route && rb.route.screen && !rb.passBlock && !rb.split ? rb : recs.find(r => r.route && r.route.screen && routeKind(r.route) !== 'bubble');
    if (m) {
      const ey = m.path && m.path.length ? m.path[m.path.length - 1][1] : m.y;
      SC2.man = m; SC2.side = Math.sign(ey - MID) || 1;
      SC2.men = ols.slice().sort((a, b) => (b.y - MID) * SC2.side - (a.y - MID) * SC2.side).slice(0, SCREEN2.men);
    }
  }
  if (!SC2.man) return;
  // they pass block like any pass play until the ball goes to the screen man (a throw to him, or one that lands near him): the call never decides for the player
  if (!SC2.go && ((state === 'flight' && ball && (tgt === SC2.man || Math.hypot(ball.tx - SC2.man.x, ball.ty - SC2.man.y) < SCREEN2.nearYd * YD)) || (state === 'run' && runner === SC2.man))) {
    SC2.go = true; SC2.cy = state === 'flight' ? ball.ty : SC2.man.y; SC2.cx = state === 'flight' ? ball.tx : SC2.man.x;
    for (const b of SC2.men) { const r = b.assign; b.assign = null; b.lockedTo = null; b.engaged = false; if (r && r.engaged && !r.action) r.engaged = false; }   // (disengage at once: the rusher keeps his momentum toward the QB)
  }
  if (SC2.go && !SC2.jobs && state === 'run' && runner === SC2.man) { SC2.jobs = true; scr2Jobs(); }
}
const scr2Man = b => !!SC2 && SC2.go && SC2.men.includes(b);
function scr2Slip(b, dt) {   // let his man go upfield, slip out flat down the line, head turned downfield
  const i = SC2.men.indexOf(b), m = SC2.man, px = b.x, py = b.y;
  b.assign = null; b.engaged = false;
  moveToward(b, Math.min(los - SCREEN2.behind * YD, SC2.cx + SCREEN2.ahead * YL), clampRouteY(SC2.cy - SC2.side * (SCREEN2.spot[0] + SCREEN2.spot[1] * i) * YD), OL_RUN * SCREEN2.slipK * dt * (abilOn(b, 'slipOut') ? ABIL_FX.slipOut : 1) * (xfOn(m, 'screenDoor') ? ABIL_FX.xfScreenDoor : 1));   // (Slip Out / Screen Door)
  b.face = 1; clampField(b); setVelocity(b, px, py, dt);
}
function scr2Jobs() {   // the catch: first man out kicks out the widest man on that side, the second takes the first backer, the third turns back on the chase
  const c = SC2.man, side = SC2.side, taken = [];
  const pickBy = (pool, f) => { let best = null, bv = -1e9; for (const x of pool) { if (!x || x.action || taken.includes(x)) continue; const v = f(x); if (v > bv) { bv = v; best = x; } } if (best) taken.push(best); return best; };
  const wide = pickBy(back7, x => x.x < c.x + 15 * YL && (x.y - MID) * side > 0 ? (x.y - MID) * side : -1e8);
  const lb = pickBy(back7, x => x.role === 'LB' ? -dist(x, c) : -1e8);
  const chase = pickBy(dl, x => -dist(x, c));
  const J = [wide, lb, chase];
  SC2.men.forEach((b, i) => { if (J[i]) { b.assign = J[i]; b.wrAt = clock; } });
}
const screenRelease = b =>state === 'run' && !isRunPlay && !!runner && runner !== qb && !!runner.route && !!runner.route.screen && (b === ols[1] || b === ols[2] || b === ols[3]);
// pass pro wears down: from `from` seconds into the play the blocks break `shed` s per s sooner, reaching full effect `ramp` s later
const OL_TIRE = { from: 1.2, ramp: 2.5, shed: 0.8 };
const PULL = { speed: 1.25, delay: 0.7 };   // pulling guard: speed x OL_RUN; the man he left is held up this long (the center / tackle slide over)
// a defender who is not rushing (a zone / man dropper, a dropping end, a peeled blitzer, a spy) never had a sack check: only the rush loop has one, so with the
// QB drifting into him he stood beside him and dropped on into coverage. Before the throw: any man on his feet, not engaged and not steered by you, inside
// SACK_RANGE, or a coverage man the QB is moving toward within POS_RULES.qbAtk.yd (less for a low-awareness man: prSkill), becomes a rusher for the rest of
// the play (blitz / dropZone off) and the rush loop's own escapeSack / holdForThrow / sack path plays him. Both teams; no new random numbers.
function qbAttack() {
  const A = POS_RULES.qbAtk; if (!dfxLive() || !qb || qb.action) return;
  const qv = Math.hypot(qb.vx || 0, qb.vy || 0);
  for (let g = 0; g < 2; g++) { const L = g ? back7 : dl;
    for (let i = 0; i < L.length; i++) { const d = L[i];
      if (!d || (g ? d.blitz : !d.dropZone) || d.action || d.engaged || udCtl(d)) continue;
      const dx = d.x - qb.x, dy = d.y - qb.y, dd = Math.hypot(dx, dy);
      let go = dd <= SACK_RANGE;
      if (!go && qv > A.v * YD && dd <= A.yd * YD * (A.lo + (1 - A.lo) * prSkill(d))) go = ((qb.vx || 0) * dx + (qb.vy || 0) * dy) / (qv * (dd || 1)) >= A.cos;
      if (!go) continue;
      if (g) Object.assign(d, { blitz: true, edge: Math.abs(d.y - MID) > 3 * YD, side: Math.sign(d.y - MID) || 1,   // (the same rusher fields a called blitzer gets: alignDefense's blitz())
        rush: (d.role === 'LB' ? 9.0 : 9.5) * YD * rm(d, 'spd', 'speed') * defTraitK(d, 'rush'), rushV: Math.hypot(d.vx || 0, d.vy || 0), push: YD, shedAt: 99, shed: false, rbHit: false, gapY: null });
      else d.dropZone = false;
      d.qbAtk = true; d.man = null;
    } }
}
// one mover for a locked-up pair (ENGAGED): the rusher's velocity (r.evx / evy) eases toward the push (wx, wy, yd/s x YD) under an acceleration
// limit and a cap from his own top speed (lower for an end riding his tackle, lower again against a stronger blocker); a new lock starts from rest
function engMove(r, wx, wy, b, edge, dt) {
  const E = ENGAGED, ot = ownTop(r), top = ot < Infinity ? ot : (r.top || 6 * YD);
  let cap = E.cap * top * (edge ? E.edge : 1);
  if (b) cap /= 1 + E.str * Math.max(0, rm(b, 'str', 'shed') - 1);
  const wl = Math.hypot(wx, wy); if (wl > cap) { wx *= cap / wl; wy *= cap / wl; }
  if (r.evx == null || clock - (r.evAt ?? -9) > 2.5 * dt) { r.evx = 0; r.evy = 0; }
  const dvx = wx - r.evx, dvy = wy - r.evy, dl = Math.hypot(dvx, dvy), mx = E.accel * dt;
  if (dl > mx) { r.evx += dvx / dl * mx; r.evy += dvy / dl * mx; } else { r.evx = wx; r.evy = wy; }
  r.x += r.evx * dt; r.y += r.evy * dt; r.evAt = clock;
}
function updateLine(dt) {
  // wrapped up mid-drag (holdForThrow): he didn't let it go in time (or let go short): the sack lands, whoever's around
  if (qb.hitBy && (state === 'drop' || state === 'pocket') && (clock >= qb.hitUntil || !aim) && !(qb.action === 'throw' && qb.act && qb.act.D)) return sack(qb.hitBy);
  if ((state === 'drop' || state === 'pocket') && passProt && !isRunPlay) for (const o of ols) if (o.passX0 != null && !o.action && o.x > o.passX0) o.x = o.passX0;   // (never steps upfield to block)
  const goal = runner || qb;
  rbpTick(dt);   // (run blocking playbook: combo climbs, pulls, cut-offs, the lead back, stalks)
  scr2Tick();   // (screens that work, SCREEN2)
  const qbScram = state === 'run' && runner === qb && !isRunPlay && !kickoffPlay;
  if (qbScram && clock >= RBP.scramble) rbpScramble();
  // on a pass the back stays in only if he isn't running a route
  // the back stays in on a pass when there's someone to pick up (a blitzer or a lineman who got loose);
  // if nobody comes by the time he's checked it, he releases into his route
  if ((state === 'drop' || state === 'pocket') && rb.protect && !rb.passBlock && !rb.pickedUp && clock > 0.9) rb.protect = false;
  const teBlockers = state === 'run' ? [] : recs.filter(r => r.teBlock);
  const blockers = state === 'run' ? [...ols, ...rbpLine()] : [...ols, ...(rb.protect || !rb.route ? rbL() : []), ...teBlockers];
  if (oo && oo.snapOnly) { const i = blockers.indexOf(oo.snapOnly); if (i >= 0) blockers.splice(i, 1); }   // (a practice rep's snapper only snaps: he never picks up the free rusher)
  for (const b of blockers) b.engaged = false;
  // a screen is caught: the interior linemen let their men go and get out in front of him
  for (const b of ols) if (screenRelease(b) && !b.released) { b.released = true; b.assign = null; b.lockedTo = null; }
  if (state === 'drop' || state === 'pocket') qbAttack();   // (a non-rusher on the QB becomes a rusher: see qbAttack)
  // while the QB has it in the pocket, blitzers rush with the line (after that they play the ball/runner)
  const rushers = state === 'drop' || state === 'pocket' ? [...dl.filter(d => !d.dropZone), ...back7.filter(d => d.blitz)] : dl;
  if (state === 'drop' || state === 'pocket') for (const d of dl) if (d.dropZone) zoneDefend(d, dt);   // (a dropping end plays his zone)
  // the QB has left the pocket: the line loses its angles and blocks start to break down
  const outOfPocket = state === 'pocket' && inPocket() === 0;
  // ...and while he's set in it, the line has its angles: blocks hold longer and the rush gets less push
  const pocketK = state === 'pocket' ? inPocket() : 0;

  // the protection: who has whom (every PROT.tick s)
  if ((state === 'drop' || state === 'pocket') && !isRunPlay) {
    if (!passProt) passProt = { slide: 0, orig: ols.map(o => o.assign), next: 0 };
    if (clock >= passProt.next) { passProt.next = clock + PROT.tick; protTick(blockers, rushers); }
  }

  // under center the QB starts a yard off the ball: while he drops (and a beat after) the line holds firmer, so nobody is on him at once
  const ucK = !shotgun && !isRunPlay && (state === 'drop' || state === 'pocket') ? Math.max(0, Math.min(1, (UNDER_CENTER.time - clock) / UNDER_CENTER.fade)) : 0;
  for (const r of rushers) {
    if (state !== 'drop' && state !== 'pocket' && state !== 'run') break;
    if (r.action) {
      if (state === 'run') pursue(r, runner, dt);
      else {
        updateAction(r, dt);
        // a lineman's dive at the QB: if he gets there, it's a sack (unless the QB beats him)
        if (r.diveQB && r.action === 'dive') {
          if (dist(r, qb) <= DL_DIVE.hit * YD && !qb.action) { r.diveQB = false; if (!escapeSack(r) && !holdForThrow(r)) return sack(r); }
          else if (r.act.t >= r.act.dur) r.diveQB = false;
        }
        if (r.action === 'dive' && r.act.t >= r.act.dur && clock >= (r.recoverUntil || 0)) getUp(r);
      }
      continue;
    }
    if (r.peel && dcPeel(r)) continue;   // (DEF_CALLS: a blitzer with a peel takes the back who leaks out)
    let px = r.x, py = r.y;
    // stunt: the crasher drives across into the next gap, taking that blocker with him
    if (r.stCrash && clock < r.stCrash.until) r.y += Math.sign(r.stCrash.y - r.y) * Math.min(Math.abs(r.stCrash.y - r.y), STUNT.crashSpd * YD * dt);
    // (a man already locked on keeps hold out to a wider range, so he doesn't flicker in and out of the block)
    let eng = blockers.filter(b => b.assign === r && !b.action && !(b.stunUntil > clock) && dist(b, r) <= BLOCK_RANGE * (b.lockedTo === r ? 1.7 : 1));
    // ...while the looper comes around behind him, nobody has him until the line passes it off (or doesn't)
    if (r.stLoop && !r.stLoop.done) {
      if (clock < r.stLoop.until && state !== 'run') eng = [];
      else {
        r.stLoop.done = true;
        const b = blockers.find(o => o.assign === r);
        if (b && state !== 'run') { if (r.shedAt < 50) r.shedAt = Math.max(r.shedAt, clock + STUNT.held[0] + Math.random() * STUNT.held[1]); popup(b, 'PICKED UP', '#7fe3ff'); }
        else popup(r, 'STUNT', '#ff9b6b');
      }
    }
    if (r.shed) eng = eng.filter(b => (b === rb && !r.rbHit) || (ols.includes(b) && !r.olHit && (state === 'drop' || state === 'pocket')));
    if (ucK > 0 && dl.includes(r) && r.role !== 'DE' && !r.edge && r.shedAt < UNDER_CENTER.minShed) r.shedAt = UNDER_CENTER.minShed;
    if (eng.includes(rb)) rb.pickedUp = true;   // he's found work: stays in for the play
    if (r.shed && !r.olHit && eng.length && eng.every(b => ols.includes(b))) {   // a lineman gets back in front of a rusher who beat his man (one try per rusher a play)
      r.olHit = true;
      if (Math.random() < Math.min(0.95, OL_REBLOCK.odds * rmo(eng[0], 'blk', 0.6))) { r.shed = false; r.shedAt = clock + OL_REBLOCK.hold[0] + Math.random() * OL_REBLOCK.hold[1]; r.move = null; r.engAt = null; r.countered = false; r.tryAt = clock + 0.3; popup(eng[0], 'RE-ENGAGED', '#7fe3ff'); }
      else eng = [];
    }
    if (eng.includes(rb) && !r.rbHit && r.shed) { r.rbHit = true; r.shed = false; r.shedAt = clock + (1 + Math.random() * 0.8) * rbVis(RB_VISION.pickup) * pcrPerkK(rb, 'rbGuard'); }
    // a blitzer who gets picked up is held a moment (the back: briefly; the center: a bit longer)
    if (r.blitz && eng.length && r.shedAt === 99) {
      const ghost = xfOn(r, 'freeBlitz') || (abilOn(r, 'blitzGhost') && r.ghostPid !== runPid && (r.ghostPid = runPid, true));   // (Free Blitz: never picked up; Blitz Ghost: not on the first try)
      if (ghost) r.shedAt = clock + ABIL_FX.ghost;
      else {
        r.shedAt = clock + 1.7 * (eng.includes(rb) ? (0.8 + Math.random() * 0.7) * rbVis(RB_VISION.pickup) : 1.3 + Math.random() * 0.8);   // picked-up blitzers stay picked up
        if (eng.includes(rb)) r.rbHit = true;
      }
    }
    r.engaged = eng.length > 0;
    if (state !== 'run') protRerate(r, eng);
    // a won block on a run: the back is past the man and his blocker(s), so the DL isn't getting there. The lineman lets go (the man is
    // slowed, not freed to chase) and climbs to the next level
    if (r.engaged && state === 'run' && isRunPlay && !r.shed && runner && !runner.awaiting) {
      // (playbook R2: the runner 2 yd past, or the man driven 3 yd past the line; R6: nothing lasts past 3 s. Then the next man within 3 yd)
      const live = rbpLive(), ob = eng.filter(b => rbpOL(b)), past = live ? RBP.hold.past * YL : CLIMB.past * YD, held = clock - (r.engAt ?? clock);
      if (ob.length && ((held > CLIMB.hold && runner.x > r.x + past && ob.every(b => runner.x > b.x + past)) || (live && (r.x > los + RBP.hold.deep * YL || held >= RBP.cap.max)))) {
        rbpLetGo(r, ob);
        if (live) for (const b of ob) b.assign = rbpNextOf(b);
      }
    }
    if (r.engaged && r.blitz) r.rushV = Math.min(r.rushV || 0, 2 * YD);   // stood up by the block
    if (r.engaged && state === 'run' && isRunPlay && eng.some(b => ols.includes(b) && tryPancake(b, r))) continue;
    // in pass pro too: a lineman can stone a rusher and put him on his back (rarer than on runs)
    if (r.engaged && !isRunPlay && (state === 'drop' || state === 'pocket') && eng.some(b => ols.includes(b) && tryPancake(b, r, PASS_PANCAKE))) continue;

    // a lineman still locked up with a blocker but right on the QB (an under-center drop, a bull rush driving his man back) has him: sack
    if (r.engaged && dist(r, qb) <= SACK_RANGE && (state === 'drop' || state === 'pocket') && !(ucK > 0 && clock < UNDER_CENTER.sackAfter)) {
      if (escapeSack(r)) continue;
      if (holdForThrow(r)) continue;
      return sack(r);
    }
    // a free lineman close behind the line dives at a QB who is getting away
    if (!r.engaged && dl.includes(r) && (state === 'drop' || state === 'pocket') && qb.x < los && !qb.action && clock >= (r.diveReady || 0) && !pcrTutSure()) {   // (a Career rep that teaches a pocket move: the rusher comes in on his feet, into the move)
      const dq = dist(r, qb), mine = udCtl(r);   // (yours dives when you press F)
      // (no diving through the linemen: any blocker standing on the lane to the QB, short of the QB himself, stops the dive)
      const lane = () => [...ols, ...rbL(), ...recs].some(b => { if (b === qb || b.action === 'down') return false; const ax = qb.x - r.x, ay = qb.y - r.y, al = ax * ax + ay * ay || 1, u = ((b.x - r.x) * ax + (b.y - r.y) * ay) / al; if (u < 0.05 || u > 0.85) return false; return Math.hypot(r.x + ax * u - b.x, r.y + ay * u - b.y) < 1.1 * YD; });
      if (dq > SACK_RANGE && dq <= DL_DIVE.range * YD && (mine ? r.diveReq && clock - r.diveReq < 0.3 : Math.random() < DL_DIVE.rate * dt) && !lane()) {
        r.diveReq = 0;
        const aimT = tackleAim(r, qb, 0.2);
        startDive(r, aimT.x, aimT.y, DL_DIVE.dur, DL_DIVE.lunge * YD);
        r.diveQB = true; r.diveReady = clock + DL_DIVE.cool; r.recoverUntil = clock + DL_DIVE.dur + 0.8;
        continue;
      }
    }
    let tx = goal.x, ty = goal.y;
    // contain: once the QB's been running it, the edge rushers rush wider and keep outside of him even after they turn
    const contain = qbHeat() * QB_RUN_STREAK.contain * YD;
    if ((r.role === 'DE' || r.edge) && state !== 'run') {
      if (!r.turned) { if (r.x > qb.x + YD) { tx = qb.x + 0.5 * YD; ty = qb.y + r.side * (DE_CONTAIN.width * YD + contain); } else r.turned = true; }
      else {
        if (contain) ty += r.side * contain * 0.5;
        // keeps his outside shoulder on a QB who is running his way: the lane to the sideline stays shut
        // (hysteresis: on above edgeSpeed, off only under edgeSpeed x hyst, so a QB drifting near the threshold doesn't flip the target every frame)
        const ru = Math.sign(qb.vy) === r.side ? Math.abs(qb.vy) / YD : 0;
        r.cutOff = ru > DE_CONTAIN.edgeSpeed || (r.cutOff && r.cutPid === runPid && ru > DE_CONTAIN.edgeSpeed * DE_CONTAIN.hyst); r.cutPid = runPid;
        if (r.cutOff) ty =qb.y + qb.vy * DE_CONTAIN.lead + r.side * DE_CONTAIN.keep * YD;
      }
    }

    // a scrambling QB: the free rushers take the angle on where he's going (cutting off the sideline), not where he is
    if (!r.engaged && (state === 'drop' || state === 'pocket')) {
      const qsp = Math.hypot(qb.vx, qb.vy);
      if (qsp > SCRAMBLE_ANGLE.speed * QB_SPEED) {
        const lead = Math.min(SCRAMBLE_ANGLE.max, dist(r, qb) / Math.max(1, r.rush || 6 * YD)), k = SCRAMBLE_ANGLE.k;
        tx = tx * (1 - k) + (qb.x + qb.vx * lead) * k; ty = ty * (1 - k) + (qb.y + qb.vy * lead) * k;
      }
    }
    if (r.blitz && !r.engaged && !r.shed && (state === 'drop' || state === 'pocket')) {
      // through the line, a blitzer takes the angle on where the QB is going to be when he gets there, not where he is (a QB sliding either way can't just step by)
      if (r.x <= los - BLITZ_GAP.depth * YD) { const lead = Math.min(0.9, dist(r, qb) / Math.max(YD, r.rushV || r.rush || 6 * YD)); tx = qb.x + qb.vx * lead; ty = qb.y + qb.vy * lead; }
      const l = blitzLane(r, tx, ty, blockers); tx = l.x; ty = l.y;
    }
    // a QB who has stopped moving: a free rusher near him drops the contain / angle and goes straight for the sack
    if (!r.engaged && (state === 'drop' || state === 'pocket') && Math.hypot(qb.vx, qb.vy) < RUSH_STILL.qbSpeed * QB_SPEED && dist(r, qb) < RUSH_STILL.range * YD) { tx = qb.x; ty = qb.y; }
    // an engaged end in pass pro: up the arc and out wide until he has bent the corner, then back at the QB, blended over ENGAGED.band and
    // taken through the eased aim below (the pair bows the line into a cup)
    if (r.engaged && !r.shed && !r.blitz && (r.role === 'DE' || r.edge) && (state === 'drop' || state === 'pocket') && !udCtl(r)) {
      const es = r.side || Math.sign(r.y - qb.y) || 1, ak = Math.max(0, Math.min(1, (r.x - qb.x - POCKET_ARC.bend * YL) / (ENGAGED.band * YL)));
      const ax = qb.x - POCKET_ARC.depth * YD, ay = Math.abs(r.y - qb.y) < POCKET_ARC.maxWide * YD ? r.y + es * POCKET_ARC.width * YD : r.y;
      tx = qb.x + (ax - qb.x) * ak; ty = qb.y + (ay - qb.y) * ak;
    }
    // (an edge rusher's aim point eases between contain / turned / cut-off / angle instead of snapping between them in one frame (the stutter); not yours)
    if ((r.role === 'DE' || r.edge) && !udCtl(r)) {
      if (r.etPid !== runPid || r.etx == null) { r.etPid = runPid; r.etx = tx; r.ety = ty; }
      const k = 1 - Math.exp(-DE_CONTAIN.ease * dt); r.etx += (tx - r.etx) * k; r.ety += (ty - r.ety) * k;
      tx = r.etx; ty = r.ety;
    }

    if (r.engaged) {
      // pass-rush move, picked when he first gets hands on: a swim beats the block sooner,
      // a bull rush drives the blocker back into the pocket (or into the ball carrier on a run)
      if (!r.move && !r.blitz) {
        r.engAt = clock;
        const runPlay = state === 'run' && runner === rb;
        if (!runPlay && state !== 'run') pickRushMove(r, eng[0]);   // pass rush: power / finesse / speed move by his ratings, answered by his blocker's
        else {
          rushRunMove(r, eng[0]);
        }
      }
      // the block is holding up against his move: he counters (switches moves; off a speed rush, the inside move)
      if ((state === 'drop' || state === 'pocket') && !r.blitz && !r.countered && r.engAt != null && clock - r.engAt > RUSH.switchAt * (xfOn(r, 'pencilSharpener') ? ABIL_FX.pencilSharpener : 1) && eng[0] && ols.includes(eng[0]) && !udCtl(r)) rushCounter(r, eng[0]);
      if ((state === 'drop' || state === 'pocket') && r.shedAt < 50 && !udCtl(r) && !(r.spinFx > 0) && !(r.swimLeft > 0) && !(r.bullFx > 0) && clock >= (r.tryAt || 0)) {   // a blocked rusher keeps working his move on the blocker (swim / rip / spin / bull), over and over, never just hugging him
    const mv = r.move || 'bull';
    rlTry(r, eng[0], mv);   // (looks only)
    r.tryAt = clock + RUSH_TRY.gap[0] + Math.random() * RUSH_TRY.gap[1] + (RUSH_SPIN[mv] ? RUSH_TRY.spinExtra : 0);
    if (RUSH_SPIN[mv]) r.spinFx = 0.5; else if (RUSH_DRIVE[mv]) r.bullFx = RUSH_TRY.bull; else { r.swimLeft = DL_SWIM.anim; r.swimSide = Math.sign(((eng[0] || {}).y || r.y) - r.y) || 1; }
  }
      if (outOfPocket && r.shedAt < 50) r.shedAt -= (SCRAMBLE_BLOCK.shed - 1) * dt;   // (99 = blitzer not yet held)
      if (pocketK > 0 && r.shedAt < 50) r.shedAt += POCKET.hold * pocketK * dt;
      if (ucK > 0 && r.shedAt < 50) r.shedAt += UNDER_CENTER.hold * ucK * dt;   // (under center: the block holds while he drops)
      if (tut && SIDE.off === 'opp' && r.shedAt < 50 && (state === 'drop' || state === 'pocket')) r.shedAt -= TUT_PROTECT * dt;
      if (r.shedAt < 50 && (state === 'drop' || state === 'pocket') && clock > OL_TIRE.from) r.shedAt -= OL_TIRE.shed * Math.min(1, (clock - OL_TIRE.from) / OL_TIRE.ramp) * dt;   // (the longer the play goes, the sooner the rush wins)
      if (udCtl(r) && userEngage(r, eng, dt)) continue;   // (you: bull rush / swim / let go)
      const rushFloor = (state === 'drop' || state === 'pocket') && !udCtl(r) && !r.srNow ? (xfOn(r, 'unblockable') ? XFX.unblockFloor : QUICK_WIN_T.floor) : 0;   // (quick, never instant: only the Speed Rusher rush being spent skips it, a lit Unblockable wins from XFX.unblockFloor)
      if (clock >= Math.max(rushFloor, r.shedAt + (eng.length > 1 && !(state === 'run' && r.runWin) ? DOUBLE_TEAM_BONUS : 0))) {   // (a run block's double is already in its matchup roll)
        r.shed = true;
        if ((state === 'drop' || state === 'pocket') && eng[0]) ppHold(r, eng[0]);   // (he grabs instead of letting go: maybe a flag)
        if ((state === 'drop' || state === 'pocket') && eng[0]) { r.beat = eng[0]; if (r.move && !udCtl(r)) rushMemo(r); if (r.pressPid !== runPid) { r.pressPid = runPid; pstOL(eng[0], 'pr'); statPx(eng[0], 'ha'); statPx(r, 'hu'); statPx(r, 'prw'); } }   // (beat his man in a pass rush: a pressure allowed)
        r.freedAt = clock;
        if (tut && udCtl(r)) tutEvent('dline');
        for (const b of eng) { b.stunUntil = clock + 0.6; b.lockedTo = null; }
        if (state === 'run' && rbpLive()) rbpBeaten(r, eng);   // (R5: the beaten blocker rides him)
        rlWin(r, eng);   // (looks only: his move's finish, the beaten blocker's look)
        if (r.move && MOVE_NAME[r.move]) {
          // arm over the top (or spun / ripped through, or around the edge) and he's past him, toward the QB or the ball carrier
          r.shedBurstT = clock + DL_SWIM.anim; r.shedBurstV = (state !== 'run' ? DL_SWIM.pass : DL_SWIM.run) * YD / DL_SWIM.anim;   // (the yards past him are run over the move's own time: added to his rush speed below)
          if (RUSH_SPIN[r.move]) r.spinFx = 0.5; else r.swimLeft = DL_SWIM.anim;
          if (eng[0]) { r.swimSide = Math.sign(eng[0].y - r.y) || 1; const b = eng[0], sd = Math.sign(r.y - b.y) || -r.swimSide; r.shedX = b.x - Math.sign(b.x - qb.x || 1) * 0.3 * YD; r.shedY = b.y + sd * RUSH_EXIT.yd * YD; }   // (he comes off the blocker's shoulder on the side the move went, never through him: RUSH_EXIT)
          popup(r, MOVE_NAME[r.move], '#ff9b6b');
        } else if (eng[0] && (state === 'drop' || state === 'pocket')) {   // (a win with no named move: a plain shed off his shoulder, the near hand clubbing him aside; never nothing)
          const b = eng[0], sd = Math.sign(r.y - b.y) || 1; r.shedX = b.x - Math.sign(b.x - qb.x || 1) * 0.3 * YD; r.shedY = b.y + sd * RUSH_EXIT.yd * YD; r.swimLeft = DL_SWIM.anim * RUSH_EXIT.plain; r.swimSide = -sd;
        }
      } else {
        // pass pro forms a pocket: the tackles ride the edge rushers wide and up the arc past the QB's depth,
        // while the guards and center anchor (interior push cut) so the middle holds for him to step up into
        const passPro = (state === 'drop' || state === 'pocket') && !r.blitz;
        const edgeMan = passPro && (r.role === 'DE' || r.edge);   // (his aim, the arc then the QB, was set above through the eased aim)
        const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy) || 1, ux = dx / d;
        // (a locked-up pair doesn't slide sideways with the QB: the lateral part of the push is cut, so they hold the line and are driven back; the edge pair keeps its arc)
        const uy = dy / d * (edgeMan ? POCKET_ARC.edgeSide : passPro ? ENGAGED_SIDE : 1);
        const runPlay = state === 'run' && runner === rb;
        const bull = RUSH_DRIVE[r.move] > 0;
        let push = runPlay ? (bull ? 0.35 * YD : r.runWin ? r.runPush : RUN_HOLE.push[runBlock]) : r.push * (bull ? (RUSH_DRIVE[r.move]) / rm(eng[0], 'str', 'shed') : 1);   // (a strong blocker anchors against the bull rush)
        if (outOfPocket) push *= SCRAMBLE_BLOCK.push;
        push *= 1 - POCKET.anchor * pocketK;
        if (passPro) push *= 1 - (1 - UNDER_CENTER.push) * ucK;   // (under center: the line anchors while the QB gets back)
        if (passPro && r.role === 'DT') push *= POCKET_ARC.inside;
        else if (passPro && (r.role === 'DE' || r.edge)) push *= POCKET_ARC.edge;
        if (passPro && eng[0] && ols.includes(eng[0])) push *= POCKET_ARC.slot[Math.min(2, Math.abs(ols.indexOf(eng[0]) - (ols.length - 1) / 2) | 0)];
        // an end who can't beat his man quickly stops forcing the issue and holds the edge (contain) on a pass play
        if (passPro && (r.role === 'DE' || r.edge) && r.engAt != null && clock - r.engAt > DE_CONTAIN.after) push *= 1 - (1 - DE_CONTAIN.slow) * Math.min(1, (clock - r.engAt - DE_CONTAIN.after) / ENGAGED.slowIn);   // (eased in)
        push /= eng.length;
        engMove(r, ux * push, uy * push, eng[0], edgeMan, dt);
        // inside run: the linemen don't just hold their men, they block them out, driving each one
        // away from the hole (up to a point) so a lane opens for the back
        // (how far depends on this play's blocking roll, and on how patient the back is being)
        // outside run: they reach him instead, everyone driven toward the inside so the edge opens up
        const outsideRun = runPlay && rb.runType === 'outside';
        const blockOut = runPlay && rb.runLane && (r.runWin ? r.runDrive > 0 : runBlock !== 'stuffed') && eng.some(b => rbpOL(b)) && !(rbpLive() && clock - (r.engAt ?? clock) >= RBP.cap.ride);   // (R6: past 2.5 s the drive becomes a ride)
        if (blockOut) {
          const holeY = rb.runLane[1][1];
          const ob = eng.filter(b => rbpOL(b)), logic = 1 + RBL.drive * ((SCHEMES[rb.scheme] || SCHEMES.insideZone).drive) * (ob.reduce((t, b) => t + (b.rbl ?? 0.5), 0) / ob.length - 0.5);   // (drive blocks / reaches: the coached line follows the aiming point)
          const drive = (outsideRun ? OUTSIDE_RUN.drive : (r.runWin ? r.runDrive : RUN_HOLE.drive[runBlock]) * (1 + RUN_PATIENCE.drive * Math.min(1, runPatience))) * logic;
          if (r.driveY0 === undefined) { r.driveY0 = r.y; r.driveAway = (rbpLive() && r.rbpDrive) || (outsideRun ? -(rb.runSide || 1) : Math.sign(r.y - holeY) || (Math.random() < 0.5 ? -1 : 1)); }
          if ((r.y - r.driveY0) * r.driveAway < drive) r.y += r.driveAway * drive * 0.85 * dt;
          r.y += (rb.runSide || 0) * RUN_FLOW.drift * YD * dt;   // the whole line flows with the play: blocks are carried the way it's going
        }
        // bull-rushed back into the runner's path: he has to stutter around it
        const driven = runPlay && eng.find(b => dist(b, runner) < 1.2 * YD);   // his blocker pushed into the runner's path
        if (runPlay && bull && driven && !r.falterDone && !runner.awaiting) {
          r.falterDone = true;
          if (Math.random() < 0.08) {
            runner.slow = Math.max(runner.slow, 0.35);
            runner.falterUntil = clock + 0.9; runner.falterK = 3;
          }
        }
        const ul = Math.hypot(ux, uy) || 1, passSt = state === 'drop' || state === 'pocket';
        let vx = ux / ul, vy = uy / ul;
        if (passSt) {   // (a rusher on top of the QB: his line to him swings with every small move, so the blocker's side of him is held)
          if (r.engUx !== undefined && dist(r, qb) < POCKET_ROOM + BLOCK_RANGE) { vx = r.engUx; vy = r.engUy; } else { r.engUx = vx; r.engUy = vy; }
        }
        eng.forEach((b, i) => {
          const off = eng.length > 1 ? (i ? 1 : -1) * 0.3 * YD : 0;
          // blocking him out: the lineman seals the hole side of his man
          // (eased in, so he slides over rather than popping)
          r.sealK = Math.min(1, (r.sealK || 0) + dt * 3);
          const seal = blockOut && ols.includes(b) && r.driveAway !== undefined ? r.driveAway * 0.5 * YD * r.sealK : 0;
          b.lockedTo = r;
          // he works over to his spot on the man at a run rather than appearing there
          let gx = r.x + vx * BLOCK_RANGE * 0.8 - vy * off, gy = r.y + vy * BLOCK_RANGE * 0.8 + vx * off - seal;   // (on the unit direction: the push's cut sideways part must not pull his spot inside the rusher)
          if (passSt) {   // (never inside the QB's body room: he gives ground out from the QB, never onto him)
            const qx = gx - qb.x, qy = gy - qb.y, ql = Math.hypot(qx, qy);
            if (ql < POCKET_ROOM) { if (ql > 1e-6) { gx = qb.x + qx / ql * POCKET_ROOM; gy = qb.y + qy / ql * POCKET_ROOM; } else { gx = qb.x - vx * POCKET_ROOM; gy = qb.y - vy * POCKET_ROOM; } }
          }
          b.x += r.evx * dt; b.y += r.evy * dt;   // (the pair moves as one: the rusher's velocity, then the rest to his spot)
          moveToward(b, gx, gy, ENGAGED.fix * dt);
          if (!b.engaged) lineClashSfx(b);   // (the lines meeting: once a play)
          b.engaged = true; b.moving = true;
        });
        // the pair face each other (a rusher driven back past his blocker flips them both)
        const fb = eng[0] ? (eng[0].x <= r.x ? 1 : -1) : -1;
        for (const b of eng) b.face = fb;
        r.moving = true; r.face = -fb;
        r.vx = r.vy = 0;
        if (state === 'run' && !r.armTried && dist(r, runner) <= CONTACT * 1.2 && !runner.action && !runner.awaiting) {
          r.armTried = true;
          // an arm tackle from a blocked man: easy to slip with any break-tackle move
          const moving = runner.truck || runner.stiff || clock - (runner.jukeT ?? -9) < 0.5 || clock - (runner.spinT ?? -9) < 0.5;
          if (Math.random() < ARM_TACKLE * (moving ? 0.35 : 1)) return tackleCarrier(runner);
          if (moving) glanceSfx();
          if (moving && !moveCalled(runner)) popup(runner, 'BROKEN TACKLE', '#ffd94a');
        }
        continue;
      }
    }
    if (state === 'run') { pursue(r, runner, dt); if (clock < (r.shedBurstT || 0) && runner) { moveToward(r, runner.x, runner.y, r.shedBurstV * dt); clampField(r); } continue; }
    if (udCtl(r)) {   // you steer him yourself; he still gets the QB if he's close enough
      userRushMove(r, dt, px, py);
      if (dist(r, qb) <= SACK_RANGE && (state === 'drop' || state === 'pocket')) {
        if (escapeSack(r)) continue;
        if (holdForThrow(r)) continue;
        return sack(r);
      }
      continue;
    }
    // a blitzer has to get going from a standstill (and builds speed again after a block); linemen fire off as before
    if (r.blitz) r.rushV = Math.min(r.rush, (r.rushV || 0) + BLITZ_ACCEL * rm(r, 'spd', 'accel') * dt);
    if (r.stLoop && clock < r.stLoop.until) { tx = r.stLoop.x; ty = r.stLoop.y; }   // (the looper comes around behind the crasher)
    else if (clock < (r.shedBurstT || 0) && r.shedX != null && Math.hypot(r.shedX - r.x, r.shedY - r.y) > 0.3 * YD) { tx = r.shedX; ty = r.shedY; }   // (the move's exit: past the blocker's shoulder first, then at the QB)
    let rv = (r.blitz ? r.rushV : r.rush) * (clock < (r.paWait || 0) ? PA_RUSH.speed : 1) * (SIDE.ctl.off === 'cpu' ? 1 : diffX('rushSpd'));
    { const E = RUSH_EXIT, sw = r.freedAt != null && clock >= r.freedAt && r.shedX != null ? clock - r.freedAt : 9;   // (a win: the move plays in place against the blocker for `hold` s, then he accelerates off the shoulder to `peak` x his rush speed and settles back to it: the old burst folded into the ramp)
      if (sw < E.hold + E.peakS) rv = sw < E.hold ? E.holdV * YD : Math.min(rv * (r.move && MOVE_NAME[r.move] ? E.peak : 1), E.acc * YD * (sw - E.hold)); }   // (a plain shed had no burst: it ramps back to his rush speed only)
    moveToward(r, tx, ty, rv * dt);   // (CPU PASS RUSH SPEED: the CPU's rushers on a PLAYER dropback; your own rushers never)
    clampField(r);
    setVelocity(r, px, py, dt);
    if (dist(r, qb) <= SACK_RANGE && (state === 'drop' || state === 'pocket')) {
      if (escapeSack(r)) continue;
      if (holdForThrow(r)) continue;
      return sack(r);
    }
  }
  // the play ended inside the rush loop (a tackle by a lineman on a return / run): the blockers stay where they are, never snapped back to
  // pocket spots off the old line of scrimmage (that was the teleport after a punt-return tackle)
  if (state !== 'drop' && state !== 'pocket' && state !== 'run') return;

  for (const b of blockers) {
    if (scr2Man(b) && b !== runner && !b.action) { if (state === 'run') updateBlocker(b, dt, OL_RUN); else scr2Slip(b, dt); continue; }   // (let go, slip out, then the jobs)
    if (b.engaged || b === runner) continue;
    if (b.action) { updateAction(b, dt); diveUp(b); continue; }
    if (oo && oo.olStill && ols.includes(b)) { b.vx = b.vy = 0; b.moving = false; continue; }   // (a Career rep with nobody to block: the line holds its set, as in the QB's reps)
    const r = b.assign;
    // on a handoff, linemen with no one left on the line climb to the second level
    if (kickoffPlay && state === 'run') { kickoffBlock(b, dt, KICKOFF.blockSpeed); continue; }
    if (rbpPuller(b, dt)) continue;   // (the pull path, flat behind the line)
    if (screenRelease(b) || passCaught() || (state === 'run' && (rbpBall() || qbScram) && (!r || r.shed || back7.includes(r) || blockMissed(b, r)))) { updateBlocker(b, dt, OL_RUN * (b.pulling ? PULL.speed : 1)); continue; }
    const px = b.x, py = b.y;
    if (b.stunUntil > clock) { b.moving = false; continue; }
    if (r && !r.shed) {
      const dx = goal.x - r.x, dy = goal.y - r.y, d = Math.hypot(dx, dy) || 1;
      const two = (state === 'drop' || state === 'pocket') && ols.includes(b) && blockers.some(o => o !== b && o.assign === r && ols.includes(o));   // (a double team: shoulder to shoulder, never stacked on one spot)
      moveToward(b, r.x + dx / d * BLOCK_RANGE * 0.9, r.y + dy / d * BLOCK_RANGE * 0.9 + (two ? (b.y >= r.y ? 0.6 : -0.6) * YD : 0), OL_SPEED * dt);
    } else if (b === rb) {
      if (r) moveToward(b, Math.max(r.x + (qb.x - r.x) * 0.25, rb.home.x - PICKUP.behind * YD), r.y + (qb.y - r.y) * 0.25, Math.max(OL_SPEED, 7 * YD) * dt);   // (he steps up into the rusher, between him and the QB: a back's feet, not a lineman's, and never a backpedal)
      else {
        // set up beside the pocket and scan; drift a little with the QB rather than shadowing him
        const sx = los - 4 * YD, sy = rb.home.y;
        moveToward(b, sx + (qb.x - sx) * 0.25, sy + (qb.y - MID) * 0.3, 2.5 * YD * dt);
      }
    } else if (ols.includes(b) && (state === 'drop' || state === 'pocket')) {
      // nobody to block or help: slide to his gap, else stand where he set or slide into his slot of a cup in front of the QB
      const order = [...ols].sort((a, c) => a.y - c.y), i = order.indexOf(b) - (ols.length - 1) / 2;
      const inside = Math.abs(i) <= 1;
      if (b.pGap != null && passProt && passProt.slide && clock < PROT.callS) moveToward(b, b.x, b.pGap, OL_SPEED * 0.5 * dt);
      else if ((pracLive() || (PRO.stand && !tut && !olScreenPlay())) && olNoMan(b, rushers)) { b.vx = b.vy = 0; b.moving = false; }   // (practice / camps: nobody to block = he stands where he set and stays; every game too, PRO.stand, not on a screen)
      else moveToward(b, Math.min(inside ? los - PRO.free.depth * YD : los, qb.x + (POCKET.cup - 0.5 * Math.abs(i)) * YD), qb.y + i * 1.1 * YD, OL_SPEED * 0.6 * dt);
    }
    clampField(b);
    setVelocity(b, px, py, dt);
    b.face = 1;
  }
  // on a pass the line can't release downfield: nobody gets more than RBP.downfield (1) yard past the line until it's thrown, or the QB has scrambled past the line
  if (!isRunPlay && !kickoffPlay && !passCaught() && !(qbScram && qb.x > los)) for (const b of ols) olHoldAt(b, los + RBP.downfield * YL);   // (not on a kickoff: that's what yanked the blockers to the returner)
  if (rbpLive() && rbp.gl && state === 'run') for (const b of ols) olHoldAt(b, los + RBP.gl.max * YL);   // (the goal line: nobody climbs past RBP.gl.max yd)
}

// A blitzer's path to (gx, gy): through his own gap in the line until he's past it, around any free blocker in his way
function blitzLane(r, gx, gy, blockers) {
  if (!ols.length) return { x: gx, y: gy };   // (a cast with no line: no gap to head for)
  if (r.gapY == null) {
    const ys = ols.map(o => o.y).sort((a, b) => a - b), gaps = [ys[0] - BLITZ_GAP.edge * YD, ys[ys.length - 1] + BLITZ_GAP.edge * YD];
    for (let i = 0; i < ys.length - 1; i++) gaps.push((ys[i] + ys[i + 1]) / 2);
    const taken = [...dl, ...back7].filter(d => d !== r && d.blitz && d.gapY != null).map(d => d.gapY);
    const free = gaps.filter(g => !taken.some(t => Math.abs(t - g) < 0.5 * YD));
    const away = g => passProt && passProt.slide && Math.sign(g - MID) === passProt.slide ? PRO.awayBias * YD : 0;   // (he goes where the protection slid away from)
    r.gapY = (free.length ? free : gaps).sort((a, b) => Math.abs(a - r.y) + away(a) - Math.abs(b - r.y) - away(b))[0];
  }
  let x = gx, y = gy;
  if (r.x > los - BLITZ_GAP.depth * YD) { x = los - BLITZ_GAP.depth * YD - YD; y = r.gapY; }   // (not through the line yet: head for the gap)
  const bl = blockers.filter(b => !b.engaged && !b.action && b.x < r.x && r.x - b.x < BLITZ_GAP.look * YD && Math.abs(b.y - r.y) < 1.1 * YD)
    .sort((a, b) => b.x - a.x)[0];
  if (bl) y = r.y + (Math.sign(r.y - bl.y) || (r.gapY >= r.y ? 1 : -1)) * BLITZ_GAP.dodge * YD;   // side-step the man in front
  return { x, y };
}

// --- defense ------------------------------------------------------------------------

// Zone defense with no idea what the offense called: drop to the landmark, squeeze
// whoever threatens it (or is heading for it), and with nobody coming, latch onto
// the nearest receiver. Deep defenders always stay over the top.
// Press man: jam at the snap; a whiff means a false step and a scramble to recover. Then he
// mirrors his man, but having started at the line he has to flip his hips when the receiver
// gets even, so anything vertical tends to beat him.
// body edge of the jammer over the receiver: a heavier, faster, stronger DB jams more often and for longer, a bigger / quicker / stronger receiver gets jammed less and for less time
const RIP = { delay: 0.08, gap: 0.1, tries: 5, base: 0.33, max: 0.75, slow: 0.4, stick: 0.2 };   // a jammed receiver rips through: first try after delay s, then every gap s (tries total); odds base x his strength / agility over the jammer's (capped at max); then he comes off at slow x the jam's slowdown and the jammer loses his grip (stick s)
const JAM_BODY = { wt: 0.12, spd: 0.5, str: 0.6, min: 0.5, max: 1.8 };
const jamBody = (r, d) => Math.max(JAM_BODY.min, Math.min(JAM_BODY.max, (1 + JAM_BODY.wt * wz(d)) / (1 + JAM_BODY.wt * wz(r)) * (rm(d, 'spd', 'speed') / rm(r, 'spd', 'speed')) ** JAM_BODY.spd / rm(r, 'str', 'jam') ** JAM_BODY.str));
const jamTime = (r, d) => (JAM.dur[0] + Math.random() * (JAM.dur[1] - JAM.dur[0])) * (r.jamMult || 1) * (d.role === 'CB' ? JAM.cb : 1) * rm(d, 'str', 'jam') * jamBody(r, d) * rm(d, 'cov', A5.cov.jam) / rm(r, 'awr', A5.wr.jam);   // (coverage: a slightly stickier jam; receiver awareness: gets off it sooner)
// a landed jam: held at the line, slowed coming off it, sometimes knocked down; the jammer stays glued to him after
// (past JAM_ZONE downfield he's rerouting a man at speed: the jam does far less)
// locked up in a jam: the two always face each other (never back to back)
function jamFace(r, d) {
  d.face = Math.sign(r.x - d.x) || -1;
  r.face = -d.face;
}
// one jam at a time: a DB whose hands are still on another receiver can't land a second
const jamBusy = (d, r) => !!d.jamOn && d.jamOnP === runPid && d.jamOn !== r && d.jamOn.jammer === d && clock < d.jamOn.jamUntil;
function landJam(r, d) {
  if (jamBusy(d, r)) return;
  const eff = r.x - los > JAM_ZONE ? JAM.far : 1;
  r.jamDone = true; r.jammer = d; r.jamUntil = clock + jamTime(r, d) * eff;
  r.ripTries = 0; r.ripAt = clock + RIP.delay;
  d.jamOn = r; d.jamOnP = runPid;
  d.jamWon = true;   // (won at the line: he covers him better the rest of the play)
  r.slow = Math.max(r.slow, JAM.after * eff * (pcrMineP(r) ? PCR.wr.jamAfter : 1));   // (a Career receiver comes off it quicker: PCR.wr)
  d.stickUntil = r.jamUntil + JAM.stick;
  r.jamFall = null; r.jamTrip = 0;
  if (pcrDbMe(d)) pcrTutDid('dbJam');   // (the jam lesson: any jam of yours that lands)
  popup(r, 'JAMMED', '#ffb36b');
  setRelFx(d, 'jamTwo', 0.45); setRelFx(r, 'jammed', REL_ANIM.jamT);   // (every jam plays the hand fight on both men, whoever landed it; relDecide's release sets its own after this)
  if (Math.random() < JAM.down * eff * (r.jamMult || 1) * rm(d, 'str', 'jam')) {
    // he loses it, but only after fighting the hands a while: then he's shoved to the turf (sit) or stumbles off it
    const at = clock + JAM.fight[0] + Math.random() * (JAM.fight[1] - JAM.fight[0]);
    r.jamFall = { at, kind: Math.random() < JAM.downSit ? 'sit' : 'stumble' };
    r.jamUntil = Math.max(r.jamUntil, at + 0.05);
    d.stickUntil = r.jamUntil + JAM.stick;
  } else if (Math.random() < JAM.trip * eff * rm(d, 'str', 'jam') / balK(r)) {
    r.jamTrip = r.jamUntil + JAM.tripAt[0] + Math.random() * (JAM.tripAt[1] - JAM.tripAt[0]);   // a beat into the route
  }
}
// press man against a deep route (isDeep) is less effective: jams land jam x as often, a good jam doesn't
// put him in phase (no stick bonus), and he trails at speed x his usual man speed
const PRESS_DEEP = { jam: 0.6, speed: 0.97 };
const DB_BACK = 0.64;   // x his man speed while a man defender is still backpedaling (before he turns and runs with the receiver)
// computer man DBs decide pedal vs flip from the receiver's break / speed (pressMan), no dice
const DB_BACKPEDAL_FRAC = DB_BACK;   // backpedal speed, x his top speed
const DB_FLIP_DELAY = 0.35;          // s of slow acceleration while he turns his hips (shorter for better coverage / agility)
const DB_BREAK_TRIGGER = 2.5;        // yd: the receiver has broken once he is this far off his stem line (or toward the DB's inside shoulder); a faster receiver also flips once the cushion is this small
const DB_PAST_HIPS = 0.3;            // yd: receiver this close to the DB's hips (or past) = full-speed pursuit
const DB_READ = { min: 0.6, max: 1.4 };   // how well a DB reads his man's break (coverage x awareness): below 1 he flips / reacts later, above 1 sooner
const dbReadK = d => Math.max(DB_READ.min, Math.min(DB_READ.max, covOf(d) * rm(d, 'cov', A5.cov.cover)));
const DB_FLIP_FAST = 0.9;           // a receiver moving faster than this x the DB's backpedal speed outruns the pedal and forces the flip at the trigger cushion
// turning the hips takes a beat: coverage + agility shorten it
// DB_GAIT: a deep man opens when a vertical threat gets within the cushion; once open (d.gtO = this play) he stays turned until the threat is
// underneath him by DB_GAIT.release yd (or it's thrown: then the zone code no longer runs this)
function dbGait(d, bp, sprint, broke) {
  const G = DB_GAIT, vert = !!bp && bp.vx > G.vert * WR_TOP;
  if (vert && d.x - bp.x < G.cushion * YD) sprint = true;
  if (d.gtO === runPid) {   // (open: only the man who turned him lets him square up again, by settling underneath him)
    const r = d.gtR;
    if (r && r.x < d.x - G.release * YD && r.vx < G.vert * WR_TOP && !(vert && bp !== r)) { d.gtO = -runPid; d.gtR = null; } else sprint = true;
  } else if (sprint && d.gtO !== -runPid) { d.gtO = runPid; d.gtR = bp || null; }
  return sprint;
}
function dbSetHips(d, want) {
  if (want !== d.hips) {
    if (d.hipWant !== want) { d.hipWant = want; d.hipAt = clock + DB_TURN.flip / (covOf(d) * rm(d, 'agi', 'cut')); }
    if (clock >= d.hipAt) d.hips = want;
  } else d.hipWant = want;
}
// zone hips + head (called from zoneDefend with the man he's carrying, `best`): eyes QB -> the receiver in his zone -> the ball; hips turn to a man entering the zone / running
// past it, square again once he's passed off at the zone edge. Never hips AND head away from the QB unless the ball is up or a vertical threat is running past.
function dbZone(d, best, sprint, Lx, Ly, R, leash, coveredBy) {
  const T = DB_TURN, p = best && best.p, flight = state === 'flight' || state === 'loose';
  if (!(state === 'pre' || state === 'drop' || state === 'pocket' || flight)) { d.lookAt = null; return; }
  const readK = covOf(d) * rm(d, 'cov', A5.cov.cover);
  const inZone = !!p && Math.hypot(p.x - Lx, p.y - Ly) < R * T.enter;
  const vert = !!p && p.vx > T.openVx * WR_TOP && p.x > d.x - T.run * YD;
  if (inZone) { if (!d.zoneSince) d.zoneSince = clock; } else d.zoneSince = 0;
  // at the edge of his zone with a teammate closer to the man: pass him off
  if (p && Math.hypot(p.x - Lx, p.y - Ly) > leash * T.edge && coveredBy(p) < Math.hypot(p.x - d.x, p.y - d.y)) { if (!d.passOff) d.passOff = clock; }
  else if (!inZone) d.passOff = 0;
  const passed = !!d.passOff && clock - d.passOff > T.pass / readK;
  let want = 'square';                                                  // pedal / sit
  if (p && !passed) {
    if (sprint && vert) want = p.x - d.x > T.trail * YD ? 'trail' : 'flipped';   // a vertical threat running past: turn and run with him
    else if (sprint || (inZone && p.vx > T.plantVx * WR_TOP)) want = 'open';     // a man entering the zone: hips to him, carry him to the edge
  }
  dbSetHips(d, want);
  d.hipSide = p ? Math.sign(p.y - d.y) || d.hipSide || -1 : d.hipSide;
  let head = 'qb';
  if (flight) head = d.eyes === 'ball' ? 'ball' : 'zone';
  else if (inZone && !passed && d.zoneSince && clock - d.zoneSince > T.read / readK) head = 'zone';
  if (!flight && d.hips !== 'square' && !vert) head = 'qb';              // (hips turned, no vertical threat: eyes stay on the QB)
  d.headTo = head;
  d.lookAt = head === 'ball' ? null : head === 'qb' ? qb : p ? p.r : null;
}
// Cover 4 pattern match: a deep corner reads #1 (the widest receiver on his side), a safety reads #2; a vertical stem turns him into a man defender (pressMan, hips and trail included),
// a short or in-breaking route leaves him in his zone where he drives on it (zoneDefend's `broke`). Reads in T.match s (/ coverage x awareness).
function patternMatch(d) {
  const T = DB_TURN, side = Math.sign(d.y - MID) || 1;
  const r = recs.filter(o => o.route && !o.teBlock && Math.sign(o.y - MID) === side).sort((a, b) => Math.abs(b.y - MID) - Math.abs(a.y - MID))[d.role === 'S' ? 1 : 0];
  if (!r || (r.x - los) / YL < T.stemDepth || (r.vx || 0) < T.stem * WR_TOP || Math.abs(r.vy || 0) > 0.5 * r.vx) { d.matchAt = 0; return; }
  if (!d.matchAt) d.matchAt = clock + T.match / (covOf(d) * rm(d, 'cov', A5.cov.cover));
  if (clock >= d.matchAt) { d.man = r; d.jamTried = true; d.passed = !!d.passed && clock - (d.passedAt ?? -9) < FACE_TURN.flipped; d.hipT = 0; d.coverOn = r; }   // (a re-match right after his hip flip never squares him up again)
}
// man hips + head (extends d.passed / hipT below: passed = the flip, this names it and adds open / trail + where his eyes are). Looks + eye odds only.
function dbHips(d, r, dt) {
  const T = DB_TURN, cush = d.x - r.x, vx = (r.vx || 0) / WR_TOP, vy = Math.abs(r.vy || 0) / WR_TOP;
  d.hipSide = Math.sign(r.y - d.y) || d.hipSide || -1;
  let want = 'square';                                                  // pedal / plant and drive (short or in-breaking routes)
  if (state === 'drop' || state === 'pocket' || state === 'flight') {
    if (-cush > T.trail * YD) want = 'trail';                           // beaten: hips to him, running his hip
    else if (d.passed || (vy > T.cross && Math.abs(r.y - d.y) < T.crossGap * YD && cush < T.open * YD)) want = 'flipped';   // even with him / he crossed his face
    else if (vx > T.openVx && cush < T.open * YD) want = 'open';        // vertical stem reaches the cushion edge
    else if (vx < T.plantVx) want = 'square';
  }
  dbSetHips(d, want);
  // head: eyes on his hip during the stem; back to the QB a beat after the receiver's head turns (earlier for better coverage); in the air the ball path (d.eyes) decides
  if (state === 'flight' || state === 'loose') { d.headTo = d.eyes === 'ball' ? 'ball' : 'man'; d.lookAt = d.headTo === 'man' ? r : null; return; }
  if (glancing(d)) { d.headTo = 'ball'; d.lookAt = qb; return; }   // (head turned to the QB: drawn as the turn to find the ball)
  if (r.relLook && clock < r.relLook) { if (!d.recTurn) d.recTurn = clock; } else d.recTurn = 0;
  const locate = d.recTurn && clock - d.recTurn > T.headDelay / covOf(d);
  d.headTo = locate ? 'ball' : 'man';
  d.lookAt = locate ? qb : r;
}
// a CPU man DB slower than his receiver: cushion yd (by how much faster the receiver is, gap = his top / the DB's - 1, full at `full`),
// flips earlier (x flip on the trigger cushions, quicker turn) once a vertical stem (vert x WR_TOP) is inside flipAt of the cushion, runs x run once turned.
// Everything scales with the difficulty's CPU COVERAGE slider (cpuCov).
const SPEED_CUSH = { minGap: 0.02, full: 0.15, yd: [5, 7], flip: 0.6, run: 0.05, vert: 0.5, flipAt: 0.85, ydMin: 3, ydMax: 8 };
function speedCushion(d, r) {
  if (!r || SIDE.ctl.off === 'cpu' || (twoP && !twoP.ai)) return null;   // (the computer's defense only)
  const rt = r.top || WR_TOP * (r.spdMult || 1), dtp = (d.zoneTop || d.top || WR_TOP), gap = rt / Math.max(1, dtp) - 1;
  if (gap <= SPEED_CUSH.minGap) return null;
  const g = Math.min(1, gap / SPEED_CUSH.full), cv = diffX('cpuCov'), S2 = SPEED_CUSH;
  return { yd: Math.max(S2.ydMin, Math.min(S2.ydMax, (S2.yd[0] + (S2.yd[1] - S2.yd[0]) * g) * cv)), flip: 1 + S2.flip * g * cv, run: 1 + S2.run * g };
}
// JAM2: he waits for the release to declare (or JAM2.wait), then picks his technique by ratings and help over the top
function jam2Ready(d, r) {
  if (r.jy0 === undefined || r.jyP !== runPid) { r.jy0 = r.y; r.jyP = runPid; }
  return clock > JAM2.wait || Math.abs(r.vy || 0) > JAM2.declare * WR_TOP || Math.abs(r.y - r.jy0) > JAM2.declYd * YD;
}
function jam2Tech(d, r) {   // (mirror = a weak jammer or past the jam zone; two-hand = strong with a safety deep on his side; else the off hand)
  const J = JAM2, z = Math.max(-2, Math.min(2, rz(d, 'str')));
  let help = false;
  for (const o of back7) if (o !== d && o.zone && o.zone.deep && !o.blitz && Math.abs(o.y - r.y) < J.helpYd * YD) { help = true; break; }
  return (d.jtk = z < J.weakZ || r.x - los > JAM_ZONE ? 'mirror' : help && z > J.strongZ ? 'two' : 'off');
}
function jam2Try(d, r, deep) {
  const J = JAM2, far = r.x - los > JAM_ZONE, tech = jam2Tech(d, r);
  if (tech === 'mirror') { d.stickUntil = deep && far ? 0 : clock + JAM.stick * J.stick; return; }   // (no contact: he mirrors, in phase)
  const T = tech === 'two' ? J.two : J.off;
  if (dist(d, r) <= JAM_RANGE * 1.6 && (Math.random() < JAM.chance * T[0] * (deep ? PRESS_DEEP.jam : 1) * rm(d, 'str', 'jam') / rm(r, 'agi', 'jamEvade') * jamBody(r, d) * (abilOn(d, 'strongJam') ? ABIL_FX.strongJam : 1) || abilOn(d, 'jammer'))) {
    const jm = r.jamMult; r.jamMult = (jm || 1) * T[1]; landJam(r, d); r.jamMult = jm;   // (rerouted: held longer by a two-hand jam, less by the off hand)
  } else {
    d.falseStepUntil = clock + JAM.missStep * (tech === 'two' ? J.two[2] : 1);
    if (tech === 'two') d.jbP = runPid;   // (beaten: he starts the route out of phase)
  }
}
function pressMan(d, dt) {
  if (!d.action && stumbleRecover(d, dt)) return;
  const r = d.man, px = d.x, py = d.y;
  if (oo && oo.hip && pcrHipRide(d, r, dt)) return;   // (a Career push-off rep: he rides the receiver's hip until the push)
  dbHips(d, r, dt);
  const deep = r.route && r.route.pts && isDeep(r.route);
  d.coverOn = r;
  if (!d.jamTried && r.rel && r.rel.press && !r.rel.decided && (state === 'drop' || state === 'pocket')) {
    // the receiver's release is on: he stays square on him, mirrors his feet and waits to get hands on (relDecide rolls it)
    moveToward(d, r.x + JAM_RANGE * 0.8, d.y + (r.y - d.y) * Math.min(1, 7 * dt), 3.5 * YD * dt);
    setVelocity(d, px, py, dt); d.face = -1; d.moving = true;
    return;
  }
  const j2 = dfxLive() && !udCtl(d);
  if (j2 && !d.jamTried && !jam2Ready(d, r)) {   // (JAM2: patience: square on him, feet mirrored, until he shows inside or outside)
    moveToward(d, r.x + JAM_RANGE * 0.8, d.y + (r.y - d.y) * Math.min(1, 7 * dt), 3.5 * YD * dt);
    setVelocity(d, px, py, dt); d.face = -1; d.moving = true;
    return;
  }
  if (!d.jamTried && j2) { d.jamTried = true; jam2Try(d, r, deep); }
  if (!d.jamTried && (clock > 0.5 || dist(d, r) <= JAM_RANGE * 1.2)) {
    d.jamTried = true;
    const far = r.x - los > JAM_ZONE;
    // past 5 yards he usually doesn't bother: he just glues himself to the man instead
    if (far && Math.random() > JAM.farTry) d.stickUntil = deep ? 0 : clock + JAM.stick;
    else if (dist(d, r) <= JAM_RANGE * 1.6 && (Math.random() < JAM.chance * (deep ? PRESS_DEEP.jam : 1) * rm(d, 'str', 'jam') / rm(r, 'agi', 'jamEvade') * jamBody(r, d) * (abilOn(d, 'strongJam') ? ABIL_FX.strongJam : 1) || abilOn(d, 'jammer'))) landJam(r, d);   // (Strong Jam: more jams land; Jammer: his always do)
    else {
      d.falseStepUntil = clock + JAM.missStep;
    }
  }
  if (clock < (r.jamUntil || 0) && r.jammer === d) {      // riding him at the line
    moveToward(d, r.x + JAM_RANGE * 0.8, r.y, 3 * YD * dt);
    setVelocity(d, px, py, dt);
    d.engaged = true; d.moving = true; jamFace(r, d);
    return;
  }
  d.engaged = false;
  const rc = rrTick(d);   // (ROUTE_READ: his commit spot; a wrong commit's bite sets falseStepUntil)
  if (clock < d.falseStepUntil) {                          // lunged at air: stumbling the wrong way
    d.x -= 0.6 * YD * dt;
    d.y += (d.lungeY || 0) * 1.4 * YD * dt;                 // (bit on a release fake: toward its side)
    d.svx = d.svy = 0;
    setVelocity(d, px, py, dt); d.face = -1;
    return;
  }
  // after a good jam he's already in phase: no hip flip, a fresher read, and a step quicker to stay on him
  const stick = clock < (d.stickUntil || 0);   // (a landed jam keeps him in phase the whole route, deep ones too)
  const i = [...recs, rb].indexOf(r), P = perceive(i, lagOf(d) * (stick ? JAM.stickLag : 1) * rrLag(d));   // (ROUTE_READ: read right = a shorter lag)
  if (clock < (d.brkT || 0) || d.brkY0 == null) d.brkY0 = P.y;   // (new play: the stem line is where he first lines up)
  d.brkT = clock;
  const sc = speedCushion(d, r);
  if (!d.passed) {
    const sk = dbReadK(d), cushY = d.x - P.x, rs = Math.hypot(P.vx, P.vy), pedal = effTop(d, d.zoneTop) * DB_BACKPEDAL_FRAC;   // (sk: a worse DB reads the break late and flips late)
    const away = Math.sign(P.y - d.y) * P.vy > 0.3 * WR_TOP, inside = Math.sign(MID - d.y) === Math.sign(P.y - d.y) && Math.abs(P.vy) > 0.3 * WR_TOP;   // (moving off him / toward the inside shoulder)
    const broke = Math.abs(P.y - d.brkY0) > DB_BREAK_TRIGGER / sk * YD && (away || inside) && P.vx > -0.2 * WR_TOP && cushY < DB_BREAK_TRIGGER * 2 * sk * YD;
    const outrun = P.vx > DB_FLIP_FAST * pedal && cushY < DB_BREAK_TRIGGER * sk * YD * (rs / Math.max(pedal, 1)) * (sc ? sc.flip : 1);   // (faster receiver = flips earlier; a faster man than him earlier still)
    const early = !!sc && P.vx > SPEED_CUSH.vert * WR_TOP && cushY < sc.yd * YL * SPEED_CUSH.flipAt;   // (outmatched for speed: turns and runs as soon as a vertical stem eats into his cushion)
    if (P.x > d.x - DB_PAST_HIPS * sk * YD) { d.passed = true; d.hipT = stick ? 0 : DB_FLIP_DELAY; }   // past his hips: turn and full-speed pursuit
    else if (!stick && (broke || outrun || early)) { d.passed = true; d.hipT = DB_FLIP_DELAY / (covOf(d) * rm(d, 'agi', 'cut')) / (sc ? sc.flip : 1); }   // read the break / the speed: open the hips and run with him after a short turn
  }
  d.hipT = (d.hipT || 0) - dt;
  const accel = d.accel * (d.hipT > 0 ? 0.35 : 1) * (stick ? JAM.stickAccel : 1);
  const lead = cpuDK(d, 'dbLead') * (stick ? JAM.stickLead : 1);
  let mx = P.x + P.vx * lead - (stick ? JAM.hipGap : 0);
  if (sc && !d.passed && !stick) mx = Math.max(mx, P.x + sc.yd * YL);   // (slower than his man: plays off, keeping his cushion until he flips)
  if (!d.passed && !stick && d.x - P.x > CUSHION.keep * YL) {   // (playing off: patient, reads him from his cushion instead of closing it; a better cover man gives up less)
    const disc = Math.max(0, Math.min(1, CUSHION.base + CUSHION.per * (covOf(d) - 1)));
    mx = Math.max(mx, d.x - (1 - disc) * CUSHION.creep * YD);
  }
  if (rc) d.passed = true;   // (ROUTE_READ: committed = runs to the break instead of pedalling)
  steer(d, rc ? RRQ.x : mx, rc ? RRQ.y : P.y + P.vy * lead + Math.sign(MID - P.y) * (stick ? 0.55 : 0.4) * YD, Math.min(d.zoneTop, d.zoneTop * COVER.manSpeed * covSpeed(d) * (stick ? JAM.stickSpeed : 1) * (deep ? PRESS_DEEP.speed : 1) * (d.passed ? (sc ? sc.run : 1) : DB_BACKPEDAL_FRAC)), accel, dt);   // (a man never runs faster than his rated top: manSpeed / covSpeed steer him; backpedaling is slower than running: a receiver with a head of steam gets even, and he has to flip his hips and run with him)
  clampField(d);
  setVelocity(d, px, py, dt);
  if (!d.passed) { d.face = -1; d.passedAt = null; } else if (d.passedAt == null) d.passedAt = clock;
}

// where an idle underneath backer goes (LB_WORK): the throwing lane to the most open man near his zone, or depth; kept inside his box
function lbWork(d, seen, Lx, Ly, coveredBy, doubled) {
  const W = LB_WORK;
  let pick = null, pickS = 0;   // (no objects: the pick in locals, the answer in LBW_OUT)
  for (const p of seen) {
    const fromL = Math.hypot(p.x - Lx, p.y - Ly), c = coveredBy(p);
    if (fromL > W.look * YD || p.x < los + YL || c < ZONE_HELP.covered * YD || doubled(p)) continue;
    const s = Math.min(c, ZONE_HELP.openCap * YD) - fromL * W.distK;
    if (!pick || s > pickS) { pick = p; pickS = s; }
  }
  let x = Lx + W.sink * YL, y = Ly;
  if (pick) {
    const p = pick, lx = qb.x - p.x, ly = qb.y - p.y, l = Math.hypot(lx, ly) || 1;
    x = p.x + lx / l * W.lane * YD; y = p.y + ly / l * W.lane * YD;
  }
  x = Math.max(Lx - YL, Math.min(Lx + W.depth * YL, x));
  y = Math.max(Ly - W.width * YD, Math.min(Ly + W.width * YD, y));
  const o = LBW_OUT; o.x = x; o.y = y; o.r = pick ? pick.r : null; return o;
}
const LBW_OUT = { x: 0, y: 0, r: null };

const BUST = { open: 5, minX: 3, reach: 14, leash: 2.4 };   // busted coverage net (yd): open = nobody this close, minX = past the line, reach = how far the helper comes from, leash x zone radius
// off-man patience: with more than keep yd of cushion a DB doesn't come up at his man before the break; discipline = base + per x (coverage - 1), 0..1;
// the rest x creep yd is how far he still drifts toward him
const CUSHION = { keep: 3, base: 0.8, per: 1.2, creep: 1.6 };
const SAFETY_STRIP = { minDepth: 8, hold: 0.9 };   // a deep safety only reacts to a man this many yards past the line inside his strip; he stays within `hold` of the strip's half-width
// deep zone discipline: before the throw a deep defender never comes downhill (on = the rule; give = yd he may still step up; floor = shallowest depth, yd past
// the line). Among threats he leans to the least covered (openW x yd to the nearest teammate, capped at openCap); two verticals closer than split yd are split.
const DEEP_HOLD = { give: 0.6, floor: 9, openW: 0.6, openCap: 8, split: 12 };
// deep men feel a route that LOOKS vertical early: a man pushing upfield at over vx x his top speed and past `early` yd is a deep threat (even before the strip's
// minDepth), scored by his upfield speed (score x vx s); while he's carrying it the deep man bails to stay on top: over s of his run ahead + cushion yd
const VERT_CARRY = { vx: 0.6, early: 4, score: 1.1, over: 0.7, cushion: 2.5 };
function zoneDefend(d, dt) {
  if (d.action) return updateAction(d, dt);   // e.g. on the seat of his pants
  if (fooled(d, dt)) return;
  // the spy plays his zone like any linebacker while the QB is in the pocket; once the QB scrambles out he shadows him
  // (coming up as the QB nears the line) and, with a loose receiver close by, plays the QB and that man at once
  if (d.spy && !isRunPlay && state === 'pocket' && inPocket() === 0) {
    const px = d.x, py = d.y;
    const near = Math.max(0, Math.min(1, (qb.x - (los - SPY.deep * YL)) / (SPY.deep * YL)));   // 0 = QB deep, 1 = at the line
    let tx = los + QB_RUN_STREAK.spyDepth * YL + (qb.x + SPY.close * YL - (los + QB_RUN_STREAK.spyDepth * YL)) * near, ty = qb.y;
    let free = null, fb = 0;   // (one pass, no arrays: the nearest loose man, first of equals as the stable sort gave)
    for (let i = 0, n = recs.length; i <= n; i++) {
      const r = i < n ? recs[i] : rb;
      if (!(r.route && !r.teBlock && Math.hypot(r.x - d.x, r.y - d.y) < SPY.reach * YD) || zdNear(d, r, SPY.open * YD)) continue;
      const h = Math.hypot(r.x - d.x, r.y - d.y); if (!free || h < fb) { free = r; fb = h; }
    }
    if (free) { tx = tx * (1 - SPY.split) + free.x * SPY.split; ty = ty * (1 - SPY.split) + free.y * SPY.split; }
    steer(d, tx, ty, d.top * 0.85, d.accel, dt);
    clampField(d); setVelocity(d, px, py, dt); d.face = -1; d.eyes = free ? 'receiver' : 'qb';
    return;
  }
  // a QB who's out of the pocket and running: the more scrambles they've seen from him, the more the shallow zone defenders leave
  // their drops to take him on (a little less coverage, a little more QB)
  const lookRun = qbLooksRun();
  if (!isRunPlay && state === 'pocket' && !d.man && !(d.zone && d.zone.deep) && !tut && ((Math.hypot(qb.vx, qb.vy) > 0.4 * QB_SPEED && qb.x > los - 14 * YL && inPocket() === 0) || lookRun)) {
    if (d.scrRoll == null) d.scrRoll = Math.random();
    if (d.scrRoll < Math.min(1, SCRAMBLE_D.pull + 0.2 * qbHeat() + (lookRun ? SCRAMBLE_D.pullLook : 0)) && dist(d, qb) < 14 * YD) {
      const px = d.x, py = d.y, lead = Math.min(0.8, dist(d, qb) / Math.max(YD, d.top || 8 * YD));
      steer(d, qb.x + qb.vx * lead, qb.y + qb.vy * lead, d.top * 0.9, d.accel, dt);
      clampField(d); setVelocity(d, px, py, dt); d.face = -1; d.eyes = 'qb';
      return;
    }
  }
  if (!isRunPlay && (state === 'drop' || state === 'pocket') && clock < (d.paBiteUntil || 0)) {   // bit on play action: downhill at the mesh
    const px = d.x, py = d.y;
    steer(d, Math.max(los + 1 * YL, d.x - 3 * YD), d.y + (qb.y - d.y) * 0.3, d.top * PLAY_ACTION.speed, d.accel, dt);
    clampField(d); setVelocity(d, px, py, dt); d.face = -1;
    dbSetHips(d, 'square'); d.headTo = 'qb'; d.lookAt = qb;   // (bitten: hips square, eyes on the QB's hand)
    return;
  }
  if (covMatch(coverage) && !d.man && !d.blitz && d.zone && d.zone.deep && (d.role === 'CB' || d.role === 'S') && (state === 'drop' || state === 'pocket')) patternMatch(d);
  if (stumbleRecover(d, dt)) return;
  if (d.man && (state === 'drop' || state === 'pocket' || state === 'flight')) return pressMan(d, dt);
  const jam = recs.find(r => r.jammer === d && clock < (r.jamUntil || 0));
  if (jam && (state === 'drop' || state === 'pocket')) {
    const px = d.x, py = d.y;
    moveToward(d, jam.x + JAM_RANGE * 0.8, jam.y, 3 * YD * dt);
    setVelocity(d, px, py, dt);
    d.engaged = true; d.moving = true; jamFace(jam, d);
    return;
  }
  d.engaged = false;
  const zd0 = ZD_D; ZD_D = d; ZD_DEP++;
  try { zoneDefendZone(d, dt); } finally { ZD_D = zd0; ZD_DEP--; }
}
// the zone part of zoneDefend, with no allocation a step: seen = a reused scratch array of reused objects (perceive writes into them),
// best = one scratch object, single-pass min loops (strict <: the first of equals, as the stable sort()[0] gave), module-level helpers reading ZD_D (the man).
let ZD_D = null, ZD_DEP = -1;
const ZD_F = [];
const zdFrame = () => ZD_F[ZD_DEP] || (ZD_F[ZD_DEP] = { seen: [], pool: [], best: { p: null, score: 0, boundary: undefined, attach: undefined }, strip: { cy: 0, rx: 0, ry: 0 } });
function zdBest(F, p, score, boundary, attach) { const b = F.best; b.p = p; b.score = score; b.boundary = boundary; b.attach = attach; return b; }
function zdSeen(F, d) {
  const out = F.seen, pool = F.pool, lag = lagOf(d), n = recs.length; out.length = 0;
  for (let i = 0; i <= n; i++) {
    const r = i < n ? recs[i] : rb;
    if ((r === rb && !rb.route) || r.teBlock) continue;
    const k = out.length, o = pool[k] || (pool[k] = { x: 0, y: 0, vx: 0, vy: 0, r: null });
    perceive(i, lag, o); o.r = r; out.push(o);
  }
  return out;
}
function zdNear(d, r, lim) { for (let o, _k1 = 0; _k1 < back7.length && ((o = back7[_k1]), true); _k1++) if (o !== d && !o.blitz && !o.action && Math.hypot(o.x - r.x, o.y - r.y) < lim) return true; return false; }
// (the old closures, now one function each: the same sums in the same order)
const zdDoubled = (p, deepOnly) => { const d = ZD_D; for (let o, _k2 = 0; _k2 < back7.length && ((o = back7[_k2]), true); _k2++) if (o !== d && !o.blitz && !o.action && o.coverOn === p.r && (!deepOnly || (o.zone && o.zone.deep)) && Math.hypot(o.x - p.x, o.y - p.y) <= Math.hypot(d.x - p.x, d.y - p.y) + 0.5 * YD) return true; return false; };
const zdCov = p => { const d = ZD_D; let m = Infinity; for (let o, _k3 = 0; _k3 < back7.length && ((o = back7[_k3]), true); _k3++) { if (o === d || o.blitz || o.action) continue; m = Math.min(m, Math.hypot(o.x - p.x, o.y - p.y)); } return m; };
const zdSettled = p => Math.hypot(p.vx, p.vy) < SETTLE.still * YD && p.x > los + 2 * YL && clock > 1;
const zdInStrip = (strip, p) => !strip || Math.abs(p.y - strip.cy) < strip.ry;
function zdCloser(d, p, cover) { for (let o, _k4 = 0; _k4 < back7.length && ((o = back7[_k4]), true); _k4++) if (o !== d && !o.blitz && !o.action && (!cover || o.coverOn === p.r) && Math.hypot(o.x - p.x, o.y - p.y) < Math.hypot(d.x - p.x, d.y - p.y)) return true; return false; }
function zdNearSettled(F, d, cover) {   // (the nearest settled man within SETTLE.reach nobody closer is on)
  let s = null, sb = 0;
  for (let p, _k5 = 0; _k5 < F.seen.length && ((p = F.seen[_k5]), true); _k5++) { if (!(zdSettled(p) && Math.hypot(p.x - d.x, p.y - d.y) < SETTLE.reach * YD) || zdCloser(d, p, cover)) continue; const h = Math.hypot(p.x - d.x, p.y - d.y); if (!s || h < sb) { s = p; sb = h; } }
  return s;
}
const ZD_V2 = [null, null];
function zdDeepAny(seen) { for (let p, _k6 = 0; _k6 < seen.length && ((p = seen[_k6]), true); _k6++) if (p.x > los + SAFETY_SHALLOW.threatX * YL && p.vx > SAFETY_SHALLOW.vert * WR_TOP) return true; return false; }
function zdVertNear(seen, skip, vx, x0, Ly, w) { for (let o, _k7 = 0; _k7 < seen.length && ((o = seen[_k7]), true); _k7++) if (o !== skip && o.vx > vx && o.x > x0 && Math.abs(o.y - Ly) < w) return true; return false; }
// a safety can split two verticals a / b: half their gap is what he covers sideways from the middle while a deep ball hangs (SAFETY_SPLIT), more the deeper he sits over them
const ssReach = (d, a, b) => Math.abs(a.y - b.y) / 2 <= (d.zoneTop || d.top || WR_TOP) * SAFETY_SPLIT.reachT + Math.max(0, d.x - Math.max(a.x, b.x)) * SAFETY_SPLIT.depthK;
function zoneDefendZone(d, dt) {
  const F = zdFrame();

  // safeties are the best zone players: they cover more ground in their zones
  // (linebackers get extra depth on their drops, so the intermediate middle isn't left wide open)
  const z = d.zone, Lx = los + (z.d + (d.role === 'LB' && !z.deep ? LB_DROP.extra : 0) + (z.deep ? DEEP_ZONE.extra : 0)) * YL, Ly = z.y, R = z.r * YD * (d.role === 'S' ? 1.15 : 1);
  const seen = zdSeen(F, d);
  // a teammate's already on this man (and at least as close as we are): don't double him, spread out
  const doubled = zdDoubled;
  let best = null;
  let safetyDeep = false; for (let i = 0; i < back7.length; i++) { const o = back7[i]; if (o !== d && o.role === 'S' && o.zone && o.zone.deep && !o.blitz && !o.man) { safetyDeep = true; break; } }
  // a deep safety owns his whole strip of the field (Cover 2: a half) and holds his landmark until a receiver actually threatens it
  const strip = z.deep && d.role === 'S' && !tut ? zoneShape(d, F.strip) : null;
  for (let p, _k8 = 0; _k8 < seen.length && ((p = seen[_k8]), true); _k8++) {
    const dL = Math.hypot((p.x - Lx) * (z.rd && !z.deep ? z.r / z.rd : 1), p.y - Ly);   // (DEF_CALLS: an underneath zone is an ellipse, rd deep)
    const approaching = (Lx - p.x) * p.vx + (Ly - p.y) * p.vy > 0 && Math.hypot(p.vx, p.vy) > 2 * YD && dL < R * 2;
    // a corner also owns the boundary on his side: a man working toward or along the sideline there is his
    // (so does an underneath dropper whose zone sits out toward that sideline: the curl-flat player)
    const outside = d.role === 'CB' || (!z.deep && Math.abs(Ly - MID) > ZONE_HELP.flatWidth * YD);
    const boundary = outside && Math.sign(p.y - MID) === Math.sign(Ly - MID) && toSideline(p) < ZONE_HELP.sideline * YD &&
                     p.x < Lx + ZONE_HELP.sideDepth * YL && p.x > los + 2 * YL;
    const vert = z.deep && p.vx > VERT_CARRY.vx * WR_TOP && p.x > los + VERT_CARRY.early * YL;   // (looks vertical: he's threatened already)
    const threat = boundary || (z.deep ? (strip ? (p.x > los + SAFETY_STRIP.minDepth * YL || vert) && zdInStrip(strip, p) : (p.x > los + 4 * YL || vert) && Math.abs(p.y - Ly) < R * 1.4) : (dL < R * 1.25 || approaching));
    if (!threat) continue;
    let score = z.deep ? p.x + p.vx * (vert ? VERT_CARRY.score : 0.5) + Math.min(DEEP_HOLD.openCap * YD, zdCov(p)) * DEEP_HOLD.openW : -dL;   // (deep: the deepest threat, leaning to the one nobody else has)
    // the boundary man comes first (for a corner, only with a deep safety behind him to take the vertical)
    if (boundary && (d.role !== 'CB' || safetyDeep)) score += 100 * YD;
    if (!best || score > best.score) best = zdBest(F, p, score, boundary, undefined);
  }
  // a receiver who has settled in the underneath area (a hitch, a sit) gets a linebacker on him: the nearest one
  // who isn't busy deep attaches (his zone comes first, but nobody sits unwatched)
  const isSettled = zdSettled;
  if (d.role === 'LB' && !z.deep && !d.carrying && (state === 'drop' || state === 'pocket')) {
    const s = zdNearSettled(F, d, true);
    if (s && (!best || best.p !== s)) best = zdBest(F, s, 0, undefined, true);
  }
  // a linebacker already carrying a vertical stays with him even once he's run out of the zone
  if (d.role === 'LB' && d.carrying) {
    let p = null; for (let q, _k9 = 0; _k9 < seen.length && ((q = seen[_k9]), true); _k9++) if (q.r === d.carrying) { p = q; break; }
    if (p && p.x < los + LB_DROP.carry * YL && p.vx > 0.3 * WR_TOP) best = zdBest(F, p, 0, false, undefined);
    else d.carrying = null;
  }
  let tx = Lx, ty = Ly, leash = R * (best && best.boundary ? 2.2 : 1.3);   // he'll widen all the way to the sideline for it
  if (d === lbM && !d.carrying) leash *= MLB_MID.leash;   // the middle backer holds the middle longer
  // how tightly a receiver is already covered by the rest of the back seven
  const coveredBy = zdCov;
  // his zone's handled: the man in it already has a teammate right on him (and closer than us)
  if (best && !z.deep) {
    const c = coveredBy(best.p);
    if (c < ZONE_HELP.covered * YD && c < Math.hypot(best.p.x - d.x, best.p.y - d.y)) best = null;
    else if (!best.boundary && doubled(best.p)) best = null;   // someone's already on him: go find an open man
  }
  // deep: two deep men over the same vertical while another deep threat runs free -> the farther one takes the free one
  if (best && z.deep && doubled(best.p)) {   // (anyone on him, deep or underneath)
    let free = null, fb = 0;
    for (let p, _k10 = 0; _k10 < seen.length && ((p = seen[_k10]), true); _k10++) {
      if (!(p !== best.p && zdInStrip(strip, p) && p.x > los + DOUBLE.deepX * YL)) continue;
      let on = false; for (let o, _k11 = 0; _k11 < back7.length && ((o = back7[_k11]), true); _k11++) if (o !== d && o.coverOn === p.r) { on = true; break; }
      if (on || !(coveredBy(p) > DOUBLE.open * YD)) continue;
      const h = Math.hypot(p.x - d.x, p.y - d.y); if (!free || h < fb) { free = p; fb = h; }
    }
    if (free) { best = zdBest(F, free, 0, false, undefined); leash = R * 2.2; }
  }
  // busted coverage net: a receiver on a route with nobody within BUST.open yd -> the closest free underneath zone man takes him
  if (!z.deep && !d.carrying && (state === 'drop' || state === 'pocket')) {
    let loose = null, lb = 0;
    for (let p, _k12 = 0; _k12 < seen.length && ((p = seen[_k12]), true); _k12++) { if (!(p.x > los + BUST.minX * YL && coveredBy(p) > BUST.open * YD)) continue; const h = Math.hypot(p.x - d.x, p.y - d.y); if (!loose || h < lb) { loose = p; lb = h; } }
    if (loose && Math.hypot(loose.x - d.x, loose.y - d.y) < BUST.reach * YD) {
      let closest = null, cb = 0;
      for (let o, _k13 = 0; _k13 < back7.length && ((o = back7[_k13]), true); _k13++) { if (!(!o.blitz && !o.man && !o.action && o.zone && !o.zone.deep)) continue; const h = Math.hypot(o.x - loose.x, o.y - loose.y); if (!closest || h < cb) { closest = o; cb = h; } }
      if (closest === d && (!best || best.p === loose || coveredBy(best.p) < BUST.open * 0.6 * YD)) { best = zdBest(F, loose, 0, undefined, true); leash = R * BUST.leash; }
    }
  }
  // an underneath backer with nothing in his zone: finds work near it (depth or width), not the same open man as everyone else
  const work = !best && d.role === 'LB' && !z.deep && !d.carrying && (state === 'drop' || state === 'pocket') ? lbWork(d, seen, Lx, Ly, coveredBy, doubled) : null;
  if (!best && !work && !strip) {   // (a deep safety stays on his landmark instead)
    // nothing for him in his zone: go take away the most open receiver he can get to (never stand around),
    // passing over anyone a teammate has already picked up
    let pick = null, pickS = 0;
    for (let p, _k14 = 0; _k14 < seen.length && ((p = seen[_k14]), true); _k14++) {
      if (d === lbM && !d.carrying && Math.abs(p.y - MID) > MLB_MID.edge * YD) continue;   // (the outside routes are somebody else's)
      const score = Math.min(coveredBy(p), ZONE_HELP.openCap * YD) - Math.hypot(p.x - d.x, p.y - d.y) * ZONE_HELP.distWeight +
                    (toSideline(p) < ZONE_HELP.sideline * YD ? ZONE_HELP.sideBonus * YD : 0) -   // don't lose the man on the boundary
                    (doubled(p) ? DOUBLE.penalty * YD : 0) +
                    (isSettled(p) ? SETTLE.bonus * YD : 0);   // (a deep man with nothing deep drives down on a hitch)
      if (!pick || score > pickS) { pick = p; pickS = score; }
    }
    if (pick) { best = zdBest(F, pick, undefined, undefined, true); leash = R * (z.deep ? 2.2 : ZONE_HELP.leash); }
  }
  d.coverOn = best ? best.p.r : null;
  let broke = false;
  // a deep man never drives downhill while anyone is running a vertical anywhere near his side (not just in his own strip)
  const deepThreatD = z.deep && zdVertNear(seen, best ? best.p : null, 0.4 * WR_TOP, los + 5 * YL, Ly, R * 3);
  if (best) {
    const p = best.p;
    // a deep man's receiver has broken off his stem (an out, a comeback, a dig) and nobody else is running
    // deep at him: drive on the break instead of sitting over the top
    const ps = Math.hypot(p.vx, p.vy);
    // (a corner jumps a broken route on the boundary whenever there's a deep safety behind him to take the vertical)
    const safetyHelp = d.role === 'CB' && toSideline(p) < ZONE_HELP.sideline * YD && safetyDeep;
    broke = z.deep && !deepThreatD && ps > 2 * YD && p.vx < ps * COVER.breakRatio && p.x > los + 3 * YL &&
            (safetyHelp || !zdVertNear(seen, p, 0.5 * WR_TOP, d.x - 6 * YD, Ly, R * 1.4)) || (z.deep && !deepThreatD && rrBroke(d, p));   // (ROUTE_READ: read right = a deep man drives at the break)
    if (broke) {
      tx = p.x + p.vx * COVER.breakLead + COVER.attachGap * YD;
      ty = p.y + p.vy * COVER.breakLead;
    } else if (z.deep) {
      // take an angle: aim where he's going to be, not where he is (safeties read it from further out)
      const lead = d.role === 'S' ? COVER.safetyLead : 0.4;
      tx = Math.max(Lx, p.x + Math.max(0, p.vx) * lead + (d.role === 'S' ? DEEP_BALL.cushion : COVER.deepCushion) * YD);
      if (p.vx > VERT_CARRY.vx * WR_TOP && state !== 'flight') tx = Math.max(tx, p.x + p.vx * VERT_CARRY.over + VERT_CARRY.cushion * YD);   // (carrying a vertical: stay on top of it, helping the corner under him)
      ty = Ly + (p.y + p.vy * (d.role === 'S' ? lead : 0) - Ly) * (best.attach ? 0.8 : COVER.zoneBlend);
      const oy = ty - Ly;
      if (strip) ty = Math.max(strip.cy - strip.ry * SAFETY_STRIP.hold, Math.min(strip.cy + strip.ry * SAFETY_STRIP.hold, ty));   // (he never leaves his half for a man who is in it)
      else if (Math.abs(oy) > leash) ty = Ly + Math.sign(oy) * leash;
    } else {
      if (best.attach || best.boundary) {   // on him, inside leverage (a boundary man gets carried up the sideline)
        tx = p.x + (best.boundary ? Math.max(0, p.vx) * 0.3 : 0) + COVER.attachGap * YD;
        ty = p.y + Math.sign(MID - p.y) * 0.6 * YD;
      }
      else { tx = Lx + (p.x - Lx) * COVER.zoneBlend + 0.5 * YD; ty = Ly + (p.y - Ly) * COVER.zoneBlend; }
      const ox = tx - Lx, oy = ty - Ly, o = Math.hypot(ox, oy);
      if (o > leash) { tx = Lx + ox / o * leash; ty = Ly + oy / o * leash; }
    }
  }
  if (work) { tx = work.x; ty = work.y; d.coverOn = work.r; }
  if (d === lbM && !d.carrying) ty = MID + Math.max(-MLB_MID.range * YD, Math.min(MLB_MID.range * YD, ty - MID));
  // nobody running deep at him and a receiver settled underneath: the deep man drives down on him instead of sitting back
  // hitch drive: a receiver has settled near him and nothing else threatens his area (no vertical, no teammate closer on the man):
  // he drives down on the catch point instead of sitting back and watching
  if (!broke && !(z.deep) && !deepThreatD && !d.carrying && (state === 'drop' || state === 'pocket') && !zdVertNear(seen, null, 0.5 * WR_TOP, los + 6 * YL, Ly, R * 1.6)) {
    const hs = zdNearSettled(F, d, false);
    if (hs) { tx = hs.x + (COVER.attachGap + 0.8) * YD; ty = hs.y + Math.sign(MID - hs.y) * 0.6 * YD; broke = true; d.coverOn = hs.r; }
  }
  // a deep safety with two verticals in his half splits them: stays in the middle of both, deep enough to
  // get over either, eyes on the QB, and breaks on whichever one the ball goes to (defendBall does that)
  if (z.deep && !broke) {
    let v0 = null, v1 = null, k0 = 0, k1 = 0;   // (the two nearest his landmark's line, in the stable sort's order)
    for (let p, _k15 = 0; _k15 < seen.length && ((p = seen[_k15]), true); _k15++) {
      if (!(p.vx > 0.5 * WR_TOP && p.x > los + 6 * YL && Math.abs(p.y - Ly) < R * 2)) continue;
      const k = Math.abs(p.y - Ly);
      if (!v0 || k < k0) { v1 = v0; k1 = k0; v0 = p; k0 = k; } else if (!v1 || k < k1) { v1 = p; k1 = k; }
    }
    const verts = ZD_V2; verts[0] = v0; verts[1] = v1;
    if (v1 && d.role === 'S' && !ssReach(d, v0, v1)) {   // too far apart to split: he sits over the nearer one
      const n = Math.hypot(v0.x - d.x, v0.y - d.y) <= Math.hypot(v1.x - d.x, v1.y - d.y) ? v0 : v1;
      d.eyes = 'qb';
      tx = Math.max(Lx, n.x + SAFETY_SPLIT.cushion * YD); ty = n.y;
    } else if (v1 && (d.role === 'S' || Math.abs(verts[0].y - verts[1].y) < DEEP_HOLD.split * YD)) {   // (a safety splits two he can reach either of; a corner / other deep man only two close together, else he takes the least covered, from the scoring above)
      d.eyes = 'qb';
      tx = Math.max(Lx, Math.max(verts[0].x, verts[1].x) + SAFETY_SPLIT.cushion * YD);
      ty = (verts[0].y + verts[1].y) / 2;
      if (d.role === 'S' && dfxLive()) ty = prSplit(d, verts[0], verts[1], tx, ty);   // (POS_RULES: post over corner, lean to the QB's eyes)
    }
  }
  // an over route (a deep crosser) coming across his side with nobody running vertical at him: the deep
  // safety drives down on it instead of sitting back over empty grass
  if (d.role === 'S' && z.deep && !broke && !deepThreatD && (state === 'drop' || state === 'pocket')) {
    const vertThreat = zdVertNear(seen, null, 0.5 * WR_TOP, los + OVER_DRIVE.vertX * YL, Ly, R * 1.6);
    if (!vertThreat) {
      let over = null, ob = 0;
      for (let p, _k16 = 0; _k16 < seen.length && ((p = seen[_k16]), true); _k16++) {
        const ps = Math.hypot(p.vx, p.vy);
        if (!(ps > 0.5 * WR_TOP && Math.abs(p.vy) > ps * OVER_DRIVE.cross && p.x > los + OVER_DRIVE.minX * YL &&
               p.x < los + OVER_DRIVE.maxX * YL && Math.abs(p.y + p.vy * OVER_DRIVE.lead - Ly) < R * OVER_DRIVE.reach)) continue;
        const h = Math.hypot(p.x - d.x, p.y - d.y); if (!over || h < ob) { over = p; ob = h; }
      }
      if (over) {
        tx = over.x + over.vx * OVER_DRIVE.lead + OVER_DRIVE.gap * YD; ty = over.y + over.vy * OVER_DRIVE.lead;
        d.coverOn = over.r; broke = true;   // (runs at it, like jumping a broken route)
      }
    }
  }
  // nothing threatens deep (no receiver running vertical past threatX): the deep safety keeps shallow instead of bailing out
  if (d.role === 'S' && z.deep && !broke && !zdDeepAny(seen)) tx = Math.min(tx, los + SAFETY_SHALLOW.depth * YL);
  if (strip && !best && !broke && (state === 'drop' || state === 'pocket') && !isRunPlay && dfxLive()) ty = prHelp(d, seen, ty, strip);
  if (strip && !broke && (state === 'drop' || state === 'pocket') && !isRunPlay && dfxLive() && prOver(d, seen, tx, ty, strip, best)) { tx = PR_OV.x; ty = PR_OV.y; }   // (help over the top outside his strip; deepest stays deepest)   // (POS_RULES: an empty strip slides toward the nearest deep threat, the QB's side first)
  // a deep zone's first job: stay on top of everybody in it. He's never shallower than the deepest man in his zone (plus a cushion, led by his speed downfield)
  if (z.deep && (state === 'drop' || state === 'pocket') && !isRunPlay) {
    let top = -Infinity;
    for (let p, _k17 = 0; _k17 < seen.length && ((p = seen[_k17]), true); _k17++) if (p.x > los + DEEP_TOP.minX * YL && (strip ? zdInStrip(strip, p) : Math.abs(p.y - Ly) < R * DEEP_TOP.width)) top = Math.max(top, p.x + Math.max(0, p.vx) * DEEP_TOP.lead);
    if (top > -Infinity) tx = Math.max(tx, top + DEEP_TOP.cushion * YD);
  }
  // a linebacker carries a vertical through his zone: turns and runs on the man's hip, underneath him,
  // out to LB_DROP.carry yards (past that the deep help has him)
  // seams: a vertical running up the seam with nobody on him is picked up by the closest underneath dropper,
  // who turns and carries him on the inside hip until the deep help can take over (no free seam ball)
  let seamCarry = false;
  if (!z.deep && !broke && (state === 'drop' || state === 'pocket')) {
    for (let p, _k18 = 0; _k18 < seen.length && ((p = seen[_k18]), true); _k18++) {
      if (p.vx <= LB_DROP.vert * WR_TOP || p.x < los + SEAM.depth * YL || p.x > los + LB_DROP.carry * YL ||
          Math.abs(p.y - MID) > SEAM.width * (1 + DC_LOGIC.seam * dcK) * YD || coveredBy(p) < SEAM.open * YD) continue;
      let closest = null, cb = 0;
      for (let o, _k19 = 0; _k19 < back7.length && ((o = back7[_k19]), true); _k19++) { if (!(!o.blitz && !o.man && !o.action && o.zone && !o.zone.deep)) continue; const h = Math.hypot(o.x - p.x, o.y - p.y); if (!closest || h < cb) { closest = o; cb = h; } }
      if (closest !== d || Math.hypot(p.x - d.x, p.y - d.y) > SEAM.reach * (1 + DC_LOGIC.seam * dcK) * YD) continue;
      best = zdBest(F, p, 0, undefined, true); d.coverOn = p.r; seamCarry = true;
      if (d.role === 'LB') d.carrying = p.r;
      tx = p.x + p.vx * 0.25 + 0.3 * YD; ty = p.y + Math.sign(MID - p.y) * 0.5 * YD;
      break;
    }
  }
  let lbCarry = seamCarry;
  if ((d.role === 'LB' || (d.role === 'S' && POS_RULES.saf.down && dfxLive() && !udCtl(d))) && !z.deep && best && !broke && !seamCarry) {   // (POS_RULES: a down safety / robber carries #2 up the seam too)
    const p = best.p;
    if (p.vx > LB_DROP.vert * WR_TOP && p.x > d.x - 2 * YD && p.x < los + LB_DROP.carry * YL && Math.abs(p.y - Ly) < R * 1.6) {
      lbCarry = true; d.carrying = p.r; d.coverOn = p.r;
      tx = p.x + p.vx * 0.25 + 0.3 * YD; ty = p.y + Math.sign(MID - p.y) * 0.5 * YD;
    }
  }
  // ...and he doesn't jump up on the short stuff before the throw: he holds his depth and drives on it from there
  let prB = false;
  if (!z.deep && !broke && !lbCarry && (d.role === 'LB' || d.role === 'S') && dfxLive()) { tx = prUnder(d, seen, best, tx, ty, Ly, R); ty = PR_Y; prB = PR_B; }   // (POS_RULES: draw / screen reads, the back's release, walling a crosser)
  if (d.role === 'LB' && !z.deep && !lbCarry && !prB) tx = Math.max(tx, los + LB_DROP.floor * YL);
  if (d.role === 'CB' && !z.deep && !broke && dfxLive()) tx = prFlatCB(d, seen, tx, Ly, R);   // (POS_RULES: the flat corner sinks under #1, comes up only on the throw)
  // the QB's rolled out of the pocket: the underneath men on his side play both ways, sinking toward a spot
  // between their man and the QB's running lane, ready to come up if he tucks it
  // (after a few QB runs the deep men squeeze too, and everyone reacts harder to a QB running at the line)
  if ((!z.deep || qbHeat() >= SCRAMBLE_D.deepAt) && !lbCarry && !d.man && (rollingOut() || qbLooksRun()) && Math.abs(d.y - qb.y) < SCRAMBLE_D.range * YD) {
    const cx = Math.max(los + SCRAMBLE_D.depth * YL, qb.x + SCRAMBLE_D.depth * YL), cy = qb.y + qb.vy * 0.4;
    const sq = Math.min(1, SCRAMBLE_D.squeeze + qbHeat() * SCRAMBLE_D.heat + (qb.vx > 0.3 * YD && qb.x > los - 2 * YL ? SCRAMBLE_D.toLine : 0));
    tx += (cx - tx) * sq; ty += (cy - ty) * sq;
  }
  // spacing (soft, not a rule): every zone teammate close to his spot nudges it away, so the zones don't bunch up on one
  // receiver or one patch of grass. A man on a receiver (attached, boundary, jumping a route) gets only a little nudge.
  if (!lbCarry && !d.spy) {
    const S = ZONE_SPREAD, R0 = S.range * YD;
    let sx = 0, sy = 0;
    for (let o, _k20 = 0; _k20 < back7.length && ((o = back7[_k20]), true); _k20++) {
      if (o === d || o.blitz || o.man || o.action || !o.zone) continue;
      const ox = tx - o.x, oy = ty - o.y, od = Math.hypot(ox, oy);
      if (od >= R0) continue;
      const w = 1 - od / R0;
      if (od > 0.2 * YD) { sx += ox / od * w; sy += oy / od * w; } else sy += (d.y < o.y ? -1 : 1) * w;
    }
    const k = S.push * YD * (broke || (best && (best.attach || best.boundary)) ? S.onMan : 1);
    tx += sx * k * S.depthK; ty = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, ty + sy * k));
    if (tx < los + YL) tx = los + YL;
  }
  if (work && !lbCarry && !broke) {   // ...and never on top of another backer: slide out for width, or sink for depth if his box runs out
    const W = LB_WORK, sp = W.space * YD;
    for (let o, _k21 = 0; _k21 < back7.length && ((o = back7[_k21]), true); _k21++) {
      if (o === d || o.role !== 'LB' || o.blitz || o.man || o.action || !o.zone || o.zone.deep) continue;
      const gx = tx - o.x, gy = ty - o.y;
      if (Math.hypot(gx, gy) >= sp) continue;
      const side = Math.abs(gy) > 0.2 * YD ? Math.sign(gy) : (Ly >= o.y ? 1 : -1);
      const ny = o.y + side * Math.sqrt(Math.max(0, sp * sp - gx * gx));
      if (Math.abs(ny - Ly) <= W.width * YD && ny > Y_MIN + YD && ny < Y_MAX - YD) ty = ny;
      else tx = Math.min(Lx + W.depth * YL, Math.max(tx, o.x + W.sink * YL));
    }
  }
  const carry = lbCarry || (!z.deep && best && best.boundary && best.p.x > d.x - 2 * YD);   // running with the boundary man
  const bp = best && best.p, live = state === 'drop' || state === 'pocket';   // flip cue (like pressMan): his man is past his hips, or breaking off laterally close to him
  const rk = dbReadK(d);   // (a worse DB reads it later)
  const flipCue = !!bp && live && !d.carrying && ((bp.x > d.x - DB_PAST_HIPS * rk * YD && bp.vx > 0.2 * WR_TOP) ||
    (Math.abs(bp.y - d.y) > DB_BREAK_TRIGGER / rk * YD && Math.sign(bp.y - d.y) * bp.vy > 0.3 * WR_TOP && Math.hypot(bp.x - d.x, bp.y - d.y) < DB_BREAK_TRIGGER * 2 * rk * YD));
  let sprint = broke || carry || flipCue || tx - d.x > (z.deep ? 2.5 : 4) * YD ||
    (z.deep && best && best.p.vx > 0.5 * WR_TOP && best.p.x > d.x - (d.role === 'S' ? DEEP_BALL.alert : 5) * YD);   // safeties open up and run sooner
  const gait = z.deep && live && !isRunPlay && dfxLive() && !udCtl(d);
  if (gait) sprint = dbGait(d, bp, broke || carry || flipCue, broke);   // (gait men open only on a real threat, never just to cover ground to the spot: that is the pedal)   // (DB_GAIT: opens at the cushion, then stays turned: no run -> pedal -> run)
  if (sprint !== !!d.turned) { d.turned = sprint; d.hipT = sprint ? DB_FLIP_DELAY / (covOf(d) * rm(d, 'agi', 'cut')) : 0.2; }   // (a flip takes a beat; squaring back up is quicker)
  d.hipT = (d.hipT || 0) - dt;
  dbZone(d, best, sprint, Lx, Ly, R, leash, coveredBy);
  if (live && !lbCarry && dfxLive() && qeTrack(d, dt)) {   // (QB_EYES: a slight lean toward where he reads your QB's arc pointing; QB position keeps priority)
    const Q = QB_EYES, gx = d.qeX - tx, gy = d.qeY - ty, gl = Math.hypot(gx, gy);
    if (gl < Q.far * YD && gl > 0) { const m = Math.min(Q.shade * YD, gl * Q.k) * d.qeW; tx += gx / gl * m; ty += gy / gl * m; }
  }
  if (!lbCarry && !broke && dfxLive() && rrZone(d, tx, ty, Lx, Ly, R, live)) { tx = RRQ.x; ty = RRQ.y; }   // (ROUTE_READ: shades toward the read break inside his zone; a wrong commit's false step)
  if (z.deep && live && !isRunPlay) tx = Math.max(tx, d.x - DEEP_HOLD.give * YD, los + DEEP_HOLD.floor * YL);   // (deep zone before the throw: never downhill; he widens toward threats and only gives a step)
  const px = d.x, py = d.y;
  const drop = !sprint && live && tx > d.x;   // dropping into his zone before the throw: a backpedal, a fraction of top speed
  let sideTop = Math.min(d.zoneTop, 6.5 * YD);
  if (gait) {   // (DB_GAIT: the target eased, a shuffle for short slides, a crossover run past crossYd)
    const G = DB_GAIT, k = d.gtK === runPid ? 1 - Math.exp(-dt / G.ease) : 1;
    d.gtX = d.gtK === runPid ? d.gtX + (tx - d.gtX) * k : tx; d.gtY = d.gtK === runPid ? d.gtY + (ty - d.gtY) * k : ty; d.gtK = runPid; tx = d.gtX; ty = d.gtY;
    sideTop = Math.abs(ty - d.y) > G.crossYd * YD ? d.zoneTop * G.cross : Math.min(d.zoneTop, G.shuffle * YD);
  }
  steer(d, tx, ty, sprint ? d.zoneTop : drop ? Math.min(d.zoneTop, effTop(d, d.zoneTop) * DB_BACKPEDAL_FRAC) : sideTop, d.accel * (d.hipT > 0 ? 0.5 : 1), dt);
  clampField(d);
  setVelocity(d, px, py, dt);
  if (!sprint) d.face = -1;
}

function ballPointFor(d) {
  for (let i = 0; i <= 30; i++) {
    const pp = ball.p + (1 - ball.p) * i / 30;
    const x = passX(ball, pp), y = passY(ball, pp);
    if (passZ(ball, pp) > d.reachZ) continue;
    if (btTime(d, x, y, d.top * TRACK.def) <= (pp - ball.p) * ball.T + 0.3 * YD / Math.max(YD, d.top)) return { x, y };   // (off the momentum he has: a man running the other way gets there later)
  }
  return { x: ball.tx, y: ball.ty };
}

// Bit on a fake (keeps drifting the wrong way) or frozen by a cut.
function fooled(d, dt) {
  if (clock < (d.frozenUntil || 0)) { d.svx = d.svy = 0; d.moving = false; return true; }
  // read a double move: he jumps the second move, running its line (until the ball's in the air)
  if (d.readOn && clock < (d.readUntil || 0) && state !== 'flight' && d.readOn.path) {
    const r = d.readOn, nx = r.path[Math.min(r.leg, r.path.length - 1)], px = d.x, py = d.y;
    const dx = nx[0] - r.x, dy = nx[1] - r.y, l = Math.hypot(dx, dy) || 1;
    steer(d, r.x + dx / l * 3 * YD, r.y + dy / l * 3 * YD, d.top * SELL.readSpd, d.accel * 1.5, dt);
    clampField(d); setVelocity(d, px, py, dt); d.face = Math.sign(d.vx) || d.face;
    return true;
  }
  if (clock < (d.biteUntil || 0)) {
    const px = d.x, py = d.y;
    if (d.biteV) { const k = Math.min(1, 8 * dt); d.svx += (d.biteV.x - d.svx) * k; d.svy += (d.biteV.y - d.svy) * k; }   // drifting onto the fake
    d.x += d.svx * dt; d.y += d.svy * dt;
    clampField(d); setVelocity(d, px, py, dt);
    return true;
  }
  return false;
}

const ATTACH_RANGE = 3.5;   // a defender this close (yd) to the target when it's thrown stays on him instead of leaving him for the ball
const YAC_ANGLE = { near: 40, onMan: 3, lead: 0.3, cap: 7, side: 0.25 };   // a defender who can't reach the pass: within near yd of the catch spot he aims (lead x his distance, capped at cap) yd downfield of it, side = how much of his own lateral spot he keeps; onMan = closer than this to the receiver he just stays on him
const TACKLE_FIRST = { run: 0.9, dive: 0.9, near: 14 };   // a defender who can't reach the pass: x his run reach, x the dive lunge counted, and how close (yd) the receiver must be for him to play the tackle
// BALL_PHASE: where he is on his man with the ball in the air. d.bpK = 'under' / 'top' / 'trail' (read by the catch's pick / breakup odds and the
// tip look), d.bpP = the play it is for. Returns 1 in phase (looks back for it late), 0 out of phase (eyes on the receiver)
function bpPhase(d, remaining) {
  const B = BALL_PHASE, rx = d.x - tgt.x, ry = d.y - tgt.y, vs = Math.hypot(tgt.vx || 0, tgt.vy || 0);
  const along = vs > 0.5 * YD ? (rx * tgt.vx + ry * tgt.vy) / vs : rx;
  const ux = (ball.fx ?? qb.x) - tgt.x, uy = (ball.fy ?? qb.y) - tgt.y, ul = Math.hypot(ux, uy) || 1, lane = (rx * ux + ry * uy) / ul, side = Math.abs(rx * uy - ry * ux) / ul;
  d.bpK = along < -B.trailYd * YD || (d.jbP === runPid && along < B.topYd * YD) ? 'trail' : lane > B.underYd * YD && side < B.laneYd * YD ? 'under' : rx > B.topYd * YD ? 'top' : 'trail'; d.bpP = runPid;
  const inPh = d.bpK !== 'trail' && Math.hypot(rx, ry) <= B.phaseYd * YD;
  if (inPh && remaining < B.lookT) d.eyes = 'ball';
  return inPh ? 1 : 0;
}
// the catch: his try's odds by where he is (i 0 = pick, 1 = breakup); 1 when off or not read this play
function bpMul(d, i) { return (d && d.bpP === runPid && d.bpK && dfxLive() ? BALL_PHASE[d.bpK][i] : 1) * pcrPushK(d); }   // (pcrPushK: a Career receiver's push-off took this man out of the contest)
// QB_EYES: his guess at where your QB's aim points (d.qeX / qeY, trust d.qeW 0-1, for play d.qeP). Live only while he looks at the QB in a drop /
// pocket with an aim set, not past the line, not rolling out / looking to run, never for the computer's QB. No Math.random: the offset comes from the play +
// his number. True = the guess is usable this frame
function qeTrack(d, dt) {
  const Q = QB_EYES;
  const ce = SIDE.ctl.off === 'cpu' && CPU_EYE.on;   // (the computer QB's eyes, CPU2)
  if ((!aim && !ce) || (SIDE.ctl.off === 'cpu' && !ce) || d.man || d.spy || udCtl(d) || lookingAt(d) !== 'qb' || qbPastLine() || rollingOut() || qbLooksRun() || runner) { if (d.qeP === runPid) d.qeW = 0; return false; }
  let dx = ce ? CPU_EYE.x - qb.x : -MIRROR * (aim.cx - aim.sx) * AIM_POWER, dy = ce ? CPU_EYE.y - qb.y : (aim.sy - aim.cy) * AIM_POWER;
  const L = Math.hypot(dx, dy), cap = maxThrow(dx, dy); if (L > cap && L > 0) { dx *= cap / L; dy *= cap / L; }
  const ax = qb.x + dx, ay = qb.y + dy;
  const z = Math.max(-2, Math.min(2, diffAwrZ(d, rz(d, 'cov')))), off = (xfOn(d, 'wanderingEyes') ? 0 : Q.errMin + Q.err * (1 - (z + 2) / 4)) * YD / Math.max(0.8, Math.min(1.2, cpuDK(d, 'eyesRd')));   // (CPU READ QB EYES: slight, capped at +-20%) (Wandering Eyes: reads it exactly)
  const h = Math.sin((runPid * 12.9898 + (d.num || 0) * 78.233)) * 43758.5453, a = (h - Math.floor(h)) * 2 * Math.PI;
  const sx = ax + Math.cos(a) * off, sy = ay + Math.sin(a) * off;
  if (d.qeP !== runPid || d.qeAx === undefined) { d.qeP = runPid; d.qeX = sx; d.qeY = sy; d.qeT = clock; d.qeW = 0; }
  else {
    if (Math.hypot(ax - d.qeAx, ay - d.qeAy) > Q.jump * YD && SIDE.ctl.off !== 'cpu' && abilOn(qb, 'lookOff')) xfEvent(d.src, 'lookedOff');   // (Wandering Eyes' off)
    if (Math.hypot(ax - d.qeAx, ay - d.qeAy) > Q.jump * YD) d.qeT = clock + (SIDE.ctl.off !== 'cpu' && abilOn(qb, 'lookOff') && !abilOn(d, 'eyesOwnPaper') ? ABIL_FX.lookOff : 0);   // (the arc jumped: he has to find it again; Look-Off: longer)
    const k = 1 - Math.exp(-dt / Q.lag); d.qeX += (sx - d.qeX) * k; d.qeY += (sy - d.qeY) * k;
  }
  d.qeAx = ax; d.qeAy = ay; d.qeW = Math.max(0, Math.min(1, (clock - d.qeT) / Q.dwell));
  return d.qeW > 0;
}
// --- route reads (ROUTE_READ; host only, no allocations, no Math.random: hashes of the play + his number)
// one read a play per cover man, set at the snap (rrSnap): his man, or in a zone the route breaking nearest it. Right = he commits to the break
// (man: drives to it with a shorter lag, sits on a stop; zone: shades toward it and drives at the break). Wrong = he commits to the route the stem
// mimics (a double move's first half, a go read as a hitch, a same-stem neighbour's depth) and takes a false step at the real break.
const RRQ = { x: 0, y: 0 };
function rrH(d, s) { const h = Math.sin(runPid * 12.9898 + (d.num || 0) * 78.233 + s * 37.719) * 43758.5453; return h - Math.floor(h); }
function rrRec(i) { return i == null || i < 0 ? null : i < recs.length ? recs[i] : rb; }
function rrIdx(r) { const rt = r.route, n = r.path ? r.path.length : 0; if (!rt || n < 2) return -1; if (rt.dbl) return Math.min(n - 2, Math.max(1, rt.dbl.at || 0)); return rt.brk === 'speed' ? -1 : 0; }
function rrZoneMan(d) {   // index of the route whose break lands nearest his zone
  const z = d.zone, Lx = los + z.d * YL, Ly = z.y; let pick = -1, pd = z.r * YD * ROUTE_READ.zoneR;
  for (let i = 0; i <= recs.length; i++) {
    const r = i < recs.length ? recs[i] : rb; if (!r || !r.route || !r.path || !r.path.length || r.teBlock || r.passBlock) continue;
    const q = r.path[Math.max(0, rrIdx(r))], dd = Math.hypot(q[0] - Lx, q[1] - Ly); if (dd < pd) { pd = dd; pick = i; }
  }
  return pick;
}
function rrAim(d) {   // the spot he commits to (rrK 0 none / 1 sit / 2 drive through)
  const T = ROUTE_READ, r = rrRec(d.rrRi), rt = r.route, P = r.path, bi = d.rrI;
  d.rrK = 0; d.rrE = bi < 0 ? d.rrS + T.hitchYd * YL : P[rt.dbl ? bi - 1 : bi][0];
  if (d.rrT >= T.commitMax) return;   // reads it only at the break: plays it as before
  let q, nx;
  if (d.rrOk) { if (bi < 0 || rt.dbl) return; q = P[bi]; nx = P[bi + 1]; d.rrK = rt.brk === 'stop' || rt.stop ? 1 : 2; }   // (a double move read right: no bite, only the quicker reaction)
  else if (rt.dbl) { q = P[bi - 1]; nx = P[bi]; d.rrK = rt.dbl.kind === 'stop' ? 1 : 2; }   // bites on the fake
  else if (rt.stem === 'split') { if (bi >= 0) return; d.rrK = 1; d.rrX = d.rrS + T.hitchYd * YL; d.rrY = r.y; return; }   // a go read as a hitch (a hitch read as a go = no commit)
  else { if (bi < 0 || !(rt.stem === 'in' || rt.stem === 'out')) return; q = P[bi]; d.rrK = 2; d.rrX = q[0] + (rrH(d, 3) < 0.5 ? -1 : 1) * T.wrongYd * YL; d.rrY = q[1]; return; }   // a same-stem neighbour: wrong depth
  if (d.rrK === 1) { d.rrX = q[0] + T.sitYd * YL; d.rrY = q[1]; return; }
  const l = Math.hypot(nx[0] - q[0], nx[1] - q[1]) || 1; d.rrUx = (nx[0] - q[0]) / l; d.rrUy = (nx[1] - q[1]) / l; d.rrX = q[0] + d.rrUx * T.thruYd * YD; d.rrY = q[1] + d.rrUy * T.thruYd * YD;
}
function rrSnap() {
  const T = ROUTE_READ, cc = dcCoach(), st = cc ? cc.stars || 3 : 3, fj = cc ? traitOn(cc, 'Film Junkie') || 0 : 0;
  const row = ocCall && ocCall.row, seen = row && game.ocUse ? Math.max(0, Math.min(3, (game.ocUse[row.name] || 1) - 1)) : 0;
  const base = T.base + T.dc * (st - 3) + T.film * fj + T.seen * seen;
  let nL = 0, nR = 0, dk = 1; if (SIDE.ctl.off !== 'cpu') try { dk = diffX('cpuCov'); } catch (e) {}   // (CPU COVERAGE difficulty: harder = right more often and sooner; your own defenders have no such slider)
  for (let i = 0; i < back7.length; i++) {
    const d = back7[i]; d.rrP = -1;
    if (d.blitz || d.spy || udCtl(d) || pcrDbRrSkip(d) || (!d.man && !d.zone) || (!d.man && (d.zone.deep ? !T.zdeep : !T.under))) continue;   // (under / zdeep 0 = underneath / deep zone men do not read)
    const ri = d.man ? (d.man === rb ? recs.length : recs.indexOf(d.man)) : rrZoneMan(d), r = rrRec(ri);
    if (!r || !r.route || !r.path || !r.path.length || r.hasBall) continue;
    const rt = r.route, k = prSkill(d);
    const p = base + T.per * k + (rt.stem === 'in' || rt.stem === 'out' ? T.stem : rt.stem === 'split' ? T.split : 0) + (rt.dbl ? T.dbl : 0) + T.difP * (dk - 1);
    d.rrP = runPid; d.rrRi = ri; d.rrS = r.x; d.rrI = rrIdx(r); d.rrB = 0; d.rrC = 0; d.rrL = 0; d.rrFs = 0; d.rrDt = 0; d.rrUx = 0; d.rrUy = 0; d.rrH = rrH(d, 1); d.rrPr = p;
    d.rrT = T.at[0] + (T.at[1] - T.at[0]) * (1 - k) + (rrH(d, 2) - 0.5) * T.jit - T.difT * (dk - 1);
    d.rrOk = d.rrH < Math.max(T.minP, Math.min(T.maxP, p)) ? 1 : 0;
    if (d.rrOk && r.cRead) { if (r.y < MID) nL++; else nR++; }
  }
  for (let i = 0; i < back7.length; i++) {
    const d = back7[i]; if (d.rrP !== runPid) continue;
    const r = rrRec(d.rrRi);
    if ((r.y < MID ? nL : nR) >= 2) { d.rrC = 1; if (!d.rrOk && d.rrH < Math.min(T.maxP, d.rrPr + T.con)) d.rrOk = 1; }   // the concept: the whole side knows it
    rrAim(d);
  }
}
// per frame: 0 = nothing, else his commit spot in RRQ (1 sit / 2 drive); sets the bite at the real break after a wrong commit
function rrTick(d) {
  if (d.rrP !== runPid || udCtl(d) || !dfxLive() || !(state === 'drop' || state === 'pocket')) return 0;
  const T = ROUTE_READ, r = rrRec(d.rrRi); if (!r || r.hasBall) return 0;
  if (r.offRoute === runPid) { d.rrK = 0; return 0; }   // (he left his route: a steered Career receiver's legs never reach the break, so there is no route to read; the cover man plays the man)
  if (!d.rrL) {
    if (!(r.leg > 0 || r.x - d.rrS >= d.rrT * Math.max(YL, d.rrE - d.rrS))) return 0;
    d.rrL = 1;   // (the read commits: not looking at his man then, he reads it far less often)
    if (d.rrOk && rrBlind(d) && !(d.rrH < Math.max(T.minP, Math.min(T.maxP, d.rrPr)) * T.blind)) { d.rrOk = 0; rrAim(d); }
  }
  if (!d.rrK) return 0;
  const past = !d.rrOk && d.rrI < 0 ? r.x > d.rrX + T.near * YL : r.leg > d.rrI;
  if (past) {
    if (d.rrOk && d.rrK === 2 && T.driveS > 0) {   // read right: keeps driving down the new leg, a step ahead of him, for driveS s
      if (!d.rrDt) d.rrDt = clock;
      if (clock - d.rrDt < T.driveS) { RRQ.x = r.x + d.rrUx * T.driveYd * YD; RRQ.y = r.y + d.rrUy * T.driveYd * YD; return 2; }
    }
    if (!d.rrOk && !d.rrB) { d.rrB = 1; d.rrFs = clock + T.biteS / rm(d, 'agi', 'cut'); d.rrLy = Math.sign(d.rrY - r.y); setRelFx(d, 'beaten', 0.7); if (d.man) { d.falseStepUntil = Math.max(d.falseStepUntil || 0, d.rrFs); d.lungeY = d.rrLy * 0.5; } }
    return 0;
  }
  RRQ.x = d.rrX; RRQ.y = d.rrY;
  if (d.rrK === 2 && d.rrOk && T.thruK > 0) { const g = T.thruK * Math.hypot(d.x - d.rrX, d.y - d.rrY); RRQ.x += d.rrUx * g; RRQ.y += d.rrUy * g; }
  return d.rrK;
}
function rrLag(d) { return d.rrP === runPid && d.rrOk && d.rrL && d.rrT < ROUTE_READ.commitMax && dfxLive() ? ROUTE_READ.manLag : 1; }
function rrBroke(d, p) { return d.rrP === runPid && d.rrOk && d.rrK === 2 && p.r === rrRec(d.rrRi) && p.r.leg > d.rrI && p.x > los + 3 * YL && !udCtl(d) && dfxLive(); }   // (zone: drives at the break, not after it)
function rrZone(d, tx, ty, Lx, Ly, R, live) {   // zone target with the read: false = unchanged, else RRQ
  if (!live || d.coverOn !== rrRec(d.rrRi)) return false;   // (only while that route is the one he is on)
  const zc = rrTick(d);
  if (d.rrB && clock < d.rrFs) { RRQ.x = d.x - ROUTE_READ.biteBack * YD; RRQ.y = d.y + d.rrLy * YD; return true; }   // the false step
  if (!zc) return false;
  const T = ROUTE_READ, gx = RRQ.x - tx, gy = RRQ.y - ty, gl = Math.hypot(gx, gy); if (gl <= 0) return false;
  const m = Math.min(gl, T.zoneYd * (d.rrC ? T.conZoneK : 1) * YD), sx = tx + gx / gl * m, sy = ty + gy / gl * m;
  if (Math.hypot(sx - Lx, sy - Ly) > R && Math.hypot(sx - Lx, sy - Ly) > Math.hypot(tx - Lx, ty - Ly)) return false;   // never out of his zone
  RRQ.x = sx; RRQ.y = sy; return true;
}
// --- position rules: safeties (POS_RULES.saf; no allocations, no random numbers)
// two verticals in his strip: a post + a corner with a deep corner on that side = he stays on top of the post; else his midpoint leans toward the QB's eyes
function prSplit(d, a, b, tx, ty) {
  if (udCtl(d)) return ty;
  const P = POS_RULES.saf, k = prSkill(d), sa = Math.hypot(a.vx, a.vy), sb = Math.hypot(b.vx, b.vy);
  const ia = sa > 0 && Math.abs(a.vy) > P.turn * sa ? Math.sign(a.vy) * Math.sign(MID - a.y) : 0, ib = sb > 0 && Math.abs(b.vy) > P.turn * sb ? Math.sign(b.vy) * Math.sign(MID - b.y) : 0;
  if (ia * ib < 0) {
    const post = ia > 0 ? a : b, cor = ia > 0 ? b : a;
    for (const o of back7) if (o !== d && o.role === 'CB' && o.zone && o.zone.deep && !o.blitz && !o.man && Math.sign(o.y - MID) === Math.sign(cor.y - MID)) return ty + (post.y - ty) * (0.5 + 0.5 * k);
  }
  if (d.qeP === runPid && d.qeW > 0 && dfxLive()) { const m = P.lean * YD * k * d.qeW; ty += Math.max(-m, Math.min(m, d.qeY - ty)); }
  return ty;
}
// nobody threatens his strip: slide toward the nearest deep threat (the side the QB is looking first), never past his strip
function prHelp(d, seen, ty, strip) {
  if (udCtl(d)) return ty;
  const qs = d.qeP === runPid && d.qeW > 0 && dfxLive() ? Math.sign(d.qeY - d.y) : 0;
  let pick = null, pd = Infinity;
  for (const p of seen) {
    if (p.x < los + SAFETY_STRIP.minDepth * YL || p.vx < VERT_CARRY.vx * WR_TOP) continue;
    const g = Math.abs(p.y - d.y) + (qs && Math.sign(p.y - d.y) !== qs ? 40 * YD : 0);
    if (g < pd) { pd = g; pick = p; }
  }
  if (!pick) return ty;
  const m = POS_RULES.saf.help * YD * prSkill(d);
  return Math.max(strip.cy - strip.ry, Math.min(strip.cy + strip.ry, ty + Math.max(-m, Math.min(m, pick.y - ty))));
}
// help over the top (POS_RULES.saf.over): with nothing vertical in his strip (best null) he takes the nearest vertical outside it with nobody on top
// and works inside-over it; with one in his strip he only keeps deeper than it by its closing time. Writes PR_OV, true = changed. No objects made.
const PR_OV = { x: 0, y: 0 };
function prOver(d, seen, tx, ty, strip, best) {
  if (udCtl(d)) return false;
  const O = POS_RULES.saf.over, sk = prSkill(d), T = O.lead * (1.3 - 0.6 * sk);
  if (best) { const p = best.p; if (!p || p.vx < VERT_CARRY.vx * WR_TOP) return false; if (!O.bestLead) return false; const x = p.x + p.vx * T * O.bestLead + O.cushion * YL; if (x <= tx) return false; PR_OV.x = x; PR_OV.y = ty; return true; }
  let half = true; for (let i = 0; i < back7.length; i++) { const o = back7[i]; if (o !== d && o.role === 'S' && o.zone && o.zone.deep && !o.blitz && !o.man) { half = true; break; } half = false; }
  const reach = (half ? O.reachHalf : O.reach) * YD, eyeOn = d.qeP === runPid && d.qeW > 0 && dfxLive();
  let pick = null, pd = Infinity, eye = false;
  for (let i = 0; i < seen.length; i++) {
    const p = seen[i];
    if (p.x < los + O.minYd * YL || p.vx < VERT_CARRY.vx * WR_TOP || zdInStrip(strip, p)) continue;
    const g = Math.abs(p.y - d.y); if (g > reach || (O.side && (p.y - MID) * (d.y - MID) < 0 && Math.abs(d.y - MID) > 2 * YD)) continue;
    let top = false;
    for (let j = 0; j < back7.length; j++) { const o = back7[j]; if (o !== d && !o.blitz && !o.action && o.x > p.x - O.topYd * YL && Math.abs(o.y - p.y) < O.topW * YD) { top = true; break; } }
    if (!top && O.ownYd > 0) for (let j = 0; j < back7.length; j++) { const o = back7[j]; if (o !== d && !o.blitz && !o.man && o.zone && o.zone.deep && o.x > p.x - O.ownBack * YL && Math.abs(o.y - p.y) < O.ownYd * YD) { top = true; break; } }
    if (top) continue;
    const e = eyeOn && Math.abs(d.qeY - p.y) < O.eyesYd * YD, s = g - (e ? 40 * YD : 0);
    if (s < pd) { pd = s; pick = p; eye = e; }
  }
  if (!pick) return false;
  const k = Math.min(1, O.slide * sk + (eye ? O.eyes * sk : 0)), gy = pick.y + Math.sign(MID - pick.y) * O.inYd * YD;
  PR_OV.y = ty + (gy - ty) * k;
  PR_OV.x = Math.max(tx, pick.x + Math.max(0, pick.vx) * T + O.cushion * YL);
  return true;
}
// a deep safety on a run: holds his depth (shading outside the runner) until the ball is past the line, then comes down as the alley man (pursuit takes the angle)
function prAlley(d, c, dt) {
  if (!isRunPlay || c !== rb || d.role !== 'S' || !d.zone || !d.zone.deep || d.man || udCtl(d) || !dfxLive()) return false;
  if (c.x >= los + POS_RULES.saf.alleyYd * YL * (prSkill(d) - 0.5) || dist(d, c) < RUN_READ.near * YD) return false;
  const px = d.x, py = d.y;
  steer(d, d.x, c.y + (Math.sign(c.y - MID) || 1) * 2 * YD, d.top * 0.5, d.accel, dt);
  clampField(d); setVelocity(d, px, py, dt); d.face = -1;
  return true;
}
// --- position rules: corners (POS_RULES.cb)
function prFlatCB(d, seen, tx, Ly, R) {
  if (isRunPlay || (state !== 'drop' && state !== 'pocket') || udCtl(d)) return tx;
  const C = POS_RULES.cb, s = Math.sign(Ly - MID) || 1;
  tx = Math.max(tx, los + C.flatFloor * YL);
  for (const p of seen) if (Math.sign(p.y - MID) === s && p.vx > VERT_CARRY.vx * WR_TOP && p.x > los + 6 * YL && Math.abs(p.y - Ly) < R * 1.6) {
    const want = Math.min(p.x - 2 * YD, los + C.sinkMax * YL);
    if (want > tx) tx += (want - tx) * (0.5 + 0.5 * prSkill(d));
    break;
  }
  return tx;
}
const prScreenOK = (p, r, yd) => !!p && !!p.route && !!p.route.screen && !p.hasBall && p.x < los && Math.hypot(p.x - r.x, p.y - r.y) < yd * YD;
// --- position rules: everyone (POS_RULES.all). Late in a half with the defense ahead: a tackler near the sideline shades outside the carrier
function prInbounds(d, c, A) {
  const P = POS_RULES.all;
  if (!(game.quarter === 2 || game.quarter >= 4) || game.secs > lateS(P.lateS) || game.red <= game.blue || toSideline(c) > P.sideYd * YD) return;
  const s = c.y > MID ? 1 : -1;
  A.y = Math.max(Y_MIN, Math.min(Y_MAX, Math.max(A.y * s, (c.y + s * P.shade * YD * (0.5 + prSkill(d))) * s) * s));
}
// --- position rules: underneath zone men (POS_RULES.lb). prUnder returns his x and leaves his y in PR_Y (read at once by zoneDefend)
let PR_Y = 0, PR_B = false;   // (PR_B: he took the released back: no depth floor)
function prNear(d, x, y, lbOnly) {   // (no free underneath backer / safety (the men who run these rules) is closer to this spot than he is)
  const g = Math.hypot(d.x - x, d.y - y);
  for (const o of back7) if (o !== d && !o.blitz && !o.man && !o.action && o.zone && !o.zone.deep && (lbOnly ? o.role === 'LB' : o.role === 'LB' || o.role === 'S') && Math.hypot(o.x - x, o.y - y) < g) return false;
  return true;
}
function prUnder(d, seen, best, tx, ty, Ly, R) {
  PR_Y = ty; PR_B = false;
  if (isRunPlay || (state !== 'drop' && state !== 'pocket') || udCtl(d)) return tx;
  const U = POS_RULES.lb, k = prSkill(d);
  if (U.drawT && d.role === 'LB' && clock < U.drawT * k && rb && (rb.protect || rb.passBlock || rb.exSet)) { PR_Y = d.y + (ty - d.y) * 0.3; return Math.min(tx, d.x + 0.3 * YD); }   // (draw read: the back stays home = hold a beat)
  if (d.role === 'LB' && clock > U.screenT * (1.5 - k) * (abilOn(d, 'screenEyes') ? ABIL_FX.screenEyes : 1)) for (const p of seen) if (prScreenOK(p.r, d, U.screenYd) && prNear(d, p.x, p.y, true)) { PR_Y = p.y; return p.x + 2 * YD; }   // (screen read: a screen catcher sitting behind the line)
  if (U.rel && rb && rb.route && !rb.protect && !rb.passBlock && clock > U.relT * (1.5 - k)) {   // (the back releases: the nearest free underneath man has him)
    let manned = false; for (const o of back7) if (o.man === rb && !o.blitz) manned = true;
    if (!manned) for (const p of seen) if (p.r === rb) { if (p.x > los - 2 * YL && Math.hypot(p.x - d.x, p.y - d.y) < U.relReach * YD && prNear(d, p.x, p.y, false)) { PR_Y = p.y; PR_B = true; d.coverOn = rb; return p.x + 1.5 * YD; } break; }
  }
  if (best && best.p && U.wall) {   // (a crosser through his zone: step into his path, pass him on once he is out of it)
    const p = best.p, sp = Math.hypot(p.vx, p.vy);
    if (sp > 0.5 * WR_TOP && Math.abs(p.vy) > 0.7 * sp && p.x < los + 12 * YL && Math.abs(p.y - Ly) < R) { PR_Y = Math.max(Ly - R, Math.min(Ly + R, p.y + p.vy * U.wall * k)); tx = Math.max(tx, p.x + 0.5 * YD); }
  }
  return tx;
}
function qeReact(d) {
  if (d.qeP !== runPid || !(d.qeW > 0.5) || !dfxLive()) return 1;
  const g = Math.hypot(ball.tx - d.qeX, ball.ty - d.qeY);
  const er = Math.max(0.8, Math.min(1.2, cpuDK(d, 'eyesRd')));   // (CPU READ QB EYES: x the head start, capped)
  return g < QB_EYES.near * YD ? 1 - QB_EYES.react * er : g > QB_EYES.wide * YD ? 1 + QB_EYES.wrong / er : 1;
}
function defendBall(d, dt) {
  if (d.action) return updateAction(d, dt);
  if (catchWinMove(d, dt)) return;   // (he wins this throw: to its path, 4.1)
  if (fooled(d, dt)) return;
  // a deep shot: the safeties read it off the QB's arm and go get it
  const deepShot = d.role === 'S' && !d.blitz && ball.tx > los + DEEP_BALL.air * YL;
  const react = (deepShot ? Math.min(d.react, DEEP_BALL.react) : d.zone.deep && ball.tx > los + 15 * YL ? Math.min(d.react, 0.15) : d.react) * btReadK(d) * abilReactK(d);   // (abilities: Click and Close, Zone Eyes, Ball Eyes, Robber, Jump the Route; Tunnel Vision QB = later) (ball skills: a good one finds it sooner)
  if (!d.man && ball.age <= react * qeReact(d) * cpuDK(d, 'dbReact')) return zoneDefend(d, dt);   // (a man DB knows his assignment: no read delay at the throw; zone men still read it)   // (CPU DB REACTION)   // (QB_EYES: thrown where he read it = a beat sooner, away from it = a beat later)
  if (deepShot) d.eyes = 'ball';
  if (dbGoMove(d, dt)) return;   // (a stray ball, his eyes on it: he goes to meet it, DB_TRACK)
  const px = d.x, py = d.y;
  // beaten: the receiver will get there first, so play through him and go up to bat it away
  const remaining = (1 - ball.p) * ball.T;
  const beaten = tgt && dist(d, tgt) < 4 * YD &&
    Math.hypot(d.x - ball.tx, d.y - ball.ty) > Math.hypot(tgt.x - ball.tx, tgt.y - ball.ty) + 0.5 * YD;
  if (beaten && !d.jumped && !pushedOff(d) && remaining <= JUMP_TIME / 2 + 0.05 && dist(d, tgt) < 2 * YD) {
    d.jumped = true;
    // (how high the ball will be when he's at the top of a leap: a low ball (or one under his hands) gets a dive at it, not a jump over it)
    const pk = Math.min(1, ball.p + (JUMP_TIME / 2) / Math.max(0.01, ball.T)), zPk = passZ(ball, pk);
    if (zPk <= Math.max((d.reachZ || 0) * 0.8, STAND_CATCH)) {
      if (Math.hypot(d.x - ball.tx, d.y - ball.ty) <= DIVE_LUNGE * 1.6) { startDive(d, ball.tx, ball.ty, DB_DIVE.dur, DIVE_LUNGE); d.diveTip = true; return; }
    } else {
      d.action = 'jump';
      d.act = { t: 0, dur: JUMP_TIME, h: Math.max(14 * S, Math.min(JUMP_REACH, zPk) - 16 * S) };
      d.vx = d.svx; d.vy = d.svy;
      d.swatJump = true;
      return;
    }
  }
  // covering the target: stay on the receiver rather than bailing to the ball. If the ball
  // comes within his reach on the way, the bat/pick rolls in updateFlight still happen.
  const covering = tgt && dist(d, tgt) < 6 * YD;
  const near = Math.hypot(d.x - ball.tx, d.y - ball.ty) < 22 * YD;
  const onMan = { x: tgt.x + tgt.vx * 0.25 + (d.zone.deep && !(d.trailAll && d.fightPid === runPid) ? 0.8 * YD : 0), y: tgt.y + tgt.vy * 0.25 };
  // with the ball in the air he fights to get between the receiver and the ball (a better cover man gets there more often, and further)
  if (d.man || covering) {
    const bx = ball.tx - tgt.x, by = ball.ty - tgt.y, bl = Math.hypot(bx, by);
    if (bl > 0.8 * YD) {
      if (d.fightPid !== runPid) { d.fightPid = runPid; d.fightRoll = 0.35 + Math.random() * 0.65; d.trailAll = dist(d, tgt) < 6 * YD && dist(d, qb) < dist(tgt, qb) - 0.3 * YD; }   // (trailAll: he was behind his man when the ball came out)
      const skill = Math.max(0, Math.min(1, (covOf(d) - 0.7) * 1.4 * d.fightRoll));   // (a per-play roll: he won't always win the spot)
      const step = Math.min(bl, 1.6 * YD) * DEEP_COV.between * skill * (d.trailAll ? Math.min(1, DEEP_COV.trailK * cpuDK(d, 'dbRec')) : 1);   // (CPU DB RECOVERY: a trailing man fights back on top sooner)   // (a DB who trailed the whole route fights for position but doesn't get on top of the receiver)
      onMan.x += bx / bl * step; onMan.y += by / bl * step;
    }
  }
  // (a safety on a deep shot plays the ball, not the man, unless he's beaten and has to play through him)
  // thrown right at him with no receiver within catching range of it: he leaves the man and goes for the ball
  if (covering && !deepShot && dfxLive() && !udCtl(d)) bpPhase(d, remaining);   // (BALL_PHASE: in phase he looks back for it late; out of phase his eyes stay on the man, who he is already playing)
  const stray = !beaten && Math.hypot(tgt.x - ball.tx, tgt.y - ball.ty) > CATCH_RADIUS * 1.5 && Math.hypot(d.x - ball.tx, d.y - ball.ty) < 14 * YD;
  if (stray) d.eyes = 'ball';
  // already on the receiver (within 3.5 yd) and not beaten: he stays attached rather than peeling off for the ball
  const attached = tgt && !beaten && dist(d, tgt) < ATTACH_RANGE * YD;
  // can't get a hand on it (the spot is further than he can run + dive before it arrives): he stops chasing the ball and gets set to tackle the receiver
  const canTip = Math.hypot(d.x - ball.tx, d.y - ball.ty) <= (d.top || 6 * YD) * Math.max(0, remaining + 0.15) * TACKLE_FIRST.run + DIVE_LUNGE * TACKLE_FIRST.dive;
  const tackleFirst = !!tgt && !canTip && !stray && dist(d, tgt) < TACKLE_FIRST.near * YD;
  // too far to play the ball and not on the man: take a pursuit angle to a spot downfield of the catch point (between it and his end zone), so a catch is met, not chased
  const spotD = Math.hypot(d.x - ball.tx, d.y - ball.ty);
  const angleUp = !!tgt && !canTip && !stray && !beaten && !attached && !(covering && dist(d, tgt) < YAC_ANGLE.onMan * YD) && spotD < YAC_ANGLE.near * YD;
  const angleT = angleUp ? { x: ball.tx + Math.min(YAC_ANGLE.cap * YL, spotD * YAC_ANGLE.lead), y: ball.ty + (d.y - ball.ty) * YAC_ANGLE.side } : null;
  let t = angleT ? angleT : beaten || attached || tackleFirst || (covering && !deepShot && !stray) ? onMan : near || stray ? ballPointFor(d) : { x: ball.tx, y: ball.ty };
  if (t !== onMan && t !== angleT) { const o = btOff(d); if (o.x || o.y) t = { x: t.x + o.x, y: t.y + o.y }; }   // (playing the ball: he goes where he reads it coming down, and corrects as it drops)
  if (t !== onMan && t !== angleT) { const b = ballOrSpot(d, t.x, t.y); if (b.x !== t.x || b.y !== t.y) t = b; }   // (and no standing at the spot with the ball still short of it)
  // same legs as in coverage: no extra burst just because the ball's in the air
  const zt = d.zoneTop || d.top;
  steer(d, t.x, t.y, Math.min(d.top, deepShot ? zt * DEEP_BALL.speed : beaten ? zt : t === onMan ? zt * COVER.manSpeed * covSpeed(d) * (d.passed || !d.man ? 1 : DB_BACK) : zt), d.accel * (deepShot ? DEEP_BALL.accel : 1), dt);   // (on the man: the same pace he had in coverage before the throw)
  clampField(d);
  setVelocity(d, px, py, dt);
  d.reach = dist(d, ball) < 3 * YD;
  d.engaged = !!tgt && ball.age > 0.2 && dist(d, tgt) <= HANDFIGHT_RANGE;
  // hand-fighting: squared up on the receiver, helmet and hands on him
  d.fightOn = d.engaged ? tgt : null;
  if (d.engaged) { tgt.handfight = true; d.reach = false; if (Math.abs(tgt.x - d.x) > 0.2 * YD) d.face = tgt.x > d.x ? 1 : -1; }
  // the receiver wins it: a subtle push-off, and the defender's knocked off his line for a beat
  if (d.engaged && !tgt.action && Math.hypot(tgt.x - ball.tx, tgt.y - ball.ty) < PUSH_OFF.near && Math.abs(clock - (tgt.pushOffAt ?? -9)) > PUSH_OFF.every &&
      Math.random() < PUSH_OFF.rate * rv(tgt, 'str', d, 'str', 'power') * dt) {
    tgt.pushOffAt = clock;
    const hx = d.x - tgt.x, hy = d.y - tgt.y, hl = Math.hypot(hx, hy) || 1;
    d.x += hx / hl * PUSH_OFF.shove; d.y += hy / hl * PUSH_OFF.shove;
    clampField(d);
    d.frozenUntil = clock + PUSH_OFF.stun;
    d.pushedUntil = clock + PUSH_OFF.upset;
    d.engaged = false; d.fightOn = null; tgt.handfight = false;
  }
  // he feels it coming: near the catch point late in the throw, both hands go up to get a finger on it
  d.tipArms = remaining < TIP_ARMS.time && (Math.hypot(d.x - ball.tx, d.y - ball.ty) < TIP_ARMS.range || (tgt && dist(d, tgt) < TIP_ARMS.range * 0.7));
  d.tipK = d.tipArms ? Math.min(1, (d.tipK || 0) + TIP_ARMS.raise * dt) : 0;
  if (d.tipArms) d.reach = false;
}

// Get-up looks (dur = seconds up off the turf, w = odds; hop = spring off the turf, hunch = bent over on the way up, wob = stagger as he finds his feet)
const GETUP_K = 2.2;   // x every get-up's length: players take longer to rise (and the rise eases in and out, see the getup draw)
const GETUP_SINK = 2;   // touched down while getting up: the rise plays backward this many x as fast, back down onto the turf
const GETUP_TACKLE = 0.5;   // ...unless he's this far up (share of the rise): then he's tackled like a standing man
const GETUP_ST = { push: { dur: 0.45 * GETUP_K, w: 5 }, spring: { dur: 0.32 * GETUP_K, w: 2, hop: 1.5 }, slow: { dur: 0.7 * GETUP_K, w: 2, hunch: 0.16 }, stagger: { dur: 0.6 * GETUP_K, w: 1.5, wob: 0.12 },
  // get-up looks (w 0: never the random pick)
  toKnee: { dur: 0.6 * GETUP_K, w: 0, look: true }, kipUp: { dur: 0.4 * GETUP_K, w: 0, look: true }, helmetHand: { dur: 0.7 * GETUP_K, w: 0, look: true },
  pointFirst: { dur: 0.4 * GETUP_K, w: 0, look: true }, lookRef: { dur: 0.6 * GETUP_K, w: 0, look: true }, pulledUp: { dur: 0.55 * GETUP_K, w: 0, look: true } };
function pickGetUp(p) {
  const keys = Object.keys(GETUP_ST), tired = Math.min(1, Math.max(0, 1 - (p.stam ?? 1)));   // (a winded man gets up slower)
  let r = Math.random() * keys.reduce((t, k) => t + GETUP_ST[k].w * (k === 'slow' ? 1 + tired * 2 : k === 'spring' ? 1 - tired * 0.6 : 1), 0);
  for (const k of keys) { r -= GETUP_ST[k].w * (k === 'slow' ? 1 + tired * 2 : k === 'spring' ? 1 - tired * 0.6 : 1); if (r <= 0) return k; }
  return 'push';
}
// Smooth get-up: drawPlayer notes every grounded player's body transform each frame (p.gPose, relative to his feet frame, + p.gLegs);
// getUp splits it into turn / scale / shear / offset (getUpFrom) and the getup draw eases those to standing, so nothing snaps.
// Phases by eased progress: legs tuck to a kneel by `kneel`, a lunge by `lunge`, then stand; hands planted on the turf (handDrop
// sprite units under each shoulder) until `plantOff`, lifting over `plantEase`; hips sink `sink` while on a knee; facing swaps after `turn`.
const GETUP_LOOK = { kneel: 0.35, lunge: 0.7, plantIn: 0.12, plantOff: 0.5, plantEase: 0.25, handDrop: 8.5, sink: 5, turn: 0.7, fresh: 0.3, armsFrom: 0.2,
  // side view (drawn by gu2Body / gu2Arms in 07). Shares of the eased rise: by `a` he has turned
  // from the pose he lay in to lying in profile (`prone` rad off upright, chest down), hands planted from `handIn`; by `b` the arms are straight (`top`),
  // toes down; by `c` the knees are under him (`kneelA`, hips sunk `sink`); then he stands. Hands leave the turf over `liftW` around c, the arm chain hands
  // back to the normal arms at `armsOff`; a facing change waits until `turn`. `lift` = body thickness kept off the turf at prone. log = the [GETUP] lines.
  p2: { prone: 1.42, top: 1.0, kneelA: 0.34, a: 0.16, b: 0.45, c: 0.72, handIn: 0.05, liftW: 0.08, armsOff: 0.9, turn: 0.86, lift: 3 }, log: false };   // armsFrom = share of the rise over which the hands ease from where they were last drawn
const GU_KNEEL = [[-3, 0.1, 1.5], [3, -1.5, 0.9]], GU_LUNGE = [[-3, 0.45, 0.9], [3, -0.8, 0.85]], GU_STAND = [[-3.5, 0, 0.05], [3.5, 0, 0.05]];
const GU_FLAT = [[-1.5, 0, 0.05], [1.5, 0, 0.05]], GU_LEGS = [[0, 0, 0], [0, 0, 0]];   // (straight legs, toes down, for the push-up; GU_LEGS = getUpLegs' scratch result)
const guEase = p => { const u = Math.max(0, Math.min(1, p.act.t / p.act.dur)); return u * u * u * (u * (6 * u - 15) + 10); };
function getUpFrom(p) {
  const m = p.gPose;
  if (!m || !(clock - (p.gPoseT ?? -99) < GETUP_LOOK.fresh) || clock < (p.gPoseT ?? 0)) return null;
  const bx = p.big ? 1 + 0.18 * bulkOf(p) : 1, by = p.big ? 1 + 0.08 * bulkOf(p) : 1;   // (the big-man scale is drawn on top again: take it out)
  const a = m.a / bx, b = m.b / bx, c = m.c / by, d = m.d / by;
  const dec = g => { const A = a * g, B = b * g, sx = Math.hypot(A, B) || 1; return { R: Math.atan2(B, A), sx, sy: (A * d - B * c) / sx, k: (A * c + B * d) / sx, g }; };
  let q = dec(p.face || 1);
  if (q.sy < 0) q = dec(-(p.face || 1));   // (lying mirrored the other way: he rises that way, then turns)
  return { ...q, e: m.e, f: m.f, z: p.z || 0, legs: p.gLegs ? p.gLegs.map(l => l.slice(0, 3)) : null, hands: p.gHands ? p.gHands.map(h => h.slice()) : null };
}
const GU_L0 = [[-3.5, 0, 0], [3.5, 0, 0]];
// the rise's legs as one curve through four poses (Catmull-Rom per number, k = 0..1 between B and C), so the knees never stop between stages
function guMix4(A, B, C, D, k) { const o = GU_LEGS; for (let i = 0; i < 2; i++) { const a = A[Math.min(i, A.length - 1)], b = B[Math.min(i, B.length - 1)], c = C[i], d = D[i], r = o[i]; for (let j = 0; j < 3; j++) r[j] = guCR(-1, 0, 1, 2, a[j], b[j], c[j], d[j], k); } return o; }
function getUpLegs(p) {
  const e = guEase(p), K = GETUP_LOOK, L0 = (p.act.g0 && p.act.g0.legs) || GU_L0;
  if (p.act.tkR == null) {   // (legs straight through the press, knees under, a lunge, up)
    const P = K.p2, m = (P.c + 1) / 2;
    if (e < P.b) return guMix4(L0, L0, GU_FLAT, GU_KNEEL, e / P.b);
    if (e < P.c) return guMix4(L0, GU_FLAT, GU_KNEEL, GU_LUNGE, (e - P.b) / (P.c - P.b));
    if (e < m) return guMix4(GU_FLAT, GU_KNEEL, GU_LUNGE, GU_STAND, (e - P.c) / (m - P.c));
    return guMix4(GU_KNEEL, GU_LUNGE, GU_STAND, GU_STAND, (e - m) / (1 - m));
  }
  if (e < K.kneel) return guMix4(L0, L0, GU_KNEEL, GU_LUNGE, e / K.kneel);
  if (e < K.lunge) return guMix4(L0, GU_KNEEL, GU_LUNGE, GU_STAND, (e - K.kneel) / (K.lunge - K.kneel));
  return guMix4(GU_KNEEL, GU_LUNGE, GU_STAND, GU_STAND, (e - K.lunge) / (1 - K.lunge));
}
// Back on his feet after hitting the turf: a short get-up before he can chase again.
function getUp(p) {
  // (out of a hug / fold tackle: he gets up from the pose he landed in, the short way round: sits up off his back, never another somersault)
  const tk = p.act && p.action === 'down' && TK_ST[p.act.tk] ? TK_ST[p.act.tk] : null;
  const tkR = tk ? wrapAngle(tk.c(1, p.act.tkDir || 1).R || 0) : null;
  const gu = tk ? null : pickGetUp(p);   // (every get-up picks one of a few looks: push-up, spring, slow, stagger)
  const gl = tk ? null : guLookPick(p, p.action);
  const g0 = getUpFrom(p);   // (the pose he's lying in right now, as last drawn: the rise starts from exactly there)
  const lenK = state === 'done' ? 1 + GETUP_WAIT.len * guHitK(p) : 1;   // (after the whistle: a big hit = a long, heavy rise; live-play get-ups unchanged)
  p.act = { t: 0, dur: (tk ? TK_GETUP : GETUP_ST[gu].dur) * lenK, angle: p.act.angle ?? 0, from: p.action, tkR, gu, g0, gl, ro: p.action === 'down' && !!p.act.reachOut };   // (ro: out of a ball reach: looks only, the ball arm comes back in from it)
  if (GETUP_LOOK.log) { const L = window.GU_LOG || (window.GU_LOG = []); if (L.length < 2000) L.push('[GETUP] ' + p.num + ' ' + p.act.from + ' g0? ' + (g0 ? 1 : 0) + ' ' + gu + ' ' + gl + (tk ? ' tk' : '')); }
  p.action = 'getup'; p.downMiss = false; p.upAt = null;
  p.tackling = false; p.hitStick = false; p.z = 0;
}

// Cut block: a blocker (smaller ones most often) dives at his man's legs. It takes the defender down, unless he hops it:
// then the blocker is the one on the turf. Lets a small receiver take out a bigger linebacker.
const CUT = { base: 0.03, small: 0.22, cap: 0.35, win: 0.6, down: 1.4, miss: 1.7 };
function tryCutBlock(b, d) {
  d.cutTried = d.cutTried || new Set();
  if (d.cutTried.has(b) || d.action || b.action) return false;
  if (kickoffPlay || puntRetPlay || state === 'kick' || state === 'kickoff' || state === 'punt' || state === 'picked' && puntRet) return false;   // (no cut blocks on special teams)
  d.cutTried.add(b);
  // cutting a man another blocker has engaged is a chop block: a disciplined blocker doesn't try it, a sloppy one sometimes does (and may be flagged)
  const chop = !!(d.blockers && d.blockers.some(o => o !== b)) && isRunPlay && !kickoffPlay;
  if (chop && Math.random() >= RBL.chop * (1 - (b.rbl ?? 0.5))) return false;
  const smaller = Math.max(0, wz(d) - wz(b));
  if (Math.random() >= Math.min(CUT.cap, CUT.base + CUT.small * smaller) * (b.team === 'off' && !ols.includes(b) ? 1.3 : 1) * (1 + RBL.cutSkill * ((b.rbl ?? 0.5) - 0.5)) * runDK(d)) return false;
  const win = Math.random() < CUT.win * rv(b, 'str', d, 'str', 'block') ** 0.5;
  b.assign = null; d.blockers = null; d.engaged = false; d.shed = true; d.tackling = false;
  // the blocker fires low through the man's thighs like a hit stick (shoulder first, bent at the waist, not a flat dive), aimed where the legs
  // will be at contact; the man only goes down at the contact frame (lowContact from updateAction), so nobody snaps into a pose
  const lead = diveEta(b, d.x, d.y) * CUT_LOOK.contact;
  startDive(b, d.x + (d.vx || 0) * lead, d.y + (d.vy || 0) * lead, CUT_LOOK.dur, (win ? CUT_LOOK.lunge : CUT_LOOK.lunge * 1.3) * YD);
  b.act.lowHit = { kind: 'cut', d, win }; rlCut(b, d, win); b.recoverUntil = clock + (win ? 0.7 : CUT.miss);   // (missed: he hops it and the blocker's the one on the turf)
  return true;
}
// looks: lean = how far the blocker bends into it before contact (1 = flat), contact = share of the lunge where he hits, shake = screen kick
const CUT_LOOK = { dur: 0.3, lunge: 1.0, contact: 0.5, lean: 0.42, shake: 7 };
// a pancake: momentum (blocker moving at momV+ yd/s: lowered shoulder, impact frame, the man flattened and thrown back launch yd) or the drive
// (feet driving, outleveraged onto his backside: sit s, pushed back push yd over slideT s, the blocker lying on top of him so he can't get up)
const PANCAKE_LOOK = { momV: 3.2, hitDur: 0.24, hitLunge: 0.9, launch: 2.4, launchDur: 0.42, shake: 12, sit: 2.1, push: 0.9, slideT: 0.35, onTop: 0.32 };
function lowContact(b, L) {   // the contact frame of a cut block / momentum pancake (once, from updateAction)
  const d = L.d; L.done = true;
  if (!d || (d.action && d.action !== 'reel')) return;
  if (L.kind === 'cut') {
    if (!L.win) { if (!d.action) d.z = 0; return; }
    const sp = Math.hypot(d.vx || 0, d.vy || 0), ux = sp > YD ? d.vx / sp : Math.sign(b.x - d.x) || 1, uy = sp > YD ? d.vy / sp : 0;
    startDive(d, d.x + ux * 2 * YD, d.y + uy * 2 * YD, 0.35, 1.0 * YD); rlCutHit(b, d);   // (legs cut out: he pitches forward over the blocker, the way he was going)
    d.recoverUntil = clock + CUT.down;
    impacts.push({ x: d.x, y: d.y - 4 * S, t: 0 }); blockThud();   // (a block: no hit-stick boom or screen shake)
    popup(d, 'JAMMED', '#ffb36b', undefined, true, true);   // (the mini thud icon, same as a jam)
  } else {   // momentum pancake: flattened, thrown onto his back
    const hx = d.x - b.x, hy = d.y - b.y, hl = Math.hypot(hx, hy) || 1;
    startDive(d, d.x + hx / hl * 4 * YD, d.y + hy / hl * 4 * YD, PANCAKE_LOOK.launchDur, PANCAKE_LOOK.launch * YD);
    d.act.angle += Math.PI; d.recoverUntil = clock + 1.9;
    impacts.push({ x: d.x, y: d.y - 10 * S, t: 0 }); pancakeSfx(d, PANCAKE_LOOK.launchDur * 1000);   // (the pop, then his back on the turf as the launch lands)
    popup(d, 'PANCAKE', '#7fe3ff');
  }
}

// pancakes / cut blocks: a plain thud, never the hit-stick sound or shake, and one per BLOCK_THUD s when several land together
const BLOCK_THUD = 0.35;
let blockThudAt = -9;
function blockThud() { if (clock - blockThudAt < BLOCK_THUD && clock >= blockThudAt) return; blockThudAt = clock; blockSfx(); }   // (its own quiet thump, never a tackle clip)
// Pancake: a run blocker drives his man flat on his back (one roll per blocker/defender pair).
const PANCAKE_DRIVE = [0.5, 0.7];   // a pancake isn't instant: the blocker drives his feet for [min, + random] s on the man, and only then puts him down
// a second-level / perimeter run block's hold from the matchup (RUN_BLOCK.lv2): his strength and tackling vs the blocker(s)' strength and blocking, real size both ways
function lv2Hold(d, eng) {
  const L2 = RUN_BLOCK.lv2; let e = 0;
  for (const b of eng) e += L2.str * (rz(d, 'str') - rz(b, 'str')) + L2.tck * rz(d, 'tck') - L2.blk * (b.at && b.at.rbk != null ? rz(b, 'rbk') : rz(b, 'blk'))
    + L2.wt * ((d.wt || 0) && (b.wt || 0) ? (d.wt - b.wt) / BODY.wtStep : 0) + L2.ht * ((d.ht || 0) && (b.ht || 0) ? (b.ht - d.ht) / BODY.htStep : 0);
  return Math.max(L2.lo, Math.min(L2.hi, Math.exp(-L2.k * e / eng.length)));
}
function tryPancake(b, d, odds, sure) {   // sure = the mirror block was won (17 pcrMirTick): he goes down now
  if (!sure && pcrMineP(b)) return false;   // (a Career player earns his: pcrMirTick)
  d.pancakeTried = d.pancakeTried || new Set();
  if (d.pancakeTried.has(b) && !sure) return false;
  d.pancakeAt = d.pancakeAt || new Map();
  if (!d.pancakeAt.has(b)) { d.pancakeAt.set(b, clock + PANCAKE_DRIVE[0] + Math.random() * PANCAKE_DRIVE[1]); rlStick(b, d); }   // (the clock starts at first contact)
  if (clock < d.pancakeAt.get(b) && !sure) return false;
  d.pancakeTried.add(b);
  const olBlock = ols.includes(b) && !kickoffPlay;   // (kickoff blockers are special-teamers, not linemen)
  const table = odds || (olBlock || b.pos === 'TE' ? PANCAKE : WR_PANCAKE);   // a tight end blocks like a lineman
  // momentum: a lineman who's moving (a pull, a climb, a fast release) hits harder, so his speed rating matters too
  const mom = 1 + PANCAKE_MOM.k * Math.min(PANCAKE_MOM.cap, Math.hypot(b.vx || 0, b.vy || 0) / OL_RUN) * (b.spdMult || 1);
  if (!sure && !(isRunPlay && xfOn(b, 'bulldozer')) && Math.random() >= abilPanK(b) * (table[d.role] || 0) * PANCAKE_SCALE * runDK(d) * (olBlock ? rmo(b, 'str', 'block') / rm(d, 'str', 'block') : rv(b, 'str', d, 'str', 'block')) * (olBlock ? mom : 1) / (kickoffPlay ? KICK_COVER.shed / (puntRetPlay ? 1 : KO_RET.pan) : 1) * (state === 'run' && d.runWin ? (d.runWin === 'pancaked' ? RUN_BLOCK.pan.yes : RUN_BLOCK.pan.no) : 1)) return false;   // (the kickoff team sheds blocks better)
  rlPan(b, d, Math.hypot(b.vx || 0, b.vy || 0) >= PANCAKE_LOOK.momV * YD && !b.action);   // (looks only)
  d.tackling = false; d.shed = true; d.engaged = false; d.blockers = null; d.panPid = runPid;   // (a defensive back's grade reads panPid, pcrDbGrPlay)
  d.flat = { t: clock };   // (looks only: drawn squashed flat for a beat once he's on the turf, see drawPlayer / PAPER_FX)
  xfEvent(b.src, 'pancake'); xfEvent(d.src, 'pancakeT');   // (the man flattened, Pencil Sharpener's off)
  b.assign = null;                   // and goes looking for someone else
  const L = PANCAKE_LOOK, bsp = Math.hypot(b.vx || 0, b.vy || 0), hx = d.x - b.x, hy = d.y - b.y, hl = Math.hypot(hx, hy) || 1;
  if (bsp >= L.momV * YD && !b.action) {   // momentum: shoulder lowered into him, the hit lands at the contact frame (lowContact)
    startDive(b, d.x, d.y, L.hitDur, L.hitLunge * YD);
    b.act.lowHit = { kind: 'pk', d }; b.recoverUntil = clock + 0.9;
  } else {   // the drive: outleveraged onto his backside, pushed back, the blocker lands on top of him and keeps him there
    const vx = hx / hl * L.push * YD / L.slideT * 2, vy = hy / hl * L.push * YD / L.slideT * 2;
    d.action = 'sit'; d.act = { t: 0, dur: L.sit, vx, vy, slideT: L.slideT }; d.svx = d.svy = 0; d.vx = d.vy = 0;
    d.recoverUntil = clock + L.sit * (xfOn(b, 'detention') ? ABIL_FX.detention : 1);   // (Detention: stays down longer)
    if (!b.action) {   // (the blocker keeps his feet and just walks him down: no hit-stick dive, shake or boom for a drive pancake)
      b.recoverUntil = clock + L.sit - 0.25;   // (gets off him just before he rises)
    }
    pancakeSfx(d, L.slideT * 1000);   // (the pop, then him landing on the seat at the end of his slide)
    popup(d, 'PANCAKE', '#7fe3ff');
  }
  if (!kickoffPlay && !puntRetPlay && state !== 'kickoff' && state !== 'punt') pstOL(b, 'pk');   // (linemen, tight ends and receivers all get their pancakes)
  celebNote('pancake', b, { tgt: d });
  return true;
}

// Stiff arm: he locks the man up at arm's length (slowing down while he does), for a while or only a
// split second, then the shove either knocks him off or he wraps up. A second man arriving mid-stiff-arm
// gets a quick shove at reduced odds.
const stiffOdds = (c, d, k = 1) => d.sucker || xfOn(c, 'freightTrain') || pcrTutSure() || ftMoveSure(c) ? 1 : Math.min(Math.min(0.8, STIFF.cap * brkK(c, d)), brkK(c, d) * STIFF.win * k * (d.role === 'LB' ? 0.8 : 1) * (d.hitStick ? HIT_STICK_VS.stiff : 1) * (c.pos === 'TE' ? 1.2 : 1) * rv(c, 'str', d, 'str', 'power') * (c.team === 'off' ? c.stiffEff ?? 1 : 1)) * (c === playCatcher && abilOn(c, 'rumbler') ? ABIL_FX.rumbler : 1) * catchBreakK(c, true);   // a missile is hard to hold off
// a tackle at the legs (gator roll, a shoestring dive at the ankles, a man hanging on an ankle) goes in under a stiff arm: the arm can't touch it
const lowTk = d => !!d && (d.action === 'clasp' || (d.action === 'dive' && (d.tkStyle === 'gator' || d.lowDive)));
// the hold-off tug-of-war, every frame while a man is held at arm's length: -1 = he tears the arm off and wraps up, 1 = the runner throws him off, 0 = still fighting
function stiffTug(L, held, dt) {
  if (L.rip && held > 0.35 && Math.random() < 1 - Math.exp(-L.rip * dt)) return -1;
  if (L.noTug || held <= STIFF.struggle.min) return 0;
  L.grip = (L.grip ?? 0.5) + ((L.win - STIFF.win) * STIFF.struggle.tilt + (Math.random() - 0.5) * STIFF.struggle.noise) * dt;
  return L.grip <= 0 ? -1 : L.grip >= 1 ? 1 : 0;
}
// which arm carries the ball (ballSide: -1 = the arm toward the top sideline, +1 = toward the bottom / near one). Tucked in the outside arm on
// getting it; switched only well past the middle (BALL_ARM.hyst), never mid-move or while an arm is out, and the switch takes a beat
// ballSide is near / far, so it follows his facing: when he turns round (c.face flips) the same HAND carries it, now on the other side (ballFace)
function ballArm(c) {
  if (!c.hasBall) return;
  const out = c.y < MID ? -1 : 1;
  if (c.ballPid !== runPid) { c.ballPid = runPid; c.ballSide = 0; c.ballSwapUntil = 0; }   // (a new play: tucks it fresh)
  if (!c.ballSide) {   // (on getting it: the arm away from a defender close by, else the outside arm)
    let n = null, nd = BALL_ARM.foe * YD; for (const d of dl.concat(back7)) { const e = Math.hypot(d.x - c.x, d.y - c.y); if (e < nd) { nd = e; n = d; } }
    c.ballSide = n ? -(Math.sign(n.y - c.y) || out) : out; c.ballFace = c.face; return;
  }
  if (c.ballFace !== c.face) { c.ballSide = -c.ballSide; c.ballFace = c.face; }
  if (c.ballSide !== out && Math.abs(c.y - MID) > BALL_ARM.hyst * YD && !c.stiff && !c.stiffLock && !c.action && !(c.ballSwapUntil > clock) && !(c.ctT != null && clock - c.ctT < BALL_ARM.settle)) {
    c.ballSide = out; c.ballSwapUntil = clock + BALL_ARM.swap;
  }
  if (c.stiff && !c.stiffLock) stiffAim(c);
}
// stiff arm held, nobody on it yet: the free arm goes to the side of the nearest man on his feet (the CPU's chosen man first); the ball moves to the other arm
// with the contact swap's beat (STIFF.swapT). Nobody in range: the arm stays where it is. Looks + which arm only: the odds still come from stiffArm.
function stiffAim(c) {
  const n = (c.stiffTgt && c.stiffTgt.action !== 'down') ? c.stiffTgt : stiffNearest(c);
  c.stiffAimD = n || null;
  if (!n) return;
  const dy = n.y - c.y, want = Math.sign(dy) || c.stiffSide || -(c.ballSide || 1);
  if (want === c.stiffSide) return;
  if (c.stiffSide && (Math.abs(dy) < STIFF_AIM.hyst * YD || clock - (c.stiffAimT || -9) < STIFF_AIM.hold)) return;
  c.stiffSide = want; c.stiffAimT = clock;
  if (c.ballSide === want) { c.ballSide = -want; c.ballSwapUntil = clock + STIFF.swapT; }
}
// strength + weight edge of the runner over the man he's holding off (1 = even)
const stiffPower = (c, d) => rv(c, 'str', d, 'str', 'power') * (c.wt && d.wt ? (c.wt / d.wt) ** STIFF.wtK : 1);
// --- stiff arm outcomes (v0.46)
// where the held man came from, read once when the arm lands (same front test as missReel): front = in his path, side = a pursuit angle, back = chasing, low = an upper-body diver
function saAngle(c, d) {
  if (d.action === 'dive') return 'low';
  const cs = Math.hypot(c.vx || 0, c.vy || 0), dd = Math.hypot(d.x - c.x, d.y - c.y) || 1;
  const dot = cs > YD ? ((d.x - c.x) * c.vx + (d.y - c.y) * c.vy) / (cs * dd) : (d.x - c.x) * (c.face || 1) / dd;
  return dot > 0.35 ? 'front' : dot < -0.35 ? 'back' : 'side';
}
// angle + his speed at contact: x the win odds (kept on the lock as L.k)
const saSitK = (c, ang) => (STIFF.angle[ang] ?? 1) * (1 + STIFF.speedK * Math.min(1, Math.hypot(c.vx || 0, c.vy || 0) / (STIFF.speedRef * YD)));
const saCount = c => { c.saN = c.saPid === runPid ? (c.saN || 0) + 1 : 1; c.saPid = runPid; };   // (stiff arms he has thrown this play: the arm grab)
const SA_REEL = { stagger: 'stiffShove', down: 'stiffDown', sit: 'saSitDown', spinOut: 'saSpinOut', slideOff: 'saSlideOff', oob: 'saOobTumble' };
// a won shove: which way he goes (weights STIFF.out, x strength + weight and the win margin; out of bounds only near the sideline he's on)
function saOutcome(c, d, margin) {
  const pw = Math.max(0.6, Math.min(1.6, stiffPower(c, d))), edge = Math.min(d.y - Y_MIN, Y_MAX - d.y), toLine = Math.sign(d.y - c.y) === (d.y < MID ? -1 : 1);
  const ws = Object.entries(STIFF.out).map(([k, o]) => [k, k === 'oob' && !(edge < STIFF.oobYd * YD && toLine) ? 0 : o.w * pw ** (o.pw || 0) * (1 + 2 * Math.max(0, margin)) ** (o.mg || 0)]);
  let r = Math.random() * ws.reduce((s, w) => s + w[1], 0);
  for (const [k, w] of ws) if ((r -= w) <= 0) return k;
  return 'stagger';
}
// both stiff-arm paths: a won shove. The outcome is rolled first, the reaction follows it (an iconic one may replace the look)
function saWon(c, d, margin) {
  d.tackling = false; d.resolved = true;
  const out = tut ? (Math.random() < STIFF.fall ? 'down' : 'stagger') : saOutcome(c, d, margin), style = REEL_ST[SA_REEL[out]] ? SA_REEL[out] : 'stiffShove';
  const ico = missReel(c, d, 'stiff', style);
  if (c === qb) d.missedQB = clock;   // (a rusher the QB stiff-armed is beaten, like a juked / spun one: escapeSack lets him go while he recovers)
  if (!ico) popup(c, 'STIFF ARM', '#ffd94a');   // (steam off the carrier's helmet)
  if (out === 'stagger' || out === 'spinOut') { d.slow = Math.max(d.slow || 0, STIFF.stagger); d.stiffed = clock; }
  if (out === 'slideOff' && d.act && d.act.style === 'saSlideOff') { d.act.shoe = 1; SA_SHOE.set(d, c); }   // (his lunge at the ankles late in the reel: saShoeTry from updateReel; the runner is kept off the taped act)
  if (out === 'oob' && d.act && d.act.style === 'saOobTumble') d.act.oob = Math.sign(d.y - MID) || 1;
  c.boostUntil = clock + POWER_BOOST.time;   // free of him: a burst, and he's harder to bring down for a moment
  SA_GAME[saKey(c)] = saWinsOf(c) + 1;
  if (typeof saAfterWin === 'function') saAfterWin(c, d, out, ico);   // (looks / celebrations: 07)
  return out;
}
// a lost one: the tackle is still tackleCarrier's; this only picks how it's drawn (rip-down / duck-under / arm grab / bear-up). Returns who makes the tackle
function saLost(c, d) {
  const L = STIFF.lose, n = Math.max(0, (c.saN || 1) - 1);
  const ws = [['rip', L.rip], ['duck', L.duck], ['grab', L.grab + L.grabPer * n], ['bear', L.bear]];
  let r = Math.random() * ws.reduce((s, w) => s + w[1], 0), k = 'rip';
  if (!tut) for (const [kk, w] of ws) if ((r -= w) <= 0) { k = kk; break; }
  d.saLoss = { k, t: clock }; d.saHeld = null; c.saLook = null;
  if (k !== 'bear') return d;
  const nx = [...back7, ...dl, ...(c.team === 'def' ? [qb, ...rbL(), ...ols, ...recs] : [])].filter(o => o !== d && o.team !== c.team && !o.action && !o.engaged && dist(o, c) < L.bearYd * YD).sort((a, b) => dist(a, c) - dist(b, c))[0];
  if (!nx) return d;
  if (typeof startReel === 'function') { reelQuiet = true; startReel(d, 'saBearUp', c); reelQuiet = false; }   // (stood him up; the next man hits)
  nx.saLoss = { k: 'bearHit', t: clock };
  return nx;
}
// smart tacklers adapt: a runner who has won STIFF.adapt.wins+ stiff arms this game sees more low tackles (x the tackler's awareness)
// a SLIDE-OFF: sliding down the arm to his knees he lunges at the ankles once (a SHOESTRING try at SHOESTRING.chance x STIFF.shoeK)
const SA_SHOE = new Map();
function saShoeTry(d) {
  const c = SA_SHOE.get(d); SA_SHOE.delete(d);
  if (!c || !c.hasBall || c.action || dist(d, c) > SHOESTRING.range || Math.random() >= SHOESTRING.chance * STIFF.shoeK) return;
  c.slow = Math.min(0.5, (c.slow || 0) + SHOESTRING.slow / balK(c));
  c.falterUntil = clock + SHOESTRING.stumble / balK(c); c.falterK = 1;
  popup(d, 'SHOESTRING', '#ffd94a');
}
// (players are rebuilt every play, so the game's count lives in SA_GAME by name / team + number; reset in newGame)
let SA_GAME = {};
const saKey = c => (c.src && c.src.name) || c.name || (c.team + c.num);
const saWinsOf = c => SA_GAME[saKey(c)] || 0;
const saAdapt = (d, c) => { const w = c ? saWinsOf(c) : 0; return w < STIFF.adapt.wins ? 0 : Math.min(STIFF.adapt.max, STIFF.adapt.per * Math.max(0, 1 + (rz(d, 'cov') || rz(d, 'awr') || 0)) * (w - STIFF.adapt.wins + 1)); };
function stiffArm(c, d) {
  if (lowTk(d)) return false;   // (at his legs: under the arm, the normal tackle roll decides it)
  if (d.action && !(d.action === 'dive' && d.tackling && !d.resolved)) return false;   // (getting up / reeling / a dive that already missed: nobody to hold off)
  d.stiffed = clock;
  const side = Math.sign(d.y - c.y) || 1;   // the arm nearest him is the one that goes out
  if (c.stiffLock || (c.stiffSide && c.stiffSide !== side && c.stiffAimD && c.stiffAimD !== d) || allPlayers().some(p => p !== d && p.stiffBy === c)) { tackleCarrier(c, d); return true; }   // one free arm: a second man can't be held off while the first is, nor one on the other side while Q is held
  c.stiffSide = side;
  const ang = saAngle(c, d), sk = saSitK(c, ang); saCount(c);
  // only the free hand stiff-arms: the ball's on that side (or still between hands), so he flips it to the other arm first: a beat late, a bit weaker
  const swap = c.ballSide === side || c.ballSwapUntil > clock;
  if (c.ballSide === side) { c.ballSide = -side; c.ballSwapUntil = clock + STIFF.swapT; }
  if (c.team === 'off' && d.stiffWear !== runPid) {   // (worn once per man per play: stiffArm is called again every frame a diver is on him, which wore it to ~0)
    d.stiffWear = runPid;
    c.stiffEff = moveEff('stiff') * (swap ? STIFF.wrong : 1); wearMove('stiff');
  }
  // an upper-body dive (wrap-up, hug, big hit): caught on the arm mid-lunge and pulled out of it into the hold-off, where the struggle decides it
  if (d.action === 'dive') { d.z = 0; d.vx *= 0.3; d.vy *= 0.3; d.recoverUntil = 0; }
  const [lo, hi] = Math.random() < STIFF.short ? STIFF.shortDur : STIFF.dur;
  const pw = stiffPower(c, d);   // (strength and weight: a stronger, heavier runner holds him off longer and keeps moving; a weaker one is nearly stopped)
  const len = lo + Math.random() ** (STIFF.skew / Math.max(0.4, pw)) * (hi - lo);
  const slow = Math.max(STIFF.slowMin, Math.min(STIFF.slowMax, STIFF.slow * pw));
  c.stiffLock = { d, until: clock + Math.max(STIFF.minHold, Math.min(hi, len)), win: stiffOdds(c, d, sk), slow, rip: STIFF.rip * 0.4 * rm(d, 'tck', 'tackle') / Math.max(0.4, pw), grip: 0.5, t: clock, t0: clock, noTug: !!tut || ftMoveSure(c) || (c.team === 'off' && pcrTutSure()), ang, k: sk };
  d.stiffBy = c;
  if (typeof saPick === 'function') saPick(c, d, ang);   // (the look: 07)
  if ((tut || pcrTutSure() || ftMoveSure(c)) && c.team === 'off') c.stiffLock.rip = 0;   // (the tutorial's / a Career move rep's stiff arm always lands: he never tears it away)
  d.action = null; d.act = null; d.tackling = false; d.resolved = true; d.hitStick = false;
  stiffSfx(); if (tut) tutEvent('stiff');   // (no callout yet: the steam icon only goes up if the stiff arm wins, in shoveOff; the tutorial step still counts the arm)
  return false;
}
// the hold-off: the man is pinned at the end of his arm on the side he came from, until the shove
function updateStiffLock(c) {
  const L = c.stiffLock, d = L.d;
  let a = Math.atan2(d.y - c.y, d.x - c.x); const k = STIFF.ease;   // (eased onto the end of his arm: no snapping in from where he was)
  {   // side by side: the held man is pushed out to the runner's side (square to his heading), not left trailing behind him
    const sp = Math.hypot(c.vx || 0, c.vy || 0), hx = sp > YD * 0.5 ? c.vx / sp : (c.face || 1), hy = sp > YD * 0.5 ? c.vy / sp : 0;
    const side = Math.sign(hx * (d.y - c.y) - hy * (d.x - c.x)) || 1, perp = Math.atan2(hy, hx) + side * Math.PI / 2;
    a = Math.atan2(Math.sin(a) * (1 - STIFF.abreast) + Math.sin(perp) * STIFF.abreast, Math.cos(a) * (1 - STIFF.abreast) + Math.cos(perp) * STIFF.abreast);
  }
  // (the struggle: he jostles at the end of the arm, pushing in and getting shoved back, arms grabbing at the runner)
  const held = clock - (L.t0 ?? L.t), wob = Math.sin(held * STIFF.wobRate) * STIFF.wobble, wob2 = Math.sin(held * STIFF.wobRate * 0.63 + 1.1) * STIFF.wobble * 0.7;
  const rr = STIFF.reach + wob2;
  d.x += (c.x + Math.cos(a) * rr - Math.sin(a) * wob - d.x) * k; d.y += (c.y + Math.sin(a) * rr + Math.cos(a) * wob - d.y) * k;
  d.vx = c.vx; d.vy = c.vy; d.moving = d.engaged = true; d.face = c.x >= d.x ? 1 : -1;
  d.reach = Math.sin(held * STIFF.wobRate * 0.5) > -0.2;   // (arms out, clawing for him)
  // all the while he's fighting it: swatting the arm off his facemask to wrap up (stronger / better tacklers tear it off sooner)
  const dt = Math.max(0, clock - L.t); L.t = clock;
  // the struggle: his grip (0 = the arm is torn off and he wraps up, 1 = the runner throws him off) swings back and forth; the better matchup tilts it
  const tug = stiffTug(L, held, dt);
  if (tug < 0) { c.stiffLock = null; d.stiffBy = null; d.engaged = false; d.reach = false; msg = 'Arm torn away'; tackleCarrier(c, saLost(c, d)); return true; }
  if (tug > 0) { c.stiffLock = null; d.stiffBy = null; d.engaged = false; d.reach = false; return shoveOff(c, d, 1); }
  const sure = (tut || pcrTutSure() || ftMoveSure(c)) && c.team === 'off', winNow = sure ? 1 : Math.min(STIFF.capLong, L.win * (1 + STIFF.grow * held));   // (prolonged contact: the shove gets likelier the longer he holds him off)
  if (clock >= L.until || ((!c.stiff || c.action) && held >= STIFF.minHold) || (c.action && c.action !== 'stiff' && held >= STIFF.minHold * 0.6)) {   // (a juke / dive mid-hold no longer lets go on the spot: he fights it first)
    c.stiffLock = null; d.stiffBy = null; d.engaged = false; d.reach = false;
    return shoveOff(c, d, winNow * (sure || clock >= L.until || held >= STIFF.minHold / mvWinK(c) ? 1 : STIFF.early));   // (MOVE TIMING WINDOW: the PLAYER's full-strength hold comes sooner on easy)   // let go early: worse odds
  }
  return false;
}
function shoveOff(c, d, win) {
  const roll = Math.random();
  if (roll < win) {
    msg = 'Stiff arm!';
    if (tut) tutEvent('stiff');   // (no callout: the shove speaks for itself)
    saWon(c, d, win - roll);   // (the outcome table: stagger / shoved down / sit-down / spin-out / slide-off / out of bounds; rarely an iconic one)
    return false;
  }
  popup(c, 'MOVE TRIED', '#ffd94a', undefined, true, true, { k: 'steam' });   // (a stiff arm that didn't work still shows its icon)
  tackleCarrier(c, saLost(c, d));
  return true;
}

// Seconds until a defender running flat out can meet the runner (who keeps his current velocity): the first
// time t where |runner + v*t - defender| = speed*t.
// Where to aim to meet the ball carrier: play his run forward (smoothed velocity; at the sideline he turns and
// runs up it, since he can't run out) and pick the first spot a chaser at `speed` can reach in time.
// dir = which way he's heading for the end zone (+1 offense, -1 a defensive return). err scales the lead
// (1 = a perfect angle). Uses everybody's real reach so he aims to arrive, not to trail.
const PP_BUF = new Float64Array(2 * 400);   // (his predicted path, reused: no per-frame arrays)
// (T-ALLOC: `out` = a scratch object of the caller's that gets the answer instead of a new one each call; the numbers are the same. Callers that change
//  or keep it pass their own: PP_TK / PP_AIM / PP_BASE / PP_GUN, PR_AIM / PR_BASE in 06)
const PP_TK = ppNew(), PP_AIM = ppNew(), PP_BASE = ppNew(), PP_GUN = ppNew();
function ppNew() { return { x: 0.5, y: 0.5, t: 0.5, met: false }; }
function ppCopy(o, a) { o.x = a.x; o.y = a.y; o.t = a.t; o.met = a.met; return o; }   // (= { ...a }, into o)
function pursuitPoint(d, c, speed, dir, err = 1, out = null) {
  if (c.velAt !== clock) {   // (smoothed on the clock, not per frame: the same read of a cut at 30 fps as at 60)
    const dt = c.vsx === undefined || c.velAt === undefined ? 1 : clock - c.velAt;
    const k = dt <= 0 || dt > 0.5 ? 1 : 1 - (1 - PURSUIT.smooth) ** (dt * 60);
    c.vsx = (c.vsx ?? 0) + ((c.vx || 0) - (c.vsx ?? 0)) * k; c.vsy = (c.vsy ?? 0) + ((c.vy || 0) - (c.vsy ?? 0)) * k;
    // (PURSUIT2: his displacement over the last ~headT s = the heading read from far away: a juke barely turns it)
    const kl = c.vlx === undefined || dt <= 0 || dt > 0.5 ? 1 : 1 - Math.exp(-dt / PURSUIT2.headT);
    c.vlx = (c.vlx ?? 0) + ((c.vx || 0) - (c.vlx ?? 0)) * kl; c.vly = (c.vly ?? 0) + ((c.vy || 0) - (c.vly ?? 0)) * kl;
    c.velAt = clock;
  }
  speed = steerTop(d, speed);   // (the speed steer will really give him: his attribute cap and the yards he has already run this play
                                //  speed, boosts and all: a tired coverage man aimed at a spot he could not reach in time and came out behind the returner)
  const P = PURSUIT, buf = PP_BUF, N = buf.length / 2;
  let px = c.x, py = c.y, s = Math.hypot(c.vsx, c.vsy), ux = dir, uy = 0, best = -1, far = -1, n = 0, run = 0, side = false, end = 0;
  if (s > 0.5 * YD) { ux = c.vsx / s; uy = c.vsy / s; }
  if (dfxLive() && c.vlx !== undefined) {   // (PURSUIT2: far from him, the heading comes from his last ~0.3 s, not this instant; blended in over closeYd..2 x closeYd)
    const g = Math.hypot(c.x - d.x, c.y - d.y) / YD, cy = PURSUIT2.closeYd, w = Math.max(0, Math.min(1, (g - cy) / cy)), sl = Math.hypot(c.vlx, c.vly);
    if (w > 0 && sl > 0.5 * YD) { ux += (c.vlx / sl - ux) * w; uy += (c.vly / sl - uy) * w; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; }
  }
  const lo = Y_MIN + P.edge, hi = Y_MAX - P.edge, reach = LUNGE_RANGE * 0.6, goal = dir > 0 ? FIELD : 0;
  // his run, predicted: he speeds up to his real top at his real accel (a man who just took the ball, caught it or came out of a cut is still slow) and bends
  // toward the end zone over P.bend s; at the sideline he turns and runs up it (he can't run out)
  const ct = ownTop(c), top = Math.max(s, isFinite(ct) && ct > 0 ? ct : (c.top || 7 * YD)), cacc = Math.max(4 * YD, c.accel || 12 * YD) * P.ramp, bendK = 1 - Math.exp(-P.step / P.bend);
  // DBs read it better: they look further ahead
  const db = d.role === 'CB' || d.role === 'S', horizon = db ? P.dbHorizon : P.horizon;
  // everyone allows for the ground he loses getting up to speed toward the spot (the most when he is running the other way: a coverage man coming downfield)
  const svx = d.svx || 0, svy = d.svy || 0, acc = Math.max(4 * YD, d.accel || 12 * YD), lagK = (db ? Math.max(1, P.lag) : P.lag) * (abilOn(d, 'sidelineToSideline') ? ABIL_FX.sideline : 1) * (xfOn(d, 'heatSeeker') ? 0 : 1);   // (Sideline to Sideline: better angles; Heat Seeker: perfect ones)
  for (let i = 0; i < N; i++) {
    buf[2 * i] = px; buf[2 * i + 1] = py; n = i + 1;
    const t = i * P.step, win = t <= horizon && run <= P.leadMax * YD;   // (inside the window = a real meeting; the lead is capped)
    if (best < 0) {
      const gx = px - d.x, gy = py - d.y, g = Math.hypot(gx, gy) || 1, along = (svx * gx + svy * gy) / g;
      const lag = lagK * Math.max(0, speed - along) ** 2 / (2 * acc);
      if (g <= Math.max(0, speed * t - lag) + reach) {
        if (!win) { far = i; break; }
        // the angle error is a READ: a lead off by (err - 1) x the meeting time (capped at P.readMax s); a short read (he'd trail) fades to nothing over the last
        // P.readT s before the meeting (P.readOver: an overrun too; off: the overrun is a cutoff cushion and fading it slid the aim back every frame)
        best = i; end = Math.max(0, i + Math.round((err - 1) * Math.min(t, P.readMax) * (err < 1 || P.readOver ? Math.min(1, t / P.readT) : 1) / P.step));
        if (end <= i) break;
      }
    }
    if (best >= 0 && (i >= end || !win)) break;
    if (!win && (px - goal) * dir >= 0) break;   // (no crossing before the goal line)
    if (s < top) s = Math.min(top, s + cacc * P.step);
    if (!side) { ux += (dir - ux) * bendK; uy -= uy * bendK; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; }
    px += ux * s * P.step; py += uy * s * P.step; run += s * P.step;
    if (py < lo || py > hi) { py = Math.max(lo, Math.min(hi, py)); ux = Math.sign(ux) || dir; uy = 0; side = true; }   // up the sideline
    px = Math.max(-ENDZONE, Math.min(FIELD + ENDZONE, px));
  }
  // an imperfect read aims at where he'd be after err x the meeting time (short = too flat, long = overruns it). No meeting in the window: the crossing
  // further on (met stays false), or with none before the goal line, the deepest cutoff (where his run gets there) so he is there if the carrier slows or cuts
  const i = best >= 0 ? Math.min(n - 1, end) : far >= 0 ? far : n - 1;
  if (PURSUIT.debug && c === runner) { PDB.pathN = 2 * n; for (let j = 0; j < 2 * n; j++) PDB.path[j] = buf[j]; }
  if (out) { out.x = buf[2 * i]; out.y = buf[2 * i + 1]; out.t = i * P.step; out.met = best >= 0; return out; }
  return { x: buf[2 * i], y: buf[2 * i + 1], t: i * P.step, met: best >= 0 };   // (t = seconds until the carrier is there; met = he can get there in time)
}
// the man most likely to tackle carrier c: the soonest pursuit meeting he can make (men who can't get there come last, nearest first). ONE rule for every
// switch: defense (E / O once it's run), your cover man on a return, the chaser on a pick / scoop return of your turnover
function likelyTackler(pool, c, skip = null) {
  if (!c) return null;
  const dir = c.team === 'off' ? 1 : -1;
  let best = null, bs = Infinity;
  for (const p of pool) {
    if (!p || p === skip || p === c || p.action === 'down' || p.hasBall) continue;
    const o = ownTop(p), top = isFinite(o) && o > 0 ? o : (p.top || 7 * YD);
    const m = pursuitPoint(p, c, top, dir, 1, PP_TK), s = m.met ? m.t : 100 + dist(p, c) / YD;
    if (s < bs) { bs = s; best = p; }
  }
  return best;
}
// a shaded aim point (a lane, contain, the vise, a hip) is only worth running to while he still gets there about when the carrier does: once that angle is
// lost he goes straight for the plain meeting point (base, from pursuitPoint) instead of arcing round and coming out behind him
function pursuitLate(d, aim, base, speed) {
  if (!base.met) return true;
  return Math.hypot(aim.x - d.x, aim.y - d.y) / Math.max(YD, steerTop(d, speed)) > base.t * PURSUIT.late + PURSUIT.lateT;
}

// PURSUIT2 (defensive overhaul): far = the aim between where he meets the carrier if he cuts cone deg either way (the average of the two turned
// meeting points = the straight one pulled toward the carrier by cos(cone)); close = the near hip with a short lead, staying between him and the goal line
// when in front; then the aim moves no faster than the carrier's run + his own agility allows (good movers hold up to a juke, poor ones get beaten)
// DEF_CALLS run fits: while he is still in front of the runner, the force man keeps outside leverage (or spills it inside, DCS.spill),
// the alley man fills just inside him, and the backside cutback man stays home inside the runner's track instead of chasing flat. Writes A only.
// POS_RULES.gap: a gap man steps downhill to his gap at the line and holds it while the carrier is behind it; exchange with a lineman driven out of his,
// slide toward a puller (playside), squeeze a block or wrong-arm it inside on a spill call. Released for good once the carrier crosses or commits to his gap.
function gapAim(d, c, A, cdir) {
  const G = POS_RULES.gap;
  if ((c.x - los) * cdir > 0 || GAP.ol.length < 5) { d.gapGo = true; return; }   // (past the line: normal pursuit, dcFitAim's leverage)
  let g = d.gap;
  for (let i = 0; i < dl.length; i++) {   // (exchange: the lineman of a gap next to mine was driven out of it)
    const m = dl[i]; if (m.gap < 0 || (m.gap !== g - 1 && m.gap !== g + 1)) continue;
    if (Math.abs(m.y - gapY(m.gap)) > G.outYd * YD) { g = m.gap; break; }
  }
  if (GAP.pullAt < 0) for (let i = 0; i < ols.length; i++) { const o = ols[i]; if (o.pulling && Math.abs(o.vy || 0) > 1.5 * YD) { GAP.pullAt = clock; GAP.pullDir = Math.sign(o.vy); break; } }
  if (GAP.pullAt >= 0 && g === d.gap) {   // (a puller adds a gap: the playside backers slide one gap toward him)
    const st = typeof dcCoach === 'function' && dcCoach() ? dcCoach().stars || 3 : 3, wait = G.pullT * (1.5 - prSkill(d)) * (1 - G.dcK * (st - 3));
    const play = (gapY(g) - MID) * GAP.pullDir >= 0 || (g === 3 && GAP.pullDir > 0) || (g === 4 && GAP.pullDir < 0);
    if (play && clock - GAP.pullAt > wait) g = Math.max(0, Math.min(7, g + GAP.pullDir));
  }
  const gy = gapY(g);
  if (Math.abs(c.y - gy) < G.commitYd * YD) { d.gapGo = true; return; }   // (he hit my gap: go get him)
  // (LEAD for the defense going the wrong way on runs: a backside gap man held a gap away from the ball and walked off from the play. Now he is let go
  // to pursue once the run is flowing away from his gap, or whenever holding it would step him further from the carrier)
  const cvy = c.vy || 0, away = Math.abs(cvy) > G.flowV * YD && Math.sign(cvy) !== Math.sign(gy - c.y) && Math.abs(gy - c.y) > G.flowYd * YD;
  if (away || (Math.abs(gy - c.y) > Math.abs(d.y - c.y) + G.flowYd * YD && Math.sign(gy - d.y) === Math.sign(d.y - c.y))) { d.gapGo = true; return; }
  let y = gy;
  if (d.engaged) y += DCS.spill ? Math.sign(MID - gy || 1) * G.wrongYd * YD : 0;   // (on a block: squeeze it in his gap, or wrong-arm it inside to spill)
  A.x += (los + cdir * G.fillYL * YL - A.x) * G.k; A.y += (y - A.y) * G.k;
  A.y = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, A.y));
}
function dcFitAim(d, c, A, cdir) {
  const F = DCALL.fit;
  if ((d.x - c.x) * cdir < F.near * YD) return;
  const s = Math.sign(c.y + (c.vy || 0) * F.look - MID) || 1, mine = d.fitS === s;
  let y = A.y;
  if (mine && d.fitF) y = c.y + (DCS.spill ? -s * F.spillYd : s * F.forceYd) * YD;
  else if (mine && d.fitA) y = c.y - s * F.alleyYd * YD;
  else if (!mine && d.fitC) y = c.y - s * F.cutYd * YD;
  else return;
  A.y = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, A.y + (y - A.y) * F.k));
}
function pp2Aim(d, c, A, chase, cdir) {
  const P = PURSUIT2, g = Math.hypot(c.x - d.x, c.y - d.y), cy = P.closeYd * YD;
  const wc = Math.max(0, Math.min(1, (g - cy) / cy)), k = 1 - wc * P.coneW * (1 - Math.cos(P.cone / 57.3));
  A.x = c.x + (A.x - c.x) * k; A.y = c.y + (A.y - c.y) * k;
  if (g < cy) {   // (close: the meeting point stays (it shrinks to him on its own), shaded to his near hip; in front of him it never falls behind his hip)
    const w = 1 - Math.max(0, Math.min(1, (g - 0.6 * cy) / (0.4 * cy))), side = Math.sign(d.y - c.y) || 1;
    A.y += (c.y + side * P.hipYd * YD - A.y) * w * P.hipK;
    if ((d.x - c.x) * cdir > 0) A.x = cdir > 0 ? Math.max(A.x, c.x) : Math.min(A.x, c.x);
  }
  const ck = runPid * 64 + (c.num || 0), ex = A.x - d.x, ey = A.y - d.y, e = Math.hypot(ex, ey), an = Math.atan2(ey, ex);
  if (d.raK !== ck || d.raT === undefined || clock - d.raT > 0.1 || clock < d.raT || e < 0.5 * YD) { d.raK = ck; d.raX = an; d.raT = clock; return; }
  // (the bearing to his aim turns no faster than the carrier's ~0.3 s run swings it across his line + his own turn: deg / s by agility)
  const z = Math.max(-2, Math.min(2, rz(d, 'agi'))), vx = c.vlx ?? c.vx ?? 0, vy = c.vly ?? c.vy ?? 0, mx = (Math.abs(vx * ey - vy * ex) / (e * Math.max(YD, g)) + P.turn / 57.3 * Math.max(P.turnMin, 1 + P.turnAgi * z)) * (clock - d.raT);
  let da = an - d.raX; da -= 2 * Math.PI * Math.round(da / (2 * Math.PI));
  d.raX += Math.max(-mx, Math.min(mx, da)); d.raT = clock;
  if (Math.abs(da) > mx) { A.x = d.x + Math.cos(d.raX) * e; A.y = d.y + Math.sin(d.raX) * e; }
}

// --- pursuit debug (PURSUIT.debug, dev only): each chase of a man who started in front of the carrier ends either in lunge range in front of him or behind him
// (the carrier got past). Counted per game on scrimmage plays (not kicks); pdbLog() prints it, a new game prints the last one
const PDB = { aims: [], path: [], pathN: 0, game: null, front: 0, behind: 0, tf: 0, tb: 0, cf: 0, cb: 0, jit: 0, jn: 0, ang: 0, an: 0, flip: 0 };
function pdbLog() { const n = PDB.front + PDB.behind; if (n) console.log('pursuit: came out behind ' + (100 * PDB.behind / n).toFixed(1) + '% (' + PDB.behind + ' / ' + n + ' chases)'); }
function pdbNote(d, c, aim) {
  if (game !== PDB.game) { pdbLog(); PDB.game = game; PDB.front = PDB.behind = 0; }
  if (PDB.at !== clock) { PDB.at = clock; PDB.aims.length = 0; }   // (the overlay shows the last update's aims)
  if (PDB.aims.length < 48) PDB.aims.push(d.x, d.y, aim.x, aim.y);
  if (kickoffPlay) return;
  const ck = runPid + '|' + runStart + '|' + c.num, ahead = (d.x - c.x) * (c.team === 'off' ? 1 : -1), gap = d.pdbK === ck && clock - (d.pdbT ?? clock) > 0.1;
  if (d.pdbK === ck && d.pdbAx !== undefined) { PDB.jit += Math.hypot(aim.x - d.pdbAx, aim.y - d.pdbAy) / YD; PDB.jn++; }   // (aim jitter: yd the aim moves a frame)
  const an = Math.atan2(aim.y - d.y, aim.x - d.x);
  if (d.pdbK === ck && d.pdbAa !== undefined && dist(d, c) > 2 * YD) { let da = Math.abs(an - d.pdbAa); if (da > Math.PI) da = 2 * Math.PI - da; PDB.ang += da * 57.3; PDB.an++; if (da > 0.05) PDB.flip++; }   // (heading to his aim: degrees it turns a frame)
  d.pdbAa = an;
  d.pdbAx = aim.x; d.pdbAy = aim.y; d.pdbT = clock;
  if (d.pdbK !== ck) { d.pdbK = ck; d.pdbS = ahead > LUNGE_RANGE ? 0 : -1; d.pdbV = false; }
  if (d.pdbS) return;
  if (gap || d.engaged || d.action) d.pdbV = true;   // (blocked, knocked down, a move or a missed tackle on the way: counted raw, not as a clean angle)
  const r = dist(d, c) <= LUNGE_RANGE * 1.2 ? (ahead > -0.3 * YD ? 1 : 2) : ahead < -LUNGE_RANGE ? 2 : 0;
  if (!r) return;
  d.pdbS = 1;
  if (r === 1) { PDB.front++; PDB.tf++; if (!d.pdbV) PDB.cf++; } else { PDB.behind++; PDB.tb++; if (!d.pdbV) PDB.cb++; }
}
function pdbDraw() {
  if (!GAMEMODE.test) return;
  ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd34d'; ctx.beginPath();
  for (let i = 0; i < PDB.pathN; i += 2) i ? ctx.lineTo(PDB.path[i], PDB.path[i + 1]) : ctx.moveTo(PDB.path[i], PDB.path[i + 1]);
  ctx.stroke(); ctx.strokeStyle = '#ff4d4d'; ctx.fillStyle = '#ff4d4d';
  for (let i = 0; i < PDB.aims.length; i += 4) { ctx.beginPath(); ctx.moveTo(PDB.aims[i], PDB.aims[i + 1]); ctx.lineTo(PDB.aims[i + 2], PDB.aims[i + 3]); ctx.stroke(); ctx.beginPath(); ctx.arc(PDB.aims[i + 2], PDB.aims[i + 3], 5, 0, 7); ctx.fill(); }
  ctx.restore();
}

// Once the ball is caught or run, every defender has his eyes on the ball carrier.
// the break-tackle roll: the chance tackler d misses carrier c, from both men's ratings and the move (juked / spun / truck); one rule for every carrier,
// a runner on offense and a returner alike (chaseReturner adds the offensive tackler's own strength x PICK_RETURN.offTck)
function catchBreakK(c, move) {   // (CATCH_BREAK: just caught it, he isn't easy to shake off the tackle yet; an aware catcher is set sooner)
  const B = CATCH_BREAK, s = B.awr * Math.max(0, Math.min(1, rz(c, 'awr') / 2)), t = clock - (c.catchAt ?? -9), win = B.win * (1 - s);
  if (t < 0 || t >= win) return 1;
  const k0 = move ? B.moveK : B.plainK, k = k0 + (1 - k0) * s, u = t / win;
  return k + (1 - k) * u * u * (3 - 2 * u);
}
function tackleMiss(c, d, juked, spun, truck) {
  if (d === ud && pcrDbCamp()) return 0;   // (a defensive back's training camp: his tackles always land)
  // where is he coming from, relative to the runner's path?
  const cs = Math.hypot(c.vx, c.vy) || 1, ad = Math.hypot(d.act.fx - c.x, d.act.fy - c.y) || 1;
  const rel = ((d.act.fx - c.x) * c.vx + (d.act.fy - c.y) * c.vy) / (cs * ad);
  const inFront = rel > 0;
  // a big hit is all-in: juke or spin and he flies right past, but lowering a shoulder into it rarely works
  const hit = d.hitStick;
  // a faster hitter (and one who built up a head of steam running at one spot) rarely whiffs
  const hitPower = Math.min(1.3, (d.hitSpeed || 0.7) * (1 + 0.2 * (d.mom || 0)));
  // ratings: the runner's strength (breaks, trucks) vs the tackler's; his change of direction (jukes,
  // spins) vs the tackler's speed; then the tackler's tackling on all of it
  const power = rv(c, 'str', d, 'str', 'power'), moves = rm(c, agil(c), 'moves') / (rm(d, 'spd', 'moveResist') * rm(d, 'str', 0.09));
  // the same move over and over gets read: it wears down (see MOVE_WEAR)
  const ofs = c.team === 'off';
  // one juke only fools so many men: every defender it already got to (c.jukeN) makes the next one less likely to bite
  const jukeK = juked ? Math.pow(JUKE_MULTI, c.jukeNT === c.jukeT ? c.jukeN || 0 : 0) : 1;
  if (juked) { c.jukeN = (c.jukeNT === c.jukeT ? c.jukeN || 0 : 0) + 1; c.jukeNT = c.jukeT; }
  const tkc = cpuDK(d, isRunPlay ? 'runTk' : 'tkCon');   // (CPU RUN TACKLING / TACKLE CONSISTENCY: the plain miss only, a move's own odds untouched)
  let miss = Math.max((hit ? HIT_MISS * Math.max(0.3, Math.min(1.3, 1.9 - 1.2 * hitPower)) : BROKEN_TACKLE * power * pcrPerkK(c, 'rbTruck')) * tkc,
                      // tight ends are power runners: poor jukes and spins, but trucks that work
                      juked ? Math.min(hit ? 0.92 : 0.85, (JUKE_MISS + (c.pos === 'SLOT' ? 0.1 : 0)) * pcrPerkK(c, 'wrYac') * pcrPerkK(c, 'rbJuke') * (hit ? HIT_STICK_VS.moves : 1) * (c.pos === 'TE' ? 0.45 : 1) * moves) * (ofs ? moveEff('juke') : 1) * jukeK * (c.jabT != null && c.jabT === c.jukeT ? JAB.missK : 1) : 0,
                      spun ? Math.min(hit ? 0.9 : 0.8, (inFront ? SPIN_MISS_FRONT : SPIN_MISS_SIDE) * (hit ? HIT_STICK_VS.moves : 1) * (c.pos === 'TE' ? 0.45 : 1) * moves) * (ofs ? moveEff('spin') : 1) : 0,
                      truck ? (rel > 0.3 ? TRUCK_MISS.front : rel < -0.3 ? TRUCK_MISS.behind : TRUCK_MISS.side) * (hit ? HIT_STICK_VS.power : 1) * (c.pos === 'TE' ? 1.4 : 1) * power * 1.1 * (ofs ? moveEff('truck') : 1) : 0);
  if (ofs) { const mv = truck ? 'truck' : spun ? 'spin' : juked ? 'juke' : null; if (mv) wearMove(mv); }
  miss /= rm(d, 'tck', 'tackle');
  if (d.secure) miss *= DEF.secure.miss;   // G: a sure wrap-up
  if ((d.role === 'CB' || d.role === 'S') && c.ctPid === runPid && clock - c.ctT < AFTER_CATCH.secs) miss *= juked || spun || truck ? AFTER_CATCH.moveMiss : AFTER_CATCH.miss;
  if (d.gaP === runPid && clock - (d.gaT ?? -9) < TACKLE2.gatherT && dfxLive()) miss *= Math.max(0.5, TACKLE2.miss - TACKLE2.missTck * Math.max(-2, Math.min(2, rz(d, 'tck'))));   // (TACKLE2: broke down first = a surer tackle)
  if (hit && udCtl(d)) miss = Math.min(0.95, miss * USER_HIT.miss);   // your big hits whiff more often
  miss /= hit ? pcrPerkK(d, 'dbHit') : 1 / pcrPerkK(d, 'dbSure');   // (a Career defensive back: ENFORCER lands more hit sticks, SURE TACKLER misses fewer wrap-ups)
  if (c.pos === 'WR') miss *= 0.8;          // big wideouts are easier to bring down
  if (d.role === 'LB') miss *= 0.6 * (isRunPlay ? WR_BLOCK.lbTackle : 1);   // linebackers are sure tacklers (best of all against the run)
  if (d.eyes === 'ball') miss *= 1.3;        // he was watching the ball, not the man
  else if (d.eyes === 'receiver') miss *= 0.8;
  if (d.role === 'DE' || d.role === 'DT') miss = Math.max(miss, DL_MISS);
  if (d.isKicker) miss = Math.max(miss, KICKER.miss);   // the kicker: arm tackles and prayers
  if (clock - (d.freedAt ?? -9) < JUST_FREED) miss = Math.max(miss, 0.15);   // still getting off the block
  if (clock < (c.falterUntil || 0)) miss *= 0.5;                             // stumbling runner is easy pickings
  if (clock - (c.jumpLandT ?? -9) < AFTER_JUMP.window) miss *= AFTER_JUMP.miss;   // just landed from a leap: no base to break it
  if (c.sprint) miss *= SPRINT_BREAK;
  if (c === qb) miss *= 0.7;                 // QBs aren't built to run through people
  if (c.team === 'def') miss *= DEF_CARRY.miss;   // a defender returning a turnover isn't a ball carrier
  // a back hitting the hole on a run, near the line, runs through arm tackles in the trash
  if (c === rb && isRunPlay && c.x < los + INSIDE_BREAK.depth * YL) miss = Math.max(miss * INSIDE_BREAK.mult, INSIDE_BREAK.min);
  if (rel < -0.3) miss *= BEHIND_MISS;       // from behind there's nothing to juke or truck
  if (clock < (c.boostUntil ?? -9)) miss = Math.min(0.95, miss * POWER_BOOST.break);   // rolling after a won stiff arm / truck
  if (c.guard) miss *= 0.85;              // both arms on the ball: nothing to fight him off with
  if (!juked && !spun && !truck && !hit) miss *= NO_MOVE_MISS;   // (no move from the runner, no big hit: a free break, rarer than before)
  const first = !c.xfSeen; c.xfSeen = true;   // (the first tackle attempt on this carrier: several abilities key on it)
  if (kickoffPlay && d.lane !== undefined && !d.isKicker) {   // (kickoff coverage tackles better, and the first man to get a hand on him is the surest: squared up, hot feet)
    miss *= KICK_COVER.tackle * (c.koFirst ? 1 : KICK_COVER.first);
    c.koFirst = true;
    if (!juked && !spun && !truck) miss = Math.min(miss, KICK_COVER.cap);   // (a plain run can't slip a gang of them; only a move does)
  }
  if (juked || spun || truck) miss *= brkK(c, d) * diffX('tackTol');   // (difficulty: easier = your moves work more often; tackTol = the margin for both teams)
  if (d.sucker && (juked || spun || truck)) miss = 1;
  if ((juked || spun || truck) && (pcrTutSure() || ftMoveSure(c))) return 1;   // (a Career camp rep that teaches the move: it always works)
  if (tut && c.guard) miss = 0;   // (tutorial: protecting the ball always gets you tackled)
  const tutSure = (tut || (hit && pcrTutHitOn())) && udCtl(d);   // (your own tackles in the defense steps, and your hit stick in the Career hit stick lesson, always stick: no broken tackles, no shrugged-off hits)
  if (tutSure) miss = 0;
  else miss = Math.min(0.95, miss * (1 + WXF.miss * wxP()) * wxXK('miss'));   // (wet / snowy: tackles slip off)
  if (!tutSure) miss = abilMiss(c, d, miss, { juked, spun, hit, first });   // (abilities: may make it sure either way)
  // a held truck is never a sure thing: the strength x tackling ratings can multiply past 100% against a weak tackler (Freight Train / the tutorial excepted)
  if (truck && !d.sucker && !tutSure && miss < 1) miss = Math.min(miss, Math.min(TRUCK_MISS.max, TRUCK_MISS.cap * Math.sqrt(brkK(c, d))) * TRUCK_MISS.chain ** Math.max(0, (ofs ? playMoves.truck || 1 : 1) - 1));
  if (miss < 1) miss *= catchBreakK(c, juked || spun || truck);   // (a sure break stays sure)
  return miss;
}
function pursue(d, c, dt) {
  d.fightOn = null;   // the hand fight's over once someone has the ball
  // first frame chasing this carrier: his steering speed picks up from how fast he was really moving (coverage and scramble moves
  // can move him without it), so nobody stops dead and starts again when the QB crosses the line or the ball changes hands
  const ck = runPid + '|' + runStart + '|' + (c && c.num);
  if (d.chaseKey !== ck) {
    d.chaseKey = ck;
    let rvx = d.mvx ?? d.vx ?? 0, rvy = d.mvy ?? d.vy ?? 0;   // (mvx: his real movement last frame, from update; capped at his top speed: a re-spot between plays is no sprint)
    const rs = Math.hypot(rvx, rvy), cap = d.top || 8 * YD;
    if (rs > cap) { rvx *= cap / rs; rvy *= cap / rs; }
    if (!d.action && !d.engaged && Math.hypot(rvx, rvy) > Math.hypot(d.svx || 0, d.svy || 0)) { d.svx = rvx; d.svy = rvy; }
  }
  pursueMove(d, c, dt);
  // running: he faces where he's running (no backpedaling after the ball carrier); near-stationary, he squares up to him
  if (!d.action && Math.abs(d.vx) > 0.5 * YD) d.face = d.vx > 0 ? 1 : -1;   // (any real horizontal motion: he faces it, never backpedals)
  else if (!d.action && c && Math.abs(c.x - d.x) > 0.3 * YD) d.face = c.x >= d.x ? 1 : -1;
  if (!d.action) d.eyes = 'ball';
}

// kick / punt returns: once `enough` coverage men are within `near` yd of the returner, the others cut him off `lead` yd ahead and shade him `shade` yd toward the sideline
const CUT_OFF = { near: 7, enough: 3, lead: 4, shade: 1.6 };
function pursueMove(d, c, dt) {
  if (pendDown(c)) {   // he's already going down: the rest close in on the pile, no new lunges or missed-tackle reactions
    if (d.action) return updateAction(d, dt);
    const px = d.x, py = d.y, far = dist(d, c) > 1.6 * YD;
    steer(d, far ? c.x : d.x, far ? c.y : d.y, d.top * 0.6, d.accel, dt);
    clampField(d); setVelocity(d, px, py, dt);
    return;
  }
  if (d.push && clock < d.push.until) { d.x += d.push.vx * dt; d.y += d.push.vy * dt; d.vx = d.push.vx * 0.3; d.vy = d.push.vy * 0.3; d.moving = true; clampField(d); return; }   // (shoved away by a stiff arm: he's driven back before he can chase again)
  if (d.stiffBy) {   // held off by the runner's stiff arm: updateStiffLock places him
    if (d.stiffBy === c && c.stiffLock && c.stiffLock.d === d) return;
    d.stiffBy = null;
  }
  if (rbpFrozen(d, c, dt)) return;   // (biting on the QB's fake / the read key sitting home)
  if (prAlley(d, c, dt)) return;   // (POS_RULES: a deep safety holds his depth until the run is past the line; corners' contain / cutback = dcFitAim's run fits)
  const reading = c.awaiting || runReading(d, c);   // mesh not finished: nobody triggers yet (the ball isn't in the back's hands): they read it from their spots / drops
  const readHold = () => {
    if (d.gap >= 0 && !d.blitz && isRunPlay && GAP.ol.length && !dl.includes(d) && dfxLive() && !udCtl(d)) { const px = d.x, py = d.y; steer(d, d.x, gapY(d.gap), d.top * POS_RULES.gap.readK, d.accel, dt); clampField(d); setVelocity(d, px, py, dt); return; }   // (a gap man reads from over his gap (it moves with the line), no drop)
    if (d.zone && !dl.includes(d) && c.awaiting) return zoneDefend(d, dt);   // (the pass drop only while the ball can still be a pass: never away from a back who has it)
    const px = d.x, py = d.y;
    if (dl.includes(d)) steer(d, c.x, c.y, d.top * 0.8, d.accel, dt);   // (the line plays its gap into the backfield: it's being blocked)
    else steer(d, d.x + (c.awaiting ? 0.15 * YD : 0), d.y + (c.y - d.y) * 0.02, d.top * 0.2, d.accel, dt);   // (a shuffle in place, eyes on the mesh)
    clampField(d); setVelocity(d, px, py, dt);
  };
  // (...but a blocker who has reached him blocks him now: the block is on while he reads, not only once he triggers
  //  reading backer and wait)
  if (reading && (d.action || dl.includes(d) || !blockersOn(d, c).length)) {
    if (d.action) return updateAction(d, dt);
    return readHold();
  }
  if (d.action) {
    homeLunge(d, c, dt, mvInTime(c, c.jukeT, d.lungeAt, JUKE_LEAD) || mvInTime(c, c.spinT, d.lungeAt, SPIN_LEAD));
    updateAction(d, dt);
    // hanging on an ankle: sometimes the runner goes down over him
    if (d.action === 'clasp' && d.act.trip && d.act.t >= d.act.tripAt && d.act.target === c && !c.action) return tackleCarrier(c, d);
    if (d.tackling && !d.resolved) {
      // (the tutorial's defender bites on any move made in the last TUT_SUCKER_WINDOW seconds)
      const juked = mvInTime(c, c.jukeT, d.lungeAt, JUKE_LEAD) || (d.sucker && clock - (c.jukeT ?? -9) < TUT_SUCKER_WINDOW);
      const spun = mvInTime(c, c.spinT, d.lungeAt, SPIN_LEAD) || (d.sucker && clock - (c.spinT ?? -9) < TUT_SUCKER_WINDOW);
      // a cleared hurdle sails over up to HURDLE.maxClear defenders (each only sometimes); the rest still wrap his legs or stick him
      let hurdled = false;
      if (c.action === 'hurdle' && c.act && c.act.user && c.act.space && dist(d, c) <= CONTACT) {
        const cl = c.act.cleared || (c.act.cleared = []);
        if (cl.includes(d)) hurdled = true;
        else if (cl.length < HURDLE.maxClear && Math.random() < HURDLE.overChance * rm(c, agil(c), 'hurdle') * (d.hitStick ? HURDLE.hitStickK : 1) * Math.max(0.3, 1 - HURDLE.heavy * 1.5 * wz(c) + HURDLE.tallMe * hz(c))) { cl.push(d); hurdled = true; if (!c.act.called) hurdleWings(c, true); }
        else c.hurdleAir = true;   // caught in the air: ball comes away easier
      }
      // fooled by a juke / spin and clearly not getting there: he reacts to the move now instead of finishing a dive at empty air
      if ((juked || spun) && !hurdled && d.action === 'dive' && d.act.t >= d.act.dur * REEL_IN.early && dist(d, c) > Math.max(CONTACT * REEL_IN.clear, SHOESTRING.range)) {
        d.resolved = true;
        msg = spun ? 'Spun out of it!' : 'Juked him!';
        if (!missReel(c, d, spun ? 'spin' : 'juke')) popup(spun ? c : d, spun ? 'SPIN MOVE' : 'JUKED', '#ffd94a');   // (tornado round the runner / broken ankle at the fooled man's feet)
        return;
      }
      if (dist(d, c) <= CONTACT && c.action !== 'slide' && !hurdled) {
        if (c.stiff && !lowTk(d)) { stiffArm(c, d); return; }   // (before d.resolved is set: stiffArm rolls only a diver that's still unresolved, so setting it first made every held Q a sure win)
        d.resolved = true;
        const hit = d.hitStick, power = rv(c, 'str', d, 'str', 'power'), tutSure = (tut || (hit && pcrTutHitOn())) && udCtl(d), ofs = c.team === 'off';
        let miss = tackleMiss(c, d, juked, spun, c.truck);
        if (ftMoveSure(c) && (c.truck || c.stiff || c.stiffLock)) miss = 1;   // (a taught truck / stiff arm works, a low dive under the arm included)
        // a big hit can be shrugged off (like a truck): rare, likelier for a heavy, strong carrier. He stumbles and loses speed, but keeps the ball
        const hitBreak = !tutSure && hit && ofs && !c.truck && !juked && !spun && Math.random() < Math.min(HIT_BREAK.max, HIT_BREAK.base * power * Math.max(0.3, 1 + HIT_BREAK.weight * wz(c)) * (c === qb ? 0.5 : 1)) * catchBreakK(c, false);
        if (hitBreak || Math.random() < miss) {
          abilBroke(c, d, juked || spun);   // (star factor counts: broken tackles, moves that made him miss, missed tackles)
          const wasDive = d.action === 'dive';   // (read before his reaction replaces the dive)
          if (hitBreak) tackleSfx(true);   // (the hit still lands, he just stays up: no callout)
          msg = hitBreak ? 'Broke the tackle!' : c.truck ? 'Trucked him!' : spun ? 'Spun out of it!' : juked ? 'Juked him!' : d.hitStick ? 'Whiffed on the BOOM!' : 'Broke the tackle!';
          if (hitBreak) { c.slow = Math.min(0.6, c.slow + HIT_BREAK.slow / balK(c) / (abilOn(d, 'thumper') ? ABIL_FX.thumper.stun : 1)); c.falterUntil = clock + HIT_BREAK.stumble / balK(c); c.falterK = 2; }
          if (c.truck) {
            // run over: knocked back on his back or driven back onto his seat (rarely the iconic run-over)
            const ico = missReel(c, d, 'truck');
            if (!ico) popup(d, 'TRUCKED', '#ffd94a');
            truckSfx();
            c.boostUntil = clock + POWER_BOOST.time;
          }
          else {
            // beaten: his own reaction to the move (juke / spin, rarely the iconic one, announced instead); no move = bounced off / arms slid off / spun off;
            // a big hit the runner shrugged off = he bounces off him
            const ico = hitBreak ? (startReel(d, 'bounceOff', c, 1, 0, true), false) : missReel(c, d, spun ? 'spin' : juked ? 'juke' : 'plain');
            if (!hitBreak && !ico && !(moveCalled(c) && !spun && !juked)) {
              if (spun) popup(c, 'SPIN MOVE', '#ffd94a');   // (tornado round the runner)
              else if (juked) popup(d, 'JUKED', '#ffd94a');   // (broken ankle at the beaten tackler's feet)
              else popup(c, 'BROKEN TACKLE', '#ffd94a');
            }
            // missed: he sprawls out on the turf (a whiffed big hit too) and stays down a moment
            d.hitStick = false; d.downMiss = true;   // (on the turf: no tackles or plays until he's up)
            d.recoverUntil = Math.max(d.recoverUntil || 0, clock + MISSED_DOWN);
          }
          brokeTackle(c);
          if (Math.random() < WXF.stumble * wxP() / balK(c)) { c.slow = Math.min(0.6, (c.slow || 0) + 0.2 / balK(c)); c.falterUntil = Math.max(c.falterUntil || 0, clock + 0.45 / balK(c)); c.falterK = 4; }   // (bad footing: he stumbles out of it)
          if (!juked && !spun && !c.truck && !c.stiff) autoBreak(c, d);
          if (wasDive && !c.truck && !hitBreak) {   // a diver who missed but still got a piece of him: he stumbles, rarely goes down
            c.slow = Math.min(0.6, (c.slow || 0) + DIVE_TOUCH.slow / balK(c)); c.falterUntil = Math.max(c.falterUntil || 0, clock + DIVE_TOUCH.stumble / balK(c)); c.falterK = 1;
          }   // (a decided miss stays a miss: no crawling tackle from the turf afterwards)
          if (!c.truck && !d.hitStick) ankleGrab(c, d, juked || spun);
          if (!juked && !spun && !c.truck && !hitBreak && d.action !== 'clasp') {   // a miss that still got a piece of him: it slows him and he can trip over it
            c.slow = Math.min(0.6, c.slow + MISS_CONTACT.slow / balK(c)); c.falterUntil = Math.max(c.falterUntil || 0, clock + MISS_CONTACT.stumble / balK(c)); c.falterK = 3;
          }
        } else {
          if (juked || c.truck) popup(d, 'MOVE TRIED', '#ffd94a', undefined, true, true, c.truck ? { k: 'impact' } : ICON_ANKLE);   // (a juke's / truck's icon shows on every attempt, even when it didn't work; the spin's tornado only when the spin worked)
          return tackleCarrier(c, d);
        }
      } else if (d.act.t >= d.act.dur) {
        d.resolved = true;
        if (dist(d, c) <= SHOESTRING.range && c.action !== 'slide' && !(c.action === 'dive' && c.runDive) &&
            Math.random() < SHOESTRING.chance) {
          // fell short, but got a hand on an ankle
          c.slow = Math.min(0.5, c.slow + SHOESTRING.slow / balK(c));
          c.falterUntil = clock + SHOESTRING.stumble / balK(c); c.falterK = 1;
          ankleGrab(c, d, false);   // sometimes he hangs on and gets dragged
        } else if (juked || spun) {   // the dive came up empty on a move: he reacts to it (from where the dive left him)
          msg = spun ? 'Spun out of it!' : 'Juked him!';
          missReel(c, d, spun ? 'spin' : 'juke');
        }
      }
    } else if (d.action === 'dive' && d.act.t >= d.act.dur && clock >= (d.recoverUntil || 0)) {
      getUp(d);                      // missed: pick himself up and get back after him
    }
    return;
  }
  const px = d.x, py = d.y;
  // blocked: hold until he rips free, usually toward the ball carrier's side.
  // A double team all but locks him up.
  // no blocking in the back: the blocker has to be on the ball carrier's side of his man
  const engagedNow = blockersOn(d, c);
  // receivers sometimes whiff on their block completely
  for (const b of engagedNow) {
    const climb = ols.includes(b) && isRunPlay && !kickoffPlay && back7.includes(d);   // a lineman at the second level can miss his climb
    if ((ols.includes(b) && !climb) || (d.blockers || []).includes(b) || (d.whiffed && d.whiffed.has(b))) continue;
    (d.whiffed = d.whiffed || new Set()).add(b);
    const whiff = climb ? RBL.climbMiss * 2 * (1 - (b.rbl ?? 0.5)) : WR_WHIFF * (b.pos === 'TE' ? 0.3 : 1) * (kickoffPlay ? KICK_BLOCK.whiff * (puntRetPlay ? PUNT_SHED.whiff : KO_RET.whiff) : 1) / rm(b, 'str', 'block') / (0.5 + (b.rbl ?? 0.5));   // (finishing the block: coached receivers whiff less)
    if (Math.random() < whiff * (xfOn(b, 'convoy') || (abilOn(b, 'screenLead') && typeof SC2 !== 'undefined' && SC2 && SC2.jobs) ? 0 : 1)) {   // (Convoy / Screen Lead: his block in space lands)
      // a receiver who misses doesn't freeze: a beat to recover (a lineman's climb miss keeps its longer stumble), then he goes right back at the same man
      // (the second try can't whiff again) or leaves him and picks the next defender
      b.stunUntil = clock + (climb ? 0.5 : WR_RETRY.stun); b.assign = null;
      if (!b.action) { reelQuiet = true; try { startReel(b, Math.random() < 0.5 ? 'jukeStumble' : 'jukeLunge', d); } finally { reelQuiet = false; } }   // (the whiff is seen: he lunges at air and stumbles past)
      if (!climb && Math.random() < WR_MOVE) {   // (not a clean miss: the defender gets around the block with a quick swim / rip, a burst past the blocker's shoulder)
        const sx = Math.sign(d.y - b.y) || 1;
        d.svy += sx * 5 * YD; d.svx += Math.sign(c.x - d.x || 1) * 3 * YD; d.slow = 0;
        popup(d, Math.random() < 0.5 ? 'SWIM MOVE' : 'RIP MOVE', '#ffd94a', undefined, true);
      }
      if (!climb && Math.random() >= WR_RETRY.again) missMark(b, d);
    }
  }
  engagedNow.splice(0, engagedNow.length, ...engagedNow.filter(b => !(b.stunUntil > clock)));
  if (engagedNow.length) {
    const fresh = engagedNow.filter(b => !(d.blockers || []).includes(b));
    // a blocker getting his hands on a defender can put him on his back (linemen on runs; receivers too, rarely)
    for (const b of fresh) if ((isRunPlay || kickoffPlay) && tryCutBlock(b, d)) return;
    for (const b of fresh) if ((isRunPlay || kickoffPlay || !ols.includes(b)) && tryPancake(b, d)) return;
    if (!d.blockers || !d.blockers.length) {
      // linemen at the second level hold a man ~1-1.8s (less if the back rushed the hole); receivers 1-3s
      const olK = engagedNow.filter(b => ols.includes(b));
      const patience = (impatient ? 0.7 : 1) * (isRunPlay ? 1 + RUN_PATIENCE.level2 * Math.min(1, runPatience) : 1)
        * (isRunPlay && olK.length ? (1 + RBL.level2 * (olK.reduce((t, b) => t + (b.rbl ?? 0.5), 0) / olK.length - 0.5)) * (SCHEMES[rb.scheme] || SCHEMES.insideZone).climb : 1);   // (a coached line stays on the second-level block)
      d.blockUntil = clock + (engagedNow.some(b => ols.includes(b)) ? (1 + Math.random() * 0.8) * patience : 1 + Math.random() * 2);
      // against a receiver, a DB answers with a swim (gets off quicker) or a bull rush (drives him back)
      d.blockMove = engagedNow.some(b => ols.includes(b)) ? null : Math.random() < 0.5 ? 'swim' : 'bull';
      if (d.blockMove === 'swim') d.blockUntil = clock + (d.blockUntil - clock) * 0.55;
      // defensive backs are easy to wall off and stay tied up; linebackers shed blocks quicker
      const holdMult = (d.role === 'LB' ? 0.65 : (d.role === 'CB' || d.role === 'S') ? 1.5 : 1) * (kickoffPlay ? KICK_BLOCK.hold * (puntRetPlay ? PUNT_SHED.hold : KO_RET.hold) : 1)   // (a punt team sheds quicker)
        // receivers sustain their blocks on runs and screens; everyone does on a pitch to the edge
        * (!kickoffPlay && (isRunPlay || (c.route && c.route.screen)) && !engagedNow.some(b => ols.includes(b)) ? WR_BLOCK.hold * (1 + RBL.stalk * (engagedNow.reduce((t, b) => t + (b.rbl ?? 0.5), 0) / engagedNow.length - 0.5)) : 1)   // (stalk block: mirror him, stay on him)
        * (isRunPlay && rb.runType === 'outside' ? OUTSIDE_RUN.hold : 1)
        * teHold(engagedNow)
        * (d.role === 'LB' && !engagedNow.some(b => ols.includes(b) || b.pos === 'TE') ? WR_BLOCK.lb : 1);   // a backer slips a wideout fast
      d.blockUntil = clock + (d.blockUntil - clock) * holdMult * (isRunPlay && !kickoffPlay ? lv2Hold(d, engagedNow) : 1) * runDK(d);   // (the matchup: ratings and size)
      if (rbpLive()) d.rbpEng = clock;
    }
    if (fresh.length && d.blockers && d.blockers.length) d.blockUntil += 3 + Math.random() * 2;   // second man arrives
    if (rbpLive() && d.rbpEng != null) d.blockUntil = Math.min(d.blockUntil, d.rbpEng + RBP.cap.max * Math.max(1, runDK(d)));   // (playbook R6: no block lasts past 3 s)
    d.blockers = engagedNow;
    const dx = c.x - d.x, dy = c.y - d.y, dd = Math.hypot(dx, dy) || 1;
    if (kickoffPlay && clock < d.blockUntil) {   // a return block gets harder to hold the longer it's held: the odds he sheds it climb every second
      d.heldT = (d.heldT || 0) + dt;
      if (Math.random() < KICK_BLOCK.fade * (puntRetPlay ? 1 : KO_RET.fade) * d.heldT * dt) d.blockUntil = clock;
    }
    if (clock < d.blockUntil) {
      const give = engagedNow.length > 1 ? 0.3 : d.blockMove === 'bull' ? 2 : 1;   // a bull rush walks the receiver back
      if (kickoffPlay) {
        // kickoff blocks open lanes: the blocker drives his man sideways, out of the returner's path
        const away = Math.sign(-dy) || (d.y < MID ? -1 : 1);
        d.x += dx / dd * YD * 0.2 * dt;
        d.y += away * KICK_BLOCK.push * (engagedNow.length > 1 ? 1.4 : 1) * dt;
        clampField(d);
      } else {
        // (the block soaks up his momentum over a beat: a man at full speed isn't stopped dead the frame the hands land)
        const keep = Math.exp(-BLOCK_CATCH.decay * dt);
        d.svx = (d.svx || 0) * keep; d.svy = (d.svy || 0) * keep;
        d.x += (dx / dd * YD * give + d.svx) * dt; d.y += (dy / dd * YD * give + d.svy) * dt;
        if (PMB.d === d && PMB.pid === runPid) { d.x += PMB.vx * dt; d.y += PMB.vy * dt; }   // (a Career player's mirror block: his man's move sideways, and the shove back off a right read)
        if (d.rbpPush && engagedNow.includes(d.rbpPush.by) && rbpLive()) d.y += d.rbpPush.v * dt;   // (kicked out / logged / walled to the sideline)
        clampField(d);
      }
      engagedNow.forEach((b, i) => {
        const off = engagedNow.length > 1 ? (i ? 1 : -1) * 0.3 * YD : 0;
        moveToward(b, d.x + dx / dd * BLOCK_RANGE * 0.8 - dy / dd * off, d.y + dy / dd * BLOCK_RANGE * 0.8 + dx / dd * off, 9 * YD * dt);
        b.engaged = b.moving = true;
      });
      d.engaged = d.moving = true;
      d.vx = d.vy = 0;   // (held by a block: no leftover speed to coast on when the play ends)
      return;
    }
    const toward = Math.sign(c.y - d.y) || 1, side = Math.random() < 0.7 ? toward : -toward;
    d.svx = dx / dd * 3 * YD; d.svy = side * 4 * YD;   // rip move
    if (d.blockMove === 'swim') d.svx = dx / dd * 6 * YD;
    for (const b of engagedNow) { b.stunUntil = clock + (ols.includes(b) ? 0.8 : WR_RETRY.stun); b.assign = null; if (!ols.includes(b)) missMark(b, d); }   // (a receiver shed by his man picks up the next defender after a beat)
    d.freedAt = clock;
    d.blockers = null; d.heldT = 0;
  }
  d.engaged = false;
  if (reading) return readHold();   // (the block on him didn't hold: back to his read until the ball is in the back's hands)
  if (d.runRead && !(c === qb && !isRunPlay) && !(isRunPlay && runBlocked(d)) && !(dist(d, c) <= LUNGE_RANGE * 1.6 || (FIELD - c.x < 4 * YL && dist(d, c) <= 4 * YD)) && clock - runStart < d.runRead * (isRunPlay ? RUN_REACT.read / (SIDE.ctl.off === 'cpu' ? 1.2 * diffX('youRunStop') : cpuDK(d, 'runRead')) * (1 - runHeat() * RUN_STREAK.react) * runOffK(d) : 0.25)) {
    if (d.zone) { if (isRunPlay && !c.awaiting) readHold(); else zoneDefend(d, dt); }   // (a handed-off run: he hesitates where he is)
    return;
  }
  // the kicker on a kickoff hangs back as the last line: stays between the returner and the end zone,
  // backing off to keep his cushion, and only comes up to make the tackle once the returner is on him
  if (kickoffPlay && d.isKicker && c.x < d.x && dist(d, c) > KICKER.strike * YD) {
    const tx = Math.min(d.x, FIELD - 2 * YL, c.x + KICKER.lurk * YL);   // never backs up: holds or creeps up
    steer(d, tx, c.y, d.top, d.accel, dt);
    clampField(d); setVelocity(d, px, py, dt);
    return;
  }
  // take an angle to where he'll be (close, not perfect), and the last man back finds an extra gear
  // (aims at the meeting point for his speed, so a man in front of the runner comes up to meet him
  //  rather than waiting on him or backing up; one chasing a faster runner leads him as far as he can)
  // (on a designed run the angles are sloppier: some overrun it, some take too flat a path)
  const [elo, ehi] = isRunPlay ? RUN_REACT.angle : PURSUIT.passAngle;
  // (run after run, they've seen it: angles closer to perfect)
  const err = kickoffPlay ? 1 : d.angleErr || (d.angleErr = 1 + (elo + Math.random() * (ehi - elo) - 1) * (isRunPlay ? 1 - runHeat() * RUN_STREAK.angle : 1)
    * (d.role === 'CB' || d.role === 'S' ? PURSUIT.dbErr : 1) * Math.max(0, 1 + PURSUIT.readRate * (1 - 2 * btSkill(d))));   // (his read: sized by his ball skills / awareness, like btSkill's ball reads)
  const lastLine = d.x < c.x && !back7.some(o => o !== d && !o.action && o.x > c.x);
  // special teams: closing on the returner, a coverage man breaks down (slows and squares up) instead of flying past him, and takes the sharp angle
  // (gang tackling: only the first KICK_COVER.gear men gear down; the rest keep flying so the 2nd and 3rd are already on him if the first misses)
  const closing = kickoffPlay && !d.isKicker && dist(d, c) < BREAKDOWN.range && dist(d, c) > LUNGE_RANGE
    && defenders().filter(o => o !== d && !o.isKicker && o.x > c.x - 2 * YD && dist(o, c) < dist(d, c)).length < KICK_COVER.gear;
  const koCov = kickoffPlay && d.lane !== undefined && !d.isKicker;   // (a kick coverage man: quicker, and cuts back far sharper)
  if (koCov && d.koBust) koBustCheck(d);   // (the wedge-buster meets the lead blocker)
  if (koCov && !d.action) {   // (overran him: he plants and recovers instead of turning on a dime)
    const CR = COVER_REACT, sp = Math.hypot(d.vx || 0, d.vy || 0), tx = c.x - d.x, ty = c.y - d.y, td = Math.hypot(tx, ty) || 1;
    if (sp > CR.plantV * YD && ((d.vx || 0) * tx + (d.vy || 0) * ty) / (sp * td) < CR.plantDot && !(clock - (d.plantT ?? -9) < CR.plantCd)) { d.plantT = clock; noteBreak(d, 'chop', true); }
  }
  const plantK = koCov && clock - (d.plantT ?? -9) < COVER_REACT.plant ? COVER_REACT.plantK : 1;
  const chase = d.top * (lastLine ? PURSUIT.lastLine : PURSUIT.chase) * (1 + 0.08 * (d.mom || 0)) * (closing ? BREAKDOWN.k : 1) * PURSUIT.boost * (koCov ? diffRetCov(c) * (kickoff && kickoff.punt ? PUNT.chaseK * PUNT_COVER.speed : KICK_COVER.speed) : 1) * plantK * (koCov && d.koBust ? KO_V56.bustK : 1);   // (their punt = the same coverage speed as yours)
  const errD = d.team === 'def' && SIDE.ctl.off !== 'cpu' ? 1 + (err - 1) / diffX('pursuit') : err, errS = styleX('pursuit'), errP = errS === 1 ? errD : 1 + (errD - 1) * errS;   // (CPU PURSUIT ANGLES: a smaller angle error; the playstyle widens / tightens everyone's)
  const aimAt = pursuitPoint(d, c, chase, c.team === 'off' ? 1 : -1, closing ? Math.min(errP, 1) : errP, PP_AIM), base = ppCopy(PP_BASE, aimAt), cdir = c.team === 'off' ? 1 : -1;
  // he commits to his angle: the planned meeting point is held, re-planned only on a real cut (the carrier's smoothed heading turns over P.cutDeg) or when the
  // meeting point has moved over P.replanYd; inside P.holdNear yd he tracks it live (scrimmage chases only: kick coverage keeps its own lanes)
  if (!kickoffPlay && PURSUIT.hold) {
    const hd = dfxLive() && c.vlx !== undefined ? Math.atan2(c.vly, c.vlx) : Math.atan2(c.vsy || 0, c.vsx || 0);   // (PURSUIT2: a cut = his ~0.3 s heading turning, not one juke frame)
    let da = Math.abs(hd - (d.pHd ?? hd)); if (da > Math.PI) da = 2 * Math.PI - da;
    if (d.pPid !== runPid || d.pC !== c || dist(d, c) < PURSUIT.holdNear * YD || da > PURSUIT.cutDeg / 57.3 || Math.hypot(aimAt.x - d.pAx, aimAt.y - d.pAy) > PURSUIT.replanYd * YD) { d.pPid = runPid; d.pC = c; d.pAx = aimAt.x; d.pAy = aimAt.y; d.pHd = hd; }
    else { aimAt.x = base.x = d.pAx; aimAt.y = base.y = d.pAy; }
  }
  // kickoff coverage keeps its lanes: stays fanned out (tightening as it closes), the outside men contain, so nobody bunches up and gets cut back on
  // roles: the outside two a side CONTAIN (stay outside the returner, force him back in), the next men FILL their lanes (hold them
  // until the returner is close), and the middle two RUSH straight at the ball
  const kOff = d.lane === undefined ? 0 : d.lane - 4.5, kRole = Math.abs(kOff) > 3.5 ? 'contain' : Math.abs(kOff) > 1 ? 'fill' : 'rush';
  if (kickoffPlay && d.lane !== undefined && !d.isKicker && kRole !== 'rush' && d.x - c.x > (kRole === 'fill' ? KICK_COVER.fillNear : KICK_COVER.near)) {
    const k = Math.min(1, (d.x - c.x) / KICK_COVER.fan), off = kOff;
    const laneY = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, c.y + off * KICK_COVER.space * k));
    const csp = Math.hypot(c.vx || 0, c.vy || 0), sq = csp > COVER_REACT.commitV * YD && (c.vx || 0) * cdir / csp > COVER_REACT.commitU ? COVER_REACT.squeeze : 1;   // (he has committed upfield: the lanes squeeze)
    aimAt.y += (laneY - aimAt.y) * (kRole === 'fill' ? KICK_COVER.fillHold : KICK_COVER.hold) * k * sq;
    if (kRole === 'contain') aimAt.y = off < 0 ? Math.min(aimAt.y, c.y - KICK_COVER.contain) : Math.max(aimAt.y, c.y + KICK_COVER.contain);
  }
  // the outside men keep their leverage all the way in (first contain the edge, the fillers close the gap between): they never cut inside of him while he's still ahead of them
  else if (kickoffPlay && d.lane !== undefined && !d.isKicker && kRole === 'contain' && d.x > c.x - 1.5 * YD) aimAt.y = kOff < 0 ? Math.min(aimAt.y, c.y - 0.5 * KICK_COVER.contain) : Math.max(aimAt.y, c.y + 0.5 * KICK_COVER.contain);
  // not everyone runs straight at him: each man takes an angle toward his own side of the returner (outside of him, to wall off the sideline),
  // closing in as he gets near. The middle men take the smallest angle, the outside men the biggest
  if (kickoffPlay && d.koSafe && !d.isKicker && d.x - c.x > KO_V56.safeYd * YD) aimAt.x = Math.max(aimAt.x, c.x + KO_V56.safeYd * YD);   // (the kickoff's safety stays the last line until the returner gets close)
  if (kickoffPlay && d.lane !== undefined && !d.isKicker && d.x > c.x) {
    const laneSide = kOff < 0 ? -1 : kOff > 0 ? 1 : (d.lane % 2 ? 1 : -1), reachK2 = Math.min(1, (d.x - c.x) / (16 * YL));
    const side = Math.abs(d.y - c.y) > 1.5 * YD ? Math.sign(d.y - c.y) : laneSide;   // (the hip he is really on: a man the returner has already crossed never loops over his face to get back to his lane's side)
    // (vise: the offset never closes to zero, so the men on his two sides arrive on opposite hips and pinch him instead of piling into the same spot)
    aimAt.y += side * Math.max(KICK_VISE * YD, (0.6 + 0.3 * Math.min(4.5, Math.abs(kOff))) * KICK_ANGLE * YD * reachK2);   // (tight angles: a small outside shade, not a wide arc he can cut back under)
  }
  // a punt's gunners: no lane or wide contain, a tight angle right at where he's headed (a sliver of outside shade), so he has nowhere to go
  const gunP = kickoffPlay && puntRetPlay && (d.lane === 0 || d.lane === 9) && d.x > c.x - YD;
  if (gunP) aimAt.y = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, pursuitPoint(d, c, chase, c.team === 'off' ? 1 : -1, 1, PP_GUN).y + (d.lane ? 1 : -1) * PUNT_GUN.shade * YD));
  // the angle is lost (he can't get to his lane / contain / vise spot before the returner is past it): straight to the meeting point
  if (kickoffPlay && !d.isKicker && d.lane !== undefined && pursuitLate(d, aimAt, base, chase)) { aimAt.x = base.x; aimAt.y = base.y; }
  // leverage (every play): a man in front of the carrier comes in on his near hip, never across his face, so the cutback behind him stays shut
  else if (!kickoffPlay && !lastLine && (d.x - c.x) * cdir > PURSUIT.levAhead * YD && Math.abs(d.y - aimAt.y) > 2 * PURSUIT.lev * YD) aimAt.y += Math.sign(d.y - aimAt.y) * PURSUIT.lev * YD;
  // enough men are already on the returner: the rest stop chasing his tail, cut him off ahead and squeeze him toward the sideline (from the inside), the outside men hold the edge
  if (kickoffPlay && !d.isKicker && d.x > c.x - YD && dist(d, c) > CUT_OFF.near * YD * 0.6) {
    const onHim = defenders().filter(o => o !== d && !o.isKicker && !o.action && o.x > c.x - 2 * YD && dist(o, c) < CUT_OFF.near * YD).length;
    if (onHim >= CUT_OFF.enough) {
      const sgn = c.team === 'off' ? 1 : -1, toSide = c.y < MID ? -1 : 1, inside = (d.y - c.y) * toSide < 0;
      aimAt.x += sgn * CUT_OFF.lead * YD;
      aimAt.y = Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, c.y + (inside ? -toSide : toSide) * CUT_OFF.shade * YD));
    }
  }
  // the returner backing up (running back toward his own goal line): coverage doesn't chase him, it holds its ground and its gaps and covers the lanes he could run into
  if (kickoffPlay && !d.isKicker && d.lane !== undefined && !gunP && ((c.vx || 0) * (c.team === 'off' ? 1 : -1) < -KICK_HOLD.speed * YD) && d.x * (c.team === 'off' ? 1 : -1) > c.x * (c.team === 'off' ? 1 : -1) + KICK_HOLD.near * YD) {
    aimAt.x = d.x + (c.team === 'off' ? 1 : -1) * 0.2 * YD;   // (settles, doesn't come on)
    aimAt.y = d.y + (Math.max(Y_MIN + YD, Math.min(Y_MAX - YD, c.y + kOff * KICK_COVER.space)) - d.y) * KICK_HOLD.lane;   // (shades toward his own lane)
  }
  if (!kickoffPlay && dfxLive() && !udCtl(d)) pp2Aim(d, c, aimAt, chase, cdir);   // (PURSUIT2: cut cone far, near hip close, re-aim limited by his agility)
  if (!kickoffPlay && isRunPlay && !d.blitz && (d.fitF || d.fitA || d.fitC) && dfxLive() && !udCtl(d)) dcFitAim(d, c, aimAt, cdir);   // (DEF_CALLS run fits: force / alley / cutback)
  if (!kickoffPlay && isRunPlay && d.gap >= 0 && !d.gapGo && !d.blitz && c.team === 'off' && dfxLive() && !udCtl(d) && !dl.includes(d)) gapAim(d, c, aimAt, cdir);   // (fill the gap, then pursue; dcFitAim's leverage once the ball is past the line)
  if (!kickoffPlay && c.team === 'off' && dfxLive() && POS_RULES.all.late && !udCtl(d)) prInbounds(d, c, aimAt);   // (POS_RULES: late with a lead, take the sideline away)
  if (!closing) {   // (hawking him down: aim through the meeting point, so he arrives at full speed instead of easing up onto it)
    const ax = aimAt.x - d.x, ay = aimAt.y - d.y, L = Math.hypot(ax, ay), need = chase * PURSUIT.through;
    if (L > 1 && L < need) { aimAt.x = d.x + ax / L * need; aimAt.y = d.y + ay / L * need; }
  }
  if (PURSUIT.debug) pdbNote(d, c, aimAt);
  steer(d, aimAt.x, aimAt.y, chase * (gunP ? PUNT_GUN.speed : 1) * (kickoffPlay || udCtl(d) || !dfxLive() ? 1 : tk2Gather(d, c)), d.accel * (koCov ? (kickoff && kickoff.punt ? PURSUIT.accel * PUNT_COVER.accel : KICK_COVER.accel) : PURSUIT.accel), dt);
  clampField(d);
  setVelocity(d, px, py, dt);
  // momentum: a defender sprinting at one spot without changing direction builds up a head of steam
  // (a bit more speed and a harder hit); cutting or slowing bleeds it off fast
  const sp = Math.hypot(d.vx, d.vy);
  if (sp > 0.7 * d.top) {
    const hx = d.vx / sp, hy = d.vy / sp, al = d.hx === undefined ? 0 : hx * d.hx + hy * d.hy;
    d.mom = al > 0.93 ? Math.min(1, (d.mom || 0) + dt * 1.1) : Math.max(0, (d.mom || 0) - dt * 1.5);
    d.hx = hx; d.hy = hy;
  } else d.mom = Math.max(0, (d.mom || 0) - dt * 2.5);
  // arm out: the first man to arrive gets shoved
  if (c.stiff && dist(d, c) <= STIFF_RANGE && !(clock - (d.stiffed || -9) < 1)) { stiffArm(c, d); return; }
  // (a cleared hurdle sails over everyone: the man in front still throws himself at him, but whiffs - contact is skipped above)
  const safe = c.action === 'slide' || (c.action === 'dive' && c.runDive);
  const spd = Math.hypot(d.svx, d.svy), cs = Math.hypot(c.vx, c.vy) || 1;
  const aheadDot = ((d.x - c.x) * c.vx + (d.y - c.y) * c.vy) / (dist(d, c) * cs || 1);
  const notBehind = aheadDot > -0.2;
  const headOn = aheadDot > 0.35;   // squared up in front of him: only then is a big hit on (never while still catching up)
  // trailing the runner and not gaining: throw himself at the ankles before he's gone
  const trailing = !notBehind && !d.action && dist(d, c) <= SHOESTRING.dive * SHOESTRING.start && spd <= cs * 1.05;   // (only when the lunge can actually reach: no dives from way out of range)
  const reach = CAMPR && campLive() && CAMPR.id === 'hurdle' ? CAMP.hurdleLunge * YD : LUNGE_RANGE;   // (the camp's hurdle rep: he flails for the runner from farther out)
  if (!safe && (dist(d, c) <= reach || trailing) && !bodyBetween(d, c, d.x, d.y, c.x, c.y)) {
    // squared up at full speed (not chasing from behind): sometimes he lays the big hit
    d.hitStick = !d.sucker && spd > 0.7 * d.top && headOn && Math.random() < (d.role === 'LB' ? 0.52 : HIT_STICK) * rm(d, 'str', 'bigHit') * rm(d, 'tck', 'bigHit') / rm(c, 'str', 'powerResist') * diffX('hit', d) + 0.3 * (d.mom || 0);   // a head of steam makes the big hit likelier
    if (d.hitStick && ftMoveSure(c)) d.hitStick = false;   // (a taught move meets a plain tackle try, so it can win)
    if (!kickoffPlay && dfxLive() && !udCtl(d)) tk2Lone(d, c);
    d.hitSpeed = spd / d.top;
    // (the dive carries him through the hit: a faster hitter flies further and stays in the air longer, and lands past where he left from)
    const fr = Math.min(1.2, d.hitSpeed), mom = 0.7 + 0.5 * fr + 0.2 * (d.mom || 0);
    const dur = (d.hitStick ? 0.26 : 0.3) * (0.85 + 0.3 * Math.min(1, fr));   // aim where he'll be when the dive lands
    const lead = diveEta(d, c.x, c.y);   // (how long the dive really takes to get there: lead him by that, so he launches the way he'll end up and doesn't swing round mid-air)
    const aimT = tackleAim(d, c, lead);
    startDive(d, aimT.x, aimT.y, dur, LUNGE_DIST * mom * (d.hitStick ? 1.3 : 1) * (notBehind ? 1 : BEHIND_REACH));
    // the tackle he's going for is picked now, before the animation: big hit, gator roll (at the legs), or a plain wrap-up dive
    const justCaught = clock - (c.catchAt ?? -9) < TKV.catchWin;
    d.tkStyle = d.hitStick ? (headOn && Math.random() < TKV.fold ? 'fold' : 'hit') : !d.isKicker && Math.random() < (headOn ? GATOR.front : GATOR.other) + saAdapt(d, c) ? 'gator'
              : (headOn || justCaught) && Math.random() < (justCaught ? TKV.hugCatch : TKV.hug) ? 'hug' : 'wrap';
    d.lowDive = (trailing || Math.random() < saAdapt(d, c)) && !d.hitStick;   // (a shoestring dive from behind goes at the ankles: under any stiff arm)
    if (!kickoffPlay && dfxLive() && !udCtl(d)) tk2Pick(d, c, aheadDot, notBehind, headOn);   // (TACKLE2: the tackle follows the angle; a lone big hit is rarer)
    ooTk(d);
    // anyone but a kicker arriving squared up and under control, close enough to wrap: a form wrap (no dive: tackleCarrier stands him up with both arms round the runner)
    if (!d.hitStick && !trailing && notBehind && d.tkStyle !== 'gator' && spd <= TKV.form * d.top && dist(d, c) <= LUNGE_RANGE && !c.action && !d.isKicker) { d.tkStyle = 'wrap'; d.lowDive = false; d.act.form = true; }
    d.tackling = true;
    d.resolved = false;
    d.lungeAt = clock;
    d.recoverUntil = clock + 0.95;
  }
}

// TACKLE2: the gather step. Inside gatherYd (outside lunge range), coming at him from the front or side: he breaks down (speed x, by his tackling)
// and is noted as gathered (d.gaT / d.gaP) for the tackle's miss odds
function tk2Gather(d, c) {
  const T = TACKLE2, g = Math.hypot(c.x - d.x, c.y - d.y);
  if (g > T.gatherYd * YD || g <= LUNGE_RANGE) return 1;
  const cs = Math.hypot(c.vx || 0, c.vy || 0) || 1;
  if (((d.x - c.x) * (c.vx || 0) + (d.y - c.y) * (c.vy || 0)) / (g * cs) < -0.2) return 1;   // (from behind: no breaking down, he has to catch him)
  d.gaT = clock; d.gaP = runPid;
  return Math.max(0.7, T.gather - T.gatherTck * Math.max(-2, Math.min(2, rz(d, 'tck'))));
}
// the tackle picked by the angle: head-on and from the side keep the existing picks (wrap / hug / gator by angle), from behind = at the ankles with a
// punch at the ball (d.tkB)
function tk2Pick(d, c, aheadDot, notBehind, headOn) {
  d.tkB = !notBehind ? runPid : 0;
  if (!notBehind && !d.hitStick) { d.lowDive = true; return; }
}
function tk2Lone(d, c) {   // (before the dive: a lone big hit with no sideline behind him is often a plain wrap, so the dive is sized for it)
  const T = TACKLE2; if (!d.hitStick || toSideline(c) <= T.lineYd * YD) return;
  for (const o of back7) if (o !== d && !o.action && dist(o, c) < T.helpYd * YD) return;
  for (const o of dl) if (o !== d && !o.action && dist(o, c) < T.helpYd * YD) return;
  if (Math.random() >= T.lone) d.hitStick = false;
}
function chaseLoose(d, dt) {
  if (d.action) return updateAction(d, dt);
  // a tipped ball: every eye goes to it and he breaks on where it's coming down
  d.eyes = 'ball';
  const px = d.x, py = d.y, l = looseLanding();
  steer(d, l.x, l.y, d.top * LOOSE_D.speed, d.accel * LOOSE_D.accel, dt);
  clampField(d);
  setVelocity(d, px, py, dt);
  d.reach = dist(d, ball) < 3 * YD;
}

